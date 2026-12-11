import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MO_SYSTEMS,
  computeElectronPartition,
  computeMoBondOrder,
  computeOverlapState,
  getEffectivePhasePattern,
  getHomoAndLumo,
} from './moTheory';

test('Ethene (Alkene) MO manifold yields Bond Order 2.0 with pi HOMO and pi* LUMO', () => {
  const ethene = MO_SYSTEMS.ethene;
  const bo = computeMoBondOrder(ethene.levels);
  assert.equal(bo, 2);

  const part = computeElectronPartition(ethene.levels);
  assert.equal(part.bondingElectrons, 4);
  assert.equal(part.antibondingElectrons, 0);

  const { homo, lumo } = getHomoAndLumo(ethene);
  assert.equal(homo?.id, 'pi');
  assert.equal(lumo?.id, 'pi_star');
  assert.equal(homo?.interatomicNodes, 0);
  assert.equal(lumo?.interatomicNodes, 1);
});

test('Ethyne (Alkyne) MO manifold yields Bond Order 3.0 with degenerate orthogonal pi_y and pi_z HOMOs', () => {
  const ethyne = MO_SYSTEMS.ethyne;
  const bo = computeMoBondOrder(ethyne.levels);
  assert.equal(bo, 3);

  const piY = ethyne.levels.find((l) => l.id === 'pi_y');
  const piZ = ethyne.levels.find((l) => l.id === 'pi_z');
  assert.ok(piY && piZ);
  assert.equal(piY.energyValue, piZ.energyValue);
  assert.equal(piY.diagramY, piZ.diagramY);
  assert.notEqual(piY.axis, piZ.axis);
  assert.equal(piY.isHomo, true);
  assert.equal(piZ.isHomo, true);

  const piYStar = ethyne.levels.find((l) => l.id === 'pi_y_star');
  const piZStar = ethyne.levels.find((l) => l.id === 'pi_z_star');
  assert.ok(piYStar && piZStar);
  assert.equal(piYStar.energyValue, piZStar.energyValue);
  assert.equal(piYStar.isLumo, true);
  assert.equal(piZStar.isLumo, true);
});

test('1,3-Butadiene 4pi Huckel MO levels increase interatomic nodes strictly from 0 to 3', () => {
  const butadiene = MO_SYSTEMS.butadiene;
  const nodeCounts = butadiene.levels.map((l) => l.interatomicNodes);
  assert.deepEqual(nodeCounts, [0, 1, 2, 3]);

  const { homo, lumo } = getHomoAndLumo(butadiene);
  assert.equal(homo?.id, 'psi2');
  assert.equal(lumo?.id, 'psi3');
  assert.ok(butadiene.homoLumoGapEv < MO_SYSTEMS.ethene.homoLumoGapEv);
});

test('computeOverlapState handles constructive bonding vs destructive antibonding cleanly', () => {
  const separated = computeOverlapState(0, false, false);
  assert.equal(separated.separationFactor, 1.85);
  assert.equal(separated.constructiveBridgeOpacity, 0);
  assert.equal(separated.antibondingRepulsionRad, 0);

  const bonded = computeOverlapState(1, false, false);
  assert.equal(bonded.separationFactor, 1);
  assert.equal(bonded.constructiveBridgeOpacity, 1);
  assert.equal(bonded.interatomicNodeOpacity, 0);

  const antibonded = computeOverlapState(1, true, true);
  assert.equal(antibonded.separationFactor, 1);
  assert.equal(antibonded.constructiveBridgeOpacity, 0);
  assert.equal(antibonded.interatomicNodeOpacity, 1);
  assert.ok(antibonded.antibondingRepulsionRad > 0.15);
});

test('getEffectivePhasePattern cleanly inverts wavefunction signs without mutating source', () => {
  const piStar = MO_SYSTEMS.ethene.levels.find((l) => l.id === 'pi_star')!;
  assert.deepEqual(getEffectivePhasePattern(piStar, false), [1, -1]);
  assert.deepEqual(getEffectivePhasePattern(piStar, true), [-1, 1]);
  assert.deepEqual(piStar.phasePattern, [1, -1]);
});
