/**
 * 底部工作台抽屉（资产库 / 动画时间轴 / 控制台）
 */

import React, { useState, useCallback } from 'react';
import {
  AppstoreOutlined,
  PlaySquareOutlined,
  CodeOutlined,
  DownOutlined,
  UpOutlined,
} from '@ant-design/icons';
import type { BottomPanelProps, BottomPanelType } from './types';
import type { BuiltinAssetKind } from '@/services/primitiveFactory';
import type { SceneLightKind } from '@/services/interactionEngine';
import type { AnimationItem } from '@/components/ProjectEditor/rightPanels/types/AnimationPanel.types';
import AssetsPanel from './AssetsPanel';
import AnimationTimeline from './AnimationTimeline';
import ConsolePanel from './ConsolePanel';
import './styles/BottomPanel.scss';

export interface StudioBottomPanelProps extends BottomPanelProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  hasSelectedObject?: boolean;
  onAddBuiltinObject?: (kind: BuiltinAssetKind) => void;
  onApplyMaterialPreset?: (presetId: string) => void;
  onOpenImport?: () => void;
  onOpenTextModal?: () => void;
  onOpenSVGModal?: () => void;
  onAddBuiltinSVG?: (presetId: string) => void;
  onAddSceneLight?: (kind: SceneLightKind) => void;
  animations?: AnimationItem[];
  selectedAnimationId?: string | null;
  playbackSpeed?: number;
  onSelectAnimation?: (id: string) => void;
  onAnimationPlay?: (id: string, loop?: boolean) => void;
  onAnimationPause?: (id: string) => void;
  onAnimationStop?: (id: string) => void;
  onAnimationDelete?: (id: string) => void;
  onProgressChange?: (id: string, progress: number) => void;
  onSpeedChange?: (speed: number) => void;
  onCreateTurntableAnimation?: () => void;
  onClearLogs?: () => void;
}

const BottomPanel: React.FC<StudioBottomPanelProps> = ({
  defaultActiveType = 'assets',
  onTypeChange,
  height = 200,
  logs = [],
  isCollapsed: externalCollapsed,
  onToggleCollapse,
  hasSelectedObject,
  onAddBuiltinObject,
  onApplyMaterialPreset,
  onOpenImport,
  onOpenTextModal,
  onOpenSVGModal,
  onAddBuiltinSVG,
  onAddSceneLight,
  animations = [],
  selectedAnimationId,
  playbackSpeed,
  onSelectAnimation,
  onAnimationPlay,
  onAnimationPause,
  onAnimationStop,
  onAnimationDelete,
  onProgressChange,
  onSpeedChange,
  onCreateTurntableAnimation,
  onClearLogs,
}) => {
  const isCollapsed = externalCollapsed ?? height <= 38;
  const [activeType, setActiveType] = useState<BottomPanelType>(defaultActiveType);

  const handleSelectTab = useCallback(
    (type: BottomPanelType) => {
      setActiveType(type);
      onTypeChange?.(type);
      if (isCollapsed && onToggleCollapse) {
        onToggleCollapse();
      }
    },
    [onTypeChange, isCollapsed, onToggleCollapse]
  );

  const tabs: { key: BottomPanelType; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'assets', label: '资产库', icon: <AppstoreOutlined /> },
    {
      key: 'animation',
      label: '动画时间轴',
      icon: <PlaySquareOutlined />,
      count: animations.length > 0 ? animations.length : undefined,
    },
    {
      key: 'console',
      label: '控制台',
      icon: <CodeOutlined />,
      count: logs.length > 0 ? logs.length : undefined,
    },
  ];

  return (
    <div className="studio-bottom-panel" style={{ height }}>
      <div className="studio-bottom-panel__header">
        <div className="bottom-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`bottom-tab-btn ${activeType === tab.key && !isCollapsed ? 'is-active' : ''}`}
              onClick={() => handleSelectTab(tab.key)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="bottom-tab-count tabular-nums">{tab.count}</span>
              )}
            </button>
          ))}
        </div>

        {onToggleCollapse && (
          <button
            className="bottom-collapse-btn"
            onClick={onToggleCollapse}
            title={isCollapsed ? '展开底部面板' : '收起底部面板'}
          >
            {isCollapsed ? <UpOutlined /> : <DownOutlined />}
          </button>
        )}
      </div>

      {!isCollapsed && (
        <div className="studio-bottom-panel__body">
          {activeType === 'assets' && (
            <AssetsPanel
              hasSelectedObject={hasSelectedObject}
              onAddBuiltinObject={onAddBuiltinObject}
              onApplyMaterialPreset={onApplyMaterialPreset}
              onOpenImport={onOpenImport}
              onOpenTextModal={onOpenTextModal}
              onOpenSVGModal={onOpenSVGModal}
              onAddBuiltinSVG={onAddBuiltinSVG}
              onAddSceneLight={onAddSceneLight}
            />
          )}
          {activeType === 'animation' && (
            <AnimationTimeline
              animations={animations}
              selectedAnimationId={selectedAnimationId}
              playbackSpeed={playbackSpeed}
              hasSelectedObject={hasSelectedObject}
              onSelectAnimation={onSelectAnimation}
              onPlay={onAnimationPlay}
              onPause={onAnimationPause}
              onStop={onAnimationStop}
              onDelete={onAnimationDelete}
              onProgressChange={onProgressChange}
              onSpeedChange={onSpeedChange}
              onCreateTurntableAnimation={onCreateTurntableAnimation}
            />
          )}
          {activeType === 'console' && (
            <ConsolePanel logs={logs} onClearLogs={onClearLogs} />
          )}
        </div>
      )}
    </div>
  );
};

export default BottomPanel;
