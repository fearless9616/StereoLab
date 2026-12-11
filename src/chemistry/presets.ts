import type {
  Atom3D,
  Bond3D,
  IsomerFamily,
  Molecule3D,
  SymmetryPlane3D,
} from '../types/chemistry';
import { analyzeLocalStereochemistry, centerAtoms } from './engine';

function makeMolecule(config: {
  id: string;
  iupacName: string;
  commonName: string;
  source: Molecule3D['source'];
  description?: string;
  opticalActivityHint?: string;
  geometricHint?: string;
  symmetryPlanes?: SymmetryPlane3D[];
  atoms: Array<[number, string, number, number, number]>;
  bonds: Array<[number, number, 1 | 2 | 3, ('NONE' | 'WEDGE' | 'DASH')?]>;
}): Molecule3D {
  const rawAtoms: Atom3D[] = config.atoms.map(([id, element, x, y, z]) => ({
    id,
    element,
    x,
    y,
    z,
    hybridization: element === 'H' ? 'NONE' : 'SP3',
  }));
  const bonds: Bond3D[] = config.bonds.map(([fromId, toId, order, stereo]) => ({
    fromId,
    toId,
    order,
    stereo: stereo ?? 'NONE',
  }));

  const centered = centerAtoms(rawAtoms);
  const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);

  return {
    id: config.id,
    iupacName: config.iupacName,
    commonName: config.commonName,
    formula: summary.formula,
    molecularWeight: summary.molecularWeight,
    atoms: annotatedAtoms,
    bonds,
    symmetryPlanes: config.symmetryPlanes,
    opticalActivityHint: config.opticalActivityHint ?? summary.opticalActivity,
    geometricHint: config.geometricHint,
    source: config.source,
    description: config.description,
  };
}

// 0. Clean Methane Core (Clear / New Carbon Core)
export const METHANE_CORE: Molecule3D = makeMolecule({
  id: 'methane-core',
  iupacName: 'Methane',
  commonName: 'Methane (Carbon Core)',
  source: 'BUILDER',
  description: 'Tetrahedral sp³ carbon core (109.5°). Select any atom and snap groups from the puzzle dock.',
  atoms: [
    [0, 'C', 0, 0, 0],
    [1, 'H', 0.63, 0.63, 0.63],
    [2, 'H', -0.63, -0.63, 0.63],
    [3, 'H', -0.63, 0.63, -0.63],
    [4, 'H', 0.63, -0.63, -0.63],
  ],
  bonds: [
    [0, 1, 1, 'WEDGE'],
    [0, 2, 1, 'NONE'],
    [0, 3, 1, 'DASH'],
    [0, 4, 1, 'NONE'],
  ],
});

// 1. (2R)-2-Hydroxypropanoic acid (D-(-)-Lactic Acid)
// Chiral center C2 (id 0):
// Priority 1: -OH (id 1) at +Y (12 o'clock)
// Priority 2: -COOH (id 2) at +X (3 o'clock)
// Priority 3: -CH3 (id 3) at -X (9 o'clock)
// Priority 4: -H (id 4) at -Z (back) -> 1->2->3 clockwise => (R)!
export const LACTIC_ACID_R: Molecule3D = makeMolecule({
  id: 'lactic-acid-r',
  iupacName: '(2R)-2-hydroxypropanoic acid',
  commonName: 'D-(-)-Lactic Acid',
  source: 'PRESET',
  opticalActivityHint: 'Optically Active',
  description: 'Classic JEE chiral molecule with 1 stereocenter at C2. Priority order: -OH (1) > -COOH (2) > -CH3 (3) > -H (4).',
  atoms: [
    [0, 'C', 0.0, 0.0, 0.15],
    [1, 'O', 0.0, 1.38, 0.42],
    [2, 'C', 1.38, -0.45, 0.45],
    [3, 'C', -1.26, -0.56, 0.68],
    [4, 'H', 0.0, 0.0, -0.94],
    [5, 'H', -0.78, 1.78, 0.72],
    [6, 'O', 2.28, 0.36, 0.62],
    [7, 'O', 1.56, -1.78, 0.55],
    [8, 'H', 2.48, -2.02, 0.75],
    [9, 'H', -2.14, -0.18, 0.18],
    [10, 'H', -1.28, -1.64, 0.6],
    [11, 'H', -1.32, -0.27, 1.73],
  ],
  bonds: [
    [0, 1, 1, 'WEDGE'],
    [0, 2, 1, 'NONE'],
    [0, 3, 1, 'NONE'],
    [0, 4, 1, 'DASH'],
    [1, 5, 1],
    [2, 6, 2],
    [2, 7, 1],
    [7, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 1b. (2S)-2-Hydroxypropanoic acid (L-(+)-Lactic Acid) - exact mirror image of R
export const LACTIC_ACID_S: Molecule3D = makeMolecule({
  id: 'lactic-acid-s',
  iupacName: '(2S)-2-hydroxypropanoic acid',
  commonName: 'L-(+)-Lactic Acid',
  source: 'ISOMER',
  opticalActivityHint: 'Optically Active',
  description: 'Non-superimposable mirror image (enantiomer) of D-(-)-Lactic acid. Biological isomer produced in muscle metabolism.',
  atoms: LACTIC_ACID_R.atoms.map((a) => [a.id, a.element, -a.x, a.y, a.z]),
  bonds: LACTIC_ACID_R.bonds.map((b) => [b.fromId, b.toId, b.order, b.stereo]),
});

// 1c. 3-Hydroxypropanoic acid (Hydracrylic Acid - Position Isomer)
export const HYDRACRYLIC_ACID: Molecule3D = makeMolecule({
  id: 'hydracrylic-acid',
  iupacName: '3-hydroxypropanoic acid',
  commonName: 'Hydracrylic Acid',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Position isomer of lactic acid with -OH moved to C3; possesses no chiral center and is optically inactive.',
  atoms: [
    [0, 'C', -1.25, 0.0, 0.0],
    [1, 'C', 0.15, 0.58, 0.0],
    [2, 'C', 1.25, -0.45, 0.0],
    [3, 'O', -2.2, 1.06, 0.0],
    [4, 'H', -3.08, 0.65, 0.0],
    [5, 'O', 1.04, -1.66, 0.0],
    [6, 'O', 2.48, 0.12, 0.0],
    [7, 'H', 3.12, -0.6, 0.0],
    [8, 'H', -1.42, -0.63, 0.88],
    [9, 'H', -1.42, -0.63, -0.88],
    [10, 'H', 0.25, 1.22, 0.88],
    [11, 'H', 0.25, 1.22, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [0, 3, 1],
    [3, 4, 1],
    [2, 5, 2],
    [2, 6, 1],
    [6, 7, 1],
    [0, 8, 1],
    [0, 9, 1],
    [1, 10, 1],
    [1, 11, 1],
  ],
});

// 2a. (2E)-But-2-ene (trans-2-Butene)
export const TRANS_2_BUTENE: Molecule3D = makeMolecule({
  id: 'trans-2-butene',
  iupacName: '(2E)-but-2-ene',
  commonName: 'trans-2-Butene',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  geometricHint: 'E (trans)',
  description: 'Zero dipole moment (μ = 0 D) due to inversion center i and molecular σ_h plane. Higher melting point and thermodynamically more stable than cis.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Molecular Plane)' },
  ],
  atoms: [
    [0, 'C', -0.67, 0.0, 0.0],
    [1, 'C', 0.67, 0.0, 0.0],
    [2, 'C', -1.44, 1.29, 0.0],
    [3, 'C', 1.44, -1.29, 0.0],
    [4, 'H', -1.22, -0.94, 0.0],
    [5, 'H', 1.22, 0.94, 0.0],
    [6, 'H', -2.51, 1.11, 0.0],
    [7, 'H', -1.17, 1.87, 0.89],
    [8, 'H', -1.17, 1.87, -0.89],
    [9, 'H', 2.51, -1.11, 0.0],
    [10, 'H', 1.17, -1.87, 0.89],
    [11, 'H', 1.17, -1.87, -0.89],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1],
    [1, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 2b. (2Z)-But-2-ene (cis-2-Butene)
export const CIS_2_BUTENE: Molecule3D = makeMolecule({
  id: 'cis-2-butene',
  iupacName: '(2Z)-but-2-ene',
  commonName: 'cis-2-Butene',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  geometricHint: 'Z (cis)',
  description: 'Net dipole moment (μ = 0.33 D) and higher boiling point than trans. Contains a perpendicular σ_v plane bisecting C2=C3.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v (Bisecting Plane)' },
  ],
  atoms: [
    [0, 'C', -0.67, 0.0, 0.0],
    [1, 'C', 0.67, 0.0, 0.0],
    [2, 'C', -1.44, 1.29, 0.0],
    [3, 'C', 1.44, 1.29, 0.0],
    [4, 'H', -1.22, -0.94, 0.0],
    [5, 'H', 1.22, -0.94, 0.0],
    [6, 'H', -2.51, 1.11, 0.0],
    [7, 'H', -1.17, 1.87, 0.89],
    [8, 'H', -1.17, 1.87, -0.89],
    [9, 'H', 2.51, 1.11, 0.0],
    [10, 'H', 1.17, 1.87, 0.89],
    [11, 'H', 1.17, 1.87, -0.89],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1],
    [1, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 2c. But-1-ene
export const BUT_1_ENE: Molecule3D = makeMolecule({
  id: 'but-1-ene',
  iupacName: 'but-1-ene',
  commonName: 'α-Butylene',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  geometricHint: 'None (terminal alkene)',
  description: 'Position isomer of 2-butene. Because C1 bears two identical hydrogens, it cannot show E/Z geometrical isomerism.',
  atoms: [
    [0, 'C', -1.8, 0.25, 0.0],
    [1, 'C', -0.58, -0.32, 0.0],
    [2, 'C', 0.65, 0.54, 0.0],
    [3, 'C', 1.92, -0.31, 0.0],
    [4, 'H', -2.68, -0.38, 0.0],
    [5, 'H', -1.94, 1.33, 0.0],
    [6, 'H', -0.46, -1.4, 0.0],
    [7, 'H', 0.63, 1.19, 0.88],
    [8, 'H', 0.63, 1.19, -0.88],
    [9, 'H', 2.8, 0.33, 0.0],
    [10, 'H', 1.97, -0.95, 0.88],
    [11, 'H', 1.97, -0.95, -0.88],
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [2, 3, 1],
    [0, 4, 1],
    [0, 5, 1],
    [1, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 2d. 2-Methylprop-1-ene (Isobutylene)
export const ISOBUTYLENE: Molecule3D = makeMolecule({
  id: 'isobutylene',
  iupacName: '2-methylprop-1-ene',
  commonName: 'Isobutylene',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  geometricHint: 'None',
  description: 'Branched chain isomer of C4H8. Has 6 hyperconjugable α-hydrogens, making it highly stable upon protonation to tert-butyl carbocation.',
  atoms: [
    [0, 'C', 0.0, -1.25, 0.0],
    [1, 'C', 0.0, 0.09, 0.0],
    [2, 'C', -1.28, 0.86, 0.0],
    [3, 'C', 1.28, 0.86, 0.0],
    [4, 'H', -0.93, -1.8, 0.0],
    [5, 'H', 0.93, -1.8, 0.0],
    [6, 'H', -2.14, 0.19, 0.0],
    [7, 'H', -1.34, 1.49, 0.89],
    [8, 'H', -1.34, 1.49, -0.89],
    [9, 'H', 2.14, 0.19, 0.0],
    [10, 'H', 1.34, 1.49, 0.89],
    [11, 'H', 1.34, 1.49, -0.89],
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [1, 3, 1],
    [0, 4, 1],
    [0, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [3, 11, 1],
  ],
});

// 3a. meso-Tartaric Acid (2R,3S)-2,3-dihydroxybutanedioic acid
// Built in eclipsed mirror-symmetric conformation across XZ/YZ plane (x = 0) so C2 and C3 are exact mirror reflections!
export const MESO_TARTARIC_ACID: Molecule3D = makeMolecule({
  id: 'meso-tartaric-acid',
  iupacName: '(2R,3S)-2,3-dihydroxybutanedioic acid',
  commonName: 'meso-Tartaric Acid',
  source: 'PRESET',
  opticalActivityHint: 'Optically Inactive (Meso)',
  description: 'Possesses 2 chiral centers (2R, 3S) yet is optically inactive due to internal compensation across the σ plane bisecting C2-C3.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'Internal σ Plane (Meso)' },
  ],
  atoms: [
    // C2 at x = -0.77, C3 at x = +0.77
    [0, 'C', -0.77, 0.0, 0.0],
    [1, 'C', 0.77, 0.0, 0.0],
    // C1 (-COOH on C2) and C4 (-COOH on C3) symmetric in +Y
    [2, 'C', -1.32, 1.41, 0.12],
    [3, 'C', 1.32, 1.41, 0.12],
    // -OH on both C2 and C3 pointing to +Z (same side -> internal mirror plane at x=0!)
    [4, 'O', -1.24, -0.52, 1.24],
    [5, 'O', 1.24, -0.52, 1.24],
    // -H on both C2 and C3 pointing to -Z
    [6, 'H', -1.16, -0.62, -0.82],
    [7, 'H', 1.16, -0.62, -0.82],
    // -OH hydrogens
    [8, 'H', -2.18, -0.3, 1.32],
    [9, 'H', 2.18, -0.3, 1.32],
    // C1 carbonyl O & hydroxyl O-H
    [10, 'O', -0.65, 2.38, 0.42],
    [11, 'O', -2.62, 1.5, -0.1],
    [12, 'H', -2.92, 2.41, -0.02],
    // C4 carbonyl O & hydroxyl O-H
    [13, 'O', 0.65, 2.38, 0.42],
    [14, 'O', 2.62, 1.5, -0.1],
    [15, 'H', 2.92, 2.41, -0.02],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1, 'WEDGE'],
    [1, 5, 1, 'WEDGE'],
    [0, 6, 1, 'DASH'],
    [1, 7, 1, 'DASH'],
    [4, 8, 1],
    [5, 9, 1],
    [2, 10, 2],
    [2, 11, 1],
    [11, 12, 1],
    [3, 13, 2],
    [3, 14, 1],
    [14, 15, 1],
  ],
});

// 3b. D-Tartaric Acid (2R,3R)-2,3-dihydroxybutanedioic acid (Diastereomer of Meso)
export const D_TARTARIC_ACID: Molecule3D = makeMolecule({
  id: 'd-tartaric-acid',
  iupacName: '(2R,3R)-2,3-dihydroxybutanedioic acid',
  commonName: 'L-(+)-Tartaric Acid (2R,3R)',
  source: 'ISOMER',
  opticalActivityHint: 'Optically Active',
  description: 'Diastereomer of meso-tartaric acid. Swap of -OH and -H on C3 eliminates the internal mirror plane, restoring optical activity.',
  atoms: [
    [0, 'C', -0.77, 0.0, 0.0],
    [1, 'C', 0.77, 0.0, 0.0],
    [2, 'C', -1.32, 1.41, 0.12],
    [3, 'C', 1.32, 1.41, -0.12],
    [4, 'O', -1.24, -0.52, 1.24],
    [5, 'O', 1.24, -0.52, -1.24],
    [6, 'H', -1.16, -0.62, -0.82],
    [7, 'H', 1.16, -0.62, 0.82],
    [8, 'H', -2.18, -0.3, 1.32],
    [9, 'H', 2.18, -0.3, -1.32],
    [10, 'O', -0.65, 2.38, 0.42],
    [11, 'O', -2.62, 1.5, -0.1],
    [12, 'H', -2.92, 2.41, -0.02],
    [13, 'O', 0.65, 2.38, -0.42],
    [14, 'O', 2.62, 1.5, 0.1],
    [15, 'H', 2.92, 2.41, 0.02],
  ],
  bonds: [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [0, 4, 1, 'WEDGE'],
    [1, 5, 1, 'DASH'],
    [0, 6, 1, 'DASH'],
    [1, 7, 1, 'WEDGE'],
    [4, 8, 1],
    [5, 9, 1],
    [2, 10, 2],
    [2, 11, 1],
    [11, 12, 1],
    [3, 13, 2],
    [3, 14, 1],
    [14, 15, 1],
  ],
});

// 4a. (2R)-2-Chlorobutane
// C2 (0): Cl (1) at +Y, Ethyl C3 (2) at +X, Methyl C1 (3) at -X, H (4) at -Z => 1->2->3 clockwise => (R)
export const CHLOROBUTANE_R: Molecule3D = makeMolecule({
  id: '2-chlorobutane-r',
  iupacName: '(2R)-2-chlorobutane',
  commonName: '(R)-sec-Butyl Chloride',
  source: 'PRESET',
  opticalActivityHint: 'Optically Active',
  description: 'Model JEE substrate for SN2 Walden inversion (with OH- -> (2S)-butan-2-ol) and SN1 racemization.',
  atoms: [
    [0, 'C', 0.0, 0.0, 0.15],
    [1, 'Cl', 0.0, 1.72, 0.42],
    [2, 'C', 1.38, -0.5, 0.45],
    [3, 'C', -1.28, -0.55, 0.66],
    [4, 'H', 0.0, 0.0, -0.94],
    [5, 'C', 2.48, 0.48, 0.05],
    [6, 'H', 1.48, -1.44, -0.1],
    [7, 'H', 1.5, -0.71, 1.52],
    [8, 'H', -2.14, -0.15, 0.13],
    [9, 'H', -1.32, -1.64, 0.57],
    [10, 'H', -1.35, -0.27, 1.71],
    [11, 'H', 3.45, 0.06, 0.3],
    [12, 'H', 2.46, 0.68, -1.02],
    [13, 'H', 2.36, 1.43, 0.58],
  ],
  bonds: [
    [0, 1, 1, 'WEDGE'],
    [0, 2, 1],
    [0, 3, 1],
    [0, 4, 1, 'DASH'],
    [2, 5, 1],
    [2, 6, 1],
    [2, 7, 1],
    [3, 8, 1],
    [3, 9, 1],
    [3, 10, 1],
    [5, 11, 1],
    [5, 12, 1],
    [5, 13, 1],
  ],
});

// 4b. (2S)-2-Chlorobutane
export const CHLOROBUTANE_S: Molecule3D = makeMolecule({
  id: '2-chlorobutane-s',
  iupacName: '(2S)-2-chlorobutane',
  commonName: '(S)-sec-Butyl Chloride',
  source: 'ISOMER',
  opticalActivityHint: 'Optically Active',
  description: 'Mirror-image enantiomer of (2R)-2-chlorobutane. Rotates plane-polarized light by equal magnitude in the opposite direction.',
  atoms: CHLOROBUTANE_R.atoms.map((a) => [a.id, a.element, -a.x, a.y, a.z]),
  bonds: CHLOROBUTANE_R.bonds.map((b) => [b.fromId, b.toId, b.order, b.stereo]),
});

// 5a. Propan-2-one (Acetone - Keto form)
export const ACETONE_KETO: Molecule3D = makeMolecule({
  id: 'acetone-keto',
  iupacName: 'propan-2-one',
  commonName: 'Acetone (Keto Form)',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Thermodynamically favored keto tautomer (>99.99% at equilibrium) due to strong C=O bond enthalpy.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v Plane' },
  ],
  atoms: [
    [0, 'C', 0.0, 0.12, 0.0],
    [1, 'O', 0.0, 1.34, 0.0],
    [2, 'C', -1.29, -0.68, 0.0],
    [3, 'C', 1.29, -0.68, 0.0],
    [4, 'H', -2.14, -0.0, 0.0],
    [5, 'H', -1.35, -1.32, 0.88],
    [6, 'H', -1.35, -1.32, -0.88],
    [7, 'H', 2.14, -0.0, 0.0],
    [8, 'H', 1.35, -1.32, 0.88],
    [9, 'H', 1.35, -1.32, -0.88],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 1],
    [0, 3, 1],
    [2, 4, 1],
    [2, 5, 1],
    [2, 6, 1],
    [3, 7, 1],
    [3, 8, 1],
    [3, 9, 1],
  ],
});

// 5b. Prop-1-en-2-ol (Acetone Enol Tautomer)
export const ACETONE_ENOL: Molecule3D = makeMolecule({
  id: 'acetone-enol',
  iupacName: 'prop-1-en-2-ol',
  commonName: 'Acetone Enol Tautomer',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Keto-enol tautomer formed by 1,3-proton shift from α-carbon to carbonyl oxygen; nucleophilic at the α-carbon.',
  atoms: [
    [0, 'C', 0.0, 0.1, 0.0],
    [1, 'O', 0.0, 1.46, 0.0],
    [2, 'H', 0.92, 1.76, 0.0],
    [3, 'C', -1.18, -0.55, 0.0],
    [4, 'C', 1.32, -0.62, 0.0],
    [5, 'H', -2.11, 0.01, 0.0],
    [6, 'H', -1.24, -1.63, 0.0],
    [7, 'H', 2.15, 0.09, 0.0],
    [8, 'H', 1.4, -1.25, 0.88],
    [9, 'H', 1.4, -1.25, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [0, 3, 2],
    [0, 4, 1],
    [3, 5, 1],
    [3, 6, 1],
    [4, 7, 1],
    [4, 8, 1],
    [4, 9, 1],
  ],
});

// 5c. Propanal (Propionaldehyde - Functional Isomer)
export const PROPANAL: Molecule3D = makeMolecule({
  id: 'propanal',
  iupacName: 'propanal',
  commonName: 'Propionaldehyde',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Functional isomer of acetone (aldehyde vs ketone, C3H6O). Gives positive Tollens & Fehling tests.',
  atoms: [
    [0, 'C', -1.52, -0.25, 0.0],
    [1, 'C', -0.2, 0.51, 0.0],
    [2, 'C', 0.98, -0.43, 0.0],
    [3, 'O', 2.14, -0.07, 0.0],
    [4, 'H', 0.76, -1.51, 0.0],
    [5, 'H', -2.36, 0.44, 0.0],
    [6, 'H', -1.61, -0.88, 0.88],
    [7, 'H', -1.61, -0.88, -0.88],
    [8, 'H', -0.14, 1.15, 0.88],
    [9, 'H', -0.14, 1.15, -0.88],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 2],
    [2, 4, 1],
    [0, 5, 1],
    [0, 6, 1],
    [0, 7, 1],
    [1, 8, 1],
    [1, 9, 1],
  ],
});

// 6a. Benzene (6π Planar Aromatic Ring)
export const BENZENE: Molecule3D = makeMolecule({
  id: 'benzene',
  iupacName: 'benzene',
  commonName: 'Benzene (6π Aromatic)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description: 'Planar sp² ring obeying Hückel 4n+2 rule (6π delocalized electrons). Toggle Orbitals & XZ Plane to inspect continuous π clouds.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [0, 0, 1], label: 'σ_h (Aromatic Ring Plane)' },
  ],
  atoms: [
    ...Array.from({ length: 6 }, (_, i): [number, string, number, number, number] => {
      const a = (i * Math.PI) / 3;
      return [i, 'C', Number((1.4 * Math.cos(a)).toFixed(3)), Number((1.4 * Math.sin(a)).toFixed(3)), 0];
    }),
    ...Array.from({ length: 6 }, (_, i): [number, string, number, number, number] => {
      const a = (i * Math.PI) / 3;
      return [i + 6, 'H', Number((2.48 * Math.cos(a)).toFixed(3)), Number((2.48 * Math.sin(a)).toFixed(3)), 0];
    }),
  ],
  bonds: [
    [0, 1, 2],
    [1, 2, 1],
    [2, 3, 2],
    [3, 4, 1],
    [4, 5, 2],
    [5, 0, 1],
    [0, 6, 1],
    [1, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [4, 10, 1],
    [5, 11, 1],
  ],
});

// 6b. Cyclohexane (Chair Conformer)
export const CYCLOHEXANE_CHAIR: Molecule3D = makeMolecule({
  id: 'cyclohexane-chair',
  iupacName: 'cyclohexane (chair)',
  commonName: 'Cyclohexane — Chair Conformer',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description: 'Lowest energy conformer (0 kJ/mol angle & torsional strain). Features 6 axial and 6 equatorial C-H bonds staggered at 60°.',
  atoms: [
    // Ring carbons alternating up/down along Y
    [0, 'C', 1.45, 0.26, 0.0],
    [1, 'C', 0.725, -0.26, 1.256],
    [2, 'C', -0.725, 0.26, 1.256],
    [3, 'C', -1.45, -0.26, 0.0],
    [4, 'C', -0.725, 0.26, -1.256],
    [5, 'C', 0.725, -0.26, -1.256],
    // Axial H (alternating +Y / -Y)
    [6, 'H', 1.45, 1.35, 0.0],
    [7, 'H', 0.725, -1.35, 1.256],
    [8, 'H', -0.725, 1.35, 1.256],
    [9, 'H', -1.45, -1.35, 0.0],
    [10, 'H', -0.725, 1.35, -1.256],
    [11, 'H', 0.725, -1.35, -1.256],
    // Equatorial H
    [12, 'H', 2.48, -0.08, 0.0],
    [13, 'H', 1.24, 0.08, 2.15],
    [14, 'H', -1.24, -0.08, 2.15],
    [15, 'H', -2.48, 0.08, 0.0],
    [16, 'H', -1.24, -0.08, -2.15],
    [17, 'H', 1.24, 0.08, -2.15],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 1],
    [4, 5, 1],
    [5, 0, 1],
    [0, 6, 1],
    [1, 7, 1],
    [2, 8, 1],
    [3, 9, 1],
    [4, 10, 1],
    [5, 11, 1],
    [0, 12, 1],
    [1, 13, 1],
    [2, 14, 1],
    [3, 15, 1],
    [4, 16, 1],
    [5, 17, 1],
  ],
});

// 6c. Cyclohexane (Boat Conformer)
export const CYCLOHEXANE_BOAT: Molecule3D = makeMolecule({
  id: 'cyclohexane-boat',
  iupacName: 'cyclohexane (boat)',
  commonName: 'Cyclohexane — Boat Conformer',
  source: 'ISOMER',
  opticalActivityHint: 'Achiral',
  description: 'Higher energy conformer (+30 kJ/mol vs Chair) due to flagpole H-H steric repulsion across C1-C4 and eclipsed C-C bonds.',
  symmetryPlanes: [
    { center: [0, 0, 0], normal: [1, 0, 0], label: 'σ_v Plane' },
  ],
  atoms: [
    [0, 'C', 1.38, 0.56, 0.0],
    [1, 'C', 0.72, -0.32, 1.22],
    [2, 'C', -0.72, -0.32, 1.22],
    [3, 'C', -1.38, 0.56, 0.0],
    [4, 'C', -0.72, -0.32, -1.22],
    [5, 'C', 0.72, -0.32, -1.22],
    // Flagpole H pointing inward at C1 & C4
    [6, 'H', 0.78, 1.46, 0.0],
    [7, 'H', -0.78, 1.46, 0.0],
    // Bowsprit H
    [8, 'H', 2.42, 0.78, 0.0],
    [9, 'H', -2.42, 0.78, 0.0],
    // Base hydrogens
    [10, 'H', 0.78, -1.38, 1.35],
    [11, 'H', 1.26, 0.04, 2.08],
    [12, 'H', -0.78, -1.38, 1.35],
    [13, 'H', -1.26, 0.04, 2.08],
    [14, 'H', -0.78, -1.38, -1.35],
    [15, 'H', -1.26, 0.04, -2.08],
    [16, 'H', 0.78, -1.38, -1.35],
    [17, 'H', 1.26, 0.04, -2.08],
  ],
  bonds: [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 1],
    [4, 5, 1],
    [5, 0, 1],
    [0, 6, 1],
    [3, 7, 1],
    [0, 8, 1],
    [3, 9, 1],
    [1, 10, 1],
    [1, 11, 1],
    [2, 12, 1],
    [2, 13, 1],
    [4, 14, 1],
    [4, 15, 1],
    [5, 16, 1],
    [5, 17, 1],
  ],
});

// 7. Ethyne (Acetylene - sp linear triple bond with dual orthogonal pi-lobes)
export const ETHYNE: Molecule3D = makeMolecule({
  id: 'ethyne',
  iupacName: 'ethyne',
  commonName: 'Acetylene (sp Linear)',
  source: 'PRESET',
  opticalActivityHint: 'Achiral',
  description: 'Linear sp-hybridized alkyne (180°). Toggle Orbitals to view both orthogonal π_y and π_z electron clouds simultaneously.',
  atoms: [
    [0, 'C', -0.6, 0, 0],
    [1, 'C', 0.6, 0, 0],
    [2, 'H', -1.67, 0, 0],
    [3, 'H', 1.67, 0, 0],
  ],
  bonds: [
    [0, 1, 3],
    [0, 2, 1],
    [1, 3, 1],
  ],
});

// 8. 1,3-Dimethylallene (Bonus JEE Adv Axial Chirality)
export const DIMETHYLALLENE: Molecule3D = makeMolecule({
  id: '1-3-dimethylallene',
  iupacName: '(aR)-penta-2,3-diene',
  commonName: '1,3-Dimethylallene (Axial Chiral)',
  source: 'PRESET',
  opticalActivityHint: 'Optically Active (Axial Chirality)',
  description: 'JEE Advanced classic: Optically active WITHOUT any chiral carbon! Orthogonal π-bonds lock C2 and C4 substituents into perpendicular planes.',
  atoms: [
    [0, 'C', 0.0, 0.0, 0.0], // sp central carbon
    [1, 'C', -1.31, 0.0, 0.0], // sp2 left (substituents in XY plane)
    [2, 'C', 1.31, 0.0, 0.0], // sp2 right (substituents in XZ plane!)
    [3, 'C', -2.06, 1.3, 0.0],
    [4, 'H', -1.86, -0.94, 0.0],
    [5, 'C', 2.06, 0.0, 1.3],
    [6, 'H', 1.86, 0.0, -0.94],
    [7, 'H', -3.13, 1.12, 0.0],
    [8, 'H', -1.8, 1.88, 0.88],
    [9, 'H', -1.8, 1.88, -0.88],
    [10, 'H', 3.13, 0.0, 1.12],
    [11, 'H', 1.8, 0.88, 1.88],
    [12, 'H', 1.8, -0.88, 1.88],
  ],
  bonds: [
    [0, 1, 2],
    [0, 2, 2],
    [1, 3, 1],
    [1, 4, 1],
    [2, 5, 1, 'WEDGE'],
    [2, 6, 1, 'DASH'],
    [3, 7, 1],
    [3, 8, 1],
    [3, 9, 1],
    [5, 10, 1],
    [5, 11, 1],
    [5, 12, 1],
  ],
});

// 8 Instant JEE Starter Compounds for the 3D Lab Preset Selector
export const STARTER_PRESETS: Molecule3D[] = [
  LACTIC_ACID_R,
  TRANS_2_BUTENE,
  CIS_2_BUTENE,
  MESO_TARTARIC_ACID,
  CHLOROBUTANE_R,
  BENZENE,
  CYCLOHEXANE_CHAIR,
  ETHYNE,
  DIMETHYLALLENE,
];

// 6 Curated Class 11 & 12 JEE Isomer Families
export const ISOMER_FAMILIES: IsomerFamily[] = [
  {
    id: 'lactic-acid',
    title: 'Lactic Acid Family',
    formula: 'C3H6O3',
    topic: 'Optical Isomerism (R/S Enantiomers & Position)',
    classLevel: 'Class 12',
    summary:
      'Compare non-superimposable (R) and (S) enantiomers at C2 against the achiral C3 position isomer (Hydracrylic acid).',
    isomers: [
      {
        id: 'iso-lactic-r',
        category: 'Enantiomer',
        keyDifference: 'Priority 1 (-OH) → 2 (-COOH) → 3 (-CH3) runs clockwise with -H in back: (2R).',
        molecule: LACTIC_ACID_R,
      },
      {
        id: 'iso-lactic-s',
        category: 'Enantiomer',
        keyDifference: 'Exact mirror image of (2R); counterclockwise CIP order: (2S), dextrorotatory (+).',
        molecule: LACTIC_ACID_S,
      },
      {
        id: 'iso-hydracrylic',
        category: 'Position Isomer',
        keyDifference: 'Hydroxyl relocated to C3 eliminates chirality; optically inactive with zero stereocenters.',
        molecule: HYDRACRYLIC_ACID,
      },
    ],
  },
  {
    id: 'butene-family',
    title: 'Butene Family',
    formula: 'C4H8',
    topic: 'E/Z Geometric, Position & Chain Isomerism',
    classLevel: 'Class 11',
    summary:
      'Inspect restricted rotation around the C=C π-bond using XY and XZ viewing planes to distinguish E, Z, terminal, and branched isomers.',
    isomers: [
      {
        id: 'iso-trans-butene',
        category: 'E/Z Geometric',
        keyDifference: 'Higher-priority -CH3 groups sit opposite across C=C (E). Zero dipole moment (μ = 0 D).',
        molecule: TRANS_2_BUTENE,
      },
      {
        id: 'iso-cis-butene',
        category: 'E/Z Geometric',
        keyDifference: 'Both -CH3 groups sit on the same side (Z). Net dipole (0.33 D) raises boiling point.',
        molecule: CIS_2_BUTENE,
      },
      {
        id: 'iso-but1ene',
        category: 'Position Isomer',
        keyDifference: 'Double bond shifted to C1=C2; identical H atoms on C1 prevent geometric isomerism.',
        molecule: BUT_1_ENE,
      },
      {
        id: 'iso-isobutylene',
        category: 'Chain Isomer',
        keyDifference: 'Branched carbon skeleton with 6 α-hydrogens (strongest hyperconjugation stability).',
        molecule: ISOBUTYLENE,
      },
    ],
  },
  {
    id: 'tartaric-acid',
    title: 'Tartaric Acid Family',
    formula: 'C4H6O6',
    topic: 'Meso Compound vs. Optically Active Diastereomer',
    classLevel: 'Class 12',
    summary:
      'Toggle the teal Symmetry (σ) plane to see why (2R,3S) meso-tartaric acid is optically inactive via internal compensation, unlike (2R,3R).',
    isomers: [
      {
        id: 'iso-meso-tartaric',
        category: 'Meso Compound',
        keyDifference: 'Contains 2 chiral centers (2R,3S) bisected by an internal σ mirror plane → Optically Inactive.',
        molecule: MESO_TARTARIC_ACID,
      },
      {
        id: 'iso-d-tartaric',
        category: 'Diastereomer',
        keyDifference: '(2R,3R) configuration destroys internal symmetry; optically active and has different MP/solubility from meso.',
        molecule: D_TARTARIC_ACID,
      },
    ],
  },
  {
    id: '2-chlorobutane',
    title: '2-Chlorobutane Pair',
    formula: 'C4H9Cl',
    topic: 'Chiral Haloalkane & SN2 Walden Inversion',
    classLevel: 'Class 12',
    summary:
      'The archetypal chiral alkyl halide tested in JEE nucleophilic substitution (SN2 inversion vs SN1 racemization).',
    isomers: [
      {
        id: 'iso-clbut-r',
        category: 'Enantiomer',
        keyDifference: 'CIP order: -Cl (1) > -C2H5 (2) > -CH3 (3) > -H (4) → Clockwise (2R).',
        molecule: CHLOROBUTANE_R,
      },
      {
        id: 'iso-clbut-s',
        category: 'Enantiomer',
        keyDifference: 'Counterclockwise (2S) enantiomer; equal boiling point, density, and refractive index.',
        molecule: CHLOROBUTANE_S,
      },
    ],
  },
  {
    id: 'c3h6o-carbonyls',
    title: 'C₃H₆O Carbonyls',
    formula: 'C3H6O',
    topic: 'Keto-Enol Tautomerism & Functional Isomers',
    classLevel: 'Class 11 & 12',
    summary:
      'Examine dynamic 1,3-proton migration between Acetone and its Enol tautomer alongside the aldehyde functional isomer Propanal.',
    isomers: [
      {
        id: 'iso-acetone',
        category: 'Tautomer',
        keyDifference: 'Dominant keto tautomer (>99.99%); strong C=O bond and 6 acidic α-hydrogens.',
        molecule: ACETONE_KETO,
      },
      {
        id: 'iso-enol',
        category: 'Tautomer',
        keyDifference: 'Dynamic tautomer with C=C and -OH; key nucleophilic intermediate in aldol & halogenation.',
        molecule: ACETONE_ENOL,
      },
      {
        id: 'iso-propanal',
        category: 'Functional Isomer',
        keyDifference: 'Terminal aldehyde (-CHO) functional group; oxidized readily by Tollens and Fehling reagents.',
        molecule: PROPANAL,
      },
    ],
  },
  {
    id: 'rings-conformers',
    title: 'Rings & Conformers',
    formula: 'C6H6 / C6H12',
    topic: 'Aromatic 6π Orbitals & Cyclohexane Chair/Boat',
    classLevel: 'Class 11',
    summary:
      'Compare planar delocalized aromaticity in Benzene with strain-free Chair vs. flagpole-strained Boat conformers of Cyclohexane.',
    isomers: [
      {
        id: 'iso-benzene',
        category: 'Conformer',
        keyDifference: 'Planar 6π aromatic ring (sp² carbons, 120°). Toggle Orbitals to visualize continuous π-clouds.',
        molecule: BENZENE,
      },
      {
        id: 'iso-chair',
        category: 'Conformer',
        keyDifference: 'Chair conformer: 0 torsional strain, all adjacent C-H bonds staggered (6 axial, 6 equatorial).',
        molecule: CYCLOHEXANE_CHAIR,
      },
      {
        id: 'iso-boat',
        category: 'Conformer',
        keyDifference: 'Boat conformer (+30 kJ/mol): destabilized by C1-C4 flagpole steric clash and eclipsed bonds.',
        molecule: CYCLOHEXANE_BOAT,
      },
    ],
  },
];

export const ALL_PRESET_MAP: Record<string, Molecule3D> = Object.fromEntries([
  [METHANE_CORE.id, METHANE_CORE],
  ...STARTER_PRESETS.map((m) => [m.id, m]),
  ...ISOMER_FAMILIES.flatMap((f) => f.isomers.map((i) => [i.molecule.id, i.molecule])),
]);
