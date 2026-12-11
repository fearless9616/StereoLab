import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDIO_THEMES,
  computeContrastRatio,
  resolveStudioTheme,
} from './studioThemes.ts';

describe('studioThemes multi-theme system', () => {
  it('provides 5 distinct curated themes covering both dark and light modes', () => {
    assert.equal(STUDIO_THEMES.length, 5);
    const ids = new Set(STUDIO_THEMES.map((t) => t.id));
    assert.equal(ids.size, 5);
    const darkCount = STUDIO_THEMES.filter((t) => t.mode === 'dark').length;
    const lightCount = STUDIO_THEMES.filter((t) => t.mode === 'light').length;
    assert.ok(darkCount >= 2, 'should include multiple dark themes');
    assert.ok(lightCount >= 2, 'should include multiple light themes');
  });

  it('migrates legacy dark/light keys cleanly and falls back to Obsidian Cobalt', () => {
    assert.equal(resolveStudioTheme('dark').id, 'obsidian-cobalt');
    assert.equal(resolveStudioTheme('light').id, 'alabaster-lab');
    assert.equal(resolveStudioTheme('emerald-quantum').id, 'emerald-quantum');
    assert.equal(resolveStudioTheme('unknown-theme').id, 'obsidian-cobalt');
    assert.equal(resolveStudioTheme(null).id, 'obsidian-cobalt');
  });

  it('meets WCAG AA contrast (>= 4.5:1) for text and primary CTA buttons across all 5 themes', () => {
    for (const theme of STUDIO_THEMES) {
      const textOnCanvas = computeContrastRatio(
        theme.cssVars['--text-primary'],
        theme.cssVars['--bg-canvas'],
      );
      const textOnSurface = computeContrastRatio(
        theme.cssVars['--text-primary'],
        theme.cssVars['--bg-surface'],
      );
      const ctaContrast = computeContrastRatio(
        theme.cssVars['--accent-contrast'],
        theme.cssVars['--accent-primary'],
      );
      assert.ok(
        textOnCanvas >= 7.0,
        `${theme.id} text-on-canvas contrast (${textOnCanvas.toFixed(2)}) should be >= 7.0`,
      );
      assert.ok(
        textOnSurface >= 7.0,
        `${theme.id} text-on-surface contrast (${textOnSurface.toFixed(2)}) should be >= 7.0`,
      );
      assert.ok(
        ctaContrast >= 4.5,
        `${theme.id} CTA contrast (${ctaContrast.toFixed(2)}) should be >= 4.5`,
      );
    }
  });
});
