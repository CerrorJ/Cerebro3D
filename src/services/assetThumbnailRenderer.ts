/**
 * 离屏 3D 资产缩略图棚拍渲染服务（AssetThumbnailRenderer）
 * 为底部资产库中的全部基础几何体、组合道具、物理材质球、SVG 徽标、3D 文字与独立光源
 * 实时渲染真实的 3D 棚拍级 PNG 缩略图，并在批次渲染完成后立即释放临时 WebGL 上下文，零常驻显存开销。
 */

import * as THREE from 'three';
import {
  PRIMITIVE_ASSETS,
  ASSEMBLY_ASSETS,
  MATERIAL_PRESETS,
  createBuiltinObject,
  applyMaterialPresetToObject,
  type BuiltinAssetKind,
} from './primitiveFactory';
import {
  BUILTIN_SVG_PRESETS,
  createExtrudedSVGObject,
  createExtrudedTextObject,
} from './textSvgExtruder';
import { SCENE_LIGHT_ASSETS, type SceneLightKind } from './interactionEngine';
import { STUDIO_TEMPLATES, type StudioTemplate, type TemplateId } from './sceneTemplates';
import { loadTemplateGlbModel } from './glbShowcaseLoader';

const THUMB_W = 160;
const THUMB_H = 120;
const TEMPLATE_W = 360;
const TEMPLATE_H = 202;

const thumbnailCache = new Map<string, string>();
const templateThumbCache = new Map<TemplateId, string>();

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });
}

function frameCameraToObject(
  camera: THREE.PerspectiveCamera,
  object: THREE.Object3D,
  angleScale: [number, number, number] = [1.45, 1.05, 1.65],
  padding = 1.45
): void {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) {
    camera.position.set(2.5, 2, 2.5);
    camera.lookAt(0, 0, 0);
    return;
  }
  const center = box.getCenter(new THREE.Vector3());
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(sphere.radius, 0.35);

  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const dist = (radius / Math.sin(fovRad / 2)) * padding;
  const dir = new THREE.Vector3(...angleScale).normalize();

  camera.position.copy(center).addScaledVector(dir, dist);
  camera.lookAt(center);
  camera.near = Math.max(0.05, dist - radius * 4);
  camera.far = dist + radius * 10;
  camera.updateProjectionMatrix();
}

function buildLightPreviewStage(kind: SceneLightKind): THREE.Group {
  const meta = SCENE_LIGHT_ASSETS.find((l) => l.kind === kind) || SCENE_LIGHT_ASSETS[0];
  const group = new THREE.Group();
  const color = new THREE.Color(meta.defaultColor);

  // 小展台底盘 + 受光哑光参照球，直观展示该光源的照射质感
  const stage = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.15, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: '#1b1f28', roughness: 0.75, metalness: 0.15 })
  );
  stage.position.y = -0.55;
  group.add(stage);

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 24),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.25 })
  );
  orb.position.set(0, -0.07, 0);
  group.add(orb);

  // 发光灯头与光束示意
  const glowMat = new THREE.MeshBasicMaterial({ color });
  const wireMat = new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });

  if (kind === 'softbox') {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.08), glowMat);
    panel.position.set(-0.55, 0.78, 0.35);
    panel.lookAt(0, -0.05, 0);
    group.add(panel);
    const l = new THREE.PointLight(color, 14, 8, 1.5);
    l.position.set(-0.5, 0.72, 0.35);
    group.add(l);
  } else if (kind === 'spot') {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), glowMat);
    bulb.position.set(0, 0.92, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.25, 20, 1, true), wireMat);
    cone.position.set(0, 0.26, 0);
    group.add(bulb, cone);
    const l = new THREE.SpotLight(color, 22, 10, 0.65, 0.6, 1.2);
    l.position.set(0, 0.92, 0);
    group.add(l);
  } else if (kind === 'directional') {
    const sun = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
    sun.position.set(0.65, 0.85, 0.45);
    const halo = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), wireMat);
    halo.position.copy(sun.position);
    group.add(sun, halo);
    const l = new THREE.DirectionalLight(color, 3.2);
    l.position.set(2, 3, 2);
    group.add(l);
  } else {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), glowMat);
    bulb.position.set(0.55, 0.72, 0.45);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 12, 32), glowMat);
    ring.position.copy(bulb.position);
    ring.rotation.x = Math.PI / 3;
    group.add(bulb, ring);
    const l = new THREE.PointLight(color, 18, 8, 1.5);
    l.position.copy(bulb.position);
    group.add(l);
  }

  return group;
}

function buildFloorPreview(): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 2.2),
    new THREE.MeshStandardMaterial({ color: '#262b36', roughness: 0.7, metalness: 0.2 })
  );
  group.add(base);
  const grid = new THREE.GridHelper(2.16, 6, '#3b82f6', '#475569');
  grid.position.y = 0.046;
  group.add(grid);
  return group;
}

function buildSubjectForKey(key: string): {
  subject: THREE.Object3D | null;
  angle?: [number, number, number];
  padding?: number;
  darkBackdrop?: boolean;
} {
  if (key.startsWith('primitive:')) {
    const kind = key.slice('primitive:'.length) as BuiltinAssetKind;
    if (kind === 'plane') {
      return { subject: buildFloorPreview(), angle: [1.4, 1.25, 1.5], padding: 1.35 };
    }
    const obj = createBuiltinObject(kind, {
      metalness: 0.35,
      roughness: 0.28,
    });
    obj.position.set(0, 0, 0);
    if (kind === 'torus') obj.rotation.set(0.35, 0.4, 0);
    if (kind === 'torusKnot') obj.rotation.set(0.2, 0.5, 0);
    if (kind === 'capsule') obj.rotation.set(0.15, 0, 0.28);
    return { subject: obj, angle: [1.4, 1.05, 1.65], padding: 1.4 };
  }

  if (key.startsWith('assembly:')) {
    const kind = key.slice('assembly:'.length) as BuiltinAssetKind;
    const obj = createBuiltinObject(kind);
    obj.position.set(0, 0, 0);
    return { subject: obj, angle: [1.55, 1.0, 1.75], padding: 1.48 };
  }

  if (key.startsWith('material:')) {
    const presetId = key.slice('material:'.length);
    const group = new THREE.Group();

    // 针对真玻璃/磨砂玻璃增加棋盘背景柱以展现真实的光学折射透视感
    if (presetId === 'crystal-glass' || presetId === 'frosted-glass') {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.22, 0.12),
        new THREE.MeshStandardMaterial({ color: '#3b82f6', emissive: '#1d4ed8', emissiveIntensity: 0.7 })
      );
      bar.position.set(0, 0, -0.85);
      bar.rotation.z = 0.35;
      group.add(bar);
    }

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 48, 36),
      new THREE.MeshStandardMaterial()
    );
    applyMaterialPresetToObject(sphere, presetId);
    group.add(sphere);
    return { subject: group, angle: [0.9, 0.55, 1.85], padding: 1.32 };
  }

  if (key === 'text:preview') {
    const obj = createExtrudedTextObject({
      text: '3D',
      depth: 0.38,
      bevelEnabled: true,
      color: '#60a5fa',
      metalness: 0.55,
      roughness: 0.22,
    });
    if (obj) obj.rotation.y = -0.28;
    return { subject: obj, angle: [0.5, 0.4, 2.2], padding: 1.38 };
  }

  if (key.startsWith('svg:')) {
    const presetId = key.slice('svg:'.length);
    const preset = BUILTIN_SVG_PRESETS.find((p) => p.id === presetId);
    if (!preset) return { subject: null };
    const obj = createExtrudedSVGObject({
      svgMarkup: preset.svg,
      name: preset.name,
      depth: 0.32,
      bevelEnabled: true,
    });
    if (obj) obj.rotation.y = -0.32;
    return { subject: obj, angle: [0.55, 0.42, 2.1], padding: 1.42 };
  }

  if (key.startsWith('light:')) {
    const kind = key.slice('light:'.length) as SceneLightKind;
    return {
      subject: buildLightPreviewStage(kind),
      angle: [1.3, 0.9, 1.75],
      padding: 1.42,
      darkBackdrop: true,
    };
  }

  return { subject: null };
}

/** 构建离屏棚拍柔光箱反射环境（用于 PMREM 金属/车漆/水晶折射高光反射） */
function createStudioEnvScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x131720);

  const panels: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    size: [number, number];
    color: number;
    intensity: number;
  }> = [
    { pos: [0, 8, 1], rot: [Math.PI / 2, 0, 0], size: [10, 6], color: 0xffffff, intensity: 4.2 },
    { pos: [7, 4, 5], rot: [0, -Math.PI / 3, 0], size: [5, 7], color: 0xfff1dc, intensity: 3.6 },
    { pos: [-7, 3, -4], rot: [0, (2 * Math.PI) / 3, 0], size: [5, 6], color: 0x7dd3fc, intensity: 2.8 },
    { pos: [0, 1.5, 8], rot: [0, Math.PI, 0], size: [7, 4], color: 0xe2e8f0, intensity: 1.5 },
    { pos: [0, -6, 0], rot: [-Math.PI / 2, 0, 0], size: [14, 14], color: 0x263142, intensity: 0.9 },
  ];

  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.size[0], p.size[1]), mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    envScene.add(mesh);
  }

  return envScene;
}

/**
 * 批量渲染指定资产类别的 3D 缩略图并缓存（单次离屏上下文，用完即销毁）
 */
export function renderThumbnailsForTab(
  tab: 'primitives' | 'assemblies' | 'textSvg' | 'lights' | 'materials'
): Record<string, string> {
  let keys: string[] = [];
  if (tab === 'primitives') {
    keys = PRIMITIVE_ASSETS.map((a) => `primitive:${a.kind}`);
  } else if (tab === 'assemblies') {
    keys = ASSEMBLY_ASSETS.map((a) => `assembly:${a.kind}`);
  } else if (tab === 'textSvg') {
    keys = ['text:preview', ...BUILTIN_SVG_PRESETS.map((p) => `svg:${p.id}`)];
  } else if (tab === 'lights') {
    keys = SCENE_LIGHT_ASSETS.map((l) => `light:${l.kind}`);
  } else if (tab === 'materials') {
    keys = MATERIAL_PRESETS.map((m) => `material:${m.id}`);
  }

  const missing = keys.filter((k) => !thumbnailCache.has(k));
  if (missing.length > 0) {
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(THUMB_W, THUMB_H, false);
      renderer.setPixelRatio(1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = createStudioEnvScene();
      envRT = pmrem.fromScene(envScene, 0.04);
      disposeObjectTree(envScene);

      const camera = new THREE.PerspectiveCamera(36, THUMB_W / THUMB_H, 0.05, 100);

      for (const key of missing) {
        const built = buildSubjectForKey(key);
        if (!built.subject) continue;

        const scene = new THREE.Scene();
        scene.environment = envRT.texture;

        if (!built.darkBackdrop) {
          const amb = new THREE.AmbientLight(0xd8e4f5, 0.32);
          const keyLight = new THREE.DirectionalLight(0xfff6e8, 2.8);
          keyLight.position.set(5, 7, 6);
          const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.5);
          rimLight.position.set(-5, 3, -4);
          scene.add(amb, keyLight, rimLight);
        } else {
          scene.add(new THREE.AmbientLight(0x94a3b8, 0.18));
        }

        scene.add(built.subject);
        frameCameraToObject(camera, built.subject, built.angle, built.padding);

        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(scene, camera);

        const dataUrl = renderer.domElement.toDataURL('image/png');
        thumbnailCache.set(key, dataUrl);
        disposeObjectTree(built.subject);
      }
    } catch (err) {
      console.warn('3D 资产缩略图离屏渲染失败:', err);
    } finally {
      envRT?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
    }
  }

  const out: Record<string, string> = {};
  keys.forEach((k) => {
    const val = thumbnailCache.get(k);
    if (val) out[k] = val;
  });
  return out;
}

export function getCachedTemplateThumbnail(templateId: TemplateId): string | undefined {
  return templateThumbCache.get(templateId);
}

function setupTemplateCoverScene(
  tpl: StudioTemplate,
  envTexture: THREE.Texture
): { scene: THREE.Scene; created: THREE.Object3D[] } {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(tpl.backgroundColor || '#151820');
  scene.environment = envTexture;

  if (tpl.weatherOverrides?.fog?.enabled) {
    scene.fog = new THREE.FogExp2(
      tpl.weatherOverrides.fog.color || tpl.backgroundColor,
      (tpl.weatherOverrides.fog.density || 0.036) * 0.85
    );
  }

  const lo = tpl.lightingOverrides;
  const amb = new THREE.AmbientLight(
    lo?.ambient?.color || '#d8e4f5',
    (lo?.ambient?.intensity ?? 0.28) * 1.1
  );
  scene.add(amb);

  const hemi = new THREE.HemisphereLight(
    lo?.hemisphere?.skyColor || '#bfd4f2',
    lo?.hemisphere?.groundColor || '#1e222b',
    lo?.hemisphere?.intensity ?? 0.58
  );
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(
    lo?.directional?.color || '#fff6e8',
    lo?.directional?.intensity ?? 2.8
  );
  const dp = lo?.directional?.position || { x: 6, y: 9.5, z: 7 };
  dir.position.set(dp.x, dp.y, dp.z);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.bias = -0.0003;
  dir.shadow.normalBias = 0.03;
  dir.shadow.camera.near = 0.5;
  dir.shadow.camera.far = 48;
  dir.shadow.camera.left = -12;
  dir.shadow.camera.right = 12;
  dir.shadow.camera.top = 12;
  dir.shadow.camera.bottom = -12;
  scene.add(dir);

  if (lo?.point?.enabled) {
    const pt = new THREE.PointLight(
      lo.point.color || '#7dd3fc',
      lo.point.intensity ?? 22,
      lo.point.distance ?? 24
    );
    pt.position.set(lo.point.position.x, lo.point.position.y, lo.point.position.z);
    scene.add(pt);
  }

  if (lo?.spot?.enabled) {
    const sp = new THREE.SpotLight(
      lo.spot.color || '#f472b6',
      lo.spot.intensity ?? 28,
      lo.spot.distance ?? 24,
      lo.spot.angle ?? 0.6,
      lo.spot.penumbra ?? 0.65
    );
    sp.position.set(lo.spot.position.x, lo.spot.position.y, lo.spot.position.z);
    const tgt = lo.spot.target || tpl.cameraTarget;
    sp.target.position.set(tgt.x, tgt.y, tgt.z);
    scene.add(sp, sp.target);
  }

  const created: THREE.Object3D[] = [];
  const hasPlane = tpl.objects.some((o) => o.kind === 'plane');
  if (tpl.stageOverrides?.reflectiveFloor && !hasPlane) {
    const stageFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({
        color: tpl.stageOverrides.reflectorColor || '#131620',
        metalness: 0.36,
        roughness: Math.max(0.24, tpl.stageOverrides.reflectorRoughness ?? 0.28),
      })
    );
    stageFloor.rotation.x = -Math.PI / 2;
    stageFloor.position.y = -0.002;
    stageFloor.receiveShadow = true;
    scene.add(stageFloor);
    created.push(stageFloor);
  }

  return { scene, created };
}

/**
 * 批量离屏渲染程序化 3D 案例模板的 16:9 真实 WebGL 封面图（跳过外部 GLB 模板，渲染完立即销毁上下文）
 */
export function renderTemplateThumbnails(
  templateIds?: TemplateId[]
): Record<string, string> {
  const targets: StudioTemplate[] = templateIds
    ? templateIds
        .map((id) => STUDIO_TEMPLATES.find((t) => t.id === id))
        .filter((t): t is StudioTemplate => Boolean(t))
    : STUDIO_TEMPLATES;

  const missing = targets.filter(
    (t) => !templateThumbCache.has(t.id) && !(t.externalModels && t.externalModels.length > 0)
  );
  if (missing.length > 0) {
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(TEMPLATE_W, TEMPLATE_H, false);
      renderer.setPixelRatio(1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = createStudioEnvScene();
      envRT = pmrem.fromScene(envScene, 0.04);
      disposeObjectTree(envScene);

      const camera = new THREE.PerspectiveCamera(42, TEMPLATE_W / TEMPLATE_H, 0.1, 140);

      for (const tpl of missing) {
        const { scene, created } = setupTemplateCoverScene(tpl, envRT.texture);

        if (tpl.objects.length === 0) {
          const grid = new THREE.GridHelper(12, 16, 0x3b82f6, 0x2a3140);
          const axes = new THREE.AxesHelper(2.2);
          axes.position.y = 0.02;
          scene.add(grid, axes);
          created.push(grid, axes);
        } else {
          for (const spec of tpl.objects) {
            const obj = createBuiltinObject(spec.kind, spec.options);
            scene.add(obj);
            created.push(obj);
          }
        }

        camera.position.set(tpl.cameraPosition.x, tpl.cameraPosition.y, tpl.cameraPosition.z);
        camera.lookAt(tpl.cameraTarget.x, tpl.cameraTarget.y, tpl.cameraTarget.z);
        camera.updateProjectionMatrix();

        renderer.render(scene, camera);
        templateThumbCache.set(tpl.id, renderer.domElement.toDataURL('image/png'));

        created.forEach((o) => disposeObjectTree(o));
      }
    } catch (err) {
      console.warn('3D 模板封面离屏渲染失败:', err);
    } finally {
      envRT?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
    }
  }

  const out: Record<string, string> = {};
  targets.forEach((t) => {
    const val = templateThumbCache.get(t.id);
    if (val) out[t.id] = val;
  });
  return out;
}

let glbCoverRenderingInFlight = false;

/**
 * 异步离屏渲染 GLB 场景大模型模板的 16:9 真实 3D 封面图（逐个回调更新 UI，渲染完立即释放上下文与显存）
 */
export async function renderGlbTemplateThumbnailsAsync(
  onEachRendered: (templateId: TemplateId, dataUrl: string) => void
): Promise<void> {
  const glbTemplates = STUDIO_TEMPLATES.filter(
    (t) => t.externalModels && t.externalModels.length > 0
  );

  // 先立刻返回已缓存的 GLB 封面
  for (const tpl of glbTemplates) {
    const cached = templateThumbCache.get(tpl.id);
    if (cached) onEachRendered(tpl.id, cached);
  }

  const missing = glbTemplates.filter((t) => !templateThumbCache.has(t.id));
  if (missing.length === 0 || glbCoverRenderingInFlight) return;
  glbCoverRenderingInFlight = true;

  let renderer: THREE.WebGLRenderer | null = null;
  let pmrem: THREE.PMREMGenerator | null = null;
  let envRT: THREE.WebGLRenderTarget | null = null;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(TEMPLATE_W, TEMPLATE_H, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = createStudioEnvScene();
    envRT = pmrem.fromScene(envScene, 0.04);
    disposeObjectTree(envScene);

    const camera = new THREE.PerspectiveCamera(42, TEMPLATE_W / TEMPLATE_H, 0.1, 140);

    for (const tpl of missing) {
      const { scene, created } = setupTemplateCoverScene(tpl, envRT.texture);

      for (const spec of tpl.objects) {
        const obj = createBuiltinObject(spec.kind, spec.options);
        scene.add(obj);
        created.push(obj);
      }

      try {
        for (const ext of tpl.externalModels || []) {
          const { object } = await loadTemplateGlbModel(ext);
          scene.add(object);
          created.push(object);
        }

        camera.position.set(tpl.cameraPosition.x, tpl.cameraPosition.y, tpl.cameraPosition.z);
        camera.lookAt(tpl.cameraTarget.x, tpl.cameraTarget.y, tpl.cameraTarget.z);
        camera.updateProjectionMatrix();

        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/png');
        templateThumbCache.set(tpl.id, dataUrl);
        onEachRendered(tpl.id, dataUrl);
      } catch (err) {
        console.warn(`渲染 GLB 模板封面失败 (${tpl.id}):`, err);
      } finally {
        created.forEach((o) => disposeObjectTree(o));
      }
    }
  } finally {
    envRT?.dispose();
    pmrem?.dispose();
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
    }
    glbCoverRenderingInFlight = false;
  }
}
