import type { BuiltinAssetKind } from '@/services/primitiveFactory';

export interface SceneNode {
  id: string;
  name: string;
  type: 'scene' | 'folder' | 'mesh' | 'geometry' | 'light' | 'camera' | 'material';
  children?: SceneNode[];
  expanded?: boolean;
  visible?: boolean;
  locked?: boolean;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: { x: number; y: number; z: number };
  objectId?: string;
}

export interface NodeDropPayload {
  dragNodeId: string;
  targetNodeId: string;
  dropToGap: boolean;
  dropPosition: number;
}

export type AlignMode = 'center-x' | 'center-z' | 'ground-y';

export interface SceneTreeProps {
  sceneData: SceneNode[];
  selectedNodeId?: string;
  selectedNodeIds?: string[];
  onNodeSelect?: (nodeId: string, multi?: boolean) => void;
  onNodeVisibilityChange?: (nodeId: string, visible: boolean) => void;
  onNodeFocus?: (nodeId: string) => void;
  onNodeDuplicate?: (nodeId: string) => void;
  onNodeDelete?: (nodeId: string) => void;
  onNodeRename?: (nodeId: string, newName: string) => void;
  onNodeLockToggle?: (nodeId: string) => void;
  onNodeIsolateToggle?: (nodeId: string) => void;
  isolatedNodeId?: string | null;
  onAddBuiltinObject?: (kind: BuiltinAssetKind) => void;
  onNodeDrop?: (payload: NodeDropPayload) => void;
  onGroupSelected?: () => void;
  onUngroupNode?: (nodeId: string) => void;
  onAlignSelected?: (mode: AlignMode) => void;
  onBatchDelete?: () => void;
  onCollapsePanel?: () => void;
}
