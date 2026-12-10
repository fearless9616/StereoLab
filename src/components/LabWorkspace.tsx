import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Atom,
  ChevronDown,
  ChevronUp,
  Download,
  FlipHorizontal2,
  GitBranch,
  Layers,
  Loader2,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Redo2,
  RefreshCw,
  Repeat,
  RotateCcw,
  Ruler,
  Save,
  Send,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import type {
  BondStereo,
  Molecule3D,
  StereoAnalysisResult,
  ViewPlanePreset,
} from '../types/chemistry';
import {
  analyzeLocalStereochemistry,
  attachBuilderPiece,
  BUILDER_PIECES,
  centerAtoms,
  cycleBondOrderInMolecule,
  deleteAtomFromMolecule,
  flipAlkeneCisTrans,
  invertChiralityAtAtom,
  measureAngle,
  measureDistance,
} from '../chemistry/engine';
import {
  CIS_2_BUTENE,
  DIMETHYLALLENE,
  ETHYNE,
  ISOMER_FAMILIES,
  LACTIC_ACID_R,
  METHANE_CORE,
  STARTER_PRESETS,
  TRANS_2_BUTENE,
} from '../chemistry/presets';
import { MolecularViewport3D } from './MolecularViewport3D';

interface LabWorkspaceProps {
  molecule: Molecule3D;
  onChangeMolecule: (next: Molecule3D, pushHistory?: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSaveMolecule: (mol: Molecule3D) => Promise<void>;
}

interface LabGeneratedIsomer {
  iupacName: string;
  commonName: string;
  category: string;
  keyDifference: string;
  molecule: Molecule3D;
}

const VIEW_PLANES: Array<{ id: ViewPlanePreset; label: string; hint: string }> = [
  { id: 'FREE', label: '3D Free', hint: 'Isometric perspective' },
  { id: 'XY', label: 'XY', hint: 'Front E/Z plane view' },
  { id: 'XZ', label: 'XZ', hint: 'Top-down π-orbital view' },
  { id: 'YZ', label: 'YZ', hint: 'Side Newman profile' },
];

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({
  molecule,
  onChangeMolecule,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSaveMolecule,
}) => {
  const [selectedAtomId, setSelectedAtomId] = useState<number | null>(0);
  const [viewPlane, setViewPlane] = useState<ViewPlanePreset>('FREE');
  const [resetTrigger, setResetTrigger] = useState(0);

  // 5 Toggleable Visual Layers
  const [showOrbitals, setShowOrbitals] = useState(true);
  const [showHybridPlanes, setShowHybridPlanes] = useState(true);
  const [showChiral, setShowChiral] = useState(true);
  const [showSymmetry, setShowSymmetry] = useState(false);
  const [showHydrogens, setShowHydrogens] = useState(true);

  // Advanced tools: Measurement Ruler & Mirror-Image Superimposition Comparator
  const [rulerMode, setRulerMode] = useState(false);
  const [rulerAtomIds, setRulerAtomIds] = useState<number[]>([]);
  const [mirrorMode, setMirrorMode] = useState(false);
  const [superimposeFactor, setSuperimposeFactor] = useState(0);

  // Collapsible Builder Dock & Inspector Drawer
  const [builderOpen, setBuilderOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [builderTab, setBuilderTab] = useState<'functional' | 'chain' | 'ring' | 'atom'>('functional');
  const [bondOrder, setBondOrder] = useState<1 | 2 | 3>(1);
  const [bondStereo, setBondStereo] = useState<BondStereo>('NONE');
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [inspectorTab, setInspectorTab] = useState<'stereo' | 'isomers'>('stereo');

  // Deep Gemini AI Stereochemistry Analyzer, Isomers & Tutor state
  const [aiAnalysis, setAiAnalysis] = useState<StereoAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const [labIsomers, setLabIsomers] = useState<LabGeneratedIsomer[]>([]);
  const [labIsomersLoading, setLabIsomersLoading] = useState(false);
  const [labIsomersError, setLabIsomersError] = useState<string | null>(null);

  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Zero-latency local stereochemistry engine
  const { summary: localStereo, annotatedAtoms } = useMemo(
    () => analyzeLocalStereochemistry(molecule.atoms, molecule.bonds),
    [molecule.atoms, molecule.bonds],
  );

  const displayMolecule = useMemo(
    () => ({
      ...molecule,
      atoms: annotatedAtoms,
      formula: localStereo.formula,
      molecularWeight: localStereo.molecularWeight,
    }),
    [molecule, annotatedAtoms, localStereo.formula, localStereo.molecularWeight],
  );

  const selectedAtom = useMemo(
    () => displayMolecule.atoms.find((a) => a.id === selectedAtomId) ?? null,
    [displayMolecule.atoms, selectedAtomId],
  );

  const hasCarbonDoubleBond = useMemo(() => {
    const atomMap = new Map(displayMolecule.atoms.map((a) => [a.id, a]));
    return displayMolecule.bonds.some(
      (b) =>
        b.order === 2 &&
        atomMap.get(b.fromId)?.element === 'C' &&
        atomMap.get(b.toId)?.element === 'C',
    );
  }, [displayMolecule]);

  // Curated matching isomer family by formula
  const matchingFamily = useMemo(
    () =>
      ISOMER_FAMILIES.find(
        (fam) =>
          fam.formula === localStereo.formula ||
          fam.isomers.some((iso) => iso.molecule.formula === localStereo.formula),
      ) ?? null,
    [localStereo.formula],
  );

  // Ruler measurement calculation
  const rulerReadout = useMemo(() => {
    if (!rulerMode || rulerAtomIds.length < 2) return null;
    const atoms = rulerAtomIds
      .map((id) => displayMolecule.atoms.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    if (atoms.length === 2) {
      return {
        kind: 'distance',
        label: `${atoms[0].element}${atoms[0].id} — ${atoms[1].element}${atoms[1].id}`,
        value: `${measureDistance(atoms[0], atoms[1])} Å`,
      };
    }
    if (atoms.length === 3) {
      return {
        kind: 'angle',
        label: `∠ ${atoms[0].element}${atoms[0].id}-${atoms[1].element}${atoms[1].id}-${atoms[2].element}${atoms[2].id}`,
        value: `${measureAngle(atoms[0], atoms[1], atoms[2])}°`,
      };
    }
    return null;
  }, [rulerMode, rulerAtomIds, displayMolecule.atoms]);

  const flashToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast(null), 2400);
  };

  const handleSelectAtom = (atomId: number | null) => {
    setSelectedAtomId(atomId);
    if (rulerMode && atomId !== null) {
      setRulerAtomIds((prev) => {
        if (prev.includes(atomId)) return prev.filter((id) => id !== atomId);
        if (prev.length >= 3) return [atomId];
        return [...prev, atomId];
      });
    }
  };

  const handleSnapPiece = (pieceId: string, dropTargetId?: number | null) => {
    const targetId = dropTargetId !== undefined ? dropTargetId : selectedAtomId;
    const next = attachBuilderPiece(
      displayMolecule,
      targetId,
      pieceId,
      bondOrder,
      bondStereo,
    );
    setAiAnalysis(null);
    setLabIsomers([]);
    onChangeMolecule(next, true);
  };

  const handlePresetChange = (presetId: string) => {
    const found = STARTER_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setAiAnalysis(null);
    setAiError(null);
    setLabIsomers([]);
    setRulerAtomIds([]);
    setSelectedAtomId(0);
    setShowSymmetry(Boolean(found.symmetryPlanes && found.symmetryPlanes.length > 0));
    onChangeMolecule({ ...found }, true);
  };

  const handleClearCore = () => {
    setAiAnalysis(null);
    setAiError(null);
    setLabIsomers([]);
    setRulerAtomIds([]);
    setSelectedAtomId(0);
    setShowSymmetry(false);
    onChangeMolecule({ ...METHANE_CORE, id: `custom_${Date.now()}` }, true);
  };

  const handleInvertChirality = () => {
    const targetId = selectedAtomId ?? localStereo.chiralCenters[0]?.atomId ?? 0;
    const next = invertChiralityAtAtom(displayMolecule, targetId);
    setAiAnalysis(null);
    onChangeMolecule(next, true);
    flashToast('Swapped substituent positions (R ↔ S inversion)');
  };

  const handleFlipCisTrans = () => {
    if (!hasCarbonDoubleBond) {
      // Load cis-2-butene so the student can immediately experience live Cis <-> Trans flipping
      setShowHybridPlanes(true);
      setShowOrbitals(true);
      setViewPlane('XY');
      onChangeMolecule({ ...CIS_2_BUTENE }, true);
      flashToast('Loaded cis-2-butene (Z) — tap Flip Cis/Trans again to invert!');
      return;
    }
    const flipped = flipAlkeneCisTrans(displayMolecule);
    setAiAnalysis(null);
    setShowHybridPlanes(true);
    onChangeMolecule(flipped, true);
    flashToast('Flipped substituents across the C=C π-bond plane (Cis ↔ Trans)');
  };

  const handleLoadHybridDemo = (kind: 'sp3' | 'sp2-cis' | 'sp2-trans' | 'sp' | 'allene') => {
    setAiAnalysis(null);
    setShowHybridPlanes(true);
    setShowOrbitals(true);
    if (kind === 'sp3') {
      setViewPlane('FREE');
      onChangeMolecule({ ...LACTIC_ACID_R }, true);
      flashToast('sp³ Tetrahedral (109.5°): two orthogonal planes shown in cyan & amber');
    } else if (kind === 'sp2-cis') {
      setViewPlane('XY');
      onChangeMolecule({ ...CIS_2_BUTENE }, true);
      flashToast('sp² Trigonal Planar (120°): π-lock fixes both -CH₃ on same side (Z/cis)');
    } else if (kind === 'sp2-trans') {
      setViewPlane('XY');
      onChangeMolecule({ ...TRANS_2_BUTENE }, true);
      flashToast('sp² Trigonal Planar (120°): -CH₃ groups across E/Z emerald axis (E/trans)');
    } else if (kind === 'sp') {
      setViewPlane('XY');
      onChangeMolecule({ ...ETHYNE }, true);
      flashToast('sp Linear (180°): two perpendicular π-clouds around linear C≡C axis');
    } else {
      setViewPlane('FREE');
      onChangeMolecule({ ...DIMETHYLALLENE }, true);
      flashToast('Axial Chirality: central sp carbon locks end sp² planes 90° apart!');
    }
  };

  const handleCycleBond = () => {
    if (selectedAtomId === null) return;
    const next = cycleBondOrderInMolecule(displayMolecule, selectedAtomId);
    setAiAnalysis(null);
    onChangeMolecule(next, true);
  };

  const handleDeleteAtom = () => {
    if (selectedAtomId === null || displayMolecule.atoms.length <= 1) return;
    const next = deleteAtomFromMolecule(displayMolecule, selectedAtomId);
    setSelectedAtomId(next.atoms[0]?.id ?? null);
    setAiAnalysis(null);
    onChangeMolecule(next, true);
  };

  const handleSave = async () => {
    const molToSave: Molecule3D = {
      ...displayMolecule,
      id:
        displayMolecule.source === 'BUILDER' && displayMolecule.id.startsWith('methane')
          ? `mol_${Date.now()}`
          : displayMolecule.id,
      iupacName: aiAnalysis?.iupacName || displayMolecule.iupacName,
      commonName: aiAnalysis?.commonName || displayMolecule.commonName,
      opticalActivityHint: aiAnalysis?.opticalActivity || localStereo.opticalActivity,
      stereoSummary: aiAnalysis?.jeeInsight || displayMolecule.description,
    };
    await onSaveMolecule(molToSave);
    setSaveFeedback('Saved');
    window.setTimeout(() => setSaveFeedback(null), 2200);
  };

  const handleExportStudySheet = () => {
    const lines = [
      `# ${aiAnalysis?.iupacName || displayMolecule.iupacName}`,
      `**Common Name:** ${aiAnalysis?.commonName || displayMolecule.commonName}`,
      `**Molecular Formula:** ${localStereo.formula}  `,
      `**Molar Mass:** ${localStereo.molecularWeight.toFixed(2)} g/mol  `,
      `**Degree of Unsaturation (DBE):** ${localStereo.dbe}  `,
      `**Hybridization Breakdown:** sp³ = ${localStereo.hybridizationCounts.SP3}, sp² = ${localStereo.hybridizationCounts.SP2}, sp = ${localStereo.hybridizationCounts.SP}`,
      `**Optical Activity:** ${aiAnalysis?.opticalActivity || localStereo.opticalActivity}`,
      `**Geometric Configuration (E/Z):** ${aiAnalysis?.geometricInfo?.configuration || localStereo.geometricConfig}`,
      `**Estimated Total Stereoisomers:** ${aiAnalysis?.totalStereoisomers ?? localStereo.totalStereoisomersEstimate}`,
      '',
      '## Chiral Centers & CIP Priority',
      ...(localStereo.chiralCenters.length > 0
        ? localStereo.chiralCenters.map(
            (cc) =>
              `- **C#${cc.atomId} (${cc.configuration})**: ${cc.priorities
                .map((p) => `${p.rank}: ${p.label}`)
                .join(' > ')}`,
          )
        : ['- No sp³ tetrahedral chiral centers detected.']),
      '',
      '## Hybridization & Molecular Planes',
      '- **sp³ (109.5°, Tetrahedral):** 4 σ-bonds lie in two mutually perpendicular planes; 4 distinct groups create a chiral center.',
      '- **sp² (120°, Trigonal Planar):** 3 σ-bonds lie in one flat plane; unhybridized p-orbital forms a π-bond locking rotation and creating Cis/Trans (E/Z) stereoisomers.',
      '- **sp (180°, Linear):** 2 σ-bonds along a straight axis with two orthogonal π-clouds (in allenes, this locks terminal groups into perpendicular 90° planes).',
      '',
      ...(aiAnalysis?.jeeInsight
        ? ['## JEE Advanced Deep Insight', aiAnalysis.jeeInsight, '']
        : displayMolecule.description
          ? ['## Study Notes', displayMolecule.description, '']
          : []),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (displayMolecule.commonName || 'molecule')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.download = `stereolab-${slug}-study-sheet.md`;
    a.click();
    URL.revokeObjectURL(url);
    flashToast('Exported Markdown JEE study sheet');
  };

  const handleDeepAiAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/gemini/analyze-stereo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          atoms: displayMolecule.atoms,
          bonds: displayMolecule.bonds,
          formula: localStereo.formula,
          currentName: displayMolecule.iupacName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Analysis failed (${res.status})`);
      setAiAnalysis(data as StereoAnalysisResult);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to complete AI stereochemistry analysis.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateLabIsomers = async () => {
    setLabIsomersLoading(true);
    setLabIsomersError(null);
    try {
      const res = await fetch('/api/gemini/generate-isomers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formula: localStereo.formula,
          iupacName: aiAnalysis?.iupacName || displayMolecule.iupacName,
          commonName: aiAnalysis?.commonName || displayMolecule.commonName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Isomer generation failed (${res.status})`);
      const list = Array.isArray(data.isomers) ? data.isomers : [];
      const built: LabGeneratedIsomer[] = list.map((item: any, idx: number) => {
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
        return {
          iupacName: String(item.iupacName || `Isomer ${idx + 1}`),
          commonName: String(item.commonName || item.iupacName || 'Generated Isomer'),
          category: String(item.category || 'Stereoisomer'),
          keyDifference: String(item.keyDifference || ''),
          molecule: {
            id: `lab_iso_${Date.now()}_${idx}`,
            iupacName: String(item.iupacName || `Isomer ${idx + 1}`),
            commonName: String(item.commonName || item.iupacName || 'Generated Isomer'),
            formula: summary.formula,
            molecularWeight: summary.molecularWeight,
            atoms: annotatedAtoms,
            bonds,
            opticalActivityHint: item.opticalActivityHint || summary.opticalActivity,
            source: 'ISOMER',
            description: String(item.keyDifference || ''),
          },
        };
      });
      setLabIsomers(built);
    } catch (err) {
      setLabIsomersError(
        err instanceof Error ? err.message : 'Unable to generate structural & stereoisomers.',
      );
    } finally {
      setLabIsomersLoading(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorQuestion.trim()) return;
    setTutorLoading(true);
    setTutorAnswer(null);
    try {
      const res = await fetch('/api/gemini/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: tutorQuestion.trim(),
          moleculeContext: {
            iupacName: displayMolecule.iupacName,
            commonName: displayMolecule.commonName,
            formula: localStereo.formula,
            dbe: localStereo.dbe,
            hybridizationCounts: localStereo.hybridizationCounts,
            opticalActivity: localStereo.opticalActivity,
            geometricConfig: localStereo.geometricConfig,
            chiralCenters: localStereo.chiralCenters,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tutor request failed');
      setTutorAnswer(data.answer);
    } catch (err) {
      setTutorAnswer(
        err instanceof Error ? err.message : 'Could not reach the JEE Tutor service.',
      );
    } finally {
      setTutorLoading(false);
    }
  };

  const filteredPieces = useMemo(
    () => BUILDER_PIECES.filter((p) => p.category === builderTab),
    [builderTab],
  );

  const pieceCounts = useMemo(
    () => ({
      functional: BUILDER_PIECES.filter((p) => p.category === 'functional').length,
      chain: BUILDER_PIECES.filter((p) => p.category === 'chain').length,
      ring: BUILDER_PIECES.filter((p) => p.category === 'ring').length,
      atom: BUILDER_PIECES.filter((p) => p.category === 'atom').length,
    }),
    [],
  );

  const opticalColorClass =
    localStereo.opticalActivity === 'Optically Active'
      ? 'text-emerald-500 dark:text-[#34D399]'
      : localStereo.opticalActivity.includes('Meso')
        ? 'text-rose-500 dark:text-[#FB7185]'
        : 'text-[var(--text-secondary)]';

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Molecule Identity & Quick Actions Bar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1
              data-testid="active-iupac-name"
              className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] truncate max-w-[360px] sm:max-w-[460px]"
            >
              {aiAnalysis?.iupacName || displayMolecule.iupacName}
            </h1>
            <span className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
              {aiAnalysis?.commonName || displayMolecule.commonName}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-xs font-mono-tabular text-[var(--text-secondary)]">
            <span
              data-testid="active-formula"
              className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold"
            >
              {localStereo.formula}
            </span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span>{localStereo.molecularWeight.toFixed(2)} g/mol</span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span>DBE {localStereo.dbe}</span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span>
              sp³ {localStereo.hybridizationCounts.SP3} / sp² {localStereo.hybridizationCounts.SP2} / sp{' '}
              {localStereo.hybridizationCounts.SP}
            </span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span className={`font-sans font-semibold ${opticalColorClass}`}>
              {aiAnalysis?.opticalActivity || localStereo.opticalActivity}
            </span>
          </div>
        </div>

        {/* Preset selector & action bar */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto min-w-0">
          <label className="sr-only" htmlFor="preset-select">
            Select JEE starter molecule
          </label>
          <select
            id="preset-select"
            aria-label="Select JEE starter molecule"
            value={STARTER_PRESETS.some((p) => p.id === molecule.id) ? molecule.id : ''}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[#7C5CFF] flex-1 sm:flex-none min-w-[130px] max-w-[195px]"
          >
            <option value="" disabled>
              JEE Starter Presets...
            </option>
            {STARTER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.commonName}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] overflow-hidden">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo edit"
              title="Undo"
              className="h-9 w-9 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo edit"
              title="Redo"
              className="h-9 w-9 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-l border-[var(--border-hairline)] disabled:opacity-35 transition-colors"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setViewPlane('FREE');
              setResetTrigger((n) => n + 1);
            }}
            aria-label="Reset 3D camera"
            title="Reset Camera"
            className="h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#7C5CFF]/60 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleClearCore}
            aria-label="Clear to new methane carbon core"
            title="New Carbon Core"
            className="h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#7C5CFF]/60 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Core</span>
          </button>

          <button
            type="button"
            onClick={handleExportStudySheet}
            title="Export JEE Study Sheet (.md)"
            aria-label="Export JEE study sheet"
            className="h-9 px-3 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#7C5CFF]/60 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Notes</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-3.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saveFeedback ?? 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            aria-label={inspectorOpen ? 'Hide stereochemistry inspector' : 'Show stereochemistry inspector'}
            className="h-9 w-9 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#7C5CFF]/60 transition-colors"
          >
            {inspectorOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Split Workspace: 3D Stage + Right Stereochemistry Inspector */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* Left/Center 3D Viewport + Collapsible Bottom Puzzle Dock */}
        <div className="flex-1 flex flex-col min-w-0 min-h-[390px] relative">
          {/* Compact Top Viewport HUD Strip */}
          <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-3 py-1.5 flex flex-wrap items-center justify-between gap-1.5 z-20">
            {/* Viewing Plane Presets */}
            <div
              role="group"
              aria-label="Viewing plane presets"
              className="flex items-center gap-0.5 p-0.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
            >
              {VIEW_PLANES.map((vp) => {
                const active = viewPlane === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    title={vp.hint}
                    onClick={() => setViewPlane(vp.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#7C5CFF] text-white font-semibold shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {vp.label}
                  </button>
                );
              })}
            </div>

            {/* 5 Visual Layer Toggles + Ruler + Mirror Compare */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-pressed={showOrbitals}
                onClick={() => setShowOrbitals((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showOrbitals
                    ? 'bg-sky-500/15 border-sky-500/60 text-sky-600 dark:text-[#38BDF8]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Orbitals
              </button>
              <button
                type="button"
                aria-pressed={showHybridPlanes}
                onClick={() => setShowHybridPlanes((v) => !v)}
                title="Visualize sp³ orthogonal planes, sp² trigonal planes, E/Z axis, and sp linear axes"
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showHybridPlanes
                    ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]/70 text-[#6D4AFF] dark:text-[#A78BFA]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Planes (sp³/sp²)
              </button>
              <button
                type="button"
                aria-pressed={showChiral}
                onClick={() => setShowChiral((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showChiral
                    ? 'bg-amber-500/15 border-amber-500/60 text-amber-600 dark:text-[#FBBF24]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Chiral / CIP
              </button>
              <button
                type="button"
                aria-pressed={showSymmetry}
                onClick={() => setShowSymmetry((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showSymmetry
                    ? 'bg-teal-500/15 border-teal-500/60 text-teal-600 dark:text-[#2DD4BF]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Symmetry (σ)
              </button>
              <button
                type="button"
                aria-pressed={showHydrogens}
                onClick={() => setShowHydrogens((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showHydrogens
                    ? 'bg-[var(--bg-surface-muted)] border-[var(--text-secondary)]/50 text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                H Atoms
              </button>

              <span
                aria-hidden="true"
                className="w-px h-4 bg-[var(--border-hairline)] mx-0.5 hidden sm:inline-block"
              />

              <button
                type="button"
                aria-pressed={rulerMode}
                onClick={() => {
                  setRulerMode((v) => !v);
                  setRulerAtomIds([]);
                  setMirrorMode(false);
                }}
                title="Measure bond distances (2 atoms) and angles (3 atoms)"
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border flex items-center gap-1 transition-colors whitespace-nowrap ${
                  rulerMode
                    ? 'bg-teal-500/15 border-teal-500/60 text-teal-600 dark:text-[#2DD4BF]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Ruler className="w-3 h-3" />
                <span>Ruler</span>
              </button>

              <button
                type="button"
                aria-pressed={mirrorMode}
                onClick={() => {
                  setMirrorMode((v) => !v);
                  setRulerMode(false);
                  setSuperimposeFactor(0);
                }}
                title="Mirror-Image Superimposition Comparator"
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border flex items-center gap-1 transition-colors whitespace-nowrap ${
                  mirrorMode
                    ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-[#6D4AFF] dark:text-[#A78BFA]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Mirror</span>
              </button>
            </div>
          </div>

          {/* 3D Canvas Container (always high-contrast spectroscopy dark backdrop for luminous orbitals) */}
          <div className="flex-1 relative min-h-[300px] bg-[#070B14]">
            <MolecularViewport3D
              molecule={displayMolecule}
              selectedAtomId={selectedAtomId}
              onSelectAtom={handleSelectAtom}
              onDropBuilderPiece={(pieceId, targetId) => handleSnapPiece(pieceId, targetId)}
              viewPlane={viewPlane}
              resetTrigger={resetTrigger}
              showOrbitals={showOrbitals}
              showHybridPlanes={showHybridPlanes}
              showChiral={showChiral}
              showSymmetry={showSymmetry}
              showHydrogens={showHydrogens}
              rulerAtomIds={rulerMode ? rulerAtomIds : []}
              mirrorOverlay={{ enabled: mirrorMode, superimposeFactor }}
              testId="lab-3d-viewport"
            />

            {/* Floating Action Toast */}
            {actionToast && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-[#121424]/95 border border-[#7C5CFF]/60 text-xs font-medium text-[#F8FAFC] shadow-lg whitespace-nowrap max-w-[92%] truncate">
                {actionToast}
              </div>
            )}

            {/* Floating Bottom-Left Selected Atom or Ruler/Mirror HUD (solid surface, zero backdrop-blur over WebGL) */}
            <div className="absolute left-3 bottom-3 z-20 flex flex-wrap items-center gap-2 pointer-events-auto">
              {selectedAtom && !mirrorMode && (
                <div className="px-3.5 py-1.5 rounded-full bg-[#121424]/95 border border-white/15 text-xs font-mono-tabular text-[#F8FAFC] flex items-center gap-2 shadow-lg">
                  <span className="text-[#38BDF8] font-semibold">
                    {selectedAtom.element}#{selectedAtom.id}
                  </span>
                  <span className="text-[#64748B]">·</span>
                  <span className="text-[#A6B1CC]">
                    {selectedAtom.hybridization === 'NONE'
                      ? '1s'
                      : selectedAtom.hybridization.toLowerCase()}
                  </span>
                  {selectedAtom.chiralLabel && (
                    <>
                      <span className="text-[#64748B]">·</span>
                      <span
                        className={
                          selectedAtom.chiralLabel === 'R'
                            ? 'text-[#34D399] font-bold'
                            : 'text-[#FBBF24] font-bold'
                        }
                      >
                        ({selectedAtom.chiralLabel}) Chiral
                      </span>
                    </>
                  )}
                </div>
              )}

              {rulerMode && (
                <div className="px-3.5 py-1.5 rounded-full bg-[#121424]/95 border border-[#2DD4BF] text-xs font-mono-tabular text-[#2DD4BF] flex items-center gap-2 shadow-lg">
                  <Ruler className="w-3.5 h-3.5" />
                  {rulerReadout ? (
                    <span>
                      {rulerReadout.label}:{' '}
                      <strong className="text-[#F8FAFC]">{rulerReadout.value}</strong>
                    </span>
                  ) : (
                    <span>
                      Tap 2 atoms (distance Å) or 3 atoms (angle °) — {rulerAtomIds.length}/3
                    </span>
                  )}
                </div>
              )}

              {mirrorMode && (
                <div className="px-4 py-2 rounded-full bg-[#121424]/95 border border-[#7C5CFF] text-xs text-[#F8FAFC] flex items-center gap-3 shadow-lg">
                  <span className="font-medium text-[#A78BFA] whitespace-nowrap">
                    Mirror Superimpose
                  </span>
                  <input
                    type="range"
                    aria-label="Superimpose mirror image slider"
                    min={0}
                    max={100}
                    value={Math.round(superimposeFactor * 100)}
                    onChange={(e) => setSuperimposeFactor(Number(e.target.value) / 100)}
                    className="w-32 accent-[#7C5CFF]"
                  />
                  <span className="font-mono-tabular text-[#A6B1CC] w-9 text-right">
                    {Math.round(superimposeFactor * 100)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Collapsible 33-Piece Organic Puzzle Builder Dock */}
          <div className="shrink-0 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)]">
            <div className="px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBuilderOpen((v) => !v)}
                  aria-expanded={builderOpen}
                  className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] hover:text-[#7C5CFF] transition-colors"
                >
                  {builderOpen ? (
                    <ChevronDown className="w-4 h-4 text-[#7C5CFF]" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-[#7C5CFF]" />
                  )}
                  <span>Organic Puzzle Builder (33 Pieces)</span>
                </button>
                <span className="hidden xl:inline text-[11px] text-[var(--text-muted)]">
                  Drag onto 3D stage or tap to snap onto{' '}
                  {selectedAtom ? `${selectedAtom.element}#${selectedAtom.id}` : 'core'}
                </span>
              </div>

              {/* Quick Atom, Bond & Stereo Editing Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleFlipCisTrans}
                  title="Flip alkene substituents across the C=C π-bond plane (Cis ↔ Trans / E ↔ Z)"
                  className="px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/45 text-[11px] font-semibold text-emerald-600 dark:text-[#34D399] hover:bg-emerald-500/20 flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <Repeat className="w-3 h-3" />
                  <span>Flip Cis/Trans</span>
                </button>
                <button
                  type="button"
                  onClick={handleCycleBond}
                  disabled={selectedAtomId === null}
                  title="Cycle bond order (1 → 2 → 3)"
                  className="px-2.5 py-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#7C5CFF]/60 disabled:opacity-40 whitespace-nowrap"
                >
                  Cycle Bond
                </button>
                <button
                  type="button"
                  onClick={handleInvertChirality}
                  title="Invert chirality (swap substituents R ↔ S)"
                  className="px-2.5 py-1 rounded-full bg-amber-500/12 border border-amber-500/45 text-[11px] font-semibold text-amber-600 dark:text-[#FBBF24] hover:bg-amber-500/20 whitespace-nowrap"
                >
                  Invert R/S
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAtom}
                  disabled={selectedAtomId === null || displayMolecule.atoms.length <= 1}
                  aria-label="Delete selected atom"
                  title="Delete selected atom"
                  className="p-1.5 rounded-full bg-rose-500/10 border border-rose-500/35 text-rose-500 dark:text-[#FB7185] hover:bg-rose-500/20 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {builderOpen && (
              <div className="px-3 py-2 space-y-2 max-h-[38vh] lg:max-h-none overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* 4 Categorized Puzzle Tabs */}
                  <div className="flex items-center gap-1 p-0.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] overflow-x-auto max-w-full">
                    {(
                      [
                        ['functional', `Functional (${pieceCounts.functional})`],
                        ['chain', `Chains (${pieceCounts.chain})`],
                        ['ring', `Rings (${pieceCounts.ring})`],
                        ['atom', `Atoms (${pieceCounts.atom})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBuilderTab(id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                          builderTab === id
                            ? 'bg-[#7C5CFF] text-white font-semibold shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Bond Order & Stereo Selectors */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="flex items-center gap-0.5 bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] rounded-full p-0.5">
                      {([1, 2, 3] as const).map((ord) => (
                        <button
                          key={ord}
                          type="button"
                          onClick={() => setBondOrder(ord)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-tabular whitespace-nowrap ${
                            bondOrder === ord
                              ? 'bg-[#7C5CFF] text-white font-bold'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {ord === 1 ? 'Single' : ord === 2 ? 'Double' : 'Triple'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-0.5 bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] rounded-full p-0.5">
                      {(
                        [
                          ['NONE', 'Normal'],
                          ['WEDGE', 'Wedge ▸'],
                          ['DASH', 'Dash ┆'],
                        ] as const
                      ).map(([st, label]) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setBondStereo(st)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] whitespace-nowrap ${
                            bondStereo === st
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold shadow-xs'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Draggable / Tappable Puzzle Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {filteredPieces.map((piece) => (
                    <button
                      key={piece.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/stereolab-piece', piece.id);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => handleSnapPiece(piece.id)}
                      className="px-3 py-1.5 rounded-2xl bg-[var(--bg-surface-muted)] hover:bg-[#7C5CFF]/12 border border-[var(--border-hairline)] hover:border-[#7C5CFF]/60 text-left transition-all flex items-center gap-2 cursor-grab active:cursor-grabbing active:scale-95"
                    >
                      <span className="font-mono-tabular text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                        {piece.label}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">{piece.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Stereochemistry, Planes & All-Isomers Drawer */}
        {inspectorOpen && (
          <aside className="w-full lg:w-[375px] xl:w-[405px] shrink-0 bg-[var(--bg-surface)] border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] overflow-y-auto p-4 space-y-5">
            {/* Inspector Segmented Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setInspectorTab('stereo')}
                className={`py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  inspectorTab === 'stereo'
                    ? 'bg-[#7C5CFF] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Stereo & Planes
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('isomers')}
                className={`py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  inspectorTab === 'isomers'
                    ? 'bg-[#7C5CFF] text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Isomers & Stereomers
              </button>
            </div>

            {inspectorTab === 'stereo' ? (
              <>
                {/* Instant Local Stereochemistry Summary */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                      <Atom className="w-4 h-4 text-[#7C5CFF]" />
                      <span>Stereochemistry Analyzer</span>
                    </h2>
                    <button
                      type="button"
                      onClick={handleDeepAiAnalysis}
                      disabled={aiLoading}
                      className="px-3 py-1.5 rounded-full bg-[#7C5CFF]/15 hover:bg-[#7C5CFF]/25 border border-[#7C5CFF]/50 text-xs font-semibold text-[#6D4AFF] dark:text-[#A78BFA] flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      {aiLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{aiLoading ? 'Analyzing...' : 'Deep AI Analyze'}</span>
                    </button>
                  </div>

                  {/* Key Quantitative Readout Grid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Optical Activity</p>
                      <p className={`text-xs font-bold mt-0.5 ${opticalColorClass}`}>
                        {aiAnalysis?.opticalActivity || localStereo.opticalActivity}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Stereoisomers</p>
                      <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {aiAnalysis?.totalStereoisomers ?? localStereo.totalStereoisomersEstimate}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Geometric (E/Z)</p>
                      <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                        {aiAnalysis?.geometricInfo?.hasGeometricIsomerism
                          ? aiAnalysis.geometricInfo.configuration
                          : localStereo.geometricConfig !== 'None'
                            ? `(${localStereo.geometricConfig}) ${localStereo.geometricConfig === 'Z' ? 'Cis' : 'Trans'}`
                            : 'None'}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Chiral Centers</p>
                      <p className="font-mono-tabular text-sm font-bold text-amber-600 dark:text-[#FBBF24] mt-0.5">
                        {aiAnalysis
                          ? aiAnalysis.chiralCenters.length
                          : localStereo.chiralCenters.length}
                      </p>
                    </div>
                  </div>

                  {/* Hybridization & Molecular Planes Interactive Concept Strip */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#7C5CFF]/10 via-[var(--bg-surface-muted)] to-sky-500/10 border border-[#7C5CFF]/25 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#7C5CFF]" />
                        <span>How Hybridization Creates Planes</span>
                      </h3>
                      <span className="text-[10px] font-mono-tabular text-[var(--text-muted)]">
                        Tap to demo
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['sp3', 'sp³ Tetrahedral'],
                          ['sp2-cis', 'sp² Cis (Z)'],
                          ['sp2-trans', 'sp² Trans (E)'],
                          ['sp', 'sp Linear'],
                          ['allene', 'Allene 90°'],
                        ] as const
                      ).map(([kind, label]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => handleLoadHybridDemo(kind)}
                          className="px-2.5 py-1 rounded-full bg-[var(--bg-surface)] hover:bg-[#7C5CFF] hover:text-white border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-primary)] transition-colors"
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      <strong className="text-[var(--text-primary)]">sp²</strong> flattens bonds into a{' '}
                      <span className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">120° plane</span>{' '}
                      and locks C=C rotation via the π-bond, causing Cis/Trans (E/Z) across the{' '}
                      <span className="text-emerald-600 dark:text-[#34D399] font-semibold">emerald axis</span>.{' '}
                      <strong className="text-[var(--text-primary)]">sp³</strong> splits bonds into two{' '}
                      <span className="text-sky-600 dark:text-[#38BDF8] font-semibold">90° orthogonal planes</span>{' '}
                      enabling 3D R/S chirality.
                    </p>
                  </div>

                  {/* Valence Warnings */}
                  {localStereo.valenceWarnings.length > 0 && (
                    <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185] space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Valence Check</span>
                      </div>
                      {localStereo.valenceWarnings.map((w, i) => (
                        <p key={i} className="font-mono-tabular text-[11px]">
                          {w}
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Chiral Centers & CIP Priority Breakdown */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[var(--text-secondary)]">
                      CIP Priority Assignments
                    </h3>
                    {aiAnalysis && aiAnalysis.chiralCenters.length > 0 ? (
                      <div className="space-y-2">
                        {aiAnalysis.chiralCenters.map((cc, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                                Atom C#{cc.atomIndex}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  cc.configuration === 'R'
                                    ? 'text-emerald-600 dark:text-[#34D399]'
                                    : 'text-amber-600 dark:text-[#FBBF24]'
                                }`}
                              >
                                ({cc.configuration})
                              </span>
                            </div>
                            <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                              {cc.priorities.map((p, i) => `${i + 1}: ${p}`).join('  ›  ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : localStereo.chiralCenters.length > 0 ? (
                      <div className="space-y-2">
                        {localStereo.chiralCenters.map((cc) => (
                          <button
                            key={cc.atomId}
                            type="button"
                            onClick={() => setSelectedAtomId(cc.atomId)}
                            className="w-full text-left p-3 rounded-2xl bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF]/60 border border-[var(--border-hairline)] space-y-1 transition-colors"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                                Stereocenter C#{cc.atomId}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold ${
                                  cc.configuration === 'R'
                                    ? 'text-emerald-600 dark:text-[#34D399]'
                                    : 'text-amber-600 dark:text-[#FBBF24]'
                                }`}
                              >
                                ({cc.configuration})
                              </span>
                            </div>
                            <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                              {cc.priorities.map((p) => `${p.rank}: ${p.label}`).join('  ›  ')}
                            </p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">
                        No sp³ tetrahedral chiral centers detected in the current structure.
                      </p>
                    )}
                  </div>

                  {aiError && (
                    <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
                      {aiError}
                    </div>
                  )}

                  {/* Deep AI Results */}
                  {aiAnalysis && (
                    <div className="space-y-3 pt-3 border-t border-[var(--border-hairline)]">
                      <div>
                        <h3 className="text-xs font-bold text-teal-600 dark:text-[#2DD4BF] flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          <span>Symmetry Elements</span>
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                          {aiAnalysis.symmetryElements.join(' · ')}
                        </p>
                      </div>

                      {aiAnalysis.geometricInfo.planeExplanation && (
                        <div>
                          <h3 className="text-xs font-bold text-sky-600 dark:text-[#38BDF8] flex items-center gap-1.5">
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>Geometric / Plane Analysis</span>
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                            {aiAnalysis.geometricInfo.planeExplanation}
                          </p>
                        </div>
                      )}

                      <div className="p-3.5 rounded-2xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/35">
                        <h3 className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                          JEE Advanced Insight
                        </h3>
                        <p className="text-xs text-[var(--text-primary)] mt-1 leading-relaxed">
                          {aiAnalysis.jeeInsight}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onChangeMolecule(
                            {
                              ...displayMolecule,
                              iupacName: aiAnalysis.iupacName,
                              commonName: aiAnalysis.commonName,
                              opticalActivityHint: aiAnalysis.opticalActivity,
                              description: aiAnalysis.jeeInsight,
                            },
                            false,
                          )
                        }
                        className="w-full py-2 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Apply AI IUPAC & Common Name</span>
                      </button>
                    </div>
                  )}

                  {!aiAnalysis && displayMolecule.description && (
                    <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {displayMolecule.description}
                      </p>
                    </div>
                  )}
                </section>

                {/* Quick JEE Study Tutor Q&A */}
                <section className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
                  <h2 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#7C5CFF]" />
                    <span>Ask JEE Chemistry Tutor</span>
                  </h2>
                  <form onSubmit={handleAskTutor} className="flex gap-1.5">
                    <label htmlFor="tutor-input" className="sr-only">
                      Ask a stereochemistry question about this molecule
                    </label>
                    <input
                      id="tutor-input"
                      type="text"
                      value={tutorQuestion}
                      onChange={(e) => setTutorQuestion(e.target.value)}
                      placeholder="e.g., Why does sp² lock cis/trans planes?"
                      className="flex-1 min-w-0 h-9 px-3.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#7C5CFF]"
                    />
                    <button
                      type="submit"
                      disabled={tutorLoading || !tutorQuestion.trim()}
                      aria-label="Send question to JEE tutor"
                      className="h-9 w-9 shrink-0 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white flex items-center justify-center disabled:opacity-45 transition-colors"
                    >
                      {tutorLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </form>
                  {tutorAnswer && (
                    <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[#7C5CFF]/35 text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                      {tutorAnswer}
                    </div>
                  )}
                </section>
              </>
            ) : (
              /* TAB 2: ALL POSSIBLE ISOMERS & STEREOMERS OF ACTIVE MOLECULE */
              <section className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2.5">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      All Isomers & Stereomers
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Explore every enantiomer, diastereomer, E/Z geometric, chain, position & functional isomer for{' '}
                      <span className="font-mono-tabular font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                        {localStereo.formula}
                      </span>
                      .
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={labIsomersLoading}
                    onClick={() => void handleGenerateLabIsomers()}
                    className="w-full py-2.5 rounded-full bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm"
                  >
                    {labIsomersLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {labIsomersLoading
                        ? 'Computing 3D Isomers...'
                        : 'Generate All Structural & Stereoisomers (AI 3D)'}
                    </span>
                  </button>
                </div>

                {labIsomersError && (
                  <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
                    {labIsomersError}
                  </div>
                )}

                {/* Curated instant family if formula matches */}
                {matchingFamily && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[var(--text-secondary)]">
                      Curated JEE Family · {matchingFamily.title}
                    </p>
                    {matchingFamily.isomers.map((iso) => {
                      const isCurrent = iso.molecule.id === displayMolecule.id;
                      return (
                        <div
                          key={iso.id}
                          className={`p-3 rounded-2xl border transition-colors space-y-1.5 ${
                            isCurrent
                              ? 'bg-[#7C5CFF]/12 border-[#7C5CFF]'
                              : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                                {iso.molecule.iupacName}
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                {iso.molecule.commonName} ·{' '}
                                <span className="text-[#6D4AFF] dark:text-[#A78BFA] font-semibold">
                                  {iso.category}
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setShowHybridPlanes(true);
                                onChangeMolecule({ ...iso.molecule }, true);
                              }}
                              className="px-2.5 py-1 rounded-full bg-[#7C5CFF] text-white text-[11px] font-semibold flex items-center gap-0.5 shrink-0"
                            >
                              <span>Load</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                            {iso.keyDifference}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* AI Generated Isomers for ANY custom/PubChem molecule */}
                {labIsomers.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                      AI-Generated 3D Isomers ({labIsomers.length})
                    </p>
                    {labIsomers.map((iso, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                              {iso.iupacName}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {iso.commonName} ·{' '}
                              <span className="text-sky-600 dark:text-[#38BDF8] font-semibold">
                                {iso.category}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setShowHybridPlanes(true);
                              onChangeMolecule(iso.molecule, true);
                            }}
                            className="px-2.5 py-1 rounded-full bg-[#7C5CFF] text-white text-[11px] font-semibold flex items-center gap-0.5 shrink-0"
                          >
                            <span>3D View</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                          {iso.keyDifference}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
