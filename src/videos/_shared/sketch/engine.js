// 平板速写讲解风格的画面引擎。
// 一张米色的长纸（一段一屏，竖着往下接）：铅笔线先落，平涂的色块后压在线下面；镜头是玻璃上的两根手指（推近、拉远、挪动、转几度）。
// 画面是时间 t 的纯函数：每一帧先把笔迹补到 t（只补新增的那一段；往回走就从头重画一遍），再合成镜头看得到的那一块。
// 铅笔笔触、颗粒阈值、错位色块、按骨架写字、镜头、触控笔的做法照 Lemo-Opuscar 的「平板速写讲解」
// （https://lemomo-ai.github.io/lemo-opuscar/zh/styles/ipad-sketch/ 的风格说明和示例引擎），这里是自己重写的。
// 纸面坐标：x 从 0 到 W，y 全片连续（第 k 段占 k·H 到 (k+1)·H）。缓冲按 S 倍存，颗粒永远跟着纸走，不在屏幕上生成。
import FONTS from './fonts.js'; // 风格包自带的：Caveat 两份（字母、数字）。由 ~/src/happyvibe-videos/tools/sketch_fonts.py <仓库根> --latin 生成
import GLYPHS from './glyphs.js';
// 每支片自己的中文字体和字形在片目录的 fonts.js、glyphs.js 里，建纸时由 fonts、glyphs 两个参数传进来（createSketch）

const S = 2; // 缓冲倍率：推近两倍多时颗粒还是清楚的
const MX = 80;
const MY = 56; // 纸边留白：镜头转几度、略微出界时画框里还是纸
const TAU = Math.PI * 2;
export const C = { paper: '#f3eadb', graphite: '#43362e', light: '#a8998a', coral: '#dc6a4c', mustard: '#f1c04f' };
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const LAYERS = {
  light: { col: hex(C.light).map((v) => v / 255), alpha: 0.55 },
  graph: { col: hex(C.graphite).map((v) => v / 255), alpha: 0.95 },
  coral: { col: hex(C.coral).map((v) => v / 255), alpha: 0.95 },
};

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);

// 固定种子的随机数和噪声：每一页、每一格算出来都一样
function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = mulberry(20261224);
const rnd = (a = 0, b = 1) => a + (b - a) * R();
function h2(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function vn(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi);
  const b = h2(xi + 1, yi);
  const c = h2(xi, yi + 1);
  const d = h2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const n1 = (s, seed) => vn(s, seed * 13.7);

// ---------- 几何 ----------
function spline(P, step = 2) {
  if (P.length < 2) return P.map((p) => p.slice());
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(P[P.length - 1].slice());
  return out;
}
function resample(P, step) {
  const out = [P[0].slice()];
  let acc = 0;
  for (let i = 1; i < P.length; i++) {
    let [x0, y0] = P[i - 1];
    const [x1, y1] = P[i];
    let d = Math.hypot(x1 - x0, y1 - y0);
    while (acc + d >= step) {
      const t = (step - acc) / d;
      x0 += (x1 - x0) * t;
      y0 += (y1 - y0) * t;
      out.push([x0, y0]);
      d = Math.hypot(x1 - x0, y1 - y0);
      acc = 0;
    }
    acc += d;
  }
  return out;
}
export function ell(cx, cy, rx, ry, rot = 0, a0 = 0, a1 = TAU, n = 64, wob = 0) {
  const P = [];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const k = 1 + wob * Math.sin(2 * a);
    const x = rx * Math.cos(a) * k;
    const y = ry * Math.sin(a) * k;
    P.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return P;
}
export function bez(p0, p1, p2, p3, n = 24) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    P.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return P;
}
function rotP(P, cx, cy, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return P.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}
function bbox(P) {
  let a = 1e9;
  let b = 1e9;
  let c = -1e9;
  let d = -1e9;
  for (const [x, y] of P) {
    if (x < a) a = x;
    if (y < b) b = y;
    if (x > c) c = x;
    if (y > d) d = y;
  }
  return [a, b, c, d];
}
function centroid(P) {
  let x = 0;
  let y = 0;
  for (const p of P) {
    x += p[0];
    y += p[1];
  }
  return [x / P.length, y / P.length];
}
/** 闭合的多边形沿法线挪一点噪声：色块的边是毛的 */
function roughen(P, amp = 1.6) {
  const seed = rnd(0, 999);
  const D = resample(P.concat([P[0]]), 3);
  const N = D.length;
  const out = [];
  for (let i = 0; i < N; i++) {
    const a = D[(i - 1 + N) % N];
    const b = D[(i + 1) % N];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const s = i * 3;
    const off = amp * ((n1(s / 30, seed) - 0.5) * 1.6 + (n1(s / 4, seed + 5) - 0.5) * 0.9 + (h2(i, seed | 0) - 0.5) * 0.5);
    out.push([D[i][0] - ty * off, D[i][1] + tx * off]);
  }
  return out;
}
function plen(P) {
  let s = 0;
  for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  return s;
}
/** 折线上走了 d 以后的位置 */
function along(P, d) {
  for (let i = 1; i < P.length; i++) {
    const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (d <= l) {
      const u = l ? d / l : 0;
      return [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)];
    }
    d -= l;
  }
  return P[P.length - 1].slice();
}
/** 圆角矩形的一圈点：从右上角起顺时针 */
export function rrect(x, y, w, h, r, n = 6) {
  if (!(r > 0)) r = 0; // 没给圆角就是直角
  r = Math.min(r, w / 2, h / 2); // 圆角比边还长时四个角会打结
  const P = [];
  const cs = [
    [x + w - r, y + r, -Math.PI / 2],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, Math.PI / 2],
    [x + r, y + r, Math.PI],
  ];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) P.push([cx + (Math.cos(a0 + ((Math.PI / 2) * i) / n)) * r, cy + (Math.sin(a0 + ((Math.PI / 2) * i) / n)) * r]);
  return P;
}
/** 一圈里长边紧挨着短弧（圆角方框就是这样）时，样条过了拐角会顺着长边甩出去一小截，边越长甩得越远。把长边切成和短弧差不多的段就不甩了；各段本来差不多长的（三角形、随手画的圈）不动 */
function evenSegs(P, ratio = 8) {
  let shortest = Infinity;
  for (let i = 1; i < P.length; i++) {
    const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (l > 0.75) shortest = Math.min(shortest, l);
  }
  const cap = shortest * ratio;
  if (!(cap < 48)) return P;
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1];
    const b = P[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / cap));
    for (let j = 1; j <= n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return out;
}
/** 把一列点换个起点 */
function rotList(P, k) {
  return P.slice(k).concat(P.slice(0, k));
}
function polyPath(c, P) {
  c.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
  c.closePath();
}
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
function fit(c, w, h) {
  if (c.width < w || c.height < h) {
    c.width = Math.max(c.width, w);
    c.height = Math.max(c.height, h);
  }
}

// ---------- 笔迹 ----------
// 每一笔：t0 开始、d 秒画完；apply(pg, p0, p1) 把进度从 p0 补到 p1（只动新增的那一段）；nib(p) 是笔尖在纸面的位置。

/** 铅笔线：沿样条每隔 0.55 盖一个点，笔压决定粗细和浓度；同一笔里取最大覆盖，不会越叠越黑 */
function makePen(pg, pts, o) {
  const lay = o.layer || 'graph';
  const w = (o.w ?? 2.4) * 1.18;
  const wob = o.wob ?? 0.8;
  const press = o.p ?? 1;
  const ta = o.ta ?? 0.18;
  const tb = o.tb ?? 0.22;
  const seed = rnd(0, 999);
  let P = o.smooth === false ? pts : spline(pts, 2);
  P = resample(P, 0.55);
  if (P.length < 2) P = [P[0] || pts[0], [pts[0][0] + 0.6, pts[0][1] + 0.6]];
  const N = P.length;
  const tot = (N - 1) * 0.55;
  const st = new Float32Array(N * 4);
  const nib = [];
  for (let i = 0; i < N; i++) {
    const a = P[Math.max(0, i - 2)];
    const b = P[Math.min(N - 1, i + 2)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const s = i * 0.55;
    const off = wob * ((n1(s / 38, seed) - 0.5) * 2 + (n1(s / 9, seed + 3) - 0.5) * 0.5);
    const qx = P[i][0] - ty * off;
    const qy = P[i][1] + tx * off;
    let p = Math.pow(clamp(s / (tot * ta + 1e-3)), 0.55) * Math.pow(clamp((tot - s) / (tot * tb + 1e-3)), 0.55);
    p = press * (0.12 + 0.88 * p) * (0.82 + 0.18 * n1(s / 22, seed + 7));
    const r = w * 0.5 * (0.5 + 0.5 * p) * S;
    st[i * 4] = pg.bx(qx);
    st[i * 4 + 1] = pg.by(qy);
    st[i * 4 + 2] = r;
    st[i * 4 + 3] = 0.3 + 0.7 * p;
    if (i % 8 === 0 || i === N - 1) nib.push([qx, qy]);
  }
  const len = plen(P);
  const m = {
    kind: o.kind || 'pencil',
    layer: lay,
    d: o.d ?? clamp(len / (o.slow ? 150 : 430), 0.05, 1.4),
    t0: 0,
    wx: centroid(nib),
    nib: (p) => nib[Math.min(nib.length - 1, Math.floor(clamp(p) * (nib.length - 1)))],
    apply(pg, p0, p1) {
      const a = p0 <= 0 ? 0 : Math.floor(p0 * N);
      const b = p1 >= 1 ? N : Math.min(N, Math.max(a + 1, Math.floor(p1 * N)));
      const buf = pg.buf[lay];
      const BW = pg.BW;
      for (let i = a; i < b; i++) {
        const cx = st[i * 4];
        const cy = st[i * 4 + 1];
        const r = st[i * 4 + 2];
        const val = st[i * 4 + 3] * 255;
        const x0 = Math.max(0, Math.floor(cx - r - 1));
        const x1 = Math.min(BW - 1, Math.ceil(cx + r + 1));
        const y0 = Math.max(0, Math.floor(cy - r - 1));
        const y1 = Math.min(BH - 1, Math.ceil(cy + r + 1));
        for (let y = y0; y <= y1; y++) {
          const dy = y + 0.5 - cy;
          const row = y * BW;
          for (let x = x0; x <= x1; x++) {
            const dx = x + 0.5 - cx;
            const q = r - Math.sqrt(dx * dx + dy * dy) + 0.5;
            if (q <= 0) continue;
            const v = (q > 1 ? 1 : q) * val;
            if (v > buf[row + x]) buf[row + x] = v;
          }
        }
      }
    },
  };
  return m;
}

let MC = mk(8, 8); // 取掩膜用
let TMP = mk(8, 8);
let TMP2 = mk(8, 8);
/** 多边形（带洞）在缓冲像素上的不透明度：用画布的路径填充来取，边缘是抗锯齿的；lineW 大于 0 时连边一起算 */
function maskOf(pg, polys, x0, y0, w, h, lineW = 0) {
  fit(MC, w, h);
  const c = MC.getContext('2d', { willReadFrequently: true });
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  c.setTransform(S, 0, 0, S, MX * S - x0, (MY - pg.y0) * S - y0);
  c.fillStyle = '#fff';
  c.beginPath();
  for (const P of polys) polyPath(c, P);
  c.fill('evenodd');
  if (lineW) {
    c.lineJoin = 'round';
    c.lineWidth = lineW;
    c.strokeStyle = '#fff';
    c.beginPath();
    for (const P of polys) polyPath(c, P);
    c.stroke();
  }
  const d = c.getImageData(0, 0, w, h).data;
  const m = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3];
  return m;
}
function boxOf(pg, P, pad = 4) {
  const [a, b, c, e] = bbox(P);
  const x0 = Math.max(0, Math.floor(pg.bx(a) - pad));
  const y0 = Math.max(0, Math.floor(pg.by(b) - pad));
  const x1 = Math.min(BW, Math.ceil(pg.bx(c) + pad));
  const y1 = Math.min(BH, Math.ceil(pg.by(e) + pad));
  return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
}

/** 色块：轮廓往右下挪几格、边上加噪声，压在铅笔线下面（正片叠底）；按「来回涂」的路径一排一排显出来 */
function makeBlob(pg, poly, col, o) {
  const dx = o.dx ?? 7;
  const dy = o.dy ?? 5;
  const Q = roughen(
    poly.map(([x, y]) => [x + dx, y + dy]),
    o.amp ?? 1.5
  );
  const holes = (o.holes || []).map((hh) => hh.map(([x, y]) => [x + dx, y + dy]));
  const [x0, y0, w, h] = boxOf(pg, Q);
  const mask = maskOf(pg, [Q, ...holes], x0, y0, w, h);
  const ang = o.ang ?? -0.5;
  const sp = o.sp ?? 9;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const RQ = Q.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
  const [, rb, , re] = bbox(RQ);
  // 涂色的路径：每一排的两端，来回走
  const path = [];
  let row = 0;
  for (let v = rb + sp * 0.5; v < re; v += sp, row++) {
    let lo = 1e9;
    let hi = -1e9;
    for (let i = 0; i < RQ.length; i++) {
      const p = RQ[i];
      const q = RQ[(i + 1) % RQ.length];
      if ((p[1] - v) * (q[1] - v) <= 0 && p[1] !== q[1]) {
        const u = (v - p[1]) / (q[1] - p[1]);
        const x = p[0] + (q[0] - p[0]) * u;
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
    }
    if (lo > hi) continue;
    const ends = row % 2 === 0 ? [lo - 2 + rnd(-3, 2), hi + 2 + rnd(-2, 3)] : [hi + 2 + rnd(-2, 3), lo - 2 + rnd(-3, 2)];
    for (const u of ends) path.push([u * ca - v * sa, u * sa + v * ca]);
  }
  // 每个像素什么时候被涂到：先看在哪一排，排里再看方向
  const idx = [];
  const sv = [];
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const m = mask[yy * w + xx];
      if (!m) continue;
      const X = (x0 + xx + 0.5) / S - MX;
      const Y = (y0 + yy + 0.5) / S + pg.y0 - MY;
      const u = X * ca + Y * sa;
      const v = -X * sa + Y * ca;
      const r = Math.floor((v - rb) / sp);
      idx.push((y0 + yy) * pg.BW + x0 + xx);
      sv.push(r * 1e6 + (r % 2 === 0 ? u : 1e6 - u) + (n1(u / 6 + r, 77) - 0.5) * 10);
    }
  }
  // 按涂到的先后排好的缓冲下标（先排序号，再换成下标）
  const order = Uint32Array.from(idx.keys())
    .sort((a, b) => sv[a] - sv[b])
    .map((k) => idx[k]);
  const stop = o.stop ?? 1;
  const alpha = o.a ?? 0.92;
  const [cr, cg, cb] = hex(col);
  const L = plen(path);
  const wide = o.replace ? maskOf(pg, [Q], x0, y0, w, h, 7 * S) : null;
  const m = {
    kind: 'color',
    d: o.d ?? clamp(0.06 + row * 0.022, 0.08, 0.4),
    t0: 0,
    wx: centroid(nibOf(path, Q)),
    nib: (p) => (path.length ? along(path, clamp(p) * stop * L) : centroid(Q)),
    erased: false,
    apply(pg, p0, p1) {
      const pr = clamp(p1) * stop;
      if (pr <= 0) return;
      const f = pg.buf.fill;
      if (wide && !m.erased) {
        // 换色：新色块盖着的地方先把旧颜色擦掉（擦得比新块宽一点，不留旧边）
        m.erased = true;
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (wide[yy * w + xx]) f[((y0 + yy) * pg.BW + x0 + xx) * 4 + 3] = 0;
      }
      const n = pr >= 1 ? order.length : Math.min(order.length, Math.max(1, Math.floor(pr * order.length)));
      const a = p0 <= 0 ? 0 : Math.min(order.length, Math.floor(clamp(p0) * stop * order.length));
      const a1 = alpha / 255;
      for (let i = a; i < n; i++) {
        const q = order[i] * 4;
        const xx = (order[i] % pg.BW) - x0;
        const yy = Math.floor(order[i] / pg.BW) - y0;
        const k1 = mask[yy * w + xx] * a1;
        const k0 = (f[q + 3] / 255) * (1 - k1);
        const kk = k1 + k0;
        if (kk <= 0) continue;
        f[q] = (cr * k1 + f[q] * k0) / kk;
        f[q + 1] = (cg * k1 + f[q + 1] * k0) / kk;
        f[q + 2] = (cb * k1 + f[q + 2] * k0) / kk;
        f[q + 3] = kk * 255;
      }
    },
  };
  return m;
}
function nibOf(path, fallback) {
  return path.length ? path : [centroid(fallback)];
}

// ---------- 写字 ----------
const mcv = mk(8, 8);
const mctx = mcv.getContext('2d');
const advCache = new Map();
function advance(f, size, ch) {
  const k = f + '|' + size + '|' + ch;
  let v = advCache.get(k);
  if (v === undefined) {
    mctx.font = `${size}px SK-${f}`;
    v = mctx.measureText(ch).width;
    advCache.set(k, v);
  }
  return v;
}
/** 几段字：一个字符串；或者几段，每段是字符串或者 [字, 样式]（[字, 样式] 单独传也认） */
export function normRuns(runs) {
  if (typeof runs === 'string') return [runs];
  if (Array.isArray(runs) && typeof runs[0] === 'string' && runs.length === 2 && runs[1] && typeof runs[1] === 'object') return [runs];
  return runs;
}
/** 一行字写出来多宽（不建笔迹，用来居中、排下一段） */
export function textWidth(runs, size, o = {}) {
  let w = 0;
  for (const run of normRuns(runs)) {
    const [txt, st = {}] = Array.isArray(run) ? run : [run, {}];
    for (const ch of [...txt]) w += advance(st.f || o.f || 'CB', size * (st.s || 1), ch) * (o.sp ?? 1) + (o.track || 0);
  }
  return w;
}
/** 手写的字：按字体的骨架一笔一笔写出来。runs 是几段字，每段可以换字体、上下挪、缩放（指数写在右上角）；GL 是字形骨架 */
function makeText(pg, x, y, size, runs, o, GL) {
  const lay = o.layer || 'graph';
  const jit = o.jit ?? 0.6;
  const rot = o.rot || 0;
  const c0 = Math.cos(rot);
  const s0 = Math.sin(rot);
  const chars = [];
  let cx = 0;
  let L = 0;
  for (const run of runs) {
    const [txt, st = {}] = Array.isArray(run) ? run : [run, {}];
    const f = st.f || o.f || 'CB';
    const fs = size * (st.s || 1);
    const dy0 = (st.dy || 0) * size;
    const G = GL[f];
    for (const ch of [...txt]) {
      const adv = advance(f, fs, ch) * (o.sp ?? 1) + (o.track || 0);
      const dy = dy0 + rnd(-1, 1) * jit * size * 0.025;
      const r = rnd(-1, 1) * jit * 0.035;
      const cr = Math.cos(r);
      const sr = Math.sin(r);
      const toW = (u, v) => {
        const lx = cx + u * cr - v * sr;
        const ly = dy + u * sr + v * cr;
        return [x + lx * c0 - ly * s0, y + lx * s0 + ly * c0];
      };
      const sk = ((G && G.g[ch]) || []).map((a) => {
        const P = [];
        for (let j = 0; j < a.length; j += 2) P.push([a[j] * fs, a[j + 1] * fs]);
        return P;
      });
      const lens = sk.map(plen);
      const len = lens.reduce((p, q) => p + q, 0) + sk.length * fs * 0.12;
      chars.push({ c: ch, f, fs, hw: (G ? G.hw : 0.05) * fs, x: cx, dy, r, sk, wsk: sk.map((P) => P.map(([u, v]) => toW(u, v))), len: ch === ' ' ? 0 : len, L0: L, adv, done: false });
      L += ch === ' ' ? size * 0.25 : len;
      cx += adv;
    }
  }
  const T = { x, y, size, rot, chars, L, tot: cx };
  const ex = Math.abs(rot) * cx;
  const x0 = Math.max(0, Math.floor(pg.bx(x - size * 0.6)));
  const y0 = Math.max(0, Math.floor(pg.by(y - size * 1.35 - ex)));
  const x1 = Math.min(BW, Math.ceil(pg.bx(x + cx + size * 0.6)));
  const y1 = Math.min(BH, Math.ceil(pg.by(y + size * 0.7 + ex)));
  const w = Math.max(1, x1 - x0);
  const h = Math.max(1, y1 - y0);
  const k = o.k ?? 0.74;
  const cps = o.cps ?? (o.f === 'ZH' ? 2400 : 900);
  const drawChar = (g, ch) => {
    g.translate(ch.x, ch.dy);
    g.rotate(ch.r);
    g.font = `${ch.fs}px SK-${ch.f}`;
    g.fillStyle = '#000';
    g.textBaseline = 'alphabetic';
    g.fillText(ch.c, 0, 0);
  };
  const m = {
    kind: 'write',
    layer: lay,
    d: o.d ?? clamp(L / cps, 0.12, 3),
    t0: 0,
    T,
    wx: [x + cx / 2, y],
    nib: (p) => textNib(T, p),
    apply(pg, p0, p1) {
      const target = clamp(p1) * L;
      if (target <= 0) return;
      fit(TMP, w, h);
      const g = TMP.getContext('2d', { willReadFrequently: true });
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w, h);
      for (const ch of T.chars) {
        if (ch.L0 >= target) break;
        const part = target - ch.L0;
        g.setTransform(S, 0, 0, S, MX * S - x0, (MY - pg.y0) * S - y0);
        g.translate(T.x, T.y);
        g.rotate(T.rot);
        if (part >= ch.len || !ch.sk.length) {
          if (ch.done) continue;
          drawChar(g, ch);
          ch.done = true;
          continue;
        }
        // 写到一半的字：先整个画在另一块画布上，只留下笔尖走过的那一截盖着的部分
        fit(TMP2, w, h);
        const g2 = TMP2.getContext('2d');
        g2.setTransform(1, 0, 0, 1, 0, 0);
        g2.globalCompositeOperation = 'source-over';
        g2.clearRect(0, 0, w, h);
        g2.setTransform(g.getTransform());
        drawChar(g2, ch);
        g2.globalCompositeOperation = 'destination-in';
        g2.lineCap = 'round';
        g2.lineJoin = 'round';
        g2.lineWidth = ch.hw * 2.9 + 1.2;
        g2.strokeStyle = '#000';
        let left = part;
        g2.beginPath();
        for (let q = 0; q < ch.sk.length && left > 0; q++) {
          const P = ch.sk[q];
          g2.moveTo(P[0][0], P[0][1]);
          if (P.length === 1) g2.lineTo(P[0][0] + 0.1, P[0][1]);
          for (let j = 1; j < P.length && left > 0; j++) {
            const dd = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]);
            if (dd <= left) {
              g2.lineTo(P[j][0], P[j][1]);
              left -= dd;
            } else {
              const u = left / dd;
              g2.lineTo(lerp(P[j - 1][0], P[j][0], u), lerp(P[j - 1][1], P[j][1], u));
              left = 0;
            }
          }
          left -= ch.fs * 0.12;
        }
        g2.stroke();
        g2.globalCompositeOperation = 'source-over';
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(TMP2, 0, 0, w, h, 0, 0, w, h);
      }
      const id = g.getImageData(0, 0, w, h).data;
      const buf = pg.buf[lay];
      const BW = pg.BW;
      for (let yy = 0; yy < h; yy++) {
        const o0 = (yy + y0) * BW + x0;
        for (let xx = 0; xx < w; xx++) {
          const a = id[(yy * w + xx) * 4 + 3];
          if (a) {
            const v = a * k;
            const q = o0 + xx;
            if (v > buf[q]) buf[q] = v;
          }
        }
      }
    },
    reset() {
      for (const ch of T.chars) ch.done = false;
    },
  };
  return m;
}
function textNib(T, prog) {
  let target = clamp(prog) * T.L;
  let last = [T.x, T.y];
  for (const C of T.chars) {
    if (!C.wsk.length) continue;
    if (target <= C.len) {
      let left = target;
      for (let k = 0; k < C.wsk.length; k++) {
        const P = C.wsk[k];
        const l = plen(P);
        if (left <= l) return along(P, left);
        left -= l;
        if (left <= T.size * 0.12) {
          const n = C.wsk[k + 1];
          return n ? along([P[P.length - 1], n[0]], (left / (T.size * 0.12)) * Math.hypot(n[0][0] - P[P.length - 1][0], n[0][1] - P[P.length - 1][1])) : P[P.length - 1];
        }
        left -= T.size * 0.12;
      }
      return last;
    }
    target -= C.len;
    const P = C.wsk[C.wsk.length - 1];
    last = P[P.length - 1];
  }
  return last;
}

/** 擦掉一块里的铅笔线和颜色（小数点搬家：先把旧的点擦掉） */
function makeErase(pg, poly, o = {}) {
  const [x0, y0, w, h] = boxOf(pg, poly);
  const mask = maskOf(pg, [poly], x0, y0, w, h, (o.lineW || 0) * S);
  return {
    kind: 'none',
    d: 0,
    t0: 0,
    wx: centroid(poly),
    apply(pg) {
      for (const nm of o.fillOnly ? [] : ['light', 'graph', 'coral']) {
        const buf = pg.buf[nm];
        for (let yy = 0; yy < h; yy++)
          for (let xx = 0; xx < w; xx++) {
            const q = (y0 + yy) * pg.BW + x0 + xx;
            if (mask[yy * w + xx]) buf[q] = 0;
          }
      }
      const f = pg.buf.fill;
      for (let yy = 0; yy < h; yy++)
        for (let xx = 0; xx < w; xx++)
          if (mask[yy * w + xx]) f[((y0 + yy) * pg.BW + x0 + xx) * 4 + 3] = 0;
    },
  };
}

// ---------- 每一段纸 ----------
let BW = 0;
let BH = 0;
let GRAIN = null;
let GRAIN2 = null;
let PAPER_TEX = null; // 画面上的纸纹，钉在画布上、不跟着镜头走
function buildGrain() {
  const N = BW * BH;
  const wn = new Float32Array(N);
  const tmp = new Float32Array(N);
  const g = new Float32Array(N);
  const g2 = new Float32Array(N);
  const GK = 1.5 / S; // 颗粒的大小按纸面单位算
  for (let i = 0; i < N; i++) wn[i] = h2(Math.floor(((i % BW) * GK) | 0) * 3 + 11, Math.floor(((i / BW) | 0) * GK) * 7 + 5);
  for (let y = 0; y < BH; y++) {
    const o = y * BW;
    for (let x = 0; x < BW; x++) tmp[o + x] = (wn[o + Math.max(0, x - 1)] + wn[o + x] + wn[o + Math.min(BW - 1, x + 1)]) / 3;
  }
  for (let y = 0; y < BH; y++) {
    const a = Math.max(0, y - 1) * BW;
    const b = y * BW;
    const c = Math.min(BH - 1, y + 1) * BW;
    for (let x = 0; x < BW; x++) {
      const fine = (tmp[a + x] + tmp[b + x] + tmp[c + x]) / 3;
      const gx = x * GK;
      const gy = y * GK;
      g[b + x] = 0.45 * fine * 1.6 - 0.22 + 0.35 * vn(gx / 2.3 + (gy * 0.35) / 2.3, gy / 1.6) + 0.2 * vn(gx / 7, gy / 7);
      g2[b + x] = vn(gx / 90, gy / 90) * 0.6 + vn(gx / 23, gy / 23) * 0.4;
    }
  }
  let m = 0;
  let v = 0;
  let n = 0;
  for (let i = 0; i < N; i += 7) {
    m += g[i];
    n++;
  }
  m /= n;
  for (let i = 0; i < N; i += 7) v += (g[i] - m) ** 2;
  v = Math.sqrt(v / n);
  GRAIN = new Uint8Array(N);
  GRAIN2 = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    GRAIN[i] = clamp(0.5 + ((g[i] - m) / v) * 0.2) * 255;
    GRAIN2[i] = clamp(g2[i]) * 255;
  }
  // 纸自己的纹理（细颗粒和淡淡的云斑）画在画面上：镜头挪动时纸色不变，只有笔迹在动。
  // 纸面上的 GRAIN 只留给铅笔和色块当阈值。不然镜头一漂，整张纸每个像素都在变，压缩出来是深色版的四五倍。
  // 画面多大：从缓冲的大小倒推（W、H 是 createSketch 的参数，这里拿不到）
  const VW = Math.round(BW / S) - 2 * MX;
  const VH = Math.round(BH / S) - 2 * MY;
  const img = new ImageData(VW, VH);
  const o = img.data;
  const sw = new Float32Array(VW * VH);
  for (let i = 0; i < VW * VH; i++) sw[i] = h2((i % VW) * 3 + 11, ((i / VW) | 0) * 7 + 5);
  const gs = new Float32Array(VW * VH);
  for (let y = 0; y < VH; y++) {
    for (let x = 0; x < VW; x++) {
      let fine = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) fine += sw[Math.min(VH - 1, Math.max(0, y + dy)) * VW + Math.min(VW - 1, Math.max(0, x + dx))];
      fine /= 9;
      gs[y * VW + x] = 0.45 * fine * 1.6 - 0.22 + 0.35 * vn(x / 2.3 + (y * 0.35) / 2.3, y / 1.6) + 0.2 * vn(x / 7, y / 7);
    }
  }
  let ms = 0;
  let vs = 0;
  for (let i = 0; i < VW * VH; i += 7) ms += gs[i];
  ms /= Math.ceil(VW * VH / 7);
  for (let i = 0; i < VW * VH; i += 7) vs += (gs[i] - ms) ** 2;
  vs = Math.sqrt(vs / Math.ceil(VW * VH / 7));
  for (let y = 0; y < VH; y++) {
    for (let x = 0; x < VW; x++) {
      const i = y * VW + x;
      const g = clamp(0.5 + ((gs[i] - ms) / vs) * 0.2);
      const g2 = clamp(vn(x / 90, y / 90) * 0.6 + vn(x / 23, y / 23) * 0.4);
      const v = (0.985 + 0.03 * g2) * (0.99 + 0.02 * g) * 255;
      o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v;
      o[i * 4 + 3] = 255;
    }
  }
  PAPER_TEX = mk(VW, VH);
  PAPER_TEX.getContext('2d').putImageData(img, 0, 0);
}

class Page {
  constructor(k, H) {
    this.k = k;
    this.y0 = k * H;
    this.marks = [];
    this.buf = null;
    this.applied = null;
    this.i0 = 0;
    this.tPrev = -1;
    this.BW = BW;
    this.rushed = []; // 加快到底也赶不上说话的笔串，建完以后报给分镜的作者
  }
  bx(x) {
    return (x + MX) * S;
  }
  by(y) {
    return (y - this.y0 + MY) * S;
  }
  release() {
    this.buf = null;
    this.applied = null;
    this.i0 = 0;
    this.tPrev = -1;
  }
  applyTo(t) {
    if (!this.buf) {
      const N = BW * BH;
      this.BW = BW;
      this.buf = { light: new Uint8Array(N), graph: new Uint8Array(N), coral: new Uint8Array(N), fill: new Uint8ClampedArray(N * 4) };
      this.applied = new Float64Array(this.marks.length);
      this.i0 = 0;
      this.tPrev = -1;
    }
    if (t < this.tPrev) {
      // 往回走：清掉重画
      for (const nm of ['light', 'graph', 'coral']) this.buf[nm].fill(0);
      this.buf.fill.fill(0);
      this.applied.fill(0);
      this.i0 = 0;
      for (const m of this.marks) if (m.reset) m.reset();
    }
    this.tPrev = t;
    const ms = this.marks;
    for (let i = this.i0; i < ms.length; i++) {
      const m = ms[i];
      if (t <= m.t0) break;
      const p = m.d > 0 ? clamp((t - m.t0) / m.d) : 1;
      if (p > this.applied[i]) {
        m.apply(this, this.applied[i], p);
        this.applied[i] = p;
      }
    }
    while (this.i0 < ms.length && this.applied[this.i0] >= 1) this.i0++;
  }
}

// ---------- 对外的接口 ----------
/**
 * 建整支片的纸。pages 是每一段的画法 build(p)，p 是这一段的笔：pen、blob、text、chip、card、seq……
 * cam 是镜头的关键帧 [{ t, x, y, z, r, k }]（纸面坐标，z 是倍数，r 是度数，k 是这一下怎么动：g 手势、i 加速、p 顿一下）。
 * fonts、glyphs 是这支片自己的中文字体和字形骨架（片目录里的 fonts.js、glyphs.js，由 sketch_fonts.py 生成），和风格包自带的合起来用。
 * 返回 { ready, render(t), canvas }；画面挂在一个 canvas 上，盖在共用舞台的最上面。
 */
export function createSketch({ W, H, frame, pages: defs, cam: CAM, fonts = {}, glyphs = {} }) {
  const FACES = { ...FONTS, ...fonts };
  const GL = { ...GLYPHS, ...glyphs };
  BW = Math.round((W + 2 * MX) * S);
  BH = Math.round((H + 2 * MY) * S);
  const canvas = mk(W, H);
  canvas.id = 'sk';
  frame.insertBefore(canvas, document.getElementById('cap')); // 字幕条和片头片尾的淡入淡出压在它上面
  const ctx = canvas.getContext('2d');
  const WC = mk(BW, BH);
  const wx = WC.getContext('2d', { willReadFrequently: true });
  const IMGS = {};
  const pp = hex(C.paper).map((v) => v / 255);
  const pages = defs.map((def, k) => new Page(k, H));
  let NIBS = [];
  let DYN = [];
  const overlaps = [];
  const rushed = [];

  const ready = (async () => {
    for (const [name, b64] of Object.entries(FACES)) {
      const face = new FontFace(`SK-${name}`, `url(data:font/ttf;base64,${b64})`);
      await face.load();
      document.fonts.add(face);
    }
    buildGrain();
    defs.forEach((def, k) => def.build(kit(pages[k])));
    for (const pg of pages) {
      pg.marks.sort((a, b) => a.t0 - b.t0);
      for (let i = 1; i < pg.marks.length; i++) {
        const a = pg.marks[i - 1];
        const b = pg.marks[i];
        if (b.t0 < a.t0 + a.d - 1e-3 && a.kind !== 'none' && a.kind !== 'burst') overlaps.push(`${pg.k}:${b.t0.toFixed(2)} ${a.kind}/${b.kind}`);
      }
      for (const m of pg.marks) {
        const ys = [m.wx[1]];
        if (m.T) ys.push(m.T.y - m.T.size, m.T.y + m.T.size * 0.6);
        if (Math.min(...ys) < pg.y0 - 1 || Math.max(...ys) > pg.y0 + H + 1) overlaps.push(`第 ${pg.k} 段有笔迹出界 y=${Math.min(...ys).toFixed(0)}..${Math.max(...ys).toFixed(0)}`);
      }
    }
    for (const pg of pages) rushed.push(...pg.rushed);
    NIBS = pages.flatMap((pg) => pg.marks.filter((m) => m.nib && m.kind !== 'none')).sort((a, b) => a.t0 - b.t0);
    DYN = pages.flatMap((pg) => pg.marks.filter((m) => m.kind === 'burst'));
  })();

  // 一支笔：按顺序落笔。每一笔多长按长短估；until 是这串笔迹最晚画完的时刻（赶上说话），来不及就整体加快
  function kit(pg) {
    // 下面几个都按这一段的纸面坐标写（y 从 0 到 H），这里换成全片的纸面坐标
    const up = (P) => P.map(([x, y]) => [x, y + pg.y0]);
    const pen = (pts, o = {}) => makePen(pg, up(pts), o);
    const blob = (poly, col, o = {}) => makeBlob(pg, up(poly), col, o);
    const text = (x, y, size, runs, o = {}) => makeText(pg, x, y + pg.y0, size, normRuns(runs), o, GL);
    const erase = (poly, o = {}) => makeErase(pg, up(poly), o);
    /** 碎块：一块颜色被打散，小块往四周飞出去、往下落（消掉的一对因数） */
    const burst = (x, y, col, n = 16) => {
      const ps = [];
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU);
        const v = rnd(140, 420);
        ps.push({ x: x + rnd(-16, 16), y: y + rnd(-16, 16), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, s: rnd(3, 7), rot: rnd(0, TAU), w: rnd(-6, 6), life: rnd(0.35, 0.6) });
      }
      return {
        kind: 'burst',
        d: 0.65,
        t0: 0,
        wx: [x, y + pg.y0],
        apply() {},
        draw(t, c) {
          const tau = t - this.t0;
          ctx.fillStyle = col;
          for (const q of ps) {
            if (tau > q.life) continue;
            const [X, Y] = toScreen(c, q.x, q.y + pg.y0 + q.vy * tau + 260 * tau * tau);
            const sz = q.s * c.z * (1 - tau / q.life);
            ctx.save();
            ctx.translate(X, Y);
            ctx.rotate(q.rot + q.w * tau);
            ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          }
        },
      };
    };
    /** 起稿的细线：浅、快 */
    const light = (pts, o = {}) => pen(pts, { layer: 'light', w: 1.5, p: 0.9, ta: 0.05, tb: 0.1, wob: 0.6, ...o });
    /** 闭合的一圈：从起点画过去，收尾压一点 */
    const loop = (poly, o = {}) => pen(evenSegs(poly.concat(poly.slice(0, Math.max(2, poly.length >> 3)))), o);
    const circle = (cx, cy, r, o = {}) => {
      const a0 = o.a0 ?? rnd(0, TAU);
      const turn = o.turn ?? 1.07;
      return pen(ell(cx, cy, r, o.ry ?? r, o.rot || 0, a0, a0 + TAU * turn, Math.max(16, (r * 0.7) | 0)), { w: o.w ?? 2.2, ta: 0.1, tb: 0.12, wob: o.wob ?? 0.5, layer: o.layer, p: o.p, slow: o.slow, d: o.d });
    };
    /** 虚线 */
    const dash = (pts, o = {}) => {
      const P = resample(spline(pts, 2), o.step ?? 14);
      const out = [];
      for (let i = 0; i + 1 < P.length; i += 2) out.push(pen([P[i], P[i + 1]], { ta: 0.3, tb: 0.3, wob: 0.3, w: o.w ?? 2, layer: o.layer, p: o.p, d: o.d ?? 0.05 }));
      return out;
    };
    const arrow = (pts, o = {}) => {
      const lay = o.layer || 'coral';
      const w = o.w ?? 3.4;
      const d = o.d ?? 0.5;
      const Sp = spline(pts, 2);
      const e = Sp[Sp.length - 1];
      const f = Sp[Math.max(0, Sp.length - 9)];
      const a = Math.atan2(e[1] - f[1], e[0] - f[0]);
      const L = o.head ?? 16;
      const sides = [1, -1].map((sg) => {
        const b = a + Math.PI + sg * 0.5;
        return [
          [e[0] + Math.cos(b) * L, e[1] + Math.sin(b) * L],
          [e[0] + (Math.cos(b) * L * 0.5) + rnd(-1, 1), e[1] + Math.sin(b) * L * 0.5],
          [e[0], e[1]],
        ];
      });
      const out = [pen(pts, { w, layer: lay, ta: 0.08, tb: 0.06, wob: 0.7, d: d * 0.78 })];
      for (const sd of sides) out.push(pen(sd, { w: w * 0.9, layer: lay, ta: 0.4, tb: 0.05, wob: 0.3, d: d * 0.11 }));
      return out;
    };
    /** 圆角方框的一圈，从左上角起顺时针 */
    const box = (x, y, w, h, r, o = {}) => {
      const P = rrect(x, y, w, h, r, o.n ?? 6);
      const start = 3 * ((o.n ?? 6) + 1);
      return loop(rotList(P, start), { w: o.w ?? 2.4, layer: o.layer, p: o.p, d: o.d });
    };
    /** 因数方片：铅笔框、错位的色块、手写的字 */
    // fast：一排方片要赶着说话画完，每一笔都短；dk：右下再垫一块更深的同色（投影）
    const chip = (x, y, size, label, col, o = {}) => {
      // size 是方片的边长，或者 [宽, 高]（长方的数字格）
      const [w, h] = Array.isArray(size) ? size : [size, size];
      const m = Math.min(w, h);
      const fd = o.fast ? 0.08 : undefined;
      const inset = rrect(x + m * 0.09, y + m * 0.09, w - m * 0.18, h - m * 0.18, m * 0.16);
      const sp = Math.max(5, m * 0.16);
      const out = [box(x, y, w, h, m * 0.2, { w: o.lw ?? 2.4, d: fd })];
      if (o.dk) out.push(blob(inset, o.dk, { dx: m * 0.17, dy: m * 0.15, sp, a: 0.55, d: o.fast ? 0.05 : o.cd }));
      if (col) out.push(blob(inset, col, { dx: o.dx ?? m * 0.11, dy: o.dy ?? m * 0.08, sp, d: o.fast ? 0.06 : o.cd }));
      if (label) {
        const fs = o.fs ?? m * 0.68;
        out.push(text(x + w / 2 - textWidth([label], fs, { f: 'CB' }) / 2, y + h / 2 + fs * 0.27, fs, [label], { f: 'CB', k: o.k ?? 0.86, cps: o.fast ? 5000 : 1400, d: o.fast ? 0.06 : undefined }));
      }
      return out;
    };
    /** 大括号：在一排下面，尖朝下。y 是两条臂的高度；括号越宽越高，两条臂微微下垂，不然像两条直线 */
    const brace = (x0, y, w, o = {}) => {
      const h = o.h ?? Math.max(20, Math.min(44, w * 0.085));
      const mid = x0 + w / 2;
      const r = Math.min(h * 1.25, w * 0.16); // 两头的弯钩、中间的尖各占多宽
      const yA = y - h * 0.42;
      const arm = (xa, xb) => {
        const n = Math.max(1, Math.round((xb - xa) / 110));
        const sag = Math.min(5, (xb - xa) * 0.014) * (o.sag ?? 1);
        return Array.from({ length: n + 1 }, (_, i) => [xa + ((xb - xa) * i) / n, yA + Math.sin((Math.PI * i) / n) * sag]);
      };
      const P = [
        [x0, y - h],
        [x0 + r * 0.3, y - h * 0.8],
        [x0 + r, yA],
        ...arm(x0 + r, mid - r).slice(1, -1),
        [mid - r, yA],
        [mid - r * 0.45, yA + h * 0.12],
        [mid, y + h * 0.6],
        [mid + r * 0.45, yA + h * 0.12],
        [mid + r, yA],
        ...arm(mid + r, x0 + w - r).slice(1, -1),
        [x0 + w - r, yA],
        [x0 + w - r * 0.3, y - h * 0.8],
        [x0 + w, y - h],
      ];
      return pen(P, { w: o.w ?? (w > 600 ? 3 : 2.6), ta: 0.1, tb: 0.1, d: o.d });
    };
    const seq = (t0, items, o = {}) => {
      const flat = items.flat(Infinity);
      let gap = o.gap ?? 0.05;
      let end = t0;
      for (const m of flat) end += m.d + gap;
      if (o.until && end - gap > o.until) {
        const f = Math.max(0.3, (o.until - t0) / (end - gap - t0));
        for (const m of flat) m.d *= f;
        gap *= f;
        end = t0;
        for (const m of flat) end += m.d + gap;
        if (f <= 0.3) pg.rushed.push(`第 ${pg.k} 段 ${t0.toFixed(2)} 起的一串最晚 ${o.until.toFixed(2)} 画完，加快到底也要到 ${(end - gap).toFixed(2)}`);
      }
      let t = t0;
      for (const m of flat) {
        m.t0 = t;
        pg.marks.push(m);
        t += m.d + gap;
      }
      return t - gap;
    };
    return { pen, blob, text, erase, burst, light, loop, circle, dash, arrow, box, chip, brace, seq, page: pg };
  }

  // ---------- 镜头 ----------
  const gease = (u) => 0.45 * eio(u) + 0.55 * eo(u);
  function cam(t) {
    let i = 0;
    while (i < CAM.length - 2 && t >= CAM[i + 1].t) i++;
    const a = CAM[i];
    const b = CAM[i + 1];
    const span = b.t - a.t;
    const u0 = span > 1e-6 ? clamp((t - a.t) / span) : 1;
    const u = b.k === 'g' ? gease(u0) : b.k === 'i' ? Math.pow(u0, 2.4) : b.k === 'p' ? eo(u0) : eio(u0);
    // 手势之间纸在指头底下慢慢漂一点
    const dx = Math.sin(t * 0.31 + 1) * 1.6;
    const dy = Math.cos(t * 0.23) * 1.3;
    const dr = Math.sin(t * 0.17) * 0.12;
    return { x: lerp(a.x, b.x, u) + dx, y: lerp(a.y, b.y, u) + dy, z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), r: (lerp(a.r, b.r, u) + dr) * (Math.PI / 180) };
  }
  const toScreen = (c, x, y) => {
    const dx = (x - c.x) * c.z;
    const dy = (y - c.y) * c.z;
    const cs = Math.cos(c.r);
    const sn = Math.sin(c.r);
    return [W / 2 + dx * cs - dy * sn, H / 2 + dx * sn + dy * cs];
  };
  const toWorld = (c, X, Y) => {
    const dx = X - W / 2;
    const dy = Y - H / 2;
    const cs = Math.cos(-c.r);
    const sn = Math.sin(-c.r);
    return [c.x + (dx * cs - dy * sn) / c.z, c.y + (dx * sn + dy * cs) / c.z];
  };

  // ---------- 触控笔：压在正在画的那一笔上，两笔之间抬起来走，停得久就拿出画面 ----------
  const OFF = [W + 120, H + 200];
  function stylusAt(t, c) {
    let act = null;
    let prev = null;
    let next = null;
    for (const e of NIBS) {
      if (e.t0 > t) {
        next = e;
        break;
      }
      if (t < e.t0 + e.d) act = e;
      else prev = e;
    }
    if (act) return { P: toScreen(c, ...act.nib((t - act.t0) / act.d)), lift: 0 };
    const ta = prev ? prev.t0 + prev.d : -9;
    const tb = next ? next.t0 : 1e9;
    const gap = tb - ta;
    const pa = prev ? toScreen(c, ...prev.nib(1)) : OFF;
    const pb = next ? toScreen(c, ...next.nib(0)) : OFF;
    if (gap > 1.1 || !prev || !next) {
      if (prev && t - ta < 0.45) {
        const u = eio((t - ta) / 0.45);
        return { P: [lerp(pa[0], OFF[0], u), lerp(pa[1], OFF[1], u)], lift: Math.min(1, u * 2) };
      }
      if (next && tb - t < 0.45) {
        const u = eio(1 - (tb - t) / 0.45);
        return { P: [lerp(OFF[0], pb[0], u), lerp(OFF[1], pb[1], u)], lift: Math.min(1, (1 - u) * 2) };
      }
      return null;
    }
    const u = (t - ta) / gap;
    return { P: [lerp(pa[0], pb[0], eio(u)), lerp(pa[1], pb[1], eio(u))], lift: Math.sin(Math.PI * u) * clamp(gap / 0.3, 0.25, 1) };
  }
  function drawStylus(t, c) {
    const n = stylusAt(t, c);
    if (!n) return;
    const [X, Y] = n.P;
    const n2 = stylusAt(t + 1 / 60, c);
    const lean = n2 ? clamp((n2.P[0] - X) * 0.004, -0.06, 0.06) : 0;
    const ang = 0.98 + lean;
    const d = [Math.cos(ang), Math.sin(ang)];
    const nn = [-d[1], d[0]];
    const h0 = 3 + n.lift * 18;
    const P = (s, o) => [X + d[0] * s + nn[0] * o, Y + d[1] * s + nn[1] * o];
    const body = (k = 0) => {
      const L = 430;
      const rw = 9;
      const sh = (s) => [k * (h0 + s * 0.05) * 0.9, k * (h0 + s * 0.05) * 0.35];
      return [[0, 0], [9, -1.9], [33, -rw], [L, -rw], [L + 6, -rw * 0.6], [L + 6, rw * 0.6], [L, rw], [33, rw], [9, 1.9]].map(([s, o]) => {
        const q = P(s, o);
        const e = sh(s);
        return [q[0] + e[0], q[1] + e[1]];
      });
    };
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(120,98,76,0.16)';
    ctx.beginPath();
    polyPath(ctx, body(1));
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fbf8f2';
    ctx.beginPath();
    polyPath(ctx, body(0));
    ctx.fill();
    ctx.fillStyle = '#ebe5da';
    ctx.beginPath();
    polyPath(ctx, [P(33, 3), P(430, 3), P(430, 9), P(33, 9)]);
    ctx.fill();
    ctx.fillStyle = '#ddd6cb';
    ctx.beginPath();
    polyPath(ctx, [P(9, -1.9), P(33, -9), P(33, 9), P(9, 1.9)]);
    ctx.fill();
    ctx.fillStyle = '#4a3f37';
    ctx.beginPath();
    polyPath(ctx, [P(0, 0), P(9, -1.9), P(9, 1.9)]);
    ctx.fill();
    ctx.strokeStyle = '#c9bdab';
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    polyPath(ctx, body(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...P(33, -9));
    ctx.lineTo(...P(33, 9));
    ctx.stroke();
    ctx.restore();
  }

  // ---------- 合成：纸 × 色块 × 三层铅笔，铅笔过颗粒阈值 ----------
  function composite(pg, c, x0, y0, w, h) {
    const key = w + 'x' + h;
    const img = IMGS[key] || (IMGS[key] = new ImageData(w, h));
    const o = img.data;
    const F = pg.buf.fill;
    const Lc = pg.buf.light;
    const Gc = pg.buf.graph;
    const Rc = pg.buf.coral;
    const pr = pp[0];
    const pgg = pp[1];
    const pb = pp[2];
    const [lr, lg, lb] = LAYERS.light.col;
    const [gr, gg, gb] = LAYERS.graph.col;
    const [rr, rg, rb] = LAYERS.coral.col;
    for (let y = 0; y < h; y++) {
      const row = (y + y0) * BW + x0;
      const j0 = y * w * 4;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        const j = j0 + x * 4;
        const g = GRAIN[i] / 255;
        let r = pr;
        let gg2 = pgg;
        let b = pb;
        const fa = F[i * 4 + 3];
        if (fa) {
          const al = (fa / 255) * 0.92;
          r *= 1 - al + (al * F[i * 4]) / 255;
          gg2 *= 1 - al + (al * F[i * 4 + 1]) / 255;
          b *= 1 - al + (al * F[i * 4 + 2]) / 255;
        }
        let v = Lc[i];
        if (v) {
          const al = clamp((v * 0.9 / 255 - g * 0.85 + 0.32) * 2.1) * 0.55;
          r *= 1 - al + al * lr;
          gg2 *= 1 - al + al * lg;
          b *= 1 - al + al * lb;
        }
        v = Gc[i];
        if (v) {
          const al = clamp((v * 0.9 / 255 - g * 0.85 + 0.32) * 2.1) * 0.95;
          r *= 1 - al + al * gr;
          gg2 *= 1 - al + al * gg;
          b *= 1 - al + al * gb;
        }
        v = Rc[i];
        if (v) {
          const al = clamp((v * 0.9 / 255 - g * 0.85 + 0.32) * 2.1) * 0.95;
          r *= 1 - al + al * rr;
          gg2 *= 1 - al + al * rg;
          b *= 1 - al + al * rb;
        }
        o[j] = r * 255;
        o[j + 1] = gg2 * 255;
        o[j + 2] = b * 255;
        o[j + 3] = 255;
      }
    }
    wx.putImageData(img, 0, 0);
    const k = c.z / S;
    const cs = Math.cos(c.r);
    const sn = Math.sin(c.r);
    ctx.setTransform(cs * k, sn * k, -sn * k, cs * k, W / 2 - cs * (MX + c.x) * c.z - sn * (pg.y0 - MY - c.y) * c.z, H / 2 - sn * (MX + c.x) * c.z + cs * (pg.y0 - MY - c.y) * c.z);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(WC, 0, 0, w, h, x0, y0, w, h);
  }

  function render(t) {
    const c = cam(t);
    const cs = [[0, 0], [W, 0], [0, H], [W, H]].map(([X, Y]) => toWorld(c, X, Y));
    const [xa, ya, xb, yb] = bbox(cs);
    const k0 = Math.max(0, Math.floor((ya - 0.5) / H));
    const k1 = Math.min(pages.length - 1, Math.floor((yb + MY) / H));
    for (let k = 0; k < pages.length; k++) if (k < k0 - 1 || k > k1 + 1) pages[k].release();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, W, H);
    for (let k = k0; k <= k1; k++) {
      const pg = pages[k];
      pg.applyTo(t);
      // 这一段负责纸面上 y0 − MY 到 y0 + H 的那一条（上下两段在段的分界线处接上）
      const ya1 = Math.max(ya, pg.y0 - MY);
      const yb1 = Math.min(yb, pg.y0 + H + 0.5);
      if (yb1 <= ya1) continue;
      const x0 = Math.max(0, Math.floor(pg.bx(xa)) - 1);
      const y0 = Math.max(0, Math.floor(pg.by(ya1)) - 1);
      const x1 = Math.min(BW, Math.ceil(pg.bx(xb)) + 1);
      const y1 = Math.min(BH, Math.ceil(pg.by(yb1)) + 1);
      if (x1 <= x0 || y1 <= y0) continue;
      composite(pg, c, x0, y0, x1 - x0, y1 - y0);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(PAPER_TEX, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    for (const d of DYN) if (t >= d.t0 && t < d.t1) d.draw(t, c);
    drawStylus(t, c);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.15);
    g.addColorStop(0, 'rgba(120,100,80,0)');
    g.addColorStop(1, 'rgba(120,100,80,0.10)');
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  /** 调试：第 k 段的缓冲里有什么 */
  const stats = (k) => {
    const pg = pages[k];
    const cnt = (a) => {
      let n = 0;
      let mx = 0;
      for (let i = 0; i < a.length; i += 7) {
        if (a[i]) n++;
        if (a[i] > mx) mx = a[i];
      }
      return [n, mx];
    };
    const g = cnt(GRAIN);
    return { marks: pg.marks.length, i0: pg.i0, tPrev: pg.tPrev, light: pg.buf && cnt(pg.buf.light), graph: pg.buf && cnt(pg.buf.graph), coral: pg.buf && cnt(pg.buf.coral), fill: pg.buf && cnt(pg.buf.fill), grain: g, BW, BH, first: pg.marks.slice(0, 3).map((m) => [m.kind, m.t0, m.d]) };
  };
  return { canvas, ready, render, pages, stats, get overlaps() { return overlaps; }, get rushed() { return rushed; }, get nibs() { return NIBS; }, cam, stylusAt, C };
}
