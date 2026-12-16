/**
 * 视口悬浮控制条（Pro 完整版）
 * 集成：变换工具 + 视角与着色模式（PBR/素模/线框/法线）+ 空间测距 + 3D热点标注 + 相机机位书签
 */

import React, { useState } from 'react';
import { Tooltip, Dropdown, Popover, Input, Button } from 'antd';
import type { MenuProps } from 'antd';
import {
  HomeOutlined,
  ExpandOutlined,
  BorderInnerOutlined,
  BoxPlotOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  UpOutlined,
  DownOutlined,
  SelectOutlined,
  DragOutlined,
  SyncOutlined,
  FullscreenOutlined,
  GlobalOutlined,
  CompassOutlined,
  BlockOutlined,
  ApartmentOutlined,
  BorderlessTableOutlined,
  EyeOutlined,
  ColumnWidthOutlined,
  PushpinOutlined,
  BookOutlined,
  PlusOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import type { CanvasControlsProps, ViewType, TransformToolMode } from './types';
import type { ShadingMode } from './components/ViewportEnhancements';
import type { CameraBookmark, HotspotAnnotation } from '@/services/proExporter';

export interface ProCanvasControlsProps extends CanvasControlsProps {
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
  onSelectHotspot: (hotspot: HotspotAnnotation) => void;
  onDeleteHotspot: (id: string) => void;
}

const SHADING_OPTIONS: { key: ShadingMode; label: string }[] = [
  { key: 'pbr', label: 'PBR 实景' },
  { key: 'clay', label: '纯白素模 (Clay)' },
  { key: 'wireframe', label: '拓扑线框' },
  { key: 'normals', label: '法线视图' },
  { key: 'uv', label: 'UV 棋盘格' },
];

const CanvasControls: React.FC<ProCanvasControlsProps> = ({
  currentView,
  settings,
  selectionState,
  transformMode,
  transformSpace,
  snapEnabled,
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
  onSelectHotspot,
  onDeleteHotspot,
  onTransformModeChange,
  onTransformSpaceToggle,
  onSnapToggle,
  onViewReset,
  onZoomExtents,
  onToggleGrid,
  onViewChange,
  onSelectionToggle,
}) => {
  const [newBookmarkName, setNewBookmarkName] = useState('');

  const viewOptions = [
    { value: 'perspective', label: '透视 (0)', icon: <BoxPlotOutlined /> },
    { value: 'front', label: '前视图 (1)', icon: <ArrowUpOutlined /> },
    { value: 'back', label: '后视图', icon: <ArrowDownOutlined /> },
    { value: 'left', label: '左视图', icon: <ArrowLeftOutlined /> },
    { value: 'right', label: '右视图 (3)', icon: <ArrowRightOutlined /> },
    { value: 'top', label: '顶视图 (7)', icon: <UpOutlined /> },
    { value: 'bottom', label: '底视图', icon: <DownOutlined /> },
  ];

  const transformTools: { mode: TransformToolMode; label: string; icon: React.ReactNode }[] = [
    { mode: 'select', label: '选择模式 (Q)', icon: <SelectOutlined /> },
    { mode: 'translate', label: '移动 (W)', icon: <DragOutlined /> },
    { mode: 'rotate', label: '旋转 (E)', icon: <SyncOutlined /> },
    { mode: 'scale', label: '缩放 (R)', icon: <FullscreenOutlined /> },
  ];

  const currentViewOption =
    viewOptions.find((opt) => opt.value === currentView) || viewOptions[0];
  const currentShadingLabel =
    SHADING_OPTIONS.find((s) => s.key === shadingMode)?.label.replace(/\s*\(.+\)/, '') || 'PBR 实景';

  const viewMenuItems: MenuProps['items'] = viewOptions.map((option) => ({
    key: option.value,
    label: (
      <div className="view-menu-item">
        {option.icon}
        <span>{option.label}</span>
      </div>
    ),
    onClick: () => onViewChange(option.value as ViewType),
  }));

  const shadingMenuItems: MenuProps['items'] = SHADING_OPTIONS.map((opt) => ({
    key: opt.key,
    label: opt.label,
    onClick: () => onShadingModeChange(opt.key),
  }));

  const handleAddBookmark = () => {
    const name = newBookmarkName.trim() || `机位 ${bookmarks.length + 1}`;
    onSaveBookmark(name);
    setNewBookmarkName('');
  };

  const bookmarksPopover = (
    <div className="viewport-popover-box">
      <div className="popover-head">
        <span>相机机位书签</span>
        {bookmarks.length >= 2 && (
          <Button size="small" type="link" icon={<PlayCircleOutlined />} onClick={onPlayBookmarkTour}>
            巡游播放
          </Button>
        )}
      </div>
      <div className="popover-input-row">
        <Input
          size="small"
          placeholder="输入机位名称，如：正面特写"
          value={newBookmarkName}
          onChange={(e) => setNewBookmarkName(e.target.value)}
          onPressEnter={handleAddBookmark}
        />
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAddBookmark}>
          保存
        </Button>
      </div>
      {bookmarks.length === 0 ? (
        <div className="popover-empty">暂无已存机位，调整视角后点击保存</div>
      ) : (
        <div className="popover-list">
          {bookmarks.map((bm) => (
            <div key={bm.id} className="popover-list-item" onClick={() => onSelectBookmark(bm)}>
              <span className="item-name">{bm.name}</span>
              <button
                type="button"
                className="item-del"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteBookmark(bm.id);
                }}
              >
                <DeleteOutlined />
              </button>
            </div>
          ))}
        </div>
      )}

      {hotspots.length > 0 && (
        <>
          <div className="popover-head" style={{ marginTop: 10 }}>
            <span>3D 热点标注 ({hotspots.length})</span>
          </div>
          <div className="popover-list">
            {hotspots.map((hs, i) => (
              <div key={hs.id} className="popover-list-item" onClick={() => onSelectHotspot(hs)}>
                <span className="item-name">
                  {i + 1}. {hs.title}
                </span>
                <button
                  type="button"
                  className="item-del"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteHotspot(hs.id);
                  }}
                >
                  <DeleteOutlined />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="canvas-controls">
      {/* 1. 变换工具胶囊（移动端预览隐藏） */}
      <div className="viewport-pill viewport-desktop-only">
        {transformTools.map((tool) => (
          <Tooltip key={tool.mode} title={tool.label} placement="bottom">
            <button
              className={`control-btn ${
                interactionMode === 'normal' && transformMode === tool.mode ? 'active' : ''
              }`}
              onClick={() => {
                onInteractionModeChange('normal');
                onTransformModeChange(tool.mode);
              }}
              aria-label={tool.label}
            >
              {tool.icon}
            </button>
          </Tooltip>
        ))}

        <span className="pill-divider" />

        <Tooltip
          title={`坐标系：${transformSpace === 'world' ? '世界 (World)' : '本地 (Local)'} (X)`}
          placement="bottom"
        >
          <button
            className={`control-btn control-btn--text ${transformSpace === 'local' ? 'active' : ''}`}
            onClick={onTransformSpaceToggle}
          >
            {transformSpace === 'world' ? <GlobalOutlined /> : <CompassOutlined />}
            <span>{transformSpace === 'world' ? '世界' : '本地'}</span>
          </button>
        </Tooltip>

        <Tooltip title={snapEnabled ? '关闭网格吸附' : '开启网格吸附'} placement="bottom">
          <button
            className={`control-btn ${snapEnabled ? 'active' : ''}`}
            onClick={onSnapToggle}
            aria-label="网格吸附"
          >
            <BorderlessTableOutlined />
          </button>
        </Tooltip>
      </div>

      {/* 2. 视角与着色模式胶囊 */}
      <div className="viewport-pill">
        <Dropdown menu={{ items: viewMenuItems }} trigger={['click']} placement="bottomLeft">
          <Tooltip title="切换相机视角" placement="bottom">
            <button className="control-btn control-btn--text">
              {currentViewOption.icon}
              <span>{currentViewOption.label.replace(/\s*\(.+\)/, '')}</span>
            </button>
          </Tooltip>
        </Dropdown>

        <Dropdown menu={{ items: shadingMenuItems }} trigger={['click']} placement="bottomLeft">
          <Tooltip title="切换视口渲染着色模式（PBR/素模/线框/法线）" placement="bottom">
            <button
              className={`control-btn control-btn--text ${shadingMode !== 'pbr' ? 'active' : ''}`}
            >
              <EyeOutlined />
              <span>{currentShadingLabel}</span>
            </button>
          </Tooltip>
        </Dropdown>

        <span className="pill-divider" />

        <Tooltip title="聚焦选中 / 适配全部 (F)" placement="bottom">
          <button className="control-btn" onClick={onZoomExtents} aria-label="聚焦">
            <ExpandOutlined />
          </button>
        </Tooltip>

        <Tooltip title="重置默认视角 (Home)" placement="bottom">
          <button className="control-btn" onClick={onViewReset} aria-label="重置视角">
            <HomeOutlined />
          </button>
        </Tooltip>

        <Tooltip title={settings.gridVisible ? '隐藏参考网格 (G)' : '显示参考网格 (G)'} placement="bottom">
          <button
            className={`control-btn ${settings.gridVisible ? 'active' : ''}`}
            onClick={onToggleGrid}
            aria-label="切换网格"
          >
            <BorderInnerOutlined />
          </button>
        </Tooltip>

        <Tooltip
          title={
            selectionState === 'all'
              ? '当前：整模选择（点击切换为子网格选择）'
              : '当前：子网格选择（点击切换为整模选择）'
          }
          placement="bottom"
        >
          <button
            className={`control-btn control-btn--text viewport-desktop-only ${selectionState === 'partial' ? 'active' : ''}`}
            onClick={onSelectionToggle}
          >
            {selectionState === 'all' ? <BlockOutlined /> : <ApartmentOutlined />}
            <span>{selectionState === 'all' ? '整模' : '子网格'}</span>
          </button>
        </Tooltip>
      </div>

      {/* 3. 专业测量 / 热点标注 / 机位书签胶囊 */}
      <div className="viewport-pill">
        <Tooltip title="空间两点测距（点击模型表面两点测量精确距离）" placement="bottom">
          <button
            className={`control-btn control-btn--text viewport-desktop-only ${interactionMode === 'measure' ? 'active' : ''}`}
            onClick={() =>
              onInteractionModeChange(interactionMode === 'measure' ? 'normal' : 'measure')
            }
          >
            <ColumnWidthOutlined />
            <span>测距</span>
          </button>
        </Tooltip>

        <Tooltip title="3D 热点标注（点击模型表面打标签并绑定机位）" placement="bottom">
          <button
            className={`control-btn control-btn--text viewport-desktop-only ${interactionMode === 'annotate' ? 'active' : ''}`}
            onClick={() =>
              onInteractionModeChange(interactionMode === 'annotate' ? 'normal' : 'annotate')
            }
          >
            <PushpinOutlined />
            <span>标注</span>
          </button>
        </Tooltip>

        <Popover
          content={bookmarksPopover}
          trigger="click"
          placement="bottomRight"
          overlayClassName="studio-viewport-popover"
        >
          <Tooltip title="相机机位书签与热点导览" placement="bottom">
            <button
              className={`control-btn control-btn--text ${bookmarks.length > 0 ? 'has-badge' : ''}`}
            >
              <BookOutlined />
              <span>机位{bookmarks.length > 0 ? ` (${bookmarks.length})` : ''}</span>
            </button>
          </Tooltip>
        </Popover>
      </div>
    </div>
  );
};

export default CanvasControls;
