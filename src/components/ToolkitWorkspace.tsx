import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Compass,
  Grid3X3,
  HelpCircle,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  Trophy,
  X,
  XCircle,
  Hexagon,
} from 'lucide-react';
import type {
  Molecule3D,
  NamedReaction,
  PeriodicElement,
  QuizStats,
  ViewPlanePreset,
} from '../types/chemistry';
import { BLOCK_COLORS, PERIODIC_ELEMENTS } from '../chemistry/elements';
import {
  computeDBE,
  computeNewmanPotentialEnergy,
  computeOpticalRotationMetrics,
  describeDbeInterpretations,
  parseChemicalFormula,
} from '../chemistry/engine';
import {
  CIP_CHALLENGES,
  NAMED_REACTIONS,
  STEREO_QUIZ_QUESTIONS,
} from '../chemistry/jeeData';
import { REAGENT_FLASHCARDS } from '../data/jeeSyllabus';
import { ALL_PRESET_MAP } from '../chemistry/presets';
import { MolecularViewport3D } from './MolecularViewport3D';
import { CyclohexaneChairWidget } from './CyclohexaneChairWidget';
import { MolecularOrbitalVisualizer } from './MolecularOrbitalVisualizer';

export type ToolkitToolId =
  | 'mo'
  | 'chair'
  | 'newman'
  | 'quiz'
  | 'flashcards'
  | 'cip'
  | 'periodic'
  | 'mw'
  | 'dbe'
  | 'reactions';

interface ToolkitWorkspaceProps {
  activeLabMolecule: Molecule3D;
  quizStats: QuizStats;
  onUpdateQuizStats: (next: QuizStats) => Promise<void>;
  onOpenInLab: (mol: Molecule3D) => void;
  masteredFlashcardIds: string[];
  onToggleFlashcardMastered: (cardId: string) => void;
  initialTool?: ToolkitToolId | null;
  onConsumeInitialTool?: () => void;
}

const TOOLS: Array<{
  id: ToolkitToolId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'mo', label: 'MO Orbitals (σ/π)', icon: Atom },
  { id: 'chair', label: 'Chair Flip (C₆H₁₂)', icon: Hexagon },
  { id: 'newman', label: 'Newman & Energy', icon: Activity },
  { id: 'quiz', label: '3D Stereo Quiz', icon: Trophy },
  { id: 'flashcards', label: 'Reagent Cards', icon: Sparkles },
  { id: 'cip', label: 'CIP Trainer', icon: Compass },
  { id: 'periodic', label: 'Periodic Table', icon: Grid3X3 },
  { id: 'mw', label: 'Molar Mass & %', icon: Scale },
  { id: 'dbe', label: 'DBE & Optical [α]', icon: Calculator },
  { id: 'reactions', label: 'Named Reactions', icon: BookOpen },
];

export const ToolkitWorkspace: React.FC<ToolkitWorkspaceProps> = ({
  activeLabMolecule,
  quizStats,
  onUpdateQuizStats,
  onOpenInLab,
  masteredFlashcardIds,
  onToggleFlashcardMastered,
  initialTool,
  onConsumeInitialTool,
}) => {
  const [activeTool, setActiveTool] = useState<ToolkitToolId>('mo');

  useEffect(() => {
    if (initialTool) {
      setActiveTool(initialTool);
      onConsumeInitialTool?.();
    }
  }, [initialTool, onConsumeInitialTool]);

  // --- Tool 1: Periodic Table state ---
  const [ptSearch, setPtSearch] = useState('');
  const [ptBlock, setPtBlock] = useState<'all' | 's' | 'p' | 'd' | 'f'>('all');
  const [selectedElement, setSelectedElement] = useState<PeriodicElement | null>(null);

  // --- Tool 2: MW & Composition state ---
  const [mwFormula, setMwFormula] = useState('CuSO4.5H2O');

  // --- Tool 3: DBE & Optical Rotation state ---
  const [dbeCounts, setDbeCounts] = useState({ C: 6, H: 6, N: 0, O: 0, X: 0 });
  const [dbeFormulaInput, setDbeFormulaInput] = useState('C6H6');
  const [optObsAlpha, setOptObsAlpha] = useState(6.0);
  const [optLengthDm, setOptLengthDm] = useState(1.0);
  const [optConc, setOptConc] = useState(0.2);
  const [optPureAlpha, setOptPureAlpha] = useState(50.0);

  // --- Tool 4: Newman Projection & Potential Energy Curve ---
  const [newmanSystem, setNewmanSystem] = useState<'butane' | 'ethane'>('butane');
  const [dihedralDeg, setDihedralDeg] = useState(180);

  // --- Tool 5: CIP Trainer state ---
  const [cipIndex, setCipIndex] = useState(0);
  const [cipPick, setCipPick] = useState<'A' | 'B' | null>(null);
  const [cipScore, setCipScore] = useState({ correct: 0, total: 0 });

  // --- Tool 6: 3D Rotatable Stereochemistry Quiz state ---
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizPlane, setQuizPlane] = useState<ViewPlanePreset>('FREE');
  const [mockMode, setMockMode] = useState(false);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(600);
  const [mockAnsweredCount, setMockAnsweredCount] = useState(0);
  const [mockCorrectCount, setMockCorrectCount] = useState(0);

  // --- Tool 7: Reagent Flashcards state ---
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);

  // --- Tool 8: Named Reactions state ---
  const [rxnSearch, setRxnSearch] = useState('');
  const [rxnClass, setRxnClass] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [rxnCategory, setRxnCategory] = useState<'All' | NamedReaction['category']>('All');

  useEffect(() => {
    if (!mockMode || mockSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setMockSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mockMode, mockSecondsLeft]);

  const matchingElementNumbers = useMemo(() => {
    const q = ptSearch.trim().toLowerCase();
    return new Set(
      PERIODIC_ELEMENTS.filter((el) => {
        if (ptBlock !== 'all' && el.block !== ptBlock) return false;
        if (!q) return true;
        return (
          el.name.toLowerCase().includes(q) ||
          el.symbol.toLowerCase().includes(q) ||
          String(el.number) === q
        );
      }).map((el) => el.number),
    );
  }, [ptSearch, ptBlock]);

  const mwParsed = useMemo(() => {
    try {
      return { ok: true as const, data: parseChemicalFormula(mwFormula) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Invalid chemical formula',
      };
    }
  }, [mwFormula]);

  const dbeValue = useMemo(
    () =>
      computeDBE({
        C: dbeCounts.C,
        H: dbeCounts.H,
        N: dbeCounts.N,
        O: dbeCounts.O,
        Cl: dbeCounts.X,
      }),
    [dbeCounts],
  );
  const dbeNotes = useMemo(() => describeDbeInterpretations(dbeValue), [dbeValue]);
  const optMetrics = useMemo(
    () =>
      computeOpticalRotationMetrics({
        observedRotationDeg: optObsAlpha,
        pathLengthDm: optLengthDm,
        concentrationGPerMl: optConc,
        pureSpecificRotationDeg: optPureAlpha,
      }),
    [optObsAlpha, optLengthDm, optConc, optPureAlpha],
  );

  // Newman curve points & active conformer state
  const newmanEnergy = useMemo(
    () => computeNewmanPotentialEnergy(dihedralDeg, newmanSystem),
    [dihedralDeg, newmanSystem],
  );

  const newmanCurvePath = useMemo(() => {
    const pts: string[] = [];
    const maxE = newmanSystem === 'butane' ? 21 : 14;
    for (let deg = 0; deg <= 360; deg += 5) {
      const e = computeNewmanPotentialEnergy(deg, newmanSystem).energyKjMol;
      const x = 32 + (deg / 360) * 336;
      const y = 148 - (e / maxE) * 116;
      pts.push(`${deg === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [newmanSystem]);

  const newmanActiveDot = useMemo(() => {
    const maxE = newmanSystem === 'butane' ? 21 : 14;
    return {
      x: 32 + (dihedralDeg / 360) * 336,
      y: 148 - (newmanEnergy.energyKjMol / maxE) * 116,
    };
  }, [dihedralDeg, newmanEnergy.energyKjMol, newmanSystem]);

  const cipChallenge = CIP_CHALLENGES[cipIndex];
  const handleCipChoose = (choice: 'A' | 'B') => {
    if (cipPick !== null) return;
    setCipPick(choice);
    setCipScore((prev) => ({
      correct: prev.correct + (choice === cipChallenge.winner ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  const currentQuestion = STEREO_QUIZ_QUESTIONS[quizIndex];
  const handleQuizAnswer = async (optionIdx: number) => {
    if (quizSelectedOption !== null) return;
    setQuizSelectedOption(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;

    if (mockMode) {
      setMockAnsweredCount((n) => n + 1);
      if (isCorrect) setMockCorrectCount((n) => n + 1);
    }

    const nextStreak = isCorrect ? quizStats.currentStreak + 1 : 0;
    const nextStats: QuizStats = {
      totalAnswered: quizStats.totalAnswered + 1,
      totalCorrect: quizStats.totalCorrect + (isCorrect ? 1 : 0),
      currentStreak: nextStreak,
      bestStreak: Math.max(quizStats.bestStreak, nextStreak),
      updatedAt: new Date().toISOString(),
    };
    await onUpdateQuizStats(nextStats);
  };

  const filteredReactions = useMemo(() => {
    const q = rxnSearch.trim().toLowerCase();
    return NAMED_REACTIONS.filter((r) => {
      if (rxnClass !== 'All' && r.classLevel !== rxnClass) return false;
      if (rxnCategory !== 'All' && r.category !== rxnCategory) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.reagents.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.stereoRule.toLowerCase().includes(q)
      );
    });
  }, [rxnSearch, rxnClass, rxnCategory]);

  const applyDbeFormula = (formula: string) => {
    setDbeFormulaInput(formula);
    try {
      const parsed = parseChemicalFormula(formula);
      setDbeCounts({
        C: parsed.counts.C || 0,
        H: parsed.counts.H || 0,
        N: parsed.counts.N || 0,
        O: parsed.counts.O || 0,
        X:
          (parsed.counts.F || 0) +
          (parsed.counts.Cl || 0) +
          (parsed.counts.Br || 0) +
          (parsed.counts.I || 0),
      });
    } catch {
      // allow user to keep typing
    }
  };

  const accuracyPct =
    quizStats.totalAnswered > 0
      ? Math.round((quizStats.totalCorrect / quizStats.totalAnswered) * 100)
      : 0;

  const activeFlashcard = REAGENT_FLASHCARDS[flashcardIndex];
  const isCardMastered = masteredFlashcardIds.includes(activeFlashcard.id);

  // Newman SVG angles (front fixed at -90, 30, 150 deg; rear rotated by dihedralDeg)
  const frontLabels = newmanSystem === 'butane' ? ['CH₃', 'H', 'H'] : ['H', 'H', 'H'];
  const rearLabels = newmanSystem === 'butane' ? ['CH₃', 'H', 'H'] : ['H', 'H', 'H'];

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Header & 8-Tool Segmented Bar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              JEE Advanced Chemistry Toolkit
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Cyclohexane chair-flip & axial/equatorial lab, Newman energy curve, 3D stereochemistry quiz, reagent flashcards & calculators.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-[var(--text-secondary)]">
            Quiz Accuracy:{' '}
            <span className="text-emerald-600 dark:text-[#34D399] font-bold">
              {accuracyPct}%
            </span>{' '}
            · Streak:{' '}
            <span className="text-amber-600 dark:text-[#FBBF24] font-bold">
              {quizStats.bestStreak}
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="JEE chemistry tools"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {TOOLS.map(({ id, label, icon: Icon }) => {
            const active = activeTool === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTool(id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white shadow-sm'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tool Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {/* ==================== MO ENERGY DIAGRAM & 3D LOBE PHASE VISUALIZER ==================== */}
        {activeTool === 'mo' && <MolecularOrbitalVisualizer />}

        {/* ==================== CYCLOHEXANE CHAIR-FLIP & AXIAL/EQUATORIAL LAB ==================== */}
        {activeTool === 'chair' && <CyclohexaneChairWidget />}

        {/* ==================== NEWMAN PROJECTION & POTENTIAL ENERGY LAB ==================== */}
        {activeTool === 'newman' && (
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="ios-card p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Newman Projection & Conformational Energy Lab
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Rotate the rear carbon 0°–360° around the σ-bond to inspect steric vs torsional strain barriers.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                {(
                  [
                    ['butane', 'n-Butane (C2–C3)'],
                    ['ethane', 'Ethane (C1–C2)'],
                  ] as const
                ).map(([sys, lbl]) => (
                  <button
                    key={sys}
                    type="button"
                    onClick={() => setNewmanSystem(sys)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      newmanSystem === sys
                        ? 'bg-[#7C5CFF] text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Live Animated SVG Newman Projection */}
              <div className="lg:col-span-5 ios-card p-5 flex flex-col items-center justify-between gap-4">
                <div className="w-full flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-secondary)]">
                    Dihedral Angle φ
                  </span>
                  <span
                    data-testid="newman-angle-readout"
                    className="font-mono-tabular text-lg font-bold text-[#6D4AFF] dark:text-[#A78BFA]"
                  >
                    {dihedralDeg}°
                  </span>
                </div>

                <svg
                  viewBox="0 0 240 240"
                  className="w-56 h-56 overflow-visible"
                  role="img"
                  aria-label={`Newman projection of ${newmanSystem} at ${dihedralDeg} degrees`}
                >
                  {/* Rear carbon circle */}
                  <circle
                    cx="120"
                    cy="120"
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="text-[var(--text-secondary)]"
                  />

                  {/* Rear carbon bonds (rotating with dihedralDeg) */}
                  {[0, 120, 240].map((offset, idx) => {
                    const rad = ((offset + dihedralDeg - 90) * Math.PI) / 180;
                    const x1 = 120 + Math.cos(rad) * 44;
                    const y1 = 120 + Math.sin(rad) * 44;
                    const x2 = 120 + Math.cos(rad) * 86;
                    const y2 = 120 + Math.sin(rad) * 86;
                    const lx = 120 + Math.cos(rad) * 102;
                    const ly = 120 + Math.sin(rad) * 102;
                    const isMethyl = rearLabels[idx] === 'CH₃';
                    return (
                      <g key={`rear-${idx}`}>
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={isMethyl ? '#38BDF8' : '#94A3B8'}
                          strokeWidth={isMethyl ? 4 : 2.5}
                          strokeLinecap="round"
                        />
                        <text
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={isMethyl ? '#38BDF8' : 'currentColor'}
                          className="text-[12px] font-bold font-mono-tabular"
                        >
                          {rearLabels[idx]}
                        </text>
                      </g>
                    );
                  })}

                  {/* Front carbon bonds (fixed) */}
                  {[0, 120, 240].map((offset, idx) => {
                    const rad = ((offset - 90) * Math.PI) / 180;
                    const x2 = 120 + Math.cos(rad) * 74;
                    const y2 = 120 + Math.sin(rad) * 74;
                    const lx = 120 + Math.cos(rad) * 90;
                    const ly = 120 + Math.sin(rad) * 90;
                    const isMethyl = frontLabels[idx] === 'CH₃';
                    return (
                      <g key={`front-${idx}`}>
                        <line
                          x1="120"
                          y1="120"
                          x2={x2}
                          y2={y2}
                          stroke={isMethyl ? '#7C5CFF' : 'currentColor'}
                          strokeWidth={isMethyl ? 4.5 : 3}
                          strokeLinecap="round"
                        />
                        <text
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={isMethyl ? '#7C5CFF' : 'currentColor'}
                          className="text-[12px] font-bold font-mono-tabular"
                        >
                          {frontLabels[idx]}
                        </text>
                      </g>
                    );
                  })}

                  {/* Front carbon center dot */}
                  <circle cx="120" cy="120" r="6" fill="#7C5CFF" />
                </svg>

                {/* Dihedral Slider + Quick Conformer Snap Buttons */}
                <div className="w-full space-y-3">
                  <input
                    type="range"
                    aria-label="Dihedral angle slider"
                    min={0}
                    max={360}
                    step={5}
                    value={dihedralDeg}
                    onChange={(e) => setDihedralDeg(Number(e.target.value))}
                    className="w-full accent-[#7C5CFF]"
                  />
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {(
                      [
                        [0, '0° Fully Eclipsed'],
                        [60, '60° Gauche'],
                        [120, '120° Eclipsed'],
                        [180, '180° Anti'],
                      ] as const
                    ).map(([deg, label]) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => setDihedralDeg(deg)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                          dihedralDeg === deg
                            ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white'
                            : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Synchronized Potential Energy Diagram */}
              <div className="lg:col-span-7 ios-card p-5 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                      Active Conformation
                    </p>
                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      {newmanEnergy.conformationName}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[var(--text-muted)]">Relative Potential Energy</p>
                    <p
                      data-testid="newman-energy-readout"
                      className="font-mono-tabular text-2xl font-bold text-[#6D4AFF] dark:text-[#38BDF8]"
                    >
                      +{newmanEnergy.energyKjMol} <span className="text-xs font-normal">kJ/mol</span>
                    </p>
                  </div>
                </div>

                {/* Live Energy Curve SVG */}
                <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                  <svg viewBox="0 0 400 175" className="w-full h-44">
                    <defs>
                      <linearGradient id="newmanGrad" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0%" stopColor="#FB7185" />
                        <stop offset="50%" stopColor="#34D399" />
                        <stop offset="100%" stopColor="#FB7185" />
                      </linearGradient>
                    </defs>
                    {/* Grid lines */}
                    {[40, 80, 120, 148].map((y) => (
                      <line
                        key={y}
                        x1="32"
                        y1={y}
                        x2="368"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.1"
                        strokeDasharray="3 3"
                      />
                    ))}
                    {/* X axis labels */}
                    {[0, 60, 120, 180, 240, 300, 360].map((d) => {
                      const x = 32 + (d / 360) * 336;
                      return (
                        <text
                          key={d}
                          x={x}
                          y="166"
                          textAnchor="middle"
                          fill="currentColor"
                          opacity="0.6"
                          className="text-[9px] font-mono-tabular"
                        >
                          {d}°
                        </text>
                      );
                    })}
                    {/* Curve */}
                    <path
                      d={newmanCurvePath}
                      fill="none"
                      stroke="url(#newmanGrad)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    {/* Active angle drop-line */}
                    <line
                      x1={newmanActiveDot.x}
                      y1={newmanActiveDot.y}
                      x2={newmanActiveDot.x}
                      y2="148"
                      stroke="#7C5CFF"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                    {/* Active marker */}
                    <circle
                      cx={newmanActiveDot.x}
                      cy={newmanActiveDot.y}
                      r="6"
                      fill="#7C5CFF"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </svg>
                </div>

                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] leading-relaxed space-y-1">
                  <p className="font-bold text-[var(--text-primary)]">JEE Conformational Insight</p>
                  <p>
                    {newmanSystem === 'butane'
                      ? 'At 180° (Anti), both bulky -CH₃ groups are maximally separated (0 kJ/mol). At 60° (Gauche), steric methyl-methyl van der Waals repulsion adds +3.8 kJ/mol. At 0° (Fully Eclipsed), steric clash + torsional strain peak at +19 kJ/mol.'
                      : 'Ethane has 3 identical staggered minima (0 kJ/mol) and 3 eclipsed maxima (+12 kJ/mol, ~4 kJ/mol per H–H eclipsing pair) driven purely by torsional strain & loss of σ→σ* hyperconjugation.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TOOL: 3D ROTATABLE STEREOCHEMISTRY QUIZ (ELEVATED LAVENDER CARD) ==================== */}
        {activeTool === 'quiz' && (
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="ios-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
                <span className="text-[var(--text-primary)] font-bold">
                  Question {quizIndex + 1} / {STEREO_QUIZ_QUESTIONS.length}
                </span>
                <span className="opacity-35">·</span>
                <span
                  className={
                    currentQuestion.difficulty === 'JEE Adv'
                      ? 'text-amber-600 dark:text-[#FBBF24] font-bold'
                      : 'text-[#6D4AFF] dark:text-[#A78BFA] font-bold'
                  }
                >
                  {currentQuestion.difficulty}
                </span>
                <span className="opacity-35">·</span>
                <span className="text-[var(--text-secondary)]">{currentQuestion.topic}</span>
              </div>

              <div className="flex items-center gap-3">
                {mockMode && (
                  <span className="font-mono-tabular text-xs font-bold text-rose-500 dark:text-[#FB7185] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {Math.floor(mockSecondsLeft / 60)}:
                    {String(mockSecondsLeft % 60).padStart(2, '0')} · {mockCorrectCount}/
                    {mockAnsweredCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!mockMode) {
                      setMockMode(true);
                      setMockSecondsLeft(600);
                      setMockAnsweredCount(0);
                      setMockCorrectCount(0);
                      setQuizIndex(0);
                      setQuizSelectedOption(null);
                    } else {
                      setMockMode(false);
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    mockMode
                      ? 'bg-rose-500/15 border-rose-500 text-rose-500 dark:text-[#FB7185]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]'
                  }`}
                >
                  {mockMode ? 'Exit 10-Q Mock' : 'Start 10-Q Timed Mock'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Live Rotatable 3D Viewport Inside Quiz Question */}
              <div className="lg:col-span-6 rounded-[24px] overflow-hidden border border-[var(--border-hairline)] bg-[#070B14] flex flex-col min-h-[360px] shadow-md">
                <div className="shrink-0 bg-[#121424] border-b border-white/10 px-4 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[#A6B1CC]">
                    Rotate 3D model before answering
                  </span>
                  <div className="flex items-center gap-1">
                    {(['FREE', 'XY', 'XZ'] as const).map((pl) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => setQuizPlane(pl)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-tabular ${
                          quizPlane === pl
                            ? 'bg-[#7C5CFF] text-white font-semibold'
                            : 'bg-white/10 text-[#CBD5E1]'
                        }`}
                      >
                        {pl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 min-h-[290px]">
                  <MolecularViewport3D
                    molecule={currentQuestion.molecule}
                    viewPlane={quizPlane}
                    showOrbitals={false}
                    showHybridPlanes={quizSelectedOption !== null}
                    showChiral={quizSelectedOption !== null}
                    showSymmetry={quizSelectedOption !== null}
                    showHydrogens
                    compact
                    testId="quiz-3d-viewport"
                  />
                </div>
              </div>

              {/* Elevated Violet Quiz Card (Inspired by Reference Image 6) */}
              <div className="lg:col-span-6 ios-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* Radiant Indigo/Lavender Prompt Banner */}
                  <div className="p-5 rounded-[22px] bg-gradient-to-br from-[#8B6DFF] to-[#6A45FF] text-white shadow-md space-y-2">
                    <div className="flex items-center justify-between text-xs opacity-85 font-mono-tabular">
                      <span>{currentQuestion.topic}</span>
                      <span>
                        {quizIndex + 1}/{STEREO_QUIZ_QUESTIONS.length}
                      </span>
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-bold leading-snug">
                      {currentQuestion.prompt}
                    </h2>
                  </div>

                  {/* 2x2 / Vertical Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const answered = quizSelectedOption !== null;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const isPicked = idx === quizSelectedOption;
                      let cls =
                        'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]';
                      if (answered && isCorrect) {
                        cls =
                          'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-[#34D399]';
                      } else if (answered && isPicked && !isCorrect) {
                        cls =
                          'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-[#FB7185]';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void handleQuizAnswer(idx)}
                          className={`p-3.5 rounded-2xl border text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                          {answered && isPicked && !isCorrect && (
                            <XCircle className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {quizSelectedOption !== null && (
                    <div className="p-4 rounded-2xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/35 space-y-1.5">
                      <p className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Stereochemical Proof (CIP & Planes Revealed on 3D Model)</span>
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {currentQuestion.explanation}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                  <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                    Streak:{' '}
                    <strong className="text-amber-600 dark:text-[#FBBF24]">
                      {quizStats.currentStreak}
                    </strong>{' '}
                    · Total: {quizStats.totalCorrect}/{quizStats.totalAnswered}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizSelectedOption(null);
                      setQuizPlane('FREE');
                      setQuizIndex((i) => (i + 1) % STEREO_QUIZ_QUESTIONS.length);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== NEW TOOL: JEE REAGENT FLASHCARDS ==================== */}
        {activeTool === 'flashcards' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span className="font-mono-tabular font-semibold">
                Card {flashcardIndex + 1} of {REAGENT_FLASHCARDS.length}
              </span>
              <span className="font-mono-tabular">
                Mastered:{' '}
                <strong className="text-emerald-600 dark:text-[#34D399]">
                  {masteredFlashcardIds.length}/{REAGENT_FLASHCARDS.length}
                </strong>
              </span>
            </div>

            {/* Interactive Flip Card */}
            <div
              onClick={() => setFlashcardFlipped((v) => !v)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlashcardFlipped((v) => !v);
                }
              }}
              className={`cursor-pointer rounded-[28px] p-7 sm:p-9 min-h-[290px] flex flex-col justify-between transition-all shadow-lg border ${
                flashcardFlipped
                  ? 'bg-[var(--bg-surface)] border-[#7C5CFF]'
                  : 'bg-gradient-to-br from-[#8165FF] via-[#6B48FF] to-[#4E32D8] border-white/15 text-white'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold opacity-85">
                <span>{activeFlashcard.category}</span>
                <span>{flashcardFlipped ? 'Tap to show reagent' : 'Tap to reveal product & WHY'}</span>
              </div>

              {!flashcardFlipped ? (
                <div className="py-8 text-center space-y-3">
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-bold leading-snug">
                    {activeFlashcard.reagent}
                  </p>
                  <p className="text-xs opacity-85">
                    Predict the transformation, stereochemistry (Syn/Anti/Inversion), and mechanism reason.
                  </p>
                </div>
              ) : (
                <div className="py-4 space-y-3.5 text-left">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D4AFF] dark:text-[#A78BFA]">
                      Transformation
                    </p>
                    <p className="font-display text-lg font-bold text-[var(--text-primary)] mt-0.5">
                      {activeFlashcard.transformation}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                    <p className="text-[11px] font-bold text-emerald-600 dark:text-[#34D399]">
                      Stereochemistry Rule
                    </p>
                    <p className="text-xs text-[var(--text-primary)] mt-0.5">
                      {activeFlashcard.stereochemistry}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/30">
                    <p className="text-[11px] font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                      Why It Works
                    </p>
                    <p className="text-xs text-[var(--text-primary)] mt-0.5 leading-relaxed">
                      {activeFlashcard.whyRule}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs opacity-80">
                <span>{isCardMastered ? 'Mastered ✓' : 'In Review'}</span>
                <span className="flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </span>
              </div>
            </div>

            {/* Flashcard Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFlashcardMastered(activeFlashcard.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${
                    isCardMastered
                      ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-600 dark:text-[#34D399]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isCardMastered ? 'Mastered' : 'Mark Mastered'}</span>
                </button>

                {activeFlashcard.relatedPresetId &&
                  ALL_PRESET_MAP[activeFlashcard.relatedPresetId] && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenInLab(ALL_PRESET_MAP[activeFlashcard.relatedPresetId!])
                      }
                      className="px-4 py-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[#7C5CFF] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1"
                    >
                      <span>View 3D Model</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardFlipped(false);
                    setFlashcardIndex(
                      (i) => (i - 1 + REAGENT_FLASHCARDS.length) % REAGENT_FLASHCARDS.length,
                    );
                  }}
                  className="px-4 py-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardFlipped(false);
                    setFlashcardIndex((i) => (i + 1) % REAGENT_FLASHCARDS.length);
                  }}
                  className="px-5 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                >
                  <span>Next Card</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TOOL: CIP PRIORITY TRAINER ==================== */}
        {activeTool === 'cip' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Challenge {cipIndex + 1} of {CIP_CHALLENGES.length}
              </span>
              <span className="font-mono-tabular">
                Session Score:{' '}
                <strong className="text-emerald-600 dark:text-[#34D399]">
                  {cipScore.correct}
                </strong>
                /{cipScore.total}
              </span>
            </div>

            <div className="ios-card p-6 space-y-5">
              <div className="text-center space-y-1">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Which substituent receives HIGHER Cahn-Ingold-Prelog (CIP) priority?
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Compare both groups attached to the same stereocenter.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    ['A', cipChallenge.groupA, cipChallenge.groupAFormula],
                    ['B', cipChallenge.groupB, cipChallenge.groupBFormula],
                  ] as const
                ).map(([side, name, formula]) => {
                  const isWinner = cipChallenge.winner === side;
                  const isPicked = cipPick === side;
                  const reveal = cipPick !== null;

                  let borderClass =
                    'border-[var(--border-hairline)] hover:border-[#7C5CFF] bg-[var(--bg-surface-muted)]';
                  if (reveal && isWinner) {
                    borderClass = 'border-emerald-500 bg-emerald-500/12';
                  } else if (reveal && isPicked && !isWinner) {
                    borderClass = 'border-rose-500 bg-rose-500/12';
                  }

                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => handleCipChoose(side)}
                      className={`p-6 rounded-[22px] border text-center transition-all space-y-2 ${borderClass}`}
                    >
                      <p className="font-mono-tabular text-2xl font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                        {formula}
                      </p>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{name}</p>
                      {reveal && isWinner && (
                        <p className="text-xs font-bold text-emerald-600 dark:text-[#34D399]">
                          Higher Priority
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {cipPick !== null && (
                <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-3">
                  <div className="flex items-center gap-2">
                    {cipPick === cipChallenge.winner ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    )}
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      Rule Applied: {cipChallenge.ruleApplied}
                    </span>
                  </div>

                  <ol className="space-y-1.5 text-xs text-[var(--text-secondary)] list-decimal list-inside">
                    {cipChallenge.steps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>

                  <p className="text-xs font-medium text-amber-600 dark:text-[#FBBF24] pt-2 border-t border-[var(--border-hairline)]">
                    JEE Tip: {cipChallenge.jeeTip}
                  </p>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setCipPick(null);
                        setCipIndex((i) => (i + 1) % CIP_CHALLENGES.length);
                      }}
                      className="px-4 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <span>Next Pair</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TOOL: PERIODIC TABLE ==================== */}
        {activeTool === 'periodic' && (
          <div className="max-w-7xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <label htmlFor="pt-search" className="sr-only">
                  Search periodic table by name, symbol, or atomic number
                </label>
                <input
                  id="pt-search"
                  type="text"
                  value={ptSearch}
                  onChange={(e) => setPtSearch(e.target.value)}
                  placeholder="Search element (e.g., Pd, Os, 24, Chromium)..."
                  className="w-full h-10 pl-10 pr-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 's', 'p', 'd', 'f'] as const).map((blk) => (
                  <button
                    key={blk}
                    type="button"
                    onClick={() => setPtBlock(blk)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      ptBlock === blk
                        ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {blk === 'all' ? 'All Blocks' : `${blk}-block`}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div
                className="grid gap-1.5 min-w-[920px]"
                style={{ gridTemplateColumns: 'repeat(18, minmax(46px, 1fr))' }}
              >
                {PERIODIC_ELEMENTS.map((el) => {
                  const matched = matchingElementNumbers.has(el.number);
                  const blockColor = BLOCK_COLORS[el.block];
                  return (
                    <button
                      key={el.number}
                      type="button"
                      onClick={() => setSelectedElement(el)}
                      style={{
                        gridRow: el.row,
                        gridColumn: el.col,
                        borderColor: matched ? `${blockColor}88` : undefined,
                      }}
                      className={`p-1.5 rounded-xl bg-[var(--bg-surface)] hover:scale-105 border border-[var(--border-hairline)] text-left transition-all ${
                        matched ? 'opacity-100' : 'opacity-20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                          {el.number}
                        </span>
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: blockColor }}
                        />
                      </div>
                      <p
                        className="font-display text-sm font-bold leading-tight mt-0.5"
                        style={{ color: blockColor }}
                      >
                        {el.symbol}
                      </p>
                      <p className="text-[9px] text-[var(--text-secondary)] truncate">{el.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedElement && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="element-modal-title"
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setSelectedElement(null)}
              >
                <div
                  className="w-full max-w-lg ios-card p-6 space-y-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-14 h-14 rounded-2xl bg-[var(--bg-surface-muted)] border flex flex-col items-center justify-center shrink-0"
                        style={{ borderColor: BLOCK_COLORS[selectedElement.block] }}
                      >
                        <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                          {selectedElement.number}
                        </span>
                        <span
                          className="font-display text-2xl font-bold leading-none"
                          style={{ color: BLOCK_COLORS[selectedElement.block] }}
                        >
                          {selectedElement.symbol}
                        </span>
                      </div>
                      <div>
                        <h2
                          id="element-modal-title"
                          className="font-display text-xl font-bold text-[var(--text-primary)]"
                        >
                          {selectedElement.name}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {selectedElement.category} · {selectedElement.block}-block · Group{' '}
                          {selectedElement.group}, Period {selectedElement.period}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedElement(null)}
                      aria-label="Close element details"
                      className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[var(--text-muted)]">Atomic Mass</p>
                      <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {selectedElement.mass} u
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[var(--text-muted)]">Pauling Electronegativity</p>
                      <p className="font-mono-tabular text-sm font-bold text-[#6D4AFF] dark:text-[#A78BFA] mt-0.5">
                        {selectedElement.electronegativity ?? 'N/A'}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[var(--text-muted)]">Electron Configuration</p>
                      <p className="font-mono-tabular text-xs font-bold text-[var(--text-primary)] mt-0.5">
                        {selectedElement.electronConfig}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[var(--text-muted)]">Common Oxidation States</p>
                      <p className="font-mono-tabular text-xs font-bold text-amber-600 dark:text-[#FBBF24] mt-0.5">
                        {selectedElement.oxidationStates}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/35 space-y-1">
                    <p className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                      JEE Organic & Inorganic Exam Note
                    </p>
                    <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                      {selectedElement.jeeNote}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TOOL: MOLAR MASS & COMPOSITION ==================== */}
        {activeTool === 'mw' && (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="ios-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="mw-formula-input"
                  className="font-display text-sm font-bold text-[var(--text-primary)]"
                >
                  Chemical Formula (supports nested parentheses & hydrates)
                </label>
                <button
                  type="button"
                  onClick={() => setMwFormula(activeLabMolecule.formula)}
                  className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 border border-[#7C5CFF]/45 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA]"
                >
                  Use Active 3D Lab Molecule ({activeLabMolecule.formula})
                </button>
              </div>

              <input
                id="mw-formula-input"
                type="text"
                value={mwFormula}
                onChange={(e) => setMwFormula(e.target.value)}
                placeholder="e.g., C6H8O7, Ca(OH)2, CuSO4.5H2O, Fe2(SO4)3"
                className="w-full h-11 px-4 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-base text-[var(--text-primary)] focus:outline-none focus:border-[#7C5CFF]"
              />

              <div className="flex flex-wrap gap-1.5">
                {['C6H8O7', 'Ca(OH)2', 'CuSO4.5H2O', 'Fe2(SO4)3', 'K4[Fe(CN)6]', 'C9H8O4'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMwFormula(preset)}
                      className="px-3 py-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[#7C5CFF] font-mono-tabular text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {preset}
                    </button>
                  ),
                )}
              </div>
            </div>

            {mwParsed.ok ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="ios-card p-4">
                    <p className="text-xs text-[var(--text-muted)]">Exact Molar Mass</p>
                    <p
                      data-testid="mw-result-value"
                      className="font-mono-tabular text-2xl font-bold text-[#6D4AFF] dark:text-[#A78BFA] mt-1"
                    >
                      {mwParsed.data.molarMass.toFixed(3)}{' '}
                      <span className="text-xs font-normal text-[var(--text-secondary)]">g/mol</span>
                    </p>
                  </div>
                  <div className="ios-card p-4">
                    <p className="text-xs text-[var(--text-muted)]">Degree of Unsaturation (DBE)</p>
                    <p className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
                      {mwParsed.data.dbe}
                    </p>
                  </div>
                  <div className="ios-card p-4">
                    <p className="text-xs text-[var(--text-muted)]">Total Atom Count</p>
                    <p className="font-mono-tabular text-2xl font-bold text-emerald-600 dark:text-[#34D399] mt-1">
                      {Object.values(mwParsed.data.counts).reduce((a, b) => a + b, 0)}
                    </p>
                  </div>
                </div>

                <div className="ios-card p-5 space-y-3">
                  <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Elemental Composition (% by Mass)
                  </h2>
                  <div className="space-y-3">
                    {mwParsed.data.composition.map((item) => (
                      <div key={item.element} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono-tabular">
                          <span className="text-[var(--text-primary)] font-bold">
                            {item.element} × {item.count}
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            {item.massContribution.toFixed(2)} g/mol ·{' '}
                            <strong className="text-[#6D4AFF] dark:text-[#A78BFA]">
                              {item.percentage.toFixed(2)}%
                            </strong>
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#38BDF8] transition-all duration-300"
                            style={{ width: `${Math.min(100, item.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
                {mwParsed.error}
              </div>
            )}
          </div>
        )}

        {/* ==================== TOOL: DBE & OPTICAL ROTATION [α] / ee% ==================== */}
        {activeTool === 'dbe' && (
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="ios-card p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Degree of Unsaturation (DBE / IHD)
                </h2>
                <p className="font-mono-tabular text-xs text-[var(--text-secondary)] mt-0.5">
                  DBE = C − (H + X)/2 + N/2 + 1
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="dbe-formula" className="text-xs text-[var(--text-secondary)]">
                  Direct Formula Input
                </label>
                <input
                  id="dbe-formula"
                  type="text"
                  value={dbeFormulaInput}
                  onChange={(e) => applyDbeFormula(e.target.value)}
                  className="w-full h-10 px-4 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#7C5CFF]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['C6H6', 'Benzene (4)'],
                    ['C4H8', 'Butene (1)'],
                    ['C4H6', 'Butyne (2)'],
                    ['C5H5N', 'Pyridine (4)'],
                    ['C10H8', 'Naphthalene (7)'],
                  ].map(([f, lbl]) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => applyDbeFormula(f)}
                      className="px-2.5 py-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[#7C5CFF] text-[11px] font-mono-tabular text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {(
                  [
                    ['C', 'Carbon'],
                    ['H', 'Hydrogen'],
                    ['N', 'Nitrogen'],
                    ['O', 'Oxygen'],
                    ['X', 'Halogen'],
                  ] as const
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className="p-2 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-center space-y-1.5"
                  >
                    <p className="text-[10px] text-[var(--text-muted)]">{label}</p>
                    <p className="font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                      {dbeCounts[key]}
                    </p>
                    <div className="flex justify-center gap-1">
                      <button
                        type="button"
                        aria-label={`Decrease ${label}`}
                        onClick={() =>
                          setDbeCounts((c) => ({ ...c, [key]: Math.max(0, c[key] - 1) }))
                        }
                        className="w-6 h-6 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] hover:border-[#7C5CFF]"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        aria-label={`Increase ${label}`}
                        onClick={() =>
                          setDbeCounts((c) => ({ ...c, [key]: c[key] + 1 }))
                        }
                        className="w-6 h-6 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] hover:border-[#7C5CFF]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/35 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Calculated DBE / IHD
                  </span>
                  <span
                    data-testid="dbe-result-value"
                    className="font-mono-tabular text-3xl font-bold text-[#6D4AFF] dark:text-[#A78BFA]"
                  >
                    {dbeValue}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)]">
                  {dbeNotes.map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="ios-card p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Optical Rotation [α] & Enantiomeric Excess (ee%)
                </h2>
                <p className="font-mono-tabular text-xs text-[var(--text-secondary)] mt-0.5">
                  [α] = α_obs / (l · c) | ee% = (|[α]_mix| / |[α]_pure|) × 100
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[var(--text-secondary)]">Observed α (°)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={optObsAlpha}
                    onChange={(e) => setOptObsAlpha(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-secondary)]">Path Length l (dm)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={optLengthDm}
                    onChange={(e) => setOptLengthDm(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-secondary)]">Conc. c (g/mL)</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.01"
                    value={optConc}
                    onChange={(e) => setOptConc(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[var(--text-secondary)]">Pure Enantiomer [α] (°)</span>
                  <input
                    type="number"
                    step="1"
                    value={optPureAlpha}
                    onChange={(e) => setOptPureAlpha(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-[var(--text-primary)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Specific Rotation [α]</p>
                  <p className="font-mono-tabular text-xl font-bold text-[#6D4AFF] dark:text-[#A78BFA] mt-0.5">
                    {optMetrics.specificRotation > 0 ? '+' : ''}
                    {optMetrics.specificRotation}°
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Enantiomeric Excess (ee)</p>
                  <p className="font-mono-tabular text-xl font-bold text-emerald-600 dark:text-[#34D399] mt-0.5">
                    {optMetrics.enantiomericExcessPct}%
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2">
                <div className="flex justify-between text-xs font-mono-tabular">
                  <span className="text-emerald-600 dark:text-[#34D399] font-semibold">
                    Major Enantiomer: {optMetrics.majorEnantiomerPct}%
                  </span>
                  <span className="text-amber-600 dark:text-[#FBBF24] font-semibold">
                    Minor: {optMetrics.minorEnantiomerPct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{ width: `${optMetrics.majorEnantiomerPct}%` }}
                  />
                  <div
                    className="bg-amber-400 h-full"
                    style={{ width: `${optMetrics.minorEnantiomerPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TOOL: NAMED REACTIONS ==================== */}
        {activeTool === 'reactions' && (
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="ios-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <label htmlFor="rxn-search" className="sr-only">
                  Search named JEE organic reactions
                </label>
                <input
                  id="rxn-search"
                  type="text"
                  value={rxnSearch}
                  onChange={(e) => setRxnSearch(e.target.value)}
                  placeholder="Search reaction, reagent, or stereochemistry (e.g., SN2, Lindlar, Aldol)..."
                  className="w-full h-10 pl-10 pr-3.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Class 11', 'Class 12'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setRxnClass(lvl)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      rxnClass === lvl
                        ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white'
                        : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
                <select
                  aria-label="Filter reactions by category"
                  value={rxnCategory}
                  onChange={(e) => setRxnCategory(e.target.value as any)}
                  className="h-8 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#7C5CFF]"
                >
                  <option value="All">All Categories</option>
                  {[
                    'Stereochemistry',
                    'Alkenes',
                    'Alkynes',
                    'Carbonyls',
                    'Aromatics',
                    'Phenols',
                    'Amines',
                    'Elimination',
                  ].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReactions.map((rxn) => {
                const preset = ALL_PRESET_MAP[rxn.relatedPresetId];
                return (
                  <div
                    key={rxn.id}
                    className="ios-card p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {rxn.name}
                        </h3>
                        <span className="text-[11px] font-mono-tabular text-[#6D4AFF] dark:text-[#A78BFA] shrink-0">
                          {rxn.classLevel} · {rxn.category}
                        </span>
                      </div>
                      <p className="text-xs font-mono-tabular text-[var(--text-primary)] bg-[var(--bg-surface-muted)] p-2.5 rounded-xl border border-[var(--border-hairline)]">
                        {rxn.substrate} + <span className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">{rxn.reagents}</span> →{' '}
                        <span className="text-emerald-600 dark:text-[#34D399] font-semibold">{rxn.product}</span>
                      </p>
                      <p className="text-xs font-semibold text-amber-600 dark:text-[#FBBF24]">
                        Stereochemistry: {rxn.stereoRule}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {rxn.mechanismNote}
                      </p>
                    </div>
                    {preset && (
                      <button
                        type="button"
                        onClick={() => onOpenInLab(preset)}
                        className="self-start px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <span>Inspect 3D Model ({preset.commonName})</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
