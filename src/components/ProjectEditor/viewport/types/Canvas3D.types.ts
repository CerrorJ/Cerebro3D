export type ViewType = 'perspective' | 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

export interface CanvasSettings {
  gridVisible: boolean;
  axisVisible: boolean;
  backgroundColor: string;
  cameraPosition?: [number, number, number];
}

export interface Canvas3DProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  onObjectSelect?: (objectId: string) => void;
  backgroundColor?: string;
  enableGrid?: boolean;
  enableStats?: boolean;
  cleanMode?: boolean;
  scene3DService?: import('@/hooks/three/services').Scene3DService;
  cameraControlRef?: import('react').MutableRefObject<import('./viewportScene.types').CameraControlRef | null>;
  onTransformChange?: () => void;
  onTransformCommit?: import('./viewportScene.types').ViewportSceneProps['onTransformCommit'];
  onFocusSelected?: () => void;
}

export interface SceneStats {
  fps: number;
  renderTime: number;
  triangles: number;
  vertices: number;
}

export interface Canvas3DState {
  isLoading: boolean;
  currentView: ViewType;
}
