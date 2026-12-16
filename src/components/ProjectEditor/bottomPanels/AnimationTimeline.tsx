/**
 * 专业交互式动画时间轴（AnimationTimeline）
 * 支持双模式：
 * 1. 多关键帧时间轴（Keyframe Track）：为任意对象在时间轴打 Position/Rotation/Scale/Color 关键帧并平滑插值播放
 * 2. 模型/旋转轨道（Clips）：控制导入的 GLB/FBX 骨骼动画与一键 360° 展示旋转动画
 */

import React, { useState } from 'react';
import { Button, ColorPicker, Dropdown, InputNumber, Popover, Segmented, Select, Slider, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  RetweetOutlined,
  PlusOutlined,
  DeleteOutlined,
  KeyOutlined,
  SyncOutlined,
  DownOutlined,
} from '@ant-design/icons';
import type { AnimationItem } from '@/components/ProjectEditor/rightPanels/types/AnimationPanel.types';
import type { KeyframeEasing, KeyframePoint, ObjectKeyframeTrack } from '@/services/keyframeEngine';
import { ANIMATION_PRESETS, type AnimationPresetKind } from '@/services/animationPresets';

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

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
  onCreateTurntableAnimation?: (presetKind?: AnimationPresetKind) => void;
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
  onUpdateKeyframe,
  onRecaptureKeyframe,
  onKeyframeEasingChange,
}) => {
  const [editingKfKey, setEditingKfKey] = useState<string | null>(null);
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
                <Dropdown
                  disabled={!hasSelectedObject}
                  trigger={['click']}
                  placement="topRight"
                  menu={{
                    items: ANIMATION_PRESETS.map((preset) => ({
                      key: preset.kind,
                      label: (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 196 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--studio-text)' }}>
                              {preset.name}
                            </span>
                            <span className="tabular-nums" style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>
                              {preset.durationSec.toFixed(1)}s
                            </span>
                          </div>
                          <span style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>
                            {preset.description}
                          </span>
                        </div>
                      ),
                      onClick: () => onCreateTurntableAnimation(preset.kind),
                    })) as MenuProps['items'],
                  }}
                >
                  <Button
                    size="small"
                    type="primary"
                    icon={<PlusOutlined />}
                    disabled={!hasSelectedObject}
                  >
                    {hasSelectedObject ? (
                      <>
                        添加预设动画 <DownOutlined style={{ fontSize: 9, marginLeft: 2 }} />
                      </>
                    ) : (
                      '先选中对象添加动画'
                    )}
                  </Button>
                </Dropdown>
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
                    const kfKey = `${track.objectId}:${kf.id}`;
                    const isEditing = editingKfKey === kfKey;
                    const rotDeg = {
                      x: parseFloat((kf.rotation.x * RAD_TO_DEG).toFixed(1)),
                      y: parseFloat((kf.rotation.y * RAD_TO_DEG).toFixed(1)),
                      z: parseFloat((kf.rotation.z * RAD_TO_DEG).toFixed(1)),
                    };

                    const popoverContent = (
                      <div
                        style={{ width: 276, display: 'flex', flexDirection: 'column', gap: 9 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--studio-text)' }}>
                            {track.objectName} · 关键帧属性
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 11, color: 'var(--studio-text-muted)' }}>时间</span>
                            <InputNumber
                              size="small"
                              min={0}
                              max={keyframeDuration}
                              step={0.1}
                              value={kf.time}
                              suffix="s"
                              style={{ width: 74 }}
                              onChange={(v) =>
                                typeof v === 'number' &&
                                onUpdateKeyframe?.(track.objectId, kf.id, {
                                  time: parseFloat(Math.max(0, Math.min(keyframeDuration, v)).toFixed(2)),
                                })
                              }
                            />
                          </div>
                        </div>

                        {/* 位置 XYZ */}
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                            位置 Position (m)
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                            {(['x', 'y', 'z'] as const).map((axis) => (
                              <InputNumber
                                key={axis}
                                size="small"
                                step={0.1}
                                prefix={
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 600,
                                      color:
                                        axis === 'x' ? '#ef4444' : axis === 'y' ? '#22c55e' : '#3b82f6',
                                    }}
                                  >
                                    {axis.toUpperCase()}
                                  </span>
                                }
                                value={kf.position[axis]}
                                style={{ width: '100%' }}
                                onChange={(v) =>
                                  typeof v === 'number' &&
                                  onUpdateKeyframe?.(track.objectId, kf.id, {
                                    position: { ...kf.position, [axis]: parseFloat(v.toFixed(3)) },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        {/* 旋转 XYZ (角度°) */}
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                            旋转 Rotation (°)
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                            {(['x', 'y', 'z'] as const).map((axis) => (
                              <InputNumber
                                key={axis}
                                size="small"
                                step={15}
                                prefix={
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 600,
                                      color:
                                        axis === 'x' ? '#ef4444' : axis === 'y' ? '#22c55e' : '#3b82f6',
                                    }}
                                  >
                                    {axis.toUpperCase()}
                                  </span>
                                }
                                value={rotDeg[axis]}
                                style={{ width: '100%' }}
                                onChange={(v) =>
                                  typeof v === 'number' &&
                                  onUpdateKeyframe?.(track.objectId, kf.id, {
                                    rotation: {
                                      ...kf.rotation,
                                      [axis]: parseFloat((v * DEG_TO_RAD).toFixed(4)),
                                    },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        {/* 缩放 XYZ */}
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--studio-text-secondary)', marginBottom: 4 }}>
                            缩放 Scale
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                            {(['x', 'y', 'z'] as const).map((axis) => (
                              <InputNumber
                                key={axis}
                                size="small"
                                min={0.05}
                                step={0.1}
                                prefix={
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 600,
                                      color:
                                        axis === 'x' ? '#ef4444' : axis === 'y' ? '#22c55e' : '#3b82f6',
                                    }}
                                  >
                                    {axis.toUpperCase()}
                                  </span>
                                }
                                value={kf.scale[axis]}
                                style={{ width: '100%' }}
                                onChange={(v) =>
                                  typeof v === 'number' &&
                                  onUpdateKeyframe?.(track.objectId, kf.id, {
                                    scale: { ...kf.scale, [axis]: parseFloat(Math.max(0.05, v).toFixed(3)) },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        {/* 表面颜色 */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>
                            表面颜色 Color
                          </span>
                          <ColorPicker
                            size="small"
                            showText
                            value={kf.color || '#d4a656'}
                            onChange={(c) =>
                              onUpdateKeyframe?.(track.objectId, kf.id, {
                                color: c.toHexString(),
                              })
                            }
                          />
                        </div>

                        {/* 一键快捷变化 */}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 1fr)',
                            gap: 5,
                            paddingTop: 6,
                            borderTop: '1px solid var(--studio-border-subtle)',
                          }}
                        >
                          <Button
                            size="small"
                            onClick={() =>
                              onUpdateKeyframe?.(track.objectId, kf.id, {
                                position: {
                                  ...kf.position,
                                  y: parseFloat((kf.position.y + 1).toFixed(3)),
                                },
                              })
                            }
                          >
                            上浮 +1m
                          </Button>
                          <Button
                            size="small"
                            onClick={() =>
                              onUpdateKeyframe?.(track.objectId, kf.id, {
                                rotation: {
                                  ...kf.rotation,
                                  y: parseFloat((kf.rotation.y + Math.PI).toFixed(4)),
                                },
                              })
                            }
                          >
                            Y 转 +180°
                          </Button>
                          <Button
                            size="small"
                            onClick={() =>
                              onUpdateKeyframe?.(track.objectId, kf.id, {
                                scale: {
                                  x: parseFloat((kf.scale.x * 1.25).toFixed(3)),
                                  y: parseFloat((kf.scale.y * 1.25).toFixed(3)),
                                  z: parseFloat((kf.scale.z * 1.25).toFixed(3)),
                                },
                              })
                            }
                          >
                            放大 1.25×
                          </Button>
                        </div>

                        {/* 同步视口 / 删除此帧 */}
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Button
                            size="small"
                            icon={<SyncOutlined />}
                            style={{ flex: 1 }}
                            onClick={() => onRecaptureKeyframe?.(track.objectId, kf.id)}
                          >
                            同步视口当前姿态
                          </Button>
                          <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => {
                              setEditingKfKey(null);
                              onDeleteKeyframe?.(track.objectId, kf.id);
                            }}
                          >
                            删除
                          </Button>
                        </div>
                      </div>
                    );

                    return (
                      <Popover
                        key={kf.id}
                        trigger="click"
                        placement="top"
                        open={isEditing}
                        onOpenChange={(open) => setEditingKfKey(open ? kfKey : null)}
                        content={popoverContent}
                      >
                        <Tooltip
                          title={
                            isEditing
                              ? ''
                              : `${kf.time.toFixed(2)}s（点击编辑位置/旋转/缩放/颜色，右键删除）`
                          }
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onKeyframeTimeChange?.(kf.time);
                              setEditingKfKey(isEditing ? null : kfKey);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setEditingKfKey(null);
                              onDeleteKeyframe?.(track.objectId, kf.id);
                            }}
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: `${leftPct}%`,
                              transform: `translate(-50%, -50%) rotate(45deg) scale(${isEditing ? 1.22 : 1})`,
                              width: 10,
                              height: 10,
                              background: isEditing ? '#3b82f6' : '#f59e0b',
                              border: '1.5px solid #fff',
                              borderRadius: 1,
                              cursor: 'pointer',
                              padding: 0,
                              transition: 'transform 0.12s ease, background-color 0.12s ease',
                            }}
                          />
                        </Tooltip>
                      </Popover>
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
