import React, { Component, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Atom,
  BookOpen,
  FlaskConical,
  GraduationCap,
  HardDrive,
  Home,
  Layers,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  QuizStats,
  SavedScanRecord,
} from './types/chemistry';
import {
  applyStudioThemeToElement,
  resolveStudioTheme,
  type StudioThemeId,
} from './theme/studioThemes';
import { LACTIC_ACID_R } from './chemistry/presets';
import {
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from './services/firebase';
import {
  buildBackupPayload,
  DEFAULT_QUIZ_STATS,
  deleteMoleculeLocal,
  deleteScanLocal,
  exportBackupWithWebShare,
  loadLocalStudyData,
  parseBackupJson,
  replaceAllLocalData,
  saveLastExportedAtLocal,
  saveMoleculeLocal,
  saveQuizStatsLocal,
  saveScanLocal,
} from './services/storage';
import { HomeWorkspace } from './components/HomeWorkspace';
import { LabWorkspace } from './components/LabWorkspace';
import { IsomersWorkspace } from './components/IsomersWorkspace';
import { SyllabusWorkspace, type OrganicWorkspaceView } from './components/SyllabusWorkspace';
import { InorganicWorkspace, type InorganicSubTab } from './components/InorganicWorkspace';
import { ScannerWorkspace } from './components/ScannerWorkspace';
import { ToolkitWorkspace, type ToolkitToolId } from './components/ToolkitWorkspace';
import { SettingsAuthModal } from './components/SettingsAuthModal';
import { BrandLogo } from './components/BrandLogo';
import { ThemeSwitcherPopover } from './components/ThemeSwitcherPopover';

const THEME_STORAGE_KEY = 'stereolab_theme_mode';
const MASTERED_TOPICS_KEY = 'stereolab_mastered_topics_v1';
const MASTERED_FLASHCARDS_KEY = 'stereolab_mastered_flashcards_v1';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 ios-card space-y-3">
            <h1 className="font-display text-lg font-bold text-rose-500">
              StereoLab 3D encountered an error
            </h1>
            <p className="text-xs text-[var(--text-secondary)] font-mono-tabular break-words">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-full bg-[#7C5CFF] text-white text-xs font-semibold"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS: Array<{
  id: AppModule;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Studio', shortLabel: 'Home', icon: Home },
  { id: 'lab', label: '3D Lab', shortLabel: 'Lab', icon: Atom },
  { id: 'isomers', label: 'Isomers', shortLabel: 'Isomer', icon: FlaskConical },
  { id: 'syllabus', label: 'Organic', shortLabel: 'Org', icon: GraduationCap },
  { id: 'inorganic', label: 'Inorganic', shortLabel: 'Inorg', icon: Layers },
  { id: 'scan', label: 'AI Scan', shortLabel: 'Scan', icon: ScanLine },
  { id: 'toolkit', label: 'Toolkit', shortLabel: 'Tools', icon: BookOpen },
];

function readLocalStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>('home');
  const [themeId, setThemeId] = useState<StudioThemeId>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return resolveStudioTheme(stored).id;
    } catch {
      return resolveStudioTheme(null).id;
    }
  });
  const activeTheme = resolveStudioTheme(themeId);

  // Synchronize Tailwind `.dark` class, `data-theme`, and semantic CSS variables on <html>
  useEffect(() => {
    applyStudioThemeToElement(document.documentElement, activeTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, activeTheme.id);
    } catch {
      // ignore storage errors
    }
  }, [activeTheme]);

  // Active 3D Lab molecule + Undo/Redo history stack
  const [history, setHistory] = useState<Molecule3D[]>([LACTIC_ACID_R]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const activeMolecule = history[historyIdx] ?? LACTIC_ACID_R;

  // Cross-module quick jump props
  const [pendingPubChemQuery, setPendingPubChemQuery] = useState<string | null>(null);
  const [requestedToolkitTool, setRequestedToolkitTool] = useState<ToolkitToolId | null>(null);
  const [requestedInorganicTab, setRequestedInorganicTab] = useState<InorganicSubTab | null>(null);
  const [requestedOrganicView, setRequestedOrganicView] = useState<OrganicWorkspaceView | null>(null);
  const [requestedArOpen, setRequestedArOpen] = useState(false);

  // Syllabus & Flashcard mastery persisted locally
  const [masteredTopicIds, setMasteredTopicIds] = useState<string[]>(() =>
    readLocalStringArray(MASTERED_TOPICS_KEY),
  );
  const [masteredFlashcardIds, setMasteredFlashcardIds] = useState<string[]>(() =>
    readLocalStringArray(MASTERED_FLASHCARDS_KEY),
  );

  // Local IndexedDB study state
  const [savedMolecules, setSavedMolecules] = useState<Molecule3D[]>([]);
  const [savedScans, setSavedScans] = useState<SavedScanRecord[]>([]);
  const [quizStats, setQuizStats] = useState<QuizStats>(DEFAULT_QUIZ_STATS);
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(null);

  // Standard Firebase Auth state (openid, email, profile only)
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const latestDataRef = useRef({
    molecules: savedMolecules,
    scans: savedScans,
    quizStats,
    lastExportedAt,
  });
  latestDataRef.current = {
    molecules: savedMolecules,
    scans: savedScans,
    quizStats,
    lastExportedAt,
  };

  useEffect(() => {
    void loadLocalStudyData().then((snap) => {
      setSavedMolecules(snap.molecules);
      setSavedScans(snap.scans);
      setQuizStats(snap.quizStats);
      setLastExportedAt(snap.lastExportedAt);
    });

    const unsub = subscribeAuthState((u) => {
      setUser(u);
    });
    return () => {
      unsub();
    };
  }, []);

  const toggleMasteredTopic = (topicId: string) => {
    setMasteredTopicIds((prev) => {
      const next = prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId];
      try {
        localStorage.setItem(MASTERED_TOPICS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleMasteredFlashcard = (cardId: string) => {
    setMasteredFlashcardIds((prev) => {
      const next = prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : [...prev, cardId];
      try {
        localStorage.setItem(MASTERED_FLASHCARDS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleChangeMolecule = (next: Molecule3D, pushHistory = true) => {
    if (!pushHistory) {
      setHistory((prev) => {
        const copy = [...prev];
        copy[historyIdx] = next;
        return copy;
      });
      return;
    }
    setHistory((prev) => [...prev.slice(0, historyIdx + 1), next].slice(-30));
    setHistoryIdx((idx) => Math.min(idx + 1, 29));
  };

  const handleOpenInLab = (mol: Molecule3D) => {
    handleChangeMolecule(mol, true);
    setActiveModule('lab');
  };

  const handleSaveMolecule = async (mol: Molecule3D) => {
    await saveMoleculeLocal(mol);
    const updated = await loadLocalStudyData();
    setSavedMolecules(updated.molecules);
  };

  const handleDeleteMolecule = async (id: string) => {
    await deleteMoleculeLocal(id);
    const updated = await loadLocalStudyData();
    setSavedMolecules(updated.molecules);
  };

  const handleSaveScan = async (scan: SavedScanRecord) => {
    await saveScanLocal(scan);
    const updated = await loadLocalStudyData();
    setSavedScans(updated.scans);
  };

  const handleDeleteScan = async (id: string) => {
    await deleteScanLocal(id);
    const updated = await loadLocalStudyData();
    setSavedScans(updated.scans);
  };

  const handleUpdateQuizStats = async (nextStats: QuizStats) => {
    setQuizStats(nextStats);
    await saveQuizStatsLocal(nextStats);
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
  };

  const handleShareJsonBackup = async (): Promise<string> => {
    const payload = buildBackupPayload(latestDataRef.current);
    const res = await exportBackupWithWebShare(payload, true);
    if (res.status === 'cancelled') {
      return 'Share sheet dismissed.';
    }
    const now = new Date().toISOString();
    setLastExportedAt(now);
    await saveLastExportedAtLocal(now);
    return res.status === 'shared'
      ? `Shared ${res.filename} via system share sheet.`
      : `Web Share file export unavailable on this browser — downloaded ${res.filename} directly.`;
  };

  const handleDownloadJsonBackup = async (): Promise<string> => {
    const payload = buildBackupPayload(latestDataRef.current);
    const res = await exportBackupWithWebShare(payload, false);
    const now = new Date().toISOString();
    setLastExportedAt(now);
    await saveLastExportedAtLocal(now);
    return `Downloaded ${res.filename} from IndexedDB.`;
  };

  const handleImportJsonFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseBackupJson(text);
    await replaceAllLocalData(parsed);
    const reloaded = await loadLocalStudyData();
    setSavedMolecules(reloaded.molecules);
    setSavedScans(reloaded.scans);
    setQuizStats(reloaded.quizStats);
  };

  return (
    <AppErrorBoundary>
      <div className="h-[100dvh] w-full max-w-full overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Architectural Top Navigation Bar */}
        <header className="shrink-0 h-14 sm:h-15 px-3 sm:px-5 lg:px-6 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8 relative z-50 w-full max-w-full">
          {/* Zone 1: Brand Lockup (Single-Line Wordmark + Ultra-HD Benzene Emblem) */}
          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className="flex items-center gap-2 sm:gap-2.5 text-left min-w-0 shrink group cursor-pointer"
          >
            <BrandLogo
              size="md"
              className="group-hover:scale-[1.04] transition-transform duration-150"
            />
            <span className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap truncate">
              StereoLab 3D
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Studio Navigation (>= 768px) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 lg:gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] shrink-0"
          >
            {NAV_ITEMS.map(({ id, label, shortLabel, icon: Icon }) => {
              const active = activeModule === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`nav-${id}`}
                  onClick={() => setActiveModule(id)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`px-2.5 lg:px-3 py-1.5 rounded-lg text-[11px] lg:text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="hidden lg:block w-3.5 h-3.5 shrink-0" />
                  <span className="lg:hidden">{shortLabel}</span>
                  <span className="hidden lg:inline">{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Studio Switcher + Account */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeSwitcherPopover
              activeTheme={activeTheme}
              onSelectTheme={setThemeId}
            />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={user ? 'Account settings' : 'Account & Backup'}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500 dark:text-[#34D399]" />
              ) : (
                <HardDrive
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                />
              )}
              <span className="hidden sm:inline">
                {user ? user.displayName?.split(' ')[0] || 'Account' : 'Account'}
              </span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          {activeModule === 'home' && (
            <HomeWorkspace
              userName={user?.displayName}
              activeMolecule={activeMolecule}
              activeTheme={activeTheme}
              onSelectTheme={setThemeId}
              savedMolecules={savedMolecules}
              savedScans={savedScans}
              quizStats={quizStats}
              masteredTopicIds={masteredTopicIds}
              masteredFlashcardIds={masteredFlashcardIds}
              onNavigate={setActiveModule}
              onOpenInLab={handleOpenInLab}
              onQuickPubChemSearch={(q) => {
                setPendingPubChemQuery(q);
                setActiveModule('isomers');
              }}
              onJumpToToolkitTool={(tool) => {
                setRequestedToolkitTool(tool);
                setActiveModule('toolkit');
              }}
              onJumpToInorganicQuiz={() => {
                setRequestedInorganicTab('drill');
                setActiveModule('inorganic');
              }}
              onJumpToOrganicQuiz={() => {
                setRequestedOrganicView('quiz');
                setActiveModule('syllabus');
              }}
              onLaunchArDesk={(mol) => {
                handleChangeMolecule(mol, true);
                setRequestedArOpen(true);
                setActiveModule('lab');
              }}
            />
          )}

          {activeModule === 'lab' && (
            <LabWorkspace
              molecule={activeMolecule}
              onChangeMolecule={handleChangeMolecule}
              onUndo={() => setHistoryIdx((i) => Math.max(0, i - 1))}
              onRedo={() => setHistoryIdx((i) => Math.min(history.length - 1, i + 1))}
              canUndo={historyIdx > 0}
              canRedo={historyIdx < history.length - 1}
              onSaveMolecule={handleSaveMolecule}
              initialArOpen={requestedArOpen}
              onConsumeInitialAr={() => setRequestedArOpen(false)}
            />
          )}

          {activeModule === 'isomers' && (
            <IsomersWorkspace
              savedMolecules={savedMolecules}
              savedScans={savedScans}
              onOpenInLab={handleOpenInLab}
              onSaveMolecule={handleSaveMolecule}
              onDeleteMolecule={handleDeleteMolecule}
              onDeleteScan={handleDeleteScan}
              onOpenSettings={() => setSettingsOpen(true)}
              lastExportedAt={lastExportedAt}
              initialPubChemQuery={pendingPubChemQuery}
              onConsumeInitialQuery={() => setPendingPubChemQuery(null)}
            />
          )}

          {activeModule === 'syllabus' && (
            <SyllabusWorkspace
              masteredTopicIds={masteredTopicIds}
              onToggleMastered={toggleMasteredTopic}
              onOpenInLab={handleOpenInLab}
              initialView={requestedOrganicView}
              onConsumeInitialView={() => setRequestedOrganicView(null)}
            />
          )}

          {activeModule === 'inorganic' && (
            <InorganicWorkspace
              initialSubTab={requestedInorganicTab}
              onConsumeInitialSubTab={() => setRequestedInorganicTab(null)}
            />
          )}

          {activeModule === 'scan' && (
            <ScannerWorkspace
              onOpenInLab={handleOpenInLab}
              onSaveScan={handleSaveScan}
            />
          )}

          {activeModule === 'toolkit' && (
            <ToolkitWorkspace
              activeLabMolecule={activeMolecule}
              quizStats={quizStats}
              onUpdateQuizStats={handleUpdateQuizStats}
              onOpenInLab={handleOpenInLab}
              masteredFlashcardIds={masteredFlashcardIds}
              onToggleFlashcardMastered={toggleMasteredFlashcard}
              initialTool={requestedToolkitTool}
              onConsumeInitialTool={() => setRequestedToolkitTool(null)}
            />
          )}
        </main>

        {/* Mobile Bottom Dock (< 768px only) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden shrink-0 w-full max-w-full min-h-[58px] px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] grid grid-cols-7 items-center"
        >
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const active = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`mobile-nav-${id}`}
                onClick={() => setActiveModule(id)}
                style={
                  active
                    ? {
                        color: 'var(--accent-primary)',
                        backgroundColor: 'var(--accent-soft)',
                      }
                    : undefined
                }
                className={`min-w-0 w-full flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-lg text-[10px] font-semibold transition-colors whitespace-nowrap overflow-hidden ${
                  active ? '' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-[1.25] truncate max-w-full">{shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Account, Local IndexedDB & Manual JSON / Web Share Backup Modal */}
        <SettingsAuthModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          user={user}
          authLoading={authLoading}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          lastExportedAt={lastExportedAt}
          onShareJsonBackup={handleShareJsonBackup}
          onDownloadJsonBackup={handleDownloadJsonBackup}
          onImportJsonFile={handleImportJsonFile}
          localCounts={{
            molecules: savedMolecules.length,
            scans: savedScans.length,
            quizAnswered: quizStats.totalAnswered,
          }}
        />
      </div>
    </AppErrorBoundary>
  );
}
