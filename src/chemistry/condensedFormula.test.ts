import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCondensedFormula,
  computeBondLineMetadata,
  CONDENSED_FORMULA_CHART,
  toSubscript,
} from './condensedFormula';
import {
  ACETONE_KETO,
  ALL_PRESET_MAP,
  BENZENE,
  CHLOROBUTANE_R,
  CIS_2_BUTENE,
  CYCLOHEXANE_CHAIR,
  DIMETHYLALLENE,
  ETHYNE,
  LACTIC_ACID_R,
  MESO_TARTARIC_ACID,
  METHANE_CORE,
  PROPANAL,
  TRANS_2_BUTENE,
} from './presets';

describe('condensedFormula engine', () => {
  it('converts numbers to unicode subscripts', () => {
    assert.equal(toSubscript(2), '₂');
    assert.equal(toSubscript(12), '₁₂');
  });

  it('computes accurate condensed structural formulas for classic JEE molecules', () => {
    assert.equal(
      analyzeCondensedFormula(METHANE_CORE.atoms, METHANE_CORE.bonds).condensedFormula,
      'CH₄',
    );
    assert.equal(
      analyzeCondensedFormula(LACTIC_ACID_R.atoms, LACTIC_ACID_R.bonds).condensedFormula,
      'CH₃–CH(OH)–COOH',
    );
    assert.equal(
      analyzeCondensedFormula(TRANS_2_BUTENE.atoms, TRANS_2_BUTENE.bonds).condensedFormula,
      'CH₃–CH=CH–CH₃',
    );
    assert.equal(
      analyzeCondensedFormula(CIS_2_BUTENE.atoms, CIS_2_BUTENE.bonds).condensedFormula,
      'CH₃–CH=CH–CH₃',
    );
    assert.equal(
      analyzeCondensedFormula(ETHYNE.atoms, ETHYNE.bonds).condensedFormula,
      'HC≡CH',
    );
    assert.equal(
      analyzeCondensedFormula(DIMETHYLALLENE.atoms, DIMETHYLALLENE.bonds).condensedFormula,
      'CH₃–CH=C=CH–CH₃',
    );
    assert.equal(
      analyzeCondensedFormula(ACETONE_KETO.atoms, ACETONE_KETO.bonds).condensedFormula,
      'CH₃–CO–CH₃',
    );
    assert.equal(
      analyzeCondensedFormula(PROPANAL.atoms, PROPANAL.bonds).condensedFormula,
      'CH₃–CH₂–CHO',
    );
    assert.equal(
      analyzeCondensedFormula(CHLOROBUTANE_R.atoms, CHLOROBUTANE_R.bonds).condensedFormula,
      'CH₃–CH(Cl)–CH₂–CH₃',
    );
    assert.equal(
      analyzeCondensedFormula(MESO_TARTARIC_ACID.atoms, MESO_TARTARIC_ACID.bonds).condensedFormula,
      'HOOC–CH(OH)–CH(OH)–COOH',
    );
    assert.match(
      analyzeCondensedFormula(BENZENE.atoms, BENZENE.bonds).condensedFormula,
      /C₆H₆/,
    );
    assert.equal(
      analyzeCondensedFormula(CYCLOHEXANE_CHAIR.atoms, CYCLOHEXANE_CHAIR.bonds).condensedFormula,
      'cyclo-(CH₂)₆',
    );
  });

  it('computes accurate sigma/pi bond counts and functional groups', () => {
    const ethyne = analyzeCondensedFormula(ETHYNE.atoms, ETHYNE.bonds);
    assert.equal(ethyne.sigmaBonds, 3);
    assert.equal(ethyne.piBonds, 2);
    assert.ok(ethyne.functionalGroups.some((g) => g.includes('Alkyne')));

    const lactic = analyzeCondensedFormula(LACTIC_ACID_R.atoms, LACTIC_ACID_R.bonds);
    assert.ok(lactic.functionalGroups.some((g) => g.includes('Carboxylic Acid')));
    assert.ok(lactic.functionalGroups.some((g) => g.includes('Hydroxyl')));
    assert.equal(lactic.piBonds, 1);
  });

  it('computes IUPAC 3D bond-line visibility metadata properly', () => {
    const meta = computeBondLineMetadata(LACTIC_ACID_R.atoms, LACTIC_ACID_R.bonds);
    // All 3 carbons in lactic acid are implicit skeletal vertices
    assert.equal(meta.implicitCarbonIds.size, 3);
    // All 6 hydrogens (4 C-H + 2 O-H) are hidden (O-H folded into OH labels)
    assert.equal(meta.hiddenHydrogenIds.size, 6);
    // Oxygen labels: two OH and one =O
    const labels = Array.from(meta.heteroatomLabels.values()).sort();
    assert.deepEqual(labels, ['O', 'OH', 'OH']);
    // Only heavy-heavy bonds are visible (5 bonds: C0-O1, C0-C2, C0-C3, C2=O6, C2-O7)
    assert.equal(meta.visibleBondKeys.size, 5);
  });

  it('ensures every Condensed Formula Chart entry links to a valid 3D preset', () => {
    assert.ok(CONDENSED_FORMULA_CHART.length >= 16);
    for (const entry of CONDENSED_FORMULA_CHART) {
      assert.ok(
        ALL_PRESET_MAP[entry.presetId],
        `Missing preset ${entry.presetId} for chart entry ${entry.id}`,
      );
    }
  });
});
