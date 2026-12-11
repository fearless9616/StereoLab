import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Square,
  CheckSquare,
  XCircle,
} from 'lucide-react';
import {
  computeExamReport,
  evaluateJeeAdvAnswer,
  getMarkingSchemeLabel,
  isAnswerAttempted,
  type JeeAdvInorganicQuestion,
  type JeeAdvQuestionType,
  type JeeAdvTopicDomain,
  type UserQuizAnswer,
} from '../chemistry/jeeAdvQuizEngine';
import { JEE_ADV_INORGANIC_QUESTIONS } from '../data/jeeAdvInorganicQuiz';

type QuizMode = 'practice' | 'exam';
type DomainFilter = 'All' | JeeAdvTopicDomain;
type FormatFilter = 'all' | JeeAdvQuestionType | 'bookmarked';

interface SavedQuizMeta {
  bestScorePct: number;
  sessionsCompleted: number;
  bookmarkedIds: string[];
}

const QUIZ_STORAGE_KEY = 'stereolab_jee_adv_inorg_quiz_v1';

function readSavedQuizMeta(): SavedQuizMeta {
  try {
    const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bestScorePct: typeof parsed.bestScorePct === 'number' ? parsed.bestScorePct : 0,
        sessionsCompleted:
          typeof parsed.sessionsCompleted === 'number' ? parsed.sessionsCompleted : 0,
        bookmarkedIds: Array.isArray(parsed.bookmarkedIds)
          ? parsed.bookmarkedIds.filter((x: unknown) => typeof x === 'string')
          : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { bestScorePct: 0, sessionsCompleted: 0, bookmarkedIds: [] };
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatAnswerText(
  q: JeeAdvInorganicQuestion,
  ans?: UserQuizAnswer,
): string {
  if (!isAnswerAttempted(q, ans)) return 'Unattempted';
  if (q.type === 'numerical') return `${ans?.numericalInput?.trim() ?? ''}${q.numericalUnit ? ` ${q.numericalUnit}` : ''}`;
  return (ans?.selectedIndices ?? [])
    .slice()
    .sort((a, b) => a - b)
    .map((i) => String.fromCharCode(65 + i))
    .join(', ');
}

function formatCorrectText(q: JeeAdvInorganicQuestion): string {
  if (q.type === 'numerical') {
    const tol = q.numericalTolerance ?? 0;
    const base = `${q.numericalAnswer}${q.numericalUnit ? ` ${q.numericalUnit}` : ''}`;
    return tol > 0 ? `${base} (±${tol})` : base;
  }
  return (q.correctIndices ?? [])
    .slice()
    .sort((a, b) => a - b)
    .map((i) => String.fromCharCode(65 + i))
    .join(', ');
}

export const JeeAdvInorganicQuiz: React.FC = () => {
  const [savedMeta, setSavedMeta] = useState<SavedQuizMeta>(() => readSavedQuizMeta());
  const [mode, setMode] = useState<QuizMode>('practice');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [mistakesOnlyIds, setMistakesOnlyIds] = useState<string[] | null>(null);

  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, UserQuizAnswer>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [reviewMarkedIds, setReviewMarkedIds] = useState<Record<string, boolean>>({});
  const [showScorecard, setShowScorecard] = useState<boolean>(false);

  // Exam timer state (2 minutes per question in active set)
  const [secondsLeft, setSecondsLeft] = useState<number>(24 * 120);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(savedMeta));
    } catch {
      // ignore
    }
  }, [savedMeta]);

  const activeQuestions = useMemo(() => {
    const bookmarkSet = new Set(savedMeta.bookmarkedIds);
    return JEE_ADV_INORGANIC_QUESTIONS.filter((q) => {
      if (mistakesOnlyIds && !mistakesOnlyIds.includes(q.id)) return false;
      if (domainFilter !== 'All' && q.domain !== domainFilter) return false;
      if (formatFilter === 'bookmarked') return bookmarkSet.has(q.id);
      if (formatFilter !== 'all' && q.type !== formatFilter) return false;
      return true;
    });
  }, [domainFilter, formatFilter, mistakesOnlyIds, savedMeta.bookmarkedIds]);

  const safeIdx = Math.min(currentIdx, Math.max(0, activeQuestions.length - 1));
  const currentQuestion = activeQuestions[safeIdx];

  // Countdown tick in Timed Exam Mode
  useEffect(() => {
    if (mode !== 'exam' || showScorecard || timerPaused || activeQuestions.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setShowScorecard(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, showScorecard, timerPaused, activeQuestions.length]);

  const liveReport = useMemo(
    () => computeExamReport(activeQuestions, answers),
    [activeQuestions, answers],
  );

  // Checked-only live score in Practice Mode so unchecked draft selections don't spoil marks
  const practiceCheckedReport = useMemo(() => {
    const checkedAnswers: Record<string, UserQuizAnswer> = {};
    for (const q of activeQuestions) {
      if (checkedIds[q.id] && answers[q.id]) {
        checkedAnswers[q.id] = answers[q.id];
      }
    }
    return computeExamReport(activeQuestions, checkedAnswers);
  }, [activeQuestions, answers, checkedIds]);

  const resetSession = (nextMode: QuizMode = mode, nextCount?: number) => {
    setAnswers({});
    setCheckedIds({});
    setReviewMarkedIds({});
    setCurrentIdx(0);
    setShowScorecard(false);
    setTimerPaused(false);
    const count = nextCount ?? Math.max(1, activeQuestions.length);
    setSecondsLeft(count * 120);
    setMode(nextMode);
  };

  const handleSwitchMode = (nextMode: QuizMode) => {
    if (nextMode === mode) return;
    setMistakesOnlyIds(null);
    resetSession(nextMode, activeQuestions.length || 24);
  };

  const handleDomainChange = (nextDomain: DomainFilter) => {
    setDomainFilter(nextDomain);
    setMistakesOnlyIds(null);
    setCurrentIdx(0);
    setShowScorecard(false);
    const nextCount = nextDomain === 'All' ? 24 : 12;
    setSecondsLeft(nextCount * 120);
  };

  const handleFormatChange = (nextFormat: FormatFilter) => {
    setFormatFilter(nextFormat);
    setMistakesOnlyIds(null);
    setCurrentIdx(0);
    setShowScorecard(false);
  };

  const toggleBookmark = (qId: string) => {
    setSavedMeta((prev) => {
      const exists = prev.bookmarkedIds.includes(qId);
      return {
        ...prev,
        bookmarkedIds: exists
          ? prev.bookmarkedIds.filter((id) => id !== qId)
          : [...prev.bookmarkedIds, qId],
      };
    });
  };

  const toggleReviewMark = (qId: string) => {
    setReviewMarkedIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleOptionClick = (q: JeeAdvInorganicQuestion, optIdx: number) => {
    if (mode === 'practice' && checkedIds[q.id]) return;

    setAnswers((prev) => {
      const existing = prev[q.id]?.selectedIndices ?? [];
      if (q.type === 'single') {
        return { ...prev, [q.id]: { selectedIndices: [optIdx] } };
      }
      // Multiple correct toggle
      const has = existing.includes(optIdx);
      const next = has
        ? existing.filter((i) => i !== optIdx)
        : [...existing, optIdx].sort((a, b) => a - b);
      return { ...prev, [q.id]: { selectedIndices: next } };
    });
  };

  const handleNumericalChange = (q: JeeAdvInorganicQuestion, value: string) => {
    if (mode === 'practice' && checkedIds[q.id]) return;
    // Allow digits, optional leading minus, optional single decimal point
    if (value !== '' && !/^-?\d*\.?\d*$/.test(value)) return;
    setAnswers((prev) => ({ ...prev, [q.id]: { numericalInput: value } }));
  };

  const handleClearCurrent = () => {
    if (!currentQuestion) return;
    if (mode === 'practice' && checkedIds[currentQuestion.id]) return;
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[currentQuestion.id];
      return copy;
    });
  };

  const handleCheckPracticeAnswer = () => {
    if (!currentQuestion) return;
    if (!isAnswerAttempted(currentQuestion, answers[currentQuestion.id])) return;
    setCheckedIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleSubmitTest = () => {
    const report = mode === 'exam' ? liveReport : practiceCheckedReport;
    setSavedMeta((prev) => ({
      ...prev,
      bestScorePct: Math.max(prev.bestScorePct, report.percentage),
      sessionsCompleted: prev.sessionsCompleted + 1,
    }));
    setShowScorecard(true);
  };

  const handlePracticeMistakes = () => {
    const report = mode === 'exam' ? liveReport : practiceCheckedReport;
    const missedIds = activeQuestions
      .filter((q) => {
        const v = report.perQuestion[q.id]?.verdict;
        return v === 'wrong' || v === 'partial' || v === 'unattempted';
      })
      .map((q) => q.id);
    if (missedIds.length === 0) return;
    setMistakesOnlyIds(missedIds);
    setMode('practice');
    setAnswers({});
    setCheckedIds({});
    setReviewMarkedIds({});
    setCurrentIdx(0);
    setShowScorecard(false);
  };

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const currentAttempted = currentQuestion
    ? isAnswerAttempted(currentQuestion, currentAnswer)
    : false;
  const isCurrentEvaluated =
    Boolean(currentQuestion) && mode === 'practice' && Boolean(checkedIds[currentQuestion.id]);
  const currentEvaluation =
    currentQuestion && isCurrentEvaluated
      ? evaluateJeeAdvAnswer(currentQuestion, currentAnswer)
      : null;

  const displayedReport = mode === 'exam' ? liveReport : practiceCheckedReport;

  return (
    <div className="space-y-5">
      {/* Top Quiz Mode & Syllabus Filter Bar */}
      <section className="ios-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="font-mono-tabular text-[11px] font-semibold text-[#6D4AFF] dark:text-[#38BDF8]">
              IIT-JEE Advanced CBT Simulator · Periodic Trends (12) & Coordination Compounds (12)
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-0.5">
              JEE Advanced Inorganic Practice & Timed Test Studio
            </h2>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] self-start">
            <button
              type="button"
              onClick={() => handleSwitchMode('practice')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'practice'
                  ? 'bg-[#7C5CFF] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Practice Mode
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('exam')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                mode === 'exam'
                  ? 'bg-[#7C5CFF] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Timed Exam Mode</span>
            </button>
          </div>
        </div>

        {/* Domain & Format Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-hairline)]/60">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'All', label: 'All Topics (24)' },
                { id: 'Periodic Trends', label: 'Periodic Trends (12)' },
                { id: 'Coordination Compounds', label: 'Coordination Compounds (12)' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => handleDomainChange(d.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border whitespace-nowrap ${
                  domainFilter === d.id && !mistakesOnlyIds
                    ? 'bg-[#38BDF8] text-[#070B14] border-[#38BDF8]'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Formats' },
                { id: 'single', label: 'Single (+3/−1)' },
                { id: 'multiple', label: 'Multi (+4/+1/−2)' },
                { id: 'numerical', label: 'Numerical (+4/0)' },
                {
                  id: 'bookmarked',
                  label: `Bookmarked (${savedMeta.bookmarkedIds.length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFormatChange(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors border whitespace-nowrap ${
                  formatFilter === f.id
                    ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-[#6D4AFF] dark:text-[#A78BFA]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {mistakesOnlyIds && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2 text-xs">
            <span className="font-semibold text-amber-700 dark:text-[#FBBF24]">
              Mistakes Revision Mode — drilling {activeQuestions.length} missed or unattempted questions
            </span>
            <button
              type="button"
              onClick={() => {
                setMistakesOnlyIds(null);
                setCurrentIdx(0);
              }}
              className="font-semibold text-[var(--text-primary)] underline"
            >
              Show All Questions
            </button>
          </div>
        )}
      </section>

      {/* Empty State (e.g., Bookmarked filter with 0 bookmarks) */}
      {activeQuestions.length === 0 ? (
        <section className="ios-card p-8 text-center space-y-3">
          <p className="font-display text-base font-bold text-[var(--text-primary)]">
            No questions match the current filter
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {formatFilter === 'bookmarked'
              ? 'Bookmark tricky questions while practicing to build your personal revision deck.'
              : 'Try switching back to All Formats or All Topics.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setDomainFilter('All');
              setFormatFilter('all');
              setMistakesOnlyIds(null);
              setCurrentIdx(0);
            }}
            className="px-4 py-2 rounded-full bg-[#7C5CFF] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </section>
      ) : showScorecard ? (
        /* =================================================================
           DIAGNOSTIC SCORECARD & FULL SOLUTION REVIEW
           ================================================================= */
        <section className="space-y-5">
          <div className="ios-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
              <div>
                <p className="font-mono-tabular text-xs font-semibold text-[#6D4AFF] dark:text-[#38BDF8]">
                  JEE Advanced Diagnostic Scorecard · {mode === 'exam' ? 'Timed Exam' : 'Practice Session'}
                </p>
                <h3 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                  {displayedReport.totalMarks} / {displayedReport.maxMarks} Marks ({displayedReport.percentage}%)
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Attempted {displayedReport.attempted}/{displayedReport.totalQuestions} · Full Credit {displayedReport.correct} · Partial Credit {displayedReport.partial} · Wrong {displayedReport.wrong} · Accuracy {displayedReport.accuracyPct}%
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {displayedReport.wrong + displayedReport.partial + displayedReport.unattempted > 0 && (
                  <button
                    type="button"
                    onClick={handlePracticeMistakes}
                    className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-[#070B14] text-xs font-semibold transition-colors"
                  >
                    Practice Mistakes Only
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowScorecard(false)}
                  className="px-4 py-2 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)]"
                >
                  Back to Questions
                </button>
                <button
                  type="button"
                  onClick={() => resetSession(mode)}
                  className="px-4 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold transition-colors"
                >
                  Retake Session
                </button>
              </div>
            </div>

            {/* Domain Breakdown: Periodic Trends vs Coordination Compounds */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedReport.domainBreakdown.map((d) => {
                const pct = d.maxMarks > 0 ? Math.max(0, Math.round((d.marks / d.maxMarks) * 100)) : 0;
                return (
                  <div
                    key={d.domain}
                    className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-4 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {d.domain}
                      </h4>
                      <span className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8]">
                        {d.marks} / {d.maxMarks} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/15 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#38BDF8]"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                      Attempted {d.attempted}/{d.totalQuestions} · Full {d.correct} · Partial {d.partial} · Wrong {d.wrong} · Accuracy {d.accuracyPct}%
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Weak Subtopics Callout */}
            {displayedReport.weakSubtopics.length > 0 && (
              <div className="rounded-2xl bg-rose-500/8 border border-rose-500/25 p-4 text-xs leading-relaxed">
                <p className="font-semibold text-rose-600 dark:text-[#FB7185] mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Priority Revision Subtopics</span>
                </p>
                <p className="text-[var(--text-primary)]">
                  {displayedReport.weakSubtopics.join('  ·  ')}
                </p>
              </div>
            )}
          </div>

          {/* Question-by-Question Solution Review */}
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Detailed Question-by-Question Review ({activeQuestions.length})
            </h3>
            {activeQuestions.map((q, idx) => {
              const ev = displayedReport.perQuestion[q.id];
              const verdictColor =
                ev.verdict === 'correct'
                  ? 'text-emerald-600 dark:text-[#34D399]'
                  : ev.verdict === 'partial'
                    ? 'text-amber-600 dark:text-[#FBBF24]'
                    : ev.verdict === 'wrong'
                      ? 'text-rose-600 dark:text-[#FB7185]'
                      : 'text-[var(--text-muted)]';
              return (
                <article key={q.id} className="ios-card p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className="text-[var(--text-muted)]">
                      Q{idx + 1} · {q.domain} · {q.subtopic} · {getMarkingSchemeLabel(q.type)}
                    </span>
                    <span className={`font-bold ${verdictColor}`}>
                      {ev.marks > 0 ? `+${ev.marks}` : ev.marks} / {ev.maxMarks} · {ev.feedbackSummary}
                    </span>
                  </div>
                  <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {q.prompt}
                  </p>
                  <div className="flex flex-wrap gap-4 font-mono-tabular text-xs">
                    <span className="text-[var(--text-secondary)]">
                      Your Answer:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {formatAnswerText(q, answers[q.id])}
                      </strong>
                    </span>
                    <span className="text-emerald-600 dark:text-[#34D399]">
                      Correct Answer: <strong>{formatCorrectText(q)}</strong>
                    </span>
                  </div>
                  <p className="font-mono-tabular text-[11.5px] text-sky-600 dark:text-[#38BDF8] bg-[var(--bg-surface-muted)] rounded-xl px-3 py-1.5 border border-[var(--border-hairline)]">
                    {q.formulaOrRule}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        /* =================================================================
           ACTIVE QUESTION STAGE (8 cols) + CBT PALETTE SIDEBAR (4 cols)
           ================================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Main Question Stage */}
          <section className="lg:col-span-8 ios-card p-5 sm:p-6 space-y-5">
            {/* Quiet Unboxed Question Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[var(--border-hairline)]">
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs font-semibold text-[#6D4AFF] dark:text-[#38BDF8]">
                  Question {safeIdx + 1} of {activeQuestions.length} · {currentQuestion.domain} · {currentQuestion.subtopic}
                </p>
                <p className="text-xs text-[var(--text-secondary)] font-mono-tabular">
                  {getMarkingSchemeLabel(currentQuestion.type)} · {currentQuestion.yearTag}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleReviewMark(currentQuestion.id)}
                  aria-pressed={Boolean(reviewMarkedIds[currentQuestion.id])}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                    reviewMarkedIds[currentQuestion.id]
                      ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-[#6D4AFF] dark:text-[#A78BFA]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{reviewMarkedIds[currentQuestion.id] ? 'Marked' : 'Review'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(currentQuestion.id)}
                  aria-label={
                    savedMeta.bookmarkedIds.includes(currentQuestion.id)
                      ? 'Remove bookmark'
                      : 'Bookmark question'
                  }
                  aria-pressed={savedMeta.bookmarkedIds.includes(currentQuestion.id)}
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                    savedMeta.bookmarkedIds.includes(currentQuestion.id)
                      ? 'bg-amber-500/15 border-amber-500 text-amber-500 dark:text-[#FBBF24]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Prompt */}
            <p className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-relaxed">
              {currentQuestion.prompt}
            </p>

            {/* Interactive Input Area by Question Format */}
            {currentQuestion.type === 'numerical' ? (
              <div className="space-y-2.5">
                <label
                  htmlFor="jee-adv-numerical-input"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Enter Numerical Value{' '}
                  {currentQuestion.numericalUnit ? `(${currentQuestion.numericalUnit})` : ''}
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    id="jee-adv-numerical-input"
                    type="text"
                    inputMode="decimal"
                    value={currentAnswer?.numericalInput ?? ''}
                    disabled={isCurrentEvaluated}
                    onChange={(e) =>
                      handleNumericalChange(currentQuestion, e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && mode === 'practice' && currentAttempted && !isCurrentEvaluated) {
                        handleCheckPracticeAnswer();
                      }
                    }}
                    placeholder="e.g., 4.35 or 3"
                    className="w-56 h-11 px-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-base font-bold text-[var(--text-primary)] focus:outline-none focus:border-[#7C5CFF] disabled:opacity-70"
                  />
                  {currentQuestion.numericalUnit && (
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--text-muted)]">
                      {currentQuestion.numericalUnit}
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-[var(--text-muted)]">
                  Marking: +4 for exact match · 0 for wrong or unattempted (no negative marking).
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {currentQuestion.type === 'multiple' && (
                  <p className="text-xs font-medium text-amber-600 dark:text-[#FBBF24]">
                    One or More Than One Correct — select all true statements (+4 all correct · +1 each correct subset · −2 if any wrong option chosen).
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2.5">
                  {(currentQuestion.options ?? []).map((opt, optIdx) => {
                    const selected = (currentAnswer?.selectedIndices ?? []).includes(optIdx);
                    const isCorrectOpt = (currentQuestion.correctIndices ?? []).includes(optIdx);

                    let btnClass = selected
                      ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]/60';

                    if (isCurrentEvaluated) {
                      if (isCorrectOpt && selected) {
                        btnClass =
                          'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-[#34D399]';
                      } else if (isCorrectOpt && !selected) {
                        btnClass =
                          'bg-emerald-500/8 border-emerald-500/60 border-dashed text-[var(--text-primary)]';
                      } else if (!isCorrectOpt && selected) {
                        btnClass =
                          'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-[#FB7185]';
                      } else {
                        btnClass =
                          'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)] opacity-60';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isCurrentEvaluated}
                        onClick={() => handleOptionClick(currentQuestion, optIdx)}
                        aria-pressed={selected}
                        className={`w-full text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm font-medium transition-all flex items-start gap-3 ${btnClass}`}
                      >
                        <span className="mt-0.5 shrink-0 flex items-center gap-1.5 font-mono-tabular font-bold">
                          {currentQuestion.type === 'multiple' ? (
                            selected ? (
                              <CheckSquare className="w-4 h-4 text-[#7C5CFF] dark:text-[#A78BFA]" />
                            ) : (
                              <Square className="w-4 h-4 text-[var(--text-muted)]" />
                            )
                          ) : (
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                                selected
                                  ? 'bg-[#7C5CFF] text-white'
                                  : 'bg-black/10 dark:bg-white/10 text-[var(--text-secondary)]'
                              }`}
                            >
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                          )}
                          {currentQuestion.type === 'multiple' && (
                            <span>{String.fromCharCode(65 + optIdx)}.</span>
                          )}
                        </span>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                        {isCurrentEvaluated && isCorrectOpt && (
                          <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-hairline)]/60">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={safeIdx === 0}
                  className="px-3.5 py-2 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
                >
                  ← Previous
                </button>
                {!isCurrentEvaluated && currentAttempted && (
                  <button
                    type="button"
                    onClick={handleClearCurrent}
                    className="px-3.5 py-2 rounded-full text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Clear Response
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {mode === 'practice' && !isCurrentEvaluated && (
                  <button
                    type="button"
                    onClick={handleCheckPracticeAnswer}
                    disabled={!currentAttempted}
                    className="px-5 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold transition-colors disabled:opacity-40"
                  >
                    Check Answer
                  </button>
                )}
                {safeIdx < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1))}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                      mode === 'exam' || isCurrentEvaluated
                        ? 'bg-[#7C5CFF] hover:bg-[#6B48FF] text-white'
                        : 'bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-primary)]'
                    }`}
                  >
                    {mode === 'exam' ? 'Save & Next →' : 'Next →'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitTest}
                    className="px-5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-[#070B14] text-xs font-bold transition-colors"
                  >
                    {mode === 'exam' ? 'Submit Exam & Grade' : 'View Diagnostics'}
                  </button>
                )}
              </div>
            </div>

            {/* Practice Mode Structured Solution & JEE Trap Panel */}
            {currentEvaluation && (
              <div className="space-y-3 pt-2">
                <div
                  className={`rounded-2xl p-4 border space-y-2 ${
                    currentEvaluation.verdict === 'correct'
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : currentEvaluation.verdict === 'partial'
                        ? 'bg-amber-500/10 border-amber-500/35'
                        : 'bg-rose-500/10 border-rose-500/35'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      {currentEvaluation.verdict === 'correct' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : currentEvaluation.verdict === 'partial' ? (
                        <Award className="w-4 h-4 text-amber-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500" />
                      )}
                      <span>{currentEvaluation.feedbackSummary}</span>
                    </p>
                    <span className="font-mono-tabular text-xs font-bold text-[var(--text-primary)]">
                      Correct Key: {formatCorrectText(currentQuestion)}
                    </span>
                  </div>

                  <p className="font-mono-tabular text-xs font-semibold text-sky-600 dark:text-[#38BDF8] bg-[var(--bg-surface)] rounded-xl px-3 py-2 border border-[var(--border-hairline)]">
                    {currentQuestion.formulaOrRule}
                  </p>

                  <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                    {currentQuestion.explanation}
                  </p>

                  <p className="text-xs text-rose-600 dark:text-[#FB7185] leading-relaxed pt-1 border-t border-[var(--border-hairline)]/50">
                    <strong>JEE Advanced Trap:</strong> {currentQuestion.jeeTrap}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Right CBT Sidebar: Timer / Live Score + Interactive Question Palette */}
          <aside className="lg:col-span-4 space-y-4">
            {/* Timer / Score Telemetry Card */}
            <div className="ios-card p-4 space-y-3">
              {mode === 'exam' ? (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                      Exam Countdown
                    </p>
                    <p
                      className={`font-mono-tabular text-2xl font-bold ${
                        secondsLeft < 180
                          ? 'text-rose-500 dark:text-[#FB7185]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {formatClock(secondsLeft)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTimerPaused((p) => !p)}
                    aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
                    className="px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
                  >
                    {timerPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{timerPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                      Live JEE Adv Score
                    </p>
                    <p className="font-mono-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
                      {practiceCheckedReport.totalMarks} / {practiceCheckedReport.maxMarks}{' '}
                      <span className="text-xs font-semibold text-sky-600 dark:text-[#38BDF8]">
                        ({practiceCheckedReport.accuracyPct}% acc)
                      </span>
                    </p>
                    <p className="font-mono-tabular text-[11px] text-[var(--text-muted)] mt-0.5">
                      Full {practiceCheckedReport.correct} · Partial {practiceCheckedReport.partial} · Wrong {practiceCheckedReport.wrong} · Best {savedMeta.bestScorePct}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetSession(mode)}
                    aria-label="Reset quiz session"
                    className="w-8 h-8 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmitTest}
                className="w-full py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>
                  {mode === 'exam' ? 'Submit Test & View Scorecard' : 'View Diagnostic Scorecard'}
                </span>
              </button>
            </div>

            {/* Question Palette */}
            <div className="ios-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Question Palette
                </h3>
                <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                  {Object.keys(answers).filter((id) =>
                    activeQuestions.some((q) => q.id === id && isAnswerAttempted(q, answers[id])),
                  ).length}
                  /{activeQuestions.length} answered
                </span>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {activeQuestions.map((q, idx) => {
                  const isCurrent = idx === safeIdx;
                  const attempted = isAnswerAttempted(q, answers[q.id]);
                  const marked = Boolean(reviewMarkedIds[q.id]);
                  const evaluated = mode === 'practice' && Boolean(checkedIds[q.id]);
                  const verdict = evaluated
                    ? evaluateJeeAdvAnswer(q, answers[q.id]).verdict
                    : null;

                  let tileStyle =
                    'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)]';
                  if (verdict === 'correct') {
                    tileStyle =
                      'bg-emerald-500/20 border-emerald-500/70 text-emerald-700 dark:text-[#34D399]';
                  } else if (verdict === 'partial') {
                    tileStyle =
                      'bg-amber-500/20 border-amber-500/70 text-amber-700 dark:text-[#FBBF24]';
                  } else if (verdict === 'wrong') {
                    tileStyle =
                      'bg-rose-500/20 border-rose-500/70 text-rose-700 dark:text-[#FB7185]';
                  } else if (attempted) {
                    tileStyle =
                      'bg-sky-500/20 border-sky-500/70 text-sky-700 dark:text-[#38BDF8]';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      aria-label={`Jump to question ${idx + 1}: ${q.subtopic}`}
                      className={`relative h-9 rounded-xl border font-mono-tabular text-xs font-bold transition-all ${tileStyle} ${
                        isCurrent ? 'ring-2 ring-[#7C5CFF] scale-105' : ''
                      }`}
                    >
                      {idx + 1}
                      {marked && (
                        <span
                          title="Marked for Review"
                          className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#7C5CFF] border border-[var(--bg-surface)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-hairline)]/60">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/60" />Full
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500/60" />Partial
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-500/60" />Wrong
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-500/60" />Saved
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#7C5CFF]" />Review
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
