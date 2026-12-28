// 探索直线平行的条件 · 开场讲解，平板速写版：分镜。
// 钉木条起头：竖直的木条和木条 b 成的角 ∠1 是 110°，木条 a 和它成的角 ∠2 是多少度时两根木条平行，先记着。
// 转动木条 a：∠2 小了越来越近、大了越来越远，∠2 = 110° 时平行，∠1、∠2 是同位角；用三角尺和直尺画平行线，过直线外一点只有一条；
// 再认内错角和同旁内角，道理都是换成同位角；没有公共截线的两个角，度数相等也判断不了平行，先找截线；
// 最后回到木条把 ∠2 转到 110°，小结，引出动手的四样。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000），画面收在 y 565 以内。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, bez, rrect, ell } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const M = '−';
const RAD = Math.PI / 180;
const kY = (k) => k * H; // 第 k 段在全片纸面上的纵坐标起点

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
const COL = {
  street: '#d9cbb8', // 路口：两条街道垫的颜色
  sheet: '#efd58a', // 小结卡
  one: '#cbb8dc',
};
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
/** 把一截字圈起来：x 是这截字的起点，w 是宽，y 是基线，s 是字号 */
const ring = (p, x, w, y, s, o) => loopR(p, x - 14, y - s * 1.02, w + 28, s * 1.22, 12, o);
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
/** 以 (cx, cy) 为中心、方向 a（度）、半径 r 的点 */
const P = (cx, cy, a, r) => [cx + Math.cos(a * RAD) * r, cy - Math.sin(a * RAD) * r];
/** 从 a0 逆时针转到 a1 的一段弧上的点 */
const arcPts = (cx, cy, r, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => P(cx, cy, a0 + ((a1 - a0) * i) / n, r));
const arc = (p, cx, cy, r, a0, a1, o = {}) => p.pen(arcPts(cx, cy, r, a0, a1), { w: 2.2, ta: 0.1, tb: 0.1, ...o });
/** 一个点：小圈画实一点 */
const dot = (p, x, y, o = {}) => p.circle(x, y, 5, { w: 4, ...o });
/** 直角标记：顶点 v，两条边朝着 (ux, uy)、(wx, wy）两个方向，边长 s（y 向下的画面坐标） */
const right = (p, v, ux, uy, wx, wy, s, o = {}) => p.pen([[v[0] + ux * s, v[1] + uy * s], [v[0] + (ux + wx) * s, v[1] + (uy + wy) * s], [v[0] + wx * s, v[1] + wy * s]], { w: 2.2, ta: 0.15, tb: 0.15, ...o });
/** 叉：x 是正中 */
const cross = (p, x, y, o = {}) => [p.pen([[x - 13, y - 13], [x + 13, y + 13]], { ...CORAL, w: 3.4, ...o }), p.pen([[x + 13, y - 13], [x - 13, y + 13]], { ...CORAL, w: 3.4, ...o })];
/** 过 (cx, cy)、方向 a 度的一条直线，两头各画到半径 r */
const through = (p, cx, cy, a, r, o = {}) => p.pen([P(cx, cy, a + 180, r), P(cx, cy, a, r)], { w: 3, ...o });

// 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者手画的符号（字体子集里没有的 ∠、⊥、°）
const ANG = Symbol('ang');
const PERP = Symbol('perp');
const DEG = Symbol('deg');
const isMark = (g) => g === ANG || g === PERP || g === DEG;
/** 角的记号 ∠：顶点在左下，横着一条边，斜着一条边。x 是这一截的左端，y 是基线，s 是字号 */
const angSym = (p, x, y, s, o = {}) => [
  p.pen([[x + s * 0.06, y], [x + s * 0.78, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }),
  p.pen([[x + s * 0.06, y], [x + s * 0.56, y - s * 0.6]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }),
];
/** 垂直的记号 ⊥：下面一条横线，中间一条竖线 */
const perpSym = (p, x, y, s, o = {}) => [
  p.pen([[x + s * 0.05, y], [x + s * 0.75, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o }),
  p.pen([[x + s * 0.4, y - s * 0.62], [x + s * 0.4, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o }),
];
/** 度的记号 °：一个小圈 */
const degSym = (p, x, y, s, o = {}) => p.circle(x + s * 0.11, y - s * 0.62, s * 0.075, { w: 2.4, ta: 0.1, tb: 0.1, ...o });
const mark = (g, p, x, y, s, o) => (g === ANG ? angSym(p, x, y, s, o) : g === PERP ? perpSym(p, x, y, s, o) : g === DEG ? degSym(p, x, y, s, o) : tx(p, x, y, s, g, o));
/** 直线的名字 ℓ：手写体的小写 L（Caveat 的 l 写出来像斜杠） */
const ellSym = (p, x, y, s, o = {}) => p.pen([[0.1, 0.02], [0.04, -0.38], [0.12, -0.82], [0.3, -0.9], [0.36, -0.7], [0.26, -0.3], [0.3, -0.08], [0.5, 0.02]].map(([u, v]) => [x + u * s, y + v * s]), { w: 3, ta: 0.1, tb: 0.1, ...o });
/** 扇形：从 a0 逆时针转到 a1 的一块颜色 */
const wedge = (p, cx, cy, r, a0, a1, col, o = {}) => p.blob([[cx, cy], ...arcPts(cx, cy, r, a0, a1, 24)].reverse(), col, { dx: 0, dy: 0, sp: 10, ...o });
/** 一行式子：算出每一截的起点和整行的宽度 */
const row = (x0, parts, size) => {
  let x = x0;
  const xs = parts.map((g) => {
    const s = x;
    x += isMark(g) ? size * (g === DEG ? 0.24 : 0.9) : width(g, size);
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
/** ∠n 和 ∠n = ∠m 这样的两截 */
const A1 = [ANG, ['1']], A2 = [ANG, ['2']], A3 = [ANG, ['3']], A4 = [ANG, ['4']];
const A5 = [ANG, ['5']];

// ---------- 三根木条和几种小记号 ----------
/** 过 c、方向 a 的一条线：两头各画 r0、r1 */
const both = (c, a, r0, r1) => [P(c[0], c[1], a + 180, r0), P(c[0], c[1], a, r1)];
/** 竖直的木条 */
const POST = (p, x, y0, y1, o = {}) => p.pen([[x, y0], [x + 1, y1]], { w: 6, ...o });
/** 擦掉过 c、方向 a 的一条线上从 r0 到 r1 的一条带 */
const strip = (c, a, r0, r1, hw = 4) => {
  const u = [Math.cos(a * RAD), -Math.sin(a * RAD)], n = [-u[1], u[0]];
  const s0 = P(c[0], c[1], a, r0), s1 = P(c[0], c[1], a, r1);
  return [[s0[0] + n[0] * hw, s0[1] + n[1] * hw], [s1[0] + n[0] * hw, s1[1] + n[1] * hw], [s1[0] - n[0] * hw, s1[1] - n[1] * hw], [s0[0] - n[0] * hw, s0[1] - n[1] * hw]];
};
const lineStrip = (c, a, r0, r1, rBack, hw) => [strip(c, a, r0, r1, hw), strip(c, a + 180, r0, rBack, hw)];
/** 擦掉顶点在 c 的一个角：只擦 r0 到 r1 之间、a0 到 a1 之间的一圈。擦过 90° 会蹭掉竖直木条靠右的半边，所以擦完要把那一小段木条补画回来 */
const arcWipe = (c, r0, r1, a0, a1) => [...arcPts(c[0], c[1], r0, a0, a1, 16), ...arcPts(c[0], c[1], r1, a1, a0, 16)];
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** 平行的记号：在线上一点 (x, y)、朝着方向 a 的小箭头 */
const chev = (p, x, y, a, o = {}) => {
  const u = [Math.cos(a * RAD), -Math.sin(a * RAD)], n = [-u[1], u[0]];
  return p.pen([[x - u[0] * 16 + n[0] * 8, y - u[1] * 16 + n[1] * 8], [x, y], [x - u[0] * 16 - n[0] * 8, y - u[1] * 16 - n[1] * 8]], { w: 2.6, ta: 0.05, tb: 0.05, ...o });
};
/** 角的编号：c 是顶点，a 是平分线的方向，r 是离顶点多远；字的心落在那个点上 */
const numAt = (p, c, a, r, s, o = {}) => mid(p, P(c[0], c[1], a, r)[0], P(c[0], c[1], a, r)[1] + 14, 38, s, { cps: 900, ...o });

// 六段纸：片头木条、转动木条认同位角、三角尺画平行线、内错角和同旁内角、先找截线、回到木条和小结
const PAGES = [
  // 1 片头：推在课题的第一个字上写下课题；竖直的木条、和它成 110° 的木条 b、再钉一根木条 a，∠2 先打问号
  {
    build(p) {
      const q = queue(p);
      const title = '探索直线平行的条件';
      const TW = width(title, 96, ZH);
      q(0.8, [zh(p, 96, 150, 96, title, { cps: 1200 })], { until: 3.2 });
      q(3.4, [p.blob(rrect(102, 82, TW - 8, 80, 10), C.mustard, { dx: 8, dy: 7, ang: -0.3, sp: 12, a: 0.75, d: 0.45 }), p.pen([[92, 174], [96 + TW / 2, 172], [96 + TW, 174]], { ...CORAL, w: 3.4 })], { gap: 0.08, until: at('l01', '装修工人') - 0.2 });
      // 竖直的木条；木条 b 和它所成的角 ∠1 = 110°（b 往右下斜 20°）
      const U = [520, 290], L = [520, 460]; // 木条从课题下面的珊瑚色线（y 174）以下开始
      q(at('l01', '一根竖直的木条') - 0.1, [POST(p, U[0], 190, 550)], { until: at('l01', '木条 b') - 0.15 });
      q(at('l01', '木条 b') - 0.1, [p.pen(both(U, -20, 240, 240), { w: 6 }), tx(p, 760, 400, 44, 'b')], { gap: 0.1, until: at('l01', '所成的角') - 0.15 });
      q(at('l01', '∠1 是') - 0.25, [arc(p, U[0], U[1], 56, -20, 90, { w: 2.6 }), midRow(p, 600, 240, 48, [['110'], DEG], { cps: 1000 })], { gap: 0.1, until: at('l02', '再钉一根木条') - 0.15 });
      // 再钉一根木条 a：它和竖直木条所成的角先打问号
      q(at('l02', '再钉一根木条') - 0.1, [p.pen(both(L, 12, 210, 210), { w: 6 }), tx(p, 740, 444, 44, 'a')], { gap: 0.1, until: at('l02', '所成的角') - 0.15 });
      q(at('l02', '∠2 是多少度') - 0.1, [arc(p, L[0], L[1], 56, 12, 90, { ...CORAL, w: 2.6 }), mid(p, 584, 402, 60, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l02')[1] + 0.2 });
    },
  },
  // 2 转动木条：∠2 小了越来越近，∠2 大了越来越远，∠2 = 110° 时平行；∠1、∠2 位置相同，是同位角
  {
    build(p) {
      const q = queue(p);
      const U = [380, 230], Lw = [380, 400];
      const R = 50; // ∠2 的三次弧同一个半径：擦了再画，接到竖直木条上的那一小段正好重上
      const RX = 700;
      // 竖直木条、木条 b、∠1 = 110°
      q(SC.turn + 0.3, [POST(p, U[0], 140, 500), p.pen(both(U, -20, 230, 230), { w: 6 })], { gap: 0.08, until: at('l03', '∠2 比') - 0.6 });
      // 木条 b 的名字、∠1 = 110°；转动木条 a：先斜向上，∠2 = 70°
      q(at('l03', '转动木条') - 0.1, [tx(p, 606, 326, 44, 'b'), arc(p, U[0], U[1], 56, -20, 90, { w: 2.6 }), midRow(p, 458, 200, 46, [['110'], DEG], { cps: 1000 }), p.pen(both(Lw, 20, 230, 230), { w: 6 }), arc(p, Lw[0], Lw[1], R, 20, 90), midRow(p, 433, 339, 40, [['70'], DEG], { cps: 1000 }), tx(p, 610, 246, 44, 'a')], { gap: 0.08, until: at('l03', '往右越来越近') - 0.15 });
      q(at('l03', '往右越来越近') - 0.1, [...write(p, RX, 250, 38, [...A2, [' = '], ['70'], DEG, ['   '], ['越来越近', ZH]], { cps: 1500, k: 0.82 })], { gap: 0.04, until: at('l03', '越来越远') - 0.15 });
      // ∠2 = 145°，比 110° 大：越来越远。换位置以前把上一根 a、它的弧和度数擦掉
      // 擦掉木条 a（只擦到线的头上，再长就擦到 b 的名字了）、∠2 的弧和两个标签，再把竖直木条在交点上下的那一小段补回来
      const wipeA = () => [...lineStrip(Lw, 20, 3, 234, 234).map((s) => p.erase(s)), p.erase(arcWipe(Lw, 34, 64, -60, 92)), p.erase(rect(400, 300, 66, 52)), p.erase(rect(600, 218, 40, 40)), POST(p, Lw[0], Lw[1] - 66, Lw[1] + 14)];
      q(at('l03', '∠2 比 110°', 1) - 0.3, [...wipeA(), p.pen([P(Lw[0], Lw[1], 125, 110), P(Lw[0], Lw[1], -55, 150)], { w: 6 }), arc(p, Lw[0], Lw[1], R, -55, 90), midRow(p, 486, 384, 40, [['145'], DEG], { cps: 1000 }), tx(p, 474, 536, 44, 'a')], { gap: 0.08, until: at('l03', '都不平行') - 0.15 });
      q(at('l03', '越来越远') + 0.4, [...write(p, RX, 314, 38, [...A2, [' = '], ['145'], DEG, ['   '], ['越来越远', ZH]], { cps: 1500, k: 0.82 })], { gap: 0.04, until: at('l04', '转到') - 0.15 });
      // 转到 ∠2 也等于 110°：两根木条方向相同，平行
      q(at('l04', '转到') - 0.1, [...lineStrip(Lw, -55, 3, 154, 114).map((s) => p.erase(s)), p.erase(arcWipe(Lw, 34, 64, -60, 92)), p.erase(rect(440, 344, 92, 52)), p.erase(rect(462, 506, 44, 44)), POST(p, Lw[0], Lw[1] - 66, Lw[1] + 14), p.pen(both(Lw, -20, 230, 230), { w: 6, ...CORAL }), arc(p, Lw[0], Lw[1], R, -20, 90, { ...CORAL, w: 2.6 }), midRow(p, 470, 358, 44, [['110'], DEG], { ...CORAL, cps: 1000 }), tx(p, 610, 496, 44, 'a', CORAL)], { gap: 0.08, until: at('l04', '互相平行') - 0.15 });
      q(at('l04', '互相平行') - 0.1, [chev(p, 277, 192, -20, CORAL), chev(p, 277, 362, -20, CORAL), ...write(p, RX, 378, 38, [...A2, [' = '], ['110'], DEG, ['   '], ['平行', ZH]], { ...CORAL, cps: 1500, k: 0.82 })], { gap: 0.06, until: at('l04', '∠1 和 ∠2 都在') - 0.15 });
      // ∠1 和 ∠2：都在竖直木条的右侧、木条的上方，位置相同
      q(at('l04', '∠1 和 ∠2 都在') - 0.1, [wedge(p, U[0], U[1], 100, -20, 90, C.coral, { a: 0.3 }), wedge(p, Lw[0], Lw[1], 100, -20, 90, C.coral, { a: 0.3 })], { gap: 0.1, until: at('l04', '叫作同位角') - 0.15 });
      q(at('l04', '叫作同位角') - 0.1, [wash(p, RX - 8, 150, 196, 58, C.mustard, { a: 0.7 }), zh(p, RX + 8, 196, 48, '同位角', CORAL)], { gap: 0.06, until: at('l05', '同位角相等') - 0.15 });
      q(at('l05', '同位角相等') - 0.1, [zh(p, RX, 470, 40, '同位角相等，两直线平行', CORAL)], { until: span('l05')[1] + 0.2 });
      q(span('l05')[1], [wash(p, RX - 10, 432, 420, 56, C.mustard, { a: 0.7 })], { until: span('l05')[1] + 1.2 });
    },
  },
  // 3 三角尺画平行线：一条边贴着直尺画一条，推过去再画一条；直尺是截线，两个角是同位角；过直线外一点只有一条；平行于同一条直线的两条直线也平行
  {
    build(p) {
      const q = queue(p);
      const RX = 296; // 直尺的右边
      // 直尺
      q(SC.ruler + 0.3, [p.box(250, 200, 40, 320, 6, { w: 2.6 }), ...[230, 290, 350, 410, 470].map((y) => p.pen([[250, y], [264, y]], { w: 2 }))], { gap: 0.04, until: at('l06', '三角尺的一条边') - 0.15 });
      // 三角尺：A 是贴着直尺的直角顶点，两条直角边各 140；中间的洞和直角记号
      const tri = (A, o = {}) => {
        const C = [A[0], A[1] - 140], B = [A[0] + 140, A[1]], G = [(A[0] + C[0] + B[0]) / 3, (A[1] + C[1] + B[1]) / 3];
        const hole = [A, C, B].map((v) => [G[0] + (v[0] - G[0]) * 0.5, G[1] + (v[1] - G[1]) * 0.5]);
        return [p.pen([A, C], { w: 2.6, ...o }), p.pen([C, B], { w: 2.6, ...o }), p.pen([B, A], { w: 2.6, ...o }), p.pen([...hole, hole[0]], { w: 2, ...o }), right(p, A, 0, -1, 1, 0, 16, o)];
      };
      const A1 = [RX, 500];
      q(at('l06', '三角尺的一条边') - 0.1, tri(A1), { gap: 0.04, until: at('l06', '沿着另一条边') - 0.15 });
      // 沿着另一条边画一条直线 l
      q(at('l06', '沿着另一条边') - 0.1, [p.pen([[RX, 500], [1040, 501]], { w: 3.4 }), ellSym(p, 1056, 512, 44)], { gap: 0.06, until: at('l07', '推过去') - 0.15 });
      // 贴着直尺推过去：三角尺往上挪，再画一条 m
      const A2 = [RX, 300];
      q(at('l07', '推过去') - 0.1, [p.arrow(bez([500, 470], [570, 430], [570, 340], [500, 300]), { head: 12, w: 2.6, d: 0.4 }), ...tri(A2)], { gap: 0.04, until: at('l07', '再画一条') - 0.15 });
      q(at('l07', '再画一条') - 0.1, [p.pen([[RX, 300], [1040, 301]], { w: 3.4 }), tx(p, 1054, 312, 44, 'm')], { gap: 0.06, until: at('l07', '两次画的角') - 0.15 });
      // 直尺是截线：直尺标 c；两次画的角是同位角
      q(at('l07', '直尺是截线') - 0.1, [tx(p, 258, 186, 44, 'c')], { until: at('l07', '两次画的角') - 0.15 });
      q(at('l07', '两次画的角') - 0.1, [arc(p, A1[0], A1[1], 40, 0, 90), arc(p, A2[0], A2[1], 40, 0, 90), numAt(p, A1, 45, 66, '1'), numAt(p, A2, 45, 66, '2')], { gap: 0.06, until: at('l07', '两个角相等') - 0.15 });
      // 两个角相等：两个编号下面垫上芥末黄；所以两条直线平行：平行记号
      q(at('l07', '两个角相等') - 0.1, [wash(p, 322, 434, 46, 46, C.mustard, { dx: 0, dy: 0, a: 0.8 }), wash(p, 322, 234, 46, 46, C.mustard, { dx: 0, dy: 0, a: 0.8 })], { gap: 0.1, until: at('l07', '所以两条直线平行') - 0.15 });
      q(at('l07', '所以两条直线平行') - 0.1, [chev(p, 720, 500, 0, CORAL), chev(p, 720, 300, 0, CORAL)], { gap: 0.1, until: at('l08', '过直线外一点') - 0.15 });
      // 过直线外一点，有且只有一条直线和已知直线平行：两条长线的右边留着一半，点 P 落在 m、ℓ 之间，过 P 画一条珊瑚色的 b
      q(at('l08', '过直线外一点') - 0.1, [dot(p, 900, 380), tx(p, 886, 372, 44, 'P')], { gap: 0.06, until: at('l08', '有且只有一条') - 0.15 });
      q(at('l08', '有且只有一条') - 0.1, [p.pen([[640, 380], [1150, 381]], { w: 3.4, ...CORAL }), tx(p, 1160, 392, 44, 'b', CORAL)], { gap: 0.06, until: at('l08', '平行于同一条直线') - 0.15 });
      // 平行于同一条直线的两条直线，也互相平行：m、ℓ 都和 b 平行
      q(at('l08', '平行于同一条直线') - 0.1, [chev(p, 760, 300, 0, CORAL), chev(p, 760, 500, 0, CORAL)], { gap: 0.06, until: at('l08', '也互相平行') - 0.15 });
      q(at('l08', '也互相平行') - 0.1, [chev(p, 760, 380, 0, CORAL), zh(p, 960, 262, 30, '也互相平行', CORAL)], { gap: 0.06, until: span('l08')[1] + 0.2 });
    },
  },
  // 4 内错角和同旁内角：∠5 和 ∠4 是内错角，∠5 和 ∠2 是同旁内角；道理都是换成同位角
  {
    build(p) {
      const q = queue(p);
      const O = [445, 270], Pc = [380, 450]; // 上交点 O 在直线 a 上，下交点在直线 b 上
      const RX = 790;
      // 两条直线 a、b 被直线 c 所截
      q(SC.inner + 0.3, [p.pen([[150, 270], [720, 271]], { w: 3 }), p.pen([[150, 450], [720, 451]], { w: 3 }), p.pen([P(Pc[0], Pc[1], 250, 32), P(Pc[0], Pc[1], 70, 322)], { w: 3 }), tx(p, 734, 282, 44, 'a'), tx(p, 734, 462, 44, 'b'), tx(p, 500, 142, 44, 'c')], { gap: 0.08, until: at('l09', '∠5 和 ∠4') - 0.15 });
      // 内错角：∠5 在上交点的右下，∠4 在下交点的左上，都在两条直线之间、截线的两旁
      q(at('l09', '∠5 和 ∠4') - 0.1, [wedge(p, O[0], O[1], 96, 250, 360, C.coral, { a: 0.28 }), wedge(p, Pc[0], Pc[1], 96, 90, 200, C.coral, { a: 0.28 }), arc(p, O[0], O[1], 44, 250, 360, { ...CORAL, w: 2.8 }), arc(p, Pc[0], Pc[1], 44, 90, 200, { ...CORAL, w: 2.8 }), numAt(p, O, 305, 78, '5', CORAL), numAt(p, Pc, 145, 78, '4', CORAL)], { gap: 0.06, until: at('l09', '叫作内错角') - 0.15 });
      q(at('l09', '叫作内错角') - 0.1, [wash(p, RX - 8, 118, 196, 58, C.mustard, { a: 0.7 }), zh(p, RX + 8, 164, 48, '内错角', CORAL)], { gap: 0.06, until: at('l10', '∠5 和 ∠2') - 0.15 });
      // 同旁内角：∠5 和 ∠2，都在两条直线之间、截线的右侧
      q(at('l10', '∠5 和 ∠2') - 0.1, [wedge(p, O[0], O[1], 96, 250, 360, C.mustard, { a: 0.55 }), wedge(p, Pc[0], Pc[1], 96, 0, 70, C.mustard, { a: 0.55 }), arc(p, O[0], O[1], 44, 250, 360, { w: 2.8 }), arc(p, Pc[0], Pc[1], 44, 0, 70, { w: 2.8 }), numAt(p, O, 305, 78, '5', CORAL), numAt(p, Pc, 35, 78, '2')], { gap: 0.06, until: at('l10', '叫作同旁内角') - 0.15 });
      q(at('l10', '叫作同旁内角') - 0.1, [wash(p, RX - 8, 198, 246, 58, C.mustard, { a: 0.7 }), zh(p, RX + 8, 244, 48, '同旁内角', CORAL)], { gap: 0.06, until: at('l11', '∠3 是') - 0.15 });
      // 道理：∠3 是 ∠5 的对顶角，∠3 和 ∠4 是同位角
      const R2 = [ANG, ['3 = '], ...A5, ['（对顶角）', ZH]];
      const R3 = [ANG, ['3'], [' 和 ', ZH], ...A4, ['（同位角）', ZH]];
      q(at('l11', '∠3 是') - 0.1, [arc(p, O[0], O[1], 44, 70, 180, { w: 2.8 }), numAt(p, O, 125, 78, '3'), ...write(p, RX, 318, 32, R2, { cps: 1800, k: 0.82 })], { gap: 0.06, until: at('l11', '∠3 和 ∠4') - 0.15 });
      const r3 = row(RX, R3, 32);
      q(at('l11', '∠3 和 ∠4') - 0.1, [...write(p, RX, 364, 32, R3, { cps: 1800, k: 0.82 })], { gap: 0.04, until: at('l11', '∠5 = ∠4') - 0.15 });
      // ∠5 = ∠4，就有 ∠3 = ∠4：同位角相等，两直线平行
      q(at('l11', '∠5 = ∠4') - 0.1, [...write(p, RX, 414, 44, [...A5, [' = '], ...A4], { ...CORAL, cps: 1400 })], { gap: 0.04, until: at('l11', '就有') - 0.15 });
      q(at('l11', '就有') - 0.1, [wash(p, r3.xs[0] - 6, 334, r3.w + 12, 44, C.mustard, { a: 0.7 })], { until: at('l11', '同位角相等') - 0.15 });
      q(at('l11', '同位角相等') - 0.1, [zh(p, RX, 470, 34, '同位角相等，两直线平行', CORAL)], { until: at('l12', '∠5 和 ∠2') - 0.15 });
      // 同旁内角也一样：∠5 的邻补角 ∠1 和 ∠2 是同位角
      q(at('l12', '∠5 和 ∠2') - 0.1, [wedge(p, Pc[0], Pc[1], 96, 0, 70, C.mustard, { a: 0.75 }), wedge(p, O[0], O[1], 96, 250, 360, C.mustard, { a: 0.75 })], { gap: 0.08, until: at('l12', '邻补角 ∠1') - 0.15 });
      q(at('l12', '邻补角 ∠1') - 0.1, [wedge(p, O[0], O[1], 96, 0, 70, C.mustard, { a: 0.55 }), arc(p, O[0], O[1], 44, 0, 70, { w: 2.8 }), numAt(p, O, 35, 66, '1')], { gap: 0.06, until: at('l12', '是同位角') - 0.15 });
      const R5 = [ANG, ['1 + '], ...A5, [' = '], ['180'], DEG, ['   '], ['互补', ZH]];
      const R6 = [ANG, ['1 = '], ...A2, ['   '], ['同位角，相等', ZH]];
      q(at('l12', '是同位角') - 0.1, [...write(p, RX, 516, 30, R5, { cps: 1800, k: 0.82 }), ...write(p, RX, 558, 30, R6, { ...CORAL, cps: 1800, k: 0.82 })], { gap: 0.06, until: at('l12', '所以') - 0.15 });
      // 所以：两条判定
      q(at('l12', '所以') - 0.1, [zh(p, 170, 512, 28, '内错角相等，两直线平行', CORAL), zh(p, 170, 552, 28, '同旁内角互补，两直线平行', CORAL)], { gap: 0.06, until: span('l12')[1] + 0.2 });
    },
  },
  // 5 先找截线：a 被 l 所截、b 被 m 所截，两个 70° 的角位置相同，可不是同位角
  {
    build(p) {
      const q = queue(p);
      const Q = [330, 260], Rm = [620, 440];
      const RX = 880;
      q(SC.cut + 0.3, [p.pen([[150, 260], [760, 261]], { w: 3 }), p.pen([P(Q[0], Q[1], 250, 62), P(Q[0], Q[1], 70, 130)], { w: 3 }), tx(p, 774, 272, 44, 'a'), ellSym(p, 384, 152, 44)], { gap: 0.06, until: at('l13', '先找截线') - 0.3 });
      q(at('l13', '先找截线') - 0.1, [wash(p, RX - 12, 128, 176, 52, C.mustard, { a: 0.75 }), zh(p, RX, 174, 40, '先找截线', CORAL)], { gap: 0.06, until: at('l13', '位置相同') - 0.15 });
      q(at('l13', '∠1 和 ∠2') - 0.1, [p.pen([[150, 440], [760, 441]], { w: 3 }), p.pen([P(Rm[0], Rm[1], 250, 62), P(Rm[0], Rm[1], 70, 130)], { w: 3 }), tx(p, 774, 452, 44, 'b'), tx(p, 622, 314, 44, 'm')], { gap: 0.06, until: at('l13', '可是') - 0.15 });
      // ∠1 和 ∠2，都是 70°，位置相同
      q(at('l13', '位置相同') - 0.1, [arc(p, Q[0], Q[1], 36, 0, 70, { w: 2.6 }), arc(p, Rm[0], Rm[1], 36, 0, 70, { w: 2.6 }), numAt(p, Q, 35, 68, '1'), numAt(p, Rm, 35, 68, '2'), midRow(p, 450, 190, 40, [['70'], DEG], { cps: 1000 }), midRow(p, 740, 360, 40, [['70'], DEG], { cps: 1000 })], { gap: 0.06, until: at('l13', '截 b 的是') - 0.15 });
      // 截 a 的是直线 l，截 b 的是直线 m：两条截线换成珊瑚色（珊瑚色压在墨线下面，先擦掉墨线，再把 a、b 在交点上的那一小段补回来）
      const retrace = (c, a, rBack, rFwd, y) => [p.erase(strip(c, a, 3, rFwd, 4)), p.erase(strip(c, a + 180, 3, rBack, 4)), p.pen([P(c[0], c[1], a + 180, rBack), P(c[0], c[1], a, rFwd)], { ...CORAL, w: 3.6 }), p.pen([[c[0] - 16, y], [c[0] + 16, y + 0.05]], { w: 3 })];
      q(at('l13', '可是') - 0.1, retrace(Q, 70, 62, 130, 260), { gap: 0.02, until: at('l13', '截 b 的是') - 0.15 });
      q(at('l13', '截 b 的是') - 0.1, retrace(Rm, 70, 62, 130, 440), { gap: 0.02, until: span('l13')[1] + 0.2 });
      // 没有一条直线同时截 a、b：不是同位角；度数相等也判断不了平行
      q(at('l14', '它们不是同位角') - 0.1, [cross(p, RX + 12, 236), zh(p, RX + 44, 250, 36, '不是同位角', CORAL)], { gap: 0.06, until: at('l14', '度数相等') - 0.15 });
      q(at('l14', '度数相等') - 0.1, [zh(p, RX, 316, 30, '度数相等，也判断不了平行', CORAL)], { until: at('l14', '先找截线') - 0.15 });
      // 先找截线，再认角，最后写理由
      const steps = [['找截线', 408], ['认角', 464], ['写理由', 520]];
      steps.forEach(([s, y], i) => q(at('l14', '先找截线') - 0.1 + i * 1.1, [tx(p, RX, y, 36, String(i + 1), CORAL), zh(p, RX + 44, y, 36, s)], { gap: 0.04, until: at('l14', '先找截线') + 0.6 + i * 1.1 }));
    },
  },
  // 6 回到木条：∠2 转到 110°，a 和 b 平行；右边小结卡；下面动手的四样
  {
    build(p) {
      const q = queue(p);
      const U = [330, 230], Lw = [330, 400], R = 50;
      // 竖直木条、木条 b、∠1 = 110°；木条 a 先斜着，∠2 还不是 110°
      q(SC.recap + 0.3, [POST(p, U[0], 140, 480), p.pen(both(U, -20, 190, 190), { w: 6 }), tx(p, 520, 306, 44, 'b'), arc(p, U[0], U[1], 56, -20, 90, { w: 2.6 }), midRow(p, 408, 189, 46, [['110'], DEG], { cps: 1000 })], { gap: 0.08, until: at('l15', '竖直木条截') - 0.15 });
      q(at('l15', '竖直木条截') - 0.1, [p.pen(both(Lw, 12, 190, 190), { w: 6 }), tx(p, 520, 376, 44, 'a')], { gap: 0.08, until: at('l15', '∠1 和 ∠2') - 0.15 });
      q(at('l15', '∠1 和 ∠2') - 0.1, [arc(p, Lw[0], Lw[1], R, 12, 90), numAt(p, Lw, 51, 76, '2')], { gap: 0.06, until: at('l15', '∠2 转到') - 0.15 });
      // ∠2 转到 110°：a 转到和 b 平行的位置，两个角相等
      q(at('l15', '∠2 转到') - 0.1, [...lineStrip(Lw, 12, 3, 194, 194).map((s) => p.erase(s)), p.erase(arcWipe(Lw, 34, 64, -30, 92)), p.erase(rect(354, 318, 48, 48)), p.erase(rect(514, 342, 44, 44)), POST(p, Lw[0], Lw[1] - 66, Lw[1] + 14), p.pen(both(Lw, -20, 190, 190), { w: 6, ...CORAL }), arc(p, Lw[0], Lw[1], R, -20, 90, { ...CORAL, w: 2.6 }), midRow(p, 424, 380, 44, [['110'], DEG], { ...CORAL, cps: 1000 }), numAt(p, Lw, 70, 76, '2', CORAL), tx(p, 520, 476, 44, 'a', CORAL)], { gap: 0.06, until: at('l15', '和 ∠1 相等') - 0.15 });
      q(at('l15', '和 ∠1 相等') - 0.1, [wedge(p, U[0], U[1], 100, -20, 90, C.coral, { a: 0.3 }), wedge(p, Lw[0], Lw[1], 100, -20, 90, C.coral, { a: 0.3 }), chev(p, 226, 192, -20, CORAL), chev(p, 226, 362, -20, CORAL)], { gap: 0.08, until: at('l16', '小结') - 0.15 });
      // 小结卡
      const X = 640, TOPY = 96, CW = 560, CH = 300;
      q(span('l15')[1] - 3.2, [p.box(X, TOPY, CW, CH, 16, { w: 2.4 })], { until: at('l16', '小结') - 0.15 }); // 框要走三秒多，等说到「小结」再画就来不及
      q(at('l16', '小结') - 0.1, [zh(p, X + 24, TOPY + 54, 36, '小结')], { until: at('l16', '同位角相等') - 0.15 });
      q(at('l16', '同位角相等') - 0.1, [zh(p, X + 24, TOPY + 112, 34, '同位角相等，两直线平行')], { until: at('l16', '内错角相等') - 0.15 });
      q(at('l16', '内错角相等') - 0.1, [zh(p, X + 24, TOPY + 170, 34, '内错角相等，两直线平行')], { until: at('l16', '同旁内角互补') - 0.15 });
      q(at('l16', '同旁内角互补') - 0.1, [zh(p, X + 24, TOPY + 228, 34, '同旁内角互补，两直线平行')], { until: at('l16', '判断以前') - 0.15 });
      // 判断以前，先找截线：卡片下面一行字
      q(at('l16', '判断以前') - 0.1, [zh(p, X + 24, TOPY + CH + 44, 32, '判断以前，先找截线', CORAL)], { until: span('l16')[1] + 0.2 });
      q(span('l16')[1], [wash(p, X + 10, TOPY + 10, CW - 20, CH - 20, COL.sheet, { a: 0.35 })], { until: at('l17', '转一转') - 0.3 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      const names = ['转一转', '认一认', '画一画', '闯关'];
      const cues = names.map((s) => at('l17', s));
      const pos = [[110, 500], [380, 500], [650, 500], [930, 500]];
      const icon = [
        // 转一转：两条交叉的直线，一个弯箭头
        (x, y) => [p.pen([[x + 4, y + 54], [x + 68, y + 10]], { w: 2 }), p.pen([[x + 4, y + 10], [x + 68, y + 54]], { w: 2 }), p.arrow(bez([x + 54, y - 2], [x + 74, y - 18], [x + 100, y - 4], [x + 96, y + 20], 12), { head: 8, w: 2, d: 0.2 })],
        // 认一认：竖直木条截两根木条，右上的两个角涂上珊瑚色
        (x, y) => [p.pen([[x + 30, y + 2], [x + 31, y + 58]], { w: 2 }), p.pen([[x + 2, y + 22], [x + 76, y + 14]], { w: 2 }), p.pen([[x + 2, y + 48], [x + 76, y + 40]], { w: 2 }), wedge(p, x + 30, y + 18, 16, -6, 90, C.coral, { dx: 0, dy: 0, sp: 6, a: 0.6, d: 0.2 }), wedge(p, x + 30, y + 44, 16, -6, 90, C.coral, { dx: 0, dy: 0, sp: 6, a: 0.6, d: 0.2 })],
        // 画一画：直尺和一块三角尺
        (x, y) => [p.box(x + 4, y + 2, 14, 56, 3, { w: 2 }), p.pen([[x + 20, y + 52], [x + 20, y + 8]], { w: 2 }), p.pen([[x + 20, y + 8], [x + 62, y + 52]], { w: 2 }), p.pen([[x + 62, y + 52], [x + 20, y + 52]], { w: 2 }), p.pen([[x + 70, y + 16], [x + 100, y + 16]], { ...CORAL, w: 2 })],
        // 闯关：旗（旗杆和一面方旗）
        (x, y) => [p.pen([[x + 14, y + 4], [x + 14, y + 58]], { w: 2, d: 0.16 }), p.pen([[x + 14, y + 6], [x + 58, y + 6], [x + 58, y + 34], [x + 14, y + 34]], { w: 2, d: 0.22 })],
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
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去；落笔之前先把镜头挪好，别让笔到字幕条底下去写。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  // 推近的倍数有上限：图上最靠下的笔迹推近以后还在字幕条上面才行，镜头还要略偏下；右边的字出来以前退开
  // 第 1 段 片头：推在课题的第一个字上，写下课题再退开
  [0.0, 0, 144, 118, 2.6, -3],
  [2.7, 0, 330, 125, 1.9, -2.4],
  [3.5, 0, 640, 360, 1.0, -1.2, 'g'],
  [at('l01', '一根竖直的木条') - 0.2, 0, 640, 360, 1.0, 1.0],
  [SC.turn - 0.2, 0, 640, 360, 1.0, 1.0],
  // 第 2 段 转动木条：推在木条的交点上（竖直木条下端在 y 500，只推到 1.2 倍、镜头在 y 330），a 往下斜以前退开
  [SC.turn + 0.3, 1, 400, 330, 1.2, -1.2, 'g'],
  [SC.turn + 4.5, 1, 640, 360, 1.0, 0.0, 'g'],
  [SC.ruler - 0.2, 1, 640, 360, 1.0, 1.0],
  // 第 3 段 三角尺：推在三角尺上（直尺下端在 y 520，只推到 1.1 倍、镜头在 y 340），画长线以前退开
  [SC.ruler + 0.3, 2, 420, 340, 1.1, -1.0, 'g'],
  [SC.ruler + 5.0, 2, 640, 360, 1.0, 0.0, 'g'],
  [SC.inner - 0.2, 2, 640, 360, 1.0, 1.0],
  // 第 4 段 内错角、同旁内角：推在两条线和截线的交点上（下边 labels 到 y 470，推到 1.25 倍、镜头在 y 330），右边的字以前退开
  [SC.inner + 0.3, 3, 440, 330, 1.25, -1.0, 'g'],
  [SC.inner + 5.0, 3, 640, 360, 1.0, 0.0, 'g'],
  [SC.cut - 0.2, 3, 640, 360, 1.0, 1.0],
  // 第 5 段 先找截线：一开场右边的字就出来，不推近，只慢慢漂一点
  [SC.cut + 0.3, 4, 640, 360, 1.0, -0.8, 'g'],
  [SC.recap - 0.2, 4, 640, 360, 1.0, 0.6],
  // 第 6 段 回到木条：推在木条上（竖直木条下端在 y 480，推到 1.2 倍、镜头在 y 316），小结卡落笔以前退开
  [SC.recap + 0.3, 5, 330, 316, 1.2, -1.5, 'g'],
  [SC.recap + 6.0, 5, 640, 360, 1.0, -0.3, 'g'],
  [SC.recap + 60.0, 5, 640, 360, 1.0, 0.8],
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
        throw new Error(`第 ${k + 1} 段分镜出错：${e && e.message}`); // 报错带上是哪一段，不然只有一行压缩过的堆栈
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
