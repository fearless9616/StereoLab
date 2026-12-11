import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Download,
  Layers,
  Move,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  SwitchCamera,
  X,
} from 'lucide-react';
import type { Molecule3D } from '../types/chemistry';
import { STARTER_PRESETS } from '../chemistry/presets';
import { analyzeCondensedFormula } from '../chemistry/condensedFormula';
import {
  clampArPlacement,
  computeHybridOrbitalSummary,
  DEFAULT_AR_PLACEMENT,
  mapDeviceOrientationToDeskTilt,
  type ArOrbitalMode,
  type ArPlacementState,
} from '../chemistry/arProjection';
import {
  MolecularViewport3D,
  type MolecularRenderStyle,
} from './MolecularViewport3D';

interface ArDeskOverlayProps {
  molecule: Molecule3D;
  renderStyle: MolecularRenderStyle;
  onChangeRenderStyle: (style: MolecularRenderStyle) => void;
  onChangeMolecule: (next: Molecule3D) => void;
  onClose: () => void;
}

type CameraFeedState = 'requesting' | 'live' | 'desk-preview';

/**
 * Draws a realistic procedural laboratory study-desk perspective surface on a 2D canvas
 * when live webcam permission is unavailable (e.g. desktop without webcam or blocked iframe).
 */
function paintSimulatedDeskCanvas(canvas: HTMLCanvasElement, deskTiltDeg: number) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(Math.floor(rect.width), 320);
  const h = Math.max(Math.floor(rect.height), 240);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Horizon shifts smoothly with deskTiltDeg so the simulated desk responds to tilt calibration
  const horizonRatio = Math.max(0.14, Math.min(0.46, 0.48 - ((deskTiltDeg - 12) / 56) * 0.3));
  const horizonY = Math.floor(h * horizonRatio);

  // Soft studio backdrop wall behind the desk
  const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  wallGrad.addColorStop(0, '#0f172a');
  wallGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, horizonY + 2);

  // Warm walnut study desk plane in perspective
  const deskGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  deskGrad.addColorStop(0, '#3b2c22');
  deskGrad.addColorStop(0.22, '#4a372a');
  deskGrad.addColorStop(0.68, '#36271d');
  deskGrad.addColorStop(1, '#241a13');
  ctx.fillStyle = deskGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Overhead desk-lamp warm light pool centered on the desk
  const lampGrad = ctx.createRadialGradient(
    w * 0.5,
    horizonY + (h - horizonY) * 0.42,
    w * 0.04,
    w * 0.5,
    horizonY + (h - horizonY) * 0.45,
    w * 0.55,
  );
  lampGrad.addColorStop(0, 'rgba(255, 241, 214, 0.19)');
  lampGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.07)');
  lampGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = lampGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle horizontal wood grain streaks receding into depth
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const t = Math.pow(i / 42, 1.35);
    const y = horizonY + t * (h - horizonY);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 232, 200, 0.045)' : 'rgba(18, 12, 8, 0.14)';
    ctx.lineWidth = 1 + t * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.33, y + (i % 2 === 0 ? 1.5 : -1.5), w * 0.66, y - 1, w, y);
    ctx.stroke();
  }

  // Dark matte desk cutting-mat inlay with subtle bevel edge for scale reference
  const matTopW = w * 0.52;
  const matBotW = w * 0.86;
  const matTopY = horizonY + (h - horizonY) * 0.14;
  const matBotY = h * 0.94;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - matTopW / 2, matTopY);
  ctx.lineTo(w * 0.5 + matTopW / 2, matTopY);
  ctx.lineTo(w * 0.5 + matBotW / 2, matBotY);
  ctx.lineTo(w * 0.5 - matBotW / 2, matBotY);
  ctx.closePath();
  ctx.fillStyle = 'rgba(15, 23, 38, 0.52)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Crisp horizon desk edge highlight
  ctx.fillStyle = 'rgba(255, 244, 224, 0.12)';
  ctx.fillRect(0, horizonY, w, 2);
  ctx.restore();
}

export const ArDeskOverlay: React.FC<ArDeskOverlayProps> = ({
  molecule,
  renderStyle,
  onChangeRenderStyle,
  onChangeMolecule,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const deskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasExportRef = useRef<(() => HTMLCanvasElement | null) | null>(null);

  const [cameraState, setCameraState] = useState<CameraFeedState>('requesting');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const [placement, setPlacement] = useState<ArPlacementState>(DEFAULT_AR_PLACEMENT);
  const [repositionMode, setRepositionMode] = useState(false);
  const [showHybridPlanes, setShowHybridPlanes] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [gyroSupported, setGyroSupported] = useState(false);
  const [snapshotSaved, setSnapshotSaved] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  const orbitalSummary = useMemo(
    () => computeHybridOrbitalSummary(molecule.atoms),
    [molecule.atoms],
  );

  const condensedReport = useMemo(
    () => analyzeCondensedFormula(molecule.atoms, molecule.bonds),
    [molecule.atoms, molecule.bonds],
  );

  const updatePlacement = useCallback(
    (updater: (prev: ArPlacementState) => ArPlacementState) => {
      setPlacement((prev) => clampArPlacement(updater(prev)));
    },
    [],
  );

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCameraStream();
      setCameraState('requesting');

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraState('desk-preview');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('live');
      } catch {
        setCameraState('desk-preview');
      }
    },
    [stopCameraStream],
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopCameraStream();
    };
  }, [facingMode, startCamera, stopCameraStream]);

  // Repaint simulated desk backdrop whenever deskTiltDeg or viewport size changes in preview mode
  useEffect(() => {
    if (cameraState === 'live') return;
    const canvas = deskCanvasRef.current;
    if (!canvas) return;
    paintSimulatedDeskCanvas(canvas, placement.deskTiltDeg);

    const onResize = () => paintSimulatedDeskCanvas(canvas, placement.deskTiltDeg);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [cameraState, placement.deskTiltDeg]);

  // Detect optional DeviceOrientation gyroscope support on mobile/tablets
  useEffect(() => {
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      setGyroSupported(true);
    }
  }, []);

  useEffect(() => {
    if (!gyroEnabled) return;
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.beta !== 'number') return;
      const mappedTilt = mapDeviceOrientationToDeskTilt(e.beta);
      updatePlacement((prev) =>
        Math.abs(prev.deskTiltDeg - mappedTilt) >= 2
          ? { ...prev, deskTiltDeg: mappedTilt }
          : prev,
      );
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [gyroEnabled, updatePlacement]);

  // Escape key closes AR overlay cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleToggleGyro = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      return;
    }
    const devOri = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission();
        if (res === 'granted') setGyroEnabled(true);
      } catch {
        setGyroEnabled(false);
      }
      return;
    }
    setGyroEnabled(true);
  };

  const handleTapDesk = useCallback(
    (offsetX: number, offsetZ: number) => {
      updatePlacement((prev) => ({
        ...prev,
        placed: true,
        offsetX,
        offsetZ,
      }));
      setRepositionMode(false);
    },
    [updatePlacement],
  );

  const handleCaptureSnapshot = () => {
    const glCanvas = canvasExportRef.current?.();
    if (!glCanvas) return;

    const out = document.createElement('canvas');
    out.width = glCanvas.width;
    out.height = glCanvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (cameraState === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
      const vw = videoRef.current.videoWidth;
      const vh = videoRef.current.videoHeight;
      const scale = Math.max(out.width / vw, out.height / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      ctx.drawImage(videoRef.current, (out.width - dw) / 2, (out.height - dh) / 2, dw, dh);
    } else if (deskCanvasRef.current) {
      ctx.drawImage(deskCanvasRef.current, 0, 0, out.width, out.height);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, out.width, out.height);
    }

    ctx.drawImage(glCanvas, 0, 0, out.width, out.height);

    try {
      const link = document.createElement('a');
      link.download = `stereolab-ar-${molecule.id}.png`;
      link.href = out.toDataURL('image/png');
      link.click();
      setSnapshotSaved(true);
      window.setTimeout(() => setSnapshotSaved(false), 1800);
    } catch {
      // ignore download errors in restricted iframes
    }
  };

  const isAimingDesk = !placement.placed || repositionMode;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Augmented Reality Desk Projection"
      data-testid="ar-desk-overlay"
      data-ar-placed={placement.placed ? 'true' : 'false'}
      data-ar-camera-state={cameraState}
      data-ar-orbital-mode={placement.orbitalMode}
      className="fixed inset-0 z-50 bg-[#050814] text-[#F8FAFC] flex flex-col overflow-hidden select-none"
    >
      {/* Background Layer 0: Live Camera Stream OR Calibrated Studio Desk Surface */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#0f172a]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${
            cameraState === 'live' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
        {cameraState !== 'live' && (
          <canvas
            ref={deskCanvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full block"
          />
        )}
      </div>

      {/* Layer 1: Transparent Three.js WebGL 3D Molecule + Hybrid Orbitals + Desk Reticle */}
      <div className="absolute inset-0 z-10">
        <MolecularViewport3D
          molecule={molecule}
          renderStyle={renderStyle}
          showOrbitals={placement.orbitalMode !== 'off'}
          showHybridPlanes={showHybridPlanes}
          showChiral
          showHydrogens
          resetTrigger={resetTrigger}
          canvasExportRef={canvasExportRef}
          testId="ar-molecular-viewport"
          arConfig={{
            enabled: true,
            placed: placement.placed,
            offsetX: placement.offsetX,
            offsetZ: placement.offsetZ,
            scale: placement.scale,
            elevation: placement.elevation,
            deskTiltDeg: placement.deskTiltDeg,
            rotationYDeg: placement.rotationYDeg,
            orbitalMode: placement.orbitalMode,
            repositionMode,
            onTapDesk: handleTapDesk,
          }}
        />
      </div>

      {/* Layer 2: Compact Top AR Bar (SOLID rgba, ZERO backdrop-blur over WebGL) */}
      <div className="relative z-20 shrink-0 px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 bg-[#080C19]/92 border-b border-white/12">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#7C5CFF] flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-xs sm:text-sm font-bold text-white truncate">
                {molecule.commonName}
              </h2>
              <span className="hidden sm:inline font-mono-tabular text-[11px] font-bold text-[#38BDF8] whitespace-nowrap shrink-0">
                {condensedReport.condensedFormula}
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-[#94A3B8] truncate">
              <span className="hidden sm:inline">Hybrid Orbitals: </span>
              <span className="text-[#34D399] font-semibold">{orbitalSummary.headline}</span>
              <span className="hidden sm:inline">
                {' '}
                · {cameraState === 'live' ? 'Live Camera AR' : 'Studio Desk Preview'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cameraState !== 'live' ? (
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="h-8 px-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] border border-[#38BDF8]/45 text-[11px] font-semibold text-[#38BDF8] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Enable Camera</span>
              <span className="sm:hidden">Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
              }
              aria-label="Switch rear and front camera"
              title="Switch camera"
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <SwitchCamera className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {facingMode === 'environment' ? 'Rear' : 'Front'}
              </span>
            </button>
          )}

          {gyroSupported && (
            <button
              type="button"
              onClick={() => void handleToggleGyro()}
              aria-label="Toggle gyroscope desk tilt"
              title="Sync desk perspective with device tilt"
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                gyroEnabled
                  ? 'bg-[#34D399]/20 border-[#34D399] text-[#34D399]'
                  : 'bg-white/8 border-white/15 text-[#CBD5E1] hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Gyro</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCaptureSnapshot}
            aria-label="Capture AR Snapshot"
            className="h-8 px-2.5 rounded-lg bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {snapshotSaved ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">{snapshotSaved ? 'Saved' : 'Snapshot'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit AR mode"
            data-testid="ar-close-btn"
            className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Exit AR</span>
          </button>
        </div>
      </div>

      {/* Subtle Non-Obstructive Aiming Prompt Banner (Top-Center, leaves entire 3D stage unobstructed) */}
      <div className="relative z-20 px-3 pt-2 flex justify-center pointer-events-none">
        <div className="px-3 py-1 rounded-full bg-[#080C19]/88 border border-white/14 text-[11px] font-medium text-[#E2E8F0] flex items-center gap-2 shadow-md max-w-full">
          {isAimingDesk ? (
            <>
              <Crosshair className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              <span className="hidden sm:inline truncate">
                Tap anywhere on your desk surface to anchor the 3D molecule
              </span>
              <span className="sm:hidden truncate">Tap desk surface to anchor</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
              <span className="hidden sm:inline truncate">
                Anchored on desk · Drag to orbit 360° or scroll to inspect orbitals
              </span>
              <span className="sm:hidden truncate">Anchored · Drag to orbit 360°</span>
            </>
          )}
        </div>
      </div>

      {/* Unobstructed Center AR Viewport Spacer */}
      <div className="flex-1 min-h-0 pointer-events-none" />

      {/* Layer 3: Sleek Collapsible Bottom AR Control Dock (SOLID rgba, ZERO backdrop-blur) */}
      <div className="relative z-20 shrink-0 px-2.5 sm:px-4 pb-3 pt-1 flex justify-center">
        <div className="w-full max-w-[920px] rounded-2xl bg-[#080C19]/94 border border-white/14 shadow-2xl overflow-hidden">
          {/* Primary Action Row */}
          <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
              <button
                type="button"
                data-testid="ar-anchor-btn"
                onClick={() => {
                  if (!placement.placed) {
                    updatePlacement((prev) => ({ ...prev, placed: true }));
                    setRepositionMode(false);
                  } else {
                    setRepositionMode((r) => !r);
                  }
                }}
                className={`h-8 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  !placement.placed
                    ? 'bg-[#34D399] text-[#052E16] hover:bg-[#10B981]'
                    : repositionMode
                      ? 'bg-[#38BDF8] text-[#082F49]'
                      : 'bg-white/10 text-white hover:bg-white/16 border border-white/15'
                }`}
              >
                {!placement.placed ? (
                  <>
                    <Crosshair className="w-3.5 h-3.5 shrink-0" />
                    <span>Anchor on Desk</span>
                  </>
                ) : repositionMode ? (
                  <>
                    <Move className="w-3.5 h-3.5 shrink-0" />
                    <span>Tap Desk...</span>
                  </>
                ) : (
                  <>
                    <Move className="w-3.5 h-3.5 shrink-0" />
                    <span>Move Anchor</span>
                  </>
                )}
              </button>

              {/* Quick Preset Switcher inside AR */}
              <select
                aria-label="Select molecule for AR desk projection"
                value={
                  STARTER_PRESETS.some((p) => p.id === molecule.id) ? molecule.id : 'custom'
                }
                onChange={(e) => {
                  const found = STARTER_PRESETS.find((p) => p.id === e.target.value);
                  if (found) onChangeMolecule({ ...found });
                }}
                className="h-8 px-2.5 rounded-xl bg-white/8 border border-white/14 text-xs font-semibold text-white focus:outline-none focus:border-[#38BDF8] max-w-[155px] sm:max-w-[190px] truncate shrink-0 cursor-pointer"
              >
                {!STARTER_PRESETS.some((p) => p.id === molecule.id) && (
                  <option value="custom" className="bg-[#0B1022]">
                    {molecule.commonName}
                  </option>
                )}
                {STARTER_PRESETS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#0B1022]">
                    {p.commonName}
                  </option>
                ))}
              </select>

              {/* Render Style Compact Strip */}
              <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-xl bg-white/6 border border-white/10 shrink-0">
                {(
                  [
                    ['ball-and-stick', 'Ball & Stick'],
                    ['bond-line', 'Bond-Line'],
                    ['space-filling', 'Space-Fill'],
                  ] as const
                ).map(([sid, lbl]) => (
                  <button
                    key={sid}
                    type="button"
                    data-testid={`ar-style-${sid}`}
                    onClick={() => onChangeRenderStyle(sid)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      renderStyle === sid
                        ? 'bg-[#7C5CFF] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPlacement(DEFAULT_AR_PLACEMENT);
                  setRepositionMode(false);
                  setResetTrigger((n) => n + 1);
                }}
                aria-label="Reset AR placement"
                title="Reset AR placement"
                className="h-8 w-8 rounded-xl bg-white/8 hover:bg-white/15 text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDockExpanded((e) => !e)}
                aria-label={dockExpanded ? 'Hide AR controls' : 'Show AR controls'}
                className="h-8 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-[11px] font-semibold text-[#E2E8F0] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 sm:hidden" />
                {dockExpanded ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Hide</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Controls</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Expandable Orbital & Desk Calibration Controls */}
          {dockExpanded && (
            <div className="px-3 py-2.5 space-y-2.5">
              {/* Row 1: Hybrid Atomic Orbital Mode + Geometry Planes + Mobile Render Style */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] mr-1 flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Sparkles className="w-3 h-3 text-[#38BDF8]" />
                    Orbitals
                  </span>
                  {(
                    [
                      ['all', 'All Orbitals'],
                      ['hybrid', 'Hybrid sp³/sp²/sp'],
                      ['pi', 'π Clouds'],
                      ['off', 'Off'],
                    ] as [ArOrbitalMode, string][]
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`ar-orbital-${mode}`}
                      onClick={() =>
                        updatePlacement((prev) => ({ ...prev, orbitalMode: mode }))
                      }
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        placement.orbitalMode === mode
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#7DD3FC]'
                          : 'bg-white/5 border-white/10 text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setShowHybridPlanes((v) => !v)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      showHybridPlanes
                        ? 'bg-[#A78BFA]/20 border-[#A78BFA] text-[#DDD6FE]'
                        : 'bg-white/5 border-white/10 text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>Planes</span>
                  </button>
                </div>

                {/* Color key for Hybrid Lobes */}
                {placement.orbitalMode !== 'off' && (
                  <div className="hidden lg:flex items-center gap-2.5 text-[10px] font-mono-tabular text-[#CBD5E1] shrink-0">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                      sp³
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                      sp²
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />
                      sp
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#A78BFA]" />
                      p/π
                    </span>
                  </div>
                )}
              </div>

              {/* Mobile-only Render Style Row */}
              <div className="flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    ['ball-and-stick', 'Ball & Stick'],
                    ['bond-line', 'Bond-Line 3D'],
                    ['space-filling', 'Space-Fill'],
                  ] as const
                ).map(([sid, lbl]) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => onChangeRenderStyle(sid)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      renderStyle === sid
                        ? 'bg-[#7C5CFF] text-white'
                        : 'bg-white/6 text-[#CBD5E1]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {/* Row 2: Compact Desk Projection Calibration Sliders (Scale, Height, Desk Tilt, Rotate) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-white/8">
                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#94A3B8]">
                    <span>Scale</span>
                    <span className="font-mono-tabular text-[#E2E8F0]">
                      {placement.scale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="AR molecule scale"
                    min={45}
                    max={200}
                    value={Math.round(placement.scale * 100)}
                    onChange={(e) =>
                      updatePlacement((prev) => ({
                        ...prev,
                        scale: Number(e.target.value) / 100,
                      }))
                    }
                    className="w-full accent-[#7C5CFF] cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#94A3B8]">
                    <span>Height</span>
                    <span className="font-mono-tabular text-[#E2E8F0]">
                      {placement.elevation.toFixed(1)} u
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="AR elevation above desk"
                    min={60}
                    max={250}
                    value={Math.round(placement.elevation * 100)}
                    onChange={(e) =>
                      updatePlacement((prev) => ({
                        ...prev,
                        elevation: Number(e.target.value) / 100,
                      }))
                    }
                    className="w-full accent-[#38BDF8] cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#94A3B8]">
                    <span>Desk Tilt</span>
                    <span className="font-mono-tabular text-[#E2E8F0]">
                      {placement.deskTiltDeg}°
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="AR desk surface tilt angle"
                    min={14}
                    max={66}
                    value={placement.deskTiltDeg}
                    onChange={(e) => {
                      setGyroEnabled(false);
                      updatePlacement((prev) => ({
                        ...prev,
                        deskTiltDeg: Number(e.target.value),
                      }));
                    }}
                    className="w-full accent-[#34D399] cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#94A3B8]">
                    <span>Rotate</span>
                    <span className="font-mono-tabular text-[#E2E8F0]">
                      {placement.rotationYDeg}°
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="AR molecule rotation"
                    min={0}
                    max={360}
                    value={placement.rotationYDeg}
                    onChange={(e) =>
                      updatePlacement((prev) => ({
                        ...prev,
                        rotationYDeg: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#FBBF24] cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
