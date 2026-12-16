/**
 * 真实 3D 缩略图资产库（AssetsPanel）
 * 使用离屏 WebGL 棚拍渲染真实 3D 模型、组合道具、SVG 矢量徽标、独立光源与物理材质球缩略图
 */

import React, { useState, useEffect } from 'react';
import { Button, Tooltip } from 'antd';
import {
  BlockOutlined,
  BuildOutlined,
  BgColorsOutlined,
  ImportOutlined,
  PlusOutlined,
  FontSizeOutlined,
  BulbOutlined,
} from '@ant-design/icons';
import {
  PRIMITIVE_ASSETS,
  ASSEMBLY_ASSETS,
  MATERIAL_PRESETS,
  type BuiltinAssetKind,
} from '@/services/primitiveFactory';
import { BUILTIN_SVG_PRESETS } from '@/services/textSvgExtruder';
import { SCENE_LIGHT_ASSETS, type SceneLightKind } from '@/services/interactionEngine';
import { renderThumbnailsForTab } from '@/services/assetThumbnailRenderer';

export interface StudioAssetsPanelProps {
  hasSelectedObject?: boolean;
  onAddBuiltinObject?: (kind: BuiltinAssetKind) => void;
  onApplyMaterialPreset?: (presetId: string) => void;
  onOpenImport?: () => void;
  onOpenTextModal?: () => void;
  onOpenSVGModal?: () => void;
  onAddBuiltinSVG?: (presetId: string) => void;
  onAddSceneLight?: (kind: SceneLightKind) => void;
}

type AssetTabKey = 'primitives' | 'assemblies' | 'textSvg' | 'lights' | 'materials' | 'import';

const AssetsPanel: React.FC<StudioAssetsPanelProps> = ({
  hasSelectedObject = false,
  onAddBuiltinObject,
  onApplyMaterialPreset,
  onOpenImport,
  onOpenTextModal,
  onOpenSVGModal,
  onAddBuiltinSVG,
  onAddSceneLight,
}) => {
  const [activeTab, setActiveTab] = useState<AssetTabKey>('primitives');
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (activeTab === 'import') return;
    const raf = requestAnimationFrame(() => {
      const rendered = renderThumbnailsForTab(activeTab);
      setThumbs((prev) => ({ ...prev, ...rendered }));
    });
    return () => cancelAnimationFrame(raf);
  }, [activeTab]);

  const categories: { key: AssetTabKey; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'primitives', label: '基础几何', icon: <BlockOutlined />, count: PRIMITIVE_ASSETS.length },
    { key: 'assemblies', label: '组合道具', icon: <BuildOutlined />, count: ASSEMBLY_ASSETS.length },
    { key: 'textSvg', label: '文字 / SVG', icon: <FontSizeOutlined />, count: BUILTIN_SVG_PRESETS.length + 2 },
    { key: 'lights', label: '独立光源', icon: <BulbOutlined />, count: SCENE_LIGHT_ASSETS.length },
    { key: 'materials', label: '物理材质', icon: <BgColorsOutlined />, count: MATERIAL_PRESETS.length },
    { key: 'import', label: '导入模型', icon: <ImportOutlined /> },
  ];

  const renderThumbImg = (key: string, alt: string, fallback: React.ReactNode) => {
    const src = thumbs[key];
    if (src) {
      return <img src={src} alt={alt} className="asset-thumb-img" draggable={false} />;
    }
    return fallback;
  };

  return (
    <div className="studio-assets">
      <div className="studio-assets__sidebar">
        {categories.map((cat) => (
          <button
            key={cat.key}
            className={`asset-cat-btn ${activeTab === cat.key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(cat.key)}
          >
            <span className="cat-icon">{cat.icon}</span>
            <span className="cat-label">{cat.label}</span>
            {cat.count !== undefined && <span className="cat-count tabular-nums">{cat.count}</span>}
          </button>
        ))}
      </div>

      <div className="studio-assets__main">
        {activeTab === 'primitives' && (
          <div className="asset-cards-grid">
            {PRIMITIVE_ASSETS.map((item) => (
              <Tooltip key={item.kind} title={item.description} mouseEnterDelay={0.5}>
                <button
                  className="studio-asset-card"
                  onClick={() => onAddBuiltinObject?.(item.kind)}
                >
                  <div className="studio-asset-card__thumb">
                    {renderThumbImg(
                      `primitive:${item.kind}`,
                      item.name,
                      <span
                        className="primitive-glyph"
                        style={{
                          borderColor: item.defaultColor,
                          background: `${item.defaultColor}22`,
                        }}
                      />
                    )}
                    <span className="add-hint">
                      <PlusOutlined />
                    </span>
                  </div>
                  <div className="studio-asset-card__name">{item.name}</div>
                </button>
              </Tooltip>
            ))}
          </div>
        )}

        {activeTab === 'assemblies' && (
          <div className="asset-cards-grid">
            {ASSEMBLY_ASSETS.map((item) => (
              <Tooltip key={item.kind} title={item.description} mouseEnterDelay={0.4}>
                <button
                  className="studio-asset-card studio-asset-card--wide"
                  onClick={() => onAddBuiltinObject?.(item.kind)}
                >
                  <div className="studio-asset-card__thumb">
                    {renderThumbImg(
                      `assembly:${item.kind}`,
                      item.name,
                      <BuildOutlined style={{ fontSize: 18, color: item.defaultColor }} />
                    )}
                    <span className="add-hint">
                      <PlusOutlined />
                    </span>
                  </div>
                  <div className="studio-asset-card__name">{item.name}</div>
                  <div className="studio-asset-card__sub">多部件组合</div>
                </button>
              </Tooltip>
            ))}
          </div>
        )}

        {activeTab === 'textSvg' && (
          <div className="asset-cards-grid">
            <button
              className="studio-asset-card studio-asset-card--wide"
              onClick={onOpenTextModal}
            >
              <div className="studio-asset-card__thumb">
                {renderThumbImg(
                  'text:preview',
                  '3D 立体文字',
                  <FontSizeOutlined style={{ fontSize: 18, color: '#60a5fa' }} />
                )}
                <span className="add-hint">
                  <PlusOutlined />
                </span>
              </div>
              <div className="studio-asset-card__name">3D 立体文字</div>
              <div className="studio-asset-card__sub">支持中英文倒角</div>
            </button>

            <button
              className="studio-asset-card studio-asset-card--wide"
              onClick={onOpenSVGModal}
            >
              <div className="studio-asset-card__thumb">
                <ImportOutlined style={{ fontSize: 20, color: '#a78bfa' }} />
                <span className="add-hint">
                  <PlusOutlined />
                </span>
              </div>
              <div className="studio-asset-card__name">SVG Logo 挤出</div>
              <div className="studio-asset-card__sub">上传或粘贴 SVG</div>
            </button>

            {BUILTIN_SVG_PRESETS.map((preset) => (
              <Tooltip key={preset.id} title={preset.description} mouseEnterDelay={0.4}>
                <button
                  className="studio-asset-card studio-asset-card--wide"
                  onClick={() => onAddBuiltinSVG?.(preset.id)}
                >
                  <div className="studio-asset-card__thumb">
                    {renderThumbImg(
                      `svg:${preset.id}`,
                      preset.name,
                      <BuildOutlined style={{ fontSize: 17, color: '#f59e0b' }} />
                    )}
                    <span className="add-hint">
                      <PlusOutlined />
                    </span>
                  </div>
                  <div className="studio-asset-card__name">{preset.name}</div>
                  <div className="studio-asset-card__sub">内置矢量徽标</div>
                </button>
              </Tooltip>
            ))}
          </div>
        )}

        {activeTab === 'lights' && (
          <div className="asset-cards-grid">
            {SCENE_LIGHT_ASSETS.map((item) => (
              <Tooltip key={item.kind} title={item.description} mouseEnterDelay={0.4}>
                <button
                  className="studio-asset-card studio-asset-card--wide"
                  onClick={() => onAddSceneLight?.(item.kind)}
                >
                  <div className="studio-asset-card__thumb">
                    {renderThumbImg(
                      `light:${item.kind}`,
                      item.name,
                      <BulbOutlined style={{ fontSize: 18, color: item.defaultColor }} />
                    )}
                    <span className="add-hint">
                      <PlusOutlined />
                    </span>
                  </div>
                  <div className="studio-asset-card__name">{item.name}</div>
                  <div className="studio-asset-card__sub">视口可拖拽布光</div>
                </button>
              </Tooltip>
            ))}
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="asset-materials-wrap">
            {!hasSelectedObject && (
              <div className="materials-hint">
                提示：先在视口或场景大纲中选中任意模型，点击材质球即可实时替换其物理材质
              </div>
            )}
            <div className="asset-cards-grid">
              {MATERIAL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  className="studio-asset-card"
                  onClick={() => onApplyMaterialPreset?.(preset.id)}
                >
                  <div className="studio-asset-card__thumb">
                    {renderThumbImg(
                      `material:${preset.id}`,
                      preset.name,
                      <span
                        className="material-ball-preview"
                        style={{ background: preset.previewGradient }}
                      />
                    )}
                  </div>
                  <div className="studio-asset-card__name">{preset.name}</div>
                  <div className="studio-asset-card__sub tabular-nums">
                    M:{preset.metalness.toFixed(1)} R:{preset.roughness.toFixed(1)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'import' && (
          <div className="asset-import-cta">
            <ImportOutlined className="import-cta-icon" />
            <div className="import-cta-title">导入本地 3D 模型资产</div>
            <div className="import-cta-sub">
              支持 GLB、GLTF、FBX、OBJ、STL、PLY 及 ZIP 打包资源（也支持直接拖入 3D 视口）
            </div>
            <Button type="primary" size="small" icon={<ImportOutlined />} onClick={onOpenImport}>
              选择本地模型文件
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AssetsPanel;
