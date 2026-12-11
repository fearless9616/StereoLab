import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  MO_SYSTEMS,
  MO_SYSTEM_LIST,
  computeElectronPartition,
  computeOverlapState,
  getEffectivePhasePattern,
  type MoEnergyLevel,
  type MoSystemId,
} from '../chemistry/moTheory';
import { MoViewport3D, type MoCameraPreset } from './MoViewport3D';

function getMoBarGeometry(level: MoEnergyLevel): { x1: number; x2: number; cx: number; y: number } {
  const y = 26 + (level.diagramY / 100) * 290;
  if (level.degenerateSlot === 'left') {
    return { x1: 128, x2: 180, cx: 154, y };
  }
  if (level.degenerateSlot === 'right') {
    return { x1: 200, x2: 252, cx: 226, y };
  }
  return { x1: 150, x2: 230, cx: 190, y };
}

export const MolecularOrbitalVisualizer: React.FC = () => {
  const [systemId, setSystemId] = useState<MoSystemId>('ethene');
  const system = MO_SYSTEMS[systemId];

  const [selectedLevelId, setSelectedLevelId] = useState<string>(MO_SYSTEMS.ethene.defaultLevelId);
  const [overlapProgress, setOverlapProgress] = useState<number>(1.0);
  const [isAnimatingOverlap, setIsAnimatingOverlap] = useState<boolean>(false);
  const [invertPhase, setInvertPhase] = useState<boolean>(false);
  const [showNodalPlanes, setShowNodalPlanes] = useState<boolean>(true);
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);
  const [showDualPi, setShowDualPi] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<MoCameraPreset>('iso');
  const [cameraResetTrigger, setCameraResetTrigger] = useState<number>(0);

  const animDirRef = useRef<1 | -1>(1);

  const activeLevel = useMemo<MoEnergyLevel>(() => {
    return system.levels.find((l) => l.id === selectedLevelId) ?? system.levels[0];
  }, [system, selectedLevelId]);

  const electronStats = useMemo(() => computeElectronPartition(system.levels), [system]);

  const overlapState = useMemo(
    () =>
      computeOverlapState(
        overlapProgress,
        activeLevel.isAntibonding,
        activeLevel.interatomicNodes > 0,
      ),
    [overlapProgress, activeLevel],
  );

  const effectivePhases = useMemo(
    () => getEffectivePhasePattern(activeLevel, invertPhase),
    [activeLevel, invertPhase],
  );

  const handleSelectSystem = (nextId: MoSystemId) => {
    setSystemId(nextId);
    setSelectedLevelId(MO_SYSTEMS[nextId].defaultLevelId);
    setInvertPhase(false);
    setIsAnimatingOverlap(false);
    setOverlapProgress(1.0);
    setCameraPreset('iso');
  };

  // Smooth AO -> MO bond formation animation loop (throttled ~20fps for lightweight smooth updates)
  useEffect(() => {
    if (!isAnimatingOverlap) return;
    const timer = window.setInterval(() => {
      setOverlapProgress((prev) => {
        const next = prev + animDirRef.current * 0.032;
        if (next >= 1) {
          animDirRef.current = -1;
          return 1;
        }
        if (next <= 0) {
          animDirRef.current = 1;
          return 0;
        }
        return Number(next.toFixed(3));
      });
    }, 55);
    return () => window.clearInterval(timer);
  }, [isAnimatingOverlap]);

  // HOMO-LUMO vertical bracket coordinates on SVG diagram
  const homoLevel = system.levels.find((l) => l.isHomo);
  const lumoLevel = system.levels.find((l) => l.isLumo);
  const homoY = homoLevel ? getMoBarGeometry(homoLevel).y : 200;
  const lumoY = lumoLevel ? getMoBarGeometry(lumoLevel).y : 120;

  return (
    <div className="max-w-6xl mx-auto space-y-5" data-testid="mo-visualizer-root">
      {/* Top Header & Molecule Switcher */}
      <div className="ios-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#38BDF8]/15 text-sky-600 dark:text-[#38BDF8]">
              <Atom className="w-3.5 h-3.5" />
              LCAO-MO Quantum Lab
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-[var(--text-muted)]">
              {system.category}
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-1">
            Molecular Orbital (MO) Energy Diagram & 3D Phase Visualizer
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-2xl">
            Click any σ, π, π*, or σ* level to inspect constructive vs. destructive 3D orbital lobe phases, nodal planes, and bond formation.
          </p>
        </div>

        {/* Segmented Molecule Selector */}
        <div
          role="group"
          aria-label="Select hydrocarbon MO system"
          className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
        >
          {MO_SYSTEM_LIST.map((sys) => {
            const active = sys.id === systemId;
            return (
              <button
                key={sys.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectSystem(sys.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#7C5CFF] text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{sys.name.split(' ')[0]}</span>
                <span className="ml-1.5 font-mono-tabular opacity-85">{sys.formula}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid: 3D Lobe Phase Canvas (Left) + Interactive MO Energy Diagram (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: 3D Lobe Phase Visualizer + Controls */}
        <div className="lg:col-span-7 ios-card p-4 sm:p-5 flex flex-col gap-3.5">
          {/* Top Canvas Toolbar (Outside WebGL surface so zero backdrop-filter over canvas) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="mo-active-orbital-badge"
                className="font-mono-tabular text-sm font-bold px-2.5 py-1 rounded-lg bg-[#0D1322] text-[#38BDF8] border border-[#283757]"
              >
                {activeLevel.shortLabel}
              </span>
              {activeLevel.isHomo && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-[#34D399] border border-emerald-500/30">
                  HOMO
                </span>
              )}
              {activeLevel.isLumo && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-[#FBBF24] border border-amber-500/30">
                  LUMO
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                  activeLevel.isAntibonding
                    ? 'bg-rose-500/15 text-rose-600 dark:text-[#FB7185] border-rose-500/30'
                    : 'bg-sky-500/15 text-sky-600 dark:text-[#38BDF8] border-sky-500/30'
                }`}
              >
                {activeLevel.isAntibonding ? 'Destructive (Antibonding)' : 'Constructive (Bonding)'}
              </span>
            </div>

            {/* Camera Angle Presets */}
            <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              {(
                [
                  ['iso', '3D Orbit'],
                  ['side', 'Side View'],
                  ['endon', 'End-On'],
                ] as const
              ).map(([preset, lbl]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCameraPreset(preset);
                    setCameraResetTrigger((n) => n + 1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    cameraPreset === preset
                      ? 'bg-[#7C5CFF] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* 3D WebGL Canvas */}
          <div className="relative">
            <MoViewport3D
              system={system}
              level={activeLevel}
              overlapProgress={overlapProgress}
              invertPhase={invertPhase}
              showNodalPlanes={showNodalPlanes}
              showSkeleton={showSkeleton}
              showDualPi={showDualPi}
              cameraPreset={cameraPreset}
              cameraResetTrigger={cameraResetTrigger}
            />

            {/* Solid Dark-RGBA Phase Key (zero backdrop-blur) */}
            <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-[#0D1322]/90 border border-[#283757] text-[11px] font-mono-tabular text-[#F1F5F9]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                <span>+ Phase</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#A78BFA]" />
                <span>− Phase</span>
              </span>
              {showNodalPlanes && (activeLevel.interatomicNodes > 0 || activeLevel.hasMolecularNodalPlane) && (
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{
                      backgroundColor: activeLevel.interatomicNodes > 0 ? '#FB7185' : '#2DD4BF',
                    }}
                  />
                  <span>
                    {activeLevel.interatomicNodes > 0
                      ? `${activeLevel.interatomicNodes} Node${activeLevel.interatomicNodes > 1 ? 's' : ''}`
                      : 'Mol. Plane Node'}
                  </span>
                </span>
              )}
            </div>

            {/* Bottom-right Phase Sequence Pill */}
            <div className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-[#0D1322]/90 border border-[#283757] text-[11px] font-mono-tabular text-[#94A3B8]">
              ψ sign:{' '}
              <span className="text-[#F1F5F9] font-bold">
                {effectivePhases.map((s) => (s === 1 ? '+' : '−')).join(' ')}
              </span>
            </div>
          </div>

          {/* 3D Toggle Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInvertPhase((v) => !v)}
                aria-pressed={invertPhase}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  invertPhase
                    ? 'bg-violet-500/15 border-violet-500/50 text-violet-600 dark:text-[#A78BFA]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span>Invert Phase (±)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNodalPlanes((v) => !v)}
                aria-pressed={showNodalPlanes}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  showNodalPlanes
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-[#FB7185]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Nodal Planes</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSkeleton((v) => !v)}
                aria-pressed={showSkeleton}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  showSkeleton
                    ? 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                }`}
              >
                {showSkeleton ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>Atoms</span>
              </button>

              {system.supportsDualPiOverlay && activeLevel.axis !== 'x' && (
                <button
                  type="button"
                  onClick={() => setShowDualPi((v) => !v)}
                  aria-pressed={showDualPi}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                    showDualPi
                      ? 'bg-sky-500/15 border-sky-500/50 text-sky-600 dark:text-[#38BDF8]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>90° Orthogonal π_y + π_z</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setCameraPreset('iso');
                setCameraResetTrigger((n) => n + 1);
              }}
              aria-label="Reset 3D camera"
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* AO -> MO Bond Formation Overlap Slider */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isAnimatingOverlap && overlapProgress >= 0.98) {
                      setOverlapProgress(0);
                      animDirRef.current = 1;
                    }
                    setIsAnimatingOverlap((v) => !v);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#7C5CFF] hover:bg-[#6D4AFF] text-white flex items-center gap-1.5 transition-colors"
                >
                  {isAnimatingOverlap ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Animate Bond Formation</span>
                    </>
                  )}
                </button>
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {overlapState.stageLabel}
                </span>
              </div>
              <span
                data-testid="mo-overlap-percent"
                className="font-mono-tabular text-xs font-bold text-[#7C5CFF] dark:text-[#38BDF8]"
              >
                {Math.round(overlapProgress * 100)}% Overlap
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
                Separated AOs
              </span>
              <input
                type="range"
                aria-label="Orbital overlap bond formation progress"
                min={0}
                max={100}
                step={1}
                value={Math.round(overlapProgress * 100)}
                onChange={(e) => {
                  setIsAnimatingOverlap(false);
                  setOverlapProgress(Number(e.target.value) / 100);
                }}
                className="flex-1 accent-[#7C5CFF] cursor-pointer"
              />
              <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
                Bonded MO
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Interactive MO Energy Level Correlation Diagram */}
        <div className="lg:col-span-5 ios-card p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                MO Energy Level Diagram
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {system.aoDiagramTitle} → Molecular Orbitals
              </p>
            </div>
            <div className="px-2.5 py-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-right">
              <span className="block text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wide">
                Bond Order
              </span>
              <span
                data-testid="mo-bond-order"
                className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399]"
              >
                {electronStats.bondOrder.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Crisp SVG Correlation Energy Diagram */}
          <div className="w-full rounded-2xl bg-[#070B14] border border-[#283757] p-2.5">
            <svg
              viewBox="0 0 380 340"
              className="w-full h-auto max-h-[345px] select-none"
              role="img"
              aria-label={`Molecular orbital energy diagram for ${system.name}`}
            >
              {/* Subtle Energy Axis */}
              <defs>
                <marker
                  id="mo-energy-arrow"
                  viewBox="0 0 10 10"
                  refX="5"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 10 L 5 0 L 10 10 z" fill="#64748B" />
                </marker>
              </defs>

              <line
                x1="20"
                y1="316"
                x2="20"
                y2="24"
                stroke="#475569"
                strokeWidth="1.5"
                markerEnd="url(#mo-energy-arrow)"
              />
              <text
                x="12"
                y="175"
                fill="#94A3B8"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                transform="rotate(-90 12 175)"
                textAnchor="middle"
              >
                ENERGY (E)
              </text>

              {/* Column Headers */}
              <text
                x="56"
                y="18"
                fill="#94A3B8"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                textAnchor="middle"
              >
                AO (C1)
              </text>
              <text
                x="190"
                y="18"
                fill="#38BDF8"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                textAnchor="middle"
              >
                MOs ({system.formula})
              </text>
              <text
                x="324"
                y="18"
                fill="#94A3B8"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                textAnchor="middle"
              >
                AO (C2)
              </text>

              {/* Non-bonding Zero Energy Reference Line */}
              <line
                x1="32"
                y1="170"
                x2="362"
                y2="170"
                stroke="#1E293B"
                strokeDasharray="3 4"
                strokeWidth="1"
              />

              {/* Dashed Correlation Lines from Left & Right AOs to Central MOs */}
              {system.aoReferences.map((ao) => {
                const aoY = 26 + (ao.diagramY / 100) * 290;
                return ao.correlatesToIds.map((moId) => {
                  const lvl = system.levels.find((l) => l.id === moId);
                  if (!lvl) return null;
                  const bar = getMoBarGeometry(lvl);
                  const isSel = lvl.id === activeLevel.id;
                  return (
                    <g key={`${ao.id}-${moId}`}>
                      <line
                        x1="76"
                        y1={aoY}
                        x2={bar.x1}
                        y2={bar.y}
                        stroke={isSel ? (lvl.isAntibonding ? '#FB7185' : '#38BDF8') : '#334155'}
                        strokeWidth={isSel ? 1.5 : 1}
                        strokeDasharray="3 3"
                        opacity={isSel ? 0.9 : 0.55}
                      />
                      <line
                        x1="304"
                        y1={aoY}
                        x2={bar.x2}
                        y2={bar.y}
                        stroke={isSel ? (lvl.isAntibonding ? '#FB7185' : '#38BDF8') : '#334155'}
                        strokeWidth={isSel ? 1.5 : 1}
                        strokeDasharray="3 3"
                        opacity={isSel ? 0.9 : 0.55}
                      />
                    </g>
                  );
                });
              })}

              {/* Left & Right Atomic Orbital Bars */}
              {system.aoReferences.map((ao) => {
                const aoY = 26 + (ao.diagramY / 100) * 290;
                return (
                  <g key={ao.id}>
                    {/* Left C1 AO */}
                    <line
                      x1="36"
                      y1={aoY}
                      x2="76"
                      y2={aoY}
                      stroke="#64748B"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <text
                      x="56"
                      y={aoY + 13}
                      fill="#94A3B8"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {ao.label}
                    </text>
                    <text
                      x="56"
                      y={aoY - 5}
                      fill="#CBD5E1"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {ao.electronsPerSide === 2 ? '↑ ↑' : '↑'}
                    </text>

                    {/* Right C2 AO */}
                    <line
                      x1="304"
                      y1={aoY}
                      x2="344"
                      y2={aoY}
                      stroke="#64748B"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <text
                      x="324"
                      y={aoY + 13}
                      fill="#94A3B8"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {ao.label}
                    </text>
                    <text
                      x="324"
                      y={aoY - 5}
                      fill="#CBD5E1"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {ao.electronsPerSide === 2 ? '↓ ↓' : '↓'}
                    </text>
                  </g>
                );
              })}

              {/* Centered HOMO -> LUMO ΔE Gap Pill (never collides with side AOs) */}
              {homoLevel && lumoLevel && (
                <g>
                  <line
                    x1="190"
                    y1={homoY - 19}
                    x2="190"
                    y2={lumoY + 19}
                    stroke="#FBBF24"
                    strokeWidth="1.2"
                    strokeDasharray="2 2"
                    opacity="0.85"
                  />
                  <rect
                    x="159"
                    y={(homoY + lumoY) / 2 - 8}
                    width="62"
                    height="15"
                    rx="4"
                    fill="#0D1322"
                    stroke="#FBBF24"
                    strokeWidth="0.9"
                  />
                  <text
                    x="190"
                    y={(homoY + lumoY) / 2 + 2.5}
                    fill="#FBBF24"
                    fontSize="8.2"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    ΔE {system.homoLumoGapEv}eV
                  </text>
                </g>
              )}

              {/* Clickable Central Molecular Orbital Levels */}
              {system.levels.map((lvl) => {
                const bar = getMoBarGeometry(lvl);
                const isSelected = lvl.id === activeLevel.id;
                const strokeColor = isSelected
                  ? lvl.isAntibonding
                    ? '#FB7185'
                    : '#38BDF8'
                  : lvl.isAntibonding
                    ? '#9F1239'
                    : '#0EA5E9';

                return (
                  <g
                    key={lvl.id}
                    onClick={() => setSelectedLevelId(lvl.id)}
                    className="cursor-pointer"
                  >
                    {/* Generous clickable hit box */}
                    <rect
                      x={bar.x1 - 7}
                      y={bar.y - 18}
                      width={bar.x2 - bar.x1 + 14}
                      height={36}
                      rx={8}
                      fill={
                        isSelected
                          ? lvl.isAntibonding
                            ? 'rgba(251, 113, 133, 0.16)'
                            : 'rgba(56, 189, 248, 0.16)'
                          : 'transparent'
                      }
                      stroke={isSelected ? strokeColor : 'transparent'}
                      strokeWidth={1.2}
                    />

                    {/* Energy Level Bar */}
                    <line
                      x1={bar.x1}
                      y1={bar.y}
                      x2={bar.x2}
                      y2={bar.y}
                      stroke={strokeColor}
                      strokeWidth={isSelected ? 3.8 : 2.8}
                      strokeLinecap="round"
                    />

                    {/* Spin-paired electrons (↑↓) */}
                    {lvl.electrons >= 2 && (
                      <text
                        x={bar.cx}
                        y={bar.y - 5}
                        fill={isSelected ? '#FFFFFF' : '#34D399'}
                        fontSize="13"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                      >
                        ↑↓
                      </text>
                    )}

                    {/* Symbol label below bar */}
                    <text
                      x={bar.cx}
                      y={bar.y + 13}
                      fill={isSelected ? '#F8FAFC' : '#CBD5E1'}
                      fontSize="10"
                      fontWeight={isSelected ? '700' : '600'}
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {lvl.symbol}
                    </text>

                    {/* HOMO / LUMO Tag (cleanly placed left of center bar with clear gap) */}
                    {lvl.isHomo && lvl.degenerateSlot !== 'right' && (
                      <g>
                        <rect
                          x={bar.x1 - 39}
                          y={bar.y - 7}
                          width="28"
                          height="13"
                          rx="3.5"
                          fill="#0D1322"
                          stroke="#34D399"
                          strokeWidth="0.9"
                        />
                        <text
                          x={bar.x1 - 25}
                          y={bar.y + 2}
                          fill="#34D399"
                          fontSize="7.2"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                          textAnchor="middle"
                        >
                          HOMO
                        </text>
                      </g>
                    )}

                    {lvl.isLumo && lvl.degenerateSlot !== 'right' && (
                      <g>
                        <rect
                          x={bar.x1 - 39}
                          y={bar.y - 7}
                          width="28"
                          height="13"
                          rx="3.5"
                          fill="#0D1322"
                          stroke="#FBBF24"
                          strokeWidth="0.9"
                        />
                        <text
                          x={bar.x1 - 25}
                          y={bar.y + 2}
                          fill="#FBBF24"
                          fontSize="7.2"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                          textAnchor="middle"
                        >
                          LUMO
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Native Accessible Orbital Level Buttons (High → Low Energy) */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Select Molecular Orbital (High → Low E)
            </span>
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Molecular orbital energy levels">
              {[...system.levels]
                .sort((a, b) => a.diagramY - b.diagramY)
                .map((lvl) => {
                  const selected = lvl.id === activeLevel.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedLevelId(lvl.id)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        selected
                          ? lvl.isAntibonding
                            ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-[#FB7185] shadow-xs'
                            : 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-[#38BDF8] shadow-xs'
                          : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-xs font-bold block truncate">
                          {lvl.shortLabel}
                        </span>
                        <span className="text-[10px] opacity-80 block truncate">
                          {lvl.isHomo ? 'HOMO · 2e⁻' : lvl.isLumo ? 'LUMO · 0e⁻' : lvl.electrons > 0 ? `${lvl.electrons}e⁻ Bonding` : '0e⁻ Empty'}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-bold shrink-0">
                        {lvl.electrons >= 2 ? '↑↓' : '—'}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Analytical Readouts: Orbital Physics + Bond Metrics + JEE Advanced Insight */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Active MO Wavefunction & Nodal Structure */}
        <div className="ios-card p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {activeLevel.title}
            </h3>
            <span className="font-mono-tabular text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
              {activeLevel.symmetryLabel}
            </span>
          </div>
          <p className="text-xs font-semibold text-sky-600 dark:text-[#38BDF8]">
            {activeLevel.overlapType}
          </p>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {activeLevel.explanation}
          </p>
          <div className="pt-1 flex items-center gap-3 font-mono-tabular text-[11px]">
            <span className="text-[var(--text-muted)]">
              Interatomic Nodes:{' '}
              <strong className="text-[var(--text-primary)]">{activeLevel.interatomicNodes}</strong>
            </span>
            <span className="text-[var(--text-muted)]">
              Occupancy:{' '}
              <strong className="text-[var(--text-primary)]">{activeLevel.electrons} e⁻</strong>
            </span>
          </div>
        </div>

        {/* Card 2: Quantitative Bonding & UV-Vis Spectroscopy */}
        <div className="ios-card p-4 sm:p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Hybridization & Spectroscopy Metrics
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <span className="text-[10px] font-semibold text-[var(--text-muted)] block">
                Hybridization
              </span>
              <span className="font-mono-tabular text-xs font-bold text-[var(--text-primary)]">
                {system.hybridization} ({system.sCharacterPct}% s)
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <span className="text-[10px] font-semibold text-[var(--text-muted)] block">
                C–C Length / Energy
              </span>
              <span className="font-mono-tabular text-xs font-bold text-[var(--text-primary)]">
                {system.ccBondLengthAngstrom.toFixed(2)} Å · {system.ccBondEnergyKjMol} kJ
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <span className="text-[10px] font-semibold text-[var(--text-muted)] block">
                Bond Order (N_b−N_a)/2
              </span>
              <span className="font-mono-tabular text-xs font-bold text-emerald-600 dark:text-[#34D399]">
                ({electronStats.bondingElectrons} − {electronStats.antibondingElectrons}) / 2 ={' '}
                {electronStats.bondOrder.toFixed(1)}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <span className="text-[10px] font-semibold text-[var(--text-muted)] block">
                HOMO→LUMO (π→π*)
              </span>
              <span className="font-mono-tabular text-xs font-bold text-amber-600 dark:text-[#FBBF24]">
                {system.homoLumoGapEv} eV · λ {system.uvLambdaMaxNm} nm
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: JEE Advanced Reactivity & Rotation Insight */}
        <div className="ios-card p-4 sm:p-5 space-y-2.5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            JEE Advanced Bonding & Reactivity
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)]">Rotation & Geometry: </strong>
            {system.rotationBarrierNote}
          </p>
          <div className="p-2.5 rounded-xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/25 text-xs text-[var(--text-primary)] leading-relaxed">
            <strong className="text-[#6D4AFF] dark:text-[#A78BFA]">Exam Insight: </strong>
            {system.jeeTip}
          </div>
        </div>
      </div>
    </div>
  );
};
