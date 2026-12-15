import type { CanvasSettings, ViewType } from './Canvas3D.types';
import type { SceneNode } from '../../sceneTree/types';
import type { Scene3DService } from '@/hooks/three/services';
import type { PickedObject } from '@/hooks/three/types';
import type { SelectionState, TransformToolMode, TransformSpace } from './canvasControls.types';
import type { MutableRefObject, Dispatch, SetStateAction } from 'react';
import type { Object3D } from 'three';

export interface CameraControlRef {
  resetCamera: () => void;
  setView: (view: ViewType) => void;
  zoomToFitAll: () => void;
  focusObject: (object: Object3D) => void;
  setCameraPose: (
    position: { x: number; y: number; z: number },
    target?: { x: number; y: number; z: number }
  ) => void;
}

export interface ViewportSceneProps {
  settings?: CanvasSettings;
  sceneNodes?: SceneNode[];
  backgroundColor?: string;
  enableGrid?: boolean;
  enableStats?: boolean;
  enableFog?: boolean;
  fogNear?: number;
  fogFar?: number;
  scene3DService?: Scene3DService;
  cameraControlRef?: MutableRefObject<CameraControlRef | null>;
  onViewChange?: Dispatch<SetStateAction<ViewType>>;
  onObjectPicked?: (pickedObject: PickedObject) => void;
  onEmptySpacePicked?: () => void;
  selectionState?: SelectionState;
  transformMode?: TransformToolMode;
  transformSpace?: TransformSpace;
  snapEnabled?: boolean;
  snapTranslateStep?: number;
  snapRotateDegrees?: number;
  onTransformChange?: () => void;
  onTransformCommit?: (payload: {
    object: Object3D;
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
  }) => void;
}
