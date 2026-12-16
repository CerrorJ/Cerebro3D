/**
 * 渲染器配置常量（默认电影级 ACESFilmic 色调映射 + 曝光度控制 + 4 套商业渲染预设）
 */

import { RendererConfig } from '../types/RendererConfig.types';

export const DEFAULT_RENDERER_CONFIG: RendererConfig = {
  antialiasing: {
    enabled: true,
  },
  toneMapping: {
    type: 'ACESFilmic',
    exposure: 1.08,
  },
  frameRate: {
    type: '高帧率',
  },
  shadow: {
    enabled: true,
    type: 'PCF Soft',
  },
  globalIllumination: {
    enabled: false,
    bounce: true,
    shadowDistance: 16,
    cascadeSplits: 'practical',
    shadowMapSize: '2048 * 2048',
    lightIntensity: 1.15,
    lightColor: '#dbeafe',
    lightDirectionX: -0.6,
    lightDirectionY: 0.7,
    lightDirectionZ: -0.5,
  },
};

export interface StudioRendererPreset {
  id: string;
  name: string;
  subtitle: string;
  config: RendererConfig;
}

export const STUDIO_RENDERER_PRESETS: StudioRendererPreset[] = [
  {
    id: 'cinema-aces',
    name: '电影 ACES 棚拍',
    subtitle: '高光柔顺过渡 · PCF 柔影 · 2x 超清',
    config: DEFAULT_RENDERER_CONFIG,
  },
  {
    id: 'commercial-bright',
    name: '商业高亮产品',
    subtitle: '曝光 1.28 · 开启间接光补光',
    config: {
      ...DEFAULT_RENDERER_CONFIG,
      toneMapping: { type: 'ACESFilmic', exposure: 1.28 },
      globalIllumination: {
        ...DEFAULT_RENDERER_CONFIG.globalIllumination,
        enabled: true,
        bounce: true,
        lightIntensity: 1.25,
        lightColor: '#fff7ed',
      },
    },
  },
  {
    id: 'film-cineon',
    name: '胶片暗调质感',
    subtitle: 'Cineon 曲线 · 曝光 0.96 · 浓郁对比',
    config: {
      ...DEFAULT_RENDERER_CONFIG,
      toneMapping: { type: 'Cineon', exposure: 0.96 },
      shadow: { enabled: true, type: 'PCF Soft' },
    },
  },
  {
    id: 'perf-lite',
    name: '轻量流畅模式',
    subtitle: '1x 渲染分辨率 · 适合超大规模模型',
    config: {
      ...DEFAULT_RENDERER_CONFIG,
      frameRate: { type: '低帧率' },
      shadow: { enabled: true, type: 'Basic' },
      globalIllumination: { ...DEFAULT_RENDERER_CONFIG.globalIllumination, enabled: false },
    },
  },
];
