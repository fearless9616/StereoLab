import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Cloud,
  Database,
  Download,
  FlaskConical,
  Globe,
  Layers,
  Loader2,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  IsomerCategory,
  Molecule3D,
  SavedScanRecord,
} from '../types/chemistry';
import { ISOMER_FAMILIES } from '../chemistry/presets';
import { analyzeLocalStereochemistry, centerAtoms } from '../chemistry/engine';
import {
  fetchPubChemByCid,
  fetchPubChemCompound,
  PUBCHEM_SUGGESTIONS,
} from '../services/pubchem';
import { MolecularViewport3D } from './MolecularViewport3D';

interface IsomersWorkspaceProps {
  savedMolecules: Molecule3D[];
  savedScans: SavedScanRecord[];
  onOpenInLab: (molecule: Molecule3D) => void;
  onSaveMolecule: (molecule: Molecule3D) => Promise<void>;
  onDeleteMolecule: (id: string) => Promise<void>;
  onDeleteScan: (id: string) => Promise<void>;
  onOpenSettings: () => void;
  lastBackedUpAt: string | null;
  initialPubChemQuery?: string | null;
  onConsumeInitialQuery?: () => void;
}

interface GeneratedIsomer {
  iupacName: string;
  commonName: string;
  category: string;
  keyDifference: string;
  molecule: Molecule3D;
}

const ALL_CATEGORIES: Array<'All' | IsomerCategory> = [
  'All',
  'Enantiomer',
  'Diastereomer',
  'E/Z Geometric',
  'Meso Compound',
  'Chain Isomer',
  'Position Isomer',
  'Functional Isomer',
  'Tautomer',
  'Conformer',
];

export const IsomersWorkspace: React.FC<IsomersWorkspaceProps> = ({
  savedMolecules,
  savedScans,
  onOpenInLab,
  onSaveMolecule,
  onDeleteMolecule,
  onDeleteScan,
  onOpenSettings,
  lastBackedUpAt,
  initialPubChemQuery,
  onConsumeInitialQuery,
}) => {
  const [subTab, setSubTab] = useState<'families' | 'pubchem' | 'vault'>('families');
  const [selectedFamilyId, setSelectedFamilyId] = useState(ISOMER_FAMILIES[0].id);
  const [categoryFilter, setCategoryFilter] = useState<'All' | IsomerCategory>('All');
  const [previewMolecule, setPreviewMolecule] = useState<Molecule3D>(
    ISOMER_FAMILIES[0].isomers[0].molecule,
  );
  const [showPlanesPreview, setShowPlanesPreview] = useState(true);

  // Live PubChem search state
  const [searchQuery, setSearchQuery] = useState('');
  const [pubchemLoading, setPubchemLoading] = useState(false);
  const [pubchemError, setPubchemError] = useState<string | null>(null);
  const [pubchemResult, setPubchemResult] = useState<Molecule3D | null>(null);

  // AI Dynamic Isomer Generator state
  const [aiIsomers, setAiIsomers] = useState<GeneratedIsomer[]>([]);
  const [aiIsomersLoading, setAiIsomersLoading] = useState(false);
  const [aiIsomersError, setAiIsomersError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const activeFamily = useMemo(
    () => ISOMER_FAMILIES.find((f) => f.id === selectedFamilyId) ?? ISOMER_FAMILIES[0],
    [selectedFamilyId],
  );

  const visibleFamilyIsomers = useMemo(() => {
    if (categoryFilter === 'All') return activeFamily.isomers;
    return activeFamily.isomers.filter((item) => item.category === categoryFilter);
  }, [activeFamily, categoryFilter]);

  const handlePubChemSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? searchQuery).trim();
    if (!q) return;
    setSearchQuery(q);
    setSubTab('pubchem');
    setPubchemLoading(true);
    setPubchemError(null);
    setAiIsomers([]);
    setAiIsomersError(null);
    try {
      const mol = await fetchPubChemCompound(q);
      setPubchemResult(mol);
    } catch (err) {
      setPubchemError(
        err instanceof Error ? err.message : 'Unable to fetch compound from PubChem.',
      );
    } finally {
      setPubchemLoading(false);
    }
  };

  const handleLoadPubChemCid = async (cid: number) => {
    setPubchemLoading(true);
    setPubchemError(null);
    try {
      const mol = await fetchPubChemByCid(cid);
      setPubchemResult(mol);
    } catch (err) {
      setPubchemError(
        err instanceof Error ? err.message : `Unable to load CID ${cid} from PubChem.`,
      );
    } finally {
      setPubchemLoading(false);
    }
  };

  // Support launching directly into PubChem from Home Dashboard search
  useEffect(() => {
    if (initialPubChemQuery && initialPubChemQuery.trim()) {
      const q = initialPubChemQuery.trim();
      onConsumeInitialQuery?.();
      void handlePubChemSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPubChemQuery]);

  const handleGenerateAiIsomers = async (sourceMol: Molecule3D) => {
    setAiIsomersLoading(true);
    setAiIsomersError(null);
    try {
      const res = await fetch('/api/gemini/generate-isomers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formula: sourceMol.formula,
          iupacName: sourceMol.iupacName,
          commonName: sourceMol.commonName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Isomer generation failed (${res.status})`);
      }
      const list = Array.isArray(data.isomers) ? data.isomers : [];
      const built: GeneratedIsomer[] = list.map((item: any, idx: number) => {
        const rawAtoms = (item.atoms || []).map((a: any, i: number) => ({
          id: typeof a.id === 'number' ? a.id : i,
          element: String(a.element || 'C'),
          x: Number(a.x) || 0,
          y: Number(a.y) || 0,
          z: Number(a.z) || 0,
          hybridization: a.element === 'H' ? ('NONE' as const) : ('SP3' as const),
        }));
        const bonds = (item.bonds || []).map((b: any) => ({
          fromId: Number(b.fromId),
          toId: Number(b.toId),
          order: (b.order === 3 ? 3 : b.order === 2 ? 2 : 1) as 1 | 2 | 3,
          stereo: 'NONE' as const,
        }));
        const centered = centerAtoms(rawAtoms);
        const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
        const mol: Molecule3D = {
          id: `ai_iso_${Date.now()}_${idx}`,
          iupacName: String(item.iupacName || `Isomer ${idx + 1}`),
          commonName: String(item.commonName || item.iupacName || 'Generated Isomer'),
          formula: summary.formula,
          molecularWeight: summary.molecularWeight,
          atoms: annotatedAtoms,
          bonds,
          opticalActivityHint: item.opticalActivityHint || summary.opticalActivity,
          source: 'ISOMER',
          description: String(item.keyDifference || ''),
        };
        return {
          iupacName: mol.iupacName,
          commonName: mol.commonName,
          category: String(item.category || 'Structural Isomer'),
          keyDifference: String(item.keyDifference || ''),
          molecule: mol,
        };
      });
      setAiIsomers(built);
    } catch (err) {
      setAiIsomersError(
        err instanceof Error ? err.message : 'Failed to generate AI isomers.',
      );
    } finally {
      setAiIsomersLoading(false);
    }
  };

  const handleSaveWithToast = async (mol: Molecule3D) => {
    await onSaveMolecule(mol);
    setSavedToast(`Saved ${mol.commonName} to Vault`);
    window.setTimeout(() => setSavedToast(null), 2400);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Sub-navigation bar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            Isomerism Explorer & Online Compound Library
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Curated JEE isomer families, live PubChem 3D conformers & stereoisomers, and local vault.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] overflow-x-auto max-w-full">
          {(
            [
              ['families', 'JEE Families', FlaskConical],
              ['pubchem', 'Live PubChem Library', Globe],
              ['vault', `Vault (${savedMolecules.length + savedScans.length})`, Database],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                subTab === id
                  ? 'bg-[#7C5CFF] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {savedToast && (
        <div className="shrink-0 bg-emerald-500/15 border-b border-emerald-500/40 px-4 py-2 text-xs text-emerald-600 dark:text-[#34D399] font-semibold">
          {savedToast}
        </div>
      )}

      {/* SUB-TAB 1: 6 CURATED JEE ISOMER FAMILIES */}
      {subTab === 'families' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Left Family & Isomer List */}
          <div className="w-full lg:w-[460px] xl:w-[500px] shrink-0 lg:overflow-y-auto p-4 space-y-4 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]/40">
            {/* 6 Family Selector Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              {ISOMER_FAMILIES.map((fam) => {
                const active = fam.id === activeFamily.id;
                return (
                  <button
                    key={fam.id}
                    type="button"
                    onClick={() => {
                      setSelectedFamilyId(fam.id);
                      setCategoryFilter('All');
                      setPreviewMolecule(fam.isomers[0].molecule);
                    }}
                    className={`p-3.5 rounded-[20px] border text-left transition-all ${
                      active
                        ? 'bg-[#7C5CFF]/12 border-[#7C5CFF] shadow-sm'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[#7C5CFF]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                        {fam.title}
                      </span>
                      <span className="font-mono-tabular text-[10px] font-semibold text-[#6D4AFF] dark:text-[#A78BFA] shrink-0">
                        {fam.formula}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 line-clamp-1">
                      {fam.topic}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Category filter strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {ALL_CATEGORIES.filter(
                (c) => c === 'All' || activeFamily.isomers.some((iso) => iso.category === c),
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                    categoryFilter === cat
                      ? 'bg-[#7C5CFF] text-white border-[#7C5CFF] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Family Overview */}
            <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <span className="text-[var(--text-primary)] font-bold">
                {activeFamily.classLevel}
              </span>
              {' · '}
              {activeFamily.summary}
            </div>

            {/* Isomer Cards */}
            <div className="space-y-3">
              {visibleFamilyIsomers.map((item) => {
                const selected = previewMolecule.id === item.molecule.id;
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-[22px] border transition-all ${
                      selected
                        ? 'bg-[#7C5CFF]/10 border-[#7C5CFF] shadow-sm'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewMolecule(item.molecule)}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {item.molecule.iupacName}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {item.molecule.commonName} ·{' '}
                          <span className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">
                            {item.category}
                          </span>
                        </p>
                      </button>
                      <span className="font-mono-tabular text-xs text-[var(--text-muted)] shrink-0">
                        {item.molecule.formula}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                      {item.keyDifference}
                    </p>

                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setPreviewMolecule(item.molecule)}
                        className="px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:border-[#7C5CFF]"
                      >
                        Preview 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInLab(item.molecule)}
                        className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <span>Open in 3D Lab</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Interactive 3D Isomer Preview Stage */}
          <div className="flex-1 flex flex-col min-h-[340px]">
            <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                  {previewMolecule.iupacName}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] font-mono-tabular">
                  {previewMolecule.commonName} · {previewMolecule.formula} ·{' '}
                  {previewMolecule.molecularWeight.toFixed(2)} g/mol
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-pressed={showPlanesPreview}
                  onClick={() => setShowPlanesPreview((v) => !v)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1 ${
                    showPlanesPreview
                      ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]/60 text-[#6D4AFF] dark:text-[#A78BFA]'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Planes</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveWithToast(previewMolecule)}
                  className="px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:border-[#7C5CFF] flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInLab(previewMolecule)}
                  className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1"
                >
                  <span>Open in 3D Lab</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[300px] bg-[#070B14]">
              <MolecularViewport3D
                molecule={previewMolecule}
                showOrbitals
                showHybridPlanes={showPlanesPreview}
                showChiral
                showSymmetry={Boolean(
                  previewMolecule.symmetryPlanes && previewMolecule.symmetryPlanes.length > 0,
                )}
                showHydrogens
                testId="isomer-preview-viewport"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: LIVE PUBCHEM LIBRARY + RELATED STEREOISOMERS + AI DYNAMIC ISOMER GENERATOR */}
      {subTab === 'pubchem' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* Search Bar & Quick Suggestion Chips */}
          <div className="ios-card p-5 space-y-3.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handlePubChemSearch();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <label htmlFor="pubchem-search-input" className="sr-only">
                Search PubChem by common or IUPAC name
              </label>
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="pubchem-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter any IUPAC or Common Name (e.g., Aspirin, Ibuprofen, 2-Butene, Tartaric Acid)..."
                  className="w-full h-11 pl-11 pr-4 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                />
              </div>
              <button
                type="submit"
                disabled={pubchemLoading || !searchQuery.trim()}
                className="h-11 px-6 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap shadow-sm"
              >
                {pubchemLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Fetch Structure & Isomers</span>
              </button>
            </form>

            {/* Quick-Search Suggestions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--text-muted)] mr-1">Popular compounds:</span>
              {PUBCHEM_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => void handlePubChemSearch(name)}
                  className="px-3 py-1 rounded-full bg-[var(--bg-surface-muted)] hover:bg-[#7C5CFF]/15 border border-[var(--border-hairline)] hover:border-[#7C5CFF]/60 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {name}
                </button>
              ))}
            </div>

            {pubchemError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
                {pubchemError}
              </div>
            )}
          </div>

          {/* Loaded PubChem 3D Preview & Full Descriptors */}
          {pubchemResult && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 rounded-[24px] overflow-hidden border border-[var(--border-hairline)] bg-[#070B14] min-h-[380px] shadow-md">
                  <MolecularViewport3D
                    molecule={pubchemResult}
                    showOrbitals
                    showHybridPlanes
                    showChiral
                    showHydrogens
                    testId="pubchem-3d-viewport"
                  />
                </div>

                <div className="lg:col-span-5 ios-card p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-[#6D4AFF] dark:text-[#A78BFA] font-bold">
                        Live PubChem 3D Conformer {pubchemResult.pubchemCid ? `· CID ${pubchemResult.pubchemCid}` : ''}
                      </p>
                      <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-1">
                        {pubchemResult.commonName}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 break-words">
                        IUPAC: {pubchemResult.iupacName}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                        <p className="text-[11px] text-[var(--text-muted)]">Formula</p>
                        <p className="font-mono-tabular text-sm font-bold text-[#6D4AFF] dark:text-[#A78BFA] mt-0.5">
                          {pubchemResult.formula}
                        </p>
                      </div>
                      <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                        <p className="text-[11px] text-[var(--text-muted)]">Molar Mass</p>
                        <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                          {pubchemResult.molecularWeight.toFixed(2)} g/mol
                        </p>
                      </div>
                      <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                        <p className="text-[11px] text-[var(--text-muted)]">Optical Activity</p>
                        <p className="text-xs font-bold text-emerald-600 dark:text-[#34D399] mt-0.5">
                          {pubchemResult.opticalActivityHint || 'Computed'}
                        </p>
                      </div>
                      <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                        <p className="text-[11px] text-[var(--text-muted)]">Polarity (TPSA / XLogP)</p>
                        <p className="font-mono-tabular text-xs font-bold text-[var(--text-primary)] mt-0.5">
                          {pubchemResult.tpsa !== null && pubchemResult.tpsa !== undefined
                            ? `${pubchemResult.tpsa} Å²`
                            : '—'}{' '}
                          ·{' '}
                          {pubchemResult.xlogp !== null && pubchemResult.xlogp !== undefined
                            ? `LogP ${pubchemResult.xlogp}`
                            : `${pubchemResult.atoms.length} atoms`}
                        </p>
                      </div>
                    </div>

                    {(pubchemResult.isomericSmiles || pubchemResult.canonicalSmiles) && (
                      <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                          <span>Isomeric SMILES</span>
                          {pubchemResult.hBondDonorCount !== null &&
                            pubchemResult.hBondAcceptorCount !== null && (
                              <span className="font-mono-tabular">
                                H-Donors {pubchemResult.hBondDonorCount} · Acceptors{' '}
                                {pubchemResult.hBondAcceptorCount}
                              </span>
                            )}
                        </div>
                        <p className="font-mono-tabular text-xs text-[var(--text-primary)] break-all">
                          {pubchemResult.isomericSmiles || pubchemResult.canonicalSmiles}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={() => onOpenInLab(pubchemResult)}
                      className="w-full py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <span>Open in 3D Lab</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveWithToast(pubchemResult)}
                        className="py-2 rounded-full bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save to Vault</span>
                      </button>
                      <button
                        type="button"
                        disabled={aiIsomersLoading}
                        onClick={() => handleGenerateAiIsomers(pubchemResult)}
                        className="py-2 rounded-full bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 border border-[#7C5CFF]/50 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        {aiIsomersLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>All Isomers (AI)</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* PubChem Related Stereoisomers (Same Connectivity) */}
              {pubchemResult.relatedPubChemIsomers &&
                pubchemResult.relatedPubChemIsomers.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      PubChem Related Stereoisomers (Same Connectivity)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {pubchemResult.relatedPubChemIsomers.map((rel) => (
                        <div
                          key={rel.cid}
                          className="ios-card p-4 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-display text-sm font-bold text-[var(--text-primary)] line-clamp-2">
                                {rel.title}
                              </p>
                              <span className="font-mono-tabular text-[11px] text-[#6D4AFF] dark:text-[#A78BFA] shrink-0">
                                CID {rel.cid}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                              {rel.iupacName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleLoadPubChemCid(rel.cid)}
                            className="self-start px-3.5 py-1.5 rounded-full bg-[var(--bg-surface-muted)] hover:bg-[#7C5CFF] hover:text-white border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
                          >
                            Load 3D Stereoisomer
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* AI Generated Isomers Section */}
          {aiIsomersError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
              {aiIsomersError}
            </div>
          )}

          {aiIsomers.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                AI-Generated Structural & Stereoisomers ({aiIsomers.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiIsomers.map((iso, i) => (
                  <div key={i} className="ios-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {iso.iupacName}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {iso.commonName} ·{' '}
                          <span className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">
                            {iso.category}
                          </span>
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-sky-600 dark:text-[#38BDF8]">
                        {iso.molecule.formula}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {iso.keyDifference}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPubchemResult(iso.molecule)}
                        className="px-3 py-1.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:border-[#7C5CFF]"
                      >
                        Inspect 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInLab(iso.molecule)}
                        className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <span>Load into Lab</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: LOCAL INDEXEDDB VAULT & GOOGLE DRIVE SYNC STATUS */}
      {subTab === 'vault' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          <div className="ios-card p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#7C5CFF]" />
                <span>Local IndexedDB Vault & Private Google Drive Backup</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                All study compounds and scans are stored locally in IndexedDB.{' '}
                {lastBackedUpAt
                  ? `Last Google Drive backup: ${new Date(lastBackedUpAt).toLocaleString()}`
                  : 'Sign in with Google in Account & Sync to enable automatic private Drive backups.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-4 py-2 rounded-full bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 border border-[#7C5CFF]/50 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup / Export JSON</span>
            </button>
          </div>

          {/* Saved Molecules */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Saved Molecules ({savedMolecules.length})
            </h3>
            {savedMolecules.length === 0 ? (
              <div className="ios-card p-8 text-center space-y-2">
                <p className="text-sm text-[var(--text-primary)] font-semibold">
                  No saved molecules yet
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Build a custom compound in the 3D Lab or fetch one from PubChem and click Save.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {savedMolecules.map((mol) => (
                  <div
                    key={mol.id}
                    className="ios-card p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-[var(--text-primary)] break-words">
                          {mol.iupacName}
                        </h4>
                        <span className="font-mono-tabular text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] shrink-0">
                          {mol.formula}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {mol.commonName} · {mol.molecularWeight.toFixed(2)} g/mol
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1">
                        {mol.opticalActivityHint || 'Saved Compound'} · {mol.atoms.length} atoms
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                      <button
                        type="button"
                        onClick={() => onOpenInLab(mol)}
                        className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <span>Open in 3D Lab</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteMolecule(mol.id)}
                        aria-label={`Delete ${mol.commonName}`}
                        className="p-2 rounded-full bg-rose-500/10 border border-rose-500/35 text-rose-500 dark:text-[#FB7185] hover:bg-rose-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Saved AI Camera Scans */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Saved Structure Scans ({savedScans.length})
            </h3>
            {savedScans.length === 0 ? (
              <div className="ios-card p-6 text-center">
                <p className="text-xs text-[var(--text-secondary)]">
                  Scanned textbook formulas and notebook sketches you save will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {savedScans.map((scan) => (
                  <div key={scan.id} className="ios-card p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {scan.iupacName}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {scan.commonName} ·{' '}
                          <span className="font-mono-tabular font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                            {scan.formula}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDeleteScan(scan.id)}
                        aria-label={`Delete scan ${scan.commonName}`}
                        className="p-2 rounded-full bg-rose-500/10 border border-rose-500/35 text-rose-500 dark:text-[#FB7185]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                      {scan.propertiesSummary}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const centered = centerAtoms(scan.atoms);
                        const { annotatedAtoms, summary } = analyzeLocalStereochemistry(
                          centered,
                          scan.bonds,
                        );
                        onOpenInLab({
                          id: scan.id,
                          iupacName: scan.iupacName,
                          commonName: scan.commonName,
                          formula: summary.formula,
                          molecularWeight: summary.molecularWeight,
                          atoms: annotatedAtoms,
                          bonds: scan.bonds,
                          source: 'SCAN',
                          description: scan.stereochemistrySummary,
                        });
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <span>Open 3D Model in Lab</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
