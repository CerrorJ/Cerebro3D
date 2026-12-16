/**
 * 3D 视口场景组件（Pro 完整版）
 * 新增：无损着色模式覆盖（PBR/素模/线框/法线）、3D热点标注与空间测距、
 * 透明底 PNG / 360° 视频录制桥接、视口 Shift+Click 多选
 */

import React, { Suspense, useRef, useEffect, useLayoutEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  OrbitControls,
  Grid,
  Stats,
  GizmoHelper,
  GizmoViewport,
  TransformControls,
} from '@react-three/drei';
import { MathUtils } from 'three';
import { useAppSelector, useAppDispatch } from '@/store';
import { setCameraPosition, setCameraTarget } from '@/store/slices/cameraSlice';
import { toggleNodeSelection } from '@/store/slices/sceneSlice';

import SceneSetup from './components/SceneSetup';
import SceneLighting from './components/SceneLighting';
import CameraManager from './components/CameraManager';
import ResizeHandler from './components/ResizeHandler';
import RendererSync from './components/RendererSync';
import GlobalIllumination from './components/GlobalIllumination';
import PostProcessingEffects from './PostProcessingEffects';
import { WeatherEffects } from './WeatherEffects';
import SceneObjects from './SceneObjects';
import AnimationUpdater from './components/AnimationUpdater';
import {
  ShadingModeController,
  StudioStageFloor,
  AnnotationsAndRuler3D,
  ViewportExportBridge,
  InteractivePreviewController,
  KeyframeRuntimeController,
  type ShadingMode,
  type MeasurePoint,
  type ViewportExportHandle,
} from './components/ViewportEnhancements';
import { useSceneSelection } from '@/hooks/three';
import type { ViewportSceneProps } from './types/viewportScene.types';
import type { HotspotAnnotation } from '@/services/proExporter';
import type { ObjectInteractionConfig } from '@/services/interactionEngine';
import type { ObjectKeyframeTrack } from '@/services/keyframeEngine';

export interface ProViewportSceneProps extends ViewportSceneProps {
  shadingMode?: ShadingMode;
  interactionMode?: 'normal' | 'measure' | 'annotate';
  hotspots?: HotspotAnnotation[];
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspot: HotspotAnnotation) => void;
  onSurfacePick?: (point: { x: number; y: number; z: number }) => void;
  measurePoints?: MeasurePoint[];
  exportRef?: React.MutableRefObject<ViewportExportHandle | null>;
  previewMode?: boolean;
  interactions?: Record<string, ObjectInteractionConfig>;
  activeInteractionIds?: Record<string, boolean>;
  onPreviewClick?: (objectId: string) => void;
  onPreviewHover?: (objectId: string, hovered: boolean) => void;
  keyframeTracks?: ObjectKeyframeTrack[];
  keyframeTime?: number;
  keyframeDuration?: number;
  keyframePlaying?: boolean;
  onKeyframeTimeTick?: (nextTime: number) => void;
  gizmoRightMargin?: number;
  gizmoTopMargin?: number;
}

const ViewportScene: React.FC<ProViewportSceneProps> = ({
  backgroundColor = '#16181d',
  enableGrid = true,
  enableStats = false,
  fogNear = 10,
  fogFar = 100,
  scene3DService,
  cameraControlRef,
  onViewChange,
  onObjectPicked,
  onEmptySpacePicked,
  selectionState = 'all',
  transformMode = 'translate',
  transformSpace = 'world',
  snapEnabled = false,
  snapTranslateStep = 0.5,
  snapRotateDegrees = 15,
  onTransformChange,
  onTransformCommit,
  shadingMode = 'pbr',
  interactionMode = 'normal',
  hotspots = [],
  activeHotspotId = null,
  onSelectHotspot,
  onSurfacePick,
  measurePoints = [],
  exportRef,
  previewMode = false,
  interactions = {},
  activeInteractionIds = {},
  onPreviewClick,
  onPreviewHover,
  keyframeTracks = [],
  keyframeTime = 0,
  keyframeDuration = 6,
  keyframePlaying = false,
  onKeyframeTimeTick,
  gizmoRightMargin = 56,
  gizmoTopMargin = 56,
}) => {
  const { nodes: sceneNodes, selectedNodeId, sceneConfig } = useAppSelector((state) => state.scene);
  const cameraConfig = useAppSelector((state) => state.camera.config);
  const postProcessingConfigFromRedux = useAppSelector((state) => state.postProcessing.config);
  const dispatch = useAppDispatch();

  const orbitControlsRef = useRef<any>(null);
  const transformControlsRef = useRef<any>(null);
  const dragStartSnapshotRef = useRef<{
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    scale: { x: number; y: number; z: number };
  } | null>(null);

  const sceneSelection = useSceneSelection({
    sceneNodes,
    scene3DService,
    selectionState,
  });

  const activeObject = selectedNodeId ? sceneSelection.selectedObjects[0] || null : null;
  const gizmoMode: 'translate' | 'rotate' | 'scale' | null =
    transformMode === 'select' || interactionMode !== 'normal' ? null : transformMode;
  const isAttachedInScene = Boolean(activeObject && activeObject.parent);
  const showTransformGizmo =
    !previewMode && sceneConfig.helpers.enabled && isAttachedInScene && gizmoMode !== null;

  // 同步清理 TransformControls 绑定，确保在 <primitive> 从场景图卸载前先 detach
  useLayoutEffect(() => {
    const controls = transformControlsRef.current;
    return () => {
      if (controls && typeof controls.detach === 'function') {
        controls.detach();
      }
    };
  }, [activeObject, showTransformGizmo]);

  useEffect(() => {
    const controls = transformControlsRef.current;
    if (!controls) return;

    const handleDraggingChanged = (event: { value: boolean }) => {
      if (orbitControlsRef.current) {
        orbitControlsRef.current.enabled = !event.value;
      }
      if (event.value && activeObject) {
        dragStartSnapshotRef.current = {
          position: {
            x: activeObject.position.x,
            y: activeObject.position.y,
            z: activeObject.position.z,
          },
          rotation: {
            x: activeObject.rotation.x,
            y: activeObject.rotation.y,
            z: activeObject.rotation.z,
          },
          scale: {
            x: activeObject.scale.x,
            y: activeObject.scale.y,
            z: activeObject.scale.z,
          },
        };
      } else if (!event.value && activeObject && dragStartSnapshotRef.current) {
        const before = dragStartSnapshotRef.current;
        const after = {
          position: {
            x: activeObject.position.x,
            y: activeObject.position.y,
            z: activeObject.position.z,
          },
          rotation: {
            x: activeObject.rotation.x,
            y: activeObject.rotation.y,
            z: activeObject.rotation.z,
          },
          scale: {
            x: activeObject.scale.x,
            y: activeObject.scale.y,
            z: activeObject.scale.z,
          },
        };
        dragStartSnapshotRef.current = null;
        onTransformCommit?.({ object: activeObject, before, after });
      }
    };

    controls.addEventListener('dragging-changed', handleDraggingChanged);
    return () => {
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
      if (typeof controls.detach === 'function') {
        controls.detach();
      }
    };
  }, [activeObject, showTransformGizmo, onTransformCommit]);

  const handleObjectPicked = (pickedObject: any) => {
    // 测距或热点标注模式下，捕获精确 3D 表面交点，不切换选中状态
    if (interactionMode !== 'normal') {
      const pt = pickedObject?.intersection?.point;
      if (pt) {
        onSurfacePick?.({ x: pt.x, y: pt.y, z: pt.z });
      }
      return;
    }

    // 锁定对象在常规选择模式下不响应点击拾取（测距/标注模式允许拾取表面）
    if (pickedObject?.node?.locked) {
      return;
    }

    // Shift+点击 支持视口内多选
    const nativeEv = pickedObject?.intersection?.nativeEvent || pickedObject?.intersection;
    if ((pickedObject?.intersection?.shiftKey || nativeEv?.shiftKey) && pickedObject?.id) {
      dispatch(toggleNodeSelection(pickedObject.id));
      onObjectPicked?.(pickedObject);
      return;
    }

    sceneSelection.handleObjectPicked(pickedObject);
    onObjectPicked?.(pickedObject);
  };

  const handleEmptySpacePicked = () => {
    if (interactionMode !== 'normal') return;
    sceneSelection.handleEmptySpacePicked();
    onEmptySpacePicked?.();
  };

  const handleCameraChange = () => {
    if (orbitControlsRef.current) {
      const controls = orbitControlsRef.current;
      const camera = controls.object;
      const target = controls.target;

      dispatch(
        setCameraPosition({
          x: parseFloat(camera.position.x.toFixed(3)),
          y: parseFloat(camera.position.y.toFixed(3)),
          z: parseFloat(camera.position.z.toFixed(3)),
        })
      );

      dispatch(
        setCameraTarget({
          x: parseFloat(target.x.toFixed(3)),
          y: parseFloat(target.y.toFixed(3)),
          z: parseFloat(target.z.toFixed(3)),
        })
      );
    }
  };

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{
          position: [
            cameraConfig.transform.position.x,
            cameraConfig.transform.position.y,
            cameraConfig.transform.position.z,
          ],
          fov: cameraConfig.type === 'perspective' ? cameraConfig.perspective.fov : 50,
          near:
            cameraConfig.type === 'perspective'
              ? cameraConfig.perspective.near
              : cameraConfig.orthographic.near,
          far:
            cameraConfig.type === 'perspective'
              ? cameraConfig.perspective.far
              : cameraConfig.orthographic.far,
        }}
        shadows
        style={{ background: backgroundColor }}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 50 } }}
        dpr={[1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onPointerMissed={(e) => {
          if (e.type === 'click') {
            handleEmptySpacePicked();
          }
        }}
      >
        <Suspense fallback={null}>
          <AnimationUpdater />
          <ShadingModeController
            mode={shadingMode}
            scene3DService={scene3DService}
            sceneVersion={sceneNodes.length}
          />
          <StudioStageFloor
            contactShadows={sceneConfig.studioStage?.contactShadows ?? true}
            shadowOpacity={sceneConfig.studioStage?.shadowOpacity ?? 0.52}
            shadowBlur={sceneConfig.studioStage?.shadowBlur ?? 2.2}
            reflectiveFloor={sceneConfig.studioStage?.reflectiveFloor ?? false}
            reflectorMirror={sceneConfig.studioStage?.reflectorMirror ?? 0.48}
            reflectorRoughness={sceneConfig.studioStage?.reflectorRoughness ?? 0.35}
            reflectorColor={sceneConfig.studioStage?.reflectorColor || '#171a21'}
          />
          <InteractivePreviewController
            previewMode={previewMode}
            scene3DService={scene3DService}
            interactions={interactions}
            activeInteractionIds={activeInteractionIds}
          />
          <KeyframeRuntimeController
            tracks={keyframeTracks}
            time={keyframeTime}
            duration={keyframeDuration}
            playing={keyframePlaying}
            scene3DService={scene3DService}
            onTimeTick={onKeyframeTimeTick}
          />
          <ViewportExportBridge exportRef={exportRef} orbitControlsRef={orbitControlsRef} />

          <SceneSetup
            backgroundColor={backgroundColor}
            enableFog={false}
            fogNear={fogNear}
            fogFar={fogFar}
            backgroundConfig={sceneConfig.background}
            environmentConfig={sceneConfig.environment}
          />

          <SceneLighting />
          <RendererSync />
          <GlobalIllumination />

          <CameraManager
            cameraControlRef={cameraControlRef}
            onViewChange={onViewChange}
            cameraConfig={cameraConfig}
            orbitControlsRef={orbitControlsRef}
          />

          <ResizeHandler />

          {showTransformGizmo && activeObject && gizmoMode && (
            <TransformControls
              ref={transformControlsRef}
              object={activeObject}
              mode={gizmoMode}
              space={transformSpace}
              size={0.85}
              showX={true}
              showY={true}
              showZ={true}
              translationSnap={snapEnabled ? snapTranslateStep : null}
              rotationSnap={snapEnabled ? MathUtils.degToRad(snapRotateDegrees) : null}
              scaleSnap={snapEnabled ? 0.1 : null}
              onObjectChange={() => {
                onTransformChange?.();
              }}
            />
          )}

          <SceneObjects
            nodes={sceneNodes}
            scene3DService={scene3DService}
            onObjectPicked={handleObjectPicked}
            onEmptySpacePicked={handleEmptySpacePicked}
            selectionState={selectionState}
            previewMode={previewMode}
            onPreviewClick={onPreviewClick}
            onPreviewHover={onPreviewHover}
          />

          <AnnotationsAndRuler3D
            hotspots={hotspots}
            activeHotspotId={activeHotspotId}
            onSelectHotspot={(hs) => onSelectHotspot?.(hs)}
            measurePoints={measurePoints}
          />

          {enableGrid && (
            <Grid
              name="__studio_grid"
              args={[60, 60]}
              cellSize={1}
              cellThickness={0.5}
              cellColor="#2a2e38"
              sectionSize={5}
              sectionThickness={1}
              sectionColor="#3f4654"
              fadeDistance={42}
              fadeStrength={1.2}
              position={[0, -0.005, 0]}
            />
          )}

          <OrbitControls
            ref={orbitControlsRef}
            makeDefault
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={0.5}
            maxDistance={150}
            maxPolarAngle={Math.PI}
            enableDamping={true}
            dampingFactor={0.08}
            onEnd={handleCameraChange}
          />

          <GizmoHelper
            alignment="top-right"
            margin={[gizmoRightMargin, gizmoTopMargin]}
            renderPriority={1}
          >
            <GizmoViewport
              axisColors={['#ef4444', '#22c55e', '#3b82f6']}
              labelColor="#e8eaef"
              hideNegativeAxes={true}
            />
          </GizmoHelper>

          {enableStats && <Stats />}
          <WeatherEffects />

          <PostProcessingEffects
            selectedObjects={previewMode ? [] : sceneSelection.selectedObjects}
            config={postProcessingConfigFromRedux}
          />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default ViewportScene;
