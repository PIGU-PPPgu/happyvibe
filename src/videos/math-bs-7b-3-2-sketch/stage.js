// 频率的稳定性 · 开场讲解，平板速写版：分镜。《一枚瓶盖，该信谁的》
// 课间小敏和小杰抛一个瓶盖：小敏说盖口向上、盖口向下可能性一样大，小杰不同意。各抛 20 次，一个 0.45、一个 0.6，谁也说服不了谁；
// 合全班的试验，折线从 200 次起平稳在 0.6 附近，这就是频率的稳定性，小杰赢的是全班的 400 次。再掷硬币：全班的折线、七位数学家的数据都往 0.5 靠。
// 用频率稳定的那个常数刻画可能性大小，这就是概率；用频率估计概率，次数要多，小明 4 次的 0.75 作不了数。
// 片子分六块，前五块讲完停下让学生做题（video.json 的 chapters、tasks）：
//   1 两个人抛瓶盖 → 填一填；2 全班一起抛 → 点一点；3 掷硬币 → 选一选；4 概率 → 点一点；5 想一想 → 选一选；6 小结。
// 凡是推一步的地方，纸面上写成推理的两行：∵ 一行、∴ 一行，讲解词也说「因为…所以…」。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 第 2 块的两场（all、stable）画在同一张纸上：点一点做完，虚线和「小杰赢了」接着画在刚才那张折线图上。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000）。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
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
const COL = { slip: '#fbf7ee', silver: '#dfe3e8' };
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

// ---------- 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者是手画的东西（字体子集里没有的 ∵、∴，还有分数） ----------
/** ∵ 和 ∴：三个点（画实）。坐标是相对字号的比例：x 往右，y 从基线往上 */
const three = (p, x, y, s, pts, o = {}) => pts.map(([u, v]) => p.circle(x + s * u, y - s * v, s * 0.105, { w: s * 0.12, wob: 0.2, d: 0.05, ...o }));
/** 因为的记号 ∵：上面两个点，下面一个 */
const becSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.2, 0.66], [0.46, 0.66], [0.33, 0.3]], o);
/** 所以的记号 ∴：上面一个点，下面两个 */
const thrSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.33, 0.66], [0.2, 0.3], [0.46, 0.3]], o);
const BEC = { w: 0.8, draw: (p, x, y, s, o) => becSym(p, x, y, s, o) };
const THR = { w: 0.8, draw: (p, x, y, s, o) => thrSym(p, x, y, s, o) };
/** 间隔号「·」：龙藏体里没有这个字，手画一个点（德·摩根） */
const DOT = { w: 0.5, draw: (p, x, y, s, o = {}) => p.circle(x + s * 0.25, y - s * 0.3, s * 0.03, { w: s * 0.16, d: 0.04, ...o }) };
/** 带间隔号的名字拆成几截：名字走龙藏体，点手画 */
const nameRuns = (nm) => nm.split('·').map(runs).reduce((acc, r, i) => (i ? [...acc, DOT, ...r] : r), []);
/** 分数 a/b：分子、一横、分母，竖着占一行。w 是字号的几倍（分子分母哪个宽按哪个算） */
const frac = (a, b) => {
  const k2 = a.length + b.length <= 2 ? 0.95 : 0.85; // 单个字母的分数（m/n）写大一点
  const fw = (s) => Math.max(width(a, s * k2), width(b, s * k2)) / s + 0.16;
  return {
    w: fw,
    draw: (p, x, y, s, o = {}) => {
      const fs = s * k2, l = o.layer ? { layer: o.layer } : {}, w = s * fw(s);
      return [tx(p, x + (w - width(a, fs)) / 2, y - s * 0.16, fs, a, l), p.pen([[x, y - s * 0.02], [x + w, y - s * 0.04]], { w: 2.2, d: 0.1, ...l }), tx(p, x + (w - width(b, fs)) / 2, y + s * 0.66, fs, b, l)];
    },
  };
};
const isGlyph = (g) => !!(g && g.draw);
const gw = (g, s) => (isGlyph(g) ? s * (typeof g.w === 'function' ? g.w(s) : g.w) : width(g, s));
const mark = (g, p, x, y, s, o) => (isGlyph(g) ? g.draw(p, x, y, s, o) : tx(p, x, y, s, g, o));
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
/** 一行里中文那几截按 3200 写（推理的一行中文多，按 2600 写赶不上下一句的「∴」），其余的截照写 */
const writeRow = (p, x0, y, size, parts, o = {}) => {
  const r = row(x0, parts, size);
  return parts.map((g, i) => (Array.isArray(g) && g[1] === ZH ? zh(p, r.xs[i], y, size, g, o.layer ? { cps: 3200, layer: o.layer } : { cps: 3200 }) : mark(g, p, r.xs[i], y, size, o)));
};
/** 一行里第 i 截的起点和宽度（给垫色块用） */
const cell = (x0, parts, size, i) => {
  const r = row(x0, parts, size);
  return [r.xs[i], gw(parts[i], size)];
};
/** 推理的一行：∵ 或 ∴ 开头（lead 是 BEC 或 THR） */
const rline = (p, x0, y, size, lead, parts, o = {}) => writeRow(p, x0, y, size, [lead, ...parts], o);
/** 没有记号的一行（接着上一行往下说） */
const line = (p, x0, y, size, text, o = {}) => writeRow(p, x0, y, size, runs(text), o);
/** 推理的第二行里，记号后面第一截的起点 */
const IND = (size) => size * 0.8;

// ---------- 瓶盖、硬币、小旗 ----------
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
const PIPS7 = [[0, -0.5], [-0.45, -0.17], [0.45, -0.17], [0, 0.16], [-0.45, 0.5], [0, 0.5], [0.45, 0.5]];
/** 一枚硬币：up 为真正面朝上（中间写着 1），不然正面朝下（七个点） */
const coinIcon = (p, cx, cy, r, up, o = {}) => {
  // fast：一排小硬币只画圈和中间的记号，不涂色、不画内圈
  const out = o.fast ? [p.circle(cx, cy, r, { w: 2, d: 0.08 })] : [p.blob(ell(cx, cy, r - 2, r - 2), COL.silver, { dx: 0, dy: 0, ang: 0, sp: 8, a: 0.85, d: 0.25 }), p.circle(cx, cy, r, { w: 2.6, d: 0.24 }), p.circle(cx, cy, r * 0.82, { w: 1.4, layer: 'light', d: 0.14 })];
  if (up) out.push(mid(p, cx, cy + r * 0.36, r * 1.15, '1', { cps: o.fast ? 3000 : 900 }));
  else out.push(...PIPS7.map(([u, v]) => p.circle(cx + u * r, cy + v * r, r * 0.08, { w: r * 0.1, d: 0.02 })));
  return out;
};
/** 小旗子（闯关）：旗杆的下端在 (x, y) */
const flagIcon = (p, x, y) => [p.pen([[x + 14, y - 70], [x + 14, y]], { w: 2, d: 0.16 }), p.pen([[x + 14, y - 68], [x + 58, y - 68], [x + 58, y - 40], [x + 14, y - 40]], { w: 2, d: 0.22 }), p.blob([[x + 16, y - 66], [x + 56, y - 66], [x + 56, y - 42], [x + 16, y - 42]], C.coral, { dx: 0, dy: 0, ang: 0, sp: 6, a: 0.5, d: 0.1 })];
/** 一张小小的折线图和一条估计线（估一估）：两条轴的交点在 (x + 4, y) */
const chartIcon = (p, x, y) => [p.pen([[x + 4, y - 66], [x + 4, y], [x + 56, y]], { w: 2, d: 0.14 }), p.pen([[x + 8, y - 30], [x + 18, y - 44], [x + 28, y - 34], [x + 38, y - 38], [x + 48, y - 36], [x + 54, y - 37]], { w: 2, d: 0.16 }), ...p.dash([[x + 6, y - 37], [x + 54, y - 37]], { layer: 'coral', step: 6, w: 1.6, d: 0.03 })];

// ---------- 折线统计图 ----------
const NS = [40, 80, 120, 160, 200, 240, 280, 320, 360, 400];
const G_ALL = { L: 120, R: 600, T: 150, B: 490, xs: NS, xmax: 400, yn: [134, 176] }; // 全班抛瓶盖的图（第 2 段左半）；yn 是竖轴名字「频率」的位置
const F_ALL = [0.525, 0.65, 0.617, 0.631, 0.605, 0.608, 0.604, 0.606, 0.603, 0.605];
const G_COIN = { L: 140, R: 620, T: 340, B: 520, xs: NS, xmax: 400, yn: [154, 366] }; // 全班掷硬币的图（第 3 段左下）
const F_COIN = [0.575, 0.55, 0.475, 0.519, 0.505, 0.496, 0.511, 0.497, 0.506, 0.498];
/** 图的坐标：原点在左下 (L, B)，x 轴按 n/xmax 铺到 R，y 轴 0 到 1 铺到 T */
const X = (g, n) => g.L + (n / g.xmax) * (g.R - g.L);
const Y = (g, v) => g.B - v * (g.B - g.T);
const pt = (g, i, f) => [X(g, g.xs[i]), Y(g, f[i])];
const str = (v) => String(v);
const f3 = (v) => v.toFixed(3); // 频率统一写三位小数（0.650 不写成 0.65）
/** 两条轴：竖轴从下往上、横轴从左往右，头上各一个箭头；竖轴 0 到 1 每隔 0.2 一格（浅线），横轴每个 n 一个刻度 */
const axes = (p, g, o = {}) => {
  const k = o.fast ? 0.5 : 1, { L, R, T, B } = g;
  const out = [p.pen([[L, B + 6], [L, T - 16]], { w: 2.6, d: 0.5 * k }), p.pen([[L, T - 16], [L - 6, T - 4]], { w: 2.4, d: 0.1 * k }), p.pen([[L, T - 16], [L + 6, T - 4]], { w: 2.4, d: 0.1 * k }), p.pen([[L - 6, B], [R + 28, B]], { w: 2.6, d: 0.5 * k }), p.pen([[R + 28, B], [R + 16, B - 6]], { w: 2.4, d: 0.1 * k }), p.pen([[R + 28, B], [R + 16, B + 6]], { w: 2.4, d: 0.1 * k })];
  for (let i = 0; i <= 5; i++) {
    const v = i / 5, y = Y(g, v), lb = i === 0 ? '0' : i === 5 ? '1' : `0.${i * 2}`;
    out.push(p.pen([[L - 5, y], [L + 5, y]], { w: 2, d: 0.06 * k }), p.light([[L, y], [R, y]], { w: 1.2, d: 0.15 * k }), txr(p, L - 12, y + 6, 18, lb, { layer: 'light', cps: 2400 }));
  }
  g.xs.forEach((n) => out.push(p.pen([[X(g, n), B - 5], [X(g, n), B + 5]], { w: 2, d: 0.06 * k }), mid(p, X(g, n), B + 24, 18, str(n), { cps: 2400 })));
  out.push(zh(p, g.yn[0], g.yn[1], 20, '频率', { cps: 2600 }), zh(p, R + 38, B + 24, 20, '次数', { cps: 2600 }));
  return out;
};
/** 折线的第 i 到 i + 1 段，和这一段末尾的点 */
const seg = (p, g, f, i, o = {}) => [p.pen([pt(g, i, f), pt(g, i + 1, f)], { w: 2.8, d: o.fast ? 0.08 : 0.22 }), p.circle(...pt(g, i + 1, f), 3.6, { w: 3.2, d: 0.05 })];
/** 从第 i 点一笔画到最后一笔，后面的点补上 */
const segRest = (p, g, f, i) => [p.pen(Array.from({ length: f.length - i }, (_, k) => pt(g, i + k, f)), { w: 2.8 }), ...Array.from({ length: f.length - i - 1 }, (_, k) => p.circle(...pt(g, i + k + 1, f), 3.6, { w: 3.2, d: 0.04 }))];
/** 一个点旁边的数（默认在点的上面） */
const lab = (p, x, y, text, below = false, o = {}) => mid(p, x, y + (below ? 26 : -10), 20, text, { cps: 1400, ...o });
/** 竖轴上某个刻度旁边那条珊瑚色的虚线，和圈住刻度的一圈 */
const refLine = (p, g, v) => [...p.dash([[g.L, Y(g, v)], [g.R, Y(g, v)]], { layer: 'coral', step: 12, w: 2, d: 0.03 }), loopR(p, g.L - 46, Y(g, v) - 22, 46, 36, 6, { d: 0.3 })];

const PAGES = [
  // 1 两个人抛瓶盖：课题；两种落法；各抛 20 次的表；小敏的频率（推理）；小杰的频率留一个问号
  {
    build(p) {
      const q = queue(p);
      const title = '频率的稳定性';
      const TW = width(title, 56, ZH);
      const CX = 210, CS = 150; // 两个瓶盖：顶面中心的横坐标、直径
      const COLS = [590, 880, 1170], ROWY = [258, 316]; // 表：名字、试验总次数（右端）、盖口向上的次数（右端）；两行的基线
      q(0.3, [zh(p, 84, 86, 56, title, { cps: 1300 })], { until: 1.8 });
      q(1.9, [p.pen([[84, 98], [84 + TW, 97]], { ...CORAL, w: 3.2, d: 0.25 }), zh(p, 84 + TW + 40, 86, 44, '两个人抛瓶盖', { ...CORAL, cps: 2200 })], { gap: 0.04, until: at('l00', '瓶盖落地') - 0.1 });
      // 两种落法
      q(at('l00', '瓶盖落地') - 0.1, capIcon(p, CX, 196, CS, true), { gap: 0.02, until: at('l00', '盖口向上') - 0.1 });
      q(at('l00', '盖口向上') - 0.1, [zh(p, 330, 206, 28, '盖口向上')], { gap: 0.02, until: at('l00', '盖口向下') - 0.1 });
      q(at('l00', '盖口向下') - 0.1, [...capIcon(p, CX, 350, CS, false), zh(p, 330, 360, 28, '盖口向下')], { gap: 0.02, until: at('l01', '可能性一样大') - 0.1 });
      // 小敏说一样大：两个瓶盖一起圈起来；小杰说盖口向上更多：箭头指上面那个
      q(at('l01', '可能性一样大') - 0.1, [loopR(p, 96, 146, 380, 290, 18), qm(p, 500, 186, 44)], { gap: 0.1, until: at('l01', '小杰不同意') - 0.1 });
      q(at('l01', '小杰不同意') - 0.1, [p.arrow([[540, 322], [478, 246]], { d: 0.4 }), zh(p, 486, 348, 24, '更多', { ...CORAL, cps: 1800 })], { gap: 0.05, until: at('l01', '两人决定') - 0.2 });
      // 表：名字、试验总次数、盖口向上的次数
      q(at('l01', '两人决定') - 0.1, [...card(p, 560, 150, 640, 220), zhr(p, COLS[1], 190, 20, '试验总次数'), zhr(p, COLS[2], 190, 20, '盖口向上的次数'), p.light([[580, 206], [1180, 206]], { w: 1.4, d: 0.3 })], { gap: 0.03, until: at('l02', '小敏抛出') - 0.2 });
      // 两个人的结果
      q(at('l02', '小敏抛出') - 0.1, [zh(p, COLS[0], ROWY[0], 26, '小敏'), txr(p, COLS[1], ROWY[0], 30, '20'), txr(p, COLS[2], ROWY[0], 30, '9')], { gap: 0.03, until: at('l02', '小杰抛出') - 0.1 });
      q(at('l02', '小杰抛出') - 0.1, [zh(p, COLS[0], ROWY[1], 26, '小杰'), txr(p, COLS[1], ROWY[1], 30, '20'), txr(p, COLS[2], ROWY[1], 30, '12'), p.light([[580, 344], [1180, 344]], { w: 1.4, d: 0.3 })], { gap: 0.03, until: at('l02', '9 次占') - 0.1 });
      q(at('l02', '9 次占') - 0.1, [loopR(p, 576, 228, 610, 52, 10)], { gap: 0.05, until: at('l02', '比率是多少') - 0.1 });
            // 频率：名字、推理的两行
      q(at('l03', '叫做频率') - 0.1, [wash(p, 584, 380, 96, 42, C.mustard, { a: 0.6 }), zh(p, 590, 412, 34, '频率', { ...CORAL, cps: 1600 })], { gap: 0.05, until: at('l03', '频率是事件') - 0.1 });
      q(at('l03', '频率是事件') - 0.1, [rline(p, 590, 458, 24, BEC, runs('频率是事件发生的次数除以试验总次数，'))], { gap: 0.04, until: at('l03', '小敏的试验里') - 0.1 });
      const L3 = [runs('小敏的试验里，盖口向上的频率是 '), frac('9', '20'), runs(' = '), '0.45', runs('。')];
      q(at('l03', '小敏的试验里') - 0.1, [under(p, cell(590 + IND(24), L3, 24, 3), 496, 24), rline(p, 590, 496, 24, THR, L3)], { gap: 0.04, until: at('l04', '小杰抛了') - 0.1 });
      // 小杰的：圈出来，留一个问号
      q(at('l04', '小杰抛了') - 0.1, [loopR(p, 576, 286, 610, 52, 10)], { gap: 0.05, until: at('l04', '频率是多少') - 0.1 });
      const L4 = [runs('小杰的频率：'), frac('12', '20'), runs(' = ')];
      q(at('l04', '频率是多少') - 0.1, [writeRow(p, 590, 540, 24, L4), qm(p, 590 + row(590, L4, 24).w + 6, 540, 28), qm(p, 1190, 410, 44)], { gap: 0.04, until: span('l04')[1] + 0.3 });
    },
  },
  // 2 全班一起抛（两场画在同一张纸上）：两个人的频率；左边的折线图从 40 次画到 400 次，右边的表记着数；点一点做完，画出 0.6 的虚线，小杰赢了
  {
    build(p) {
      const q = queue(p);
      const TX = 790, TY = [160, 200, 272, 312], PX = 74; // 右边的表：第一列的横坐标、四行的基线（次数、频率 × 两块）、列距
      const tl = (i) => TX + i * PX; // 两块各按自己的第一列起算：第一块 4 列（40 到 160 次），第二块 6 列（200 到 400 次），次数和频率一列对一列
      q(SC.all + 0.3, [zh(p, 84, 72, 36, '全班一起抛', { cps: 1600 })], { until: at('l05', '小杰的频率') - 0.2 });
      // 两个人的频率
      const TOP = [runs('小敏 '), '0.45', runs('，小杰 '), '0.6'];
      q(at('l05', '小杰的频率') - 0.1, writeRow(p, 84, 104, 24, TOP), { gap: 0.02, until: at('l05', '谁也说服不了谁') - 0.1 });
      q(at('l05', '谁也说服不了谁') - 0.1, [qm(p, 392, 112, 40)], { gap: 0.05, until: at('l05', '谁也说服不了谁') + 0.5 });
      // 右边的表：框、行名、次数那一行
      q(at('l05', '一个 0.45') - 0.1, [...card(p, 660, 116, 544, 232), zh(p, 676, TY[0], 20, '试验次数'), zh(p, 676, TY[1], 20, '频率'), zh(p, 676, TY[2], 20, '试验次数'), zh(p, 676, TY[3], 20, '频率'), ...NS.slice(0, 4).map((n, i) => mid(p, tl(i), TY[0], 22, str(n), { cps: 3600 })), ...NS.slice(4).map((n, i) => mid(p, tl(i), TY[2], 22, str(n), { cps: 3600 }))], { gap: 0.02, until: at('l06', '40 次时') - 0.3 });
      // 折线图的轴
      q(at('l05', '合起来') - 0.1, axes(p, G_ALL), { gap: 0.02, until: at('l06', '40 次时') + 0.6 });
      // 前 4 个点：次数少，上下摆动
      const CUES6 = ['40 次时', '80 次时', '120 次时', '160 次时'];
      F_ALL.slice(0, 4).forEach((v, i) => {
        const [x, y] = pt(G_ALL, i, F_ALL), f = f3(v);
        q(at('l06', CUES6[i]) - 0.1, i ? seg(p, G_ALL, F_ALL, i - 1) : [p.circle(x, y, 3.6, { w: 3.2, d: 0.05 })], { gap: 0.02, until: at('l06', f) - 0.1 });
        q(at('l06', f) - 0.1, [lab(p, x, y, f, i === 0 || i === 2), mid(p, tl(i), TY[1], 22, f, { cps: 1600 })], { gap: 0.02, until: (i < 3 ? at('l06', CUES6[i + 1]) : at('l06', '上下摆动')) - 0.1 });
      });
      q(at('l06', '上下摆动') - 0.1, [zh(p, 676, 392, 22, runs('次数少：上下摆动'))], { gap: 0.02, until: at('l07', '200 次往后') - 0.1 });
      // 后 6 个点：渐渐平稳
      const C7 = [at('l07', '200 次往后'), at('l07', '0.608'), at('l07', '0.604'), at('l07', '0.606'), at('l07', '0.603'), at('l07', '0.605', 1)];
      C7.forEach((t, k) => {
        const i = 4 + k;
        q(t - 0.1, seg(p, G_ALL, F_ALL, i - 1), { gap: 0.02, until: t + 0.3 });
        q(t + 0.3, [mid(p, tl(k), TY[3], 22, f3(F_ALL[i]), { cps: 1600 })], { gap: 0.02, until: (k < 5 ? C7[k + 1] : at('l07', '渐渐平稳')) - 0.1 });
      });
      q(at('l07', '渐渐平稳') - 0.3, [loopR(p, 436, 268, 180, 34, 10), zh(p, 676, 430, 22, runs('次数多：渐渐平稳'))], { gap: 0.04, until: at('l08', '试验次数很大时') - 0.1 });
      // 推理：频率的稳定性
      q(at('l08', '试验次数很大时') - 0.1, [rline(p, 650, 470, 21, BEC, runs('试验次数很大时，盖口向上的频率在一个常数附近摆动，'))], { gap: 0.04, until: at('l08', '频率具有稳定性') - 0.1 });
      q(at('l08', '频率具有稳定性') - 0.1, [wash(p, 644, 518, 230, 38, C.mustard, { a: 0.65 }), rline(p, 650, 548, 24, THR, runs('频率具有稳定性。'))], { gap: 0.04, until: at('l08', '从多少次起') - 0.1 });
      q(at('l08', '从多少次起') - 0.1, [qm(p, 172, 268, 30), qm(p, 352, 262, 30), qm(p, 590, 260, 30)], { gap: 0.1, until: span('l08')[1] + 0.3 });
      // 点一点做完：0.6 的虚线；小杰赢了
      q(at('l09', '稳定在 0.6') - 0.1, refLine(p, G_ALL, 0.6), { gap: 0.01, until: at('l09', '接近小杰') - 0.1 });
      q(at('l09', '接近小杰') - 0.1, [under(p, cell(84, TOP, 24, 3), 104, 24, { a: 0.7 })], { gap: 0.05, until: at('l09', '小杰赢了') - 0.1 });
      q(at('l09', '小杰赢了') - 0.1, [zh(p, 140, 142, 24, runs('小杰赢了，靠的是全班的 400 次。'), { ...CORAL, cps: 2600 })], { gap: 0.04, until: span('l09')[1] + 0.3 });
    },
  },
  // 3 掷硬币：两种落法；全班的折线稳定在 0.5 附近；右边七位数学家的表；皮尔逊 24000 次那一行圈出来
  {
    build(p) {
      const q = queue(p);
      const NX = [690, 990, 1110, 1200], HY = 128, RY = (i) => 160 + i * 40; // 表：四列（试验者左对齐，其余右对齐）、表头的基线、每一行的基线
      const HIST = [
        ['布丰', '4040', '2048', '0.5069'],
        ['德·摩根', '4092', '2048', '0.5005'],
        ['费勒', '10000', '4979', '0.4979'],
        ['皮尔逊', '12000', '6019', '0.5016'],
        ['皮尔逊', '24000', '12012', '0.5005'],
        ['维尼', '30000', '14994', '0.4998'],
        ['罗曼诺夫斯基', '80640', '39699', '0.4923'],
      ];
      q(SC.coin + 0.3, [zh(p, 84, 72, 36, '掷硬币', { cps: 1600 })], { until: at('l10', '掷一枚') - 0.2 });
      q(at('l10', '掷一枚') - 0.1, coinIcon(p, 150, 150, 44, true), { gap: 0.02, until: at('l10', '正面朝上') - 0.1 });
      q(at('l10', '正面朝上') - 0.1, [zh(p, 212, 160, 26, '正面朝上')], { gap: 0.02, until: at('l10', '正面朝下') - 0.1 });
      q(at('l10', '正面朝下') - 0.1, [...coinIcon(p, 150, 262, 44, false), zh(p, 212, 272, 26, '正面朝下')], { gap: 0.02, until: at('l11', '一开始也在摆动') - 0.1 });
      // 全班的折线：先摆动，后来平稳在 0.5
      q(at('l11', '一开始也在摆动') - 0.1, axes(p, G_COIN, FAST), { gap: 0.015, until: at('l11', '0.575') - 0.05 });
      F_COIN.slice(0, 3).forEach((v, i) => {
        const [x, y] = pt(G_COIN, i, F_COIN), f = f3(v);
        q(at('l11', f) - 0.2, [...(i ? seg(p, G_COIN, F_COIN, i - 1) : [p.circle(x, y, 3.6, { w: 3.2, d: 0.05 })]), lab(p, x, y, f, i !== 0)], { gap: 0.02, until: (i < 2 ? at('l11', f3(F_COIN[i + 1])) : at('l11', '稳定在 0.5')) - 0.2 });
      });
      q(at('l11', '稳定在 0.5') - 0.1, [...segRest(p, G_COIN, F_COIN, 2), ...refLine(p, G_COIN, 0.5)], { gap: 0.01, until: span('l11')[1] + 0.3 });
      // 七位数学家的表：表头、名字
      q(at('l12', '历史上一些数学家') - 0.1, [zh(p, NX[0], HY, 18, '试验者'), zhr(p, NX[1], HY, 18, '试验次数'), zhr(p, NX[2], HY, 18, '正面朝上'), zhr(p, NX[3], HY, 18, '频率'), p.light([[676, 140], [1206, 140]], { w: 1.4, d: 0.3 })], { gap: 0.02, until: at('l12', '布丰') - 0.1 });
      HIST.forEach(([nm], i) => {
        // 讲解词里念了一遍皮尔逊，表里他有两行：第二行紧跟着第一行写
        const next = HIST[Math.min(i + 1, 6)][0];
        q((i === 4 ? at('l12', '皮尔逊') + 0.5 : at('l12', nm) - 0.1), writeRow(p, NX[0], RY(i), 21, nameRuns(nm), { cps: 2600 }), { gap: 0.02, until: (i < 6 ? (i === 3 ? at('l12', '皮尔逊') + 0.5 : at('l12', next) - 0.1) : at('l13', '4040') - 0.2) });
      });
      // 次数、正面朝上的次数、频率
      q(at('l13', '4040') - 0.1, HIST.map((r, i) => txr(p, NX[1], RY(i), 20, r[1], { cps: 1800 })), { gap: 0.02, until: at('l13', '正面朝上的频率全部落在') - 0.1 });
      q(at('l13', '正面朝上的频率全部落在') - 0.1, [...HIST.map((r, i) => txr(p, NX[2], RY(i), 20, r[2], { cps: 1800 })), ...HIST.map((r, i) => txr(p, NX[3], RY(i), 20, r[3], { cps: 1800 }))], { gap: 0.02, until: at('l13', '0.49') - 0.1 });
      q(at('l13', '0.49') - 0.1, [wash(p, 1126, 138, 84, 280, C.mustard, { a: 0.55 }), mid(p, 1168, 448, 20, runs('0.49 到 0.51'), { cps: 2400 })], { gap: 0.04, until: span('l13')[1] + 0.3 });
      // 皮尔逊 24000 次那一行
      q(at('l14', '皮尔逊掷了') - 0.1, [loopR(p, 676, RY(4) - 26, 450, 40, 8)], { gap: 0.05, until: at('l14', '频率是多少') - 0.1 });
      q(at('l14', '频率是多少') - 0.1, [qm(p, 1214, RY(4) + 4, 40)], { gap: 0.05, until: span('l14')[1] + 0.3 });
    },
  },
  // 4 概率：上一题的答案；两个试验同一个规律；概率的定义；数轴 0 到 1；射击的数据；三个问号
  {
    build(p) {
      const q = queue(p);
      const NL = (v) => 100 + v * 1000, NY = 400; // 数轴：0 在 100，1 在 1100
      q(SC.prob + 0.3, [zh(p, 84, 72, 36, '概率', { cps: 1600 })], { until: at('l15', '0.5005') + 0.6 });
      // 上一题的答案
      q(at('l15', '0.5005') - 0.1, [wash(p, 76, 100, 176, 52, C.mustard, { a: 0.65 }), tx(p, 84, 138, 44, '0.5005', { cps: 1100 })], { gap: 0.05, until: at('l15', '频率是事件') - 0.1 });
      q(at('l15', '频率是事件') - 0.1, [rline(p, 280, 124, 24, BEC, runs('频率是事件发生的次数除以试验总次数，'))], { gap: 0.04, until: at('l15', '12012') - 0.1 });
      q(at('l15', '12012') - 0.1, rline(p, 280, 162, 24, THR, [frac('12012', '24000'), runs(' = '), '0.5005', runs('，非常接近 0.5。')]), { gap: 0.04, until: at('l15', '七个不同的年代') - 0.1 });
      q(at('l15', '七个不同的年代') - 0.1, [zh(p, 84, 206, 22, runs('七个不同的年代，结论一样。'))], { gap: 0.03, until: at('l16', '两个试验') - 0.1 });
      // 两个试验是同一个规律
      [['抛瓶盖 ', '0.6', 740], ['掷硬币 ', '0.5', 980]].forEach(([t, v, x], i) => {
        q(at('l16', '两个试验') - 0.1 + i * 0.1, [...card(p, x, 96, 220, 46, FAST), writeRow(p, x + 16, 128, 22, [runs(t), v])], { gap: 0.02, until: (i ? at('l16', '一次试验里') : at('l16', '两个试验') + 0.6) - 0.1 });
      });
      q(at('l16', '一次试验里') - 0.1, [zh(p, 740, 196, 22, runs('一次试验里，结果是随机的；'))], { gap: 0.03, until: at('l16', '大量重复试验里') - 0.1 });
      q(at('l16', '大量重复试验里') - 0.1, [zh(p, 740, 232, 22, runs('大量重复试验里，频率会在一个常数附近摆动。'))], { gap: 0.03, until: at('l17', '频率越大') - 0.1 });
      // 概率：用这个常数表示可能性大小
      q(at('l17', '频率越大') - 0.1, [zh(p, 84, 250, 24, runs('频率越大，这件事发生得越频繁，'))], { gap: 0.03, until: at('l17', '发生的可能性也越大') - 0.1 });
      q(at('l17', '发生的可能性也越大') - 0.1, [zh(p, 84, 286, 24, runs('发生的可能性也越大。'))], { gap: 0.03, until: at('l17', '就用这个常数') - 0.1 });
      q(at('l17', '就用这个常数') - 0.1, [wash(p, 74, 306, 620, 40, C.mustard, { a: 0.65 }), zh(p, 84, 336, 26, runs('用这个常数表示它发生的可能性的大小，叫做概率。'), { ...CORAL, cps: 2800 })], { gap: 0.04, until: at('l18', '必然事件的概率是 1') - 0.1 });
      // 数轴 0 到 1
      const TICKS = [];
      for (let k = 1; k < 10; k++) TICKS.push(p.pen([[NL(k / 10), NY - 4], [NL(k / 10), NY + 4]], { w: 1.6, layer: 'light', d: 0.03 }));
      q(at('l18', '必然事件的概率是 1') - 0.1, [p.pen([[NL(0) - 8, NY], [NL(1) + 16, NY]], { w: 2.6, d: 0.5 }), p.pen([[NL(1) + 16, NY], [NL(1) + 6, NY - 6]], { w: 2.2, d: 0.06 }), p.pen([[NL(1) + 16, NY], [NL(1) + 6, NY + 6]], { w: 2.2, d: 0.06 }), ...TICKS, p.circle(NL(0), NY, 4, { w: 3, d: 0.05 }), p.circle(NL(1), NY, 4, { w: 3, d: 0.05 }), mid(p, NL(0), NY + 30, 20, '0', { cps: 1000 }), mid(p, NL(1), NY + 30, 20, '1', { cps: 1000 }), mid(p, NL(0.5), NY + 30, 20, '0.5', { cps: 1000 }), zhr(p, NL(1), NY - 20, 20, '必然事件')], { gap: 0.02, until: at('l18', '不可能事件') - 0.1 });
      q(at('l18', '不可能事件') - 0.1, [zh(p, NL(0), NY - 20, 20, '不可能事件')], { gap: 0.03, until: at('l18', '随机事件的概率') - 0.1 });
      q(at('l18', '随机事件的概率') - 0.1, [midZh(p, 520, NY + 62, 22, runs('随机事件：0 与 1 之间的一个常数'))], { gap: 0.03, until: at('l18', '掷硬币正面朝上的概率') - 0.1 });
      q(at('l18', '掷硬币正面朝上的概率') - 0.1, [p.circle(NL(0.5), NY, 6, { ...CORAL, w: 3.4, d: 0.08 }), line(p, 84, 500, 24, '掷硬币正面朝上的概率是 0.5。')], { gap: 0.04, until: span('l18')[1] + 0.3 });
      // 射击的数据
      q(at('l19', '射击 1000 次') - 0.3, [...card(p, 740, 450, 460, 104), zh(p, 760, 486, 24, runs('射击 1000 次，')), line(p, 760, 524, 24, '击中靶心 861 次，频率是 0.861。')], { gap: 0.03, until: at('l19', '0.861') + 0.5 });
      q(at('l20', '在数轴上点一点') - 0.1, [qm(p, NL(0.5) - 10, NY - 12, 34), qm(p, NL(0.7) - 10, NY - 12, 34), qm(p, NL(0.86) - 10, NY - 12, 34)], { gap: 0.1, until: span('l20')[1] + 0.3 });
    },
  },
  // 5 想一想：上一题的答案；掷 10 次硬币的三组结果；小明的说法
  {
    build(p) {
      const q = queue(p);
      q(SC.think + 0.3, [zh(p, 84, 72, 36, '想一想', { cps: 1600 })], { until: at('l21', '约为 0.86') - 0.1 });
      const A = [runs('约为 '), '0.86'];
      q(at('l21', '约为 0.86') - 0.1, [wash(p, 80, 100, row(84, A, 36).w + 8, 44, C.mustard, { a: 0.65 })], { gap: 0.05, until: at('l21', '约为 0.86') + 0.2 });
      q(at('l21', '约为 0.86') + 0.2, writeRow(p, 84, 132, 36, A), { gap: 0.02, until: at('l21', '射击次数很大时') - 0.1 });
      q(at('l21', '射击次数很大时') - 0.1, [rline(p, 84, 172, 24, BEC, runs('射击次数很大时，击中靶心的频率在 0.86 附近摆动，'))], { gap: 0.04, until: at('l21', '用频率估计') - 0.1 });
      const L21 = [runs('用频率估计，击中靶心的概率约为 '), '0.86', runs('。')];
      q(at('l21', '用频率估计') - 0.1, [under(p, cell(84 + IND(24), L21, 24, 1), 210, 24, { a: 0.65 }), rline(p, 84, 210, 24, THR, L21)], { gap: 0.04, until: at('l22', '掷 10 次') - 0.1 });
      // 掷 10 次硬币：三组结果
      const GROUPS = [[4, 84], [6, 380], [5, 676]];
      q(at('l22', '掷硬币正面朝上') + 0.4, [zh(p, 84, 250, 24, runs('掷 10 次硬币：'))], { gap: 0.03, until: at('l22', '掷 10 次') - 2.2 });
      GROUPS.forEach(([up, x], gi) => {
        q(at('l22', '掷 10 次') - 2.2 + gi * 2.2, Array.from({ length: 10 }, (_, k) => coinIcon(p, x + 12 + k * 27, 292, 12, k < up, FAST)), { gap: 0.008, until: at('l22', '概率说的') + 0.1 });
      });
      q(at('l22', '不一定正好') + 0.6, GROUPS.map(([up, x]) => zh(p, x, 338, 20, runs(`正面朝上 ${up} 次`))), { gap: 0.03, until: at('l22', '概率说的') + 0.5 });
      q(at('l22', '概率说的') - 0.1, [wash(p, 74, 356, 620, 40, C.mustard, { a: 0.65 }), zh(p, 84, 386, 26, runs('概率：大量重复试验里，频率稳定的那个数。'), { ...CORAL, cps: 2800 })], { gap: 0.04, until: at('l23', '小明说') - 0.1 });
      // 小明的说法
      q(at('l23', '小明说') - 0.1, card(p, 84, 404, 660, 112), { gap: 0.03, until: at('l23', '我只抛了') - 0.1 });
      q(at('l23', '我只抛了') - 0.1, [zh(p, 108, 442, 24, runs('小明：我只抛了 4 次瓶盖，'))], { gap: 0.03, until: at('l23', '3 次盖口向上') - 0.1 });
      q(at('l23', '3 次盖口向上') - 0.1, writeRow(p, 108, 482, 24, [runs('3 次盖口向上，盖口向上的概率是 '), frac('3', '4'), runs('。')]), { gap: 0.03, until: at('l23', '盖口向上的概率') + 0.6 });
      q(at('l23', '盖口向上的概率') + 0.6, [800, 880, 960, 1040].map((x, k) => capIcon(p, x, 426, 56, k < 3, FAST)), { gap: 0.01, until: at('l23', '该不该同意') - 0.1 });
      q(at('l23', '该不该同意') - 0.1, [qm(p, 1120, 440, 44)], { gap: 0.05, until: span('l23')[1] + 0.3 });
    },
  },
  // 6 小结：上一题的答案；左边频率，右边概率；接下来动手的三样
  {
    build(p) {
      const q = queue(p);
      q(SC.recap + 0.1, [wash(p, 74, 74, 110, 38, C.mustard, { a: 0.6 }), zh(p, 84, 104, 30, '不同意。', { ...CORAL, cps: 1500 })], { until: at('l24', '只抛了 4 次') - 0.1 });
      q(at('l24', '只抛了 4 次') - 0.1, [rline(p, 84, 146, 22, BEC, runs('只抛了 4 次，次数太少，频率受偶然因素的影响很大，'))], { gap: 0.04, until: at('l24', '不能拿') - 0.1 });
      q(at('l24', '不能拿') - 0.1, [rline(p, 84, 182, 22, THR, runs('不能拿 4 次的频率当概率。'))], { gap: 0.04, until: at('l25', '小结') - 0.1 });
      // 小结
      q(at('l25', '小结') - 0.1, [zh(p, 84, 236, 36, '小结', { cps: 1600 })], { gap: 0.04, until: at('l25', '事件发生的次数 m') - 0.2 });
      q(at('l25', '事件发生的次数 m') - 0.2, [zh(p, 84, 282, 28, '频率', { ...CORAL, cps: 1500 }), zh(p, 84, 318, 22, runs('n 次试验里，事件发生 m 次，'))], { gap: 0.03, until: at('l25', '试验次数很大时') - 0.1 });
      q(at('l25', '试验次数很大时') - 0.1, [writeRow(p, 84, 360, 24, [runs('频率是 '), frac('m', 'n'), runs('，做试验算出来的，换一组就变。')])], { gap: 0.03, until: at('l25', '频率的稳定性') - 0.6 });
      q(at('l25', '频率的稳定性') - 0.6, [zh(p, 84, 404, 22, runs('试验次数很大时，')), zh(p, 84, 440, 22, runs('频率在一个常数附近摆动，'))], { gap: 0.03, until: at('l25', '频率的稳定性') + 0.2 });
      q(at('l25', '频率的稳定性') + 0.2, [wash(p, 74, 458, 230, 36, C.mustard, { a: 0.65 }), zh(p, 84, 486, 26, runs('这叫做频率的稳定性。'), { ...CORAL, cps: 2400 })], { gap: 0.04, until: at('l26', '刻画') - 0.1 });
      q(at('l26', '刻画') - 0.1, [zh(p, 700, 282, 28, '概率', { ...CORAL, cps: 1500 }), zh(p, 700, 318, 22, runs('刻画一件事发生可能性大小的数，'))], { gap: 0.03, until: at('l26', '0 与 1 之间') - 0.1 });
      q(at('l26', '0 与 1 之间') - 0.1, [zh(p, 700, 360, 22, runs('0 与 1 之间的一个常数；'))], { gap: 0.03, until: at('l26', '用大量重复试验') - 0.1 });
      q(at('l26', '用大量重复试验') - 0.1, [zh(p, 700, 404, 22, runs('用大量重复试验中的频率估计概率，'))], { gap: 0.03, until: span('l26')[1] - 1.0 });
      q(span('l26')[1] - 1.0, [wash(p, 690, 418, 170, 36, C.mustard, { a: 0.65 }), zh(p, 700, 446, 26, runs('试验次数要多。'), { ...CORAL, cps: 2400 })], { gap: 0.04, until: at('l27', '接下来动手') - 0.1 });
      // 接下来动手的三样：只起稿的小图，名字在旁边
      q(at('l27', '接下来动手') - 0.1, [zh(p, 700, 494, 24, runs('接下来动手：'))], { gap: 0.03, until: at('l27', '抛一抛') - 0.3 });
      const names = ['抛一抛', '估一估', '频率闯关'];
      const cues = names.map((s) => at('l27', s));
      const pos = [[84, 566], [330, 566], [600, 566]];
      const icon = [(x, y) => capIcon(p, x + 24, y - 40, 44, true, FAST), (x, y) => chartIcon(p, x, y), (x, y) => flagIcon(p, x, y)];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, x + 74, y - 6, 24, names[i])], { gap: 0.02, until: cues[i] + 0.9 });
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
  [SC.all - 0.2, 0, 640, 360, 1.0, 0.6],
  [SC.all + 0.3, 1, 640, 360, 1.0, -0.6, 'g'],
  [SC.coin - 0.2, 1, 640, 360, 1.0, 0.6],
  [SC.coin + 0.3, 2, 640, 360, 1.0, -0.6, 'g'],
  [SC.prob - 0.2, 2, 640, 360, 1.0, 0.6],
  [SC.prob + 0.3, 3, 640, 360, 1.0, -0.6, 'g'],
  [SC.think - 0.2, 3, 640, 360, 1.0, 0.6],
  [SC.think + 0.3, 4, 640, 360, 1.0, -0.6, 'g'],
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
