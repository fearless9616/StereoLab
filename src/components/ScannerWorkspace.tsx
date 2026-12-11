import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  CameraOff,
  GitBranch,
  Loader2,
  RefreshCw,
  Save,
  ScanLine,
  Upload,
} from 'lucide-react';
import type { Molecule3D, SavedScanRecord } from '../types/chemistry';
import { analyzeLocalStereochemistry, centerAtoms } from '../chemistry/engine';
import { postJsonApi } from '../services/api';
import { MolecularViewport3D } from './MolecularViewport3D';

interface ScannerWorkspaceProps {
  onOpenInLab: (molecule: Molecule3D) => void;
  onSaveScan: (scan: SavedScanRecord) => Promise<void>;
}

async function compressImageToJpeg(source: HTMLImageElement | HTMLVideoElement): Promise<{
  dataUrl: string;
  base64: string;
}> {
  const rawW =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const rawH =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!rawW || !rawH) {
    throw new Error('Camera frame or image has zero dimensions. Please wait a moment and try again.');
  }
  const maxDim = 896;
  const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  const base64 = dataUrl.split(',')[1] || '';
  if (base64.length < 32) {
    throw new Error('Could not encode image data. Please try another photo.');
  }
  return { dataUrl, base64 };
}

export const ScannerWorkspace: React.FC<ScannerWorkspaceProps> = ({
  onOpenInLab,
  onSaveScan,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{ base64: string; dataUrl: string } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<SavedScanRecord | null>(null);
  const [reconstructedMol, setReconstructedMol] = useState<Molecule3D | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async (modeOverride?: 'environment' | 'user') => {
    const mode = modeOverride ?? facingMode;
    setCameraError(null);
    stopCamera();
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Live camera capture is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera permission was denied. You can upload a structure photo instead.',
      );
    }
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraActive) {
      void startCamera(next);
    }
  };

  const runGeminiScan = async (base64: string, dataUrl: string) => {
    setPreviewUrl(dataUrl);
    setLastPayload({ base64, dataUrl });
    setScanning(true);
    setScanError(null);
    setScanResult(null);
    setReconstructedMol(null);

    try {
      const data = await postJsonApi<any>(
        '/api/gemini/scan-structure',
        { imageData: base64, mimeType: 'image/jpeg' },
        'Structure scan',
      );

      const rawAtoms = (Array.isArray(data.atoms) ? data.atoms : []).map(
        (a: any, idx: number) => ({
          id: typeof a.id === 'number' ? a.id : idx,
          element: String(a.element || 'C'),
          x: Number(a.x) || 0,
          y: Number(a.y) || 0,
          z: Number(a.z) || 0,
          hybridization: a.element === 'H' ? ('NONE' as const) : ('SP3' as const),
        }),
      );
      if (rawAtoms.length === 0) {
        throw new Error(
          'No clear chemical structure could be reconstructed from this image. Try framing a bond-line formula, Fischer projection, or textbook diagram more closely.',
        );
      }

      const validAtomIds = new Set(rawAtoms.map((a: { id: number }) => a.id));
      const bonds = (Array.isArray(data.bonds) ? data.bonds : [])
        .map((b: any) => ({
          fromId: Number(b.fromId),
          toId: Number(b.toId),
          order: (b.order === 3 ? 3 : b.order === 2 ? 2 : 1) as 1 | 2 | 3,
          stereo: 'NONE' as const,
        }))
        .filter(
          (b: { fromId: number; toId: number }) =>
            validAtomIds.has(b.fromId) && validAtomIds.has(b.toId) && b.fromId !== b.toId,
        );

      const centered = centerAtoms(rawAtoms);
      const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
      const now = new Date().toISOString();

      const record: SavedScanRecord = {
        id: `scan_${Date.now()}`,
        iupacName: String(data.iupacName || 'Identified Compound'),
        commonName: String(data.commonName || data.iupacName || 'Scanned Structure'),
        formula: String(data.formula || summary.formula),
        hybridizationSummary: String(data.hybridizationSummary || ''),
        stereochemistrySummary: String(data.stereochemistrySummary || ''),
        propertiesSummary: String(data.propertiesSummary || ''),
        possibleIsomers: Array.isArray(data.possibleIsomers)
          ? data.possibleIsomers
          : [],
        reactionPathways: Array.isArray(data.reactionPathways)
          ? data.reactionPathways
          : [],
        atoms: annotatedAtoms,
        bonds,
        createdAt: now,
        updatedAt: now,
      };

      const mol: Molecule3D = {
        id: record.id,
        iupacName: record.iupacName,
        commonName: record.commonName,
        formula: summary.formula || record.formula,
        molecularWeight: summary.molecularWeight,
        atoms: annotatedAtoms,
        bonds,
        opticalActivityHint: summary.opticalActivity,
        source: 'SCAN',
        description: record.stereochemistrySummary,
      };

      setScanResult(record);
      setReconstructedMol(mol);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Unable to analyze structure image.',
      );
    } finally {
      setScanning(false);
    }
  };

  const handleCaptureFrame = async () => {
    if (!videoRef.current) return;
    try {
      const { dataUrl, base64 } = await compressImageToJpeg(videoRef.current);
      stopCamera();
      await runGeminiScan(base64, dataUrl);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to capture camera frame.');
    }
  };

  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setScanError('Please upload a JPG, PNG, or WebP image of a chemical structure.');
      return;
    }
    setScanError(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setScanError('Could not read the selected image file. Please try again.');
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setScanError(
          'This image format could not be decoded by your browser. Please upload a JPG, PNG, or WebP photo.',
        );
      };
      img.onload = async () => {
        try {
          const { dataUrl, base64 } = await compressImageToJpeg(img);
          await runGeminiScan(base64, dataUrl);
        } catch (err) {
          setScanError(
            err instanceof Error ? err.message : 'Failed to process uploaded image.',
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveScan = async () => {
    if (!scanResult) return;
    await onSaveScan(scanResult);
    setSavedNotice('Scan saved to Local Vault');
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-y-auto">
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-3.5">
        <h1 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
          AI Vision Chemical Structure Scanner
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Snap a photo or upload textbook diagrams, handwritten bond-line formulas, or Fischer/wedge-dash sketches to get complete IUPAC details, 3D geometry, isomers & JEE reaction mechanisms.
        </p>
      </div>

      <div className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
        {/* Capture / Upload Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Live Camera Panel */}
          <div className="ios-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#7C5CFF]" />
                <span>Live Camera Viewfinder</span>
              </h2>
              <div className="flex items-center gap-1.5">
                {cameraActive && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    title="Switch front/rear camera"
                    className="px-2.5 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Flip</span>
                  </button>
                )}
                {cameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-1.5 rounded-full bg-rose-500/12 border border-rose-500/40 text-xs font-semibold text-rose-500 dark:text-[#FB7185] flex items-center gap-1"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="px-4 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Enable Camera</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative rounded-[20px] bg-[#070B14] border border-[var(--border-hairline)] aspect-video flex items-center justify-center overflow-hidden">
              {/* Crisp viewfinder corner reticles */}
              <div className="pointer-events-none absolute inset-4">
                <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#7C5CFF]/70 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#7C5CFF]/70 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#7C5CFF]/70 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#7C5CFF]/70 rounded-br-lg" />
              </div>

              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                    <button
                      type="button"
                      onClick={() => void handleCaptureFrame()}
                      className="px-5 py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-2 shadow-lg"
                    >
                      <ScanLine className="w-4 h-4" />
                      <span>Capture & Reconstruct 3D</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-6 space-y-2">
                  <ScanLine className="w-8 h-8 text-[#7C5CFF]/70 mx-auto" />
                  <p className="text-xs text-[#A6B1CC] max-w-xs">
                    Frame a handwritten bond-line structure, Fischer projection, or textbook reaction diagram.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-rose-500 dark:text-[#FB7185] bg-rose-500/10 border border-rose-500/40 rounded-2xl p-3">
                {cameraError}
              </p>
            )}
          </div>

          {/* Drag-and-Drop / Upload Panel */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileSelected(file);
            }}
            className="ios-card border-dashed border-2 border-[#7C5CFF]/40 p-6 flex flex-col items-center justify-center text-center gap-3.5 min-h-[250px]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload chemical structure photo"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handleFileSelected(file);
              }}
            />

            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded chemical structure preview"
                referrerPolicy="no-referrer"
                className="max-h-44 rounded-2xl border border-[var(--border-hairline)] object-contain"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[#7C5CFF]/15 flex items-center justify-center">
                <Upload className="w-6 h-6 text-[#7C5CFF]" />
              </div>
            )}

            <div className="space-y-1">
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                Upload or Drop Structure Photo
              </p>
              <p className="text-xs text-[var(--text-secondary)] max-w-sm">
                Supports handwritten bond-line formulas, wedge-dash sketches, Newman diagrams & textbook figures. Automatically optimized to 896px JPEG.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning}
              className="px-5 py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Image File</span>
            </button>
          </div>
        </div>

        {/* Scanning Loading / Error */}
        {scanning && (
          <div className="ios-card p-6 border-[#7C5CFF]/50 flex items-center justify-center gap-3 text-sm font-medium text-[#6D4AFF] dark:text-[#A78BFA]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Reconstructing 3D geometry, isomers & JEE reaction mechanisms...</span>
          </div>
        )}

        {scanError && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185] flex flex-wrap items-center justify-between gap-3"
          >
            <span className="leading-relaxed">{scanError}</span>
            {lastPayload && !scanning && (
              <button
                type="button"
                onClick={() => void runGeminiScan(lastPayload.base64, lastPayload.dataUrl)}
                className="px-3.5 py-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Scan</span>
              </button>
            )}
          </div>
        )}

        {/* Structured AI Interpretation Output */}
        {scanResult && reconstructedMol && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Reconstructed Interactive 3D Viewport */}
              <div className="lg:col-span-6 rounded-[24px] overflow-hidden border border-[var(--border-hairline)] bg-[#070B14] min-h-[360px] shadow-md">
                <MolecularViewport3D
                  molecule={reconstructedMol}
                  showOrbitals
                  showHybridPlanes
                  showChiral
                  showHydrogens
                  testId="scanner-3d-viewport"
                />
              </div>

              {/* Identification & Chemical Properties */}
              <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                        {scanResult.iupacName}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {scanResult.commonName}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-sm font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                      {scanResult.formula}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="font-bold text-sky-600 dark:text-[#38BDF8]">
                        Hybridization & Molecular Planes
                      </p>
                      <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {scanResult.hybridizationSummary}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="font-bold text-amber-600 dark:text-[#FBBF24]">
                        Stereochemistry (R/S, E/Z & Optical Activity)
                      </p>
                      <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {scanResult.stereochemistrySummary}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="font-bold text-emerald-600 dark:text-[#34D399]">
                        Physical & Chemical Properties
                      </p>
                      <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {scanResult.propertiesSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => onOpenInLab(reconstructedMol)}
                    className="flex-1 py-2.5 px-4 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <span>Open 3D Model in Lab</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveScan()}
                    className="py-2.5 px-4 rounded-full bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savedNotice ?? 'Save Scan'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Possible Isomers & Stereoisomers */}
            {scanResult.possibleIsomers && scanResult.possibleIsomers.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-[#7C5CFF]" />
                  <span>Possible Structural & Stereoisomers</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {scanResult.possibleIsomers.map((iso, idx) => (
                    <div key={idx} className="ios-card p-4 space-y-1.5">
                      <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {iso.name}
                      </p>
                      <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                        {iso.type}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {iso.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* JEE Organic Reaction Pathways */}
            {scanResult.reactionPathways.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  JEE Organic Reaction Pathways & Mechanism Reasons
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {scanResult.reactionPathways.map((rxn, idx) => (
                    <div key={idx} className="ios-card p-4 space-y-1.5">
                      <h4 className="font-display text-sm font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                        {rxn.name}
                      </h4>
                      <p className="text-xs text-[var(--text-primary)] font-mono-tabular">
                        Reagents: {rxn.reagents}
                      </p>
                      <p className="text-xs font-semibold text-emerald-600 dark:text-[#34D399]">
                        Product: {rxn.product}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {rxn.mechanismNote}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
