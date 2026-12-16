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

export interface SerializedMeshMaterialOverride {
  meshIndex: number;
  meshName?: string;
  /** true 表示材质已被整体替换（如应用 PBR 预设或切换材质类型），恢复时应新建干净材质而非保留原贴图 */
  replaced?: boolean;
  proceduralTextureId?: string;
  material: SerializedMaterial;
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
  /** 外部 GLB/组合模型中经用户编辑过的逐网格材质覆盖，确保刷新或导入后无损还原材质修改 */
  materialOverrides?: SerializedMeshMaterialOverride[];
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
  /** 仅用于 .cerebro.json 导出迁移的内嵌 Base64 GLB 资产，导入后会自动拆包至 IndexedDB 而不占 localStorage */
  embeddedAssets?: Record<string, string>;
}

export interface StorageWriteResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
  quotaExceeded?: boolean;
  strippedThumbnail?: boolean;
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

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    /quota/i.test(e.message || '')
  );
}

function collectReferencedBinaryKeys(projects: StudioProject[]): Set<string> {
  const keys = new Set<string>();
  const walk = (objs?: SerializedObject[]) => {
    if (!Array.isArray(objs)) return;
    for (const o of objs) {
      if (o.binaryAssetKey) keys.add(o.binaryAssetKey);
      if (o.children) walk(o.children);
    }
  };
  for (const p of projects) {
    walk(p.snapshot?.objects);
  }
  return keys;
}

export function saveProjects(projects: StudioProject[]): StorageWriteResult {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    return { ok: true };
  } catch (error) {
    const quota = isQuotaError(error);
    console.error('保存项目列表失败:', error);
    return {
      ok: false,
      quotaExceeded: quota,
      error: quota
        ? '浏览器本地存储空间已满，无法保存项目。请删除闲置项目或导出 .cerebro.json 备份。'
        : error instanceof Error
        ? `保存失败：${error.message}`
        : '保存项目到本地存储失败',
    };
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
  id?: string;
}): StudioProject {
  const now = new Date().toISOString();
  const project: StudioProject = {
    id: params.id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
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
  const res = saveProjects([project, ...list]);
  if (!res.ok) {
    throw new Error(res.error || '创建项目失败');
  }
  return project;
}

export function upsertProjectSafe(project: StudioProject): StorageWriteResult<StudioProject> {
  const list = loadProjects();
  const idx = list.findIndex((p) => p.id === project.id);
  const updated: StudioProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  const nextList = [...list];
  if (idx >= 0) {
    nextList[idx] = updated;
  } else {
    nextList.unshift(updated);
  }

  const firstAttempt = saveProjects(nextList);
  if (firstAttempt.ok) {
    return { ok: true, data: updated };
  }

  // 若因配额不足失败且存在较大封面图，先尝试剥离本次封面图再写一次
  if (firstAttempt.quotaExceeded && updated.thumbnail) {
    const leanUpdated: StudioProject = { ...updated, thumbnail: undefined };
    const leanList = [...list];
    if (idx >= 0) {
      leanList[idx] = leanUpdated;
    } else {
      leanList.unshift(leanUpdated);
    }
    const secondAttempt = saveProjects(leanList);
    if (secondAttempt.ok) {
      return { ok: true, data: leanUpdated, strippedThumbnail: true };
    }
    return { ...secondAttempt, data: undefined };
  }

  return { ...firstAttempt, data: undefined };
}

export function upsertProject(project: StudioProject): StudioProject {
  const res = upsertProjectSafe(project);
  if (!res.ok || !res.data) {
    throw new Error(res.error || '保存项目失败');
  }
  return res.data;
}

export function renameProject(id: string, title: string): StorageWriteResult<StudioProject> {
  const list = loadProjects();
  const target = list.find((p) => p.id === id);
  if (!target) return { ok: false, error: '未找到目标项目' };
  target.title = title.trim() || target.title;
  target.updatedAt = new Date().toISOString();
  const res = saveProjects(list);
  return res.ok ? { ok: true, data: target } : { ...res, data: undefined };
}

/**
 * 异步深拷贝项目及其关联的 IndexedDB 二进制模型资产，确保副本与原项目完全隔离、互不影响
 */
export async function duplicateProjectAsync(
  id: string
): Promise<StorageWriteResult<StudioProject>> {
  const list = loadProjects();
  const target = list.find((p) => p.id === id);
  if (!target) return { ok: false, error: '未找到要复制的项目' };

  const now = new Date().toISOString();
  const newId = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const copy: StudioProject = {
    ...JSON.parse(JSON.stringify(target)),
    id: newId,
    title: `${target.title} 副本`,
    createdAt: now,
    updatedAt: now,
  };

  // 为副本的每个二进制资产生成独立键并复制 IndexedDB 数据
  const binaryPairs: Array<{ from: string; to: string; obj: SerializedObject }> = [];
  const collect = (objs?: SerializedObject[]) => {
    if (!Array.isArray(objs)) return;
    for (const o of objs) {
      if (o.binaryAssetKey) {
        binaryPairs.push({
          from: o.binaryAssetKey,
          to: `${newId}:${o.id}`,
          obj: o,
        });
      }
      if (o.children) collect(o.children);
    }
  };
  collect(copy.snapshot?.objects);

  if (binaryPairs.length > 0) {
    try {
      const { copyBinaryAsset } = await import('./assetBinaryStore');
      for (const pair of binaryPairs) {
        const copied = await copyBinaryAsset(pair.from, pair.to);
        if (copied) {
          pair.obj.binaryAssetKey = pair.to;
        }
      }
    } catch (err) {
      return {
        ok: false,
        error: `复制项目二进制模型资产失败：${err instanceof Error ? err.message : '存储异常'}`,
      };
    }
  }

  const writeRes = saveProjects([copy, ...list]);
  if (!writeRes.ok) {
    // 回滚副本已复制的二进制资产
    if (binaryPairs.length > 0) {
      import('./assetBinaryStore')
        .then((mod) => mod.deleteProjectBinaryAssets(newId))
        .catch(() => {});
    }
    return { ...writeRes, data: undefined };
  }

  return { ok: true, data: copy };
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
  const res = saveProjects([copy, ...list]);
  return res.ok ? copy : undefined;
}

export function deleteProject(id: string): StorageWriteResult<StudioProject[]> {
  const next = loadProjects().filter((p) => p.id !== id);
  const writeRes = saveProjects(next);
  // P0 防误删：必须先确认项目列表写入成功，再清理 IndexedDB 二进制资产；写入失败时绝不删除资产
  if (!writeRes.ok) {
    return {
      ...writeRes,
      data: undefined,
      error: writeRes.error || '删除项目失败：无法写入本地项目列表，关联模型资产已保留',
    };
  }
  // 引用计数安全清理：仅删除不再被任何残留项目引用的二进制资产键
  const stillReferenced = collectReferencedBinaryKeys(next);
  import('./assetBinaryStore')
    .then((mod) => mod.deleteProjectBinaryAssets(id, stillReferenced))
    .catch(() => {});
  return { ok: true, data: next };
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
