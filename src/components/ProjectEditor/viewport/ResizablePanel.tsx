/**
 * 可调整高度面板容器（ResizablePanel）
 * 修复：拖动触发父组件重渲染导致 onHeightChange 引用变化、useEffect 提前移除 mouseup 监听器，
 * 从而让 `.dragging` 永久残留并锁死 `pointer-events: none` 的严重 Bug。
 */

import React, { useRef, useCallback, useState, useEffect } from 'react';
import type { ResizablePanelProps } from './types';
import './styles/ResizablePanel.scss';

const ResizablePanel: React.FC<ResizablePanelProps> = ({
  children,
  initialHeight = 120,
  minHeight = 0,
  maxHeight = 300,
  position = 'bottom',
  onHeightChange,
}) => {
  const [height, setHeight] = useState(initialHeight);
  const [isDragging, setIsDragging] = useState(false);

  const onHeightChangeRef = useRef(onHeightChange);
  onHeightChangeRef.current = onHeightChange;

  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isDragging) {
      setHeight(initialHeight);
    }
  }, [initialHeight, isDragging]);

  // 仅在组件卸载时清理可能残留的全局拖拽监听
  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      cleanupRef.current?.();

      const startY = e.clientY;
      const startHeight = height;

      setIsDragging(true);
      document.body.classList.add('resizing');

      const onMove = (ev: MouseEvent) => {
        const deltaY = position === 'bottom' ? startY - ev.clientY : ev.clientY - startY;
        const nextHeight = Math.max(minHeight, Math.min(maxHeight, startHeight + deltaY));
        setHeight(nextHeight);
        onHeightChangeRef.current?.(nextHeight);
      };

      const finishDrag = () => {
        setIsDragging(false);
        document.body.classList.remove('resizing');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', finishDrag);
        window.removeEventListener('blur', finishDrag);
        cleanupRef.current = null;
      };

      cleanupRef.current = finishDrag;
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', finishDrag);
      window.addEventListener('blur', finishDrag);
    },
    [height, position, minHeight, maxHeight]
  );

  const handleDoubleClick = useCallback(() => {
    setHeight(initialHeight);
    onHeightChangeRef.current?.(initialHeight);
  }, [initialHeight]);

  return (
    <div
      className={`resizable-panel resizable-panel--${position} ${isDragging ? 'dragging' : ''}`}
      style={{ height: `${height}px` }}
    >
      <div
        className="resizer"
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
        title="拖拽调整高度，双击重置"
      >
        <div className="resizer-handle">
          <div className="resizer-line" />
        </div>
      </div>

      <div className="panel-content">{children}</div>
    </div>
  );
};

export default ResizablePanel;
