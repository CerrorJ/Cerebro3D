/**
 * 专业建模工具集（纯前端离线）：
 * 1. 线性阵列 / 环形阵列 / 随机散布（Array / Radial / Scatter）
 * 2. 浏览器端 BSP 布尔建模引擎（CSG：并集 Union / 差集挖孔 Subtract / 交集 Intersect）
 */

import * as THREE from 'three';
import { deepCloneObject3D, findPrimaryMesh } from './primitiveFactory';

/* ============================================================================
 * 1. 阵列复制与随机散布（Linear Array / Radial Array / Random Scatter）
 * ========================================================================== */

export interface ArrayScatterOptions {
  mode: 'linear' | 'radial' | 'scatter';
  count: number;
  spacingX?: number;
  spacingY?: number;
  spacingZ?: number;
  radius?: number;
  rotateTowardsCenter?: boolean;
  scaleJitter?: number; // 0 ~ 0.6
  randomRotationY?: boolean;
}

export function generateArrayOrScatterClones(
  source: THREE.Object3D,
  options: ArrayScatterOptions
): THREE.Object3D[] {
  const count = Math.max(1, Math.min(48, Math.round(options.count)));
  const clones: THREE.Object3D[] = [];
  const baseName = source.name || '对象';

  if (options.mode === 'linear') {
    const dx = options.spacingX ?? 1.8;
    const dy = options.spacingY ?? 0;
    const dz = options.spacingZ ?? 0;
    for (let i = 1; i <= count; i++) {
      const c = deepCloneObject3D(source);
      c.name = `${baseName}_阵列_${i}`;
      c.position.set(
        source.position.x + dx * i,
        source.position.y + dy * i,
        source.position.z + dz * i
      );
      clones.push(c);
    }
  } else if (options.mode === 'radial') {
    const radius = Math.max(0.4, options.radius ?? 3.0);
    const total = count + 1;
    for (let i = 1; i < total; i++) {
      const angle = (i / total) * Math.PI * 2;
      const c = deepCloneObject3D(source);
      c.name = `${baseName}_环形_${i}`;
      c.position.set(
        source.position.x + Math.cos(angle) * radius - radius,
        source.position.y,
        source.position.z + Math.sin(angle) * radius
      );
      if (options.rotateTowardsCenter !== false) {
        c.rotation.y = source.rotation.y - angle;
      }
      clones.push(c);
    }
  } else {
    // scatter
    const radius = Math.max(1, options.radius ?? 5.0);
    const jitter = Math.max(0, Math.min(0.6, options.scaleJitter ?? 0.25));
    for (let i = 1; i <= count; i++) {
      const c = deepCloneObject3D(source);
      c.name = `${baseName}_散布_${i}`;
      const r = Math.sqrt(Math.random()) * radius;
      const theta = Math.random() * Math.PI * 2;
      c.position.set(
        source.position.x + Math.cos(theta) * r,
        source.position.y,
        source.position.z + Math.sin(theta) * r
      );
      if (options.randomRotationY !== false) {
        c.rotation.y = Math.random() * Math.PI * 2;
      }
      if (jitter > 0) {
        const s = 1 + (Math.random() * 2 - 1) * jitter;
        c.scale.multiplyScalar(Math.max(0.25, s));
      }
      clones.push(c);
    }
  }

  return clones;
}

/* ============================================================================
 * 2. 浏览器端 BSP 布尔运算引擎（CSG: Union / Subtract / Intersect）
 * ========================================================================== */

export type CSGOperation = 'union' | 'subtract' | 'intersect';

const EPS = 1e-5;

class CSGVertex {
  constructor(
    public pos: THREE.Vector3,
    public normal: THREE.Vector3,
    public uv: THREE.Vector2
  ) {}

  clone(): CSGVertex {
    return new CSGVertex(this.pos.clone(), this.normal.clone(), this.uv.clone());
  }

  flip(): void {
    this.normal.negate();
  }

  interpolate(other: CSGVertex, t: number): CSGVertex {
    return new CSGVertex(
      this.pos.clone().lerp(other.pos, t),
      this.normal.clone().lerp(other.normal, t).normalize(),
      this.uv.clone().lerp(other.uv, t)
    );
  }
}

class CSGPlane {
  constructor(public normal: THREE.Vector3, public w: number) {}

  clone(): CSGPlane {
    return new CSGPlane(this.normal.clone(), this.w);
  }

  flip(): void {
    this.normal.negate();
    this.w = -this.w;
  }

  static fromPoints(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): CSGPlane | null {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-12) return null;
    n.normalize();
    return new CSGPlane(n, n.dot(a));
  }

  splitPolygon(
    polygon: CSGPolygon,
    coplanarFront: CSGPolygon[],
    coplanarBack: CSGPolygon[],
    front: CSGPolygon[],
    back: CSGPolygon[]
  ): void {
    const COPLANAR = 0;
    const FRONT = 1;
    const BACK = 2;
    const SPANNING = 3;

    let polygonType = 0;
    const types: number[] = [];

    for (let i = 0; i < polygon.vertices.length; i++) {
      const t = this.normal.dot(polygon.vertices[i].pos) - this.w;
      const type = t < -EPS ? BACK : t > EPS ? FRONT : COPLANAR;
      polygonType |= type;
      types.push(type);
    }

    switch (polygonType) {
      case COPLANAR:
        (this.normal.dot(polygon.plane.normal) > 0 ? coplanarFront : coplanarBack).push(polygon);
        break;
      case FRONT:
        front.push(polygon);
        break;
      case BACK:
        back.push(polygon);
        break;
      case SPANNING: {
        const f: CSGVertex[] = [];
        const b: CSGVertex[] = [];
        for (let i = 0; i < polygon.vertices.length; i++) {
          const j = (i + 1) % polygon.vertices.length;
          const ti = types[i];
          const tj = types[j];
          const vi = polygon.vertices[i];
          const vj = polygon.vertices[j];
          if (ti !== BACK) f.push(vi);
          if (ti !== FRONT) b.push(ti !== BACK ? vi.clone() : vi);
          if ((ti | tj) === SPANNING) {
            const denom = this.normal.dot(vj.pos.clone().sub(vi.pos));
            const t = Math.abs(denom) > 1e-12 ? (this.w - this.normal.dot(vi.pos)) / denom : 0.5;
            const v = vi.interpolate(vj, Math.max(0, Math.min(1, t)));
            f.push(v);
            b.push(v.clone());
          }
        }
        if (f.length >= 3) {
          const fp = CSGPolygon.create(f);
          if (fp) front.push(fp);
        }
        if (b.length >= 3) {
          const bp = CSGPolygon.create(b);
          if (bp) back.push(bp);
        }
        break;
      }
    }
  }
}

class CSGPolygon {
  constructor(public vertices: CSGVertex[], public plane: CSGPlane) {}

  static create(vertices: CSGVertex[]): CSGPolygon | null {
    if (vertices.length < 3) return null;
    const plane = CSGPlane.fromPoints(vertices[0].pos, vertices[1].pos, vertices[2].pos);
    if (!plane) return null;
    return new CSGPolygon(vertices, plane);
  }

  clone(): CSGPolygon {
    return new CSGPolygon(
      this.vertices.map((v) => v.clone()),
      this.plane.clone()
    );
  }

  flip(): void {
    this.vertices.reverse().forEach((v) => v.flip());
    this.plane.flip();
  }
}

class BSPNode {
  plane: CSGPlane | null = null;
  front: BSPNode | null = null;
  back: BSPNode | null = null;
  polygons: CSGPolygon[] = [];

  constructor(polygons?: CSGPolygon[]) {
    if (polygons && polygons.length > 0) {
      this.build(polygons);
    }
  }

  clone(): BSPNode {
    const node = new BSPNode();
    node.plane = this.plane?.clone() || null;
    node.front = this.front?.clone() || null;
    node.back = this.back?.clone() || null;
    node.polygons = this.polygons.map((p) => p.clone());
    return node;
  }

  invert(): void {
    for (let i = 0; i < this.polygons.length; i++) {
      this.polygons[i].flip();
    }
    this.plane?.flip();
    this.front?.invert();
    this.back?.invert();
    const temp = this.front;
    this.front = this.back;
    this.back = temp;
  }

  clipPolygons(polygons: CSGPolygon[]): CSGPolygon[] {
    if (!this.plane) return polygons.slice();
    let front: CSGPolygon[] = [];
    let back: CSGPolygon[] = [];
    for (let i = 0; i < polygons.length; i++) {
      this.plane.splitPolygon(polygons[i], front, back, front, back);
    }
    if (this.front) front = this.front.clipPolygons(front);
    if (this.back) back = this.back.clipPolygons(back);
    else back = [];
    return front.concat(back);
  }

  clipTo(bsp: BSPNode): void {
    this.polygons = bsp.clipPolygons(this.polygons);
    if (this.front) this.front.clipTo(bsp);
    if (this.back) this.back.clipTo(bsp);
  }

  allPolygons(): CSGPolygon[] {
    let polys = this.polygons.slice();
    if (this.front) polys = polys.concat(this.front.allPolygons());
    if (this.back) polys = polys.concat(this.back.allPolygons());
    return polys;
  }

  build(polygons: CSGPolygon[], depth = 0): void {
    if (!polygons.length) return;
    // 防止极高面数模型栈溢出
    if (depth > 96) {
      this.polygons.push(...polygons);
      return;
    }
    if (!this.plane) this.plane = polygons[0].plane.clone();
    const front: CSGPolygon[] = [];
    const back: CSGPolygon[] = [];
    for (let i = 0; i < polygons.length; i++) {
      this.plane.splitPolygon(polygons[i], this.polygons, this.polygons, front, back);
    }
    if (front.length) {
      if (!this.front) this.front = new BSPNode();
      this.front.build(front, depth + 1);
    }
    if (back.length) {
      if (!this.back) this.back = new BSPNode();
      this.back.build(back, depth + 1);
    }
  }
}

function meshToPolygons(mesh: THREE.Mesh): CSGPolygon[] {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const posAttr = geo.getAttribute('position');
  if (!posAttr) return [];

  const normAttr = geo.getAttribute('normal');
  const uvAttr = geo.getAttribute('uv');
  const index = geo.getIndex();
  const matrix = mesh.matrixWorld;
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);

  const readVert = (idx: number): CSGVertex => {
    const p = new THREE.Vector3(posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx)).applyMatrix4(matrix);
    const n = normAttr
      ? new THREE.Vector3(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx))
          .applyMatrix3(normalMatrix)
          .normalize()
      : new THREE.Vector3(0, 1, 0);
    const uv = uvAttr
      ? new THREE.Vector2(uvAttr.getX(idx), uvAttr.getY(idx))
      : new THREE.Vector2(0, 0);
    return new CSGVertex(p, n, uv);
  };

  const polygons: CSGPolygon[] = [];
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(posAttr.count / 3);
  for (let i = 0; i < triCount; i++) {
    const i0 = index ? index.getX(i * 3) : i * 3;
    const i1 = index ? index.getX(i * 3 + 1) : i * 3 + 1;
    const i2 = index ? index.getX(i * 3 + 2) : i * 3 + 2;
    const poly = CSGPolygon.create([readVert(i0), readVert(i1), readVert(i2)]);
    if (poly) polygons.push(poly);
  }
  return polygons;
}

function polygonsToGeometry(polygons: CSGPolygon[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (const poly of polygons) {
    const verts = poly.vertices;
    for (let i = 2; i < verts.length; i++) {
      const tri = [verts[0], verts[i - 1], verts[i]];
      for (const v of tri) {
        positions.push(v.pos.x, v.pos.y, v.pos.z);
        normals.push(v.normal.x, v.normal.y, v.normal.z);
        uvs.push(v.uv.x, v.uv.y);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * 对两个 3D 对象执行真实布尔运算（并集 / 差集挖孔 / 交集），返回新的独立 Mesh
 */
export function performCSGBoolean(
  objA: THREE.Object3D,
  objB: THREE.Object3D,
  operation: CSGOperation
): { mesh: THREE.Mesh | null; error?: string } {
  const meshA = findPrimaryMesh(objA);
  const meshB = findPrimaryMesh(objB);
  if (!meshA || !meshB) {
    return { mesh: null, error: '布尔运算需要两个包含网格几何体的 3D 对象' };
  }

  const polysA = meshToPolygons(meshA);
  const polysB = meshToPolygons(meshB);
  if (polysA.length === 0 || polysB.length === 0) {
    return { mesh: null, error: '选中对象的几何体面数为空' };
  }
  if (polysA.length + polysB.length > 18000) {
    return {
      mesh: null,
      error: '参与布尔运算的总三角面数超过 18,000，建议使用中低面数基础体以保证实时响应',
    };
  }

  const a = new BSPNode(polysA);
  const b = new BSPNode(polysB);

  let resultPolys: CSGPolygon[];
  if (operation === 'union') {
    a.clipTo(b);
    b.clipTo(a);
    b.invert();
    b.clipTo(a);
    b.invert();
    a.build(b.allPolygons());
    resultPolys = a.allPolygons();
  } else if (operation === 'subtract') {
    a.invert();
    a.clipTo(b);
    b.clipTo(a);
    b.invert();
    b.clipTo(a);
    b.invert();
    a.build(b.allPolygons());
    a.invert();
    resultPolys = a.allPolygons();
  } else {
    // intersect
    a.invert();
    b.clipTo(a);
    b.invert();
    a.clipTo(b);
    b.clipTo(a);
    a.build(b.allPolygons());
    a.invert();
    resultPolys = a.allPolygons();
  }

  if (resultPolys.length === 0) {
    return { mesh: null, error: '两个模型未相交或运算结果为空体积，请调整它们的位置重叠后再试' };
  }

  const geo = polygonsToGeometry(resultPolys);
  // 归心到几何体中心，并把结果定位在对应世界坐标
  geo.computeBoundingBox();
  const center = geo.boundingBox ? geo.boundingBox.getCenter(new THREE.Vector3()) : new THREE.Vector3();
  geo.translate(-center.x, -center.y, -center.z);
  geo.computeVertexNormals();

  const baseMat = Array.isArray(meshA.material) ? meshA.material[0] : meshA.material;
  const resultMat = baseMat
    ? baseMat.clone()
    : new THREE.MeshStandardMaterial({ color: '#8b95a5', metalness: 0.2, roughness: 0.4 });

  const opLabels: Record<CSGOperation, string> = {
    union: '并集',
    subtract: '差集',
    intersect: '交集',
  };

  const resultMesh = new THREE.Mesh(geo, resultMat);
  resultMesh.name = `${objA.name || 'A'}_${opLabels[operation]}_${objB.name || 'B'}`;
  resultMesh.position.copy(center);
  resultMesh.castShadow = true;
  resultMesh.receiveShadow = true;
  resultMesh.userData = {
    isCSGResult: true,
    csgOperation: operation,
  };

  return { mesh: resultMesh };
}
