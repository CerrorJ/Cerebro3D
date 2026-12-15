/**
 * IndexedDB 二进制 3D 模型资产持久化引擎
 * 用于保存和恢复用户从本地导入的外部模型（GLB/FBX/OBJ/STL 等），突破 localStorage 5MB 限制
 */

import * as THREE from 'three';
import { GLTFExporter, GLTFLoader, DRACOLoader } from 'three-stdlib';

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

export async function deleteProjectBinaryAssets(projectId: string): Promise<void> {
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
          if (typeof cursor.key === 'string' && cursor.key.startsWith(prefix)) {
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

/**
 * 将任意 Three.js Object3D 序列化为标准二进制 GLB Buffer
 */
export function exportObject3DToGLBBuffer(object: THREE.Object3D): Promise<ArrayBuffer> {
  const exporter = new GLTFExporter();
  const clone = object.clone(true);
  // 归零根节点变换，变换坐标由 SerializedObject 单独精确记录
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);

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
      { binary: true }
    );
  });
}

/**
 * 将 IndexedDB 中的二进制 GLB Buffer 还原为 Three.js Object3D 与动画剪辑
 */
export function parseGLBBufferToObject3D(
  buffer: ArrayBuffer
): Promise<{ object: THREE.Object3D; animations: THREE.AnimationClip[] }> {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/gltf/');
  loader.setDRACOLoader(dracoLoader);

  return new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => {
        dracoLoader.dispose();
        const root = gltf.scene || new THREE.Group();
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        resolve({ object: root, animations: gltf.animations || [] });
      },
      (error) => {
        dracoLoader.dispose();
        reject(error);
      }
    );
  });
}
