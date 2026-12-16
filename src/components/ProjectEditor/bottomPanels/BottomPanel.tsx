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
import type { KeyframeEasing, KeyframePoint, ObjectKeyframeTrack } from '@/services/keyframeEngine';
import type { AnimationPresetKind } from '@/services/animationPresets';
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
  onCreateTurntableAnimation?: (presetKind?: AnimationPresetKind) => void;
  onClearLogs?: () => void;
  // 多关键帧时间轴
  keyframeTracks?: ObjectKeyframeTrack[];
  keyframeTime?: number;
  keyframeDuration?: number;
  keyframePlaying?: boolean;
  onKeyframeTimeChange?: (t: number) => void;
  onKeyframeDurationChange?: (dur: number) => void;
  onKeyframePlayToggle?: () => void;
  onKeyframeStop?: () => void;
  onAddKeyframe?: () => void;
  onDeleteKeyframe?: (objectId: string, keyframeId: string) => void;
  onUpdateKeyframe?: (objectId: string, keyframeId: string, patch: Partial<KeyframePoint>) => void;
  onRecaptureKeyframe?: (objectId: string, keyframeId: string) => void;
  onKeyframeEasingChange?: (objectId: string, easing: KeyframeEasing) => void;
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
  keyframeTracks,
  keyframeTime,
  keyframeDuration,
  keyframePlaying,
  onKeyframeTimeChange,
  onKeyframeDurationChange,
  onKeyframePlayToggle,
  onKeyframeStop,
  onAddKeyframe,
  onDeleteKeyframe,
  onUpdateKeyframe,
  onRecaptureKeyframe,
  onKeyframeEasingChange,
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
              keyframeTracks={keyframeTracks}
              keyframeTime={keyframeTime}
              keyframeDuration={keyframeDuration}
              keyframePlaying={keyframePlaying}
              onKeyframeTimeChange={onKeyframeTimeChange}
              onKeyframeDurationChange={onKeyframeDurationChange}
              onKeyframePlayToggle={onKeyframePlayToggle}
              onKeyframeStop={onKeyframeStop}
              onAddKeyframe={onAddKeyframe}
              onDeleteKeyframe={onDeleteKeyframe}
              onUpdateKeyframe={onUpdateKeyframe}
              onRecaptureKeyframe={onRecaptureKeyframe}
              onKeyframeEasingChange={onKeyframeEasingChange}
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
