// 课页里讲立体图形共用的一套几何体：观察台小件和开场视频都从这里搭模型，两边的几何体是同一份。
// 每个几何体交出四样：faces 面、edges 棱、curves 曲的交线、verts 顶点。
import * as THREE from 'three';
import { makeLine } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const near = (a, b) => a.distanceToSquared(b) < 1e-8;

/** 一圈点：n 个，半径 r，高度 y，rot 是起始角 */
export const ring = (n, r, y, rot = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = rot + ((i + 0.5) / n) * Math.PI * 2;
    return V(Math.cos(a) * r, y, Math.sin(a) * r);
  });

function faceMaterial(flat) {
  return new THREE.MeshStandardMaterial({
    roughness: 0.62,
    metalness: 0,
    flatShading: flat,
    side: THREE.DoubleSide,
    // 面往后让一点，压在面边上的线和点才不会被面盖住
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

/** 平面多边形的一个面。points 按顺序给，凸多边形。 */
function flatFace(points, kind) {
  const pos = [];
  for (let i = 1; i < points.length - 1; i++) {
    for (const p of [points[0], points[i], points[i + 1]]) pos.push(p.x, p.y, p.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const center = points.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / points.length);
  const normal = new THREE.Vector3().subVectors(points[1], points[0]).cross(new THREE.Vector3().subVectors(points[2], points[0])).normalize();
  if (normal.dot(center) < 0) normal.negate();
  return { mesh: new THREE.Mesh(geo, faceMaterial(true)), center, normal, kind, pts: points };
}

/** 曲面（圆柱、圆锥的侧面和球面）：用 three 自带的几何体，朝向随看点变，所以不给固定法线 */
function curvedFace(geo, kind, center) {
  return { mesh: new THREE.Mesh(geo, faceMaterial(false)), center, normal: null, kind, pts: null };
}

const edge = (a, b, kind) => ({ a, b, mid: a.clone().add(b).multiplyScalar(0.5), kind });

/** 棱柱：上、下两个一样的多边形，侧面都是长方形 */
export function prism(lo, hi) {
  const n = lo.length;
  const faces = [], edges = [], verts = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push(flatFace([lo[i], lo[j], hi[j], hi[i]], 'side'));
    edges.push(edge(lo[i], lo[j], 'base'), edge(hi[i], hi[j], 'base'), edge(lo[i], hi[i], 'side'));
    verts.push(lo[i], hi[i]);
  }
  faces.push(flatFace(hi, 'base'), flatFace(lo, 'base'));
  return { faces, edges, verts, curves: [] };
}

export function box(a, h, c) {
  const sq = (y) => [V(-a, y, -c), V(a, y, -c), V(a, y, c), V(-a, y, c)];
  return prism(sq(-h), sq(h));
}

/** 棱锥：一个多边形底面，侧面都收到同一个顶点 */
export function pyramid(base, apex) {
  const faces = [flatFace(base, 'base')], edges = [], verts = [apex];
  for (let i = 0; i < base.length; i++) {
    const p = base[i], q = base[(i + 1) % base.length];
    faces.push(flatFace([p, q, apex], 'side'));
    edges.push(edge(p, q, 'base'), edge(p, apex, 'side'));
    verts.push(p);
  }
  return { faces, edges, verts, curves: [] };
}

const circle = (r, y) => ring(64, r, y, 0);

export function cylinder(r, h) {
  const top = new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2).translate(0, h / 2, 0);
  const bottom = new THREE.CircleGeometry(r, 64).rotateX(Math.PI / 2).translate(0, -h / 2, 0);
  const side = new THREE.CylinderGeometry(r, r, h, 64, 1, true);
  return {
    faces: [curvedFace(top, 'base', V(0, h / 2, 0)), curvedFace(bottom, 'base', V(0, -h / 2, 0)), curvedFace(side, 'side', V(0, 0, 0))],
    edges: [],
    verts: [],
    curves: [circle(r, h / 2), circle(r, -h / 2)],
  };
}

export function cone(r, yb, ya) {
  const h = ya - yb, cy = (ya + yb) / 2;
  const side = new THREE.ConeGeometry(r, h, 64, 1, true).translate(0, cy, 0);
  const base = new THREE.CircleGeometry(r, 64).rotateX(Math.PI / 2).translate(0, yb, 0);
  return {
    faces: [curvedFace(base, 'base', V(0, yb, 0)), curvedFace(side, 'side', V(0, cy, 0))],
    edges: [],
    verts: [V(0, ya, 0)],
    curves: [circle(r, yb)],
  };
}

export function sphere(r) {
  return { faces: [curvedFace(new THREE.SphereGeometry(r, 64, 40), 'side', V(0, 0, 0))], edges: [], verts: [], curves: [] };
}

/** 棱和顶点朝外的方向：取相邻面法线的平均。圆锥的顶点旁边没有平面，就取它自己所在的方向 */
export function outward(rec) {
  const touches = (f, p) => f.pts && f.pts.some((q) => near(q, p));
  const avg = (adj) => {
    const s = adj.reduce((t, f) => t.add(f.normal), V(0, 0, 0));
    return s.lengthSq() > 1e-8 ? s.normalize() : null;
  };
  for (const e of rec.edges) e.normal = avg(rec.faces.filter((f) => touches(f, e.a) && touches(f, e.b)));
  rec.verts = rec.verts.map((p) => ({ p, normal: avg(rec.faces.filter((f) => touches(f, p))) || p.clone().normalize() }));
}

// ---------- 零件 ----------
// 每个零件带：名字、数量、朝向各个方向的锚点（引线挑最朝着自己的那个用）、亮起来时要染色的元素


const idx = (arr, test) => arr.map((x, i) => (test(x) ? i : -1)).filter((i) => i >= 0);
const anchor = (p, n) => ({ p, n });

function prismParts(baseName) {
  return (rec) => {
    const n = rec.faces.filter((f) => f.kind === 'side').length;
    return [
      { name: '底面', shape: baseName, count: 2, unit: '个', chips: 1, lit: { faces: idx(rec.faces, (f) => f.kind === 'base') }, anchors: rec.faces.filter((f) => f.kind === 'base').map((f) => anchor(f.center, f.normal)) },
      { name: '侧面', shape: '长方形', count: n, unit: '个', chips: 2, lit: { faces: idx(rec.faces, (f) => f.kind === 'side') }, anchors: rec.faces.filter((f) => f.kind === 'side').map((f) => anchor(f.center, f.normal)) },
      { name: '侧棱', shape: '', count: n, unit: '条', chips: 2, lit: { edges: idx(rec.edges, (e) => e.kind === 'side') }, anchors: rec.edges.filter((e) => e.kind === 'side').map((e) => anchor(e.mid, e.normal)) },
      { name: '顶点', shape: '', count: 2 * n, unit: '个', chips: 2, lit: { verts: rec.verts.map((_, i) => i) }, anchors: rec.verts.map((v) => anchor(v.p, v.normal)) },
    ];
  };
}

function pyramidParts(baseName) {
  return (rec) => {
    const n = rec.faces.filter((f) => f.kind === 'side').length;
    return [
      { name: '底面', shape: baseName, count: 1, unit: '个', chips: 1, lit: { faces: idx(rec.faces, (f) => f.kind === 'base') }, anchors: rec.faces.filter((f) => f.kind === 'base').map((f) => anchor(f.center, f.normal)) },
      { name: '侧面', shape: '三角形', count: n, unit: '个', chips: 2, lit: { faces: idx(rec.faces, (f) => f.kind === 'side') }, anchors: rec.faces.filter((f) => f.kind === 'side').map((f) => anchor(f.center, f.normal)) },
      { name: '棱', shape: '', count: 2 * n, unit: '条', chips: 2, lit: { edges: rec.edges.map((_, i) => i) }, anchors: rec.edges.map((e) => anchor(e.mid, e.normal)) },
      { name: '顶点', shape: '', count: n + 1, unit: '个', chips: 2, lit: { verts: rec.verts.map((_, i) => i) }, anchors: rec.verts.map((v) => anchor(v.p, v.normal)) },
    ];
  };
}

function cylinderParts(rec) {
  const r = 0.95, h = 1.6;
  return [
    { name: '底面', shape: '圆', count: 2, unit: '个', chips: 1, lit: { faces: idx(rec.faces, (f) => f.kind === 'base') }, anchors: [anchor(V(0, h / 2, 0), V(0, 1, 0)), anchor(V(0, -h / 2, 0), V(0, -1, 0))] },
    { name: '侧面', shape: '曲面', count: 1, unit: '个', chips: 2, lit: { faces: idx(rec.faces, (f) => f.kind === 'side'), curves: true }, anchors: ring(12, r, 0).map((p) => anchor(p, V(p.x, 0, p.z).normalize())) },
  ];
}

function coneParts(rec) {
  const r = 1.05, yb = -0.75, ya = 1;
  return [
    { name: '底面', shape: '圆', count: 1, unit: '个', chips: 1, lit: { faces: idx(rec.faces, (f) => f.kind === 'base') }, anchors: [anchor(V(0, yb, 0), V(0, -1, 0))] },
    { name: '侧面', shape: '曲面', count: 1, unit: '个', chips: 2, lit: { faces: idx(rec.faces, (f) => f.kind === 'side'), curves: true }, anchors: ring(10, r / 2, (yb + ya) / 2).map((p) => anchor(p, V(p.x * (ya - yb), r * r / 2, p.z * (ya - yb)).normalize())) },
    { name: '顶点', shape: '', count: 1, unit: '个', chips: 1, lit: { verts: [0] }, anchors: [anchor(V(0, ya, 0), V(0, 1, 0))] },
  ];
}

function sphereParts() {
  const r = 1.15;
  const dirs = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) {
    const t = ((k + 0.5) / 3) * Math.PI, a = (i / 6) * Math.PI * 2 + k * 0.35;
    dirs.push(V(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)));
  }
  return [{ name: '球面', shape: '曲面', count: 1, unit: '个', chips: 2, lit: { faces: [0] }, anchors: dirs.map((d) => anchor(d.clone().multiplyScalar(r), d)) }];
}


export const H = 0.75;
export const SOLIDS = [
  { id: 'prism3', name: '三棱柱', family: 'prism', kind: '柱体', desc: '上、下两个底面是三角形，三个侧面都是长方形。', count: [5, 9, 6], make: () => prism(ring(3, 1.2, -H, 1.143), ring(3, 1.2, H, 1.143)), parts: prismParts('三角形') },
  { id: 'box', name: '长方体', family: 'prism', kind: '柱体', desc: '六个面都是长方形。长方体是四棱柱。', count: [6, 12, 8], make: () => box(0.95, H, 0.6), parts: prismParts('长方形') },
  { id: 'cube', name: '正方体', family: 'prism', kind: '柱体', desc: '六个面都是正方形。正方体也是四棱柱。', count: [6, 12, 8], make: () => box(0.85, H, 0.85), parts: prismParts('正方形') },
  { id: 'prism5', name: '五棱柱', family: 'prism', kind: '柱体', desc: '上、下两个底面是五边形，五个侧面都是长方形。', count: [7, 15, 10], make: () => prism(ring(5, 1.12, -H, -0.3 * Math.PI), ring(5, 1.12, H, -0.3 * Math.PI)), parts: prismParts('五边形') },
  { id: 'prism6', name: '六棱柱', family: 'prism', kind: '柱体', desc: '上、下两个底面是六边形，六个侧面都是长方形。', count: [8, 18, 12], make: () => prism(ring(6, 1.1, -H), ring(6, 1.1, H)), parts: prismParts('六边形') },
  { id: 'pyramid3', name: '三棱锥', family: 'pyramid', kind: '锥体', desc: '底面是三角形，三个侧面收成一个顶点。', count: [4, 6, 4], make: () => pyramid(ring(3, 1.3, -0.7, Math.PI / 2), V(0, 0.95, 0)), parts: pyramidParts('三角形') },
  { id: 'pyramid4', name: '四棱锥', family: 'pyramid', kind: '锥体', desc: '底面是四边形，四个侧面收成一个顶点。', count: [5, 8, 5], make: () => pyramid(ring(4, 1.35, -0.7, 0.34), V(0, 0.95, 0)), parts: pyramidParts('四边形') },
  { id: 'cylinder', name: '圆柱', family: 'cylinder', kind: '柱体', desc: '两个底面是圆，侧面是一个曲面。', count: [3, 0, 0], make: () => cylinder(0.95, 1.6), parts: cylinderParts },
  { id: 'cone', name: '圆锥', family: 'cone', kind: '锥体', desc: '底面是圆，侧面是一个曲面，收成一个顶点。', count: [2, 0, 1], make: () => cone(1.05, -0.75, 1), parts: coneParts },
  { id: 'sphere', name: '球', family: 'sphere', kind: '球体', desc: '只有一个面，是曲面。', count: [1, 0, 0], make: () => sphere(1.15), parts: sphereParts },
];

/** 把一个几何体搭成能放进场景的模型：面、粗线的棱、一圈圈首尾相接的曲线、顶点的点。size 是画布大小，粗线按它定粗细。 */
export function buildSolid(def, size, { line = 2 } = {}) {
  const rec = def.make();
  outward(rec);
  const model = new THREE.Group();
  const faceMeshes = rec.faces.map((f) => f.mesh);
  model.add(...faceMeshes);
  const edgeLine = rec.edges.length ? makeLine(rec.edges.map((e) => [e.a, e.b]), line, size) : null;
  if (edgeLine) model.add(edgeLine.obj);
  // 一圈交线：首尾接上
  const loop = (pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
  const curveLines = rec.curves.map((pts) => makeLine(loop(pts), line, size));
  for (const l of curveLines) model.add(l.obj);
  const points = rec.verts.length ? makePoints(rec.verts.map((v) => v.p)) : null;
  if (points) model.add(points.obj);
  return { def, rec, model, faceMeshes, edgeLine, curveLines, points };
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(32, 32, 30, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}
let DOT = null;
// 贴图等第一次画点的时候再做：构建课文时画线稿的模块只借这里的几何体定义，那时候没有页面
const dot = () => DOT ?? (DOT = dotTexture());

function makePoints(pts) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pts.length * 3).fill(1), 3));
  const obj = new THREE.Points(geo, new THREE.PointsMaterial({ size: 12, sizeAttenuation: false, vertexColors: true, map: dot(), alphaTest: 0.5, transparent: true }));
  return {
    obj,
    set(i, c) {
      geo.attributes.color.setXYZ(i, c.r, c.g, c.b);
      geo.attributes.color.needsUpdate = true;
    },
  };
}
