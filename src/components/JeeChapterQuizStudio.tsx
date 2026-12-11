import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  Layers,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  XCircle,
} from 'lucide-react';
import {
  ALL_CONCEPT_TAGS,
  computeChapterExamReport,
  evaluateChapterAnswer,
  filterAndSortQuestions,
  getQuestionMarkingLabel,
  isChapterAnswerAttempted,
  type JeeChapterQuestion,
  type JeeConceptTag,
  type JeeLevelTag,
  type JeeQuestionType,
  type JeeQuizChapterMeta,
  type QuizSubject,
  type UserChapterAnswer,
} from '../chemistry/jeeQuizEngine';

export interface JeeChapterQuizStudioProps {
  subject: QuizSubject;
  title: string;
  subtitle: string;
  chapters: JeeQuizChapterMeta[];
  questions: JeeChapterQuestion[];
  storageKey: string;
  initialChapterId?: string | null;
  onConsumeInitialChapterId?: () => void;
}

type SelectionMode = 'chapterwise' | 'selected';
type SessionMode = 'practice' | 'exam';
type FormatFilter = 'all' | JeeQuestionType | 'bookmarked';

interface PersistedQuizStats {
  bestPct: number;
  sessionsCompleted: number;
  bookmarkedIds: string[];
}

function loadStats(storageKey: string): PersistedQuizStats {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { bestPct: 0, sessionsCompleted: 0, bookmarkedIds: [] };
    const parsed = JSON.parse(raw);
    return {
      bestPct: typeof parsed.bestPct === 'number' ? parsed.bestPct : 0,
      sessionsCompleted: typeof parsed.sessionsCompleted === 'number' ? parsed.sessionsCompleted : 0,
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
    };
  } catch {
    return { bestPct: 0, sessionsCompleted: 0, bookmarkedIds: [] };
  }
}

function saveStats(storageKey: string, stats: PersistedQuizStats): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatCorrectKey(q: JeeChapterQuestion): string {
  if (q.type === 'numerical') {
    return `${q.numericalAnswer}${q.numericalUnit ? ` ${q.numericalUnit}` : ''}`;
  }
  const letters = ['A', 'B', 'C', 'D'];
  return (q.correctIndices ?? []).map((i) => letters[i] ?? String(i)).join(', ');
}

export const JeeChapterQuizStudio: React.FC<JeeChapterQuizStudioProps> = ({
  subject,
  title,
  subtitle,
  chapters,
  questions,
  storageKey,
  initialChapterId,
  onConsumeInitialChapterId,
}) => {
  const sortedChapters = useMemo(
    () => chapters.slice().sort((a, b) => a.order - b.order),
    [chapters],
  );
  const class11Chapters = useMemo(
    () => sortedChapters.filter((c) => c.classLevel === 'Class 11'),
    [sortedChapters],
  );
  const class12Chapters = useMemo(
    () => sortedChapters.filter((c) => c.classLevel === 'Class 12'),
    [sortedChapters],
  );

  // Quiz Scope: Chapterwise vs Selected Chapters
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('chapterwise');
  const [activeChapterId, setActiveChapterId] = useState<string>('all');
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(() =>
    sortedChapters.slice(0, 3).map((c) => c.id),
  );
  const [showChapterPicker, setShowChapterPicker] = useState<boolean>(false);

  // Filters
  const [levelFilter, setLevelFilter] = useState<'All' | JeeLevelTag>('All');
  const [tagFilter, setTagFilter] = useState<'All' | JeeConceptTag>('All');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [mistakesOnlyIds, setMistakesOnlyIds] = useState<string[] | null>(null);

  // Session & Attempt State
  const [sessionMode, setSessionMode] = useState<SessionMode>('practice');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, UserChapterAnswer>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  // Timer
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [timerPaused, setTimerPaused] = useState(false);

  // Persisted Stats + Bookmarks
  const [stats, setStats] = useState<PersistedQuizStats>(() => loadStats(storageKey));

  // Respond to deep-link chapter jump (e.g. "Quiz This Chapter" from Syllabus)
  useEffect(() => {
    if (!initialChapterId) return;
    const valid = sortedChapters.some((c) => c.id === initialChapterId);
    if (valid) {
      setSelectionMode('chapterwise');
      setActiveChapterId(initialChapterId);
      setMistakesOnlyIds(null);
      setLevelFilter('All');
      setTagFilter('All');
      setFormatFilter('all');
      setShowChapterPicker(false);
      setCurrentIndex(0);
      setSubmitted(false);
    }
    onConsumeInitialChapterId?.();
  }, [initialChapterId, onConsumeInitialChapterId, sortedChapters]);

  // Question counts per chapter (ignoring chapter filter, respecting nothing else so users see bank totals)
  const chapterQuestionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of questions) {
      counts[q.chapterId] = (counts[q.chapterId] ?? 0) + 1;
    }
    return counts;
  }, [questions]);

  // Active filtered & deterministically sorted deck
  const activeDeck = useMemo(
    () =>
      filterAndSortQuestions(questions, sortedChapters, {
        selectionMode,
        activeChapterId,
        selectedChapterIds,
        levelFilter,
        tagFilter,
        formatFilter,
        bookmarkedIds: stats.bookmarkedIds,
        mistakesOnlyIds,
      }),
    [
      questions,
      sortedChapters,
      selectionMode,
      activeChapterId,
      selectedChapterIds,
      levelFilter,
      tagFilter,
      formatFilter,
      stats.bookmarkedIds,
      mistakesOnlyIds,
    ],
  );

  // Keep currentIndex within bounds whenever filter changes
  useEffect(() => {
    if (currentIndex >= activeDeck.length) {
      setCurrentIndex(0);
    }
  }, [activeDeck.length, currentIndex]);

  // Exam timer countdown
  useEffect(() => {
    if (sessionMode !== 'exam' || submitted || timerPaused || activeDeck.length === 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionMode, submitted, timerPaused, activeDeck.length]);

  const currentQuestion = activeDeck[currentIndex] ?? null;

  const report = useMemo(
    () => computeChapterExamReport(activeDeck, sortedChapters, answers),
    [activeDeck, sortedChapters, answers],
  );

  // Group active deck indices by chapter for the Question Palette sidebar
  const paletteGroups = useMemo(() => {
    const groups: Array<{
      chapterId: string;
      shortTitle: string;
      classLevel: string;
      items: Array<{ q: JeeChapterQuestion; deckIdx: number }>;
    }> = [];
    const lookup = new Map<string, number>();
    const chapterMetaMap = new Map(sortedChapters.map((c) => [c.id, c]));

    activeDeck.forEach((q, deckIdx) => {
      let gIdx = lookup.get(q.chapterId);
      if (gIdx === undefined) {
        const meta = chapterMetaMap.get(q.chapterId);
        gIdx = groups.length;
        lookup.set(q.chapterId, gIdx);
        groups.push({
          chapterId: q.chapterId,
          shortTitle: meta?.shortTitle ?? q.chapterTitle,
          classLevel: q.classLevel,
          items: [],
        });
      }
      groups[gIdx].items.push({ q, deckIdx });
    });
    return groups;
  }, [activeDeck, sortedChapters]);

  const resetSession = (nextMode: SessionMode, nextDeckSize?: number) => {
    setSessionMode(nextMode);
    setAnswers({});
    setCheckedIds({});
    setFlaggedIds({});
    setSubmitted(false);
    setCurrentIndex(0);
    const count = nextDeckSize ?? Math.max(1, activeDeck.length);
    setSecondsLeft(Math.min(90, Math.max(10, count * 2)) * 60);
    setTimerPaused(false);
  };

  const handleToggleSelectedChapter = (chapterId: string) => {
    setMistakesOnlyIds(null);
    setSelectedChapterIds((prev) =>
      prev.includes(chapterId) ? prev.filter((id) => id !== chapterId) : [...prev, chapterId],
    );
    setCurrentIndex(0);
    setSubmitted(false);
  };

  const handleSelectPreset = (preset: 'all' | 'c11' | 'c12' | 'clear') => {
    setMistakesOnlyIds(null);
    if (preset === 'all') setSelectedChapterIds(sortedChapters.map((c) => c.id));
    else if (preset === 'c11') setSelectedChapterIds(class11Chapters.map((c) => c.id));
    else if (preset === 'c12') setSelectedChapterIds(class12Chapters.map((c) => c.id));
    else setSelectedChapterIds([]);
    setCurrentIndex(0);
    setSubmitted(false);
  };

  const handleToggleOption = (q: JeeChapterQuestion, optionIdx: number) => {
    if (submitted) return;
    if (sessionMode === 'practice' && checkedIds[q.id]) return;

    setAnswers((prev) => {
      const existing = prev[q.id]?.selectedIndices ?? [];
      if (q.type === 'single') {
        return { ...prev, [q.id]: { selectedIndices: [optionIdx] } };
      }
      const next = existing.includes(optionIdx)
        ? existing.filter((i) => i !== optionIdx)
        : [...existing, optionIdx].sort((a, b) => a - b);
      return { ...prev, [q.id]: { selectedIndices: next } };
    });
  };

  const handleNumericalChange = (q: JeeChapterQuestion, value: string) => {
    if (submitted) return;
    if (sessionMode === 'practice' && checkedIds[q.id]) return;
    if (!/^-?\d*\.?\d*$/.test(value)) return;
    setAnswers((prev) => ({ ...prev, [q.id]: { numericalInput: value } }));
  };

  const handleClearResponse = (qId: string) => {
    if (submitted) return;
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
    setCheckedIds((prev) => {
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
  };

  const handleCheckCurrent = (qId: string) => {
    setCheckedIds((prev) => ({ ...prev, [qId]: true }));
  };

  const handleToggleFlag = (qId: string) => {
    setFlaggedIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleToggleBookmark = (qId: string) => {
    setStats((prev) => {
      const exists = prev.bookmarkedIds.includes(qId);
      const bookmarkedIds = exists
        ? prev.bookmarkedIds.filter((id) => id !== qId)
        : [...prev.bookmarkedIds, qId];
      const next = { ...prev, bookmarkedIds };
      saveStats(storageKey, next);
      return next;
    });
  };

  const handleSubmitPaper = () => {
    setSubmitted(true);
    setStats((prev) => {
      const next: PersistedQuizStats = {
        ...prev,
        sessionsCompleted: prev.sessionsCompleted + 1,
        bestPct: Math.max(prev.bestPct, report.percentage),
      };
      saveStats(storageKey, next);
      return next;
    });
  };

  const handlePracticeMistakes = () => {
    const wrongIds = activeDeck
      .filter((q) => {
        const res = report.perQuestion[q.id];
        return res && (res.verdict === 'wrong' || res.verdict === 'partial');
      })
      .map((q) => q.id);
    if (wrongIds.length === 0) return;
    setMistakesOnlyIds(wrongIds);
    setAnswers({});
    setCheckedIds({});
    setFlaggedIds({});
    setSubmitted(false);
    setSessionMode('practice');
    setCurrentIndex(0);
  };

  const isRevealed =
    !!currentQuestion && (submitted || (sessionMode === 'practice' && !!checkedIds[currentQuestion.id]));
  const currentEval = currentQuestion
    ? evaluateChapterAnswer(currentQuestion, answers[currentQuestion.id])
    : null;
  const currentAttempted = currentQuestion
    ? isChapterAnswerAttempted(currentQuestion, answers[currentQuestion.id])
    : false;
  const isBookmarked = currentQuestion ? stats.bookmarkedIds.includes(currentQuestion.id) : false;

  const accentHex = subject === 'organic' ? '#7C5CFF' : '#38BDF8';
  const accentTextClass = subject === 'organic' ? 'text-[#7C5CFF]' : 'text-[#38BDF8]';
  const accentBtnClass =
    subject === 'organic'
      ? 'bg-[#7C5CFF] text-white border-[#7C5CFF]'
      : 'bg-[#38BDF8] text-[#08101A] border-[#38BDF8]';

  const mainsCount = useMemo(
    () => questions.filter((q) => q.level === 'JEE Mains').length,
    [questions],
  );
  const advCount = useMemo(
    () => questions.filter((q) => q.level === 'JEE Adv').length,
    [questions],
  );

  // =========================================================================
  // DIAGNOSTIC SCORECARD VIEW (after Submit)
  // =========================================================================
  if (submitted) {
    const wrongOrPartialCount = report.wrong + report.partial;
    return (
      <div className="space-y-5">
        <div className="ios-card p-6 bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {subject === 'organic' ? 'Organic Chemistry' : 'Inorganic Chemistry'} · Diagnostic Scorecard
              </div>
              <h3 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">
                {report.totalMarks} / {report.maxMarks} Marks{' '}
                <span className="text-[var(--text-muted)] font-normal text-lg">
                  ({report.percentage}%)
                </span>
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Accuracy {report.accuracyPct}% · {report.correct} Full · {report.partial} Partial ·{' '}
                {report.wrong} Wrong · {report.unattempted} Unattempted
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setSessionMode('practice');
                  const allRevealed: Record<string, boolean> = {};
                  activeDeck.forEach((q) => {
                    allRevealed[q.id] = true;
                  });
                  setCheckedIds(allRevealed);
                  setCurrentIndex(0);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${accentBtnClass}`}
              >
                Review Learning Pellets
              </button>
              {wrongOrPartialCount > 0 && (
                <button
                  type="button"
                  onClick={handlePracticeMistakes}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition cursor-pointer"
                >
                  Practice Mistakes ({wrongOrPartialCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMistakesOnlyIds(null);
                  resetSession('practice');
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> New Session
              </button>
            </div>
          </div>

          {/* Chapterwise Breakdown Table */}
          <div className="mt-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] mb-3">
              Chapterwise Performance Breakdown
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {report.chapterBreakdown.map((ch) => (
                <div
                  key={ch.chapterId}
                  className="p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {ch.chapterTitle}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {ch.classLevel} · {ch.correct} full · {ch.partial} partial · {ch.wrong} wrong ·{' '}
                      {ch.totalQuestions} {ch.totalQuestions === 1 ? 'Q' : 'Qs'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                      {ch.marks}/{ch.maxMarks}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{ch.accuracyPct}% acc</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weak Subtopics & Tag Performance */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400 mb-2">
                Priority Concept Gaps to Revise
              </div>
              {report.weakSubtopics.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {report.weakSubtopics.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-400">
                  Zero weak subtopics flagged in this session. Clean mastery!
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] mb-2">
                Performance by JEE Tag
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {report.tagBreakdown.slice(0, 8).map((row) => (
                  <div key={row.tag} className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1">
                    <span className="text-[var(--text-secondary)]">{row.tag}</span>
                    <span className="font-mono-tabular text-[var(--text-primary)] font-semibold">
                      {row.correctOrPartial}/{row.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN QUIZ STUDIO
  // =========================================================================
  return (
    <div className="space-y-4">
      {/* Compact Header + Scope & Mode Controls */}
      <div className="ios-card p-5 bg-[var(--bg-surface)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Arjuna XI & Lakshya XII PDF Bank · {sortedChapters.length} Chapters · {questions.length} Qs ({mainsCount} Mains · {advCount} Adv)
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1">
              {title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-2xl">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Scope Mode Switcher: Chapterwise vs Selected Chapters */}
            <div
              className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5"
              role="tablist"
              aria-label="Quiz scope mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectionMode === 'chapterwise'}
                onClick={() => {
                  setSelectionMode('chapterwise');
                  setShowChapterPicker(false);
                  setMistakesOnlyIds(null);
                  setCurrentIndex(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectionMode === 'chapterwise'
                    ? accentBtnClass
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Chapterwise Quiz</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectionMode === 'selected'}
                onClick={() => {
                  setSelectionMode('selected');
                  setShowChapterPicker(true);
                  setMistakesOnlyIds(null);
                  setCurrentIndex(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  selectionMode === 'selected'
                    ? accentBtnClass
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Selected ({selectedChapterIds.length})</span>
              </button>
            </div>

            {/* Session Mode Switcher: Practice vs Timed Exam */}
            <div
              className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5 shrink-0"
              role="tablist"
              aria-label="Session mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sessionMode === 'practice'}
                onClick={() => resetSession('practice')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  sessionMode === 'practice'
                    ? 'bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Practice
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sessionMode === 'exam'}
                onClick={() => resetSession('exam')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  sessionMode === 'exam'
                    ? 'bg-amber-500 text-black'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" /> <span>Timed Exam</span>
              </button>
            </div>
          </div>
        </div>

        {/* CHAPTERWISE BAR OR SELECTED CHAPTERS MULTI-SELECT PANEL */}
        {selectionMode === 'chapterwise' ? (
          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Select Chapter (Sorted Class 11 → Class 12)
              </span>
              {stats.sessionsCompleted > 0 && (
                <span className="text-[11px] text-[var(--text-muted)] font-mono-tabular">
                  Best: {stats.bestPct}% · {stats.sessionsCompleted} session{stats.sessionsCompleted > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div className="flex items-center sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveChapterId('all');
                  setMistakesOnlyIds(null);
                  setCurrentIndex(0);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeChapterId === 'all' && !mistakesOnlyIds
                    ? accentBtnClass
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Chapters ({questions.length})
              </button>
              {sortedChapters.map((ch) => {
                const count = chapterQuestionCounts[ch.id] ?? 0;
                const active = activeChapterId === ch.id && !mistakesOnlyIds;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setActiveChapterId(ch.id);
                      setMistakesOnlyIds(null);
                      setCurrentIndex(0);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? accentBtnClass
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="opacity-65 mr-1 font-mono-tabular">{ch.order}.</span>
                    {ch.shortTitle}
                    <span className="opacity-70 ml-1 font-mono-tabular">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Custom Selected Chapters Quiz{' '}
                <span className="text-[var(--text-muted)] font-normal">
                  · {selectedChapterIds.length} of {sortedChapters.length} chapters · {activeDeck.length} matched Qs
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectPreset('all')}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPreset('c11')}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Class 11 ({class11Chapters.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPreset('c12')}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Class 12 ({class12Chapters.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPreset('clear')}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setShowChapterPicker((v) => !v)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${accentBtnClass}`}
                >
                  {showChapterPicker ? `Apply & Hide Picker (${activeDeck.length} Qs)` : 'Edit Selected Chapters'}
                </button>
              </div>
            </div>

            {showChapterPicker && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]">
                {/* Class 11 Group */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] mb-2">
                    Class 11 · Arjuna Topper&apos;s Booklet
                  </div>
                  <div className="space-y-1">
                    {class11Chapters.map((ch) => {
                      const checked = selectedChapterIds.includes(ch.id);
                      const count = chapterQuestionCounts[ch.id] ?? 0;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => handleToggleSelectedChapter(ch.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs border transition cursor-pointer ${
                            checked
                              ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                              : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />
                            ) : (
                              <Square className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                            )}
                            <span className="truncate">
                              {ch.order}. {ch.title}
                            </span>
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                            {count} Qs
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Class 12 Group */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] mb-2">
                    Class 12 · Lakshya Topper&apos;s Booklet
                  </div>
                  <div className="space-y-1">
                    {class12Chapters.map((ch) => {
                      const checked = selectedChapterIds.includes(ch.id);
                      const count = chapterQuestionCounts[ch.id] ?? 0;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => handleToggleSelectedChapter(ch.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs border transition cursor-pointer ${
                            checked
                              ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                              : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />
                            ) : (
                              <Square className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                            )}
                            <span className="truncate">
                              {ch.order}. {ch.title}
                            </span>
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                            {count} Qs
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* LEVEL + CONCEPT TAG + FORMAT FILTER BAR */}
        <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-2.5">
          {/* Level Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] whitespace-nowrap shrink-0">
              Level
            </span>
            {(['All', 'JEE Mains', 'JEE Adv'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevelFilter(lvl);
                  setMistakesOnlyIds(null);
                  setCurrentIndex(0);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  levelFilter === lvl
                    ? lvl === 'JEE Adv'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : lvl === 'JEE Mains'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : accentBtnClass
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Concept Tag Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] whitespace-nowrap shrink-0">
              Tag
            </span>
            <button
              type="button"
              onClick={() => {
                setTagFilter('All');
                setMistakesOnlyIds(null);
                setCurrentIndex(0);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                tagFilter === 'All'
                  ? accentBtnClass
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All
            </button>
            {ALL_CONCEPT_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setTagFilter(tag);
                  setMistakesOnlyIds(null);
                  setCurrentIndex(0);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  tagFilter === tag
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-semibold'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Format / Saved Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar lg:ml-auto">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'single', label: 'Single' },
                { id: 'multiple', label: 'Multi' },
                { id: 'numerical', label: 'Numerical' },
                { id: 'bookmarked', label: `Saved (${stats.bookmarkedIds.length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFormatFilter(f.id);
                  setMistakesOnlyIds(null);
                  setCurrentIndex(0);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  formatFilter === f.id
                    ? accentBtnClass
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {mistakesOnlyIds && (
          <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-amber-500/35 bg-amber-500/10 text-xs text-amber-300">
            <span>Reviewing {mistakesOnlyIds.length} missed question(s) from your last diagnostic.</span>
            <button
              type="button"
              onClick={() => setMistakesOnlyIds(null)}
              className="underline font-semibold cursor-pointer"
            >
              Exit Mistakes Mode
            </button>
          </div>
        )}
      </div>

      {/* EMPTY STATE */}
      {!currentQuestion ? (
        <div className="ios-card p-10 bg-[var(--bg-surface)] text-center space-y-3">
          <Target className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
          <div className="text-base font-semibold text-[var(--text-primary)]">
            No questions match this exact chapter + tag filter combination
          </div>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            {selectionMode === 'selected' && selectedChapterIds.length === 0
              ? 'Select at least one chapter above to build your custom quiz.'
              : 'Try switching Level or Tag back to All, or include additional chapters.'}
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setLevelFilter('All');
                setTagFilter('All');
                setFormatFilter('all');
                setMistakesOnlyIds(null);
                if (selectionMode === 'selected' && selectedChapterIds.length === 0) {
                  handleSelectPreset('all');
                }
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${accentBtnClass}`}
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        /* MAIN TWO-COLUMN STAGE: 8-col Question + Learning Pellet, 4-col Palette Sidebar */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT 8 COLS: QUESTION CARD + 5-LAYER CONCEPT PELLET */}
          <div className="lg:col-span-8 space-y-4">
            <div className="ios-card p-5 sm:p-6 bg-[var(--bg-surface)] space-y-5">
              {/* Unboxed Clean Metadata Header (Zero-Pill Discipline) */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold tracking-wide">
                    <span className="font-mono-tabular text-[var(--text-primary)]">
                      Q{currentIndex + 1} / {activeDeck.length}
                    </span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className={accentTextClass}>{currentQuestion.chapterTitle}</span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span
                      className={
                        currentQuestion.level === 'JEE Adv' ? 'text-rose-400' : 'text-emerald-400'
                      }
                    >
                      {currentQuestion.level}
                    </span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="text-amber-400">{currentQuestion.tags.join(' · ')}</span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {currentQuestion.subtopic} · {getQuestionMarkingLabel(currentQuestion.type)} ·{' '}
                    <span className="font-mono-tabular">{currentQuestion.sourceRef}</span>
                  </div>
                </div>

                {/* Bookmark & Review Flag */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(currentQuestion.id)}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                    className={`p-2 rounded-lg border text-xs transition cursor-pointer ${
                      isBookmarked
                        ? 'border-amber-500/50 bg-amber-500/15 text-amber-400'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFlag(currentQuestion.id)}
                    aria-label={flaggedIds[currentQuestion.id] ? 'Unflag review' : 'Flag for review'}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center gap-1 transition cursor-pointer ${
                      flaggedIds[currentQuestion.id]
                        ? 'border-[#7C5CFF]/50 bg-[#7C5CFF]/15 text-[#7C5CFF]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Review</span>
                  </button>
                </div>
              </div>

              {/* Question Prompt */}
              <div className="text-[15px] leading-relaxed text-[var(--text-primary)] whitespace-pre-line font-medium">
                {currentQuestion.prompt}
              </div>

              {/* Options or Numerical Input */}
              {currentQuestion.type === 'numerical' ? (
                <div className="space-y-2 max-w-sm">
                  <label
                    htmlFor={`num-${currentQuestion.id}`}
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Enter Numerical / Integer Answer{' '}
                    {currentQuestion.numericalUnit ? `(${currentQuestion.numericalUnit})` : ''}
                  </label>
                  <input
                    id={`num-${currentQuestion.id}`}
                    type="text"
                    inputMode="decimal"
                    value={answers[currentQuestion.id]?.numericalInput ?? ''}
                    onChange={(e) => handleNumericalChange(currentQuestion, e.target.value)}
                    disabled={isRevealed}
                    placeholder="Type value e.g. 4 or 13.33"
                    className="w-full px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] font-mono-tabular text-base focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50 disabled:opacity-75"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentQuestion.type === 'multiple' && (
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">
                      Select ALL correct options (partial credit +1 per correct choice if 0 wrong selected; −2 if any wrong).
                    </div>
                  )}
                  {(currentQuestion.options ?? []).map((opt, idx) => {
                    const letter = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);
                    const selected = (answers[currentQuestion.id]?.selectedIndices ?? []).includes(idx);
                    const isCorrectOpt = (currentQuestion.correctIndices ?? []).includes(idx);

                    let borderBg =
                      'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] hover:border-[var(--text-muted)]';
                    if (isRevealed) {
                      if (isCorrectOpt) {
                        borderBg = 'border-emerald-500/60 bg-emerald-500/12';
                      } else if (selected && !isCorrectOpt) {
                        borderBg = 'border-rose-500/60 bg-rose-500/12';
                      }
                    } else if (selected) {
                      borderBg =
                        subject === 'organic'
                          ? 'border-[#7C5CFF] bg-[#7C5CFF]/12'
                          : 'border-[#38BDF8] bg-[#38BDF8]/12';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isRevealed}
                        onClick={() => handleToggleOption(currentQuestion, idx)}
                        className={`w-full text-left p-3.5 rounded-xl border transition flex items-start gap-3 ${borderBg} ${
                          isRevealed ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md shrink-0 flex items-center justify-center text-xs font-mono-tabular font-bold border ${
                            isRevealed && isCorrectOpt
                              ? 'bg-emerald-500 text-black border-emerald-500'
                              : isRevealed && selected && !isCorrectOpt
                              ? 'bg-rose-500 text-white border-rose-500'
                              : selected
                              ? accentBtnClass
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {isRevealed && isCorrectOpt ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : isRevealed && selected && !isCorrectOpt ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            letter
                          )}
                        </span>
                        <span className="text-sm leading-relaxed text-[var(--text-primary)]">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Action Controls Footer */}
              <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-canvas)] transition flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={!currentAttempted || isRevealed}
                    onClick={() => handleClearResponse(currentQuestion.id)}
                    className="px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] disabled:opacity-40 hover:text-[var(--text-primary)] transition cursor-pointer disabled:cursor-not-allowed"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {sessionMode === 'practice' && !isRevealed && (
                    <button
                      type="button"
                      onClick={() => handleCheckCurrent(currentQuestion.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${accentBtnClass}`}
                    >
                      {currentAttempted ? 'Check & Open Concept Pellet' : 'Reveal Concept Pellet'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={currentIndex >= activeDeck.length - 1}
                    onClick={() => setCurrentIndex((i) => Math.min(activeDeck.length - 1, i + 1))}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-canvas)] transition flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* 5-LAYER CONCEPT-GAP LEARNING PELLET */}
            {isRevealed && currentEval && (
              <div
                className="ios-card p-5 sm:p-6 bg-[var(--bg-surface)] space-y-4"
                data-testid="concept-learning-pellet"
              >
                {/* Verdict Banner */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                  <div className="flex items-center gap-2">
                    {currentEval.verdict === 'correct' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : currentEval.verdict === 'partial' ? (
                      <Award className="w-5 h-5 text-amber-400" />
                    ) : currentEval.verdict === 'wrong' ? (
                      <XCircle className="w-5 h-5 text-rose-400" />
                    ) : (
                      <BookOpen className="w-5 h-5 text-[var(--text-muted)]" />
                    )}
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {currentEval.feedbackSummary}
                    </span>
                  </div>
                  <div className="text-xs font-mono-tabular font-semibold text-emerald-400">
                    Correct Key: {formatCorrectKey(currentQuestion)}
                  </div>
                </div>

                {/* Layer 1: Core Rule / Formula */}
                <div className="p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" style={{ color: accentHex }} />
                    Core Rule / Formula
                  </div>
                  <p className="text-xs sm:text-[13px] font-medium text-[var(--text-primary)] leading-relaxed">
                    {currentQuestion.formulaOrRule}
                  </p>
                </div>

                {/* Layer 2: Step-by-Step Proof */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] mb-1">
                    Step-by-Step Solution
                  </div>
                  <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>

                {/* Layers 3, 4 & 5: Concept Gap Cleared + Learn Something New + JEE Exam Trap */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl border border-emerald-500/25 bg-emerald-500/8">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400 mb-1 flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5" />
                      Concept Gap Cleared
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {currentQuestion.conceptGapCleared}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-[#7C5CFF]/30 bg-[#7C5CFF]/8">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A78BFA] mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Something New · Topper&apos;s Edge
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {currentQuestion.learnSomethingNew}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/8">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400 mb-1 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    JEE Exam Trap to Avoid
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {currentQuestion.jeeTrap}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT 4 COLS: INTERACTIVE CHAPTER-AWARE QUESTION PALETTE */}
          <div className="lg:col-span-4 ios-card p-5 bg-[var(--bg-surface)] space-y-4 lg:sticky lg:top-6">
            {/* Score / Timer Header */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Question Palette
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono-tabular">
                  {report.attempted}/{activeDeck.length} answered
                  {sessionMode === 'practice' && ` · ${report.totalMarks}/${report.maxMarks} pts`}
                </div>
              </div>
              {sessionMode === 'exam' && (
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono-tabular text-sm font-bold ${
                      secondsLeft < 300 ? 'text-rose-400' : 'text-amber-400'
                    }`}
                  >
                    {formatClock(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerPaused((p) => !p)}
                    aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
                    className="p-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {timerPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  </button>
                </div>
              )}
            </div>

            {/* Chapter-Grouped Question Tiles */}
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {paletteGroups.map((grp) => (
                <div key={grp.chapterId} className="space-y-1.5">
                  {paletteGroups.length > 1 && (
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span className="font-semibold truncate">{grp.shortTitle}</span>
                      <span className="font-mono-tabular shrink-0">{grp.classLevel}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-6 gap-1.5">
                    {grp.items.map(({ q, deckIdx }) => {
                      const isActive = deckIdx === currentIndex;
                      const attempted = isChapterAnswerAttempted(q, answers[q.id]);
                      const isFlagged = !!flaggedIds[q.id];
                      const isChecked = sessionMode === 'practice' && !!checkedIds[q.id];
                      const evalRes = isChecked ? evaluateChapterAnswer(q, answers[q.id]) : null;

                      let tileStyle =
                        'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]';
                      if (evalRes) {
                        if (evalRes.verdict === 'correct') {
                          tileStyle = 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300';
                        } else if (evalRes.verdict === 'partial') {
                          tileStyle = 'border-amber-500/60 bg-amber-500/20 text-amber-300';
                        } else if (evalRes.verdict === 'wrong') {
                          tileStyle = 'border-rose-500/60 bg-rose-500/20 text-rose-300';
                        }
                      } else if (isFlagged) {
                        tileStyle = 'border-[#7C5CFF]/60 bg-[#7C5CFF]/20 text-[#C4B5FD]';
                      } else if (attempted) {
                        tileStyle = 'border-sky-500/50 bg-sky-500/15 text-sky-300';
                      }

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIndex(deckIdx)}
                          title={`Q${deckIdx + 1}: ${q.subtopic} (${q.level})`}
                          className={`h-8 rounded-lg border text-xs font-mono-tabular font-semibold transition cursor-pointer ${tileStyle} ${
                            isActive ? 'ring-2 ring-[var(--text-primary)] ring-offset-1 ring-offset-[var(--bg-surface)]' : ''
                          }`}
                        >
                          {deckIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Compact Legend */}
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-500/60" />
                Correct
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/40 border border-rose-500/60" />
                Wrong
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/35 border border-sky-500/60" />
                Saved
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#7C5CFF]/35 border border-[#7C5CFF]/60" />
                Flagged
              </div>
            </div>

            {/* Submit & Reset Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleSubmitPaper}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${accentBtnClass}`}
              >
                {sessionMode === 'exam' ? 'Submit Timed Paper' : 'View Diagnostic Scorecard'}
              </button>
              <button
                type="button"
                onClick={() => resetSession(sessionMode)}
                className="w-full py-2 rounded-xl text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Current Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
