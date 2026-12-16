/**
 * 顶部专业工作台工具栏（Pro 完整版）
 * 新增：Ctrl+K 命令面板入口 + 透明底 PNG / 360° 视频录制 / 独立 HTML 展示页导出菜单
 */

import React from 'react';
import { Input, Tooltip, Dropdown, Button, Popconfirm } from 'antd';
import type { MenuProps } from 'antd';
import {
  LeftOutlined,
  PlusOutlined,
  ImportOutlined,
  UndoOutlined,
  RedoOutlined,
  CopyOutlined,
  DeleteOutlined,
  ClearOutlined,
  SaveOutlined,
  ExportOutlined,
  CameraOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  DownOutlined,
  SearchOutlined,
  Html5Outlined,
  VideoCameraAddOutlined,
  FileImageOutlined,
  PlayCircleOutlined,
  CodeOutlined,
  FontSizeOutlined,
  BulbOutlined,
  RobotOutlined,
  AppstoreAddOutlined,
  DashboardOutlined,
  MobileOutlined,
} from '@ant-design/icons';
import { PRIMITIVE_ASSETS, ASSEMBLY_ASSETS, type BuiltinAssetKind } from '@/services/primitiveFactory';
import { SCENE_LIGHT_ASSETS, type SceneLightKind } from '@/services/interactionEngine';
import { BrandLogo } from '@/components/common/BrandLogo';
import './styles/Toolbar.scss';

export interface StudioToolbarProps {
  projectTitle: string;
  onTitleChange: (title: string) => void;
  onBackHome: () => void;
  isDirty: boolean;
  lastSavedText?: string;
  hasSelection: boolean;
  canUndo: boolean;
  canRedo: boolean;
  cleanMode: boolean;
  onToggleCleanMode: () => void;
  previewMode: boolean;
  onTogglePreviewMode: () => void;
  onOpenCommandPalette: () => void;
  onOpenAiCopilot: () => void;
  onOpenModelingTools: () => void;
  onOpenDiagnostics: () => void;
  onAddBuiltinObject: (kind: BuiltinAssetKind) => void;
  onOpenTextModal: () => void;
  onOpenSVGModal: () => void;
  onAddSceneLight: (kind: SceneLightKind) => void;
  onOpenImport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClearScene: () => void;
  onSave: () => void;
  onScreenshot: () => void;
  onExportTransparentPNG: (scaleFactor?: 1 | 2 | 4) => void;
  onRecord360Video: () => void;
  onExportStandaloneHTML: () => void;
  onExportR3FCode: () => void;
  onExportUSDZ: () => void;
  onExportGLB: () => void;
  onExportGLTF: () => void;
  onExportJSON: () => void;
}

const Toolbar: React.FC<StudioToolbarProps> = ({
  projectTitle,
  onTitleChange,
  onBackHome,
  isDirty,
  lastSavedText,
  hasSelection,
  canUndo,
  canRedo,
  cleanMode,
  onToggleCleanMode,
  previewMode,
  onTogglePreviewMode,
  onOpenCommandPalette,
  onOpenAiCopilot,
  onOpenModelingTools,
  onOpenDiagnostics,
  onAddBuiltinObject,
  onOpenTextModal,
  onOpenSVGModal,
  onAddSceneLight,
  onOpenImport,
  onUndo,
  onRedo,
  onDuplicate,
  onDelete,
  onClearScene,
  onSave,
  onScreenshot,
  onExportTransparentPNG,
  onRecord360Video,
  onExportStandaloneHTML,
  onExportR3FCode,
  onExportUSDZ,
  onExportGLB,
  onExportGLTF,
  onExportJSON,
}) => {
  const addMenuItems: MenuProps['items'] = [
    {
      type: 'group',
      label: '3D 文字与矢量挤出',
      children: [
        {
          key: 'extrude-text',
          icon: <FontSizeOutlined />,
          label: '3D 立体文字 (支持中文/倒角)...',
          onClick: onOpenTextModal,
        },
        {
          key: 'extrude-svg',
          icon: <ImportOutlined />,
          label: 'SVG Logo 矢量挤出...',
          onClick: onOpenSVGModal,
        },
      ],
    },
    { type: 'divider' },
    {
      type: 'group',
      label: '独立可拖拽光源',
      children: SCENE_LIGHT_ASSETS.map((l) => ({
        key: `light-${l.kind}`,
        icon: <BulbOutlined />,
        label: l.name,
        onClick: () => onAddSceneLight(l.kind),
      })),
    },
    { type: 'divider' },
    {
      type: 'group',
      label: '基础几何体',
      children: PRIMITIVE_ASSETS.map((item) => ({
        key: item.kind,
        label: item.name,
        onClick: () => onAddBuiltinObject(item.kind),
      })),
    },
    { type: 'divider' },
    {
      type: 'group',
      label: '多部件组合道具',
      children: ASSEMBLY_ASSETS.map((item) => ({
        key: item.kind,
        label: item.name,
        onClick: () => onAddBuiltinObject(item.kind),
      })),
    },
    { type: 'divider' },
    {
      key: 'import-file',
      icon: <ImportOutlined />,
      label: '导入外部 3D 模型 (GLB / OBJ / FBX / STL)...',
      onClick: onOpenImport,
    },
  ];

  const toolsMenuItems: MenuProps['items'] = [
    {
      key: 'command-palette',
      icon: <SearchOutlined />,
      label: (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <span>全局命令面板</span>
          <kbd className="studio-kbd">Ctrl+K</kbd>
        </div>
      ),
      onClick: onOpenCommandPalette,
    },
    { type: 'divider' },
    {
      key: 'ai-copilot',
      icon: <RobotOutlined style={{ color: '#60a5fa' }} />,
      label: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <span>AI 自然语言场景助手</span>
          <span style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>离线指令即用 · 可接自定义 LLM</span>
        </div>
      ),
      onClick: onOpenAiCopilot,
    },
    {
      key: 'modeling-tools',
      icon: <AppstoreAddOutlined />,
      label: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <span>阵列 / 散布与布尔运算 (CSG)</span>
          <span style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>线性/环形阵列、挖孔与融合建模</span>
        </div>
      ),
      onClick: onOpenModelingTools,
    },
    {
      key: 'diagnostics',
      icon: <DashboardOutlined />,
      label: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <span>资产性能体检与轻量化优化</span>
          <span style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>面数统计、重算法线、合并冗余材质</span>
        </div>
      ),
      onClick: onOpenDiagnostics,
    },
  ];

  const exportMenuItems: MenuProps['items'] = [
    {
      type: 'group',
      label: '交互展示与媒体交付',
      children: [
        {
          key: 'html',
          icon: <Html5Outlined />,
          label: (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 250 }}>
              <span>导出独立展示网页 (.html)</span>
              <span style={{ fontSize: 10, color: 'var(--studio-text-muted)', whiteSpace: 'normal', lineHeight: 1.35 }}>
                内嵌 GLB/机位/热点；打开时需联网加载 jsDelivr Three.js
              </span>
            </div>
          ),
          onClick: onExportStandaloneHTML,
        },
        {
          key: 'r3f-code',
          icon: <CodeOutlined />,
          label: (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 250 }}>
              <span>导出 R3F 场景脚手架 (.tsx)</span>
              <span style={{ fontSize: 10, color: 'var(--studio-text-muted)', whiteSpace: 'normal', lineHeight: 1.35 }}>
                仅保留基础几何/材质/灯光；复杂外部模型以包围盒占位
              </span>
            </div>
          ),
          onClick: onExportR3FCode,
        },
        {
          key: 'usdz-ar',
          icon: <MobileOutlined />,
          label: (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 250 }}>
              <span>AR 实景预览 / 导出 (.usdz)</span>
              <span style={{ fontSize: 10, color: 'var(--studio-text-muted)', whiteSpace: 'normal', lineHeight: 1.35 }}>
                iPhone Safari 直接唤起 AR 相机；桌面端下载 .usdz（仅含静态 PBR 网格）
              </span>
            </div>
          ),
          onClick: onExportUSDZ,
        },
        {
          key: 'transparent-png-1x',
          icon: <FileImageOutlined />,
          label: '透明底高清渲染图 1x (.png)',
          onClick: () => onExportTransparentPNG(1),
        },
        {
          key: 'transparent-png-2x',
          icon: <FileImageOutlined />,
          label: '透明底超清渲染图 2x (.png)',
          onClick: () => onExportTransparentPNG(2),
        },
        {
          key: 'transparent-png-4x',
          icon: <FileImageOutlined />,
          label: '透明底 4K 超分渲染图 4x (.png)',
          onClick: () => onExportTransparentPNG(4),
        },
        {
          key: 'video-360',
          icon: <VideoCameraAddOutlined />,
          label: '录制 360° 转盘展示视频 (.webm)',
          onClick: onRecord360Video,
        },
        {
          key: 'png',
          icon: <CameraOutlined />,
          label: '下载当前视口渲染图 (.png)',
          onClick: onScreenshot,
        },
      ],
    },
    { type: 'divider' },
    {
      type: 'group',
      label: '3D 资产与完整工程备份',
      children: [
        {
          key: 'glb',
          label: '导出 GLB 模型（推荐，二进制）',
          onClick: onExportGLB,
        },
        {
          key: 'gltf',
          label: '导出 GLTF 模型（JSON）',
          onClick: onExportGLTF,
        },
        {
          key: 'json',
          label: (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 250 }}>
              <span>导出完整项目备份 (.cerebro.json)</span>
              <span style={{ fontSize: 10, color: 'var(--studio-text-muted)', whiteSpace: 'normal', lineHeight: 1.35 }}>
                内嵌全部外部 GLB 模型、光照、机位与关键帧，可跨设备迁移
              </span>
            </div>
          ),
          onClick: onExportJSON,
        },
      ],
    },
  ];

  return (
    <header className="studio-toolbar">
      <div className="studio-toolbar__left">
        <Tooltip title="返回项目工作区" placement="bottomLeft">
          <button className="toolbar-icon-btn" onClick={onBackHome} aria-label="返回工作区">
            <LeftOutlined />
          </button>
        </Tooltip>

        <div className="toolbar-brand-icon" onClick={onBackHome} title="Cerebro3D">
          <BrandLogo size={20} title="" />
        </div>

        <Input
          className="toolbar-title-input"
          value={projectTitle}
          onChange={(e) => onTitleChange(e.target.value)}
          variant="borderless"
          placeholder="未命名场景"
          aria-label="项目名称"
        />

        <span className={`toolbar-save-badge ${isDirty ? 'is-dirty' : 'is-saved'}`}>
          <span className="status-dot" />
          {isDirty ? '未保存' : lastSavedText || '已保存'}
        </span>
      </div>

      <div className="studio-toolbar__center">
        <Dropdown menu={{ items: addMenuItems }} trigger={['click']} placement="bottom">
          <Button size="small" type="primary" icon={<PlusOutlined />} className="toolbar-add-btn">
            添加 <DownOutlined style={{ fontSize: 10 }} />
          </Button>
        </Dropdown>

        <Tooltip title="导入本地 3D 模型（也支持直接拖入视口）" placement="bottom">
          <Button size="small" icon={<ImportOutlined />} onClick={onOpenImport}>
            导入模型
          </Button>
        </Tooltip>

        <Dropdown menu={{ items: toolsMenuItems }} trigger={['click']} placement="bottom">
          <button className="toolbar-cmd-pill" type="button">
            <AppstoreAddOutlined />
            <span>工具</span>
            <DownOutlined style={{ fontSize: 9 }} />
          </button>
        </Dropdown>

        <span className="toolbar-sep" />

        <Tooltip title="撤销 (Ctrl+Z)" placement="bottom">
          <button
            className="toolbar-icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="撤销"
          >
            <UndoOutlined />
          </button>
        </Tooltip>

        <Tooltip title="重做 (Ctrl+Y)" placement="bottom">
          <button
            className="toolbar-icon-btn"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="重做"
          >
            <RedoOutlined />
          </button>
        </Tooltip>

        <span className="toolbar-sep" />

        <Tooltip title="复制选中对象 (Ctrl+D)" placement="bottom">
          <button
            className="toolbar-icon-btn"
            onClick={onDuplicate}
            disabled={!hasSelection}
            aria-label="复制"
          >
            <CopyOutlined />
          </button>
        </Tooltip>

        <Tooltip title="删除选中对象 (Delete)" placement="bottom">
          <button
            className="toolbar-icon-btn toolbar-icon-btn--danger"
            onClick={onDelete}
            disabled={!hasSelection}
            aria-label="删除"
          >
            <DeleteOutlined />
          </button>
        </Tooltip>

        <Popconfirm
          title="清空场景中的所有 3D 对象？"
          description="清空操作会移除所有模型并保留灯光，确认继续？"
          onConfirm={onClearScene}
          okText="确认清空"
          cancelText="取消"
          okButtonProps={{ danger: true }}
        >
          <Tooltip title="清空场景对象" placement="bottom">
            <button className="toolbar-icon-btn" aria-label="清空场景">
              <ClearOutlined />
            </button>
          </Tooltip>
        </Popconfirm>
      </div>

      <div className="studio-toolbar__right">
        <Tooltip
          title={previewMode ? '退出交互预览并返回编辑' : '进入交互预览模式（体验点击/悬停无代码动画）'}
          placement="bottom"
        >
          <Button
            size="small"
            className="toolbar-desktop-only"
            type={previewMode ? 'primary' : 'default'}
            icon={<PlayCircleOutlined />}
            onClick={onTogglePreviewMode}
          >
            {previewMode ? '退出预览' : '预览交互'}
          </Button>
        </Tooltip>

        <Tooltip title={cleanMode ? '退出纯净预览模式' : '纯净预览模式（隐藏辅助线与面板）'} placement="bottom">
          <button
            className={`toolbar-icon-btn toolbar-desktop-only ${cleanMode ? 'is-active' : ''}`}
            onClick={onToggleCleanMode}
            aria-label="纯净预览"
          >
            {cleanMode ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          </button>
        </Tooltip>

        <Tooltip title="快速导出视口 PNG 截图" placement="bottom">
          <button className="toolbar-icon-btn toolbar-desktop-only" onClick={onScreenshot} aria-label="截图">
            <CameraOutlined />
          </button>
        </Tooltip>

        <Tooltip title="保存本地快照与封面 (Ctrl+S)" placement="bottom">
          <Button size="small" icon={<SaveOutlined />} onClick={onSave}>
            保存
          </Button>
        </Tooltip>

        <Dropdown menu={{ items: exportMenuItems }} trigger={['click']} placement="bottomRight">
          <Button size="small" icon={<ExportOutlined />}>
            导出 <DownOutlined style={{ fontSize: 10 }} />
          </Button>
        </Dropdown>
      </div>
    </header>
  );
};

export default Toolbar;
