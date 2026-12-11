import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Atom,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  EyeOff,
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
  RotateCcw,
  Ruler,
  Save,
  Send,
  SlidersHorizontal,
  Sparkles,
  TableProperties,
  Trash2,
  Undo2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BondStereo,
  BuilderPiece,
  Molecule3D,
  StereoAnalysisResult,
  ViewPlanePreset,
} from '../types/chemistry';
import {
  analyzeLocalStereochemistry,
  attachBuilderPiece,
  BUILDER_PIECES,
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
import { analyzeCondensedFormula } from '../chemistry/condensedFormula';
import type { ArOrbitalMode } from '../chemistry/arProjection';
import { postJsonApi } from '../services/api';
import {
  MolecularViewport3D,
  type MolecularRenderStyle,
} from './MolecularViewport3D';
import { CondensedFormulaChartModal } from './CondensedFormulaChartModal';
import { ArDeskOverlay } from './ArDeskOverlay';

interface GeneratedLabIsomer {
  iupacName: string;
  commonName: string;
  category: string;
  keyDifference: string;
  molecule: Molecule3D;
}

interface LabWorkspaceProps {
  molecule: Molecule3D;
  onChangeMolecule: (next: Molecule3D, pushHistory?: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onSaveMolecule: (mol: Molecule3D) => Promise<void>;
  initialArOpen?: boolean;
  onConsumeInitialAr?: () => void;
}

type DockTab = 'studio' | 'builder' | 'condensed';

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({
  molecule,
  onChangeMolecule,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSaveMolecule,
  initialArOpen = false,
  onConsumeInitialAr,
}) => {
  // 3D Render Style & Visual Layers
  const [renderStyle, setRenderStyle] = useState<MolecularRenderStyle>('ball-and-stick');
  const [arOpen, setArOpen] = useState(initialArOpen);
  const [selectedAtomId, setSelectedAtomId] = useState<number | null>(null);
  const [viewPlane, setViewPlane] = useState<ViewPlanePreset>('FREE');
  const [resetTrigger, setResetTrigger] = useState(0);
  const [orbitalMode, setOrbitalMode] = useState<ArOrbitalMode>('pi');
  const [showHybridPlanes, setShowHybridPlanes] = useState(false);
  const [showChiral, setShowChiral] = useState(true);
  const [showSymmetry, setShowSymmetry] = useState(
    Boolean(molecule.symmetryPlanes && molecule.symmetryPlanes.length > 0),
  );
  const [showHydrogens, setShowHydrogens] = useState(true);

  // Sleek Dock & Drawer States (unobstructed 3D stage by default!)
  const [dockTab, setDockTab] = useState<DockTab>('studio');
  const [dockExpanded, setDockExpanded] = useState(true);
  const [chartOpen, setChartOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : false,
  );
  const [inspectorTab, setInspectorTab] = useState<'stereo' | 'isomers'>('stereo');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1280px)');
    const handleViewportChange = (e: MediaQueryListEvent) => {
      setInspectorOpen(e.matches);
    };
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  useEffect(() => {
    if (initialArOpen) {
      setArOpen(true);
      onConsumeInitialAr?.();
    }
  }, [initialArOpen, onConsumeInitialAr]);

  // Builder state
  const [pieceCategory, setPieceCategory] = useState<BuilderPiece['category']>('functional');
  const [attachOrder, setAttachOrder] = useState<1 | 2 | 3>(1);
  const [attachStereo, setAttachStereo] = useState<BondStereo>('NONE');

  // Ruler & Mirror states
  const [rulerMode, setRulerMode] = useState(false);
  const [rulerAtomIds, setRulerAtomIds] = useState<number[]>([]);
  const [mirrorEnabled, setMirrorEnabled] = useState(false);
  const [superimposeFactor, setSuperimposeFactor] = useState(0);

  // Save & Copy feedback
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [copiedFormula, setCopiedFormula] = useState(false);

  // AI Deep Stereo Analysis
  const [aiAnalysis, setAiAnalysis] = useState<StereoAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // AI All-Isomers
  const [labIsomers, setLabIsomers] = useState<GeneratedLabIsomer[]>([]);
  const [labIsomersLoading, setLabIsomersLoading] = useState(false);
  const [labIsomersError, setLabIsomersError] = useState<string | null>(null);

  // Quick JEE Tutor Q&A
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Local stereochemistry + condensed formula analysis
  const { annotatedAtoms, summary: localStereo } = useMemo(
    () => analyzeLocalStereochemistry(molecule.atoms, molecule.bonds),
    [molecule.atoms, molecule.bonds],
  );

  const condensedReport = useMemo(
    () => analyzeCondensedFormula(annotatedAtoms, molecule.bonds),
    [annotatedAtoms, molecule.bonds],
  );

  const displayMolecule = useMemo<Molecule3D>(
    () => ({
      ...molecule,
      atoms: annotatedAtoms,
      formula: localStereo.formula,
      molecularWeight: localStereo.molecularWeight,
    }),
    [molecule, annotatedAtoms, localStereo],
  );

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
    setLabIsomers([]);
    setLabIsomersError(null);
    setSelectedAtomId(null);
    setRulerAtomIds([]);
    setShowSymmetry(Boolean(molecule.symmetryPlanes && molecule.symmetryPlanes.length > 0));
  }, [molecule.id]);

  const selectedAtom = useMemo(
    () => displayMolecule.atoms.find((a) => a.id === selectedAtomId) ?? null,
    [displayMolecule.atoms, selectedAtomId],
  );

  const hasCarbonDoubleBond = useMemo(() => {
    const atomMap = new Map(displayMolecule.atoms.map((a) => [a.id, a]));
    return displayMolecule.bonds.some((b) => {
      if (b.order !== 2) return false;
      const a = atomMap.get(b.fromId);
      const c = atomMap.get(b.toId);
      return a?.element === 'C' && c?.element === 'C';
    });
  }, [displayMolecule]);

  const matchingFamily = useMemo(
    () =>
      ISOMER_FAMILIES.find(
        (fam) =>
          fam.formula.replace(/\s+/g, '') === localStereo.formula.replace(/\s+/g, '') ||
          fam.isomers.some((iso) => iso.molecule.id === displayMolecule.id),
      ) ?? null,
    [localStereo.formula, displayMolecule.id],
  );

  const rulerMeasurement = useMemo(() => {
    if (rulerAtomIds.length < 2) return null;
    const atomMap = new Map(displayMolecule.atoms.map((a) => [a.id, a]));
    const a1 = atomMap.get(rulerAtomIds[0]);
    const a2 = atomMap.get(rulerAtomIds[1]);
    if (!a1 || !a2) return null;
    const d12 = measureDistance(a1, a2);
    if (rulerAtomIds.length === 3) {
      const a3 = atomMap.get(rulerAtomIds[2]);
      if (a3) {
        const ang = measureAngle(a1, a2, a3);
        return `${a1.element}${a1.id}–${a2.element}${a2.id}–${a3.element}${a3.id}: ${ang}°`;
      }
    }
    return `${a1.element}${a1.id}–${a2.element}${a2.id}: ${d12} Å`;
  }, [rulerAtomIds, displayMolecule.atoms]);

  const handleSelectAtom = (atomId: number | null) => {
    if (rulerMode) {
      if (atomId === null) return;
      setRulerAtomIds((prev) => {
        if (prev.includes(atomId)) return prev.filter((x) => x !== atomId);
        return [...prev, atomId].slice(-3);
      });
      return;
    }
    setSelectedAtomId(atomId);
  };

  const handleAttachPiece = (pieceId: string, explicitTargetId?: number | null) => {
    const targetId =
      explicitTargetId !== undefined ? explicitTargetId : selectedAtomId;
    const updated = attachBuilderPiece(
      displayMolecule,
      targetId,
      pieceId,
      attachOrder,
      attachStereo,
    );
    onChangeMolecule(updated, true);
  };

  const handleDeleteSelected = () => {
    if (selectedAtomId === null) return;
    const updated = deleteAtomFromMolecule(displayMolecule, selectedAtomId);
    setSelectedAtomId(null);
    onChangeMolecule(updated, true);
  };

  const handleCycleBond = () => {
    if (selectedAtomId === null) return;
    const updated = cycleBondOrderInMolecule(displayMolecule, selectedAtomId);
    onChangeMolecule(updated, true);
  };

  const handleInvertStereo = () => {
    const targetId = selectedAtomId ?? localStereo.chiralCenters[0]?.atomId ?? null;
    if (targetId === null) return;
    const updated = invertChiralityAtAtom(displayMolecule, targetId);
    onChangeMolecule(updated, true);
  };

  const handleFlipCisTrans = () => {
    const updated = flipAlkeneCisTrans(displayMolecule);
    setShowHybridPlanes(true);
    onChangeMolecule(updated, true);
  };

  const handleClearCore = () => {
    onChangeMolecule(
      { ...METHANE_CORE, id: `custom-${Date.now()}` },
      true,
    );
    setSelectedAtomId(0);
    setMirrorEnabled(false);
    setRulerAtomIds([]);
  };

  const handleLoadHybridDemo = (kind: 'sp3' | 'sp2-cis' | 'sp2-trans' | 'sp' | 'allene') => {
    setShowHybridPlanes(true);
    setOrbitalMode(kind === 'sp3' ? 'hybrid' : 'pi');
    if (kind === 'sp3') onChangeMolecule({ ...LACTIC_ACID_R }, true);
    if (kind === 'sp2-cis') onChangeMolecule({ ...CIS_2_BUTENE }, true);
    if (kind === 'sp2-trans') onChangeMolecule({ ...TRANS_2_BUTENE }, true);
    if (kind === 'sp') onChangeMolecule({ ...ETHYNE }, true);
    if (kind === 'allene') onChangeMolecule({ ...DIMETHYLALLENE }, true);
  };

  const handleSave = async () => {
    await onSaveMolecule({
      ...displayMolecule,
      id:
        displayMolecule.source === 'PRESET'
          ? `${displayMolecule.id}-saved-${Date.now()}`
          : displayMolecule.id,
      updatedAt: new Date().toISOString(),
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleCopyCondensed = async () => {
    try {
      await navigator.clipboard.writeText(condensedReport.condensedFormula);
      setCopiedFormula(true);
      window.setTimeout(() => setCopiedFormula(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleExportStudyNotes = () => {
    const md = [
      `# ${displayMolecule.iupacName} (${displayMolecule.commonName})`,
      `- **Molecular Formula:** ${localStereo.formula} (${localStereo.molecularWeight} g/mol)`,
      `- **Condensed Formula:** ${condensedReport.condensedFormula}`,
      `- **Bonds:** ${condensedReport.sigmaBonds} σ, ${condensedReport.piBonds} π · **DBE:** ${localStereo.dbe}`,
      `- **Optical Activity:** ${aiAnalysis?.opticalActivity || localStereo.opticalActivity}`,
      `- **Geometric (E/Z):** ${aiAnalysis?.geometricInfo?.configuration || localStereo.geometricConfig}`,
      `- **Hybridization:** sp³(${localStereo.hybridizationCounts.SP3}) · sp²(${localStereo.hybridizationCounts.SP2}) · sp(${localStereo.hybridizationCounts.SP})`,
      '',
      aiAnalysis ? `## JEE Insight\n${aiAnalysis.jeeInsight}` : displayMolecule.description || '',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${displayMolecule.commonName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-notes.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeepAiAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const data = await postJsonApi<StereoAnalysisResult>(
        '/api/gemini/analyze-stereo',
        {
          molecule: {
            iupacName: displayMolecule.iupacName,
            commonName: displayMolecule.commonName,
            formula: localStereo.formula,
            atoms: displayMolecule.atoms,
            bonds: displayMolecule.bonds,
          },
        },
        'Deep AI Stereochemistry analysis',
      );
      setAiAnalysis(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI stereochemistry engine.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateLabIsomers = async () => {
    setLabIsomersLoading(true);
    setLabIsomersError(null);
    try {
      const data = await postJsonApi<{ isomers?: GeneratedLabIsomer[] }>(
        '/api/gemini/generate-isomers',
        {
          molecule: {
            iupacName: displayMolecule.iupacName,
            commonName: displayMolecule.commonName,
            formula: localStereo.formula,
            atoms: displayMolecule.atoms,
            bonds: displayMolecule.bonds,
          },
        },
        'AI 3D Isomer generator',
      );
      setLabIsomers(Array.isArray(data.isomers) ? data.isomers : []);
    } catch (err) {
      setLabIsomersError(
        err instanceof Error ? err.message : 'Unable to generate 3D isomers right now.',
      );
    } finally {
      setLabIsomersLoading(false);
    }
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorQuestion.trim()) return;
    setTutorLoading(true);
    try {
      const data = await postJsonApi<{ answer: string }>(
        '/api/gemini/tutor',
        {
          question: tutorQuestion.trim(),
          moleculeContext: {
            iupacName: displayMolecule.iupacName,
            commonName: displayMolecule.commonName,
            formula: localStereo.formula,
            condensedFormula: condensedReport.condensedFormula,
            opticalActivity: localStereo.opticalActivity,
            geometricConfig: localStereo.geometricConfig,
          },
        },
        'JEE Chemistry Tutor',
      );
      setTutorAnswer(data.answer);
      setTutorQuestion('');
    } catch (err) {
      setTutorAnswer(err instanceof Error ? err.message : 'Unable to reach JEE Tutor right now.');
    } finally {
      setTutorLoading(false);
    }
  };

  const filteredPieces = useMemo(
    () => BUILDER_PIECES.filter((p) => p.category === pieceCategory),
    [pieceCategory],
  );

  const opticalColorClass =
    localStereo.opticalActivity === 'Optically Active'
      ? 'text-emerald-500 dark:text-[#34D399]'
      : localStereo.opticalActivity === 'Optically Inactive (Meso)'
        ? 'text-teal-500 dark:text-[#2DD4BF]'
        : 'text-[var(--text-secondary)]';

  const handleDockTabClick = (tab: DockTab) => {
    if (dockTab === tab && dockExpanded) {
      setDockExpanded(false);
    } else {
      setDockTab(tab);
      setDockExpanded(true);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-full min-w-0 min-h-0 bg-[#050814] text-[#F1F5F9] overflow-hidden">
      {/* Sleek Single-Row Lab Command Header (No double-stacked clutter) */}
      <div className="shrink-0 w-full max-w-full px-2.5 sm:px-4 py-2 bg-[var(--bg-surface)] text-[var(--text-primary)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-1.5 sm:gap-2.5 z-20 min-w-0">
        {/* Left: Preset Switcher + Clean Unboxed Identity */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Load preset 3D molecule"
            value={
              STARTER_PRESETS.some((p) => p.id === displayMolecule.id)
                ? displayMolecule.id
                : 'custom'
            }
            onChange={(e) => {
              const found = STARTER_PRESETS.find((p) => p.id === e.target.value);
              if (found) onChangeMolecule({ ...found }, true);
            }}
            className="h-8 px-2 sm:px-2.5 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] min-w-0 flex-1 sm:flex-none max-w-[138px] sm:max-w-[195px] truncate cursor-pointer"
          >
            {!STARTER_PRESETS.some((p) => p.id === displayMolecule.id) && (
              <option value="custom">Custom Structure</option>
            )}
            {STARTER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.commonName}
              </option>
            ))}
          </select>

          <div className="min-w-0 hidden sm:block">
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                {aiAnalysis?.iupacName || displayMolecule.iupacName}
              </h1>
              <span
                className="font-mono-tabular text-xs font-bold whitespace-nowrap shrink-0"
                style={{ color: 'var(--accent-secondary)' }}
              >
                {localStereo.formula}
              </span>
              <span className="hidden xl:inline font-mono-tabular text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
                · DBE {localStereo.dbe} · {localStereo.molecularWeight} g/mol
              </span>
            </div>
          </div>
        </div>

        {/* Right: Essential Compact Lab Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo"
              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setArOpen(true)}
            data-testid="open-ar-desk-btn"
            aria-label="Launch Augmented Reality Desk Overlay"
            className="h-8 px-2 sm:px-3 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 border border-sky-500/40 text-xs font-semibold text-sky-700 dark:text-[#38BDF8] flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">AR Desk</span>
            <span className="sm:hidden">AR</span>
          </button>

          <button
            type="button"
            onClick={() => setChartOpen(true)}
            data-testid="open-condensed-chart-btn"
            className="h-8 px-2 sm:px-3 rounded-lg bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <TableProperties
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--accent-primary)' }}
            />
            <span className="hidden md:inline">Condensed Chart</span>
            <span className="md:hidden">Chart</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            aria-label="Save molecule"
            className="studio-btn-primary h-8 px-2 sm:px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{savedFeedback ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            aria-label={inspectorOpen ? 'Hide Inspector' : 'Open Inspector'}
            style={
              inspectorOpen
                ? {
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary)',
                  }
                : undefined
            }
            className={`h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              inspectorOpen
                ? ''
                : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {inspectorOpen ? (
              <PanelRightClose className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden lg:inline">Inspector</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Full-Bleed High-Tech 3D Stage + Optional Slide-Over Inspector */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Full-Bleed 3D Molecular Stage */}
        <div className="flex-1 min-w-0 min-h-0 relative flex flex-col">
          {/* WebGL Canvas (yields WebGL context cleanly while full-screen AR Desk Overlay is open) */}
          <div className="flex-1 min-h-0 relative">
            {!arOpen ? (
              <MolecularViewport3D
                molecule={displayMolecule}
                renderStyle={renderStyle}
                selectedAtomId={selectedAtomId}
                onSelectAtom={handleSelectAtom}
                onDropBuilderPiece={(pieceId, targetId) => handleAttachPiece(pieceId, targetId)}
                viewPlane={viewPlane}
                resetTrigger={resetTrigger}
                showOrbitals={orbitalMode !== 'off'}
                orbitalMode={orbitalMode}
                showHybridPlanes={showHybridPlanes}
                showChiral={showChiral}
                showSymmetry={showSymmetry}
                showHydrogens={showHydrogens}
                rulerAtomIds={rulerAtomIds}
                mirrorOverlay={{
                  enabled: mirrorEnabled,
                  superimposeFactor,
                }}
              />
            ) : (
              <div className="w-full h-full bg-[#050814]" />
            )}

            {/* Top-Left Floating High-Tech Style Switcher & Live Condensed Formula HUD (SOLID rgba, ZERO backdrop-blur over WebGL) */}
            <div className="absolute top-2.5 sm:top-3 left-2.5 right-2.5 sm:left-3 sm:right-auto z-20 flex flex-col gap-1.5 sm:max-w-[calc(100%-24px)] pointer-events-none">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B1022]/95 border border-white/12 shadow-lg pointer-events-auto w-fit max-w-full overflow-x-auto no-scrollbar">
                {(
                  [
                    ['ball-and-stick', 'Ball & Stick'],
                    ['bond-line', 'Bond-Line 3D'],
                    ['space-filling', 'Space-Fill'],
                  ] as const
                ).map(([styleId, label]) => {
                  const active = renderStyle === styleId;
                  return (
                    <button
                      key={styleId}
                      type="button"
                      data-testid={`render-style-${styleId}`}
                      onClick={() => setRenderStyle(styleId)}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : undefined
                      }
                      className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'shadow-xs'
                          : 'text-[#CBD5E1] hover:text-white hover:bg-white/8'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Live Condensed Formula Strip */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B1022]/92 border border-white/10 pointer-events-auto w-fit max-w-full">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] shrink-0">
                  Condensed
                </span>
                <span
                  data-testid="live-condensed-formula"
                  className="font-mono-tabular text-xs font-bold text-[#38BDF8] truncate"
                >
                  {condensedReport.condensedFormula}
                </span>
                <span className="hidden sm:inline font-mono-tabular text-[10px] text-[#94A3B8] whitespace-nowrap shrink-0">
                  · {condensedReport.sigmaBonds}σ {condensedReport.piBonds}π
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCondensed()}
                  title="Copy condensed formula"
                  className="text-[#94A3B8] hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  {copiedFormula ? (
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Top-Right Compact Telemetry Pill (Selected atom / Ruler / Mirror slider) */}
            {(selectedAtom || rulerMode || mirrorEnabled) && (
              <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-1.5 max-w-[260px]">
                {selectedAtom && (
                  <div className="px-3 py-1.5 rounded-xl bg-[#0B1022]/95 border border-[#38BDF8]/45 text-[11px] font-mono-tabular text-[#E2E8F0] flex items-center gap-2 shadow-lg">
                    <span className="font-bold text-[#38BDF8]">
                      {selectedAtom.element}#{selectedAtom.id}
                    </span>
                    <span className="text-[#94A3B8]">
                      {selectedAtom.hybridization !== 'NONE'
                        ? selectedAtom.hybridization.replace('SP', 'sp')
                        : '1s'}
                    </span>
                    {selectedAtom.chiralLabel && (
                      <span className="font-bold text-[#34D399]">
                        ({selectedAtom.chiralLabel})
                      </span>
                    )}
                  </div>
                )}

                {rulerMode && (
                  <div className="px-3 py-1.5 rounded-xl bg-[#0B1022]/95 border border-[#2DD4BF]/50 text-[11px] font-mono-tabular text-[#2DD4BF] shadow-lg">
                    {rulerMeasurement || 'Tap 2 atoms (Å) or 3 atoms (°)'}
                  </div>
                )}

                {mirrorEnabled && (
                  <div className="px-3 py-2 rounded-xl bg-[#0B1022]/95 border border-[#2DD4BF]/50 flex items-center gap-2.5 shadow-lg">
                    <span className="text-[11px] font-semibold text-[#2DD4BF] whitespace-nowrap">
                      Superimpose
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(superimposeFactor * 100)}
                      onChange={(e) => setSuperimposeFactor(Number(e.target.value) / 100)}
                      className="w-24 accent-[#2DD4BF]"
                    />
                    <span className="font-mono-tabular text-[11px] font-bold text-white w-8 text-right">
                      {Math.round(superimposeFactor * 100)}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sleek Collapsible Bottom Command Dock (Solid opaque surface, zero viewport clutter) */}
          <div className="shrink-0 bg-[#0A0F1E] border-t border-white/10 z-20">
            {/* Compact Tab Strip */}
            <div className="px-3 sm:px-4 h-10 flex items-center justify-between gap-2 border-b border-white/8">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    ['studio', 'Studio', 'Studio & Layers', SlidersHorizontal],
                    ['builder', 'Builder', '3D Builder (33)', Wrench],
                    ['condensed', 'Formula', 'Condensed & Formula', TableProperties],
                  ] as const
                ).map(([tabId, shortLabel, fullLabel, Icon]) => {
                  const active = dockTab === tabId && dockExpanded;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      data-testid={`dock-tab-${tabId}`}
                      onClick={() => handleDockTabClick(tabId)}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-contrast)',
                            }
                          : undefined
                      }
                      className={`h-7 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? ''
                          : 'text-[#94A3B8] hover:text-white hover:bg-white/6'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="sm:hidden">{shortLabel}</span>
                      <span className="hidden sm:inline">{fullLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setViewPlane('FREE');
                    setResetTrigger((n) => n + 1);
                  }}
                  title="Reset 3D camera"
                  className="h-7 px-2 rounded-lg text-[11px] font-semibold text-[#94A3B8] hover:text-white hover:bg-white/6 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockExpanded((e) => !e)}
                  aria-label={dockExpanded ? 'Collapse lab dock' : 'Expand lab dock'}
                  className="h-7 px-2 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  {dockExpanded ? (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Hide</span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Controls</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Compact Dock Body */}
            {dockExpanded && (
              <div className="px-3 sm:px-4 py-2.5 bg-[#080C19]">
                {dockTab === 'studio' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Modular Orbital Mode + Stereo Layers */}
                    <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] mr-0.5 whitespace-nowrap">
                        Orbitals
                      </span>
                      <div className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 p-0.5 shrink-0">
                        {(
                          [
                            ['pi', 'π'],
                            ['hybrid', 'Hybrid'],
                            ['all', 'All'],
                            ['off', 'Off'],
                          ] as [ArOrbitalMode, string][]
                        ).map(([mode, lbl]) => (
                          <button
                            key={mode}
                            type="button"
                            data-testid={`lab-orbital-${mode}`}
                            onClick={() => setOrbitalMode(mode)}
                            className={`h-6 px-2 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                              orbitalMode === mode
                                ? 'bg-[#38BDF8] text-[#050814]'
                                : 'text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <span className="h-4 w-px bg-white/10 mx-0.5 shrink-0" />

                      {(
                        [
                          ['Planes', showHybridPlanes, () => setShowHybridPlanes((v) => !v)],
                          ['Chiral & CIP', showChiral, () => setShowChiral((v) => !v)],
                          ['Symmetry σ', showSymmetry, () => setShowSymmetry((v) => !v)],
                        ] as const
                      ).map(([label, active, toggle]) => (
                        <button
                          key={label}
                          type="button"
                          onClick={toggle}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--accent-soft)',
                                  borderColor: 'var(--accent-primary)',
                                }
                              : undefined
                          }
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                            active
                              ? 'text-white'
                              : 'bg-white/4 border-white/10 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}

                      {renderStyle !== 'bond-line' && (
                        <button
                          type="button"
                          onClick={() => setShowHydrogens((v) => !v)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border flex items-center gap-1 transition-colors cursor-pointer ${
                            showHydrogens
                              ? 'bg-white/10 border-white/20 text-white'
                              : 'bg-white/4 border-white/10 text-[#94A3B8]'
                          }`}
                        >
                          {showHydrogens ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>H</span>
                        </button>
                      )}
                    </div>

                    {/* Camera Planes & Precision Tools */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
                      <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/10">
                        {(['FREE', 'XY', 'XZ', 'YZ'] as ViewPlanePreset[]).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setViewPlane(p)}
                            className={`px-2 py-1 rounded-md font-mono-tabular text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                              viewPlane === p
                                ? 'bg-[#38BDF8] text-[#050814]'
                                : 'text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {p === 'FREE' ? '3D' : p}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setRulerMode((v) => !v);
                          setRulerAtomIds([]);
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          rulerMode
                            ? 'bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]'
                            : 'bg-white/4 border-white/10 text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <Ruler className="w-3 h-3" />
                        <span>Ruler</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMirrorEnabled((v) => !v);
                          setSuperimposeFactor(0);
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          mirrorEnabled
                            ? 'bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]'
                            : 'bg-white/4 border-white/10 text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3 h-3" />
                        <span>Mirror</span>
                      </button>

                      {hasCarbonDoubleBond && (
                        <button
                          type="button"
                          onClick={handleFlipCisTrans}
                          className="h-7 px-2.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/45 text-[11px] font-semibold text-[#38BDF8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3" />
                          <span>Flip E/Z</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {dockTab === 'builder' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Piece Categories */}
                      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                        {(
                          [
                            ['functional', 'Functional (10)'],
                            ['chain', 'Chains (7)'],
                            ['ring', 'Rings (6)'],
                            ['atom', 'Atoms (10)'],
                          ] as const
                        ).map(([cat, label]) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setPieceCategory(cat)}
                            className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                              pieceCategory === cat
                                ? 'bg-[#7C5CFF] text-white'
                                : 'bg-white/5 text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {/* Bond Order, Stereo & Structural Edit Actions */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/10">
                          {([1, 2, 3] as const).map((ord) => (
                            <button
                              key={ord}
                              type="button"
                              onClick={() => setAttachOrder(ord)}
                              className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] font-bold cursor-pointer ${
                                attachOrder === ord
                                  ? 'bg-[#38BDF8] text-[#050814]'
                                  : 'text-[#94A3B8] hover:text-white'
                              }`}
                            >
                              {ord === 1 ? '–' : ord === 2 ? '=' : '≡'}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/5 border border-white/10">
                          {(
                            [
                              ['NONE', 'Plain'],
                              ['WEDGE', '▲'],
                              ['DASH', '┆'],
                            ] as const
                          ).map(([st, lbl]) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setAttachStereo(st)}
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                                attachStereo === st
                                  ? 'bg-[#7C5CFF] text-white'
                                  : 'text-[#94A3B8] hover:text-white'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={handleInvertStereo}
                          disabled={selectedAtomId === null && localStereo.chiralCenters.length === 0}
                          className="h-7 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] disabled:opacity-35 whitespace-nowrap cursor-pointer"
                        >
                          Invert R/S
                        </button>
                        <button
                          type="button"
                          onClick={handleCycleBond}
                          disabled={selectedAtomId === null}
                          className="h-7 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] disabled:opacity-35 whitespace-nowrap cursor-pointer"
                        >
                          Cycle Bond
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteSelected}
                          disabled={selectedAtomId === null}
                          aria-label="Delete selected atom"
                          className="h-7 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleClearCore}
                          className="h-7 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-[11px] font-semibold text-[#CBD5E1] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New Core</span>
                        </button>
                      </div>
                    </div>

                    {/* Horizontal Scrollable 33-Piece Tray (Click to Snap or Drag to 3D Atom) */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {filteredPieces.map((piece) => (
                        <button
                          key={piece.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/stereolab-piece', piece.id);
                            e.dataTransfer.effectAllowed = 'copy';
                          }}
                          onClick={() => handleAttachPiece(piece.id)}
                          title={`Click or drag ${piece.name} (${piece.label}) onto an atom`}
                          className="px-2.5 py-1.5 rounded-lg bg-[#11182E] hover:bg-[#192344] border border-white/10 hover:border-[#38BDF8] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-grab active:cursor-grabbing"
                        >
                          <span className="font-mono-tabular text-xs font-bold text-[#38BDF8]">
                            {piece.label}
                          </span>
                          <span className="text-[11px] text-[#94A3B8]">{piece.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {dockTab === 'condensed' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-mono-tabular text-sm font-bold text-[#38BDF8]">
                          {condensedReport.condensedFormula}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#94A3B8] whitespace-nowrap">
                          {localStereo.formula} · {condensedReport.sigmaBonds} σ · {condensedReport.piBonds} π · DBE {localStereo.dbe}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {condensedReport.groupBreakdown.slice(0, 6).map((g) => (
                          <span
                            key={`${g.unit}-${g.hybridization}`}
                            className="px-2 py-0.5 rounded-md bg-white/6 border border-white/10 font-mono-tabular text-[11px] text-[#E2E8F0] whitespace-nowrap"
                          >
                            {g.count}× {g.unit}{' '}
                            <span className="text-[#94A3B8]">({g.hybridization})</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRenderStyle('bond-line')}
                        className="h-8 px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#E2E8F0] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <GitBranch className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>Bond-Line 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartOpen(true)}
                        className="h-8 px-3.5 rounded-lg bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <TableProperties className="w-3.5 h-3.5" />
                        <span>Open JEE Formula Chart</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sleek Slide-Over Right Inspector Drawer (Docked on xl+, clean slide-over on tablet/mobile) */}
        {inspectorOpen && (
          <aside className="absolute inset-y-0 right-0 z-30 w-full max-w-[360px] xl:static xl:w-[360px] shrink-0 bg-[var(--bg-surface)] text-[var(--text-primary)] border-l border-[var(--border-hairline)] flex flex-col overflow-hidden shadow-2xl xl:shadow-none">
            {/* Inspector Header */}
            <div className="shrink-0 px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex-1">
                <button
                  type="button"
                  onClick={() => setInspectorTab('stereo')}
                  style={
                    inspectorTab === 'stereo'
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    inspectorTab === 'stereo'
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Stereo & CIP
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('isomers')}
                  style={
                    inspectorTab === 'isomers'
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    inspectorTab === 'isomers'
                      ? ''
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Isomers & AI
                </button>
              </div>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                aria-label="Close inspector"
                className="w-8 h-8 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] xl:hidden shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Inspector Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {inspectorTab === 'stereo' ? (
                <>
                  {/* Deep AI Trigger + Export */}
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Atom className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                      <span>Stereo Analyzer</span>
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleExportStudyNotes}
                        title="Export Markdown study notes"
                        className="h-8 w-8 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDeepAiAnalysis}
                        disabled={aiLoading}
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary)',
                        }}
                        className="h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        {aiLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{aiLoading ? 'Analyzing...' : 'Deep AI'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quantitative Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Optical Activity</p>
                      <p className={`text-xs font-bold mt-0.5 ${opticalColorClass}`}>
                        {aiAnalysis?.opticalActivity || localStereo.opticalActivity}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Stereoisomers</p>
                      <p className="font-mono-tabular text-sm font-bold text-[var(--text-primary)] mt-0.5">
                        {aiAnalysis?.totalStereoisomers ?? localStereo.totalStereoisomersEstimate}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Geometric (E/Z)</p>
                      <p className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                        {aiAnalysis?.geometricInfo?.hasGeometricIsomerism
                          ? aiAnalysis.geometricInfo.configuration
                          : localStereo.geometricConfig !== 'None'
                            ? `(${localStereo.geometricConfig}) ${localStereo.geometricConfig === 'Z' ? 'Cis' : 'Trans'}`
                            : 'None'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-[11px] text-[var(--text-muted)]">Chiral Centers</p>
                      <p className="font-mono-tabular text-sm font-bold text-amber-600 dark:text-[#FBBF24] mt-0.5">
                        {aiAnalysis
                          ? aiAnalysis.chiralCenters.length
                          : localStereo.chiralCenters.length}
                      </p>
                    </div>
                  </div>

                  {/* Hybridization & Planes 1-Tap Demos */}
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                        <span>Hybridization Planes Demo</span>
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['sp3', 'sp³ Tetra'],
                          ['sp2-cis', 'sp² Cis'],
                          ['sp2-trans', 'sp² Trans'],
                          ['sp', 'sp Linear'],
                          ['allene', 'Allene 90°'],
                        ] as const
                      ).map(([kind, label]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => handleLoadHybridDemo(kind)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] hover:bg-[#7C5CFF] hover:text-white border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {localStereo.valenceWarnings.length > 0 && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185] space-y-1">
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

                  {/* CIP Priority Assignments */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[var(--text-secondary)]">
                      CIP Priority Assignments
                    </h3>
                    {aiAnalysis && aiAnalysis.chiralCenters.length > 0 ? (
                      <div className="space-y-2">
                        {aiAnalysis.chiralCenters.map((cc, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1"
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
                              {cc.priorities.map((p, i) => `${i + 1}: ${p}`).join(' › ')}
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
                            className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-surface-muted)] hover:border-[#7C5CFF]/60 border border-[var(--border-hairline)] space-y-1 transition-colors cursor-pointer"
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
                              {cc.priorities.map((p) => `${p.rank}: ${p.label}`).join(' › ')}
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
                    <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
                      {aiError}
                    </div>
                  )}

                  {aiAnalysis && (
                    <div className="space-y-2.5 pt-2.5 border-t border-[var(--border-hairline)]">
                      <div>
                        <h3 className="text-xs font-bold text-teal-600 dark:text-[#2DD4BF]">
                          Symmetry Elements
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {aiAnalysis.symmetryElements.join(' · ')}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#7C5CFF]/10 border border-[#7C5CFF]/35">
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
                        className="w-full py-2 rounded-xl bg-[#7C5CFF] hover:bg-[#6B48FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Apply AI IUPAC Name</span>
                      </button>
                    </div>
                  )}

                  {!aiAnalysis && displayMolecule.description && (
                    <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {displayMolecule.description}
                      </p>
                    </div>
                  )}

                  {/* Quick JEE Tutor Q&A */}
                  <section className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                    <h3 className="font-display text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                      <span>Ask JEE Chemistry Tutor</span>
                    </h3>
                    <form onSubmit={handleAskTutor} className="flex gap-1.5">
                      <input
                        type="text"
                        value={tutorQuestion}
                        onChange={(e) => setTutorQuestion(e.target.value)}
                        placeholder="Ask about planes, CIP, or isomerism..."
                        className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                      <button
                        type="submit"
                        disabled={tutorLoading || !tutorQuestion.trim()}
                        aria-label="Send question"
                        className="studio-btn-primary h-9 w-9 shrink-0 rounded-xl flex items-center justify-center disabled:opacity-45 cursor-pointer"
                      >
                        {tutorLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </form>
                    {tutorAnswer && (
                      <div className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                        {tutorAnswer}
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <section className="space-y-3.5">
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-2.5">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        All Isomers & Stereomers
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        Generate enantiomers, diastereomers, E/Z & structural isomers for{' '}
                        <span
                          className="font-mono-tabular font-semibold"
                          style={{ color: 'var(--accent-secondary)' }}
                        >
                          {localStereo.formula}
                        </span>
                        .
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={labIsomersLoading}
                      onClick={() => void handleGenerateLabIsomers()}
                      className="studio-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {labIsomersLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {labIsomersLoading ? 'Computing 3D Isomers...' : 'Generate AI 3D Isomers'}
                      </span>
                    </button>
                  </div>

                  {labIsomersError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 dark:text-[#FB7185]">
                      {labIsomersError}
                    </div>
                  )}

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
                            className={`p-3 rounded-xl border space-y-1.5 ${
                              isCurrent
                                ? 'bg-[#7C5CFF]/12 border-[#7C5CFF]'
                                : 'bg-[var(--bg-surface-muted)] border-[var(--border-hairline)]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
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
                                className="px-2.5 py-1 rounded-lg bg-[#7C5CFF] text-white text-[11px] font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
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

                  {labIsomers.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#6D4AFF] dark:text-[#A78BFA]">
                        AI-Generated 3D Isomers ({labIsomers.length})
                      </p>
                      {labIsomers.map((iso, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-1.5"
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
                              className="px-2.5 py-1 rounded-lg bg-[#7C5CFF] text-white text-[11px] font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
                            >
                              <span>3D</span>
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
            </div>
          </aside>
        )}
      </div>

      {/* JEE Condensed Formula & 3D Bond-Line Reference Chart Modal */}
      <CondensedFormulaChartModal
        open={chartOpen}
        onClose={() => setChartOpen(false)}
        activeMolecule={displayMolecule}
        activeFormula={localStereo.formula}
        activeReport={condensedReport}
        onLoadMolecule={(mol, style) => {
          onChangeMolecule(mol, true);
          if (style) setRenderStyle(style);
        }}
      />

      {/* Full-Screen Augmented Reality Desk Projection Overlay */}
      {arOpen && (
        <ArDeskOverlay
          molecule={displayMolecule}
          renderStyle={renderStyle}
          onChangeRenderStyle={setRenderStyle}
          onChangeMolecule={(next) => onChangeMolecule(next, true)}
          onClose={() => setArOpen(false)}
        />
      )}
    </div>
  );
};
