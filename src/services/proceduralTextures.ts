/**
 * 离线程序化 PBR 纹理生成引擎（Procedural Texture Generator）
 * 无需外网贴图 CDN，纯前端 Canvas 2D 实时合成可平铺（Seamless）的彩色漫反射贴图与凹凸/粗糙度贴图
 */

import * as THREE from 'three';
import { collectMeshes } from './primitiveFactory';

export type ProceduralTextureId =
  | 'walnut-wood'
  | 'carrara-marble'
  | 'carbon-fiber'
  | 'brushed-metal'
  | 'terrazzo'
  | 'ceramic-grid';

export interface ProceduralTexturePreset {
  id: ProceduralTextureId;
  name: string;
  description: string;
  metalness: number;
  roughness: number;
  bumpScale: number;
  previewCss: string;
}

export const PROCEDURAL_TEXTURE_PRESETS: ProceduralTexturePreset[] = [
  {
    id: 'walnut-wood',
    name: '胡桃木纹',
    description: '自然深胡桃木年轮纹理 + 细微木纹凹凸',
    metalness: 0.04,
    roughness: 0.62,
    bumpScale: 0.025,
    previewCss: 'repeating-linear-gradient(12deg, #5a3822 0 6px, #472a18 6px 12px, #6c4429 12px 17px)',
  },
  {
    id: 'carrara-marble',
    name: '爵士白大理石',
    description: '天然石材灰脉纹理 + 抛光低粗糙度',
    metalness: 0.05,
    roughness: 0.18,
    bumpScale: 0.008,
    previewCss: 'linear-gradient(135deg, #f3f4f6 0%, #d1d5db 48%, #f8fafc 60%, #9ca3af 100%)',
  },
  {
    id: 'carbon-fiber',
    name: '编织碳纤维',
    description: '2×2 斜纹编织碳纤维 + 高光清漆凹凸',
    metalness: 0.42,
    roughness: 0.28,
    bumpScale: 0.035,
    previewCss: 'repeating-conic-gradient(#1f232b 0% 25%, #2e3440 0% 50%) 50% / 10px 10px',
  },
  {
    id: 'brushed-metal',
    name: '拉丝不锈钢',
    description: '各向异性金属细拉丝纹理 + 高金属度',
    metalness: 0.92,
    roughness: 0.26,
    bumpScale: 0.015,
    previewCss: 'repeating-linear-gradient(0deg, #9ca3af 0 1px, #d1d5db 1px 3px, #6b7280 3px 4px)',
  },
  {
    id: 'terrazzo',
    name: '意式水磨石',
    description: '现代建筑多彩碎石骨料水磨石',
    metalness: 0.06,
    roughness: 0.42,
    bumpScale: 0.014,
    previewCss: 'radial-gradient(circle at 25% 30%, #c27858 3px, transparent 4px), radial-gradient(circle at 70% 65%, #475569 4px, transparent 5px), #d8d4cc',
  },
  {
    id: 'ceramic-grid',
    name: '建筑方砖',
    description: '极简建筑网格釉面方砖与接缝凹凸',
    metalness: 0.08,
    roughness: 0.34,
    bumpScale: 0.04,
    previewCss: 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, #cbd5e1 1px)',
  },
];

// 伪随机确定性噪声，确保刷新/重建纹理一致
function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function createTexturePair(id: ProceduralTextureId): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  if (id === 'walnut-wood') {
    ctx.fillStyle = '#5c3a23';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const wave =
        Math.sin((y / size) * Math.PI * 18) * 0.5 +
        Math.sin((y / size) * Math.PI * 46 + 1.2) * 0.3 +
        Math.sin((y / size) * Math.PI * 8) * 0.2;
      const shade = Math.round(wave * 18);
      ctx.fillStyle = `rgb(${92 + shade}, ${58 + Math.round(shade * 0.65)}, ${35 + Math.round(shade * 0.45)})`;
      ctx.fillRect(0, y, size, 1);

      const bv = Math.max(0, Math.min(255, 128 + shade * 2));
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(0, y, size, 1);
    }

    // 细长木纤维划纹
    for (let i = 0; i < 320; i++) {
      const x = hash2d(i, 1) * size;
      const y = hash2d(i, 2) * size;
      const len = 60 + hash2d(i, 3) * 180;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(32,16,8,0.22)' : 'rgba(145,98,62,0.16)';
      ctx.fillRect(x, y, len, 1.5);
      bctx.fillStyle = i % 2 === 0 ? 'rgba(60,60,60,0.35)' : 'rgba(190,190,190,0.25)';
      bctx.fillRect(x, y, len, 1.5);
    }
  } else if (id === 'carrara-marble') {
    ctx.fillStyle = '#eceef0';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#c0c0c0';
    bctx.fillRect(0, 0, size, size);

    // 柔和云雾底层
    for (let i = 0; i < 40; i++) {
      const cx = hash2d(i, 11) * size;
      const cy = hash2d(i, 12) * size;
      const r = 40 + hash2d(i, 13) * 110;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, 'rgba(180,186,196,0.16)');
      grad.addColorStop(1, 'rgba(236,238,240,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // 自然大理石斜向石脉
    for (let v = 0; v < 14; v++) {
      ctx.beginPath();
      bctx.beginPath();
      let x = hash2d(v, 21) * size;
      let y = 0;
      ctx.moveTo(x, y);
      bctx.moveTo(x, y);
      for (let step = 1; step <= 32; step++) {
        x += (hash2d(v * 31 + step, 22) - 0.36) * 28;
        y = (step / 32) * size;
        ctx.lineTo(x, y);
        bctx.lineTo(x, y);
      }
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(100,108,122,0.34)' : 'rgba(138,146,160,0.2)';
      ctx.lineWidth = 1 + hash2d(v, 23) * 3.5;
      ctx.stroke();

      bctx.strokeStyle = 'rgba(95,95,95,0.4)';
      bctx.lineWidth = 2;
      bctx.stroke();
    }
  } else if (id === 'carbon-fiber') {
    const cell = 16;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const idx = (x / cell + y / cell) % 2;
        const grad = ctx.createLinearGradient(
          x,
          y,
          idx === 0 ? x + cell : x,
          idx === 0 ? y : y + cell
        );
        if (idx === 0) {
          grad.addColorStop(0, '#14171d');
          grad.addColorStop(0.5, '#343b48');
          grad.addColorStop(1, '#14171d');
        } else {
          grad.addColorStop(0, '#101218');
          grad.addColorStop(0.5, '#272d38');
          grad.addColorStop(1, '#101218');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cell, cell);

        const bgrad = bctx.createLinearGradient(
          x,
          y,
          idx === 0 ? x + cell : x,
          idx === 0 ? y : y + cell
        );
        bgrad.addColorStop(0, '#404040');
        bgrad.addColorStop(0.5, '#e8e8e8');
        bgrad.addColorStop(1, '#404040');
        bctx.fillStyle = bgrad;
        bctx.fillRect(x, y, cell, cell);
      }
    }
  } else if (id === 'brushed-metal') {
    ctx.fillStyle = '#bcc3ce';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const n = (hash2d(y, 51) - 0.5) * 32;
      const c = Math.max(120, Math.min(235, Math.round(188 + n)));
      ctx.fillStyle = `rgb(${c},${c + 2},${c + 6})`;
      ctx.fillRect(0, y, size, 1);

      const bv = Math.max(40, Math.min(220, Math.round(128 + n * 2.2)));
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(0, y, size, 1);
    }
  } else if (id === 'terrazzo') {
    ctx.fillStyle = '#ddd8cf';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, size, size);

    const palette = ['#2f3542', '#b85d43', '#c8a463', '#64748b', '#94a3b8', '#f1ece4', '#4a5568'];
    for (let i = 0; i < 240; i++) {
      const cx = hash2d(i, 61) * size;
      const cy = hash2d(i, 62) * size;
      const sides = 3 + Math.floor(hash2d(i, 63) * 4);
      const r = 5 + hash2d(i, 64) * 16;
      const color = palette[Math.floor(hash2d(i, 65) * palette.length)];

      ctx.beginPath();
      bctx.beginPath();
      for (let s = 0; s < sides; s++) {
        const ang = (s / sides) * Math.PI * 2 + hash2d(i, 70 + s);
        const rr = r * (0.65 + hash2d(i + s, 77) * 0.55);
        const px = cx + Math.cos(ang) * rr;
        const py = cy + Math.sin(ang) * rr;
        if (s === 0) {
          ctx.moveTo(px, py);
          bctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
          bctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      bctx.closePath();
      bctx.fillStyle = '#e4e4e4';
      bctx.fill();
    }
  } else {
    // ceramic-grid
    const tiles = 8;
    const step = size / tiles;
    ctx.fillStyle = '#9aa3b2';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, 0, size, size);

    for (let ty = 0; ty < tiles; ty++) {
      for (let tx = 0; tx < tiles; tx++) {
        const v = Math.round(216 + (hash2d(tx, ty) - 0.5) * 14);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);
        bctx.fillStyle = '#ececec';
        bctx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 8;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

/**
 * 将程序化 PBR 纹理一键应用到选中对象（保留金属度/粗糙度/凹凸质感）
 */
export function applyProceduralTextureToObject(
  object: THREE.Object3D,
  presetId: ProceduralTextureId,
  repeatX = 2,
  repeatY = 2
): boolean {
  const preset = PROCEDURAL_TEXTURE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return false;

  const meshes = collectMeshes(object);
  if (meshes.length === 0) return false;

  const { map, bumpMap } = createTexturePair(presetId);
  map.repeat.set(repeatX, repeatY);
  bumpMap.repeat.set(repeatX, repeatY);

  meshes.forEach((mesh) => {
    const mat = new THREE.MeshPhysicalMaterial({
      name: preset.name,
      color: new THREE.Color('#ffffff'),
      map,
      bumpMap,
      bumpScale: preset.bumpScale,
      metalness: preset.metalness,
      roughness: preset.roughness,
      clearcoat: presetId === 'carbon-fiber' || presetId === 'carrara-marble' ? 0.55 : 0.1,
      clearcoatRoughness: 0.14,
    });
    mesh.material = mat;
    mat.needsUpdate = true;
  });

  object.userData = {
    ...object.userData,
    proceduralTextureId: presetId,
  };

  return true;
}

/**
 * 实时调节对象材质所有已挂载贴图的 UV 平铺与旋转
 */
export function updateObjectTextureUV(
  object: THREE.Object3D,
  repeatX: number,
  repeatY: number,
  rotationDeg = 0
): void {
  const meshes = collectMeshes(object);
  const rad = THREE.MathUtils.degToRad(rotationDeg);
  const texProps = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap', 'aoMap', 'displacementMap'];

  meshes.forEach((mesh) => {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m: any) => {
      if (!m) return;
      texProps.forEach((prop) => {
        const tex = m[prop] as THREE.Texture | undefined;
        if (tex && tex.isTexture) {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(Math.max(0.1, repeatX), Math.max(0.1, repeatY));
          tex.center.set(0.5, 0.5);
          tex.rotation = rad;
          tex.needsUpdate = true;
        }
      });
    });
  });
}
