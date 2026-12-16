/**
 * 天气与氛围配置常量（校准版：真实雨丝、柔和雪景、深邃大气雾 + 4 套氛围预设）
 */

import { WeatherConfig } from '../types/WeatherConfig.types';

export const DEFAULT_WEATHER_CONFIG: WeatherConfig = {
  fog: {
    enabled: false,
    type: 'Exponential',
    color: '#181c26',
    near: 6,
    far: 28,
    density: 0.048,
  },
  rain: {
    enabled: false,
    speed: 1.0,
    color: '#93c5fd',
    size: 0.55,
    arc: 12,
    opacity: 0.52,
    particleCount: 1800,
  },
  snow: {
    enabled: false,
    speed: 0.7,
    density: 0.9,
    size: 0.24,
    opacity: 0.82,
    color: '#eef6ff',
    particleCount: 1600,
  },
};

export interface StudioWeatherPreset {
  id: string;
  name: string;
  subtitle: string;
  config: WeatherConfig;
}

export const STUDIO_WEATHER_PRESETS: StudioWeatherPreset[] = [
  {
    id: 'clear',
    name: '晴朗无天气',
    subtitle: '关闭雾气、雨丝与飘雪',
    config: DEFAULT_WEATHER_CONFIG,
  },
  {
    id: 'studio-mist',
    name: '深邃大气雾',
    subtitle: '指数景深雾气，强化空间纵深感',
    config: {
      ...DEFAULT_WEATHER_CONFIG,
      fog: {
        enabled: true,
        type: 'Exponential',
        color: '#171b24',
        near: 5,
        far: 26,
        density: 0.055,
      },
    },
  },
  {
    id: 'night-rain',
    name: '微风夜雨',
    subtitle: '3D 倾斜雨丝 + 地面涟漪 + 冷雾氛围',
    config: {
      ...DEFAULT_WEATHER_CONFIG,
      fog: {
        enabled: true,
        type: 'Exponential',
        color: '#121824',
        near: 5,
        far: 24,
        density: 0.045,
      },
      rain: {
        enabled: true,
        speed: 1.15,
        color: '#93c5fd',
        size: 0.65,
        arc: 14,
        opacity: 0.56,
        particleCount: 2200,
      },
    },
  },
  {
    id: 'quiet-snow',
    name: '静谧飘雪',
    subtitle: '多层柔焦雪花 + 微风旋舞 + 寒雾',
    config: {
      ...DEFAULT_WEATHER_CONFIG,
      fog: {
        enabled: true,
        type: 'Exponential',
        color: '#1b2230',
        near: 6,
        far: 26,
        density: 0.038,
      },
      snow: {
        enabled: true,
        speed: 0.65,
        density: 1.0,
        size: 0.26,
        opacity: 0.86,
        color: '#f1f5f9',
        particleCount: 1800,
      },
    },
  },
];
