import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SanctuaryBuildingId } from '../data/sanctuaryCityData';

const ARCH_3D_BUILDINGS = new Set<SanctuaryBuildingId>([
  'residencia',
  'almacen_oro',
  'fuente_hielo',
]);

const gltfLoader = new GLTFLoader();
const modelTemplateCache = new Map<string, Promise<THREE.Group | null>>();
const renderUrlCache = new Map<string, string>();
const inFlightRenders = new Map<string, Promise<string | null>>();

let sharedRenderer: THREE.WebGLRenderer | null = null;
let webglUnavailable = false;

function getSharedRenderer(): THREE.WebGLRenderer | null {
  if (webglUnavailable) return null;
  if (sharedRenderer) return sharedRenderer;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.setSize(256, 256, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedRenderer = renderer;
    return renderer;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

export function loadSanctuaryGlbModel(
  buildingId: SanctuaryBuildingId,
  upgraded: boolean = false
): Promise<THREE.Group | null> {
  const modelKey = `${buildingId}:${upgraded ? 'upg' : 'base'}`;
  const existing = modelTemplateCache.get(modelKey);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      `/assets/models/${buildingId}${upgraded ? '_upgraded' : ''}.glb`,
      (gltf) => {
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = 1.9 / maxDim;

        const wrapper = new THREE.Group();
        root.scale.setScalar(normScale);
        root.position.set(
          -center.x * normScale,
          -box.min.y * normScale - (size.y * normScale) / 2,
          -center.z * normScale
        );
        wrapper.add(root);
        resolve(wrapper);
      },
      undefined,
      () => resolve(null)
    );
  });

  modelTemplateCache.set(modelKey, promise);
  return promise;
}

export function getPlotYawDeg(
  roadDir?: 'sw' | 'se' | 'ne' | 'nw' | 'center',
  customDeg?: number
): number {
  if (typeof customDeg === 'number' && Number.isFinite(customDeg)) {
    return customDeg;
  }
  switch (roadDir) {
    case 'se':
      return 28;
    case 'nw':
      return -28;
    case 'ne':
      return 152;
    case 'sw':
    case 'center':
    default:
      return 0;
  }
}

export async function renderSanctuaryModelDataUrl(
  buildingId: SanctuaryBuildingId,
  yawDeg: number = 0,
  upgraded: boolean = false
): Promise<string | null> {
  const roundedYaw = Math.round(yawDeg);
  const key = `${buildingId}:${roundedYaw}:${upgraded ? 'upg' : 'base'}`;
  const cached = renderUrlCache.get(key);
  if (cached) return cached;

  const existingPromise = inFlightRenders.get(key);
  if (existingPromise) return existingPromise;

  const job = (async () => {
    const renderer = getSharedRenderer();
    if (!renderer) return null;

    const template = await loadSanctuaryGlbModel(buildingId, upgraded);
    if (!template) return null;

    const scene = new THREE.Scene();
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x78350f, 0.45);
    const dir = new THREE.DirectionalLight(0xfff4e0, 0.85);
    dir.position.set(3, 5, 4);
    scene.add(ambient, hemi, dir);

    const instance = template.clone(true);
    const isArch = ARCH_3D_BUILDINGS.has(buildingId);
    const baseAzimuth = isArch ? THREE.MathUtils.degToRad(36) : 0;
    instance.rotation.y = baseAzimuth + THREE.MathUtils.degToRad(roundedYaw);
    scene.add(instance);

    const camera = new THREE.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 20);
    if (isArch) {
      camera.position.set(0, 2.6, 4.4);
    } else {
      camera.position.set(0, 0.12, 5.0);
    }
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    renderUrlCache.set(key, dataUrl);
    return dataUrl;
  })().finally(() => {
    inFlightRenders.delete(key);
  });

  inFlightRenders.set(key, job);
  return job;
}
