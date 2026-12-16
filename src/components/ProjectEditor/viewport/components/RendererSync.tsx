/**
 * 渲染器配置同步组件（RendererSync）
 * 实时同步：ACESFilmic 色调映射、曝光度 (toneMappingExposure)、阴影软硬质量、DPR 清晰度、sRGB 色彩空间与剖切开关
 */

import React, { useEffect, memo } from 'react';
import { useThree } from '@react-three/fiber';
import { useAppSelector } from '@/store';
import {
  NoToneMapping,
  LinearToneMapping,
  ReinhardToneMapping,
  CineonToneMapping,
  ACESFilmicToneMapping,
  BasicShadowMap,
  PCFShadowMap,
  PCFSoftShadowMap,
  VSMShadowMap,
  SRGBColorSpace,
  Mesh,
  type ShadowMapType,
} from 'three';

const RendererSync: React.FC = memo(() => {
  const { gl, scene } = useThree();
  const rendererConfig = useAppSelector((state) => state.renderer.config);

  // 基础 WebGL 渲染管线初始化
  useEffect(() => {
    if (!gl) return;
    gl.localClippingEnabled = true;
    gl.outputColorSpace = SRGBColorSpace;
  }, [gl]);

  // 色调映射与实时曝光度同步
  useEffect(() => {
    if (!gl) return;
    const toneMap = {
      No: NoToneMapping,
      Linear: LinearToneMapping,
      Reinhard: ReinhardToneMapping,
      Cineon: CineonToneMapping,
      ACESFilmic: ACESFilmicToneMapping,
    }[rendererConfig.toneMapping.type];

    if (gl.toneMapping !== toneMap) {
      gl.toneMapping = toneMap;
      scene.traverse((obj) => {
        if (obj instanceof Mesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            m.needsUpdate = true;
          });
        }
      });
    }

    gl.toneMappingExposure = rendererConfig.toneMapping.exposure ?? 1.08;
  }, [gl, scene, rendererConfig.toneMapping.type, rendererConfig.toneMapping.exposure]);

  // 阴影开关与滤波类型同步
  useEffect(() => {
    if (!gl) return;
    const shadowMapType: ShadowMapType =
      rendererConfig.shadow.type === 'Basic'
        ? BasicShadowMap
        : rendererConfig.shadow.type === 'PCF'
        ? PCFShadowMap
        : rendererConfig.shadow.type === 'VSM'
        ? VSMShadowMap
        : PCFSoftShadowMap;

    const changed =
      gl.shadowMap.enabled !== rendererConfig.shadow.enabled ||
      gl.shadowMap.type !== shadowMapType;

    gl.shadowMap.enabled = rendererConfig.shadow.enabled;
    gl.shadowMap.type = shadowMapType;
    if (changed) {
      gl.shadowMap.needsUpdate = true;
      scene.traverse((obj) => {
        if (obj instanceof Mesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            m.needsUpdate = true;
          });
        }
      });
    }
  }, [gl, scene, rendererConfig.shadow.enabled, rendererConfig.shadow.type]);

  // 渲染清晰度（DPR）同步
  useEffect(() => {
    if (!gl) return;
    const dpr = window.devicePixelRatio || 1;
    const targetDpr =
      rendererConfig.frameRate.type === '高帧率'
        ? Math.min(dpr, 2)
        : rendererConfig.frameRate.type === '低帧率'
        ? 1
        : Math.min(dpr, 1.5);
    if (Math.abs(gl.getPixelRatio() - targetDpr) > 0.02) {
      gl.setPixelRatio(targetDpr);
    }
  }, [gl, rendererConfig.frameRate.type]);

  return null;
});

RendererSync.displayName = 'RendererSync';

export default RendererSync;
