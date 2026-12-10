import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  ChevronDown,
  ChevronUp,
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
  cycleBondOrderInMolecule,
  deleteAtomFromMolecule,
  invertChiralityAtAtom,
  measureAngle,
  measureDistance,
} from '../chemistry/engine';
import { METHANE_CORE, STARTER_PRESETS } from '../chemistry/presets';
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

const VIEW_PLANES: Array<{ id: ViewPlanePreset; label: string; hint: string }> = [
  { id: 'FREE', label: '3D Free', hint: 'Isometric perspective' },
  { id: 'XY', label: 'XY Plane', hint: 'Front E/Z plane view' },
  { id: 'XZ', label: 'XZ Plane', hint: 'Top-down π-orbital view' },
  { id: 'YZ', label: 'YZ Plane', hint: 'Side Newman profile' },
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

  // 4 Toggleable Visual Layers
  const [showOrbitals, setShowOrbitals] = useState(true);
  const [showChiral, setShowChiral] = useState(true);
  const [showSymmetry, setShowSymmetry] = useState(false);
  const [showHydrogens, setShowHydrogens] = useState(true);

  // Advanced tools: Measurement Ruler & Mirror-Image Superimposition Comparator
  const [rulerMode, setRulerMode] = useState(false);
  const [rulerAtomIds, setRulerAtomIds] = useState<number[]>([]);
  const [mirrorMode, setMirrorMode] = useState(false);
  const [superimposeFactor, setSuperimposeFactor] = useState(0);

  // Collapsible Builder Dock & Inspector Drawer (default collapsed on mobile so 3D viewport stays spacious)
  const [builderOpen, setBuilderOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [builderTab, setBuilderTab] = useState<'functional' | 'block' | 'atom'>('functional');
  const [bondOrder, setBondOrder] = useState<1 | 2 | 3>(1);
  const [bondStereo, setBondStereo] = useState<BondStereo>('NONE');
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  // Deep Gemini AI Stereochemistry Analyzer & Tutor state
  const [aiAnalysis, setAiAnalysis] = useState<StereoAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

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
    onChangeMolecule(next, true);
  };

  const handlePresetChange = (presetId: string) => {
    const found = STARTER_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setAiAnalysis(null);
    setAiError(null);
    setRulerAtomIds([]);
    setSelectedAtomId(0);
    setShowSymmetry(Boolean(found.symmetryPlanes && found.symmetryPlanes.length > 0));
    onChangeMolecule({ ...found }, true);
  };

  const handleClearCore = () => {
    setAiAnalysis(null);
    setAiError(null);
    setRulerAtomIds([]);
    setSelectedAtomId(0);
    setShowSymmetry(false);
    onChangeMolecule(
      { ...METHANE_CORE, id: `custom_${Date.now()}` },
      true,
    );
  };

  const handleInvertChirality = () => {
    const targetId =
      selectedAtomId ?? localStereo.chiralCenters[0]?.atomId ?? 0;
    const next = invertChiralityAtAtom(displayMolecule, targetId);
    setAiAnalysis(null);
    onChangeMolecule(next, true);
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
    setSaveFeedback('Saved locally');
    window.setTimeout(() => setSaveFeedback(null), 2200);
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
      if (!res.ok) {
        throw new Error(data.error || `Analysis failed (${res.status})`);
      }
      setAiAnalysis(data as StereoAnalysisResult);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to complete AI stereochemistry analysis.',
      );
    } finally {
      setAiLoading(false);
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

  const opticalColorClass =
    localStereo.opticalActivity === 'Optically Active'
      ? 'text-[#34D399]'
      : localStereo.opticalActivity.includes('Meso')
        ? 'text-[#FB7185]'
        : 'text-[#94A3B8]';

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#070B14]">
      {/* Molecule Identity & Quick Actions Bar */}
      <div className="shrink-0 bg-[#0D1322] border-b border-[#283757] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1
              data-testid="active-iupac-name"
              className="font-display text-base sm:text-lg font-semibold text-[#F1F5F9] truncate max-w-[360px] sm:max-w-[460px]"
            >
              {aiAnalysis?.iupacName || displayMolecule.iupacName}
            </h1>
            <span className="text-xs sm:text-sm text-[#94A3B8] truncate">
              {aiAnalysis?.commonName || displayMolecule.commonName}
            </span>
          </div>

          {/* Unboxed clean mono telemetry line */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-xs font-mono-tabular text-[#94A3B8]">
            <span data-testid="active-formula" className="text-[#38BDF8] font-semibold">
              {localStereo.formula}
            </span>
            <span aria-hidden="true" className="text-[#283757]">·</span>
            <span>{localStereo.molecularWeight.toFixed(2)} g/mol</span>
            <span aria-hidden="true" className="text-[#283757]">·</span>
            <span>DBE {localStereo.dbe}</span>
            <span aria-hidden="true" className="text-[#283757]">·</span>
            <span>
              sp³ {localStereo.hybridizationCounts.SP3} / sp² {localStereo.hybridizationCounts.SP2} / sp{' '}
              {localStereo.hybridizationCounts.SP}
            </span>
            <span aria-hidden="true" className="text-[#283757]">·</span>
            <span className={`font-sans font-medium ${opticalColorClass}`}>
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
            value={
              STARTER_PRESETS.some((p) => p.id === molecule.id) ? molecule.id : ''
            }
            onChange={(e) => handlePresetChange(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8] flex-1 sm:flex-none min-w-[130px] max-w-[190px]"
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

          <div className="flex items-center rounded-lg border border-[#283757] bg-[#131B2E] overflow-hidden">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo edit"
              title="Undo"
              className="h-9 w-9 flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#19243B] disabled:opacity-35 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo edit"
              title="Redo"
              className="h-9 w-9 flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#19243B] border-l border-[#283757] disabled:opacity-35 transition-colors"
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
            className="h-9 px-2.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#38BDF8]/60 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleClearCore}
            aria-label="Clear to new methane carbon core"
            title="New Carbon Core"
            className="h-9 px-2.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#38BDF8]/60 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Core</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="h-9 px-3 rounded-lg bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#070B14] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saveFeedback ?? 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            aria-label={inspectorOpen ? 'Hide stereochemistry inspector' : 'Show stereochemistry inspector'}
            className="h-9 w-9 rounded-lg bg-[#131B2E] border border-[#283757] flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#38BDF8]/60 transition-colors"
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
        <div className="flex-1 flex flex-col min-w-0 min-h-[380px] relative">
          {/* Compact Top Viewport HUD Strip (Viewing Planes + 4 Visual Layers + Ruler/Mirror) */}
          <div className="shrink-0 bg-[#0D1322] border-b border-[#283757]/70 px-3 py-1.5 flex flex-wrap items-center justify-between gap-1.5 z-20">
            {/* Viewing Plane Presets */}
            <div
              role="group"
              aria-label="Viewing plane presets"
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#131B2E] border border-[#283757]"
            >
              {VIEW_PLANES.map((vp) => {
                const active = viewPlane === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    title={vp.hint}
                    onClick={() => setViewPlane(vp.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#38BDF8] text-[#070B14] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {vp.label}
                  </button>
                );
              })}
            </div>

            {/* 4 Visual Layer Toggles + Ruler + Mirror Compare */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-pressed={showOrbitals}
                onClick={() => setShowOrbitals((v) => !v)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showOrbitals
                    ? 'bg-[#19243B] border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#131B2E] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Orbitals
              </button>
              <button
                type="button"
                aria-pressed={showChiral}
                onClick={() => setShowChiral((v) => !v)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showChiral
                    ? 'bg-[#19243B] border-[#FBBF24] text-[#FBBF24]'
                    : 'bg-[#131B2E] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Chiral / CIP
              </button>
              <button
                type="button"
                aria-pressed={showSymmetry}
                onClick={() => setShowSymmetry((v) => !v)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showSymmetry
                    ? 'bg-[#19243B] border-[#2DD4BF] text-[#2DD4BF]'
                    : 'bg-[#131B2E] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Symmetry (σ)
              </button>
              <button
                type="button"
                aria-pressed={showHydrogens}
                onClick={() => setShowHydrogens((v) => !v)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showHydrogens
                    ? 'bg-[#19243B] border-[#94A3B8] text-[#F1F5F9]'
                    : 'bg-[#131B2E] border-[#283757] text-[#64748B] hover:text-[#F1F5F9]'
                }`}
              >
                H Atoms
              </button>

              <span aria-hidden="true" className="w-px h-4 bg-[#283757] mx-0.5 hidden sm:inline-block" />

              <button
                type="button"
                aria-pressed={rulerMode}
                onClick={() => {
                  setRulerMode((v) => !v);
                  setRulerAtomIds([]);
                  setMirrorMode(false);
                }}
                title="Measure bond distances (2 atoms) and angles (3 atoms)"
                className={`px-2 py-1 rounded-md text-[11px] font-medium border flex items-center gap-1 transition-colors whitespace-nowrap ${
                  rulerMode
                    ? 'bg-[#19243B] border-[#2DD4BF] text-[#2DD4BF]'
                    : 'bg-[#131B2E] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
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
                className={`px-2 py-1 rounded-md text-[11px] font-medium border flex items-center gap-1 transition-colors whitespace-nowrap ${
                  mirrorMode
                    ? 'bg-[#19243B] border-[#A78BFA] text-[#A78BFA]'
                    : 'bg-[#131B2E] border-[#283757] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Mirror Test</span>
              </button>
            </div>
          </div>

          {/* 3D Canvas Container */}
          <div className="flex-1 relative min-h-[300px]">
            <MolecularViewport3D
              molecule={displayMolecule}
              selectedAtomId={selectedAtomId}
              onSelectAtom={handleSelectAtom}
              onDropBuilderPiece={(pieceId, targetId) => handleSnapPiece(pieceId, targetId)}
              viewPlane={viewPlane}
              resetTrigger={resetTrigger}
              showOrbitals={showOrbitals}
              showChiral={showChiral}
              showSymmetry={showSymmetry}
              showHydrogens={showHydrogens}
              rulerAtomIds={rulerMode ? rulerAtomIds : []}
              mirrorOverlay={{ enabled: mirrorMode, superimposeFactor }}
              testId="lab-3d-viewport"
            />

            {/* Floating Bottom-Left Selected Atom or Ruler/Mirror HUD (solid surface, zero backdrop-blur) */}
            <div className="absolute left-3 bottom-3 z-20 flex flex-wrap items-center gap-2 pointer-events-auto">
              {selectedAtom && !mirrorMode && (
                <div className="px-3 py-1.5 rounded-lg bg-[#0D1322]/95 border border-[#283757] text-xs font-mono-tabular text-[#F1F5F9] flex items-center gap-2">
                  <span className="text-[#38BDF8] font-semibold">
                    {selectedAtom.element}#{selectedAtom.id}
                  </span>
                  <span className="text-[#64748B]">·</span>
                  <span className="text-[#94A3B8]">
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
                <div className="px-3 py-1.5 rounded-lg bg-[#0D1322]/95 border border-[#2DD4BF] text-xs font-mono-tabular text-[#2DD4BF] flex items-center gap-2">
                  <Ruler className="w-3.5 h-3.5" />
                  {rulerReadout ? (
                    <span>
                      {rulerReadout.label}: <strong className="text-[#F1F5F9]">{rulerReadout.value}</strong>
                    </span>
                  ) : (
                    <span>
                      Click 2 atoms for bond length (Å) or 3 atoms for bond angle (°) — {rulerAtomIds.length}/3
                    </span>
                  )}
                </div>
              )}

              {mirrorMode && (
                <div className="px-3.5 py-2 rounded-lg bg-[#0D1322]/95 border border-[#A78BFA] text-xs text-[#F1F5F9] flex items-center gap-3">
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
                    className="w-32 accent-[#A78BFA]"
                  />
                  <span className="font-mono-tabular text-[#94A3B8] w-9 text-right">
                    {Math.round(superimposeFactor * 100)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Collapsible Organic Puzzle Builder Dock */}
          <div className="shrink-0 bg-[#0D1322] border-t border-[#283757]">
            <div className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-[#283757]/60">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBuilderOpen((v) => !v)}
                  aria-expanded={builderOpen}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9] hover:text-[#38BDF8] transition-colors"
                >
                  {builderOpen ? (
                    <ChevronDown className="w-4 h-4 text-[#38BDF8]" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-[#38BDF8]" />
                  )}
                  <span>Organic Puzzle Builder</span>
                </button>
                <span className="hidden md:inline text-[11px] text-[#64748B]">
                  Drag onto 3D canvas or tap to snap onto {selectedAtom ? `${selectedAtom.element}#${selectedAtom.id}` : 'carbon core'}
                </span>
              </div>

              {/* Quick Atom & Bond Editing Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCycleBond}
                  disabled={selectedAtomId === null}
                  title="Cycle bond order (1 → 2 → 3)"
                  className="px-2 py-1 rounded bg-[#131B2E] border border-[#283757] text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#38BDF8]/60 disabled:opacity-40 whitespace-nowrap"
                >
                  Cycle Bond
                </button>
                <button
                  type="button"
                  onClick={handleInvertChirality}
                  title="Invert chirality (swap substituents R ↔ S)"
                  className="px-2 py-1 rounded bg-[#131B2E] border border-[#283757] text-[11px] font-medium text-[#FBBF24] hover:bg-[#19243B] whitespace-nowrap"
                >
                  Invert R/S
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAtom}
                  disabled={selectedAtomId === null || displayMolecule.atoms.length <= 1}
                  aria-label="Delete selected atom"
                  title="Delete selected atom"
                  className="p-1 rounded bg-[#131B2E] border border-[#283757] text-[#FB7185] hover:bg-[#FB7185]/10 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {builderOpen && (
              <div className="p-3 space-y-2.5 max-h-[38vh] lg:max-h-none overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* 3 Categorized Tabs */}
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#131B2E] border border-[#283757] overflow-x-auto max-w-full">
                    {(
                      [
                        ['functional', 'Functional Groups (7)'],
                        ['block', 'Puzzle Blocks (6)'],
                        ['atom', 'Atoms (9)'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBuilderTab(id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                          builderTab === id
                            ? 'bg-[#19243B] text-[#38BDF8]'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Bond Order & Stereo Selectors */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="flex items-center gap-1 bg-[#131B2E] border border-[#283757] rounded-lg p-0.5">
                      {([1, 2, 3] as const).map((ord) => (
                        <button
                          key={ord}
                          type="button"
                          onClick={() => setBondOrder(ord)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-tabular whitespace-nowrap ${
                            bondOrder === ord
                              ? 'bg-[#38BDF8] text-[#070B14] font-bold'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          {ord === 1 ? 'Single' : ord === 2 ? 'Double' : 'Triple'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 bg-[#131B2E] border border-[#283757] rounded-lg p-0.5">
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
                          className={`px-2.5 py-0.5 rounded text-[11px] whitespace-nowrap ${
                            bondStereo === st
                              ? 'bg-[#19243B] text-[#F1F5F9] font-semibold'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Draggable / Tappable Pieces Grid */}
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
                      className="px-3 py-1.5 rounded-lg bg-[#131B2E] hover:bg-[#19243B] border border-[#283757] hover:border-[#38BDF8] text-left transition-colors flex items-center gap-2 cursor-grab active:cursor-grabbing"
                    >
                      <span className="font-mono-tabular text-xs font-semibold text-[#38BDF8]">
                        {piece.label}
                      </span>
                      <span className="text-[11px] text-[#94A3B8]">{piece.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Stereochemistry Analyzer & AI Tutor Drawer */}
        {inspectorOpen && (
          <aside className="w-full lg:w-[360px] xl:w-[390px] shrink-0 bg-[#0D1322] border-t lg:border-t-0 lg:border-l border-[#283757] overflow-y-auto p-4 space-y-5">
            {/* Instant Local Stereochemistry Summary */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
                  <Atom className="w-4 h-4 text-[#38BDF8]" />
                  <span>Stereochemistry Analyzer</span>
                </h2>
                <button
                  type="button"
                  onClick={handleDeepAiAnalysis}
                  disabled={aiLoading}
                  className="px-2.5 py-1.5 rounded-lg bg-[#19243B] hover:bg-[#19243B]/80 border border-[#38BDF8]/70 text-xs font-medium text-[#38BDF8] flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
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
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                  <p className="text-[11px] text-[#64748B]">Optical Activity</p>
                  <p className={`text-xs font-semibold mt-0.5 ${opticalColorClass}`}>
                    {aiAnalysis?.opticalActivity || localStereo.opticalActivity}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                  <p className="text-[11px] text-[#64748B]">Stereoisomers</p>
                  <p className="font-mono-tabular text-sm font-semibold text-[#F1F5F9] mt-0.5">
                    {aiAnalysis?.totalStereoisomers ?? localStereo.totalStereoisomersEstimate}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                  <p className="text-[11px] text-[#64748B]">Geometric (E/Z)</p>
                  <p className="font-mono-tabular text-xs font-semibold text-[#38BDF8] mt-0.5">
                    {aiAnalysis?.geometricInfo?.hasGeometricIsomerism
                      ? aiAnalysis.geometricInfo.configuration
                      : localStereo.geometricConfig !== 'None'
                        ? `(${localStereo.geometricConfig}) Alkene`
                        : 'None'}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757]">
                  <p className="text-[11px] text-[#64748B]">Chiral Centers</p>
                  <p className="font-mono-tabular text-sm font-semibold text-[#FBBF24] mt-0.5">
                    {aiAnalysis
                      ? aiAnalysis.chiralCenters.length
                      : localStereo.chiralCenters.length}
                  </p>
                </div>
              </div>

              {/* Valence Warnings */}
              {localStereo.valenceWarnings.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#FB7185]/10 border border-[#FB7185]/40 text-xs text-[#FB7185] space-y-1">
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
                <h3 className="text-xs font-semibold text-[#94A3B8]">
                  CIP Priority Assignments
                </h3>
                {aiAnalysis && aiAnalysis.chiralCenters.length > 0 ? (
                  <div className="space-y-2">
                    {aiAnalysis.chiralCenters.map((cc, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-[#131B2E] border border-[#283757] space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-tabular text-[#F1F5F9]">
                            Atom C#{cc.atomIndex}
                          </span>
                          <span
                            className={`font-mono-tabular font-bold ${
                              cc.configuration === 'R'
                                ? 'text-[#34D399]'
                                : 'text-[#FBBF24]'
                            }`}
                          >
                            ({cc.configuration})
                          </span>
                        </div>
                        <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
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
                        className="w-full text-left p-2.5 rounded-lg bg-[#131B2E] hover:bg-[#19243B] border border-[#283757] space-y-1 transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-tabular text-[#F1F5F9]">
                            Stereocenter C#{cc.atomId}
                          </span>
                          <span
                            className={`font-mono-tabular font-bold ${
                              cc.configuration === 'R'
                                ? 'text-[#34D399]'
                                : 'text-[#FBBF24]'
                            }`}
                          >
                            ({cc.configuration})
                          </span>
                        </div>
                        <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
                          {cc.priorities.map((p) => `${p.rank}: ${p.label}`).join('  ›  ')}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    No sp³ tetrahedral chiral centers detected in the current structure.
                  </p>
                )}
              </div>

              {/* AI Error */}
              {aiError && (
                <div className="p-2.5 rounded-lg bg-[#FB7185]/10 border border-[#FB7185]/40 text-xs text-[#FB7185]">
                  {aiError}
                </div>
              )}

              {/* Deep AI Results: Symmetry, Geometric Plane & JEE Insight */}
              {aiAnalysis && (
                <div className="space-y-3 pt-2 border-t border-[#283757]">
                  <div>
                    <h3 className="text-xs font-semibold text-[#2DD4BF] flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Symmetry Elements</span>
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      {aiAnalysis.symmetryElements.join(' · ')}
                    </p>
                  </div>

                  {aiAnalysis.geometricInfo.planeExplanation && (
                    <div>
                      <h3 className="text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>Geometric / Plane Analysis</span>
                      </h3>
                      <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                        {aiAnalysis.geometricInfo.planeExplanation}
                      </p>
                    </div>
                  )}

                  <div className="p-3 rounded-lg bg-[#131B2E] border border-[#38BDF8]/40">
                    <h3 className="text-xs font-semibold text-[#38BDF8]">
                      JEE Advanced Insight
                    </h3>
                    <p className="text-xs text-[#F1F5F9] mt-1 leading-relaxed">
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
                    className="w-full py-1.5 rounded-lg bg-[#19243B] hover:bg-[#38BDF8]/20 border border-[#38BDF8]/50 text-xs font-medium text-[#38BDF8] flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Apply AI IUPAC & Common Name</span>
                  </button>
                </div>
              )}

              {/* Curated Preset Description */}
              {!aiAnalysis && displayMolecule.description && (
                <div className="p-3 rounded-lg bg-[#131B2E] border border-[#283757]">
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    {displayMolecule.description}
                  </p>
                </div>
              )}
            </section>

            {/* Quick JEE Study Tutor Q&A */}
            <section className="pt-4 border-t border-[#283757] space-y-2.5">
              <h2 className="font-display text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#A78BFA]" />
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
                  placeholder="e.g., Why is this compound optically active?"
                  className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#131B2E] border border-[#283757] text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="submit"
                  disabled={tutorLoading || !tutorQuestion.trim()}
                  aria-label="Send question to JEE tutor"
                  className="h-9 w-9 shrink-0 rounded-lg bg-[#A78BFA] hover:bg-[#7C3AED] text-[#070B14] flex items-center justify-center disabled:opacity-45 transition-colors"
                >
                  {tutorLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>
              {tutorAnswer && (
                <div className="p-3 rounded-lg bg-[#131B2E] border border-[#A78BFA]/40 text-xs text-[#F1F5F9] leading-relaxed whitespace-pre-wrap">
                  {tutorAnswer}
                </div>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
};
