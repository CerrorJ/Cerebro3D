/**
 * 无代码状态与交互触发器（States & Events） + 独立可拖拽场景光源工厂
 */

import * as THREE from 'three';

/* ============================================================================
 * 1. 无代码交互状态（States & Events）
 * ========================================================================== */

export type InteractionTrigger = 'click' | 'hover';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ObjectInteractionConfig {
  enabled: boolean;
  trigger: InteractionTrigger;
  duration: number; // 秒，如 0.45
  positionOffset: Vec3;
  rotationOffsetDeg: Vec3;
  scaleMultiplier: Vec3;
  changeColor: boolean;
  targetColor: string;
  toggleVisibility: boolean;
}

export const DEFAULT_INTERACTION_CONFIG: ObjectInteractionConfig = {
  enabled: false,
  trigger: 'click',
  duration: 0.45,
  positionOffset: { x: 0, y: 0.5, z: 0 },
  rotationOffsetDeg: { x: 0, y: 45, z: 0 },
  scaleMultiplier: { x: 1.08, y: 1.08, z: 1.08 },
  changeColor: false,
  targetColor: '#3b82f6',
  toggleVisibility: false,
};

export interface InteractionPreset {
  id: string;
  name: string;
  description: string;
  config: ObjectInteractionConfig;
}

export const INTERACTION_PRESETS: InteractionPreset[] = [
  {
    id: 'hover-float',
    name: '悬停轻浮高亮',
    description: '鼠标悬停时轻盈浮起并微幅放大',
    config: {
      enabled: true,
      trigger: 'hover',
      duration: 0.35,
      positionOffset: { x: 0, y: 0.38, z: 0 },
      rotationOffsetDeg: { x: 0, y: 12, z: 0 },
      scaleMultiplier: { x: 1.08, y: 1.08, z: 1.08 },
      changeColor: true,
      targetColor: '#60a5fa',
      toggleVisibility: false,
    },
  },
  {
    id: 'click-spin',
    name: '点击旋转 90°',
    description: '点击后平滑旋转展示侧面细节',
    config: {
      enabled: true,
      trigger: 'click',
      duration: 0.55,
      positionOffset: { x: 0, y: 0, z: 0 },
      rotationOffsetDeg: { x: 0, y: 90, z: 0 },
      scaleMultiplier: { x: 1, y: 1, z: 1 },
      changeColor: false,
      targetColor: '#3b82f6',
      toggleVisibility: false,
    },
  },
  {
    id: 'click-open-lid',
    name: '点击弹开升起',
    description: '适合箱盖、拆解展示或交互开关',
    config: {
      enabled: true,
      trigger: 'click',
      duration: 0.5,
      positionOffset: { x: 0, y: 1.1, z: 0 },
      rotationOffsetDeg: { x: -28, y: 0, z: 0 },
      scaleMultiplier: { x: 1, y: 1, z: 1 },
      changeColor: false,
      targetColor: '#3b82f6',
      toggleVisibility: false,
    },
  },
  {
    id: 'click-zoom',
    name: '点击放大聚焦',
    description: '点击后等比放大突出展示',
    config: {
      enabled: true,
      trigger: 'click',
      duration: 0.4,
      positionOffset: { x: 0, y: 0.25, z: 0 },
      rotationOffsetDeg: { x: 0, y: 0, z: 0 },
      scaleMultiplier: { x: 1.28, y: 1.28, z: 1.28 },
      changeColor: false,
      targetColor: '#f59e0b',
      toggleVisibility: false,
    },
  },
];

/* ============================================================================
 * 2. 独立可拖拽场景光源对象（Point / Spot / Directional / Softbox Fill）
 * ========================================================================== */

export type SceneLightKind = 'point' | 'spot' | 'directional' | 'softbox';

export interface SceneLightParams {
  color: string;
  intensity: number;
  distance: number;
  angleDeg: number; // 仅聚光灯
  castShadow: boolean;
}

export interface SceneLightMeta {
  kind: SceneLightKind;
  name: string;
  description: string;
  defaultColor: string;
  defaultIntensity: number;
  defaultPosition: [number, number, number];
}

export const SCENE_LIGHT_ASSETS: SceneLightMeta[] = [
  {
    kind: 'point',
    name: '点光源 (Point)',
    description: '全向点光源，可在视口直接拖拽位置实时布光',
    defaultColor: '#ffd9a8',
    defaultIntensity: 12,
    defaultPosition: [2.4, 3.2, 2.2],
  },
  {
    kind: 'spot',
    name: '聚光灯 (Spot)',
    description: '锥形聚光灯，适合重点打亮主角模型与投影',
    defaultColor: '#fff6e8',
    defaultIntensity: 24,
    defaultPosition: [-2.8, 4.5, 2.8],
  },
  {
    kind: 'directional',
    name: '平行主光 (Sun)',
    description: '可自由移动方向的平行主光源',
    defaultColor: '#ffffff',
    defaultIntensity: 2.2,
    defaultPosition: [4, 6, 4],
  },
  {
    kind: 'softbox',
    name: '棚拍柔光箱',
    description: '摄影棚冷暖补光灯板，带发光面板视觉指引',
    defaultColor: '#93c5fd',
    defaultIntensity: 14,
    defaultPosition: [-3.5, 2.4, -1.6],
  },
];

export function createSceneLightObject(
  kind: SceneLightKind,
  customParams?: Partial<SceneLightParams>,
  customName?: string
): THREE.Group {
  const meta = SCENE_LIGHT_ASSETS.find((m) => m.kind === kind) || SCENE_LIGHT_ASSETS[0];
  const params: SceneLightParams = {
    color: customParams?.color || meta.defaultColor,
    intensity: customParams?.intensity ?? meta.defaultIntensity,
    distance: customParams?.distance ?? 24,
    angleDeg: customParams?.angleDeg ?? 38,
    castShadow: customParams?.castShadow ?? true,
  };

  const group = new THREE.Group();
  group.name = customName || meta.name;
  group.position.set(...meta.defaultPosition);

  const colorObj = new THREE.Color(params.color);

  // 1. 真实 Three.js 光源
  if (kind === 'point' || kind === 'softbox') {
    const light = new THREE.PointLight(colorObj, params.intensity, params.distance, 1.4);
    light.name = '__scene_light_source';
    light.castShadow = params.castShadow;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0005;
    group.add(light);
  } else if (kind === 'spot') {
    const light = new THREE.SpotLight(
      colorObj,
      params.intensity,
      params.distance,
      THREE.MathUtils.degToRad(params.angleDeg),
      0.45,
      1.2
    );
    light.name = '__scene_light_source';
    light.castShadow = params.castShadow;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0005;
    const target = new THREE.Object3D();
    target.name = '__scene_light_target';
    target.position.set(0, -3.2, 0);
    group.add(target);
    light.target = target;
    group.add(light);
  } else {
    const light = new THREE.DirectionalLight(colorObj, params.intensity);
    light.name = '__scene_light_source';
    light.castShadow = params.castShadow;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0005;
    const target = new THREE.Object3D();
    target.name = '__scene_light_target';
    target.position.set(-2.5, -4, -2.5);
    group.add(target);
    light.target = target;
    group.add(light);
  }

  // 2. 视口可选中/可拖拽的灯光辅助实体（预览模式与透明渲染时自动隐藏）
  const gizmoGroup = new THREE.Group();
  gizmoGroup.name = '__scene_light_gizmo';

  const bulbMat = new THREE.MeshBasicMaterial({
    color: colorObj,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: colorObj,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });

  if (kind === 'softbox') {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.08), bulbMat);
    panel.name = '__scene_light_gizmo_mesh';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.8, 0.14), wireMat);
    frame.name = '__scene_light_gizmo_wire';
    gizmoGroup.add(panel, frame);
  } else if (kind === 'spot') {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), bulbMat);
    bulb.name = '__scene_light_gizmo_mesh';
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 14, 1, true), wireMat);
    cone.name = '__scene_light_gizmo_wire';
    cone.position.y = -0.58;
    gizmoGroup.add(bulb, cone);
  } else {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), bulbMat);
    bulb.name = '__scene_light_gizmo_mesh';
    const halo = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), wireMat);
    halo.name = '__scene_light_gizmo_wire';
    gizmoGroup.add(bulb, halo);
  }

  group.add(gizmoGroup);

  group.userData = {
    isSceneLight: true,
    lightKind: kind,
    lightParams: params,
  };

  return group;
}

/**
 * 实时更新独立场景光源的参数（颜色、强度、距离、聚光角、阴影）
 */
export function updateSceneLightParams(
  group: THREE.Object3D,
  updates: Partial<SceneLightParams>
): SceneLightParams | null {
  if (!group.userData?.isSceneLight) return null;
  const next: SceneLightParams = {
    ...(group.userData.lightParams as SceneLightParams),
    ...updates,
  };
  group.userData.lightParams = next;

  const colorObj = new THREE.Color(next.color);
  group.traverse((child) => {
    if (child instanceof THREE.Light) {
      child.color.copy(colorObj);
      child.intensity = next.intensity;
      child.castShadow = next.castShadow;
      if ('distance' in child) {
        (child as THREE.PointLight).distance = next.distance;
      }
      if (child instanceof THREE.SpotLight) {
        child.angle = THREE.MathUtils.degToRad(Math.max(5, Math.min(85, next.angleDeg)));
      }
    } else if (child instanceof THREE.Mesh && child.name.startsWith('__scene_light_gizmo')) {
      const mat = child.material as THREE.MeshBasicMaterial;
      if (mat?.color) {
        mat.color.copy(colorObj);
        mat.needsUpdate = true;
      }
    }
  });

  return next;
}
