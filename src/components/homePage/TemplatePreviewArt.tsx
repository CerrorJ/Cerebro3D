/**
 * 极简工业级 3D 线框模板预览图（仅在项目尚未生成真实 WebGL 截图前作为优雅占位）
 * 告别纯色渐变卡片与 AI 装饰图形
 */

import React from 'react';
import type { TemplateId } from '@/services/sceneTemplates';

interface TemplatePreviewArtProps {
  templateId: TemplateId;
  className?: string;
}

export const TemplatePreviewArt: React.FC<TemplatePreviewArtProps> = ({
  templateId,
  className = '',
}) => {
  return (
    <div className={`template-art template-art--${templateId} ${className}`}>
      {templateId === 'studio-stage' && (
        <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* 透视地面网格 */}
          <path d="M20 148L300 148M48 134L272 134M76 120L244 120" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <path d="M160 112L160 158M112 118L76 158M208 118L244 158" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          {/* 展台 */}
          <ellipse cx="160" cy="128" rx="64" ry="16" fill="#20242c" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
          <ellipse cx="160" cy="122" rx="56" ry="13" fill="#181b21" stroke="rgba(212,166,86,0.55)" strokeWidth="1" />
          {/* 主雕塑线框 */}
          <circle cx="160" cy="76" r="28" stroke="#d4a656" strokeWidth="1.5" strokeOpacity="0.9" />
          <ellipse cx="160" cy="76" rx="34" ry="14" transform="rotate(-26 160 76)" stroke="#d4a656" strokeWidth="1.2" strokeOpacity="0.65" />
          <ellipse cx="160" cy="76" rx="34" ry="14" transform="rotate(26 160 76)" stroke="#e8eaef" strokeWidth="1" strokeOpacity="0.4" />
          {/* 侧球与柱 */}
          <circle cx="92" cy="108" r="14" fill="rgba(148,185,235,0.12)" stroke="rgba(148,185,235,0.45)" strokeWidth="1.1" />
          <rect x="220" y="88" width="22" height="36" rx="3" fill="#232832" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        </svg>
      )}

      {templateId === 'material-lab' && (
        <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="28" y1="132" x2="292" y2="132" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <defs>
            <radialGradient id="ml-gold" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#f3d48c" />
              <stop offset="100%" stopColor="#7a561e" />
            </radialGradient>
            <radialGradient id="ml-ceramic" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#f4f6fa" />
              <stop offset="100%" stopColor="#8f97a6" />
            </radialGradient>
            <radialGradient id="ml-obsidian" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#4c5363" />
              <stop offset="100%" stopColor="#121418" />
            </radialGradient>
            <radialGradient id="ml-glass" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="rgba(220,238,255,0.7)" />
              <stop offset="100%" stopColor="rgba(100,145,195,0.18)" />
            </radialGradient>
          </defs>
          <circle cx="70" cy="96" r="24" fill="url(#ml-gold)" stroke="rgba(255,255,255,0.15)" />
          <circle cx="130" cy="96" r="24" fill="url(#ml-ceramic)" stroke="rgba(255,255,255,0.15)" />
          <circle cx="190" cy="96" r="24" fill="url(#ml-obsidian)" stroke="rgba(255,255,255,0.2)" />
          <circle cx="250" cy="96" r="24" fill="url(#ml-glass)" stroke="rgba(175,210,255,0.45)" />
          <ellipse cx="70" cy="132" rx="18" ry="3.5" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="130" cy="132" rx="18" ry="3.5" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="190" cy="132" rx="18" ry="3.5" fill="rgba(0,0,0,0.45)" />
          <ellipse cx="250" cy="132" rx="18" ry="3.5" fill="rgba(0,0,0,0.3)" />
        </svg>
      )}

      {templateId === 'architectural-blocks' && (
        <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M32 142L288 142" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          {/* 基座 */}
          <rect x="82" y="130" width="120" height="12" fill="#262a32" stroke="rgba(255,255,255,0.14)" />
          {/* 拱门立柱与横梁 */}
          <rect x="96" y="66" width="22" height="64" fill="#2c3038" stroke="rgba(255,255,255,0.18)" />
          <rect x="166" y="66" width="22" height="64" fill="#2c3038" stroke="rgba(255,255,255,0.18)" />
          <rect x="88" y="48" width="108" height="18" fill="#363b45" stroke="rgba(255,255,255,0.22)" />
          {/* 红陶圆球 */}
          <circle cx="142" cy="116" r="14" fill="#b85d43" fillOpacity="0.85" stroke="rgba(255,255,255,0.2)" />
          {/* 台灯 */}
          <line x1="234" y1="138" x2="228" y2="80" stroke="#d4a656" strokeWidth="2" />
          <path d="M216 80L244 80L236 66L224 66Z" fill="#2c3038" stroke="rgba(255,255,255,0.22)" />
          <ellipse cx="234" cy="140" rx="14" ry="3.5" fill="#262a32" stroke="rgba(255,255,255,0.14)" />
        </svg>
      )}

      {templateId === 'blank' && (
        <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* 极简透视网格 + 原点坐标轴 */}
          <path d="M40 135L280 135M65 115L255 115M90 95L230 95M115 75L205 75" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
          <path d="M160 65L160 148M124 72L84 148M196 72L236 148" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
          {/* RGB XYZ 坐标轴 */}
          <line x1="160" y1="108" x2="196" y2="108" stroke="#ef4444" strokeWidth="1.6" />
          <line x1="160" y1="108" x2="160" y2="70" stroke="#22c55e" strokeWidth="1.6" />
          <line x1="160" y1="108" x2="136" y2="126" stroke="#3b82f6" strokeWidth="1.6" />
          <circle cx="160" cy="108" r="2.5" fill="#e8eaef" />
        </svg>
      )}
    </div>
  );
};
