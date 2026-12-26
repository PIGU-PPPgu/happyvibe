// 整式的除法 · 开场讲解，平板速写版：分镜。
// 一块长方形纸起头：面积除以长，是两个单项式相除。想「除式乘什么，积是被除式」，一步一步落下单项式相除的法则，再乘回去检验；
// 然后一项一项地除，算一道乘方、乘除混在一起的题，最后回到片头的长方形。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000），画面收在 y 565 以内。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, bez, rrect } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const M = '−';
const SUP = { dy: -0.46, s: 0.62 }; // 指数：写在右上角，小一号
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
  sheet: '#efd58a', // 那一块长方形纸
  one: '#cbb8dc', // 小结的第一张卡
  two: '#a3cbc4', // 小结的第二张卡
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
const zmid = (p, xc, y, size, str, o = {}) => zh(p, xc - width(str, size, ZH) / 2, y, size, str, o);
/** 色块：垫在一块的下面，往右下错开一点 */
const wash = (p, x, y, w, h, col, o = {}) => p.blob(rrect(x, y, w, h, 6), col, { dx: 7, dy: 6, ang: -0.35, sp: 12, a: 0.72, d: 0.45, ...o });
/** 珊瑚色的一圈 */
const loopR = (p, x, y, w, h, r, o = {}) => p.loop(rrect(x, y, w, h, r, 4), { w: 2.6, d: 0.5, ...CORAL, ...o });
/** 把一截字圈起来：x 是这截字的起点，w 是宽，y 是基线，s 是字号 */
const ring = (p, x, w, y, s, o) => loopR(p, x - 8, y - s * 0.98, w + 16, s * 1.14, 12, o);
/** 贴得紧的一圈：左右只留一点，挨着的字不叠上 */
const ringT = (p, x, w, y, s, o) => loopR(p, x - 5, y - s * 0.98, w + 10, s * 1.14, 10, o);
/** 尺寸线：两头小竖线，中间一道 */
const dimH = (p, x0, x1, y, o = {}) => [p.pen([[x0, y - 7], [x0, y + 7]], { w: 2, p: 0.85, ...o }), p.pen([[x0, y], [x1, y - 1]], { w: 1.8, p: 0.8, ...o }), p.pen([[x1, y - 7], [x1, y + 7]], { w: 2, p: 0.85, ...o })];
const dimV = (p, y0, y1, x, o = {}) => [p.pen([[x - 7, y0], [x + 7, y0]], { w: 2, p: 0.85, ...o }), p.pen([[x, y0], [x - 1, y1]], { w: 1.8, p: 0.8, ...o }), p.pen([[x - 7, y1], [x + 7, y1]], { w: 2, p: 0.85, ...o })];
/** 这一段的笔排成一条队：上一串画完才开下一串。返回这一串画完的时刻 */
const queue = (p) => {
  let last = -1;
  return (t0, items, o = {}) => {
    const s = Math.max(t0, last + 0.04);
    last = p.seq(s, items, o);
    return last;
  };
};
/** 分几截写的一行：每一截从哪儿开始写（几截依次排下来） */
const starts = (x0, runs, size) => {
  let x = x0;
  return runs.map((r) => {
    const s = x;
    x += width(r, size);
    return s;
  });
};
const gstarts = (x0, groups, size) => {
  const s = starts(x0, groups.flat(), size);
  let k = 0;
  return groups.map((g) => {
    const x = s[k];
    k += g.length;
    return x;
  });
};

// 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者手画的除号、乘号（字体里没有）
const DV = Symbol('dv');
const TM = Symbol('tm');
const isMark = (g) => g === DV || g === TM;
/** 除号：x 是这一截的左端，y 是这一行的基线，s 是字号。Caveat 的空格很窄，除号这一截自己带上两边的空（宽 s 的 0.9） */
const dv = (p, x, y, s, o = {}) => {
  const yb = y - s * 0.27; // 横线压在字腰上
  const c = x + s * 0.45; // 正中
  return [
    p.pen([[x + s * 0.14, yb], [x + s * 0.76, yb + 1]], { w: 3.2, ta: 0.2, tb: 0.2, d: 0.14, ...o }),
    p.pen([[c - s * 0.015, yb - s * 0.27], [c + s * 0.015, yb - s * 0.27]], { w: 6.5, d: 0.05, ...o }),
    p.pen([[c - s * 0.015, yb + s * 0.25], [c + s * 0.015, yb + s * 0.25]], { w: 6.5, d: 0.05, ...o }),
  ];
};
/** 乘号：画在这一截的正中，两边同样留空 */
const tm = (p, x, y, s, o = {}) => {
  const cx = x + s * 0.45;
  const cy = y - s * 0.33;
  const r = s * 0.16;
  return [p.pen([[cx - r, cy - r], [cx + r, cy + r]], { w: 3, ta: 0.2, tb: 0.2, d: 0.1, ...o }), p.pen([[cx + r, cy - r], [cx - r, cy + r]], { w: 3, ta: 0.2, tb: 0.2, d: 0.1, ...o })];
};
const mark = (g, p, x, y, s, o) => (g === DV ? dv(p, x, y, s, o) : g === TM ? tm(p, x, y, s, o) : tx(p, x, y, s, g, o));
/** 一行式子：算出每一截的起点和整行的宽度 */
const row = (x0, parts, size) => {
  let x = x0;
  const xs = parts.map((g) => {
    const s = x;
    x += isMark(g) ? size * 0.9 : width(g, size);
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
/** 对勾：x 是勾尖 */
const tick = (p, x, y, o = {}) => p.pen([[x, y - 16], [x + 12, y - 2], [x + 40, y - 46]], { ...CORAL, w: 3.4, d: 0.25, ...o });

// 九段纸：片头、想商、系数对系数、法则卡、负号和分数、用乘法检验、多项式除以单项式、混合运算、小结
const PAGES = [
  // 1 片头：推在课题的第一个字上写下课题；再画一块长方形纸，面积除以长，先留一个问号
  {
    build(p) {
      const q = queue(p);
      const title = '整式的除法';
      const TW = width(title, 96, ZH);
      q(0.8, [zh(p, 96, 150, 96, title, { cps: 1200 })], { until: 3.2 });
      q(3.4, [p.blob(rrect(102, 82, TW - 8, 80, 10), C.mustard, { dx: 8, dy: 7, ang: -0.3, sp: 12, a: 0.75, d: 0.45 }), p.pen([[92, 174], [96 + TW / 2, 172], [96 + TW, 174]], { ...CORAL, w: 3.4 })], { gap: 0.08, until: at('l01', '一块长方形纸') - 0.2 });
      // 一块长方形纸：面积 12x³y，长 3x²
      q(at('l01', '一块长方形纸') - 0.1, [p.box(120, 250, 440, 220, 4, { w: 2.6 }), wash(p, 127, 257, 426, 206, COL.sheet, { a: 0.5 })], { gap: 0.05, until: at('l01', '面积是') - 0.15 });
      q(at('l01', '面积是') - 0.1, [mid(p, 340, 374, 60, [['12'], ['x'], ['3', SUP], ['y']], { cps: 1000 })], { until: at('l01', '长是') - 0.15 });
      q(at('l01', '长是') - 0.1, [...dimH(p, 120, 560, 504), mid(p, 340, 552, 40, [['3'], ['x'], ['2', SUP]], { cps: 1200 })], { gap: 0.03, until: at('l01', '宽是多少') - 0.15 });
      // 宽是多少：左边一条尺寸线，先写一个问号
      q(at('l01', '宽是多少') - 0.1, [...dimV(p, 250, 470, 92), mid(p, 56, 370, 48, '?', { cps: 900 })], { gap: 0.03, until: at('l02', '宽就等于') - 0.1 });
      // 宽等于面积除以长
      const F1 = [['= '], ['12'], ['x'], ['3', SUP], ['y'], ' ', DV, ' ', ['3'], ['x'], ['2', SUP]];
      const xF = 640 + width('宽', 44, ZH) + 10;
      q(at('l02', '宽就等于') - 0.1, [zh(p, 640, 374, 44, '宽'), ...write(p, xF, 374, 56, F1, { cps: 1200 })], { gap: 0.04, until: at('l02', '怎么除') - 0.15 });
      // 怎么除：先留一个问号
      q(at('l02', '怎么除') - 0.1, [tx(p, xF + row(0, F1, 56).w, 374, 56, [[' = '], ['?']], { ...CORAL, cps: 900 }), loopR(p, 34, 326, 46, 60, 10)], { gap: 0.08, until: span('l02')[1] + 0.2 });
    },
  },
  // 2 想商：x⁵y ÷ x²，想「x² 乘什么，积是 x⁵y」；指数相减，y 原样写进商里
  {
    build(p) {
      const q = queue(p);
      const FA = 64;
      const X5 = [['x'], ['5', SUP]];
      const X2 = [['x'], ['2', SUP]];
      const X3Y = [['x'], ['3', SUP], ['y']]; // 商：先空着这个位置
      const A = [...X5, ['y'], ' ', DV, ' ', ...X2, [' = '], X3Y]; // x⁵y ÷ x² = x³y
      const ra = row(640 - row(0, A, FA).w / 2, A, FA);
      const ya = 170;
      q(SC.why + 0.2, [write(p, ra.xs[0], ya, FA, A, { cps: 1300 }, 0, 8)], { gap: 0.05, until: at('l03', '除法是乘法的逆运算') - 0.15 });
      // 想：x² · ？= x⁵y
      const FB = 56;
      const B = [...X2, ['  ·  '], X3Y, [' = '], ...X5, ['y']];
      const rb = row(270, B, FB);
      const yb = 300;
      q(at('l03', '除法是乘法的逆运算') - 0.1, [zh(p, 150, yb, 40, '想：'), ...write(p, rb.xs[0], yb, FB, B, { cps: 1300 }, 0, 3)], { gap: 0.05, until: at('l03', '想一想') - 0.05 });
      q(at('l03', '想一想') - 0.05, [tx(p, rb.xs[3], yb, FB, '?', { cps: 900 }), ...write(p, rb.xs[0], yb, FB, B, { cps: 1200 }, 4), tx(p, ra.xs[8], ya, FA, [' = '], { cps: 900 }), tx(p, ra.xs[9], ya, FA, '?', { cps: 900 })], { gap: 0.04, until: span('l03')[1] + 0.1 });
      // x² · x³y = x⁵y：问号处写上商
      const wq = width('?', FB);
      q(at('l04', 'x 的平方乘') - 0.05, [p.erase(rrect(rb.xs[3] - 10, yb - FB, wq + 20, FB * 1.25)), tx(p, rb.xs[3], yb, FB, X3Y, { ...CORAL, cps: 1000 })], { gap: 0.04, until: at('l04', '正好是') - 0.1 });
      // 正好是被除式：右边打一个勾
      q(at('l04', '正好是') - 0.1, [tick(p, rb.xs[0] + row(0, B, FB).w + 34, yb)], { until: at('l04', '所以商是') - 0.1 });
      // 所以 x⁵y ÷ x² = x³y
      q(at('l04', '所以商是') - 0.05, [p.erase(rrect(ra.xs[9] - 10, ya - FA, wq * 1.3 + 20, FA * 1.25)), tx(p, ra.xs[9], ya, FA, X3Y, { ...CORAL, cps: 1000 })], { gap: 0.04, until: at('l05', '对一对指数') - 0.15 });
      // 对一对指数：x⁵、x²、x³ 圈在一起，5 − 2 = 3
      const xI = 150 + width('x', 44) + 6;
      const xE = xI + width('的指数', 36, ZH) + 10;
      q(at('l05', '对一对指数') - 0.1, [tx(p, 150, 420, 44, ['x'], { cps: 900 }), zh(p, xI, 420, 36, '的指数')], { gap: 0.04, until: at('l05', '五减二得三') - 0.05 });
      q(at('l05', '五减二得三') - 0.05, [tx(p, xE, 420, 44, [['5'], [' − '], ['2'], [' = '], ['3']], { ...CORAL, cps: 1300 }), ring(p, ra.xs[0], width(X5, FA), ya, FA), ring(p, ra.xs[6], width(X2, FA), ya, FA), ring(p, ra.xs[9], width(X3Y.slice(0, 2), FA), ya, FA)], { gap: 0.06, until: at('l05', 'y 只在') - 0.15 });
      // y 只在被除式里有：两处的 y 垫上芥末黄（和圈 x 的珊瑚色分开），原样写进商里
      const yL = 150 + width('y', 44) + 6;
      const yA = ra.xs[2];
      const yQ = ra.xs[9] + width(X3Y.slice(0, 2), FA);
      const wy = width('y', FA);
      q(at('l05', 'y 只在') - 0.1, [wash(p, yA - 8, ya - FA * 0.95, wy + 16, FA * 1.1, C.mustard, { a: 0.75 }), wash(p, yQ - 8, ya - FA * 0.95, wy + 16, FA * 1.1, C.mustard, { a: 0.75 }), tx(p, 150, 500, 44, ['y'], { ...CORAL, cps: 900 }), zh(p, yL, 500, 36, '只在被除式里有，原样写进商里', CORAL)], { gap: 0.06, until: span('l05')[1] + 0.2 });
    },
  },
  // 3 系数对系数：8m²n² ÷ 2m²n，系数、m、n 各管各的
  {
    build(p) {
      const q = queue(p);
      const FA = 56;
      const M2 = [['m'], ['2', SUP]];
      const N2 = [['n'], ['2', SUP]];
      const FOURN = [['4'], ['n']]; // 商：先空着这个位置
      const A = [['8'], ...M2, ...N2, ' ', DV, ' ', ['2'], ...M2, ['n'], [' = '], FOURN]; // 8m²n² ÷ 2m²n = 4n
      const ra = row(640 - row(0, A, FA).w / 2, A, FA);
      const ya = 150;
      q(SC.coef + 0.2, [write(p, ra.xs[0], ya, FA, A, { cps: 1300 }, 0, 12)], { gap: 0.04, until: at('l06', '还是想') - 0.15 });
      // 想：2m²n · 4n = 8m²n²，商先空着
      const FB = 48;
      const B = [['2'], ...M2, ['n'], ['  ·  '], FOURN, [' = '], ['8'], ...M2, ...N2];
      const rb = row(640 - row(0, B, FB).w / 2, B, FB);
      const yb = 262;
      q(at('l06', '还是想') - 0.1, [zh(p, rb.xs[0] - 96, yb, 40, '想：'), ...write(p, rb.xs[0], yb, FB, B, { cps: 1300 }, 0, 5)], { gap: 0.05, until: at('l06', '乘什么') - 0.1 });
      // 乘什么：空着的地方先画一条短线
      q(at('l06', '乘什么') - 0.1, [p.pen([[rb.xs[5] + 4, yb], [rb.xs[5] + width(FOURN, FB) - 4, yb]], { ...CORAL, w: 2.6, d: 0.2 }), ...write(p, rb.xs[0], yb, FB, B, { cps: 1200 }, 6)], { gap: 0.04, until: span('l06')[1] + 0.1 });
      // 乘 4n：短线擦掉，写上商
      q(at('l07', '乘 4n') - 0.1, [p.erase(rrect(rb.xs[5] - 8, yb - FB * 0.6, width(FOURN, FB) + 16, FB * 0.9)), tx(p, rb.xs[5], yb, FB, FOURN, { ...CORAL, cps: 1000 })], { gap: 0.04, until: at('l07', '系数对系数') - 0.1 });
      // 三样各管各的：系数、m、n，上下两行，中间一个箭头
      const cols = [330, 640, 950];
      const yp = 384;
      const yr = 512;
      const pair = (i, runs) => mid(p, cols[i], yp, 44, runs, { cps: 1400 });
      const down = (i) => p.arrow([[cols[i], yp + 22], [cols[i] - 1, yr - 56]], { head: 10, w: 2.2, d: 0.3 });
      q(at('l07', '系数对系数') - 0.1, [pair(0, [['8'], [' ÷ '], ['2']]), down(0)], { gap: 0.05, until: at('l07', '得 4') - 0.1 });
      q(at('l07', '得 4') - 0.05, [mid(p, cols[0], yr, 56, ['4'], { ...CORAL, cps: 900 })], { until: at('l07', 'm 的平方除以') - 0.1 });
      q(at('l07', 'm 的平方除以') - 0.1, [pair(1, [...M2, [' ÷ '], ...M2]), down(1)], { gap: 0.05, until: at('l07', '得 1') - 0.1 });
      q(at('l07', '得 1') - 0.05, [mid(p, cols[1], yr, 56, ['1'], { cps: 900 })], { until: at('l07', '商里不写') - 0.05 });
      // 商里不写 m：这个 1 划掉
      q(at('l07', '商里不写') - 0.05, [p.pen([[cols[1] - 16, yr - 30], [cols[1] + 16, yr - 18]], { ...CORAL, w: 3, d: 0.15 }), zh(p, cols[1] + 44, yr, 34, '商里不写', CORAL)], { gap: 0.06, until: at('l07', 'n 的平方除以') - 0.1 });
      q(at('l07', 'n 的平方除以') - 0.1, [pair(2, [...N2, [' ÷ '], ['n']]), down(2)], { gap: 0.05, until: at('l07', '剩一个') - 0.1 });
      // 所以 8m²n² ÷ 2m²n = 4n
      q(at('l07', '剩一个') - 0.05, [mid(p, cols[2], yr, 56, ['n'], { ...CORAL, cps: 900 }), ...write(p, ra.xs[0], ya, FA, A, { cps: 1100 }, 12)], { gap: 0.1, until: span('l07')[1] + 0.2 });
    },
  },
  // 4 法则卡：三句话，各配一段刚才的例子
  {
    build(p) {
      const q = queue(p);
      const X = 96;
      const Y = 150;
      const Wd = 1088;
      const Ht = 380;
      const XE = 640; // 右边一栏：例子
      q(SC.rule + 0.2, [zh(p, X + 4, 112, 44, '单项式相除的法则', { cps: 1800 })], { until: at('l08', '法则') - 0.1 });
      q(at('l08', '法则') - 0.1, [p.box(X, Y, Wd, Ht, 16, { w: 2.6 })], { until: at('l08', '系数相除') - 0.15 });
      q(at('l08', '系数相除') - 0.1, [zh(p, X + 40, 250, 40, '系数相除'), ...write(p, XE, 250, 44, [['8'], [' ÷ '], ['2'], [' = '], ['4']], { cps: 1300 })], { gap: 0.06, until: at('l08', '同底数幂') - 0.15 });
      q(at('l08', '同底数幂') - 0.1, [zh(p, X + 40, 350, 40, '同底数幂相除，指数相减'), ...write(p, XE, 350, 44, [['n'], ['2', SUP], [' ÷ '], ['n'], [' = '], ['n']], { cps: 1300 })], { gap: 0.06, until: at('l08', '只在被除式里') - 0.15 });
      // 只在被除式里含有的字母：两行，例子里的两个 y 圈起来
      const E3 = [['x'], ['5', SUP], ['y'], ' ', DV, ' ', ['x'], ['2', SUP], [' = '], ['x'], ['3', SUP], ['y']];
      const r3 = row(XE, E3, 44);
      q(at('l08', '只在被除式里') - 0.1, [zh(p, X + 40, 440, 36, '只在被除式里含有的字母'), zh(p, X + 40, 486, 36, '连同它的指数，一起写进商里'), ...write(p, XE, 468, 44, E3, { cps: 1300 })], { gap: 0.05, until: at('l08', '写进商里') - 0.2 });
      q(at('l08', '写进商里') - 0.2, [ring(p, r3.xs[2], width('y', 44), 468, 44), ring(p, r3.xs[11], width('y', 44), 468, 44)], { gap: 0.08, until: span('l08')[1] });
    },
  },
  // 5 负号和分数：−3/5x²y³ ÷ 3x²y，系数、x、y 各算各的
  {
    build(p) {
      const q = queue(p);
      const FA = 56;
      const NEG = [[M], ['3/5']];
      const X2 = [['x'], ['2', SUP]];
      const Y3 = [['y'], ['3', SUP]];
      const ANS = [[M], ['1/5'], ['y'], ['2', SUP]]; // 商：先空着这个位置
      const A = [...NEG, ...X2, ...Y3, ' ', DV, ' ', ['3'], ...X2, ['y'], [' = '], ANS]; // −3/5x²y³ ÷ 3x²y = −1/5y²
      const ra = row(96, A, FA);
      const ya = 205;
      q(SC.sign + 0.2, [zh(p, 96, 112, 40, '有负号、有分数，一样算', { cps: 1800 })], { until: at('l09', '负五分之三') - 0.15 });
      q(at('l09', '负五分之三') - 0.1, [write(p, ra.xs[0], ya, FA, A, { cps: 1300 }, 0, 14)], { gap: 0.03, until: at('l09', '系数相除') - 0.15 });
      // 系数相除：两处的系数圈起来，−3/5 ÷ 3 = −1/5
      q(at('l09', '系数相除') - 0.1, [ringT(p, ra.xs[0], width(NEG, FA), ya, FA), ringT(p, ra.xs[9], width('3', FA), ya, FA)], { gap: 0.08, until: at('l09', '负五分之三除以') - 0.1 });
      const FC = 48;
      const Cc = [...NEG, [' ÷ '], ['3'], [' = '], [M], ['1/5']];
      const rc = row(300, Cc, FC);
      q(at('l09', '负五分之三除以') - 0.1, [zh(p, 96, 300, 40, '系数'), ...write(p, 300, 300, FC, Cc, { cps: 1300 }, 0, 3)], { gap: 0.05, until: at('l09', '得负五分之一') - 0.1 });
      q(at('l09', '得负五分之一') - 0.05, [...write(p, 300, 300, FC, Cc, { ...CORAL, cps: 1300 }, 3)], { gap: 0.04, until: at('l10', '二减二') - 0.15 });
      // x 的指数 2 − 2 = 0：两处的 x² 先垫一层灰，再划掉，商里不写
      const cut = (x, w) => p.pen([[x - 4, ya + 20], [x + w + 4, ya - 34]], { ...CORAL, w: 2.6, d: 0.15 });
      const grey = (x, w) => wash(p, x - 8, ya - FA * 0.95, w + 16, FA * 1.1, C.light, { a: 0.4 });
      q(at('l10', '二减二') - 0.1, [grey(ra.xs[2], width(X2, FA)), grey(ra.xs[10], width(X2, FA))], { gap: 0.08, until: at('l10', '得零') - 0.1 });
      q(at('l10', '得零') - 0.05, [cut(ra.xs[2], width(X2, FA)), cut(ra.xs[10], width(X2, FA)), tx(p, 96, 368, 44, ['x'], { cps: 900 }), zh(p, 96 + width('x', 44) + 6, 368, 36, '的指数'), ...write(p, 300, 368, FC, [['2'], [' − '], ['2'], [' = '], ['0']], { ...CORAL, cps: 1500 })], { gap: 0.05, until: at('l10', '商里不写') - 0.05 });
      q(at('l10', '商里不写') - 0.05, [zh(p, rc.xs[0] + row(0, [['2'], [' − '], ['2'], [' = '], ['0']], FC).w + 14, 368, 32, '商里不写', CORAL)], { until: at('l10', '三减一') - 0.1 });
      // y 的指数 3 − 1 = 2：两处的 y 垫上芥末黄
      const gold = (x, w) => wash(p, x - 8, ya - FA * 0.95, w + 16, FA * 1.1, C.mustard, { a: 0.75 });
      q(at('l10', '三减一') - 0.1, [gold(ra.xs[4], width(Y3, FA)), gold(ra.xs[12], width('y', FA))], { gap: 0.08, until: at('l10', '得二') - 0.1 });
      q(at('l10', '得二') - 0.05, [tx(p, 96, 436, 44, ['y'], { cps: 900 }), zh(p, 96 + width('y', 44) + 6, 436, 36, '的指数'), ...write(p, 300, 436, FC, [['3'], [' − '], ['1'], [' = '], ['2']], { ...CORAL, cps: 1500 })], { gap: 0.05, until: at('l10', '商是') - 0.1 });
      // 商是 −1/5y²
      q(at('l10', '商是') - 0.05, [tx(p, ra.xs[14], ya, FA, ANS, { ...CORAL, cps: 1100 })], { gap: 0.04, until: span('l10')[1] + 0.2 });
    },
  },
  // 6 用乘法检验：商 × 除式 = 被除式，拿上一段的题算一遍
  {
    build(p) {
      const q = queue(p);
      q(SC.check + 0.2, [zh(p, 96, 112, 40, '怎么知道自己除对了？', { cps: 1800 })], { until: at('l11', '用乘法检验') - 0.1 });
      q(at('l11', '用乘法检验') - 0.1, [zh(p, 96, 196, 34, '用乘法检验')], { until: at('l11', '商乘除式') - 0.05 });
      // 商 × 除式 = 被除式
      const FP = 56;
      const P = [['商', ZH], ' ', TM, ' ', ['除式', ZH], [' = '], ['被除式', ZH]];
      const rp = row(640 - row(0, P, FP).w / 2, P, FP);
      const yp = 290;
      const KP = { cps: 1500, k: 0.82 }; // 一行里中文和记号混写：中文按龙藏体的笔速和墨量
      q(at('l11', '商乘除式') - 0.05, [write(p, rp.xs[0], yp, FP, P, KP, 0, 5)], { gap: 0.04, until: at('l11', '看是不是') - 0.1 });
      q(at('l11', '看是不是') - 0.1, [...write(p, rp.xs[0], yp, FP, P, KP, 5), wash(p, rp.xs[6] - 10, yp - FP, width('被除式', FP, ZH) + 20, FP * 1.15, C.mustard, { a: 0.6 })], { gap: 0.06, until: span('l11')[1] + 0.1 });
      // 上一段的题：−1/5y² · 3x²y = −3/5x²y³
      const ANS = [[M], ['1/5'], ['y'], ['2', SUP]];
      const NEG = [[M], ['3/5']];
      const X2 = [['x'], ['2', SUP]];
      const FE = 52;
      const E = [...ANS, ['  ·  '], ['3'], ...X2, ['y'], [' = '], ...NEG, ...X2, ['y'], ['3', SUP]];
      const re = row(300, E, FE);
      const ye = 440;
      // 浅色的箭头：上面的词指到下面式子里对应的那一截
      const pc = (i) => rp.xs[i] + width(P[i], FP) / 2;
      const ec = (j) => re.xs[j] + width(E.slice(j, j + (j === 0 ? 4 : j === 5 ? 4 : 6)), FE) / 2; // 式子里的几截本身就是一串字，直接量
      const link = (i, j) => p.arrow(bez([pc(i), yp + 22], [pc(i), yp + 70], [ec(j), ye - 80], [ec(j), ye - FE - 14], 14), { head: 9, w: 1.8, d: 0.3, layer: 'light' });
      q(at('l12', '负五分之一') - 0.1, [link(0, 0), ...write(p, 300, ye, FE, E, { cps: 1300 }, 0, 4)], { gap: 0.04, until: at('l12', '乘 3x') - 0.1 });
      q(at('l12', '乘 3x') - 0.1, [link(4, 5), ...write(p, 300, ye, FE, E, { cps: 1300 }, 4, 9)], { gap: 0.04, until: at('l12', '等于') - 0.1 });
      q(at('l12', '等于') - 0.1, [link(6, 10), ...write(p, 300, ye, FE, E, { ...CORAL, cps: 1300 }, 9)], { gap: 0.04, until: at('l12', '对了') - 0.05 });
      q(at('l12', '对了') - 0.05, [tick(p, 300 + re.w + 34, ye), zh(p, 300 + re.w + 92, ye, 36, '对了', CORAL)], { gap: 0.06, until: span('l12')[1] + 0.2 });
    },
  },
  // 7 多项式除以单项式：每一项分别除，商相加；减号跟着走，常数项不能丢
  {
    build(p) {
      const q = queue(p);
      const FA = 56;
      const T1 = [['9'], ['x'], ['2', SUP], ['y']];
      const T2 = [['6'], ['x'], ['y'], ['2', SUP]];
      const DIV3 = [['3'], ['x'], ['y']];
      const A = [['('], ...T1, [' − '], ...T2, [')'], ' ', DV, ' ', ...DIV3]; // (9x²y − 6xy²) ÷ 3xy
      const ra = row(640 - row(0, A, FA).w / 2, A, FA);
      const ya = 212;
      q(SC.poly + 0.2, [zh(p, 96, 112, 40, '多项式除以单项式', { cps: 1800 })], { until: at('l13', '每一项分别除以') - 0.6 });
      // (9x²y − 6xy²) ÷ 3xy：说到「每一项分别除以」写式子，两项再淡淡地各圈一圈
      const faint = (x, w) => p.loop(rrect(x - 8, ya - FA * 0.98, w + 16, FA * 1.14, 12, 4), { w: 2.2, d: 0.4, layer: 'light' });
      q(at('l13', '每一项分别除以') - 0.5, [write(p, ra.xs[0], ya, FA, A, { cps: 1400 })], { gap: 0.03, until: at('l13', '再把所得的商') - 0.1 });
      q(at('l13', '再把所得的商') - 0.1, [faint(ra.xs[1], width(T1, FA)), faint(ra.xs[6], width(T2, FA))], { gap: 0.08, until: span('l13')[1] });
      // 第一项：9x²y ÷ 3xy = 3x（先落这一项，说到「除以」再写除式和商）
      const FL = 48;
      const L = [...T1, ' ', DV, ' ', ...DIV3, [' = '], ['3'], ['x']];
      const rl = row(170, L, FL);
      const yl = 340;
      q(at('l14', '第一项') - 0.1, [ring(p, ra.xs[1], width(T1, FA), ya, FA), p.arrow(bez([ra.xs[1] + width(T1, FA) / 2, ya + 30], [ra.xs[1] + width(T1, FA) / 2, ya + 76], [rl.xs[0] + width(T1, FL) / 2, yl - 70], [rl.xs[0] + width(T1, FL) / 2, yl - FL - 6], 14), { ...CORAL, head: 10, w: 2.2, d: 0.35 }), ...write(p, rl.xs[0], yl, FL, L, { cps: 1400 }, 0, 4)], { gap: 0.05, until: at('l14', '除以 3xy', 1) - 0.6 });
      q(at('l14', '除以 3xy', 1) - 0.6, [write(p, rl.xs[0], yl, FL, L, { cps: 1400 }, 4, 10)], { gap: 0.04, until: at('l14', '商是 3x') - 0.1 });
      q(at('l14', '商是 3x') - 0.05, [...write(p, rl.xs[0], yl, FL, L, { ...CORAL, cps: 1200 }, 10)], { until: at('l15', '第二项') - 0.15 });
      // 第二项：6xy² ÷ 3xy = 2y
      const R = [...T2, ' ', DV, ' ', ...DIV3, [' = '], ['2'], ['y']];
      const rr = row(680, R, FL);
      q(at('l15', '第二项') - 0.1, [ring(p, ra.xs[6], width(T2, FA), ya, FA), p.arrow(bez([ra.xs[6] + width(T2, FA) / 2, ya + 30], [ra.xs[6] + width(T2, FA) / 2, ya + 76], [rr.xs[0] + width(T2, FL) / 2, yl - 70], [rr.xs[0] + width(T2, FL) / 2, yl - FL - 6], 14), { ...CORAL, head: 10, w: 2.2, d: 0.35 }), ...write(p, rr.xs[0], yl, FL, R, { cps: 1400 }, 0, 4)], { gap: 0.05, until: at('l15', '除以 3xy') - 0.6 });
      q(at('l15', '除以 3xy') - 0.6, [write(p, rr.xs[0], yl, FL, R, { cps: 1400 }, 4, 10)], { gap: 0.04, until: at('l15', '商是 2y') - 0.1 });
      q(at('l15', '商是 2y') - 0.05, [...write(p, rr.xs[0], yl, FL, R, { ...CORAL, cps: 1200 }, 10)], { until: at('l15', '减号跟着') - 0.1 });
      // 减号跟着第二项一起落下来：3x − 2y
      const FF = 64;
      const F = [['3'], ['x'], [' − '], ['2'], ['y']];
      const rf = row(640 - row(0, F, FF).w / 2, F, FF);
      const yf = 452;
      const xMinus = ra.xs[5] + width([' '], FA) + width([M], FA) / 2; // 第一个式子里减号的正中
      q(at('l15', '减号跟着') - 0.1, [p.arrow(bez([xMinus, ya + 30], [xMinus, ya + 80], [rf.xs[2] + width([' '], FF) + width([M], FF) / 2, yf - 76], [rf.xs[2] + width([' '], FF) + width([M], FF) / 2, yf - FF - 8], 16), { ...CORAL, head: 10, w: 2.4, d: 0.5 }), ...write(p, rf.xs[0], yf, FF, F, { cps: 1200 }, 0, 2)], { gap: 0.05, until: at('l15', '商是 3x 减') - 0.1 });
      q(at('l15', '商是 3x 减') - 0.05, [...write(p, rf.xs[0], yf, FF, F, { ...CORAL, cps: 1200 }, 2, 3), ...write(p, rf.xs[0], yf, FF, F, { cps: 1200 }, 3)], { gap: 0.03, until: at('l16', '多项式有几项') - 0.15 });
      // 有几项，就除几次
      q(at('l16', '多项式有几项') - 0.1, [zh(p, rf.xs[0] + rf.w + 36, yf - 14, 30, '有几项，就除几次')], { until: at('l16', '最后一项是常数') - 0.15 });
      // 最后一项是常数：(xy³ − 2xy) ÷ xy = y² − 2
      const FG = 44;
      const G = [['('], ['x'], ['y'], ['3', SUP], [' − '], ['2'], ['x'], ['y'], [')'], ' ', DV, ' ', ['x'], ['y'], [' = '], ['y'], ['2', SUP], [' − '], ['2']]; // 括号里是 xy³：x 别漏
      const rg = row(96, G, FG);
      const yg = 540;
      q(at('l16', '最后一项是常数') - 0.1, [write(p, rg.xs[0], yg, FG, G, { cps: 1300 }, 0, 9)], { gap: 0.03, until: at('l16', '除以 xy') - 0.1 });
      q(at('l16', '除以 xy') - 0.1, [write(p, rg.xs[0], yg, FG, G, { cps: 1300 }, 9, 14)], { gap: 0.03, until: at('l16', '等于') - 0.1 });
      q(at('l16', '等于') - 0.1, [write(p, rg.xs[0], yg, FG, G, { cps: 1300 }, 14, 18)], { gap: 0.03, until: at('l16', '减 2。') - 0.1 });
      q(at('l16', '减 2。') - 0.1, [wash(p, rg.xs[17] - 6, yg - FG * 0.95, width([[' − '], ['2']], FG) + 12, FG * 1.15, C.mustard, { a: 0.7 }), ...write(p, rg.xs[0], yg, FG, G, { ...CORAL, cps: 1300 }, 17)], { gap: 0.04, until: span('l16')[1] + 0.2 }); // 带上句号：前面的「减 2xy」里也有「减 2」
    },
  },
  // 8 混合运算：先乘方，再乘除，一步一步写下来
  {
    build(p) {
      const q = queue(p);
      const FA = 52;
      const P3 = [['('], ['2'], ['x'], ['2', SUP], ['y'], [')'], ['3', SUP]]; // (2x²y)³
      const NEG7 = [[M], ['7'], ['x'], ['y'], ['2', SUP]]; // −7xy²
      const P8 = [['8'], ['x'], ['6', SUP], ['y'], ['3', SUP]]; // 8x⁶y³
      const D14 = [['14'], ['x'], ['4', SUP], ['y'], ['3', SUP]]; // 14x⁴y³
      const P56 = [[M], ['56'], ['x'], ['7', SUP], ['y'], ['5', SUP]]; // −56x⁷y⁵
      q(SC.mixed + 0.2, [zh(p, 96, 112, 40, '乘方、乘法、除法混在一起', { cps: 1800 })], { until: at('l17', '先算乘方') - 0.15 });
      q(at('l17', '先算乘方') - 0.1, [zh(p, 96 + width('乘方、乘法、除法混在一起', 40, ZH) + 30, 112, 40, '先乘方，再乘除', CORAL)], { until: at('l17', '(2x') - 0.1 });
      // (2x²y)³ · (−7xy²) ÷ 14x⁴y³
      const A = [...P3, ['  ·  '], ['('], ...NEG7, [')'], ' ', DV, ' ', ...D14];
      const ra = row(640 - row(0, A, FA).w / 2, A, FA);
      const ya = 215;
      q(at('l17', '(2x') - 0.1, [write(p, ra.xs[0], ya, FA, A, { cps: 1400 }, 0, 7)], { gap: 0.04, until: at('l17', '乘负') - 0.1 });
      q(at('l17', '乘负') - 0.1, [write(p, ra.xs[0], ya, FA, A, { cps: 1400 }, 7, 15)], { gap: 0.04, until: at('l17', '除以 14x') - 0.1 });
      q(at('l17', '除以 14x') - 0.1, [write(p, ra.xs[0], ya, FA, A, { cps: 1400 }, 15)], { until: span('l17')[1] + 0.1 });
      // 先算乘方：= 8x⁶y³ · (−7xy²) ÷ 14x⁴y³
      const FB = 48;
      const B = [['= '], ...P8, ['  ·  '], ['('], ...NEG7, [')'], ' ', DV, ' ', ...D14];
      const rb = row(640 - row(0, B, FB).w / 2, B, FB);
      const yb = 322;
      q(at('l18', '先算乘方') - 0.1, [ring(p, ra.xs[0], width(P3, FA), ya, FA)], { until: at('l18', '得 8x') - 0.1 });
      q(at('l18', '得 8x') - 0.1, [tx(p, rb.xs[0], yb, FB, ['= '], { cps: 900 }), tx(p, rb.xs[1], yb, FB, P8, { ...CORAL, cps: 1200 })], { gap: 0.04, until: at('l18', '再乘负') - 0.1 });
      // 再乘：两处圈起来，后面的照抄下来
      q(at('l18', '再乘负') - 0.1, [ring(p, rb.xs[1], width(P8, FB), yb, FB), ...write(p, rb.xs[0], yb, FB, B, { cps: 1400 }, 6, 14), ring(p, rb.xs[8], width(NEG7, FB), yb, FB)], { gap: 0.04, until: at('l18', '系数相乘') - 0.1 });
      // 系数相乘、指数相加：= −56x⁷y⁵ ÷ 14x⁴y³
      const FC = 48;
      const Cc = [['= '], ...P56, ' ', DV, ' ', ...D14];
      const rc = row(640 - row(0, Cc, FC).w / 2, Cc, FC);
      const yc = 426;
      q(at('l18', '系数相乘') - 0.1, [tx(p, rc.xs[0], yc, FC, ['= '], { cps: 900 })], { until: at('l18', '得负 56x') - 0.1 });
      q(at('l18', '得负 56x') - 0.1, [tx(p, rc.xs[1], yc, FC, P56, { ...CORAL, cps: 1200 }), ...write(p, rc.xs[0], yc, FC, Cc, { cps: 1300 }, 7)], { gap: 0.04, until: span('l18')[1] + 0.1 });
      // 最后做除法：= −4x³y²
      const FD = 64;
      const D = [['= '], [M], ['4'], ['x'], ['3', SUP], ['y'], ['2', SUP]];
      const rd = row(640 - row(0, D, FD).w / 2, D, FD);
      const yd = 532;
      q(at('l19', '最后做除法') - 0.1, [ring(p, rc.xs[1], width(P56, FC), yc, FC), ring(p, rc.xs[10], width(D14, FC), yc, FC)], { gap: 0.08, until: at('l19', '商是') - 0.1 });
      q(at('l19', '商是') - 0.05, [write(p, rd.xs[0], yd, FD, D, { ...CORAL, cps: 1200 }), wash(p, rd.xs[1] - 8, yd - FD * 0.95, rd.w - width(['= '], FD) + 16, FD * 1.15, C.mustard, { a: 0.5 })], { gap: 0.06, until: span('l19')[1] + 0.2 });
    },
  },
  // 9 小结：两张法则卡（第一张带回片头的长方形），接下来动手的四样
  {
    build(p) {
      const q = queue(p);
      const CY = 160;
      const CH = 320;
      const CW = 544;
      q(SC.recap + 0.2, [zh(p, 96, 118, 40, '两条法则', { cps: 1800 })], { until: at('l20', '单项式相除') - 0.15 });
      // 第一张：单项式相除
      q(at('l20', '单项式相除') - 0.1, [p.box(96, CY, CW, CH, 16, { w: 2.4 }), zh(p, 118, CY + 46, 34, '单项式相除')], { gap: 0.04, until: at('l20', '系数相除') - 0.1 });
      q(at('l20', '系数相除') - 0.05, [zh(p, 118, CY + 104, 36, '系数相除')], { until: at('l20', '同底数幂') - 0.1 });
      q(at('l20', '同底数幂') - 0.1, [zh(p, 118, CY + 150, 36, '同底数幂相除，指数相减')], { until: at('l20', '只在被除式里') - 0.1 });
      q(at('l20', '只在被除式里') - 0.1, [zh(p, 118, CY + 196, 28, '只在被除式里有的字母，连同指数照抄')], { until: span('l20')[1] });
      q(span('l20')[1], [wash(p, 106, CY + 10, CW - 20, CH - 20, COL.one, { a: 0.35 })], { until: at('l21', '多项式除以单项式') - 0.2 });
      // 第二张：多项式除以单项式
      const K2 = [['('], ['9'], ['x'], ['2', SUP], ['y'], [' − '], ['6'], ['x'], ['y'], ['2', SUP], [')'], ' ', DV, ' ', ['3'], ['x'], ['y'], [' = '], ['3'], ['x'], [' − '], ['2'], ['y']];
      q(at('l21', '多项式除以单项式') - 0.2, [p.box(640, CY, CW, CH, 16, { w: 2.4 }), zh(p, 662, CY + 46, 34, '多项式除以单项式')], { gap: 0.04, until: at('l21', '逐项去除') - 0.1 });
      q(at('l21', '逐项去除') - 0.05, [zh(p, 662, CY + 104, 36, '逐项去除')], { until: at('l21', '再把商相加') - 0.1 });
      q(at('l21', '再把商相加') - 0.1, [zh(p, 662, CY + 150, 36, '再把所得的商相加')], { until: at('l21', '中间的符号') - 0.1 });
      q(at('l21', '中间的符号') - 0.1, [zh(p, 662, CY + 196, 28, '每一项的符号，都跟着这一项走')], { until: at('l21', '9x 的平方 y 减') - 0.1 });
      q(at('l21', '9x 的平方 y 减') - 0.1, [write(p, 662, CY + 282, 34, K2, { cps: 1600 }, 0, 17)], { gap: 0.03, until: at('l21', '商是 3x 减') - 0.1 });
      q(at('l21', '商是 3x 减') - 0.05, [...write(p, 662, CY + 282, 34, K2, { ...CORAL, cps: 1400 }, 17)], { gap: 0.03, until: span('l21')[1] });
      q(span('l21')[1], [wash(p, 650, CY + 10, CW - 20, CH - 20, COL.two, { a: 0.35 })], { until: at('l22', '混合运算里') - 0.1 });
      // 混合运算：先乘方，再乘除（单独一行，在例子上面）
      q(at('l22', '混合运算里') - 0.1, [zh(p, 662, CY + 234, 30, '混合运算：', CORAL)], { until: at('l22', '先乘方') - 0.05 });
      q(at('l22', '先乘方') - 0.05, [zh(p, 662 + width('混合运算：', 30, ZH), CY + 234, 30, '先乘方', CORAL)], { until: at('l22', '再乘除') - 0.05 });
      q(at('l22', '再乘除') - 0.05, [zh(p, 662 + width('混合运算：先乘方，', 30, ZH), CY + 234, 30, '再乘除', CORAL)], { until: at('l22', '回到片头') - 0.15 });
      // 回到片头的长方形：12x³y ÷ 3x² = 4xy（小图只是片头那块纸的样子，不写尺寸）
      const K1 = [['12'], ['x'], ['3', SUP], ['y'], ' ', DV, ' ', ['3'], ['x'], ['2', SUP], [' = '], ['4'], ['x'], ['y']];
      const r1 = row(210, K1, 38);
      const yk = CY + 274;
      q(at('l22', '回到片头的长方形') - 0.15, [p.loop(rrect(122, CY + 234, 66, 42, 3), { w: 2.2, d: 0.4 }), wash(p, 126, CY + 238, 58, 34, COL.sheet, { a: 0.5 })], { gap: 0.03, until: at('l22', '12x 的三次方') - 0.1 });
      q(at('l22', '12x 的三次方') - 0.1, [write(p, 210, yk, 38, K1, { cps: 1500 }, 0, 10)], { gap: 0.03, until: at('l22', '宽是') - 0.1 });
      // 宽是 4xy：片头的问号在这里有了答案
      q(at('l22', '宽是') - 0.1, [...write(p, 210, yk, 38, K1, { ...CORAL, cps: 1200 }, 10), ring(p, r1.xs[11], width([['4'], ['x'], ['y']], 38), yk, 38)], { gap: 0.06, until: span('l22')[1] + 0.2 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      const names = ['约一约', '逐项除', '倒一倒', '闯关'];
      const cues = names.map((s) => at('l23', s));
      const pos = [[96, 500], [380, 500], [664, 500], [948, 500]];
      const icon = [
        // 约一约：两张卡片叠着，外面一圈
        (x, y) => [p.loop(rrect(x + 4, y + 6, 52, 38, 6), { w: 1.8, d: 0.25 }), p.loop(rrect(x + 34, y + 18, 52, 38, 6), { w: 1.8, d: 0.25 }), p.loop(rrect(x - 4, y, 96, 64, 12), { ...CORAL, w: 2, d: 0.3 })],
        // 逐项除：上面三项，一个箭头，下面三项
        (x, y) => [[8, 30, 52].map((dy) => p.pen([[x + 4, y + dy], [x + 30, y + dy]], { w: 2, d: 0.1 })), p.arrow([[x + 38, y + 30], [x + 62, y + 30]], { head: 8, w: 2, d: 0.2 }), [8, 30, 52].map((dy) => p.pen([[x + 72, y + dy], [x + 98, y + dy]], { w: 2, d: 0.1 }))],
        // 倒一倒：一个斜着的桶，往长方体容器里倒
        (x, y) => [p.loop([[x + 6, y + 6], [x + 44, y + 26], [x + 30, y + 50], [x + 2, y + 30]], { w: 1.8, d: 0.3 }), p.pen([[x + 46, y + 34], [x + 56, y + 46]], { w: 1.8, d: 0.1 }), p.loop(rrect(x + 56, y + 30, 44, 32, 3), { w: 1.8, d: 0.3 })],
        // 闯关：旗
        (x, y) => [p.pen([[x + 14, y + 4], [x + 14, y + 58]], { w: 2, d: 0.16 }), p.pen([[x + 14, y + 4], [x + 56, y + 16], [x + 14, y + 28]], { w: 2, d: 0.22 })],
      ];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, x + [150, 118, 118, 68][i], y + 38, 30, names[i])], { gap: 0.02, until: cues[i] + 0.8 }); // 名字写在小图右边，离小图留一点空
      });
    },
  },
];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去；落笔之前先把镜头挪好，别让笔到字幕条底下去写。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  // 第 1 段 片头：推在课题的第一个字上，写下课题再退开
  [0.0, 0, 144, 118, 2.6, -3],
  [2.7, 0, 330, 125, 1.9, -2.4],
  [3.5, 0, 640, 360, 1.0, -1.2, 'g'],
  [SC.why - 0.2, 0, 640, 360, 1.0, 1.0],
  // 第 2 段 想商：推在第一行上，写第二行以前退开
  [SC.why + 0.3, 1, 640, 165, 1.9, -2.0, 'g'],
  [SC.why + 2.4, 1, 600, 280, 1.35, -1.0],
  [SC.why + 4.6, 1, 640, 360, 1.0, 0.0, 'g'],
  [SC.coef - 0.2, 1, 640, 360, 1.0, 1.0],
  // 第 3 段 系数对系数：推在第一行上，画三栏以前退开
  [SC.coef + 0.3, 2, 640, 150, 1.9, -2.0, 'g'],
  [SC.coef + 2.4, 2, 640, 270, 1.4, -1.0],
  [SC.coef + 5.4, 2, 640, 360, 1.0, 0.0, 'g'],
  [SC.rule - 0.2, 2, 640, 360, 1.0, 1.0],
  // 第 4 段 法则卡：推在标题上，画卡片以前退开
  [SC.rule + 0.3, 3, 300, 112, 2.0, -2.0, 'g'],
  [SC.rule + 2.0, 3, 420, 200, 1.4, -1.0],
  [SC.rule + 3.6, 3, 640, 360, 1.0, 0.0, 'g'],
  [SC.sign - 0.2, 3, 640, 360, 1.0, 1.0],
  // 第 5 段 负号和分数：推在标题上
  [SC.sign + 0.3, 4, 300, 112, 2.0, -2.0, 'g'],
  [SC.sign + 2.0, 4, 420, 190, 1.4, -1.0],
  [SC.sign + 3.6, 4, 640, 360, 1.0, 0.0, 'g'],
  [SC.check - 0.2, 4, 640, 360, 1.0, 1.0],
  // 第 6 段 用乘法检验：推在标题上
  [SC.check + 0.3, 5, 300, 112, 2.0, -2.0, 'g'],
  [SC.check + 2.0, 5, 420, 190, 1.4, -1.0],
  [SC.check + 3.6, 5, 640, 360, 1.0, 0.0, 'g'],
  [SC.poly - 0.2, 5, 640, 360, 1.0, 1.0],
  // 第 7 段 多项式除以单项式：推在标题上
  [SC.poly + 0.3, 6, 300, 112, 2.0, -2.0, 'g'],
  [SC.poly + 2.0, 6, 420, 190, 1.4, -1.0],
  [SC.poly + 3.6, 6, 640, 360, 1.0, 0.0, 'g'],
  [SC.mixed - 0.2, 6, 640, 360, 1.0, 1.0],
  // 第 8 段 混合运算：推在标题上
  [SC.mixed + 0.3, 7, 300, 112, 2.0, -2.0, 'g'],
  [SC.mixed + 2.0, 7, 420, 190, 1.4, -1.0],
  [SC.mixed + 3.6, 7, 640, 360, 1.0, 0.0, 'g'],
  [SC.recap - 0.2, 7, 640, 360, 1.0, 1.0],
  // 第 9 段 小结：推在「两条法则」上，第一张卡落笔以前就退开（卡片左边那条线会伸到字幕条底下）
  [SC.recap + 0.3, 8, 230, 118, 1.8, -1.8, 'g'],
  [SC.recap + 1.0, 8, 330, 130, 1.5, -1.0],
  [SC.recap + 1.6, 8, 640, 360, 1.0, -0.3, 'g'],
  [SC.recap + 40.0, 8, 640, 360, 1.0, 0.8],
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
