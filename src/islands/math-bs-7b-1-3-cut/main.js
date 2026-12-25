// 拼一拼：北师大版七年级下册 1.3「动手」里的小件。平方差公式用图形来说明：
// 边长为 a 的正方形剪去边长为 b 的小正方形，剩下的 L 形面积是 a²−b²；
// 把 L 形剪开，下面那一块转到右边拼上去，拼成一个长 a+b、宽 a−b 的长方形，面积是 (a+b)(a−b)。纸没有多也没有少。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时按钮的动画立即完成
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (INSTANT || STILL) document.documentElement.classList.add('is-instant');
const MINUS = '\u2212';
const TIMES = '×';

// ---------- 图的尺寸（SVG 自己的坐标） ----------

const L = 46, T = 42, S = 160; // 正方形的边长画成 160；左边和上边留出写尺寸线的位置
const N = 7; // 用数字时，正方形是 7×7 个方格
const R = (n) => Math.round(n * 100) / 100;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);
/** SVG 里的文字不认 <sup>，上标改用现成的上标数字 */
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const svgText = (html) => html.replace(/<sup>(\d+)<\/sup>/g, (_, d) => [...d].map((c) => SUP[c]).join(''));

// ---------- 界面上的几块 ----------

const ST = { name: ['剪下来', '剪开', '拼成长方形'], go: ['剪开', '拼成长方形', '还原'] };
const MAXT = ST.name.length - 1;

const figEl = $('#fig'), formulaEl = $('#formula'), realEl = $('#real'), lineEl = $('#line'), descEl = $('#desc');
const modeEl = $('#mode'), sliderEl = $('#slider'), rangeEl = $('#t'), outEl = $('#outT'), goEl = $('#go');
const state = { mode: 'letter', rb: 0.3, k: 2, t: 0 };
const isNum = () => state.mode === 'number';
const stage = () => Math.min(MAXT, Math.floor(state.t + 0.25));
/** b 画出来多长 */
const bpx = () => (isNum() ? (state.k / N) * S : state.rb * S);
/** 边上写的字 */
function words() {
  if (isNum()) {
    const k = state.k;
    return { b: String(k), a: String(N), amb: String(N - k), apb: String(N + k) };
  }
  return { b: 'b', a: 'a', amb: `a${MINUS}b`, apb: 'a+b' };
}

/** 尺寸线：离边 12，两端各一小道，字写在离图远的那一侧。attr 是写在每个元素上的属性，用来按站位显示或隐藏 */
function dim(a, b, at, label, horizontal, k = 0, attr = '') {
  const off = 12 + k * 17;
  const [x1, y1, x2, y2] = horizontal ? [a, at - off, b, at - off] : [at - off, a, at - off, b];
  const tick = (x, y) => `<line class="cut-dim"${attr} x1="${R(x - (horizontal ? 0 : 4))}" y1="${R(y - (horizontal ? 4 : 0))}" x2="${R(x + (horizontal ? 0 : 4))}" y2="${R(y + (horizontal ? 4 : 0))}"/>`;
  const mid = (a + b) / 2;
  const word = horizontal
    ? `<text class="cut-tx"${attr} x="${R(mid)}" y="${R(at - off - 6)}" text-anchor="middle">${label}</text>`
    : `<text class="cut-tx"${attr} x="${R(at - off - 6)}" y="${R(mid)}" text-anchor="end" dominant-baseline="central">${label}</text>`;
  return `<line class="cut-dim"${attr} x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}"/>${tick(x1, y1)}${tick(x2, y2)}${word}`;
}
/** 没拼以前才有的尺寸线：站位 0、1 显示 */
const BEFORE = ' data-on="0" data-off="2"';
/** 拼好以后才有的尺寸线：站位 2 显示 */
const AFTER = ' data-on="2"';

/** 下面那一块此刻在哪里：先绕正方形的右下角转 90°，转到了右边；再向上挪 b，和上面那一块对齐 */
function pieceB(b, t) {
  const u = clamp01(t - 1);
  const u1 = smooth(Math.min(1, u / 0.5));
  const u2 = smooth(Math.max(0, (u - 0.5) / 0.5));
  const th = (90 * u1 * Math.PI) / 180;
  const dy = -b * u2;
  const px = S, py = S;
  // SVG 的 rotate 是顺时针转，先把角度换成弧长再算点的位置，给字用
  const rot = (x, y) => ({ x: px + (x - px) * Math.cos(th) - (y - py) * Math.sin(th), y: py + (x - px) * Math.sin(th) + (y - py) * Math.cos(th) });
  const c = rot((S + b) / 2, S - b / 2);
  c.y += dy;
  return { rotate: 90 * u1, dy, center: c, u1 };
}

/** 画图：原来那张纸的虚线边、两块纸、方格、字、尺寸线、圆点 */
function paint() {
  const b = bpx(), w = words(), num = isNum(), u = S / N;
  const B = pieceB(b, state.t);
  let out = `<g transform="translate(${L} ${T})">`;
  // 原来那张纸的边
  out += `<rect class="cut-ghost" x="0" y="0" width="${S}" height="${S}" rx="2"/>`;
  // 上面一块：长 a（7）、宽 a−b（7−k）
  out += `<rect class="cut-piece cut-piece-a" x="0" y="0" width="${S}" height="${R(S - b)}" rx="2"/>`;
  if (num) {
    for (let c = 1; c < N; c++) out += `<line class="cut-grid" x1="${R(c * u)}" y1="0" x2="${R(c * u)}" y2="${R(S - b)}"/>`;
    for (let r = 1; r < N - state.k; r++) out += `<line class="cut-grid" x1="0" y1="${R(r * u)}" x2="${S}" y2="${R(r * u)}"/>`;
  }
  out += `<rect class="cut-outline" x="0" y="0" width="${S}" height="${R(S - b)}" rx="2"/>`;
  // 剪开的线
  out += `<line class="cut-cutline" x1="${R(b)}" y1="${R(S - b)}" x2="${S}" y2="${R(S - b)}"/>`;
  // 下面靠右的一块：长 a−b、宽 b
  out += `<g class="cut-b" transform="translate(0 ${R(B.dy)}) rotate(${R(B.rotate)} ${S} ${S})"><rect class="cut-piece cut-piece-b" x="${R(b)}" y="${R(S - b)}" width="${R(S - b)}" height="${R(b)}" rx="2"/>`;
  if (num) {
    for (let c = state.k + 1; c < N; c++) out += `<line class="cut-grid" x1="${R(c * u)}" y1="${R(S - b)}" x2="${R(c * u)}" y2="${S}"/>`;
    for (let r = 1; r < state.k; r++) out += `<line class="cut-grid" x1="${R(b)}" y1="${R(S - r * u)}" x2="${S}" y2="${R(S - r * u)}"/>`;
  }
  out += `<rect class="cut-outline is-b" x="${R(b)}" y="${R(S - b)}" width="${R(S - b)}" height="${R(b)}" rx="2"/></g>`;
  // 字：没剪开时写整个的面积；剪开以后每块写自己的面积，下面那一块的字跟着块走
  const whole = num ? `${N * N} ${MINUS} ${state.k * state.k}` : 'a²−b²';
  const nameA = num ? `${N}${TIMES}${N - state.k}` : `a(a${MINUS}b)`;
  const nameB = num ? `${state.k}${TIMES}${N - state.k}` : `b(a${MINUS}b)`;
  out += `<text class="cut-name" data-on="0" data-off="1" x="${S / 2}" y="${R((S - b) / 2 + 6)}" text-anchor="middle">${whole}</text>`;
  out += `<text class="cut-name" data-on="1" x="${S / 2}" y="${R((S - b) / 2 + 6)}" text-anchor="middle">${nameA}</text>`;
  out += `<text class="cut-name is-b" data-on="1" x="${R(B.center.x)}" y="${R(B.center.y + 4.5)}" text-anchor="middle">${nameB}</text>`;
  // 尺寸线：没拼以前标 b、a−b 和整个的 a；拼好以后标 a、b 和整个的 a+b
  out += dim(0, b, 0, w.b, true, 0, BEFORE) + dim(b, S, 0, w.amb, true, 0, BEFORE) + dim(0, S, 0, w.a, true, 1, BEFORE);
  out += dim(0, S, 0, w.a, true, 0, AFTER) + dim(S, S + b, 0, w.b, true, 0, AFTER) + dim(0, S + b, 0, w.apb, true, 1, AFTER);
  out += dim(0, S - b, 0, w.amb, false);
  out += dim(S - b, S, 0, w.b, false, 0, BEFORE) + dim(0, S, 0, w.a, false, 1, BEFORE);
  // 下面边上的圆点：按住它拖，改变 b
  const tri = (pts) => `<path class="cut-knob-glyph" d="${pts}"/>`;
  out += `<line class="cut-hit" data-drag="b" x1="0" y1="${S}" x2="${S}" y2="${S}"/>`;
  out += `<g class="cut-knob-g"><circle class="cut-knob" cx="${R(b)}" cy="${S}" r="10"/>${tri(`M${R(b - 3.4)} ${S - 3} L${R(b - 6.6)} ${S} L${R(b - 3.4)} ${S + 3} Z`)}${tri(`M${R(b + 3.4)} ${S - 3} L${R(b + 6.6)} ${S} L${R(b + 3.4)} ${S + 3} Z`)}</g>`;
  out += '</g>';
  figEl.innerHTML = out;
  // 画面居中：下面那一块还没转到右边时画面窄，viewBox 的起点往左挪，图正好在中间；转出去的过程中跟着挪
  // 图占的水平范围是 L 到 L+S（下面那一块转出去以后再多 b）；两边各留同样的空白，算出 viewBox 的起点
  const x0 = L - (352 - S - b * B.u1) / 2;
  figEl.setAttribute('viewBox', `${R(x0)} 0 352 228`);
  // 带 data-on 的元素：到了那个站位才显示；带 data-off 的，到了那个站位又藏起来
  const s = stage();
  figEl.querySelectorAll('[data-on]').forEach((el) => {
    const on = Number(el.dataset.on);
    const off = el.dataset.off === undefined ? Infinity : Number(el.dataset.off);
    el.style.opacity = s >= on && s < off ? '1' : '0';
  });
}

/** 式子：整个 L 形的面积；剪开以后两块的和；拼好以后长方形的面积 */
function paintFormula() {
  const k = state.k, s = stage(), num = isNum();
  const A = (h) => `<span class="is-a">${h}</span>`;
  const B = (h) => `<span class="is-b">${h}</span>`;
  let out = num ? `${N * N} ${MINUS} ${k * k}` : 'a<sup>2</sup> − b<sup>2</sup>';
  if (s >= 1) out += ` = ${A(num ? `${N}${TIMES}${N - k}` : 'a(a−b)')} + ${B(num ? `${k}${TIMES}${N - k}` : 'b(a−b)')}`;
  if (s >= 2) out += ` = ${num ? `${N + k}${TIMES}${N - k}` : '(a+b)(a−b)'}`;
  formulaEl.innerHTML = out;
}

/** 每个站位说的话 */
function lineText() {
  const s = stage(), k = state.k, v = N * N - k * k;
  if (isNum()) {
    if (s === 0) return `边长 ${N} 的正方形剪去边长 ${k} 的小正方形。涂色部分的面积是 ${N * N}${MINUS}${k * k} = ${v}。`;
    if (s === 1) return `剪开：上面一块长 ${N}、宽 ${N - k}，面积是 ${N}${TIMES}${N - k} = ${N * (N - k)}；下面靠右的一块长 ${N - k}、宽 ${k}，面积是 ${k}${TIMES}${N - k} = ${k * (N - k)}。`;
    return `下面那一块转到右边拼上去，拼成长 ${N}+${k} = ${N + k}、宽 ${N}${MINUS}${k} = ${N - k} 的长方形，面积是 ${N + k}${TIMES}${N - k} = ${(N + k) * (N - k)}。和 ${v} 一样多。`;
  }
  if (s === 0) return '边长为 a 的正方形剪去边长为 b 的小正方形。涂色部分的面积是 a²−b²。';
  if (s === 1) return '沿水平方向剪开：上面一块长 a、宽 a−b，面积是 a(a−b)；下面靠右的一块长 a−b、宽 b，面积是 b(a−b)。';
  return '下面那一块转到右边拼上去，拼成长 a+b、宽 a−b 的长方形，面积是 (a+b)(a−b)。纸没有多也没有少，所以 a²−b² = (a+b)(a−b)。';
}

/** 用数检验：用数字、拼好以后才出来 */
function realText() {
  const k = state.k, v = N * N - k * k;
  return `用数检验：${N * N}${MINUS}${k * k} = ${v}；${N}${TIMES}${N - k}+${k}${TIMES}${N - k} = ${N * (N - k)}+${k * (N - k)} = ${v}；(${N}+${k})(${N}${MINUS}${k}) = ${N + k}${TIMES}${N - k} = ${(N + k) * (N - k)}。对上了。`;
}

function setT(t) {
  state.t = Math.max(0, Math.min(MAXT, t));
  const s = stage();
  figEl.dataset.stage = String(s);
  paint();
  paintFormula();
  lineEl.innerHTML = lineText();
  realEl.innerHTML = s === MAXT && isNum() ? realText() : '';
  const target = state.t >= MAXT - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1; // 按一下走到哪个站位
  rangeEl.value = String(state.t);
  sliderEl.style.setProperty('--pg-slider-end', `${(state.t / MAXT) * 100}%`);
  outEl.textContent = ST.name[s];
  goEl.querySelector('span').textContent = target === 0 ? '还原' : ST.go[target - 1];
}

function render() {
  modeEl.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  descEl.textContent = isNum()
    ? `边长 ${N} 的正方形剪去一个边长是整数的小正方形，剩下的 L 形剪开、拼成一个长方形。拖动滑杆看拼的过程，拖动下面的圆点改变小正方形的边长。`
    : '边长为 a 的正方形剪去一个边长为 b 的小正方形，剩下的 L 形剪开、拼成一个长方形。拖动滑杆看拼的过程，拖动下面的圆点改变 b。';
  setT(Math.min(state.t, MAXT));
}

// ---------- 事件 ----------

let raf = 0;
/** 从现在的位置滑到某个站位 */
function animateTo(target) {
  cancelAnimationFrame(raf);
  if (INSTANT || STILL) return setT(target);
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数
  const from = state.t, t0 = performance.now(), dur = 760;
  const tick = () => {
    const u = clamp01((performance.now() - t0) / dur);
    setT(from + (target - from) * smooth(u));
    if (u < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
/** 按一下按钮：走到下一个站位，最后一个站位按一下回到开头 */
function step() {
  const target = state.t >= MAXT - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1;
  animateTo(target);
}
goEl.addEventListener('click', step);
modeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === state.mode) return;
  cancelAnimationFrame(raf);
  state.mode = btn.dataset.mode;
  render();
});
// 手一碰滑杆，按钮带出来的滑动就停
rangeEl.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
rangeEl.addEventListener('input', (e) => {
  cancelAnimationFrame(raf);
  setT(Number(e.target.value));
});

// 拖圆点：按住下面边上的一段拖
let drag = false;
const pt = (e) => {
  const r = figEl.getBoundingClientRect();
  const vb = figEl.viewBox.baseVal;
  return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.width, y: vb.y + ((e.clientY - r.top) / r.height) * vb.height };
};
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.cut-hit')) return;
  drag = true;
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 抓不住也照样拖 */
  }
  e.preventDefault();
});
figEl.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const x = pt(e).x - L;
  // 用数字时圆点跳到格子线上
  if (isNum()) state.k = Math.max(1, Math.min(N - 1, Math.round(x / (S / N))));
  else state.rb = Math.max(0.2, Math.min(0.8, x / S));
  setT(state.t);
});
const drop = () => (drag = false);
figEl.addEventListener('pointerup', drop);
figEl.addEventListener('pointercancel', drop);

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：mode=letter 或 number，t=滑杆的位置，b=圆点的位置（字母是 0.2 到 0.8，数字是 1 到 6）
if (Q.has('pv') || INSTANT) {
  window.__dbg = { state, ST, bpx, words, pieceB, render, setT, step, animateTo };
  if (Q.has('pv')) {
    state.mode = Q.get('mode') === 'number' ? 'number' : 'letter';
    if (state.mode === 'number') state.k = Math.max(1, Math.min(N - 1, Number(Q.get('b')) || state.k));
    else state.rb = Math.max(0.2, Math.min(0.8, Number(Q.get('b')) || state.rb));
    state.t = Math.max(0, Number(Q.get('t')) || 0);
    render();
  }
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const op = (el) => el.style.opacity;
  const fill = (el) => getComputedStyle(el).fill;
  const texts = (sel) => [...figEl.querySelectorAll(sel)].map((el) => el.textContent);
  const vis = () => [...figEl.querySelectorAll('text.cut-tx')].filter((el) => op(el) !== '0').map((el) => el.textContent).join(' ');
  const edgeText = () => [...figEl.querySelectorAll('text.cut-tx')].map((el) => el.textContent).join(' ');
  const pieceA = () => figEl.querySelector('.cut-piece-a');
  const pieceBEl = () => figEl.querySelector('.cut-piece-b');
  const bTransform = () => figEl.querySelector('.cut-b').getAttribute('transform');
  const bLabel = () => figEl.querySelector('.cut-name.is-b');
  const plain = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  /** 合成一次指针事件，落在图上 (x, y) 这个位置（整张图自己的坐标） */
  const pointer = (type, x, y, on) => {
    const r = figEl.getBoundingClientRect();
    const vb = figEl.viewBox.baseVal;
    on.dispatchEvent(new PointerEvent(type, { clientX: r.left + ((x - vb.x) / vb.width) * r.width, clientY: r.top + ((y - vb.y) / vb.height) * r.height, pointerId: 7, pointerType: 'mouse', bubbles: true, cancelable: true }));
  };
  const dragTo = (x) => {
    const b = bpx();
    pointer('pointerdown', L + b, T + S, figEl.querySelector('.cut-hit'));
    pointer('pointermove', L + x, T + S, figEl);
    pointer('pointerup', L + x, T + S, figEl);
  };

  // ---------- 用字母 ----------
  state.mode = 'letter';
  state.rb = 0.3;
  state.t = 0;
  render();
  let b = bpx();
  check('用字母：三个站位，剪下来时按钮是「剪开」', MAXT === 2 && Number(rangeEl.max) === 2 && outEl.textContent === '剪下来' && goEl.textContent === '剪开' && !modeEl.hidden, `${outEl.textContent} ${goEl.textContent}`);
  check('剪下来：一块 L 形，一种颜色，边上写着 b、a−b、a 和 a−b、b、a', stage() === 0 && fill(pieceA()) === fill(pieceBEl()) && vis() === 'b a−b a a−b b a' && figEl.dataset.stage === '0' && plain(figEl.querySelector('[data-on="0"]')) === 'a²−b²', `${vis()} | ${fill(pieceA())} ${fill(pieceBEl())}`);
  check('剪下来：式子是 a²−b²，还没有用数检验', plain(formulaEl) === 'a2 − b2' && realEl.textContent === '' && lineEl.textContent === '边长为 a 的正方形剪去边长为 b 的小正方形。涂色部分的面积是 a²−b²。', `${plain(formulaEl)} | ${lineEl.textContent}`);
  setT(1);
  b = bpx();
  check('剪开：上下两块两种颜色，剪开的线看得见，写着 a(a−b) 和 b(a−b)', stage() === 1 && fill(pieceA()) !== fill(pieceBEl()) && getComputedStyle(figEl.querySelector('.cut-cutline')).opacity === '0.9' && op(figEl.querySelector('[data-on="1"]')) === '1' && op(bLabel()) === '1' && plain(bLabel()) === 'b(a−b)' && bTransform() === `translate(0 0) rotate(0 ${S} ${S})`, `${bTransform()} | ${fill(pieceA())} ${fill(pieceBEl())} | ${getComputedStyle(figEl.querySelector('.cut-cutline')).opacity}`);
  check('剪开：式子多了两块的和', plain(formulaEl) === 'a2 − b2 = a(a−b) + b(a−b)' && outEl.textContent === '剪开' && goEl.textContent === '拼成长方形' && lineEl.textContent.startsWith('沿水平方向剪开'), plain(formulaEl));
  setT(1.5);
  check('拼到一半：下面那一块绕右下角转了 90°，到了右边', Math.abs(state.t - 1.5) < 1e-9 && bTransform() === `translate(0 0) rotate(90 ${S} ${S})` && bLabel().getAttribute('x') === String(R(S + b / 2)) && Number(bLabel().getAttribute('y')) === R((S + b) / 2 + 4.5), `${bTransform()} | ${bLabel().getAttribute('x')} ${bLabel().getAttribute('y')} | b=${b}`);
  setT(2);
  check('拼成长方形：下面那一块向上挪了 b，和上面那一块对齐', stage() === 2 && bTransform() === `translate(0 ${R(-b)}) rotate(90 ${S} ${S})` && Number(bLabel().getAttribute('x')) === R(S + b / 2) && Number(bLabel().getAttribute('y')) === R((S - b) / 2 + 4.5), `${bTransform()} | ${bLabel().getAttribute('x')} ${bLabel().getAttribute('y')}`);
  check('拼成长方形：上面标 a、b 和 a+b，左边标 a−b；式子是 (a+b)(a−b)', vis() === 'a b a+b a−b' && plain(formulaEl) === 'a2 − b2 = a(a−b) + b(a−b) = (a+b)(a−b)' && outEl.textContent === '拼成长方形' && goEl.textContent === '还原' && getComputedStyle(figEl.querySelector('.cut-ghost')).opacity === '0.55', `${vis()} | ${plain(formulaEl)}`);
  // 拖圆点
  dragTo(0.6 * S);
  check('按住圆点往右拖：b 变大，两块和式子跟着变', Math.abs(state.rb - 0.6) < 0.01 && bpx() === 0.6 * S && Number(bLabel().getAttribute('x')) === R(S + 0.3 * S) && plain(formulaEl).endsWith('= (a+b)(a−b)'), `${state.rb} ${bpx()} ${bLabel().getAttribute('x')}`);
  dragTo(S + 200);
  check('拖不出头：最多到 0.8', state.rb === 0.8, String(state.rb));
  dragTo(-200);
  check('拖不出头：最少到 0.2', state.rb === 0.2, String(state.rb));
  state.rb = 0.3;
  setT(2);

  // ---------- 用数字 ----------
  state.mode = 'number';
  state.k = 2;
  state.t = 0;
  render();
  check('换成数字：正方形是 7×7 个方格，小正方形的边长是 2，边上写着 2、5、7 和 5、2、7', figEl.querySelectorAll('.cut-grid').length === (N - 1) + (N - 2 - 1) * 2 + 1 && vis() === '2 5 7 5 2 7' && plain(formulaEl) === '49 − 4' && edgeText() === '2 5 7 7 2 9 5 2 7', `${figEl.querySelectorAll('.cut-grid').length} | ${vis()} | ${plain(formulaEl)} | ${edgeText()}`);
  check('用数字、剪下来：讲解说的是 49−4 = 45', lineEl.textContent === '边长 7 的正方形剪去边长 2 的小正方形。涂色部分的面积是 49−4 = 45。', lineEl.textContent);
  setT(1);
  check('用数字、剪开：7×5 和 2×5', plain(formulaEl) === '49 − 4 = 7×5 + 2×5' && figEl.querySelector('.cut-name:not(.is-b)[data-on="1"]').textContent === '7×5' && lineEl.textContent.startsWith('剪开：上面一块长 7、宽 5'), plain(formulaEl));
  setT(2);
  check('用数字、拼好：9×5 = 45，和 49−4 一样多', plain(formulaEl) === '49 − 4 = 7×5 + 2×5 = 9×5' && lineEl.textContent.endsWith('和 45 一样多。') && vis() === '7 2 9 5' && realEl.textContent === '用数检验：49−4 = 45；7×5+2×5 = 35+10 = 45；(7+2)(7−2) = 9×5 = 45。对上了。', `${plain(formulaEl)} | ${vis()} | ${realEl.textContent}`);
  dragTo(4.3 * (S / N));
  check('用数字拖圆点：跳到第 4 条格子线，变成 49−16 = 33', state.k === 4 && plain(formulaEl) === '49 − 16 = 7×3 + 4×3 = 11×3' && realEl.textContent === '用数检验：49−16 = 33；7×3+4×3 = 21+12 = 33；(7+4)(7−4) = 11×3 = 33。对上了。' && vis() === '7 4 11 3', `${state.k} | ${vis()} | ${realEl.textContent}`);
  dragTo(S + 200);
  check('用数字拖不出头：最多到 6', state.k === 6 && plain(formulaEl).startsWith('49 − 36'), String(state.k));
  dragTo(-200);
  check('用数字拖不出头：最少到 1', state.k === 1, String(state.k));
  state.k = 2;
  state.mode = 'letter';
  state.rb = 0.3;
  render();
  check('换回字母：方格没了，式子跟着换', figEl.querySelectorAll('.cut-grid').length === 0 && plain(formulaEl).startsWith('a2 − b2'));

  // ---------- 按钮 ----------
  state.t = 0;
  render();
  step();
  check('按一下：剪开', state.t === 1 && goEl.textContent === '拼成长方形');
  step();
  check('再按一下：拼成长方形', state.t === 2 && goEl.textContent === '还原');
  step();
  check('再按一下：还原', state.t === 0 && goEl.textContent === '剪开');
  setT(1.5);
  check('滑杆停在半路：读数还是「剪开」，按钮是「拼成长方形」', goEl.textContent === '拼成长方形' && outEl.textContent === '剪开');
  modeEl.querySelector('[data-mode="number"]').click();
  check('点「数字」：换成数字', state.mode === 'number' && modeEl.querySelector('[data-mode="number"]').getAttribute('aria-pressed') === 'true' && plain(formulaEl).startsWith('49'));
  modeEl.querySelector('[data-mode="number"]').click();
  check('再点一下「数字」：不动', state.mode === 'number' && state.t === 1.5);

  // 画面居中：没转出去时图窄，viewBox 的起点往左挪；转出去以后起点回到 0 附近
  state.mode = 'letter';
  state.rb = 0.3;
  state.t = 1;
  render();
  const vbAt = () => { const v = figEl.viewBox.baseVal; return `${v.x} ${v.width}`; };
  const narrow = vbAt();
  check('剪开时：画面窄，viewBox 的起点往左挪，图在正中', narrow === '-50 352' && Math.abs(figEl.querySelector('.cut-piece-a').getBoundingClientRect().left + figEl.querySelector('.cut-piece-a').getBoundingClientRect().width / 2 - (figEl.getBoundingClientRect().left + figEl.getBoundingClientRect().width / 2)) < 1.5, narrow);
  setT(1.5);
  const mid = figEl.viewBox.baseVal.x;
  check('转到一半：下面那一块到了右边，起点往右挪到 -26', R(mid) === -26, String(mid));
  setT(2);
  const boxA = figEl.querySelector('.cut-piece-a').getBoundingClientRect(), boxB = pieceBEl().getBoundingClientRect(), boxF = figEl.getBoundingClientRect();
  check('拼好时：两块拼成的长方形在图的正中', Math.abs((boxA.left + boxB.right) / 2 - (boxF.left + boxF.right) / 2) < 1.5, `${(boxA.left + boxB.right) / 2 - (boxF.left + boxF.right) / 2}`);
  state.t = 0;
  render();
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  state.mode = 'letter';
  state.rb = 0.3;
  state.t = 0;
  render();
  return { checks };
});
