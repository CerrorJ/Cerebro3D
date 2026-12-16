/**
 * 氛围与天气配置面板（WeatherConfigPanel）
 * 重构：4 套一键天气氛围预设 + 真实 3D 倾斜雨丝 + 多层柔焦飘雪 + 大气雾气控制
 */

import React from 'react';
import { Collapse, Switch, Slider, Select, ColorPicker, Button } from 'antd';
import {
  CloudOutlined,
  ThunderboltOutlined,
  StarOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store';
import { updateWeatherConfig } from '@/store/slices/sceneSlice';
import {
  DEFAULT_WEATHER_CONFIG,
  STUDIO_WEATHER_PRESETS,
} from './constants/WeatherConfig.constants';
import type { WeatherConfig } from './types/WeatherConfig.types';
import './styles/WeatherConfigPanel.scss';

const WeatherConfigPanel: React.FC = () => {
  const dispatch = useAppDispatch();
  const config = useAppSelector((state) => state.scene.weatherConfig);

  const patchWeather = (patch: Partial<WeatherConfig>) => {
    dispatch(updateWeatherConfig({ ...config, ...patch }));
  };

  const items = [
    {
      key: 'fog',
      label: (
        <div className="panel-header">
          <CloudOutlined className="panel-icon" />
          <span>大气景深雾 (Atmosphere Fog)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.fog.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => patchWeather({ fog: { ...config.fog, enabled } })}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>衰减模型</span>
            <Select
              size="small"
              style={{ width: 126 }}
              value={config.fog.type}
              onChange={(type) => patchWeather({ fog: { ...config.fog, type } })}
              options={[
                { value: 'Exponential', label: '指数大气雾 (自然)' },
                { value: 'Linear', label: '线性距离雾' },
              ]}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>雾气颜色</span>
            <ColorPicker
              size="small"
              showText
              value={config.fog.color}
              onChange={(c) => patchWeather({ fog: { ...config.fog, color: c.toHexString() } })}
            />
          </div>
          {config.fog.type === 'Exponential' ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--studio-text-secondary)' }}>雾气浓度</span>
                <span className="tabular-nums">{config.fog.density.toFixed(3)}</span>
              </div>
              <Slider
                min={0.005}
                max={0.14}
                step={0.003}
                value={config.fog.density}
                onChange={(density) => patchWeather({ fog: { ...config.fog, density } })}
              />
            </div>
          ) : (
            <>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--studio-text-secondary)' }}>起雾距离 (Near)</span>
                  <span className="tabular-nums">{config.fog.near} m</span>
                </div>
                <Slider
                  min={1}
                  max={25}
                  step={0.5}
                  value={config.fog.near}
                  onChange={(near) => patchWeather({ fog: { ...config.fog, near } })}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--studio-text-secondary)' }}>最远消隐 (Far)</span>
                  <span className="tabular-nums">{config.fog.far} m</span>
                </div>
                <Slider
                  min={8}
                  max={80}
                  step={1}
                  value={config.fog.far}
                  onChange={(far) => patchWeather({ fog: { ...config.fog, far } })}
                />
              </div>
            </>
          )}
        </div>
      ),
    },
    {
      key: 'rain',
      label: (
        <div className="panel-header">
          <ThunderboltOutlined className="panel-icon" />
          <span>3D 雨丝与地面涟漪 (Rain)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.rain.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => patchWeather({ rain: { ...config.rain, enabled } })}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>雨丝色泽</span>
            <ColorPicker
              size="small"
              showText
              value={config.rain.color}
              onChange={(c) => patchWeather({ rain: { ...config.rain, color: c.toHexString() } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>雨量密度</span>
              <span className="tabular-nums">{config.rain.particleCount} 条</span>
            </div>
            <Slider
              min={300}
              max={4000}
              step={100}
              value={config.rain.particleCount}
              onChange={(particleCount) => patchWeather({ rain: { ...config.rain, particleCount } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>下落速度</span>
              <span className="tabular-nums">{config.rain.speed.toFixed(2)}x</span>
            </div>
            <Slider
              min={0.3}
              max={2.2}
              step={0.05}
              value={config.rain.speed}
              onChange={(speed) => patchWeather({ rain: { ...config.rain, speed } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>风向倾斜角</span>
              <span className="tabular-nums">{config.rain.arc}°</span>
            </div>
            <Slider
              min={-35}
              max={35}
              step={1}
              value={Math.max(-35, Math.min(35, config.rain.arc))}
              onChange={(arc) => patchWeather({ rain: { ...config.rain, arc } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>雨丝长度</span>
              <span className="tabular-nums">{config.rain.size.toFixed(2)} m</span>
            </div>
            <Slider
              min={0.2}
              max={1.4}
              step={0.05}
              value={config.rain.size}
              onChange={(size) => patchWeather({ rain: { ...config.rain, size } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>透明度</span>
              <span className="tabular-nums">{Math.round(config.rain.opacity * 100)}%</span>
            </div>
            <Slider
              min={0.1}
              max={1}
              step={0.05}
              value={config.rain.opacity}
              onChange={(opacity) => patchWeather({ rain: { ...config.rain, opacity } })}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'snow',
      label: (
        <div className="panel-header">
          <StarOutlined className="panel-icon" />
          <span>柔焦飘雪 (Bokeh Snow)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.snow.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => patchWeather({ snow: { ...config.snow, enabled } })}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>雪花颜色</span>
            <ColorPicker
              size="small"
              showText
              value={config.snow.color}
              onChange={(c) => patchWeather({ snow: { ...config.snow, color: c.toHexString() } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>雪花数量</span>
              <span className="tabular-nums">{config.snow.particleCount} 片</span>
            </div>
            <Slider
              min={300}
              max={4000}
              step={100}
              value={config.snow.particleCount}
              onChange={(particleCount) => patchWeather({ snow: { ...config.snow, particleCount } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>雪片尺寸</span>
              <span className="tabular-nums">{config.snow.size.toFixed(2)}</span>
            </div>
            <Slider
              min={0.08}
              max={0.6}
              step={0.02}
              value={config.snow.size}
              onChange={(size) => patchWeather({ snow: { ...config.snow, size } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>飘落速度</span>
              <span className="tabular-nums">{config.snow.speed.toFixed(2)}x</span>
            </div>
            <Slider
              min={0.2}
              max={2.0}
              step={0.05}
              value={config.snow.speed}
              onChange={(speed) => patchWeather({ snow: { ...config.snow, speed } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>微风旋舞幅度</span>
              <span className="tabular-nums">{config.snow.density.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={2.5}
              step={0.1}
              value={config.snow.density}
              onChange={(density) => patchWeather({ snow: { ...config.snow, density } })}
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="weather-config-panel">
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
            大气氛围预设
          </span>
          <Button
            type="text"
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => dispatch(updateWeatherConfig(DEFAULT_WEATHER_CONFIG))}
            style={{ fontSize: 11, height: 22, padding: '0 4px' }}
          >
            重置
          </Button>
        </div>
        <div className="hdri-preset-grid">
          {STUDIO_WEATHER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="hdri-preset-card"
              title={p.subtitle}
              onClick={() => dispatch(updateWeatherConfig(p.config))}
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
          ))}
        </div>
      </div>

      <Collapse items={items} defaultActiveKey={['fog', 'rain', 'snow']} ghost />
    </div>
  );
};

export default WeatherConfigPanel;
