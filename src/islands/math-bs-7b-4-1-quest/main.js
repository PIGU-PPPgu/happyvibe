// 三角形闯关：北师大版七年级下册第四章第 1 节「动手」里的闯关小件，三关：求角、三边关系、认一认。
// 引擎和前面几节的闯关是同一套：每题 100 分，答错一次扣 40，错两次答案亮出来；不计时；成绩单列出答错过的题和要点。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { planeSvg } from '../_shared/plane.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成

// ---------- 几何：题图都按坐标画，自测再按坐标把每道题重算一遍 ----------
const RAD = Math.PI / 180;
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const mul = (p, k) => [p[0] * k, p[1] * k];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
const len = (p) => Math.hypot(p[0], p[1]);
/** 角 a-o-b 的度数（小于 180° 的那一边） */
const angleAt = (pts, a, o, b) => Math.acos(Math.max(-1, Math.min(1, dot(sub(pts[a], pts[o]), sub(pts[b], pts[o])) / (len(sub(pts[a], pts[o])) * len(sub(pts[b], pts[o])))))) / RAD;
/** 挪到原点周围，铺得最开的一边 5 个单位 */
const spread = (pts) => {
  const xs = Object.values(pts).map((p) => p[0]);
  const ys = Object.values(pts).map((p) => p[1]);
  const s = 5 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const c = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
  return Object.fromEntries(Object.entries(pts).map(([n, p]) => [n, [(p[0] - c[0]) * s, (p[1] - c[1]) * s]]));
};
/** 三个内角（度）定一个三角形：∠A、∠B、∠C，BC 放平，A 在上 */
const tri = (A, B, C) => {
  const k = 1 / Math.sin(A * RAD); // BC = k·sin A
  const c = k * Math.sin(C * RAD); // AB
  return spread({ A: [c * Math.cos(B * RAD), c * Math.sin(B * RAD)], B: [0, 0], C: [k * Math.sin(A * RAD), 0] });
};
/** 从 P 到直线 QR 的垂足 */
const foot = (pts, P, Qv, R) => {
  const u = sub(pts[R], pts[Qv]);
  return add(pts[Qv], mul(u, dot(sub(pts[P], pts[Qv]), u) / dot(u, u)));
};
/** 一个顶点的内角：三个字母，顶点在中间 */
const INNER = { A: ['B', 'A', 'C'], B: ['A', 'B', 'C'], C: ['A', 'C', 'B'] };
const V = { A: '∠A', B: '∠B', C: '∠C' };
/** 把一份画图说明包成台面上的图。h 是图的高（rem） */
const figOf = (spec, h = 15) => {
  const { svg, box } = planeSvg(spec);
  const pad = 10;
  return `<svg class="gq-pf" style="--pf-h:${h}rem" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};
const arc = (abc, label, r = 17) => ({ a: abc[0], o: abc[1], b: abc[2], r, label, fill: true });
const deg = (d) => `${d}°`;

// ---------- 题目 ----------
// ok 是对的那张卡片，bad 里是另几张和错在哪，note 是点对以后（或者答案亮出来以后）的讲解。
// fig 是台面上的图，和课页的线稿用同一套画法（src/islands/_shared/plane.js）。
// v 是这道题的数据，自测按它把答案重算一遍。

// ---------- 第一关：求角 ----------
/** 给出两个角求第三个。g 是给了度数的顶点，right 是直角所在的顶点（画直角标记，不写度数），x 是要求的顶点 */
function third(title, angles, g, x, bad, { right = null, h } = {}) {
  const pts = tri(angles.A, angles.B, angles.C);
  const given = [...g.map((k) => [k, angles[k]]), ...(right ? [[right, 90]] : [])];
  const spec = { pts, labels: { A: 't', B: 'lb', C: 'rb' }, segs: ['AB', 'BC', 'CA'], angs: [...g.map((k) => arc(INNER[k], deg(angles[k]))), arc(INNER[x], '?')], ...(right ? { rights: [INNER[right].join('')] } : {}) };
  const shown = given.filter(([k]) => k !== x).map(([k, d]) => `${V[k]} = ${deg(d)}`);
  return {
    q: `如图，${shown.join('，')}。${V[x]} 是多少度？`,
    title,
    fig: figOf(spec, h),
    ok: deg(angles[x]),
    bad,
    note: `∵ ∠A + ∠B + ∠C = 180°，${shown.join('，')}，∴ ${V[x]} = 180° − ${given.filter(([k]) => k !== x).map(([, d]) => deg(d)).join(' − ')} = ${deg(angles[x])}。`,
    v: { rule: 'third', pts, given, x, spec },
  };
}
/** 从顶点 A 作 BC 边上的高 AD，给出 ∠B，求 ∠BAD */
function height(title, angles, bad, { h } = {}) {
  const { A, B, C } = angles;
  const D = foot(tri(A, B, C), 'A', 'B', 'C');
  const pts = spread({ ...tri(A, B, C), D });
  const spec = { pts, labels: { A: 't', B: 'lb', C: 'rb', D: 'b' }, segs: ['AB', 'BC', 'CA', 'AD'], rights: ['ADB'], angs: [arc(INNER.B, deg(B)), arc(['B', 'A', 'D'], '?')] };
  return {
    q: `在 △ABC 中，∠B = ${deg(B)}，AD 是 BC 边上的高。∠BAD 是多少度？`,
    title,
    fig: figOf(spec, h),
    ok: deg(90 - B),
    bad,
    note: `∵ AD 是 BC 边上的高，∠ADB = 90°，∠BAD + ∠B = 90°，∠B = ${deg(B)}，∴ ∠BAD = 90° − ${deg(B)} = ${deg(90 - B)}。`,
    v: { rule: 'height', pts, B, spec },
  };
}
/** AD 平分 ∠BAC，给出 ∠BAC 和 ∠B，求 ∠ADB */
function bisect(title, angles, bad, { h } = {}) {
  const { A, B, C } = angles;
  const t = tri(A, B, C);
  const c = len(sub(t.A, t.B));
  const b = len(sub(t.A, t.C));
  const D = add(t.B, mul(sub(t.C, t.B), c / (b + c))); // 角平分线分对边：BD : DC = AB : AC
  const pts = spread({ ...t, D });
  const spec = { pts, labels: { A: 't', B: 'lb', C: 'rb', D: 'b' }, segs: ['AB', 'BC', 'CA', 'AD'], angs: [arc(['B', 'A', 'D'], '1', 20), arc(['D', 'A', 'C'], '2', 20), arc(INNER.B, deg(B)), arc(['A', 'D', 'B'], '?')] };
  const half = A / 2;
  return {
    q: `在 △ABC 中，∠BAC = ${deg(A)}，∠B = ${deg(B)}，AD 平分 ∠BAC。∠ADB 是多少度？`,
    title,
    fig: figOf(spec, h),
    ok: deg(180 - B - half),
    bad,
    note: `∵ AD 平分 ∠BAC，∠BAC = ${deg(A)}，∴ ∠BAD = ${deg(half)}。∵ ∠BAD + ∠B + ∠ADB = 180°，∠B = ${deg(B)}，∴ ∠ADB = 180° − ${deg(half)} − ${deg(B)} = ${deg(180 - B - half)}。`,
    v: { rule: 'bisect', pts, A, B, spec },
  };
}
const ANG = [
  third('求角：70° 和 60°', { A: 70, B: 60, C: 50 }, ['A', 'B'], 'C', [
    ['110°', '∵ 180° − 70° = 110° 只减掉了 ∠A，∠B 的 60° 没有减，∴ ∠C 不是 110°。'],
    ['10°', '∵ 70° − 60° = 10° 是把两个角相减，第三个角要用 180° 减去这两个角，∴ ∠C 不是 10°。'],
    ['130°', '∵ 130° = 180° − 50°，50° 是要求的 ∠C，不是给出的角，∴ 这里减错了角。'],
  ]),
  third('求角：35° 和 45°', { A: 35, B: 45, C: 100 }, ['A', 'B'], 'C', [
    ['80°', '∵ 35° + 45° = 80° 是把两个给出的角加起来，第三个角要用 180° 减，∴ ∠C 不是 80°。'],
    ['145°', '∵ 180° − 35° = 145° 只减掉了 ∠A，∠B 的 45° 没有减，∴ ∠C 不是 145°。'],
    ['135°', '∵ 180° − 45° = 135° 只减掉了 ∠B，∠A 的 35° 没有减，∴ ∠C 不是 135°。'],
  ]),
  third('求角：直角和 35°', { A: 35, B: 55, C: 90 }, ['A'], 'B', [
    ['145°', '∵ ∠C 是直角 90°，不是平角 180°，∠A + ∠B = 90°，∴ ∠B 不是 180° − 35°。'],
    ['35°', '∵ 两个锐角的和是 90°，只有 ∠A 也是 55° 时两个锐角才相等，这里 ∠A = 35°，∴ ∠B 不是 35°。'],
    ['125°', '∵ 125° = 180° − 55°，55° 是要求的 ∠B，∴ 这里减错了角。'],
  ], { right: 'C' }),
  third('求角：100° 和 30°', { A: 100, B: 30, C: 50 }, ['A', 'B'], 'C', [
    ['80°', '∵ 180° − 100° = 80° 只减掉了 ∠A，∠B 的 30° 没有减，∴ ∠C 不是 80°。'],
    ['150°', '∵ 180° − 30° = 150° 只减掉了 ∠B，∠A 的 100° 没有减，∴ ∠C 不是 150°。'],
    ['70°', '∵ 100° − 30° = 70° 是把两个角相减，第三个角要用 180° 减去这两个角，∴ ∠C 不是 70°。'],
  ]),
  bisect('求角：角平分线', { A: 70, B: 60, C: 50 }, [
    ['115°', '∵ 180° − 60° − 70° = 115° 用的是整个 ∠BAC，△ABD 里 ∠BAD 只是 ∠BAC 的一半 35°，∴ ∠ADB 不是 115°。'],
    ['50°', '∵ 50° 是 ∠C，它在 △ADC 里，要求的角在 D 处，∴ 找错了角。'],
    ['130°', '∵ 130° = 60° + 70° 是把 ∠ADB 当成了 ∠A 和 ∠B 相加的外角，∠ADB 是 △ABD 的内角，要用 180° 减去 ∠BAD 和 ∠B，∴ ∠ADB 不是 130°。'],
  ]),
  third('求角：50° 和 65°', { A: 50, B: 65, C: 65 }, ['A', 'C'], 'B', [
    ['115°', '∵ 180° − 65° = 115° 只减掉了 ∠C，∠A 的 50° 没有减，∴ ∠B 不是 115°。'],
    ['130°', '∵ 180° − 50° = 130° 只减掉了 ∠A，∠C 的 65° 没有减，∴ ∠B 不是 130°。'],
    ['15°', '∵ 65° − 50° = 15° 是把两个角相减，第三个角要用 180° 减去这两个角，∴ ∠B 不是 15°。'],
  ]),
  height('求角：高', { A: 70, B: 65, C: 55 }, [
    ['65°', '∵ AD 是高，∠ADB 是直角，∠BAD 和 ∠B 的和是 90°、不一定相等，∠B = 65° 时 ∠BAD = 25°，∴ 不是 65°。'],
    ['115°', '∵ ∠ADB 是直角 90°，不是平角 180°，∠BAD 用 90° 减去 ∠B，∴ 不是 180° − 65°。'],
    ['55°', '∵ 55° 是 ∠C，要求的是 ∠BAD，它在 △ABD 里，∴ 找错了角。'],
  ]),
  third('求角：20° 和 30°', { A: 20, B: 30, C: 130 }, ['A', 'B'], 'C', [
    ['160°', '∵ 180° − 20° = 160° 只减掉了 ∠A，∠B 的 30° 没有减，∴ ∠C 不是 160°。'],
    ['150°', '∵ 180° − 30° = 150° 只减掉了 ∠B，∠A 的 20° 没有减，∴ ∠C 不是 150°。'],
    ['50°', '∵ 20° + 30° = 50° 是把两个给出的角加起来，第三个角要用 180° 减，∴ ∠C 不是 50°。'],
  ]),
];

// ---------- 第二关：三边关系 ----------
const cm = (x) => `${x} cm`;
const triple = (t) => t.map(cm).join('、');
const sorted = (t) => [...t].sort((p, q) => p - q);
const works = (t) => {
  const [a, b, c] = sorted(t);
  return a + b > c;
};
/** 为什么围不成：较短两根的和比最长的一根短，或者正好相等 */
const whyNot = (t) => {
  const [a, b, c] = sorted(t);
  return a + b < c
    ? `∵ ${a} + ${b} = ${a + b} < ${c}，较短两根的和比最长的一根短，∴ 这三根木棒围不成三角形。`
    : `∵ ${a} + ${b} = ${a + b}，和最长的一根 ${c} cm 一样长，三根只能头尾相接摆在一条直线上，∴ 围不成三角形。`;
};
const whyYes = (t) => {
  const [a, b, c] = sorted(t);
  return `∵ 较短两根 ${a} + ${b} = ${a + b} > ${c}，比最长的一根长，∴ ${triple(t)} 三根木棒能围成三角形。`;
};
/** 四组木棒，只有一组能围成 */
function which(title, list) {
  const okIdx = list.findIndex(works);
  if (okIdx < 0 || list.slice(okIdx + 1).some(works)) throw new Error(`${title}：能围成三角形的不止一组或者一组也没有`);
  return {
    q: '下面哪一组的三根木棒能围成三角形？',
    title,
    ok: triple(list[okIdx]),
    bad: list.filter((_, i) => i !== okIdx).map((t) => [triple(t), whyNot(t)]),
    note: whyYes(list[okIdx]),
    v: { rule: 'which', list, okIdx },
  };
}
/** 两根木棒不动，第三根选多长才能围成 */
function thirdSide(title, a, b, opts) {
  const okIdx = opts.findIndex((x) => works([a, b, x]));
  if (okIdx < 0 || opts.slice(okIdx + 1).some((x) => works([a, b, x]))) throw new Error(`${title}：能围成的第三根不止一根或者一根也没有`);
  return {
    q: `两根木棒分别长 ${cm(a)} 和 ${cm(b)}，第三根选多长，三根才能围成三角形？`,
    title,
    data: [['第一根木棒', cm(a)], ['第二根木棒', cm(b)], ['第三根木棒', '?']],
    ok: cm(opts[okIdx]),
    bad: opts.filter((_, i) => i !== okIdx).map((x) => [cm(x), whyNot([a, b, x])]),
    note: whyYes([a, b, opts[okIdx]]),
    v: { rule: 'pick', a, b, opts, okIdx },
  };
}
/** 两根木棒不动，第三根的取值范围 */
function range(title, a, b, bad) {
  if (a > b) [a, b] = [b, a];
  return {
    q: `两根木棒分别长 ${cm(a)} 和 ${cm(b)}，第三根长 x cm。x 取什么范围时，三根才能围成三角形？`,
    title,
    data: [['第一根木棒', cm(a)], ['第二根木棒', cm(b)], ['第三根木棒', 'x cm']],
    ok: `${b - a} < x < ${a + b}`,
    bad,
    note: `∵ 第三根要比两根的差 ${b} − ${a} = ${b - a} 长，又要比两根的和 ${a} + ${b} = ${a + b} 短，∴ ${b - a} < x < ${a + b}。`,
    v: { rule: 'range', a, b },
  };
}
const SIDE = [
  which('三根木棒：3、4、5', [[3, 4, 5], [2, 5, 8], [5, 8, 13], [9, 4, 4]]),
  which('三根木棒：5、5、8', [[4, 7, 3], [5, 5, 8], [2, 3, 7], [1, 6, 4]]),
  thirdSide('第三根选多长：5 和 8', 5, 8, [2, 3, 6, 13]),
  range('第三根的范围：5 和 8', 5, 8, [
    ['5 < x < 13', '∵ 下限是两根的差 8 − 5 = 3，不是长的那一根 5，∴ 范围不是 5 < x < 13。'],
    ['3 < x < 8', '∵ 上限是两根的和 5 + 8 = 13，不是长的那一根 8，∴ 范围不是 3 < x < 8。'],
    ['8 < x < 13', '∵ 第三根可以比 8 短，只要比两根的差 3 长，例如 6 cm 就能围成，∴ 下限不是 8。'],
  ]),
  which('三根木棒：6、9、4', [[7, 10, 2], [6, 9, 4], [3, 4, 8], [5, 12, 6]]),
  thirdSide('第三根选多长：3 和 7', 3, 7, [2, 5, 10, 11]),
  range('第三根的范围：4 和 9', 4, 9, [
    ['4 < x < 13', '∵ 下限是两根的差 9 − 4 = 5，不是短的那一根 4，∴ 范围不是 4 < x < 13。'],
    ['5 < x < 9', '∵ 上限是两根的和 4 + 9 = 13，不是长的那一根 9，∴ 范围不是 5 < x < 9。'],
    ['9 < x < 13', '∵ 第三根可以比 9 短，只要比两根的差 5 长，例如 6 cm 就能围成，∴ 下限不是 9。'],
  ]),
  which('三根木棒：6、6、10', [[8, 3, 5], [2, 4, 7], [9, 5, 3], [6, 6, 10]]),
];

// ---------- 第三关：认一认 ----------
const KINDS = ['锐角三角形', '直角三角形', '钝角三角形'];
const LINES = ['高', '中线', '角平分线'];
/** 按角分，三角形是哪一类 */
const kindOf = (angles) => {
  const m = Math.max(...Object.values(angles));
  return m > 90.5 ? KINDS[2] : m > 89.5 ? KINDS[1] : KINDS[0];
};
/** 三个角标在图上（直角画直角标记），问是哪一类三角形 */
function classify(title, angles, bad, { h } = {}) {
  const pts = tri(angles.A, angles.B, angles.C);
  const right = Object.keys(angles).find((k) => Math.abs(angles[k] - 90) < 0.01);
  const spec = { pts, labels: { A: 't', B: 'lb', C: 'rb' }, segs: ['AB', 'BC', 'CA'], angs: Object.keys(angles).filter((k) => k !== right).map((k) => arc(INNER[k], deg(angles[k]))), ...(right ? { rights: [INNER[right].join('')] } : {}) };
  return {
    q: '如图，这个三角形按角分是哪一类？',
    title,
    fig: figOf(spec, h),
    ok: kindOf(angles),
    bad,
    note: `${right ? `∵ ∠${right} 是直角，三角形里有一个直角，∴ 这是直角三角形。` : Object.values(angles).some((d) => d > 90) ? `∵ ∠A = ${deg(angles.A)} 大于 90°，三角形里有一个钝角，∴ 这是钝角三角形。` : `∵ 三个角 ${deg(angles.A)}、${deg(angles.B)}、${deg(angles.C)} 都小于 90°，都是锐角，∴ 这是锐角三角形。`}`,
    v: { rule: 'class', pts, angles, spec },
  };
}
/** 一条线段 AD 的记号画在图上，问它是高、中线还是角平分线 */
function line(title, kind, bad, { h } = {}) {
  const t = tri(70, 60, 50);
  const c = len(sub(t.A, t.B));
  const b = len(sub(t.A, t.C));
  const D = kind === 'm' ? mul(add(t.B, t.C), 0.5) : kind === 'b' ? add(t.B, mul(sub(t.C, t.B), c / (b + c))) : foot(t, 'A', 'B', 'C');
  const pts = spread({ ...t, D });
  const spec = {
    pts,
    labels: { A: 't', B: 'lb', C: 'rb', D: 'b' },
    segs: ['AB', 'BC', 'CA', 'AD'],
    ...(kind === 'h' ? { rights: ['ADB'] } : {}),
    ...(kind === 'm' ? { ticks: ['BD', 'DC'] } : {}),
    ...(kind === 'b' ? { angs: [arc(['B', 'A', 'D'], '1', 20), arc(['D', 'A', 'C'], '2', 20)] } : {}),
  };
  const said = { h: ['AD ⊥ BC', 'CE ⊥ AB'], m: ['BD = DC'], b: ['∠1 = ∠2'] };
  return {
    q: `如图，${said[kind][0]}。线段 AD 是 △ABC 的什么线？`,
    title,
    fig: figOf(spec, h),
    ok: LINES[{ h: 0, m: 1, b: 2 }[kind]],
    bad,
    note: { h: '∵ AD 从顶点 A 出发，和对边 BC 垂直，D 是垂足，∴ AD 是 △ABC 的 BC 边上的高。', m: '∵ AD 从顶点 A 出发，D 是对边 BC 的中点，BD = DC，∴ AD 是 △ABC 的 BC 边上的中线。', b: '∵ AD 从顶点 A 出发，把 ∠BAC 分成两个相等的角，∠1 = ∠2，∴ AD 是 △ABC 的一条角平分线。' }[kind],
    v: { rule: 'line', kind, pts, spec },
  };
}
const NAM = [
  classify('按角分：直角', { A: 55, B: 35, C: 90 }, [
    ['锐角三角形', '∵ ∠C 处画着直角标记，∠C = 90°，不是锐角，∴ 三个角不都是锐角，不是锐角三角形。'],
    ['钝角三角形', '∵ 三个角里最大的是直角 90°，没有大于 90° 的角，∴ 不是钝角三角形。'],
  ]),
  classify('按角分：120°', { A: 120, B: 30, C: 30 }, [
    ['锐角三角形', '∵ ∠A = 120° 大于 90°，是钝角，∴ 不是锐角三角形。'],
    ['直角三角形', '∵ 图上三个角是 120°、30°、30°，没有 90° 的角，∴ 不是直角三角形。'],
  ]),
  classify('按角分：70°、60°、50°', { A: 70, B: 60, C: 50 }, [
    ['直角三角形', '∵ 图上三个角是 70°、60°、50°，没有 90° 的角，∴ 不是直角三角形。'],
    ['钝角三角形', '∵ 三个角都小于 90°，没有钝角，∴ 不是钝角三角形。'],
  ]),
  classify('按角分：85°、50°、45°', { A: 85, B: 50, C: 45 }, [
    ['直角三角形', '∵ 最大的角是 85°，比 90° 小 5°，图上也没有直角标记，∴ 不是直角三角形。'],
    ['钝角三角形', '∵ 三个角 85°、50°、45° 都小于 90°，没有钝角，∴ 不是钝角三角形。'],
  ]),
  line('认一认：高', 'h', [
    ['中线', '∵ AD 和 BC 垂直，D 是垂足，不一定是 BC 的中点，∴ AD 是高，不是中线。'],
    ['角平分线', '∵ AD 和对边 BC 垂直，没有把 ∠BAC 分成两个相等的角，∴ 不是角平分线。'],
  ]),
  line('认一认：中线', 'm', [
    ['高', '∵ AD 把对边 BC 平分了，BD = DC，但 AD 不一定和 BC 垂直，图上也没有直角标记，∴ 是中线，不是高。'],
    ['角平分线', '∵ AD 平分的是边 BC，不是角 ∠BAC，∴ 是中线，不是角平分线。'],
  ]),
  line('认一认：角平分线', 'b', [
    ['高', '∵ AD 把 ∠BAC 分成两个相等的角，不和 BC 垂直，图上没有直角标记，∴ 是角平分线，不是高。'],
    ['中线', '∵ AD 平分的是 ∠BAC，D 不一定是 BC 的中点，图上 BD 和 DC 也没有等长记号，∴ 是角平分线，不是中线。'],
  ]),
  {
    // 钝角三角形里，从 C 到 AB 所在直线的垂线段，垂足 E 落在 AB 的延长线上
    q: '如图，CE ⊥ AB。线段 CE 是 △ABC 的什么线？',
    title: '认一认：外面的高',
    fig: (() => {
      const t = tri(40, 115, 25);
      const E = foot(t, 'C', 'A', 'B');
      const pts = spread({ ...t, E });
      const spec = { pts, labels: { A: 'lt', B: 'l', C: 'rt', E: 'rb' }, segs: ['AB', 'BC', 'CA', 'CE', '~BE'], rights: ['CEB'] };
      return figOf(spec);
    })(),
    ok: '高',
    bad: [
      ['中线', '∵ E 在 AB 的延长线上，不是 AB 的中点，∴ CE 不是中线。'],
      ['角平分线', '∵ CE 和 AB 垂直，没有把哪个角分成两个相等的角，∴ CE 不是角平分线。'],
    ],
    note: '∵ CE 从顶点 C 出发，和对边 AB 所在的直线垂直，E 是垂足，∴ CE 是 △ABC 的 AB 边上的高。钝角三角形有两条高在三角形外面，垂足落在对边的延长线上。',
    v: { rule: 'line', kind: 'h2', pts: (() => { const t = tri(40, 115, 25); return spread({ ...t, E: foot(t, 'C', 'A', 'B') }); })(), spec: { rights: ['CEB'] } },
  },
];

const ROUNDS = [
  { name: '求角', blurb: '三个内角的和是 180°，直角三角形的两个锐角互余', ask: '看图，求出这个角。', text: false, items: [] },
  { name: '三边关系', blurb: '较短两根的和要比最长的一根长', ask: '想一想，三根能不能围成三角形。', text: true, items: [] },
  { name: '认一认', blurb: '按角分是哪一类三角形；图里的线段是高、中线还是角平分线', ask: '看图，认一认。', text: true, items: [] },
];
const LISTS = [ANG, SIDE, NAM];

// ---------- 界面上的几块 ----------

const gq = $('#gq'), board = $('#board'), actionsEl = $('#actions'), fx = $('#fx');
const roundsEl = $('#rounds'), dotsEl = $('#dots'), scoreEl = $('#score');
const promptEl = $('#prompt'), askEl = $('#ask'), sayEl = $('#say');
const modalEl = $('#modal'), cardEl = $('#card'), soundEl = $('#sound');
// 从课页图题上「全屏打开」时独占整个窗口；嵌在课页里时不定高，高度报给课页
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';

// ---------- 状态 ----------

const G = { screen: 'start', round: 0, idx: 0, miss: 0, reveal: false, score: 0, rs: [0, 0, 0], marks: [[], [], []], log: [] };
let busy = false; // 答对以后到下一题之间，不再收操作
/** 这一题里学生的操作：点过的错卡片 */
const S = { tried: new Set() };

const cur = () => ROUNDS[G.round].items[G.idx];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const plain = (html) => html.replace(/<[^>]+>/g, '');

function startGame() {
  flushWait();
  hideModal();
  Object.assign(G, { screen: 'play', round: 0, idx: 0, score: 0, miss: 0, reveal: false });
  G.rs = [0, 0, 0];
  G.marks = [[], [], []];
  G.log = [];
  busy = false;
  // 卡片每局换位置
  const withOpts = (list) =>
    list.map((it) => {
      const opts = shuffle([{ html: W(it.ok), why: '' }, ...it.bad.map(([html, why]) => ({ html: W(html), why }))]);
      return { ...it, opts, ok: opts.findIndex((o) => !o.why) };
    });
  ROUNDS.forEach((r, i) => (r.items = withOpts(LISTS[i])));
  startRound(0);
}
function startRound(r) {
  G.round = r;
  G.idx = 0;
  loadItem();
}
function loadItem() {
  G.miss = 0;
  G.reveal = false;
  busy = false;
  S.tried.clear();
  askEl.textContent = ROUNDS[G.round].ask;
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  board.setAttribute('aria-hidden', 'true'); // 台面只是看，能点的都在下头
  renderTop();
  render();
  enter();
}
function say(html, tone) {
  sayEl.innerHTML = rs(html);
  promptEl.dataset.tone = tone || '';
  fitHeight(); // 讲评的话写在台面上头那一行，长了会把台面挤矮、题干压进卡片：这里也量一次
}
function miss(html) {
  G.miss += 1;
  sfx('bad');
  say(html, 'bad');
  if (G.miss >= 2) G.reveal = true;
  renderTop();
}
function right(html, at) {
  const it = cur();
  const pts = Math.max(20, 100 - 40 * G.miss);
  G.score += pts;
  G.rs[G.round] += pts;
  G.marks[G.round][G.idx] = pts;
  if (G.miss) G.log.push({ title: it.title || it.q, note: it.note });
  sfx('ok');
  say(html, 'ok');
  if (at) pop(at, `+${pts}`);
  busy = true;
  renderTop();
  wait(next, G.miss ? 2600 : 1500);
}
function next() {
  busy = false;
  G.idx += 1;
  if (G.idx < ROUNDS[G.round].items.length) loadItem();
  else if (G.round < ROUNDS.length - 1) showBreak();
  else showEnd();
}
function go() {
  hideModal();
  G.screen = 'play';
  startRound(G.round + 1);
}

// 答对以后停一会儿再出下一题，这一会儿里点一下屏幕就直接往下走
let waitId = 0, waitFn = null;
function wait(fn, ms) {
  if (INSTANT) return fn();
  waitFn = fn;
  waitId = setTimeout(() => {
    waitId = 0;
    waitFn = null;
    fn();
  }, ms);
}
function flushWait() {
  clearTimeout(waitId);
  waitId = 0;
  waitFn = null;
}
function skip() {
  if (modalEl.hidden && waitFn) {
    flushWait();
    next();
  }
}

// ---------- 台面 ----------

/** 新的一道题，台面从下面轻轻升上来 */
function enter() {
  if (INSTANT) return;
  board.animate([{ opacity: 0, transform: 'translateY(1.2rem)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
}
function pop(el, text) {
  if (INSTANT) return;
  const r = el.getBoundingClientRect(), o = gq.getBoundingClientRect();
  const d = document.createElement('span');
  d.className = 'gq-pop';
  d.textContent = text;
  d.style.left = `${r.left - o.left + r.width / 2}px`;
  d.style.top = `${r.top - o.top - 0.9 * rem()}px`;
  fx.append(d);
  setTimeout(() => d.remove(), 1000);
}
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}
/** 题干里的数和量词不拆开：「5 个」「第 3 关」「1 000 次」里的空格换成不断开的空格 */
const tight = (html) => html.replace(/(\d) (?=[个面号题格次关粒])|(\d) (?=\d{3}\b)/g, (m, a, b) => `${a ?? b}\u00a0`);
/** 卡片上的句子按顿号、逗号分成几段，窄屏上在段后面折行，不把一个词拆开 */
const W = (h) => {
  const out = [];
  let cur = '';
  for (const ch of h) {
    cur += ch;
    if (ch === '、' || ch === '，') {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  return out.map((seg) => `<span class="gq-w">${seg}</span>`).join('');
};
/** 台面上是一张图和一句话，下面是一排卡片 */
function renderPick() {
  const it = cur(), r = ROUNDS[G.round];
  // 三边关系那一关有的题先摆一条数据（两根木棒的长度），其余的题摆题图，然后是一句话
  board.innerHTML = `${it.data ? `<div class="gq-data">${it.data.map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>` : ''}${it.fig ? `<div class="gq-fig">${it.fig}</div>` : ''}<div class="gq-exp">${rs(tight(it.q))}</div>`;
  actionsEl.innerHTML = `<div class="gq-choices${r.text ? ' is-text' : ''}${it.opts.length === 2 ? ' is-pair' : it.opts.length === 3 ? ' is-trio' : ''}">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${rs(o.html)}</span></button>`).join('')}</div>`;
  for (const i of S.tried) actionsEl.querySelector(`[data-opt="${i}"]`)?.classList.add('is-bad');
  if (G.reveal) actionsEl.querySelector(`[data-opt="${it.ok}"]`)?.classList.add('is-reveal');
  fitChoices();
  fitHeight();
}
/** 卡片一排放不下（句子长、窗口窄）：改成两排。窗口大小变了再量一次 */
function fitChoices() {
  const row = actionsEl.querySelector('.gq-choices');
  if (!row) return;
  row.classList.remove('is-wide');
  if (row.scrollWidth > row.clientWidth + 1) row.classList.add('is-wide');
}
/** 小件的高度跟着题目长（样式表里只给了最矮 40rem）。一局里只长不缩：题目有长有短，每换一题 iframe 跟着变高，
 *  下面的内容会上下跳；窗口大小变了从头量 */
let heightLock = 0;
function fitHeight() {
  gq.style.minHeight = '';
  heightLock = Math.max(heightLock, Math.ceil(gq.getBoundingClientRect().height));
  gq.style.minHeight = `${heightLock}px`;
}
addEventListener('resize', () => {
  heightLock = 0;
  requestAnimationFrame(() => { fitChoices(); fitHeight(); });
});
// 网页字体没到的时候字比后来的窄，量出来的「放得下」不作数：字体到了把这一题重画一遍
if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { fitChoices(); fitHeight(); })));
function pick(i) {
  if (G.screen !== 'play' || busy) return;
  const it = cur();
  const btn = actionsEl.querySelector(`[data-opt="${i}"]`);
  if (i === it.ok) {
    btn.classList.add('is-ok');
    return right(`对了。${it.note}`, btn);
  }
  S.tried.add(i);
  btn.classList.add('is-bad');
  miss(it.opts[i].why);
  if (G.reveal) actionsEl.querySelector(`[data-opt="${it.ok}"]`)?.classList.add('is-reveal');
}

function render() {
  renderPick();
}

// ---------- 上头：关、进度、分数 ----------

function renderTop() {
  const playing = G.screen === 'play' || G.screen === 'break';
  roundsEl.innerHTML = ROUNDS.map((r, i) => {
    const now = playing && i === G.round;
    const done = G.screen === 'end' || (playing && i < G.round);
    return `<span class="gq-round${now ? ' is-now' : ''}${done ? ' is-done' : ''}">${i + 1}<span class="gq-round-name"> ${r.name}</span></span>`;
  }).join('');
  const items = ROUNDS[G.round].items;
  dotsEl.innerHTML =
    playing && items.length
      ? items
          .map((_, i) => {
            const m = G.marks[G.round][i];
            return `<span class="gq-dot${m === 100 ? ' is-full' : m ? ' is-part' : i === G.idx && G.screen === 'play' ? ' is-now' : ''}"></span>`;
          })
          .join('')
      : '';
  scoreEl.innerHTML = `得分 <b>${G.score}</b>`;
}

// ---------- 开始、过关心、成绩单 ----------

function showModal(html) {
  cardEl.innerHTML = rs(html);
  modalEl.hidden = false;
}
function hideModal() {
  modalEl.hidden = true;
}
function showStart() {
  G.screen = 'start';
  flushWait();
  busy = false;
  renderTop();
  askEl.textContent = '';
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  board.innerHTML = '';
  actionsEl.innerHTML = '';
  showModal(`
    <h1>三角形闯关</h1>
    <p class="gq-lead">三关，看看这节课学得怎么样。</p>
    <ol class="gq-intro">${ROUNDS.map((r) => `<li><b>${r.name}</b><span>${r.blurb}</span></li>`).join('')}</ol>
    <p class="gq-rule">每题 100 分，答错一次扣 40。错两次，答案会亮出来。</p>
    <div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="start">开始</button></div>`);
}
function showBreak() {
  G.screen = 'break';
  sfx('round');
  renderTop();
  const max = 100 * ROUNDS[G.round].items.length;
  const nextRound = ROUNDS[G.round + 1];
  showModal(`<h2>第 ${G.round + 1} 关完成</h2><p class="gq-points"><b>${G.rs[G.round]}</b> / ${max}</p><p class="gq-lead">下一关 ${nextRound.name}：${nextRound.blurb}</p><div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="go">下一关</button></div>`);
}
function showEnd() {
  G.screen = 'end';
  sfx('round');
  renderTop();
  const max = ROUNDS.reduce((s, r) => s + 100 * r.items.length, 0);
  // 答错过的题可能很多：这一块自己滚，标题、分数和「再玩一次」始终看得见
  const log = G.log.length
    ? `<div class="gq-scroll"><h3>这一局答错过的题</h3><ul class="gq-log">${G.log.map((l) => `<li><b>${l.title}</b><span>${l.note}</span></li>`).join('')}</ul></div>`
    : '<p class="gq-lead">全部一次答对。</p>';
  showModal(`<h2>成绩单</h2><p class="gq-total"><b>${G.score}</b> / ${max}</p><ul class="gq-sum">${ROUNDS.map((r, i) => `<li><span>${r.name}</span><b>${G.rs[i]} / ${100 * r.items.length}</b></li>`).join('')}</ul>${log}<div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="again">再玩一次</button></div>`);
}
function askRestart() {
  // 还没开始得分就不用问
  if (G.screen !== 'play' || (G.round === 0 && G.idx === 0 && G.miss === 0 && G.score === 0)) return startGame();
  flushWait();
  showModal(`<h2>重新开始？</h2><p class="gq-lead">这一局的分数会清零。</p><div class="gq-cta"><button type="button" class="pg-button pg-button--ghost gq-lg" data-act="no">继续玩</button><button type="button" class="pg-button gq-lg" data-act="yes">重新开始</button></div>`);
}
function resume() {
  hideModal();
  // 问「重新开始」的那一下把答对后的停顿取消了：接着玩就得把停顿接回来，不然会停在答过的那一题
  if (busy) wait(next, 600);
}

// ---------- 事件 ----------

actionsEl.addEventListener('click', (e) => {
  audioStart();
  const opt = e.target.closest('[data-opt]');
  if (opt) return pick(Number(opt.dataset.opt));
});
cardEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  audioStart();
  const act = b.dataset.act;
  if (act === 'go') return go();
  if (act === 'no') return resume();
  if (act === 'start' || act === 'again' || act === 'yes') return startGame();
});
$('#restart').addEventListener('click', () => {
  audioStart();
  askRestart();
});
// 答对以后停着的时候，点一下画面直接出下一题；卡片和按钮上的点击不算
gq.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('button, input')) skip();
}, true);
soundEl.addEventListener('click', () => {
  soundOn = !soundOn;
  audioStart();
  soundEl.textContent = soundOn ? '音效：开' : '音效：关';
  soundEl.setAttribute('aria-pressed', String(soundOn));
});

// ---------- 声音：几个音，教室里听得出来对错就行 ----------

let ac = null, soundOn = true;
function audioStart() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ac = null;
    }
  }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
function beep(freq, at, dur, type = 'sine', gain = 0.12) {
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
function sfx(name) {
  if (!soundOn || !ac || ac.state !== 'running') return;
  if (name === 'ok') {
    beep(660, 0, 0.14);
    beep(880, 0.09, 0.2);
  } else if (name === 'bad') beep(170, 0, 0.22, 'triangle', 0.2);
  else if (name === 'round') [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.11, 0.24, 'sine', 0.1));
}

// ---------- 启动 ----------

watchTheme(() => {});
applyTheme(readTheme());
showStart();

// ---------- 截图摆位 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, LISTS, cur, startGame, go, pick, askRestart,
    busy: () => busy,
    state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.innerHTML }),
  };
  if (Q.has('pv')) {
    startGame();
    G.round = Math.max(0, Math.min(2, Number(Q.get('round')) || 0));
    G.idx = Number(Q.get('i')) || 0;
    loadItem();
    const it = cur();
    const wrongOpt = () => it.opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
    if (Q.has('brk')) showBreak();
    else if (Q.has('end')) {
      Object.assign(G, { score: 1840, rs: [680, 680, 480] });
      G.log = [{ title: ANG[0].title, note: ANG[0].note }, { title: SIDE[1].title, note: SIDE[1].note }, { title: NAM[0].title, note: NAM[0].note }];
      showEnd();
    } else if (Q.has('miss')) pick(wrongOpt()[0]);
    else if (Q.has('reveal')) {
      pick(wrongOpt()[0]);
      pick(wrongOpt()[1 % wrongOpt().length]);
    } else if (Q.has('ok')) pick(it.ok);
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  /** 题干、题图没被盖住：台面最下面一块的底边在答案卡片的顶边之上，最上面一块的顶边在顶栏的底边之下。
   *  2026-12-30 七下 2.4 的线上截图才看出题干折行时被卡片盖住（小件写死 40rem 高），以前的检查只量横向 */
  const coveredAll = [];
  const seeQ = () => {
    const kids = [...board.children].filter((k) => k.getBoundingClientRect().height > 0);
    if (!kids.length) return;
    const bar = document.querySelector('.gq-bar').getBoundingClientRect();
    const c = (actionsEl.querySelector('.gq-choices') || actionsEl).getBoundingClientRect();
    const under = c.top - Math.max(...kids.map((k) => k.getBoundingClientRect().bottom));
    const over = Math.min(...kids.map((k) => k.getBoundingClientRect().top)) - bar.bottom;
    if (under < -0.5 || over < -0.5) coveredAll.push(`${String(cur().q ?? '').slice(0, 14)}：题干压进卡片 ${(-under).toFixed(0)} 像素${over < 0 ? `，题图顶出顶栏 ${(-over).toFixed(0)} 像素` : ''}`);
  };
  // 台面上和下头所有能按的按钮（看不见的不算）
  const liveButtons = () => [...gq.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  const buttonHeights = () => Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height));
  // 按钮里的字有没有伸出按钮（被裁掉）：量文字实际铺开的宽度，不是它被压扁以后的宽度
  const clipped = () =>
    liveButtons()
      .map((b) => {
        const cs = getComputedStyle(b);
        const avail = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const rg = document.createRange();
        rg.selectNodeContents(b);
        const r = rg.getBoundingClientRect();
        return { t: b.textContent.slice(0, 16), bad: r.width > avail + 1 };
      })
      .filter((x) => x.bad)
      .map((x) => x.t);
  const text = () => sayEl.textContent;
  /** 题干（不断开的空格换回普通空格再比） */
  const expText = () => board.querySelector('.gq-exp')?.textContent.replace(/\u00a0/g, ' ');
  const wrongs = () => cur().opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
  const cardsOf = (it) => [it.ok, ...it.bad.map((x) => x[0])];
  /** 卡片各不相同、错的都写了为什么、有讲解；讲解和按错的话都写成「∵ …，∴ …」 */
  const tidy = (it, k, n) => {
    const out = [];
    if (new Set(cardsOf(it)).size !== n || it.bad.length !== n - 1) out.push(`第 ${k + 1} 题的卡片有重复或者不是 ${n} 张`);
    if (it.bad.some((x) => x[1].length < 8) || !it.note) out.push(`第 ${k + 1} 题没写清为什么`);
    if (!/[∵]/.test(it.note) || !/[∴]/.test(it.note)) out.push(`第 ${k + 1} 题的讲解没写成「∵ …，∴ …」`);
    if (it.bad.some(([, why]) => !/[∵]/.test(why) || !/[∴]/.test(why))) out.push(`第 ${k + 1} 题按错时的话没写成「∵ …，∴ …」`);
    return out;
  };
  const num = (t) => Number(String(t).replace('°', ''));
  /** 图上标的度数：每个都等于按坐标量出来的那个顶点的角 */
  const labelsOk = (it, where) => {
    const out = [];
    const { pts, spec } = it.v;
    for (const g of spec.angs || []) {
      if (!/^\d+°$/.test(g.label)) continue;
      const real = angleAt(pts, g.a, g.o, g.b);
      if (Math.abs(real - num(g.label)) > 0.6) out.push(`第 ${where} 题：图上在 ${g.o} 处标 ${g.label}，按坐标量是 ${real.toFixed(1)}°`);
    }
    return out;
  };
  const PERP = (pts, a, o, b) => Math.abs(dot(sub(pts[a], pts[o]), sub(pts[b], pts[o]))) < 1e-6 * len(sub(pts[a], pts[o])) * len(sub(pts[b], pts[o]));

  // ---------- 题目本身：把答案重算一遍 ----------
  let bad = [];
  ANG.forEach((it, k) => {
    bad.push(...tidy(it, k, 4));
    bad.push(...labelsOk(it, k + 1));
    const v = it.v;
    if (!it.fig || !it.fig.includes('<svg class="gq-pf"')) bad.push(`第 ${k + 1} 题没有题图`);
    const askArc = (v.spec.angs || []).find((g) => g.label === '?');
    if (!askArc || askArc.o !== v.x && v.rule === 'third') bad.push(`第 ${k + 1} 题「?」没有标在要求的那个角上`);
    let want;
    if (v.rule === 'third') {
      want = 180 - v.given.reduce((s, [, d]) => s + d, 0);
      // 给出的度数和按坐标量的角一样；直角的两边垂直
      for (const [name, d] of v.given) if (Math.abs(angleAt(v.pts, ...INNER[name]) - d) > 0.6) bad.push(`第 ${k + 1} 题给的 ${V[name]} = ${d}°，图上按坐标量是 ${angleAt(v.pts, ...INNER[name]).toFixed(1)}°`);
      if (num(it.ok) !== want) bad.push(`第 ${k + 1} 题按内角和算该是 ${want}°，卡片写的是「${plain(it.ok)}」`);
      if (!it.note.includes(`${want}°`)) bad.push(`第 ${k + 1} 题的讲解里没有结果 ${want}°`);
    } else if (v.rule === 'height') {
      want = 90 - v.B;
      if (!PERP(v.pts, 'A', 'D', 'B') || Math.abs(angleAt(v.pts, 'B', 'A', 'D') - want) > 0.6 || !(v.spec.rights || []).includes('ADB')) bad.push(`第 ${k + 1} 题图上的 AD 不是 BC 边上的高，或者直角标记没画`);
      if (num(it.ok) !== want) bad.push(`第 ${k + 1} 题按互余算该是 ${want}°，卡片写的是「${plain(it.ok)}」`);
    } else {
      want = 180 - v.B - v.A / 2;
      const a1 = angleAt(v.pts, 'B', 'A', 'D'), a2 = angleAt(v.pts, 'D', 'A', 'C');
      if (Math.abs(a1 - a2) > 0.6 || Math.abs(a1 + a2 - v.A) > 0.6 || Math.abs(angleAt(v.pts, 'A', 'D', 'B') - want) > 0.6) bad.push(`第 ${k + 1} 题图上的 AD 没有平分 ∠BAC，或者 ∠ADB 按坐标量不是 ${want}°`);
      if (num(it.ok) !== want) bad.push(`第 ${k + 1} 题按 180° − ∠B − ∠BAC 的一半算该是 ${want}°，卡片写的是「${plain(it.ok)}」`);
    }
    if (it.bad.some(([h]) => num(h) === want)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
  });
  check('第一关八道题：按内角和 180°（直角三角形两锐角互余、角平分线、高）把答案重算一遍都和卡片一致，错卡片里没有对的；图上标的度数、「?」的位置和按坐标量的角一样', ANG.length === 8 && !bad.length, bad.join('；'));

  bad = [];
  const line = (t) => {
    const [a, b, c] = sorted(t);
    return `${a} + ${b} = ${a + b}`;
  };
  SIDE.forEach((it, k) => {
    bad.push(...tidy(it, k, 4));
    const v = it.v;
    if (v.rule === 'which') {
      if (v.list.filter(works).length !== 1 || !works(v.list[v.okIdx]) || plain(it.ok) !== triple(v.list[v.okIdx])) bad.push(`第 ${k + 1} 题能围成的不止一组，或者对的那张不是能围成的那组`);
      it.bad.forEach(([h], i) => {
        const t = v.list.find((x) => triple(x) === h);
        if (!t || works(t)) bad.push(`第 ${k + 1} 题的错卡片「${h}」其实能围成`);
        if (!it.bad[i][1].includes(line(t))) bad.push(`第 ${k + 1} 题按错「${h}」时说的和不是较短两根的和`);
      });
      if (!it.note.includes(line(v.list[v.okIdx]))) bad.push(`第 ${k + 1} 题的讲解里没有较短两根的和`);
    } else if (v.rule === 'pick') {
      if (v.opts.filter((x) => works([v.a, v.b, x])).length !== 1 || plain(it.ok) !== cm(v.opts[v.okIdx])) bad.push(`第 ${k + 1} 题能围成的第三根不止一根，或者对的那张不对`);
      it.bad.forEach(([h], i) => {
        const x = Number(h.replace(' cm', ''));
        if (works([v.a, v.b, x])) bad.push(`第 ${k + 1} 题的错卡片「${h}」其实能围成`);
        if (!it.bad[i][1].includes(line([v.a, v.b, x]))) bad.push(`第 ${k + 1} 题按错「${h}」时说的和不对`);
      });
      if (!it.data || it.data[0][1] !== cm(v.a) || it.data[1][1] !== cm(v.b)) bad.push(`第 ${k + 1} 题台面上的木棒长度和题目的数对不上`);
    } else {
      const [a, b] = v.a < v.b ? [v.a, v.b] : [v.b, v.a];
      if (plain(it.ok) !== `${b - a} < x < ${a + b}`) bad.push(`第 ${k + 1} 题范围该是 ${b - a} < x < ${a + b}，卡片写的是「${plain(it.ok)}」`);
      if (it.bad.some(([h]) => h === plain(it.ok))) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
      // 范围对不对，拿整数试：范围里的每个整数都能围成，两边的整数都围不成
      const [lo, hi] = [b - a, a + b];
      if (lo + 1 >= hi) bad.push(`第 ${k + 1} 题的范围里没有整数`);
      for (let x = lo - 1; x <= hi + 1; x++) if (works([a, b, x]) !== (x > lo && x < hi)) bad.push(`第 ${k + 1} 题：第三根 ${x} cm ${works([a, b, x]) ? '能' : '不能'}围成，和范围 ${lo} < x < ${hi} 对不上`);
      if (!it.note.includes(`${lo} < x < ${hi}`)) bad.push(`第 ${k + 1} 题的讲解里没有范围`);
    }
  });
  check('第二关八道题：每组木棒按「较短两根的和大于最长的一根」重算，能围成的只有一组或者一根；范围里的整数都能围成、两边的都围不成；台面上的木棒长度和题目一致', SIDE.length === 8 && !bad.length, bad.join('；'));

  bad = [];
  NAM.forEach((it, k) => {
    bad.push(...tidy(it, k, 3));
    bad.push(...labelsOk(it, k + 1));
    const v = it.v;
    if (v.rule === 'class') {
      if (it.ok !== kindOf(v.angles)) bad.push(`第 ${k + 1} 题按最大的角判该是「${kindOf(v.angles)}」，卡片写的是「${it.ok}」`);
      for (const [name, d] of Object.entries(v.angles)) if (Math.abs(angleAt(v.pts, ...INNER[name]) - d) > 0.6) bad.push(`第 ${k + 1} 题的 ${name} 角写的是 ${d}°，图上按坐标量是 ${angleAt(v.pts, ...INNER[name]).toFixed(1)}°`);
      if (Math.abs(Object.values(v.angles).reduce((s, d) => s + d, 0) - 180) > 0.01) bad.push(`第 ${k + 1} 题三个角加起来不是 180°`);
      const right = Object.keys(v.angles).find((n) => v.angles[n] === 90);
      if (right ? !(v.spec.rights || []).includes(INNER[right].join('')) : (v.spec.rights || []).length) bad.push(`第 ${k + 1} 题的直角标记画得不对`);
    } else if (v.kind === 'h') {
      if (!PERP(v.pts, 'A', 'D', 'B') || !(v.spec.rights || []).includes('ADB')) bad.push(`第 ${k + 1} 题图上的 AD 不是高`);
      if (it.ok !== '高') bad.push(`第 ${k + 1} 题对的那张该是「高」`);
    } else if (v.kind === 'm') {
      const d1 = len(sub(v.pts.B, v.pts.D)), d2 = len(sub(v.pts.C, v.pts.D));
      if (Math.abs(d1 - d2) > 1e-6 || Math.abs(angleAt(v.pts, 'B', 'D', 'C') - 180) > 1e-6 || !((v.spec.ticks || []).includes('BD') && (v.spec.ticks || []).includes('DC'))) bad.push(`第 ${k + 1} 题图上的 AD 不是中线，或者等长记号没画`);
      if (it.ok !== '中线') bad.push(`第 ${k + 1} 题对的那张该是「中线」`);
    } else if (v.kind === 'b') {
      const a1 = angleAt(v.pts, 'B', 'A', 'D'), a2 = angleAt(v.pts, 'D', 'A', 'C');
      if (Math.abs(a1 - a2) > 0.6 || !((v.spec.angs || []).some((g) => g.label === '1') && (v.spec.angs || []).some((g) => g.label === '2'))) bad.push(`第 ${k + 1} 题图上的 AD 没有平分 ∠BAC，或者 ∠1、∠2 没标`);
      if (it.ok !== '角平分线') bad.push(`第 ${k + 1} 题对的那张该是「角平分线」`);
    } else {
      // 钝角三角形里从 C 到 AB 延长线的高 CE
      const t = tri(40, 115, 25);
      if (!PERP(v.pts, 'C', 'E', 'A') || !PERP(v.pts, 'C', 'E', 'B')) bad.push(`第 ${k + 1} 题图上的 CE 不和 AB 垂直`);
      // E 在 AB 的延长线上：B 在 A 和 E 之间
      const AB = sub(v.pts.B, v.pts.A), BE = sub(v.pts.E, v.pts.B);
      if (!(dot(AB, BE) > 0 && Math.abs(AB[0] * BE[1] - AB[1] * BE[0]) < 1e-6)) bad.push(`第 ${k + 1} 题垂足 E 不在 AB 的延长线上`);
      if (it.ok !== '高') bad.push(`第 ${k + 1} 题对的那张该是「高」`);
      if (angleAt(v.pts, 'A', 'B', 'C') < 90) bad.push(`第 ${k + 1} 题的三角形在 B 处不是钝角`);
    }
    if (it.bad.some(([h]) => h === it.ok)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
  });
  check('第三关八道题：按角的大小重判每一类，按坐标量图上的线段是不是高、中线、角平分线，都和卡片一致；图上标的度数和按坐标量的角一样', NAM.length === 8 && !bad.length, bad.join('；'));

  // ---------- 二十四道题挨个量一遍 ----------
  // 字没伸出按钮、卡片没超出行、下头没有挤出台面。除了现在的窗口，再按课页里嵌进来的大小量一遍（宽 720、根字号 15 像素、高 40rem）
  const fitAll = (embed) => {
    const root = document.documentElement, prev = [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock];
    if (embed) {
      // 窗口比 720 宽就当嵌在 720 的课页栏里；窗口本身窄（手机宽）就按窗口宽。
      // 一局里只长不缩的那个最小高度也要从头量：不清掉的话台面还是全屏那么高，纵向什么都量不出来
      heightLock = 0;
      Object.assign(gq.style, { width: window.innerWidth >= 720 ? '720px' : '', margin: '0 auto', height: '40rem', minHeight: '' });
      root.style.fontSize = '15px';
    }
    const bad = [];
    G.screen = 'play';
    ROUNDS.forEach((r, ri) =>
      r.items.forEach((_, k) => {
        G.round = ri;
        G.idx = k;
        loadItem();
        const row = actionsEl.querySelector('.gq-choices');
        if (row && row.scrollWidth > row.clientWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题的卡片超出一行`);
        if (gq.scrollHeight > gq.clientHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题挤出了台面`);
        clipped().forEach((t) => bad.push(`第 ${ri + 1} 关第 ${k + 1} 题「${t}」伸出按钮`));
        // 答错以后的话（最长）也要放得下
        pick(wrongs()[0]);
        if (gq.scrollHeight > gq.clientHeight + 1 || sayEl.scrollWidth > sayEl.clientWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题答错的话挤出了台面`);
        // 图上的每个字都在图里，没被裁掉
        const svg = board.querySelector('.gq-pf');
        if (svg) {
          const vb = svg.viewBox.baseVal;
          [...svg.querySelectorAll('text')].forEach((t) => {
            const b = t.getBBox();
            if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题图上的「${t.textContent}」伸出图`);
          });
          // 图上的字两两不叠
          const ts = [...svg.querySelectorAll('text')];
          for (let i = 0; i < ts.length; i++)
            for (let j = i + 1; j < ts.length; j++) {
              const r = ts[i].getBBox(), s = ts[j].getBBox();
              if (r.x < s.x + s.width && s.x < r.x + r.width && r.y < s.y + s.height && s.y < r.y + r.height) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题图上的「${ts[i].textContent}」和「${ts[j].textContent}」叠在一起`);
            }
        }
      })
    );
    [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock] = prev;
    return bad;
  };
  startGame(); // 题目的卡片洗好位置才量得了
  hideModal();
  const here = fitAll(false);
  heightLock = 0; // 全屏那一遍量出的最小高度不带进嵌入的那一遍
  const embed = fitAll(true);
  check('现在的窗口下，二十四道题的卡片、图和答错以后的话都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是一张图和一句话，下面四张卡片是四个度数', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-fig svg.gq-pf') && expText() === ANG[0].q && !board.querySelector('.gq-data') && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '看图，求出这个角。' && !actionsEl.querySelector('.gq-choices').classList.contains('is-text'), board.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张是 50°', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '50°', it.opts.map((o) => plain(o.html)).join(' '));
  check('图上标着 70°、60° 和「?」，没有把答案写在图上', (({ pts, spec }) => { const labs = spec.angs.map((g) => g.label); return labs.join() === '70°,60°,?' && Math.abs(angleAt(pts, ...INNER.C) - 50) < 0.6; })(it.v) && !it.fig.includes('50°'), it.v.spec.angs.map((g) => g.label).join(','));
  check('真实指针：卡片没有被别的东西盖住', liveButtons().filter((b) => b.classList.contains('gq-opt')).every((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.gq-opt') === b; }));
  const wrong1 = wrongs()[0];
  pick(wrong1);
  check('点错一张：记一次错，说出为什么不对，卡片留下记号', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && text() === plain(it.opts[wrong1].why) && text().includes('∵') && text().includes('∴') && actionsEl.querySelector(`[data-opt="${wrong1}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分，换下一题', G.score === 60 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'), text());
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  // 直角三角形那一题：图上画着直角标记
  G.idx = 2;
  loadItem();
  it = cur();
  check('第三题是直角三角形：图上画着直角标记，对的那张是 55°', it.v.rule === 'third' && it.v.given.some(([n, d]) => d === 90) && it.v.spec.rights?.join() === 'ACB' && plain(it.opts[it.ok].html) === '55°' && it.fig.includes('class="sa"') && !it.fig.includes('90°'), it.v.spec.rights?.join());
  seeQ();
  pick(it.ok);
  for (let i = 3; i < ANG.length; i++) { G.idx = i; loadItem(); seeQ(); pick(cur().ok); }
  check('第一关走完：680 分，出过关心', G.score === 680 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是一句话（没有图），下面四张卡片是四组木棒', G.round === 1 && !board.querySelector('.gq-fig') && expText() === SIDE[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '想一想，三根能不能围成三角形。' && actionsEl.querySelector('.gq-choices').classList.contains('is-text'), board.textContent);
  check('四张卡片各不相同，对的那张是 3 cm、4 cm、5 cm', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '3 cm、4 cm、5 cm', it.opts.map((o) => plain(o.html)).join(' | '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === plain(it.opts[wrong2].why), text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 740 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 760 && G.idx === 2, String(G.score));
  // 第三题：台面上摆着两根木棒的长度
  it = cur();
  check('第三题台面上是三条数据：5 cm、8 cm 和「?」，对的那张是 6 cm', board.querySelector('.gq-data')?.textContent === '第一根木棒5 cm第二根木棒8 cm第三根木棒?' && plain(it.opts[it.ok].html) === '6 cm', board.querySelector('.gq-data')?.textContent);
  for (let i = 2; i < SIDE.length; i++) { G.idx = i; loadItem(); seeQ(); pick(cur().ok); }
  check('第二关走完：1360 分，出过关心', G.score === 1360 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上是图和一句话，下面三张卡片是三种三角形', G.round === 2 && board.querySelector('.gq-fig svg.gq-pf') && expText() === NAM[0].q && actionsEl.querySelectorAll('.gq-opt').length === 3 && actionsEl.querySelector('.gq-choices').classList.contains('is-trio') && askEl.textContent === '看图，认一认。' && plain(it.opts[it.ok].html) === '直角三角形', it.opts.map((o) => o.html).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrongA = wrongs()[0];
  pick(wrongA);
  check('点错一张：记一次错，说出错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && actionsEl.querySelector(`[data-opt="${wrongA}"]`).classList.contains('is-bad') && text().includes('90°'), text());
  pick(it.ok);
  check('再点对：得 60 分', G.score === 1420 && G.idx === 1, String(G.score));
  it = cur();
  // 这一关只有两张错卡片
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 1440 && G.idx === 2, String(G.score));
  seeQ();
  pick(cur().ok);
  G.idx = 3;
  loadItem();
  seeQ();
  pick(cur().ok);
  // 认三条线的题：图上的记号
  G.idx = 4;
  loadItem();
  it = cur();
  check('第五题图上画着直角标记，问的是 AD 是什么线', it.fig.includes('class="sa"') && expText().startsWith('如图，AD ⊥ BC') && plain(it.opts[it.ok].html) === '高', expText());
  seeQ();
  pick(it.ok);
  G.idx = 5;
  loadItem();
  it = cur();
  check('第六题图上画着等长记号 BD、DC', (it.v.spec.ticks || []).join() === 'BD,DC' && it.fig.includes('class="sa"') && plain(it.opts[it.ok].html) === '中线', (it.v.spec.ticks || []).join());
  seeQ();
  pick(it.ok);
  G.idx = 6;
  loadItem();
  it = cur();
  check('第七题图上标着 ∠1、∠2', (it.v.spec.angs || []).map((g) => g.label).join() === '1,2' && plain(it.opts[it.ok].html) === '角平分线', (it.v.spec.angs || []).map((g) => g.label).join());
  seeQ();
  pick(it.ok);
  for (let i = 7; i < NAM.length; i++) { G.idx = i; loadItem(); seeQ(); pick(cur().ok); }
  check('第三关走完：2040 分，出成绩单', G.score === 2040 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('2040') && cardEl.textContent.includes('/ 2400') && G.rs.join() === '680,680,680', G.rs.join());
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === SIDE[0].title && G.log[4].title === NAM[0].title, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? SIDE[i % 8].title : NAM[i % 8].title, note: i % 2 ? SIDE[i % 8].note : NAM[i % 8].note }));
  showEnd();
  const prevH = [gq.style.height, gq.style.minHeight, heightLock];
  heightLock = 0;
  Object.assign(gq.style, { height: '40rem', minHeight: '' });
  const mr = gq.getBoundingClientRect(), cr = cardEl.getBoundingClientRect();
  const sc = cardEl.querySelector('.gq-scroll');
  const cta = cardEl.querySelector('.gq-cta').getBoundingClientRect();
  const cardIn = cr.top >= mr.top - 1 && cr.bottom <= mr.bottom + 1 && sc.scrollHeight > sc.clientHeight + 1;
  const ctaIn = cta.bottom <= cr.bottom + 1 && cta.top >= cr.top;
  check('答错的题很多时，成绩单在台面里，只有答错的题那一块滚，「再玩一次」不用滚就看得见', cardIn && ctaIn, `${Math.round(cr.top - mr.top)} / ${Math.round(mr.bottom - cr.bottom)} / 题滚 ${sc.scrollHeight - sc.clientHeight} / 按钮 ${Math.round(cr.bottom - cta.bottom)}`);
  [gq.style.height, gq.style.minHeight, heightLock] = prevH;
  check('按钮都不小于 44 像素高', minH >= 44, String(minH));
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  startGame();
  // 自测是全屏打开的（台面高 100vh），嵌在课页里时小件最矮只有 40rem，题干折行时才会被盖住：下面按嵌入模式量一遍，量完换回去
  const mode0 = document.documentElement.dataset.mode;
  document.documentElement.dataset.mode = 'embed';
  heightLock = 0; fitHeight();
  // 每一道题都量一遍；顺手记下每题的高度：嵌入模式下一局里高度只长不缩
  const hs = [];
  ROUNDS.forEach((r, ri) =>
    r.items.forEach((_, k) => {
      G.round = ri;
      G.idx = k;
      loadItem();
      seeQ();
      hs.push(gq.getBoundingClientRect().height);
    })
  );
  check('每一题的题干都在答案卡片之上、题图在顶栏之下（按嵌入模式量的）', coveredAll.length === 0, coveredAll.slice(0, 4));
  check('嵌入模式下一局里高度只长不缩', hs.every((h, i) => i === 0 || h >= hs[i - 1] - 1), hs.map((h) => Math.round(h)).join(','));
  document.documentElement.dataset.mode = mode0;
  heightLock = 0; fitHeight();
  return { checks };
});
