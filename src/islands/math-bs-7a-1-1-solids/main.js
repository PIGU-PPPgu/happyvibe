// 立体图形观察台：北师大版七年级上册 1.1「动手」里的小件。
// 三种看法：认一认（换几何体、随便转）、数一数（点着数面、棱、顶点）、找零件（底面、侧面、侧棱、顶点在哪）。
// 右边面板上的数量都从搭出来的几何体上数出来，和画面是同一份数据。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine as makeLineKit, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const near = (a, b) => a.distanceToSquared(b) < 1e-8;
const SVG = 'http://www.w3.org/2000/svg';
const PICK_R = 16; // 点棱、点顶点时，离多近算点中（CSS 像素）

// ---------- 搭几何体 ----------
// 每个几何体交出四样：faces 面、edges 棱、curves 曲的交线、verts 顶点

/** 一圈点：n 个，半径 r，高度 y，rot 是起始角 */
const ring = (n, r, y, rot = 0) =>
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
function prism(lo, hi) {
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

function box(a, h, c) {
  const sq = (y) => [V(-a, y, -c), V(a, y, -c), V(a, y, c), V(-a, y, c)];
  return prism(sq(-h), sq(h));
}

/** 棱锥：一个多边形底面，侧面都收到同一个顶点 */
function pyramid(base, apex) {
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

function cylinder(r, h) {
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

function cone(r, yb, ya) {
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

function sphere(r) {
  return { faces: [curvedFace(new THREE.SphereGeometry(r, 64, 40), 'side', V(0, 0, 0))], edges: [], verts: [], curves: [] };
}

/** 棱和顶点朝外的方向：取相邻面法线的平均。圆锥的顶点旁边没有平面，就取它自己所在的方向 */
function outward(rec) {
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

const H = 0.75;
const SOLIDS = [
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

const KINDS = [
  { id: 'faces', label: '面', unit: '个', start: '在几何体上点一个面，记一个数。' },
  { id: 'edges', label: '棱', unit: '条', start: '棱是面和面相交得到的线段。点一条，记一条。' },
  { id: 'verts', label: '顶点', unit: '个', start: '顶点是棱和棱相交的地方。点一个，记一个。' },
];

// ---------- 舞台 ----------

const wrap = $('#wrap');
const canvas = $('#stage');
const ovl = $('#ovl');
const hud = $('#hud');
const panel = $('#panel');
const picker = $('#picker');
const title = $('#title');
const desc = $('#desc');

const stage = createStage(canvas);
const { renderer, scene, camera } = stage;
addLights(scene);
// rig 管俯仰，里面的 model 管水平转动：拖动时几何体像在转盘上转，影子跟着地面
const rig = new THREE.Group();
scene.add(rig);
const shadow = contactShadow(0.3);
shadow.position.y = -1.3;
rig.add(shadow);

const tilt = new Tilt(wrap, { yaw: 0.62, pitch: 0.42, minPitch: -1.2, maxPitch: 1.2 });

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), faceHi: new THREE.Color(), floor: 0.68 };

function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.faceHi.copy(C.body).lerp(C.hi, parseFloat(cssVar('--isl-mix')) || 0.6);
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  dirty = true;
}

const makeLine = (pairs, width) => makeLineKit(pairs, width, stage.size);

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
const DOT = dotTexture();

function makePoints(pts) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pts.length * 3).fill(1), 3));
  const obj = new THREE.Points(geo, new THREE.PointsMaterial({ size: 12, sizeAttenuation: false, vertexColors: true, map: DOT, alphaTest: 0.5, transparent: true }));
  return {
    obj,
    set(i, c) {
      geo.attributes.color.setXYZ(i, c.r, c.g, c.b);
      geo.attributes.color.needsUpdate = true;
    },
  };
}

function build(def) {
  const rec = def.make();
  outward(rec);
  const model = new THREE.Group();
  const faceMeshes = rec.faces.map((f) => f.mesh);
  model.add(...faceMeshes);
  const edgeLine = rec.edges.length ? makeLine(rec.edges.map((e) => [e.a, e.b]), 2) : null;
  if (edgeLine) model.add(edgeLine.obj);
  // 一圈交线：首尾接上
  const loop = (pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
  const curveLines = rec.curves.map((pts) => makeLine(loop(pts), 2));
  for (const l of curveLines) model.add(l.obj);
  const points = rec.verts.length ? makePoints(rec.verts.map((v) => v.p)) : null;
  if (points) model.add(points.obj);
  return { def, rec, model, faceMeshes, edgeLine, curveLines, points, parts: def.parts(rec), counted: { faces: new Set(), edges: new Set(), verts: new Set() } };
}

// ---------- 状态 ----------

const state = { mode: 'look', kind: 'faces', hover: null, hoverPart: -1, pinned: -1, hint: null };
const built = new Map();
let current = null;
let dirty = true;
let appear = 0; // 换几何体时从小到大的那一下

const kindDef = () => KINDS.find((k) => k.id === state.kind);
const elements = (k = state.kind) => current.rec[k];
const keyOf = { faces: (f) => f.center, edges: (e) => e.mid, verts: (v) => v.p };
const normalOf = { faces: (f) => f.normal, edges: (e) => e.normal, verts: (v) => v.normal };

function select(id) {
  const def = SOLIDS.find((d) => d.id === id) || SOLIDS[0];
  if (current && current.def === def) return;
  if (current) rig.remove(current.model);
  if (!built.has(def)) built.set(def, build(def));
  current = built.get(def);
  rig.add(current.model);
  state.hint = null;
  state.hover = null;
  state.hoverPart = -1;
  state.pinned = -1;
  appear = 1;
  title.textContent = def.name;
  desc.textContent = def.desc;
  for (const b of picker.children) b.setAttribute('aria-pressed', String(b.dataset.solid === def.id));
  renderPanel();
  renderHud();
  dirty = true;
}

function setMode(mode) {
  state.mode = mode;
  state.hint = null;
  state.hover = null;
  state.hoverPart = -1;
  state.pinned = -1;
  for (const b of $('#modes').children) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  renderPanel();
  dirty = true;
}

function setKind(kind) {
  state.kind = kind;
  state.hint = null;
  state.hover = null;
  renderPanel();
  dirty = true;
}

// ---------- 面板上的字 ----------

function lineText() {
  const k = kindDef(), total = elements().length, n = current.counted[state.kind].size;
  if (total === 0) return `${current.def.name}没有${k.label}。`;
  if (n === 0) return '还没有数。';
  if (n < total) return `已经数出 ${n} ${k.unit}${k.label}，接着找。`;
  return `一共 ${total} ${k.unit}${k.label}，数完了。`;
}

/** 数完以后按来源分开报一遍，数的就是例 1 表里的那几栏 */
function doneText() {
  const { def, rec } = current;
  const sides = rec.faces.filter((f) => f.kind === 'side').length;
  const bases = rec.faces.filter((f) => f.kind === 'base').length;
  const lat = rec.edges.filter((e) => e.kind === 'side').length;
  if (state.kind === 'faces') {
    if (def.family === 'sphere') return '数完了：球只有一个面，是曲面。';
    if (def.family === 'cone') return '数完了：底面 1 个，侧面是一个曲面。';
    return `数完了：底面 ${bases} 个，侧面 ${sides} 个。换一个几何体再数，比一比。`;
  }
  if (state.kind === 'edges') return `数完了：底面上的棱 ${rec.edges.length - lat} 条，侧棱 ${lat} 条。`;
  if (def.family === 'cone') return '数完了：圆锥只有上面这一个顶点。';
  if (def.family === 'prism') return `数完了：上、下底面各有 ${rec.verts.length / 2} 个。`;
  return `数完了：底面上 ${rec.verts.length - 1} 个，上面 1 个。`;
}

function noteText() {
  const { def, rec } = current;
  const k = kindDef(), total = elements().length, n = current.counted[state.kind].size;
  if (total === 0) {
    if (state.kind === 'edges') {
      return rec.curves.length ? `亮起来的 ${rec.curves.length} 条线是侧面和底面相交得到的，是曲线，不是棱。` : '球上没有面和面相交成的直线。';
    }
    return def.family === 'cylinder' ? '侧面和底面相交得到的是曲线，曲线相交不成顶点。' : '球上没有棱与棱相交的地方。';
  }
  if (n === 0) return total === 1 ? k.start : `${k.start}拖动它转到背面，看不见的也要数。`;
  if (n < total) return '背面还藏着几个。拖动它找一找，或者点「提示」。';
  return doneText();
}

function partsNote() {
  const { def, parts } = current;
  if (def.family === 'prism') {
    const base = parts[0], lat = parts[2];
    return `底面是${base.shape}，有 ${lat.count} 条侧棱。换一个棱柱，看这两个数是不是总是一样的。`;
  }
  if (def.family === 'pyramid') return '棱锥的侧面都收在同一个顶点上。';
  if (def.family === 'cylinder') return '圆柱没有棱，也没有顶点。';
  if (def.family === 'cone') return '圆锥只有一个顶点，没有棱。';
  return '球没有底面，也没有侧面，只有一个曲面。';
}

function renderPanel() {
  if (state.mode === 'look') {
    panel.innerHTML = `<p class="sol-line">${current.def.name}属于${current.def.kind}。</p><p class="sol-note">按住画面拖动，可以转动几何体。</p>`;
  } else if (state.mode === 'count') {
    panel.innerHTML = `
      <div class="pg-segmented-control" role="group" aria-label="数什么">
        ${KINDS.map((k) => `<button type="button" data-kind="${k.id}" aria-pressed="${k.id === state.kind}">${k.label}</button>`).join('')}
      </div>
      <p class="sol-line">${lineText()}</p>
      <p class="sol-note">${noteText()}</p>
      <div class="sol-actions">
        <button type="button" class="pg-button pg-button--outline sol-hint" ${elements().length ? '' : 'disabled'}><span>提示</span></button>
        <button type="button" class="pg-button pg-button--ghost sol-reset"><span>重新数</span></button>
      </div>`;
  } else {
    panel.innerHTML = `
      <ul class="sol-parts">
        ${current.parts.map((p, i) => `<li><button type="button" class="sol-part" data-part="${i}" aria-pressed="${state.pinned === i}"><b>${p.name}</b><span>${p.shape ? `${p.shape}，` : ''}${p.count} ${p.unit}</span></button></li>`).join('')}
      </ul>
      <p class="sol-note">${partsNote()}</p>`;
  }
}

function renderHud() {
  const done = KINDS.filter((k) => {
    const t = current.rec[k.id].length;
    return t > 0 && current.counted[k.id].size === t;
  });
  hud.textContent = [current.def.name, ...done.map((k) => `${k.label} ${current.rec[k.id].length}`)].join(' · ');
}

// ---------- 画面上的位置 ----------

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const sp = new THREE.Vector3();
const pp = new THREE.Vector3();

/** 几何体上的点在画面上的位置（CSS 像素） */
function screen(p) {
  sp.copy(p).applyMatrix4(current.model.matrixWorld).project(camera);
  return { x: (sp.x * 0.5 + 0.5) * stage.size.w, y: (0.5 - sp.y * 0.5) * stage.size.h };
}

/** 这个点是不是被几何体自己挡在后面了 */
function occluded(p) {
  sp.copy(p).applyMatrix4(current.model.matrixWorld);
  const dist = camera.position.distanceTo(sp);
  ndc.set(pp.copy(sp).project(camera).x, pp.y);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(current.faceMeshes, false)[0];
  return !!hit && hit.distance < dist - 0.06;
}

function pickFace(x, y) {
  ndc.set((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(current.faceMeshes, false)[0];
  return hit ? current.faceMeshes.indexOf(hit.object) : -1;
}

/** 棱和顶点不看线的粗细：离点击处最近、又没被挡住的那一个 */
function pickNear(list, at, x, y) {
  let best = -1, bestD = PICK_R * PICK_R;
  list.forEach((el, i) => {
    const s = screen(at(el));
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD && !occluded(at(el))) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** 在 (x, y) 处找当前要数的那一种元素 */
function hitAt(x, y) {
  if (state.mode !== 'count') return null;
  if (state.kind === 'faces') {
    const i = pickFace(x, y);
    return i >= 0 ? { kind: 'faces', i } : null;
  }
  const list = elements(), at = keyOf[state.kind];
  const i = pickNear(list, at, x, y);
  return i >= 0 ? { kind: state.kind, i } : null;
}

function countAt(x, y) {
  const hit = hitAt(x, y);
  if (!hit || current.counted[hit.kind].has(hit.i)) return false;
  current.counted[hit.kind].add(hit.i);
  state.hint = null;
  state.hover = null;
  renderPanel();
  renderHud();
  dirty = true;
  return true;
}

/** 把几何体转到让这个方向朝着自己 */
function turnTo(n) {
  const want = Math.atan2(-n.x, n.z);
  tilt.targetYaw += Math.atan2(Math.sin(want - tilt.targetYaw), Math.cos(want - tilt.targetYaw));
  tilt.targetPitch = Math.min(tilt.maxPitch, Math.max(tilt.minPitch, Math.asin(Math.min(1, Math.max(-1, n.y)))));
}

/** 提示：挑一个还没数的，亮几下；背着的话顺手把它转过来 */
function giveHint() {
  const list = elements(), set = current.counted[state.kind];
  const left = list.map((_, i) => i).filter((i) => !set.has(i));
  if (!left.length) return false;
  const at = keyOf[state.kind];
  const facing = left.filter((i) => !occluded(at(list[i])));
  const pool = facing.length ? facing : left;
  const i = pool[Math.floor(Math.random() * pool.length)];
  state.hint = { kind: state.kind, i, until: performance.now() + 1900 };
  const n = normalOf[state.kind](list[i]);
  if (n) turnTo(n);
  dirty = true;
  return true;
}

// ---------- 上色 ----------

function paint() {
  const { rec, counted, edgeLine, points, curveLines, parts } = current;
  const kind = state.kind;
  const counting = state.mode === 'count';
  const flash = state.hint && state.hint.until > performance.now() && Math.floor(performance.now() / 170) % 2 === 0;
  const litPart = state.mode === 'parts' ? parts[state.pinned >= 0 ? state.pinned : state.hoverPart] : null;
  const on = (k, i) => (counting && kind === k && counted[k].has(i)) || !!litPart?.lit[k]?.includes(i) || (flash && state.hint.kind === k && state.hint.i === i);

  rec.faces.forEach((f, i) => {
    const m = f.mesh.material;
    m.color.copy(on('faces', i) ? C.faceHi : C.body);
    if (state.hover && state.hover.kind === 'faces' && state.hover.i === i) m.color.lerp(C.hi, 0.2);
    // 垫一层底色，侧面不靠灯也亮得起来
    m.emissive.copy(m.color).multiplyScalar(C.floor);
  });
  if (edgeLine) rec.edges.forEach((e, i) => edgeLine.set(i, on('edges', i) ? C.hi : C.edge));
  if (points) {
    points.obj.visible = (counting && kind === 'verts') || !!litPart?.lit.verts;
    rec.verts.forEach((v, i) => points.set(i, on('verts', i) ? C.hi : C.edge));
  }
  // 圆柱、圆锥没有棱：选「棱」时把那几条曲线亮出来，让学生看到它们是曲的
  const curvesOn = !!litPart?.lit.curves || (counting && kind === 'edges' && !rec.edges.length);
  for (const l of curveLines) l.setAll(curvesOn ? C.hi : C.edge);
}

// ---------- 画面上叠的字 ----------

const linesSvg = document.createElementNS(SVG, 'svg');
ovl.append(linesSvg);
let badges = [];
let chips = [];

/** 找零件：每个零件挑几个最朝着自己的锚点，名字排在画面左右两边 */
function layoutLabels() {
  const w = stage.size.w, h = stage.size.h;
  const q = new THREE.Quaternion();
  current.model.getWorldQuaternion(q).invert();
  const toCam = V(0, 0, 1).applyQuaternion(q);
  const out = [];
  for (const part of current.parts) {
    const facing = part.anchors.map((a) => ({ a, f: a.n.dot(toCam) })).filter((o) => o.f > 0.12).sort((p, r) => r.f - p.f);
    const taken = [];
    for (const o of facing) {
      if (taken.length >= part.chips) break;
      const s = screen(o.a.p);
      if (taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < 70)) continue;
      taken.push(s);
    }
    for (const t of taken) out.push({ text: part.name, x: t.x, y: t.y });
  }
  for (const side of ['left', 'right']) {
    const group = out.filter((o) => (o.x >= w / 2) === (side === 'right')).sort((p, r) => p.y - r.y);
    let prev = -Infinity;
    for (const o of group) {
      o.cy = Math.min(h - 18, Math.max(18, Math.max(o.y, prev + 28)));
      prev = o.cy;
      o.side = side;
    }
  }
  return out;
}

function positionOverlay() {
  const labels = state.mode === 'parts' ? layoutLabels() : [];
  linesSvg.style.display = labels.length ? '' : 'none';
  while (chips.length < labels.length) {
    const el = document.createElement('span');
    el.className = 'chip';
    const line = document.createElementNS(SVG, 'line');
    line.setAttribute('class', 'lead');
    const dot = document.createElementNS(SVG, 'circle');
    dot.setAttribute('class', 'dot');
    dot.setAttribute('r', '3');
    linesSvg.append(line, dot);
    ovl.append(el);
    chips.push({ el, line, dot });
  }
  for (let i = labels.length; i < chips.length; i++) chips[i].el.remove() || chips[i].line.remove() || chips[i].dot.remove();
  chips.length = labels.length;
  const pad = 8;
  labels.forEach((o, i) => {
    const c = chips[i];
    c.el.textContent = o.text;
    c.el.style.left = o.side === 'left' ? `${pad}px` : 'auto';
    c.el.style.right = o.side === 'right' ? `${pad}px` : 'auto';
    c.el.style.top = `${o.cy}px`;
    const edgeX = o.side === 'left' ? pad + c.el.offsetWidth : stage.size.w - pad - c.el.offsetWidth;
    c.line.setAttribute('x1', edgeX);
    c.line.setAttribute('y1', o.cy);
    c.line.setAttribute('x2', o.x);
    c.line.setAttribute('y2', o.y);
    c.dot.setAttribute('cx', o.x);
    c.dot.setAttribute('cy', o.y);
  });

  const counting = state.mode === 'count';
  const list = counting ? elements() : [];
  const set = counting ? current.counted[state.kind] : new Set();
  while (badges.length < set.size) {
    const el = document.createElement('span');
    el.className = 'num';
    ovl.append(el);
    badges.push(el);
  }
  for (let i = set.size; i < badges.length; i++) badges[i].remove();
  badges.length = set.size;
  let k = 0;
  for (const i of set) {
    const s = screen(keyOf[state.kind](list[i]));
    badges[k].textContent = String(k + 1);
    badges[k].style.transform = `translate(${s.x}px, ${s.y}px)`;
    k += 1;
  }
}

// ---------- 每一帧 ----------

let raf = 0;
const vis = visibility();

function frame(t) {
  raf = requestAnimationFrame(frame);
  const moved = tilt.update(0.18);
  rig.rotation.x = tilt.pitch;
  current.model.rotation.y = tilt.yaw;
  current.model.scale.setScalar(1 - 0.3 * appear * appear);
  appear = Math.max(0, appear - 0.07);
  if (state.hint && t > state.hint.until) state.hint = null;
  const flash = state.hint ? Math.floor(t / 170) : -1;
  if (moved || dirty || flash !== frame.last || appear > 0) {
    rig.updateMatrixWorld(true);
    paint();
    positionOverlay();
    renderer.render(scene, camera);
    dirty = false;
    frame.last = flash;
  }
}
frame.last = -1;

function start() {
  if (!raf && vis.visible) raf = requestAnimationFrame(frame);
}
function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
vis.onChange = () => (vis.visible ? start() : stop());

// ---------- 事件 ----------

picker.innerHTML = SOLIDS.map((d) => `<button type="button" class="sol-pick" data-solid="${d.id}" aria-pressed="false">${d.name}</button>`).join('');
picker.addEventListener('click', (e) => {
  const b = e.target.closest('[data-solid]');
  if (b) select(b.dataset.solid);
});

$('#modes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]');
  if (b) setMode(b.dataset.mode);
});

panel.addEventListener('click', (e) => {
  const k = e.target.closest('[data-kind]');
  if (k) return setKind(k.dataset.kind);
  if (e.target.closest('.sol-hint')) return giveHint();
  if (e.target.closest('.sol-reset')) {
    current.counted[state.kind].clear();
    state.hint = null;
    renderPanel();
    renderHud();
    dirty = true;
    return;
  }
  const p = e.target.closest('[data-part]');
  if (p) {
    const i = Number(p.dataset.part);
    state.pinned = state.pinned === i ? -1 : i;
    for (const b of panel.querySelectorAll('[data-part]')) b.setAttribute('aria-pressed', String(Number(b.dataset.part) === state.pinned));
    dirty = true;
  }
});
panel.addEventListener('pointerover', (e) => {
  const p = e.target.closest('[data-part]');
  const i = p ? Number(p.dataset.part) : -1;
  if (i !== state.hoverPart) {
    state.hoverPart = i;
    dirty = true;
  }
});
panel.addEventListener('pointerleave', () => {
  state.hoverPart = -1;
  dirty = true;
});

const local = (e) => {
  const r = canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
wrap.addEventListener('pointermove', (e) => {
  if (tilt.dragging) return;
  const hit = hitAt(...local(e));
  const same = !!hit && !!state.hover && hit.kind === state.hover.kind && hit.i === state.hover.i;
  if (same) return;
  state.hover = hit && !current.counted[hit.kind].has(hit.i) ? hit : null;
  wrap.style.cursor = state.hover ? 'pointer' : '';
  dirty = true;
});
wrap.addEventListener('pointerleave', () => {
  if (state.hover) {
    state.hover = null;
    dirty = true;
  }
});
wrap.addEventListener('pointerup', (e) => {
  // 拖动过的不算点
  if (tilt.moved > 5) return;
  countAt(...local(e));
});

new ResizeObserver(() => {
  dirty = true;
}).observe(canvas);

watchTheme(() => syncColors());
applyTheme(readTheme());
syncColors();
select('prism6');
// ?pv=1 是截图验收用的摆位：view=count;solid=prism6;kind=faces;count=4;part=2;yaw=1;pitch=0.2
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  // 等两帧，等几何体摆好、坐标更新过，再按参数摆位
  requestAnimationFrame(() => requestAnimationFrame(() => {
  if (q.get('solid')) select(q.get('solid'));
  if (q.get('view')) setMode(q.get('view'));
  if (q.get('kind')) setKind(q.get('kind'));
  const n = Number(q.get('count')) || 0;
  if (n) {
    const list = elements(), at = keyOf[state.kind], set = current.counted[state.kind];
    list.forEach((el, i) => {
      if (set.size < n && !occluded(at(el))) set.add(i);
    });
    renderPanel();
    renderHud();
  }
  if (q.get('part')) panel.querySelector(`[data-part="${q.get('part')}"]`)?.click();
  if (q.get('yaw')) tilt.targetYaw = tilt.yaw = Number(q.get('yaw'));
  if (q.get('pitch')) tilt.targetPitch = tilt.pitch = Number(q.get('pitch'));
  dirty = true;
  // 截图脚本要读场景里的位置，留一个口；正式打开课页时没有 pv 参数，不会走到这里
  window.__dbg = { screen, occluded, current, elements, state, rig };
  }));
}
start();

// ---------- 自测 ----------

function inkRatio() {
  renderer.render(scene, camera);
  const gl = renderer.getContext();
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const buf = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  let n = 0;
  for (let i = 3; i < buf.length; i += 4) if (buf[i] > 8) n += 1;
  return n / (w * h);
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  for (const d of SOLIDS) {
    const r = build(d).rec;
    const [f, e, v] = d.count;
    check(`${d.name}：面 ${r.faces.length}、棱 ${r.edges.length}、顶点 ${r.verts.length}`, r.faces.length === f && r.edges.length === e && r.verts.length === v);
  }
  const rule = [3, 4, 5, 6, 7, 8].every((n) => {
    const r = prism(ring(n, 1, -0.7), ring(n, 1, 0.7));
    return r.faces.length === n + 2 && r.edges.length === 3 * n && r.verts.length === 2 * n;
  });
  check('n 棱柱有 n+2 个面、3n 条棱、2n 个顶点', rule);
  check('圆柱两个底面各有一条圆形交线', build(SOLIDS.find((d) => d.id === 'cylinder')).rec.curves.length === 2);
  const ink = inkRatio();
  check('画面不是空的', ink > 0.05, `${(ink * 100).toFixed(1)}%`);

  select('prism6');
  setMode('count');
  setKind('faces');
  rig.updateMatrixWorld(true);
  const w = stage.size.w, h = stage.size.h;
  const fi = pickFace(w / 2, h / 2);
  check('画面正中点一下，记上一个面', fi >= 0 && countAt(w / 2, h / 2) && current.counted.faces.has(fi));
  setKind('edges');
  const ei = current.rec.edges.findIndex((e) => !occluded(e.mid));
  const se = ei >= 0 ? screen(current.rec.edges[ei].mid) : { x: -99, y: -99 };
  check('点一条看得见的棱，记上', ei >= 0 && countAt(se.x, se.y) && current.counted.edges.has(ei));
  setKind('verts');
  const vi = current.rec.verts.findIndex((v) => !occluded(v.p));
  const sv = vi >= 0 ? screen(current.rec.verts[vi].p) : { x: -99, y: -99 };
  check('点一个看得见的顶点，记上', vi >= 0 && countAt(sv.x, sv.y) && current.counted.verts.has(vi));
  const n = current.counted.verts.size;
  countAt(4, 4);
  check('点空白处不记数', current.counted.verts.size === n);
  const hinted = giveHint();
  check('提示指向一个还没数的顶点', hinted && !current.counted.verts.has(state.hint.i));
  // 转过去的角度算得对不对：按目标角度摆好，这个方向应该正对着自己
  turnTo(V(1, 1, 1).normalize());
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt.targetPitch, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, tilt.targetYaw, 0)));
  const faced = V(1, 1, 1).normalize().applyQuaternion(q);
  tilt.targetYaw = tilt.yaw;
  tilt.targetPitch = tilt.pitch;
  check('提示会把指着的那一面转向自己', Math.abs(faced.x) < 1e-6 && Math.abs(faced.y) < 1e-6 && faced.z > 0.999, faced.toArray().map((x) => x.toFixed(3)).join(','));
  check('面板上报的数和记上的一致', panel.textContent.includes(`已经数出 ${n} ${'个'}顶点`));
  const p = SOLIDS.find((d) => d.id === 'prism6');
  const bp = build(p);
  check('找零件里的数量从几何体数出来', bp.parts.find((x) => x.name === '侧棱').count === 6 && bp.parts.find((x) => x.name === '侧面').count === 6 && bp.parts.find((x) => x.name === '顶点').count === 12);
  setMode('parts');
  check('找零件的画面上有引线标签', layoutLabels().length > 0);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  return { checks };
});
