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
import {
  STUDIO_THEMES,
  type StudioThemeId,
  type StudioThemePalette,
} from '../theme/studioThemes';
import { JEE_SYLLABUS_CHAPTERS, REAGENT_FLASHCARDS } from '../data/jeeSyllabus';
import {
  CIS_2_BUTENE,
  DIMETHYLALLENE,
  LACTIC_ACID_R,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from '../chemistry/presets';
import { MolecularViewport3D } from './MolecularViewport3D';
import { BrandLogo } from './BrandLogo';

interface HomeWorkspaceProps {
  userName?: string | null;
  activeMolecule: Molecule3D;
  activeTheme: StudioThemePalette;
  onSelectTheme: (id: StudioThemeId) => void;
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
  activeTheme,
  onSelectTheme,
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

  // Chapter topic weight & mastery heights for the vertical bar chart
  const chapterBars = useMemo(() => {
    const masteredSet = new Set(masteredTopicIds);
    const slice = JEE_SYLLABUS_CHAPTERS.slice(0, 7);
    const maxTopics = Math.max(...slice.map((c) => c.topics.length), 1);
    return slice.map((ch) => {
      const done = ch.topics.filter((t) => masteredSet.has(t.id)).length;
      const realPct = Math.round((done / ch.topics.length) * 100);
      const weightPx = Math.round(28 + (ch.topics.length / maxTopics) * 44);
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

  const quickTools = [
    {
      title: 'AR Desk Projector',
      subtitle: 'Project 3D & orbitals on desk',
      icon: Camera,
      accent: 'text-sky-600 dark:text-[#38BDF8] bg-sky-500/12',
      onClick: () => onLaunchArDesk(spotlightMol),
    },
    {
      title: 'Organic JEE Quiz',
      subtitle: '13 chapters · Concept pellets',
      icon: Trophy,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/12',
      onClick: onJumpToOrganicQuiz,
    },
    {
      title: 'Inorganic JEE Quiz',
      subtitle: '11 chapters · +4/+1/−2 CBT',
      icon: Trophy,
      accent: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/12',
      onClick: onJumpToInorganicQuiz,
    },
    {
      title: 'Inorganic Studio',
      subtitle: '118 elements, CFT & VSEPR',
      icon: Layers,
      accent: 'text-rose-600 dark:text-rose-400 bg-rose-500/12',
      onClick: () => onNavigate('inorganic'),
    },
    {
      title: 'MO Orbital Phase Lab',
      subtitle: 'σ / π / π* nodal planes',
      icon: Atom,
      accent: 'text-teal-600 dark:text-teal-400 bg-teal-500/12',
      onClick: () => onJumpToToolkitTool('mo'),
    },
    {
      title: 'AI Sketch Scanner',
      subtitle: 'Notebook sketch → 3D model',
      icon: ScanLine,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/12',
      onClick: () => onNavigate('scan'),
    },
    {
      title: 'Chair-Flip & Newman',
      subtitle: 'Conformational energy lab',
      icon: Compass,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12',
      onClick: () => onJumpToToolkitTool('chair'),
    },
    {
      title: 'Reagent Flashcards',
      subtitle: `${REAGENT_FLASHCARDS.length} JEE reagents & stereo`,
      icon: Sparkles,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/12',
      onClick: () => onJumpToToolkitTool('flashcards'),
    },
  ];

  return (
    <div className="h-full w-full max-w-full overflow-y-auto overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] ios-ambient-glow">
      <div className="w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Hero Band: Ultra-HD Benzene Brand Emblem + Greeting + Online 3D Search */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 pb-1 w-full min-w-0">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 w-full lg:w-auto">
            <BrandLogo
              size="lg"
              className="shadow-lg ring-1 ring-white/15 shrink-0"
            />
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-muted)]">
                <span
                  className="font-semibold"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  StereoLab 3D
                </span>
                <span aria-hidden="true">·</span>
                <span>Organic &amp; Inorganic JEE Studio</span>
                <span aria-hidden="true">·</span>
                <span>{activeTheme.name}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                {greeting}, {userName ? userName.split(' ')[0] : 'Scholar'}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
                Build 3D molecules, explore blown-glass π &amp; hybrid orbitals, project onto your desk in AR, and drill chapterwise JEE Organic &amp; Inorganic mastery.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 w-full min-w-0 lg:w-[468px] lg:shrink-0">
            <form onSubmit={handleQuickSearchSubmit} className="flex items-center gap-2 w-full min-w-0">
              <label htmlFor="home-pubchem-search" className="sr-only">
                Search any IUPAC or common compound name online
              </label>
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="home-pubchem-search"
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search IUPAC or compound (e.g., Ibuprofen)..."
                  className="w-full min-w-0 h-11 pl-10 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={!quickQuery.trim()}
                className="studio-btn-primary h-11 px-4 sm:px-5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer"
              >
                Search 3D
              </button>
            </form>

            {/* Quick Inline Theme Palette Strip */}
            <div className="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 w-full min-w-0">
              <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
                Theme:
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {STUDIO_THEMES.map((t) => {
                  const selected = t.id === activeTheme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTheme(t.id)}
                      title={`${t.name} (${t.mode === 'dark' ? 'Dark' : 'Light'})`}
                      className={`h-7 px-2 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0 ring-1 ring-black/15"
                        style={{ backgroundColor: t.swatches[2] }}
                        aria-hidden="true"
                      />
                      <span>{t.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3 Architectural Mastery Track Cards (60-30-10 Clean Surface Discipline) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: JEE Organic Syllabus */}
          <button
            type="button"
            onClick={() => onNavigate('syllabus')}
            className="ios-card text-left p-5 hover:border-[var(--accent-primary)] transition-all space-y-4 group cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-display text-base font-bold text-[var(--text-primary)]">
                  JEE Organic Syllabus
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  14 chapters · {totalTopics} mechanisms
                </p>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  {masteredTopicIds.length} of {totalTopics} mastered
                </span>
                <span className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                  {syllabusPct}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, syllabusPct)}%`,
                    backgroundColor: 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>
          </button>

          {/* Card 2: 3D Molecular & Bond-Line Lab */}
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="ios-card text-left p-5 hover:border-[var(--accent-secondary)] transition-all space-y-4 group cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-display text-base font-bold text-[var(--text-primary)]">
                  3D Molecular &amp; Orbital Lab
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Bond-Line 3D · Glass Orbitals · AR Desk
                </p>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-secondary)',
                }}
              >
                <Atom className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  {savedMolecules.length} saved · {savedScans.length} scanned
                </span>
                <span
                  className="font-mono-tabular text-sm font-bold flex items-center gap-1"
                  style={{ color: 'var(--accent-secondary)' }}
                >
                  Open Lab <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(18, (savedMolecules.length + savedScans.length) * 16))}%`,
                    backgroundColor: 'var(--accent-secondary)',
                  }}
                />
              </div>
            </div>
          </button>

          {/* Card 3: 3D Stereo Quiz & Reagents */}
          <button
            type="button"
            onClick={() => onJumpToToolkitTool('quiz')}
            className="ios-card text-left p-5 hover:border-[var(--highlight-warm)] transition-all space-y-4 group cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-display text-base font-bold text-[var(--text-primary)]">
                  3D Stereo Quiz &amp; Reagents
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Best streak {quizStats.bestStreak} · {masteredFlashcardIds.length}/{REAGENT_FLASHCARDS.length} reagents
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  {quizStats.totalAnswered > 0
                    ? `${quizStats.totalCorrect}/${quizStats.totalAnswered} quiz accuracy`
                    : `${flashcardPct}% flashcards reviewed`}
                </span>
                <span className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                  {quizStats.totalAnswered > 0 ? `${quizAccuracyPct}%` : `${flashcardPct}%`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, quizStats.totalAnswered > 0 ? quizAccuracyPct : flashcardPct)}%`,
                    backgroundColor: 'var(--highlight-warm)',
                  }}
                />
              </div>
            </div>
          </button>
        </section>

        {/* Main Bento Row: Dominant 3D Spotlight Stage + Mastery & Compact Tool Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch w-full min-w-0">
          {/* Interactive 3D Spotlight Stage (Focal Anchor) */}
          <div className="lg:col-span-7 min-w-0 w-full rounded-[20px] overflow-hidden border border-[var(--border-strong)] ios-hero-glow flex flex-col min-h-[380px] sm:min-h-[420px] shadow-xl">
            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  Interactive 3D Planes &amp; Orbital Spotlight
                </p>
                <h2 className="font-display text-lg font-bold text-slate-50 flex items-baseline gap-2">
                  <span>{spotlightMol.commonName}</span>
                  <span className="font-mono-tabular text-sm text-sky-400">
                    {spotlightMol.formula}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenInLab(spotlightMol)}
                className="studio-btn-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>Open Full 3D Lab</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-[300px] relative">
              <MolecularViewport3D
                molecule={spotlightMol}
                showOrbitals
                orbitalMode="pi"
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

            <div className="px-4 py-3 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#070B14]/90">
              <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap shrink-0">
                Preset:
              </span>
              {SPOTLIGHT_PRESETS.map((item) => {
                const active = spotlightMol.id === item.mol.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpotlightMol(item.mol)}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-contrast)',
                          }
                        : undefined
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? ''
                        : 'bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Chapter Readiness Chart + Compact 2-Col Quick Launchpad */}
          <div className="lg:col-span-5 min-w-0 w-full flex flex-col gap-5">
            {/* Chapter Readiness Bar Chart */}
            <div className="ios-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                    Organic Mastery Progress
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Class 11 &amp; 12 readiness by chapter
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('syllabus')}
                  className="text-xs font-semibold hover:underline whitespace-nowrap cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  All 14 →
                </button>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end pt-1">
                {chapterBars.map((bar, i) => (
                  <button
                    key={bar.label}
                    type="button"
                    onClick={() => onNavigate('syllabus')}
                    title={`Ch ${bar.label} (${bar.title}): ${bar.realPct}% mastered · ${bar.topicCount} mechanisms`}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <div className="w-full max-w-[30px] h-22 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-end justify-center p-0.5 overflow-hidden">
                      <div
                        className="w-full rounded-[6px] transition-all duration-300"
                        style={{
                          height: `${bar.realPct > 0 ? bar.masteredPx : bar.weightPx}px`,
                          background:
                            bar.realPct > 0
                              ? 'linear-gradient(to top, var(--accent-primary), var(--accent-secondary))'
                              : i === 2
                                ? 'var(--accent-primary)'
                                : 'var(--accent-soft)',
                          opacity: bar.realPct > 0 ? 1 : i === 2 ? 0.65 : 1,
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

            {/* Compact 2-Column Studio Launchpad */}
            <div className="ios-card p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Studio Launchpad
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('isomers')}
                  className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>PubChem Library</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.title}
                      type="button"
                      onClick={tool.onClick}
                      className="p-3 rounded-xl bg-[var(--bg-surface-muted)]/75 hover:bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] flex items-center gap-2.5 transition-all text-left cursor-pointer group"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tool.accent}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-xs font-bold text-[var(--text-primary)] truncate">
                          {tool.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] truncate">
                          {tool.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Conceptual Trio: Hybridization & Spatial Geometry Reference */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8]">
              sp³ · 109.5° Tetrahedral
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Four σ-bonds split across two mutually perpendicular planes. Four distinct groups create non-superimposable R/S mirror images.
            </p>
          </div>
          <div className="ios-card p-4 space-y-1.5">
            <p
              className="font-mono-tabular text-xs font-bold"
              style={{ color: 'var(--accent-primary)' }}
            >
              sp² · 120° Trigonal Planar
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Three coplanar σ-bonds plus an orthogonal π-bond lock C=C rotation (~260 kJ/mol), giving rise to Cis/Trans (E/Z) stereoisomers.
            </p>
          </div>
          <div className="ios-card p-4 space-y-1.5">
            <p className="font-mono-tabular text-xs font-bold text-amber-600 dark:text-amber-400">
              sp · 180° Linear &amp; Allenes
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Two orthogonal π-clouds along a straight axis. In allenes (C=C=C), end groups lie in 90° perpendicular planes — causing axial chirality.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
