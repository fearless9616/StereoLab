import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampArPlacement,
  computeArCameraRig,
  computeHybridOrbitalSummary,
  DEFAULT_AR_PLACEMENT,
  mapDeviceOrientationToDeskTilt,
  projectScreenTapToDeskPlane,
} from './arProjection';
import { ETHYNE, LACTIC_ACID_R, TRANS_2_BUTENE } from './presets';
import { analyzeLocalStereochemistry } from './engine';

test('arProjection engine', async (t) => {
  await t.test('clamps AR placement state to safe finite bounds', () => {
    const clamped = clampArPlacement({
      placed: true,
      offsetX: 9.5,
      offsetZ: -8.2,
      scale: 4.5,
      elevation: 0.1,
      deskTiltDeg: 95,
      rotationYDeg: -45,
      orbitalMode: 'hybrid',
    });

    assert.equal(clamped.placed, true);
    assert.equal(clamped.offsetX, 2.4);
    assert.equal(clamped.offsetZ, -2.4);
    assert.equal(clamped.scale, 2.1);
    assert.equal(clamped.elevation, 0.55);
    assert.equal(clamped.deskTiltDeg, 68);
    assert.equal(clamped.rotationYDeg, 315);
    assert.equal(clamped.orbitalMode, 'hybrid');
  });

  await t.test('computes higher camera Y and smaller Z for steeper desk tilt angles', () => {
    const shallow = computeArCameraRig(18, 8.4);
    const steep = computeArCameraRig(60, 8.4);

    assert.ok(steep.y > shallow.y, 'steep tilt should position camera higher above desk');
    assert.ok(steep.z < shallow.z, 'steep tilt should bring camera closer horizontally');
    assert.equal(shallow.targetX, 0);
    assert.equal(steep.targetZ, 0);
  });

  await t.test('projects normalized screen taps symmetrically onto bounded desk plane', () => {
    const center = projectScreenTapToDeskPlane(0, 0, 32);
    assert.equal(center.offsetX, 0);
    assert.equal(center.offsetZ, 0);

    const rightUp = projectScreenTapToDeskPlane(0.5, 0.5, 35);
    const leftDown = projectScreenTapToDeskPlane(-0.5, -0.5, 35);
    assert.ok(rightUp.offsetX > 0);
    assert.ok(rightUp.offsetZ < 0, 'upper tap should project further back along -Z');
    assert.equal(leftDown.offsetX, -rightUp.offsetX);
    assert.equal(leftDown.offsetZ, -rightUp.offsetZ);
  });

  await t.test('maps smartphone beta orientation angle to calibrated desk viewing tilt', () => {
    const upright = mapDeviceOrientationToDeskTilt(75);
    const angledDown = mapDeviceOrientationToDeskTilt(35);
    assert.ok(angledDown > upright);
    assert.ok(upright >= 14 && angledDown <= 66);
    assert.equal(
      mapDeviceOrientationToDeskTilt(Number.NaN),
      DEFAULT_AR_PLACEMENT.deskTiltDeg,
    );
  });

  await t.test('summarizes hybrid atomic orbital counts accurately for JEE presets', () => {
    const lactic = analyzeLocalStereochemistry(LACTIC_ACID_R.atoms, LACTIC_ACID_R.bonds);
    const lacticSummary = computeHybridOrbitalSummary(lactic.annotatedAtoms);
    assert.ok(lacticSummary.sp3Count >= 2, 'Lactic acid has sp3 carbons + hydroxyls');
    assert.ok(lacticSummary.sp2Count >= 1, 'Lactic acid has sp2 carbonyl carbon');
    assert.match(lacticSummary.headline, /sp³/);
    assert.match(lacticSummary.headline, /sp²/);

    const butene = analyzeLocalStereochemistry(TRANS_2_BUTENE.atoms, TRANS_2_BUTENE.bonds);
    const buteneSummary = computeHybridOrbitalSummary(butene.annotatedAtoms);
    assert.equal(buteneSummary.sp2Count, 2);
    assert.equal(buteneSummary.sp3Count, 2);

    const ethyne = analyzeLocalStereochemistry(ETHYNE.atoms, ETHYNE.bonds);
    const ethyneSummary = computeHybridOrbitalSummary(ethyne.annotatedAtoms);
    assert.equal(ethyneSummary.spCount, 2);
    assert.match(ethyneSummary.headline, /2 sp/);
  });
});
