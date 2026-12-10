import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  CameraOff,
  Loader2,
  Save,
  ScanLine,
  Upload,
} from 'lucide-react';
import type { Molecule3D, SavedScanRecord } from '../types/chemistry';
import { analyzeLocalStereochemistry, centerAtoms } from '../chemistry/engine';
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
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(rawW || 1, rawH || 1));
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(source, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { dataUrl, base64: dataUrl.split(',')[1] };
}

export const ScannerWorkspace: React.FC<ScannerWorkspaceProps> = ({
  onOpenInLab,
  onSaveScan,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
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

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Live camera capture is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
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

  const runGeminiScan = async (base64: string, dataUrl: string) => {
    setPreviewUrl(dataUrl);
    setScanning(true);
    setScanError(null);
    setScanResult(null);
    setReconstructedMol(null);

    try {
      const res = await fetch('/api/gemini/scan-structure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageData: base64, mimeType: 'image/jpeg' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Structure scan failed (${res.status})`);
      }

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
      const bonds = (Array.isArray(data.bonds) ? data.bonds : []).map((b: any) => ({
        fromId: Number(b.fromId),
        toId: Number(b.toId),
        order: (b.order === 3 ? 3 : b.order === 2 ? 2 : 1) as 1 | 2 | 3,
        stereo: 'NONE' as const,
      }));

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
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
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
    <div className="flex flex-col h-full min-h-0 bg-[#070B14] overflow-y-auto">
      <div className="shrink-0 bg-[#0D1322] border-b border-[#283757] px-4 py-3">
        <h1 className="font-display text-lg font-semibold text-[#F1F5F9]">
          AI Vision Chemical Structure Scanner
        </h1>
        <p className="text-xs text-[#94A3B8]">
          Capture or upload textbook diagrams, handwritten bond-line formulas, Fischer/wedge-dash sketches, or ball-and-stick photos to reconstruct interactive 3D models & JEE pathways.
        </p>
      </div>

      <div className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
        {/* Capture / Upload Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Live Camera Panel */}
          <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#38BDF8]" />
                <span>Live Camera Viewfinder</span>
              </h2>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-2.5 py-1 rounded-lg bg-[#0D1322] border border-[#283757] text-xs text-[#FB7185] flex items-center gap-1"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Enable Camera</span>
                </button>
              )}
            </div>

            <div className="relative rounded-lg bg-[#070B14] border border-[#283757] aspect-video flex items-center justify-center overflow-hidden">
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
                      className="px-4 py-2 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ScanLine className="w-4 h-4" />
                      <span>Capture & Reconstruct 3D</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-6 space-y-2">
                  <ScanLine className="w-8 h-8 text-[#283757] mx-auto" />
                  <p className="text-xs text-[#94A3B8]">
                    Point your webcam or rear camera at a notebook sketch or textbook structure.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-[#FB7185] bg-[#FB7185]/10 border border-[#FB7185]/40 rounded-lg p-2.5">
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
            className="bg-[#131B2E] border border-dashed border-[#38BDF8]/50 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[240px]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload chemical structure photo"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileSelected(file);
              }}
            />

            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded chemical structure preview"
                referrerPolicy="no-referrer"
                className="max-h-44 rounded-lg border border-[#283757] object-contain"
              />
            ) : (
              <Upload className="w-8 h-8 text-[#38BDF8]" />
            )}

            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-[#F1F5F9]">
                Upload or Drop Structure Photo
              </p>
              <p className="text-xs text-[#94A3B8] max-w-sm">
                Supports handwritten bond-line formulas, Fischer projections, wedge-dash sketches, and textbook figures. Automatically optimized to 1024px JPEG.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning}
              className="px-4 py-2 rounded-lg bg-[#19243B] hover:bg-[#38BDF8]/20 border border-[#38BDF8] text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Image File</span>
            </button>
          </div>
        </div>

        {/* Scanning Loading / Error */}
        {scanning && (
          <div className="p-6 rounded-xl bg-[#131B2E] border border-[#38BDF8]/50 flex items-center justify-center gap-3 text-sm text-[#38BDF8]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Reconstructing 3D molecular geometry & JEE reaction pathways...</span>
          </div>
        )}

        {scanError && (
          <div className="p-4 rounded-xl bg-[#FB7185]/10 border border-[#FB7185]/40 text-xs text-[#FB7185]">
            {scanError}
          </div>
        )}

        {/* Structured AI Interpretation Output */}
        {scanResult && reconstructedMol && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Reconstructed Interactive 3D Viewport */}
              <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#283757] bg-[#070B14] min-h-[340px]">
                <MolecularViewport3D
                  molecule={reconstructedMol}
                  showOrbitals
                  showChiral
                  showHydrogens
                  testId="scanner-3d-viewport"
                />
              </div>

              {/* Identification & Chemical Properties */}
              <div className="lg:col-span-6 bg-[#131B2E] border border-[#283757] rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">
                        {scanResult.iupacName}
                      </h2>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{scanResult.commonName}</p>
                    </div>
                    <span className="font-mono-tabular text-sm font-bold text-[#38BDF8]">
                      {scanResult.formula}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="font-semibold text-[#38BDF8]">Hybridization & Geometry</p>
                      <p className="text-[#94A3B8] mt-1 leading-relaxed">
                        {scanResult.hybridizationSummary}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="font-semibold text-[#FBBF24]">Stereochemistry</p>
                      <p className="text-[#94A3B8] mt-1 leading-relaxed">
                        {scanResult.stereochemistrySummary}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="font-semibold text-[#34D399]">Physical & Chemical Properties</p>
                      <p className="text-[#94A3B8] mt-1 leading-relaxed">
                        {scanResult.propertiesSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#283757]">
                  <button
                    type="button"
                    onClick={() => onOpenInLab(reconstructedMol)}
                    className="flex-1 py-2.5 px-3 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <span>Open 3D Model in Lab</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveScan()}
                    className="py-2.5 px-4 rounded-lg bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] text-xs font-medium text-[#F1F5F9] flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savedNotice ?? 'Save Scan'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* JEE Organic Reaction Pathways */}
            {scanResult.reactionPathways.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                  JEE Organic Reaction Pathways
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {scanResult.reactionPathways.map((rxn, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] space-y-1.5"
                    >
                      <h4 className="font-display text-sm font-semibold text-[#38BDF8]">
                        {rxn.name}
                      </h4>
                      <p className="text-xs text-[#F1F5F9] font-mono-tabular">
                        Reagents: {rxn.reagents}
                      </p>
                      <p className="text-xs text-[#34D399]">Product: {rxn.product}</p>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">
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
