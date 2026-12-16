/**
 * 官方案例、场景大模型（GLB）与社区精选项目定义（14 套完整可编辑 3D 场景）
 * - 内置 4 套官方高精 GLB 场景大模型（微缩东京街区 / 法拉利 458 超跑 / 科幻战损头盔 / 骨骼动画机器人），托管于本地 /models/ 目录，极速免翻墙加载
 * - 全部场景光影、反射展台、阴影与 Bloom 阈值均已物理校准，无接触阴影冲突、无过曝泛白与穿地伪影
 */

import type { BuiltinAssetKind, CreatePrimitiveOptions } from './primitiveFactory';
import type { LightingConfig } from '@/components/ProjectEditor/rightPanels/types/LightingConfig.types';
import { DEFAULT_LIGHTING_CONFIG } from '@/components/ProjectEditor/rightPanels/constants/LightingConfig.constants';
import type { SceneConfiguration } from '@/components/ProjectEditor/rightPanels/types/SceneConfig.types';
import type { PostProcessingConfig } from '@/components/ProjectEditor/rightPanels/types/PostProcessing.types';
import { DEFAULT_POST_PROCESSING_CONFIG } from '@/components/ProjectEditor/rightPanels/constants/PostProcessing.constants';
import type { WeatherConfig } from '@/components/ProjectEditor/rightPanels/types/WeatherConfig.types';
import { DEFAULT_WEATHER_CONFIG } from '@/components/ProjectEditor/rightPanels/constants/WeatherConfig.constants';
import type { CameraBookmark, HotspotAnnotation } from './proExporter';
import type { ObjectInteractionConfig } from './interactionEngine';
import type { ObjectKeyframeTrack } from './keyframeEngine';

export type TemplateId =
  | 'littlest-tokyo-world'
  | 'ferrari-gt-showroom'
  | 'scifi-damaged-helmet'
  | 'expressive-mecha-robot'
  | 'cyber-neon-shrine'
  | 'luxury-perfume-stage'
  | 'isometric-desk-studio'
  | 'concept-car-showroom'
  | 'floating-lighthouse-isle'
  | 'optical-prism-gallery'
  | 'studio-stage'
  | 'material-lab'
  | 'architectural-blocks'
  | 'blank';

export interface TemplateObjectSpec {
  id: string;
  kind: BuiltinAssetKind;
  options: CreatePrimitiveOptions;
}

export interface TemplateExternalModelSpec {
  id: string;
  name: string;
  url: string;
  /** 将模型最大包围盒尺寸归一化到此米数（确保自动贴合视口与阴影范围） */
  targetSize: number;
  /** 归一化贴地后的位置偏移 */
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  /** 若模型内置动画剪辑，打开场景后是否自动播放第一段动画 */
  autoPlayAnimation?: boolean;
  /** 开源模型署名信息 */
  credit?: string;
}

export interface StudioTemplate {
  id: TemplateId;
  name: string;
  subtitle: string;
  source: 'official' | 'community';
  author: string;
  authorAvatarColor: string;
  category:
    | '场景大模型'
    | '产品展示'
    | '赛博与氛围'
    | '空间与创意'
    | '材质实验'
    | '空间构筑'
    | '空白画布';
  description: string;
  tags: string[];
  remixes: number;
  featured?: boolean;
  accentColor: string;
  backgroundColor: string;
  hdriPreset: 'none' | 'studio-soft' | 'showroom-warm' | 'neon-studio' | 'daylight-sky';
  cameraPosition: { x: number; y: number; z: number };
  cameraTarget: { x: number; y: number; z: number };
  lightingOverrides?: Partial<LightingConfig>;
  stageOverrides?: SceneConfiguration['studioStage'];
  postProcessingOverrides?: Partial<PostProcessingConfig>;
  weatherOverrides?: Partial<WeatherConfig>;
  bookmarks?: CameraBookmark[];
  hotspots?: HotspotAnnotation[];
  interactions?: Record<string, ObjectInteractionConfig>;
  keyframes?: ObjectKeyframeTrack[];
  externalModels?: TemplateExternalModelSpec[];
  objects: TemplateObjectSpec[];
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  /* ===================== 1. 场景大模型：微缩东京街区大场景 (LittlestTokyo.glb) ===================== */
  {
    id: 'littlest-tokyo-world',
    name: '微缩东京街区大场景',
    subtitle: 'Three.js 官方经典动画大场景 · 整栋建筑 + 行驶电车',
    source: 'official',
    author: '@Three.js · Glen Fox',
    authorAvatarColor: '#f59e0b',
    category: '场景大模型',
    description:
      'Three.js 最具代表性的开放建筑微缩大场景（CC-BY 4.0，Draco GLB 4MB）：多层日式商住楼宇、循环行驶电车、街景招牌与完整内置场景动画，可自由环绕布光、切换夜雨/飘雪或编辑任意子部件。',
    tags: ['GLB 大场景', '自带完整动画', '3 组机位', '3D 热点'],
    remixes: 4820,
    featured: true,
    accentColor: '#f59e0b',
    backgroundColor: '#171c24',
    hdriPreset: 'showroom-warm',
    cameraPosition: { x: 8.8, y: 5.6, z: 9.8 },
    cameraTarget: { x: 0, y: 2.6, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#e6edf7', intensity: 0.36 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff3dc',
        intensity: 2.75,
        position: { x: 10, y: 14, z: 9 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#bfd8f8',
        groundColor: '#36302a',
        intensity: 0.72,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#93c5fd',
        intensity: 20,
        distance: 32,
        position: { x: -8, y: 6, z: -7 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.4,
      shadowBlur: 2.4,
      reflectiveFloor: false,
      reflectorMirror: 0.35,
      reflectorRoughness: 0.45,
      reflectorColor: '#181c24',
    },
    bookmarks: [
      { id: 'bm_tokyo_1', name: '街区全景俯瞰', position: { x: 8.8, y: 5.6, z: 9.8 }, target: { x: 0, y: 2.6, z: 0 } },
      { id: 'bm_tokyo_2', name: '电车街角低视角', position: { x: 6.2, y: 1.8, z: 6.4 }, target: { x: 0, y: 2.0, z: 0 } },
      { id: 'bm_tokyo_3', name: '背面阁楼光影', position: { x: -8.5, y: 5.2, z: -7.5 }, target: { x: 0, y: 2.5, z: 0 } },
    ],
    hotspots: [
      {
        id: 'hs_tokyo_1',
        title: '内置完整场景骨骼与电车动画',
        description: '打开底部「动画时间轴 → 动画剪辑」可随时暂停、调速或拖动整栋街区的循环动态。',
        position: { x: 2.2, y: 1.6, z: 2.6 },
        cameraPosition: { x: 6.2, y: 2.4, z: 6.8 },
        cameraTarget: { x: 0.5, y: 1.8, z: 0.5 },
      },
      {
        id: 'hs_tokyo_2',
        title: '试试切到「天气」开启夜雨或飘雪',
        description: '在右侧「场景与渲染 → 天气」面板可一键把东京街区切换为微风夜雨或冬日雪景。',
        position: { x: -1.2, y: 4.5, z: 1.4 },
        cameraPosition: { x: 5.5, y: 5.8, z: 7.4 },
        cameraTarget: { x: 0, y: 3.2, z: 0 },
      },
    ],
    externalModels: [
      {
        id: 'tpl_glb_littlest_tokyo',
        name: '微缩东京街区 (LittlestTokyo)',
        url: '/models/LittlestTokyo.glb',
        targetSize: 8.6,
        position: { x: 0, y: 0, z: 0 },
        autoPlayAnimation: true,
        credit: 'Littlest Tokyo by Glen Fox (CC-BY 4.0) via Three.js',
      },
    ],
    objects: [],
  },

  /* ===================== 2. 场景大模型：法拉利 458 超跑展厅 (ferrari.glb) ===================== */
  {
    id: 'ferrari-gt-showroom',
    name: '法拉利 458 超跑展厅',
    subtitle: 'Three.js 官方高精度超跑 GLB + 镜面棚拍展厅',
    source: 'official',
    author: '@Three.js 官方',
    authorAvatarColor: '#dc2626',
    category: '场景大模型',
    description:
      '高精度法拉利 458 Italia 实车级 3D 模型（Draco GLB 1.6MB），完整呈现流体曲面车身、刹车盘、内饰座舱与锻造轮毂，搭配半磨砂镜面展厅与顶部柔光灯环。',
    tags: ['高精度 GLB', '镜面展台', '汽车可视化', '3 组机位'],
    remixes: 3690,
    featured: true,
    accentColor: '#ef4444',
    backgroundColor: '#101217',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 4.8, y: 1.85, z: 5.2 },
    cameraTarget: { x: 0, y: 0.65, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#dce6f5', intensity: 0.24 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#ffffff',
        intensity: 3.0,
        position: { x: 6, y: 10, z: 6 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#dbeafe',
        groundColor: '#191d26',
        intensity: 0.58,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#93c5fd',
        intensity: 24,
        distance: 28,
        position: { x: -5, y: 4, z: -4.5 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.45,
      shadowBlur: 2.0,
      reflectiveFloor: true,
      reflectorMirror: 0.58,
      reflectorRoughness: 0.28,
      reflectorColor: '#141720',
    },
    bookmarks: [
      { id: 'bm_fer_1', name: '前 45° 展厅英雄角', position: { x: 4.8, y: 1.85, z: 5.2 }, target: { x: 0, y: 0.65, z: 0 } },
      { id: 'bm_fer_2', name: '低趴车头特写', position: { x: 1.8, y: 0.9, z: 4.9 }, target: { x: 0, y: 0.58, z: 0.5 } },
      { id: 'bm_fer_3', name: '侧面流线轮廓', position: { x: 5.8, y: 1.25, z: 0.2 }, target: { x: 0, y: 0.65, z: 0 } },
    ],
    hotspots: [
      {
        id: 'hs_fer_1',
        title: '实车级曲面与车漆反射',
        description: '可一键切换顶部「着色模式 → 素模 / 线框」检查布线，或在「场景」面板切换暖调展厅 / 赛博霓虹 HDRI。',
        position: { x: 0.95, y: 0.85, z: 1.1 },
        cameraPosition: { x: 3.1, y: 1.4, z: 3.4 },
        cameraTarget: { x: 0.2, y: 0.65, z: 0.4 },
      },
    ],
    externalModels: [
      {
        id: 'tpl_glb_ferrari',
        name: 'Ferrari 458 Italia 超跑',
        url: '/models/ferrari.glb',
        targetSize: 4.8,
        position: { x: 0, y: 0, z: 0 },
        credit: 'Ferrari 458 Italia via Three.js Examples',
      },
    ],
    objects: [
      {
        id: 'tpl_fer_overhead_ring',
        kind: 'torus',
        options: {
          name: '顶置棚拍柔光灯环',
          color: '#f8fafc',
          emissive: '#e0f2fe',
          emissiveIntensity: 1.8,
          geometryParams: { radius: 2.8, tube: 0.045, radialSegments: 16, tubularSegments: 72 },
          position: { x: 0, y: 3.2, z: 0 },
          rotation: { x: Math.PI / 2, y: 0, z: 0 },
        },
      },
    ],
  },

  /* ===================== 3. 场景大模型：次世代 PBR 科幻战损头盔 (DamagedHelmet.glb) ===================== */
  {
    id: 'scifi-damaged-helmet',
    name: '科幻战损 PBR 头盔',
    subtitle: 'Khronos glTF 官方 4K 次世代贴图标杆模型',
    source: 'official',
    author: '@Khronos · Leonardo Carrion',
    authorAvatarColor: '#06b6d4',
    category: '场景大模型',
    description:
      '业界公认的 WebGL PBR 渲染基准大模型（GLB 3.6MB）：内置高精 Albedo / 法线 / 金属粗糙度 / AO / 自发光面罩贴图，搭配三层展台与三点戏剧轮廓光。',
    tags: ['PBR 基准 GLB', '4K 工业贴图', '三点轮廓光', '3D 热点'],
    remixes: 2940,
    featured: true,
    accentColor: '#38bdf8',
    backgroundColor: '#111318',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 2.6, y: 2.05, z: 3.6 },
    cameraTarget: { x: 0, y: 1.48, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#cbd5e1', intensity: 0.2 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff4e2',
        intensity: 3.1,
        position: { x: 5.5, y: 7.5, z: 6.0 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#b8d4f5',
        groundColor: '#1b1d24',
        intensity: 0.48,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#38bdf8',
        intensity: 26,
        distance: 20,
        position: { x: -3.2, y: 2.6, z: -2.8 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.42,
      shadowBlur: 2.0,
      reflectiveFloor: true,
      reflectorMirror: 0.45,
      reflectorRoughness: 0.34,
      reflectorColor: '#13161d',
    },
    hotspots: [
      {
        id: 'hs_helmet_1',
        title: '战损刮痕法线与金属粗糙度贴图',
        description: '近距离旋转可清晰看到护甲边缘的磨漆金属露底、法线凹痕与面罩自发光细节。',
        position: { x: 0.45, y: 1.65, z: 0.85 },
        cameraPosition: { x: 1.5, y: 1.85, z: 2.35 },
        cameraTarget: { x: 0, y: 1.5, z: 0 },
      },
    ],
    externalModels: [
      {
        id: 'tpl_glb_damaged_helmet',
        name: '战损科幻头盔 (DamagedHelmet)',
        url: '/models/DamagedHelmet.glb',
        targetSize: 2.2,
        position: { x: 0, y: 0.44, z: 0 },
        credit: 'DamagedHelmet by Leonardo Carrion (CC-BY-NC) via Khronos glTF-Sample-Assets',
      },
    ],
    objects: [
      {
        id: 'tpl_helmet_pedestal',
        kind: 'studio-pedestal',
        options: { name: '黑金展示底座', position: { x: 0, y: 0, z: 0 } },
      },
    ],
  },

  /* ===================== 4. 场景大模型：多动作骨骼动画机器人 (RobotExpressive.glb) ===================== */
  {
    id: 'expressive-mecha-robot',
    name: '多动作骨骼动画机器人',
    subtitle: 'Three.js 官方角色 GLB · 内置 10+ 段骨骼动画剪辑',
    source: 'official',
    author: '@Three.js · Tomás Laulhé',
    authorAvatarColor: '#eab308',
    category: '场景大模型',
    description:
      '自带 Walking、Running、Dance、Wave、Jump、ThumbsUp 等十余段完整骨骼动画的趣味机甲角色（CC0），打开底部「动画时间轴 → 动画剪辑」即可实时切换表演动作。',
    tags: ['骨骼动画 GLB', '10+ 动作剪辑', '棚拍打光'],
    remixes: 2310,
    accentColor: '#eab308',
    backgroundColor: '#151820',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 3.4, y: 2.2, z: 5.2 },
    cameraTarget: { x: 0, y: 1.45, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#dbe4f0', intensity: 0.28 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff6e5',
        intensity: 2.9,
        position: { x: 6, y: 9, z: 6 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#c7dbf5',
        groundColor: '#252933',
        intensity: 0.62,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#7dd3fc',
        intensity: 18,
        distance: 24,
        position: { x: -4.2, y: 3.2, z: -3.4 },
      },
    },
    stageOverrides: {
      contactShadows: true,
      shadowOpacity: 0.36,
      shadowBlur: 2.2,
      reflectiveFloor: false,
      reflectorMirror: 0.35,
      reflectorRoughness: 0.45,
      reflectorColor: '#181c24',
    },
    externalModels: [
      {
        id: 'tpl_glb_robot',
        name: '骨骼动画机器人 (RobotExpressive)',
        url: '/models/RobotExpressive.glb',
        targetSize: 3.2,
        position: { x: 0, y: 0, z: 0 },
        autoPlayAnimation: true,
        credit: 'RobotExpressive by Tomás Laulhé (CC0) via Three.js',
      },
    ],
    objects: [
      {
        id: 'tpl_robot_floor',
        kind: 'plane',
        options: {
          name: '角色表演舞台',
          color: '#1e222b',
          metalness: 0.08,
          roughness: 0.84,
          position: { x: 0, y: 0, z: 0 },
        },
      },
    ],
  },

  /* ===================== 5. 社区热门：赛博雨夜霓虹碑廊 ===================== */
  {
    id: 'cyber-neon-shrine',
    name: '赛博雨夜霓虹碑廊',
    subtitle: '霓虹光门 + 选择性 HDR 辉光 + 镜面湿地 + 微风夜雨',
    source: 'community',
    author: '@KuroScene',
    authorAvatarColor: '#0ea5e9',
    category: '赛博与氛围',
    description:
      '暗黑湿润镜面展台搭配双色发光赛博光门与悬浮能量核，经物理校准的选择性 HDR Bloom（仅高自发光灯环泛光）、微风夜雨与关键帧悬浮轨道。',
    tags: ['Bloom 辉光', '细雨夜色', '镜面展台', '含关键帧', '3D 热点'],
    remixes: 1284,
    featured: true,
    accentColor: '#38bdf8',
    backgroundColor: '#0b0e17',
    hdriPreset: 'neon-studio',
    cameraPosition: { x: 4.9, y: 2.8, z: 6.4 },
    cameraTarget: { x: 0, y: 1.75, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#6b7db3', intensity: 0.16 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#c7d8ff',
        intensity: 1.45,
        position: { x: 4.5, y: 8.5, z: 6 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#1e3a8a',
        groundColor: '#2e1065',
        intensity: 0.36,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#38bdf8',
        intensity: 18,
        distance: 22,
        position: { x: -3.2, y: 2.8, z: 2.2 },
      },
      spot: {
        ...DEFAULT_LIGHTING_CONFIG.spot,
        enabled: true,
        color: '#f472b6',
        intensity: 28,
        distance: 24,
        angle: 0.58,
        penumbra: 0.65,
        position: { x: 4.2, y: 5.2, z: -2.6 },
        target: { x: 0, y: 1.6, z: 0 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.4,
      shadowBlur: 2.0,
      reflectiveFloor: true,
      reflectorMirror: 0.58,
      reflectorRoughness: 0.28,
      reflectorColor: '#0d1220',
    },
    postProcessingOverrides: {
      ...DEFAULT_POST_PROCESSING_CONFIG,
      bloom: { enabled: true, radius: 0.48, threshold: 1.12, strength: 0.36 },
      vignette: { enabled: true, offset: 1.08, darkness: 0.48 },
    },
    weatherOverrides: {
      ...DEFAULT_WEATHER_CONFIG,
      fog: { enabled: true, type: 'Exponential', color: '#0b0f1b', near: 6, far: 28, density: 0.036 },
      rain: {
        enabled: true,
        speed: 1.1,
        color: '#93c5fd',
        size: 0.55,
        arc: 14,
        opacity: 0.46,
        particleCount: 1600,
      },
    },
    bookmarks: [
      { id: 'bm_cyber_1', name: '雨夜全景', position: { x: 4.9, y: 2.8, z: 6.4 }, target: { x: 0, y: 1.75, z: 0 } },
      { id: 'bm_cyber_2', name: '仰视光门', position: { x: 0.2, y: 1.1, z: 5.2 }, target: { x: 0, y: 2.1, z: 0 } },
      { id: 'bm_cyber_3', name: '侧面剪影', position: { x: 6.2, y: 2.2, z: 1.2 }, target: { x: 0, y: 1.8, z: 0 } },
    ],
    hotspots: [
      {
        id: 'hs_cyber_1',
        title: '双波段霓虹光环',
        description: '高自发光强度材质配合阈值 > 1.1 的选择性 HDR Bloom，仅灯带泛光而不糊画面。',
        position: { x: 1.45, y: 2.55, z: 0.12 },
        cameraPosition: { x: 3.2, y: 2.8, z: 3.8 },
        cameraTarget: { x: 0.8, y: 2.2, z: 0 },
      },
      {
        id: 'hs_cyber_2',
        title: '悬浮量子棱核',
        description: '绑定了关键帧上下悬浮轨道，点击底部时间轴的橙色菱形即可直接改动画数值。',
        position: { x: 0, y: 2.02, z: 0.45 },
        cameraPosition: { x: 1.6, y: 2.2, z: 3.1 },
        cameraTarget: { x: 0, y: 2.0, z: 0 },
      },
    ],
    keyframes: [
      {
        objectId: 'tpl_cyber_orb',
        objectName: '悬浮能量卫星',
        easing: 'easeInOut',
        keyframes: [
          { id: 'kf_c1', time: 0, position: { x: -2.9, y: 1.4, z: 1.4 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 0.62, y: 0.62, z: 0.62 }, color: '#38bdf8' },
          { id: 'kf_c2', time: 3, position: { x: -2.9, y: 2.25, z: 1.4 }, rotation: { x: 0.4, y: Math.PI, z: 0.2 }, scale: { x: 0.68, y: 0.68, z: 0.68 }, color: '#a855f7' },
          { id: 'kf_c3', time: 6, position: { x: -2.9, y: 1.4, z: 1.4 }, rotation: { x: 0, y: Math.PI * 2, z: 0 }, scale: { x: 0.62, y: 0.62, z: 0.62 }, color: '#38bdf8' },
        ],
      },
    ],
    objects: [
      {
        id: 'tpl_cyber_gate',
        kind: 'cyber-gate',
        options: { name: '赛博霓虹光门', position: { x: 0, y: 0, z: 0 } },
      },
      {
        id: 'tpl_cyber_pillar_l',
        kind: 'box',
        options: {
          name: '左侧霓虹碑柱',
          color: '#192030',
          metalness: 0.78,
          roughness: 0.28,
          position: { x: -3.4, y: 1.35, z: -1.6 },
          scale: { x: 0.42, y: 1.9, z: 0.42 },
        },
      },
      {
        id: 'tpl_cyber_pillar_r',
        kind: 'box',
        options: {
          name: '右侧霓虹碑柱',
          color: '#192030',
          metalness: 0.78,
          roughness: 0.28,
          position: { x: 3.4, y: 1.35, z: -1.6 },
          scale: { x: 0.42, y: 1.9, z: 0.42 },
        },
      },
      {
        id: 'tpl_cyber_orb',
        kind: 'dodecahedron',
        options: {
          name: '悬浮能量卫星',
          color: '#38bdf8',
          emissive: '#0284c7',
          emissiveIntensity: 1.6,
          metalness: 0.35,
          roughness: 0.18,
          position: { x: -2.9, y: 1.4, z: 1.4 },
          scale: { x: 0.62, y: 0.62, z: 0.62 },
        },
      },
      {
        id: 'tpl_cyber_beacon',
        kind: 'cylinder',
        options: {
          name: '洋红能量信标',
          color: '#f472b6',
          emissive: '#db2777',
          emissiveIntensity: 2.2,
          metalness: 0.2,
          roughness: 0.2,
          position: { x: 2.85, y: 0.9, z: 1.35 },
          scale: { x: 0.16, y: 1.12, z: 0.16 },
        },
      },
    ],
  },

  /* ===================== 6. 官方精选：奢华香氛水晶棚拍 ===================== */
  {
    id: 'luxury-perfume-stage',
    name: '奢华香氛水晶棚拍',
    subtitle: '真物理折射水晶瓶 + 细金光环 + 镜面展台',
    source: 'official',
    author: '@Cerebro 官方',
    authorAvatarColor: '#d4a656',
    category: '产品展示',
    description:
      '电商与品牌 3D 展示标杆案例：厚壁高折射率水晶香氛瓶、琥珀液芯与拉丝香槟金瓶盖，原生 MSAA 锐利透射渲染，搭配镜面展台、3 组产品机位与悬停交互。',
    tags: ['物理折射', '镜面展台', '3 组机位', '无代码交互'],
    remixes: 946,
    accentColor: '#e2b86b',
    backgroundColor: '#131418',
    hdriPreset: 'showroom-warm',
    cameraPosition: { x: 3.4, y: 2.15, z: 4.5 },
    cameraTarget: { x: 0, y: 1.15, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#efe5d6', intensity: 0.22 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff4df',
        intensity: 2.9,
        position: { x: 5.5, y: 8.5, z: 6.0 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#f5e4c8',
        groundColor: '#1f1c18',
        intensity: 0.52,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#fbbf24',
        intensity: 20,
        distance: 20,
        position: { x: -3.6, y: 2.8, z: -2.8 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.4,
      shadowBlur: 2.0,
      reflectiveFloor: true,
      reflectorMirror: 0.52,
      reflectorRoughness: 0.28,
      reflectorColor: '#15171d',
    },
    bookmarks: [
      { id: 'bm_perf_1', name: '45° 英雄构图', position: { x: 3.4, y: 2.15, z: 4.5 }, target: { x: 0, y: 1.15, z: 0 } },
      { id: 'bm_perf_2', name: '正面电商主图', position: { x: 0, y: 1.45, z: 4.4 }, target: { x: 0, y: 1.15, z: 0 } },
      { id: 'bm_perf_3', name: '瓶盖金属特写', position: { x: 1.6, y: 2.55, z: 2.2 }, target: { x: 0, y: 1.85, z: 0 } },
    ],
    hotspots: [
      {
        id: 'hs_perf_1',
        title: '厚壁物理水晶折射',
        description: '基于 MeshPhysicalMaterial 的 Transmission + IOR 1.54 + Clearcoat 通道渲染真实瓶身折光。',
        position: { x: 0.65, y: 1.1, z: 0.35 },
        cameraPosition: { x: 2.4, y: 1.5, z: 3.0 },
        cameraTarget: { x: 0, y: 1.1, z: 0 },
      },
    ],
    interactions: {
      tpl_perfume_hero: {
        enabled: true,
        trigger: 'hover',
        duration: 0.45,
        positionOffset: { x: 0, y: 0.24, z: 0 },
        rotationOffsetDeg: { x: 0, y: 22, z: 0 },
        scaleMultiplier: { x: 1.04, y: 1.04, z: 1.04 },
        changeColor: false,
        targetColor: '#e2b86b',
        toggleVisibility: false,
      },
    },
    objects: [
      {
        id: 'tpl_perfume_hero',
        kind: 'luxury-perfume',
        options: { name: '奢华水晶香氛瓶', position: { x: 0, y: 0, z: 0 } },
      },
      {
        id: 'tpl_perfume_orb_l',
        kind: 'sphere',
        options: {
          name: '香槟金装饰珠',
          materialPresetId: 'brushed-gold',
          position: { x: -1.95, y: 0.34, z: 0.85 },
          scale: { x: 0.4, y: 0.4, z: 0.4 },
        },
      },
      {
        id: 'tpl_perfume_ring',
        kind: 'torus',
        options: {
          name: '背景精致金环',
          materialPresetId: 'brushed-gold',
          geometryParams: { radius: 1.42, tube: 0.032, radialSegments: 16, tubularSegments: 72 },
          position: { x: 0, y: 1.48, z: -1.75 },
        },
      },
      {
        id: 'tpl_perfume_stone',
        kind: 'cylinder',
        options: {
          name: '右侧陪衬石柱',
          color: '#252830',
          metalness: 0.12,
          roughness: 0.62,
          position: { x: 2.15, y: 0.42, z: -0.75 },
          scale: { x: 0.55, y: 0.52, z: 0.55 },
        },
      },
    ],
  },

  /* ===================== 7. 社区热门：等轴测极简桌面工作室 ===================== */
  {
    id: 'isometric-desk-studio',
    name: '等轴测极简桌面工作室',
    subtitle: 'Spline 经典风格 · 暖光桌面 + 带鱼屏 + 点击交互',
    source: 'community',
    author: '@Momo3D',
    authorAvatarColor: '#f97316',
    category: '空间与创意',
    description:
      '致敬 Spline 社区高赞等轴测创意桌面：胡桃木书桌、发光带鱼屏、铝合金机械键盘、监听音箱、手冲咖啡杯与暖光氛围球灯。',
    tags: ['Spline 风格', '等轴测构图', '暖光氛围', '无代码交互'],
    remixes: 1640,
    accentColor: '#fb923c',
    backgroundColor: '#15171e',
    hdriPreset: 'showroom-warm',
    cameraPosition: { x: 4.8, y: 3.9, z: 5.2 },
    cameraTarget: { x: 0, y: 1.45, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#e5e7eb', intensity: 0.28 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff3e0',
        intensity: 2.5,
        position: { x: 6, y: 9.5, z: 7 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#c7d9f2',
        groundColor: '#2c241d',
        intensity: 0.58,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#fb923c',
        intensity: 16,
        distance: 16,
        position: { x: -2.0, y: 2.4, z: 1.4 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.35,
      shadowBlur: 2.2,
      reflectiveFloor: false,
      reflectorMirror: 0.35,
      reflectorRoughness: 0.5,
      reflectorColor: '#1a1d24',
    },
    bookmarks: [
      { id: 'bm_desk_1', name: '等轴测全景', position: { x: 4.8, y: 3.9, z: 5.2 }, target: { x: 0, y: 1.45, z: 0 } },
      { id: 'bm_desk_2', name: '第一人称视角', position: { x: 0, y: 2.25, z: 3.2 }, target: { x: 0, y: 1.9, z: -0.35 } },
    ],
    interactions: {
      tpl_desk_workstation: {
        enabled: true,
        trigger: 'click',
        duration: 0.5,
        positionOffset: { x: 0, y: 0.16, z: 0 },
        rotationOffsetDeg: { x: 0, y: 15, z: 0 },
        scaleMultiplier: { x: 1.03, y: 1.03, z: 1.03 },
        changeColor: false,
        targetColor: '#3b82f6',
        toggleVisibility: false,
      },
    },
    objects: [
      {
        id: 'tpl_desk_floor',
        kind: 'box',
        options: {
          name: '等轴测房间地板',
          color: '#20242e',
          metalness: 0.05,
          roughness: 0.86,
          geometryParams: { width: 6.6, height: 0.18, depth: 5.2, segments: 1 },
          position: { x: 0, y: -0.09, z: 0 },
        },
      },
      {
        id: 'tpl_desk_wall_back',
        kind: 'box',
        options: {
          name: '工作区背景墙',
          color: '#1b1f29',
          metalness: 0.05,
          roughness: 0.9,
          geometryParams: { width: 6.6, height: 3.9, depth: 0.16, segments: 1 },
          position: { x: 0, y: 1.86, z: -2.52 },
        },
      },
      {
        id: 'tpl_desk_workstation',
        kind: 'desk-workstation',
        options: { name: '创意桌面工作台', position: { x: 0, y: 0, z: -0.35 } },
      },
      {
        id: 'tpl_desk_lamp',
        kind: 'studio-lamp',
        options: {
          name: '角落工业落地灯',
          position: { x: 2.55, y: 0, z: -1.55 },
          rotation: { x: 0, y: -0.8, z: 0 },
          scale: { x: 1.15, y: 1.25, z: 1.15 },
        },
      },
      {
        id: 'tpl_desk_shelf',
        kind: 'box',
        options: {
          name: '墙面悬浮书架',
          color: '#8f6d4f',
          metalness: 0.05,
          roughness: 0.65,
          geometryParams: { width: 2.6, height: 0.1, depth: 0.38, segments: 1 },
          position: { x: 0, y: 3.05, z: -2.24 },
        },
      },
    ],
  },

  /* ===================== 8. 官方精选：概念车体车漆棚拍 ===================== */
  {
    id: 'concept-car-showroom',
    name: '概念超跑车漆展厅',
    subtitle: 'Clearcoat 双层清漆 + 顶置棚拍灯环 + 镜面展厅',
    source: 'official',
    author: '@Cerebro 官方',
    authorAvatarColor: '#ef4444',
    category: '产品展示',
    description:
      '程序化轻量概念超跑车漆实验场：采用 Clearcoat 1.0 双层金属清漆、顶置悬浮柔光灯环与半磨砂镜面展台，选中车身即可自由换色。',
    tags: ['双层清漆', '镜面展台', '3 组机位'],
    remixes: 812,
    accentColor: '#ef4444',
    backgroundColor: '#101217',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 4.8, y: 2.05, z: 5.4 },
    cameraTarget: { x: 0, y: 0.72, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#d8e4f5', intensity: 0.22 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#ffffff',
        intensity: 2.9,
        position: { x: 6, y: 10, z: 5 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#dbeafe',
        groundColor: '#171920',
        intensity: 0.52,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#93c5fd',
        intensity: 22,
        distance: 26,
        position: { x: -5, y: 4, z: -4.5 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.45,
      shadowBlur: 1.9,
      reflectiveFloor: true,
      reflectorMirror: 0.56,
      reflectorRoughness: 0.26,
      reflectorColor: '#14171f',
    },
    bookmarks: [
      { id: 'bm_car_1', name: '前 45° 英雄角', position: { x: 4.8, y: 2.05, z: 5.4 }, target: { x: 0, y: 0.72, z: 0 } },
      { id: 'bm_car_2', name: '低趴车头特写', position: { x: 1.9, y: 0.95, z: 4.8 }, target: { x: 0, y: 0.65, z: 0.8 } },
      { id: 'bm_car_3', name: '后 45° 尾翼光带', position: { x: -4.6, y: 1.85, z: -5.0 }, target: { x: 0, y: 0.72, z: -0.3 } },
    ],
    objects: [
      {
        id: 'tpl_car_hero',
        kind: 'concept-car',
        options: { name: '流体概念超跑', position: { x: 0, y: 0, z: 0 } },
      },
      {
        id: 'tpl_car_halo',
        kind: 'torus',
        options: {
          name: '顶置柔光灯环',
          color: '#f8fafc',
          emissive: '#e0f2fe',
          emissiveIntensity: 1.9,
          geometryParams: { radius: 2.55, tube: 0.045, radialSegments: 16, tubularSegments: 72 },
          position: { x: 0, y: 2.85, z: 0 },
          rotation: { x: Math.PI / 2, y: 0, z: 0 },
        },
      },
    ],
  },

  /* ===================== 9. 社区热门：浮空极地灯塔岛 ===================== */
  {
    id: 'floating-lighthouse-isle',
    name: '浮空极地灯塔岛',
    subtitle: 'Low-Poly 风格化岛屿 + 精致星环 + 关键帧浮空',
    source: 'community',
    author: '@NordicCraft',
    authorAvatarColor: '#10b981',
    category: '空间与创意',
    description:
      '深受独立游戏与创意落地页喜爱的低面数浮空岛：红白灯塔、能源蓝晶簇、松林与纤细极光星环，自带关键帧缓慢悬浮旋转动画。',
    tags: ['Low-Poly', '含关键帧', '发光灯塔', '星环轨道'],
    remixes: 1125,
    accentColor: '#34d399',
    backgroundColor: '#121826',
    hdriPreset: 'daylight-sky',
    cameraPosition: { x: 6.2, y: 4.8, z: 6.6 },
    cameraTarget: { x: 0, y: 2.7, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#cbd5e1', intensity: 0.3 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fff6e0',
        intensity: 2.7,
        position: { x: 7, y: 11, z: 6 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#93c5fd',
        groundColor: '#1e293b',
        intensity: 0.62,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#fbbf24',
        intensity: 20,
        distance: 18,
        position: { x: -0.4, y: 4.8, z: 0.4 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.0,
      shadowBlur: 2.0,
      reflectiveFloor: false,
      reflectorMirror: 0.3,
      reflectorRoughness: 0.5,
      reflectorColor: '#141824',
    },
    keyframes: [
      {
        objectId: 'tpl_isle_main',
        objectName: '浮空灯塔主岛',
        easing: 'easeInOut',
        keyframes: [
          { id: 'kf_i1', time: 0, position: { x: 0, y: 0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          { id: 'kf_i2', time: 3, position: { x: 0, y: 0.78, z: 0 }, rotation: { x: 0, y: 0.35, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
          { id: 'kf_i3', time: 6, position: { x: 0, y: 0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
        ],
      },
    ],
    objects: [
      {
        id: 'tpl_isle_main',
        kind: 'floating-island',
        options: { name: '浮空灯塔主岛', position: { x: 0, y: 0.3, z: 0 } },
      },
      {
        id: 'tpl_isle_ring',
        kind: 'torus',
        options: {
          name: '极光星环轨道',
          color: '#7dd3fc',
          emissive: '#38bdf8',
          emissiveIntensity: 1.4,
          metalness: 0.35,
          roughness: 0.2,
          geometryParams: { radius: 2.75, tube: 0.035, radialSegments: 14, tubularSegments: 72 },
          position: { x: 0, y: 2.45, z: 0 },
          rotation: { x: 1.38, y: 0.22, z: 0 },
        },
      },
      {
        id: 'tpl_isle_cloud_1',
        kind: 'capsule',
        options: {
          name: '悬浮云团 A',
          color: '#e2e8f0',
          metalness: 0.0,
          roughness: 0.9,
          position: { x: -3.2, y: 4.2, z: -1.4 },
          rotation: { x: 0, y: 0.3, z: Math.PI / 2 },
          scale: { x: 0.65, y: 0.72, z: 0.65 },
        },
      },
      {
        id: 'tpl_isle_cloud_2',
        kind: 'capsule',
        options: {
          name: '悬浮云团 B',
          color: '#cbd5e1',
          metalness: 0.0,
          roughness: 0.9,
          position: { x: 3.1, y: 3.55, z: 1.1 },
          rotation: { x: 0, y: -0.4, z: Math.PI / 2 },
          scale: { x: 0.5, y: 0.56, z: 0.5 },
        },
      },
    ],
  },

  /* ===================== 10. 社区热门：光学水晶棱镜美术馆 ===================== */
  {
    id: 'optical-prism-gallery',
    name: '光学水晶棱镜美术馆',
    subtitle: '高折射率多面水晶 + 光谱背光条 + 极简美术馆',
    source: 'community',
    author: '@OptikLab',
    authorAvatarColor: '#818cf8',
    category: '材质实验',
    description:
      '展示 WebGL 实时玻璃光学折射的极简艺术装置：高折射水晶棱镜配合双色背光条与镜面展台，原生 MSAA 锐利透射，转动视角可观察动态折射变形。',
    tags: ['物理折射', '镜面展台', '3D 热点'],
    remixes: 738,
    accentColor: '#a78bfa',
    backgroundColor: '#121319',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 4.1, y: 2.35, z: 4.8 },
    cameraTarget: { x: 0, y: 1.4, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#dce4f5', intensity: 0.22 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#f8fafc',
        intensity: 2.7,
        position: { x: 5, y: 9, z: 6 },
        castShadow: true,
        shadowMapSize: 2048,
      },
      hemisphere: {
        ...DEFAULT_LIGHTING_CONFIG.hemisphere,
        enabled: true,
        skyColor: '#c4b5fd',
        groundColor: '#181a22',
        intensity: 0.54,
      },
      point: {
        ...DEFAULT_LIGHTING_CONFIG.point,
        enabled: true,
        color: '#a78bfa',
        intensity: 22,
        distance: 20,
        position: { x: -3.2, y: 2.6, z: -2.4 },
      },
    },
    stageOverrides: {
      contactShadows: false,
      shadowOpacity: 0.4,
      shadowBlur: 2.2,
      reflectiveFloor: true,
      reflectorMirror: 0.55,
      reflectorRoughness: 0.26,
      reflectorColor: '#151720',
    },
    hotspots: [
      {
        id: 'hs_prism_1',
        title: 'IOR 1.62 光学棱镜折射',
        description: '环绕旋转相机，可透过水晶面实时观察后方青蓝/紫罗兰灯条的物理折射扭曲。',
        position: { x: 0, y: 1.8, z: 0.72 },
        cameraPosition: { x: 2.4, y: 1.85, z: 3.1 },
        cameraTarget: { x: 0, y: 1.5, z: 0 },
      },
    ],
    objects: [
      {
        id: 'tpl_prism_hero',
        kind: 'prism-sculpture',
        options: { name: '光学水晶棱镜装置', position: { x: 0, y: 0, z: 0 } },
      },
      {
        id: 'tpl_prism_bar_1',
        kind: 'box',
        options: {
          name: '光谱背光条 · 冰青',
          color: '#67e8f9',
          emissive: '#06b6d4',
          emissiveIntensity: 2.4,
          geometryParams: { width: 0.16, height: 2.8, depth: 0.16, segments: 1 },
          position: { x: -1.35, y: 1.55, z: -2.4 },
        },
      },
      {
        id: 'tpl_prism_bar_2',
        kind: 'box',
        options: {
          name: '光谱背光条 · 紫罗兰',
          color: '#c4b5fd',
          emissive: '#8b5cf6',
          emissiveIntensity: 2.4,
          geometryParams: { width: 0.16, height: 2.8, depth: 0.16, segments: 1 },
          position: { x: 1.35, y: 1.55, z: -2.4 },
        },
      },
      {
        id: 'tpl_prism_glass_orb',
        kind: 'sphere',
        options: {
          name: '水晶折射测试球',
          materialPresetId: 'crystal-glass',
          position: { x: 2.1, y: 0.65, z: 0.9 },
          scale: { x: 0.76, y: 0.76, z: 0.76 },
        },
      },
    ],
  },

  /* ===================== 11. 官方精选：产品展示台 ===================== */
  {
    id: 'studio-stage',
    name: '产品展示台',
    subtitle: '三点棚拍布光与黄铜雕塑展台',
    source: 'official',
    author: '@Cerebro 官方',
    authorAvatarColor: '#3b82f6',
    category: '产品展示',
    description: '内置三层组合展台、金属纽结主视觉、磨砂玻璃球与柔和三点棚拍光，开箱即用于产品打光与材质演示。',
    tags: ['三点棚拍', '黄铜雕塑', '快速上手'],
    remixes: 2150,
    accentColor: '#3b82f6',
    backgroundColor: '#16181d',
    hdriPreset: 'studio-soft',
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
        intensity: 24,
        distance: 28,
        position: { x: -5, y: 4.2, z: -4.5 },
      },
    },
    stageOverrides: {
      contactShadows: true,
      shadowOpacity: 0.35,
      shadowBlur: 2.4,
      reflectiveFloor: false,
      reflectorMirror: 0.45,
      reflectorRoughness: 0.32,
      reflectorColor: '#1a1d24',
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
        options: { name: '主展示台', position: { x: 0, y: 0, z: 0 } },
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
          materialPresetId: 'frosted-glass',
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

  /* ===================== 12. 官方精选：PBR 物理材质校准实验室 ===================== */
  {
    id: 'material-lab',
    name: 'PBR 材质实验室',
    subtitle: '六联高级物理材质球校准阵列',
    source: 'official',
    author: '@Cerebro 官方',
    authorAvatarColor: '#eab308',
    category: '材质实验',
    description: '涵盖拉丝黄铜、釉面白瓷、法拉利红清漆、黑曜石、水晶真折射与天鹅绒丝绒六组标准物理材质球，一站式校准光照与材质。',
    tags: ['PBR 校准', 'Clearcoat', 'Sheen 绒面', '物理折射'],
    remixes: 1030,
    accentColor: '#d4a656',
    backgroundColor: '#15171b',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 0, y: 3.6, z: 8.6 },
    cameraTarget: { x: 0, y: 0.9, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#e2e8f0', intensity: 0.24 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#fffaf0',
        intensity: 2.85,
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
        intensity: 22,
        distance: 28,
        position: { x: -5, y: 4, z: -4 },
      },
    },
    stageOverrides: {
      contactShadows: true,
      shadowOpacity: 0.34,
      shadowBlur: 2.4,
      reflectiveFloor: false,
      reflectorMirror: 0.4,
      reflectorRoughness: 0.35,
      reflectorColor: '#1a1d24',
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
        options: { name: '拉丝黄铜球', materialPresetId: 'brushed-gold', position: { x: -4.2, y: 0.85, z: 0 } },
      },
      {
        id: 'tpl_mat_ceramic',
        kind: 'sphere',
        options: { name: '釉面白瓷球', materialPresetId: 'ceramic-white', position: { x: -2.52, y: 0.85, z: 0 } },
      },
      {
        id: 'tpl_mat_carpaint',
        kind: 'sphere',
        options: { name: '法拉利红车漆球', materialPresetId: 'car-paint-red', position: { x: -0.84, y: 0.85, z: 0 } },
      },
      {
        id: 'tpl_mat_obsidian',
        kind: 'sphere',
        options: { name: '黑曜石球', materialPresetId: 'obsidian', position: { x: 0.84, y: 0.85, z: 0 } },
      },
      {
        id: 'tpl_mat_glass',
        kind: 'sphere',
        options: { name: '真玻璃折射球', materialPresetId: 'crystal-glass', position: { x: 2.52, y: 0.85, z: 0 } },
      },
      {
        id: 'tpl_mat_velvet',
        kind: 'sphere',
        options: { name: '天鹅绒丝绒球', materialPresetId: 'velvet-indigo', position: { x: 4.2, y: 0.85, z: 0 } },
      },
    ],
  },

  /* ===================== 13. 官方精选：建筑体块构成 ===================== */
  {
    id: 'architectural-blocks',
    name: '建筑体块构成',
    subtitle: '包豪斯几何拱门与光影剖切演示',
    source: 'official',
    author: '@Cerebro 官方',
    authorAvatarColor: '#b85d43',
    category: '空间构筑',
    description: '由包豪斯拱门构筑、工业台灯与基准体块组成的空间组合，适合测试暖色日光阴影、剖切面与爆炸分解视图。',
    tags: ['包豪斯', '暖调日光', '剖切与爆炸'],
    remixes: 684,
    accentColor: '#b85d43',
    backgroundColor: '#17191e',
    hdriPreset: 'showroom-warm',
    cameraPosition: { x: 6.4, y: 4.4, z: 6.8 },
    cameraTarget: { x: 0, y: 1.2, z: 0 },
    lightingOverrides: {
      ambient: { ...DEFAULT_LIGHTING_CONFIG.ambient, enabled: true, color: '#e6dfd5', intensity: 0.25 },
      directional: {
        ...DEFAULT_LIGHTING_CONFIG.directional,
        enabled: true,
        color: '#ffedd5',
        intensity: 3.0,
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
        intensity: 20,
        distance: 30,
        position: { x: -6, y: 4.5, z: -4 },
      },
    },
    stageOverrides: {
      contactShadows: true,
      shadowOpacity: 0.34,
      shadowBlur: 2.4,
      reflectiveFloor: false,
      reflectorMirror: 0.35,
      reflectorRoughness: 0.45,
      reflectorColor: '#1b1e25',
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
        options: { name: '包豪斯拱门', position: { x: -0.4, y: 0, z: -0.4 } },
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

  /* ===================== 14. 官方空白画布 ===================== */
  {
    id: 'blank',
    name: '空白场景',
    subtitle: '干净的三维画布，自由导入或搭建',
    source: 'official',
    author: '@Cerebro 官方',
    authorAvatarColor: '#687080',
    category: '空白画布',
    description: '仅保留基础网格、默认三点棚拍光与环境贴图，适合直接拖入 GLB / FBX / OBJ 模型或从零构建场景。',
    tags: ['极简起步', '拖放导入'],
    remixes: 3420,
    accentColor: '#687080',
    backgroundColor: '#181a1f',
    hdriPreset: 'studio-soft',
    cameraPosition: { x: 6, y: 4, z: 6 },
    cameraTarget: { x: 0, y: 0, z: 0 },
    objects: [],
  },
];

export function getTemplateById(templateId?: string): StudioTemplate {
  return STUDIO_TEMPLATES.find((t) => t.id === templateId) || STUDIO_TEMPLATES[0];
}
