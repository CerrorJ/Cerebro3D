/**
 * 官方/社区 GLB 场景大模型加载与归一化服务（GlbShowcaseLoader）
 * - 使用本地托管的 /draco/gltf/ 解码器，免外网、极速加载 Draco 压缩 GLB 场景大模型
 * - 自动计算包围盒并归一化尺寸与底部贴地对齐 (Y = 0)
 * - 统一配置阴影属性（避免透明玻璃面投射黑块阴影）
 */

import * as THREE from 'three';
import { GLTFLoader, DRACOLoader } from 'three-stdlib';
import type { TemplateExternalModelSpec } from './sceneTemplates';

export interface LoadedGlbShowcase {
  object: THREE.Group;
  animations: THREE.AnimationClip[];
}

export async function loadTemplateGlbModel(
  spec: TemplateExternalModelSpec
): Promise<LoadedGlbShowcase> {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/gltf/');
  loader.setDRACOLoader(dracoLoader);

  try {
    const gltf = await loader.loadAsync(spec.url);
    const rawScene = gltf.scene;

    // 1. 先计算原始包围盒
    rawScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rawScene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scaleFactor = spec.targetSize / maxDim;

    // 2. 用外层 Group 归一化缩放 + X/Z 居中 + 底部严丝合缝贴地 (Y = 0)
    const root = new THREE.Group();
    root.name = spec.name;
    root.userData = {
      isExternalModel: true,
      externalModelUrl: spec.url,
      externalModelTargetSize: spec.targetSize,
      credit: spec.credit,
    };

    rawScene.scale.setScalar(scaleFactor);
    rawScene.position.set(
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor
    );

    // 3. 合理配置阴影：不透明实体开启投射与接收阴影；半透明玻璃仅接收不投射黑块阴影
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

    if (spec.position) {
      root.position.set(spec.position.x, spec.position.y, spec.position.z);
    }
    if (spec.rotation) {
      root.rotation.set(spec.rotation.x, spec.rotation.y, spec.rotation.z);
    }

    return {
      object: root,
      animations: gltf.animations || [],
    };
  } finally {
    dracoLoader.dispose();
  }
}
