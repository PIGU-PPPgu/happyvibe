// 分一分：北师大版七年级下册 1.2「动手」里的小件。单项式乘多项式，用的是分配律：
// 每按一下「分给下一项」，单项式的一份落到多项式的下一项上，下面多出一项积；几项都乘到了，再把每一项算出来。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时按钮的动画立即完成
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MINUS = '\u2212';
const DOT = '·';
const GAP = 6; // 同一排里卡片和符号之间的缝
/** 第几项用哪一种颜色 */
const HUE = ['a', 'b', 'd'];

// ---------- 单项式 ----------

/** c 是系数 [分子, 分母]，v 是各个字母的指数 */
const m = (n, d, v) => ({ c: [n, d], v });
const fmt = (n) => (n < 0 ? `${MINUS}${-n}` : `${n}`);
const gcd = (x, y) => (y ? gcd(y, x % y) : x);
const pow = (k, e) => (e === 1 ? k : `${k}<sup>${e}</sup>`);
/** 分数 n/d 写成课文里的样子 */
const num = (n, d = 1) => {
  const g = gcd(Math.abs(n), d);
  const a = n / g, b = d / g;
  return b === 1 ? fmt(a) : `${a < 0 ? MINUS : ''}${Math.abs(a)}/${b}`;
};
const hasVars = (x) => Object.keys(x.v).length > 0;
const shown = (c) => Math.abs(c[0]) !== 1 || c[1] !== 1; // 系数要不要写出来（单项式只有系数时总要写）

/** 单项式写成课文里的样子。系数是 1 时不写，是 −1 时只写负号；分数系数写成 (1/2)a */
function text(x) {
  let s = '';
  if (x.c[1] !== 1) s = `${x.c[0] < 0 ? MINUS : ''}(${num(Math.abs(x.c[0]), x.c[1])})`;
  else if (shown(x.c) || !hasVars(x)) s = fmt(x.c[0]);
  else if (x.c[0] < 0) s = MINUS;
  for (const [k, e] of Object.entries(x.v)) s += pow(k, e);
  return s;
}
/** 当因式时，系数是负整数的单项式外面加括号 */
const factor = (x) => (x.c[1] === 1 && x.c[0] < 0 && hasVars(x) ? `(${text(x)})` : text(x));
/** 去掉符号的一项：−3y 写成 3y，号另外写在卡片前面 */
const absText = (x) => text({ c: [Math.abs(x.c[0]), x.c[1]], v: x.v });
/** 几项加起来写成一行，各项用自己的符号连接 */
const polyText = (list) => list.map((x, i) => (i ? (x.c[0] < 0 ? MINUS : '+') : '') + absText(x)).join('');

function product(a, b) {
  const n = a.c[0] * b.c[0], d = a.c[1] * b.c[1], g = gcd(Math.abs(n), d);
  const v = {};
  for (const k of new Set([...Object.keys(a.v), ...Object.keys(b.v)])) v[k] = (a.v[k] || 0) + (b.v[k] || 0);
  return { c: [n / g, d / g], v };
}
/** 几个积加起来写成结果：第一项带着自己的符号，后面各项用 + 或 − 连接 */
const joined = (list) =>
  list
    .map((x, i) => {
      const body = absText(x);
      return i === 0 ? (x.c[0] < 0 ? MINUS : '') + body : `${x.c[0] < 0 ? MINUS : '+'}${body}`;
    })
    .join('');

// ---------- 题目 ----------

// k 是单项式，p 是多项式的各项（带着符号），res 是手算的结果，自测拿它和程序算出来的比，再代入数值验一遍。
// last 是单项式写在括号后面；area 不是 null 的题画面积图，里面写每块的名字（各项都是正的题才画）
const PROBLEMS = [
  { k: m(1, 1, { a: 1 }), p: [m(2, 1, { b: 1 }), m(3, 1, { a: 1 })], res: '2ab+3a<sup>2</sup>', area: ['A', 'B'] },
  { k: m(-6, 1, { x: 1 }), p: [m(1, 1, { x: 1 }), m(-3, 1, { y: 1 })], res: `${MINUS}6x<sup>2</sup>+18xy`, area: null },
  { k: m(3, 1, { a: 1 }), p: [m(1, 1, { a: 1 }), m(2, 1, { b: 1 }), m(1, 1, { c: 1 })], res: '3a<sup>2</sup>+6ab+3ac', area: [] },
  { k: m(5, 1, { x: 1 }), p: [m(2, 1, { x: 2 }), m(-3, 1, { x: 1 }), m(4, 1, {})], res: `10x<sup>3</sup>${MINUS}15x<sup>2</sup>+20x`, area: null },
  { k: m(-2, 1, { a: 2 }), p: [m(1, 2, { a: 1, b: 1 }), m(1, 1, { b: 2 })], res: `${MINUS}a<sup>3</sup>b${MINUS}2a<sup>2</sup>b<sup>2</sup>`, area: null },
  { k: m(1, 2, { x: 1, y: 2 }), p: [m(1, 2, { x: 2, y: 1 }), m(-6, 1, { x: 1, y: 1 })], res: `(1/4)x<sup>3</sup>y<sup>3</sup>${MINUS}3x<sup>2</sup>y<sup>3</sup>`, area: null, last: true },
];
/** 用数检验时每个字母取的值 */
const VALUES = { a: 2, b: 3, c: 5, x: 2, y: 3, z: 5 };
/** 代入数值，写成 [分子, 分母] */
function value(x) {
  let n = Math.abs(x.c[0]), d = x.c[1];
  for (const [k, e] of Object.entries(x.v)) n *= VALUES[k] ** e;
  return [x.c[0] < 0 ? -n : n, d];
}
const frac = (n, d) => {
  const g = gcd(Math.abs(n), d);
  return [n / g, d / g];
};
const addF = (q, r) => frac(q[0] * r[1] + r[0] * q[1], q[1] * r[1]);

/** 原来的式子：a(2b+3a) 或 (x²y+xy²)·(1/2)xy² */
const orig = (p) => (p.last ? `(${polyText(p.p)})${DOT}${factor(p.k)}` : `${text(p.k)}(${polyText(p.p)})`);

// ---------- 界面上的几块 ----------

const board = $('#board'), areaEl = $('#area'), noareaEl = $('#noarea'), formulaEl = $('#formula'), realEl = $('#real'), lineEl = $('#line');
const sliderEl = $('#slider'), rangeEl = $('#t'), outEl = $('#outT'), goEl = $('#go'), listEl = $('#list');
const state = { i: 0, t: 0, tile: 52 };
const cur = () => PROBLEMS[state.i];
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);
const plain = (s) => s.replace(/<[^>]+>/g, '');
/** SVG 里的文字不认 <sup>，上标改用现成的上标数字 */
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const svgText = (html) => html.replace(/<sup>(\d+)<\/sup>/g, (_, d) => [...d].map((c) => SUP[c]).join(''));

let T = []; // 每一项：t 这一项，r 这一项的积，hue 颜色
let monoEl, openEl, closeEl, dotEl;
let copyEls = [], termEls = [], prodEls = [], signEls = [null], cellGs = []; // signEls[j] 是第 j+1 项前面的号
let F = null; // 一排里各个东西的站位

/** 题目换了：重搭台面 */
function build() {
  const p = cur();
  T = p.p.map((t, j) => ({ t, r: product(p.k, t), hue: HUE[j] }));
  const tile = (cls, hue, html, data) => `<i class="${cls} is-${hue}" ${data}>${html}</i>`;
  const kTile = p.last ? factor(p.k) : text(p.k);
  let row = p.last ? '<span class="sh-glyph" data-g="open">(</span>' : tile('sh-tile', 'c', kTile, 'data-g="mono"');
  if (!p.last) row += '<span class="sh-glyph" data-g="open">(</span>';
  T.forEach((c, j) => {
    if (j) row += `<span class="sh-glyph" data-sign="${j + 1}" style="--on:var(--isl-${c.hue}-edge)">${c.t.c[0] < 0 ? MINUS : '+'}</span>`;
    row += tile('sh-tile', c.hue, absText(c.t), `data-term="${j + 1}"`);
  });
  row += '<span class="sh-glyph" data-g="close">)</span>';
  if (p.last) row += `<span class="sh-glyph" data-g="dot">${DOT}</span>` + tile('sh-tile', 'c', kTile, 'data-g="mono"');
  // 落到每一项上的那一份单项式
  T.forEach((_, j) => {
    row += tile('sh-copy', 'c', kTile, `data-copy="${j + 1}"`);
  });
  // 每一项的积：两层叠在一起，先写 a·2b，最后一步换成 2ab
  T.forEach((c, j) => {
    row += `<i class="sh-prod is-${c.hue}" data-prod="${j + 1}"><span class="sh-u">${factor(p.k)}${DOT}${factor(c.t)}</span><span class="sh-s">${text(c.r)}</span></i>`;
  });
  board.innerHTML = row;
  monoEl = board.querySelector('[data-g="mono"]');
  openEl = board.querySelector('[data-g="open"]');
  closeEl = board.querySelector('[data-g="close"]');
  dotEl = board.querySelector('[data-g="dot"]');
  signEls = [null, ...board.querySelectorAll('[data-sign]')];
  termEls = [...board.querySelectorAll('[data-term]')];
  copyEls = [...board.querySelectorAll('[data-copy]')];
  prodEls = [...board.querySelectorAll('[data-prod]')];
}

/** 面积图：宽是单项式，长是多项式的各项，每一块的面积是一项积 */
function paintArea() {
  const p = cur(), n = T.length;
  cellGs = [];
  if (!p.area) {
    areaEl.hidden = true;
    noareaEl.hidden = false;
    areaEl.innerHTML = '';
    return;
  }
  noareaEl.hidden = true;
  areaEl.hidden = false;
  const L = 46, TOP = 48, H = 76, inner = 248, seg = inner / n;
  // 尺寸线：离边 12，两端各一小道，字写在离图远的那一侧
  const dim = (a, b, at, label, horizontal, k = 0) => {
    const off = 12 + k * 17;
    const [x1, y1, x2, y2] = horizontal ? [a, at - off, b, at - off] : [at - off, a, at - off, b];
    const tick = (x, y) => `<line class="sh-dim" x1="${x - (horizontal ? 0 : 4)}" y1="${y - (horizontal ? 4 : 0)}" x2="${x + (horizontal ? 0 : 4)}" y2="${y + (horizontal ? 4 : 0)}"/>`;
    const mid = (a + b) / 2;
    const word = horizontal
      ? `<text class="sh-tx" x="${mid}" y="${at - off - 6}" text-anchor="middle">${svgText(label)}</text>`
      : `<text class="sh-tx" x="${at - off - 6}" y="${mid}" text-anchor="end" dominant-baseline="central">${svgText(label)}</text>`;
    return `<line class="sh-dim" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>${tick(x1, y1)}${tick(x2, y2)}${word}`;
  };
  let out = '';
  T.forEach((c, j) => {
    const x = L + seg * j, cx = x + seg / 2, named = !!p.area[j];
    out += `<g class="sh-cellg is-${c.hue}" data-cell="${j + 1}"><rect class="sh-cell" x="${x}" y="${TOP}" width="${seg}" height="${H}" rx="3"/>`;
    if (named) out += `<text class="sh-name" x="${cx}" y="${TOP + H / 2 - 10}" text-anchor="middle">${p.area[j]}</text>`;
    const y = TOP + H / 2 + (named ? 16 : 5);
    out += `<text class="sh-tx sh-au" x="${cx}" y="${y}" text-anchor="middle">${svgText(`${factor(p.k)}${DOT}${factor(c.t)}`)}</text>`;
    out += `<text class="sh-tx sh-as" x="${cx}" y="${y}" text-anchor="middle">${svgText(text(c.r))}</text></g>`;
    out += dim(x, x + seg, TOP, absText(c.t), true);
  });
  out += `<rect class="sh-edge" x="${L}" y="${TOP}" width="${inner}" height="${H}" rx="3"/>`;
  out += dim(L, L + inner, TOP, polyText(p.p), true, 1);
  out += dim(TOP, TOP + H, L, text(p.k), false);
  areaEl.innerHTML = out;
  cellGs = [...areaEl.querySelectorAll('[data-cell]')];
}

/** 式子：原式、分给每一项的积、结果。后两段跟着滑杆一段一段亮 */
function paintFormula() {
  const p = cur();
  const pill = (c, html) => `<span class="sh-pill" style="--p-fill:var(--isl-${c.hue});--p-ink:var(--isl-${c.hue}-ink)">${html}</span>`;
  formulaEl.innerHTML =
    `<span class="sh-f0">${orig(p)}</span>` +
    T.map((c, j) => `<span class="sh-f1" data-f="${j + 1}">${j ? '+' : '='} ${pill(c, `${factor(p.k)}${DOT}${factor(c.t)}`)}</span>`).join('') +
    `<span class="sh-f2">= ${joined(T.map((c) => c.r))}</span>`;
}

/** 用数检验：到最后一步才出来 */
function realText() {
  const p = cur();
  const vs = [...new Set([...Object.keys(p.k.v), ...p.p.flatMap((t) => Object.keys(t.v))])].map((k) => `${k} = ${VALUES[k]}`);
  const kv = value(p.k), tv = p.p.map(value), rv = p.p.map((t) => value(product(p.k, t)));
  let L = [0, 1], R = [0, 1];
  for (const v of tv) L = addF(L, v);
  for (const v of rv) R = addF(R, v);
  L = frac(L[0] * kv[0], L[1] * kv[1]);
  const ok = L[0] * R[1] === R[0] * L[1];
  const sgn = (v, i) => (i ? (v[0] < 0 ? MINUS : '+') : '') + num(Math.abs(v[0]), v[1]);
  return `用数检验：取 ${vs.join('，')}。左边 = ${num(...kv)}×(${tv.map(sgn).join('')}) = ${num(...L)}；右边 = ${rv.map(sgn).join('')} = ${num(...R)}。${ok ? '对上了。' : '对不上。'}`;
}

/** 讲解的字：走到哪一步说哪一步 */
function lineText() {
  const p = cur(), n = T.length, s = Math.min(n + 1, Math.floor(state.t + 0.25));
  if (s === 0) return `${p.last ? factor(p.k) : text(p.k)} 要去乘括号里的每一项。多项式有 ${n} 项，就乘 ${n} 次。`;
  if (s <= n) {
    const c = T[s - 1];
    const both = `${factor(p.k)}${DOT}${factor(c.t)}`;
    const one = c.t.c[0] < 0 ? `第 ${s} 项前面是减号，带着负号去乘：${both}。${p.k.c[0] < 0 ? '两个负号，积是正的。' : '一个负号，积是负的。'}` : `第 ${s} 项：${both}。`;
    return s === n ? `${one}${n} 项都乘到了，合并以前积有 ${n} 项。` : `${one}还有 ${n - s} 项没乘到。`;
  }
  const pairs = T.map((c) => `${factor(p.k)}${DOT}${factor(c.t)} = ${text(c.r)}`).join('，');
  return `${pairs}。结果是 ${joined(T.map((c) => c.r))}。`;
}

const place = (el, p, extra = '') => {
  el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)${extra}`;
};

/** 一排放得下：卡片跟着台面的宽窄变大变小；一项的积可能比这一项宽，按宽的那个留位置 */
function layout() {
  const p = cur(), n = T.length;
  const W = board.clientWidth;
  const setTile = (v) => {
    state.tile = v;
    board.style.setProperty('--tile', `${v}px`);
  };
  const w = (el) => (el ? el.offsetWidth : 0);
  const measure = () => {
    const colW = T.map((_, j) => Math.max(w(termEls[j]), w(prodEls[j])));
    const fixed = w(monoEl) + w(openEl) + w(closeEl) + w(dotEl) + signEls.reduce((s, el) => s + w(el), 0);
    return { colW, total: fixed + colW.reduce((s, v) => s + v, 0) + GAP * (2 * n + 1 + (p.last ? 1 : 0)) };
  };
  const max = W < 420 ? 46 : 54;
  setTile(max);
  let s = measure();
  if (s.total > W - 12) {
    setTile(Math.max(28, Math.floor((max * (W - 12)) / s.total)));
    s = measure();
  }
  const C = state.tile * 0.7;
  const yc = 6 + C / 2;
  const yp = 6 + C + 10 + state.tile / 2;
  const yr = 6 + C + 10 + state.tile + 12 + state.tile / 2;
  board.style.height = `${yr + state.tile / 2 + 6}px`;
  let x = (W - s.total) / 2;
  const at = (el, y) => {
    const width = el.offsetWidth;
    const pos = { x: x + width / 2, y };
    x += width + GAP;
    place(el, pos);
    return pos;
  };
  const P = { cols: [] };
  if (p.last) P.open = at(openEl, yp);
  else {
    P.mono = at(monoEl, yp);
    P.open = at(openEl, yp);
  }
  s.colW.forEach((cw, j) => {
    if (j) P[`sign${j + 1}`] = at(signEls[j], yp);
    P.cols.push({ x: x + cw / 2, y: yp });
    place(termEls[j], P.cols[j]);
    x += cw + GAP;
  });
  P.close = at(closeEl, yp);
  if (p.last) {
    P.dot = at(dotEl, yp);
    P.mono = at(monoEl, yp);
  }
  F = { P, yc, yp, yr };
}

/** 滑杆在 t（0 到 n+1）：每走一格，单项式的一份落到一项上，下面多一项积；最后一格把积算出来 */
function setT(t) {
  const n = T.length;
  state.t = Math.max(0, Math.min(n + 1, t));
  const shownAt = (k) => smooth(clamp01((state.t - (k - 0.5)) / 0.5)); // 第 k 项的积什么时候冒出来
  if (F) {
    const src = F.P.mono;
    T.forEach((_, j) => {
      const k = j + 1;
      const u = smooth(clamp01(state.t - (k - 1))); // 这一份飞过去
      const v = shownAt(k);
      place(copyEls[j], { x: src.x + (F.P.cols[j].x - src.x) * u, y: src.y + (F.yc - src.y) * u }, ` scale(${0.6 + 0.4 * u})`);
      copyEls[j].style.opacity = String(clamp01(u * 8));
      place(prodEls[j], { x: F.P.cols[j].x, y: F.yr }, ` scale(${0.7 + 0.3 * v})`);
      prodEls[j].style.opacity = String(v);
    });
    const w = smooth(clamp01(state.t - n)); // 最后一格：a·2b 换成 2ab
    prodEls.forEach((el) => {
      el.querySelector('.sh-u').style.opacity = String(1 - w);
      el.querySelector('.sh-s').style.opacity = String(w);
    });
    // 单项式落到带减号的那一项上，前面的减号亮起来
    signEls.forEach((el, j) => el && el.classList.toggle('is-on', state.t >= j + 0.5));
    cellGs.forEach((g, j) => {
      const lit = state.t >= j + 0.75;
      g.classList.toggle('is-lit', lit);
      g.querySelector('.sh-au').style.opacity = lit ? String(1 - w) : '0';
      g.querySelector('.sh-as').style.opacity = lit ? String(w) : '0';
    });
  }
  formulaEl.querySelectorAll('[data-f]').forEach((el, j) => {
    el.style.opacity = String(shownAt(j + 1));
  });
  formulaEl.querySelector('.sh-f2').style.opacity = String(smooth(clamp01(state.t - n)));
  const done = state.t >= n + 1 - 1e-6;
  realEl.innerHTML = done ? realText() : '';
  lineEl.innerHTML = lineText();
  const target = done ? 0 : Math.floor(state.t + 1e-6) + 1; // 按一下走到哪个站位
  const s = Math.min(n + 1, Math.floor(state.t + 0.25));
  rangeEl.max = String(n + 1);
  rangeEl.value = String(state.t);
  sliderEl.style.setProperty('--pg-slider-end', `${(state.t / (n + 1)) * 100}%`);
  outEl.textContent = s === 0 ? '还没分' : s <= n ? `分了 ${s} 项` : '算出来';
  goEl.querySelector('span').textContent = target === 0 ? '还原' : target > n ? '算出来' : '分给下一项';
}

function paintList() {
  listEl.innerHTML = PROBLEMS.map((p, i) => `<button type="button" class="sh-pick" data-p="${i}" aria-pressed="${i === state.i}">${orig(p)}</button>`).join('');
}

function render() {
  build();
  layout();
  paintArea();
  paintFormula();
  paintList();
  setT(state.t);
}
function relayout() {
  layout();
  setT(state.t);
}

// ---------- 事件 ----------

let raf = 0;
/** 按一下按钮：走到下一个站位（分给下一项 … 算出来 → 还原） */
function step() {
  cancelAnimationFrame(raf);
  const n = T.length;
  const target = state.t >= n + 1 - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1;
  if (INSTANT || STILL) return setT(target);
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数
  const from = state.t, t0 = performance.now(), dur = 560;
  const tick = () => {
    const u = clamp01((performance.now() - t0) / dur);
    setT(from + (target - from) * smooth(u));
    if (u < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
goEl.addEventListener('click', step);
listEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-p]');
  if (!btn || Number(btn.dataset.p) === state.i) return;
  cancelAnimationFrame(raf);
  state.i = Number(btn.dataset.p);
  state.t = 0;
  render();
});
// 手一碰滑杆，按钮带出来的滑动就停
rangeEl.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
rangeEl.addEventListener('input', (e) => {
  cancelAnimationFrame(raf);
  setT(Number(e.target.value));
});
new ResizeObserver(relayout).observe(board);
document.fonts?.ready.then(relayout);

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：i=第几题，t=滑杆的位置
if (Q.has('pv') || INSTANT) {
  window.__dbg = { state, T, PROBLEMS, product, text, factor, value, joined, orig, realText, render, relayout, setT, step };
  if (Q.has('pv')) {
    state.i = Math.max(0, Math.min(PROBLEMS.length - 1, Number(Q.get('i')) || 0));
    state.t = Q.has('t') ? Math.max(0, Number(Q.get('t'))) : 0;
    render();
  }
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const center = (el) => {
    const r = el.getBoundingClientRect(), b = board.getBoundingClientRect();
    return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width };
  };
  const op = (el) => el.style.opacity;
  const COUNT = [2, 2, 3, 3, 2, 2];

  PROBLEMS.forEach((p, i) => {
    state.i = i;
    state.t = 0;
    render();
    const n = p.p.length;
    check(`第 ${i + 1} 题：多项式有 ${COUNT[i]} 项，单项式有 ${COUNT[i]} 份，积有 ${COUNT[i]} 个`, termEls.length === COUNT[i] && copyEls.length === COUNT[i] && prodEls.length === COUNT[i] && !!monoEl && formulaEl.querySelector('.sh-f0').innerHTML === orig(p), `${termEls.length} ${copyEls.length} ${prodEls.length}`);
    // 一排里从左到右的次序
    const seq = [];
    if (!p.last) seq.push(monoEl);
    seq.push(openEl);
    T.forEach((_, j) => {
      if (j) seq.push(signEls[j]);
      seq.push(termEls[j]);
    });
    seq.push(closeEl);
    if (p.last) seq.push(dotEl, monoEl);
    const xs = seq.map((el) => center(el).x);
    const ordered = xs.slice(1).every((x, j) => x > xs[j]);
    const y0 = center(termEls[0]).y;
    check(`第 ${i + 1} 题：开头时原来的式子在一排上，单项式在${p.last ? '括号后面' : '最前面'}，还没分`, ordered && seq.every((el) => Math.abs(center(el).y - y0) < 0.5) && copyEls.every((el) => op(el) === '0') && prodEls.every((el) => op(el) === '0') && outEl.textContent === '还没分' && goEl.textContent === '分给下一项' && lineEl.textContent.includes(`多项式有 ${n} 项`) && Number(rangeEl.max) === n + 1, seq.map((el) => el.innerHTML).join(' '));
    // 一步一步分下去
    let ok = true, detail = '';
    for (let k = 1; k <= n; k++) {
      state.t = k;
      setT(k);
      const c = center(copyEls[k - 1]), term = center(termEls[k - 1]), prod = center(prodEls[k - 1]), mono = center(monoEl);
      const landed = Math.abs(c.x - term.x) < 0.5 && c.y < term.y - 20 && Math.abs(prod.x - term.x) < 0.5 && prod.y > term.y + 20 && op(copyEls[k - 1]) === '1' && op(prodEls[k - 1]) === '1';
      const u = prodEls[k - 1].querySelector('.sh-u'), s = prodEls[k - 1].querySelector('.sh-s');
      const written = u.innerHTML === `${factor(p.k)}·${factor(T[k - 1].t)}` && op(u) === '1' && op(s) === '0';
      const later = copyEls.slice(k).every((el) => op(el) === '0') && prodEls.slice(k).every((el) => op(el) === '0');
      const fs = [...formulaEl.querySelectorAll('[data-f]')];
      const f = op(fs[k - 1]) === '1' && fs.slice(k).every((el) => op(el) === '0');
      const still = Math.abs(mono.y - y0) < 0.5 && op(monoEl) !== '0';
      if (!(landed && written && later && f && still)) {
        ok = false;
        detail = `第 ${k} 步 ${landed} ${written} ${later} ${f} ${still}`;
      }
    }
    const countText = `${n} 项都乘到了，合并以前积有 ${n} 项。`;
    check(`第 ${i + 1} 题：每按一下，一份单项式落到下一项上，下面多出一项积`, ok && outEl.textContent === `分了 ${n} 项` && lineEl.textContent.endsWith(countText) && goEl.textContent === '算出来' && realEl.textContent === '', detail || lineEl.textContent);
    // 积一排放得下、不重叠
    const pcs = prodEls.map(center);
    const noOverlap = pcs.slice(1).every((c, j) => c.x - c.w / 2 >= pcs[j].x + pcs[j].w / 2 - 0.5);
    const first = center(seq[0]), lastEl = center(seq[seq.length - 1]);
    check(`第 ${i + 1} 题：一排放得下，积和积不重叠`, board.scrollWidth <= board.clientWidth + 1 && noOverlap && first.x - first.w / 2 >= -0.5 && lastEl.x + lastEl.w / 2 <= board.clientWidth + 0.5, `${board.scrollWidth} / ${board.clientWidth} 积宽 ${pcs.map((c) => c.w).join(',')}`);
    // 最后一步算出来
    state.t = n + 1;
    setT(n + 1);
    const res = joined(T.map((c) => c.r));
    check(`第 ${i + 1} 题：算出来是 ${plain(p.res)}，和我手算的一样`, res === p.res && prodEls.every((el, j) => op(el.querySelector('.sh-s')) === '1' && op(el.querySelector('.sh-u')) === '0' && el.querySelector('.sh-s').innerHTML === text(T[j].r)) && formulaEl.querySelector('.sh-f2').innerHTML === `= ${p.res}` && op(formulaEl.querySelector('.sh-f2')) === '1' && lineEl.textContent.endsWith(`结果是 ${plain(p.res)}。`) && goEl.textContent === '还原' && outEl.textContent === '算出来' && realEl.textContent !== '', res);
    check(`第 ${i + 1} 题：代入数值，两边的值相等`, realText().endsWith('对上了。') && realEl.textContent === realText() && formulaEl.querySelectorAll('[data-f]').length === n, realEl.textContent);
    if (p.area) {
      const lit = cellGs.length === n && cellGs.every((g) => g.classList.contains('is-lit')) && cellGs.every((g, j) => g.querySelector('.sh-as').textContent === svgText(text(T[j].r)) && op(g.querySelector('.sh-as')) === '1');
      const names = p.area.length ? cellGs.every((g, j) => g.querySelector('.sh-name').textContent === p.area[j]) : cellGs.every((g) => !g.querySelector('.sh-name'));
      check(`第 ${i + 1} 题：面积图有 ${n} 块，都亮了，每块写着这一项的积`, !areaEl.hidden && noareaEl.hidden && lit && names && areaEl.querySelectorAll('.sh-cell').length === n, cellGs.map((g) => g.textContent).join(' '));
    } else {
      check(`第 ${i + 1} 题：带负号或分数，不画面积图`, areaEl.hidden && !noareaEl.hidden && cellGs.length === 0 && noareaEl.textContent === '这一题带负号或分数，不画面积图');
    }
  });

  // 面积图跟着亮
  state.i = 0;
  state.t = 0;
  render();
  const noneLit = cellGs.every((g) => !g.classList.contains('is-lit'));
  state.t = 1;
  setT(1);
  const edges = [...areaEl.querySelectorAll('text.sh-tx')].filter((el) => !el.classList.contains('sh-au') && !el.classList.contains('sh-as')).map((el) => el.textContent).join(' ');
  check('a(2b+3a) 的面积图：宽 a，长分成 2b 和 3a，整个是 2b+3a', edges === '2b 3a 2b+3a a', edges);
  check('分到第 1 项：A 区亮了，写着 a·2b；B 区还没亮', noneLit && cellGs[0].classList.contains('is-lit') && !cellGs[1].classList.contains('is-lit') && cellGs[0].querySelector('.sh-au').textContent === 'a·2b' && cellGs[0].querySelector('.sh-name').textContent === 'A' && cellGs[1].querySelector('.sh-name').textContent === 'B');
  state.t = 3;
  setT(3);
  check('算出来：A 区写 2ab，B 区写 3a²', cellGs[0].querySelector('.sh-as').textContent === '2ab' && cellGs[1].querySelector('.sh-as').textContent === '3a²' && cellGs.every((g) => g.classList.contains('is-lit')));

  // 带负号的项
  state.i = 1;
  state.t = 1;
  render();
  const signOff = signEls[1] && !signEls[1].classList.contains('is-on');
  state.t = 2;
  setT(2);
  check('−6x(x−3y)：落到第二项上，前面的减号亮起来，说带着负号去乘', signOff && signEls[1].classList.contains('is-on') && signEls[1].textContent === MINUS && lineEl.textContent.includes('第 2 项前面是减号，带着负号去乘：(−6x)·(−3y)。两个负号，积是正的。') && prodEls[1].querySelector('.sh-s').innerHTML === '18xy' && formulaEl.querySelector('[data-f="2"]').textContent === '+ (−6x)·(−3y)', lineEl.textContent);
  state.i = 3;
  state.t = 2;
  render();
  check('5x(2x²−3x+4)：单项式是正的、项是负的，积是负的', lineEl.textContent.includes('一个负号，积是负的。') && prodEls[1].querySelector('.sh-s').innerHTML === `${MINUS}15x<sup>2</sup>` && termEls[1].innerHTML === '3x' && termEls[2].innerHTML === '4' && signEls[1].classList.contains('is-on'), lineEl.textContent);
  state.i = 5;
  state.t = 3;
  render();
  check('单项式写在括号后面：((1/2)x²y−6xy)·(1/2)xy²，也一样分', formulaEl.querySelector('.sh-f0').innerHTML === `((1/2)x<sup>2</sup>y${MINUS}6xy)·(1/2)xy<sup>2</sup>` && center(monoEl).x > center(dotEl).x && center(dotEl).x > center(closeEl).x && copyEls.every((el) => el.innerHTML === '(1/2)xy<sup>2</sup>') && formulaEl.querySelector('.sh-f2').innerHTML === `= (1/4)x<sup>3</sup>y<sup>3</sup>${MINUS}3x<sup>2</sup>y<sup>3</sup>` && realText().includes('左边 = 9×(6−36) = −270；右边 = 54−324 = −270'), realText());

  // 按钮、换题
  state.i = 0;
  state.t = 0;
  render();
  step();
  check('按一下：分给第 1 项', state.t === 1 && op(copyEls[0]) === '1' && op(copyEls[1]) === '0' && goEl.textContent === '分给下一项');
  step();
  check('再按一下：分给第 2 项，按钮变成「算出来」', state.t === 2 && op(copyEls[1]) === '1' && goEl.textContent === '算出来' && outEl.textContent === '分了 2 项');
  step();
  check('再按一下：算出来', state.t === 3 && goEl.textContent === '还原' && outEl.textContent === '算出来' && formulaEl.querySelector('.sh-f2').style.opacity === '1');
  step();
  check('再按一下：还原', state.t === 0 && copyEls.every((el) => op(el) === '0') && prodEls.every((el) => op(el) === '0') && goEl.textContent === '分给下一项' && realEl.textContent === '');
  setT(1.5);
  check('滑杆停在半路：按后一下还是分给下一项', goEl.textContent === '分给下一项' && outEl.textContent === '分了 1 项');
  listEl.querySelector('[data-p="2"]').click();
  check('换一题：回到还没分，台面换成新题的', state.i === 2 && state.t === 0 && termEls.length === 3 && formulaEl.querySelector('.sh-f0').innerHTML === '3a(a+2b+c)' && Number(rangeEl.max) === 4 && listEl.querySelectorAll('[aria-pressed="true"]').length === 1 && listEl.querySelector('[aria-pressed="true"]').innerHTML === '3a(a+2b+c)');
  check('六道题都能点', listEl.querySelectorAll('[data-p]').length === 6);

  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  state.i = 0;
  state.t = 0;
  render();
  return { checks };
});
