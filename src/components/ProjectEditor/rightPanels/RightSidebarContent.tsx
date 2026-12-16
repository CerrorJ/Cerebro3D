/**
 * 右侧检查器内容路由器
 * 为对象/材质/几何面板增加真实未选中空状态，并内置 PBR 材质预设快捷应用条
 */

import React from 'react';
import { Empty } from 'antd';
import type { RightSidebarTabType } from './types';
import SceneConfigPanel from './SceneConfigPanel';
import CameraConfigPanel from './CameraConfigPanel';
import LightingConfigPanel from './LightingConfigPanel';
import PostProcessingPanel from './PostProcessingPanel';
import WeatherConfigPanel from './WeatherConfigPanel';
import RendererConfigPanel from './RendererConfigPanel';
import HistoryPanel from './HistoryPanel';
import AnimationPanel from './AnimationPanel';
import ObjectPanel from './ObjectPanel';
import MaterialPanel from './MaterialPanel';
import GeometryPanel from './GeometryPanel';
import InteractionPanel from './InteractionPanel';
import { MATERIAL_PRESETS } from '@/services/primitiveFactory';

interface RightSidebarContentProps {
  currentTab: RightSidebarTabType;
  panelsProps: Record<string, any>;
}

const EmptyObjectHint: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <div className="inspector-empty-state">
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={null} />
    <div className="empty-title">{title}</div>
    <div className="empty-sub">{subtitle}</div>
  </div>
);

const RightSidebarContent: React.FC<RightSidebarContentProps> = ({ currentTab, panelsProps }) => {
  const {
    hasSelectedObject,
    projectInfo,
    historyState,
    historyConfig,
    animationState,
    objectState,
    materialState,
    geometryState,
    ...handlers
  } = panelsProps;

  return (
    <div className="studio-inspector__content-inner">
      {currentTab === 'scene' && (
        <SceneConfigPanel
          projectInfo={projectInfo}
          onProjectInfoChange={handlers.onProjectInfoChange}
        />
      )}

      {currentTab === 'camera' && <CameraConfigPanel />}
      {currentTab === 'lighting' && <LightingConfigPanel />}
      {currentTab === 'postprocess' && <PostProcessingPanel />}
      {currentTab === 'weather' && <WeatherConfigPanel />}
      {currentTab === 'renderer' && <RendererConfigPanel />}

      {currentTab === 'history' && (
        <HistoryPanel
          historyState={historyState}
          config={historyConfig}
          onClearHistory={handlers.onClearHistory}
          onJumpToRecord={handlers.onJumpToRecord}
          onFilterChange={handlers.onFilterChange}
          onConfigChange={handlers.onConfigChange}
        />
      )}

      {currentTab === 'animation' && (
        <AnimationPanel
          animationState={animationState}
          onAnimationSelect={handlers.onAnimationSelect}
          onAnimationPlay={handlers.onAnimationPlay}
          onAnimationPause={handlers.onAnimationPause}
          onAnimationStop={handlers.onAnimationStop}
          onAnimationDelete={handlers.onAnimationDelete}
          onProgressChange={handlers.onProgressChange}
          onSpeedChange={handlers.onSpeedChange}
          onPlaybackConfigChange={handlers.onPlaybackConfigChange}
          onConfigChange={handlers.onConfigChange}
          onSearch={handlers.onSearch}
          onFilter={handlers.onFilter}
        />
      )}

      {currentTab === 'object' &&
        (hasSelectedObject ? (
          <ObjectPanel
            objectState={objectState}
            onInfoChange={handlers.onObjectInfoChange}
            onTransformChange={handlers.onObjectTransformChange}
            onShadowChange={handlers.onObjectShadowChange}
            onVisibilityChange={handlers.onObjectVisibilityChange}
            onRenderOrderChange={handlers.onObjectRenderOrderChange}
            onClippingChange={handlers.onObjectClippingChange}
            onExplodeChange={handlers.onObjectExplodeChange}
            onCustomDataChange={handlers.onObjectCustomDataChange}
          />
        ) : (
          <EmptyObjectHint
            title="未选中 3D 对象"
            subtitle="在视口中点击任意模型，或在左侧场景大纲中选择节点以编辑变换、阴影、剖切与爆炸视图。"
          />
        ))}

      {currentTab === 'material' &&
        (hasSelectedObject ? (
          <div className="material-inspector-wrap">
            {/* 快捷 PBR 材质球预设条 */}
            <div className="material-quick-presets">
              <div className="presets-label">一键物理材质预设</div>
              <div className="presets-swatches">
                {MATERIAL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    className="preset-swatch-btn"
                    title={`${preset.name} (M:${preset.metalness} R:${preset.roughness})`}
                    onClick={() => handlers.onApplyMaterialPreset?.(preset.id)}
                  >
                    <span
                      className="swatch-ball"
                      style={{ background: preset.previewGradient }}
                    />
                    <span className="swatch-label">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <MaterialPanel
              materialState={materialState}
              onInfoChange={handlers.onMaterialInfoChange}
              onAppearanceChange={handlers.onMaterialAppearanceChange}
              onTextureChange={handlers.onMaterialTextureChange}
              onRenderChange={handlers.onMaterialRenderChange}
              onApplyProceduralTexture={handlers.onApplyProceduralTexture}
              onCustomDataChange={handlers.onMaterialCustomDataChange}
              onMaterialSelect={handlers.onMaterialSelect}
              onMaterialApply={handlers.onMaterialApply}
            />
          </div>
        ) : (
          <EmptyObjectHint
            title="未选中可编辑材质"
            subtitle="选择一个网格对象后，可实时调节基础色、金属度、粗糙度、透明度或一键套用 PBR 材质预设。"
          />
        ))}

      {currentTab === 'interaction' &&
        (hasSelectedObject ? (
          <InteractionPanel
            objectName={objectState?.info?.name}
            interactionConfig={panelsProps.interactionConfig}
            onInteractionChange={handlers.onInteractionChange}
            onEnterPreviewMode={handlers.onEnterPreviewMode}
            sceneLightKind={panelsProps.sceneLightKind}
            sceneLightParams={panelsProps.sceneLightParams}
            onSceneLightParamsChange={handlers.onSceneLightParamsChange}
            variants={panelsProps.variants}
            activeVariantId={panelsProps.activeVariantId}
            onCaptureVariant={handlers.onCaptureVariant}
            onApplyVariant={handlers.onApplyVariant}
            onDeleteVariant={handlers.onDeleteVariant}
          />
        ) : (
          <EmptyObjectHint
            title="未选中交互对象"
            subtitle="在视口或场景大纲中选中任意模型或独立光源，即可配置无代码点击/悬停交互态或拖拽布光参数。"
          />
        ))}

      {currentTab === 'geometry' &&
        (hasSelectedObject ? (
          <GeometryPanel
            geometryState={geometryState}
            onInfoChange={handlers.onGeometryInfoChange}
            onMorphSettingsChange={handlers.onGeometryMorphSettingsChange}
            onOperationsChange={handlers.onGeometryOperationsChange}
            onShowVertexNormals={handlers.onShowVertexNormals}
            onComputeVertexNormals={handlers.onComputeVertexNormals}
            onCenter={handlers.onCenter}
            onRefreshBounds={handlers.onRefreshBounds}
            onCustomDataChange={handlers.onGeometryCustomDataChange}
            parametricKind={panelsProps.parametricKind}
            parametricParams={panelsProps.parametricParams}
            onParametricChange={handlers.onParametricChange}
          />
        ) : (
          <EmptyObjectHint
            title="未选中几何体"
            subtitle="选中网格对象后可查看真实顶点数、三角面、包围盒尺寸，并执行法线重算、归心或切换几何体。"
          />
        ))}
    </div>
  );
};

export default RightSidebarContent;
