import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Lightbulb,
  Loader2,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { JeeSyllabusChapter, JeeSyllabusTopic, Molecule3D } from '../types/chemistry';
import { JEE_SYLLABUS_CHAPTERS } from '../data/jeeSyllabus';
import { ALL_PRESET_MAP } from '../chemistry/presets';
import { postJsonApi } from '../services/api';
import { JeeChapterQuizStudio } from './JeeChapterQuizStudio';
import { JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS } from '../data/jeeOrganicBank';

export type OrganicWorkspaceView = 'syllabus' | 'quiz';

interface SyllabusWorkspaceProps {
  masteredTopicIds: string[];
  onToggleMastered: (topicId: string) => void;
  onOpenInLab: (molecule: Molecule3D) => void;
  initialView?: OrganicWorkspaceView | null;
  onConsumeInitialView?: () => void;
}

const ORG_SYLLABUS_TO_QUIZ_CHAPTER: Record<string, string> = {
  'ch-01-goc': 'org-goc',
  'ch-02-hybridization-planes': 'org-iupac',
  'ch-03-isomerism-stereo': 'org-optical',
  'ch-04-alkanes': 'org-hydrocarbons',
  'ch-05-alkenes': 'org-hydrocarbons',
  'ch-06-alkynes': 'org-hydrocarbons',
  'ch-07-aromatics': 'org-hydrocarbons',
  'ch-08-haloalkanes': 'org-haloalkanes',
  'ch-09-alcohols-phenols-ethers': 'org-alcohols',
  'ch-10-aldehydes-ketones': 'org-carbonyls',
  'ch-11-carboxylic-acids': 'org-carbonyls',
  'ch-12-amines': 'org-amines',
  'ch-13-biomolecules-polymers': 'org-biomolecules',
  'ch-14-poc': 'org-purification',
};

const ACCENT_CARD_BG: Record<JeeSyllabusChapter['accentTone'], string> = {
  indigo: 'bg-[#7C5CFF]/10 dark:bg-[#7C5CFF]/15 border-[#7C5CFF]/30',
  sky: 'bg-sky-500/10 dark:bg-sky-400/12 border-sky-500/30',
  amber: 'bg-amber-500/10 dark:bg-amber-400/12 border-amber-500/30',
  emerald: 'bg-emerald-500/10 dark:bg-emerald-400/12 border-emerald-500/30',
  rose: 'bg-rose-500/10 dark:bg-rose-400/12 border-rose-500/30',
  teal: 'bg-teal-500/10 dark:bg-teal-400/12 border-teal-500/30',
};

const ACCENT_TEXT: Record<JeeSyllabusChapter['accentTone'], string> = {
  indigo: 'text-[#6D4AFF] dark:text-[#A78BFA]',
  sky: 'text-sky-600 dark:text-[#38BDF8]',
  amber: 'text-amber-600 dark:text-[#FBBF24]',
  emerald: 'text-emerald-600 dark:text-[#34D399]',
  rose: 'text-rose-600 dark:text-[#FB7185]',
  teal: 'text-teal-600 dark:text-[#2DD4BF]',
};

export const SyllabusWorkspace: React.FC<SyllabusWorkspaceProps> = ({
  masteredTopicIds,
  onToggleMastered,
  onOpenInLab,
  initialView,
  onConsumeInitialView,
}) => {
  const [viewMode, setViewMode] = useState<OrganicWorkspaceView>(initialView ?? 'syllabus');
  const [requestedQuizChapterId, setRequestedQuizChapterId] = useState<string | null>(null);
  const [classFilter, setClassFilter] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChapterId, setSelectedChapterId] = useState(JEE_SYLLABUS_CHAPTERS[0].id);
  const [selectedTopicId, setSelectedTopicId] = useState(
    JEE_SYLLABUS_CHAPTERS[0].topics[0].id,
  );

  useEffect(() => {
    if (initialView) {
      setViewMode(initialView);
      onConsumeInitialView?.();
    }
  }, [initialView, onConsumeInitialView]);

  // AI Mechanism Deep-Dive state
  const [aiDeepDive, setAiDeepDive] = useState<Record<string, string>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const masteredSet = useMemo(() => new Set(masteredTopicIds), [masteredTopicIds]);

  const totalTopics = useMemo(
    () => JEE_SYLLABUS_CHAPTERS.reduce((acc, ch) => acc + ch.topics.length, 0),
    [],
  );

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return JEE_SYLLABUS_CHAPTERS.filter((ch) => {
      if (classFilter !== 'All' && ch.classLevel !== classFilter) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.topics.some(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.keyEquation.toLowerCase().includes(q) ||
            t.whyItHappens.toLowerCase().includes(q) ||
            t.jeeTrap.toLowerCase().includes(q),
        )
      );
    });
  }, [classFilter, searchQuery]);

  const activeChapter = useMemo(
    () =>
      filteredChapters.find((c) => c.id === selectedChapterId) ??
      filteredChapters[0] ??
      JEE_SYLLABUS_CHAPTERS[0],
    [filteredChapters, selectedChapterId],
  );

  const activeTopic: JeeSyllabusTopic = useMemo(
    () =>
      activeChapter.topics.find((t) => t.id === selectedTopicId) ??
      activeChapter.topics[0],
    [activeChapter, selectedTopicId],
  );

  const handleSelectChapter = (ch: JeeSyllabusChapter) => {
    setSelectedChapterId(ch.id);
    setSelectedTopicId(ch.topics[0].id);
  };

  const handleAskAiWhy = async (topic: JeeSyllabusTopic) => {
    setAiLoadingId(topic.id);
    try {
      const data = await postJsonApi<{ answer: string }>(
        '/api/gemini/tutor',
        {
          question: `Explain the deep orbital, electronic, and stereochemical WHY behind "${topic.title}" (${topic.keyEquation}) with one classic JEE Advanced multi-concept problem trick.`,
          moleculeContext: {
            chapter: activeChapter.title,
            topic: topic.title,
            equation: topic.keyEquation,
          },
        },
        'AI mechanism breakdown',
      );
      setAiDeepDive((prev) => ({ ...prev, [topic.id]: data.answer }));
    } catch (err) {
      setAiDeepDive((prev) => ({
        ...prev,
        [topic.id]:
          err instanceof Error ? err.message : 'Unable to reach AI Mechanism Tutor.',
      }));
    } finally {
      setAiLoadingId(null);
    }
  };

  const overallPct =
    totalTopics > 0 ? Math.round((masteredSet.size / totalTopics) * 100) : 0;

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Header Bar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            JEE Advanced Organic Syllabus & Mechanisms
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            All 14 Class 11 & 12 chapters · Step-by-step mechanisms, orbital reasons, JEE traps & 3D lab links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 max-w-full">
          {/* Primary View Switch: Syllabus & Mechanisms vs Chapterwise JEE Quiz */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setViewMode('syllabus')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'syllabus'
                  ? 'bg-[#7C5CFF] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Syllabus (14)</span>
              <span className="hidden sm:inline">Syllabus & Mechanisms (14)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('quiz')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'quiz'
                  ? 'bg-[#7C5CFF] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">JEE Quiz ({JEE_ORGANIC_QUIZ_CHAPTERS.length} Ch)</span>
              <span className="hidden sm:inline">Chapterwise JEE Quiz ({JEE_ORGANIC_QUIZ_CHAPTERS.length} Ch)</span>
            </button>
          </div>

          {viewMode === 'syllabus' && (
            <>
              {/* Mastery Meter */}
              <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Mastery</span>
                <div className="w-20 h-1.5 rounded-full bg-[var(--border-hairline)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#7C5CFF] transition-all duration-300"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
                <span className="font-mono-tabular text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                  {masteredSet.size}/{totalTopics}
                </span>
              </div>

              {/* Class Filter Segmented Pill */}
              <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                {(['All', 'Class 11', 'Class 12'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setClassFilter(lvl)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                      classFilter === lvl
                        ? 'bg-[#7C5CFF] text-white font-semibold shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Organic Chapterwise & Selected-Chapters JEE Quiz Studio OR Syllabus Split View */}
      {viewMode === 'quiz' ? (
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-7xl mx-auto">
            <JeeChapterQuizStudio
              subject="organic"
              title="JEE Organic Chapterwise & Selected-Chapters Quiz"
              subtitle="Extracted from Arjuna Class XI & Lakshya Class XII Topper’s Booklets — sorted Class 11 → Class 12 with Mains/Adv & Trick/Exception tags and 5-layer concept-gap pellets."
              chapters={JEE_ORGANIC_QUIZ_CHAPTERS}
              questions={JEE_ORGANIC_BANK}
              storageKey="stereolab_organic_pdf_quiz_v1"
              initialChapterId={requestedQuizChapterId}
              onConsumeInitialChapterId={() => setRequestedQuizChapterId(null)}
            />
          </div>
        </div>
      ) : (
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* Left Sidebar: Search & 14 Chapters */}
        <aside className="w-full lg:w-[360px] xl:w-[400px] shrink-0 lg:overflow-y-auto p-4 space-y-3 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <label htmlFor="syllabus-search" className="sr-only">
              Search JEE chapters, mechanisms, or reagents
            </label>
            <input
              id="syllabus-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chapter, mechanism, SN2, Aldol, CIP..."
              className="w-full h-10 pl-10 pr-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
            />
          </div>

          <div className="space-y-2.5">
            {filteredChapters.map((ch) => {
              const active = ch.id === activeChapter.id;
              const doneCount = ch.topics.filter((t) => masteredSet.has(t.id)).length;
              const pct = Math.round((doneCount / ch.topics.length) * 100);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectChapter(ch)}
                  className={`w-full text-left p-3.5 rounded-[20px] border transition-all space-y-2 ${
                    active
                      ? `${ACCENT_CARD_BG[ch.accentTone]} shadow-sm`
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[#7C5CFF]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                        Chapter {ch.number} · {ch.classLevel} ·{' '}
                        <span className={ACCENT_TEXT[ch.accentTone]}>{ch.weightage}</span>
                      </p>
                      <h2 className="font-display text-sm font-bold text-[var(--text-primary)] mt-0.5 leading-snug">
                        {ch.title}
                      </h2>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[var(--text-secondary)] shrink-0">
                      {pct}%
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7C5CFF] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Panel: Chapter Topics & Deep Mechanism Reasoner */}
        <div className="flex-1 lg:overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Chapter Banner */}
          <div className="ios-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  Chapter {activeChapter.number} · {activeChapter.classLevel} ·{' '}
                  <span className={`font-semibold ${ACCENT_TEXT[activeChapter.accentTone]}`}>
                    {activeChapter.weightage}
                  </span>
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                  {activeChapter.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRequestedQuizChapterId(
                    ORG_SYLLABUS_TO_QUIZ_CHAPTER[activeChapter.id] ?? null,
                  );
                  setViewMode('quiz');
                }}
                className="px-3.5 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Quiz This Chapter</span>
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {activeChapter.summary}
            </p>

            {/* Topic Selector Strip */}
            <div className="flex flex-wrap gap-2 pt-1">
              {activeChapter.topics.map((topic) => {
                const isSelected = topic.id === activeTopic.id;
                const isDone = masteredSet.has(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                      isSelected
                        ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white shadow-sm'
                        : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]/60'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-white' : 'text-emerald-500 dark:text-[#34D399]'
                        }`}
                      />
                    ) : (
                      <Circle className="w-3.5 h-3.5 opacity-55" />
                    )}
                    <span>{topic.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Topic Deep-Dive Card */}
          <div className="ios-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0 flex-1">
                <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  {activeTopic.title}
                </h3>
                <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] font-mono-tabular text-xs sm:text-sm font-semibold text-[#6D4AFF] dark:text-[#A78BFA] overflow-x-auto">
                  {activeTopic.keyEquation}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleMastered(activeTopic.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                    masteredSet.has(activeTopic.id)
                      ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-600 dark:text-[#34D399]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[#7C5CFF]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {masteredSet.has(activeTopic.id) ? 'Mastered' : 'Mark Mastered'}
                  </span>
                </button>

                {activeTopic.relatedPresetId && ALL_PRESET_MAP[activeTopic.relatedPresetId] && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenInLab(ALL_PRESET_MAP[activeTopic.relatedPresetId!])
                    }
                    className="px-4 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <span>Visualize in 3D Lab</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Step-by-Step Mechanism */}
            <div className="space-y-2.5">
              <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Step-by-Step Mechanism
              </h4>
              <ol className="space-y-2">
                {activeTopic.mechanismSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#7C5CFF] text-white font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* The Deep WHY + JEE Exam Trap Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[20px] bg-gradient-to-br from-[#7C5CFF]/12 via-[var(--bg-surface-muted)] to-sky-500/10 border border-[#7C5CFF]/30 space-y-2">
                <h4 className="font-display text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center gap-1.5 uppercase tracking-wider">
                  <Lightbulb className="w-4 h-4" />
                  <span>The Deep WHY (Orbital & Electronic Reason)</span>
                </h4>
                <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                  {activeTopic.whyItHappens}
                </p>
              </div>

              <div className="p-4 rounded-[20px] bg-amber-500/10 border border-amber-500/35 space-y-2">
                <h4 className="font-display text-xs font-bold text-amber-700 dark:text-[#FBBF24] flex items-center gap-1.5 uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4" />
                  <span>JEE Advanced Exam Trap</span>
                </h4>
                <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                  {activeTopic.jeeTrap}
                </p>
              </div>
            </div>

            {/* AI Mechanism Deep-Dive Trigger */}
            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--text-secondary)]">
                  Want a deeper transition-state & stereochemical proof for this mechanism?
                </p>
                <button
                  type="button"
                  disabled={aiLoadingId === activeTopic.id}
                  onClick={() => void handleAskAiWhy(activeTopic)}
                  className="px-4 py-2 rounded-full bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 border border-[#7C5CFF]/45 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center gap-1.5 disabled:opacity-50"
                >
                  {aiLoadingId === activeTopic.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {aiLoadingId === activeTopic.id
                      ? 'Generating Proof...'
                      : 'AI Mechanism Deep-Dive'}
                  </span>
                </button>
              </div>

              {aiDeepDive[activeTopic.id] && (
                <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[#7C5CFF]/35 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                  {aiDeepDive[activeTopic.id]}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
