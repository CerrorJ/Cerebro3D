/**
 * 影视级天气效果管理器（WeatherManager）
 * 全面重构：
 * 1. 真实 3D 倾斜雨丝（THREE.LineSegments 渐变尾迹 + 聚焦摄影棚空间 + 地面水花涟漪）
 * 2. 多层次柔焦飘雪（程序化柔光散景雪花贴图 + 独立风场相位/旋涡飘落）
 * 3. 大气景深雾（Linear / Exponential 实时无缝同步）
 */

import {
  Scene,
  Fog,
  FogExp2,
  Color,
  Points,
  LineSegments,
  LineBasicMaterial,
  BufferGeometry,
  BufferAttribute,
  PointsMaterial,
  AdditiveBlending,
  Clock,
  CanvasTexture,
  MathUtils,
} from 'three';
import type { WeatherConfig } from '@/components/ProjectEditor/rightPanels/types/WeatherConfig.types';

const RAIN_SPAN = 26;
const RAIN_HEIGHT = 18;
const SNOW_SPAN = 24;
const SNOW_HEIGHT = 16;
const RIPPLE_COUNT = 42;
const RIPPLE_SEGMENTS = 16;

function createSoftSnowflakeTexture(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  // 柔和发光散景雪花核（无锯齿硬边）
  const grad = ctx.createRadialGradient(half, half, 1, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(240,248,255,0.85)');
  grad.addColorStop(0.7, 'rgba(215,235,255,0.25)');
  grad.addColorStop(1, 'rgba(215,235,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class WeatherManager {
  private scene: Scene;
  private weatherConfig: WeatherConfig;

  private snowTexture: CanvasTexture | null = null;

  // 3D 雨丝（LineSegments）
  private rainLines: LineSegments | null = null;
  private rainGeometry: BufferGeometry | null = null;
  private rainMaterial: LineBasicMaterial | null = null;
  private rainSpeeds: Float32Array | null = null;

  // 地面雨滴水花涟漪
  private rippleLines: LineSegments | null = null;
  private rippleGeometry: BufferGeometry | null = null;
  private rippleMaterial: LineBasicMaterial | null = null;
  private rippleState: { x: number; z: number; age: number; maxAge: number; maxRadius: number }[] = [];

  // 多层柔焦雪花
  private snowParticles: Points | null = null;
  private snowGeometry: BufferGeometry | null = null;
  private snowMaterial: PointsMaterial | null = null;
  private snowMeta: Float32Array | null = null; // [phase, fallSpeed, swayAmp] per particle

  private clock: Clock;
  private elapsed = 0;
  private animationId: number | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.clock = new Clock();
    this.snowTexture = createSoftSnowflakeTexture();
    this.weatherConfig = {
      fog: { enabled: false, type: 'Exponential', color: '#181c26', near: 6, far: 28, density: 0.048 },
      rain: { enabled: false, speed: 1.0, color: '#93c5fd', size: 0.55, arc: 12, opacity: 0.52, particleCount: 1800 },
      snow: { enabled: false, speed: 0.7, density: 0.9, size: 0.24, opacity: 0.82, color: '#eef6ff', particleCount: 1600 },
    };
  }

  updateConfig(config: WeatherConfig): void {
    this.weatherConfig = {
      fog: { ...config.fog },
      rain: { ...config.rain },
      snow: { ...config.snow },
    };
    this.applyFogEffect();
    this.applyRainEffect();
    this.applySnowEffect();
  }

  /* ---------------- 1. 大气雾效果 ---------------- */
  private applyFogEffect(): void {
    const fogConfig = this.weatherConfig.fog;
    if (fogConfig.enabled) {
      const color = new Color(fogConfig.color || '#181c26');
      if (fogConfig.type === 'Linear') {
        this.scene.fog = new Fog(color, fogConfig.near, Math.max(fogConfig.near + 2, fogConfig.far));
      } else {
        this.scene.fog = new FogExp2(color, fogConfig.density);
      }
    } else {
      this.scene.fog = null;
    }
  }

  /* ---------------- 2. 真实 3D 倾斜雨丝 + 地面涟漪 ---------------- */
  private applyRainEffect(): void {
    const rain = this.weatherConfig.rain;
    if (rain.enabled) {
      const targetCount = Math.max(200, Math.min(5000, Math.round(rain.particleCount || 1800)));
      const currentCount = this.rainSpeeds ? this.rainSpeeds.length : 0;
      if (!this.rainLines || currentCount !== targetCount) {
        this.removeRainEffects();
        this.createRainEffects(targetCount);
      } else if (this.rainMaterial && this.rippleMaterial) {
        this.rainMaterial.color.set(rain.color || '#93c5fd');
        this.rainMaterial.opacity = rain.opacity;
        this.rainMaterial.needsUpdate = true;
        this.rippleMaterial.color.set(rain.color || '#93c5fd');
        this.rippleMaterial.opacity = Math.min(0.45, rain.opacity * 0.65);
        this.rippleMaterial.needsUpdate = true;
      }
    } else {
      this.removeRainEffects();
    }
  }

  private createRainEffects(count: number): void {
    const rain = this.weatherConfig.rain;
    const positions = new Float32Array(count * 2 * 3);
    const colors = new Float32Array(count * 2 * 3);
    const speeds = new Float32Array(count);

    const streakLen = Math.max(0.2, (rain.size || 0.55) * 1.15);
    const slantRad = MathUtils.degToRad(Math.max(-45, Math.min(45, rain.arc || 12)));
    const dx = Math.sin(slantRad) * streakLen;
    const dy = Math.cos(slantRad) * streakLen;

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * RAIN_SPAN;
      const y = Math.random() * RAIN_HEIGHT;
      const z = (Math.random() - 0.5) * RAIN_SPAN;
      speeds[i] = 0.78 + Math.random() * 0.48;

      const base = i * 6;
      // 雨丝顶部（柔和微暗）
      positions[base] = x - dx;
      positions[base + 1] = y + dy;
      positions[base + 2] = z;
      // 雨丝尾部（明亮雨滴）
      positions[base + 3] = x;
      positions[base + 4] = y;
      positions[base + 5] = z;

      colors[base] = 0.25;
      colors[base + 1] = 0.35;
      colors[base + 2] = 0.45;
      colors[base + 3] = 1.0;
      colors[base + 4] = 1.0;
      colors[base + 5] = 1.0;
    }

    this.rainSpeeds = speeds;
    this.rainGeometry = new BufferGeometry();
    this.rainGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.rainGeometry.setAttribute('color', new BufferAttribute(colors, 3));

    this.rainMaterial = new LineBasicMaterial({
      color: new Color(rain.color || '#93c5fd'),
      vertexColors: true,
      transparent: true,
      opacity: rain.opacity,
      blending: AdditiveBlending,
      depthWrite: false,
    });

    this.rainLines = new LineSegments(this.rainGeometry, this.rainMaterial);
    this.rainLines.name = '__weather_rain';
    this.scene.add(this.rainLines);

    // 创建地面雨滴水花涟漪
    this.rippleState = Array.from({ length: RIPPLE_COUNT }, () => ({
      x: (Math.random() - 0.5) * 18,
      z: (Math.random() - 0.5) * 18,
      age: Math.random() * 0.75,
      maxAge: 0.45 + Math.random() * 0.45,
      maxRadius: 0.14 + Math.random() * 0.24,
    }));

    const ripplePositions = new Float32Array(RIPPLE_COUNT * RIPPLE_SEGMENTS * 2 * 3);
    this.rippleGeometry = new BufferGeometry();
    this.rippleGeometry.setAttribute('position', new BufferAttribute(ripplePositions, 3));
    this.rippleMaterial = new LineBasicMaterial({
      color: new Color(rain.color || '#93c5fd'),
      transparent: true,
      opacity: Math.min(0.45, rain.opacity * 0.65),
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.rippleLines = new LineSegments(this.rippleGeometry, this.rippleMaterial);
    this.rippleLines.name = '__weather_rain_ripples';
    this.scene.add(this.rippleLines);
  }

  private removeRainEffects(): void {
    if (this.rainLines) {
      this.scene.remove(this.rainLines);
      this.rainLines = null;
    }
    this.rainGeometry?.dispose();
    this.rainGeometry = null;
    this.rainMaterial?.dispose();
    this.rainMaterial = null;
    this.rainSpeeds = null;

    if (this.rippleLines) {
      this.scene.remove(this.rippleLines);
      this.rippleLines = null;
    }
    this.rippleGeometry?.dispose();
    this.rippleGeometry = null;
    this.rippleMaterial?.dispose();
    this.rippleMaterial = null;
    this.rippleState = [];
  }

  /* ---------------- 3. 多层柔焦飘雪 ---------------- */
  private applySnowEffect(): void {
    const snow = this.weatherConfig.snow;
    if (snow.enabled) {
      const targetCount = Math.max(200, Math.min(4500, Math.round(snow.particleCount || 1600)));
      const currentCount = this.snowMeta ? this.snowMeta.length / 3 : 0;
      if (!this.snowParticles || currentCount !== targetCount) {
        this.removeSnowParticles();
        this.createSnowParticles(targetCount);
      } else if (this.snowMaterial) {
        this.snowMaterial.color.set(snow.color || '#eef6ff');
        this.snowMaterial.size = Math.max(0.05, snow.size || 0.24);
        this.snowMaterial.opacity = snow.opacity;
        this.snowMaterial.needsUpdate = true;
      }
    } else {
      this.removeSnowParticles();
    }
  }

  private createSnowParticles(count: number): void {
    const snow = this.weatherConfig.snow;
    const positions = new Float32Array(count * 3);
    const meta = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * SNOW_SPAN;
      positions[i * 3 + 1] = Math.random() * SNOW_HEIGHT;
      positions[i * 3 + 2] = (Math.random() - 0.5) * SNOW_SPAN;

      meta[i * 3] = Math.random() * Math.PI * 2; // 飘动相位
      meta[i * 3 + 1] = 0.65 + Math.random() * 0.7; // 独立下落倍率
      meta[i * 3 + 2] = 0.35 + Math.random() * 0.9; // 独立风力摆幅
    }

    this.snowMeta = meta;
    this.snowGeometry = new BufferGeometry();
    this.snowGeometry.setAttribute('position', new BufferAttribute(positions, 3));

    this.snowMaterial = new PointsMaterial({
      color: new Color(snow.color || '#eef6ff'),
      size: Math.max(0.05, snow.size || 0.24),
      transparent: true,
      opacity: snow.opacity,
      blending: AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      map: this.snowTexture,
    });

    this.snowParticles = new Points(this.snowGeometry, this.snowMaterial);
    this.snowParticles.name = '__weather_snow';
    this.scene.add(this.snowParticles);
  }

  private removeSnowParticles(): void {
    if (this.snowParticles) {
      this.scene.remove(this.snowParticles);
      this.snowParticles = null;
    }
    this.snowGeometry?.dispose();
    this.snowGeometry = null;
    this.snowMaterial?.dispose();
    this.snowMaterial = null;
    this.snowMeta = null;
  }

  /* ---------------- 动画更新循环 ---------------- */
  private animate(): void {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // 1. 更新 3D 雨丝与水花涟漪
    if (this.rainLines && this.rainGeometry && this.rainSpeeds && this.weatherConfig.rain.enabled) {
      const rain = this.weatherConfig.rain;
      const positions = this.rainGeometry.attributes.position.array as Float32Array;
      const fallBase = Math.max(6, (rain.speed || 1.0) * 24);
      const streakLen = Math.max(0.2, (rain.size || 0.55) * 1.15);
      const slantRad = MathUtils.degToRad(Math.max(-45, Math.min(45, rain.arc || 12)));
      const sinA = Math.sin(slantRad);
      const cosA = Math.cos(slantRad);
      const dx = sinA * streakLen;
      const dy = cosA * streakLen;

      for (let i = 0; i < this.rainSpeeds.length; i++) {
        const base = i * 6;
        const v = fallBase * this.rainSpeeds[i] * dt;
        let x = positions[base + 3] + sinA * v;
        let y = positions[base + 4] - cosA * v;
        let z = positions[base + 5];

        if (y < 0) {
          y = RAIN_HEIGHT + Math.random() * 2;
          x = (Math.random() - 0.5) * RAIN_SPAN;
          z = (Math.random() - 0.5) * RAIN_SPAN;
        } else if (x > RAIN_SPAN * 0.5) {
          x -= RAIN_SPAN;
        } else if (x < -RAIN_SPAN * 0.5) {
          x += RAIN_SPAN;
        }

        positions[base] = x - dx;
        positions[base + 1] = y + dy;
        positions[base + 2] = z;
        positions[base + 3] = x;
        positions[base + 4] = y;
        positions[base + 5] = z;
      }
      this.rainGeometry.attributes.position.needsUpdate = true;

      // 更新地面水花涟漪
      if (this.rippleGeometry) {
        const rPos = this.rippleGeometry.attributes.position.array as Float32Array;
        let ptr = 0;
        for (const r of this.rippleState) {
          r.age += dt * Math.max(0.5, rain.speed || 1);
          if (r.age >= r.maxAge) {
            r.age = 0;
            r.x = (Math.random() - 0.5) * 18;
            r.z = (Math.random() - 0.5) * 18;
            r.maxRadius = 0.14 + Math.random() * 0.24;
          }
          const t = r.age / r.maxAge;
          const rad = Math.max(0.01, t * r.maxRadius);
          for (let s = 0; s < RIPPLE_SEGMENTS; s++) {
            const a0 = (s / RIPPLE_SEGMENTS) * Math.PI * 2;
            const a1 = ((s + 1) / RIPPLE_SEGMENTS) * Math.PI * 2;
            rPos[ptr++] = r.x + Math.cos(a0) * rad;
            rPos[ptr++] = 0.025;
            rPos[ptr++] = r.z + Math.sin(a0) * rad;
            rPos[ptr++] = r.x + Math.cos(a1) * rad;
            rPos[ptr++] = 0.025;
            rPos[ptr++] = r.z + Math.sin(a1) * rad;
          }
        }
        this.rippleGeometry.attributes.position.needsUpdate = true;
      }
    }

    // 2. 更新柔焦飘雪
    if (this.snowParticles && this.snowGeometry && this.snowMeta && this.weatherConfig.snow.enabled) {
      const snow = this.weatherConfig.snow;
      const positions = this.snowGeometry.attributes.position.array as Float32Array;
      const count = this.snowMeta.length / 3;
      const baseFall = Math.max(0.4, (snow.speed || 0.7) * 1.9);
      const windSwirl = snow.density ?? 0.9;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const phase = this.snowMeta[idx];
        const mult = this.snowMeta[idx + 1];
        const amp = this.snowMeta[idx + 2];

        positions[idx + 1] -= baseFall * mult * dt;
        positions[idx] += Math.sin(this.elapsed * 0.9 + phase) * amp * windSwirl * 0.75 * dt;
        positions[idx + 2] += Math.cos(this.elapsed * 0.75 + phase * 1.3) * amp * windSwirl * 0.55 * dt;

        if (positions[idx + 1] < 0) {
          positions[idx + 1] = SNOW_HEIGHT;
          positions[idx] = (Math.random() - 0.5) * SNOW_SPAN;
          positions[idx + 2] = (Math.random() - 0.5) * SNOW_SPAN;
        }
      }
      this.snowGeometry.attributes.position.needsUpdate = true;
    }

    this.animationId = requestAnimationFrame(() => this.animate());
  }

  startAnimation(): void {
    if (!this.animationId) {
      this.clock.start();
      this.animate();
    }
  }

  stopAnimation(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  destroy(): void {
    this.stopAnimation();
    this.removeRainEffects();
    this.removeSnowParticles();
    this.scene.fog = null;
    this.snowTexture?.dispose();
    this.snowTexture = null;
  }
}
