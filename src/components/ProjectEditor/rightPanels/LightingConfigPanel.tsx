/**
 * 专业灯光配置面板（LightingConfigPanel）
 * 重构：新增 5 套影视/商业棚拍一键灯光预设 + 物理光照量纲校准（点光 0~150 / 聚光 0~200 / 平行光 0~8）
 */

import React from 'react';
import { Collapse, Switch, Slider, ColorPicker, InputNumber, Select, Button } from 'antd';
import {
  SunOutlined,
  BulbOutlined,
  GlobalOutlined,
  ThunderboltOutlined,
  AimOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store';
import {
  setAmbientLight,
  setDirectionalLight,
  setDirectionalLightPosition,
  setHemisphereLight,
  setPointLight,
  setPointLightPosition,
  setSpotLight,
  setSpotLightPosition,
  setSpotLightTarget,
  applyPreset,
  resetToDefaults,
} from '@/store/slices/lightingSlice';
import { STUDIO_LIGHTING_PRESETS } from './constants/LightingConfig.constants';
import './styles/LightingConfigPanel.scss';

const LightingConfigPanel: React.FC = () => {
  const dispatch = useAppDispatch();
  const lightingConfig = useAppSelector((state) => state.lighting.config);
  const activePreset = useAppSelector((state) => state.lighting.activePreset);

  const renderVec3 = (
    label: string,
    vec: { x: number; y: number; z: number },
    onChange: (axis: 'x' | 'y' | 'z', val: number) => void
  ) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>{label}</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 5 }}>
        {(['x', 'y', 'z'] as const).map((axis) => (
          <div key={axis} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: axis === 'x' ? '#ef4444' : axis === 'y' ? '#22c55e' : '#3b82f6',
              }}
            >
              {axis.toUpperCase()}
            </span>
            <InputNumber
              size="small"
              step={0.5}
              value={vec[axis]}
              onChange={(v) => onChange(axis, typeof v === 'number' && !Number.isNaN(v) ? v : 0)}
              style={{ width: '100%' }}
            />
          </div>
        ))}
      </div>
    </div>
  );

  const items = [
    {
      key: 'ambient',
      label: (
        <div className="panel-header">
          <SunOutlined className="panel-icon" />
          <span>环境光 (Ambient)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={lightingConfig.ambient.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => dispatch(setAmbientLight({ enabled }))}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>颜色</span>
            <ColorPicker
              size="small"
              showText
              value={lightingConfig.ambient.color}
              onChange={(c) => dispatch(setAmbientLight({ color: c.toHexString() }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>强度</span>
              <span className="tabular-nums">{lightingConfig.ambient.intensity.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={2}
              step={0.02}
              value={lightingConfig.ambient.intensity}
              onChange={(intensity) => dispatch(setAmbientLight({ intensity }))}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'directional',
      label: (
        <div className="panel-header">
          <BulbOutlined className="panel-icon" />
          <span>平行主光 (Key Sun)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={lightingConfig.directional.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => dispatch(setDirectionalLight({ enabled }))}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>主光色温</span>
            <ColorPicker
              size="small"
              showText
              value={lightingConfig.directional.color}
              onChange={(c) => dispatch(setDirectionalLight({ color: c.toHexString() }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>光照强度</span>
              <span className="tabular-nums">{lightingConfig.directional.intensity.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={8}
              step={0.1}
              value={lightingConfig.directional.intensity}
              onChange={(intensity) => dispatch(setDirectionalLight({ intensity }))}
            />
          </div>
          {renderVec3('光源位置', lightingConfig.directional.position, (axis, val) =>
            dispatch(setDirectionalLightPosition({ [axis]: val }))
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>投射实时阴影</span>
            <Switch
              size="small"
              checked={lightingConfig.directional.castShadow}
              onChange={(castShadow) => dispatch(setDirectionalLight({ castShadow }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>阴影贴图精度</span>
            <Select
              size="small"
              style={{ width: 108 }}
              value={lightingConfig.directional.shadowMapSize}
              onChange={(shadowMapSize) => dispatch(setDirectionalLight({ shadowMapSize }))}
              options={[
                { value: 512, label: '512 (低)' },
                { value: 1024, label: '1024 (中)' },
                { value: 2048, label: '2048 (高)' },
                { value: 4096, label: '4096 (超清)' },
              ]}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'hemisphere',
      label: (
        <div className="panel-header">
          <GlobalOutlined className="panel-icon" />
          <span>天地补光 (Hemisphere)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={lightingConfig.hemisphere.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => dispatch(setHemisphereLight({ enabled }))}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>天光色</span>
            <ColorPicker
              size="small"
              showText
              value={lightingConfig.hemisphere.skyColor}
              onChange={(c) => dispatch(setHemisphereLight({ skyColor: c.toHexString() }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>地面反光色</span>
            <ColorPicker
              size="small"
              showText
              value={lightingConfig.hemisphere.groundColor}
              onChange={(c) => dispatch(setHemisphereLight({ groundColor: c.toHexString() }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>补光强度</span>
              <span className="tabular-nums">{lightingConfig.hemisphere.intensity.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={3}
              step={0.05}
              value={lightingConfig.hemisphere.intensity}
              onChange={(intensity) => dispatch(setHemisphereLight({ intensity }))}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'point',
      label: (
        <div className="panel-header">
          <ThunderboltOutlined className="panel-icon" />
          <span>轮廓点光源 (Rim Point)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={lightingConfig.point.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => dispatch(setPointLight({ enabled }))}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>颜色</span>
            <ColorPicker
              size="small"
              showText
              value={lightingConfig.point.color}
              onChange={(c) => dispatch(setPointLight({ color: c.toHexString() }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>物理亮度 (cd)</span>
              <span className="tabular-nums">{lightingConfig.point.intensity.toFixed(0)}</span>
            </div>
            <Slider
              min={0}
              max={150}
              step={1}
              value={lightingConfig.point.intensity}
              onChange={(intensity) => dispatch(setPointLight({ intensity }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>照射距离</span>
              <span className="tabular-nums">{lightingConfig.point.distance} m</span>
            </div>
            <Slider
              min={4}
              max={60}
              step={1}
              value={lightingConfig.point.distance}
              onChange={(distance) => dispatch(setPointLight({ distance }))}
            />
          </div>
          {renderVec3('点光源位置', lightingConfig.point.position, (axis, val) =>
            dispatch(setPointLightPosition({ [axis]: val }))
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>投射阴影</span>
            <Switch
              size="small"
              checked={lightingConfig.point.castShadow}
              onChange={(castShadow) => dispatch(setPointLight({ castShadow }))}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'spot',
      label: (
        <div className="panel-header">
          <AimOutlined className="panel-icon" />
          <span>戏剧聚光灯 (Spot)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={lightingConfig.spot.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => dispatch(setSpotLight({ enabled }))}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>聚光颜色</span>
            <ColorPicker
              size="small"
              showText
              value={lightingConfig.spot.color}
              onChange={(c) => dispatch(setSpotLight({ color: c.toHexString() }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>物理亮度 (cd)</span>
              <span className="tabular-nums">{lightingConfig.spot.intensity.toFixed(0)}</span>
            </div>
            <Slider
              min={0}
              max={220}
              step={2}
              value={lightingConfig.spot.intensity}
              onChange={(intensity) => dispatch(setSpotLight({ intensity }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>光束张角</span>
              <span className="tabular-nums">
                {Math.round((lightingConfig.spot.angle * 180) / Math.PI)}°
              </span>
            </div>
            <Slider
              min={0.15}
              max={1.35}
              step={0.02}
              value={lightingConfig.spot.angle}
              onChange={(angle) => dispatch(setSpotLight({ angle }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>边缘羽化 (Penumbra)</span>
              <span className="tabular-nums">{lightingConfig.spot.penumbra.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={1}
              step={0.02}
              value={lightingConfig.spot.penumbra}
              onChange={(penumbra) => dispatch(setSpotLight({ penumbra }))}
            />
          </div>
          {renderVec3('聚光灯位置', lightingConfig.spot.position, (axis, val) =>
            dispatch(setSpotLightPosition({ [axis]: val }))
          )}
          {renderVec3('照射目标点', lightingConfig.spot.target, (axis, val) =>
            dispatch(setSpotLightTarget({ [axis]: val }))
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>投射阴影</span>
            <Switch
              size="small"
              checked={lightingConfig.spot.castShadow}
              onChange={(castShadow) => dispatch(setSpotLight({ castShadow }))}
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="lighting-config-panel">
      {/* 一键影视级布光预设 */}
      <div className="material-quick-presets">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
          }}
        >
          <span className="presets-label" style={{ marginBottom: 0 }}>
            影视棚拍布光预设
          </span>
          <Button
            type="text"
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => dispatch(resetToDefaults())}
            style={{ fontSize: 11, height: 22, padding: '0 4px' }}
          >
            重置
          </Button>
        </div>
        <div className="hdri-preset-grid">
          {STUDIO_LIGHTING_PRESETS.map((preset) => {
            const isActive = activePreset === preset.name;
            return (
              <button
                key={preset.id}
                type="button"
                className={`hdri-preset-card ${isActive ? 'is-active' : ''}`}
                title={preset.subtitle}
                onClick={() =>
                  dispatch(applyPreset({ name: preset.name, config: preset.config }))
                }
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    background: preset.swatch,
                    border: '1px solid rgba(255,255,255,0.2)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 500,
                      color: 'var(--studio-text)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {preset.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Collapse items={items} defaultActiveKey={['directional', 'point', 'spot']} ghost />
    </div>
  );
};

export default LightingConfigPanel;
