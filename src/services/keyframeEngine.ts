/**
 * 多关键帧时间轴动画引擎（Keyframe Track Engine）
 * 支持为场景中任意 3D 对象在不同时间点打点记录 Position / Rotation / Scale / Color，并按缓动曲线平滑插值播放
 */

import * as THREE from 'three';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';
import { findPrimaryMesh } from './primitiveFactory';

export type KeyframeEasing = 'linear' | 'easeInOut' | 'easeOutBack';

export interface KeyframePoint {
  id: string;
  time: number; // 秒 (0 ~ duration)
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number }; // 弧度
  scale: { x: number; y: number; z: number };
  color?: string;
}

export interface ObjectKeyframeTrack {
  objectId: string;
  objectName: string;
  easing: KeyframeEasing;
  keyframes: KeyframePoint[];
}

function applyEasing(t: number, easing: KeyframeEasing): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (easing === 'easeInOut') {
    return clamped < 0.5
      ? 4 * clamped * clamped * clamped
      : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
  }
  if (easing === 'easeOutBack') {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
  }
  return clamped;
}

export function captureObjectKeyframe(
  object: THREE.Object3D,
  time: number
): KeyframePoint {
  const mesh = findPrimaryMesh(object);
  const mat = mesh && !Array.isArray(mesh.material) ? (mesh.material as any) : null;
  return {
    id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    time: parseFloat(time.toFixed(2)),
    position: {
      x: parseFloat(object.position.x.toFixed(3)),
      y: parseFloat(object.position.y.toFixed(3)),
      z: parseFloat(object.position.z.toFixed(3)),
    },
    rotation: {
      x: parseFloat(object.rotation.x.toFixed(4)),
      y: parseFloat(object.rotation.y.toFixed(4)),
      z: parseFloat(object.rotation.z.toFixed(4)),
    },
    scale: {
      x: parseFloat(object.scale.x.toFixed(3)),
      y: parseFloat(object.scale.y.toFixed(3)),
      z: parseFloat(object.scale.z.toFixed(3)),
    },
    color: mat?.color ? `#${mat.color.getHexString()}` : undefined,
  };
}

const tmpColorA = new THREE.Color();
const tmpColorB = new THREE.Color();

export function evaluateKeyframeTracksAtTime(
  tracks: ObjectKeyframeTrack[],
  time: number,
  scene3DService?: Scene3DService
): void {
  if (!scene3DService || tracks.length === 0) return;

  for (const track of tracks) {
    if (!track.keyframes || track.keyframes.length === 0) continue;
    const obj = scene3DService.getObject(track.objectId);
    if (!obj) continue;

    const sorted = [...track.keyframes].sort((a, b) => a.time - b.time);

    let prev = sorted[0];
    let next = sorted[sorted.length - 1];

    if (time <= prev.time) {
      next = prev;
    } else if (time >= next.time) {
      prev = next;
    } else {
      for (let i = 0; i < sorted.length - 1; i++) {
        if (time >= sorted[i].time && time <= sorted[i + 1].time) {
          prev = sorted[i];
          next = sorted[i + 1];
          break;
        }
      }
    }

    const span = next.time - prev.time;
    const rawT = span > 1e-4 ? (time - prev.time) / span : 0;
    const k = applyEasing(rawT, track.easing || 'easeInOut');

    obj.position.set(
      prev.position.x + (next.position.x - prev.position.x) * k,
      prev.position.y + (next.position.y - prev.position.y) * k,
      prev.position.z + (next.position.z - prev.position.z) * k
    );
    obj.rotation.set(
      prev.rotation.x + (next.rotation.x - prev.rotation.x) * k,
      prev.rotation.y + (next.rotation.y - prev.rotation.y) * k,
      prev.rotation.z + (next.rotation.z - prev.rotation.z) * k
    );
    obj.scale.set(
      prev.scale.x + (next.scale.x - prev.scale.x) * k,
      prev.scale.y + (next.scale.y - prev.scale.y) * k,
      prev.scale.z + (next.scale.z - prev.scale.z) * k
    );

    if (prev.color && next.color) {
      const mesh = findPrimaryMesh(obj);
      const mat = mesh && !Array.isArray(mesh.material) ? (mesh.material as any) : null;
      if (mat?.color) {
        tmpColorA.set(prev.color);
        tmpColorB.set(next.color);
        mat.color.copy(tmpColorA).lerp(tmpColorB, Math.max(0, Math.min(1, k)));
      }
    }
  }
}
