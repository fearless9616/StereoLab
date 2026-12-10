import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Eye,
  EyeOff,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  computeCyclohexaneChairFlip,
  CYCLOHEXANE_SUBSTITUENTS,
  type CyclohexaneSubstituent,
} from '../chemistry/engine';

interface Point2D {
  x: number;
  y: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPts(a: Point2D[], b: Point2D[], t: number): Point2D[] {
  return a.map((pt, i) => ({
    x: lerp(pt.x, b[i].x, t),
    y: lerp(pt.y, b[i].y, t),
  }));
}

/**
 * Canonical 2.5D perspective ring coordinates for C1..C6 (viewBox 0..340 x 0..240)
 * C1 = right flap, C2 = front-right, C3 = front-left, C4 = left flap, C5 = back-left, C6 = back-right
 * In Chair 1: C1 is UP-RIGHT, C4 is DOWN-LEFT (C1 axial points straight UP).
 * In Boat:    C1 is UP-RIGHT, C4 is UP-LEFT (both flaps pointing UP -> flagpole clash!).
 * In Chair 2: C1 is DOWN-RIGHT, C4 is UP-LEFT (C1 former axial is now Equatorial-UP!).
 */
const RING_CHAIR_1: Point2D[] = [
  { x: 252, y: 92 },  // C1 (right flap UP)
  { x: 204, y: 150 }, // C2 (front-right DOWN)
  { x: 118, y: 132 }, // C3 (front-left UP)
  { x: 84, y: 162 },  // C4 (left flap DOWN)
  { x: 132, y: 102 }, // C5 (back-left UP)
  { x: 218, y: 118 }, // C6 (back-right DOWN)
];

const RING_HALF_CHAIR_1: Point2D[] = [
  { x: 254, y: 98 },  // C1 still slightly UP
  { x: 206, y: 144 }, // C2
  { x: 120, y: 132 }, // C3
  { x: 82, y: 126 },  // C4 flattened toward plane
  { x: 132, y: 106 }, // C5
  { x: 218, y: 118 }, // C6
];

const RING_TWIST_BOAT_1: Point2D[] = [
  { x: 252, y: 96 },  // C1 UP
  { x: 202, y: 148 }, // C2 DOWN
  { x: 124, y: 142 }, // C3 slightly twisted DOWN
  { x: 88, y: 104 },  // C4 UP
  { x: 136, y: 114 }, // C5 twisted
  { x: 216, y: 124 }, // C6
];

const RING_BOAT: Point2D[] = [
  { x: 250, y: 90 },  // C1 flagpole UP
  { x: 204, y: 148 }, // C2 bottom
  { x: 128, y: 148 }, // C3 bottom
  { x: 86, y: 90 },   // C4 flagpole UP
  { x: 134, y: 120 }, // C5 back bottom
  { x: 210, y: 120 }, // C6 back bottom
];

const RING_TWIST_BOAT_2: Point2D[] = [
  { x: 252, y: 104 }, // C1 dipping
  { x: 204, y: 144 }, // C2
  { x: 124, y: 148 }, // C3
  { x: 86, y: 96 },   // C4 UP
  { x: 132, y: 118 }, // C5
  { x: 214, y: 112 }, // C6
];

const RING_HALF_CHAIR_2: Point2D[] = [
  { x: 254, y: 126 }, // C1 flattened toward plane
  { x: 206, y: 134 }, // C2
  { x: 120, y: 144 }, // C3
  { x: 84, y: 98 },   // C4 UP
  { x: 132, y: 116 }, // C5
  { x: 218, y: 106 }, // C6
];

const RING_CHAIR_2: Point2D[] = [
  { x: 252, y: 160 }, // C1 (right flap DOWN)
  { x: 204, y: 124 }, // C2 (front-right UP)
  { x: 118, y: 148 }, // C3 (front-left DOWN)
  { x: 84, y: 92 },   // C4 (left flap UP)
  { x: 132, y: 116 }, // C5 (back-left DOWN)
  { x: 218, y: 100 }, // C6 (back-right UP)
];

const KEYFRAMES: Array<{ p: number; pts: Point2D[] }> = [
  { p: 0, pts: RING_CHAIR_1 },
  { p: 16, pts: RING_HALF_CHAIR_1 },
  { p: 33, pts: RING_TWIST_BOAT_1 },
  { p: 50, pts: RING_BOAT },
  { p: 67, pts: RING_TWIST_BOAT_2 },
  { p: 84, pts: RING_HALF_CHAIR_2 },
  { p: 100, pts: RING_CHAIR_2 },
];

// Bond vector offsets for UP-bond and DOWN-bond at each carbon in Chair 1 vs Chair 2.
// Critical stereochemical truth: an "UP" bond stays UP during a ring flip,
// but switches cleanly between Axial (vertical) and Equatorial (angled outward)!
const UP_BOND_CHAIR_1: Point2D[] = [
  { x: 0, y: -42 },   // C1 UP = Axial
  { x: 34, y: -14 },  // C2 UP = Equatorial
  { x: 0, y: -42 },   // C3 UP = Axial
  { x: -34, y: -14 }, // C4 UP = Equatorial
  { x: 0, y: -42 },   // C5 UP = Axial
  { x: 34, y: -14 },  // C6 UP = Equatorial
];

const UP_BOND_CHAIR_2: Point2D[] = [
  { x: 36, y: -14 },  // C1 UP = Equatorial (flipped from Axial!)
  { x: 0, y: -42 },   // C2 UP = Axial
  { x: -34, y: -14 }, // C3 UP = Equatorial
  { x: 0, y: -42 },   // C4 UP = Axial
  { x: -34, y: -14 }, // C5 UP = Equatorial
  { x: 0, y: -42 },   // C6 UP = Axial
];

const DOWN_BOND_CHAIR_1: Point2D[] = [
  { x: 34, y: 14 },   // C1 DOWN = Equatorial
  { x: 0, y: 42 },    // C2 DOWN = Axial
  { x: -34, y: 14 },  // C3 DOWN = Equatorial
  { x: 0, y: 42 },    // C4 DOWN = Axial
  { x: -34, y: 14 },  // C5 DOWN = Equatorial
  { x: 0, y: 42 },    // C6 DOWN = Axial
];

const DOWN_BOND_CHAIR_2: Point2D[] = [
  { x: 0, y: 42 },    // C1 DOWN = Axial (flipped from Equatorial!)
  { x: 34, y: 14 },   // C2 DOWN = Equatorial
  { x: 0, y: 42 },    // C3 DOWN = Axial
  { x: -34, y: 14 },  // C4 DOWN = Equatorial
  { x: 0, y: 42 },    // C5 DOWN = Axial
  { x: 34, y: 14 },   // C6 DOWN = Equatorial
];

const SNAP_STAGES = [
  { p: 0, label: 'Chair 1' },
  { p: 16, label: 'Half-Chair' },
  { p: 33, label: 'Twist-Boat' },
  { p: 50, label: 'Boat' },
  { p: 84, label: 'Half-Chair 2' },
  { p: 100, label: 'Chair 2' },
];

function sampleRingPoints(progress: number): Point2D[] {
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const k0 = KEYFRAMES[i];
    const k1 = KEYFRAMES[i + 1];
    if (progress >= k0.p && progress <= k1.p) {
      const t = (progress - k0.p) / (k1.p - k0.p);
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      return lerpPts(k0.pts, k1.pts, ease);
    }
  }
  return RING_CHAIR_2;
}

export const CyclohexaneChairWidget: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const [substituent, setSubstituent] = useState<CyclohexaneSubstituent>('CH3');
  const [isPlaying, setIsPlaying] = useState(false);

  // Explicit Axial & Equatorial bond visibility toggles
  const [showAxial, setShowAxial] = useState(true);
  const [showEquatorial, setShowEquatorial] = useState(true);
  const [showDiaxialGuides, setShowDiaxialGuides] = useState(true);

  // Direction state for smooth auto-animation or 1-click Flip Chair
  const directionRef = useRef<1 | -1>(1);
  const targetStopRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;

      setProgress((prev) => {
        const speed = 34; // % per second (~2.9s per full chair flip)
        let next = prev + directionRef.current * speed * dt;

        // If doing a 1-click Flip Chair target stop
        if (targetStopRef.current !== null) {
          if (
            (directionRef.current === 1 && next >= targetStopRef.current) ||
            (directionRef.current === -1 && next <= targetStopRef.current)
          ) {
            const finalP = targetStopRef.current;
            targetStopRef.current = null;
            setIsPlaying(false);
            return finalP;
          }
          return next;
        }

        // Continuous bounce Chair 1 <-> Chair 2
        if (next >= 100) {
          next = 100;
          directionRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          directionRef.current = 1;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const flipState = useMemo(
    () => computeCyclohexaneChairFlip(progress, substituent),
    [progress, substituent],
  );

  const subInfo = CYCLOHEXANE_SUBSTITUENTS[substituent];
  const ringPts = useMemo(() => sampleRingPoints(progress), [progress]);
  const frac = progress / 100;

  // Potential energy curve SVG path across 0..100
  const maxEnergyAxis = useMemo(
    () => Math.max(52, 48 + subInfo.aValueKjMol * 0.65),
    [subInfo.aValueKjMol],
  );

  const energyCurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let p = 0; p <= 100; p += 1) {
      const e = computeCyclohexaneChairFlip(p, substituent).energyKjMol;
      const x = 36 + (p / 100) * 340;
      const y = 152 - (e / maxEnergyAxis) * 124;
      pts.push(`${p === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [substituent, maxEnergyAxis]);

  const activeDot = useMemo(() => {
    const x = 36 + (progress / 100) * 340;
    const y = 152 - (flipState.energyKjMol / maxEnergyAxis) * 124;
    return { x, y };
  }, [progress, flipState.energyKjMol, maxEnergyAxis]);

  const handleOneClickFlip = () => {
    const dest = progress < 50 ? 100 : 0;
    directionRef.current = dest === 100 ? 1 : -1;
    targetStopRef.current = dest;
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    targetStopRef.current = null;
    if (!isPlaying && progress >= 99) directionRef.current = -1;
    if (!isPlaying && progress <= 1) directionRef.current = 1;
    setIsPlaying((p) => !p);
  };

  // Determine whether each carbon's UP / DOWN bond is currently acting as Axial or Equatorial
  const inSecondHalf = progress >= 50;

  // Compute live bond endpoints for all 6 carbons
  const bondDescriptors = useMemo(() => {
    return ringPts.map((c, idx) => {
      const upVec = {
        x: lerp(UP_BOND_CHAIR_1[idx].x, UP_BOND_CHAIR_2[idx].x, frac),
        y: lerp(UP_BOND_CHAIR_1[idx].y, UP_BOND_CHAIR_2[idx].y, frac),
      };
      const dnVec = {
        x: lerp(DOWN_BOND_CHAIR_1[idx].x, DOWN_BOND_CHAIR_2[idx].x, frac),
        y: lerp(DOWN_BOND_CHAIR_1[idx].y, DOWN_BOND_CHAIR_2[idx].y, frac),
      };

      // Even index (C1=0, C3=2, C5=4): UP is Axial in Chair 1, Equatorial in Chair 2
      const upIsAxialInChair1 = idx % 2 === 0;
      const upRole: 'axial' | 'equatorial' = inSecondHalf
        ? upIsAxialInChair1
          ? 'equatorial'
          : 'axial'
        : upIsAxialInChair1
          ? 'axial'
          : 'equatorial';
      const downRole: 'axial' | 'equatorial' = upRole === 'axial' ? 'equatorial' : 'axial';

      return {
        idx,
        c,
        upEnd: { x: c.x + upVec.x, y: c.y + upVec.y },
        dnEnd: { x: c.x + dnVec.x, y: c.y + dnVec.y },
        upRole,
        downRole,
      };
    });
  }, [ringPts, frac, inSecondHalf]);

  const isNearBoat = progress >= 40 && progress <= 60;
  const isNearChair1 = progress <= 22;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header + Substituent Selector */}
      <div className="ios-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">
            Conformational Analysis Widget
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            Cyclohexane Chair-Flip & Axial/Equatorial Lab
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Animate the complete C₆H₁₂ ring flip across Half-Chair, Twist-Boat, and Boat states while tracking axial ↔ equatorial bond interconversion.
          </p>
        </div>

        {/* Substituent Selector (A-Value Locking) */}
        <div
          role="group"
          aria-label="Select cyclohexane C1 substituent"
          className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
        >
          {(['H', 'CH3', 'tBu'] as const).map((subId) => {
            const active = substituent === subId;
            return (
              <button
                key={subId}
                type="button"
                onClick={() => setSubstituent(subId)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#7C5CFF] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {CYCLOHEXANE_SUBSTITUENTS[subId].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Grid: Animated Ring Visual + Potential Energy Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Animated Cyclohexane Ring + Axial/Equatorial Bond Toggles */}
        <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Live Ring Geometry
              </span>
              <p
                data-testid="chair-sub-position"
                className="font-display text-sm font-bold text-[var(--text-primary)]"
              >
                C1 {subInfo.formula} Position:{' '}
                <span
                  className={
                    flipState.substituentPosition === 'Equatorial'
                      ? 'text-emerald-600 dark:text-[#34D399]'
                      : flipState.substituentPosition === 'Axial'
                        ? 'text-rose-500 dark:text-[#FB7185]'
                        : 'text-amber-600 dark:text-[#FBBF24]'
                  }
                >
                  {flipState.substituentPosition}
                </span>
              </p>
            </div>

            {/* 1-Click Flip & Play/Pause Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleOneClickFlip}
                data-testid="chair-flip-btn"
                className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Flip Chair</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause chair-flip animation' : 'Play continuous chair-flip animation'}
                className="px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
            </div>
          </div>

          {/* Axial & Equatorial Bond Visibility Toggle Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={showAxial}
              onClick={() => setShowAxial((v) => !v)}
              data-testid="toggle-axial-bonds"
              className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                showAxial
                  ? 'bg-rose-500/15 border-rose-500/60 text-rose-600 dark:text-[#FB7185]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {showAxial ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Axial Bonds (a)</span>
            </button>

            <button
              type="button"
              aria-pressed={showEquatorial}
              onClick={() => setShowEquatorial((v) => !v)}
              data-testid="toggle-equatorial-bonds"
              className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                showEquatorial
                  ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-600 dark:text-[#34D399]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {showEquatorial ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Equatorial Bonds (e)</span>
            </button>

            <button
              type="button"
              aria-pressed={showDiaxialGuides}
              onClick={() => setShowDiaxialGuides((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                showDiaxialGuides
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-600 dark:text-[#FBBF24]'
                  : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Steric Clashes</span>
            </button>
          </div>

          {/* Animated SVG Cyclohexane Chair-Flip Stage */}
          <div className="rounded-2xl bg-[#090B16] border border-white/10 p-3 relative overflow-hidden">
            <svg
              viewBox="0 0 340 230"
              className="w-full h-56 overflow-visible"
              role="img"
              aria-label={`Animated cyclohexane ring in ${flipState.conformerName} conformation`}
            >
              {/* Subtle reference plane grid */}
              <ellipse
                cx="168"
                cy="126"
                rx="116"
                ry="32"
                fill="none"
                stroke="#7C5CFF"
                strokeOpacity="0.16"
                strokeDasharray="4 4"
              />

              {/* 1,3-Diaxial clash guides in Chair 1 when bulky group is Axial */}
              {showDiaxialGuides && showAxial && isNearChair1 && substituent !== 'H' && (
                <g opacity={Math.max(0, 1 - progress / 22)}>
                  <line
                    x1={bondDescriptors[0].upEnd.x}
                    y1={bondDescriptors[0].upEnd.y}
                    x2={bondDescriptors[2].upEnd.x}
                    y2={bondDescriptors[2].upEnd.y}
                    stroke="#FBBF24"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={bondDescriptors[0].upEnd.x}
                    y1={bondDescriptors[0].upEnd.y}
                    x2={bondDescriptors[4].upEnd.x}
                    y2={bondDescriptors[4].upEnd.y}
                    stroke="#FBBF24"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="186"
                    y="38"
                    textAnchor="middle"
                    fill="#FBBF24"
                    className="text-[10px] font-mono-tabular font-bold"
                  >
                    1,3-Diaxial Clash (+{subInfo.aValueKjMol} kJ/mol)
                  </text>
                </g>
              )}

              {/* Flagpole H···H interaction arc in Boat conformation */}
              {showDiaxialGuides && isNearBoat && (
                <g opacity={Math.max(0, 1 - Math.abs(progress - 50) / 12)}>
                  <path
                    d={`M ${ringPts[3].x + 12} ${ringPts[3].y - 16} Q 168 38 ${ringPts[0].x - 12} ${ringPts[0].y - 16}`}
                    fill="none"
                    stroke="#FB7185"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="168"
                    y="40"
                    textAnchor="middle"
                    fill="#FB7185"
                    className="text-[10px] font-mono-tabular font-bold"
                  >
                    Flagpole H···H Repulsion
                  </text>
                </g>
              )}

              {/* Back ring bonds (C4-C5, C5-C6, C6-C1) */}
              {[
                [3, 4],
                [4, 5],
                [5, 0],
              ].map(([a, b]) => (
                <line
                  key={`back-${a}-${b}`}
                  x1={ringPts[a].x}
                  y1={ringPts[a].y}
                  x2={ringPts[b].x}
                  y2={ringPts[b].y}
                  stroke="#64748B"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              ))}

              {/* Axial & Equatorial C–H / C–R Bonds */}
              {bondDescriptors.map(({ idx, c, upEnd, dnEnd, upRole, downRole }) => {
                const isSub = idx === 0 && substituent !== 'H';
                const showUp =
                  isSub || (upRole === 'axial' ? showAxial : showEquatorial);
                const showDn = downRole === 'axial' ? showAxial : showEquatorial;

                const upColor =
                  upRole === 'axial' ? '#FB7185' : '#34D399';
                const dnColor =
                  downRole === 'axial' ? '#FB7185' : '#34D399';

                return (
                  <g key={`bonds-${idx}`}>
                    {showUp && (
                      <>
                        <line
                          x1={c.x}
                          y1={c.y}
                          x2={upEnd.x}
                          y2={upEnd.y}
                          stroke={isSub ? '#A78BFA' : upColor}
                          strokeWidth={isSub ? 4.2 : 2.3}
                          strokeLinecap="round"
                        />
                        {isSub ? (
                          <g>
                            <circle
                              cx={upEnd.x}
                              cy={upEnd.y}
                              r={substituent === 'tBu' ? 15 : 12}
                              fill={upRole === 'axial' ? '#FB7185' : '#34D399'}
                              stroke="#FFFFFF"
                              strokeWidth="2"
                            />
                            <text
                              x={upEnd.x}
                              y={upEnd.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#090A14"
                              className="text-[9px] font-mono-tabular font-extrabold"
                            >
                              {subInfo.formula}
                            </text>
                          </g>
                        ) : (
                          <text
                            x={upEnd.x}
                            y={upEnd.y - 6}
                            textAnchor="middle"
                            fill={upColor}
                            className="text-[9px] font-mono-tabular font-bold"
                          >
                            {upRole === 'axial' ? 'a' : 'e'}
                          </text>
                        )}
                      </>
                    )}

                    {showDn && (
                      <>
                        <line
                          x1={c.x}
                          y1={c.y}
                          x2={dnEnd.x}
                          y2={dnEnd.y}
                          stroke={dnColor}
                          strokeWidth="2.1"
                          strokeOpacity="0.82"
                          strokeLinecap="round"
                        />
                        <text
                          x={dnEnd.x}
                          y={dnEnd.y + 11}
                          textAnchor="middle"
                          fill={dnColor}
                          opacity="0.88"
                          className="text-[9px] font-mono-tabular font-bold"
                        >
                          {downRole === 'axial' ? 'a' : 'e'}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* Front bold ring bonds (C1-C2, C2-C3, C3-C4) for crisp 3D depth */}
              {[
                [0, 1],
                [1, 2],
                [2, 3],
              ].map(([a, b]) => (
                <line
                  key={`front-${a}-${b}`}
                  x1={ringPts[a].x}
                  y1={ringPts[a].y}
                  x2={ringPts[b].x}
                  y2={ringPts[b].y}
                  stroke="#E2E8F0"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              ))}

              {/* Carbon Vertex Nodes (C1..C6) */}
              {ringPts.map((pt, idx) => (
                <g key={`c-${idx}`}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === 0 ? 7.5 : 5.5}
                    fill={idx === 0 ? '#7C5CFF' : '#1E293B'}
                    stroke={idx === 0 ? '#FFFFFF' : '#94A3B8'}
                    strokeWidth="2"
                  />
                  {idx === 0 && (
                    <text
                      x={pt.x}
                      y={pt.y + 0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#FFFFFF"
                      className="text-[8px] font-mono-tabular font-bold"
                    >
                      1
                    </text>
                  )}
                </g>
              ))}
            </svg>

            {/* Color Legend Overlay */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] font-mono-tabular text-[#CBD5E1]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FB7185] inline-block" />
                Axial (a) · vertical
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] inline-block" />
                Equatorial (e) · outward
              </span>
              <span className="text-[#A78BFA]">UP stays UP on flip!</span>
            </div>
          </div>

          {/* Reaction Coordinate Scrubber + 6 Quick-Snap Buttons */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="chair-flip-slider" className="font-semibold text-[var(--text-secondary)]">
                Ring-Flip Coordinate
              </label>
              <span className="font-mono-tabular font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                {Math.round(progress)}%
              </span>
            </div>
            <input
              id="chair-flip-slider"
              type="range"
              aria-label="Cyclohexane chair-flip reaction coordinate"
              min={0}
              max={100}
              step={1}
              value={Math.round(progress)}
              onChange={(e) => {
                setIsPlaying(false);
                targetStopRef.current = null;
                setProgress(Number(e.target.value));
              }}
              className="w-full accent-[#7C5CFF]"
            />
            <div className="flex flex-wrap gap-1.5 justify-center">
              {SNAP_STAGES.map((st) => {
                const active = Math.abs(progress - st.p) <= 4;
                return (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      targetStopRef.current = null;
                      setProgress(st.p);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white'
                        : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Synchronized Animated Potential Energy Diagram + JEE Thermodynamics */}
        <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                Active Conformer
              </p>
              <h3
                data-testid="chair-conformer-name"
                className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]"
              >
                {flipState.conformerName}
              </h3>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[var(--text-muted)]">Relative Energy</p>
              <p
                data-testid="chair-energy-readout"
                className="font-mono-tabular text-2xl font-bold text-[#6D4AFF] dark:text-[#38BDF8]"
              >
                +{flipState.energyKjMol}{' '}
                <span className="text-xs font-normal text-[var(--text-secondary)]">kJ/mol</span>
              </p>
            </div>
          </div>

          {/* Animated Potential Energy Diagram SVG */}
          <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
            <svg
              viewBox="0 0 400 185"
              className="w-full h-48"
              role="img"
              aria-label="Cyclohexane chair-flip potential energy diagram"
            >
              <defs>
                <linearGradient id="chairEnergyGrad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor={substituent === 'H' ? '#34D399' : '#FB7185'} />
                  <stop offset="16%" stopColor="#FB7185" />
                  <stop offset="50%" stopColor="#FBBF24" />
                  <stop offset="84%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>

              {/* Y-axis horizontal reference grid lines */}
              {[0, 15, 30, 45].map((eVal) => {
                const y = 152 - (eVal / maxEnergyAxis) * 124;
                return (
                  <g key={eVal}>
                    <line
                      x1="36"
                      y1={y}
                      x2="376"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="30"
                      y={y + 3}
                      textAnchor="end"
                      fill="currentColor"
                      opacity="0.55"
                      className="text-[9px] font-mono-tabular"
                    >
                      {eVal}
                    </text>
                  </g>
                );
              })}

              {/* Potential Energy Curve */}
              <path
                d={energyCurvePath}
                fill="none"
                stroke="url(#chairEnergyGrad)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Stationary Key Labels along X-axis */}
              {[
                { p: 0, label: 'Chair 1' },
                { p: 16, label: 'HC' },
                { p: 33, label: 'TB' },
                { p: 50, label: 'Boat' },
                { p: 67, label: 'TB' },
                { p: 84, label: 'HC' },
                { p: 100, label: 'Chair 2' },
              ].map((m) => {
                const x = 36 + (m.p / 100) * 340;
                return (
                  <text
                    key={`${m.p}-${m.label}`}
                    x={x}
                    y="174"
                    textAnchor="middle"
                    fill="currentColor"
                    opacity="0.65"
                    className="text-[9px] font-mono-tabular"
                  >
                    {m.label}
                  </text>
                );
              })}

              {/* A-Value ΔG reference line when substituted */}
              {subInfo.aValueKjMol > 0 && (
                <g>
                  <line
                    x1="36"
                    y1={152 - (subInfo.aValueKjMol / maxEnergyAxis) * 124}
                    x2="376"
                    y2={152 - (subInfo.aValueKjMol / maxEnergyAxis) * 124}
                    stroke="#A78BFA"
                    strokeOpacity="0.45"
                    strokeDasharray="2 3"
                  />
                  <text
                    x="374"
                    y={148 - (subInfo.aValueKjMol / maxEnergyAxis) * 124}
                    textAnchor="end"
                    fill="#A78BFA"
                    className="text-[9px] font-mono-tabular font-bold"
                  >
                    ΔG (A-value) = {subInfo.aValueKjMol} kJ/mol
                  </text>
                </g>
              )}

              {/* Live Animated Tracker Drop Line + Glowing Marker */}
              <line
                x1={activeDot.x}
                y1={activeDot.y}
                x2={activeDot.x}
                y2="152"
                stroke="#7C5CFF"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={activeDot.x}
                cy={activeDot.y}
                r="9"
                fill="#7C5CFF"
                fillOpacity="0.22"
              />
              <circle
                cx={activeDot.x}
                cy={activeDot.y}
                r="5.5"
                fill="#7C5CFF"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </svg>
          </div>

          {/* Equilibrium Metrics Grid */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">
                A-Value (ΔG)
              </p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                {flipState.aValueKjMol.toFixed(1)} kJ/mol
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">
                Equatorial (298 K)
              </p>
              <p className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-[#34D399] mt-0.5">
                {flipState.equatorialPercentAt298K > 99.9
                  ? '>99.9%'
                  : `${flipState.equatorialPercentAt298K.toFixed(1)}%`}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <p className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">
                Flip Barrier
              </p>
              <p className="font-mono-tabular text-sm font-bold text-rose-500 dark:text-[#FB7185] mt-0.5">
                ~45 kJ/mol
              </p>
            </div>
          </div>

          {/* JEE Strain Breakdown Box */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] leading-relaxed space-y-1">
            <p className="font-bold text-[var(--text-primary)]">
              JEE Advanced Conformational Rule
            </p>
            <p>{flipState.strainBreakdown}</p>
            <p className="text-[11px] text-[var(--text-muted)] pt-0.5">{subInfo.summary}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
