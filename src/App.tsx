import React, { Component, useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Atom,
  BookOpen,
  Cloud,
  CloudDownload,
  FlaskConical,
  GraduationCap,
  Home,
  Moon,
  ScanLine,
  Sun,
  X,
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
  getCachedDriveToken,
  signInWithGoogleDrive,
  signOutUser,
  subscribeAuthState,
} from './services/firebase';
import {
  buildBackupPayload,
  DEFAULT_QUIZ_STATS,
  deleteMoleculeLocal,
  deleteScanLocal,
  loadLocalStudyData,
  parseBackupJson,
  replaceAllLocalData,
  saveBackupMetaLocal,
  saveMoleculeLocal,
  saveQuizStatsLocal,
  saveScanLocal,
} from './services/storage';
import {
  checkCloudBackup,
  DriveTokenExpiredError,
  uploadCloudBackup,
  type DriveBackupSummary,
} from './services/driveBackup';
import { HomeWorkspace } from './components/HomeWorkspace';
import { LabWorkspace } from './components/LabWorkspace';
import { IsomersWorkspace } from './components/IsomersWorkspace';
import { SyllabusWorkspace } from './components/SyllabusWorkspace';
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
  { id: 'syllabus', label: 'JEE Syllabus', shortLabel: 'Syllabus', icon: GraduationCap },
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
  const [lastBackedUpAt, setLastBackedUpAt] = useState<string | null>(null);
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);

  // Auth & Google Drive Backup state
  const [user, setUser] = useState<User | null>(null);
  const [hasDriveToken, setHasDriveToken] = useState(false);
  const [tokenExpired, setTokenExpired] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupStatusMessage, setBackupStatusMessage] = useState<string | null>(null);
  const [availableRestorePrompt, setAvailableRestorePrompt] =
    useState<DriveBackupSummary | null>(null);

  const debounceTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef({
    molecules: savedMolecules,
    scans: savedScans,
    quizStats,
    lastBackedUpAt,
    autoBackupEnabled,
  });
  latestDataRef.current = {
    molecules: savedMolecules,
    scans: savedScans,
    quizStats,
    lastBackedUpAt,
    autoBackupEnabled,
  };

  useEffect(() => {
    void loadLocalStudyData().then((snap) => {
      setSavedMolecules(snap.molecules);
      setSavedScans(snap.scans);
      setQuizStats(snap.quizStats);
      setLastBackedUpAt(snap.lastBackedUpAt);
      setAutoBackupEnabled(snap.autoBackupEnabled);
    });

    const unsub = subscribeAuthState((u, hasToken) => {
      setUser(u);
      setHasDriveToken(hasToken);
    });
    return () => {
      unsub();
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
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

  const scheduleDriveAutoBackup = useCallback(
    (override?: {
      molecules?: Molecule3D[];
      scans?: SavedScanRecord[];
      quizStats?: QuizStats;
    }) => {
      if (!latestDataRef.current.autoBackupEnabled || !getCachedDriveToken()) return;
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);

      debounceTimerRef.current = window.setTimeout(async () => {
        try {
          setBackupBusy(true);
          const payload = buildBackupPayload({
            molecules: override?.molecules ?? latestDataRef.current.molecules,
            scans: override?.scans ?? latestDataRef.current.scans,
            quizStats: override?.quizStats ?? latestDataRef.current.quizStats,
            lastBackedUpAt: latestDataRef.current.lastBackedUpAt,
            autoBackupEnabled: latestDataRef.current.autoBackupEnabled,
          });
          const res = await uploadCloudBackup(payload);
          setLastBackedUpAt(res.backedUpAt);
          setTokenExpired(false);
          setBackupStatusMessage('Synced to Google Drive appDataFolder');
          await saveBackupMetaLocal(res.backedUpAt);
        } catch (err) {
          if (err instanceof DriveTokenExpiredError) {
            setHasDriveToken(false);
            setTokenExpired(true);
            setBackupStatusMessage(err.message);
          } else {
            setBackupStatusMessage(
              err instanceof Error ? err.message : 'Auto-backup failed.',
            );
          }
        } finally {
          setBackupBusy(false);
        }
      }, 1800);
    },
    [],
  );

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
    scheduleDriveAutoBackup({ molecules: updated.molecules });
  };

  const handleDeleteMolecule = async (id: string) => {
    await deleteMoleculeLocal(id);
    const updated = await loadLocalStudyData();
    setSavedMolecules(updated.molecules);
    scheduleDriveAutoBackup({ molecules: updated.molecules });
  };

  const handleSaveScan = async (scan: SavedScanRecord) => {
    await saveScanLocal(scan);
    const updated = await loadLocalStudyData();
    setSavedScans(updated.scans);
    scheduleDriveAutoBackup({ scans: updated.scans });
  };

  const handleDeleteScan = async (id: string) => {
    await deleteScanLocal(id);
    const updated = await loadLocalStudyData();
    setSavedScans(updated.scans);
    scheduleDriveAutoBackup({ scans: updated.scans });
  };

  const handleUpdateQuizStats = async (nextStats: QuizStats) => {
    setQuizStats(nextStats);
    await saveQuizStatsLocal(nextStats);
    scheduleDriveAutoBackup({ quizStats: nextStats });
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { user: signedInUser, accessToken } = await signInWithGoogleDrive();
      setUser(signedInUser);
      setHasDriveToken(Boolean(accessToken));
      setTokenExpired(false);

      if (accessToken) {
        try {
          const existing = await checkCloudBackup();
          if (existing) {
            const hasCloudItems =
              existing.payload.molecules.length > 0 ||
              existing.payload.scans.length > 0 ||
              existing.payload.quizStats.totalAnswered > 0;
            const localIsEmpty =
              latestDataRef.current.molecules.length === 0 &&
              latestDataRef.current.scans.length === 0 &&
              latestDataRef.current.quizStats.totalAnswered === 0;
            if (hasCloudItems && localIsEmpty) {
              setAvailableRestorePrompt(existing);
            }
          }
        } catch {
          // Non-fatal check
        }
      }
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
    setHasDriveToken(false);
    setTokenExpired(false);
    setAvailableRestorePrompt(null);
  };

  const handleBackupNowConfirmed = async () => {
    setBackupBusy(true);
    setBackupStatusMessage(null);
    try {
      const payload = buildBackupPayload(latestDataRef.current);
      const res = await uploadCloudBackup(payload);
      setLastBackedUpAt(res.backedUpAt);
      setTokenExpired(false);
      await saveBackupMetaLocal(res.backedUpAt);
      setBackupStatusMessage('Backup saved to Google Drive appDataFolder.');
    } catch (err) {
      if (err instanceof DriveTokenExpiredError) {
        setHasDriveToken(false);
        setTokenExpired(true);
        setBackupStatusMessage(err.message);
      } else {
        setBackupStatusMessage(
          err instanceof Error ? err.message : 'Failed to upload backup.',
        );
      }
    } finally {
      setBackupBusy(false);
    }
  };

  const handleCheckCloudBackup = async (): Promise<DriveBackupSummary | null> => {
    setBackupBusy(true);
    try {
      return await checkCloudBackup();
    } catch (err) {
      if (err instanceof DriveTokenExpiredError) {
        setHasDriveToken(false);
        setTokenExpired(true);
        setBackupStatusMessage(err.message);
      } else {
        setBackupStatusMessage(
          err instanceof Error ? err.message : 'Failed to check cloud backup.',
        );
      }
      return null;
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreCloudBackupConfirmed = async (summary: DriveBackupSummary) => {
    setBackupBusy(true);
    try {
      await replaceAllLocalData(summary.payload);
      const reloaded = await loadLocalStudyData();
      setSavedMolecules(reloaded.molecules);
      setSavedScans(reloaded.scans);
      setQuizStats(reloaded.quizStats);
      setLastBackedUpAt(summary.modifiedTime);
      await saveBackupMetaLocal(summary.modifiedTime);
      setAvailableRestorePrompt(null);
      setBackupStatusMessage('Restored cloud backup into local IndexedDB.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleExportJson = () => {
    const payload = buildBackupPayload(latestDataRef.current);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stereolab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
        {/* Sleek iOS Floating Top Bar (Desktop >= 1024px & Compact Mobile Header) */}
        <header className="shrink-0 h-14 lg:h-16 px-3.5 sm:px-6 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 z-30">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveModule('home')}
            className="flex items-center gap-2.5 text-left shrink-0 group"
          >
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#7C5CFF] to-[#38BDF8] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Atom className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] block whitespace-nowrap">
                StereoLab 3D
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-[var(--text-muted)]">
                JEE Organic Studio
              </span>
            </div>
          </button>

          {/* Desktop Centered iOS Segmented Pill Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeModule === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveModule(id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#7C5CFF] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Dual-Theme Switcher + Account / Sync Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to iOS Daylight theme' : 'Switch to Velvet Dark theme'}
              title={theme === 'dark' ? 'Switch to Daylight Mode' : 'Switch to Dark Lab Mode'}
              className="w-9 h-9 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[#7C5CFF] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#6D4AFF]" />}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="h-9 px-3.5 rounded-full bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Cloud
                className={`w-3.5 h-3.5 shrink-0 ${
                  tokenExpired
                    ? 'text-amber-500'
                    : user && hasDriveToken
                      ? 'text-emerald-500 dark:text-[#34D399]'
                      : 'text-[#7C5CFF]'
                }`}
              />
              <span className="max-w-[120px] truncate">
                {user ? user.displayName?.split(' ')[0] || 'Synced' : 'Sign In & Sync'}
              </span>
            </button>
          </div>
        </header>

        {/* One-Tap Cloud Restore Prompt Banner */}
        {availableRestorePrompt && (
          <div className="shrink-0 bg-[#7C5CFF]/12 border-b border-[#7C5CFF]/40 px-4 py-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
              <CloudDownload className="w-4 h-4 text-[#7C5CFF] shrink-0" />
              <span>
                Found a Google Drive backup ({availableRestorePrompt.payload.molecules.length}{' '}
                molecules, {availableRestorePrompt.payload.scans.length} scans) from{' '}
                {new Date(availableRestorePrompt.modifiedTime).toLocaleDateString()}.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="px-3.5 py-1 rounded-full bg-[#7C5CFF] text-white text-xs font-semibold"
              >
                Review & Restore
              </button>
              <button
                type="button"
                onClick={() => setAvailableRestorePrompt(null)}
                aria-label="Dismiss restore prompt"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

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
              lastBackedUpAt={lastBackedUpAt}
              initialPubChemQuery={pendingPubChemQuery}
              onConsumeInitialQuery={() => setPendingPubChemQuery(null)}
            />
          )}

          {activeModule === 'syllabus' && (
            <SyllabusWorkspace
              masteredTopicIds={masteredTopicIds}
              onToggleMastered={toggleMasteredTopic}
              onOpenInLab={handleOpenInLab}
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

        {/* Mobile Bottom iOS Dock (< 1024px) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden shrink-0 h-16 px-1.5 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] grid grid-cols-6 items-center"
        >
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const active = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveModule(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl text-[10px] font-semibold transition-colors ${
                  active
                    ? 'text-[#6D4AFF] dark:text-[#A78BFA] bg-[#7C5CFF]/12'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full">{shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Account, Local IndexedDB & Google Drive Backup Modal */}
        <SettingsAuthModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          user={user}
          hasDriveToken={hasDriveToken}
          tokenExpired={tokenExpired}
          authLoading={authLoading}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          lastBackedUpAt={lastBackedUpAt}
          autoBackupEnabled={autoBackupEnabled}
          onToggleAutoBackup={async (enabled) => {
            setAutoBackupEnabled(enabled);
            await saveBackupMetaLocal(lastBackedUpAt, enabled);
          }}
          backupBusy={backupBusy}
          backupStatusMessage={backupStatusMessage}
          onBackupNowConfirmed={handleBackupNowConfirmed}
          onCheckCloudBackup={handleCheckCloudBackup}
          onRestoreCloudBackupConfirmed={handleRestoreCloudBackupConfirmed}
          onExportJson={handleExportJson}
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
