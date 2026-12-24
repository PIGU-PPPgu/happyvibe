// 面积拼图：北师大版七年级下册 1.2「动手」里的小件。多项式乘多项式画出来是几块面积的和：
// 长方形相邻的两条边各分成两段，每一块的面积是一项积，下面的展开式一项对着一块。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时按钮的动画立即完成
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (INSTANT || STILL) document.documentElement.classList.add('is-instant');
const MINUS = '\u2212';
const TIMES = '×';
/** 展开式里的项按次序各用一种颜色 */
const HUE = ['a', 'b', 'd', 'e'];

// ---------- 图的尺寸（SVG 自己的坐标） ----------

const L = 58, TOP = 50, IW = 280, IH = 210; // 图的左边和上边留出写尺寸线的位置
const VBW = L + IW + 14, VBH = TOP + IH + 12;
const NCOL = 8, NROW = 6; // 用数字时，长方形是 8×6 个方格
const R = (n) => Math.round(n * 100) / 100;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);
const plain = (s) => s.replace(/<[^>]+>/g, '');
/** SVG 里的文字不认 <sup>，上标改用现成的上标数字 */
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const svgText = (html) => html.replace(/<sup>(\d+)<\/sup>/g, (_, d) => [...d].map((c) => SUP[c]).join(''));

// ---------- 题目 ----------

const PRESETS = [
  { id: 'general', name: '通用', exp: '(a+b)(m+n)', desc: '拖动边上的圆点，分割线跟着动，四块跟着变。点一块，看它对应展开式里的哪一项。' },
  { id: 'yard', name: '操场', exp: '(a+3b)(2b+3a)', desc: '整个操场分成 A、B、C、D 四个区域。分到四块以后，把是同类项的两块点出来。' },
  { id: 'frame', name: '风景画', exp: '(a−2x)(b−2x)', desc: '四周留出宽 x 的空白。看去掉的两条边，和加回来的四个角。点一块，看它对应展开式里的哪一项。' },
];
/** name 是滑杆旁边的读数，go 是按钮上的字 */
const ST = {
  general: { name: ['整个', '切成两条', '四块'], go: ['切成两条', '分成四块', '还原'] },
  yard: { name: ['整个操场', '切成两条', '四块', '合并以后'], go: ['切成两条', '分成四块', '合并同类项', '还原'] },
  frame: { name: ['原来的长方形', '去掉两条边', '加回四个角'], go: ['去掉两条边', '加回四个角', '还原'] },
};
const LIKE = 'AD'; // 操场里是同类项的两块

// ---------- 界面上的几块 ----------

const figEl = $('#fig'), formulaEl = $('#formula'), realEl = $('#real'), lineEl = $('#line'), descEl = $('#desc');
const modeEl = $('#mode'), sliderEl = $('#slider'), rangeEl = $('#t'), outEl = $('#outT'), goEl = $('#go'), listEl = $('#list');
const state = { i: 0, t: 0, s: -1, mode: 'letter', rx: 0.45, ry: 0.4, a: 3, r: 2, f: [], picked: [], note: '', hold: false };
const cur = () => PRESETS[state.i];
const maxT = () => ST[cur().id].name.length - 1;
const stage = () => Math.min(maxT(), Math.floor(state.t + 0.25));
const isNum = () => cur().id === 'general' && state.mode === 'number';
const hueOf = (k) => (cur().id === 'frame' ? ['a', 'n', 'n', 'd', 'a'][k] : HUE[k]);

/** 两条边各分成几段：画出来的长度和边上写的字 */
function geom() {
  const u = IW / NCOL;
  if (cur().id === 'general') {
    if (isNum()) {
      return { wx: [state.a * u, (NCOL - state.a) * u], hy: [state.r * u, (NROW - state.r) * u], w: [String(state.a), String(NCOL - state.a)], h: [String(state.r), String(NROW - state.r)], wt: String(NCOL), ht: String(NROW) };
    }
    return { wx: [state.rx * IW, (1 - state.rx) * IW], hy: [state.ry * IH, (1 - state.ry) * IH], w: ['a', 'b'], h: ['m', 'n'], wt: 'a+b', ht: 'm+n' };
  }
  if (cur().id === 'yard') return { wx: [IW / 2, IW / 2], hy: [IH / 2, IH / 2], w: ['2b', '3a'], h: ['a', '3b'], wt: '2b+3a', ht: 'a+3b' };
  return { wx: [0.6, 3.6, 0.6].map((v) => (v / 4.8) * IW), hy: [0.6, 2.4, 0.6].map((v) => (v / 3.6) * IH), w: ['x', 'a−2x', 'x'], h: ['x', 'b−2x', 'x'], wt: 'a', ht: 'b' };
}

/** 展开式里的每一项：写着什么、对着哪几块（[行, 列]）、点一下说什么 */
function terms() {
  const id = cur().id;
  if (id === 'general') {
    const g = geom();
    const num = isNum();
    const [a, b] = num ? g.w.map(Number) : ['a', 'b'];
    const [m, n] = num ? g.h.map(Number) : ['m', 'n'];
    const one = (c, r, x, y) => (num ? { html: `${x}${TIMES}${y}`, say: `长 ${x}、宽 ${y}，面积是 ${x}×${y} = ${x * y}`, cells: [[r, c]] } : { html: `${x}${y}`, say: `长 ${x}、宽 ${y}，面积是 ${x}·${y} = ${x}${y}`, cells: [[r, c]] });
    return [one(0, 0, a, m), one(0, 1, a, n), one(1, 0, b, m), one(1, 1, b, n)];
  }
  if (id === 'yard') {
    const one = (html, tag, by, ay, say) => ({ html, tag, say, cells: [[tag === 'A' || tag === 'B' ? 0 : 1, tag === 'A' || tag === 'C' ? 0 : 1]] });
    return [
      one('2ab', 'A', '', '', 'A 区：长 2b、宽 a，面积是 2b·a = 2ab'),
      one('3a<sup>2</sup>', 'B', '', '', 'B 区：长 3a、宽 a，面积是 3a·a = 3a²'),
      one('6b<sup>2</sup>', 'C', '', '', 'C 区：长 2b、宽 3b，面积是 2b·3b = 6b²'),
      one('9ab', 'D', '', '', 'D 区：长 3a、宽 3b，面积是 3a·3b = 9ab'),
    ];
  }
  const all = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [r, c]));
  const col = (c) => [0, 1, 2].map((r) => [r, c]);
  const row = (r) => [0, 1, 2].map((c) => [r, c]);
  return [
    { html: 'ab', say: '原来的长方形：长 a、宽 b，面积是 ab', cells: all },
    { html: '2ax', say: '上下两条空白按长 a 算：a·2x = 2ax。去掉，记作 −2ax', cells: [...row(0), ...row(2)] },
    { html: '2bx', say: '左右两条空白按宽 b 算：2x·b = 2bx。去掉，记作 −2bx', cells: [...col(0), ...col(2)] },
    { html: '4x<sup>2</sup>', say: '四个角的小正方形，每个是 x·x = x²。每个被减了两次，加回来一次，一共 4x²', cells: [[0, 0], [0, 2], [2, 0], [2, 2]] },
    { html: '(a−2x)(b−2x)', say: '画面：长 a−2x、宽 b−2x，面积是 (a−2x)(b−2x)', cells: [[1, 1]] },
  ];
}

/** 尺寸线：离边 12，两端各一小道，字写在离图远的那一侧 */
function dim(a, b, at, label, horizontal, k = 0) {
  const off = 12 + k * 17;
  const [x1, y1, x2, y2] = horizontal ? [a, at - off, b, at - off] : [at - off, a, at - off, b];
  const tick = (x, y) => `<line class="ar-dim" x1="${R(x - (horizontal ? 0 : 4))}" y1="${R(y - (horizontal ? 4 : 0))}" x2="${R(x + (horizontal ? 0 : 4))}" y2="${R(y + (horizontal ? 4 : 0))}"/>`;
  const mid = (a + b) / 2;
  const word = horizontal
    ? `<text class="ar-tx" x="${R(mid)}" y="${R(at - off - 6)}" text-anchor="middle">${label}</text>`
    : `<text class="ar-tx" x="${R(at - off - 6)}" y="${R(mid)}" text-anchor="end" dominant-baseline="central">${label}</text>`;
  return `<line class="ar-dim" x1="${R(x1)}" y1="${R(y1)}" x2="${R(x2)}" y2="${R(y2)}"/>${tick(x1, y1)}${tick(x2, y2)}${word}`;
}

/** 分割线上的圆点：竖的那条在底边上，横的那条在右边上。按住它拖 */
function handle(kind, x, y) {
  const on = kind === 'v' ? 1 : 2;
  const tri = (pts) => `<path class="ar-knob-glyph" d="${pts}"/>`;
  const arrows =
    kind === 'v'
      ? tri(`M${R(x - 3.4)} ${R(y - 3)} L${R(x - 6.6)} ${R(y)} L${R(x - 3.4)} ${R(y + 3)} Z`) + tri(`M${R(x + 3.4)} ${R(y - 3)} L${R(x + 6.6)} ${R(y)} L${R(x + 3.4)} ${R(y + 3)} Z`)
      : tri(`M${R(x - 3)} ${R(y - 3.4)} L${R(x + 3)} ${R(y - 3.4)} L${R(x)} ${R(y - 6.6)} Z`) + tri(`M${R(x - 3)} ${R(y + 3.4)} L${R(x + 3)} ${R(y + 3.4)} L${R(x)} ${R(y + 6.6)} Z`);
  const line =
    kind === 'v'
      ? `<line class="ar-hit" data-drag="v" data-on="${on}" x1="${R(x)}" y1="${R(y - 14)}" x2="${R(x)}" y2="${R(y + 14)}"/>`
      : `<line class="ar-hit is-v" data-drag="h" data-on="${on}" x1="${R(x - 14)}" y1="${R(y)}" x2="${R(x + 14)}" y2="${R(y)}"/>`;
  return `${line}<g class="ar-knob-g${kind === 'h' ? ' is-v' : ''}" data-on="${on}"><circle class="ar-knob" cx="${R(x)}" cy="${R(y)}" r="10"/>${arrows}</g>`;
}

/** 画图：方格、每一块、字、尺寸线、分割线上的圆点 */
function paint() {
  const id = cur().id, g = geom(), T = terms(), u = IW / NCOL;
  const xs = [L], ys = [TOP];
  g.wx.forEach((w) => xs.push(xs[xs.length - 1] + w));
  g.hy.forEach((h) => ys.push(ys[ys.length - 1] + h));
  const isCorner = (r, c) => r !== 1 && c !== 1;
  let out = '<defs><pattern id="ar-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="ar-hatch" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>';
  // 用数字时画方格，数一数就知道长和宽。方格画在块的上面，块涂了颜色也数得清
  let grid = '';
  if (isNum()) {
    for (let c = 1; c < NCOL; c++) grid += `<line class="ar-grid" x1="${R(L + c * u)}" y1="${TOP}" x2="${R(L + c * u)}" y2="${TOP + IH}"/>`;
    for (let r = 1; r < NROW; r++) grid += `<line class="ar-grid" x1="${L}" y1="${R(TOP + r * u)}" x2="${L + IW}" y2="${R(TOP + r * u)}"/>`;
  }
  g.hy.forEach((_, r) =>
    g.wx.forEach((_, c) => {
      const x = xs[c], y = ys[r], w = xs[c + 1] - x, h = ys[r + 1] - y;
      // 风景画里 ab 对着整个长方形，只从式子里点它才描边，不算在哪一块上
      const own = T.map((t, k) => (t.cells.some(([rr, cc]) => rr === r && cc === c) ? k : -1)).filter((k) => k >= 0 && (id !== 'frame' || k !== 0));
      // 切成两条时每条一色：通用题竖着切，操场横着切
      const strip = id === 'general' ? (c ? 'b' : 'a') : r ? 'b' : 'a';
      const hue = HUE[own[0]];
      // 风景画每一块的颜色随站位变（四个角先深红、后变绿），写在样式表的 f-c、f-n、f-p 里，这里不写内联的，免得压住
      const cls = id === 'frame' ? (isCorner(r, c) ? 'f-c' : r === 1 && c === 1 ? 'f-p' : 'f-n') : '';
      const tone = id === 'frame' ? '' : `--fill:var(--isl-${hue});--edge:var(--isl-${hue}-edge);--ink:var(--isl-${hue}-ink);`;
      out += `<rect class="ar-cell ${cls}" data-cell="${r},${c}" data-own="${own.join(' ')}" x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" style="${tone}--strip:var(--isl-${strip})"/>`;
      if (id === 'frame' && cls !== 'f-p') out += `<rect class="ar-hx${isCorner(r, c) ? ' is-c' : ''}" x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}"/>`;
      const cx = x + w / 2, cy = y + h / 2;
      if (id === 'yard') out += `<text class="ar-tag" x="${R(cx)}" y="${R(cy - 9)}" text-anchor="middle">${'ABCD'[r * 2 + c]}</text>`;
      if (id !== 'frame') out += `<text class="ar-name" data-on="2" x="${R(cx)}" y="${R(cy + (id === 'yard' ? 13 : 7))}" text-anchor="middle">${svgText(T[own[0]].html)}</text>`;
      else if (r === 1 && c === 1) out += `<text class="ar-name" data-on="1" x="${R(cx)}" y="${R(cy - 4)}" text-anchor="middle">画面</text><text class="ar-small" data-on="1" x="${R(cx)}" y="${R(cy + 16)}" text-anchor="middle">(a−2x)(b−2x)</text>`;
      else if (r === 1 || c === 1) out += `<text class="ar-name" data-on="1" x="${R(cx)}" y="${R(cy + 6)}" text-anchor="middle">${r === 1 ? 'bx' : 'ax'}</text>`;
      else out += `<text class="ar-name" data-on="2" x="${R(cx)}" y="${R(cy + 6)}" text-anchor="middle">x²</text>`;
    }),
  );
  out += grid;
  // 只在某一个站位出现的字：整个长方形的面积、每一条的面积
  if (id === 'general') {
    out += `<text class="ar-whole" data-only="0" x="${L + IW / 2}" y="${TOP + IH / 2 + 7}" text-anchor="middle">${isNum() ? `${NCOL}${TIMES}${NROW}` : '(a+b)(m+n)'}</text>`;
    const each = isNum() ? [`${g.w[0]}(${g.h[0]}+${g.h[1]})`, `${g.w[1]}(${g.h[0]}+${g.h[1]})`] : ['a(m+n)', 'b(m+n)'];
    out += each.map((s, j) => `<text class="ar-sub" data-only="1" x="${R(xs[j] + g.wx[j] / 2)}" y="${TOP + IH / 2 + 5}" text-anchor="middle">${s}</text>`).join('');
    out += handle('v', xs[1], TOP + IH) + handle('h', L + IW, ys[1]);
  } else if (id === 'yard') {
    out += `<text class="ar-whole" data-only="0" x="${L + IW / 2}" y="${TOP + IH / 2 + 7}" text-anchor="middle">(a+3b)(2b+3a)</text>`;
    out += `<text class="ar-sub" data-only="1" x="${L + IW / 2}" y="${R(ys[0] + g.hy[0] / 2 + 5)}" text-anchor="middle">a(2b+3a)</text><text class="ar-sub" data-only="1" x="${L + IW / 2}" y="${R(ys[1] + g.hy[1] / 2 + 5)}" text-anchor="middle">3b(2b+3a)</text>`;
  } else {
    out += `<text class="ar-whole" data-only="0" x="${L + IW / 2}" y="${TOP + IH / 2 + 7}" text-anchor="middle">ab</text>`;
    // 画面的边：四周各留 x
    out += `<rect class="ar-frame-line" x="${R(xs[1])}" y="${R(ys[1])}" width="${R(g.wx[1])}" height="${R(g.hy[1])}" rx="2"/>`;
  }
  out += `<rect class="ar-edge" x="${L}" y="${TOP}" width="${IW}" height="${IH}" rx="3"/>`;
  g.wx.forEach((w, c) => (out += dim(xs[c], xs[c + 1], TOP, g.w[c], true)));
  if (g.wx.length > 1) out += dim(L, L + IW, TOP, g.wt, true, 1);
  g.hy.forEach((h, r) => (out += dim(ys[r], ys[r + 1], L, g.h[r], false)));
  out += dim(TOP, TOP + IH, L, g.ht, false, g.hy.length > 1 ? 1 : 0);
  figEl.innerHTML = out;
}

/** 式子：原式、切成两条、四块（、合并以后）。每一段跟着站位亮，项是胶囊，颜色对着图上的块 */
function paintFormula() {
  const id = cur().id, T = terms();
  const pill = (k, html, say) => {
    const hue = hueOf(Number(k.split(' ')[0]));
    return `<button type="button" class="ar-pill" data-t="${k}" data-say="${say || T[Number(k.split(' ')[0])].say}" aria-pressed="false" style="--p-fill:var(--isl-${hue});--p-ink:var(--isl-${hue}-ink)">${html}</button>`;
  };
  const f = (on, html) => `<span data-f="${on}">${html}</span>`;
  let out = '';
  if (id === 'general') {
    if (isNum()) {
      const g = geom(), [a, b] = g.w, [m, n] = g.h;
      out += f(0, `(${a}+${b})(${m}+${n})`) + f(1, `= ${pill('0 1', `${a}(${m}+${n})`, `左边一条：长 ${a}、宽 ${NROW}，面积是 ${a}×${NROW} = ${Number(a) * NROW}`)} + ${pill('2 3', `${b}(${m}+${n})`, `右边一条：长 ${b}、宽 ${NROW}，面积是 ${b}×${NROW} = ${Number(b) * NROW}`)}`);
      out += f(2, `= ${pill('0', `${a}×${m}`)} + ${pill('1', `${a}×${n}`)} + ${pill('2', `${b}×${m}`)} + ${pill('3', `${b}×${n}`)}`);
    } else {
      out += f(0, '(a+b)(m+n)') + f(1, `= ${pill('0 1', 'a(m+n)', '左边一条：长 a、宽 m+n，面积是 a(m+n)')} + ${pill('2 3', 'b(m+n)', '右边一条：长 b、宽 m+n，面积是 b(m+n)')}`);
      out += f(2, `= ${pill('0', 'am')} + ${pill('1', 'an')} + ${pill('2', 'bm')} + ${pill('3', 'bn')}`);
    }
  } else if (id === 'yard') {
    out += f(0, '(a+3b)(2b+3a)') + f(1, `= ${pill('0 1', 'a(2b+3a)', '上面一条：长 2b+3a、宽 a，面积是 a(2b+3a)')} + ${pill('2 3', '3b(2b+3a)', '下面一条：长 2b+3a、宽 3b，面积是 3b(2b+3a)')}`);
    out += f(2, `= ${pill('0', '2ab')} + ${pill('1', '3a<sup>2</sup>')} + ${pill('2', '6b<sup>2</sup>')} + ${pill('3', '9ab')}`);
    out += f(3, `= ${pill('1', '3a<sup>2</sup>')} + ${pill('0 3', '11ab', '2ab 和 9ab 都是 ab，是同类项，合并成 11ab')} + ${pill('2', '6b<sup>2</sup>')}`);
  } else {
    out += f(0, '(a−2x)(b−2x)') + f(1, `= ${pill('0', 'ab')} ${MINUS} ${pill('1', '2ax')} ${MINUS} ${pill('2', '2bx')}`) + f(2, `+ ${pill('3', '4x<sup>2</sup>')}`);
  }
  formulaEl.innerHTML = out;
}

/** 每个站位说的话 */
const LINES = {
  general: [
    () => (isNum() ? `长 ${NCOL}、宽 ${NROW} 的长方形，面积是 ${NCOL}×${NROW} = ${NCOL * NROW}。` : '长 a+b、宽 m+n 的长方形，面积是 (a+b)(m+n)。'),
    () => {
      if (!isNum()) return '先竖着切成两条：左边 a(m+n)，右边 b(m+n)。';
      const [a, b] = geom().w.map(Number);
      return `竖着切成两条：左边 ${a}×${NROW} = ${a * NROW}，右边 ${b}×${NROW} = ${b * NROW}。`;
    },
    () => {
      if (!isNum()) return '每条再横着切开，一共四块：am、an、bm、bn。四块的面积加起来，就是整个长方形的面积。拖一拖边上的圆点，四块跟着变。';
      const vals = terms().map((t) => Number(t.say.split('= ')[1]));
      return `每条再切开，一共四块：${vals.join('、')}，加起来是 ${vals.reduce((s, v) => s + v, 0)}，和整个长方形一样多。拖一拖边上的圆点，数跟着变。`;
    },
  ],
  yard: [
    () => '整个操场：长 2b+3a、宽 a+3b，面积是 (a+3b)(2b+3a)。',
    () => '先把宽分成 a 和 3b，切成上下两条：a(2b+3a) 和 3b(2b+3a)。',
    () => '每条再切开，一共四块，正好是 A、B、C、D 四个区域。四块里有两块是同类项，点出来。',
    () => '2ab 和 9ab 都是 ab，是同类项，合并成 11ab。整个操场的面积是 3a²+11ab+6b²。',
  ],
  frame: [
    () => '原来的风景画长 a、宽 b，面积是 ab。四周各留出宽 x 的空白，中间是画面。',
    () => '上下两条空白按长 a 算，去掉 a·2x = 2ax；左右两条按宽 b 算，去掉 2x·b = 2bx。四个角每个被减了两次。',
    () => '四个角加回来：2x·2x = 4x²。画面的面积是 ab−2ax−2bx+4x²。',
  ],
};

function lineText() {
  if (state.note) return state.note;
  if (state.f.length) {
    const key = state.f.join(' ');
    const pill = [...formulaEl.querySelectorAll('.ar-pill')].find((el) => el.dataset.t === key);
    return `${pill ? pill.dataset.say : state.f.map((k) => terms()[k].say).join('。')}。`;
  }
  return LINES[cur().id][stage()]();
}

/** 用数检验：到最后一步才出来 */
function realText() {
  const id = cur().id;
  if (id === 'general') {
    if (isNum()) {
      const [a, b] = geom().w.map(Number), [m, n] = geom().h.map(Number);
      const vals = [a * m, a * n, b * m, b * n];
      return `用数检验：整个 ${NCOL}×${NROW} = ${NCOL * NROW}；${a}×${m}+${a}×${n}+${b}×${m}+${b}×${n} = ${vals.join('+')} = ${vals.reduce((s, v) => s + v, 0)}。对上了。`;
    }
    return `用数检验：取 a = 1，b = 2，m = 3，n = 4。(a+b)(m+n) = 3×7 = ${(1 + 2) * (3 + 4)}；am+an+bm+bn = 1×3+1×4+2×3+2×4 = ${1 * 3 + 1 * 4 + 2 * 3 + 2 * 4}。对上了。`;
  }
  if (id === 'yard') return `用数检验：取 a = 1，b = 2。(a+3b)(2b+3a) = 7×7 = ${(1 + 6) * (4 + 3)}；3a²+11ab+6b² = 3+22+24 = ${3 + 22 + 24}。对上了。`;
  return `用数检验：取 a = 10，b = 8，x = 1。(a−2x)(b−2x) = 8×6 = ${(10 - 2) * (8 - 2)}；ab−2ax−2bx+4x² = 80−20−16+4 = ${80 - 20 - 16 + 4}。对上了。`;
}

/** 一块对着展开式里的哪几项。风景画加回四个角以后，四个角只对着 4x² */
function ownOf(cell) {
  const own = cell.dataset.own.split(' ').map(Number);
  return cur().id === 'frame' && cell.classList.contains('f-c') && stage() >= 2 ? [3] : own;
}

/** 点选的块和式子里的项互相描边 */
function paintFocus() {
  const whole = cur().id === 'frame' && state.f.includes(0); // 点的是 ab：整个长方形描边
  figEl.querySelectorAll('.ar-cell').forEach((el) => {
    const own = ownOf(el), [r, c] = el.dataset.cell.split(',').map(Number);
    el.classList.toggle('is-focus', whole || state.f.some((k) => own.includes(k)));
    el.classList.toggle('is-pick', state.picked.some(([rr, cc]) => rr === r && cc === c));
    el.classList.toggle('is-like', cur().id === 'yard' && 'AD'.includes('ABCD'[r * 2 + c]));
  });
  formulaEl.querySelectorAll('.ar-pill').forEach((el) => {
    const ts = el.dataset.t.split(' ').map(Number);
    const on = state.f.some((k) => ts.includes(k));
    el.classList.toggle('is-focus', on);
    el.setAttribute('aria-pressed', String(on));
  });
}

/** 滑杆在 t（0 到最后一个站位）：图、式子、讲解一起跟着站位走 */
function setT(t) {
  state.t = Math.max(0, Math.min(maxT(), t));
  const s = stage();
  if (s !== state.s) {
    // 换了站位，点选的都清掉
    state.s = s;
    state.f = [];
    state.picked = [];
    if (!state.hold) state.note = '';
    state.hold = false;
  }
  figEl.dataset.stage = String(s);
  figEl.querySelectorAll('[data-on]').forEach((el) => {
    el.style.opacity = String(smooth(clamp01((state.t - (Number(el.dataset.on) - 0.5)) / 0.5)));
  });
  figEl.querySelectorAll('[data-only]').forEach((el) => {
    el.style.opacity = Number(el.dataset.only) === s ? '1' : '0';
  });
  formulaEl.querySelectorAll('[data-f]').forEach((el) => {
    const v = smooth(clamp01((state.t - (Number(el.dataset.f) - 0.5)) / 0.5));
    el.style.opacity = String(v);
    el.classList.toggle('is-on', v > 0.95);
  });
  realEl.innerHTML = s === maxT() ? realText() : '';
  lineEl.innerHTML = lineText();
  paintFocus();
  const target = state.t >= maxT() - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1; // 按一下走到哪个站位
  rangeEl.max = String(maxT());
  rangeEl.value = String(state.t);
  sliderEl.style.setProperty('--pg-slider-end', `${(state.t / maxT()) * 100}%`);
  outEl.textContent = ST[cur().id].name[s];
  goEl.querySelector('span').textContent = target === 0 ? '还原' : ST[cur().id].go[target - 1];
}

function paintList() {
  listEl.innerHTML = PRESETS.map((p, i) => `<button type="button" class="ar-pick" data-p="${i}" aria-pressed="${i === state.i}">${p.name}</button>`).join('');
}

function render() {
  state.f = [];
  state.picked = [];
  state.note = '';
  state.hold = false;
  modeEl.hidden = cur().id !== 'general';
  modeEl.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  descEl.textContent = isNum() ? '拖动边上的圆点，分割线跳到格子线上，长和宽变成别的数，四块的面积跟着变。点一块，看它对应展开式里的哪一项。' : cur().desc;
  figEl.dataset.p = cur().id;
  paint();
  paintFormula();
  paintList();
  state.s = -1;
  setT(Math.min(state.t, maxT()));
}

// ---------- 事件 ----------

let raf = 0;
let timer = 0;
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
  clearTimeout(timer);
  const target = state.t >= maxT() - 1e-6 ? 0 : Math.floor(state.t + 1e-6) + 1;
  animateTo(target);
}
goEl.addEventListener('click', step);
listEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-p]');
  if (!btn || Number(btn.dataset.p) === state.i) return;
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  state.i = Number(btn.dataset.p);
  state.t = 0;
  render();
});
modeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === state.mode) return;
  state.mode = btn.dataset.mode;
  render();
});
// 手一碰滑杆，按钮带出来的滑动就停
rangeEl.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
rangeEl.addEventListener('input', (e) => {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  setT(Number(e.target.value));
});

/** 操场分到四块：把是同类项的两块点出来 */
function pick(r, c) {
  const had = state.picked.some(([rr, cc]) => rr === r && cc === c);
  state.picked = had ? state.picked.filter(([rr, cc]) => !(rr === r && cc === c)) : [...state.picked, [r, c]];
  const T = terms();
  if (state.picked.length < 2) {
    state.note = state.picked.length ? `选了 ${'ABCD'[r * 2 + c]} 区。再点一块。` : '';
  } else if (state.picked.map(([rr, cc]) => 'ABCD'[rr * 2 + cc]).sort().join('') === LIKE) {
    state.note = '找对了：2ab 和 9ab 都是 ab，是同类项，合并成 11ab。整个操场的面积是 3a²+11ab+6b²。';
    state.hold = true;
    const go = () => {
      state.picked = [];
      animateTo(3);
    };
    clearTimeout(timer);
    if (INSTANT) go();
    else timer = setTimeout(go, 900);
  } else {
    const [p, q] = state.picked.map(([rr, cc]) => rr * 2 + cc);
    state.note = `${svgText(T[p].html)} 和 ${svgText(T[q].html)} 不是同类项：字母的指数不一样。再找一找。`;
    if (!INSTANT) {
      state.picked.forEach(([rr, cc]) => figEl.querySelector(`[data-cell="${rr},${cc}"]`)?.classList.add('is-wrong'));
      setTimeout(() => figEl.querySelectorAll('.is-wrong').forEach((el) => el.classList.remove('is-wrong')), 600);
    }
    state.picked = [];
  }
  paintFocus();
  lineEl.innerHTML = lineText();
}

figEl.addEventListener('click', (e) => {
  const cell = e.target.closest('.ar-cell');
  if (!cell) return;
  const [r, c] = cell.dataset.cell.split(',').map(Number);
  if (cur().id === 'yard' && stage() === 2) return pick(r, c);
  const own = ownOf(cell);
  state.note = '';
  state.f = own.length === state.f.length && own.every((k, j) => k === state.f[j]) ? [] : own;
  lineEl.innerHTML = lineText();
  paintFocus();
});
formulaEl.addEventListener('click', (e) => {
  const pill = e.target.closest('.ar-pill');
  if (!pill) return;
  const ts = pill.dataset.t.split(' ').map(Number);
  state.note = '';
  state.f = ts.length === state.f.length && ts.every((k, j) => k === state.f[j]) ? [] : ts;
  lineEl.innerHTML = lineText();
  paintFocus();
});

// 拖分割线：按住圆点（或者它两边一小段）拖。松手以后浏览器补发的那一次点击落在圆点上，不会落在块上
let drag = null;
const pt = (e) => {
  const r = figEl.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * VBW, y: ((e.clientY - r.top) / r.height) * VBH };
};
figEl.addEventListener('pointerdown', (e) => {
  const hit = e.target.closest('.ar-hit');
  if (!hit) return;
  drag = hit.dataset.drag;
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 抓不住也照样拖 */
  }
  e.preventDefault();
});
figEl.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const p = pt(e), u = IW / NCOL;
  if (isNum()) {
    // 用数字时分割线跳到格子线上
    if (drag === 'v') state.a = Math.max(1, Math.min(NCOL - 1, Math.round((p.x - L) / u)));
    else state.r = Math.max(1, Math.min(NROW - 1, Math.round((p.y - TOP) / u)));
  } else if (drag === 'v') state.rx = Math.max(0.2, Math.min(0.8, (p.x - L) / IW));
  else state.ry = Math.max(0.2, Math.min(0.8, (p.y - TOP) / IH));
  paint();
  paintFormula();
  setT(state.t);
});
const drop = () => (drag = null);
figEl.addEventListener('pointerup', drop);
figEl.addEventListener('pointercancel', drop);

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：i=第几题，mode=letter 或 number，t=滑杆的位置；用数字时 a=竖线左边的格数，r=横线上面的格数
if (Q.has('pv') || INSTANT) {
  window.__dbg = { state, PRESETS, ST, geom, terms, realText, render, setT, step, animateTo, pick, paintFocus };
  if (Q.has('pv')) {
    state.i = Math.max(0, Math.min(PRESETS.length - 1, Number(Q.get('i')) || 0));
    state.mode = Q.get('mode') === 'number' ? 'number' : 'letter';
    state.a = Math.max(1, Math.min(NCOL - 1, Number(Q.get('a')) || state.a));
    state.r = Math.max(1, Math.min(NROW - 1, Number(Q.get('r')) || state.r));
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
  const cells = () => [...figEl.querySelectorAll('.ar-cell')];
  const cellAt = (r, c) => figEl.querySelector(`[data-cell="${r},${c}"]`);
  const only = (k) => [...figEl.querySelectorAll(`[data-only="${k}"]`)];
  const texts = (sel) => [...figEl.querySelectorAll(sel)].map((el) => el.textContent);
  const piece = (k) => formulaEl.querySelector(`[data-f="${k}"]`);
  const names = () => texts('text[data-on="2"]');
  const edgeText = () => [...figEl.querySelectorAll('text.ar-tx')].map((el) => el.textContent).join(' ');
  const distinct = (list) => new Set(list).size;
  /** 合成一次指针事件，落在图上 (x, y) 这个位置（图自己的坐标） */
  const pointer = (type, x, y, on) => {
    const r = figEl.getBoundingClientRect();
    on.dispatchEvent(new PointerEvent(type, { clientX: r.left + (x / VBW) * r.width, clientY: r.top + (y / VBH) * r.height, pointerId: 7, pointerType: 'mouse', bubbles: true, cancelable: true }));
  };

  // ---------- 通用题，用字母 ----------
  state.i = 0;
  state.mode = 'letter';
  state.t = 0;
  render();
  check('通用题有三个站位，原式是 (a+b)(m+n)', maxT() === 2 && piece(0).textContent === '(a+b)(m+n)' && !modeEl.hidden && Number(rangeEl.max) === 2);
  check('边上写着 a、b、m、n，整个是 a+b 和 m+n', edgeText() === 'a b a+b m n m+n', edgeText());
  check('整个：四块一个颜色，看不出缝，中间写 (a+b)(m+n)', stage() === 0 && distinct(cells().map(fill)) === 1 && only(0).length === 1 && op(only(0)[0]) === '1' && only(1).every((el) => op(el) === '0') && cells().length === 4 && op(piece(1)) === '0' && op(piece(2)) === '0' && outEl.textContent === '整个' && goEl.textContent === '切成两条' && lineEl.textContent === '长 a+b、宽 m+n 的长方形，面积是 (a+b)(m+n)。' && realEl.textContent === '');
  state.t = 1;
  setT(1);
  check('切成两条：左右两条各一色，各写着 a(m+n)、b(m+n)', stage() === 1 && distinct(cells().map(fill)) === 2 && fill(cellAt(0, 0)) === fill(cellAt(1, 0)) && fill(cellAt(0, 0)) !== fill(cellAt(0, 1)) && only(0).every((el) => op(el) === '0') && texts('[data-only="1"]').join(' ') === 'a(m+n) b(m+n)' && op(piece(1)) === '1' && op(piece(2)) === '0' && outEl.textContent === '切成两条' && goEl.textContent === '分成四块' && lineEl.textContent.startsWith('先竖着切成两条'));
  check('竖的分割线先能拖，横的还没切开', op(figEl.querySelector('.ar-hit[data-drag="v"]')) === '1' && op(figEl.querySelector('.ar-hit[data-drag="h"]')) === '0');
  state.t = 2;
  setT(2);
  check('四块：每块一个颜色，上一行 am、bm，下一行 an、bn', stage() === 2 && distinct(cells().map(fill)) === 4 && names().join(' ') === 'am bm an bn' && figEl.querySelectorAll('text[data-on="2"]').length === 4 && figEl.querySelectorAll('text[data-on="2"]').length === [...figEl.querySelectorAll('text[data-on="2"]')].filter((el) => op(el) === '1').length && op(piece(2)) === '1' && [...formulaEl.querySelectorAll('[data-t]')].map((el) => el.textContent).join(' ') === 'a(m+n) b(m+n) am an bm bn' && lineEl.textContent.startsWith('每条再横着切开，一共四块：am、an、bm、bn。') && goEl.textContent === '还原', `${stage()} ${distinct(cells().map(fill))} ${names().join(' ')} ${[...formulaEl.querySelectorAll('[data-t]')].map((el) => el.textContent).join(' ')} ${goEl.textContent} ${op(piece(2))}`);
  check('用数检验：3×7 = 21，1×3+1×4+2×3+2×4 = 21', realEl.textContent === realText() && realText().includes('= 21；am+an+bm+bn = 1×3+1×4+2×3+2×4 = 21。对上了。') && (1 + 2) * (3 + 4) === 1 * 3 + 1 * 4 + 2 * 3 + 2 * 4, realEl.textContent);
  // 点一块，式子里对着的那一项描边；再点一次取消
  cellAt(1, 1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('点右下那一块：bn 描边，说长 b、宽 n', cellAt(1, 1).classList.contains('is-focus') && cells().filter((el) => el.classList.contains('is-focus')).length === 1 && formulaEl.querySelector('[data-t="3"]').classList.contains('is-focus') && formulaEl.querySelectorAll('.is-focus').length === 2 && formulaEl.querySelector('[data-t="2 3"]').classList.contains('is-focus') && lineEl.textContent === '长 b、宽 n，面积是 b·n = bn。', lineEl.textContent);
  cellAt(1, 1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('再点一次：取消描边', !cellAt(1, 1).classList.contains('is-focus') && !formulaEl.querySelector('.is-focus') && lineEl.textContent.startsWith('每条再横着切开'));
  formulaEl.querySelector('[data-t="2"]').click();
  check('点式子里的 bm：左上那一块描边', cellAt(0, 1).classList.contains('is-focus') && lineEl.textContent === '长 b、宽 m，面积是 b·m = bm。');
  // 拖分割线（字母）
  const before = Number(state.ry.toFixed(3));
  const hy = TOP + state.ry * IH;
  pointer('pointerdown', L + IW, hy, figEl.querySelector('.ar-hit[data-drag="h"]'));
  pointer('pointermove', L + IW, TOP + IH * 0.7, figEl);
  pointer('pointerup', L + IW, TOP + IH * 0.7, figEl);
  check('按住右边的圆点往下拖：横的分割线跟着走', Math.abs(state.ry - 0.7) < 0.01 && before !== state.ry, String(state.ry));
  pointer('pointerdown', L + IW, TOP + 40, figEl.querySelector('.ar-hit[data-drag="h"]'));
  pointer('pointermove', L + IW, TOP - 200, figEl);
  pointer('pointerup', L + IW, TOP - 200, figEl);
  check('拖不出头：最多拖到 0.2', state.ry === 0.2, String(state.ry));

  // ---------- 通用题，用数字 ----------
  state.mode = 'number';
  state.a = 3;
  state.r = 2;
  state.t = 0;
  state.f = [];
  render();
  check('换成数字：长方形是 8×6 个方格，边上写着 3、5、8 和 2、4、6', figEl.querySelectorAll('.ar-grid').length === NCOL - 1 + NROW - 1 && edgeText() === '3 5 8 2 4 6' && only(0)[0].textContent === '8×6' && piece(0).textContent === '(3+5)(2+4)' && modeEl.querySelector('[data-mode="number"]').getAttribute('aria-pressed') === 'true', edgeText());
  state.t = 1;
  setT(1);
  check('切成两条：3(2+4) 和 5(2+4)', texts('[data-only="1"]').join(' ') === '3(2+4) 5(2+4)' && piece(1).textContent === '= 3(2+4) + 5(2+4)');
  state.t = 2;
  setT(2);
  check('四块：3×2、5×2、3×4、5×4', names().join(' ') === '3×2 5×2 3×4 5×4' && piece(2).textContent === '= 3×2 + 3×4 + 5×2 + 5×4' && lineEl.textContent === '每条再切开，一共四块：6、12、10、20，加起来是 48，和整个长方形一样多。拖一拖边上的圆点，数跟着变。', `${names().join(' ')} | ${piece(2).textContent}`);
  check('用数检验：8×6 = 48，6+12+10+20 = 48', realText() === '用数检验：整个 8×6 = 48；3×2+3×4+5×2+5×4 = 6+12+10+20 = 48。对上了。' && realEl.textContent === realText(), realEl.textContent);
  // 拖竖的分割线：跳到格子线上
  const u = IW / NCOL;
  pointer('pointerdown', L + state.a * u, TOP + IH, figEl.querySelector('.ar-hit[data-drag="v"]'));
  pointer('pointermove', L + 6.3 * u, TOP + IH, figEl);
  pointer('pointerup', L + 6.3 * u, TOP + IH, figEl);
  check('拖竖的分割线：跳到第 6 条格子线，变成 6+2', state.a === 6 && edgeText() === '6 2 8 2 4 6' && piece(0).textContent === '(6+2)(2+4)' && names().join(' ') === '6×2 2×2 6×4 2×4', `${state.a} ${piece(0).textContent} | ${edgeText()} | ${names().join(' ')}`);
  pointer('pointerdown', L + IW, TOP + state.r * u, figEl.querySelector('.ar-hit[data-drag="h"]'));
  pointer('pointermove', L + IW, TOP + 1.2 * u, figEl);
  pointer('pointerup', L + IW, TOP + 1.2 * u, figEl);
  check('拖横的分割线：变成 1+5，四块的数跟着变', state.r === 1 && piece(0).textContent === '(6+2)(1+5)' && names().join(' ') === '6×1 2×1 6×5 2×5' && realText().includes('= 6+30+2+10 = 48。对上了。') && !cellAt(0, 0).classList.contains('is-focus'), `${state.r} ${piece(0).textContent} | ${names().join(' ')} | ${cellAt(0, 0).className.baseVal}`);
  pointer('pointerdown', L + state.a * u, TOP + IH, figEl.querySelector('.ar-hit[data-drag="v"]'));
  pointer('pointermove', L - 500, TOP + IH, figEl);
  pointer('pointerup', L - 500, TOP + IH, figEl);
  check('拖不出头：竖线最少留 1 格', state.a === 1);
  cellAt(0, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('数字下点一块：长 1、宽 1，面积是 1×1 = 1', lineEl.textContent === '长 1、宽 1，面积是 1×1 = 1。', lineEl.textContent);
  state.mode = 'letter';
  state.f = [];
  render();
  check('换回字母：方格没了，式子跟着换', figEl.querySelectorAll('.ar-grid').length === 0 && piece(0).textContent === '(a+b)(m+n)');

  // ---------- 操场 ----------
  listEl.querySelector('[data-p="1"]').click();
  check('换到操场：四个站位，原式是 (a+3b)(2b+3a)', state.i === 1 && state.t === 0 && maxT() === 3 && piece(0).textContent === '(a+3b)(2b+3a)' && modeEl.hidden && Number(rangeEl.max) === 3 && listEl.querySelectorAll('[aria-pressed="true"]').length === 1 && listEl.querySelector('[aria-pressed="true"]').textContent === '操场');
  check('操场四块标着 A、B、C、D，边上写着 2b、3a、a、3b', texts('.ar-tag').join(' ') === 'A B C D' && edgeText() === '2b 3a 2b+3a a 3b a+3b', `${texts('.ar-tag').join(' ')} | ${edgeText()}`);
  state.t = 1;
  setT(1);
  check('切成两条：上下两条各一色，写着 a(2b+3a) 和 3b(2b+3a)', fill(cellAt(0, 0)) === fill(cellAt(0, 1)) && fill(cellAt(0, 0)) !== fill(cellAt(1, 0)) && texts('[data-only="1"]').join(' ') === 'a(2b+3a) 3b(2b+3a)' && piece(1).textContent === '= a(2b+3a) + 3b(2b+3a)');
  state.t = 2;
  setT(2);
  check('四块：2ab、3a²、6b²、9ab，讲解让人找同类项', names().join(' ') === '2ab 3a² 6b² 9ab' && distinct(cells().map(fill)) === 4 && formulaEl.querySelectorAll('[data-f="2"] .ar-pill').length === 4 && goEl.textContent === '合并同类项' && lineEl.textContent.endsWith('四块里有两块是同类项，点出来。') && realEl.textContent === '');
  cellAt(0, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  cellAt(1, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('点 A 和 C：不是同类项，让再找', lineEl.textContent.startsWith('2ab 和 6b² 不是同类项') && state.t === 2 && state.picked.length === 0 && cells().every((el) => !el.classList.contains('is-pick')), lineEl.textContent);
  cellAt(0, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('只点一块：先选着', state.picked.length === 1 && cellAt(0, 0).classList.contains('is-pick') && lineEl.textContent === '选了 A 区。再点一块。');
  cellAt(0, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('再点一下：取消选择', state.picked.length === 0 && lineEl.textContent.endsWith('四块里有两块是同类项，点出来。'));
  cellAt(1, 1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  cellAt(0, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('点 D 和 A：找对了，滑到「合并以后」，这句话留着', state.t === 3 && stage() === 3 && lineEl.textContent === '找对了：2ab 和 9ab 都是 ab，是同类项，合并成 11ab。整个操场的面积是 3a²+11ab+6b²。' && goEl.textContent === '还原' && outEl.textContent === '合并以后');
  check('合并以后：A、D 同色，式子是 3a²+11ab+6b²', fill(cellAt(0, 0)) === fill(cellAt(1, 1)) && fill(cellAt(0, 0)) !== fill(cellAt(0, 1)) && fill(cellAt(0, 0)) !== fill(cellAt(1, 0)) && piece(3).textContent === '= 3a2 + 11ab + 6b2' && op(piece(3)) === '1', `${cells().map(fill).join(' ')} | ${piece(3).textContent} ${op(piece(3))} ${figEl.dataset.stage}`);
  check('用数检验：7×7 = 49，3+22+24 = 49；合并前 4+3+24+18 也是 49', realText().includes('= 49；3a²+11ab+6b² = 3+22+24 = 49。对上了。') && 2 * 1 * 2 + 3 * 1 + 6 * 4 + 9 * 1 * 2 === 49 && realEl.textContent === realText(), realEl.textContent);
  formulaEl.querySelector('[data-t="0 3"]').click();
  check('点式子里的 11ab：A、D 两块一起描边', cellAt(0, 0).classList.contains('is-focus') && cellAt(1, 1).classList.contains('is-focus') && !cellAt(0, 1).classList.contains('is-focus') && lineEl.textContent === '2ab 和 9ab 都是 ab，是同类项，合并成 11ab。');

  // ---------- 风景画 ----------
  listEl.querySelector('[data-p="2"]').click();
  check('换到风景画：三个站位，九个格子，原式是 (a−2x)(b−2x)', state.i === 2 && state.t === 0 && maxT() === 2 && cells().length === 9 && piece(0).textContent === '(a−2x)(b−2x)' && modeEl.hidden && edgeText() === 'x a−2x x a x b−2x x b', edgeText());
  check('原来的长方形：一个颜色，中间写 ab，画面的边用虚线画着', distinct(cells().map(fill)) === 1 && only(0)[0].textContent === 'ab' && op(only(0)[0]) === '1' && !!figEl.querySelector('.ar-frame-line') && op(piece(1)) === '0' && lineEl.textContent.startsWith('原来的风景画长 a、宽 b'));
  state.t = 1;
  setT(1);
  const red = fill(cellAt(0, 1)), corner = fill(cellAt(0, 0)), pic = fill(cellAt(1, 1));
  check('去掉两条边：留边涂红、画斜线，上下写 ax、左右写 bx', red === fill(cellAt(2, 1)) && red === fill(cellAt(1, 0)) && red === fill(cellAt(1, 2)) && pic !== red && corner !== red && pic !== corner && texts('[data-on="1"]').join(' ') === 'ax bx 画面 (a−2x)(b−2x) bx ax' && figEl.querySelectorAll('.ar-hx').length === 8 && [...figEl.querySelectorAll('.ar-hx')].every((el) => getComputedStyle(el).opacity !== '0') && op(piece(1)) === '1' && piece(1).textContent === '= ab − 2ax − 2bx' && lineEl.textContent.startsWith('上下两条空白按长 a 算'), `${texts('[data-on="1"]').join(' | ')} | ${red} ${corner} ${pic}`);
  check('四个角被减了两次：比别的留边更深', corner !== red && fill(cellAt(0, 0)) === fill(cellAt(0, 2)) && fill(cellAt(0, 0)) === fill(cellAt(2, 2)));
  state.t = 2;
  setT(2);
  check('加回四个角：四个角变绿，写着 x²，式子多出 +4x²', fill(cellAt(0, 0)) === fill(cellAt(2, 2)) && fill(cellAt(0, 0)) !== corner && names().join(' ') === 'x² x² x² x²' && op(piece(2)) === '1' && piece(2).textContent === '+ 4x2' && figEl.querySelector('.ar-hx.is-c') && getComputedStyle(figEl.querySelector('.ar-hx.is-c')).opacity === '0' && goEl.textContent === '还原' && lineEl.textContent.startsWith('四个角加回来'), `${fill(cellAt(0, 0))} ${corner} ${names().join(' ')} ${op(piece(2))} ${piece(2).textContent} ${getComputedStyle(figEl.querySelector('.ar-hx.is-c')).opacity} ${goEl.textContent} ${lineEl.textContent.slice(0, 8)}`);
  check('用数检验：8×6 = 48，80−20−16+4 = 48', realText().includes('= 48；ab−2ax−2bx+4x² = 80−20−16+4 = 48。对上了。') && (10 - 2) * (8 - 2) === 80 - 20 - 16 + 4 && realEl.textContent === realText());
  cellAt(2, 2).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('点一个角：说每个被减了两次，加回来一次', lineEl.textContent === '四个角的小正方形，每个是 x·x = x²。每个被减了两次，加回来一次，一共 4x²。' && [cellAt(0, 0), cellAt(0, 2), cellAt(2, 0), cellAt(2, 2)].every((el) => el.classList.contains('is-focus')) && !cellAt(0, 1).classList.contains('is-focus') && formulaEl.querySelector('[data-t="3"]').classList.contains('is-focus'), lineEl.textContent);
  formulaEl.querySelector('[data-t="0"]').click();
  check('点式子里的 ab：整个长方形都描边', cells().every((el) => el.classList.contains('is-focus')) && lineEl.textContent === '原来的长方形：长 a、宽 b，面积是 ab。', lineEl.textContent);
  formulaEl.querySelector('[data-t="1"]').click();
  check('点式子里的 2ax：上下两条中间描边（四个角已经加回来了，不跟着描）', cellAt(0, 1).classList.contains('is-focus') && cellAt(2, 1).classList.contains('is-focus') && !cellAt(0, 0).classList.contains('is-focus') && !cellAt(1, 0).classList.contains('is-focus') && !cellAt(1, 1).classList.contains('is-focus') && lineEl.textContent.startsWith('上下两条空白按长 a 算'), `${cells().filter((el) => el.classList.contains('is-focus')).map((el) => el.dataset.cell).join(' ')} | ${lineEl.textContent.slice(0, 16)}`);
  cellAt(1, 1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('点画面：说画面的长和宽', lineEl.textContent === '画面：长 a−2x、宽 b−2x，面积是 (a−2x)(b−2x)。' && cells().filter((el) => el.classList.contains('is-focus')).length === 1, `${cells().filter((el) => el.classList.contains('is-focus')).map((el) => el.dataset.cell).join(' ')} | ${lineEl.textContent}`);
  state.t = 1;
  setT(1);
  cellAt(0, 0).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  check('还没加回四个角时点一个角：它属于上下和左右两条', lineEl.textContent.startsWith('上下两条空白按长 a 算') && cells().filter((el) => el.classList.contains('is-focus')).length === 8, `${cells().filter((el) => el.classList.contains('is-focus')).map((el) => el.dataset.cell).join(' ')} | ${lineEl.textContent.slice(0, 16)}`);
  state.t = 0;
  setT(0);
  check('回到原来的长方形：描边都清掉', cells().every((el) => !el.classList.contains('is-focus')) && !formulaEl.querySelector('.is-focus'));

  // ---------- 按钮 ----------
  listEl.querySelector('[data-p="0"]').click();
  step();
  check('按一下：切成两条', state.t === 1 && goEl.textContent === '分成四块');
  step();
  check('再按一下：分成四块', state.t === 2 && goEl.textContent === '还原');
  step();
  check('再按一下：还原', state.t === 0 && goEl.textContent === '切成两条');
  setT(1.5);
  check('滑杆停在半路：按后一下是分成四块', goEl.textContent === '分成四块' && outEl.textContent === '切成两条');
  listEl.querySelector('[data-p="0"]').click();
  check('换到当前这一题：不动', state.i === 0 && state.t === 1.5);
  check('三道题都能点', listEl.querySelectorAll('[data-p]').length === 3);

  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  state.i = 0;
  state.mode = 'letter';
  state.a = 3;
  state.r = 2;
  state.rx = 0.45;
  state.ry = 0.4;
  state.t = 0;
  render();
  return { checks };
});
