// 1.2 从立体图形到平面图形 · 开场讲解：分镜。
// 每一场的 update(t) 只看 t（这一场开始后的秒数）摆画面，不从上一格积累。
// 配音每句多长在 timing.json 里；改了讲解词要重出配音，画面会跟着新长度重排。
// 展开图的 11 种、截面的算法都从 islands/_shared 来，和课页里的小件、课文线稿是同一份。
import * as THREE from 'three';
import { makeLine } from '../../islands/_shared/kit.js';
import { cubeNets, cubeNetClasses } from '../../islands/_shared/nets.js';
import { sectionLoops, describeSection } from '../../islands/_shared/section.js';
import { start, actor, solid, el, put, anim, pop, text, seg, easeOut, easeInOut, backOut, mix, Leader, COL } from '../_shared/lib.js';
import script from './video.json';
import timing from './timing.json';

const R = (x, y, w, h) => ({ x, y, w, h });
/** 以中心定位的一块 */
const cellR = (cx, cy, w, h) => R(cx - w / 2, cy - h / 2, w, h);
const SIZE = { w: 100, h: 100 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const col = (hex) => new THREE.Color(hex);
const SANS = '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
const INK = '#f6eefb';
const MINT = '#5fd6b0';
const GOLD = COL.hi.getStyle();
const BODY = '#46326a';

/** 摆一个字 */
function label(parent, cls, str, x, y, ax = 0, ay = 0) {
  const n = el(parent, 'p', `t ${cls}`, str);
  put(n, x, y, ax, ay);
  anim(n, { o: 0 });
  return n;
}
const smooth = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
/** 一闪一闪的强调：在 tc 之后 dur 秒里 */
const pulse = (t, tc, dur, amp = 0.08) => 1 + amp * Math.sin(Math.PI * seg(t, tc, tc + dur));

// ---------- 搭实物 ----------

const std = (color) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    emissive: color,
    emissiveIntensity: 0.5,
  });
const paintMat = (m, color) => {
  m.color.copy(color);
  m.emissive.copy(color).multiplyScalar(0.5);
};

/** 一块展位加一个支架：yaw 管水平转动，pitch 管俯仰 */
function object(gl, dist) {
  const spot = gl.spot(dist);
  const rig = new THREE.Group();
  spot.group.add(rig);
  const model = new THREE.Group();
  rig.add(model);
  const o = {
    spot,
    rig,
    model,
    yaw: 0.62,
    pitch: 0.42,
    scale: 1,
    y: 0,
    line(pairs, color, width = 2.5) {
      const l = makeLine(pairs, width, SIZE);
      l.setAll(color);
      spot.mats.push(l.obj.material);
      return l;
    },
    /** 展位世界里的一个点，换成画框 r 里的位置（draw 过以后矩阵才是新的） */
    screen(r, p) {
      const v = p.clone().project(spot.camera);
      return { x: r.x + ((v.x + 1) / 2) * r.w, y: r.y + ((1 - v.y) / 2) * r.h };
    },
    /** model 坐标里的一个点，换成画框 r 里的位置（draw 过以后） */
    pointAt(r, p) { return o.screen(r, p.clone().applyMatrix4(model.matrixWorld)); },
    draw(r) {
      rig.rotation.x = o.pitch;
      model.rotation.y = o.yaw;
      model.scale.setScalar(Math.max(1e-4, o.scale));
      rig.position.y = o.y;
      gl.draw(spot, r);
    },
  };
  return o;
}

/** 一个长方体块（面和棱），加到 o.model 里 */
function boxPart(o, hx, hy, hz, color, at, edge = COL.edge) {
  const g = new THREE.Group();
  g.position.copy(at);
  const m = std(color);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), m));
  const S = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const line = o.line(E.map(([a, b]) => [V(S[a][0] * hx, S[a][1] * hy, S[a][2] * hz), V(S[b][0] * hx, S[b][1] * hy, S[b][2] * hz)]), edge);
  g.add(line.obj);
  o.model.add(g);
  return { g, m, line };
}

// ---------- 会折的东西 ----------

const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// 折痕坐标：原点在两块共用的那条边的中点，x 轴指向这一块里面，z 轴沿着折痕
const frameOf = (o, x) => ({ o, x, z: [-x[1], x[0]] });
const toFrame = (f, p) => [dot2([p[0] - f.o[0], p[1] - f.o[1]], f.x), dot2([p[0] - f.o[0], p[1] - f.o[1]], f.z)];
const toDir = (f, d) => [dot2(d, f.x), dot2(d, f.z)];
const cellsOf = (rows) => {
  const out = [];
  rows.split(',').forEach((row, b) => [...row].forEach((ch, a) => { if (ch === '1') out.push([a, b]); }));
  return out;
};

/** 正方体的一种展开图（rows 是方格图）。第一块不动，其余的从它出发一块一块挂在折痕上，和小件、闯关里的折法一样 */
function cubePieces(rows) {
  const cells = cellsOf(rows);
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
  const Rr = 0.5 / Math.sin(Math.PI / n);
  const mid = Math.floor(n / 2);
  const rect = (k, f) => [[0, k], [L, k], [L, k + 1], [0, k + 1]].map((p) => toFrame(f, p));
  const pieces = [];
  for (let k = 0; k < n; k++) {
    const dy = k - mid;
    const root = k === mid;
    const f = root ? frameOf([L / 2, k + 0.5], [1, 0]) : frameOf([L / 2, mid + 0.5 + dy / 2], [0, dy]);
    pieces.push({ verts: rect(k, f), frame: f, parent: root ? -1 : mid, angle: root ? 0 : (2 * Math.PI) / n });
  }
  for (const side of [-1, 1]) {
    const f = frameOf([side < 0 ? 0 : L, mid + 0.5], [side, 0]);
    const th0 = Math.atan2(-0.5, -ap);
    const verts = Array.from({ length: n }, (_, j) => { const th = th0 + (j * 2 * Math.PI) / n; return [ap + Rr * Math.cos(th), Rr * Math.sin(th)]; });
    pieces.push({ verts, frame: f, parent: mid, angle: Math.PI / 2 });
  }
  return { pieces, centre: V(0, ap, 0), ap };
}

/** 一块平的多边形，躺在 y = 0 上 */
function polyGeometry(verts) {
  const faces = THREE.ShapeUtils.triangulateShape(verts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const pos = [];
  for (const [a, b, d] of faces) {
    const [p, q, r] = [verts[a], verts[b], verts[d]];
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
    for (const i of up < 0 ? [a, d, b] : [a, b, d]) pos.push(verts[i][0], 0, verts[i][1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * 一块块装成能折的东西，立起来正对着看的人（摊平时像一张贴在镜头前的纸）。
 * foldedCentre：折好以后整个物体的中心在第一块坐标里的位置；折的时候把它挪回台面正中。
 * turn：整张图在纸面里转多少
 */
function makeNet(gl, pieces, { dist = 7, foldedCentre = V(0, 0.5, 0), scale = 1, turn = 0 } = {}) {
  const o = object(gl, dist);
  const stand = new THREE.Group();
  stand.rotation.set(Math.PI / 2, turn, 0);
  o.model.add(stand);
  const root = new THREE.Group();
  stand.add(root);
  const parts = pieces.map((p) => {
    const hinge = new THREE.Group();
    const m = std(COL.body);
    const mesh = new THREE.Mesh(polyGeometry(p.verts), m);
    hinge.add(mesh);
    const n = p.verts.length;
    const edges = p.verts.map((v, i) => {
      const w = p.verts[(i + 1) % n];
      const l = o.line([[V(v[0], 0, v[1]), V(w[0], 0, w[1])]], COL.edge);
      hinge.add(l.obj);
      return l;
    });
    return { hinge, mesh, m, edges };
  });
  pieces.forEach((p, i) => {
    if (p.parent < 0) {
      root.add(parts[i].hinge);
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
  stand.scale.setScalar(scale);
  const set = (fold) => parts.forEach((q, i) => { q.hinge.rotation.z = pieces[i].angle * fold; });
  // 摊平时的包围盒：每一块的顶点都是以它自己的折痕量的，所以要按装好以后的实际情况量。
  // 量出来的点和换算用的矩阵要在同一时刻取：worldToLocal 会顺手刷新父链（展位隔着 100，一刷新就对不上）
  set(0);
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const bb = new THREE.Box3();
  for (const q of parts) bb.union(new THREE.Box3().setFromObject(q.mesh));
  const flat = bb.getCenter(new THREE.Vector3()).applyMatrix4(toRoot).negate();
  const folded = foldedCentre.clone().negate();
  // 纸的边：只属于一块的边（折起来以后就是剪开的棱）。趁着摊平的矩阵还在，在这里量
  const corner = (i, k) => V(pieces[i].verts[k][0], 0, pieces[i].verts[k][1]).applyMatrix4(parts[i].hinge.matrixWorld).applyMatrix4(toRoot);
  const ends = [];
  parts.forEach((q, i) => pieces[i].verts.forEach((_, k) => ends.push({ i, k, a: corner(i, k), b: corner(i, (k + 1) % pieces[i].verts.length) })));
  const same = (p, q) => p.distanceToSquared(q) < 1e-8;
  const rim = ends.filter((e) => !ends.some((f) => f !== e && same(f.a, e.b) && same(f.b, e.a))).map((e) => [e.i, e.k]);
  // 折好以后每一块朝外的方向：拿它和正方体中心的位置比一下，记下它自己坐标里的法线该取哪一头。
  // 全部换到 root 坐标里、用同一刻的矩阵算；getWorldQuaternion 这类会顺手刷新父链，一刷新就混进展位的偏移
  set(1);
  root.updateMatrixWorld(true);
  const toRoot1 = root.matrixWorld.clone().invert();
  const outward = parts.map((q, i) => {
    const m = new THREE.Matrix4().multiplyMatrices(toRoot1, q.hinge.matrixWorld);
    const s = new THREE.Vector3();
    pieces[i].verts.forEach((v) => s.add(V(v[0], 0, v[1])));
    s.multiplyScalar(1 / pieces[i].verts.length).applyMatrix4(m);
    const n = V(0, -1, 0).transformDirection(m);
    return Math.sign(s.clone().sub(foldedCentre).dot(n)) || 1;
  });
  set(0);
  const cache = new THREE.Vector3();
  Object.assign(o, {
    parts,
    rim,
    /** p 是折好的程度：0 摊平，1 折好。位置在摊平的中心和折好的中心之间走 */
    fold(p) {
      set(p);
      root.position.lerpVectors(flat, folded, p);
    },
    paint(i, color) { paintMat(parts[i].m, color); },
    edge(i, k, color) { parts[i].edges[k].set(0, color); },
    /** 第 i 块的中心在画框 r 里的位置（要 draw 过） */
    faceAt(r, i) {
      const p = pieces[i];
      cache.set(0, 0, 0);
      for (const v of p.verts) cache.add(V(v[0], 0, v[1]));
      cache.multiplyScalar(1 / p.verts.length).applyMatrix4(parts[i].hinge.matrixWorld);
      return o.screen(r, cache);
    },
    /** 第 i 块自己坐标里的一个点，换成画框 r 里的位置（要 draw 过） */
    hingeAt(r, i, v) { return o.screen(r, v.clone().applyMatrix4(parts[i].hinge.matrixWorld)); },
    /** 第 i 块此刻朝着镜头的程度：1 正对，负数背对 */
    faceOut(i) {
      const q = new THREE.Quaternion();
      parts[i].hinge.getWorldQuaternion(q);
      return outward[i] * V(0, -1, 0).applyQuaternion(q).z;
    },
    /** root 坐标里的一个点在画框 r 里的位置（要 draw 过） */
    pointAt(r, v) { return o.screen(r, v.clone().applyMatrix4(root.matrixWorld)); },
  });
  return o;
}

// 圆柱：长方形卷成一圈，横截面上的点从一条直线变成一个圆
const CYL = { r: 0.5, h: 1.1, gap: 0.18 };
function cylPoint(u, v, k) {
  const th = 2 * Math.PI * (1 - k);
  const s = (u - 0.5) * 2 * Math.PI * CYL.r;
  const z = (v - 0.5) * CYL.h;
  if (th < 0.02) return [s, 0, z];
  const Rr = (2 * Math.PI * CYL.r) / th;
  const ph = s / Rr;
  return [Rr * Math.sin(ph), Rr * (1 - Math.cos(ph)), z];
}
// 圆锥：扇形的圆心角不变。卷好时它正好围着一整圈；摊平时是一个平的扇形
const CONE = { R: 1.6, r: 0.7, gap: 0.2 };
CONE.A = (2 * Math.PI * CONE.r) / CONE.R;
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

/** 一张会变形的面和它的轮廓线 */
function paramSheet(o, nu, nv, point, edges) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const id = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; id.push(a, d, b, b, d, e); }
  geo.setIndex(id);
  const m = std(COL.body);
  const mesh = new THREE.Mesh(geo, m);
  mesh.frustumCulled = false;
  const count = edges(0).reduce((n, e) => n + e.n, 0);
  const line = makeLine(Array.from({ length: count }, () => [V(0, 0, 0), V(0, 0, 0)]), 2.5, SIZE);
  line.setAll(COL.edge);
  line.obj.frustumCulled = false;
  o.spot.mats.push(line.obj.material);
  const buf = line.obj.geometry.attributes.instanceStart.data;
  return {
    mesh,
    m,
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

function disc(o, r, n = 48) {
  const g = new THREE.Group();
  const m = std(COL.body);
  g.add(new THREE.Mesh(new THREE.CircleGeometry(r, n), m));
  const ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI; return [V(r * Math.cos(a), r * Math.sin(a), 0), V(r * Math.cos(b), r * Math.sin(b), 0)]; });
  const line = o.line(ring, COL.edge);
  g.add(line.obj);
  return { g, m, line };
}

/** 圆柱、圆锥：fold 是 1 卷好、0 摊平。卷好的立着，摊平的那张正对着看的人 */
function makeRoll(gl, kind, { dist = 7 } = {}) {
  const o = object(gl, dist);
  const isCyl = kind === 'cylinder';
  const point = isCyl ? cylPoint : conePoint;
  const stand = new THREE.Group();
  o.model.add(stand);
  const sheet = paramSheet(o, 72, isCyl ? 4 : 8, point, (k) =>
    isCyl
      ? [{ n: 72, at: (s) => cylPoint(s, 0, k) }, { n: 72, at: (s) => cylPoint(s, 1, k) }, { n: 4, at: (s) => cylPoint(0, s, k) }, { n: 4, at: (s) => cylPoint(1, s, k) }]
      : [{ n: 72, at: (s) => conePoint(s, 1, k) }, { n: 8, at: (s) => conePoint(0, s, k) }, { n: 8, at: (s) => conePoint(1, s, k) }]
  );
  stand.add(sheet.mesh);
  const discs = isCyl ? [disc(o, CYL.r), disc(o, CYL.r)] : [disc(o, CONE.r)];
  discs.forEach((d) => stand.add(d.g));
  // 圆片先在两头躺着，侧面卷到一半，它们再翻起来躺平
  const set = (k) => {
    sheet.update(k);
    const s = smooth((k - 0.35) / 0.65);
    if (isCyl) {
      const { h, gap, r } = CYL;
      const [back, front] = discs;
      back.g.position.set(0, mix(r, 0.004, s), mix(-h / 2, -h / 2 - gap - r, s));
      back.g.rotation.x = (-Math.PI / 2) * s;
      front.g.position.set(0, mix(r, 0.004, s), mix(h / 2, h / 2 + gap + r, s));
      front.g.rotation.x = mix(-Math.PI, -Math.PI / 2, s);
    } else {
      discs[0].g.position.set(0, 0.004, (CONE.R + CONE.gap + CONE.r) * s);
      discs[0].g.rotation.x = -Math.PI / 2 - Math.sin(Math.PI * s) * 0.7;
    }
    // 圆柱的轴本来就是竖的；圆锥的轴朝上，摊平时要朝着看的人倒过来
    stand.rotation.x = isCyl ? Math.PI / 2 : (Math.PI / 2) * k;
  };
  // 两种状态各量一次包围盒，画面上物体都摆在正中（点和换算矩阵同一时刻取，道理同 makeNet）
  const centreOf = () => {
    stand.position.set(0, 0, 0);
    stand.updateMatrixWorld(true);
    const toModel = o.model.matrixWorld.clone().invert();
    return new THREE.Box3().setFromObject(stand).getCenter(new THREE.Vector3()).applyMatrix4(toModel);
  };
  set(1);
  const flat = centreOf().negate();
  set(0);
  const rolled = centreOf().negate();
  Object.assign(o, {
    /** fold 是 1 卷好、0 摊平 */
    fold(fold) {
      set(1 - fold);
      stand.position.lerpVectors(flat, rolled, smooth(fold));
    },
    paintSheet(color) { paintMat(sheet.m, color); },
    paintDisc(j, color) { paintMat(discs[j].m, color); },
    /** 摊平那一张自己坐标里的点，换成画框 r 里的位置（要 draw 过） */
    pointAt(r, v) { return o.screen(r, v.clone().applyMatrix4(stand.matrixWorld)); },
  });
  return o;
}

// ---------- 截面 ----------

// 和课文线稿同一组刀面：[法线 x, y, z, 常数]。straight：这一刀落在曲面上的线其实是直的
const CUTS = {
  cube: { tri: [1, 0.6, 0.5, 1.4], penta: [1, 0.6, 0.5, 0.42], hexa: [1, 1, 1, 1e-6] },
  cylinder: { circle: [0, 1, 0, 0.2], rect: { n: [0, 0, 1, 1e-4], straight: true }, ellipse: [0, 1, 0.5, 0.1] },
  cone: { circle: [0, 1, 0, -0.2], tri: { n: [1, 0, 0, 1e-4], straight: true }, ellipse: [0, 1, 0.6, 0.3] },
  sphere: { circle: [0, 1, 0, 0.3] },
};
/** 平面 n·p = d 的摆法：几何体转多少（yaw）、刀面多陡（tilt，弧度）、刀面的中心在哪（up、depth） */
function poseOf(n, d) {
  const len = n.length();
  const nn = n.clone().divideScalar(len);
  const dd = d / len;
  const yaw = Math.atan2(-nn.x, nn.z);
  const r = nn.clone().applyAxisAngle(Y, yaw);
  if (r.z < 0) r.negate();
  const k = dd / (r.y * r.y + r.z * r.z);
  return { yaw, tilt: Math.atan2(r.z, r.y), up: k * r.y, depth: k * r.z };
}
const preset = (p) => (Array.isArray(p) ? { pose: poseOf(V(p[0], p[1], p[2]), p[3]), straight: false } : { pose: poseOf(V(...p.n.slice(0, 3)), p.n[3]), straight: true });
const POSES = Object.fromEntries(Object.entries(CUTS).map(([id, m]) => [id, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, preset(v)]))]));
const mixPose = (a, b, p) => ({ yaw: mix(a.yaw, b.yaw, p), tilt: mix(a.tilt, b.tilt, p), up: mix(a.up, b.up, p), depth: mix(a.depth, b.depth, p) });

/** 一圈点围成的面 */
function polygonGeometry(pts) {
  const e1 = new THREE.Vector3().subVectors(pts[1], pts[0]).normalize();
  const n = new THREE.Vector3().crossVectors(e1, new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1);
  const flat = pts.map((p) => new THREE.Vector2(p.dot(e1), p.dot(e2)));
  const pos = [];
  for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(flat, [])) for (const i of [a, b, d]) pos.push(pts[i].x, pts[i].y, pts[i].z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const MAXCUT = 256;

/** 能切的几何体：面是半透明的，金色的一片是刀面，刀面和几何体相交的地方画截面 */
function makeCut(gl, def, { dist = 7, shadow = 0.35, blade = 2.7 } = {}) {
  const a = actor(gl, def, { dist, shadow, line: 2.2 });
  a.paint();
  const mats = a.rec.faces.map((f) => f.mesh.material);
  for (const m of mats) Object.assign(m, { transparent: true, opacity: 0.42, depthWrite: false });
  if (a.points) a.points.obj.visible = false;
  const knife = new THREE.Group();
  a.rig.add(knife);
  const K = blade / 2;
  const bladeMat = new THREE.MeshBasicMaterial({ color: COL.hi.clone(), transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  knife.add(new THREE.Mesh(new THREE.PlaneGeometry(blade, blade), bladeMat));
  const bladeEdge = makeLine([[-K, -K, K, -K], [K, -K, K, K], [K, K, -K, K], [-K, K, -K, -K]].map(([p, q, s, u]) => [V(p, q, 0), V(s, u, 0)]), 2, SIZE);
  bladeEdge.setAll(COL.hi);
  bladeEdge.obj.material.transparent = true;
  a.spot.mats.push(bladeEdge.obj.material);
  knife.add(bladeEdge.obj);
  const cutMat = new THREE.MeshBasicMaterial({ color: COL.hi.clone(), transparent: true, opacity: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const cutLine = makeLine(Array.from({ length: MAXCUT }, () => [V(0, 0, 0), V(0, 0, 0)]), 2.6, SIZE);
  cutLine.setAll(COL.ink);
  cutLine.obj.frustumCulled = false;
  cutLine.obj.geometry.instanceCount = 0;
  a.spot.mats.push(cutLine.obj.material);
  a.model.add(cutLine.obj);
  const buf = cutLine.obj.geometry.attributes.instanceStart.data;
  let cutMesh = null;
  let key = '';
  const nR = new THREE.Vector3();
  const C = {
    ...a,
    bladeMat,
    bladeOn: 1,
    setOpacity(k) { for (const m of mats) m.opacity = 0.42 * k; },
    /** 摆好刀面，算出截面。返回 describeSection 的结果（多一个 hit：刀面碰到的平面）；没切到返回 null */
    cut({ pose, straight = false, sphere = false }) {
      a.yaw = pose.yaw;
      nR.set(0, Math.cos(pose.tilt), Math.sin(pose.tilt));
      knife.position.set(0, pose.up, pose.depth);
      knife.quaternion.setFromUnitVectors(V(0, 0, 1), nR);
      knife.visible = C.bladeOn > 0.01;
      bladeMat.opacity = 0.16 * C.bladeOn;
      bladeEdge.obj.material.opacity = C.bladeOn;
      // 换到几何体自己的坐标里去算
      const nM = nR.clone().applyAxisAngle(Y, -pose.yaw);
      const dM = nR.y * pose.up + nR.z * pose.depth;
      const info = describeSection(sectionLoops(a.rec, nM, dM), { n: nM, straightCurved: straight, sphere });
      const hit = new Set();
      a.rec.faces.forEach((f, i) => {
        if (!f.pts) return;
        const s = f.pts.map((p) => nM.dot(p) - dM);
        if (Math.min(...s) < -1e-6 && Math.max(...s) > 1e-6) hit.add(i);
      });
      const k = [pose.yaw, pose.tilt, pose.up, pose.depth].map((x) => x.toFixed(4)).join('|');
      if (k !== key) {
        key = k;
        if (cutMesh) {
          a.model.remove(cutMesh);
          cutMesh.geometry.dispose();
          cutMesh = null;
        }
        const pts = info.pts;
        if (pts.length >= 3) {
          cutMesh = new THREE.Mesh(polygonGeometry(pts), cutMat);
          a.model.add(cutMesh);
          const n = Math.min(pts.length, MAXCUT);
          let s = 0;
          for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; buf.array.set([p.x, p.y, p.z, q.x, q.y, q.z], s); s += 6; }
          cutLine.obj.geometry.instanceCount = n;
        } else cutLine.obj.geometry.instanceCount = 0;
        buf.needsUpdate = true;
      }
      return info.pts.length >= 3 ? { ...info, hit } : null;
    },
  };
  return C;
}

// ---------- 画在底层画布上的平面图形 ----------

/** 一张展开图（方格图），每格 s 像素，左上角在 (x, y) */
function drawNet(fx, rows, x, y, s, { fill = BODY, stroke = '#c79be0', alpha = 1, line = 1.6, fillOf = null } = {}) {
  if (alpha <= 0.01) return;
  fx.globalAlpha = alpha;
  for (const [a, b] of cellsOf(rows)) {
    fx.fillStyle = fillOf ? fillOf(a, b) : fill;
    fx.fillRect(x + a * s + 1, y + b * s + 1, s - 2, s - 2);
    fx.strokeStyle = stroke;
    fx.lineWidth = line;
    fx.strokeRect(x + a * s + 1, y + b * s + 1, s - 2, s - 2);
  }
  fx.globalAlpha = 1;
}
const netSize = (rows) => [Math.max(...rows.split(',').map((r) => r.length)), rows.split(',').length];
/** 以 (cx, cy) 为中心画一张展开图，k 是缩放 */
function drawNetAt(fx, rows, cx, cy, s, opt = {}) {
  const k = opt.k ?? 1;
  if (k <= 0.01) return;
  const [w, h] = netSize(rows);
  fx.save();
  fx.translate(cx, cy);
  fx.scale(k, k);
  drawNet(fx, rows, (-w * s) / 2, (-h * s) / 2, s, opt);
  fx.restore();
}
/** 方格卡片：fill 是涂上的格子，nums 是格子里写的数 */
function drawGrid(fx, x, y, s, cols, rows, { fill = [], nums = [], stroke = '#594060', line = 1.2, alpha = 1, k = 1 } = {}) {
  if (alpha <= 0.01 || k <= 0.01) return;
  fx.save();
  fx.globalAlpha = alpha;
  fx.translate(x + (cols * s) / 2, y + (rows * s) / 2);
  fx.scale(k, k);
  fx.translate(-(cols * s) / 2, -(rows * s) / 2);
  fx.fillStyle = BODY;
  for (const [a, b] of fill) fx.fillRect(a * s + 1, b * s + 1, s - 2, s - 2);
  fx.strokeStyle = stroke;
  fx.lineWidth = line;
  for (let i = 0; i <= cols; i++) { fx.beginPath(); fx.moveTo(i * s, 0); fx.lineTo(i * s, rows * s); fx.stroke(); }
  for (let j = 0; j <= rows; j++) { fx.beginPath(); fx.moveTo(0, j * s); fx.lineTo(cols * s, j * s); fx.stroke(); }
  fx.fillStyle = INK;
  fx.font = `650 ${Math.round(s * 0.6)}px ${SANS}`;
  fx.textAlign = 'center';
  fx.textBaseline = 'middle';
  for (const [a, b, n] of nums) fx.fillText(String(n), (a + 0.5) * s, (b + 0.5) * s + 1);
  fx.restore();
}
/** 从 (x1, y1) 指向 (x2, y2) 的箭头 */
function arrow(fx, x1, y1, x2, y2, { color = GOLD, width = 4, alpha = 1, head = 14 } = {}) {
  if (alpha <= 0.01) return;
  fx.globalAlpha = alpha;
  fx.strokeStyle = fx.fillStyle = color;
  fx.lineWidth = width;
  fx.lineCap = 'round';
  fx.beginPath();
  fx.moveTo(x1, y1);
  fx.lineTo(x2, y2);
  fx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  fx.beginPath();
  fx.moveTo(x2, y2);
  fx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
  fx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
  fx.closePath();
  fx.fill();
  fx.globalAlpha = 1;
}
/** 一个正多边形的小图标 */
function polyIcon(fx, cx, cy, n, rad, { stroke = GOLD, fill = 'rgba(70,50,106,0.92)', k = 1, alpha = 1, width = 3 } = {}) {
  if (k <= 0.01 || alpha <= 0.01) return;
  fx.globalAlpha = alpha;
  fx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const x = cx + rad * k * Math.cos(a), y = cy + rad * k * Math.sin(a);
    if (i) fx.lineTo(x, y); else fx.moveTo(x, y);
  }
  fx.closePath();
  fx.fillStyle = fill;
  fx.fill();
  fx.strokeStyle = stroke;
  fx.lineWidth = width;
  fx.lineJoin = 'round';
  fx.stroke();
  fx.globalAlpha = 1;
}

const NETS = cubeNets();
const CLASSES = cubeNetClasses();
const GROUP = { 141: 0, 231: 1, 222: 2, 33: 3 };

// ---------- 第 0 场 片头 ----------

const title = {
  id: 'title',
  make({ root, gl, fx, W }) {
    const sup = el(root, 'p', 't sup', '北师大版 · 七年级上册 · 第一章 丰富的图形世界');
    put(sup, W / 2, 178, 0.5, 0.5);
    const h1 = el(root, 'h1', 't title sm');
    el(h1, 'b', '', '1.2');
    el(h1, 'span', '', '从立体图形到平面图形');
    put(h1, W / 2, 282, 0.5, 0.5);
    const cube = makeNet(gl, cubePieces(NETS[3]), { dist: 6.2 });
    const flat = makeNet(gl, cubePieces(NETS[3]), { dist: 6.2 });
    const ways = label(root, 'name sm', '展开　·　切　·　看', W / 2, 598, 0.5);
    return {
      update(t) {
        pop(sup, seg(t, 0.1, 0.7), { dy: 12 });
        pop(h1, seg(t, 0.3, 0.95), { dy: 26 });
        pop(ways, seg(t, 1.1, 1.7), { dy: 10 });
        const k = backOut(seg(t, 0.8, 1.5));
        // 左边是折好的正方体，右边是它摊开的样子
        const r1 = cellR(400, 462, 250, 230);
        const r2 = cellR(880, 462, 330, 230);
        cube.fold(1);
        cube.scale = Math.max(1e-4, k);
        cube.yaw = 0.62 + t * 0.22;
        cube.draw(r1);
        flat.fold(0);
        flat.pitch = 0.08;
        flat.yaw = 0;
        flat.scale = Math.max(1e-4, k);
        flat.draw(r2);
        arrow(fx, 548, 462, 722, 462, { alpha: easeOut(seg(t, 1.2, 1.8)) });
        return '';
      },
    };
  },
};

// ---------- 第 1 场 纸盒 ----------

const boxScene = {
  id: 'box',
  make({ root, gl, at, W }) {
    const net = makeNet(gl, cubePieces(NETS[3]), { dist: 7 });
    const r = cellR(W / 2, 356, 640, 400);
    const y = 582;
    const marks = {
      cut: label(root, 'tag', '沿着棱剪开', W / 2, y),
      flat: label(root, 'label', '平面图形', W / 2, y),
      net: label(root, 'label', '展开图', W / 2, y),
      cube: label(root, 'tag', '正方体', W / 2, y),
    };
    return {
      update(t) {
        const tCut = at('l01', '沿着几条棱剪开');
        const tFlat = at('l01', '摊平在桌上');
        const tNet = at('l02', '展开图');
        const tFold = at('l03', '折回去');
        // 折的程度：开场是折好的，摊平以后再折回去
        const open = easeInOut(seg(t, tFlat, tFlat + 1.7));
        const shut = easeInOut(seg(t, tFold, tFold + 1.8));
        const fold = t < tFlat ? 1 : t < tFold ? 1 - open : shut;
        net.fold(fold);
        net.scale = Math.max(1e-4, backOut(seg(t, 0.25, 0.9)));
        net.pitch = mix(0.08, 0.42, fold);
        net.yaw = mix(0, 0.5, fold);
        // 剪开的棱一条一条亮起来，摊平以后暗回去
        const fade = seg(t, tFlat + 2.0, tFlat + 2.6);
        net.rim.forEach(([i, k], n) => net.edge(i, k, t >= tCut + n * 0.14 ? COL.hi.clone().lerp(COL.edge, fade) : COL.edge));
        net.draw(r);
        pop(marks.cut, seg(t, tCut, tCut + 0.4), { dy: 8, o: 1 - seg(t, tFlat - 0.1, tFlat + 0.3) });
        pop(marks.flat, seg(t, at('l02', '平面图形'), at('l02', '平面图形') + 0.4), { dy: 8, o: 1 - seg(t, tNet - 0.25, tNet + 0.05) });
        pop(marks.net, seg(t, tNet, tNet + 0.4), { dy: 8, o: 1 - seg(t, tFold, tFold + 0.4) });
        pop(marks.cube, seg(t, at('l03', '变回了正方体'), at('l03', '变回了正方体') + 0.4), { dy: 8 });
        return '把一个纸盒摊开';
      },
    };
  },
};

// ---------- 第 2 场 11 种展开图 ----------

const kinds = {
  id: 'kinds',
  make({ root, gl, fx, at, W }) {
    const cube = makeNet(gl, cubePieces(NETS[3]), { dist: 6.4 });
    const rCube = R(40, 250, 170, 170);
    const S = 34;
    // 第一行 6 张 1-4-1 型，第二行 3 张 2-3-1 型和 2-2-2、3-3；格子都对齐在同一套格线上
    const spots = NETS.map((rows, i) => {
      const [w, h] = netSize(rows);
      const cx = i < 6 ? 300 + i * 165 : [300, 465, 630, 860, 1060][i - 6];
      const cy = i < 6 ? 236 : 446;
      return { rows, cx: cx + (w % 2 ? 0 : S / 2), cy: cy + (h % 2 ? 0 : S / 2), group: GROUP[CLASSES[i]] };
    });
    const g = () => [at('l05', '中间一行'), at('l05', '三行分别是'), at('l05', '2-2-2 型'), at('l05', '3-3 型')];
    const tags = ['1-4-1 型 · 6 种', '2-3-1 型 · 3 种', '2-2-2 型、3-3 型 · 各 1 种'].map((s) => label(root, 'tag', s, W - 64, 126, 1));
    const count = label(root, 'col-head', '11 种', W - 64, 548, 1);
    return {
      update(t) {
        const a1 = at('l04', '剪的地方不同');
        const a2 = at('l04', '摊开的形状也不同');
        const a3 = at('l04', '11 种');
        const [g1, g2, g3, g4] = g();
        const rowOn = at('l05', '4 个');
        cube.fold(1);
        cube.scale = Math.max(1e-4, backOut(seg(t, a1, a1 + 0.5)));
        cube.yaw = 0.62 + t * 0.25;
        cube.draw(rCube);
        spots.forEach((s, i) => {
          const on = i === 0 ? a1 : i === 6 ? a2 : a3 + (i - 1) * 0.07;
          const k = backOut(seg(t, on, on + 0.5));
          // 说到哪一类，哪一类亮着，其余的暗下去
          let dim = 0;
          [[g1, 0], [g2, 1], [g3, 2], [g4, 3]].forEach(([tc, gi]) => { dim = mix(dim, s.group === gi ? 0 : 1, easeInOut(seg(t, tc, tc + 0.4))); });
          const lit = s.group === 0 && t >= rowOn && t < g2 + 0.4;
          drawNetAt(fx, s.rows, s.cx, s.cy, S, { k, alpha: 1 - 0.72 * dim, fillOf: (a, b) => (lit && b === 1 ? '#6d4da0' : BODY) });
        });
        tags.forEach((n, i) => pop(n, seg(t, [g1, g2, g3][i], [g1, g2, g3][i] + 0.4), { dy: 8, o: i < 2 ? 1 - seg(t, [g2, g3, g4][i], [g2, g3, g4][i] + 0.3) : 1 }));
        pop(count, seg(t, a3, a3 + 0.45), { dy: 10 });
        return '正方体有 11 种展开图';
      },
    };
  },
};

// ---------- 第 3 场 相对的面 ----------

const NUM = ['一', '二', '三', '四', '五', '六'];
const ROWS = '0001,1111,0001';
const facesScene = {
  id: 'faces',
  make({ root, gl, at, span, W }) {
    const net = makeNet(gl, cubePieces(ROWS), { dist: 7.6, scale: 1.1 });
    const r = cellR(W / 2, 364, 640, 400);
    const chips = NUM.map((s) => label(root, 'chip', s, 0, 0, 0.5, 0.5));
    const near = label(root, 'tag', '二和三挨着', W / 2, 568);
    const GOLD3 = COL.hi;
    const WHITE = col(INK);
    const MINT3 = col(MINT);
    const base = col(BODY);
    const dim = col('#2a1d42');
    const rowTint = col('#5c4390');
    // 折起来以后，让指定的几个面都朝着镜头：转一圈挑一个最好的角度。只更新矩阵、不出画面，免得叠在这一帧上
    const yawFor = (ids) => {
      net.fold(1);
      net.pitch = 0.42;
      net.rig.rotation.x = net.pitch;
      let best = 0.6;
      let score = -9;
      for (let k = 0; k < 72; k++) {
        net.yaw = (k / 72) * Math.PI * 2;
        net.model.rotation.y = net.yaw;
        net.rig.updateMatrixWorld(true);
        const s = Math.min(...ids.map((i) => net.faceOut(i)));
        if (s > score) { score = s; best = net.yaw; }
      }
      return best;
    };
    const yaws = { all: yawFor([0, 1, 2, 3, 4, 5]), pair: yawFor([1, 2]) };
    net.fold(0);
    return {
      update(t) {
        const tQ = at('l06', '折回正方体');
        const tBack = span('l07')[0];
        const tP1 = at('l07', '二和四');
        const tP2 = at('l07', '三和五');
        const tP3 = at('l07', '一和六');
        const tLine = at('l07', '同一直线上');
        const tShow = span('l07')[1] - 0.2;
        const tAgain = span('l08')[0];
        const tNear = at('l08', '挨着的两个面');
        const tAdj = at('l08', '折起来以后');
        // 折的程度：问问题的时候折一次，讲规律的时候摊平，讲完折起来看，再摊开讲挨着的面，最后再折一次
        const on = (a, b, c, d) => easeInOut(seg(t, a, b)) * (1 - easeInOut(seg(t, c, d)));
        const fold = Math.max(on(tQ, tQ + 1.1, tBack, tBack + 0.8), on(tShow, tShow + 1.3, tAgain, tAgain + 0.9), easeInOut(seg(t, tAdj, tAdj + 1.3)));
        net.fold(fold);
        // 折好的正方体只有一个格大，放大一点；折到一半张开的面最占地方，这一会儿整体缩小，别飞出画面
        const dip = 1 - 0.3 * 4 * fold * (1 - fold);
        net.scale = 1.15 * (1 + 0.95 * smooth(fold)) * dip;
        net.pitch = mix(0.08, 0.42, fold);
        const turn = t < tAgain ? yaws.all : yaws.pair;
        net.yaw = mix(0, turn, smooth(fold));
        // 上色：先把二三四五那一行提亮；二和四是金色，三和五是白色，一和六是青色；讲到挨着的面时换成二和三
        for (let i = 0; i < 6; i++) {
          let c = base;
          if (t >= tAgain) c = i === 1 ? GOLD3 : i === 2 ? WHITE : base;
          else if (t >= tP1) c = t >= [tP3, tP1, tP2, tP1, tP2, tP3][i] ? [MINT3, GOLD3, WHITE, GOLD3, WHITE, MINT3][i] : dim;
          else if (t >= tLine && i >= 1 && i <= 4) c = rowTint;
          net.paint(i, c);
        }
        net.draw(r);
        const blink = pulse(t, tNear, 1.4, 0.12);
        chips.forEach((n, i) => {
          const p = net.faceAt(r, i);
          put(n, p.x, p.y, 0.5, 0.5);
          const shown = fold < 0.5 ? 1 : smooth(net.faceOut(i) * 4);
          const hot = t >= tNear && (i === 1 || i === 2) && fold < 0.5;
          anim(n, { o: t >= 0.3 + i * 0.06 ? shown : 0, s: hot ? blink : 1 });
        });
        pop(near, seg(t, tNear, tNear + 0.4), { dy: 8, o: 1 - seg(t, tAdj, tAdj + 0.3) });
        return '哪两个面相对';
      },
    };
  },
};

// ---------- 第 4 场 棱柱、圆柱、圆锥 ----------

const others = {
  id: 'others',
  make({ root, gl, at, W }) {
    const cells = [R(40, 170, 390, 360), R(445, 170, 390, 360), R(850, 170, 390, 360)];
    const pp = prismPieces();
    const prism = makeNet(gl, pp.pieces, { dist: 7.8, foldedCentre: pp.centre, turn: Math.PI / 2 });
    const cyl = makeRoll(gl, 'cylinder', { dist: 7.6 });
    const cone = makeRoll(gl, 'cone', { dist: 7.6 });
    const names = ['三棱柱', '圆柱', '圆锥'].map((s, i) => label(root, 'name sm', s, cells[i].x + cells[i].w / 2, 542, 0.5));
    const tags = ['侧面', '底面', '侧面', '底面', '扇形', '底面'].map((s) => label(root, 'tag', s, 0, 0, 0.5));
    const GOLD3 = COL.hi;
    const on = (t, t0, dur = 1.8) => (t >= t0 && t < t0 + dur ? GOLD3 : COL.body);
    return {
      update(t) {
        const tP = at('l09', '棱柱');
        const tC = at('l09', '圆柱');
        const tK = at('l09', '圆锥');
        const tPulse = at('l09', '三棱柱');
        const tUnrollP = at('l09', '侧面展开');
        const tUnrollC = at('l10', '圆柱') + 0.4;
        const tUnrollK = at('l10', '圆锥') + 0.3;
        const tSideP = at('l09', '三个长方形');
        const tBaseP = at('l09', '底面');
        const tSideC = at('l10', '长方形');
        const tBaseC = at('l10', '底面', 0);
        const tSideK = at('l10', '扇形');
        const tBaseK = at('l10', '底面', 1);
        const roll = (t0) => 1 - easeInOut(seg(t, t0, t0 + 1.7));
        const [fP, fC, fK] = [roll(tUnrollP), roll(tUnrollC), roll(tUnrollK)];
        // 摊平的时候正对着看的人，卷好的时候慢慢转。三棱柱的两个侧面法线隔着 120 度，要转到 60 度才两面都看得见
        const show = (o, t0, r, fold, spin = 0.2, turn = 0.62) => {
          o.scale = Math.max(1e-4, backOut(seg(t, t0, t0 + 0.5)));
          o.pitch = mix(0.06, 0.4, fold);
          o.yaw = mix(0, turn + t * spin, fold);
          o.fold(fold);
          o.draw(r);
        };
        prism.fold(fP);
        prism.paint(1, on(t, tSideP));
        prism.paint(3, on(t, tBaseP));
        prism.paint(4, on(t, tBaseP));
        show(prism, tP, cells[0], fP, 0, 1.05);
        show(cyl, tC, cells[1], fC, 0.16);
        cyl.paintSheet(on(t, tSideC));
        cyl.paintDisc(1, on(t, tBaseC));
        show(cone, tK, cells[2], fK, 0.16);
        cone.paintSheet(on(t, tSideK));
        cone.paintDisc(0, on(t, tBaseK));
        names.forEach((n, i) => pop(n, seg(t, [tP, tC, tK][i], [tP, tC, tK][i] + 0.4), { dy: 8 }));
        const seat = [
          [0, prism.hingeAt(cells[0], 1, V(0, 0, 0)), tSideP],
          [1, prism.hingeAt(cells[0], 3, V(pp.ap, 0, 0)), tBaseP],
          [2, cyl.pointAt(cells[1], V(0, 0, 0)), tSideC],
          [3, cyl.pointAt(cells[1], V(0, 0, CYL.h / 2 + CYL.gap + CYL.r)), tBaseC],
          [4, cone.pointAt(cells[2], V(0, 0, CONE.R * 0.5)), tSideK],
          [5, cone.pointAt(cells[2], V(0, 0, CONE.R + CONE.gap + CONE.r)), tBaseK],
        ];
        seat.forEach(([i, p, t0], k) => {
          put(tags[i], p.x, p.y - 4, 0.5, 0.5);
          pop(tags[i], seg(t, t0, t0 + 0.4), { dy: 6 });
        });
        return '棱柱、圆柱、圆锥';
      },
    };
  },
};

// ---------- 第 5 场 切豆腐 ----------

const tofu = {
  id: 'tofu',
  make({ root, gl, svg, at, W }) {
    const o = object(gl, 6.4);
    const r = cellR(500, 350, 660, 400);
    const cream = col('#f1e8d4');
    const crust = col('#b9a98c');
    const hx = 0.2375;
    const hy = 0.5;
    const hz = 0.65;
    const at0 = [-1.5, -0.5, 0.5, 1.5];
    const slices = at0.map((k) => boxPart(o, hx, hy, hz, cream, V(k * 2 * hx, 0, 0), crust));
    // 第一片朝外那个切面：到时候涂成金色
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(hz * 2, hy * 2), new THREE.MeshBasicMaterial({ color: COL.hi.clone(), transparent: true, opacity: 0, side: THREE.DoubleSide }));
    glow.rotation.y = -Math.PI / 2;
    glow.position.set(-hx - 0.004, 0, 0);
    slices[0].g.add(glow);
    const mark = new THREE.Object3D();
    mark.position.set(-hx - 0.06, 0.1, 0.2);
    slices[0].g.add(mark);
    const knives = [-0.475, 0, 0.475].map((x) => {
      const g = new THREE.Group();
      g.rotation.y = Math.PI / 2;
      g.position.set(x, 0, 0);
      const m = new THREE.MeshBasicMaterial({ color: COL.hi.clone(), transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(hz * 2 + 0.5, hy * 2 + 0.4), m));
      const w = hz + 0.25;
      const h = hy + 0.2;
      const l = o.line([[-w, -h, w, -h], [w, -h, w, h], [w, h, -w, h], [-w, h, -w, -h]].map(([a, b, p, q]) => [V(a, b, 0), V(p, q, 0)]), COL.hi, 2.5);
      g.add(l.obj);
      o.model.add(g);
      return { g, m, x };
    });
    const lPlane = label(root, 'label', '刀面', 930, 226, 0.5);
    const lFace = label(root, 'label', '截面', 930, 470, 0.5);
    const leadP = new Leader(svg);
    const leadF = new Leader(svg);
    const wp = new THREE.Vector3();
    return {
      update(t) {
        const tWay = at('l11', '第二条路是切');
        const tCut = at('l11', '把一块豆腐切成片');
        const tEach = at('l11', '每一刀切下去');
        const tPlane = at('l11', '刀面是一个平面');
        const tCross = at('l12', '平面和几何体相交');
        const tOut = at('l12', '切出来的面');
        const tName = at('l12', '叫作截面');
        // 三刀一刀一刀落下来，落下以后片和片之间分开一条缝
        const fall = knives.map((_, j) => easeOut(seg(t, tCut + 0.3 + j * 0.8, tCut + 0.75 + j * 0.8)));
        const gap = 0.07 * smooth(seg(t, tCut + 0.8, tCut + 2.4));
        slices.forEach((s, i) => { s.g.position.x = at0[i] * 2 * hx + (i - 1.5) * gap; });
        knives.forEach((k, j) => {
          k.g.visible = t >= tCut + 0.28 + j * 0.8;
          k.g.position.set(k.x - (1 - j) * gap, (1 - fall[j]) * 1.5, 0);
          k.m.opacity = 0.22 * fall[j] * (j === 1 ? pulse(t, tPlane, 1.8, 1.0) : pulse(t, tEach + j * 0.3, 0.6, 0.7));
        });
        const zoom = easeInOut(seg(t, tCross, tCross + 1.2));
        o.scale = backOut(seg(t, tWay, tWay + 0.5)) * mix(1, 1.22, zoom);
        o.yaw = mix(0.62, 0.98, zoom);
        o.pitch = 0.42;
        o.draw(r);
        glow.material.opacity = 0.88 * easeOut(seg(t, tOut, tOut + 0.5));
        // 「刀面」引到中间那一刀上，「截面」引到第一片朝外的切面上
        const pPlane = o.pointAt(r, V(0, hy + 0.15, 0));
        pop(lPlane, seg(t, tPlane, tPlane + 0.4), { dy: 8, o: 1 - seg(t, tCross, tCross + 0.4) });
        leadP.set(t >= tPlane && t < tCross + 0.4, 860, 226, pPlane.x, pPlane.y);
        const pFace = o.screen(r, mark.getWorldPosition(wp));
        pop(lFace, seg(t, tName, tName + 0.4), { dy: 8 });
        leadF.set(t >= tName, 860, 470, pFace.x, pFace.y);
        return '第二条路：切';
      },
    };
  },
};

// ---------- 第 6 场 截正方体 ----------

const cubeCut = {
  id: 'cube-cut',
  make({ root, gl, fx, at, W }) {
    const r = R(60, 150, 560, 430);
    const cut = makeCut(gl, solid('cube'), { dist: 8.4 });
    const P = POSES.cube;
    const far = poseOf(V(1, 0.6, 0.5), 2.1);
    const quad = poseOf(V(1, 0.6, 0.5), 0.85);
    const shape = label(root, 'label', '', 990, 232, 0.5);
    const count = label(root, 'note', '', 990, 290, 0.5);
    const six = label(root, 'col-head', '6 个面', 990, 250, 0.5);
    const CH = [['三角形', 3], ['四边形', 4], ['五边形', 5], ['六边形', 6]];
    const chips = CH.map(([s, n], i) => ({
      n,
      x: 690 + i * 150,
      name: label(root, 'tag', s, 690 + i * 150, 540, 0.5),
      num: label(root, 'note', `${n} 条边`, 690 + i * 150, 584, 0.5),
    }));
    const most = label(root, 'tag', '最多', 690 + 3 * 150, 404, 0.5);
    return {
      update(t) {
        const tIn = at('l13', '斜着切下一个角');
        const tGo = at('l14', '刀面再往里走');
        const tQ = at('l14', '截到四个面');
        const tP5 = at('l14', '截到五个面');
        const tH = at('l14', '截到六个面');
        const tChips = at('l15', '每截到一个面');
        const tSix = at('l15', '正方体只有六个面');
        const tMost = at('l15', '最多是六边形');
        // 刀面：从角上进来停一下，再一路往里走（三角形、四边形、五边形），最后转到正好切着六个面的位置
        let pose;
        if (t < tGo) pose = mixPose(far, P.tri.pose, easeInOut(seg(t, tIn, tIn + 1.0)));
        else if (t < tP5) pose = mixPose(P.tri.pose, quad, easeInOut(seg(t, tGo, tQ)));
        else if (t < tH) pose = mixPose(quad, P.penta.pose, easeInOut(seg(t, tP5 - 0.9, tP5)));
        else pose = mixPose(P.penta.pose, P.hexa.pose, easeInOut(seg(t, tH, tH + 0.9)));
        cut.pitch = 0.3;
        cut.scale = backOut(seg(t, 0.2, 0.8));
        cut.bladeOn = easeOut(seg(t, tIn - 0.3, tIn + 0.2));
        const info = cut.cut({ pose });
        // 刀面碰到的面亮着；数六个面的时候一个一个亮过去
        const flash = t >= tSix && t < tSix + 1.8 ? new Set([0, 1, 2, 3, 4, 5].filter((i) => t >= tSix + i * 0.2 && t < tSix + i * 0.2 + 0.7)) : info?.hit ?? null;
        cut.paint({ faces: flash });
        cut.draw(r);
        // 每换一种形状，字弹一下
        const said = [tIn + 0.5, tQ, tP5, tH + 0.5];
        const bump = 1 + 0.12 * Math.max(0, ...said.map((tc) => Math.sin(Math.PI * seg(t, tc, tc + 0.5))));
        anim(shape, { o: info && t < tChips - 0.2 ? 1 : 0, s: bump });
        text(shape, info ? info.name : '');
        pop(count, seg(t, tIn + 0.5, tIn + 0.9), { dy: 8, o: info && t < tChips - 0.2 ? 1 : 0 });
        text(count, info ? `截到 ${info.hit.size} 个面` : '');
        pop(six, seg(t, tSix, tSix + 0.4), { dy: 8 });
        chips.forEach((c, i) => {
          const t0 = tChips + i * 0.55;
          const hot = i === 3 && t >= tMost;
          polyIcon(fx, c.x, 470, c.n, 36, { k: backOut(seg(t, t0, t0 + 0.5)) * (hot ? pulse(t, tMost, 1.4, 0.14) : 1), stroke: hot ? GOLD : '#c79be0', fill: hot ? 'rgba(233,179,33,0.3)' : undefined });
          pop(c.name, seg(t, t0, t0 + 0.4), { dy: 6 });
          pop(c.num, seg(t, t0 + 0.15, t0 + 0.55), { dy: 6 });
        });
        pop(most, seg(t, tMost, tMost + 0.4), { dy: 6 });
        return '用平面去截正方体';
      },
    };
  },
};

// ---------- 第 7 场 圆柱、圆锥、球 ----------

const otherCuts = {
  id: 'other-cuts',
  make({ root, gl, at, W }) {
    const cells = [R(40, 196, 390, 340), R(445, 196, 390, 340), R(850, 196, 390, 340)];
    const items = [
      { id: 'cylinder', name: '圆柱', cues: [['circle', '圆柱能截出圆'], ['rect', '长方形'], ['ellipse', '椭圆']] },
      { id: 'cone', name: '圆锥', cues: [['circle', '圆锥能截出圆'], ['tri', '三角形'], ['ellipse', '椭圆', 1]] },
      { id: 'sphere', name: '球', cues: [['circle', '都是圆']], sphere: true },
    ].map((it, i) => {
      const c = makeCut(gl, solid(it.id), { dist: 8.2 });
      // 每一刀摆好以后截面叫什么，先算好；刀面转过去的半路上形状是过渡的，不拿它当名字
      const names = {};
      for (const [key] of it.cues) {
        const P = POSES[it.id][key];
        names[key] = c.cut({ pose: P.pose, straight: P.straight, sphere: it.sphere })?.name ?? '';
      }
      return { ...it, cut: c, names, r: cells[i] };
    });
    const names = items.map((it, i) => label(root, 'name sm', it.name, cells[i].x + cells[i].w / 2, 166, 0.5));
    const outs = items.map((it, i) => label(root, 'label', '', cells[i].x + cells[i].w / 2, 578, 0.5));
    return {
      update(t) {
        const t0 = at('l16', '换一个几何体');
        const focusAt = [t0, at('l16', '圆锥能截出圆') - 0.8, at('l16', '球不管怎么截') - 0.5];
        const fi = Math.max(0, focusAt.filter((x) => t >= x).length - 1);
        items.forEach((it, i) => {
          const c = it.cut;
          // 第一刀直接摆好，后面几刀从上一刀的位置转过去
          let pose = null;
          let prev = null;
          let straight = false;
          let first = 0;
          let name = '';
          it.cues.forEach(([key, s, n = 0], k) => {
            const tk = at('l16', s, n);
            const P = POSES[it.id][key];
            if (t < tk) return;
            if (!k) first = tk;
            if (t >= tk + 0.9) name = it.names[key];
            pose = prev ? mixPose(prev, P.pose, easeInOut(seg(t, tk, tk + 0.9))) : P.pose;
            straight = P.straight;
            prev = P.pose;
          });
          if (it.sphere && pose) {
            // 球不管怎么切都是圆：刀面来回转
            const th = 0.8 * Math.sin(Math.max(0, t - first - 0.9) * 1.3);
            pose = { ...pose, tilt: th, up: 0.3 * Math.cos(th), depth: 0.3 * Math.sin(th) };
          }
          const home = POSES[it.id][it.cues[0][0]].pose;
          c.pitch = 0.3;
          c.scale = backOut(seg(t, t0 + i * 0.2, t0 + i * 0.2 + 0.5));
          c.bladeOn = pose ? 1 : 0;
          c.setOpacity(i === fi ? 1 : 0.3);
          c.cut({ pose: pose ?? { ...home, up: 9, depth: 9 }, straight, sphere: it.sphere });
          c.paint();
          c.draw(it.r);
          text(outs[i], i === fi ? name : '');
          pop(outs[i], seg(t, first + 0.9, first + 1.3), { dy: 8, o: i === fi && name ? 1 : 0 });
          pop(names[i], seg(t, t0 + i * 0.2, t0 + i * 0.2 + 0.4), { dy: 8, o: i === fi ? 1 : 0.45 });
        });
        return '换一个几何体再截';
      },
    };
  },
};

// ---------- 第 8 场 三视图 ----------

const photos = {
  id: 'photos',
  make({ root, gl, fx, at, W }) {
    const o = object(gl, 8.2);
    o.yaw = 0.6;
    const r = R(40, 150, 560, 430);
    // 后排两摞是 2、1，前排是 1、1
    const stacks = [[2, 1], [1, 1]];
    const cubes = [];
    stacks.forEach((row, z) => row.forEach((h, x) => { for (let k = 0; k < h; k++) cubes.push({ x, z, k, part: boxPart(o, 0.25, 0.25, 0.25, COL.body, V((x - 0.5) * 0.5, (k + 0.5) * 0.5, (z - 0.5) * 0.5)) }); }));
    const grid = [];
    for (let i = 0; i <= 4; i++) grid.push([V(-1 + i * 0.5, 0, -1), V(-1 + i * 0.5, 0, 1)], [V(-1, 0, -1 + i * 0.5), V(1, 0, -1 + i * 0.5)]);
    o.model.add(o.line(grid, col('#594060'), 2).obj);
    const S = 52;
    const cards = [R(660, 186, 104, 104), R(860, 186, 104, 104), R(1060, 186, 104, 104)];
    const caps = ['主视图', '左视图', '俯视图'].map((s, i) => label(root, 'name sm', s, cards[i].x + 52, 324, 0.5));
    const back = label(root, 'note', '后', 842, 276, 1);
    const ways = ['正面', '左面', '上面'].map((s) => label(root, 'note', s, 0, 0, 0.5));
    const LOWER = [[0, 1], [0, 0], [1, 0]];
    const GOLD3 = COL.hi;
    return {
      update(t) {
        const tWay = at('l17', '第三条路是看');
        const tBuild = at('l17', '用小立方块搭一个几何体');
        const [tFront, tLeft, tTop] = [at('l17', '正面'), at('l17', '左面'), at('l17', '上面')];
        const [tV1, tV2, tV3] = [at('l18', '主视图'), at('l18', '左视图'), at('l18', '俯视图')];
        const tL = at('l19', '左边一列');
        const tR = at('l19', '右边一列');
        const tBackRow = at('l20', '后面一排');
        const tFrontRow = at('l20', '前面一排');
        const tBackLeft = at('l20', '后面画在左边');
        const tV2b = at('l20', '左视图');
        const tNums = at('l21', '在格子里写上数字');
        const tNumB = at('l21', '后排是');
        const tNumF = at('l21', '前排是');
        const tDone = at('l22', '几何体就定了');
        o.pitch = 0.42;
        o.scale = backOut(seg(t, tBuild, tBuild + 0.6));
        // 说到哪一列、哪一排，哪一些小立方块亮起来
        const lit = (c) => (t >= tL && t < tBackRow ? (t < tR ? c.x === 0 : c.x === 1) : t >= tBackRow && t < tV2b ? (t < tFrontRow ? c.z === 0 : c.z === 1) : false);
        cubes.forEach((c) => paintMat(c.part.m, lit(c) ? GOLD3 : COL.body));
        o.draw(r);
        // 三个方向各看一眼：箭头指着模型
        const tails = [[V(0, 0.3, 1.9), V(0, 0.3, 0.85)], [V(-1.9, 0.3, 0), V(-0.85, 0.3, 0)], [V(0, 1.9, 0), V(0, 1.3, 0)]];
        const waysT = [tFront, tLeft, tTop];
        tails.forEach(([a, b], i) => {
          const p = o.pointAt(r, a);
          const q = o.pointAt(r, b);
          const k = easeOut(seg(t, waysT[i], waysT[i] + 0.5));
          const fade = 1 - seg(t, tV3 + 1.2, tV3 + 1.8);
          arrow(fx, p.x, p.y, mix(p.x, q.x, k), mix(p.y, q.y, k), { alpha: k * fade });
          put(ways[i], p.x + (i === 1 ? -44 : 0), p.y - 26, 0.5, 0.5);
          pop(ways[i], seg(t, waysT[i] + 0.2, waysT[i] + 0.6), { dy: 6, o: fade });
        });
        // 三张卡片：主视图、左视图是左高右低，俯视图四个格子写着数
        const t1 = tV1;
        const t2 = tV2;
        const t3 = tV3;
        const hot = (tc, dur = 1.6) => 1 + 0.1 * Math.sin(Math.PI * seg(t, tc, tc + dur));
        const k1 = backOut(seg(t, t1, t1 + 0.5)) * hot(at('l19', '主视图')) * hot(tDone, 2.2);
        const k2 = backOut(seg(t, t2, t2 + 0.5)) * hot(tV2b) * hot(tDone, 2.2);
        const k3 = backOut(seg(t, t3, t3 + 0.5)) * hot(tNums, 2.5) * hot(tDone + 0.3, 2.5);
        drawGrid(fx, cards[0].x, cards[0].y, S, 2, 2, { fill: LOWER, k: k1 });
        drawGrid(fx, cards[1].x, cards[1].y, S, 2, 2, { fill: LOWER, k: k2 });
        const nums = [[0, 0, 2], [1, 0, 1], [0, 1, 1], [1, 1, 1]].filter(([a, b]) => t >= (b === 0 ? tNumB : tNumF) - 0.05);
        drawGrid(fx, cards[2].x, cards[2].y, S, 2, 2, { fill: [[0, 0], [1, 0], [0, 1], [1, 1]], nums, k: k3 });
        caps.forEach((n, i) => pop(n, seg(t, [t1, t2, t3][i], [t1, t2, t3][i] + 0.4), { dy: 8 }));
        pop(back, seg(t, tBackLeft, tBackLeft + 0.4), { dy: 6 });
        return '第三条路：看';
      },
    };
  },
};

// ---------- 第 9 场 收尾 ----------

const recap = {
  id: 'recap',
  make({ root, at, span }) {
    const cards = [['展开', '立体图形变成了展开图', '展开，'], ['切', '得到了截面', '切，'], ['看', '得到了主视图、左视图和俯视图', '看，']].map(([b, s, cue], i) => {
      const n = el(root, 'p', 'recap t');
      el(n, 'b', '', b);
      el(n, 'span', '', s);
      put(n, 90, 118 + i * 112);
      anim(n, { o: 0 });
      return { n, cue };
    });
    const facts = [['看着展开图', '想它折回去的样子', '看着展开图'], ['看着俯视图里的数字', '想它搭出来的样子', '看着俯视图里的数字']].map(([b, s, cue], i) => {
      const n = el(root, 'p', 'fact t');
      el(n, 'b', '', b);
      el(n, 'span', '', s);
      put(n, 90, 486 + i * 66);
      anim(n, { o: 0 });
      return { n, cue };
    });
    const next = el(root, 'p', 'next t');
    el(next, 'span', '', '接下来');
    el(next, 'span', '', '动手 · 展开与折叠 →');
    put(next, 90, 486);
    anim(next, { o: 0 });
    return {
      update(t) {
        const tAll = at('l23', '都是把立体图形');
        const tNext = span('l25')[0];
        const dim = 1 - 0.65 * easeInOut(seg(t, tAll, tAll + 0.6));
        cards.forEach(({ n, cue }, i) => { pop(n, seg(t, i ? at('l23', cue) : span('l23')[0] + 0.1, (i ? at('l23', cue) : span('l23')[0] + 0.1) + 0.5), { dy: 14, o: dim }); });
        facts.forEach(({ n, cue }, i) => { pop(n, seg(t, at('l24', cue), at('l24', cue) + 0.5), { dy: 14, o: 1 - seg(t, tNext, tNext + 0.4) }); });
        pop(next, seg(t, tNext, tNext + 0.5), { dy: 14 });
        return '这一节要记住的';
      },
    };
  },
};

start({ script, timing, scenes: [title, boxScene, kinds, facesScene, others, tofu, cubeCut, otherCuts, photos, recap] });
