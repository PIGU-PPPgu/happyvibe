// 展开与折叠：北师大版七年级上册 1.2「动手」里的小件。
// 拖动「展开」滑杆，几何体摊平成展开图，再折回去。正方体可以换 11 种展开图；
// 按下「相对的面」以后点一个面，和它相对的面会一起亮。
// 11 种展开图、哪两块相对，都是算出来的（_shared/nets.js），和课文里的图、题目用的是同一份算法。
// 按住空白的地方拖动，转着看。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';
import { cubeNetClasses, cubeNets, netFaces } from '../_shared/nets.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CLASS_TEXT = { 141: '中间一行 4 块，上下各 1 块', 231: '三行，分别有 2 块、3 块、1 块', 222: '三行，每行 2 块，一层比一层错开', 33: '两行，每行 3 块' };
const CLASS_NAME = { 141: '1-4-1', 231: '2-3-1', 222: '2-2-2', 33: '3-3' };

const NETS = cubeNets();
const CLASSES = cubeNetClasses();
const KINDS = [{ id: 'cube', name: '正方体' }, { id: 'prism', name: '三棱柱' }, { id: 'cylinder', name: '圆柱' }, { id: 'cone', name: '圆锥' }];
// [折好时, 摊平时] 的大小：摊平的图更宽，缩小一点才放得下
const SCALE = { cube: [1.0, 0.7], prism: [1.0, 0.8], cylinder: [1.0, 0.8], cone: [1.0, 0.72] };

// ---------- 舞台 ----------

const wrap = $('#wrap');
const stage = createStage($('#stage'));
const { renderer, scene, camera } = stage;
addLights(scene);
// rig 管俯仰；model 管水平转动和大小；展开图自己在 model 里挪到画面中间
const rig = new THREE.Group();
scene.add(rig);
const model = new THREE.Group();
rig.add(model);
const holder = rig;
const shadow = contactShadow(0.3);
holder.add(shadow);
const tilt = new Tilt(wrap, { yaw: 0.62, pitch: 0.5, minPitch: -0.3, maxPitch: 1.35 });

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), floor: 0.68 };
const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
/** 面色，再垫一层底色：侧面不靠灯也亮得起来（和观察台一样） */
const tint = (m, c) => {
  m.color.copy(c);
  m.emissive.copy(c).multiplyScalar(C.floor);
};
const cache = new Map();

// ---------- 正方体、三棱柱：一块一块铰起来 ----------
// 每一块记成 { verts, frame, parent, angle }。
// 折痕坐标：原点在这块和上一块共用的那条边的中点，x 轴指向这一块里面，z 轴沿着折痕；折，就是绕 z 轴往上转 angle。
// frame 是折痕坐标在方格图里的位置：o 原点，x、z 两个方向的单位向量（方格图 a 向右、b 向下）。

const frameOf = (o, x) => ({ o, x, z: [-x[1], x[0]] });
const toFrame = (f, p) => [dot2([p[0] - f.o[0], p[1] - f.o[1]], f.x), dot2([p[0] - f.o[0], p[1] - f.o[1]], f.z)];
const toDir = (f, d) => [dot2(d, f.x), dot2(d, f.z)];

/** 正方体的一种展开图。第一块留在桌上不动，其余的从它出发一块一块挂上去。块的顺序和 rows 里 1 的顺序一样 */
function cubePieces(rows) {
  const cells = [];
  rows.split(',').forEach((row, b) => [...row].forEach((c, a) => { if (c === '1') cells.push([a, b]); }));
  const square = ([a, b], f) => [[a - 0.5, b - 0.5], [a + 0.5, b - 0.5], [a + 0.5, b + 0.5], [a - 0.5, b + 0.5]].map((p) => toFrame(f, p));
  const pieces = [];
  const root = frameOf(cells[0], [1, 0]);
  pieces[0] = { verts: square(cells[0], root), frame: root, parent: -1, angle: 0 };
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const i = queue.shift();
    const [a, b] = cells[i];
    for (const [dx, dy] of DIRS) {
      const j = cells.findIndex(([x, y], n) => !seen.has(n) && x === a + dx && y === b + dy);
      if (j < 0) continue;
      seen.add(j);
      // 折痕是两块共用的那条边
      const f = frameOf([a + dx / 2, b + dy / 2], [dx, dy]);
      pieces[j] = { verts: square(cells[j], f), frame: f, parent: i, angle: Math.PI / 2 };
      queue.push(j);
    }
  }
  return pieces;
}

/** 三棱柱：三个长方形排成一条，两个三角形贴在中间那个长方形的左右两边 */
function prismPieces(n = 3) {
  const L = 1.3;
  const ap = 0.5 / Math.tan(Math.PI / n);
  const R = 0.5 / Math.sin(Math.PI / n);
  const mid = Math.floor(n / 2);
  const rect = (k, f) => [[0, k], [L, k], [L, k + 1], [0, k + 1]].map((p) => toFrame(f, p));
  const pieces = [];
  for (let k = 0; k < n; k++) {
    const dy = k - mid;
    const root = k === mid;
    const f = root ? frameOf([L / 2, k + 0.5], [1, 0]) : frameOf([L / 2, mid + 0.5 + dy / 2], [0, dy]);
    pieces.push({ verts: rect(k, f), frame: f, parent: root ? -1 : mid, angle: root ? 0 : (2 * Math.PI) / n });
  }
  // 底面是正 n 边形，一条边正好贴在折痕上
  for (const side of [-1, 1]) {
    const f = frameOf([side < 0 ? 0 : L, mid + 0.5], [side, 0]);
    const th0 = Math.atan2(-0.5, -ap);
    const verts = Array.from({ length: n }, (_, j) => { const th = th0 + (j * 2 * Math.PI) / n; return [ap + R * Math.cos(th), R * Math.sin(th)]; });
    pieces.push({ verts, frame: f, parent: mid, angle: Math.PI / 2 });
  }
  return pieces;
}

/** 一块平的多边形，躺在 y = 0 上，法线朝上 */
function polyGeometry(verts) {
  const faces = THREE.ShapeUtils.triangulateShape(verts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const pos = [];
  for (const [a, b, c] of faces) {
    const [p, q, r] = [verts[a], verts[b], verts[c]];
    // (q-p)×(r-p) 的竖直分量是负的，就换个绕向，让法线朝上
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
    for (const i of up < 0 ? [a, c, b] : [a, b, c]) pos.push(verts[i][0], 0, verts[i][1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** 把一块块装成能折的一棵树：每块挂在上块的折痕上，转动自己的折痕就折起来 */
function assemble(pieces) {
  const group = new THREE.Group();
  const parts = pieces.map((p) => {
    const hinge = new THREE.Group();
    const mesh = new THREE.Mesh(polyGeometry(p.verts), mat());
    const n = p.verts.length;
    const line = makeLine(p.verts.map((v, i) => [V(v[0], 0, v[1]), V(p.verts[(i + 1) % n][0], 0, p.verts[(i + 1) % n][1])]), 2.5, stage.size);
    hinge.add(mesh, line.obj);
    return { hinge, mesh, line };
  });
  pieces.forEach((p, i) => {
    if (p.parent < 0) {
      group.add(parts[i].hinge);
      return;
    }
    const f = pieces[p.parent].frame;
    const [px, pz] = toFrame(f, p.frame.o);
    const pivot = new THREE.Group();
    pivot.position.set(px, 0, pz);
    const x = toDir(f, p.frame.x);
    const z = toDir(f, p.frame.z);
    pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(x[0], 0, x[1]), V(0, 1, 0), V(z[0], 0, z[1])));
    parts[p.parent].hinge.add(pivot);
    pivot.add(parts[i].hinge);
  });
  return { group, parts };
}

const boxOf = (pts) => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], p.getComponent(i)); max[i] = Math.max(max[i], p.getComponent(i)); }
  return { min, max, mid: min.map((v, i) => (v + max[i]) / 2), size: max.map((v, i) => v - min[i]) };
};

/** 顶点、中心、法线都算在展开图自己的坐标里，不管它在场上被转到了哪里 */
const local = (group, m) => new THREE.Matrix4().multiplyMatrices(group.matrixWorld.clone().invert(), m);

function hingedKind(pieces) {
  const { group, parts } = assemble(pieces);
  const lit = new Set();
  // fold：1 是折好，0 是摊平
  const set = (fold) => {
    parts.forEach((o, i) => { o.hinge.rotation.z = pieces[i].angle * fold; });
    group.updateMatrixWorld(true);
  };
  const points = () => pieces.flatMap((p, i) => { const m = local(group, parts[i].hinge.matrixWorld); return p.verts.map(([x, z]) => V(x, 0, z).applyMatrix4(m)); });
  const centres = () => pieces.map((p, i) => {
    const c = p.verts.reduce((s, v) => [s[0] + v[0] / p.verts.length, s[1] + v[1] / p.verts.length], [0, 0]);
    return V(c[0], 0, c[1]).applyMatrix4(local(group, parts[i].hinge.matrixWorld));
  });
  // 几何体在桌面上方，面朝外就是朝下
  const normals = () => parts.map((o) => V(0, -1, 0).transformDirection(local(group, o.hinge.matrixWorld)));
  set(1);
  const boxF = boxOf(points());
  set(0);
  const boxL = boxOf(points());
  const paint = () => parts.forEach((o, i) => {
    const on = lit.has(i);
    tint(o.mesh.material, on ? C.hi : C.body);
    o.line.setAll(on ? C.hi : C.edge);
  });
  return { group, parts, pieces, set, points, centres, normals, boxF, boxL, paint, lit, pickables: parts.map((o) => o.mesh) };
}

// ---------- 圆柱、圆锥：把面卷起来 ----------

const CYL = { r: 0.5, h: 1.1, gap: 0.18 };
const CONE = { R: 1.6, r: 0.7, gap: 0.2 };
CONE.A = (2 * Math.PI * CONE.r) / CONE.R;

// k 是摊平的程度：0 卷好，1 摊平。圆柱：长方形卷成一圈，横截面上的点从一条直线变成一个圆
function cylPoint(u, v, k) {
  const th = 2 * Math.PI * (1 - k);
  const s = (u - 0.5) * 2 * Math.PI * CYL.r;
  const z = (v - 0.5) * CYL.h;
  if (th < 0.02) return [s, 0, z];
  const R = (2 * Math.PI * CYL.r) / th;
  const ph = s / R;
  return [R * Math.sin(ph), R * (1 - Math.cos(ph)), z];
}
// 圆锥：扇形的圆心角 A 不变。卷好时它正好围着一整圈（th = 2π），半顶角的正弦是 A / th；摊平时 th = A，面是平的
function conePoint(u, v, k) {
  const rho = v * CONE.R;
  const psi = (u - 0.5) * CONE.A;
  const th = CONE.A + (1 - k) * (2 * Math.PI - CONE.A);
  const sb = CONE.A / th;
  const beta = Math.asin(Math.min(1, sb));
  const phi = psi / sb;
  const y0 = CONE.R * Math.cos(beta);
  return [rho * sb * Math.sin(phi), y0 - rho * Math.cos(beta), rho * sb * Math.cos(phi)];
}

/** 一张会变形的面和它的轮廓线。edges(k) 给出轮廓由几条折线组成、每条几段、点在哪 */
function paramSheet(nu, nv, point, edges) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat());
  mesh.frustumCulled = false;
  const count = edges(0).reduce((n, e) => n + e.n, 0);
  const line = makeLine(Array.from({ length: count }, () => [V(0, 0, 0), V(0, 0, 0)]), 2.5, stage.size);
  line.obj.frustumCulled = false;
  const buf = line.obj.geometry.attributes.instanceStart.data;
  return {
    mesh, line,
    update(k) {
      let w = 0;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = point(i / nu, j / nv, k); pos[w++] = p[0]; pos[w++] = p[1]; pos[w++] = p[2]; }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      let s = 0;
      for (const e of edges(k)) for (let i = 0; i < e.n; i++) { buf.array.set([...e.at(i / e.n), ...e.at((i + 1) / e.n)], s); s += 6; }
      buf.needsUpdate = true;
    },
  };
}

function disc(r, n = 48) {
  const g = new THREE.Group();
  const m = mat();
  g.add(new THREE.Mesh(new THREE.CircleGeometry(r, n), m));
  const ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI; return [V(r * Math.cos(a), r * Math.sin(a), 0), V(r * Math.cos(b), r * Math.sin(b), 0)]; });
  const line = makeLine(ring, 2.5, stage.size);
  g.add(line.obj);
  return { g, m, line };
}

function paramKind(point, edges, radii, placeDiscs) {
  const sheet = paramSheet(72, point === cylPoint ? 4 : 8, point, edges);
  const group = new THREE.Group();
  group.add(sheet.mesh, sheet.line.obj);
  const discs = radii.map((r) => { const d = disc(r); group.add(d.g); return d; });
  // 和铰接的一样：fold 是 1 折好、0 摊平；曲面函数要的是摊平的程度
  const set = (fold) => { const k = 1 - fold; sheet.update(k); placeDiscs(discs, k); group.updateMatrixWorld(true); };
  const points = () => [sheet.mesh, ...discs.map((d) => d.g.children[0])].flatMap((m) => {
    const a = m.geometry.attributes.position, t = local(group, m.matrixWorld);
    return Array.from({ length: a.count }, (_, i) => V().fromBufferAttribute(a, i).applyMatrix4(t));
  });
  set(1);
  const boxF = boxOf(points());
  set(0);
  const boxL = boxOf(points());
  const paint = () => {
    tint(sheet.mesh.material, C.body);
    sheet.line.setAll(C.edge);
    for (const d of discs) { tint(d.m, C.body); d.line.setAll(C.edge); }
  };
  return { group, set, points, boxF, boxL, paint, lit: null, pickables: [], sheet, discs };
}

function makeKind(id, net) {
  const key = `${id}:${net}`;
  if (cache.has(key)) return cache.get(key);
  let built;
  if (id === 'cube') built = hingedKind(cubePieces(NETS[net]));
  else if (id === 'prism') built = hingedKind(prismPieces());
  else if (id === 'cylinder') {
    const { r, h, gap } = CYL;
    built = paramKind(
      cylPoint,
      (k) => [{ n: 72, at: (s) => cylPoint(s, 0, k) }, { n: 72, at: (s) => cylPoint(s, 1, k) }, { n: 4, at: (s) => cylPoint(0, s, k) }, { n: 4, at: (s) => cylPoint(1, s, k) }],
      [r, r],
      // 圆片先在两头躺着，侧面卷到一半，它们再翻起来盖住两头
      ([back, front], k) => {
        const s = smooth((k - 0.35) / 0.65);
        back.g.position.set(0, lerp(r, 0.004, s), lerp(-h / 2, -h / 2 - gap - r, s));
        back.g.rotation.x = (-Math.PI / 2) * s;
        front.g.position.set(0, lerp(r, 0.004, s), lerp(h / 2, h / 2 + gap + r, s));
        front.g.rotation.x = lerp(-Math.PI, -Math.PI / 2, s);
      }
    );
  } else {
    built = paramKind(
      conePoint,
      (k) => [{ n: 72, at: (s) => conePoint(s, 1, k) }, { n: 8, at: (s) => conePoint(0, s, k) }, { n: 8, at: (s) => conePoint(1, s, k) }],
      [CONE.r],
      // 圆片从底下滑出来，翻个身躺平
      ([base], k) => {
        const s = smooth((k - 0.35) / 0.65);
        base.g.position.set(0, 0.004, (CONE.R + CONE.gap + CONE.r) * s);
        base.g.rotation.x = -Math.PI / 2 - Math.sin(Math.PI * s) * 0.7;
      }
    );
  }
  cache.set(key, built);
  return built;
}

// ---------- 状态 ----------

const state = { kind: 'cube', net: 3, k: 0, anim: null };
let current = null;
let baseScale = 1;
let changed = true;
let dirty = true;
let appear = 0;
let pair = false;
// OPP[net][i]：第 i 块相对的那一块
const OPP = NETS.map((rows) => {
  const f = netFaces(rows);
  return f.map((a, i) => f.findIndex((b, j) => j !== i && a.dot(b) < -0.99));
});
const kindName = (id) => KINDS.find((k) => k.id === id).name;

function select(kind, net = state.net) {
  state.kind = kind;
  state.net = net;
  const next = makeKind(kind, net);
  if (next !== current) {
    if (current) model.remove(current.group);
    current = next;
    current.lit?.clear();
    model.add(current.group);
    appear = 1;
  }
  current.paint();
  for (const b of $('#shapes').children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  const cube = kind === 'cube';
  $('#nets').hidden = !cube;
  $('.nt-pair').hidden = !cube;
  for (const b of $('#nets').children) b.setAttribute('aria-pressed', String(Number(b.dataset.net) === net));
  $('#hud').textContent = cube ? `${kindName(kind)} · 第 ${net + 1} 种` : kindName(kind);
  refresh();
}

function setPair(on) {
  pair = on;
  $('.nt-pair').setAttribute('aria-pressed', String(on));
  if (!on) current.lit?.clear();
  current.paint();
  paintText();
  // 只换了颜色、几何没动：不置 dirty 的话字变了，画布要等下一次拖动才重画
  dirty = true;
}

/** 点一个面：它和与它相对的面一起亮；点空白处就熄灭 */
function pick(i) {
  const lit = current.lit;
  if (!lit) return;
  lit.clear();
  if (i >= 0 && i < current.pieces.length) {
    lit.add(i);
    lit.add(OPP[state.net][i]);
  }
  current.paint();
  paintText();
  dirty = true;
}

/**
 * 把几何体挪到画面中间。按它此刻实际的包围盒算：折到一半的形状比折好的、摊平的都高，按两头去猜会顶出画面。
 * 挪的是 model 里面的展开图自己：这样水平转动时，转的正是它的中心
 */
function place(k) {
  baseScale = lerp(SCALE[state.kind][0], SCALE[state.kind][1], k);
  const box = boxOf(current.points());
  current.group.position.set(-box.mid[0], -box.mid[1] - 0.08 / baseScale, -box.mid[2]);
  const minY = box.min[1] * baseScale - 0.08;
  const span = Math.max(box.size[0], box.size[2]) * baseScale;
  shadow.position.y = minY - 0.02;
  shadow.scale.set(span * 0.55, span * 0.55, 1);
}

function paintText() {
  const k = Math.round(state.k);
  const flat = k >= 100;
  const folded = k <= 0;
  let out = `展开到 ${k}%`;
  let line = '';
  if (state.kind === 'cube') {
    out = flat ? `第 ${state.net + 1} 种展开图` : folded ? '折起来是正方体' : out;
    line = flat ? `${CLASS_NAME[CLASSES[state.net]]} 型：${CLASS_TEXT[CLASSES[state.net]]}。` : folded ? `这是第 ${state.net + 1} 种展开图折成的正方体。` : '';
    if (pair && current.lit?.size === 2) {
      out = '这两个面相对';
      line = folded ? '一个朝这边，一个朝那边，中间隔着整个正方体。' : flat ? '在展开图上隔着几块，折起来以后正好相对。' : '看着它们折到最后会不会相对。';
    }
  } else if (state.kind === 'prism') {
    out = flat ? '三棱柱的展开图' : folded ? '折起来是三棱柱' : out;
    line = flat ? '三个长方形围成侧面，两个三角形是两个底面。' : folded ? '拖动滑杆，把它摊开。' : '';
  } else if (state.kind === 'cylinder') {
    out = flat ? '圆柱的展开图' : folded ? '卷起来是圆柱' : out;
    line = flat ? '长方形卷起来是侧面，两个圆是两个底面。' : folded ? '拖动滑杆，把它摊开。' : '';
  } else {
    out = flat ? '圆锥的展开图' : folded ? '卷起来是圆锥' : out;
    line = flat ? '扇形卷起来是侧面，圆是底面。' : folded ? '拖动滑杆，把它摊开。' : '';
  }
  if ($('#out').textContent !== out) $('#out').textContent = out;
  if ($('#line').textContent !== line) $('#line').textContent = line;
}

function paintControls() {
  if (document.activeElement !== $('#fold')) $('#fold').value = String(Math.round(state.k));
  const s = $('#s-fold');
  s.style.setProperty('--pg-slider-start', '0%');
  s.style.setProperty('--pg-slider-end', `${state.k}%`);
  $('#o-fold').textContent = `${Math.round(state.k)}%`;
}

function setFold(k) {
  state.anim = null;
  state.k = Math.round(clamp01(k / 100) * 100);
  // 摊平的图是躺着看的，视角抬高一点才看得全
  tilt.targetPitch = lerp(0.5, 1.0, state.k / 100);
  refresh();
}

/** 展开或折回去：两秒钟走完 */
function run(to) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(to - state.k) < 0.5) return setFold(to);
  state.anim = { from: state.k, to, t0: performance.now(), dur: 2000 };
}
function advance(now) {
  if (!state.anim) return;
  const a = state.anim;
  const x = clamp01((now - a.t0) / a.dur);
  const e = x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
  state.k = a.from + (a.to - a.from) * e;
  tilt.targetPitch = lerp(0.5, 1.0, state.k / 100);
  if (x >= 1) { state.k = a.to; state.anim = null; }
  changed = true;
}

/** 按当前的状态摆好几何体、写好字。状态一变就调用，不等下一帧 */
function refresh() {
  const k = state.k / 100;
  current.set(1 - k);
  place(k);
  paintText();
  paintControls();
  changed = false;
  dirty = true;
}

// ---------- 每一帧 ----------

let raf = 0;
const vis = visibility();
// 时间一律取 performance.now()：嵌在课页的 iframe 里时，回调传进来的时间戳和它起点不同
function frame() {
  raf = requestAnimationFrame(frame);
  const moved = tilt.update(0.18);
  advance(performance.now());
  rig.rotation.x = tilt.pitch;
  model.rotation.y = tilt.yaw;
  appear = Math.max(0, appear - 0.07);
  if (moved) dirty = true;
  if (appear > 0 || state.anim) dirty = true;
  if (changed) refresh();
  model.scale.setScalar(baseScale * (1 - 0.12 * appear * appear));
  if (dirty) {
    rig.updateMatrixWorld(true);
    renderer.render(scene, camera);
    dirty = false;
  }
}
function start() {
  if (!raf && vis.visible) raf = requestAnimationFrame(frame);
}
function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
vis.onChange = () => (vis.visible ? start() : stop());

// ---------- 事件 ----------

$('#shapes').innerHTML = KINDS.map((k) => `<button type="button" class="nt-pick" data-kind="${k.id}" aria-pressed="false">${k.name}</button>`).join('');
$('#shapes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-kind]');
  if (b) select(b.dataset.kind);
});
$('#nets').innerHTML = NETS.map((rows, i) => `<button type="button" data-net="${i}" aria-pressed="false" aria-label="第 ${i + 1} 种">${i + 1}</button>`).join('');
$('#nets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-net]');
  if (b) select('cube', Number(b.dataset.net));
});
$('#fold').addEventListener('input', (e) => setFold(Number(e.target.value)));
document.querySelectorAll('.nt-run').forEach((b) => b.addEventListener('click', () => run(Number(b.dataset.to))));
$('.nt-pair').addEventListener('click', () => setPair(!pair));

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
wrap.addEventListener('pointerup', (e) => {
  if (!pair || state.kind !== 'cube' || tilt.moved > 6) return;
  const r = wrap.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(current.pickables, false)[0];
  pick(current.pickables.indexOf(hit?.object));
});

function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  for (const b of cache.values()) b.paint();
  dirty = true;
}

watchTheme(() => syncColors());
applyTheme(readTheme());
syncColors();
select('cube');
start();

// ?pv=1 是截图验收用的摆位：kind=cube&net=3&fold=50&yaw=35&pitch=0.9&pair=2（yaw 是度数，pitch 是弧度）
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (q.get('kind') || q.get('net') != null) select(q.get('kind') ?? 'cube', q.get('net') != null ? Number(q.get('net')) : state.net);
    if (q.get('fold') != null) setFold(Number(q.get('fold')));
    if (q.get('yaw')) tilt.targetYaw = tilt.yaw = (Number(q.get('yaw')) * Math.PI) / 180;
    if (q.get('pitch')) tilt.targetPitch = tilt.pitch = Number(q.get('pitch'));
    if (q.get('pair')) { setPair(true); pick(Number(q.get('pair')) - 1); }
    changed = true;
    window.__dbg = { state, select, setFold, setPair, pick, tilt, makeKind, NETS, CLASSES, OPP, current: () => current };
  }));
}

// ---------- 自测 ----------

function inkRatio() {
  rig.updateMatrixWorld(true);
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
  const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const fmt = (v) => v.map((s) => s.toFixed(3)).join(' × ');

  // 11 种展开图，每种都折一遍：折完必须是棱长 1 的正方体
  NETS.forEach((rows, n) => {
    const b = makeKind('cube', n);
    b.set(1);
    const c = b.centres(), nm = b.normals(), box = boxOf(b.points());
    const ctr = V(...box.mid);
    const okDist = c.every((p) => near(p.distanceTo(ctr), 0.5));
    const okOut = c.every((p, i) => nm[i].distanceTo(p.clone().sub(ctr).normalize()) < 1e-6);
    const dirs = new Set(nm.map((v) => v.toArray().map((x) => Math.round(x)).join(',')));
    check(`第 ${n + 1} 种展开图折起来是棱长 1 的正方体`, box.size.every((s) => near(s, 1)) && okDist && okOut && dirs.size === 6, fmt(box.size));
    // 几何上相对的面（中心对称、法线相反）要和 netFaces 算的一样
    const geo = [], alg = [];
    c.forEach((p, i) => c.forEach((r, j) => { if (j > i && near(p.distanceTo(r), 1) && nm[i].dot(nm[j]) < -0.999) geo.push(`${i}${j}`); }));
    const f = netFaces(rows);
    f.forEach((a, i) => f.forEach((r, j) => { if (j > i && a.dot(r) < -0.99) alg.push(`${i}${j}`); }));
    const viaOpp = [...new Set(OPP[n].map((j, i) => (i < j ? `${i}${j}` : `${j}${i}`)))];
    check(`第 ${n + 1} 种：折起来相对的面和算法说的一致`, geo.length === 3 && same(geo, alg) && same(viaOpp, alg), `${geo.join(' ')} / ${alg.join(' ')}`);
    b.set(0);
    const flat = boxOf(b.points());
    const [W, H] = [Math.max(...rows.split(',').map((r) => r.length)), rows.split(',').length];
    check(`第 ${n + 1} 种摊平了贴在桌面上，大小和方格图一样`, b.points().every((p) => Math.abs(p.y) < 1e-9) && near(flat.size[0], W) && near(flat.size[2], H), fmt(flat.size));
  });

  const pr = makeKind('prism', 0);
  pr.set(1);
  const pb = boxOf(pr.points());
  const caps = pr.centres().slice(3);
  check('三棱柱折起来：长 1.3、高 0.87、宽 1', near(pb.size[0], 1.3) && near(pb.size[1], Math.sqrt(3) / 2, 1e-6) && near(pb.size[2], 1), fmt(pb.size));
  check('三棱柱的两个三角形底面封住两头', caps.length === 2 && near(caps[0].x, pb.min[0]) && near(caps[1].x, pb.max[0]) && caps.every((p) => near(p.distanceTo(V(p.x, pb.min[1] + 0.5 / Math.tan(Math.PI / 3), pb.mid[2])), 1e-6)), caps.map((p) => p.toArray().map((v) => v.toFixed(3)).join(',')).join(' | '));
  pr.set(0);
  check('三棱柱摊平了贴在桌面上', pr.points().every((p) => Math.abs(p.y) < 1e-9));

  const cy = makeKind('cylinder', 0);
  const { r, h } = CYL;
  const tube = () => { const a = cy.sheet.mesh.geometry.attributes.position; return Array.from({ length: a.count }, (_, i) => V().fromBufferAttribute(a, i)); };
  cy.set(1);
  const rolled = tube();
  // 顶点存在 Float32 里，误差在千万分之一上下，容差放到十万分之一
  check('圆柱卷起来：侧面上的点到轴都是 0.5', rolled.every((p) => near(Math.hypot(p.x, p.y - r), r, 1e-5) && Math.abs(p.z) <= h / 2 + 1e-5));
  const [back, front] = cy.discs;
  check('圆柱的两个圆片立着盖住两头', near(back.g.position.z, -h / 2) && near(front.g.position.z, h / 2) && near(back.g.position.y, r) && near(front.g.position.y, r) && Math.abs(back.g.rotation.x) < 1e-9 && near(front.g.rotation.x, -Math.PI), `${back.g.position.toArray().map((v) => v.toFixed(3))} / ${front.g.position.toArray().map((v) => v.toFixed(3))}`);
  cy.set(0);
  const flatC = tube();
  check('圆柱摊平了是一张 3.14 × 1.1 的长方形', flatC.every((p) => Math.abs(p.y) < 1e-6) && near(boxOf(flatC).size[0], 2 * Math.PI * r, 1e-4) && near(boxOf(flatC).size[2], h, 1e-5), fmt(boxOf(flatC).size));
  check('摊平以后圆片躺回两头', Math.abs(cy.discs[0].g.position.z) > h / 2 + CYL.gap && near(cy.discs[0].g.rotation.x, -Math.PI / 2));

  const co = makeKind('cone', 0);
  const beta = Math.asin(CONE.A / (2 * Math.PI));
  const apex = V(0, CONE.R * Math.cos(beta), 0);
  const sheetOf = (fold) => { co.set(fold); const a = co.sheet.mesh.geometry.attributes.position; return Array.from({ length: a.count }, (_, i) => V().fromBufferAttribute(a, i)); };
  const rolledK = sheetOf(1);
  const NU = 72, NV = 8;
  const ring = rolledK.slice(NV * (NU + 1));
  // 侧面上的点离顶点多远，看它在哪一条母线上：第 j 行的点离顶点 j / 8 个 R
  check('圆锥卷起来：侧面是一个锥面，顶点在正上方', rolledK.every((p, i) => near(p.distanceTo(apex), (Math.floor(i / (NU + 1)) / NV) * CONE.R, 1e-5)), rolledK.filter((p, i) => !near(p.distanceTo(apex), (Math.floor(i / (NU + 1)) / NV) * CONE.R, 1e-5)).length + ' 个点不对');
  check('圆锥的底面是一个半径 0.7 的圆，躺在桌面上', ring.every((p) => near(Math.hypot(p.x, p.z), CONE.r, 1e-5) && Math.abs(p.y) < 1e-9) && near(co.discs[0].g.position.z, 0) && near(co.discs[0].g.position.y, 0.004));
  check('圆锥的顶点在正上方', near(apex.x, 0) && near(apex.z, 0) && near(apex.y, 1.439, 1e-3), apex.y.toFixed(4));
  const flatK = sheetOf(0);
  const a0 = flatK[NV * (NU + 1)], a1 = flatK[NV * (NU + 1) + NU];
  const spread = Math.abs(Math.atan2(a0.x, a0.z) - Math.atan2(a1.x, a1.z));
  check('圆锥摊平了是一个圆心角 157.5° 的扇形，躺在桌面上', flatK.every((p, i) => Math.abs(p.y) < 1e-6 && near(p.distanceTo(V(0, 0, 0)), (Math.floor(i / (NU + 1)) / NV) * CONE.R, 1e-5)) && near(spread, CONE.A, 1e-5), `${(spread * 180) / Math.PI}°`);
  check('摊平以后圆片滑到扇形外面', co.discs[0].g.position.z > CONE.R && near(co.discs[0].g.rotation.x, -Math.PI / 2));

  // 走滑杆和按钮
  select('cube', 3);
  setFold(100);
  check('滑杆拉到 100：摊平了，写着第几种', $('#out').textContent === '第 4 种展开图' && $('#o-fold').textContent === '100%' && $('#line').textContent.startsWith('1-4-1'), `${$('#out').textContent} / ${$('#line').textContent}`);
  dirty = false;
  setPair(true);
  check('按「相对的面」：画面重画', dirty);
  dirty = false;
  pick(0);
  const litNow = [...current.lit];
  check('按「相对的面」以后点第一块：它和相对的那块一起亮', litNow.length === 2 && litNow.includes(OPP[3][0]) && $('#out').textContent === '这两个面相对', litNow.join(','));
  // 截图摆位走的是另一条路，这里以前漏了重画：字变了，画布上两块面不亮，要拖一下才出来
  check('点完不用拖动，画面就重画', dirty);
  dirty = false;
  pick(-1);
  check('点空白处：熄灭', current.lit.size === 0 && $('#out').textContent === '第 4 种展开图');
  check('熄灭也重画', dirty);
  setPair(false);
  check('再按一次「相对的面」：按钮弹起', $('.nt-pair').getAttribute('aria-pressed') === 'false' && !pair);
  setFold(0);
  check('滑杆回到 0：折起来是正方体', $('#out').textContent === '折起来是正方体' && $('#fold').value === '0', $('#out').textContent);
  setFold(37);
  check('滑杆在中间：写着展开到百分之几', $('#out').textContent === '展开到 37%', $('#out').textContent);
  setFold(0);
  const ink = inkRatio();
  check('画面不是空的', ink > 0.03, `${(ink * 100).toFixed(1)}%`);
  setFold(100);
  const inkFlat = inkRatio();
  check('摊平了画面也不是空的', inkFlat > 0.03, `${(inkFlat * 100).toFixed(1)}%`);
  for (const [id, text] of [['prism', '三棱柱的展开图'], ['cylinder', '圆柱的展开图'], ['cone', '圆锥的展开图']]) {
    select(id);
    check(`${kindName(id)}摊平了，写着它的展开图`, $('#out').textContent === text && $('#nets').hidden && $('.nt-pair').hidden, $('#out').textContent);
  }
  select('cube', 3);
  setFold(0);
  check('换回正方体：11 种展开图的按钮都在', $('#nets').children.length === 11 && !$('#nets').hidden && !$(`#nets [data-net="3"]`).hidden && $(`#nets [data-net="3"]`).getAttribute('aria-pressed') === 'true');
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  return { checks };
});
