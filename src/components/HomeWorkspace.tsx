import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Atom,
  BookOpen,
  Camera,
  Compass,
  FlaskConical,
  Layers,
  ScanLine,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  QuizStats,
  SavedScanRecord,
} from '../types/chemistry';
import { JEE_SYLLABUS_CHAPTERS, REAGENT_FLASHCARDS } from '../data/jeeSyllabus';
import {
  CIS_2_BUTENE,
  DIMETHYLALLENE,
  LACTIC_ACID_R,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from '../chemistry/presets';
import { MolecularViewport3D } from './MolecularViewport3D';

interface HomeWorkspaceProps {
  userName?: string | null;
  activeMolecule: Molecule3D;
  savedMolecules: Molecule3D[];
  savedScans: SavedScanRecord[];
  quizStats: QuizStats;
  masteredTopicIds: string[];
  masteredFlashcardIds: string[];
  onNavigate: (module: AppModule) => void;
  onOpenInLab: (mol: Molecule3D) => void;
  onQuickPubChemSearch: (query: string) => void;
  onJumpToToolkitTool: (tool: 'mo' | 'chair' | 'newman' | 'flashcards' | 'quiz') => void;
  onJumpToInorganicQuiz: () => void;
  onJumpToOrganicQuiz: () => void;
  onLaunchArDesk: (mol: Molecule3D) => void;
}

const SPOTLIGHT_PRESETS = [
  { id: 'cis', label: 'sp² Cis (Z)', mol: CIS_2_BUTENE },
  { id: 'trans', label: 'sp² Trans (E)', mol: TRANS_2_BUTENE },
  { id: 'chiral', label: 'sp³ Chiral (R)', mol: LACTIC_ACID_R },
  { id: 'allene', label: 'Allene 90°', mol: DIMETHYLALLENE },
  { id: 'meso', label: 'Meso (σ)', mol: MESO_TARTARIC_ACID },
];

export const HomeWorkspace: React.FC<HomeWorkspaceProps> = ({
  userName,
  activeMolecule,
  savedMolecules,
  savedScans,
  quizStats,
  masteredTopicIds,
  masteredFlashcardIds,
  onNavigate,
  onOpenInLab,
  onQuickPubChemSearch,
  onJumpToToolkitTool,
  onJumpToInorganicQuiz,
  onJumpToOrganicQuiz,
  onLaunchArDesk,
}) => {
  const [quickQuery, setQuickQuery] = useState('');
  const [spotlightMol, setSpotlightMol] = useState<Molecule3D>(activeMolecule);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const totalTopics = useMemo(
    () => JEE_SYLLABUS_CHAPTERS.reduce((acc, ch) => acc + ch.topics.length, 0),
    [],
  );

  const syllabusPct =
    totalTopics > 0 ? Math.round((masteredTopicIds.length / totalTopics) * 100) : 0;
  const flashcardPct = Math.round(
    (masteredFlashcardIds.length / REAGENT_FLASHCARDS.length) * 100,
  );
  const quizAccuracyPct =
    quizStats.totalAnswered > 0
      ? Math.round((quizStats.totalCorrect / quizStats.totalAnswered) * 100)
      : 0;

  // Compute class-level chapter weight + mastery heights for the vertical bar chart
  const chapterBars = useMemo(() => {
    const masteredSet = new Set(masteredTopicIds);
    const slice = JEE_SYLLABUS_CHAPTERS.slice(0, 7);
    const maxTopics = Math.max(...slice.map((c) => c.topics.length), 1);
    return slice.map((ch) => {
      const done = ch.topics.filter((t) => masteredSet.has(t.id)).length;
      const realPct = Math.round((done / ch.topics.length) * 100);
      const weightPx = Math.round(28 + (ch.topics.length / maxTopics) * 44); // 28–72px proportional to JEE topic weight
      const masteredPx = realPct > 0 ? Math.max(18, Math.round((realPct / 100) * 86)) : 0;
      return {
        label: ch.number,
        title: ch.title.split(' ')[0],
        topicCount: ch.topics.length,
        weightPx,
        masteredPx,
        realPct,
      };
    });
  }, [masteredTopicIds]);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuery.trim()) return;
    onQuickPubChemSearch(quickQuery.trim());
  };

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)] ios-ambient-glow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Top Hero Greeting + Online Compound Quick Search */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#6D4AFF] dark:text-[#A78BFA]">
              StereoLab 3D · Organic & Inorganic JEE Studio
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {greeting}, {userName ? userName.split(' ')[0] : 'Scholar'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Build 3D compounds with 33 puzzle pieces, inspect sp³/sp²/sp planes & E/Z geometry, or master all JEE Organic & Inorganic chapters, trends, and exceptions.
            </p>
          </div>

          <form
            onSubmit={handleQuickSearchSubmit}
            className="flex items-center gap-2 w-full lg:w-auto lg:min-w-[420px]"
          >
            <label htmlFor="home-pubchem-search" className="sr-only">
              Search any IUPAC or common compound name online
            </label>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="home-pubchem-search"
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search IUPAC or common name (e.g., Ibuprofen, 2-Butene)..."
                className="w-full h-11 pl-11 pr-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF] shadow-xs"
              />
            </div>
            <button
              type="submit"
              disabled={!quickQuery.trim()}
              className="h-11 px-5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-45 shadow-sm transition-colors"
            >
              Search 3D
            </button>
          </form>
        </section>

        {/* 3 Pastel-Tinted iOS Mastery Track Cards (Inspired by Reference Image 4) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Soft Lavender — JEE Mechanisms Syllabus */}
          <button
            type="button"
            onClick={() => onNavigate('syllabus')}
            className="text-left p-5 rounded-[24px] bg-[#ECE8FF] dark:bg-[#1E1A3B] border border-[#7C5CFF]/25 hover:border-[#7C5CFF] transition-all space-y-3.5 group"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-display text-base font-bold text-[#14122B] dark:text-[#F8FAFC]">
                  JEE Organic Syllabus
                </p>
                <p className="text-xs text-[#4C4575] dark:text-[#B4AEDB]">
                  14 chapters · {totalTopics} deep mechanisms
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#14122B] dark:bg-[#7C5CFF] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#4C4575] dark:text-[#B4AEDB]">
                  {masteredTopicIds.length} of {totalTopics} mastered
                </span>
                <span className="font-mono-tabular text-base font-bold text-[#14122B] dark:text-[#F8FAFC]">
                  {syllabusPct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#14122B] dark:bg-[#A78BFA] transition-all duration-300"
                  style={{ width: `${Math.max(4, syllabusPct)}%` }}
                />
              </div>
            </div>
          </button>

          {/* Card 2: Warm Peach — Stereochemistry & 3D Lab */}
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="text-left p-5 rounded-[24px] bg-[#FFF0E5] dark:bg-[#2A1E1E] border border-amber-500/25 hover:border-amber-500 transition-all space-y-3.5 group"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-display text-base font-bold text-[#291711] dark:text-[#F8FAFC]">
                  3D Molecular & Bond-Line Lab
                </p>
                <p className="text-xs text-[#6B473C] dark:text-[#D8B4A6]">
                  Bond-Line 3D · Quantum Orbitals · Condensed Chart
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#291711] dark:bg-amber-500 text-white dark:text-[#090A14] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Atom className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#6B473C] dark:text-[#D8B4A6]">
                  {savedMolecules.length} saved · {savedScans.length} scanned
                </span>
                <span className="font-mono-tabular text-sm font-bold text-[#291711] dark:text-[#F8FAFC]">
                  Launch →
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#291711] dark:bg-amber-400 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(18, (savedMolecules.length + savedScans.length) * 16))}%`,
                  }}
                />
              </div>
            </div>
          </button>

          {/* Card 3: Ice Sky — Quiz & Reagent Flashcards */}
          <button
            type="button"
            onClick={() => onJumpToToolkitTool('quiz')}
            className="text-left p-5 rounded-[24px] bg-[#E8F3FF] dark:bg-[#132436] border border-sky-500/25 hover:border-sky-500 transition-all space-y-3.5 group"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-display text-base font-bold text-[#0E2239] dark:text-[#F8FAFC]">
                  3D Stereo Quiz & Reagents
                </p>
                <p className="text-xs text-[#3C5B7D] dark:text-[#9FC2E6]">
                  Best streak {quizStats.bestStreak} · {masteredFlashcardIds.length}/{REAGENT_FLASHCARDS.length} reagents
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#0E2239] dark:bg-[#38BDF8] text-white dark:text-[#090A14] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#3C5B7D] dark:text-[#9FC2E6]">
                  {quizStats.totalAnswered > 0
                    ? `${quizStats.totalCorrect}/${quizStats.totalAnswered} quiz accuracy`
                    : `${flashcardPct}% flashcards reviewed`}
                </span>
                <span className="font-mono-tabular text-base font-bold text-[#0E2239] dark:text-[#F8FAFC]">
                  {quizStats.totalAnswered > 0 ? `${quizAccuracyPct}%` : `${flashcardPct}%`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0E2239] dark:bg-[#38BDF8] transition-all duration-300"
                  style={{
                    width: `${Math.max(4, quizStats.totalAnswered > 0 ? quizAccuracyPct : flashcardPct)}%`,
                  }}
                />
              </div>
            </div>
          </button>
        </section>

        {/* Main Bento Row: Interactive 3D Molecular Spotlight + Study Mastery Visuals */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Interactive 3D Spotlight Stage (Velvet Dark Luminous Card) */}
          <div className="lg:col-span-7 rounded-[26px] overflow-hidden border border-white/10 ios-hero-glow flex flex-col min-h-[380px] shadow-xl">
            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <div>
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#A78BFA]">
                  Interactive 3D Planes Spotlight
                </p>
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  {spotlightMol.commonName} ·{' '}
                  <span className="font-mono-tabular text-sm text-[#38BDF8]">
                    {spotlightMol.formula}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenInLab(spotlightMol)}
                className="px-4 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <span>Open Full 3D Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-[260px] relative">
              <MolecularViewport3D
                molecule={spotlightMol}
                showOrbitals
                showHybridPlanes
                showChiral
                showSymmetry={Boolean(
                  spotlightMol.symmetryPlanes && spotlightMol.symmetryPlanes.length > 0,
                )}
                showHydrogens
                compact
                testId="home-spotlight-3d"
              />
            </div>

            <div className="px-4 py-3 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#090A14]/85">
              <span className="text-[11px] text-[#A6B1CC] mr-1 whitespace-nowrap shrink-0">Demo:</span>
              {SPOTLIGHT_PRESETS.map((item) => {
                const active = spotlightMol.id === item.mol.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpotlightMol(item.mol)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF] text-white'
                        : 'bg-white/8 text-[#CBD5E1] hover:bg-white/15'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Chapter Readiness Chart + Quick Studio Launchers */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Chapter Readiness Bar Chart (Inspired by Image 4 Activity Chart) */}
            <div className="ios-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                    Organic Mastery Progress
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Class 11 & 12 foundation readiness by chapter
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('syllabus')}
                  className="text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
                >
                  All 14 →
                </button>
              </div>

              {/* Vertical Chapter Weight & Mastery Bar Chart */}
              <div className="grid grid-cols-7 gap-2.5 items-end pt-1">
                {chapterBars.map((bar, i) => (
                  <button
                    key={bar.label}
                    type="button"
                    onClick={() => onNavigate('syllabus')}
                    title={`Ch ${bar.label} (${bar.title}): ${bar.realPct}% mastered · ${bar.topicCount} mechanisms`}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-full max-w-[30px] h-24 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]/60 flex items-end justify-center p-0.5 overflow-hidden relative">
                      <div
                        className={`w-full rounded-[9px] transition-all duration-300 ${
                          bar.realPct > 0
                            ? 'bg-gradient-to-t from-[#7C5CFF] to-[#38BDF8]'
                            : i === 2
                              ? 'bg-gradient-to-t from-[#7C5CFF]/70 to-[#A78BFA]/70'
                              : 'bg-[#7C5CFF]/25 dark:bg-[#7C5CFF]/30 group-hover:bg-[#7C5CFF]/50'
                        }`}
                        style={{
                          height: `${bar.realPct > 0 ? bar.masteredPx : bar.weightPx}px`,
                        }}
                      />
                    </div>
                    <span className="font-mono-tabular text-[10px] font-semibold text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                      C{bar.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Continue Learning Quick Actions (Inspired by Image 6) */}
            <div className="ios-card p-5 flex-1 space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Quick Studio Tools
              </h2>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onLaunchArDesk(spotlightMol)}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-sky-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        AR Desk 3D &amp; Hybrid Orbital Projector
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Project 3D molecules &amp; sp³/sp²/sp orbitals onto your real desk
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={onJumpToOrganicQuiz}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-violet-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-[#6D4AFF] dark:text-[#A78BFA] flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        Organic Chapterwise JEE Quiz (13 Chapters)
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Mains/Adv, Trick & Exception tags with Concept Pellets
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={onJumpToInorganicQuiz}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-sky-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        Inorganic Chapterwise JEE Quiz (11 Chapters)
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Selected Chapters, +4/+1/−2 CBT & Concept Pellets
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('inorganic')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-rose-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-600 dark:text-[#FB7185] flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        JEE Inorganic Master Studio (118 Elements)
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Periodic heatmaps, 24 exceptions, CFT, VSEPR & Salt Lab
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToToolkitTool('mo')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-cyan-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <Atom className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        MO Energy Diagram & 3D Lobe Phase Lab
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Interactive σ/π/π* bonding & nodal planes in alkenes
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('scan')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF]/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#7C5CFF]/15 text-[#6D4AFF] dark:text-[#A78BFA] flex items-center justify-center shrink-0">
                      <ScanLine className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        AI Camera Structure Scanner
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Snap notebook sketches for 3D model & isomers
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToToolkitTool('chair')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-sky-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        Cyclohexane Chair-Flip & Newman Lab
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Animated chair flip, axial/equatorial & energy curves
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToToolkitTool('flashcards')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-emerald-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-[#34D399] flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        JEE Reagent Flashcards ({REAGENT_FLASHCARDS.length})
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Lindlar, Birch, BH₃, OsO₄, SOCl₂, DIBAL-H & more
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('isomers')}
                  className="w-full p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-amber-500/60 border border-[var(--border-hairline)] flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-[#FBBF24] flex items-center justify-center shrink-0">
                      <FlaskConical className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[var(--text-primary)] leading-snug">
                        Isomers & Online PubChem Library
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        6 JEE families + live PubChem conformers & stereomers
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Conceptual Trio: Why Hybridization Dictates Planes */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>sp³ · 109.5° Tetrahedral</span>
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Four σ-bonds split across two mutually perpendicular planes. Four distinct groups create non-superimposable R/S mirror images.
            </p>
          </div>
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>sp² · 120° Trigonal Planar</span>
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Three coplanar σ-bonds plus an orthogonal π-bond lock C=C rotation (~260 kJ/mol), giving rise to Cis/Trans (E/Z) stereoisomers.
            </p>
          </div>
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-rose-600 dark:text-[#FB7185] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>sp · 180° Linear & Allenes</span>
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Two orthogonal π-clouds along a straight axis. In allenes (C=C=C), end groups lie in 90° perpendicular planes — causing axial chirality!
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
