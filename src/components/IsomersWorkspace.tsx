import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Cloud,
  Database,
  Download,
  FlaskConical,
  Globe,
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
import { fetchPubChemCompound, PUBCHEM_SUGGESTIONS } from '../services/pubchem';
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
}) => {
  const [subTab, setSubTab] = useState<'families' | 'pubchem' | 'vault'>('families');
  const [selectedFamilyId, setSelectedFamilyId] = useState(ISOMER_FAMILIES[0].id);
  const [categoryFilter, setCategoryFilter] = useState<'All' | IsomerCategory>('All');
  const [previewMolecule, setPreviewMolecule] = useState<Molecule3D>(
    ISOMER_FAMILIES[0].isomers[0].molecule,
  );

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
    <div className="flex flex-col h-full min-h-0 bg-[#070B14] overflow-hidden">
      {/* Sub-navigation bar */}
      <div className="shrink-0 bg-[#0D1322] border-b border-[#283757] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg font-semibold text-[#F1F5F9]">
            Isomerism Explorer & Compound Library
          </h1>
          <p className="text-xs text-[#94A3B8]">
            Curated Class 11 & 12 JEE isomer families, live PubChem 3D conformers, and local vault.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#131B2E] border border-[#283757]">
          {(
            [
              ['families', 'JEE Isomer Families', FlaskConical],
              ['pubchem', 'Live PubChem Library', Globe],
              ['vault', `Local Vault (${savedMolecules.length + savedScans.length})`, Database],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                subTab === id
                  ? 'bg-[#38BDF8] text-[#070B14] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {savedToast && (
        <div className="shrink-0 bg-[#34D399]/15 border-b border-[#34D399]/40 px-4 py-2 text-xs text-[#34D399] font-medium">
          {savedToast}
        </div>
      )}

      {/* SUB-TAB 1: 6 CURATED JEE ISOMER FAMILIES */}
      {subTab === 'families' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Left Family & Isomer List */}
          <div className="w-full lg:w-[460px] xl:w-[500px] shrink-0 lg:overflow-y-auto p-4 space-y-4 border-b lg:border-b-0 lg:border-r border-[#283757]">
            {/* 6 Family Selector Buttons */}
            <div className="grid grid-cols-2 gap-2">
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
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#19243B] border-[#38BDF8]'
                        : 'bg-[#131B2E] border-[#283757] hover:border-[#38BDF8]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <span className="font-display text-xs font-semibold text-[#F1F5F9]">
                        {fam.title}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-[#38BDF8] shrink-0">
                        {fam.formula}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8] mt-1 line-clamp-1">
                      {fam.topic}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Category filter strip */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {ALL_CATEGORIES.filter(
                (c) => c === 'All' || activeFamily.isomers.some((iso) => iso.category === c),
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-[#19243B] text-[#38BDF8] border border-[#38BDF8]/60'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9] bg-[#131B2E] border border-[#283757]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Family Overview */}
            <div className="text-xs text-[#94A3B8] leading-relaxed">
              <span className="text-[#F1F5F9] font-semibold">{activeFamily.classLevel}</span>
              {' · '}
              {activeFamily.summary}
            </div>

            {/* Isomer Cards */}
            <div className="space-y-2.5">
              {visibleFamilyIsomers.map((item) => {
                const selected = previewMolecule.id === item.molecule.id;
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#19243B] border-[#38BDF8]'
                        : 'bg-[#131B2E] border-[#283757]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewMolecule(item.molecule)}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="font-display text-sm font-semibold text-[#F1F5F9]">
                          {item.molecule.iupacName}
                        </p>
                        <p className="text-xs text-[#94A3B8] mt-0.5">
                          {item.molecule.commonName} ·{' '}
                          <span className="text-[#38BDF8] font-medium">{item.category}</span>
                        </p>
                      </button>
                      <span className="font-mono-tabular text-xs text-[#64748B] shrink-0">
                        {item.molecule.formula}
                      </span>
                    </div>

                    <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                      {item.keyDifference}
                    </p>

                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setPreviewMolecule(item.molecule)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0D1322] border border-[#283757] text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8]"
                      >
                        Preview 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInLab(item.molecule)}
                        className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1"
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
            <div className="shrink-0 bg-[#0D1322] border-b border-[#283757] px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F9] truncate">
                  {previewMolecule.iupacName}
                </h2>
                <p className="text-xs text-[#94A3B8] font-mono-tabular">
                  {previewMolecule.commonName} · {previewMolecule.formula} ·{' '}
                  {previewMolecule.molecularWeight.toFixed(2)} g/mol
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSaveWithToast(previewMolecule)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] hover:border-[#38BDF8] flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInLab(previewMolecule)}
                  className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1"
                >
                  <span>Open in 3D Lab</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[300px]">
              <MolecularViewport3D
                molecule={previewMolecule}
                showOrbitals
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

      {/* SUB-TAB 2: LIVE PUBCHEM LIBRARY + AI DYNAMIC ISOMER GENERATOR */}
      {subTab === 'pubchem' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* Search Bar & Quick Suggestion Chips */}
          <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-4 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handlePubChemSearch();
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <label htmlFor="pubchem-search-input" className="sr-only">
                Search PubChem by common or IUPAC name
              </label>
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="pubchem-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search PubChem by Common or IUPAC name (e.g., Aspirin, Ibuprofen, 2-acetoxybenzoic acid)..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#0D1322] border border-[#283757] text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <button
                type="submit"
                disabled={pubchemLoading || !searchQuery.trim()}
                className="h-10 px-5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                {pubchemLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Fetch 3D Structure</span>
              </button>
            </form>

            {/* Quick-Search Suggestion Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#64748B] mr-1">Quick search:</span>
              {PUBCHEM_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => void handlePubChemSearch(name)}
                  className="px-2.5 py-1 rounded-md bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] hover:border-[#38BDF8] text-xs text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
                >
                  {name}
                </button>
              ))}
            </div>

            {pubchemError && (
              <div className="p-3 rounded-lg bg-[#FB7185]/10 border border-[#FB7185]/40 text-xs text-[#FB7185]">
                {pubchemError}
              </div>
            )}
          </div>

          {/* Loaded PubChem 3D Preview & Actions */}
          {pubchemResult && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#283757] bg-[#070B14] min-h-[360px]">
                <MolecularViewport3D
                  molecule={pubchemResult}
                  showOrbitals
                  showChiral
                  showHydrogens
                  testId="pubchem-3d-viewport"
                />
              </div>

              <div className="lg:col-span-5 bg-[#131B2E] border border-[#283757] rounded-xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-[#38BDF8] font-medium">Live PubChem 3D Conformer</p>
                    <h2 className="font-display text-xl font-semibold text-[#F1F5F9] mt-1">
                      {pubchemResult.commonName}
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-1 break-words">
                      IUPAC: {pubchemResult.iupacName}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <div className="p-2.5 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="text-[11px] text-[#64748B]">Formula</p>
                      <p className="font-mono-tabular text-sm font-semibold text-[#38BDF8] mt-0.5">
                        {pubchemResult.formula}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="text-[11px] text-[#64748B]">Molar Mass</p>
                      <p className="font-mono-tabular text-sm font-semibold text-[#F1F5F9] mt-0.5">
                        {pubchemResult.molecularWeight.toFixed(2)} g/mol
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="text-[11px] text-[#64748B]">Atoms / Bonds</p>
                      <p className="font-mono-tabular text-xs font-semibold text-[#F1F5F9] mt-0.5">
                        {pubchemResult.atoms.length} atoms · {pubchemResult.bonds.length} bonds
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0D1322] border border-[#283757]">
                      <p className="text-[11px] text-[#64748B]">Optical Activity</p>
                      <p className="text-xs font-semibold text-[#34D399] mt-0.5">
                        {pubchemResult.opticalActivityHint || 'Computed'}
                      </p>
                    </div>
                  </div>

                  {pubchemResult.description && (
                    <p className="text-xs text-[#94A3B8]">{pubchemResult.description}</p>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-[#283757]">
                  <button
                    type="button"
                    onClick={() => onOpenInLab(pubchemResult)}
                    className="w-full py-2.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <span>Open in 3D Lab</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveWithToast(pubchemResult)}
                      className="py-2 rounded-lg bg-[#0D1322] hover:bg-[#19243B] border border-[#283757] text-xs font-medium text-[#F1F5F9] flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save to Vault</span>
                    </button>
                    <button
                      type="button"
                      disabled={aiIsomersLoading}
                      onClick={() => handleGenerateAiIsomers(pubchemResult)}
                      className="py-2 rounded-lg bg-[#19243B] hover:bg-[#A78BFA]/20 border border-[#A78BFA]/60 text-xs font-medium text-[#A78BFA] flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {aiIsomersLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>Generate Isomers</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Generated Isomers Section */}
          {aiIsomersError && (
            <div className="p-3 rounded-lg bg-[#FB7185]/10 border border-[#FB7185]/40 text-xs text-[#FB7185]">
              {aiIsomersError}
            </div>
          )}

          {aiIsomers.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                AI-Generated Structural & Stereoisomers
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiIsomers.map((iso, i) => (
                  <div
                    key={i}
                    className="bg-[#131B2E] border border-[#283757] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-semibold text-[#F1F5F9]">
                          {iso.iupacName}
                        </p>
                        <p className="text-xs text-[#94A3B8]">
                          {iso.commonName} · <span className="text-[#A78BFA]">{iso.category}</span>
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#38BDF8]">
                        {iso.molecule.formula}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{iso.keyDifference}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPubchemResult(iso.molecule)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0D1322] border border-[#283757] text-xs text-[#F1F5F9] hover:border-[#38BDF8]"
                      >
                        Inspect 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInLab(iso.molecule)}
                        className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1"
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
          <div className="bg-[#131B2E] border border-[#283757] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#38BDF8]" />
                <span>Local IndexedDB Vault & Private Google Drive Backup</span>
              </h2>
              <p className="text-xs text-[#94A3B8]">
                All study compounds and scans are stored locally in IndexedDB.{' '}
                {lastBackedUpAt
                  ? `Last Google Drive backup: ${new Date(lastBackedUpAt).toLocaleString()}`
                  : 'Sign in with Google in Backup & Sync to enable automatic private Drive backups.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3 py-2 rounded-lg bg-[#19243B] hover:bg-[#38BDF8]/20 border border-[#38BDF8]/60 text-xs font-medium text-[#38BDF8] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup / Export JSON</span>
            </button>
          </div>

          {/* Saved Molecules */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Saved Molecules ({savedMolecules.length})
            </h3>
            {savedMolecules.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#131B2E] border border-[#283757] text-center space-y-2">
                <p className="text-sm text-[#F1F5F9] font-medium">No saved molecules yet</p>
                <p className="text-xs text-[#94A3B8]">
                  Build a custom compound in the 3D Lab or fetch one from PubChem and click Save.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {savedMolecules.map((mol) => (
                  <div
                    key={mol.id}
                    className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm font-semibold text-[#F1F5F9] break-words">
                          {mol.iupacName}
                        </h4>
                        <span className="font-mono-tabular text-xs text-[#38BDF8] shrink-0">
                          {mol.formula}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        {mol.commonName} · {mol.molecularWeight.toFixed(2)} g/mol
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        {mol.opticalActivityHint || 'Saved Compound'} · {mol.atoms.length} atoms
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#283757]/70">
                      <button
                        type="button"
                        onClick={() => onOpenInLab(mol)}
                        className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1"
                      >
                        <span>Open in 3D Lab</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteMolecule(mol.id)}
                        aria-label={`Delete ${mol.commonName}`}
                        className="p-1.5 rounded-lg bg-[#0D1322] border border-[#283757] text-[#FB7185] hover:bg-[#FB7185]/10"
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
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Saved Structure Scans ({savedScans.length})
            </h3>
            {savedScans.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#131B2E] border border-[#283757] text-center">
                <p className="text-xs text-[#94A3B8]">
                  Scanned textbook formulas and whiteboard photos you save will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedScans.map((scan) => (
                  <div
                    key={scan.id}
                    className="p-4 rounded-xl bg-[#131B2E] border border-[#283757] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">
                          {scan.iupacName}
                        </h4>
                        <p className="text-xs text-[#94A3B8]">
                          {scan.commonName} ·{' '}
                          <span className="font-mono-tabular text-[#38BDF8]">{scan.formula}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDeleteScan(scan.id)}
                        aria-label={`Delete scan ${scan.commonName}`}
                        className="p-1.5 rounded-lg bg-[#0D1322] border border-[#283757] text-[#FB7185] hover:bg-[#FB7185]/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#94A3B8] line-clamp-2">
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
                      className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold inline-flex items-center gap-1"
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
