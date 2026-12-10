import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeLocalStereochemistry,
  attachBuilderPiece,
  computeCyclohexaneChairFlip,
  computeDBE,
  computeNewmanPotentialEnergy,
  computeOpticalRotationMetrics,
  determineRSFrom3D,
  flipAlkeneCisTrans,
  invertChiralityAtAtom,
  measureAngle,
  measureDistance,
  parseChemicalFormula,
} from './engine';
import type { Molecule3D } from '../types/chemistry';
import {
  BENZENE,
  CHLOROBUTANE_R,
  CHLOROBUTANE_S,
  CIS_2_BUTENE,
  D_TARTARIC_ACID,
  ETHYNE,
  LACTIC_ACID_R,
  LACTIC_ACID_S,
  MESO_TARTARIC_ACID,
  TRANS_2_BUTENE,
} from './presets';

test('parseChemicalFormula handles nested parentheses and hydrates accurately', () => {
  const citric = parseChemicalFormula('C6H8O7');
  assert.equal(citric.counts.C, 6);
  assert.equal(citric.counts.H, 8);
  assert.equal(citric.counts.O, 7);
  assert.ok(Math.abs(citric.molarMass - 192.123) < 0.05);
  assert.equal(citric.dbe, 3);

  const calciumHydroxide = parseChemicalFormula('Ca(OH)2');
  assert.equal(calciumHydroxide.counts.Ca, 1);
  assert.equal(calciumHydroxide.counts.O, 2);
  assert.equal(calciumHydroxide.counts.H, 2);
  assert.ok(Math.abs(calciumHydroxide.molarMass - 74.092) < 0.05);

  const blueVitriol = parseChemicalFormula('CuSO4.5H2O');
  assert.equal(blueVitriol.counts.Cu, 1);
  assert.equal(blueVitriol.counts.S, 1);
  assert.equal(blueVitriol.counts.O, 9);
  assert.equal(blueVitriol.counts.H, 10);
  assert.ok(Math.abs(blueVitriol.molarMass - 249.68) < 0.1);

  const ferricSulfate = parseChemicalFormula('Fe2(SO4)3');
  assert.equal(ferricSulfate.counts.Fe, 2);
  assert.equal(ferricSulfate.counts.S, 3);
  assert.equal(ferricSulfate.counts.O, 12);
});

test('computeDBE matches standard organic compounds', () => {
  // Benzene C6H6 -> DBE = 4
  assert.equal(computeDBE({ C: 6, H: 6 }), 4);
  // Lactic acid C3H6O3 -> DBE = 1
  assert.equal(computeDBE({ C: 3, H: 6, O: 3 }), 1);
  // 2-Chlorobutane C4H9Cl -> DBE = 0
  assert.equal(computeDBE({ C: 4, H: 9, Cl: 1 }), 0);
  // Pyridine C5H5N -> DBE = 4
  assert.equal(computeDBE({ C: 5, H: 5, N: 1 }), 4);
});

test('determineRSFrom3D assigns R for clockwise and S for counterclockwise viewing down C->4', () => {
  // Viewer looking from +Z towards origin; p4 is in back (-Z)
  // p1 (12 o'clock) -> p2 (3 o'clock) -> p3 (9 o'clock) = clockwise = R
  const cfgR = determineRSFrom3D(
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
  );
  assert.equal(cfgR, 'R');

  // Swap p2 and p3 -> counterclockwise = S
  const cfgS = determineRSFrom3D(
    { x: 0, y: 1, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
  );
  assert.equal(cfgS, 'S');
});

test('chiral molecule detection and chirality inversion flips R <-> S', () => {
  // CHBrClF tetrahedral carbon at origin
  const chbrclf: Molecule3D = {
    id: 'test-chbrclf',
    iupacName: 'bromo(chloro)fluoromethane',
    commonName: 'CHBrClF',
    formula: 'CHBrClF',
    molecularWeight: 147.37,
    source: 'PRESET',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'Br', x: 0, y: 1.94, z: 0.2, hybridization: 'SP3' }, // priority 1
      { id: 2, element: 'Cl', x: 1.65, y: -0.6, z: 0.2, hybridization: 'SP3' }, // priority 2
      { id: 3, element: 'F', x: -1.25, y: -0.5, z: 0.2, hybridization: 'SP3' }, // priority 3
      { id: 4, element: 'H', x: 0, y: 0, z: -1.09, hybridization: 'NONE' }, // priority 4 (back)
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'WEDGE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'DASH' },
    ],
  };

  const initial = analyzeLocalStereochemistry(chbrclf.atoms, chbrclf.bonds);
  assert.equal(initial.summary.chiralCenters.length, 1);
  assert.equal(initial.summary.chiralCenters[0].configuration, 'R');
  assert.equal(initial.summary.opticalActivity, 'Optically Active');

  const inverted = invertChiralityAtAtom(chbrclf, 0);
  const afterInvert = analyzeLocalStereochemistry(inverted.atoms, inverted.bonds);
  assert.equal(afterInvert.summary.chiralCenters.length, 1);
  assert.equal(afterInvert.summary.chiralCenters[0].configuration, 'S');
});

test('attachBuilderPiece replaces hydrogen on saturated methane to form methanol (CH4O)', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  const methanol = attachBuilderPiece(methane, 0, 'OH', 1, 'NONE');
  assert.equal(methanol.formula, 'CH4O');
  assert.equal(methanol.atoms.length, 6);
});

test('curated 3D preset geometries verify accurately for R/S, E/Z, Meso, and Hybridization', () => {
  const lacR = analyzeLocalStereochemistry(LACTIC_ACID_R.atoms, LACTIC_ACID_R.bonds).summary;
  assert.equal(lacR.formula, 'C3H6O3');
  assert.equal(lacR.chiralCenters[0]?.configuration, 'R');

  const lacS = analyzeLocalStereochemistry(LACTIC_ACID_S.atoms, LACTIC_ACID_S.bonds).summary;
  assert.equal(lacS.chiralCenters[0]?.configuration, 'S');

  const transB = analyzeLocalStereochemistry(TRANS_2_BUTENE.atoms, TRANS_2_BUTENE.bonds).summary;
  assert.equal(transB.geometricConfig, 'E');

  const cisB = analyzeLocalStereochemistry(CIS_2_BUTENE.atoms, CIS_2_BUTENE.bonds).summary;
  assert.equal(cisB.geometricConfig, 'Z');

  const meso = analyzeLocalStereochemistry(MESO_TARTARIC_ACID.atoms, MESO_TARTARIC_ACID.bonds).summary;
  assert.equal(meso.chiralCenters.length, 2);
  assert.equal(meso.opticalActivity, 'Optically Inactive (Meso)');

  const dTart = analyzeLocalStereochemistry(D_TARTARIC_ACID.atoms, D_TARTARIC_ACID.bonds).summary;
  assert.equal(dTart.opticalActivity, 'Optically Active');

  const clR = analyzeLocalStereochemistry(CHLOROBUTANE_R.atoms, CHLOROBUTANE_R.bonds).summary;
  assert.equal(clR.chiralCenters[0]?.configuration, 'R');

  const clS = analyzeLocalStereochemistry(CHLOROBUTANE_S.atoms, CHLOROBUTANE_S.bonds).summary;
  assert.equal(clS.chiralCenters[0]?.configuration, 'S');

  const benz = analyzeLocalStereochemistry(BENZENE.atoms, BENZENE.bonds).summary;
  assert.equal(benz.hybridizationCounts.SP2, 6);
  assert.equal(benz.dbe, 4);

  const eth = analyzeLocalStereochemistry(ETHYNE.atoms, ETHYNE.bonds).summary;
  assert.equal(eth.hybridizationCounts.SP, 2);
  assert.equal(eth.dbe, 2);
});

test('geometry ruler and optical rotation calculators produce exact values', () => {
  assert.equal(measureDistance({ x: 0, y: 0, z: 0 }, { x: 1.54, y: 0, z: 0 }), 1.54);
  assert.equal(
    measureAngle({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }),
    90,
  );

  const opt = computeOpticalRotationMetrics({
    observedRotationDeg: 6.0,
    pathLengthDm: 1,
    concentrationGPerMl: 0.2,
    pureSpecificRotationDeg: 50,
  });
  assert.equal(opt.specificRotation, 30);
  assert.equal(opt.enantiomericExcessPct, 60);
  assert.equal(opt.majorEnantiomerPct, 80);
  assert.equal(opt.minorEnantiomerPct, 20);
});

test('flipAlkeneCisTrans accurately toggles trans-2-butene (E) <-> cis-2-butene (Z)', () => {
  const flipped = flipAlkeneCisTrans(TRANS_2_BUTENE);
  const summary = analyzeLocalStereochemistry(flipped.atoms, flipped.bonds).summary;
  assert.equal(summary.geometricConfig, 'Z');

  const flippedBack = flipAlkeneCisTrans(flipped);
  const summaryBack = analyzeLocalStereochemistry(flippedBack.atoms, flippedBack.bonds).summary;
  assert.equal(summaryBack.geometricConfig, 'E');
});

test('expanded ring and branched chain puzzle pieces preserve exact formulas and valences', () => {
  const methane: Molecule3D = {
    id: 'ch4',
    iupacName: 'Methane',
    commonName: 'Methane',
    formula: 'CH4',
    molecularWeight: 16.04,
    source: 'BUILDER',
    atoms: [
      { id: 0, element: 'C', x: 0, y: 0, z: 0, hybridization: 'SP3' },
      { id: 1, element: 'H', x: 0.63, y: 0.63, z: 0.63, hybridization: 'NONE' },
      { id: 2, element: 'H', x: -0.63, y: -0.63, z: 0.63, hybridization: 'NONE' },
      { id: 3, element: 'H', x: -0.63, y: 0.63, z: -0.63, hybridization: 'NONE' },
      { id: 4, element: 'H', x: 0.63, y: -0.63, z: -0.63, hybridization: 'NONE' },
    ],
    bonds: [
      { fromId: 0, toId: 1, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 2, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 3, order: 1, stereo: 'NONE' },
      { fromId: 0, toId: 4, order: 1, stereo: 'NONE' },
    ],
  };

  const toluene = attachBuilderPiece(methane, 0, 'PHENYL', 1, 'NONE');
  assert.equal(toluene.formula, 'C7H8');

  const picoline = attachBuilderPiece(methane, 0, 'PYRIDYL', 1, 'NONE');
  assert.equal(picoline.formula, 'C6H7N');

  const neopentane = attachBuilderPiece(methane, 0, 'TBUTYL', 1, 'NONE');
  assert.equal(neopentane.formula, 'C5H12');
});

test('computeNewmanPotentialEnergy matches ethane and n-butane torsional barriers', () => {
  const ethaneStaggered = computeNewmanPotentialEnergy(60, 'ethane');
  const ethaneEclipsed = computeNewmanPotentialEnergy(0, 'ethane');
  assert.ok(ethaneStaggered.energyKjMol < 0.1);
  assert.ok(Math.abs(ethaneEclipsed.energyKjMol - 12.0) < 0.2);

  const butaneAnti = computeNewmanPotentialEnergy(180, 'butane');
  const butaneFull = computeNewmanPotentialEnergy(0, 'butane');
  assert.ok(butaneAnti.energyKjMol < 1.5);
  assert.ok(butaneFull.energyKjMol > 17);
});

test('computeCyclohexaneChairFlip reproduces canonical chair-flip energies and A-value equilibria', () => {
  // Unsubstituted cyclohexane (-H)
  const chair1H = computeCyclohexaneChairFlip(0, 'H');
  const halfChairH = computeCyclohexaneChairFlip(16, 'H');
  const twistBoatH = computeCyclohexaneChairFlip(33, 'H');
  const boatH = computeCyclohexaneChairFlip(50, 'H');
  const chair2H = computeCyclohexaneChairFlip(100, 'H');

  assert.equal(chair1H.energyKjMol, 0);
  assert.equal(chair1H.substituentPosition, 'Axial');
  assert.equal(halfChairH.energyKjMol, 45);
  assert.equal(twistBoatH.energyKjMol, 23);
  assert.equal(boatH.energyKjMol, 29);
  assert.equal(chair2H.energyKjMol, 0);
  assert.equal(chair2H.substituentPosition, 'Equatorial');
  assert.equal(chair2H.equatorialPercentAt298K, 50);

  // Methylcyclohexane (-CH3, A = 7.3 kJ/mol, ~95% equatorial at 298 K)
  const chair1Me = computeCyclohexaneChairFlip(0, 'CH3');
  const chair2Me = computeCyclohexaneChairFlip(100, 'CH3');
  assert.equal(chair1Me.energyKjMol, 7.3);
  assert.equal(chair2Me.energyKjMol, 0);
  assert.ok(chair2Me.equatorialPercentAt298K > 94 && chair2Me.equatorialPercentAt298K < 96);

  // tert-Butylcyclohexane (-tBu, A = 22.8 kJ/mol, >99.9% conformationally locked equatorial)
  const chair1Tbu = computeCyclohexaneChairFlip(0, 'tBu');
  const chair2Tbu = computeCyclohexaneChairFlip(100, 'tBu');
  assert.equal(chair1Tbu.energyKjMol, 22.8);
  assert.equal(chair2Tbu.energyKjMol, 0);
  assert.ok(chair2Tbu.equatorialPercentAt298K > 99.9);
});


