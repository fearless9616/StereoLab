import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  Circle,
  Flame,
  FlaskConical,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  FLAME_AND_BEAD_TABLE,
  JEE_INORGANIC_CHAPTERS,
  JEE_INORGANIC_EXCEPTIONS,
  JEE_INORGANIC_FORMULAS,
  JEE_INORGANIC_QUIZ,
  SALT_ANALYSIS_GROUPS,
  type InorganicException,
  type InorganicFormulaCard,
} from '../data/jeeInorganic';
import { postJsonApi } from '../services/api';
import { InorganicPeriodicLab } from './InorganicPeriodicLab';
import { InorganicCalculators } from './InorganicCalculators';
import { JeeChapterQuizStudio } from './JeeChapterQuizStudio';
import { JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS } from '../data/jeeInorganicBank';

export type InorganicSubTab =
  | 'periodic'
  | 'syllabus'
  | 'exceptions'
  | 'calculators'
  | 'formulas'
  | 'drill';

interface InorganicWorkspaceProps {
  initialSubTab?: InorganicSubTab | null;
  onConsumeInitialSubTab?: () => void;
}

const INORGANIC_MASTERED_KEY = 'stereolab_inorganic_mastered_v1';

const SUB_TABS: Array<{
  id: InorganicSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'periodic', label: 'Periodic & Trends', icon: Atom },
  { id: 'syllabus', label: 'JEE Syllabus (11)', icon: BookOpen },
  { id: 'exceptions', label: 'Exceptions Vault (24)', icon: AlertTriangle },
  { id: 'calculators', label: 'CFT, VSEPR & Slater', icon: Calculator },
  { id: 'formulas', label: 'Formulas & Salt Lab', icon: FlaskConical },
  { id: 'drill', label: 'Chapterwise Quiz', icon: Trophy },
];

const INORG_SYLLABUS_TO_QUIZ_CHAPTER: Record<string, string> = {
  inorg_ch1: 'inorg-periodicity',
  inorg_ch2: 'inorg-bonding',
  inorg_ch3: 'inorg-sblock',
  inorg_ch4: 'inorg-pblock-11',
  inorg_ch5: 'inorg-pblock-12',
  inorg_ch6: 'inorg-pblock-12',
  inorg_ch7: 'inorg-dfblock',
  inorg_ch8: 'inorg-coordination',
  inorg_ch9: 'inorg-metallurgy',
  inorg_ch10: 'inorg-salt-analysis',
  inorg_ch11: 'inorg-redox',
};

const EXCEPTION_CATEGORIES: Array<'All' | InorganicException['category']> = [
  'All',
  'Electronic Config',
  'Periodic Trends',
  'Bonding & VSEPR',
  's & p-Block',
  'd & f-Block',
  'Coordination & CFT',
];

const FORMULA_CATEGORIES: Array<'All' | InorganicFormulaCard['category']> = [
  'All',
  'Periodicity & Bonding',
  'Coordination & Magnetism',
  'Redox & Stoichiometry',
  'Master Orders',
];

export const InorganicWorkspace: React.FC<InorganicWorkspaceProps> = ({
  initialSubTab,
  onConsumeInitialSubTab,
}) => {
  const [subTab, setSubTab] = useState<InorganicSubTab>(initialSubTab ?? 'periodic');
  const [quizDeck, setQuizDeck] = useState<'jee_adv' | 'exceptions_rapid'>('jee_adv');
  const [requestedQuizChapterId, setRequestedQuizChapterId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      if (initialSubTab === 'drill') setQuizDeck('jee_adv');
      onConsumeInitialSubTab?.();
    }
  }, [initialSubTab, onConsumeInitialSubTab]);

  // Persistent syllabus topic mastery
  const [masteredIds, setMasteredIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(INORGANIC_MASTERED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((v) => typeof v === 'string');
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(INORGANIC_MASTERED_KEY, JSON.stringify(masteredIds));
    } catch {
      // ignore
    }
  }, [masteredIds]);

  const totalTopics = useMemo(
    () => JEE_INORGANIC_CHAPTERS.reduce((acc, ch) => acc + ch.topics.length, 0),
    [],
  );
  const masteryPct =
    totalTopics > 0 ? Math.round((masteredIds.length / totalTopics) * 100) : 0;

  const toggleTopicMastered = (topicId: string) => {
    setMasteredIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId],
    );
  };

  // Syllabus filters & selection
  const [classFilter, setClassFilter] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [syllabusQuery, setSyllabusQuery] = useState('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    JEE_INORGANIC_CHAPTERS[0].id,
  );
  const [aiDeepDiveTopicId, setAiDeepDiveTopicId] = useState<string | null>(null);
  const [aiDeepDiveText, setAiDeepDiveText] = useState<Record<string, string>>({});
  const [aiDeepDiveError, setAiDeepDiveError] = useState<string | null>(null);

  const filteredChapters = useMemo(() => {
    const q = syllabusQuery.trim().toLowerCase();
    return JEE_INORGANIC_CHAPTERS.filter((ch) => {
      if (classFilter !== 'All' && ch.classLevel !== classFilter) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.topics.some(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.keyFormulaOrReaction.toLowerCase().includes(q) ||
            t.whyItHappens.toLowerCase().includes(q),
        )
      );
    });
  }, [classFilter, syllabusQuery]);

  const activeChapter = useMemo(
    () =>
      filteredChapters.find((c) => c.id === selectedChapterId) ??
      filteredChapters[0] ??
      JEE_INORGANIC_CHAPTERS[0],
    [filteredChapters, selectedChapterId],
  );

  const handleAskAiDeepDive = async (topicId: string, topicTitle: string, chapterTitle: string) => {
    setAiDeepDiveTopicId(topicId);
    setAiDeepDiveError(null);
    try {
      const data = await postJsonApi<{ explanation?: string; answer?: string; reply?: string }>(
        '/api/gemini/tutor',
        {
          topicTitle: `${chapterTitle}: ${topicTitle}`,
          question: `Explain the JEE Advanced inorganic chemistry reasoning, key exceptions, and one classic JEE Advanced trap for "${topicTitle}" in ${chapterTitle}. Keep it crisp and structured in under 140 words.`,
        },
        'Inorganic AI Deep Dive',
      );
      const text =
        data.explanation ||
        data.answer ||
        data.reply ||
        'No explanation returned from AI tutor.';
      setAiDeepDiveText((prev) => ({ ...prev, [topicId]: text }));
    } catch (err) {
      setAiDeepDiveError(
        err instanceof Error ? err.message : 'Unable to reach AI tutor right now.',
      );
    } finally {
      setAiDeepDiveTopicId(null);
    }
  };

  // Exceptions Vault filters
  const [exceptionCategory, setExceptionCategory] = useState<
    'All' | InorganicException['category']
  >('All');
  const [exceptionQuery, setExceptionQuery] = useState('');

  const filteredExceptions = useMemo(() => {
    const q = exceptionQuery.trim().toLowerCase();
    return JEE_INORGANIC_EXCEPTIONS.filter((ex) => {
      if (exceptionCategory !== 'All' && ex.category !== exceptionCategory) return false;
      if (!q) return true;
      return (
        ex.title.toLowerCase().includes(q) ||
        ex.actual.toLowerCase().includes(q) ||
        ex.reason.toLowerCase().includes(q) ||
        ex.elementsInvolved.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [exceptionCategory, exceptionQuery]);

  // Formulas & Salt Lab filters
  const [formulaCategory, setFormulaCategory] = useState<
    'All' | InorganicFormulaCard['category']
  >('All');
  const [saltQuery, setSaltQuery] = useState('');

  const filteredFormulas = useMemo(
    () =>
      JEE_INORGANIC_FORMULAS.filter(
        (f) => formulaCategory === 'All' || f.category === formulaCategory,
      ),
    [formulaCategory],
  );

  const filteredSaltGroups = useMemo(() => {
    const q = saltQuery.trim().toLowerCase();
    if (!q) return SALT_ANALYSIS_GROUPS;
    return SALT_ANALYSIS_GROUPS.filter(
      (row) =>
        row.group.toLowerCase().includes(q) ||
        row.cations.toLowerCase().includes(q) ||
        row.groupReagent.toLowerCase().includes(q) ||
        row.colorAndSolubility.toLowerCase().includes(q) ||
        row.confirmatoryTest.toLowerCase().includes(q),
    );
  }, [saltQuery]);

  // Quiz Drill state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);

  const currentQuestion = JEE_INORGANIC_QUIZ[quizIndex];

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    setQuizAnsweredCount((c) => c + 1);
    if (idx === currentQuestion.correctIndex) {
      setQuizCorrectCount((c) => c + 1);
      setQuizStreak((s) => s + 1);
    } else {
      setQuizStreak(0);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setQuizIndex((i) => (i + 1) % JEE_INORGANIC_QUIZ.length);
  };

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizCorrectCount(0);
    setQuizAnsweredCount(0);
    setQuizStreak(0);
  };

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        {/* Top Workspace Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#6D4AFF] dark:text-[#38BDF8]">
              JEE Main & Advanced · Inorganic Master Studio
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Inorganic Chemistry, Periodic Trends & Exceptions
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              118-element heatmap periodic table · 11 Class 11 & 12 chapters · 24 exceptions vault · live CFT, VSEPR, Slater & Salt Analysis lab.
            </p>
          </div>

          {/* Syllabus Mastery Readout */}
          <div className="ios-card px-4 py-2.5 flex items-center gap-4 shrink-0 self-start lg:self-auto">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                Inorganic Mastery
              </p>
              <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                {masteredIds.length}/{totalTopics} topics · {masteryPct}%
              </p>
            </div>
            <div className="w-24 h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#38BDF8] transition-all duration-300"
                style={{ width: `${Math.max(4, masteryPct)}%` }}
              />
            </div>
          </div>
        </header>

        {/* Sub-Navigation Segmented Bar */}
        <nav
          aria-label="Inorganic studio sections"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {SUB_TABS.map(({ id, label, icon: Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-[#7C5CFF] text-white border-[#7C5CFF] shadow-sm'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: Interactive 118-Element Periodic Table & Trend Curve Plotter */}
        {subTab === 'periodic' && <InorganicPeriodicLab />}

        {/* TAB 2: Complete Class 11 & 12 JEE Inorganic Syllabus (11 Chapters) */}
        {subTab === 'syllabus' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Chapter List Sidebar */}
            <aside className="lg:col-span-4 ios-card p-4 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={syllabusQuery}
                  onChange={(e) => setSyllabusQuery(e.target.value)}
                  aria-label="Search JEE inorganic chapters and reactions"
                  placeholder="Search chapter, reagent, concept..."
                  className="w-full h-9 pl-9 pr-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {(['All', 'Class 11', 'Class 12'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setClassFilter(lvl)}
                    className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      classFilter === lvl
                        ? 'bg-[#7C5CFF] text-white'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
                {filteredChapters.map((ch) => {
                  const selected = ch.id === activeChapter.id;
                  const doneCount = ch.topics.filter((t) =>
                    masteredIds.includes(t.id),
                  ).length;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedChapterId(ch.id)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all ${
                        selected
                          ? 'bg-[#7C5CFF]/12 border-[#7C5CFF]'
                          : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] hover:border-[#7C5CFF]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono-tabular text-[var(--text-muted)]">
                        <span>
                          Ch {ch.number} · {ch.classLevel} · {ch.weightage}
                        </span>
                        <span className="font-semibold text-sky-600 dark:text-[#38BDF8]">
                          {doneCount}/{ch.topics.length}
                        </span>
                      </div>
                      <p className="font-display text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {ch.title}
                      </p>
                    </button>
                  );
                })}
                {filteredChapters.length === 0 && (
                  <p className="text-xs text-[var(--text-muted)] text-center py-6">
                    No inorganic chapters match “{syllabusQuery}”.
                  </p>
                )}
              </div>
            </aside>

            {/* Selected Chapter Detail & Deep Topics */}
            <section className="lg:col-span-8 space-y-4">
              <div className="ios-card p-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-tabular text-[11px] font-semibold text-[#6D4AFF] dark:text-[#38BDF8]">
                      Chapter {activeChapter.number} · {activeChapter.classLevel} · {activeChapter.weightage}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
                      {activeChapter.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestedQuizChapterId(
                        INORG_SYLLABUS_TO_QUIZ_CHAPTER[activeChapter.id] ?? null,
                      );
                      setQuizDeck('jee_adv');
                      setSubTab('drill');
                    }}
                    className="px-3.5 py-2 rounded-full bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#08101A] text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Quiz This Chapter</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {activeChapter.summary}
                </p>
              </div>

              {aiDeepDiveError && (
                <div className="rounded-2xl bg-rose-500/10 border border-rose-500/35 px-4 py-2.5 text-xs text-rose-500 dark:text-[#FB7185]">
                  {aiDeepDiveError}
                </div>
              )}

              <div className="space-y-3.5">
                {activeChapter.topics.map((topic) => {
                  const isDone = masteredIds.includes(topic.id);
                  const aiLoading = aiDeepDiveTopicId === topic.id;
                  const aiAnswer = aiDeepDiveText[topic.id];
                  return (
                    <article key={topic.id} className="ios-card p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 flex-1 min-w-[200px]">
                          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                            {topic.title}
                          </h3>
                          <p className="font-mono-tabular text-xs font-semibold text-sky-600 dark:text-[#38BDF8] bg-[var(--bg-surface-muted)] rounded-xl px-3 py-1.5 border border-[var(--border-hairline)]">
                            {topic.keyFormulaOrReaction}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleAskAiDeepDive(
                                topic.id,
                                topic.title,
                                activeChapter.title,
                              )
                            }
                            disabled={aiLoading}
                            className="px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            {aiLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7C5CFF]" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-[#7C5CFF] dark:text-[#A78BFA]" />
                            )}
                            <span>AI Deep Dive</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleTopicMastered(topic.id)}
                            aria-pressed={isDone}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                              isDone
                                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-[#34D399]'
                                : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Circle className="w-3.5 h-3.5" />
                            )}
                            <span>{isDone ? 'Mastered' : 'Mark Done'}</span>
                          </button>
                        </div>
                      </div>

                      <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-4 leading-relaxed">
                        {topic.corePoints.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                        <div className="rounded-xl bg-sky-500/8 border border-sky-500/25 p-3 text-xs leading-relaxed">
                          <p className="font-semibold text-sky-600 dark:text-[#38BDF8] mb-0.5">
                            Physical Reasoning (Why It Happens)
                          </p>
                          <p className="text-[var(--text-primary)]">{topic.whyItHappens}</p>
                        </div>
                        <div className="rounded-xl bg-rose-500/8 border border-rose-500/25 p-3 text-xs leading-relaxed">
                          <p className="font-semibold text-rose-600 dark:text-[#FB7185] mb-0.5">
                            JEE Advanced Trap
                          </p>
                          <p className="text-[var(--text-primary)]">{topic.jeeTrap}</p>
                        </div>
                      </div>

                      {aiAnswer && (
                        <div className="rounded-xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/30 p-3 text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                          <p className="font-semibold text-[#6D4AFF] dark:text-[#A78BFA] mb-1">
                            AI Inorganic Deep Dive
                          </p>
                          {aiAnswer}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: Legendary JEE Inorganic Exceptions Vault (24) */}
        {subTab === 'exceptions' && (
          <div className="space-y-4">
            <div className="ios-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {EXCEPTION_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setExceptionCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      exceptionCategory === cat
                        ? 'bg-[#7C5CFF] text-white'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-64 shrink-0">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exceptionQuery}
                  onChange={(e) => setExceptionQuery(e.target.value)}
                  aria-label="Search JEE inorganic exceptions"
                  placeholder="Filter by element (Ga, Cr, Co, Cl)..."
                  className="w-full h-9 pl-9 pr-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredExceptions.map((ex) => (
                <article key={ex.id} className="ios-card p-4 sm:p-5 space-y-3">
                  <div className="space-y-0.5">
                    <p className="font-mono-tabular text-[10.5px] font-semibold text-[#6D4AFF] dark:text-[#38BDF8]">
                      {ex.category} · {ex.elementsInvolved.join(', ')}
                    </p>
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {ex.title}
                    </h3>
                  </div>

                  {/* Side-by-side Expected vs Actual */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                        Expected Textbook Trend
                      </p>
                      <p className="font-mono-tabular text-xs text-[var(--text-secondary)] line-through decoration-rose-500/70 mt-0.5">
                        {ex.expected}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-[#34D399] font-semibold">
                        Actual Experimental Fact
                      </p>
                      <p className="font-mono-tabular text-xs font-bold text-[var(--text-primary)] mt-0.5">
                        {ex.actual}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    <strong className="text-[var(--text-primary)]">Why: </strong>
                    {ex.reason}
                  </p>

                  <p className="text-xs text-rose-600 dark:text-[#FB7185] bg-rose-500/8 border border-rose-500/20 rounded-xl px-3 py-2 leading-relaxed">
                    <strong>JEE Trap:</strong> {ex.jeeTrap}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Interactive CFT, VSEPR, Slater & EAN Lab */}
        {subTab === 'calculators' && <InorganicCalculators />}

        {/* TAB 5: Master Formulas, Orders & Qualitative Salt Analysis Lab */}
        {subTab === 'formulas' && (
          <div className="space-y-6">
            {/* Formula Cards */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Essential Inorganic Formulas & Master Orders ({JEE_INORGANIC_FORMULAS.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {FORMULA_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormulaCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        formulaCategory === cat
                          ? 'bg-[#7C5CFF] text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredFormulas.map((card) => (
                  <article key={card.id} className="ios-card p-4 space-y-2.5 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#6D4AFF] dark:text-[#A78BFA]">
                        {card.category}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {card.title}
                      </h3>
                      <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8] bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] rounded-xl p-2.5 break-words">
                        {card.formula}
                      </p>
                      <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                        {card.variables}
                      </p>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-hairline)]/60 leading-relaxed">
                      <strong className="text-[var(--text-primary)]">JEE Tip:</strong> {card.jeeNote}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* Qualitative Salt Analysis Cation Groups 0-VI */}
            <section className="ios-card p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-emerald-500 dark:text-[#34D399]" />
                    <span>Qualitative Salt Analysis — Cation Groups 0 to VI</span>
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Complete NCERT / JEE Advanced group reagents, precipitate colors, and confirmatory tests.
                  </p>
                </div>
                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={saltQuery}
                    onChange={(e) => setSaltQuery(e.target.value)}
                    aria-label="Filter salt analysis table"
                    placeholder="Filter ion (Cu, Fe, Pb, Ni)..."
                    className="w-full h-9 pl-9 pr-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="py-2.5 pr-3">Group</th>
                      <th className="py-2.5 pr-3">Cations</th>
                      <th className="py-2.5 pr-3">Group Reagent</th>
                      <th className="py-2.5 pr-3">Precipitate & Color</th>
                      <th className="py-2.5">Confirmatory Test</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]/60">
                    {filteredSaltGroups.map((row) => (
                      <tr key={row.group} className="align-top">
                        <td className="py-3 pr-3 font-display font-bold text-[#6D4AFF] dark:text-[#A78BFA] whitespace-nowrap">
                          {row.group}
                        </td>
                        <td className="py-3 pr-3 font-mono-tabular font-semibold text-[var(--text-primary)]">
                          {row.cations}
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          {row.groupReagent}
                        </td>
                        <td className="py-3 pr-3 text-[var(--text-secondary)]">
                          <span className="font-mono-tabular text-[var(--text-primary)] font-semibold block">
                            {row.precipitateForm}
                          </span>
                          {row.colorAndSolubility}
                        </td>
                        <td className="py-3 text-[var(--text-secondary)] leading-relaxed">
                          {row.confirmatoryTest}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Flame Test & Borax Bead Color Chart */}
            <section className="ios-card p-4 sm:p-5 space-y-3">
              <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-500 dark:text-[#FBBF24]" />
                <span>Flame Test & Borax Bead Color Reference</span>
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Ion</th>
                      <th className="py-2 pr-3">Bunsen Flame</th>
                      <th className="py-2 pr-3">Borax Bead (Oxidizing)</th>
                      <th className="py-2 pr-3">Borax Bead (Reducing)</th>
                      <th className="py-2">JEE Quick Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]/60">
                    {FLAME_AND_BEAD_TABLE.map((row) => (
                      <tr key={row.ion} className="align-top">
                        <td className="py-2.5 pr-3 font-mono-tabular font-bold text-sky-600 dark:text-[#38BDF8]">
                          {row.ion}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                          {row.flameColor}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                          {row.boraxOxidizing}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                          {row.boraxReducing}
                        </td>
                        <td className="py-2.5 text-[var(--text-secondary)]">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 6: JEE Advanced Practice Quiz (Periodic Trends & Coordination) + Rapid Exceptions Drill */}
        {subTab === 'drill' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl sm:rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] max-w-full">
                <button
                  type="button"
                  onClick={() => setQuizDeck('jee_adv')}
                  className={`px-3 py-1.5 rounded-xl sm:rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    quizDeck === 'jee_adv'
                      ? 'bg-[#7C5CFF] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  JEE Inorganic PDF Bank ({JEE_INORGANIC_QUIZ_CHAPTERS.length} Ch · {JEE_INORGANIC_BANK.length} Qs)
                </button>
                <button
                  type="button"
                  onClick={() => setQuizDeck('exceptions_rapid')}
                  className={`px-3 py-1.5 rounded-xl sm:rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    quizDeck === 'exceptions_rapid'
                      ? 'bg-[#7C5CFF] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Rapid Exceptions Drill (12)
                </button>
              </div>
            </div>

            {quizDeck === 'jee_adv' ? (
              <JeeChapterQuizStudio
                subject="inorganic"
                title="JEE Inorganic Chapterwise & Selected-Chapters Quiz"
                subtitle="Extracted from Arjuna Class XI & Lakshya Class XII Topper’s Booklets — sorted chapterwise with Mains/Adv & Trick/Exception tags and 5-layer concept-gap pellets."
                chapters={JEE_INORGANIC_QUIZ_CHAPTERS}
                questions={JEE_INORGANIC_BANK}
                storageKey="stereolab_inorganic_pdf_quiz_v1"
                initialChapterId={requestedQuizChapterId}
                onConsumeInitialChapterId={() => setRequestedQuizChapterId(null)}
              />
            ) : (
              <section className="max-w-3xl mx-auto ios-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
                  <div>
                    <p className="font-mono-tabular text-xs font-semibold text-[#6D4AFF] dark:text-[#38BDF8]">
                      Question {quizIndex + 1} of {JEE_INORGANIC_QUIZ.length} · {currentQuestion.difficulty} · {currentQuestion.topic}
                    </p>
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mt-1">
                      JEE Inorganic Exceptions Rapid-Fire Drill
                    </h2>
                  </div>

              <div className="flex items-center gap-3">
                <div className="text-right font-mono-tabular text-xs">
                  <p className="font-bold text-[var(--text-primary)]">
                    Score {quizCorrectCount}/{quizAnsweredCount}
                  </p>
                  <p className="text-emerald-600 dark:text-[#34D399]">
                    Streak {quizStreak}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  aria-label="Reset inorganic quiz"
                  className="w-9 h-9 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-snug">
              {currentQuestion.prompt}
            </p>

            <div className="grid grid-cols-1 gap-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const answered = selectedOption !== null;
                const isCorrect = idx === currentQuestion.correctIndex;
                const isChosen = idx === selectedOption;
                let styleClass =
                  'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]';
                if (answered) {
                  if (isCorrect) {
                    styleClass =
                      'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-[#34D399]';
                  } else if (isChosen) {
                    styleClass =
                      'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-[#FB7185]';
                  } else {
                    styleClass =
                      'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)] opacity-60';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    disabled={answered}
                    className={`w-full text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm font-medium transition-all flex items-center gap-3 ${styleClass}`}
                  >
                    <span className="font-mono-tabular font-bold w-6 h-6 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="space-y-3 pt-1">
                <div
                  className={`rounded-2xl p-4 text-xs sm:text-sm leading-relaxed border ${
                    selectedOption === currentQuestion.correctIndex
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-[var(--text-primary)]'
                      : 'bg-rose-500/10 border-rose-500/35 text-[var(--text-primary)]'
                  }`}
                >
                  <p className="font-bold mb-1">
                    {selectedOption === currentQuestion.correctIndex
                      ? 'Correct!'
                      : `Incorrect — Answer is ${String.fromCharCode(65 + currentQuestion.correctIndex)}`}
                  </p>
                  <p>{currentQuestion.explanation}</p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-5 py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold transition-colors"
                  >
                    Next Question →
                  </button>
                </div>
              </div>
            )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
