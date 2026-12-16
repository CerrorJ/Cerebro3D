/**
 * 内置 3D 几何体、组合道具与 PBR 材质预设工厂
 * 支撑工具栏快速创建、底部资产库、材质球预设一键应用与真实 Three.js 双向同步
 */

import * as THREE from 'three';

export type PrimitiveType =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'torusKnot'
  | 'plane'
  | 'capsule'
  | 'dodecahedron';

export type PropAssemblyType =
  | 'studio-pedestal'
  | 'bauhaus-arch'
  | 'studio-lamp'
  | 'pbr-orb';

export type BuiltinAssetKind = PrimitiveType | PropAssemblyType;

export interface MaterialPreset {
  id: string;
  name: string;
  category: 'metal' | 'ceramic' | 'matte' | 'glass' | 'emissive';
  color: string;
  metalness: number;
  roughness: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transparent?: boolean;
  clearcoat?: number;
  clearcoatRoughness?: number;
  transmission?: number;
  ior?: number;
  thickness?: number;
  sheen?: number;
  sheenRoughness?: number;
  sheenColor?: string;
  previewGradient: string;
}

export interface PrimitiveAssetMeta {
  kind: BuiltinAssetKind;
  name: string;
  category: 'primitive' | 'assembly';
  description: string;
  defaultColor: string;
  defaultMetalness?: number;
  defaultRoughness?: number;
}

export const PRIMITIVE_ASSETS: PrimitiveAssetMeta[] = [
  {
    kind: 'box',
    name: '立方体',
    category: 'primitive',
    description: '标准 1×1×1 方体，适合体块搭建与基准参照',
    defaultColor: '#8b95a5',
    defaultMetalness: 0.12,
    defaultRoughness: 0.55,
  },
  {
    kind: 'sphere',
    name: '球体',
    category: 'primitive',
    description: '高细分平滑球体，适合光影与材质测试',
    defaultColor: '#cbd5e1',
    defaultMetalness: 0.25,
    defaultRoughness: 0.3,
  },
  {
    kind: 'cylinder',
    name: '圆柱体',
    category: 'primitive',
    description: '32 段圆柱，适合柱体、机械件与底座',
    defaultColor: '#94a3b8',
    defaultMetalness: 0.2,
    defaultRoughness: 0.45,
  },
  {
    kind: 'cone',
    name: '圆锥体',
    category: 'primitive',
    description: '标准圆锥几何体',
    defaultColor: '#a8a29e',
    defaultMetalness: 0.1,
    defaultRoughness: 0.6,
  },
  {
    kind: 'torus',
    name: '圆环',
    category: 'primitive',
    description: '平滑圆环，适合工业装饰与光效反射',
    defaultColor: '#d6a45b',
    defaultMetalness: 0.85,
    defaultRoughness: 0.22,
  },
  {
    kind: 'torusKnot',
    name: '环面纽结',
    category: 'primitive',
    description: '高曲率雕塑形态，极佳的 PBR 高光测试体',
    defaultColor: '#5b8def',
    defaultMetalness: 0.65,
    defaultRoughness: 0.2,
  },
  {
    kind: 'capsule',
    name: '胶囊体',
    category: 'primitive',
    description: '圆角胶囊形态，适合产品造型与角色占位',
    defaultColor: '#a1a1aa',
    defaultMetalness: 0.15,
    defaultRoughness: 0.4,
  },
  {
    kind: 'dodecahedron',
    name: '十二面体',
    category: 'primitive',
    description: '低面数多面体雕塑几何',
    defaultColor: '#64748b',
    defaultMetalness: 0.35,
    defaultRoughness: 0.35,
  },
  {
    kind: 'plane',
    name: '平面地板',
    category: 'primitive',
    description: '水平展示地面，默认开启接收阴影',
    defaultColor: '#262930',
    defaultMetalness: 0.05,
    defaultRoughness: 0.85,
  },
];

export const ASSEMBLY_ASSETS: PrimitiveAssetMeta[] = [
  {
    kind: 'studio-pedestal',
    name: '产品展台',
    category: 'assembly',
    description: '三层组合展台（支持子网格选择与爆炸视图）',
    defaultColor: '#2e333d',
  },
  {
    kind: 'bauhaus-arch',
    name: '建筑拱门',
    category: 'assembly',
    description: '几何构筑拱门组合体块',
    defaultColor: '#c4b8a8',
  },
  {
    kind: 'studio-lamp',
    name: '工业台灯',
    category: 'assembly',
    description: '多部件灯具组合（底座、支架、灯罩与柔光灯泡）',
    defaultColor: '#374151',
  },
  {
    kind: 'pbr-orb',
    name: '材质展示器',
    category: 'assembly',
    description: '经典材质球与嵌套核心底座',
    defaultColor: '#d4af37',
  },
];

export const MATERIAL_PRESETS: MaterialPreset[] = [
  {
    id: 'matte-clay',
    name: '哑光素模',
    category: 'matte',
    color: '#c7c3bc',
    metalness: 0.02,
    roughness: 0.88,
    previewGradient: 'radial-gradient(circle at 32% 28%, #e2dfd9, #9a968f)',
  },
  {
    id: 'anodized-aluminum',
    name: '阳极铝',
    category: 'metal',
    color: '#aeb6c2',
    metalness: 0.88,
    roughness: 0.28,
    previewGradient: 'radial-gradient(circle at 30% 25%, #e2e8f0, #64748b)',
  },
  {
    id: 'brushed-gold',
    name: '拉丝黄铜',
    category: 'metal',
    color: '#d4a656',
    metalness: 0.92,
    roughness: 0.24,
    previewGradient: 'radial-gradient(circle at 30% 25%, #f5d68e, #8c6223)',
  },
  {
    id: 'obsidian',
    name: '黑曜石',
    category: 'ceramic',
    color: '#1b1d22',
    metalness: 0.2,
    roughness: 0.14,
    previewGradient: 'radial-gradient(circle at 30% 25%, #464c59, #0d0e11)',
  },
  {
    id: 'ceramic-white',
    name: '釉面白瓷',
    category: 'ceramic',
    color: '#eceef2',
    metalness: 0.05,
    roughness: 0.16,
    previewGradient: 'radial-gradient(circle at 30% 25%, #ffffff, #b4bac6)',
  },
  {
    id: 'frosted-glass',
    name: '磨砂玻璃',
    category: 'glass',
    color: '#d8e6f5',
    metalness: 0.05,
    roughness: 0.22,
    opacity: 0.42,
    transparent: true,
    previewGradient: 'radial-gradient(circle at 30% 25%, rgba(235,245,255,0.9), rgba(130,165,205,0.35))',
  },
  {
    id: 'studio-cobalt',
    name: '工业钴蓝',
    category: 'ceramic',
    color: '#3b6fd8',
    metalness: 0.22,
    roughness: 0.34,
    previewGradient: 'radial-gradient(circle at 30% 25%, #74a2ff, #1d3e8a)',
  },
  {
    id: 'warm-terracotta',
    name: '赤陶红褐',
    category: 'matte',
    color: '#b85d43',
    metalness: 0.05,
    roughness: 0.78,
    previewGradient: 'radial-gradient(circle at 30% 25%, #d98268, #733422)',
  },
  {
    id: 'emissive-core',
    name: '柔光灯体',
    category: 'emissive',
    color: '#fff4de',
    metalness: 0.0,
    roughness: 0.3,
    emissive: '#ffd28a',
    emissiveIntensity: 1.4,
    previewGradient: 'radial-gradient(circle at 35% 30%, #fffbeb, #d99b38)',
  },
  {
    id: 'car-paint-crimson',
    name: '车漆清漆红',
    category: 'ceramic',
    color: '#b91c1c',
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    previewGradient: 'radial-gradient(circle at 28% 24%, #ff9999, #dc2626 42%, #450a0a)',
  },
  {
    id: 'crystal-glass',
    name: '真水晶玻璃',
    category: 'glass',
    color: '#eef6ff',
    metalness: 0.0,
    roughness: 0.05,
    transmission: 0.96,
    ior: 1.52,
    thickness: 1.4,
    clearcoat: 0.8,
    clearcoatRoughness: 0.04,
    previewGradient: 'radial-gradient(circle at 30% 25%, #ffffff, #bae6fd 50%, #3b82f644)',
  },
  {
    id: 'velvet-indigo',
    name: '天鹅绒丝绒',
    category: 'matte',
    color: '#2e2a5c',
    metalness: 0.0,
    roughness: 0.88,
    sheen: 1.0,
    sheenRoughness: 0.38,
    sheenColor: '#a5b4fc',
    previewGradient: 'radial-gradient(circle at 30% 26%, #818cf8, #312e81 55%, #1e1b4b)',
  },
];

export interface CreatePrimitiveOptions {
  name?: string;
  color?: string;
  metalness?: number;
  roughness?: number;
  opacity?: number;
  transparent?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number }; // 弧度
  scale?: { x: number; y: number; z: number };
  geometryParams?: ParametricGeometryParams;
}

export type ParametricGeometryParams = Record<string, number>;

export interface ParametricFieldSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  integer?: boolean;
}

export const PARAMETRIC_FIELD_SCHEMAS: Record<PrimitiveType, ParametricFieldSpec[]> = {
  box: [
    { key: 'width', label: '宽度 (W)', min: 0.1, max: 20, step: 0.1 },
    { key: 'height', label: '高度 (H)', min: 0.1, max: 20, step: 0.1 },
    { key: 'depth', label: '深度 (D)', min: 0.1, max: 20, step: 0.1 },
    { key: 'segments', label: '细分段数', min: 1, max: 16, step: 1, integer: true },
  ],
  sphere: [
    { key: 'radius', label: '半径', min: 0.1, max: 10, step: 0.05 },
    { key: 'widthSegments', label: '经度分段', min: 6, max: 96, step: 2, integer: true },
    { key: 'heightSegments', label: '纬度分段', min: 4, max: 64, step: 2, integer: true },
  ],
  cylinder: [
    { key: 'radiusTop', label: '顶部半径', min: 0, max: 10, step: 0.05 },
    { key: 'radiusBottom', label: '底部半径', min: 0, max: 10, step: 0.05 },
    { key: 'height', label: '高度', min: 0.1, max: 20, step: 0.1 },
    { key: 'radialSegments', label: '圆周分段', min: 3, max: 96, step: 1, integer: true },
  ],
  cone: [
    { key: 'radius', label: '底面半径', min: 0.1, max: 10, step: 0.05 },
    { key: 'height', label: '高度', min: 0.1, max: 20, step: 0.1 },
    { key: 'radialSegments', label: '圆周分段', min: 3, max: 96, step: 1, integer: true },
  ],
  torus: [
    { key: 'radius', label: '主半径', min: 0.2, max: 10, step: 0.05 },
    { key: 'tube', label: '管径', min: 0.05, max: 4, step: 0.02 },
    { key: 'radialSegments', label: '截面分段', min: 6, max: 64, step: 2, integer: true },
    { key: 'tubularSegments', label: '环向分段', min: 12, max: 128, step: 4, integer: true },
  ],
  torusKnot: [
    { key: 'radius', label: '主半径', min: 0.2, max: 8, step: 0.05 },
    { key: 'tube', label: '管径', min: 0.05, max: 2, step: 0.02 },
    { key: 'p', label: '缠绕数 P', min: 1, max: 8, step: 1, integer: true },
    { key: 'q', label: '旋转数 Q', min: 1, max: 8, step: 1, integer: true },
  ],
  capsule: [
    { key: 'radius', label: '半径', min: 0.1, max: 6, step: 0.05 },
    { key: 'length', label: '柱身长度', min: 0.1, max: 12, step: 0.1 },
    { key: 'radialSegments', label: '圆周分段', min: 6, max: 64, step: 2, integer: true },
  ],
  dodecahedron: [
    { key: 'radius', label: '半径', min: 0.1, max: 10, step: 0.05 },
    { key: 'detail', label: '细分层级', min: 0, max: 4, step: 1, integer: true },
  ],
  plane: [
    { key: 'width', label: '宽度 (W)', min: 1, max: 60, step: 0.5 },
    { key: 'height', label: '长度 (D)', min: 1, max: 60, step: 0.5 },
  ],
};

export function getDefaultGeometryParams(kind: PrimitiveType): ParametricGeometryParams {
  switch (kind) {
    case 'box':
      return { width: 1.4, height: 1.4, depth: 1.4, segments: 1 };
    case 'sphere':
      return { radius: 0.85, widthSegments: 48, heightSegments: 32 };
    case 'cylinder':
      return { radiusTop: 0.7, radiusBottom: 0.7, height: 1.6, radialSegments: 36 };
    case 'cone':
      return { radius: 0.85, height: 1.7, radialSegments: 36 };
    case 'torus':
      return { radius: 0.75, tube: 0.26, radialSegments: 28, tubularSegments: 64 };
    case 'torusKnot':
      return { radius: 0.62, tube: 0.2, p: 2, q: 3 };
    case 'capsule':
      return { radius: 0.5, length: 0.9, radialSegments: 24 };
    case 'dodecahedron':
      return { radius: 0.9, detail: 0 };
    case 'plane':
      return { width: 12, height: 12 };
    default:
      return { width: 1.4, height: 1.4, depth: 1.4, segments: 1 };
  }
}

export function createGeometryByType(
  kind: PrimitiveType,
  customParams?: ParametricGeometryParams
): THREE.BufferGeometry {
  const p = { ...getDefaultGeometryParams(kind), ...(customParams || {}) };
  switch (kind) {
    case 'box':
      return new THREE.BoxGeometry(
        p.width,
        p.height,
        p.depth,
        Math.max(1, Math.round(p.segments)),
        Math.max(1, Math.round(p.segments)),
        Math.max(1, Math.round(p.segments))
      );
    case 'sphere':
      return new THREE.SphereGeometry(
        p.radius,
        Math.max(6, Math.round(p.widthSegments)),
        Math.max(4, Math.round(p.heightSegments))
      );
    case 'cylinder':
      return new THREE.CylinderGeometry(
        p.radiusTop,
        p.radiusBottom,
        p.height,
        Math.max(3, Math.round(p.radialSegments))
      );
    case 'cone':
      return new THREE.ConeGeometry(
        p.radius,
        p.height,
        Math.max(3, Math.round(p.radialSegments))
      );
    case 'torus':
      return new THREE.TorusGeometry(
        p.radius,
        p.tube,
        Math.max(6, Math.round(p.radialSegments)),
        Math.max(12, Math.round(p.tubularSegments))
      );
    case 'torusKnot':
      return new THREE.TorusKnotGeometry(
        p.radius,
        p.tube,
        128,
        24,
        Math.max(1, Math.round(p.p)),
        Math.max(1, Math.round(p.q))
      );
    case 'capsule':
      return new THREE.CapsuleGeometry(
        p.radius,
        p.length,
        12,
        Math.max(6, Math.round(p.radialSegments))
      );
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(p.radius, Math.max(0, Math.round(p.detail)));
    case 'plane': {
      const geo = new THREE.PlaneGeometry(p.width, p.height);
      geo.rotateX(-Math.PI / 2);
      return geo;
    }
    default:
      return new THREE.BoxGeometry(1.4, 1.4, 1.4);
  }
}

function getDefaultYOffset(kind: BuiltinAssetKind): number {
  switch (kind) {
    case 'box':
      return 0.7;
    case 'sphere':
      return 0.85;
    case 'cylinder':
      return 0.8;
    case 'cone':
      return 0.85;
    case 'torus':
      return 1.05;
    case 'torusKnot':
      return 1.05;
    case 'capsule':
      return 0.95;
    case 'dodecahedron':
      return 0.9;
    case 'plane':
      return 0;
    default:
      return 0;
  }
}

function createAssembly(kind: PropAssemblyType, name: string): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  group.userData = { builtinKind: kind, isAssembly: true };

  if (kind === 'studio-pedestal') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.25, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: '#262a32', metalness: 0.2, roughness: 0.7 })
    );
    base.name = '展台底座';
    base.position.y = 0.12;
    base.castShadow = true;
    base.receiveShadow = true;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.045, 16, 64),
      new THREE.MeshStandardMaterial({ color: '#c8a463', metalness: 0.9, roughness: 0.22 })
    );
    ring.name = '金属装饰环';
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;
    ring.castShadow = true;

    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.85, 0.12, 48),
      new THREE.MeshStandardMaterial({ color: '#1b1e24', metalness: 0.15, roughness: 0.35 })
    );
    topDisc.name = '展示托盘';
    topDisc.position.y = 0.32;
    topDisc.castShadow = true;
    topDisc.receiveShadow = true;

    group.add(base, ring, topDisc);
  } else if (kind === 'bauhaus-arch') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#c7beb2',
      metalness: 0.04,
      roughness: 0.82,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 1.2), stoneMat.clone());
    plinth.name = '拱门基座';
    plinth.position.y = 0.12;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 0.8), stoneMat.clone());
    leftPillar.name = '左侧立柱';
    leftPillar.position.set(-1.0, 1.34, 0);
    leftPillar.castShadow = true;
    leftPillar.receiveShadow = true;

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 0.8), stoneMat.clone());
    rightPillar.name = '右侧立柱';
    rightPillar.position.set(1.0, 1.34, 0);
    rightPillar.castShadow = true;
    rightPillar.receiveShadow = true;

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.45, 0.86),
      new THREE.MeshStandardMaterial({ color: '#a59a8c', metalness: 0.06, roughness: 0.78 })
    );
    lintel.name = '顶部横梁';
    lintel.position.set(0, 2.66, 0);
    lintel.castShadow = true;
    lintel.receiveShadow = true;

    const accentOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 32, 24),
      new THREE.MeshStandardMaterial({ color: '#b85d43', metalness: 0.1, roughness: 0.65 })
    );
    accentOrb.name = '构筑饰球';
    accentOrb.position.set(0, 0.6, 0);
    accentOrb.castShadow = true;
    accentOrb.receiveShadow = true;

    group.add(plinth, leftPillar, rightPillar, lintel, accentOrb);
  } else if (kind === 'studio-lamp') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#2b303a', metalness: 0.65, roughness: 0.35 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a656', metalness: 0.9, roughness: 0.25 });

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.12, 32), bodyMat.clone());
    foot.name = '灯座';
    foot.position.y = 0.06;
    foot.castShadow = true;
    foot.receiveShadow = true;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.9, 20), brassMat.clone());
    stem.name = '灯杆';
    stem.position.set(-0.18, 1.0, 0);
    stem.rotation.z = -0.14;
    stem.castShadow = true;

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.62, 32, 1, true), bodyMat.clone());
    shade.material.side = THREE.DoubleSide;
    shade.name = '灯罩';
    shade.position.set(0.18, 1.82, 0);
    shade.rotation.z = 0.32;
    shade.castShadow = true;

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 24, 16),
      new THREE.MeshStandardMaterial({
        color: '#fff5e0',
        emissive: '#ffd080',
        emissiveIntensity: 1.5,
        roughness: 0.25,
      })
    );
    bulb.name = '柔光灯泡';
    bulb.position.set(0.22, 1.66, 0);

    group.add(foot, stem, shade, bulb);
  } else {
    // pbr-orb
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.82, 0.2, 36),
      new THREE.MeshStandardMaterial({ color: '#1e2128', metalness: 0.3, roughness: 0.5 })
    );
    base.name = '材质球底座';
    base.position.y = 0.1;
    base.castShadow = true;
    base.receiveShadow = true;

    const outer = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 48, 32),
      new THREE.MeshStandardMaterial({ color: '#d4a656', metalness: 0.88, roughness: 0.22 })
    );
    outer.name = '主材质球';
    outer.position.y = 0.98;
    outer.castShadow = true;
    outer.receiveShadow = true;

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.04, 16, 64),
      new THREE.MeshStandardMaterial({ color: '#9aa2b1', metalness: 0.9, roughness: 0.2 })
    );
    halo.name = '校准外环';
    halo.position.y = 0.98;
    halo.rotation.x = Math.PI / 3;
    halo.castShadow = true;

    group.add(base, outer, halo);
  }

  return group;
}

export function createBuiltinObject(
  kind: BuiltinAssetKind,
  options: CreatePrimitiveOptions = {}
): THREE.Object3D {
  const allMeta = [...PRIMITIVE_ASSETS, ...ASSEMBLY_ASSETS];
  const meta = allMeta.find((item) => item.kind === kind);
  const name = options.name || meta?.name || kind;

  let obj: THREE.Object3D;

  if (meta?.category === 'assembly') {
    obj = createAssembly(kind as PropAssemblyType, name);
  } else {
    const primKind = kind as PrimitiveType;
    const mergedParams = {
      ...getDefaultGeometryParams(primKind),
      ...(options.geometryParams || {}),
    };
    const geometry = createGeometryByType(primKind, mergedParams);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(options.color || meta?.defaultColor || '#8b95a5'),
      metalness: options.metalness ?? meta?.defaultMetalness ?? 0.2,
      roughness: options.roughness ?? meta?.defaultRoughness ?? 0.45,
      transparent: options.transparent ?? (options.opacity !== undefined && options.opacity < 1),
      opacity: options.opacity ?? 1,
      emissive: new THREE.Color(options.emissive || '#000000'),
      emissiveIntensity: options.emissiveIntensity ?? 1,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = kind !== 'plane';
    mesh.receiveShadow = true;
    mesh.userData = {
      builtinKind: primKind,
      isPrimitive: true,
      geometryParams: mergedParams,
    };
    obj = mesh;
  }

  const defaultY = getDefaultYOffset(kind);
  if (options.position) {
    obj.position.set(options.position.x, options.position.y, options.position.z);
  } else {
    obj.position.set(0, defaultY, 0);
  }

  if (options.rotation) {
    obj.rotation.set(options.rotation.x, options.rotation.y, options.rotation.z);
  }

  if (options.scale) {
    obj.scale.set(options.scale.x, options.scale.y, options.scale.z);
  }

  return obj;
}

/**
 * 获取对象中的主 Mesh（若为 Group 则返回首个 Mesh）
 */
export function findPrimaryMesh(object: THREE.Object3D | null): THREE.Mesh | null {
  if (!object) return null;
  if (object instanceof THREE.Mesh) return object;
  let found: THREE.Mesh | null = null;
  object.traverse((child) => {
    if (!found && child instanceof THREE.Mesh) {
      found = child;
    }
  });
  return found;
}

/**
 * 获取对象下所有 Mesh
 */
export function collectMeshes(object: THREE.Object3D | null): THREE.Mesh[] {
  if (!object) return [];
  const meshes: THREE.Mesh[] = [];
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      meshes.push(child);
    }
  });
  return meshes;
}

/**
 * 将材质预设应用到选中对象（单个 Mesh 或整个 Group）
 */
export function applyMaterialPresetToObject(object: THREE.Object3D, presetId: string): boolean {
  const preset = MATERIAL_PRESETS.find((p) => p.id === presetId);
  if (!preset) return false;

  const meshes = collectMeshes(object);
  if (meshes.length === 0) return false;

  const usesPhysical =
    preset.clearcoat !== undefined ||
    preset.transmission !== undefined ||
    preset.sheen !== undefined;

  meshes.forEach((mesh) => {
    const mat = usesPhysical
      ? new THREE.MeshPhysicalMaterial({
          name: preset.name,
          color: new THREE.Color(preset.color),
          metalness: preset.metalness,
          roughness: preset.roughness,
          transparent: preset.transparent ?? false,
          opacity: preset.opacity ?? 1,
          emissive: new THREE.Color(preset.emissive || '#000000'),
          emissiveIntensity: preset.emissiveIntensity ?? 1,
          clearcoat: preset.clearcoat ?? 0,
          clearcoatRoughness: preset.clearcoatRoughness ?? 0.1,
          transmission: preset.transmission ?? 0,
          ior: preset.ior ?? 1.5,
          thickness: preset.thickness ?? 0.5,
          sheen: preset.sheen ?? 0,
          sheenRoughness: preset.sheenRoughness ?? 0.5,
          sheenColor: new THREE.Color(preset.sheenColor || '#ffffff'),
        })
      : new THREE.MeshStandardMaterial({
          name: preset.name,
          color: new THREE.Color(preset.color),
          metalness: preset.metalness,
          roughness: preset.roughness,
          transparent: preset.transparent ?? false,
          opacity: preset.opacity ?? 1,
          emissive: new THREE.Color(preset.emissive || '#000000'),
          emissiveIntensity: preset.emissiveIntensity ?? 1,
        });
    mesh.material = mat;
    mat.needsUpdate = true;
  });

  return true;
}

/**
 * 深拷贝 Three.js 对象（克隆 Geometry 与 Material，避免共享引用污染）
 */
export function deepCloneObject3D(source: THREE.Object3D): THREE.Object3D {
  const cloned = source.clone(true);
  cloned.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry) {
        child.geometry = child.geometry.clone();
      }
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => m.clone());
      } else if (child.material) {
        child.material = child.material.clone();
      }
    }
  });
  return cloned;
}
