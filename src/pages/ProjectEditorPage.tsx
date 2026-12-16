/**
 * Cerebro3D Studio 主编辑器页面（Pro 完整版）
 * 集成全部基础基本功与专业亮点：
 * - 对象锁定 / 孤立查看(/) / 参数化几何重建 / 大纲光源真联动与 3D 灯光辅助器
 * - 视口直接拖放导入模型 / 3D 视口右键菜单 / Shift+点击多选 / 着色模式(PBR/素模/线框/法线)
 * - 相机机位书签与巡游 / 3D 热点标注 / 空间两点测距标尺
 * - 透明底高清 PNG / 360° 展示视频 WebM / 独立可分享 HTML 网页导出 / IndexedDB 二进制持久化
 * - 全局 Ctrl+K 命令面板 / 定时自动保存与离开防丢失提醒
 */

import React, { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  App,
  Modal,
  Input,
  InputNumber,
  Slider,
  Switch,
  ColorPicker,
  Button,
  Segmented,
  Upload,
  Select,
  Tag,
  Checkbox,
  Tooltip,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  AimOutlined,
  CopyOutlined,
  DeleteOutlined,
  LockOutlined,
  UnlockOutlined,
  BorderOuterOutlined,
  VerticalAlignBottomOutlined,
  EyeInvisibleOutlined,
  SearchOutlined,
  HomeOutlined,
  PlusOutlined,
  UploadOutlined,
  DownloadOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import * as THREE from 'three';
import {
  Toolbar,
  SceneTree,
  Canvas3D,
  ResizablePanel,
  RightSidebar,
  BottomPanel,
} from '@/components/ProjectEditor';
import ImportPanel from '@/components/ProjectEditor/topToolbar/ImportPanel';
import { CommandPalette, type CommandPaletteItem } from '@/components/ProjectEditor/CommandPalette';
import { AiCopilotModal } from '@/components/ProjectEditor/AiCopilotModal';
import type {
  RightSidebarTabType,
  BottomPanelType,
} from '@/components/ProjectEditor/types';
import type { CameraControlRef } from '@/components/ProjectEditor/viewport/types/viewportScene.types';
import type {
  ShadingMode,
  MeasurePoint,
  ViewportExportHandle,
} from '@/components/ProjectEditor/viewport/components/ViewportEnhancements';
import type {
  SceneNode,
  NodeDropPayload,
  AlignMode,
} from '@/components/ProjectEditor/sceneTree/types';
import type { ProjectEditorPageProps } from './types';
import { extractModelStructure } from '@/hooks/three/utils/threeUtils';
import { Scene3DService, FileImportService } from '@/hooks/three/services';
import { useHistoryRecorder } from '@/hooks/business/useHistoryRecorder';
import { useEditorCommands } from '@/hooks/business/useEditorCommands';
import { useRightSidebarPanelsState } from '@/hooks/business/useRightSidebarPanelsState';
import { useAnimationControl } from '@/hooks/three/useAnimationControl';
import { useAppSelector, useAppDispatch } from '@/store';
import {
  addSceneNode,
  removeSceneNode,
  updateSceneNode,
  selectNode,
  toggleNodeSelection,
  reparentSceneNode,
  toggleNodeVisibility,
  toggleNodeLock,
  setIsolatedNode,
  clearSceneObjectsOnly,
  updateSceneConfig,
  updateWeatherConfig,
} from '@/store/slices/sceneSlice';
import {
  updateLightingConfig,
  setAmbientLight,
  setDirectionalLight,
  resetToDefaults as resetLightingDefaults,
} from '@/store/slices/lightingSlice';
import { updatePostProcessingConfig } from '@/store/slices/postProcessingSlice';
import { updateCameraConfig } from '@/store/slices/cameraSlice';
import { updateRendererConfig } from '@/store/slices/rendererSlice';
import { DEFAULT_POST_PROCESSING_CONFIG } from '@/components/ProjectEditor/rightPanels/constants/PostProcessing.constants';
import { DEFAULT_WEATHER_CONFIG } from '@/components/ProjectEditor/rightPanels/constants/WeatherConfig.constants';
import { clearHistory, clearLogs } from '@/store/slices/historySlice';
import { fixModelMaterials } from '@/hooks/three/utils/threeUtils';
import type { FileImportResult } from '@/hooks/three/types';
import type {
  AnimationItem,
  AnimationStatus,
} from '@/components/ProjectEditor/rightPanels/types/AnimationPanel.types';
import {
  PRIMITIVE_ASSETS,
  ASSEMBLY_ASSETS,
  MATERIAL_PRESETS,
  createBuiltinObject,
  deepCloneObject3D,
  findPrimaryMesh,
  type BuiltinAssetKind,
} from '@/services/primitiveFactory';
import { HDRI_PRESETS, type HdriPresetId } from '@/services/hdriPresets';
import { getTemplateById, type TemplateId } from '@/services/sceneTemplates';
import { loadTemplateGlbModel, wrapAndNormalizeGlbObject } from '@/services/glbShowcaseLoader';
import {
  createPresetAnimationClip,
  type AnimationPresetKind,
} from '@/services/animationPresets';
import {
  getProjectById,
  upsertProjectSafe,
  loadPreferences,
  type StudioProject,
  type SerializedObject,
} from '@/services/projectStorage';
import {
  serializeSceneSnapshotAsync,
  serializePortableSnapshotAsync,
  applySerializedMaterialOverrides,
  exportSceneToGLTF,
  exportSceneToJSON,
  captureViewportDataURL,
  downloadViewportScreenshot,
} from '@/services/sceneExporter';
import {
  exportStandaloneHTMLViewer,
  exportSceneToUSDZ,
  generateR3FCodeSnippet,
  downloadR3FCodeFile,
  type HotspotAnnotation,
  type CameraBookmark,
} from '@/services/proExporter';
import {
  BUILTIN_SVG_PRESETS,
  createExtrudedTextObject,
  createExtrudedSVGObject,
} from '@/services/textSvgExtruder';
import {
  SCENE_LIGHT_ASSETS,
  INTERACTION_PRESETS,
  createSceneLightObject,
  updateSceneLightParams,
  type ObjectInteractionConfig,
  type SceneLightKind,
  type SceneLightParams,
} from '@/services/interactionEngine';
import {
  PROCEDURAL_TEXTURE_PRESETS,
  applyProceduralTextureToObject,
  type ProceduralTextureId,
} from '@/services/proceduralTextures';
import {
  generateArrayOrScatterClones,
  performCSGBoolean,
  type CSGOperation,
} from '@/services/modelingTools';
import {
  diagnoseSceneAssets,
  optimizeSceneAssets,
  type SceneDiagnosticsReport,
} from '@/services/assetOptimizer';
import {
  captureObjectKeyframe,
  type KeyframeEasing,
  type ObjectKeyframeTrack,
} from '@/services/keyframeEngine';
import {
  captureCurrentSceneAsVariant,
  applyVariantToScene,
  type SceneVariant,
} from '@/services/variantManager';
import type { AiSceneAction } from '@/services/aiSceneCopilot';
import { loadBinaryAsset, parseGLBBufferToObject3D } from '@/services/assetBinaryStore';
import './styles/ProjectEditorPage.scss';

const DEFAULT_BOTTOM_HEIGHT = 188;
const COLLAPSED_BOTTOM_HEIGHT = 32;

const ProjectEditorPage: React.FC<ProjectEditorPageProps> = ({
  projectTitle: initialTitle,
}) => {
  const { projectId: routeProjectId } = useParams<{ projectId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { message, modal } = App.useApp();

  const {
    nodes: sceneNodes,
    selectedNodeId,
    selectedNodeIds,
    isolatedNodeId,
    sceneConfig,
    weatherConfig,
  } = useAppSelector((state) => state.scene);
  const lightingConfig = useAppSelector((state) => state.lighting.config);
  const cameraConfig = useAppSelector((state) => state.camera.config);
  const postProcessingConfig = useAppSelector((state) => state.postProcessing.config);
  const rendererConfig = useAppSelector((state) => state.renderer.config);

  const routeState =
    (location.state as {
      projectId?: string;
      projectTitle?: string;
      templateId?: TemplateId;
      initialAsset?: BuiltinAssetKind;
    } | null) || null;

  const activeProjectId = routeProjectId || routeState?.projectId || 'proj_session';
  const storedProjectRef = useRef<StudioProject | undefined>(getProjectById(activeProjectId));

  const [projectTitle, setProjectTitle] = useState<string>(
    storedProjectRef.current?.title || routeState?.projectTitle || initialTitle || '未命名场景'
  );
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedText, setLastSavedText] = useState('已就绪');
  const [cleanMode, setCleanMode] = useState(false);
  const [isNarrowViewport, setIsNarrowViewport] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [showOnboardingGuide, setShowOnboardingGuide] = useState(false);
  const [bottomPanelHeight, setBottomPanelHeight] = useState<number>(DEFAULT_BOTTOM_HEIGHT);
  const [bottomPanelCollapsed, setBottomPanelCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [leftSidebarCollapsed, setLeftSidebarCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [rightSidebarCollapsed, setRightSidebarCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const bootstrapDoneRef = useRef(false);
  const lastConfigSigRef = useRef<string | null>(null);
  const [rightSidebarTab, setRightSidebarTab] = useState<RightSidebarTabType>('scene');
  const [bottomPanelType, setBottomPanelType] = useState<BottomPanelType>('assets');
  const [importPanelVisible, setImportPanelVisible] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // 视口着色、测距、3D热点标注、相机机位书签、录制状态
  const [shadingMode, setShadingMode] = useState<ShadingMode>('pbr');
  const [interactionMode, setInteractionMode] = useState<'normal' | 'measure' | 'annotate'>('normal');
  const [measurePoints, setMeasurePoints] = useState<MeasurePoint[]>([]);
  const [hotspots, setHotspots] = useState<HotspotAnnotation[]>([]);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [pendingHotspotPoint, setPendingHotspotPoint] = useState<{ x: number; y: number; z: number } | null>(null);
  const [hotspotTitleInput, setHotspotTitleInput] = useState('');
  const [hotspotDescInput, setHotspotDescInput] = useState('');
  const [bookmarks, setBookmarks] = useState<CameraBookmark[]>([]);
  const [recordingProgress, setRecordingProgress] = useState<number | null>(null);

  // 无代码交互状态、交互预览模式、3D文字/SVG挤出弹窗、R3F代码导出弹窗
  const [previewMode, setPreviewMode] = useState(false);
  const [interactions, setInteractions] = useState<Record<string, ObjectInteractionConfig>>({});
  const [activeInteractionIds, setActiveInteractionIds] = useState<Record<string, boolean>>({});
  const [, setLightParamsRevision] = useState(0);

  const [textModalOpen, setTextModalOpen] = useState(false);
  const [textInput, setTextInput] = useState('Cerebro 3D');
  const [textDepth, setTextDepth] = useState(0.32);
  const [textBevel, setTextBevel] = useState(true);
  const [textColor, setTextColor] = useState('#e2e8f0');
  const [textWeight, setTextWeight] = useState<'bold' | 'normal'>('bold');

  const [svgModalOpen, setSvgModalOpen] = useState(false);
  const [svgMarkupInput, setSvgMarkupInput] = useState(BUILTIN_SVG_PRESETS[0].svg);
  const [svgNameInput, setSvgNameInput] = useState('SVG 立体徽标');
  const [svgDepth, setSvgDepth] = useState(0.28);
  const [svgBevel, setSvgBevel] = useState(true);
  const [svgUseOverrideColor, setSvgUseOverrideColor] = useState(false);
  const [svgOverrideColor, setSvgOverrideColor] = useState('#3b82f6');

  const [r3fModalOpen, setR3fModalOpen] = useState(false);
  const [r3fCodeText, setR3fCodeText] = useState('');

  // 多关键帧时间轴、产品 SKU 变体、AI 场景助手、高级建模（阵列/布尔）、资产性能体检
  const [keyframeTracks, setKeyframeTracks] = useState<ObjectKeyframeTrack[]>([]);
  const [keyframeTime, setKeyframeTime] = useState(0);
  const [keyframeDuration, setKeyframeDuration] = useState(6);
  const [keyframePlaying, setKeyframePlaying] = useState(false);

  const [variants, setVariants] = useState<SceneVariant[]>([]);
  const [activeVariantId, setActiveVariantId] = useState<string | null>(null);

  const [aiCopilotOpen, setAiCopilotOpen] = useState(false);

  const [modelingModalOpen, setModelingModalOpen] = useState(false);
  const [modelingTab, setModelingTab] = useState<'array' | 'csg'>('array');
  const [arrayMode, setArrayMode] = useState<'linear' | 'radial' | 'scatter'>('linear');
  const [arrayCount, setArrayCount] = useState(5);
  const [arraySpacingX, setArraySpacingX] = useState(1.8);
  const [arraySpacingZ, setArraySpacingZ] = useState(0);
  const [arrayRadius, setArrayRadius] = useState(3.2);
  const [csgOp, setCsgOp] = useState<CSGOperation>('subtract');
  const [csgTargetA, setCsgTargetA] = useState<string>('');
  const [csgTargetB, setCsgTargetB] = useState<string>('');
  const [csgHideSources, setCsgHideSources] = useState(true);

  const [diagnosticsModalOpen, setDiagnosticsModalOpen] = useState(false);
  const [diagnosticsReport, setDiagnosticsReport] = useState<SceneDiagnosticsReport | null>(null);
  const [optNormals, setOptNormals] = useState(true);
  const [optMergeMats, setOptMergeMats] = useState(true);
  const [optGround, setOptGround] = useState(false);

  const cameraControlRef = useRef<CameraControlRef | null>(null);
  const viewportExportRef = useRef<ViewportExportHandle | null>(null);
  const initializedProjectRef = useRef<string | null>(null);
  const spawnOffsetRef = useRef(0);
  const tourTimerRef = useRef<number | null>(null);

  const { addHistory, logs } = useHistoryRecorder();
  const { canUndo, canRedo, pushCommand, performUndo, performRedo, jumpToCommand, clearCommands } =
    useEditorCommands();

  const [scene3DService] = useState(
    () =>
      new Scene3DService({
        container: null,
        onError: (error: Error) => {
          addHistory({
            actionType: 'scene',
            targetType: 'scene',
            targetName: '3D 引擎',
            description: `3D 场景错误: ${error.message}`,
            logLevel: 'error',
          });
        },
      })
  );

  const markDirty = useCallback(() => setIsDirty(true), []);

  const handleJumpToHistoryRecord = useCallback(
    (recordId: string) => {
      const res = jumpToCommand(recordId);
      if (res.jumped) {
        message.info(`已跳转至历史状态：${res.description}`);
      } else {
        message.info('该条日志为非撤销节点或已是当前状态');
      }
    },
    [jumpToCommand, message]
  );

  const {
    panelsProps,
    hasSelectedObject,
    selectedObject3D,
    refreshSelectedObjectState,
    applyMaterialPreset,
  } = useRightSidebarPanelsState({
    scene3DService,
    sceneNodes,
    onSceneMutated: markDirty,
    onJumpToRecord: handleJumpToHistoryRecord,
    onPushCommand: pushCommand,
  });

  const animationControl = useAnimationControl({
    onAnimationUpdate: (animationId: string, status: AnimationStatus, progress: number) => {
      panelsProps.onUpdateAnimationItem?.(animationId, { status, progress });
    },
  });

  useEffect(() => {
    panelsProps.onProjectInfoChange?.({ sceneName: projectTitle });
  }, [projectTitle]);

  const findNodeById = useCallback((nodes: SceneNode[], id: string): SceneNode | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const found = findNodeById(n.children, id);
        if (found) return found;
      }
    }
    return null;
  }, []);

  const findTopObjectNodeId = useCallback(
    (nodeId: string): string | null => {
      const search = (nodes: SceneNode[], ancestorObjId?: string): string | null => {
        for (const n of nodes) {
          const currentRoot = n.objectId ? n.id : ancestorObjId;
          if (n.id === nodeId) return currentRoot || null;
          if (n.children) {
            const found = search(n.children, currentRoot);
            if (found) return found;
          }
        }
        return null;
      };
      return search(sceneNodes);
    },
    [sceneNodes]
  );

  const buildNodeForObject = useCallback(
    (objectId: string, obj: THREE.Object3D, displayName: string): SceneNode => {
      const isSceneLight = Boolean(obj.userData?.isSceneLight);
      const isGroup =
        !isSceneLight &&
        (Boolean(obj.userData?.isUserGroup) ||
          (obj.type === 'Group' && obj.children.length > 0 && !obj.userData?.isAssembly));
      const children =
        !isSceneLight && obj.children && obj.children.length > 0
          ? extractModelStructure(obj, displayName)
          : undefined;

      return {
        id: objectId,
        name: displayName,
        type: isSceneLight ? 'light' : isGroup ? 'folder' : 'mesh',
        visible: obj.visible,
        locked: obj.userData?.builtinKind === 'plane', // 地面平面默认防误点锁定（可随时解锁）
        expanded: true,
        objectId,
        position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
        rotation: { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z },
        scale: { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z },
        children,
      };
    },
    []
  );

  const insertObjectIntoScene = useCallback(
    (
      objectId: string,
      obj: THREE.Object3D,
      displayName: string,
      options: { recordUndo?: boolean; autoSelect?: boolean; lockedOverride?: boolean } = {}
    ) => {
      const { recordUndo = true, autoSelect = true, lockedOverride } = options;

      const addResult = scene3DService.addObject(objectId, obj);
      if (!addResult.success) return null;

      const node = buildNodeForObject(objectId, obj, displayName);
      if (typeof lockedOverride === 'boolean') {
        node.locked = lockedOverride;
      }

      dispatch(addSceneNode({ parentId: 'scene', node }));
      if (autoSelect) {
        dispatch(selectNode(objectId));
      }

      if (recordUndo) {
        pushCommand({
          description: `添加对象：${displayName}`,
          actionType: 'create',
          targetType: 'object',
          targetName: displayName,
          undo: () => {
            dispatch(selectNode(null));
            dispatch(removeSceneNode(objectId));
            scene3DService.removeObject(objectId);
          },
          redo: () => {
            scene3DService.addObject(objectId, obj);
            dispatch(addSceneNode({ parentId: 'scene', node }));
            dispatch(selectNode(objectId));
          },
        });
        markDirty();
      }

      return node;
    },
    [scene3DService, buildNodeForObject, dispatch, pushCommand, markDirty]
  );

  const handleAddBuiltinObject = useCallback(
    (kind: BuiltinAssetKind) => {
      const step = spawnOffsetRef.current;
      spawnOffsetRef.current = (step + 1) % 6;
      const offsetX = step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * 1.1;

      const obj = createBuiltinObject(kind);
      if (kind !== 'plane') {
        obj.position.x += offsetX;
      }
      const objectId = `obj_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      insertObjectIntoScene(objectId, obj, obj.name, { recordUndo: true, autoSelect: true });
      message.success(`已添加「${obj.name}」`);
    },
    [insertObjectIntoScene, message]
  );

  /* ---------------- 项目启动引导 ---------------- */
  useEffect(() => {
    if (initializedProjectRef.current === activeProjectId) return;
    initializedProjectRef.current = activeProjectId;

    const bootstrap = async () => {
      await scene3DService.initialize();
      scene3DService.clearSceneObjectsOnly();
      dispatch(clearSceneObjectsOnly());
      dispatch(clearHistory());
      clearCommands();

      const stored = getProjectById(activeProjectId);
      storedProjectRef.current = stored;

      if (stored?.title) {
        setProjectTitle(stored.title);
      }

      bootstrapDoneRef.current = false;
      lastConfigSigRef.current = null;

      if (stored?.snapshot && Array.isArray(stored.snapshot.objects)) {
        const snap = stored.snapshot;
        if (snap.sceneConfig) dispatch(updateSceneConfig(snap.sceneConfig));
        if (snap.lightingConfig) dispatch(updateLightingConfig(snap.lightingConfig));
        if (snap.cameraConfig) dispatch(updateCameraConfig(snap.cameraConfig));
        if (snap.rendererConfig) dispatch(updateRendererConfig(snap.rendererConfig));
        if (snap.weatherConfig) dispatch(updateWeatherConfig(snap.weatherConfig));
        if (snap.postProcessingConfig) {
          dispatch(updatePostProcessingConfig(snap.postProcessingConfig));
        }
        setHotspots(snap.hotspots || []);
        setBookmarks(snap.bookmarks || []);
        setInteractions(snap.interactions || {});
        setKeyframeTracks((snap.keyframes as ObjectKeyframeTrack[]) || []);
        setVariants((snap.variants as SceneVariant[]) || []);

        if (snap.cameraConfig?.transform?.position && snap.cameraConfig?.transform?.target) {
          const camPos = snap.cameraConfig.transform.position;
          const camTgt = snap.cameraConfig.transform.target;
          setTimeout(() => {
            cameraControlRef.current?.setCameraPose(camPos, camTgt);
          }, 140);
        }

        let restoredCount = 0;
        const failedExternalModels: string[] = [];

        for (const item of snap.objects as SerializedObject[]) {
          let obj: THREE.Object3D | null = null;
          let restoredClips: THREE.AnimationClip[] = [];

          if (item.userData?.isSceneLight && item.userData?.lightKind) {
            obj = createSceneLightObject(
              item.userData.lightKind as SceneLightKind,
              item.userData.lightParams as Partial<SceneLightParams>,
              item.name
            );
            obj.position.set(item.position.x, item.position.y, item.position.z);
            obj.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
            obj.scale.set(item.scale.x, item.scale.y, item.scale.z);
          }

          if (!obj && item.binaryAssetKey) {
            const buffer = await loadBinaryAsset(item.binaryAssetKey);
            if (buffer) {
              try {
                const parsed = await parseGLBBufferToObject3D(buffer);
                restoredClips = parsed.animations || [];
                const targetSize = item.userData?.externalModelTargetSize;
                if (typeof targetSize === 'number' && targetSize > 0) {
                  obj = wrapAndNormalizeGlbObject(parsed.object, item.name, targetSize, {
                    ...item.userData,
                    __originalGlbBuffer: parsed.object.userData?.__originalGlbBuffer,
                    __animationClips: restoredClips,
                  });
                } else {
                  fixModelMaterials(parsed.object);
                  obj = parsed.object;
                  obj.name = item.name;
                  obj.userData = {
                    ...obj.userData,
                    ...item.userData,
                    isExternalModel: !item.isGroup,
                    isUserGroup: Boolean(item.isGroup),
                    __originalGlbBuffer: parsed.object.userData?.__originalGlbBuffer,
                    __animationClips: restoredClips,
                  };
                }
                obj.position.set(item.position.x, item.position.y, item.position.z);
                obj.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
                obj.scale.set(item.scale.x, item.scale.y, item.scale.z);
              } catch (err) {
                console.error(`从 IndexedDB 恢复模型 ${item.name} 失败:`, err);
              }
            }
          }

          if (!obj && item.userData?.externalModelUrl) {
            try {
              const loaded = await loadTemplateGlbModel({
                id: item.id,
                name: item.name,
                url: item.userData.externalModelUrl,
                targetSize: item.userData.externalModelTargetSize || 5,
                position: item.position,
                rotation: item.rotation,
              });
              obj = loaded.object;
              restoredClips = loaded.animations || [];
              obj.scale.set(item.scale.x, item.scale.y, item.scale.z);
            } catch (err) {
              console.error(`重新加载内置大模型 ${item.name} 失败:`, err);
            }
          }

          // P0 防静默损坏：外部模型/自定义编组恢复失败时绝不静默替换成默认立方体
          const isExternalOrCustom =
            !item.builtinKind &&
            (Boolean(item.binaryAssetKey) ||
              Boolean(item.userData?.isExternalModel) ||
              Boolean(item.userData?.isUserGroup));

          if (!obj && isExternalOrCustom) {
            failedExternalModels.push(item.name || item.id);
            continue;
          }

          if (!obj) {
            const kind = item.builtinKind || 'box';
            obj = createBuiltinObject(kind, {
              name: item.name,
              position: item.position,
              rotation: item.rotation,
              scale: item.scale,
              geometryParams: item.userData?.geometryParams,
            });
            if (item.material && !obj.userData?.isAssembly) {
              const mesh = findPrimaryMesh(obj);
              if (mesh) {
                const m = item.material;
                const usesPhysical =
                  m.type === 'MeshPhysicalMaterial' ||
                  (m.clearcoat ?? 0) > 0 ||
                  (m.transmission ?? 0) > 0 ||
                  (m.sheen ?? 0) > 0;
                mesh.material = usesPhysical
                  ? new THREE.MeshPhysicalMaterial({
                      color: new THREE.Color(m.color),
                      metalness: m.metalness,
                      roughness: m.roughness,
                      opacity: m.opacity,
                      transparent: m.transparent,
                      wireframe: m.wireframe,
                      emissive: new THREE.Color(m.emissive || '#000000'),
                      emissiveIntensity: m.emissiveIntensity ?? 1,
                      side: m.side as THREE.Side,
                      clearcoat: m.clearcoat ?? 0,
                      clearcoatRoughness: m.clearcoatRoughness ?? 0.1,
                      transmission: m.transmission ?? 0,
                      ior: m.ior ?? 1.5,
                      thickness: m.thickness ?? 0.5,
                      sheen: m.sheen ?? 0,
                      sheenRoughness: m.sheenRoughness ?? 0.5,
                      sheenColor: new THREE.Color(m.sheenColor || '#ffffff'),
                    })
                  : new THREE.MeshStandardMaterial({
                      color: new THREE.Color(m.color),
                      metalness: m.metalness,
                      roughness: m.roughness,
                      opacity: m.opacity,
                      transparent: m.transparent,
                      wireframe: m.wireframe,
                      emissive: new THREE.Color(m.emissive || '#000000'),
                      emissiveIntensity: m.emissiveIntensity ?? 1,
                      side: m.side as THREE.Side,
                    });
              }
            }
          }

          if (item.materialOverrides && item.materialOverrides.length > 0) {
            applySerializedMaterialOverrides(obj, item.materialOverrides);
          }

          obj.visible = item.visible;
          obj.renderOrder = item.renderOrder || 0;
          if (!isExternalOrCustom) {
            obj.traverse((child) => {
              child.castShadow = item.castShadow;
              child.receiveShadow = item.receiveShadow;
            });
          }

          insertObjectIntoScene(item.id, obj, item.name, {
            recordUndo: false,
            autoSelect: false,
            lockedOverride: item.locked,
          });

          // 完整恢复模型携带的全部骨骼/位移动画剪辑到时间轴
          if (restoredClips.length > 0) {
            const now = new Date();
            const animItems: AnimationItem[] = restoredClips.map((clip, idx) => ({
              id: `${item.id}_clip_${idx}`,
              name: clip.name || `动画剪辑 ${idx + 1}`,
              type: 'custom',
              targetId: item.id,
              targetName: item.name,
              status: 'stopped',
              duration: Math.max(100, Math.round(clip.duration * 1000)),
              progress: 0,
              easing: 'linear',
              loop: true,
              delay: 0,
              enabled: true,
              createdAt: now,
              updatedAt: now,
            }));
            animationControl.registerAnimatedObject(item.id, obj, restoredClips, animItems);
            panelsProps.onAddAnimations?.(animItems);
          }

          restoredCount++;
        }

        if (failedExternalModels.length > 0) {
          const desc = `以下外部模型二进制资产缺失或损坏，已跳过恢复（未静默替换为默认几何体）：${failedExternalModels.join('、')}`;
          message.error(desc, 6);
          addHistory({
            actionType: 'scene',
            targetType: 'scene',
            targetName: stored.title,
            description: desc,
            logLevel: 'error',
          });
        }

        addHistory({
          actionType: 'scene',
          targetType: 'scene',
          targetName: stored.title,
          description: `已载入项目快照「${stored.title}」（${restoredCount} 个对象）`,
          logLevel: 'info',
        });
        setIsDirty(false);
        setLastSavedText('已载入快照');
        setTimeout(() => {
          bootstrapDoneRef.current = true;
        }, 250);
      } else {
        const tplId: TemplateId =
          stored?.templateId || routeState?.templateId || 'studio-stage';
        const template = getTemplateById(tplId);
        setHotspots(template.hotspots ? [...template.hotspots] : []);
        setBookmarks(template.bookmarks ? [...template.bookmarks] : []);
        setInteractions(template.interactions ? { ...template.interactions } : {});
        setKeyframeTracks(template.keyframes ? [...template.keyframes] : []);
        setKeyframeTime(0);
        setKeyframePlaying(false);
        setVariants([]);

        dispatch(resetLightingDefaults());
        if (template.lightingOverrides) {
          dispatch(updateLightingConfig(template.lightingOverrides));
        }

        dispatch(
          updatePostProcessingConfig({
            ...DEFAULT_POST_PROCESSING_CONFIG,
            ...(template.postProcessingOverrides || {}),
          })
        );
        dispatch(
          updateWeatherConfig({
            ...DEFAULT_WEATHER_CONFIG,
            ...(template.weatherOverrides || {}),
          })
        );

        dispatch(
          updateSceneConfig({
            background: {
              type: 'color',
              value: template.backgroundColor,
              color: template.backgroundColor,
            },
            environment: {
              type: 'preset',
              preset: template.hdriPreset || 'studio-soft',
              intensity: 1,
            },
            studioStage: template.stageOverrides
              ? { ...template.stageOverrides }
              : {
                  contactShadows: true,
                  shadowOpacity: 0.48,
                  shadowBlur: 2.2,
                  reflectiveFloor: false,
                  reflectorMirror: 0.45,
                  reflectorRoughness: 0.32,
                  reflectorColor: '#1a1d24',
                },
          })
        );

        template.objects.forEach((spec) => {
          const obj = createBuiltinObject(spec.kind, spec.options);
          insertObjectIntoScene(spec.id, obj, obj.name, {
            recordUndo: false,
            autoSelect: false,
          });
        });

        // 异步加载模板自带的高精度 GLB 场景大模型（本地 /models/*.glb + Draco 解码）
        if (template.externalModels && template.externalModels.length > 0) {
          const hideLoading = message.loading(`正在载入高精度 3D 大模型「${template.name}」...`, 0);
          try {
            for (const extSpec of template.externalModels) {
              const { object: loadedObj, animations: clips } = await loadTemplateGlbModel(extSpec);
              if (initializedProjectRef.current !== activeProjectId) {
                hideLoading();
                return;
              }
              insertObjectIntoScene(extSpec.id, loadedObj, extSpec.name, {
                recordUndo: false,
                autoSelect: false,
              });

              if (clips.length > 0) {
                const now = new Date();
                const animItems: AnimationItem[] = clips.map((clip, idx) => ({
                  id: `${extSpec.id}_clip_${idx}`,
                  name: clip.name || `动画剪辑 ${idx + 1}`,
                  type: 'custom',
                  targetId: extSpec.id,
                  targetName: extSpec.name,
                  status: 'stopped',
                  duration: Math.max(100, Math.round(clip.duration * 1000)),
                  progress: 0,
                  easing: 'linear',
                  loop: true,
                  delay: 0,
                  enabled: true,
                  createdAt: now,
                  updatedAt: now,
                }));
                animationControl.registerAnimatedObject(extSpec.id, loadedObj, clips, animItems);
                panelsProps.onAddAnimations?.(animItems);

                if (extSpec.autoPlayAnimation && animItems[0]) {
                  animationControl.playAnimation(animItems[0].id, true);
                  panelsProps.onAnimationPlay?.(animItems[0].id, true);
                }
              }
            }
          } catch (err) {
            console.error('加载模板大模型失败:', err);
            message.error('大模型加载失败，请刷新重试');
          } finally {
            hideLoading();
          }
        }

        if (routeState?.initialAsset) {
          const obj = createBuiltinObject(routeState.initialAsset);
          insertObjectIntoScene(`init_${Date.now()}`, obj, obj.name, {
            recordUndo: false,
            autoSelect: true,
          });
        }

        setTimeout(() => {
          cameraControlRef.current?.setCameraPose(
            template.cameraPosition,
            template.cameraTarget
          );
        }, 120);

        if (tplId === 'blank' && !routeState?.initialAsset) {
          setBottomPanelCollapsed(true);
          setShowOnboardingGuide(true);
        } else {
          setShowOnboardingGuide(false);
        }

        addHistory({
          actionType: 'scene',
          targetType: 'scene',
          targetName: template.name,
          description: `初始化场景模板：${template.name}`,
          logLevel: 'info',
        });
        setIsDirty(false);
        setTimeout(() => {
          bootstrapDoneRef.current = true;
        }, 250);
      }
    };

    bootstrap();

    return () => {
      initializedProjectRef.current = null;
      if (tourTimerRef.current) window.clearInterval(tourTimerRef.current);
    };
  }, [activeProjectId]);

  /* ---------------- 核心：复制 / 删除 / 批量删除 / 打组 / 解组 / 对齐 / 孤立 / 锁定 ---------------- */
  const handleDuplicateNode = useCallback(
    (targetNodeId?: string) => {
      const id = targetNodeId || selectedNodeId;
      if (!id) return;
      const rootId = findTopObjectNodeId(id);
      if (!rootId) return;
      const sourceObj = scene3DService.getObject(rootId);
      const sourceNode = findNodeById(sceneNodes, rootId);
      if (!sourceObj || !sourceNode) return;

      const cloned = deepCloneObject3D(sourceObj);
      const newName = `${sourceNode.name} 副本`;
      cloned.name = newName;
      cloned.position.x += 1.2;

      const newId = `copy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      insertObjectIntoScene(newId, cloned, newName, { recordUndo: true, autoSelect: true });
      message.success(`已复制「${sourceNode.name}」`);
    },
    [
      selectedNodeId,
      findTopObjectNodeId,
      scene3DService,
      findNodeById,
      sceneNodes,
      insertObjectIntoScene,
      message,
    ]
  );

  const handleDeleteNode = useCallback(
    (targetNodeId?: string) => {
      const id = targetNodeId || selectedNodeId;
      if (!id) return;
      const rootId = findTopObjectNodeId(id);
      if (!rootId) {
        message.warning('内置场景根与系统光源不可删除，可在灯光面板中开关');
        return;
      }

      const obj = scene3DService.getObject(rootId);
      const node = findNodeById(sceneNodes, rootId);
      if (!obj || !node) return;

      dispatch(selectNode(null));
      dispatch(removeSceneNode(rootId));
      scene3DService.removeObject(rootId);

      pushCommand({
        description: `删除对象：${node.name}`,
        actionType: 'delete',
        targetType: 'object',
        targetName: node.name,
        undo: () => {
          scene3DService.addObject(rootId, obj);
          dispatch(addSceneNode({ parentId: 'scene', node }));
          dispatch(selectNode(rootId));
        },
        redo: () => {
          dispatch(selectNode(null));
          dispatch(removeSceneNode(rootId));
          scene3DService.removeObject(rootId);
        },
      });
      markDirty();
      message.success(`已删除「${node.name}」`);
    },
    [
      selectedNodeId,
      findTopObjectNodeId,
      scene3DService,
      findNodeById,
      sceneNodes,
      dispatch,
      pushCommand,
      markDirty,
      message,
    ]
  );

  const handleBatchDelete = useCallback(() => {
    const uniqueRootIds = Array.from(
      new Set(selectedNodeIds.map((id) => findTopObjectNodeId(id)).filter(Boolean) as string[])
    );
    if (uniqueRootIds.length === 0) return;

    const removedEntries: { id: string; obj: THREE.Object3D; node: SceneNode }[] = [];
    uniqueRootIds.forEach((rid) => {
      const obj = scene3DService.getObject(rid);
      const node = findNodeById(sceneNodes, rid);
      if (obj && node) removedEntries.push({ id: rid, obj, node });
    });
    if (removedEntries.length === 0) return;

    dispatch(selectNode(null));
    removedEntries.forEach(({ id }) => {
      dispatch(removeSceneNode(id));
      scene3DService.removeObject(id);
    });

    pushCommand({
      description: `批量删除 ${removedEntries.length} 个对象`,
      actionType: 'delete',
      targetType: 'scene',
      targetName: `${removedEntries.length} 个对象`,
      undo: () => {
        removedEntries.forEach(({ id, obj, node }) => {
          scene3DService.addObject(id, obj);
          dispatch(addSceneNode({ parentId: 'scene', node }));
        });
      },
      redo: () => {
        dispatch(selectNode(null));
        removedEntries.forEach(({ id }) => {
          dispatch(removeSceneNode(id));
          scene3DService.removeObject(id);
        });
      },
    });
    markDirty();
    message.success(`已批量删除 ${removedEntries.length} 个对象`);
  }, [
    selectedNodeIds,
    findTopObjectNodeId,
    scene3DService,
    findNodeById,
    sceneNodes,
    dispatch,
    pushCommand,
    markDirty,
    message,
  ]);

  const handleGroupSelected = useCallback(() => {
    const uniqueRootIds = Array.from(
      new Set(selectedNodeIds.map((id) => findTopObjectNodeId(id)).filter(Boolean) as string[])
    );
    if (uniqueRootIds.length < 2) {
      message.info('请按住 Ctrl / Shift 选择至少 2 个对象后再打组');
      return;
    }

    const entries: { id: string; obj: THREE.Object3D; node: SceneNode }[] = [];
    uniqueRootIds.forEach((rid) => {
      const obj = scene3DService.getObject(rid);
      const node = findNodeById(sceneNodes, rid);
      if (obj && node) entries.push({ id: rid, obj, node });
    });
    if (entries.length < 2) return;

    const box = new THREE.Box3();
    entries.forEach(({ obj }) => {
      obj.updateMatrixWorld(true);
      box.expandByObject(obj);
    });
    const center = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());

    const groupId = `group_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const group = new THREE.Group();
    group.name = `编组 (${entries.length})`;
    group.position.copy(center);
    group.userData = { isUserGroup: true };
    group.updateMatrixWorld(true);

    const savedLocalStates = entries.map(({ obj }) => ({
      pos: obj.position.clone(),
      rot: obj.rotation.clone(),
      scale: obj.scale.clone(),
    }));

    const applyGroup = () => {
      dispatch(selectNode(null));
      entries.forEach(({ id, obj }) => {
        dispatch(removeSceneNode(id));
        scene3DService.removeObject(id);
        group.attach(obj);
      });
      scene3DService.addObject(groupId, group);
      const groupNode = buildNodeForObject(groupId, group, group.name);
      dispatch(addSceneNode({ parentId: 'scene', node: groupNode }));
      dispatch(selectNode(groupId));
    };

    const undoGroup = () => {
      dispatch(selectNode(null));
      dispatch(removeSceneNode(groupId));
      scene3DService.removeObject(groupId);
      entries.forEach(({ id, obj, node }, idx) => {
        group.remove(obj);
        obj.position.copy(savedLocalStates[idx].pos);
        obj.rotation.copy(savedLocalStates[idx].rot);
        obj.scale.copy(savedLocalStates[idx].scale);
        scene3DService.addObject(id, obj);
        dispatch(addSceneNode({ parentId: 'scene', node }));
      });
    };

    applyGroup();
    pushCommand({
      description: `打组：${group.name}`,
      actionType: 'create',
      targetType: 'object',
      targetName: group.name,
      undo: undoGroup,
      redo: applyGroup,
    });
    markDirty();
    message.success(`已将 ${entries.length} 个对象合并为「${group.name}」`);
  }, [
    selectedNodeIds,
    findTopObjectNodeId,
    scene3DService,
    findNodeById,
    sceneNodes,
    buildNodeForObject,
    dispatch,
    pushCommand,
    markDirty,
    message,
  ]);

  const handleUngroupNode = useCallback(
    (targetNodeId?: string) => {
      const id = targetNodeId || selectedNodeId;
      if (!id) return;
      const rootId = findTopObjectNodeId(id);
      if (!rootId) return;

      const groupObj = scene3DService.getObject(rootId);
      const groupNode = findNodeById(sceneNodes, rootId);
      if (!groupObj || !groupNode || groupObj.children.length === 0) {
        message.info('当前选中对象不包含可解组的子对象');
        return;
      }

      groupObj.updateMatrixWorld(true);
      const childrenList = [...groupObj.children];
      const worldTransforms = childrenList.map((child) => {
        const pos = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const scale = new THREE.Vector3();
        child.matrixWorld.decompose(pos, quat, scale);
        return { pos, quat, scale };
      });
      const prevLocalTransforms = childrenList.map((child) => ({
        pos: child.position.clone(),
        rot: child.rotation.clone(),
        scale: child.scale.clone(),
      }));

      const childEntries = childrenList.map((child, idx) => {
        const newId = `ungroup_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
        return { id: newId, obj: child, name: child.name || `子对象 ${idx + 1}` };
      });

      const doUngroup = () => {
        dispatch(selectNode(null));
        dispatch(removeSceneNode(rootId));
        scene3DService.removeObject(rootId);

        childEntries.forEach(({ id: cid, obj, name }, idx) => {
          groupObj.remove(obj);
          obj.position.copy(worldTransforms[idx].pos);
          obj.quaternion.copy(worldTransforms[idx].quat);
          obj.scale.copy(worldTransforms[idx].scale);
          scene3DService.addObject(cid, obj);
          const node = buildNodeForObject(cid, obj, name);
          dispatch(addSceneNode({ parentId: 'scene', node }));
        });
      };

      const undoUngroup = () => {
        dispatch(selectNode(null));
        childEntries.forEach(({ id: cid, obj }, idx) => {
          dispatch(removeSceneNode(cid));
          scene3DService.removeObject(cid);
          obj.position.copy(prevLocalTransforms[idx].pos);
          obj.rotation.copy(prevLocalTransforms[idx].rot);
          obj.scale.copy(prevLocalTransforms[idx].scale);
          groupObj.add(obj);
        });
        scene3DService.addObject(rootId, groupObj);
        dispatch(addSceneNode({ parentId: 'scene', node: groupNode }));
        dispatch(selectNode(rootId));
      };

      doUngroup();
      pushCommand({
        description: `解组：${groupNode.name}（拆分为 ${childEntries.length} 项）`,
        actionType: 'modify',
        targetType: 'object',
        targetName: groupNode.name,
        undo: undoUngroup,
        redo: doUngroup,
      });
      markDirty();
      message.success(`已解组为 ${childEntries.length} 个独立对象`);
    },
    [
      selectedNodeId,
      findTopObjectNodeId,
      scene3DService,
      findNodeById,
      sceneNodes,
      buildNodeForObject,
      dispatch,
      pushCommand,
      markDirty,
      message,
    ]
  );

  const handleAlignSelected = useCallback(
    (mode: AlignMode) => {
      const ids = selectedNodeIds.length > 0 ? selectedNodeIds : selectedNodeId ? [selectedNodeId] : [];
      const uniqueRootIds = Array.from(
        new Set(ids.map((id) => findTopObjectNodeId(id)).filter(Boolean) as string[])
      );
      const objs = uniqueRootIds
        .map((rid) => scene3DService.getObject(rid))
        .filter(Boolean) as THREE.Object3D[];
      if (objs.length === 0) return;

      const beforePos = objs.map((o) => o.position.clone());

      if (mode === 'center-x') {
        const avgX = objs.reduce((sum, o) => sum + o.position.x, 0) / objs.length;
        objs.forEach((o) => {
          o.position.x = avgX;
        });
      } else if (mode === 'center-z') {
        const avgZ = objs.reduce((sum, o) => sum + o.position.z, 0) / objs.length;
        objs.forEach((o) => {
          o.position.z = avgZ;
        });
      } else if (mode === 'ground-y') {
        objs.forEach((o) => {
          o.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(o);
          if (!box.isEmpty()) {
            o.position.y -= box.min.y;
          }
        });
      }

      const afterPos = objs.map((o) => o.position.clone());
      refreshSelectedObjectState();

      const label =
        mode === 'ground-y' ? '贴地对齐 (Y=0)' : mode === 'center-x' ? 'X 轴居中对齐' : 'Z 轴居中对齐';
      pushCommand({
        description: `${label}（${objs.length} 个对象）`,
        actionType: 'transform',
        targetType: 'object',
        targetName: `${objs.length} 个对象`,
        undo: () => {
          objs.forEach((o, i) => o.position.copy(beforePos[i]));
          refreshSelectedObjectState();
        },
        redo: () => {
          objs.forEach((o, i) => o.position.copy(afterPos[i]));
          refreshSelectedObjectState();
        },
      });
      markDirty();
      message.success(`已完成${label}`);
    },
    [
      selectedNodeIds,
      selectedNodeId,
      findTopObjectNodeId,
      scene3DService,
      refreshSelectedObjectState,
      pushCommand,
      markDirty,
      message,
    ]
  );

  const handleToggleIsolate = useCallback(
    (targetNodeId?: string) => {
      const id = targetNodeId || selectedNodeId;
      if (!id) {
        if (isolatedNodeId) dispatch(setIsolatedNode(null));
        return;
      }
      const rootId = findTopObjectNodeId(id);
      if (!rootId) return;
      if (isolatedNodeId === rootId) {
        dispatch(setIsolatedNode(null));
        message.info('已退出孤立查看模式');
      } else {
        dispatch(setIsolatedNode(rootId));
        const node = findNodeById(sceneNodes, rootId);
        message.info(`进入孤立查看：${node?.name || rootId}`);
      }
    },
    [selectedNodeId, isolatedNodeId, findTopObjectNodeId, findNodeById, sceneNodes, dispatch, message]
  );

  const handleToggleLock = useCallback(
    (nodeId: string) => {
      dispatch(toggleNodeLock(nodeId));
      const node = findNodeById(sceneNodes, nodeId);
      if (node) {
        const nextLocked = !node.locked;
        if (nextLocked && selectedNodeId === nodeId) {
          dispatch(selectNode(null));
        }
        message.info(nextLocked ? `已锁定「${node.name}」（视口防误选）` : `已解锁「${node.name}」`);
      }
    },
    [dispatch, findNodeById, sceneNodes, selectedNodeId, message]
  );

  const handleNodeDrop = useCallback(
    (payload: NodeDropPayload) => {
      const { dragNodeId, targetNodeId, dropToGap, dropPosition } = payload;
      const dragNode = findNodeById(sceneNodes, dragNodeId);
      const targetNode = findNodeById(sceneNodes, targetNodeId);
      if (!dragNode || !targetNode) return;

      if (!dropToGap && targetNodeId !== 'scene' && dragNode.objectId && targetNode.objectId) {
        const dragObj = scene3DService.getObject(dragNode.objectId);
        const targetObj = scene3DService.getObject(targetNode.objectId);
        if (dragObj && targetObj && dragObj !== targetObj) {
          dispatch(selectNode(null));
          dispatch(removeSceneNode(dragNode.id));
          scene3DService.removeObject(dragNode.objectId);

          targetObj.updateMatrixWorld(true);
          targetObj.attach(dragObj);
          targetObj.userData = { ...targetObj.userData, isUserGroup: true };

          const rebuiltTarget = buildNodeForObject(targetNode.objectId, targetObj, targetNode.name);
          dispatch(removeSceneNode(targetNode.id));
          dispatch(addSceneNode({ parentId: 'scene', node: rebuiltTarget }));
          dispatch(selectNode(targetNode.id));
          markDirty();
          message.success(`已将「${dragNode.name}」移入「${targetNode.name}」`);
          return;
        }
      }

      dispatch(reparentSceneNode({ dragNodeId, targetNodeId, dropToGap, dropPosition }));
      markDirty();
    },
    [findNodeById, sceneNodes, scene3DService, buildNodeForObject, dispatch, markDirty, message]
  );

  const handleRenameNode = useCallback(
    (nodeId: string, newName: string) => {
      const node = findNodeById(sceneNodes, nodeId);
      if (!node || node.name === newName) return;
      const oldName = node.name;
      const obj = node.objectId ? scene3DService.getObject(node.objectId) : null;

      if (obj) obj.name = newName;
      dispatch(updateSceneNode({ nodeId, updates: { name: newName } }));
      refreshSelectedObjectState();

      pushCommand({
        description: `重命名：${oldName} → ${newName}`,
        actionType: 'modify',
        targetType: 'object',
        targetName: newName,
        undo: () => {
          if (obj) obj.name = oldName;
          dispatch(updateSceneNode({ nodeId, updates: { name: oldName } }));
          refreshSelectedObjectState();
        },
        redo: () => {
          if (obj) obj.name = newName;
          dispatch(updateSceneNode({ nodeId, updates: { name: newName } }));
          refreshSelectedObjectState();
        },
      });
      markDirty();
    },
    [
      findNodeById,
      sceneNodes,
      scene3DService,
      dispatch,
      refreshSelectedObjectState,
      pushCommand,
      markDirty,
    ]
  );

  const handleFocusNode = useCallback(
    (targetNodeId?: string) => {
      const id = targetNodeId || selectedNodeId;
      if (id) {
        const rootId = findTopObjectNodeId(id);
        const obj = rootId ? scene3DService.getObject(rootId) : null;
        if (obj) {
          cameraControlRef.current?.focusObject(obj);
          return;
        }
      }
      cameraControlRef.current?.zoomToFitAll();
    },
    [selectedNodeId, findTopObjectNodeId, scene3DService]
  );

  const handleViewportTransformCommit = useCallback(
    ({
      object,
      before,
      after,
    }: {
      object: THREE.Object3D;
      before: {
        position: { x: number; y: number; z: number };
        rotation: { x: number; y: number; z: number };
        scale: { x: number; y: number; z: number };
      };
      after: {
        position: { x: number; y: number; z: number };
        rotation: { x: number; y: number; z: number };
        scale: { x: number; y: number; z: number };
      };
    }) => {
      refreshSelectedObjectState();
      pushCommand({
        description: `拖拽变换：${object.name || '对象'}`,
        actionType: 'transform',
        targetType: 'object',
        targetName: object.name || '对象',
        undo: () => {
          object.position.set(before.position.x, before.position.y, before.position.z);
          object.rotation.set(before.rotation.x, before.rotation.y, before.rotation.z);
          object.scale.set(before.scale.x, before.scale.y, before.scale.z);
          refreshSelectedObjectState();
        },
        redo: () => {
          object.position.set(after.position.x, after.position.y, after.position.z);
          object.rotation.set(after.rotation.x, after.rotation.y, after.rotation.z);
          object.scale.set(after.scale.x, after.scale.y, after.scale.z);
          refreshSelectedObjectState();
        },
      });
      markDirty();
    },
    [refreshSelectedObjectState, pushCommand, markDirty]
  );

  /* ---------------- 视口直接拖放导入模型 ---------------- */
  const handleImportSuccess = useCallback(
    (results: FileImportResult[]) => {
      let lastImportedNodeId: string | null = null;
      const allAnimations: AnimationItem[] = [];

      results.forEach((result) => {
        const objectId = `imported_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        if (result.position) {
          result.object.position.set(result.position.x, result.position.y, result.position.z);
        }
        result.object.userData = {
          ...result.object.userData,
          isExternalModel: true,
        };

        insertObjectIntoScene(objectId, result.object, result.fileName, {
          recordUndo: true,
          autoSelect: false,
        });

        if (
          result.animations &&
          result.animations.length > 0 &&
          result.animationClips &&
          result.animationClips.length > 0
        ) {
          allAnimations.push(...result.animations);
          animationControl.registerAnimatedObject(
            objectId,
            result.object,
            result.animationClips,
            result.animations
          );
        }

        lastImportedNodeId = objectId;
      });

      if (allAnimations.length > 0) {
        panelsProps.onAddAnimations?.(allAnimations);
      }

      if (lastImportedNodeId) {
        dispatch(selectNode(lastImportedNodeId));
        setTimeout(() => handleFocusNode(lastImportedNodeId!), 120);
      }

      message.success(
        `成功导入 ${results.length} 个模型（保存时自动存入 IndexedDB）${
          allAnimations.length > 0 ? `，含 ${allAnimations.length} 条动画` : ''
        }`
      );
    },
    [insertObjectIntoScene, animationControl, panelsProps, dispatch, handleFocusNode, message]
  );

  const handleImportError = useCallback(
    (error: string) => {
      addHistory({
        actionType: 'import',
        targetType: 'scene',
        targetName: projectTitle,
        description: `导入失败: ${error}`,
        logLevel: 'error',
      });
      message.error(`导入失败: ${error}`);
    },
    [addHistory, projectTitle, message]
  );

  const handleCanvasDropFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const hide = message.loading(`正在解析拖入的 ${files.length} 个 3D 文件...`, 0);
      try {
        const svc = new FileImportService();
        const results = await svc.processFiles(files);
        hide();
        if (results.length > 0) {
          handleImportSuccess(results);
        } else {
          message.warning('未识别到受支持的 3D 模型文件（支持 GLB/GLTF/OBJ/FBX/STL/PLY/ZIP）');
        }
      } catch (err) {
        hide();
        handleImportError(err instanceof Error ? err.message : '拖放导入失败');
      }
    },
    [handleImportSuccess, handleImportError, message]
  );

  /* ---------------- 空间测距、3D 热点标注与相机机位书签 ---------------- */
  const handleSurfacePick = useCallback(
    (point: { x: number; y: number; z: number }) => {
      if (interactionMode === 'measure') {
        setMeasurePoints((prev) => {
          if (prev.length >= 2) return [point];
          return [...prev, point];
        });
      } else if (interactionMode === 'annotate') {
        setPendingHotspotPoint(point);
        setHotspotTitleInput(`标注点 ${hotspots.length + 1}`);
        setHotspotDescInput('');
      }
    },
    [interactionMode, hotspots.length]
  );

  const handleConfirmHotspot = () => {
    if (!pendingHotspotPoint) return;
    const pose = viewportExportRef.current?.getCurrentCameraPose();
    const hs: HotspotAnnotation = {
      id: `hs_${Date.now()}`,
      title: hotspotTitleInput.trim() || `标注点 ${hotspots.length + 1}`,
      description: hotspotDescInput.trim(),
      position: pendingHotspotPoint,
      cameraPosition: pose?.position,
      cameraTarget: pendingHotspotPoint,
    };
    setHotspots((prev) => [...prev, hs]);
    setActiveHotspotId(hs.id);
    setPendingHotspotPoint(null);
    setInteractionMode('normal');
    markDirty();
    message.success(`已添加 3D 热点标注「${hs.title}」`);
  };

  const handleSelectHotspot = useCallback((hs: HotspotAnnotation) => {
    setActiveHotspotId((prev) => (prev === hs.id ? null : hs.id));
    if (hs.cameraPosition) {
      cameraControlRef.current?.setCameraPose(hs.cameraPosition, hs.position);
    }
  }, []);

  const handleDeleteHotspot = useCallback(
    (id: string) => {
      setHotspots((prev) => prev.filter((h) => h.id !== id));
      if (activeHotspotId === id) setActiveHotspotId(null);
      markDirty();
    },
    [activeHotspotId, markDirty]
  );

  const handleSaveBookmark = useCallback(
    (name: string) => {
      const pose = viewportExportRef.current?.getCurrentCameraPose();
      if (!pose) return;
      const bm: CameraBookmark = {
        id: `bm_${Date.now()}`,
        name,
        position: pose.position,
        target: pose.target,
      };
      setBookmarks((prev) => [...prev, bm]);
      markDirty();
      message.success(`已保存相机机位「${name}」`);
    },
    [markDirty, message]
  );

  const handleSelectBookmark = useCallback((bm: CameraBookmark) => {
    cameraControlRef.current?.setCameraPose(bm.position, bm.target);
  }, []);

  const handleDeleteBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      markDirty();
    },
    [markDirty]
  );

  const handlePlayBookmarkTour = useCallback(() => {
    if (bookmarks.length < 2) return;
    if (tourTimerRef.current) {
      window.clearInterval(tourTimerRef.current);
      tourTimerRef.current = null;
      message.info('已停止机位巡游');
      return;
    }
    let idx = 0;
    cameraControlRef.current?.setCameraPose(bookmarks[0].position, bookmarks[0].target);
    message.info(`开始巡游播放 ${bookmarks.length} 个机位`);
    tourTimerRef.current = window.setInterval(() => {
      idx = (idx + 1) % bookmarks.length;
      cameraControlRef.current?.setCameraPose(bookmarks[idx].position, bookmarks[idx].target);
      if (idx === bookmarks.length - 1 && tourTimerRef.current) {
        window.clearInterval(tourTimerRef.current);
        tourTimerRef.current = null;
      }
    }, 2200);
  }, [bookmarks, message]);

  /* ---------------- 动画、保存、自动保存、专业导出 ---------------- */
  const handleCreateTurntableAnimation = useCallback(
    (presetKind: AnimationPresetKind = 'turntable-y') => {
      if (!selectedObject3D || !selectedNodeId) {
        message.info('请先选中一个 3D 对象');
        return;
      }
      const rootId = findTopObjectNodeId(selectedNodeId) || selectedNodeId;
      const animId = `preset_${presetKind}_${Date.now()}`;
      const { clip, meta } = createPresetAnimationClip(selectedObject3D, presetKind);
      const now = new Date();
      const animItem: AnimationItem = {
        id: animId,
        name: clip.name,
        type: meta.trackType,
        targetId: rootId,
        targetName: selectedObject3D.name || rootId,
        status: 'stopped',
        duration: Math.round(meta.durationSec * 1000),
        progress: 0,
        easing: 'linear',
        loop: true,
        delay: 0,
        enabled: true,
        createdAt: now,
        updatedAt: now,
      };

      animationControl.registerAnimatedObject(rootId, selectedObject3D, [clip], [animItem]);
      panelsProps.onAddAnimations?.([animItem]);
      animationControl.playAnimation(animId, true);
      panelsProps.onAnimationPlay?.(animId, true);
      setBottomPanelType('animation');
      setBottomPanelCollapsed(false);
      message.success(`已为「${selectedObject3D.name}」创建并播放：${meta.name}`);
    },
    [selectedObject3D, selectedNodeId, findTopObjectNodeId, animationControl, panelsProps, message]
  );

  const collectLockedMap = useCallback((): Record<string, boolean> => {
    const map: Record<string, boolean> = {};
    const walk = (nodes: SceneNode[]) => {
      nodes.forEach((n) => {
        if (n.objectId) map[n.objectId] = Boolean(n.locked);
        if (n.children) walk(n.children);
      });
    };
    walk(sceneNodes);
    return map;
  }, [sceneNodes]);

  const handleSaveProject = useCallback(
    async (silent = false): Promise<boolean> => {
      try {
        const { snapshot, failedBinaryObjects } = await serializeSceneSnapshotAsync({
          projectId: activeProjectId,
          scene3DService,
          lockedMap: collectLockedMap(),
          sceneConfig,
          lightingConfig,
          cameraConfig,
          postProcessingConfig,
          weatherConfig,
          rendererConfig,
        });
        snapshot.hotspots = hotspots;
        snapshot.bookmarks = bookmarks;
        snapshot.interactions = interactions;
        snapshot.keyframes = keyframeTracks;
        snapshot.variants = variants;

        if (failedBinaryObjects.length > 0) {
          setLastSavedText('保存失败');
          message.error(
            `外部模型写入本地存储失败（${failedBinaryObjects.join('、')}），请检查浏览器剩余空间并重试`
          );
          return false;
        }

        const thumbnail =
          captureViewportDataURL('image/jpeg', 0.78) || storedProjectRef.current?.thumbnail;
        const existing = getProjectById(activeProjectId);

        const writeRes = upsertProjectSafe({
          id: activeProjectId,
          title: projectTitle.trim() || '未命名场景',
          description: existing?.description || '',
          category: existing?.category || '自定义',
          templateId: existing?.templateId || routeState?.templateId || 'studio-stage',
          thumbnail,
          objectCount: snapshot.objects.length,
          createdAt: existing?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          snapshot,
        });

        if (!writeRes.ok || !writeRes.data) {
          setLastSavedText('保存失败');
          message.error(writeRes.error || '保存到本地存储失败，未保存的更改仍保留在当前页面');
          return false;
        }

        storedProjectRef.current = writeRes.data;
        setIsDirty(false);
        const timeStr = new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setLastSavedText(silent ? `自动保存 ${timeStr}` : `已保存 ${timeStr}`);
        if (!silent) {
          addHistory({
            actionType: 'scene',
            targetType: 'scene',
            targetName: projectTitle,
            description: `已保存项目快照（${snapshot.objects.length} 个对象）`,
            logLevel: 'info',
          });
          if (writeRes.strippedThumbnail) {
            message.warning('项目已保存（本地存储空间紧张，已省略封面缩略图）');
          } else {
            message.success('项目快照、外部模型资产、机位与封面已保存到本地');
          }
        }
        return true;
      } catch (err) {
        setLastSavedText('保存失败');
        message.error(
          `保存失败：${err instanceof Error ? err.message : '浏览器存储空间不足或写入异常'}`
        );
        return false;
      }
    },
    [
      activeProjectId,
      scene3DService,
      sceneConfig,
      lightingConfig,
      cameraConfig,
      postProcessingConfig,
      weatherConfig,
      rendererConfig,
      hotspots,
      bookmarks,
      interactions,
      keyframeTracks,
      variants,
      collectLockedMap,
      projectTitle,
      routeState?.templateId,
      addHistory,
      message,
    ]
  );

  // 窄屏响应式监听（< 768px 自动收起侧栏与底部抽屉，切为清晰预览视图）
  useEffect(() => {
    const onResize = () => {
      const narrow = window.innerWidth < 768;
      setIsNarrowViewport(narrow);
      if (narrow) {
        setLeftSidebarCollapsed(true);
        setRightSidebarCollapsed(true);
        setBottomPanelCollapsed(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // P1 完整脏状态追踪：监听场景/HDRI/灯光/相机/渲染器/后期/天气任一配置修改，确保立即进入未保存态并触发自动保存
  useEffect(() => {
    const sig = JSON.stringify({
      sceneConfig,
      lightingConfig,
      cameraConfig,
      rendererConfig,
      postProcessingConfig,
      weatherConfig,
    });
    if (!bootstrapDoneRef.current) {
      lastConfigSigRef.current = sig;
      return;
    }
    if (lastConfigSigRef.current === null) {
      lastConfigSigRef.current = sig;
      return;
    }
    if (lastConfigSigRef.current !== sig) {
      lastConfigSigRef.current = sig;
      setIsDirty(true);
    }
  }, [
    sceneConfig,
    lightingConfig,
    cameraConfig,
    rendererConfig,
    postProcessingConfig,
    weatherConfig,
  ]);

  // P0 应用内返回工作区未保存离开保护（防止静默丢稿）
  const handleBackHome = useCallback(() => {
    if (!isDirty) {
      navigate('/');
      return;
    }
    const instance = modal.confirm({
      title: '当前场景有未保存的更改',
      content: '直接返回项目工作区将丢失本次未保存的编辑。是否先保存后再离开？',
      okText: '保存并返回',
      cancelText: '取消',
      footer: (_, { CancelBtn }) => (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <CancelBtn />
          <Button
            danger
            onClick={() => {
              instance.destroy();
              navigate('/');
            }}
          >
            放弃更改
          </Button>
          <Button
            type="primary"
            onClick={async () => {
              const savedOk = await handleSaveProject(false);
              if (savedOk) {
                instance.destroy();
                navigate('/');
              }
            }}
          >
            保存并返回
          </Button>
        </div>
      ),
    });
  }, [isDirty, modal, navigate, handleSaveProject]);

  // 真自动保存（开启偏好且存在未保存改动时，20s 静默保存）+ 离开防丢失提醒
  useEffect(() => {
    if (!isDirty) return;
    const prefs = loadPreferences();
    let timer: number | undefined;
    if (prefs.autoSaveEnabled) {
      timer = window.setTimeout(() => {
        handleSaveProject(true);
      }, 20000);
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty, handleSaveProject]);

  /* ---------------- 独立可拖拽光源、3D 文字 / SVG 挤出、无代码交互状态 ---------------- */
  const handleAddSceneLight = useCallback(
    (kind: SceneLightKind) => {
      const obj = createSceneLightObject(kind);
      const objectId = `light_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      insertObjectIntoScene(objectId, obj, obj.name, { recordUndo: true, autoSelect: true });
      setRightSidebarTab('interaction');
      message.success(`已添加独立光源「${obj.name}」，可直接在视口拖拽布光`);
    },
    [insertObjectIntoScene, message]
  );

  const handleSceneLightParamsChange = useCallback(
    (updates: Partial<SceneLightParams>) => {
      if (!selectedObject3D || !selectedObject3D.userData?.isSceneLight) return;
      updateSceneLightParams(selectedObject3D, updates);
      setLightParamsRevision((v) => v + 1);
      markDirty();
    },
    [selectedObject3D, markDirty]
  );

  const handleCreate3DText = useCallback(() => {
    const obj = createExtrudedTextObject({
      text: textInput,
      depth: textDepth,
      bevelEnabled: textBevel,
      color: textColor,
      fontWeight: textWeight,
    });
    if (!obj) {
      message.warning('请输入有效的文字内容');
      return;
    }
    const objectId = `text3d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    insertObjectIntoScene(objectId, obj, obj.name, { recordUndo: true, autoSelect: true });
    setTextModalOpen(false);
    message.success(`已生成 3D 立体文字「${textInput.trim().slice(0, 14)}」`);
  }, [textInput, textDepth, textBevel, textColor, textWeight, insertObjectIntoScene, message]);

  const handleCreateSVG = useCallback(() => {
    try {
      const obj = createExtrudedSVGObject({
        svgMarkup: svgMarkupInput,
        name: svgNameInput.trim() || 'SVG 立体徽标',
        depth: svgDepth,
        bevelEnabled: svgBevel,
        overrideColor: svgUseOverrideColor ? svgOverrideColor : undefined,
      });
      if (!obj) {
        message.warning('未能从 SVG 中提取到可挤出路径，请检查 SVG 内容');
        return;
      }
      const objectId = `svg3d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      insertObjectIntoScene(objectId, obj, obj.name, { recordUndo: true, autoSelect: true });
      setSvgModalOpen(false);
      message.success(`已挤出 3D SVG 徽标「${obj.name}」`);
    } catch (err) {
      message.error(`SVG 解析失败: ${err instanceof Error ? err.message : '格式错误'}`);
    }
  }, [
    svgMarkupInput,
    svgNameInput,
    svgDepth,
    svgBevel,
    svgUseOverrideColor,
    svgOverrideColor,
    insertObjectIntoScene,
    message,
  ]);

  const handleAddBuiltinSVG = useCallback(
    (presetId: string) => {
      const preset = BUILTIN_SVG_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const obj = createExtrudedSVGObject({
        svgMarkup: preset.svg,
        name: preset.name,
        depth: 0.28,
        bevelEnabled: true,
      });
      if (!obj) return;
      const objectId = `svg3d_${preset.id}_${Date.now()}`;
      insertObjectIntoScene(objectId, obj, obj.name, { recordUndo: true, autoSelect: true });
      message.success(`已添加 3D 矢量徽标「${preset.name}」`);
    },
    [insertObjectIntoScene, message]
  );

  const selectedRootObjectId = selectedNodeId ? findTopObjectNodeId(selectedNodeId) : null;

  const handleInteractionChange = useCallback(
    (nextCfg: ObjectInteractionConfig) => {
      if (!selectedRootObjectId) return;
      setInteractions((prev) => ({ ...prev, [selectedRootObjectId]: nextCfg }));
      markDirty();
    },
    [selectedRootObjectId, markDirty]
  );

  const handleTogglePreviewMode = useCallback(() => {
    setPreviewMode((prev) => {
      const next = !prev;
      setActiveInteractionIds({});
      if (next) {
        setInteractionMode('normal');
        dispatch(selectNode(null));
        const activeCount = Object.values(interactions).filter((i) => i?.enabled).length;
        message.info(
          activeCount > 0
            ? `已进入交互预览模式（${activeCount} 个对象已配置交互态，点击或悬停体验）`
            : '已进入交互预览模式（可先在右侧「交互」面板为物体绑定点击/悬停状态）'
        );
      } else {
        message.info('已退出交互预览，场景已还原至编辑默认态');
      }
      return next;
    });
  }, [dispatch, interactions, message]);

  const handlePreviewClick = useCallback(
    (objectId: string) => {
      const cfg = interactions[objectId];
      if (!cfg?.enabled || cfg.trigger !== 'click') return;
      setActiveInteractionIds((prev) => ({ ...prev, [objectId]: !prev[objectId] }));
    },
    [interactions]
  );

  const handlePreviewHover = useCallback(
    (objectId: string, hovered: boolean) => {
      const cfg = interactions[objectId];
      if (!cfg?.enabled || cfg.trigger !== 'hover') return;
      setActiveInteractionIds((prev) => ({ ...prev, [objectId]: hovered }));
    },
    [interactions]
  );

  const handleExportTransparentPNG = useCallback(
    (scaleFactor: 1 | 2 | 4 = 1) => {
      const ok = viewportExportRef.current?.captureTransparentPNG(projectTitle, scaleFactor);
      if (ok) {
        message.success(`已导出透明背景 ${scaleFactor}x 高清 PNG 渲染图`);
      } else {
        message.error('导出透明 PNG 失败');
      }
    },
    [projectTitle, message]
  );

  const handleExportR3FCode = useCallback(() => {
    const code = generateR3FCodeSnippet({
      scene3DService,
      projectTitle,
      backgroundColor: sceneConfig.background?.color || '#16181d',
      contactShadows: sceneConfig.studioStage?.contactShadows ?? true,
      reflectiveFloor: sceneConfig.studioStage?.reflectiveFloor ?? false,
    });
    setR3fCodeText(code);
    setR3fModalOpen(true);
  }, [scene3DService, projectTitle, sceneConfig.background?.color, sceneConfig.studioStage]);

  const handleRecord360Video = useCallback(async () => {
    if (recordingProgress !== null) return;
    setRecordingProgress(0);
    message.info('开始录制 6 秒 360° 展示视频，请勿切换标签页...');
    const res = await viewportExportRef.current?.record360Video(projectTitle, (pct) => {
      setRecordingProgress(pct);
    });
    setRecordingProgress(null);
    if (res?.success) {
      message.success(res.message);
    } else {
      message.warning(res?.message || '录制失败');
    }
  }, [recordingProgress, projectTitle, message]);

  const handleExportUSDZ = useCallback(async () => {
    const hide = message.loading('正在生成 AR 实景模型 (.usdz)...', 0);
    const res = await exportSceneToUSDZ(scene3DService, projectTitle);
    hide();
    if (res.success) message.success(res.message);
    else message.warning(res.message);
  }, [scene3DService, projectTitle, message]);

  /* ---------------- 多关键帧时间轴、SKU 变体、阵列/CSG建模、性能体检、AI 场景助手 ---------------- */
  const handleAddKeyframe = useCallback(() => {
    if (!selectedObject3D || !selectedRootObjectId) {
      message.info('请先在视口或大纲中选中一个 3D 对象');
      return;
    }
    const kf = captureObjectKeyframe(selectedObject3D, keyframeTime);
    setKeyframeTracks((prev) => {
      const idx = prev.findIndex((t) => t.objectId === selectedRootObjectId);
      if (idx === -1) {
        return [
          ...prev,
          {
            objectId: selectedRootObjectId,
            objectName: selectedObject3D.name || selectedRootObjectId,
            easing: 'easeInOut',
            keyframes: [kf],
          },
        ];
      }
      const next = [...prev];
      const filtered = next[idx].keyframes.filter((k) => Math.abs(k.time - kf.time) > 0.05);
      next[idx] = {
        ...next[idx],
        keyframes: [...filtered, kf].sort((a, b) => a.time - b.time),
      };
      return next;
    });
    markDirty();
    message.success(`已在 ${keyframeTime.toFixed(2)}s 为「${selectedObject3D.name}」打下关键帧`);
  }, [selectedObject3D, selectedRootObjectId, keyframeTime, markDirty, message]);

  const handleDeleteKeyframe = useCallback(
    (objectId: string, keyframeId: string) => {
      setKeyframeTracks((prev) =>
        prev
          .map((t) =>
            t.objectId === objectId
              ? { ...t, keyframes: t.keyframes.filter((k) => k.id !== keyframeId) }
              : t
          )
          .filter((t) => t.keyframes.length > 0)
      );
      markDirty();
    },
    [markDirty]
  );

  const handleKeyframeEasingChange = useCallback(
    (objectId: string, easing: KeyframeEasing) => {
      setKeyframeTracks((prev) =>
        prev.map((t) => (t.objectId === objectId ? { ...t, easing } : t))
      );
      markDirty();
    },
    [markDirty]
  );

  const handleUpdateKeyframe = useCallback(
    (objectId: string, keyframeId: string, patch: Partial<import('@/services/keyframeEngine').KeyframePoint>) => {
      let nextTime: number | null = null;
      setKeyframeTracks((prev) =>
        prev.map((t) => {
          if (t.objectId !== objectId) return t;
          const updated = t.keyframes.map((k) => {
            if (k.id !== keyframeId) return k;
            const merged = { ...k, ...patch };
            nextTime = merged.time;
            return merged;
          });
          return {
            ...t,
            keyframes: updated.sort((a, b) => a.time - b.time),
          };
        })
      );
      if (nextTime !== null) {
        setKeyframePlaying(false);
        setKeyframeTime(nextTime);
      }
      markDirty();
    },
    [markDirty]
  );

  const handleRecaptureKeyframe = useCallback(
    (objectId: string, keyframeId: string) => {
      const obj = scene3DService?.getObject(objectId);
      if (!obj) {
        message.warning('未找到该轨道对应的 3D 对象');
        return;
      }
      setKeyframeTracks((prev) =>
        prev.map((t) => {
          if (t.objectId !== objectId) return t;
          return {
            ...t,
            keyframes: t.keyframes.map((k) => {
              if (k.id !== keyframeId) return k;
              const fresh = captureObjectKeyframe(obj, k.time);
              return { ...fresh, id: k.id };
            }),
          };
        })
      );
      markDirty();
      message.success('已将视口当前姿态与颜色同步写入此关键帧');
    },
    [scene3DService, markDirty, message]
  );

  const handleCaptureVariant = useCallback(
    (name: string) => {
      const v = captureCurrentSceneAsVariant(scene3DService, name, selectedRootObjectId);
      if (v.overrides.length === 0) {
        message.warning('当前场景暂无可捕获材质的 3D 模型');
        return;
      }
      setVariants((prev) => [...prev, v]);
      setActiveVariantId(v.id);
      markDirty();
      message.success(`已保存 SKU 变体方案「${v.name}」（覆盖 ${v.overrides.length} 个模型）`);
    },
    [scene3DService, selectedRootObjectId, markDirty, message]
  );

  const handleApplyVariant = useCallback(
    (variant: SceneVariant) => {
      const count = applyVariantToScene(scene3DService, variant);
      setActiveVariantId(variant.id);
      refreshSelectedObjectState();
      markDirty();
      message.success(`已切换至变体「${variant.name}」（更新 ${count} 个模型材质）`);
    },
    [scene3DService, refreshSelectedObjectState, markDirty, message]
  );

  const handleDeleteVariant = useCallback(
    (variantId: string) => {
      setVariants((prev) => prev.filter((v) => v.id !== variantId));
      setActiveVariantId((curr) => (curr === variantId ? null : curr));
      markDirty();
    },
    [markDirty]
  );

  const meshObjectList = useMemo(() => {
    const list: { id: string; name: string }[] = [];
    scene3DService.getAllObjects().forEach((obj, id) => {
      if (!obj.userData?.isSceneLight) {
        list.push({ id, name: obj.name || id });
      }
    });
    return list;
  }, [scene3DService, sceneNodes]);

  const handleOpenModelingTools = useCallback(() => {
    const selectedRoots = selectedNodeIds
      .map((id) => findTopObjectNodeId(id))
      .filter((id): id is string => Boolean(id));
    if (selectedRoots.length >= 2) {
      setCsgTargetA(selectedRoots[0]);
      setCsgTargetB(selectedRoots[1]);
      setModelingTab('csg');
    } else if (meshObjectList.length >= 2) {
      setCsgTargetA(selectedRootObjectId || meshObjectList[0].id);
      const other = meshObjectList.find((m) => m.id !== (selectedRootObjectId || meshObjectList[0].id));
      setCsgTargetB(other?.id || meshObjectList[1].id);
    }
    setModelingModalOpen(true);
  }, [selectedNodeIds, findTopObjectNodeId, meshObjectList, selectedRootObjectId]);

  const handleRunArrayOrScatter = useCallback(
    (override?: { mode: 'linear' | 'radial' | 'scatter'; count: number }) => {
      if (!selectedObject3D) {
        message.info('请先在视口或大纲中选中要阵列复制的 3D 对象');
        return 0;
      }
      const mode = override?.mode ?? arrayMode;
      const count = override?.count ?? arrayCount;
      const clones = generateArrayOrScatterClones(selectedObject3D, {
        mode,
        count,
        spacingX: arraySpacingX,
        spacingZ: arraySpacingZ,
        radius: arrayRadius,
      });

      const createdPairs: { id: string; obj: THREE.Object3D; node: SceneNode }[] = [];
      clones.forEach((c, idx) => {
        const id = `arr_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
        const node = insertObjectIntoScene(id, c, c.name, { recordUndo: false, autoSelect: false });
        if (node) createdPairs.push({ id, obj: c, node });
      });

      if (createdPairs.length > 0) {
        pushCommand({
          description: `批量阵列生成 ${createdPairs.length} 个副本`,
          actionType: 'create',
          targetType: 'object',
          targetName: selectedObject3D.name || '阵列',
          undo: () => {
            dispatch(selectNode(null));
            createdPairs.forEach((p) => {
              dispatch(removeSceneNode(p.id));
              scene3DService.removeObject(p.id);
            });
          },
          redo: () => {
            createdPairs.forEach((p) => {
              scene3DService.addObject(p.id, p.obj);
              dispatch(addSceneNode({ parentId: 'scene', node: p.node }));
            });
          },
        });
        markDirty();
        setModelingModalOpen(false);
        message.success(`已生成 ${createdPairs.length} 个阵列副本`);
      }
      return createdPairs.length;
    },
    [
      selectedObject3D,
      arrayMode,
      arrayCount,
      arraySpacingX,
      arraySpacingZ,
      arrayRadius,
      insertObjectIntoScene,
      pushCommand,
      dispatch,
      scene3DService,
      markDirty,
      message,
    ]
  );

  const handleRunCSGBoolean = useCallback(() => {
    if (!csgTargetA || !csgTargetB || csgTargetA === csgTargetB) {
      message.warning('请选择两个不同的 3D 网格对象作为主体 A 与切割体 B');
      return;
    }
    const objA = scene3DService.getObject(csgTargetA);
    const objB = scene3DService.getObject(csgTargetB);
    if (!objA || !objB) {
      message.warning('未找到选定的 3D 对象');
      return;
    }
    const res = performCSGBoolean(objA, objB, csgOp);
    if (!res.mesh) {
      message.warning(res.error || '布尔运算失败');
      return;
    }
    const newId = `csg_${csgOp}_${Date.now()}`;
    insertObjectIntoScene(newId, res.mesh, res.mesh.name, { recordUndo: true, autoSelect: true });
    if (csgHideSources) {
      scene3DService.setObjectVisibility(csgTargetA, false);
      scene3DService.setObjectVisibility(csgTargetB, false);
      dispatch(updateSceneNode({ nodeId: csgTargetA, updates: { visible: false } }));
      dispatch(updateSceneNode({ nodeId: csgTargetB, updates: { visible: false } }));
    }
    setModelingModalOpen(false);
    message.success(`布尔运算完成：已生成「${res.mesh.name}」`);
  }, [csgTargetA, csgTargetB, csgOp, csgHideSources, scene3DService, insertObjectIntoScene, dispatch, message]);

  const handleOpenDiagnostics = useCallback(() => {
    setDiagnosticsReport(diagnoseSceneAssets(scene3DService));
    setDiagnosticsModalOpen(true);
  }, [scene3DService]);

  const handleRunOptimize = useCallback(() => {
    const res = optimizeSceneAssets(scene3DService, {
      recomputeNormals: optNormals,
      mergeDuplicateMaterials: optMergeMats,
      groundFloating: optGround,
    });
    setDiagnosticsReport(diagnoseSceneAssets(scene3DService));
    refreshSelectedObjectState();
    markDirty();
    message.success(
      `优化完成：重算法线 ${res.recomputedNormals} 处 · 合并重复材质 ${res.mergedMaterials} 处 · 贴地校准 ${res.groundedObjects} 个对象`
    );
  }, [scene3DService, optNormals, optMergeMats, optGround, refreshSelectedObjectState, markDirty, message]);

  const handleExecuteAiActions = useCallback(
    (actions: AiSceneAction[]): string[] => {
      const logsOut: string[] = [];
      let latestTargetObj: THREE.Object3D | null = selectedObject3D;
      let latestTargetId: string | null = selectedRootObjectId;

      for (const act of actions) {
        if (act.type === 'add_object') {
          const count = Math.max(1, Math.min(12, act.count || 1));
          for (let i = 0; i < count; i++) {
            const obj = createBuiltinObject(act.kind);
            if (count > 1) {
              obj.position.x += (i - (count - 1) / 2) * 1.7;
            }
            const id = `ai_${act.kind}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`;
            insertObjectIntoScene(id, obj, obj.name, { recordUndo: true, autoSelect: true });
            latestTargetObj = obj;
            latestTargetId = id;
          }
          logsOut.push(`已添加 ${count} 个「${act.kind}」`);
        } else if (act.type === 'add_text') {
          const obj = createExtrudedTextObject({ text: act.text, depth: 0.32, bevelEnabled: true });
          if (obj) {
            const id = `ai_text_${Date.now()}`;
            insertObjectIntoScene(id, obj, obj.name, { recordUndo: true, autoSelect: true });
            latestTargetObj = obj;
            latestTargetId = id;
            logsOut.push(`已生成 3D 立体文字「${act.text}」`);
          }
        } else if (act.type === 'add_light') {
          handleAddSceneLight(act.kind);
          logsOut.push(`已添加可拖拽独立光源（${act.kind}）`);
        } else if (act.type === 'apply_material') {
          if (latestTargetObj) {
            applyMaterialPreset(act.presetId);
            logsOut.push(`已应用物理材质预设：${act.presetId}`);
          } else {
            logsOut.push('跳过材质应用：请先创建或选中一个模型');
          }
        } else if (act.type === 'apply_texture') {
          if (latestTargetObj) {
            applyProceduralTextureToObject(latestTargetObj, act.textureId, 2, 2);
            refreshSelectedObjectState();
            markDirty();
            logsOut.push(`已应用离线程序化 PBR 纹理：${act.textureId}`);
          } else {
            logsOut.push('跳过纹理应用：请先创建或选中一个模型');
          }
        } else if (act.type === 'set_hdri') {
          dispatch(
            updateSceneConfig({
              environment: {
                type: 'preset',
                preset: act.presetId,
                intensity: sceneConfig.environment.intensity ?? 1,
              },
            })
          );
          markDirty();
          logsOut.push(`已切换环境反射贴图：${act.presetId}`);
        } else if (act.type === 'set_shading') {
          setShadingMode(act.mode);
          logsOut.push(`已切换视口着色模式：${act.mode}`);
        } else if (act.type === 'set_reflective_floor' || act.type === 'set_contact_shadows') {
          const curStage = sceneConfig.studioStage || {
            contactShadows: true,
            shadowOpacity: 0.52,
            shadowBlur: 2.2,
            reflectiveFloor: false,
            reflectorMirror: 0.48,
            reflectorRoughness: 0.35,
            reflectorColor: '#171a21',
          };
          dispatch(
            updateSceneConfig({
              studioStage: {
                ...curStage,
                ...(act.type === 'set_reflective_floor'
                  ? { reflectiveFloor: act.enabled }
                  : { contactShadows: act.enabled }),
              },
            })
          );
          markDirty();
          logsOut.push(
            act.type === 'set_reflective_floor'
              ? `${act.enabled ? '开启' : '关闭'}了镜面反射展台`
              : `${act.enabled ? '开启' : '关闭'}了柔和接触阴影`
          );
        } else if (act.type === 'array_selected') {
          if (latestTargetObj) {
            const clones = generateArrayOrScatterClones(latestTargetObj, {
              mode: act.mode,
              count: act.count,
              radius: 3.2,
              spacingX: 1.8,
            });
            clones.forEach((c, idx) => {
              const id = `ai_arr_${Date.now()}_${idx}`;
              insertObjectIntoScene(id, c, c.name, { recordUndo: false, autoSelect: false });
            });
            markDirty();
            logsOut.push(`已执行 ${act.mode} 阵列生成 ${clones.length} 个副本`);
          }
        } else if (act.type === 'add_interaction') {
          const preset = INTERACTION_PRESETS.find((p) => p.id === act.presetId);
          if (preset && latestTargetId) {
            setInteractions((prev) => ({ ...prev, [latestTargetId!]: { ...preset.config } }));
            markDirty();
            logsOut.push(`已绑定交互状态「${preset.name}」`);
          }
        } else if (act.type === 'add_turntable') {
          handleCreateTurntableAnimation();
          logsOut.push('已创建 360° 展示旋转动画');
        } else if (act.type === 'toggle_preview') {
          if (act.enabled !== previewMode) {
            handleTogglePreviewMode();
            logsOut.push(act.enabled ? '已进入交互预览模式' : '已退出交互预览模式');
          }
        }
      }

      return logsOut;
    },
    [
      selectedObject3D,
      selectedRootObjectId,
      insertObjectIntoScene,
      handleAddSceneLight,
      applyMaterialPreset,
      refreshSelectedObjectState,
      markDirty,
      dispatch,
      sceneConfig.environment.intensity,
      sceneConfig.studioStage,
      handleCreateTurntableAnimation,
      previewMode,
      handleTogglePreviewMode,
    ]
  );

  const handleExportStandaloneHTML = useCallback(async () => {
    const hide = message.loading('正在打包独立交互式 HTML 展示页...', 0);
    try {
      const res = await exportStandaloneHTMLViewer({
        scene3DService,
        projectTitle,
        backgroundColor: sceneConfig.background?.color || '#16181d',
        hotspots,
        bookmarks,
        interactions,
        variants,
      });
      hide();
      if (res.success) message.success(res.message);
      else message.warning(res.message);
    } catch (err) {
      hide();
      message.error(`导出失败: ${err instanceof Error ? err.message : '未知错误'}`);
    }
  }, [
    scene3DService,
    projectTitle,
    sceneConfig.background?.color,
    hotspots,
    bookmarks,
    interactions,
    variants,
    message,
  ]);

  const handleExportGLB = useCallback(async () => {
    const res = await exportSceneToGLTF(scene3DService, projectTitle, true);
    if (res.success) {
      message.success(res.message);
      addHistory({
        actionType: 'export',
        targetType: 'scene',
        targetName: projectTitle,
        description: res.message,
      });
    } else {
      message.warning(res.message);
    }
  }, [scene3DService, projectTitle, message, addHistory]);

  const handleExportGLTF = useCallback(async () => {
    const res = await exportSceneToGLTF(scene3DService, projectTitle, false);
    if (res.success) message.success(res.message);
    else message.warning(res.message);
  }, [scene3DService, projectTitle, message]);

  const handleExportJSON = useCallback(async () => {
    const hide = message.loading('正在打包项目快照与内嵌 3D 模型资产...', 0);
    try {
      const snapshot = await serializePortableSnapshotAsync({
        scene3DService,
        lockedMap: collectLockedMap(),
        sceneConfig,
        lightingConfig,
        cameraConfig,
        postProcessingConfig,
        weatherConfig,
        rendererConfig,
      });
      snapshot.hotspots = hotspots;
      snapshot.bookmarks = bookmarks;
      snapshot.interactions = interactions;
      snapshot.keyframes = keyframeTracks;
      snapshot.variants = variants;
      exportSceneToJSON(snapshot, projectTitle);
      const embeddedCount = Object.keys(snapshot.embeddedAssets || {}).length;
      message.success(
        embeddedCount > 0
          ? `已导出完整可迁移快照 ${projectTitle}.cerebro.json（含 ${embeddedCount} 个内嵌 3D 模型）`
          : `已导出 ${projectTitle}.cerebro.json`
      );
    } catch (err) {
      message.error(`导出快照失败：${err instanceof Error ? err.message : '未知错误'}`);
    } finally {
      hide();
    }
  }, [
    scene3DService,
    collectLockedMap,
    sceneConfig,
    lightingConfig,
    cameraConfig,
    postProcessingConfig,
    weatherConfig,
    rendererConfig,
    hotspots,
    bookmarks,
    interactions,
    keyframeTracks,
    variants,
    projectTitle,
    message,
  ]);

  const handleScreenshot = useCallback(() => {
    const ok = downloadViewportScreenshot(projectTitle);
    if (ok) message.success('已下载当前视口 PNG 渲染图');
    else message.error('未能捕获视口画布');
  }, [projectTitle, message]);

  const handleClearScene = useCallback(() => {
    dispatch(selectNode(null));
    dispatch(clearSceneObjectsOnly());
    scene3DService.clearSceneObjectsOnly();
    setHotspots([]);
    setMeasurePoints([]);
    setInteractions({});
    setActiveInteractionIds({});
    setKeyframeTracks([]);
    setKeyframePlaying(false);
    setVariants([]);
    setActiveVariantId(null);
    clearCommands();
    markDirty();
    addHistory({
      actionType: 'scene',
      targetType: 'scene',
      targetName: projectTitle,
      description: '已清空场景中的所有用户对象',
      logLevel: 'info',
    });
    message.success('场景对象已清空');
  }, [scene3DService, dispatch, clearCommands, markDirty, addHistory, projectTitle, message]);

  /* ---------------- 大纲节点选择与显隐（含光源节点真联动） ---------------- */
  const handleOutlinerSelect = useCallback(
    (nodeId: string, multi?: boolean) => {
      if (nodeId === 'ambient-light' || nodeId === 'directional-light') {
        dispatch(selectNode(null));
        setRightSidebarTab('lighting');
        return;
      }
      if (multi) {
        dispatch(toggleNodeSelection(nodeId));
      } else {
        dispatch(selectNode(nodeId));
      }
    },
    [dispatch]
  );

  const handleNodeVisibilityToggle = useCallback(
    (nodeId: string, visible: boolean) => {
      dispatch(toggleNodeVisibility(nodeId));
      if (nodeId === 'ambient-light') {
        dispatch(setAmbientLight({ enabled: visible }));
        markDirty();
        return;
      }
      if (nodeId === 'directional-light') {
        dispatch(setDirectionalLight({ enabled: visible }));
        markDirty();
        return;
      }
      const rootId = findTopObjectNodeId(nodeId);
      if (rootId) {
        scene3DService.setObjectVisibility(rootId, visible);
      }
      refreshSelectedObjectState();
      markDirty();
    },
    [dispatch, findTopObjectNodeId, scene3DService, refreshSelectedObjectState, markDirty]
  );

  const handleApplyMaterialPreset = useCallback(
    (presetId: string) => {
      const ok = applyMaterialPreset(presetId);
      if (ok) message.success('已应用 PBR 材质预设');
      else message.info('请先在视口或场景大纲中选中一个 3D 对象');
    },
    [applyMaterialPreset, message]
  );

  const handleRealAnimationPlay = useCallback(
    (animationId: string, loop?: boolean) => {
      animationControl.playAnimation(animationId, loop ?? true);
      panelsProps.onAnimationPlay?.(animationId, loop);
    },
    [animationControl, panelsProps]
  );

  const handleRealAnimationPause = useCallback(
    (animationId: string) => {
      animationControl.pauseAnimation(animationId);
      panelsProps.onAnimationPause?.(animationId);
    },
    [animationControl, panelsProps]
  );

  const handleRealAnimationStop = useCallback(
    (animationId: string) => {
      animationControl.stopAnimation(animationId);
      panelsProps.onAnimationStop?.(animationId);
    },
    [animationControl, panelsProps]
  );

  const handleRealProgressChange = useCallback(
    (animationId: string, progress: number) => {
      animationControl.setAnimationProgress(animationId, progress);
      panelsProps.onProgressChange?.(animationId, progress);
    },
    [animationControl, panelsProps]
  );

  const handleRealSpeedChange = useCallback(
    (speed: number) => {
      animationControl.setPlaybackSpeed(speed);
      panelsProps.onSpeedChange?.(speed);
    },
    [animationControl, panelsProps]
  );

  /* ---------------- 全局快捷键（Ctrl+K / Ctrl+Z/Y/D/G/S / Delete / Isolate /） ---------------- */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const inInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      const isMod = event.ctrlKey || event.metaKey;

      if (isMod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((v) => !v);
        return;
      }

      if (isMod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleSaveProject(false);
        return;
      }

      if (inInput) return;

      if (event.key === '/' && !isMod && !event.altKey) {
        event.preventDefault();
        handleToggleIsolate();
        return;
      }

      if (isMod && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        const undone = performUndo();
        if (undone) message.info(`已撤销：${undone.description}`);
        return;
      }

      if (
        (isMod && event.key.toLowerCase() === 'y') ||
        (isMod && event.shiftKey && event.key.toLowerCase() === 'z')
      ) {
        event.preventDefault();
        const redone = performRedo();
        if (redone) message.info(`已重做：${redone.description}`);
        return;
      }

      if (isMod && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        handleDuplicateNode();
        return;
      }

      if (isMod && event.key.toLowerCase() === 'g' && !event.shiftKey) {
        event.preventDefault();
        handleGroupSelected();
        return;
      }

      if (isMod && event.shiftKey && event.key.toLowerCase() === 'g') {
        event.preventDefault();
        handleUngroupNode();
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedNodeIds.length > 1) {
          event.preventDefault();
          handleBatchDelete();
        } else if (selectedNodeId) {
          event.preventDefault();
          handleDeleteNode();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSaveProject,
    handleToggleIsolate,
    performUndo,
    performRedo,
    handleDuplicateNode,
    handleGroupSelected,
    handleUngroupNode,
    handleBatchDelete,
    handleDeleteNode,
    selectedNodeId,
    selectedNodeIds,
    message,
  ]);

  /* ---------------- 视口右键菜单 ---------------- */
  const viewportContextMenu: MenuProps['items'] = useMemo(() => {
    if (hasSelectedObject && selectedNodeId) {
      const node = findNodeById(sceneNodes, selectedNodeId);
      return [
        { key: 'focus', icon: <AimOutlined />, label: '聚焦此对象 (F)', onClick: () => handleFocusNode() },
        { key: 'dup', icon: <CopyOutlined />, label: '复制对象 (Ctrl+D)', onClick: () => handleDuplicateNode() },
        { key: 'ground', icon: <VerticalAlignBottomOutlined />, label: '贴地对齐 (Y=0)', onClick: () => handleAlignSelected('ground-y') },
        {
          key: 'isolate',
          icon: <BorderOuterOutlined />,
          label: isolatedNodeId ? '退出孤立查看 (/)' : '孤立查看此对象 (/)',
          onClick: () => handleToggleIsolate(),
        },
        {
          key: 'lock',
          icon: node?.locked ? <UnlockOutlined /> : <LockOutlined />,
          label: node?.locked ? '解锁对象' : '锁定对象（防误点）',
          onClick: () => handleToggleLock(selectedNodeId),
        },
        {
          key: 'hide',
          icon: <EyeInvisibleOutlined />,
          label: '隐藏对象 (H)',
          onClick: () => handleNodeVisibilityToggle(selectedNodeId, false),
        },
        { type: 'divider' },
        { key: 'del', icon: <DeleteOutlined />, label: '删除对象 (Delete)', danger: true, onClick: () => handleDeleteNode() },
      ];
    }

    return [
      { key: 'cmd', icon: <SearchOutlined />, label: '打开命令面板 (Ctrl+K)', onClick: () => setCommandPaletteOpen(true) },
      { key: 'add-box', icon: <PlusOutlined />, label: '快速添加立方体', onClick: () => handleAddBuiltinObject('box') },
      { key: 'add-sphere', icon: <PlusOutlined />, label: '快速添加球体', onClick: () => handleAddBuiltinObject('sphere') },
      { type: 'divider' },
      { key: 'reset-cam', icon: <HomeOutlined />, label: '重置视角 (Home)', onClick: () => cameraControlRef.current?.resetCamera() },
    ];
  }, [
    hasSelectedObject,
    selectedNodeId,
    sceneNodes,
    isolatedNodeId,
    findNodeById,
    handleFocusNode,
    handleDuplicateNode,
    handleAlignSelected,
    handleToggleIsolate,
    handleToggleLock,
    handleNodeVisibilityToggle,
    handleDeleteNode,
    handleAddBuiltinObject,
  ]);

  /* ---------------- 全局命令面板列表 (Ctrl+K) ---------------- */
  const commandItems: CommandPaletteItem[] = useMemo(() => {
    const items: CommandPaletteItem[] = [];

    // 1. 创建基础几何与组合道具
    [...PRIMITIVE_ASSETS, ...ASSEMBLY_ASSETS].forEach((asset) => {
      items.push({
        id: `add_${asset.kind}`,
        title: `添加 ${asset.name}`,
        subtitle: asset.description,
        group: '创建对象',
        keywords: `add create primitive ${asset.kind} ${asset.name}`,
        run: () => handleAddBuiltinObject(asset.kind),
      });
    });

    // 1.5 3D 立体文字、SVG Logo 与独立可拖拽光源
    items.push(
      {
        id: 'create_3d_text',
        title: '创建 3D 立体倒角文字...',
        subtitle: '支持中文/英文离线挤出与倒角',
        group: '创建对象',
        keywords: 'text 3d font extrude 文字 立体字',
        run: () => setTextModalOpen(true),
      },
      {
        id: 'create_svg_logo',
        title: '创建 SVG Logo 矢量挤出...',
        subtitle: '上传或粘贴 SVG 自动倒角成 3D',
        group: '创建对象',
        keywords: 'svg logo vector extrude 矢量 徽标',
        run: () => setSvgModalOpen(true),
      },
      ...SCENE_LIGHT_ASSETS.map((l) => ({
        id: `create_light_${l.kind}`,
        title: `添加独立光源：${l.name}`,
        subtitle: l.description,
        group: '创建对象' as const,
        keywords: `light point spot directional softbox 灯光 光源 ${l.name}`,
        run: () => handleAddSceneLight(l.kind),
      }))
    );

    // 2. 着色模式
    (
      [
        ['pbr', 'PBR 实景模式'],
        ['clay', '纯白素模模式 (Clay)'],
        ['wireframe', '全局拓扑线框模式'],
        ['normals', '法线视图检视模式'],
        ['uv', 'UV 棋盘格检查模式'],
      ] as [ShadingMode, string][]
    ).forEach(([mode, label]) => {
      items.push({
        id: `shading_${mode}`,
        title: `切换着色：${label}`,
        group: '环境与着色',
        keywords: `shading render ${mode} ${label}`,
        run: () => setShadingMode(mode),
      });
    });

    // 3. HDRI 预设
    HDRI_PRESETS.forEach((p) => {
      items.push({
        id: `hdri_${p.id}`,
        title: `环境反射：${p.name}`,
        subtitle: p.subtitle,
        group: '环境与着色',
        keywords: `hdri ibl env lighting ${p.id} ${p.name}`,
        run: () =>
          dispatch(
            updateSceneConfig({
              environment: {
                type: 'preset',
                preset: p.id as HdriPresetId,
                intensity: sceneConfig.environment.intensity ?? 1,
              },
            })
          ),
      });
    });

    // 4. PBR 材质预设与离线程序化纹理
    MATERIAL_PRESETS.forEach((mat) => {
      items.push({
        id: `mat_${mat.id}`,
        title: `应用材质：${mat.name}`,
        subtitle: `金属度 ${mat.metalness} · 粗糙度 ${mat.roughness}`,
        group: 'PBR 材质',
        keywords: `material pbr ${mat.id} ${mat.name}`,
        run: () => handleApplyMaterialPreset(mat.id),
      });
    });

    PROCEDURAL_TEXTURE_PRESETS.forEach((pt) => {
      items.push({
        id: `ptex_${pt.id}`,
        title: `程序化纹理：${pt.name}`,
        subtitle: pt.description,
        group: 'PBR 材质',
        keywords: `texture procedural pbr ${pt.id} ${pt.name}`,
        run: () => panelsProps.onApplyProceduralTexture?.(pt.id as ProceduralTextureId),
      });
    });

    // 5. 视口专业工具
    items.push(
      {
        id: 'tool_ai_copilot',
        title: '打开 AI 自然语言场景助手...',
        subtitle: '自然语言一键创建模型、调整材质灯光与交互',
        group: '视口工具',
        keywords: 'ai copilot prompt chat 智能 助手 自然语言',
        run: () => setAiCopilotOpen(true),
      },
      {
        id: 'tool_modeling',
        title: '高级建模：线性/环形阵列、随机散布与布尔运算 (CSG)...',
        group: '视口工具',
        keywords: 'array radial scatter csg boolean union subtract 阵列 散布 布尔 挖孔',
        run: () => handleOpenModelingTools(),
      },
      {
        id: 'tool_diagnostics',
        title: '场景资产性能体检与一键轻量化优化...',
        group: '视口工具',
        keywords: 'optimize diagnostics performance audit 体检 优化 面数',
        run: () => handleOpenDiagnostics(),
      },
      {
        id: 'tool_add_keyframe',
        title: '在当前时间轴为选中对象打关键帧',
        group: '视口工具',
        keywords: 'keyframe timeline animation 关键帧 时间轴',
        run: () => {
          setBottomPanelType('animation');
          setBottomPanelCollapsed(false);
          handleAddKeyframe();
        },
      },
      {
        id: 'tool_measure',
        title: '开启 / 关闭 空间两点测距标尺',
        group: '视口工具',
        keywords: 'measure ruler distance 测距 标尺',
        run: () => setInteractionMode((m) => (m === 'measure' ? 'normal' : 'measure')),
      },
      {
        id: 'tool_annotate',
        title: '开启 / 关闭 3D 热点标注模式',
        group: '视口工具',
        keywords: 'hotspot annotation pin 热点 标注',
        run: () => setInteractionMode((m) => (m === 'annotate' ? 'normal' : 'annotate')),
      },
      {
        id: 'tool_light_helper',
        title: '显示 / 隐藏 3D 灯光辅助器',
        group: '视口工具',
        keywords: 'light helper 灯光 辅助器',
        run: () =>
          dispatch(
            updateSceneConfig({
              helpers: {
                ...sceneConfig.helpers,
                lightHelper: !sceneConfig.helpers.lightHelper,
              },
            })
          ),
      },
      {
        id: 'tool_isolate',
        title: '孤立查看当前选中对象',
        group: '视口工具',
        shortcut: '/',
        keywords: 'isolate focus 孤立',
        run: () => handleToggleIsolate(),
      },
      {
        id: 'tool_preview_mode',
        title: previewMode ? '退出交互预览模式' : '进入无代码交互预览模式',
        group: '视口工具',
        keywords: 'preview interactive states events 预览 交互',
        run: () => handleTogglePreviewMode(),
      },
      {
        id: 'tool_reflective_floor',
        title: '开启 / 关闭 棚拍镜面反射展台',
        group: '环境与着色',
        keywords: 'reflector mirror floor stage 镜面 反射 展台',
        run: () =>
          dispatch(
            updateSceneConfig({
              studioStage: {
                contactShadows: sceneConfig.studioStage?.contactShadows ?? true,
                shadowOpacity: sceneConfig.studioStage?.shadowOpacity ?? 0.52,
                shadowBlur: sceneConfig.studioStage?.shadowBlur ?? 2.2,
                reflectiveFloor: !(sceneConfig.studioStage?.reflectiveFloor ?? false),
                reflectorMirror: sceneConfig.studioStage?.reflectorMirror ?? 0.48,
                reflectorRoughness: sceneConfig.studioStage?.reflectorRoughness ?? 0.35,
                reflectorColor: sceneConfig.studioStage?.reflectorColor || '#171a21',
              },
            })
          ),
      },
      {
        id: 'tool_clean',
        title: '切换纯净预览模式',
        group: '视口工具',
        keywords: 'preview clean 预览',
        run: () => setCleanMode((v) => !v),
      },
      {
        id: 'tool_turntable_anim',
        title: '为选中对象添加 360° 旋转展示动画',
        group: '视口工具',
        keywords: 'animation turntable rotate 动画 旋转',
        run: () => handleCreateTurntableAnimation(),
      }
    );

    // 6. 保存与交付导出
    items.push(
      {
        id: 'act_save',
        title: '保存项目快照与封面到本地',
        group: '保存与导出',
        shortcut: 'Ctrl+S',
        keywords: 'save 保存',
        run: () => handleSaveProject(false),
      },
      {
        id: 'act_html',
        title: '导出独立可分享交互展示网页 (.html)',
        group: '保存与导出',
        keywords: 'export html viewer share 网页',
        run: () => handleExportStandaloneHTML(),
      },
      {
        id: 'act_r3f',
        title: '导出 React Three Fiber 代码 (.tsx)',
        group: '保存与导出',
        keywords: 'export react r3f code tsx 代码',
        run: () => handleExportR3FCode(),
      },
      {
        id: 'act_usdz',
        title: '导出 AR 实景模型 (.usdz · iOS Quick Look)',
        group: '保存与导出',
        keywords: 'export ar usdz ios quicklook 增强现实',
        run: () => handleExportUSDZ(),
      },
      {
        id: 'act_tpng',
        title: '导出透明底高清渲染图 1x (.png)',
        group: '保存与导出',
        keywords: 'export transparent png render 透明',
        run: () => handleExportTransparentPNG(1),
      },
      {
        id: 'act_tpng_2x',
        title: '导出透明底超清渲染图 2x (.png)',
        group: '保存与导出',
        keywords: 'export transparent png 2x hd 透明 超清',
        run: () => handleExportTransparentPNG(2),
      },
      {
        id: 'act_tpng_4x',
        title: '导出透明底 4K 超分渲染图 4x (.png)',
        group: '保存与导出',
        keywords: 'export transparent png 4x 4k 透明 超分',
        run: () => handleExportTransparentPNG(4),
      },
      {
        id: 'act_video',
        title: '录制 360° 转盘展示视频 (.webm)',
        group: '保存与导出',
        keywords: 'record video webm 360 视频 录制',
        run: () => handleRecord360Video(),
      },
      {
        id: 'act_glb',
        title: '导出标准 GLB 3D 模型',
        group: '保存与导出',
        keywords: 'export glb gltf 模型',
        run: () => handleExportGLB(),
      }
    );

    return items;
  }, [
    handleAddBuiltinObject,
    handleAddSceneLight,
    dispatch,
    sceneConfig.environment.intensity,
    sceneConfig.helpers,
    sceneConfig.studioStage,
    previewMode,
    handleTogglePreviewMode,
    handleApplyMaterialPreset,
    handleToggleIsolate,
    handleCreateTurntableAnimation,
    handleSaveProject,
    handleExportStandaloneHTML,
    handleExportR3FCode,
    handleExportUSDZ,
    handleExportTransparentPNG,
    handleRecord360Video,
    handleExportGLB,
    handleOpenModelingTools,
    handleOpenDiagnostics,
    handleAddKeyframe,
    panelsProps,
  ]);

  const enhancedPanelsProps = {
    ...panelsProps,
    onApplyMaterialPreset: handleApplyMaterialPreset,
    onAnimationPlay: handleRealAnimationPlay,
    onAnimationPause: handleRealAnimationPause,
    onAnimationStop: handleRealAnimationStop,
    onProgressChange: handleRealProgressChange,
    onSpeedChange: handleRealSpeedChange,
    interactionConfig: selectedRootObjectId ? interactions[selectedRootObjectId] : undefined,
    onInteractionChange: handleInteractionChange,
    onEnterPreviewMode: () => {
      if (!previewMode) handleTogglePreviewMode();
    },
    sceneLightKind: selectedObject3D?.userData?.isSceneLight
      ? (selectedObject3D.userData.lightKind as SceneLightKind)
      : null,
    sceneLightParams: selectedObject3D?.userData?.isSceneLight
      ? (selectedObject3D.userData.lightParams as SceneLightParams)
      : null,
    onSceneLightParamsChange: handleSceneLightParamsChange,
    variants,
    activeVariantId,
    onCaptureVariant: handleCaptureVariant,
    onApplyVariant: handleApplyVariant,
    onDeleteVariant: handleDeleteVariant,
  };

  const effectiveBottomHeight = bottomPanelCollapsed
    ? COLLAPSED_BOTTOM_HEIGHT
    : bottomPanelHeight;

  const isolatedNodeName = isolatedNodeId
    ? findNodeById(sceneNodes, isolatedNodeId)?.name || isolatedNodeId
    : null;

  // 全屏画布 + 四周悬浮岛安全区动态计算（随左右/底部折叠、窄屏预览与纯净模式自动避让）
  const showSideIslands = !cleanMode && !previewMode && !isNarrowViewport;
  const hudTopPx = 64;
  const hudLeftPx = !showSideIslands ? 14 : leftSidebarCollapsed ? 58 : 264;
  const hudRightPx = !showSideIslands ? 14 : rightSidebarCollapsed ? 60 : 328;
  const hudBottomPx = !showSideIslands ? 14 : effectiveBottomHeight + 20;

  const hudCssVars = {
    '--hud-top': `${hudTopPx}px`,
    '--hud-left': `${hudLeftPx}px`,
    '--hud-right': `${hudRightPx}px`,
    '--hud-bottom': `${hudBottomPx}px`,
  } as React.CSSProperties;

  const gizmoRightMargin = isNarrowViewport
    ? 48
    : !showSideIslands
    ? 56
    : rightSidebarCollapsed
    ? 96
    : 364;
  const gizmoTopMargin = isNarrowViewport ? 142 : 104;

  return (
    <div className="project-page" style={hudCssVars}>
      {/* Layer 0：恒定全屏 3D 渲染画布（拖拽底部抽屉或折叠左右栏对 3D 视口零干扰、零重绘） */}
      <div className="editor-fullscreen-canvas">
        <Canvas3D
          width="100%"
          height="100%"
          backgroundColor={sceneConfig.background?.color || '#16181d'}
          cleanMode={cleanMode}
          scene3DService={scene3DService}
          cameraControlRef={cameraControlRef}
          onTransformChange={refreshSelectedObjectState}
          onTransformCommit={handleViewportTransformCommit}
          onFocusSelected={() => handleFocusNode()}
          shadingMode={shadingMode}
          onShadingModeChange={setShadingMode}
          interactionMode={interactionMode}
          onInteractionModeChange={(mode) => {
            setInteractionMode(mode);
            if (mode !== 'measure') setMeasurePoints([]);
          }}
          bookmarks={bookmarks}
          onSaveBookmark={handleSaveBookmark}
          onSelectBookmark={handleSelectBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          onPlayBookmarkTour={handlePlayBookmarkTour}
          hotspots={hotspots}
          activeHotspotId={activeHotspotId}
          onSelectHotspot={handleSelectHotspot}
          onDeleteHotspot={handleDeleteHotspot}
          onSurfacePick={handleSurfacePick}
          measurePoints={measurePoints}
          onClearMeasure={() => setMeasurePoints([])}
          isolatedNodeName={isolatedNodeName}
          onExitIsolate={() => dispatch(setIsolatedNode(null))}
          recordingProgress={recordingProgress}
          exportRef={viewportExportRef}
          onDropFiles={handleCanvasDropFiles}
          viewportContextMenu={viewportContextMenu}
          previewMode={previewMode}
          onExitPreviewMode={handleTogglePreviewMode}
          interactions={interactions}
          activeInteractionIds={activeInteractionIds}
          onPreviewClick={handlePreviewClick}
          onPreviewHover={handlePreviewHover}
          keyframeTracks={keyframeTracks}
          keyframeTime={keyframeTime}
          keyframeDuration={keyframeDuration}
          keyframePlaying={keyframePlaying}
          onKeyframeTimeTick={setKeyframeTime}
          gizmoRightMargin={gizmoRightMargin}
          gizmoTopMargin={gizmoTopMargin}
        />
      </div>

      {/* 空白场景 V1 首次使用主流程引导条（可一键导入/添加或关闭） */}
      {showOnboardingGuide && showSideIslands && scene3DService.getAllObjects().size === 0 && (
        <div className="editor-onboarding-bar">
          <span className="onboarding-step">① 导入模型或添加几何</span>
          <span className="onboarding-arrow">→</span>
          <span className="onboarding-step">② 右侧调布光与材质</span>
          <span className="onboarding-arrow">→</span>
          <span className="onboarding-step">③ Ctrl+S 保存</span>
          <span className="onboarding-arrow">→</span>
          <span className="onboarding-step">④ 导出交付</span>
          <div className="onboarding-actions">
            <Button
              size="small"
              type="primary"
              onClick={() => {
                setShowOnboardingGuide(false);
                setImportPanelVisible(true);
              }}
            >
              导入 3D 模型
            </Button>
            <Button
              size="small"
              onClick={() => {
                setShowOnboardingGuide(false);
                setBottomPanelCollapsed(false);
                setBottomPanelType('assets');
              }}
            >
              打开资产库
            </Button>
            <button
              type="button"
              className="onboarding-close"
              onClick={() => setShowOnboardingGuide(false)}
              aria-label="关闭引导"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 窄屏（< 768px）清晰预览提示条 + 一键 AR 实景直唤入口 */}
      {isNarrowViewport && (
        <div className="editor-mobile-preview-pill">
          <span>窄屏预览 · 单指旋转 / 双指缩放（完整编辑请用桌面端）</span>
          <button
            type="button"
            className="mobile-ar-btn"
            onClick={handleExportUSDZ}
          >
            AR 实景
          </button>
        </div>
      )}

      {/* 浮岛 1：顶部悬浮工具栏 */}
      <div className="hud-island hud-island-top">
        <Toolbar
          projectTitle={projectTitle}
          onTitleChange={(val) => {
            setProjectTitle(val);
            markDirty();
          }}
          onBackHome={handleBackHome}
          isDirty={isDirty}
          lastSavedText={lastSavedText}
          hasSelection={hasSelectedObject}
          canUndo={canUndo}
          canRedo={canRedo}
          cleanMode={cleanMode}
          onToggleCleanMode={() => setCleanMode((v) => !v)}
          previewMode={previewMode}
          onTogglePreviewMode={handleTogglePreviewMode}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenAiCopilot={() => setAiCopilotOpen(true)}
          onOpenModelingTools={handleOpenModelingTools}
          onOpenDiagnostics={handleOpenDiagnostics}
          onAddBuiltinObject={handleAddBuiltinObject}
          onOpenTextModal={() => setTextModalOpen(true)}
          onOpenSVGModal={() => setSvgModalOpen(true)}
          onAddSceneLight={handleAddSceneLight}
          onOpenImport={() => setImportPanelVisible(true)}
          onUndo={() => {
            const cmd = performUndo();
            if (cmd) message.info(`已撤销：${cmd.description}`);
          }}
          onRedo={() => {
            const cmd = performRedo();
            if (cmd) message.info(`已重做：${cmd.description}`);
          }}
          onDuplicate={() => handleDuplicateNode()}
          onDelete={() =>
            selectedNodeIds.length > 1 ? handleBatchDelete() : handleDeleteNode()
          }
          onClearScene={handleClearScene}
          onSave={() => handleSaveProject(false)}
          onScreenshot={handleScreenshot}
          onExportTransparentPNG={handleExportTransparentPNG}
          onRecord360Video={handleRecord360Video}
          onExportStandaloneHTML={handleExportStandaloneHTML}
          onExportR3FCode={handleExportR3FCode}
          onExportUSDZ={handleExportUSDZ}
          onExportGLB={handleExportGLB}
          onExportGLTF={handleExportGLTF}
          onExportJSON={handleExportJSON}
        />
      </div>

      {/* 浮岛 2：左侧悬浮场景大纲（可一键收起） */}
      {showSideIslands && (
        <div className={`hud-island hud-island-left ${leftSidebarCollapsed ? 'is-collapsed' : ''}`}>
          {leftSidebarCollapsed ? (
            <Tooltip title="展开场景大纲" placement="right">
              <button
                type="button"
                className="left-island-expand-btn"
                onClick={() => setLeftSidebarCollapsed(false)}
                aria-label="展开场景大纲"
              >
                <MenuUnfoldOutlined />
              </button>
            </Tooltip>
          ) : (
            <SceneTree
              sceneData={sceneNodes}
              selectedNodeId={selectedNodeId || ''}
              selectedNodeIds={selectedNodeIds}
              isolatedNodeId={isolatedNodeId}
              onNodeSelect={handleOutlinerSelect}
              onNodeVisibilityChange={handleNodeVisibilityToggle}
              onNodeLockToggle={handleToggleLock}
              onNodeIsolateToggle={handleToggleIsolate}
              onNodeFocus={handleFocusNode}
              onNodeDuplicate={handleDuplicateNode}
              onNodeDelete={handleDeleteNode}
              onNodeRename={handleRenameNode}
              onAddBuiltinObject={handleAddBuiltinObject}
              onNodeDrop={handleNodeDrop}
              onGroupSelected={handleGroupSelected}
              onUngroupNode={handleUngroupNode}
              onAlignSelected={handleAlignSelected}
              onBatchDelete={handleBatchDelete}
              onCollapsePanel={() => setLeftSidebarCollapsed(true)}
            />
          )}
        </div>
      )}

      {/* 浮岛 3：底部悬浮抽屉（居中悬浮在左右栏之间，拖拽调整高度绝不触发 3D 画布重绘） */}
      {showSideIslands && (
        <div className="hud-island hud-island-bottom">
          <ResizablePanel
            initialHeight={effectiveBottomHeight}
            minHeight={COLLAPSED_BOTTOM_HEIGHT}
            maxHeight={360}
            position="bottom"
            onHeightChange={(h) => {
              if (h <= COLLAPSED_BOTTOM_HEIGHT + 8) {
                setBottomPanelCollapsed(true);
              } else {
                setBottomPanelCollapsed(false);
                setBottomPanelHeight(h);
              }
            }}
          >
            <BottomPanel
              defaultActiveType={bottomPanelType}
              onTypeChange={setBottomPanelType}
              height={effectiveBottomHeight}
              isCollapsed={bottomPanelCollapsed}
              onToggleCollapse={() => setBottomPanelCollapsed((v) => !v)}
              logs={logs}
              hasSelectedObject={hasSelectedObject}
              onAddBuiltinObject={handleAddBuiltinObject}
              onApplyMaterialPreset={handleApplyMaterialPreset}
              onOpenImport={() => setImportPanelVisible(true)}
              onOpenTextModal={() => setTextModalOpen(true)}
              onOpenSVGModal={() => setSvgModalOpen(true)}
              onAddBuiltinSVG={handleAddBuiltinSVG}
              onAddSceneLight={handleAddSceneLight}
              animations={panelsProps.animationState?.animations || []}
              selectedAnimationId={panelsProps.animationState?.selectedAnimationId}
              playbackSpeed={panelsProps.animationState?.playbackConfig?.playbackSpeed || 1}
              onSelectAnimation={panelsProps.onAnimationSelect}
              onAnimationPlay={handleRealAnimationPlay}
              onAnimationPause={handleRealAnimationPause}
              onAnimationStop={handleRealAnimationStop}
              onAnimationDelete={panelsProps.onAnimationDelete}
              onProgressChange={handleRealProgressChange}
              onSpeedChange={handleRealSpeedChange}
              onCreateTurntableAnimation={handleCreateTurntableAnimation}
              onClearLogs={() => dispatch(clearLogs())}
              keyframeTracks={keyframeTracks}
              keyframeTime={keyframeTime}
              keyframeDuration={keyframeDuration}
              keyframePlaying={keyframePlaying}
              onKeyframeTimeChange={(t) => {
                setKeyframePlaying(false);
                setKeyframeTime(t);
              }}
              onKeyframeDurationChange={setKeyframeDuration}
              onKeyframePlayToggle={() => setKeyframePlaying((p) => !p)}
              onKeyframeStop={() => {
                setKeyframePlaying(false);
                setKeyframeTime(0);
              }}
              onAddKeyframe={handleAddKeyframe}
              onDeleteKeyframe={handleDeleteKeyframe}
              onUpdateKeyframe={handleUpdateKeyframe}
              onRecaptureKeyframe={handleRecaptureKeyframe}
              onKeyframeEasingChange={handleKeyframeEasingChange}
            />
          </ResizablePanel>
        </div>
      )}

      {/* 浮岛 4：右侧悬浮上下文检查器 */}
      {showSideIslands && (
        <div className="hud-island hud-island-right">
          <RightSidebar
            activeTab={rightSidebarTab}
            onTabChange={setRightSidebarTab}
            visible={true}
            width={308}
            collapsible={true}
            defaultCollapsed={false}
            onCollapseChange={setRightSidebarCollapsed}
            panelsProps={enhancedPanelsProps}
          />
        </div>
      )}

      <ImportPanel
        visible={importPanelVisible}
        onClose={() => setImportPanelVisible(false)}
        onImportSuccess={handleImportSuccess}
        onImportError={handleImportError}
      />

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        items={commandItems}
      />

      <AiCopilotModal
        open={aiCopilotOpen}
        onClose={() => setAiCopilotOpen(false)}
        onExecuteActions={handleExecuteAiActions}
      />

      {/* 高级建模工具弹窗：阵列/散布 & 布尔运算 (CSG) */}
      <Modal
        title="高级 3D 建模工具（阵列 / 散布 / 布尔运算）"
        open={modelingModalOpen}
        onCancel={() => setModelingModalOpen(false)}
        onOk={() => (modelingTab === 'array' ? handleRunArrayOrScatter() : handleRunCSGBoolean())}
        okText={modelingTab === 'array' ? '批量生成副本' : '执行布尔运算'}
        cancelText="取消"
        width={480}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
          <Segmented
            block
            value={modelingTab}
            onChange={(v) => setModelingTab(v as 'array' | 'csg')}
            options={[
              { label: '阵列复制与随机散布', value: 'array' },
              { label: '布尔运算 CSG（并集 / 挖孔 / 交集）', value: 'csg' },
            ]}
          />

          {modelingTab === 'array' ? (
            <>
              <div style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>
                当前源对象：{selectedObject3D?.name || '未选中（请先选中一个 3D 对象）'}
              </div>
              <Segmented
                size="small"
                block
                value={arrayMode}
                onChange={(v) => setArrayMode(v as 'linear' | 'radial' | 'scatter')}
                options={[
                  { label: '线性阵列', value: 'linear' },
                  { label: '环形阵列', value: 'radial' },
                  { label: '随机散布', value: 'scatter' },
                ]}
              />
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>副本数量</span>
                  <span className="tabular-nums">{arrayCount} 个</span>
                </div>
                <Slider min={1} max={36} value={arrayCount} onChange={setArrayCount} />
              </div>
              {arrayMode === 'linear' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                      X 间距 (m)
                    </div>
                    <InputNumber
                      size="small"
                      step={0.2}
                      value={arraySpacingX}
                      onChange={(v) => setArraySpacingX(typeof v === 'number' ? v : 1.8)}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                      Z 间距 (m)
                    </div>
                    <InputNumber
                      size="small"
                      step={0.2}
                      value={arraySpacingZ}
                      onChange={(v) => setArraySpacingZ(typeof v === 'number' ? v : 0)}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>{arrayMode === 'radial' ? '圆环半径' : '散布范围半径'}</span>
                    <span className="tabular-nums">{arrayRadius.toFixed(1)} m</span>
                  </div>
                  <Slider min={0.8} max={12} step={0.2} value={arrayRadius} onChange={setArrayRadius} />
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: 11, color: 'var(--studio-text-muted)' }}>
                提示：让两个基础几何体在空间中产生重叠后执行布尔运算，可直接在浏览器中完成挖孔、切槽或融合建模。
              </div>
              <Segmented
                size="small"
                block
                value={csgOp}
                onChange={(v) => setCsgOp(v as CSGOperation)}
                options={[
                  { label: '差集挖孔 (A - B)', value: 'subtract' },
                  { label: '并集融合 (A ∪ B)', value: 'union' },
                  { label: '交集提取 (A ∩ B)', value: 'intersect' },
                ]}
              />
              <div>
                <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                  主体对象 A
                </div>
                <Select
                  size="small"
                  style={{ width: '100%' }}
                  value={csgTargetA || undefined}
                  onChange={setCsgTargetA}
                  placeholder="选择主体对象 A"
                  options={meshObjectList.map((m) => ({ value: m.id, label: m.name }))}
                />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                  运算/切割对象 B
                </div>
                <Select
                  size="small"
                  style={{ width: '100%' }}
                  value={csgTargetB || undefined}
                  onChange={setCsgTargetB}
                  placeholder="选择切割对象 B"
                  options={meshObjectList.map((m) => ({ value: m.id, label: m.name }))}
                />
              </div>
              <Checkbox checked={csgHideSources} onChange={(e) => setCsgHideSources(e.target.checked)}>
                运算完成后自动隐藏原始对象 A 与 B
              </Checkbox>
            </>
          )}
        </div>
      </Modal>

      {/* 场景资产性能体检与轻量化优化弹窗 */}
      <Modal
        title="3D 场景资产性能体检与轻量化优化"
        open={diagnosticsModalOpen}
        onCancel={() => setDiagnosticsModalOpen(false)}
        width={540}
        footer={[
          <Button key="close" onClick={() => setDiagnosticsModalOpen(false)}>
            关闭
          </Button>,
          <Button key="opt" type="primary" onClick={handleRunOptimize}>
            执行一键轻量化优化
          </Button>,
        ]}
      >
        {diagnosticsReport && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 6,
                background: 'var(--studio-bg-surface)',
                border: '1px solid var(--studio-border-subtle)',
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>WebGL 综合性能评级</div>
                <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }} className="tabular-nums">
                  {diagnosticsReport.score} 分
                </div>
              </div>
              <Tag
                color={
                  diagnosticsReport.grade === 'A'
                    ? 'green'
                    : diagnosticsReport.grade === 'B'
                    ? 'blue'
                    : diagnosticsReport.grade === 'C'
                    ? 'orange'
                    : 'red'
                }
                style={{ fontSize: 20, padding: '6px 14px', fontWeight: 700, marginRight: 0 }}
              >
                {diagnosticsReport.grade} 级
              </Tag>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 8,
                fontSize: 12,
              }}
            >
              <div style={{ padding: 8, borderRadius: 5, background: 'var(--studio-bg-surface)' }}>
                <div style={{ fontSize: 11, color: 'var(--studio-text-muted)' }}>三角面数</div>
                <div style={{ fontWeight: 600 }} className="tabular-nums">
                  {diagnosticsReport.totalTriangles.toLocaleString()}
                </div>
              </div>
              <div style={{ padding: 8, borderRadius: 5, background: 'var(--studio-bg-surface)' }}>
                <div style={{ fontSize: 11, color: 'var(--studio-text-muted)' }}>估算 Draw Calls</div>
                <div style={{ fontWeight: 600 }} className="tabular-nums">
                  {diagnosticsReport.meshCount}
                </div>
              </div>
              <div style={{ padding: 8, borderRadius: 5, background: 'var(--studio-bg-surface)' }}>
                <div style={{ fontSize: 11, color: 'var(--studio-text-muted)' }}>唯一材质 / 冗余</div>
                <div style={{ fontWeight: 600 }} className="tabular-nums">
                  {diagnosticsReport.uniqueMaterialCount} / {diagnosticsReport.duplicateMaterialCount}
                </div>
              </div>
            </div>

            {diagnosticsReport.issues.length === 0 ? (
              <div style={{ fontSize: 12, color: '#4ade80', padding: '6px 2px' }}>
                ✓ 场景资产结构非常健康，未发现高面数、材质冗余或法线缺失问题。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 170, overflowY: 'auto' }}>
                {diagnosticsReport.issues.map((iss) => (
                  <div
                    key={iss.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 5,
                      background: 'var(--studio-bg-surface)',
                      borderLeft: `3px solid ${
                        iss.severity === 'error'
                          ? '#ef4444'
                          : iss.severity === 'warning'
                          ? '#f59e0b'
                          : '#3b82f6'
                      }`,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{iss.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--studio-text-muted)', marginTop: 2 }}>
                      {iss.detail}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                paddingTop: 8,
                borderTop: '1px solid var(--studio-border-subtle)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600 }}>一键优化项：</div>
              <Checkbox checked={optNormals} onChange={(e) => setOptNormals(e.target.checked)}>
                自动重算全部网格法线与包围盒（修复光照发黑）
              </Checkbox>
              <Checkbox checked={optMergeMats} onChange={(e) => setOptMergeMats(e.target.checked)}>
                合并相同参数的重复材质实例（降低着色器显存切换）
              </Checkbox>
              <Checkbox checked={optGround} onChange={(e) => setOptGround(e.target.checked)}>
                将所有离地悬空模型自动贴地对齐至 Y = 0
              </Checkbox>
            </div>
          </div>
        )}
      </Modal>

      {/* 添加 3D 热点标注弹窗 */}
      <Modal
        title="添加 3D 热点标注"
        open={Boolean(pendingHotspotPoint)}
        onCancel={() => setPendingHotspotPoint(null)}
        onOk={handleConfirmHotspot}
        okText="放置热点"
        cancelText="取消"
        width={400}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
              热点标题
            </div>
            <Input
              value={hotspotTitleInput}
              onChange={(e) => setHotspotTitleInput(e.target.value)}
              onPressEnter={handleConfirmHotspot}
              placeholder="例如：金属表面工艺细节"
              autoFocus
            />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
              说明文案（可选）
            </div>
            <Input.TextArea
              rows={3}
              value={hotspotDescInput}
              onChange={(e) => setHotspotDescInput(e.target.value)}
              placeholder="点击热点时将在 3D 视口弹出此说明，并同步导出到独立展示网页"
            />
          </div>
        </div>
      </Modal>

      {/* 3D 立体文字倒角挤出弹窗 */}
      <Modal
        title="创建 3D 立体文字（支持中英文倒角挤出）"
        open={textModalOpen}
        onCancel={() => setTextModalOpen(false)}
        onOk={handleCreate3DText}
        okText="生成 3D 文字"
        cancelText="取消"
        width={440}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
              文字内容（支持中文、英文、数字及多行）
            </div>
            <Input.TextArea
              rows={2}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="例如：Cerebro 3D 或 星辰设计"
              autoFocus
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>字重</span>
            <Segmented
              size="small"
              value={textWeight}
              onChange={(v) => setTextWeight(v as 'bold' | 'normal')}
              options={[
                { label: '粗体展示', value: 'bold' },
                { label: '常规体', value: 'normal' },
              ]}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--studio-text-secondary)' }}>
              <span>挤出厚度</span>
              <span className="tabular-nums">{textDepth.toFixed(2)}</span>
            </div>
            <Slider min={0.08} max={1.0} step={0.04} value={textDepth} onChange={setTextDepth} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>启用边缘立体倒角 (Bevel)</span>
            <Switch size="small" checked={textBevel} onChange={setTextBevel} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>初始表面色</span>
            <ColorPicker value={textColor} showText onChange={(c) => setTextColor(c.toHexString())} />
          </div>
        </div>
      </Modal>

      {/* SVG Logo 矢量挤出弹窗 */}
      <Modal
        title="SVG Logo 矢量倒角挤出"
        open={svgModalOpen}
        onCancel={() => setSvgModalOpen(false)}
        onOk={handleCreateSVG}
        okText="挤出为 3D 模型"
        cancelText="取消"
        width={520}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <Upload
              accept=".svg,image/svg+xml"
              showUploadList={false}
              beforeUpload={(file) => {
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const content = String(ev.target?.result || '');
                  setSvgMarkupInput(content);
                  setSvgNameInput(file.name.replace(/\.svg$/i, ''));
                };
                reader.readAsText(file);
                return false;
              }}
            >
              <Button size="small" icon={<UploadOutlined />}>
                上传本地 .svg 文件
              </Button>
            </Upload>
            {BUILTIN_SVG_PRESETS.map((p) => (
              <Button
                key={p.id}
                size="small"
                onClick={() => {
                  setSvgMarkupInput(p.svg);
                  setSvgNameInput(p.name);
                }}
              >
                {p.name}
              </Button>
            ))}
          </div>

          <Input
            size="small"
            value={svgNameInput}
            onChange={(e) => setSvgNameInput(e.target.value)}
            placeholder="模型名称"
          />

          <Input.TextArea
            rows={5}
            value={svgMarkupInput}
            onChange={(e) => setSvgMarkupInput(e.target.value)}
            placeholder="粘贴 <svg>...</svg> 矢量源码，或点击上方上传本地 .svg 文件"
            style={{ fontFamily: 'monospace', fontSize: 11 }}
          />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--studio-text-secondary)' }}>
              <span>挤出厚度</span>
              <span className="tabular-nums">{svgDepth.toFixed(2)}</span>
            </div>
            <Slider min={0.05} max={1.0} step={0.05} value={svgDepth} onChange={setSvgDepth} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>边缘倒角 (Bevel)</span>
            <Switch size="small" checked={svgBevel} onChange={setSvgBevel} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>覆盖统一颜色（默认保留 SVG 原色）</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Switch size="small" checked={svgUseOverrideColor} onChange={setSvgUseOverrideColor} />
              {svgUseOverrideColor && (
                <ColorPicker
                  size="small"
                  value={svgOverrideColor}
                  onChange={(c) => setSvgOverrideColor(c.toHexString())}
                />
              )}
            </div>
          </div>
        </div>
      </Modal>

      {/* React Three Fiber (.tsx) 场景脚手架代码预览弹窗 */}
      <Modal
        title="React Three Fiber (.tsx) 场景脚手架代码"
        open={r3fModalOpen}
        onCancel={() => setR3fModalOpen(false)}
        width={680}
        footer={[
          <Button key="close" onClick={() => setR3fModalOpen(false)}>
            关闭
          </Button>,
          <Button
            key="copy"
            icon={<CopyOutlined />}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(r3fCodeText);
                message.success('已复制 React Three Fiber 代码到剪贴板');
              } catch {
                message.warning('剪贴板写入受限，请直接手动选中复制或下载 .tsx 文件');
              }
            }}
          >
            一键复制代码
          </Button>,
          <Button
            key="download"
            type="primary"
            icon={<DownloadOutlined />}
            onClick={() => {
              const filename = downloadR3FCodeFile(r3fCodeText, projectTitle);
              message.success(`已下载 ${filename}`);
            }}
          >
            下载 .tsx 文件
          </Button>,
        ]}
      >
        <div
          style={{
            fontSize: 11,
            lineHeight: 1.5,
            color: 'var(--studio-text-secondary)',
            background: 'var(--studio-bg-surface)',
            border: '1px solid var(--studio-border-subtle)',
            borderRadius: 6,
            padding: '8px 10px',
            marginTop: 6,
          }}
        >
          说明：此导出生成 React Three Fiber 场景脚手架（保留基础几何体、材质与灯光结构）。导入的外部模型（GLB/FBX/OBJ）及多子网格组合将以占位盒形式输出，完整高精模型建议同时点击「导出 GLB」并在项目中用 <code>useGLTF</code> 加载。
        </div>
        <Input.TextArea
          rows={16}
          value={r3fCodeText}
          readOnly
          style={{
            fontFamily: 'Consolas, Menlo, monospace',
            fontSize: 12,
            lineHeight: 1.5,
            marginTop: 8,
          }}
        />
      </Modal>
    </div>
  );
};

export default ProjectEditorPage;
