import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleBalloonOrbitalProfile } from './orbitalProfile';

test('sampleBalloonOrbitalProfile', async (t) => {
  await t.test('starts at nucleus (y=0) and ends at exact length', () => {
    const pts = sampleBalloonOrbitalProfile(1.32, 0.42, 28);
    assert.equal(pts.length, 29);
    assert.equal(pts[0].y, 0);
    assert.ok(Math.abs(pts[pts.length - 1].y - 1.32) < 1e-6);
    assert.ok(pts[0].radius <= 0.002);
    assert.ok(pts[pts.length - 1].radius <= 0.002);
  });

  await t.test('places peak belly radius in the upper balloon half (55%-80% of length)', () => {
    const length = 1.4;
    const maxRadius = 0.44;
    const pts = sampleBalloonOrbitalProfile(length, maxRadius, 32);

    let peak = pts[0];
    for (const p of pts) {
      if (p.radius > peak.radius) peak = p;
    }

    assert.ok(
      Math.abs(peak.radius - maxRadius) <= 0.015,
      `expected peak radius near ${maxRadius}, got ${peak.radius}`,
    );
    const ratioY = peak.y / length;
    assert.ok(
      ratioY >= 0.55 && ratioY <= 0.8,
      `expected plump balloon belly between 55% and 80% height, got ${(ratioY * 100).toFixed(1)}%`,
    );
  });

  await t.test('maintains a rounded dome near the outer tip instead of a pointy flame tip', () => {
    const length = 1.3;
    const maxRadius = 0.42;
    const pts = sampleBalloonOrbitalProfile(length, maxRadius, 32);

    // Find point closest to 96%-98% of length
    const nearTip = pts.find((p) => p.y / length >= 0.96 && p.y / length <= 0.985);
    assert.ok(nearTip, 'should sample points densely near the rounded outer dome');
    assert.ok(
      nearTip.radius / maxRadius >= 0.28,
      `expected rounded dome radius >= 28% of max near tip, got ${((nearTip.radius / maxRadius) * 100).toFixed(1)}%`,
    );

    // And verify sleek pinch near the nucleus (y <= 6% of length)
    const nearNeck = pts.find((p) => p.y / length >= 0.02 && p.y / length <= 0.06);
    assert.ok(nearNeck);
    assert.ok(
      nearNeck.radius / maxRadius <= 0.16,
      `expected sleek nucleus taper near base, got ${((nearNeck.radius / maxRadius) * 100).toFixed(1)}%`,
    );
  });
});
