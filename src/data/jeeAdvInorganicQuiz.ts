import type { JeeAdvInorganicQuestion } from '../chemistry/jeeAdvQuizEngine';

/**
 * 24 Original IIT-JEE Advanced–Caliber Practice Questions
 * Strictly focused on the two highest-yield Inorganic Chemistry pillars:
 *  - 12 Periodic Trends & Periodicity Questions
 *  - 12 Coordination Compounds & CFT Questions
 * Formats: 8 Single Correct (+3/-1), 10 Multi-Correct (+4/+1/-2), 6 Numerical (+4/0)
 */
export const JEE_ADV_INORGANIC_QUESTIONS: JeeAdvInorganicQuestion[] = [
  // =========================================================================
  // PART A: PERIODIC TRENDS (12 Questions)
  // =========================================================================
  {
    id: 'pt-01',
    domain: 'Periodic Trends',
    subtopic: 'Ionization Enthalpy (IE₁ & IE₂)',
    type: 'single',
    yearTag: 'JEE Adv Pattern · High Yield',
    prompt:
      'Which of the following gives the CORRECT increasing order of SECOND ionization enthalpy (IE₂) for the Period 2 elements C, N, O, and F?',
    options: [
      'C < N < O < F',
      'C < O < N < F',
      'C < N < F < O',
      'N < C < O < F',
    ],
    correctIndices: [2],
    formulaOrRule: 'Compare monopositive ions: C⁺ (2p¹), N⁺ (2p²), O⁺ (2p³ half-filled!), F⁺ (2p⁴)',
    explanation:
      'After removing the first electron, O⁺ achieves the extraordinarily stable half-filled 2s² 2p³ configuration, whereas F⁺ has 2s² 2p⁴ (spin-pairing repulsion). Removing an electron from O⁺ therefore requires MORE energy than from F⁺! Experimental IE₂ (kJ/mol): C (2353) < N (2856) < F (3374) < O (3388).',
    jeeTrap:
      'Students blindly apply the IE₁ reversal (N > O) to IE₂. Always shift every element one step left in electronic configuration before ranking IE₂!',
  },
  {
    id: 'pt-02',
    domain: 'Periodic Trends',
    subtopic: 'd- & f-Block Contraction',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Select ALL correct statements regarding atomic radii and ionization enthalpies of Group 13 elements (B, Al, Ga, In, Tl):',
    options: [
      'Atomic radius of Gallium (135 pm) is smaller than that of Aluminium (143 pm) due to poor shielding by 3d¹⁰ electrons.',
      'The first ionization enthalpy (IE₁) follows the W-shaped order: B > Tl > Ga > Al > In.',
      'Thallium (Tl) has a higher IE₁ than Gallium (Ga) because of poor shielding by 14 intervening 4f electrons.',
      'In the +3 oxidation state, Tl³⁺ is more stable than Al³⁺ due to the inert-pair effect.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Group 13 Radius: B < Ga < Al < In < Tl · IE₁: B > Tl > Ga > Al > In',
    explanation:
      'Statements A, B, and C are all classic NCERT/JEE Advanced truths: 3d¹⁰ contraction shrinks Ga below Al and raises IE₁(Ga) slightly above Al; 4f¹⁴ lanthanoid contraction raises IE₁(Tl, 589 kJ/mol) above Ga (579), Al (578), and In (558). Statement D is FALSE: the inert-pair effect stabilizes Tl⁺ (+1), making Tl³⁺ a strong oxidizing agent.',
    jeeTrap:
      'Do not confuse IE₁(Tl) > IE₁(Al) with stability of Tl³⁺! High Z_eff holds 6s² tightly, which BOTH raises IE₁ AND makes removing the 6s² pair to form Tl³⁺ unfavorable.',
  },
  {
    id: 'pt-03',
    domain: 'Periodic Trends',
    subtopic: 'Electron Gain Enthalpy (Δ_eg H)',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Which of the following statements about electron gain enthalpy (Δ_eg H) are CORRECT?',
    options: [
      'Among Group 16 elements, Oxygen has the LEAST negative Δ_eg H (less negative than S, Se, Te, and even Po).',
      'Be, Mg, N, and all Noble Gases have positive (endothermic) first electron gain enthalpy Δ_eg H₁.',
      'Fluorine releases more energy than Chlorine upon gaining one electron because F has higher electronegativity.',
      'For any neutral element X, the second electron gain enthalpy Δ_eg H₂ (X⁻ + e⁻ → X²⁻) is ALWAYS endothermic (positive).',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule: 'Group 16 EA: S > Se > Te > Po > O · Group 17 EA: Cl > F > Br > I',
    explanation:
      'A is TRUE: O (−141 kJ/mol) suffers severe 2p inter-electronic repulsion and falls behind S (−200), Se (−195), Te (−190), and Po (−174). B is TRUE: filled ns² (Be, Mg), half-filled 2p³ (N, +7), and closed np⁶ resist extra electrons. C is FALSE: Cl (−349) beats F (−328). D is TRUE: pushing an electron onto an anion X⁻ always faces net electrostatic repulsion.',
    jeeTrap:
      'Watch out for Oxygen vs Polonium in Group 16! NCERT explicitly lists Δ_eg H(O) = −141 vs Δ_eg H(Po) = −174 kJ/mol.',
  },
  {
    id: 'pt-04',
    domain: 'Periodic Trends',
    subtopic: 'Slater’s Rules & Z_eff',
    type: 'numerical',
    yearTag: 'JEE Adv Numerical',
    prompt:
      'Using Slater’s Rules, calculate the effective nuclear charge (Z_eff) experienced by a 4s valence electron in a neutral Zinc atom (Zn, Z = 30). Give your answer correct to two decimal places.',
    numericalAnswer: 4.35,
    numericalTolerance: 0.02,
    numericalUnit: 'Z_eff',
    formulaOrRule: 'Zn: (1s²)(2s,2p)⁸(3s,3p)⁸(3d¹⁰)(4s²) · σ = 0.35(same) + 0.85(n−1) + 1.00(≤n−2)',
    explanation:
      'For one 4s electron in Zn (Z = 30): 1 other electron in (4s,4p) shields by 1 × 0.35 = 0.35; 18 electrons in n = 3 (3s² 3p⁶ 3d¹⁰) shield by 18 × 0.85 = 15.30; 10 electrons in n ≤ 2 (1s² 2s² 2p⁶) shield by 10 × 1.00 = 10.00. Total σ = 25.65, so Z_eff = 30 − 25.65 = 4.35.',
    jeeTrap:
      'A frequent mistake is multiplying 3d¹⁰ by 1.00 instead of 0.85! For an ns/np target electron, ALL electrons in the (n−1) shell—including 3d—use the factor 0.85.',
  },
  {
    id: 'pt-05',
    domain: 'Periodic Trends',
    subtopic: 'Oxide Acid–Base Classification',
    type: 'numerical',
    yearTag: 'JEE Adv Integer',
    prompt:
      'How many of the following oxides are AMPHOTERIC in nature?  BeO,  Al₂O₃,  ZnO,  CO,  N₂O,  PbO,  SnO₂,  Cr₂O₃,  Cl₂O₇,  NO',
    numericalAnswer: 6,
    numericalTolerance: 0,
    numericalUnit: 'amphoteric oxides',
    formulaOrRule: 'Amphoteric: BeO, Al₂O₃, ZnO, PbO, SnO₂, Cr₂O₃ · Neutral: CO, NO, N₂O · Acidic: Cl₂O₇',
    explanation:
      'The 6 amphoteric oxides in the list are BeO, Al₂O₃, ZnO, PbO, SnO₂, and Cr₂O₃ (each reacts with both HCl and NaOH). CO, N₂O, and NO are the three classic NEUTRAL oxides, while Cl₂O₇ is strongly acidic (anhydride of HClO₄). Total = 6.',
    jeeTrap:
      'Students often miscount CO, NO, or N₂O as amphoteric because they don’t react with acid or base—neutral oxides react with NEITHER, whereas amphoteric oxides react with BOTH!',
  },
  {
    id: 'pt-06',
    domain: 'Periodic Trends',
    subtopic: 'Isoelectronic & Ionic Radii',
    type: 'single',
    yearTag: 'JEE Adv Pattern',
    prompt:
      'Which of the following represents the CORRECT order of ionic radii for the isoelectronic series and hydride ion?',
    options: [
      'Al³⁺ < Mg²⁺ < Na⁺ < F⁻ < O²⁻ < N³⁻',
      'N³⁻ < O²⁻ < F⁻ < Na⁺ < Mg²⁺ < Al³⁺',
      'Al³⁺ < Mg²⁺ < Na⁺ < O²⁻ < F⁻ < N³⁻',
      'Mg²⁺ < Al³⁺ < Na⁺ < F⁻ < O²⁻ < N³⁻',
    ],
    correctIndices: [0],
    formulaOrRule: 'For 10-electron isoelectronic species: r ∝ 1 / Z_eff (higher nuclear charge Z → smaller radius)',
    explanation:
      'All six ions share the [Ne] 10-electron configuration. As proton count Z increases from N (7) → O (8) → F (9) → Na (11) → Mg (12) → Al (13), nuclear attraction pulls the 10-electron cloud progressively tighter, yielding Al³⁺ (53.5 pm) < Mg²⁺ (72 pm) < Na⁺ (102 pm) < F⁻ (133 pm) < O²⁻ (140 pm) < N³⁻ (171 pm).',
    jeeTrap:
      'Also remember for JEE: H⁻ (208 pm, e/p = 2.0) is even larger than F⁻, Cl⁻, and Br⁻!',
  },
  {
    id: 'pt-07',
    domain: 'Periodic Trends',
    subtopic: 'Lanthanoid Contraction & 4d/5d Twins',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Which of the following consequences are DIRECTLY caused by Lanthanoid Contraction (poor shielding by 4f¹⁴ electrons)?',
    options: [
      'Almost identical covalent/ionic radii of 4d/5d pairs: Zr (160 pm) ≈ Hf (159 pm) and Nb ≈ Ta.',
      'Basic strength of lanthanoid hydroxides increases steadily from La(OH)₃ to Lu(OH)₃.',
      '5d transition metals (e.g., Os, Ir, Pt, Au) have dramatically higher densities than their 4d congeners.',
      'Ionization enthalpies of 5d series elements are generally higher than those of corresponding 3d and 4d elements.',
    ],
    correctIndices: [0, 2, 3],
    formulaOrRule: 'La³⁺ → Lu³⁺ shrinks radius → Fajan’s polarizing power rises → covalent character rises → basicity DECREASES!',
    explanation:
      'A, C, and D are TRUE direct consequences of 4f¹⁴ lanthanoid contraction (shrunk volume + nearly double atomic mass causes huge 5d densities like Os/Ir ~22.6 g/cm³, and high Z_eff boosts 5d IE₁). Statement B is FALSE: La(OH)₃ is the MOST basic and Lu(OH)₃ is the LEAST basic because tiny Lu³⁺ polarizes OH⁻ strongly (Fajan’s rule).',
    jeeTrap:
      'Reverse basicity direction is the #1 lanthanoid trap in JEE Advanced: smaller Ln³⁺ → greater covalent character in Ln–OH → weaker base!',
  },
  {
    id: 'pt-08',
    domain: 'Periodic Trends',
    subtopic: '3d Series Anomalies',
    type: 'single',
    yearTag: 'JEE Adv Pattern · High Yield',
    prompt:
      'Among the first-row transition metals (Sc to Zn), why is E°(Cu²⁺/Cu) = +0.34 V uniquely POSITIVE while all other M²⁺/M potentials are negative?',
    options: [
      'Copper has the lowest atomic radius in the 3d series.',
      'The sum of Cu’s high enthalpy of atomization and high IE₂ (breaking 3d¹⁰) is not compensated by the hydration enthalpy of Cu²⁺.',
      'Cu²⁺ has zero Crystal Field Stabilization Energy in water.',
      'Copper has a half-filled 3d⁵ configuration that resists oxidation.',
    ],
    correctIndices: [1],
    formulaOrRule: 'Δ_r H°(M → M²⁺(aq)) = Δ_sub H° + IE₁ + IE₂ + Δ_hyd H°(M²⁺)',
    explanation:
      'In the Born-Haber cycle for M(s) → M²⁺(aq), Copper requires very high energy for Δ_atom H° + IE₁ + IE₂ (removing the 2nd electron destroys the closed 3d¹⁰ core of Cu⁺). The exothermic hydration enthalpy of Cu²⁺ is insufficient to offset this huge endothermic cost, making E°(Cu²⁺/Cu) = +0.34 V positive.',
    jeeTrap:
      'Copper does NOT liberate H₂ gas from dilute HCl/H₂SO₄ precisely because E°(Cu²⁺/Cu) > 0.',
  },
  {
    id: 'pt-09',
    domain: 'Periodic Trends',
    subtopic: 'Electronegativity & Hybridization',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Select ALL correct statements regarding electronegativity scales, Mulliken/Pauling relations, and bond polarity:',
    options: [
      'On the Pauling scale, electronegativity of a fixed element increases with higher oxidation state (e.g., EN of Fe³⁺ > Fe²⁺) and higher % s-character (sp > sp² > sp³).',
      'In the halogen family, F₂ has the highest bond dissociation enthalpy because F has the highest electronegativity.',
      'Electronegativity on the Mulliken scale is the average of IE₁ and Electron Affinity (in eV): χ_M = (IE₁ + EA)/2 ≈ 2.8 χ_P.',
      'Allred-Rochow electronegativity depends directly on Z_eff / r².',
    ],
    correctIndices: [0, 2, 3],
    formulaOrRule: 'χ_P ≈ χ_M / 2.8 · χ_AR = 0.359 (Z_eff / r²) + 0.744 · BDE: Cl₂ > Br₂ > F₂ > I₂',
    explanation:
      'A, C, and D are exact textbook relations frequently tested in JEE Advanced. Statement B is FALSE: F₂ has an anomalously LOW bond dissociation energy (159 kJ/mol, even lower than Br₂ at 193 kJ/mol!) because of severe lone-pair–lone-pair repulsion between its compact 2p shells.',
    jeeTrap:
      'Always keep Halogen orders distinct: EN (F > Cl > Br > I), EA (Cl > F > Br > I), BDE (Cl₂ > Br₂ > F₂ > I₂), Oxidizing Power in aq (F₂ > Cl₂ > Br₂ > I₂).',
  },
  {
    id: 'pt-10',
    domain: 'Periodic Trends',
    subtopic: 'Diagonal Relationship & Hydration',
    type: 'single',
    yearTag: 'JEE Adv Pattern',
    prompt:
      'Despite Lithium having the HIGHEST ionization enthalpy (520 kJ/mol) among all alkali metals, why is Li the STRONGEST reducing agent in aqueous solution (E° = −3.05 V)?',
    options: [
      'Li has the lowest sublimation enthalpy among Group 1 metals.',
      'Li⁺ has the smallest ionic radius and therefore an extraordinarily large exothermic hydration enthalpy that outweighs its high IE₁.',
      'Li forms peroxide Li₂O₂ instantaneously in water.',
      'Li has vacant 2d orbitals that stabilize Li⁺(aq).',
    ],
    correctIndices: [1],
    formulaOrRule: 'E°(M⁺/M) depends on Δ_sub H° + IE₁ + Δ_hyd H°(M⁺) · Hydration enthalpy ∝ q² / r',
    explanation:
      'Tiny Li⁺ (76 pm) has an exceptionally high charge-to-radius ratio, releasing a massive hydration enthalpy (~−520 kJ/mol) when dissolved in water. This exothermic term more than compensates for its high IE₁ and sublimation enthalpy, giving the most negative E°(Li⁺/Li) = −3.05 V.',
    jeeTrap:
      'Notice the contrast: in the GAS phase, Cs is the strongest reducing agent (lowest IE₁); in AQUEOUS solution, Li wins via hydration enthalpy!',
  },
  {
    id: 'pt-11',
    domain: 'Periodic Trends',
    subtopic: 'Anomalous Electronic Configurations',
    type: 'numerical',
    yearTag: 'JEE Adv Integer',
    prompt:
      'How many of the following ground-state neutral atoms deviate from the simple (n+l) Aufbau rule by having fewer than two outer ns electrons (i.e., ns¹ or ns⁰)?  Cr (24),  Mn (25),  Cu (29),  Mo (42),  Pd (46),  Ag (47),  Pt (78),  Au (79)',
    numericalAnswer: 7,
    numericalTolerance: 0,
    numericalUnit: 'anomalous elements',
    formulaOrRule: 'Exceptions: Cr(3d⁵4s¹), Cu(3d¹⁰4s¹), Mo(4d⁵5s¹), Pd(4d¹⁰5s⁰!), Ag(4d¹⁰5s¹), Pt(5d⁹6s¹), Au(5d¹⁰6s¹)',
    explanation:
      'Every element listed EXCEPT Manganese (Mn: [Ar] 3d⁵ 4s²) breaks the naive ns² filling! Specifically: Cr (4s¹), Cu (4s¹), Mo (5s¹), Pd (5s⁰ — the ONLY element in the entire periodic table with zero valence s-electrons!), Ag (5s¹), Pt (6s¹), and Au (6s¹). Total = 7.',
    jeeTrap:
      'Students often forget Pt ([Xe] 4f¹⁴ 5d⁹ 6s¹) or overlook that Pd is 4d¹⁰ 5s⁰ (not 4d⁹ 5s¹).',
  },
  {
    id: 'pt-12',
    domain: 'Periodic Trends',
    subtopic: 'Period 3 & Group 1/2 Density & MP',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Which of the following periodic anomalies are experimentally TRUE?',
    options: [
      'Density of Potassium (0.86 g/cm³) is LESS than that of Sodium (0.97 g/cm³).',
      'Metallic radii of Europium (Eu) and Ytterbium (Yb) show sharp upward spikes across the 4f lanthanoid series.',
      'Manganese (Mn) and Technetium (Tc) exhibit anomalously low melting points compared to neighboring transition metals.',
      'First ionization enthalpy of Calcium (Ca) is lower than that of Potassium (K).',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'ρ(K) < ρ(Na) · Eu(4f⁷)/Yb(4f¹⁴) donate only 2e⁻ to metallic sea · Mn(3d⁵) weak metallic bond',
    explanation:
      'A is TRUE: K’s vacant 3d orbitals expand its atomic volume faster than its mass grows relative to Na. B is TRUE: Eu and Yb retain stable 4f⁷ / 4f¹⁴ cores, contributing only 2 electrons (instead of 3) to metallic bonding, inflating their metallic radii. C is TRUE: half-filled d⁵ electrons in Mn/Tc are tightly localized, weakening metallic bonding. D is FALSE: Ca (590 kJ/mol) > K (419 kJ/mol).',
    jeeTrap:
      'Remember both Group 1 density reversal (Li < K < Na < Rb < Cs) and Group 2 density dip (Ca < Mg < Be < Sr < Ba)!',
  },

  // =========================================================================
  // PART B: COORDINATION COMPOUNDS (12 Questions)
  // =========================================================================
  {
    id: 'cc-01',
    domain: 'Coordination Compounds',
    subtopic: 'CFT & Co³⁺ Strong-Field Exception',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct · Classic',
    prompt:
      'Consider the octahedral Cobalt(III) complexes [CoF₆]³⁻, [Co(H₂O)₆]³⁺, [Co(C₂O₄)₃]³⁻, and [Co(NH₃)₆]³⁺. Select ALL correct statements:',
    options: [
      '[Co(H₂O)₆]³⁺ and [Co(C₂O₄)₃]³⁻ are BOTH low-spin diamagnetic inner-orbital (d²sp³) complexes.',
      '[CoF₆]³⁻ is paramagnetic with 4 unpaired electrons and sp³d² outer-orbital hybridization.',
      'The CFSE magnitude (ignoring pairing energy P) of [Co(NH₃)₆]³⁺ is 2.4 Δ₀.',
      '[Co(H₂O)₆]³⁺ has 4 unpaired electrons because H₂O is always a weak-field ligand for every 3d ion.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Co³⁺ (d⁶) + O/N/C donors (H₂O, ox²⁻, NH₃, CN⁻) → Low Spin (t₂g⁶ e_g⁰, CFSE = −2.4 Δ₀ + 2P) · Halides (F⁻) → High Spin (t₂g⁴ e_g²)',
    explanation:
      'Due to the high +3 charge and small radius of Co³⁺, Δ₀ exceeds pairing energy P even with oxygen-donor ligands like H₂O and C₂O₄²⁻! Thus [Co(H₂O)₆]³⁺, [Co(ox)₃]³⁻, and [Co(NH₃)₆]³⁺ are ALL low-spin diamagnetic (t₂g⁶ e_g⁰, d²sp³, CFSE = −2.4 Δ₀ + 2P). Only halide ligands like F⁻ keep [CoF₆]³⁻ high-spin paramagnetic (n = 4, sp³d²).',
    jeeTrap:
      'This is arguably the single most tested NCERT/JEE Advanced CFT exception. Never mark [Co(H₂O)₆]³⁺ or [Co(ox)₃]³⁻ as high-spin!',
  },
  {
    id: 'cc-02',
    domain: 'Coordination Compounds',
    subtopic: 'Nickel(II) & Nickel(0) Complexes',
    type: 'single',
    yearTag: 'JEE Adv Pattern · High Yield',
    prompt:
      'Match the geometry, hybridization, and magnetic behavior of the three classic 4-coordinate Nickel complexes: [NiCl₄]²⁻, [Ni(CN)₄]²⁻, and [Ni(CO)₄]. Which row is COMPLETELY correct?',
    options: [
      '[NiCl₄]²⁻: sp³ Tetrahedral (paramagnetic, n=2) · [Ni(CN)₄]²⁻: dsp² Square Planar (diamagnetic) · [Ni(CO)₄]: sp³ Tetrahedral (diamagnetic)',
      '[NiCl₄]²⁻: dsp² Square Planar (diamagnetic) · [Ni(CN)₄]²⁻: sp³ Tetrahedral (paramagnetic) · [Ni(CO)₄]: dsp² Square Planar (diamagnetic)',
      '[NiCl₄]²⁻: sp³ Tetrahedral (paramagnetic, n=2) · [Ni(CN)₄]²⁻: dsp² Square Planar (diamagnetic) · [Ni(CO)₄]: dsp² Square Planar (diamagnetic)',
      '[NiCl₄]²⁻: sp³ Tetrahedral (diamagnetic) · [Ni(CN)₄]²⁻: sp³ Tetrahedral (paramagnetic) · [Ni(CO)₄]: sp³ Tetrahedral (paramagnetic)',
    ],
    correctIndices: [0],
    formulaOrRule: 'Ni²⁺ (3d⁸): weak Cl⁻ → sp³ Td (n=2); strong CN⁻ → dsp² SqPl (n=0) · Ni⁰ (3d⁸4s² → 3d¹⁰): CO → sp³ Td (n=0)',
    explanation:
      'In [NiCl₄]²⁻, weak-field Cl⁻ leaves Ni²⁺ (3d⁸) unpaired → sp³ Tetrahedral, paramagnetic (n = 2, 2.83 BM). In [Ni(CN)₄]²⁻, strong-field CN⁻ pairs 3d⁸, vacating 3d_x²−y² → dsp² Square Planar, diamagnetic (n = 0). In [Ni(CO)₄], Ni is in oxidation state 0 (3d⁸ 4s²); strong-field CO pushes the 4s² electrons into 3d → full 3d¹⁰, leaving 4s + 4p → sp³ Tetrahedral and diamagnetic!',
    jeeTrap:
      'Students often guess [Ni(CO)₄] is dsp² Square Planar because CO is the strongest-field ligand—but Ni(0) has 10 valence electrons (3d¹⁰), leaving NO empty 3d orbital for dsp²!',
  },
  {
    id: 'cc-03',
    domain: 'Coordination Compounds',
    subtopic: 'Stereoisomerism Counting',
    type: 'numerical',
    yearTag: 'JEE Adv Integer · Classic',
    prompt:
      'Calculate the TOTAL number of stereoisomers (geometrical + optical, counting each enantiomer separately) possible for the octahedral complex ion [Co(en)₂Cl₂]⁺ (where en = ethane-1,2-diamine).',
    numericalAnswer: 3,
    numericalTolerance: 0,
    numericalUnit: 'stereoisomers',
    formulaOrRule: '[M(AA)₂b₂]: trans isomer has plane of symmetry σ (optically inactive = 1) + cis isomer is chiral (d & l pair = 2) → Total = 3',
    explanation:
      '[Co(en)₂Cl₂]⁺ has 2 geometrical isomers: trans and cis. The trans isomer possesses a horizontal mirror plane σ bisecting the two en rings, so it is achiral (1 stereoisomer). The cis isomer lacks both σ and i, existing as a non-superimposable d/l enantiomeric pair (2 stereoisomers). Total stereoisomers = 1 + 2 = 3.',
    jeeTrap:
      'Distinguish carefully between “number of geometrical isomers” (2), “number of optically active isomers” (2), and “total stereoisomers” (3)!',
  },
  {
    id: 'cc-04',
    domain: 'Coordination Compounds',
    subtopic: 'Metal Carbonyls & Synergic π-Backbonding',
    type: 'single',
    yearTag: 'JEE Adv Pattern · High Yield',
    prompt:
      'Which of the following gives the CORRECT order of C–O bond LENGTH in the isoelectronic octahedral metal hexacarbonyls [Mn(CO)₆]⁺, [Cr(CO)₆], and [V(CO)₆]⁻?',
    options: [
      '[Mn(CO)₆]⁺ > [Cr(CO)₆] > [V(CO)₆]⁻',
      '[V(CO)₆]⁻ > [Cr(CO)₆] > [Mn(CO)₆]⁺',
      '[Cr(CO)₆] > [V(CO)₆]⁻ > [Mn(CO)₆]⁺',
      '[Mn(CO)₆]⁺ = [Cr(CO)₆] = [V(CO)₆]⁻',
    ],
    correctIndices: [1],
    formulaOrRule: 'More negative charge on metal → stronger M(dπ) → CO(π*) backbonding → M–C shorter, C–O LONGER (lower ν_CO)',
    explanation:
      'All three are d⁶ 18-electron carbonyls. Negative charge on [V(CO)₆]⁻ pushes electron density strongly from filled metal dπ orbitals into the antibonding π* orbital of CO. Higher π* population lowers the C–O bond order and LENGTHENS the C–O bond (while shortening M–C). Thus C–O bond length: [V(CO)₆]⁻ > [Cr(CO)₆] > [Mn(CO)₆]⁺.',
    jeeTrap:
      'Read whether the question asks for C–O bond LENGTH vs C–O stretching frequency ν(CO) vs M–C bond strength! ν(CO) and C–O bond strength follow the exact OPPOSITE order: [Mn(CO)₆]⁺ > [Cr(CO)₆] > [V(CO)₆]⁻.',
  },
  {
    id: 'cc-05',
    domain: 'Coordination Compounds',
    subtopic: 'Spin-Only Magnetic Moment Numerical',
    type: 'numerical',
    yearTag: 'JEE Adv Numerical',
    prompt:
      'Calculate the spin-only magnetic moment (in Bohr Magnetons, BM) of the high-spin octahedral complex [Fe(H₂O)₆]²⁺. Give your answer rounded to two decimal places.',
    numericalAnswer: 4.9,
    numericalTolerance: 0.03,
    numericalUnit: 'BM',
    formulaOrRule: 'Fe²⁺ (3d⁶) + weak H₂O → t₂g⁴ e_g² (n = 4 unpaired e⁻) · μ = √(n(n+2)) = √24 ≈ 4.90 BM',
    explanation:
      'In [Fe(H₂O)₆]²⁺, Fe is +2 (3d⁶). H₂O acts as a weak-field ligand for Fe²⁺, giving high-spin t₂g⁴ e_g² with n = 4 unpaired electrons. μ = √(4 × 6) = √24 = 4.899 ≈ 4.90 BM.',
    jeeTrap:
      'Quick JEE shortcut: for n = 1, 2, 3, 4, 5 unpaired electrons, μ ≈ 1.73, 2.83, 3.87, 4.90, 5.92 BM — notice the integer part always equals n!',
  },
  {
    id: 'cc-06',
    domain: 'Coordination Compounds',
    subtopic: 'Jahn-Teller Distortion',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Which of the following octahedral complexes exhibit STRONG Jahn-Teller distortion (significant elongation/compression of two axial bonds relative to four equatorial bonds)?',
    options: [
      '[Cu(H₂O)₆]²⁺ (d⁹: t₂g⁶ e_g³)',
      '[Cr(H₂O)₆]²⁺ (High-spin d⁴: t₂g³ e_g¹)',
      '[Mn(H₂O)₆]³⁺ (High-spin d⁴: t₂g³ e_g¹)',
      '[Ni(H₂O)₆]²⁺ (d⁸: t₂g⁶ e_g²)',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Strong JT occurs whenever e_g is asymmetrically occupied (e_g¹ or e_g³): HS d⁴, LS d⁷, d⁹',
    explanation:
      'Because e_g orbitals (d_z² and d_x²−y²) point directly along the ligand axes, uneven occupation (e_g¹ in HS d⁴ Cr²⁺/Mn³⁺, or e_g³ in d⁹ Cu²⁺) creates strong asymmetric repulsion and tetragonal distortion (usually z-out elongation). In [Ni(H₂O)₆]²⁺ (t₂g⁶ e_g²), both t₂g and e_g are symmetrically filled → zero Jahn-Teller distortion.',
    jeeTrap:
      'In [Cu(NH₃)₄(H₂O)₂]²⁺ and CuSO₄·5H₂O, the two axial bonds are noticeably longer than the four equatorial bonds specifically due to d⁹ Jahn-Teller distortion.',
  },
  {
    id: 'cc-07',
    domain: 'Coordination Compounds',
    subtopic: 'CFSE & Tetrahedral vs Octahedral',
    type: 'single',
    yearTag: 'JEE Adv Pattern',
    prompt:
      'What is the Crystal Field Stabilization Energy (CFSE) of [Fe(CN)₆]⁴⁻ compared to [Fe(H₂O)₆]²⁺, expressed in terms of Δ₀ and pairing energy P (counting extra pairs relative to free-ion/high-spin)?',
    options: [
      '[Fe(CN)₆]⁴⁻: −2.4 Δ₀ + 2P  and  [Fe(H₂O)₆]²⁺: −0.4 Δ₀',
      '[Fe(CN)₆]⁴⁻: −0.4 Δ₀  and  [Fe(H₂O)₆]²⁺: −2.4 Δ₀ + 2P',
      '[Fe(CN)₆]⁴⁻: −2.0 Δ₀ + 2P  and  [Fe(H₂O)₆]²⁺: 0.0 Δ₀',
      '[Fe(CN)₆]⁴⁻: −1.6 Δ₀ + 1P  and  [Fe(H₂O)₆]²⁺: −0.6 Δ₀',
    ],
    correctIndices: [0],
    formulaOrRule: 'Octahedral CFSE = (−0.4 t₂g + 0.6 e_g) Δ₀ + mP',
    explanation:
      'Both contain Fe²⁺ (d⁶). With strong-field CN⁻, all 6 electrons occupy t₂g (t₂g⁶ e_g⁰), giving CFSE = 6(−0.4) = −2.4 Δ₀ plus 2 extra forced electron pairs (+2P) compared to the high-spin state (3 pairs vs 1 pair). With weak-field H₂O, Fe²⁺ is high-spin t₂g⁴ e_g², giving CFSE = 4(−0.4) + 2(+0.6) = −1.6 + 1.2 = −0.4 Δ₀.',
    jeeTrap:
      'Do not write +3P for low-spin d⁶! High-spin d⁶ already has 1 paired orbital (t₂g⁴ e_g²), so only 2 EXTRA pairs are forced when shifting to t₂g⁶ e_g⁰.',
  },
  {
    id: 'cc-08',
    domain: 'Coordination Compounds',
    subtopic: 'Complex Stereoisomerism ([Ma₂b₂c₂] & [M(gly)₃])',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Select ALL true statements regarding stereoisomerism in octahedral coordination complexes:',
    options: [
      '[Ma₃b₃] (e.g., [Co(NH₃)₃(NO₂)₃]) exhibits 2 geometrical isomers (facial & meridional), and BOTH are optically inactive.',
      '[Ma₂b₂c₂] (e.g., [Pt(NH₃)₂(py)₂Cl₂]²⁺) has 5 geometrical isomers and 6 total stereoisomers (only the all-cis isomer is optically active).',
      '[Cr(gly)₃] (unsymmetrical bidentate glycinato ligand) shows fac/mer geometrical isomerism AND both fac and mer isomers are optically active (4 total stereoisomers).',
      '[Co(NH₃)₄Cl₂]⁺ exists as a pair of d/l optical enantiomers in its cis form.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: '[Ma₃b₃] → 2 GI, 0 OI · [Ma₂b₂c₂] → 5 GI, 6 total · [M(AB)₃] → fac(d,l) + mer(d,l) = 4 total',
    explanation:
      'A is TRUE: both fac and mer-[Ma₃b₃] have internal mirror planes σ → optically inactive. B is TRUE: [Ma₂b₂c₂] has 5 GI (all-trans, 3 cis-trans combos, and 1 all-cis); only the all-cis lacks symmetry → d/l pair → 5 + 1 = 6 total stereoisomers. C is TRUE: unsymmetrical bidentate gly⁻ removes all planes/centers of symmetry in both fac and mer → 2 + 2 = 4 stereoisomers. D is FALSE: cis-[Ma₄b₂] has a mirror plane containing both b ligands and two a ligands → optically inactive!',
    jeeTrap:
      'Students frequently mistake cis-[Ma₄b₂] as chiral by analogy with cis-[M(AA)₂b₂]. Monodentate ligands in cis-[Ma₄b₂] preserve a plane of symmetry!',
  },
  {
    id: 'cc-09',
    domain: 'Coordination Compounds',
    subtopic: 'Sidgwick EAN & Polynuclear Carbonyls',
    type: 'numerical',
    yearTag: 'JEE Adv Integer',
    prompt:
      'In dimanganese decacarbonyl, Mn₂(CO)₁₀ (Z of Mn = 25), each Mn atom obeys the 18-electron / Sidgwick EAN rule (EAN = 36). What is the total number of Mn–Mn covalent bonds present in ONE molecule of Mn₂(CO)₁₀?',
    numericalAnswer: 1,
    numericalTolerance: 0,
    numericalUnit: 'Mn–Mn bond',
    formulaOrRule: 'EAN per Mn = Z − OS + 2(CN) + (M–M bonds) = 25 − 0 + 2(5) + x = 36 ⇒ x = 1',
    explanation:
      'In Mn₂(CO)₁₀, each Mn(0) atom is bonded to 5 terminal CO ligands (contributing 5 × 2 = 10 electrons), giving 25 + 10 = 35 electrons per Mn. Sharing 1 electron via a single direct Mn–Mn σ-bond brings each Mn atom to EAN = 36 (Krypton configuration). There are ZERO bridging CO ligands in Mn₂(CO)₁₀!',
    jeeTrap:
      'Compare the three classic NCERT carbonyl structures: Mn₂(CO)₁₀ (1 Mn–Mn, 0 bridging CO), Fe₂(CO)₉ (1 Fe–Fe, 3 bridging CO), Co₂(CO)₈ solid (1 Co–Co, 2 bridging CO).',
  },
  {
    id: 'cc-10',
    domain: 'Coordination Compounds',
    subtopic: 'Color, Spectrochemical Series & LMCT',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Select ALL correct statements about the color and electronic absorption spectra of transition-metal complexes:',
    options: [
      'The intense purple color of MnO₄⁻ and orange color of Cr₂O₇²⁻ arise from Ligand-to-Metal Charge Transfer (LMCT), NOT d–d transitions (both are d⁰).',
      'For the same metal ion Co³⁺, the absorbed wavelength λ_max follows: [Co(CN)₆]³⁻ < [Co(NH₃)₆]³⁺ < [Co(H₂O)₆]³⁺ < [CoF₆]³⁻.',
      'A complex that absorbs strongly in the orange-red region appears blue-green (its complementary color).',
      '[Ti(H₂O)₆]³⁺ is colorless in aqueous solution because Ti³⁺ has only 1 d-electron.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Δ₀ = hc / λ_max (stronger ligand → larger Δ₀ → SHORTER absorbed wavelength λ_max)',
    explanation:
      'A is TRUE: Mn⁷⁺ and Cr⁶⁺ are d⁰, so d–d transitions are impossible; their intense colors come from O²⁻ → M LMCT. B is TRUE: stronger-field ligands increase Δ₀, shifting absorption to higher energy (shorter λ_max). C is TRUE: observed color is complementary to absorbed wavelength. D is FALSE: [Ti(H₂O)₆]³⁺ (d¹) is famously PURPLE due to t₂g¹ → e_g¹ excitation!',
    jeeTrap:
      'Watch the inverse relation λ_max ∝ 1/Δ₀! Strongest ligand CN⁻ gives the SHORTEST absorbed wavelength λ_max, NOT the longest.',
  },
  {
    id: 'cc-11',
    domain: 'Coordination Compounds',
    subtopic: 'Werner’s Theory & Structural Isomerism',
    type: 'numerical',
    yearTag: 'JEE Adv Integer',
    prompt:
      'When 1 mole of CrCl₃·6H₂O is treated with excess aqueous AgNO₃, exactly 2 moles of white AgCl precipitate immediately, and the complex has a molar conductivity corresponding to a 1:2 electrolyte. How many H₂O molecules are coordinated INSIDE the coordination sphere per formula unit?',
    numericalAnswer: 5,
    numericalTolerance: 0,
    numericalUnit: 'coordinated H₂O',
    formulaOrRule: '2 mol AgCl ⇒ 2 ionizable Cl⁻ outside ⇒ 1 Cl⁻ inside ⇒ [Cr(H₂O)₅Cl]Cl₂·H₂O (CN = 6)',
    explanation:
      'Precipitation of 2 moles of AgCl proves that 2 Cl⁻ ions are counter-ions outside the coordination sphere, leaving 1 Cl⁻ coordinated to Cr³⁺. Since Cr³⁺ has coordination number 6, 5 H₂O molecules must be inside the coordination sphere and 1 H₂O is lattice water of hydration: [Cr(H₂O)₅Cl]Cl₂·H₂O (pale green hydrate isomer).',
    jeeTrap:
      'The three hydrate isomers of CrCl₃·6H₂O precipitate 3 mol ([Cr(H₂O)₆]Cl₃, violet), 2 mol ([Cr(H₂O)₅Cl]Cl₂·H₂O, pale green), and 1 mol ([Cr(H₂O)₄Cl₂]Cl·2H₂O, dark green) of AgCl.',
  },
  {
    id: 'cc-12',
    domain: 'Coordination Compounds',
    subtopic: 'Ambidentate Ligands & Chelate Effect',
    type: 'multiple',
    yearTag: 'JEE Adv Multi-Correct',
    prompt:
      'Select ALL correct statements regarding ligands, linkage isomerism, and the chelate effect:',
    options: [
      'NO₂⁻ (nitro / nitrito-O), SCN⁻ (thiocyanato / isothiocyanato), and CN⁻ are ambidentate ligands capable of causing linkage isomerism.',
      'The chelate effect (e.g., replacing 6 H₂O by 3 en around Ni²⁺) is primarily driven by a large POSITIVE entropy change (ΔS° > 0).',
      'EDTA⁴⁻ is a hexadentate ligand containing 2 nitrogen donor atoms and 4 carboxylate oxygen donor atoms, forming 5 five-membered chelate rings with Ca²⁺/Mg²⁺.',
      'Tetrahedral complexes of the type [M(a)(b)(c)(d)] are always optically inactive because tetrahedral geometry has a center of inversion.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: '[M(H₂O)₆]²⁺ + 3 en → [M(en)₃]²⁺ + 6 H₂O (4 particles → 7 particles ⇒ ΔS° >> 0 ⇒ ΔG° << 0)',
    explanation:
      'A is TRUE: ambidentate ligands have two alternative donor atoms (only one binds at a time). B is TRUE: replacing monodentate ligands with polydentate chelates increases the total number of free molecules in solution, giving a large favorable +TΔS° term. C is TRUE: EDTA⁴⁻ coordinates via 2 N + 4 O donors, forming 5 five-membered rings. D is FALSE: a regular tetrahedron has NO center of inversion, and [M(a)(b)(c)(d)] IS optically active (chiral)!',
    jeeTrap:
      'Remember both EDTA⁴⁻ counts for JEE Advanced: 6 donor atoms (2 N + 4 O) and 5 five-membered chelate rings in [M(EDTA)]²⁻!',
  },
];
