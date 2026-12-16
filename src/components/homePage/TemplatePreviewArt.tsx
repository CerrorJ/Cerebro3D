/**
 * 3D 案例与模板封面预览组件
 * 优先渲染真实离屏 WebGL 3D 场景渲染封面，仅在首帧渲染完成前展示极简暗色网格占位
 */

import React from 'react';
import { getTemplateById, type TemplateId } from '@/services/sceneTemplates';
import { getCachedTemplateThumbnail } from '@/services/assetThumbnailRenderer';

interface TemplatePreviewArtProps {
  templateId: TemplateId;
  imageUrl?: string;
  className?: string;
}

export const TemplatePreviewArt: React.FC<TemplatePreviewArtProps> = ({
  templateId,
  imageUrl,
  className = '',
}) => {
  const resolvedUrl = imageUrl || getCachedTemplateThumbnail(templateId);
  const tpl = getTemplateById(templateId);

  if (resolvedUrl) {
    return (
      <div className={`template-art template-art--rendered ${className}`}>
        <img
          src={resolvedUrl}
          alt={tpl.name}
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`template-art template-art--${templateId} ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 42%, ${tpl.accentColor}22 0%, ${tpl.backgroundColor || '#14171f'} 74%)`,
      }}
    >
      <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M28 140L292 140M56 122L264 122M84 104L236 104M112 86L208 86"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
        <path
          d="M160 72L160 152M120 80L78 152M200 80L242 152"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
        <circle
          cx="160"
          cy="90"
          r="24"
          stroke={tpl.accentColor || '#3b82f6'}
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        <ellipse
          cx="160"
          cy="90"
          rx="36"
          ry="13"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
};
