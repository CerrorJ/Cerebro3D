/**
 * Canvas3D 视口容器组件（Pro 完整版）
 * 集成：文件直接拖入画布导入、3D视口右键菜单、着色模式、测距/标注/孤立悬浮状态条、录制进度指示
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { ImportOutlined } from '@ant-design/icons';
import ViewportScene from './ViewportScene';
import CanvasControls from './CanvasControls';
import RenderStats from './RenderStats';
import type { Canvas3DProps, ViewType, CanvasSettings } from './types/Canvas3D.types';
import type { CameraControlRef } from './types/viewportScene.types';
import type { SelectionState, TransformToolMode, TransformSpace } from './types/canvasControls.types';
import type {
  ShadingMode,
  MeasurePoint,
  ViewportExportHandle,
} from './components/ViewportEnhancements';
import type { CameraBookmark, HotspotAnnotation } from '@/services/proExporter';
import type { ObjectInteractionConfig } from '@/services/interactionEngine';
import type { ObjectKeyframeTrack } from '@/services/keyframeEngine';
import { useRenderStats } from '@/hooks/three/useRenderStats';
import { loadPreferences } from '@/services/projectStorage';
import './styles/Canvas3D.scss';

const VIEW_OPTIONS = [
  { value: 'perspective', label: '透视' },
  { value: 'front', label: '前视' },
  { value: 'back', label: '后视' },
  { value: 'left', label: '左视' },
  { value: 'right', label: '右视' },
  { value: 'top', label: '顶视' },
  { value: 'bottom', label: '底视' },
];

export interface ProCanvas3DProps extends Canvas3DProps {
  shadingMode: ShadingMode;
  onShadingModeChange: (mode: ShadingMode) => void;
  interactionMode: 'normal' | 'measure' | 'annotate';
  onInteractionModeChange: (mode: 'normal' | 'measure' | 'annotate') => void;
  bookmarks: CameraBookmark[];
  onSaveBookmark: (name: string) => void;
  onSelectBookmark: (bookmark: CameraBookmark) => void;
  onDeleteBookmark: (id: string) => void;
  onPlayBookmarkTour: () => void;
  hotspots: HotspotAnnotation[];
  activeHotspotId: string | null;
  onSelectHotspot: (hotspot: HotspotAnnotation) => void;
  onDeleteHotspot: (id: string) => void;
  onSurfacePick: (point: { x: number; y: number; z: number }) => void;
  measurePoints: MeasurePoint[];
  onClearMeasure: () => void;
  isolatedNodeName?: string | null;
  onExitIsolate?: () => void;
  recordingProgress?: number | null;
  exportRef?: React.MutableRefObject<ViewportExportHandle | null>;
  onDropFiles?: (files: File[]) => void;
  viewportContextMenu?: MenuProps['items'];
  previewMode?: boolean;
  onExitPreviewMode?: () => void;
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

const Canvas3D: React.FC<ProCanvas3DProps> = ({
  width = '100%',
  height = '100%',
  className = '',
  backgroundColor = '#16181d',
  enableGrid,
  enableStats = false,
  cleanMode = false,
  scene3DService,
  cameraControlRef: externalCameraRef,
  onTransformChange,
  onTransformCommit,
  onFocusSelected,
  shadingMode,
  onShadingModeChange,
  interactionMode,
  onInteractionModeChange,
  bookmarks,
  onSaveBookmark,
  onSelectBookmark,
  onDeleteBookmark,
  onPlayBookmarkTour,
  hotspots,
  activeHotspotId,
  onSelectHotspot,
  onDeleteHotspot,
  onSurfacePick,
  measurePoints,
  onClearMeasure,
  isolatedNodeName,
  onExitIsolate,
  recordingProgress,
  exportRef,
  onDropFiles,
  viewportContextMenu,
  previewMode = false,
  onExitPreviewMode,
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
  const prefs = loadPreferences();

  const [currentView, setCurrentView] = useState<ViewType>('perspective');
  const [selectionState, setSelectionState] = useState<SelectionState>('all');
  const [transformMode, setTransformMode] = useState<TransformToolMode>(prefs.defaultTransformMode);
  const [transformSpace, setTransformSpace] = useState<TransformSpace>(prefs.defaultTransformSpace);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(prefs.snapEnabled);
  const [isDragOver, setIsDragOver] = useState(false);

  const { stats } = useRenderStats(scene3DService);
  const internalCameraRef = useRef<CameraControlRef | null>(null);
  const cameraControlRef = externalCameraRef || internalCameraRef;

  const [settings, setSettings] = useState<CanvasSettings>({
    gridVisible: enableGrid ?? prefs.defaultGridVisible,
    axisVisible: false,
    backgroundColor,
    cameraPosition: [6, 4, 6],
  });

  const handleViewReset = useCallback(() => {
    cameraControlRef.current?.resetCamera();
    setCurrentView('perspective');
  }, [cameraControlRef]);

  const handleZoomExtents = useCallback(() => {
    if (onFocusSelected) {
      onFocusSelected();
    } else {
      cameraControlRef.current?.zoomToFitAll();
    }
  }, [onFocusSelected, cameraControlRef]);

  const handleToggleGrid = useCallback(() => {
    setSettings((prev) => ({ ...prev, gridVisible: !prev.gridVisible }));
  }, []);

  const handleViewChange = useCallback(
    (view: ViewType) => {
      cameraControlRef.current?.setView(view);
      setCurrentView(view);
    },
    [cameraControlRef]
  );

  const handleSelectionToggle = useCallback(() => {
    setSelectionState((prev) => (prev === 'all' ? 'partial' : 'all'));
  }, []);

  const handleTransformSpaceToggle = useCallback(() => {
    setTransformSpace((prev) => (prev === 'world' ? 'local' : 'world'));
  }, []);

  const handleSnapToggle = useCallback(() => {
    setSnapEnabled((prev) => !prev);
  }, []);

  // 视口快捷键（Q/W/E/R/X/G/F/Escape）
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      switch (event.key.toLowerCase()) {
        case 'escape':
          if (interactionMode !== 'normal') {
            onInteractionModeChange('normal');
          }
          break;
        case 'q':
          event.preventDefault();
          onInteractionModeChange('normal');
          setTransformMode('select');
          break;
        case 'w':
          event.preventDefault();
          onInteractionModeChange('normal');
          setTransformMode('translate');
          break;
        case 'e':
          event.preventDefault();
          onInteractionModeChange('normal');
          setTransformMode('rotate');
          break;
        case 'r':
          event.preventDefault();
          onInteractionModeChange('normal');
          setTransformMode('scale');
          break;
        case 'x':
          event.preventDefault();
          setTransformSpace((prev) => (prev === 'world' ? 'local' : 'world'));
          break;
        case 'g':
          event.preventDefault();
          setSettings((prev) => ({ ...prev, gridVisible: !prev.gridVisible }));
          break;
        case 'f':
          event.preventDefault();
          handleZoomExtents();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleZoomExtents, interactionMode, onInteractionModeChange]);

  const handleDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDragOver) setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length > 0) {
      onDropFiles?.(files);
    }
  };

  const canvasBody = (
    <div
      className={`canvas-3d ${className} ${interactionMode !== 'normal' ? `mode-${interactionMode}` : ''}`}
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {!cleanMode && !previewMode && (
        <CanvasControls
          currentView={currentView}
          settings={settings}
          selectionState={selectionState}
          transformMode={transformMode}
          transformSpace={transformSpace}
          snapEnabled={snapEnabled}
          shadingMode={shadingMode}
          onShadingModeChange={onShadingModeChange}
          interactionMode={interactionMode}
          onInteractionModeChange={onInteractionModeChange}
          bookmarks={bookmarks}
          onSaveBookmark={onSaveBookmark}
          onSelectBookmark={onSelectBookmark}
          onDeleteBookmark={onDeleteBookmark}
          onPlayBookmarkTour={onPlayBookmarkTour}
          hotspots={hotspots}
          onSelectHotspot={onSelectHotspot}
          onDeleteHotspot={onDeleteHotspot}
          onTransformModeChange={setTransformMode}
          onTransformSpaceToggle={handleTransformSpaceToggle}
          onSnapToggle={handleSnapToggle}
          onViewReset={handleViewReset}
          onZoomExtents={handleZoomExtents}
          onToggleGrid={handleToggleGrid}
          onViewChange={handleViewChange}
          onSelectionToggle={handleSelectionToggle}
        />
      )}

      {/* 交互预览模式顶部浮条 */}
      {previewMode && (
        <div className="viewport-recording-pill" style={{ borderColor: 'rgba(59, 130, 246, 0.65)' }}>
          <span className="rec-dot" style={{ background: '#3b82f6' }} />
          <span>交互预览模式 · 点击或悬停模型触发无代码状态动画</span>
          <button
            type="button"
            onClick={onExitPreviewMode}
            style={{
              marginLeft: 8,
              padding: '2px 8px',
              borderRadius: 4,
              background: '#3b82f6',
              color: '#fff',
              fontSize: 11,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            返回编辑
          </button>
        </div>
      )}

      {/* 360° 录制状态条 */}
      {recordingProgress !== null && recordingProgress !== undefined && (
        <div className="viewport-recording-pill tabular-nums">
          <span className="rec-dot" />
          正在录制 360° 展示视频 {recordingProgress}%
        </div>
      )}

      {/* 左下角交互状态提示条（孤立 / 测距 / 标注） */}
      {!cleanMode && (isolatedNodeName || interactionMode !== 'normal') && (
        <div className="viewport-mode-banners">
          {isolatedNodeName && (
            <div className="mode-banner is-isolate">
              <span>孤立查看：{isolatedNodeName}</span>
              <button type="button" onClick={onExitIsolate}>
                退出 (/)
              </button>
            </div>
          )}
          {interactionMode === 'measure' && (
            <div className="mode-banner is-measure">
              <span>空间测距：点击模型表面两点（已选 {measurePoints.length}/2）</span>
              {measurePoints.length > 0 && (
                <button type="button" onClick={onClearMeasure}>
                  重置
                </button>
              )}
              <button type="button" onClick={() => onInteractionModeChange('normal')}>
                退出 (ESC)
              </button>
            </div>
          )}
          {interactionMode === 'annotate' && (
            <div className="mode-banner is-annotate">
              <span>热点标注：点击模型任意表面放置 3D 编号标签</span>
              <button type="button" onClick={() => onInteractionModeChange('normal')}>
                退出 (ESC)
              </button>
            </div>
          )}
        </div>
      )}

      {/* 拖拽导入提示遮罩 */}
      {isDragOver && (
        <div className="viewport-drop-overlay">
          <div className="drop-overlay-card">
            <ImportOutlined className="drop-icon" />
            <div className="drop-title">释放文件以直接导入 3D 场景</div>
            <div className="drop-sub">支持 GLB / GLTF / FBX / OBJ / STL / PLY / ZIP</div>
          </div>
        </div>
      )}

      <ViewportScene
        backgroundColor={backgroundColor}
        enableGrid={cleanMode || previewMode ? false : settings.gridVisible}
        enableStats={enableStats}
        enableFog={false}
        fogNear={10}
        fogFar={100}
        scene3DService={scene3DService}
        cameraControlRef={cameraControlRef}
        onViewChange={setCurrentView}
        selectionState={selectionState}
        transformMode={cleanMode || previewMode ? 'select' : transformMode}
        transformSpace={transformSpace}
        snapEnabled={snapEnabled}
        snapTranslateStep={prefs.snapTranslateStep}
        snapRotateDegrees={prefs.snapRotateDegrees}
        onTransformChange={onTransformChange}
        onTransformCommit={onTransformCommit}
        shadingMode={shadingMode}
        interactionMode={previewMode ? 'normal' : interactionMode}
        hotspots={hotspots}
        activeHotspotId={activeHotspotId}
        onSelectHotspot={onSelectHotspot}
        onSurfacePick={onSurfacePick}
        measurePoints={measurePoints}
        exportRef={exportRef}
        previewMode={previewMode}
        interactions={interactions}
        activeInteractionIds={activeInteractionIds}
        onPreviewClick={onPreviewClick}
        onPreviewHover={onPreviewHover}
        keyframeTracks={keyframeTracks}
        keyframeTime={keyframeTime}
        keyframeDuration={keyframeDuration}
        keyframePlaying={keyframePlaying}
        onKeyframeTimeTick={onKeyframeTimeTick}
        gizmoRightMargin={gizmoRightMargin}
        gizmoTopMargin={gizmoTopMargin}
      />

      {!cleanMode && !previewMode && (
        <RenderStats currentView={currentView} viewOptions={VIEW_OPTIONS} stats={stats} />
      )}
    </div>
  );

  if (viewportContextMenu && viewportContextMenu.length > 0 && !cleanMode && !previewMode) {
    return (
      <Dropdown menu={{ items: viewportContextMenu }} trigger={['contextMenu']}>
        {canvasBody}
      </Dropdown>
    );
  }

  return canvasBody;
};

export default Canvas3D;
