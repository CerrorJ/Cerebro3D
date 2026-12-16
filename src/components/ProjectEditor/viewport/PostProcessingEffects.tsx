/**
 * 电影级 HDR 多重采样后期处理管线（PostProcessingEffects）
 * 重构亮点：
 * 1. 使用 HalfFloatType + WebGL2 4x MSAA RenderTarget，彻底消除锯齿、色带与辉光发白
 * 2. 新增 GPU 电影调色（亮度/对比度/饱和度）+ 暗角 Vignette + 镜头色散 Chromatic Aberration 着色器
 * 3. 修复景深 BokehPass 光圈量纲（不再全屏糊成一团）与像素风真彩色马赛克着色器
 * 4. 无特效启用时完全零开销回退至 R3F 原生渲染，且销毁时彻底释放 WebGL 显存
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import {
  EffectComposer,
  RenderPass,
  OutlinePass,
  UnrealBloomPass,
  SMAAPass,
  HalftonePass,
  ShaderPass,
} from 'three-stdlib';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import {
  Vector2,
  ShaderMaterial,
  WebGLRenderTarget,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
} from 'three';
import type { PostProcessingEffectsProps } from './types/PostProcessingEffects.types';
import { LUTManager, type LUTType } from './LUTManager';
import { LUTShader } from './LUTShader';

/* ---- 自定义 GPU 着色器 1：电影调色 + 暗角 + 镜头色散 ---- */
const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uEnableVignette: { value: 0 },
    uVignetteOffset: { value: 1.08 },
    uVignetteDarkness: { value: 0.52 },
    uEnableGrade: { value: 0 },
    uBrightness: { value: 0.0 },
    uContrast: { value: 0.0 },
    uSaturation: { value: 0.0 },
    uEnableCA: { value: 0 },
    uCAOffset: { value: 0.0018 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uEnableVignette;
    uniform float uVignetteOffset;
    uniform float uVignetteDarkness;
    uniform float uEnableGrade;
    uniform float uBrightness;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uEnableCA;
    uniform float uCAOffset;
    varying vec2 vUv;

    void main() {
      vec4 col;
      if (uEnableCA > 0.5) {
        vec2 dir = vUv - vec2(0.5);
        float dist = length(dir);
        vec2 shift = dir * dist * uCAOffset * 2.2;
        float r = texture2D(tDiffuse, vUv + shift).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - shift).b;
        float a = texture2D(tDiffuse, vUv).a;
        col = vec4(r, g, b, a);
      } else {
        col = texture2D(tDiffuse, vUv);
      }

      if (uEnableGrade > 0.5) {
        // 亮度与对比度
        col.rgb += uBrightness;
        col.rgb = (col.rgb - 0.5) * (1.0 + uContrast) + 0.5;
        // 饱和度
        float luma = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
        col.rgb = mix(vec3(luma), col.rgb, 1.0 + uSaturation);
      }

      if (uEnableVignette > 0.5) {
        vec2 uv = (vUv - vec2(0.5)) * vec2(uVignetteOffset);
        float vig = clamp(1.0 - dot(uv, uv) * uVignetteDarkness, 0.15, 1.0);
        col.rgb *= vig;
      }

      gl_FragColor = vec4(max(col.rgb, 0.0), col.a);
    }
  `,
};

/* ---- 自定义 GPU 着色器 2：真彩色锐利像素艺术（替代黑白 DotScreenPass） ---- */
const PixelMosaicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new Vector2(1280, 720) },
    uPixelSize: { value: 5.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uPixelSize;
    varying vec2 vUv;
    void main() {
      vec2 stepUv = max(vec2(1.0), vec2(uPixelSize)) / max(uResolution, vec2(1.0));
      vec2 snapped = stepUv * (floor(vUv / stepUv) + 0.5);
      gl_FragColor = texture2D(tDiffuse, snapped);
    }
  `,
};

const PostProcessingEffects: React.FC<PostProcessingEffectsProps> = ({
  selectedObjects = [],
  config,
}) => {
  const { gl, scene, camera, size } = useThree();
  const [lutTextures, setLutTextures] = useState<Map<LUTType, any>>(new Map());

  useEffect(() => {
    const loadLUTTexture = async () => {
      if (config.lut.enabled && config.lut.lutType) {
        const lutManager = LUTManager.getInstance();
        try {
          const texture = await lutManager.getLUTTexture(config.lut.lutType as LUTType);
          setLutTextures((prev) => new Map(prev).set(config.lut.lutType as LUTType, texture));
        } catch (error) {
          console.warn('Failed to load LUT texture:', error);
        }
      }
    };
    loadLUTTexture();
  }, [config.lut.enabled, config.lut.lutType]);

  const hasCinemaGrade = Boolean(
    config.vignette?.enabled ||
      config.colorGrading?.enabled ||
      config.chromaticAberration?.enabled
  );

  const hasActiveEffects = useMemo(() => {
    return Boolean(
      config.antialiasing.enabled ||
        (config.outline.enabled && selectedObjects.length > 0) ||
        config.bloom.enabled ||
        (config.lut.enabled &&
          config.lut.lutType &&
          lutTextures.has(config.lut.lutType as LUTType)) ||
        config.motionBlur.enabled ||
        config.zoom.enabled ||
        config.pixel.enabled ||
        config.halftone.enabled ||
        hasCinemaGrade
    );
  }, [config, selectedObjects.length, lutTextures, hasCinemaGrade]);

  const { composer, renderTarget } = useMemo(() => {
    if (!hasActiveEffects) {
      return { composer: null, renderTarget: null };
    }

    const dpr = Math.min(gl.getPixelRatio() || 1, 2);
    const rtW = Math.max(1, Math.floor(size.width * dpr));
    const rtH = Math.max(1, Math.floor(size.height * dpr));

    // HDR 16-bit HalfFloat + WebGL2 4x MSAA 离屏缓冲：高光不截断、边缘不锯齿
    const rt = new WebGLRenderTarget(rtW, rtH, {
      type: HalfFloatType,
      format: RGBAFormat,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      samples: gl.capabilities.isWebGL2 ? 4 : 0,
    });

    const effectComposer = new EffectComposer(gl, rt);
    effectComposer.setPixelRatio(dpr);
    effectComposer.setSize(size.width, size.height);

    // 1. 基础场景渲染
    effectComposer.addPass(new RenderPass(scene, camera));

    // 2. 选中描边 Outline（精致蓝边）
    if (config.outline.enabled && selectedObjects.length > 0) {
      try {
        const outlinePass = new OutlinePass(new Vector2(size.width, size.height), scene, camera);
        outlinePass.edgeStrength = config.outline.edgeStrength;
        outlinePass.edgeGlow = config.outline.edgeGlow;
        outlinePass.edgeThickness = config.outline.edgeThickness;
        outlinePass.visibleEdgeColor.set(config.outline.visibleEdgeColor || '#3b82f6');
        if (config.outline.showHiddenEdges) {
          outlinePass.hiddenEdgeColor.set(config.outline.hiddenEdgeColor || '#1d4ed8');
        } else {
          outlinePass.hiddenEdgeColor.setRGB(0, 0, 0);
        }
        outlinePass.selectedObjects = selectedObjects;
        effectComposer.addPass(outlinePass);
      } catch (err) {
        console.warn('OutlinePass init error:', err);
      }
    }

    // 3. 电影级 HDR 辉光 Bloom
    if (config.bloom.enabled) {
      try {
        const bloomPass = new UnrealBloomPass(
          new Vector2(size.width, size.height),
          config.bloom.strength,
          config.bloom.radius,
          config.bloom.threshold
        );
        effectComposer.addPass(bloomPass);
      } catch (err) {
        console.warn('BloomPass init error:', err);
      }
    }

    // 4. 景深散景 Bokeh（校准后的真实光圈量纲）
    if (config.zoom.enabled) {
      try {
        const bokehPass = new BokehPass(scene, camera, {
          focus: Math.max(0.5, config.zoom.focus),
          aperture: Math.max(0.0001, config.zoom.aperture * 0.0025),
          maxblur: Math.min(0.03, config.zoom.maxBlur),
        });
        effectComposer.addPass(bokehPass);
      } catch (err) {
        console.warn('BokehPass init error:', err);
      }
    }

    // 5. LUT 电影调色滤镜
    if (config.lut.enabled && config.lut.lutType && lutTextures.has(config.lut.lutType as LUTType)) {
      try {
        const lutTexture = lutTextures.get(config.lut.lutType as LUTType);
        const lutMaterial = new ShaderMaterial({
          uniforms: {
            tDiffuse: { value: null },
            lut: { value: lutTexture },
            lutSize: { value: 32 },
            intensity: { value: config.lut.intensity },
          },
          vertexShader: LUTShader.vertexShader,
          fragmentShader: LUTShader.fragmentShader,
        });
        effectComposer.addPass(new ShaderPass(lutMaterial));
      } catch (err) {
        console.warn('LUTPass init error:', err);
      }
    }

    // 6. 运动残影
    if (config.motionBlur.enabled) {
      try {
        effectComposer.addPass(new AfterimagePass(Math.min(0.95, Math.max(0.2, config.motionBlur.decay))));
      } catch (err) {
        console.warn('AfterimagePass init error:', err);
      }
    }

    // 7. 真彩色锐利像素风
    if (config.pixel.enabled) {
      const pixelPass = new ShaderPass(PixelMosaicShader);
      pixelPass.uniforms.uResolution.value.set(size.width, size.height);
      pixelPass.uniforms.uPixelSize.value = Math.max(2, config.pixel.pixelSize || 5);
      effectComposer.addPass(pixelPass);
    }

    // 8. 半色调网点
    if (config.halftone.enabled) {
      try {
        const halftonePass = new HalftonePass(size.width, size.height, {
          shape:
            config.halftone.shape === 'dot'
              ? 1
              : config.halftone.shape === 'line'
              ? 2
              : config.halftone.shape === 'cross'
              ? 3
              : 4,
          radius: config.halftone.radius,
          rotateR: (config.halftone.rotateR * Math.PI) / 180,
          rotateG: (config.halftone.rotateG * Math.PI) / 180,
          rotateB: (config.halftone.rotateB * Math.PI) / 180,
          scatter: config.halftone.scatter,
          blending: config.halftone.blending,
          blendingMode:
            config.halftone.blendingMode === 'linear'
              ? 1
              : config.halftone.blendingMode === 'multiply'
              ? 2
              : config.halftone.blendingMode === 'add'
              ? 3
              : config.halftone.blendingMode === 'lighter'
              ? 4
              : 5,
          greyscale: config.halftone.greyscale ? 1 : 0,
        });
        effectComposer.addPass(halftonePass);
      } catch (err) {
        console.warn('HalftonePass init error:', err);
      }
    }

    // 9. 输出色调映射与 sRGB 校正（在暗角/调色之前完成 ACES 曲线）
    effectComposer.addPass(new OutputPass());

    // 10. 电影暗角 + 调色 + 镜头色散（在 sRGB 空间执行，层次柔和自然）
    if (hasCinemaGrade) {
      const gradePass = new ShaderPass(CinemaGradeShader);
      gradePass.uniforms.uEnableVignette.value = config.vignette?.enabled ? 1 : 0;
      gradePass.uniforms.uVignetteOffset.value = config.vignette?.offset ?? 1.08;
      gradePass.uniforms.uVignetteDarkness.value = config.vignette?.darkness ?? 0.52;
      gradePass.uniforms.uEnableGrade.value = config.colorGrading?.enabled ? 1 : 0;
      gradePass.uniforms.uBrightness.value = config.colorGrading?.brightness ?? 0;
      gradePass.uniforms.uContrast.value = config.colorGrading?.contrast ?? 0.08;
      gradePass.uniforms.uSaturation.value = config.colorGrading?.saturation ?? 0.1;
      gradePass.uniforms.uEnableCA.value = config.chromaticAberration?.enabled ? 1 : 0;
      gradePass.uniforms.uCAOffset.value = config.chromaticAberration?.offset ?? 0.0018;
      effectComposer.addPass(gradePass);
    }

    // 11. 额外 SMAA 抗锯齿（可选）
    if (config.antialiasing.enabled) {
      try {
        effectComposer.addPass(new SMAAPass(rtW, rtH));
      } catch (err) {
        console.warn('SMAAPass init error:', err);
      }
    }

    return { composer: effectComposer, renderTarget: rt };
  }, [hasActiveEffects, hasCinemaGrade, gl, scene, camera, size.width, size.height, config, selectedObjects, lutTextures]);

  useEffect(() => {
    return () => {
      try {
        composer?.dispose();
        renderTarget?.dispose();
      } catch {
        // ignore
      }
    };
  }, [composer, renderTarget]);

  useFrame(() => {
    if (composer) {
      composer.render();
    }
  }, hasActiveEffects ? 1 : 0);

  return null;
};

export default PostProcessingEffects;
