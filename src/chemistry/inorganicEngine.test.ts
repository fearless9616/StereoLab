import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCftSplitting,
  computeEan,
  computeSlaterZeff,
  predictVseprGeometry,
} from './inorganicEngine';

test('VSEPR predictor resolves classic JEE geometries accurately', () => {
  const xef4 = predictVseprGeometry({
    centralSymbol: 'Xe',
    valenceElectrons: 8,
    monovalentLigands: 4,
    divalentLigands: 0,
    charge: 0,
  });
  assert.equal(xef4.valid, true);
  assert.equal(xef4.stericNumber, 6);
  assert.equal(xef4.lonePairs, 2);
  assert.equal(xef4.hybridization, 'sp³d²');
  assert.equal(xef4.molecularShape, 'Square Planar');

  const sf4 = predictVseprGeometry({
    centralSymbol: 'S',
    valenceElectrons: 6,
    monovalentLigands: 4,
    divalentLigands: 0,
    charge: 0,
  });
  assert.equal(sf4.stericNumber, 5);
  assert.equal(sf4.lonePairs, 1);
  assert.equal(sf4.hybridization, 'sp³d');
  assert.match(sf4.molecularShape, /Seesaw/);

  const clf3 = predictVseprGeometry({
    centralSymbol: 'Cl',
    valenceElectrons: 7,
    monovalentLigands: 3,
    divalentLigands: 0,
    charge: 0,
  });
  assert.equal(clf3.stericNumber, 5);
  assert.equal(clf3.lonePairs, 2);
  assert.match(clf3.molecularShape, /T-Shaped/);

  const xeof4 = predictVseprGeometry({
    centralSymbol: 'Xe',
    valenceElectrons: 8,
    monovalentLigands: 4,
    divalentLigands: 1,
    charge: 0,
  });
  assert.equal(xeof4.stericNumber, 6);
  assert.equal(xeof4.bondPairs, 5);
  assert.equal(xeof4.lonePairs, 1);
  assert.equal(xeof4.molecularShape, 'Square Pyramidal');

  const i3 = predictVseprGeometry({
    centralSymbol: 'I',
    valenceElectrons: 7,
    monovalentLigands: 2,
    divalentLigands: 0,
    charge: -1,
  });
  assert.equal(i3.stericNumber, 5);
  assert.equal(i3.lonePairs, 3);
  assert.equal(i3.molecularShape, 'Linear');
});

test('CFT engine computes High/Low Spin, CFSE, magnetism, and JEE Co3+ H2O exception', () => {
  const feCn6 = computeCftSplitting({
    metalIonId: 'Fe2+',
    ligandId: 'CN-',
    geometry: 'octahedral',
  });
  assert.equal(feCn6.spinState, 'Low Spin');
  assert.equal(feCn6.electronNotation, 't₂g^6 e_g^0');
  assert.equal(feCn6.unpairedElectrons, 0);
  assert.equal(feCn6.magneticMomentBm, 0);
  assert.equal(feCn6.cfseFormatted, '-2.4 Δ₀ + 2P');
  assert.equal(feCn6.hybridization, 'd²sp³');

  const feH2o6 = computeCftSplitting({
    metalIonId: 'Fe2+',
    ligandId: 'H2O',
    geometry: 'octahedral',
  });
  assert.equal(feH2o6.spinState, 'High Spin');
  assert.equal(feH2o6.unpairedElectrons, 4);
  assert.equal(feH2o6.magneticMomentBm, 4.9);
  assert.equal(feH2o6.cfseFormatted, '-0.4 Δ₀');
  assert.equal(feH2o6.hybridization, 'sp³d²');

  // Famous JEE Exception: Co3+ with H2O is LOW SPIN diamagnetic!
  const coH2o6 = computeCftSplitting({
    metalIonId: 'Co3+',
    ligandId: 'H2O',
    geometry: 'octahedral',
  });
  assert.equal(coH2o6.spinState, 'Low Spin');
  assert.equal(coH2o6.unpairedElectrons, 0);
  assert.equal(coH2o6.hybridization, 'd²sp³');
  assert.ok(coH2o6.exceptionNote && coH2o6.exceptionNote.includes('Co³⁺'));

  // Cu2+ strong Jahn-Teller distortion
  const cuOh = computeCftSplitting({
    metalIonId: 'Cu2+',
    ligandId: 'H2O',
    geometry: 'octahedral',
  });
  assert.equal(cuOh.jahnTeller, 'Strong');
  assert.equal(cuOh.unpairedElectrons, 1);

  // [Ni(CN)4]2- Square Planar diamagnetic dsp2
  const niSqPl = computeCftSplitting({
    metalIonId: 'Ni2+',
    ligandId: 'CN-',
    geometry: 'square_planar',
  });
  assert.equal(niSqPl.unpairedElectrons, 0);
  assert.equal(niSqPl.hybridization, 'dsp²');
  assert.equal(niSqPl.magneticBehavior, 'Diamagnetic');
});

test('Slater Z_eff calculator matches textbook values for C, N, O, and Zn', () => {
  assert.equal(computeSlaterZeff(6).zEff, 3.25);
  assert.equal(computeSlaterZeff(7).zEff, 3.9);
  assert.equal(computeSlaterZeff(8).zEff, 4.55);
  assert.equal(computeSlaterZeff(30).zEff, 4.35);
  assert.equal(computeSlaterZeff(24).slaterGroups.includes('(3d^5)'), true);
});

test('EAN calculator validates Sidgwick noble gas rule', () => {
  const ferrocyanide = computeEan({
    atomicNumber: 26,
    oxidationState: 2,
    coordinationNumber: 6,
  });
  assert.equal(ferrocyanide.ean, 36);
  assert.equal(ferrocyanide.obeysSidgwick, true);

  const ferricyanide = computeEan({
    atomicNumber: 26,
    oxidationState: 3,
    coordinationNumber: 6,
  });
  assert.equal(ferricyanide.ean, 35);
  assert.equal(ferricyanide.obeysSidgwick, false);

  const mnCarbonyl = computeEan({
    atomicNumber: 25,
    oxidationState: 0,
    coordinationNumber: 5,
    metalMetalBonds: 1,
  });
  assert.equal(mnCarbonyl.ean, 36);
  assert.equal(mnCarbonyl.obeysSidgwick, true);
});
