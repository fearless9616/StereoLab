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

  // Explicit user confirmation dialogs for mutating Google Drive / local overwrite operations
  const [confirmOverwriteDrive, setConfirmOverwriteDrive] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<DriveBackupSummary | null>(null);
  const [restoreCheckMsg, setRestoreCheckMsg] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleCheckRestore = async () => {
    setRestoreCheckMsg(null);
    const found = await onCheckCloudBackup();
    if (!found) {
      setRestoreCheckMsg('No stereolab-backup.json file found in your Google Drive appDataFolder yet.');
      return;
    }
    setPendingRestore(found);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 bg-[#070B14]/85 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0D1322] border border-[#283757]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Dark-Lab Orbital Banner */}
        <div className="relative h-36 bg-[#070B14] border-b border-[#283757] overflow-hidden">
          {!heroImgFailed ? (
            <img
              src={HERO_BANNER_SRC}
              alt="StereoLab 3D dark precision molecular orbital laboratory"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover opacity-80"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#070B14] via-[#131B2E] to-[#19243B]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1322] via-[#0D1322]/45 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings and cloud backup modal"
            className="absolute top-3 right-3 p-1.5 rounded-lg bg-[#0D1322]/90 border border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-5 right-5">
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-semibold text-[#F1F5F9]"
            >
              Account, Local IndexedDB & Google Drive Backup
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Study data stays 100% local in IndexedDB with private Google Drive appDataFolder sync.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Google Sign-In Section */}
          <section className="space-y-3">
            {user ? (
              <div className="p-3.5 rounded-xl bg-[#131B2E] border border-[#283757] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F1F5F9] truncate">
                    {user.displayName || 'Signed in with Google'}
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="px-3 py-1.5 rounded-lg bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] text-xs font-medium text-[#FB7185] flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#F1F5F9]">
                    Sign in to enable Google Drive Backup
                  </p>
                  <p className="text-xs text-[#94A3B8]">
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
              <p className="text-xs text-[#FB7185] bg-[#FB7185]/10 border border-[#FB7185]/40 rounded-lg p-2.5">
                {authError}
              </p>
            )}

            {/* Token Expired Re-Auth Notice */}
            {user && (tokenExpired || !hasDriveToken) && (
              <div className="p-3 rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/40 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FBBF24]">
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
                  className="px-2.5 py-1 rounded-md bg-[#FBBF24] text-[#070B14] font-semibold whitespace-nowrap"
                >
                  Reconnect Drive
                </button>
              </div>
            )}
          </section>

          {/* Google Drive Automatic Backup Controls */}
          <section className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#38BDF8]" />
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  Google Drive Private Backup (appDataFolder)
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoBackupEnabled}
                  onChange={(e) => void onToggleAutoBackup(e.target.checked)}
                  className="accent-[#38BDF8] w-4 h-4"
                />
                <span>Auto-backup</span>
              </label>
            </div>

            <p className="text-xs text-[#94A3B8]">
              Last backed up:{' '}
              <span className="font-mono-tabular text-[#F1F5F9]">
                {lastBackedUpAt ? new Date(lastBackedUpAt).toLocaleString() : 'Not backed up yet'}
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!user || !hasDriveToken || backupBusy}
                onClick={() => setConfirmOverwriteDrive(true)}
                className="px-3.5 py-2 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45"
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
                className="px-3.5 py-2 rounded-lg bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] text-xs font-medium text-[#F1F5F9] flex items-center gap-1.5 disabled:opacity-45"
              >
                <CloudDownload className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Restore Cloud Backup</span>
              </button>
            </div>

            {backupStatusMessage && (
              <p className="text-xs text-[#34D399]">{backupStatusMessage}</p>
            )}
            {restoreCheckMsg && (
              <p className="text-xs text-[#94A3B8]">{restoreCheckMsg}</p>
            )}

            {/* Confirmation Dialog: Backup Now (overwrite existing stereolab-backup.json) */}
            {confirmOverwriteDrive && (
              <div className="p-3.5 rounded-lg bg-[#0D1322] border border-[#38BDF8] space-y-2.5 text-xs">
                <p className="font-semibold text-[#F1F5F9]">
                  Confirm Google Drive Backup Update
                </p>
                <p className="text-[#94A3B8]">
                  Upload and overwrite <span className="font-mono-tabular text-[#38BDF8]">stereolab-backup.json</span> in your private Google Drive appDataFolder with {localCounts.molecules} saved molecule(s), {localCounts.scans} scan(s), and {localCounts.quizAnswered} quiz record(s)?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setConfirmOverwriteDrive(false);
                      await onBackupNowConfirmed();
                    }}
                    className="px-3 py-1.5 rounded-md bg-[#38BDF8] text-[#070B14] font-semibold"
                  >
                    Confirm Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmOverwriteDrive(false)}
                    className="px-3 py-1.5 rounded-md bg-[#131B2E] border border-[#283757] text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Confirmation Dialog: Restore Cloud Backup */}
            {pendingRestore && (
              <div className="p-3.5 rounded-lg bg-[#0D1322] border border-[#FBBF24] space-y-2.5 text-xs">
                <p className="font-semibold text-[#FBBF24]">
                  Confirm Restore from Google Drive
                </p>
                <p className="text-[#94A3B8]">
                  Found backup from {new Date(pendingRestore.modifiedTime).toLocaleString()} containing{' '}
                  <strong className="text-[#F1F5F9]">{pendingRestore.payload.molecules.length}</strong> molecule(s),{' '}
                  <strong className="text-[#F1F5F9]">{pendingRestore.payload.scans.length}</strong> scan(s), and{' '}
                  <strong className="text-[#F1F5F9]">{pendingRestore.payload.quizStats.totalAnswered}</strong> quiz answer(s). Restoring will replace your current local IndexedDB data.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const target = pendingRestore;
                      setPendingRestore(null);
                      await onRestoreCloudBackupConfirmed(target);
                    }}
                    className="px-3 py-1.5 rounded-md bg-[#FBBF24] text-[#070B14] font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Confirm Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="px-3 py-1.5 rounded-md bg-[#131B2E] border border-[#283757] text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Local IndexedDB + Offline Manual JSON Export / Import */}
          <section className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#2DD4BF]" />
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  Offline JSON Export / Import
                </h3>
              </div>
              <span className="font-mono-tabular text-xs text-[#94A3B8]">
                {localCounts.molecules} mols · {localCounts.scans} scans
              </span>
            </div>

            <p className="text-xs text-[#94A3B8]">
              Export or restore your local IndexedDB study library as a portable JSON archive anytime without an internet connection.
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="px-3.5 py-2 rounded-lg bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] text-xs font-medium text-[#F1F5F9] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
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
                className="px-3.5 py-2 rounded-lg bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] text-xs font-medium text-[#F1F5F9] flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Import JSON Backup</span>
              </button>
            </div>

            {importMsg && <p className="text-xs text-[#2DD4BF]">{importMsg}</p>}
          </section>
        </div>
      </div>
    </div>
  );
};
