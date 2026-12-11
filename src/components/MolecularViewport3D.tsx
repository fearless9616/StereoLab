import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Atom3D, Molecule3D, ViewPlanePreset } from '../types/chemistry';
import { getAtomRadius, getCpkColor } from '../chemistry/elements';
import { bondKey, computeBondLineMetadata } from '../chemistry/condensedFormula';
import {
  computeArCameraRig,
  projectScreenTapToDeskPlane,
  type ArOrbitalMode,
} from '../chemistry/arProjection';

export type MolecularRenderStyle = 'ball-and-stick' | 'bond-line' | 'space-filling';

export interface ArViewportConfig {
  enabled: boolean;
  placed: boolean;
  offsetX: number;
  offsetZ: number;
  scale: number;
  elevation: number;
  deskTiltDeg: number;
  rotationYDeg: number;
  orbitalMode: ArOrbitalMode;
  repositionMode?: boolean;
  onTapDesk?: (offsetX: number, offsetZ: number) => void;
}

export interface MolecularViewport3DProps {
  molecule: Molecule3D;
  renderStyle?: MolecularRenderStyle;
  selectedAtomId?: number | null;
  onSelectAtom?: (atomId: number | null) => void;
  onDropBuilderPiece?: (pieceId: string, targetAtomId: number | null) => void;
  viewPlane?: ViewPlanePreset;
  resetTrigger?: number;
  showOrbitals?: boolean;
  showHybridPlanes?: boolean;
  showChiral?: boolean;
  showSymmetry?: boolean;
  showHydrogens?: boolean;
  rulerAtomIds?: number[];
  mirrorOverlay?: {
    enabled: boolean;
    superimposeFactor: number; // 0 = side-by-side reflection, 1 = superimposed at origin
  };
  arConfig?: ArViewportConfig;
  canvasExportRef?: React.MutableRefObject<(() => HTMLCanvasElement | null) | null>;
  compact?: boolean;
  testId?: string;
}

// Reusable module-scope scratch vectors to avoid GC inside render loop
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vOrtho1 = new THREE.Vector3();
const _vOrtho2 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _proj = new THREE.Vector3();
const _originZero = new THREE.Vector3(0, 0, 0);

// Refined high-tech CPK palette (rich graphite carbon + lustrous studio hues)
const STUDIO_CPK_OVERRIDES: Record<string, string> = {
  C: '#475569',
  H: '#F1F5F9',
  O: '#F43F5E',
  N: '#38BDF8',
  Cl: '#22C55E',
  Br: '#F59E0B',
  F: '#A3E635',
  I: '#C084FC',
  S: '#FACC15',
  P: '#FB923C',
};

function getStudioElementColor(element: string): string {
  return STUDIO_CPK_OVERRIDES[element] ?? getCpkColor(element);
}

function getBondLineBadgeTone(element: string): { text: string; border: string } {
  switch (element) {
    case 'O':
      return { text: '#FDA4AF', border: '#F43F5E' };
    case 'N':
      return { text: '#7DD3FC', border: '#38BDF8' };
    case 'Cl':
      return { text: '#86EFAC', border: '#22C55E' };
    case 'Br':
      return { text: '#FCD34D', border: '#F59E0B' };
    case 'F':
      return { text: '#D9F99D', border: '#84CC16' };
    case 'I':
      return { text: '#E9D5FF', border: '#C084FC' };
    case 'S':
      return { text: '#FEF08A', border: '#EAB308' };
    default:
      return { text: '#F8FAFC', border: '#94A3B8' };
  }
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Smooth teardrop wave-function lobe profile using LatheGeometry for authentic p / pi / sp3 orbitals.
 */
function createOrbitalLobeGeometry(length: number, maxRadius: number): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * length;
    const r = Math.sin(Math.PI * t) * Math.pow(t, 0.36) * maxRadius;
    points.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return new THREE.LatheGeometry(points, 22);
}

/**
 * Procedural soft radial contact-shadow texture for the optical spectroscopy stage floor.
 */
function createContactGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(0.45, 'rgba(124, 92, 255, 0.10)');
    grad.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft dark translucent contact shadow disc so AR-projected molecules feel physically grounded on a real desk.
 */
function createArContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
    grad.addColorStop(0.5, 'rgba(2, 6, 23, 0.28)');
    grad.addColorStop(0.8, 'rgba(56, 189, 248, 0.08)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeCameraPositionForPlane(
  plane: ViewPlanePreset,
  distance: number,
): { pos: THREE.Vector3; up: THREE.Vector3 } {
  switch (plane) {
    case 'XY':
      return {
        pos: new THREE.Vector3(0, 0, distance),
        up: new THREE.Vector3(0, 1, 0),
      };
    case 'XZ':
      return {
        pos: new THREE.Vector3(0, distance, 0.02),
        up: new THREE.Vector3(0, 0, -1),
      };
    case 'YZ':
      return {
        pos: new THREE.Vector3(distance, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
      };
    case 'FREE':
    default: {
      const rotX = 0.32;
      const rotY = 0.52;
      const y = distance * Math.sin(rotX);
      const horiz = distance * Math.cos(rotX);
      const x = horiz * Math.sin(rotY);
      const z = horiz * Math.cos(rotY);
      return {
        pos: new THREE.Vector3(x, y, z),
        up: new THREE.Vector3(0, 1, 0),
      };
    }
  }
}

interface ProjectedLabel {
  id: string;
  text: string;
  kind: 'R' | 'S' | 'CIP' | 'HETERO';
  element?: string;
  x: number;
  y: number;
}

export const MolecularViewport3D: React.FC<MolecularViewport3DProps> = ({
  molecule,
  renderStyle = 'ball-and-stick',
  selectedAtomId = null,
  onSelectAtom,
  onDropBuilderPiece,
  viewPlane = 'FREE',
  resetTrigger = 0,
  showOrbitals = true,
  showHybridPlanes = false,
  showChiral = true,
  showSymmetry = false,
  showHydrogens = true,
  rulerAtomIds = [],
  mirrorOverlay,
  arConfig,
  canvasExportRef,
  compact = false,
  testId = 'molecular-viewport-3d',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsContainerRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const callbacksRef = useRef({ onSelectAtom, onDropBuilderPiece, onTapDesk: arConfig?.onTapDesk });
  callbacksRef.current = { onSelectAtom, onDropBuilderPiece, onTapDesk: arConfig?.onTapDesk };

  const propsRef = useRef({
    molecule,
    renderStyle,
    selectedAtomId,
    showOrbitals,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    rulerAtomIds,
    mirrorOverlay,
    arConfig,
  });
  propsRef.current = {
    molecule,
    renderStyle,
    selectedAtomId,
    showOrbitals,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    rulerAtomIds,
    mirrorOverlay,
    arConfig,
  };

  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    moleculeGroup: THREE.Group;
    atomMeshes: THREE.Mesh[];
    requestRender: () => void;
    animateToPlane: (plane: ViewPlanePreset) => void;
    rebuildScene: () => void;
    isSoftwareGl: boolean;
  } | null>(null);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const initialAr = Boolean(propsRef.current.arConfig?.enabled);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
        preserveDrawingBuffer: initialAr,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialAr ? 1.22 : 1.14;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(initialAr ? 0x000000 : 0x050814, initialAr ? 0 : 1);

    const width = Math.max(mount.clientWidth, 300);
    const height = Math.max(mount.clientHeight, 240);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = initialAr ? null : new THREE.Color(0x050814);
    scene.fog = initialAr ? null : new THREE.FogExp2(0x050814, 0.018);

    // Studio IBL environment map for lustrous PBR surfaces
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // High-Tech 4-Light Laboratory Studio Rig (warm key + cool sky/obsidian fill + electric cyan rim + violet under-bounce)
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x0b1024, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.0);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-7, 4, -7);
    scene.add(rimLight);

    const underFill = new THREE.DirectionalLight(0x818cf8, 0.55);
    underFill.position.set(3, -6, -4);
    scene.add(underFill);

    // Precision High-Tech Optical Spectroscopy Stage Floor (disjoint Y offsets >= 0.02 to prevent Z-fighting)
    const stageGroup = new THREE.Group();
    stageGroup.position.y = -3.1;

    const glowTex = createContactGlowTexture();
    const glowDiscGeo = new THREE.CircleGeometry(4.4, 48);
    glowDiscGeo.rotateX(-Math.PI / 2);
    const glowDiscMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
    });
    const glowDisc = new THREE.Mesh(glowDiscGeo, glowDiscMat);
    glowDisc.position.y = 0.025;
    stageGroup.add(glowDisc);

    const outerRingGeo = new THREE.RingGeometry(4.1, 4.135, 72);
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    stageGroup.add(new THREE.Mesh(outerRingGeo, outerRingMat));

    const midRingGeo = new THREE.RingGeometry(2.55, 2.575, 64);
    midRingGeo.rotateX(-Math.PI / 2);
    const accentRingMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    stageGroup.add(new THREE.Mesh(midRingGeo, accentRingMat));

    const innerRingGeo = new THREE.RingGeometry(1.15, 1.175, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    stageGroup.add(new THREE.Mesh(innerRingGeo, accentRingMat));

    // Precision angular tick marks around the optical stage
    const tickPositions: number[] = [];
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const r0 = deg % 90 === 0 ? 3.85 : 3.98;
      const r1 = 4.24;
      tickPositions.push(
        Math.cos(rad) * r0,
        0.005,
        Math.sin(rad) * r0,
        Math.cos(rad) * r1,
        0.005,
        Math.sin(rad) * r1,
      );
    }
    const ticksGeo = new THREE.BufferGeometry();
    ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));
    const ticksMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    stageGroup.add(new THREE.LineSegments(ticksGeo, ticksMat));

    const axisLineMat = new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.36,
    });
    const xLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.1, 0, 0),
      new THREE.Vector3(4.1, 0, 0),
    ]);
    const zLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -4.1),
      new THREE.Vector3(0, 0, 4.1),
    ]);
    stageGroup.add(new THREE.Line(xLineGeo, axisLineMat));
    stageGroup.add(new THREE.Line(zLineGeo, axisLineMat));
    stageGroup.visible = !initialAr;
    scene.add(stageGroup);

    // Grounded AR Desk Surface Projection Anchor (y = 0 plane with contact shadow, surface lock rings & calibration brackets)
    const arDeskGroup = new THREE.Group();
    arDeskGroup.visible = initialAr;

    const arShadowTex = createArContactShadowTexture();
    const arShadowGeo = new THREE.CircleGeometry(2.65, 48);
    arShadowGeo.rotateX(-Math.PI / 2);
    const arShadowMat = new THREE.MeshBasicMaterial({
      map: arShadowTex,
      transparent: true,
      depthWrite: false,
    });
    const arShadowMesh = new THREE.Mesh(arShadowGeo, arShadowMat);
    arShadowMesh.position.y = 0.012;
    arDeskGroup.add(arShadowMesh);

    const arOuterRingGeo = new THREE.RingGeometry(2.22, 2.28, 72);
    arOuterRingGeo.rotateX(-Math.PI / 2);
    const arRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arOuterRing = new THREE.Mesh(arOuterRingGeo, arRingMat);
    arOuterRing.position.y = 0.028;
    arDeskGroup.add(arOuterRing);

    const arInnerRingGeo = new THREE.RingGeometry(1.18, 1.22, 56);
    arInnerRingGeo.rotateX(-Math.PI / 2);
    const arInnerRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arInnerRing = new THREE.Mesh(arInnerRingGeo, arInnerRingMat);
    arInnerRing.position.y = 0.026;
    arDeskGroup.add(arInnerRing);

    // Subtle AR surface perspective calibration grid + 4 precision corner brackets on y = 0.02
    const arGridPts: number[] = [];
    const gridExtent = 3.2;
    const gridStep = 0.8;
    for (let g = -gridExtent; g <= gridExtent + 0.001; g += gridStep) {
      arGridPts.push(g, 0.02, -gridExtent, g, 0.02, gridExtent);
      arGridPts.push(-gridExtent, 0.02, g, gridExtent, 0.02, g);
    }
    const arGridGeo = new THREE.BufferGeometry();
    arGridGeo.setAttribute('position', new THREE.Float32BufferAttribute(arGridPts, 3));
    const arGridMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    arDeskGroup.add(new THREE.LineSegments(arGridGeo, arGridMat));

    const bracketPts: number[] = [];
    const bR = 2.65;
    const bLen = 0.52;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        bracketPts.push(sx * bR, 0.032, sz * bR, sx * (bR - bLen), 0.032, sz * bR);
        bracketPts.push(sx * bR, 0.032, sz * bR, sx * bR, 0.032, sz * (bR - bLen));
      }
    }
    const arBracketGeo = new THREE.BufferGeometry();
    arBracketGeo.setAttribute('position', new THREE.Float32BufferAttribute(bracketPts, 3));
    const arBracketMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
    });
    arDeskGroup.add(new THREE.LineSegments(arBracketGeo, arBracketMat));

    // Subtle vertical depth tether from desk anchor up toward hovering molecule
    const arPlumbGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.03, 0),
      new THREE.Vector3(0, 1.0, 0),
    ]);
    const arPlumbMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
    });
    const arPlumbLine = new THREE.Line(arPlumbGeo, arPlumbMat);
    arDeskGroup.add(arPlumbLine);
    scene.add(arDeskGroup);

    const initialAspect = width / height;
    const computeResponsiveFov = (aspect: number) =>
      aspect < 1 ? Math.min(58, 40 / Math.max(aspect, 0.68)) : 40;
    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(initialAspect),
      initialAspect,
      0.1,
      150,
    );
    const initialCam = computeCameraPositionForPlane('FREE', 8.4);
    camera.position.copy(initialCam.pos);
    camera.up.copy(initialCam.up);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 2.4;
    controls.maxDistance = 28;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.target.set(0, 0, 0);

    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);

    // Shared geometries (low GC overhead, crisp silhouette)
    const sphereGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 18 : 30, isSoftwareGl ? 14 : 24);
    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, isSoftwareGl ? 12 : 18);
    const wedgeGeo = new THREE.CylinderGeometry(0.165, 0.048, 1, 14);
    const collarGeo = new THREE.TorusGeometry(0.095, 0.015, 8, 20);
    collarGeo.rotateX(Math.PI / 2);
    const orbitalOuterGeo = createOrbitalLobeGeometry(1.22, 0.38);
    const orbitalCoreGeo = createOrbitalLobeGeometry(0.86, 0.21);
    const orbitalBellyRingGeo = new THREE.TorusGeometry(0.31, 0.012, 8, 28);
    orbitalBellyRingGeo.rotateX(Math.PI / 2);
    const orbitalNodeRingGeo = new THREE.TorusGeometry(0.24, 0.01, 8, 24);
    orbitalNodeRingGeo.rotateX(Math.PI / 2);
    const sp3LobeGeo = createOrbitalLobeGeometry(0.76, 0.2);
    const haloRingGeo = new THREE.TorusGeometry(0.68, 0.042, 12, 34);
    const chiralRingGeo = new THREE.TorusGeometry(0.58, 0.032, 10, 32);

    const sharedGeos = new Set<THREE.BufferGeometry>([
      sphereGeo,
      cylGeo,
      wedgeGeo,
      collarGeo,
      orbitalOuterGeo,
      orbitalCoreGeo,
      orbitalBellyRingGeo,
      orbitalNodeRingGeo,
      sp3LobeGeo,
      haloRingGeo,
      chiralRingGeo,
    ]);

    const atomMeshes: THREE.Mesh[] = [];

    let camAnimActive = false;
    const camTargetPos = new THREE.Vector3();
    const camTargetUp = new THREE.Vector3(0, 1, 0);
    const camLookTarget = new THREE.Vector3(0, 0, 0);
    let lastTime = performance.now();

    let frameId = 0;
    let syncTimerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isUpdatingControls = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        syncTimerId = window.setTimeout(cb, 45);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const startedAt = performance.now();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && performance.now() - startedAt < 150) {
          syncTimerId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          syncTimerId = window.setTimeout(cb, 32);
        }
      };
      syncTimerId = window.setTimeout(poll, 8);
    };

    // Update projected 2D labels: (R)/(S), CIP 1–4, AND Bond-Line heteroatom chemical symbols (OH, NH₂, Cl, =O)
    const updateProjectedLabels = () => {
      const overlay = labelsContainerRef.current;
      if (!overlay) return;
      const {
        molecule: mol,
        renderStyle: style,
        showChiral: chiralOn,
        showHydrogens: showH,
        mirrorOverlay: mOv,
      } = propsRef.current;

      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      if (w <= 0 || h <= 0) return;

      const xShift = mOv?.enabled ? -(1 - mOv.superimposeFactor) * 2.4 : 0;
      const labels: ProjectedLabel[] = [];
      moleculeGroup.updateMatrixWorld(true);

      const projectAtomPos = (x: number, y: number, z: number) => {
        _proj.set(x + xShift, y, z).applyMatrix4(moleculeGroup.matrixWorld).project(camera);
      };

      // Bond-line heteroatom chemical symbols directly over heteroatom vertices
      if (style === 'bond-line') {
        const blMeta = computeBondLineMetadata(mol.atoms, mol.bonds);
        for (const atom of mol.atoms) {
          const text = blMeta.heteroatomLabels.get(atom.id);
          if (!text) continue;
          projectAtomPos(atom.x, atom.y, atom.z);
          if (_proj.z < 1) {
            labels.push({
              id: `hetero-${atom.id}`,
              text,
              kind: 'HETERO',
              element: atom.element,
              x: ((_proj.x + 1) / 2) * w,
              y: ((-_proj.y + 1) / 2) * h,
            });
          }
        }
      }

      if (chiralOn) {
        const blMeta = style === 'bond-line' ? computeBondLineMetadata(mol.atoms, mol.bonds) : null;
        for (const atom of mol.atoms) {
          if (style === 'bond-line' && blMeta?.hiddenHydrogenIds.has(atom.id)) continue;
          if (style !== 'bond-line' && !showH && atom.element === 'H') continue;

          if (atom.chiralLabel) {
            projectAtomPos(atom.x, atom.y, atom.z);
            if (_proj.z < 1) {
              labels.push({
                id: `chiral-${atom.id}`,
                text: `(${atom.chiralLabel})`,
                kind: atom.chiralLabel === 'R' ? 'R' : 'S',
                x: ((_proj.x + 1) / 2) * w,
                y: ((-_proj.y + 1) / 2) * h - (style === 'bond-line' ? 18 : 22),
              });
            }
          }
          if (atom.cipPriority && style !== 'space-filling') {
            projectAtomPos(atom.x, atom.y, atom.z);
            if (_proj.z < 1) {
              labels.push({
                id: `cip-${atom.id}`,
                text: `${atom.cipPriority}`,
                kind: 'CIP',
                x: ((_proj.x + 1) / 2) * w + (style === 'bond-line' ? 16 : 14),
                y: ((-_proj.y + 1) / 2) * h - (style === 'bond-line' ? 16 : 14),
              });
            }
          }
        }
      }

      overlay.innerHTML = '';
      for (const lbl of labels) {
        const el = document.createElement('div');
        el.style.position = 'absolute';
        el.style.left = `${Math.round(lbl.x)}px`;
        el.style.top = `${Math.round(lbl.y)}px`;
        el.style.transform = 'translate(-50%, -50%)';
        el.style.pointerEvents = 'none';

        if (lbl.kind === 'HETERO') {
          const tone = getBondLineBadgeTone(lbl.element ?? 'C');
          el.className =
            'px-1.5 py-0.5 rounded-md font-mono text-[11px] font-extrabold tracking-tight leading-none shadow-sm';
          el.style.backgroundColor = 'rgba(5, 8, 20, 0.92)';
          el.style.color = tone.text;
          el.style.border = `1px solid ${tone.border}`;
        } else if (lbl.kind === 'R') {
          el.className =
            'px-1.5 py-0.5 rounded-md bg-[#050814]/92 border border-[#34D399] text-[#34D399] font-mono text-[10px] font-bold leading-none';
        } else if (lbl.kind === 'S') {
          el.className =
            'px-1.5 py-0.5 rounded-md bg-[#050814]/92 border border-[#FBBF24] text-[#FBBF24] font-mono text-[10px] font-bold leading-none';
        } else {
          el.className =
            'w-4.5 h-4.5 rounded-full bg-[#0F172A]/95 border border-[#38BDF8] text-[#F8FAFC] font-mono text-[9.5px] font-bold flex items-center justify-center leading-none';
        }
        el.textContent = lbl.text;
        overlay.appendChild(el);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        let needsMoreFrames = false;

        if (camAnimActive) {
          if (isSoftwareGl) {
            camera.position.copy(camTargetPos);
            camera.up.copy(camTargetUp);
            controls.target.copy(camLookTarget);
            camAnimActive = false;
          } else {
            const k = 1 - Math.exp(-8 * delta);
            camera.position.lerp(camTargetPos, k);
            camera.up.lerp(camTargetUp, k).normalize();
            controls.target.lerp(camLookTarget, k);
            if (
              camera.position.distanceTo(camTargetPos) < 0.03 &&
              controls.target.distanceTo(camLookTarget) < 0.03
            ) {
              camera.position.copy(camTargetPos);
              camera.up.copy(camTargetUp);
              controls.target.copy(camLookTarget);
              camAnimActive = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        isUpdatingControls = true;
        const controlsChanged = controls.update();
        isUpdatingControls = false;
        if (controlsChanged && !isSoftwareGl) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);
        updateProjectedLabels();

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const disposeGroupChildren = (group: THREE.Object3D) => {
      for (const child of [...group.children]) {
        if (child.children.length > 0) {
          disposeGroupChildren(child);
        }
        if (
          child instanceof THREE.Mesh ||
          child instanceof THREE.Line ||
          child instanceof THREE.LineSegments
        ) {
          if (!sharedGeos.has(child.geometry)) {
            child.geometry.dispose();
          }
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
        group.remove(child);
      }
    };

    const buildMoleculeMeshes = (
      targetGroup: THREE.Group,
      mol: Molecule3D,
      opts: {
        renderStyle: MolecularRenderStyle;
        isMirrorClone?: boolean;
        xOffset?: number;
        selectedId?: number | null;
        showOrbitals: boolean;
        orbitalMode?: ArOrbitalMode;
        arBoostHybrid?: boolean;
        showHybridPlanes: boolean;
        showChiral: boolean;
        showSymmetry: boolean;
        showHydrogens: boolean;
        rulerIds: number[];
      },
    ) => {
      const subGroup = new THREE.Group();
      if (opts.xOffset) subGroup.position.x = opts.xOffset;
      targetGroup.add(subGroup);

      const isBondLine = opts.renderStyle === 'bond-line';
      const isSpaceFilling = opts.renderStyle === 'space-filling';
      const blMeta = isBondLine ? computeBondLineMetadata(mol.atoms, mol.bonds) : null;

      const atomById = new Map<number, Atom3D>();
      for (const a of mol.atoms) atomById.set(a.id, a);

      const visibleAtoms = mol.atoms.filter((a) => {
        if (isBondLine) {
          return !blMeta!.hiddenHydrogenIds.has(a.id);
        }
        return opts.showHydrogens || a.element !== 'H';
      });

      // Cache glossy PBR atom materials per element
      const atomMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
      const getAtomMat = (el: string) => {
        const key = `${el}-${opts.isMirrorClone ? 'm' : 'p'}-${opts.renderStyle}`;
        if (!atomMatCache.has(key)) {
          const hex = getStudioElementColor(el);
          atomMatCache.set(
            key,
            new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(hex),
              roughness: el === 'C' ? 0.24 : 0.16,
              metalness: el === 'C' ? 0.22 : 0.1,
              clearcoat: 0.9,
              clearcoatRoughness: 0.12,
              envMapIntensity: 1.25,
              transparent: Boolean(opts.isMirrorClone),
              opacity: opts.isMirrorClone ? 0.68 : 1.0,
            }),
          );
        }
        return atomMatCache.get(key)!;
      };

      // Cache dual-tone split-bond materials tinted subtly toward each atom's CPK color
      const bondMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
      const getSplitBondMat = (el: string, isPiRail = false) => {
        const key = `${el}-${opts.isMirrorClone ? 'm' : 'p'}-${isBondLine ? 'bl' : 'bs'}-${isPiRail ? 'pi' : 'sig'}`;
        if (!bondMatCache.has(key)) {
          const base = new THREE.Color(getStudioElementColor(el));
          const silver = new THREE.Color(isBondLine ? 0xe2e8f0 : 0xcbd5e1);
          const mixed = isBondLine
            ? el === 'C'
              ? isPiRail
                ? new THREE.Color(0x38bdf8)
                : new THREE.Color(0xdbeafe)
              : base.clone().lerp(silver, 0.2)
            : el === 'C'
              ? base.clone().lerp(silver, 0.45)
              : base.clone().lerp(silver, 0.25);

          bondMatCache.set(
            key,
            new THREE.MeshPhysicalMaterial({
              color: mixed,
              emissive: isBondLine && isPiRail ? new THREE.Color(0x0284c7) : new THREE.Color(0x000000),
              emissiveIntensity: isBondLine && isPiRail ? 0.35 : 0,
              roughness: isBondLine ? 0.22 : 0.26,
              metalness: isBondLine ? 0.32 : 0.42,
              clearcoat: 0.65,
              clearcoatRoughness: 0.18,
              transparent: Boolean(opts.isMirrorClone),
              opacity: opts.isMirrorClone ? 0.62 : 1.0,
            }),
          );
        }
        return bondMatCache.get(key)!;
      };

      const skeletalJointMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.2,
        metalness: 0.32,
        clearcoat: 0.7,
        transparent: Boolean(opts.isMirrorClone),
        opacity: opts.isMirrorClone ? 0.62 : 1.0,
      });

      const invisibleHitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });

      const collarMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.35,
        metalness: 0.65,
        transparent: Boolean(opts.isMirrorClone),
        opacity: opts.isMirrorClone ? 0.5 : 1.0,
      });

      // 1. Atoms (Ball-and-Stick PBR spheres, Space-Filling vdW spheres, or sleek Bond-Line miter vertices)
      for (const atom of visibleAtoms) {
        const baseRadius = getAtomRadius(atom.element);
        let mesh: THREE.Mesh;

        if (isBondLine) {
          const isImplicitCarbon = blMeta!.implicitCarbonIds.has(atom.id);
          const visualRadius = isImplicitCarbon ? 0.068 : 0.115;
          mesh = new THREE.Mesh(
            sphereGeo,
            isImplicitCarbon ? skeletalJointMat : getAtomMat(atom.element),
          );
          mesh.position.set(atom.x, atom.y, atom.z);
          mesh.scale.setScalar(visualRadius);
          mesh.userData = { atomId: atom.id, element: atom.element };
          subGroup.add(mesh);

          // Slightly larger invisible hit target so carbon vertices remain effortless to click in Bond-Line 3D
          if (!opts.isMirrorClone) {
            const hitSphere = new THREE.Mesh(sphereGeo, invisibleHitMat);
            hitSphere.position.set(atom.x, atom.y, atom.z);
            hitSphere.scale.setScalar(0.32);
            hitSphere.userData = { atomId: atom.id, element: atom.element };
            subGroup.add(hitSphere);
            atomMeshes.push(hitSphere);
          }
        } else {
          const radius = isSpaceFilling ? Math.min(1.42, baseRadius * 2.55) : baseRadius * 0.96;
          mesh = new THREE.Mesh(sphereGeo, getAtomMat(atom.element));
          mesh.position.set(atom.x, atom.y, atom.z);
          mesh.scale.setScalar(radius);
          mesh.userData = { atomId: atom.id, element: atom.element };
          subGroup.add(mesh);

          if (!opts.isMirrorClone) {
            atomMeshes.push(mesh);
          }
        }

        const haloScale = isBondLine
          ? 0.48
          : isSpaceFilling
            ? (baseRadius * 2.55) / 0.44
            : baseRadius / 0.44;

        // Selected atom luminous cyan halo
        if (!opts.isMirrorClone && opts.selectedId === atom.id) {
          const haloMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.95,
          });
          const halo = new THREE.Mesh(haloRingGeo, haloMat);
          halo.position.set(atom.x, atom.y, atom.z);
          halo.scale.setScalar(haloScale);
          halo.lookAt(camera.position);
          subGroup.add(halo);
        }

        // Ruler selection teal ring
        if (!opts.isMirrorClone && opts.rulerIds.includes(atom.id)) {
          const rMat = new THREE.MeshBasicMaterial({
            color: 0x2dd4bf,
            transparent: true,
            opacity: 0.92,
          });
          const ring = new THREE.Mesh(chiralRingGeo, rMat);
          ring.position.set(atom.x, atom.y, atom.z);
          ring.scale.setScalar(haloScale * 0.95);
          ring.rotation.x = Math.PI / 2;
          subGroup.add(ring);
        }

        // Chiral center Emerald (R) / Amber (S) twin gyro rings
        if (!opts.isMirrorClone && opts.showChiral && atom.chiralLabel) {
          const color = atom.chiralLabel === 'R' ? 0x34d399 : 0xfbbf24;
          const cMat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.88,
          });
          const ring1 = new THREE.Mesh(chiralRingGeo, cMat);
          ring1.position.set(atom.x, atom.y, atom.z);
          ring1.scale.setScalar(haloScale * 0.9);
          const ring2 = new THREE.Mesh(chiralRingGeo, cMat);
          ring2.position.set(atom.x, atom.y, atom.z);
          ring2.scale.setScalar(haloScale * 0.9);
          ring2.rotation.x = Math.PI / 2;
          subGroup.add(ring1, ring2);
        }
      }

      // 2. Bonds (Dual-Tone Split PBR Rods in Ball-and-Stick, Razor Skeletal Rails in Bond-Line, hidden in Space-Filling)
      if (!isSpaceFilling) {
        const addSplitCylinder = (
          p1: THREE.Vector3,
          p2: THREE.Vector3,
          radius: number,
          elA: string,
          elB: string,
          isPiRail = false,
          withCollar = false,
        ) => {
          _vDir.subVectors(p2, p1);
          const len = _vDir.length();
          if (len < 0.01) return;
          const unitDir = _vDir.clone().normalize();
          const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
          const halfLen = len * 0.5;
          _quat.setFromUnitVectors(_vUp, unitDir);

          // Half A
          const meshA = new THREE.Mesh(cylGeo, getSplitBondMat(elA, isPiRail));
          meshA.position.addVectors(p1, mid).multiplyScalar(0.5);
          meshA.scale.set(radius, halfLen, radius);
          meshA.quaternion.copy(_quat);
          subGroup.add(meshA);

          // Half B
          const meshB = new THREE.Mesh(cylGeo, getSplitBondMat(elB, isPiRail));
          meshB.position.addVectors(mid, p2).multiplyScalar(0.5);
          meshB.scale.set(radius, halfLen, radius);
          meshB.quaternion.copy(_quat);
          subGroup.add(meshB);

          // Precision dark metallic micro-collar at the midpoint for Ball-and-Stick single bonds
          if (withCollar && !isBondLine && elA !== elB) {
            const collar = new THREE.Mesh(collarGeo, collarMat);
            collar.position.copy(mid);
            collar.quaternion.copy(_quat);
            collar.scale.setScalar(radius / 0.088);
            subGroup.add(collar);
          }
        };

        for (const bond of mol.bonds) {
          const a = atomById.get(bond.fromId);
          const b = atomById.get(bond.toId);
          if (!a || !b) continue;
          if (isBondLine) {
            if (!blMeta!.visibleBondKeys.has(bondKey(a.id, b.id))) continue;
          } else if (!opts.showHydrogens && (a.element === 'H' || b.element === 'H')) {
            continue;
          }

          _vA.set(a.x, a.y, a.z);
          _vB.set(b.x, b.y, b.z);
          _vDir.subVectors(_vB, _vA);
          const len = _vDir.length();
          if (len < 0.01) continue;
          _vDir.normalize();

          const refAxis = Math.abs(_vDir.y) < 0.85 ? _vUp : new THREE.Vector3(1, 0, 0);
          _vOrtho1.crossVectors(_vDir, refAxis).normalize();

          // Align double-bond parallel rails into the sp2 substituent plane so C=O and C=C
          // rails always read side-by-side instead of eclipsing behind each other
          if (bond.order === 2) {
            const findInPlaneNeighbor = (pivot: Atom3D, excludeId: number) => {
              for (const nb of mol.bonds) {
                const otherId =
                  nb.fromId === pivot.id ? nb.toId : nb.toId === pivot.id ? nb.fromId : null;
                if (otherId !== null && otherId !== excludeId) {
                  const nAtom = atomById.get(otherId);
                  if (nAtom) return { pivot, nAtom };
                }
              }
              return null;
            };
            const planeRef =
              findInPlaneNeighbor(a, b.id) ?? findInPlaneNeighbor(b, a.id);
            if (planeRef) {
              const nv = new THREE.Vector3(
                planeRef.nAtom.x - planeRef.pivot.x,
                planeRef.nAtom.y - planeRef.pivot.y,
                planeRef.nAtom.z - planeRef.pivot.z,
              );
              nv.addScaledVector(_vDir, -nv.dot(_vDir));
              if (nv.lengthSq() > 1e-4) {
                _vOrtho1.copy(nv.normalize());
              }
            }
          }
          _vOrtho2.crossVectors(_vDir, _vOrtho1).normalize();

          const singleRadius = isBondLine ? 0.068 : 0.088;
          const doubleRadius = isBondLine ? 0.046 : 0.064;
          const doubleOffset = isBondLine ? 0.105 : 0.115;

          if (bond.order === 1 && bond.stereo === 'WEDGE' && !opts.isMirrorClone) {
            const wMesh = new THREE.Mesh(
              wedgeGeo,
              new THREE.MeshPhysicalMaterial({
                color: isBondLine ? 0xf8fafc : 0xe2e8f0,
                roughness: 0.2,
                metalness: 0.38,
                clearcoat: 0.75,
              }),
            );
            _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
            wMesh.position.copy(_vMid);
            wMesh.scale.set(isBondLine ? 0.92 : 1, len * 0.9, isBondLine ? 0.92 : 1);
            _quat.setFromUnitVectors(_vUp, _vDir);
            wMesh.quaternion.copy(_quat);
            subGroup.add(wMesh);
          } else if (bond.order === 1 && bond.stereo === 'DASH' && !opts.isMirrorClone) {
            const dashCount = 6;
            const dashMat = new THREE.MeshPhysicalMaterial({
              color: 0x93c5fd,
              roughness: 0.28,
              metalness: 0.35,
              clearcoat: 0.6,
            });
            for (let i = 1; i <= dashCount; i++) {
              const t = i / (dashCount + 1);
              const disc = new THREE.Mesh(cylGeo, dashMat);
              disc.position.lerpVectors(_vA, _vB, t);
              const r = (isBondLine ? 0.055 : 0.068) + 0.085 * t;
              disc.scale.set(r, 0.048, r);
              _quat.setFromUnitVectors(_vUp, _vDir);
              disc.quaternion.copy(_quat);
              subGroup.add(disc);
            }
          } else if (bond.order === 1) {
            addSplitCylinder(_vA, _vB, singleRadius, a.element, b.element, false, true);
          } else if (bond.order === 2) {
            const a1 = _vA.clone().addScaledVector(_vOrtho1, doubleOffset);
            const b1 = _vB.clone().addScaledVector(_vOrtho1, doubleOffset);
            const a2 = _vA.clone().addScaledVector(_vOrtho1, -doubleOffset);
            const b2 = _vB.clone().addScaledVector(_vOrtho1, -doubleOffset);
            addSplitCylinder(a1, b1, doubleRadius, a.element, b.element, false, false);
            addSplitCylinder(a2, b2, doubleRadius * (isBondLine ? 0.85 : 1), a.element, b.element, isBondLine, false);
          } else if (bond.order === 3) {
            const off = isBondLine ? 0.115 : 0.132;
            const rTri = isBondLine ? 0.044 : 0.054;
            addSplitCylinder(_vA, _vB, rTri, a.element, b.element, false, false);
            addSplitCylinder(
              _vA.clone().addScaledVector(_vOrtho1, off),
              _vB.clone().addScaledVector(_vOrtho1, off),
              rTri * 0.9,
              a.element,
              b.element,
              isBondLine,
              false,
            );
            addSplitCylinder(
              _vA.clone().addScaledVector(_vOrtho1, -off),
              _vB.clone().addScaledVector(_vOrtho1, -off),
              rTri * 0.9,
              a.element,
              b.element,
              isBondLine,
              false,
            );
          }
        }
      }

      // 3. High-Tech Volumetric Multi-Shell 3D Orbitals (p/pi lobes + quantum meridian rings + directional sp3/sp2/sp hybrid atomic lobes)
      const effectiveOrbitalMode: ArOrbitalMode = opts.orbitalMode ?? (opts.showOrbitals ? 'all' : 'off');
      if (opts.showOrbitals && effectiveOrbitalMode !== 'off' && !opts.isMirrorClone && !isSpaceFilling) {
        const showPiLobes = effectiveOrbitalMode === 'all' || effectiveOrbitalMode === 'pi';
        const showHybridLobes = effectiveOrbitalMode === 'all' || effectiveOrbitalMode === 'hybrid';
        const hybridEmphasis = effectiveOrbitalMode === 'hybrid' || Boolean(opts.arBoostHybrid);

        const posOuterMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35,
          roughness: 0.12,
          metalness: 0.05,
          clearcoat: 0.85,
          transparent: true,
          opacity: 0.27,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const posCoreMat = new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        });
        const negOuterMat = new THREE.MeshPhysicalMaterial({
          color: 0xa78bfa,
          emissive: 0x6d28d9,
          emissiveIntensity: 0.35,
          roughness: 0.12,
          metalness: 0.05,
          clearcoat: 0.85,
          transparent: true,
          opacity: 0.27,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const negCoreMat = new THREE.MeshBasicMaterial({
          color: 0xc4b5fd,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        });
        const posRingMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        const negRingMat = new THREE.MeshBasicMaterial({
          color: 0xa78bfa,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        const nodeRingMat = new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        });
        const sp3LobeMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: hybridEmphasis ? 0.44 : 0.25,
          roughness: 0.14,
          metalness: 0.05,
          clearcoat: 0.7,
          transparent: true,
          opacity: hybridEmphasis ? 0.34 : 0.2,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const sp2HybridLobeMat = new THREE.MeshPhysicalMaterial({
          color: 0x34d399,
          emissive: 0x059669,
          emissiveIntensity: 0.46,
          roughness: 0.14,
          metalness: 0.05,
          clearcoat: 0.7,
          transparent: true,
          opacity: hybridEmphasis ? 0.36 : 0.22,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const spHybridLobeMat = new THREE.MeshPhysicalMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.46,
          roughness: 0.14,
          metalness: 0.05,
          clearcoat: 0.7,
          transparent: true,
          opacity: hybridEmphasis ? 0.36 : 0.22,
          depthWrite: false,
          side: THREE.DoubleSide,
        });

        const addHybridSigmaLobes = (
          origin: THREE.Vector3,
          neighbors: Atom3D[],
          mat: THREE.Material,
          scaleFactor: number,
          withMinorTail: boolean,
        ) => {
          for (const nb of neighbors) {
            const dir = new THREE.Vector3(nb.x - origin.x, nb.y - origin.y, nb.z - origin.z);
            if (dir.lengthSq() < 1e-4) continue;
            dir.normalize();
            // Major directional hybrid orbital lobe (wider bulb so it wraps outside the sigma bond)
            const lobe = new THREE.Mesh(sp3LobeGeo, mat);
            lobe.position.copy(origin);
            lobe.quaternion.setFromUnitVectors(_vUp, dir);
            lobe.scale.set(
              scaleFactor * (withMinorTail ? 1.48 : 1.15),
              scaleFactor * (withMinorTail ? 1.24 : 1.05),
              scaleFactor * (withMinorTail ? 1.48 : 1.15),
            );
            lobe.renderOrder = 5;
            subGroup.add(lobe);

            // Authentic quantum minor back-lobe (characteristic asymmetric hybrid orbital silhouette)
            if (withMinorTail) {
              const tail = new THREE.Mesh(sp3LobeGeo, mat);
              tail.position.copy(origin);
              tail.quaternion.setFromUnitVectors(_vUp, dir.clone().negate());
              tail.scale.set(scaleFactor * 0.56, scaleFactor * 0.48, scaleFactor * 0.56);
              tail.renderOrder = 4;
              subGroup.add(tail);
            }
          }
        };

        const addQuantumDumbbell = (origin: THREE.Vector3, axisDir: THREE.Vector3) => {
          const dir = axisDir.clone().normalize();
          const negDir = dir.clone().negate();

          // Positive phase lobe (+ψ): outer glass shell + inner glowing core + contour belly ring
          const posOuter = new THREE.Mesh(orbitalOuterGeo, posOuterMat);
          posOuter.position.copy(origin);
          posOuter.quaternion.setFromUnitVectors(_vUp, dir);
          posOuter.renderOrder = 6;

          const posCore = new THREE.Mesh(orbitalCoreGeo, posCoreMat);
          posCore.position.copy(origin).addScaledVector(dir, 0.12);
          posCore.quaternion.setFromUnitVectors(_vUp, dir);
          posCore.renderOrder = 5;

          const posBelly = new THREE.Mesh(orbitalBellyRingGeo, posRingMat);
          posBelly.position.copy(origin).addScaledVector(dir, 0.72);
          posBelly.quaternion.setFromUnitVectors(_vUp, dir);
          posBelly.renderOrder = 7;

          // Negative phase lobe (-ψ)
          const negOuter = new THREE.Mesh(orbitalOuterGeo, negOuterMat);
          negOuter.position.copy(origin);
          negOuter.quaternion.setFromUnitVectors(_vUp, negDir);
          negOuter.renderOrder = 6;

          const negCore = new THREE.Mesh(orbitalCoreGeo, negCoreMat);
          negCore.position.copy(origin).addScaledVector(negDir, 0.12);
          negCore.quaternion.setFromUnitVectors(_vUp, negDir);
          negCore.renderOrder = 5;

          const negBelly = new THREE.Mesh(orbitalBellyRingGeo, negRingMat);
          negBelly.position.copy(origin).addScaledVector(negDir, 0.72);
          negBelly.quaternion.setFromUnitVectors(_vUp, negDir);
          negBelly.renderOrder = 7;

          // Nodal plane ring at nucleus
          const nodeRing = new THREE.Mesh(orbitalNodeRingGeo, nodeRingMat);
          nodeRing.position.copy(origin);
          nodeRing.quaternion.setFromUnitVectors(_vUp, dir);
          nodeRing.renderOrder = 7;

          subGroup.add(posOuter, posCore, posBelly, negOuter, negCore, negBelly, nodeRing);
        };

        for (const atom of visibleAtoms) {
          if (atom.element === 'H') continue;
          const adjAtoms = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) => atomById.get(b.fromId === atom.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));

          const origin = new THREE.Vector3(atom.x, atom.y, atom.z);

          if (atom.hybridization === 'SP2' && adjAtoms.length >= 1) {
            if (showPiLobes) {
              let normal = new THREE.Vector3(0, 0, 1);
              if (adjAtoms.length >= 2) {
                const v1 = new THREE.Vector3(
                  adjAtoms[0].x - atom.x,
                  adjAtoms[0].y - atom.y,
                  adjAtoms[0].z - atom.z,
                );
                const v2 = new THREE.Vector3(
                  adjAtoms[1].x - atom.x,
                  adjAtoms[1].y - atom.y,
                  adjAtoms[1].z - atom.z,
                );
                const cross = new THREE.Vector3().crossVectors(v1, v2);
                if (cross.lengthSq() > 1e-4) normal = cross.normalize();
              } else {
                const v1 = new THREE.Vector3(
                  adjAtoms[0].x - atom.x,
                  adjAtoms[0].y - atom.y,
                  adjAtoms[0].z - atom.z,
                ).normalize();
                const ref =
                  Math.abs(v1.z) < 0.8 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
                normal = new THREE.Vector3().crossVectors(v1, ref).normalize();
              }
              addQuantumDumbbell(origin, normal);
            }
            if (showHybridLobes && hybridEmphasis && !isBondLine) {
              addHybridSigmaLobes(
                origin,
                adjAtoms,
                sp2HybridLobeMat,
                1.08,
                effectiveOrbitalMode === 'hybrid',
              );
            }
          } else if (atom.hybridization === 'SP' && adjAtoms.length >= 1) {
            if (showPiLobes) {
              const bondAxis = new THREE.Vector3(
                adjAtoms[0].x - atom.x,
                adjAtoms[0].y - atom.y,
                adjAtoms[0].z - atom.z,
              ).normalize();
              const ref = Math.abs(bondAxis.y) < 0.85 ? _vUp : new THREE.Vector3(1, 0, 0);
              const perp1 = new THREE.Vector3().crossVectors(bondAxis, ref).normalize();
              const perp2 = new THREE.Vector3().crossVectors(bondAxis, perp1).normalize();
              addQuantumDumbbell(origin, perp1);
              addQuantumDumbbell(origin, perp2);
            }
            if (showHybridLobes && hybridEmphasis && !isBondLine) {
              addHybridSigmaLobes(
                origin,
                adjAtoms,
                spHybridLobeMat,
                1.12,
                effectiveOrbitalMode === 'hybrid',
              );
            }
          } else if (
            showHybridLobes &&
            !isBondLine &&
            atom.hybridization === 'SP3' &&
            (atom.element === 'C' || hybridEmphasis) &&
            (atom.id === opts.selectedId ||
              atom.chiralLabel ||
              hybridEmphasis ||
              mol.atoms.length <= 12)
          ) {
            // Directional tetrahedral sp³ hybrid lobes along actual σ-bond vectors!
            addHybridSigmaLobes(
              origin,
              adjAtoms,
              sp3LobeMat,
              hybridEmphasis ? 1.1 : 1.0,
              effectiveOrbitalMode === 'hybrid',
            );
          }
        }
      }

      // 4. Symmetry Mirror Plane (sigma) Layer
      if (opts.showSymmetry && !opts.isMirrorClone) {
        const planes =
          mol.symmetryPlanes && mol.symmetryPlanes.length > 0
            ? mol.symmetryPlanes
            : [
                {
                  center: [0, 0, 0] as [number, number, number],
                  normal: [1, 0, 0] as [number, number, number],
                  label: 'σ Reference Plane',
                },
              ];

        for (const sp of planes) {
          const planeGeo = new THREE.PlaneGeometry(5.6, 5.6);
          const planeMat = new THREE.MeshPhysicalMaterial({
            color: 0x2dd4bf,
            emissive: 0x14b8a6,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.15,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const planeMesh = new THREE.Mesh(planeGeo, planeMat);
          planeMesh.position.set(sp.center[0], sp.center[1], sp.center[2]);
          const normal = new THREE.Vector3(
            sp.normal[0],
            sp.normal[1],
            sp.normal[2],
          ).normalize();
          planeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
          planeMesh.renderOrder = 4;

          const edges = new THREE.EdgesGeometry(planeGeo);
          const edgeLine = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({
              color: 0x2dd4bf,
              transparent: true,
              opacity: 0.72,
            }),
          );
          planeMesh.add(edgeLine);
          subGroup.add(planeMesh);
        }
      }

      // 5. Measurement Ruler Line (2 or 3 selected ruler atoms)
      if (!opts.isMirrorClone && opts.rulerIds.length >= 2) {
        const pts: THREE.Vector3[] = [];
        for (const id of opts.rulerIds) {
          const a = atomById.get(id);
          if (a) pts.push(new THREE.Vector3(a.x, a.y, a.z));
        }
        if (pts.length >= 2) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const lineMat = new THREE.LineBasicMaterial({
            color: 0x2dd4bf,
            linewidth: 2,
          });
          const line = new THREE.Line(lineGeo, lineMat);
          line.renderOrder = 10;
          subGroup.add(line);
        }
      }

      // 6. Hybridization Molecular Planes & E/Z Divider Layer
      if (opts.showHybridPlanes && !opts.isMirrorClone) {
        const sp2Atoms = mol.atoms.filter((a) => a.element === 'C' && a.hybridization === 'SP2');
        const sp3Atoms = mol.atoms.filter((a) => a.element === 'C' && a.hybridization === 'SP3');
        const spAtoms = mol.atoms.filter((a) => a.element === 'C' && a.hybridization === 'SP');

        for (const atom of sp2Atoms.slice(0, 8)) {
          const adj = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) => atomById.get(b.fromId === atom.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));
          if (adj.length < 2) continue;

          const v1 = new THREE.Vector3(adj[0].x - atom.x, adj[0].y - atom.y, adj[0].z - atom.z);
          const v2 = new THREE.Vector3(adj[1].x - atom.x, adj[1].y - atom.y, adj[1].z - atom.z);
          const normal = new THREE.Vector3().crossVectors(v1, v2);
          if (normal.lengthSq() < 1e-4) continue;
          normal.normalize();

          const diskGeo = new THREE.CircleGeometry(1.52, 36);
          const diskMat = new THREE.MeshBasicMaterial({
            color: 0x8165ff,
            transparent: true,
            opacity: 0.14,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const disk = new THREE.Mesh(diskGeo, diskMat);
          disk.position.set(atom.x, atom.y, atom.z);
          disk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
          disk.renderOrder = 3;

          const borderGeo = new THREE.RingGeometry(1.49, 1.53, 40);
          const borderMat = new THREE.MeshBasicMaterial({
            color: 0xa78bfa,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          disk.add(new THREE.Mesh(borderGeo, borderMat));
          subGroup.add(disk);
        }

        for (const bond of mol.bonds) {
          if (bond.order !== 2) continue;
          const a = atomById.get(bond.fromId);
          const b = atomById.get(bond.toId);
          if (!a || !b || a.element !== 'C' || b.element !== 'C') continue;
          const axisDir = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
          const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
          const pStart = mid.clone().addScaledVector(axisDir, -2.5);
          const pEnd = mid.clone().addScaledVector(axisDir, 2.5);
          const ezLineGeo = new THREE.BufferGeometry().setFromPoints([pStart, pEnd]);
          const ezLineMat = new THREE.LineBasicMaterial({
            color: 0x34d399,
            transparent: true,
            opacity: 0.85,
          });
          subGroup.add(new THREE.Line(ezLineGeo, ezLineMat));
        }

        const focalSp3 =
          sp3Atoms.find((a) => a.id === opts.selectedId) ||
          sp3Atoms.find((a) => Boolean(a.chiralLabel)) ||
          sp3Atoms[0];
        if (focalSp3) {
          const adj = mol.bonds
            .filter((b) => b.fromId === focalSp3.id || b.toId === focalSp3.id)
            .map((b) => atomById.get(b.fromId === focalSp3.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));
          if (adj.length >= 4) {
            const makeTetPlane = (n1: Atom3D, n2: Atom3D, hex: number) => {
              const v1 = new THREE.Vector3(n1.x - focalSp3.x, n1.y - focalSp3.y, n1.z - focalSp3.z);
              const v2 = new THREE.Vector3(n2.x - focalSp3.x, n2.y - focalSp3.y, n2.z - focalSp3.z);
              const norm = new THREE.Vector3().crossVectors(v1, v2);
              if (norm.lengthSq() < 1e-4) return;
              norm.normalize();
              const pGeo = new THREE.PlaneGeometry(2.5, 2.5);
              const pMat = new THREE.MeshBasicMaterial({
                color: hex,
                transparent: true,
                opacity: 0.12,
                side: THREE.DoubleSide,
                depthWrite: false,
              });
              const mesh = new THREE.Mesh(pGeo, pMat);
              mesh.position.set(focalSp3.x, focalSp3.y, focalSp3.z);
              mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), norm);
              mesh.add(
                new THREE.LineSegments(
                  new THREE.EdgesGeometry(pGeo),
                  new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.65 }),
                ),
              );
              mesh.renderOrder = 3;
              subGroup.add(mesh);
            };
            makeTetPlane(adj[0], adj[1], 0x38bdf8);
            makeTetPlane(adj[2], adj[3], 0xfbbf24);
          }
        }

        for (const atom of spAtoms.slice(0, 4)) {
          const adj = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) => atomById.get(b.fromId === atom.id ? b.toId : b.fromId))
            .filter((n): n is Atom3D => Boolean(n));
          if (adj.length < 1) continue;
          const dir = new THREE.Vector3(adj[0].x - atom.x, adj[0].y - atom.y, adj[0].z - atom.z).normalize();
          const origin = new THREE.Vector3(atom.x, atom.y, atom.z);
          const axisGeo = new THREE.BufferGeometry().setFromPoints([
            origin.clone().addScaledVector(dir, -2.4),
            origin.clone().addScaledVector(dir, 2.4),
          ]);
          subGroup.add(
            new THREE.Line(
              axisGeo,
              new THREE.LineBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.85 }),
            ),
          );
        }
      }
    };

    const rebuildScene = () => {
      disposeGroupChildren(moleculeGroup);
      atomMeshes.length = 0;

      const {
        molecule: mol,
        renderStyle: style,
        selectedAtomId: selId,
        showOrbitals: orb,
        showHybridPlanes: hybPlanes,
        showChiral: chi,
        showSymmetry: sym,
        showHydrogens: hyd,
        rulerAtomIds: rIds,
        mirrorOverlay: mOv,
        arConfig: ar,
      } = propsRef.current;

      // Apply transparent AR Desk Projection transform & grounded anchor reticle
      if (ar?.enabled) {
        scene.background = null;
        scene.fog = null;
        renderer.setClearColor(0x000000, 0);
        stageGroup.visible = false;
        arDeskGroup.visible = true;
        arDeskGroup.position.set(ar.offsetX, 0, ar.offsetZ);
        arDeskGroup.scale.setScalar(Math.max(0.6, ar.scale * 0.95));

        // Emerald surface lock when anchored, electric cyan when aiming/repositioning
        const anchorColor = ar.placed && !ar.repositionMode ? 0x34d399 : 0x38bdf8;
        arRingMat.color.setHex(anchorColor);
        arInnerRingMat.color.setHex(anchorColor);
        arBracketMat.color.setHex(anchorColor);
        arPlumbLine.scale.y = Math.max(0.35, ar.elevation * 0.6);

        moleculeGroup.position.set(ar.offsetX, ar.elevation, ar.offsetZ);
        moleculeGroup.scale.setScalar(ar.scale);
        moleculeGroup.rotation.set(0, (ar.rotationYDeg * Math.PI) / 180, 0);
      } else {
        scene.background = new THREE.Color(0x050814);
        scene.fog = new THREE.FogExp2(0x050814, 0.018);
        renderer.setClearColor(0x050814, 1);
        stageGroup.visible = true;
        arDeskGroup.visible = false;
        moleculeGroup.position.set(0, 0, 0);
        moleculeGroup.scale.setScalar(1);
        moleculeGroup.rotation.set(0, 0, 0);
      }

      if (mOv?.enabled && !ar?.enabled) {
        const sep = (1 - mOv.superimposeFactor) * 2.4;
        buildMoleculeMeshes(moleculeGroup, mol, {
          renderStyle: style,
          xOffset: -sep,
          selectedId: selId,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: chi,
          showSymmetry: false,
          showHydrogens: hyd,
          rulerIds: [],
        });
        const mirroredMol: Molecule3D = {
          ...mol,
          atoms: mol.atoms.map((a) => ({ ...a, x: -a.x })),
        };
        buildMoleculeMeshes(moleculeGroup, mirroredMol, {
          renderStyle: style,
          isMirrorClone: true,
          xOffset: sep,
          selectedId: null,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: false,
          showSymmetry: false,
          showHydrogens: hyd,
          rulerIds: [],
        });

        const mGeo = new THREE.PlaneGeometry(5.8, 5.8);
        const mMat = new THREE.MeshBasicMaterial({
          color: 0x2dd4bf,
          transparent: true,
          opacity: 0.14 * (1 - mOv.superimposeFactor * 0.7),
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mirrorMesh = new THREE.Mesh(mGeo, mMat);
        mirrorMesh.rotation.y = Math.PI / 2;
        mirrorMesh.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(mGeo),
            new THREE.LineBasicMaterial({ color: 0x2dd4bf, opacity: 0.7, transparent: true }),
          ),
        );
        moleculeGroup.add(mirrorMesh);
      } else {
        buildMoleculeMeshes(moleculeGroup, mol, {
          renderStyle: style,
          selectedId: selId,
          showOrbitals: orb,
          orbitalMode: ar?.enabled ? ar.orbitalMode : undefined,
          arBoostHybrid: Boolean(ar?.enabled),
          showHybridPlanes: hybPlanes,
          showChiral: chi,
          showSymmetry: sym,
          showHydrogens: hyd,
          rulerIds: rIds,
        });
      }

      requestRender();
    };

    const animateToPlane = (plane: ViewPlanePreset) => {
      const { molecule: mol, arConfig: ar } = propsRef.current;
      let maxR = 2.1;
      for (const a of mol.atoms) {
        const r = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
        if (r > maxR) maxR = r;
      }
      const dist = Math.min(20, Math.max(6.4, maxR * 2.95));

      if (ar?.enabled) {
        const rig = computeArCameraRig(ar.deskTiltDeg, dist * 1.4, ar.elevation * 0.72);
        camTargetPos.set(rig.x, rig.y, rig.z);
        camTargetUp.set(0, 1, 0);
        camLookTarget.set(ar.offsetX * 0.25, rig.targetY, ar.offsetZ * 0.25);
        camAnimActive = true;
        requestRender();
        return;
      }

      const target = computeCameraPositionForPlane(plane, dist);
      camTargetPos.copy(target.pos);
      camTargetUp.copy(target.up);
      camLookTarget.copy(_originZero);
      camAnimActive = true;
      requestRender();
    };

    controls.addEventListener('change', () => {
      if (!isUpdatingControls) requestRender();
    });
    controls.addEventListener('start', () => {
      camAnimActive = false;
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const distSq = (e.clientX - downX) ** 2 + (e.clientY - downY) ** 2;
      if (distSq > 25) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const ar = propsRef.current.arConfig;
      if (ar?.enabled && (!ar.placed || ar.repositionMode)) {
        const mapped = projectScreenTapToDeskPlane(pointerNdc.x, pointerNdc.y, ar.deskTiltDeg);
        callbacksRef.current.onTapDesk?.(mapped.offsetX, mapped.offsetZ);
        return;
      }

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(atomMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.atomId;
        if (typeof hitId === 'number') {
          callbacksRef.current.onSelectAtom?.(hitId);
        }
      } else {
        callbacksRef.current.onSelectAtom?.(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
      rebuildScene();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nw = Math.max(Math.floor(entry.contentRect.width), 200);
      const nh = Math.max(Math.floor(entry.contentRect.height), 180);
      const nextAspect = nw / nh;
      camera.aspect = nextAspect;
      camera.fov = computeResponsiveFov(nextAspect);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      renderer.render(scene, camera);
      updateProjectedLabels();
      requestRender();
    });
    resizeObserver.observe(mount);

    engineRef.current = {
      scene,
      camera,
      renderer,
      controls,
      moleculeGroup,
      atomMeshes,
      requestRender,
      animateToPlane,
      rebuildScene,
      isSoftwareGl,
    };

    if (canvasExportRef) {
      canvasExportRef.current = () => {
        renderer.render(scene, camera);
        return renderer.domElement;
      };
    }

    rebuildScene();
    animateToPlane(viewPlane);

    return () => {
      disposed = true;
      if (canvasExportRef) canvasExportRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(syncTimerId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroupChildren(moleculeGroup);
      sharedGeos.forEach((g) => g.dispose());
      glowTex.dispose();
      glowDiscGeo.dispose();
      glowDiscMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      midRingGeo.dispose();
      innerRingGeo.dispose();
      accentRingMat.dispose();
      ticksGeo.dispose();
      ticksMat.dispose();
      xLineGeo.dispose();
      zLineGeo.dispose();
      axisLineMat.dispose();
      arShadowTex.dispose();
      arShadowGeo.dispose();
      arShadowMat.dispose();
      arOuterRingGeo.dispose();
      arRingMat.dispose();
      arInnerRingGeo.dispose();
      arInnerRingMat.dispose();
      arGridGeo.dispose();
      arGridMat.dispose();
      arBracketGeo.dispose();
      arBracketMat.dispose();
      arPlumbGeo.dispose();
      arPlumbMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.rebuildScene();
  }, [
    molecule,
    renderStyle,
    selectedAtomId,
    showOrbitals,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    rulerAtomIds,
    mirrorOverlay?.enabled,
    mirrorOverlay?.superimposeFactor,
    arConfig?.enabled,
    arConfig?.placed,
    arConfig?.offsetX,
    arConfig?.offsetZ,
    arConfig?.scale,
    arConfig?.elevation,
    arConfig?.rotationYDeg,
    arConfig?.orbitalMode,
    arConfig?.repositionMode,
  ]);

  useEffect(() => {
    engineRef.current?.animateToPlane(viewPlane);
  }, [
    viewPlane,
    resetTrigger,
    molecule.id,
    arConfig?.enabled,
    arConfig?.deskTiltDeg,
    arConfig?.elevation,
    arConfig?.offsetX,
    arConfig?.offsetZ,
  ]);

  const handleDragOver = (e: React.DragEvent) => {
    if (!onDropBuilderPiece) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    if (isDragOver) setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    setIsDragOver(false);
    if (!onDropBuilderPiece) return;
    e.preventDefault();
    const pieceId = e.dataTransfer.getData('text/stereolab-piece');
    if (!pieceId) return;

    const eng = engineRef.current;
    let targetAtomId: number | null = selectedAtomId ?? null;

    if (eng) {
      const rect = eng.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, eng.camera);
      const hits = rc.intersectObjects(eng.atomMeshes, false);
      if (hits.length > 0 && typeof hits[0].object.userData?.atomId === 'number') {
        targetAtomId = hits[0].object.userData.atomId;
      }
    }
    onDropBuilderPiece(pieceId, targetAtomId);
  };

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      data-molecule-id={molecule.id}
      data-atom-count={molecule.atoms.length}
      data-view-plane={viewPlane}
      data-render-style={renderStyle}
      data-ar-mode={arConfig?.enabled ? 'true' : 'false'}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full h-full overflow-hidden select-none ${
        arConfig?.enabled ? 'bg-transparent' : 'bg-[#050814]'
      } ${
        isDragOver ? 'ring-2 ring-inset ring-[#38BDF8]' : ''
      } ${compact ? 'min-h-[240px]' : 'min-h-[300px]'}`}
    >
      {/* Dedicated isolated WebGL mount node */}
      <div
        ref={canvasMountRef}
        className={`w-full h-full ${
          arConfig?.enabled && (!arConfig.placed || arConfig.repositionMode)
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Projected razor-sharp 2D (R)/(S), CIP 1–4, and Bond-Line heteroatom labels */}
      <div
        ref={labelsContainerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      />

      {/* Drop target indicator */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-dashed border-[#38BDF8]/80 bg-[#050814]/55 flex items-center justify-center z-20">
          <span className="px-3.5 py-1.5 rounded-lg bg-[#0D1322] border border-[#38BDF8] text-xs font-semibold text-[#38BDF8] whitespace-nowrap">
            Release to snap fragment onto atom
          </span>
        </div>
      )}

      {/* WebGL fallback notice */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050814] text-center p-6 z-20">
          <p className="font-display text-base font-semibold text-[#F1F5F9]">
            {molecule.iupacName}
          </p>
          <p className="font-mono-tabular text-xs text-[#94A3B8] mt-1">
            {molecule.formula} · {molecule.molecularWeight} g/mol
          </p>
          <p className="text-xs text-[#64748B] mt-3 max-w-xs">
            3D WebGL context is unavailable on this browser. Molecular stereochemistry calculations remain active.
          </p>
        </div>
      )}
    </div>
  );
};
