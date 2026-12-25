// 幂的乘除 · 开场讲解，平板速写版：分镜。
// 讲解词、配音、时间轴和深色那一版（math-bs-7b-1-1-intro）完全相同，只换画面：米色长纸上的铅笔速写，一条法则一段。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包，别的片不引它）。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；下面 160 留给字幕条，画面收在 y 560 以内。
// 只有一支笔：每一段里按顺序落笔（seq），每一串最晚在 until 之前画完，赶不上就整体加快。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, ell, bez, rrect } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const M = '−';
const SUP = { dy: -0.46, s: 0.62 }; // 指数：写在右上角，小一号
const pw = (b, e) => [[b], [e, SUP]];
const CB = { f: 'CB' };
const TAU = Math.PI * 2;
const kY = (k) => k * H; // 第 k 段在全片纸面上的纵坐标起点

timeline(script, timing);
const LINE = new Map(script.scenes.flatMap((sc) => sc.lines.map((ln) => [ln.id, ln])));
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

// 纸上的颜色：系统色（芥末黄垫在要紧的数下面，珊瑚色画强调的记号），其余是这一课自己的颜色
const C = { paper: '#f3eadb', graphite: '#43362e', light: '#a8998a', coral: '#dc6a4c', mustard: '#f1c04f' };
const COL = {
  ten: '#8fb3d1', tenD: '#6b8fb0', // 10：灰蓝
  two: '#e8917b', twoD: '#c66a5e', // 2：砖粉
  three: '#a9c79a', threeD: '#7fa070', // 3：灰绿
  sun: '#efb45a',
  mul: '#b9cc9c', pow: '#cbb8dc', prod: '#e8b7ab', div: '#a3cbc4', neg: '#ecd28f', // 四条法则、负指数各一色
};

/** 铅笔手写的字（Caveat） */
const tx = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, o);
/** 纸面上的中文（龙藏体） */
const zh = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, { f: 'ZH', cps: 2600, k: 0.82, ...o });
/** 「8 个 10」这种中文夹数字的短注：数字和空格用 Caveat，单位用龙藏体 */
const DN = { ...CB, s: 1.2 }; // 短注里的数字：Caveat 的字身比汉字矮，放大一号才齐
const note = (p, x, y, size, n, unit, m, o = {}) => zh(p, x, y, size, [[`${n} `, DN], [unit], [` ${m}`, DN]], o);
/** 两个方片之间的乘号：手画两笔，s 是长短 */
const times = (p, x, y, s, o = {}) => [
  p.pen([[x - s / 2, y - s / 2], [x + s / 2, y + s / 2]], { w: 3.6, d: 0.1, ...o }),
  p.pen([[x + s / 2, y - s / 2], [x - s / 2, y + s / 2]], { w: 3.6, d: 0.1, ...o }),
];
/** 除号、不等号字体里没有，手画；s 是字号 */
const divSign = (p, x, y, s, o = {}) => [
  p.pen([[x, y], [x + s * 0.5, y + 1]], { w: 3, ta: 0.2, tb: 0.2, d: 0.12, ...o }),
  p.pen([[x + s * 0.24, y - s * 0.25], [x + s * 0.27, y - s * 0.25]], { w: 5.5, d: 0.05, ...o }),
  p.pen([[x + s * 0.24, y + s * 0.23], [x + s * 0.27, y + s * 0.23]], { w: 5.5, d: 0.05, ...o }),
];
const neq = (p, x, y, s, o = {}) => [
  p.pen([[x, y - s * 0.14], [x + s * 0.5, y - s * 0.15]], { w: 3, d: 0.1, ...o }),
  p.pen([[x, y + s * 0.14], [x + s * 0.5, y + s * 0.13]], { w: 3, d: 0.1, ...o }),
  p.pen([[x + s * 0.13, y + s * 0.34], [x + s * 0.37, y - s * 0.34]], { w: 3, d: 0.1, ...o }),
];
/** 一圈星芒 */
const rays = (p, cx, cy, r0, r1, n, o = {}) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + 0.3;
    return p.pen([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], { d: 0.05, ...o });
  });
/** 法则卡：先画框、写名字，说到口诀时写珊瑚色那一句，最后涂色 */
function ruleCard(p, t0, tRule, x, y, w, h, col, name, rule) {
  p.seq(t0, [p.box(x, y, w, h, 16, { w: 2.6 }), zh(p, x + 22, y + 48, 46, name)], { gap: 0.05, until: tRule });
  p.seq(tRule, [zh(p, x + 22, y + h - 14, 46, rule, { layer: 'coral' }), p.blob(rrect(x + 10, y + 8, w - 20, h - 16, 12), col, { dx: 9, dy: 7, ang: -0.35, sp: 14, a: 0.78, d: 0.4 })], { gap: 0.1 });
}
// 八段纸，每条法则一段
const PAGES = [
  // 1 乘方的意义：片头推在课题的第一个字上，写下课题；再看 2 的 3 次幂就是 3 个 2 相乘
  {
    build(p) {
      p.seq(0.9, [zh(p, 96, 238, 128, '幂的乘除', { cps: 1250 })], { until: 3.0 });
      p.seq(3.85, [p.blob(rrect(102, 154, 116, 80, 8), C.mustard, { dx: 6, dy: 6, ang: -0.3, sp: 12, a: 0.82 }), p.pen([[94, 270], [350, 266], [612, 269]], { layer: 'coral', w: 3.6 })], { gap: 0.08 });
      p.seq(5.5, [tx(p, 540, 426, 170, pw('2', '3'), { cps: 700 })], { until: 7.1 });
      // 三个 2 相乘
      const cs = [110, 250, 390].map((x) => p.chip(x, 338, 84, '2', COL.two, { dk: COL.twoD }));
      p.seq(7.8, [cs[0], times(p, 222, 380, 26), cs[1], times(p, 362, 380, 26), cs[2]], { gap: 0.03, until: 10.0 });
      p.seq(10.0, [p.brace(110, 472, 364, { d: 0.4 }), note(p, 232, 542, 46, '3', '个', '2')], { gap: 0.06, until: 11.15 });
      // 指数、底数
      const tExp = at('l02', '叫指数');
      p.seq(tExp - 0.9, [p.circle(641, 321, 42, { layer: 'coral', ry: 37, d: 0.45 }), p.pen([[784, 290], [686, 310]], { layer: 'light', w: 1.6, d: 0.3 }), zh(p, 792, 310, 54, '指数')], { gap: 0.05, until: tExp + 1.4 });
      const tBase = at('l02', '叫底数');
      p.seq(tBase - 1.0, [p.pen([[560, 474], [586, 412]], { layer: 'light', w: 1.6, d: 0.3 }), zh(p, 500, 514, 54, '底数')], { gap: 0.06, until: tBase + 0.7 });
      // 记住这一句；四条法则都从它来（四张卡先起个稿，空着）
      const tH = at('l03', '指数');
      p.seq(tH - 0.5, [p.box(640, 132, 540, 84, 18, { w: 2.6 }), zh(p, 660, 190, 50, '指数记的是因数的个数', { cps: 3200 })], { gap: 0.05, until: at('l03', '这一节') - 0.1 });
      p.seq(at('l03', '这一节') - 0.1, [p.blob(rrect(652, 140, 516, 68, 14), C.mustard, { dx: 8, dy: 7, ang: -0.4, sp: 16, a: 0.7, d: 0.4 }), p.arrow([[936, 236], [942, 340], [936, 466]], { d: 0.55 })], { gap: 0.12, until: at('l03', '都从它来') - 0.9 });
      const qs = [640, 779, 918, 1057].map((x) => [p.box(x, 480, 123, 70, 12, { w: 2.2, d: 0.12 }), tx(p, x + 51, 532, 56, '?', { layer: 'coral', cps: 900, d: 0.14 })]);
      p.seq(at('l03', '都从它来') - 0.9, qs, { gap: 0.04, until: span('l03')[1] + 0.3 });
    },
  },
  // 2 同底数幂相乘：比邻星到地球的路程；8 个 10 接上 7 个 10
  {
    build(p) {
      // 一颗星、一道光、一颗地球：地球只起稿。镜头还在往下挪就开始画，这一段开口时纸上已经有东西
      p.seq(25.3, [p.circle(150, 100, 14, { d: 0.3 }), ...rays(p, 150, 100, 15, 35, 8), p.circle(420, 104, 30, { d: 0.45 }), p.pen(ell(420, 104, 30, 11, 0, Math.PI, TAU, 16), { d: 0.25 }), p.dash([[194, 102], [382, 102]], { layer: 'coral', w: 2.2 }), p.dash([[192, 88], [384, 90]], { layer: 'coral', w: 2.2, step: 18 }), zh(p, 112, 170, 36, '比邻星'), zh(p, 392, 170, 36, '地球')], { gap: 0.04, until: at('l04', '有一步是') });
      p.seq(at('l04', '10 的 8 次幂') - 0.1, [tx(p, 800, 160, 84, [['10'], ['8', SUP], ' × ', ['10'], ['7', SUP]], { cps: 900 })], { until: span('l04')[1] });
      // 两排因数：上面是星和地球的速写，下面三行注解，一行压不着一行
      const A = Array.from({ length: 8 }, (_, i) => p.chip(110 + i * 64, 190, 54, '10', COL.ten, { dk: COL.tenD, fast: true }));
      const B = Array.from({ length: 7 }, (_, j) => p.chip(680 + j * 64, 190, 54, '10', COL.ten, { dk: COL.tenD, fast: true }));
      p.seq(33.8, A, { gap: 0.02, until: at('l05', '后面是') - 1.0 });
      p.seq(at('l05', '后面是') - 1.0, [p.brace(110, 278, 502, { h: 26, d: 0.35 }), note(p, 301, 342, 42, '8', '个', '10')], { gap: 0.05, until: at('l05', '后面是') });
      p.seq(at('l05', '后面是'), B, { gap: 0.02, until: span('l05')[1] + 0.4 });
      p.seq(span('l05')[1] + 0.4, [p.brace(680, 278, 438, { h: 26, d: 0.35 }), note(p, 869, 342, 42, '7', '个', '10')], { gap: 0.05, until: at('l06', '接成一串') - 0.2 });
      // 接成一串：一共 15 个
      p.seq(at('l06', '接成一串') - 0.3, [p.arrow([[716, 176], [600, 176]], { d: 0.45 }), p.brace(110, 388, 1008, { h: 40, d: 0.55 })], { gap: 0.08, until: at('l06', '一共') - 0.2 });
      p.seq(at('l06', '8 加') - 0.3, [tx(p, 780, 458, 54, '8 + 7 = 15', { layer: 'coral', cps: 1200 })], { until: at('l06', '15 个') - 0.3 });
      p.seq(at('l06', '15 个') - 0.3, [note(p, 540, 458, 44, '15', '个', '10')], { until: span('l06')[1] });
      // 结果和法则：卡片两行，上一行名字和口诀，下一行式子
      p.seq(span('l07')[0] + 0.2, [tx(p, 110, 548, 140, pw('10', '15'), { cps: 800 }), p.blob(ell(287, 460, 58, 36), C.mustard, { dx: 5, dy: 5, ang: -0.4, sp: 12, a: 0.75, d: 0.3 })], { gap: 0.1, until: at('l07', '同底数幂') + 0.2 });
      p.seq(at('l07', '同底数幂') + 0.1, [p.box(640, 470, 560, 86, 16, { w: 2.6 }), zh(p, 662, 508, 40, '同底数幂相乘')], { gap: 0.05, until: at('l07', '指数相加') });
      p.seq(at('l07', '指数相加'), [zh(p, 930, 508, 40, '指数相加', { layer: 'coral' }), p.blob(rrect(650, 478, 540, 70, 12), COL.mul, { dx: 9, dy: 7, ang: -0.35, sp: 14, a: 0.78, d: 0.4 })], { gap: 0.1 });
      p.seq(at('l08', 'a 的 m 次幂') - 0.2, [tx(p, 668, 546, 42, [['a'], ['m', SUP], ' · a', ['n', SUP], ' = a', ['m + n', SUP]], { cps: 1000 })], { until: span('l08')[1] });
    },
  },
  // 3 幂的乘方：太阳的体积是地球的多少倍；(10²)³ 是 3 个整体、每个整体 2 个 10
  {
    build(p) {
      // 「太阳」「地球」写在图旁边，不写在下面：下面一排是三个方框
      p.seq(span('l09')[0] - 0.6, [p.circle(150, 138, 50, { d: 0.55 }), ...rays(p, 150, 138, 60, 82, 10), p.blob(ell(150, 138, 44, 44), COL.sun, { dx: 5, dy: 4, ang: -0.4, sp: 12, d: 0.35 }), p.circle(326, 164, 16, { d: 0.3 }), tx(p, 366, 196, 80, '?', { layer: 'coral', cps: 600 }), zh(p, 236, 150, 34, '太阳'), zh(p, 294, 112, 34, '地球')], { gap: 0.04, until: at('l09', '算式里') });
      p.seq(at('l09', '算式里') + 0.2, [tx(p, 560, 178, 96, [['('], ['10'], ['2', SUP], [')'], ['3', SUP]], { cps: 800 })], { until: span('l09')[1] });
      // 三个整体，每个里两个 10
      const bx = [150, 515, 880];
      const boxM = (x) => p.box(x, 236, 250, 150, 18, { w: 2.6 });
      const lbl = (x) => tx(p, x + 20, 288, 54, pw('10', '2'), { cps: 900 });
      const chips = (x) => [p.chip(x + 46, 318, 46, '10', COL.ten, { fast: true }), p.chip(x + 140, 318, 46, '10', COL.ten, { fast: true })];
      const wash = (x) => p.blob(rrect(x + 8, 244, 234, 134, 14), '#d3dfec', { dx: 8, dy: 7, ang: -0.35, sp: 14, a: 0.6, d: 0.35 });
      p.seq(at('l10', '括号里'), [boxM(bx[0]), lbl(bx[0])], { gap: 0.05, until: at('l10', '是一个整体') });
      p.seq(at('l10', '是一个整体'), [wash(bx[0])], {});
      p.seq(at('l10', '三次方'), [boxM(bx[1]), boxM(bx[2])], { gap: 0.08, until: span('l10')[1] + 0.3 });
      p.seq(at('l11', '每个整体'), [chips(bx[0]), lbl(bx[1]), chips(bx[1]), lbl(bx[2]), chips(bx[2])], { gap: 0.03, until: at('l11', '3 乘') - 0.3 });
      p.seq(at('l11', '3 乘') - 0.3, [wash(bx[1]), wash(bx[2]), p.brace(150, 424, 980, { h: 30, d: 0.55 })], { gap: 0.05, until: at('l11', '6 个') });
      p.seq(at('l11', '6 个'), [note(p, 560, 490, 40, '3', '个整体', ''), tx(p, 380, 546, 58, '3 × 2 = 6', { layer: 'coral', cps: 1200 })], { gap: 0.1, until: at('l12', '6 次幂') - 0.1 });
      p.seq(at('l12', '6 次幂') - 0.1, [tx(p, 150, 546, 150, pw('10', '6'), { cps: 700 })], { until: at('l12', '幂的乘方') });
      p.seq(at('l12', '幂的乘方') - 0.1, [p.box(760, 440, 440, 108, 16, { w: 2.6 }), zh(p, 784, 488, 46, '幂的乘方')], { gap: 0.05, until: at('l12', '指数相乘') });
      p.seq(at('l12', '指数相乘'), [zh(p, 784, 536, 46, '指数相乘', { layer: 'coral' }), p.blob(rrect(770, 448, 420, 92, 12), COL.pow, { dx: 9, dy: 7, ang: -0.35, sp: 14, a: 0.78, d: 0.4 })], { gap: 0.1 });
      // 两种做法放在一起看：接成一串是加，排成方阵是乘
      const mini = Array.from({ length: 7 }, (_, i) => p.loop(rrect(930 + i * 30, 84, 26, 26, 5), { w: 2, d: 0.09 }));
      p.seq(at('l13', '接成一串') - 2.0, mini, { gap: 0.02, until: at('l13', '接成一串') - 0.8 });
      p.seq(at('l13', '接成一串') - 0.8, [zh(p, 930, 150, 36, '接成一串')], { until: at('l13', '接成一串') + 0.1 });
      p.seq(at('l13', '接成一串') + 0.1, [tx(p, 1098, 152, 44, '3 + 4', { layer: 'coral', cps: 1200 })], { until: at('l13', '指数相加') });
      p.seq(at('l13', '排成方阵') - 0.6, [zh(p, 930, 198, 36, '排成方阵')], { until: at('l13', '排成方阵') + 0.3 });
      p.seq(at('l13', '排成方阵') + 0.3, [tx(p, 1098, 200, 44, '3 × 2', { layer: 'coral', cps: 1200 })], { until: at('l13', '排成方阵') + 1.4 });
    },
  },
  // 4 积的乘方：(2 × 3)²，两个 2 放到一起、两个 3 放到一起
  {
    build(p) {
      p.seq(span('l14')[0] - 1.0, [tx(p, 770, 186, 110, [['('], ['2'], ' × ', ['3'], [')'], ['2', SUP]], { cps: 1000 }), p.circle(1059, 121, 27, { layer: 'coral', ry: 24, d: 0.4 })], { gap: 0.08, until: span('l14')[1] + 0.2 });
      const boxA = p.box(170, 272, 330, 130, 20, { w: 2.6 });
      const boxB = p.box(780, 272, 330, 130, 20, { w: 2.6 });
      const inside = (x) => [p.chip(x, 302, 70, '2', COL.two, { dk: COL.twoD }), times(p, x + 130, 337, 24), p.chip(x + 190, 302, 70, '3', COL.three, { dk: COL.threeD })];
      p.seq(at('l15', '平方是') + 0.1, [boxA, ...inside(205)], { gap: 0.03, until: at('l15', '相乘') });
      p.seq(at('l15', '相乘'), [boxB, ...inside(815)], { gap: 0.03, until: at('l15', '把 2 和 2') - 0.2 });
      const under = (x, t0) => p.seq(t0, [p.pen([[x, 382], [x + 56, 381]], { layer: 'coral', w: 3.4, d: 0.25 }), p.pen([[x + 610, 382], [x + 666, 381]], { layer: 'coral', w: 3.4, d: 0.25 })], { gap: 0.05 });
      p.seq(at('l15', '把 2 和 2') - 0.2, [p.arrow(bez([240, 294], [300, 214], [790, 214], [850, 294], 30), { d: 0.7 })], { until: at('l15', '放到一起') });
      under(212, at('l15', '放到一起'));
      p.seq(at('l15', '3 和 3') - 0.2, [p.arrow([[472, 337], [804, 337]], { d: 0.6 })], { until: at('l15', '放到一起', 1) });
      under(402, at('l15', '放到一起', 1));
      p.seq(span('l16')[0] + 0.2, [tx(p, 150, 540, 92, [['2'], ['2', SUP], ' × ', ['3'], ['2', SUP]], { cps: 800 })], { until: at('l16', '结果是') - 0.1 });
      p.seq(at('l16', '结果是') - 0.1, [tx(p, 420, 540, 92, '= 36', { layer: 'coral', cps: 900 })], { until: span('l16')[1] });
      p.seq(at('l17', '先算') + 0.2, [tx(p, 780, 464, 54, '2 × 3 = 6', { cps: 1100 })], { until: at('l17', '是 6') });
      p.seq(at('l17', '是 6'), [tx(p, 780, 546, 84, [['6'], ['2', SUP], ' = 36'], { cps: 1000 })], { until: at('l17', '也是') + 0.3 });
      p.seq(at('l17', '也是') + 0.3, [p.pen([[1000, 512], [1012, 524], [1034, 494]], { layer: 'coral', w: 3.4, d: 0.25 }), zh(p, 1046, 522, 40, '一样', { layer: 'coral' })], { gap: 0.05, until: at('l17', '积的乘方') });
      ruleCard(p, at('l17', '积的乘方') + 0.1, at('l17', '分别乘方'), 96, 96, 524, 110, COL.prod, '积的乘方', '分别乘方');
    },
  },
  // 5 同底数幂相除：写成分数，上下配对，一对一消掉
  {
    build(p) {
      p.seq(span('l18')[0] - 0.6, [tx(p, 484, 150, 84, pw('10', '12'), { cps: 800 }), ...divSign(p, 631, 128, 84), tx(p, 697, 150, 84, pw('10', '9'), { cps: 800 })], { gap: 0.08, until: span('l18')[1] });
      p.seq(at('l19', '写成分数') - 0.4, [p.pen([[150, 330], [700, 331], [1130, 330]], { w: 3.2, d: 0.5 })], { until: at('l19', '分子是') - 0.5 });
      const top = Array.from({ length: 12 }, (_, i) => p.chip(164 + i * 76, 252, 52, '10', COL.ten, { fast: true }));
      const bot = Array.from({ length: 9 }, (_, i) => p.chip(164 + i * 76, 356, 52, '10', COL.ten, { fast: true }));
      p.seq(at('l19', '分子是') - 0.5, top, { gap: 0.02, until: at('l19', '分母是') });
      p.seq(at('l19', '分母是'), bot, { gap: 0.02, until: span('l19')[1] + 0.5 });
      // 配对：一道珊瑚色的线把上下两个连起来，两个的颜料被打散飞掉，各画一道斜线
      // （碎块飞出去不占笔的时间，和画斜线同时发生）
      const pairs = Array.from({ length: 9 }, (_, i) => {
        const x = 164 + i * 76;
        return [
          p.pen([[x + 26, 308], [x + 26, 352]], { layer: 'coral', w: 3, d: 0.08 }),
          p.erase(rrect(x + 3, 255, 46, 46, 8), { fillOnly: true }),
          p.erase(rrect(x + 3, 359, 46, 46, 8), { fillOnly: true }),
          { ...p.burst(x + 26, 278, COL.ten, 14), d: 0 },
          { ...p.burst(x + 26, 382, COL.ten, 14), d: 0 },
          p.pen([[x + 9, 295], [x + 43, 261]], { layer: 'coral', w: 2.6, d: 0.07 }),
          p.pen([[x + 9, 399], [x + 43, 365]], { layer: 'coral', w: 2.6, d: 0.07 }),
        ];
      });
      const t0 = at('l20', '上下配对') + 0.2;
      const step = (at('l20', '上面还剩') - 0.2 - t0) / 9;
      pairs.forEach((items, i) => {
        const t = t0 + i * step;
        p.seq(t, items, { gap: 0.0, until: t + step });
      });
      p.seq(at('l20', '上面还剩') - 0.2, [p.loop(rrect(890, 242, 174, 72, 16), { layer: 'coral', w: 2.6, d: 0.45 }), zh(p, 700, 226, 42, [['还剩', {}], [' 3 ', CB], ['个', {}], [' 10', CB]])], { gap: 0.05, until: span('l20')[1] + 0.4 });
      p.seq(span('l21')[0] + 0.2, [tx(p, 110, 544, 96, [['10'], ['3', SUP], ' = 1000'], { cps: 900 })], { until: at('l21', '同底数幂') - 0.3 });
      ruleCard(p, at('l21', '同底数幂') - 0.3, at('l21', '指数相减'), 640, 440, 560, 108, COL.div, '同底数幂相除', '指数相减');
    },
  },
  // 6 负整数指数幂：指数每少 1，结果就除以 10；规定 a⁰ = 1；a⁻ⁿ = 1/aⁿ
  {
    build(p) {
      p.seq(span('l22')[0] - 0.55, [tx(p, 110, 144, 60, [['10'], ['0', SUP], ' = ?'], { cps: 900 }), tx(p, 300, 144, 60, [['10'], [M + '1', SUP], ' = ?'], { cps: 900 })], { gap: 0.08, until: at('l22', '看 10 的幂') - 1.6 });
      const rowY = [230, 300, 370, 440, 510];
      const tag = (y) => [...divSign(p, 150, y - 10, 44, { layer: 'coral' }), tx(p, 186, y, 40, '10', { layer: 'coral', cps: 900 })];
      const rows = [
        [tx(p, 300, rowY[0], 58, [['10'], ['3', SUP], ' = 1000'], { cps: 1100 })],
        [...tag(265), tx(p, 300, rowY[1], 58, [['10'], ['2', SUP], ' = 100'], { cps: 1100 })],
        [...tag(335), tx(p, 300, rowY[2], 58, [['10'], ['1', SUP], ' = 10'], { cps: 1100 })],
      ];
      p.seq(at('l22', '看 10 的幂') - 0.2, rows, { gap: 0.06, until: at('l22', '结果就除以') - 0.3 });
      p.seq(at('l22', '结果就除以') - 0.3, tag(405), { until: span('l22')[1] - 0.3 });
      // 规定：a 的 0 次幂等于 1
      p.seq(at('l23', '指数是 0') + 0.4, [tx(p, 300, rowY[3], 58, [['10'], ['0', SUP], ' = 1'], { cps: 1100 })], { until: at('l23', '结果应该') });
      p.seq(at('l23', '我们规定'), [p.box(500, 408, 92, 44, 8, { w: 2.4, layer: 'coral', d: 0.2 }), zh(p, 518, 441, 36, '规定', { layer: 'coral' })], { gap: 0.04, until: at('l23', '不等于') });
      p.seq(at('l23', '不等于') + 0.5, [tx(p, 790, 482, 84, [['a'], ['0', SUP], ' = 1'], { cps: 800 })], { until: at('l23', '0 次幂') });
      p.seq(at('l23', '0 次幂'), [tx(p, 790, 546, 52, 'a', { layer: 'coral', cps: 800 }), ...neq(p, 822, 532, 52, { layer: 'coral' }), tx(p, 866, 546, 52, '0', { layer: 'coral', cps: 800 })], { gap: 0.03, until: span('l23')[1] + 0.2 });
      // 再往下：负 1 次幂
      p.seq(at('l24', '指数是负') - 0.5, tag(475), { until: at('l24', '指数是负') + 0.1 });
      p.seq(at('l24', '指数是负') + 0.1, [tx(p, 300, rowY[4], 58, [['10'], [M + '1', SUP], ' = 0.1'], { cps: 1100 })], { until: at('l24', '结果是') + 0.6 });
      p.seq(at('l24', '也就是') - 0.2, [tx(p, 540, 510, 52, '= 1/10', { cps: 900 })], { until: span('l24')[1] });
      // 换成字母
      p.seq(at('l25', 'a 的负') - 0.2, [p.box(760, 196, 440, 200, 16, { w: 2.6 })], { until: at('l25', 'a 的负') + 0.3 });
      p.seq(at('l25', 'a 的负') + 0.3, [tx(p, 792, 296, 92, [['a'], [M + 'n', SUP], ' = 1/a', ['n', SUP]], { cps: 800 })], { until: at('l25', '这里') - 0.6 });
      p.seq(at('l25', '这里') - 0.6, [zh(p, 792, 374, 44, '负整数指数幂'), p.blob(rrect(770, 204, 420, 184, 12), COL.neg, { dx: 9, dy: 7, ang: -0.35, sp: 14, a: 0.7, d: 0.4 })], { gap: 0.1, until: span('l25')[1] });
    },
  },
  // 7 科学记数法：0.000306 的小数点向右搬 4 位
  {
    build(p) {
      const digits = '0000306';
      const cells = [...digits].map((d, i) => p.chip(320 + i * 92, 232, [80, 108], d, null, { fs: 64 }));
      p.seq(span('l26')[0] - 0.6, [zh(p, 320, 140, 56, '科学记数法')], { until: span('l26')[0] + 1.0 });
      p.seq(span('l26')[0] + 1.0, cells, { gap: 0.03, until: at('l26', '例如') + 0.9 });
      const dotX = [404, 496, 588, 680, 772];
      const dot = (x) => p.blob(ell(x, 326, 9, 9), C.coral, { dx: 0, dy: 0, ang: 0, sp: 5, a: 1, d: 0.06 });
      p.seq(at('l26', '例如') + 0.9, [dot(dotX[0])], { until: span('l26')[1] });
      p.seq(at('l27', '把小数点'), [zh(p, 320, 198, 40, [['小数点右移 ', {}], ['4 ', CB], ['位', {}]])], { until: at('l27', '向右移') + 0.4 });
      // 搬一次：把旧的点擦掉，在新位置点一个，上面画一道小弧
      const hop = (i) => [
        p.erase(ell(dotX[i], 326, 13, 13), { fillOnly: true }),
        dot(dotX[i + 1]),
        p.pen(bez([dotX[i] + 12, 318], [dotX[i] + 34, 286], [dotX[i + 1] - 34, 286], [dotX[i + 1] - 12, 318], 12), { layer: 'coral', w: 2.6, d: 0.12 }),
      ];
      const hops = [0, 1, 2, 3].map((i) => hop(i));
      p.seq(at('l27', '向右移') - 1.3, hops, { gap: 0.02, until: at('l27', '变成') - 0.1 });
      p.seq(at('l27', '变成') - 0.1, [tx(p, 960, 326, 96, '3.06', { cps: 900 }), ...[0, 1, 2, 3].map((i) => p.pen([[334 + i * 92, 250], [384 + i * 92, 322]], { layer: 'light', w: 2, d: 0.08 }))], { gap: 0.04, until: span('l27')[1] + 0.3 });
      // 每搬一位，数就扩大 10 倍；要保住原来的大小，就得再乘 10 的负 1 次幂
      p.seq(at('l28', '扩大 10 倍') - 0.1, [zh(p, 320, 456, 40, [['扩大 ', {}], ['10 ', CB], ['倍', {}]])], { until: at('l28', '扩大 10 倍') + 0.8 });
      p.seq(at('l28', '扩大 10 倍') + 0.8, [tx(p, 548, 456, 52, '× 10', { layer: 'coral', cps: 900 })], { until: at('l28', '要保持') + 0.2 });
      p.seq(at('l28', '要保持') + 0.2, [zh(p, 320, 404, 36, '保持原来大小')], { until: at('l28', '就要再乘') });
      p.seq(at('l28', '就要再乘'), [tx(p, 700, 456, 56, [['× 10'], [M + '1', SUP]], { layer: 'coral', cps: 900 })], { until: span('l28')[1] });
      p.seq(at('l29', '乘 10 的负 4') - 0.9, [tx(p, 900, 456, 56, [['× 10'], [M + '4', SUP]], { layer: 'coral', cps: 900 })], { until: at('l29', '所以') });
      p.seq(at('l29', '所以') + 0.2, [tx(p, 200, 548, 62, ['0.000306', ' = ', '3.06', ' × 10', [M + '4', SUP]], { cps: 1300 })], { until: at('l29', '10 的负 4 次幂', 1) });
      // 数一数：第一个不是 0 的数字前面有 4 个 0
      const rings = [0, 1, 2, 3].map((i) => p.loop(rrect(312 + i * 92, 224, 96, 124, 16), { layer: 'coral', w: 2.6, d: 0.26 }));
      p.seq(at('l30', '一共有') - 1.7, rings, { gap: 0.1, until: at('l30', '一共有') + 0.1 });
      p.seq(at('l30', '一共有') + 0.1, [zh(p, 690, 198, 40, [['4 ', CB], ['个', {}], [' 0', CB]], { layer: 'coral' })], { until: at('l30', '包括') - 0.2 });
      p.seq(at('l30', '包括') - 0.2, [p.arrow([[686, 190], [430, 214]], { d: 0.45 })], { until: at('l30', '指数就是') - 0.2 });
      p.seq(at('l30', '指数就是') - 0.2, [zh(p, 724, 548, 38, [['4 ', CB], ['个', {}], [' 0', CB]], { layer: 'coral' }), p.arrow([[718, 530], [692, 520]], { head: 10, w: 2.6, d: 0.3 })], { gap: 0.06, until: span('l30')[1] + 0.2 });
    },
  },
  // 8 小结：一句要记住的话、六张法则卡（四条法则各一色，像一条色卡）、接下来动手的四样
  {
    build(p) {
      p.seq(span('l31')[0] - 0.75, [zh(p, 96, 152, 66, '指数记的是因数的个数', { cps: 3200 }), p.blob(rrect(104, 102, 722, 64, 10), C.mustard, { dx: 7, dy: 6, ang: -0.35, sp: 14, a: 0.7, d: 0.4 }), p.pen([[90, 178], [826, 175]], { layer: 'coral', w: 3.4, d: 0.4 })], { gap: 0.08, until: span('l31')[1] + 0.1 });
      // 法则卡：名字、式子，指数那一段用珊瑚色。卡片按式子的宽度排，一排四张
      const card = (i) => 76 + i * 298;
      const SP = { dy: -0.44, s: 0.66 };
      const head = [['a'], ['m', SP]];
      const f1a = [...head, ' · a', ['n', SP], ' = a'];
      const f2a = [['('], ['a'], ['m', SP], [')'], ['n', SP], ' = a'];
      const f3a = [['('], 'ab', [')'], ['n', SP], ' = a'];
      const f3b = ['b'];
      const f4a = head;
      const f4b = [['a'], ['n', SP], ' = a'];
      const FS = 40;
      const off = (runs) => textWidth(runs, FS) + 5;
      const cards = [
        { t: '同底数幂相乘', col: COL.mul, parts: [[f1a, ['m + n', SP]]] },
        { t: '幂的乘方', col: COL.pow, parts: [[f2a, ['mn', SP]]] },
        { t: '积的乘方', col: COL.prod, parts: [[f3a, ['n', SP]], [f3b, ['n', SP]]] },
        { t: '同底数幂相除', col: COL.div, parts: [[f4a, null, 'div'], [f4b, ['m ' + M + ' n', SP]]] },
      ];
      const times = [at('l32', '同底数幂相乘'), at('l32', '幂的乘方'), at('l32', '积的乘方'), at('l32', '同底数幂相除')];
      const ends = [times[1], times[2], times[3], span('l32')[1] - 0.4];
      cards.forEach((c, i) => {
        const x = card(i);
        let cx = x + 16;
        const formula = [];
        for (const [g, coral, sign] of c.parts) {
          formula.push(tx(p, cx, 330, FS, g));
          cx += off(g);
          if (sign === 'div') {
            formula.push(...divSign(p, cx, 318, FS));
            cx += 30;
          }
          if (coral) {
            formula.push(tx(p, cx, 330, FS, coral, { layer: 'coral' }));
            cx += off(coral);
          }
        }
        p.seq(times[i] + 0.05, [p.box(x, 236, 272, 110, 16, { w: 2.4 }), zh(p, x + 16, 282, 36, c.t), ...formula, p.blob(rrect(x + 8, 244, 256, 94, 12), c.col, { dx: 8, dy: 7, ang: -0.35, sp: 12, a: 0.78, d: 0.4 })], { gap: 0.03, until: ends[i] });
      });
      // 负整数指数幂、科学记数法
      p.seq(at('l33', '负整数') - 0.3, [p.box(76, 366, 272, 110, 16, { w: 2.4 }), zh(p, 92, 412, 30, '负整数指数幂'), tx(p, 92, 460, FS, [['a'], [M + 'n', SP], ' = 1/a', ['n', SP]]), p.blob(rrect(84, 374, 256, 94, 12), COL.neg, { dx: 8, dy: 7, ang: -0.35, sp: 12, a: 0.7, d: 0.4 })], { gap: 0.03, until: at('l33', '科学记数法') });
      p.seq(at('l33', '科学记数法'), [p.box(374, 366, 272, 110, 16, { w: 2.4 }), zh(p, 390, 412, 36, '科学记数法'), tx(p, 390, 460, FS, [['a'], ' × 10', ['n', SP]]), p.blob(rrect(382, 374, 256, 94, 12), '#bccbe6', { dx: 8, dy: 7, ang: -0.35, sp: 12, a: 0.7, d: 0.4 })], { gap: 0.03, until: at('l33', '接下来') + 0.3 });
      // 接下来动手的四样：只起稿的小图，名字在旁边；最后一张涂到一半
      const tiny = (x, y, w, h) => p.loop(rrect(x, y, w, h, 3), { w: 1.8, d: 0.05 });
      const minis = [
        (x, y) => [Array.from({ length: 5 }, (_, i) => tiny(x + 6 + i * 15, y + 26, 12, 12)), p.pen([[x + 6, y + 48], [x + 6, y + 56], [x + 34, y + 56], [x + 34, y + 48]], { w: 1.8, d: 0.14 })],
        (x, y) => [Array.from({ length: 9 }, (_, k) => p.pen([[x + 14 + (k % 3) * 24, y + 18 + ((k / 3) | 0) * 24], [x + 15, y + 19]], { w: 6, d: 0.04 }))],
        (x, y) => [[0, 1, 2].map((i) => tiny(x + 6 + i * 26, y + 24, 18, 30)), p.blob(ell(x + 32, y + 62, 5, 5), C.coral, { dx: 0, dy: 0, ang: 0, sp: 4, a: 1, d: 0.08 }), p.arrow([[x + 36, y + 12], [x + 62, y + 12]], { head: 8, w: 2, d: 0.2 })],
        (x, y) => [p.pen([[x + 30, y + 12], [x + 30, y + 74]], { w: 2, d: 0.16 }), p.pen([[x + 30, y + 12], [x + 70, y + 22], [x + 30, y + 34]], { w: 2, d: 0.22 }), p.pen([[x + 4, y + 74], [x + 34, y + 50], [x + 66, y + 74]], { w: 2, d: 0.22 }), p.blob(rrect(x + 31, y + 13, 38, 20, 2), C.mustard, { dx: 4, dy: 3, ang: 0, sp: 6, a: 0.85, d: 0.2, stop: 0.5 })],
      ];
      const names = ['因数条', '方阵', '小数点', '闯关'];
      const pos = [[672, 372], [970, 372], [672, 466], [970, 466]];
      const cues = ['拖一拖', '排一排', '搬一搬', '再玩一局'].map((s) => at('l33', s));
      minis.forEach((draw, i) => {
        const [x, y] = pos[i];
        p.seq(cues[i] - 0.3, [...draw(x, y), zh(p, x + 92, y + 56, 36, names[i])], { gap: 0.03, until: cues[i] + 1.0 });
      });
    },
  },
];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去；落笔之前先把镜头挪好，别让笔到字幕条底下去写。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  [0.0, 0, 185, 200, 2.5, -3],
  [2.7, 0, 300, 250, 1.9, -2.6], // 写着写着往右挪、往后退一点，第四个字落在画面里
  [3.9, 0, 640, 360, 1.0, -1.4, 'g'],
  [11.4, 0, 640, 360, 1.0, -0.6],
  // 推到 2 的 3 次幂和两个名称上：课题在最左上，一起留着
  [12.1, 0, 496, 404, 1.26, 1.8, 'g'],
  [17.4, 0, 496, 404, 1.26, 2.4],
  [18.3, 0, 640, 360, 1.0, 0.5, 'g'],
  [24.7, 0, 640, 360, 1.0, -0.3],
  // 第 2 段 同底数幂相乘：落到纸上时正推在星和地球上，写式子时两指张开
  [25.9, 1, 300, 150, 1.8, -2.6, 'g'],
  [28.9, 1, 300, 150, 1.8, -1.6],
  [29.7, 1, 640, 330, 1.12, 1.2, 'g'],
  [43.6, 1, 640, 330, 1.12, 1.8],
  // 写结果以前先张开：结果和法则卡片都在纸的下沿
  [44.3, 1, 640, 360, 1.0, 0.6, 'g'],
  [58.2, 1, 640, 360, 1.0, 1.0],
  [58.9, 1, 640, 360, 1.0, 1.6, 'g'],
  // 第 3 段 幂的乘方：先推在太阳上，写方框时张开。方框上面只隔着十几个纸面像素就是太阳的光线和式子，推不进去，整段留着
  [59.7, 2, 300, 190, 1.5, 2.8, 'g'],
  [64.0, 2, 300, 190, 1.5, 2.0],
  [64.8, 2, 640, 360, 1.0, 1.4, 'g'],
  [68.4, 2, 640, 360, 1.0, 2.0],
  [95.2, 2, 640, 360, 1.0, 0.8],
  // 第 4 段 积的乘方：先推在式子上，画方框时张开
  [96.0, 3, 900, 160, 1.7, -2.4, 'g'],
  [100.2, 3, 900, 160, 1.7, -1.4],
  [100.9, 3, 640, 340, 1.2, 1.6, 'g'],
  [108.5, 3, 640, 340, 1.2, 2.4],
  [109.2, 3, 640, 360, 1.08, -0.6, 'g'],
  [124.3, 3, 640, 360, 1.08, 0.6],
  // 第 5 段 同底数幂相除
  [125.0, 4, 640, 360, 1.0, -2.2, 'g'],
  [130.3, 4, 640, 360, 1.0, -1.0],
  [131.0, 4, 640, 350, 1.26, 1.4, 'g'],
  [135.3, 4, 640, 350, 1.26, 2.2],
  [135.9, 4, 640, 330, 1.1, -0.4, 'g'],
  [140.2, 4, 640, 330, 1.1, -1.4],
  [140.9, 4, 640, 360, 1.0, 0.8, 'g'],
  [148.3, 4, 640, 360, 1.0, 1.8],
  // 第 6 段 负整数指数幂：先推在两个问号上，写阶梯时张开；阶梯写到下面时往下挪，两个问号整个移出上边
  [149.1, 5, 298, 151, 2.2, -2.8, 'g'],
  [152.4, 5, 298, 151, 2.2, -2.0],
  [153.2, 5, 600, 330, 1.15, 1.4, 'g'],
  [158.2, 5, 600, 330, 1.15, 2.2],
  [158.9, 5, 560, 450, 1.26, 1.2, 'g'],
  [172.7, 5, 560, 450, 1.26, 1.8],
  [173.5, 5, 640, 360, 1.0, -0.6, 'g'],
  [179.6, 5, 640, 360, 1.0, 0.6],
  // 第 7 段 科学记数法：先推在课题和数位格上；数 0 的时候整段一起推近一点（再近，下面的式子就进字幕条了）
  [180.4, 6, 640, 360, 1.0, -2.4, 'g'],
  [182.2, 6, 640, 360, 1.0, -1.4],
  [182.9, 6, 600, 300, 1.6, 1.8, 'g'],
  [190.3, 6, 600, 300, 1.6, 1.0],
  [191.1, 6, 640, 320, 1.14, -0.6, 'g'],
  [193.0, 6, 640, 320, 1.14, 0.2],
  [193.7, 6, 640, 350, 1.12, -1.8, 'g'],
  [204.0, 6, 640, 350, 1.12, -1.0],
  [204.7, 6, 640, 360, 1.03, 0.6, 'g'],
  [211.2, 6, 640, 360, 1.03, 1.2],
  [211.9, 6, 662, 390, 1.15, -1.6, 'g'],
  [220.6, 6, 662, 390, 1.15, -0.8],
  // 第 8 段 小结：先推在那句话上
  [221.4, 7, 450, 150, 1.5, -2.2, 'g'],
  [226.0, 7, 450, 150, 1.5, -1.4],
  [226.8, 7, 640, 360, 1.0, -0.4, 'g'],
  [253.0, 7, 640, 360, 1.0, 0.6],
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
