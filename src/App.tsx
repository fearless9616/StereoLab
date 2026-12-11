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
  Moon,
  ScanLine,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  QuizStats,
  SavedScanRecord,
  ThemeMode,
} from './types/chemistry';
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
  { id: 'lab', label: '3D Lab', shortLabel: '3D Lab', icon: Atom },
  { id: 'isomers', label: 'Isomers', shortLabel: 'Isomers', icon: FlaskConical },
  { id: 'syllabus', label: 'Organic', shortLabel: 'Organic', icon: GraduationCap },
  { id: 'inorganic', label: 'Inorganic', shortLabel: 'Inorganic', icon: Layers },
  { id: 'scan', label: 'AI Scan', shortLabel: 'Scan', icon: ScanLine },
  { id: 'toolkit', label: 'Toolkit', shortLabel: 'Toolkit', icon: BookOpen },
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
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // default dark
    }
    return 'dark';
  });

  // Synchronize Tailwind `.dark` class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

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
      <div className="h-screen w-screen overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Sleek Top Navigation Bar (Responsive across Mobile, Tablet >= 768px & Laptop/Desktop) */}
        <header className="shrink-0 h-14 md:h-15 px-3 sm:px-5 lg:px-6 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2.5 z-30">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className="flex items-center gap-2 text-left shrink-0 group cursor-pointer"
          >
            <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl md:rounded-2xl bg-gradient-to-br from-[#7C5CFF] to-[#38BDF8] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform shrink-0">
              <Atom className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="font-display text-sm md:text-base font-bold tracking-tight text-[var(--text-primary)] block whitespace-nowrap">
                StereoLab 3D
              </span>
              <span className="hidden xl:block text-[10px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                JEE Chemistry Studio
              </span>
            </div>
          </button>

          {/* Tablet & Desktop Centered Segmented Pill Navigation (>= 768px) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 lg:gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] shrink-0"
          >
            {NAV_ITEMS.map(({ id, label, shortLabel, icon: Icon }) => {
              const active = activeModule === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveModule(id)}
                  className={`px-2 lg:px-3 py-1.5 rounded-full text-[11px] lg:text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#7C5CFF] text-white shadow-sm'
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

          {/* Right Controls: Dual-Theme Switcher + Account / Backup */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to Daylight theme' : 'Switch to Dark Lab theme'}
              title={theme === 'dark' ? 'Switch to Daylight Mode' : 'Switch to Dark Lab Mode'}
              className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[#7C5CFF] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#6D4AFF]" />}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="h-8 md:h-9 px-2.5 sm:px-3.5 rounded-full bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500 dark:text-[#34D399]" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 shrink-0 text-[#7C5CFF]" />
              )}
              <span className="hidden lg:inline">
                {user ? user.displayName?.split(' ')[0] || 'Account' : 'Account & Backup'}
              </span>
              <span className="lg:hidden">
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
          className="md:hidden shrink-0 h-15 px-1 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] grid grid-cols-7 items-center"
        >
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const active = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveModule(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-xl text-[9.5px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#6D4AFF] dark:text-[#A78BFA] bg-[#7C5CFF]/12'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-none">{shortLabel}</span>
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
