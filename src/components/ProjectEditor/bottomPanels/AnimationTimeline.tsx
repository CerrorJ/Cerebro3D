/**
 * 专业交互式动画时间轴（AnimationTimeline）
 * 支持双模式：
 * 1. 多关键帧时间轴（Keyframe Track）：为任意对象在时间轴打 Position/Rotation/Scale/Color 关键帧并平滑插值播放
 * 2. 模型/旋转轨道（Clips）：控制导入的 GLB/FBX 骨骼动画与一键 360° 展示旋转动画
 */

import React, { useState } from 'react';
import { Button, Segmented, Select, Slider, Tooltip } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  RetweetOutlined,
  PlusOutlined,
  DeleteOutlined,
  KeyOutlined,
} from '@ant-design/icons';
import type { AnimationItem } from '@/components/ProjectEditor/rightPanels/types/AnimationPanel.types';
import type { KeyframeEasing, ObjectKeyframeTrack } from '@/services/keyframeEngine';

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
  onKeyframeEasingChange?: (objectId: string, easing: KeyframeEasing) => void;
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
  keyframeTracks = [],
  keyframeTime = 0,
  keyframeDuration = 6,
  keyframePlaying = false,
  onKeyframeTimeChange,
  onKeyframeDurationChange,
  onKeyframePlayToggle,
  onKeyframeStop,
  onAddKeyframe,
  onDeleteKeyframe,
  onKeyframeEasingChange,
}) => {
  const [mode, setMode] = useState<'keyframes' | 'clips'>(
    animations.length > 0 && keyframeTracks.length === 0 ? 'clips' : 'keyframes'
  );
  const [loopEnabled, setLoopEnabled] = useState(true);

  const activeAnim =
    animations.find((a) => a.id === selectedAnimationId) || animations[0] || null;

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(2).padStart(5, '0');
    return `${String(mins).padStart(2, '0')}:${rem}`;
  };

  const toSeconds = (dur: number) => (dur > 100 ? dur / 1000 : dur);
  const currentSec = activeAnim ? (toSeconds(activeAnim.duration) * (activeAnim.progress || 0)) / 100 : 0;

  return (
    <div className="studio-timeline">
      <div className="studio-timeline__transport">
        <div className="transport-left">
          <Segmented
            size="small"
            value={mode}
            onChange={(v) => setMode(v as 'keyframes' | 'clips')}
            options={[
              { label: `关键帧 (${keyframeTracks.length})`, value: 'keyframes' },
              { label: `动画剪辑 (${animations.length})`, value: 'clips' },
            ]}
          />

          {mode === 'keyframes' ? (
            <>
              <Tooltip title={keyframePlaying ? '暂停关键帧播放' : '播放关键帧动画'}>
                <button
                  className="transport-btn is-primary"
                  disabled={keyframeTracks.length === 0}
                  onClick={onKeyframePlayToggle}
                >
                  {keyframePlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                </button>
              </Tooltip>
              <Tooltip title="停止并回到 0.00s">
                <button className="transport-btn" onClick={onKeyframeStop}>
                  <StopOutlined />
                </button>
              </Tooltip>
              <span className="transport-timecode tabular-nums">
                {formatSeconds(keyframeTime)} / {formatSeconds(keyframeDuration)}
              </span>
            </>
          ) : (
            activeAnim && (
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
            )
          )}
        </div>

        <div className="transport-right">
          {mode === 'keyframes' ? (
            <>
              <Select
                size="small"
                value={keyframeDuration}
                style={{ width: 72 }}
                onChange={(v) => onKeyframeDurationChange?.(v)}
                options={[
                  { value: 4, label: '4.0s' },
                  { value: 6, label: '6.0s' },
                  { value: 10, label: '10.0s' },
                  { value: 15, label: '15.0s' },
                ]}
              />
              <Button
                size="small"
                type="primary"
                icon={<KeyOutlined />}
                disabled={!hasSelectedObject}
                onClick={onAddKeyframe}
              >
                {hasSelectedObject ? `在 ${keyframeTime.toFixed(1)}s 打关键帧` : '先选中对象打帧'}
              </Button>
            </>
          ) : (
            <>
              <Select
                size="small"
                value={playbackSpeed}
                style={{ width: 76 }}
                onChange={(v) => onSpeedChange?.(v)}
                options={[
                  { value: 0.25, label: '0.25x' },
                  { value: 0.5, label: '0.5x' },
                  { value: 1, label: '1.0x' },
                  { value: 1.5, label: '1.5x' },
                  { value: 2, label: '2.0x' },
                ]}
              />
              {onCreateTurntableAnimation && (
                <Button
                  size="small"
                  type="primary"
                  icon={<PlusOutlined />}
                  disabled={!hasSelectedObject}
                  onClick={onCreateTurntableAnimation}
                >
                  添加 360° 旋转轨道
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* 模式 1：多关键帧时间轴（标尺与下方轨道左列严格 190px 1:1 对齐，点击轨道可直接跳转时间） */}
      {mode === 'keyframes' && (
        <div className="studio-timeline__tracks" style={{ padding: '6px 12px 10px' }}>
          {/* 全局时间标尺与游标拖动条（与下方每条轨道严格左对齐） */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <div
              style={{
                width: 190,
                flexShrink: 0,
                fontSize: 11,
                color: 'var(--studio-text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>时间游标</span>
              <span className="tabular-nums" style={{ color: '#60a5fa', fontWeight: 600 }}>
                {keyframeTime.toFixed(2)}s
              </span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Slider
                min={0}
                max={keyframeDuration}
                step={0.05}
                value={keyframeTime}
                tooltip={{ formatter: (v) => `${Number(v || 0).toFixed(2)}s` }}
                onChange={(v) => onKeyframeTimeChange?.(v)}
                style={{ margin: '4px 0 2px' }}
              />
              <div
                className="tabular-nums"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 9,
                  color: 'var(--studio-text-muted)',
                  userSelect: 'none',
                }}
              >
                {[0, 0.25, 0.5, 0.75, 1].map((r) => (
                  <span key={r}>{(keyframeDuration * r).toFixed(1)}s</span>
                ))}
              </div>
            </div>
            <span style={{ width: 42, flexShrink: 0 }} />
          </div>

          {keyframeTracks.length === 0 ? (
            <div
              style={{
                fontSize: 11,
                color: 'var(--studio-text-muted)',
                textAlign: 'center',
                padding: '10px 0',
              }}
            >
              使用流程：① 选中任意 3D 物体 → ② 在 0.0s 点「打关键帧」→ ③ 拖动蓝色游标到 3.0s → ④ 在 3D 视口移动/旋转/改色物体 → ⑤ 再点「打关键帧」→ ⑥ 点 ▶ 播放！
            </div>
          ) : (
            keyframeTracks.map((track) => (
              <div
                key={track.objectId}
                className="timeline-track"
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: '6px 0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                    width: 190,
                    flexShrink: 0,
                  }}
                >
                  <span
                    className="track-name"
                    title={track.objectName}
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontSize: 11,
                    }}
                  >
                    {track.objectName}
                  </span>
                  <Select
                    size="small"
                    value={track.easing}
                    style={{ width: 82, flexShrink: 0 }}
                    onChange={(v) => onKeyframeEasingChange?.(track.objectId, v)}
                    options={[
                      { value: 'easeInOut', label: '缓入缓出' },
                      { value: 'linear', label: '线性匀速' },
                      { value: 'easeOutBack', label: '回弹动效' },
                    ]}
                  />
                </div>

                {/* 关键帧菱形节点轨道（点击任意处即可精确跳转时间） */}
                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                    onKeyframeTimeChange?.(parseFloat((ratio * keyframeDuration).toFixed(2)));
                  }}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    position: 'relative',
                    height: 24,
                    background: 'rgba(255,255,255,0.035)',
                    borderRadius: 4,
                    border: '1px solid var(--studio-border-subtle)',
                    cursor: 'pointer',
                  }}
                >
                  {/* 蓝色播放游标线 */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: `${Math.min(100, (keyframeTime / Math.max(0.1, keyframeDuration)) * 100)}%`,
                      width: 2,
                      background: '#3b82f6',
                      pointerEvents: 'none',
                    }}
                  />
                  {track.keyframes.map((kf) => {
                    const leftPct = Math.min(100, (kf.time / Math.max(0.1, keyframeDuration)) * 100);
                    return (
                      <Tooltip
                        key={kf.id}
                        title={`${kf.time.toFixed(2)}s（左键跳转该帧，右键删除该帧）`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onKeyframeTimeChange?.(kf.time);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onDeleteKeyframe?.(track.objectId, kf.id);
                          }}
                          style={{
                            position: 'absolute',
                            top: '50%',
                            left: `${leftPct}%`,
                            transform: 'translate(-50%, -50%) rotate(45deg)',
                            width: 10,
                            height: 10,
                            background: '#f59e0b',
                            border: '1.5px solid #fff',
                            borderRadius: 1,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      </Tooltip>
                    );
                  })}
                </div>

                <span
                  className="tabular-nums"
                  style={{
                    fontSize: 10,
                    color: 'var(--studio-text-muted)',
                    width: 42,
                    flexShrink: 0,
                    textAlign: 'right',
                  }}
                >
                  {track.keyframes.length} 帧
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* 模式 2：导入的模型动画与 360° 旋转轨道 */}
      {mode === 'clips' && (
        <div className="studio-timeline__tracks">
          {animations.length === 0 ? (
            <div className="studio-timeline-empty" style={{ padding: '16px 0' }}>
              <div className="timeline-empty-sub">
                导入带骨骼动画的 GLB/FBX 模型将自动出现在此处，也可点击右上角添加 360° 旋转轨道。
              </div>
            </div>
          ) : (
            animations.map((anim) => {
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
                    <span className="track-dur tabular-nums">
                      {toSeconds(anim.duration).toFixed(1)}s
                    </span>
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
                      value={Number((anim.progress || 0).toFixed(1))}
                      tooltip={{ formatter: (v) => `${v}%` }}
                      onChange={(val) => onProgressChange?.(anim.id, val)}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default AnimationTimeline;
