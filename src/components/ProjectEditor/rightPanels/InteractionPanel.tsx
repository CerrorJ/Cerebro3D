/**
 * 交互与独立光源属性面板（InteractionPanel）
 * - 支持无代码状态与触发器（默认态 <-> 交互态，点击/悬停平滑过渡）
 * - 选中独立场景光源节点时，直接展示光源颜色/强度/距离/角度/阴影实时调节
 */

import React, { useState } from 'react';
import { Button, ColorPicker, Input, InputNumber, Segmented, Slider, Switch, Tag } from 'antd';
import {
  BulbOutlined,
  PlayCircleOutlined,
  ThunderboltOutlined,
  BgColorsOutlined,
  PlusOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import {
  DEFAULT_INTERACTION_CONFIG,
  INTERACTION_PRESETS,
  type ObjectInteractionConfig,
  type SceneLightKind,
  type SceneLightParams,
} from '@/services/interactionEngine';
import type { SceneVariant } from '@/services/variantManager';

export interface InteractionPanelProps {
  objectName?: string;
  interactionConfig?: ObjectInteractionConfig;
  onInteractionChange?: (next: ObjectInteractionConfig) => void;
  onEnterPreviewMode?: () => void;
  // 若当前选中的是独立可拖拽光源节点，显示光源参数编辑
  sceneLightKind?: SceneLightKind | null;
  sceneLightParams?: SceneLightParams | null;
  onSceneLightParamsChange?: (updates: Partial<SceneLightParams>) => void;
  // 3D 产品配置器 / SKU 变体方案
  variants?: SceneVariant[];
  activeVariantId?: string | null;
  onCaptureVariant?: (name: string) => void;
  onApplyVariant?: (variant: SceneVariant) => void;
  onDeleteVariant?: (variantId: string) => void;
}

const InteractionPanel: React.FC<InteractionPanelProps> = ({
  objectName,
  interactionConfig,
  onInteractionChange,
  onEnterPreviewMode,
  sceneLightKind,
  sceneLightParams,
  onSceneLightParamsChange,
  variants = [],
  activeVariantId,
  onCaptureVariant,
  onApplyVariant,
  onDeleteVariant,
}) => {
  const [variantNameInput, setVariantNameInput] = useState('');
  const cfg = interactionConfig || DEFAULT_INTERACTION_CONFIG;

  const update = (patch: Partial<ObjectInteractionConfig>) => {
    onInteractionChange?.({ ...cfg, ...patch });
  };

  const updateVec = (
    field: 'positionOffset' | 'rotationOffsetDeg' | 'scaleMultiplier',
    axis: 'x' | 'y' | 'z',
    val: number | null
  ) => {
    const safe = typeof val === 'number' && !Number.isNaN(val) ? val : 0;
    update({
      [field]: {
        ...cfg[field],
        [axis]: safe,
      },
    } as Partial<ObjectInteractionConfig>);
  };

  return (
    <div className="studio-interaction-panel">
      {/* 1. 独立场景光源参数卡（仅当选中场景光源节点时展示） */}
      {sceneLightKind && sceneLightParams && (
        <div className="interaction-card interaction-card--light">
          <div className="interaction-card__head">
            <span className="head-title">
              <BulbOutlined /> 独立光源参数 ({sceneLightKind.toUpperCase()})
            </span>
            <Tag color="gold" style={{ marginRight: 0, fontSize: 10 }}>
              可拖拽
            </Tag>
          </div>
          <div className="interaction-hint">
            提示：当前光源支持在 3D 视口直接用移动 (W) / 旋转 (E) 手柄实时拖拽布光。
          </div>

          <div className="interaction-row">
            <span className="row-label">光源颜色</span>
            <ColorPicker
              size="small"
              value={sceneLightParams.color}
              showText
              onChange={(c) => onSceneLightParamsChange?.({ color: c.toHexString() })}
            />
          </div>

          <div className="interaction-slider-row">
            <div className="slider-head">
              <span>光照强度</span>
              <span className="tabular-nums">{sceneLightParams.intensity.toFixed(1)}</span>
            </div>
            <Slider
              min={0}
              max={sceneLightKind === 'directional' ? 8 : 60}
              step={sceneLightKind === 'directional' ? 0.1 : 0.5}
              value={sceneLightParams.intensity}
              onChange={(val) => onSceneLightParamsChange?.({ intensity: val })}
            />
          </div>

          {sceneLightKind !== 'directional' && (
            <div className="interaction-slider-row">
              <div className="slider-head">
                <span>照射距离</span>
                <span className="tabular-nums">{sceneLightParams.distance.toFixed(0)} m</span>
              </div>
              <Slider
                min={2}
                max={60}
                step={1}
                value={sceneLightParams.distance}
                onChange={(val) => onSceneLightParamsChange?.({ distance: val })}
              />
            </div>
          )}

          {sceneLightKind === 'spot' && (
            <div className="interaction-slider-row">
              <div className="slider-head">
                <span>聚光张角</span>
                <span className="tabular-nums">{sceneLightParams.angleDeg.toFixed(0)}°</span>
              </div>
              <Slider
                min={10}
                max={80}
                step={1}
                value={sceneLightParams.angleDeg}
                onChange={(val) => onSceneLightParamsChange?.({ angleDeg: val })}
              />
            </div>
          )}

          <div className="interaction-row">
            <span className="row-label">投射阴影</span>
            <Switch
              size="small"
              checked={sceneLightParams.castShadow}
              onChange={(checked) => onSceneLightParamsChange?.({ castShadow: checked })}
            />
          </div>
        </div>
      )}

      {/* 2. 无代码状态与交互触发器 */}
      <div className="interaction-card">
        <div className="interaction-card__head">
          <span className="head-title">
            <ThunderboltOutlined /> 无代码交互状态
          </span>
          <Switch
            size="small"
            checked={cfg.enabled}
            onChange={(enabled) => update({ enabled })}
          />
        </div>

        <div className="interaction-hint">
          为「{objectName || '当前对象'}」设置交互目标态，切换至预览模式后点击或悬停即可触发平滑动画。
        </div>

        {/* 快捷交互预设 */}
        <div className="interaction-presets">
          {INTERACTION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="interaction-preset-btn"
              title={preset.description}
              onClick={() => onInteractionChange?.({ ...preset.config })}
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="interaction-row">
          <span className="row-label">触发事件</span>
          <Segmented
            size="small"
            value={cfg.trigger}
            onChange={(val) => update({ trigger: val as 'click' | 'hover' })}
            options={[
              { label: '点击切换', value: 'click' },
              { label: '鼠标悬停', value: 'hover' },
            ]}
          />
        </div>

        <div className="interaction-slider-row">
          <div className="slider-head">
            <span>过渡时长</span>
            <span className="tabular-nums">{cfg.duration.toFixed(2)} s</span>
          </div>
          <Slider
            min={0.1}
            max={2.0}
            step={0.05}
            value={cfg.duration}
            onChange={(duration) => update({ duration })}
          />
        </div>

        {/* 目标态：位置偏移 */}
        <div className="interaction-vec-block">
          <div className="vec-label">位置偏移 Δ (m)</div>
          <div className="vec-grid">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <div key={axis} className="vec-cell">
                <span className={`axis-tag axis-${axis}`}>{axis.toUpperCase()}</span>
                <InputNumber
                  size="small"
                  step={0.1}
                  value={cfg.positionOffset[axis]}
                  onChange={(v) => updateVec('positionOffset', axis, v)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 目标态：旋转增量 */}
        <div className="interaction-vec-block">
          <div className="vec-label">旋转增量 Δ (°)</div>
          <div className="vec-grid">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <div key={axis} className="vec-cell">
                <span className={`axis-tag axis-${axis}`}>{axis.toUpperCase()}</span>
                <InputNumber
                  size="small"
                  step={15}
                  value={cfg.rotationOffsetDeg[axis]}
                  onChange={(v) => updateVec('rotationOffsetDeg', axis, v)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 目标态：缩放倍率 */}
        <div className="interaction-vec-block">
          <div className="vec-label">缩放倍率 (×)</div>
          <div className="vec-grid">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <div key={axis} className="vec-cell">
                <span className={`axis-tag axis-${axis}`}>{axis.toUpperCase()}</span>
                <InputNumber
                  size="small"
                  min={0.05}
                  max={5}
                  step={0.05}
                  value={cfg.scaleMultiplier[axis]}
                  onChange={(v) => updateVec('scaleMultiplier', axis, v)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="interaction-row">
          <span className="row-label">变色高亮</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Switch
              size="small"
              checked={cfg.changeColor}
              onChange={(changeColor) => update({ changeColor })}
            />
            {cfg.changeColor && (
              <ColorPicker
                size="small"
                value={cfg.targetColor}
                onChange={(c) => update({ targetColor: c.toHexString() })}
              />
            )}
          </div>
        </div>

        <div className="interaction-row">
          <span className="row-label">触发时隐藏对象</span>
          <Switch
            size="small"
            checked={cfg.toggleVisibility}
            onChange={(toggleVisibility) => update({ toggleVisibility })}
          />
        </div>

        <Button
          type="primary"
          block
          icon={<PlayCircleOutlined />}
          onClick={onEnterPreviewMode}
          style={{ marginTop: 10 }}
        >
          进入交互预览模式体验
        </Button>
      </div>

      {/* 3. 3D 产品配置器 / SKU 变体方案（Variants） */}
      <div className="interaction-card">
        <div className="interaction-card__head">
          <span className="head-title">
            <BgColorsOutlined /> 产品 SKU 配色变体
          </span>
          <Tag style={{ marginRight: 0, fontSize: 10 }}>{variants.length} 套</Tag>
        </div>

        <div className="interaction-hint">
          调好当前场景材质/配色后一键保存为变体（如曜石黑、钛金属），支持一键切换并同步导出到独立 HTML 展示页。
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <Input
            size="small"
            placeholder="变体名称，如：曜石黑"
            value={variantNameInput}
            onChange={(e) => setVariantNameInput(e.target.value)}
            onPressEnter={() => {
              onCaptureVariant?.(variantNameInput.trim() || `方案 ${variants.length + 1}`);
              setVariantNameInput('');
            }}
          />
          <Button
            size="small"
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              onCaptureVariant?.(variantNameInput.trim() || `方案 ${variants.length + 1}`);
              setVariantNameInput('');
            }}
          >
            捕获
          </Button>
        </div>

        {variants.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {variants.map((v) => {
              const isActive = activeVariantId === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => onApplyVariant?.(v)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    background: isActive ? 'var(--studio-accent-subtle)' : 'var(--studio-bg-elevated)',
                    border: `1px solid ${isActive ? 'var(--studio-accent)' : 'var(--studio-border-subtle)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: v.swatchColor,
                        border: '1px solid rgba(255,255,255,0.35)',
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--studio-text)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {v.name}
                    </span>
                  </div>
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteVariant?.(v.id);
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default InteractionPanel;
