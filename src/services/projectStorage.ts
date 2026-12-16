/**
 * 本地项目持久化与工作空间设置服务
 * 支持项目 CRUD、场景快照保存/恢复、缩略图持久化、JSON 导入与编辑器偏好设置
 */

import type { BuiltinAssetKind } from './primitiveFactory';
import type { TemplateId } from './sceneTemplates';

export interface SerializedMaterial {
  type: string;
  color: string;
  metalness: number;
  roughness: number;
  opacity: number;
  transparent: boolean;
  wireframe: boolean;
  emissive: string;
  emissiveIntensity: number;
  side: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  transmission?: number;
  ior?: number;
  thickness?: number;
  sheen?: number;
  sheenRoughness?: number;
  sheenColor?: string;
}

export interface SerializedObject {
  id: string;
  name: string;
  builtinKind?: BuiltinAssetKind;
  binaryAssetKey?: string;
  isGroup?: boolean;
  children?: SerializedObject[];
  visible: boolean;
  locked?: boolean;
  castShadow: boolean;
  receiveShadow: boolean;
  renderOrder: number;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number }; // 弧度
  scale: { x: number; y: number; z: number };
  material?: SerializedMaterial;
  userData?: Record<string, any>;
}

export interface SerializedSceneSnapshot {
  version: '2.0';
  savedAt: string;
  objects: SerializedObject[];
  sceneConfig?: any;
  lightingConfig?: any;
  cameraConfig?: any;
  postProcessingConfig?: any;
  weatherConfig?: any;
  rendererConfig?: any;
  hotspots?: import('./proExporter').HotspotAnnotation[];
  bookmarks?: import('./proExporter').CameraBookmark[];
  interactions?: Record<string, import('./interactionEngine').ObjectInteractionConfig>;
  keyframes?: any[];
  variants?: any[];
}

export interface StudioProject {
  id: string;
  title: string;
  description: string;
  category: '产品展示' | '材质实验' | '空间构筑' | '模型审阅' | '自定义';
  templateId: TemplateId;
  thumbnail?: string;
  objectCount: number;
  createdAt: string;
  updatedAt: string;
  snapshot?: SerializedSceneSnapshot;
}

export interface StudioPreferences {
  defaultGridVisible: boolean;
  autoSaveEnabled: boolean;
  defaultTransformMode: 'translate' | 'rotate' | 'scale';
  defaultTransformSpace: 'world' | 'local';
  snapEnabled: boolean;
  snapTranslateStep: number;
  snapRotateDegrees: number;
}

const PROJECTS_KEY = 'cerebro3d_studio_projects_v2';
const PREFERENCES_KEY = 'cerebro3d_studio_preferences_v2';

export const DEFAULT_PREFERENCES: StudioPreferences = {
  defaultGridVisible: true,
  autoSaveEnabled: true,
  defaultTransformMode: 'translate',
  defaultTransformSpace: 'world',
  snapEnabled: false,
  snapTranslateStep: 0.5,
  snapRotateDegrees: 15,
};

function createSeedProjects(): StudioProject[] {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();

  return [
    {
      id: 'proj_studio_showcase',
      title: '金属雕塑棚拍展台',
      description: '三点布光与 PBR 展台构图示例，点击即可进入实时材质与灯光编辑。',
      category: '产品展示',
      templateId: 'studio-stage',
      objectCount: 5,
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'proj_pbr_lab',
      title: 'PBR 材质球校准室',
      description: '黄铜、釉面瓷、黑曜石与磨砂玻璃四组标准材质对比实验场。',
      category: '材质实验',
      templateId: 'material-lab',
      objectCount: 5,
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(12),
    },
    {
      id: 'proj_bauhaus_space',
      title: '包豪斯体块构筑',
      description: '几何拱门与工业台灯空间，适合体验阴影、剖切面与爆炸分解。',
      category: '空间构筑',
      templateId: 'architectural-blocks',
      objectCount: 4,
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(26),
    },
  ];
}

export function loadProjects(): StudioProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) {
      const seeds = createSeedProjects();
      saveProjects(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return createSeedProjects();
  } catch {
    return createSeedProjects();
  }
}

export function saveProjects(projects: StudioProject[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (error) {
    console.warn('保存项目列表失败（可能超出存储空间）:', error);
  }
}

export function getProjectById(id: string): StudioProject | undefined {
  return loadProjects().find((p) => p.id === id);
}

export function createProject(params: {
  title: string;
  description?: string;
  category?: StudioProject['category'];
  templateId: TemplateId;
  objectCount?: number;
  snapshot?: SerializedSceneSnapshot;
}): StudioProject {
  const now = new Date().toISOString();
  const project: StudioProject = {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: params.title.trim() || '未命名场景',
    description: params.description?.trim() || '',
    category: params.category || '自定义',
    templateId: params.templateId,
    objectCount: params.objectCount ?? 0,
    createdAt: now,
    updatedAt: now,
    snapshot: params.snapshot,
  };
  const list = loadProjects();
  saveProjects([project, ...list]);
  return project;
}

export function upsertProject(project: StudioProject): StudioProject {
  const list = loadProjects();
  const idx = list.findIndex((p) => p.id === project.id);
  const updated: StudioProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.unshift(updated);
  }
  saveProjects(list);
  return updated;
}

export function renameProject(id: string, title: string): StudioProject | undefined {
  const list = loadProjects();
  const target = list.find((p) => p.id === id);
  if (!target) return undefined;
  target.title = title.trim() || target.title;
  target.updatedAt = new Date().toISOString();
  saveProjects(list);
  return target;
}

export function duplicateProject(id: string): StudioProject | undefined {
  const list = loadProjects();
  const target = list.find((p) => p.id === id);
  if (!target) return undefined;
  const now = new Date().toISOString();
  const copy: StudioProject = {
    ...JSON.parse(JSON.stringify(target)),
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: `${target.title} 副本`,
    createdAt: now,
    updatedAt: now,
  };
  saveProjects([copy, ...list]);
  return copy;
}

export function deleteProject(id: string): StudioProject[] {
  const next = loadProjects().filter((p) => p.id !== id);
  saveProjects(next);
  import('./assetBinaryStore')
    .then((mod) => mod.deleteProjectBinaryAssets(id))
    .catch(() => {});
  return next;
}

export function loadPreferences(): StudioPreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Partial<StudioPreferences>): StudioPreferences {
  const merged = { ...loadPreferences(), ...prefs };
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
  return merged;
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} 小时前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} 天前`;
  return date.toLocaleDateString('zh-CN');
}
