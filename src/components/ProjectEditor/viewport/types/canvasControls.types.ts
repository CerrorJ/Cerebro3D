import type { ViewType, CanvasSettings } from './Canvas3D.types';

export type SelectionState = 'partial' | 'all';
export type TransformToolMode = 'select' | 'translate' | 'rotate' | 'scale';
export type TransformSpace = 'world' | 'local';

export interface CanvasControlsProps {
  currentView: ViewType;
  settings: CanvasSettings;
  selectionState: SelectionState;
  transformMode: TransformToolMode;
  transformSpace: TransformSpace;
  snapEnabled: boolean;
  onTransformModeChange: (mode: TransformToolMode) => void;
  onTransformSpaceToggle: () => void;
  onSnapToggle: () => void;
  onViewReset: () => void;
  onZoomExtents: () => void;
  onToggleGrid: () => void;
  onViewChange: (view: ViewType) => void;
  onSelectionToggle: () => void;
}
