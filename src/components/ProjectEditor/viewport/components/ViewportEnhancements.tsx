/**
 * 视口专业增强组件集：
 * 1. ShadingModeController: PBR实景 / 纯白素模(Clay) / 拓扑线框(Wireframe) / 法线视图(Normals) 无损切换
 * 2. AnnotationsAndRuler3D: 3D 热点编号标注 (<Html>) + 两点空间测距标尺
 * 3. ViewportExportBridge: 暴露透明底 PNG 渲染与 360° 视频录制控制柄
 */

import React, { useEffect, useMemo, useRef, useImperativeHandle } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { Html, Line, ContactShadows, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type { Scene3DService } from '@/hooks/three/services/Scene3DService';
import type { ObjectInteractionConfig } from '@/services/interactionEngine';
import {
  evaluateKeyframeTracksAtTime,
  type ObjectKeyframeTrack,
} from '@/services/keyframeEngine';
import { findPrimaryMesh } from '@/services/primitiveFactory';
import {
  exportTransparentPNG,
  recordTurntableVideo,
  type HotspotAnnotation,
} from '@/services/proExporter';

export type ShadingMode = 'pbr' | 'clay' | 'wireframe' | 'normals' | 'uv';

export interface MeasurePoint {
  x: number;
  y: number;
  z: number;
}

export interface ViewportExportHandle {
  captureTransparentPNG: (projectTitle: string, scaleFactor?: 1 | 2 | 4) => boolean;
  record360Video: (
    projectTitle: string,
    onProgress?: (pct: number) => void
  ) => Promise<{ success: boolean; message: string }>;
  getCurrentCameraPose: () => {
    position: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
  };
}

/**
 * 程序化生成高清 UV 棋盘格贴图（离线可用，带象限区分与网格线）
 */
function createUVCheckerTexture(): THREE.CanvasTexture {
  const size = 512;
  const cells = 8;
  const cellSize = size / cells;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const isEven = (x + y) % 2 === 0;
        const quadrantTint =
          x < cells / 2 && y < cells / 2
            ? isEven
              ? '#e2e8f0'
              : '#334155'
            : x >= cells / 2 && y < cells / 2
            ? isEven
              ? '#bfdbfe'
              : '#1e3a8a'
            : x < cells / 2 && y >= cells / 2
            ? isEven
              ? '#bbf7d0'
              : '#14532d'
            : isEven
            ? '#fde68a'
            : '#78350f';
        ctx.fillStyle = quadrantTint;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * cellSize + 0.5, y * cellSize + 0.5, cellSize - 1, cellSize - 1);

        ctx.fillStyle = isEven ? '#0f172a' : '#f8fafc';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          `${String.fromCharCode(65 + x)}${y + 1}`,
          x * cellSize + cellSize / 2,
          y * cellSize + cellSize / 2
        );
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/* ---------------- 1. 视口着色模式无损覆盖（仅作用于用户场景模型，保留网格与操作手柄） ---------------- */
export const ShadingModeController: React.FC<{
  mode: ShadingMode;
  scene3DService?: Scene3DService;
  sceneVersion: number;
}> = ({ mode, scene3DService, sceneVersion }) => {
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(
    new Map()
  );

  const clayMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d4d7de',
        roughness: 0.78,
        metalness: 0.04,
      }),
    []
  );

  const wireMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#60a5fa',
        wireframe: true,
      }),
    []
  );

  const normalMat = useMemo(() => new THREE.MeshNormalMaterial({ flatShading: false }), []);

  const { uvTexture, uvMat } = useMemo(() => {
    const tex = createUVCheckerTexture();
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
      metalness: 0.05,
    });
    return { uvTexture: tex, uvMat: mat };
  }, []);

  useEffect(() => {
    const saved = originalMaterialsRef.current;

    const restoreAll = () => {
      saved.forEach((origMat, mesh) => {
        mesh.material = origMat;
      });
      saved.clear();
    };

    if (mode === 'pbr') {
      restoreAll();
      return;
    }

    const overrideMat =
      mode === 'clay'
        ? clayMat
        : mode === 'wireframe'
        ? wireMat
        : mode === 'uv'
        ? uvMat
        : normalMat;

    scene3DService?.getAllObjects().forEach((rootObj) => {
      if (rootObj.userData?.isSceneLight) return;
      rootObj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (!saved.has(mesh)) {
            saved.set(mesh, mesh.material);
          }
          mesh.material = overrideMat;
        }
      });
    });

    return () => {
      restoreAll();
    };
  }, [mode, scene3DService, sceneVersion, clayMat, wireMat, normalMat, uvMat]);

  useEffect(() => {
    return () => {
      clayMat.dispose();
      wireMat.dispose();
      normalMat.dispose();
      uvMat.dispose();
      uvTexture.dispose();
    };
  }, [clayMat, wireMat, normalMat, uvMat, uvTexture]);

  return null;
};

/* ---------------- 1.5 棚拍级地面增强：接触阴影 & 镜面反射展台 ---------------- */
export const StudioStageFloor: React.FC<{
  contactShadows: boolean;
  shadowOpacity: number;
  shadowBlur: number;
  reflectiveFloor: boolean;
  reflectorMirror: number;
  reflectorRoughness: number;
  reflectorColor: string;
}> = ({
  contactShadows,
  shadowOpacity,
  shadowBlur,
  reflectiveFloor,
  reflectorMirror,
  reflectorRoughness,
  reflectorColor,
}) => {
  // 关键防冲突：开启镜面反射展台时禁用 ContactShadows，避免接触阴影采样镜面网格造成全地面发黑/双重方框伪影
  const showContactShadows = contactShadows && !reflectiveFloor;
  const calibratedStrength = 0.35 + Math.max(0, Math.min(1, reflectorMirror)) * 0.65;
  const calibratedRoughness = Math.max(0.18, Math.min(0.95, reflectorRoughness));

  return (
    <group name="__studio_stage">
      {showContactShadows && (
        <ContactShadows
          position={[0, 0.003, 0]}
          opacity={Math.min(0.42, shadowOpacity)}
          scale={20}
          blur={Math.max(1.8, shadowBlur)}
          far={4.5}
          resolution={512}
          color="#05070b"
        />
      )}
      {reflectiveFloor && (
        <mesh
          name="__studio_stage_reflector"
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.002, 0]}
          receiveShadow
        >
          <planeGeometry args={[56, 56]} />
          <MeshReflectorMaterial
            blur={[220, 70]}
            resolution={512}
            mixBlur={0.78}
            mixStrength={calibratedStrength}
            roughness={calibratedRoughness}
            depthScale={0.35}
            minDepthThreshold={0.45}
            maxDepthThreshold={1.35}
            color={reflectorColor}
            metalness={0.22}
            mirror={Math.min(0.85, reflectorMirror)}
          />
        </mesh>
      )}
    </group>
  );
};

/* ---------------- 2. 3D 热点标注与空间测距标尺 ---------------- */
export const AnnotationsAndRuler3D: React.FC<{
  hotspots: HotspotAnnotation[];
  activeHotspotId: string | null;
  onSelectHotspot: (hotspot: HotspotAnnotation) => void;
  measurePoints: MeasurePoint[];
}> = ({ hotspots, activeHotspotId, onSelectHotspot, measurePoints }) => {
  const measureDistance = useMemo(() => {
    if (measurePoints.length < 2) return null;
    const a = new THREE.Vector3(measurePoints[0].x, measurePoints[0].y, measurePoints[0].z);
    const b = new THREE.Vector3(measurePoints[1].x, measurePoints[1].y, measurePoints[1].z);
    return {
      meters: a.distanceTo(b),
      mid: a.clone().add(b).multiplyScalar(0.5),
    };
  }, [measurePoints]);

  return (
    <group name="__studio_overlays">
      {/* 3D 热点标注 */}
      {hotspots.map((hs, index) => {
        const isOpen = activeHotspotId === hs.id;
        return (
          <group key={hs.id} position={[hs.position.x, hs.position.y, hs.position.z]}>
            <Html center distanceFactor={10} zIndexRange={[18, 0]}>
              <div className={`studio-hotspot-pin ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="hotspot-dot tabular-nums"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectHotspot(hs);
                  }}
                >
                  {index + 1}
                </button>
                {isOpen && (
                  <div className="hotspot-popover" onClick={(e) => e.stopPropagation()}>
                    <div className="hotspot-popover__title">{hs.title}</div>
                    {hs.description && (
                      <div className="hotspot-popover__desc">{hs.description}</div>
                    )}
                  </div>
                )}
              </div>
            </Html>
          </group>
        );
      })}

      {/* 空间测距端点与连线 */}
      {measurePoints.map((pt, idx) => (
        <mesh key={idx} position={[pt.x, pt.y, pt.z]}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshBasicMaterial color={idx === 0 ? '#ef4444' : '#3b82f6'} depthTest={false} />
        </mesh>
      ))}

      {measurePoints.length === 2 && measureDistance && (
        <>
          <Line
            points={[
              [measurePoints[0].x, measurePoints[0].y, measurePoints[0].z],
              [measurePoints[1].x, measurePoints[1].y, measurePoints[1].z],
            ]}
            color="#f59e0b"
            lineWidth={2}
          />
          <Html
            position={[measureDistance.mid.x, measureDistance.mid.y + 0.16, measureDistance.mid.z]}
            center
          >
            <div className="studio-ruler-badge tabular-nums">
              {measureDistance.meters.toFixed(3)} m · {Math.round(measureDistance.meters * 1000)} mm
            </div>
          </Html>
        </>
      )}
    </group>
  );
};

/* ---------------- 3. 导出与机位捕获桥接 ---------------- */
export const ViewportExportBridge: React.FC<{
  exportRef?: React.MutableRefObject<ViewportExportHandle | null>;
  orbitControlsRef: React.MutableRefObject<any>;
}> = ({ exportRef, orbitControlsRef }) => {
  const { gl, scene, camera } = useThree();

  useImperativeHandle(
    exportRef,
    () => ({
      captureTransparentPNG: (projectTitle: string, scaleFactor: 1 | 2 | 4 = 1) =>
        exportTransparentPNG(gl, scene, camera, projectTitle, scaleFactor),
      record360Video: (projectTitle: string, onProgress?: (pct: number) => void) =>
        recordTurntableVideo({
          canvas: gl.domElement,
          camera,
          orbitControls: orbitControlsRef.current,
          projectTitle,
          onProgress,
        }),
      getCurrentCameraPose: () => {
        const target = orbitControlsRef.current?.target || new THREE.Vector3();
        return {
          position: {
            x: parseFloat(camera.position.x.toFixed(3)),
            y: parseFloat(camera.position.y.toFixed(3)),
            z: parseFloat(camera.position.z.toFixed(3)),
          },
          target: {
            x: parseFloat(target.x.toFixed(3)),
            y: parseFloat(target.y.toFixed(3)),
            z: parseFloat(target.z.toFixed(3)),
          },
        };
      },
    }),
    [gl, scene, camera, orbitControlsRef]
  );

  return null;
};

/* ---------------- 4. 无代码交互预览运行时驱动器 ---------------- */
interface BaseObjectSnapshot {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: THREE.Vector3;
  visible: boolean;
  color?: THREE.Color;
  progress: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const InteractivePreviewController: React.FC<{
  previewMode: boolean;
  scene3DService?: Scene3DService;
  interactions: Record<string, ObjectInteractionConfig>;
  activeInteractionIds: Record<string, boolean>;
}> = ({ previewMode, scene3DService, interactions, activeInteractionIds }) => {
  const baseMapRef = useRef<Map<string, BaseObjectSnapshot>>(new Map());
  const tmpColorRef = useRef(new THREE.Color());
  const targetColorRef = useRef(new THREE.Color());

  // 进入/退出预览模式时：快照并还原默认态，同时隐藏/恢复独立光源编辑灯泡
  useEffect(() => {
    const baseMap = baseMapRef.current;
    const allObjects = scene3DService?.getAllObjects();

    if (previewMode && allObjects) {
      baseMap.clear();
      allObjects.forEach((obj, id) => {
        if (obj.userData?.isSceneLight) {
          obj.traverse((c) => {
            if (c.name === '__scene_light_gizmo') c.visible = false;
          });
        }
        const mesh = findPrimaryMesh(obj);
        const mat = mesh && !Array.isArray(mesh.material) ? (mesh.material as any) : null;
        baseMap.set(id, {
          pos: obj.position.clone(),
          rot: obj.rotation.clone(),
          scale: obj.scale.clone(),
          visible: obj.visible,
          color: mat?.color ? mat.color.clone() : undefined,
          progress: 0,
        });
      });
    } else if (!previewMode && allObjects) {
      allObjects.forEach((obj, id) => {
        if (obj.userData?.isSceneLight) {
          obj.traverse((c) => {
            if (c.name === '__scene_light_gizmo') c.visible = true;
          });
        }
        const snap = baseMap.get(id);
        if (snap) {
          obj.position.copy(snap.pos);
          obj.rotation.copy(snap.rot);
          obj.scale.copy(snap.scale);
          obj.visible = snap.visible;
          if (snap.color) {
            const mesh = findPrimaryMesh(obj);
            const mat = mesh && !Array.isArray(mesh.material) ? (mesh.material as any) : null;
            if (mat?.color) {
              mat.color.copy(snap.color);
              mat.needsUpdate = true;
            }
          }
        }
      });
      baseMap.clear();
    }

    return () => {
      if (previewMode && allObjects) {
        allObjects.forEach((obj, id) => {
          if (obj.userData?.isSceneLight) {
            obj.traverse((c) => {
              if (c.name === '__scene_light_gizmo') c.visible = true;
            });
          }
          const snap = baseMap.get(id);
          if (snap) {
            obj.position.copy(snap.pos);
            obj.rotation.copy(snap.rot);
            obj.scale.copy(snap.scale);
            obj.visible = snap.visible;
          }
        });
        baseMap.clear();
      }
    };
  }, [previewMode, scene3DService]);

  useFrame((_, delta) => {
    if (!previewMode || !scene3DService) return;
    const baseMap = baseMapRef.current;

    Object.entries(interactions).forEach(([id, cfg]) => {
      if (!cfg?.enabled) return;
      const obj = scene3DService.getObject(id);
      const snap = baseMap.get(id);
      if (!obj || !snap) return;

      const isActive = Boolean(activeInteractionIds[id]);
      const targetProgress = isActive ? 1 : 0;
      const step = Math.min(1, delta / Math.max(0.08, cfg.duration || 0.45));

      if (snap.progress < targetProgress) {
        snap.progress = Math.min(targetProgress, snap.progress + step);
      } else if (snap.progress > targetProgress) {
        snap.progress = Math.max(targetProgress, snap.progress - step);
      }

      const k = easeOutCubic(snap.progress);

      obj.position.set(
        snap.pos.x + cfg.positionOffset.x * k,
        snap.pos.y + cfg.positionOffset.y * k,
        snap.pos.z + cfg.positionOffset.z * k
      );
      obj.rotation.set(
        snap.rot.x + THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.x) * k,
        snap.rot.y + THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.y) * k,
        snap.rot.z + THREE.MathUtils.degToRad(cfg.rotationOffsetDeg.z) * k
      );
      obj.scale.set(
        snap.scale.x * (1 + (cfg.scaleMultiplier.x - 1) * k),
        snap.scale.y * (1 + (cfg.scaleMultiplier.y - 1) * k),
        snap.scale.z * (1 + (cfg.scaleMultiplier.z - 1) * k)
      );

      if (cfg.toggleVisibility) {
        obj.visible = k < 0.85 ? snap.visible : false;
      }

      if (cfg.changeColor && snap.color) {
        const mesh = findPrimaryMesh(obj);
        const mat = mesh && !Array.isArray(mesh.material) ? (mesh.material as any) : null;
        if (mat?.color) {
          targetColorRef.current.set(cfg.targetColor || '#3b82f6');
          tmpColorRef.current.copy(snap.color).lerp(targetColorRef.current, k);
          mat.color.copy(tmpColorRef.current);
        }
      }
    });
  });

  return null;
};

/* ---------------- 5. 多关键帧时间轴运行时驱动器 ---------------- */
export const KeyframeRuntimeController: React.FC<{
  tracks: ObjectKeyframeTrack[];
  time: number;
  duration: number;
  playing: boolean;
  scene3DService?: Scene3DService;
  onTimeTick?: (nextTime: number) => void;
}> = ({ tracks, time, duration, playing, scene3DService, onTimeTick }) => {
  const timeRef = useRef(time);
  const lastUiSyncRef = useRef(0);

  useEffect(() => {
    timeRef.current = time;
    if (!playing && tracks.length > 0) {
      evaluateKeyframeTracksAtTime(tracks, time, scene3DService);
    }
  }, [time, playing, tracks, scene3DService]);

  useFrame((_, delta) => {
    if (!playing || tracks.length === 0 || !scene3DService) return;
    const safeDur = Math.max(0.5, duration);
    timeRef.current = (timeRef.current + delta) % safeDur;
    evaluateKeyframeTracksAtTime(tracks, timeRef.current, scene3DService);

    const now = performance.now();
    if (onTimeTick && now - lastUiSyncRef.current > 45) {
      lastUiSyncRef.current = now;
      onTimeTick(parseFloat(timeRef.current.toFixed(2)));
    }
  });

  return null;
};
