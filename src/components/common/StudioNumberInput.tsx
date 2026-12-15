/**
 * 专业 DCC 风格可拖拽微调数值框（Scrubbable Number Input，参考 Blender / Spline）
 * - 在 X/Y/Z 轴徽章上左右拖拽即可实时微调数值（按住 Shift 精细 0.1x 调节）
 * - 双击轴徽章一键复位默认值（0 或 1）
 * - 点击数字区域可直接键入精确值
 */

import React, { useState, useEffect, useRef } from 'react';
import './StudioNumberInput.scss';

export interface StudioNumberInputProps {
  axis: 'x' | 'y' | 'z';
  value: number;
  onChange: (value: number) => void;
  step?: number;
  precision?: number;
  min?: number;
  max?: number;
  defaultValue?: number;
  suffix?: string;
}

export const StudioNumberInput: React.FC<StudioNumberInputProps> = ({
  axis,
  value,
  onChange,
  step = 0.1,
  precision = 2,
  min,
  max,
  defaultValue = 0,
  suffix,
}) => {
  const [editingText, setEditingText] = useState<string | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const startXRef = useRef(0);
  const startValRef = useRef(value);

  const clampAndRound = (raw: number): number => {
    let next = raw;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    const factor = Math.pow(10, precision);
    return Math.round(next * factor) / factor;
  };

  useEffect(() => {
    if (!isScrubbing) return;

    const handleMove = (e: MouseEvent) => {
      const dx = e.clientX - startXRef.current;
      const multiplier = e.shiftKey ? 0.1 : e.altKey ? 5 : 1;
      const delta = (dx / 4) * step * multiplier;
      onChange(clampAndRound(startValRef.current + delta));
    };

    const handleUp = () => {
      setIsScrubbing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isScrubbing, step, precision, min, max, onChange]);

  const handleLabelMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    startXRef.current = e.clientX;
    startValRef.current = value;
    setIsScrubbing(true);
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  const handleLabelDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onChange(defaultValue);
  };

  const commitText = () => {
    if (editingText === null) return;
    const parsed = parseFloat(editingText);
    if (!Number.isNaN(parsed)) {
      onChange(clampAndRound(parsed));
    }
    setEditingText(null);
  };

  const formatted = Number.isFinite(value) ? value.toFixed(precision) : defaultValue.toFixed(precision);

  return (
    <div className={`studio-num-input axis-${axis} ${isScrubbing ? 'is-scrubbing' : ''}`}>
      <span
        className="studio-num-input__axis"
        onMouseDown={handleLabelMouseDown}
        onDoubleClick={handleLabelDoubleClick}
        title={`左右拖拽微调 ${axis.toUpperCase()}（Shift 精细调节，双击复位为 ${defaultValue}）`}
      >
        {axis.toUpperCase()}
      </span>
      <input
        type="text"
        className="studio-num-input__field tabular-nums"
        value={editingText !== null ? editingText : `${formatted}${suffix || ''}`}
        onFocus={(e) => {
          setEditingText(String(value));
          requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => setEditingText(e.target.value)}
        onBlur={commitText}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commitText();
            (e.target as HTMLInputElement).blur();
          } else if (e.key === 'Escape') {
            setEditingText(null);
            (e.target as HTMLInputElement).blur();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const next = clampAndRound(value + step);
            onChange(next);
            setEditingText(String(next));
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            const next = clampAndRound(value - step);
            onChange(next);
            setEditingText(String(next));
          }
        }}
      />
    </div>
  );
};
