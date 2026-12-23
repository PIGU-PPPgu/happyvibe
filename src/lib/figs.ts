/**
 * 课文里的线稿图。
 *
 * 课文里写一个 fig 代码块，内容是图意，构建时在这里画成 SVG：
 *
 *   ```fig solid name=cube cut=hexa            几何体，cut 是截面的预设，view=front|left|top 换看点
 *   ```fig net cube=3 mark=1,4                 正方体的第 3 种展开图，涂第 1、4 块
 *   ```fig net rows=0100,1111,0010             任意的方格图
 *   ```fig net n=3 up=0 down=2                 三棱柱的展开图，两个底面接在第 0、2 个侧面上
 *   ```fig net cylinder / net cone             tag=side:侧面,up:底面 标出各部分
 *   ```fig cubes stacks=21,11 view=front       小立方块搭的几何体：从后往前每行一串数字，是从上往下数的高度
 *   ```fig shape rows=110,111,100              平面上的方格图
 *   ```fig shape nums=21,11                    俯视图，每格写小立方块的个数
 *   ```fig row                                 下面每行一张图，排成一行
 *
 * 每张图的最后可以写 cap=图注，图注里可以有空格。
 *
 * 题目的选项也能带图，写 figA: solid name=cube 这样。
 * 几何体取自 src/islands/_shared/solids.js，和小件、开场视频是同一份模型。
 * 标记沿用 course.css 里线稿的类名：面 .sf、看得见的线 .se、看不见的线 .sh、字 .st；
 * 另加带边的面 .sq、涂色的面 .sm、截面 .ss、数字 .sn。
 */
import * as THREE from 'three';
import { SOLIDS, box, ring } from '../islands/_shared/solids.js';

type Pt = { x: number; y: number };
type Vec = THREE.Vector3;
type Cell = [number, number];
type Spec = { kind: string; p: Record<string, string> };

interface SolidRec {
  faces: { pts: Vec[] | null; normal: Vec; mesh: { geometry: THREE.BufferGeometry } }[];
  edges: { a: Vec; b: Vec }[];
  verts: Vec[];
  /** 一圈一圈的曲的交线 */
  curves: Vec[][];
}

const num = (v: number) => String(Math.round(v * 100) / 100);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const list = (s = ''): string[] => s.split(',').map((t) => t.trim()).filter((t) => t && t !== '-');

export function parseFig(text: string): Spec {
  // 说明文字（cap=）放在最后，一直到行尾，可以带空格
  let body = text.trim();
  let cap = '';
  const c = body.match(/\scap=([\s\S]*)$/);
  if (c) {
    cap = c[1].trim();
    body = body.slice(0, c.index).trim();
  }
  const [kind, ...rest] = body.split(/\s+/).filter(Boolean);
  if (!kind) throw new Error('fig 代码块要先写图的种类：solid、net、cubes、shape 或 row');
  const p: Record<string, string> = {};
  // 参数写成「名字=值」；光写一个词的是开关，值当空串
  for (const t of rest) {
    const m = t.match(/^([A-Za-z]+)=(.*)$/);
    if (m) p[m[1]] = m[2];
    else if (/^[A-Za-z]+$/.test(t)) p[t] = '';
    else throw new Error(`fig 的参数要写成「名字=值」，现在是「${t}」`);
  }
  if (cap) p.cap = cap;
  return { kind, p };
}

// ---------- 画布 ----------

/** 一张图的画布：只管往里放线和字，最后按画到的范围定 viewBox。单位是模型单位乘比例。 */
class Pen {
  private out: string[] = [];
  private tags: { at: Pt; text: string }[] = [];
  private x0 = Infinity;
  private y0 = Infinity;
  private x1 = -Infinity;
  private y1 = -Infinity;

  private box(x0: number, y0: number, x1: number, y1: number) {
    this.x0 = Math.min(this.x0, x0);
    this.y0 = Math.min(this.y0, y0);
    this.x1 = Math.max(this.x1, x1);
    this.y1 = Math.max(this.y1, y1);
  }

  poly(pts: Pt[], cls: string, closed = true) {
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    this.box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    this.out.push(`<${closed ? 'polygon' : 'polyline'} points="${pts.map((q) => `${num(q.x)},${num(q.y)}`).join(' ')}" class="${cls}"/>`);
  }

  line(a: Pt, b: Pt, cls: string) {
    if (Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6) return;
    this.poly([a, b], cls, false);
  }

  rect(o: Pt, w: number, h: number, cls: string) {
    this.box(o.x, o.y, o.x + w, o.y + h);
    this.out.push(`<rect x="${num(o.x)}" y="${num(o.y)}" width="${num(w)}" height="${num(h)}" class="${cls}"/>`);
  }

  circle(c: Pt, r: number, cls: string) {
    this.box(c.x - r, c.y - r, c.x + r, c.y + r);
    this.out.push(`<circle cx="${num(c.x)}" cy="${num(c.y)}" r="${num(r)}" class="${cls}"/>`);
  }

  text(c: Pt, s: string, cls = 'st', anchor = 'middle', size = 15) {
    const w = (s.length * size) / 2;
    this.box(c.x - w, c.y - size, c.x + w, c.y + size * 0.4);
    this.out.push(`<text x="${num(c.x)}" y="${num(c.y + size * 0.36)}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`);
  }

  /** 标一个部位的名字：点落在图的正中，字就写在图里；靠边的字写到图外，用一条细线指过去 */
  tag(at: Pt, text: string) {
    this.tags.push({ at, text });
  }

  svg(label?: string): string {
    const pad = 6;
    const size = 15;
    const w = this.x1 - this.x0;
    const h = this.y1 - this.y0;
    // 先按图形定画框，再摆标注；标注伸出去多少，画框放大多少
    let X0 = this.x0 - pad;
    let Y0 = this.y0 - pad;
    let X1 = this.x1 + pad;
    let Y1 = this.y1 + pad;
    const extra: string[] = [];
    for (const { at, text } of this.tags) {
      const tw = text.length * size;
      const put = (x: number, y: number, anchor: string) => extra.push(`<text x="${num(x)}" y="${num(y)}" text-anchor="${anchor}" class="st">${esc(text)}</text>`);
      const lead = (x: number, y: number) => extra.push(`<line x1="${num(at.x)}" y1="${num(at.y)}" x2="${num(x)}" y2="${num(y)}" class="sl"/>`);
      const fx = (at.x - this.x0) / Math.max(1e-6, w);
      const fy = (at.y - this.y0) / Math.max(1e-6, h);
      if (fx > 0.2 && fx < 0.8 && fy > 0.2 && fy < 0.8) {
        put(at.x, at.y + size * 0.36, 'middle');
        X0 = Math.min(X0, at.x - tw / 2);
        X1 = Math.max(X1, at.x + tw / 2);
        continue;
      }
      // 离哪条边最近，字就放到哪条边外头，一个点、一条细线指到部位上
      extra.push(`<circle cx="${num(at.x)}" cy="${num(at.y)}" r="2.4" class="sd"/>`);
      // 离哪条边最近，字就放到哪条边外头
      const side = [
        ['l', fx],
        ['r', 1 - fx],
        ['t', fy],
        ['b', 1 - fy],
      ].sort((a, b) => a[1] - b[1])[0][0];
      if (side === 'l' || side === 'r') {
        const x = side === 'l' ? X0 - 8 : X1 + 8;
        put(x, at.y + size * 0.36, side === 'l' ? 'end' : 'start');
        lead(side === 'l' ? x + 4 : x - 4, at.y);
        if (side === 'l') X0 = Math.min(X0, x - tw);
        else X1 = Math.max(X1, x + tw);
      } else {
        const y = side === 't' ? Y0 - 8 : Y1 + size + 3;
        put(at.x, y, 'middle');
        lead(at.x, side === 't' ? y + 5 : y - size - 1);
        if (side === 't') Y0 = Math.min(Y0, y - size);
        else Y1 = Math.max(Y1, y + size * 0.4);
        X0 = Math.min(X0, at.x - tw / 2);
        X1 = Math.max(X1, at.x + tw / 2);
      }
    }
    const W = X1 - X0;
    const H = Y1 - Y0;
    // 一个单位按 4/3 个像素显示，和课文里手画的线稿（150 的画框显示成 200 像素）一样大
    const name = label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"';
    return `<svg class="co-fig-svg co-fig-gen" viewBox="${num(X0)} ${num(Y0)} ${num(W)} ${num(H)}" width="${Math.round(W * (4 / 3))}" height="${Math.round(H * (4 / 3))}" style="--fig-w:${Math.round(W * (4 / 3))}px"${name} xmlns="http://www.w3.org/2000/svg">${this.out.join('')}${extra.join('')}</svg>`;
  }
}

// ---------- 投影 ----------

const DEG = Math.PI / 180;
/** 看点：yaw 是绕竖轴转的角度（0 从正面看，90 从右面看，-90 从左面看），pitch 是俯角（90 从上面看） */
const VIEWS: Record<string, [number, number]> = { iso: [31, 25], front: [0, 0], back: [180, 0], left: [-90, 0], right: [90, 0], top: [0, 90] };

/** d 是从几何体指向看点的方向，r 是画面上朝右的方向，u 是画面上朝上的方向 */
function basis(view: string) {
  const [yaw, pitch] = VIEWS[view] ?? VIEWS.iso;
  const d = new THREE.Vector3(Math.sin(yaw * DEG) * Math.cos(pitch * DEG), Math.sin(pitch * DEG), Math.cos(yaw * DEG) * Math.cos(pitch * DEG));
  const r = new THREE.Vector3(Math.cos(yaw * DEG), 0, -Math.sin(yaw * DEG));
  return { d, r, u: new THREE.Vector3().crossVectors(d, r) };
}

const projector = (b: { r: Vec; u: Vec }, s: number) => (v: Vec): Pt => ({ x: v.dot(b.r) * s, y: -v.dot(b.u) * s });

/** 一圈点的凸包（逆时针不在意，只要顺序对） */
function hull(pts: Pt[]): Pt[] {
  const q = [...pts].sort((a, b) => a.x - b.x || a.y - b.y).filter((p, i, all) => !i || p.x !== all[i - 1].x || p.y !== all[i - 1].y);
  if (q.length < 3) return q;
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const p of q) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (const p of q.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

const onBoundary = (poly: Pt[], p: Pt) =>
  poly.some((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    return len > 0 && Math.abs(((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / len) < 1e-6;
  });

// ---------- 几何体 ----------

/** 平面 n·p = d 截几何体得到的截面：每个面裁一下，收齐交线，连成一圈 */
function sectionLoop(rec: SolidRec, n: Vec, d: number): Vec[] {
  const segs: [Vec, Vec][] = [];
  const tri = (t: Vec[]) => {
    const ds = t.map((q) => n.dot(q) - d);
    const hit: Vec[] = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (ds[i] > 0 !== ds[j] > 0) hit.push(t[i].clone().lerp(t[j], ds[i] / (ds[i] - ds[j])));
    }
    if (hit.length === 2 && hit[0].distanceToSquared(hit[1]) > 1e-12) segs.push([hit[0], hit[1]]);
  };
  for (const face of rec.faces) {
    if (face.pts) {
      for (let i = 1; i < face.pts.length - 1; i++) tri([face.pts[0], face.pts[i], face.pts[i + 1]]);
    } else {
      const g = face.mesh.geometry;
      const geo = g.index ? g.toNonIndexed() : g;
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) tri([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, i + k)));
    }
  }
  // 连成一圈。同一个交点在相邻的两个三角形里各算一次，末位会有出入，所以按「离得最近的点」认，
  // 不能把坐标四舍五入以后当键：交点正好落在进位边界上时两个键对不上，回路会从那里断开
  const nodes: Vec[] = [];
  const nodeOf = (v: Vec) => {
    let best = -1;
    let bestD = 1e-10;
    nodes.forEach((n, i) => {
      const d = n.distanceToSquared(v);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) {
      nodes.push(v);
      best = nodes.length - 1;
    }
    return best;
  };
  const links: [number, number][] = segs.map(([a, b]) => [nodeOf(a), nodeOf(b)]);
  const ends = new Map<number, number[]>();
  links.forEach(([a, b], i) => {
    ends.set(a, [...(ends.get(a) ?? []), i]);
    ends.set(b, [...(ends.get(b) ?? []), i]);
  });
  const used = links.map(() => false);
  const loops: Vec[][] = [];
  for (let i = 0; i < links.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const loop = [nodes[links[i][0]]];
    let cur = links[i][1];
    for (let guard = 0; guard <= links.length; guard++) {
      loop.push(nodes[cur]);
      const next = (ends.get(cur) ?? []).find((j) => !used[j]);
      if (next == null) break;
      used[next] = true;
      cur = links[next][0] === cur ? links[next][1] : links[next][0];
    }
    loops.push(loop);
  }
  return loops.sort((a, b) => b.length - a.length)[0] ?? [];
}

/**
 * 截面的预设：[法线的 x, y, z, 常数]，平面是 n·p = d。预设让开了顶点和棱，免得截面正好压在边上算不稳。
 * 正方体是棱长 1.7 的正方体。tri、penta 是同一族斜着切的平面 x + 0.6y + 0.5z = d：d 大切掉一个角，小一点截到五个面；
 * hexa 过中心，正好穿过六条棱的中点，是正六边形。截面各是几边形见 scripts/test_figs.mjs 的核对
 */
const CUTS: Record<string, Record<string, [number, number, number, number]>> = {
  cube: {
    tri: [1, 0.6, 0.5, 1.4],
    square: [0, 0, 1, 0.3],
    rect: [0, 0.85, -0.85, 1e-6],
    penta: [1, 0.6, 0.5, 0.42],
    hexa: [1, 1, 1, 1e-6],
  },
  box: { rect: [0, 0, 1, 0.2] },
  prism3: { tri: [0, 1, 0, 0.2], rect: [0.865, 0, 1.892, 1.2472] },
  prism6: { hexa: [0, 1, 0, 0.2], rect: [1, 0, 0, 0.2] },
  cylinder: { circle: [0, 1, 0, 0.2], rect: [0, 0, 1, 1e-4], ellipse: [0, 1, 0.5, 0.1] },
  cone: { circle: [0, 1, 0, -0.2], tri: [1, 0, 0, 1e-4], ellipse: [0, 1, 0.6, 0.3] },
  sphere: { circle: [0, 1, 0, 0.3] },
};

/** 线稿用的几何体。观察台里的正方体为了和别的几何体一样高，是压扁过的；课文里讲正方体的截面，要画真正的正方体 */
function solidRec(id: string): SolidRec {
  const def = SOLIDS.find((s) => s.id === id);
  if (!def) throw new Error(`没有叫 ${id} 的几何体`);
  return (id === 'cube' ? box(0.85, 0.85, 0.85) : def.make()) as unknown as SolidRec;
}

/** 截面在几何体自己身上的顶点，去掉挨得很近的点和共线的点。给 scripts/test_figs.mjs 核对各是几边形用 */
export function sectionVertices(id: string, cut: string): Vec[] {
  const plane = CUTS[id]?.[cut];
  if (!plane) throw new Error(`${id}没有叫 ${cut} 的截面预设`);
  const loop = sectionLoop(solidRec(id), new THREE.Vector3(plane[0], plane[1], plane[2]), plane[3]);
  // 预设让开顶点只让开了一点点，贴着顶点还会切出几个挤在一起的点，先并成一个
  const pts: Vec[] = [];
  for (const p of loop) if (!pts.length || p.distanceTo(pts[pts.length - 1]) > 0.01) pts.push(p);
  while (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 0.01) pts.pop();
  // 面是三角化以后裁的，面的对角线上也会切出一个点；它和两边的真顶点共线，去掉
  return pts.filter((b, i) => {
    const a = pts[(i + pts.length - 1) % pts.length];
    const c = pts[(i + 1) % pts.length];
    const u = b.clone().sub(a);
    const v = c.clone().sub(b);
    const lu = u.length();
    const lv = v.length();
    return lu > 1e-9 && lv > 1e-9 && u.cross(v).length() > 1e-4 * lu * lv;
  });
}

function drawSolid(pen: Pen, id: string, view: string, cut?: string) {
  const def = SOLIDS.find((s) => s.id === id)!;
  const rec = solidRec(id);
  // 球没有交线，画一圈赤道，看着才是个球
  const curves = id === 'sphere' ? [ring(64, 1.15, 0)] : rec.curves;
  const b = basis(view);
  const at = projector(b, 52);
  const flat = rec.faces.filter((f) => f.pts);
  const facing = (f: (typeof flat)[number]) => f.normal.dot(b.d) > 1e-6;

  // 轮廓：凸几何体所有点投影以后的凸包。球只有一张曲面，轮廓直接对着看点取一圈
  const rim = Array.from({ length: 64 }, (_, i) => new THREE.Vector3().addScaledVector(b.r, Math.cos((i / 64) * Math.PI * 2) * 1.15).addScaledVector(b.u, Math.sin((i / 64) * Math.PI * 2) * 1.15));
  const outline = hull([...flat.flatMap((f) => f.pts!), ...rec.verts, ...curves.flat(), ...(id === 'sphere' ? rim : [])].map(at));
  pen.poly(outline, 'sf');
  // 轮廓再描一圈线：圆柱、圆锥、球的侧轮廓没有棱，靠的就是这一圈
  pen.poly([...outline, outline[0]], 'se', false);

  // 两个相邻面里有一个朝着看点，这条棱就是实线；都背过去的是虚线
  for (const e of rec.edges) {
    const vis = flat.some((f) => f.pts!.includes(e.a) && f.pts!.includes(e.b) && facing(f));
    pen.line(at(e.a), at(e.b), vis ? 'se' : 'sh');
  }
  // 曲的交线：朝向看点的一半是实线。背过去的那一半，落在轮廓上的还是实线，被身体挡住的画虚线
  for (const c of curves) {
    for (let i = 0; i < c.length; i++) {
      const a = c[i];
      const q = c[(i + 1) % c.length];
      const front = new THREE.Vector3(a.x, 0, a.z).dot(b.d) > 1e-6 && new THREE.Vector3(q.x, 0, q.z).dot(b.d) > 1e-6;
      pen.line(at(a), at(q), front || onBoundary(outline, at(a)) ? 'se' : 'sh');
    }
  }
  if (cut) {
    const plane = CUTS[id]?.[cut];
    if (!plane) throw new Error(`${def.name}没有叫 ${cut} 的截面预设`);
    pen.poly(sectionLoop(rec, new THREE.Vector3(plane[0], plane[1], plane[2]), plane[3]).map(at), 'ss');
  }
}

// ---------- 正方体的展开图 ----------

const cross3 = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 把立方体往 dir 滚一格。up 是此刻朝上的那个面在立方体自己身上的朝向，east 是朝东的那个面的朝向。 */
function roll(up: number[], east: number[], dir: Cell) {
  const north = cross3(up, east);
  const D = dir[0] === 1 ? east : dir[0] === -1 ? east.map((v) => -v) : dir[1] === 1 ? north : north.map((v) => -v);
  const axis = cross3(up, D);
  const k = dot3(axis, east);
  // east 绕转轴转回 90 度：垂直的分量取反弯，平行的分量留着
  const turned = cross3(axis, east);
  return { up: D.map((v) => -v), east: turned.map((v, i) => -v + axis[i] * k) };
}

const DIRS: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellKey = (c: Cell) => c.join(',');
const normCells = (cells: Cell[]): Cell[] => {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my] as Cell).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const cellsKey = (cells: Cell[]) => cells.map(cellKey).join(';');

/** 一张方格图能不能折成正方体：从一块出发往外滚，滚到同一块时朝上的面要一样，六块朝上的面各不相同 */
function folds(cells: Cell[]): boolean {
  const state = new Map<string, { up: number[]; east: number[] }>();
  const queue: Cell[] = [cells[0]];
  state.set(cellKey(cells[0]), { up: [0, 0, 1], east: [1, 0, 0] });
  while (queue.length) {
    const [x, y] = queue.shift()!;
    const s = state.get(cellKey([x, y]))!;
    for (const dir of DIRS) {
      const nb = cells.find(([a, b]) => a === x + dir[0] && b === y + dir[1]);
      if (!nb) continue;
      const r = roll(s.up, s.east, dir);
      const old = state.get(cellKey(nb));
      if (old) {
        if (dot3(old.up, r.up) < 0.5) return false;
        continue;
      }
      state.set(cellKey(nb), r);
      queue.push(nb);
    }
  }
  return state.size === cells.length && new Set([...state.values()].map((s) => s.up.join(','))).size === 6;
}

const cellsOf = (rows: string): Cell[] => {
  const cells: Cell[] = [];
  rows.split(',').forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '1') cells.push([x, y]);
  }));
  return cells;
};

/** 一张方格图（写成 net rows=… 的样子）能不能折成正方体。写题目时用它核对 */
export function netFolds(rows: string): boolean {
  const cells = cellsOf(rows);
  return cells.length === 6 && folds(cells);
}

/**
 * 折成正方体以后，每一块朝外的方向，顺序和 rows 里 1 的顺序一样（从上到下、从左到右）。
 * 朝外方向正好相反的两块，折起来以后相对。写「找相对的面」的题目时用它核对
 */
export function netFaces(rows: string): Vec[] {
  if (!netFolds(rows)) throw new Error(`「${rows}」折不成正方体`);
  const cells = cellsOf(rows);
  // 从第一块出发往外滚，记下滚到每一块时朝上的面
  const up = new Map<string, number[]>([[cellKey(cells[0]), [0, 0, 1]]]);
  const east = new Map<string, number[]>([[cellKey(cells[0]), [1, 0, 0]]]);
  const queue: Cell[] = [cells[0]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const dir of DIRS) {
      const nb = cells.find(([a, b]) => a === x + dir[0] && b === y + dir[1]);
      if (!nb || up.has(cellKey(nb))) continue;
      const r = roll(up.get(cellKey([x, y]))!, east.get(cellKey([x, y]))!, dir);
      up.set(cellKey(nb), r.up);
      east.set(cellKey(nb), r.east);
      queue.push(nb);
    }
  }
  // 立方体滚到一块上时朝上的面，和这一块正好相反
  return cells.map((c) => new THREE.Vector3(...(up.get(cellKey(c))!.map((v) => -v) as [number, number, number])));
}

/** 六连方：从一格长起，长到六格 */
function hexominoes(): Cell[][] {
  let shapes: Cell[][] = [[[0, 0]]];
  for (let size = 1; size < 6; size++) {
    const next = new Map<string, Cell[]>();
    for (const cells of shapes) {
      for (const [x, y] of cells) {
        for (const [dx, dy] of DIRS) {
          if (cells.some(([a, b]) => a === x + dx && b === y + dy)) continue;
          const n = normCells([...cells, [x + dx, y + dy]]);
          next.set(cellsKey(n), n);
        }
      }
    }
    shapes = [...next.values()];
  }
  return shapes;
}

const FLIPS = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const turns = (cells: Cell[]): Cell[][] =>
  FLIPS.map(([a, b], i) => normCells(cells.map(([x, y]) => (i < 4 ? ([x * a, y * b] as Cell) : ([y * a, x * b] as Cell)))));

const rowsOf = (cells: Cell[]) => {
  const R = Math.max(...cells.map((c) => c[1])) + 1;
  const C = Math.max(...cells.map((c) => c[0])) + 1;
  return Array.from({ length: R }, (_, y) => Array.from({ length: C }, (_, x) => (cells.some(([a, b]) => a === x && b === y) ? '1' : '0')).join(''));
};
const CLASS_OF: Record<string, string> = { '1,1,4': '141', '1,2,3': '231', '2,2,2': '222', '3,3': '33' };

let NETS: string[] | null = null;
let NET_CLASSES: string[] = [];
/** 正方体的 11 种展开图，每行一串 0/1，行与行用逗号隔开。按形状分：1-4-1 六种，2-3-1 三种，2-2-2 和 3-3 各一种。 */
export function cubeNets(): string[] {
  if (NETS) return NETS;
  const seen = new Set<string>();
  const found: { rows: string; cls: string }[] = [];
  for (const cells of hexominoes()) {
    if (!folds(cells)) continue;
    const all = turns(cells);
    const k = all.map(cellsKey).sort()[0];
    if (seen.has(k)) continue;
    seen.add(k);
    // 摆法：最长的一行横着放，行数越少越好
    const widest = (rows: string[]) => Math.max(...rows.map((r) => r.split('1').length));
    const rows = [...all].map(rowsOf).sort((a, b) => widest(b) - widest(a) || a.length - b.length || a.join(',').localeCompare(b.join(',')))[0];
    const sig = [...rows].map((r) => r.split('1').length - 1).sort((a, b) => a - b).join(',');
    found.push({ rows: rows.join(','), cls: CLASS_OF[sig] ?? sig });
  }
  const order = ['141', '231', '222', '33'];
  found.sort((a, b) => order.indexOf(a.cls) - order.indexOf(b.cls) || a.rows.localeCompare(b.rows));
  NET_CLASSES = found.map((n) => n.cls);
  NETS = found.map((n) => n.rows);
  return NETS;
}

/** 和 cubeNets() 一一对应的形状类别：141、231、222、33 */
export const cubeNetClasses = () => (NETS ? NET_CLASSES : (cubeNets(), NET_CLASSES));

// ---------- 展开图 ----------

function drawNet(pen: Pen, p: Record<string, string>) {
  const s = p.cube || p.rows ? 28 : 30;
  const mark = new Set(list(p.mark));
  const tags = new Map(list(p.tag).map((t) => t.split(':') as [string, string]));

  if (p.cube || p.rows) {
    if (p.cube && !/^\d+$/.test(p.cube)) throw new Error('net 的 cube 要写展开图的编号，如 cube=3');
    const all = cubeNets();
    const rows = p.cube ? all[Number(p.cube) - 1]?.split(',') : undefined;
    if (p.cube && !rows) throw new Error(`正方体只有 ${all.length} 种展开图，没有第 ${p.cube} 种`);
    const grid = rows ?? p.rows!.split(',');
    if (grid.some((r) => /[^01]/.test(r))) throw new Error(`net 的 rows 只能写 0 和 1，现在是「${p.rows}」`);
    const labels = list(p.labels);
    let i = 0;
    grid.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '1') return;
        const cls = mark.has(String(i)) ? 'sm' : 'sq';
        pen.rect({ x: x * s, y: y * s }, s, s, cls);
        if (labels[i] && labels[i] !== '-') pen.text({ x: (x + 0.5) * s, y: (y + 0.5) * s }, labels[i]);
        i++;
      }),
    );
    return;
  }

  if (p.n) {
    // 棱柱：n 个长方形排成一排是侧面，两个多边形是底面。mark 里 u、d 涂底面，数字涂第几个侧面
    const n = Number(p.n);
    if (![3, 4, 5, 6, 8].includes(n)) throw new Error('棱柱的底面只能是 3、4、5、6、8 边形');
    const w = 1, h = 1.3;
    const R = w / 2 / Math.sin(Math.PI / n);
    const ap = w / 2 / Math.tan(Math.PI / n);
    const poly = (i: number, side: 1 | -1) => {
      const cx = (i + 0.5) * w;
      const cy = side === -1 ? -ap : h + ap;
      pen.poly(
        Array.from({ length: n }, (_, k) => {
          // 上面那个底面以朝下的一条边贴着侧面，下面那个以朝上的一条边贴着侧面
          const a = (side === -1 ? 90 : -90) + ((2 * k + 1) * 180) / n;
          return { x: (cx + Math.cos(a * DEG) * R) * s, y: (cy + Math.sin(a * DEG) * R) * s };
        }),
        mark.has(side === -1 ? 'u' : 'd') ? 'sm' : 'sq',
      );
      return { x: cx * s, y: cy * s };
    };
    for (let i = 0; i < n; i++) pen.rect({ x: i * w * s, y: 0 }, w * s, h * s, mark.has(String(i)) ? 'sm' : 'sq');
    const ups = list(p.up).map((i) => poly(Number(i), -1));
    const downs = list(p.down).map((i) => poly(Number(i), 1));
    if (tags.has('side')) pen.tag({ x: (n * w * s) / 2, y: (h * s) / 2 }, tags.get('side')!);
    if (tags.has('up') && ups[0]) pen.tag(ups[0], tags.get('up')!);
    if (tags.has('down') && downs[0]) pen.tag(downs[0], tags.get('down')!);
    return;
  }

  if (p.cylinder != null) {
    const r = 0.5, h = 1.1;
    const w = 2 * Math.PI * r;
    pen.rect({ x: 0, y: 0 }, w * s, h * s, 'sq');
    pen.circle({ x: (w / 2) * s, y: -r * s }, r * s, 'sq');
    pen.circle({ x: (w / 2) * s, y: (h + r) * s }, r * s, 'sq');
    if (tags.has('side')) pen.tag({ x: (w / 2) * s, y: (h / 2) * s }, tags.get('side')!);
    if (tags.has('up')) pen.tag({ x: (w / 2) * s, y: -r * s }, tags.get('up')!);
    if (tags.has('down')) pen.tag({ x: (w / 2) * s, y: (h + r) * s }, tags.get('down')!);
    return;
  }

  if (p.cone != null) {
    const r = 0.7, R = 1.6;
    const half = (Math.PI * r) / R;
    const arc = Array.from({ length: 48 }, (_, k) => {
      const a = Math.PI / 2 - half + (2 * half * k) / 47;
      return { x: Math.cos(a) * R * s, y: Math.sin(a) * R * s };
    });
    pen.poly([{ x: 0, y: 0 }, ...arc], 'sq');
    const c = { x: 0, y: (R + 0.25 + r) * s };
    pen.circle(c, r * s, 'sq');
    if (tags.has('side')) pen.tag({ x: 0, y: (R * 0.5) * s }, tags.get('side')!);
    if (tags.has('down')) pen.tag(c, tags.get('down')!);
    return;
  }

  throw new Error('net 要写 cube=编号、rows=方格、n=底面边数、cylinder 或 cone');
}

// ---------- 小立方块 ----------

function drawCubes(pen: Pen, stacks: number[][], view: string, nums: boolean) {
  const b = basis(view);
  const R = stacks.length;
  const C = Math.max(...stacks.map((r) => r.length));
  const top = Math.max(...stacks.flat());
  // 摆得少就画大些，一个方块大约占三十多个像素
  const at = projector(b, Math.min(44, Math.max(18, 96 / Math.max(R, C, top))));
  const cubes: { c: Vec; x: number; y: number; z: number }[] = [];
  stacks.forEach((row, r) =>
    row.forEach((h, c) => {
      for (let k = 0; k < h; k++) cubes.push({ c: new THREE.Vector3(c + 0.5 - C / 2, k + 0.5 - top / 2, r + 0.5 - R / 2), x: c, y: k, z: r });
    }),
  );
  // 远的先画，近的盖在上面，被挡住的线就看不见了
  const depth = (q: { c: Vec }) => q.c.dot(b.d);
  for (const { c, x, y, z } of cubes.sort((p, q) => depth(p) - depth(q))) {
    // 每个面的四个角按「前两条边的叉积朝外」的顺序给，上、前、右、后、左、下
    const v = (i: number, j: number, k: number) => new THREE.Vector3(x + i - C / 2, y + j - top / 2, z + k - R / 2);
    const faces = [
      [v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0)],
      [v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)],
      [v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)],
      [v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)],
      [v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)],
      [v(0, 0, 1), v(0, 0, 0), v(1, 0, 0), v(1, 0, 1)],
    ];
    for (const face of faces) {
      if (new THREE.Vector3().subVectors(face[1], face[0]).cross(new THREE.Vector3().subVectors(face[2], face[1])).dot(b.d) > 1e-6) pen.poly(face.map(at), 'sq');
    }
    if (nums && y === stacks[z][x] - 1) pen.text(at(new THREE.Vector3(c.x, c.y + 0.5, c.z)), String(stacks[z][x]), 'sn', 'middle', 12);
  }
}

// ---------- 平面上的方格图 ----------

function drawShape(pen: Pen, p: Record<string, string>) {
  const nums = p.nums?.split(',');
  const rows = p.rows?.split(',');
  if (!nums && !rows) throw new Error('shape 要写 rows=方格 或 nums=数字');
  const grid = nums ?? rows!;
  if (grid.some((r) => !/^[\d.]*$/.test(r))) throw new Error(`shape 的每一行只能写数字，现在是「${grid.join(',')}」`);
  const C = Math.max(...grid.map((r) => r.length));
  // 格子少就画大些，一格大约占三十多个像素
  const s = Math.min(40, Math.max(22, 96 / Math.max(C, grid.length)));
  grid.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const on = nums ? c !== '.' && c !== '0' : c === '1';
      if (!on) return;
      pen.rect({ x: (x - C / 2) * s, y: (y - grid.length / 2) * s }, s, s, 'sq');
      if (nums) pen.text({ x: (x - C / 2 + 0.5) * s, y: (y - grid.length / 2 + 0.5) * s }, c, 'sn', 'middle', 14);
    }),
  );
}

// ---------- 出图 ----------

function draw(kind: string, p: Record<string, string>, label?: string): string {
  const pen = new Pen();
  if (kind === 'solid') {
    if (!p.name) throw new Error('solid 要写 name=几何体的名字');
    drawSolid(pen, p.name, p.view ?? 'iso', p.cut);
  } else if (kind === 'net') drawNet(pen, p);
  else if (kind === 'cubes') {
    const stacks = (p.stacks ?? '').split(',').map((r) => [...r].map(Number));
    if (!p.stacks || stacks.some((r) => r.some((n) => !Number.isInteger(n) || n < 0 || n > 6))) throw new Error('cubes 的 stacks 从后往前每行一串数字，如 stacks=21,11');
    drawCubes(pen, stacks, p.view ?? 'iso', p.nums === '1');
  } else if (kind === 'shape') drawShape(pen, p);
  else throw new Error(`没有叫 ${kind} 的图。能写的有 solid、net、cubes、shape、row`);
  return pen.svg(label);
}

/** fig 代码块换成图。row 的正文每行是一张图的图意，排成一行；其余的图意写在代码块的第一行。 */
export function figHtml(meta: string, body = ''): string {
  const [head, ...tail] = meta.trim().split(/\s*\n\s*/);
  if (head === 'row') {
    const items = [...tail, body]
      .join('\n')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const { kind, p } = parseFig(line);
        const cap = p.cap ?? '';
        return `<div class="co-fig-item">${draw(kind, p, cap || undefined)}${cap ? `<span class="co-fig-name">${esc(cap)}</span>` : ''}</div>`;
      });
    if (!items.length) throw new Error('fig row 的正文要一行写一张图');
    return `<div class="co-fig-row">${items.join('')}</div>`;
  }
  const { kind, p } = parseFig(meta);
  const cap = p.cap ?? '';
  return `<div class="co-fig co-fig-solo">${draw(kind, p, cap || undefined)}${cap ? `<span class="co-fig-name">${esc(cap)}</span>` : ''}</div>`;
}
