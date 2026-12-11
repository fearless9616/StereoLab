import type { Atom3D } from '../types/chemistry';

export type ArOrbitalMode = 'all' | 'hybrid' | 'pi' | 'off';

export interface ArPlacementState {
  placed: boolean;
  offsetX: number;
  offsetZ: number;
  scale: number;
  elevation: number;
  deskTiltDeg: number;
  rotationYDeg: number;
  orbitalMode: ArOrbitalMode;
}

export interface ArCameraRig {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface HybridOrbitalSummary {
  sp3Count: number;
  sp2Count: number;
  spCount: number;
  totalHybridCenters: number;
  headline: string;
}

export const DEFAULT_AR_PLACEMENT: ArPlacementState = {
  placed: false,
  offsetX: 0,
  offsetZ: 0,
  scale: 1.0,
  elevation: 1.35,
  deskTiltDeg: 32,
  rotationYDeg: 0,
  orbitalMode: 'all',
};

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampArPlacement(state: ArPlacementState): ArPlacementState {
  const normalizedYaw = ((state.rotationYDeg % 360) + 360) % 360;
  return {
    placed: Boolean(state.placed),
    offsetX: Number(clampNumber(state.offsetX, -2.4, 2.4).toFixed(3)),
    offsetZ: Number(clampNumber(state.offsetZ, -2.4, 2.4).toFixed(3)),
    scale: Number(clampNumber(state.scale, 0.45, 2.1).toFixed(2)),
    elevation: Number(clampNumber(state.elevation, 0.55, 2.6).toFixed(2)),
    deskTiltDeg: Math.round(clampNumber(state.deskTiltDeg, 12, 68)),
    rotationYDeg: Math.round(normalizedYaw),
    orbitalMode: state.orbitalMode,
  };
}

/**
 * Computes a calibrated perspective camera looking down onto the horizontal desk plane (y = 0)
 * at the given viewing pitch angle so the holographic anchor reticle and molecule match the
 * perspective of a phone/laptop camera aimed at a physical desk.
 */
export function computeArCameraRig(
  deskTiltDeg: number,
  baseDistance = 8.4,
  focusHeight = 1.15,
): ArCameraRig {
  const clampedTilt = clampNumber(deskTiltDeg, 12, 68);
  const clampedDist = clampNumber(baseDistance, 4.5, 16);
  const rad = (clampedTilt * Math.PI) / 180;
  const y = focusHeight + Math.sin(rad) * clampedDist;
  const z = Math.cos(rad) * clampedDist;
  return {
    x: 0,
    y: Number(y.toFixed(3)),
    z: Number(z.toFixed(3)),
    targetX: 0,
    targetY: Number(focusHeight.toFixed(3)),
    targetZ: 0,
  };
}

/**
 * Maps a normalized screen tap (ndcX in [-1, 1], ndcY in [-1, 1]) onto bounded desk plane
 * coordinates (offsetX, offsetZ) so tapping on the live camera feed repositions the 3D anchor.
 */
export function projectScreenTapToDeskPlane(
  ndcX: number,
  ndcY: number,
  deskTiltDeg: number,
): { offsetX: number; offsetZ: number } {
  const nx = clampNumber(ndcX, -0.92, 0.92);
  const ny = clampNumber(ndcY, -0.85, 0.85);
  const tiltRad = (clampNumber(deskTiltDeg, 12, 68) * Math.PI) / 180;
  const depthFactor = 1 / Math.max(0.45, Math.sin(tiltRad));
  const offsetX = clampNumber(nx * 2.1, -2.2, 2.2);
  // Tapping higher on screen (ny > 0) moves anchor farther away along -Z on the desk
  const offsetZ = clampNumber(-ny * 1.45 * Math.min(1.6, depthFactor), -2.2, 2.2);
  return {
    offsetX: Number(offsetX.toFixed(2)),
    offsetZ: Number(offsetZ.toFixed(2)),
  };
}

/**
 * Converts mobile DeviceOrientationEvent.beta (front-to-back tilt in degrees, where 90 = upright,
 * 0 = flat facing ceiling, ~45-65 = phone angled down toward desk) into a smooth desk pitch angle.
 */
export function mapDeviceOrientationToDeskTilt(betaDeg: number): number {
  if (!Number.isFinite(betaDeg)) return DEFAULT_AR_PLACEMENT.deskTiltDeg;
  // Phone upright (90°) -> shallow desk view (~18°); phone angled down toward desk (30°) -> steep (~62°)
  const rawPitch = 90 - clampNumber(betaDeg, 15, 85);
  return Math.round(clampNumber(rawPitch, 14, 66));
}

/**
 * Computes a concise summary of hybrid atomic orbitals (sp3, sp2, sp) present in the active molecule
 * for the live AR Orbital HUD readout.
 */
export function computeHybridOrbitalSummary(atoms: Atom3D[]): HybridOrbitalSummary {
  let sp3Count = 0;
  let sp2Count = 0;
  let spCount = 0;

  for (const atom of atoms) {
    if (atom.element === 'H') continue;
    if (atom.hybridization === 'SP3') sp3Count += 1;
    else if (atom.hybridization === 'SP2') sp2Count += 1;
    else if (atom.hybridization === 'SP') spCount += 1;
  }

  const parts: string[] = [];
  if (sp3Count > 0) parts.push(`${sp3Count} sp³`);
  if (sp2Count > 0) parts.push(`${sp2Count} sp²`);
  if (spCount > 0) parts.push(`${spCount} sp`);

  return {
    sp3Count,
    sp2Count,
    spCount,
    totalHybridCenters: sp3Count + sp2Count + spCount,
    headline: parts.length > 0 ? parts.join(' · ') : 'Atomic s/p',
  };
}
