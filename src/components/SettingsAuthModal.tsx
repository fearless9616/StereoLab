import React, { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Download,
  HardDrive,
  LogOut,
  Share2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';

interface SettingsAuthModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  lastExportedAt: string | null;
  onShareJsonBackup: () => Promise<string>;
  onDownloadJsonBackup: () => Promise<string>;
  onImportJsonFile: (file: File) => Promise<void>;
  localCounts: { molecules: number; scans: number; quizAnswered: number };
}

const HERO_BANNER_SRC = '/src/assets/images/stereolab_orbital_banner_1796905026595.jpg';

export const SettingsAuthModal: React.FC<SettingsAuthModalProps> = ({
  open,
  onClose,
  user,
  authLoading,
  authError,
  onGoogleSignIn,
  onSignOut,
  lastExportedAt,
  onShareJsonBackup,
  onDownloadJsonBackup,
  onImportJsonFile,
  localCounts,
}) => {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleShare = async () => {
    setBusy(true);
    setBackupError(null);
    try {
      const msg = await onShareJsonBackup();
      setBackupFeedback(msg);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Unable to share backup JSON.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    setBusy(true);
    setBackupError(null);
    try {
      const msg = await onDownloadJsonBackup();
      setBackupFeedback(msg);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Unable to export backup JSON.');
    } finally {
      setBusy(false);
    }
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
            aria-label="Close account and backup settings"
            className="absolute top-3.5 right-3.5 p-2 rounded-full bg-black/55 border border-white/15 text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3.5 left-5 right-5">
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-[#F8FAFC]"
            >
              Account, IndexedDB Vault & JSON Backup
            </h2>
            <p className="text-xs text-[#A6B1CC]">
              Study data stays 100% local in IndexedDB with portable Web Share JSON backups.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Standard Firebase Google Sign-In Section (openid, email, profile only) */}
          <section className="space-y-3">
            {user ? (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-[#34D399] shrink-0" />
                    <span>{user.displayName || 'Signed in with Google'}</span>
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">{user.email}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Standard Firebase Auth (openid, email, profile) · Session logged to Firestore
                  </p>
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
                    Sign in with Google
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Uses standard Firebase Auth (openid, email, profile only — zero cloud drive permissions).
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
          </section>

          {/* Local IndexedDB + Manual JSON Export / Web Share / Import */}
          <section className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-teal-500 dark:text-[#2DD4BF]" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  IndexedDB Storage & Portable JSON Backup
                </h3>
              </div>
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                {localCounts.molecules} mols · {localCounts.scans} scans · {localCounts.quizAnswered} quiz
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              All saved molecules, AI camera scans, and quiz stats are stored privately on this device in IndexedDB. Use{' '}
              <strong className="text-[var(--text-primary)]">Share Backup</strong> to send your JSON archive directly to Google Drive, Gmail, or Files via the system share sheet, or download/import it anytime offline.
            </p>

            <p className="text-xs text-[var(--text-secondary)]">
              Last exported:{' '}
              <span className="font-mono-tabular text-[var(--text-primary)]">
                {lastExportedAt ? new Date(lastExportedAt).toLocaleString() : 'Not exported yet'}
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleShare()}
                className="px-4 py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-45 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Backup (Drive / Gmail)</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDownload()}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-45 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-teal-500 dark:text-[#2DD4BF]" />
                <span>Download JSON</span>
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setBackupError(null);
                  try {
                    await onImportJsonFile(f);
                    setBackupFeedback('Backup JSON imported into IndexedDB successfully.');
                  } catch (err) {
                    setBackupError(
                      err instanceof Error ? err.message : 'Failed to parse backup JSON.',
                    );
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => importInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-45 transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-[#7C5CFF]" />
                <span>Import JSON</span>
              </button>
            </div>

            {backupFeedback && (
              <p className="text-xs text-emerald-600 dark:text-[#34D399] font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{backupFeedback}</span>
              </p>
            )}
            {backupError && (
              <p className="text-xs text-rose-500 dark:text-[#FB7185] font-medium">{backupError}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
