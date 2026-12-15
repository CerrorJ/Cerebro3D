/**
 * 场景状态接口
 */
import { SceneNode } from "@/components/ProjectEditor/sceneTree/types";
import { CanvasSettings } from "@/components/ProjectEditor/viewport/types";
import { CameraConfiguration } from "@/components/ProjectEditor/rightPanels/types/CameraConfig.types";
import { SceneConfiguration } from "@/components/ProjectEditor/rightPanels/types/SceneConfig.types";
import { WeatherConfig } from "@/components/ProjectEditor/rightPanels/types/WeatherConfig.types";

export interface SceneState {
  /** 场景节点树 */
  nodes: SceneNode[];
  /** 当前选中的主节点ID */
  selectedNodeId: string | null;
  /** 多选节点ID列表 */
  selectedNodeIds: string[];
  /** 当前孤立查看的节点ID（非空时隐藏其他用户对象） */
  isolatedNodeId: string | null;
  /** 3D画布设置 */
  canvasSettings: CanvasSettings;
  /** 当前视图类型 */
  currentView: 'perspective' | 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';
  /** 相机位置 */
  cameraPosition: [number, number, number];
  /** 相机目标点 */
  cameraTarget: [number, number, number];
  /** 相机配置 */
  cameraConfig: CameraConfiguration;
  /** 场景配置 */
  sceneConfig: SceneConfiguration;
  /** 天气配置 */
  weatherConfig: WeatherConfig;
  /** 场景是否加载中 */
  isLoading: boolean;
}
