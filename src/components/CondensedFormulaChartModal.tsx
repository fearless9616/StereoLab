import React, { useMemo, useState } from 'react';
import {
  Atom,
  GitBranch,
  Search,
  Sparkles,
  TableProperties,
  X,
} from 'lucide-react';
import type { Molecule3D } from '../types/chemistry';
import type { MolecularRenderStyle } from './MolecularViewport3D';
import {
  CONDENSED_FORMULA_CHART,
  type CondensedChartEntry,
  type CondensedFormulaReport,
} from '../chemistry/condensedFormula';
import { ALL_PRESET_MAP } from '../chemistry/presets';

interface CondensedFormulaChartModalProps {
  open: boolean;
  onClose: () => void;
  activeMolecule: Molecule3D;
  activeFormula: string;
  activeReport: CondensedFormulaReport;
  onLoadMolecule: (mol: Molecule3D, style?: MolecularRenderStyle) => void;
}

const CATEGORIES: Array<'All' | CondensedChartEntry['category']> = [
  'All',
  'Alkanes & Rings',
  'Alkenes & Allenes',
  'Alkynes & Aromatics',
  'Alcohols & Acids',
  'Carbonyls & Tautomers',
  'Haloalkanes & Stereo',
];

export const CondensedFormulaChartModal: React.FC<CondensedFormulaChartModalProps> = ({
  open,
  onClose,
  activeMolecule,
  activeFormula,
  activeReport,
  onLoadMolecule,
}) => {
  const [category, setCategory] = useState<'All' | CondensedChartEntry['category']>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CONDENSED_FORMULA_CHART.filter((row) => {
      if (category !== 'All' && row.category !== category) return false;
      if (!q) return true;
      return (
        row.commonName.toLowerCase().includes(q) ||
        row.iupacName.toLowerCase().includes(q) ||
        row.condensedFormula.toLowerCase().includes(q) ||
        row.molecularFormula.toLowerCase().includes(q) ||
        row.jeeNote.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  if (!open) return null;

  const handleSelectEntry = (entry: CondensedChartEntry, style: MolecularRenderStyle) => {
    const preset = ALL_PRESET_MAP[entry.presetId];
    if (preset) {
      onLoadMolecule({ ...preset }, style);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Condensed Formula and 3D Bond-Line Reference Chart"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[#6D4AFF] dark:text-[#A78BFA]">
              <TableProperties className="w-4 h-4 shrink-0" />
              <span className="text-[11px] font-mono-tabular font-semibold uppercase tracking-wider">
                JEE Organic Reference
              </span>
            </div>
            <h2 className="font-display text-base sm:text-xl font-bold text-[var(--text-primary)] mt-0.5">
              Condensed Formula & 3D Bond-Line Chart
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chart"
            className="w-9 h-9 rounded-full bg-[var(--bg-surface-muted)] hover:bg-rose-500/15 hover:text-rose-500 border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active 3D Molecule Live Breakdown Banner */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[var(--bg-surface-muted)] border-b border-[var(--border-hairline)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                Active 3D Structure · {activeMolecule.commonName}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono-tabular text-base sm:text-lg font-bold text-[#6D4AFF] dark:text-[#38BDF8]">
                  {activeReport.condensedFormula}
                </span>
                <span className="font-mono-tabular text-xs text-[var(--text-secondary)] whitespace-nowrap">
                  Formula {activeFormula} · {activeReport.sigmaBonds} σ · {activeReport.piBonds} π
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {activeReport.bondLineSummary}
              </p>
            </div>

            {activeReport.groupBreakdown.length > 0 && (
              <div className="flex flex-wrap gap-1.5 md:max-w-sm md:justify-end">
                {activeReport.groupBreakdown.slice(0, 5).map((g) => (
                  <span
                    key={`${g.unit}-${g.hybridization}`}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono-tabular text-[11px] text-[var(--text-primary)] whitespace-nowrap"
                  >
                    {g.count}× <strong>{g.unit}</strong>{' '}
                    <span className="text-[var(--text-muted)]">({g.hybridization})</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Search & Category Filter Strip */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-[var(--border-hairline)] space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by compound, condensed formula (e.g., CH₃–CH=CH–CH₃, COOH), or JEE rule..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7C5CFF] text-white'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Body: Desktop/Tablet Table + Mobile Card Stack */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No matching compounds found
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Try clearing the search query or switching to All categories.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Table View */}
              <div className="hidden md:block overflow-x-auto rounded-2xl border border-[var(--border-hairline)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Compound</th>
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Condensed Formula</th>
                      <th className="py-2.5 px-3.5 whitespace-nowrap">Molecular & Hybrid</th>
                      <th className="py-2.5 px-3.5">Bond-Line & JEE Note</th>
                      <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Load in 3D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                    {filtered.map((entry) => {
                      const isLoaded = activeMolecule.id === entry.presetId;
                      return (
                        <tr
                          key={entry.id}
                          className={`transition-colors ${
                            isLoaded
                              ? 'bg-[#7C5CFF]/8'
                              : 'hover:bg-[var(--bg-surface-muted)]/60'
                          }`}
                        >
                          <td className="py-3 px-3.5 align-top">
                            <p className="font-display font-bold text-[var(--text-primary)] whitespace-nowrap">
                              {entry.commonName}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                              {entry.iupacName}
                            </p>
                          </td>
                          <td className="py-3 px-3.5 align-top">
                            <span className="font-mono-tabular font-bold text-xs text-[#6D4AFF] dark:text-[#38BDF8] whitespace-nowrap">
                              {entry.condensedFormula}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 align-top whitespace-nowrap">
                            <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                              {entry.molecularFormula}
                            </p>
                            <p className="font-mono-tabular text-[11px] text-[var(--text-muted)] mt-0.5">
                              {entry.hybridization}
                            </p>
                          </td>
                          <td className="py-3 px-3.5 align-top max-w-xs">
                            <p className="text-[11px] font-medium text-[var(--text-primary)]">
                              {entry.bondLineCue}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                              {entry.jeeNote}
                            </p>
                          </td>
                          <td className="py-3 px-3.5 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSelectEntry(entry, 'bond-line')}
                                className="px-2.5 py-1.5 rounded-lg bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <GitBranch className="w-3 h-3" />
                                <span>Bond-Line</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectEntry(entry, 'ball-and-stick')}
                                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[#38BDF8] border border-[var(--border-hairline)] text-[var(--text-primary)] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Atom className="w-3 h-3 text-[#38BDF8]" />
                                <span>3D Ball</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack View */}
              <div className="md:hidden space-y-3">
                {filtered.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {entry.commonName}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {entry.iupacName}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-[var(--text-primary)] shrink-0">
                        {entry.molecularFormula}
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                      <p className="font-mono-tabular text-xs font-bold text-[#6D4AFF] dark:text-[#38BDF8]">
                        {entry.condensedFormula}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {entry.hybridization} · {entry.bondLineCue}
                      </p>
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#7C5CFF] shrink-0 mt-0.5" />
                      <span>{entry.jeeNote}</span>
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSelectEntry(entry, 'bond-line')}
                        className="py-2 rounded-xl bg-[#7C5CFF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>Bond-Line 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectEntry(entry, 'ball-and-stick')}
                        className="py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Atom className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>Ball & Stick</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
