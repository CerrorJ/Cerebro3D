/**
 * 右侧属性检查器状态与真实 Three.js 双向绑定 Hook
 * 完整打通：对象变换/命名/可见性/剖切/爆炸、PBR 材质实时编辑与预设、几何体统计与操作
 */

import { useState, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { Object3D, MathUtils } from 'three';
import { useAppSelector, useAppDispatch } from '@/store';
import type {
  ProjectInfo,
  SceneConfiguration,
  CameraConfiguration,
  LightingConfig,
  PostProcessingConfig,
  WeatherConfig,
  RendererConfig,
  AnimationPanelState,
  AnimationType,
  AnimationItem,
  AnimationStatus,
  ObjectState,
  MaterialState,
  GeometryState,
  ObjectInfo,
  TransformConfig,
  ObjectShadowConfig,
  VisibilityConfig,
  RenderOrderConfig,
  ClippingConfig,
  ExplodeConfig,
  MaterialInfo,
  MaterialAppearance,
  MaterialTextures,
  TextureConfig,
  MaterialRender,
  MaterialType,
  Side,
  BlendingMode,
  GeometryInfo,
  GeometryAttributes,
  MorphSettings,
  GeometryOperations,
  GeometryType,
} from '@/components/ProjectEditor/rightPanels/types';
import {
  DEFAULT_LIGHTING_CONFIG,
  DEFAULT_WEATHER_CONFIG,
  DEFAULT_RENDERER_CONFIG,
  DEFAULT_MATERIAL_STATE,
  DEFAULT_GEOMETRY_STATE,
  DEFAULT_OBJECT_STATE,
  DEFAULT_HISTORY_CONFIG,
} from '@/components/ProjectEditor/rightPanels/constants';
import { useHistoryRecorder } from '@/hooks/business/useHistoryRecorder';
import type { HistoryActionType, HistoryTargetType } from '@/components/ProjectEditor/rightPanels/types/HistoryPanel.types';
import type {
  UseRightSidebarPanelsStateResult,
  UseRightSidebarPanelsStateOptions,
} from './types/useRightSidebarPanelsState.types';
import { updateCameraConfig, updateSceneNode } from '@/store/slices/sceneSlice';
import { updatePostProcessingConfig } from '@/store/slices/postProcessingSlice';
import { addRecord } from '@/store/slices/historySlice';
import {
  applyProceduralTextureToObject,
  updateObjectTextureUV,
  type ProceduralTextureId,
} from '@/services/proceduralTextures';
import {
  findPrimaryMesh,
  collectMeshes,
  applyMaterialPresetToObject,
  createGeometryByType,
  getDefaultGeometryParams,
  PARAMETRIC_FIELD_SCHEMAS,
  type PrimitiveType,
} from '@/services/primitiveFactory';

const SIDE_TO_THREE: Record<Side, THREE.Side> = {
  FrontSide: THREE.FrontSide,
  BackSide: THREE.BackSide,
  DoubleSide: THREE.DoubleSide,
};

const THREE_TO_SIDE = (side: THREE.Side): Side => {
  if (side === THREE.BackSide) return 'BackSide';
  if (side === THREE.DoubleSide) return 'DoubleSide';
  return 'FrontSide';
};

const BLENDING_TO_THREE: Record<BlendingMode, THREE.Blending> = {
  NoBlending: THREE.NoBlending,
  NormalBlending: THREE.NormalBlending,
  AdditiveBlending: THREE.AdditiveBlending,
  SubtractiveBlending: THREE.SubtractiveBlending,
  MultiplyBlending: THREE.MultiplyBlending,
  CustomBlending: THREE.CustomBlending,
};

const THREE_TO_BLENDING = (blending: THREE.Blending): BlendingMode => {
  switch (blending) {
    case THREE.NoBlending:
      return 'NoBlending';
    case THREE.AdditiveBlending:
      return 'AdditiveBlending';
    case THREE.SubtractiveBlending:
      return 'SubtractiveBlending';
    case THREE.MultiplyBlending:
      return 'MultiplyBlending';
    case THREE.CustomBlending:
      return 'CustomBlending';
    default:
      return 'NormalBlending';
  }
};

function createMaterialByType(type: MaterialType, prev?: THREE.Material): THREE.Material {
  const std = prev as THREE.MeshStandardMaterial | undefined;
  const baseOpts: any = {
    name: prev?.name || 'Material',
    color: std?.color ? std.color.clone() : new THREE.Color('#8b95a5'),
    opacity: prev?.opacity ?? 1,
    transparent: prev?.transparent ?? false,
    side: prev?.side ?? THREE.FrontSide,
    depthTest: prev?.depthTest ?? true,
    depthWrite: prev?.depthWrite ?? true,
    wireframe: Boolean((prev as any)?.wireframe),
  };

  switch (type) {
    case 'MeshBasicMaterial':
      return new THREE.MeshBasicMaterial(baseOpts);
    case 'MeshLambertMaterial':
      return new THREE.MeshLambertMaterial({
        ...baseOpts,
        emissive: std?.emissive ? std.emissive.clone() : new THREE.Color('#000000'),
        emissiveIntensity: std?.emissiveIntensity ?? 1,
      });
    case 'MeshPhongMaterial':
      return new THREE.MeshPhongMaterial({
        ...baseOpts,
        emissive: std?.emissive ? std.emissive.clone() : new THREE.Color('#000000'),
        emissiveIntensity: std?.emissiveIntensity ?? 1,
      });
    case 'MeshPhysicalMaterial':
      return new THREE.MeshPhysicalMaterial({
        ...baseOpts,
        metalness: typeof std?.metalness === 'number' ? std.metalness : 0.2,
        roughness: typeof std?.roughness === 'number' ? std.roughness : 0.4,
        emissive: std?.emissive ? std.emissive.clone() : new THREE.Color('#000000'),
        emissiveIntensity: std?.emissiveIntensity ?? 1,
      });
    case 'MeshToonMaterial':
      return new THREE.MeshToonMaterial(baseOpts);
    case 'MeshStandardMaterial':
    default:
      return new THREE.MeshStandardMaterial({
        ...baseOpts,
        metalness: typeof std?.metalness === 'number' ? std.metalness : 0.2,
        roughness: typeof std?.roughness === 'number' ? std.roughness : 0.45,
        emissive: std?.emissive ? std.emissive.clone() : new THREE.Color('#000000'),
        emissiveIntensity: std?.emissiveIntensity ?? 1,
      });
  }
}

function geometryTypeToPrimitive(type: GeometryType): PrimitiveType | null {
  switch (type) {
    case 'BoxGeometry':
      return 'box';
    case 'SphereGeometry':
      return 'sphere';
    case 'CylinderGeometry':
      return 'cylinder';
    case 'ConeGeometry':
      return 'cone';
    case 'TorusGeometry':
      return 'torus';
    case 'PlaneGeometry':
      return 'plane';
    default:
      return null;
  }
}

export const useRightSidebarPanelsState = (
  options: UseRightSidebarPanelsStateOptions & {
    onSceneMutated?: () => void;
    onJumpToRecord?: (recordId: string) => void;
    onPushCommand?: (cmd: {
      description: string;
      actionType: HistoryActionType;
      targetType: HistoryTargetType;
      targetName: string;
      mergeKey?: string;
      undo: () => void;
      redo: () => void;
    }) => void;
  } = {}
): UseRightSidebarPanelsStateResult & {
  hasSelectedObject: boolean;
  selectedObject3D: Object3D | null;
  refreshSelectedObjectState: () => void;
  applyMaterialPreset: (presetId: string) => boolean;
} => {
  const { scene3DService, sceneNodes = [], onSceneMutated, onJumpToRecord, onPushCommand } = options;
  const dispatch = useAppDispatch();

  const cameraConfig = useAppSelector((state) => state.scene.cameraConfig);
  const selectedNodeId = useAppSelector((state) => state.scene.selectedNodeId);
  const postProcessingConfig = useAppSelector((state) => state.postProcessing.config);

  const [projectInfo, setProjectInfo] = useState<ProjectInfo>({
    sceneName: '未命名项目',
    sceneCategory: '产品展示',
    sceneDescription: '',
    projectType: 'Web3D',
    coverImage: undefined,
  });

  const [sceneConfig, setSceneConfig] = useState<SceneConfiguration>({
    background: { type: 'color', value: '#16181d', color: '#16181d' },
    environment: { type: 'none', map: undefined, intensity: 1 },
    helpers: { enabled: true, axes: true, cameraHelper: false, lightHelper: false },
  });

  const [lightingConfig, setLightingConfig] = useState<LightingConfig>(DEFAULT_LIGHTING_CONFIG);
  const [weatherConfig, setWeatherConfig] = useState<WeatherConfig>(DEFAULT_WEATHER_CONFIG);
  const [rendererConfig, setRendererConfig] = useState<RendererConfig>(DEFAULT_RENDERER_CONFIG);

  const { historyState, addHistory, clearHistory, setHistoryFilter } = useHistoryRecorder();
  const historyConfig = DEFAULT_HISTORY_CONFIG;

  const [animationState, setAnimationState] = useState<AnimationPanelState>({
    animations: [],
    selectedAnimationId: null,
    playbackConfig: { playbackSpeed: 1, autoPlay: false, loopAll: true, blendMode: 'replace' },
    config: {
      showPreview: true,
      showTimeline: true,
      autoSave: false,
      listMode: 'compact',
      sortBy: 'name',
      sortOrder: 'asc',
    },
    searchKeyword: '',
    filterStatus: 'all',
    filterType: 'all',
  });

  const [objectState, setObjectState] = useState<ObjectState>(DEFAULT_OBJECT_STATE);
  const [materialState, setMaterialState] = useState<MaterialState>(DEFAULT_MATERIAL_STATE);
  const [geometryState, setGeometryState] = useState<GeometryState>(DEFAULT_GEOMETRY_STATE);
  const [parametricKind, setParametricKind] = useState<PrimitiveType | null>(null);
  const [parametricParams, setParametricParams] = useState<Record<string, number> | null>(null);
  const [selectedObject3D, setSelectedObject3D] = useState<Object3D | null>(null);
  const [selectedRootObjectId, setSelectedRootObjectId] = useState<string | null>(null);

  const record = useCallback(
    (
      description: string,
      actionType: HistoryActionType = 'modify',
      targetType: HistoryTargetType = 'scene'
    ) => {
      addHistory({
        actionType,
        targetType,
        targetName: description,
        description,
      });
    },
    [addHistory]
  );

  const extractObjectState = useCallback((object3D: Object3D, rootObjectId?: string): ObjectState => {
    const primaryMesh = findPrimaryMesh(object3D);
    const clipState = rootObjectId
      ? (scene3DService as any)?.getClippingManager?.()?.getClippingState?.(rootObjectId)
      : undefined;
    const explodeState = rootObjectId
      ? (scene3DService as any)?.getExplodeManager?.()?.getExplodeState?.(rootObjectId)
      : undefined;

    const info: ObjectInfo = {
      type: object3D.type as any,
      id: object3D.uuid,
      name: object3D.name || `${object3D.type}_${object3D.id}`,
      material:
        primaryMesh && primaryMesh.material
          ? Array.isArray(primaryMesh.material)
            ? `${primaryMesh.material.length} 个材质`
            : primaryMesh.material.name || primaryMesh.material.type
          : undefined,
    };

    const transform: TransformConfig = {
      position: {
        x: parseFloat(object3D.position.x.toFixed(3)),
        y: parseFloat(object3D.position.y.toFixed(3)),
        z: parseFloat(object3D.position.z.toFixed(3)),
      },
      rotation: {
        x: parseFloat(MathUtils.radToDeg(object3D.rotation.x).toFixed(1)),
        y: parseFloat(MathUtils.radToDeg(object3D.rotation.y).toFixed(1)),
        z: parseFloat(MathUtils.radToDeg(object3D.rotation.z).toFixed(1)),
      },
      scale: {
        x: parseFloat(object3D.scale.x.toFixed(3)),
        y: parseFloat(object3D.scale.y.toFixed(3)),
        z: parseFloat(object3D.scale.z.toFixed(3)),
      },
    };

    return {
      info,
      transform,
      shadow: {
        castShadow: Boolean(primaryMesh ? primaryMesh.castShadow : object3D.castShadow),
        receiveShadow: Boolean(primaryMesh ? primaryMesh.receiveShadow : object3D.receiveShadow),
      },
      visibility: {
        visible: object3D.visible,
        frustumCulled: object3D.frustumCulled,
      },
      renderOrder: {
        renderOrder: object3D.renderOrder,
      },
      clipping: clipState?.config || {
        enabled: false,
        planeNormal: { x: 0, y: -1, z: 0 },
        planeDistance: 1.2,
        side: 'double',
        showEdges: false,
        edgeColor: '#3b82f6',
        edgeThickness: 1,
      },
      explode: explodeState?.config || {
        enabled: false,
        intensity: 1.0,
        center: { x: 0, y: 0, z: 0 },
        direction: 'radial',
        duration: 600,
        easing: 'easeOut',
      },
      customData: object3D.userData || {},
    };
  }, [scene3DService]);

  const extractMaterialState = useCallback((object3D: Object3D): MaterialState => {
    const mesh = findPrimaryMesh(object3D);
    if (!mesh || !mesh.material) return DEFAULT_MATERIAL_STATE;
    const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const std = rawMat as THREE.MeshStandardMaterial;

    const validTypes: MaterialType[] = [
      'MeshBasicMaterial',
      'MeshStandardMaterial',
      'MeshPhongMaterial',
      'MeshLambertMaterial',
      'MeshPhysicalMaterial',
      'MeshToonMaterial',
    ];
    const resolvedType: MaterialType = validTypes.includes(rawMat.type as MaterialType)
      ? (rawMat.type as MaterialType)
      : 'MeshStandardMaterial';

    return {
      ...DEFAULT_MATERIAL_STATE,
      info: {
        id: rawMat.uuid,
        name: rawMat.name || `${object3D.name || 'Mesh'} 材质`,
        type: resolvedType,
      },
      appearance: {
        color: std.color ? `#${std.color.getHexString()}` : '#8b95a5',
        emissive: std.emissive ? `#${std.emissive.getHexString()}` : '#000000',
        emissiveIntensity: typeof std.emissiveIntensity === 'number' ? std.emissiveIntensity : 1,
        roughness: typeof std.roughness === 'number' ? std.roughness : 0.45,
        metalness: typeof std.metalness === 'number' ? std.metalness : 0.2,
        opacity: typeof rawMat.opacity === 'number' ? rawMat.opacity : 1,
        transparent: Boolean(rawMat.transparent),
        alphaTest: typeof rawMat.alphaTest === 'number' ? rawMat.alphaTest : 0,
        visible: rawMat.visible !== false,
        clearcoat: typeof (std as any).clearcoat === 'number' ? (std as any).clearcoat : 0,
        clearcoatRoughness:
          typeof (std as any).clearcoatRoughness === 'number'
            ? (std as any).clearcoatRoughness
            : 0.1,
        transmission: typeof (std as any).transmission === 'number' ? (std as any).transmission : 0,
        ior: typeof (std as any).ior === 'number' ? (std as any).ior : 1.5,
        thickness: typeof (std as any).thickness === 'number' ? (std as any).thickness : 0.5,
        sheen: typeof (std as any).sheen === 'number' ? (std as any).sheen : 0,
        sheenRoughness:
          typeof (std as any).sheenRoughness === 'number' ? (std as any).sheenRoughness : 0.5,
        sheenColor: (std as any).sheenColor
          ? `#${(std as any).sheenColor.getHexString()}`
          : '#ffffff',
      },
      render: {
        side: THREE_TO_SIDE(rawMat.side),
        flatShading: Boolean((rawMat as any).flatShading),
        blending: THREE_TO_BLENDING(rawMat.blending),
        depthTest: rawMat.depthTest !== false,
        depthWrite: rawMat.depthWrite !== false,
        wireframe: Boolean((rawMat as any).wireframe),
      },
      customData: rawMat.userData || {},
    };
  }, []);

  const extractGeometryState = useCallback((object3D: Object3D): GeometryState => {
    const mesh = findPrimaryMesh(object3D);
    if (!mesh || !mesh.geometry) return DEFAULT_GEOMETRY_STATE;
    const geo = mesh.geometry;
    geo.computeBoundingBox();

    const posAttr = geo.getAttribute('position');
    const normAttr = geo.getAttribute('normal');
    const uvAttr = geo.getAttribute('uv');
    const indexAttr = geo.getIndex();

    const vertices = posAttr ? posAttr.count : 0;
    const triangles = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(vertices / 3);

    const bbox = geo.boundingBox || new THREE.Box3();
    const center = bbox.getCenter(new THREE.Vector3());
    const size = bbox.getSize(new THREE.Vector3());

    return {
      info: {
        type: (geo.type as GeometryType) || 'BufferGeometry',
        id: geo.uuid,
        name: geo.name || `${mesh.name || 'Mesh'} Geometry`,
      },
      attributes: {
        position: { count: vertices, itemSize: posAttr?.itemSize || 3 },
        normal: { count: normAttr ? normAttr.count : 0, itemSize: normAttr?.itemSize || 3 },
        uv: { count: uvAttr ? uvAttr.count : 0, itemSize: uvAttr?.itemSize || 2 },
        index: indexAttr ? { count: indexAttr.count } : undefined,
      },
      morphSettings: {
        morphAttributes: {
          position52: Boolean(geo.morphAttributes?.position?.length),
          normal52: Boolean(geo.morphAttributes?.normal?.length),
        },
        morphRelative: Boolean(geo.morphTargetsRelative),
      },
      bounds: {
        min: {
          x: parseFloat(bbox.min.x.toFixed(3)),
          y: parseFloat(bbox.min.y.toFixed(3)),
          z: parseFloat(bbox.min.z.toFixed(3)),
        },
        max: {
          x: parseFloat(bbox.max.x.toFixed(3)),
          y: parseFloat(bbox.max.y.toFixed(3)),
          z: parseFloat(bbox.max.z.toFixed(3)),
        },
        center: {
          x: parseFloat(center.x.toFixed(3)),
          y: parseFloat(center.y.toFixed(3)),
          z: parseFloat(center.z.toFixed(3)),
        },
        size: {
          x: parseFloat(size.x.toFixed(3)),
          y: parseFloat(size.y.toFixed(3)),
          z: parseFloat(size.z.toFixed(3)),
        },
      },
      operations: {
        showVertexNormals: Boolean(mesh.userData?.showVertexNormals),
        computeVertexNormals: false,
        center: false,
      },
      stats: {
        vertices,
        faces: triangles,
        triangles,
        groups: geo.groups?.length || 1,
      },
      customData: geo.userData || {},
    };
  }, []);

  const resolveSelected = useCallback(
    (nodeId: string): { object: Object3D | null; rootObjectId: string | null } => {
      if (!scene3DService || !nodeId) return { object: null, rootObjectId: null };

      const findNode = (nodes: any[], searchNodeId: string): any => {
        for (const n of nodes) {
          if (n.id === searchNodeId) return n;
          if (n.children) {
            const found = findNode(n.children, searchNodeId);
            if (found) return found;
          }
        }
        return null;
      };

      const selectedNode = findNode(sceneNodes, nodeId);
      if (!selectedNode) return { object: null, rootObjectId: null };

      if (selectedNode.objectId) {
        return {
          object: scene3DService.getObject(selectedNode.objectId) || null,
          rootObjectId: selectedNode.objectId,
        };
      }

      const findParentWithObjectId = (targetId: string): any => {
        const searchInNode = (node: any): any => {
          if (node.objectId) {
            const contains = (n: any): boolean => {
              if (n.id === targetId) return true;
              return Boolean(n.children?.some((c: any) => contains(c)));
            };
            if (contains(node)) return node;
          }
          if (node.children) {
            for (const c of node.children) {
              const found = searchInNode(c);
              if (found) return found;
            }
          }
          return null;
        };
        for (const root of sceneNodes) {
          const found = searchInNode(root);
          if (found) return found;
        }
        return null;
      };

      const parentNode = findParentWithObjectId(selectedNode.id);
      if (parentNode?.objectId) {
        const parentObj = scene3DService.getObject(parentNode.objectId);
        if (parentObj) {
          let foundObject: Object3D | null = null;
          parentObj.traverse((child: Object3D) => {
            if (!foundObject && child.name === selectedNode.name) {
              foundObject = child;
            }
          });
          return { object: foundObject || parentObj, rootObjectId: parentNode.objectId };
        }
      }

      return { object: null, rootObjectId: null };
    },
    [scene3DService, sceneNodes]
  );

  const refreshSelectedObjectState = useCallback(() => {
    if (!selectedNodeId || !scene3DService) {
      setSelectedObject3D(null);
      setSelectedRootObjectId(null);
      setObjectState(DEFAULT_OBJECT_STATE);
      setMaterialState(DEFAULT_MATERIAL_STATE);
      setGeometryState(DEFAULT_GEOMETRY_STATE);
      return;
    }

    const { object, rootObjectId } = resolveSelected(selectedNodeId);
    setSelectedObject3D(object);
    setSelectedRootObjectId(rootObjectId);

    if (object) {
      setObjectState(extractObjectState(object, rootObjectId || undefined));
      setMaterialState(extractMaterialState(object));
      setGeometryState(extractGeometryState(object));

      const mesh = findPrimaryMesh(object);
      const kind = (mesh?.userData?.builtinKind || object.userData?.builtinKind) as PrimitiveType | undefined;
      if (kind && kind in PARAMETRIC_FIELD_SCHEMAS && !object.userData?.isAssembly) {
        setParametricKind(kind);
        setParametricParams({
          ...getDefaultGeometryParams(kind),
          ...(mesh?.userData?.geometryParams || {}),
        });
      } else {
        setParametricKind(null);
        setParametricParams(null);
      }
    } else {
      setObjectState(DEFAULT_OBJECT_STATE);
      setMaterialState(DEFAULT_MATERIAL_STATE);
      setGeometryState(DEFAULT_GEOMETRY_STATE);
      setParametricKind(null);
      setParametricParams(null);
    }
  }, [
    selectedNodeId,
    scene3DService,
    resolveSelected,
    extractObjectState,
    extractMaterialState,
    extractGeometryState,
  ]);

  useEffect(() => {
    refreshSelectedObjectState();
  }, [refreshSelectedObjectState]);

  const handleObjectInfoChange = useCallback(
    (info: Partial<ObjectInfo>) => {
      if (!selectedObject3D || !selectedNodeId) return;
      const oldName = selectedObject3D.name;
      setObjectState((prev) => ({ ...prev, info: { ...prev.info, ...info } }));
      if (info.name !== undefined) {
        selectedObject3D.name = info.name;
        dispatch(updateSceneNode({ nodeId: selectedNodeId, updates: { name: info.name } }));
        if (onPushCommand && oldName !== info.name) {
          const targetObj = selectedObject3D;
          const targetId = selectedNodeId;
          const nextName = info.name;
          onPushCommand({
            description: `重命名对象：${oldName} → ${nextName}`,
            actionType: 'modify',
            targetType: 'object',
            targetName: nextName,
            undo: () => {
              targetObj.name = oldName;
              dispatch(updateSceneNode({ nodeId: targetId, updates: { name: oldName } }));
              refreshSelectedObjectState();
            },
            redo: () => {
              targetObj.name = nextName;
              dispatch(updateSceneNode({ nodeId: targetId, updates: { name: nextName } }));
              refreshSelectedObjectState();
            },
          });
        }
        onSceneMutated?.();
      }
    },
    [selectedObject3D, selectedNodeId, dispatch, onPushCommand, refreshSelectedObjectState, onSceneMutated]
  );

  const handleObjectTransformChange = useCallback(
    (transform: Partial<TransformConfig>) => {
      if (!selectedObject3D) return;
      const obj = selectedObject3D;
      const before = {
        position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
        rotation: { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z },
        scale: { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z },
      };

      const nextTransform: TransformConfig = {
        ...objectState.transform,
        ...transform,
      };
      setObjectState((prev) => ({ ...prev, transform: nextTransform }));

      if (transform.position) {
        obj.position.set(transform.position.x, transform.position.y, transform.position.z);
      }
      if (transform.rotation) {
        obj.rotation.set(
          MathUtils.degToRad(transform.rotation.x),
          MathUtils.degToRad(transform.rotation.y),
          MathUtils.degToRad(transform.rotation.z)
        );
      }
      if (transform.scale) {
        obj.scale.set(transform.scale.x, transform.scale.y, transform.scale.z);
      }

      const after = {
        position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
        rotation: { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z },
        scale: { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z },
      };

      if (onPushCommand) {
        onPushCommand({
          description: `变换对象：${obj.name || '对象'}`,
          actionType: 'transform',
          targetType: 'object',
          targetName: obj.name || '对象',
          mergeKey: `transform:${obj.uuid}`,
          undo: () => {
            obj.position.set(before.position.x, before.position.y, before.position.z);
            obj.rotation.set(before.rotation.x, before.rotation.y, before.rotation.z);
            obj.scale.set(before.scale.x, before.scale.y, before.scale.z);
            refreshSelectedObjectState();
          },
          redo: () => {
            obj.position.set(after.position.x, after.position.y, after.position.z);
            obj.rotation.set(after.rotation.x, after.rotation.y, after.rotation.z);
            obj.scale.set(after.scale.x, after.scale.y, after.scale.z);
            refreshSelectedObjectState();
          },
        });
      }
      onSceneMutated?.();
    },
    [selectedObject3D, objectState.transform, onPushCommand, refreshSelectedObjectState, onSceneMutated]
  );

  const handleObjectShadowChange = useCallback(
    (shadow: Partial<ObjectShadowConfig>) => {
      if (!selectedObject3D) return;
      setObjectState((prev) => ({ ...prev, shadow: { ...prev.shadow, ...shadow } }));
      selectedObject3D.traverse((child) => {
        if (shadow.castShadow !== undefined) child.castShadow = shadow.castShadow;
        if (shadow.receiveShadow !== undefined) child.receiveShadow = shadow.receiveShadow;
      });
      record(`更新对象阴影：${selectedObject3D.name}`, 'modify', 'object');
      onSceneMutated?.();
    },
    [selectedObject3D, record, onSceneMutated]
  );

  const handleObjectVisibilityChange = useCallback(
    (visibility: Partial<VisibilityConfig>) => {
      if (!selectedObject3D || !selectedNodeId) return;
      setObjectState((prev) => ({ ...prev, visibility: { ...prev.visibility, ...visibility } }));
      if (visibility.visible !== undefined) {
        selectedObject3D.visible = visibility.visible;
        dispatch(updateSceneNode({ nodeId: selectedNodeId, updates: { visible: visibility.visible } }));
      }
      if (visibility.frustumCulled !== undefined) {
        selectedObject3D.frustumCulled = visibility.frustumCulled;
      }
      record(`更新可见性：${selectedObject3D.name}`, 'modify', 'object');
      onSceneMutated?.();
    },
    [selectedObject3D, selectedNodeId, dispatch, record, onSceneMutated]
  );

  const handleObjectRenderOrderChange = useCallback(
    (renderOrder: Partial<RenderOrderConfig>) => {
      if (!selectedObject3D) return;
      setObjectState((prev) => ({ ...prev, renderOrder: { ...prev.renderOrder, ...renderOrder } }));
      if (renderOrder.renderOrder !== undefined) {
        selectedObject3D.renderOrder = renderOrder.renderOrder;
      }
      onSceneMutated?.();
    },
    [selectedObject3D, onSceneMutated]
  );

  const handleObjectClippingChange = useCallback(
    (clipping: Partial<ClippingConfig>) => {
      const nextConfig: ClippingConfig = { ...objectState.clipping, ...clipping };
      setObjectState((prev) => ({ ...prev, clipping: nextConfig }));

      if (selectedRootObjectId && scene3DService) {
        const svc = scene3DService as any;
        if (nextConfig.enabled) {
          const existing = svc.getClippingManager?.()?.getClippingState?.(selectedRootObjectId);
          if (existing) {
            svc.updateObjectClipping?.(selectedRootObjectId, nextConfig);
          } else {
            svc.enableObjectClipping?.(selectedRootObjectId, nextConfig);
          }
        } else {
          svc.disableObjectClipping?.(selectedRootObjectId);
        }
      }
      record(`更新剖切配置：${nextConfig.enabled ? '已启用' : '已关闭'}`, 'modify', 'object');
    },
    [objectState.clipping, selectedRootObjectId, scene3DService, record]
  );

  const handleObjectExplodeChange = useCallback(
    (explode: Partial<ExplodeConfig>) => {
      const nextConfig: ExplodeConfig = { ...objectState.explode, ...explode };
      setObjectState((prev) => ({ ...prev, explode: nextConfig }));

      if (selectedRootObjectId && scene3DService) {
        const svc = scene3DService as any;
        if (nextConfig.enabled) {
          const existing = svc.getExplodeManager?.()?.getExplodeState?.(selectedRootObjectId);
          if (existing) {
            svc.updateObjectExplode?.(selectedRootObjectId, nextConfig);
          } else {
            svc.enableObjectExplode?.(selectedRootObjectId, nextConfig);
          }
        } else {
          svc.disableObjectExplode?.(selectedRootObjectId);
        }
      }
      record(`更新爆炸视图：${nextConfig.enabled ? `强度 ${nextConfig.intensity}` : '已还原'}`, 'modify', 'object');
    },
    [objectState.explode, selectedRootObjectId, scene3DService, record]
  );

  const handleObjectCustomDataChange = useCallback(
    (customData: any) => {
      if (!selectedObject3D) return;
      setObjectState((prev) => ({ ...prev, customData }));
      selectedObject3D.userData = { ...selectedObject3D.userData, ...customData };
      onSceneMutated?.();
    },
    [selectedObject3D, onSceneMutated]
  );

  const handleMaterialInfoChange = useCallback(
    (changes: Partial<MaterialInfo>) => {
      if (!selectedObject3D) return;
      const meshes = collectMeshes(selectedObject3D);
      setMaterialState((prev) => ({ ...prev, info: { ...prev.info, ...changes } }));

      meshes.forEach((mesh) => {
        const currentMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (changes.type && currentMat && currentMat.type !== changes.type) {
          const nextMat = createMaterialByType(changes.type, currentMat);
          mesh.material = nextMat;
          mesh.userData = { ...mesh.userData, __materialEdited: true, __materialReplaced: true };
          nextMat.needsUpdate = true;
        } else if (changes.name !== undefined && currentMat) {
          currentMat.name = changes.name;
          mesh.userData = { ...mesh.userData, __materialEdited: true };
        }
      });
      record(`更新材质信息`, 'modify', 'material');
      onSceneMutated?.();
    },
    [selectedObject3D, record, onSceneMutated]
  );

  const handleMaterialAppearanceChange = useCallback(
    (changes: Partial<MaterialAppearance>) => {
      if (!selectedObject3D) return;
      const meshes = collectMeshes(selectedObject3D);
      const hasPhysicalChange =
        changes.clearcoat !== undefined ||
        changes.clearcoatRoughness !== undefined ||
        changes.transmission !== undefined ||
        changes.ior !== undefined ||
        changes.thickness !== undefined ||
        changes.sheen !== undefined ||
        changes.sheenRoughness !== undefined ||
        changes.sheenColor !== undefined;

      setMaterialState((prev) => ({
        ...prev,
        info: hasPhysicalChange ? { ...prev.info, type: 'MeshPhysicalMaterial' } : prev.info,
        appearance: { ...prev.appearance, ...changes },
      }));

      meshes.forEach((mesh) => {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const nextMats = mats.map((raw) => {
          if (!raw) return raw;
          let m = raw as THREE.MeshPhysicalMaterial;
          // 调节高级物理通道时，自动将普通材质无损升级为 MeshPhysicalMaterial
          if (hasPhysicalChange && m.type !== 'MeshPhysicalMaterial') {
            m = createMaterialByType('MeshPhysicalMaterial', raw) as THREE.MeshPhysicalMaterial;
          }
          if (changes.color !== undefined && m.color) {
            m.color.set(changes.color);
          }
          if (changes.emissive !== undefined && m.emissive) {
            m.emissive.set(changes.emissive);
          }
          if (changes.emissiveIntensity !== undefined && 'emissiveIntensity' in m) {
            m.emissiveIntensity = changes.emissiveIntensity;
          }
          if (changes.roughness !== undefined && 'roughness' in m) {
            m.roughness = changes.roughness;
          }
          if (changes.metalness !== undefined && 'metalness' in m) {
            m.metalness = changes.metalness;
          }
          if (changes.opacity !== undefined) {
            m.opacity = changes.opacity;
            if (changes.opacity < 1) {
              m.transparent = true;
            }
          }
          if (changes.transparent !== undefined) {
            m.transparent = changes.transparent;
          }
          if (changes.alphaTest !== undefined) {
            m.alphaTest = changes.alphaTest;
          }
          if (changes.visible !== undefined) {
            m.visible = changes.visible;
          }
          if (changes.clearcoat !== undefined && 'clearcoat' in m) {
            m.clearcoat = changes.clearcoat;
          }
          if (changes.clearcoatRoughness !== undefined && 'clearcoatRoughness' in m) {
            m.clearcoatRoughness = changes.clearcoatRoughness;
          }
          if (changes.transmission !== undefined && 'transmission' in m) {
            m.transmission = changes.transmission;
            if (changes.transmission > 0) {
              m.transparent = false;
              m.opacity = 1;
            }
          }
          if (changes.ior !== undefined && 'ior' in m) {
            m.ior = changes.ior;
          }
          if (changes.thickness !== undefined && 'thickness' in m) {
            m.thickness = changes.thickness;
          }
          if (changes.sheen !== undefined && 'sheen' in m) {
            m.sheen = changes.sheen;
          }
          if (changes.sheenRoughness !== undefined && 'sheenRoughness' in m) {
            m.sheenRoughness = changes.sheenRoughness;
          }
          if (changes.sheenColor !== undefined && m.sheenColor) {
            m.sheenColor.set(changes.sheenColor);
          }
          m.needsUpdate = true;
          return m;
        });
        mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
        mesh.userData = { ...mesh.userData, __materialEdited: true };
      });
      onSceneMutated?.();
    },
    [selectedObject3D, onSceneMutated]
  );

  const handleMaterialTextureChange = useCallback(
    (textureType: keyof MaterialTextures, changes: Partial<TextureConfig>) => {
      setMaterialState((prev) => ({
        ...prev,
        textures: {
          ...prev.textures,
          [textureType]: { ...prev.textures[textureType], ...changes },
        },
      }));

      if (!selectedObject3D) return;
      const meshes = collectMeshes(selectedObject3D);
      const propMap: Record<keyof MaterialTextures, string> = {
        diffuse: 'map',
        normal: 'normalMap',
        roughness: 'roughnessMap',
        metalness: 'metalnessMap',
        emissive: 'emissiveMap',
        ao: 'aoMap',
        displacement: 'displacementMap',
        environment: 'envMap',
      };
      const threeProp = propMap[textureType];

      if (changes.repeat || changes.rotation !== undefined) {
        const nextRepeat = changes.repeat || materialState.textures.diffuse.repeat || { x: 1, y: 1 };
        const nextRotation =
          changes.rotation !== undefined
            ? changes.rotation
            : materialState.textures.diffuse.rotation ?? 0;
        updateObjectTextureUV(selectedObject3D, nextRepeat.x, nextRepeat.y, nextRotation);
      }

      if (changes.url && changes.enabled !== false) {
        const loader = new THREE.TextureLoader();
        loader.load(changes.url, (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          if (textureType === 'diffuse' || textureType === 'emissive') {
            tex.colorSpace = THREE.SRGBColorSpace;
          }
          const rep = materialState.textures.diffuse.repeat || { x: 1, y: 1 };
          tex.repeat.set(rep.x, rep.y);
          tex.center.set(0.5, 0.5);
          tex.rotation = THREE.MathUtils.degToRad(materialState.textures.diffuse.rotation ?? 0);
          meshes.forEach((mesh) => {
            const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as any;
            if (mat && threeProp in mat) {
              mat[threeProp] = tex;
              mat.needsUpdate = true;
            }
          });
        });
      } else if (changes.enabled === false) {
        meshes.forEach((mesh) => {
          const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as any;
          if (mat && threeProp in mat) {
            mat[threeProp] = null;
            mat.needsUpdate = true;
          }
        });
      }
      onSceneMutated?.();
    },
    [selectedObject3D, materialState.textures.diffuse, onSceneMutated]
  );

  const handleApplyProceduralTexture = useCallback(
    (presetId: ProceduralTextureId) => {
      if (!selectedObject3D) return;
      const rep = materialState.textures.diffuse.repeat || { x: 2, y: 2 };
      const ok = applyProceduralTextureToObject(selectedObject3D, presetId, rep.x || 2, rep.y || 2);
      if (ok) {
        collectMeshes(selectedObject3D).forEach((mesh) => {
          mesh.userData = {
            ...mesh.userData,
            __materialEdited: true,
            __proceduralTextureId: presetId,
          };
        });
        refreshSelectedObjectState();
        record(`应用离线程序化纹理：${presetId}`, 'modify', 'material');
        onSceneMutated?.();
      }
    },
    [selectedObject3D, materialState.textures.diffuse.repeat, refreshSelectedObjectState, record, onSceneMutated]
  );

  const handleMaterialRenderChange = useCallback(
    (changes: Partial<MaterialRender>) => {
      if (!selectedObject3D) return;
      const meshes = collectMeshes(selectedObject3D);
      setMaterialState((prev) => ({ ...prev, render: { ...prev.render, ...changes } }));

      meshes.forEach((mesh) => {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((raw) => {
          const m = raw as any;
          if (!m) return;
          if (changes.side !== undefined) m.side = SIDE_TO_THREE[changes.side];
          if (changes.flatShading !== undefined && 'flatShading' in m) m.flatShading = changes.flatShading;
          if (changes.blending !== undefined) m.blending = BLENDING_TO_THREE[changes.blending];
          if (changes.depthTest !== undefined) m.depthTest = changes.depthTest;
          if (changes.depthWrite !== undefined) m.depthWrite = changes.depthWrite;
          if (changes.wireframe !== undefined && 'wireframe' in m) m.wireframe = changes.wireframe;
          m.needsUpdate = true;
        });
        mesh.userData = { ...mesh.userData, __materialEdited: true };
      });
      onSceneMutated?.();
    },
    [selectedObject3D, onSceneMutated]
  );

  const applyMaterialPreset = useCallback(
    (presetId: string): boolean => {
      if (!selectedObject3D) return false;
      const ok = applyMaterialPresetToObject(selectedObject3D, presetId);
      if (ok) {
        refreshSelectedObjectState();
        record(`应用材质预设：${presetId}`, 'modify', 'material');
        onSceneMutated?.();
      }
      return ok;
    },
    [selectedObject3D, refreshSelectedObjectState, record, onSceneMutated]
  );

  const handleMaterialCustomDataChange = useCallback((data: Record<string, any>) => {
    setMaterialState((prev) => ({ ...prev, customData: data }));
  }, []);

  const handleMaterialSelect = useCallback(
    (name: string) => {
      applyMaterialPreset(name);
    },
    [applyMaterialPreset]
  );

  const handleMaterialApply = useCallback(() => {
    refreshSelectedObjectState();
    record('同步并应用材质', 'modify', 'material');
  }, [refreshSelectedObjectState, record]);

  const handleGeometryInfoChange = useCallback(
    (changes: Partial<GeometryInfo>) => {
      setGeometryState((prev) => ({ ...prev, info: { ...prev.info, ...changes } }));
      const mesh = findPrimaryMesh(selectedObject3D);
      if (!mesh) return;

      if (changes.name !== undefined) {
        mesh.geometry.name = changes.name;
      }

      if (changes.type) {
        const primitiveKind = geometryTypeToPrimitive(changes.type);
        if (primitiveKind) {
          const nextGeo = createGeometryByType(primitiveKind);
          mesh.geometry.dispose();
          mesh.geometry = nextGeo;
          mesh.userData = { ...mesh.userData, builtinKind: primitiveKind };
          refreshSelectedObjectState();
          record(`切换几何体类型：${changes.type}`, 'modify', 'geometry');
          onSceneMutated?.();
        }
      }
    },
    [selectedObject3D, refreshSelectedObjectState, record, onSceneMutated]
  );

  const handleGeometryAttributesChange = useCallback((changes: Partial<GeometryAttributes>) => {
    setGeometryState((prev) => ({ ...prev, attributes: { ...prev.attributes, ...changes } }));
  }, []);

  const handleGeometryMorphSettingsChange = useCallback((changes: Partial<MorphSettings>) => {
    setGeometryState((prev) => ({ ...prev, morphSettings: { ...prev.morphSettings, ...changes } }));
  }, []);

  const handleGeometryOperationsChange = useCallback((changes: Partial<GeometryOperations>) => {
    setGeometryState((prev) => ({ ...prev, operations: { ...prev.operations, ...changes } }));
  }, []);

  const handleShowVertexNormals = useCallback(() => {
    const mesh = findPrimaryMesh(selectedObject3D);
    if (!mesh) return;
    const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as any;
    if (mat && 'wireframe' in mat) {
      mat.wireframe = !mat.wireframe;
      mat.needsUpdate = true;
      mesh.userData.showVertexNormals = mat.wireframe;
      refreshSelectedObjectState();
      record(`切换拓扑线框显示：${mat.wireframe ? '开启' : '关闭'}`, 'modify', 'geometry');
    }
  }, [selectedObject3D, refreshSelectedObjectState, record]);

  const handleComputeVertexNormals = useCallback(() => {
    const mesh = findPrimaryMesh(selectedObject3D);
    if (!mesh?.geometry) return;
    mesh.geometry.computeVertexNormals();
    refreshSelectedObjectState();
    record(`重新计算顶点法线：${mesh.name}`, 'modify', 'geometry');
  }, [selectedObject3D, refreshSelectedObjectState, record]);

  const handleCenter = useCallback(() => {
    const mesh = findPrimaryMesh(selectedObject3D);
    if (!mesh?.geometry) return;
    mesh.geometry.center();
    refreshSelectedObjectState();
    record(`几何体归心：${mesh.name}`, 'modify', 'geometry');
    onSceneMutated?.();
  }, [selectedObject3D, refreshSelectedObjectState, record, onSceneMutated]);

  const handleRefreshBounds = useCallback(() => {
    const mesh = findPrimaryMesh(selectedObject3D);
    if (!mesh?.geometry) return;
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    refreshSelectedObjectState();
    record(`刷新边界框：${mesh.name}`, 'modify', 'geometry');
  }, [selectedObject3D, refreshSelectedObjectState, record]);

  const handleParametricChange = useCallback(
    (key: string, value: number) => {
      const mesh = findPrimaryMesh(selectedObject3D);
      if (!mesh || !parametricKind || !parametricParams) return;
      const nextParams = { ...parametricParams, [key]: value };
      setParametricParams(nextParams);

      const nextGeo = createGeometryByType(parametricKind, nextParams);
      mesh.geometry.dispose();
      mesh.geometry = nextGeo;
      mesh.userData = {
        ...mesh.userData,
        builtinKind: parametricKind,
        geometryParams: nextParams,
      };
      setGeometryState(extractGeometryState(selectedObject3D!));
      onSceneMutated?.();
    },
    [selectedObject3D, parametricKind, parametricParams, extractGeometryState, onSceneMutated]
  );

  const handleGeometryCustomDataChange = useCallback((data: Record<string, any>) => {
    setGeometryState((prev) => ({ ...prev, customData: data }));
  }, []);

  const handleSceneConfigChange = useCallback(
    (config: Partial<SceneConfiguration>) => {
      setSceneConfig((prev) => ({ ...prev, ...config }));
      record('修改场景配置');
    },
    [record]
  );

  const handleAnimationConfigChange = useCallback(
    (config: Partial<AnimationPanelState['config']>) => {
      setAnimationState((prev) => ({ ...prev, config: { ...prev.config, ...config } }));
    },
    []
  );

  const handleAddAnimations = useCallback((animations: AnimationItem[]) => {
    setAnimationState((prev) => ({
      ...prev,
      animations: [...prev.animations, ...animations],
      selectedAnimationId: prev.selectedAnimationId || animations[0]?.id || null,
    }));
  }, []);

  const handleUpdateAnimationItem = useCallback(
    (animationId: string, updates: Partial<AnimationItem>) => {
      setAnimationState((prev) => ({
        ...prev,
        animations: prev.animations.map((animation) =>
          animation.id === animationId
            ? { ...animation, ...updates, updatedAt: new Date() }
            : animation
        ),
      }));
    },
    []
  );

  const handleAnimationSelect = useCallback((animationId: string) => {
    setAnimationState((prev) => ({ ...prev, selectedAnimationId: animationId }));
  }, []);

  const handleDeleteAnimation = useCallback(
    (animationId: string) => {
      setAnimationState((prev) => ({
        ...prev,
        animations: prev.animations.filter((animation) => animation.id !== animationId),
        selectedAnimationId:
          prev.selectedAnimationId === animationId ? null : prev.selectedAnimationId,
      }));
      record(`删除动画 ${animationId}`, 'delete', 'animation');
    },
    [record]
  );

  const handleAnimationPlay = useCallback(
    (animationId: string) => {
      handleUpdateAnimationItem(animationId, { status: 'playing' });
    },
    [handleUpdateAnimationItem]
  );

  const handleAnimationPause = useCallback(
    (animationId: string) => {
      handleUpdateAnimationItem(animationId, { status: 'paused' });
    },
    [handleUpdateAnimationItem]
  );

  const handleAnimationStop = useCallback(
    (animationId: string) => {
      handleUpdateAnimationItem(animationId, { status: 'stopped', progress: 0 });
    },
    [handleUpdateAnimationItem]
  );

  const handleProgressChange = useCallback(
    (animationId: string, progress: number) => {
      handleUpdateAnimationItem(animationId, { progress });
    },
    [handleUpdateAnimationItem]
  );

  const handleSpeedChange = useCallback((speed: number) => {
    setAnimationState((prev) => ({
      ...prev,
      playbackConfig: { ...prev.playbackConfig, playbackSpeed: speed },
    }));
  }, []);

  const handleAnimationSearch = useCallback((keyword: string) => {
    setAnimationState((prev) => ({ ...prev, searchKeyword: keyword }));
  }, []);

  const handleAnimationFilter = useCallback((filterStatus: string, filterType: string) => {
    setAnimationState((prev) => ({
      ...prev,
      filterStatus: filterStatus as AnimationStatus | 'all',
      filterType: filterType as AnimationType | 'all',
    }));
  }, []);

  const handleProjectInfoChange = useCallback((info: Partial<ProjectInfo>) => {
    setProjectInfo((prev) => ({ ...prev, ...info }));
  }, []);

  const handleCameraConfigChange = useCallback(
    (updates: Partial<CameraConfiguration>) => {
      dispatch(updateCameraConfig(updates));
      dispatch(
        addRecord({
          actionType: 'modify',
          targetType: 'camera',
          targetName: '相机配置',
          description: `修改相机参数: ${Object.keys(updates).join(', ')}`,
          oldValue: cameraConfig,
          newValue: { ...cameraConfig, ...updates },
        })
      );
    },
    [dispatch, cameraConfig]
  );

  const handleLightingConfigChange = useCallback(
    (config: Partial<LightingConfig>) => {
      setLightingConfig((prev) => ({ ...prev, ...config }));
      record('修改灯光配置', 'modify', 'light');
    },
    [record]
  );

  const handlePostProcessingConfigChange = useCallback(
    (config: PostProcessingConfig) => {
      dispatch(updatePostProcessingConfig(config));
      record('修改后期处理配置');
    },
    [dispatch, record]
  );

  const handleWeatherConfigChange = useCallback(
    (config: WeatherConfig) => {
      setWeatherConfig(config);
      record('修改天气配置');
    },
    [record]
  );

  const handleRendererConfigChange = useCallback(
    (config: RendererConfig) => {
      setRendererConfig(config);
      record('修改渲染器配置');
    },
    [record]
  );

  const handleJumpToRecord = useCallback(
    (recordId: string) => {
      onJumpToRecord?.(recordId);
    },
    [onJumpToRecord]
  );

  const hasSelectedObject = Boolean(selectedObject3D);

  const panelsProps: Record<string, any> = {
    hasSelectedObject,
    projectInfo,
    sceneConfig,
    cameraConfig,
    lightingConfig,
    postProcessingConfig,
    weatherConfig,
    rendererConfig,
    historyState,
    historyConfig,
    animationState,
    objectState,
    materialState,
    geometryState,
    onProjectInfoChange: handleProjectInfoChange,
    onSceneConfigChange: handleSceneConfigChange,
    onCameraConfigChange: handleCameraConfigChange,
    onLightingConfigChange: handleLightingConfigChange,
    onChange: handlePostProcessingConfigChange,
    onWeatherChange: handleWeatherConfigChange,
    onRendererChange: handleRendererConfigChange,
    onClearHistory: clearHistory,
    onJumpToRecord: handleJumpToRecord,
    onFilterChange: setHistoryFilter,
    onAnimationSelect: handleAnimationSelect,
    onAnimationPlay: handleAnimationPlay,
    onAnimationPause: handleAnimationPause,
    onAnimationStop: handleAnimationStop,
    onAnimationDelete: handleDeleteAnimation,
    onProgressChange: handleProgressChange,
    onSpeedChange: handleSpeedChange,
    onConfigChange: handleAnimationConfigChange,
    onSearch: handleAnimationSearch,
    onFilter: handleAnimationFilter,
    onAddAnimations: handleAddAnimations,
    onUpdateAnimationItem: handleUpdateAnimationItem,
    onObjectInfoChange: handleObjectInfoChange,
    onObjectTransformChange: handleObjectTransformChange,
    onObjectShadowChange: handleObjectShadowChange,
    onObjectVisibilityChange: handleObjectVisibilityChange,
    onObjectRenderOrderChange: handleObjectRenderOrderChange,
    onObjectClippingChange: handleObjectClippingChange,
    onObjectExplodeChange: handleObjectExplodeChange,
    onObjectCustomDataChange: handleObjectCustomDataChange,
    onMaterialInfoChange: handleMaterialInfoChange,
    onMaterialAppearanceChange: handleMaterialAppearanceChange,
    onMaterialTextureChange: handleMaterialTextureChange,
    onMaterialRenderChange: handleMaterialRenderChange,
    onMaterialCustomDataChange: handleMaterialCustomDataChange,
    onMaterialSelect: handleMaterialSelect,
    onMaterialApply: handleMaterialApply,
    onApplyMaterialPreset: applyMaterialPreset,
    onApplyProceduralTexture: handleApplyProceduralTexture,
    onGeometryInfoChange: handleGeometryInfoChange,
    onGeometryAttributesChange: handleGeometryAttributesChange,
    onGeometryMorphSettingsChange: handleGeometryMorphSettingsChange,
    onGeometryOperationsChange: handleGeometryOperationsChange,
    onShowVertexNormals: handleShowVertexNormals,
    onComputeVertexNormals: handleComputeVertexNormals,
    onCenter: handleCenter,
    onRefreshBounds: handleRefreshBounds,
    onGeometryCustomDataChange: handleGeometryCustomDataChange,
    parametricKind,
    parametricParams,
    onParametricChange: handleParametricChange,
  };

  return {
    panelsProps,
    hasSelectedObject,
    selectedObject3D,
    refreshSelectedObjectState,
    applyMaterialPreset,
    projectInfo,
    sceneConfig,
    cameraConfig,
    lightingConfig,
    postProcessingConfig,
    weatherConfig,
    rendererConfig,
    historyState,
    historyConfig,
    animationState,
    objectState,
    materialState,
    geometryState,
    handleProjectInfoChange,
    handleTabSpecificCallbacks: {},
  };
};
