/**
 * 真实可打开的 3D 启动模板定义
 * 每个模板都会在编辑器中实例化真实的 3D 物体、光照与相机视角
 */

import type { BuiltinAssetKind, CreatePrimitiveOptions } from './primitiveFactory';
import type { LightingConfig } from '@/components/ProjectEditor/rightPanels/types/LightingConfig.types';
import { DEFAULT_LIGHTING_CONFIG } from '@/components/ProjectEditor/rightPanels/constants/LightingConfig.constants';

export type TemplateId = 'studio-stage' | 'material-lab' | 'architectural-blocks' | 'blank';

export interface TemplateObjectSpec {
  id: string;
  kind: BuiltinAssetKind;
  options: CreatePrimitiveOptions;
}

export interface StudioTemplate {
  id: TemplateId;
  name: string;
  subtitle: string;
  category: '产品展示' | '材质实验' | '空间构筑' | '空白画布';
  description: string;
  accentColor: string;
  backgroundColor: string;
  cameraPosition: { x: number; y: number; z: number };
  cameraTarget: { x: number; y: number; z: number };
  lightingOverrides?: Partial<LightingConfig>;
  objects: TemplateObjectSpec[];
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'studio-stage',
    name: '产品展示台',
    subtitle: '三点棚拍布光与展台雕塑',
    category: '产品展示',
    description: '内置三层组合展台、金属纽结主视觉、磨砂玻璃球与柔和三点棚拍光，开箱即用于产品打光与材质演示。',
    accentColor: '#3b82f6',
    backgroundColor: '#16181d',
    cameraPosition: { x: 5.5, y: 3.8, z: 6.2 },
    cameraTarget: { x: 0, y: 1.1, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#d8e4f5', intensity: 0.22 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff6e8',
        intensity: 2.8,
        position: { x: 6, y: 9.5, z: 7 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#bfd4f2',
        groundColor: '#1f222a',
        intensity: 0.55,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#7dd3fc',
        intensity: 34,
        distance: 28,
        position: { x: -5, y: 4.2, z: -4.5 },
      },
    },
    objects: [
      {
        id: 'tpl_stage_floor',
        kind: 'plane',
        options: {
          name: '棚拍地面',
          color: '#1b1e24',
          metalness: 0.08,
          roughness: 0.85,
          position: { x: 0, y: 0, z: 0 },
        },
      },
      {
        id: 'tpl_stage_pedestal',
        kind: 'studio-pedestal',
        options: {
          name: '主展示台',
          position: { x: 0, y: 0, z: 0 },
        },
      },
      {
        id: 'tpl_stage_hero',
        kind: 'torusKnot',
        options: {
          name: '主视觉雕塑',
          color: '#d4a656',
          metalness: 0.88,
          roughness: 0.2,
          position: { x: 0, y: 1.48, z: 0 },
        },
      },
      {
        id: 'tpl_stage_glass',
        kind: 'sphere',
        options: {
          name: '磨砂玻璃球',
          color: '#d8e6f5',
          metalness: 0.08,
          roughness: 0.18,
          opacity: 0.48,
          transparent: true,
          position: { x: -2.4, y: 0.72, z: 1.2 },
          scale: { x: 0.82, y: 0.82, z: 0.82 },
        },
      },
      {
        id: 'tpl_stage_pillar',
        kind: 'cylinder',
        options: {
          name: '哑光陪衬柱',
          color: '#3c4352',
          metalness: 0.15,
          roughness: 0.72,
          position: { x: 2.35, y: 0.65, z: -1.1 },
          scale: { x: 0.8, y: 0.8, z: 0.8 },
        },
      },
    ],
  },
  {
    id: 'material-lab',
    name: 'PBR 材质实验室',
    subtitle: '四联材质校准球与反射测试场',
    category: '材质实验',
    description: '标准金属、白瓷、黑曜石与磨砂玻璃四组材质球阵列，快速验证材质参数、光照衰减与后期泛光效果。',
    accentColor: '#d4a656',
    backgroundColor: '#15171b',
    cameraPosition: { x: 0, y: 3.4, z: 7.4 },
    cameraTarget: { x: 0, y: 0.9, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#e2e8f0', intensity: 0.24 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fffaf0',
        intensity: 2.9,
        position: { x: 5.5, y: 9.5, z: 6.5 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#c4d4ec',
        groundColor: '#242730',
        intensity: 0.6,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#93c5fd',
        intensity: 32,
        distance: 28,
        position: { x: -5, y: 4, z: -4 },
      },
    },
    objects: [
      {
        id: 'tpl_mat_floor',
        kind: 'plane',
        options: {
          name: '校准底面',
          color: '#1e2128',
          metalness: 0.1,
          roughness: 0.78,
          position: { x: 0, y: 0, z: 0 },
        },
      },
      {
        id: 'tpl_mat_gold',
        kind: 'sphere',
        options: {
          name: '拉丝黄铜球',
          color: '#d4a656',
          metalness: 0.92,
          roughness: 0.22,
          position: { x: -3.0, y: 0.85, z: 0 },
        },
      },
      {
        id: 'tpl_mat_ceramic',
        kind: 'sphere',
        options: {
          name: '釉面白瓷球',
          color: '#eceef2',
          metalness: 0.05,
          roughness: 0.14,
          position: { x: -1.0, y: 0.85, z: 0 },
        },
      },
      {
        id: 'tpl_mat_obsidian',
        kind: 'sphere',
        options: {
          name: '黑曜石球',
          color: '#1b1d22',
          metalness: 0.25,
          roughness: 0.12,
          position: { x: 1.0, y: 0.85, z: 0 },
        },
      },
      {
        id: 'tpl_mat_glass',
        kind: 'sphere',
        options: {
          name: '磨砂玻璃球',
          color: '#cce0f7',
          metalness: 0.05,
          roughness: 0.2,
          opacity: 0.45,
          transparent: true,
          position: { x: 3.0, y: 0.85, z: 0 },
        },
      },
    ],
  },
  {
    id: 'architectural-blocks',
    name: '建筑体块构成',
    subtitle: '包豪斯几何体块与剖切演示',
    category: '空间构筑',
    description: '由拱门构筑、工业台灯与几何雕塑组成的复合空间，适合测试实时阴影、剖切面与爆炸分解视图。',
    accentColor: '#b85d43',
    backgroundColor: '#17191e',
    cameraPosition: { x: 6.4, y: 4.4, z: 6.8 },
    cameraTarget: { x: 0, y: 1.2, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#e6dfd5', intensity: 0.25 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#ffedd5',
        intensity: 3.2,
        position: { x: 8, y: 12, z: 5.5 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#b8c4d4',
        groundColor: '#2c2926',
        intensity: 0.55,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#7dd3fc',
        intensity: 28,
        distance: 30,
        position: { x: -6, y: 4.5, z: -4 },
      },
    },
    objects: [
      {
        id: 'tpl_arch_floor',
        kind: 'plane',
        options: {
          name: '建筑地坪',
          color: '#22252b',
          metalness: 0.04,
          roughness: 0.9,
          position: { x: 0, y: 0, z: 0 },
        },
      },
      {
        id: 'tpl_arch_gate',
        kind: 'bauhaus-arch',
        options: {
          name: '包豪斯拱门',
          position: { x: -0.4, y: 0, z: -0.4 },
        },
      },
      {
        id: 'tpl_arch_lamp',
        kind: 'studio-lamp',
        options: {
          name: '工业台灯',
          position: { x: 2.3, y: 0, z: 1.1 },
          rotation: { x: 0, y: -0.6, z: 0 },
        },
      },
      {
        id: 'tpl_arch_block',
        kind: 'box',
        options: {
          name: '体块基准箱',
          color: '#4a5568',
          metalness: 0.12,
          roughness: 0.72,
          position: { x: -2.5, y: 0.55, z: 1.4 },
          scale: { x: 0.8, y: 0.8, z: 0.8 },
        },
      },
    ],
  },
  {
    id: 'blank',
    name: '空白场景',
    subtitle: '干净的三维画布，自由导入或搭建',
    category: '空白画布',
    description: '仅保留基础网格、默认主光与环境光，适合直接拖入 GLB / FBX / OBJ 模型或从零构建场景。',
    accentColor: '#687080',
    backgroundColor: '#181a1f',
    cameraPosition: { x: 6, y: 4, z: 6 },
    cameraTarget: { x: 0, y: 0, z: 0 },
    objects: [],
  },
];

export function getTemplateById(templateId?: string): StudioTemplate {
  return STUDIO_TEMPLATES.find((t) => t.id === templateId) || STUDIO_TEMPLATES[0];
}
