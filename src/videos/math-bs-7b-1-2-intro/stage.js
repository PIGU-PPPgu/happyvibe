// 整式的乘法 · 开场讲解：分镜。
// 每一场的 update(t) 只看 t（这一场开始后的秒数）摆画面，不从上一格积累。
// 配音每句多长在 timing.json 里；改了讲解词要重出配音，画面会跟着新长度重排。
// 画面和课页里的小件一个样子：操场是面积拼图里的长方形，因数卡片接成一排是接一接，
// 单项式落到多项式的每一项上是分一分。四个区域 A 紫、B 金、C 青、D 玫红，展开式里的项和它那一块同色。
import { start, el, put, anim, pop, seg, easeOut, easeInOut, backOut } from '../_shared/lib.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const MINUS = '−';

/** t0 起 d 秒从 0 到 1（进场进度） */
const seen = (t, t0, d = 0.45) => seg(t, t0, t0 + d);
/** 进度变成深浅：t0 起亮起来（或反过来暗下去） */
const rise = (t, t0, d = 0.45) => easeOut(seg(t, t0, t0 + d));
/** 换位置：两头都稳 */
const move = (t, t0, d) => easeInOut(seg(t, t0, t0 + d));
/** 这一下亮一下再暗回去：tc 起亮，停 d 秒，再暗 */
const pulse = (t, tc, d = 1.3) => (t < tc ? 0 : t < tc + 0.2 ? (t - tc) / 0.2 : t < tc + d ? 1 : Math.max(0, 1 - (t - tc - d) / 0.3));
/** 说到这一下轻轻跳一下 */
const bump = (t, t0, amount = 0.05, d = 0.5) => 1 + amount * Math.sin(Math.PI * seg(t, t0, t0 + d));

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
/** 进场以后，说到 cue 那一下再轻轻跳一下 */
function showBump(n, p, o, t, cue, { dy = 10, from = 0.72, amount = 0.06 } = {}) {
  const q = Math.max(0, Math.min(1, p));
  show(n, q, o, { dy, from });
  n.style.setProperty('--s', bump(t, cue, amount) * (from + (1 - from) * backOut(q)));
}

// ---------- 画在画布上的：长方形里的区域、尺寸线 ----------

/** 操场：横 5 格（2b 占 2 格、3a 占 3 格），竖 4 格（a 占 1 格、3b 占 3 格） */
const BLK = { A: [0, 0, 2, 1], B: [2, 0, 3, 1], C: [0, 1, 2, 3], D: [2, 1, 3, 3] };
const TINT = { A: [195, 178, 240, '#c3b2f0'], B: [233, 179, 33, '#e9b321'], C: [127, 211, 201, '#7fd3c9'], D: [245, 155, 176, '#f59bb0'] };

/** 一个空的长方形，按画框里的位置 g（x、y、w、h）量格子 */
const pos = (g, u, v) => ({ x: g.x + (u * g.w) / 5, y: g.y + (v * g.h) / 4 });
/** 长方形里的一块：r 是 [左, 上, 横几格, 竖几格]，fill 是填色的深浅，line 是描边的深浅 */
function block(fx, g, r, tint, { fill = 0.2, line = 1, lw = 2.5, o = 1 } = {}) {
  if (o <= 0.004) return;
  const a = pos(g, r[0], r[1]);
  const b = pos(g, r[0] + r[2], r[1] + r[3]);
  const [cr, cg, cb, hex] = TINT[tint];
  if (fill > 0) {
    fx.globalAlpha = o * Math.min(1, fill);
    fx.fillStyle = `rgb(${cr},${cg},${cb})`;
    fx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
  if (line > 0) {
    fx.globalAlpha = o * Math.min(1, line);
    fx.strokeStyle = hex;
    fx.lineWidth = lw;
    fx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
  fx.globalAlpha = 1;
}
/** 一块纯色或者只有边的长方形 */
function plain(fx, x, y, w, h, { fill = 0, rgb = [233, 179, 33], stroke = '#bcabc6', lw = 2, o = 1 } = {}) {
  if (o <= 0.004) return;
  if (fill > 0) {
    fx.globalAlpha = o * fill;
    fx.fillStyle = `rgb(${rgb.join(',')})`;
    fx.fillRect(x, y, w, h);
  }
  if (lw > 0) {
    fx.globalAlpha = o;
    fx.strokeStyle = stroke;
    fx.lineWidth = lw;
    fx.strokeRect(x, y, w, h);
  }
  fx.globalAlpha = 1;
}
/** 尺寸线：横的一条在 y 上，竖的一条在 x 上，两头有小竖线 */
function dimH(fx, x0, x1, y, o = 1, color = '#bcabc6') {
  if (o <= 0.004) return;
  fx.globalAlpha = o;
  fx.strokeStyle = color;
  fx.lineWidth = 2;
  fx.beginPath();
  fx.moveTo(x0, y);
  fx.lineTo(x1, y);
  fx.moveTo(x0, y - 8);
  fx.lineTo(x0, y + 8);
  fx.moveTo(x1, y - 8);
  fx.lineTo(x1, y + 8);
  fx.stroke();
  fx.globalAlpha = 1;
}
function dimV(fx, y0, y1, x, o = 1, color = '#bcabc6') {
  if (o <= 0.004) return;
  fx.globalAlpha = o;
  fx.strokeStyle = color;
  fx.lineWidth = 2;
  fx.beginPath();
  fx.moveTo(x, y0);
  fx.lineTo(x, y1);
  fx.moveTo(x - 8, y0);
  fx.lineTo(x + 8, y0);
  fx.moveTo(x - 8, y1);
  fx.lineTo(x + 8, y1);
  fx.stroke();
  fx.globalAlpha = 1;
}
/** 中间那幅风景画：天、太阳、两层山 */
function picture(fx, r, o) {
  if (o <= 0.004) return;
  fx.save();
  fx.globalAlpha = o;
  fx.beginPath();
  fx.rect(r.x, r.y, r.w, r.h);
  fx.clip();
  const sky = fx.createLinearGradient(0, r.y, 0, r.y + r.h);
  sky.addColorStop(0, '#2b4f8f');
  sky.addColorStop(0.55, '#6f8fd0');
  sky.addColorStop(1, '#e7b98a');
  fx.fillStyle = sky;
  fx.fillRect(r.x, r.y, r.w, r.h);
  fx.fillStyle = '#f6d77a';
  fx.beginPath();
  fx.arc(r.x + r.w * 0.7, r.y + r.h * 0.36, r.h * 0.1, 0, Math.PI * 2);
  fx.fill();
  fx.fillStyle = '#4a4178';
  fx.beginPath();
  fx.moveTo(r.x, r.y + r.h);
  fx.lineTo(r.x, r.y + r.h * 0.56);
  fx.lineTo(r.x + r.w * 0.3, r.y + r.h * 0.3);
  fx.lineTo(r.x + r.w * 0.62, r.y + r.h * 0.72);
  fx.lineTo(r.x + r.w * 0.8, r.y + r.h * 0.52);
  fx.lineTo(r.x + r.w, r.y + r.h * 0.7);
  fx.lineTo(r.x + r.w, r.y + r.h);
  fx.closePath();
  fx.fill();
  fx.fillStyle = '#2a2445';
  fx.beginPath();
  fx.moveTo(r.x, r.y + r.h);
  fx.lineTo(r.x, r.y + r.h * 0.8);
  fx.lineTo(r.x + r.w * 0.45, r.y + r.h * 0.62);
  fx.lineTo(r.x + r.w, r.y + r.h * 0.9);
  fx.lineTo(r.x + r.w, r.y + r.h);
  fx.closePath();
  fx.fill();
  fx.restore();
  fx.globalAlpha = 1;
}
/** 接成 一排以后的卡片位置：几组，每组几张，组内隔 66，组间再空 34；整排摆在 x 起来的位置 */
function rowX(groups, x0) {
  const out = [];
  let x = x0;
  for (const gi of groups) {
    for (const k of gi) {
      out[k] = x;
      x += 66;
    }
    x += 34;
  }
  return [out, x - 34 - 66]; // 最后一张卡片中心
}

// ---------- 片头 ----------

const title = {
  id: 'title',
  make({ root }) {
    const sup = node(root, 'sup', '北师大版 · 七年级下册 · 第一章 整式的乘除', W / 2, 190, 0.5, 0.5);
    const h1 = node(root, 'title', '<b>1.2</b><span>整式的乘法</span>', W / 2, 306, 0.5, 0.5);
    const rules = ['2a<sup>2</sup>b · 3ab<sup>2</sup> = 6a<sup>3</sup>b<sup>3</sup>', 'm(a+b+c) = ma+mb+mc', '(a+b)(m+n) = am+an+bm+bn'];
    const chips = node(root, 'row gap-l', rules.map((r) => `<span class="chip fm">${r}</span>`).join(''), W / 2, 500, 0.5, 0.5);
    return {
      update(t) {
        pop(sup, seg(t, 0.1, 0.7));
        pop(h1, seg(t, 0.3, 0.95), { dy: 26 });
        pop(chips, seg(t, 0.9, 1.5), { dy: 16 });
        return '';
      },
    };
  },
};

// ---------- 第 1 场 一个操场，三种乘法 ----------

const field = {
  id: 'field',
  make({ root, fx, at, span }) {
    const t1 = span('l01')[0] + 0.4;
    const tName = at('l01', 'A、B');
    const tQ = at('l01', '整个操场');
    const tA = at('l02', 'A 区');
    const tAa = at('l02', '长是 2b');
    const tAb = at('l02', '宽是 a');
    const tAf = at('l02', '面积是');
    const tAk = at('l02', '两个都是');
    const tB = at('l03', 'A、B 两区');
    const tBf = at('l03', '面积是');
    const tBk = at('l03', '一个单项式');
    const tC = at('l04', '整个操场');
    const tCf = at('l04', '面积是');
    const tCk = at('l04', '两个多项式');
    const tD = at('l05', '三个算式');
    const tE0 = at('l05', '用的都是');
    const tE = [at('l05', '乘法的运算律'), at('l05', '同底数幂'), at('l05', '长方形的面积')];

    const g = { x: 250, y: 215, w: 560, h: 330 };
    const X = (u) => g.x + (u * g.w) / 5;
    const Y = (v) => g.y + (v * g.h) / 4;
    const KEYS = ['A', 'B', 'C', 'D'];
    const names = KEYS.map((k) => {
      const r = BLK[k];
      return node(root, 'blk', k, X(r[0] + r[2] / 2), Y(r[1] + r[3] / 2), 0.5, 0.5);
    });
    const dTop = [['2b', 1], ['3a', 3.5]].map(([s, u]) => node(root, 'dim', s, X(u), 168, 0.5, 0.5));
    const dLeft = [['a', 0.5], ['3b', 2.5]].map(([s, v]) => node(root, 'dim', s, g.x - 24, Y(v), 1, 0.5));
    const ask = node(root, 'chip', '面积 = ？', 530, 380, 0.5, 0.5);
    const KINDS = ['单项式 × 单项式', '单项式 × 多项式', '多项式 × 多项式'];
    const FORMS = ['2b <span class="opx">·</span> a', 'a(2b+3a)', '(a+3b)(2b+3a)'];
    const kind = KINDS.map((s) => node(root, 'tag', s, 1030, 250, 0.5, 0.5));
    const form = FORMS.map((s, i) => {
      const n = node(root, 'exp', s, 1030, 340, 0.5, 0.5);
      n.style.fontSize = i === 2 ? '54px' : '76px';
      return n;
    });
    // 最后一句：三个算式排成一行，下面是学过的三样东西
    const threeX = [250, 640, 1030];
    const three = FORMS.map((s) => {
      const n = node(root, 'exp', s, 0, 300, 0.5, 0.5);
      n.style.fontSize = '50px';
      return n;
    });
    const threeK = KINDS.map((s) => node(root, 'chip sm', s, 0, 372, 0.5, 0.5));
    const toolsLab = node(root, 'note big', '用的都是学过的', 640, 452, 0.5, 0.5);
    const tools = ['乘法的运算律', '同底数幂的乘法', '长方形的面积'].map((s) => node(root, 'chip sm', s, 0, 518, 0.5, 0.5));
    const toolsX = [420, 640, 860];
    return {
      update(t) {
        const o = rise(t, t1, 0.5);
        const out = 1 - rise(t, tD, 0.4);
        // 谁是主角：问 A 区时只有 A 亮，问 A、B 两区时上排亮，问整个操场时四块都亮
        const rA = rise(t, tA, 0.4);
        const rB = rise(t, tB, 0.4);
        const rC = rise(t, tC, 0.4);
        const hs = [0.5 + 0.5 * rA, 0.5 + 0.5 * rB, 0.5 - 0.5 * rA + 0.5 * rC, 0.5 - 0.5 * rA + 0.5 * rC];
        KEYS.forEach((k, i) => block(fx, g, BLK[k], k, { fill: 0.08 + 0.4 * hs[i], line: 0.3 + 0.7 * hs[i], lw: 2 + 1.2 * hs[i], o: o * out }));
        dimH(fx, X(0), X(2), g.y - 22, o * out);
        dimH(fx, X(2), X(5), g.y - 22, o * out);
        dimV(fx, Y(0), Y(1), g.x - 22, o * out);
        dimV(fx, Y(1), Y(4), g.x - 22, o * out);
        names.forEach((n, i) => show(n, seen(t, tName + i * 0.16, 0.35), out * o * (0.45 + 0.55 * hs[i]), { dy: 10, from: 0.6 }));
        showBump(dTop[0], seen(t, t1 + 0.1), out * o, t, tAa);
        showBump(dTop[1], seen(t, t1 + 0.2), out * o, t, at('l04', '2b 加 3a'));
        showBump(dLeft[0], seen(t, t1 + 0.15), out * o, t, tAb);
        showBump(dLeft[1], seen(t, t1 + 0.25), out * o, t, at('l04', 'a 加 3b'));
        show(ask, seen(t, tQ), (1 - rise(t, tA - 0.2, 0.3)) * out, { dy: 8 });
        // 右边：现在是哪一种乘法（最后一种留到这一场收尾）
        const startAt = [tA, tB, tC];
        const fIn = [tAf, tBf, tCf];
        const kIn = [tAk, tBk, tCk];
        const gOut = (i) => out * (i < 2 ? 1 - rise(t, startAt[i + 1], 0.3) : 1);
        form.forEach((n, i) => show(n, seen(t, fIn[i]), gOut(i), { dy: 10, from: 0.85 }));
        kind.forEach((n, i) => show(n, seen(t, kIn[i]), gOut(i), { dy: 10 }));
        // 最后一句
        three.forEach((n, i) => {
          put(n, threeX[i], 300, 0.5, 0.5);
          show(n, seen(t, tD + i * 0.3), 1, { dy: 14, from: 0.85 });
        });
        threeK.forEach((n, i) => {
          put(n, threeX[i], 372, 0.5, 0.5);
          show(n, seen(t, tD + 0.4 + i * 0.3), 1, { dy: 10 });
        });
        show(toolsLab, seen(t, tE0 - 0.3), 1, { dy: 10 });
        tools.forEach((n, i) => {
          put(n, toolsX[i], 518, 0.5, 0.5);
          show(n, seen(t, tE[i]), 1, { dy: 10 });
        });
        return '一个操场，三种乘法';
      },
    };
  },
};

// ---------- 第 2 场 单项式与单项式相乘：2b·a ----------

const mono = {
  id: 'mono',
  make({ root, fx, at, span }) {
    const t0 = span('l06')[0] + 0.4;
    const tF = at('l06', '2b 乘 a');
    const tC = at('l06', '是 2');
    const tS = at('l07', '交换律');
    const tG = at('l07', '结合律');
    const tR = at('l07', '结果就是');
    const g = { x: 120, y: 240, w: 340, h: 110 };
    const name = node(root, 'blk', 'A 区', 290, 295, 0.5, 0.5);
    const dT = node(root, 'dim', '2b', 290, 212, 0.5, 0.5);
    const dL = node(root, 'dim', 'a', 96, 295, 1, 0.5);
    const top = node(root, 'exp', '2b <span class="opx">·</span> a', 760, 185, 0.5, 0.5);
    top.style.fontSize = '72px';
    const CY = 305;
    const c2 = node(root, 'cd k', '2', 560, CY, 0.5, 0.5);
    const cb = node(root, 'cd b', 'b', 634, CY, 0.5, 0.5);
    const dot = node(root, 'op sm', '·', 708, CY, 0.5, 0.5);
    const ca = node(root, 'cd a', 'a', 782, CY, 0.5, 0.5);
    const grp = node(root, 'grp', '', 597, CY - 37, 0, 0);
    grp.style.width = '148px';
    grp.style.height = '74px';
    const tagS = node(root, 'tag', '交换律', 1010, 290, 0, 0.5);
    const tagG = node(root, 'tag', '结合律', 1010, 352, 0, 0.5);
    const res = node(root, 'exp', '<span class="opx">=</span> <span class="hi">2ab</span>', 760, 478, 0.5, 0.5);
    res.style.fontSize = '84px';
    return {
      update(t) {
        const o = rise(t, t0, 0.5);
        block(fx, g, [0, 0, 5, 4], 'A', { fill: 0.22, line: 1, o });
        dimH(fx, g.x, g.x + g.w, g.y - 22, o);
        dimV(fx, g.y, g.y + g.h, g.x - 22, o);
        show(name, seen(t, t0 + 0.1), o, { dy: 10 });
        showBump(dT, seen(t, t0), o, t, tF);
        showBump(dL, seen(t, t0), o, t, at('l06', '乘 a'));
        show(top, seen(t, tF), 1, { dy: 10 });
        // 交换律：b 和 a 换位置，一上一下绕开
        const swap = move(t, tS, 0.7);
        show(c2, seen(t, tC, 0.35), 1, { dy: 12, from: 0.6 });
        put(cb, 634 + 74 * swap, CY + 48 * Math.sin(Math.PI * swap), 0.5, 0.5);
        show(cb, seen(t, tC + 0.35, 0.35), 1, { dy: 12, from: 0.6 });
        show(dot, seen(t, tC + 0.7, 0.3), 1 - swap, { dy: 0 });
        put(ca, 782 - 148 * swap, CY - 48 * Math.sin(Math.PI * swap), 0.5, 0.5);
        show(ca, seen(t, tC + 0.95, 0.35), 1, { dy: 12, from: 0.6 });
        // 结合律：a 和 b 归成一组
        anim(grp, { o: 0.95 * rise(t, tG, 0.35) });
        show(tagS, seen(t, tS), 1, { dy: 8 });
        show(tagG, seen(t, tG), 1, { dy: 8 });
        showBump(res, seen(t, tR), 1, t, at('l07', '2ab'), { dy: 14, from: 0.85, amount: 0.04 });
        return '单项式与单项式相乘';
      },
    };
  },
};

// ---------- 第 3 场 单项式与单项式相乘：2a²b·3ab²，卡片接成一排 ----------

const join = {
  id: 'join',
  make({ root, at, span }) {
    const t0 = span('l08')[0] + 0.4;
    const tA = at('l08', '2 a 的平方');
    const tB = at('l08', '3 a b');
    const tK = at('l09', '系数一张');
    const tL = at('l09', '按个数');
    const tJ = at('l10', '接成一排');
    const tG = [at('l10', '系数归系数'), at('l10', 'a 归 a'), at('l10', 'b 归 b')];
    const tW = at('l11', '写成');
    const tWp = [at('l11', '2 乘 3'), at('l11', 'a 的平方乘 a'), at('l11', 'b 乘 b 的平方')];
    const tS1 = at('l12', '系数相乘');
    const tS2 = at('l12', '指数相加');
    const tSub = [tS1, tS2 + 0.2, tS2 + 0.9];
    const tR = at('l12', '结果是');

    const f1 = node(root, 'exp', '2a<sup>2</sup>b', 540, 165, 0.5, 0.5);
    const f2 = node(root, 'exp', '<span class="opx">·</span> 3ab<sup>2</sup>', 765, 165, 0.5, 0.5);
    f1.style.fontSize = f2.style.fontSize = '72px';
    // 八张卡片：上排 2a²b、下排 3ab²。接成一排是 [2][3] | [a][a][a] | [b][b][b]（下标是卡片在哪一排的第几张）
    const KIND = ['k', 'a', 'a', 'b', 'k', 'a', 'b', 'b'];
    const groups = [
      [0, 4],
      [1, 2, 5],
      [3, 6, 7],
    ];
    const [finalX] = rowX(groups, 346);
    const LET = [];
    KIND.forEach((c, k) => {
      if (c !== 'k') LET[k] = LET.filter((x) => x !== undefined).length;
    });
    const cards = KIND.map((c, k) => node(root, `cd ${c}`, c === 'k' ? (k < 4 ? '2' : '3') : c, 0, 0, 0.5, 0.5));
    const times = node(root, 'op sm', '×', 455, 305, 0.5, 0.5);
    const rings = groups.map(() => node(root, 'grp', '', 0, 0));
    // 带括号的那一行：三段各是一种颜色，下面是各段算出来的
    const parts = node(
      root,
      'row parts',
      [
        ['(2×3)', '6'],
        ['(a<sup>2</sup>·a)', 'a<sup>3</sup>'],
        ['(b·b<sup>2</sup>)', 'b<sup>3</sup>'],
      ]
        .map(([p, s], i) => `${i ? '<span class="pt dot">·</span>' : ''}<span class="col"><span class="pt">${p}</span><span class="pt sub">= ${s}</span></span>`)
        .join(''),
      640,
      428,
      0.5,
      0.5,
    );
    anim(parts, { o: 1 });
    const pp = [...parts.querySelectorAll('.col > .pt:first-child')];
    const ss = [...parts.querySelectorAll('.sub')];
    const dd = [...parts.querySelectorAll('.dot')];
    const res = node(root, 'exp', '<span class="opx">=</span> <span class="hi">6a<sup>3</sup>b<sup>3</sup></span>', 640, 527, 0.5, 0.5);
    res.style.fontSize = '68px';
    return {
      update(t) {
        showBump(f1, seen(t, t0), 1, t, tA);
        showBump(f2, seen(t, t0 + 0.15), 1, t, tB);
        const joinP = move(t, tJ, 0.8);
        const dimP = 1 - 0.55 * rise(t, tW, 0.4); // 写式子时卡片压暗
        cards.forEach((n, k) => {
          const row = k < 4 ? 0 : 1;
          const x0 = 525 + (k % 4) * 70;
          const y0 = row ? 345 : 270;
          const arc = (row ? 36 : -36) * Math.sin(Math.PI * joinP);
          put(n, x0 + (finalX[k] - x0) * joinP, y0 + (305 - y0) * joinP + arc, 0.5, 0.5);
          const tin = KIND[k] === 'k' ? tK + row * 0.25 : tL + LET[k] * 0.16;
          show(n, seen(t, tin, 0.35), dimP, { dy: 12, from: 0.6 });
        });
        show(times, seen(t, tK + 0.5, 0.3), 1 - joinP, { dy: 0 });
        rings.forEach((n, i) => {
          const gi = groups[i];
          const l = finalX[gi[0]] - 37;
          const r = finalX[gi[gi.length - 1]] + 37;
          put(n, l, 268, 0, 0);
          n.style.width = `${r - l}px`;
          n.style.height = '74px';
          anim(n, { o: 0.95 * rise(t, tG[i], 0.35) * dimP });
        });
        pp.forEach((n, i) => show(n, seen(t, tWp[i]), 1, { dy: 10 }));
        dd.forEach((n, i) => show(n, seen(t, tWp[i + 1]), 1, { dy: 0 }));
        ss.forEach((n, i) => showBump(n, seen(t, tSub[i], 0.35), 1, t, tSub[i], { dy: 6, from: 0.8, amount: 0.08 }));
        pp.forEach((n, i) => n.classList.toggle('is-hi', pulse(t, tSub[i], 1.1) > 0.02));
        showBump(res, seen(t, tR), 1, t, at('l12', '6 a'), { dy: 14, from: 0.85, amount: 0.04 });
        return '单项式与单项式相乘';
      },
    };
  },
};

// ---------- 第 4 场 只在一个单项式里有的字母：照抄；法则 ----------

const copy = {
  id: 'copy',
  make({ root, at, span }) {
    const t0 = span('l13')[0] + 0.4;
    const tA = at('l13', '2 x 的平方');
    const tB = at('l13', '3 x z');
    const tN = at('l13', '没有同伴');
    const tP = at('l13', '照抄');
    const tR = at('l13', '6 x 的 3 次幂');
    const tRule = at('l14', '单项式与单项式相乘');
    const tEnd = span('l14')[0];
    const f1 = node(root, 'exp', '2x<sup>2</sup>y', 560, 165, 0.5, 0.5);
    const f2 = node(root, 'exp', '<span class="opx">·</span> 3xz<sup>2</sup>', 750, 165, 0.5, 0.5);
    f1.style.fontSize = f2.style.fontSize = '72px';
    // 上排 2x²y、下排 3xz²，接成一排是 [2][3] | [x][x][x] | [y] | [z][z]：y 和 z 没有同伴，自己一组
    const KIND = ['k', 'x', 'x', 'y', 'k', 'x', 'z', 'z'];
    const groups = [
      [0, 4],
      [1, 2, 5],
      [3],
      [6, 7],
    ];
    const [finalX] = rowX(groups, 358);
    const cards = KIND.map((c, k) => node(root, `cd ${c === 'y' ? 'b' : c}`, c === 'k' ? (k < 4 ? '2' : '3') : c, 0, 0, 0.5, 0.5));
    const times = node(root, 'op sm', '×', 455, 305, 0.5, 0.5);
    const rings = groups.map((gi, i) => node(root, `grp${i >= 2 ? ' lone' : ''}`, '', 0, 0));
    const tags = [node(root, 'tag xs', '照抄', finalX[3], 244, 0.5, 0.5), node(root, 'tag xs', '照抄', (finalX[6] + finalX[7]) / 2, 244, 0.5, 0.5)];
    const res = node(root, 'exp', '<span class="opx">=</span> <span class="hi">6x<sup>3</sup>yz<sup>2</sup></span>', 640, 0, 0.5, 0.5);
    res.style.fontSize = '72px';
    const rule = node(root, 'rule-card words', '<span class="k">单项式 × 单项式</span><span class="v">系数、相同字母的幂分别相乘，其余字母连同指数不变</span>', 640, 470, 0.5, 0.5);
    return {
      update(t) {
        showBump(f1, seen(t, t0), 1, t, tA);
        showBump(f2, seen(t, t0 + 0.15), 1, t, tB);
        const joinP = move(t, tN, 0.8);
        const gone = 1 - rise(t, tEnd, 0.4); // 念法则时卡片和式子退场
        cards.forEach((n, k) => {
          const row = k < 4 ? 0 : 1;
          const x0 = 525 + (k % 4) * 70;
          const y0 = row ? 345 : 270;
          const arc = (row ? 36 : -36) * Math.sin(Math.PI * joinP);
          put(n, x0 + (finalX[k] - x0) * joinP, y0 + (305 - y0) * joinP + arc, 0.5, 0.5);
          show(n, seen(t, tB + 0.6 + k * 0.08, 0.35), gone, { dy: 12, from: 0.6 });
        });
        show(times, seen(t, tB + 1.0, 0.3), (1 - joinP) * gone, { dy: 0 });
        rings.forEach((n, i) => {
          const gi = groups[i];
          const l = finalX[gi[0]] - 37;
          const r = finalX[gi[gi.length - 1]] + 37;
          put(n, l, 268, 0, 0);
          n.style.width = `${r - l}px`;
          n.style.height = '74px';
          anim(n, { o: 0.95 * rise(t, i < 2 ? tN + 0.9 : tP + (i - 2) * 0.5, 0.35) * gone });
        });
        tags.forEach((n, i) => show(n, seen(t, tP + i * 0.5), gone, { dy: 8 }));
        // 结果先在卡片下面出来，念法则时挪到上面
        put(res, 640, 450 - 150 * move(t, tEnd + 0.1, 0.5), 0.5, 0.5);
        show(res, seen(t, tR), 1, { dy: 14, from: 0.85 });
        show(rule, seen(t, tRule), 1, { dy: 14, from: 0.9 });
        return '单项式与单项式相乘';
      },
    };
  },
};

// ---------- 第 5 场 单项式与多项式相乘 ----------

const share = {
  id: 'share',
  make({ root, fx, at, span }) {
    const t0 = span('l15')[0] + 0.4;
    const tF = at('l15', '是 a 乘');
    const tS = at('l16', '分开算');
    const tA = at('l16', 'A 区是');
    const tB = at('l16', 'B 区是');
    const tEq = at('l17', '结果一定相等');
    const tD = at('l17', '分配律');
    const t18 = span('l18')[0];
    const tP1 = at('l18', 'a 乘 2b');
    const tP1b = at('l18', '等于 2ab');
    const tP2 = at('l18', 'a 乘 3a');
    const tP2b = at('l18', '等于 3 a');
    const tTwo = at('l18', '有两项');
    const t19 = span('l19')[0];
    const tNeg = at('l19', '有减号');
    const tSign = at('l19', '带着符号');
    const tE2 = at('l19', '等于');

    // 上排：A 区和 B 区
    const g = { x: 170, y: 250, w: 440, h: 120 };
    const X = (u) => g.x + (u * g.w) / 5;
    const names = ['A', 'B'].map((s, i) => node(root, 'blk sm', s, X(i ? 3.5 : 1), 282, 0.5, 0.5));
    const areas = [node(root, 'area c-a', '2ab', X(1), 336, 0.5, 0.5), node(root, 'area c-b', '3a<sup>2</sup>', X(3.5), 336, 0.5, 0.5)];
    const dTop = ['2b', '3a'].map((s, i) => node(root, 'dim', s, X(i ? 3.5 : 1), 222, 0.5, 0.5));
    const dLeft = node(root, 'dim', 'a', g.x - 24, 310, 1, 0.5);
    const line1 = node(root, 'way', '<span class="k">整个算</span><span class="v">a(2b+3a)</span>', 700, 262, 0, 0.5);
    const line2 = node(root, 'way', `<span class="k">分开算</span><span class="v"><span class="c-a">2ab</span> <span class="opx">+</span> <span class="c-b">3a<sup>2</sup></span></span>`, 700, 334, 0, 0.5);
    const eq1 = node(root, 'exp', 'a(2b+3a) <span class="opx">=</span> <span class="c-a">2ab</span> <span class="opx">+</span> <span class="c-b">3a<sup>2</sup></span>', 640, 492, 0.5, 0.5);
    const eq2 = node(root, 'exp', `a(2b${MINUS}3a) <span class="opx">=</span> <span class="c-a">2ab</span> <span class="opx">${MINUS}</span> <span class="c-b">3a<sup>2</sup></span>`, 640, 492, 0.5, 0.5);
    eq1.style.fontSize = eq2.style.fontSize = '64px';
    const tagD = node(root, 'tag', '分配律', 1125, 492, 0.5, 0.5);
    // 分一分：a 落到括号里的每一项上，下面多出一项积
    const PY = 262;
    const P = {
      a: node(root, 'cd big k', 'a', 700, PY, 0.5, 0.5),
      p1: node(root, 'paren', '(', 768, PY, 0.5, 0.5),
      t1: node(root, 'cd w a', '2b', 836, PY, 0.5, 0.5),
      plus: node(root, 'sign', '+', 900, PY, 0.5, 0.5),
      minus: node(root, 'sign hi', MINUS, 900, PY, 0.5, 0.5),
      plus2: node(root, 'sign', '+', 900, PY, 0.5, 0.5),
      t2: node(root, 'cd w b', '3a', 976, PY, 0.5, 0.5),
      t2n: node(root, 'cd w b', `<span>(<i>${MINUS}</i>3a)</span>`, 976, PY, 0.5, 0.5),
      p2: node(root, 'paren', ')', 1054, PY, 0.5, 0.5),
      q1: node(root, 'exp prod', '<span class="c-a">a·2b <span class="opx">=</span> 2ab</span>', 945, 356, 0.5, 0.5),
      q2: node(root, 'exp prod', '<span class="c-b">a·3a <span class="opx">=</span> 3a<sup>2</sup></span>', 945, 412, 0.5, 0.5),
      q2n: node(root, 'exp prod', `<span class="c-b">a·(${MINUS}3a) <span class="opx">=</span> ${MINUS}3a<sup>2</sup></span>`, 945, 412, 0.5, 0.5),
      cnt: node(root, 'tag', '两项 → 两项', 1105, 478, 0.5, 0.5),
      tagS: node(root, 'tag xs', '带着符号', 976, 198, 0.5, 0.5),
    };
    const fly = [0, 1].map(() => node(root, 'cd k s', 'a', 0, 0, 0.5, 0.5));
    return {
      update(t) {
        const o = rise(t, t0, 0.5);
        const ro = o * (1 - rise(t, t19, 0.4)); // 带减号的题不画面积图
        block(fx, g, BLK.A, 'A', { fill: 0.2 + 0.25 * rise(t, tA), line: 1, o: ro });
        block(fx, g, BLK.B, 'B', { fill: 0.2 + 0.25 * rise(t, tB), line: 1, o: ro });
        dimH(fx, X(0), X(2), g.y - 22, ro);
        dimH(fx, X(2), X(5), g.y - 22, ro);
        dimV(fx, g.y, g.y + g.h, g.x - 22, ro);
        dTop.forEach((n) => show(n, seen(t, t0), ro, { dy: 6 }));
        show(dLeft, seen(t, t0), ro * (1 - rise(t, t18, 0.3)), { dy: 6 }); // a 要飞出去乘，边上的 a 先让开
        names.forEach((n, i) => show(n, seen(t, t0 + 0.1 + i * 0.1), ro, { dy: 10, from: 0.6 }));
        show(areas[0], seen(t, tA), ro, { dy: 10 });
        show(areas[1], seen(t, tB), ro, { dy: 10 });
        // 整个算、分开算，两种算法用等号连起来
        const waysOut = 1 - rise(t, t18, 0.4);
        show(line1, seen(t, tF), waysOut, { dy: 10 });
        show(line2, seen(t, tS), waysOut, { dy: 10 });
        const eqOut = 1 - rise(t, t19, 0.3);
        show(eq1, seen(t, tEq), eqOut, { dy: 14 });
        show(tagD, seen(t, tD), eqOut * (1 - rise(t, t18, 0.3)), { dy: 8 });
        // a 飞到 A 区、B 区上各乘一次
        [
          [tP1, X(1), tP1b],
          [tP2, X(3.5), tP2b],
        ].forEach(([tc, x1, tg], i) => {
          const p = move(t, tc, 0.45);
          put(fly[i], 146 + (x1 - 146) * p, 310 - 14 * Math.sin(Math.PI * p), 0.5, 0.5);
          show(fly[i], 1, rise(t, tc, 0.15) * (1 - rise(t, tg + 0.3, 0.3)) * ro, { dy: 0 });
        });
        // 分一分那一块：带减号的题时挪到中间
        const dx = -305 * move(t, t19 + 0.15, 0.5);
        const px = (n, x, y, p, o = 1, opt = { dy: 10 }) => {
          put(n, x + dx, y, 0.5, 0.5);
          show(n, p, o, opt);
        };
        px(P.a, 700, PY, seen(t, t18 + 0.1), 1, { dy: 12, from: 0.8 });
        px(P.p1, 768, PY, seen(t, t18 + 0.2), 1, { dy: 0 });
        px(P.t1, 836, PY, seen(t, t18 + 0.3), 1, { dy: 12, from: 0.8 });
        // 中间的符号：先是加号；说「有减号」时换成减号；说「带着符号」时那一项连负号一起看成一项，中间又是加号
        px(P.plus, 900, PY, seen(t, t18 + 0.4), 1 - rise(t, tNeg, 0.3), { dy: 0 });
        px(P.minus, 900, PY, seen(t, tNeg, 0.3), 1 - rise(t, tSign, 0.3), { dy: 0 });
        px(P.plus2, 900, PY, seen(t, tSign, 0.3), 1, { dy: 0 });
        px(P.t2, 976, PY, seen(t, t18 + 0.5), 1 - rise(t, tSign, 0.3), { dy: 12, from: 0.8 });
        px(P.t2n, 976, PY, seen(t, tSign, 0.35), 1, { dy: 12, from: 0.8 });
        px(P.p2, 1054, PY, seen(t, t18 + 0.6), 1, { dy: 0 });
        px(P.tagS, 976, 198, seen(t, tSign + 0.2), 1, { dy: 6 });
        px(P.q1, 945, 356, seen(t, tP1b), 1);
        px(P.q2, 945, 412, seen(t, tP2b), 1 - rise(t, tSign, 0.3));
        px(P.q2n, 945, 412, seen(t, tE2), 1);
        px(P.cnt, 1105, 478, seen(t, tTwo), 1 - rise(t, t19, 0.3), { dy: 8 });
        show(eq2, seen(t, at('l19', '等于 2ab')), 1, { dy: 14 });
        return '单项式与多项式相乘';
      },
    };
  },
};

// ---------- 第 6 场 多项式与多项式相乘 ----------

const poly = {
  id: 'poly',
  make({ root, fx, at, span }) {
    const t0 = span('l20')[0] + 0.4;
    const tT0 = at('l20', '两个因式');
    const tK0 = at('l20', '都是多项式');
    const tAsk = at('l20', '怎么办');
    const tM = at('l21', '用 m 表示');
    const tK1 = at('l21', '多项式乘单项式');
    const tDist = at('l21', '用分配律');
    const tR1 = at('l21', 'a 乘 m');
    const tR2 = at('l21', '加 3b 乘 m');
    const tBack = at('l22', '换回');
    const tL2 = at('l22', '再用一次');
    const tFour = at('l23', '得到四项');
    const tT = [at('l23', '2ab'), at('l23', '3 a 的平方'), at('l23', '6 b 的平方'), at('l23', '9ab')];
    const tAll = at('l23', '正好是');
    const tC1 = at('l24', '合并以前');
    const tC2 = at('l24', '是六项');
    const tSame = at('l25', '2ab 和 9ab');
    const tMerge = at('l25', '合成');

    const g = { x: 200, y: 215, w: 400, h: 320 };
    const X = (u) => g.x + (u * g.w) / 5;
    const Y = (v) => g.y + (v * g.h) / 4;
    const KEYS = ['A', 'B', 'C', 'D'];
    const mid = (k) => {
      const r = BLK[k];
      return [X(r[0] + r[2] / 2), Y(r[1] + r[3] / 2)];
    };
    const names = KEYS.map((k) => node(root, 'blk', k, ...mid(k), 0.5, 0.5));
    const AREAS = ['2ab', '3a<sup>2</sup>', '6b<sup>2</sup>', '9ab'];
    const areas = KEYS.map((k, i) => node(root, `area c-${k.toLowerCase()}`, AREAS[i], ...mid(k), 0.5, 0.5));
    const dTop = [['2b', 1], ['3a', 3.5]].map(([s, u]) => node(root, 'dim', s, X(u), 168, 0.5, 0.5));
    const dLeft = [['a', 0.5], ['3b', 2.5]].map(([s, v]) => node(root, 'dim', s, g.x - 24, Y(v), 1, 0.5));
    // 把 2b+3a 看成一个整体 m：一条金边的纸条盖在上面那条边上
    const cover = node(root, 'cover', 'm', 400, 172, 0.5, 0.5);
    cover.style.width = `${g.w}px`;
    cover.style.height = '50px';

    const PX = 922;
    const top0 = node(root, 'exp', '(a+3b)(2b+3a)', PX, 238, 0.5, 0.5);
    const top1 = node(root, 'exp', '(a+3b) <span class="opx">·</span> m', PX, 238, 0.5, 0.5);
    top0.style.fontSize = top1.style.fontSize = '56px';
    const kind0 = node(root, 'tag', '多项式 × 多项式', PX, 300, 0.5, 0.5);
    const kind1 = node(root, 'tag', '多项式 × 单项式', PX, 300, 0.5, 0.5);
    const ask = node(root, 'exp ask', '？', PX, 430, 0.5, 0.5);
    ask.style.fontSize = '150px';
    const l1 = node(root, 'exp', '<span class="opx">=</span> a·m <span class="opx">+</span> 3b·m', PX, 390, 0.5, 0.5);
    l1.style.fontSize = '52px';
    const l2 = node(root, 'exp', '<span class="opx">=</span> a(2b+3a) <span class="opx">+</span> 3b(2b+3a)', PX, 390, 0.5, 0.5);
    l2.style.fontSize = '40px';
    const tag2 = node(root, 'tag', '再用一次分配律', PX, 445, 0.5, 0.5);
    // 展开式：一项对着一块
    const row = node(root, 'row terms', `<span class="pt opx">=</span>` + AREAS.map((a, i) => `${i ? '<span class="pt plus">+</span>' : ''}<span class="pt tm c-${'abcd'[i]}">${a}</span>`).join(''), PX, 468, 0.5, 0.5);
    anim(row, { o: 1 });
    const eq = row.children[0];
    const plus = [...row.querySelectorAll('.plus')];
    const tms = [...row.querySelectorAll('.tm')];
    // 合并以前数项数：两个二项式四项，一个三项式乘一个二项式六项
    const cnts = [
      node(root, 'cnt', `<span class="grid c22">${'<b></b>'.repeat(4)}</span><span>2 × 2 = 4 项</span>`, PX, 262, 0.5, 0.5),
      node(root, 'cnt', `<span class="grid c32">${'<b></b>'.repeat(6)}</span><span>3 × 2 = 6 项</span>`, PX, 360, 0.5, 0.5),
    ];
    const res = node(root, 'exp', '<span class="opx">=</span> <span class="hi">3a<sup>2</sup> <span class="opx">+</span> 11ab <span class="opx">+</span> 6b<sup>2</sup></span>', PX, 540, 0.5, 0.5);
    res.style.fontSize = '44px';
    return {
      update(t) {
        const o = rise(t, t0, 0.5);
        const cov = rise(t, tM, 0.45) * (1 - rise(t, tBack, 0.4));
        // 两次分配律时上排、下排分别亮；2ab 和 9ab 是同类项，两块一起亮
        const rTop = pulse(t, tR1, 1.6);
        const rBot = pulse(t, tR2, 1.8);
        const same = pulse(t, tSame, 2.4);
        KEYS.forEach((k, i) => {
          const area = rise(t, tT[i], 0.4);
          const h = 0.2 + 0.3 * area + 0.25 * (i < 2 ? rTop : rBot) + (i === 0 || i === 3 ? 0.25 * same : 0) + 0.15 * pulse(t, tAll, 1.2);
          block(fx, g, BLK[k], k, { fill: h, line: 1, o });
          show(names[i], seen(t, t0 + 0.1 + i * 0.12, 0.35), o * (1 - area), { dy: 10, from: 0.6 });
          showBump(areas[i], area, o, t, tT[i], { dy: 10, amount: 0.08 });
        });
        dimH(fx, X(0), X(5), g.y - 22, o * (1 - 0.6 * cov)); // 上面那条边先画成一整条，m 盖在上面
        dimV(fx, Y(0), Y(1), g.x - 22, o);
        dimV(fx, Y(1), Y(4), g.x - 22, o);
        dTop.forEach((n, i) => show(n, seen(t, t0 + i * 0.1), o * (1 - cov), { dy: 6 }));
        dLeft.forEach((n, i) => show(n, seen(t, t0 + 0.1 + i * 0.1), o, { dy: 6 }));
        anim(cover, { o: cov });
        // 右边：式子怎样一步一步变
        const back = rise(t, tBack, 0.4);
        const pOut = 1 - rise(t, tC1 - 0.3, 0.4); // 数项数时上面的式子退场
        show(top0, seen(t, tT0), pOut * Math.min(1, 1 - rise(t, tM, 0.3) + back), { dy: 10 });
        show(top1, seen(t, tM + 0.1), (1 - back) * pOut, { dy: 10 });
        show(kind0, seen(t, tK0), pOut * Math.min(1, 1 - rise(t, tK1, 0.3) + back), { dy: 8 });
        show(kind1, seen(t, tK1), (1 - back) * pOut, { dy: 8 });
        show(ask, seen(t, tAsk), 1 - rise(t, tM - 0.2, 0.3), { dy: 10, from: 0.6 });
        show(l1, seen(t, tDist), 1 - rise(t, tBack, 0.3), { dy: 10 });
        show(l2, seen(t, tBack + 0.25), pOut * (1 - rise(t, tFour - 0.3, 0.3)), { dy: 10 });
        show(tag2, seen(t, tL2), 1 - rise(t, tFour - 0.3, 0.3), { dy: 8 });
        show(eq, seen(t, tFour), 1, { dy: 0 });
        plus.forEach((n, i) => show(n, seen(t, tT[i + 1]), 1, { dy: 0 }));
        tms.forEach((n, i) => showBump(n, seen(t, tT[i]), 1, t, tT[i], { dy: 8, amount: 0.08 }));
        tms.forEach((n, i) => n.classList.toggle('is-hi', (i === 0 || i === 3) && same > 0.02));
        cnts.forEach((n, i) => show(n, seen(t, [tC1, tC2][i]), 1 - rise(t, tSame - 0.4, 0.3), { dy: 10, from: 0.9 }));
        show(res, seen(t, tMerge), 1, { dy: 12, from: 0.85 });
        return '多项式与多项式相乘';
      },
    };
  },
};

// ---------- 第 7 场 边长里有减法：风景画 ----------

const minus = {
  id: 'minus',
  make({ root, fx, at, span }) {
    const t0 = span('l26')[0] + 0.4;
    const tLa = at('l26', '长 a 米');
    const tLb = at('l26', '宽 b 米');
    const tM = at('l26', '留出宽 x');
    const tPic = at('l26', '中间画面');
    const tAsk = at('l26', '面积是多少');
    const t27 = span('l27')[0];
    const tIa = at('l27', '长是 a 减 2x');
    const tIb = at('l27', '宽是 b 减 2x');
    const tF = at('l27', '面积是');
    const c = [at('l28', 'a 乘 b'), at('l28', 'a 乘负 2x'), at('l28', '负 2x 乘 b'), at('l28', '负 2x 乘负 2x')];
    const r = [at('l28', '等于 ab'), at('l28', '减 2ax'), at('l28', '减 2bx'), at('l28', '加 4 x')];
    const tSmall = at('l29', '往小里减');
    const tWhy = at('l29', '多出加');
    const tTB = at('l29', '上下两条');
    const tLR = at('l29', '左右两条');
    const tCor = at('l29', '四个角');
    const tBack = at('l29', '加回来');

    const g = { x: 250, y: 215, w: 470, h: 330 };
    const MX = 58;
    const MY = 50;
    const inn = { x: g.x + MX, y: g.y + MY, w: g.w - 2 * MX, h: g.h - 2 * MY };
    const dT = node(root, 'dim', 'a', g.x + g.w / 2, 168, 0.5, 0.5);
    const dL = node(root, 'dim', 'b', g.x - 24, g.y + g.h / 2, 1, 0.5);
    const dxT = node(root, 'dim c-hi', 'x', g.x + MX / 2, 168, 0.5, 0.5);
    const dxL = node(root, 'dim c-hi', 'x', g.x - 24, g.y + MY / 2 + 12, 1, 0.5);
    const pic = node(root, 'chip sm', '画面', g.x + g.w / 2, inn.y + inn.h - 26, 0.5, 0.5);
    const ask = node(root, 'chip', '面积 = ？', g.x + g.w / 2, g.y + g.h / 2, 0.5, 0.5);
    const iT = node(root, 'in-dim', `a${MINUS}2x`, inn.x + inn.w / 2, inn.y + 24, 0.5, 0.5);
    const iL = node(root, 'in-dim', `<span class="rot">b${MINUS}2x</span>`, inn.x + 24, inn.y + inn.h / 2, 0.5, 0.5);
    const labTB = node(root, 'in-dim', `a · 2x`, g.x + g.w / 2, g.y + MY / 2, 0.5, 0.5);
    const labLR = node(root, 'in-dim', `<span class="rot">2x · b</span>`, g.x + MX / 2, g.y + g.h / 2, 0.5, 0.5);

    const PX = 1010;
    const form = node(root, 'exp', `(a${MINUS}2x)(b${MINUS}2x)`, PX, 238, 0.5, 0.5);
    form.style.fontSize = '56px';
    // 乘法表：一头是 a、−2x，另一头是 b、−2x
    const CX = [880, 990, 1132];
    const CY = [326, 388, 450];
    const th = [['×', 0, 0], ['b', 0, 1], [`${MINUS}2x`, 0, 2], ['a', 1, 0], [`${MINUS}2x`, 2, 0]].map(([s, i, j]) => node(root, 'tbl-h', s, CX[j], CY[i], 0.5, 0.5));
    const cells = [['ab', '', 1, 1], [`${MINUS}2ax`, 'neg', 1, 2], [`${MINUS}2bx`, 'neg', 2, 1], [`+4x<sup>2</sup>`, 'hi', 2, 2]].map(([s, cls, i, j]) => node(root, `exp cell ${cls}`, s, CX[j], CY[i], 0.5, 0.5));
    const resRow = node(root, 'row res', `<span class="pt opx">=</span><span class="pt">ab</span><span class="pt neg">${MINUS}2ax</span><span class="pt neg">${MINUS}2bx</span><span class="pt hi">+4x<sup>2</sup></span>`, PX, 524, 0.5, 0.5);
    anim(resRow, { o: 1 });
    const rts = [...resRow.querySelectorAll('.pt')];
    const CORNERS = [
      [g.x, g.y],
      [g.x + g.w - MX, g.y],
      [g.x, g.y + g.h - MY],
      [g.x + g.w - MX, g.y + g.h - MY],
    ];
    const x2 = CORNERS.map(([x, y]) => node(root, 'x2', '2 次', x + MX / 2, y + MY / 2, 0.5, 0.5));
    const R = [245, 155, 176];
    return {
      update(t) {
        const o = rise(t, t0, 0.5);
        const margin = rise(t, tM, 0.5);
        const picGlow = Math.max(pulse(t, tPic, 1.6), pulse(t, tSmall, 1.6));
        // 四项各对着哪一块：ab 是整张，a·(−2x) 是上下两条，(−2x)·b 是左右两条，(−2x)·(−2x) 是四个角
        const hW = pulse(t, c[0], 1.0);
        const hTB = Math.max(pulse(t, c[1], 1.0), pulse(t, tTB, 1.8));
        const hLR = Math.max(pulse(t, c[2], 1.0), pulse(t, tLR, 1.8));
        const hCo = Math.max(pulse(t, c[3], 1.0), pulse(t, tCor, 2.0), pulse(t, tBack, 0.8));
        plain(fx, g.x, g.y, g.w, g.h, { fill: 0.1 + 0.14 * margin, rgb: [188, 171, 198], stroke: '#bcabc6', lw: 2.5, o });
        picture(fx, inn, o);
        plain(fx, inn.x, inn.y, inn.w, inn.h, { stroke: '#bcabc6', lw: 2, o });
        // 上下两条按长 a 算、左右两条按宽 b 算，四个角被盖了两层
        const ov = (x, y, w, h, rgb, a) => plain(fx, x, y, w, h, { fill: a, rgb, lw: 0, o: 1 });
        ov(g.x, g.y, g.w, MY, R, 0.5 * hTB);
        ov(g.x, g.y + g.h - MY, g.w, MY, R, 0.5 * hTB);
        ov(g.x, g.y, MX, g.h, R, 0.5 * hLR);
        ov(g.x + g.w - MX, g.y, MX, g.h, R, 0.5 * hLR);
        CORNERS.forEach(([x, y]) => {
          ov(x, y, MX, MY, [233, 179, 33], 0.8 * hCo);
          plain(fx, x, y, MX, MY, { stroke: '#e9b321', lw: 3, o: hCo * o });
        });
        plain(fx, g.x, g.y, g.w, g.h, { stroke: '#e9b321', lw: 4, o: hW * o });
        plain(fx, inn.x, inn.y, inn.w, inn.h, { stroke: '#e9b321', lw: 4, o: picGlow * o });
        dimH(fx, g.x, g.x + g.w, g.y - 22, o);
        dimV(fx, g.y, g.y + g.h, g.x - 22, o);
        dimH(fx, g.x, g.x + MX, g.y - 22, o * margin, '#e9b321');
        dimV(fx, g.y, g.y + MY, g.x - 22, o * margin, '#e9b321');
        showBump(dT, seen(t, t0), o, t, tLa);
        showBump(dL, seen(t, t0 + 0.1), o, t, tLb);
        show(dxT, seen(t, tM), o, { dy: 6 });
        show(dxL, seen(t, tM + 0.2), o, { dy: 6 });
        show(pic, seen(t, tPic), o * (1 - 0.6 * Math.max(hW, hTB, hLR)), { dy: 6 });
        show(ask, seen(t, tAsk), 1 - rise(t, t27, 0.3), { dy: 8 });
        show(iT, seen(t, tIa), o, { dy: 6 });
        show(iL, seen(t, tIb), o, { dy: 6 });
        show(labTB, seen(t, tTB), 1 - rise(t, tLR - 0.1, 0.25), { dy: 4 });
        show(labLR, seen(t, tLR), 1 - rise(t, tCor - 0.1, 0.25), { dy: 4 });
        x2.forEach((n, i) => show(n, seen(t, tCor + i * 0.22, 0.3), 1, { dy: 4, from: 0.6 }));
        // 右边：式子和乘法表
        show(form, seen(t, tF), 1, { dy: 10 });
        show(th[1], seen(t, c[0] + 0.2), 1, { dy: 6 });
        show(th[3], seen(t, c[0] + 0.2), 1, { dy: 6 });
        show(th[0], seen(t, c[0] + 0.4), 1, { dy: 6 });
        show(th[2], seen(t, c[1]), 1, { dy: 6 });
        show(th[4], seen(t, c[2]), 1, { dy: 6 });
        cells.forEach((n, i) => showBump(n, seen(t, c[i] + 0.5), 1, t, r[i], { dy: 8, amount: 0.1 }));
        cells[1].classList.toggle('is-hi', pulse(t, tTB, 1.8) > 0.02);
        cells[2].classList.toggle('is-hi', pulse(t, tLR, 1.8) > 0.02);
        cells[3].classList.toggle('is-hi', pulse(t, tWhy, 1.2) > 0.02 || pulse(t, tBack, 1.2) > 0.02);
        show(rts[0], seen(t, r[0]), 1, { dy: 0 });
        [1, 2, 3].forEach((i) => show(rts[i], seen(t, r[i]), 1, { dy: 8 }));
        rts[3].style.setProperty('--s', bump(t, tWhy, 0.14, 0.6) * bump(t, tBack, 0.14, 0.6));
        return '边长里有减法';
      },
    };
  },
};

// ---------- 第 8 场 小结 ----------

const recap = {
  id: 'recap',
  make({ root, at, span }) {
    const rows = [
      ['三种乘法说的是一件事：把没学过的乘法变成学过的', '', span('l30')[0] + 0.4],
      ['单项式 × 单项式：系数、相同字母的幂分别相乘', '2a<sup>2</sup>b · 3ab<sup>2</sup> = 6a<sup>3</sup>b<sup>3</sup>', at('l31', '单项式与单项式相乘')],
      ['单项式 × 多项式：乘每一项，再把积相加', 'a(2b+3a) = 2ab+3a<sup>2</sup>', at('l32', '单项式与多项式相乘')],
      ['多项式 × 多项式：每一项乘每一项', '(a+3b)(2b+3a) = 2ab+3a<sup>2</sup>+6b<sup>2</sup>+9ab', at('l33', '多项式与多项式相乘')],
      ['面积是同一个等式的另一种说法', '整个算 = 分开算', at('l34', '长方形的面积')],
    ];
    const items = rows.map(([s, f, cue], i) => ({
      n: node(root, `recap sm${i === 3 ? ' wide-fx' : ''}`, `<b>0${i + 1}</b><span>${s}</span>${f ? `<span class="fx">${f}</span>` : ''}`, 90, 150 + i * 72),
      cue,
    }));
    const next = node(root, 'next sm', '<span>下一步</span><span>动手 · 接一接、分一分、面积拼图、闯关 →</span>', 90, 540);
    return {
      update(t) {
        items.forEach(({ n, cue }) => show(n, seen(t, cue), 1, { dy: 10 }));
        show(next, seen(t, at('l35', '接下来')), 1, { dy: 10 });
        return '这一节要记住的';
      },
    };
  },
};

start({ script, timing, scenes: [title, field, mono, join, copy, share, poly, minus, recap] });
