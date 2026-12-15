/**
 * 真实交互式动画时间轴（AnimationTimeline）
 * 支持查看动画轨道、播放/暂停/停止、循环、倍速、进度拖拽，并支持为选中对象一键生成 360° 旋转展示动画
 */

import React, { useState } from 'react';
import { Button, Select, Slider, Tooltip } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  RetweetOutlined,
  PlusOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import type { AnimationItem } from '@/components/ProjectEditor/rightPanels/types/AnimationPanel.types';

export interface StudioTimelineProps {
  animations?: AnimationItem[];
  selectedAnimationId?: string | null;
  playbackSpeed?: number;
  hasSelectedObject?: boolean;
  onSelectAnimation?: (id: string) => void;
  onPlay?: (id: string, loop?: boolean) => void;
  onPause?: (id: string) => void;
  onStop?: (id: string) => void;
  onDelete?: (id: string) => void;
  onProgressChange?: (id: string, progress: number) => void;
  onSpeedChange?: (speed: number) => void;
  onCreateTurntableAnimation?: () => void;
}

const AnimationTimeline: React.FC<StudioTimelineProps> = ({
  animations = [],
  selectedAnimationId,
  playbackSpeed = 1,
  hasSelectedObject = false,
  onSelectAnimation,
  onPlay,
  onPause,
  onStop,
  onDelete,
  onProgressChange,
  onSpeedChange,
  onCreateTurntableAnimation,
}) => {
  const [loopEnabled, setLoopEnabled] = useState(true);

  const activeAnim =
    animations.find((a) => a.id === selectedAnimationId) || animations[0] || null;

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(2).padStart(5, '0');
    return `${String(mins).padStart(2, '0')}:${rem}`;
  };

  if (animations.length === 0) {
    return (
      <div className="studio-timeline-empty">
        <div className="timeline-empty-title">当前场景暂无动画轨道</div>
        <div className="timeline-empty-sub">
          导入包含骨骼/关键帧动画的 GLB / FBX 模型后将自动载入轨道，或直接为选中对象创建 360° 展示旋转动画。
        </div>
        <Button
          size="small"
          type="primary"
          icon={<PlusOutlined />}
          disabled={!hasSelectedObject}
          onClick={onCreateTurntableAnimation}
        >
          {hasSelectedObject ? '为选中对象添加 360° 展示旋转动画' : '请先选中一个 3D 对象'}
        </Button>
      </div>
    );
  }

  const toSeconds = (dur: number) => (dur > 100 ? dur / 1000 : dur);
  const currentSec = activeAnim ? (toSeconds(activeAnim.duration) * (activeAnim.progress || 0)) / 100 : 0;

  return (
    <div className="studio-timeline">
      <div className="studio-timeline__transport">
        <div className="transport-left">
          {activeAnim && (
            <>
              {activeAnim.status === 'playing' ? (
                <Tooltip title="暂停">
                  <button
                    className="transport-btn is-primary"
                    onClick={() => onPause?.(activeAnim.id)}
                  >
                    <PauseCircleOutlined />
                  </button>
                </Tooltip>
              ) : (
                <Tooltip title="播放">
                  <button
                    className="transport-btn is-primary"
                    onClick={() => onPlay?.(activeAnim.id, loopEnabled)}
                  >
                    <PlayCircleOutlined />
                  </button>
                </Tooltip>
              )}

              <Tooltip title="停止并归零">
                <button className="transport-btn" onClick={() => onStop?.(activeAnim.id)}>
                  <StopOutlined />
                </button>
              </Tooltip>

              <Tooltip title={loopEnabled ? '循环播放已开启' : '单次播放'}>
                <button
                  className={`transport-btn ${loopEnabled ? 'is-active' : ''}`}
                  onClick={() => setLoopEnabled((v) => !v)}
                >
                  <RetweetOutlined />
                </button>
              </Tooltip>

              <span className="transport-timecode tabular-nums">
                {formatSeconds(currentSec)} / {formatSeconds(toSeconds(activeAnim.duration))}
              </span>
            </>
          )}
        </div>

        <div className="transport-right">
          <Select
            size="small"
            value={playbackSpeed}
            style={{ width: 78 }}
            onChange={(v) => onSpeedChange?.(v)}
            options={[
              { value: 0.25, label: '0.25x' },
              { value: 0.5, label: '0.5x' },
              { value: 1, label: '1.0x' },
              { value: 1.5, label: '1.5x' },
              { value: 2, label: '2.0x' },
            ]}
          />
          {hasSelectedObject && onCreateTurntableAnimation && (
            <Button size="small" icon={<PlusOutlined />} onClick={onCreateTurntableAnimation}>
              添加旋转轨道
            </Button>
          )}
        </div>
      </div>

      <div className="studio-timeline__tracks">
        {animations.map((anim) => {
          const isSelected = activeAnim?.id === anim.id;
          return (
            <div
              key={anim.id}
              className={`timeline-track ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelectAnimation?.(anim.id)}
            >
              <div className="timeline-track__meta">
                <span className={`track-status-dot status-${anim.status}`} />
                <span className="track-name" title={anim.name}>
                  {anim.name}
                </span>
                <span className="track-dur tabular-nums">{toSeconds(anim.duration).toFixed(1)}s</span>
                <button
                  className="track-del-btn"
                  title="删除轨道"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete?.(anim.id);
                  }}
                >
                  <DeleteOutlined />
                </button>
              </div>
              <div className="timeline-track__scrubber">
                <Slider
                  min={0}
                  max={100}
                  step={0.5}
                  value={anim.progress || 0}
                  tooltip={{ formatter: (val) => `${Number(val).toFixed(0)}%` }}
                  onChange={(val) => onProgressChange?.(anim.id, val)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AnimationTimeline;
