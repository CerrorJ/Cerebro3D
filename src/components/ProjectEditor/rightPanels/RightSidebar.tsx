/**
 * 右侧上下文智能检查器（Inspector）- 参考 Spline / Unity / Blender
 * 告别 12 个杂乱堆叠图标栏与“开发中”占位页：
 * 顶部分为「对象」与「场景」两大上下文模式，选中 3D 物体自动切换到对象检查器
 */

import React, { useState, useEffect } from 'react';
import { Segmented, Tooltip } from 'antd';
import {
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  AppstoreOutlined,
  BgColorsOutlined,
  DeploymentUnitOutlined,
  ThunderboltOutlined,
  PlaySquareOutlined,
  GlobalOutlined,
  SunOutlined,
  VideoCameraOutlined,
  DesktopOutlined,
  SlidersOutlined,
  CloudOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import type { RightSidebarProps, RightSidebarTabType } from './types';
import RightSidebarContent from './RightSidebarContent';
import './styles/RightSidebar.scss';

type InspectorMode = 'object' | 'scene';

const OBJECT_TABS: { id: RightSidebarTabType; label: string; icon: React.ReactNode }[] = [
  { id: 'object', label: '属性', icon: <AppstoreOutlined /> },
  { id: 'material', label: '材质', icon: <BgColorsOutlined /> },
  { id: 'geometry', label: '几何', icon: <DeploymentUnitOutlined /> },
  { id: 'interaction', label: '交互', icon: <ThunderboltOutlined /> },
  { id: 'animation', label: '动画', icon: <PlaySquareOutlined /> },
];

const SCENE_TABS: { id: RightSidebarTabType; label: string; icon: React.ReactNode }[] = [
  { id: 'scene', label: '场景', icon: <GlobalOutlined /> },
  { id: 'lighting', label: '灯光', icon: <SunOutlined /> },
  { id: 'camera', label: '相机', icon: <VideoCameraOutlined /> },
  { id: 'renderer', label: '渲染', icon: <DesktopOutlined /> },
  { id: 'postprocess', label: '后期', icon: <SlidersOutlined /> },
  { id: 'weather', label: '天气', icon: <CloudOutlined /> },
  { id: 'history', label: '历史', icon: <HistoryOutlined /> },
];

const OBJECT_TAB_IDS = new Set<RightSidebarTabType>(OBJECT_TABS.map((t) => t.id));

const RightSidebar: React.FC<RightSidebarProps> = ({
  activeTab = 'scene',
  onTabChange,
  visible = true,
  width = 308,
  collapsible = true,
  defaultCollapsed = false,
  onCollapseChange,
  panelsProps = {},
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const updateCollapsed = (next: boolean) => {
    setCollapsed(next);
    onCollapseChange?.(next);
  };
  const [currentTab, setCurrentTab] = useState<RightSidebarTabType>(activeTab);
  const hasSelectedObject = Boolean(panelsProps.hasSelectedObject);
  const selectedObjectName = panelsProps.objectState?.info?.name;

  useEffect(() => {
    setCurrentTab(activeTab);
  }, [activeTab]);

  // 上下文智能切换：当用户选中 3D 对象时自动切入对象属性，取消选中时不强行踢出但可自由查看场景
  useEffect(() => {
    if (hasSelectedObject && !OBJECT_TAB_IDS.has(currentTab)) {
      setCurrentTab('object');
      onTabChange?.('object');
    }
  }, [hasSelectedObject]);

  if (!visible) return null;

  const mode: InspectorMode = OBJECT_TAB_IDS.has(currentTab) ? 'object' : 'scene';
  const activeTabList = mode === 'object' ? OBJECT_TABS : SCENE_TABS;

  const handleModeChange = (nextMode: InspectorMode) => {
    const nextTab: RightSidebarTabType = nextMode === 'object' ? 'object' : 'scene';
    setCurrentTab(nextTab);
    onTabChange?.(nextTab);
  };

  const handleSelectTab = (tab: RightSidebarTabType) => {
    setCurrentTab(tab);
    onTabChange?.(tab);
    if (collapsed) updateCollapsed(false);
  };

  if (collapsed) {
    return (
      <aside className="studio-inspector studio-inspector--collapsed">
        <Tooltip title="展开检查器" placement="left">
          <button
            className="inspector-collapse-btn"
            onClick={() => updateCollapsed(false)}
            aria-label="展开检查器"
          >
            <MenuFoldOutlined />
          </button>
        </Tooltip>
        <div className="inspector-rail-icons">
          {[...OBJECT_TABS, ...SCENE_TABS].map((tab) => (
            <Tooltip key={tab.id} title={tab.label} placement="left">
              <button
                className={`rail-icon-btn ${currentTab === tab.id ? 'is-active' : ''}`}
                onClick={() => handleSelectTab(tab.id)}
              >
                {tab.icon}
              </button>
            </Tooltip>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="studio-inspector" style={{ width }}>
      {/* 顶部上下文模式切换 */}
      <div className="studio-inspector__header">
        <Segmented
          size="small"
          block
          value={mode}
          onChange={(val) => handleModeChange(val as InspectorMode)}
          options={[
            {
              value: 'object',
              label: hasSelectedObject ? `对象 · ${selectedObjectName || '已选'}` : '对象',
            },
            { value: 'scene', label: '场景与渲染' },
          ]}
        />
        {collapsible && (
          <Tooltip title="收起检查器" placement="left">
            <button
              className="inspector-collapse-btn"
              onClick={() => updateCollapsed(true)}
              aria-label="收起检查器"
            >
              <MenuUnfoldOutlined />
            </button>
          </Tooltip>
        )}
      </div>

      {/* 子标签条 */}
      <div className="studio-inspector__subtabs">
        {activeTabList.map((tab) => (
          <button
            key={tab.id}
            className={`inspector-subtab ${currentTab === tab.id ? 'is-active' : ''}`}
            onClick={() => handleSelectTab(tab.id)}
          >
            <span className="subtab-icon">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 面板内容 */}
      <div className="studio-inspector__body">
        <RightSidebarContent currentTab={currentTab} panelsProps={panelsProps} />
      </div>
    </aside>
  );
};

export default RightSidebar;
