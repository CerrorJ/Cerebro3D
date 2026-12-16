/**
 * 7 套专业程序化 Three.js AnimationClip 动画轨道预设
 * 基于物体当前位置、旋转与缩放动态采样生成真实 KeyframeTrack，
 * 支持无缝循环播放、倍速控制、进度条拖动，且与 GLB/FBX 模型骨骼剪辑共用同一混合器。
 */

import * as THREE from 'three';

export type AnimationPresetKind =
  | 'turntable-y'
  | 'float-bob'
  | 'pulse-scale'
  | 'swing-pendulum'
  | 'orbit-circle'
  | 'bounce-hop'
  | 'tumble-3d';

export interface AnimationPresetMeta {
  kind: AnimationPresetKind;
  name: string;
  description: string;
  durationSec: number;
  trackType: 'rotation' | 'position' | 'scale' | 'custom';
}

export const ANIMATION_PRESETS: AnimationPresetMeta[] = [
  {
    kind: 'turntable-y',
    name: '360° 水平旋转展示',
    description: '绕 Y 轴匀速 360° 转盘自转（产品展示最常用）',
    durationSec: 6.0,
    trackType: 'rotation',
  },
  {
    kind: 'float-bob',
    name: '悬浮上下呼吸',
    description: '柔和正弦上下漂浮，适合悬浮雕塑与能量核',
    durationSec: 3.2,
    trackType: 'position',
  },
  {
    kind: 'pulse-scale',
    name: '呼吸缩放脉动',
    description: '柔和放大缩小循环，突出视觉焦点与心跳节奏',
    durationSec: 2.4,
    trackType: 'scale',
  },
  {
    kind: 'swing-pendulum',
    name: '轻盈左右展示摆动',
    description: '±35° 来回平滑展示正面与两侧细节',
    durationSec: 3.6,
    trackType: 'rotation',
  },
  {
    kind: 'orbit-circle',
    name: '环形轨道公转',
    description: '以当前位置为起点沿圆形轨道平滑公转一圈',
    durationSec: 5.0,
    trackType: 'position',
  },
  {
    kind: 'bounce-hop',
    name: '趣味弹性跳跃',
    description: '带落地轻压与弹起的活力跳动效果',
    durationSec: 1.8,
    trackType: 'custom',
  },
  {
    kind: 'tumble-3d',
    name: '全向 3D 雕塑翻滚',
    description: 'X + Y 双轴复合 360° 空间翻转展示',
    durationSec: 6.0,
    trackType: 'rotation',
  },
];

export function createPresetAnimationClip(
  object: THREE.Object3D,
  kind: AnimationPresetKind
): { clip: THREE.AnimationClip; meta: AnimationPresetMeta } {
  const meta = ANIMATION_PRESETS.find((p) => p.kind === kind) || ANIMATION_PRESETS[0];
  const basePos = object.position.clone();
  const baseQuat = object.quaternion.clone();
  const baseScale = object.scale.clone();
  const dur = meta.durationSec;
  const label = `${object.name || '对象'} · ${meta.name}`;

  if (kind === 'turntable-y') {
    const steps = 16;
    const times: number[] = [];
    const values: number[] = [];
    const qDelta = new THREE.Quaternion();
    const qOut = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      times.push(ratio * dur);
      qDelta.setFromAxisAngle(yAxis, ratio * Math.PI * 2);
      qOut.copy(baseQuat).multiply(qDelta);
      values.push(qOut.x, qOut.y, qOut.z, qOut.w);
    }

    const track = new THREE.QuaternionKeyframeTrack('.quaternion', times, values);
    return { clip: new THREE.AnimationClip(label, dur, [track]), meta };
  }

  if (kind === 'float-bob') {
    const steps = 24;
    const times: number[] = [];
    const values: number[] = [];
    const amp = 0.42;

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      times.push(ratio * dur);
      const dy = (1 - Math.cos(ratio * Math.PI * 2)) * 0.5 * amp;
      values.push(basePos.x, basePos.y + dy, basePos.z);
    }

    const track = new THREE.VectorKeyframeTrack('.position', times, values);
    return { clip: new THREE.AnimationClip(label, dur, [track]), meta };
  }

  if (kind === 'pulse-scale') {
    const steps = 20;
    const times: number[] = [];
    const values: number[] = [];

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      times.push(ratio * dur);
      const factor = 1 + Math.sin(ratio * Math.PI * 2) * 0.12;
      values.push(baseScale.x * factor, baseScale.y * factor, baseScale.z * factor);
    }

    const track = new THREE.VectorKeyframeTrack('.scale', times, values);
    return { clip: new THREE.AnimationClip(label, dur, [track]), meta };
  }

  if (kind === 'swing-pendulum') {
    const steps = 24;
    const times: number[] = [];
    const values: number[] = [];
    const qDelta = new THREE.Quaternion();
    const qOut = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0);
    const maxRad = THREE.MathUtils.degToRad(35);

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      times.push(ratio * dur);
      const angle = Math.sin(ratio * Math.PI * 2) * maxRad;
      qDelta.setFromAxisAngle(yAxis, angle);
      qOut.copy(baseQuat).multiply(qDelta);
      values.push(qOut.x, qOut.y, qOut.z, qOut.w);
    }

    const track = new THREE.QuaternionKeyframeTrack('.quaternion', times, values);
    return { clip: new THREE.AnimationClip(label, dur, [track]), meta };
  }

  if (kind === 'orbit-circle') {
    const steps = 32;
    const times: number[] = [];
    const values: number[] = [];
    const radius = Math.max(1.4, Math.hypot(basePos.x, basePos.z));
    const startAngle = Math.hypot(basePos.x, basePos.z) > 0.2 ? Math.atan2(basePos.z, basePos.x) : 0;
    const centerX = basePos.x - Math.cos(startAngle) * radius;
    const centerZ = basePos.z - Math.sin(startAngle) * radius;

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      times.push(ratio * dur);
      const theta = startAngle + ratio * Math.PI * 2;
      values.push(
        centerX + Math.cos(theta) * radius,
        basePos.y,
        centerZ + Math.sin(theta) * radius
      );
    }

    const track = new THREE.VectorKeyframeTrack('.position', times, values);
    return { clip: new THREE.AnimationClip(label, dur, [track]), meta };
  }

  if (kind === 'bounce-hop') {
    const steps = 24;
    const times: number[] = [];
    const posValues: number[] = [];
    const scaleValues: number[] = [];

    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      times.push(ratio * dur);
      const hop = Math.abs(Math.sin(ratio * Math.PI));
      const dy = Math.pow(hop, 0.85) * 0.95;
      // 起跳/落地时轻微挤压，空中轻微拉长
      const stretchY = ratio < 0.12 || ratio > 0.88 ? 0.9 : 1 + hop * 0.08;
      const squashXZ = 1 / Math.sqrt(stretchY);
      posValues.push(basePos.x, basePos.y + dy, basePos.z);
      scaleValues.push(
        baseScale.x * squashXZ,
        baseScale.y * stretchY,
        baseScale.z * squashXZ
      );
    }

    const posTrack = new THREE.VectorKeyframeTrack('.position', times, posValues);
    const scaleTrack = new THREE.VectorKeyframeTrack('.scale', times, scaleValues);
    return { clip: new THREE.AnimationClip(label, dur, [posTrack, scaleTrack]), meta };
  }

  // tumble-3d：X + Y 双轴复合 360° 翻滚
  const steps = 24;
  const times: number[] = [];
  const values: number[] = [];
  const euler = new THREE.Euler();
  const qDelta = new THREE.Quaternion();
  const qOut = new THREE.Quaternion();

  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    times.push(ratio * dur);
    euler.set(ratio * Math.PI * 2, ratio * Math.PI * 2, 0, 'XYZ');
    qDelta.setFromEuler(euler);
    qOut.copy(baseQuat).multiply(qDelta);
    values.push(qOut.x, qOut.y, qOut.z, qOut.w);
  }

  const track = new THREE.QuaternionKeyframeTrack('.quaternion', times, values);
  return { clip: new THREE.AnimationClip(label, dur, [track]), meta };
}
