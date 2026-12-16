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
  | 'pbr-orb'
  | 'cyber-gate'
  | 'luxury-perfume'
  | 'desk-workstation'
  | 'floating-island'
  | 'concept-car'
  | 'prism-sculpture';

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
  {
    kind: 'cyber-gate',
    name: '赛博霓虹光门',
    category: 'assembly',
    description: '暗金机甲门框与双色发光霓虹光环，赛博雨夜视觉焦点',
    defaultColor: '#38bdf8',
  },
  {
    kind: 'luxury-perfume',
    name: '水晶香氛瓶',
    category: 'assembly',
    description: '物理折射水晶瓶身、琥珀液芯与香槟金金属瓶盖组合',
    defaultColor: '#f5c36c',
  },
  {
    kind: 'desk-workstation',
    name: '创意桌面工作台',
    category: 'assembly',
    description: '等轴测极简桌面：曲面带鱼屏、机械键盘、监听音箱与暖光杯具',
    defaultColor: '#3b82f6',
  },
  {
    kind: 'floating-island',
    name: '浮空灯塔岛',
    category: 'assembly',
    description: '低面数棱岩浮岛、极地红白灯塔、发光水晶簇与松林',
    defaultColor: '#e05a47',
  },
  {
    kind: 'concept-car',
    name: '流体概念超跑',
    category: 'assembly',
    description: '清漆流线车身、全景玻璃座舱、贯穿 LED 灯带与金属轮毂',
    defaultColor: '#b91c1c',
  },
  {
    kind: 'prism-sculpture',
    name: '光学棱镜装置',
    category: 'assembly',
    description: '拉丝钛金支架与悬浮高折射率多面水晶棱镜雕塑',
    defaultColor: '#a5f3fc',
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
  materialPresetId?: string;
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
  } else if (kind === 'pbr-orb') {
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
  } else if (kind === 'cyber-gate') {
    // 赛博霓虹光门：阶梯暗金底座 + 左右机甲柱 + 蓝青/品红双发光环 + 悬浮全息八面体
    const darkMetal = new THREE.MeshStandardMaterial({
      color: '#1b1f28',
      metalness: 0.82,
      roughness: 0.3,
    });
    const trimMetal = new THREE.MeshStandardMaterial({
      color: '#323a4b',
      metalness: 0.88,
      roughness: 0.24,
    });
    const cyanGlow = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 3.4,
      roughness: 0.15,
    });
    const magentaGlow = new THREE.MeshStandardMaterial({
      color: '#f472b6',
      emissive: '#ec4899',
      emissiveIntensity: 3.0,
      roughness: 0.15,
    });

    const stepBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.8), darkMetal.clone());
    stepBase.name = '赛博地台';
    stepBase.position.y = 0.11;
    stepBase.castShadow = true;
    stepBase.receiveShadow = true;

    const innerDeck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.3), trimMetal.clone());
    innerDeck.name = '核心甲板';
    innerDeck.position.y = 0.28;
    innerDeck.receiveShadow = true;

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.11, 20, 64), darkMetal.clone());
    outerRing.name = '外层装甲环';
    outerRing.position.set(0, 2.02, 0);
    outerRing.castShadow = true;

    const cyanRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.045, 16, 64), cyanGlow);
    cyanRing.name = '霓虹青光环';
    cyanRing.position.set(0, 2.02, 0.06);

    const pinkRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.032, 16, 64), magentaGlow);
    pinkRing.name = '霓虹洋红环';
    pinkRing.position.set(0, 2.02, -0.06);

    const leftStrut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 0.55), trimMetal.clone());
    leftStrut.name = '左机甲立柱';
    leftStrut.position.set(-1.75, 1.4, 0);
    leftStrut.castShadow = true;

    const rightStrut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 0.55), trimMetal.clone());
    rightStrut.name = '右机甲立柱';
    rightStrut.position.set(1.75, 1.4, 0);
    rightStrut.castShadow = true;

    const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.08), cyanGlow.clone());
    leftStrip.name = '左侧导光条';
    leftStrip.position.set(-1.58, 1.4, 0.25);

    const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.08), magentaGlow.clone());
    rightStrip.name = '右侧导光条';
    rightStrip.position.set(1.58, 1.4, 0.25);

    const holoCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        metalness: 0.1,
        roughness: 0.08,
        transmission: 0.72,
        ior: 1.52,
        thickness: 0.8,
        emissive: '#38bdf8',
        emissiveIntensity: 0.85,
      })
    );
    holoCore.name = '全息能量核';
    holoCore.position.set(0, 2.02, 0);

    group.add(
      stepBase,
      innerDeck,
      outerRing,
      cyanRing,
      pinkRing,
      leftStrut,
      rightStrut,
      leftStrip,
      rightStrip,
      holoCore
    );
  } else if (kind === 'luxury-perfume') {
    // 奢华水晶香氛瓶：黑金大理石托台 + 厚壁水晶物理折射瓶体 + 琥珀香氛液芯 + 拉丝金喷头与几何瓶盖
    const stoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.48, 0.2, 48),
      new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.18, roughness: 0.32 })
    );
    stoneBase.name = '黑曜石托盘';
    stoneBase.position.y = 0.1;
    stoneBase.castShadow = true;
    stoneBase.receiveShadow = true;

    const goldTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.34, 0.028, 14, 64),
      new THREE.MeshStandardMaterial({ color: '#d8b06a', metalness: 0.94, roughness: 0.18 })
    );
    goldTrim.name = '香槟金边圈';
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = 0.2;

    const glassBottle = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 1.52, 0.72),
      new THREE.MeshPhysicalMaterial({
        color: '#f8fbff',
        metalness: 0.0,
        roughness: 0.05,
        transmission: 0.9,
        ior: 1.54,
        thickness: 1.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
      })
    );
    glassBottle.name = '水晶厚壁瓶身';
    glassBottle.position.set(0, 0.98, 0);
    glassBottle.castShadow = true;

    const amberCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 1.18, 0.48),
      new THREE.MeshPhysicalMaterial({
        color: '#d98a36',
        metalness: 0.05,
        roughness: 0.12,
        transmission: 0.42,
        ior: 1.38,
        thickness: 0.8,
        emissive: '#78350f',
        emissiveIntensity: 0.22,
      })
    );
    amberCore.name = '琥珀香氛液芯';
    amberCore.position.set(0, 0.95, 0);

    const goldLabel = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.56, 0.025),
      new THREE.MeshStandardMaterial({ color: '#f3ebd8', metalness: 0.15, roughness: 0.45 })
    );
    goldLabel.name = '正面鎏金铭牌';
    goldLabel.position.set(0, 1.02, 0.365);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: '#d8b06a', metalness: 0.95, roughness: 0.18 })
    );
    neck.name = '香槟金瓶颈';
    neck.position.set(0, 1.86, 0);
    neck.castShadow = true;

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.44, 8),
      new THREE.MeshStandardMaterial({ color: '#1e2128', metalness: 0.65, roughness: 0.22 })
    );
    cap.name = '八棱黑金瓶盖';
    cap.position.set(0, 2.2, 0);
    cap.castShadow = true;

    const capRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.025, 12, 32),
      new THREE.MeshStandardMaterial({ color: '#e2be76', metalness: 0.95, roughness: 0.16 })
    );
    capRing.name = '瓶盖金环';
    capRing.rotation.x = Math.PI / 2;
    capRing.position.set(0, 2.02, 0);

    group.add(stoneBase, goldTrim, glassBottle, amberCore, goldLabel, neck, cap, capRing);
  } else if (kind === 'desk-workstation') {
    // 等轴测极简桌面工作室（Spline 经典风）
    const woodMat = new THREE.MeshStandardMaterial({ color: '#9c7858', metalness: 0.04, roughness: 0.62 });
    const slateMat = new THREE.MeshStandardMaterial({ color: '#222630', metalness: 0.35, roughness: 0.42 });
    const aluminumMat = new THREE.MeshStandardMaterial({ color: '#b8c1cf', metalness: 0.85, roughness: 0.26 });

    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.9), woodMat);
    tabletop.name = '胡桃木桌面';
    tabletop.position.set(0, 1.32, 0);
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;

    const legPositions: [number, number][] = [
      [-1.7, -0.78],
      [1.7, -0.78],
      [-1.7, 0.78],
      [1.7, 0.78],
    ];
    legPositions.forEach(([lx, lz], i) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.1), slateMat.clone());
      leg.name = `桌腿 ${i + 1}`;
      leg.position.set(lx, 0.625, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
    });

    const deskMat = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.018, 0.88),
      new THREE.MeshStandardMaterial({ color: '#1b1e25', metalness: 0.05, roughness: 0.9 })
    );
    deskMat.name = '毛毡桌垫';
    deskMat.position.set(0, 1.4, 0.25);
    deskMat.receiveShadow = true;

    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.08), aluminumMat.clone());
    standNeck.name = '显示器支架';
    standNeck.position.set(0, 1.66, -0.45);
    standNeck.castShadow = true;

    const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.36), aluminumMat.clone());
    standFoot.name = '支架底座';
    standFoot.position.set(0, 1.41, -0.38);

    const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.92, 0.07), slateMat.clone());
    monitorFrame.name = '超宽带鱼屏外壳';
    monitorFrame.position.set(0, 2.08, -0.38);
    monitorFrame.castShadow = true;

    const screenGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.94, 0.82),
      new THREE.MeshStandardMaterial({
        color: '#1e3a5f',
        emissive: '#38bdf8',
        emissiveIntensity: 1.25,
        roughness: 0.18,
      })
    );
    screenGlow.name = '高刷显示屏面';
    screenGlow.position.set(0, 2.08, -0.342);

    const uiBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.14, 0.01),
      new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        emissive: '#93c5fd',
        emissiveIntensity: 1.8,
        roughness: 0.2,
      })
    );
    uiBar.name = '屏幕 UI 卡片';
    uiBar.position.set(-0.32, 2.16, -0.335);

    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.34), aluminumMat.clone());
    keyboard.name = '铝合金机械键盘';
    keyboard.position.set(-0.1, 1.435, 0.28);
    keyboard.rotation.x = 0.06;
    keyboard.castShadow = true;

    const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.1, 8, 16), slateMat.clone());
    mouse.name = '无线人体工学鼠标';
    mouse.rotation.x = Math.PI / 2;
    mouse.scale.set(1, 1, 0.55);
    mouse.position.set(0.68, 1.43, 0.28);

    // 左右监听音箱
    [-1.42, 1.42].forEach((sx, idx) => {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.38), slateMat.clone());
      spk.name = idx === 0 ? '左监听音箱' : '右监听音箱';
      spk.position.set(sx, 1.68, -0.25);
      spk.rotation.y = idx === 0 ? 0.24 : -0.24;
      spk.castShadow = true;

      const woofer = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.022, 12, 28),
        new THREE.MeshStandardMaterial({ color: '#d4a656', metalness: 0.85, roughness: 0.28 })
      );
      woofer.name = idx === 0 ? '左音箱振膜环' : '右音箱振膜环';
      woofer.position.set(sx + (idx === 0 ? 0.04 : -0.04), 1.6, -0.055);
      woofer.rotation.y = idx === 0 ? 0.24 : -0.24;
      group.add(spk, woofer);
    });

    // 暖光氛围台灯球 + 咖啡杯
    const warmOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 24, 18),
      new THREE.MeshStandardMaterial({
        color: '#ffedd5',
        emissive: '#fb923c',
        emissiveIntensity: 2.2,
        roughness: 0.25,
      })
    );
    warmOrb.name = '桌面暖光球灯';
    warmOrb.position.set(-1.32, 1.57, 0.42);

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.085, 0.2, 24),
      new THREE.MeshStandardMaterial({ color: '#e7e5e4', metalness: 0.05, roughness: 0.25 })
    );
    mug.name = '手冲陶瓷杯';
    mug.position.set(1.22, 1.49, 0.44);
    mug.castShadow = true;

    group.add(
      tabletop,
      deskMat,
      standNeck,
      standFoot,
      monitorFrame,
      screenGlow,
      uiBar,
      keyboard,
      mouse,
      warmOrb,
      mug
    );
  } else if (kind === 'floating-island') {
    // 浮空极地灯塔岛：倒锥棱岩浮岛 + 草雪顶层 + 红白灯塔 + 发光水晶簇 + 迷你松树
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      metalness: 0.08,
      roughness: 0.88,
      flatShading: true,
    });
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.35, 7), rockMat);
    cliff.name = '浮空棱岩岛体';
    cliff.rotation.x = Math.PI;
    cliff.position.set(0, 1.32, 0);
    cliff.castShadow = true;
    cliff.receiveShadow = true;

    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.02, 0.28, 7),
      new THREE.MeshStandardMaterial({
        color: '#2e6f56',
        metalness: 0.04,
        roughness: 0.85,
        flatShading: true,
      })
    );
    topCap.name = '岛顶苔原草坡';
    topCap.position.set(0, 2.6, 0);
    topCap.receiveShadow = true;

    const towerLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 0.92, 16),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 })
    );
    towerLower.name = '灯塔下段塔身';
    towerLower.position.set(-0.35, 3.2, -0.2);
    towerLower.castShadow = true;

    const towerBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.52, 16),
      new THREE.MeshStandardMaterial({ color: '#dc4c3e', roughness: 0.48 })
    );
    towerBand.name = '灯塔红漆环段';
    towerBand.position.set(-0.35, 3.92, -0.2);
    towerBand.castShadow = true;

    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.34, 16),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 3.0,
        roughness: 0.15,
      })
    );
    lantern.name = '灯塔发光灯室';
    lantern.position.set(-0.35, 4.35, -0.2);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: '#b91c1c', metalness: 0.25, roughness: 0.4 })
    );
    roof.name = '灯塔尖顶';
    roof.position.set(-0.35, 4.71, -0.2);
    roof.castShadow = true;

    // 发光蓝晶簇
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#67e8f9',
      emissive: '#06b6d4',
      emissiveIntensity: 2.1,
      roughness: 0.15,
      flatShading: true,
    });
    const crystalSpecs: Array<[number, number, number, number, number, number]> = [
      [0.95, 3.05, 0.45, 0.22, 0.85, 0.2],
      [1.22, 2.95, 0.22, 0.16, 0.62, -0.3],
      [0.76, 2.92, 0.72, 0.14, 0.52, 0.35],
    ];
    crystalSpecs.forEach(([x, y, z, r, h, rz], i) => {
      const cry = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), crystalMat.clone());
      cry.name = `能源水晶 ${i + 1}`;
      cry.position.set(x, y, z);
      cry.rotation.z = rz;
      group.add(cry);
    });

    // 两棵低面数松树
    const pineMat = new THREE.MeshStandardMaterial({ color: '#1f5c47', roughness: 0.82, flatShading: true });
    [
      [-1.25, 0.55, 1.0],
      [0.45, -1.0, 0.82],
    ].forEach(([tx, tz, sc], idx) => {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06 * sc, 0.08 * sc, 0.34 * sc, 6),
        new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.9 })
      );
      trunk.name = `松树树干 ${idx + 1}`;
      trunk.position.set(tx, 2.9, tz);
      const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.38 * sc, 0.95 * sc, 6), pineMat.clone());
      foliage.name = `松树树冠 ${idx + 1}`;
      foliage.position.set(tx, 3.45 * sc + (1 - sc) * 2.8, tz);
      foliage.castShadow = true;
      group.add(trunk, foliage);
    });

    group.add(cliff, topCap, towerLower, towerBand, lantern, roof);
  } else if (kind === 'concept-car') {
    // 流体概念超跑雕塑：双层清漆流线车身 + 全景黑玻璃座舱 + 贯穿前/后灯带 + 四套金属轮毂
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: '#b91c1c',
      metalness: 0.68,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const cabinGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      opacity: 0.86,
      transparent: true,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#14161a', metalness: 0.08, roughness: 0.78 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#d8dee9', metalness: 0.94, roughness: 0.16 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.44, 3.95), paintMat);
    chassis.name = '流线主车身';
    chassis.position.set(0, 0.56, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;

    const frontHood = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 1.35), paintMat.clone());
    frontHood.name = '前机盖曲面';
    frontHood.position.set(0, 0.72, 1.18);
    frontHood.rotation.x = 0.15;
    frontHood.castShadow = true;

    const cabin = new THREE.Mesh(new THREE.CapsuleGeometry(0.64, 1.05, 14, 28), cabinGlassMat);
    cabin.name = '全景玻璃座舱';
    cabin.rotation.x = Math.PI / 2;
    cabin.scale.set(1.16, 1.0, 0.62);
    cabin.position.set(0, 0.94, -0.14);
    cabin.castShadow = true;

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 0.34), new THREE.MeshStandardMaterial({
      color: '#1e222b',
      metalness: 0.5,
      roughness: 0.32,
    }));
    spoiler.name = '碳纤维尾翼';
    spoiler.position.set(0, 0.96, -1.78);
    spoiler.rotation.x = -0.14;
    spoiler.castShadow = true;

    const frontLight = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.06, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#e0f2fe',
        emissiveIntensity: 3.4,
        roughness: 0.1,
      })
    );
    frontLight.name = '贯穿前 LED 日行灯';
    frontLight.position.set(0, 0.62, 1.97);

    const rearLight = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.07, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#ff2e4c',
        emissive: '#ef4444',
        emissiveIntensity: 3.6,
        roughness: 0.1,
      })
    );
    rearLight.name = '贯穿尾灯带';
    rearLight.position.set(0, 0.68, -1.97);

    const wheelCoords: [number, number][] = [
      [-0.9, 1.24],
      [0.9, 1.24],
      [-0.9, -1.24],
      [0.9, -1.24],
    ];
    wheelCoords.forEach(([wx, wz], idx) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 32), tireMat.clone());
      wheel.name = `轮胎 ${idx + 1}`;
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.38, wz);
      wheel.castShadow = true;

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rimMat.clone());
      rim.name = `锻造轮毂 ${idx + 1}`;
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.38, wz);

      group.add(wheel, rim);
    });

    group.add(chassis, frontHood, cabin, spoiler, frontLight, rearLight);
  } else {
    // prism-sculpture：光学水晶棱镜美术馆装置
    const titaniumMat = new THREE.MeshStandardMaterial({ color: '#c4cdd9', metalness: 0.92, roughness: 0.2 });
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.28, 0.26, 48),
      new THREE.MeshStandardMaterial({ color: '#1b1f27', metalness: 0.2, roughness: 0.45 })
    );
    plinth.name = '钛灰圆形展座';
    plinth.position.y = 0.13;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const outerArch = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.04, 16, 64), titaniumMat);
    outerArch.name = '钛金悬浮轨道环';
    outerArch.position.set(0, 1.56, 0);
    outerArch.rotation.y = Math.PI / 5;
    outerArch.castShadow = true;

    const crystalPrism = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.84, 0),
      new THREE.MeshPhysicalMaterial({
        color: '#ecfeff',
        metalness: 0.0,
        roughness: 0.04,
        transmission: 0.94,
        ior: 1.62,
        thickness: 1.6,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
      })
    );
    crystalPrism.name = '高折射水晶主棱镜';
    crystalPrism.position.set(0, 1.56, 0);
    crystalPrism.scale.set(0.95, 1.32, 0.95);
    crystalPrism.castShadow = true;

    const innerCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color: '#a78bfa',
        emissive: '#818cf8',
        emissiveIntensity: 2.2,
        roughness: 0.12,
      })
    );
    innerCore.name = '光谱发光晶核';
    innerCore.position.set(0, 1.56, 0);

    group.add(plinth, outerArch, crystalPrism, innerCore);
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

  if (options.materialPresetId) {
    applyMaterialPresetToObject(obj, options.materialPresetId);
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
    mesh.userData = {
      ...mesh.userData,
      __materialEdited: true,
      __materialReplaced: true,
      __proceduralTextureId: undefined,
    };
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
