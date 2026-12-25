// 乘法公式 · 开场讲解，平板速写版：分镜。
// 一张纸起头：剪去一角再拼成长方形，是平方差公式；正方形分成四块，是完全平方公式；最后用公式算两个数。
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
  a: '#cbb8dc', b: '#f1c860', ab: '#a3cbc4', // a 的正方形、b 的正方形、两个长方形
  co: '#d9d2c6', // 不上色的方块
  paper: '#efd58a', // 剩下的纸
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
/** 一行字里的每一截从哪儿开始写：给每一截的宽度，返回起点 */
const starts = (x0, runs, size) => {
  let x = x0;
  return runs.map((r) => {
    const s = x;
    x += width(r, size);
    return s;
  });
};
/** 分几截写的一行：每一截从哪儿开始写（几截依次排下来） */
const gstarts = (x0, groups, size) => {
  const s = starts(x0, groups.flat(), size);
  let k = 0;
  return groups.map((g) => {
    const x = s[k];
    k += g.length;
    return x;
  });
};

// 七段纸：片头、剪纸（平方差）、用乘法算一遍、正方形分四块（完全平方）、差的平方、用公式算数、小结
const PAGES = [
  // 1 片头：推在课题的第一个字上写下课题；再画两张纸的样子，是这一节的两张图
  {
    build(p) {
      const q = queue(p);
      q(0.9, [zh(p, 96, 150, 96, '乘法公式', { cps: 1100 })], { until: 3.1 });
      q(3.35, [p.blob(rrect(102, 82, 386, 80, 10), C.mustard, { dx: 8, dy: 7, ang: -0.3, sp: 12, a: 0.75, d: 0.45 }), p.pen([[92, 174], [300, 172], [492, 174]], { ...CORAL, w: 3.4 })], { gap: 0.08 });
      // 有些乘法：剪去一个角的正方形
      q(at('l01', '有些乘法') - 0.1, [p.loop([[190, 290], [390, 290], [390, 430], [330, 430], [330, 490], [190, 490]], { w: 2.6 })], { until: at('l01', '结果有固定') - 0.1 });
      // 结果有固定的样子：分成四块的正方形
      q(at('l01', '结果有固定') - 0.1, [p.box(760, 290, 200, 200, 4, { w: 2.6 }), p.pen([[900, 290], [900, 490]], { w: 2 }), p.pen([[760, 430], [960, 430]], { w: 2 })], { gap: 0.05, until: at('l01', '把结果') - 0.15 });
      // 把结果记下来：两张图下面各写一个式子
      q(at('l01', '把结果') - 0.1, [mid(p, 290, 556, 40, [['a'], ['2', SUP], [' − '], ['b'], ['2', SUP]], { cps: 1400 }), mid(p, 860, 556, 40, [['a'], ['2', SUP], [' + '], ['2'], ['a'], ['b'], [' + '], ['b'], ['2', SUP]], { cps: 1800 })], { gap: 0.1, until: at('l01', '这就是') - 0.2 });
      q(at('l01', '这就是') - 0.1, [zmid(p, 620, 404, 76, '公式', { ...CORAL, cps: 1500 }), wash(p, 556, 340, 128, 84, C.mustard, { a: 0.7 })], { gap: 0.05, until: span('l01')[1] + 0.2 });
    },
  },
  // 2 剪纸：边长 a 的正方形剪去边长 b 的小正方形，剩下的 L 形剪开、拼成长方形
  {
    build(p) {
      const q = queue(p);
      const X0 = 150;
      const Y0 = 200;
      const S = 240;
      const B = 72;
      const CX = X0 + S - B; // 剪开的竖线
      const NY = Y0 + S - B; // 缺口的上沿
      q(SC.cut + 0.15, [p.box(X0, Y0, S, S, 4, { w: 2.8 })], { until: at('l02', '边长为 a') - 0.1 });
      q(at('l02', '边长为 a') - 0.05, [...dimH(p, X0, X0 + S, 184), mid(p, X0 + S / 2, 174, 34, 'a'), ...dimV(p, Y0, Y0 + S, 126), mid(p, 98, Y0 + S / 2 + 10, 34, 'a')], { gap: 0.03, until: at('l02', '剪去') - 0.15 });
      // 剪去的小正方形：珊瑚色虚线
      q(at('l02', '剪去') - 0.1, [...p.dash([[CX, NY], [X0 + S, NY], [X0 + S, Y0 + S], [CX, Y0 + S], [CX, NY]], { layer: 'coral' }), ...dimH(p, CX, X0 + S, 464), mid(p, CX + B / 2, 492, 30, 'b')], { gap: 0.02, until: at('l02', '剩下') - 0.15 });
      q(at('l02', '剩下') - 0.15, [wash(p, X0 + 7, Y0 + 7, CX - X0 - 14, S - 14, COL.paper, { a: 0.55 }), wash(p, CX + 7, Y0 + 7, B - 14, NY - Y0 - 14, COL.paper, { a: 0.55 }), tx(p, 420, 420, 44, [['L'], ['形', ZH]], { cps: 1500 })], { gap: 0.05, until: span('l02')[1] + 0.2 });
      // 直接算
      q(at('l03', '直接算') - 0.1, [zh(p, 640, 240, 34, '直接算')], { until: at('l03', 'a 的平方') - 0.1 });
      q(at('l03', 'a 的平方') - 0.1, [tx(p, 640, 340, 84, [['a'], ['2', SUP], ['  '], [M], ['  '], ['b'], ['2', SUP]], { cps: 700 })], { until: span('l03')[1] + 0.2 });
      // 剪开：左边一个长方形，右边一条
      q(at('l04', '剪开') - 0.1, [p.pen([[CX, Y0], [CX, NY]], { ...CORAL, w: 2.6, d: 0.4 })], { until: at('l04', '左边一个长方形') - 0.15 });
      q(at('l04', '左边一个长方形') - 0.15, [p.loop(rrect(X0, Y0, CX - X0, S, 2), { w: 2.2, d: 0.5 })], { until: at('l04', '宽 a 减 b') - 0.15 });
      q(at('l04', '宽 a 减 b') - 0.1, [...dimH(p, X0, CX, 464), mid(p, (X0 + CX) / 2, 492, 30, [['a'], [' − '], ['b']])], { gap: 0.03, until: at('l04', '右边那一条') - 0.1 });
      q(at('l04', '右边那一条') - 0.1, [p.loop(rrect(CX, Y0, B, NY - Y0, 2), { w: 2.2, d: 0.5 })], { until: at('l04', 'b 乘 a 减 b') - 0.1 });
      q(at('l04', 'b 乘 a 减 b') - 0.1, [tx(p, 424, 300, 40, [['b'], [' · '], ['('], ['a'], [' − '], ['b'], [')']], { cps: 900 })], { until: span('l04')[1] + 0.2 });
      // 转下来，接到左边长方形的下面：右边那一条连同缺口、底下的尺寸线一起擦掉，在左边长方形下面重画
      q(at('l05', '转下来') - 0.2, [p.arrow(bez([CX + B / 2, NY + 14], [CX + B / 2 + 2, Y0 + S - 6], [CX + B / 2 - 6, Y0 + S + 36], [CX + 8, Y0 + S + 46], 18), { d: 0.6 })], { until: at('l05', '接在') - 0.2 });
      q(at('l05', '接在') - 0.2, [
        // 擦掉右边那一条：连同缺口、转下来的箭头、底下的尺寸线，一直擦到底（箭头和缺口都在 x 312 以右）
        p.erase(rrect(CX - 6, Y0 - 10, B + 16, S + 72)),
        p.erase(rrect(140, 452, X0 + S - CX + 262, 52)),
        p.erase(rrect(408, 268, 230, 66)),
        p.erase(rrect(406, 386, 132, 68)),
        p.erase(rrect(140, 144, 262, 50)),
        p.pen([[CX, Y0], [CX, Y0 + S + B]], { w: 2.6 }),
        p.box(X0, Y0 + S, CX - X0, B, 2, { w: 2.4 }),
        wash(p, X0 + 7, Y0 + S + 7, CX - X0 - 14, B - 14, COL.paper, { a: 0.55 }),
      ], { gap: 0.04, until: at('l05', '拼成一个长方形') - 0.2 });
      q(at('l05', '拼成一个长方形') - 0.15, [p.loop(rrect(X0, Y0, CX - X0, S + B, 2), { w: 2.8, d: 0.6 })], { until: at('l05', '长是 a 加 b') - 0.15 });
      q(at('l05', '长是 a 加 b') - 0.1, [p.erase(rrect(70, 180, 76, 274)), ...dimV(p, Y0, Y0 + S + B, 126), mid(p, 78, Y0 + (S + B) / 2 + 8, 30, [['a'], [' + '], ['b']])], { gap: 0.03, until: at('l05', '宽是 a 减 b') - 0.15 });
      q(at('l05', '宽是 a 减 b') - 0.1, [...dimH(p, X0, CX, 536), mid(p, (X0 + CX) / 2, 560, 28, [['a'], [' − '], ['b']])], { gap: 0.03, until: span('l05')[1] + 0.2 });
      // 两种算法：拼成的长方形
      const FI = 56;
      const ID1 = [['('], ['a'], [' + '], ['b'], [')'], ['('], ['a'], [' − '], ['b'], [')']];
      const ID2 = [['= '], ['a'], ['2', SUP], [' − '], ['b'], ['2', SUP]];
      q(at('l06', '两种算法') - 0.1, [zh(p, 620, 424, 30, '拼成长方形，面积是')], { until: at('l06', 'a 加 b 乘') - 0.1 });
      q(at('l06', 'a 加 b 乘') - 0.1, [tx(p, 620, 512, FI, ID1, { cps: 800 })], { until: at('l06', '等于') - 0.15 });
      q(at('l06', '等于') - 0.1, [tx(p, 620 + width(ID1, FI), 512, FI, ID2, { cps: 800 })], { until: at('l06', '这叫') - 0.2 });
      q(at('l06', '这叫') - 0.1, [loopR(p, 612, 462, width([...ID1, ...ID2], FI) + 16, 76, 12), p.box(964, 262, 200, 62, 14, { ...CORAL, w: 2.4 }), zh(p, 988, 304, 36, '平方差公式', CORAL)], { gap: 0.05, until: span('l06')[1] });
    },
  },
  // 3 用多项式乘多项式算一遍：中间两项抵消；抵消的条件是一个相同、一个相反
  {
    build(p) {
      const q = queue(p);
      const FP = 72;
      const P = [['('], ['a'], [' + '], ['b'], [')'], ['('], ['a'], [' − '], ['b'], [')']];
      const x0 = 640 - width(P, FP) / 2;
      let acc = x0;
      const cx = P.map((r) => {
        const c = acc + width(r, FP) / 2;
        acc += width(r, FP);
        return c;
      }); // 第几个字中心在哪：1 是前一个 a，3 是 b，6 是后一个 a，8 是后一个 b
      const CS = 64;
      const CY = 340;
      const CXs = [250, 470, 690, 910];
      const chip = (i, runs, col) => {
        const x = CXs[i];
        return [p.chip(x, CY, CS, '', col, { fast: true }), tx(p, x + CS / 2 - width(runs, 44) / 2, CY + 42, 44, runs, { cps: 2400 })];
      };
      const arrowTo = (x1, x2) => p.arrow(bez([x1, 262], [x1 + (x2 - x1) * 0.2, 300], [x2, 310], [x2, CY - 8], 18), { head: 10, w: 2, d: 0.4 });
      q(SC.why + 0.1, [zh(p, 96, 96, 44, '用多项式乘多项式算一遍', { cps: 1800 })], { until: at('l07', '算一遍') - 0.1 });
      q(at('l07', '算一遍') - 0.05, [mid(p, 640, 236, FP, P, { cps: 1200 })], { until: at('l07', 'a 乘 a') - 0.1 });
      q(at('l07', 'a 乘 a') - 0.05, [arrowTo(cx[1], CXs[0] + CS / 2), chip(0, [['a'], ['2', SUP]], COL.a)], { gap: 0.04, until: at('l07', 'a 乘负 b') - 0.1 });
      q(at('l07', 'a 乘负 b') - 0.05, [arrowTo(cx[1], CXs[1] + CS / 2), chip(1, [[M], ['a'], ['b']], COL.co)], { gap: 0.04, until: at('l07', 'b 乘 a') - 0.1 });
      q(at('l07', 'b 乘 a') - 0.05, [arrowTo(cx[3], CXs[2] + CS / 2), chip(2, [['+'], ['a'], ['b']], COL.co)], { gap: 0.04, until: at('l07', 'b 乘负 b') - 0.1 });
      q(at('l07', 'b 乘负 b') - 0.05, [arrowTo(cx[3], CXs[3] + CS / 2), chip(3, [[M], ['b'], ['2', SUP]], COL.b)], { gap: 0.04, until: at('l07', '中间两项') - 0.15 });
      // 中间两项抵消：圈起来，划掉
      q(at('l07', '中间两项') - 0.1, [p.loop(rrect(CXs[1] - 8, CY - 8, CXs[2] - CXs[1] + CS + 16, CS + 16, 12), { ...CORAL, w: 2.4, d: 0.6 })], { until: at('l07', '抵消') - 0.15 });
      q(at('l07', '抵消') - 0.1, [p.pen([[462, 378], [560, 366], [700, 380], [762, 368]], { ...CORAL, w: 3, d: 0.45 }), zmid(p, 612, 444, 34, '抵消', CORAL)], { gap: 0.06, until: span('l07')[1] + 0.2 });
      // 剩下 a² − b²
      q(at('l08', '剩下') - 0.1, [mid(p, 640, 512, 52, [['= '], ['a'], ['2', SUP], [' − '], ['b'], ['2', SUP]], { ...CORAL, cps: 900 })], { until: at('l08', '一项相同') - 0.2 });
      q(at('l08', '一项相同') - 0.1, [p.loop(rrect(cx[1] - 26, 176, 52, 80, 12), { w: 2.6, d: 0.3 }), p.loop(rrect(cx[6] - 26, 176, 52, 80, 12), { w: 2.6, d: 0.3 }), zmid(p, cx[1], 158, 28, '相同')], { gap: 0.06, until: at('l08', '一项互为相反数') - 0.15 });
      const xb = x0 + width(P.slice(0, 7), FP); // 第二个因式里「− b」的起点
      const wb = width(P.slice(7, 9), FP);
      q(at('l08', '一项互为相反数') - 0.1, [p.loop(rrect(cx[3] - 26, 176, 52, 80, 12), { ...CORAL, w: 2.6, d: 0.3 }), p.loop(rrect(xb - 6, 176, wb + 12, 80, 12), { ...CORAL, w: 2.6, d: 0.3 }), zmid(p, cx[8], 158, 28, '互为相反数', CORAL)], { gap: 0.06, until: span('l08')[1] + 0.1 });
      // x + 3 乘 x 减 3
      const FE = 50;
      const E9 = [['('], ['x'], [' + '], ['3'], [')'], ['('], ['x'], [' − '], ['3'], [')']];
      const sx9 = starts(96, E9, FE);
      q(at('l09', 'x 加 3') - 0.1, [p.erase(rrect(480, 462, 320, 62)), tx(p, 96, 506, FE, E9, { cps: 1100 })], { until: at('l09', '相同的是 x') - 0.2 });
      q(at('l09', '相同的是 x') - 0.1, [p.loop(rrect(sx9[1] - 6, 468, 36, 52, 8), { w: 2.2, d: 0.25 }), p.loop(rrect(sx9[6] - 6, 468, 36, 52, 8), { w: 2.2, d: 0.25 })], { gap: 0.08, until: at('l09', '3 和负 3') - 0.1 });
      q(at('l09', '3 和负 3') - 0.1, [p.loop(rrect(sx9[3] - 6, 468, 36, 52, 8), { ...CORAL, w: 2.2, d: 0.25 }), p.loop(rrect(sx9[7] - 6, 468, width([[' − '], ['3']], FE) + 12, 52, 8), { ...CORAL, w: 2.2, d: 0.25 })], { gap: 0.08, until: at('l09', '等于') - 0.15 });
      q(at('l09', '等于') - 0.1, [tx(p, 96 + width(E9, FE) + 8, 506, FE, [['= '], ['x'], ['2', SUP], [' − '], ['9']], { ...CORAL, cps: 900 })], { until: span('l09')[1] + 0.1 });
      // x + 2 乘 x 加 3：用不上公式
      const FG = 40;
      const E10 = [['('], ['x'], [' + '], ['2'], [')'], ['('], ['x'], [' + '], ['3'], [')']];
      const x10 = 96 + width(E10, FG) + 20;
      const x10b = x10 + width('用不上公式', 30, ZH) + 20;
      q(at('l10', 'x 加 2') - 0.1, [tx(p, 96, 556, FG, E10, { cps: 1200 })], { until: at('l10', '用不上公式') - 0.15 });
      q(at('l10', '用不上公式') - 0.1, [zh(p, x10, 556, 30, '用不上公式', CORAL)], { until: at('l10', '还得一项一项乘') - 0.15 });
      q(at('l10', '还得一项一项乘') - 0.1, [tx(p, x10b, 556, FG, [['= '], ['x'], ['2', SUP], [' + '], ['5'], ['x'], [' + '], ['6']], { cps: 1300 })], { until: span('l10')[1] + 0.2 });
    },
  },
  // 4 完全平方：边长 a + b 的正方形分成四块，整个算和分开算
  {
    build(p) {
      const q = queue(p);
      const X0 = 150;
      const Y0 = 190;
      const S = 280;
      const A = 200;
      const B = 80;
      const sx = X0 + A;
      const sy = Y0 + A; // 两条分线
      q(SC.square + 0.2, [zh(p, 96, 132, 50, '完全平方', { cps: 1800 })], { until: at('l11', '边长是') - 0.2 });
      q(at('l11', '边长是') - 0.1, [p.box(X0, Y0, S, S, 4, { w: 2.8 })], { until: at('l11', '每条边') - 0.15 });
      q(at('l11', '每条边') - 0.1, [...dimH(p, X0, sx, 176), mid(p, X0 + A / 2, 166, 30, 'a'), ...dimH(p, sx, X0 + S, 176), mid(p, sx + B / 2, 166, 30, 'b'), ...dimV(p, Y0, sy, 128), mid(p, 102, Y0 + A / 2 + 10, 30, 'a'), ...dimV(p, sy, Y0 + S, 128), mid(p, 102, sy + B / 2 + 10, 30, 'b')], { gap: 0.03, until: at('l11', '连起来') - 0.15 });
      q(at('l11', '连起来') - 0.1, [p.pen([[sx, Y0], [sx, Y0 + S]], { w: 2.4 }), p.pen([[X0, sy], [X0 + S, sy]], { w: 2.4 })], { gap: 0.05, until: at('l11', '分成四块') - 0.2 });
      q(at('l11', '分成四块') - 0.15, [wash(p, X0 + 7, Y0 + 7, A - 14, A - 14, COL.a), wash(p, sx + 7, Y0 + 7, B - 14, A - 14, COL.ab), wash(p, X0 + 7, sy + 7, A - 14, B - 14, COL.ab), wash(p, sx + 7, sy + 7, B - 14, B - 14, COL.b)], { gap: 0.05, until: span('l11')[1] + 0.1 });
      // 一个边长 a 的正方形，一个边长 b 的正方形，两个长方形
      q(at('l12', '一个边长 a') - 0.1, [p.loop(rrect(X0, Y0, A, A, 2), { w: 2.4, d: 0.5 })], { until: at('l12', '一个边长 b') - 0.15 });
      q(at('l12', '一个边长 b') - 0.15, [p.loop(rrect(sx, sy, B, B, 2), { w: 2.4, d: 0.35 })], { until: at('l12', '两个长 a') - 0.15 });
      q(at('l12', '两个长 a') - 0.15, [p.loop(rrect(sx, Y0, B, A, 2), { w: 2.4, d: 0.5 }), p.loop(rrect(X0, sy, A, B, 2), { w: 2.4, d: 0.5 })], { gap: 0.08, until: span('l12')[1] + 0.1 });
      // 整个算、分开算
      const FS = 54;
      const EX = [[['a'], ['2', SUP]], [' + '], [['a'], ['b']], [' + '], [['a'], ['b']], [' + '], [['b'], ['2', SUP]]];
      const px = gstarts(640, EX, FS); // 每一项的起点
      q(at('l13', '整个算') - 0.1, [zh(p, 640, 228, 34, '整个算')], { until: at('l13', 'a 加 b 的平方') - 0.1 });
      q(at('l13', 'a 加 b 的平方') - 0.1, [tx(p, 640, 318, 80, [['('], ['a'], [' + '], ['b'], [')'], ['2', SUP]], { cps: 800 })], { until: at('l13', '分开算') - 0.2 });
      q(at('l13', '分开算') - 0.1, [zh(p, 640, 376, 30, '分开算')], { until: at('l13', 'a 的平方') - 0.1 });
      const cellA = mid(p, X0 + A / 2, Y0 + A / 2 + 22, 64, EX[0], { cps: 1600 });
      const cellB = mid(p, sx + B / 2, sy + B / 2 + 16, 40, [['b'], ['2', SUP]], { cps: 1600 });
      const cellR = mid(p, sx + B / 2, Y0 + A / 2 + 16, 44, [['a'], ['b']], { cps: 2400 });
      const cellBo = mid(p, X0 + A / 2, sy + B / 2 + 16, 44, [['a'], ['b']], { cps: 2400 });
      q(at('l13', 'a 的平方') - 0.1, [cellA, tx(p, px[0], 448, FS, EX[0], { cps: 1200 })], { gap: 0.05, until: at('l13', '加两个 ab') - 0.1 });
      q(at('l13', '加两个 ab') - 0.1, [tx(p, px[1], 448, FS, EX[1], { cps: 1500 }), cellR, tx(p, px[2], 448, FS, EX[2], { cps: 1800 }), tx(p, px[3], 448, FS, EX[3], { cps: 1500 }), cellBo, tx(p, px[4], 448, FS, EX[4], { cps: 1800 })], { gap: 0.03, until: at('l13', '加 b 的平方', 1) - 0.15 });
      q(at('l13', '加 b 的平方', 1) - 0.1, [tx(p, px[5], 448, FS, EX[5], { cps: 1500 }), cellB, tx(p, px[6], 448, FS, EX[6], { cps: 1500 })], { gap: 0.03, until: span('l13')[1] + 0.2 });
      // 两个 ab 合成 2ab
      // 两个 ab 圈在一起，圈的正下方写 2ab（不写在 b² 后面，免得读成 b² 变成 2ab）
      const wLoop = px[4] + width(EX[4], FS) - px[2];
      const xLoop = px[2] + wLoop / 2;
      q(at('l14', '两个 ab') - 0.15, [loopR(p, px[2] - 8, 412, wLoop + 16, 72, 10, { d: 0.5 }), p.pen([[xLoop, 486], [xLoop - 1, 491]], { ...CORAL, w: 2.2, d: 0.2 }), mid(p, xLoop, 504, 32, [['2'], ['a'], ['b']], { ...CORAL, cps: 1200 })], { gap: 0.05, until: at('l14', 'a 加 b 的平方') - 0.25 });
      const FR = 48;
      const R = [[['= '], ['a'], ['2', SUP]], [[' + '], ['2'], ['a'], ['b']], [[' + '], ['b'], ['2', SUP]]];
      const rx = gstarts(640, R, FR); // 每一项的起点
      q(at('l14', 'a 加 b 的平方') - 0.15, [tx(p, rx[0], 556, FR, R[0], { cps: 1000 })], { until: at('l14', '加 2ab') - 0.1 });
      q(at('l14', '加 2ab') - 0.1, [tx(p, rx[1], 556, FR, R[1], { ...CORAL, cps: 1000 })], { until: at('l14', '加 b 的平方', 1) - 0.1 });
      q(at('l14', '加 b 的平方', 1) - 0.1, [tx(p, rx[2], 556, FR, R[2], { cps: 1000 })], { until: at('l14', '这叫') - 0.2 });
      const wR = width(R.flat(), FR);
      q(at('l14', '这叫') - 0.1, [loopR(p, 632, 520, wR + 16, 44, 10, { d: 0.5 }), zh(p, 640 + wR + 30, 556, 30, '完全平方公式', CORAL)], { gap: 0.06, until: span('l14')[1] });
    },
  },
  // 5 差的平方：从边长 a 的正方形里去掉两条，右上角减了两次要加回来
  {
    build(p) {
      const q = queue(p);
      const X0 = 150;
      const Y0 = 190;
      const S = 240;
      const B = 72;
      const rx = X0 + S - B; // 右边一条的左沿
      q(SC.minus + 0.2, [tx(p, 96, 132, 50, [['('], ['a'], [' − '], ['b'], [')'], ['2', SUP]], { ...CORAL, cps: 1500 })], { until: at('l15', '还是边长') - 0.2 });
      q(at('l15', '还是边长') - 0.15, [p.box(X0, Y0, S, S, 4, { w: 2.8 }), ...dimH(p, X0, X0 + S, 176), mid(p, X0 + S / 2, 166, 30, 'a'), ...dimV(p, Y0, Y0 + S, 128), mid(p, 102, Y0 + S / 2 + 10, 30, 'a')], { gap: 0.03, until: at('l15', '去掉右边') - 0.15 });
      const FA = 60;
      const M1 = [['a'], ['2', SUP], [' − '], ['a'], ['b']];
      const M2 = [[' − '], ['('], ['a'], [' − '], ['b'], [')'], ['·'], ['b']];
      const M3 = [[' + '], ['b'], ['2', SUP]];
      // 去掉右边一条，宽是 b
      q(at('l15', '去掉右边') - 0.1, [wash(p, rx + 7, Y0 + 7, B - 14, S - 14, C.coral, { a: 0.26 }), ...dimH(p, rx, X0 + S, 454), mid(p, rx + B / 2, 488, 30, 'b')], { gap: 0.04, until: at('l15', '宽是 b') - 0.1 });
      q(at('l15', '宽是 b') - 0.1, [tx(p, 640, 300, FA, M1, { cps: 1000 })], { until: at('l15', '再去掉上面') - 0.15 });
      // 再去掉上面一条：右上角被盖了两次
      q(at('l15', '再去掉上面') - 0.15, [wash(p, X0 + 7, Y0 + 7, S - 14, B - 14, C.coral, { a: 0.26 })], { until: at('l15', '上面一条') - 0.1 });
      q(at('l15', '上面一条') - 0.1, [tx(p, 640 + width(M1, FA), 300, FA, M2, { cps: 1100 })], { until: span('l15')[1] + 0.2 });
      // 上面一条的长是 a − b；右上角的小正方形减了两次
      q(at('l16', '长是 a 减 b') - 0.1, [mid(p, X0 + (S - B) / 2, Y0 + 48, 32, [['a'], [' − '], ['b']], { cps: 1200 })], { until: at('l16', '右上角的小正方形') - 0.15 });
      q(at('l16', '右上角的小正方形') - 0.15, [p.loop(rrect(rx - 6, Y0 - 6, B + 12, B + 12, 6), { w: 2.8, d: 0.5 })], { until: at('l16', '要加回来') - 0.2 });
      // 加回来一次：涂上芥末黄，式子后面加 b²
      q(at('l16', '要加回来') - 0.15, [wash(p, rx + 7, Y0 + 7, B - 14, B - 14, C.mustard, { a: 0.8 }), tx(p, 640 + width(M1, FA) + width(M2, FA), 300, FA, M3, { ...CORAL, cps: 1000 })], { gap: 0.05, until: span('l16')[1] + 0.1 });
      // a − b 的平方
      const FB = 62;
      const N = [[['= '], ['a'], ['2', SUP]], [[' − '], ['2'], ['a'], ['b']], [[' + '], ['b'], ['2', SUP]]];
      const nx = gstarts(640, N, FB); // 每一项的起点
      q(at('l17', '等于') - 0.15, [tx(p, nx[0], 412, FB, N[0], { cps: 1000 })], { until: at('l17', '减 2ab') - 0.1 });
      q(at('l17', '减 2ab') - 0.1, [tx(p, nx[1], 412, FB, N[1], { cps: 1000 })], { until: at('l17', '加 b 的平方') - 0.1 });
      q(at('l17', '加 b 的平方') - 0.1, [tx(p, nx[2], 412, FB, N[2], { cps: 1000 })], { until: at('l17', '和 a 加 b') - 0.2 });
      // 和 a + b 的平方比：只是中间一项的符号相反
      const FC = 44;
      const Cm = [[['('], ['a'], [' + '], ['b'], [')'], ['2', SUP], [' = '], ['a'], ['2', SUP]], [[' + '], ['2'], ['a'], ['b']], [[' + '], ['b'], ['2', SUP]]];
      const cmx = gstarts(640, Cm, FC); // 每一项的起点
      q(at('l17', '和 a 加 b') - 0.15, [tx(p, cmx[0], 488, FC, Cm[0], { cps: 1700 }), tx(p, cmx[1], 488, FC, Cm[1], { cps: 1700 }), tx(p, cmx[2], 488, FC, Cm[2], { cps: 1700 })], { gap: 0.03, until: at('l17', '只是中间一项') - 0.1 });
      q(at('l17', '只是中间一项') - 0.1, [wash(p, nx[1] + 4, 376, width(N[1], FB) - 8, 72, C.mustard, { a: 0.7 }), wash(p, cmx[1] + 4, 462, width(Cm[1], FC) - 8, 50, C.mustard, { a: 0.7 }), zh(p, 640 + width(N.flat(), FB) + 24, 412, 30, '符号相反', CORAL)], { gap: 0.06, until: span('l17')[1] + 0.1 });
      // 中间这一项最容易漏：2x + 3 的平方
      q(at('l18', '中间这一项') - 0.1, [loopR(p, nx[1] - 4, 370, width(N[1], FB) + 8, 84, 10, { d: 0.45 })], { until: at('l18', '2x 加 3') - 0.15 });
      const FD = 44;
      const D = [[['('], ['2'], ['x'], [' + '], ['3'], [')'], ['2', SUP]], [[' = '], ['4'], ['x'], ['2', SUP]], [[' + '], ['12'], ['x']], [[' + '], ['9']]];
      const dx = gstarts(96, D, FD); // 每一截的起点
      q(at('l18', '2x 加 3') - 0.15, [tx(p, dx[0], 556, FD, D[0], { cps: 1100 })], { until: at('l18', '等于') - 0.1 });
      q(at('l18', '等于') - 0.1, [tx(p, dx[1], 556, FD, D[1], { cps: 1100 })], { until: at('l18', '加 12x') - 0.15 });
      q(at('l18', '加 12x') - 0.15, [wash(p, dx[2] + 4, 520, width(D[2], FD) - 8, 44, C.mustard, { a: 0.7 }), tx(p, dx[2], 556, FD, D[2], { ...CORAL, cps: 1100 })], { gap: 0.04, until: at('l18', '加 9') - 0.1 });
      q(at('l18', '加 9') - 0.1, [tx(p, dx[3], 556, FD, D[3], { cps: 1100 })], { until: span('l18')[1] + 0.2 });
    },
  },
  // 6 用公式算数：103 × 97 是平方差，102² 是完全平方
  {
    build(p) {
      const q = queue(p);
      q(SC.speed + 0.2, [zh(p, 96, 128, 50, '用公式算数', { cps: 1800 })], { until: at('l19', '103 乘') - 0.2 });
      q(at('l19', '103 乘') - 0.1, [tx(p, 96, 272, 96, [['103'], [' × '], ['97']], { cps: 900 })], { until: at('l19', '一个是 100 加 3') - 0.15 });
      // 97、100、103 在数线上：一个比 100 多 3，一个比 100 少 3
      const tick = [520, 690, 860];
      q(at('l19', '一个是 100 加 3') - 0.1, [p.light([[440, 238], [940, 238]]), ...tick.map((x) => p.pen([[x, 230], [x, 246]], { w: 2 })), mid(p, tick[0], 226, 28, '97'), mid(p, tick[1], 226, 28, '100'), mid(p, tick[2], 226, 28, '103')], { gap: 0.03, until: at('l19', '加 3') - 0.1 });
      q(at('l19', '加 3') - 0.1, [p.arrow([[702, 196], [848, 196]], { head: 12, w: 2.4, d: 0.4 }), mid(p, 775, 188, 30, [['+'], ['3']], CORAL)], { gap: 0.05, until: at('l19', '减 3') - 0.1 });
      q(at('l19', '减 3') - 0.1, [p.arrow([[678, 164], [532, 164]], { head: 12, w: 2.4, d: 0.4 }), mid(p, 605, 156, 30, [[M], ['3']], CORAL)], { gap: 0.05, until: at('l19', '正好是平方差') - 0.2 });
      q(at('l19', '正好是平方差') - 0.2, [tx(p, 96, 380, 62, [['('], ['100'], [' + '], ['3'], [')'], ['('], ['100'], [' − '], ['3'], [')']], { cps: 1200 }), zh(p, 560, 380, 34, '平方差', CORAL)], { gap: 0.06, until: span('l19')[1] + 0.1 });
      const FE = 52;
      const Sp = [[['= '], ['100'], ['2', SUP], [' − '], ['3'], ['2', SUP]], [[' = '], ['10000'], [' − '], ['9']]];
      const spx = gstarts(96, Sp, FE); // 每一截的起点
      q(at('l20', '等于') - 0.1, [tx(p, spx[0], 462, FE, Sp[0], { cps: 1000 })], { until: at('l20', '10000') - 0.1 });
      q(at('l20', '10000') - 0.05, [tx(p, spx[1], 462, FE, Sp[1], { cps: 1100 })], { until: at('l20', '等于 9991') - 0.1 });
      q(at('l20', '等于 9991') - 0.05, [tx(p, 96 + width(Sp.flat(), FE) + 10, 470, 66, [['= '], ['9991']], { ...CORAL, cps: 900 })], { until: span('l20')[1] + 0.1 });
      const FF = 46;
      const G = [[['102'], ['2', SUP]], [[' = '], ['('], ['100'], [' + '], ['2'], [')'], ['2', SUP]], [[' = '], ['10000']], [[' + '], ['400']], [[' + '], ['4']], [[' = '], ['10404']]];
      const gx = gstarts(96, G, FF); // 每一截的起点
      q(at('l21', '102 的平方') - 0.1, [tx(p, gx[0], 548, FF, G[0], { cps: 1200 })], { until: at('l21', '是 100 加 2') - 0.1 });
      q(at('l21', '是 100 加 2') - 0.1, [tx(p, gx[1], 548, FF, G[1], { cps: 1300 })], { until: at('l21', '10000') - 0.1 });
      q(at('l21', '10000') - 0.05, [tx(p, gx[2], 548, FF, G[2], { cps: 1200 })], { until: at('l21', '加 400') - 0.1 });
      q(at('l21', '加 400') - 0.1, [tx(p, gx[3], 548, FF, G[3], { cps: 1200 })], { until: at('l21', '加 4，') - 0.1 });
      q(at('l21', '加 4，') - 0.1, [tx(p, gx[4], 548, FF, G[4], { cps: 1200 })], { until: at('l21', '等于 10404') - 0.1 });
      q(at('l21', '等于 10404') - 0.05, [tx(p, gx[5], 548, FF, G[5], { ...CORAL, cps: 1100 }), zh(p, 96 + width(G.flat(), FF) + 30, 548, 30, '完全平方', CORAL)], { gap: 0.08, until: span('l21')[1] + 0.1 });
    },
  },
  // 7 小结：两张公式卡（各带一张小图），接下来动手的四样
  {
    build(p) {
      const q = queue(p);
      q(SC.recap + 0.2, [zh(p, 96, 118, 40, '两个公式，都从一张纸的面积来', { cps: 1800 })], { until: span('l22')[1] });
      const CY = 180;
      const CH = 290;
      const CW = 544;
      // 第一张：平方差公式
      const K1 = [['('], ['a'], [' + '], ['b'], [')'], ['('], ['a'], [' − '], ['b'], [')']];
      const K2 = [[' = '], ['a'], ['2', SUP], [' − '], ['b'], ['2', SUP]];
      q(at('l23', '平方差公式') - 0.2, [p.box(96, CY, CW, CH, 16, { w: 2.4 }), zh(p, 118, CY + 44, 32, '平方差公式')], { gap: 0.04, until: at('l23', 'a 加 b 乘') - 0.2 });
      q(at('l23', 'a 加 b 乘') - 0.15, [
        p.loop([[130, CY + 86], [250, CY + 86], [250, CY + 166], [214, CY + 166], [214, CY + 200], [130, CY + 200]], { w: 2, d: 0.4 }),
        p.arrow([[262, CY + 143], [304, CY + 143]], { head: 10, w: 2.2, d: 0.3 }),
        p.loop(rrect(318, CY + 84, 80, 118, 3), { w: 2, d: 0.4 }),
        tx(p, 118, CY + 260, 44, K1, { cps: 1200 }),
      ], { gap: 0.03, until: at('l23', '等于') - 0.15 });
      q(at('l23', '等于') - 0.1, [tx(p, 118 + width(K1, 44), CY + 260, 44, K2, { cps: 1100 })], { until: span('l23')[1] + 0.1 });
      q(span('l23')[1], [wash(p, 108, CY + 10, CW - 24, CH - 20, COL.a, { a: 0.4 })], { until: at('l24', '完全平方公式') - 0.2 });
      // 第二张：完全平方公式
      const K3 = [['('], ['a'], [' + '], ['b'], [')'], ['2', SUP], [' = '], ['a'], ['2', SUP], [' + '], ['2'], ['a'], ['b'], [' + '], ['b'], ['2', SUP]];
      const K4 = [['('], ['a'], [' − '], ['b'], [')'], ['2', SUP], [' = '], ['a'], ['2', SUP], [' − '], ['2'], ['a'], ['b'], [' + '], ['b'], ['2', SUP]];
      q(at('l24', '完全平方公式') - 0.2, [p.box(640, CY, CW, CH, 16, { w: 2.4 }), zh(p, 662, CY + 44, 32, '完全平方公式')], { gap: 0.04, until: at('l24', 'a 加 b 的平方') - 0.2 });
      q(at('l24', 'a 加 b 的平方') - 0.15, [
        p.loop(rrect(664, CY + 82, 110, 110, 3), { w: 2, d: 0.4 }),
        p.pen([[719, CY + 82], [719, CY + 192]], { w: 1.8, d: 0.12 }),
        p.pen([[664, CY + 137], [774, CY + 137]], { w: 1.8, d: 0.12 }),
        tx(p, 806, CY + 128, 40, K3, { cps: 1500 }),
      ], { gap: 0.03, until: at('l24', '和 a 减 b') - 0.15 });
      q(at('l24', '和 a 减 b') - 0.15, [tx(p, 662, CY + 260, 40, K4, { cps: 1700 })], { until: at('l24', '加或者减') - 0.15 });
      // 加或者减：两行里的 2ab 垫上芥末黄
      q(at('l24', '加或者减') - 0.1, [wash(p, 806 + width(K3.slice(0, 10), 40) - 4, CY + 100, width(K3.slice(10, 13), 40) + 8, 38, C.mustard, { a: 0.7 }), wash(p, 662 + width(K4.slice(0, 10), 40) - 4, CY + 232, width(K4.slice(10, 13), 40) + 8, 38, C.mustard, { a: 0.7 })], { gap: 0.06, until: span('l24')[1] + 0.1 });
      q(span('l24')[1], [wash(p, 652, CY + 10, CW - 24, CH - 20, COL.b, { a: 0.35 })], { until: at('l25', '拼一拼') - 0.25 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      const names = ['拼一拼', '拆一拆', '认一认', '闯关'];
      const cues = names.map((s) => at('l25', s));
      const pos = [[96, 500], [380, 500], [664, 500], [948, 500]];
      const icon = [
        (x, y) => [p.loop([[x + 4, y + 6], [x + 54, y + 6], [x + 54, y + 34], [x + 36, y + 34], [x + 36, y + 52], [x + 4, y + 52]], { w: 1.8, d: 0.3 }), p.arrow([[x + 62, y + 30], [x + 86, y + 30]], { head: 8, w: 2, d: 0.2 }), p.loop(rrect(x + 92, y + 4, 30, 50, 3), { w: 1.8, d: 0.3 })],
        (x, y) => [p.loop(rrect(x + 4, y + 4, 54, 54, 3), { w: 1.8, d: 0.3 }), p.pen([[x + 40, y + 4], [x + 40, y + 58]], { w: 1.6, d: 0.12 }), p.pen([[x + 4, y + 40], [x + 58, y + 40]], { w: 1.6, d: 0.12 })],
        (x, y) => [p.circle(x + 24, y + 24, 18, { w: 2, d: 0.3 }), p.pen([[x + 37, y + 37], [x + 54, y + 54]], { w: 2.2, d: 0.15 })], // 放大镜
        (x, y) => [p.pen([[x + 14, y + 4], [x + 14, y + 58]], { w: 2, d: 0.16 }), p.pen([[x + 14, y + 4], [x + 56, y + 16], [x + 14, y + 28]], { w: 2, d: 0.22 })],
      ];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, x + [142, 78, 68, 68][i], y + 38, 30, names[i])], { gap: 0.02, until: cues[i] + 0.8 }); // 名字写在小图右边，离小图留一点空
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
  [SC.cut - 0.2, 0, 640, 360, 1.0, 1.0],
  // 第 2 段 剪纸：镜头落在正方形的左上角上，画尺寸线时退开
  [SC.cut + 0.2, 1, 275, 330, 1.8, -2.2, 'g'],
  [SC.cut + 2.0, 1, 300, 340, 1.4, -1.2],
  [SC.cut + 3.1, 1, 640, 360, 1.0, -0.2, 'g'],
  [SC.why - 0.2, 1, 640, 360, 1.0, 1.0],
  // 第 3 段 用乘法算一遍：先推在第一句上，写乘法的式子以前退开
  [SC.why + 0.3, 2, 360, 112, 1.6, -1.6, 'g'],
  [SC.why + 2.6, 2, 640, 250, 1.15, -0.6],
  [SC.why + 3.6, 2, 640, 360, 1.0, 0.0, 'g'],
  [SC.square - 0.2, 2, 640, 360, 1.0, 1.0],
  // 第 4 段 完全平方：先推在标题上（93.3 开口），画正方形以前退开
  [SC.square + 0.3, 3, 210, 112, 2.0, -2.0, 'g'],
  [SC.square + 1.9, 3, 330, 190, 1.5, -1.2],
  [SC.square + 3.1, 3, 640, 360, 1.0, 0.0, 'g'],
  [SC.minus - 0.2, 3, 640, 360, 1.0, 1.0],
  // 第 5 段 差的平方：先推在那个问题上（129.96 开口），画正方形以前退开
  [SC.minus + 0.3, 4, 200, 120, 2.0, -2.0, 'g'],
  [SC.minus + 2.0, 4, 330, 200, 1.5, -1.2],
  [SC.minus + 3.2, 4, 640, 360, 1.0, 0.0, 'g'],
  [SC.speed - 0.2, 4, 640, 360, 1.0, 1.0],
  // 第 6 段 用公式算数：先推在标题上（168.09 开口）
  [SC.speed + 0.3, 5, 230, 110, 2.0, -2.0, 'g'],
  [SC.speed + 1.9, 5, 330, 160, 1.5, -1.2],
  [SC.speed + 3.0, 5, 640, 360, 1.0, 0.0, 'g'],
  [SC.recap - 0.2, 5, 640, 360, 1.0, 1.0],
  // 第 7 段 小结：先推在第一句上（193.54 开口）
  [SC.recap + 0.3, 6, 300, 98, 1.7, -1.8, 'g'],
  [SC.recap + 2.3, 6, 420, 110, 1.4, -1.0],
  [SC.recap + 3.4, 6, 640, 360, 1.0, -0.3, 'g'],
  [SC.recap + 30.5, 6, 640, 360, 1.0, 0.8],
].map(([t, k, x, y, z, r, e]) => ({ t, x, y: kY(k) + y, z, r, k: e }));

const sk = createSketch({ W, H, frame: document.getElementById('frame'), pages: PAGES, cam: CAM, fonts: ZH_FONTS, glyphs: ZH_GLYPHS });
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
