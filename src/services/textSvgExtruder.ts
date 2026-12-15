/**
 * 3D 立体文字 & SVG Logo 倒角挤出服务（100% 离线，支持中文/英文/符号与任意 SVG 矢量图）
 */

import * as THREE from 'three';
import { SVGLoader } from 'three-stdlib';

export interface ExtrudeTextOptions {
  text: string;
  depth?: number;
  bevelEnabled?: boolean;
  bevelThickness?: number;
  bevelSize?: number;
  color?: string;
  metalness?: number;
  roughness?: number;
  fontWeight?: 'normal' | 'bold';
  fontFamily?: string;
}

export interface ExtrudeSVGOptions {
  svgMarkup: string;
  name?: string;
  depth?: number;
  bevelEnabled?: boolean;
  bevelThickness?: number;
  bevelSize?: number;
  overrideColor?: string;
  metalness?: number;
  roughness?: number;
}

export interface BuiltinSVGPreset {
  id: string;
  name: string;
  description: string;
  svg: string;
}

export const BUILTIN_SVG_PRESETS: BuiltinSVGPreset[] = [
  {
    id: 'hex-badge',
    name: '六边形徽标',
    description: '现代科技感镂空六边形品牌徽标',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path fill="#3b82f6" fill-rule="evenodd" d="M60 6 L108 33 L108 87 L60 114 L12 87 L12 33 Z M60 28 L88 44 L88 76 L60 92 L32 76 L32 44 Z"/>
      <polygon fill="#93c5fd" points="60,40 77,50 77,70 60,80 43,70 43,50"/>
    </svg>`,
  },
  {
    id: 'spark-star',
    name: '星芒标识',
    description: '高识别度四角星芒创意徽标',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path fill="#f59e0b" d="M60 6 C64 42 78 56 114 60 C78 64 64 78 60 114 C56 78 42 64 6 60 C42 56 56 42 60 6 Z"/>
    </svg>`,
  },
  {
    id: 'bolt-logo',
    name: '闪电标志',
    description: '动感几何能量闪电矢量标志',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon fill="#eab308" points="68,6 22,66 56,66 48,114 98,52 64,52"/>
    </svg>`,
  },
  {
    id: 'diamond-crest',
    name: '钻石切面',
    description: '极简奢侈品风钻石轮廓 Logo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path fill="#e2e8f0" fill-rule="evenodd" d="M32 18 L88 18 L112 46 L60 108 L8 46 Z M40 30 L26 46 L60 88 L94 46 L80 30 Z"/>
    </svg>`,
  },
];

/* ---------------- Marching Squares 轮廓提取 + 孔洞识别 ---------------- */
interface Pt2 {
  x: number;
  y: number;
}

function pointKey(p: Pt2): string {
  return `${Math.round(p.x * 2)},${Math.round(p.y * 2)}`;
}

function polygonSignedArea(pts: Pt2[]): number {
  let area = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    area += (pts[j].x + pts[i].x) * (pts[j].y - pts[i].y);
  }
  return area * 0.5;
}

function pointInPolygon(pt: Pt2, poly: Pt2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function perpendicularDistance(p: Pt2, a: Pt2, b: Pt2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function simplifyRDP(pts: Pt2[], epsilon: number): Pt2[] {
  if (pts.length <= 3) return pts;
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpendicularDistance(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = simplifyRDP(pts.slice(0, index + 1), epsilon);
    const right = simplifyRDP(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[end]];
}

function traceCanvasContours(canvas: HTMLCanvasElement): THREE.Shape[] {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  const data = ctx.getImageData(0, 0, w, h).data;

  const isSolid = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return data[(y * w + x) * 4 + 3] > 115 ? 1 : 0;
  };

  // Marching squares segment generation
  const segments: [Pt2, Pt2][] = [];
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const tl = isSolid(x, y);
      const tr = isSolid(x + 1, y);
      const br = isSolid(x + 1, y + 1);
      const bl = isSolid(x, y + 1);
      const idx = (tl << 3) | (tr << 2) | (br << 1) | bl;
      if (idx === 0 || idx === 15) continue;

      const top: Pt2 = { x: x + 0.5, y };
      const right: Pt2 = { x: x + 1, y: y + 0.5 };
      const bottom: Pt2 = { x: x + 0.5, y: y + 1 };
      const left: Pt2 = { x, y: y + 0.5 };

      switch (idx) {
        case 1:
          segments.push([left, bottom]);
          break;
        case 2:
          segments.push([bottom, right]);
          break;
        case 3:
          segments.push([left, right]);
          break;
        case 4:
          segments.push([right, top]);
          break;
        case 5:
          segments.push([left, top], [bottom, right]);
          break;
        case 6:
          segments.push([bottom, top]);
          break;
        case 7:
          segments.push([left, top]);
          break;
        case 8:
          segments.push([top, left]);
          break;
        case 9:
          segments.push([top, bottom]);
          break;
        case 10:
          segments.push([top, right], [left, bottom]);
          break;
        case 11:
          segments.push([top, right]);
          break;
        case 12:
          segments.push([right, left]);
          break;
        case 13:
          segments.push([right, bottom]);
          break;
        case 14:
          segments.push([bottom, left]);
          break;
      }
    }
  }

  // Stitch directed segments into closed loops
  const adj = new Map<string, number[]>();
  segments.forEach((seg, i) => {
    const k = pointKey(seg[0]);
    const list = adj.get(k);
    if (list) list.push(i);
    else adj.set(k, [i]);
  });

  const used = new Uint8Array(segments.length);
  const rawLoops: Pt2[][] = [];

  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const loop: Pt2[] = [segments[i][0], segments[i][1]];
    let currKey = pointKey(segments[i][1]);
    const startKey = pointKey(segments[i][0]);
    let guard = 0;

    while (currKey !== startKey && guard < 20000) {
      guard++;
      const candidates = adj.get(currKey);
      if (!candidates) break;
      let nextIdx = -1;
      for (const c of candidates) {
        if (!used[c]) {
          nextIdx = c;
          break;
        }
      }
      if (nextIdx === -1) break;
      used[nextIdx] = 1;
      loop.push(segments[nextIdx][1]);
      currKey = pointKey(segments[nextIdx][1]);
    }

    if (loop.length >= 6) {
      // Remove duplicate closing point and simplify
      const openLoop = loop.slice(0, -1);
      const simplified = simplifyRDP(openLoop, 0.8);
      if (simplified.length >= 3 && Math.abs(polygonSignedArea(simplified)) > 16) {
        // Flip Y to Three.js +Y up coordinates
        rawLoops.push(simplified.map((p) => ({ x: p.x, y: h - p.y })));
      }
    }
  }

  // Classify outer contours vs holes by nesting depth
  const loopsWithMeta = rawLoops
    .map((pts) => ({
      pts,
      absArea: Math.abs(polygonSignedArea(pts)),
      parentIdx: -1,
      depth: 0,
    }))
    .sort((a, b) => b.absArea - a.absArea);

  for (let i = 0; i < loopsWithMeta.length; i++) {
    const samplePt = loopsWithMeta[i].pts[0];
    let bestParent = -1;
    let depth = 0;
    for (let j = 0; j < i; j++) {
      if (pointInPolygon(samplePt, loopsWithMeta[j].pts)) {
        depth++;
        bestParent = j; // Since sorted descending by area, last match is tightest container
      }
    }
    loopsWithMeta[i].depth = depth;
    loopsWithMeta[i].parentIdx = bestParent;
  }

  const shapesMap = new Map<number, THREE.Shape>();
  const shapes: THREE.Shape[] = [];

  // Depth even => outer solid shape; depth odd => hole inside parent
  loopsWithMeta.forEach((item, idx) => {
    if (item.depth % 2 === 0) {
      const shape = new THREE.Shape();
      shape.moveTo(item.pts[0].x, item.pts[0].y);
      for (let k = 1; k < item.pts.length; k++) {
        shape.lineTo(item.pts[k].x, item.pts[k].y);
      }
      shape.closePath();
      shapesMap.set(idx, shape);
      shapes.push(shape);
    }
  });

  loopsWithMeta.forEach((item) => {
    if (item.depth % 2 === 1 && item.parentIdx >= 0) {
      const parentShape = shapesMap.get(item.parentIdx);
      if (parentShape) {
        const hole = new THREE.Path();
        hole.moveTo(item.pts[0].x, item.pts[0].y);
        for (let k = 1; k < item.pts.length; k++) {
          hole.lineTo(item.pts[k].x, item.pts[k].y);
        }
        hole.closePath();
        parentShape.holes.push(hole);
      }
    }
  });

  return shapes;
}

function normalizeAndGroundGroup(group: THREE.Group, targetSpan = 2.8): void {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, 0.001);
  const scaleFactor = targetSpan / maxDim;

  group.children.forEach((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.scale(scaleFactor, scaleFactor, scaleFactor);
    }
  });

  group.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(group);
  const center = scaledBox.getCenter(new THREE.Vector3());
  const minY = scaledBox.min.y;

  group.children.forEach((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.translate(-center.x, -minY, -center.z);
      child.geometry.computeVertexNormals();
      child.geometry.computeBoundingBox();
      child.geometry.computeBoundingSphere();
    }
  });
}

/**
 * 创建 3D 立体倒角文字模型（支持中英文、多行、任意系统字体，100% 离线）
 */
export function createExtrudedTextObject(options: ExtrudeTextOptions): THREE.Group | null {
  const rawText = (options.text || '').trim();
  if (!rawText) return null;

  const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const fontSize = 110;
  const lineHeight = fontSize * 1.24;
  const weight = options.fontWeight === 'normal' ? '500' : '800';
  const family =
    options.fontFamily ||
    '"Inter", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  const fontCss = `${weight} ${fontSize}px ${family}`;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return null;
  mctx.font = fontCss;
  const maxLineWidth = Math.max(
    ...lines.map((line) => mctx.measureText(line).width),
    fontSize
  );

  const padding = 26;
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(1800, Math.ceil(maxLineWidth + padding * 2));
  canvas.height = Math.min(900, Math.ceil(lines.length * lineHeight + padding * 2));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = fontCss;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  lines.forEach((line, idx) => {
    const cy = padding + lineHeight * (idx + 0.5);
    ctx.fillText(line, canvas.width / 2, cy);
  });

  const shapes = traceCanvasContours(canvas);
  if (shapes.length === 0) return null;

  // Scale depth/bevel relative to pixel coordinates before normalization
  const depthPx = Math.max(4, (options.depth ?? 0.32) * 85);
  const bevelEnabled = options.bevelEnabled ?? true;
  const bevelThicknessPx = (options.bevelThickness ?? 0.04) * 55;
  const bevelSizePx = (options.bevelSize ?? 0.03) * 55;

  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: depthPx,
    bevelEnabled,
    bevelThickness: bevelThicknessPx,
    bevelSize: bevelSizePx,
    bevelSegments: 3,
    curveSegments: 10,
  });

  const material = new THREE.MeshPhysicalMaterial({
    name: `3D文字材质`,
    color: new THREE.Color(options.color || '#e2e8f0'),
    metalness: options.metalness ?? 0.45,
    roughness: options.roughness ?? 0.24,
    clearcoat: 0.4,
    clearcoatRoughness: 0.15,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `${rawText.slice(0, 12)}_Mesh`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = `3D文字 · ${rawText.slice(0, 14)}`;
  group.add(mesh);

  normalizeAndGroundGroup(group, Math.min(3.8, Math.max(1.8, rawText.length * 0.48)));
  group.userData = {
    isExtrudedText: true,
    sourceText: rawText,
  };
  return group;
}

/**
 * 解析 SVG 矢量图并挤出为带倒角的 3D Logo 模型
 */
export function createExtrudedSVGObject(options: ExtrudeSVGOptions): THREE.Group | null {
  const markup = (options.svgMarkup || '').trim();
  if (!markup) return null;

  const loader = new SVGLoader();
  const parsed = loader.parse(markup);
  if (!parsed.paths || parsed.paths.length === 0) return null;

  const group = new THREE.Group();
  group.name = options.name || 'SVG 立体徽标';

  // Estimate viewBox span to scale depth proportionally
  const allPoints: THREE.Vector2[] = [];
  parsed.paths.forEach((p) => {
    p.subPaths.forEach((sp) => {
      allPoints.push(...sp.getPoints(8));
    });
  });

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  allPoints.forEach((pt) => {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  });
  const svgSpan = Math.max(maxX - minX, maxY - minY, 10);

  const depthUnits = Math.max(0.02, options.depth ?? 0.28) * (svgSpan * 0.35);
  const bevelEnabled = options.bevelEnabled ?? true;
  const bevelThickness = (options.bevelThickness ?? 0.03) * (svgSpan * 0.25);
  const bevelSize = (options.bevelSize ?? 0.025) * (svgSpan * 0.22);

  let meshIdx = 0;
  parsed.paths.forEach((path) => {
    const fillColor = path.userData?.style?.fill;
    if (fillColor === 'none') return;

    const shapes = SVGLoader.createShapes(path);
    if (shapes.length === 0) return;

    const colorValue =
      options.overrideColor ||
      (fillColor && fillColor !== 'none' ? fillColor : undefined) ||
      (path.color ? `#${path.color.getHexString()}` : '#3b82f6');

    const material = new THREE.MeshPhysicalMaterial({
      name: `SVG材质_${meshIdx + 1}`,
      color: new THREE.Color(colorValue),
      metalness: options.metalness ?? 0.38,
      roughness: options.roughness ?? 0.26,
      clearcoat: 0.45,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    });

    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: depthUnits,
      bevelEnabled,
      bevelThickness,
      bevelSize,
      bevelSegments: 3,
      curveSegments: 16,
    });
    // SVG Y轴向下，翻转为 Three.js Y轴向上
    geo.scale(1, -1, 1);

    const mesh = new THREE.Mesh(geo, material);
    mesh.name = `SVG_Part_${++meshIdx}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // 微小 Z 偏移避免多图层共面闪烁
    mesh.position.z = meshIdx * 0.002 * svgSpan;
    group.add(mesh);
  });

  if (group.children.length === 0) return null;

  normalizeAndGroundGroup(group, 2.4);
  group.userData = {
    isExtrudedSVG: true,
  };
  return group;
}
