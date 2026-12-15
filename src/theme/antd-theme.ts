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
      defaultBg: studioPalette.bgSurface,
      defaultBorderColor: studioPalette.borderDefault,
      defaultColor: studioPalette.textPrimary,
      defaultHoverBg: studioPalette.bgHover,
      defaultHoverBorderColor: studioPalette.borderStrong,
      defaultHoverColor: '#ffffff',
      primaryShadow: 'none',
      defaultShadow: 'none',
    },
    Input: {
      colorBgContainer: '#121418',
      hoverBorderColor: studioPalette.borderStrong,
      activeBorderColor: studioPalette.accent,
      activeShadow: '0 0 0 2px rgba(59, 130, 246, 0.18)',
    },
    InputNumber: {
      colorBgContainer: '#121418',
      hoverBorderColor: studioPalette.borderStrong,
      activeBorderColor: studioPalette.accent,
      activeShadow: '0 0 0 2px rgba(59, 130, 246, 0.18)',
      handleBg: studioPalette.bgSurface,
      handleHoverColor: studioPalette.textPrimary,
    },
    Select: {
      colorBgContainer: '#121418',
      colorBgElevated: studioPalette.bgElevated,
      optionSelectedBg: studioPalette.accentSubtle,
      optionActiveBg: studioPalette.bgHover,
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
      contentBg: studioPalette.bgPanel,
      headerBg: studioPalette.bgPanel,
      footerBg: studioPalette.bgPanel,
    },
    Dropdown: {
      colorBgElevated: studioPalette.bgElevated,
      controlItemBgHover: studioPalette.bgHover,
    },
    Tooltip: {
      colorBgSpotlight: '#272b34',
      colorTextLightSolid: studioPalette.textPrimary,
      fontSize: 11,
    },
    Slider: {
      railBg: '#272b34',
      railHoverBg: '#323744',
      trackBg: studioPalette.accent,
      trackHoverBg: studioPalette.accentHover,
      handleColor: '#e8eaef',
      handleActiveColor: studioPalette.accent,
      handleSize: 10,
      handleSizeHover: 12,
    },
    Switch: {
      colorPrimary: studioPalette.accent,
      colorPrimaryHover: studioPalette.accentHover,
      trackHeightSM: 16,
      trackMinWidthSM: 28,
    },
    Segmented: {
      trackBg: '#121418',
      itemSelectedBg: studioPalette.bgElevated,
      itemColor: studioPalette.textSecondary,
      itemSelectedColor: studioPalette.textPrimary,
      itemHoverColor: studioPalette.textPrimary,
    },
    Tabs: {
      inkBarColor: studioPalette.accent,
      itemSelectedColor: studioPalette.textPrimary,
      itemColor: studioPalette.textSecondary,
      itemHoverColor: studioPalette.textPrimary,
    },
  },
};

export default antdTheme;
