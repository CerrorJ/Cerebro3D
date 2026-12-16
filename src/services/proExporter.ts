/**
 * 专业级交付导出服务
 * 支持：
 * 1. 透明底高清 PNG 渲染图（自动隐藏背景与网格后离屏帧捕获）
 * 2. 360° 转盘展示视频录制（纯前端 canvas.captureStream + MediaRecorder 输出 WebM）
 * 3. 单文件独立可分享 HTML 展示页（内置 Base64 GLB + OrbitControls + 热点导览 + 机位切换）
 */

import * as THREE from 'three';
import { GLTFExporter, USDZExporter, SkeletonUtils } from 'three-stdlib';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';
import type { ObjectInteractionConfig } from './interactionEngine';
import type { SceneVariant } from './variantManager';

export interface HotspotAnnotation {
  id: string;
  title: string;
  description: string;
  position: { x: number; y: number; z: number };
  cameraPosition?: { x: number; y: number; z: number };
  cameraTarget?: { x: number; y: number; z: number };
}

export interface CameraBookmark {
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
}

function sanitize(name: string): string {
  return (name || 'cerebro3d').replace(/[\\/:*?"<>|]/g, '_').trim() || 'cerebro3d';
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * 导出透明背景高清 PNG（支持 1x / 2x / 4x 超分渲染，适合设计师做 PPT / 电商详情 / 海报合成）
 */
export function exportTransparentPNG(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  projectTitle: string,
  scaleFactor: 1 | 2 | 4 = 1
): boolean {
  const prevBackground = scene.background;
  const prevClearAlpha = gl.getClearAlpha();
  const prevClearColor = new THREE.Color();
  gl.getClearColor(prevClearColor);

  const prevSize = new THREE.Vector2();
  gl.getSize(prevSize);
  const prevPixelRatio = gl.getPixelRatio();

  // 临时隐藏网格、辅助器、展台阴影平面与光源编辑灯泡
  const hiddenHelpers: THREE.Object3D[] = [];
  scene.traverse((obj) => {
    const n = obj.name || '';
    if (
      n.startsWith('__light_helper') ||
      n.startsWith('__scene_light_gizmo') ||
      n.startsWith('__studio_stage') ||
      n === '__studio_grid' ||
      n === '__studio_overlays' ||
      obj.type === 'GridHelper' ||
      obj.type === 'AxesHelper'
    ) {
      if (obj.visible) {
        obj.visible = false;
        hiddenHelpers.push(obj);
      }
    }
  });

  try {
    if (scaleFactor > 1) {
      const maxDim = Math.min(gl.capabilities.maxTextureSize || 4096, 4096);
      const targetW = Math.min(maxDim, Math.round(prevSize.x * scaleFactor));
      const targetH = Math.min(maxDim, Math.round(prevSize.y * scaleFactor));
      gl.setPixelRatio(1);
      gl.setSize(targetW, targetH, false);
    }

    scene.background = null;
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, true);
    gl.render(scene, camera);

    const dataURL = gl.domElement.toDataURL('image/png', 1);
    const link = document.createElement('a');
    link.href = dataURL;
    const suffix = scaleFactor > 1 ? `_${scaleFactor}x` : '';
    link.download = `${sanitize(projectTitle)}_transparent${suffix}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.error('透明 PNG 导出失败:', err);
    return false;
  } finally {
    if (scaleFactor > 1) {
      gl.setPixelRatio(prevPixelRatio);
      gl.setSize(prevSize.x, prevSize.y, false);
    }
    hiddenHelpers.forEach((o) => {
      o.visible = true;
    });
    scene.background = prevBackground;
    gl.setClearColor(prevClearColor, prevClearAlpha);
    gl.render(scene, camera);
  }
}

/**
 * 纯前端录制 360° 展示转盘视频（WebM）
 */
export function recordTurntableVideo(params: {
  canvas: HTMLCanvasElement;
  camera: THREE.Camera;
  orbitControls: any;
  projectTitle: string;
  durationMs?: number;
  onProgress?: (pct: number) => void;
}): Promise<{ success: boolean; message: string }> {
  const { canvas, camera, orbitControls, projectTitle, durationMs = 6000, onProgress } = params;

  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
    return Promise.resolve({
      success: false,
      message: '当前浏览器不支持 MediaRecorder / Canvas 录制',
    });
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const stream = canvas.captureStream(30);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const target = orbitControls?.target ? orbitControls.target.clone() : new THREE.Vector3();
  const offset = camera.position.clone().sub(target);
  const startRadius = Math.hypot(offset.x, offset.z) || 6;
  const startAngle = Math.atan2(offset.x, offset.z);
  const startY = camera.position.y;
  const origPos = camera.position.clone();

  return new Promise((resolve) => {
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      camera.position.copy(origPos);
      camera.lookAt(target);
      if (orbitControls) orbitControls.update();
      stream.getTracks().forEach((t) => t.stop());

      const blob = new Blob(chunks, { type: 'video/webm' });
      const filename = `${sanitize(projectTitle)}_360.webm`;
      downloadBlob(blob, filename);
      onProgress?.(100);
      resolve({ success: true, message: `已导出 360° 展示视频 ${filename}` });
    };

    recorder.onerror = () => {
      camera.position.copy(origPos);
      resolve({ success: false, message: '视频录制过程中发生异常' });
    };

    recorder.start(100);
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / durationMs, 1);
      const angle = startAngle + t * Math.PI * 2;
      camera.position.set(
        target.x + Math.sin(angle) * startRadius,
        startY,
        target.z + Math.cos(angle) * startRadius
      );
      camera.lookAt(target);
      if (orbitControls) orbitControls.update();
      onProgress?.(Math.round(t * 100));

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(tick);
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * 导出单文件自包含 3D 展示网页（.html），双击即可在任意现代浏览器打开交互预览
 * 升级：
 * - 自动过滤编辑器灯光灯泡并还原真实场景光源
 * - 完整打包无代码点击/悬停交互态（interactions）与产品 SKU 变体切换（variants）
 * - 使用 jsDelivr 稳定 CDN 与加载进度提示
 */
export async function exportStandaloneHTMLViewer(params: {
  scene3DService: Scene3DService;
  projectTitle: string;
  backgroundColor: string;
  hotspots: HotspotAnnotation[];
  bookmarks: CameraBookmark[];
  interactions?: Record<string, ObjectInteractionConfig>;
  variants?: SceneVariant[];
}): Promise<{ success: boolean; message: string }> {
  const {
    scene3DService,
    projectTitle,
    backgroundColor,
    hotspots,
    bookmarks,
    interactions = {},
    variants = [],
  } = params;
  const objects = scene3DService.getAllObjects();
  if (objects.size === 0) {
    return { success: false, message: '场景中没有可导出的 3D 对象' };
  }

  const exportGroup = new THREE.Group();
  const customLights: {
    kind: string;
    color: string;
    intensity: number;
    distance: number;
    position: [number, number, number];
  }[] = [];

  objects.forEach((obj, id) => {
    if (obj.userData?.isSceneLight) {
      const lp = obj.userData.lightParams || {};
      customLights.push({
        kind: obj.userData.lightKind || 'point',
        color: lp.color || '#ffffff',
        intensity: lp.intensity ?? 12,
        distance: lp.distance ?? 24,
        position: [obj.position.x, obj.position.y, obj.position.z],
      });
      return;
    }
    const cloned = SkeletonUtils.clone(obj);
    cloned.name = id; // 保留 objectId 以便交互与 SKU 变体精确匹配
    exportGroup.add(cloned);
  });

  if (exportGroup.children.length === 0) {
    return { success: false, message: '场景中没有可导出的 3D 网格对象' };
  }

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      exportGroup,
      (res) => {
        if (res instanceof ArrayBuffer) resolve(res);
        else reject(new Error('GLB 打包失败'));
      },
      reject,
      { binary: true }
    );
  });

  const base64Glb = arrayBufferToBase64(glbBuffer);
  const safeTitle = (projectTitle || 'Cerebro3D Showcase').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const hotspotsJSON = JSON.stringify(hotspots || []).replace(/</g, '\\u003c');
  const bookmarksJSON = JSON.stringify(bookmarks || []).replace(/</g, '\\u003c');
  const lightsJSON = JSON.stringify(customLights).replace(/</g, '\\u003c');
  const interactionsJSON = JSON.stringify(interactions).replace(/</g, '\\u003c');
  const variantsJSON = JSON.stringify(variants).replace(/</g, '\\u003c');

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle} — Cerebro3D Interactive Viewer</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: ${backgroundColor}; color: #e8eaef; font-family: Inter, -apple-system, sans-serif; }
  #app { width: 100%; height: 100%; position: relative; }
  #loading { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: ${backgroundColor}; font-size: 13px; color: #9aa2b1; z-index: 30; }
  .hud-top { position: fixed; top: 16px; left: 16px; display: flex; align-items: center; gap: 10px; padding: 8px 14px; background: rgba(22,24,28,0.84); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; backdrop-filter: blur(8px); }
  .hud-top h1 { font-size: 13px; font-weight: 600; }
  .hud-top span { font-size: 11px; color: #9aa2b1; }
  .hud-bottom { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 5px; background: rgba(22,24,28,0.88); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; max-width: 92vw; }
  .hud-btn { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 5px; border: none; background: transparent; color: #c8cdd8; font-size: 12px; cursor: pointer; }
  .hud-btn:hover, .hud-btn.active { background: #3b82f6; color: #fff; }
  .swatch { width: 10px; height: 10px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.4); display: inline-block; }
  .hotspot-panel { position: fixed; top: 16px; right: 16px; width: 240px; display: flex; flex-direction: column; gap: 6px; }
  .hotspot-card { padding: 10px 12px; background: rgba(22,24,28,0.86); border: 1px solid rgba(255,255,255,0.1); border-radius: 7px; cursor: pointer; }
  .hotspot-card:hover { border-color: #3b82f6; }
  .hotspot-card b { font-size: 12px; display: block; margin-bottom: 3px; }
  .hotspot-card p { font-size: 11px; color: #9aa2b1; line-height: 1.45; }
</style>
</head>
<body>
<div id="loading">正在加载 3D 交互场景...</div>
<div id="app"></div>
<div class="hud-top"><h1>${safeTitle}</h1><span>Cerebro3D Interactive Viewer</span></div>
<div class="hud-bottom" id="controls">
  <button class="hud-btn active" id="btn-rotate">自动旋转</button>
  <button class="hud-btn" id="btn-reset">重置视角</button>
</div>
<div class="hotspot-panel" id="hotspots"></div>
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.158.0/examples/jsm/"
  }
}
</script>
<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const container = document.getElementById('app');
const loadingEl = document.getElementById('loading');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('${backgroundColor}');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(5.5, 3.8, 6.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.autoRotate = true;
controls.autoRotateSpeed = 1.2;

scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const dir = new THREE.DirectionalLight(0xfff8ee, 1.5);
dir.position.set(6, 10, 7);
dir.castShadow = true;
scene.add(dir);

const customLights = ${lightsJSON};
customLights.forEach((l) => {
  const light = l.kind === 'directional'
    ? new THREE.DirectionalLight(l.color, l.intensity)
    : l.kind === 'spot'
    ? new THREE.SpotLight(l.color, l.intensity, l.distance)
    : new THREE.PointLight(l.color, l.intensity, l.distance);
  light.position.set(l.position[0], l.position[1], l.position[2]);
  scene.add(light);
});

const interactions = ${interactionsJSON};
const variants = ${variantsJSON};
const namedObjects = new Map();
const baseStates = new Map();
const activeStates = {};

const binaryStr = atob('${base64Glb}');
const bytes = new Uint8Array(binaryStr.length);
for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);

const loader = new GLTFLoader();
loader.parse(bytes.buffer, '', (gltf) => {
  gltf.scene.children.forEach((child) => {
    if (child.name) {
      namedObjects.set(child.name, child);
      let primaryColor = null;
      child.traverse((m) => { if (!primaryColor && m.isMesh && m.material?.color) primaryColor = m.material.color.clone(); });
      baseStates.set(child.name, {
        pos: child.position.clone(),
        rot: child.rotation.clone(),
        scale: child.scale.clone(),
        visible: child.visible,
        color: primaryColor,
        progress: 0,
      });
    }
  });
  gltf.scene.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  scene.add(gltf.scene);
  loadingEl.style.display = 'none';
}, () => {
  loadingEl.textContent = '3D 模型解析失败';
});

// 点击与悬停无代码交互支持
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function findInteractiveRoot(obj) {
  let curr = obj;
  while (curr) {
    if (curr.name && interactions[curr.name]?.enabled) return curr.name;
    curr = curr.parent;
  }
  return null;
}

renderer.domElement.addEventListener('click', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    const id = findInteractiveRoot(h.object);
    if (id && interactions[id].trigger === 'click') {
      activeStates[id] = !activeStates[id];
      break;
    }
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  const hitId = hits.length > 0 ? findInteractiveRoot(hits[0].object) : null;
  Object.keys(interactions).forEach((id) => {
    if (interactions[id]?.enabled && interactions[id].trigger === 'hover') {
      activeStates[id] = id === hitId;
    }
  });
  renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
});

const btnRotate = document.getElementById('btn-rotate');
btnRotate.onclick = () => {
  controls.autoRotate = !controls.autoRotate;
  btnRotate.classList.toggle('active', controls.autoRotate);
};
document.getElementById('btn-reset').onclick = () => {
  camera.position.set(5.5, 3.8, 6.2);
  controls.target.set(0, 1, 0);
  controls.update();
};

const controlsEl = document.getElementById('controls');

// SKU 产品变体按钮
variants.forEach((v) => {
  const b = document.createElement('button');
  b.className = 'hud-btn';
  const dot = document.createElement('span');
  dot.className = 'swatch';
  dot.style.background = v.swatchColor || '#3b82f6';
  b.appendChild(dot);
  b.appendChild(document.createTextNode(v.name));
  b.onclick = () => {
    (v.overrides || []).forEach((ov) => {
      const target = namedObjects.get(ov.objectId);
      if (!target) return;
      target.traverse((c) => {
        if (c.isMesh && c.material) {
          if (c.material.color) c.material.color.set(ov.color);
          if ('metalness' in c.material) c.material.metalness = ov.metalness;
          if ('roughness' in c.material) c.material.roughness = ov.roughness;
          c.material.needsUpdate = true;
        }
      });
    });
  };
  controlsEl.appendChild(b);
});

const bookmarks = ${bookmarksJSON};
bookmarks.forEach((bm) => {
  const b = document.createElement('button');
  b.className = 'hud-btn';
  b.textContent = bm.name;
  b.onclick = () => {
    controls.autoRotate = false;
    btnRotate.classList.remove('active');
    camera.position.set(bm.position.x, bm.position.y, bm.position.z);
    controls.target.set(bm.target.x, bm.target.y, bm.target.z);
    controls.update();
  };
  controlsEl.appendChild(b);
});

const hotspots = ${hotspotsJSON};
const hsEl = document.getElementById('hotspots');
hotspots.forEach((hs, idx) => {
  const card = document.createElement('div');
  card.className = 'hotspot-card';
  const titleEl = document.createElement('b');
  titleEl.textContent = (idx + 1) + '. ' + hs.title;
  const descEl = document.createElement('p');
  descEl.textContent = hs.description || '';
  card.appendChild(titleEl);
  card.appendChild(descEl);
  card.onclick = () => {
    controls.autoRotate = false;
    btnRotate.classList.remove('active');
    if (hs.cameraPosition) camera.position.set(hs.cameraPosition.x, hs.cameraPosition.y, hs.cameraPosition.z);
    controls.target.set(hs.position.x, hs.position.y, hs.position.z);
    controls.update();
  };
  hsEl.appendChild(card);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
const tmpCol = new THREE.Color();
const dstCol = new THREE.Color();
(function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  Object.entries(interactions).forEach(([id, cfg]) => {
    if (!cfg?.enabled) return;
    const obj = namedObjects.get(id);
    const snap = baseStates.get(id);
    if (!obj || !snap) return;
    const dst = activeStates[id] ? 1 : 0;
    const step = Math.min(1, dt / Math.max(0.08, cfg.duration || 0.45));
    snap.progress = snap.progress < dst ? Math.min(dst, snap.progress + step) : Math.max(dst, snap.progress - step);
    const k = 1 - Math.pow(1 - snap.progress, 3);
    obj.position.set(snap.pos.x + cfg.positionOffset.x * k, snap.pos.y + cfg.positionOffset.y * k, snap.pos.z + cfg.positionOffset.z * k);
    obj.rotation.set(snap.rot.x + THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.x) * k, snap.rot.y + THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.y) * k, snap.rot.z + THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.z) * k);
    obj.scale.set(snap.scale.x * (1 + (cfg.scaleMultiplier.x - 1) * k), snap.scale.y * (1 + (cfg.scaleMultiplier.y - 1) * k), snap.scale.z * (1 + (cfg.scaleMultiplier.z - 1) * k));
    if (cfg.changeColor && snap.color) {
      obj.traverse((c) => {
        if (c.isMesh && c.material?.color) {
          dstCol.set(cfg.targetColor || '#3b82f6');
          tmpCol.copy(snap.color).lerp(dstCol, k);
          c.material.color.copy(tmpCol);
        }
      });
    }
  });
  controls.update();
  renderer.render(scene, camera);
})();
</script>
</body>
</html>`;

  const filename = `${sanitize(projectTitle)}_viewer.html`;
  downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), filename);
  return {
    success: true,
    message: `已导出 ${filename}（内嵌 GLB/热点/机位；打开时需联网加载 jsDelivr Three.js 运行时）`,
  };
}

/**
 * 检测当前浏览器是否支持 Apple iOS Safari 原生 AR Quick Look 直唤
 */
export function supportsIOSQuickLookAR(): boolean {
  if (typeof document === 'undefined') return false;
  const anchor = document.createElement('a');
  return Boolean(anchor.relList && typeof anchor.relList.supports === 'function' && anchor.relList.supports('ar'));
}

/**
 * 唤起 Apple iOS AR Quick Look 实景预览（iPhone/iPad Safari 直接进入 AR 相机；桌面端/Android 自动下载 .usdz）
 */
export async function exportSceneToUSDZ(
  scene3DService: Scene3DService,
  projectTitle: string
): Promise<{ success: boolean; message: string; launchedAR?: boolean }> {
  const objects = scene3DService.getAllObjects();
  const exportGroup = new THREE.Group();

  objects.forEach((obj) => {
    if (obj.userData?.isSceneLight) return;
    exportGroup.add(SkeletonUtils.clone(obj));
  });

  if (exportGroup.children.length === 0) {
    return { success: false, message: '场景中没有可导出的 3D 网格对象' };
  }

  try {
    const exporter = new USDZExporter();
    const arraybuffer = await exporter.parse(exportGroup);
    const filename = `${sanitize(projectTitle)}_AR.usdz`;
    const blob = new Blob([arraybuffer], { type: 'model/vnd.usdz+zip' });

    if (supportsIOSQuickLookAR()) {
      // Apple 官方 AR Quick Look 触发规范：<a rel="ar" href="blob:..."> 内部必须包含 <img>，且不加 download 属性
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.rel = 'ar';
      anchor.href = url;
      anchor.style.display = 'none';
      const img = document.createElement('img');
      img.alt = filename;
      img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      anchor.appendChild(img);
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      // 保留 60 秒供系统 Quick Look 读取完整二进制后再释放内存
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return {
        success: true,
        launchedAR: true,
        message: '正在唤起 iOS 原生 AR Quick Look 实景预览...',
      };
    }

    downloadBlob(blob, filename);
    return {
      success: true,
      launchedAR: false,
      message: `已导出 ${filename}（当前浏览器不支持直接唤起 AR，传至 iPhone / iPad Safari 点击即可进入实景摆放）`,
    };
  } catch (err) {
    return {
      success: false,
      message: `USDZ 导出失败: ${err instanceof Error ? err.message : '存在不受支持的材质或几何格式'}`,
    };
  }
}

/**
 * 一键生成 React Three Fiber (.tsx) 生产级组件代码
 */
export function generateR3FCodeSnippet(params: {
  scene3DService: Scene3DService;
  projectTitle: string;
  backgroundColor: string;
  contactShadows?: boolean;
  reflectiveFloor?: boolean;
}): string {
  const { scene3DService, projectTitle, backgroundColor, contactShadows = true } = params;
  const compName =
    (projectTitle || 'CerebroScene')
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join('') || 'CerebroScene';
  const safeCompName = /^[A-Za-z]/.test(compName) ? compName : `Scene${compName}`;

  const fmt = (n: number) => Number(n.toFixed(3));
  const meshLines: string[] = [];
  const lightLines: string[] = [];

  scene3DService.getAllObjects().forEach((obj) => {
    const pos = `[${fmt(obj.position.x)}, ${fmt(obj.position.y)}, ${fmt(obj.position.z)}]`;
    const rot = `[${fmt(obj.rotation.x)}, ${fmt(obj.rotation.y)}, ${fmt(obj.rotation.z)}]`;
    const scl = `[${fmt(obj.scale.x)}, ${fmt(obj.scale.y)}, ${fmt(obj.scale.z)}]`;

    if (obj.userData?.isSceneLight) {
      const lp = obj.userData.lightParams || {};
      const kind = obj.userData.lightKind || 'point';
      if (kind === 'spot') {
        lightLines.push(
          `      <spotLight position={${pos}} color="${lp.color || '#ffffff'}" intensity={${lp.intensity ?? 20}} distance={${lp.distance ?? 24}} castShadow />`
        );
      } else if (kind === 'directional') {
        lightLines.push(
          `      <directionalLight position={${pos}} color="${lp.color || '#ffffff'}" intensity={${lp.intensity ?? 2}} castShadow />`
        );
      } else {
        lightLines.push(
          `      <pointLight position={${pos}} color="${lp.color || '#ffd9a8'}" intensity={${lp.intensity ?? 12}} distance={${lp.distance ?? 24}} castShadow />`
        );
      }
      return;
    }

    let primaryMesh: THREE.Mesh | null = null;
    obj.traverse((c) => {
      if (!primaryMesh && (c as THREE.Mesh).isMesh) primaryMesh = c as THREE.Mesh;
    });
    if (!primaryMesh) return;

    const m = primaryMesh as THREE.Mesh;
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshPhysicalMaterial;
    const geoType = m.geometry?.type || 'BoxGeometry';
    const geoTagMap: Record<string, string> = {
      BoxGeometry: '<boxGeometry args={[1, 1, 1]} />',
      SphereGeometry: '<sphereGeometry args={[0.7, 36, 36]} />',
      CylinderGeometry: '<cylinderGeometry args={[0.6, 0.6, 1.4, 32]} />',
      ConeGeometry: '<coneGeometry args={[0.7, 1.4, 32]} />',
      TorusGeometry: '<torusGeometry args={[0.7, 0.24, 24, 64]} />',
      TorusKnotGeometry: '<torusKnotGeometry args={[0.72, 0.22, 160, 32]} />',
      CapsuleGeometry: '<capsuleGeometry args={[0.45, 0.8, 12, 24]} />',
      DodecahedronGeometry: '<dodecahedronGeometry args={[0.75, 0]} />',
      PlaneGeometry: '<planeGeometry args={[20, 20]} />',
    };
    const geoJsx = geoTagMap[geoType] || '/* Custom/Extruded GLB Mesh */ <boxGeometry args={[1, 1, 1]} />';

    const colorHex = mat?.color ? `#${mat.color.getHexString()}` : '#8b95a5';
    const isPhysical = mat?.type === 'MeshPhysicalMaterial';
    const matProps = [
      `color="${colorHex}"`,
      `metalness={${fmt(mat?.metalness ?? 0.2)}}`,
      `roughness={${fmt(mat?.roughness ?? 0.45)}}`,
      isPhysical && mat.clearcoat ? `clearcoat={${fmt(mat.clearcoat)}}` : '',
      isPhysical && mat.transmission ? `transmission={${fmt(mat.transmission)}} ior={${fmt(mat.ior || 1.5)}} thickness={${fmt(mat.thickness || 0.5)}}` : '',
      isPhysical && mat.sheen ? `sheen={${fmt(mat.sheen)}} sheenColor="#${mat.sheenColor?.getHexString() || 'ffffff'}"` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const matTag = isPhysical ? 'meshPhysicalMaterial' : 'meshStandardMaterial';

    meshLines.push(
      `      {/* ${obj.name || 'Object'} */}
      <mesh position={${pos}} rotation={${rot}} scale={${scl}} castShadow receiveShadow>
        ${geoJsx}
        <${matTag} ${matProps} />
      </mesh>`
    );
  });

  return `/**
 * Cerebro3D R3F 场景脚手架（保留基础几何体、材质与灯光结构）
 * 注意：导入的外部模型（GLB/FBX/OBJ）及多子网格组合将以占位盒呈现，
 * 请同步导出 .glb 并在项目中使用 @react-three/drei 的 useGLTF 加载完整模型。
 */
import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment${contactShadows ? ', ContactShadows' : ''} } from '@react-three/drei';

export default function ${safeCompName}() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '${backgroundColor}' }}>
      <Canvas shadows camera={{ position: [5.5, 3.8, 6.2], fov: 50 }} dpr={[1, 2]}>
        <color attach="background" args={['${backgroundColor}']} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[6, 10, 7]} intensity={1.5} castShadow />
${lightLines.join('\n')}
        <Environment preset="studio" />
${contactShadows ? '        <ContactShadows position={[0, 0.01, 0]} opacity={0.5} scale={20} blur={2.2} />\n' : ''}
${meshLines.join('\n\n')}

        <OrbitControls makeDefault enableDamping />
      </Canvas>
    </div>
  );
}
`;
}

export function downloadR3FCodeFile(code: string, projectTitle: string): string {
  const filename = `${sanitize(projectTitle)}_Scene.tsx`;
  downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), filename);
  return filename;
}
