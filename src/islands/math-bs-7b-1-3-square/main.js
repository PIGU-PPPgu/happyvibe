// 拆一拆：北师大版七年级下册 1.3「动手」里的小件。两个完全平方公式用图形来说明：
// 和的平方：边长为 a+b 的正方形分成四块 a²、ab、ab、b²，两块 ab 合起来是 2ab；
// 差的平方：边长为 a 的正方形去掉右边、上面两条长 a、宽 b 的长条，右上角的小正方形被去了两次，再把它加回来。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时按钮的动画立即完成
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (INSTANT || STILL) document.documentElement.classList.add('is-instant');
const MINUS = '\u2212';
const TIMES = '×';

// ---------- 图的尺寸（SVG 自己的坐标） ----------

const L = 64, T = 50, S = 200; // 正方形的边长画成 200；左边留出写尺寸线的位置，左右留得一样多，正方形在图的正中
const VBW = 328, VBH = 264;
const N = 9; // 用数字时，正方形的边长是 9 个方格
const R = (n) => Math.round(n * 100) / 100;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);
/** SVG 里的文字不认 <sup>，上标改用现成的上标数字 */
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const svgText = (html) => html.replace(/<sup>(\d+)<\/sup>/g, (_, d) => [...d].map((c) => SUP[c]).join(''));
const CELLS = [[0, 0], [0, 1], [1, 0], [1, 1]]; // [行, 列]，从上到下、从左到右

// ---------- 两种正方形 ----------

const PRESETS = [
  { id: 'sum', name: '和的平方', desc: '边长为 a+b 的正方形按图分成四块。点一块，看它对应式子里的哪一项；走到「合并」，看两块 ab 怎样合成 2ab。' },
  { id: 'diff', name: '差的平方', desc: '边长为 a 的正方形，去掉右边一条、上面一条宽 b 的长条，留下边长为 a−b 的正方形。看右上角那个小正方形为什么要加回来。' },
];
/** name 是滑杆旁边的读数，go 是按钮上的字 */
const ST = {
  sum: { name: ['整个正方形', '分成四块', '合并'], go: ['分成四块', '合并', '还原'] },
  diff: { name: ['原来的正方形', '去掉右边一条', '再去掉上面一条', '加回一个角'], go: ['去掉右边一条', '去掉上面一条', '加回一个角', '还原'] },
};

// ---------- 界面上的几块 ----------

const figEl = $('#fig'), formulaEl = $('#formula'), realEl = $('#real'), lineEl = $('#line'), descEl = $('#desc');
const modeEl = $('#mode'), sliderEl = $('#slider'), rangeEl = $('#t'), outEl = $('#outT'), goEl = $('#go'), listEl = $('#list');
const state = { i: 0, t: 0, s: -1, mode: 'letter', r: 0.3, k: 4, f: [], note: '' };
const cur = () => PRESETS[state.i];
const maxT = () => ST[cur().id].name.length - 1;
const stage = () => Math.min(maxT(), Math.floor(state.t + 0.25));
const isNum = () => state.mode === 'number';
/** b 占边长的几分之几：字母时拖圆点，用数字时是 k/N */
const frac = () => (isNum() ? state.k / N : state.r);
const isSum = () => cur().id === 'sum';

/** 各处的字：用字母和用数字各一套 */
function words() {
  const k = state.k;
  if (isNum()) {
    const a = isSum() ? N - k : N; // 和的平方里 a+b = 9；差的平方里 a = 9
    const amb = isSum() ? null : String(N - k);
    return { a: String(a), b: String(k), amb, apb: String(N), a2: String(a * a), b2: String(k * k), ab: String(a * k), whole: `${N}${TIMES}${N}`, small: (N - k) * k };
  }
  return { a: 'a', b: 'b', amb: `a${MINUS}b`, apb: 'a+b', a2: 'a²', b2: 'b²', ab: 'ab', whole: '', small: 'ab' };
}

/** 式子里的每一项：写着什么、对着哪几块（[行, 列]）、点一下说什么。key 是这一项的名字 */
function terms() {
  const w = words(), k = state.k;
  if (isSum()) {
    const [a, b] = isNum() ? [N - k, k] : ['a', 'b'];
    const sq = (x) => (isNum() ? String(x * x) : `${x}<sup>2</sup>`);
    return [
      { key: 'a2', html: sq(a), cells: [[1, 0]], say: isNum() ? `左下那一块：长 ${a}、宽 ${a}，面积是 ${a}×${a} = ${a * a}` : '左下那一块：长 a、宽 a，面积是 a·a = a²' },
      { key: 'ab', html: isNum() ? String(a * b) : 'ab', cells: [[0, 0], [1, 1]], say: isNum() ? `两块长 ${a}、宽 ${b} 的长方形，每块面积是 ${a}×${b} = ${a * b}，一共 ${2 * a * b}` : '两块长 a、宽 b 的长方形，每块面积是 a·b = ab，一共 2ab' },
      { key: 'b2', html: sq(b), cells: [[0, 1]], say: isNum() ? `右上那一块：长 ${b}、宽 ${b}，面积是 ${b}×${b} = ${b * b}` : '右上那一块：长 b、宽 b，面积是 b·b = b²' },
    ];
  }
  const all = CELLS;
  return [
    { key: 'all', html: isNum() ? String(N * N) : 'a<sup>2</sup>', cells: all, say: isNum() ? `整个正方形：边长 ${N}，面积是 ${N}×${N} = ${N * N}` : '整个正方形：边长 a，面积是 a·a = a²' },
    { key: 'right', html: isNum() ? `${N}${TIMES}${k}` : 'ab', sign: MINUS, cells: [[0, 1], [1, 1]], say: isNum() ? `右边一条长 ${N}、宽 ${k} 的长条，面积是 ${N}×${k} = ${N * k}，去掉` : '右边一条长 a、宽 b 的长条，面积是 a·b = ab，去掉' },
    { key: 'top', html: isNum() ? `${N}${TIMES}${k}` : 'ab', sign: MINUS, cells: [[0, 0], [0, 1]], say: isNum() ? `上面一条长 ${N}、宽 ${k} 的长条，面积是 ${N}×${k} = ${N * k}，也去掉` : '上面一条长 a、宽 b 的长条，面积是 a·b = ab，也去掉' },
    { key: 'corner', html: isNum() ? String(k * k) : 'b<sup>2</sup>', sign: '+', cells: [[0, 1]], say: isNum() ? `右上角的小正方形边长 ${k}，面积是 ${k}×${k} = ${k * k}。它在两条里各被减了一次，多减了一次，加回来` : '右上角的小正方形边长 b，面积是 b·b = b²。它在两条里各被减了一次，多减了一次，加回来' },
  ];
}

/** 尺寸线：离边 12，两端各一小道，字写在离图远的那一侧。attr 是写在每个元素上的属性，用来按站位显示或隐藏 */
function dim(a, b, at, label, horizontal, k = 0, attr = '') {
  const off = 12 + k * 17;
  const [x1, y1, x2, y2] = horizontal ? [a, at - off, b, at - off] : [at - off, a, at - off, b];
  const tick = (x, y) => `<line class="sq-dim"${attr} x1="${R(x - (horizontal ? 0 : 4))}" y1="${R(y - (horizontal ? 4 : 0))}" x2="${R(x + (horizontal ? 0 : 4))}" y2="${R(y + (horizontal ? 4 : 0))}"/>`;
  const mid = (a + b) / 2;
  const word = horizontal
    ? `<text class="sq-tx"${attr} x="${R(mid)}" y="${R(at - off - 6)}" text-anchor="middle">${label}</text>`
    : `<text class="sq-tx"${attr} x="${R(at - off - 6)}" y="${R(mid)}" text-anchor="end" dominant-baseline="central">${label}</text>`;
  return `<line class="sq-dim"${attr} x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}"/>${tick(x1, y1)}${tick(x2, y2)}${word}`;
}
/** 只在第 k 个站位以前有的东西 */
const BEFORE = (k) => ` data-on="0" data-off="${k}"`;
/** 到第 k 个站位才有的东西 */
const FROM = (k) => ` data-on="${k}"`;

/** 画图：每一块、斜线、方格、字、尺寸线、圆点 */
function paint() {
  const sum = isSum(), s = stage(), num = isNum(), w = words(), T0 = terms();
  const f = frac();
  // 横向两段、纵向两段：和的平方是 a、b 和 b、a；差的平方是 a−b、b 和 b、a−b
  const wx = [(1 - f) * S, f * S], hy = [f * S, (1 - f) * S];
  const xs = [L, L + wx[0]], ys = [T, T + hy[0]];
  const x1 = L + S, y1 = T + S;
  const cx = (c) => xs[c] + wx[c] / 2, cy = (r) => ys[r] + hy[r] / 2;
  let out = '<defs><pattern id="sq-hatch" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><line class="sq-hatch" x1="0" y1="0" x2="0" y2="7"/></pattern><pattern id="sq-hatch2" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(-45)"><line class="sq-hatch" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>';
  let hx = ''; // 去掉的长条上的斜线
  CELLS.forEach(([r, c]) => {
    const own = T0.map((t, j) => (t.cells.some(([rr, cc]) => rr === r && cc === c) ? j : -1)).filter((j) => j >= 0);
    const cls = sum ? ['t-ab', 't-b2', 't-a2', 't-ab'][r * 2 + c] : r === 0 && c === 1 ? 'f-c' : c === 1 ? 'f-r' : r === 0 ? 'f-t' : 'f-k';
    const box = `x="${R(xs[c])}" y="${R(ys[r])}" width="${R(wx[c])}" height="${R(hy[r])}"`;
    out += `<rect class="sq-cell ${cls}" data-cell="${r},${c}" data-own="${own.join(' ')}" ${box}/>`;
    // 右边一条画一个方向的斜线，上面一条画另一个方向；右上角两条都经过，两个方向叠在一起，到「加回一个角」时斜线没了
    if (!sum && c === 1) hx += `<rect class="sq-hx" ${r === 0 ? 'data-on="1" data-off="3"' : 'data-on="1"'} ${box}/>`;
    if (!sum && r === 0) hx += `<rect class="sq-hx is-t" ${c === 1 ? 'data-on="2" data-off="3"' : 'data-on="2"'} ${box}/>`;
  });
  // 颜色一样、挨着的几块上面盖一整块：四块各画各的，相接的地方会露出一条细缝，看不出是一整块
  const covers = [];
  if (s === 0) covers.push(['is-a', L, T, S, S]);
  else if (!sum && s === 1) covers.push(['is-a', L, T, wx[0], S], ['is-n', xs[1], T, wx[1], S]);
  out += covers.map(([k, x, y, w, h]) => `<rect class="sq-cover ${k}" x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}"/>`).join('');
  out += hx;
  // 用数字时画方格，数一数就知道边长
  if (num) {
    const u = S / N;
    for (let c = 1; c < N; c++) out += `<line class="sq-grid" x1="${R(L + c * u)}" y1="${T}" x2="${R(L + c * u)}" y2="${y1}"/>`;
    for (let r = 1; r < N; r++) out += `<line class="sq-grid" x1="${L}" y1="${R(T + r * u)}" x2="${x1}" y2="${R(T + r * u)}"/>`;
  }
  out += `<rect class="sq-edge" x="${L}" y="${T}" width="${S}" height="${S}" rx="3"/>`;
  const mid = (r, c, dy = 7) => `x="${R(cx(c))}" y="${R(cy(r) + dy)}" text-anchor="middle"`;
  // 字：没拆开时写整个的面积；拆开以后每块写自己的面积
  out += `<text class="sq-whole" data-on="0" data-off="1" x="${L + S / 2}" y="${R(T + S / 2 + 7)}" text-anchor="middle">${svgText(sum ? (num ? w.whole : '(a+b)<sup>2</sup>') : num ? w.whole : 'a<sup>2</sup>')}</text>`;
  if (sum) {
    T0.forEach((t) => t.cells.forEach(([r, c]) => (out += `<text class="sq-name is-${t.key}" data-on="1" ${mid(r, c)}>${svgText(t.html)}</text>`)));
  } else {
    // 站位 1：右边一条写 ab，剩下的写 a(a−b)；站位 2 起：上面一条写 ab，留下的小正方形写 (a−b)²；站位 3：角上写 +b²
    const strip = num ? `${N}${TIMES}${state.k}` : 'ab'; // 两条同样长
    out += `<text class="sq-sub" data-on="1" data-off="2" ${mid(0, 1, (S - hy[0]) / 2)}>${strip}</text>`;
    out += `<text class="sq-name" data-on="1" data-off="2" ${mid(0, 0, (S - hy[0]) / 2)}>${num ? `${N}${TIMES}${N - state.k}` : `a(a${MINUS}b)`}</text>`;
    out += `<text class="sq-name" data-on="2" ${mid(1, 0)}>${svgText(num ? `${N - state.k}${TIMES}${N - state.k}` : '(a−b)<sup>2</sup>')}</text>`;
    out += `<text class="sq-sub" data-on="2" data-off="3" x="${R(L + S / 2)}" y="${R(cy(0) + 5)}" text-anchor="middle">${strip}</text>`;
    out += `<text class="sq-corner" data-on="3" ${mid(0, 1, 6)}>${svgText(num ? `+${state.k * state.k}` : '+b<sup>2</sup>')}</text>`;
  }
  // 尺寸线
  const at = sum ? '' : FROM(1);
  if (!sum) out += dim(L, x1, T, w.a, true, 0, BEFORE(1)) + dim(T, y1, L, w.a, false, 0, BEFORE(1));
  out += dim(L, xs[1], T, sum ? w.a : w.amb, true, 0, at) + dim(xs[1], x1, T, w.b, true, 0, at);
  out += dim(L, x1, T, sum ? w.apb : w.a, true, 1, at);
  out += dim(T, ys[1], L, w.b, false, 0, at) + dim(ys[1], y1, L, sum ? w.a : w.amb, false, 0, at);
  out += dim(T, y1, L, sum ? w.apb : w.a, false, 1, at);
  // 下面边上的圆点：按住它拖，改变 b
  const tri = (pts) => `<path class="sq-knob-glyph" d="${pts}"/>`;
  const kx = xs[1];
  out += `<line class="sq-hit" x1="${L}" y1="${y1}" x2="${x1}" y2="${y1}"/>`;
  out += `<g class="sq-knob-g"><circle class="sq-knob" cx="${R(kx)}" cy="${y1}" r="10"/>${tri(`M${R(kx - 3.4)} ${y1 - 3} L${R(kx - 6.6)} ${y1} L${R(kx - 3.4)} ${y1 + 3} Z`)}${tri(`M${R(kx + 3.4)} ${y1 - 3} L${R(kx + 6.6)} ${y1} L${R(kx + 3.4)} ${y1 + 3} Z`)}</g>`;
  figEl.innerHTML = out;
  figEl.dataset.p = cur().id;
  figEl.dataset.stage = String(s);
  // 带 data-on 的元素：到了那个站位才显示；带 data-off 的，到了那个站位又藏起来
  figEl.querySelectorAll('[data-on]').forEach((el) => {
    const on = Number(el.dataset.on);
    const off = el.dataset.off === undefined ? Infinity : Number(el.dataset.off);
    el.style.opacity = s >= on && s < off ? '1' : '0';
  });
  paintFocus();
}

/** 式子：一项是一个胶囊，颜色对着图上的块；点它，图上对应的块描边 */
function paintFormula() {
  const sum = isSum(), s = stage(), T0 = terms(), k = state.k;
  const pill = (t, twice) => `${twice ? '2·' : ''}<button type="button" class="sq-pill is-${t.key}${t.sign === MINUS ? ' is-minus' : t.sign === '+' ? ' is-plus' : ''}" data-t="${t.key}" aria-pressed="false">${t.html}</button>`;
  const head = sum ? (isNum() ? `(${N - k}+${k})<sup>2</sup>` : '(a+b)<sup>2</sup>') : isNum() ? `(${N}${MINUS}${k})<sup>2</sup>` : '(a−b)<sup>2</sup>';
  let out = '';
  // 没拆开时正方形中间已经写着它的面积，下面不再重复
  if (sum) {
    if (s === 0) {
      formulaEl.innerHTML = '';
      return paintFocus();
    }
    out = `<span class="sq-head">${head}</span>`;
    if (s === 1) out += ` = ${pill(T0[0])} + ${pill(T0[1])} + ${pill(T0[1])} + ${pill(T0[2])}`;
    else out += ` = ${pill(T0[0])} + ${pill(T0[1], true)} + ${pill(T0[2])}`;
  } else if (s >= 1) {
    // 去掉一条、再去掉一条以后，留下的还不是边长为 a−b 的正方形，这时只写剩下的面积；角加回来，才是 (a−b)²
    out = s >= 3 ? `<span class="sq-head">${head}</span> = ` : '<span class="sq-lead">剩下的面积</span> ';
    out += `${pill(T0[0])} ${MINUS} ${pill(T0[1])}`;
    if (s >= 2) out += ` ${MINUS} ${pill(T0[2])}`;
    if (s >= 3) out += ` + ${pill(T0[3])}`;
  }
  formulaEl.innerHTML = out;
  paintFocus();
}

/** 每个站位说的话 */
function lineText() {
  const k = state.k;
  if (state.note) return state.note;
  if (state.f.length) {
    if (!isSum() && state.f.includes('right') && state.f.includes('top')) return '右上角这个小正方形，在右边一条里，也在上面一条里：被减了两次。';
    const t = terms().find((x) => x.key === state.f[0]);
    if (t) return `${t.say}。`;
  }
  if (isSum()) {
    if (isNum()) {
      if (stage() === 0) return `边长 ${N} 的正方形，面积是 ${N}×${N} = ${N * N}。`;
      if (stage() === 1) return `按图分成四块：${N - k}×${N - k}、${N - k}×${k}、${N - k}×${k}、${k}×${k}。四块的面积加起来，就是整个正方形的面积。点一块试试。`;
      return `两块 ${N - k}×${k} 的长方形同样大，合起来是 2×${(N - k) * k} = ${2 * (N - k) * k}。(${N - k}+${k})² = ${(N - k) ** 2}+${2 * (N - k) * k}+${k * k}。`;
    }
    if (stage() === 0) return '边长为 a+b 的正方形，面积是 (a+b)²。';
    if (stage() === 1) return '按图分成四块：a²、ab、ab、b²。四块的面积加起来，就是整个正方形的面积。点一块试试。';
    return '两块 ab 同样大，合起来是 2ab。所以 (a+b)² = a²+2ab+b²。';
  }
  if (isNum()) {
    if (stage() === 0) return `边长 ${N} 的正方形，面积是 ${N}×${N} = ${N * N}。`;
    if (stage() === 1) return `去掉右边一条长 ${N}、宽 ${k} 的长条，面积是 ${N}×${k} = ${N * k}。`;
    if (stage() === 2) return `再去掉上面一条，面积也是 ${N}×${k} = ${N * k}。留下边长 ${N - k} 的正方形。右上角那个小正方形，在两条里各被减了一次。`;
    return `右上角的小正方形面积是 ${k * k}，被减了两次，多减了一次，加回来。(${N}−${k})² = ${N * N}−${N * k}−${N * k}+${k * k}。`;
  }
  if (stage() === 0) return '边长为 a 的正方形，面积是 a²。';
  if (stage() === 1) return '去掉右边一条长 a、宽 b 的长条，面积是 ab。';
  if (stage() === 2) return '再去掉上面一条，面积也是 ab。留下边长为 a−b 的正方形。右上角那个小正方形，在两条里各被减了一次。';
  return '右上角的小正方形面积是 b²，被减了两次，多减了一次，加回来。所以 (a−b)² = a²−2ab+b²。';
}

/** 用数检验：用数字、到最后一个站位才出来 */
function realText() {
  const k = state.k;
  if (isSum()) return `用数检验：(${N - k}+${k})² = ${N * N}；${(N - k) ** 2}+${2 * (N - k) * k}+${k * k} = ${(N - k) ** 2 + 2 * (N - k) * k + k * k}。对上了。`;
  return `用数检验：(${N}−${k})² = ${(N - k) ** 2}；${N * N}−${N * k}−${N * k}+${k * k} = ${N * N - N * k - N * k + k * k}。对上了。`;
}

/**
 * 一块对着式子里的哪几项。差的平方里：没拆时整个是 a²；角在两条里都有，两条一起描边，加回来以后只对着 +b²；
 * 留下来的那一块不是式子里的一项，由 noteOf 说它是什么
 */
function keysOf(cell) {
  const T0 = terms();
  const own = cell.dataset.own.split(' ').map(Number).map((j) => T0[j].key);
  if (isSum()) return stage() === 0 ? [] : own;
  const s = stage();
  if (s === 0) return ['all'];
  if (cell.classList.contains('f-c')) return s >= 3 ? ['corner'] : s >= 2 ? ['right', 'top'] : ['right'];
  return own.filter((k) => k !== 'all' && k !== 'corner');
}

/** 点到还看不出是哪一项的那一块时说的话 */
function noteOf() {
  const k = state.k;
  if (isSum()) return '现在是一个完整的正方形，边长为 a+b，面积是 (a+b)²。按「分成四块」把它拆开，再看每一块。';
  if (stage() === 1) return isNum() ? `剩下的这是一个长方形：长 ${N}、宽 ${N - k}，面积是 ${N - k}×${N} = ${(N - k) * N}。还不是正方形，所以还要再去掉上面一条。` : '剩下的这是一个长方形：长 a、宽 a−b，面积是 a(a−b)。还不是正方形，所以还要再去掉上面一条。';
  return isNum() ? `留下的小正方形边长 ${N - k}，面积是 ${N - k}×${N - k} = ${(N - k) ** 2}。它就是式子左边要的。` : '留下的小正方形边长为 a−b，面积是 (a−b)²。它就是式子左边要的。';
}

/**
 * 点选的块和式子里的项互相描边。描边单独画在最上面一层：
 * 盖细缝的那一层压在块上面，描边画在块自己身上会被它挡住
 */
function paintFocus() {
  figEl.querySelectorAll('.sq-focus').forEach((el) => el.remove()); // 重新画图时这些跟着没了，只换点选时要先清掉
  formulaEl.querySelectorAll('.sq-pill').forEach((el) => {
    const on = state.f.includes(el.dataset.t);
    el.classList.toggle('is-focus', on);
    el.setAttribute('aria-pressed', String(on));
  });
  const whole = !isSum() && state.f.includes('all'); // 点的是 a²：整个正方形都描边
  const groups = new Map(); // 点中的每一项，对着哪几块
  figEl.querySelectorAll('.sq-cell').forEach((el) => {
    const keys = keysOf(el);
    const on = whole || keys.some((k) => state.f.includes(k));
    el.classList.toggle('is-focus', on);
    if (!on) return;
    const g = whole ? 'all' : keys.find((k) => state.f.includes(k));
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(el);
  });
  let out = '';
  groups.forEach((list) => {
    const box = list.map((el) => ({ x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')), w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height')) }));
    const x0 = Math.min(...box.map((b) => b.x)), y0 = Math.min(...box.map((b) => b.y));
    const x1 = Math.max(...box.map((b) => b.x + b.w)), y1 = Math.max(...box.map((b) => b.y + b.h));
    // 这几块正好拼成一个长方形，就沿着长方形的边描一次；不然一块一块描
    if (Math.abs((x1 - x0) * (y1 - y0) - box.reduce((sum, b) => sum + b.w * b.h, 0)) < 0.5) out += `<rect class="sq-focus" x="${R(x0)}" y="${R(y0)}" width="${R(x1 - x0)}" height="${R(y1 - y0)}"/>`;
    else box.forEach((b) => (out += `<rect class="sq-focus" x="${R(b.x)}" y="${R(b.y)}" width="${R(b.w)}" height="${R(b.h)}"/>`));
  });
  if (out) figEl.insertAdjacentHTML('beforeend', out);
}

/** 滑杆在 t（0 到最后一个站位）：图、式子、讲解一起跟着站位走 */
function setT(t) {
  state.t = Math.max(0, Math.min(maxT(), t));
  const s = stage();
  if (s !== state.s) {
    // 换了站位，点选的都清掉
    state.s = s;
    state.f = [];
    state.note = '';
  }
  paint();
  paintFormula();
  lineEl.innerHTML = lineText();
  realEl.innerHTML = s === maxT() && isNum() ? realText() : '';
  const target = state.t >= maxT() - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1; // 按一下走到哪个站位
  rangeEl.max = String(maxT());
  rangeEl.value = String(state.t);
  sliderEl.style.setProperty('--pg-slider-end', `${(state.t / maxT()) * 100}%`);
  outEl.textContent = ST[cur().id].name[s];
  goEl.querySelector('span').textContent = target === 0 ? '还原' : ST[cur().id].go[target - 1];
}

function paintList() {
  listEl.innerHTML = PRESETS.map((p, i) => `<button type="button" class="sq-pick" data-p="${i}" aria-pressed="${i === state.i}">${p.name}</button>`).join('');
}

function render() {
  state.f = [];
  state.note = '';
  modeEl.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  descEl.textContent = cur().desc;
  paintList();
  state.s = -1;
  setT(Math.min(state.t, maxT()));
}

// ---------- 事件 ----------

let raf = 0;
/** 从现在的位置滑到某个站位 */
function animateTo(target) {
  cancelAnimationFrame(raf);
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
/** 按一下按钮：走到下一个站位，最后一个站位按一下回到开头 */
function step() {
  const target = state.t >= maxT() - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1;
  animateTo(target);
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

// 点一块：式子里对着它的项描边；再点一次取消
figEl.addEventListener('click', (e) => {
  const cell = e.target.closest('.sq-cell');
  if (!cell) return;
  const keys = keysOf(cell);
  const same = keys.length > 0 && keys.length === state.f.length && keys.every((k, j) => k === state.f[j]);
  state.note = keys.length ? '' : noteOf();
  state.f = same ? [] : keys;
  lineEl.innerHTML = lineText();
  paintFocus();
});
formulaEl.addEventListener('click', (e) => {
  const pill = e.target.closest('.sq-pill');
  if (!pill) return;
  state.note = '';
  state.f = state.f.includes(pill.dataset.t) ? [] : [pill.dataset.t];
  lineEl.innerHTML = lineText();
  paintFocus();
});

// 拖圆点：按住下面边上的一段拖
let drag = false;
const pt = (e) => {
  const r = figEl.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * VBW, y: ((e.clientY - r.top) / r.height) * VBH };
};
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.sq-hit')) return;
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
  if (isNum()) state.k = Math.max(1, Math.min(N - 1, Math.round((x / S) * N)));
  else state.r = Math.max(0.15, Math.min(0.7, x / S));
  setT(state.t);
});
const drop = () => (drag = false);
figEl.addEventListener('pointerup', drop);
figEl.addEventListener('pointercancel', drop);

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：i=第几个（0 和的平方，1 差的平方），mode=letter 或 number，t=滑杆的位置，b=圆点的位置（字母是 0.15 到 0.7，数字是 1 到 8），f=描边的项
if (Q.has('pv') || INSTANT) {
  window.__dbg = { state, PRESETS, ST, words, terms, realText, render, setT, step, animateTo, keysOf };
  if (Q.has('pv')) {
    state.i = Math.max(0, Math.min(PRESETS.length - 1, Number(Q.get('i')) || 0));
    state.mode = Q.get('mode') === 'number' ? 'number' : 'letter';
    if (state.mode === 'number') state.k = Math.max(1, Math.min(N - 1, Number(Q.get('b')) || state.k));
    else state.r = Math.max(0.15, Math.min(0.7, Number(Q.get('b')) || state.r));
    state.t = Math.max(0, Number(Q.get('t')) || 0);
    render();
    const f = (Q.get('f') || '').split(',').filter(Boolean);
    if (f.length) {
      state.f = f;
      lineEl.innerHTML = lineText();
      paintFocus();
    }
  }
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const op = (el) => el.style.opacity;
  const fill = (el) => getComputedStyle(el).fill;
  const cells = () => [...figEl.querySelectorAll('.sq-cell')];
  const cellAt = (r, c) => figEl.querySelector(`[data-cell="${r},${c}"]`);
  const texts = (sel) => [...figEl.querySelectorAll(sel)].map((el) => el.textContent);
  const vis = () => [...figEl.querySelectorAll('text.sq-tx')].filter((el) => op(el) !== '0').map((el) => el.textContent).join(' ');
  const names = (sel) => [...figEl.querySelectorAll(sel)].filter((el) => op(el) === '1').map((el) => el.textContent).join(' ');
  const pills = () => [...formulaEl.querySelectorAll('.sq-pill')].map((el) => el.textContent).join(' ');
  const plain = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const distinct = (list) => new Set(list).size;
  const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  /** 合成一次指针事件，落在图上 (x, y) 这个位置（图自己的坐标） */
  const pointer = (type, x, y, on) => {
    const r = figEl.getBoundingClientRect();
    on.dispatchEvent(new PointerEvent(type, { clientX: r.left + (x / VBW) * r.width, clientY: r.top + (y / VBH) * r.height, pointerId: 7, pointerType: 'mouse', bubbles: true, cancelable: true }));
  };
  const knobX = () => L + (1 - (isNum() ? state.k / N : state.r)) * S;
  const dragTo = (x) => {
    pointer('pointerdown', knobX(), T + S, figEl.querySelector('.sq-hit'));
    pointer('pointermove', L + x, T + S, figEl);
    pointer('pointerup', L + x, T + S, figEl);
  };

  // ---------- 和的平方，用字母 ----------
  state.i = 0;
  state.mode = 'letter';
  state.r = 0.3;
  state.t = 0;
  render();
  check('和的平方有三个站位，读数是「整个正方形」', state.i === 0 && maxT() === 2 && outEl.textContent === '整个正方形' && goEl.textContent === '分成四块' && Number(rangeEl.max) === 2 && listEl.querySelectorAll('[data-p]').length === 2);
  check('整个正方形：四块一个颜色、盖成一整块看不出缝，中间写 (a+b)²，下面不再重复写，边上写着 a、b、a+b', stage() === 0 && distinct(cells().map(fill)) === 1 && names('text.sq-whole') === '(a+b)²' && vis() === 'a b a+b b a a+b' && figEl.querySelectorAll('.sq-grid').length === 0 && plain(formulaEl) === '' && realEl.textContent === '' && figEl.querySelectorAll('.sq-cover').length === 1, `${vis()} | ${plain(formulaEl)}`);
  click(cellAt(0, 0));
  check('还没拆开时点它：不描边，提示先拆开', cells().every((el) => !el.classList.contains('is-focus')) && lineEl.textContent === '现在是一个完整的正方形，边长为 a+b，面积是 (a+b)²。按「分成四块」把它拆开，再看每一块。', lineEl.textContent);
  setT(1);
  check('分成四块：左下 a² 紫、两块 ab 黄、右上 b² 绿，各写着面积，整个的面积不写了', stage() === 1 && fill(cellAt(1, 0)) !== fill(cellAt(0, 0)) && fill(cellAt(0, 0)) === fill(cellAt(1, 1)) && fill(cellAt(0, 1)) !== fill(cellAt(0, 0)) && fill(cellAt(0, 1)) !== fill(cellAt(1, 0)) && distinct(cells().map(fill)) === 3 && names('text.sq-name') === 'a² ab ab b²' && names('text.sq-whole') === '' && pills() === 'a2 ab ab b2' && outEl.textContent === '分成四块' && goEl.textContent === '合并', `${names('text.sq-name')} | ${pills()}`);
  check('讲解：四块的面积加起来是整个正方形的面积', lineEl.textContent === '按图分成四块：a²、ab、ab、b²。四块的面积加起来，就是整个正方形的面积。点一块试试。');
  click(cellAt(0, 0));
  check('点左上那一块 ab：两块 ab 各描一圈边，式子里两个 ab 描边', cellAt(0, 0).classList.contains('is-focus') && cellAt(1, 1).classList.contains('is-focus') && !cellAt(1, 0).classList.contains('is-focus') && figEl.querySelectorAll('.sq-focus').length === 2 && formulaEl.querySelectorAll('.sq-pill.is-focus').length === 2 && lineEl.textContent === '两块长 a、宽 b 的长方形，每块面积是 a·b = ab，一共 2ab。', lineEl.textContent);
  click(cellAt(0, 0));
  check('再点一次：取消描边', cells().every((el) => !el.classList.contains('is-focus')) && !figEl.querySelector('.sq-focus') && !formulaEl.querySelector('.is-focus'));
  formulaEl.querySelector('[data-t="b2"]').click();
  check('点式子里的 b²：右上那一块描边', cellAt(0, 1).classList.contains('is-focus') && cells().filter((el) => el.classList.contains('is-focus')).length === 1 && lineEl.textContent === '右上那一块：长 b、宽 b，面积是 b·b = b²。');
  state.t = 2;
  setT(2);
  check('合并：式子是 a²+2·ab+b²，两个 ab 合成一个', stage() === 2 && pills() === 'a2 ab b2' && plain(formulaEl) === '(a+b)2 = a2 + 2·ab + b2' && outEl.textContent === '合并' && goEl.textContent === '还原' && lineEl.textContent === '两块 ab 同样大，合起来是 2ab。所以 (a+b)² = a²+2ab+b²。' && !formulaEl.querySelector('.is-focus'), `${pills()} | ${plain(formulaEl)}`);
  formulaEl.querySelector('[data-t="ab"]').click();
  check('合并以后点 ab：还是两块一起描边', cellAt(0, 0).classList.contains('is-focus') && cellAt(1, 1).classList.contains('is-focus') && !cellAt(1, 0).classList.contains('is-focus'));
  // 拖圆点
  dragTo(0.2 * S);
  check('按住圆点往左拖：a 占八成，b 占两成', Math.abs(state.r - 0.2) < 0.01 && Math.abs(cellAt(0, 0).getBoundingClientRect().width / figEl.querySelector('.sq-edge').getBoundingClientRect().width - 0.8) < 0.01, String(state.r));
  dragTo(S + 300);
  check('拖不出头：b 最多占七成', state.r === 0.7, String(state.r));
  dragTo(-300);
  check('拖不出头：b 最少占一成半', state.r === 0.15, String(state.r));
  state.r = 0.3;

  // ---------- 和的平方，用数字 ----------
  state.mode = 'number';
  state.k = 4;
  state.t = 0;
  render();
  check('换成数字：正方形是 9×9 个方格，边上写着 5、4、9 和 4、5、9', figEl.querySelectorAll('.sq-grid').length === 16 && vis() === '5 4 9 4 5 9' && names('text.sq-whole') === '9×9' && plain(formulaEl) === '', `${vis()} | ${names('text.sq-whole')}`);
  setT(1);
  check('用数字分成四块：25、20、20、16', names('text.sq-name') === '25 20 20 16' && pills() === '25 20 20 16' && lineEl.textContent.startsWith('按图分成四块：5×5、5×4、5×4、4×4。'));
  setT(2);
  check('用数字合并：25+2×20+16 = 81，和 9×9 对上了', plain(formulaEl) === '(5+4)2 = 25 + 2·20 + 16' && realEl.textContent === '用数检验：(5+4)² = 81；25+40+16 = 81。对上了。' && 25 + 40 + 16 === 81, realEl.textContent);
  dragTo(2.3 * (S / N));
  check('用数字拖圆点：跳到第 7 条格子线，b = 2', state.k === 2 && vis() === '7 2 9 2 7 9' && names('text.sq-name') === '49 14 14 4' && realEl.textContent === '用数检验：(7+2)² = 81；49+28+4 = 81。对上了。', `${state.k} | ${vis()} | ${names('text.sq-name')}`);
  dragTo(S + 300);
  check('用数字拖不出头：b 最多到 8', state.k === 8, String(state.k));
  dragTo(-300);
  check('用数字拖不出头：b 最少到 1', state.k === 1, String(state.k));
  state.k = 4;
  state.mode = 'letter';
  state.r = 0.3;
  state.t = 0;
  render();
  check('换回字母：方格没了', figEl.querySelectorAll('.sq-grid').length === 0 && plain(formulaEl) === '');

  // ---------- 差的平方，用字母 ----------
  listEl.querySelector('[data-p="1"]').click();
  const whole = fill(cellAt(1, 0));
  check('换到差的平方：四个站位，原来是边长为 a 的正方形，一种颜色，边上写着 a', state.i === 1 && state.t === 0 && maxT() === 3 && distinct(cells().map(fill)) === 1 && names('text.sq-whole') === 'a²' && vis() === 'a a' && plain(formulaEl) === '' && figEl.querySelectorAll('.sq-cover').length === 1 && outEl.textContent === '原来的正方形' && goEl.textContent === '去掉右边一条' && listEl.querySelector('[aria-pressed="true"]').textContent === '差的平方', `${vis()} | ${plain(formulaEl)}`);
  state.t = 1;
  setT(1);
  const red = fill(cellAt(1, 1));
  const hxOn = () => [...figEl.querySelectorAll('.sq-hx')].filter((el) => op(el) !== '0').length;
  check('去掉右边一条：右边一条涂红画斜线，写着 ab；剩下的写着 a(a−b)；边上写着 a−b、b、a 和 b、a−b、a', stage() === 1 && fill(cellAt(1, 1)) === fill(cellAt(0, 1)) && red !== whole && fill(cellAt(0, 0)) === whole && names('.sq-sub, .sq-name') === 'ab a(a−b)' && vis() === 'a−b b a b a−b a' && pills() === 'a2 ab' && plain(formulaEl) === '剩下的面积 a2 − ab' && lineEl.textContent === '去掉右边一条长 a、宽 b 的长条，面积是 ab。', `${names('.sq-sub, .sq-name')} | ${vis()} | ${plain(formulaEl)}`);
  check('这时剩下的和留下的两块各盖成一整块，斜线两层都在右边一条上', figEl.querySelectorAll('.sq-cover').length === 2 && hxOn() === 2 && Math.abs(cellAt(0, 1).getBoundingClientRect().bottom - cellAt(1, 1).getBoundingClientRect().top) < 0.01);
  click(cellAt(1, 1));
  check('点右下那一块（右边一条的下半截）：整条描一圈边，说这条要去掉', cellAt(0, 1).classList.contains('is-focus') && cellAt(1, 1).classList.contains('is-focus') && !cellAt(0, 0).classList.contains('is-focus') && figEl.querySelectorAll('.sq-focus').length === 1 && Math.abs(Number(figEl.querySelector('.sq-focus').getAttribute('height')) - S) < 0.01 && Math.abs(Number(figEl.querySelector('.sq-focus').getAttribute('width')) - 0.3 * S) < 0.01 && formulaEl.querySelector('[data-t="right"]').classList.contains('is-focus') && lineEl.textContent === '右边一条长 a、宽 b 的长条，面积是 a·b = ab，去掉。', lineEl.textContent);
  click(cellAt(1, 0));
  check('点留下的那一块：不描边，说它是一个长方形、还不是正方形', cells().every((el) => !el.classList.contains('is-focus')) && !formulaEl.querySelector('.is-focus') && lineEl.textContent === '剩下的这是一个长方形：长 a、宽 a−b，面积是 a(a−b)。还不是正方形，所以还要再去掉上面一条。', lineEl.textContent);
  state.t = 2;
  setT(2);
  const corner = fill(cellAt(0, 1));
  check('再去掉上面一条：左上也涂红，右上角更深、两个方向的斜线叠在一起，留下的小正方形写着 (a−b)²', stage() === 2 && fill(cellAt(0, 0)) === red && corner !== red && fill(cellAt(1, 1)) === red && fill(cellAt(1, 0)) === whole && names('.sq-sub, .sq-name') === '(a−b)² ab' && pills() === 'a2 ab ab' && plain(formulaEl) === '剩下的面积 a2 − ab − ab' && lineEl.textContent.startsWith('再去掉上面一条') && hxOn() === 4 && figEl.querySelectorAll('.sq-cover').length === 0, `${names('.sq-sub, .sq-name')} | ${plain(formulaEl)}`);
  click(cellAt(0, 1));
  check('还没加回来时点右上角：两条一起描边，留下的小正方形不描边', cellAt(0, 0).classList.contains('is-focus') && cellAt(0, 1).classList.contains('is-focus') && cellAt(1, 1).classList.contains('is-focus') && !cellAt(1, 0).classList.contains('is-focus') && formulaEl.querySelectorAll('.sq-pill.is-focus').length === 2 && lineEl.textContent === '右上角这个小正方形，在右边一条里，也在上面一条里：被减了两次。', lineEl.textContent);
  state.t = 3;
  setT(3);
  check('加回一个角：右上角变绿、斜线没了，写着 +b²，这时式子左边才是 (a−b)²', stage() === 3 && fill(cellAt(0, 1)) !== corner && fill(cellAt(0, 1)) !== red && names('.sq-sub, .sq-name, .sq-corner') === '(a−b)² +b²' && pills() === 'a2 ab ab b2' && plain(formulaEl) === '(a−b)2 = a2 − ab − ab + b2' && hxOn() === 2 && goEl.textContent === '还原' && lineEl.textContent.endsWith('所以 (a−b)² = a²−2ab+b²。'), `${names('.sq-sub, .sq-name, .sq-corner')} | ${plain(formulaEl)}`);
  click(cellAt(0, 1));
  check('加回来以后点右上角：只对着 +b²，只它自己描边', cells().filter((el) => el.classList.contains('is-focus')).length === 1 && cellAt(0, 1).classList.contains('is-focus') && formulaEl.querySelectorAll('.sq-pill.is-focus').length === 1 && formulaEl.querySelector('[data-t="corner"]').classList.contains('is-focus') && lineEl.textContent === '右上角的小正方形边长 b，面积是 b·b = b²。它在两条里各被减了一次，多减了一次，加回来。', lineEl.textContent);
  formulaEl.querySelector('[data-t="top"]').click();
  check('加回来以后点式子里上面一条 ab：只描左上那一块（角已经加回来了）', cellAt(0, 0).classList.contains('is-focus') && !cellAt(0, 1).classList.contains('is-focus') && cells().filter((el) => el.classList.contains('is-focus')).length === 1);
  formulaEl.querySelector('[data-t="all"]').click();
  check('点式子里的 a²：沿整个正方形的边描一圈', cells().every((el) => el.classList.contains('is-focus')) && figEl.querySelectorAll('.sq-focus').length === 1 && Number(figEl.querySelector('.sq-focus').getAttribute('width')) === S);
  setT(1);
  check('退回站位 1：描边都清掉', cells().every((el) => !el.classList.contains('is-focus')) && !figEl.querySelector('.sq-focus') && !formulaEl.querySelector('.is-focus'));

  // ---------- 差的平方，用数字 ----------
  state.mode = 'number';
  state.k = 4;
  state.t = 3;
  state.s = -1;
  render();
  check('用数字：9−4 = 5，81−36−36+16 = 25；长条在图上和式子里都写 9×4', plain(formulaEl) === '(9−4)2 = 81 − 9×4 − 9×4 + 16' && names('.sq-sub, .sq-name, .sq-corner') === '5×5 +16' && realEl.textContent === '用数检验：(9−4)² = 25；81−36−36+16 = 25。对上了。' && vis() === '5 4 9 4 5 9', `${plain(formulaEl)} | ${names('.sq-sub, .sq-name, .sq-corner')} | ${realEl.textContent}`);
  state.t = 1;
  setT(1);
  check('用数字、去掉右边一条：写着 9×4，剩下 9×5', names('.sq-sub, .sq-name') === '9×4 9×5' && pills() === '81 9×4' && plain(formulaEl) === '剩下的面积 81 − 9×4', `${names('.sq-sub, .sq-name')} | ${pills()}`);
  state.mode = 'letter';
  state.r = 0.3;
  render();

  // ---------- 按钮 ----------
  state.i = 0;
  state.t = 0;
  render();
  step();
  check('按一下：分成四块', state.t === 1 && goEl.textContent === '合并');
  step();
  check('再按一下：合并', state.t === 2 && goEl.textContent === '还原');
  step();
  check('再按一下：还原', state.t === 0 && goEl.textContent === '分成四块');
  listEl.querySelector('[data-p="1"]').click();
  step();
  step();
  step();
  check('差的平方连按三下：到加回一个角', state.t === 3 && outEl.textContent === '加回一个角' && goEl.textContent === '还原');
  step();
  check('再按一下：回到原来的正方形', state.t === 0 && outEl.textContent === '原来的正方形');
  setT(2.5);
  check('滑杆停在半路：读数是再去掉上面一条，按钮是加回一个角', outEl.textContent === '再去掉上面一条' && goEl.textContent === '加回一个角');
  listEl.querySelector('[data-p="1"]').click();
  check('换到当前这一个：不动', state.i === 1 && state.t === 2.5);
  setT(1.5);
  listEl.querySelector('[data-p="0"]').click();
  check('换到和的平方：从头开始', state.i === 0 && state.t === 0 && maxT() === 2 && outEl.textContent === '整个正方形');
  modeEl.querySelector('[data-mode="number"]').click();
  check('换成数字：滑杆不动', state.mode === 'number' && state.t === 0 && Number(rangeEl.max) === 2);
  modeEl.querySelector('[data-mode="letter"]').click();

  // 画面居中：正方形在图的横向正中
  const boxF = figEl.getBoundingClientRect(), boxE = figEl.querySelector('.sq-edge').getBoundingClientRect();
  check('正方形在图的横向正中', Math.abs((boxE.left + boxE.right) / 2 - (boxF.left + boxF.right) / 2) < 1.5, String((boxE.left + boxE.right) / 2 - (boxF.left + boxF.right) / 2));
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  state.i = 0;
  state.mode = 'letter';
  state.r = 0.3;
  state.t = 0;
  render();
  return { checks };
});
