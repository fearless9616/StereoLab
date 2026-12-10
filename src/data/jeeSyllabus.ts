import type { JeeSyllabusChapter, ReagentFlashcard } from '../types/chemistry';

export const JEE_SYLLABUS_CHAPTERS: JeeSyllabusChapter[] = [
  {
    id: 'ch-01-goc',
    number: '01',
    title: 'General Organic Chemistry (GOC)',
    classLevel: 'Class 11',
    weightage: 'High Yield',
    accentTone: 'indigo',
    summary:
      'Electronic effects (Inductive, Resonance, Hyperconjugation), aromaticity (Hückel 4n+2), and acid-base stability.',
    topics: [
      {
        id: 'goc-resonance-mesomeric',
        title: 'Resonance, Mesomeric Effect (±M) & SIR',
        keyEquation: 'Conjugated π / lone pair delocalization → ΔE_resonance lowers ground-state energy',
        mechanismSteps: [
          'Check coplanarity of adjacent p-orbitals (sp² or sp atoms).',
          'Delocalize π-electrons or lone pairs toward more electronegative atoms or empty p-orbitals without breaking σ-bonds.',
          'Evaluate steric inhibition of resonance (SIR): bulky ortho groups twist -NO₂ / -COOH out of the benzene plane.',
        ],
        whyItHappens:
          'Delocalizing charge across multiple parallel p-orbitals lowers electron-electron repulsion and spreads potential energy over a larger molecular orbital volume. When ortho substituents force a group out of plane (SIR), p-orbital overlap drops to cos²(θ) ≈ 0, switching off ±M.',
        jeeTrap:
          'Ortho-substituted benzoic acids are stronger acids than meta/para isomers (ortho effect via SIR + steric destabilization of neutral acid) even when the substituent is +I/-CH₃.',
        relatedPresetId: 'benzene',
      },
      {
        id: 'goc-hyperconjugation',
        title: 'Hyperconjugation (No-Bond Resonance)',
        keyEquation: 'σ(C-H) → p(empty) or π*(C=C) overlap; stability ∝ count of α-Hydrogens',
        mechanismSteps: [
          'Identify sp³ C-H bonds directly adjacent (α) to an sp² carbocation, radical, or C=C double bond.',
          'Align the α C-H σ-bond parallel to the empty p or π* orbital.',
          'Count total α-H atoms: more α-H = more hyperconjugative contributors = lower heat of hydrogenation.',
        ],
        whyItHappens:
          'Filled C-H σ bonding orbitals donate partial electron density into adjacent vacant p or antibonding π* orbitals, stabilizing electron-deficient carbons and lowering alkene energy by ~5–8 kJ/mol per α-H.',
        jeeTrap:
          'Bridgehead carbocations (e.g., 1-norbornyl) cannot flatten to sp² and their C-H bonds are orthogonal to the empty orbital — hyperconjugation fails (Bredt’s Rule).',
        relatedPresetId: 'isobutylene',
      },
      {
        id: 'goc-aromaticity',
        title: 'Aromaticity, Anti-Aromaticity & Frost Circles',
        keyEquation: 'Cyclic + Planar + Fully Conjugated + (4n + 2) π e⁻ → Aromatic; 4n π e⁻ → Anti-aromatic',
        mechanismSteps: [
          'Verify a continuous closed loop of overlapping p-orbitals around the ring.',
          'Count delocalizable π electrons (include only ONE lone pair per heteroatom if it sits in a parallel p-orbital).',
          'Apply Hückel rule: 2, 6, 10, 14 π e⁻ stabilize (aromatic); 4, 8, 12 π e⁻ destabilize (anti-aromatic) unless ring puckers (e.g., COT becomes tub-shaped non-aromatic).',
        ],
        whyItHappens:
          'In cyclic conjugated systems, Molecular Orbital energy levels split symmetrically (Frost polygon). (4n+2) electrons fill all bonding MOs completely with paired spins, while 4n electrons leave two unpaired electrons in degenerate non-bonding MOs (high energy diradical).',
        jeeTrap:
          'In Pyridine, the nitrogen lone pair lies in an sp² orbital in the ring plane (NOT in the 6π cloud), whereas in Pyrrole the lone pair occupies the p-orbital and IS counted in the 6π system.',
        relatedPresetId: 'benzene',
      },
    ],
  },
  {
    id: 'ch-02-hybridization-planes',
    number: '02',
    title: 'Hybridization, Molecular Planes & Bonding',
    classLevel: 'Class 11',
    weightage: 'Core Concept',
    accentTone: 'sky',
    summary:
      'How sp³, sp², and sp hybridization dictate 3D bond angles, orthogonal planes, π-bond locking, and dipole moments.',
    topics: [
      {
        id: 'hyb-sp3-sp2-sp-planes',
        title: 'Orbital Geometry: Why sp², sp³ & sp Create Distinct Planes',
        keyEquation: 'sp³ (109.5°, 2 orthogonal planes) · sp² (120°, 1 flat plane + π-lock) · sp (180°, linear + 2 ⊥ π-clouds)',
        mechanismSteps: [
          'Count steric number = σ-bonds + localized lone pairs (exclude delocalized lone pairs).',
          'sp³ mixes 1s + 3p → 4 tetrahedral lobes; any 2 bonds define a plane perpendicular to the plane of the other 2 bonds.',
          'sp² mixes 1s + 2p → 3 coplanar σ-bonds (120°); the leftover unhybridized pz orbital forms a side-by-side π-bond perpendicular to the molecular plane.',
          'sp mixes 1s + 1p → linear 180° axis with two mutually orthogonal π-bonds (py and pz).',
        ],
        whyItHappens:
          'Rotating a C=C double bond by 90° breaks the side-by-side overlap of the unhybridized p-orbitals (~260 kJ/mol barrier), permanently locking substituents into a rigid flat plane and creating Cis/Trans (E/Z) stereoisomers.',
        jeeTrap:
          'Even-cumulenes (like 1,3-dimethylallene, C=C=C) have terminal sp² planes locked at 90° to each other, creating axial chirality (optical activity without a chiral carbon!).',
        relatedPresetId: '1-3-dimethylallene',
      },
      {
        id: 'hyb-dipole-boiling',
        title: 'Cis vs Trans: Dipole Moment, Melting & Boiling Points',
        keyEquation: 'μ(cis-2-butene) = 0.33 D > μ(trans-2-butene) = 0 D; MP(trans) > MP(cis)',
        mechanismSteps: [
          'Draw bond dipole vectors along C(sp³)→C(sp²) or C→X bonds.',
          'In trans-alkenes with identical groups, opposite vectors cancel (μ = 0 D); in cis, vectors add constructively.',
          'Compare physical properties: higher dipole raises boiling point (cis > trans), while symmetrical crystal packing raises melting point (trans > cis).',
        ],
        whyItHappens:
          'Boiling breaks intermolecular dipole-dipole attractions in liquid phase (favoring polar cis), whereas melting breaks a rigid crystal lattice where symmetric trans molecules pack much more tightly.',
        jeeTrap:
          'In 1-chloro-1-propene or 2-pentene where electron-donating and withdrawing groups sit on opposite carbons, the trans isomer can have a LARGER dipole moment than cis!',
        relatedPresetId: 'trans-2-butene',
      },
    ],
  },
  {
    id: 'ch-03-isomerism-stereo',
    number: '03',
    title: 'Stereochemistry, CIP Rules & Conformations',
    classLevel: 'Class 11',
    weightage: 'High Yield',
    accentTone: 'amber',
    summary:
      'R/S & E/Z CIP priority, optical activity, meso compounds, Newman/Sawhorse conformations, and cyclohexane chair stability.',
    topics: [
      {
        id: 'stereo-cip-rs-ez',
        title: 'Cahn-Ingold-Prelog (CIP) R/S & E/Z Assignment',
        keyEquation: 'Priority 1 > 2 > 3 > 4 by atomic number (Z); group 4 in back: CW = (R), CCW = (S)',
        mechanismSteps: [
          'Rank all 4 atoms attached to a chiral center (or 2 per C=C carbon) by atomic number Z (heavier isotope wins ties: T > D > H).',
          'For ties, expand multiple bonds into phantom duplicate atoms: C=O counts as C bonded to (O, O); C≡N counts as C bonded to (N, N, N).',
          'Orient lowest priority (#4) away on a Dash bond; trace 1 → 2 → 3 (Clockwise = R, Counterclockwise = S). If #4 is on a Wedge, reverse the result.',
          'For alkenes: if both #1 groups lie on the same side of the C=C axis → (Z, zusammen); opposite sides → (E, entgegen).',
        ],
        whyItHappens:
          'CIP provides an unambiguous, geometry-invariant descriptor based purely on 3D handedness (chirality) and atomic connectivity, independent of naming conventions like cis/trans.',
        jeeTrap:
          'Never assume cis = Z or trans = E! In 1-bromo-2-chloro-1-fluoroethene, atomic number priority flips which group is #1.',
        relatedPresetId: 'lactic-acid-r',
      },
      {
        id: 'stereo-meso-symmetry',
        title: 'Meso Compounds, Symmetry Planes (σ) & Center of Inversion (i)',
        keyEquation: 'Achiral molecule WITH ≥ 2 chiral centers + internal σ or i → Optically Inactive (Meso)',
        mechanismSteps: [
          'Inspect molecule in its eclipsed (or staggered anti) conformation for a plane of symmetry (σ) or center of inversion (i).',
          'Verify that one half is the exact mirror image of the other (e.g., 2R,3S-tartaric acid).',
          'Count stereoisomers for symmetric molecules with n=2 chiral centers: 2^(n-1) + 2^((n-2)/2) = 3 (1 enantiomeric d/l pair + 1 meso).',
        ],
        whyItHappens:
          'Rotation of plane-polarized light by the (+)-rotating half of the molecule is cancelled identically by the (−)-rotating mirror half within the SAME molecule (internal compensation), making it superimposable on its mirror image.',
        jeeTrap:
          'A racemic mixture (±) is optically inactive by EXTERNAL compensation and can be resolved; a meso compound is a single pure achiral substance and CANNOT be resolved.',
        relatedPresetId: 'meso-tartaric-acid',
      },
      {
        id: 'stereo-conformations',
        title: 'Newman Projections & Cyclohexane Chair/Boat Energy',
        keyEquation: 'Anti (180°) < Gauche (60°, +3.8 kJ/mol) < Eclipsed (120°, +16) < Fully Eclipsed (0°, +19)',
        mechanismSteps: [
          'Sight directly down the C2–C3 σ-bond (front carbon = dot, rear carbon = circle).',
          'Measure dihedral angle φ between bulky groups: 180° (Anti) minimizes steric + torsional strain.',
          'In cyclohexane, chair flips interconvert all axial ↔ equatorial positions; bulky groups (like t-butyl) lock >99.9% equatorial to avoid 1,3-diaxial repulsion.',
        ],
        whyItHappens:
          'Eclipsed C-H bonds suffer torsional repulsion between filled σ-bonding electron clouds (and lose stabilizing σ → σ* hyperconjugation present in staggered anti conformers).',
        jeeTrap:
          'In ethylene glycol (HO-CH₂-CH₂-OH) and 2-fluoroethanol, intramolecular H-bonding or the hyperconjugative gauche effect makes the GAUCHE conformer MORE stable than ANTI!',
        relatedPresetId: 'cyclohexane-chair',
      },
    ],
  },
  {
    id: 'ch-04-alkanes',
    number: '04',
    title: 'Alkanes & Free Radical Substitution',
    classLevel: 'Class 11',
    weightage: 'Scoring',
    accentTone: 'emerald',
    summary:
      'Free radical halogenation selectivity (Cl₂ vs Br₂), Wurtz & Kolbe electrolysis, and radical stereochemistry.',
    topics: [
      {
        id: 'alkane-halogenation',
        title: 'Free Radical Halogenation (Reactivity vs Selectivity)',
        keyEquation: 'R-H + X₂ —(hν / Δ)→ R-X + HX  |  Selectivity: Br₂ (1°:2°:3° = 1:82:1600) >> Cl₂ (1:3.8:5)',
        mechanismSteps: [
          'Initiation: homolytic cleavage of X–X by UV light (hν) generating 2 X• radicals.',
          'Propagation 1 (RDS): X• abstracts H to form a planar sp² carbon radical R• + HX.',
          'Propagation 2: R• attacks X₂ from either face (giving racemic ± mixture at a new chiral center) to form R-X + X•.',
        ],
        whyItHappens:
          'By Hammond’s Postulate, hydrogen abstraction by Br• is endothermic (late transition state resembling the product radical R•), so radical stability (3° > 2° > 1°) dominates activation energy. Cl• abstraction is exothermic (early TS), hence less selective.',
        jeeTrap:
          'Chlorination of (R)-2-chlorobutane at C3 creates a second chiral center yielding a pair of DIASTEREOMERS (meso + active) in UNEQUAL amounts, not a 50:50 racemate!',
        relatedPresetId: '2-chlorobutane-r',
      },
      {
        id: 'alkane-wurtz-kolbe',
        title: 'Wurtz, Corey-House & Kolbe Electrolysis',
        keyEquation: '2 R-X + 2 Na —(dry ether)→ R-R;  R₂CuLi + R′-X → R-R′ (Corey-House)',
        mechanismSteps: [
          'Wurtz forms radical/carbanion intermediates coupling symmetrical alkyl halides (fails for 3° halides due to elimination).',
          'Corey-House uses Gilman reagent (R₂CuLi) for clean unsymmetrical alkane synthesis via SN2 on 1° R′-X.',
          'Kolbe electrolysis oxidizes RCOO⁻ at anode → R• + CO₂ → R-R dimer (pH of solution rises due to OH⁻ at cathode).',
        ],
        whyItHappens:
          'Dry ether is strictly required in Wurtz because any protic solvent (H₂O/ROH) rapidly protonates sodium/organosodium intermediates into simple alkanes before C-C coupling can occur.',
        jeeTrap:
          'Intramolecular Wurtz on 1,3-dihalopropane cleanly builds cyclopropane rings faster than intermolecular coupling due to proximity entropy.',
        relatedPresetId: 'cyclohexane-chair',
      },
    ],
  },
  {
    id: 'ch-05-alkenes',
    number: '05',
    title: 'Alkenes & Electrophilic Addition Stereochemistry',
    classLevel: 'Class 11',
    weightage: 'High Yield',
    accentTone: 'teal',
    summary:
      'Markovnikov vs anti-Markovnikov (peroxide), carbocation rearrangements, syn/anti stereospecific additions, and ozonolysis.',
    topics: [
      {
        id: 'alkene-electrophilic-add',
        title: 'HX Addition, Oxymercuration & Hydroboration-Oxidation',
        keyEquation: 'H₃O⁺ (Markovnikov + rearr.) · Hg(OAc)₂/NaBH₄ (Markovnikov, NO rearr.) · BH₃/H₂O₂ (Anti-Mark, Syn)',
        mechanismSteps: [
          'Acid-catalyzed hydration forms a free planar carbocation → 1,2-H or 1,2-Me shifts occur to reach more stable carbocation.',
          'Oxymercuration forms a bridged cyclic mercurinium ion (no free carbocation → zero rearrangement, anti addition).',
          'Hydroboration proceeds via a concerted 4-membered cyclic transition state: B attaches to less hindered carbon, H to more substituted carbon (strict SYN addition).',
        ],
        whyItHappens:
          'In BH₃, boron is electrophilic AND sterically bulky, so both electronic δ⁺ stabilization at the substituted carbon and steric relief align to deliver boron to the terminal carbon in a single concerted step.',
        jeeTrap:
          'Peroxide effect (Kharasch anti-Markovnikov radical addition) works ONLY for HBr — not HCl (endothermic step 2) and not HI (endothermic step 1).',
        relatedPresetId: 'but-1-ene',
      },
      {
        id: 'alkene-syn-anti-stereo',
        title: 'Stereospecific Syn & Anti Additions (CAR / TAC Rule)',
        keyEquation: 'cis-2-butene + Br₂/CCl₄ (Anti) → (±) Racemic · trans-2-butene + Br₂/CCl₄ (Anti) → Meso',
        mechanismSteps: [
          'Br₂/CCl₄ forms a cyclic bromonium ion; Br⁻ attacks backside (strict ANTI addition).',
          'Cold dil. KMnO₄ or OsO₄/NaHSO₃ forms a cyclic osmate/manganate ester (strict SYN dihydroxylation).',
          'Apply CAR/TAC mnemonic: Cis + Anti = Racemic; Trans + Anti = Meso; Cis + Syn = Meso; Trans + Syn = Racemic.',
        ],
        whyItHappens:
          'Because the π-bond locks substituents in a plane, backside attack on the 3-membered bromonium ring forces incoming Br⁻ 180° opposite the bridging Br⁺, translating E/Z geometry deterministically into erythro (meso) or threo (racemic) diastereomers.',
        jeeTrap:
          'This works ONLY when both ends of the alkene carry identical substituents (like 2-butene). For unsymmetrical alkenes, you get erythro vs threo racemic pairs instead of meso!',
        relatedPresetId: 'cis-2-butene',
      },
      {
        id: 'alkene-ozonolysis',
        title: 'Reductive vs Oxidative Ozonolysis',
        keyEquation: 'R₂C=CHR′ + 1) O₃, 2) Zn/H₂O (or Me₂S) → R₂C=O + O=CHR′',
        mechanismSteps: [
          '1,3-Dipolar cycloaddition of O₃ across C=C forms unstable molozonide.',
          'Retro-cycloaddition and recombination yield the ozonide.',
          'Reductive workup (Zn/H₂O or Me₂S) stops at aldehydes/ketones; oxidative workup (H₂O₂) oxidizes aldehydes to -COOH.',
        ],
        whyItHappens:
          'Ozone cleaves BOTH the σ and π bonds of C=C cleanly without touching saturated C-C bonds, acting as a molecular scissor that locates exact double-bond positions in structure-elucidation problems.',
        jeeTrap:
          'Benzene gives 3 equivalents of glyoxal (OHC-CHO); o-xylene gives a 3:2:1 ratio of glyoxal : methylglyoxal : diacetyl — proof of Kekulé resonance!',
        relatedPresetId: 'trans-2-butene',
      },
    ],
  },
  {
    id: 'ch-06-alkynes',
    number: '06',
    title: 'Alkynes & Stereoselective Reduction',
    classLevel: 'Class 11',
    weightage: 'Scoring',
    accentTone: 'rose',
    summary:
      'Terminal alkyne acidity, Lindlar syn vs Birch anti reductions, and Hg²⁺/H₂SO₄ keto-enol hydration.',
    topics: [
      {
        id: 'alkyne-lindlar-birch',
        title: 'Lindlar Catalyst (Cis) vs Birch Na/NH₃ (Trans) Reduction',
        keyEquation: 'R-C≡C-R + H₂/Pd-CaCO₃ (Lindlar) → cis-Alkene  |  + Na/liq.NH₃ → trans-Alkene',
        mechanismSteps: [
          'Lindlar (Pd poisoned with Pb(OAc)₂/quinoline) adsorbs both H atoms and the alkyne on the metal surface → SYN delivery stops at cis-alkene.',
          'Birch (Na/liq. NH₃) transfers 1e⁻ to form a radical anion; the two R groups minimize repulsion by adopting a TRANS vinyl radical geometry before protonation.',
        ],
        whyItHappens:
          'Poisoning Pd lowers catalyst activity so the less-strongly-adsorbed alkene desorbs before over-reduction to alkane. In Na/NH₃, electrostatic repulsion between the carbanion lone pair and bulky R groups locks the trans intermediate.',
        jeeTrap:
          'Terminal alkynes (R-C≡C-H) are deprotonated by NaNH₂ formed in Na/liq. NH₃ unless excess NH₄Cl proton donor is present.',
        relatedPresetId: 'ethyne',
      },
      {
        id: 'alkyne-hydration',
        title: 'Kucherov Hydration & Terminal Alkyne Acidity',
        keyEquation: 'R-C≡C-H + HgSO₄ / dil. H₂SO₄ → [R-C(OH)=CH₂] ⇌ R-CO-CH₃',
        mechanismSteps: [
          'Hg²⁺ complexes with the triple bond; H₂O attacks the more substituted carbon (Markovnikov).',
          'Protonolysis removes Hg²⁺ to give an unstable enol.',
          'Rapid tautomerization shifts the H from O to C, forming a ketone (only ethyne gives acetaldehyde).',
        ],
        whyItHappens:
          'The C=O bond (~745 kJ/mol) + C-H bond is thermodynamically stronger by ~45–60 kJ/mol than C=C + O-H, driving tautomerization overwhelmingly to the keto form. Meanwhile sp carbons (50% s-character) hold lone pairs tightly (pKa ≈ 25).',
        jeeTrap:
          'Terminal alkynes give white precipitate with Tollens reagent (AgNO₃/NH₄OH) and red precipitate with Cu₂Cl₂/NH₄OH — internal alkynes do NOT.',
        relatedPresetId: 'acetone-enol',
      },
    ],
  },
  {
    id: 'ch-07-aromatics',
    number: '07',
    title: 'Aromatic Compounds & Electrophilic Substitution',
    classLevel: 'Class 11',
    weightage: 'High Yield',
    accentTone: 'indigo',
    summary:
      'EAS (Arenium ion / Wheland intermediate), Friedel-Crafts limitations, ortho/para vs meta directing effects, and Benzyne.',
    topics: [
      {
        id: 'arom-eas-directing',
        title: 'Electrophilic Aromatic Substitution (EAS) & Directing Power',
        keyEquation: 'Ar-H + E⁺ —(slow, RDS)→ [Arenium σ-Complex] —(fast, -H⁺)→ Ar-E',
        mechanismSteps: [
          'Generate strong electrophile (NO₂⁺, SO₃, R⁺, R-C≡O⁺, X⁺-FeX₃).',
          'Rate-determining attack breaks aromaticity to form resonance-stabilized Wheland σ-complex (no primary kinetic isotope effect for nitration/halogenation).',
          'Fast deprotonation restores the 150 kJ/mol aromatic stabilization energy.',
        ],
        whyItHappens:
          'Electron-donating (+M/+I) groups stabilize positive charge directly on the ipso carbon when attack occurs ortho/para; electron-withdrawing (-M/-I) groups destabilize ortho/para σ-complexes so attack defaults to meta.',
        jeeTrap:
          'Halogens (-F, -Cl, -Br, -I) are DEACTIVATING (-I > +M governs rate) yet ORTHO/PARA directing (+M stabilizes the o/p arenium ion)! And Sulfonation IS reversible and shows primary KIE (k_H/k_D > 1).',
        relatedPresetId: 'benzene',
      },
      {
        id: 'arom-friedel-crafts',
        title: 'Friedel-Crafts Alkylation vs Acylation & Limitations',
        keyEquation: 'ArH + RCOCl / AlCl₃ → Ar-COR (no rearrangement, no polyacylation)',
        mechanismSteps: [
          'Alkylation forms carbocations → undergoes 1,2-hydride/methyl rearrangements and polyalkylation (product is more activated).',
          'Acylation forms resonance-stabilized acylium ion (R-C≡O⁺) → zero rearrangement and deactivating -COR stops at monoacylation.',
          'Follow with Clemmensen (Zn-Hg/HCl) or Wolff-Kishner (NH₂NH₂/KOH) to obtain straight-chain n-alkylbenzenes.',
        ],
        whyItHappens:
          'Strongly deactivated rings (nitrobenzene, -CF₃, -SO₃H) lack sufficient π-nucleophilicity, while aniline (-NH₂) forms an acid-base adduct with Lewis acid AlCl₃ turning into a strongly deactivating -NH₂⁺AlCl₃⁻ salt.',
        jeeTrap:
          'Nitrobenzene is so inert to Friedel-Crafts that it is actually used as a SOLVENT for Friedel-Crafts reactions!',
        relatedPresetId: 'benzene',
      },
    ],
  },
  {
    id: 'ch-08-haloalkanes',
    number: '08',
    title: 'Haloalkanes, SN1/SN2 & E1/E2 Eliminations',
    classLevel: 'Class 12',
    weightage: 'High Yield',
    accentTone: 'amber',
    summary:
      'Walden inversion (SN2), carbocation racemization (SN1), NGP retention, anti-periplanar E2, and Hofmann vs Zaitsev.',
    topics: [
      {
        id: 'halo-sn2-sn1',
        title: 'SN2 Walden Inversion vs SN1 Ion-Pair Racemization',
        keyEquation: 'SN2: Rate = k[RX][Nu] (100% inversion)  |  SN1: Rate = k[RX] (partial racemization + slight inversion)',
        mechanismSteps: [
          'SN2: Nucleophile attacks the C-X σ* antibonding orbital from 180° backside through a pentacoordinate trigonal bipyramidal TS → 100% stereochemical inversion.',
          'SN1: Slow C-X heterolysis in polar protic solvent creates a planar sp² carbocation; nucleophile attacks both faces (front face slightly shielded by departing X⁻ → slight excess inversion).',
          'Substrate order: SN2 (Me > 1° > 2° >> 3°); SN1 (allylic/benzylic > 3° > 2° >> 1°).',
        ],
        whyItHappens:
          'Backside attack maximizes overlap with the large rear lobe of the C-X σ* orbital while avoiding electrostatic repulsion from the δ⁻ leaving group. Polar aprotic solvents (DMSO, DMF, acetone) leave anions unsolvated and hyper-nucleophilic for SN2.',
        jeeTrap:
          'SN2 does NOT always change R to S! If the incoming nucleophile has a different CIP priority rank than the leaving group, configuration retention of the letter can still occur with geometrical inversion.',
        relatedPresetId: '2-chlorobutane-r',
      },
      {
        id: 'halo-e2-antiperiplanar',
        title: 'E2 Anti-Periplanar Elimination & Zaitsev vs Hofmann',
        keyEquation: 'R-CH₂-CHX-R′ + Base → Alkene  |  Dihedral angle H-C-C-X MUST be 180° (anti-periplanar)',
        mechanismSteps: [
          'Align β-H and leaving group X at 180° (trans-diaxial in cyclohexane rings!).',
          'Base abstracts β-H synchronously as C=C π-bond forms and X⁻ departs (concerted 1-step, k_H/k_D ≈ 3–7).',
          'Small base (EtO⁻) gives Zaitsev (more substituted) alkene; bulky base (t-BuO⁻) or poor leaving group (-F, -NR₃⁺) gives Hofmann (less substituted) alkene.',
        ],
        whyItHappens:
          'Anti-periplanar alignment places the filled C-H σ orbital directly parallel to the rear lobe of the C-X σ* orbital, allowing smooth electron flow into the forming π-bond with minimal steric clash.',
        jeeTrap:
          'In cis-1-bromo-4-tert-butylcyclohexane, Br is axial → fast E2! In the trans isomer, t-Bu locks Br equatorial → E2 is ~500× slower because no anti-periplanar ring flip is accessible.',
        relatedPresetId: 'cyclohexane-chair',
      },
    ],
  },
  {
    id: 'ch-09-alcohols-phenols-ethers',
    number: '09',
    title: 'Alcohols, Phenols & Ethers',
    classLevel: 'Class 12',
    weightage: 'High Yield',
    accentTone: 'emerald',
    summary:
      'Lucas test, Pinacol-Pinacolone rearrangement, Reimer-Tiemann, Kolbe-Schmidt, and Williamson ether synthesis.',
    topics: [
      {
        id: 'alc-pinacol-dehydration',
        title: 'Acid Dehydration & Pinacol–Pinacolone Rearrangement',
        keyEquation: 'R₂C(OH)-C(OH)R′₂ —(H⁺/Δ)→ R-CO-CR′₂R  |  Migratory Aptitude: H > Ph (p-OMe > p-Me > Ph > p-NO₂) > 3° > 2° > 1°',
        mechanismSteps: [
          'Protonate the -OH whose loss forms the MORE stable carbocation (tertiary / benzylic).',
          '1,2-Shift of the adjacent group with highest migratory aptitude (electron-rich aryl > H > alkyl) migrates to the carbocation.',
          'Deprotonation of the resulting resonance-stabilized oxonium ion yields the ketone (pinacolone).',
        ],
        whyItHappens:
          'Formation of the strong C=O π-bond and resonance stabilization of the protonated carbonyl (+C=OH) provides a massive thermodynamic driving force for the 1,2-migration.',
        jeeTrap:
          'In cyclic 1,2-diols, anti-periplanar geometry dictates which bond migrates — causing dramatic ring expansion (5→6) or ring contraction (6→5)!',
        relatedPresetId: 'acetone-keto',
      },
      {
        id: 'phenol-reimer-kolbe',
        title: 'Phenol Acidity, Reimer-Tiemann & Kolbe-Schmidt',
        keyEquation: 'PhOH + CHCl₃ / aq. NaOH → Salicylaldehyde (major ortho)  |  PhONa + CO₂ (4-7 atm) → Salicylic Acid',
        mechanismSteps: [
          'NaOH deprotonates phenol to strongly activating phenoxide (PhO⁻).',
          'CHCl₃ + OH⁻ undergoes α-elimination to generate neutral electrophile dichlorocarbene (:CCl₂).',
          'Ortho attack followed by hydrolysis gives salicylaldehyde (stabilized by intramolecular H-bonding).',
        ],
        whyItHappens:
          'Dichlorocarbene (:CCl₂) has an empty p-orbital (6 valence e⁻) making it strongly electrophilic yet neutral, so it reacts rapidly with the negatively charged phenoxide ring without destroying the base medium.',
        jeeTrap:
          'When CCl₄ replaces CHCl₃ in Reimer-Tiemann, the product is Salicylic Acid instead of Salicylaldehyde; and if both ortho & para positions are blocked, an abnormal Reimer-Tiemann cyclohexadienone forms!',
        relatedPresetId: 'benzene',
      },
      {
        id: 'ether-williamson-hi',
        title: 'Williamson Synthesis & HI Cleavage Mechanism',
        keyEquation: 'R-O⁻Na⁺ + R′-X (1°/Me) → R-O-R′  |  R-O-R′ + HI → SN2 (1°/2°) or SN1 (3°/benzylic)',
        mechanismSteps: [
          'For Williamson synthesis of unsymmetrical ethers like t-Bu-O-Me, ALWAYS use t-BuO⁻ (bulky alkoxide) + Me-I (unhindered 1° halide).',
          'For HI cleavage: protonate ether oxygen first.',
          'If either group forms a stable 3° / benzylic / allylic carbocation, cleavage goes SN1 → that group gets the I⁻! Otherwise SN2 puts I⁻ on the LESS hindered carbon.',
        ],
        whyItHappens:
          'Using a 3° alkyl halide with a strong alkoxide base triggers E2 elimination (isobutylene) instead of SN2 substitution because the backside of a 3° carbon is sterically blocked.',
        jeeTrap:
          'Anisole (Ph-O-CH₃) + HI ALWAYS yields Phenol + CH₃I — the C(sp²)-O bond has partial double-bond resonance character and never undergoes SN2 or SN1.',
        relatedPresetId: 'isobutylene',
      },
    ],
  },
  {
    id: 'ch-10-aldehydes-ketones',
    number: '10',
    title: 'Aldehydes & Ketones (Nucleophilic Addition & Enolates)',
    classLevel: 'Class 12',
    weightage: 'High Yield',
    accentTone: 'sky',
    summary:
      'Nucleophilic addition reactivity, Aldol & Intramolecular Aldol, Cannizzaro, Perkin, Wittig, and Haloform test.',
    topics: [
      {
        id: 'carb-aldol-condensation',
        title: 'Aldol Addition, Condensation & Crossed Aldol',
        keyEquation: '2 R-CH₂-CHO —(dil. OH⁻)→ β-Hydroxyaldehyde —(Δ, -H₂O)→ α,β-Unsaturated Aldehyde',
        mechanismSteps: [
          'Base removes acidic α-H (pKa ~19–20) to form a resonance-stabilized enolate ion.',
          'Enolate carbon attacks the electrophilic carbonyl carbon (π* C=O) of a second molecule.',
          'Protonation gives the β-hydroxy carbonyl (Aldol); gentle heating drives E1cb dehydration to a conjugated enone/enal.',
        ],
        whyItHappens:
          'Aldehydes are more reactive electrophiles than ketones for TWO reasons: less steric crowding around C=O and fewer electron-donating (+I) alkyl groups, leaving a larger δ⁺ on the carbonyl carbon.',
        jeeTrap:
          'Intramolecular aldol of 1,4- or 1,5-dicarbonyls strongly prefers forming strain-free 5- or 6-membered rings over 3-, 4-, or 7-membered rings.',
        relatedPresetId: 'propanal',
      },
      {
        id: 'carb-cannizzaro-haloform',
        title: 'Cannizzaro Disproportionation & Iodoform Test',
        keyEquation: '2 Ar-CHO (no α-H) + conc. 50% NaOH → Ar-COO⁻ + Ar-CH₂OH',
        mechanismSteps: [
          'OH⁻ adds to the more electrophilic aldehyde (e.g., HCHO in crossed Cannizzaro) forming a tetrahedral alkoxide.',
          'Rate-determining direct HYDRIDE (H⁻) transfer shifts H⁻ from the adduct to the second aldehyde.',
          'Fast proton transfer yields carboxylate salt + primary alcohol (the more electrophilic aldehyde is ALWAYS oxidized!).',
        ],
        whyItHappens:
          'Without α-hydrogens, enolate formation is impossible; high base concentration forms a dianion adduct whose strong electron push expels a hydride ion directly to a neighboring carbonyl.',
        jeeTrap:
          '2-Methylpropanal (i-Pr-CHO) has an α-H yet still undergoes Cannizzaro at high temperature! And in the Iodoform test (I₂/NaOH), ethanol, acetaldehyde, methyl ketones, and 2-alkanols all give yellow CHI₃ precipitate.',
        relatedPresetId: 'acetone-keto',
      },
    ],
  },
  {
    id: 'ch-11-carboxylic-acids',
    number: '11',
    title: 'Carboxylic Acids & Acyl Derivatives',
    classLevel: 'Class 12',
    weightage: 'Core Concept',
    accentTone: 'teal',
    summary:
      'Nucleophilic acyl substitution (addition-elimination), Fischer esterification, HVZ reaction, and β-keto decarboxylation.',
    topics: [
      {
        id: 'acid-nas-order',
        title: 'Nucleophilic Acyl Substitution & Reactivity Order',
        keyEquation: 'R-COCl > (RCO)₂O > R-COOR′ ≈ R-COOH > R-CONH₂',
        mechanismSteps: [
          'Nucleophile attacks C=O to form a tetrahedral intermediate (step 1, RDS for esters/amides).',
          'C=O π-bond reforms while expelling the best leaving group (weakest base: Cl⁻ > RCOO⁻ > RO⁻ > NH₂⁻).',
          'Fischer esterification (RCOOH + R′OH / H⁺) is reversible — isotopic ¹⁸O labeling proves the acyl C–OH bond breaks (not alcohol C–O).',
        ],
        whyItHappens:
          'Reactivity depends on BOTH leaving-group basicity AND resonance donation into C=O: nitrogen in amides is less electronegative than O/Cl, donating strongly into C=O and drastically lowering carbonyl electrophilicity.',
        jeeTrap:
          'β-Keto acids (R-CO-CH₂-COOH) decarboxylate effortlessly on mild heating via a 6-membered cyclic transition state producing an enol tautomer + CO₂!',
        relatedPresetId: 'lactic-acid-r',
      },
      {
        id: 'acid-hvz',
        title: 'Hell–Volhard–Zelinsky (HVZ) α-Halogenation',
        keyEquation: 'R-CH₂-COOH + Br₂ / cat. Red P → R-CH(Br)-COOH',
        mechanismSteps: [
          'Red P + Br₂ forms PBr₃, converting a small fraction of acid into acyl bromide (R-CH₂-COBr).',
          'Acyl bromide readily enolizes (unlike free carboxylic acids) and reacts rapidly with Br₂ at the α-carbon.',
          'Trans-acylation exchanges the α-bromo acyl bromide with unreacted carboxylic acid, continuing the catalytic cycle.',
        ],
        whyItHappens:
          'Free carboxylic acids resist enolization because their acidic -OH proton is removed first; converting to -COBr removes the acidic proton and makes α-H enolization fast.',
        jeeTrap:
          'Only catalytic red phosphorus is needed (not stoichiometric), and acids without an α-hydrogen (like benzoic acid or pivalic acid) do NOT give HVZ.',
        relatedPresetId: 'd-tartaric-acid',
      },
    ],
  },
  {
    id: 'ch-12-amines',
    number: '12',
    title: 'Amines, Diazonium Salts & Hofmann Rearrangement',
    classLevel: 'Class 12',
    weightage: 'High Yield',
    accentTone: 'rose',
    summary:
      'Aqueous vs gas-phase basicity, Gabriel phthalimide, Hofmann bromamide (retention!), Hinsberg test, and diazonium coupling.',
    topics: [
      {
        id: 'amine-basicity-hinsberg',
        title: 'Basicity in Aqueous vs Gas Phase & Hinsberg Test',
        keyEquation: 'Aqueous Me: 2° > 1° > 3° > NH₃  |  Aqueous Et: 2° > 3° > 1° > NH₃  |  Gas: 3° > 2° > 1°',
        mechanismSteps: [
          'In gas phase, +I inductive effect alone governs stability of R₃NH⁺ → 3° > 2° > 1°.',
          'In water, hydrogen-bonding solvation favors 1° (3 N-H bonds) > 2° (2 N-H) > 3° (1 N-H), while steric hindrance blocks water around 3°.',
          'Hinsberg (PhSO₂Cl/KOH): 1° forms alkali-soluble sulfonamide; 2° forms insoluble sulfonamide; 3° does not react.',
        ],
        whyItHappens:
          'Aqueous pKb is a delicate balance of +I stabilization, solvation enthalpy of the conjugate ammonium ion, and steric crowding — causing the famous 213 (methyl) vs 231 (ethyl) crossover tested every year in JEE.',
        jeeTrap:
          'Ortho-substituted anilines (even with +I/-CH₃, like o-toluidine) are WEAKER bases than aniline due to Steric Inhibition of Protonation (SIP)!',
        relatedPresetId: 'benzene',
      },
      {
        id: 'amine-hofmann-diazonium',
        title: 'Hofmann Bromamide (Retention!) & Diazonium Chemistry',
        keyEquation: 'R-CONH₂ + Br₂ / 4 NaOH → R-NH₂ (1 carbon less, 100% retention of chiral R)',
        mechanismSteps: [
          'N-bromination followed by base-induced α-elimination triggers concerted 1,2-migration of R from C to N as Br⁻ leaves, forming an isocyanate (R-N=C=O).',
          'Because R migrates intramolecularly with its bonding electron pair, a chiral migrating carbon retains 100% configuration!',
          'Hydrolysis and decarboxylation of carbamic acid yields primary amine R-NH₂.',
        ],
        whyItHappens:
          'The migrating alkyl/aryl group never detaches as a free radical or carbocation; it slides across to electron-deficient nitrogen in a concerted transition state preserving exact 3D stereochemistry.',
        jeeTrap:
          'Direct nitration of aniline with HNO₃/H₂SO₄ yields 47% META-nitroaniline because strong acid protonates -NH₂ into the meta-directing anilinium ion (-NH₃⁺)! Protect as acetanilide first.',
        relatedPresetId: 'lactic-acid-r',
      },
    ],
  },
  {
    id: 'ch-13-biomolecules-polymers',
    number: '13',
    title: 'Biomolecules (Carbohydrates, Amino Acids & Polymers)',
    classLevel: 'Class 12',
    weightage: 'Scoring',
    accentTone: 'indigo',
    summary:
      'D-Glucose mutarotation & anomers, osazone formation, zwitterions & isoelectric point (pI), and peptide linkage.',
    topics: [
      {
        id: 'bio-glucose-mutarotation',
        title: 'D-Glucose Cyclic Hemiacetal, Anomers & Mutarotation',
        keyEquation: 'α-D-Glucopyranose (+112°) ⇌ Open-chain aldehyde ⇌ β-D-Glucopyranose (+18.7°)  ⇒  Eq. +52.7°',
        mechanismSteps: [
          'C5-OH attacks C1=O intramolecularly to form a 6-membered pyranose ring, turning C1 into a new chiral anomeric carbon.',
          'In β-D-glucose, ALL FIVE bulky substituents (-OH and -CH₂OH) sit in strain-free EQUATORIAL chair positions (~64% at equilibrium).',
          'D-Glucose, D-Mannose (C2 epimer), and D-Fructose all form the IDENTICAL yellow osazone because C1 and C2 chirality is destroyed.',
        ],
        whyItHappens:
          'Equatorial placement eliminates 1,3-diaxial steric clashes in the pyranose chair, explaining why β-D-glucopyranose is the most abundant stereoisomer in nature.',
        jeeTrap:
          'Sucrose is a NON-REDUCING disaccharide (no mutarotation, no Tollens/Fehling) because both anomeric carbons (C1 of α-glucose & C2 of β-fructose) are locked in the glycosidic acetal bond.',
        relatedPresetId: 'cyclohexane-chair',
      },
      {
        id: 'bio-amino-acids',
        title: 'Amino Acids, Zwitterions & Isoelectric Point (pI)',
        keyEquation: 'Neutral AA: pI = (pKa₁ + pKa₂)/2  |  Acidic AA: avg of 2 acidic pKas  |  Basic AA: avg of 2 basic pKas',
        mechanismSteps: [
          'All natural proteinogenic α-amino acids (except achiral Glycine) have the L-configuration — which is (S) for all except L-Cysteine (R, due to sulfur CIP rank!).',
          'At pH = pI, net charge is zero (zwitterion H₃N⁺-CHR-COO⁻) → minimum solubility and zero migration in electrophoresis.',
          'At pH < pI, molecule is positively charged (migrates to cathode); at pH > pI, negatively charged (anode).',
        ],
        whyItHappens:
          'Internal acid-base proton transfer from -COOH (pKa ~2) to -NH₂ (pKa ~9.5) is strongly exothermic, producing high-melting ionic dipolar solids.',
        jeeTrap:
          'L-Cysteine is (R) NOT because its 3D shape is opposite to L-Alanine, but purely because -CH₂SH outranks -COOH under CIP atomic-number rules (S > O)!',
        relatedPresetId: 'lactic-acid-s',
      },
    ],
  },
  {
    id: 'ch-14-poc',
    number: '14',
    title: 'Practical Organic Chemistry (POC) & Qualitative Tests',
    classLevel: 'Class 12',
    weightage: 'Scoring',
    accentTone: 'emerald',
    summary:
      'Lassaigne’s extract, functional group distinguishing tests (Tollens, Fehling, Lucas, Victor Meyer, FeCl₃, 2,4-DNP).',
    topics: [
      {
        id: 'poc-functional-tests',
        title: 'Distinguishing Functional Groups (JEE Lab Matrix)',
        keyEquation: '2,4-DNP (C=O) · Tollens (All RCHO & ArCHO) · Fehling (Aliphatic RCHO only) · Neutral FeCl₃ (Phenols/Enols)',
        mechanismSteps: [
          'Aldehydes vs Ketones: Both give orange-red 2,4-DNP; Tollens silver mirror tests positive for aliphatic & aromatic aldehydes (plus α-hydroxy ketones & HCOOH); Fehling’s red Cu₂O works ONLY for aliphatic aldehydes.',
          'Alcohols (1°/2°/3°): Lucas reagent (conc. HCl/anhyd. ZnCl₂) gives instant turbidity for 3°/benzylic/allylic (SN1), 5 min for 2°, none at room temp for 1°.',
          'Carbylamine test (CHCl₃/alc. KOH): foul-smelling isocyanide exclusively confirms 1° aliphatic/aromatic amines.',
        ],
        whyItHappens:
          'Fehling’s Cu²⁺ complex is a weaker oxidizing agent than Tollens [Ag(NH₃)₂]⁺, so resonance-stabilized benzaldehyde resists oxidation by Fehling’s solution.',
        jeeTrap:
          'Fructose is a ketose yet STILL gives positive Tollens & Fehling tests because basic medium isomerizes it via Lobry de Bruyn–van Ekenstein enediol rearrangement into glucose & mannose!',
        relatedPresetId: 'propanal',
      },
    ],
  },
];

export const REAGENT_FLASHCARDS: ReagentFlashcard[] = [
  {
    id: 'fc-lindlar',
    reagent: 'H₂ / Pd-CaCO₃, Quinoline (Lindlar)',
    category: 'Alkynes → Alkenes',
    transformation: 'Internal Alkyne → cis-(Z)-Alkene',
    stereochemistry: 'Strict SYN addition on metal surface',
    whyRule: 'Lead/quinoline poison deactivates Pd just enough to stop after 1st π-bond reduction.',
    relatedPresetId: 'cis-2-butene',
  },
  {
    id: 'fc-birch-alkyne',
    reagent: 'Na / Liquid NH₃ (Birch)',
    category: 'Alkynes → Alkenes',
    transformation: 'Internal Alkyne → trans-(E)-Alkene',
    stereochemistry: 'Strict ANTI addition via trans vinyl radical anion',
    whyRule: 'Lone-pair / alkyl steric repulsion forces the intermediate radical anion into trans geometry.',
    relatedPresetId: 'trans-2-butene',
  },
  {
    id: 'fc-bh3',
    reagent: '1) BH₃·THF  2) H₂O₂ / OH⁻',
    category: 'Hydroboration-Oxidation',
    transformation: 'Alkene → Anti-Markovnikov Alcohol (No Rearrangement)',
    stereochemistry: 'Strict SYN addition of H and OH',
    whyRule: 'Concerted 4-membered TS places bulky boron on the less substituted carbon; oxidation retains C-B stereochemistry.',
    relatedPresetId: 'but-1-ene',
  },
  {
    id: 'fc-oxymerc',
    reagent: '1) Hg(OAc)₂, H₂O  2) NaBH₄',
    category: 'Oxymercuration-Demercuration',
    transformation: 'Alkene → Markovnikov Alcohol (Zero Carbocation Rearrangement)',
    stereochemistry: 'ANTI addition via cyclic mercurinium ion',
    whyRule: 'Bridged mercurinium ion prevents 1,2-hydride/methyl shifts while δ⁺ directs H₂O to more substituted carbon.',
    relatedPresetId: 'isobutylene',
  },
  {
    id: 'fc-oso4',
    reagent: 'OsO₄ / NaHSO₃  or  Cold dil. KMnO₄',
    category: 'Dihydroxylation',
    transformation: 'Alkene → vicinal 1,2-Diol',
    stereochemistry: 'Strict SYN (Cis-alkene → Meso; Trans-alkene → Racemic)',
    whyRule: 'Both oxygens attach from the same face via a 5-membered cyclic osmate/manganate ester.',
    relatedPresetId: 'meso-tartaric-acid',
  },
  {
    id: 'fc-br2-ccl4',
    reagent: 'Br₂ / CCl₄ (dark)',
    category: 'Halogenation of Alkenes',
    transformation: 'Alkene → vicinal Dibromide',
    stereochemistry: 'Strict ANTI (Cis-alkene → Racemic; Trans-alkene → Meso)',
    whyRule: 'Cyclic bromonium ion blocks front face, forcing backside attack by Br⁻.',
    relatedPresetId: 'trans-2-butene',
  },
  {
    id: 'fc-mcpba',
    reagent: 'm-CPBA (Peroxyacid) → H₃O⁺',
    category: 'Epoxidation & Hydrolysis',
    transformation: 'Alkene → Epoxide (Syn) → trans-1,2-Diol (Net Anti)',
    stereochemistry: 'Retention on epoxidation; SN2 inversion on ring opening',
    whyRule: 'Concerted butterfly TS gives stereospecific epoxide; backside H₂O attack yields anti diol.',
    relatedPresetId: 'cis-2-butene',
  },
  {
    id: 'fc-socl2-py',
    reagent: 'SOCl₂ / Pyridine  vs  SOCl₂ (neat, Darzens)',
    category: 'Alcohol → Alkyl Chloride',
    transformation: 'R-OH → R-Cl',
    stereochemistry: 'With Pyridine: SN2 INVERSION · Neat (no base): SNi RETENTION',
    whyRule: 'Pyridine traps HCl liberating free Cl⁻ for backside SN2; neat chlorosulfite collapses intramolecularly from the front face.',
    relatedPresetId: '2-chlorobutane-r',
  },
  {
    id: 'fc-tbuok',
    reagent: 't-BuO⁻K⁺ / t-BuOH, Δ',
    category: 'Elimination',
    transformation: 'Alkyl Halide → Hofmann (Less Substituted) Alkene',
    stereochemistry: 'Anti-periplanar E2 (180° H-C-C-X)',
    whyRule: 'Sterically bulky t-butoxide cannot reach internal β-hydrogens and abstracts the accessible terminal β-H.',
    relatedPresetId: 'but-1-ene',
  },
  {
    id: 'fc-pcc',
    reagent: 'PCC / CH₂Cl₂  (Pyridinium Chlorochromate)',
    category: 'Selective Oxidation',
    transformation: '1° Alcohol → Aldehyde (stops!); 2° Alcohol → Ketone',
    stereochemistry: 'Preserves C=C double bonds',
    whyRule: 'Anhydrous CH₂Cl₂ prevents aldehyde hydrate formation, stopping over-oxidation to carboxylic acid.',
    relatedPresetId: 'propanal',
  },
  {
    id: 'fc-dibalh',
    reagent: 'DIBAL-H (-78 °C) then H₃O⁺',
    category: 'Partial Reduction',
    transformation: 'Ester or Nitrile → Aldehyde',
    stereochemistry: 'Chemoselective (leaves isolated alkenes intact)',
    whyRule: 'At -78 °C, the tetrahedral aluminum hemiacetal intermediate stays stable until acidic workup, preventing reduction to alcohol.',
    relatedPresetId: 'propanal',
  },
  {
    id: 'fc-lialh4-nabh4',
    reagent: 'NaBH₄ (mild)  vs  LiAlH₄ (strong)',
    category: 'Hydride Reduction',
    transformation: 'NaBH₄: RCHO, R₂CO, RCOCl only  |  LiAlH₄: ALL carbonyls, acids, esters, amides, nitriles',
    stereochemistry: 'Non-stereoselective nucleophilic H⁻ attack on planar C=O',
    whyRule: 'Al-H is more polarized and reactive than B-H (Al is less electronegative than B).',
    relatedPresetId: 'acetone-keto',
  },
  {
    id: 'fc-clemmensen-wk',
    reagent: 'Zn-Hg / conc. HCl (Clemmensen)  vs  NH₂NH₂ / KOH, Δ (Wolff-Kishner)',
    category: 'Deoxygenation',
    transformation: 'C=O (Aldehyde/Ketone) → -CH₂-',
    stereochemistry: 'Clemmensen: acidic (avoids base-sensitive groups); WK: basic (avoids acid-sensitive -OH/acetals)',
    whyRule: 'Match medium pH to protecting/spectator groups on the substrate!',
    relatedPresetId: 'acetone-keto',
  },
  {
    id: 'fc-hofmann-br2',
    reagent: 'Br₂ / aq. NaOH (Hofmann Bromamide)',
    category: 'Step-Down Synthesis',
    transformation: 'R-CONH₂ → R-NH₂ (1 fewer carbon)',
    stereochemistry: '100% RETENTION of configuration at migrating chiral carbon',
    whyRule: 'Intramolecular concerted 1,2-shift to electron-deficient N forms isocyanate without breaking chiral center face.',
    relatedPresetId: 'lactic-acid-r',
  },
  {
    id: 'fc-nbs',
    reagent: 'NBS / hν or CCl₄ (Wohl-Ziegler)',
    category: 'Allylic / Benzylic Bromination',
    transformation: 'Allylic / Benzylic C-H → C-Br (keeps C=C intact)',
    stereochemistry: 'Proceeds via resonance-stabilized allylic radical (may shift double bond!)',
    whyRule: 'NBS maintains a trace steady-state Br₂ concentration favoring radical substitution over ionic C=C addition.',
    relatedPresetId: 'trans-2-butene',
  },
  {
    id: 'fc-seO2',
    reagent: 'SeO₂ (Riley Oxidation)',
    category: 'Selective α-Oxidation',
    transformation: 'Active α-CH₂ adjacent to C=O → 1,2-Dicarbonyl; Allylic CH₂ → Allylic Alcohol',
    stereochemistry: 'Highly regioselective at less hindered α-CH₂ > α-CH₃',
    whyRule: 'Proceeds via ene reaction and [2,3]-sigmatropic rearrangement of allylic seleninic acid.',
    relatedPresetId: 'acetone-keto',
  },
];
