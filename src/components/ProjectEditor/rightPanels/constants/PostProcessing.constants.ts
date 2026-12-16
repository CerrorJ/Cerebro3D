/**
 * 后期处理配置常量（电影级 HDR 校准默认值 + 5 套一键影视后期预设）
 */

import { PostProcessingConfig } from '../types/PostProcessing.types';

// 默认：纯净原生 WebGL2 MSAA 直出，无多余模糊与刺眼黄描边
export const DEFAULT_POST_PROCESSING_CONFIG: PostProcessingConfig = {
  antialiasing: {
    enabled: false,
  },
  outline: {
    enabled: false,
    edgeStrength: 3.0,
    edgeGlow: 0.2,
    edgeThickness: 1.5,
    visibleEdgeColor: '#3b82f6',
    hiddenEdgeColor: '#1d4ed8',
    showHiddenEdges: false,
  },
  bloom: {
    enabled: false,
    radius: 0.55,
    threshold: 0.92,
    strength: 0.42,
  },
  lut: {
    enabled: false,
    lutType: 'Cinematic',
    intensity: 0.65,
  },
  motionBlur: {
    enabled: false,
    decay: 0.72,
  },
  zoom: {
    enabled: false,
    focus: 6.5,
    aperture: 0.35,
    maxBlur: 0.012,
  },
  pixel: {
    enabled: false,
    pixelSize: 5.0,
    normalEdgeStrength: 1.0,
    depthEdgeStrength: 0.5,
  },
  halftone: {
    enabled: false,
    shape: 'dot',
    radius: 4.0,
    rotateR: 15.0,
    rotateG: 45.0,
    rotateB: 0.0,
    scatter: 0.0,
    blending: 0.85,
    blendingMode: 'linear',
    greyscale: false,
  },
  vignette: {
    enabled: false,
    offset: 1.08,
    darkness: 0.52,
  },
  colorGrading: {
    enabled: false,
    brightness: 0.0,
    contrast: 0.08,
    saturation: 0.1,
  },
  chromaticAberration: {
    enabled: false,
    offset: 0.0018,
  },
};

export interface StudioPostFxPreset {
  id: string;
  name: string;
  subtitle: string;
  config: PostProcessingConfig;
}

export const STUDIO_POSTFX_PRESETS: StudioPostFxPreset[] = [
  {
    id: 'raw-clean',
    name: '纯净原生直出',
    subtitle: '关闭后期 · 原生 MSAA 最锐利',
    config: DEFAULT_POST_PROCESSING_CONFIG,
  },
  {
    id: 'studio-polish',
    name: '商业棚拍质感',
    subtitle: '柔和 HDR 辉光 + 电影暗角 + 微提对比',
    config: {
      ...DEFAULT_POST_PROCESSING_CONFIG,
      bloom: { enabled: true, threshold: 0.92, strength: 0.36, radius: 0.55 },
      vignette: { enabled: true, offset: 1.12, darkness: 0.45 },
      colorGrading: { enabled: true, brightness: 0.01, contrast: 0.08, saturation: 0.08 },
    },
  },
  {
    id: 'cinema-teal',
    name: '电影青橙调色',
    subtitle: 'Cinematic LUT + 暗角 + 柔和高光',
    config: {
      ...DEFAULT_POST_PROCESSING_CONFIG,
      bloom: { enabled: true, threshold: 0.88, strength: 0.45, radius: 0.6 },
      lut: { enabled: true, lutType: 'Cinematic', intensity: 0.65 },
      vignette: { enabled: true, offset: 1.05, darkness: 0.58 },
    },
  },
  {
    id: 'macro-dof',
    name: '微距景深虚化',
    subtitle: '真实相机焦外散景 + 暗角聚焦',
    config: {
      ...DEFAULT_POST_PROCESSING_CONFIG,
      zoom: { enabled: true, focus: 6.2, aperture: 0.4, maxBlur: 0.014 },
      vignette: { enabled: true, offset: 1.1, darkness: 0.42 },
    },
  },
  {
    id: 'cyber-glow',
    name: '赛博霓虹色散',
    subtitle: '强辉光泛光 + 镜头色散 + 高饱和',
    config: {
      ...DEFAULT_POST_PROCESSING_CONFIG,
      bloom: { enabled: true, threshold: 0.72, strength: 0.78, radius: 0.68 },
      chromaticAberration: { enabled: true, offset: 0.0024 },
      colorGrading: { enabled: true, brightness: 0.0, contrast: 0.14, saturation: 0.22 },
      vignette: { enabled: true, offset: 1.02, darkness: 0.6 },
    },
  },
];
