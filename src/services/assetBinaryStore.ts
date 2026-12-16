/**
 * IndexedDB 二进制 3D 模型资产持久化引擎
 * - 支持无损保存/恢复含骨骼 (SkinnedMesh) 与多段动画剪辑的外部 GLB 模型
 * - 使用 SkeletonUtils.clone 彻底修复普通 Object3D.clone(true) 导致骨骼引用损坏的问题
 * - 支持跨项目独立复制 (copyBinaryAsset)、引用计数安全垃圾回收，以及 .cerebro.json Base64 打包/解包
 */

import * as THREE from 'three';
import { GLTFExporter, GLTFLoader, DRACOLoader, SkeletonUtils } from 'three-stdlib';

const DB_NAME = 'cerebro3d_studio_binary_assets_v1';
const STORE_NAME = 'assets';
const DB_VERSION = 1;

function openAssetDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前浏览器不支持 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('打开 IndexedDB 失败'));
  });
}

export async function saveBinaryAsset(key: string, buffer: ArrayBuffer): Promise<void> {
  const db = await openAssetDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(buffer, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('写入 IndexedDB 失败'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error('写入 IndexedDB 被中止（可能存储空间不足）'));
    };
  });
}

export async function loadBinaryAsset(key: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openAssetDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as ArrayBuffer) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error || new Error('读取 IndexedDB 失败'));
      };
    });
  } catch {
    return null;
  }
}

export async function copyBinaryAsset(sourceKey: string, targetKey: string): Promise<boolean> {
  if (!sourceKey || !targetKey || sourceKey === targetKey) return true;
  const buf = await loadBinaryAsset(sourceKey);
  if (!buf) return false;
  await saveBinaryAsset(targetKey, buf.slice(0));
  return true;
}

/**
 * 安全清理指定项目的二进制资产：跳过仍被其他副本项目引用的资产键，避免删原项目误伤副本
 */
export async function deleteProjectBinaryAssets(
  projectId: string,
  stillReferencedKeys: Set<string> = new Set()
): Promise<void> {
  try {
    const db = await openAssetDB();
    const prefix = `${projectId}:`;
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          if (
            typeof cursor.key === 'string' &&
            cursor.key.startsWith(prefix) &&
            !stillReferencedKeys.has(cursor.key)
          ) {
            cursor.delete();
          }
          cursor.continue();
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // 忽略清理异常
  }
}

/** 分块安全转换 ArrayBuffer → Base64（避免大文件触发调用栈溢出） */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return btoa(binary);
}

/** Base64 → ArrayBuffer */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * 将任意 Three.js Object3D 无损序列化为标准二进制 GLB Buffer
 * 1. 若对象保留了原始导入/内置 GLB 二进制（如含 SkinnedMesh 骨骼与 14 段动画的 RobotExpressive），直接返回无损原始字节
 * 2. 否则使用 SkeletonUtils.clone 安全克隆骨骼层级，并把关联 AnimationClip[] 一并写入 GLB
 */
export function exportObject3DToGLBBuffer(
  object: THREE.Object3D,
  animations?: THREE.AnimationClip[]
): Promise<ArrayBuffer> {
  const originalBuffer = object.userData?.__originalGlbBuffer;
  if (originalBuffer instanceof ArrayBuffer && originalBuffer.byteLength > 0) {
    return Promise.resolve(originalBuffer.slice(0));
  }

  const exporter = new GLTFExporter();
  const clone = SkeletonUtils.clone(object);
  // 归零根节点变换，变换坐标由 SerializedObject 单独精确记录
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);

  const attachedClips: THREE.AnimationClip[] =
    animations && animations.length > 0
      ? animations
      : Array.isArray(object.userData?.__animationClips)
      ? object.userData.__animationClips
      : [];

  return new Promise((resolve, reject) => {
    exporter.parse(
      clone,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          reject(new Error('GLB 序列化未返回 ArrayBuffer'));
        }
      },
      (error) => reject(error),
      {
        binary: true,
        animations: attachedClips.length > 0 ? attachedClips : undefined,
      }
    );
  });
}

/**
 * 将 IndexedDB 或快照中的二进制 GLB Buffer 还原为 Three.js Object3D 与动画剪辑
 */
export function parseGLBBufferToObject3D(
  buffer: ArrayBuffer
): Promise<{ object: THREE.Object3D; animations: THREE.AnimationClip[] }> {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/gltf/');
  loader.setDRACOLoader(dracoLoader);

  const copyForRetention = buffer.slice(0);

  return new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => {
        dracoLoader.dispose();
        const root = gltf.scene || new THREE.Group();
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            const isGlass = mats.some(
              (m: any) => m && (m.transparent || (typeof m.transmission === 'number' && m.transmission > 0.2))
            );
            child.castShadow = !isGlass;
            child.receiveShadow = true;
          }
        });
        const clips = gltf.animations || [];
        root.userData = {
          ...root.userData,
          __originalGlbBuffer: copyForRetention,
          __animationClips: clips,
        };
        resolve({ object: root, animations: clips });
      },
      (error) => {
        dracoLoader.dispose();
        reject(error);
      }
    );
  });
}
