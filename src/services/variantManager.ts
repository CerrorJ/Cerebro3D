/**
 * 3D 产品配置器 / SKU 变体方案管理服务（Product Variants / Configurator）
 * 一键捕获当前场景全部模型的材质配色方案为 SKU 变体（如：曜石黑 / 钛金属 / 绯红漆），
 * 支持编辑器内实时一键切换，并同步导出到独立可分享 HTML 展示页！
 */

import * as THREE from 'three';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';
import { findPrimaryMesh } from './primitiveFactory';

export interface VariantMaterialOverride {
  objectId: string;
  objectName: string;
  color: string;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  transmission?: number;
  ior?: number;
  thickness?: number;
  sheen?: number;
  sheenColor?: string;
}

export interface SceneVariant {
  id: string;
  name: string;
  swatchColor: string;
  overrides: VariantMaterialOverride[];
}

export function captureCurrentSceneAsVariant(
  scene3DService: Scene3DService,
  name: string,
  primaryObjectId?: string | null
): SceneVariant {
  const overrides: VariantMaterialOverride[] = [];
  let swatchColor = '#3b82f6';

  scene3DService.getAllObjects().forEach((obj, id) => {
    if (obj.userData?.isSceneLight || obj.userData?.builtinKind === 'plane') return;
    const mesh = findPrimaryMesh(obj);
    if (!mesh || !mesh.material || Array.isArray(mesh.material)) return;
    const m = mesh.material as THREE.MeshPhysicalMaterial;
    const colorHex = m.color ? `#${m.color.getHexString()}` : '#8b95a5';

    if (id === primaryObjectId || overrides.length === 0) {
      swatchColor = colorHex;
    }

    overrides.push({
      objectId: id,
      objectName: obj.name || id,
      color: colorHex,
      metalness: typeof m.metalness === 'number' ? m.metalness : 0.2,
      roughness: typeof m.roughness === 'number' ? m.roughness : 0.45,
      clearcoat: typeof m.clearcoat === 'number' ? m.clearcoat : 0,
      clearcoatRoughness: typeof m.clearcoatRoughness === 'number' ? m.clearcoatRoughness : 0.1,
      transmission: typeof m.transmission === 'number' ? m.transmission : 0,
      ior: typeof m.ior === 'number' ? m.ior : 1.5,
      thickness: typeof m.thickness === 'number' ? m.thickness : 0.5,
      sheen: typeof m.sheen === 'number' ? m.sheen : 0,
      sheenColor: m.sheenColor ? `#${m.sheenColor.getHexString()}` : '#ffffff',
    });
  });

  return {
    id: `var_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim() || '新配色方案',
    swatchColor,
    overrides,
  };
}

export function applyVariantToScene(
  scene3DService: Scene3DService,
  variant: SceneVariant
): number {
  let applied = 0;

  for (const ov of variant.overrides) {
    const obj = scene3DService.getObject(ov.objectId);
    if (!obj) continue;
    const mesh = findPrimaryMesh(obj);
    if (!mesh) continue;

    const needsPhysical =
      (ov.clearcoat ?? 0) > 0 || (ov.transmission ?? 0) > 0 || (ov.sheen ?? 0) > 0;

    if (needsPhysical && (!mesh.material || (mesh.material as any).type !== 'MeshPhysicalMaterial')) {
      mesh.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(ov.color),
        metalness: ov.metalness,
        roughness: ov.roughness,
        clearcoat: ov.clearcoat ?? 0,
        clearcoatRoughness: ov.clearcoatRoughness ?? 0.1,
        transmission: ov.transmission ?? 0,
        ior: ov.ior ?? 1.5,
        thickness: ov.thickness ?? 0.5,
        sheen: ov.sheen ?? 0,
        sheenColor: new THREE.Color(ov.sheenColor || '#ffffff'),
      });
    } else if (mesh.material && !Array.isArray(mesh.material)) {
      const m = mesh.material as THREE.MeshPhysicalMaterial;
      if (m.color) m.color.set(ov.color);
      if ('metalness' in m) m.metalness = ov.metalness;
      if ('roughness' in m) m.roughness = ov.roughness;
      if ('clearcoat' in m) m.clearcoat = ov.clearcoat ?? 0;
      if ('clearcoatRoughness' in m) m.clearcoatRoughness = ov.clearcoatRoughness ?? 0.1;
      if ('transmission' in m) m.transmission = ov.transmission ?? 0;
      if ('ior' in m) m.ior = ov.ior ?? 1.5;
      if ('thickness' in m) m.thickness = ov.thickness ?? 0.5;
      if ('sheen' in m) m.sheen = ov.sheen ?? 0;
      if (m.sheenColor && ov.sheenColor) m.sheenColor.set(ov.sheenColor);
      m.needsUpdate = true;
    }
    mesh.userData = { ...mesh.userData, __materialEdited: true };
    applied++;
  }

  return applied;
}
