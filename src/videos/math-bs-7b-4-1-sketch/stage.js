// 认识三角形 · 开场讲解，平板速写版：分镜。《给班级做一面风筝》
// 美工课上小敏和小杰给班级做风筝：风筝面是三角形，认顶点、边、内角；裁下来的三个角拼成一个平角，内角和 180°；
// 三块小旗按角分三类，直角三角形两个锐角互余；骨架的三根竹条 2 厘米、13 厘米接不上、6 厘米接上，两边之和大于第三边；
// 提线拴在重心上：中线、高、角平分线；小结五条，接下来动手的四样。
// 片子分六块，前五块讲完停下让学生做题（video.json 的 chapters、tasks）：
//   1 风筝面是三角形 → 点一点（三条边）；2 三个内角的和 → 填一填；3 按角分三类 → 选一选；4 三根竹条 → 选一选；5 重心和高、中线、角平分线 → 点一点（高）；6 小结。
// 凡是推一步的地方，纸面上写成推理的两行：∵ 一行、∴ 一行，讲解词也说「因为…所以…」。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000）。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
// 字体子集里没有的记号（°、∠、△、⊥、∵、∴）都手画，写成一行时当作一截（DEG、ANG、TRI、PERP、BEC、THR）；括号跟着手写体的字走，别留在龙藏体那一截里。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, rrect, bez } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const M = '−';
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
const COL = { slip: '#fbf7ee', blue: '#9dbfdc', bamboo: '#d9b97a' };
const CORAL = { layer: 'coral' };
const LIGHT = { layer: 'light' };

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
/** 珊瑚色的大问号 */
const qm = (p, x, y, size) => tx(p, x, y, size, '?', { ...CORAL, cps: 900 });

// ---------- 几何（纸面上的角按数学的规矩算：y 向上是正的） ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const unit = (a) => {
  const n = Math.hypot(a[0], a[1]);
  return n ? [a[0] / n, a[1] / n] : [0, 0];
};
/** 以 (cx, cy) 为中心、方向 a（度）、半径 r 的点 */
const P = (cx, cy, a, r) => [cx + Math.cos(a * RAD) * r, cy - Math.sin(a * RAD) * r];
/** 从 V 朝着 U 的方向（度） */
const dirTo = (V, U) => ((Math.atan2(-(U[1] - V[1]), U[0] - V[0]) / RAD + 360) % 360);
/** 以 V 为顶点、两边朝着 U、W 的那个小于 180° 的角：[起始方向, 终止方向]，逆时针从起始转到终止 */
const inner = (V, U, W) => {
  let a = dirTo(V, U), b = dirTo(V, W);
  if (a > b) [a, b] = [b, a];
  if (b - a > 180) [a, b] = [b, a + 360];
  return [a, b];
};
/** 从 a0 逆时针转到 a1 的一段弧上的点 */
const arcPts = (cx, cy, r, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => P(cx, cy, a0 + ((a1 - a0) * i) / n, r));
const arc = (p, cx, cy, r, a0, a1, o = {}) => p.pen(arcPts(cx, cy, r, a0, a1), { w: 2.2, ta: 0.1, tb: 0.1, ...o });
/** 一个点：小圈画实一点 */
const dot = (p, x, y, o = {}) => p.circle(x, y, 5, { w: 4, ...o });
/** 直角标记：顶点 v，两条边朝着 (ux, uy)、(wx, wy）两个方向，边长 s（y 向下的画面坐标） */
const right = (p, v, ux, uy, wx, wy, s, o = {}) => p.pen([[v[0] + ux * s, v[1] + uy * s], [v[0] + (ux + wx) * s, v[1] + (uy + wy) * s], [v[0] + wx * s, v[1] + wy * s]], { w: 2.2, ta: 0.15, tb: 0.15, ...o });
/** 扇形：从 a0 逆时针转到 a1 的一块颜色 */
const wedge = (p, c, r, a0, a1, col, o = {}) => p.blob([[c[0], c[1]], ...arcPts(c[0], c[1], r, a0, a1, 18)].reverse(), col, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.72, ...o });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** 从 Pt 到直线 QR 的垂足 */
const foot = (Pt, Qv, R) => {
  const u = sub(R, Qv), w = sub(Pt, Qv);
  return add(Qv, mul(u, (w[0] * u[0] + w[1] * u[1]) / (u[0] * u[0] + u[1] * u[1])));
};
/** 三个内角（度）A、B、C 定一个三角形：B 在左下 (bx, by)，BC 放平长 base */
const triPts = (A, B, Cdeg, bx, by, base) => {
  const c = (base / Math.sin(A * RAD)) * Math.sin(Cdeg * RAD); // AB
  return { A: [bx + c * Math.cos(B * RAD), by - c * Math.sin(B * RAD)], B: [bx, by], C: [bx + base, by] };
};
/** 三角形的三条边（三个顶点） */
const tri = (p, A, B, Cc, o = {}) => [p.pen([A, B], { w: 3.2, ...o }), p.pen([B, Cc], { w: 3.2, ...o }), p.pen([Cc, A], { w: 3.2, ...o })];
const triT = (p, T, o = {}) => tri(p, T.A, T.B, T.C, o);
/** 一个角：弧加度数。弧的半径 ra，度数写在角平分线上离顶点 rl 的地方 */
const degArc = (p, V, U, W, s, { ra = 48, rl = 84, size = 30 } = {}, o = {}) => {
  const [a0, a1] = inner(V, U, W);
  const c = P(V[0], V[1], (a0 + a1) / 2, rl);
  return [arc(p, V[0], V[1], ra, a0, a1, o), midRow(p, c[0], c[1] + size * 0.36, size, [[s], DEG], { cps: 900, ...o })];
};
/** 只画弧（不写度数） */
const arcAt = (p, V, U, W, r, o = {}) => arc(p, V[0], V[1], r, ...inner(V, U, W), o);

// ---------- 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者是手画的东西（字体子集里没有的 °、∠、△、⊥、∵、∴） ----------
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
/** 角的记号 ∠：顶点在左下，横着一条边，斜着一条边 */
const ANG = {
  w: 0.9,
  draw: (p, x, y, s, o = {}) => [p.pen([[x + s * 0.06, y], [x + s * 0.78, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }), p.pen([[x + s * 0.06, y], [x + s * 0.56, y - s * 0.6]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o })],
};
/** 垂直的记号 ⊥：下面一条横线，中间一条竖线 */
const PERP = {
  w: 0.8,
  draw: (p, x, y, s, o = {}) => [p.pen([[x + s * 0.05, y], [x + s * 0.75, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o }), p.pen([[x + s * 0.4, y - s * 0.62], [x + s * 0.4, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o })],
};
/** 三角形的记号 △：三条边各一笔 */
const TRI = {
  w: 1.16,
  draw: (p, x, y, s, o = {}) => [p.pen([[x, y], [x + s * 1.08, y]], { w: 3, ta: 0.1, tb: 0.1, d: 0.1, ...o }), p.pen([[x, y], [x + s * 0.54, y - s * 0.9]], { w: 3, ta: 0.1, tb: 0.1, d: 0.1, ...o }), p.pen([[x + s * 0.54, y - s * 0.9], [x + s * 1.08, y]], { w: 3, ta: 0.1, tb: 0.1, d: 0.1, ...o })],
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
/** 一句混着字母、数字的话拆成几截：汉字（连着标点、空格）走龙藏体，字母和数字每个一截、走手写体。
 *  数字别留在龙藏体那一截里：中文子集里的数字没有骨架，排在一句末尾的那个永远画不出来 */
const runs = (s) =>
  s
    .split(/([0-9]+(?:\.[0-9]+)?|[A-Za-z])/)
    .filter((t) => t)
    .map((t) => (/^[0-9A-Za-z]/.test(t) ? [...t].map((ch) => [ch, CB]) : [[t, ZH]]))
    .flat();
/** 一行里中文那几截按 3200 写，其余的截照写 */
const writeRow = (p, x0, y, size, parts, o = {}) => {
  const r = row(x0, parts, size);
  return parts.map((g, i) => (Array.isArray(g) && g[1] === ZH ? zh(p, r.xs[i], y, size, g, o.layer ? { cps: 3200, layer: o.layer } : { cps: 3200 }) : mark(g, p, r.xs[i], y, size, o)));
};
/** 一行的正中在 xc */
const midRow = (p, xc, y, size, parts, o = {}) => writeRow(p, xc - row(0, parts, size).w / 2, y, size, parts, o);
/** 推理的一行：∵ 或 ∴ 开头（lead 是 BEC 或 THR） */
const rline = (p, x0, y, size, lead, parts, o = {}) => writeRow(p, x0, y, size, [lead, ...parts], o);
/** 推理的第二行里，记号后面第一截的起点 */
const IND = (size) => size * 0.8;
/** ∠A、∠B、∠C：字母跟着记号 */
const ang = (k) => [ANG, k];
const SUM = [...ang('A'), ' + ', ...ang('B'), ' + ', ...ang('C'), ' = ', '180', DEG];

// ---------- 竹条、蝴蝶结 ----------
/** 一根竹条：从 a 到 b 的细长条，木头色填底、铅笔描边 */
const stick = (p, a, b) => {
  const u = unit(sub(b, a)), n = [-u[1], u[0]], h = 7;
  const poly = [add(add(a, mul(n, h)), mul(u, h)), add(add(b, mul(n, h)), mul(u, -h)), sub(sub(b, mul(n, h)), mul(u, h)), sub(sub(a, mul(n, h)), mul(u, h))];
  return [p.blob(poly, COL.bamboo, { dx: 0, dy: 0, ang: 0, sp: 10, a: 0.9, d: 0.3 }), p.loop(poly, { w: 2, d: 0.45 })];
};
/** 风筝尾巴上的蝴蝶结：一个小叉 */
const bow = (p, x, y, o = {}) => [p.pen([[x - 13, y - 9], [x + 13, y + 9]], { w: 2.6, ...CORAL, ...o }), p.pen([[x + 13, y - 9], [x - 13, y + 9]], { w: 2.6, ...CORAL, ...o })];

// 六段纸：片头风筝面、撕角拼平角、三块小旗、三根竹条、重心和三条线、小结
const PAGES = [
  // 1 片头：推在课题的第一个字上写下课题；画一个三角形当风筝面，认顶点、边、内角；右边写定义
  {
    build(p) {
      const q = queue(p);
      const title = '认识三角形';
      const TW = width(title, 96, ZH);
      q(0.8, [zh(p, 96, 150, 96, title, { cps: 1200 })], { until: 3.2 });
      q(3.4, [wash(p, 102, 82, TW - 8, 80, C.mustard, { dx: 8, dy: 7, ang: -0.3, sp: 12, a: 0.75, d: 0.45 }), p.pen([[92, 174], [96 + TW / 2, 172], [96 + TW, 174]], { ...CORAL, w: 3.4 })], { gap: 0.08, until: at('l00', '小敏先画出风筝面') - 0.2 });
      // 风筝面：一个三角形，三条边首尾相接；右下拖一条尾巴
      const A = [330, 225], B = [130, 470], Cc = [550, 470];
      q(at('l00', '小敏先画出风筝面') - 0.1, tri(p, A, B, Cc), { gap: 0.3, until: at('l00', '首尾接在一起') + 0.1 });
      q(at('l00', '首尾接在一起') - 0.05, [p.pen(bez([550, 470], [610, 540], [690, 490], [780, 545], 12), { w: 2.2, ...CORAL }), bow(p, 640, 516), bow(p, 725, 512)], { gap: 0.1, until: at('l00', '这是三角形') + 0.2 });
      q(at('l00', '这是三角形') - 0.1, [zh(p, 250, 544, 40, '三角形', CORAL)], { until: at('l01', '由三条线段') - 0.2 });
      // 右边：定义
      const X = 720;
      q(at('l01', '由三条线段') - 0.1, [zh(p, X, 150, 36, '由三条线段首尾相接')], { until: at('l01', '围成的图形') - 0.15 });
      q(at('l01', '围成的图形') - 0.1, [zh(p, X, 198, 36, '围成的图形叫作三角形')], { until: at('l01', '相邻两边') - 0.15 });
      q(at('l01', '相邻两边') - 0.1, [dot(p, A[0], A[1]), dot(p, B[0], B[1]), dot(p, Cc[0], Cc[1]), zh(p, X, 262, 32, '相邻两边的交点叫作顶点')], { gap: 0.08, until: at('l01', '三角形有三个顶点') - 0.15 });
      q(at('l01', '三角形有三个顶点') - 0.1, [zh(p, X, 312, 32, '三个顶点、三条边', CORAL)], { until: at('l02', '顶点是') - 0.2 });
      // 顶点的名字；记作 △ABC
      q(at('l02', '顶点是') - 0.1, [tx(p, 318, 211, 40, 'A'), tx(p, 104, 490, 40, 'B'), tx(p, 564, 490, 40, 'C')], { gap: 0.05, until: at('l02', '记作三角形') - 0.15 });
      q(at('l02', '记作三角形') - 0.1, [zh(p, X, 392, 36, '记作'), ...writeRow(p, X + 2 * 36 + 12, 392, 52, [TRI, 'ABC'], { cps: 900 })], { gap: 0.06, until: at('l02', '三条边') - 0.15 });
      // 三条边的名字：AB 写在左边的外侧，BC 写在底边上面，CA 写在右边的外侧
      q(at('l02', '三条边') - 0.1, [mid(p, 205, 336, 30, 'AB'), mid(p, 340, 462, 30, 'BC'), mid(p, 480, 336, 30, 'CA')], { gap: 0.06, until: at('l02', '三个内角') - 0.15 });
      // 三个内角：三段弧和名字
      const corner = (V, U, W, name, o = {}) => {
        const [a0, a1] = inner(V, U, W);
        const c = P(V[0], V[1], (a0 + a1) / 2, 84);
        return [arc(p, V[0], V[1], 46, a0, a1, { w: 2.4, ...o }), midRow(p, c[0], c[1] + 12, 34, [ANG, name], { cps: 900, ...o })];
      };
      q(at('l02', '三个内角') - 0.1, [...corner(A, B, Cc, 'A'), ...corner(B, Cc, A, 'B'), ...corner(Cc, A, B, 'C')], { gap: 0.06, until: at('l03', '三条边对着三个角') - 0.15 });
      // 边对着角：边描成珊瑚色，对着的那个角也换成珊瑚色
      const side = (U, W) => p.pen([U, W], { w: 4.6, ...CORAL });
      q(at('l03', '边 BC 对着') - 0.1, [side(B, Cc), ...corner(A, B, Cc, 'A', CORAL)], { gap: 0.08, until: at('l03', '边 CA 对着') - 0.15 });
      q(at('l03', '边 CA 对着') - 0.1, [side(Cc, A), ...corner(B, Cc, A, 'B', CORAL)], { gap: 0.08, until: at('l03', '边 AB 对着') - 0.15 });
      q(at('l03', '边 AB 对着') - 0.1, [side(A, B), ...corner(Cc, A, B, 'C', CORAL)], { gap: 0.08, until: at('l03', '轮到你了') - 0.15 });
      q(at('l03', '轮到你了') - 0.1, [zh(p, X, 470, 34, '把三条边都点出来', CORAL)], { until: span('l03')[1] + 0.2 });
    },
  },
  // 2 撕角：70°、60°、50° 的三角形，三个角撕下来拼在一条直线上，铺成平角；推理两行；例题 70°、60° 求 50°；留一题 80°、55°
  {
    build(p) {
      const q = queue(p);
      const A = [303, 118], B = [140, 400], Cc = [540, 400];
      const X = 730;
      q(SC.tear + 0.1, tri(p, A, B, Cc), { gap: 0.15, until: at('l04', '裁好了') - 0.2 });
      // 三个角各涂一种颜色
      const PIECE = { A: C.coral, B: C.mustard, C: COL.blue };
      const corners = [
        [A, B, Cc, 64, PIECE.A],
        [B, Cc, A, 56, PIECE.B],
        [Cc, A, B, 56, PIECE.C],
      ];
      const sector = (c, r, V, U, W) => [[c[0], c[1]], ...arcPts(c[0], c[1], r, ...inner(V, U, W), 14)];
      const jag = (c, r, V, U, W) => {
        const [a0, a1] = inner(V, U, W);
        return p.pen(Array.from({ length: 8 }, (_, i) => P(c[0], c[1], a0 + ((a1 - a0) * i) / 7, i % 2 ? r + 8 : r - 6)), { w: 2.2, ta: 0.05, tb: 0.05 });
      };
      q(at('l04', '裁好了') - 0.1, [tx(p, 291, 106, 40, 'A'), tx(p, 114, 424, 40, 'B'), tx(p, 554, 424, 40, 'C')], { gap: 0.12, until: at('l04', '把三个角') - 0.2 });
      q(at('l04', '把三个角') - 0.1, corners.map(([V, U, W, r, col]) => wedge(p, V, r, ...inner(V, U, W), col)), { gap: 0.1, until: at('l04', '撕了下来') - 0.15 });
      // 撕下来：三角形上的三个角擦掉，留一圈毛边
      q(at('l04', '撕了下来') - 0.1, corners.flatMap(([V, U, W, r]) => [p.erase(sector(V, r + 6, V, U, W)), jag(V, r - 8, V, U, W)]), { gap: 0.04, until: at('l04', '拼在一起') - 0.15 });
      // 拼在一起：三块角片顶点对着顶点，铺在下面的一条直线上
      const O = [330, 524], R = 116;
      const piece = (a0, a1, col, name) => {
        const c = P(O[0], O[1], (a0 + a1) / 2, 74);
        return [wedge(p, O, R, a0, a1, col, { a: 0.85 }), p.pen(arcPts(O[0], O[1], R, a0, a1, 14), { w: 2.4 }), midRow(p, c[0], c[1] + 12, 30, [ANG, name], { cps: 900 })];
      };
      q(at('l04', '拼在一起') - 0.1, [piece(0, 70, PIECE.A, 'A'), piece(70, 130, PIECE.B, 'B'), piece(130, 180, PIECE.C, 'C')], { gap: 0.2, until: at('l04', '拼成一条直边') - 0.1 });
      q(at('l04', '拼成一条直边') - 0.1, [p.pen([[186, O[1]], [482, O[1]]], { w: 2.2 })], { until: at('l05', '正好铺成') - 0.2 });
      // 正好是一个平角：半圆弧和 180°
      q(at('l05', '正好铺成') - 0.1, [arc(p, O[0], O[1], 26, 0, 180, { ...CORAL, w: 2.6 }), midRow(p, O[0], 560, 32, [['180'], DEG], { ...CORAL, cps: 900 })], { gap: 0.08, until: at('l05', '因为三个角') - 0.15 });
      // 推理的两行
      q(at('l05', '因为三个角') - 0.1, [rline(p, X, 150, 36, BEC, [['三个角拼在一起是一个平角，', ZH]])], { until: at('l05', '所以') - 0.15 });
      q(at('l05', '所以') - 0.05, [rline(p, X, 206, 46, THR, SUM, CORAL)], { until: at('l06', '三角形三个内角的和') - 0.2 });
      q(at('l06', '三角形三个内角的和') - 0.1, [zh(p, X, 272, 36, '三个内角的和等于', CORAL), ...writeRow(p, X + 8 * 36, 272, 36, ['180', DEG], CORAL)], { gap: 0.05, until: at('l06', '比如') - 0.2 });
      // 例题：三角形补回三个角，70°、60°，∠C 打问号
      const cC = inner(Cc, A, B);
      q(at('l06', '比如') - 0.1, [...corners.flatMap(([V, U, W, r]) => p.erase(sector(V, r + 14, V, U, W))), ...tri(p, A, B, Cc), ...degArc(p, A, B, Cc, '70', { rl: 92 }), ...degArc(p, B, Cc, A, '60', { rl: 82 }), arcAt(p, Cc, A, B, 46, { w: 2.2 }), qm(p, P(Cc[0], Cc[1], (cC[0] + cC[1]) / 2, 82)[0] - 8, P(Cc[0], Cc[1], (cC[0] + cC[1]) / 2, 82)[1] + 12, 38)], { gap: 0.08, until: at('l06', '求 ∠C') - 0.1 });
      // 算 ∠C：三行
      q(at('l07', '因为') - 0.05, [rline(p, X, 400, 38, BEC, [...SUM, ...runs('，')])], { until: at('l07', '∠A = 70°') - 0.15 });
      q(at('l07', '∠A = 70°') - 0.1, [writeRow(p, X + IND(38), 446, 38, [...ang('A'), ' = ', '70', DEG, ...runs('，'), ...ang('B'), ' = ', '60', DEG, ...runs('，')])], { until: at('l07', '所以') - 0.15 });
      q(at('l07', '所以') - 0.05, [rline(p, X, 494, 40, THR, [...ang('C'), ' = ', '180', DEG, ' ', M, ' ', '70', DEG, ' ', M, ' ', '60', DEG, ' = ', '50', DEG, ...runs('。')], CORAL)], { until: at('l08', '换一个三角形') - 0.2 });
      // 换一个三角形：80°、55°，∠C 留给学生
      q(at('l08', '换一个三角形') - 0.15, [p.erase(rrect(96, 60, 570, 340, 0)), p.erase(rrect(96, 400, 118, 52, 0)), p.erase(rrect(446, 400, 222, 52, 0)), p.erase(rrect(X - 24, 356, 520, 172, 0))], { gap: 0.05, until: at('l08', '∠A 是 80°') - 0.1 });
      const A2 = triPts(80, 55, 45, B[0], B[1], Cc[0] - B[0]).A;
      const cC2 = inner(Cc, A2, B);
      q(at('l08', '∠A 是 80°') - 0.1, [tri(p, A2, B, Cc)[0], tri(p, A2, B, Cc)[1], tri(p, A2, B, Cc)[2], tx(p, A2[0] - 12, A2[1] - 12, 40, 'A'), tx(p, 114, 424, 40, 'B'), tx(p, 554, 424, 40, 'C'), ...degArc(p, A2, B, Cc, '80', { rl: 92 }), ...degArc(p, B, Cc, A2, '55', { rl: 82 })], { gap: 0.1, until: at('l08', '∠C 是多少度') - 0.1 });
      q(at('l08', '∠C 是多少度') - 0.1, [arcAt(p, Cc, A2, B, 46, { ...CORAL, w: 2.6 }), qm(p, P(Cc[0], Cc[1], (cC2[0] + cC2[1]) / 2, 82)[0] - 8, P(Cc[0], Cc[1], (cC2[0] + cC2[1]) / 2, 82)[1] + 12, 38), rline(p, X, 426, 36, BEC, [...SUM, ...runs('，')]), writeRow(p, X + IND(36), 472, 36, [...ang('A'), ' = ', '80', DEG, ...runs('，'), ...ang('B'), ' = ', '55', DEG, ...runs('，')]), rline(p, X, 522, 40, THR, [...ang('C'), ' = ?'], CORAL)], { gap: 0.06, until: span('l08')[1] + 0.2 });
    },
  },
  // 3 三块小旗：锐角、直角、钝角三角形；直角三角形记作 Rt△ABC，斜边；两个锐角互余；留一面 85°、50°、45° 的小旗
  {
    build(p) {
      const q = queue(p);
      const F1 = triPts(70, 60, 50, 100, 310, 250);
      const F2 = { A: [690, 130], B: [440, 310], C: [690, 310] };
      const F3 = triPts(120, 30, 30, 790, 310, 250);
      const small = (V, U, W, s, o = {}) => degArc(p, V, U, W, s, { ra: 34, rl: 68, size: 28 }, o);
      q(SC.sort + 0.2, [...triT(p, F1), ...small(F1.A, F1.B, F1.C, '70'), ...small(F1.B, F1.C, F1.A, '60'), ...small(F1.C, F1.A, F1.B, '50')], { gap: 0.08, until: at('l09', '锐角三角形') - 0.25 });
      q(at('l09', '锐角三角形') - 0.1, [zh(p, 100, 364, 32, '锐角三角形')], { until: at('l09', '第二块') - 0.15 });
      q(at('l09', '第二块') - 0.1, [...triT(p, F2), right(p, F2.C, -1, 0, 0, -1, 22)], { gap: 0.1, until: at('l09', '直角三角形') - 0.25 });
      q(at('l09', '直角三角形') - 0.1, [zh(p, 440, 364, 32, '直角三角形')], { until: at('l10', '第三块') - 0.15 });
      q(at('l10', '第三块') - 0.1, [...triT(p, F3), ...small(F3.A, F3.B, F3.C, '120')], { gap: 0.1, until: at('l10', '钝角三角形') - 0.25 });
      q(at('l10', '钝角三角形') - 0.1, [zh(p, 790, 364, 32, '钝角三角形')], { until: at('l10', '按角分') - 0.15 });
      q(at('l10', '按角分') - 0.1, [zh(p, 100, 426, 32, '按角分，只有这三类', CORAL)], { until: at('l10', '记作') - 0.15 });
      // 记作 Rt△ABC：写在第二块小旗的上面；斜边：AB 的外侧
      q(at('l10', '记作') - 0.1, [...writeRow(p, 440, 112, 44, ['Rt', TRI, 'ABC'], { cps: 900 })], { until: at('l10', '直角所对的边') - 0.15 });
      q(at('l10', '直角所对的边') - 0.1, [zh(p, 462, 198, 28, '斜边', CORAL), p.arrow([[520, 192], [540, 206], [548, 222]], { head: 9, w: 2, d: 0.3 })], { gap: 0.06, until: at('l11', '直角三角形里') - 0.2 });
      // 互余：两行推理
      const X = 100;
      q(at('l11', '因为') - 0.05, [rline(p, X, 482, 34, BEC, [...ang('C'), ' = ', '90', DEG, ...runs('，'), ...SUM, ...runs('，')])], { until: at('l11', '所以') - 0.15 });
      const L2 = [...ang('A'), ' + ', ...ang('B'), ' = ', '90', DEG];
      q(at('l11', '所以') - 0.05, [rline(p, X, 530, 36, THR, L2, CORAL)], { until: at('l12', '两个锐角互余') - 0.15 });
      const w2 = row(0, [THR, ...L2], 36).w;
      q(at('l12', '两个锐角互余') - 0.1, [writeRow(p, X + w2, 530, 36, [...runs('，'), ['两个锐角互余', ZH]])], { until: at('l12', '小敏又剪了') - 0.15 });
      // 又剪了一面：85°、50°、45°
      const F4 = triPts(85, 50, 45, 800, 540, 300);
      q(at('l12', '小敏又剪了') - 0.1, triT(p, F4), { gap: 0.15, until: at('l12', '三个角分别是') - 0.1 });
      q(at('l12', '三个角分别是') - 0.1, [small(F4.A, F4.B, F4.C, '85'), small(F4.B, F4.C, F4.A, '50'), small(F4.C, F4.A, F4.B, '45')], { gap: 0.08, until: at('l12', '它是哪一类') - 0.1 });
      q(at('l12', '它是哪一类') - 0.1, [zh(p, 1012, 420, 32, '哪一类？', CORAL)], { until: span('l12')[1] + 0.2 });
    },
  },
  // 4 三根竹条：5 厘米和 8 厘米不动，第三根 2 厘米接不上、13 厘米躺在长竹条上、6 厘米接上；两边之和大于第三边；第三根的取值范围
  {
    build(p) {
      const q = queue(p);
      const lab = (x, y, s, o = {}) => writeRow(p, x, y, 26, runs(s), { cps: 1200, ...o });
      const midLab = (xc, y, s, o = {}) => writeRow(p, xc - row(0, runs(s), 26).w / 2, y, 26, runs(s), { cps: 1200, ...o });
      const eq = (xc, parts, o = {}, y = 448) => midRow(p, xc, y, 34, parts, { cps: 900, ...o });
      // 第一回：5 厘米、8 厘米，第三根 2 厘米
      const B1 = [70, 330], C1 = [310, 330], T1 = [199.9, 255], S1 = [260.4, 296.3];
      q(SC.sticks + 0.2, [...stick(p, B1, C1), ...stick(p, B1, T1), midLab(190, 372, '8 厘米'), lab(62, 268, '5 厘米')], { gap: 0.12, until: at('l13', '第三根只有') - 0.15 });
      q(at('l13', '第三根只有') - 0.1, [...stick(p, C1, S1), lab(300, 282, '2 厘米'), eq(190, ['5 + 2 = 7 < 8'], {}, 424)], { gap: 0.08, until: at('l13', '两头接不上') - 0.15 });
      q(at('l13', '两头接不上') - 0.1, [p.dash([T1, S1], { ...CORAL, step: 8 }), zh(p, 70, 226, 30, '两头接不上', CORAL)], { gap: 0.06, until: at('l14', '换一根') - 0.2 });
      // 第二回：13 厘米躺在下面，5 厘米和 8 厘米头挨着头躺在它上面
      const B2 = [430, 330], C2 = [820, 330], M2 = [580, 314];
      q(at('l14', '换一根') - 0.1, [...stick(p, B2, C2), ...stick(p, [430, 314], M2), ...stick(p, M2, [820, 314]), midLab(625, 372, '13 厘米'), midLab(505, 298, '5 厘米'), midLab(700, 298, '8 厘米'), eq(625, ['5 + 8 = 13'], {}, 424)], { gap: 0.1, until: at('l14', '头挨着头') - 0.15 });
      q(at('l14', '头挨着头') - 0.1, [dot(p, M2[0], M2[1], CORAL), zh(p, 660, 258, 30, '围不成', CORAL)], { gap: 0.06, until: at('l15', '换成 6 厘米') - 0.2 });
      // 第三回：6 厘米接上了
      const B3 = [930, 330], C3 = [1170, 330], T3 = [1029.4, 217.6];
      q(at('l15', '换成 6 厘米') - 0.1, [...stick(p, B3, C3), ...stick(p, B3, T3), ...stick(p, C3, T3), midLab(1050, 372, '8 厘米'), lab(890, 258, '5 厘米'), lab(1092, 240, '6 厘米')], { gap: 0.1, until: at('l15', '5 + 6 = 11') - 0.15 });
      q(at('l15', '5 + 6 = 11') - 0.1, [eq(1050, ['5 + 6 = 11 > 8'], CORAL, 424)], { until: at('l15', '所以能围成三角形') - 0.15 });
      q(at('l15', '所以能围成三角形') - 0.1, [dot(p, T3[0], T3[1], CORAL), zh(p, 1090, 190, 30, '围成了', CORAL)], { gap: 0.06, until: at('l16', '任意两边之和') - 0.2 });
      // 两句结论
      q(at('l16', '任意两边之和') - 0.1, [zh(p, 70, 482, 34, '任意两边之和大于第三边', CORAL)], { until: at('l16', '任意两边之差') - 0.15 });
      q(at('l16', '任意两边之差') - 0.1, [zh(p, 70, 528, 34, '任意两边之差小于第三边')], { until: at('l17', '因为 x + 5') - 0.2 });
      // 第三根的取值范围：两行推理
      const X = 640;
      q(at('l17', '因为 x + 5') - 0.05, [rline(p, X, 484, 36, BEC, ['x + 5 > 8', ...runs('，')]), rline(p, X + row(0, [BEC, 'x + 5 > 8', ...runs('，')], 36).w, 484, 36, THR, ['x > 3'])], { gap: 0.04, until: at('l17', '因为 x 小于') - 0.15 });
      q(at('l17', '因为 x 小于') - 0.05, [rline(p, X, 530, 36, BEC, ['x < 5 + 8', ...runs('，')]), rline(p, X + row(0, [BEC, 'x < 5 + 8', ...runs('，')], 36).w, 530, 36, THR, ['x < 13'])], { gap: 0.04, until: at('l18', '轮到你了') - 0.2 });
      q(at('l18', '轮到你了') - 0.1, [zh(p, 880, 150, 34, '哪一组能围成？', CORAL)], { until: span('l18')[1] + 0.2 });
    },
  },
  // 5 重心和三条线：中线、高、角平分线都从顶点 A 画到对边 BC；三条推理；把名字擦掉，留一张只有记号的图给学生认高
  {
    build(p) {
      const q = queue(p);
      const A = [206, 182], B = [150, 500], Cc = [660, 500];
      const Hp = [206, 500], D = [405, 500], E = [338.9, 500];
      const G = [(A[0] + B[0] + Cc[0]) / 3, (A[1] + B[1] + Cc[1]) / 3];
      const X = 740;
      q(SC.lines + 0.2, [tri(p, A, B, Cc)[0], tri(p, A, B, Cc)[1], tri(p, A, B, Cc)[2], tx(p, 190, 168, 40, 'A'), tx(p, 116, 542, 40, 'B'), tx(p, 674, 542, 40, 'C')], { gap: 0.2, until: at('l19', '要拴在三角形的重心上') - 0.2 });
      q(at('l19', '要拴在三角形的重心上') - 0.1, [dot(p, G[0], G[1], CORAL), qm(p, G[0] + 12, G[1] - 12, 44)], { gap: 0.06, until: at('l19', '重心在哪儿') + 0.1 });
      // 中线 AD
      const tick = (x) => p.pen([[x, 493], [x, 507]], { w: 2.2 });
      q(at('l20', '向对边') - 0.1, [dot(p, D[0], D[1]), mid(p, D[0], 542, 32, 'D')], { gap: 0.05, until: at('l20', '连一条线段') - 0.1 });
      q(at('l20', '连一条线段') - 0.1, [p.pen([A, D], { w: 3 }), tick(277.5), tick(532.5)], { gap: 0.08, until: at('l20', '叫作三角形的中线') - 0.1 });
      q(at('l20', '叫作三角形的中线') - 0.1, [writeRow(p, X, 150, 40, runs('中线 AD'), CORAL), writeRow(p, X, 196, 30, runs('顶点 A 和对边中点 D 连的线段'))], { gap: 0.06, until: at('l20', '三条中线交于一点') - 0.15 });
      // 另两条中线（浅色），重心
      q(at('l20', '三条中线交于一点') - 0.1, [p.pen([B, [(A[0] + Cc[0]) / 2, (A[1] + Cc[1]) / 2]], { w: 2, ...LIGHT }), p.pen([Cc, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]], { w: 2, ...LIGHT })], { gap: 0.15, until: at('l20', '这个点叫作') - 0.1 });
      q(at('l20', '这个点叫作') - 0.1, [p.erase(rrect(G[0] + 2, G[1] - 60, 52, 50, 0)), zh(p, G[0] + 16, G[1] + 10, 30, '重心', CORAL)], { gap: 0.05, until: at('l21', '还有两种线') - 0.2 });
      // 高 AH
      q(at('l21', '向对边 BC 画垂线') - 0.1, [p.pen([A, Hp], { w: 3 }), dot(p, Hp[0], Hp[1])], { gap: 0.08, until: at('l21', '垂足是 H') - 0.1 });
      q(at('l21', '垂足是 H') - 0.1, [right(p, Hp, 0, -1, 1, 0, 18), mid(p, 182, 488, 32, 'H')], { gap: 0.05, until: at('l21', '线段 AH') - 0.15 });
      q(at('l21', '线段 AH') - 0.1, [writeRow(p, X, 284, 40, runs('高 AH'), CORAL), writeRow(p, X, 326, 30, runs('从顶点 A 向对边 BC 作垂线')), writeRow(p, X, 362, 30, runs('垂足是 H'))], { gap: 0.06, until: at('l22', '角平分线') - 0.2 });
      // 角平分线 AE
      q(at('l22', '的平分线交对边') - 0.1, [p.pen([A, E], { w: 3 }), dot(p, E[0], E[1]), mid(p, E[0], 542, 30, 'E')], { gap: 0.08, until: at('l22', '线段 AE') - 0.15 });
      q(at('l22', '线段 AE') - 0.1, [writeRow(p, X, 424, 40, runs('角平分线 AE'), CORAL), writeRow(p, X, 466, 30, [ANG, 'A', ...runs(' 的平分线交 '), 'BC', ...runs(' 于点 '), 'E'])], { gap: 0.06, until: at('l22', '∠1 等于') - 0.15 });
      q(at('l22', '∠1 等于') - 0.1, [arcAt(p, A, B, E, 58, { w: 2.4 }), arcAt(p, A, E, Cc, 74, { w: 2.4 }), mid(p, 215, 278, 32, '1', { cps: 900 }), mid(p, 270, 274, 32, '2', { cps: 900 }), writeRow(p, X, 512, 34, [ANG, '1', ' = ', ANG, '2'])], { gap: 0.06, until: at('l23', '因为 AH') - 0.2 });
      // 三条推理：右边擦干净重写
      q(at('l23', '因为 AH') - 0.35, [p.erase(rrect(X - 24, 108, 500, 424, 0))], { until: at('l23', '因为 AH') - 0.05 });
      q(at('l23', '因为 AH') - 0.05, [rline(p, X, 160, 34, BEC, ['AH', PERP, 'BC', ...runs('，')]), rline(p, X, 206, 34, THR, ['AH', ...runs('是'), 'BC', ...runs('边上的高。')])], { gap: 0.04, until: at('l23', '因为 BD 等于') - 0.15 });
      q(at('l23', '因为 BD 等于') - 0.1, [rline(p, X, 280, 34, BEC, ['BD', ' = ', 'DC', ...runs('，')]), rline(p, X, 326, 34, THR, ['AD', ...runs('是中线。')])], { gap: 0.04, until: at('l23', '因为 ∠1 等于') - 0.15 });
      q(at('l23', '因为 ∠1 等于') - 0.1, [rline(p, X, 400, 34, BEC, [ANG, '1', ' = ', ANG, '2', ...runs('，')]), rline(p, X, 446, 34, THR, ['AE', ...runs('是角平分线。')])], { gap: 0.04, until: at('l24', '三条高所在的直线') - 0.15 });
      // 另两条高、另两条角平分线（浅色）
      const Fb = lerpP(A, Cc, 510 / (510 + dist(B, A)));
      const Kc = lerpP(A, B, dist(Cc, A) / (dist(Cc, A) + 510));
      q(at('l24', '三条高所在的直线') - 0.1, [p.pen([B, foot(B, A, Cc)], { w: 2, ...LIGHT }), p.pen([Cc, foot(Cc, A, B)], { w: 2, ...LIGHT })], { gap: 0.15, until: at('l24', '三条角平分线') - 0.15 });
      q(at('l24', '三条角平分线') - 0.1, [p.pen([B, Fb], { w: 2, ...LIGHT }), p.pen([Cc, Kc], { w: 2, ...LIGHT })], { gap: 0.15, until: at('l24', '把名字擦掉') - 0.15 });
      // 把名字擦掉：右边只剩一句问话
      q(at('l24', '把名字擦掉') - 0.1, [p.erase(rrect(X - 24, 108, 500, 372, 0))], { until: at('l24', '哪一条') - 0.3 });
      q(at('l24', '哪一条') - 0.2, [zh(p, 760, 300, 48, '哪一条是高？', CORAL)], { until: span('l24')[1] + 0.2 });
    },
  },
  // 6 小结：一张卡五条；下面动手的四样
  {
    build(p) {
      const q = queue(p);
      const X = 90, TOPY = 80, CW = 1100, CH = 350;
      q(SC.recap + 0.2, [p.box(X, TOPY, CW, CH, 16, { w: 2.4 }), zh(p, X + 24, TOPY + 52, 34, '小结')], { gap: 0.04, until: at('l25', '一，') - 0.15 });
      q(at('l25', '一，') - 0.1, [writeRow(p, X + 24, TOPY + 110, 32, runs('一、三角形由三条线段首尾相接围成，有三个顶点、三条边、三个内角。'))], { until: at('l26', '二，') - 0.15 });
      q(at('l26', '二，') - 0.1, [writeRow(p, X + 24, TOPY + 162, 32, [...runs('二、三个内角的和等于 '), '180', DEG, ...runs('，直角三角形的两个锐角互余。')])], { until: at('l26', '三，') - 0.15 });
      q(at('l26', '三，') - 0.1, [writeRow(p, X + 24, TOPY + 214, 32, runs('三、按角分：锐角三角形、直角三角形、钝角三角形。'))], { until: at('l27', '四，') - 0.2 });
      q(at('l27', '四，') - 0.1, [writeRow(p, X + 24, TOPY + 266, 32, runs('四、任意两边之和大于第三边，任意两边之差小于第三边。'))], { until: at('l28', '五，') - 0.2 });
      q(at('l28', '五，') - 0.1, [writeRow(p, X + 24, TOPY + 318, 32, runs('五、高、中线、角平分线各三条，都交于一点；中线的交点是重心。'))], { until: span('l28')[1] + 0.2 });
      q(span('l28')[1], [wash(p, X + 10, TOPY + 10, CW - 20, CH - 20, C.mustard, { a: 0.28 })], { until: at('l29', '拼一拼') - 0.3 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      const names = ['拼一拼', '摆一摆', '画一画', '闯关'];
      const cues = names.map((s) => at('l29', s));
      const pos = [[110, 500], [390, 500], [670, 500], [950, 500]];
      const icon = [
        // 拼一拼：三块角片顶点对着顶点，铺成一个平角
        (x, y) => [wedge(p, [x, y + 54], 56, 0, 70, C.coral, { a: 0.6, d: 0.15 }), wedge(p, [x, y + 54], 56, 70, 130, C.mustard, { a: 0.6, d: 0.15 }), wedge(p, [x, y + 54], 56, 130, 180, COL.blue, { a: 0.6, d: 0.15 }), p.pen([[x - 64, y + 54], [x + 66, y + 54]], { w: 2 })],
        // 摆一摆：三根竹条围成一个三角形
        (x, y) => [p.pen([[x + 4, y + 56], [x + 76, y + 56]], { w: 5 }), p.pen([[x + 4, y + 56], [x + 34, y + 6]], { w: 5 }), p.pen([[x + 34, y + 6], [x + 76, y + 56]], { w: 5 })],
        // 画一画：一个三角形，从顶点画一条高，直角标记
        (x, y) => [p.pen([[x + 4, y + 56], [x + 100, y + 56]], { w: 2 }), p.pen([[x + 4, y + 56], [x + 44, y + 4]], { w: 2 }), p.pen([[x + 44, y + 4], [x + 100, y + 56]], { w: 2 }), p.pen([[x + 44, y + 4], [x + 44, y + 56]], { ...CORAL, w: 2.2 }), right(p, [x + 44, y + 56], 0, -1, 1, 0, 10, CORAL)],
        // 闯关：旗
        (x, y) => [p.pen([[x + 14, y + 4], [x + 14, y + 58]], { w: 2, d: 0.16 }), p.pen([[x + 14, y + 4], [x + 56, y + 16], [x + 14, y + 28]], { w: 2, d: 0.22 })],
      ];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, x + [150, 150, 150, 68][i], y + 38, 30, names[i])], { gap: 0.02, until: cues[i] + 0.8 }); // 名字写在小图右边，离小图留一点空
      });
    },
  },
];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去。第 2 到第 6 段的字都不少，都不推近。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  // 第 1 段 片头：推在课题的第一个字上，写下课题再退开
  [0.0, 0, 144, 118, 2.6, -3],
  [2.7, 0, 330, 125, 1.9, -2.4],
  [3.5, 0, 640, 360, 1.0, -1.2, 'g'],
  [SC.tear - 0.2, 0, 640, 360, 1.0, 1.0],
  [SC.tear + 0.3, 1, 640, 360, 1.0, -0.6, 'g'],
  [SC.sort - 0.2, 1, 640, 360, 1.0, 0.6],
  [SC.sort + 0.3, 2, 640, 360, 1.0, -0.6, 'g'],
  [SC.sticks - 0.2, 2, 640, 360, 1.0, 0.6],
  [SC.sticks + 0.3, 3, 640, 360, 1.0, -0.6, 'g'],
  [SC.lines - 0.2, 3, 640, 360, 1.0, 0.6],
  [SC.lines + 0.3, 4, 640, 360, 1.0, -0.6, 'g'],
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
