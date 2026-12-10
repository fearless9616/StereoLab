import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Atom3D, Molecule3D, ViewPlanePreset } from '../types/chemistry';
import { getAtomRadius, getCpkColor } from '../chemistry/elements';

export interface MolecularViewport3DProps {
  molecule: Molecule3D;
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
 * Creates a smooth teardrop/lobe profile using LatheGeometry for authentic p / pi-orbital clouds.
 */
function createOrbitalLobeGeometry(length: number, maxRadius: number): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 at nucleus, 1 at lobe tip
    const y = t * length;
    // Teardrop radial profile: sin(pi * t)^0.85 * t^0.45
    const r = Math.sin(Math.PI * t) * Math.pow(t, 0.35) * maxRadius;
    points.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return new THREE.LatheGeometry(points, 20);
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
      // rotX: 0.35 rad, rotY: 0.55 rad isometric lab perspective
      const rotX = 0.35;
      const rotY = 0.55;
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
  kind: 'R' | 'S' | 'CIP' | 'ELEMENT';
  x: number;
  y: number;
  visible: boolean;
}

export const MolecularViewport3D: React.FC<MolecularViewport3DProps> = ({
  molecule,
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
  compact = false,
  testId = 'molecular-viewport-3d',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsContainerRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Store callbacks and latest props in refs so WebGLRenderer mounts ONCE
  const callbacksRef = useRef({ onSelectAtom, onDropBuilderPiece });
  callbacksRef.current = { onSelectAtom, onDropBuilderPiece };

  const propsRef = useRef({
    molecule,
    selectedAtomId,
    showOrbitals,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    rulerAtomIds,
    mirrorOverlay,
  });
  propsRef.current = {
    molecule,
    selectedAtomId,
    showOrbitals,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    rulerAtomIds,
    mirrorOverlay,
  };

  // Internal Three.js controller handle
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
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x070b14, 1);

    const width = Math.max(mount.clientWidth, 300);
    const height = Math.max(mount.clientHeight, 240);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.022);

    // Mandatory studio environment map for lustrous CPK atoms & bonds
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Three-point warm/cool laboratory lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-7, -4, -6);
    scene.add(rimLight);

    // Subtle precision spectroscopy reference floor ring
    const stageGroup = new THREE.Group();
    stageGroup.position.y = -3.0;
    const outerRingGeo = new THREE.RingGeometry(3.4, 3.43, 64);
    outerRingGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    stageGroup.add(new THREE.Mesh(outerRingGeo, ringMat));

    const innerRingGeo = new THREE.RingGeometry(1.7, 1.725, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    stageGroup.add(new THREE.Mesh(innerRingGeo, ringMat));

    const axisLineMat = new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.35,
    });
    const xLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.6, 0, 0),
      new THREE.Vector3(3.6, 0, 0),
    ]);
    const zLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -3.6),
      new THREE.Vector3(0, 0, 3.6),
    ]);
    stageGroup.add(new THREE.Line(xLineGeo, axisLineMat));
    stageGroup.add(new THREE.Line(zLineGeo, axisLineMat));
    scene.add(stageGroup);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    const initialCam = computeCameraPositionForPlane('FREE', 8.8);
    camera.position.copy(initialCam.pos);
    camera.up.copy(initialCam.up);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 2.6;
    controls.maxDistance = 28;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.target.set(0, 0, 0);

    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);

    // Shared geometries to keep draw overhead low
    const sphereGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 18 : 28, isSoftwareGl ? 14 : 22);
    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, isSoftwareGl ? 10 : 16);
    const wedgeGeo = new THREE.CylinderGeometry(0.18, 0.055, 1, 12);
    const orbitalLobeGeo = createOrbitalLobeGeometry(1.18, 0.36);
    const haloRingGeo = new THREE.TorusGeometry(0.66, 0.045, 12, 32);
    const chiralRingGeo = new THREE.TorusGeometry(0.58, 0.036, 10, 32);
    const atomMeshes: THREE.Mesh[] = [];

    // Camera transition state
    let camAnimActive = false;
    const camTargetPos = new THREE.Vector3();
    const camTargetUp = new THREE.Vector3(0, 1, 0);
    let lastTime = performance.now();

    // On-demand render scheduler with bounded afterDraw pacing for Software WebGL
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

    // Update 2D projected stereochemistry badges directly on DOM ref (zero React re-renders during drag)
    const updateProjectedLabels = () => {
      const overlay = labelsContainerRef.current;
      if (!overlay) return;
      const { molecule: mol, showChiral: chiralOn, showHydrogens: showH } = propsRef.current;
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      if (w <= 0 || h <= 0) return;

      const labels: ProjectedLabel[] = [];
      if (chiralOn) {
        for (const atom of mol.atoms) {
          if (!showH && atom.element === 'H') continue;
          if (atom.chiralLabel) {
            _proj.set(atom.x, atom.y, atom.z).project(camera);
            if (_proj.z < 1) {
              labels.push({
                id: `chiral-${atom.id}`,
                text: `(${atom.chiralLabel})`,
                kind: atom.chiralLabel === 'R' ? 'R' : 'S',
                x: ((_proj.x + 1) / 2) * w,
                y: ((-_proj.y + 1) / 2) * h - 22,
                visible: true,
              });
            }
          }
          if (atom.cipPriority) {
            _proj.set(atom.x, atom.y, atom.z).project(camera);
            if (_proj.z < 1) {
              labels.push({
                id: `cip-${atom.id}`,
                text: `${atom.cipPriority}`,
                kind: 'CIP',
                x: ((_proj.x + 1) / 2) * w + 14,
                y: ((-_proj.y + 1) / 2) * h - 14,
                visible: true,
              });
            }
          }
        }
      }

      // Sync DOM nodes efficiently
      overlay.innerHTML = '';
      for (const lbl of labels) {
        const el = document.createElement('div');
        el.style.position = 'absolute';
        el.style.left = `${Math.round(lbl.x)}px`;
        el.style.top = `${Math.round(lbl.y)}px`;
        el.style.transform = 'translate(-50%, -50%)';
        el.style.pointerEvents = 'none';
        el.className =
          lbl.kind === 'R'
            ? 'px-1.5 py-0.5 rounded bg-[#0D1322]/90 border border-[#34D399] text-[#34D399] font-mono text-[11px] font-bold leading-none'
            : lbl.kind === 'S'
              ? 'px-1.5 py-0.5 rounded bg-[#0D1322]/90 border border-[#FBBF24] text-[#FBBF24] font-mono text-[11px] font-bold leading-none'
              : 'w-5 h-5 rounded-full bg-[#19243B]/95 border border-[#38BDF8] text-[#F1F5F9] font-mono text-[10px] font-bold flex items-center justify-center leading-none';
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
            controls.target.set(0, 0, 0);
            camAnimActive = false;
          } else {
            const k = 1 - Math.exp(-8 * delta);
            camera.position.lerp(camTargetPos, k);
            camera.up.lerp(camTargetUp, k).normalize();
            controls.target.lerp(new THREE.Vector3(0, 0, 0), k);
            if (camera.position.distanceTo(camTargetPos) < 0.03) {
              camera.position.copy(camTargetPos);
              camera.up.copy(camTargetUp);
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
        if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.LineSegments) {
          // Only dispose non-shared geometries
          if (
            child.geometry !== sphereGeo &&
            child.geometry !== cylGeo &&
            child.geometry !== wedgeGeo &&
            child.geometry !== orbitalLobeGeo &&
            child.geometry !== haloRingGeo &&
            child.geometry !== chiralRingGeo
          ) {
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
        isMirrorClone?: boolean;
        xOffset?: number;
        selectedId?: number | null;
        showOrbitals: boolean;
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

      const atomById = new Map<number, Atom3D>();
      const visibleAtoms = mol.atoms.filter(
        (a) => opts.showHydrogens || a.element !== 'H',
      );
      for (const a of mol.atoms) atomById.set(a.id, a);

      // Material cache per CPK color inside this rebuild
      const atomMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
      const getAtomMat = (el: string) => {
        const key = `${el}-${opts.isMirrorClone ? 'm' : 'p'}`;
        if (!atomMatCache.has(key)) {
          const hex = getCpkColor(el);
          atomMatCache.set(
            key,
            new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(hex),
              roughness: el === 'C' ? 0.34 : 0.22,
              metalness: el === 'C' ? 0.12 : 0.08,
              clearcoat: 0.55,
              clearcoatRoughness: 0.2,
              transparent: Boolean(opts.isMirrorClone),
              opacity: opts.isMirrorClone ? 0.72 : 1.0,
            }),
          );
        }
        return atomMatCache.get(key)!;
      };

      // 1. Atoms
      for (const atom of visibleAtoms) {
        const radius = getAtomRadius(atom.element);
        const mesh = new THREE.Mesh(sphereGeo, getAtomMat(atom.element));
        mesh.position.set(atom.x, atom.y, atom.z);
        mesh.scale.setScalar(radius);
        mesh.userData = { atomId: atom.id, element: atom.element };
        subGroup.add(mesh);

        if (!opts.isMirrorClone) {
          atomMeshes.push(mesh);
        }

        // Selected atom cyan halo
        if (!opts.isMirrorClone && opts.selectedId === atom.id) {
          const haloMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.92,
          });
          const halo = new THREE.Mesh(haloRingGeo, haloMat);
          halo.position.set(atom.x, atom.y, atom.z);
          halo.scale.setScalar(radius / 0.44);
          halo.lookAt(camera.position);
          subGroup.add(halo);
        }

        // Ruler selection amber halo
        if (!opts.isMirrorClone && opts.rulerIds.includes(atom.id)) {
          const rMat = new THREE.MeshBasicMaterial({
            color: 0x2dd4bf,
            transparent: true,
            opacity: 0.9,
          });
          const ring = new THREE.Mesh(chiralRingGeo, rMat);
          ring.position.set(atom.x, atom.y, atom.z);
          ring.rotation.x = Math.PI / 2;
          subGroup.add(ring);
        }

        // Chiral center Emerald (R) / Amber (S) double rings
        if (!opts.isMirrorClone && opts.showChiral && atom.chiralLabel) {
          const color = atom.chiralLabel === 'R' ? 0x34d399 : 0xfbbf24;
          const cMat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.85,
          });
          const ring1 = new THREE.Mesh(chiralRingGeo, cMat);
          ring1.position.set(atom.x, atom.y, atom.z);
          const ring2 = new THREE.Mesh(chiralRingGeo, cMat);
          ring2.position.set(atom.x, atom.y, atom.z);
          ring2.rotation.x = Math.PI / 2;
          subGroup.add(ring1, ring2);
        }
      }

      // 2. Bonds (Single, Double, Triple, Wedge, Dash)
      const bondBaseMat = new THREE.MeshStandardMaterial({
        color: opts.isMirrorClone ? 0x94a3b8 : 0xcbd5e1,
        roughness: 0.3,
        metalness: 0.45,
        transparent: Boolean(opts.isMirrorClone),
        opacity: opts.isMirrorClone ? 0.65 : 1.0,
      });

      const addCylinderBetween = (
        p1: THREE.Vector3,
        p2: THREE.Vector3,
        radius: number,
        mat: THREE.Material,
      ) => {
        _vDir.subVectors(p2, p1);
        const len = _vDir.length();
        if (len < 0.01) return;
        _vMid.addVectors(p1, p2).multiplyScalar(0.5);
        const mesh = new THREE.Mesh(cylGeo, mat);
        mesh.position.copy(_vMid);
        mesh.scale.set(radius, len, radius);
        _quat.setFromUnitVectors(_vUp, _vDir.normalize());
        mesh.quaternion.copy(_quat);
        subGroup.add(mesh);
      };

      for (const bond of mol.bonds) {
        const a = atomById.get(bond.fromId);
        const b = atomById.get(bond.toId);
        if (!a || !b) continue;
        if (!opts.showHydrogens && (a.element === 'H' || b.element === 'H')) continue;

        _vA.set(a.x, a.y, a.z);
        _vB.set(b.x, b.y, b.z);
        _vDir.subVectors(_vB, _vA);
        const len = _vDir.length();
        if (len < 0.01) continue;
        _vDir.normalize();

        // Compute perpendicular offset vector for double/triple bonds
        const refAxis = Math.abs(_vDir.y) < 0.85 ? _vUp : new THREE.Vector3(1, 0, 0);
        _vOrtho1.crossVectors(_vDir, refAxis).normalize();
        _vOrtho2.crossVectors(_vDir, _vOrtho1).normalize();

        if (bond.order === 1 && bond.stereo === 'WEDGE' && !opts.isMirrorClone) {
          const wMesh = new THREE.Mesh(
            wedgeGeo,
            new THREE.MeshStandardMaterial({
              color: 0xe2e8f0,
              roughness: 0.25,
              metalness: 0.4,
            }),
          );
          _vMid.addVectors(_vA, _vB).multiplyScalar(0.5);
          wMesh.position.copy(_vMid);
          wMesh.scale.set(1, len * 0.88, 1);
          _quat.setFromUnitVectors(_vUp, _vDir);
          wMesh.quaternion.copy(_quat);
          subGroup.add(wMesh);
        } else if (bond.order === 1 && bond.stereo === 'DASH' && !opts.isMirrorClone) {
          const dashCount = 5;
          const dashMat = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.35,
            metalness: 0.3,
          });
          for (let i = 1; i <= dashCount; i++) {
            const t = i / (dashCount + 1);
            const disc = new THREE.Mesh(cylGeo, dashMat);
            disc.position.lerpVectors(_vA, _vB, t);
            const r = 0.07 + 0.09 * t;
            disc.scale.set(r, 0.055, r);
            _quat.setFromUnitVectors(_vUp, _vDir);
            disc.quaternion.copy(_quat);
            subGroup.add(disc);
          }
        } else if (bond.order === 1) {
          addCylinderBetween(_vA, _vB, 0.09, bondBaseMat);
        } else if (bond.order === 2) {
          const off = 0.11;
          const a1 = _vA.clone().addScaledVector(_vOrtho1, off);
          const b1 = _vB.clone().addScaledVector(_vOrtho1, off);
          const a2 = _vA.clone().addScaledVector(_vOrtho1, -off);
          const b2 = _vB.clone().addScaledVector(_vOrtho1, -off);
          addCylinderBetween(a1, b1, 0.068, bondBaseMat);
          addCylinderBetween(a2, b2, 0.068, bondBaseMat);
        } else if (bond.order === 3) {
          const off = 0.135;
          addCylinderBetween(_vA, _vB, 0.058, bondBaseMat);
          addCylinderBetween(
            _vA.clone().addScaledVector(_vOrtho1, off),
            _vB.clone().addScaledVector(_vOrtho1, off),
            0.055,
            bondBaseMat,
          );
          addCylinderBetween(
            _vA.clone().addScaledVector(_vOrtho1, -off),
            _vB.clone().addScaledVector(_vOrtho1, -off),
            0.055,
            bondBaseMat,
          );
        }
      }

      // 3. Glowing 3D Orbitals Layer (pi-lobes on sp2/sp, subtle halo on sp3)
      if (opts.showOrbitals && !opts.isMirrorClone) {
        const posLobeMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.45,
          roughness: 0.15,
          metalness: 0.05,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const negLobeMat = new THREE.MeshPhysicalMaterial({
          color: 0xa78bfa,
          emissive: 0x7c3aed,
          emissiveIntensity: 0.42,
          roughness: 0.15,
          metalness: 0.05,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const sp3HaloMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.1,
          depthWrite: false,
          wireframe: false,
        });

        const addDumbbell = (origin: THREE.Vector3, axisDir: THREE.Vector3) => {
          const dir = axisDir.clone().normalize();
          const posMesh = new THREE.Mesh(orbitalLobeGeo, posLobeMat);
          posMesh.position.copy(origin);
          posMesh.quaternion.setFromUnitVectors(_vUp, dir);
          posMesh.renderOrder = 5;

          const negMesh = new THREE.Mesh(orbitalLobeGeo, negLobeMat);
          negMesh.position.copy(origin);
          negMesh.quaternion.setFromUnitVectors(_vUp, dir.clone().negate());
          negMesh.renderOrder = 5;

          subGroup.add(posMesh, negMesh);
        };

        for (const atom of visibleAtoms) {
          if (atom.element === 'H') continue;
          const adjAtoms = mol.bonds
            .filter((b) => b.fromId === atom.id || b.toId === atom.id)
            .map((b) =>
              atomById.get(b.fromId === atom.id ? b.toId : b.fromId),
            )
            .filter((n): n is Atom3D => Boolean(n));

          const origin = new THREE.Vector3(atom.x, atom.y, atom.z);

          if (atom.hybridization === 'SP2' && adjAtoms.length >= 1) {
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
              const ref = Math.abs(v1.z) < 0.8 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
              normal = new THREE.Vector3().crossVectors(v1, ref).normalize();
            }
            addDumbbell(origin, normal);
          } else if (atom.hybridization === 'SP' && adjAtoms.length >= 1) {
            const bondAxis = new THREE.Vector3(
              adjAtoms[0].x - atom.x,
              adjAtoms[0].y - atom.y,
              adjAtoms[0].z - atom.z,
            ).normalize();
            const ref = Math.abs(bondAxis.y) < 0.85 ? _vUp : new THREE.Vector3(1, 0, 0);
            const perp1 = new THREE.Vector3().crossVectors(bondAxis, ref).normalize();
            const perp2 = new THREE.Vector3().crossVectors(bondAxis, perp1).normalize();
            addDumbbell(origin, perp1);
            addDumbbell(origin, perp2);
          } else if (atom.hybridization === 'SP3' && atom.element === 'C') {
            const halo = new THREE.Mesh(sphereGeo, sp3HaloMat);
            halo.position.copy(origin);
            halo.scale.setScalar(0.74);
            halo.renderOrder = 3;
            subGroup.add(halo);
          }
        }
      }

      // 4. Symmetry Mirror Plane (sigma) Layer
      if (opts.showSymmetry && !opts.isMirrorClone) {
        const planes =
          mol.symmetryPlanes && mol.symmetryPlanes.length > 0
            ? mol.symmetryPlanes
            : [{ center: [0, 0, 0] as [number, number, number], normal: [1, 0, 0] as [number, number, number], label: 'σ Reference Plane' }];

        for (const sp of planes) {
          const planeGeo = new THREE.PlaneGeometry(5.6, 5.6);
          const planeMat = new THREE.MeshPhysicalMaterial({
            color: 0x2dd4bf,
            emissive: 0x14b8a6,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.16,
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

          // Crisp teal frame around mirror plane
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

        // Render trigonal planar disks for sp2 carbons (showing 120 deg flat coplanar geometry)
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

          const diskGeo = new THREE.CircleGeometry(1.55, 36);
          const diskMat = new THREE.MeshBasicMaterial({
            color: 0x8165ff,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const disk = new THREE.Mesh(diskGeo, diskMat);
          disk.position.set(atom.x, atom.y, atom.z);
          disk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
          disk.renderOrder = 3;

          const borderGeo = new THREE.RingGeometry(1.52, 1.56, 40);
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

        // Render luminous E/Z dividing axis plane along C=C double bonds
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

        // Render two orthogonal tetrahedral planes for focal sp3 carbon (selected or first chiral or first sp3)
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
              const pGeo = new THREE.PlaneGeometry(2.6, 2.6);
              const pMat = new THREE.MeshBasicMaterial({
                color: hex,
                transparent: true,
                opacity: 0.13,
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

        // Render linear 180° axis guide for sp carbons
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
        selectedAtomId: selId,
        showOrbitals: orb,
        showHybridPlanes: hybPlanes,
        showChiral: chi,
        showSymmetry: sym,
        showHydrogens: hyd,
        rulerAtomIds: rIds,
        mirrorOverlay: mOv,
      } = propsRef.current;

      if (mOv?.enabled) {
        const sep = (1 - mOv.superimposeFactor) * 2.4;
        // Original shifted left
        buildMoleculeMeshes(moleculeGroup, mol, {
          xOffset: -sep,
          selectedId: selId,
          showOrbitals: false,
          showHybridPlanes: false,
          showChiral: chi,
          showSymmetry: false,
          showHydrogens: hyd,
          rulerIds: [],
        });
        // Mirror image shifted right (x -> -x)
        const mirroredMol: Molecule3D = {
          ...mol,
          atoms: mol.atoms.map((a) => ({ ...a, x: -a.x })),
        };
        buildMoleculeMeshes(moleculeGroup, mirroredMol, {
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

        // Central mirror plane between them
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
          selectedId: selId,
          showOrbitals: orb,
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
      // Compute comfortable camera distance based on molecule bounding radius
      const mol = propsRef.current.molecule;
      let maxR = 2.2;
      for (const a of mol.atoms) {
        const r = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
        if (r > maxR) maxR = r;
      }
      const dist = Math.min(20, Math.max(6.8, maxR * 3.1));
      const target = computeCameraPositionForPlane(plane, dist);
      camTargetPos.copy(target.pos);
      camTargetUp.copy(target.up);
      camAnimActive = true;
      requestRender();
    };

    controls.addEventListener('change', () => {
      if (!isUpdatingControls) requestRender();
    });
    controls.addEventListener('start', () => {
      camAnimActive = false;
    });

    // Pointer click raycasting (distinguishing short click from orbit drag)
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
      if (distSq > 25) return; // Was an orbit drag, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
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
      camera.aspect = nw / nh;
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

    rebuildScene();
    animateToPlane(viewPlane);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(syncTimerId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroupChildren(moleculeGroup);
      sphereGeo.dispose();
      cylGeo.dispose();
      wedgeGeo.dispose();
      orbitalLobeGeo.dispose();
      haloRingGeo.dispose();
      chiralRingGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      ringMat.dispose();
      xLineGeo.dispose();
      zLineGeo.dispose();
      axisLineMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  // Rebuild meshes when molecule or visual layer toggles change
  useEffect(() => {
    engineRef.current?.rebuildScene();
  }, [
    molecule,
    selectedAtomId,
    showOrbitals,
    showHybridPlanes,
    showChiral,
    showSymmetry,
    showHydrogens,
    rulerAtomIds,
    mirrorOverlay?.enabled,
    mirrorOverlay?.superimposeFactor,
  ]);

  // Animate camera smoothly on viewing plane preset or reset change
  useEffect(() => {
    engineRef.current?.animateToPlane(viewPlane);
  }, [viewPlane, resetTrigger, molecule.id]);

  // Drag-and-drop builder fragment onto 3D viewport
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
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full h-full overflow-hidden bg-[#070B14] select-none ${
        isDragOver ? 'ring-2 ring-inset ring-[#38BDF8]' : ''
      } ${compact ? 'min-h-[240px]' : 'min-h-[340px]'}`}
    >
      {/* Dedicated isolated WebGL mount node */}
      <div
        ref={canvasMountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Projected razor-sharp 2D (R)/(S) & CIP 1-4 badge layer */}
      <div
        ref={labelsContainerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      />

      {/* Drop target indicator */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-dashed border-[#38BDF8]/80 bg-[#0D1322]/45 flex items-center justify-center z-20">
          <span className="px-3 py-1.5 rounded-lg bg-[#0D1322] border border-[#38BDF8] text-xs font-medium text-[#38BDF8]">
            Release to snap fragment onto atom
          </span>
        </div>
      )}

      {/* WebGL fallback notice */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070B14] text-center p-6 z-20">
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
