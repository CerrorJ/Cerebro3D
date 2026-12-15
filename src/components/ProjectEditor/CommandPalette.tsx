/**
 * 全局命令面板（Ctrl+K，参考 Figma / Blender F3 / Linear）
 * 键盘快速检索执行：添加物体、应用材质预设、切换着色/HDRI/机位、开启测距/热点标注、保存与多格式导出
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Modal, Input } from 'antd';
import {
  SearchOutlined,
  PlusOutlined,
  BgColorsOutlined,
  SunOutlined,
  EyeOutlined,
  ExportOutlined,
  ToolOutlined,
} from '@ant-design/icons';

export interface CommandPaletteItem {
  id: string;
  title: string;
  subtitle?: string;
  group: '创建对象' | 'PBR 材质' | '环境与着色' | '视口工具' | '保存与导出';
  shortcut?: string;
  keywords?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandPaletteItem[];
}

const GROUP_ICONS: Record<CommandPaletteItem['group'], React.ReactNode> = {
  创建对象: <PlusOutlined />,
  'PBR 材质': <BgColorsOutlined />,
  环境与着色: <SunOutlined />,
  视口工具: <ToolOutlined />,
  保存与导出: <ExportOutlined />,
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose, items }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 28);
    return items
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle || ''} ${item.group} ${item.keywords || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 28);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = (item?: CommandPaletteItem) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={520}
      centered
      className="studio-command-palette-modal"
      styles={{ body: { padding: 0 } }}
    >
      <div className="studio-command-palette">
        <div className="palette-search-bar">
          <SearchOutlined className="palette-search-icon" />
          <Input
            variant="borderless"
            placeholder="输入命令、几何体、材质、着色模式或导出格式..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) => Math.max(0, prev - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                executeItem(filtered[activeIndex]);
              }
            }}
          />
          <kbd className="studio-kbd">ESC</kbd>
        </div>

        <div className="palette-list">
          {filtered.length === 0 ? (
            <div className="palette-empty">未找到匹配的命令</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                type="button"
                key={item.id}
                className={`palette-row ${idx === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => executeItem(item)}
              >
                <span className="palette-row__icon">
                  {GROUP_ICONS[item.group] || <EyeOutlined />}
                </span>
                <div className="palette-row__body">
                  <span className="palette-row__title">{item.title}</span>
                  {item.subtitle && <span className="palette-row__sub">{item.subtitle}</span>}
                </div>
                <span className="palette-row__group">{item.group}</span>
                {item.shortcut && <kbd className="studio-kbd">{item.shortcut}</kbd>}
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};
