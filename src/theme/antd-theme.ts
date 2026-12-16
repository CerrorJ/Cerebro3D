/**
 * Ant Design 主题配置 - Neutral Dark Studio
 * 面向专业 3D 创作工具的低干扰中性深色设计系统
 */

import { theme, type ThemeConfig } from 'antd';

export const studioPalette = {
  // 中性深灰表面层级（参考 Blender / Spline / PlayCanvas）
  bgApp: '#0f1012',
  bgPanel: '#16181c',
  bgSurface: '#1c1f25',
  bgElevated: '#23272f',
  bgHover: '#2b303a',
  bgActive: '#323845',

  // 文字层级
  textPrimary: '#e8eaef',
  textSecondary: '#9aa2b1',
  textMuted: '#687080',
  textDisabled: '#4b5260',

  // 细分割线（克制，无发光边框）
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderDefault: 'rgba(255, 255, 255, 0.1)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  // 克制的工作室主色
  accent: '#3b82f6',
  accentHover: '#5294ff',
  accentActive: '#2563eb',
  accentSubtle: 'rgba(59, 130, 246, 0.16)',

  // 语义色
  success: '#22c55e',
  warning: '#eab308',
  error: '#ef4444',
  info: '#3b82f6',
} as const;

export const antdTheme: ThemeConfig = {
  algorithm: [theme.darkAlgorithm],
  token: {
    colorPrimary: studioPalette.accent,
    colorPrimaryHover: studioPalette.accentHover,
    colorPrimaryActive: studioPalette.accentActive,
    colorSuccess: studioPalette.success,
    colorWarning: studioPalette.warning,
    colorError: studioPalette.error,
    colorInfo: studioPalette.info,

    colorBgBase: studioPalette.bgApp,
    colorBgLayout: studioPalette.bgApp,
    colorBgContainer: studioPalette.bgSurface,
    colorBgElevated: studioPalette.bgElevated,
    colorBgSpotlight: '#2a2f3a',

    colorText: studioPalette.textPrimary,
    colorTextSecondary: studioPalette.textSecondary,
    colorTextTertiary: studioPalette.textMuted,
    colorTextQuaternary: studioPalette.textDisabled,

    colorBorder: studioPalette.borderDefault,
    colorBorderSecondary: studioPalette.borderSubtle,
    colorSplit: studioPalette.borderSubtle,

    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    borderRadiusXS: 3,

    controlHeight: 28,
    controlHeightSM: 24,
    controlHeightLG: 34,

    fontFamily:
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
    fontFamilyCode:
      '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
    fontSize: 12,
    fontSizeSM: 11,
    fontSizeLG: 14,

    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
    boxShadowSecondary: '0 4px 12px rgba(0, 0, 0, 0.32)',
    wireframe: false,
  },
  components: {
    Button: {
      defaultBg: '#1e2128',
      defaultBorderColor: 'rgba(255, 255, 255, 0.1)',
      defaultColor: studioPalette.textPrimary,
      defaultHoverBg: '#272b35',
      defaultHoverBorderColor: 'rgba(255, 255, 255, 0.18)',
      defaultHoverColor: '#ffffff',
      defaultActiveBg: '#2d323e',
      primaryColor: '#f8fafc',
      colorPrimary: '#3574e2',
      colorPrimaryHover: '#4583f0',
      colorPrimaryActive: '#2b63c9',
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      borderRadius: 6,
      borderRadiusSM: 5,
    },
    Input: {
      colorBgContainer: '#111317',
      hoverBorderColor: 'rgba(255, 255, 255, 0.18)',
      activeBorderColor: '#4c8bf5',
      activeShadow: '0 0 0 2px rgba(76, 139, 245, 0.16)',
      addonBg: '#191c22',
      borderRadius: 6,
      borderRadiusSM: 5,
    },
    InputNumber: {
      colorBgContainer: '#111317',
      hoverBorderColor: 'rgba(255, 255, 255, 0.18)',
      activeBorderColor: '#4c8bf5',
      activeShadow: '0 0 0 2px rgba(76, 139, 245, 0.16)',
      handleBg: '#191c22',
      handleBorderColor: 'rgba(255, 255, 255, 0.08)',
      handleHoverColor: studioPalette.textPrimary,
      handleVisible: 'auto',
      borderRadius: 6,
      borderRadiusSM: 5,
    },
    Select: {
      colorBgContainer: '#111317',
      colorBgElevated: '#1a1d24',
      hoverBorderColor: 'rgba(255, 255, 255, 0.18)',
      activeBorderColor: '#4c8bf5',
      activeOutlineColor: 'rgba(76, 139, 245, 0.16)',
      optionSelectedBg: 'rgba(59, 130, 246, 0.18)',
      optionSelectedColor: '#ffffff',
      optionActiveBg: 'rgba(255, 255, 255, 0.06)',
      optionPadding: '5px 10px',
      borderRadius: 6,
      borderRadiusSM: 5,
    },
    ColorPicker: {
      colorBgElevated: '#1a1d24',
      borderRadius: 6,
      borderRadiusSM: 5,
    },
    Checkbox: {
      colorBgContainer: '#111317',
      colorBorder: 'rgba(255, 255, 255, 0.22)',
      colorPrimary: '#3574e2',
      colorPrimaryHover: '#4583f0',
      borderRadiusSM: 4,
    },
    Radio: {
      colorBgContainer: '#111317',
      colorBorder: 'rgba(255, 255, 255, 0.22)',
      colorPrimary: '#3574e2',
    },
    Collapse: {
      headerBg: 'transparent',
      contentBg: 'transparent',
      headerPadding: '8px 10px',
      contentPadding: '8px 10px 12px',
    },
    Tree: {
      colorBgContainer: 'transparent',
      nodeSelectedBg: studioPalette.accentSubtle,
      nodeHoverBg: 'rgba(255, 255, 255, 0.05)',
      titleHeight: 28,
    },
    Modal: {
      contentBg: '#17191f',
      headerBg: '#17191f',
      footerBg: '#17191f',
      titleColor: studioPalette.textPrimary,
      titleFontSize: 13,
      borderRadiusLG: 10,
    },
    Popover: {
      colorBgElevated: '#1a1d24',
      borderRadiusLG: 8,
    },
    Popconfirm: {
      colorBgElevated: '#1a1d24',
    },
    Dropdown: {
      colorBgElevated: '#1a1d24',
      controlItemBgHover: 'rgba(255, 255, 255, 0.07)',
      controlItemBgActive: 'rgba(59, 130, 246, 0.16)',
      borderRadiusLG: 8,
      paddingBlock: 5,
    },
    Message: {
      contentBg: '#1b1f27',
      borderRadiusLG: 8,
    },
    Tooltip: {
      colorBgSpotlight: '#1f232c',
      colorTextLightSolid: studioPalette.textPrimary,
      fontSize: 11,
      borderRadius: 6,
    },
    Slider: {
      railBg: 'rgba(255, 255, 255, 0.11)',
      railHoverBg: 'rgba(255, 255, 255, 0.16)',
      railSize: 3,
      trackBg: '#4c8bf5',
      trackHoverBg: '#649df8',
      handleColor: '#e8eaef',
      handleActiveColor: '#ffffff',
      handleActiveOutlineColor: 'rgba(76, 139, 245, 0.25)',
      dotActiveBorderColor: '#4c8bf5',
      handleSize: 10,
      handleSizeHover: 11,
      handleLineWidth: 1,
      handleLineWidthHover: 1.5,
    },
    Switch: {
      colorPrimary: '#3574e2',
      colorPrimaryHover: '#4583f0',
      handleBg: '#f1f5f9',
      handleShadow: '0 1px 3px rgba(0, 0, 0, 0.45)',
      trackHeight: 16,
      trackMinWidth: 30,
      trackPadding: 2,
      trackHeightSM: 15,
      trackMinWidthSM: 27,
      handleSize: 12,
      handleSizeSM: 11,
    },
    Segmented: {
      trackBg: '#101216',
      trackPadding: 2,
      itemSelectedBg: '#252a34',
      itemColor: studioPalette.textSecondary,
      itemSelectedColor: studioPalette.textPrimary,
      itemHoverColor: studioPalette.textPrimary,
      itemHoverBg: 'rgba(255, 255, 255, 0.04)',
    },
    Tabs: {
      inkBarColor: '#4c8bf5',
      itemSelectedColor: studioPalette.textPrimary,
      itemColor: studioPalette.textSecondary,
      itemHoverColor: studioPalette.textPrimary,
    },
    Tag: {
      defaultBg: 'rgba(255, 255, 255, 0.06)',
      defaultColor: studioPalette.textSecondary,
      borderRadiusSM: 4,
    },
    Progress: {
      remainingColor: 'rgba(255, 255, 255, 0.08)',
      defaultColor: '#4c8bf5',
    },
  },
};

export default antdTheme;
