/**
 * 渲染器配置面板（RendererConfigPanel）
 * 重构：4 套商业渲染预设 + ACESFilmic 曝光度实时控制 + 阴影滤波质量 + 渲染清晰度 + 间接光弹射 (GI)
 */

import React from 'react';
import { Collapse, Select, Slider, Switch, ColorPicker, Button } from 'antd';
import {
  DesktopOutlined,
  BgColorsOutlined,
  SunOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store';
import {
  setToneMappingConfig,
  setFrameRateConfig,
  setShadowConfig,
  setGlobalIlluminationConfig,
  applyRendererPreset,
  resetRendererToDefaults,
} from '@/store/slices/rendererSlice';
import { STUDIO_RENDERER_PRESETS } from './constants/RendererConfig.constants';
import './styles/RendererConfigPanel.scss';

const RendererConfigPanel: React.FC = () => {
  const dispatch = useAppDispatch();
  const config = useAppSelector((state) => state.renderer.config);
  const activePreset = useAppSelector((state) => state.renderer.activePreset);

  const exposure = config.toneMapping.exposure ?? 1.08;

  const items = [
    {
      key: 'tone',
      label: (
        <div className="panel-header">
          <BgColorsOutlined className="panel-icon" />
          <span>色彩映射与曝光 (Tone Mapping)</span>
        </div>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>色调曲线</span>
            <Select
              size="small"
              style={{ width: 136 }}
              value={config.toneMapping.type}
              onChange={(type) => dispatch(setToneMappingConfig({ type }))}
              options={[
                { value: 'ACESFilmic', label: 'ACES Filmic (推荐)' },
                { value: 'Cineon', label: 'Cineon 胶片' },
                { value: 'Reinhard', label: 'Reinhard 柔和' },
                { value: 'Linear', label: 'Linear 线性' },
                { value: 'No', label: '无映射 (Raw)' },
              ]}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>全局曝光度 (Exposure)</span>
              <span className="tabular-nums">{exposure.toFixed(2)} EV</span>
            </div>
            <Slider
              min={0.3}
              max={2.4}
              step={0.02}
              value={exposure}
              onChange={(val) => dispatch(setToneMappingConfig({ exposure: val }))}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'shadow',
      label: (
        <div className="panel-header">
          <DesktopOutlined className="panel-icon" />
          <span>阴影品质与画质清晰度</span>
        </div>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>实时阴影渲染</span>
            <Switch
              size="small"
              checked={config.shadow.enabled}
              onChange={(enabled) => dispatch(setShadowConfig({ enabled }))}
            />
          </div>

          {config.shadow.enabled && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>阴影滤波模式</span>
              <Select
                size="small"
                style={{ width: 136 }}
                value={config.shadow.type}
                onChange={(type) => dispatch(setShadowConfig({ type }))}
                options={[
                  { value: 'PCF Soft', label: 'PCF Soft (柔边推荐)' },
                  { value: 'PCF', label: 'PCF 标准边缘' },
                  { value: 'VSM', label: 'VSM 平滑衰减' },
                  { value: 'Basic', label: 'Basic 硬阴影' },
                ]}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>像素清晰度 (DPR)</span>
            <Select
              size="small"
              style={{ width: 136 }}
              value={config.frameRate.type}
              onChange={(type) => dispatch(setFrameRateConfig({ type }))}
              options={[
                { value: '高帧率', label: '超清 (最高 2x DPR)' },
                { value: '中帧率', label: '均衡 (最高 1.5x)' },
                { value: '低帧率', label: '性能优先 (1x)' },
              ]}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'gi',
      label: (
        <div className="panel-header">
          <SunOutlined className="panel-icon" />
          <span>间接光弹射 (GI Bounce)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.globalIllumination.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => dispatch(setGlobalIlluminationConfig({ enabled }))}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>开启地面二次反弹</span>
            <Switch
              size="small"
              checked={config.globalIllumination.bounce}
              onChange={(bounce) => dispatch(setGlobalIlluminationConfig({ bounce }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>间接补光色温</span>
            <ColorPicker
              size="small"
              showText
              value={config.globalIllumination.lightColor}
              onChange={(c) => dispatch(setGlobalIlluminationConfig({ lightColor: c.toHexString() }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>补光强度</span>
              <span className="tabular-nums">
                {config.globalIllumination.lightIntensity.toFixed(2)}
              </span>
            </div>
            <Slider
              min={0}
              max={3}
              step={0.05}
              value={config.globalIllumination.lightIntensity}
              onChange={(lightIntensity) => dispatch(setGlobalIlluminationConfig({ lightIntensity }))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>阴影覆盖半径</span>
              <span className="tabular-nums">{config.globalIllumination.shadowDistance} m</span>
            </div>
            <Slider
              min={6}
              max={30}
              step={1}
              value={Math.min(30, config.globalIllumination.shadowDistance || 16)}
              onChange={(shadowDistance) => dispatch(setGlobalIlluminationConfig({ shadowDistance }))}
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="renderer-config-panel">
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
            渲染管线预设
          </span>
          <Button
            type="text"
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => dispatch(resetRendererToDefaults())}
            style={{ fontSize: 11, height: 22, padding: '0 4px' }}
          >
            重置
          </Button>
        </div>
        <div className="hdri-preset-grid">
          {STUDIO_RENDERER_PRESETS.map((p) => {
            const isActive = activePreset === p.name;
            return (
              <button
                key={p.id}
                type="button"
                className={`hdri-preset-card ${isActive ? 'is-active' : ''}`}
                title={p.subtitle}
                onClick={() => dispatch(applyRendererPreset({ name: p.name, config: p.config }))}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--studio-text)' }}>
                    {p.name}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--studio-text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {p.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Collapse items={items} defaultActiveKey={['tone', 'shadow', 'gi']} ghost />
    </div>
  );
};

export default RendererConfigPanel;
