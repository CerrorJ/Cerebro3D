/**
 * 真实场景序列化与导出服务
 * 支持：GLB 二进制导出、GLTF 导出、.cerebro.json 项目快照导出、PNG 高清视口截图
 */

import * as THREE from 'three';
import { GLTFExporter } from 'three-stdlib';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';
import type { SerializedObject, SerializedSceneSnapshot } from './projectStorage';
import { findPrimaryMesh, type BuiltinAssetKind } from './primitiveFactory';
import { exportObject3DToGLBBuffer, saveBinaryAsset } from './assetBinaryStore';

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
      const m = primaryMesh.material as THREE.MeshPhysicalMaterial;
      materialData = {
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
      userData: {
        builtinKind: obj.userData?.builtinKind,
        geometryParams: obj.userData?.geometryParams,
        isPrimitive: obj.userData?.isPrimitive,
        isAssembly: obj.userData?.isAssembly,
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

/**
 * 异步持久化序列化：自动将外部导入的非内置模型与用户编组导出为 GLB 存入 IndexedDB
 * 确保页面刷新后，大型外部模型（GLB/FBX/OBJ/STL）与编组结构也能 100% 还原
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
}): Promise<SerializedSceneSnapshot> {
  const snapshot = serializeSceneSnapshot(params);
  const allObjects = params.scene3DService.getAllObjects();

  for (const item of snapshot.objects) {
    const obj = allObjects.get(item.id);
    if (!obj) continue;
    // 独立场景光源直接通过 lightKind/lightParams 轻量重建，无需转存 GLB
    if (obj.userData?.isSceneLight) continue;

    // 如果是外部导入模型、3D挤出文字/SVG 或用户自定义编组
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
        console.warn(`对象 ${item.name} 写入 IndexedDB 失败:`, err);
      }
    }
  }

  return snapshot;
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
    exportGroup.add(obj.clone(true));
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
