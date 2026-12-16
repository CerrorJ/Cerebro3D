/**
 * 电影级后期处理面板（PostProcessingPanel）
 * 重构：5 套一键影视后期预设 + HDR 辉光 + 暗角/调色/色散 + 校准景深 + 精致描边 + 风格化
 */

import React from 'react';
import { Collapse, Switch, Slider, Select, ColorPicker, Button } from 'antd';
import {
  BulbOutlined,
  BgColorsOutlined,
  EyeOutlined,
  HighlightOutlined,
  AppstoreOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '@/store';
import {
  updatePostProcessingConfig,
  resetPostProcessingConfig,
} from '@/store/slices/postProcessingSlice';
import {
  DEFAULT_POST_PROCESSING_CONFIG,
  STUDIO_POSTFX_PRESETS,
} from './constants/PostProcessing.constants';
import type { PostProcessingConfig } from './types/PostProcessing.types';
import './styles/PostProcessingPanel.scss';

const PostProcessingPanel: React.FC = () => {
  const dispatch = useAppDispatch();
  const config = useAppSelector((state) => state.postProcessing.config);

  const vignette = config.vignette || DEFAULT_POST_PROCESSING_CONFIG.vignette!;
  const colorGrading = config.colorGrading || DEFAULT_POST_PROCESSING_CONFIG.colorGrading!;
  const ca = config.chromaticAberration || DEFAULT_POST_PROCESSING_CONFIG.chromaticAberration!;

  const patchConfig = (patch: Partial<PostProcessingConfig>) => {
    dispatch(updatePostProcessingConfig({ ...config, ...patch }));
  };

  const items = [
    {
      key: 'bloom',
      label: (
        <div className="panel-header">
          <BulbOutlined className="panel-icon" />
          <span>HDR 辉光泛光 (Bloom)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.bloom.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => patchConfig({ bloom: { ...config.bloom, enabled } })}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>辉光强度</span>
              <span className="tabular-nums">{config.bloom.strength.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={1.8}
              step={0.02}
              value={config.bloom.strength}
              onChange={(strength) => patchConfig({ bloom: { ...config.bloom, strength } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>亮度阈值 (高光触发线)</span>
              <span className="tabular-nums">{config.bloom.threshold.toFixed(2)}</span>
            </div>
            <Slider
              min={0.3}
              max={1.5}
              step={0.02}
              value={config.bloom.threshold}
              onChange={(threshold) => patchConfig({ bloom: { ...config.bloom, threshold } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>扩散半径</span>
              <span className="tabular-nums">{config.bloom.radius.toFixed(2)}</span>
            </div>
            <Slider
              min={0}
              max={1.2}
              step={0.02}
              value={config.bloom.radius}
              onChange={(radius) => patchConfig({ bloom: { ...config.bloom, radius } })}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'grade',
      label: (
        <div className="panel-header">
          <BgColorsOutlined className="panel-icon" />
          <span>电影暗角、调色与色散</span>
        </div>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* 暗角 Vignette */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 500 }}>电影暗角 (Vignette)</span>
            <Switch
              size="small"
              checked={vignette.enabled}
              onChange={(enabled) => patchConfig({ vignette: { ...vignette, enabled } })}
            />
          </div>
          {vignette.enabled && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--studio-text-secondary)' }}>暗角浓度</span>
                <span className="tabular-nums">{vignette.darkness.toFixed(2)}</span>
              </div>
              <Slider
                min={0.1}
                max={1.1}
                step={0.02}
                value={vignette.darkness}
                onChange={(darkness) => patchConfig({ vignette: { ...vignette, darkness } })}
              />
            </div>
          )}

          {/* 调色 Color Grading */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 500 }}>色彩分级 (调色)</span>
            <Switch
              size="small"
              checked={colorGrading.enabled}
              onChange={(enabled) => patchConfig({ colorGrading: { ...colorGrading, enabled } })}
            />
          </div>
          {colorGrading.enabled && (
            <>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--studio-text-secondary)' }}>对比度</span>
                  <span className="tabular-nums">{colorGrading.contrast.toFixed(2)}</span>
                </div>
                <Slider
                  min={-0.3}
                  max={0.5}
                  step={0.02}
                  value={colorGrading.contrast}
                  onChange={(contrast) =>
                    patchConfig({ colorGrading: { ...colorGrading, contrast } })
                  }
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--studio-text-secondary)' }}>饱和度</span>
                  <span className="tabular-nums">{colorGrading.saturation.toFixed(2)}</span>
                </div>
                <Slider
                  min={-0.8}
                  max={0.8}
                  step={0.02}
                  value={colorGrading.saturation}
                  onChange={(saturation) =>
                    patchConfig({ colorGrading: { ...colorGrading, saturation } })
                  }
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--studio-text-secondary)' }}>亮度微调</span>
                  <span className="tabular-nums">{colorGrading.brightness.toFixed(2)}</span>
                </div>
                <Slider
                  min={-0.25}
                  max={0.25}
                  step={0.01}
                  value={colorGrading.brightness}
                  onChange={(brightness) =>
                    patchConfig({ colorGrading: { ...colorGrading, brightness } })
                  }
                />
              </div>
            </>
          )}

          {/* 色散 Chromatic Aberration */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 500 }}>镜头色散 (Chromatic)</span>
            <Switch
              size="small"
              checked={ca.enabled}
              onChange={(enabled) => patchConfig({ chromaticAberration: { ...ca, enabled } })}
            />
          </div>
          {ca.enabled && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--studio-text-secondary)' }}>红蓝偏移量</span>
                <span className="tabular-nums">{(ca.offset * 1000).toFixed(1)}</span>
              </div>
              <Slider
                min={0.0005}
                max={0.006}
                step={0.0002}
                value={ca.offset}
                onChange={(offset) => patchConfig({ chromaticAberration: { ...ca, offset } })}
              />
            </div>
          )}

          {/* LUT */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 500 }}>电影 LUT 滤镜</span>
            <Switch
              size="small"
              checked={config.lut.enabled}
              onChange={(enabled) => patchConfig({ lut: { ...config.lut, enabled } })}
            />
          </div>
          {config.lut.enabled && (
            <>
              <Select
                size="small"
                value={config.lut.lutType}
                onChange={(lutType) => patchConfig({ lut: { ...config.lut, lutType } })}
                options={[
                  { value: 'Cinematic', label: '电影青橙 (Cinematic)' },
                  { value: 'Warm', label: '暖调胶片 (Warm)' },
                  { value: 'Cool', label: '冷调科技 (Cool)' },
                  { value: 'Vintage', label: '复古暗金 (Vintage)' },
                  { value: 'Bourbon 64.CUBE', label: '浓郁波本 (Bourbon)' },
                ]}
              />
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--studio-text-secondary)' }}>滤镜混合度</span>
                  <span className="tabular-nums">{Math.round(config.lut.intensity * 100)}%</span>
                </div>
                <Slider
                  min={0}
                  max={1}
                  step={0.05}
                  value={config.lut.intensity}
                  onChange={(intensity) => patchConfig({ lut: { ...config.lut, intensity } })}
                />
              </div>
            </>
          )}
        </div>
      ),
    },
    {
      key: 'dof',
      label: (
        <div className="panel-header">
          <EyeOutlined className="panel-icon" />
          <span>相机景深虚化 (DoF Bokeh)</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.zoom.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => patchConfig({ zoom: { ...config.zoom, enabled } })}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>对焦距离</span>
              <span className="tabular-nums">{config.zoom.focus.toFixed(1)} m</span>
            </div>
            <Slider
              min={1}
              max={25}
              step={0.2}
              value={config.zoom.focus}
              onChange={(focus) => patchConfig({ zoom: { ...config.zoom, focus } })}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>虚化光圈强度</span>
              <span className="tabular-nums">{config.zoom.aperture.toFixed(2)}</span>
            </div>
            <Slider
              min={0.05}
              max={1.0}
              step={0.05}
              value={config.zoom.aperture}
              onChange={(aperture) => patchConfig({ zoom: { ...config.zoom, aperture } })}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'outline',
      label: (
        <div className="panel-header">
          <HighlightOutlined className="panel-icon" />
          <span>选中对象高亮描边</span>
        </div>
      ),
      extra: (
        <Switch
          size="small"
          checked={config.outline.enabled}
          onClick={(_, e) => e.stopPropagation()}
          onChange={(enabled) => patchConfig({ outline: { ...config.outline, enabled } })}
        />
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--studio-text-secondary)' }}>描边色</span>
            <ColorPicker
              size="small"
              showText
              value={config.outline.visibleEdgeColor}
              onChange={(c) =>
                patchConfig({ outline: { ...config.outline, visibleEdgeColor: c.toHexString() } })
              }
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--studio-text-secondary)' }}>边缘强度</span>
              <span className="tabular-nums">{config.outline.edgeStrength.toFixed(1)}</span>
            </div>
            <Slider
              min={1}
              max={8}
              step={0.2}
              value={config.outline.edgeStrength}
              onChange={(edgeStrength) => patchConfig({ outline: { ...config.outline, edgeStrength } })}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'stylize',
      label: (
        <div className="panel-header">
          <AppstoreOutlined className="panel-icon" />
          <span>风格化滤镜（像素 / 网点 / 残影）</span>
        </div>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11 }}>彩色像素艺术 (Pixel Art)</span>
            <Switch
              size="small"
              checked={config.pixel.enabled}
              onChange={(enabled) => patchConfig({ pixel: { ...config.pixel, enabled } })}
            />
          </div>
          {config.pixel.enabled && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ color: 'var(--studio-text-secondary)' }}>像素块大小</span>
                <span className="tabular-nums">{config.pixel.pixelSize} px</span>
              </div>
              <Slider
                min={2}
                max={16}
                step={1}
                value={config.pixel.pixelSize}
                onChange={(pixelSize) => patchConfig({ pixel: { ...config.pixel, pixelSize } })}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11 }}>半色调印刷网点 (Halftone)</span>
            <Switch
              size="small"
              checked={config.halftone.enabled}
              onChange={(enabled) => patchConfig({ halftone: { ...config.halftone, enabled } })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11 }}>动态残影 (Afterimage)</span>
            <Switch
              size="small"
              checked={config.motionBlur.enabled}
              onChange={(enabled) => patchConfig({ motionBlur: { ...config.motionBlur, enabled } })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11 }}>额外 SMAA 抗锯齿通道</span>
            <Switch
              size="small"
              checked={config.antialiasing.enabled}
              onChange={(enabled) =>
                patchConfig({ antialiasing: { ...config.antialiasing, enabled } })
              }
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="post-processing-panel">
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
            影视后期滤镜预设
          </span>
          <Button
            type="text"
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => dispatch(resetPostProcessingConfig())}
            style={{ fontSize: 11, height: 22, padding: '0 4px' }}
          >
            重置
          </Button>
        </div>
        <div className="hdri-preset-grid">
          {STUDIO_POSTFX_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="hdri-preset-card"
              title={p.subtitle}
              onClick={() => dispatch(updatePostProcessingConfig(p.config))}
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

      <Collapse items={items} defaultActiveKey={['bloom', 'grade']} ghost />
    </div>
  );
};

export default PostProcessingPanel;
