export interface OrbitalProfilePoint {
  radius: number;
  y: number;
}

/**
 * Generates a C-infinity smooth, plump elongated-balloon revolution profile from y = 0 (nucleus pinch)
 * to y = length (rounded hemispherical balloon dome). Eliminates pointed flame-like tips.
 */
export function sampleBalloonOrbitalProfile(
  length: number,
  maxRadius: number,
  steps = 28,
): OrbitalProfilePoint[] {
  const safeSteps = Math.max(12, Math.floor(steps));
  const safeLength = Math.max(0.1, length);
  const safeRadius = Math.max(0.05, maxRadius);
  // Analytical peak of sin(theta) * (sin(theta/2))^0.74 is ~0.803 at theta ≈ 2.01 rad
  const PEAK_NORM = 0.803;
  const points: OrbitalProfilePoint[] = [];

  for (let i = 0; i <= safeSteps; i++) {
    const theta = (i / safeSteps) * Math.PI;
    // Cosine-clustered height gives dense vertical smoothness around the rounded dome crown
    const u = 0.5 - 0.5 * Math.cos(theta);
    const y = u * safeLength;

    const rawR = Math.sin(theta) * Math.pow(Math.sin(theta * 0.5), 0.74);
    const normalizedR = (rawR / PEAK_NORM) * safeRadius;
    // Keep pole radii tiny but strictly positive to guarantee clean outward LatheGeometry normals
    const radius = i === 0 || i === safeSteps ? 0.001 : Math.max(0.001, normalizedR);

    points.push({ radius, y });
  }

  return points;
}
