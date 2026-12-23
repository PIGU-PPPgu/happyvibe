// 幂的乘除 · 开场讲解：分镜。
// 每一场的 update(t) 只看 t（这一场开始后的秒数）摆画面，不从上一格积累。
// 配音每句多长在 timing.json 里；改了讲解词要重出配音，画面会跟着新长度重排。
// 画面和课页里的小件一个样子：因数是方片（因数条），乘方排成方阵（方阵），
// 相除是上下配对消掉，小数点在数字格之间搬家（小数点搬家）。
import { start, el, put, anim, pop, seg, easeOut, easeInOut, backOut, Leader } from '../_shared/lib.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const MINUS = '−';
/** b 的 e 次幂 */
const pw = (b, e) => `${b}<sup>${e}</sup>`;

/** t0 起 d 秒从 0 到 1（进场进度） */
const seen = (t, t0, d = 0.45) => seg(t, t0, t0 + d);
/** 进度变成深浅：t0 起亮起来（或反过来暗下去） */
const rise = (t, t0, d = 0.45) => easeOut(seg(t, t0, t0 + d));
/** 换位置：两头都稳 */
const move = (t, t0, d) => easeInOut(seg(t, t0, t0 + d));

/** 一个定位好的层，先藏着。html 里可以带 <sup> */
function node(parent, cls, html, x, y, ax = 0, ay = 0) {
  const n = el(parent, 'div', `t ${cls}`);
  n.innerHTML = html;
  put(n, x, y, ax, ay);
  anim(n, { o: 0 });
  return n;
}
/** 浮上来进场：p 是进场进度，o 是进场以后的深浅（压暗、退场时小于 1） */
function show(n, p, o = 1, { dy = 16, from = 0.72 } = {}) {
  pop(n, Math.max(0, Math.min(1, p)), { dy, from, o });
}
/** 这一层在画框里的位置（量的是这一刻的位置，跟着它的进出场和挪动走） */
function rectOf(n) {
  const f = document.getElementById('frame').getBoundingClientRect();
  const r = n.getBoundingClientRect();
  const x = r.left - f.left;
  const y = r.top - f.top;
  return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
}
/** 引线跟着标签一起亮 */
function lead(ld, o, x1, y1, x2, y2) {
  ld.set(o > 0.02, x1, y1, x2, y2);
  ld.line.style.opacity = ld.dot.style.opacity = o;
}
/** 法则卡：左边是名字，右边是式子 */
const card = (root, words, formula, x, y) => node(root, 'rule-card', `<span class="k">${words}</span><span class="v">${formula}</span>`, x, y, 0.5, 0.5);
/** 一排（或一列）下面的金色大括号 */
function brace(root, x0, y, w, label) {
  const n = node(root, 'br', `<i></i><span>${label}</span>`, x0, y);
  n.style.width = `${w}px`;
  return n;
}
/** 说到这一下轻轻跳一下 */
const bump = (t, t0, amount = 0.05, d = 0.5) => 1 + amount * Math.sin(Math.PI * seg(t, t0, t0 + d));

// ---------- 片头 ----------

const title = {
  id: 'title',
  make({ root }) {
    const sup = node(root, 'sup', '北师大版 · 七年级下册 · 第一章 整式的乘除', W / 2, 190, 0.5, 0.5);
    const h1 = node(root, 'title', '<b>1.1</b><span>幂的乘除</span>', W / 2, 306, 0.5, 0.5);
    const rules = [
      `${pw('a', 'm')} · ${pw('a', 'n')} = ${pw('a', 'm+n')}`,
      `(a<sup>m</sup>)<sup>n</sup> = ${pw('a', 'mn')}`,
      `(ab)<sup>n</sup> = ${pw('a', 'n')}${pw('b', 'n')}`,
      `${pw('a', 'm')} ÷ ${pw('a', 'n')} = ${pw('a', 'm−n')}`,
    ];
    const chips = rules.map((r, i) => node(root, 'chip fm', r, 232 + i * 270, 500, 0.5, 0.5));
    return {
      update(t) {
        pop(sup, seg(t, 0.1, 0.7));
        pop(h1, seg(t, 0.3, 0.95), { dy: 26 });
        chips.forEach((n, i) => pop(n, seg(t, 0.9 + i * 0.14, 1.45 + i * 0.14), { dy: 16 }));
        return '';
      },
    };
  },
};

// ---------- 第 1 场 乘方的意义 ----------

const key = {
  id: 'key',
  make({ root, svg, at, span }) {
    const t0 = span('l01')[0];
    const tP = at('l01', '2 的 3 次幂');
    const t1 = at('l01', '3 个 2 相乘');
    const tE = at('l02', '指数');
    const tB = at('l02', '底数');
    const tK = at('l03', '指数，记');
    const chips = [0, 1, 2].map((i) => node(root, 'fc b', '2', 296 + i * 104, 270, 0.5, 0.5));
    const brace1 = brace(root, 252, 326, 296, '3 个 2');
    const eq = node(root, 'op', '=', 640, 270, 0.5, 0.5);
    eq.style.color = 'var(--muted)';
    const power = node(root, 'exp power', '<span class="pb">2</span><sup>3</sup>', 700, 270, 0, 0.5);
    const labE = node(root, 'lab', '<span class="chip">指数</span><span class="sub">记因数的个数</span>', 1000, 270, 0, 0.5);
    const labB = node(root, 'lab', '<span class="chip">底数</span><span class="sub">相乘的因数</span>', 600, 385, 0.5, 0);
    const hero = node(root, 'rule-card hero', '<span class="v">指数记的是因数的个数</span>', 640, 568, 0.5, 0.5);
    const ldE = new Leader(svg);
    const ldB = new Leader(svg);
    return {
      update(t) {
        // 那一句出来的时候，上面压暗
        const dim = 1 - 0.55 * rise(t, tK, 0.5);
        // 第一句「回头看乘方的意义」方片就出来；说到 2 的 3 次幂时写成幂；说到 3 个 2 相乘时括号出来
        chips.forEach((n, i) => {
          show(n, seen(t, t0 + 0.5 + i * 0.18), dim, { dy: 14, from: 0.6 });
          n.style.setProperty('--s', bump(t, t1, 0.08, 0.45) * (0.6 + 0.4 * backOut(seen(t, t0 + 0.5 + i * 0.18))));
        });
        show(eq, seen(t, tP), dim, { dy: 0 });
        show(power, seen(t, tP + 0.1), dim, { dy: 10, from: 0.8 });
        show(brace1, seen(t, t1), dim, { dy: 10 });
        const oE = dim * rise(t, tE);
        const oB = dim * rise(t, tB);
        show(labE, seen(t, tE), dim, { dy: 10 });
        show(labB, seen(t, tB), dim, { dy: 10 });
        // 引线的两头都量这一刻的位置
        const pe = rectOf(power.querySelector('sup'));
        const pb = rectOf(power.querySelector('.pb'));
        const lE = rectOf(labE);
        const lB = rectOf(labB);
        lead(ldE, oE, lE.x, lE.cy, pe.cx, pe.cy);
        lead(ldB, oB, lB.x + lB.w * 0.85, lB.y, pb.x + pb.w * 0.35, pb.y + pb.h);
        show(hero, seen(t, tK), 1, { dy: 18, from: 0.85 });
        hero.style.setProperty('--s', bump(t, at('l03', '都从它来')) * (0.85 + 0.15 * backOut(seen(t, tK))));
        return '乘方的意义';
      },
    };
  },
};

// ---------- 第 2 场 同底数幂相乘 ----------

const mul = {
  id: 'mul',
  make({ root, at, span }) {
    const tQ = span('l04')[0] + 0.5;
    const tQ2 = at('l04', '10 的 7 次幂');
    const t5a = at('l05', '前面');
    const t5b = at('l05', '后面');
    const t6 = at('l06', '接成一串');
    const t6b = at('l06', '一共');
    const t7 = at('l07', '所以');
    const t7b = at('l07', '同底数幂相乘');
    const t7c = at('l07', '指数相加');
    const t8 = at('l08', '换成字母');

    const top = node(root, 'exp', `${pw('10', 8)}<span class="opx"> × </span>${pw('10', 7)}`, 640, 178, 0.5, 0.5);
    top.style.fontSize = '76px';
    // 15 个方片排成一排：没接上时两串中间空一个乘号的位置
    const P = 64;
    const X0 = 189;
    const GAP = 44;
    const chips = Array.from({ length: 15 }, (_, i) => node(root, 'fc', '10', X0 + i * P + (i >= 8 ? GAP : 0), 300, 0.5, 0.5));
    const times = node(root, 'op', '×', X0 + 7.5 * P + GAP / 2, 300, 0.5, 0.5);
    const brA = brace(root, X0 - 33, 342, 7 * P + 66, '8 个 10');
    const brB = brace(root, X0 + 8 * P + GAP - 33, 342, 6 * P + 66, '7 个 10');
    const brAll = brace(root, X0 - 33, 342, 14 * P + 66, '15 个 10');
    const result = node(root, 'exp', `${pw('10', '8+7')} <span class="opx">=</span> <span class="hi">${pw('10', 15)}</span>`, 640, 445, 0.5, 0.5);
    result.style.fontSize = '84px';
    const line = node(root, 'exp', `${pw('10', 8)} · ${pw('10', 7)} <span class="opx">=</span> ${pw('10', '8+7')} <span class="opx">=</span> <span class="hi">${pw('10', 15)}</span>`, 640, 300, 0.5, 0.5);
    line.style.fontSize = '84px';
    const rule = card(root, '同底数幂相乘', `${pw('a', 'm')} · ${pw('a', 'n')} = ${pw('a', 'm+n')}`, 640, 430);
    const tag = node(root, 'tag', '底数不变，指数相加', 640, 520, 0.5, 0.5);
    return {
      update(t) {
        const join = move(t, t6, 0.6);
        const gone = 1 - rise(t, t7b, 0.4); // 法则卡出来时，上面的退场
        show(top, seen(t, tQ), gone, { dy: 10 });
        top.style.setProperty('--s', bump(t, at('l04', '10 的 8 次幂'), 0.04) * bump(t, tQ2, 0.04) * (0.72 + 0.28 * backOut(seen(t, tQ))));
        chips.forEach((n, i) => {
          put(n, X0 + i * P + (i >= 8 ? GAP * (1 - join) : 0), 300, 0.5, 0.5);
          const tin = i < 8 ? t5a + i * 0.09 : t5b + (i - 8) * 0.09;
          show(n, seen(t, tin, 0.35), (1 - 0.45 * rise(t, t7, 0.4)) * gone, { dy: 12, from: 0.6 });
        });
        show(times, seen(t, t5b, 0.3), (1 - join) * gone, { dy: 0 });
        show(brA, seen(t, at('l05', '8 个 10')), (1 - rise(t, t6, 0.3)) * gone, { dy: 10 });
        show(brB, seen(t, at('l05', '7 个 10')), (1 - rise(t, t6, 0.3)) * gone, { dy: 10 });
        show(brAll, seen(t, t6b), gone, { dy: 10 });
        show(result, seen(t, t7), gone, { dy: 14 });
        show(line, seen(t, t7b + 0.15), 1, { dy: 14 });
        show(rule, seen(t, t7b + 0.4), 1, { dy: 14, from: 0.85 });
        rule.style.setProperty('--s', bump(t, t8) * (0.85 + 0.15 * backOut(seen(t, t7b + 0.4))));
        show(tag, seen(t, t7c), 1, { dy: 10 });
        return '同底数幂相乘';
      },
    };
  },
};

// ---------- 第 3 场 幂的乘方 ----------

const pow = {
  id: 'pow',
  make({ root, at, span }) {
    const t9 = span('l09')[0] + 0.4;
    const t13t = at('l13', '幂的乘方');
    const t10a = at('l10', '整体');
    const t10b = at('l10', '3 个整体');
    const t11 = at('l11', '3 乘 2');
    const t11b = at('l11', '6 个 10');
    const t12 = at('l12', '所以');
    const t12b = at('l12', '幂的乘方');
    const t12c = at('l12', '指数相乘');
    const t13 = span('l13')[0];
    const t13a = at('l13', '接成一串');
    const t13b = at('l13', '排成方阵');

    const top = node(root, 'exp', `(10<sup>2</sup>)<sup>3</sup>`, 640, 178, 0.5, 0.5);
    top.style.fontSize = '76px';
    // 三个整体：每个框里两个 10
    const BX = [380, 640, 900];
    const BY = 300;
    const boxes = BX.map((x) => {
      const n = node(root, 'bx', '', x, BY, 0.5, 0.5);
      n.style.width = '200px';
      n.style.height = '120px';
      return n;
    });
    // 6 个方片：第 i 个整体里的第 j 个 10；排开以后是 3 排 2 列
    const AX = [470, 540];
    const AY = [260, 324, 388];
    const chips = [0, 1, 2].flatMap((i) => [0, 1].map((j) => node(root, 'fc', '10', BX[i] + (j ? 40 : -40), BY, 0.5, 0.5)));
    const brV = node(root, 'br v', '<i></i><span>3 个整体</span>', 584, 231);
    brV.style.height = '194px';
    const brH = brace(root, 437, 427, 136, '每个 2 个');
    const m1 = node(root, 'exp', '3 × 2', 760, 300, 0, 0.5);
    m1.style.fontSize = '96px';
    const m2 = node(root, 'exp hi', '= 6', 1040, 300, 0, 0.5);
    m2.style.fontSize = '96px';
    const cnt = node(root, 'label', '一共 6 个 10 相乘', 760, 398);
    const line = node(root, 'exp', `(10<sup>2</sup>)<sup>3</sup> <span class="opx">=</span> 10<sup>2×3</sup> <span class="opx">=</span> <span class="hi">10<sup>6</sup></span>`, 640, 300, 0.5, 0.5);
    line.style.fontSize = '84px';
    const rule = card(root, '幂的乘方', `(a<sup>m</sup>)<sup>n</sup> = ${pw('a', 'mn')}`, 640, 430);
    const tag = node(root, 'tag', '底数不变，指数相乘', 640, 520, 0.5, 0.5);

    // 对照：左边接成一串（前 3 个一色，后 4 个一色），右边排成方阵
    const sep = node(root, 'sep', '', 640, 190);
    sep.style.height = '310px';
    const LX = (i) => 350 + (i - 3) * 60;
    const left = {
      title: node(root, 'label', '同底数幂相乘', 350, 200, 0.5, 0.5),
      chips: Array.from({ length: 7 }, (_, i) => node(root, `fc s ${i < 3 ? 'tint-a' : 'tint-b'}`, '10', LX(i), 290, 0.5, 0.5)),
      brA: brace(root, LX(0) - 27, 322, 2 * 60 + 54, '3 个'),
      brB: brace(root, LX(4) - 27, 322, 3 * 60 + 54, '4 个'),
      sum: node(root, 'name', '接成一串：3 + 4 = 7 个', 350, 478, 0.5, 0.5),
    };
    const RX = (j) => 930 + (j - 1.5) * 58;
    const RY = [262, 316, 370];
    const right = {
      title: node(root, 'label', '幂的乘方', 930, 200, 0.5, 0.5),
      chips: RY.flatMap((y) => [0, 1, 2, 3].map((j) => node(root, 'fc s tint-a', '10', RX(j), y, 0.5, 0.5))),
      brV: node(root, 'br v', '<i></i><span>3 排</span>', RX(3) + 29, 239),
      brH: brace(root, RX(0) - 25, 396, 3 * 58 + 50, '每排 4 个'),
      sum: node(root, 'name', '排成方阵：3 × 4 = 12 个', 930, 478, 0.5, 0.5),
    };
    right.brV.style.height = '154px';

    return {
      update(t) {
        const toArr = move(t, t11, 0.7);
        const gone = 1 - rise(t, t12b, 0.4); // 法则卡出来时退场
        const all = 1 - rise(t, t13a - 0.35, 0.4); // 对照出来时全退
        show(top, seen(t, t9), gone * all, { dy: 10 });
        boxes.forEach((n, i) => show(n, seen(t, i ? t10b + (i - 1) * 0.15 : t10a), (1 - rise(t, t11, 0.3)) * gone * all, { dy: 10 }));
        chips.forEach((n, k) => {
          const i = k >> 1;
          const j = k & 1;
          const x0 = BX[i] + (j ? 40 : -40);
          const y0 = BY;
          put(n, x0 + (AX[j] - x0) * toArr, y0 + (AY[i] - y0) * toArr, 0.5, 0.5);
          const tin = i ? t10b + (i - 1) * 0.15 + j * 0.08 : t10a + j * 0.1;
          show(n, seen(t, tin, 0.35), (1 - 0.4 * rise(t, t12, 0.4)) * gone * all, { dy: 10, from: 0.6 });
        });
        show(brV, seen(t, t11 + 0.6), gone * all, { dy: 0 });
        show(brH, seen(t, t11 + 0.7), gone * all, { dy: 10 });
        show(m1, seen(t, t11 + 0.5), gone * all, { dy: 10 });
        show(m2, seen(t, t11b), gone * all, { dy: 10 });
        show(cnt, seen(t, t11b + 0.2), gone * all, { dy: 10 });
        show(line, seen(t, t12b + 0.15), all, { dy: 14 });
        show(rule, seen(t, t12b + 0.4), all, { dy: 14, from: 0.85 });
        show(tag, seen(t, t12c), all, { dy: 10 });
        // 对照
        show(sep, seen(t, t13a - 0.1), 1, { dy: 0 });
        show(left.title, seen(t, t13a - 0.05), 1, { dy: 10 });
        left.chips.forEach((n, i) => show(n, seen(t, t13a + 0.2 + i * 0.06, 0.3), 1, { dy: 10, from: 0.6 }));
        show(left.brA, seen(t, t13a + 0.7), 1, { dy: 8 });
        show(left.brB, seen(t, t13a + 0.9), 1, { dy: 8 });
        show(left.sum, seen(t, at('l13', '指数相加')), 1, { dy: 10 });
        show(right.title, seen(t, t13t), 1, { dy: 10 });
        right.chips.forEach((n, i) => show(n, seen(t, t13b + 0.2 + i * 0.04, 0.3), 1, { dy: 10, from: 0.6 }));
        show(right.brV, seen(t, t13b + 0.9), 1, { dy: 0 });
        show(right.brH, seen(t, t13b + 1.0), 1, { dy: 8 });
        show(right.sum, seen(t, at('l13', '指数相乘')), 1, { dy: 10 });
        return '幂的乘方';
      },
    };
  },
};

// ---------- 第 4 场 积的乘方 ----------

const prod = {
  id: 'prod',
  make({ root, at, span }) {
    const t14 = at('l14', '再平方');
    const t15a = at('l15', '2 个 2 乘 3');
    const t15b = at('l15', '交换顺序');
    const t16a = at('l16', '2 的平方');
    const t16b = at('l16', '3 的平方');
    const t16c = at('l16', '结果是');
    const t17a = at('l17', '也是 36');
    const t17b = at('l17', '积的乘方');
    const t17c = at('l17', '每个因数');

    const top = node(root, 'exp', `(2 <span class="opx">×</span> 3)<sup>2</sup>`, 640, 178, 0.5, 0.5);
    top.style.fontSize = '76px';
    const Y = 290;
    const G = [530, 750];
    const boxes = G.map((x) => {
      const n = node(root, 'bx', '', x, Y, 0.5, 0.5);
      n.style.width = '190px';
      n.style.height = '110px';
      return n;
    });
    const times = node(root, 'op', '×', 640, Y, 0.5, 0.5);
    // 四个方片：[原来在哪一组，是哪个数]
    const spec = [
      [0, '2'],
      [0, '3'],
      [1, '2'],
      [1, '3'],
    ];
    const chips = spec.map(([, d]) => node(root, `fc tint-${d === '2' ? 'a' : 'b'}`, d, 0, Y, 0.5, 0.5));
    /** 第 i 个方片的位置：换顺序以前每组里 2 在左、3 在右；换完 2 都到左边那组，3 都到右边那组 */
    const pos = (i, after) => {
      const [g, d] = spec[i];
      const gx = after ? G[d === '2' ? 0 : 1] : G[g];
      return gx + (after ? (g === 0 ? -38 : 38) : d === '2' ? -38 : 38);
    };
    const brA = brace(root, 459, 318, 150, '2 个 2');
    const brB = brace(root, 679, 318, 150, '2 个 3');
    const sqA = node(root, 'exp hi', `= ${pw('2', 2)}`, 530, 412, 0.5, 0.5);
    const sqB = node(root, 'exp hi', `= ${pw('3', 2)}`, 750, 412, 0.5, 0.5);
    sqA.style.fontSize = sqB.style.fontSize = '60px';
    const L1Y = 480;
    const L2Y = 556;
    const l1 = node(root, 'exp', `${pw('2', 2)} <span class="opx">×</span> ${pw('3', 2)} <span class="opx">=</span> 4 <span class="opx">×</span> 9 <span class="opx">=</span> <span class="hi">36</span>`, 640, L1Y, 0.5, 0.5);
    const l2 = node(root, 'exp', `(2 <span class="opx">×</span> 3)<sup>2</sup> <span class="opx">=</span> 6<sup>2</sup> <span class="opx">=</span> <span class="hi">36</span>`, 640, L2Y, 0.5, 0.5);
    l1.style.fontSize = l2.style.fontSize = '76px';
    const same = node(root, 'tag', '两种算法一样', 960, L2Y, 0, 0.5);
    const rule = card(root, '积的乘方', `(ab)<sup>n</sup> = ${pw('a', 'n')} · ${pw('b', 'n')}`, 640, 445);
    const tag = node(root, 'tag', '每个因数分别乘方', 640, 535, 0.5, 0.5);
    return {
      update(t) {
        const swap = move(t, t15b, 0.8);
        const up = move(t, t17b, 0.5); // 两条算式往上挪，给法则卡让位
        const gone = 1 - rise(t, t17b, 0.4);
        show(top, seen(t, span('l14')[0] + 0.5), gone, { dy: 10 });
        boxes.forEach((n, i) => show(n, seen(t, t15a + i * 0.12), gone, { dy: 10 }));
        show(times, seen(t, t15a + 0.1, 0.3), (1 - 0.7 * Math.sin(Math.PI * swap)) * gone, { dy: 0 });
        chips.forEach((n, i) => {
          const x = pos(i, false) + (pos(i, true) - pos(i, false)) * swap;
          // 换位置的两个一上一下绕开，别叠在一起
          const arc = (i === 2 ? 72 : i === 1 ? -72 : 0) * Math.sin(Math.PI * swap);
          put(n, x, Y + arc, 0.5, 0.5);
          show(n, seen(t, t15a + i * 0.07, 0.35), (1 - 0.4 * rise(t, t16c, 0.4)) * gone, { dy: 10, from: 0.6 });
        });
        show(brA, seen(t, t16a), gone, { dy: 8 });
        show(sqA, seen(t, t16a + 0.25), gone, { dy: 10 });
        show(brB, seen(t, t16b), gone, { dy: 8 });
        show(sqB, seen(t, t16b + 0.25), gone, { dy: 10 });
        put(l1, 640, L1Y - 205 * up, 0.5, 0.5);
        show(l1, seen(t, t16c), 1, { dy: 14 });
        put(l2, 640, L2Y - 204 * up, 0.5, 0.5);
        show(l2, seen(t, t17a), 1, { dy: 14 });
        put(same, 960, L2Y - 204 * up, 0, 0.5);
        show(same, seen(t, t17a + 0.4), 1 - up, { dy: 0 });
        show(rule, seen(t, t17b + 0.3), 1, { dy: 14, from: 0.85 });
        show(tag, seen(t, t17c), 1, { dy: 10 });
        return '积的乘方';
      },
    };
  },
};

// ---------- 第 5 场 同底数幂相除 ----------

const div = {
  id: 'div',
  make({ root, fx, at, span }) {
    const t18 = span('l18')[0] + 0.4;
    const t19a = at('l19', '写成分数');
    const t19b = at('l19', '分子');
    const t19c = at('l19', '分母');
    const t20 = at('l20', '上下配对');
    const t20b = at('l20', '还剩');
    const t21 = at('l21', '所以');
    const t21b = at('l21', '同底数幂相除');
    const t21c = at('l21', '指数相减');

    const top = node(root, 'exp', `${pw('10', 12)} <span class="opx">÷</span> ${pw('10', 9)}`, 640, 178, 0.5, 0.5);
    top.style.fontSize = '76px';
    const P = 60;
    const X = (i) => 230 + i * P;
    const YT = 250;
    const YB = 350;
    const up = Array.from({ length: 12 }, (_, i) => node(root, 'fc', '10', X(i), YT, 0.5, 0.5));
    const dn = Array.from({ length: 9 }, (_, i) => node(root, 'fc', '10', X(i), YB, 0.5, 0.5));
    const bar = node(root, 'fbar', '', X(0) - 32, 298);
    bar.style.width = `${11 * P + 64}px`;
    const labU = node(root, 'side', '分子：12 个 10', X(11) + 50, YT, 0, 0.5);
    const labD = node(root, 'side', '分母：9 个 10', X(11) + 50, YB, 0, 0.5);
    const left = node(root, 'label', '还剩 3 个 10', (X(9) + X(11)) / 2, 188, 0.5, 0.5);
    const line = node(root, 'exp', `${pw('10', 12)} <span class="opx">÷</span> ${pw('10', 9)} <span class="opx">=</span> ${pw('10', '12−9')} <span class="opx">=</span> <span class="hi">${pw('10', 3)} = 1000</span>`, 640, 300, 0.5, 0.5);
    line.style.fontSize = '72px';
    const rule = card(root, '同底数幂相除', `${pw('a', 'm')} ÷ ${pw('a', 'n')} = ${pw('a', 'm−n')}`, 640, 430);
    const tag = node(root, 'tag', '底数不变，指数相减', 640, 520, 0.5, 0.5);
    return {
      update(t) {
        const gone = 1 - rise(t, t21b, 0.4);
        const dim = 1 - 0.4 * rise(t, t21, 0.4);
        show(top, seen(t, t18), 1 - rise(t, t19a, 0.4));
        show(bar, seen(t, t19a, 0.4), gone, { dy: 0 });
        up.forEach((n, i) => show(n, seen(t, t19b + i * 0.07, 0.3), dim * gone, { dy: 10, from: 0.6 }));
        dn.forEach((n, i) => show(n, seen(t, t19c + i * 0.07, 0.3), dim * gone, { dy: 10, from: 0.6 }));
        show(labU, seen(t, t19b + 0.9), gone, { dy: 0 });
        show(labD, seen(t, t19c + 0.7), gone, { dy: 0 });
        // 配对：一条虚线把上下两个 10 串起来，两个都划掉
        fx.lineWidth = 3;
        fx.setLineDash([7, 5]);
        fx.strokeStyle = '#e9b321';
        for (let k = 0; k < 9; k++) {
          const pk = seg(t, t20 + k * 0.12, t20 + k * 0.12 + 0.45);
          const out = pk > 0.55;
          up[k].classList.toggle('is-out', out);
          dn[k].classList.toggle('is-out', out);
          if (pk > 0 && gone > 0.01) {
            fx.globalAlpha = Math.min(1, pk * 2.5) * 0.95 * gone;
            fx.beginPath();
            fx.moveTo(X(k), YT - 22);
            fx.lineTo(X(k), YB + 22);
            fx.stroke();
          }
        }
        const hl = rise(t, t20b, 0.4);
        up.slice(9).forEach((n) => n.classList.toggle('is-hi', hl > 0.01));
        show(left, seen(t, t20b), gone, { dy: 10 });
        show(line, seen(t, t21b + 0.15), 1, { dy: 14 });
        show(rule, seen(t, t21b + 0.4), 1, { dy: 14, from: 0.85 });
        show(tag, seen(t, t21c), 1, { dy: 10 });
        return '同底数幂相除';
      },
    };
  },
};

// ---------- 第 6 场 零指数与负整数指数幂 ----------

const neg = {
  id: 'neg',
  make({ root, at, span }) {
    const t22 = span('l22')[0];
    const t22a = at('l22', '看 10 的幂');
    const t22b = at('l22', '指数每少 1');
    const t23a = at('l23', '指数是 0');
    const t23b = at('l23', '规定');
    const t23c = at('l23', '不等于 0 的数');
    const t24a = at('l24', '负 1');
    const t24b = at('l24', '结果是');
    const t24c = at('l24', '10 分之 1');
    const t25a = at('l25', 'a 的负 n 次幂');
    const t25b = at('l25', 'a 不等于 0');

    const rows = [
      ['3', '1000'],
      ['2', '100'],
      ['1', '10'],
      ['0', '1'],
      [MINUS + '1', '0.1'],
    ];
    const Y = (i) => 205 + i * 80;
    const R = rows.map(([e, v], i) => ({
      p: node(root, 'exp row-p', pw('10', e), 400, Y(i), 1, 0.5),
      q: node(root, 'row-q', '=', 440, Y(i), 0, 0.5),
      v: node(root, 'exp row-v', v, 500, Y(i), 0, 0.5),
    }));
    const divs = [0, 1, 2, 3].map((i) => node(root, 'tag sm', '÷ 10', 800, Y(i) + 40, 0.5, 0.5));
    const rule0 = node(root, 'tag', '规定', 870, Y(3), 0, 0.5);
    const rule1 = node(root, 'tag', '规定', 870, Y(4), 0, 0.5);
    const note0 = node(root, 'name sm', '不等于 0 的数<br>0 次幂都等于 1', 985, Y(3), 0, 0.5);
    const frac = node(root, 'exp row-v', '<span class="opx">=</span> <span class="fr"><span>1</span><span>10</span></span>', 606, Y(4), 0, 0.5);
    // 第一句：两个指数会减出 0 和负数的式子，问号留着
    const asks = [`${pw('10', 8)} <span class="opx">÷</span> ${pw('10', 8)} <span class="opx">=</span> ${pw('10', '8−8')} <span class="opx">=</span> ${pw('10', 0)} <span class="q">?</span>`, `${pw('10', 8)} <span class="opx">÷</span> ${pw('10', 10)} <span class="opx">=</span> ${pw('10', '8−10')} <span class="opx">=</span> ${pw('10', MINUS + '2')} <span class="q">?</span>`].map((h, i) => {
      const n = node(root, 'exp ask', h, 640, 225 + i * 95, 0.5, 0.5);
      n.style.fontSize = '60px';
      return n;
    });
    const rule = card(root, '负整数指数幂', `${pw('a', MINUS + 'n')} = <span class="fr"><span>1</span><span>${pw('a', 'n')}</span></span>`, 1000, 268);
    rule.classList.add('stack');
    const note = node(root, 'note', 'a 不等于 0，n 是正整数', 1000, 388, 0.5, 0.5);
    // 每一行什么时候出来；每两行之间的「÷ 10」跟着下面那一行
    const rowAt = [t22a, t22b + 0.1, t22b + 0.5, t23a, t24a];
    return {
      update(t) {
        // 第一句的两个式子，表格出来时让位
        asks.forEach((n, i) => show(n, seen(t, t22 + 0.5 + i * 0.25), 1 - rise(t, t22a - 0.55, 0.3), { dy: 10 }));
        R.forEach((r, i) => {
          const o = seen(t, rowAt[i]);
          [r.p, r.q, r.v].forEach((n) => show(n, o, 1, { dy: 10 }));
        });
        divs.forEach((n, i) => show(n, seen(t, rowAt[i + 1] + 0.1, 0.3), 1, { dy: 0 }));
        show(rule0, seen(t, t23b), 1, { dy: 0 });
        show(note0, seen(t, t23c), 1, { dy: 10 });
        show(rule1, seen(t, t24b), 1, { dy: 0 });
        show(frac, seen(t, t24c), 1, { dy: 0 });
        show(rule, seen(t, t25a), 1, { dy: 14, from: 0.85 });
        show(note, seen(t, t25b), 1, { dy: 10 });
        return '零指数与负整数指数幂';
      },
    };
  },
};

// ---------- 第 7 场 科学记数法 ----------

const sci = {
  id: 'sci',
  make({ root, at, span }) {
    const t26 = span('l26')[0] + 0.5;
    const tNum = at('l26', '0.000306');
    const t27 = at('l27', '向右移');
    const t28a = at('l28', '扩大 10 倍');
    const t28b = at('l28', '再乘');
    const t29a = at('l29', '负 4 次幂');
    const t29b = at('l29', '所以');
    const t30a = at('l30', '数一数');
    const t30b = at('l30', '包括小数点前面');
    const t30c = at('l30', '指数就是负 4');

    // 和小数点搬家一样：数字 0000306，小数点一开始在第 1 个数字后面，搬到第 5 个后面
    const D = '0000306'.split('');
    const X0 = 282;
    const P = 104;
    const Y = 270;
    const START = 1;
    const STEP = 0.55;
    const cells = D.map((d, i) => node(root, `dg${d === '0' ? ' is-zero' : ''}`, d, X0 + 46 + i * P, Y, 0.5, 0.5));
    const pt = node(root, 'pt', '', 0, Y + 59 - 9, 0.5, 0.5);
    const read = node(root, 'exp read', '', 640, 378, 0.5, 0.5);
    const exps = [1, 2, 3, 4].map((k) => node(root, 'chip sm', `${MINUS}${k}`, X0 + (START + k) * P, 182, 0.5, 0.5));
    const n1 = node(root, 'note big', '小数点右移 1 位，这个数就扩大 10 倍', 640, 452, 0.5, 0.5);
    const n2 = node(root, 'note big', `要和原来的数相等，就要再乘 ${pw('10', MINUS + '1')}`, 640, 496, 0.5, 0.5);
    const eq = node(root, 'exp', `0.000306 <span class="opx">=</span> 3.06 <span class="opx">×</span> <span class="hi">${pw('10', MINUS + '4')}</span>`, 640, 562, 0.5, 0.5);
    eq.style.fontSize = '64px';
    const nums = [1, 2, 3, 4].map((k) => node(root, 'num', String(k), X0 + 46 + (k - 1) * P, 366, 0.5, 0.5));
    const inc = node(root, 'tag xs', '包括小数点前面这一个', X0 + 46, 414, 0.5, 0.5);
    /** 小数点在第 pos 个数字后面时的读数 */
    const reading = (pos) => {
      const k = START - pos; // 向右移了几位，指数就是负几
      if (k === 0) return '0.000306';
      const a = Number(D.slice(0, pos).join('') + '.' + D.slice(pos).join('')).toString();
      return `${a} <span class="opx">×</span> ${pw('10', MINUS + Math.abs(k))}`;
    };
    return {
      update(t) {
        // 四步，每一步挪一格
        let pos = START;
        for (let s = 0; s < 4; s++) pos += move(t, t27 + s * STEP, 0.35);
        cells.forEach((n, i) => show(n, seen(t, t26 + i * 0.07, 0.3), 1, { dy: 10, from: 0.6 }));
        put(pt, X0 + pos * P, Y + 59 - 9, 0.5, 0.5);
        show(pt, seen(t, tNum, 0.3), 1, { dy: 0, from: 0.4 });
        const k = Math.round(pos - START);
        read.innerHTML = reading(START + k);
        // 说到这个数时读数出来；数 0 的时候读数让位，数出来的序号站在它原来的地方
        show(read, seen(t, tNum + 0.2), 1 - rise(t, t30a, 0.3), { dy: 10 });
        exps.forEach((n, i) => show(n, seen(t, t27 + i * STEP + 0.32, 0.3), 1 - rise(t, t30a, 0.3), { dy: 0, from: 0.6 }));
        show(n1, seen(t, t28a), 1, { dy: 10 });
        show(n2, seen(t, t28b), 1, { dy: 10 });
        show(eq, seen(t, t29b), 1, { dy: 14 });
        eq.style.setProperty('--s', bump(t, t30c) * (0.72 + 0.28 * backOut(seen(t, t29b))));
        nums.forEach((n, i) => show(n, seen(t, t30a + 0.25 + i * 0.28, 0.3), 1, { dy: 8, from: 0.5 }));
        show(inc, seen(t, t30b), 1, { dy: 8 });
        return '科学记数法';
      },
    };
  },
};

// ---------- 第 8 场 小结 ----------

const recap = {
  id: 'recap',
  make({ root, at, span }) {
    const rows = [
      ['指数记的是因数的个数', '', span('l31')[0] + 0.4],
      ['同底数幂相乘：接成一串，指数相加', `${pw('a', 'm')} · ${pw('a', 'n')} = ${pw('a', 'm+n')}`, at('l32', '同底数幂相乘')],
      ['幂的乘方：排成方阵，指数相乘', `(a<sup>m</sup>)<sup>n</sup> = ${pw('a', 'mn')}`, at('l32', '幂的乘方')],
      ['积的乘方：每个因数分别乘方', `(ab)<sup>n</sup> = ${pw('a', 'n')} · ${pw('b', 'n')}`, at('l32', '积的乘方')],
      ['同底数幂相除：配对消掉，指数相减', `${pw('a', 'm')} ÷ ${pw('a', 'n')} = ${pw('a', 'm−n')}`, at('l32', '同底数幂相除')],
      ['负整数指数幂；很小的数写成科学记数法', `${pw('a', MINUS + 'n')} = 1/${pw('a', 'n')}`, at('l33', '还有')],
    ];
    const items = rows.map(([s, f, cue], i) => ({
      n: node(root, 'recap sm', `<b>0${i + 1}</b><span>${s}</span>${f ? `<span class="fx">${f}</span>` : ''}`, 90, 146 + i * 68),
      cue,
    }));
    const next = node(root, 'next sm', '<span>下一步</span><span>动手 · 因数条、方阵、小数点搬家、闯关 →</span>', 90, 566);
    return {
      update(t) {
        items.forEach(({ n, cue }) => show(n, seen(t, cue), 1, { dy: 10 }));
        show(next, seen(t, at('l33', '接下来')), 1, { dy: 10 });
        return '这一节要记住的';
      },
    };
  },
};

start({ script, timing, scenes: [title, key, mul, pow, prod, div, neg, sci, recap] });
