// 用尺规作角 · 开场讲解，平板速写版：分镜。《被叼走的量角器》
// 你是守塔人。邻岛的师弟送来一个角，要照着作一个一样的角；海鸥叼走了量角器，桌上只剩一把直尺、一个圆规。
// 片子分六块，每块讲完停下让学生做题（video.json 的 chapters、tasks）：
//   1 被叼走的量角器 → 选一选；2 把角搬过去（五步，一步一停）→ 点一点；3 为什么相等（三边分别相等，两个三角形重合）→ 选一选；
//   4 作一条平行线（照着 ∠1 作 ∠2，内错角相等，两直线平行）→ 选一选；
//   5 老守塔人的三弧法（复习题 9）→ 选一选；6 小结。
// 尺规作图要慢、要细：圆规落下来、张开、画弧、抬起来各是一段，弧一笔画圆；直尺先画出来、靠着画线、再擦掉。
// 凡是推一步的地方，纸面上写成推理的两行：∵ 一行（已知）、∴ 一行（右边小字是理由），讲解词也说成「因为…所以…，理由是…」。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。圆规是会动的工具：不走纸面的笔迹，
// 引擎画完纸面以后调它的 draw(t, c)（和 2.3 的光柱同一个办法）；弧本身是 kind: 'none' 的笔迹，没有触控笔跟着它。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000）。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, bez, rrect, ell } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const RAD = Math.PI / 180;
const kY = (k) => k * H; // 第 k 段在全片纸面上的纵坐标起点
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

timeline(script, timing);
const LINE = new Map(script.scenes.flatMap((sc) => sc.lines.map((ln) => [ln.id, ln])));
const SC = Object.fromEntries(script.scenes.map((sc) => [sc.id, sc.t0])); // 每一场开始的时刻，也就是翻到那一段纸的时刻
/** 全片里某句话说到某个词的时刻（秒） */
const at = (id, sub, nth = 0) => {
  const ln = LINE.get(id);
  let from = -1;
  for (let k = 0; k <= nth; k++) from = ln.text.indexOf(sub, from + 1);
  if (from < 0) throw new Error(`「${id}」里找不到「${sub}」`);
  return ln.t0 + ln.lead + Math.max(0, ln.dur - ln.lead - ln.tail) * ((from + sub.length * 0.55) / ln.text.length);
};
/** 某句话开始说、说完的时刻 */
const span = (id) => {
  const ln = LINE.get(id);
  const a = ln.t0 + ln.lead;
  return [a, a + ln.dur - ln.lead - ln.tail];
};

// 纸上的颜色：系统色（芥末黄垫在要紧的话下面，珊瑚色画强调的记号），其余是这一课自己的颜色
const C = { paper: '#f3eadb', graphite: '#43362e', light: '#a8998a', coral: '#dc6a4c', mustard: '#f1c04f' };
const COL = { sea: '#a9c4cf', rock: '#d9cbb8', hull: '#cbb8dc', sheet: '#efd58a', slip: '#fbf7ee', wood: '#b8793f' };
const CORAL = { layer: 'coral' };

/** 铅笔手写的字（Caveat） */
const tx = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, o);
/** 纸面上的中文（龙藏体） */
const zh = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, { f: 'ZH', cps: 2600, k: 0.82, ...o });
const ZH = { f: 'ZH' };
const width = (runs, size, o = {}) => textWidth(runs, size, o);
/** 以 xc 为中心写一行 */
const mid = (p, xc, y, size, runs, o = {}) => tx(p, xc - width(runs, size, o) / 2, y, size, runs, o);
/** 色块：垫在一块的下面，往右下错开一点 */
const wash = (p, x, y, w, h, col, o = {}) => p.blob(rrect(x, y, w, h, 6), col, { dx: 7, dy: 6, ang: -0.35, sp: 12, a: 0.72, d: 0.45, ...o });
/** 珊瑚色的一圈 */
const loopR = (p, x, y, w, h, r, o = {}) => p.loop(rrect(x, y, w, h, r, 4), { w: 2.6, d: 0.5, ...CORAL, ...o });
/** 这一段的笔排成一条队：上一串画完才开下一串。返回这一串画完的时刻 */
const queue = (p) => {
  let last = -1;
  return (t0, items, o = {}) => {
    const s = Math.max(t0, last + 0.04);
    last = p.seq(s, items, o);
    return last;
  };
};

// ---------- 几何：纸面上的角按数学的规矩算（y 向上是正的） ----------
/** 以 (cx, cy) 为中心、方向 a（度）、半径 r 的点（返回画面坐标，y 向下） */
const P = (cx, cy, a, r) => [cx + Math.cos(a * RAD) * r, cy - Math.sin(a * RAD) * r];
/** 从 a0 逆时针转到 a1 的一段弧上的点 */
const arcPts = (cx, cy, r, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => P(cx, cy, a0 + ((a1 - a0) * i) / n, r));
const arc = (p, cx, cy, r, a0, a1, o = {}) => p.pen(arcPts(cx, cy, r, a0, a1), { w: 2.2, ta: 0.1, tb: 0.1, ...o });
/** 一个点：小圈画实一点 */
const dot = (p, x, y, o = {}) => p.circle(x, y, 5, { w: 4, ...o });
/** 扇形：从 a0 逆时针转到 a1 的一块颜色 */
const wedge = (p, cx, cy, r, a0, a1, col, o = {}) => p.blob([[cx, cy], ...arcPts(cx, cy, r, a0, a1, 24)].reverse(), col, { dx: 0, dy: 0, sp: 10, ...o });
/** 平行的记号：在线上一点 (x, y)、朝着方向 a 的小箭头 */
const chev = (p, x, y, a, o = {}) => {
  const u = [Math.cos(a * RAD), -Math.sin(a * RAD)], n = [-u[1], u[0]];
  return p.pen([[x - u[0] * 16 + n[0] * 8, y - u[1] * 16 + n[1] * 8], [x, y], [x - u[0] * 16 - n[0] * 8, y - u[1] * 16 - n[1] * 8]], { w: 2.6, ta: 0.05, tb: 0.05, ...o });
};
/** 角的编号：c 是顶点，a 是平分线的方向，r 是离顶点多远；字的心落在那个点上 */
const num = (p, c, a, r, s, size = 36, o = {}) => mid(p, P(c[0], c[1], a, r)[0], P(c[0], c[1], a, r)[1] + size * 0.36, size, String(s), { cps: 1400, ...o });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者手画的符号（字体子集里没有的 ∠、∥、°、∵、∴、撇、△）
const ANG = Symbol('ang');
const PAR = Symbol('par');
const DEG = Symbol('deg');
const BEC = Symbol('bec');
const THR = Symbol('thr');
const PRI = Symbol('pri');
const TRI = Symbol('tri');
const isMark = (g) => [ANG, PAR, DEG, BEC, THR, PRI, TRI].includes(g);
/** 角的记号 ∠：顶点在左下，横着一条边，斜着一条边。x 是这一截的左端，y 是基线，s 是字号 */
const angSym = (p, x, y, s, o = {}) => [
  p.pen([[x + s * 0.06, y], [x + s * 0.78, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }),
  p.pen([[x + s * 0.06, y], [x + s * 0.56, y - s * 0.6]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }),
];
/** 平行的记号 ∥：两条往右斜的短线 */
const parSym = (p, x, y, s, o = {}) => [p.pen([[x + s * 0.16, y], [x + s * 0.36, y - s * 0.7]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o }), p.pen([[x + s * 0.4, y], [x + s * 0.6, y - s * 0.7]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o })];
/** 度的记号 °：一个小圈 */
const degSym = (p, x, y, s, o = {}) => p.circle(x + s * 0.18, y - s * 0.62, s * 0.075, { w: 2.4, ta: 0.1, tb: 0.1, ...o });
/** ∵ 和 ∴：三个点（画实）。坐标是相对字号的比例：x 往右，y 从基线往上 */
const three = (p, x, y, s, pts, o = {}) => pts.map(([u, v]) => p.circle(x + s * u, y - s * v, s * 0.105, { w: s * 0.12, wob: 0.2, d: 0.05, ...o }));
/** 因为的记号 ∵：上面两个点，下面一个 */
const becSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.2, 0.66], [0.46, 0.66], [0.33, 0.3]], o);
/** 所以的记号 ∴：上面一个点，下面两个 */
const thrSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.33, 0.66], [0.2, 0.3], [0.46, 0.3]], o);
/** 撇：跟在字母右上角的一小笔（O′ 的撇） */
const priSym = (p, x, y, s, o = {}) => p.pen([[x + s * 0.16, y - s * 0.7], [x + s * 0.26, y - s * 0.98]], { w: 2.6, ta: 0.1, tb: 0.1, d: 0.08, ...o });
/** 三角形的记号 △：一个小三角 */
const triSym = (p, x, y, s, o = {}) => p.pen([[x + s * 0.06, y], [x + s * 0.5, y - s * 0.62], [x + s * 0.94, y], [x + s * 0.06, y]], { w: 2.6, ta: 0.12, tb: 0.12, d: 0.18, ...o });
const mark = (g, p, x, y, s, o) => (g === ANG ? angSym(p, x, y, s, o) : g === PAR ? parSym(p, x, y, s, o) : g === DEG ? degSym(p, x, y, s, o) : g === BEC ? becSym(p, x, y, s, o) : g === THR ? thrSym(p, x, y, s, o) : g === PRI ? priSym(p, x, y, s, o) : g === TRI ? triSym(p, x, y, s, o) : tx(p, x, y, s, g, o));
const MARKW = { [ANG]: 0.9, [PAR]: 0.62, [DEG]: 0.32, [BEC]: 0.8, [THR]: 0.8, [PRI]: 0.32, [TRI]: 1.05 }; // 手画的符号在一行里占多宽（字号的几倍；∵ ∴ 含着和后面那个字之间的空）
/** 一行式子：算出每一截的起点和整行的宽度 */
const row = (x0, parts, size) => {
  let x = x0;
  const xs = parts.map((g) => {
    const s = x;
    x += isMark(g) ? size * MARKW[g] : width(g, size);
    return s;
  });
  return { xs, w: x - x0 };
};
/** 按排好的起点，把第 from 到第 to 截写出来 */
const write = (p, x0, y, size, parts, o = {}, from = 0, to = parts.length) => {
  const r = row(x0, parts, size);
  return parts.slice(from, to).map((g, i) => mark(g, p, r.xs[from + i], y, size, o));
};
/** 一行的正中在 xc */
const midRow = (p, xc, y, size, parts, o) => write(p, xc - row(0, parts, size).w / 2, y, size, parts, o);
/** ∠n */
const An = (n) => [ANG, String(n)];
/** 一行里中文那几截按 3200 写（推理的一行中文多，按 2600 写赶不上下一句的「∴」），其余的截照 write */
const writeRow = (p, x0, y, size, parts, o = {}) => {
  const r = row(x0, parts, size);
  return parts.map((g, i) => (Array.isArray(g) && g[1] === ZH ? zh(p, r.xs[i], y, size, g, o.layer ? { cps: 3200, layer: o.layer } : { cps: 3200 }) : mark(g, p, r.xs[i], y, size, o)));
};
/** 推理的一行：∵ 或 ∴ 开头（lead 是 BEC 或 THR）；why 是理由，小一号写在括号里，接在这一行的右边 */
const rline = (p, x0, y, size, lead, parts, why, o = {}) => {
  const head = [lead, ...parts];
  const out = writeRow(p, x0, y, size, head, o);
  if (why) out.push(zh(p, x0 + row(x0, head, size).w + size * 0.2, y, Math.round(size * 0.72), `（${why}）`, { cps: 3200, ...(o.layer ? { layer: o.layer } : {}) }));
  return out;
};
/** 带撇的名字：O′A′ → ['O', PRI, 'A', PRI] */
const nm = (s) => [...s].flatMap((ch) => (ch === '′' ? [PRI] : [ch]));
/** 一句混着字母的话拆成几截：汉字（连着标点、空格）走龙藏体，字母单个一截，撇是手画的 */
const runs = (s) =>
  s
    .split(/([A-Za-z0-9]′?)/)
    .filter((t) => t)
    .map((t) => (/^[A-Za-z0-9]′?$/.test(t) ? (t.length === 2 ? [t[0], PRI] : [t]) : [[t, ZH]]))
    .flat();
/** 以 (x, y) 为左下角写点名：x 是名字的左端，y 是基线 */
const lab = (p, x, y, parts, o = {}) => write(p, x, y, 36, parts, o);

// ---------- 夜里的海：灯塔、海鸥、图纸、量角器 ----------
/** 海面：水平线下面一块淡蓝，几道浪 */
const sea = (p, x0 = 60, x1 = 1220, y = 450, k = 1) => [
  p.blob([[x0, y], [x1, y], [x1, 502], [x0, 502]], COL.sea, { dx: 0, dy: 0, ang: 0, sp: 14, a: 0.42, d: 0.5 * k }),
  p.pen([[x0, y], [x1, y]], { layer: 'light', w: 2.2, d: 0.5 * k }),
  ...[[130, 482], [410, 494], [560, 472], [790, 486], [1080, 476], [1150, 492]].slice(0, k < 1 ? 4 : 6).map(([x, yy], i) => p.pen([[x, yy], [x + 18, yy - 7], [x + 36, yy], [x + 54, yy - 7], [x + 72, yy]], { layer: 'light', w: 2, d: (0.18 + (i % 3) * 0.04) * k })),
];
/** 灯塔：塔底在 (x, base)，灯室的灯在 (x, lampY)。返回画它的那几笔 */
const lighthouse = (p, x, base, lampY, o = {}) => {
  const D = (v) => v * (o.k ?? 1); // 各笔的时长：赶时间的那几段整体加快
  const roomB = lampY + 23, roomT = lampY - 23, towerT = roomB + 4, hgt = base - towerT;
  const hw = (y) => 19 + 15 * ((y - towerT) / hgt); // 塔身在 y 处的半宽（上窄下宽）
  const band = (y0, y1) => [[x - hw(y0), y0], [x + hw(y0), y0], [x + hw(y1), y1], [x - hw(y1), y1]];
  return [
    p.blob([[x - 72, base], [x + 72, base], [x + 88, base + 28], [x - 88, base + 28]], COL.rock, { dx: 0, dy: 0, ang: 0, a: 0.6, d: D(0.3) }),
    p.pen([[x - 88, base + 28], [x - 72, base], [x + 72, base], [x + 88, base + 28]], { w: 2.2, d: D(0.4) }),
    p.pen([[x - hw(base), base], [x - hw(towerT), towerT], [x + hw(towerT), towerT], [x + hw(base), base], [x - hw(base), base]], { w: 2.8, d: D(0.9) }),
    p.blob(band(towerT + 37, towerT + 69), C.coral, { dx: 0, dy: 0, ang: 0, a: 0.7, d: D(0.2) }),
    p.blob(band(towerT + 112, towerT + 144), C.coral, { dx: 0, dy: 0, ang: 0, a: 0.7, d: D(0.2) }),
    p.box(x - 30, roomB, 60, 12, 3, { w: 2.4, d: D(0.3) }),
    p.box(x - 18, roomT, 36, 46, 3, { w: 2.4, d: D(0.3) }),
    p.pen([[x - 24, roomT], [x, roomT - 32], [x + 24, roomT]], { w: 2.6, d: D(0.3) }),
    p.box(x - 8, base - 36, 16, 36, 6, { w: 2.2, d: D(0.25) }),
  ];
};
const lampGlow = (p, x, y, o = {}) => p.circle(x, y, 12, { w: 2.2, d: 0.2, ...o });
/** 海鸥：朝右站着，(x, y) 是脚 */
const gull = (p, x, y, s = 1, o = {}) => [
  p.pen(ell(x, y - 14 * s, 24 * s, 13 * s, 0, 0, Math.PI * 2, 40), { w: 2.4, d: 0.35, ...o }),
  p.pen([[x - 22 * s, y - 18 * s], [x - 34 * s, y - 10 * s], [x - 20 * s, y - 9 * s]], { w: 2.2, d: 0.12, ...o }),
  p.pen(bez([x - 10 * s, y - 16 * s], [x - 4 * s, y - 30 * s], [x + 10 * s, y - 28 * s], [x + 12 * s, y - 14 * s]), { w: 2.2, d: 0.3, ...o }),
  p.circle(x + 24 * s, y - 30 * s, 9 * s, { w: 2.4, d: 0.3, ...o }),
  p.pen([[x + 32 * s, y - 32 * s], [x + 45 * s, y - 27 * s], [x + 32 * s, y - 24 * s]], { ...CORAL, w: 2.4, d: 0.12, ...o }),
  p.circle(x + 26 * s, y - 32 * s, 2, { w: 3.4, d: 0.08, ...o }),
  p.pen([[x - 4 * s, y - 3 * s], [x - 4 * s, y]], { w: 2, d: 0.06, ...o }),
  p.pen([[x + 5 * s, y - 3 * s], [x + 5 * s, y]], { w: 2, d: 0.06, ...o }),
];
/** 飞着的海鸥：朝右上飞，翅膀一张一收，(x, y) 是身子的中心。叼着的东西另画 */
const gullFly = (p, x, y, s = 1, o = {}) => [
  p.pen(ell(x, y, 26 * s, 11 * s, -0.35, 0, Math.PI * 2, 40), { w: 2.4, d: 0.35, ...o }),
  p.pen(bez([x - 8 * s, y - 4 * s], [x - 22 * s, y - 44 * s], [x + 14 * s, y - 46 * s], [x + 16 * s, y - 20 * s]), { w: 2.4, d: 0.35, ...o }),
  p.pen(bez([x - 6 * s, y + 4 * s], [x - 16 * s, y + 22 * s], [x + 6 * s, y + 24 * s], [x + 12 * s, y + 10 * s]), { w: 2.2, d: 0.3, ...o }),
  p.pen([[x - 24 * s, y - 4 * s], [x - 40 * s, y - 10 * s], [x - 38 * s, y + 4 * s]], { w: 2.2, d: 0.15, ...o }),
  p.circle(x + 24 * s, y - 8 * s, 8 * s, { w: 2.4, d: 0.3, ...o }),
  p.pen([[x + 31 * s, y - 10 * s], [x + 46 * s, y - 4 * s], [x + 31 * s, y - 2 * s]], { ...CORAL, w: 2.4, d: 0.12, ...o }),
  p.circle(x + 26 * s, y - 10 * s, 2, { w: 3.4, d: 0.08, ...o }),
];
/** 师弟的图纸：圆角框、一张更白的纸、左上角一小块珊瑚色的签 */
const slip = (p, x, y, w, h) => [
  p.blob(rrect(x + 4, y + 4, w - 8, h - 8, 8), COL.slip, { dx: 0, dy: 0, ang: 0, sp: 16, a: 0.75, d: 0.35 }),
  p.box(x, y, w, h, 8, { w: 2.4, d: 0.7 }),
  p.blob(rrect(x + 22, y - 18, 196, 36, 6), C.coral, { dx: 2, dy: 2, ang: 0, a: 0.75, d: 0.25 }),
];
/** 量角器：半圆盘，直边朝下，一道内圈的弧、几个刻度 */
const protractor = (p, cx, cy, r, o = {}) => [
  p.blob([...arcPts(cx, cy, r, 0, 180, 30), [cx - r, cy]], COL.sheet, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.5, d: 0.3 }),
  p.pen([...arcPts(cx, cy, r, 0, 180, 30), [cx - r, cy]], { w: 2.6, d: 0.9, ...o }),
  p.pen(arcPts(cx, cy, r * 0.55, 20, 160, 16), { layer: 'light', w: 1.6, d: 0.4, ...o }),
  p.circle(cx, cy - r * 0.1, 5, { w: 2.4, d: 0.1, ...o }),
  ...[30, 60, 90, 120, 150].map((a) => p.pen([P(cx, cy, a, r), P(cx, cy, a, r * 0.84)], { layer: 'light', w: 1.6, d: 0.05, ...o })),
];

// ---------- 圆规和直尺：作图的工具 ----------
// 圆规一条脚的长（纸面像素）。两脚张开最多是 2×LEG：三弧法的弧半径 291，所以 LEG 至少 146；取 155，开口 110 画弧时铰链不至于顶到标题
const LEG = 155;
const HOVER = 0.7, SETTLE = 0.7, OPEN = 1.0, LIFT = 0.7; // 圆规落下来、张开、抬起来各一段（秒）
/** 铰链在哪：针尖 c、铅笔尖 q（画面坐标），铰链在「针尖看铅笔尖」的方向再偏 β 的一侧（side +1 顺时针、−1 逆时针） */
const hingeOf = (c, q, side) => {
  const d = Math.hypot(q[0] - c[0], q[1] - c[1]);
  const a = Math.atan2(q[1] - c[1], q[0] - c[0]) + side * Math.acos(Math.min(1, d / (2 * LEG)));
  return [c[0] + Math.cos(a) * LEG, c[1] + Math.sin(a) * LEG];
};
/** 一条弧该让铰链在哪一侧：画到一半时铰链朝上（y 小）的那一侧 */
const sideFor = (c, r, a0, a1) => {
  const q = P(c[0], c[1], (a0 + a1) / 2, r);
  return hingeOf(c, q, 1)[1] < hingeOf(c, q, -1)[1] ? 1 : -1;
};
let SK_CTX = null;
/** 一次圆规动作。phases 是几段 { d, pose(u) → { c 针尖, q 铅笔尖, a 透明度 } }；d 是排进队伍的时长（前几段，后面的弧和抬起各是单独一项），t1 到整个动作画完 */
const compass = (p, phases, o = {}) => {
  const total = phases.reduce((s, x) => s + x.d, 0);
  const first = phases[0].pose(0);
  const side = o.side ?? 1;
  return {
    kind: 'burst',
    d: o.lead ?? total,
    t0: 0,
    y0: p.page.y0, // 这一段纸面在全片纸面上的纵坐标起点
    wx: [first.c[0], first.c[1] + p.page.y0],
    apply() {},
    get t1() {
      return this.t0 + total;
    },
    draw(t, c) {
      let tau = t - this.t0, ph = null, u = 1;
      for (const x of phases) {
        if (tau < x.d) {
          ph = x;
          u = Math.max(0, tau / x.d);
          break;
        }
        tau -= x.d;
      }
      if (!ph) return;
      const st = ph.pose(u);
      if (!st || st.a <= 0.01) return;
      const g = SK_CTX || (SK_CTX = document.getElementById('sk').getContext('2d'));
      // 纸面坐标换到画面上（和引擎的 toScreen 是同一个式子）
      const y0 = this.y0;
      const pt = (q) => {
        const dx = (q[0] - c.x) * c.z, dy = (q[1] + y0 - c.y) * c.z, cs = Math.cos(c.r), sn = Math.sin(c.r);
        return [W / 2 + dx * cs - dy * sn, H / 2 + dx * sn + dy * cs];
      };
      const sd = st.side ?? side;
      const hp = hingeOf(st.c, st.q, sd);
      const N = pt(st.c), Q = pt(st.q), Hh = pt(hp), up = pt([hp[0], hp[1] - 30]);
      const z = c.z;
      g.save();
      g.globalAlpha = st.a;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      // 针那一脚细，铅笔那一脚是木头色、粗，头上一点是笔芯；铰链一个小圆，把手朝上
      g.strokeStyle = 'rgba(67,54,46,0.9)';
      g.lineWidth = 3 * z;
      g.beginPath();
      g.moveTo(Hh[0], Hh[1]);
      g.lineTo(N[0], N[1]);
      g.stroke();
      const w = [Hh[0] + (Q[0] - Hh[0]) * 0.92, Hh[1] + (Q[1] - Hh[1]) * 0.92];
      g.strokeStyle = COL.wood;
      g.lineWidth = 7 * z;
      g.beginPath();
      g.moveTo(Hh[0], Hh[1]);
      g.lineTo(w[0], w[1]);
      g.stroke();
      g.strokeStyle = 'rgba(67,54,46,0.95)';
      g.lineWidth = 3 * z;
      g.beginPath();
      g.moveTo(w[0], w[1]);
      g.lineTo(Q[0], Q[1]);
      g.stroke();
      g.lineWidth = 4 * z;
      g.beginPath();
      g.moveTo(Hh[0], Hh[1]);
      g.lineTo(up[0], up[1]);
      g.stroke();
      g.fillStyle = C.paper;
      g.lineWidth = 2.2 * z;
      g.beginPath();
      g.arc(Hh[0], Hh[1], 7 * z, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(67,54,46,0.9)';
      g.beginPath();
      g.arc(up[0], up[1], 5 * z, 0, Math.PI * 2);
      g.fill();
      g.restore();
    },
  };
};
/** 排在队伍末尾的空项：只占时间（圆规抬起那一段），什么都不画 */
const idle = (p, d, at) => ({ kind: 'burst', d, t0: 0, t1: 0, wx: [at[0], at[1] + p.page.y0], apply() {}, draw() {} });
/** 画一条弧：圆规从 t0 落下来、[张开]，到 tSweep 开始慢慢画（sweep 秒），再抬起来。
 *  弧本身是 kind: 'none' 的笔迹（铅笔头和它同步走）。open0 是落下来时开口是半径的几倍（1 就是开口不变）。
 *  落下来、张开几段按 tSweep − t0 剩下的时间放慢（每段最短 0.5 秒），所以讲解词说得慢、圆规就落得慢 */
const compassArc = (p, c, r, a0, a1, o) => {
  const side = sideFor(c, r, a0, a1);
  const sweep = o.sweep ?? 3.2, open0 = o.open0 ?? 1, t0 = o.t0, tSweep = o.tSweep;
  const lift = (q, k) => [q[0], q[1] - 44 * k];
  const q0 = P(c[0], c[1], a0, r), qs = open0 < 1 ? P(c[0], c[1], a0, r * open0) : q0;
  const w = [0.7, 0.7, open0 < 1 ? 1.0 : 0]; // 落下来、落定、张开各占几份
  const pre = Math.max(tSweep - t0, (open0 < 1 ? 2.4 : 1.4));
  const dH = (pre * w[0]) / (w[0] + w[1] + w[2]), dS = (pre * w[1]) / (w[0] + w[1] + w[2]), dO = pre - dH - dS;
  const phases = [
    { d: dH, pose: (u) => ({ c: lift(c, 1), q: lift(qs, 1), a: u, side }) },
    { d: dS, pose: (u) => ({ c: lift(c, 1 - eio(u)), q: lift(qs, 1 - eio(u)), a: 1, side }) },
  ];
  if (open0 < 1) phases.push({ d: dO, pose: (u) => ({ c, q: P(c[0], c[1], a0, r * (open0 + (1 - open0) * eio(u))), a: 1, side }) });
  phases.push({ d: sweep, pose: (u) => ({ c, q: P(c[0], c[1], a0 + (a1 - a0) * u, r), a: 1, side }) });
  phases.push({ d: LIFT, pose: (u) => ({ c: lift(c, eio(u)), q: lift(P(c[0], c[1], a1, r), eio(u)), a: 1 - eio(u), side }) });
  const lead = phases.slice(0, open0 < 1 ? 3 : 2).reduce((s, x) => s + x.d, 0);
  const arcPen = p.pen(arcPts(c[0], c[1], r, a0, a1, 24), { kind: 'none', w: 2.4, ta: 0.03, tb: 0.03, wob: 0.35, d: sweep });
  return { items: [compass(p, phases, { lead, side }), arcPen, idle(p, LIFT, c)], t0, tSweep, sweep, lead, end: t0 + lead + sweep + LIFT, /** 弧画到方向 a 的时刻 */ at: (a) => t0 + lead + sweep * ((a - a0) / (a1 - a0)) };
};
/** 量一条线段：从 t0 起针尖落在 c、笔尖落到 q（开口从小张到 |cq|）、抬起来。约 3.5 秒 */
const compassMeasure = (p, c, q, o = {}) => {
  const t0 = o.t0;
  const d = Math.hypot(q[0] - c[0], q[1] - c[1]), a = Math.atan2(q[1] - c[1], q[0] - c[0]);
  const lift = (z, k) => [z[0], z[1] - 44 * k];
  const side = hingeOf(c, q, 1)[1] < hingeOf(c, q, -1)[1] ? 1 : -1; // 铰链朝上的一侧
  const q1 = [c[0] + Math.cos(a) * 22, c[1] + Math.sin(a) * 22];
  const along = (k) => [c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k];
  const phases = [
    { d: HOVER, pose: (u) => ({ c: lift(c, 1), q: lift(q1, 1), a: u, side }) },
    { d: SETTLE, pose: (u) => ({ c: lift(c, 1 - eio(u)), q: lift(q1, 1 - eio(u)), a: 1, side }) },
    { d: OPEN * 1.4, pose: (u) => ({ c, q: along(22 + (d - 22) * eio(u)), a: 1, side }) },
    { d: LIFT, pose: (u) => ({ c: lift(c, eio(u)), q: lift(q, eio(u)), a: 1 - eio(u), side }) },
  ];
  const total = phases.reduce((s, x) => s + x.d, 0);
  return { items: [compass(p, phases, { side })], t0, end: t0 + total };
};
/** 多边形的每条边每隔 step 像素补一个点（笔迹走样条，点少了角会被抹圆） */
const dens = (pts, step = 14) => pts.flatMap((a, i) => {
  const b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});
/** 直尺：浅色的尺身画出来，靠着它画线，再把尺身擦掉。尺在 from→to 这条线的哪一侧由 side 定（+1 数学坐标逆时针一侧，y 向上） */
const ruler = (p, from, to, side = 1, o = {}) => {
  const a = Math.atan2(-(to[1] - from[1]), to[0] - from[0]) / RAD, len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const u = [Math.cos(a * RAD), -Math.sin(a * RAD)], n = [Math.cos((a + 90 * side) * RAD), -Math.sin((a + 90 * side) * RAD)];
  const at2 = (s, t) => [from[0] + u[0] * s + n[0] * t, from[1] + u[1] * s + n[1] * t];
  // 尺身的四个角之间要补点：只给四个角，笔迹会被样条抹成一个椭圆
  const body = dens([at2(-24, 5), at2(len + 24, 5), at2(len + 24, 46), at2(-24, 46)], 12);
  const ticks = Array.from({ length: Math.floor(len / 40) + 1 }, (_, i) => i * 40).map((s, i) => p.pen([at2(s, 5), at2(s, i % 5 === 0 ? 22 : 14)], { layer: 'light', w: 1.6, d: 0.04 })); // 每 5 格一根长刻度
  const draw = [p.blob(body, COL.sheet, { dx: 0, dy: 0, ang: 0, sp: 12, a: 0.35, d: 0.4 }), p.loop(body, { layer: 'light', w: 2.2, d: 0.8, smooth: true }), ...ticks];
  const erase = p.erase([at2(-28, 2), at2(len + 28, 2), at2(len + 28, 50), at2(-28, 50)]);
  return { draw, erase, line: p.pen([from, to], { w: 3, ta: 0.02, tb: 0.02, d: o.d ?? 1.6 }) };
};
/** 画在纸上的圆规（一幅小图，不会动）：铅笔那一脚用珊瑚色（纸面没有木头色的图层） */
const compassSketch = (p, c, q, side = 0, o = {}) => {
  const k = o.k ?? 1; // 脚长是 LEG 的几倍（小图缩一点）
  const hingeK = (sd) => {
    const d = Math.hypot(q[0] - c[0], q[1] - c[1]), a = Math.atan2(q[1] - c[1], q[0] - c[0]) + sd * Math.acos(Math.min(1, d / (2 * LEG * k)));
    return [c[0] + Math.cos(a) * LEG * k, c[1] + Math.sin(a) * LEG * k];
  };
  if (!side) side = hingeK(1)[1] < hingeK(-1)[1] ? 1 : -1;
  const Hh = hingeK(side), up = [Hh[0], Hh[1] - 42 * k];
  const w = [Hh[0] + (q[0] - Hh[0]) * 0.9, Hh[1] + (q[1] - Hh[1]) * 0.9];
  return [p.pen([Hh, c], { w: 2.6, d: 0.3, ...o }), p.pen([Hh, w], { layer: 'coral', w: 5, d: 0.3 }), p.pen([w, q], { w: 2.6, d: 0.1, ...o }), p.pen([Hh, up], { w: 3, d: 0.15, ...o }), p.circle(Hh[0], Hh[1], 7, { w: 2.2, d: 0.12, ...o }), p.circle(up[0], up[1], 5, { w: 3, d: 0.08, ...o })];
};

// ---------- 作一个角等于已知角的图（第 2、3、4 段共用） ----------
const O = [230, 470], TH = 50, LA = 230, R1 = 110; // 原来的角 ∠AOB：OA 水平、OB 和 OA 成 50°；作图的弧半径 110
const A = P(O[0], O[1], 0, LA), B = P(O[0], O[1], TH, LA), C1 = P(O[0], O[1], 0, R1), D1 = P(O[0], O[1], TH, R1);
const O2 = [700, 470], A2 = P(O2[0], O2[1], 0, LA), C2 = P(O2[0], O2[1], 0, R1), D2 = P(O2[0], O2[1], TH, R1), B2 = P(O2[0], O2[1], TH, LA);
const CD = Math.hypot(C1[0] - D1[0], C1[1] - D1[1]); // 93：量出来、搬过去的那条线段
const angC2 = Math.atan2(-(D2[1] - C2[1]), D2[0] - C2[0]) / RAD; // C′ 看 D′ 的方向（数学的度数）：115°
/** 点名的位置（名字的左端、基线） */
const LABS = { O: [O[0] - 14, O[1] + 36], A: [A[0] - 8, A[1] + 36], B: [B[0] - 24, B[1] - 10], C: [C1[0] - 10, C1[1] + 36], D: [D1[0] - 50, D1[1] - 4], O2: [O2[0] - 12, O2[1] + 36], A2: [A2[0] - 8, A2[1] + 36], C2: [C2[0] - 10, C2[1] + 36], D2: [D2[0] - 42, D2[1] - 6], B2: [B2[0] - 20, B2[1] - 14] };
const NAME = { O2: 'O′', A2: 'A′', B2: 'B′', C2: 'C′', D2: 'D′' };
/** 原来的角 ∠AOB：两边和点名 */
const figOld = (p, fast) => [p.pen([O, A], { w: 3, d: fast ? 0.35 : 0.9 }), p.pen([O, B], { w: 3, d: fast ? 0.35 : 0.9 }), ...['O', 'A', 'B'].map((k) => lab(p, ...LABS[k], [k], { cps: fast ? 3200 : 1800 }))];
/** 第 2 步的弧和 C、D */
const figArc1 = (p, fast) => [arc(p, O[0], O[1], R1, -12, TH + 12, { w: 2.4, d: fast ? 0.4 : 3.2 }), dot(p, C1[0], C1[1], { d: 0.08 }), dot(p, D1[0], D1[1], { d: 0.08 }), lab(p, ...LABS.C, ['C']), lab(p, ...LABS.D, ['D'])];
/** 新角的底边 O′A′ 和点名 */
const figRay1 = (p, fast) => [p.pen([O2, A2], { w: 3, d: fast ? 0.35 : 1.6, ta: 0.02, tb: 0.02 }), lab(p, ...LABS.O2, nm('O′')), lab(p, ...LABS.A2, nm('A′'))];
const STEPS = ['画射线 O′A′', '以 O 为圆心画弧', '以 O′ 为圆心画弧', '量 CD，以 C′ 为圆心画弧', '画射线 O′B′'];
/** 右边一列的作法：第 i 步写成一行（序号是铅笔字，后面是混着字母的一句） */
const stepRow = (p, i, y, o = {}) => [tx(p, 960, y, 28, `${i + 1}`, { cps: 1400, ...o }), ...write(p, 990, y, 26, runs(STEPS[i]), { cps: o.fast ? 3200 : 1800, k: 0.82 })]; // 第 4 步最长，写到 1250 为止，别贴右边

const PAGES = [
  // 1 夜里：课题；海、灯塔、桌面；师弟的图纸（一个角）；量角器；海鸥叼走量角器；桌上只剩直尺和圆规
  {
    build(p) {
      const q = queue(p);
      const LX = 300, BASE = 450, LAMPY = 218;
      const title = '用尺规作角';
      const TW = width(title, 56, ZH);
      const SX = 640, SY = 150, SW = 460, SH = 240, so = [710, 335], SR = 140; // 图纸和图纸上那个角 ∠AOB（和后面作图用的角一样：OA 水平、50°）
      const PT = [940, 560, 44]; // 量角器：圆心、半径（直边朝下，整个摆在桌面上，叼走以后只需补一块桌面色）
      q(0.3, [zh(p, 84, 86, 56, title, { cps: 1300 })], { until: 1.8 });
      q(1.9, [p.pen([[84, 98], [84 + TW, 97]], { ...CORAL, w: 3.2, d: 0.25 }), zh(p, 84 + TW + 40, 86, 44, '被叼走的量角器', { ...CORAL, cps: 2200 })], { gap: 0.04, until: at('l00', '今晚轮到你守塔') + 1.0 });
      // 海、桌面（守塔人坐在桌前，桌沿在画面最下面一条）
      q(at('l00', '今晚轮到你守塔') + 1.0, [...sea(p, 60, 1220, BASE), p.blob([[60, 506], [1220, 506], [1220, 566], [60, 566]], COL.wood, { dx: 0, dy: 0, ang: 0, sp: 14, a: 0.26, d: 0.4 }), p.pen([[60, 506], [1220, 506]], { layer: 'light', w: 2, d: 0.4 })], { gap: 0.03, until: at('l00', '新灯塔的灯架') - 0.2 });
      // 师弟的图纸，上面画着 ∠AOB
      q(at('l00', '送来一张图') - 0.1, [...slip(p, SX, SY, SW, SH), zh(p, SX + 40, SY + 8, 26, '师弟的图纸')], { gap: 0.03, until: at('l01', '图上画着') + 0.5 });
      q(at('l00', '这座塔') - 0.1, [...lighthouse(p, LX, BASE, LAMPY, { k: 0.6 }), lampGlow(p, LX, LAMPY, { d: 0.15 })], { gap: 0.02, until: at('l00', '同一个角') + 1.5 }); // 「这座塔」说到才画灯塔
      q(at('l00', '新灯塔的灯架') - 0.1, [p.pen([so, P(so[0], so[1], 0, SR)], { w: 3, d: 0.6 }), p.pen([so, P(so[0], so[1], TH, SR)], { w: 3, d: 0.6 }), lab(p, so[0] - 14, so[1] + 30, ['O']), lab(p, P(so[0], so[1], 0, SR)[0] - 6, so[1] + 30, ['A']), lab(p, P(so[0], so[1], TH, SR)[0] - 14, P(so[0], so[1], TH, SR)[1] - 10, ['B'])], { gap: 0.03, until: at('l01', '∠AOB') - 0.2 });
      q(at('l01', '∠AOB') - 0.1, [arc(p, so[0], so[1], 40, 0, TH, { w: 2.2, d: 0.35 }), midRow(p, P(so[0], so[1], TH / 2, 72)[0], P(so[0], so[1], TH / 2, 72)[1] + 10, 28, [ANG, 'AOB'])], { gap: 0.04, until: at('l01', '量出它是多少度') - 0.2 });
      // 伸手去拿桌上的量角器
      q(at('l01', '量出它是多少度') - 0.1, protractor(p, ...PT), { gap: 0.02, until: at('l02', '海鸥一声怪叫') - 0.3 });
      // 海鸥从右边飞过来，叼起量角器飞走
      // 擦掉量角器，再把那一块桌面色补回来（不然留着一块发白的方）
      const EX = PT[0] - PT[2] - 6, EY = PT[1] - PT[2] - 6, EW = 2 * PT[2] + 12, EH = PT[2] + 10;
      q(at('l02', '海鸥一声怪叫') - 0.1, [p.erase(rect(EX, EY, EW, EH)), p.blob(rect(EX, EY + 2, EW, EH - 2), COL.wood, { dx: 0, dy: 0, ang: 0, sp: 14, a: 0.26, d: 0.1 })], { gap: 0.02, until: at('l02', '叼起量角器') - 0.1 });
      q(at('l02', '叼起量角器') - 0.1, [...gullFly(p, 1150, 300, 1), ...protractor(p, 1200, 290, 24), p.pen([[1080, 292], [1108, 298]], { layer: 'light', w: 2, d: 0.08 }), p.pen([[1086, 322], [1114, 326]], { layer: 'light', w: 2, d: 0.08 }), mid(p, 1244, 240, 60, '!', { ...CORAL, cps: 900 })], { gap: 0.03, until: at('l02', '桌上只剩') - 0.2 });
      // 桌上只剩一把直尺、一个圆规
      q(at('l02', '桌上只剩') - 0.1, [p.blob(rrect(470, 524, 330, 36, 4), COL.sheet, { dx: 0, dy: 0, ang: 0, a: 0.55, d: 0.3 }), p.loop(rrect(470, 524, 330, 36, 4), { w: 2.2, d: 0.7 }), ...Array.from({ length: 9 }, (_, i) => 490 + i * 36).map((x, i) => p.pen([[x, 526], [x, i % 5 === 0 ? 548 : 538]], { layer: 'light', w: 1.6, d: 0.04 })), zh(p, 812, 550, 24, '直尺')], { gap: 0.02, until: at('l02', '一个圆规') - 0.15 });
      q(at('l02', '一个圆规') - 0.1, [...compassSketch(p, [1150, 556], [1224, 520], 0, { k: 0.75 }), zh(p, 1040, 550, 24, '圆规')], { gap: 0.02, until: at('l03', '怎么把一个角') - 0.2 });
      q(at('l03', '怎么把一个角') - 0.1, [mid(p, 560, 330, 64, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l03')[1] + 0.3 });
    },
  },
  // 2 第 1、2 步：画射线 O′A′（直尺）；圆规针尖落在 O 上，张开，慢慢画弧，交出 C、D
  {
    build(p) {
      const q = queue(p);
      q(SC.copy1 + 0.3, [zh(p, 84, 72, 36, '作一个角等于已知角', { cps: 1600 })], { until: at('l04', '不用量角器') - 0.2 });
      q(at('l04', '不用量角器') - 0.1, figOld(p, false), { gap: 0.04, until: at('l04', '第一步') - 0.1 });
      q(at('l04', '第一步') - 0.1, stepRow(p, 0, 150), { gap: 0.02, until: at('l04', '射线 O′A′') - 1.3 });
      // 直尺放上、画线、尺子擦掉
      const r1 = ruler(p, [O2[0] - 10, O2[1]], [A2[0] + 20, A2[1]], 1);
      q(at('l04', '第一步') + 0.9, r1.draw, { gap: 0.02, until: at('l04', '射线 O′A′') - 0.1 });
      q(at('l04', '射线 O′A′') - 0.1, [r1.line, r1.erase, ...figRay1(p, false).slice(1)], { gap: 0.04, until: at('l05', '第二步') - 0.2 });
      // 第 2 步：针尖落在 O 上，张开到适当长；说到「慢慢画」才开始画弧（4 秒），说完这句弧才画完
      q(at('l05', '第二步') - 0.1, stepRow(p, 1, 190), { gap: 0.02, until: at('l05', '针尖落在 O 上') - 0.2 });
      const a1 = compassArc(p, O, R1, -12, TH + 12, { t0: at('l05', '针尖落在 O 上') - 0.1, tSweep: at('l06', '慢慢画') - 0.1, sweep: 4.0, open0: 0.3 });
      q(a1.t0, a1.items, { gap: 0, until: a1.end + 0.1 });
      q(Math.max(at('l06', 'OA 上的 C') - 0.1, a1.end + 0.1), [dot(p, C1[0], C1[1], { d: 0.08 }), lab(p, ...LABS.C, ['C'])], { gap: 0.03, until: at('l06', 'OB 上的 D') - 0.2 });
      q(Math.max(at('l06', 'OB 上的 D') - 0.1, a1.end + 0.6), [dot(p, D1[0], D1[1], { d: 0.08 }), lab(p, ...LABS.D, ['D'])], { gap: 0.03, until: at('l07', '藏在这段弧上') - 0.3 });
      q(at('l07', '藏在这段弧上') - 0.1, [wedge(p, O[0], O[1], 62, 0, TH, C.mustard, { a: 0.45, d: 0.3 }), arc(p, O[0], O[1], R1, -12, TH + 12, { ...CORAL, w: 3.2, d: 0.9 }), wash(p, 74, 120, 520, 46, C.mustard, { a: 0.6 }), ...write(p, 84, 154, 28, runs('角的大小，就藏在这段弧上。'), { cps: 2200, k: 0.82 })], { gap: 0.05, until: span('l07')[1] + 0.3 });
    },
  },
  // 3 第 3、4、5 步：开口不变，针尖落到 O′ 上画弧交出 C′；量 CD，针尖移到 C′ 画弧交出 D′；画射线 O′B′；回头看第三步
  {
    build(p) {
      const q = queue(p);
      q(SC.copy2 + 0.15, [...figOld(p, true), ...figArc1(p, true), ...figRay1(p, true), stepRow(p, 0, 150, { fast: true }), stepRow(p, 1, 190, { fast: true })], { gap: 0.015, until: at('l08', '针尖落到 O′ 上') - 0.2 });
      const a2 = compassArc(p, O2, R1, -12, TH + 12, { t0: at('l08', '针尖落到 O′ 上') - 0.1, tSweep: at('l08', '画一条弧') - 0.1, sweep: 3.4 });
      q(a2.t0, a2.items, { gap: 0, until: a2.end + 0.1 });
      q(Math.max(at('l08', '于 C′') - 0.1, a2.end + 0.1), [dot(p, C2[0], C2[1], { d: 0.08 }), lab(p, ...LABS.C2, nm('C′'))], { gap: 0.03, until: at('l09', '先量') - 0.1 });
      q(at('l09', '先量') - 0.6, stepRow(p, 2, 230), { gap: 0.02, until: at('l09', '先量') - 0.05 }); // 第 3 步那一行，弧画完再写
      q(at('l09', '先量') - 0.1, stepRow(p, 3, 270), { gap: 0.02, until: at('l09', '针尖落在 C') - 0.1 });
      const m1 = compassMeasure(p, C1, D1, { t0: at('l09', '针尖落在 C') - 0.1 });
      q(m1.t0, m1.items, { gap: 0, until: m1.end + 0.1 });
      const a3 = compassArc(p, C2, CD, angC2 + 25, angC2 - 25, { t0: Math.max(at('l10', '针尖移到 C′') - 0.1, m1.end + 0.1), tSweep: at('l10', '开口不变画弧') - 0.1, sweep: 2.8 });
      q(a3.t0, a3.items, { gap: 0, until: a3.end + 0.1 });
      q(Math.max(at('l10', '于 D′') - 0.1, a3.end + 0.1), [dot(p, D2[0], D2[1], { d: 0.08 }), lab(p, ...LABS.D2, nm('D′'))], { gap: 0.03, until: at('l11', '第五步') - 0.1 });
      q(at('l11', '第五步') - 0.1, stepRow(p, 4, 310), { gap: 0.02, until: at('l11', '画射线 O′B′') - 1.3 });
      const r2 = ruler(p, O2, B2, 1);
      q(at('l11', '第五步') + 0.9, r2.draw, { gap: 0.02, until: at('l11', '画射线 O′B′') + 0.6 });
      q(at('l11', '画射线 O′B′') + 0.6, [r2.line, r2.erase, lab(p, ...LABS.B2, nm('B′'))], { gap: 0.04, until: at('l11', '就是所作的角') - 0.2 });
      q(at('l11', '就是所作的角') - 0.1, [arc(p, O2[0], O2[1], 44, 0, TH, { w: 2.2, d: 0.35 }), write(p, 842, 400, 32, [ANG, 'A', PRI, 'O', PRI, 'B', PRI])], { gap: 0.04, until: at('l11', '它和 ∠AOB 相等') - 0.2 }); // 角的名写在角里面、两条弧的右上方（顶点和弧之间太挤；B′ 右边会压到步骤列表）
      q(at('l11', '它和 ∠AOB 相等') - 0.1, [wash(p, 420, 112, 440, 54, C.mustard, { a: 0.7 }), ...midRow(p, 640, 152, 36, [ANG, 'A', PRI, 'O', PRI, 'B', PRI, ' = ', ANG, 'AOB'])], { gap: 0.05, until: span('l11')[1] + 0.3 });
      q(at('l12', '轮到你了') - 0.1, [mid(p, 585, 250, 64, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l12')[1] + 0.3 });
    },
  },
  // 4 为什么相等：图重画一遍（画大一点，两个角靠近些），连出 CD、C′D′，两个三角形涂色；右边一列推理
  {
    build(p) {
      const q = queue(p);
      // 这一段自己的图：角还是 50°，弧的半径放大到 125，两个角靠近（右边要留给推理）
      const o = [160, 500], o2 = [560, 500], RA = 210, RR = 125;
      const a = P(o[0], o[1], 0, RA), b = P(o[0], o[1], TH, RA), a2 = P(o2[0], o2[1], 0, RA), b2 = P(o2[0], o2[1], TH, RA);
      const c1 = P(o[0], o[1], 0, RR), d1 = P(o[0], o[1], TH, RR), c2 = P(o2[0], o2[1], 0, RR);
      const cd = Math.hypot(c1[0] - d1[0], c1[1] - d1[1]), d2 = [c2[0] + cd * Math.cos(angC2 * RAD), c2[1] - cd * Math.sin(angC2 * RAD)];
      const r = RR;
      const nameAt = (z, parts, dx = 0, dy = 14) => lab(p, z[0] + dx, z[1] + dy, parts, { cps: 2400 });
      q(SC.why + 0.3, [zh(p, 84, 72, 36, '为什么相等', { cps: 1600 })], { until: at('l13', '看圆规量过') - 0.2 });
      // 图重画一遍：两角的边、三条弧、点名（一翻页就画，说到「看圆规量过的几条线段」时正好画完）
      q(SC.why + 1.0, [p.pen([o, a], { w: 3, d: 0.4 }), p.pen([o, b], { w: 3, d: 0.4 }), p.pen([o2, a2], { w: 3, d: 0.4 }), p.pen([o2, b2], { w: 3, d: 0.4 }), arc(p, o[0], o[1], r, -12, TH + 12, { w: 2.2, d: 0.8 }), arc(p, o2[0], o2[1], r, -12, TH + 12, { w: 2.2, d: 0.8 }), arc(p, c2[0], c2[1], cd, angC2 + 25, angC2 - 25, { w: 2.2, d: 0.5 }), ...[c1, d1, c2, d2].map((z) => dot(p, z[0], z[1], { d: 0.06 })), nameAt(o, ['O'], -14), nameAt(a, ['A'], -8), nameAt(b, ['B'], -24, -10), nameAt(o2, nm('O′'), -12), nameAt(a2, nm('A′'), -8), nameAt(b2, nm('B′'), -20, -14), nameAt(c1, ['C'], 10), nameAt(d1, ['D'], -46, 6), nameAt(c2, nm('C′'), 10), nameAt(d2, nm('D′'), -52, -2)], { gap: 0.012, until: at('l14', 'OC 和 O′C′') - 0.2 });
      // 四条半径用珊瑚色描粗（相等的线段），推理两行
      q(at('l14', 'OC 和 O′C′') - 0.1, [p.pen([o, c1], { layer: 'coral', w: 6, d: 0.4 }), p.pen([o, d1], { layer: 'coral', w: 6, d: 0.4 }), p.pen([o2, c2], { layer: 'coral', w: 6, d: 0.4 }), p.pen([o2, d2], { layer: 'coral', w: 6, d: 0.4 })], { gap: 0.08, until: at('l14', '∴ OC') - 0.2 });
      q(at('l14', '∴ OC') - 0.1, [...rline(p, 800, 150, 28, BEC, runs('第 2、3 步圆规的开口没有变')), ...rline(p, 800, 194, 28, THR, ['OC = O', PRI, 'C', PRI, ...runs('，'), 'OD = O', PRI, 'D', PRI, ...runs('。')])], { gap: 0.04, until: span('l14')[1] + 0.2 });
      // CD、C′D′ 用虚线连出来，珊瑚色描粗；推理两行
      q(at('l15', '∵ CD') - 0.1, [...p.dash([c1, d1], { w: 2.2, d: 0.03 }), ...p.dash([c2, d2], { w: 2.2, d: 0.03 }), p.pen([c1, d1], { layer: 'coral', w: 5, d: 0.35 }), p.pen([c2, d2], { layer: 'coral', w: 5, d: 0.35 })], { gap: 0.02, until: at('l15', '∴ CD') - 0.2 });
      q(at('l15', '∴ CD') - 0.1, [...rline(p, 800, 250, 28, BEC, [...runs('第 4 步先量 '), 'CD', ...runs('，开口不变画出 '), 'C', PRI, 'D', PRI]), ...rline(p, 800, 294, 28, THR, ['CD = C', PRI, 'D', PRI, ...runs('。')])], { gap: 0.04, until: span('l15')[1] + 0.2 });
      // 两个三角形涂色；三边分别相等，两个三角形重合
      q(at('l16', '两个三角形') - 0.1, [p.blob([[c1[0], c1[1]], [d1[0], d1[1]], [o[0], o[1]]], C.mustard, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.35, d: 0.5 }), p.blob([[c2[0], c2[1]], [d2[0], d2[1]], [o2[0], o2[1]]], C.mustard, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.35, d: 0.5 })], { gap: 0.06, until: at('l17', '三条边分别相等') - 0.2 });
      q(at('l17', '三条边分别相等') - 0.1, [...rline(p, 800, 350, 28, BEC, runs('两个三角形的三条边分别相等'))], { gap: 0.04, until: at('l17', '∴ 三角形') - 0.2 });
      q(at('l17', '∴ 三角形') - 0.1, [...rline(p, 800, 394, 28, THR, [TRI, 'OCD', ...runs(' 和 '), TRI, 'O', PRI, 'C', PRI, 'D', PRI, ...runs(' 完全重合。')])], { gap: 0.04, until: span('l17')[1] + 0.2 });
      // 这一行接上理由会伸出纸面右边缘：理由另起一行、小一号，和结论一起圈在荧光里
      q(at('l18', '∴ ∠A′O′B′') - 0.1, [wash(p, 788, 420, 470, 68, C.mustard, { a: 0.6 }), ...rline(p, 800, 452, 28, THR, [ANG, 'A', PRI, 'O', PRI, 'B', PRI, ' = ', ANG, 'AOB'])], { gap: 0.04, until: at('l18', '理由是') - 0.2 });
      q(at('l18', '理由是') - 0.1, [zh(p, 812, 478, 20, '（重合的三角形对应的角相等）', { cps: 3200 })], { gap: 0.02, until: span('l18')[1] + 0.2 });
      q(at('l19', '轮到你了') - 0.1, [mid(p, 1130, 540, 64, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l19')[1] + 0.3 });
    },
  },
  // 5 过直线外一点作平行线：在 l 上取 Q、R，连接 PQ；照着 ∠1 作 ∠2（五步，圆规一下一下来）；推理两步
  {
    build(p) {
      const q = queue(p);
      const LY = 520, LX0 = 80, LX1 = 760, Q = [260, LY], R = [520, LY], THP = 62, DP = 280, RA = 110;
      const Pp = P(Q[0], Q[1], THP, DP), S = [Pp[0] - 230, Pp[1]];
      const Cp = P(Q[0], Q[1], THP, RA), Dp = [Q[0] + RA, LY], C2p = P(Pp[0], Pp[1], 180 + THP, RA), D2p = [Pp[0] - RA, Pp[1]];
      const cdp = Math.hypot(Cp[0] - Dp[0], Cp[1] - Dp[1]), angC = Math.atan2(-(D2p[1] - C2p[1]), D2p[0] - C2p[0]) / RAD;
      // P 写在点的上方：点的右下方是待会儿靠着他画 PS 的直尺，直尺擦掉时会连字一起擦掉；D′ 抬高一点，别压在 PS 上
      const LP = { l: [LX0 - 24, LY - 12], Q: [Q[0] - 12, LY + 36], R: [R[0] - 12, LY + 36], P: [Pp[0] + 12, Pp[1] - 20], S: [S[0] - 10, S[1] - 14], C: [Cp[0] - 36, Cp[1] - 2], D: [Dp[0] - 10, LY + 36], C2: [C2p[0] + 10, C2p[1] + 26], D2: [D2p[0] - 38, D2p[1] - 16] };
      q(SC.par + 0.3, [zh(p, 84, 72, 36, '过直线外一点作平行线', { cps: 1600 })], { until: at('l20', '直线 l 外有一点 P') - 0.2 });
      q(span('l20')[0] + 1.2, [p.pen([[LX0, LY], [LX1, LY]], { w: 3, d: 0.9 }), tx(p, ...LP.l, 40, 'l'), dot(p, Pp[0], Pp[1], { d: 0.1 }), lab(p, ...LP.P, ['P'])], { gap: 0.04, until: at('l20', '直线 l 外有一点 P') + 0.4 }); // 第一句话就说着「过直线外一点」，线段和点跟着画出来
      q(at('l20', '作 l 的平行线') - 0.1, [p.dash([[LX0, Pp[1]], [LX1, Pp[1]]], { layer: 'light', w: 1.8, d: 0.03 })], { gap: 0.01, until: at('l21', '取点 Q、R') - 0.2 });
      q(at('l21', '取点 Q、R') - 0.1, [dot(p, Q[0], Q[1], { d: 0.08 }), dot(p, R[0], R[1], { d: 0.08 }), lab(p, ...LP.Q, ['Q']), lab(p, ...LP.R, ['R'])], { gap: 0.03, until: at('l21', '连接 PQ') - 0.1 });
      q(at('l21', '连接 PQ') - 0.1, [p.pen([Pp, Q], { w: 3, d: 1.0 })], { gap: 0.04, until: at('l21', '记作 ∠1') - 0.2 });
      q(at('l21', '记作 ∠1') - 0.1, [arc(p, Q[0], Q[1], 46, 0, THP, { w: 2.2, d: 0.3 }), num(p, Q, THP / 2, 72, 1)], { gap: 0.05, until: at('l21', '照着 ∠1 作一个角') - 0.2 });
      q(at('l21', '照着 ∠1 作一个角') - 0.1, [wedge(p, Q[0], Q[1], 90, 0, THP, C.mustard, { a: 0.5, d: 0.3 })], { gap: 0.05, until: at('l22', '以 Q 为圆心') - 0.2 });
      // 右边一列的作法（五步），在圆规动手以前写完
      const steps = ['在 l 上取 Q、R，连接 PQ', '以 Q 为圆心画弧，交于 C、D', '开口不变，以 P 为圆心画弧，交于 C′', '量 CD，以 C′ 为圆心画弧，交于 D′', '过 P、D′ 画射线 PS'];
      q(at('l21', '照着 ∠1 作一个角') - 0.1, steps.flatMap((t, i) => [tx(p, 820, 150 + i * 34, 24, `${i + 1}`, { cps: 2600 }), ...write(p, 844, 150 + i * 34, 22, runs(t), { cps: 3000, k: 0.82 })]), { gap: 0.012, until: at('l22', '以 Q 为圆心') - 0.3 });
      // 第 2 步：以 Q 为圆心画弧，交 QP 于 C，交 QR 于 D（圆规从「照着 ∠1 作一个角」就落下来，说到「画弧」开始画）
      const b1 = compassArc(p, Q, RA, -12, THP + 12, { t0: Math.max(at('l22', '以 Q 为圆心') - 2.4, at('l21', '照着 ∠1 作一个角') + 1.2), tSweep: at('l22', '画弧') - 0.1, sweep: 3.4, open0: 0.3 });
      q(b1.t0, b1.items, { gap: 0, until: b1.end + 0.1 });
      q(b1.end + 0.1, [dot(p, Cp[0], Cp[1], { d: 0.08 }), lab(p, ...LP.C, ['C'])], { gap: 0.03, until: at('l23', '针尖移到 P') - 0.6 });
      q(at('l23', '针尖移到 P') - 0.6, [dot(p, Dp[0], Dp[1], { d: 0.08 }), lab(p, ...LP.D, ['D'])], { gap: 0.03, until: at('l23', '针尖移到 P') - 0.1 });
      // 第 3 步：开口不变，针尖移到 P，画一条弧，交 PQ 于 C′
      const b2 = compassArc(p, Pp, RA, 180 + THP + 12, 180 - 12, { t0: at('l23', '针尖移到 P') - 0.1, tSweep: at('l23', '画一条弧') - 0.1, sweep: 3.0 });
      q(b2.t0, b2.items, { gap: 0, until: b2.end + 0.1 });
      q(b2.end + 0.1, [dot(p, C2p[0], C2p[1], { d: 0.08 }), lab(p, ...LP.C2, nm('C′'))], { gap: 0.03, until: at('l24', '针尖落在 C') + 0.3 });
      // 第 4 步：量 CD；再以 C′ 为圆心、CD 为半径画弧，交前一条弧于 D′
      const m2 = compassMeasure(p, Cp, Dp, { t0: Math.max(at('l24', '针尖落在 C') - 0.1, b2.end + 0.7) });
      q(m2.t0, m2.items, { gap: 0, until: m2.end + 0.1 });
      const b3 = compassArc(p, C2p, cdp, angC + 12, angC - 12, { t0: Math.max(at('l25', '再以 C′') - 0.2, m2.end + 0.1), tSweep: at('l25', '画弧') - 0.1, sweep: 2.8 }); // 这条弧两头各多画 12°（D′ 紧挨着 PS，多画了会伸到 PS 上头）
      q(b3.t0, b3.items, { gap: 0, until: b3.end + 0.1 });
      q(Math.max(at('l25', '于 D′') - 0.1, b3.end + 0.1), [dot(p, D2p[0], D2p[1], { d: 0.08 }), lab(p, ...LP.D2, nm('D′'))], { gap: 0.03, until: at('l26', '画射线 PS') - 1.0 });
      // 第 5 步：过 P、D′ 画射线 PS
      const r3 = ruler(p, Pp, S, 1);
      q(at('l26', '画射线 PS') - 1.0, r3.draw, { gap: 0.02, until: at('l26', '画射线 PS') + 0.9 });
      q(at('l26', '画射线 PS') + 0.9, [p.erase(rect(LX0 - 6, Pp[1] - 3, LX1 - LX0 + 12, 6)), dot(p, Pp[0], Pp[1], { d: 0.08 }), r3.line, r3.erase, lab(p, ...LP.S, ['S'])], { gap: 0.04, until: at('l26', '记作 ∠2') - 0.2 }); // 先把那条虚线整条擦掉（从 l 的左端起，S 左边不留头），擦条会把 P 的点切掉半个，跟着补画；再画实线 PS
      q(at('l26', '记作 ∠2') - 0.1, [arc(p, Pp[0], Pp[1], 46, 180, 180 + THP, { w: 2.2, d: 0.3 }), num(p, Pp, 180 + THP / 2, 72, 2)], { gap: 0.05, until: at('l27', '∵ ∠2') - 0.3 });
      // 推理两步（右边一列作法下面，留出一行空）；平行记号在推理写完以后画
      q(at('l27', '∵ ∠2') - 0.1, [...rline(p, 820, 340, 26, BEC, [...An(2), ...runs(' 是照着 '), ...An(1), ...runs(' 作出来的，')])], { gap: 0.04, until: at('l27', '∴ ∠2') - 0.2 });
      q(at('l27', '∴ ∠2') - 0.1, [wash(p, 810, 366, 380, 36, C.mustard, { a: 0.6 }), ...rline(p, 820, 392, 26, THR, [...An(2), ' = ', ...An(1)], '作一个角等于已知角')], { gap: 0.04, until: at('l28', '∠1 和 ∠2 是直线') - 0.2 });
      q(at('l28', '∠1 和 ∠2 是直线') - 0.1, [...rline(p, 820, 444, 26, BEC, [...An(1), ...runs(' 和 '), ...An(2), ...runs(' 是内错角')], 'l、PS 被 PQ 截')], { gap: 0.04, until: at('l28', '∴ PS') - 0.2 });
      q(at('l28', '∴ PS') - 0.1, [wash(p, 810, 470, 420, 36, C.mustard, { a: 0.6 }), ...rline(p, 820, 496, 26, THR, ['PS', PAR, 'l'], '内错角相等，两直线平行'), chev(p, 400, LY, 0), chev(p, 420, LY, 0), chev(p, 205, Pp[1], 180), chev(p, 185, Pp[1], 180)], { gap: 0.04, until: at('l29', '轮到你了') - 0.2 }); // PS 上的记号画在 S 和 D′ 之间（D′ 右边是它的点名）
      q(at('l29', '轮到你了') - 0.1, [mid(p, 1200, 150, 64, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l29')[1] + 0.3 });
    },
  },
  // 6 三弧法：在 l 上取 A，连接 PA；以 A 为圆心、AP 为半径画弧交 l 于 B；开口不变以 P 为圆心画弧；量 PB，以 A 为圆心画弧交于 C；作直线 PC；推理
  {
    build(p) {
      const q = queue(p);
      const LY = 520, LX0 = 80, LX1 = 760, P3 = [300, 330], A3 = [520, LY];
      const AP = Math.hypot(A3[0] - P3[0], A3[1] - P3[1]), B3 = [A3[0] - AP, LY], C3 = [P3[0] + AP, P3[1]];
      const PB = Math.hypot(P3[0] - B3[0], P3[1] - B3[1]);
      const angAP = Math.atan2(-(P3[1] - A3[1]), P3[0] - A3[0]) / RAD, angPA = Math.atan2(-(A3[1] - P3[1]), A3[0] - P3[0]) / RAD, angAC = Math.atan2(-(C3[1] - A3[1]), C3[0] - A3[0]) / RAD;
      const angPB = Math.atan2(-(B3[1] - P3[1]), B3[0] - P3[0]) / RAD + 360; // P 看 B 的方向，写成 249° 那一支（和 angPA + 360 同一圈）
      const LP = { l: [LX0 - 24, LY - 12], A: [A3[0] - 12, LY + 36], P: [P3[0] - 12, P3[1] - 40], B: [B3[0] - 14, LY + 28], C: [C3[0] + 12, C3[1] - 10] }; // B 的名字往上一点：字母 B 的尾巴长，别伸到字幕条那一块
      const R6 = Array.from({ length: 9 }, (_, i) => 312 + i * 29); // 九行推理的基线（作法一列下面空一行；最后一行的色块别压到字幕条那一块）
      q(SC.three + 0.3, [zh(p, 84, 72, 36, '三弧法', { cps: 1600 })], { until: at('l30', '连角都不用搬') - 0.2 });
      // 右边一列的作法（五步），一翻页就写（圆规动手以前写完）
      const steps = ['在 l 上取点 A，连接 PA', '以 A 为圆心、AP 为半径画弧，交 l 于 B', '开口不变，以 P 为圆心画弧', '量 PB，以 A 为圆心、PB 为半径画弧，交于 C', '作直线 PC'];
      q(SC.three + 1.3, steps.flatMap((t, i) => [tx(p, 760, 150 + i * 34, 24, `${i + 1}`, { cps: 2600 }), ...write(p, 784, 150 + i * 34, 22, runs(t), { cps: 3000, k: 0.82 })]), { gap: 0.012, until: at('l30', '连角都不用搬') - 0.3 }); // 老守塔人报作法的时候，一列写出来
      q(at('l30', '连角都不用搬') - 0.1, [p.pen([[LX0, LY], [LX1, LY]], { w: 3, d: 0.6 }), tx(p, ...LP.l, 40, 'l'), dot(p, P3[0], P3[1], { d: 0.1 }), lab(p, ...LP.P, ['P'])], { gap: 0.03, until: at('l31', '取点 A') - 0.2 });
      q(at('l31', '取点 A') - 0.1, [dot(p, A3[0], A3[1], { d: 0.08 }), lab(p, ...LP.A, ['A'])], { gap: 0.03, until: at('l31', '连接 PA') - 0.1 });
      q(at('l31', '连接 PA') - 0.1, [p.dash([P3, A3], { w: 2, d: 0.03 })], { gap: 0.01, until: at('l32', '以 A 为圆心') - 0.2 });
      // 第 2 步：以 A 为圆心、AP 为半径画弧，交 l 于 B
      const c1 = compassArc(p, A3, AP, angAP, 186, { t0: at('l32', '以 A 为圆心') - 0.1, tSweep: at('l32', '画弧') - 0.1, sweep: 3.0, open0: 0.45 });
      q(c1.t0, c1.items, { gap: 0, until: c1.end + 0.1 });
      q(Math.max(at('l32', '交 l 于 B') - 0.1, c1.end + 0.1), [dot(p, B3[0], B3[1], { d: 0.08 }), lab(p, ...LP.B, ['B'])], { gap: 0.03, until: at('l33', '针尖移到 P') + 0.7 });
      // 第 3 步：开口不变，针尖移到 P，以 P 为圆心画一条弧
      const c2 = compassArc(p, P3, AP, angPA, -12, { t0: Math.max(at('l33', '针尖移到 P') - 0.1, c1.end + 1.3), tSweep: at('l33', '画一条弧') - 0.1, sweep: 2.6 });
      q(c2.t0, c2.items, { gap: 0, until: c2.end + 0.1 });
      // 第 4 步：量 PB；再以 A 为圆心、PB 为半径画弧，交前一条弧于 C
      const m3 = compassMeasure(p, P3, B3, { t0: Math.max(at('l34', '针尖落在 P') - 0.1, c2.end + 0.1) });
      q(m3.t0, m3.items, { gap: 0, until: m3.end + 0.1 });
      const c3 = compassArc(p, A3, PB, -12, angAC + 12, { t0: Math.max(at('l35', '再以 A 为圆心') - 0.2, m3.end + 0.1), tSweep: at('l35', '画弧') - 0.1, sweep: 3.0 });
      q(c3.t0, c3.items, { gap: 0, until: c3.end + 0.1 });
      q(Math.max(at('l35', '交前一条弧于 C') - 0.1, c3.end + 0.1), [dot(p, C3[0], C3[1], { d: 0.08 }), lab(p, ...LP.C, ['C'])], { gap: 0.03, until: at('l36', '作直线 PC') - 1.0 });
      // 第 5 步：过 P 和 C 作直线 PC
      const r4 = ruler(p, [C3[0] + 60, C3[1]], [P3[0] - 60, P3[1]], 1);
      q(at('l36', '作直线 PC') - 1.0, r4.draw, { gap: 0.02, until: at('l36', '作直线 PC') + 0.9 });
      q(at('l36', '作直线 PC') + 0.9, [r4.line, r4.erase], { gap: 0.04, until: at('l37', '为什么平行') - 0.2 });
      // 连出 PB、AC（道理里要用）；推理九行
      q(at('l37', '为什么平行') - 0.1, [...p.dash([P3, B3], { w: 2, d: 0.03 }), ...p.dash([A3, C3], { w: 2, d: 0.03 })], { gap: 0.01, until: at('l37', '∵ AB') - 0.2 });
      q(at('l37', '∵ AB') - 0.1, [p.pen([A3, B3], { layer: 'coral', w: 5, d: 0.35 }), p.pen([P3, C3], { layer: 'coral', w: 5, d: 0.35 }), ...rline(p, 760, R6[0], 24, BEC, ['AB', ...runs('、'), 'PC', ...runs(' 同一种开口画出，')])], { gap: 0.04, until: at('l37', '∴ AB') - 0.15 });
      q(at('l37', '∴ AB') - 0.1, [...rline(p, 760, R6[1], 24, THR, ['AB = PC', ...runs('。')])], { gap: 0.04, until: at('l37', '∵ BP') - 0.15 });
      q(at('l37', '∵ BP') - 0.1, [p.pen([P3, B3], { layer: 'coral', w: 5, d: 0.35 }), p.pen([A3, C3], { layer: 'coral', w: 5, d: 0.35 }), ...rline(p, 760, R6[2], 24, BEC, ['BP', ...runs('、'), 'AC', ...runs(' 同一种开口画出，')])], { gap: 0.04, until: at('l37', '∴ BP') - 0.15 });
      q(at('l37', '∴ BP') - 0.1, [...rline(p, 760, R6[3], 24, THR, ['BP = AC', ...runs('。')])], { gap: 0.04, until: span('l37')[1] + 0.2 });
      q(at('l38', '∵ AP') - 0.1, [p.pen([P3, A3], { w: 4, d: 0.4 }), ...rline(p, 760, R6[4], 24, BEC, ['AP', ...runs(' 是公共边，'), 'AB = PC', ...runs('，'), 'BP = AC', ...runs('，')])], { gap: 0.04, until: at('l38', '∴ 三角形') - 0.15 });
      q(at('l38', '∴ 三角形') - 0.1, [p.blob([[A3[0], A3[1]], [B3[0], B3[1]], [P3[0], P3[1]]], C.mustard, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.3, d: 0.5 }), p.blob([[P3[0], P3[1]], [C3[0], C3[1]], [A3[0], A3[1]]], C.coral, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.22, d: 0.5 }), ...rline(p, 760, R6[5], 24, THR, [TRI, 'ABP', ...runs(' 和 '), TRI, 'PCA', ...runs(' 的三条边分别相等，')])], { gap: 0.04, until: at('l38', '两个三角形重合') - 0.15 });
      q(at('l38', '两个三角形重合') - 0.1, [...rline(p, 760, R6[6], 24, THR, runs('两个三角形重合，'))], { gap: 0.04, until: at('l38', '∠BPA') - 0.15 });
      q(at('l38', '∠BPA') - 0.1, [wedge(p, P3[0], P3[1], 60, angPB, angPA + 360, C.coral, { a: 0.4, d: 0.3 }), arc(p, P3[0], P3[1], 50, angPB, angPA + 360, { ...CORAL, w: 2.6, d: 0.3 }), wedge(p, A3[0], A3[1], 60, angAC, angAP, C.coral, { a: 0.4, d: 0.3 }), arc(p, A3[0], A3[1], 50, angAC, angAP, { ...CORAL, w: 2.6, d: 0.3 }), ...write(p, 760 + width(runs('两个三角形重合，'), 24) + 24 * 0.9, R6[6], 24, [ANG, 'BPA', ' = ', ANG, 'PAC', ...runs('。')])], { gap: 0.04, until: span('l38')[1] + 0.2 });
      q(at('l39', '∵ ∠BPA') - 0.1, [...rline(p, 760, R6[7], 24, BEC, [ANG, 'BPA', ...runs(' 和 '), ANG, 'PAC', ...runs(' 是内错角，')])], { gap: 0.04, until: at('l39', '∴ PC') - 0.15 });
      q(at('l39', '∴ PC') - 0.1, [wash(p, 750, R6[8] - 26, 440, 36, C.mustard, { a: 0.6 }), ...rline(p, 760, R6[8], 24, THR, ['PC', PAR, 'l'], '内错角相等，两直线平行'), chev(p, 620, C3[1], 180), chev(p, 600, C3[1], 180), chev(p, 640, LY, 0), chev(p, 660, LY, 0)], { gap: 0.04, until: span('l39')[1] + 0.2 });
      q(at('l40', '轮到你了') - 0.1, [mid(p, 1200, 150, 64, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l40')[1] + 0.3 });
    },
  },
  // 7 小结：圆规量不出度数、开口不变线段相等（左框）；作角五步各一个小图；作平行线两种作法，道理都是内错角相等（右框）；接下来动手的三样
  {
    build(p) {
      const q = queue(p);
      q(SC.recap + 0.1, [p.box(80, 186, 560, 284, 16, { w: 2.4, d: 1.4 }), p.box(680, 186, 520, 284, 16, { w: 2.4, d: 1.4 })], { gap: 0.04, until: at('l41', '小结') + 0.5 }); // 两个框要走三秒多，一翻页就画
      q(at('l41', '小结') - 0.1, [zh(p, 108, 110, 40, '小结')], { until: at('l41', '圆规量不出') - 0.15 });
      q(at('l41', '圆规量不出') - 0.1, [write(p, 108, 232, 28, runs('圆规量不出角的度数，可是开口不变，'), { cps: 2400, k: 0.82 })], { gap: 0.03, until: at('l41', '量出的线段就相等') - 0.2 });
      q(at('l41', '量出的线段就相等') - 0.1, [wash(p, 98, 276, 400, 36, C.mustard, { a: 0.6 }), ...write(p, 108, 302, 28, runs('量出的线段就相等，角就能原样搬过去。'), { cps: 2400, k: 0.82 })], { gap: 0.03, until: at('l42', '作一个角') - 0.3 });
      q(at('l42', '作一个角等于已知角') - 0.1, [zh(p, 108, 356, 32, '作一个角等于已知角')], { until: at('l42', '射线、弧、弧、量、射线') - 0.15 });
      // 五步各一个小图：射线、弧、弧、量、射线
      const names = ['射线', '弧', '弧', '量', '射线'];
      const cues = names.map((s, i) => at('l42', ['射线、', '弧、', '弧、', '量、', '射线，'][i], [0, 0, 1, 0, 0][i]));
      const pos = [[150, 380], [250, 380], [350, 380], [450, 380], [550, 380]];
      const icon = [
        (x, y) => [p.pen([[x - 30, y + 26], [x + 30, y + 20]], { w: 2.6, d: 0.3 }), dot(p, x - 30, y + 26, { d: 0.06 })],
        (x, y) => [arc(p, x, y + 46, 40, 30, 150, { w: 2.4, d: 0.3 })],
        (x, y) => [arc(p, x, y + 46, 40, 30, 150, { w: 2.4, d: 0.3 }), p.pen([[x - 26, y + 26], [x + 26, y + 26]], { layer: 'light', w: 2, d: 0.2 })],
        (x, y) => compassSketch(p, [x - 18, y + 50], [x + 22, y + 16], 0, { k: 0.4 }),
        (x, y) => [p.pen([[x - 26, y + 48], [x + 26, y - 2]], { w: 2.6, d: 0.3 }), dot(p, x - 26, y + 48, { d: 0.06 })],
      ];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.2, [...draw(x, y), zh(p, x - 24, 458, 26, names[i])], { gap: 0.02, until: cues[i] + 0.9 });
      });
      q(at('l42', '过直线外一点作平行线') - 0.1, [zh(p, 708, 246, 32, '过直线外一点作平行线')], { until: at('l42', '两种作法') - 0.15 });
      q(at('l42', '两种作法') - 0.1, [write(p, 708, 316, 28, [...runs('照着 '), ...An(1), ...runs(' 作 '), ...An(2)], { cps: 2200, k: 0.82 }), zh(p, 1000, 316, 28, '三弧法')], { gap: 0.06, until: at('l42', '道理都是') - 0.2 });
      q(at('l42', '道理都是') - 0.1, [...rline(p, 708, 382, 26, BEC, [...An(1), ' = ', ...An(2), ...runs('，'), ...An(1), ...runs(' 和 '), ...An(2), ...runs(' 是内错角，')])], { gap: 0.04, until: at('l42', '两直线平行') - 0.1 });
      q(at('l42', '两直线平行') - 0.1, [wash(p, 698, 404, 460, 38, C.mustard, { a: 0.65 }), ...rline(p, 708, 432, 26, THR, ['PS', PAR, 'l'], '内错角相等，两直线平行')], { gap: 0.04, until: at('l43', '作一作') - 0.3 });
      // 接下来动手的三样：只起稿的小图，名字在旁边
      const names3 = ['作一作', '作平行线', '闯关'];
      const cues3 = names3.map((s) => at('l43', s));
      const pos3 = [[160, 560], [470, 560], [800, 560]];
      const icon3 = [
        // 作一作：一个角和它的弧
        (x, y) => [p.pen([[x, y], [x + 80, y - 6]], { w: 2.2, d: 0.2 }), p.pen([[x, y], [x + 56, y - 56]], { w: 2.2, d: 0.2 }), arc(p, x, y, 34, 10, 52, { w: 2, d: 0.15 })],
        // 作平行线：两条平行线、一条截线
        (x, y) => [p.pen([[x, y - 8], [x + 96, y - 8]], { w: 2.2, d: 0.2 }), p.pen([[x, y - 60], [x + 96, y - 60]], { w: 2.2, d: 0.2 }), p.pen([[x + 20, y], [x + 70, y - 70]], { w: 2.2, d: 0.2 }), chev(p, x + 84, y - 8, 0), chev(p, x + 84, y - 60, 0)],
        // 闯关：旗
        (x, y) => [p.pen([[x + 14, y - 70], [x + 14, y]], { w: 2, d: 0.16 }), p.pen([[x + 14, y - 68], [x + 58, y - 68], [x + 58, y - 40], [x + 14, y - 40]], { w: 2, d: 0.22 })],
      ];
      icon3.forEach((draw, i) => {
        const [x, y] = pos3[i];
        q(cues3[i] - 0.3, [...draw(x, y), zh(p, x + 116, y - 20, 28, names3[i])], { gap: 0.02, until: cues3[i] + 0.8 });
      });
    },
  },
];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去。作图的那几段图大字多，都不推近。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  [0.0, 0, 640, 360, 1.0, -0.6],
  [SC.copy1 - 0.2, 0, 640, 360, 1.0, 0.6],
  [SC.copy1 + 0.3, 1, 640, 360, 1.0, -0.6, 'g'],
  [SC.copy2 - 0.2, 1, 640, 360, 1.0, 0.6],
  [SC.copy2 + 0.3, 2, 640, 360, 1.0, -0.6, 'g'],
  [SC.why - 0.2, 2, 640, 360, 1.0, 0.6],
  [SC.why + 0.3, 3, 640, 360, 1.0, -0.6, 'g'],
  [SC.par - 0.2, 3, 640, 360, 1.0, 0.6],
  [SC.par + 0.3, 4, 640, 360, 1.0, -0.6, 'g'],
  [SC.three - 0.2, 4, 640, 360, 1.0, 0.6],
  [SC.three + 0.3, 5, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap - 0.2, 5, 640, 360, 1.0, 0.6],
  [SC.recap + 0.3, 6, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap + 60.0, 6, 640, 360, 1.0, 0.6],
].map(([t, k, x, y, z, r, e]) => ({ t, x, y: kY(k) + y, z, r, k: e }));

const sk = createSketch({
  W,
  H,
  frame: document.getElementById('frame'),
  pages: PAGES.map((pg, k) => ({
    build(p) {
      try {
        pg.build(p);
      } catch (e) {
        throw new Error(`第 ${k + 1} 段分镜出错：${e && e.stack}`); // 报错带上是哪一段，不然只有一行压缩过的堆栈
      }
    },
  })),
  cam: CAM,
  fonts: ZH_FONTS,
  glyphs: ZH_GLYPHS,
});
// 共用舞台只管时间轴、字幕和片头片尾：每一场把全片的时刻交给速写引擎去画
const scenes = script.scenes.map((sc) => ({ id: sc.id, make: () => ({ update(local) { sk.render(sc.t0 + local); return ''; } }) }));
sk.ready
  .then(() => {
    start({ script, timing, scenes });
    window.__sketch = sk;
  })
  .catch((e) => {
    // 纸没建起来：把原因放在页面上，截图脚本能看到（不然舞台一直不就绪，又没有报错）
    console.error('速写的纸没建起来：', e);
    window.__skErr = String((e && e.stack) || e);
  });
