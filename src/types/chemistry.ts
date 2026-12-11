export type Hybridization = 'SP3' | 'SP2' | 'SP' | 'NONE';
export type BondStereo = 'NONE' | 'WEDGE' | 'DASH';
export type ViewPlanePreset = 'FREE' | 'XY' | 'XZ' | 'YZ';
export type AppModule = 'home' | 'lab' | 'isomers' | 'syllabus' | 'inorganic' | 'scan' | 'toolkit';
export type ThemeMode = 'dark' | 'light';

export interface Atom3D {
  id: number;
  element: string;
  x: number;
  y: number;
  z: number;
  hybridization: Hybridization;
  chiralLabel?: 'R' | 'S' | '*';
  cipPriority?: 1 | 2 | 3 | 4;
}

export interface Bond3D {
  fromId: number;
  toId: number;
  order: 1 | 2 | 3;
  stereo: BondStereo;
}

export interface SymmetryPlane3D {
  center: [number, number, number];
  normal: [number, number, number];
  label: string;
}

export interface PubChemRelatedIsomer {
  cid: number;
  iupacName: string;
  title: string;
  formula: string;
  isomericSmiles?: string;
}

export interface Molecule3D {
  id: string;
  iupacName: string;
  commonName: string;
  formula: string;
  molecularWeight: number;
  atoms: Atom3D[];
  bonds: Bond3D[];
  symmetryPlanes?: SymmetryPlane3D[];
  opticalActivityHint?: string;
  geometricHint?: string;
  source: 'BUILDER' | 'PUBCHEM' | 'SCAN' | 'ISOMER' | 'PRESET';
  description?: string;
  stereoSummary?: string;
  pubchemCid?: number;
  canonicalSmiles?: string;
  isomericSmiles?: string;
  xlogp?: number | null;
  tpsa?: number | null;
  hBondDonorCount?: number | null;
  hBondAcceptorCount?: number | null;
  relatedPubChemIsomers?: PubChemRelatedIsomer[];
  createdAt?: string;
  updatedAt?: string;
}

export interface StereoAnalysisResult {
  iupacName: string;
  commonName: string;
  opticalActivity: string;
  totalStereoisomers: number;
  chiralCenters: Array<{
    atomIndex: number;
    configuration: 'R' | 'S';
    priorities: string[];
  }>;
  geometricInfo: {
    hasGeometricIsomerism: boolean;
    configuration: string;
    planeExplanation: string;
  };
  symmetryElements: string[];
  jeeInsight: string;
}

export interface LocalStereoSummary {
  formula: string;
  molecularWeight: number;
  dbe: number;
  hybridizationCounts: {
    SP3: number;
    SP2: number;
    SP: number;
  };
  chiralCenters: Array<{
    atomId: number;
    configuration: 'R' | 'S';
    priorities: Array<{ atomId: number; rank: 1 | 2 | 3 | 4; label: string }>;
  }>;
  geometricConfig: 'E' | 'Z' | 'None';
  opticalActivity: 'Optically Active' | 'Optically Inactive (Meso)' | 'Achiral';
  totalStereoisomersEstimate: number;
  valenceWarnings: string[];
}

export type IsomerCategory =
  | 'Enantiomer'
  | 'Diastereomer'
  | 'E/Z Geometric'
  | 'Meso Compound'
  | 'Chain Isomer'
  | 'Position Isomer'
  | 'Functional Isomer'
  | 'Metamer'
  | 'Tautomer'
  | 'Conformer';

export interface IsomerItem {
  id: string;
  category: IsomerCategory;
  keyDifference: string;
  molecule: Molecule3D;
}

export interface IsomerFamily {
  id: string;
  title: string;
  formula: string;
  topic: string;
  classLevel: 'Class 11' | 'Class 12' | 'Class 11 & 12';
  summary: string;
  isomers: IsomerItem[];
}

export interface ScanReactionPathway {
  name: string;
  reagents: string;
  product: string;
  mechanismNote: string;
}

export interface SavedScanRecord {
  id: string;
  iupacName: string;
  commonName: string;
  formula: string;
  hybridizationSummary: string;
  stereochemistrySummary: string;
  propertiesSummary: string;
  possibleIsomers?: Array<{
    name: string;
    type: string;
    note: string;
  }>;
  reactionPathways: ScanReactionPathway[];
  atoms: Atom3D[];
  bonds: Bond3D[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizStats {
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  currentStreak: number;
  updatedAt: string;
}

export interface StereoLabBackupPayload {
  version: 1;
  exportedAt: string;
  molecules: Molecule3D[];
  scans: SavedScanRecord[];
  quizStats: QuizStats;
}

export interface BuilderPiece {
  id: string;
  label: string;
  formulaTag: string;
  name: string;
  category: 'functional' | 'chain' | 'ring' | 'atom';
  defaultOrder?: 1 | 2 | 3;
}

export interface PeriodicElement {
  number: number;
  symbol: string;
  name: string;
  mass: number;
  group: number;
  period: number;
  block: 's' | 'p' | 'd' | 'f';
  category: string;
  electronegativity: number | null;
  electronConfig: string;
  oxidationStates: string;
  jeeNote: string;
  row: number;
  col: number;
}

export interface CipChallenge {
  id: string;
  groupA: string;
  groupAFormula: string;
  groupB: string;
  groupBFormula: string;
  winner: 'A' | 'B';
  ruleApplied:
    | 'Atomic Number'
    | 'First Point of Difference'
    | 'Multiple Bond Phantom-Atom Expansion'
    | 'Isotope Mass Number';
  steps: string[];
  jeeTip: string;
}

export interface StereoQuizQuestion {
  id: string;
  prompt: string;
  difficulty: 'JEE Main' | 'JEE Adv';
  topic: 'R/S Configuration' | 'E/Z Geometry' | 'Meso & Symmetry' | 'Optical Activity';
  molecule: Molecule3D;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface NamedReaction {
  id: string;
  name: string;
  classLevel: 'Class 11' | 'Class 12';
  category:
    | 'Stereochemistry'
    | 'Alkenes'
    | 'Alkynes'
    | 'Carbonyls'
    | 'Aromatics'
    | 'Phenols'
    | 'Amines'
    | 'Elimination';
  substrate: string;
  reagents: string;
  product: string;
  stereoRule: string;
  mechanismNote: string;
  relatedPresetId: string;
}

export interface JeeSyllabusTopic {
  id: string;
  title: string;
  keyEquation: string;
  mechanismSteps: string[];
  whyItHappens: string;
  jeeTrap: string;
  relatedPresetId?: string;
}

export interface JeeSyllabusChapter {
  id: string;
  number: string;
  title: string;
  classLevel: 'Class 11' | 'Class 12';
  weightage: 'High Yield' | 'Core Concept' | 'Scoring';
  accentTone: 'indigo' | 'sky' | 'amber' | 'emerald' | 'rose' | 'teal';
  summary: string;
  topics: JeeSyllabusTopic[];
}

export interface ReagentFlashcard {
  id: string;
  reagent: string;
  category: string;
  transformation: string;
  stereochemistry: string;
  whyRule: string;
  relatedPresetId?: string;
}
