import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  computeOverlapState,
  getEffectivePhasePattern,
  type MoEnergyLevel,
  type MoMoleculeSystem,
  type MoOrbitalAxis,
} from '../chemistry/moTheory';

export type MoCameraPreset = 'iso' | 'side' | 'endon';

export interface MoViewport3DProps {
  system: MoMoleculeSystem;
  level: MoEnergyLevel;
  overlapProgress: number; // 0..1
  invertPhase: boolean;
  showNodalPlanes: boolean;
  showSkeleton: boolean;
  showDualPi: boolean;
  cameraPreset: MoCameraPreset;
  cameraResetTrigger: number;
}

const POS_COLOR = 0x38bdf8; // Cyan (+)
const POS_EMISSIVE = 0x0284c7;
const NEG_COLOR = 0xa78bfa; // Violet (-)
const NEG_EMISSIVE = 0x6d28d9;
const NODE_INTER_COLOR = 0xfb7185; // Coral interatomic nodal plane
const NODE_MOL_COLOR = 0x2dd4bf; // Teal molecular nodal plane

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
 * Smooth teardrop LatheGeometry orbital lobe extending from y=0 (nucleus) to y=length.
 */
function createTeardropLobeGeometry(length: number, maxRadius: number): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * length;
    const r = Math.pow(Math.sin(Math.PI * t), 0.72) * Math.pow(Math.max(0.0001, t), 0.42) * maxRadius;
    points.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  return new THREE.LatheGeometry(points, 24);
}

/**
 * Creates a crisp circular phase badge texture ('+' cyan or '-' violet) for 3D sprites.
 */
function createPhaseSpriteTexture(sign: 1 | -1): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 34, 0, Math.PI * 2);
    ctx.fillStyle = sign === 1 ? 'rgba(7, 11, 20, 0.82)' : 'rgba(7, 11, 20, 0.82)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = sign === 1 ? '#38BDF8' : '#A78BFA';
    ctx.stroke();

    ctx.fillStyle = sign === 1 ? '#7DD3FC' : '#DDD6FE';
    ctx.font = 'bold 46px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sign === 1 ? '+' : '−', size / 2, size / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function disposeGroupChildren(root: THREE.Object3D): void {
  while (root.children.length > 0) {
    const child = root.children[0];
    root.remove(child);
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sprite = obj as THREE.Sprite;
        sprite.material?.dispose();
      }
    });
  }
}

function getCameraTargetForPreset(preset: MoCameraPreset, isWideSystem: boolean): THREE.Vector3 {
  const scale = isWideSystem ? 1.38 : 1.0;
  switch (preset) {
    case 'side':
      return new THREE.Vector3(0, 0.25, 5.2 * scale);
    case 'endon':
      return new THREE.Vector3(5.3 * scale, 0.45, 0.55);
    case 'iso':
    default:
      return new THREE.Vector3(2.15 * scale, 1.85 * scale, 4.35 * scale);
  }
}

export const MoViewport3D: React.FC<MoViewport3DProps> = ({
  system,
  level,
  overlapProgress,
  invertPhase,
  showNodalPlanes,
  showSkeleton,
  showDualPi,
  cameraPreset,
  cameraResetTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({
    system,
    level,
    overlapProgress,
    invertPhase,
    showNodalPlanes,
    showSkeleton,
    showDualPi,
    cameraPreset,
  });
  propsRef.current = {
    system,
    level,
    overlapProgress,
    invertPhase,
    showNodalPlanes,
    showSkeleton,
    showDualPi,
    cameraPreset,
  };

  const sceneApiRef = useRef<{
    rebuildScene: () => void;
    applyCameraPreset: (preset: MoCameraPreset, isWide: boolean) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const mount = canvasMountRef.current;
    const container = containerRef.current;
    if (!mount || !container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const initW = Math.max(280, container.clientWidth || 640);
    const initH = Math.max(240, container.clientHeight || 420);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = false;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);

    // Studio PBR environment reflection for crisp atoms & glossy translucent lobes
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
    const initPos = getCameraTargetForPreset(
      propsRef.current.cameraPreset,
      propsRef.current.system.id === 'butadiene',
    );
    camera.position.copy(initPos);
    camera.lookAt(0, 0, 0);

    // Deliberate warm/cool spectroscopic lab lighting
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.0);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-6, -3, -5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xa78bfa, 0.55);
    fillLight.position.set(-3, 5, 4);
    scene.add(fillLight);

    // Subtle scientific calibration base ring (below molecule so it never interferes)
    const stageGroup = new THREE.Group();
    const outerRingGeo = new THREE.RingGeometry(2.55, 2.58, 64);
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.position.y = -1.75;
    stageGroup.add(outerRing);

    const innerRingGeo = new THREE.RingGeometry(1.35, 1.375, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = -1.75;
    stageGroup.add(innerRing);

    // Subtle bond-axis hairline
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.2, 0, 0),
      new THREE.Vector3(3.2, 0, 0),
    ]);
    const axisMat = new THREE.LineBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.35,
    });
    const axisLine = new THREE.Line(axisGeo, axisMat);
    stageGroup.add(axisLine);
    scene.add(stageGroup);

    // Dynamic orbital + molecule root
    const moRoot = new THREE.Group();
    scene.add(moRoot);

    // Shared sprite textures disposed on unmount
    const plusTex = createPhaseSpriteTexture(1);
    const minusTex = createPhaseSpriteTexture(-1);

    // OrbitControls with damping (re-entrancy guarded!)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.target.set(0, 0, 0);

    let disposed = false;
    let needsRender = true;
    let rafId: number | null = null;
    let syncTimerId: number | null = null;
    let isUpdatingControls = false;

    const afterDraw = (callback: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(callback);
        return;
      }
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const startedAt = performance.now();
          const poll = () => {
            syncTimerId = null;
            if (disposed) {
              gl.deleteSync(sync);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (
              status === gl.ALREADY_SIGNALED ||
              status === gl.CONDITION_SATISFIED ||
              status === gl.WAIT_FAILED ||
              performance.now() - startedAt >= 150
            ) {
              gl.deleteSync(sync);
              rafId = requestAnimationFrame(callback);
            } else {
              syncTimerId = window.setTimeout(poll, 16);
            }
          };
          syncTimerId = window.setTimeout(poll, 16);
          return;
        }
      }
      syncTimerId = window.setTimeout(() => {
        syncTimerId = null;
        if (!disposed) rafId = requestAnimationFrame(callback);
      }, 24);
    };

    const renderFrame = () => {
      rafId = null;
      syncTimerId = null;
      if (disposed) return;
      isUpdatingControls = true;
      const moved = controls.update();
      isUpdatingControls = false;
      renderer.render(scene, camera);
      if (needsRender || moved) {
        needsRender = false;
        afterDraw(renderFrame);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      needsRender = true;
      if (rafId === null && syncTimerId === null) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    controls.addEventListener('change', () => {
      if (!isUpdatingControls) {
        requestRender();
      }
    });

    const createPhaseMaterial = (phase: 1 | -1, opacity: number, emissiveBoost = 1) =>
      new THREE.MeshStandardMaterial({
        color: phase === 1 ? POS_COLOR : NEG_COLOR,
        emissive: phase === 1 ? POS_EMISSIVE : NEG_EMISSIVE,
        emissiveIntensity: 0.36 * emissiveBoost,
        roughness: 0.22,
        metalness: 0.08,
        transparent: true,
        opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

    const addPhaseSprite = (pos: THREE.Vector3, sign: 1 | -1, scale = 0.34, opacity = 0.92) => {
      const mat = new THREE.SpriteMaterial({
        map: sign === 1 ? plusTex : minusTex,
        transparent: true,
        opacity,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(pos);
      sprite.scale.set(scale, scale, 1);
      sprite.renderOrder = 20;
      moRoot.add(sprite);
    };

    const buildFramedPlane = (
      width: number,
      height: number,
      colorHex: number,
      fillOpacity: number,
      lineOpacity: number,
      position: THREE.Vector3,
      rotation: THREE.Euler,
    ) => {
      const planeGroup = new THREE.Group();
      planeGroup.position.copy(position);
      planeGroup.rotation.copy(rotation);

      const pGeo = new THREE.PlaneGeometry(width, height);
      const pMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: fillOpacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.renderOrder = 2;
      planeGroup.add(mesh);

      const edgesGeo = new THREE.EdgesGeometry(pGeo);
      const edgesMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: lineOpacity,
      });
      const border = new THREE.LineSegments(edgesGeo, edgesMat);
      border.renderOrder = 3;
      planeGroup.add(border);

      // Subtle dashed center crosshair on nodal plane
      const hw = width * 0.44;
      const hh = height * 0.44;
      const crossGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-hw, 0, 0),
        new THREE.Vector3(hw, 0, 0),
        new THREE.Vector3(0, -hh, 0),
        new THREE.Vector3(0, hh, 0),
      ]);
      const crossMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: lineOpacity * 0.45,
      });
      const cross = new THREE.LineSegments(crossGeo, crossMat);
      cross.renderOrder = 3;
      planeGroup.add(cross);

      moRoot.add(planeGroup);
    };

    const renderPiManifold = (
      carbonPositions: THREE.Vector3[],
      phases: Array<1 | -1>,
      weights: number[],
      axis: MoOrbitalAxis,
      isAntibonding: boolean,
      overlap: ReturnType<typeof computeOverlapState>,
      opacityScale: number,
      showBadges: boolean,
    ) => {
      const lobeLen = 1.48;
      const lobeRad = 0.56;
      const isY = axis === 'y';

      for (let i = 0; i < carbonPositions.length; i++) {
        const cPos = carbonPositions[i];
        const phase = phases[i] ?? 1;
        const amp = weights[i] ?? 1;
        const scaledLen = lobeLen * (0.78 + 0.22 * amp);
        const scaledRad = lobeRad * (0.74 + 0.26 * amp);

        // Subtle outward bend away from interatomic node in antibonding states
        let tilt = 0;
        if (overlap.antibondingRepulsionRad > 0 && carbonPositions.length === 2) {
          tilt = i === 0 ? overlap.antibondingRepulsionRad : -overlap.antibondingRepulsionRad;
        }

        // Upper (+axis) lobe
        const upperGeo = createTeardropLobeGeometry(scaledLen, scaledRad);
        const upperMat = createPhaseMaterial(phase, 0.72 * opacityScale);
        const upperMesh = new THREE.Mesh(upperGeo, upperMat);
        upperMesh.position.copy(cPos);
        if (isY) {
          upperMesh.rotation.set(0, 0, tilt);
        } else {
          upperMesh.rotation.set(Math.PI / 2, 0, -tilt);
        }
        upperMesh.renderOrder = 6;
        moRoot.add(upperMesh);

        // Inner volumetric core for rich spectroscopic depth
        const upperCoreGeo = createTeardropLobeGeometry(scaledLen * 0.76, scaledRad * 0.54);
        const upperCoreMat = createPhaseMaterial(phase, 0.34 * opacityScale, 1.45);
        const upperCore = new THREE.Mesh(upperCoreGeo, upperCoreMat);
        upperCore.position.copy(cPos);
        upperCore.rotation.copy(upperMesh.rotation);
        upperCore.renderOrder = 5;
        moRoot.add(upperCore);

        // Lower (-axis) lobe (always opposite phase of upper lobe in a 2p orbital)
        const lowerPhase: 1 | -1 = phase === 1 ? -1 : 1;
        const lowerGeo = createTeardropLobeGeometry(scaledLen, scaledRad);
        const lowerMat = createPhaseMaterial(lowerPhase, 0.72 * opacityScale);
        const lowerMesh = new THREE.Mesh(lowerGeo, lowerMat);
        lowerMesh.position.copy(cPos);
        if (isY) {
          lowerMesh.rotation.set(Math.PI, 0, -tilt);
        } else {
          lowerMesh.rotation.set(-Math.PI / 2, 0, tilt);
        }
        lowerMesh.renderOrder = 6;
        moRoot.add(lowerMesh);

        const lowerCoreGeo = createTeardropLobeGeometry(scaledLen * 0.76, scaledRad * 0.54);
        const lowerCoreMat = createPhaseMaterial(lowerPhase, 0.34 * opacityScale, 1.45);
        const lowerCore = new THREE.Mesh(lowerCoreGeo, lowerCoreMat);
        lowerCore.position.copy(cPos);
        lowerCore.rotation.copy(lowerMesh.rotation);
        lowerCore.renderOrder = 5;
        moRoot.add(lowerCore);

        if (showBadges) {
          const offsetMag = scaledLen * 0.78;
          const upBadgePos = cPos
            .clone()
            .add(isY ? new THREE.Vector3(-Math.sin(tilt) * offsetMag, Math.cos(tilt) * offsetMag, 0.14) : new THREE.Vector3(0, 0.14, offsetMag));
          const downBadgePos = cPos
            .clone()
            .add(isY ? new THREE.Vector3(-Math.sin(tilt) * offsetMag, -Math.cos(tilt) * offsetMag, 0.14) : new THREE.Vector3(0, -0.14, -offsetMag));
          addPhaseSprite(upBadgePos, phase, 0.33, 0.94);
          addPhaseSprite(downBadgePos, lowerPhase, 0.33, 0.94);
        }
      }

      // Constructive side-on merge bridges between adjacent in-phase carbons
      const bridgeStrength = isAntibonding
        ? 0
        : Math.max(0, Math.min(1, (overlap.progress - 0.25) / 0.75));

      if (bridgeStrength > 0.02 || (!isAntibonding && carbonPositions.length > 2)) {
        for (let i = 0; i < carbonPositions.length - 1; i++) {
          if (phases[i] !== phases[i + 1]) continue;
          const effectiveBridge = Math.max(0, Math.min(1, (overlap.progress - 0.25) / 0.75));
          if (effectiveBridge <= 0.02) continue;

          const pA = carbonPositions[i];
          const pB = carbonPositions[i + 1];
          const mid = pA.clone().add(pB).multiplyScalar(0.5);
          const dist = pA.distanceTo(pB);
          const dir = pB.clone().sub(pA).normalize();
          const upPhase = phases[i];
          const downPhase: 1 | -1 = upPhase === 1 ? -1 : 1;

          const buildCloudBridge = (sign: 1 | -1, offsetVec: THREE.Vector3) => {
            const bridgeGeo = new THREE.CapsuleGeometry(0.36, Math.max(0.15, dist * 0.65), 10, 18);
            // Align capsule Y-axis along C-C direction vector
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            const bridgeMat = createPhaseMaterial(
              sign,
              0.46 * effectiveBridge * opacityScale,
              1.35,
            );
            const mesh = new THREE.Mesh(bridgeGeo, bridgeMat);
            mesh.position.copy(mid).add(offsetVec);
            mesh.quaternion.copy(q);
            mesh.renderOrder = 7;
            moRoot.add(mesh);
          };

          const shift = 0.86;
          if (isY) {
            buildCloudBridge(upPhase, new THREE.Vector3(0, shift, 0));
            buildCloudBridge(downPhase, new THREE.Vector3(0, -shift, 0));
          } else {
            buildCloudBridge(upPhase, new THREE.Vector3(0, 0, shift));
            buildCloudBridge(downPhase, new THREE.Vector3(0, 0, -shift));
          }
        }
      }
    };

    const rebuildScene = () => {
      disposeGroupChildren(moRoot);
      const {
        system: sys,
        level: lvl,
        overlapProgress: prog,
        invertPhase: inv,
        showNodalPlanes: showNodes,
        showSkeleton: showSkel,
        showDualPi: dualPi,
      } = propsRef.current;

      const overlap = computeOverlapState(prog, lvl.isAntibonding, lvl.interatomicNodes > 0);
      const phases = getEffectivePhasePattern(lvl, inv);

      // Compute shifted atom positions based on AO -> MO separation factor
      const atomMap = new Map<string, THREE.Vector3>();
      const carbonPositions: THREE.Vector3[] = [];
      const sepDelta = overlap.separationFactor - 1.0; // 0 at equilibrium, +0.85 at fully separated

      for (const atom of sys.atoms) {
        const shiftX = atom.separationDir * sepDelta * 0.92;
        const pos = new THREE.Vector3(
          atom.position[0] + shiftX,
          atom.position[1],
          atom.position[2],
        );
        atomMap.set(atom.id, pos);
        if (atom.carbonIndex !== undefined) {
          carbonPositions[atom.carbonIndex] = pos;
        }
      }

      // 1. Atomic & Bond Skeleton
      if (showSkel) {
        const cGeo = new THREE.SphereGeometry(0.24, 24, 20);
        const hGeo = new THREE.SphereGeometry(0.15, 18, 16);
        const cMat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          roughness: 0.28,
          metalness: 0.22,
        });
        const hMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.25,
          metalness: 0.12,
        });

        for (const atom of sys.atoms) {
          const pos = atomMap.get(atom.id)!;
          const mesh = new THREE.Mesh(atom.element === 'C' ? cGeo.clone() : hGeo.clone(), atom.element === 'C' ? cMat.clone() : hMat.clone());
          mesh.position.copy(pos);
          mesh.renderOrder = 10;
          moRoot.add(mesh);
        }
        cGeo.dispose();
        hGeo.dispose();
        cMat.dispose();
        hMat.dispose();

        // Bonds
        const bondMat = new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          roughness: 0.35,
          metalness: 0.25,
          transparent: true,
          opacity: 0.92,
        });

        for (const bond of sys.bonds) {
          const pA = atomMap.get(bond.from);
          const pB = atomMap.get(bond.to);
          if (!pA || !pB) continue;

          const isCC = bond.from.startsWith('C') && bond.to.startsWith('C');
          // Fade C-C rod slightly when showing completely separated atomic orbitals
          const bondOpacity = isCC ? 0.22 + 0.72 * prog : 0.88;
          const dir = pB.clone().sub(pA);
          const len = dir.length();
          const mid = pA.clone().add(pB).multiplyScalar(0.5);
          const quat = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.clone().normalize(),
          );

          const offsets: THREE.Vector3[] =
            bond.order === 1
              ? [new THREE.Vector3(0, 0, 0)]
              : bond.order === 2
                ? [new THREE.Vector3(0, 0.065, 0), new THREE.Vector3(0, -0.065, 0)]
                : [
                    new THREE.Vector3(0, 0, 0),
                    new THREE.Vector3(0, 0.095, 0),
                    new THREE.Vector3(0, -0.095, 0),
                  ];

          for (const off of offsets) {
            const cylGeo = new THREE.CylinderGeometry(
              bond.order === 1 ? 0.062 : 0.044,
              bond.order === 1 ? 0.062 : 0.044,
              len,
              14,
            );
            const mat = bondMat.clone();
            mat.opacity = bondOpacity;
            const cyl = new THREE.Mesh(cylGeo, mat);
            cyl.position.copy(mid).add(off);
            cyl.quaternion.copy(quat);
            cyl.renderOrder = 9;
            moRoot.add(cyl);
          }
        }
        bondMat.dispose();
      }

      // 2. Orbital Lobes (Sigma head-on OR Pi side-on)
      if (lvl.axis === 'x') {
        // Head-on sp2-sp2 or sp-sp Sigma / Sigma* orbitals
        const c1 = carbonPositions[0];
        const c2 = carbonPositions[1];
        if (c1 && c2) {
          const p1 = phases[0];
          const p2 = phases[1];
          const majorLen = lvl.isAntibonding ? 1.18 - 0.14 * prog : 1.32;
          const majorRad = lvl.isAntibonding ? 0.56 : 0.62;
          const minorLen = 0.62;
          const minorRad = 0.34;

          // C1 Major lobe pointing +X (toward C2)
          const c1MajorGeo = createTeardropLobeGeometry(majorLen, majorRad);
          const c1Major = new THREE.Mesh(c1MajorGeo, createPhaseMaterial(p1, 0.72));
          c1Major.position.copy(c1);
          c1Major.rotation.set(0, 0, -Math.PI / 2);
          c1Major.renderOrder = 6;
          moRoot.add(c1Major);

          // C1 Minor back-lobe pointing -X (opposite phase of C1 major lobe!)
          const c1MinorPhase: 1 | -1 = p1 === 1 ? -1 : 1;
          const c1MinorGeo = createTeardropLobeGeometry(minorLen, minorRad);
          const c1Minor = new THREE.Mesh(c1MinorGeo, createPhaseMaterial(c1MinorPhase, 0.56));
          c1Minor.position.copy(c1);
          c1Minor.rotation.set(0, 0, Math.PI / 2);
          c1Minor.renderOrder = 6;
          moRoot.add(c1Minor);

          // C2 Major lobe pointing -X (toward C1)
          const c2MajorGeo = createTeardropLobeGeometry(majorLen, majorRad);
          const c2Major = new THREE.Mesh(c2MajorGeo, createPhaseMaterial(p2, 0.72));
          c2Major.position.copy(c2);
          c2Major.rotation.set(0, 0, Math.PI / 2);
          c2Major.renderOrder = 6;
          moRoot.add(c2Major);

          // C2 Minor back-lobe pointing +X
          const c2MinorPhase: 1 | -1 = p2 === 1 ? -1 : 1;
          const c2MinorGeo = createTeardropLobeGeometry(minorLen, minorRad);
          const c2Minor = new THREE.Mesh(c2MinorGeo, createPhaseMaterial(c2MinorPhase, 0.56));
          c2Minor.position.copy(c2);
          c2Minor.rotation.set(0, 0, -Math.PI / 2);
          c2Minor.renderOrder = 6;
          moRoot.add(c2Minor);

          // Constructive axial sigma electron-density core between nuclei
          if (!lvl.isAntibonding && overlap.constructiveBridgeOpacity > 0.02) {
            const mid = c1.clone().add(c2).multiplyScalar(0.5);
            const dist = c1.distanceTo(c2);
            const coreGeo = new THREE.SphereGeometry(0.62, 26, 20);
            coreGeo.scale(Math.max(1.2, dist * 0.92), 0.78, 0.78);
            const coreMat = createPhaseMaterial(p1, 0.45 * overlap.constructiveBridgeOpacity, 1.5);
            const coreMesh = new THREE.Mesh(coreGeo, coreMat);
            coreMesh.position.copy(mid);
            coreMesh.renderOrder = 7;
            moRoot.add(coreMesh);
          }

          // Phase sign badges for sigma lobes
          addPhaseSprite(c1.clone().add(new THREE.Vector3(majorLen * 0.48, 0.46, 0.2)), p1, 0.34, 0.95);
          addPhaseSprite(c2.clone().add(new THREE.Vector3(-majorLen * 0.48, 0.46, 0.2)), p2, 0.34, 0.95);
        }
      } else {
        // Side-on Pi / Pi* lobes
        renderPiManifold(
          carbonPositions,
          phases,
          lvl.amplitudeWeights,
          lvl.axis,
          lvl.isAntibonding,
          overlap,
          1.0,
          true,
        );

        // Ethyne orthogonal 90° dual-pi overlay (pi_y + pi_z simultaneously!)
        if (sys.supportsDualPiOverlay && dualPi) {
          const companionAxis: MoOrbitalAxis = lvl.axis === 'y' ? 'z' : 'y';
          renderPiManifold(
            carbonPositions,
            phases,
            lvl.amplitudeWeights,
            companionAxis,
            lvl.isAntibonding,
            overlap,
            0.52,
            false,
          );
        }
      }

      // 3. Nodal Planes (Interatomic coral planes + Molecular teal plane)
      if (showNodes) {
        const isWide = sys.id === 'butadiene';
        // Interatomic nodal planes perpendicular to the C-C X-axis
        for (const xNode of lvl.nodalPlaneX) {
          const shiftedX = xNode * overlap.separationFactor;
          buildFramedPlane(
            2.9,
            3.35,
            NODE_INTER_COLOR,
            0.16 * overlap.interatomicNodeOpacity,
            0.78 * overlap.interatomicNodeOpacity,
            new THREE.Vector3(shiftedX, 0, 0),
            new THREE.Euler(0, Math.PI / 2, 0),
          );
        }

        // Molecular nodal plane (XZ for pi_y, XY for pi_z)
        if (lvl.hasMolecularNodalPlane) {
          const planeW = isWide ? 6.4 : 4.2;
          const planeD = 2.75;
          if (lvl.axis === 'y') {
            buildFramedPlane(
              planeW,
              planeD,
              NODE_MOL_COLOR,
              0.09,
              0.42,
              new THREE.Vector3(0, 0, 0),
              new THREE.Euler(Math.PI / 2, 0, 0),
            );
          } else if (lvl.axis === 'z') {
            buildFramedPlane(
              planeW,
              planeD,
              NODE_MOL_COLOR,
              0.09,
              0.42,
              new THREE.Vector3(0, 0, 0),
              new THREE.Euler(0, 0, 0),
            );
          }
        }
      }

      requestRender();
    };

    const applyCameraPreset = (preset: MoCameraPreset, isWide: boolean) => {
      const targetPos = getCameraTargetForPreset(preset, isWide);
      camera.position.copy(targetPos);
      controls.target.set(0, 0, 0);
      isUpdatingControls = true;
      controls.update();
      isUpdatingControls = false;
      requestRender();
    };

    sceneApiRef.current = { rebuildScene, applyCameraPreset, requestRender };

    // Initial build & render
    rebuildScene();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(240, Math.floor(entry.contentRect.width));
      const h = Math.max(220, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      sceneApiRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (syncTimerId !== null) clearTimeout(syncTimerId);
      resizeObserver.disconnect();
      controls.dispose();
      disposeGroupChildren(moRoot);
      disposeGroupChildren(stageGroup);
      plusTex.dispose();
      minusTex.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild 3D meshes whenever orbital parameters change
  useEffect(() => {
    sceneApiRef.current?.rebuildScene();
  }, [system, level, overlapProgress, invertPhase, showNodalPlanes, showSkeleton, showDualPi]);

  // Move camera cleanly when preset, system width, or reset trigger changes
  useEffect(() => {
    sceneApiRef.current?.applyCameraPreset(cameraPreset, system.id === 'butadiene');
  }, [cameraPreset, system.id, cameraResetTrigger]);

  return (
    <div
      ref={containerRef}
      data-testid="mo-viewport-3d"
      data-system={system.id}
      data-level={level.id}
      data-phase-inverted={invertPhase ? 'true' : 'false'}
      data-dual-pi={showDualPi ? 'true' : 'false'}
      className="relative w-full h-[390px] sm:h-[430px] rounded-2xl overflow-hidden bg-[#070B14] border border-[#283757]"
    >
      {/* Isolated WebGL canvas mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#070B14] text-[#F1F5F9]">
          <p className="font-display text-sm font-bold text-[#38BDF8]">
            WebGL 3D Orbital Canvas Unavailable
          </p>
          <p className="text-xs text-[#94A3B8] mt-1 max-w-xs">
            Your browser graphics context could not initialize WebGL. Use the interactive MO Energy Diagram to inspect orbital levels.
          </p>
        </div>
      )}
    </div>
  );
};
