/**
 * 灯光配置相关常量（物理校准摄影棚三点布光 + 5 套影视/商业灯光预设）
 */

import { LightingConfig } from '../types/LightingConfig.types';

/**
 * 默认灯光配置 — 摄影棚三点布光（物理光照校准：主暖光 + 天地补光 + 冷色轮廓光）
 */
export const DEFAULT_LIGHTING_CONFIG: LightingConfig = {
  ambient: {
    enabled: true,
    intensity: 0.22,
    color: '#d8e4f5',
  },
  directional: {
    enabled: true,
    intensity: 2.8,
    color: '#fff6e8',
    position: { x: 6, y: 9.5, z: 7 },
    castShadow: true,
    shadowMapSize: 2048,
  },
  hemisphere: {
    enabled: true,
    skyColor: '#bfd4f2',
    groundColor: '#1f222a',
    intensity: 0.55,
    position: { x: 0, y: 10, z: 0 },
  },
  point: {
    enabled: true,
    color: '#7dd3fc',
    intensity: 34,
    distance: 28,
    decay: 2,
    position: { x: -5, y: 4.2, z: -4.5 },
    castShadow: false,
    shadowMapSize: 1024,
  },
  spot: {
    enabled: false,
    color: '#ffe5c4',
    intensity: 85,
    distance: 36,
    angle: 0.52,
    penumbra: 0.65,
    decay: 2,
    position: { x: 4.5, y: 8.5, z: 5 },
    target: { x: 0, y: 0.8, z: 0 },
    castShadow: true,
    shadowMapSize: 2048,
  },
};

export interface StudioLightingPreset {
  id: string;
  name: string;
  subtitle: string;
  swatch: string;
  config: LightingConfig;
}

export const STUDIO_LIGHTING_PRESETS: StudioLightingPreset[] = [
  {
    id: 'studio-3point',
    name: '摄影棚三点光',
    subtitle: '暖主光 + 冷轮廓光 + 柔补光',
    swatch: 'linear-gradient(135deg, #fff3df 0%, #3b82f6 100%)',
    config: DEFAULT_LIGHTING_CONFIG,
  },
  {
    id: 'dramatic-spot',
    name: '戏剧聚光展台',
    subtitle: '暗调背景 + 顶聚光束 + 边缘冷光',
    swatch: 'linear-gradient(135deg, #fbbf24 0%, #111827 75%)',
    config: {
      ambient: { enabled: true, intensity: 0.08, color: '#94a3b8' },
      directional: {
        enabled: true,
        intensity: 0.85,
        color: '#dbeafe',
        position: { x: -6, y: 7, z: -5 },
        castShadow: false,
        shadowMapSize: 1024,
      },
      hemisphere: {
        enabled: true,
        skyColor: '#334155',
        groundColor: '#090b10',
        intensity: 0.28,
        position: { x: 0, y: 10, z: 0 },
      },
      point: {
        enabled: true,
        color: '#60a5fa',
        intensity: 28,
        distance: 24,
        decay: 2,
        position: { x: -4.2, y: 3.2, z: -4.2 },
        castShadow: false,
        shadowMapSize: 1024,
      },
      spot: {
        enabled: true,
        color: '#ffecd1',
        intensity: 135,
        distance: 36,
        angle: 0.44,
        penumbra: 0.72,
        decay: 2,
        position: { x: 3.2, y: 8.8, z: 4.0 },
        target: { x: 0, y: 0.6, z: 0 },
        castShadow: true,
        shadowMapSize: 2048,
      },
    },
  },
  {
    id: 'cyber-duotone',
    name: '赛博冷暖双色',
    subtitle: '青蓝主光 + 品红侧逆光',
    swatch: 'linear-gradient(135deg, #06b6d4 0%, #ec4899 100%)',
    config: {
      ambient: { enabled: true, intensity: 0.14, color: '#a5b4fc' },
      directional: {
        enabled: true,
        intensity: 1.9,
        color: '#38bdf8',
        position: { x: 6, y: 7.5, z: 5 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        enabled: true,
        skyColor: '#1e1b4b',
        groundColor: '#0f172a',
        intensity: 0.45,
        position: { x: 0, y: 10, z: 0 },
      },
      point: {
        enabled: true,
        color: '#f472b6',
        intensity: 65,
        distance: 28,
        decay: 2,
        position: { x: -4.8, y: 3.6, z: -3.5 },
        castShadow: false,
        shadowMapSize: 1024,
      },
      spot: {
        enabled: true,
        color: '#fb923c',
        intensity: 75,
        distance: 32,
        angle: 0.56,
        penumbra: 0.75,
        decay: 2,
        position: { x: 4.5, y: 6.5, z: -4.5 },
        target: { x: 0, y: 0.8, z: 0 },
        castShadow: false,
        shadowMapSize: 1024,
      },
    },
  },
  {
    id: 'daylight-arch',
    name: '自然建筑日光',
    subtitle: '晴朗天光 + 通透暖阳高对比阴影',
    swatch: 'linear-gradient(135deg, #fef08a 0%, #60a5fa 100%)',
    config: {
      ambient: { enabled: true, intensity: 0.35, color: '#e0f2fe' },
      directional: {
        enabled: true,
        intensity: 3.6,
        color: '#fff9eb',
        position: { x: 9, y: 13, z: 6 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        enabled: true,
        skyColor: '#93c5fd',
        groundColor: '#475569',
        intensity: 0.85,
        position: { x: 0, y: 15, z: 0 },
      },
      point: {
        enabled: false,
        color: '#ffffff',
        intensity: 20,
        distance: 25,
        decay: 2,
        position: { x: -4, y: 4, z: -4 },
        castShadow: false,
        shadowMapSize: 1024,
      },
      spot: {
        enabled: false,
        color: '#ffffff',
        intensity: 60,
        distance: 35,
        angle: 0.5,
        penumbra: 0.5,
        decay: 2,
        position: { x: 4, y: 9, z: 4 },
        target: { x: 0, y: 0, z: 0 },
        castShadow: false,
        shadowMapSize: 1024,
      },
    },
  },
  {
    id: 'dark-rim',
    name: '极简暗调轮廓',
    subtitle: '高级黑金质感 + 强轮廓高光',
    swatch: 'linear-gradient(135deg, #f59e0b 0%, #09090b 80%)',
    config: {
      ambient: { enabled: true, intensity: 0.1, color: '#9ca3af' },
      directional: {
        enabled: true,
        intensity: 1.65,
        color: '#fde68a',
        position: { x: -5.5, y: 6.5, z: -6.5 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        enabled: true,
        skyColor: '#27272a',
        groundColor: '#09090b',
        intensity: 0.32,
        position: { x: 0, y: 10, z: 0 },
      },
      point: {
        enabled: true,
        color: '#f59e0b',
        intensity: 48,
        distance: 24,
        decay: 2,
        position: { x: 4.5, y: 3.4, z: 3.8 },
        castShadow: false,
        shadowMapSize: 1024,
      },
      spot: {
        enabled: false,
        color: '#ffffff',
        intensity: 75,
        distance: 32,
        angle: 0.45,
        penumbra: 0.6,
        decay: 2,
        position: { x: 0, y: 8, z: 5 },
        target: { x: 0, y: 1, z: 0 },
        castShadow: false,
        shadowMapSize: 1024,
      },
    },
  },
];
