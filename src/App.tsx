import React, { Component, useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Atom,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudDownload,
  FlaskConical,
  ScanLine,
  Settings,
  X,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  QuizStats,
  SavedScanRecord,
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
import { LabWorkspace } from './components/LabWorkspace';
import { IsomersWorkspace } from './components/IsomersWorkspace';
import { ScannerWorkspace } from './components/ScannerWorkspace';
import { ToolkitWorkspace } from './components/ToolkitWorkspace';
import { SettingsAuthModal } from './components/SettingsAuthModal';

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
        <div className="min-h-screen bg-[#070B14] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 rounded-xl bg-[#0D1322] border border-[#FB7185]/60 space-y-3">
            <h1 className="font-display text-lg font-semibold text-[#FB7185]">
              StereoLab 3D encountered an error
            </h1>
            <p className="text-xs text-[#94A3B8] font-mono-tabular break-words">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#070B14] text-xs font-semibold"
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
  { id: 'lab', label: '3D Lab', shortLabel: '3D Lab', icon: Atom },
  { id: 'isomers', label: 'Isomers & Library', shortLabel: 'Isomers', icon: FlaskConical },
  { id: 'scan', label: 'AI Structure Scan', shortLabel: 'AI Scan', icon: ScanLine },
  { id: 'toolkit', label: 'JEE Toolkit', shortLabel: 'Toolkit', icon: BookOpen },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>('lab');
  const [railCollapsed, setRailCollapsed] = useState(false);

  // Active 3D Lab molecule + Undo/Redo history stack
  const [history, setHistory] = useState<Molecule3D[]>([LACTIC_ACID_R]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const activeMolecule = history[historyIdx] ?? LACTIC_ACID_R;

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

  // Boot: load local IndexedDB state & subscribe to Firebase Auth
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

  // Debounced auto-backup to Google Drive appDataFolder whenever study data updates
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

  // Molecule editor history handlers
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

  // IndexedDB CRUD + debounced Drive backup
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

  // Google Sign-In & Cloud Backup Check on login
  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { user: signedInUser, accessToken } = await signInWithGoogleDrive();
      setUser(signedInUser);
      setHasDriveToken(Boolean(accessToken));
      setTokenExpired(false);

      // Automatically check appDataFolder for an existing cloud backup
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
      <div className="h-screen w-screen overflow-hidden flex flex-col lg:flex-row bg-[#070B14] text-[#F1F5F9]">
        {/* Desktop Collapsible Left NavigationRail (>= 1024px) */}
        <aside
          aria-label="Primary navigation"
          className={`hidden lg:flex flex-col shrink-0 bg-[#0D1322] border-r border-[#283757] transition-all duration-200 ${
            railCollapsed ? 'w-[70px]' : 'w-[228px]'
          }`}
        >
          {/* Brand Row */}
          <div className="h-14 px-3.5 border-b border-[#283757] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveModule('lab')}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-[#131B2E] border border-[#38BDF8] flex items-center justify-center shrink-0">
                <Atom className="w-4 h-4 text-[#38BDF8]" />
              </div>
              {!railCollapsed && (
                <span className="font-display text-base font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap">
                  StereoLab 3D
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setRailCollapsed((v) => !v)}
              aria-label={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1 rounded-md text-[#64748B] hover:text-[#F1F5F9] hover:bg-[#19243B]"
            >
              {railCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 p-2.5 space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeModule === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveModule(id)}
                  title={railCollapsed ? label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#19243B] text-[#38BDF8] border border-[#38BDF8]/50'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#131B2E] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!railCollapsed && <span className="truncate">{label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Bottom Cloud Sync / Account Trigger */}
          <div className="p-2.5 border-t border-[#283757]">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#131B2E] hover:bg-[#19243B] border border-[#283757] hover:border-[#38BDF8]/60 text-left transition-colors"
            >
              <Cloud
                className={`w-4 h-4 shrink-0 ${
                  tokenExpired
                    ? 'text-[#FBBF24]'
                    : user && hasDriveToken
                      ? 'text-[#34D399]'
                      : 'text-[#38BDF8]'
                }`}
              />
              {!railCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#F1F5F9] truncate">
                    {user ? user.displayName || 'Google Connected' : 'Sign In & Backup'}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">
                    {tokenExpired
                      ? 'Token expired — reconnect'
                      : lastBackedUpAt
                        ? 'Drive synced'
                        : 'Local IndexedDB'}
                  </p>
                </div>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile Compact Top Header (< 1024px) */}
        <header className="lg:hidden shrink-0 h-12 px-3.5 bg-[#0D1322] border-b border-[#283757] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveModule('lab')}
            className="flex items-center gap-2"
          >
            <Atom className="w-4 h-4 text-[#38BDF8]" />
            <span className="font-display text-sm font-bold text-[#F1F5F9] whitespace-nowrap">
              StereoLab 3D
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="px-2.5 py-1.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs font-medium text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{user ? 'Sync' : 'Sign In'}</span>
          </button>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* One-Tap Cloud Restore Prompt Banner (shown on new device / cleared browser login) */}
          {availableRestorePrompt && (
            <div className="shrink-0 bg-[#19243B] border-b border-[#38BDF8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#F1F5F9]">
                <CloudDownload className="w-4 h-4 text-[#38BDF8] shrink-0" />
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
                  className="px-3 py-1 rounded-md bg-[#38BDF8] text-[#070B14] text-xs font-semibold"
                >
                  Review & Restore Cloud Backup
                </button>
                <button
                  type="button"
                  onClick={() => setAvailableRestorePrompt(null)}
                  aria-label="Dismiss restore prompt"
                  className="p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Active Module View */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeModule === 'lab' && (
              <LabWorkspace
                molecule={activeMolecule}
                onChangeMolecule={handleChangeMolecule}
                onUndo={() => setHistoryIdx((i) => Math.max(0, i - 1))}
                onRedo={() =>
                  setHistoryIdx((i) => Math.min(history.length - 1, i + 1))
                }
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
              />
            )}
          </div>
        </main>

        {/* Mobile Bottom 4-Tab Navigation Bar (< 1024px) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden shrink-0 h-14 bg-[#0D1322] border-t border-[#283757] grid grid-cols-4"
        >
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const active = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveModule(id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{shortLabel}</span>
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
