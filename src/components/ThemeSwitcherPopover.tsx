import React, { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import {
  STUDIO_THEMES,
  type StudioThemeId,
  type StudioThemePalette,
} from '../theme/studioThemes';

interface ThemeSwitcherPopoverProps {
  activeTheme: StudioThemePalette;
  onSelectTheme: (id: StudioThemeId) => void;
}

export const ThemeSwitcherPopover: React.FC<ThemeSwitcherPopoverProps> = ({
  activeTheme,
  onSelectTheme,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleQuickFlipLightDark = () => {
    const targetId: StudioThemeId =
      activeTheme.mode === 'dark' ? 'alabaster-lab' : 'obsidian-cobalt';
    onSelectTheme(targetId);
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="theme-switcher-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Studio Theme: ${activeTheme.name}`}
        title="Explore Studio Themes & Palettes"
        className="h-9 px-2.5 sm:px-3 rounded-xl bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span className="flex items-center -space-x-1" aria-hidden="true">
          <span
            className="w-2.5 h-2.5 rounded-full ring-1 ring-black/20"
            style={{ backgroundColor: activeTheme.swatches[2] }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full ring-1 ring-black/20"
            style={{ backgroundColor: activeTheme.swatches[3] }}
          />
        </span>
        <span className="hidden sm:inline">{activeTheme.shortName}</span>
        <Palette className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Choose a StereoLab 3D studio theme"
          data-testid="theme-switcher-menu"
          className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[332px] max-w-[calc(100vw-24px)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl p-3 z-50 space-y-2.5"
        >
          <div className="flex items-center justify-between px-1">
            <div>
              <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                Studio Themes
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                5 calibrated dark &amp; daylight chemistry palettes
              </p>
            </div>
            <button
              type="button"
              onClick={handleQuickFlipLightDark}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              {activeTheme.mode === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Daylight</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Darkroom</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-1.5">
            {STUDIO_THEMES.map((theme) => {
              const selected = theme.id === activeTheme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-testid={`theme-option-${theme.id}`}
                  onClick={() => {
                    onSelectTheme(theme.id);
                    setOpen(false);
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                >
                  {/* Mini Studio Swatch Card */}
                  <div
                    className="w-11 h-9 rounded-lg border border-black/15 shrink-0 p-1.5 flex flex-col justify-between overflow-hidden"
                    style={{ backgroundColor: theme.swatches[0] }}
                    aria-hidden="true"
                  >
                    <div
                      className="h-2.5 rounded-[3px] w-full flex items-center gap-0.5 px-1"
                      style={{ backgroundColor: theme.swatches[1] }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.swatches[2] }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.swatches[3] }}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span
                        className="h-1.5 flex-1 rounded-full"
                        style={{ backgroundColor: theme.swatches[2] }}
                      />
                      <span
                        className="h-1.5 w-2.5 rounded-full"
                        style={{ backgroundColor: theme.swatches[4] }}
                      />
                    </div>
                  </div>

                  {/* Theme Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-xs font-bold text-[var(--text-primary)] truncate">
                        {theme.name}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                        · {theme.mode === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-snug truncate mt-0.5">
                      {theme.character}
                    </p>
                  </div>

                  {selected && (
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-contrast)',
                      }}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
