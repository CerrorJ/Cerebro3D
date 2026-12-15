/**
 * 内置程序化棚拍 HDRI / IBL 环境贴图预设（零外网依赖，离线即时生成 PMREM 反射贴图）
 * 让金属、玻璃、陶瓷等 PBR 材质呈现专业级物理反射
 */

import * as THREE from 'three';

export type HdriPresetId = 'none' | 'studio-soft' | 'showroom-warm' | 'neon-studio' | 'daylight-sky';

export interface HdriPresetMeta {
  id: HdriPresetId;
  name: string;
  subtitle: string;
  previewGradient: string;
}

export const HDRI_PRESETS: HdriPresetMeta[] = [
  {
    id: 'studio-soft',
    name: '柔和棚拍',
    subtitle: '中性柔光箱与冷暖轮廓光',
    previewGradient: 'linear-gradient(135deg, #d8e2ef 0%, #3b4252 55%, #16181d 100%)',
  },
  {
    id: 'showroom-warm',
    name: '暖调展厅',
    subtitle: '艺廊暖白顶光与柔和地面漫反射',
    previewGradient: 'linear-gradient(135deg, #f3dec1 0%, #5b4938 55%, #1c1814 100%)',
  },
  {
    id: 'neon-studio',
    name: '冷暖双色',
    subtitle: '高对比蓝紫灯带金属反射',
    previewGradient: 'linear-gradient(135deg, #38bdf8 0%, #26293a 50%, #c084fc 100%)',
  },
  {
    id: 'daylight-sky',
    name: '自然天光',
    subtitle: '晴朗天穹渐变与太阳高光点',
    previewGradient: 'linear-gradient(180deg, #6ba4e8 0%, #cddff5 52%, #3a3d45 100%)',
  },
  {
    id: 'none',
    name: '关闭反射',
    subtitle: '仅保留场景直接光源',
    previewGradient: 'linear-gradient(135deg, #23272f 0%, #14161a 100%)',
  },
];

const envCache = new WeakMap<THREE.WebGLRenderer, Map<HdriPresetId, THREE.Texture>>();

function addLightCard(
  scene: THREE.Scene,
  color: number,
  intensity: number,
  size: [number, number],
  pos: [number, number, number],
  lookAt: [number, number, number] = [0, 0, 0]
) {
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(intensity),
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  scene.add(mesh);
}

function buildProceduralEnvScene(presetId: Exclude<HdriPresetId, 'none'>): THREE.Scene {
  const envScene = new THREE.Scene();

  if (presetId === 'studio-soft') {
    envScene.background = new THREE.Color('#181b21');
    // 顶部大柔光箱
    addLightCard(envScene, 0xffffff, 2.8, [14, 14], [0, 9, 0]);
    // 主侧柔光箱（偏暖白）
    addLightCard(envScene, 0xfff4e6, 2.4, [10, 6], [9, 4, 7]);
    // 辅侧冷光条
    addLightCard(envScene, 0xb8d4ff, 1.9, [8, 6], [-9, 3, -5]);
    // 背部轮廓灯带
    addLightCard(envScene, 0xe8f0ff, 2.0, [12, 3], [0, 4, -10]);
    // 地面柔反射板
    addLightCard(envScene, 0x262a33, 0.8, [22, 22], [0, -6, 0]);
  } else if (presetId === 'showroom-warm') {
    envScene.background = new THREE.Color('#1e1915');
    addLightCard(envScene, 0xffe8cc, 3.0, [14, 12], [0, 9, 0]);
    addLightCard(envScene, 0xffd5a6, 2.2, [9, 5], [9, 3.5, 6]);
    addLightCard(envScene, 0xfff5eb, 1.6, [8, 5], [-8, 3, 5]);
    addLightCard(envScene, 0x8f6b47, 0.9, [16, 4], [0, 2, -9]);
    addLightCard(envScene, 0x2c241d, 0.7, [22, 22], [0, -6, 0]);
  } else if (presetId === 'neon-studio') {
    envScene.background = new THREE.Color('#101218');
    addLightCard(envScene, 0xffffff, 1.6, [10, 4], [0, 9, 0]);
    addLightCard(envScene, 0x38bdf8, 3.8, [3.5, 11], [9, 3, 5]);
    addLightCard(envScene, 0xc084fc, 3.6, [3.5, 11], [-9, 3, -4]);
    addLightCard(envScene, 0x60a5fa, 2.4, [10, 2.5], [0, 2.5, -10]);
    addLightCard(envScene, 0x161922, 0.6, [22, 22], [0, -6, 0]);
  } else {
    // daylight-sky
    envScene.background = new THREE.Color('#6c9ad6');
    // 太阳高光点
    addLightCard(envScene, 0xfff8e7, 5.0, [4, 4], [10, 10, 8]);
    // 天穹顶光
    addLightCard(envScene, 0x9ec5f8, 2.0, [20, 20], [0, 12, 0]);
    // 地平线散射光带
    addLightCard(envScene, 0xdce8f7, 1.6, [24, 5], [0, 1, -12]);
    addLightCard(envScene, 0xdce8f7, 1.4, [24, 5], [0, 1, 12]);
    // 地面反射
    addLightCard(envScene, 0x383d46, 0.9, [26, 26], [0, -6, 0]);
  }

  return envScene;
}

export function getProceduralHdriTexture(
  renderer: THREE.WebGLRenderer,
  presetId: HdriPresetId
): THREE.Texture | null {
  if (presetId === 'none') return null;

  let rendererMap = envCache.get(renderer);
  if (!rendererMap) {
    rendererMap = new Map();
    envCache.set(renderer, rendererMap);
  }

  const cached = rendererMap.get(presetId);
  if (cached) return cached;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = buildProceduralEnvScene(presetId);
  const rt = pmrem.fromScene(envScene, 0.04);
  const texture = rt.texture;
  pmrem.dispose();

  // 释放临时几何体与材质
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });

  rendererMap.set(presetId, texture);
  return texture;
}
