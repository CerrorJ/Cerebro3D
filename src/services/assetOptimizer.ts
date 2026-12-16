/**
 * 3D 模型资产体检与轻量化优化服务（Asset Inspector & Optimizer）
 * 对标 Sketchfab / PlayCanvas 资产体检：实时统计面数、DrawCall、材质冗余、法线缺失、悬空检查与一键优化
 */

import * as THREE from 'three';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';

export interface DiagnosticIssue {
  id: string;
  severity: 'info' | 'warning' | 'error';
  title: string;
  detail: string;
  targetObjectId?: string;
}

export interface SceneDiagnosticsReport {
  grade: 'A' | 'B' | 'C' | 'D';
  score: number;
  objectCount: number;
  meshCount: number;
  totalVertices: number;
  totalTriangles: number;
  uniqueMaterialCount: number;
  duplicateMaterialCount: number;
  maxTextureSize: number;
  missingNormalsCount: number;
  floatingObjectCount: number;
  issues: DiagnosticIssue[];
}

export function diagnoseSceneAssets(scene3DService: Scene3DService): SceneDiagnosticsReport {
  const allObjects = scene3DService.getAllObjects();
  let meshCount = 0;
  let totalVertices = 0;
  let totalTriangles = 0;
  let maxTextureSize = 0;
  let missingNormalsCount = 0;
  let floatingObjectCount = 0;

  const uniqueMaterials = new Set<string>();
  const materialSignatures = new Map<string, number>();
  const issues: DiagnosticIssue[] = [];

  allObjects.forEach((obj, objId) => {
    if (obj.userData?.isSceneLight) return;

    // 悬空检查（排除地面平面）
    if (obj.userData?.builtinKind !== 'plane') {
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      if (!box.isEmpty() && box.min.y > 0.35) {
        floatingObjectCount++;
      }
    }

    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      meshCount++;
      const geo = child.geometry;
      if (geo) {
        const pos = geo.getAttribute('position');
        const idx = geo.getIndex();
        const verts = pos ? pos.count : 0;
        const tris = idx ? Math.floor(idx.count / 3) : Math.floor(verts / 3);
        totalVertices += verts;
        totalTriangles += tris;

        if (!geo.getAttribute('normal')) {
          missingNormalsCount++;
        }
      }

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m: any) => {
        if (!m) return;
        uniqueMaterials.add(m.uuid);

        const sig = `${m.type}|${m.color?.getHexString?.() || ''}|${Number(m.metalness ?? 0).toFixed(2)}|${Number(m.roughness ?? 0).toFixed(2)}|${Boolean(m.map)}`;
        materialSignatures.set(sig, (materialSignatures.get(sig) || 0) + 1);

        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'bumpMap'].forEach(
          (slot) => {
            const img = m[slot]?.image;
            if (img && (img.width || img.height)) {
              maxTextureSize = Math.max(maxTextureSize, img.width || 0, img.height || 0);
            }
          }
        );
      });
    });

    // 单对象高面数告警
    let objTris = 0;
    obj.traverse((c) => {
      if (c instanceof THREE.Mesh && c.geometry) {
        const p = c.geometry.getAttribute('position');
        const ix = c.geometry.getIndex();
        objTris += ix ? Math.floor(ix.count / 3) : Math.floor((p?.count || 0) / 3);
      }
    });
    if (objTris > 100000) {
      issues.push({
        id: `high_poly_${objId}`,
        severity: 'warning',
        title: `高面数模型：${obj.name || objId}`,
        detail: `单个对象包含 ${objTris.toLocaleString()} 个三角面，在移动端可能造成掉帧。`,
        targetObjectId: objId,
      });
    }
  });

  let duplicateMaterialCount = 0;
  materialSignatures.forEach((count) => {
    if (count > 1) duplicateMaterialCount += count - 1;
  });

  let score = 100;
  if (totalTriangles > 300000) {
    score -= 30;
    issues.push({
      id: 'scene_tris_high',
      severity: 'error',
      title: '场景总三角面数过高',
      detail: `当前总计 ${totalTriangles.toLocaleString()} 面，建议控制在 150,000 面以内以保障 WebGL 60fps。`,
    });
  } else if (totalTriangles > 100000) {
    score -= 12;
    issues.push({
      id: 'scene_tris_med',
      severity: 'warning',
      title: '场景总面数偏高',
      detail: `当前总计 ${totalTriangles.toLocaleString()} 面，桌面端流畅但移动端建议精简。`,
    });
  }

  if (meshCount > 80) {
    score -= 15;
    issues.push({
      id: 'draw_calls',
      severity: 'warning',
      title: `Draw Call 偏多（${meshCount} 个 Mesh）`,
      detail: '网格数量较多，建议合理合并重复材质或使用组合资产减少渲染状态切换。',
    });
  }

  if (duplicateMaterialCount > 0) {
    score -= Math.min(15, duplicateMaterialCount * 2);
    issues.push({
      id: 'dup_materials',
      severity: 'info',
      title: `检测到 ${duplicateMaterialCount} 处可合并的相同参数材质`,
      detail: '多个网格使用了完全一致的材质参数，一键合并可共享着色器实例降低显存占用。',
    });
  }

  if (missingNormalsCount > 0) {
    score -= 15;
    issues.push({
      id: 'missing_normals',
      severity: 'warning',
      title: `${missingNormalsCount} 个网格缺失顶点法线`,
      detail: '缺少法线会导致光照反射发黑或着色异常，可一键自动重算法线。',
    });
  }

  if (maxTextureSize > 2048) {
    score -= 10;
    issues.push({
      id: 'large_tex',
      severity: 'warning',
      title: `存在超大纹理贴图（${maxTextureSize}px）`,
      detail: '超过 2048px 的贴图在移动设备 WebGL 中会显著增加显存压力。',
    });
  }

  if (floatingObjectCount > 0) {
    issues.push({
      id: 'floating_objs',
      severity: 'info',
      title: `${floatingObjectCount} 个模型处于离地悬空状态`,
      detail: '若为产品静物摆拍，可一键将模型底部自动对齐至 Y=0 地面。',
    });
  }

  score = Math.max(0, Math.min(100, score));
  const grade: 'A' | 'B' | 'C' | 'D' =
    score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : 'D';

  return {
    grade,
    score,
    objectCount: allObjects.size,
    meshCount,
    totalVertices,
    totalTriangles,
    uniqueMaterialCount: uniqueMaterials.size,
    duplicateMaterialCount,
    maxTextureSize,
    missingNormalsCount,
    floatingObjectCount,
    issues,
  };
}

export interface OptimizeResult {
  recomputedNormals: number;
  mergedMaterials: number;
  groundedObjects: number;
}

/**
 * 一键优化场景资产（重算法线 / 合并同参数材质 / 可选一键贴地）
 */
export function optimizeSceneAssets(
  scene3DService: Scene3DService,
  options: { recomputeNormals?: boolean; mergeDuplicateMaterials?: boolean; groundFloating?: boolean }
): OptimizeResult {
  const result: OptimizeResult = {
    recomputedNormals: 0,
    mergedMaterials: 0,
    groundedObjects: 0,
  };

  const sharedMaterialCache = new Map<string, THREE.Material>();

  scene3DService.getAllObjects().forEach((obj) => {
    if (obj.userData?.isSceneLight) return;

    if (options.groundFloating && obj.userData?.builtinKind !== 'plane') {
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      if (!box.isEmpty() && box.min.y > 0.05) {
        obj.position.y -= box.min.y;
        result.groundedObjects++;
      }
    }

    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (options.recomputeNormals && child.geometry) {
        child.geometry.computeVertexNormals();
        child.geometry.computeBoundingBox();
        child.geometry.computeBoundingSphere();
        result.recomputedNormals++;
      }

      if (options.mergeDuplicateMaterials && child.material && !Array.isArray(child.material)) {
        const m = child.material as any;
        if (!m.map && !m.normalMap) {
          const sig = `${m.type}|${m.color?.getHexString?.() || ''}|${Number(m.metalness ?? 0).toFixed(2)}|${Number(m.roughness ?? 0).toFixed(2)}|${Number(m.opacity ?? 1).toFixed(2)}|${Number(m.clearcoat ?? 0).toFixed(2)}|${Number(m.transmission ?? 0).toFixed(2)}`;
          const existing = sharedMaterialCache.get(sig);
          if (existing && existing !== m) {
            child.material = existing;
            result.mergedMaterials++;
          } else if (!existing) {
            sharedMaterialCache.set(sig, m);
          }
        }
      }
    });
  });

  return result;
}
