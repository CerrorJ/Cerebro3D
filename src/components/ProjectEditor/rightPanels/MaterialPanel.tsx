/**
 * 材质面板组件
 * 提供完整的材质编辑功能
 * @author Cerror
 * @since 2025-06-26
 */

import React, { useCallback } from 'react';
import {
  Input as AntInput,
  InputNumber,
  Select as AntSelect,
  Typography,
  Button as AntButton,
  Collapse,
  Upload,
} from 'antd';
import {
  BgColorsOutlined,
  AppstoreOutlined,
  PictureOutlined,
  SettingOutlined,
  PlusOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { PROCEDURAL_TEXTURE_PRESETS } from '@/services/proceduralTextures';
import type {
  MaterialPanelProps,
  MaterialInfo,
  MaterialAppearance,
  MaterialTextures,
  TextureConfig,
  MaterialRender,
} from './types';
import {
  MATERIAL_TYPE_OPTIONS,
  BLENDING_MODE_OPTIONS,
  SIDE_OPTIONS,
} from './constants';
import './styles/MaterialPanel.scss';
import {
  RSelect,
  RSwitch,
  RColorPicker,
  RSlider,
  RCheckbox,
} from '@/components/common/recordable';
import { useRecord } from '@/hooks/common/useRecord';

const { Text } = Typography;
const { Option } = AntSelect;

/**
 * 材质面板组件
 * 提供完整的材质编辑界面
 */
const MaterialPanel: React.FC<MaterialPanelProps> = ({
  materialState,
  onInfoChange,
  onAppearanceChange,
  onTextureChange,
  onRenderChange,
  onApplyProceduralTexture,
}) => {
  const record = useRecord('材质');

  // 处理材质信息变更
  const handleInfoChange = useCallback(
    (field: keyof MaterialInfo, value: any) => {
      onInfoChange?.({ [field]: value });
    },
    [onInfoChange]
  );

  // 处理外观变更
  const handleAppearanceChange = useCallback(
    (field: keyof MaterialAppearance, value: any) => {
      onAppearanceChange?.({ [field]: value });
    },
    [onAppearanceChange]
  );

  // 处理贴图配置变更
  const handleTextureChange = useCallback(
    (
      textureType: keyof MaterialTextures,
      field: keyof TextureConfig,
      value: any
    ) => {
      onTextureChange?.(textureType, { [field]: value });
    },
    [onTextureChange]
  );

  // 处理渲染设置变更
  const handleRenderChange = useCallback(
    (field: keyof MaterialRender, value: any) => {
      onRenderChange?.({ [field]: value });
    },
    [onRenderChange]
  );

  // 渲染贴图控制项（真实支持本地图片上传、预览与一键清除）
  const renderTextureControl = (
    textureType: keyof MaterialTextures,
    label: string
  ) => {
    if (!materialState) return null;

    const texture = materialState.textures[textureType];

    return (
      <div className="texture-item">
        <div className="texture-header">
          <Text className="texture-label">{label}</Text>
          <div className="texture-controls" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {texture.url && (
              <img
                src={texture.url}
                alt={label}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 3,
                  objectFit: 'cover',
                  border: '1px solid rgba(255,255,255,0.16)',
                }}
              />
            )}
            <RCheckbox
              record={record}
              field={`${textureType}.enabled`}
              checked={texture.enabled}
              onChange={(e) =>
                handleTextureChange(textureType, 'enabled', e.target.checked)
              }
            />
            <Upload
              accept="image/*"
              showUploadList={false}
              beforeUpload={(file) => {
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const dataUrl = String(ev.target?.result || '');
                  if (dataUrl) {
                    onTextureChange?.(textureType, { enabled: true, url: dataUrl });
                  }
                };
                reader.readAsDataURL(file);
                return false;
              }}
            >
              <AntButton
                type="text"
                size="small"
                icon={<PlusOutlined />}
                className="texture-add-btn"
                title={`上传${label}`}
              />
            </Upload>
            {texture.url && (
              <AntButton
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                title="移除贴图"
                onClick={() => onTextureChange?.(textureType, { enabled: false, url: undefined })}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!materialState) {
    return (
      <div className="material-panel">
        <div className="material-panel__empty">
          <div className="empty-state">
            <div className="empty-icon">🎨</div>
            <Text type="secondary">请选择一个材质</Text>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="material-panel">
      <div className="material-panel__collapse">
        <Collapse
          items={[
            // 基本信息
            {
              key: 'basic',
              label: (
                <div className="panel-header">
                  <AppstoreOutlined className="panel-icon" />
                  <span>基本信息</span>
                </div>
              ),
              children: (
                <div className="basic-section">
                  {/* 类型 */}
                  <div className="form-row">
                    <Text className="form-label">类型</Text>
                    <RSelect
                      record={record}
                      field="materialType"
                      value={materialState.info.type}
                      onChange={value => handleInfoChange('type', value)}
                      className="type-selector"
                    >
                      {MATERIAL_TYPE_OPTIONS.map(option => (
                        <Option key={option.value} value={option.value}>
                          {option.label}
                        </Option>
                      ))}
                    </RSelect>
                  </div>

                  {/* 识别码 */}
                  <div className="form-row">
                    <Text className="form-label">识别码</Text>
                    <div className="id-field">
                      <Text className="id-text">{materialState.info.id}</Text>
                      <AntButton
                        type="text"
                        size="small"
                        icon={<ReloadOutlined />}
                        className="refresh-btn"
                      />
                    </div>
                  </div>

                  {/* 名称 */}
                  <div className="form-row">
                    <Text className="form-label">名称</Text>
                    <AntInput
                      size="small"
                      value={materialState.info.name}
                      onChange={e => handleInfoChange('name', e.target.value)}
                      placeholder="输入材质名称"
                    />
                  </div>
                </div>
              ),
            },

            // 外观设置
            {
              key: 'appearance',
              label: (
                <div className="panel-header">
                  <BgColorsOutlined className="panel-icon" />
                  <span>外观</span>
                </div>
              ),
              children: (
                <div className="appearance-section">
                  {/* 颜色 */}
                  <div className="form-row">
                    <Text className="form-label">颜色</Text>
                    <RColorPicker
                      record={record}
                      field="color"
                      value={materialState.appearance.color}
                      onChange={color =>
                        handleAppearanceChange('color', color.toHexString())
                      }
                      showText={color => color.toHexString()}
                      className="color-picker"
                    />
                  </div>

                  {/* 自发光 */}
                  <div className="form-row">
                    <Text className="form-label">自发光</Text>
                    <RColorPicker
                      record={record}
                      field="emissive"
                      value={materialState.appearance.emissive}
                      onChange={color =>
                        handleAppearanceChange('emissive', color.toHexString())
                      }
                      showText={color => color.toHexString()}
                      className="color-picker"
                    />
                  </div>

                  {/* 自发光强度 */}
                  <div className="slider-row">
                    <Text className="slider-label">自发光强度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="emissiveIntensity"
                        value={materialState.appearance.emissiveIntensity}
                        onChange={value =>
                          handleAppearanceChange('emissiveIntensity', value)
                        }
                        onChangeComplete={value =>
                          handleAppearanceChange('emissiveIntensity', value)
                        }
                        min={0}
                        max={5}
                        step={0.1}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {materialState.appearance.emissiveIntensity}
                      </Text>
                    </div>
                  </div>

                  {/* 粗糙度 */}
                  <div className="slider-row">
                    <Text className="slider-label">粗糙度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="roughness"
                        value={materialState.appearance.roughness}
                        onChange={value =>
                          handleAppearanceChange('roughness', value)
                        }
                        onChangeComplete={value =>
                          handleAppearanceChange('roughness', value)
                        }
                        min={0}
                        max={1}
                        step={0.01}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {materialState.appearance.roughness}
                      </Text>
                    </div>
                  </div>

                  {/* 金属度 */}
                  <div className="slider-row">
                    <Text className="slider-label">金属度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="metalness"
                        value={materialState.appearance.metalness}
                        onChange={value =>
                          handleAppearanceChange('metalness', value)
                        }
                        onChangeComplete={value =>
                          handleAppearanceChange('metalness', value)
                        }
                        min={0}
                        max={1}
                        step={0.01}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {materialState.appearance.metalness}
                      </Text>
                    </div>
                  </div>

                  {/* 透明度 */}
                  <div className="slider-row">
                    <Text className="slider-label">透明度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="opacity"
                        value={materialState.appearance.opacity}
                        onChange={value =>
                          handleAppearanceChange('opacity', value)
                        }
                        onChangeComplete={value =>
                          handleAppearanceChange('opacity', value)
                        }
                        min={0}
                        max={1}
                        step={0.01}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {materialState.appearance.opacity}
                      </Text>
                    </div>
                  </div>

                  {/* 开关选项 */}
                  <div className="switch-group">
                    <div className="switch-item">
                      <Text>透明性</Text>
                      <RSwitch
                        record={record}
                        field="transparent"
                        checked={materialState.appearance.transparent}
                        onChange={(checked: boolean) =>
                          handleAppearanceChange('transparent', checked)
                        }
                      />
                    </div>
                  </div>

                  {/* α测试 */}
                  <div className="slider-row">
                    <Text className="slider-label">α测试</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="alphaTest"
                        value={materialState.appearance.alphaTest}
                        onChange={value =>
                          handleAppearanceChange('alphaTest', value)
                        }
                        onChangeComplete={value =>
                          handleAppearanceChange('alphaTest', value)
                        }
                        min={0}
                        max={1}
                        step={0.01}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {materialState.appearance.alphaTest}
                      </Text>
                    </div>
                  </div>

                  {/* 其他开关 */}
                  <div className="switch-group">
                    <div className="switch-item">
                      <Text>深度测试</Text>
                      <RSwitch
                        record={record}
                        field="depthTest"
                        checked={materialState.render.depthTest}
                        onChange={(checked: boolean) =>
                          handleRenderChange('depthTest', checked)
                        }
                      />
                    </div>
                    <div className="switch-item">
                      <Text>深度缓冲</Text>
                      <RSwitch
                        record={record}
                        field="depthWrite"
                        checked={materialState.render.depthWrite}
                        onChange={(checked: boolean) =>
                          handleRenderChange('depthWrite', checked)
                        }
                      />
                    </div>
                    <div className="switch-item">
                      <Text>线框</Text>
                      <RSwitch
                        record={record}
                        field="wireframe"
                        checked={materialState.render.wireframe}
                        onChange={(checked: boolean) =>
                          handleRenderChange('wireframe', checked)
                        }
                      />
                    </div>
                  </div>
                </div>
              ),
            },
            // 高级物理材质通道 (Clearcoat / Transmission & IOR / Sheen)
            {
              key: 'physical',
              label: (
                <div className="panel-header">
                  <BgColorsOutlined className="panel-icon" />
                  <span>物理材质通道 (清漆 / 折射 / 绒面)</span>
                </div>
              ),
              children: (
                <div className="appearance-section">
                  <div className="slider-row">
                    <Text className="slider-label">清漆 Clearcoat</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="clearcoat"
                        value={materialState.appearance.clearcoat ?? 0}
                        onChange={(value) => handleAppearanceChange('clearcoat', value)}
                        min={0}
                        max={1}
                        step={0.02}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.clearcoat ?? 0).toFixed(2)}
                      </Text>
                    </div>
                  </div>
                  <div className="slider-row">
                    <Text className="slider-label">清漆粗糙度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="clearcoatRoughness"
                        value={materialState.appearance.clearcoatRoughness ?? 0.1}
                        onChange={(value) => handleAppearanceChange('clearcoatRoughness', value)}
                        min={0}
                        max={1}
                        step={0.02}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.clearcoatRoughness ?? 0.1).toFixed(2)}
                      </Text>
                    </div>
                  </div>
                  <div className="slider-row">
                    <Text className="slider-label">真玻璃透射</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="transmission"
                        value={materialState.appearance.transmission ?? 0}
                        onChange={(value) => handleAppearanceChange('transmission', value)}
                        min={0}
                        max={1}
                        step={0.02}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.transmission ?? 0).toFixed(2)}
                      </Text>
                    </div>
                  </div>
                  <div className="slider-row">
                    <Text className="slider-label">折射率 IOR</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="ior"
                        value={materialState.appearance.ior ?? 1.5}
                        onChange={(value) => handleAppearanceChange('ior', value)}
                        min={1}
                        max={2.33}
                        step={0.01}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.ior ?? 1.5).toFixed(2)}
                      </Text>
                    </div>
                  </div>
                  <div className="slider-row">
                    <Text className="slider-label">介质厚度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="thickness"
                        value={materialState.appearance.thickness ?? 0.5}
                        onChange={(value) => handleAppearanceChange('thickness', value)}
                        min={0}
                        max={5}
                        step={0.1}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.thickness ?? 0.5).toFixed(1)}
                      </Text>
                    </div>
                  </div>
                  <div className="slider-row">
                    <Text className="slider-label">织物绒面 Sheen</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="sheen"
                        value={materialState.appearance.sheen ?? 0}
                        onChange={(value) => handleAppearanceChange('sheen', value)}
                        min={0}
                        max={1}
                        step={0.02}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.sheen ?? 0).toFixed(2)}
                      </Text>
                    </div>
                  </div>
                  <div className="slider-row">
                    <Text className="slider-label">绒面粗糙度</Text>
                    <div className="slider-control">
                      <RSlider
                        record={record}
                        field="sheenRoughness"
                        value={materialState.appearance.sheenRoughness ?? 0.5}
                        onChange={(value) => handleAppearanceChange('sheenRoughness', value)}
                        min={0}
                        max={1}
                        step={0.02}
                        className="slider"
                      />
                      <Text className="slider-value">
                        {(materialState.appearance.sheenRoughness ?? 0.5).toFixed(2)}
                      </Text>
                    </div>
                  </div>
                  <div className="form-row">
                    <Text className="form-label">绒面光泽色</Text>
                    <RColorPicker
                      record={record}
                      field="sheenColor"
                      value={materialState.appearance.sheenColor ?? '#ffffff'}
                      onChange={(color) =>
                        handleAppearanceChange('sheenColor', color.toHexString())
                      }
                      showText={(color) => color.toHexString()}
                      className="color-picker"
                    />
                  </div>
                </div>
              ),
            },
            // 贴图设置（已修正 8 个 PBR 通道标签 + 支持程序化纹理与 UV 平铺）
            {
              key: 'textures',
              label: (
                <div className="panel-header">
                  <PictureOutlined className="panel-icon" />
                  <span>贴图与程序化纹理</span>
                </div>
              ),
              children: (
                <div className="textures-section">
                  {/* 一键程序化离线 PBR 纹理 */}
                  <div style={{ marginBottom: 10 }}>
                    <Text className="texture-label" style={{ display: 'block', marginBottom: 6 }}>
                      离线程序化 PBR 纹理（含凹凸贴图）
                    </Text>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: 6,
                      }}
                    >
                      {PROCEDURAL_TEXTURE_PRESETS.map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          title={pt.description}
                          onClick={() => onApplyProceduralTexture?.(pt.id)}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 4,
                            padding: '6px 4px',
                            borderRadius: 5,
                            background: 'var(--studio-bg-surface)',
                            border: '1px solid var(--studio-border-subtle)',
                            color: 'var(--studio-text-secondary)',
                            fontSize: 11,
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              width: 26,
                              height: 18,
                              borderRadius: 3,
                              background: pt.previewCss,
                              border: '1px solid rgba(255,255,255,0.18)',
                            }}
                          />
                          <span>{pt.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* UV 平铺与旋转控制 */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 6,
                      marginBottom: 10,
                      paddingBottom: 10,
                      borderBottom: '1px solid var(--studio-border-subtle)',
                    }}
                  >
                    <div>
                      <Text style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>UV 平铺 X</Text>
                      <InputNumber
                        size="small"
                        min={0.2}
                        max={20}
                        step={0.5}
                        value={materialState.textures.diffuse.repeat?.x ?? 1}
                        style={{ width: '100%', marginTop: 2 }}
                        onChange={(v) =>
                          handleTextureChange('diffuse', 'repeat', {
                            x: typeof v === 'number' ? v : 1,
                            y: materialState.textures.diffuse.repeat?.y ?? 1,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Text style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>UV 平铺 Y</Text>
                      <InputNumber
                        size="small"
                        min={0.2}
                        max={20}
                        step={0.5}
                        value={materialState.textures.diffuse.repeat?.y ?? 1}
                        style={{ width: '100%', marginTop: 2 }}
                        onChange={(v) =>
                          handleTextureChange('diffuse', 'repeat', {
                            x: materialState.textures.diffuse.repeat?.x ?? 1,
                            y: typeof v === 'number' ? v : 1,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Text style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>UV 旋转 (°)</Text>
                      <InputNumber
                        size="small"
                        min={-180}
                        max={180}
                        step={15}
                        value={materialState.textures.diffuse.rotation ?? 0}
                        style={{ width: '100%', marginTop: 2 }}
                        onChange={(v) =>
                          handleTextureChange('diffuse', 'rotation', typeof v === 'number' ? v : 0)
                        }
                      />
                    </div>
                  </div>

                  {renderTextureControl('diffuse', '基础色贴图 (Albedo)')}
                  {renderTextureControl('normal', '法线贴图 (Normal)')}
                  {renderTextureControl('roughness', '粗糙度贴图 (Roughness)')}
                  {renderTextureControl('metalness', '金属度贴图 (Metalness)')}
                  {renderTextureControl('emissive', '自发光贴图 (Emissive)')}
                  {renderTextureControl('ao', '环境遮挡贴图 (AO)')}
                  {renderTextureControl('displacement', '置换贴图 (Displacement)')}
                  {renderTextureControl('environment', '环境贴图 (EnvMap)')}
                </div>
              ),
            },
            // 渲染设置
            {
              key: 'render',
              label: (
                <div className="panel-header">
                  <SettingOutlined className="panel-icon" />
                  <span>渲染</span>
                </div>
              ),
              children: (
                <div className="render-section">
                  {/* 面 */}
                  <div className="form-row">
                    <Text className="form-label">面</Text>
                    <RSelect
                      record={record}
                      field="materialSide"
                      value={materialState.render.side}
                      onChange={value => handleRenderChange('side', value)}
                      className="side-selector"
                    >
                      {SIDE_OPTIONS.map(option => (
                        <Option key={option.value} value={option.value}>
                          {option.label}
                        </Option>
                      ))}
                    </RSelect>
                  </div>

                  {/* 平面着色 */}
                  <div className="switch-item">
                    <Text>平面着色</Text>
                    <RSwitch
                      record={record}
                      field="flatShading"
                      checked={materialState.render.flatShading}
                      onChange={(checked: boolean) =>
                        handleRenderChange('flatShading', checked)
                      }
                    />
                  </div>

                  {/* 混合 */}
                  <div className="form-row">
                    <Text className="form-label">混合</Text>
                    <RSelect
                      record={record}
                      field="materialBlending"
                      value={materialState.render.blending}
                      onChange={value => handleRenderChange('blending', value)}
                      className="blending-selector"
                    >
                      {BLENDING_MODE_OPTIONS.map(option => (
                        <Option key={option.value} value={option.value}>
                          {option.label}
                        </Option>
                      ))}
                    </RSelect>
                  </div>
                </div>
              ),
            },
          ]}
          defaultActiveKey={['basic', 'appearance', 'textures', 'render']}
          ghost
          expandIconPosition="end"
        />
      </div>
    </div>
  );
};

export default MaterialPanel;
