// 等可能事件的概率 · 开场讲解，平板速写版：分镜。《一袋五个球，不用抛》
// 上一节抛了四百次瓶盖才估出概率，太费事。小杰掏出一袋五个球：任意摸一个，五种结果每种的可能性相同，叫做等可能的结果，摸到 1 号球的概率是五分之一（推理的两行）。
// 说成一般的话：n 种等可能的结果，事件 A 包含 m 种，P(A) = m/n。小杰提议的游戏（摸到 1、2、3 号他赢）让学生点一点。
// 两个红球三个白球：小敏以为两种颜色各占一半，小杰说等可能的是每一个球、不是每一种颜色；掷骰子「是 6」「不是 6」是不是等可能，学生选一选。
// 商场的转盘等分成 20 个扇形：数扇形算四种颜色的概率；不等分的转盘红色 120°，白色等分成 2 份就是 3 个相同的扇形，也可以直接用圆心角除以 360°；90° 的留给学生填。
// 公平的游戏：2 红 2 白各二分之一；7 个球行不行，学生选一选。小结五条，接下来动手的四样。
// 片子分六块，前五块讲完停下让学生做题（video.json 的 chapters、tasks）：
//   1 袋里的五个球 → 填一填；2 概率公式 → 点一点；3 两个红球三个白球 → 选一选；4 转盘上的概率 → 填一填；5 公平的游戏 → 选一选；6 小结。
// 凡是推一步的地方，纸面上写成推理的两行：∵ 一行、∴ 一行，讲解词也说「因为…所以…」。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000）。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
// 字体子集里没有的记号（°、÷、∵、∴）都手画，写成一行时当作一截（DEG、DIV、BEC、THR）；括号跟着手写体的 P 走，别留在龙藏体那一截里。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, rrect, ell } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const RAD = Math.PI / 180;
const kY = (k) => k * H; // 第 k 段在全片纸面上的纵坐标起点
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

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
const COL = { slip: '#fbf7ee', silver: '#dfe3e8', red: '#dc6a4c', yellow: '#f1c04f', green: '#8fbf8a', blue: '#9dbfdc' };
const CORAL = { layer: 'coral' };
const FAST = { fast: true };

/** 铅笔手写的字（Caveat） */
const tx = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, o);
/** 纸面上的中文（龙藏体） */
const zh = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, { f: 'ZH', cps: 2600, k: 0.82, ...o });
const ZH = { f: 'ZH' };
const width = (runs, size, o = {}) => textWidth(runs, size, o);
/** 以 xc 为中心写一行 */
const mid = (p, xc, y, size, runs, o = {}) => tx(p, xc - width(runs, size, o) / 2, y, size, runs, o);
const midZh = (p, xc, y, size, runs, o = {}) => zh(p, xc - width(runs, size, { f: 'ZH', ...o }) / 2, y, size, runs, o);
/** 右端对齐在 xr */
const txr = (p, xr, y, size, runs, o = {}) => tx(p, xr - width(runs, size), y, size, runs, o);
const zhr = (p, xr, y, size, runs, o = {}) => zh(p, xr - width(runs, size, { f: 'ZH', ...o }), y, size, runs, o);
/** 色块：垫在一块的下面，往右下错开一点 */
const wash = (p, x, y, w, h, col, o = {}) => p.blob(rrect(x, y, w, h, 6), col, { dx: 7, dy: 6, ang: -0.35, sp: 12, a: 0.72, d: 0.45, ...o });
/** 垫在一截字下面的芥末黄（c 是 cell() 量出的起点和宽度，y 是基线） */
const under = (p, c, y, size, o = {}) => wash(p, c[0] - 4, y - size * 0.82, c[1] + 8, size * 1.1, C.mustard, { a: 0.6, ...o });
/** 珊瑚色的一圈 */
const loopR = (p, x, y, w, h, r, o = {}) => p.loop(rrect(x, y, w, h, r, 4), { w: 2.6, d: 0.5, ...CORAL, ...o });
/** 一张白纸片：错开的纸色块加一圈框 */
const card = (p, x, y, w, h, o = {}) => [p.blob(rrect(x + 5, y + 5, w - 10, h - 10, 8), COL.slip, { dx: 0, dy: 0, ang: 0, sp: 16, a: 0.8, d: o.fast ? 0.2 : 0.4 }), p.box(x, y, w, h, 10, { w: 2.4, d: o.fast ? 0.4 : 0.8 })];
/** 这一段的笔排成一条队：上一串画完才开下一串。返回这一串画完的时刻 */
const queue = (p) => {
  let last = -1;
  return (t0, items, o = {}) => {
    const s = Math.max(t0, last + 0.04);
    last = p.seq(s, items, o);
    return last;
  };
};
/** 珊瑚色的大问号 */
const qm = (p, x, y, size) => tx(p, x, y, size, '?', { ...CORAL, cps: 900 });

// ---------- 几何 ----------
/** 以 (cx, cy) 为中心、方向 a（度，数学的规矩：逆时针，y 向上）、半径 r 的点（返回画面坐标，y 向下） */
const P = (cx, cy, a, r) => [cx + Math.cos(a * RAD) * r, cy - Math.sin(a * RAD) * r];
/** 椭圆上的一段：横半径 rx、竖半径 ry */
const earc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((a0 + ((a1 - a0) * i) / n) * RAD) * rx, cy - Math.sin((a0 + ((a1 - a0) * i) / n) * RAD) * ry]);

// ---------- 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者是手画的东西（字体子集里没有的 °、÷、∵、∴，还有分数） ----------
/** ∵ 和 ∴：三个点（画实）。坐标是相对字号的比例：x 往右，y 从基线往上 */
const three = (p, x, y, s, pts, o = {}) => pts.map(([u, v]) => p.circle(x + s * u, y - s * v, s * 0.105, { w: s * 0.12, wob: 0.2, d: 0.05, ...o }));
/** 因为的记号 ∵：上面两个点，下面一个 */
const becSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.2, 0.66], [0.46, 0.66], [0.33, 0.3]], o);
/** 所以的记号 ∴：上面一个点，下面两个 */
const thrSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.33, 0.66], [0.2, 0.3], [0.46, 0.3]], o);
const BEC = { w: 0.8, draw: (p, x, y, s, o) => becSym(p, x, y, s, o) };
const THR = { w: 0.8, draw: (p, x, y, s, o) => thrSym(p, x, y, s, o) };
/** 度的记号 °：一个小圈 */
const DEG = { w: 0.34, draw: (p, x, y, s, o = {}) => p.circle(x + s * 0.17, y - s * 0.64, s * 0.075, { w: 2.2, ta: 0.1, tb: 0.1, ...o }) };
/** 除号 ÷：一横，上下各一点 */
const DIV = {
  w: 0.62,
  draw: (p, x, y, s, o = {}) => [p.pen([[x + s * 0.06, y - s * 0.3], [x + s * 0.56, y - s * 0.31]], { w: 2.2, ta: 0.1, tb: 0.1, ...o }), p.circle(x + s * 0.31, y - s * 0.52, s * 0.04, { w: s * 0.16, wob: 0.2, d: 0.04, ...o }), p.circle(x + s * 0.31, y - s * 0.08, s * 0.04, { w: s * 0.16, wob: 0.2, d: 0.04, ...o })],
};
const isGlyph = (g) => !!(g && g.draw);
const gw = (g, s) => (isGlyph(g) ? s * (typeof g.w === 'function' ? g.w(s) : g.w) : width(g, s));
const mark = (g, p, x, y, s, o) => (isGlyph(g) ? g.draw(p, x, y, s, o) : tx(p, x, y, s, g, o));
/** 分数 a/b：分子、一横、分母，竖着占一行。a、b 是字，或者几截（120° 这种带记号的）。w 是字号的几倍（分子分母哪个宽按哪个算） */
const frac = (a, b) => {
  const pa = typeof a === 'string' ? [a] : a;
  const pb = typeof b === 'string' ? [b] : b;
  const simple = typeof a === 'string' && typeof b === 'string';
  const k2 = simple && a.length + b.length <= 2 ? 0.95 : 0.85; // 单个字母的分数（m/n）写大一点
  const wparts = (ps, s) => ps.reduce((acc, g) => acc + gw(g, s), 0);
  const fw = (s) => Math.max(wparts(pa, s * k2), wparts(pb, s * k2)) / s + 0.16;
  return {
    w: fw,
    draw: (p, x, y, s, o = {}) => {
      const fs = s * k2, l = o.layer ? { layer: o.layer } : {}, w = s * fw(s);
      return [writeParts(p, x + (w - wparts(pa, fs)) / 2, y - s * 0.16, fs, pa, l), p.pen([[x, y - s * 0.02], [x + w, y - s * 0.04]], { w: 2.2, d: 0.1, ...l }), writeParts(p, x + (w - wparts(pb, fs)) / 2, y + s * 0.66, fs, pb, l)];
    },
  };
};
/** 几截从 x0 起一个接一个写（都是手写体的字和手画的记号，没有中文） */
const writeParts = (p, x0, y, size, parts, o = {}) => {
  let x = x0;
  return parts.map((g) => {
    const m = mark(g, p, x, y, size, o);
    x += gw(g, size);
    return m;
  });
};
/** 一行式子：算出每一截的起点和整行的宽度 */
const row = (x0, parts, size) => {
  let x = x0;
  const xs = parts.map((g) => {
    const s = x;
    x += gw(g, size);
    return s;
  });
  return { xs, w: x - x0 };
};
const CB = { f: 'CB' };
/** 一句混着字母、数字的话拆成几截：汉字（连着标点、空格）走龙藏体，字母和数字每个一截、走手写体；小数点和前后的数字连在一起。
 *  数字别留在龙藏体那一截里：中文子集里的数字没有骨架，排在一句末尾的那个永远画不出来 */
const runs = (s) =>
  s
    .split(/([0-9]+(?:\.[0-9]+)?|[A-Za-z])/)
    .filter((t) => t)
    .map((t) => (/^[0-9A-Za-z]/.test(t) ? [...t].map((ch) => [ch, CB]) : [[t, ZH]]))
    .flat();
/** 概率的记号 P(…)：括号跟着手写体的 P 走，里面是中文 */
const pOf = (name) => ['P(', ...runs(name), ')'];
/** 一行里中文那几截按 3200 写（推理的一行中文多，按 2600 写赶不上下一句的「∴」），其余的截照写 */
const writeRow = (p, x0, y, size, parts, o = {}) => {
  const r = row(x0, parts, size);
  return parts.map((g, i) => (Array.isArray(g) && g[1] === ZH ? zh(p, r.xs[i], y, size, g, o.layer ? { cps: 3200, layer: o.layer } : { cps: 3200 }) : mark(g, p, r.xs[i], y, size, o)));
};
/** 一行里从第 i 截到第 j 截（含）的起点和宽度（给垫色块用） */
const cells = (x0, parts, size, i, j = i) => {
  const r = row(x0, parts, size);
  return [r.xs[i], r.xs[j] + gw(parts[j], size) - r.xs[i]];
};
const cell = (x0, parts, size, i) => cells(x0, parts, size, i);
/** 推理的一行：∵ 或 ∴ 开头（lead 是 BEC 或 THR） */
const rline = (p, x0, y, size, lead, parts, o = {}) => writeRow(p, x0, y, size, [lead, ...parts], o);
/** 没有记号的一行（接着上一行往下说） */
const line = (p, x0, y, size, text, o = {}) => writeRow(p, x0, y, size, runs(text), o);
/** 推理的第二行里，记号后面第一截的起点 */
const IND = (size) => size * 0.8;

// ---------- 袋子、球、骰子、转盘、瓶盖、小旗 ----------
/** 一个布袋：袋口束在 (cx, y0)，往下撑开；s 是大小（1 是第 1 段那个大袋子）。fast 是起稿的小图 */
const bagIcon = (p, cx, y0, s = 1, o = {}) => {
  const d = o.fast ? 0.2 : 0.5, hd = o.fast ? 0.08 : 0.25;
  const body = [[cx - 34 * s, y0 + 12 * s], [cx - 92 * s, y0 + 110 * s], [cx - 100 * s, y0 + 170 * s], [cx - 72 * s, y0 + 204 * s], [cx, y0 + 214 * s], [cx + 72 * s, y0 + 204 * s], [cx + 100 * s, y0 + 170 * s], [cx + 92 * s, y0 + 110 * s], [cx + 34 * s, y0 + 12 * s]];
  const out = [p.blob(body, C.mustard, { dx: 0, dy: 0, ang: 0, sp: Math.max(5, 10 * s), a: o.fast ? 0.3 : 0.4, d: o.fast ? 0.12 : 0.4 }), p.loop(body, { w: 2.6, d })];
  // 袋口：束起来的一截，两边各一截系绳
  out.push(p.pen(earc(cx, y0 + 12 * s, 34 * s, 11 * s, 180, 360, 10), { w: 2.4, d: hd }), p.pen([[cx - 26 * s, y0 + 4 * s], [cx - 14 * s, y0 - 22 * s]], { w: 2.2, d: hd }), p.pen([[cx + 26 * s, y0 + 4 * s], [cx + 16 * s, y0 - 24 * s]], { w: 2.2, d: hd }), p.pen([[cx - 20 * s, y0 - 6 * s], [cx + 20 * s, y0 - 8 * s]], { w: 2.2, d: hd }));
  return out;
};
/** 一个球：(cx, cy) 是球心，r 是半径；col 是涂的颜色（不涂就传 null）；label 是球上的字（手写体）。fast 画得短 */
const ball = (p, cx, cy, r, col, label, o = {}) => {
  const fd = o.fast ? 0.2 : undefined;
  const out = col ? [p.blob(ell(cx, cy, r - 3, r - 3), col, { dx: 3, dy: 3, ang: -0.35, sp: 9, a: 0.72, d: fd })] : [];
  out.push(p.circle(cx, cy, r, { w: 2.6, d: fd }));
  if (label) out.push(mid(p, cx, cy + r * 0.36, r * 1.1, label, { cps: o.fast ? 1500 : 900 }));
  return out;
};
/** 转盘的边框、从圆心出发的几条半径（等分的记号是浅线；solid 是真的界线，用墨线）、圆心一个点。radii 是半径的角度（数学的度数） */
const wheelRim = (p, cx, cy, R, radii, o = {}) => {
  const out = [p.circle(cx, cy, R, { w: 2.8, d: o.fast ? 0.3 : 0.6 })];
  for (const a of radii) out.push(p.pen([[cx, cy], P(cx, cy, a, R)], o.solid ? { w: 2.4, d: o.fast ? 0.12 : 0.3 } : { w: 1.6, layer: 'light', d: o.fast ? 0.05 : 0.09 }));
  out.push(p.circle(cx, cy, 5, { w: 2.6, d: 0.08 }));
  return out;
};
/** 转盘的一块扇形涂色：从 a0 到 a1（逆时针，数学的度数） */
const sector = (p, cx, cy, R, a0, a1, col, o = {}) => {
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 12));
  return p.blob([[cx, cy], ...earc(cx, cy, R - 2, R - 2, a0, a1, n)], col, { dx: 2, dy: 2, ang: -0.3, sp: 7, a: 0.7, d: o.fast ? 0.08 : 0.3 });
};
/** 指针：转盘顶上的一个小三角，尖朝下指着转盘（top 是转盘最上面那一点） */
const pointer = (p, cx, top) => [p.blob([[cx - 10, top - 26], [cx + 10, top - 26], [cx, top + 4]], C.coral, { dx: 0, dy: 0, ang: 0, sp: 6, a: 0.6, d: 0.15 }), p.loop([[cx - 10, top - 26], [cx + 10, top - 26], [cx, top + 4]], { w: 2.2, d: 0.3, ...CORAL })];
/** 圆心角的记号：一段弧，旁边写几度（parts 是 ['120', DEG] 这样的几截） */
const degArc = (p, cx, cy, a0, a1, r, parts, size = 24) => {
  const w = row(0, parts, size).w;
  const [lx, ly] = P(cx, cy, (a0 + a1) / 2, r + 22);
  return [p.pen(earc(cx, cy, r, r, a0, a1, Math.max(6, Math.round(Math.abs(a1 - a0) / 10))), { w: 2, d: 0.3 }), writeParts(p, lx - w / 2, ly + size * 0.36, size, parts)];
};
const PIPS = { 3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]], 6: [[0.27, 0.25], [0.73, 0.25], [0.27, 0.5], [0.73, 0.5], [0.27, 0.75], [0.73, 0.75]] };
/** 一枚骰子：左上角在 (x, y)，边长 s，面上 n 个点 */
const dieIcon = (p, x, y, s, n) => [p.blob(rrect(x + 8, y + 8, s - 16, s - 16, 12), COL.slip, { dx: 0, dy: 0, ang: 0, sp: 8, a: 0.8, d: 0.12 }), p.box(x, y, s, s, 16, { w: 2.6, d: 0.35 }), ...PIPS[n].map(([u, v]) => p.blob(ell(x + u * s, y + v * s, 6, 6), C.graphite, { dx: 0, dy: 0, ang: 0, sp: 4, a: 0.9, d: 0.05 }))];
/** 一个瓶盖的侧面：(cx, cy) 是顶面椭圆的中心，s 是直径。up 为真盖口朝上（看得见里面），不然盖口朝下（顶面是实的） */
const capIcon = (p, cx, cy, s, up, o = {}) => {
  const r = s / 2, ry = s * 0.2, h = s * 0.26, d = o.fast ? 0.12 : 0.26, hd = o.fast ? 0.06 : 0.13;
  const body = [[cx - r, cy], [cx - r, cy + h], ...earc(cx, cy + h, r, ry, 180, 360, 12), [cx + r, cy + h], [cx + r, cy]];
  const out = [p.blob(body, C.mustard, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.72, d: o.fast ? 0.15 : 0.4 }), p.pen([[cx - r, cy], [cx - r, cy + h]], { w: 2.6, d: hd }), p.pen(earc(cx, cy + h, r, ry, 180, 360, 14), { w: 2.6, d }), p.pen([[cx + r, cy], [cx + r, cy + h]], { w: 2.6, d: hd }), p.circle(cx, cy, r, { ry, w: 2.6, d })];
  if (up) out.push(p.blob(ell(cx, cy, r - s * 0.13, ry - s * 0.07), COL.slip, { dx: 0, dy: 0, ang: 0, sp: 8, a: 0.95, d: o.fast ? 0.1 : 0.25 }), p.circle(cx, cy, r - s * 0.13, { ry: ry - s * 0.07, w: 1.8, d: o.fast ? 0.08 : 0.2 }));
  else out.push(p.circle(cx, cy, r - s * 0.14, { ry: ry - s * 0.08, w: 1.5, layer: 'light', d: o.fast ? 0.06 : 0.15 }));
  // 褶边：下沿一圈短线
  for (let k = 0; k < 11; k++) {
    const a = (190 + k * 16) * RAD, cs = Math.cos(a), sn = Math.sin(a);
    out.push(p.pen([[cx + cs * r, cy + h - sn * ry], [cx + cs * (r + s * 0.06), cy + h - sn * (ry + s * 0.03)]], { w: 1.8, d: 0.02 }));
  }
  return out;
};
/** 小旗子（闯关）：旗杆的下端在 (x, y) */
const flagIcon = (p, x, y) => [p.pen([[x + 14, y - 70], [x + 14, y]], { w: 2, d: 0.16 }), p.pen([[x + 14, y - 68], [x + 58, y - 68], [x + 58, y - 40], [x + 14, y - 40]], { w: 2, d: 0.22 }), p.blob([[x + 16, y - 66], [x + 56, y - 66], [x + 56, y - 42], [x + 16, y - 42]], C.coral, { dx: 0, dy: 0, ang: 0, sp: 6, a: 0.5, d: 0.1 })];

// 商场的转盘：等分成 20 个扇形，从顶上那个起顺时针红 1、黄 2、绿 4、蓝 13（课本图 3-5 的配色）。数学的度数里顺时针就是角度递减
const SHOP = Array.from({ length: 20 }, (_, k) => ({ a0: 81 - 18 * k, a1: 99 - 18 * k, col: k === 0 ? COL.red : k <= 2 ? COL.yellow : k <= 6 ? COL.green : COL.blue }));
const SHOP_RADII = SHOP.map((s) => s.a0); // 20 条半径的角度

const PAGES = [
  // 1 袋里的五个球：课题；上一节抛了四百次瓶盖；一袋五个球；五种结果每个圈一圈；等可能的结果；推理的两行；摸到 3 号球留一个问号
  {
    build(p) {
      const q = queue(p);
      const title = '等可能事件的概率';
      const TW = width(title, 56, ZH);
      const BY = 338, BX = (k) => 360 + 140 * k, BR = 48; // 五个球：球心的纵坐标、第 k 个的横坐标、半径
      q(0.3, [zh(p, 84, 86, 56, title, { cps: 1300 })], { until: 1.8 });
      q(1.9, [p.pen([[84, 98], [84 + TW, 97]], { ...CORAL, w: 3.2, d: 0.25 }), zh(p, 84 + TW + 40, 86, 44, '袋里的五个球', { ...CORAL, cps: 2200 })], { gap: 0.04, until: at('l00', '抛了四百次') - 0.1 });
      // 上一节课：抛了四百次瓶盖，才估出 0.6
      q(at('l00', '抛了四百次') - 0.1, [...card(p, 560, 124, 640, 110), ...capIcon(p, 612, 172, 52, true), zh(p, 656, 170, 24, runs('抛 400 次瓶盖，'))], { gap: 0.03, until: at('l00', '概率约为') - 0.1 });
      q(at('l00', '概率约为') - 0.1, [zh(p, 656, 206, 24, runs('才估出概率约为 0.6。'))], { gap: 0.03, until: at('l00', '太费事了') - 0.1 });
      q(at('l00', '太费事了') - 0.1, [zh(p, 1000, 206, 26, '太费事了。', { ...CORAL, cps: 1800 })], { gap: 0.05, until: at('l01', '掏出一个袋子') - 0.1 });
      // 小杰掏出一袋球
      q(at('l01', '掏出一个袋子') - 0.1, bagIcon(p, 190, 150), { gap: 0.02, until: at('l01', '里面装着五个球') - 0.1 });
      q(at('l01', '里面装着五个球') - 0.1, Array.from({ length: 5 }, (_, k) => ball(p, BX(k), BY, BR, COL.slip, String(k + 1), FAST)), { gap: 0.02, until: at('l01', '他说') - 0.1 });
      q(at('l01', '他说') - 0.1, [zh(p, 330, 262, 24, runs('小杰：摸一个球，我不用抛就能算。'), { ...CORAL, cps: 2400 })], { gap: 0.04, until: at('l02', '任意摸出一个球') - 0.1 });
      // 任意摸出一个球：从袋口到球；五种结果，念到一个圈一个
      q(at('l02', '任意摸出一个球') - 0.1, [p.arrow([[236, 150], [290, 220], [330, 292]], { d: 0.4 })], { gap: 0.05, until: at('l02', '1 号') - 0.1 });
      ['1 号', '2 号', '3 号', '4 号', '5 号'].forEach((cue, k) => {
        const next = ['2 号', '3 号', '4 号', '5 号', '五种结果'][k];
        q(at('l02', cue) - 0.1, [loopR(p, BX(k) - 54, BY - 54, 108, 108, 54, { d: 0.4 })], { gap: 0.05, until: at('l02', next) - 0.1 });
      });
      q(at('l02', '五种结果') - 0.1, [p.brace(306, 412, 668, { h: 18 }), zh(p, 84, 436, 24, runs('五种结果，每次只有一种'))], { gap: 0.04, until: at('l03', '等可能的结果') - 0.1 });
      // 等可能的结果；推理的两行
      q(at('l03', '等可能的结果') - 0.1, [wash(p, 76, 456, 190, 36, C.mustard, { a: 0.6 }), zh(p, 84, 484, 28, '等可能的结果', { ...CORAL, cps: 1800 })], { gap: 0.04, until: at('l03', '因为五个球') - 0.1 });
      q(at('l03', '因为五个球') - 0.1, [rline(p, 84, 520, 22, BEC, runs('五个球被摸到的可能性相同，摸到 1 号球是五种结果里的一种，'))], { gap: 0.04, until: at('l03', '所以摸到') - 0.1 });
      const L3 = [runs('摸到 1 号球的概率是 '), frac('1', '5'), runs('。')];
      q(at('l03', '所以摸到') - 0.1, [under(p, cell(84 + IND(22), L3, 22, 1), 554, 22), rline(p, 84, 554, 22, THR, L3)], { gap: 0.04, until: at('l04', '摸到 3 号球') - 0.1 });
      // 摸到 3 号球的概率：留一个问号
      q(at('l04', '摸到 3 号球') - 0.1, [wash(p, BX(2) - 50, BY - 50, 100, 100, C.mustard, { a: 0.5 })], { gap: 0.05, until: at('l04', '概率是多少') - 0.1 });
      const L4 = [...runs('摸到 3 号球：'), 'P = '];
      q(at('l04', '概率是多少') - 0.1, [writeRow(p, 760, 554, 26, L4, { ...CORAL }), qm(p, 760 + row(760, L4, 26).w + 4, 554, 34)], { gap: 0.04, until: span('l04')[1] + 0.3 });
    },
  },
  // 2 概率公式：一般的话写在一张纸片上（试验有 n 种等可能的结果，事件 A 包含 m 种，P(A) = m/n），第二遍说「因为…所以…」时在两行前面补上记号；
  // 摸到 1 号球的例子；一排五个大球等学生点一点；小杰的游戏
  {
    build(p) {
      const q = queue(p);
      const KX = 132, KY = [184, 246], KS = [26, 34]; // 纸片里两行的起点（给 ∵ ∴ 留了一截）和字号
      const L1 = runs('试验有 n 种等可能的结果，事件 A 包含其中的 m 种，');
      const L2 = [...runs('那么事件 A 的概率记作 '), 'P(A) = ', frac('m', 'n')];
      const EX = [...runs('摸到 1 号球：n '), '=  ', '5', runs('，m '), '=  ', '1', runs('，'), 'P = ', frac('1', '5')];
      const BX = (k) => 240 + 200 * k, BY = 440, BR = 64; // 一排大球（点一点的热点按这个位置定：video.json 的 spots）
      q(SC.formula + 0.3, [zh(p, 84, 72, 36, '概率公式', { cps: 1600 })], { until: at('l05', '如果一个试验') - 0.2 });
      q(at('l05', '如果一个试验') - 0.1, [...card(p, 84, 132, 1116, 170), writeRow(p, KX, KY[0], KS[0], L1)], { gap: 0.03, until: at('l05', '那么事件') - 0.2 });
      q(at('l05', '那么事件') - 0.1, writeRow(p, KX, KY[1], KS[1], L2), { gap: 0.02, until: at('l05', '记作') - 0.1 });
      q(at('l05', '记作') - 0.1, [under(p, cells(KX, L2, KS[1], 3, 4), KY[1], KS[1], { a: 0.65 })], { gap: 0.05, until: at('l06', '因为试验') - 0.1 });
      // 第二遍：因为…所以…，两行前面补上记号
      q(at('l06', '因为试验') - 0.1, [becSym(p, 108, KY[0], KS[0], CORAL)], { gap: 0.05, until: at('l06', '所以') - 0.1 });
      q(at('l06', '所以') - 0.1, [thrSym(p, 108, KY[1], KS[1], CORAL)], { gap: 0.05, until: at('l06', '摸到 1 号球') - 0.1 });
      // 例子：摸到 1 号球
      q(at('l06', '摸到 1 号球') - 0.1, writeRow(p, 84, 340, 24, EX), { gap: 0.02, until: at('l06', 'm 是 1') - 0.1 });
      q(at('l06', 'm 是 1') - 0.1, [under(p, cells(84, EX, 24, 11, 12), 340, 24, { a: 0.65 })], { gap: 0.05, until: at('l07', '小杰提议') - 0.1 });
      // 小杰的游戏：五个球先摆出来（趁他说话的时候画），规则写在下面；哪几个是小杰赢，留给学生点
      q(at('l07', '小杰提议') - 0.1, Array.from({ length: 5 }, (_, k) => ball(p, BX(k), BY, BR, COL.slip, String(k + 1))), { gap: 0.03, until: at('l07', '摸到 1 号') - 0.1 });
      q(at('l07', '摸到 1 号') - 0.1, [zh(p, 84, 548, 24, runs('摸到 1 号、2 号或 3 号球算小杰赢，摸到 4 号或 5 号球算小敏赢。'))], { gap: 0.04, until: at('l08', '包含哪几种结果') - 0.1 });
      const L8 = [...runs('小杰赢 '), '=  '];
      q(at('l08', '包含哪几种结果') - 0.1, [writeRow(p, 900, 548, 28, [...L8, '?'], { ...CORAL }), qm(p, 1160, 468, 64)], { gap: 0.05, until: span('l08')[1] + 0.3 });
    },
  },
  // 3 两个红球三个白球：上一题的答案；换一袋球（红 2 白 3），各人赢的是哪几个；小敏说各占一半、小杰说等可能的是每一个球；推理的两行；掷骰子的两种结果留给学生选
  {
    build(p) {
      const q = queue(p);
      const RB = [190, 320], WB = [470, 600, 730], BY = 230, BR = 50;
      q(SC.red + 0.3, [zh(p, 84, 72, 36, '两个红球三个白球', { cps: 1600 })], { until: at('l09', '小杰赢的概率') - 0.2 });
      // 上一题的答案
      const TOP = [runs('小杰赢 '), 'P = ', frac('3', '5'), runs('，小敏赢 '), 'P = ', frac('2', '5'), runs('。')];
      q(at('l09', '小杰赢的概率') - 0.1, [wash(p, 76, 102, row(84, TOP, 24).w + 8, 40, C.mustard, { a: 0.6 }), writeRow(p, 84, 132, 24, TOP)], { gap: 0.04, until: at('l09', '她换了一袋球') - 0.1 });
      // 换一袋球：两个红球、三个白球
      q(at('l09', '两个红球') - 0.1, RB.map((x) => ball(p, x, BY, BR, COL.red, null, FAST)), { gap: 0.02, until: at('l09', '三个白球') - 0.1 });
      q(at('l09', '三个白球') - 0.1, WB.map((x) => ball(p, x, BY, BR, COL.slip, null, FAST)), { gap: 0.02, until: at('l09', '摸到红球小敏赢') - 0.1 });
      q(at('l09', '摸到红球小敏赢') - 0.1, [p.brace(140, 304, 230, { h: 20 }), midZh(p, 255, 344, 22, '小敏赢')], { gap: 0.03, until: at('l09', '摸到白球小杰赢') - 0.1 });
      q(at('l09', '摸到白球小杰赢') - 0.1, [p.brace(420, 304, 360, { h: 20 }), midZh(p, 600, 344, 22, '小杰赢')], { gap: 0.03, until: at('l10', '小敏说') - 0.1 });
      // 小敏说各占一半；小杰说等可能的是每一个球
      const S1 = [runs('小敏：只有红球和白球两种结果，'), ['各占一半', ZH], runs('，这次公平了。')]; // 要垫色块的那几个字单独一截
      q(at('l10', '小敏说') - 0.1, writeRow(p, 84, 388, 24, S1), { gap: 0.02, until: at('l10', '各占一半') - 0.1 });
      q(at('l10', '各占一半') - 0.1, [under(p, cells(84, S1, 24, 1, 1), 388, 24, { a: 0.6 })], { gap: 0.05, until: at('l10', '小杰摇摇头') - 0.1 });
      const S2 = [runs('小杰：不对，等可能的是'), ['每一个球', ZH], runs('，不是每一种颜色。')];
      q(at('l10', '小杰摇摇头') - 0.1, writeRow(p, 84, 428, 24, S2, CORAL), { gap: 0.02, until: at('l10', '每一个球') - 0.1 });
      q(at('l10', '每一个球') - 0.1, [under(p, cells(84, S2, 24, 1, 1), 428, 24, { a: 0.6 })], { gap: 0.05, until: at('l11', '因为五个球') - 0.1 });
      // 推理的两行
      q(at('l11', '因为五个球') - 0.1, [rline(p, 84, 474, 22, BEC, runs('五个球被摸到的可能性相同，红球有 2 个、白球有 3 个，'))], { gap: 0.04, until: at('l11', '所以摸到红球') - 0.1 });
      const L11 = [runs('摸到红球的概率是 '), frac('2', '5'), runs('，摸到白球的概率是 '), frac('3', '5'), runs('，可能性不相同。')];
      q(at('l11', '所以摸到红球') - 0.1, [under(p, cells(84 + IND(22), L11, 22, 1, 1), 512, 22, { a: 0.6 }), rline(p, 84, 512, 22, THR, L11)], { gap: 0.04, until: at('l12', '掷骰子') - 0.1 });
      // 掷骰子：点数是 6 和点数不是 6，是不是等可能，留给学生选
      q(at('l12', '掷骰子') - 0.1, dieIcon(p, 860, 360, 100, 6), { gap: 0.02, until: at('l12', '点数是 6') + 0.6 });
      q(at('l12', '点数不是 6') - 0.1, [...dieIcon(p, 1040, 360, 100, 3), midZh(p, 910, 496, 20, runs('点数是 6')), midZh(p, 1090, 496, 20, runs('点数不是 6'))], { gap: 0.03, until: at('l12', '是等可能的结果吗') - 0.1 });
      const L12 = runs('点数是 6 和点数不是 6，是等可能的结果吗');
      q(at('l12', '是等可能的结果吗') - 0.1, [writeRow(p, 84, 552, 24, [...L12, '?']), qm(p, 1176, 420, 44)], { gap: 0.05, until: span('l12')[1] + 0.3 });
    },
  },
  // 4 转盘上的概率：商场的转盘 20 等份，数扇形算四种颜色；推理的两行；不等分的转盘红色 120°，白色等分成 2 份，3 个相同的扇形；直接用圆心角除以 360°；90° 的留给学生填
  {
    build(p) {
      const q = queue(p);
      const WA = [250, 290, 150], WB = [1100, 480, 90], WC = [1080, 220, 80]; // 三个转盘：球心 x、y、半径
      const BX = 430; // 底下几行文字的起点
      const RX = 640, RY = [150, 196, 242, 288]; // 右边四种颜色：概率从 RX 起、四行的基线
      q(SC.wheel + 0.3, [zh(p, 84, 72, 36, '转盘上的概率', { cps: 1600 })], { until: at('l13', '商场门口') - 0.2 });
      // 商场的转盘：边框和 20 条半径，再按说的顺序涂色
      q(at('l13', '商场门口') - 0.1, wheelRim(p, WA[0], WA[1], WA[2], SHOP_RADII), { gap: 0.02, until: at('l13', '红色 1 个') - 0.1 });
      [['红色 1 个', '黄色 2 个', 0, 1], ['黄色 2 个', '绿色 4 个', 1, 3], ['绿色 4 个', '蓝色 13 个', 3, 7], ['蓝色 13 个', '指针落在', 7, 20]].forEach(([c0, c1, k0, k1]) => {
        q(at('l13', c0) - 0.1, SHOP.slice(k0, k1).map((s) => sector(p, WA[0], WA[1], WA[2], s.a0, s.a1, s.col, FAST)), { gap: 0.01, until: at('l13', c1) - 0.1 });
      });
      q(at('l13', '指针落在') - 0.1, [...pointer(p, WA[0], WA[1] - WA[2]), zh(p, 272, 128, 20, '指针')], { gap: 0.03, until: at('l13', '可能性相同') - 0.1 });
      q(at('l13', '可能性相同') - 0.1, [midZh(p, WA[0], 468, 20, runs('每个扇形可能性相同'))], { gap: 0.03, until: at('l14', '因为 20 个扇形') - 0.1 });
      // 推理的两行；四种颜色的概率
      const ROWS = [
        ['红色 1 个', ['1', '20'], null],
        ['黄色 2 个', ['2', '20'], ['1', '10']],
        ['绿色 4 个', ['4', '20'], ['1', '5']],
        ['蓝色 13 个', ['13', '20'], null],
      ];
      q(at('l14', '因为 20 个扇形') - 0.1, [rline(p, 450, 340, 22, BEC, runs('20 个扇形一样大，指针落在每个扇形的可能性相同，'))], { gap: 0.04, until: at('l14', '红色只有 1 个') - 0.1 });
      q(at('l14', '红色只有 1 个') - 0.1, [zh(p, RX, RY[0], 24, runs(ROWS[0][0])), writeRow(p, 760, RY[0], 24, ['P = ', frac(...ROWS[0][1])])], { gap: 0.03, until: at('l14', '所以落在红色区域') - 0.1 });
      q(at('l14', '所以落在红色区域') - 0.1, [rline(p, 450, 376, 22, THR, [runs('落在红色区域的概率是 '), frac('1', '20'), runs('。')])], { gap: 0.04, until: at('l15', '黄色 2 个') - 0.1 });
      ROWS.slice(1).forEach(([nm, f1, f2], i) => {
        const cue = at('l15', nm), next = i < 2 ? at('l15', ROWS[i + 2][0]) : at('l16', '转盘不一定等分');
        q(cue - 0.1, [zh(p, RX, RY[i + 1], 24, runs(nm)), writeRow(p, 760, RY[i + 1], 24, ['P = ', frac(...f1), ...(f2 ? [' = ', frac(...f2)] : [])])], { gap: 0.03, until: next - 0.1 });
      });
      // 不等分的转盘：红色 120°，白色 240°
      q(at('l16', '圆心角是 120°') - 0.1, [wheelRim(p, WB[0], WB[1], WB[2], [0, 120], { solid: true }), sector(p, WB[0], WB[1], WB[2], 0, 120, COL.red)], { gap: 0.02, until: at('l16', '白色区域是 240°') - 0.1 });
      q(at('l16', '白色区域是 240°') - 0.1, [degArc(p, WB[0], WB[1], 0, 120, 34, ['120', DEG]), writeRow(p, BX, 432, 24, [...runs('转盘不一定等分：红色 '), '120', DEG, ...runs('，白色 '), '240', DEG, runs('。')])], { gap: 0.03, until: at('l16', '把白色区域等分成') - 0.1 });
      q(at('l16', '把白色区域等分成') - 0.1, [...p.dash([[WB[0], WB[1]], P(WB[0], WB[1], 240, WB[2])], { w: 2.2, step: 8, d: 0.03 })], { gap: 0.01, until: at('l16', '3 个相同的扇形') - 0.1 });
      q(at('l16', '3 个相同的扇形') - 0.1, [zh(p, BX, 468, 22, runs('把白色区域等分成 2 份，转盘等分成 3 个相同的扇形。'))], { gap: 0.03, until: at('l17', '因为转盘等分成') - 0.1 });
      // 推理的两行
      q(at('l17', '因为转盘等分成') - 0.1, [rline(p, BX, 504, 22, BEC, runs('转盘等分成 3 个相同的扇形，每个扇形的可能性相同，'))], { gap: 0.04, until: at('l17', '所以落在红色区域') - 0.1 });
      const L17 = [...pOf('红'), '= ', frac('1', '3')]; // 这一行只有记号后的手写体和分数，中文那一截由 pOf 拆开
      q(at('l17', '所以落在红色区域') - 0.1, [under(p, cells(BX + IND(22), L17, 22, 3, 4), 540, 22, { a: 0.65 }), rline(p, BX, 540, 22, THR, L17)], { gap: 0.04, until: at('l18', '也可以直接算') - 0.1 });
      // 直接算：圆心角 ÷ 360°
      const L18a = [...runs('直接算：'), 'P = ', ...runs('圆心角 '), DIV, '360', DEG];
      q(at('l18', '也可以直接算') - 0.1, writeRow(p, 84, 500, 24, L18a), { gap: 0.02, until: at('l18', '120° 除以') - 0.1 });
      const L18b = ['120', DEG, ' ', DIV, ' ', '360', DEG, ' = ', frac('1', '3')];
      q(at('l18', '120° 除以') - 0.1, [under(p, cell(84, L18b, 26, 8), 540, 26, { a: 0.65 }), writeRow(p, 84, 540, 26, L18b)], { gap: 0.02, until: at('l19', '圆心角是 90°') - 0.1 });
      // 90° 的转盘：留给学生填
      q(at('l19', '圆心角是 90°') - 0.1, [wheelRim(p, WC[0], WC[1], WC[2], [0, 90], { solid: true }), sector(p, WC[0], WC[1], WC[2], 0, 90, COL.red)], { gap: 0.02, until: at('l19', '指针落在红色区域') - 0.1 });
      q(at('l19', '指针落在红色区域') - 0.1, [degArc(p, WC[0], WC[1], 0, 90, 26, ['90', DEG], 22), qm(p, 1178, 230, 44)], { gap: 0.05, until: span('l19')[1] + 0.3 });
    },
  },
  // 5 公平的游戏：一袋球 2 红 2 白，摸到红球小敏赢、白球小杰赢；推理的两行；用 7 个球行不行，留给学生选
  {
    build(p) {
      const q = queue(p);
      const RB = [300, 460], WB = [620, 780], BY = 200, BR = 54;
      q(SC.fair + 0.3, [zh(p, 84, 72, 36, '公平的游戏', { cps: 1600 })], { until: at('l20', '小杰拿出一袋球') - 0.2 });
      q(at('l20', '小杰拿出一袋球') - 0.1, bagIcon(p, 1100, 150, 0.7), { gap: 0.02, until: at('l20', '两个红球') - 0.1 });
      q(at('l20', '两个红球') - 0.1, RB.map((x) => ball(p, x, BY, BR, COL.red, null, FAST)), { gap: 0.02, until: at('l20', '两个白球') - 0.1 });
      q(at('l20', '两个白球') - 0.1, WB.map((x) => ball(p, x, BY, BR, COL.slip, null, FAST)), { gap: 0.02, until: at('l20', '摸到红球小敏赢') - 0.1 });
      q(at('l20', '摸到红球小敏赢') - 0.1, [p.brace(246, 266, 268), midZh(p, 380, 316, 22, '小敏赢')], { gap: 0.03, until: at('l20', '摸到白球小杰赢') - 0.1 });
      q(at('l20', '摸到白球小杰赢') - 0.1, [p.brace(566, 266, 268), midZh(p, 700, 316, 22, '小杰赢')], { gap: 0.03, until: at('l21', '因为 4 个球') - 0.1 });
      // 推理的两行
      q(at('l21', '因为 4 个球') - 0.1, [rline(p, 84, 372, 24, BEC, runs('4 个球被摸到的可能性相同，红球 2 个、白球 2 个，'))], { gap: 0.04, until: at('l21', '所以两个人') - 0.1 });
      const L21 = [runs('两个人获胜的概率都是 '), frac('1', '2'), runs('，'), ['游戏对双方公平', ZH], runs('。')];
      q(at('l21', '所以两个人') - 0.1, [under(p, cells(84 + IND(24), L21, 24, 3, 3), 416, 24, { a: 0.65 }), rline(p, 84, 416, 24, THR, L21)], { gap: 0.04, until: at('l22', '用 7 个球') - 0.1 });
      // 用 7 个球行不行：留给学生选
      q(at('l22', '用 7 个球') - 0.1, Array.from({ length: 7 }, (_, k) => ball(p, 130 + 58 * k, 500, 24, COL.slip, null, FAST)), { gap: 0.01, until: at('l22', '各一半') - 0.1 });
      q(at('l22', '各一半') - 0.1, [writeRow(p, 540, 508, 24, runs('用 7 个球，红球和白球各一半'), { ...CORAL }), qm(p, 540 + row(540, runs('用 7 个球，红球和白球各一半'), 24).w + 4, 508, 34)], { gap: 0.04, until: span('l22')[1] + 0.3 });
    },
  },
  // 6 小结：上一题的答案（不能，7 ÷ 2 = 3.5）；小结五条；接下来动手的四样
  {
    build(p) {
      const q = queue(p);
      q(SC.recap + 0.1, [wash(p, 74, 74, 110, 38, C.mustard, { a: 0.6 }), zh(p, 84, 104, 30, '不能。', { ...CORAL, cps: 1500 })], { until: at('l23', '红球和白球不可能一样多') - 0.1 });
      q(at('l23', '红球和白球不可能一样多') - 0.1, [rline(p, 84, 146, 22, BEC, runs('7 个球里红球和白球不可能一样多，'))], { gap: 0.04, until: at('l23', '所以用 7 个球') - 0.1 });
      const DIV7 = ['7', DIV, '2', ' = ', '3.5'];
      q(at('l23', '所以用 7 个球') - 0.1, [rline(p, 84, 180, 22, THR, runs('用 7 个球做不到；各占一半，球的个数得是偶数。')), under(p, cell(900, DIV7, 28, 4), 182, 28, { a: 0.65 }), writeRow(p, 900, 182, 28, DIV7)], { gap: 0.04, until: at('l24', '小结') - 0.1 });
      // 小结五条
      q(at('l24', '小结') - 0.1, [zh(p, 84, 240, 36, '小结', { cps: 1600 })], { gap: 0.04, until: at('l24', '等可能的结果') - 0.2 });
      q(at('l24', '等可能的结果') - 0.2, [zh(p, 84, 286, 22, runs('一、等可能的结果：每次有且只有一种出现，每种的可能性相同。'))], { gap: 0.03, until: at('l24', '二') - 0.1 });
      q(at('l24', '二') - 0.1, writeRow(p, 84, 320, 22, [...runs('二、n 种等可能的结果里，事件 A 包含 m 种，'), 'P(A) = ', frac('m', 'n'), runs('。')]), { gap: 0.03, until: at('l25', '三') - 0.1 });
      q(at('l25', '三') - 0.1, [zh(p, 84, 354, 22, runs('三、数的是每一个球、每一个扇形，不是每一种颜色。'))], { gap: 0.03, until: at('l25', '四') - 0.1 });
      q(at('l25', '四') - 0.1, writeRow(p, 84, 388, 22, [...runs('四、转盘上的概率 '), '= ', ...runs('圆心角 '), DIV, '360', DEG, runs('。')]), { gap: 0.03, until: at('l25', '五') - 0.1 });
      q(at('l25', '五') - 0.1, [zh(p, 84, 422, 22, runs('五、游戏公平：双方获胜的概率相等。'))], { gap: 0.03, until: at('l26', '接下来动手') - 0.1 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      q(at('l26', '接下来动手') - 0.1, [zh(p, 84, 462, 22, '接下来动手：', { ...CORAL, cps: 2000 })], { gap: 0.03, until: at('l26', '摸一摸') - 0.3 });
      const names = ['摸一摸', '装一装', '涂一涂', '等可能闯关'];
      const cues = names.map((s) => at('l26', s));
      const pos = [[100, 486, 160], [340, 486, 500], [600, 486, 680], [826, 546, 900]]; // 小图的位置，名字的起点
      const icon = [
        (x, y) => bagIcon(p, x + 28, y, 0.28, FAST),
        (x, y) => [ball(p, x + 22, y + 40, 20, COL.red, null, FAST), ball(p, x + 70, y + 40, 20, COL.slip, null, FAST), ball(p, x + 118, y + 40, 20, COL.red, null, FAST)],
        (x, y) => [...wheelRim(p, x + 30, y + 34, 30, [90, 210, 330], FAST), sector(p, x + 30, y + 34, 30, 90, 210, COL.red, FAST), sector(p, x + 30, y + 34, 30, 210, 330, COL.yellow, FAST)],
        (x, y) => flagIcon(p, x, y),
      ];
      icon.forEach((draw, i) => {
        const [x, y, nx] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, nx, 538, 24, names[i])], { gap: 0.02, until: cues[i] + 0.9 });
      });
    },
  },
];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去。每一段的字都不少，都不推近。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  [0.0, 0, 640, 360, 1.0, -0.6],
  [SC.formula - 0.2, 0, 640, 360, 1.0, 0.6],
  [SC.formula + 0.3, 1, 640, 360, 1.0, -0.6, 'g'],
  [SC.red - 0.2, 1, 640, 360, 1.0, 0.6],
  [SC.red + 0.3, 2, 640, 360, 1.0, -0.6, 'g'],
  [SC.wheel - 0.2, 2, 640, 360, 1.0, 0.6],
  [SC.wheel + 0.3, 3, 640, 360, 1.0, -0.6, 'g'],
  [SC.fair - 0.2, 3, 640, 360, 1.0, 0.6],
  [SC.fair + 0.3, 4, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap - 0.2, 4, 640, 360, 1.0, 0.6],
  [SC.recap + 0.3, 5, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap + 60.0, 5, 640, 360, 1.0, 0.6],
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
