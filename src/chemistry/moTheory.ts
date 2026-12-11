/**
 * Pure Molecular Orbital (MO) Theory & LCAO Phase Model
 * Covers Alkene (Ethene C2H4, sp2), Alkyne (Ethyne C2H2, sp),
 * and Conjugated Diene (1,3-Butadiene C4H6, 4pi Huckel MO).
 */

export type MoSystemId = 'ethene' | 'ethyne' | 'butadiene';

export type MoBondKind = 'sigma' | 'sigma*' | 'pi' | 'pi*';

export type MoOrbitalAxis = 'x' | 'y' | 'z';

export interface MoAtomNode {
  id: string;
  element: 'C' | 'H';
  /** Equilibrium coordinates in scene units (C-C backbone centered around origin along X) */
  position: [number, number, number];
  /** Carbon index (0..N-1) for active MO lobe placement, undefined for H */
  carbonIndex?: number;
  /** Group side (-1 for left half, +1 for right half, or carbon spacing index) for AO separation animation */
  separationDir: number;
}

export interface MoBondEdge {
  from: string;
  to: string;
  order: 1 | 2 | 3;
}

export interface MoAoReference {
  id: string;
  label: string;
  sublabel: string;
  diagramY: number; // 0 (top/high energy) to 100 (bottom/low energy)
  electronsPerSide: number;
  correlatesToIds: string[];
}

export interface MoEnergyLevel {
  id: string;
  symbol: string;
  shortLabel: string;
  title: string;
  bondKind: MoBondKind;
  isAntibonding: boolean;
  isHomo?: boolean;
  isLumo?: boolean;
  electrons: number;
  /** Relative energy in eV or Huckel beta units (negative = stabilized bonding) */
  energyValue: number;
  energyLabel: string;
  /** Vertical position on SVG MO diagram (10 = highest energy, 90 = lowest energy) */
  diagramY: number;
  /** Horizontal slot for degenerate orbitals (e.g. Ethyne pi_y & pi_z) */
  degenerateSlot?: 'center' | 'left' | 'right';
  /** Orientation axis of lobes ('x' for head-on sigma, 'y' for vertical pi, 'z' for horizontal pi) */
  axis: MoOrbitalAxis;
  /** Wavefunction phase sign (+1 or -1) on each active carbon center */
  phasePattern: Array<1 | -1>;
  /** Relative LCAO amplitude coefficient per carbon center (1.0 for 2-center, Huckel weights for 4-center) */
  amplitudeWeights: number[];
  /** Number of interatomic nodal planes perpendicular to the C-C bond axis */
  interatomicNodes: number;
  /** Normalized X positions (in equilibrium scene units) where interatomic nodal planes occur */
  nodalPlaneX: number[];
  /** Whether the molecular plane itself is a nodal plane (true for all pi / pi* orbitals) */
  hasMolecularNodalPlane: boolean;
  /** Overlap description */
  overlapType: string;
  /** Concise physical / JEE Advanced mechanistic explanation */
  explanation: string;
  /** Symmetry notation (e.g., sigma_g, pi_u, pi_g*, sigma_u*) */
  symmetryLabel: string;
}

export interface MoMoleculeSystem {
  id: MoSystemId;
  name: string;
  formula: string;
  category: string;
  hybridization: string;
  sCharacterPct: number;
  geometry: string;
  bondAngle: string;
  ccBondLengthAngstrom: number;
  ccBondEnergyKjMol: number;
  rotationBarrierNote: string;
  homoLumoGapEv: number;
  uvLambdaMaxNm: number;
  aoDiagramTitle: string;
  summary: string;
  jeeTip: string;
  defaultLevelId: string;
  atoms: MoAtomNode[];
  bonds: MoBondEdge[];
  aoReferences: MoAoReference[];
  levels: MoEnergyLevel[];
  /** Whether this system has degenerate orthogonal pi_y / pi_z orbitals */
  supportsDualPiOverlay: boolean;
}

export interface MoOverlapState {
  /** 0 = separated atomic orbitals, 1 = equilibrium bonded molecular orbital */
  progress: number;
  /** Scale factor applied to separation offsets (1.85 at progress 0 -> 1.0 at progress 1) */
  separationFactor: number;
  /** Opacity (0..1) of constructive electron-density merge bridge (0 for antibonding) */
  constructiveBridgeOpacity: number;
  /** Opacity (0..1) of interatomic nodal plane glow (0 for bonding orbitals with no interatomic node) */
  interatomicNodeOpacity: number;
  /** Outward lobe repulsion angle in radians (non-zero for antibonding lobes at high overlap) */
  antibondingRepulsionRad: number;
  /** Stage label for HUD */
  stageLabel: string;
}

export const MO_SYSTEMS: Record<MoSystemId, MoMoleculeSystem> = {
  ethene: {
    id: 'ethene',
    name: 'Ethene (Alkene)',
    formula: 'C₂H₄',
    category: 'Alkene · C=C Double Bond',
    hybridization: 'sp²',
    sCharacterPct: 33.3,
    geometry: 'Trigonal Planar',
    bondAngle: '120°',
    ccBondLengthAngstrom: 1.34,
    ccBondEnergyKjMol: 611,
    rotationBarrierNote: 'Locked (~264 kJ/mol) — twisting breaks side-on 2p_z π overlap, causing Cis/Trans (E/Z) isomerism.',
    homoLumoGapEv: 7.6,
    uvLambdaMaxNm: 163,
    aoDiagramTitle: 'Carbon sp² & 2p_z AOs',
    summary:
      'Head-on sp²–sp² overlap builds the strong σ-framework in the molecular plane, while parallel unhybridized 2p_z orbitals overlap side-on above and below the plane to form π (HOMO) and π* (LUMO).',
    jeeTip:
      'In electrophilic addition (e.g. Br₂, HBr), the alkene acts as a nucleophile using its high-energy π (HOMO) electron cloud above and below the planar C=C framework.',
    defaultLevelId: 'pi',
    supportsDualPiOverlay: false,
    atoms: [
      { id: 'C1', element: 'C', position: [-0.82, 0, 0], carbonIndex: 0, separationDir: -1 },
      { id: 'C2', element: 'C', position: [0.82, 0, 0], carbonIndex: 1, separationDir: 1 },
      { id: 'H1', element: 'H', position: [-1.42, 0, 0.94], separationDir: -1 },
      { id: 'H2', element: 'H', position: [-1.42, 0, -0.94], separationDir: -1 },
      { id: 'H3', element: 'H', position: [1.42, 0, 0.94], separationDir: 1 },
      { id: 'H4', element: 'H', position: [1.42, 0, -0.94], separationDir: 1 },
    ],
    bonds: [
      { from: 'C1', to: 'C2', order: 2 },
      { from: 'C1', to: 'H1', order: 1 },
      { from: 'C1', to: 'H2', order: 1 },
      { from: 'C2', to: 'H3', order: 1 },
      { from: 'C2', to: 'H4', order: 1 },
    ],
    aoReferences: [
      {
        id: 'ao_2pz',
        label: '2p_z',
        sublabel: 'Unhybridized',
        diagramY: 48,
        electronsPerSide: 1,
        correlatesToIds: ['pi', 'pi_star'],
      },
      {
        id: 'ao_sp2',
        label: 'sp²',
        sublabel: '33% s-char',
        diagramY: 58,
        electronsPerSide: 1,
        correlatesToIds: ['sigma', 'sigma_star'],
      },
    ],
    levels: [
      {
        id: 'sigma',
        symbol: 'σ',
        shortLabel: 'σ (sp²–sp²)',
        title: 'C–C Sigma Bonding MO',
        bondKind: 'sigma',
        isAntibonding: false,
        electrons: 2,
        energyValue: -2.4,
        energyLabel: 'Lowest E · Strongest',
        diagramY: 85,
        degenerateSlot: 'center',
        axis: 'x',
        phasePattern: [1, 1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 0,
        nodalPlaneX: [],
        hasMolecularNodalPlane: false,
        overlapType: 'Head-on (axial) constructive sp² + sp² overlap',
        symmetryLabel: 'σ_g (cylindrical)',
        explanation:
          'In-phase (+/+) head-on overlap concentrates electron density directly along the internuclear C–C axis, giving maximum orbital overlap (~347 kJ/mol) and cylindrical symmetry.',
      },
      {
        id: 'pi',
        symbol: 'π',
        shortLabel: 'π (2p_z–2p_z)',
        title: 'C=C Pi Bonding MO (HOMO)',
        bondKind: 'pi',
        isAntibonding: false,
        isHomo: true,
        electrons: 2,
        energyValue: -1.0,
        energyLabel: 'HOMO · Reactive',
        diagramY: 62,
        degenerateSlot: 'center',
        axis: 'y',
        phasePattern: [1, 1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 0,
        nodalPlaneX: [],
        hasMolecularNodalPlane: true,
        overlapType: 'Side-on (lateral) constructive 2p_z + 2p_z overlap',
        symmetryLabel: 'π_u (1 nodal plane)',
        explanation:
          'Parallel 2p_z lobes with matching phase (+ above, − below) fuse laterally into continuous upper and lower electron clouds. The molecular XZ plane is a nodal plane with zero π density.',
      },
      {
        id: 'pi_star',
        symbol: 'π*',
        shortLabel: 'π* (2p_z–2p_z)',
        title: 'C=C Pi Antibonding MO (LUMO)',
        bondKind: 'pi*',
        isAntibonding: true,
        isLumo: true,
        electrons: 0,
        energyValue: 1.15,
        energyLabel: 'LUMO · π→π* UV',
        diagramY: 36,
        degenerateSlot: 'center',
        axis: 'y',
        phasePattern: [1, -1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 1,
        nodalPlaneX: [0],
        hasMolecularNodalPlane: true,
        overlapType: 'Side-on destructive 2p_z − 2p_z cancellation',
        symmetryLabel: 'π_g* (2 nodal planes)',
        explanation:
          'Opposite phases across C1 and C2 cancel midway between the nuclei, creating a vertical interatomic nodal plane. Populating π* (e.g., via UV light at 163 nm) cancels the π bond and allows C–C rotation.',
      },
      {
        id: 'sigma_star',
        symbol: 'σ*',
        shortLabel: 'σ* (sp²–sp²)',
        title: 'C–C Sigma Antibonding MO',
        bondKind: 'sigma*',
        isAntibonding: true,
        electrons: 0,
        energyValue: 2.75,
        energyLabel: 'Highest E · Empty',
        diagramY: 13,
        degenerateSlot: 'center',
        axis: 'x',
        phasePattern: [1, -1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 1,
        nodalPlaneX: [0],
        hasMolecularNodalPlane: false,
        overlapType: 'Head-on destructive sp² − sp² cancellation',
        symmetryLabel: 'σ_u* (1 interatomic node)',
        explanation:
          'Out-of-phase head-on overlap generates a sharp interatomic nodal plane bisecting the C–C axis, pushing electron density behind the nuclei and strongly destabilizing the bond.',
      },
    ],
  },

  ethyne: {
    id: 'ethyne',
    name: 'Ethyne (Alkyne)',
    formula: 'C₂H₂',
    category: 'Alkyne · C≡C Triple Bond',
    hybridization: 'sp',
    sCharacterPct: 50.0,
    geometry: 'Linear',
    bondAngle: '180°',
    ccBondLengthAngstrom: 1.2,
    ccBondEnergyKjMol: 839,
    rotationBarrierNote: 'Linear cylindrical symmetry (180°) — two orthogonal π_y & π_z clouds wrap the C≡C axis uniformly.',
    homoLumoGapEv: 8.1,
    uvLambdaMaxNm: 152,
    aoDiagramTitle: 'Carbon sp & 2p_y, 2p_z AOs',
    summary:
      'Each sp-hybridized carbon retains TWO mutually perpendicular 2p orbitals (2p_y and 2p_z). Head-on sp–sp overlap forms 1 σ bond, while orthogonal lateral overlaps produce two degenerate bonding MOs (π_y and π_z) giving Bond Order 3.0.',
    jeeTip:
      '50% s-character pulls bonding electrons tighter to sp carbons, shortening C≡C to 1.20 Å and making terminal alkyne C–H acidic (pKa ≈ 25, reacts with NaNH₂ or ammoniacal AgNO₃).',
    defaultLevelId: 'pi_y',
    supportsDualPiOverlay: true,
    atoms: [
      { id: 'C1', element: 'C', position: [-0.72, 0, 0], carbonIndex: 0, separationDir: -1 },
      { id: 'C2', element: 'C', position: [0.72, 0, 0], carbonIndex: 1, separationDir: 1 },
      { id: 'H1', element: 'H', position: [-1.82, 0, 0], separationDir: -1 },
      { id: 'H2', element: 'H', position: [1.82, 0, 0], separationDir: 1 },
    ],
    bonds: [
      { from: 'C1', to: 'C2', order: 3 },
      { from: 'C1', to: 'H1', order: 1 },
      { from: 'C2', to: 'H2', order: 1 },
    ],
    aoReferences: [
      {
        id: 'ao_2pyz',
        label: '2p_y, 2p_z',
        sublabel: '2× Unhybridized',
        diagramY: 48,
        electronsPerSide: 2,
        correlatesToIds: ['pi_y', 'pi_z', 'pi_y_star', 'pi_z_star'],
      },
      {
        id: 'ao_sp',
        label: 'sp',
        sublabel: '50% s-char',
        diagramY: 59,
        electronsPerSide: 1,
        correlatesToIds: ['sigma', 'sigma_star'],
      },
    ],
    levels: [
      {
        id: 'sigma',
        symbol: 'σ',
        shortLabel: 'σ (sp–sp)',
        title: 'C–C Sigma Bonding MO (sp–sp)',
        bondKind: 'sigma',
        isAntibonding: false,
        electrons: 2,
        energyValue: -2.85,
        energyLabel: 'Lowest E · 50% s',
        diagramY: 86,
        degenerateSlot: 'center',
        axis: 'x',
        phasePattern: [1, 1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 0,
        nodalPlaneX: [],
        hasMolecularNodalPlane: false,
        overlapType: 'Head-on constructive sp + sp overlap',
        symmetryLabel: 'σ_g (compact axial)',
        explanation:
          'High 50% s-character yields shorter, tighter sp lobes with deeper head-on overlap than sp² or sp³, pulling the two carbons to just 1.20 Å apart.',
      },
      {
        id: 'pi_y',
        symbol: 'π_y',
        shortLabel: 'π_y (2p_y)',
        title: 'Vertical Pi Bonding MO (HOMO-1)',
        bondKind: 'pi',
        isAntibonding: false,
        isHomo: true,
        electrons: 2,
        energyValue: -1.15,
        energyLabel: 'HOMO · Degenerate',
        diagramY: 62,
        degenerateSlot: 'left',
        axis: 'y',
        phasePattern: [1, 1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 0,
        nodalPlaneX: [],
        hasMolecularNodalPlane: true,
        overlapType: 'Side-on constructive 2p_y + 2p_y overlap (vertical plane)',
        symmetryLabel: 'π_u (degenerate pair)',
        explanation:
          'Vertical 2p_y orbitals overlap side-on above and below the linear H–C≡C–H axis. Equal in energy (degenerate) to the perpendicular π_z orbital.',
      },
      {
        id: 'pi_z',
        symbol: 'π_z',
        shortLabel: 'π_z (2p_z)',
        title: 'Horizontal Pi Bonding MO (HOMO-2)',
        bondKind: 'pi',
        isAntibonding: false,
        isHomo: true,
        electrons: 2,
        energyValue: -1.15,
        energyLabel: 'HOMO · 90° to π_y',
        diagramY: 62,
        degenerateSlot: 'right',
        axis: 'z',
        phasePattern: [1, 1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 0,
        nodalPlaneX: [],
        hasMolecularNodalPlane: true,
        overlapType: 'Side-on constructive 2p_z + 2p_z overlap (horizontal plane)',
        symmetryLabel: 'π_u (90° orthogonal)',
        explanation:
          'Horizontal 2p_z orbitals sit strictly 90° to π_y (zero cross-overlap). Together, π_y + π_z form a cylindrical sheath of 4 π-electrons surrounding the σ core.',
      },
      {
        id: 'pi_y_star',
        symbol: 'π*_y',
        shortLabel: 'π*_y (2p_y)',
        title: 'Vertical Pi Antibonding MO (LUMO-1)',
        bondKind: 'pi*',
        isAntibonding: true,
        isLumo: true,
        electrons: 0,
        energyValue: 1.25,
        energyLabel: 'LUMO · Degenerate',
        diagramY: 36,
        degenerateSlot: 'left',
        axis: 'y',
        phasePattern: [1, -1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 1,
        nodalPlaneX: [0],
        hasMolecularNodalPlane: true,
        overlapType: 'Side-on destructive 2p_y − 2p_y cancellation',
        symmetryLabel: 'π_g* (2 nodal planes)',
        explanation:
          'Out-of-phase vertical 2p_y combination introduces an interatomic nodal plane bisecting the C≡C bond. Nucleophiles/reducing metals (e.g. Na/NH₃ Birch reduction) donate into π*.',
      },
      {
        id: 'pi_z_star',
        symbol: 'π*_z',
        shortLabel: 'π*_z (2p_z)',
        title: 'Horizontal Pi Antibonding MO (LUMO-2)',
        bondKind: 'pi*',
        isAntibonding: true,
        isLumo: true,
        electrons: 0,
        energyValue: 1.25,
        energyLabel: 'LUMO · 90° to π*_y',
        diagramY: 36,
        degenerateSlot: 'right',
        axis: 'z',
        phasePattern: [1, -1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 1,
        nodalPlaneX: [0],
        hasMolecularNodalPlane: true,
        overlapType: 'Side-on destructive 2p_z − 2p_z cancellation',
        symmetryLabel: 'π_g* (orthogonal)',
        explanation:
          'Horizontal antibonding twin of π*_y with identical energy and a central interatomic nodal plane cutting through the C≡C bond midpoint.',
      },
      {
        id: 'sigma_star',
        symbol: 'σ*',
        shortLabel: 'σ* (sp–sp)',
        title: 'C–C Sigma Antibonding MO (sp–sp)',
        bondKind: 'sigma*',
        isAntibonding: true,
        electrons: 0,
        energyValue: 3.1,
        energyLabel: 'Highest E · Empty',
        diagramY: 12,
        degenerateSlot: 'center',
        axis: 'x',
        phasePattern: [1, -1],
        amplitudeWeights: [1, 1],
        interatomicNodes: 1,
        nodalPlaneX: [0],
        hasMolecularNodalPlane: false,
        overlapType: 'Head-on destructive sp − sp cancellation',
        symmetryLabel: 'σ_u* (1 interatomic node)',
        explanation:
          'Destructive axial overlap between sp hybrids creates the highest-energy antibonding orbital in ethyne, with a sharp nodal plane between C1 and C2.',
      },
    ],
  },

  butadiene: {
    id: 'butadiene',
    name: '1,3-Butadiene (Conjugated 4π)',
    formula: 'C₄H₆',
    category: 'Conjugated Diene · Hückel 4π MO',
    hybridization: 'sp² (conjugated)',
    sCharacterPct: 33.3,
    geometry: 'Planar s-trans',
    bondAngle: '120°',
    ccBondLengthAngstrom: 1.34,
    ccBondEnergyKjMol: 611,
    rotationBarrierNote: 'Partial C2–C3 double-bond character (1.46 Å) due to delocalized ψ₁ bonding overlap across all 4 carbons.',
    homoLumoGapEv: 5.7,
    uvLambdaMaxNm: 217,
    aoDiagramTitle: 'Four Conjugated 2p_z AOs',
    summary:
      'Four parallel 2p_z orbitals on C1–C4 combine linearly into 4 delocalized π MOs (ψ₁, ψ₂, ψ₃*, ψ₄*). Each step up in energy adds exactly one interatomic nodal plane, shrinking the HOMO–LUMO gap vs isolated ethene!',
    jeeTip:
      'Conjugation lowers the HOMO–LUMO gap from 7.6 eV (ethene, 163 nm) to 5.7 eV (1,3-butadiene, 217 nm) — causing a bathochromic (red) shift in UV-Vis spectroscopy and governing Diels–Alder symmetry.',
    defaultLevelId: 'psi2',
    supportsDualPiOverlay: false,
    atoms: [
      { id: 'C1', element: 'C', position: [-2.1, 0, -0.35], carbonIndex: 0, separationDir: -1.5 },
      { id: 'C2', element: 'C', position: [-0.7, 0, 0.35], carbonIndex: 1, separationDir: -0.5 },
      { id: 'C3', element: 'C', position: [0.7, 0, -0.35], carbonIndex: 2, separationDir: 0.5 },
      { id: 'C4', element: 'C', position: [2.1, 0, 0.35], carbonIndex: 3, separationDir: 1.5 },
      { id: 'H1', element: 'H', position: [-2.85, 0, 0.15], separationDir: -1.5 },
      { id: 'H2', element: 'H', position: [-2.22, 0, -1.25], separationDir: -1.5 },
      { id: 'H3', element: 'H', position: [-0.68, 0, 1.28], separationDir: -0.5 },
      { id: 'H4', element: 'H', position: [0.68, 0, -1.28], separationDir: 0.5 },
      { id: 'H5', element: 'H', position: [2.22, 0, 1.25], separationDir: 1.5 },
      { id: 'H6', element: 'H', position: [2.85, 0, -0.15], separationDir: 1.5 },
    ],
    bonds: [
      { from: 'C1', to: 'C2', order: 2 },
      { from: 'C2', to: 'C3', order: 1 },
      { from: 'C3', to: 'C4', order: 2 },
      { from: 'C1', to: 'H1', order: 1 },
      { from: 'C1', to: 'H2', order: 1 },
      { from: 'C2', to: 'H3', order: 1 },
      { from: 'C3', to: 'H4', order: 1 },
      { from: 'C4', to: 'H5', order: 1 },
      { from: 'C4', to: 'H6', order: 1 },
    ],
    aoReferences: [
      {
        id: 'ao_4pz',
        label: '4 × 2p_z',
        sublabel: 'C1–C4 π basis',
        diagramY: 50,
        electronsPerSide: 2,
        correlatesToIds: ['psi1', 'psi2', 'psi3', 'psi4'],
      },
    ],
    levels: [
      {
        id: 'psi1',
        symbol: 'ψ₁',
        shortLabel: 'ψ₁ (+ + + +)',
        title: 'All-Bonding Delocalized π₁ MO',
        bondKind: 'pi',
        isAntibonding: false,
        electrons: 2,
        energyValue: -1.618,
        energyLabel: 'α + 1.62β · 0 Nodes',
        diagramY: 84,
        degenerateSlot: 'center',
        axis: 'y',
        phasePattern: [1, 1, 1, 1],
        amplitudeWeights: [0.76, 1.15, 1.15, 0.76],
        interatomicNodes: 0,
        nodalPlaneX: [],
        hasMolecularNodalPlane: true,
        overlapType: 'Continuous 4-center in-phase π delocalization',
        symmetryLabel: '0 interatomic nodes',
        explanation:
          'All four 2p_z orbitals share identical phase across C1–C4, creating a continuous π channel with maximum amplitude on C2–C3 — explaining the shortened C2–C3 bond.',
      },
      {
        id: 'psi2',
        symbol: 'ψ₂',
        shortLabel: 'ψ₂ (+ + − −)',
        title: 'Conjugated π₂ MO (HOMO)',
        bondKind: 'pi',
        isAntibonding: false,
        isHomo: true,
        electrons: 2,
        energyValue: -0.618,
        energyLabel: 'HOMO · α + 0.62β',
        diagramY: 61,
        degenerateSlot: 'center',
        axis: 'y',
        phasePattern: [1, 1, -1, -1],
        amplitudeWeights: [1.15, 0.76, 0.76, 1.15],
        interatomicNodes: 1,
        nodalPlaneX: [0],
        hasMolecularNodalPlane: true,
        overlapType: 'Bonding on C1=C2 & C3=C4; 1 node at C2–C3',
        symmetryLabel: '1 interatomic node (HOMO)',
        explanation:
          'One central nodal plane bisects C2–C3 while C1–C2 and C3–C4 remain bonding. Larger terminal lobe coefficients (C1, C4) control thermal [4+2] Diels–Alder cycloaddition!',
      },
      {
        id: 'psi3',
        symbol: 'ψ₃*',
        shortLabel: 'ψ₃* (+ − − +)',
        title: 'Conjugated π₃* Antibonding MO (LUMO)',
        bondKind: 'pi*',
        isAntibonding: true,
        isLumo: true,
        electrons: 0,
        energyValue: 0.618,
        energyLabel: 'LUMO · α − 0.62β',
        diagramY: 37,
        degenerateSlot: 'center',
        axis: 'y',
        phasePattern: [1, -1, -1, 1],
        amplitudeWeights: [1.15, 0.76, 0.76, 1.15],
        interatomicNodes: 2,
        nodalPlaneX: [-1.4, 1.4],
        hasMolecularNodalPlane: true,
        overlapType: '2 nodes (C1–C2 & C3–C4); bonding on C2–C3',
        symmetryLabel: '2 interatomic nodes (LUMO)',
        explanation:
          'Two nodal planes break C1=C2 and C3=C4 while forming in-phase overlap on C2–C3. Exciting an electron from ψ₂ → ψ₃* causes photochemical ring closure.',
      },
      {
        id: 'psi4',
        symbol: 'ψ₄*',
        shortLabel: 'ψ₄* (+ − + −)',
        title: 'All-Antibonding π₄* MO',
        bondKind: 'pi*',
        isAntibonding: true,
        electrons: 0,
        energyValue: 1.618,
        energyLabel: 'α − 1.62β · 3 Nodes',
        diagramY: 14,
        degenerateSlot: 'center',
        axis: 'y',
        phasePattern: [1, -1, 1, -1],
        amplitudeWeights: [0.76, 1.15, 1.15, 0.76],
        interatomicNodes: 3,
        nodalPlaneX: [-1.4, 0, 1.4],
        hasMolecularNodalPlane: true,
        overlapType: 'Alternating phase across every C–C bond',
        symmetryLabel: '3 interatomic nodes',
        explanation:
          'Every adjacent pair of 2p_z lobes is out-of-phase, producing 3 interatomic nodal planes and maximum antibonding destabilization.',
      },
    ],
  },
};

export const MO_SYSTEM_LIST: MoMoleculeSystem[] = [
  MO_SYSTEMS.ethene,
  MO_SYSTEMS.ethyne,
  MO_SYSTEMS.butadiene,
];

/**
 * Calculates formal Molecular Orbital Bond Order = (N_bonding - N_antibonding) / 2
 */
export function computeMoBondOrder(levels: MoEnergyLevel[]): number {
  let bonding = 0;
  let antibonding = 0;
  for (const level of levels) {
    if (level.isAntibonding) {
      antibonding += level.electrons;
    } else {
      bonding += level.electrons;
    }
  }
  return Number(((bonding - antibonding) / 2).toFixed(2));
}

/**
 * Counts filled bonding vs antibonding electrons across an MO manifold.
 */
export function computeElectronPartition(levels: MoEnergyLevel[]): {
  bondingElectrons: number;
  antibondingElectrons: number;
  totalElectrons: number;
  bondOrder: number;
} {
  let bondingElectrons = 0;
  let antibondingElectrons = 0;
  for (const level of levels) {
    if (level.isAntibonding) antibondingElectrons += level.electrons;
    else bondingElectrons += level.electrons;
  }
  return {
    bondingElectrons,
    antibondingElectrons,
    totalElectrons: bondingElectrons + antibondingElectrons,
    bondOrder: Number(((bondingElectrons - antibondingElectrons) / 2).toFixed(2)),
  };
}

/**
 * Returns HOMO and LUMO levels for a given MO molecule system.
 */
export function getHomoAndLumo(system: MoMoleculeSystem): {
  homo: MoEnergyLevel | undefined;
  lumo: MoEnergyLevel | undefined;
} {
  const homo = system.levels.find((l) => l.isHomo);
  const lumo = system.levels.find((l) => l.isLumo);
  return { homo, lumo };
}

/**
 * Computes deterministic 3D orbital overlap interpolation parameters
 * as atoms approach from separated Atomic Orbitals (progress = 0)
 * to Equilibrium Molecular Orbital (progress = 1).
 */
export function computeOverlapState(
  rawProgress: number,
  isAntibonding: boolean,
  hasInteratomicNodes: boolean,
): MoOverlapState {
  const progress = Math.max(0, Math.min(1, rawProgress));
  // Smooth cubic ease-in-out for physical orbital approach
  const smooth = progress * progress * (3 - 2 * progress);

  // At progress=0, atoms sit 1.85x further apart; at progress=1, exact equilibrium (1.0x)
  const separationFactor = Number((1.85 - 0.85 * smooth).toFixed(4));

  // Constructive overlap bridge emerges smoothly above 35% approach for bonding MOs
  const constructiveBridgeOpacity = isAntibonding
    ? 0
    : Number(Math.max(0, Math.min(1, (smooth - 0.25) / 0.75)).toFixed(4));

  // Interatomic nodal plane glows stronger as antibonding lobes press closer together
  const interatomicNodeOpacity = hasInteratomicNodes
    ? Number((0.25 + 0.75 * smooth).toFixed(4))
    : 0;

  // In antibonding states, electron lobes subtly bend away from the interatomic nodal plane
  const antibondingRepulsionRad = isAntibonding
    ? Number((0.22 * smooth).toFixed(4))
    : 0;

  let stageLabel = 'Equilibrium Molecular Orbital';
  if (progress < 0.25) {
    stageLabel = 'Separated Atomic / Hybrid Orbitals';
  } else if (progress < 0.8) {
    stageLabel = isAntibonding
      ? 'Out-of-Phase Destructive Interference'
      : 'In-Phase Constructive Overlap';
  }

  return {
    progress,
    separationFactor,
    constructiveBridgeOpacity,
    interatomicNodeOpacity,
    antibondingRepulsionRad,
    stageLabel,
  };
}

/**
 * Computes effective wavefunction phase (+1 or -1) for each carbon center,
 * accounting for global wavefunction phase inversion (+/-).
 */
export function getEffectivePhasePattern(
  level: MoEnergyLevel,
  invertGlobalPhase: boolean,
): Array<1 | -1> {
  if (!invertGlobalPhase) return [...level.phasePattern];
  return level.phasePattern.map((p) => (p === 1 ? -1 : 1));
}
