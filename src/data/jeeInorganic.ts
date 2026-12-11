/**
 * Comprehensive JEE Main & Advanced Inorganic Chemistry Master Dataset
 * Covers: All 118-element quantitative trend properties, 11 syllabus chapters,
 * 24 high-yield exceptions with deep physical explanations, core formulas,
 * spectrochemical/Fajan/oxide/salt-analysis reference tables, and practice drills.
 */

export interface ElementTrendMetrics {
  atomicNumber: number;
  /** Covalent / metallic radius in pm */
  radiusPm: number | null;
  /** First ionization enthalpy IE1 in kJ/mol */
  ie1KjMol: number | null;
  /** Electron gain enthalpy Δ_eg H in kJ/mol (more negative = higher affinity) */
  electronGainKjMol: number | null;
  /** Short JEE anomaly flag if element breaks standard Aufbau or periodic trend */
  anomalyTag?: string;
  /** Concise explanation of the anomaly */
  anomalyReason?: string;
}

export interface InorganicTopic {
  id: string;
  title: string;
  keyFormulaOrReaction: string;
  corePoints: string[];
  whyItHappens: string;
  jeeTrap: string;
}

export interface InorganicChapter {
  id: string;
  number: string;
  title: string;
  classLevel: 'Class 11' | 'Class 12';
  weightage: 'Very High' | 'High Yield' | 'Core' | 'Scoring';
  summary: string;
  topics: InorganicTopic[];
}

export interface InorganicException {
  id: string;
  title: string;
  category:
    | 'Electronic Config'
    | 'Periodic Trends'
    | 'Bonding & VSEPR'
    | 's & p-Block'
    | 'd & f-Block'
    | 'Coordination & CFT';
  expected: string;
  actual: string;
  reason: string;
  jeeTrap: string;
  elementsInvolved: string[];
}

export interface InorganicFormulaCard {
  id: string;
  title: string;
  category: 'Periodicity & Bonding' | 'Coordination & Magnetism' | 'Redox & Stoichiometry' | 'Master Orders';
  formula: string;
  variables: string;
  jeeNote: string;
}

export interface SaltAnalysisRow {
  group: string;
  cations: string;
  groupReagent: string;
  precipitateForm: string;
  colorAndSolubility: string;
  confirmatoryTest: string;
}

export interface FlameBeadRow {
  ion: string;
  flameColor: string;
  boraxOxidizing: string;
  boraxReducing: string;
  note: string;
}

export interface InorganicQuizQuestion {
  id: string;
  topic: string;
  difficulty: 'JEE Main' | 'JEE Adv';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/**
 * Elements 104-118 to complete the full 118-element IUPAC Periodic Table
 * (combined with elements 1-103 from src/chemistry/elements.ts).
 */
export const SUPERHEAVY_ELEMENTS = [
  { number: 104, symbol: 'Rf', name: 'Rutherfordium', mass: 267, group: 4, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d2 7s2', oxidationStates: '+4', jeeNote: 'First transactinide (6d series); behaves similarly to Hf.', row: 7, col: 4 },
  { number: 105, symbol: 'Db', name: 'Dubnium', mass: 268, group: 5, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d3 7s2', oxidationStates: '+5', jeeNote: '6d Group 5 synthetic element.', row: 7, col: 5 },
  { number: 106, symbol: 'Sg', name: 'Seaborgium', mass: 269, group: 6, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d4 7s2', oxidationStates: '+6', jeeNote: 'Forms volatile hexacarbonyl Sg(CO)6 like W and Mo.', row: 7, col: 6 },
  { number: 107, symbol: 'Bh', name: 'Bohrium', mass: 270, group: 7, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d5 7s2', oxidationStates: '+7', jeeNote: 'Synthetic Group 7 homolog of Re.', row: 7, col: 7 },
  { number: 108, symbol: 'Hs', name: 'Hassium', mass: 277, group: 8, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d6 7s2', oxidationStates: '+8', jeeNote: 'Forms volatile tetroxide HsO4 like OsO4.', row: 7, col: 8 },
  { number: 109, symbol: 'Mt', name: 'Meitnerium', mass: 278, group: 9, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d7 7s2', oxidationStates: '+3', jeeNote: 'Named after Lise Meitner.', row: 7, col: 9 },
  { number: 110, symbol: 'Ds', name: 'Darmstadtium', mass: 281, group: 10, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d8 7s2', oxidationStates: '+2, +4', jeeNote: 'Group 10 synthetic homolog of Pt.', row: 7, col: 10 },
  { number: 111, symbol: 'Rg', name: 'Roentgenium', mass: 282, group: 11, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d9 7s2', oxidationStates: '+3', jeeNote: 'Relativistic effects strongly stabilize 7s orbital.', row: 7, col: 11 },
  { number: 112, symbol: 'Cn', name: 'Copernicium', mass: 285, group: 12, period: 7, block: 'd' as const, category: 'Transition Metal', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2', oxidationStates: '+2', jeeNote: 'Extremely volatile Group 12 homolog of Hg.', row: 7, col: 12 },
  { number: 113, symbol: 'Nh', name: 'Nihonium', mass: 286, group: 13, period: 7, block: 'p' as const, category: 'Post-Transition', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2 7p1', oxidationStates: '+1', jeeNote: 'Strong relativistic inert-pair effect favors +1.', row: 7, col: 13 },
  { number: 114, symbol: 'Fl', name: 'Flerovium', mass: 289, group: 14, period: 7, block: 'p' as const, category: 'Post-Transition', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2 7p2', oxidationStates: '0, +2', jeeNote: 'Spin-orbit splitting of 7p gives quasi-noble-gas behavior.', row: 7, col: 14 },
  { number: 115, symbol: 'Mc', name: 'Moscovium', mass: 290, group: 15, period: 7, block: 'p' as const, category: 'Post-Transition', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2 7p3', oxidationStates: '+1, +3', jeeNote: 'IUPAC systematic name before 2016: Ununpentium (Uup).', row: 7, col: 15 },
  { number: 116, symbol: 'Lv', name: 'Livermorium', mass: 293, group: 16, period: 7, block: 'p' as const, category: 'Post-Transition', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2 7p4', oxidationStates: '+2', jeeNote: 'Group 16 synthetic chalcogen.', row: 7, col: 16 },
  { number: 117, symbol: 'Ts', name: 'Tennessine', mass: 294, group: 17, period: 7, block: 'p' as const, category: 'Halogen', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2 7p5', oxidationStates: '-1, +1', jeeNote: 'IUPAC systematic placeholder was Ununseptium (Uus).', row: 7, col: 17 },
  { number: 118, symbol: 'Og', name: 'Oganesson', mass: 294, group: 18, period: 7, block: 'p' as const, category: 'Noble Gas', electronegativity: null, electronConfig: '[Rn] 5f14 6d10 7s2 7p6', oxidationStates: '0, +2', jeeNote: 'Heaviest known element (Z=118); IUPAC placeholder Ununoctium (Uuo).', row: 7, col: 18 },
];

/**
 * Authoritative NCERT / JEE quantitative periodic metrics (Radius pm, IE1 kJ/mol, Δ_eg H kJ/mol)
 * plus explicit JEE anomaly callouts.
 */
export const ELEMENT_TREND_METRICS: Record<number, ElementTrendMetrics> = {
  1: { atomicNumber: 1, radiusPm: 37, ie1KjMol: 1312, electronGainKjMol: -73 },
  2: { atomicNumber: 2, radiusPm: 31, ie1KjMol: 2372, electronGainKjMol: 48, anomalyTag: 'Max IE₁', anomalyReason: 'Highest IE₁ in entire periodic table (1s² tight core).' },
  3: { atomicNumber: 3, radiusPm: 152, ie1KjMol: 520, electronGainKjMol: -60, anomalyTag: 'Strongest Reductant (aq)', anomalyReason: 'Tiny Li⁺ has huge hydration enthalpy, making E°(Li⁺/Li) = −3.05 V most negative.' },
  4: { atomicNumber: 4, radiusPm: 111, ie1KjMol: 899, electronGainKjMol: 66, anomalyTag: 'IE₁ Be > B', anomalyReason: 'Removing e⁻ from filled, penetrating 2s² requires more energy than 2p¹ in Boron.' },
  5: { atomicNumber: 5, radiusPm: 88, ie1KjMol: 801, electronGainKjMol: -27, anomalyTag: 'IE₁ Dip', anomalyReason: 'Single 2p¹ electron is shielded by 2s² and easier to remove than Be 2s².' },
  6: { atomicNumber: 6, radiusPm: 77, ie1KjMol: 1086, electronGainKjMol: -122 },
  7: { atomicNumber: 7, radiusPm: 70, ie1KjMol: 1402, electronGainKjMol: 7, anomalyTag: 'IE₁ N > O · +Δ_eg H', anomalyReason: 'Half-filled 2p³ stability gives higher IE₁ than O and slightly positive electron gain enthalpy!' },
  8: { atomicNumber: 8, radiusPm: 66, ie1KjMol: 1314, electronGainKjMol: -141, anomalyTag: 'EA O < S', anomalyReason: 'Compact 2p orbital causes inter-electronic repulsion; Δ_eg H(O) = −141 is least negative in Group 16 (even less than Po!).' },
  9: { atomicNumber: 9, radiusPm: 64, ie1KjMol: 1681, electronGainKjMol: -328, anomalyTag: 'EA F < Cl · Low BDE', anomalyReason: 'Small 2p shell repels incoming e⁻ (Cl > F in EA) and weakens F–F bond (BDE: Cl₂ > Br₂ > F₂ > I₂).' },
  10: { atomicNumber: 10, radiusPm: 69, ie1KjMol: 2081, electronGainKjMol: 116, anomalyTag: 'Max +Δ_eg H', anomalyReason: 'Most positive Δ_eg H (+116 kJ/mol) among noble gases due to compact 2p⁶ closed shell.' },
  11: { atomicNumber: 11, radiusPm: 186, ie1KjMol: 496, electronGainKjMol: -53 },
  12: { atomicNumber: 12, radiusPm: 160, ie1KjMol: 738, electronGainKjMol: 67, anomalyTag: 'IE₁ Mg > Al', anomalyReason: 'Filled 3s² orbital is more penetrating and stable than Al 3p¹.' },
  13: { atomicNumber: 13, radiusPm: 143, ie1KjMol: 578, electronGainKjMol: -42, anomalyTag: 'r(Al) > r(Ga)', anomalyReason: 'Al (143 pm) is LARGER than Ga (135 pm) because Ga experiences poor 3d¹⁰ shielding!' },
  14: { atomicNumber: 14, radiusPm: 117, ie1KjMol: 787, electronGainKjMol: -134 },
  15: { atomicNumber: 15, radiusPm: 110, ie1KjMol: 1012, electronGainKjMol: -72, anomalyTag: 'IE₁ P > S', anomalyReason: 'Half-filled 3p³ symmetry stabilizes Phosphorus relative to Sulfur (3p⁴).' },
  16: { atomicNumber: 16, radiusPm: 104, ie1KjMol: 1000, electronGainKjMol: -200, anomalyTag: 'Max Group 16 EA', anomalyReason: '3p subshell has less inter-electronic repulsion than compact 2p in Oxygen.' },
  17: { atomicNumber: 17, radiusPm: 99, ie1KjMol: 1251, electronGainKjMol: -349, anomalyTag: 'Max EA in Table', anomalyReason: 'Most negative electron gain enthalpy (−349 kJ/mol) of ANY element — beats Fluorine!' },
  18: { atomicNumber: 18, radiusPm: 97, ie1KjMol: 1521, electronGainKjMol: 96 },
  19: { atomicNumber: 19, radiusPm: 227, ie1KjMol: 419, electronGainKjMol: -48, anomalyTag: 'Density K < Na', anomalyReason: 'Vacant 3d orbitals expand K atomic volume faster than mass increases, so ρ(K) < ρ(Na)!' },
  20: { atomicNumber: 20, radiusPm: 197, ie1KjMol: 590, electronGainKjMol: -2 },
  21: { atomicNumber: 21, radiusPm: 164, ie1KjMol: 633, electronGainKjMol: -18 },
  22: { atomicNumber: 22, radiusPm: 147, ie1KjMol: 659, electronGainKjMol: -8 },
  23: { atomicNumber: 23, radiusPm: 135, ie1KjMol: 651, electronGainKjMol: -51 },
  24: { atomicNumber: 24, radiusPm: 129, ie1KjMol: 653, electronGainKjMol: -64, anomalyTag: '3d⁵ 4s¹ Config', anomalyReason: 'Half-filled 3d⁵ exchange energy & symmetry; also gives anomalously high IE₂ (removing from 3d⁵).' },
  25: { atomicNumber: 25, radiusPm: 137, ie1KjMol: 717, electronGainKjMol: 0, anomalyTag: 'Low MP · Max +7 OS', anomalyReason: 'Half-filled 3d⁵ electrons are tightly held → weak metallic bonding (low MP) & high IE₁.' },
  26: { atomicNumber: 26, radiusPm: 126, ie1KjMol: 762, electronGainKjMol: -15 },
  27: { atomicNumber: 27, radiusPm: 125, ie1KjMol: 760, electronGainKjMol: -64 },
  28: { atomicNumber: 28, radiusPm: 125, ie1KjMol: 737, electronGainKjMol: -112 },
  29: { atomicNumber: 29, radiusPm: 128, ie1KjMol: 745, electronGainKjMol: -119, anomalyTag: '3d¹⁰ 4s¹ · +E°', anomalyReason: 'Full 3d¹⁰ anomaly; high ΔH_atom + IE₂ makes E°(Cu²⁺/Cu) = +0.34 V uniquely positive in 3d!' },
  30: { atomicNumber: 30, radiusPm: 137, ie1KjMol: 906, electronGainKjMol: 0, anomalyTag: 'Non-Transition · High IE₁', anomalyReason: 'Filled 3d¹⁰ 4s² gives weak metallic bond (soft, low MP) & huge IE₁; not a true transition metal.' },
  31: { atomicNumber: 31, radiusPm: 135, ie1KjMol: 579, electronGainKjMol: -29, anomalyTag: 'd-Contraction (r < Al)', anomalyReason: '10 poorly shielding 3d electrons pull 4p closer: r(Ga 135 pm) < r(Al 143 pm) and IE₁(Ga) > IE₁(Al)!' },
  32: { atomicNumber: 32, radiusPm: 122, ie1KjMol: 762, electronGainKjMol: -119 },
  33: { atomicNumber: 33, radiusPm: 121, ie1KjMol: 947, electronGainKjMol: -78 },
  34: { atomicNumber: 34, radiusPm: 117, ie1KjMol: 941, electronGainKjMol: -195 },
  35: { atomicNumber: 35, radiusPm: 114, ie1KjMol: 1140, electronGainKjMol: -325 },
  36: { atomicNumber: 36, radiusPm: 112, ie1KjMol: 1351, electronGainKjMol: 96 },
  37: { atomicNumber: 37, radiusPm: 248, ie1KjMol: 403, electronGainKjMol: -47 },
  38: { atomicNumber: 38, radiusPm: 215, ie1KjMol: 549, electronGainKjMol: -5 },
  39: { atomicNumber: 39, radiusPm: 180, ie1KjMol: 600, electronGainKjMol: -30 },
  40: { atomicNumber: 40, radiusPm: 160, ie1KjMol: 640, electronGainKjMol: -41, anomalyTag: 'Zr ≈ Hf Twin', anomalyReason: 'Nearly identical covalent radius to Hf (160 vs 159 pm) due to 4f lanthanoid contraction.' },
  41: { atomicNumber: 41, radiusPm: 146, ie1KjMol: 652, electronGainKjMol: -86, anomalyTag: '4d⁴ 5s¹ Config', anomalyReason: '4d–5s energy closeness shifts one 5s electron into 4d.' },
  42: { atomicNumber: 42, radiusPm: 139, ie1KjMol: 684, electronGainKjMol: -72, anomalyTag: '4d⁵ 5s¹ Config', anomalyReason: 'Half-filled 4d⁵ stability.' },
  46: { atomicNumber: 46, radiusPm: 137, ie1KjMol: 804, electronGainKjMol: -54, anomalyTag: '4d¹⁰ 5s⁰ Unique!', anomalyReason: 'ONLY element in the periodic table with ZERO outer s-electrons in ground state ([Kr] 4d¹⁰ 5s⁰)!' },
  47: { atomicNumber: 47, radiusPm: 144, ie1KjMol: 731, electronGainKjMol: -126, anomalyTag: '4d¹⁰ 5s¹ Config', anomalyReason: 'Filled 4d¹⁰ shell.' },
  48: { atomicNumber: 48, radiusPm: 151, ie1KjMol: 868, electronGainKjMol: 0 },
  49: { atomicNumber: 49, radiusPm: 167, ie1KjMol: 558, electronGainKjMol: -29 },
  50: { atomicNumber: 50, radiusPm: 140, ie1KjMol: 709, electronGainKjMol: -107 },
  51: { atomicNumber: 51, radiusPm: 141, ie1KjMol: 834, electronGainKjMol: -103 },
  52: { atomicNumber: 52, radiusPm: 137, ie1KjMol: 869, electronGainKjMol: -190 },
  53: { atomicNumber: 53, radiusPm: 133, ie1KjMol: 1008, electronGainKjMol: -295 },
  54: { atomicNumber: 54, radiusPm: 130, ie1KjMol: 1170, electronGainKjMol: 77, anomalyTag: 'Forms Fluorides', anomalyReason: 'IE₁(Xe 1170) ≈ IE₁(O₂ 1175 kJ/mol) enabled Bartlett to synthesize Xe⁺[PtF₆]⁻!' },
  55: { atomicNumber: 55, radiusPm: 265, ie1KjMol: 376, electronGainKjMol: -46, anomalyTag: 'Lowest IE₁', anomalyReason: 'Largest stable atomic radius and lowest IE₁ (376 kJ/mol); photoelectric cells.' },
  56: { atomicNumber: 56, radiusPm: 222, ie1KjMol: 503, electronGainKjMol: -14 },
  57: { atomicNumber: 57, radiusPm: 187, ie1KjMol: 538, electronGainKjMol: -45, anomalyTag: '5d¹ 6s² (0 4f)', anomalyReason: 'La has NO 4f electrons ([Xe] 5d¹ 6s²); belongs to d-block!' },
  58: { atomicNumber: 58, radiusPm: 182, ie1KjMol: 534, electronGainKjMol: -50, anomalyTag: 'Ce⁴⁺ Oxidizer', anomalyReason: '4f¹ 5d¹ 6s² loses 4e⁻ to achieve noble gas [Xe] 4f⁰ core.' },
  63: { atomicNumber: 63, radiusPm: 199, ie1KjMol: 547, electronGainKjMol: -50, anomalyTag: 'Radius Peak (Eu)', anomalyReason: 'Eu contributes only 2e⁻ to metallic sea (keeps 4f⁷ core) → anomalously large metallic radius!' },
  64: { atomicNumber: 64, radiusPm: 180, ie1KjMol: 593, electronGainKjMol: -50, anomalyTag: '4f⁷ 5d¹ 6s²', anomalyReason: 'Half-filled 4f⁷ stability forces the 64th electron into 5d¹.' },
  70: { atomicNumber: 70, radiusPm: 194, ie1KjMol: 603, electronGainKjMol: -50, anomalyTag: 'Radius Peak (Yb)', anomalyReason: 'Yb keeps full 4f¹⁴ core, donating only 2e⁻ to metallic lattice → large radius jump!' },
  71: { atomicNumber: 71, radiusPm: 173, ie1KjMol: 524, electronGainKjMol: -50 },
  72: { atomicNumber: 72, radiusPm: 159, ie1KjMol: 659, electronGainKjMol: 0, anomalyTag: 'Lanthanoid Contraction', anomalyReason: '14 poor-shielding 4f electrons shrink Hf (159 pm) to match Zr (160 pm)!' },
  78: { atomicNumber: 78, radiusPm: 139, ie1KjMol: 870, electronGainKjMol: -205, anomalyTag: '5d⁹ 6s¹ Config', anomalyReason: 'Relativistic contraction stabilizes 6s & shifts 5d⁹ 6s¹.' },
  79: { atomicNumber: 79, radiusPm: 144, ie1KjMol: 890, electronGainKjMol: -223, anomalyTag: '5d¹⁰ 6s¹ · High EA', anomalyReason: 'Relativistic 6s contraction gives Au yellow color, high EN (2.54), and Cs⁺Au⁻ auride!' },
  80: { atomicNumber: 80, radiusPm: 151, ie1KjMol: 1007, electronGainKjMol: 0, anomalyTag: 'Liquid Metal', anomalyReason: 'Relativistic 6s² contraction makes electrons reluctant to share → liquid at 25 °C!' },
  81: { atomicNumber: 81, radiusPm: 170, ie1KjMol: 589, electronGainKjMol: -19, anomalyTag: 'IE₁ Tl > Al/Ga/In', anomalyReason: 'Lanthanoid contraction + inert 6s² pair: IE₁ order is B > Tl > Ga > Al > In! Tl⁺ > Tl³⁺.' },
  82: { atomicNumber: 82, radiusPm: 146, ie1KjMol: 716, electronGainKjMol: -35, anomalyTag: 'IE₁ Pb > Sn · Inert Pair', anomalyReason: '4f contraction makes IE₁(Pb 716) > IE₁(Sn 709) and Pb²⁺ far more stable than Pb⁴⁺!' },
  83: { atomicNumber: 83, radiusPm: 148, ie1KjMol: 703, electronGainKjMol: -91, anomalyTag: 'Bi⁵⁺ Strong Oxidizer', anomalyReason: 'Inert pair effect makes BiF₅ only stable pentahalide; Bi³⁺ dominates.' },
  84: { atomicNumber: 84, radiusPm: 140, ie1KjMol: 812, electronGainKjMol: -183 },
  85: { atomicNumber: 85, radiusPm: 140, ie1KjMol: 899, electronGainKjMol: -270 },
  86: { atomicNumber: 86, radiusPm: 145, ie1KjMol: 1037, electronGainKjMol: 68 },
};

export interface TrendSeriesPreset {
  id: string;
  label: string;
  elementNumbers: number[];
  highlightNote: string;
}

export const PERIODIC_TREND_SERIES: TrendSeriesPreset[] = [
  {
    id: 'period2',
    label: 'Period 2 (Li → Ne)',
    elementNumbers: [3, 4, 5, 6, 7, 8, 9, 10],
    highlightNote: 'Classic zig-zag IE₁ dips at Boron (2p¹) and Oxygen (2p⁴) plus positive Δ_eg H at Be, N, Ne!',
  },
  {
    id: 'period3',
    label: 'Period 3 (Na → Ar)',
    elementNumbers: [11, 12, 13, 14, 15, 16, 17, 18],
    highlightNote: 'Mirrors Period 2 with IE₁ dips at Al (3p¹) and S (3p⁴); Chlorine hits peak periodic EA (−349 kJ/mol).',
  },
  {
    id: 'series3d',
    label: '3d Series (Sc → Zn)',
    elementNumbers: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
    highlightNote: 'Radius drops Sc→Cr, flattens Fe≈Co≈Ni, then rises Cu→Zn (3d¹⁰ repulsion); IE₁ peaks sharply at Zn.',
  },
  {
    id: 'group13',
    label: 'Group 13 (B → Tl)',
    elementNumbers: [5, 13, 31, 49, 81],
    highlightNote: 'FAMOUS W-SHAPED IE₁ ORDER: B > Tl > Ga > Al > In! And Radius Anomaly: r(Ga) < r(Al) (d-contraction)!',
  },
  {
    id: 'group15',
    label: 'Group 15 (N → Bi)',
    elementNumbers: [7, 15, 33, 51, 83],
    highlightNote: 'Smooth radius growth N→Bi; N uniquely shows positive Δ_eg H (+7 kJ/mol) and forms pπ–pπ N≡N triple bond.',
  },
  {
    id: 'group16',
    label: 'Group 16 (O → Po)',
    elementNumbers: [8, 16, 34, 52, 84],
    highlightNote: 'Electron Gain Enthalpy Anomaly: S > Se > Te > Po > O (Oxygen has the LEAST negative Δ_eg H in the entire group!).',
  },
  {
    id: 'group17',
    label: 'Group 17 (F → I)',
    elementNumbers: [9, 17, 35, 53],
    highlightNote: 'Electronegativity F > Cl > Br > I, yet Electron Affinity is Cl > F > Br > I and Bond Energy is Cl₂ > Br₂ > F₂ > I₂!',
  },
];

export const JEE_INORGANIC_CHAPTERS: InorganicChapter[] = [
  {
    id: 'inorg_ch1',
    number: '01',
    title: 'Periodic Classification & Periodicity',
    classLevel: 'Class 11',
    weightage: 'Very High',
    summary: 'Effective nuclear charge (Slater rules), atomic/ionic radii, ionization enthalpy anomalies, electron gain enthalpy, electronegativity, and oxide nature.',
    topics: [
      {
        id: 'inorg_t1_1',
        title: 'Slater Rules, Shielding & Contractions (d-block & 4f)',
        keyFormulaOrReaction: 'Z_eff = Z − σ   |   Shielding: s > p > d > f',
        corePoints: [
          'Poor shielding of 3d¹⁰ electrons shrinks Gallium (135 pm) below Aluminium (143 pm).',
          '14 poorly shielding 4f electrons cause Lanthanoid Contraction: 4d ≈ 5d radii (Zr ≈ Hf, Nb ≈ Ta, Mo ≈ W).',
          'Isoelectronic ions (N³⁻ > O²⁻ > F⁻ > Na⁺ > Mg²⁺ > Al³⁺): radius ∝ 1/Z.',
        ],
        whyItHappens: 'Radial distribution functions place s-orbitals closest to the nucleus (highest penetration) while diffuse d and f orbitals shield outer valence electrons poorly, causing Z_eff to surge unexpectedly.',
        jeeTrap: 'Students assume atomic radius always increases down a group — JEE repeatedly tests Ga < Al and Hf ≈ Zr.',
      },
      {
        id: 'inorg_t1_2',
        title: 'Ionization Enthalpy (IE₁, IE₂) & Electron Gain Enthalpy',
        keyFormulaOrReaction: 'Period 2 IE₁: Li < B < Be < C < O < N < F < Ne   |   EA: Cl > F > Br > I',
        corePoints: [
          'Half-filled (np³) and fully filled (ns²) configurations resist electron removal → Be > B, N > O, Mg > Al, P > S.',
          'IE₂ shifts one step right: O⁺ (2p³) > F⁺ (2p⁴) and Cr⁺ (3d⁵) > Mn⁺ (3d⁵ 4s¹)!',
          'Group 13 IE₁ W-curve: B > Tl > Ga > Al > In. Group 14: C > Si > Ge > Pb > Sn.',
        ],
        whyItHappens: 'Exchange energy stabilizes symmetric half/full subshells, while compact 2p orbitals in F, O, and N experience intense electron-electron repulsion when adding an extra electron.',
        jeeTrap: 'Watch IE₂ vs IE₁! While IE₁(N) > IE₁(O), the SECOND ionization flips: IE₂(O) > IE₂(N) because O⁺ is 2p³!',
      },
      {
        id: 'inorg_t1_3',
        title: 'Nature of Oxides & Diagonal Relationships',
        keyFormulaOrReaction: 'Amphoteric: ZnO, Al₂O₃, BeO, SnO, PbO, Cr₂O₃, V₂O₅, Ga₂O₃   |   Neutral: CO, NO, N₂O',
        corePoints: [
          'Acidic strength increases across a period and with higher oxidation state: MnO (basic) < MnO₂ (amphoteric) < Mn₂O₇ (strongly acidic).',
          'Diagonal twins (Li–Mg, Be–Al, B–Si) share nearly identical charge/radius polarizing power (φ).',
        ],
        whyItHappens: 'Higher electronegativity or higher positive oxidation state increases covalent polarization of the M–O bond, favoring proton release (acidic) over OH⁻ release (basic).',
        jeeTrap: 'Memorize the 3 neutral oxides (CO, NO, N₂O) — NO₂ and N₂O₅ are acidic, NOT neutral!',
      },
    ],
  },
  {
    id: 'inorg_ch2',
    number: '02',
    title: 'Chemical Bonding, VSEPR, MOT & Fajan Rules',
    classLevel: 'Class 11',
    weightage: 'Very High',
    summary: 'VSEPR geometry, Bent rule, Drago rule, back bonding, Fajan polarization, dipole moments, and homonuclear/heteronuclear MOT.',
    topics: [
      {
        id: 'inorg_t2_1',
        title: 'VSEPR, Bent Rule & Drago Rule',
        keyFormulaOrReaction: 'SN = ½(V + M − C + A)   |   Repulsion: lp–lp > lp–bp > bp–bp',
        corePoints: [
          'Bent Rule: More electronegative atoms prefer orbitals with LESS s-character (axial positions in TBP like PCl₃F₂ → F goes axial!).',
          'Lone pairs prefer MORE s-character (equatorial positions in SF₄, ClF₃, XeF₂).',
          'Drago Rule: Period 3+ hydrides (PH₃, H₂S, AsH₃) with EN ≤ 2.5 undergo negligible hybridization → bond angles ~90–93°!',
        ],
        whyItHappens: 'Electronegative ligands pull electron density away, so placing them in higher-energy p-rich orbitals minimizes total molecular energy while keeping s-character for lone pairs and electropositive bonds.',
        jeeTrap: 'In PCl₃F₂, both F atoms occupy axial positions (dipole moment μ = 0); in PCl₂F₃, two F are axial and one F is equatorial (μ ≠ 0)!',
      },
      {
        id: 'inorg_t2_2',
        title: 'Molecular Orbital Theory (s–p Mixing) & Bond Order',
        keyFormulaOrReaction: 'BO = ½(N_b − N_a)   |   ≤14 e⁻: π₂p < σ₂p   |   >14 e⁻: σ₂p < π₂p',
        corePoints: [
          's–p mixing pushes σ₂p_z above π₂p for B₂, C₂, N₂ → B₂ is paramagnetic (2 unpaired e⁻) and C₂ has 2 pure π bonds (0 σ bond!).',
          'O₂ (BO 2.0, paramagnetic), O₂⁺ (BO 2.5), O₂⁻ superoxide (BO 1.5), O₂²⁻ peroxide (BO 1.0, diamagnetic).',
          'CO⁺ has BO = 3.5? Careful! In CO (14 e⁻), HOMO is weakly antibonding σ*(2s) on C → removing e⁻ gives CO⁺ with slightly shorter bond (~3.5 effective BO)!',
        ],
        whyItHappens: 'Small 2s–2p energy gap in Li₂–N₂ allows σ₂s and σ₂p_z orbitals of same symmetry to mix, destabilizing σ₂p_z above π₂p_x/π₂p_y.',
        jeeTrap: 'C₂ molecule has Bond Order 2 consisting of TWO π bonds and NO σ bond (verified experimentally and asked in JEE Advanced!).',
      },
      {
        id: 'inorg_t2_3',
        title: 'Fajan Rules & Back Bonding (pπ–pπ / pπ–dπ)',
        keyFormulaOrReaction: 'Polarizing power φ ∝ q / r²   |   Lewis Acidity: BI₃ > BBr₃ > BCl₃ > BF₃',
        corePoints: [
          'Covalent character ↑ with small/high-charge cation, large/high-charge anion, and pseudo-noble-gas cation (d¹⁰ like Cu⁺, Ag⁺, Zn²⁺ > s²p⁶ like Na⁺, Ca²⁺).',
          '2pπ–2pπ back bonding from F to empty B(2p) is strongest in BF₃, quenching its Lewis acidity!',
          '2pπ–3dπ back bonding makes N(SiH₃)₃ planar (sp²) and weak base compared to pyramidal N(CH₃)₃ (sp³).',
        ],
        whyItHappens: 'Pseudo-noble-gas d¹⁰ cations shield nuclear charge poorly, distorting anion clouds far more than alkali ions of identical size (hence AgCl is covalent & insoluble while NaCl is ionic).',
        jeeTrap: 'Color intensity of silver halides (AgF white → AgCl white → AgBr pale yellow → AgI deep yellow) increases directly with covalent polarization!',
      },
    ],
  },
  {
    id: 'inorg_ch3',
    number: '03',
    title: 'Hydrogen & s-Block Elements (Groups 1 & 2)',
    classLevel: 'Class 11',
    weightage: 'High Yield',
    summary: 'H₂O₂ volume strength, alkali metals in liquid NH₃, thermal stability & solubility trends of carbonates, sulfates, and hydroxides.',
    topics: [
      {
        id: 'inorg_t3_1',
        title: 'Alkali Metals in Liquid Ammonia & Solvated Electrons',
        keyFormulaOrReaction: 'M + (x + y)NH₃ → [M(NH₃)_x]⁺ + [e(NH₃)_y]⁻ (Deep Blue, Paramagnetic)',
        corePoints: [
          'Dilute solutions are deep blue, conducting, and paramagnetic due to ammoniated electrons.',
          'Concentrated solutions (> 3 M) turn bronze-colored and DIAMAGNETIC as solvated electrons spin-pair!',
          'On standing (or Fe³⁺ catalyst), H₂ gas evolves slowly forming metal amide (MNH₂).',
        ],
        whyItHappens: 'Ammoniated electrons absorb visible red light (~1500 nm tail into red), transmitting deep blue; at high concentration they pair into spin-paired clusters giving metallic bronze luster.',
        jeeTrap: 'JEE loves asking about magnetism of CONCENTRATED Na/NH₃: it becomes DIAMAGNETIC (bronze), not paramagnetic!',
      },
      {
        id: 'inorg_t3_2',
        title: 'Thermal Stability & Solubility of s-Block Salts',
        keyFormulaOrReaction: 'Carbonate Stability: BeCO₃ < MgCO₃ < CaCO₃ < SrCO₃ < BaCO₃   |   Sulfate Solubility: BeSO₄ > MgSO₄ > CaSO₄ > SrSO₄ > BaSO₄',
        corePoints: [
          'For large polyatomic anions (CO₃²⁻, NO₃⁻, OH⁻), small polarizing cations (Be²⁺, Li⁺) distort the anion and decompose easily (BeCO₃ kept in CO₂ atmosphere!).',
          'Solubility rule: When cation & anion sizes match closely, Lattice Energy dominates (insoluble!). Huge size mismatch → Hydration dominates (soluble!).',
          'Therefore: Group 2 Hydroxides/Fluorides solubility INCREASES down the group (OH⁻ small), while Sulfates/Carbonates DECREASE down the group (SO₄²⁻ large)!',
        ],
        whyItHappens: 'ΔH_sol = ΔH_lattice + ΔH_hydration. For large SO₄²⁻, lattice energy barely changes down Group 2 while hydration energy drops steeply from Be²⁺ to Ba²⁺, driving BaSO₄ insoluble.',
        jeeTrap: 'Li₂CO₃ decomposes on heating just like MgCO₃ (diagonal relationship), whereas Na₂CO₃–Cs₂CO₃ are thermally stable!',
      },
      {
        id: 'inorg_t3_3',
        title: 'Hydrogen Peroxide (H₂O₂) & Hydrides',
        keyFormulaOrReaction: 'Volume Strength V = 11.2 × M = 5.6 × N   |   Open-Book Skew Structure (111.5° gas, 90.2° solid)',
        corePoints: [
          'H₂O₂ has non-planar open-book geometry due to lone-pair repulsion on adjacent oxygens.',
          'Acts as both oxidizing and reducing agent in acidic & basic media; oxidizes PbS (black) → PbSO₄ (white) to restore old oil paintings.',
          'Covalent hydrides split into electron-deficient (B₂H₆), electron-precise (CH₄), and electron-rich (NH₃, H₂O, HF).',
        ],
        whyItHappens: 'Hydrogen bonding in solid phase compresses the H₂O₂ dihedral angle from 111.5° (gas) to 90.2° (crystal).',
        jeeTrap: 'Remember 10 V H₂O₂ ≈ 3% w/v solution (M = 10/11.2 = 0.893 M; 0.893 × 34 = 30.3 g/L ≈ 3%).',
      },
    ],
  },
  {
    id: 'inorg_ch4',
    number: '04',
    title: 'p-Block: Groups 13 & 14 (Boron & Carbon Family)',
    classLevel: 'Class 11',
    weightage: 'High Yield',
    summary: 'Diborane 3c–2e banana bonding, boric acid, borazine, inert pair effect, silicates, silicones, and carbon allotropes.',
    topics: [
      {
        id: 'inorg_t4_1',
        title: 'Diborane (B₂H₆), Boric Acid & Borazine',
        keyFormulaOrReaction: 'B₂H₆: 4 terminal (2c–2e) + 2 bridging B–H–B (3c–2e banana bonds)   |   B(OH)₃ + H₂O ⇌ [B(OH)₄]⁻ + H⁺',
        corePoints: [
          'B₂H₆ has sp³ boron, 6 atoms coplanar (2 B + 4 terminal H), and 2 bridging H perpendicular to the plane.',
          'Symmetrical cleavage with bulky/soft bases (CO, Me₂S, NMe₃) gives 2 BH₃·L; unsymmetrical cleavage with NH₃/MeNH₂ gives [BH₂(NH₃)₂]⁺[BH₄]⁻.',
          'Heating B₂H₆ + NH₃ (1:2) yields Borazine (B₃N₃H₆, inorganic benzene) — MORE reactive than benzene toward HCl addition because B–N bonds are polar!',
          'Orthoboric acid H₃BO₃ is a WEAK MONOBASIC LEWIS ACID (accepts OH⁻ from water, does NOT donate its own H⁺).',
        ],
        whyItHappens: 'Boron lacks valence electrons for a classical 2c–2e ethane-like structure, so two sp³ hybrids share a single hydrogen 1s orbital across three centers.',
        jeeTrap: 'Boric acid is MONOBASIC (n-factor = 1), NOT tribasic — cis-diols (mannitol/glycerol) chelate [B(OH)₄]⁻ to make it titratable with NaOH!',
      },
      {
        id: 'inorg_t4_2',
        title: 'Inert Pair Effect, Silicates & Silicones',
        keyFormulaOrReaction: 'Stability: Al³⁺ > Ga³⁺ > In³⁺ > Tl³⁺  &  Tl⁺ >> Tl³⁺   |   Ge⁴⁺ > Sn⁴⁺ > Pb⁴⁺  &  Pb²⁺ > Pb⁴⁺',
        corePoints: [
          'TlI₃ is actually Tl⁺(I₃⁻) (thallium(I) triiodide), NOT Tl³⁺(I⁻)₃!',
          'Silicates built from [SiO₄]⁴⁻ tetrahedra: Ortho (0 shared O), Pyro [Si₂O₇]⁶⁻ (1), Cyclic/Single Chain [SiO₃²⁻]_n (2), Double Chain [Si₄O₁₁⁶⁻]_n (2.5), Sheet [Si₂O₅²⁻]_n (3), 3D Quartz SiO₂ (4).',
          'Silicones (R₂SiO)_n are water-repellent polymers; R₃SiCl acts as chain terminator while RSiCl₃ creates cross-linking.',
        ],
        whyItHappens: 'Poor shielding by 4f¹⁴ and 5d¹⁰ electrons plus relativistic stabilization pull the 6s² pair tightly to the nucleus in Tl, Pb, and Bi, making them reluctant to unpair.',
        jeeTrap: 'CO₂ is a discrete linear gas (strong 2pπ–2pπ bonds), whereas SiO₂ is a 3D covalent network solid because large 3p orbitals of Si overlap poorly laterally with O(2p).',
      },
    ],
  },
  {
    id: 'inorg_ch5',
    number: '05',
    title: 'p-Block: Groups 15 & 16 (Pnictogens & Chalcogens)',
    classLevel: 'Class 12',
    weightage: 'Very High',
    summary: 'Oxoacids of P and S, allotropes of phosphorus, Ostwald/Contact processes, nitrogen oxides, peroxoacids, and ozone.',
    topics: [
      {
        id: 'inorg_t5_1',
        title: 'Oxoacids of Phosphorus & Allotropes',
        keyFormulaOrReaction: 'H₃PO₂ (basicity 1, 2 P–H) · H₃PO₃ (basicity 2, 1 P–H) · H₃PO₄ (basicity 3, 0 P–H)',
        corePoints: [
          'Every phosphorus oxoacid has at least one P=O and one P–OH bond; only H attached to O (P–OH) is ionizable!',
          'P–H bonds confer strong reducing character (H₃PO₂ reduces AgNO₃ → Ag mirror!).',
          'White P₄ (60° angle strain, tetrahedral, chemiluminescent, soluble in CS₂) > Red P (polymeric) > Black P (most stable, layered).',
          'Solid PCl₅ exists as ionic [PCl₄]⁺ (tetrahedral, sp³) + [PCl₆]⁻ (octahedral, sp³d²), while solid PBr₅ is [PBr₄]⁺Br⁻!',
        ],
        whyItHappens: 'P–H bonds are nearly non-polar (EN of P ≈ H ≈ 2.2), so H bonded directly to P cannot ionize as H⁺ in water, while donating hydride-like reducing electrons.',
        jeeTrap: 'NaH₂PO₂ is a NORMAL salt (not an acid salt!) because the remaining two H atoms are bonded to P, not O.',
      },
      {
        id: 'inorg_t5_2',
        title: 'Oxoacids of Sulfur, Peroxo Bonds & Marshall Acid',
        keyFormulaOrReaction: 'Caro Acid H₂SO₅ (1 O–O, S = +6)   |   Marshall Acid H₂S₂O₈ (1 O–O, S = +6)   |   Oleum H₂S₂O₇ (1 S–O–S)',
        corePoints: [
          'Calculated oxidation state > +6 (+8 in H₂SO₅, +7 in H₂S₂O₈) ALWAYS signals a peroxide –O–O– linkage (actual S = +6)!',
          'H₂S₂O₆ (dithionic) & H₂S₄O₆ (tetrathionic) contain direct S–S bonds; H₂S₂O₇ (pyrosulfuric) has S–O–S.',
          'O₃ is angular (117°, BO = 1.5, diamagnetic) and quantitatively estimated via KI → I₂ titration with hypo (Na₂S₂O₃).',
        ],
        whyItHappens: 'Sulfur has only 6 valence electrons, so its maximum oxidation state cannot exceed +6; excess oxygens pair into –O–O– peroxo bridges (O = −1).',
        jeeTrap: 'In tetrathionate S₄O₆²⁻, the average OS is +2.5, but actual states are +5, 0, 0, +5 (two terminal +5 S and two bridging 0 S)!',
      },
    ],
  },
  {
    id: 'inorg_ch6',
    number: '06',
    title: 'p-Block: Groups 17 & 18 (Halogens & Noble Gases)',
    classLevel: 'Class 12',
    weightage: 'Very High',
    summary: 'Halogen disproportionation, oxoacids of chlorine, interhalogens, bleaching powder, and complete Xenon fluoride/oxide hydrolysis.',
    topics: [
      {
        id: 'inorg_t6_1',
        title: 'Halogen Reactions, Oxoacids & Interhalogens',
        keyFormulaOrReaction: 'Cold dil. NaOH + Cl₂ → NaCl + NaOCl   |   Hot conc. NaOH + Cl₂ → 5NaCl + NaClO₃',
        corePoints: [
          'Acidic strength & thermal stability: HOCl < HClO₂ < HClO₃ < HClO₄ (more resonant =O stabilizes conjugate base); Oxidizing power is REVERSE (HOCl > HClO₄)!',
          'Interhalogens (XX′, XX′₃, XX′₅, XX′₇) are ALWAYS more reactive than X₂ (except F₂) because polar X–X′ bonds are weaker than X–X.',
          'Bleaching powder Ca(OCl)₂·CaCl₂·Ca(OH)₂·2H₂O contains Cl in BOTH −1 and +1 oxidation states!',
        ],
        whyItHappens: 'In ClO₄⁻, negative charge delocalizes across four oxygens equally, making HClO₄ the strongest mineral oxoacid and kinetically the least eager to release oxygen.',
        jeeTrap: 'F₂ NEVER disproportionates with NaOH! Cold dil. NaOH + F₂ gives OF₂ + NaF; hot conc. gives O₂ + NaF.',
      },
      {
        id: 'inorg_t6_2',
        title: 'Xenon Fluorides, Hydrolysis & VSEPR Shapes',
        keyFormulaOrReaction: 'XeF₂ (Linear) · XeF₄ (Sq. Planar) · XeF₆ (Distorted Octahedral) · XeO₃ (Pyramidal) · XeOF₄ (Sq. Pyramidal)',
        corePoints: [
          'XeF₂ + 2H₂O → 2Xe + 4HF + O₂ (redox hydrolysis).',
          '6XeF₄ + 12H₂O → 4Xe + 2XeO₃ + 24HF + 3O₂ (disproportionation: Xe⁺⁴ → Xe⁰ + Xe⁺⁶!).',
          'XeF₆ + H₂O → XeOF₄ + 2HF (partial) → XeO₂F₂ → XeO₃ (complete — non-redox, Xe stays +6 throughout!).',
          'XeF₆ acts as F⁻ donor with SbF₅ ([XeF₅]⁺[SbF₆]⁻) and F⁻ acceptor with CsF (Cs⁺[XeF₇]⁻)!',
        ],
        whyItHappens: 'XeF₆ has 6 bond pairs + 1 stereochemically active lone pair (sp³d³) distorting the octahedron; complete hydrolysis replaces every two F⁻ with one O²⁻ without changing +6 oxidation state.',
        jeeTrap: 'ONLY XeF₆ hydrolysis is non-redox! Both XeF₂ and XeF₄ evolve O₂ gas on complete hydrolysis!',
      },
    ],
  },
  {
    id: 'inorg_ch7',
    number: '07',
    title: 'd- & f-Block Elements (Transition & Inner Transition)',
    classLevel: 'Class 12',
    weightage: 'Very High',
    summary: 'Electronic anomalies, E° electrode potentials, KMnO₄ & K₂Cr₂O₇ redox chemistry, magnetic moments, and lanthanoid/actinoid chemistry.',
    topics: [
      {
        id: 'inorg_t7_1',
        title: 'KMnO₄ & K₂Cr₂O₇ Oxidizing Equilibria & Chromate Shift',
        keyFormulaOrReaction: '2CrO₄²⁻ (Yellow) + 2H⁺ ⇌ Cr₂O₇²⁻ (Orange) + H₂O   |   MnO₄⁻ n-factor: 5 (acid), 3 (neutral), 1 (alkaline)',
        corePoints: [
          'Acidic MnO₄⁻ (violet) → Mn²⁺ (colorless, ΔOS = 5); Neutral/faintly alkaline → MnO₂ (brown ppt, ΔOS = 3); Strongly alkaline → MnO₄²⁻ (green, ΔOS = 1).',
          'Deep purple color of MnO₄⁻ (d⁰) and orange of Cr₂O₇²⁻ (d⁰) arise from Ligand-to-Metal Charge Transfer (LMCT), NOT d–d transitions!',
          'Cr₂O₇²⁻ + H₂O₂ (acidic, ether) forms deep blue butterfly peroxide CrO₅ (Cr = +6, two peroxo bridges)!',
        ],
        whyItHappens: 'Though Mn(VII) and Cr(VI) have zero d-electrons, filled O(2p) orbitals transfer charge into empty low-lying metal 3d orbitals upon absorbing visible photons (Laporte-allowed → intense color!).',
        jeeTrap: 'In neutral/weakly alkaline medium, KMnO₄ oxidizes I⁻ all the way to IO₃⁻ (iodate), whereas in acidic medium I⁻ oxidizes only to I₂!',
      },
      {
        id: 'inorg_t7_2',
        title: 'Electrode Potentials E°, Lanthanoids & Actinoids',
        keyFormulaOrReaction: 'E°(Cu²⁺/Cu) = +0.34 V   |   Basicity: La(OH)₃ > ... > Lu(OH)₃',
        corePoints: [
          'Cu is the only 3d metal with positive E°(M²⁺/M) because high atomization + IE₂ enthalpies aren’t compensated by Cu²⁺ hydration.',
          'Cr²⁺ (d⁴) is a strong reducing agent because Cr³⁺ attains half-filled t₂g³ stability in water!',
          'Lanthanoids: Ce⁴⁺ (4f⁰) is a strong oxidizer; Eu²⁺ (4f⁷) and Yb²⁺ (4f¹⁴) are strong reducers.',
          'Actinoids show wider oxidation states (+3 to +7) and STRONGER contraction than lanthanoids because 5f shields even worse than 4f.',
        ],
        whyItHappens: 'Smaller Lu³⁺ ion polarizes OH⁻ more strongly (Fajan rule), increasing covalent character and making Lu(OH)₃ the weakest base in the lanthanoid series.',
        jeeTrap: 'Color of lanthanoid ions with f^n and f^(14−n) electrons is often identical (e.g., Sm³⁺ f⁵ and Dy³⁺ f⁹ are both yellow), while La³⁺(f⁰), Gd³⁺(f⁷), Lu³⁺(f¹⁴) are colorless!',
      },
    ],
  },
  {
    id: 'inorg_ch8',
    number: '08',
    title: 'Coordination Compounds (VBT, CFT, Isomerism & Carbonyls)',
    classLevel: 'Class 12',
    weightage: 'Very High',
    summary: 'Werner theory, IUPAC naming, CFT splitting (Δo, Δt), spectrochemical series, CFSE, Jahn-Teller distortion, synergic bonding, and stereoisomerism.',
    topics: [
      {
        id: 'inorg_t8_1',
        title: 'Crystal Field Theory (CFT), CFSE & Spin States',
        keyFormulaOrReaction: 'CFSE (Oct) = (−0.4·n_t2g + 0.6·n_eg)Δ_o + mP   |   Δ_t = (4/9)Δ_o',
        corePoints: [
          'Octahedral splits into lower t₂g (d_xy, d_yz, d_zx) and upper e_g (d_x²−y², d_z²); Tetrahedral inverts to lower e and upper t₂ (ALWAYS high-spin because Δ_t < P!).',
          'For d⁴–d⁷ octahedral: strong-field ligands (Δ_o > P) pair in t₂g (low-spin, inner orbital d²sp³); weak-field (Δ_o < P) stay high-spin (outer sp³d²).',
          'Special Co³⁺ (d⁶) exception: Even moderate-field H₂O and C₂O₄²⁻ act as STRONG-field ligands with Co³⁺ → [Co(H₂O)₆]³⁺ and [Co(ox)₃]³⁻ are DIAMAGNETIC low-spin!',
        ],
        whyItHappens: 'Higher +3 charge on Co³⁺ pulls ligands closer, boosting Δ_o above pairing energy P even for oxygen-donor ligands (only F⁻ leaves [CoF₆]³⁻ paramagnetic high-spin!).',
        jeeTrap: '4d and 5d metal complexes (e.g. Pt²⁺, Pd²⁺, Rh³⁺) are ALWAYS low-spin / square-planar (for d⁸) regardless of ligand strength because 4d/5d orbitals have 30–50% larger Δ!',
      },
      {
        id: 'inorg_t8_2',
        title: 'Synergic Bonding in Metal Carbonyls & Isomerism',
        keyFormulaOrReaction: 'M ← :CO (σ donation)  +  M(dπ) → CO(π*) (back-bonding)   |   ν(CO) order: [Mn(CO)₆]⁺ > [Cr(CO)₆] > [V(CO)₆]⁻',
        corePoints: [
          'More negative charge on the metal pushes more dπ electron density into CO π* antibonding orbital → strengthens M–C bond, WEAKENS & LENGTHENS C–O bond!',
          'Geometrical isomerism: [Ma₂b₂] square planar (2 GI, e.g. Cisplatin), [Ma₄b₂] (2 GI), [Ma₃b₃] (fac/mer — 2 GI, optically inactive!).',
          'Optical isomerism: [M(AA)₃] (d/l pair, 0 GI), cis-[M(AA)₂a₂] (optically active!), trans-[M(AA)₂a₂] (has σ-plane → optically inactive!).',
        ],
        whyItHappens: 'Populating CO’s π* LUMO lowers C–O bond order below 3 while creating partial M=C double-bond character (synergic mutual reinforcement).',
        jeeTrap: 'All tetrahedral [Mabcd] complexes are optically active, whereas square-planar [Mabcd] has 3 geometrical isomers and ZERO optical isomers (molecular plane is a symmetry plane)!',
      },
    ],
  },
  {
    id: 'inorg_ch9',
    number: '09',
    title: 'Metallurgy & Principles of Metal Extraction',
    classLevel: 'Class 12',
    weightage: 'Scoring',
    summary: 'Concentration, Ellingham diagrams, smelting & self-reduction, Hall-Héroult Al extraction, MacArthur-Forrest cyanide leaching, and zone/vapor refining.',
    topics: [
      {
        id: 'inorg_t9_1',
        title: 'Ellingham Diagrams & Thermodynamic Reduction',
        keyFormulaOrReaction: 'ΔG° = ΔH° − TΔS°   |   C + ½O₂ → CO (Negative Slope!)',
        corePoints: [
          'Any metal line lying BELOW another metal oxide line can reduce it (ΔG°_net < 0); e.g., Al reduces Cr₂O₃ (Goldschmidt thermite).',
          'C → CO has a NEGATIVE slope (ΔS > 0: 1 mol O₂ → 2 mol CO), cutting below almost every metal oxide at high temperatures!',
          'Below 983 K (710 °C), CO is the better reductant in the blast furnace; above 983 K, coke (C) dominates.',
        ],
        whyItHappens: 'Most metal oxidations consume O₂ gas (ΔS° < 0 → positive slope), whereas 2C(s) + O₂(g) → 2CO(g) increases gas moles (ΔS° > 0 → downward slope).',
        jeeTrap: 'C + O₂ → CO₂ has nearly ZERO slope (1 mol O₂ → 1 mol CO₂, ΔS ≈ 0), intersecting C→CO at 983 K!',
      },
      {
        id: 'inorg_t9_2',
        title: 'Key Extraction Processes & Refining Methods',
        keyFormulaOrReaction: 'Mond (Ni): Ni(CO)₄   |   van Arkel (Zr, Ti): ZrI₄   |   Cyanide (Ag, Au): [M(CN)₂]⁻ + Zn',
        corePoints: [
          'Froth flotation for sulfide ores uses Pine oil (frother), Xanthate (collector), and NaCN (depressant: selectively prevents ZnS from floating in ZnS + PbS!).',
          'Self-reduction (auto-reduction) works for Cu₂S, PbS, and HgS (no external carbon required!).',
          'Hall-Héroult (Al): Cryolite (Na₃AlF₆) + CaF₂ lowers Al₂O₃ MP from 2300 K to 1140 K and increases conductivity.',
          'Zone refining gives ultra-pure semiconductors (Si, Ge, Ga, B, In) based on higher impurity solubility in the melt.',
        ],
        whyItHappens: 'NaCN reacts selectively with ZnS to form water-soluble complex Na₂[Zn(CN)₄], preventing ZnS from attaching to froth bubbles while PbS floats cleanly.',
        jeeTrap: 'Blister copper gets its name from escaping SO₂ bubbles during solidification of 2Cu₂O + Cu₂S → 6Cu + SO₂!',
      },
    ],
  },
  {
    id: 'inorg_ch10',
    number: '10',
    title: 'Qualitative Salt Analysis (Cation & Anion Detection)',
    classLevel: 'Class 12',
    weightage: 'Very High',
    summary: 'Complete cation precipitation Groups 0–VI, common ion effect with K_sp, confirmatory anion tests (chromyl chloride, brown ring), and flame/bead colors.',
    topics: [
      {
        id: 'inorg_t10_1',
        title: 'Cation Group Precipitation & K_sp Common Ion Control',
        keyFormulaOrReaction: 'Gr I: dil. HCl · Gr II: H₂S + HCl · Gr III: NH₄OH + NH₄Cl · Gr IV: H₂S + NH₄OH · Gr V: (NH₄)₂CO₃',
        corePoints: [
          'Group II (Cu²⁺, Pb²⁺, Bi³⁺, Cd²⁺, As³⁺) sulfides have ultra-low K_sp → dilute HCl suppresses H₂S ionization so Group IV (Zn²⁺, Mn²⁺, Co²⁺, Ni²⁺) does NOT precipitate early!',
          'Group III (Fe³⁺, Al³⁺, Cr³⁺) uses NH₄Cl to suppress OH⁻ via common ion effect so Mg(OH)₂ stays in solution.',
          'Group 0 (NH₄⁺): Nessler reagent (alkaline K₂[HgI₄]) gives brown precipitate of iodide of Millon base [H₂N–Hg–O–Hg–I].',
        ],
        whyItHappens: 'Controlling [S²⁻] or [OH⁻] with a common-ion buffer lets the ionic product exceed K_sp strictly for one target group at a time.',
        jeeTrap: 'Before Group III, ALWAYS boil with conc. HNO₃ to oxidize Fe²⁺ → Fe³⁺ because Fe(OH)₂ has higher K_sp and precipitates incompletely!',
      },
      {
        id: 'inorg_t10_2',
        title: 'Confirmatory Anion Tests (Chromyl Chloride & Brown Ring)',
        keyFormulaOrReaction: '4Cl⁻ + Cr₂O₇²⁻ + 6H⁺ → 2CrO₂Cl₂(red vapors) + 3H₂O   |   [Fe(H₂O)₅(NO)]²⁺ (Brown Ring)',
        corePoints: [
          'Chromyl Chloride test gives red CrO₂Cl₂ vapors ONLY for ionic chlorides — covalent chlorides (HgCl₂, AgCl, PbCl₂, SnCl₄) FAIL this test!',
          'Brown Ring complex [Fe(H₂O)₅(NO)]²⁺ has Iron in +1 oxidation state (Fe⁺ with NO⁺, 3 unpaired e⁻, μ = 3.87 BM)!',
          'Nitrite (NO₂⁻) gives brown fumes with dil. H₂SO₄; Nitrate (NO₃⁻) requires conc. H₂SO₄ + Cu turnings.',
        ],
        whyItHappens: 'NO transfers one electron to Fe²⁺ inside the brown ring complex, converting it to high-spin Fe(I) (3d⁷ → 3 unpaired electrons) coordinated to nitrosonium NO⁺.',
        jeeTrap: 'JEE Advanced classic: Oxidation state of Fe in the brown ring complex [Fe(H₂O)₅NO]SO₄ is +1 (NOT +2!), with 3 unpaired electrons!',
      },
    ],
  },
  {
    id: 'inorg_ch11',
    number: '11',
    title: 'Inorganic Redox, Equivalent Weight & Analytical Titrations',
    classLevel: 'Class 11',
    weightage: 'Scoring',
    summary: 'Disproportionation n-factor, iodometry vs iodimetry, back titrations, and water hardness calculations.',
    topics: [
      {
        id: 'inorg_t11_1',
        title: 'Disproportionation n-Factor & Iodometric Titrations',
        keyFormulaOrReaction: '1 / n_total = 1 / n_ox + 1 / n_red   |   I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻',
        corePoints: [
          'In disproportionation (e.g., 3Cl₂ + 6OH⁻ → 5Cl⁻ + ClO₃⁻ + 3H₂O), n_ox = 10, n_red = 2 → n_total = (10×2)/(10+2) = 5/3!',
          'Iodimetry: direct titration with standard I₂. Iodometry: oxidizer (Cu²⁺, Cr₂O₇²⁻, MnO₄⁻, ClO⁻) liberates I₂ from excess KI, then titrated with Na₂S₂O₃.',
          '2Cu²⁺ + 4I⁻ → Cu₂I₂(white ppt) + I₂: Cu²⁺ acts as 1-electron oxidizer (n-factor = 1).',
        ],
        whyItHappens: 'The reciprocal harmonic formula accounts for the fraction of reactant molecules undergoing oxidation vs reduction in the same reaction.',
        jeeTrap: 'In iodometric estimation of CuSO₄, starch indicator must be added ONLY near the end point (pale yellow), otherwise starch-I₂ complex becomes irreversible!',
      },
    ],
  },
];

export const JEE_INORGANIC_EXCEPTIONS: InorganicException[] = [
  {
    id: 'exc_ie_be_b',
    title: 'Ionization Enthalpy: Be > B and N > O',
    category: 'Periodic Trends',
    expected: 'Li < Be < B < C < N < O < F < Ne',
    actual: 'Li < B < Be < C < O < N < F < Ne',
    reason: 'Be (2s²) has a fully filled penetrating s-subshell whereas B loses a shielded 2p¹ electron. N (2p³) has symmetric half-filled exchange stability, whereas O (2p⁴) gains relief from spin-pairing repulsion upon ionization.',
    jeeTrap: 'For SECOND ionization enthalpy (IE₂), the order FLIPS to O⁺ (2p³) > N⁺ (2p²) and B⁺ (2s²) > C⁺ (2p¹)!',
    elementsInvolved: ['Be', 'B', 'N', 'O'],
  },
  {
    id: 'exc_ea_cl_f',
    title: 'Electron Gain Enthalpy: Cl > F and S > O',
    category: 'Periodic Trends',
    expected: 'F > Cl > Br > I   and   O > S > Se > Te',
    actual: 'Cl (−349) > F (−328) > Br > I   |   S (−200) > Se > Te > Po > O (−141)',
    reason: 'Period 2 atoms (F, O) have ultra-compact 2p orbitals; adding an electron causes strong inter-electronic repulsion that offsets their high nuclear attraction. Period 3 (Cl, S) 3p orbitals are spacious.',
    jeeTrap: 'Oxygen actually has the LEAST negative electron gain enthalpy in the ENTIRE Group 16 (even less than Polonium)!',
    elementsInvolved: ['F', 'Cl', 'O', 'S'],
  },
  {
    id: 'exc_gr13_radius',
    title: 'Group 13 Atomic Radius & W-Shaped IE₁',
    category: 'Periodic Trends',
    expected: 'Radius: B < Al < Ga < In < Tl   |   IE₁: B > Al > Ga > In > Tl',
    actual: 'Radius: B (88) < Ga (135) < Al (143) < In < Tl   |   IE₁: B > Tl > Ga > Al > In',
    reason: 'Before Ga, 10 poorly shielding 3d electrons enter (d-block contraction), pulling Ga’s outer shell tighter than Al. Before Tl, 14 poorly shielding 4f electrons enter (lanthanoid contraction), making IE₁(Tl) spike above Ga, Al, and In!',
    jeeTrap: 'One of the highest-frequency JEE Main/Adv questions: remember the mnemonic "B > Tl > Ga > Al > In" for Group 13 IE₁!',
    elementsInvolved: ['B', 'Al', 'Ga', 'In', 'Tl'],
  },
  {
    id: 'exc_gr14_ie',
    title: 'Group 14 Ionization Enthalpy: Pb > Sn',
    category: 'Periodic Trends',
    expected: 'C > Si > Ge > Sn > Pb',
    actual: 'C > Si > Ge > Pb (716) > Sn (709 kJ/mol)',
    reason: 'Insertion of 14 poorly shielding 4f electrons before Lead causes lanthanoid contraction, increasing Z_eff on Pb’s 6p valence electrons above Tin.',
    jeeTrap: 'Atomic radius of Pb (146 pm) is still slightly larger than Sn (140 pm), yet IE₁ of Pb is HIGHER than Sn!',
    elementsInvolved: ['Sn', 'Pb'],
  },
  {
    id: 'exc_zr_hf',
    title: '4d & 5d Chemical Twins: Zr ≈ Hf, Nb ≈ Ta',
    category: 'd & f-Block',
    expected: '5d metals (Hf, Ta, W) should be much larger than 4d metals (Zr, Nb, Mo)',
    actual: 'r(Zr) = 160 pm ≈ r(Hf) = 159 pm  (nearly identical!)',
    reason: 'The 14 intervening 4f lanthanoid elements shield the nuclear charge so poorly that the expected shell-size jump from 4d to 5d is completely cancelled (Lanthanoid Contraction).',
    jeeTrap: 'Exception to the twin rule: Group 3 (Sc < Y < La) does NOT show lanthanoid contraction because 4f starts AFTER Lanthanum!',
    elementsInvolved: ['Zr', 'Hf', 'La'],
  },
  {
    id: 'exc_pd_config',
    title: 'Electronic Configuration Anomalies: Cr, Cu & Palladium (4d¹⁰ 5s⁰)',
    category: 'Electronic Config',
    expected: 'Cr: 3d⁴4s² · Cu: 3d⁹4s² · Pd: 4d⁸5s²',
    actual: 'Cr: 3d⁵4s¹ · Cu: 3d¹⁰4s¹ · Pd: [Kr] 4d¹⁰ 5s⁰ (ZERO 5s electrons!)',
    reason: 'Symmetrical exchange energy and near-degeneracy of (n−1)d and ns orbitals favor half/fully filled d shells. In Palladium, BOTH 5s electrons drop into 4d¹⁰!',
    jeeTrap: 'Pd is the ONLY element in the entire periodic table with ZERO outer s-electrons in its ground state!',
    elementsInvolved: ['Cr', 'Cu', 'Pd', 'Mo', 'Ag', 'Pt', 'Au'],
  },
  {
    id: 'exc_gd_config',
    title: 'Lanthanoid Configurations: La, Ce, Gd, Lu (5d¹ Occupants)',
    category: 'Electronic Config',
    expected: 'All lanthanoids follow [Xe] 4f^n 6s²',
    actual: 'La (4f⁰5d¹), Ce (4f¹5d¹), Gd (4f⁷5d¹), Lu (4f¹⁴5d¹)',
    reason: 'Empty (4f⁰), half-filled (4f⁷ in Gd), and completely filled (4f¹⁴ in Lu) exchange stability makes placing an electron in 5d¹ energetically favorable.',
    jeeTrap: 'In JEE questions asking "which lanthanoid has 5d¹ in ground state", remember ONLY Ce, Gd, and Lu (plus d-block La)!',
    elementsInvolved: ['La', 'Ce', 'Gd', 'Lu'],
  },
  {
    id: 'exc_bde_halogens',
    title: 'Halogen Bond Dissociation Energy: Cl₂ > Br₂ > F₂ > I₂',
    category: 'Bonding & VSEPR',
    expected: 'F₂ > Cl₂ > Br₂ > I₂ (shorter bond should be stronger)',
    actual: 'Cl₂ (243) > Br₂ (193) > F₂ (159) > I₂ (151 kJ/mol)',
    reason: 'In tiny F–F (1.43 Å), the six non-bonding lone pairs on adjacent fluorines sit dangerously close, creating huge lone-pair–lone-pair repulsion that weakens the single bond.',
    jeeTrap: 'For the same reason, O–O single bond in H₂O₂ is weaker than S–S, and N–N single bond in N₂H₄ is weaker than P–P!',
    elementsInvolved: ['F', 'Cl', 'Br', 'I'],
  },
  {
    id: 'exc_bf3_acidity',
    title: 'Lewis Acid Strength of Boron Halides: BI₃ > BBr₃ > BCl₃ > BF₃',
    category: 's & p-Block',
    expected: 'BF₃ > BCl₃ > BBr₃ > BI₃ (highest EN of F should make B most electron-deficient)',
    actual: 'BI₃ > BBr₃ > BCl₃ > BF₃',
    reason: 'Filled 2p orbital of Fluorine matches Boron’s vacant 2p orbital perfectly in size and energy, donating strong 2pπ–2pπ back-bonding density that fills Boron’s octet internally. Large 5p of Iodine overlaps poorly.',
    jeeTrap: 'Back-bonding also shortens B–F bond length in BF₃ relative to tetrahedral [BF₄]⁻ (where back-bonding vanishes!).',
    elementsInvolved: ['B', 'F', 'Cl', 'Br', 'I'],
  },
  {
    id: 'exc_trisilylamine',
    title: 'Planar Trisilylamine N(SiH₃)₃ vs Pyramidal Trimethylamine N(CH₃)₃',
    category: 'Bonding & VSEPR',
    expected: 'Both should be sp³ pyramidal (3 bp + 1 lp) with similar basicity',
    actual: 'N(SiH₃)₃ is sp² PLANAR (120°) and a much weaker base than pyramidal N(CH₃)₃ (108°)',
    reason: 'Nitrogen’s lone pair delocalizes into vacant 3d orbitals of Silicon via 2pπ–3dπ back-bonding, turning N sp² planar and making its lone pair unavailable for protonation. Carbon has no vacant 2d orbitals.',
    jeeTrap: 'Same pπ–dπ effect makes (SiH₃)₂O have a much wider angle (~144°) than (CH₃)₂O (111°)!',
    elementsInvolved: ['N', 'Si', 'C'],
  },
  {
    id: 'exc_drago_hydrides',
    title: 'Sharp Bond Angle Drop: NH₃ (107°) → PH₃ (93.6°)',
    category: 'Bonding & VSEPR',
    expected: 'PH₃, AsH₃, SbH₃ should be ~105–107° like sp³ NH₃',
    actual: 'NH₃ (107.8°) >> PH₃ (93.6°) > AsH₃ (91.8°) > SbH₃ (91.3°)',
    reason: 'Drago’s Rule: In Period 3+ central atoms with lone pairs and low-EN ligands (H), the large s–p energy gap prevents hybridization — bonding uses almost pure orthogonal p-orbitals (~90°) while the lone pair sits in a spherical s-orbital!',
    jeeTrap: 'Because PH₃’s lone pair sits in a non-directional s-orbital, PH₃ is a MUCH weaker base than NH₃ and doesn’t form H-bonds!',
    elementsInvolved: ['N', 'P', 'As', 'Sb'],
  },
  {
    id: 'exc_li_reductant',
    title: 'Strongest Reducing Agent in Aqueous Solution: Lithium (Not Cesium!)',
    category: 's & p-Block',
    expected: 'Cs > Rb > K > Na > Li (since Cs has lowest IE₁ = 376 kJ/mol)',
    actual: 'Li (E° = −3.05 V) > K (−2.93) ≈ Rb ≈ Cs (−2.92) > Na (−2.71 V)',
    reason: 'Although Li has the highest IE₁ among alkali metals, the tiny Li⁺ ion has an enormous exothermic hydration enthalpy (−506 kJ/mol) in water that more than compensates for its ionization cost.',
    jeeTrap: 'In the GAS PHASE (no hydration!), Cesium IS the strongest reducing agent; Lithium wins ONLY in aqueous solution!',
    elementsInvolved: ['Li', 'Na', 'K', 'Cs'],
  },
  {
    id: 'exc_k_density',
    title: 'Alkali Metal Density Anomaly: Density(K) < Density(Na)',
    category: 's & p-Block',
    expected: 'Li < Na < K < Rb < Cs (monotonically increasing down group)',
    actual: 'Li (0.53) < K (0.86) < Na (0.97) < Rb (1.53) < Cs (1.90 g/cm³)',
    reason: 'In Potassium, the presence of vacant 3d orbitals causes an unusually sharp jump in atomic volume that outweighs the atomic mass increase from Na to K.',
    jeeTrap: 'Similar density dip occurs in Group 2: Ca (1.55) < Mg (1.74) < Be (1.85) < Sr < Ba!',
    elementsInvolved: ['Na', 'K', 'Ca', 'Mg'],
  },
  {
    id: 'exc_hydride_bp',
    title: 'Boiling Point Anomalies of Hydrides (Groups 15, 16, 17)',
    category: 'Bonding & VSEPR',
    expected: 'Boiling point should increase smoothly with molar mass down each group',
    actual: 'H₂O > H₂Te > H₂Se > H₂S  |  HF > HI > HBr > HCl  |  SbH₃ > NH₃ > AsH₃ > PH₃',
    reason: 'Strong intermolecular H-bonding elevates H₂O, HF, and NH₃. H₂O forms 4 H-bonds/molecule (highest BP: 100 °C). For NH₃, weak H-bonds lose out to massive London dispersion forces in heavy SbH₃!',
    jeeTrap: 'Students blindly put NH₃ at the top of Group 15! Actual BP order: BiH₃ > SbH₃ > NH₃ > AsH₃ > PH₃!',
    elementsInvolved: ['O', 'F', 'N', 'Sb'],
  },
  {
    id: 'exc_cu_electrode',
    title: 'Unique Positive Electrode Potential in 3d Series: E°(Cu²⁺/Cu) = +0.34 V',
    category: 'd & f-Block',
    expected: 'All 3d metals should have negative E°(M²⁺/M) and liberate H₂ from dilute acids',
    actual: 'Cu is the ONLY 3d metal with positive E° (+0.34 V) — does NOT liberate H₂ from dil. HCl/H₂SO₄!',
    reason: 'Copper has a very high enthalpy of atomization and high sum (IE₁ + IE₂) because IE₂ breaks the stable 3d¹⁰ core; Cu²⁺ hydration energy fails to balance it.',
    jeeTrap: 'Cu DOES dissolve in oxidizing acids (HNO₃ and hot conc. H₂SO₄) by reducing the acid to NO/NO₂ or SO₂ (not H₂)!',
    elementsInvolved: ['Cu'],
  },
  {
    id: 'exc_mn_fe_redox',
    title: 'E°(M³⁺/M²⁺) Jump at Mn (+1.57 V) vs Dip at Fe (+0.77 V)',
    category: 'd & f-Block',
    expected: 'E°(M³⁺/M²⁺) should increase smoothly across Sc → Zn',
    actual: 'Mn³⁺/Mn²⁺ (+1.57 V, huge oxidizer) >> Fe³⁺/Fe²⁺ (+0.77 V, moderate) << Co³⁺/Co²⁺ (+1.97 V)',
    reason: 'Reducing Mn³⁺ (d⁴) → Mn²⁺ (d⁵) GAINS half-filled d⁵ stability (highly favorable, +1.57 V). Conversely, Fe³⁺ is ALREADY half-filled d⁵, so it resists reduction to Fe²⁺ (d⁶)!',
    jeeTrap: 'Likewise, Cr²⁺ (d⁴) is a strong REDUCER in water because Cr³⁺ achieves half-filled octahedral t₂g³ stability!',
    elementsInvolved: ['Cr', 'Mn', 'Fe', 'Co'],
  },
  {
    id: 'exc_inert_pair_tli3',
    title: 'Thallium Triiodide (TlI₃) is Actually Tl⁺(I₃⁻), Not Tl³⁺!',
    category: 's & p-Block',
    expected: 'TlI₃ should contain Tl³⁺ and three I⁻ ions',
    actual: 'TlI₃ is an ionic salt of Tl⁺ and linear triiodide anion (I₃⁻) — isomorphous with CsI₃!',
    reason: 'Due to the strong inert pair effect, Tl³⁺ is such a powerful oxidizer that it immediately oxidizes I⁻ to I₂ (forming I₃⁻) while reducing itself to stable Tl⁺.',
    jeeTrap: 'Similarly, PbI₄ does NOT exist because Pb⁴⁺ oxidizes I⁻ → I₂ + PbI₂; and CuI₂ decomposes instantly to Cu₂I₂ + I₂!',
    elementsInvolved: ['Tl', 'Pb', 'I'],
  },
  {
    id: 'exc_o2_b2_mot',
    title: 'Paramagnetism of O₂ and B₂ (Predicted ONLY by MOT, Not VBT)',
    category: 'Bonding & VSEPR',
    expected: 'Lewis structures give all electrons paired (diamagnetic) for B₂ and O₂',
    actual: 'Both B₂ (2 unpaired e⁻ in π₂p) and O₂ (2 unpaired e⁻ in π*₂p) are PARAMAGNETIC!',
    reason: 'In B₂ (10 e⁻), s–p mixing places degenerate π₂p_x = π₂p_y below σ₂p_z, so Hund’s rule places 1 e⁻ in each. In O₂ (16 e⁻), the last 2 e⁻ occupy degenerate π*₂p antibonding orbitals unpaired.',
    jeeTrap: 'C₂ (12 e⁻) and N₂ (14 e⁻) are DIAMAGNETIC; removing 1 e⁻ from O₂ (O₂⁺) INCREASES bond order (2.0 → 2.5) and shortens the bond!',
    elementsInvolved: ['B', 'C', 'N', 'O'],
  },
  {
    id: 'exc_ni_complexes',
    title: 'The Three Faces of Ni(II)/Ni(0): [NiCl₄]²⁻ vs [Ni(CN)₄]²⁻ vs [Ni(CO)₄]',
    category: 'Coordination & CFT',
    expected: 'All 4-coordinate nickel complexes should share one geometry',
    actual: '[NiCl₄]²⁻: sp³ tetrahedral (2 unpaired) · [Ni(CN)₄]²⁻: dsp² sq. planar (0 unpaired) · [Ni(CO)₄]: sp³ tetrahedral (0 unpaired)',
    reason: 'Weak Cl⁻ leaves Ni²⁺ (3d⁸) unpaired → sp³ tetrahedral. Strong CN⁻ pairs the two 3d⁸ electrons, freeing one 3d orbital → dsp² square planar. In Ni(CO)₄, Ni is in 0 state (3d⁸4s² → 3d¹⁰) → full d¹⁰ forces sp³ tetrahedral diamagnetic!',
    jeeTrap: 'Students frequently mislabel [Ni(CO)₄] as dsp² because CO is a strong-field ligand — check oxidation state first: Ni(0) has d¹⁰, so NO empty 3d orbital exists!',
    elementsInvolved: ['Ni'],
  },
  {
    id: 'exc_co_h2o_lowspin',
    title: 'H₂O & C₂O₄²⁻ Act as STRONG-Field Ligands with Co³⁺!',
    category: 'Coordination & CFT',
    expected: 'H₂O is a weak-field ligand → [Co(H₂O)₆]³⁺ should be high-spin paramagnetic',
    actual: '[Co(H₂O)₆]³⁺ and [Co(C₂O₄)₃]³⁻ are LOW-SPIN DIAMAGNETIC (t₂g⁶ e_g⁰, 0 unpaired e⁻)!',
    reason: 'The high +3 charge and small radius of Co³⁺ produce a large Δ_o that exceeds pairing energy P even for oxygen donors. ONLY [CoF₆]³⁻ remains high-spin paramagnetic (4 unpaired e⁻)!',
    jeeTrap: 'By contrast, [Fe(H₂O)₆]³⁺ (d⁵) IS high-spin (5 unpaired e⁻) because pairing in d⁵ loses maximum exchange energy!',
    elementsInvolved: ['Co', 'Fe'],
  },
  {
    id: 'exc_cu_jahn_teller',
    title: 'Jahn-Teller Distortion in [Cu(H₂O)₆]²⁺ & [Cr(H₂O)₆]²⁺',
    category: 'Coordination & CFT',
    expected: 'All 6 Cu–O bond lengths in [Cu(H₂O)₆]²⁺ should be identical',
    actual: '4 short equatorial bonds (1.94 Å) + 2 elongated axial bonds (2.43 Å) — Z-out tetragonal distortion!',
    reason: 'Cu²⁺ (d⁹ = t₂g⁶ e_g³) has an unevenly occupied e_g doublet (d_z² has 2 e⁻, d_x²−y² has 1 e⁻). Elongating the z-axis lowers d_z² energy and stabilizes the complex!',
    jeeTrap: 'Strong Jahn-Teller distortion occurs specifically for uneven e_g occupancy: high-spin d⁴ (Cr²⁺, Mn³⁺), low-spin d⁷ (Co²⁺), and d⁹ (Cu²⁺)!',
    elementsInvolved: ['Cu', 'Cr', 'Mn'],
  },
  {
    id: 'exc_brown_ring_fe1',
    title: 'Oxidation State of Iron in Brown Ring Complex is +1 (Not +2!)',
    category: 'Coordination & CFT',
    expected: 'FeSO₄ + NO → [Fe(H₂O)₅(NO)]SO₄ should have Fe in +2 state with neutral NO',
    actual: 'Fe is in +1 oxidation state ([Fe⁺(H₂O)₅(NO⁺)]²⁺), high-spin 3d⁷ with 3 unpaired e⁻ (μ = 3.87 BM)!',
    reason: 'Nitric oxide donates its odd π* electron to Fe²⁺, forming nitrosonium (NO⁺) and Fe⁺ (3d⁷), confirmed experimentally by EPR and magnetic moment 3.87 BM.',
    jeeTrap: 'Asked directly in JEE Advanced: remember n = 3 unpaired electrons, μ = √15 = 3.87 BM, and Fe = +1!',
    elementsInvolved: ['Fe', 'N'],
  },
  {
    id: 'exc_eu_yb_radius',
    title: 'Lanthanoid Metallic Radius Spikes at Europium (Eu) & Ytterbium (Yb)',
    category: 'd & f-Block',
    expected: 'Metallic radius should decrease smoothly from La → Lu',
    actual: 'Sharp upward spikes at Eu (199 pm) and Yb (194 pm) breaking the smooth contraction!',
    reason: 'Most lanthanoids donate 3 electrons (Ln³⁺) to the metallic sea, but Eu (4f⁷) and Yb (4f¹⁴) retain stable half/full 4f cores and contribute only 2 electrons → weaker metallic bonding & larger crystal radius!',
    jeeTrap: 'IONIC radii of Ln³⁺ ions (La³⁺ → Lu³⁺) decrease SMOOTHLY with NO spikes — the spike occurs ONLY in elemental metallic radii!',
    elementsInvolved: ['Eu', 'Yb', 'La', 'Lu'],
  },
  {
    id: 'exc_synergic_co',
    title: 'C–O Bond Length Increases as Metal Charge Becomes More Negative',
    category: 'Coordination & CFT',
    expected: 'C–O bond in carbonyl complexes should be identical to free CO (1.128 Å)',
    actual: 'C–O Length: Free CO < [Mn(CO)₆]⁺ < [Cr(CO)₆] < [V(CO)₆]⁻ < [Ti(CO)₆]²⁻',
    reason: 'Negative charge on the central metal boosts dπ → CO(π*) synergic back-bonding, lowering C–O bond order (longer bond, lower IR stretching frequency ν_CO) while strengthening M–C.',
    jeeTrap: 'Check whether the question asks for M–C bond length or C–O bond length — their trends are EXACT OPPOSITES!',
    elementsInvolved: ['Ti', 'V', 'Cr', 'Mn'],
  },
];

export const JEE_INORGANIC_FORMULAS: InorganicFormulaCard[] = [
  {
    id: 'f_slater',
    title: 'Slater Effective Nuclear Charge',
    category: 'Periodicity & Bonding',
    formula: 'Z_eff = Z − σ',
    variables: 'For ns/np valence e⁻: 0.35 per same-n e⁻ (0.30 for 1s), 0.85 per (n−1) e⁻, 1.00 per (n−2) or inner e⁻.',
    jeeNote: 'For nd/nf electrons: 0.35 per same group, 1.00 per ALL electrons in lower groups (even same n!).',
  },
  {
    id: 'f_steric',
    title: 'VSEPR Steric Number & Lone Pairs',
    category: 'Periodicity & Bonding',
    formula: 'SN = ½ [ V + M − C + A ]   |   LP = SN − (Bonded Atoms)',
    variables: 'V = valence e⁻ of central atom, M = monovalent ligands (H, F, Cl, Br, I), C = cation charge, A = anion charge.',
    jeeNote: 'Divalent ligands like O or S do NOT enter M (so SO₄²⁻: ½[6 + 0 + 2] = 4 → sp³ tetrahedral).',
  },
  {
    id: 'f_ionic_pct',
    title: 'Hannay–Smyth % Ionic Character',
    category: 'Periodicity & Bonding',
    formula: '% Ionic = 16 |ΔEN| + 3.5 (ΔEN)²',
    variables: 'ΔEN = Pauling electronegativity difference between bonded atoms.',
    jeeNote: 'At ΔEN ≈ 2.1, bond crosses ~50% ionic character; Mulliken EN ≈ 2.8 × Pauling EN (in eV).',
  },
  {
    id: 'f_born_lande',
    title: 'Born–Landé Lattice Energy',
    category: 'Periodicity & Bonding',
    formula: 'U ∝ (Z⁺ · Z⁻) / (r⁺ + r⁻) × (1 − 1/n)',
    variables: 'Z⁺, Z⁻ = ion charges; r⁺ + r⁻ = internuclear distance; n = Born exponent (5–12).',
    jeeNote: 'Higher charge product (MgO: 2×2=4 vs NaCl: 1×1=1) dominates lattice energy and melting point.',
  },
  {
    id: 'f_dipole',
    title: 'Resultant Dipole Moment',
    category: 'Periodicity & Bonding',
    formula: 'μ_net = √(μ₁² + μ₂² + 2μ₁μ₂ cos θ)   |   1 D = 3.336 × 10⁻³⁰ C·m',
    variables: 'θ = angle between bond dipole vectors.',
    jeeNote: 'NH₃ (1.47 D) >> NF₃ (0.23 D) because in NH₃ bond dipoles reinforce the lone pair, while in NF₃ they oppose it!',
  },
  {
    id: 'f_mot_bo',
    title: 'MO Bond Order & Stability',
    category: 'Periodicity & Bonding',
    formula: 'BO = ½ (N_b − N_a)   |   Bond Energy ∝ BO   |   Bond Length ∝ 1 / BO',
    variables: 'N_b = bonding MO electrons, N_a = antibonding MO electrons.',
    jeeNote: 'Species with BO ≤ 0 (He₂, Be₂, Ne₂) do not exist as stable diatomic molecules.',
  },
  {
    id: 'f_spin_mag',
    title: 'Spin-Only Magnetic Moment',
    category: 'Coordination & Magnetism',
    formula: 'μ_s = √(n(n + 2))  BM',
    variables: 'n = number of unpaired electrons (n=1 → 1.73, n=2 → 2.83, n=3 → 3.87, n=4 → 4.90, n=5 → 5.92 BM).',
    jeeNote: 'The integer part of μ_s directly reveals n! (e.g., 3.87 BM immediately tells you n = 3!).',
  },
  {
    id: 'f_cfse',
    title: 'Crystal Field Stabilization Energy (CFSE)',
    category: 'Coordination & Magnetism',
    formula: 'Oct: (−0.4·t₂g + 0.6·e_g)Δ_o + mP   |   Tet: (−0.6·e + 0.4·t₂)Δ_t   |   Δ_t = (4/9)Δ_o',
    variables: 'm = extra electron pairs forced by strong field relative to high-spin free ion; P = pairing energy.',
    jeeNote: 'Δ_sp (Square Planar) ≈ 1.3 Δ_o. Octahedral d³, d⁸, and low-spin d⁶ have maximum kinetic inertness!',
  },
  {
    id: 'f_ean',
    title: 'Effective Atomic Number (Sidgwick Rule)',
    category: 'Coordination & Magnetism',
    formula: 'EAN = Z − OS + 2 × CN',
    variables: 'Z = metal atomic number, OS = oxidation state, CN = coordination number (total donor pairs).',
    jeeNote: 'Most stable metal carbonyls obey EAN = 36 (Kr), 54 (Xe), or 86 (Rn) — e.g. Fe(CO)₅: 26 − 0 + 10 = 36!',
  },
  {
    id: 'f_h2o2',
    title: 'Volume Strength of H₂O₂',
    category: 'Redox & Stoichiometry',
    formula: 'V = 11.2 × M = 5.6 × N   |   % (w/v) = (V × 34) / 112 ≈ V × 0.3036',
    variables: 'V = liters of O₂ at STP per 1 L solution; M = molarity; N = normality (n-factor = 2).',
    jeeNote: '20 V H₂O₂ ≈ 1.786 M ≈ 3.57 N ≈ 6.07% w/v.',
  },
  {
    id: 'f_disprop',
    title: 'Disproportionation Equivalent Weight',
    category: 'Redox & Stoichiometry',
    formula: 'E_total = M/n_ox + M/n_red   ⟺   n_eff = (n_ox · n_red) / (n_ox + n_red)',
    variables: 'n_ox = electrons lost per mole oxidized; n_red = electrons gained per mole reduced.',
    jeeNote: 'For P₄ + OH⁻ → PH₃ + H₂PO₂⁻: n_ox = 4, n_red = 12 → n_eff = (4×12)/(4+12) = 3!',
  },
  {
    id: 'f_spectro',
    title: 'Spectrochemical Series (Weak → Strong Field)',
    category: 'Master Orders',
    formula: 'I⁻ < Br⁻ < SCN⁻ < Cl⁻ < S²⁻ < F⁻ < OH⁻ < C₂O₄²⁻ < H₂O < NCS⁻ < EDTA⁴⁻ < NH₃ < en < NO₂⁻ < CN⁻ < CO',
    variables: 'π-donors (halides) = weak field · σ-donors (H₂O, NH₃, en) = intermediate/strong · π-acceptors (CN⁻, CO) = strongest.',
    jeeNote: 'Halides/O-donors usually give High-Spin (except Co³⁺ with H₂O/ox²⁻); N/C-donors give Low-Spin!',
  },
  {
    id: 'f_oxides',
    title: 'Master Oxide Classification Cheat Sheet',
    category: 'Master Orders',
    formula: 'Neutral: CO, NO, N₂O   |   Amphoteric: BeO, Al₂O₃, ZnO, Ga₂O₃, SnO/SnO₂, PbO/PbO₂, Cr₂O₃, V₂O₅, As₂O₃, Sb₂O₃',
    variables: 'Metal low-OS oxides → Basic (Na₂O, CaO, FeO, MnO, CrO); Nonmetal & high-OS metal oxides (CrO₃, Mn₂O₇) → Acidic.',
    jeeNote: 'Remember CrO (basic) → Cr₂O₃ (amphoteric) → CrO₃ (acidic) — classic JEE Advanced oxidation-state progression!',
  },
];

export const SALT_ANALYSIS_GROUPS: SaltAnalysisRow[] = [
  {
    group: 'Group 0',
    cations: 'NH₄⁺',
    groupReagent: 'NaOH (warm)',
    precipitateForm: 'NH₃ gas evolved',
    colorAndSolubility: 'Pungent gas; dense white fumes with HCl rod',
    confirmatoryTest: 'Nessler reagent (K₂[HgI₄]/KOH) → Reddish-brown ppt (Iodide of Millon base).',
  },
  {
    group: 'Group I',
    cations: 'Pb²⁺, Ag⁺, Hg₂²⁺',
    groupReagent: 'Dilute HCl',
    precipitateForm: 'PbCl₂, AgCl, Hg₂Cl₂',
    colorAndSolubility: 'All White · PbCl₂ soluble in hot water · AgCl soluble in NH₄OH',
    confirmatoryTest: 'Pb²⁺ + KI → Golden yellow PbI₂ spangles; Ag⁺ + NH₄OH → [Ag(NH₃)₂]⁺ (clear).',
  },
  {
    group: 'Group II',
    cations: 'Cu²⁺, Pb²⁺, Bi³⁺, Cd²⁺, Hg²⁺, As³⁺, Sb³⁺, Sn²⁺',
    groupReagent: 'H₂S gas in dil. HCl',
    precipitateForm: 'CuS, PbS, HgS (Black) · CdS, As₂S₃ (Yellow) · Bi₂S₃ (Brown) · Sb₂S₃ (Orange)',
    colorAndSolubility: 'Ultra-low K_sp sulfides; Group IIB (As, Sb, Sn) dissolves in yellow (NH₄)₂S₂',
    confirmatoryTest: 'Cu²⁺ + K₄[Fe(CN)₆] → Chocolate brown Cu₂[Fe(CN)₆]; Cu²⁺ + excess NH₃ → Deep blue [Cu(NH₃)₄]²⁺.',
  },
  {
    group: 'Group III',
    cations: 'Fe³⁺, Al³⁺, Cr³⁺',
    groupReagent: 'NH₄OH in presence of NH₄Cl',
    precipitateForm: 'Fe(OH)₃ (Reddish-brown) · Al(OH)₃ (White gelatinous) · Cr(OH)₃ (Dirty green)',
    colorAndSolubility: 'Al(OH)₃ & Cr(OH)₃ are amphoteric (dissolve in NaOH); Fe(OH)₃ is insoluble in NaOH',
    confirmatoryTest: 'Fe³⁺ + K₄[Fe(CN)₆] → Prussian blue Fe₄[Fe(CN)₆]₃; Fe³⁺ + SCN⁻ → Blood-red [Fe(SCN)(H₂O)₅]²⁺.',
  },
  {
    group: 'Group IV',
    cations: 'Zn²⁺, Mn²⁺, Co²⁺, Ni²⁺',
    groupReagent: 'H₂S gas in NH₄OH + NH₄Cl',
    precipitateForm: 'ZnS (White) · MnS (Buff/Pink) · CoS, NiS (Black)',
    colorAndSolubility: 'Higher K_sp sulfides require alkaline S²⁻ concentration',
    confirmatoryTest: 'Ni²⁺ + DMG (NH₄OH) → Rosy-red square planar [Ni(DMG)₂] chelate! Zn²⁺ + K₄[Fe(CN)₆] → Bluish-white.',
  },
  {
    group: 'Group V',
    cations: 'Ba²⁺, Sr²⁺, Ca²⁺',
    groupReagent: '(NH₄)₂CO₃ in NH₄OH + NH₄Cl',
    precipitateForm: 'BaCO₃, SrCO₃, CaCO₃ (all White)',
    colorAndSolubility: 'Dissolve in acetic acid; tested in strict order Ba²⁺ → Sr²⁺ → Ca²⁺',
    confirmatoryTest: 'Ba²⁺ + K₂CrO₄ → Yellow BaCrO₄; Sr²⁺ + (NH₄)₂SO₄ → White SrSO₄; Ca²⁺ + (NH₄)₂C₂O₄ → White CaC₂O₄.',
  },
  {
    group: 'Group VI',
    cations: 'Mg²⁺',
    groupReagent: 'Na₂HPO₄ + NH₄Cl + NH₄OH',
    precipitateForm: 'Mg(NH₄)PO₄ (White crystalline)',
    colorAndSolubility: 'Precipitates on scratching inner wall of test tube',
    confirmatoryTest: 'Magneson reagent gives sky-blue lake with Mg(OH)₂.',
  },
];

export const FLAME_AND_BEAD_TABLE: FlameBeadRow[] = [
  { ion: 'Li⁺', flameColor: 'Crimson Red', boraxOxidizing: '—', boraxReducing: '—', note: 'Group 1 smallest cation' },
  { ion: 'Na⁺', flameColor: 'Golden Yellow', boraxOxidizing: '—', boraxReducing: '—', note: '589 nm D-doublet' },
  { ion: 'K⁺', flameColor: 'Lilac / Violet', boraxOxidizing: '—', boraxReducing: '—', note: 'Viewed through cobalt glass' },
  { ion: 'Ca²⁺', flameColor: 'Brick Red', boraxOxidizing: '—', boraxReducing: '—', note: 'Be & Mg give NO flame color (high IE!)' },
  { ion: 'Sr²⁺', flameColor: 'Crimson', boraxOxidizing: '—', boraxReducing: '—', note: 'Deep red fireworks' },
  { ion: 'Ba²⁺', flameColor: 'Apple Green', boraxOxidizing: '—', boraxReducing: '—', note: 'Characteristic green' },
  { ion: 'Cu²⁺', flameColor: 'Bluish Green', boraxOxidizing: 'Sky Blue (cold)', boraxReducing: 'Opaque Red (Cu)', note: 'Green when hot in ox. flame' },
  { ion: 'Fe³⁺ / Fe²⁺', flameColor: '—', boraxOxidizing: 'Yellow (cold)', boraxReducing: 'Bottle Green', note: 'Fe(BO₂)₃ → Fe(BO₂)₂' },
  { ion: 'Cr³⁺', flameColor: '—', boraxOxidizing: 'Emerald Green', boraxReducing: 'Green', note: 'Green in both flames' },
  { ion: 'Co²⁺', flameColor: '—', boraxOxidizing: 'Deep Blue', boraxReducing: 'Deep Blue', note: 'Co(BO₂)₂ cobalt glass blue' },
  { ion: 'Mn²⁺', flameColor: '—', boraxOxidizing: 'Amethyst Violet', boraxReducing: 'Colorless', note: 'Mn³⁺ violet → Mn²⁺ colorless' },
  { ion: 'Ni²⁺', flameColor: '—', boraxOxidizing: 'Brown (cold)', boraxReducing: 'Grey (metallic Ni)', note: 'Violet when hot' },
];

export const JEE_INORGANIC_QUIZ: InorganicQuizQuestion[] = [
  {
    id: 'iq1',
    topic: 'Periodic Trends',
    difficulty: 'JEE Main',
    prompt: 'Which is the correct decreasing order of First Ionization Enthalpy (IE₁) for Group 13 elements?',
    options: [
      'B > Al > Ga > In > Tl',
      'B > Tl > Ga > Al > In',
      'B > Ga > Al > Tl > In',
      'Tl > B > Ga > Al > In',
    ],
    correctIndex: 1,
    explanation: 'Due to d-block contraction (Ga > Al) and 4f lanthanoid contraction (Tl > Ga, Al, In), Group 13 IE₁ follows the iconic W-shaped order: B (801) > Tl (589) > Ga (579) > Al (578) > In (558 kJ/mol).',
  },
  {
    id: 'iq2',
    topic: 'Periodic Trends',
    difficulty: 'JEE Adv',
    prompt: 'Which element in Group 16 has the LEAST negative electron gain enthalpy (Δ_eg H)?',
    options: ['Sulfur (S)', 'Polonium (Po)', 'Oxygen (O)', 'Tellurium (Te)'],
    correctIndex: 2,
    explanation: 'Compact 2p orbitals in Oxygen produce strong inter-electronic repulsion when accepting an electron, making Δ_eg H(O) = −141 kJ/mol LESS negative than even Polonium (−183) and Sulfur (−200 kJ/mol)!',
  },
  {
    id: 'iq3',
    topic: 'Coordination & CFT',
    difficulty: 'JEE Adv',
    prompt: 'What are the hybridization and number of unpaired electrons in [Ni(CO)₄], [Ni(CN)₄]²⁻, and [NiCl₄]²⁻ respectively?',
    options: [
      'dsp² (0), dsp² (0), sp³ (2)',
      'sp³ (0), dsp² (0), sp³ (2)',
      'sp³ (2), dsp² (0), sp³ (2)',
      'dsp² (0), sp³ (0), sp³ (0)',
    ],
    correctIndex: 1,
    explanation: 'In [Ni(CO)₄], Ni(0) rearranges to 3d¹⁰ (0 unpaired) leaving only 4s+4p → sp³ tetrahedral! [Ni(CN)₄]²⁻ is Ni²⁺(d⁸) paired → dsp² square planar (0 unpaired). [NiCl₄]²⁻ is Ni²⁺(d⁸) weak-field → sp³ tetrahedral (2 unpaired).',
  },
  {
    id: 'iq4',
    topic: 'Bonding & VSEPR',
    difficulty: 'JEE Main',
    prompt: 'According to Bent’s Rule, what is the geometry and net dipole moment (μ) of PCl₃F₂?',
    options: [
      'Trigonal bipyramidal with 2 axial F atoms; μ = 0',
      'Trigonal bipyramidal with 2 equatorial F atoms; μ ≠ 0',
      'Square pyramidal; μ ≠ 0',
      'Trigonal bipyramidal with 1 axial & 1 equatorial F; μ ≠ 0',
    ],
    correctIndex: 0,
    explanation: 'More electronegative Fluorine atoms occupy the axial positions (less s-character) of TBP, leaving all three Cl atoms symmetrically at 120° in the equatorial plane → complete vector cancellation (μ = 0)!',
  },
  {
    id: 'iq5',
    topic: 'Salt Analysis',
    difficulty: 'JEE Adv',
    prompt: 'In the Brown Ring test complex [Fe(H₂O)₅(NO)]SO₄, what is the oxidation state of Fe and its spin-only magnetic moment?',
    options: [
      '+2 and 4.90 BM (4 unpaired e⁻)',
      '+3 and 5.92 BM (5 unpaired e⁻)',
      '+1 and 3.87 BM (3 unpaired e⁻)',
      '+2 and 0.00 BM (diamagnetic)',
    ],
    correctIndex: 2,
    explanation: 'NO donates its unpaired electron to Fe²⁺, yielding [Fe⁺(H₂O)₅(NO⁺)]²⁺ where Fe(+1, 3d⁷ high-spin) has 3 unpaired electrons → μ = √(3×5) = 3.87 BM.',
  },
  {
    id: 'iq6',
    topic: 'p-Block',
    difficulty: 'JEE Main',
    prompt: 'Which Xenon fluoride undergoes COMPLETE hydrolysis WITHOUT any change in the oxidation state of Xenon (non-redox)?',
    options: ['XeF₂', 'XeF₄', 'XeF₆', 'Both XeF₄ and XeF₆'],
    correctIndex: 2,
    explanation: 'XeF₆ + 3H₂O → XeO₃ + 6HF keeps Xe at +6 throughout! Both XeF₂ (→ Xe + O₂) and XeF₄ (→ Xe + XeO₃ + O₂) undergo redox/disproportionation.',
  },
  {
    id: 'iq7',
    topic: 'Coordination & CFT',
    difficulty: 'JEE Adv',
    prompt: 'Which of the following octahedral Co(III) complexes is PARAMAGNETIC?',
    options: ['[Co(NH₃)₆]³⁺', '[Co(H₂O)₆]³⁺', '[Co(C₂O₄)₃]³⁻', '[CoF₆]³⁻'],
    correctIndex: 3,
    explanation: 'High +3 charge on Co³⁺ makes even H₂O and oxalate act as strong-field ligands (low-spin t₂g⁶, diamagnetic). ONLY fluoride ([CoF₆]³⁻) is weak enough to leave Co³⁺ high-spin (t₂g⁴ e_g², 4 unpaired e⁻)!',
  },
  {
    id: 'iq8',
    topic: 'Bonding & MOT',
    difficulty: 'JEE Adv',
    prompt: 'Which statement about the C₂ molecule in vapor phase (according to Molecular Orbital Theory) is TRUE?',
    options: [
      'It is paramagnetic with 1 σ and 1 π bond',
      'It is diamagnetic with 2 π bonds and 0 σ bond',
      'It is diamagnetic with 1 σ and 1 π bond',
      'It has Bond Order 1.5',
    ],
    correctIndex: 1,
    explanation: 'Due to 2s–2p mixing in C₂ (12 e⁻), the four bonding valence electrons fill π₂p_x² and π₂p_y² while σ₂p_z stays empty — making C₂ diamagnetic with a double bond composed of TWO π bonds!',
  },
  {
    id: 'iq9',
    topic: 's & p-Block',
    difficulty: 'JEE Main',
    prompt: 'What is the correct order of Lewis acid strength among boron trihalides?',
    options: [
      'BF₃ > BCl₃ > BBr₃ > BI₃',
      'BI₃ > BBr₃ > BCl₃ > BF₃',
      'BCl₃ > BF₃ > BBr₃ > BI₃',
      'BF₃ > BI₃ > BBr₃ > BCl₃',
    ],
    correctIndex: 1,
    explanation: 'Strong 2pπ–2pπ back-bonding from F → B internally satisfies Boron’s octet in BF₃, making it the WEAKEST Lewis acid, while poor 5p–2p overlap makes BI₃ the strongest.',
  },
  {
    id: 'iq10',
    topic: 'Electronic Config',
    difficulty: 'JEE Main',
    prompt: 'Which transition metal is the ONLY element in the periodic table with ZERO outer s-electrons in its ground state?',
    options: ['Platinum (Pt)', 'Copper (Cu)', 'Palladium (Pd)', 'Silver (Ag)'],
    correctIndex: 2,
    explanation: 'Palladium (Z = 46) has ground-state configuration [Kr] 4d¹⁰ 5s⁰ — both 5s electrons shift into the 4d subshell for closed-shell stability.',
  },
  {
    id: 'iq11',
    topic: 'p-Block',
    difficulty: 'JEE Adv',
    prompt: 'Why does the Chromyl Chloride (CrO₂Cl₂) test FAIL for HgCl₂ and AgCl?',
    options: [
      'They are strong oxidizing agents',
      'They have high covalent character and do not supply free Cl⁻ ions easily',
      'They decompose Cr₂O₇²⁻ to Cr³⁺',
      'They form insoluble chromates only at 500 °C',
    ],
    correctIndex: 1,
    explanation: 'According to Fajan’s rules, d¹⁰ cations (Ag⁺, Hg²⁺) strongly polarize Cl⁻, imparting high covalent character so free Cl⁻ ions are unavailable to form volatile red CrO₂Cl₂.',
  },
  {
    id: 'iq12',
    topic: 'd & f-Block',
    difficulty: 'JEE Adv',
    prompt: 'Why is the C–O bond length LONGEST in [V(CO)₆]⁻ compared to [Cr(CO)₆] and [Mn(CO)₆]⁺?',
    options: [
      'Vanadium has the largest atomic radius so CO cannot approach',
      'Negative charge on [V(CO)₆]⁻ maximizes dπ → CO(π*) synergic back-bonding, weakening C–O',
      'Mn⁺ donates more π electrons into CO',
      'Vanadium forms ionic bonds with CO',
    ],
    correctIndex: 1,
    explanation: 'Greater electron density on the anionic metal center [V(CO)₆]⁻ enhances dπ → π*(CO) back-donation, decreasing C–O bond order and lengthening the C–O bond while shortening V–C.',
  },
];
