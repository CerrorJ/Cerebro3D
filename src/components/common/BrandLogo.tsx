/**
 * Cerebro3D 品牌标识 —— 「棱面 C」
 * 一个带厚度的六边形环缺去右侧一段形成字母 C，光源来自左上方；
 * 开口处的青色光点象征「智能」。源文件：public/brand/cerebro3d-mark.svg
 */

import React, { useId } from 'react';

export interface BrandLogoProps {
  /** 渲染尺寸（px），默认 24 */
  size?: number;
  className?: string;
  /** 无障碍标题；传空字符串则视为纯装饰 */
  title?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 24, className, title = 'Cerebro3D' }) => {
  // 同一页面可能渲染多个 logo，渐变 id 必须唯一
  const sparkId = `c3d-spark-${useId().replace(/:/g, '')}`;
  const decorative = title === '';

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="-12 -12 24 24"
      xmlns="http://www.w3.org/2000/svg"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
    >
      <defs>
        <radialGradient id={sparkId} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".35" stopColor="#a5f3fc" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g strokeLinejoin="round" strokeWidth=".4">
        <path d="M-8.66,-5 L0,-10 L0,-5.2 L-4.5,-2.6Z" fill="#d6e6ff" stroke="#d6e6ff" />
        <path d="M0,-10 L8.66,-5 L4.5,-2.6 L0,-5.2Z" fill="#8fb9ff" stroke="#8fb9ff" />
        <path d="M-8.66,5 L-8.66,-5 L-4.5,-2.6 L-4.5,2.6Z" fill="#4f8ff7" stroke="#4f8ff7" />
        <path d="M0,10 L-8.66,5 L-4.5,2.6 L0,5.2Z" fill="#2f5fe0" stroke="#2f5fe0" />
        <path d="M8.66,5 L0,10 L0,5.2 L4.5,2.6Z" fill="#1f2a86" stroke="#1f2a86" />
      </g>
      <circle cx="6.6" cy="0" r="3.6" fill={`url(#${sparkId})`} />
      <circle cx="6.6" cy="0" r="1.05" fill="#ffffff" />
    </svg>
  );
};

export default BrandLogo;
