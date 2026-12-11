/**
 * Pure deterministic JEE Inorganic Chemistry calculation engines:
 * 1. VSEPR Steric Number, Hybridization & Molecular Shape Predictor
 * 2. Crystal Field Theory (CFT), CFSE, Spin-Only Magnetism & Jahn-Teller Engine
 * 3. Slater's Rules Effective Nuclear Charge (Z_eff) Solver (Z = 1..36)
 * 4. Sidgwick Effective Atomic Number (EAN) Calculator
 */

export interface VseprInput {
  formulaLabel?: string;
  centralSymbol: string;
  valenceElectrons: number; // V (1..8)
  monovalentLigands: number; // M: H, F, Cl, Br, I (0..7)
  divalentLigands: number; // D: O, S (0..4)
  charge: number; // e.g., +1 for NH4+, -1 for I3-, -2 for SO4^2-
}

export interface VseprResult {
  valid: boolean;
  error?: string;
  stericNumber: number;
  bondPairs: number;
  lonePairs: number;
  hybridization: string;
  electronGeometry: string;
  molecularShape: string;
  bondAngle: string;
  polarityHint: string;
  lonePairPlacement: string;
  formulaSteps: string;
}

export interface VseprPreset extends VseprInput {
  id: string;
  formulaLabel: string;
  jeeHighlight: string;
}

export const VSEPR_PRESETS: VseprPreset[] = [
  {
    id: 'xef4',
    formulaLabel: 'XeF₄',
    centralSymbol: 'Xe',
    valenceElectrons: 8,
    monovalentLigands: 4,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: '2 trans axial lone pairs → planar & nonpolar (μ = 0)',
  },
  {
    id: 'sf4',
    formulaLabel: 'SF₄',
    centralSymbol: 'S',
    valenceElectrons: 6,
    monovalentLigands: 4,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: 'Equatorial LP (Bent’s rule) → Seesaw; axial S–F > equatorial S–F',
  },
  {
    id: 'clf3',
    formulaLabel: 'ClF₃',
    centralSymbol: 'Cl',
    valenceElectrons: 7,
    monovalentLigands: 3,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: '2 equatorial LPs minimize 90° LP–LP repulsion → Bent T-shape (~87.5°)',
  },
  {
    id: 'i3minus',
    formulaLabel: 'I₃⁻',
    centralSymbol: 'I',
    valenceElectrons: 7,
    monovalentLigands: 2,
    divalentLigands: 0,
    charge: -1,
    jeeHighlight: '3 equatorial LPs at 120° cancel out → strictly Linear (180°)',
  },
  {
    id: 'xeof4',
    formulaLabel: 'XeOF₄',
    centralSymbol: 'Xe',
    valenceElectrons: 8,
    monovalentLigands: 4,
    divalentLigands: 1,
    charge: 0,
    jeeHighlight: 'O is divalent (0 in V+M) yet contributes 1 σ-bond → SN=6, 5 BP + 1 LP',
  },
  {
    id: 'xef6',
    formulaLabel: 'XeF₆',
    centralSymbol: 'Xe',
    valenceElectrons: 8,
    monovalentLigands: 6,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: 'SN=7 (6 BP + 1 LP) → Distorted / Capped Octahedral (stereochemically active LP)',
  },
  {
    id: 'brf5',
    formulaLabel: 'BrF₅',
    centralSymbol: 'Br',
    valenceElectrons: 7,
    monovalentLigands: 5,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: 'Square Pyramidal; LP pushes basal F atoms slightly upward (< 90°)',
  },
  {
    id: 'pcl5',
    formulaLabel: 'PCl₅ (g)',
    centralSymbol: 'P',
    valenceElectrons: 5,
    monovalentLigands: 5,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: 'Axial bonds (214 pm) longer than equatorial (202 pm); solid is [PCl₄]⁺[PCl₆]⁻',
  },
  {
    id: 'so4',
    formulaLabel: 'SO₄²⁻',
    centralSymbol: 'S',
    valenceElectrons: 6,
    monovalentLigands: 0,
    divalentLigands: 4,
    charge: -2,
    jeeHighlight: 'Symmetric sp³ tetrahedral with 4 equivalent resonance S–O bonds (BO = 1.5)',
  },
  {
    id: 'nh4',
    formulaLabel: 'NH₄⁺',
    centralSymbol: 'N',
    valenceElectrons: 5,
    monovalentLigands: 4,
    divalentLigands: 0,
    charge: 1,
    jeeHighlight: 'Loss of lone pair widens angle from 107° (NH₃) to exact 109.5°',
  },
  {
    id: 'if7',
    formulaLabel: 'IF₇',
    centralSymbol: 'I',
    valenceElectrons: 7,
    monovalentLigands: 7,
    divalentLigands: 0,
    charge: 0,
    jeeHighlight: 'Pentagonal Bipyramidal (72° equatorial, 90° axial; axial shorter than equatorial!)',
  },
  {
    id: 'so2',
    formulaLabel: 'SO₂',
    centralSymbol: 'S',
    valenceElectrons: 6,
    monovalentLigands: 0,
    divalentLigands: 2,
    charge: 0,
    jeeHighlight: 'sp² Bent (~119°), polar (μ ≠ 0) with pπ–pπ and pπ–dπ bonding',
  },
];

const VSEPR_TABLE: Record<
  string,
  {
    hybridization: string;
    electronGeometry: string;
    molecularShape: string;
    bondAngle: string;
    polarityHint: string;
    lonePairPlacement: string;
  }
> = {
  '2-0': {
    hybridization: 'sp',
    electronGeometry: 'Linear',
    molecularShape: 'Linear',
    bondAngle: '180°',
    polarityHint: 'Nonpolar if peripheral ligands are identical (μ = 0)',
    lonePairPlacement: 'No lone pairs on central atom',
  },
  '3-0': {
    hybridization: 'sp²',
    electronGeometry: 'Trigonal Planar',
    molecularShape: 'Trigonal Planar',
    bondAngle: '120°',
    polarityHint: 'Nonpolar when symmetric (μ = 0)',
    lonePairPlacement: 'No lone pairs; all atoms strictly coplanar',
  },
  '3-1': {
    hybridization: 'sp²',
    electronGeometry: 'Trigonal Planar',
    molecularShape: 'Bent (Angular / V-Shaped)',
    bondAngle: '< 120° (~117–119°)',
    polarityHint: 'Polar (μ ≠ 0) due to uncancelled lone pair dipole',
    lonePairPlacement: '1 LP occupies a planar vertex, compressing the bond angle',
  },
  '4-0': {
    hybridization: 'sp³',
    electronGeometry: 'Tetrahedral',
    molecularShape: 'Tetrahedral',
    bondAngle: '109.5°',
    polarityHint: 'Nonpolar when all 4 ligands are identical (μ = 0)',
    lonePairPlacement: 'No lone pairs; symmetric 3D tetrahedron',
  },
  '4-1': {
    hybridization: 'sp³',
    electronGeometry: 'Tetrahedral',
    molecularShape: 'Trigonal Pyramidal',
    bondAngle: '~107° (< 109.5°)',
    polarityHint: 'Polar (μ ≠ 0); check orbital vs bond dipole (NH₃ > NF₃)',
    lonePairPlacement: '1 LP at apex compresses H–X–H angle by ~2.5°',
  },
  '4-2': {
    hybridization: 'sp³',
    electronGeometry: 'Tetrahedral',
    molecularShape: 'Bent (V-Shaped)',
    bondAngle: '~104.5°',
    polarityHint: 'Strongly polar (μ ≠ 0)',
    lonePairPlacement: '2 LPs exert LP–LP repulsion, compressing angle to ~104.5°',
  },
  '4-3': {
    hybridization: 'sp³',
    electronGeometry: 'Tetrahedral',
    molecularShape: 'Linear',
    bondAngle: '180°',
    polarityHint: 'Polar diatomic / heteronuclear bond',
    lonePairPlacement: '3 LPs surround the single σ-bond axis',
  },
  '5-0': {
    hybridization: 'sp³d',
    electronGeometry: 'Trigonal Bipyramidal (TBP)',
    molecularShape: 'Trigonal Bipyramidal',
    bondAngle: '90° (ax) · 120° (eq)',
    polarityHint: 'Nonpolar when all 5 ligands are identical (μ = 0)',
    lonePairPlacement: 'No LPs; axial bonds are longer (more p-character, Bent’s rule)',
  },
  '5-1': {
    hybridization: 'sp³d',
    electronGeometry: 'Trigonal Bipyramidal (TBP)',
    molecularShape: 'Seesaw (Distorted Tetrahedral)',
    bondAngle: '< 90° (ax) · < 120° (eq)',
    polarityHint: 'Polar (μ ≠ 0)',
    lonePairPlacement: '1 LP ALWAYS goes Equatorial (only two 90° repulsions vs three at axial)',
  },
  '5-2': {
    hybridization: 'sp³d',
    electronGeometry: 'Trigonal Bipyramidal (TBP)',
    molecularShape: 'T-Shaped (Bent T)',
    bondAngle: '~87.5° (< 90°)',
    polarityHint: 'Polar (μ ≠ 0)',
    lonePairPlacement: '2 LPs occupy Equatorial sites at 120° to minimize LP–LP clash',
  },
  '5-3': {
    hybridization: 'sp³d',
    electronGeometry: 'Trigonal Bipyramidal (TBP)',
    molecularShape: 'Linear',
    bondAngle: '180°',
    polarityHint: 'Nonpolar when terminal atoms are identical (μ = 0, e.g., XeF₂, I₃⁻)',
    lonePairPlacement: '3 LPs form a symmetric 120° equatorial belt; bonds are 180° axial',
  },
  '6-0': {
    hybridization: 'sp³d²',
    electronGeometry: 'Octahedral',
    molecularShape: 'Octahedral',
    bondAngle: '90° · 180°',
    polarityHint: 'Nonpolar when all 6 ligands are identical (μ = 0)',
    lonePairPlacement: 'No LPs; all 6 positions are geometrically equivalent',
  },
  '6-1': {
    hybridization: 'sp³d²',
    electronGeometry: 'Octahedral',
    molecularShape: 'Square Pyramidal',
    bondAngle: '~84–89° (< 90°)',
    polarityHint: 'Polar (μ ≠ 0)',
    lonePairPlacement: '1 LP occupies an axial site, tilting the 4 equatorial bonds slightly away',
  },
  '6-2': {
    hybridization: 'sp³d²',
    electronGeometry: 'Octahedral',
    molecularShape: 'Square Planar',
    bondAngle: '90° · 180°',
    polarityHint: 'Nonpolar when 4 equatorial ligands are identical (μ = 0, e.g., XeF₄)',
    lonePairPlacement: '2 LPs sit strictly trans (180° apart) above and below the molecular plane',
  },
  '7-0': {
    hybridization: 'sp³d³',
    electronGeometry: 'Pentagonal Bipyramidal',
    molecularShape: 'Pentagonal Bipyramidal',
    bondAngle: '72° (eq) · 90° (ax)',
    polarityHint: 'Nonpolar when all 7 ligands are identical (μ = 0, e.g., IF₇)',
    lonePairPlacement: 'No LPs; 5 equatorial ligands crowd at 72° (equatorial bonds longer than axial!)',
  },
  '7-1': {
    hybridization: 'sp³d³',
    electronGeometry: 'Pentagonal Bipyramidal',
    molecularShape: 'Distorted Octahedral (Capped Octahedron)',
    bondAngle: 'Distorted ~90°',
    polarityHint: 'Fluxional / slightly polar in gas phase (e.g., XeF₆)',
    lonePairPlacement: '1 stereochemically active LP caps an octahedral face, distorting bond angles',
  },
};

export function predictVseprGeometry(input: VseprInput): VseprResult {
  const { valenceElectrons, monovalentLigands, divalentLigands, charge } = input;
  const rawTwiceSn = valenceElectrons + monovalentLigands - charge;
  const bondPairs = monovalentLigands + divalentLigands;

  const chargeTerm =
    charge === 0 ? '' : charge > 0 ? ` − ${charge}` : ` + ${Math.abs(charge)}`;
  const formulaSteps = `SN = ½ × (V + M − q) = ½ × (${valenceElectrons} + ${monovalentLigands}${chargeTerm}) = ${(rawTwiceSn / 2).toFixed(1).replace(/\.0$/, '')}`;

  if (rawTwiceSn % 2 !== 0) {
    return {
      valid: false,
      error: `Odd electron count (${rawTwiceSn} e⁻): radical species (e.g. NO₂ or ClO₂) cannot be solved by simple even-electron SN.`,
      stericNumber: rawTwiceSn / 2,
      bondPairs,
      lonePairs: Math.max(0, rawTwiceSn / 2 - bondPairs),
      hybridization: 'Odd-e⁻ Radical',
      electronGeometry: 'Radical',
      molecularShape: 'Odd-Electron Species',
      bondAngle: 'Variable',
      polarityHint: 'Paramagnetic (1 unpaired electron)',
      lonePairPlacement: 'Odd electron occupies an orbital with less repulsion than a full lone pair',
      formulaSteps,
    };
  }

  const stericNumber = rawTwiceSn / 2;
  const lonePairs = stericNumber - bondPairs;

  if (stericNumber < 2 || stericNumber > 7 || lonePairs < 0) {
    return {
      valid: false,
      error: `Combination yields SN = ${stericNumber}, BP = ${bondPairs}, LP = ${lonePairs}, which is outside standard VSEPR (SN 2–7, LP ≥ 0).`,
      stericNumber,
      bondPairs,
      lonePairs,
      hybridization: 'Invalid',
      electronGeometry: 'Out of Range',
      molecularShape: 'Adjust V, M, D, or charge',
      bondAngle: '—',
      polarityHint: '—',
      lonePairPlacement: 'Check valence electrons (V) and charge (q).',
      formulaSteps,
    };
  }

  const entry = VSEPR_TABLE[`${stericNumber}-${lonePairs}`];
  if (!entry) {
    return {
      valid: false,
      error: `No standard JEE molecular geometry for SN = ${stericNumber} with ${lonePairs} lone pairs.`,
      stericNumber,
      bondPairs,
      lonePairs,
      hybridization: 'Non-standard',
      electronGeometry: '—',
      molecularShape: 'Non-standard',
      bondAngle: '—',
      polarityHint: '—',
      lonePairPlacement: '—',
      formulaSteps,
    };
  }

  return {
    valid: true,
    stericNumber,
    bondPairs,
    lonePairs,
    ...entry,
    formulaSteps: `${formulaSteps} · BP = M + D = ${monovalentLigands} + ${divalentLigands} = ${bondPairs} · LP = ${stericNumber} − ${bondPairs} = ${lonePairs}`,
  };
}

// ---------------------------------------------------------------------------
// 2. Crystal Field Theory (CFT), CFSE & Spin-Only Magnetic Moment Engine
// ---------------------------------------------------------------------------

export type CftGeometry = 'octahedral' | 'tetrahedral' | 'square_planar';

export interface CftMetalIon {
  id: string;
  label: string;
  symbol: string;
  oxidationState: number;
  dCount: number;
  configNote: string;
  aqColor: string;
}

export const CFT_METAL_IONS: CftMetalIon[] = [
  { id: 'Ti3+', label: 'Ti³⁺ (d¹)', symbol: 'Ti', oxidationState: 3, dCount: 1, configNote: '[Ar] 3d¹', aqColor: 'Purple ([Ti(H₂O)₆]³⁺)' },
  { id: 'V3+', label: 'V³⁺ (d²)', symbol: 'V', oxidationState: 3, dCount: 2, configNote: '[Ar] 3d²', aqColor: 'Green' },
  { id: 'Cr3+', label: 'Cr³⁺ (d³)', symbol: 'Cr', oxidationState: 3, dCount: 3, configNote: '[Ar] 3d³', aqColor: 'Violet / Green' },
  { id: 'Mn3+', label: 'Mn³⁺ (d⁴)', symbol: 'Mn', oxidationState: 3, dCount: 4, configNote: '[Ar] 3d⁴', aqColor: 'Violet (strong JT)' },
  { id: 'Mn2+', label: 'Mn²⁺ (d⁵)', symbol: 'Mn', oxidationState: 2, dCount: 5, configNote: '[Ar] 3d⁵', aqColor: 'Very Pale Pink' },
  { id: 'Fe3+', label: 'Fe³⁺ (d⁵)', symbol: 'Fe', oxidationState: 3, dCount: 5, configNote: '[Ar] 3d⁵', aqColor: 'Pale Violet / Yellow' },
  { id: 'Fe2+', label: 'Fe²⁺ (d⁶)', symbol: 'Fe', oxidationState: 2, dCount: 6, configNote: '[Ar] 3d⁶', aqColor: 'Pale Green' },
  { id: 'Co3+', label: 'Co³⁺ (d⁶)', symbol: 'Co', oxidationState: 3, dCount: 6, configNote: '[Ar] 3d⁶', aqColor: 'Blue / Diamagnetic w/ H₂O' },
  { id: 'Co2+', label: 'Co²⁺ (d⁷)', symbol: 'Co', oxidationState: 2, dCount: 7, configNote: '[Ar] 3d⁷', aqColor: 'Pink (Oh) / Blue (Td)' },
  { id: 'Ni2+', label: 'Ni²⁺ (d⁸)', symbol: 'Ni', oxidationState: 2, dCount: 8, configNote: '[Ar] 3d⁸', aqColor: 'Green (Oh) / Yellow (SqPl)' },
  { id: 'Cu2+', label: 'Cu²⁺ (d⁹)', symbol: 'Cu', oxidationState: 2, dCount: 9, configNote: '[Ar] 3d⁹', aqColor: 'Blue (strong JT)' },
  { id: 'Zn2+', label: 'Zn²⁺ (d¹⁰)', symbol: 'Zn', oxidationState: 2, dCount: 10, configNote: '[Ar] 3d¹⁰', aqColor: 'Colorless (no d–d)' },
];

export interface SpectrochemicalLigand {
  id: string;
  formula: string;
  name: string;
  strengthRank: number; // 1 (weakest) .. 12 (strongest)
  defaultField: 'weak' | 'strong';
  donorType: string;
}

export const SPECTROCHEMICAL_LIGANDS: SpectrochemicalLigand[] = [
  { id: 'I-', formula: 'I⁻', name: 'Iodido', strengthRank: 1, defaultField: 'weak', donorType: 'π-donor (weakest)' },
  { id: 'Br-', formula: 'Br⁻', name: 'Bromido', strengthRank: 2, defaultField: 'weak', donorType: 'π-donor' },
  { id: 'Cl-', formula: 'Cl⁻', name: 'Chlorido', strengthRank: 3, defaultField: 'weak', donorType: 'π-donor' },
  { id: 'F-', formula: 'F⁻', name: 'Fluorido', strengthRank: 4, defaultField: 'weak', donorType: 'π-donor' },
  { id: 'OH-', formula: 'OH⁻', name: 'Hydroxido', strengthRank: 5, defaultField: 'weak', donorType: 'π-donor' },
  { id: 'ox2-', formula: 'C₂O₄²⁻', name: 'Oxalato (bidentate)', strengthRank: 6, defaultField: 'weak', donorType: 'O-donor (strong for Co³⁺!)' },
  { id: 'H2O', formula: 'H₂O', name: 'Aqua', strengthRank: 7, defaultField: 'weak', donorType: 'O-donor (strong for Co³⁺!)' },
  { id: 'NH3', formula: 'NH₃', name: 'Ammine', strengthRank: 8, defaultField: 'strong', donorType: 'σ-donor (weak for Mn²⁺/Fe²⁺)' },
  { id: 'en', formula: 'en', name: 'Ethylenediamine', strengthRank: 9, defaultField: 'strong', donorType: 'N-donor chelate' },
  { id: 'NO2-', formula: 'NO₂⁻', name: 'Nitrito-N', strengthRank: 10, defaultField: 'strong', donorType: 'π-acceptor' },
  { id: 'CN-', formula: 'CN⁻', name: 'Cyanido', strengthRank: 11, defaultField: 'strong', donorType: 'Strong π-acceptor' },
  { id: 'CO', formula: 'CO', name: 'Carbonyl', strengthRank: 12, defaultField: 'strong', donorType: 'Strongest π-acceptor' },
];

export interface OrbitalBoxState {
  name: string;
  energyLabel: string;
  levelGroup: 'lower' | 'upper' | 'mid1' | 'mid2';
  electrons: number; // 0, 1, or 2
}

export interface CftResult {
  metalLabel: string;
  ligandFormula: string;
  geometry: CftGeometry;
  dCount: number;
  spinState: 'High Spin' | 'Low Spin' | 'Unique (Spin-Independent)';
  electronNotation: string;
  cfseNumeric: number;
  cfseUnit: 'Δ₀' | 'Δₜ';
  extraPairingTerms: number;
  cfseFormatted: string;
  unpairedElectrons: number;
  magneticMomentBm: number;
  magneticBehavior: 'Diamagnetic' | 'Paramagnetic';
  hybridization: string;
  orbitalType: 'Inner Orbital' | 'Outer Orbital' | 'Tetrahedral' | 'Square Planar';
  jahnTeller: 'Strong' | 'Weak' | 'None';
  jahnTellerReason: string;
  exceptionNote?: string;
  orbitalBoxes: OrbitalBoxState[];
}

function fillDegenerateOrbitals(count: number, boxCount: number): number[] {
  const boxes = Array<number>(boxCount).fill(0);
  let remaining = count;
  // First pass: Hund's rule parallel spins
  for (let i = 0; i < boxCount && remaining > 0; i++) {
    boxes[i] += 1;
    remaining -= 1;
  }
  // Second pass: pairing
  for (let i = 0; i < boxCount && remaining > 0; i++) {
    boxes[i] += 1;
    remaining -= 1;
  }
  return boxes;
}

export function computeCftSplitting(params: {
  metalIonId: string;
  ligandId: string;
  geometry: CftGeometry;
}): CftResult {
  const metal = CFT_METAL_IONS.find((m) => m.id === params.metalIonId) ?? CFT_METAL_IONS[6]; // Fe2+
  const ligand =
    SPECTROCHEMICAL_LIGANDS.find((l) => l.id === params.ligandId) ?? SPECTROCHEMICAL_LIGANDS[10]; // CN-
  const { dCount } = metal;

  if (params.geometry === 'tetrahedral') {
    // Tetrahedral is ALWAYS high spin (Δt = 4/9 Δo < P)
    // Lower e (2 orbitals, -0.6 Δt), Upper t2 (3 orbitals, +0.4 Δt)
    const eCount =
      dCount <= 2
        ? dCount
        : dCount <= 5
          ? 2
          : dCount <= 7
            ? 2 + (dCount - 5)
            : 4;
    const t2Count = dCount - eCount;

    const eBoxes = fillDegenerateOrbitals(eCount, 2);
    const t2Boxes = fillDegenerateOrbitals(t2Count, 3);
    const unpaired = [...eBoxes, ...t2Boxes].filter((e) => e === 1).length;
    const mu = Number(Math.sqrt(unpaired * (unpaired + 2)).toFixed(2));
    const cfse = Number((-0.6 * eCount + 0.4 * t2Count).toFixed(2));

    const orbitalBoxes: OrbitalBoxState[] = [
      { name: 'd_xy', energyLabel: '+0.4 Δₜ', levelGroup: 'upper', electrons: t2Boxes[0] },
      { name: 'd_xz', energyLabel: '+0.4 Δₜ', levelGroup: 'upper', electrons: t2Boxes[1] },
      { name: 'd_yz', energyLabel: '+0.4 Δₜ', levelGroup: 'upper', electrons: t2Boxes[2] },
      { name: 'd_z²', energyLabel: '−0.6 Δₜ', levelGroup: 'lower', electrons: eBoxes[0] },
      { name: 'd_x²−y²', energyLabel: '−0.6 Δₜ', levelGroup: 'lower', electrons: eBoxes[1] },
    ];

    const jt =
      t2Count === 1 || t2Count === 2 || t2Count === 4 || t2Count === 5
        ? 'Weak'
        : 'None';

    return {
      metalLabel: metal.label,
      ligandFormula: ligand.formula,
      geometry: 'tetrahedral',
      dCount,
      spinState: 'High Spin',
      electronNotation: `e^${eCount} t₂^${t2Count}`,
      cfseNumeric: cfse,
      cfseUnit: 'Δₜ',
      extraPairingTerms: 0,
      cfseFormatted: `${cfse === 0 ? '0.0' : cfse.toFixed(1)} Δₜ`,
      unpairedElectrons: unpaired,
      magneticMomentBm: mu,
      magneticBehavior: unpaired === 0 ? 'Diamagnetic' : 'Paramagnetic',
      hybridization: 'sp³',
      orbitalType: 'Tetrahedral',
      jahnTeller: jt,
      jahnTellerReason:
        jt === 'Weak'
          ? 'Asymmetric t₂ occupancy causes mild tetrahedral distortion.'
          : 'Symmetrically occupied e and t₂ levels → regular tetrahedron.',
      exceptionNote:
        'Tetrahedral complexes are ALWAYS High Spin because Δₜ ≈ (4/9) Δ₀ is too small to overcome pairing energy P (e.g., [NiCl₄]²⁻ is sp³ paramagnetic with n = 2).',
      orbitalBoxes,
    };
  }

  if (params.geometry === 'square_planar') {
    // 4 levels: (d_xz, d_yz) [-0.514], d_z² [-0.428], d_xy [+0.228], d_x²-y² [+1.228]
    // Strong field filling (always pairs up bottom 4 orbitals before populating d_x²-y² for d<=8)
    let rem = dCount;
    const dxzDyzCount = Math.min(4, rem);
    rem -= dxzDyzCount;
    const dz2Count = Math.min(2, rem);
    rem -= dz2Count;
    const dxyCount = Math.min(2, rem);
    rem -= dxyCount;
    const dx2y2Count = Math.min(2, rem);

    const piBoxes = fillDegenerateOrbitals(dxzDyzCount, 2);
    const allCounts = [piBoxes[0], piBoxes[1], dz2Count, dxyCount, dx2y2Count];
    const unpaired = allCounts.filter((e) => e === 1).length;
    const mu = Number(Math.sqrt(unpaired * (unpaired + 2)).toFixed(2));
    const cfse = Number(
      (-0.514 * dxzDyzCount - 0.428 * dz2Count + 0.228 * dxyCount + 1.228 * dx2y2Count).toFixed(2),
    );

    const orbitalBoxes: OrbitalBoxState[] = [
      { name: 'd_x²−y²', energyLabel: '+1.23 Δ₀', levelGroup: 'upper', electrons: dx2y2Count },
      { name: 'd_xy', energyLabel: '+0.23 Δ₀', levelGroup: 'mid2', electrons: dxyCount },
      { name: 'd_z²', energyLabel: '−0.43 Δ₀', levelGroup: 'mid1', electrons: dz2Count },
      { name: 'd_xz', energyLabel: '−0.51 Δ₀', levelGroup: 'lower', electrons: piBoxes[0] },
      { name: 'd_yz', energyLabel: '−0.51 Δ₀', levelGroup: 'lower', electrons: piBoxes[1] },
    ];

    return {
      metalLabel: metal.label,
      ligandFormula: ligand.formula,
      geometry: 'square_planar',
      dCount,
      spinState: 'Low Spin',
      electronNotation: `(d_xz,d_yz)^${dxzDyzCount} (d_z²)^${dz2Count} (d_xy)^${dxyCount} (d_x²−y²)^${dx2y2Count}`,
      cfseNumeric: cfse,
      cfseUnit: 'Δ₀',
      extraPairingTerms: dCount === 8 ? 1 : 0,
      cfseFormatted: `${cfse.toFixed(2)} Δ₀`,
      unpairedElectrons: unpaired,
      magneticMomentBm: mu,
      magneticBehavior: unpaired === 0 ? 'Diamagnetic' : 'Paramagnetic',
      hybridization: dCount <= 8 ? 'dsp²' : 'sp²d (outer)',
      orbitalType: 'Square Planar',
      jahnTeller: 'None',
      jahnTellerReason: 'Square planar is already the extreme limit of z-out tetragonal elongation.',
      exceptionNote:
        dCount === 8
          ? 'Classic JEE d⁸ strong-field square planar case (e.g., [Ni(CN)₄]²⁻, [PtCl₄]²⁻, [PdCl₄]²⁻): empty d_x²−y² allows dsp² hybridization and diamagnetism (μ = 0).'
          : dCount === 9
            ? 'In [Cu(NH₃)₄]²⁺, the 9th electron promotes/sits in high-energy orbital; complex remains paramagnetic (n = 1, 1.73 BM).'
            : 'Square planar geometry is most favored for d⁸ ions with strong-field ligands or 4d/5d metals (Pt²⁺, Pd²⁺, Au³⁺).',
      orbitalBoxes,
    };
  }

  // OCTAHEDRAL CFT with exact JEE exceptions!
  let isStrongField = ligand.defaultField === 'strong';
  let exceptionNote: string | undefined;

  // JEE Exception 1: Co3+ with H2O, ox2-, OH- behaves as STRONG FIELD (low spin diamagnetic!)
  if (metal.id === 'Co3+' && (ligand.id === 'H2O' || ligand.id === 'ox2-' || ligand.id === 'OH-')) {
    isStrongField = true;
    exceptionNote = `JEE EXCEPTION: With high-charge Co³⁺, even ${ligand.formula} acts as a STRONG-FIELD ligand! [Co(${ligand.formula})₆] / [Co(ox)₃]³⁻ is Low-Spin Diamagnetic (t₂g⁶ e_g⁰, d²sp³, n = 0). Only halides (like F⁻ in [CoF₆]³⁻) stay High Spin.`;
  } else if ((metal.id === 'Mn2+' || metal.id === 'Fe2+' || metal.id === 'Co2+') && ligand.id === 'NH3') {
    // JEE Exception 2: NH3 acts weak for Mn2+ and Fe2+ (and Co2+ forms [Co(NH3)6]2+ high-spin!)
    isStrongField = false;
    exceptionNote = `JEE EXCEPTION: NH₃ is borderline — for divalent 3d ions (${metal.symbol}²⁺), Δ₀ < P so [${metal.symbol}(NH₃)₆]²⁺ remains HIGH SPIN (outer orbital sp³d²). Use CN⁻ or CO to force pairing.`;
  } else if (metal.id === 'Co3+' && ligand.id === 'F-') {
    exceptionNote = 'Classic NCERT contrast: [CoF₆]³⁻ is High Spin paramagnetic (n = 4, sp³d²), whereas [Co(H₂O)₆]³⁺ and [Co(NH₃)₆]³⁺ are Low Spin diamagnetic (n = 0, d²sp³).';
  }

  const isSpinDependent = dCount >= 4 && dCount <= 7;
  let t2g = 0;
  let eg = 0;

  if (!isSpinDependent) {
    if (dCount <= 3) {
      t2g = dCount;
      eg = 0;
    } else {
      // d8, d9, d10
      t2g = 6;
      eg = dCount - 6;
    }
  } else if (isStrongField) {
    // Low spin d4..d7
    t2g = Math.min(6, dCount);
    eg = Math.max(0, dCount - 6);
  } else {
    // High spin d4..d7
    if (dCount === 4) {
      t2g = 3;
      eg = 1;
    } else if (dCount === 5) {
      t2g = 3;
      eg = 2;
    } else if (dCount === 6) {
      t2g = 4;
      eg = 2;
    } else {
      // d7
      t2g = 5;
      eg = 2;
    }
  }

  const t2gBoxes = fillDegenerateOrbitals(t2g, 3);
  const egBoxes = fillDegenerateOrbitals(eg, 2);
  const unpaired = [...t2gBoxes, ...egBoxes].filter((e) => e === 1).length;
  const mu = Number(Math.sqrt(unpaired * (unpaired + 2)).toFixed(2));
  const cfse = Number((-0.4 * t2g + 0.6 * eg).toFixed(2));

  // Extra pairing energy mP relative to High-Spin ground configuration
  const extraPairingMap: Record<number, number> = { 4: 1, 5: 2, 6: 2, 7: 1 };
  const extraPairingTerms =
    isSpinDependent && isStrongField ? extraPairingMap[dCount] ?? 0 : 0;

  const cfseFormatted =
    extraPairingTerms > 0
      ? `${cfse.toFixed(1)} Δ₀ + ${extraPairingTerms}P`
      : `${cfse === 0 ? '0.0' : cfse.toFixed(1)} Δ₀`;

  // Hybridization & Inner/Outer Orbital
  let hybridization = 'sp³d²';
  let orbitalType: CftResult['orbitalType'] = 'Outer Orbital';
  if (dCount <= 3 || (isSpinDependent && isStrongField && dCount <= 6)) {
    hybridization = 'd²sp³';
    orbitalType = 'Inner Orbital';
  } else if (dCount === 7 && isStrongField) {
    hybridization = 'd²sp³ (e⁻ promoted)';
    orbitalType = 'Inner Orbital';
  }

  // Jahn-Teller Theorem
  let jahnTeller: CftResult['jahnTeller'] = 'None';
  let jahnTellerReason = 'Symmetrically filled t₂g and e_g sets → regular octahedron.';
  if (eg === 1 || eg === 3) {
    jahnTeller = 'Strong';
    jahnTellerReason = `Unevenly occupied e_g^${eg} (pointing directly at ligands) triggers strong tetragonal elongation (z-out)!`;
  } else if (t2g === 1 || t2g === 2 || t2g === 4 || t2g === 5) {
    jahnTeller = 'Weak';
    jahnTellerReason = `Unevenly occupied t₂g^${t2g} (between axes) produces mild Jahn-Teller distortion.`;
  }

  const orbitalBoxes: OrbitalBoxState[] = [
    { name: 'd_z²', energyLabel: '+0.6 Δ₀', levelGroup: 'upper', electrons: egBoxes[0] },
    { name: 'd_x²−y²', energyLabel: '+0.6 Δ₀', levelGroup: 'upper', electrons: egBoxes[1] },
    { name: 'd_xy', energyLabel: '−0.4 Δ₀', levelGroup: 'lower', electrons: t2gBoxes[0] },
    { name: 'd_xz', energyLabel: '−0.4 Δ₀', levelGroup: 'lower', electrons: t2gBoxes[1] },
    { name: 'd_yz', energyLabel: '−0.4 Δ₀', levelGroup: 'lower', electrons: t2gBoxes[2] },
  ];

  return {
    metalLabel: metal.label,
    ligandFormula: ligand.formula,
    geometry: 'octahedral',
    dCount,
    spinState: isSpinDependent
      ? isStrongField
        ? 'Low Spin'
        : 'High Spin'
      : 'Unique (Spin-Independent)',
    electronNotation: `t₂g^${t2g} e_g^${eg}`,
    cfseNumeric: cfse,
    cfseUnit: 'Δ₀',
    extraPairingTerms,
    cfseFormatted,
    unpairedElectrons: unpaired,
    magneticMomentBm: mu,
    magneticBehavior: unpaired === 0 ? 'Diamagnetic' : 'Paramagnetic',
    hybridization,
    orbitalType,
    jahnTeller,
    jahnTellerReason,
    exceptionNote,
    orbitalBoxes,
  };
}

// ---------------------------------------------------------------------------
// 3. Slater's Rules Effective Nuclear Charge (Z_eff) Solver (Z = 1..36)
// ---------------------------------------------------------------------------

export interface SlaterShellContribution {
  groupLabel: string;
  electronCount: number;
  shieldingFactor: number;
  contribution: number;
}

export interface SlaterResult {
  atomicNumber: number;
  symbol: string;
  targetOrbital: string;
  slaterGroups: string;
  sigma: number;
  zEff: number;
  breakdown: SlaterShellContribution[];
}

const SLATER_SYMBOLS = [
  '', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
  'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
  'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn',
  'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr',
];

function getSlaterConfigCounts(z: number): {
  s1: number;
  sp2: number;
  sp3: number;
  d3: number;
  sp4: number;
} {
  // Handle exact Aufbau + Cr (24) & Cu (29) exceptions
  const s1 = Math.min(2, z);
  const sp2 = Math.max(0, Math.min(8, z - 2));
  const sp3 = Math.max(0, Math.min(8, z - 10));
  if (z <= 18) return { s1, sp2, sp3, d3: 0, sp4: 0 };
  if (z === 19) return { s1, sp2, sp3, d3: 0, sp4: 1 };
  if (z === 20) return { s1, sp2, sp3, d3: 0, sp4: 2 };
  if (z === 24) return { s1, sp2, sp3, d3: 5, sp4: 1 }; // Cr: 3d5 4s1
  if (z === 29) return { s1, sp2, sp3, d3: 10, sp4: 1 }; // Cu: 3d10 4s1
  if (z <= 30) return { s1, sp2, sp3, d3: z - 20, sp4: 2 };
  return { s1, sp2, sp3, d3: 10, sp4: z - 28 }; // Ga(31)..Kr(36): 4s2 4p1..6
}

export function computeSlaterZeff(
  atomicNumber: number,
  target: 'valence' | '3d' = 'valence',
): SlaterResult {
  const z = Math.max(1, Math.min(36, Math.round(atomicNumber)));
  const symbol = SLATER_SYMBOLS[z] || `Z=${z}`;
  const c = getSlaterConfigCounts(z);

  const parts: string[] = [];
  if (c.s1) parts.push(`(1s^${c.s1})`);
  if (c.sp2) parts.push(`(2s,2p)^${c.sp2}`);
  if (c.sp3) parts.push(`(3s,3p)^${c.sp3}`);
  if (c.d3) parts.push(`(3d^${c.d3})`);
  if (c.sp4) parts.push(`(4s,4p)^${c.sp4}`);
  const slaterGroups = parts.join(' ');

  const breakdown: SlaterShellContribution[] = [];
  let targetOrbital = '1s';

  if (target === '3d' && c.d3 > 0) {
    targetOrbital = '3d';
    const innerCount = c.s1 + c.sp2 + c.sp3;
    breakdown.push({
      groupLabel: 'Inner shells (1s, 2s2p, 3s3p)',
      electronCount: innerCount,
      shieldingFactor: 1.0,
      contribution: Number((innerCount * 1.0).toFixed(2)),
    });
    if (c.d3 - 1 > 0) {
      breakdown.push({
        groupLabel: 'Same (3d) group (other e⁻)',
        electronCount: c.d3 - 1,
        shieldingFactor: 0.35,
        contribution: Number(((c.d3 - 1) * 0.35).toFixed(2)),
      });
    }
  } else if (c.sp4 > 0) {
    targetOrbital = z <= 30 ? '4s' : '4p';
    const innerN2 = c.s1 + c.sp2;
    const nMinus1 = c.sp3 + c.d3;
    breakdown.push({
      groupLabel: 'n−2 & inner (1s, 2s2p)',
      electronCount: innerN2,
      shieldingFactor: 1.0,
      contribution: Number((innerN2 * 1.0).toFixed(2)),
    });
    breakdown.push({
      groupLabel: 'n−1 shell (3s3p + 3d)',
      electronCount: nMinus1,
      shieldingFactor: 0.85,
      contribution: Number((nMinus1 * 0.85).toFixed(2)),
    });
    if (c.sp4 - 1 > 0) {
      breakdown.push({
        groupLabel: 'Same (4s,4p) group (other e⁻)',
        electronCount: c.sp4 - 1,
        shieldingFactor: 0.35,
        contribution: Number(((c.sp4 - 1) * 0.35).toFixed(2)),
      });
    }
  } else if (c.sp3 > 0) {
    targetOrbital = z <= 12 ? '3s' : '3p';
    breakdown.push({
      groupLabel: 'n−2 shell (1s)',
      electronCount: c.s1,
      shieldingFactor: 1.0,
      contribution: Number((c.s1 * 1.0).toFixed(2)),
    });
    breakdown.push({
      groupLabel: 'n−1 shell (2s,2p)',
      electronCount: c.sp2,
      shieldingFactor: 0.85,
      contribution: Number((c.sp2 * 0.85).toFixed(2)),
    });
    if (c.sp3 - 1 > 0) {
      breakdown.push({
        groupLabel: 'Same (3s,3p) group (other e⁻)',
        electronCount: c.sp3 - 1,
        shieldingFactor: 0.35,
        contribution: Number(((c.sp3 - 1) * 0.35).toFixed(2)),
      });
    }
  } else if (c.sp2 > 0) {
    targetOrbital = z <= 4 ? '2s' : '2p';
    breakdown.push({
      groupLabel: 'n−1 shell (1s)',
      electronCount: c.s1,
      shieldingFactor: 0.85,
      contribution: Number((c.s1 * 0.85).toFixed(2)),
    });
    if (c.sp2 - 1 > 0) {
      breakdown.push({
        groupLabel: 'Same (2s,2p) group (other e⁻)',
        electronCount: c.sp2 - 1,
        shieldingFactor: 0.35,
        contribution: Number(((c.sp2 - 1) * 0.35).toFixed(2)),
      });
    }
  } else {
    targetOrbital = '1s';
    if (c.s1 - 1 > 0) {
      breakdown.push({
        groupLabel: 'Other 1s electron',
        electronCount: c.s1 - 1,
        shieldingFactor: 0.3,
        contribution: Number(((c.s1 - 1) * 0.3).toFixed(2)),
      });
    }
  }

  const sigma = Number(
    breakdown.reduce((acc, row) => acc + row.contribution, 0).toFixed(2),
  );
  const zEff = Number((z - sigma).toFixed(2));

  return {
    atomicNumber: z,
    symbol,
    targetOrbital,
    slaterGroups,
    sigma,
    zEff,
    breakdown,
  };
}

// ---------------------------------------------------------------------------
// 4. Effective Atomic Number (EAN) Calculator
// ---------------------------------------------------------------------------

export interface EanPreset {
  id: string;
  formula: string;
  metalSymbol: string;
  atomicNumber: number;
  oxidationState: number;
  coordinationNumber: number;
  metalMetalBonds?: number;
}

export const EAN_PRESETS: EanPreset[] = [
  { id: 'fe-cn6-4', formula: '[Fe(CN)₆]⁴⁻', metalSymbol: 'Fe', atomicNumber: 26, oxidationState: 2, coordinationNumber: 6 },
  { id: 'fe-cn6-3', formula: '[Fe(CN)₆]³⁻', metalSymbol: 'Fe', atomicNumber: 26, oxidationState: 3, coordinationNumber: 6 },
  { id: 'ni-co4', formula: '[Ni(CO)₄]', metalSymbol: 'Ni', atomicNumber: 28, oxidationState: 0, coordinationNumber: 4 },
  { id: 'fe-co5', formula: '[Fe(CO)₅]', metalSymbol: 'Fe', atomicNumber: 26, oxidationState: 0, coordinationNumber: 5 },
  { id: 'cr-co6', formula: '[Cr(CO)₆]', metalSymbol: 'Cr', atomicNumber: 24, oxidationState: 0, coordinationNumber: 6 },
  { id: 'mn2-co10', formula: 'Mn₂(CO)₁₀ (per Mn)', metalSymbol: 'Mn', atomicNumber: 25, oxidationState: 0, coordinationNumber: 5, metalMetalBonds: 1 },
  { id: 'co-nh3-6', formula: '[Co(NH₃)₆]³⁺', metalSymbol: 'Co', atomicNumber: 27, oxidationState: 3, coordinationNumber: 6 },
  { id: 'pt-cl6', formula: '[PtCl₆]²⁻', metalSymbol: 'Pt', atomicNumber: 78, oxidationState: 4, coordinationNumber: 6 },
];

export interface EanResult {
  ean: number;
  obeysSidgwick: boolean;
  nearestNobleGas: string;
  formulaText: string;
}

export function computeEan(params: {
  atomicNumber: number;
  oxidationState: number;
  coordinationNumber: number;
  metalMetalBonds?: number;
}): EanResult {
  const mm = params.metalMetalBonds ?? 0;
  const ean = params.atomicNumber - params.oxidationState + 2 * params.coordinationNumber + mm;
  const nobleMap: Record<number, string> = { 36: 'Kr (36)', 54: 'Xe (54)', 86: 'Rn (86)' };
  const obeysSidgwick = Boolean(nobleMap[ean]);
  const nearestNobleGas =
    nobleMap[ean] ||
    (ean <= 45 ? 'Kr (36)' : ean <= 70 ? 'Xe (54)' : 'Rn (86)');

  const mmText = mm > 0 ? ` + ${mm} (M–M)` : '';
  return {
    ean,
    obeysSidgwick,
    nearestNobleGas,
    formulaText: `EAN = ${params.atomicNumber} − (${params.oxidationState}) + 2(${params.coordinationNumber})${mmText} = ${ean}`,
  };
}
