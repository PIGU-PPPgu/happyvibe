// 接一接：北师大版七年级下册 1.2「动手」里的小件。两个单项式各是一排卡片，一张卡片是一个因式：
// 系数一张，每个字母的幂按个数拆成几张。拖滑杆把两排接成一排，同一个字母的卡片吸到一起（交换律、结合律），
// 再合成结果卡片：系数相乘，同一个字母的指数相加，只在一边有的字母照抄。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时按钮的动画立即完成
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MINUS = '\u2212';
const TIMES = '×';
const GAP = 5; // 卡片之间的缝
/** 第几个字母用哪一种颜色 */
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
/** 系数卡片上的字 */
const coefChip = (c) => num(c[0], c[1]);
/** 系数写在乘式的括号里：负数和分数带括号 */
const coefTerm = (c) => (c[0] < 0 || c[1] !== 1 ? `(${coefChip(c)})` : fmt(c[0]));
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

function product(a, b) {
  const n = a.c[0] * b.c[0], d = a.c[1] * b.c[1], g = gcd(Math.abs(n), d);
  const v = {};
  for (const k of new Set([...Object.keys(a.v), ...Object.keys(b.v)])) v[k] = (a.v[k] || 0) + (b.v[k] || 0);
  return { c: [n / g, d / g], v };
}

// ---------- 题目 ----------

// res 是手算的结果，自测拿它和程序算出来的比，再代入数值验一遍
const PROBLEMS = [
  { a: m(-2, 1, { a: 2, b: 1 }), b: m(3, 1, { a: 1 }), res: `${MINUS}6a<sup>3</sup>b` },
  { a: m(2, 1, { a: 2, b: 1 }), b: m(3, 1, { a: 1, b: 2 }), res: '6a<sup>3</sup>b<sup>3</sup>' },
  { a: m(2, 1, { x: 2, y: 1 }), b: m(3, 1, { x: 1, z: 2 }), res: '6x<sup>3</sup>yz<sup>2</sup>' },
  { a: m(1, 2, { x: 3, y: 1 }), b: m(-4, 1, { x: 1, y: 2 }), res: `${MINUS}2x<sup>4</sup>y<sup>3</sup>` },
  { a: m(-3, 1, { a: 1, b: 1 }), b: m(-2, 1, { a: 2, b: 1, c: 1 }), res: '6a<sup>3</sup>b<sup>2</sup>c' },
  { a: m(2, 3, { a: 2, b: 1 }), b: m(3, 2, { a: 1, b: 2 }), res: 'a<sup>3</sup>b<sup>3</sup>' },
];
/** 用数检验时每个字母取的值 */
const VALUES = { a: 2, b: 3, c: 5, x: 2, y: 3, z: 5 };
/** 代入数值，写成 [分子, 分母] */
function value(x) {
  let n = Math.abs(x.c[0]), d = x.c[1];
  for (const [k, e] of Object.entries(x.v)) n *= VALUES[k] ** e;
  return [x.c[0] < 0 ? -n : n, d];
}

// ---------- 界面上的几块 ----------

const board = $('#board'), formulaEl = $('#formula'), realEl = $('#real'), lineEl = $('#line');
const sliderEl = $('#slider'), rangeEl = $('#t'), outEl = $('#outT'), goEl = $('#go'), listEl = $('#list');
const state = { i: 0, t: 0, chip: 52 };
const cur = () => PROBLEMS[state.i];
const stage = () => (state.t < 0.5 ? 0 : state.t < 1.5 ? 1 : 2);
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const STAGE_NAME = ['分开', '接成一排', '算出来'];
const GO_NAME = ['接成一排', '算出来', '还原'];

let chips = []; // 卡片：{ hue 颜色, side 第几个单项式, letter 字母 }
let groups = []; // 接成一排时的几堆：系数一堆，每个字母一堆
let F = null; // 三个站位
let els = [], resEls = [], capEls = [], timesEl = null;

/** 题目换了：重搭卡片和几堆 */
function build() {
  const p = cur(), R = product(p.a, p.b);
  chips = [];
  const add = (x, side) => {
    if (shown(x.c) || !hasVars(x)) chips.push({ hue: 'c', side, letter: '' });
    for (const [k, e] of Object.entries(x.v)) for (let j = 0; j < e; j++) chips.push({ hue: HUE[Object.keys(R.v).indexOf(k)], side, letter: k });
  };
  add(p.a, 0);
  add(p.b, 1);
  const coef = chips.map((c, i) => (c.hue === 'c' ? i : -1)).filter((i) => i >= 0);
  groups = [];
  if (coef.length) groups.push({ hue: 'c', k: '', idx: coef, cap: '系数', res: coefChip(R.c), one: R.c[0] === 1 && R.c[1] === 1 && hasVars(R) });
  for (const k of Object.keys(R.v)) {
    const ea = p.a.v[k] || 0, eb = p.b.v[k] || 0;
    groups.push({
      hue: HUE[Object.keys(R.v).indexOf(k)],
      k,
      ea,
      eb,
      idx: chips.map((c, i) => (c.letter === k ? i : -1)).filter((i) => i >= 0),
      cap: ea && eb ? `${ea} + ${eb} = ${ea + eb} 个 ${k}` : `${k} 照抄`,
      res: pow(k, ea + eb),
    });
  }
  board.innerHTML =
    '<span class="jn-times" aria-hidden="true">×</span>' +
    chips.map((c, i) => {
      const x = c.side ? p.b : p.a;
      const html = c.hue === 'c' ? coefChip(x.c) : c.letter;
      return `<i class="jn-chip is-${c.hue}" data-i="${i}">${html}</i>`;
    }).join('') +
    groups.map((g, j) => `<i class="jn-chip is-${g.hue} is-done${g.one ? ' is-one' : ''}" data-r="${j}">${g.res}</i><span class="jn-cap" data-g="${j}">${g.cap}</span>`).join('');
  timesEl = board.querySelector('.jn-times');
  els = [...board.querySelectorAll('[data-i]')];
  resEls = [...board.querySelectorAll('[data-r]')];
  capEls = [...board.querySelectorAll('[data-g]')];
}

/** 卡片跟着台面的宽窄变大变小：卡片多就小一点，一排放得下 */
function fit() {
  const n = chips.length, wide = chips.filter((c) => c.hue === 'c').length;
  const room = board.clientWidth - 48 - Math.max(0, groups.length - 1) * 34 - GAP * (n - 1);
  state.chip = Math.max(34, Math.min(62, Math.floor(room / (n + wide * 0.45))));
  board.style.setProperty('--chip', `${state.chip}px`);
}

/** 三个站位：两排分开、接成一排（分堆）、合成结果 */
function layout() {
  const W = board.clientWidth, H = board.clientHeight;
  const G = Math.max(30, state.chip * 0.62);
  const w = els.map((e) => e.offsetWidth);
  const rw = resEls.map((e) => e.offsetWidth);
  const widthOf = (idx) => idx.reduce((s, i) => s + w[i], 0) + GAP * (idx.length - 1);
  /** 从 x0 起向右排一排，返回各卡片中心 */
  const row = (idx, y, x0) => {
    let x = x0;
    return idx.map((i) => {
      const p = { x: x + w[i] / 2, y };
      x += w[i] + GAP;
      return p;
    });
  };
  const set = (arr, idx, pos) => idx.forEach((i, j) => (arr[i] = pos[j]));
  const A = chips.map((c, i) => (c.side === 0 ? i : -1)).filter((i) => i >= 0);
  const B = chips.map((c, i) => (c.side === 1 ? i : -1)).filter((i) => i >= 0);
  // 站位一：两排各自居中，乘号在左边
  const cx = W / 2 + 26, k0 = [];
  set(k0, A, row(A, H * 0.27, cx - widthOf(A) / 2));
  set(k0, B, row(B, H * 0.73, cx - widthOf(B) / 2));
  const times = { x: cx - Math.max(widthOf(A), widthOf(B)) / 2 - 44, y: H / 2 };
  // 站位二：一排，按堆排
  const total = groups.reduce((s, g) => s + widthOf(g.idx), 0) + G * (groups.length - 1);
  const k1 = [], caps = [];
  let x = W / 2 - total / 2;
  for (const g of groups) {
    set(k1, g.idx, row(g.idx, H / 2, x));
    caps.push({ x: x + widthOf(g.idx) / 2, y: H / 2 + state.chip / 2 + 18 });
    x += widthOf(g.idx) + G;
  }
  // 站位三：结果卡片一排；原来的卡片收到自己那一堆的结果上
  let rx = W / 2 - (rw.reduce((s, v) => s + v, 0) + GAP * (rw.length - 1)) / 2;
  const r = rw.map((v) => {
    const p = { x: rx + v / 2, y: H / 2 };
    rx += v + GAP;
    return p;
  });
  const k2 = [];
  groups.forEach((g, j) => set(k2, g.idx, g.idx.map(() => r[j])));
  F = { k0, k1, k2, times, caps, r };
}

/** 式子：原式、分堆的乘积、结果。后两段滑到哪一步亮到哪一步 */
function paintFormula() {
  const p = cur(), R = product(p.a, p.b);
  const pill = (g, html) => `<span class="jn-pill" style="--p-fill:var(--isl-${g.hue});--p-ink:var(--isl-${g.hue}-ink)">${html}</span>`;
  const mid = groups.map((g) => (g.k ? pill(g, g.ea && g.eb ? `(${pow(g.k, g.ea)}·${pow(g.k, g.eb)})` : pow(g.k, g.ea || g.eb)) : pill(g, `[${coefTerm(p.a.c)}${TIMES}${coefTerm(p.b.c)}]`)));
  formulaEl.innerHTML = `<span class="jn-f0">${factor(p.a)} · ${factor(p.b)}</span> <span class="jn-f1">= ${mid.join('·')}</span> <span class="jn-f2">= ${text(R)}</span>`;
}

/** 讲解的字：滑到哪一步说哪一步 */
function lineText() {
  const p = cur(), R = product(p.a, p.b);
  const factors = (x) => {
    const list = shown(x.c) || !hasVars(x) ? [coefChip(x.c)] : [];
    for (const [k, e] of Object.entries(x.v)) for (let j = 0; j < e; j++) list.push(k);
    return list.join('、');
  };
  if (stage() === 0) return `${text(p.a)} 是 ${factors(p.a)} 相乘；${text(p.b)} 是 ${factors(p.b)} 相乘。`;
  const letters = groups.filter((g) => g.k);
  if (stage() === 1) {
    const parts = groups.map((g) => (g.k ? (g.ea && g.eb ? `${g.k} 归一堆，${g.ea} + ${g.eb} = ${g.ea + g.eb} 个 ${g.k}` : `${g.k} 只在一边有，照抄`) : '系数归一堆'));
    return `交换律、结合律：${parts.join('；')}。`;
  }
  const neg = (p.a.c[0] < 0) + (p.b.c[0] < 0);
  const sign = neg === 2 ? '两个负号，积是正的。' : neg === 1 ? '一个负号，积是负的。' : '';
  const coef = groups.find((g) => !g.k);
  const coefText = coef && coef.one ? '系数相乘得 1，结果里不写' : `系数相乘得 ${coefChip(R.c)}`;
  return `${coefText}。${sign}${letters.map((g) => (g.ea && g.eb ? `${g.k} 的指数相加得 ${g.ea + g.eb}` : `${g.k} 照抄`)).join('，')}。结果是 ${text(R)}。`;
}

/** 用数检验：滑到最后一步才出来 */
function realText() {
  const p = cur(), R = product(p.a, p.b);
  const vs = [...new Set([...Object.keys(p.a.v), ...Object.keys(p.b.v)])].map((k) => `${k} = ${VALUES[k]}`);
  const x = value(p.a), y = value(p.b), z = value(R);
  const ok = x[0] * y[0] * z[1] === z[0] * x[1] * y[1];
  return `用数检验：取 ${vs.join('，')}。${text(p.a)} = ${num(...x)}，${text(p.b)} = ${num(...y)}，相乘得 ${num(x[0] * y[0], x[1] * y[1])}；${text(R)} = ${num(...z)}。${ok ? '对上了。' : '对不上。'}`;
}

const smooth = (u) => u * u * (3 - 2 * u);
const place = (el, p, extra = '') => {
  el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)${extra}`;
};

/** 滑杆在 t（0 到 2）：卡片在三个站位之间走，式子和讲解跟着变 */
function setT(t) {
  state.t = Math.max(0, Math.min(2, t));
  if (F) {
    const { k0, k1, k2 } = F;
    const u1 = smooth(clamp01(state.t)), u2 = smooth(clamp01(state.t - 1));
    const fade = clamp01((state.t - 1.2) / 0.4); // 1.2 到 1.6 之间：原来的卡片淡出，结果卡片淡入
    els.forEach((el, i) => {
      const a = u1 <= 0 ? k0[i] : { x: k0[i].x + (k1[i].x - k0[i].x) * u1, y: k0[i].y + (k1[i].y - k0[i].y) * u1 };
      const p = { x: a.x + (k2[i].x - a.x) * u2, y: a.y + (k2[i].y - a.y) * u2 };
      place(el, p, ` scale(${1 - 0.3 * fade})`);
      el.style.opacity = String(1 - fade);
    });
    resEls.forEach((el, j) => {
      place(el, F.r[j]);
      el.style.opacity = String(fade);
    });
    place(timesEl, F.times);
    timesEl.style.opacity = String(1 - smooth(clamp01(state.t / 0.5)));
    capEls.forEach((el, j) => {
      place(el, F.caps[j]);
      el.style.opacity = String(smooth(clamp01((state.t - 0.5) / 0.4)) * (1 - fade));
    });
  }
  const op1 = clamp01((state.t - 0.45) / 0.4), op2 = clamp01((state.t - 1.4) / 0.4);
  for (const [sel, op] of [['.jn-f1', op1], ['.jn-f2', op2]]) formulaEl.querySelector(sel).style.opacity = String(op);
  realEl.innerHTML = stage() === 2 ? realText() : '';
  lineEl.innerHTML = lineText();
  rangeEl.value = String(state.t);
  sliderEl.style.setProperty('--pg-slider-end', `${(state.t / 2) * 100}%`);
  outEl.textContent = STAGE_NAME[stage()];
  goEl.querySelector('span').textContent = GO_NAME[stage()];
}

function paintList() {
  listEl.innerHTML = PROBLEMS.map((p, i) => `<button type="button" class="jn-pick" data-p="${i}" aria-pressed="${i === state.i}">${factor(p.a)}·${factor(p.b)}</button>`).join('');
}

function render() {
  build();
  fit();
  paintFormula();
  paintList();
  layout();
  setT(state.t);
}
function relayout() {
  fit();
  layout();
  setT(state.t);
}

// ---------- 事件 ----------

let raf = 0;
/** 按一下按钮：滑到下一个站位（分开 → 接成一排 → 算出来 → 分开） */
function step() {
  cancelAnimationFrame(raf);
  const target = (stage() + 1) % 3;
  if (INSTANT || STILL) return setT(target);
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数
  const from = state.t, t0 = performance.now(), dur = 520;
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
  window.__dbg = { state, chips, groups, PROBLEMS, product, text, factor, value, render, relayout, setT, step, stage };
  if (Q.has('pv')) {
    const i = Math.max(0, Math.min(PROBLEMS.length - 1, Number(Q.get('i')) || 0));
    const t = Q.has('t') ? Math.max(0, Math.min(2, Number(Q.get('t')))) : 0;
    state.i = i;
    state.t = t;
    render();
  }
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const plain = (s) => s.replace(/<[^>]+>/g, '');
  const center = (el) => {
    const r = el.getBoundingClientRect(), b = board.getBoundingClientRect();
    return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 };
  };
  const COUNT = [6, 8, 8, 9, 8, 8];

  PROBLEMS.forEach((p, i) => {
    state.i = i;
    state.t = 0;
    render();
    const R = product(p.a, p.b);
    const A = chips.filter((c) => !c.side).length;
    check(`第 ${i + 1} 题：分开时是两排，一共 ${COUNT[i]} 张卡片`, els.length === COUNT[i] && A > 0 && A < COUNT[i] && formulaEl.querySelector('.jn-f0').innerHTML === `${factor(p.a)} · ${factor(p.b)}`, String(els.length));
    const y0 = els.map((el) => center(el).y);
    check(`第 ${i + 1} 题：分开时第一个单项式在上排，第二个在下排，乘号看得见`, y0.slice(0, A).every((y) => y < 140) && y0.slice(A).every((y) => y > 120) && timesEl.style.opacity !== '0');
    state.t = 1;
    setT(1);
    const c1 = els.map(center);
    const oneRow = c1.every((c) => Math.abs(c.y - c1[0].y) < 0.5);
    // 同一堆的卡片挨在一起，堆与堆之间隔着更宽的缝
    const snug = groups.every((g) => g.idx.slice(1).every((i2, j) => c1[i2].x - c1[g.idx[j]].x < state.chip + 12));
    const ordered = groups.slice(1).every((g, j) => c1[g.idx[0]].x > c1[groups[j].idx[groups[j].idx.length - 1]].x);
    check(`第 ${i + 1} 题：接成一排，同一堆的卡片挨在一起`, oneRow && snug && ordered && formulaEl.querySelector('.jn-f1').style.opacity === '1', `${oneRow} ${snug} ${ordered}`);
    check(`第 ${i + 1} 题：接成一排时每堆下面有说明`, capEls.length === groups.length && capEls.every((el) => el.style.opacity !== '0' && el.textContent.length > 1), capEls.map((el) => el.textContent).join(' | '));
    state.t = 2;
    setT(2);
    // 系数乘出来是 1 的那一张是虚线框，只提醒「不写」，不算进结果
    const got = resEls.filter((el) => !el.classList.contains('is-one')).map((el) => el.innerHTML).join('');
    check(`第 ${i + 1} 题：算出来的结果是 ${plain(p.res)}，和我手算的一样`, got === p.res && plain(text(R)) === plain(p.res) && resEls.every((el) => el.style.opacity === '1') && els.every((el) => el.style.opacity === '0'), got);
    const x = value(p.a), y = value(p.b), z = value(R);
    check(`第 ${i + 1} 题：代入数值，两边的值相等`, x[0] * y[0] * z[1] === z[0] * x[1] * y[1] && realText().endsWith('对上了。') && realEl.innerHTML === realText(), realEl.textContent);
    check(`第 ${i + 1} 题：一排放得下`, board.scrollWidth <= board.clientWidth + 1, `${board.scrollWidth} / ${board.clientWidth}`);
  });

  // 负号个数的说法
  state.i = 4;
  state.t = 2;
  render();
  check('两个负号：说积是正的', lineEl.textContent.includes('两个负号，积是正的'));
  state.i = 3;
  render();
  check('一个负号：说积是负的', lineEl.textContent.includes('一个负号，积是负的'));
  state.i = 5;
  render();
  check('系数乘出来是 1：说结果里不写', lineEl.textContent.includes('系数相乘得 1，结果里不写') && resEls[0].classList.contains('is-one') && formulaEl.querySelector('.jn-f2').innerHTML === '= a<sup>3</sup>b<sup>3</sup>');
  check('系数是分数：写成 (1/2)x³y 这种', [PROBLEMS[3].a, PROBLEMS[5].a, PROBLEMS[5].b].every((x) => text(x).startsWith('(') && x.c[0] > 0) && factor(PROBLEMS[3].b) === '(−4xy<sup>2</sup>)' && text(PROBLEMS[0].a) === '−2a<sup>2</sup>b');

  // 按钮、换题
  state.i = 0;
  state.t = 0;
  render();
  check('开头是分开，按钮写着「接成一排」', stage() === 0 && goEl.textContent === '接成一排' && outEl.textContent === '分开' && listEl.querySelectorAll('[aria-pressed="true"]').length === 1 && listEl.querySelector('[aria-pressed="true"]').innerHTML === '(−2a<sup>2</sup>b)·3a');
  step();
  check('按一下：接成一排', state.t === 1 && stage() === 1 && goEl.textContent === '算出来' && outEl.textContent === '接成一排');
  step();
  check('再按一下：算出来，式子三段都亮了', state.t === 2 && formulaEl.querySelector('.jn-f2').style.opacity === '1' && lineEl.innerHTML.endsWith('结果是 −6a<sup>3</sup>b。'));
  step();
  check('再按一下：还原', state.t === 0 && stage() === 0 && formulaEl.querySelector('.jn-f1').style.opacity === '0' && realEl.textContent === '');
  setT(1.6);
  check('滑杆过了中线：按后一步算', stage() === 2 && lineEl.textContent.startsWith('系数相乘得 −6。'));
  listEl.querySelector('[data-p="2"]').click();
  check('换一题：回到分开，卡片换成新题的', state.i === 2 && state.t === 0 && els.length === 8 && formulaEl.querySelector('.jn-f0').innerHTML === '2x<sup>2</sup>y · 3xz<sup>2</sup>' && listEl.querySelectorAll('[aria-pressed="true"]').length === 1);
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
