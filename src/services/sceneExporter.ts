/**
 * 真实场景序列化与导出服务
 * 支持：GLB 二进制导出、GLTF 导出、.cerebro.json 项目快照导出、PNG 高清视口截图
 */

import * as THREE from 'three';
import { GLTFExporter } from 'three-stdlib';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';
import type {
  SerializedMaterial,
  SerializedMeshMaterialOverride,
  SerializedObject,
  SerializedSceneSnapshot,
} from './projectStorage';
import { collectMeshes, findPrimaryMesh, type BuiltinAssetKind } from './primitiveFactory';
import { applyProceduralTextureToObject, type ProceduralTextureId } from './proceduralTextures';
import {
  exportObject3DToGLBBuffer,
  saveBinaryAsset,
  loadBinaryAsset,
  arrayBufferToBase64,
  base64ToArrayBuffer,
} from './assetBinaryStore';
import { SkeletonUtils } from 'three-stdlib';

function inferBuiltinKind(obj: THREE.Object3D): BuiltinAssetKind | undefined {
  if (obj.userData?.builtinKind) return obj.userData.builtinKind as BuiltinAssetKind;
  const mesh = findPrimaryMesh(obj);
  const geoType = mesh?.geometry?.type;
  switch (geoType) {
    case 'BoxGeometry':
      return 'box';
    case 'SphereGeometry':
      return 'sphere';
    case 'CylinderGeometry':
      return 'cylinder';
    case 'ConeGeometry':
      return 'cone';
    case 'TorusGeometry':
      return 'torus';
    case 'TorusKnotGeometry':
      return 'torusKnot';
    case 'CapsuleGeometry':
      return 'capsule';
    case 'DodecahedronGeometry':
      return 'dodecahedron';
    case 'PlaneGeometry':
      return 'plane';
    default:
      return undefined;
  }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(name: string): string {
  return (name || 'cerebro3d-scene').replace(/[\\/:*?"<>|]/g, '_').trim() || 'cerebro3d-scene';
}

function serializeMaterialProps(raw: THREE.Material): SerializedMaterial {
  const m = raw as THREE.MeshPhysicalMaterial;
  return {
    type: m.type,
    color: m.color ? `#${m.color.getHexString()}` : '#8b95a5',
    metalness: typeof m.metalness === 'number' ? m.metalness : 0.2,
    roughness: typeof m.roughness === 'number' ? m.roughness : 0.5,
    opacity: typeof m.opacity === 'number' ? m.opacity : 1,
    transparent: Boolean(m.transparent),
    wireframe: Boolean(m.wireframe),
    emissive: m.emissive ? `#${m.emissive.getHexString()}` : '#000000',
    emissiveIntensity: typeof m.emissiveIntensity === 'number' ? m.emissiveIntensity : 1,
    side: typeof m.side === 'number' ? m.side : THREE.FrontSide,
    clearcoat: typeof m.clearcoat === 'number' ? m.clearcoat : undefined,
    clearcoatRoughness:
      typeof m.clearcoatRoughness === 'number' ? m.clearcoatRoughness : undefined,
    transmission: typeof m.transmission === 'number' ? m.transmission : undefined,
    ior: typeof m.ior === 'number' ? m.ior : undefined,
    thickness: typeof m.thickness === 'number' ? m.thickness : undefined,
    sheen: typeof m.sheen === 'number' ? m.sheen : undefined,
    sheenRoughness: typeof m.sheenRoughness === 'number' ? m.sheenRoughness : undefined,
    sheenColor: m.sheenColor ? `#${m.sheenColor.getHexString()}` : undefined,
  };
}

/**
 * 将快照中记录的逐网格材质覆盖重新应用到已还原的 GLB / 组合模型上，确保刷新或导入后不丢失材质修改
 */
export function applySerializedMaterialOverrides(
  object: THREE.Object3D,
  overrides?: SerializedMeshMaterialOverride[]
): void {
  if (!overrides || overrides.length === 0) return;
  const meshes = collectMeshes(object);
  if (meshes.length === 0) return;

  for (const ov of overrides) {
    const mesh =
      meshes[ov.meshIndex] ||
      (ov.meshName ? meshes.find((candidate) => candidate.name === ov.meshName) : undefined);
    if (!mesh) continue;

    const m = ov.material;
    const usesPhysical =
      m.type === 'MeshPhysicalMaterial' ||
      (m.clearcoat ?? 0) > 0 ||
      (m.transmission ?? 0) > 0 ||
      (m.sheen ?? 0) > 0;

    if (ov.replaced || !mesh.material || Array.isArray(mesh.material)) {
      mesh.material = usesPhysical
        ? new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(m.color),
            metalness: m.metalness,
            roughness: m.roughness,
            opacity: m.opacity,
            transparent: m.transparent,
            wireframe: m.wireframe,
            emissive: new THREE.Color(m.emissive || '#000000'),
            emissiveIntensity: m.emissiveIntensity ?? 1,
            side: m.side as THREE.Side,
            clearcoat: m.clearcoat ?? 0,
            clearcoatRoughness: m.clearcoatRoughness ?? 0.1,
            transmission: m.transmission ?? 0,
            ior: m.ior ?? 1.5,
            thickness: m.thickness ?? 0.5,
            sheen: m.sheen ?? 0,
            sheenRoughness: m.sheenRoughness ?? 0.5,
            sheenColor: new THREE.Color(m.sheenColor || '#ffffff'),
          })
        : new THREE.MeshStandardMaterial({
            color: new THREE.Color(m.color),
            metalness: m.metalness,
            roughness: m.roughness,
            opacity: m.opacity,
            transparent: m.transparent,
            wireframe: m.wireframe,
            emissive: new THREE.Color(m.emissive || '#000000'),
            emissiveIntensity: m.emissiveIntensity ?? 1,
            side: m.side as THREE.Side,
          });
    } else {
      let target = mesh.material as THREE.MeshPhysicalMaterial;
      if (usesPhysical && target.type !== 'MeshPhysicalMaterial') {
        const upgraded = new THREE.MeshPhysicalMaterial({
          map: target.map,
          normalMap: target.normalMap,
          roughnessMap: target.roughnessMap,
          metalnessMap: target.metalnessMap,
          aoMap: target.aoMap,
          emissiveMap: target.emissiveMap,
        });
        mesh.material = upgraded;
        target = upgraded;
      }
      if (target.color) target.color.set(m.color);
      if ('metalness' in target) target.metalness = m.metalness;
      if ('roughness' in target) target.roughness = m.roughness;
      target.opacity = m.opacity;
      target.transparent = m.transparent;
      target.wireframe = m.wireframe;
      if (target.emissive) target.emissive.set(m.emissive || '#000000');
      if ('emissiveIntensity' in target) target.emissiveIntensity = m.emissiveIntensity ?? 1;
      target.side = m.side as THREE.Side;
      if (usesPhysical) {
        if (m.clearcoat !== undefined) target.clearcoat = m.clearcoat;
        if (m.clearcoatRoughness !== undefined) target.clearcoatRoughness = m.clearcoatRoughness;
        if (m.transmission !== undefined) target.transmission = m.transmission;
        if (m.ior !== undefined) target.ior = m.ior;
        if (m.thickness !== undefined) target.thickness = m.thickness;
        if (m.sheen !== undefined) target.sheen = m.sheen;
        if (m.sheenRoughness !== undefined) target.sheenRoughness = m.sheenRoughness;
        if (m.sheenColor && target.sheenColor) target.sheenColor.set(m.sheenColor);
      }
      target.needsUpdate = true;
    }

    if (ov.proceduralTextureId) {
      applyProceduralTextureToObject(mesh, ov.proceduralTextureId as ProceduralTextureId);
    }

    mesh.userData = {
      ...mesh.userData,
      __materialEdited: true,
      __materialReplaced: Boolean(ov.replaced),
      __proceduralTextureId: ov.proceduralTextureId,
    };
  }
}

/**
 * 序列化当前场景中的对象与配置，用于本地持久化保存或导出 .cerebro.json
 */
export function serializeSceneSnapshot(params: {
  scene3DService: Scene3DService;
  lockedMap?: Record<string, boolean>;
  sceneConfig?: any;
  lightingConfig?: any;
  cameraConfig?: any;
  postProcessingConfig?: any;
  weatherConfig?: any;
  rendererConfig?: any;
}): SerializedSceneSnapshot {
  const objects: SerializedObject[] = [];
  const allObjects = params.scene3DService.getAllObjects();

  allObjects.forEach((obj, id) => {
    const primaryMesh = findPrimaryMesh(obj);
    let materialData: SerializedObject['material'] | undefined;

    if (primaryMesh && primaryMesh.material && !Array.isArray(primaryMesh.material)) {
      materialData = serializeMaterialProps(primaryMesh.material);
    }

    // 收集该对象中所有经用户修改过的子网格材质覆盖（支持外部 GLB 与多部件组合无损保真）
    const meshes = collectMeshes(obj);
    const materialOverrides: SerializedMeshMaterialOverride[] = [];
    meshes.forEach((mesh, meshIndex) => {
      if (!mesh.userData?.__materialEdited) return;
      const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!rawMat) return;
      materialOverrides.push({
        meshIndex,
        meshName: mesh.name || undefined,
        replaced: Boolean(mesh.userData?.__materialReplaced),
        proceduralTextureId: mesh.userData?.__proceduralTextureId,
        material: serializeMaterialProps(rawMat),
      });
    });

    const resolvedKind = obj.userData?.isSceneLight ? undefined : inferBuiltinKind(obj);

    objects.push({
      id,
      name: obj.name || id,
      builtinKind: resolvedKind,
      visible: obj.visible,
      locked: params.lockedMap?.[id],
      castShadow: obj.castShadow,
      receiveShadow: obj.receiveShadow,
      renderOrder: obj.renderOrder,
      position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
      rotation: { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z },
      scale: { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z },
      material: materialData,
      materialOverrides: materialOverrides.length > 0 ? materialOverrides : undefined,
      userData: {
        builtinKind: obj.userData?.builtinKind,
        geometryParams: obj.userData?.geometryParams,
        isPrimitive: obj.userData?.isPrimitive,
        isAssembly: obj.userData?.isAssembly,
        isExternalModel: obj.userData?.isExternalModel,
        isUserGroup: obj.userData?.isUserGroup,
        externalModelUrl: obj.userData?.externalModelUrl,
        externalModelTargetSize: obj.userData?.externalModelTargetSize,
        credit: obj.userData?.credit,
        isSceneLight: obj.userData?.isSceneLight,
        lightKind: obj.userData?.lightKind,
        lightParams: obj.userData?.lightParams,
        isExtrudedText: obj.userData?.isExtrudedText,
        isExtrudedSVG: obj.userData?.isExtrudedSVG,
      },
    });
  });

  return {
    version: '2.0',
    savedAt: new Date().toISOString(),
    objects,
    sceneConfig: params.sceneConfig,
    lightingConfig: params.lightingConfig,
    cameraConfig: params.cameraConfig,
    postProcessingConfig: params.postProcessingConfig,
    weatherConfig: params.weatherConfig,
    rendererConfig: params.rendererConfig,
  };
}

export interface AsyncSnapshotResult {
  snapshot: SerializedSceneSnapshot;
  failedBinaryObjects: string[];
}

/**
 * 异步持久化序列化：自动将外部导入的非内置模型与用户编组无损导出为 GLB 存入 IndexedDB
 * 返回 snapshot 以及任何二进制写入失败的对象名列表，避免上层吞错误报成功
 */
export async function serializeSceneSnapshotAsync(params: {
  projectId: string;
  scene3DService: Scene3DService;
  lockedMap?: Record<string, boolean>;
  sceneConfig?: any;
  lightingConfig?: any;
  cameraConfig?: any;
  postProcessingConfig?: any;
  weatherConfig?: any;
  rendererConfig?: any;
}): Promise<AsyncSnapshotResult> {
  const snapshot = serializeSceneSnapshot(params);
  const allObjects = params.scene3DService.getAllObjects();
  const failedBinaryObjects: string[] = [];

  for (const item of snapshot.objects) {
    const obj = allObjects.get(item.id);
    if (!obj) continue;
    if (obj.userData?.isSceneLight) continue;

    const needsBinary =
      !item.builtinKind || Boolean(obj.userData?.isExternalModel) || Boolean(obj.userData?.isUserGroup);

    if (needsBinary) {
      try {
        const assetKey = `${params.projectId}:${item.id}`;
        const glbBuffer = await exportObject3DToGLBBuffer(obj);
        await saveBinaryAsset(assetKey, glbBuffer);
        item.binaryAssetKey = assetKey;
        item.isGroup = Boolean(obj.userData?.isUserGroup);
      } catch (err) {
        console.error(`对象 ${item.name} 写入 IndexedDB 失败:`, err);
        failedBinaryObjects.push(item.name || item.id);
      }
    }
  }

  return { snapshot, failedBinaryObjects };
}

/**
 * 打包可完整迁移的 .cerebro.json 快照（将场景中全部外部/自定义 GLB 资产以 Base64 内嵌到 embeddedAssets）
 */
export async function serializePortableSnapshotAsync(params: {
  scene3DService: Scene3DService;
  lockedMap?: Record<string, boolean>;
  sceneConfig?: any;
  lightingConfig?: any;
  cameraConfig?: any;
  postProcessingConfig?: any;
  weatherConfig?: any;
  rendererConfig?: any;
}): Promise<SerializedSceneSnapshot> {
  const snapshot = serializeSceneSnapshot(params);
  const allObjects = params.scene3DService.getAllObjects();
  const embeddedAssets: Record<string, string> = {};

  for (const item of snapshot.objects) {
    const obj = allObjects.get(item.id);
    if (!obj || obj.userData?.isSceneLight) continue;

    const needsBinary =
      !item.builtinKind || Boolean(obj.userData?.isExternalModel) || Boolean(obj.userData?.isUserGroup);

    if (needsBinary) {
      try {
        const glbBuffer = await exportObject3DToGLBBuffer(obj);
        const embedKey = `embed:${item.id}`;
        embeddedAssets[embedKey] = arrayBufferToBase64(glbBuffer);
        item.binaryAssetKey = embedKey;
        item.isGroup = Boolean(obj.userData?.isUserGroup);
      } catch (err) {
        console.warn(`内嵌对象 ${item.name} GLB 资产失败:`, err);
      }
    }
  }

  if (Object.keys(embeddedAssets).length > 0) {
    snapshot.embeddedAssets = embeddedAssets;
  }
  return snapshot;
}

/**
 * 为工作区已保存项目打包可迁移快照（从 IndexedDB 读取其 binaryAssetKey 并转为 Base64 内嵌）
 */
export async function buildPortableSnapshotFromStored(
  storedSnapshot: SerializedSceneSnapshot
): Promise<SerializedSceneSnapshot> {
  const copy: SerializedSceneSnapshot = JSON.parse(JSON.stringify(storedSnapshot));
  const embeddedAssets: Record<string, string> = { ...(copy.embeddedAssets || {}) };

  const walk = async (objs?: SerializedObject[]) => {
    if (!Array.isArray(objs)) return;
    for (const o of objs) {
      if (o.binaryAssetKey && !embeddedAssets[o.binaryAssetKey]) {
        const buf = await loadBinaryAsset(o.binaryAssetKey);
        if (buf && buf.byteLength > 0) {
          embeddedAssets[o.binaryAssetKey] = arrayBufferToBase64(buf);
        }
      }
      if (o.children) await walk(o.children);
    }
  };
  await walk(copy.objects);

  if (Object.keys(embeddedAssets).length > 0) {
    copy.embeddedAssets = embeddedAssets;
  }
  return copy;
}

/**
 * 导入 .cerebro.json 时，将内嵌的 Base64 GLB 资产拆包写入当前项目的独立 IndexedDB 键中，
 * 并清理 snapshot.embeddedAssets 避免撑爆 localStorage
 */
export async function unpackPortableSnapshotToProject(
  projectId: string,
  rawSnapshot: SerializedSceneSnapshot
): Promise<SerializedSceneSnapshot> {
  const copy: SerializedSceneSnapshot = JSON.parse(JSON.stringify(rawSnapshot));
  const embedded = copy.embeddedAssets || {};

  const walk = async (objs?: SerializedObject[]) => {
    if (!Array.isArray(objs)) return;
    for (const o of objs) {
      const srcKey = o.binaryAssetKey;
      if (srcKey && embedded[srcKey]) {
        const buffer = base64ToArrayBuffer(embedded[srcKey]);
        const freshKey = `${projectId}:${o.id}`;
        await saveBinaryAsset(freshKey, buffer);
        o.binaryAssetKey = freshKey;
      } else if (srcKey && !srcKey.startsWith(`${projectId}:`)) {
        // 如果 JSON 来自同机旧版快照且未内嵌，尝试从同机 IndexedDB 复制一份独立键
        const existingBuf = await loadBinaryAsset(srcKey);
        if (existingBuf && existingBuf.byteLength > 0) {
          const freshKey = `${projectId}:${o.id}`;
          await saveBinaryAsset(freshKey, existingBuf.slice(0));
          o.binaryAssetKey = freshKey;
        }
      }
      if (o.children) await walk(o.children);
    }
  };
  await walk(copy.objects);

  delete copy.embeddedAssets;
  return copy;
}

/**
 * 将当前场景对象导出为标准 GLB / GLTF 文件
 */
export async function exportSceneToGLTF(
  scene3DService: Scene3DService,
  projectTitle: string,
  binary = true
): Promise<{ success: boolean; message: string }> {
  const objects = scene3DService.getAllObjects();
  if (objects.size === 0) {
    return { success: false, message: '场景中没有可导出的 3D 对象' };
  }

  const exportGroup = new THREE.Group();
  exportGroup.name = projectTitle || 'Cerebro3D_Scene';
  objects.forEach((obj) => {
    // 跳过独立场景光源的编辑态灯泡/辅助线框，避免污染导出的成品模型
    if (obj.userData?.isSceneLight) return;
    exportGroup.add(SkeletonUtils.clone(obj));
  });
  if (exportGroup.children.length === 0) {
    return { success: false, message: '场景中没有可导出的 3D 网格对象' };
  }

  const exporter = new GLTFExporter();
  const baseName = sanitizeFilename(projectTitle);

  return new Promise((resolve) => {
    exporter.parse(
      exportGroup,
      (result) => {
        if (binary && result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          triggerDownload(blob, `${baseName}.glb`);
          resolve({ success: true, message: `已导出 ${baseName}.glb` });
        } else {
          const json = JSON.stringify(result, null, 2);
          const blob = new Blob([json], { type: 'application/json' });
          triggerDownload(blob, `${baseName}.gltf`);
          resolve({ success: true, message: `已导出 ${baseName}.gltf` });
        }
      },
      (error) => {
        resolve({
          success: false,
          message: `导出失败: ${error instanceof Error ? error.message : '未知错误'}`,
        });
      },
      { binary }
    );
  });
}

/**
 * 导出项目配置快照 JSON
 */
export function exportSceneToJSON(snapshot: SerializedSceneSnapshot, projectTitle: string): void {
  const baseName = sanitizeFilename(projectTitle);
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${baseName}.cerebro.json`);
}

/**
 * 捕获当前 WebGL 视口画布截图（用于项目封面或直接下载 PNG）
 */
export function captureViewportDataURL(
  mimeType: 'image/png' | 'image/jpeg' = 'image/jpeg',
  quality = 0.82
): string | null {
  const canvas = document.querySelector('.canvas-3d canvas') as HTMLCanvasElement | null;
  if (!canvas) return null;
  try {
    return canvas.toDataURL(mimeType, quality);
  } catch {
    return null;
  }
}

export function downloadViewportScreenshot(projectTitle: string): boolean {
  const dataURL = captureViewportDataURL('image/png', 1);
  if (!dataURL) return false;
  const baseName = sanitizeFilename(projectTitle);
  const link = document.createElement('a');
  link.href = dataURL;
  link.download = `${baseName}_render.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
