import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Compass,
  Grid3X3,
  HelpCircle,
  Scale,
  Search,
  Trophy,
  X,
  XCircle,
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
  computeOpticalRotationMetrics,
  describeDbeInterpretations,
  parseChemicalFormula,
} from '../chemistry/engine';
import {
  CIP_CHALLENGES,
  NAMED_REACTIONS,
  STEREO_QUIZ_QUESTIONS,
} from '../chemistry/jeeData';
import { ALL_PRESET_MAP } from '../chemistry/presets';
import { MolecularViewport3D } from './MolecularViewport3D';

type ToolId = 'periodic' | 'mw' | 'dbe' | 'cip' | 'quiz' | 'reactions';

interface ToolkitWorkspaceProps {
  activeLabMolecule: Molecule3D;
  quizStats: QuizStats;
  onUpdateQuizStats: (next: QuizStats) => Promise<void>;
  onOpenInLab: (mol: Molecule3D) => void;
}

const TOOLS: Array<{ id: ToolId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'periodic', label: 'Periodic Table', icon: Grid3X3 },
  { id: 'mw', label: 'Molar Mass & %', icon: Scale },
  { id: 'dbe', label: 'DBE & Optical [α]', icon: Calculator },
  { id: 'cip', label: 'CIP Trainer', icon: Compass },
  { id: 'quiz', label: '3D Stereo Quiz', icon: Trophy },
  { id: 'reactions', label: 'Named Reactions', icon: BookOpen },
];

export const ToolkitWorkspace: React.FC<ToolkitWorkspaceProps> = ({
  activeLabMolecule,
  quizStats,
  onUpdateQuizStats,
  onOpenInLab,
}) => {
  const [activeTool, setActiveTool] = useState<ToolId>('periodic');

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

  // --- Tool 4: CIP Trainer state ---
  const [cipIndex, setCipIndex] = useState(0);
  const [cipPick, setCipPick] = useState<'A' | 'B' | null>(null);
  const [cipScore, setCipScore] = useState({ correct: 0, total: 0 });

  // --- Tool 5: 3D Rotatable Stereochemistry Quiz state ---
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizPlane, setQuizPlane] = useState<ViewPlanePreset>('FREE');
  const [mockMode, setMockMode] = useState(false);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(600);
  const [mockAnsweredCount, setMockAnsweredCount] = useState(0);
  const [mockCorrectCount, setMockCorrectCount] = useState(0);

  // --- Tool 6: Named Reactions state ---
  const [rxnSearch, setRxnSearch] = useState('');
  const [rxnClass, setRxnClass] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [rxnCategory, setRxnCategory] = useState<'All' | NamedReaction['category']>('All');

  // Mock timer countdown
  useEffect(() => {
    if (!mockMode || mockSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setMockSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mockMode, mockSecondsLeft]);

  // Tool 1 filtered elements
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

  // Tool 2 parsed MW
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

  // Tool 3 DBE & Optical Rotation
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

  // Tool 4 active CIP challenge
  const cipChallenge = CIP_CHALLENGES[cipIndex];
  const handleCipChoose = (choice: 'A' | 'B') => {
    if (cipPick !== null) return;
    setCipPick(choice);
    setCipScore((prev) => ({
      correct: prev.correct + (choice === cipChallenge.winner ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  // Tool 5 active 3D Quiz question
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

  // Tool 6 filtered named reactions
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

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#070B14] overflow-hidden">
      {/* Header & 6-Tool Segmented Bar */}
      <div className="shrink-0 bg-[#0D1322] border-b border-[#283757] px-4 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-semibold text-[#F1F5F9]">
              JEE Advanced Chemistry Toolkit
            </h1>
            <p className="text-xs text-[#94A3B8]">
              Periodic table, molar mass & DBE calculators, CIP trainer, interactive 3D stereochemistry quiz, and named reactions.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-[#94A3B8]">
            Quiz Accuracy: <span className="text-[#34D399] font-semibold">{accuracyPct}%</span> · Best Streak:{' '}
            <span className="text-[#FBBF24] font-semibold">{quizStats.bestStreak}</span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="JEE chemistry tools"
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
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
                className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#38BDF8] text-[#070B14] font-semibold'
                    : 'bg-[#131B2E] border border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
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
        {/* ==================== TOOL 1: PERIODIC TABLE ==================== */}
        {activeTool === 'periodic' && (
          <div className="max-w-7xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <label htmlFor="pt-search" className="sr-only">
                  Search periodic table by name, symbol, or atomic number
                </label>
                <input
                  id="pt-search"
                  type="text"
                  value={ptSearch}
                  onChange={(e) => setPtSearch(e.target.value)}
                  placeholder="Search element (e.g., Pd, Os, 24, Chromium)..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 's', 'p', 'd', 'f'] as const).map((blk) => (
                  <button
                    key={blk}
                    type="button"
                    onClick={() => setPtBlock(blk)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      ptBlock === blk
                        ? 'bg-[#19243B] border-[#38BDF8] text-[#F1F5F9]'
                        : 'bg-[#131B2E] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {blk === 'all' ? 'All Blocks' : `${blk}-block`}
                  </button>
                ))}
              </div>
            </div>

            {/* 18-column Periodic Table Grid */}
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
                        borderColor: matched ? `${blockColor}88` : '#1E293B',
                      }}
                      className={`p-1.5 rounded-md bg-[#131B2E] hover:bg-[#19243B] border text-left transition-all ${
                        matched ? 'opacity-100' : 'opacity-20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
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
                      <p className="text-[9px] text-[#94A3B8] truncate">{el.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Element Detail Modal */}
            {selectedElement && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="element-modal-title"
                className="fixed inset-0 z-50 bg-[#070B14]/80 flex items-center justify-center p-4"
                onClick={() => setSelectedElement(null)}
              >
                <div
                  className="w-full max-w-lg rounded-xl bg-[#0D1322] border border-[#283757] p-5 space-y-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-14 h-14 rounded-xl bg-[#131B2E] border flex flex-col items-center justify-center shrink-0"
                        style={{ borderColor: BLOCK_COLORS[selectedElement.block] }}
                      >
                        <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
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
                          className="font-display text-xl font-semibold text-[#F1F5F9]"
                        >
                          {selectedElement.name}
                        </h2>
                        <p className="text-xs text-[#94A3B8]">
                          {selectedElement.category} · {selectedElement.block}-block · Group{' '}
                          {selectedElement.group}, Period {selectedElement.period}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedElement(null)}
                      aria-label="Close element details"
                      className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#19243B]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                      <p className="text-[#64748B]">Atomic Mass</p>
                      <p className="font-mono-tabular text-sm font-semibold text-[#F1F5F9] mt-0.5">
                        {selectedElement.mass} u
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                      <p className="text-[#64748B]">Pauling Electronegativity</p>
                      <p className="font-mono-tabular text-sm font-semibold text-[#38BDF8] mt-0.5">
                        {selectedElement.electronegativity ?? 'N/A'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                      <p className="text-[#64748B]">Electron Configuration</p>
                      <p className="font-mono-tabular text-xs font-semibold text-[#F1F5F9] mt-0.5">
                        {selectedElement.electronConfig}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                      <p className="text-[#64748B]">Common Oxidation States</p>
                      <p className="font-mono-tabular text-xs font-semibold text-[#FBBF24] mt-0.5">
                        {selectedElement.oxidationStates}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#131B2E] border border-[#38BDF8]/40 space-y-1">
                    <p className="text-xs font-semibold text-[#38BDF8]">
                      JEE Organic & Inorganic Exam Note
                    </p>
                    <p className="text-xs text-[#F1F5F9] leading-relaxed">
                      {selectedElement.jeeNote}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== TOOL 2: MOLAR MASS & COMPOSITION ==================== */}
        {activeTool === 'mw' && (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="mw-formula-input"
                  className="font-display text-sm font-semibold text-[#F1F5F9]"
                >
                  Chemical Formula (supports nested parentheses & hydrates)
                </label>
                <button
                  type="button"
                  onClick={() => setMwFormula(activeLabMolecule.formula)}
                  className="px-3 py-1.5 rounded-lg bg-[#19243B] hover:bg-[#38BDF8]/20 border border-[#38BDF8]/60 text-xs font-medium text-[#38BDF8]"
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
                className="w-full h-11 px-3.5 rounded-lg bg-[#0D1322] border border-[#283757] font-mono-tabular text-base text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
              />

              <div className="flex flex-wrap gap-1.5">
                {['C6H8O7', 'Ca(OH)2', 'CuSO4.5H2O', 'Fe2(SO4)3', 'K4[Fe(CN)6]', 'C9H8O4'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMwFormula(preset)}
                      className="px-2.5 py-1 rounded-md bg-[#0D1322] border border-[#283757] hover:border-[#38BDF8] font-mono-tabular text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
                    >
                      {preset}
                    </button>
                  ),
                )}
              </div>
            </div>

            {mwParsed.ok ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#131B2E] border border-[#283757]">
                    <p className="text-xs text-[#64748B]">Exact Molar Mass</p>
                    <p
                      data-testid="mw-result-value"
                      className="font-mono-tabular text-2xl font-bold text-[#38BDF8] mt-1"
                    >
                      {mwParsed.data.molarMass.toFixed(3)}{' '}
                      <span className="text-xs font-normal text-[#94A3B8]">g/mol</span>
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#131B2E] border border-[#283757]">
                    <p className="text-xs text-[#64748B]">Degree of Unsaturation (DBE)</p>
                    <p className="font-mono-tabular text-2xl font-bold text-[#F1F5F9] mt-1">
                      {mwParsed.data.dbe}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#131B2E] border border-[#283757]">
                    <p className="text-xs text-[#64748B]">Total Atom Count</p>
                    <p className="font-mono-tabular text-2xl font-bold text-[#34D399] mt-1">
                      {Object.values(mwParsed.data.counts).reduce((a, b) => a + b, 0)}
                    </p>
                  </div>
                </div>

                <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-5 space-y-3">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
                    Elemental Composition (% by Mass)
                  </h2>
                  <div className="space-y-3">
                    {mwParsed.data.composition.map((item) => (
                      <div key={item.element} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono-tabular">
                          <span className="text-[#F1F5F9] font-semibold">
                            {item.element} × {item.count}
                          </span>
                          <span className="text-[#94A3B8]">
                            {item.massContribution.toFixed(2)} g/mol ·{' '}
                            <strong className="text-[#38BDF8]">{item.percentage.toFixed(2)}%</strong>
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#0D1322] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#38BDF8] transition-all duration-300"
                            style={{ width: `${Math.min(100, item.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#FB7185]/10 border border-[#FB7185]/40 text-xs text-[#FB7185]">
                {mwParsed.error}
              </div>
            )}
          </div>
        )}

        {/* ==================== TOOL 3: DBE & OPTICAL ROTATION [α] / ee% ==================== */}
        {activeTool === 'dbe' && (
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* DBE Calculator */}
            <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
                  Degree of Unsaturation (DBE / IHD)
                </h2>
                <p className="font-mono-tabular text-xs text-[#94A3B8] mt-0.5">
                  DBE = C − (H + X)/2 + N/2 + 1
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="dbe-formula" className="text-xs text-[#94A3B8]">
                  Direct Formula Input
                </label>
                <input
                  id="dbe-formula"
                  type="text"
                  value={dbeFormulaInput}
                  onChange={(e) => applyDbeFormula(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#0D1322] border border-[#283757] font-mono-tabular text-sm text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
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
                      className="px-2 py-1 rounded bg-[#0D1322] border border-[#283757] hover:border-[#38BDF8] text-[11px] font-mono-tabular text-[#94A3B8] hover:text-[#F1F5F9]"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Element Steppers */}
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
                    className="p-2 rounded-lg bg-[#0D1322] border border-[#283757] text-center space-y-1.5"
                  >
                    <p className="text-[11px] text-[#64748B]">{label}</p>
                    <p className="font-mono-tabular text-base font-bold text-[#F1F5F9]">
                      {dbeCounts[key]}
                    </p>
                    <div className="flex justify-center gap-1">
                      <button
                        type="button"
                        aria-label={`Decrease ${label}`}
                        onClick={() =>
                          setDbeCounts((c) => ({ ...c, [key]: Math.max(0, c[key] - 1) }))
                        }
                        className="w-6 h-6 rounded bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] hover:border-[#38BDF8]"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        aria-label={`Increase ${label}`}
                        onClick={() =>
                          setDbeCounts((c) => ({ ...c, [key]: c[key] + 1 }))
                        }
                        className="w-6 h-6 rounded bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] hover:border-[#38BDF8]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#0D1322] border border-[#38BDF8]/50 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#94A3B8]">Calculated DBE / IHD</span>
                  <span
                    data-testid="dbe-result-value"
                    className="font-mono-tabular text-3xl font-bold text-[#38BDF8]"
                  >
                    {dbeValue}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-[#94A3B8] pt-2 border-t border-[#283757]">
                  {dbeNotes.map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bonus Optical Rotation [α] & Enantiomeric Excess (ee%) Calculator */}
            <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
                  Optical Rotation [α] & Enantiomeric Excess (ee%)
                </h2>
                <p className="font-mono-tabular text-xs text-[#94A3B8] mt-0.5">
                  [α] = α_obs / (l · c)   |   ee% = (|[α]_mix| / |[α]_pure|) × 100
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[#94A3B8]">Observed α (°)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={optObsAlpha}
                    onChange={(e) => setOptObsAlpha(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0D1322] border border-[#283757] font-mono-tabular text-[#F1F5F9]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#94A3B8]">Path Length l (dm)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={optLengthDm}
                    onChange={(e) => setOptLengthDm(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0D1322] border border-[#283757] font-mono-tabular text-[#F1F5F9]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#94A3B8]">Conc. c (g/mL)</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.01"
                    value={optConc}
                    onChange={(e) => setOptConc(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0D1322] border border-[#283757] font-mono-tabular text-[#F1F5F9]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#94A3B8]">Pure Enantiomer [α] (°)</span>
                  <input
                    type="number"
                    step="1"
                    value={optPureAlpha}
                    onChange={(e) => setOptPureAlpha(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0D1322] border border-[#283757] font-mono-tabular text-[#F1F5F9]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-lg bg-[#0D1322] border border-[#283757]">
                  <p className="text-[11px] text-[#64748B]">Specific Rotation [α]</p>
                  <p className="font-mono-tabular text-xl font-bold text-[#38BDF8] mt-0.5">
                    {optMetrics.specificRotation > 0 ? '+' : ''}
                    {optMetrics.specificRotation}°
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0D1322] border border-[#283757]">
                  <p className="text-[11px] text-[#64748B]">Enantiomeric Excess (ee)</p>
                  <p className="font-mono-tabular text-xl font-bold text-[#34D399] mt-0.5">
                    {optMetrics.enantiomericExcessPct}%
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#0D1322] border border-[#283757] space-y-2">
                <div className="flex justify-between text-xs font-mono-tabular">
                  <span className="text-[#34D399]">
                    Major Enantiomer: {optMetrics.majorEnantiomerPct}%
                  </span>
                  <span className="text-[#FBBF24]">
                    Minor: {optMetrics.minorEnantiomerPct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#131B2E] overflow-hidden flex">
                  <div
                    className="bg-[#34D399] h-full"
                    style={{ width: `${optMetrics.majorEnantiomerPct}%` }}
                  />
                  <div
                    className="bg-[#FBBF24] h-full"
                    style={{ width: `${optMetrics.minorEnantiomerPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TOOL 4: CIP PRIORITY TRAINER ==================== */}
        {activeTool === 'cip' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>
                Challenge {cipIndex + 1} of {CIP_CHALLENGES.length}
              </span>
              <span className="font-mono-tabular">
                Session Score: <strong className="text-[#34D399]">{cipScore.correct}</strong>/{cipScore.total}
              </span>
            </div>

            <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-6 space-y-5">
              <div className="text-center space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Which substituent receives HIGHER Cahn-Ingold-Prelog (CIP) priority?
                </h2>
                <p className="text-xs text-[#94A3B8]">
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

                  let borderClass = 'border-[#283757] hover:border-[#38BDF8] bg-[#0D1322]';
                  if (reveal && isWinner) {
                    borderClass = 'border-[#34D399] bg-[#34D399]/10';
                  } else if (reveal && isPicked && !isWinner) {
                    borderClass = 'border-[#FB7185] bg-[#FB7185]/10';
                  }

                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => handleCipChoose(side)}
                      className={`p-6 rounded-xl border text-center transition-all space-y-2 ${borderClass}`}
                    >
                      <p className="font-mono-tabular text-2xl font-bold text-[#38BDF8]">
                        {formula}
                      </p>
                      <p className="text-sm font-medium text-[#F1F5F9]">{name}</p>
                      {reveal && isWinner && (
                        <p className="text-xs font-semibold text-[#34D399]">Higher Priority</p>
                      )}
                    </button>
                  );
                })}
              </div>

              {cipPick !== null && (
                <div className="p-4 rounded-xl bg-[#0D1322] border border-[#283757] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {cipPick === cipChallenge.winner ? (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#FB7185]" />
                      )}
                      <span className="font-display text-sm font-semibold text-[#F1F5F9]">
                        Rule Applied: {cipChallenge.ruleApplied}
                      </span>
                    </div>
                  </div>

                  <ol className="space-y-1.5 text-xs text-[#94A3B8] list-decimal list-inside">
                    {cipChallenge.steps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>

                  <p className="text-xs text-[#FBBF24] pt-2 border-t border-[#283757]">
                    JEE Tip: {cipChallenge.jeeTip}
                  </p>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setCipPick(null);
                        setCipIndex((i) => (i + 1) % CIP_CHALLENGES.length);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1.5"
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

        {/* ==================== TOOL 5: 3D ROTATABLE STEREOCHEMISTRY QUIZ ==================== */}
        {activeTool === 'quiz' && (
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#131B2E] border border-[#283757] rounded-xl px-4 py-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
                <span className="text-[#F1F5F9] font-semibold">
                  Question {quizIndex + 1} / {STEREO_QUIZ_QUESTIONS.length}
                </span>
                <span className="text-[#64748B]">·</span>
                <span
                  className={
                    currentQuestion.difficulty === 'JEE Adv'
                      ? 'text-[#FBBF24] font-semibold'
                      : 'text-[#38BDF8] font-semibold'
                  }
                >
                  {currentQuestion.difficulty}
                </span>
                <span className="text-[#64748B]">·</span>
                <span className="text-[#94A3B8]">{currentQuestion.topic}</span>
              </div>

              <div className="flex items-center gap-3">
                {mockMode && (
                  <span className="font-mono-tabular text-xs font-semibold text-[#FB7185] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {Math.floor(mockSecondsLeft / 60)}:
                    {String(mockSecondsLeft % 60).padStart(2, '0')} · {mockCorrectCount}/{mockAnsweredCount}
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    mockMode
                      ? 'bg-[#FB7185]/15 border-[#FB7185] text-[#FB7185]'
                      : 'bg-[#0D1322] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {mockMode ? 'Exit 10-Q Mock' : 'Start 10-Q Timed Mock'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Live Rotatable 3D Viewport Inside Quiz Question */}
              <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#283757] bg-[#070B14] flex flex-col min-h-[340px]">
                <div className="shrink-0 bg-[#0D1322] border-b border-[#283757] px-3 py-2 flex items-center justify-between">
                  <span className="text-xs text-[#94A3B8]">
                    Drag to rotate 3D model before answering
                  </span>
                  <div className="flex items-center gap-1">
                    {(['FREE', 'XY', 'XZ'] as const).map((pl) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => setQuizPlane(pl)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono-tabular ${
                          quizPlane === pl
                            ? 'bg-[#38BDF8] text-[#070B14] font-semibold'
                            : 'bg-[#131B2E] text-[#94A3B8]'
                        }`}
                      >
                        {pl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 min-h-[280px]">
                  <MolecularViewport3D
                    molecule={currentQuestion.molecule}
                    viewPlane={quizPlane}
                    showOrbitals={false}
                    showChiral={quizSelectedOption !== null}
                    showSymmetry={quizSelectedOption !== null}
                    showHydrogens
                    compact
                    testId="quiz-3d-viewport"
                  />
                </div>
              </div>

              {/* Question & Options */}
              <div className="lg:col-span-6 bg-[#131B2E] border border-[#283757] rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <h2 className="font-display text-base font-semibold text-[#F1F5F9] leading-snug">
                    {currentQuestion.prompt}
                  </h2>

                  <div className="space-y-2">
                    {currentQuestion.options.map((opt, idx) => {
                      const answered = quizSelectedOption !== null;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const isPicked = idx === quizSelectedOption;
                      let cls =
                        'bg-[#0D1322] border-[#283757] text-[#F1F5F9] hover:border-[#38BDF8]';
                      if (answered && isCorrect) {
                        cls = 'bg-[#34D399]/15 border-[#34D399] text-[#34D399]';
                      } else if (answered && isPicked && !isCorrect) {
                        cls = 'bg-[#FB7185]/15 border-[#FB7185] text-[#FB7185]';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void handleQuizAnswer(idx)}
                          className={`w-full p-3 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between gap-2 ${cls}`}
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
                    <div className="p-3.5 rounded-lg bg-[#0D1322] border border-[#38BDF8]/40 space-y-1.5">
                      <p className="text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Stereochemical Explanation (CIP Revealed on 3D Model)</span>
                      </p>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">
                        {currentQuestion.explanation}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#283757]">
                  <span className="font-mono-tabular text-xs text-[#94A3B8]">
                    Streak: <strong className="text-[#FBBF24]">{quizStats.currentStreak}</strong> · Total:{' '}
                    {quizStats.totalCorrect}/{quizStats.totalAnswered}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizSelectedOption(null);
                      setQuizPlane('FREE');
                      setQuizIndex((i) => (i + 1) % STEREO_QUIZ_QUESTIONS.length);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TOOL 6: JEE NAMED ORGANIC REACTIONS ==================== */}
        {activeTool === 'reactions' && (
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <label htmlFor="rxn-search" className="sr-only">
                  Search JEE named reactions
                </label>
                <input
                  id="rxn-search"
                  type="text"
                  value={rxnSearch}
                  onChange={(e) => setRxnSearch(e.target.value)}
                  placeholder="Search reaction, reagent (e.g., Lindlar, OsO4, SN2, Walden)..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                {(['All', 'Class 11', 'Class 12'] as const).map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setRxnClass(cls)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      rxnClass === cls
                        ? 'bg-[#38BDF8] text-[#070B14] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter reactions by category"
                value={rxnCategory}
                onChange={(e) =>
                  setRxnCategory(e.target.value as 'All' | NamedReaction['category'])
                }
                className="h-9 px-2.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="All">All Categories</option>
                <option value="Stereochemistry">Stereochemistry</option>
                <option value="Alkenes">Alkenes</option>
                <option value="Alkynes">Alkynes</option>
                <option value="Carbonyls">Carbonyls</option>
                <option value="Aromatics">Aromatics</option>
                <option value="Phenols">Phenols</option>
                <option value="Amines">Amines</option>
                <option value="Elimination">Elimination</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReactions.map((rxn) => {
                const relatedMol = ALL_PRESET_MAP[rxn.relatedPresetId];
                return (
                  <article
                    key={rxn.id}
                    className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                          {rxn.name}
                        </h3>
                        <span className="font-mono-tabular text-[11px] text-[#38BDF8] shrink-0">
                          {rxn.classLevel} · {rxn.category}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs">
                        <p className="text-[#94A3B8]">
                          <strong className="text-[#F1F5F9]">Substrate:</strong> {rxn.substrate}
                        </p>
                        <p className="font-mono-tabular text-[#38BDF8]">
                          <strong>Reagents:</strong> {rxn.reagents}
                        </p>
                        <p className="text-[#34D399]">
                          <strong>Product:</strong> {rxn.product}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[#0D1322] border border-[#283757] space-y-1 text-xs">
                        <p className="text-[#FBBF24] font-medium">{rxn.stereoRule}</p>
                        <p className="text-[#94A3B8] leading-relaxed">{rxn.mechanismNote}</p>
                      </div>
                    </div>

                    {relatedMol && (
                      <div className="pt-2 border-t border-[#283757]/70">
                        <button
                          type="button"
                          onClick={() => onOpenInLab(relatedMol)}
                          className="px-3 py-1.5 rounded-lg bg-[#19243B] hover:bg-[#38BDF8] text-[#38BDF8] hover:text-[#070B14] border border-[#38BDF8]/50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>Open {relatedMol.commonName} in 3D Lab</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
