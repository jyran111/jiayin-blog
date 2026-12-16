import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type FaceMaterialPreset = 'pbr' | 'hologram' | 'chrome' | 'cyber';
export type CameraAnglePreset = 'front' | 'left45' | 'right45' | 'top' | 'closeup';
export type ExpressionPreset = 'neutral' | 'smile' | 'curious' | 'wink';

export const ANGLE_PRESETS: Record<
  CameraAnglePreset,
  { yaw: number; pitch: number; distance: number; label: string }
> = {
  front: { yaw: 0, pitch: 0.02, distance: 3.15, label: '正视' },
  left45: { yaw: -Math.PI / 4, pitch: 0.02, distance: 3.2, label: '左 45°' },
  right45: { yaw: Math.PI / 4, pitch: 0.02, distance: 3.2, label: '右 45°' },
  top: { yaw: 0.15, pitch: 0.42, distance: 3.35, label: '俯视' },
  closeup: { yaw: 0, pitch: 0.02, distance: 2.3, label: '特写' },
};

export const EXPRESSION_TARGETS: Record<ExpressionPreset, Record<string, number>> = {
  neutral: {
    mouthSmile_L: 0.14,
    mouthSmile_R: 0.14,
    browInnerUp: 0.06,
  },
  smile: {
    mouthSmile_L: 0.76,
    mouthSmile_R: 0.76,
    cheekSquint_L: 0.46,
    cheekSquint_R: 0.46,
    eyeSquint_L: 0.24,
    eyeSquint_R: 0.24,
    browOuterUp_L: 0.2,
    browOuterUp_R: 0.2,
    mouthDimple_L: 0.25,
    mouthDimple_R: 0.25,
  },
  curious: {
    browInnerUp: 0.58,
    browOuterUp_R: 0.72,
    browDown_L: 0.18,
    eyeWide_L: 0.36,
    eyeWide_R: 0.42,
    mouthLeft: 0.28,
    jawOpen: 0.08,
  },
  wink: {
    eyeBlink_R: 0.96,
    cheekSquint_R: 0.62,
    mouthSmile_L: 0.58,
    mouthSmile_R: 0.88,
    browOuterUp_L: 0.42,
    eyeSquint_L: 0.18,
  },
};

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  try {
    return generator.fromScene(studio, 0.035);
  } finally {
    generator.dispose();
    studio.dispose();
  }
}

export interface LoadedFaceHandle {
  root: THREE.Group;
  headPivot: THREE.Group;
  auraGroup: THREE.Group;
  particles: THREE.Points;
  morphMeshes: THREE.Mesh[];
  applyMaterialPreset: (preset: FaceMaterialPreset) => void;
  updateMorphs: (targetWeights: Record<string, number>, damping: number) => void;
  dispose: () => void;
}

export async function loadReal3DFace(
  renderer: THREE.WebGLRenderer,
  modelUrl: string,
  initialPreset: FaceMaterialPreset
): Promise<LoadedFaceHandle> {
  const root = new THREE.Group();
  const headPivot = new THREE.Group();
  const auraGroup = new THREE.Group();
  root.add(headPivot, auraGroup);

  // Subtle concentric halo rings cleanly positioned behind the 3D head
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const ringGeos: THREE.BufferGeometry[] = [];
  auraGroup.position.set(0, 0, -0.95);
  for (let i = 0; i < 2; i++) {
    const geo = new THREE.TorusGeometry(1.18 + i * 0.16, 0.004, 10, 160);
    ringGeos.push(geo);
    const ring = new THREE.Mesh(geo, ringMat);
    ring.rotation.set(0.08 * (i === 0 ? 1 : -1), 0.12 * (i === 0 ? -1 : 1), i * 0.6);
    auraGroup.add(ring);
  }

  // Ambient 3D floating particles behind the head
  const count = 80;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 5) * 0.45;
    const r = 1.05 + ((i * 29) % 100) / 110;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = Math.sin(a) * r * 0.9;
    positions[i * 3 + 2] = -0.6 - ((i * 19) % 100) / 90;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0x5eead4,
    size: 0.022,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  root.add(particles);

  // Load real 3D GLB model with KTX2 + Meshopt decoders
  await MeshoptDecoder.ready;
  const ktx2Loader = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(renderer);
  const loader = new GLTFLoader();
  loader.setKTX2Loader(ktx2Loader);
  loader.setMeshoptDecoder(MeshoptDecoder);

  const gltf = await loader.loadAsync(modelUrl);
  const model = gltf.scene;

  // Normalize size and center the 3D head mesh nicely inside headPivot
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
  const scale = 1.72 / maxDim;
  model.scale.setScalar(scale);
  model.position.set(-rawCenter.x * scale, -rawCenter.y * scale, -rawCenter.z * scale);
  headPivot.add(model);

  const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const wireOverlays: THREE.Mesh[] = [];
  const morphMeshes: THREE.Mesh[] = [];
  const extraMaterials: THREE.Material[] = [];

  const holoMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    wireframe: true,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.98,
    roughness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });
  const cyberMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e1b4b,
    emissive: 0x312e81,
    emissiveIntensity: 0.42,
    metalness: 0.78,
    roughness: 0.24,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  });
  extraMaterials.push(holoMat, wireMat, chromeMat, cyberMat);

  const baseMeshes: THREE.Mesh[] = [];
  model.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      baseMeshes.push(obj);
    }
  });

  for (const obj of baseMeshes) {
    originalMaterials.set(obj, obj.material);

    if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
      morphMeshes.push(obj);
    }

    // Add wireframe overlay clone sharing the exact same morphed geometry (outside traverse!)
    const wireMesh = new THREE.Mesh(obj.geometry, wireMat);
    wireMesh.morphTargetDictionary = obj.morphTargetDictionary;
    wireMesh.morphTargetInfluences = obj.morphTargetInfluences;
    wireMesh.scale.setScalar(1.002);
    wireMesh.visible = false;
    obj.add(wireMesh);
    wireOverlays.push(wireMesh);
  }

  function applyMaterialPreset(preset: FaceMaterialPreset) {
    originalMaterials.forEach((origMat, mesh) => {
      if (preset === 'pbr') {
        mesh.material = origMat;
      } else if (preset === 'hologram') {
        mesh.material = holoMat;
      } else if (preset === 'chrome') {
        mesh.material = chromeMat;
      } else {
        mesh.material = cyberMat;
      }
    });
    wireOverlays.forEach((overlay) => {
      overlay.visible = preset === 'hologram' || preset === 'cyber';
    });
    if (preset === 'cyber') {
      wireMat.color.setHex(0xa855f7);
      wireMat.opacity = 0.26;
      ringMat.color.setHex(0xa855f7);
      ringMat.opacity = 0.45;
    } else if (preset === 'hologram') {
      wireMat.color.setHex(0x5eead4);
      wireMat.opacity = 0.36;
      ringMat.color.setHex(0x38bdf8);
      ringMat.opacity = 0.48;
    } else if (preset === 'chrome') {
      ringMat.color.setHex(0xcbd5e1);
      ringMat.opacity = 0.32;
    } else {
      ringMat.color.setHex(0x2dd4bf);
      ringMat.opacity = 0.24;
    }
  }

  function updateMorphs(targetWeights: Record<string, number>, damping: number) {
    for (const mesh of morphMeshes) {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;
      if (!dict || !influences) continue;
      for (const [name, idx] of Object.entries(dict)) {
        const desired = targetWeights[name] ?? 0;
        influences[idx] += (desired - influences[idx]) * damping;
      }
    }
  }

  applyMaterialPreset(initialPreset);

  return {
    root,
    headPivot,
    auraGroup,
    particles,
    morphMeshes,
    applyMaterialPreset,
    updateMorphs,
    dispose() {
      root.removeFromParent();
      ktx2Loader.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      extraMaterials.forEach((m) => m.dispose());
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      originalMaterials.forEach((matOrArr, mesh) => {
        if (!disposedGeos.has(mesh.geometry)) {
          mesh.geometry.dispose();
          disposedGeos.add(mesh.geometry);
        }
        const list = Array.isArray(matOrArr) ? matOrArr : [matOrArr];
        list.forEach((m) => {
          if (!disposedMats.has(m)) {
            if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
            m.dispose();
            disposedMats.add(m);
          }
        });
      });
    },
  };
}
