import React, { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  HardDrive,
  Loader2,
  LogOut,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { DriveBackupSummary } from '../services/driveBackup';

interface SettingsAuthModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  hasDriveToken: boolean;
  tokenExpired: boolean;
  authLoading: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  lastBackedUpAt: string | null;
  autoBackupEnabled: boolean;
  onToggleAutoBackup: (enabled: boolean) => Promise<void>;
  backupBusy: boolean;
  backupStatusMessage: string | null;
  onBackupNowConfirmed: () => Promise<void>;
  onCheckCloudBackup: () => Promise<DriveBackupSummary | null>;
  onRestoreCloudBackupConfirmed: (summary: DriveBackupSummary) => Promise<void>;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => Promise<void>;
  localCounts: { molecules: number; scans: number; quizAnswered: number };
}

const HERO_BANNER_SRC = '/src/assets/images/stereolab_orbital_banner_1796905026595.jpg';

export const SettingsAuthModal: React.FC<SettingsAuthModalProps> = ({
  open,
  onClose,
  user,
  hasDriveToken,
  tokenExpired,
  authLoading,
  authError,
  onGoogleSignIn,
  onSignOut,
  lastBackedUpAt,
  autoBackupEnabled,
  onToggleAutoBackup,
  backupBusy,
  backupStatusMessage,
  onBackupNowConfirmed,
  onCheckCloudBackup,
  onRestoreCloudBackupConfirmed,
  onExportJson,
  onImportJsonFile,
  localCounts,
}) => {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [confirmOverwriteDrive, setConfirmOverwriteDrive] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<DriveBackupSummary | null>(null);
  const [restoreCheckMsg, setRestoreCheckMsg] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleCheckRestore = async () => {
    setRestoreCheckMsg(null);
    const found = await onCheckCloudBackup();
    if (!found) {
      setRestoreCheckMsg(
        'No stereolab-backup.json file found in your Google Drive appDataFolder yet.',
      );
      return;
    }
    setPendingRestore(found);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Dark-Lab Orbital Banner */}
        <div className="relative h-36 bg-[#090A14] border-b border-[var(--border-hairline)] overflow-hidden">
          {!heroImgFailed ? (
            <img
              src={HERO_BANNER_SRC}
              alt="StereoLab 3D molecular orbital studio"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover opacity-85"
            />
          ) : (
            <div className="w-full h-full ios-hero-glow" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A14] via-[#090A14]/45 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings and cloud backup modal"
            className="absolute top-3.5 right-3.5 p-2 rounded-full bg-black/55 border border-white/15 text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3.5 left-5 right-5">
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-[#F8FAFC]"
            >
              Account, Local IndexedDB & Google Drive Backup
            </h2>
            <p className="text-xs text-[#A6B1CC]">
              Study data stays 100% local in IndexedDB with private Google Drive appDataFolder sync.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Google Sign-In Section */}
          <section className="space-y-3">
            {user ? (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {user.displayName || 'Signed in with Google'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="px-3.5 py-1.5 rounded-full bg-rose-500/12 border border-rose-500/40 text-xs font-semibold text-rose-500 dark:text-[#FB7185] flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Sign in to enable Google Drive Backup
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Backs up your saved compounds, scans & quiz progress privately to appDataFolder.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void onGoogleSignIn()}
                  className="gsi-material-button shrink-0"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-4 h-4 block"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                    </div>
                    <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
                  </div>
                </button>
              </div>
            )}

            {authError && (
              <p className="text-xs text-rose-500 dark:text-[#FB7185] bg-rose-500/10 border border-rose-500/40 rounded-2xl p-3">
                {authError}
              </p>
            )}

            {user && (tokenExpired || !hasDriveToken) && (
              <div className="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-700 dark:text-[#FBBF24]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {tokenExpired
                      ? 'Google Drive access token expired (401). Re-authenticate to resume auto-backup.'
                      : 'Session restored. Re-authenticate with Google once to activate Drive backup for this tab.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void onGoogleSignIn()}
                  className="px-3 py-1.5 rounded-full bg-amber-500 text-black font-semibold whitespace-nowrap"
                >
                  Reconnect Drive
                </button>
              </div>
            )}
          </section>

          {/* Google Drive Automatic Backup Controls */}
          <section className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#7C5CFF]" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Google Drive Private Backup (appDataFolder)
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoBackupEnabled}
                  onChange={(e) => void onToggleAutoBackup(e.target.checked)}
                  className="accent-[#7C5CFF] w-4 h-4"
                />
                <span>Auto-backup</span>
              </label>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              Last backed up:{' '}
              <span className="font-mono-tabular text-[var(--text-primary)]">
                {lastBackedUpAt ? new Date(lastBackedUpAt).toLocaleString() : 'Not backed up yet'}
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!user || !hasDriveToken || backupBusy}
                onClick={() => setConfirmOverwriteDrive(true)}
                className="px-4 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45"
              >
                {backupBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                <span>Backup Now</span>
              </button>

              <button
                type="button"
                disabled={!user || !hasDriveToken || backupBusy}
                onClick={() => void handleCheckRestore()}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-45"
              >
                <CloudDownload className="w-3.5 h-3.5 text-[#7C5CFF]" />
                <span>Restore Cloud Backup</span>
              </button>
            </div>

            {backupStatusMessage && (
              <p className="text-xs text-emerald-600 dark:text-[#34D399] font-medium">
                {backupStatusMessage}
              </p>
            )}
            {restoreCheckMsg && (
              <p className="text-xs text-[var(--text-secondary)]">{restoreCheckMsg}</p>
            )}

            {confirmOverwriteDrive && (
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[#7C5CFF] space-y-2.5 text-xs">
                <p className="font-bold text-[var(--text-primary)]">
                  Confirm Google Drive Backup Update
                </p>
                <p className="text-[var(--text-secondary)]">
                  Upload and overwrite{' '}
                  <span className="font-mono-tabular text-[#6D4AFF] dark:text-[#A78BFA]">
                    stereolab-backup.json
                  </span>{' '}
                  in your private Google Drive appDataFolder with {localCounts.molecules} saved
                  molecule(s), {localCounts.scans} scan(s), and {localCounts.quizAnswered} quiz
                  record(s)?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setConfirmOverwriteDrive(false);
                      await onBackupNowConfirmed();
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] text-white font-semibold"
                  >
                    Confirm Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmOverwriteDrive(false)}
                    className="px-3.5 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {pendingRestore && (
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-amber-500 space-y-2.5 text-xs">
                <p className="font-bold text-amber-600 dark:text-[#FBBF24]">
                  Confirm Restore from Google Drive
                </p>
                <p className="text-[var(--text-secondary)]">
                  Found backup from {new Date(pendingRestore.modifiedTime).toLocaleString()}{' '}
                  containing{' '}
                  <strong className="text-[var(--text-primary)]">
                    {pendingRestore.payload.molecules.length}
                  </strong>{' '}
                  molecule(s),{' '}
                  <strong className="text-[var(--text-primary)]">
                    {pendingRestore.payload.scans.length}
                  </strong>{' '}
                  scan(s), and{' '}
                  <strong className="text-[var(--text-primary)]">
                    {pendingRestore.payload.quizStats.totalAnswered}
                  </strong>{' '}
                  quiz answer(s). Restoring will replace your current local IndexedDB data.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const target = pendingRestore;
                      setPendingRestore(null);
                      await onRestoreCloudBackupConfirmed(target);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-amber-500 text-black font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Confirm Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="px-3.5 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Local IndexedDB + Offline Manual JSON Export / Import */}
          <section className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-teal-500 dark:text-[#2DD4BF]" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Offline JSON Export / Import
                </h3>
              </div>
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                {localCounts.molecules} mols · {localCounts.scans} scans
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              Export or restore your local IndexedDB study library as a portable JSON archive anytime offline.
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-teal-500 dark:text-[#2DD4BF]" />
                <span>Export JSON Backup</span>
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    await onImportJsonFile(f);
                    setImportMsg('Backup JSON imported into IndexedDB successfully.');
                  } catch (err) {
                    setImportMsg(
                      err instanceof Error ? err.message : 'Failed to parse backup JSON.',
                    );
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-[#7C5CFF]" />
                <span>Import JSON Backup</span>
              </button>
            </div>

            {importMsg && (
              <p className="text-xs text-teal-600 dark:text-[#2DD4BF] font-medium">{importMsg}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
