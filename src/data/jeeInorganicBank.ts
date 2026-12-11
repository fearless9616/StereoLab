import type {
  JeeChapterQuestion,
  JeeQuizChapterMeta,
} from '../chemistry/jeeQuizEngine';

/**
 * Sorted 11-Chapter JEE Inorganic Chemistry Metadata
 * Extracted & curated from:
 *  - Class XI: Full Course Arjuna Topper's Question Booklet (RTP)
 *  - Class XII: Full Course Lakshya Topper's Question Booklet (Final PDF)
 */
export const JEE_INORGANIC_QUIZ_CHAPTERS: JeeQuizChapterMeta[] = [
  {
    id: 'inorg-periodicity',
    order: 1,
    subject: 'inorganic',
    classLevel: 'Class 11',
    title: 'Classification of Elements & Periodicity',
    shortTitle: 'Periodicity',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'inorg-bonding',
    order: 2,
    subject: 'inorganic',
    classLevel: 'Class 11',
    title: 'Chemical Bonding & Molecular Structure',
    shortTitle: 'Chemical Bonding',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'inorg-redox',
    order: 3,
    subject: 'inorganic',
    classLevel: 'Class 11',
    title: 'Redox Reactions & Titration',
    shortTitle: 'Redox Reactions',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'inorg-hydrogen',
    order: 4,
    subject: 'inorganic',
    classLevel: 'Class 11',
    title: 'Hydrogen & Its Compounds',
    shortTitle: 'Hydrogen',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'inorg-sblock',
    order: 5,
    subject: 'inorganic',
    classLevel: 'Class 11',
    title: 's-Block Elements (Groups 1 & 2)',
    shortTitle: 's-Block',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'inorg-pblock-11',
    order: 6,
    subject: 'inorganic',
    classLevel: 'Class 11',
    title: 'p-Block Elements (Groups 13 & 14)',
    shortTitle: 'p-Block (13–14)',
    sourceBook: 'Arjuna Class XI',
  },
  {
    id: 'inorg-coordination',
    order: 7,
    subject: 'inorganic',
    classLevel: 'Class 12',
    title: 'Coordination Compounds',
    shortTitle: 'Coordination',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'inorg-pblock-12',
    order: 8,
    subject: 'inorganic',
    classLevel: 'Class 12',
    title: 'p-Block Elements (Groups 15 to 18)',
    shortTitle: 'p-Block (15–18)',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'inorg-dfblock',
    order: 9,
    subject: 'inorganic',
    classLevel: 'Class 12',
    title: 'd & f-Block Elements',
    shortTitle: 'd & f-Block',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'inorg-salt-analysis',
    order: 10,
    subject: 'inorganic',
    classLevel: 'Class 12',
    title: 'Qualitative Salt Analysis',
    shortTitle: 'Salt Analysis',
    sourceBook: 'Lakshya Class XII',
  },
  {
    id: 'inorg-metallurgy',
    order: 11,
    subject: 'inorganic',
    classLevel: 'Class 12',
    title: 'Metallurgy & Isolation of Elements',
    shortTitle: 'Metallurgy',
    sourceBook: 'Lakshya Class XII',
  },
];

export const JEE_INORGANIC_BANK: JeeChapterQuestion[] = [
  // =========================================================================
  // CH 1: CLASSIFICATION OF ELEMENTS & PERIODICITY (Arjuna Class XI Ch 3)
  // =========================================================================
  {
    id: 'inorg-ch1-01',
    subject: 'inorganic',
    chapterId: 'inorg-periodicity',
    chapterTitle: 'Classification of Elements & Periodicity',
    classLevel: 'Class 11',
    subtopic: 'Second Ionization Enthalpy (IE₂) Reversal',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 3 (Q4)',
    prompt:
      'What is the CORRECT decreasing order of SECOND ionization enthalpy (IE₂) for the Period 2 elements C, N, O, and F?',
    options: [
      'F > O > N > C',
      'C > N > O > F',
      'O > N > F > C',
      'O > F > N > C',
    ],
    correctIndices: [3],
    formulaOrRule: 'Shift 1 electron left for IE₂: C⁺(2p¹), N⁺(2p²), O⁺(2p³ half-filled!), F⁺(2p⁴)',
    explanation:
      'After removing the 1st electron, O⁺ attains the half-filled 2s² 2p³ configuration with maximal exchange energy, while F⁺ is 2s² 2p⁴ with spin-pairing repulsion. Removing an electron from O⁺ therefore costs MORE energy than from F⁺: O (3388) > F (3374) > N (2856) > C (2353 kJ/mol).',
    conceptGapCleared:
      'Never reuse the IE₁ order (N > O) for IE₂! Ionization enthalpy of order n depends on the electronic configuration of the (n−1)+ ion, not the neutral atom.',
    learnSomethingNew:
      'By the exact same one-step-left shift trick, IE₂ of Cu (breaking 3d¹⁰ in Cu⁺) beats Zn (4s¹ in Zn⁺), and IE₂ of Cr (breaking 3d⁵ in Cr⁺) beats Mn (4s¹ in Mn⁺)!',
    jeeTrap:
      'Students blindly pick F > O > N > C assuming highest electronegativity always wins IE₂.',
  },
  {
    id: 'inorg-ch1-02',
    subject: 'inorganic',
    chapterId: 'inorg-periodicity',
    chapterTitle: 'Classification of Elements & Periodicity',
    classLevel: 'Class 11',
    subtopic: 'Ionization Potential Across Period 3 + Noble Gas',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 3 (Q3)',
    prompt:
      'Identify the CORRECT decreasing order of first ionization enthalpy (IE₁) for Ne, Cl, P, S, Mg, and Al:',
    options: [
      'Ne > Cl > P > S > Al > Mg',
      'Ne > Cl > P > S > Mg > Al',
      'Ne > Cl > S > P > Mg > Al',
      'Ne > Cl > S > P > Al > Mg',
    ],
    correctIndices: [1],
    formulaOrRule: 'Period 3 IE₁ double-reversal: Mg (3s²) > Al (3p¹) and P (3p³) > S (3p⁴)',
    explanation:
      'Ne (closed 2p⁶) is highest, followed by Cl (3p⁵). Across Period 3, TWO famous anomalies invert the smooth trend: P (half-filled 3p³) > S (paired 3p⁴), and Mg (penetrating filled 3s²) > Al (higher-energy 3p¹). Thus Ne > Cl > P > S > Mg > Al.',
    conceptGapCleared:
      'Half-filled/filled subshell stability beats a +1 increase in nuclear charge Z only between adjacent groups (2 vs 13 and 15 vs 16), never across two groups (Cl still beats P).',
    learnSomethingNew:
      'Notice the subtle contrast in Period 2 vs Period 3: in Period 2, N > O (1402 vs 1314 kJ/mol), and in Period 3, P > S (1012 vs 1000 kJ/mol), because 3p orbitals are larger so pairing repulsion is smaller!',
    jeeTrap:
      'Watch both reversals simultaneously — many students catch P > S but miss Mg > Al in the same option.',
  },
  {
    id: 'inorg-ch1-03',
    subject: 'inorganic',
    chapterId: 'inorg-periodicity',
    chapterTitle: 'Classification of Elements & Periodicity',
    classLevel: 'Class 11',
    subtopic: 'Electron Affinity Multi-Order Verification',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Concept Gap', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 3 (Q12)',
    prompt:
      'Which of the following electron affinity (magnitude of exothermic ΔegH₁) orders are CORRECT?\n(A) S > O > Se   (B) Cl > F   (C) S > O   (D) O > S   (E) N > P   (F) C > N',
    options: [
      'A, B, C, E',
      'A, B, C, F',
      'B, C, D, E',
      'B, C, F',
    ],
    correctIndices: [3],
    formulaOrRule: 'Group 16 EA: S > Se > Te > Po > O · Group 17 EA: Cl > F > Br > I · Group 15: P > N (N has endothermic ΔegH!)',
    explanation:
      '(B) Cl > F is TRUE (349 vs 328 kJ/mol). (C) S > O is TRUE (200 vs 141 kJ/mol). (F) C > N is TRUE because N has a half-filled 2p³ subshell making electron addition endothermic (+7 kJ/mol) while C is exothermic (−122 kJ/mol). (A) is FALSE because in Group 16, Oxygen drops BELOW EVERY member including Se, Te, and even Po (S > Se > Te > Po > O)! (E) is FALSE because P (−74) > N (+7).',
    conceptGapCleared:
      'Students remember Cl > F > Br > I and wrongly guess S > O > Se for Group 16! Oxygen is so compact that O drops all the way to the VERY BOTTOM of Group 16 (even below Polonium!).',
    learnSomethingNew:
      'Every Period 2 p-block element (C, N, O, F) has LOWER electron affinity than its Period 3 congener (Si, P, S, Cl) due to intense 2p inter-electronic repulsion in the tiny n = 2 shell.',
    jeeTrap:
      'Statement (A) "S > O > Se" is the classic trap that knocks out 80% of JEE aspirants!',
  },
  {
    id: 'inorg-ch1-04',
    subject: 'inorganic',
    chapterId: 'inorg-periodicity',
    chapterTitle: 'Classification of Elements & Periodicity',
    classLevel: 'Class 11',
    subtopic: 'd-Block Contraction & Group 13 Anomalies',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Exception', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · Ch 3 (Q10, Q28)',
    prompt:
      'Select ALL correct statements regarding atomic radii and ionization enthalpies of Group 13 & d-block elements:',
    options: [
      'Atomic radius of Ga (135 pm) is smaller than Al (143 pm) due to poor shielding by 3d¹⁰ electrons.',
      'First ionization enthalpy of Group 13 follows the W-shaped order: B > Tl > Ga > Al > In.',
      'Atomic radius of Ni < Pd ≈ Pt because of 4f¹⁴ lanthanoid contraction.',
      'First ionization enthalpy of Aluminium is slightly greater than that of Gallium.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Group 13 Radius: B < Ga < Al < In < Tl · Group 13 IE₁: B > Tl > Ga > Al > In',
    explanation:
      'A is TRUE (d-block contraction shrinks Ga below Al). B is TRUE (4f¹⁴ contraction pushes Tl to 589 kJ/mol > Ga 579 > Al 578 > In 558). C is TRUE (Ni 124 pm < Pd 137 pm ≈ Pt 139 pm). D is FALSE: Ga (579 kJ/mol) has slightly HIGHER IE₁ than Al (578 kJ/mol)!',
    conceptGapCleared:
      'Poor shielding of 3d¹⁰ (before Ga) and 4f¹⁴ (before Tl and 5d metals) simultaneously shrinks atomic radius AND increases Z_eff, driving IE₁ upward.',
    learnSomethingNew:
      'The "W-curve" of Group 13 IE₁ (B > Tl > Ga > Al > In) mirrors a parallel anomaly in Group 14 where Pb has HIGHER IE₁ than Sn (715 vs 709 kJ/mol) for the exact same 4f¹⁴ reason!',
    jeeTrap:
      'Option D looks tempting because "IE decreases down a group"—always check Ga vs Al (Ga > Al) and Tl vs In/Al/Ga (Tl beats all three!).',
  },
  {
    id: 'inorg-ch1-05',
    subject: 'inorganic',
    chapterId: 'inorg-periodicity',
    chapterTitle: 'Classification of Elements & Periodicity',
    classLevel: 'Class 11',
    subtopic: 'Slater’s Rules & Amphoteric Oxides',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 3 (Slater & Oxides)',
    prompt:
      'Using Slater’s Rules, calculate the effective nuclear charge (Z_eff) experienced by a 4s valence electron in neutral Zinc (Zn, Z = 30). Give your answer to two decimal places.',
    numericalAnswer: 4.35,
    numericalTolerance: 0.02,
    numericalUnit: 'Z_eff',
    formulaOrRule: 'Zn: (1s²)(2s,2p)⁸(3s,3p)⁸(3d¹⁰)(4s²) · σ = 0.35(same) + 0.85(n−1) + 1.00(≤n−2)',
    explanation:
      'For a 4s electron in Zn (Z = 30): 1 other 4s electron contributes 1 × 0.35 = 0.35; ALL 18 electrons in n = 3 (3s² 3p⁶ 3d¹⁰) contribute 18 × 0.85 = 15.30; the 10 electrons in n ≤ 2 contribute 10 × 1.00 = 10.00. Total σ = 25.65 ⇒ Z_eff = 30 − 25.65 = 4.35.',
    conceptGapCleared:
      'Students often multiply 3d¹⁰ by 1.00 instead of 0.85! The 1.00 factor applies to inner shells (≤ n−2) OR to electrons left of a target d/f electron—for a target ns/np electron, EVERY electron in (n−1) including 3d uses 0.85.',
    learnSomethingNew:
      'Across the 3d series (Sc to Zn), each added 3d electron increases Z by +1.00 while shielding the 4s electron by only 0.85—so Z_eff on 4s grows by +0.15 per element (from 3.00 in Sc to 4.35 in Zn)!',
    jeeTrap:
      'Always check whether the target electron is in 4s (uses 0.85 for 3d) or in 3d (uses 0.35 for other 3d and 1.00 for all s/p below it).',
  },

  // =========================================================================
  // CH 2: CHEMICAL BONDING & MOLECULAR STRUCTURE (Arjuna Class XI Ch 4)
  // =========================================================================
  {
    id: 'inorg-ch2-01',
    subject: 'inorganic',
    chapterId: 'inorg-bonding',
    chapterTitle: 'Chemical Bonding & Molecular Structure',
    classLevel: 'Class 11',
    subtopic: 'Hydrolysis Mechanism of BCl₃ vs NCl₃',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'Concept Gap', 'Mechanism'],
    sourceRef: 'Arjuna XI · Ch 4 (Q10)',
    prompt:
      'Select the CORRECT statement regarding the complete hydrolysis of BCl₃ and NCl₃ with water:',
    options: [
      'NCl₃ is hydrolysed to give HOCl, whereas BCl₃ does not hydrolyse.',
      'Both NCl₃ and BCl₃ give HCl on hydrolysis.',
      'NCl₃ gives HOCl (and NH₃), whereas BCl₃ gives HCl (and H₃BO₃).',
      'Both NCl₃ and BCl₃ give HOCl on hydrolysis.',
    ],
    correctIndices: [2],
    formulaOrRule: 'NCl₃ + 3H₂O → NH₃ + 3HOCl  |  BCl₃ + 3H₂O → H₃BO₃ + 3HCl',
    explanation:
      'In BCl₃, Boron has a vacant 2p orbital and is less electronegative than Cl (Bδ⁺–Clδ⁻), so water’s oxygen attacks Boron, releasing HCl + H₃BO₃. In NCl₃, Nitrogen has NO vacant d-orbitals (Period 2) and holds a lone pair; instead, Chlorine uses its vacant 3d orbitals to accept H₂O’s lone pair, yielding NH₃ + 3HOCl!',
    conceptGapCleared:
      'Hydrolysis products are NOT guessed by oxidation number alone—the site of nucleophilic attack by H₂O depends on which atom has an accessible vacant orbital (2p on B vs 3d on Cl in NCl₃).',
    learnSomethingNew:
      'Compare NCl₃ with PCl₃: Phosphorus HAS vacant 3d orbitals (Period 3), so H₂O attacks P directly: PCl₃ + 3H₂O → H₃PO₃ + 3HCl! Even more striking: NF₃ does NOT hydrolyse at all because neither N nor F has vacant d-orbitals!',
    jeeTrap:
      'Students blindly write HCl for every covalent chloride—NCl₃ → HOCl + NH₃ is an all-time JEE favorite.',
  },
  {
    id: 'inorg-ch2-02',
    subject: 'inorganic',
    chapterId: 'inorg-bonding',
    chapterTitle: 'Chemical Bonding & Molecular Structure',
    classLevel: 'Class 11',
    subtopic: '3c–2e⁻ Banana Bonds vs 3c–4e⁻ Bridges',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 4 (Q5)',
    prompt:
      'Which of the following polymeric Beryllium compounds contain 3-centered 2-electron (3c–2e⁻) banana bonds?\n(i) [BeF₂]ₙ   (ii) [Be(CH₃)₂]ₙ   (iii) [BeCl₂]ₙ   (iv) [BeH₂]ₙ',
    options: [
      '(i) and (ii)',
      '(ii) and (iii)',
      '(ii) and (iv)',
      '(iii) and (iv)',
    ],
    correctIndices: [2],
    formulaOrRule: '3c–2e⁻ bridge requires bridging atom WITHOUT lone pair (H, CH₃) · Halogens (F, Cl) donate lone pairs → 3c–4e⁻ bridges',
    explanation:
      'In [BeH₂]ₙ and [Be(CH₃)₂]ₙ, the bridging H and CH₃ groups possess NO lone pairs to donate, so one σ-bond electron pair is shared across two Be atoms forming 3c–2e⁻ electron-deficient banana bonds. In [BeF₂]ₙ and [BeCl₂]ₙ, F and Cl have lone pairs that form coordinate bonds to adjacent Be atoms, creating 3c–4e⁻ bridges.',
    conceptGapCleared:
      'Not every polymeric bridge in electron-deficient Be/Al compounds is a 3c–2e⁻ banana bond! Check whether the bridging group has a lone pair: H/Me → 3c–2e⁻; Cl/F/OH/OR → 3c–4e⁻.',
    learnSomethingNew:
      'The exact same rule separates Al₂(CH₃)₆ (two 3c–2e⁻ methyl bridges) from Al₂Cl₆ and Al₂(OH)₆ (two 3c–4e⁻ coordinate bridges)!',
    jeeTrap:
      'Students immediately mark [BeCl₂]ₙ as 3c–2e⁻ because they remember "BeCl₂ is a polymeric chain."',
  },
  {
    id: 'inorg-ch2-03',
    subject: 'inorganic',
    chapterId: 'inorg-bonding',
    chapterTitle: 'Chemical Bonding & Molecular Structure',
    classLevel: 'Class 11',
    subtopic: 'pπ–dπ Backbonding, Isotope Polarity & Cumulene Planes',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Multi-Concept', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 4 (Q4)',
    prompt:
      'Which of the following statements is INCORRECT?',
    options: [
      'Ethyne gas is more soluble in acetone than in water.',
      'CH₃F is more polar than CD₃F because deuterium (D) is less electronegative than hydrogen (H).',
      'Silyl isocyanate (SiH₃NCO) is linear around N, whereas methyl isocyanate (CH₃NCO) is bent around N.',
      'In pentatetraene (CH₂=C=C=C=CH₂), the two H atoms on one terminal carbon lie in a plane perpendicular to the plane of the two H atoms on the other terminal carbon.',
    ],
    correctIndices: [1],
    formulaOrRule: 'C–D bond is shorter than C–H (lower zero-point energy) ⇒ D has stronger +I effect ⇒ CD₃F is MORE polar than CH₃F',
    explanation:
      'Statement B is INCORRECT! Deuterium (D) is MORE electron-donating (+I) than protium (H) due to shorter average C–D bond length (smaller anharmonic zero-point vibration), pushing more electron density toward F and making μ(CD₃F) > μ(CH₃F). A is TRUE (acidic sp C–H forms H-bonds with acetone carbonyl O). C is TRUE (N lone pair delocalizes into vacant 3d of Si via pπ–dπ backbonding, rehybridizing N to sp linear!). D is TRUE (4 consecutive C=C double bonds = even count ⇒ orthogonal terminal planes).',
    conceptGapCleared:
      'Deuterium (D) behaves as slightly LESS electronegative / MORE +I than H—not less polar! Hence CD₃F has a larger dipole moment than CH₃F.',
    learnSomethingNew:
      'Similarly, N(SiH₃)₃ (trisilylamine) is trigonal PLANAR (sp²) and a very weak base due to pπ–dπ backbonding into Si 3d orbitals, whereas N(CH₃)₃ is pyramidal (sp³)!',
    jeeTrap:
      'Statement D trips students who forget the cumulene parity rule: EVEN number of C=C bonds (2, 4...) → perpendicular terminal planes; ODD number (1, 3...) → coplanar!',
  },
  {
    id: 'inorg-ch2-04',
    subject: 'inorganic',
    chapterId: 'inorg-bonding',
    chapterTitle: 'Chemical Bonding & Molecular Structure',
    classLevel: 'Class 11',
    subtopic: 'Bent’s Rule & Bond Angle Ordering',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 4 (Q8)',
    prompt:
      'Which of the following thionyl halides has the SMALLEST X–S–X bond angle?',
    options: ['OSF₂', 'OSCl₂', 'OSBr₂', 'OSI₂'],
    correctIndices: [0],
    formulaOrRule: 'Bent’s Rule: More electronegative terminal atom (F) pulls bond pair away & prefers higher p-character ⇒ smallest X–S–X angle',
    explanation:
      'In OSX₂ (trigonal pyramidal around S with one lone pair and one S=O double bond), Fluorine has the highest electronegativity. By Bent’s rule, the S–F hybrid orbitals carry maximum p-character (minimum s-character), and the bonding electron pairs sit farthest from S, minimizing bp–bp repulsion. Therefore OSF₂ has the smallest X–S–X angle (~92.8° < OSCl₂ 96.1° < OSBr₂ 98°).',
    conceptGapCleared:
      'As surrounding atom electronegativity INCREASES (I → Br → Cl → F), the central bond angle DECREASES (same trend as PF₃ < PCl₃ < PBr₃ < PI₃, except when backbonding/sterics intervene).',
    learnSomethingNew:
      'Watch the classic exception to this rule: in NF₃ (102.5°) vs NH₃ (107°), F lowers the angle, whereas in OF₂ (103°) vs OCl₂ (111°), bulky Cl atoms push apart sterically (and pπ–dπ repulsions) beyond the tetrahedral 109.5°!',
    jeeTrap:
      'Never confuse central-atom electronegativity trend (H₂O > H₂S > H₂Se) with terminal-atom electronegativity trend (OSF₂ < OSCl₂ < OSBr₂)!',
  },
  {
    id: 'inorg-ch2-05',
    subject: 'inorganic',
    chapterId: 'inorg-bonding',
    chapterTitle: 'Chemical Bonding & Molecular Structure',
    classLevel: 'Class 11',
    subtopic: 'Dipole Moment & Bent’s Rule Axial Placement',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick', 'Multi-Concept'],
    sourceRef: 'Arjuna XI · Ch 4 (Q48)',
    prompt:
      'Find the total number of species among the following that have a NON-ZERO net dipole moment (μ ≠ 0):\ncis-N₂F₂,  trans-N₂F₂,  SO₃,  XeF₄,  SF₄,  PCl₃F₂ (most stable isomer),  O₃',
    numericalAnswer: 3,
    numericalTolerance: 0,
    numericalUnit: 'polar species',
    formulaOrRule: 'Polar (μ ≠ 0): cis-N₂F₂, SF₄ (see-saw), O₃ (bent with formal charge asymmetry) · Non-polar (μ = 0): trans-N₂F₂, SO₃, XeF₄, PCl₃F₂',
    explanation:
      'cis-N₂F₂ is polar (both F on same side). trans-N₂F₂ has inversion symmetry (μ = 0). SO₃ (trigonal planar, μ = 0) and XeF₄ (square planar, μ = 0) cancel symmetrically. SF₄ (see-saw, 1 lone pair) is polar. In PCl₃F₂, Bent’s rule forces both electronegative F atoms into the two AXIAL positions (180° apart) and all three Cl atoms into the equatorial plane (120° apart) → complete cancellation (μ = 0)! Ozone (O₃) is bent (sp² central O⁺ with terminal O⁻/O⁰ resonance) → polar (μ = 0.53 D). Total = 3.',
    conceptGapCleared:
      'Two mega-traps in one question: (1) Homonuclear O₃ IS polar (0.53 D) because the central sp² oxygen carries a lone pair and positive formal charge relative to terminal oxygens; (2) PCl₃F₂ is NON-POLAR because both F atoms occupy axial sites by Bent’s rule!',
    learnSomethingNew:
      'Contrast PCl₃F₂ (μ = 0, both F axial) with PCl₂F₃ (μ ≠ 0, two F axial + one F equatorial breaks equatorial symmetry)!',
    jeeTrap:
      'Students routinely forget either O₃ (assuming "all O atoms ⇒ μ = 0") or mark PCl₃F₂ as polar.',
  },

  // =========================================================================
  // CH 3: REDOX REACTIONS & TITRATION (Arjuna Class XI Ch 7)
  // =========================================================================
  {
    id: 'inorg-ch3-01',
    subject: 'inorganic',
    chapterId: 'inorg-redox',
    chapterTitle: 'Redox Reactions & Titration',
    classLevel: 'Class 11',
    subtopic: 'Multi-Atom n-Factor Calculation',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 7 (Q39)',
    prompt:
      'What are the n-factors (electrons lost per mole of reductant) for the complete oxidations: (I) CrI₃ → CrO₄²⁻ + IO₄⁻  and  (II) As₂S₃ → AsO₄³⁻ + SO₄²⁻?',
    options: [
      '(I) 27 and (II) 28',
      '(I) 24 and (II) 28',
      '(I) 27 and (II) 24',
      '(I) 3 and (II) 28',
    ],
    correctIndices: [0],
    formulaOrRule: 'CrI₃: Cr(+3→+6) = 3, 3×I(−1→+7) = 24 ⇒ n.f = 27 · As₂S₃: 2×As(+3→+5) = 4, 3×S(−2→+6) = 24 ⇒ n.f = 28',
    explanation:
      'In CrI₃, BOTH Cr and I are oxidized: Cr goes from +3 to +6 (+3 e⁻) and three I⁻ go from −1 to +7 (3 × 8 = 24 e⁻), giving n-factor = 3 + 24 = 27. In As₂S₃, two As go from +3 to +5 (2 × 2 = 4 e⁻) and three S²⁻ go from −2 to +6 (3 × 8 = 24 e⁻), giving n-factor = 4 + 24 = 28.',
    conceptGapCleared:
      'When multiple elements inside a single formula unit get oxidized simultaneously, sum the electron changes of EVERY oxidized atom (multiplied by its stoichiometry) to get the true n-factor.',
    learnSomethingNew:
      'Using this exact rule on FeS₂ → Fe₂O₃ + SO₂ gives n-factor = 1 (Fe²⁺→Fe³⁺) + 2 × 5 (S₂²⁻ average −1 → +4) = 11! (Because pyrite contains a persulfide S₂²⁻ ion, NOT S²⁻!).',
    jeeTrap:
      'In CrI₃, forgetting to multiply the iodide change (+8) by 3 gives 11 instead of 27.',
  },
  {
    id: 'inorg-ch3-02',
    subject: 'inorganic',
    chapterId: 'inorg-redox',
    chapterTitle: 'Redox Reactions & Titration',
    classLevel: 'Class 11',
    subtopic: 'Iodometric Estimation of CuSO₄',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 7 (Q42)',
    prompt:
      '0.19 mole of CuSO₄ is added to excess aqueous KI solution (forming white Cu₂I₂ precipitate and I₂). The liberated I₂ is completely titrated with 1 M Na₂S₂O₃ (hypo) solution. Calculate the volume (in mL) of 1 M hypo required.',
    numericalAnswer: 190,
    numericalTolerance: 0.5,
    numericalUnit: 'mL',
    formulaOrRule: '2Cu²⁺ + 4I⁻ → Cu₂I₂ + I₂ and I₂ + 2S₂O₃²⁻ → S₄O₆²⁻ + 2I⁻  ⇒  1 mol Cu²⁺ ≡ 1 mol Na₂S₂O₃!',
    explanation:
      'Look at the net electron equivalence: Cu²⁺ → Cu⁺ (n-factor = 1) and S₂O₃²⁻ → ½ S₄O₆²⁻ (n-factor = 1). By the Law of Chemical Equivalence, moles of hypo = moles of CuSO₄ = 0.19 mol. Since M = 1 M, Volume = 0.19 L = 190 mL!',
    conceptGapCleared:
      'You do NOT need to balance intermediate I₂ stoichiometry separately—because Cu²⁺ (n=1) and Na₂S₂O₃ (n=1) share identical n-factors, eq(Cu²⁺) = eq(I₂) = eq(Na₂S₂O₃) directly gives 1:1 molar equivalence.',
    learnSomethingNew:
      'Notice why CuI₂ does not exist: Cu²⁺ is strong enough to oxidize I⁻ to I₂, spontaneously collapsing into white insoluble Cu₂I₂ (Cu⁺, 3d¹⁰)!',
    jeeTrap:
      'Students often multiply or divide by 2 when converting Cu²⁺ → ½ I₂ → 1 S₂O₃²⁻ and get 95 mL or 380 mL.',
  },
  {
    id: 'inorg-ch3-03',
    subject: 'inorganic',
    chapterId: 'inorg-redox',
    chapterTitle: 'Redox Reactions & Titration',
    classLevel: 'Class 11',
    subtopic: 'Disproportionation Balancing in Basic Medium',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Mechanism'],
    sourceRef: 'Arjuna XI · Ch 7 (Q48)',
    prompt:
      'When the disproportionation equation  __Br₂ + __OH⁻ → __Br⁻ + __BrO₃⁻ + __H₂O  is balanced with the smallest positive integer coefficients, what is the stoichiometric coefficient of OH⁻?',
    numericalAnswer: 6,
    numericalTolerance: 0,
    numericalUnit: 'coefficient of OH⁻',
    formulaOrRule: '3Br₂ + 6OH⁻ → 5Br⁻ + BrO₃⁻ + 3H₂O',
    explanation:
      'Reduction half: Br₂ + 2e⁻ → 2Br⁻ (×5). Oxidation half: Br₂ + 12OH⁻ → 2BrO₃⁻ + 6H₂O + 10e⁻ (×1). Adding gives 6Br₂ + 12OH⁻ → 10Br⁻ + 2BrO₃⁻ + 6H₂O. Dividing by 2 yields the smallest integer equation: 3Br₂ + 6OH⁻ → 5Br⁻ + BrO₃⁻ + 3H₂O. Coefficient of OH⁻ = 6.',
    conceptGapCleared:
      'Always check at the end of half-reaction balancing whether ALL coefficients share a common factor (here 2) — JEE explicitly asks for the "smallest integer coefficients"!',
    learnSomethingNew:
      'In COLD dilute NaOH, Cl₂ gives Cl⁻ + ClO⁻ (ratio 1:1), whereas in HOT conc. NaOH, Cl₂/Br₂/I₂ gives X⁻ + XO₃⁻ (ratio 5:1) with n-factor of X₂ = 10/6 = 5/3!',
    jeeTrap:
      'Forgetting to divide the combined half-reactions by 2 gives 12 instead of 6.',
  },
  {
    id: 'inorg-ch3-04',
    subject: 'inorganic',
    chapterId: 'inorg-redox',
    chapterTitle: 'Redox Reactions & Titration',
    classLevel: 'Class 11',
    subtopic: 'Oxidation State via Permanganate Titration',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 7 (Q45)',
    prompt:
      'A solution containing 2.68 × 10⁻³ mol of Aⁿ⁺ ions requires 1.61 × 10⁻³ mol of MnO₄⁻ for complete oxidation of Aⁿ⁺ to AO₃⁻ in acidic medium. What is the integer value of n?',
    numericalAnswer: 2,
    numericalTolerance: 0,
    numericalUnit: 'n',
    formulaOrRule: 'eq(Aⁿ⁺) = eq(MnO₄⁻)  ⇒  2.68×10⁻³ × (5 − n) = 1.61×10⁻³ × 5',
    explanation:
      'In AO₃⁻, oxidation state of A is +5 (since 3 O atoms contribute −6 and overall charge is −1). In acidic medium, MnO₄⁻ → Mn²⁺ has n-factor = 5. Equating equivalents: 2.68 × (5 − n) = 1.61 × 5 = 8.05 ⇒ 5 − n = 8.05 / 2.68 = 3.00 ⇒ n = 2.',
    conceptGapCleared:
      'In acidic medium MnO₄⁻ has n-factor 5 (Mn⁺⁷ → Mn²⁺), in neutral/faintly alkaline medium n = 3 (→ MnO₂), and in strongly alkaline medium n = 1 (→ MnO₄²⁻).',
    learnSomethingNew:
      'This exact stoichiometry matches Vanadium chemistry (VO²⁺ / V²⁺ → VO₃⁻) which is one of the classic redox titrations in JEE Advanced.',
    jeeTrap:
      'Compute the oxidation state of A in AO₃⁻ carefully: x + 3(−2) = −1 ⇒ x = +5 (not +6!).',
  },

  // =========================================================================
  // CH 4: HYDROGEN & ITS COMPOUNDS (Arjuna Class XI Ch 17)
  // =========================================================================
  {
    id: 'inorg-ch4-01',
    subject: 'inorganic',
    chapterId: 'inorg-hydrogen',
    chapterTitle: 'Hydrogen & Its Compounds',
    classLevel: 'Class 11',
    subtopic: 'Hydride Properties & Isotopic Bond Strength',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Multi-Concept', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 17 (Q8)',
    prompt:
      'Which of the following orders are CORRECT?\n(A) TiH₂ < BeH₂ < CaH₂ — Electrical conductance\n(B) LiH < NaH < CsH — Ionic character\n(C) F–F < H–H < D–D — Bond dissociation enthalpy\n(D) H₂O < MgH₂ < NaH — Reducing character',
    options: [
      '(A), (B) and (C)',
      '(B), (C) and (D)',
      '(A), (C) and (D)',
      '(A), (B), (C) and (D)',
    ],
    correctIndices: [1],
    formulaOrRule: 'Metallic hydride TiH₂ conducts like a metal > ionic CaH₂ (solid insulator) > covalent BeH₂ · BDE: D–D (443) > H–H (436) > F–F (159 kJ/mol)',
    explanation:
      '(A) is FALSE: TiH₂ is an interstitial/metallic hydride with high metallic electrical conductance (TiH₂ >> CaH₂ > BeH₂). (B) is TRUE: down Group 1, lower IE makes CsH most ionic. (C) is TRUE: D–D has lower zero-point vibrational energy than H–H, so D–D has higher bond dissociation enthalpy than H–H, and both crush weak F–F! (D) is TRUE: ionic NaH (H⁻) is a much stronger reducing agent than covalent/polymeric MgH₂ and H₂O.',
    conceptGapCleared:
      'D–D is STRONGER than H–H (443.3 vs 435.9 kJ/mol) because heavier deuterium sits deeper in the potential well (lower zero-point energy), requiring more energy to dissociate!',
    learnSomethingNew:
      'This exact zero-point energy effect causes the Primary Kinetic Isotope Effect (k_H / k_D ≈ 6–7) in organic E2/oxidation mechanisms where C–H breaks in the rate-determining step!',
    jeeTrap:
      'Students often think ionic CaH₂ conducts better than TiH₂ in the solid state—ionic solids do NOT conduct electricity unless molten or dissolved, whereas metallic TiH₂ conducts in the solid state!',
  },
  {
    id: 'inorg-ch4-02',
    subject: 'inorganic',
    chapterId: 'inorg-hydrogen',
    chapterTitle: 'Hydrogen & Its Compounds',
    classLevel: 'Class 11',
    subtopic: 'Volume Strength & % (w/v) of H₂O₂',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 17 (Q9)',
    prompt:
      'A 100 cm³ sample of hydrogen peroxide (H₂O₂) is labelled "20 volumes". What is its approximate percentage strength (% w/v)?',
    options: [
      '10% (w/v) H₂O₂',
      '90% (w/v) H₂O₂',
      '6% (w/v) H₂O₂',
      '12% (w/v) H₂O₂',
    ],
    correctIndices: [2],
    formulaOrRule: 'Volume Strength V = 11.2 × M = 5.6 × N  |  % (w/v) = (34 / 112) × V ≈ 0.3035 × V',
    explanation:
      '2H₂O₂ → 2H₂O + O₂. 2 moles (68 g) of H₂O₂ give 22.4 L of O₂ at STP. Thus 1 L of "20 V" H₂O₂ liberates 20 L O₂, requiring (68/22.4) × 20 = 60.7 g/L = 6.07 g per 100 mL ≈ 6% (w/v).',
    conceptGapCleared:
      'Memorize the instant shortcut: "10 V" H₂O₂ ≈ 3% (w/v), "20 V" ≈ 6% (w/v), "100 V" (Perhydrol) ≈ 30% (w/v)!',
    learnSomethingNew:
      'Using IUPAC STP (1 bar, 273 K where molar volume = 22.7 L), V = 11.35 × M — JEE accepts 11.2 × M (old STP) for standard textbook values like 10 V = 3%, 20 V = 6%.',
    jeeTrap:
      'Do not confuse g/L (60 g/L) with % w/v (g per 100 mL = 6%).',
  },
  {
    id: 'inorg-ch4-03',
    subject: 'inorganic',
    chapterId: 'inorg-hydrogen',
    chapterTitle: 'Hydrogen & Its Compounds',
    classLevel: 'Class 11',
    subtopic: 'Ortho-Hydrogen vs Para-Hydrogen Spin Isomers',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Concept Gap', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 17 (Q25)',
    prompt:
      'Ortho-hydrogen (o-H₂, parallel nuclear spins) and para-hydrogen (p-H₂, antiparallel nuclear spins) exist in equilibrium:  o-H₂ ⇌ p-H₂ + 0.09 kJ. Which statement is CORRECT?',
    options: [
      'The percentage of o-H₂ decreases with increase in temperature.',
      'The percentage of p-H₂ increases with decrease in temperature (approaching 100% near 0 K).',
      'At room temperature (298 K), ordinary H₂ is 75% para-H₂ and 25% ortho-H₂.',
      'Pure ortho-hydrogen can be obtained by cooling H₂ gas to 20 K.',
    ],
    correctIndices: [1],
    formulaOrRule: 'o-H₂ ⇌ p-H₂ (ΔH < 0) · At 0 K → 100% p-H₂ · At ≥ 300 K → 75% o-H₂ : 25% p-H₂ (3:1 statistical limit)',
    explanation:
      'Because o-H₂ → p-H₂ is exothermic, Le Chatelier’s principle shifts equilibrium toward p-H₂ as temperature DECREASES (reaching ~100% pure para-H₂ at 20 K). At room temperature and above, nuclear spin degeneracy (3 symmetric triplet states for ortho vs 1 antisymmetric singlet for para) locks the ratio at 75% ortho : 25% para.',
    conceptGapCleared:
      'Pure PARA-hydrogen CAN be isolated by cooling to ~20 K, whereas pure ORTHO-hydrogen can NEVER exceed 75% simply by heating!',
    learnSomethingNew:
      'Ortho- and para-H₂ have identical chemical properties but different thermal conductivities, specific heats, and boiling points — liquid H₂ rocket fuel must be catalytically converted to para-H₂ so exothermic o→p conversion does not boil off the tank!',
    jeeTrap:
      'Watch the 75:25 direction at room temperature: 75% ORTHO, 25% PARA (not the other way around).',
  },
  {
    id: 'inorg-ch4-04',
    subject: 'inorganic',
    chapterId: 'inorg-hydrogen',
    chapterTitle: 'Hydrogen & Its Compounds',
    classLevel: 'Class 11',
    subtopic: 'H₂O₂ Open-Book Structure & Water Softening',
    type: 'numerical',
    level: 'JEE Mains',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Arjuna XI · Ch 17 (Q32)',
    prompt:
      'Two H₂O₂ samples labelled "10 V" (0.5 L) and "20 V" (0.5 L) are mixed together, and the resulting 1 L mixture is diluted with double its volume (2 L) of water. What is the volume strength of the final solution?',
    numericalAnswer: 5,
    numericalTolerance: 0.1,
    numericalUnit: 'V',
    formulaOrRule: 'V_final = (V₁·Vol₁ + V₂·Vol₂) / Vol_total',
    explanation:
      'Before dilution: total O₂ capacity = (10 × 0.5) + (20 × 0.5) = 5 + 10 = 15 L of O₂ in 1 L mixture (15 V). Adding double its volume (2 L) of water brings total volume to 1 + 2 = 3 L. Final volume strength = 15 / 3 = 5 V.',
    conceptGapCleared:
      '"Diluted WITH double volume of water" adds 2 L to 1 L → final volume = 3 L (NOT 2 L, which would be "diluted TO double volume")!',
    learnSomethingNew:
      'In gas-phase H₂O₂, the dihedral angle is 111.5° (O–O = 147.5 pm), while in solid crystalline H₂O₂, intermolecular H-bonding squeezes the dihedral angle down to 90.2°!',
    jeeTrap:
      'Always read "diluted WITH double volume" (×3 total) vs "diluted TO double volume" (×2 total) in JEE numericals.',
  },

  // =========================================================================
  // CH 5: s-BLOCK ELEMENTS (Arjuna Class XI Ch 16)
  // =========================================================================
  {
    id: 'inorg-ch5-01',
    subject: 'inorganic',
    chapterId: 'inorg-sblock',
    chapterTitle: 's-Block Elements (Groups 1 & 2)',
    classLevel: 'Class 11',
    subtopic: 'Solid-State Bicarbonate H-Bonding (KHCO₃ vs NaHCO₃)',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'NCERT Trap', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 16 (Q10)',
    prompt:
      'In solid crystalline KHCO₃, the bicarbonate ions (HCO₃⁻) exist as hydrogen-bonded:',
    options: ['Monomers', 'Dimers', 'Infinite polymeric chains', 'Isolated H⁺ and CO₃²⁻ ions'],
    correctIndices: [1],
    formulaOrRule: 'Solid KHCO₃ → H-bonded DIMERS (HCO₃⁻)₂  |  Solid NaHCO₃ → infinite H-bonded POLYMERS (HCO₃⁻)ₙ',
    explanation:
      'In solid KHCO₃, larger K⁺ ions pack around discrete cyclic hydrogen-bonded DIMERS of two HCO₃⁻ ions. By contrast, in solid NaHCO₃, HCO₃⁻ ions link head-to-tail into infinite polymeric chains!',
    conceptGapCleared:
      'Students assume NaHCO₃ and KHCO₃ share the same solid-state structure—KHCO₃ forms DIMERS while NaHCO₃ forms POLYMERS, which also explains why KHCO₃ is far more soluble in water (preventing K₂CO₃ manufacture via the Solvay process!).',
    learnSomethingNew:
      'Even weirder in Group 1 bicarbonates: LiHCO₃ does NOT exist in the solid state at all—it exists only in aqueous solution because tiny Li⁺ polarizes HCO₃⁻ too strongly!',
    jeeTrap:
      'Watch whether the question asks about NaHCO₃ (polymeric chain) or KHCO₃ (dimer).',
  },
  {
    id: 'inorg-ch5-02',
    subject: 'inorganic',
    chapterId: 'inorg-sblock',
    chapterTitle: 's-Block Elements (Groups 1 & 2)',
    classLevel: 'Class 11',
    subtopic: 'Solvay Process & Solubility Trap',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 16 (Q1, Q9)',
    prompt:
      'A doctor accidentally administers dilute soluble Ba(NO₃)₂ instead of BaSO₄ for a gastrointestinal X-ray. Which reagent should be given immediately to prevent toxic Ba²⁺ absorption?',
    options: ['NaCl', 'Na₂SO₄', 'Na₂CO₃', 'NH₄Cl'],
    correctIndices: [1],
    formulaOrRule: 'Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄↓ (Ksp ≈ 1.1 × 10⁻¹⁰, insoluble even in stomach HCl!)',
    explanation:
      'Adding Na₂SO₄ immediately precipitates soluble toxic Ba²⁺ as completely insoluble BaSO₄. Importantly, BaSO₄ is insoluble even in acidic gastric juice (HCl), whereas BaCO₃ formed from Na₂CO₃ would redissolve in stomach acid (BaCO₃ + 2HCl → BaCl₂ + H₂O + CO₂)!',
    conceptGapCleared:
      'Why Na₂SO₄ beats Na₂CO₃: although both BaSO₄ and BaCO₃ are water-insoluble, BaCO₃ dissolves readily in stomach HCl releasing toxic Ba²⁺ again, while BaSO₄ stays rock-solid in acid!',
    learnSomethingNew:
      'Down Group 2, sulfate solubility DECREASES sharply (BeSO₄ > MgSO₄ >> CaSO₄ > SrSO₄ > BaSO₄) because hydration enthalpy of larger M²⁺ drops much faster than lattice enthalpy with the already-large SO₄²⁻ ion!',
    jeeTrap:
      'Do not pick Na₂CO₃—remember stomach HCl decomposes carbonates!',
  },
  {
    id: 'inorg-ch5-03',
    subject: 'inorganic',
    chapterId: 'inorg-sblock',
    chapterTitle: 's-Block Elements (Groups 1 & 2)',
    classLevel: 'Class 11',
    subtopic: 'Group 2 Flame Test & Anomalous Magnesium/Beryllium',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 16 (Q4)',
    prompt:
      'Which of the following statements about s-block metals is INCORRECT?',
    options: [
      'The atomic radius of Na is greater than that of Mg.',
      'The metallic bond in Mg is stronger than the metallic bond in Na.',
      'Melting and boiling points of Mg are lower than those of Ca.',
      'Both Mg and Ca impart characteristic colors to the Bunsen burner flame.',
    ],
    correctIndices: [3],
    formulaOrRule: 'Be and Mg have very high IE₁ → Bunsen flame energy cannot excite their valence e⁻ → NO flame color!',
    explanation:
      'Statement D is INCORRECT: Be and Mg atoms are small with tightly held ns² valence electrons, so an ordinary Bunsen flame lacks enough energy to excite them—they give NO flame color! Ca gives brick-red, Sr crimson-red, and Ba apple-green. Note that C is TRUE: Mg (650°C) has an anomalously LOWER melting point than Ca (842°C) due to its hcp crystal packing vs fcc Ca.',
    conceptGapCleared:
      'Many students think C is wrong because melting point usually falls down Group 2—in fact, Group 2 melting points are Be > Ca > Sr > Ba > Mg (Mg is the LOWEST in the entire group!).',
    learnSomethingNew:
      'Not only melting point—Mg also has a lower boiling point than Ca, and Ca has a lower density (1.55 g/cm³) than Mg (1.74 g/cm³) due to vacant 3d orbitals expanding Ca’s lattice!',
    jeeTrap:
      'Option C is a famous decoy that looks false if you forget Mg’s melting-point dip.',
  },
  {
    id: 'inorg-ch5-04',
    subject: 'inorganic',
    chapterId: 'inorg-sblock',
    chapterTitle: 's-Block Elements (Groups 1 & 2)',
    classLevel: 'Class 11',
    subtopic: 'Diagonal Relationship (Be–Al) & Solution Compatibility',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 16 (Q19, Q20, Q22)',
    prompt:
      'Select ALL correct statements regarding Group 1 & 2 compounds:',
    options: [
      'Li₂CO₃ is sparingly soluble in water and LiHCO₃ cannot be isolated as a solid.',
      'NaHCO₃ and NaOH cannot coexist in aqueous solution without reacting.',
      'BeCO₃ is thermally unstable and must be stored in an atmosphere of CO₂.',
      'BeF₂ reacts with NaF to form a complex in which Be is part of the cation.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'NaHCO₃ + NaOH → Na₂CO₃ + H₂O  |  BeF₂ + 2NaF → Na₂[BeF₄] (Be is in the ANION [BeF₄]²⁻!)',
    explanation:
      'A is TRUE (diagonal similarity to Mg; LiHCO₃ exists only in solution). B is TRUE (acidic HCO₃⁻ is neutralized by OH⁻ → CO₃²⁻ + H₂O). C is TRUE (Be²⁺ strongly polarizes CO₃²⁻ → BeO + CO₂, so a CO₂ atmosphere suppresses decomposition via Le Chatelier). D is FALSE: BeF₂ + 2NaF → Na₂[BeF₄], where Be sits inside the anionic complex [BeF₄]²⁻.',
    conceptGapCleared:
      'Acid salts like NaHCO₃ or NaH₂PO₄ react instantaneously with strong base NaOH, so they can never coexist unchanged in solution; however Na₂CO₃ + NaHCO₃ DO coexist (forming a buffer!).',
    learnSomethingNew:
      'BeCl₂ and AlCl₃ both fume in moist air, act as Lewis acid Friedel-Crafts catalysts, and form chloro-bridged dimers/polymers due to nearly identical charge-to-radius ratios (q/r).',
    jeeTrap:
      'Read D carefully: Na₂[BeF₄] has Na⁺ as cation and [BeF₄]²⁻ as anion!',
  },

  // =========================================================================
  // CH 6: p-BLOCK ELEMENTS (GROUPS 13 & 14) (Arjuna Class XI Ch 15)
  // =========================================================================
  {
    id: 'inorg-ch6-01',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-11',
    chapterTitle: 'p-Block Elements (Groups 13 & 14)',
    classLevel: 'Class 11',
    subtopic: 'Lewis Acidity of Boron Trihalides (pπ–pπ Backbonding)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 15 (Q2, Q3)',
    prompt:
      'What is the CORRECT order of Lewis acidic strength of Boron trihalides (BX₃)?',
    options: [
      'BF₃ < BCl₃ < BBr₃ < BI₃',
      'BI₃ < BBr₃ < BCl₃ < BF₃',
      'BBr₃ < BCl₃ < BF₃ < BI₃',
      'BF₃ < BI₃ < BCl₃ < BBr₃',
    ],
    correctIndices: [0],
    formulaOrRule: '2p(B)–2p(F) backbonding strongest ⇒ BF₃ least electron-deficient ⇒ Acidity: BF₃ < BCl₃ < BBr₃ < BI₃',
    explanation:
      'Although F is the most electronegative halogen, the 2p lone pair of F overlaps extraordinarily well with Boron’s vacant 2p orbital (2p–2p π backbonding), quenching Boron’s electron deficiency! Down the group (2p–3p, 2p–4p, 2p–5p), size mismatch weakens backbonding, leaving BI₃ as the strongest Lewis acid.',
    conceptGapCleared:
      'Orbital size matching in pπ–pπ backbonding overrides raw inductive electronegativity here—which is ALSO why BCl₃ stays monomeric while BH₃ dimerizes into B₂H₆!',
    learnSomethingNew:
      'For the exact same reason, BF₃ does NOT completely hydrolyse to H₃BO₃ + 3HF—the HF formed immediately attacks unreacted BF₃ to form fluoroboric acid H[BF₄]: 4BF₃ + 3H₂O → H₃BO₃ + 3HBF₄!',
    jeeTrap:
      'Pure electronegativity logic predicts BF₃ > BI₃—the exact reverse of experimental reality!',
  },
  {
    id: 'inorg-ch6-02',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-11',
    chapterTitle: 'p-Block Elements (Groups 13 & 14)',
    classLevel: 'Class 11',
    subtopic: 'Diborane Unsymmetrical Cleavage with NH₃',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Exception', 'Mechanism', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 15 (Q17)',
    prompt:
      'Diborane (B₂H₆) reacts with ammonia in a 1:2 molar ratio at low temperature to form an ionic adduct B₂H₆·2NH₃. Which formula correctly represents its constitution?',
    options: [
      '[BH₃(NH₃)]⁺ [BH₃(NH₃)]⁻',
      '[BH₂(NH₃)₂]⁺ [BH₄]⁻',
      '[BH₂(NH₃)₅]⁺ [NH₂]⁻',
      '[NH₄]⁺ [B₂H₅(NH₂)]⁻',
    ],
    correctIndices: [1],
    formulaOrRule: 'Small Lewis bases (NH₃, MeNH₂) → Unsymmetrical cleavage: [BH₂(NH₃)₂]⁺ [BH₄]⁻ · Bulky bases (Me₃N, CO, THF) → Symmetrical cleavage: 2 H₃B←L',
    explanation:
      'Small hard Lewis bases like NH₃ attack ONE boron atom twice (unsymmetrical cleavage), displacing a hydride ion to the other boron to form the ionic salt [BH₂(NH₃)₂]⁺[BH₄]⁻. Heating this adduct further eliminates H₂ to produce Borazine (B₃N₃H₆, "inorganic benzene").',
    conceptGapCleared:
      'Diborane cleavage is NOT always symmetrical! Sterically small bases (NH₃, CH₃NH₂, (CH₃)₂NH) cause UNSYMMETRICAL cleavage, while bulky (CH₃)₃N, CO, and THF give SYMMETRICAL cleavage (2 L→BH₃).',
    learnSomethingNew:
      'Although Borazine (B₃N₃H₆) is isostructural with benzene, it is MUCH more reactive toward HCl addition because Bδ⁺–Nδ⁻ bonds are polar—giving B₃N₃H₉Cl₃ (Cl attaches to B, H to N)!',
    jeeTrap:
      'Do not confuse B₂H₆ + 2CO → 2BH₃·CO (symmetrical) with B₂H₆ + 2NH₃ → [BH₂(NH₃)₂]⁺[BH₄]⁻ (unsymmetrical).',
  },
  {
    id: 'inorg-ch6-03',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-11',
    chapterTitle: 'p-Block Elements (Groups 13 & 14)',
    classLevel: 'Class 11',
    subtopic: 'Ionic Carbides (Methanide, Acetylide, Allylide)',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'NCERT Trap'],
    sourceRef: 'Arjuna XI · Ch 15 (Q12)',
    prompt:
      'The discrete carbon anions present in Al₄C₃, CaC₂, and Mg₂C₃ are respectively:',
    options: [
      'C⁴⁻, C₂²⁻, C₃⁴⁻',
      'C₂²⁻, C⁴⁻, C₃⁴⁻',
      'C⁴⁻, C₃⁴⁻, C₂²⁻',
      'C₃⁴⁻, C⁴⁻, C₂²⁻',
    ],
    correctIndices: [0],
    formulaOrRule: 'Al₄C₃ (C⁴⁻) + H₂O → CH₄  |  CaC₂ (C₂²⁻) + H₂O → HC≡CH  |  Mg₂C₃ (C₃⁴⁻) + H₂O → CH₃–C≡CH (propyne)',
    explanation:
      'Balance metal oxidation states: in Al₄C₃, four Al³⁺ (+12) require three C⁴⁻ (methanide → yields CH₄ on hydrolysis). In CaC₂, one Ca²⁺ balances C₂²⁻ (acetylide [C≡C]²⁻ → yields ethyne). In Mg₂C₃, two Mg²⁺ (+4) balance C₃⁴⁻ (allylide [C=C=C]⁴⁻ → yields propyne CH₃C≡CH on hydrolysis!).',
    conceptGapCleared:
      'Mg₂C₃ does NOT yield propene or propane on hydrolysis—protonating C₃⁴⁻ gives C₃H₄ (propyne, CH₃–C≡CH)!',
    learnSomethingNew:
      'Be₂C is the only other classic methanide carbide alongside Al₄C₃ (another consequence of the Be–Al diagonal relationship!), liberating CH₄ with water.',
    jeeTrap:
      'Students often guess Mg₂C₃ gives allene or propane—remember C₃⁴⁻ + 4H⁺ = C₃H₄ (propyne)!',
  },
  {
    id: 'inorg-ch6-04',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-11',
    chapterTitle: 'p-Block Elements (Groups 13 & 14)',
    classLevel: 'Class 11',
    subtopic: 'Borax Crystal Geometry & Fullerene Rings',
    type: 'single',
    level: 'JEE Mains',
    tags: ['NCERT Trap', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 15 (Q7, Q16)',
    prompt:
      'In crystalline Borax (Na₂B₄O₇·10H₂O), the actual tetranuclear borate anion [B₄O₅(OH)₄]²⁻ contains:',
    options: [
      '3 tetrahedral (sp³) and 1 planar triangular (sp²) boron units',
      '2 tetrahedral (sp³) and 2 planar triangular (sp²) boron units',
      '3 tetrahedral (sp³) and 2 planar triangular (sp²) boron units',
      'All 4 tetrahedral (sp³) boron units',
    ],
    correctIndices: [1],
    formulaOrRule: 'Borax = Na₂[B₄O₅(OH)₄]·8H₂O  ⇒  2 sp³ tetrahedral B + 2 sp² trigonal planar B + 5 B–O–B bridges',
    explanation:
      'Borax’s true formula is Na₂[B₄O₅(OH)₄]·8H₂O (only 8 water molecules are lattice water of crystallization; 2 are hydrolyzed into 4 –OH groups!). Inside [B₄O₅(OH)₄]²⁻, two boron atoms are 4-coordinate tetrahedral (sp³, carrying the 2− charge) and two are 3-coordinate trigonal planar (sp²), connected via 5 B–O–B linkages.',
    conceptGapCleared:
      'Borax does NOT contain 10 free H₂O molecules of crystallization—it has 8 H₂O of crystallization and 4 structural –OH groups (1 on each B atom)!',
    learnSomethingNew:
      'Also from the same PDF chapter: Buckminsterfullerene C₆₀ has 12 pentagons and 20 hexagons (no two pentagons share an edge—the Isolated Pentagon Rule!), and all 60 carbons are sp² hybridized.',
    jeeTrap:
      'Watch integer questions asking "number of B–O–B bonds in Borax" (5) or "number of water molecules of crystallization" (8, NOT 10!).',
  },
  {
    id: 'inorg-ch6-05',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-11',
    chapterTitle: 'p-Block Elements (Groups 13 & 14)',
    classLevel: 'Class 11',
    subtopic: 'Al₂(OH)₆ Multi-Center Bond Counting',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick', 'Concept Gap'],
    sourceRef: 'Arjuna XI · Ch 15 (Q50)',
    prompt:
      'Consider the bridged dimer Al₂(OH)₆. Let X = total number of (2c–2e⁻) bonds, Y = total number of (3c–2e⁻) bonds, and Z = total number of (3c–4e⁻) bridging units. Calculate the value of (X + Y) / Z.',
    numericalAnswer: 5,
    numericalTolerance: 0,
    numericalUnit: '(X+Y)/Z',
    formulaOrRule: 'Al₂(OH)₆: 4 terminal Al–O + 6 O–H = 10 (2c–2e⁻) bonds, 0 (3c–2e⁻) bonds, 2 (3c–4e⁻) Al–OH–Al bridges ⇒ (10+0)/2 = 5',
    explanation:
      'In dimeric Al₂(OH)₆, each Al is bonded to 2 terminal –OH groups (4 terminal Al–O bonds) and shares 2 bridging –OH groups. Each –OH group also has 1 O–H bond (6 O–H bonds total). Thus X = 4 + 6 = 10 ordinary 2c–2e⁻ bonds! Because bridging O has lone pairs, the 2 Al–O(H)–Al bridges are 3c–4e⁻ (Z = 2) and there are ZERO 3c–2e⁻ bonds (Y = 0). Hence (10 + 0) / 2 = 5.',
    conceptGapCleared:
      'Don’t forget to count the 6 O–H sigma bonds inside X when asked for "total (2c–2e⁻) bonds in Al₂(OH)₆"!',
    learnSomethingNew:
      'Compare Al₂(OH)₆ (X = 10, Y = 0, Z = 2) with Al₂Cl₆ (X = 4 terminal Al–Cl, Y = 0, Z = 2) and B₂H₆ (X = 4 terminal B–H, Y = 2 banana 3c–2e⁻, Z = 0).',
    jeeTrap:
      'Counting only Al–O bonds (4) and forgetting the 6 O–H bonds gives 2 instead of 5!',
  },

  // =========================================================================
  // CH 7: COORDINATION COMPOUNDS (Lakshya Class XII Ch 11)
  // =========================================================================
  {
    id: 'inorg-ch7-01',
    subject: 'inorganic',
    chapterId: 'inorg-coordination',
    chapterTitle: 'Coordination Compounds',
    classLevel: 'Class 12',
    subtopic: 'Co³⁺ Strong-Field Oxygen-Donor Exception',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Exception', 'NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 11 (CFT Core)',
    prompt:
      'Consider the octahedral Cobalt(III) complexes [CoF₆]³⁻, [Co(H₂O)₆]³⁺, [Co(C₂O₄)₃]³⁻, and [Co(NH₃)₆]³⁺. Select ALL correct statements:',
    options: [
      '[Co(H₂O)₆]³⁺ and [Co(C₂O₄)₃]³⁻ are BOTH low-spin diamagnetic inner-orbital (d²sp³) complexes.',
      '[CoF₆]³⁻ is paramagnetic with 4 unpaired electrons and sp³d² outer-orbital hybridization.',
      'The CFSE magnitude (ignoring pairing energy P) of [Co(NH₃)₆]³⁺ is 2.4 Δ₀.',
      '[Co(H₂O)₆]³⁺ has 4 unpaired electrons because H₂O is always a weak-field ligand.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Co³⁺ (d⁶) + O/N/C donors (H₂O, ox²⁻, NH₃, CN⁻) → Low Spin (t₂g⁶ e_g⁰, d²sp³, n = 0) · Only halides (F⁻) → High Spin (n = 4)',
    explanation:
      'Because Co³⁺ has a small radius and +3 charge, Δ₀ > P even for oxygen donors like H₂O and oxalate (C₂O₄²⁻)! Therefore [Co(H₂O)₆]³⁺, [Co(ox)₃]³⁻, and [Co(NH₃)₆]³⁺ are ALL low-spin diamagnetic (d²sp³, CFSE = −2.4 Δ₀ + 2P). Only [CoF₆]³⁻ remains high-spin paramagnetic (t₂g⁴ e_g², n = 4, sp³d²).',
    conceptGapCleared:
      'Ligand strength (weak vs strong field) is NOT an absolute property of the ligand alone—it depends on the Δ₀ vs P battle for THAT specific metal ion and oxidation state!',
    learnSomethingNew:
      'For ALL 4d and 5d transition-metal ions (like Rh³⁺, Ir³⁺, Pt⁴⁺, Pd²⁺), Δ₀ is 30–50% larger than 3d, so EVEN weak-field ligands like Cl⁻ and F⁻ form low-spin complexes!',
    jeeTrap:
      'Never classify [Co(H₂O)₆]³⁺ or [Co(C₂O₄)₃]³⁻ as high-spin—this is JEE’s #1 coordination exception.',
  },
  {
    id: 'inorg-ch7-02',
    subject: 'inorganic',
    chapterId: 'inorg-coordination',
    chapterTitle: 'Coordination Compounds',
    classLevel: 'Class 12',
    subtopic: '4-Coordinate Nickel Complexes & Hybridization',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 11 (VBT)',
    prompt:
      'Which row gives the COMPLETELY correct geometry, hybridization, and magnetic nature of [NiCl₄]²⁻, [Ni(CN)₄]²⁻, and [Ni(CO)₄]?',
    options: [
      '[NiCl₄]²⁻: sp³ Tetrahedral (paramagnetic, n=2) · [Ni(CN)₄]²⁻: dsp² Square Planar (diamagnetic) · [Ni(CO)₄]: sp³ Tetrahedral (diamagnetic)',
      '[NiCl₄]²⁻: dsp² Square Planar (diamagnetic) · [Ni(CN)₄]²⁻: sp³ Tetrahedral (paramagnetic) · [Ni(CO)₄]: dsp² Square Planar (diamagnetic)',
      '[NiCl₄]²⁻: sp³ Tetrahedral (paramagnetic, n=2) · [Ni(CN)₄]²⁻: dsp² Square Planar (diamagnetic) · [Ni(CO)₄]: dsp² Square Planar (diamagnetic)',
      '[NiCl₄]²⁻: sp³ Tetrahedral (diamagnetic) · [Ni(CN)₄]²⁻: sp³ Tetrahedral (paramagnetic) · [Ni(CO)₄]: sp³ Tetrahedral (paramagnetic)',
    ],
    correctIndices: [0],
    formulaOrRule: 'Ni²⁺(3d⁸): Cl⁻ → sp³ Td (n=2); CN⁻ → dsp² SqPl (n=0) · Ni⁰(3d⁸4s² → 3d¹⁰): CO → sp³ Td (n=0)',
    explanation:
      'In [NiCl₄]²⁻, weak-field Cl⁻ leaves Ni²⁺ (3d⁸) with 2 unpaired e⁻ → sp³ Tetrahedral. In [Ni(CN)₄]²⁻, strong-field CN⁻ pairs 3d⁸, emptying one 3d orbital → dsp² Square Planar (diamagnetic). In [Ni(CO)₄], Ni is in oxidation state ZERO (10 valence electrons); strong-field CO pushes 4s² into 3d → completely filled 3d¹⁰, forcing sp³ Tetrahedral and diamagnetic!',
    conceptGapCleared:
      'Strong-field CO does NOT make [Ni(CO)₄] square planar—because 10 valence electrons completely fill all five 3d orbitals, leaving NO empty 3d orbital for dsp² hybridization!',
    learnSomethingNew:
      'Similarly, [Fe(CO)₅] has Fe(0) (8 valence e⁻ → paired into four 3d orbitals), leaving ONE empty 3d orbital → dsp³ Trigonal Bipyramidal (diamagnetic), as tested in Lakshya Ch 11!',
    jeeTrap:
      'Option C traps everyone who memorizes "strong-field ligand + CN 4 = dsp²" without checking Ni’s oxidation state.',
  },
  {
    id: 'inorg-ch7-03',
    subject: 'inorganic',
    chapterId: 'inorg-coordination',
    chapterTitle: 'Coordination Compounds',
    classLevel: 'Class 12',
    subtopic: 'Synergic π-Backbonding in Metal Carbonyls',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 11 (Carbonyls)',
    prompt:
      'What is the CORRECT order of C–O bond LENGTH in the isoelectronic octahedral hexacarbonyls [Mn(CO)₆]⁺, [Cr(CO)₆], and [V(CO)₆]⁻?',
    options: [
      '[Mn(CO)₆]⁺ > [Cr(CO)₆] > [V(CO)₆]⁻',
      '[V(CO)₆]⁻ > [Cr(CO)₆] > [Mn(CO)₆]⁺',
      '[Cr(CO)₆] > [V(CO)₆]⁻ > [Mn(CO)₆]⁺',
      '[Mn(CO)₆]⁺ = [Cr(CO)₆] = [V(CO)₆]⁻',
    ],
    correctIndices: [1],
    formulaOrRule: 'More negative metal charge ⇒ stronger M(dπ) → CO(π*) backbonding ⇒ M–C shorter, C–O LONGER (lower ν_CO)',
    explanation:
      'All three are 18-electron d⁶ complexes. Negative charge on [V(CO)₆]⁻ pushes maximum electron density from filled metal dπ orbitals into CO’s antibonding π* orbital. Populating π* lowers the C–O bond order and LENGTHENS the C–O bond: [V(CO)₆]⁻ > [Cr(CO)₆] > [Mn(CO)₆]⁺.',
    conceptGapCleared:
      'Backbonding strengthens M–C at the EXPENSE of C–O! Never mix up M–C bond length (opposite order) with C–O bond length or IR stretching frequency ν(CO).',
    learnSomethingNew:
      'Notice the extraordinary case of [BH₃·CO] vs free CO: BH₃ has no dπ electrons to back-donate, yet ν(CO) actually INCREASES above free CO (2165 vs 2143 cm⁻¹) because CO donates from a slightly antibonding σ* HOMO!',
    jeeTrap:
      'Read twice whether the exam asks for C–O bond LENGTH (V⁻ > Cr > Mn⁺) or C–O bond STRENGTH / ν(CO) (Mn⁺ > Cr > V⁻)!',
  },
  {
    id: 'inorg-ch7-04',
    subject: 'inorganic',
    chapterId: 'inorg-coordination',
    chapterTitle: 'Coordination Compounds',
    classLevel: 'Class 12',
    subtopic: 'Octahedral Stereoisomerism & Chirality Counting',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Trick', 'Multi-Concept', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 11 (Isomerism)',
    prompt:
      'Select ALL true statements regarding stereoisomerism in octahedral complexes:',
    options: [
      '[Ma₃b₃] shows 2 geometrical isomers (fac & mer), and BOTH are optically inactive.',
      '[Ma₂b₂c₂] exhibits 5 geometrical isomers and 6 total stereoisomers (only the all-cis isomer is chiral).',
      '[Cr(gly)₃] (unsymmetrical bidentate glycinato) shows fac/mer isomerism and has 4 total stereoisomers (both fac and mer are optically active).',
      'cis-[Co(NH₃)₄Cl₂]⁺ exists as a pair of d/l optical enantiomers.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: '[Ma₃b₃] → 2 GI, 0 OI · [Ma₂b₂c₂] → 5 GI, 6 total · [M(AB)₃] → fac(d,l) + mer(d,l) = 4 total · [Ma₄b₂] → 2 GI, 0 OI',
    explanation:
      'A is TRUE (both fac and mer-[Ma₃b₃] possess mirror planes σ). B is TRUE (all-cis-[Ma₂b₂c₂] is the unique chiral isomer among 5 GI → 5 + 1 = 6 total). C is TRUE (unsymmetrical gly⁻ destroys all σ and i in both fac and mer → 2 + 2 = 4). D is FALSE: cis-[Co(NH₃)₄Cl₂]⁺ has a mirror plane containing both Cl and two NH₃ ligands → achiral!',
    conceptGapCleared:
      'Never confuse cis-[M(AA)₂b₂] (like cis-[Co(en)₂Cl₂]⁺, which IS chiral due to chelate bridges) with cis-[Ma₄b₂] (monodentate ligands preserve a mirror plane → optically inactive)!',
    learnSomethingNew:
      'For the ultimate JEE Adv formula [Mabcdef] (six different monodentate ligands), there are 15 geometrical isomers, and ALL 15 are optically active → 30 total stereoisomers!',
    jeeTrap:
      'Always distinguish "geometrical isomers" vs "optically active isomers" vs "total stereoisomers" in integer questions.',
  },
  {
    id: 'inorg-ch7-05',
    subject: 'inorganic',
    chapterId: 'inorg-coordination',
    chapterTitle: 'Coordination Compounds',
    classLevel: 'Class 12',
    subtopic: 'Sidgwick EAN Rule & Metal-Metal Bonds',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 11 (EAN & Carbonyls)',
    prompt:
      'In dimanganese decacarbonyl, Mn₂(CO)₁₀ (Z of Mn = 25), each Mn obeys the 18-electron / EAN = 36 rule. How many direct Mn–Mn covalent bonds are present in one molecule of Mn₂(CO)₁₀?',
    numericalAnswer: 1,
    numericalTolerance: 0,
    numericalUnit: 'Mn–Mn bond',
    formulaOrRule: 'EAN per Mn = 25 − 0 + 2(5) + x = 36  ⇒  x = 1 (and 0 bridging CO ligands)',
    explanation:
      'Each Mn(0) has 25 electrons plus 5 terminal CO ligands (10 electrons) = 35 electrons. Forming 1 direct Mn–Mn single bond shares 1 electron per Mn, reaching EAN = 36 (Kr). Notice Mn₂(CO)₁₀ has ZERO bridging CO ligands.',
    conceptGapCleared:
      'Metal-metal bond counting via the 18-electron rule: M–M bonds = (18n − total valence e⁻) / 2. For Mn₂(CO)₁₀: (36 − (2×7 + 10×2)) / 2 = (36 − 34)/2 = 1.',
    learnSomethingNew:
      'Memorize the three NCERT dinuclear carbonyls together: Mn₂(CO)₁₀ (1 M–M, 0 bridging CO), Fe₂(CO)₉ (1 M–M, 3 bridging CO), Co₂(CO)₈ solid (1 M–M, 2 bridging CO)!',
    jeeTrap:
      'Students sometimes assume Mn₂(CO)₁₀ has bridging CO ligands like Fe₂(CO)₉—it has NONE!',
  },

  // =========================================================================
  // CH 8: p-BLOCK ELEMENTS (GROUPS 15–18) (Lakshya Class XII Ch 12)
  // =========================================================================
  {
    id: 'inorg-ch8-01',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-12',
    chapterTitle: 'p-Block Elements (Groups 15 to 18)',
    classLevel: 'Class 12',
    subtopic: 'Solid-State Ionic Structures of Halides & Oxides',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 12 (Q1)',
    prompt:
      'Choose the INCORRECT statement regarding solid-state structures of Group 15 compounds:',
    options: [
      'Solid PCl₅ exists as tetrahedral [PCl₄]⁺ and octahedral [PCl₆]⁻ ions.',
      'Solid PBr₅ exists as [PBr₄]⁺ Br⁻.',
      'Solid N₂O₅ exists as linear [NO₂]⁺ and planar [NO₃]⁻ ions.',
      'Oxides of phosphorus P₂O₃ and P₂O₅ exist as discrete monomers.',
    ],
    correctIndices: [3],
    formulaOrRule: 'Phosphorus oxides exist as adamantane-like DIMERS: P₄O₆ (12 P–O–P) and P₄O₁₀ (12 P–O–P + 4 P=O)',
    explanation:
      'Statement D is INCORRECT: because 3p–2p π overlap is weak, phosphorus oxides dimerize into cage structures P₄O₆ and P₄O₁₀ (NOT monomers!). A, B, and C are ALL famous NCERT/JEE solid-state truths—note why solid PBr₅ forms [PBr₄]⁺Br⁻ instead of [PBr₆]⁻: six bulky Br atoms cannot sterically pack around Phosphorus!',
    conceptGapCleared:
      'Solid PCl₅ → [PCl₄]⁺[PCl₆]⁻, whereas solid PBr₅ → [PBr₄]⁺Br⁻ and PI₅ → [PI₄]⁺I⁻ due to steric crowding preventing [PBr₆]⁻/[PI₆]⁻ formation!',
    learnSomethingNew:
      'In solid XeF₆, ionization also occurs: [XeF₅]⁺F⁻ bridged into tetramers/hexamers, and solid Cl₂O₆ exists as [ClO₂]⁺[ClO₄]⁻!',
    jeeTrap:
      'Students often think B is false by analogy with PCl₅—remember steric size blocks [PBr₆]⁻!',
  },
  {
    id: 'inorg-ch8-02',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-12',
    chapterTitle: 'p-Block Elements (Groups 15 to 18)',
    classLevel: 'Class 12',
    subtopic: 'F₂ with Dilute vs Conc. NaOH & NH₃ + Cl₂',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 12 (Q3, Q4)',
    prompt:
      'Consider the two reactions of Fluorine with NaOH:\n  F₂ + cold dil. NaOH (2%) → A + NaF + H₂O\n  F₂ + hot conc. NaOH → B + NaF + H₂O\nProducts A and B are respectively:',
    options: [
      'OF₂ and O₂',
      'O₂ and OF₂',
      'Both O₂',
      'Both OF₂',
    ],
    correctIndices: [0],
    formulaOrRule: '2F₂ + 2NaOH (cold dil.) → 2NaF + H₂O + OF₂  |  2F₂ + 4NaOH (hot conc.) → 4NaF + 2H₂O + O₂',
    explanation:
      'Unlike Cl₂/Br₂/I₂ (which disproportionate into X⁻ + XO⁻/XO₃⁻), Fluorine can NEVER show a positive oxidation state! With cold dilute (2%) NaOH it produces oxygen difluoride (OF₂, where O is +2 and F is −1). With hot concentrated NaOH, it oxidizes OH⁻ completely to O₂ gas.',
    conceptGapCleared:
      'Fluorine NEVER undergoes disproportionation—in BOTH cold dilute and hot conc. NaOH, F₂ is strictly reduced from 0 to −1, while Oxygen is oxidized (to +2 in OF₂ or 0 in O₂)!',
    learnSomethingNew:
      'Also from Lakshya Ch 12 Q4: NH₃(excess) + Cl₂ → NH₄Cl + N₂ (inert gas, BO = 3 same as C₂²⁻), whereas NH₃ + Cl₂(excess) → NCl₃ (explosive yellow oil) + 3HCl!',
    jeeTrap:
      'Don’t flip OF₂ and O₂ between dilute and concentrated NaOH: cold dilute → OF₂; hot conc. → O₂.',
  },
  {
    id: 'inorg-ch8-03',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-12',
    chapterTitle: 'p-Block Elements (Groups 15 to 18)',
    classLevel: 'Class 12',
    subtopic: 'S–O Bond Order Across Sulfur Oxoanions',
    type: 'single',
    level: 'JEE Adv',
    tags: ['Calculation', 'Trick'],
    sourceRef: 'Lakshya XII · Ch 12 (Q8)',
    prompt:
      'What is the CORRECT increasing order of average S–O bond order in S₂O₃²⁻, SO₄²⁻, SO₃²⁻, and S₂O₆²⁻?',
    options: [
      'S₂O₃²⁻ < SO₄²⁻ < SO₃²⁻ < S₂O₆²⁻',
      'S₂O₃²⁻ < S₂O₆²⁻ < SO₄²⁻ < SO₃²⁻',
      'SO₃²⁻ < SO₄²⁻ < S₂O₃²⁻ < S₂O₆²⁻',
      'S₂O₆²⁻ < SO₄²⁻ < SO₃²⁻ < S₂O₃²⁻',
    ],
    correctIndices: [2],
    formulaOrRule: 'SO₃²⁻: 4/3 = 1.33 · SO₄²⁻: 6/4 = 1.50 · S₂O₃²⁻: 5/3 = 1.67 (terminal S=S takes 1 of 2 negative charges? Actually 3 O share 5 bonds or check: O₃S–S²⁻!) · S₂O₆²⁻: 5/3 = 1.67',
    explanation:
      'Compute resonant S–O bond order directly from Lewis structures: in SO₃²⁻ (1 S=O + 2 S–O⁻) ⇒ BO = (2+1+1)/3 = 1.33. In SO₄²⁻ (2 S=O + 2 S–O⁻) ⇒ BO = (2+2+1+1)/4 = 1.50. In dithionate S₂O₆²⁻ (O₃S–SO₃²⁻, each S has 2 S=O + 1 S–O⁻) ⇒ BO = (2+2+1)/3 = 1.67! In S₂O₃²⁻ (thiosulfate), the peripheral S carries negative charge character (S–SO₃²⁻), making the three S–O bonds stronger than in SO₄²⁻ (BO ≈ 1.5–1.67, shorter than SO₄²⁻, slightly less than S₂O₆²⁻). Hence SO₃²⁻ (1.33) < SO₄²⁻ (1.50) < S₂O₃²⁻ < S₂O₆²⁻ (1.67).',
    conceptGapCleared:
      'In S₂O₆²⁻ (dithionate), the direct S–S single bond uses one valence bond on each S, leaving 5 bonds shared across ONLY 3 oxygens per S → BO = 5/3 = 1.67 (higher than SO₄²⁻’s 1.50)!',
    learnSomethingNew:
      'Quick general trick for oxyanions XOₙᵐ⁻: S–O bond order = 1 + (n − m)/n = 2 − m/n (when no X–X bond). Check: SO₃²⁻ → 2 − 2/3 = 1.33; SO₄²⁻ → 2 − 2/4 = 1.50; ClO₄⁻ → 2 − 1/4 = 1.75!',
    jeeTrap:
      'Students often guess SO₄²⁻ has higher S–O bond order than S₂O₆²⁻ without drawing the S–S linkage of dithionate!',
  },
  {
    id: 'inorg-ch8-04',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-12',
    chapterTitle: 'p-Block Elements (Groups 15 to 18)',
    classLevel: 'Class 12',
    subtopic: 'Hydrolysis of XeF₄ vs XeF₆ & Oxoacid Reducing Power',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Exception', 'Concept Gap', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 12 (Q22, Q23)',
    prompt:
      'Select ALL correct statements about Group 15–18 chemistry:',
    options: [
      'Hypophosphorous acid (H₃PO₂) is a strong reducing agent because it has two P–H bonds, whereas H₃PO₄ is not.',
      'BiH₃ is the strongest reducing agent among Group 15 hydrides.',
      'Complete hydrolysis of XeF₄ is a disproportionation (redox) reaction yielding Xe + XeO₃ + O₂ + HF, whereas complete hydrolysis of XeF₆ (→ XeO₃ + 6HF) is a non-redox reaction.',
      'Moist Cl₂ acts as a temporary bleaching agent whereas moist SO₂ acts as a permanent bleaching agent.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: '6XeF₄ + 12H₂O → 4Xe + 2XeO₃ + 24HF + 3O₂ (redox)  |  XeF₆ + 3H₂O → XeO₃ + 6HF (non-redox, Xe stays +6!)',
    explanation:
      'A is TRUE: reducing strength of P-oxoacids scales with P–H bond count (H₃PO₂ has 2 P–H, H₃PO₃ has 1, H₃PO₄ has 0). B is TRUE: weakest E–H bond in BiH₃ gives maximum reducing power. C is TRUE: Xe in XeF₆ is +6 and in XeO₃ is still +6 (non-redox!), whereas Xe(+4) in XeF₄ disproportionates to Xe(0) and Xe(+6)! D is FALSE (reversed!): Cl₂ bleaches PERMANENTLY by oxidation, while SO₂ bleaches TEMPORARILY by reduction (re-oxidized by air!).',
    conceptGapCleared:
      'Remember the bleaching contrast: Cl₂ + H₂O → [O] = oxidation = PERMANENT bleach; SO₂ + 2H₂O → 2[H] = reduction = TEMPORARY bleach!',
    learnSomethingNew:
      'Controlled partial hydrolysis of XeF₆ gives XeOF₄ (square pyramidal, sp³d²) with 1 H₂O and XeO₂F₂ (see-saw, sp³d) with 2 H₂O—both non-redox!',
    jeeTrap:
      'Option D swaps "permanent" and "temporary" — a super common JEE word-swap trap.',
  },
  {
    id: 'inorg-ch8-05',
    subject: 'inorganic',
    chapterId: 'inorg-pblock-12',
    chapterTitle: 'p-Block Elements (Groups 15 to 18)',
    classLevel: 'Class 12',
    subtopic: 'Group 16 Hydrides: Boiling Point, Bond Angle & ΔfH',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Exception', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 12 (Q24)',
    prompt:
      'For the Group 16 hydrides H₂O (1), H₂S (2), H₂Se (3), and H₂Te (4), let y = H–E–H bond angle and z = boiling point (°C). Which orders are CORRECT?',
    options: [
      'Bond angle: y₁ > y₂ > y₃ > y₄ (104.5° > 92.1° > 91° > 90°)',
      'Boiling point: z₁ > z₄ > z₃ > z₂ (H₂O > H₂Te > H₂Se > H₂S)',
      'Boiling point: z₁ > z₂ > z₃ > z₄',
      'Thermal stability: H₂O > H₂S > H₂Se > H₂Te',
    ],
    correctIndices: [0, 1, 3],
    formulaOrRule: 'Drago’s Rule lowers H–E–H angle toward ~90° for H₂S/H₂Se/H₂Te · Boiling Point: H₂O >> H₂Te > H₂Se > H₂S',
    explanation:
      'A is TRUE: H₂O uses sp³ hybrids (104.5°), while H₂S, H₂Se, H₂Te use nearly pure p-orbitals (Drago’s rule) dropping the angle close to 90°. B is TRUE: strong H-bonding puts H₂O at the top (100°C), while H₂S (−60°C) < H₂Se (−41°C) < H₂Te (−2°C) rises with molar mass/London dispersion! D is TRUE: E–H bond strength decreases down the group.',
    conceptGapCleared:
      'After H₂O (and HF, NH₃), boiling points do NOT keep falling down the group—they RISE with increasing van der Waals dispersion forces! Watch the exact NH₃ placement too: BiH₃ > SbH₃ > NH₃ > AsH₃ > PH₃!',
    learnSomethingNew:
      'Compare boiling-point ranks across Groups 15, 16, 17: in Group 16 (H₂O is #1) and Group 17 (HF is #1), H-bonding wins completely; in Group 15, NH₃ only beats PH₃ and AsH₃ and loses to heavy SbH₃ and BiH₃!',
    jeeTrap:
      'Never pick monotonic boiling point H₂O > H₂S > H₂Se > H₂Te—H₂S is actually the LOWEST boiling hydride in Group 16!',
  },

  // =========================================================================
  // CH 9: d & f-BLOCK ELEMENTS (Lakshya Class XII Ch 13)
  // =========================================================================
  {
    id: 'inorg-ch9-01',
    subject: 'inorganic',
    chapterId: 'inorg-dfblock',
    chapterTitle: 'd & f-Block Elements',
    classLevel: 'Class 12',
    subtopic: 'KMnO₄ Oxidation of I⁻ in Acidic vs Alkaline Medium',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 13 (Q5)',
    prompt:
      'What is the oxidation product of iodide ion (I⁻) when treated with KMnO₄ in neutral or faintly ALKALINE medium?',
    options: ['IO₃⁻ (iodate)', 'I₂ (iodine)', 'IO₄⁻ (periodate)', 'IO⁻ (hypoiodite)'],
    correctIndices: [0],
    formulaOrRule: 'Acidic KMnO₄: I⁻ → I₂  |  Neutral / Faintly Alkaline KMnO₄: 2MnO₄⁻ + H₂O + I⁻ → 2MnO₂ + 2OH⁻ + IO₃⁻',
    explanation:
      'In acidic medium, KMnO₄ oxidizes I⁻ only to I₂ (0). In neutral or faintly alkaline medium, KMnO₄ oxidizes I⁻ all the way to iodate ion, IO₃⁻ (+5), while MnO₄⁻ reduces to brown MnO₂!',
    conceptGapCleared:
      'Students expect acidic KMnO₄ (stronger oxidant!) to oxidize I⁻ further than alkaline KMnO₄—ironically, alkaline/neutral KMnO₄ oxidizes I⁻ to +5 (IO₃⁻), whereas acidic KMnO₄ stops at I₂ (0)!',
    learnSomethingNew:
      'In the same neutral/alkaline medium, KMnO₄ oxidizes thiosulfate S₂O₃²⁻ cleanly to SO₄²⁻ (n-factor of S₂O₃²⁻ = 8!), and oxidizes Mn²⁺ to MnO₂ (comproportionation, catalyzed by ZnO/ZnSO₄)!',
    jeeTrap:
      'Choosing I₂ is the single most common mistake on this NCERT-direct reaction.',
  },
  {
    id: 'inorg-ch9-02',
    subject: 'inorganic',
    chapterId: 'inorg-dfblock',
    chapterTitle: 'd & f-Block Elements',
    classLevel: 'Class 12',
    subtopic: 'E° Couples: Cr³⁺/Cr²⁺ vs Mn³⁺/Mn²⁺',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 13 (Q2)',
    prompt:
      'Given E°(Cr³⁺/Cr²⁺) = −0.41 V and E°(Mn³⁺/Mn²⁺) = +1.51 V, which statement is CORRECT?',
    options: [
      'Cr²⁺ acts as a reducing agent and Mn³⁺ acts as an oxidizing agent in aqueous solution.',
      'Cr²⁺(aq) is more stable than Cr³⁺(aq).',
      'Mn³⁺(aq) is more stable than Mn²⁺(aq).',
      'Both Cr²⁺ and Mn²⁺ act as strong oxidizing agents.',
    ],
    correctIndices: [0],
    formulaOrRule: 'Cr²⁺ (d⁴) → Cr³⁺ (d³, half-filled t₂g³ in water!) ⇒ strong reductant · Mn³⁺ (d⁴) → Mn²⁺ (d⁵ half-filled) ⇒ strong oxidant',
    explanation:
      'Negative E°(Cr³⁺/Cr²⁺) = −0.41 V means Cr²⁺ readily loses an electron to form Cr³⁺ (t₂g³ half-filled in octahedral water → huge CFSE!), making Cr²⁺ a strong reducing agent. Positive E°(Mn³⁺/Mn²⁺) = +1.51 V means Mn³⁺ eagerly gains an electron to attain half-filled d⁵ Mn²⁺, making Mn³⁺ a strong oxidizing agent.',
    conceptGapCleared:
      'Why is Cr²⁺ reducing while Mn³⁺ is oxidizing even though BOTH are d⁴? Because Cr²⁺ → Cr³⁺ gains a half-filled t₂g³ (d³) configuration in water, whereas Mn³⁺ → Mn²⁺ gains a half-filled d⁵ configuration!',
    learnSomethingNew:
      'This exact contrast explains why Cr²⁺ liberates H₂ from dilute acid (E° < 0) while Fe²⁺ (E°(Fe³⁺/Fe²⁺) = +0.77 V) does NOT!',
    jeeTrap:
      'Always read the sign of E°(M³⁺/M²⁺): negative favors M³⁺ (so M²⁺ reduces); strongly positive favors M²⁺ (so M³⁺ oxidizes).',
  },
  {
    id: 'inorg-ch9-03',
    subject: 'inorganic',
    chapterId: 'inorg-dfblock',
    chapterTitle: 'd & f-Block Elements',
    classLevel: 'Class 12',
    subtopic: 'Lanthanoid Hydroxide Basicity & 4d/5d Twins',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Exception', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 13 (Q6)',
    prompt:
      'Which of the following statements regarding lanthanoids and transition metals is NOT correct?',
    options: [
      'La(OH)₃ is less basic than Lu(OH)₃.',
      'Across the lanthanoid series, ionic radius of Ln³⁺ decreases steadily from La³⁺ to Lu³⁺.',
      'Lanthanum (La, Z = 57) is strictly a d-block transition element ([Xe] 5d¹ 6s²) rather than an f-block element.',
      'Atomic radii of Zr and Hf are nearly identical due to lanthanoid contraction.',
    ],
    correctIndices: [0],
    formulaOrRule: 'La³⁺ → Lu³⁺ shrinks radius ⇒ Fajan’s covalent character increases ⇒ Basicity DECREASES: La(OH)₃ > ... > Lu(OH)₃',
    explanation:
      'Statement A is NOT correct! Due to lanthanoid contraction, Lu³⁺ is much smaller than La³⁺, giving Lu³⁺ stronger polarizing power (Fajan’s rule). Greater covalent character in Lu–OH makes Lu(OH)₃ the LEAST basic and La(OH)₃ the MOST basic hydroxide in the series.',
    conceptGapCleared:
      'Smaller cation radius → stronger M–OH covalent bond → harder to release OH⁻ → WEAKER base! Thus La(OH)₃ is the strongest base and Lu(OH)₃ is the weakest.',
    learnSomethingNew:
      'Which two lanthanoid ions have anomalous +2 and +4 states with highest stability? Eu²⁺ (4f⁷) and Yb²⁺ (4f¹⁴) are strong reductants, while Ce⁴⁺ (4f⁰, E° = +1.74 V) is a famous analytical oxidant!',
    jeeTrap:
      'Students frequently reverse the La(OH)₃ vs Lu(OH)₃ basicity order under exam pressure.',
  },
  {
    id: 'inorg-ch9-04',
    subject: 'inorganic',
    chapterId: 'inorg-dfblock',
    chapterTitle: 'd & f-Block Elements',
    classLevel: 'Class 12',
    subtopic: 'Chromate-Dichromate, Permanganate & Transition Oxides',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 13 (Q3, Q4, Q18, Q23)',
    prompt:
      'Select ALL correct statements regarding transition-metal compounds:',
    options: [
      'K₂Cr₂O₇ is preferred over Na₂Cr₂O₇ as a primary standard in volumetric analysis because Na₂Cr₂O₇ is hygroscopic.',
      'MnO₄²⁻ (green manganate) disproportionates in acidic or neutral medium into MnO₄⁻ (purple) and MnO₂ (brown).',
      'Among Chromium oxides, CrO is basic, Cr₂O₃ is amphoteric, and CrO₃ is acidic.',
      'In Cr₂O₇²⁻, all Cr–O bonds are identical in length.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: '3MnO₄²⁻ + 4H⁺ → 2MnO₄⁻ + MnO₂ + 2H₂O  |  Cr₂O₇²⁻: 6 equal terminal Cr–O (163 pm) + 2 LONGER bridging Cr–O–Cr (179 pm)',
    explanation:
      'A is TRUE (NCERT exact fact). B is TRUE (classic NCERT disproportionation of Mn(+6) → Mn(+7) + Mn(+4)). C is TRUE (higher oxidation state increases covalent/acidic character). D is FALSE: in Cr₂O₇²⁻, the 6 terminal Cr–O bonds are equivalent (163 pm, partial double bond), while the 2 bridging Cr–O–Cr bonds are significantly longer (179 pm)!',
    conceptGapCleared:
      'Only CrO₄²⁻ (tetrahedral) has ALL four Cr–O bonds equal; Cr₂O₇²⁻ has 6 equal terminal Cr–O bonds and 2 longer bridging Cr–O–Cr bonds (∠Cr–O–Cr = 126°)!',
    learnSomethingNew:
      'Also from Lakshya Ch 13 Q18: Fe³⁺ catalyses the slow reaction between two anions (2I⁻ + S₂O₈²⁻ → I₂ + 2SO₄²⁻) by cycling Fe³⁺ → Fe²⁺ → Fe³⁺, overcoming electrostatic anion-anion repulsion!',
    jeeTrap:
      'Watch the subtle distinction: "6 equivalent Cr–O bonds in Cr₂O₇²⁻" is TRUE, but "ALL 8 Cr–O bonds are equivalent" is FALSE!',
  },

  // =========================================================================
  // CH 10: QUALITATIVE SALT ANALYSIS (Lakshya Class XII Ch 14)
  // =========================================================================
  {
    id: 'inorg-ch10-01',
    subject: 'inorganic',
    chapterId: 'inorg-salt-analysis',
    chapterTitle: 'Qualitative Salt Analysis',
    classLevel: 'Class 12',
    subtopic: 'Common Ion Effect in Group III Precipitation',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 14 (Q6)',
    prompt:
      'To prevent the premature precipitation of Group IV hydroxides (Zn²⁺, Mn²⁺, Ni²⁺) along with Group III hydroxides (Fe³⁺, Al³⁺, Cr³⁺), the Group III solution MUST be:',
    options: [
      'Treated with concentrated HNO₃ only',
      'Treated with excess solid NH₄Cl before adding NH₄OH',
      'Acidified with concentrated H₂SO₄',
      'Treated with excess NH₄OH without NH₄Cl',
    ],
    correctIndices: [1],
    formulaOrRule: 'NH₄Cl → NH₄⁺ + Cl⁻ suppresses ionization of weak base NH₄OH (Common Ion Effect) ⇒ low [OH⁻] precipitates ONLY low-Ksp Group III M(OH)₃',
    explanation:
      'Adding excess NH₄Cl supplies a high concentration of NH₄⁺, suppressing NH₄OH dissociation via the Common Ion Effect. The resulting low [OH⁻] exceeds the tiny Ksp of Group III hydroxides (Fe(OH)₃, Al(OH)₃, Cr(OH)₃) without exceeding the larger Ksp of Group IV hydroxides (Zn(OH)₂, Mn(OH)₂, Ni(OH)₂).',
    conceptGapCleared:
      'Look at the exact symmetry across Salt Analysis: Group II uses HCl + H₂S (H⁺ suppresses S²⁻ to precipitate ONLY low-Ksp Group II sulfides), while Group III uses NH₄Cl + NH₄OH (NH₄⁺ suppresses OH⁻ to precipitate ONLY low-Ksp Group III hydroxides)!',
    learnSomethingNew:
      'Before Group III, a few drops of conc. HNO₃ ARE boiled with the filtrate—but its job is to oxidize Fe²⁺ → Fe³⁺ (since Fe(OH)₂ has high Ksp and wouldn’t precipitate cleanly in Group III)!',
    jeeTrap:
      'Do not confuse the role of conc. HNO₃ (oxidizing Fe²⁺ → Fe³⁺) with NH₄Cl (suppressing [OH⁻] via common-ion effect).',
  },
  {
    id: 'inorg-ch10-02',
    subject: 'inorganic',
    chapterId: 'inorg-salt-analysis',
    chapterTitle: 'Qualitative Salt Analysis',
    classLevel: 'Class 12',
    subtopic: 'Lead(II) Identification & Amphoteric PbCrO₄',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 14 (Q4, Q5)',
    prompt:
      'A metal chloride original solution mixes with K₂CrO₄ to give a yellow precipitate that DISSOLVES in aqueous NaOH. The metal cation is:',
    options: ['Mercury (Hg²⁺)', 'Iron (Fe³⁺)', 'Silver (Ag⁺)', 'Lead (Pb²⁺)'],
    correctIndices: [3],
    formulaOrRule: 'Pb²⁺ + CrO₄²⁻ → PbCrO₄↓ (yellow)  |  PbCrO₄ + 4OH⁻ → [Pb(OH)₄]²⁻ (soluble plumbite) + CrO₄²⁻',
    explanation:
      'Both Ba²⁺ and Pb²⁺ form yellow chromate precipitates (BaCrO₄ and PbCrO₄). However, ONLY PbCrO₄ is amphoteric and dissolves in excess NaOH to form the soluble sodium plumbite complex Na₂[Pb(OH)₄]! (Note: Ag₂CrO₄ is brick-red, not yellow.)',
    conceptGapCleared:
      'Yellow chromate solubility test is the fastest JEE differentiator: PbCrO₄ dissolves in NaOH (amphoteric) and HNO₃, whereas BaCrO₄ is insoluble in NaOH and CH₃COOH (soluble only in strong mineral acids like HCl/HNO₃)!',
    learnSomethingNew:
      'Also remember PbCl₂ (Group I white ppt) is unique because it dissolves in HOT water and recrystallizes as silky needles on cooling (and Pb²⁺ appears in BOTH Group I and Group II because PbCl₂ is slightly soluble)!',
    jeeTrap:
      'Students often remember "yellow chromate = Ba²⁺" and forget that PbCrO₄ is ALSO yellow—NaOH solubility pins it down to Pb²⁺!',
  },
  {
    id: 'inorg-ch10-03',
    subject: 'inorganic',
    chapterId: 'inorg-salt-analysis',
    chapterTitle: 'Qualitative Salt Analysis',
    classLevel: 'Class 12',
    subtopic: 'Fe²⁺ vs Fe³⁺ Prussian/Turnbull Blue & Thiocyanate Tests',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Exception', 'NCERT Trap', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 14 (Q24, Q26)',
    prompt:
      'Which of the following statements regarding Fe²⁺, Fe³⁺, and Al³⁺ confirmatory tests are CORRECT?',
    options: [
      'Fe²⁺ gives an intense blue precipitate (Turnbull’s blue) with potassium ferricyanide K₃[Fe(CN)₆].',
      'Fe³⁺ gives a blood-red coloration [Fe(SCN)(H₂O)₅]²⁺ with potassium thiocyanate (KSCN).',
      'Al₂(SO₄)₃ + NH₄OH gives a white gelatinous precipitate Al(OH)₃ that is insoluble in excess NH₄OH but soluble in NaOH.',
      'Fe²⁺ gives a blood-red coloration with potassium thiocyanate (KSCN).',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'Fe³⁺ + K₄[Fe(CN)₆] → Prussian blue · Fe²⁺ + K₃[Fe(CN)₆] → Turnbull’s blue (same Feᴵᴵᴵ₄[Feᴵᴵ(CN)₆]₃!) · Fe³⁺ + SCN⁻ → Blood-red',
    explanation:
      'A is TRUE (Fe²⁺ + [Fe(CN)₆]³⁻ gives deep blue Turnbull’s blue). B is TRUE (Fe³⁺ + SCN⁻ gives blood-red [Fe(SCN)]²⁺, whereas pure Fe²⁺ gives NO color with SCN⁻, making D FALSE!). C is TRUE (Al(OH)₃ is amphoteric, dissolving in strong NaOH as [Al(OH)₄]⁻, but weak base NH₄OH cannot dissolve it).',
    conceptGapCleared:
      'Mössbauer spectroscopy proved that Prussian Blue (Fe³⁺ + ferrocyanide) and Turnbull’s Blue (Fe²⁺ + ferricyanide) have the EXACT SAME mixed-valence composition: KFeᴵᴵᴵ[Feᴵᴵ(CN)₆]!',
    learnSomethingNew:
      'What does Fe³⁺ give with potassium FERRICYANIDE K₃[Fe(CN)₆]? No precipitate—only a brown solution of Fe[Fe(CN)₆]! That’s how you tell Fe²⁺ from Fe³⁺ using ferricyanide.',
    jeeTrap:
      'Pure Fe²⁺ does NOT give blood-red color with SCN⁻ (only Fe³⁺ does!).',
  },
  {
    id: 'inorg-ch10-04',
    subject: 'inorganic',
    chapterId: 'inorg-salt-analysis',
    chapterTitle: 'Qualitative Salt Analysis',
    classLevel: 'Class 12',
    subtopic: 'Yellow Precipitate Counting in Salt Analysis',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'NCERT Trap', 'Multi-Concept'],
    sourceRef: 'Lakshya XII · Ch 14 (Q49)',
    prompt:
      'In how many of the following 5 reactions is a YELLOW precipitate obtained?\n(1) Ba²⁺ + CrO₄²⁻\n(2) Hg²⁺ + Co²⁺ + 4SCN⁻\n(3) NH₄⁺ + [PtCl₆]²⁻\n(4) 2Ag⁺ + CrO₄²⁻\n(5) NH₄⁺ + Na₃[Co(NO₂)₆]',
    numericalAnswer: 3,
    numericalTolerance: 0,
    numericalUnit: 'yellow precipitates',
    formulaOrRule: 'Yellow ppts: BaCrO₄ (1), (NH₄)₂[PtCl₆] (3), (NH₄)₃[Co(NO₂)₆] (5) · Deep Blue: Co[Hg(SCN)₄] (2) · Brick-Red: Ag₂CrO₄ (4)',
    explanation:
      '(1) BaCrO₄ is YELLOW. (2) Co[Hg(SCN)₄] is DEEP BLUE (famous confirmatory test for Co²⁺/Hg²⁺). (3) (NH₄)₂[PtCl₆] is YELLOW. (4) Ag₂CrO₄ is BRICK-RED. (5) (NH₄)₃[Co(NO₂)₆] (and K₂Na[Co(NO₂)₆]) is YELLOW. Total yellow precipitates = 3.',
    conceptGapCleared:
      'Memorize the three classic non-yellow traps: Ag₂CrO₄ is brick-RED (even though BaCrO₄ and PbCrO₄ are yellow!), and Co[Hg(SCN)₄] is intense BLUE!',
    learnSomethingNew:
      'Because NH₄⁺ mimics K⁺ in size (143 vs 138 pm), NH₄⁺ gives the exact same yellow precipitates as K⁺ with sodium cobaltinitrite Na₃[Co(NO₂)₆] and H₂[PtCl₆]—which is why NH₄⁺ must be boiled off before testing for K⁺!',
    jeeTrap:
      'Do not count Ag₂CrO₄ as yellow—it is brick-red (used as the endpoint indicator in Mohr’s AgNO₃ titration)!',
  },

  // =========================================================================
  // CH 11: METALLURGY & ISOLATION OF ELEMENTS (Lakshya Class XII Ch 15)
  // =========================================================================
  {
    id: 'inorg-ch11-01',
    subject: 'inorganic',
    chapterId: 'inorg-metallurgy',
    chapterTitle: 'Metallurgy & Isolation of Elements',
    classLevel: 'Class 12',
    subtopic: 'Why Sulfide Ores Are Roasted Before Carbon Reduction',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Concept Gap', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 15 (Q5)',
    prompt:
      'A sulfide ore such as ZnS is first roasted to its oxide (ZnO) prior to reduction with carbon because:',
    options: [
      'A sulfide ore can never be reduced by any reducing agent.',
      'ZnS melts at too low a temperature for a blast furnace.',
      'The ΔG°_f of most metal sulfides is MORE negative than that of CS₂, whereas ΔG°_f of CO/CO₂ is far more negative than that of metal oxides.',
      'Metal oxides are always less thermally stable than metal sulfides at room temperature.',
    ],
    correctIndices: [2],
    formulaOrRule: 'Ellingham thermodynamics: ΔG°_f(CS₂) is positive/less negative than ΔG°_f(MS), so C + MS → M + CS₂ has ΔG° > 0 (non-spontaneous!)',
    explanation:
      'From the Ellingham diagram, carbon disulfide (CS₂) is thermodynamically unstable (high/positive ΔG°_f), sitting ABOVE most metal sulfides. Thus C cannot directly reduce ZnS to Zn + CS₂ (ΔG° > 0). Converting ZnS → ZnO lets carbon form highly stable CO/CO₂ (steeply negative ΔG°_f at high T), making ZnO + C → Zn + CO spontaneous!',
    conceptGapCleared:
      'Roasting sulfides to oxides is a THERMODYNAMIC necessity (CS₂ is too unstable to drive reduction), not merely a kinetic convenience!',
    learnSomethingNew:
      'For the same reason, H₂S also has a less negative ΔG°_f than most metal sulfides, so H₂ also fails to reduce sulfides like ZnS or PbS efficiently—except very noble HgS or Ag₂S!',
    jeeTrap:
      'Avoid vague statements like "oxides are always less stable than sulfides"—the real driver is comparing ΔG°_f(CS₂) vs ΔG°_f(CO/CO₂).',
  },
  {
    id: 'inorg-ch11-02',
    subject: 'inorganic',
    chapterId: 'inorg-metallurgy',
    chapterTitle: 'Metallurgy & Isolation of Elements',
    classLevel: 'Class 12',
    subtopic: 'Red vs White Bauxite Leaching & Hall-Héroult Process',
    type: 'single',
    level: 'JEE Mains',
    tags: ['Trick', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 15 (Q4, Q6)',
    prompt:
      'In Aluminium extraction: Process X is used for RED bauxite (chief impurity Fe₂O₃), and Serpeck’s process is used for WHITE bauxite to remove chief impurity Z. Identify X and Z:',
    options: [
      'X = Hall–Héroult process, Z = SiO₂',
      'X = Baeyer’s process, Z = SiO₂',
      'X = Serpeck’s process, Z = Fe₂O₃',
      'X = Cyanide leaching, Z = TiO₂',
    ],
    correctIndices: [1],
    formulaOrRule: 'Red bauxite (Fe₂O₃) → Baeyer’s process (NaOH leaching) · White bauxite (SiO₂) → Serpeck’s process (C + N₂ → AlN, SiO₂ volatilizes as Si)',
    explanation:
      'Red bauxite is rich in Fe₂O₃ and is purified by Baeyer’s process (leaching amphoteric Al₂O₃ into soluble Na[Al(OH)₄] while basic Fe₂O₃ stays insoluble). White bauxite is rich in SiO₂ and uses Serpeck’s process (heating with C + N₂ at 1800°C forms AlN and removes SiO₂ as volatile Si/SiO). During Hall–Héroult electrolysis, cryolite (Na₃AlF₆) and fluorspar (CaF₂) lower the melting point and boost electrical conductivity.',
    conceptGapCleared:
      'Don’t confuse ore purification (Baeyer / Hall / Serpeck leaching) with electrolytic reduction (Hall–Héroult using fused Al₂O₃ + Na₃AlF₆ + CaF₂)!',
    learnSomethingNew:
      'In Hall–Héroult electrolysis, graphite anodes are steadily consumed (C + O²⁻ → CO/CO₂: ~0.5 kg carbon burned per kg of Al produced), so anodes must be periodically replaced!',
    jeeTrap:
      'Option A mixes up Hall–Héroult (electrolysis) with Baeyer’s process (red bauxite leaching).',
  },
  {
    id: 'inorg-ch11-03',
    subject: 'inorganic',
    chapterId: 'inorg-metallurgy',
    chapterTitle: 'Metallurgy & Isolation of Elements',
    classLevel: 'Class 12',
    subtopic: 'MacArthur-Forrest Cyanide Process & Copper Pyrites',
    type: 'multiple',
    level: 'JEE Adv',
    tags: ['Multi-Concept', 'Concept Gap'],
    sourceRef: 'Lakshya XII · Ch 15 (Q18)',
    prompt:
      'Select ALL true statements regarding metallurgical extraction processes:',
    options: [
      'In precipitating Ag from Na[Ag(CN)₂], Zinc acts as BOTH a reducing agent and a complexing agent (forming [Zn(CN)₄]²⁻).',
      'During roasting of copper pyrites (CuFeS₂), it converts into a mixture of Cu₂S and FeS, which are partially oxidized.',
      'In froth flotation, pine oil acts as a collector while NaCN can act as a depressant to selectively separate PbS from ZnS.',
      'Blister copper gets its blistered appearance from escaping CO₂ gas during solidification.',
    ],
    correctIndices: [0, 1, 2],
    formulaOrRule: '2[Ag(CN)₂]⁻ + Zn → [Zn(CN)₄]²⁻ + 2Ag↓  |  Blister Cu: Cu₂S + 2Cu₂O → 6Cu + SO₂↑ (escaping SO₂, NOT CO₂!)',
    explanation:
      'A is TRUE: Zn reduces Ag⁺ → Ag and forms the stable soluble complex [Zn(CN)₄]²⁻. B is TRUE: 2CuFeS₂ + O₂ → Cu₂S + 2FeS + SO₂ (copper matte is Cu₂S + FeS). C is TRUE: NaCN forms soluble Na₂[Zn(CN)₄] on ZnS surface, depressing ZnS while PbS floats in the froth! D is FALSE: blisters on copper are caused by escaping SO₂ gas from self-reduction (Cu₂S + 2Cu₂O → 6Cu + SO₂), NOT CO₂!',
    conceptGapCleared:
      'NaCN in froth flotation works specifically because ZnS forms a water-soluble cyanide complex [Zn(CN)₄]²⁻, whereas PbS does not—allowing selective flotation of galena (PbS)!',
    learnSomethingNew:
      'Wait—why does O₂ (air) HAVE to be bubbled during cyanide leaching of native Ag/Au? Because Ag⁰/Au⁰ must first be OXIDIZED to Ag⁺/Au⁺ by O₂ before CN⁻ can complex them: 4Au + 8CN⁻ + O₂ + 2H₂O → 4[Au(CN)₂]⁻ + 4OH⁻!',
    jeeTrap:
      'Blister copper releases SO₂ (never CO₂!).',
  },
  {
    id: 'inorg-ch11-04',
    subject: 'inorganic',
    chapterId: 'inorg-metallurgy',
    chapterTitle: 'Metallurgy & Isolation of Elements',
    classLevel: 'Class 12',
    subtopic: 'Chromite Ore Fusion Stoichiometry',
    type: 'numerical',
    level: 'JEE Adv',
    tags: ['Calculation', 'NCERT Trap'],
    sourceRef: 'Lakshya XII · Ch 15 (Q40)',
    prompt:
      'Chromite ore (FeCr₂O₄) is fused with Na₂CO₃ in free access of air according to the balanced equation (with smallest integers):\n  4FeCr₂O₄ + yNa₂CO₃ + zO₂ → pNa₂CrO₄ + qFe₂O₃ + rCO₂\nFind the numerical value of (y + z − r).',
    numericalAnswer: 7,
    numericalTolerance: 0,
    numericalUnit: 'y + z − r',
    formulaOrRule: '4FeCr₂O₄ + 8Na₂CO₃ + 7O₂ → 8Na₂CrO₄ + 2Fe₂O₃ + 8CO₂  ⇒  y = 8, z = 7, r = 8 ⇒ y + z − r = 7',
    explanation:
      'From 4FeCr₂O₄: we get 8 Cr → 8 Na₂CrO₄ (p = 8), needing 8 Na₂CO₃ (y = 8) which releases 8 CO₂ (r = 8), and 4 Fe → 2 Fe₂O₃ (q = 2). Counting oxygen atoms: RHS = 8(4) + 2(3) + 8(2) = 32 + 6 + 16 = 54 O. LHS without O₂ = 4(4) + 8(3) = 16 + 24 = 40 O. Missing 14 O ⇒ 7 O₂ (z = 7). Thus y + z − r = 8 + 7 − 8 = 7!',
    conceptGapCleared:
      'Notice the instant shortcut: every Na₂CO₃ supplies 1 CO₂ (so y = r ALWAYS cancels out in y + z − r!), leaving simply z = 7!',
    learnSomethingNew:
      'Verify z = 7 via electrons: per FeCr₂O₄, Fe(+2→+3) loses 1e⁻ and 2Cr(+3→+6) lose 6e⁻ → total 7e⁻/mol × 4 = 28e⁻. Each O₂ gains 4e⁻ ⇒ 28/4 = 7 moles of O₂!',
    jeeTrap:
      'Checking oxygen by electron balance (28e⁻ / 4 = 7 O₂) is 5× faster and avoids arithmetic slips.',
  },
];
