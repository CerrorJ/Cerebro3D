/**
 * 官方/社区 GLB 场景大模型加载与归一化服务（GlbShowcaseLoader）
 * - 使用本地托管的 /draco/gltf/ 解码器，免外网、极速加载 Draco 压缩 GLB 场景大模型
 * - 保留原始无损 GLB 二进制（__originalGlbBuffer）与动画剪辑（__animationClips），支持完整保存/快照导出/跨设备迁移
 * - 自动计算包围盒并归一化尺寸与底部贴地对齐 (Y = 0)
 */

import * as THREE from 'three';
import { GLTFLoader, DRACOLoader } from 'three-stdlib';
import type { TemplateExternalModelSpec } from './sceneTemplates';

export interface LoadedGlbShowcase {
  object: THREE.Group;
  animations: THREE.AnimationClip[];
}

/**
 * 将已解析的 GLB 场景对象按 targetSize 归一化缩放并居中贴地 (Y = 0)
 */
export function wrapAndNormalizeGlbObject(
  rawScene: THREE.Object3D,
  name: string,
  targetSize: number,
  extraUserData: Record<string, any> = {}
): THREE.Group {
  rawScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawScene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scaleFactor = targetSize / maxDim;

  const root = new THREE.Group();
  root.name = name;
  root.userData = {
    ...extraUserData,
    isExternalModel: true,
    externalModelTargetSize: targetSize,
  };

  rawScene.scale.setScalar(scaleFactor);
  rawScene.position.set(
    -center.x * scaleFactor,
    -box.min.y * scaleFactor,
    -center.z * scaleFactor
  );

  rawScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const isTransparentGlass = mats.some(
        (m: any) => m && (m.transparent || (typeof m.transmission === 'number' && m.transmission > 0.2))
      );
      child.castShadow = !isTransparentGlass;
      child.receiveShadow = true;
    }
  });

  root.add(rawScene);
  return root;
}

export async function loadTemplateGlbModel(
  spec: TemplateExternalModelSpec
): Promise<LoadedGlbShowcase> {
  const response = await fetch(spec.url);
  if (!response.ok) {
    throw new Error(`加载 GLB 模型失败 (${response.status}): ${spec.url}`);
  }
  const rawBuffer = await response.arrayBuffer();
  const retainedBuffer = rawBuffer.slice(0);

  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/gltf/');
  loader.setDRACOLoader(dracoLoader);

  try {
    const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
      (resolve, reject) => {
        loader.parse(rawBuffer, '', (parsed) => resolve(parsed as any), reject);
      }
    );
    const clips = gltf.animations || [];
    const root = wrapAndNormalizeGlbObject(gltf.scene, spec.name, spec.targetSize, {
      externalModelUrl: spec.url,
      credit: spec.credit,
      __originalGlbBuffer: retainedBuffer,
      __animationClips: clips,
    });

    if (spec.position) {
      root.position.set(spec.position.x, spec.position.y, spec.position.z);
    }
    if (spec.rotation) {
      root.rotation.set(spec.rotation.x, spec.rotation.y, spec.rotation.z);
    }

    return {
      object: root,
      animations: clips,
    };
  } finally {
    dracoLoader.dispose();
  }
}
