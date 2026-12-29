// 幂的乘除闯关：北师大版七年级下册 1.1「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着一条学习目标，教学设计写在课页的「教学设计」里：
//   挑结果   台面上一个幂的算式，从四张卡片里点出算对的；每张错卡片对应一种错法
//   排因数   式子里缺一个指数，拖滑杆，台面上的方片跟着重排，两边相等时按「就是它」
//   搬小数点 搬小数点，把小数写成科学记数法
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时等待都立即完成
const M = '\u2212';
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

// ---------- 式子的写法 ----------

/** 底数 b 的 e 次幂；指数是 1 时不写指数。e 可以是一个算式，比如 3+5 */
const p = (b, e) => (e === 1 ? b : `${b}<sup>${e}</sup>`);
/** 指数的写法，负号用减号那一个字符 */
const pe = (e) => (e < 0 ? `${M}${-e}` : `${e}`);
/** a 的 e 次幂算出来的样子：0 次幂是 1，负指数写成分数 */
const ap = (e) => (e === 0 ? '1' : e > 0 ? p('a', e) : `1/${p('a', -e)}`);

// ---------- 题目 ----------

// 第一关 挑结果：ok 是算对的结果，bad 里每张错卡片对应一种错法，点错了就说出错在哪
const PICK = [
  {
    q: `${p('a', 3)} · ${p('a', 5)}`,
    ok: p('a', 8),
    bad: [
      [p('a', 15), '指数相乘了。同底数幂相乘是两串因数接起来，指数相加：3 + 5 = 8。指数相乘是幂的乘方。'],
      [p('a', 2), '指数相减了。指数相减是同底数幂相除。这里是相乘，指数相加：3 + 5 = 8。'],
      [p('a', 5), '漏了一个指数。两个幂相乘，两个指数都要数进去：3 + 5 = 8。'],
    ],
    note: `${p('a', 3)} · ${p('a', 5)} = ${p('a', '3+5')} = ${p('a', 8)}。同底数幂相乘，底数不变，指数相加。`,
  },
  {
    q: `(${p('a', 3)})<sup>4</sup>`,
    ok: p('a', 12),
    bad: [
      [p('a', 7), `指数相加了。相加是同底数幂相乘。(${p('a', 3)})<sup>4</sup> 是 4 叠 ${p('a', 3)}，指数相乘：3×4 = 12。`],
      [p('a', 64), '把 3×4 算成了 3 的 4 次方。指数是相乘：3×4 = 12。'],
      [p('a', 1), '指数相减了。相减是同底数幂相除。幂的乘方，指数相乘：3×4 = 12。'],
    ],
    note: `(${p('a', 3)})<sup>4</sup> = ${p('a', '3×4')} = ${p('a', 12)}。幂的乘方，底数不变，指数相乘。`,
  },
  {
    q: `(${M}2a)<sup>3</sup>`,
    ok: `${M}8${p('a', 3)}`,
    bad: [
      [`8${p('a', 3)}`, '负号丢了。3 个 −2 相乘，负号是奇数个，结果是负的。'],
      [`${M}6${p('a', 3)}`, '系数乘了 3。积的乘方，系数也要乘方：(−2) 的 3 次方是 −8，不是 −2×3。'],
      [`${M}2${p('a', 3)}`, '系数没有乘方。2 也是积里的一个因式，要一起乘方：(−2) 的 3 次方是 −8。'],
    ],
    note: `(${M}2a)<sup>3</sup> = (${M}2)<sup>3</sup> · ${p('a', 3)} = ${M}8${p('a', 3)}。积的乘方，每个因式分别乘方。`,
  },
  {
    q: `${p('a', 7)} ÷ ${p('a', 3)}`,
    ok: p('a', 4),
    bad: [
      [p('a', 10), '指数相加了。相加是同底数幂相乘。这里是相除，指数相减：7 − 3 = 4。'],
      [p('a', 21), '指数相乘了。相乘是幂的乘方。这里是相除，指数相减：7 − 3 = 4。'],
      [p('a', M + 4), '减反了。要用被除式的指数减去除式的指数：7 − 3 = 4。'],
    ],
    note: `${p('a', 7)} ÷ ${p('a', 3)} = ${p('a', '7' + M + '3')} = ${p('a', 4)}。同底数幂相除，底数不变，指数相减。`,
  },
  {
    q: `(${M}x)<sup>3</sup> · (${M}x)<sup>4</sup>`,
    ok: `${M}${p('x', 7)}`,
    bad: [
      [p('x', 7), '负号丢了。7 个 −x 相乘，负号是奇数个，结果是负的。'],
      [`${M}${p('x', 12)}`, '指数相乘了。同底数幂相乘，指数相加：3 + 4 = 7。'],
      [p('x', 12), '两处都不对。指数要相加得 7；7 个 −x 相乘，结果是负的。'],
    ],
    note: `底数是 −x 整体，指数相加得 (${M}x)<sup>7</sup>。7 个 ${M}x 相乘，结果是 ${M}${p('x', 7)}。`,
  },
  {
    q: `(a${p('b', 3)})<sup>2</sup>`,
    ok: `${p('a', 2)}${p('b', 6)}`,
    bad: [
      [`a${p('b', 6)}`, 'a 没有乘方。a 也是积里的一个因式，要一起乘方。'],
      [`${p('a', 2)}${p('b', 5)}`, 'b 的指数相加了。先积的乘方，再幂的乘方：b 的指数相乘，3×2 = 6。'],
      [`a${p('b', 3)}`, '没有乘方。括号外面是 2 次方，里面的每个因式都要平方。'],
    ],
    note: `(a${p('b', 3)})<sup>2</sup> = ${p('a', 2)} · (${p('b', 3)})<sup>2</sup> = ${p('a', 2)}${p('b', 6)}。先积的乘方，再幂的乘方。`,
  },
  {
    q: `${p('x', 5)} ÷ ${p('x', M + 2)}`,
    ok: p('x', 7),
    bad: [
      [p('x', 3), '减去 −2 等于加 2：5 − (−2) = 5 + 2 = 7。'],
      [p('x', M + 3), '符号弄反了。指数相减是 5 − (−2) = 7，得数是正的。'],
      [p('x', 10), '指数相乘了。这里是相除，指数相减：5 − (−2) = 7。'],
    ],
    note: `${p('x', 5)} ÷ ${p('x', M + 2)} = ${p('x', '5' + M + '(' + M + '2)')} = ${p('x', 7)}。减去 −2 等于加 2。`,
  },
  {
    q: `2<sup>${M}3</sup>`,
    ok: '1/8',
    bad: [
      [M + '8', '负指数不是负数。负整数指数幂表示取倒数：2 的 −3 次幂是 2 的 3 次幂的倒数。'],
      [`${M}1/8`, '负指数不表示负数，结果是正的。2 的 −3 次幂是 1/2 的 3 次方，也就是 1/8。'],
      ['1/6', '负指数不是「除以指数」。2 的 −3 次幂是 1 除以 2 的 3 次方，是 1/8。'],
    ],
    note: `2<sup>${M}3</sup> = 1/2<sup>3</sup> = 1/8。${M}p 次幂是 ${p('a', 'p')} 的倒数。`,
  },
  {
    q: `已知 ${p('a', 'm')} = 2，${p('a', 'n')} = 3，${p('a', 'm+n')} 等于多少？`,
    ok: '6',
    bad: [
      ['5', '相加的是指数，对应的幂要相乘。'],
      ['8', `8 是 (${p('a', 'm')})<sup>3</sup>，那是指数相乘 ${p('a', '3m')} 时的值。`],
      ['1', '这里是把两个幂相乘，不是相除。'],
    ],
    note: `把法则倒过来用：${p('a', 'm+n')} = ${p('a', 'm')} · ${p('a', 'n')} = 2 × 3 = 6。指数相加，幂相乘。`,
  },
  {
    q: `(3 × 10<sup>2</sup>)<sup>3</sup>`,
    ok: `27 × 10<sup>6</sup>`,
    bad: [
      [`3 × 10<sup>6</sup>`, '系数没有乘方。3 也是积里的一个因式：3 的 3 次方是 27。'],
      [`27 × 10<sup>5</sup>`, '指数相加了。这是幂的乘方，指数相乘：2×3 = 6。'],
      [`9 × 10<sup>6</sup>`, '系数乘了 3。积的乘方，系数要乘方：3 的 3 次方是 27。'],
    ],
    note: `(3 × 10<sup>2</sup>)<sup>3</sup> = 3<sup>3</sup> × (10<sup>2</sup>)<sup>3</sup> = 27 × 10<sup>6</sup>。先积的乘方，再幂的乘方。`,
  },
];

// 第二关 排因数：缺的那个指数 x 由滑杆给。k 是式子里固定的那个指数，t 是两边相等时算出来的指数
//   mul   a^[x] · a^k      pow   (a^k)^[x]       div  a^[x] ÷ a^k      prod  (ab)^[x]
//   mul2  a^k · a^[x]      pow2  (a^[x])^k
const SLOT = [
  { kind: 'mul', k: 5, t: 9, right: p('a', 9), why: '同底数幂相乘，指数相加：4 + 5 = 9。' },
  { kind: 'pow', k: 3, t: 12, right: p('a', 12), why: '幂的乘方，指数相乘：3×4 = 12。4 叠，每叠 3 个，一共 12 个 a。' },
  { kind: 'div', k: 4, t: 3, right: p('a', 3), why: '同底数幂相除，指数相减：7 − 4 = 3。7 个 a 约掉 4 个，还剩 3 个。' },
  { kind: 'mul2', k: 7, t: 10, right: p('a', 10), why: '同底数幂相乘，指数相加：7 + 3 = 10。' },
  { kind: 'div', k: 5, t: 0, right: '1', why: '5 个 a 除以 5 个 a，全约光了，结果是 1，也就是 a 的 0 次幂。' },
  { kind: 'prod', k: 0, t: 4, right: `${p('a', 4)}${p('b', 4)}`, why: '积的乘方，每个因式分别乘方：4 个 ab 里，a 归一队是 a 的 4 次幂，b 归一队是 b 的 4 次幂。' },
  { kind: 'pow2', k: 2, t: 10, right: p('a', 10), why: '幂的乘方，指数相乘：5×2 = 10。2 叠，每叠 5 个，一共 10 个 a。' },
];
for (const s of SLOT) s.x = s.kind === 'prod' ? s.t : s.kind === 'div' ? s.t + s.k : s.kind.startsWith('mul') ? s.t - s.k : s.t / s.k;

// 第三关 搬小数点：把下面的小数写成科学记数法
const DOT = ['0.000306', '0.0072', '0.00052', '0.04', '0.0000000102'].map((text) => {
  const digits = text.replace('.', '');
  const at = digits.search(/[1-9]/) + 1; // 小数点该落在第一个不是 0 的数字后面
  const start = text.indexOf('.');
  const a = Number(`${digits.slice(0, at)}.${digits.slice(at)}`);
  const moved = at - start;
  // 答对时说的话和成绩单上的要点
  const why = `${text} = ${a.toFixed(digits.length - at)} × 10<sup>${pe(start - at)}</sup>。小数点向右移了 ${moved} 位，指数就是 ${M}${moved}。第一个不是 0 的数字前面一共有 ${at - 1} 个 0。`;
  return { text, digits, start, at, why };
});

const ROUNDS = [
  { name: '挑结果', blurb: '从四张卡片里点出算对的结果', items: [] },
  { name: '排因数', blurb: '拖滑杆把因数排出来，让式子两边相等', items: SLOT },
  { name: '搬小数点', blurb: '搬小数点，把小数写成科学记数法', items: DOT },
];

// ---------- 界面上的几块 ----------

const gq = $('#gq'), board = $('#board'), actionsEl = $('#actions'), fx = $('#fx');
const roundsEl = $('#rounds'), dotsEl = $('#dots'), scoreEl = $('#score');
const promptEl = $('#prompt'), askEl = $('#ask'), sayEl = $('#say');
const modalEl = $('#modal'), cardEl = $('#card'), soundEl = $('#sound');
// 从课页图题上「全屏打开」时独占整个窗口；嵌在课页里时定高，高度报给课页
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';

// ---------- 状态 ----------

const G = { screen: 'start', round: 0, idx: 0, miss: 0, reveal: false, score: 0, rs: [0, 0, 0], marks: [[], [], []], log: [] };
let busy = false; // 答对以后到下一题之间，不再收操作
/** 这一题里学生的操作：滑杆上的指数、小数点的位置、点过的错卡片 */
const S = { x: 0, pos: 0, tried: new Set() };

const cur = () => ROUNDS[G.round].items[G.idx];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function startGame() {
  flushWait();
  hideModal();
  Object.assign(G, { screen: 'play', round: 0, idx: 0, score: 0, miss: 0, reveal: false });
  G.rs = [0, 0, 0];
  G.marks = [[], [], []];
  G.log = [];
  busy = false;
  // 四张卡片每局换位置
  ROUNDS[0].items = PICK.map((it) => {
    const opts = shuffle([{ html: it.ok, why: '' }, ...it.bad.map(([html, why]) => ({ html, why }))]);
    return { ...it, opts, ok: opts.findIndex((o) => !o.why) };
  });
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
  S.x = 0;
  S.pos = G.round === 2 ? cur().start : 0; // 小数点先落在原来的位置
  S.tried.clear();
  askEl.textContent = G.round === 0 ? '哪一个算对了？' : G.round === 1 ? '拖滑杆，让式子两边相等' : '把小数点搬到该在的位置';
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  renderTop();
  render();
  enter();
}
/** 小件的高度跟着题目长（样式表里只给了最矮 40rem）。一局里只长不缩：题目有长有短，每换一题 iframe 跟着变高，
 *  下面的内容会上下跳；窗口大小变了从头量 */
let heightLock = 0;
function fitHeight() {
  gq.style.minHeight = '';
  heightLock = Math.max(heightLock, Math.ceil(gq.getBoundingClientRect().height));
  gq.style.minHeight = `${heightLock}px`;
}
function say(html, tone) {
  sayEl.innerHTML = html;
  promptEl.dataset.tone = tone || '';
  fitHeight(); // 讲评的话写在台面上头那一行，长了会把台面挤矮、题干压进卡片：这里也量一次
}
addEventListener('resize', () => {
  heightLock = 0;
  requestAnimationFrame(fitHeight);
});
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
  if (G.miss) G.log.push({ title: it.q || it.text || exprOf(it, it.x), note: it.note || it.why });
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

// 第一关：台面上是算式
function renderPick() {
  const it = cur();
  board.innerHTML = `<div class="gq-exp">${it.q} <span class="gq-eq">= ?</span></div>`;
  actionsEl.innerHTML = `<div class="gq-choices">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${o.html}</span></button>`).join('')}</div>`;
  for (const i of S.tried) actionsEl.querySelector(`[data-opt="${i}"]`)?.classList.add('is-bad');
  if (G.reveal) actionsEl.querySelector(`[data-opt="${it.ok}"]`)?.classList.add('is-reveal');
  fitHeight();
}
function pick(i) {
  if (!(G.screen === 'play' && G.round === 0) || busy) return;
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

// 第二关：方片跟着滑杆重排
/** 式子左边缺指数的那一块写成什么 */
function leftOf(s, x) {
  const k = s.kind === 'prod' ? '' : p('a', s.k);
  const bx = p('a', x);
  if (s.kind === 'mul') return `${bx} · ${k}`;
  if (s.kind === 'mul2') return `${k} · ${bx}`;
  if (s.kind === 'pow') return `(${k})<sup>${x}</sup>`;
  if (s.kind === 'pow2') return `(${bx})<sup>${s.k}</sup>`;
  if (s.kind === 'div') return `${bx} ÷ ${k}`;
  return `(ab)<sup>${x}</sup>`;
}
const exprOf = (s, x) => `${leftOf(s, x)} = ${s.right}`;
/** 按滑杆上的指数，式子左边算出来是 a 的几次幂 */
function expOf(s, x = S.x) {
  if (s.kind === 'mul' || s.kind === 'mul2') return x + s.k;
  if (s.kind === 'pow' || s.kind === 'pow2' || s.kind === 'prod') return x * Math.max(1, s.k);
  return x - s.k;
}
const resOf = (s, x = S.x) => (s.kind === 'prod' ? `${p('a', x)}${p('b', x)}` : ap(expOf(s, x)));

function chipsFor(s, x) {
  const chip = (cls) => `<i class="gq-chip ${cls}">a</i>`;
  const times = '<span class="gq-times" aria-hidden="true">×</span>';
  if (s.kind === 'mul' || s.kind === 'mul2') {
    const first = s.kind === 'mul' ? x : s.k;
    const second = s.kind === 'mul' ? s.k : x;
    const one = (n, cls) => (n === 0 ? '<i class="gq-chip is-none">1</i>' : chip(cls).repeat(n));
    return `<div class="gq-row">${one(first, 'is-a')}${times}${one(second, 'is-b')}</div>`;
  }
  if (s.kind === 'pow') return `<div class="gq-rows">${Array.from({ length: x }, () => `<div class="gq-row">${chip('is-a').repeat(s.k)}</div>`).join('')}</div>`;
  if (s.kind === 'pow2') return `<div class="gq-rows">${Array.from({ length: s.k }, () => `<div class="gq-row">${chip('is-a').repeat(x)}</div>`).join('')}</div>`;
  if (s.kind === 'div') {
    const pair = Math.min(x, s.k);
    let html = '';
    for (let i = 0; i < x; i++) html += `<i class="gq-chip is-a${i < pair ? ' is-pair' : ''}" style="grid-area:1 / ${i + 1}">${'a'}</i>`;
    for (let i = 0; i < pair; i++) html += `<i class="gq-link" style="grid-area:2 / ${i + 1}"></i>`;
    html += '<i class="gq-frac-bar"></i>';
    for (let i = 0; i < pair; i++) html += `<i class="gq-link" style="grid-area:4 / ${i + 1}"></i>`;
    for (let i = 0; i < s.k; i++) html += `<i class="gq-chip is-b${i < pair ? ' is-pair' : ''}" style="grid-area:5 / ${i + 1}">${'a'}</i>`;
    return `<div class="gq-frac" style="--cols:${Math.max(x, s.k)}">${html}</div>`;
  }
  return `<div class="gq-boxes">${Array.from({ length: x }, () => `<span class="gq-box"><i class="gq-chip is-a">a</i><i class="gq-chip is-b">b</i></span>`).join('')}</div>`;
}
function fitChips() {
  const s = cur();
  const u = rem();
  // 最宽的一排有几块方片
  let wide = S.x + s.k;
  if (s.kind === 'pow') wide = s.k;
  if (s.kind === 'pow2') wide = S.x;
  if (s.kind === 'div') wide = Math.max(S.x, s.k);
  if (s.kind === 'prod') wide = S.x * 2 + S.x;
  // 最高的有几排
  const tall = s.kind === 'pow' ? Math.max(1, S.x) : s.kind === 'pow2' ? s.k : 1;
  const size = Math.max(1.3 * u, Math.min(3 * u, ((board.clientWidth - 3 * u) / Math.max(1, wide)) * 0.92, (9 * u) / Math.max(1, tall) - 0.4 * u));
  board.style.setProperty('--chip', `${size}px`);
}
function renderSlot() {
  const s = cur();
  const hit = expOf(s) === s.t;
  fitChips();
  board.innerHTML = `<div class="gq-chips">${chipsFor(s, S.x)}</div><div class="gq-eqline${hit ? ' is-hit' : ''}">${leftOf(s, S.x)} <span class="gq-eq">=</span> ${resOf(s)}<span class="gq-aim">要等于 ${s.right}</span></div>`;
  actionsEl.innerHTML = `<div class="gq-slot"><input type="range" class="gq-range" id="x" min="0" max="9" step="1" value="${S.x}" style="--fill:${(S.x / 9) * 100}%" aria-label="缺的那个指数" ${G.reveal ? 'disabled' : ''} /><output class="gq-out" for="x">${S.x}</output><button type="button" class="pg-button gq-lg${hit && !G.reveal ? '' : ' pg-button--outline'}" data-act="lock"${G.reveal ? ' data-next="1"' : ''}>${G.reveal ? '下一题' : '就是它'}</button></div>`;
}
function setX(v) {
  if (!(G.screen === 'play' && G.round === 1) || busy || G.reveal) return;
  S.x = Math.max(0, Math.min(9, v));
  renderSlot();
}
function lockSlot() {
  if (!(G.screen === 'play' && G.round === 1) || busy) return;
  const s = cur();
  const btn = actionsEl.querySelector('[data-act="lock"]');
  if (G.reveal) return right(`对了。${exprOf(s, s.x)}。${s.why}`, btn);
  if (expOf(s) === s.t) return right(`对了。${exprOf(s, s.x)}。${s.why}`, btn);
  const e = expOf(s);
  const now = `现在是 ${leftOf(s, S.x)} = ${resOf(s)}，`;
  const hint =
    s.kind === 'prod'
      ? `${now}右边每个因式都是 4 次方，数一数有几个 ab。`
      : e > s.t
        ? s.t === 0 ? `${now}还有 a 没约光。把上面的 a 再减少一点。` : `${now}比右边的指数大。把滑杆往小调一点。`
        : s.t === 0 ? `${now}下面多出来了，成了分数。把上面的 a 再加一点。` : `${now}比右边的指数小。把滑杆往大调一点。`;
  miss(hint);
  if (G.reveal) {
    S.x = s.x;
    renderSlot();
    say(`答案亮出来了：${exprOf(s, s.x)}。${s.why}`, 'bad');
  }
}

// 第三关：搬小数点
/** 小数点在第 pos 位数字后面时，前面那个数是多少，10 的几次幂 */
function dotOf(d, pos) {
  const a = Number(`${d.digits.slice(0, pos)}.${d.digits.slice(pos)}`);
  return { a, text: a.toFixed(d.digits.length - pos), k: d.start - pos, ok: a >= 1 && a < 10 };
}
function renderDot() {
  const d = cur();
  const r = dotOf(d, S.pos);
  let cells = '';
  for (let i = 0; i < d.digits.length; i++) cells += `<span class="gq-dg${d.digits[i] === '0' && i < d.at - 1 ? ' is-zero' : ''}${i === d.at - 1 ? ' is-key' : ''}">${d.digits[i]}</span>`;
  board.innerHTML = `<div class="gq-digits" style="--p:${S.pos}">${cells}<i class="gq-pt"></i></div><div class="gq-eqline${r.ok ? ' is-hit' : ''}">${r.text} × 10<sup>${pe(r.k)}</sup></div>${r.ok ? '' : '<p class="gq-aim">前面这个数要在 1 和 10 之间</p>'}`;
  actionsEl.innerHTML = `<div class="gq-slot"><button type="button" class="pg-button pg-button--outline gq-lg" data-act="left" ${G.reveal || S.pos <= 0 ? 'disabled' : ''}>小数点左移</button><button type="button" class="pg-button pg-button--outline gq-lg" data-act="right" ${G.reveal || S.pos >= d.digits.length ? 'disabled' : ''}>小数点右移</button><button type="button" class="pg-button gq-lg${r.ok && !G.reveal ? '' : ' pg-button--outline'}" data-act="lock"${G.reveal ? ' data-next="1"' : ''}>${G.reveal ? '下一题' : '就是它'}</button></div>`;
}
function move(dir) {
  if (!(G.screen === 'play' && G.round === 2) || busy || G.reveal) return;
  const d = cur();
  const pos = S.pos + dir;
  if (pos < 0 || pos > d.digits.length) return;
  S.pos = pos;
  sfx('tick');
  renderDot();
}
function lockDot() {
  if (!(G.screen === 'play' && G.round === 2) || busy) return;
  const d = cur();
  const r = dotOf(d, S.pos);
  const btn = actionsEl.querySelector('[data-act="lock"]');
  if (G.reveal || r.ok) return right(`对了。${d.why}`, btn);
  miss(r.a >= 10 ? `前面这个数 ${r.text} 比 10 大了，小数点要向左搬。` : `前面这个数 ${r.text} 还比 1 小，小数点还要向右搬。`);
  if (G.reveal) {
    S.pos = d.at;
    renderDot();
    say(`答案亮出来了：${d.why}`, 'bad');
  }
}

function render() {
  if (G.round === 0) renderPick();
  else if (G.round === 1) renderSlot();
  else renderDot();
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
      ? items.map((_, i) => {
          const m = G.marks[G.round][i];
          return `<span class="gq-dot${m === 100 ? ' is-full' : m ? ' is-part' : i === G.idx && G.screen === 'play' ? ' is-now' : ''}"></span>`;
        }).join('')
      : '';
  scoreEl.innerHTML = `得分 <b>${G.score}</b>`;
}

// ---------- 开始、过关心、成绩单 ----------

function showModal(html) {
  cardEl.innerHTML = html;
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
    <h1>幂的乘除闯关</h1>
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
  const log = G.log.length
    ? `<h3>这一局答错过的题</h3><ul class="gq-log">${G.log.map((l) => `<li><b>${l.title}</b><span>${l.note}</span></li>`).join('')}</ul>`
    : '<p class="gq-lead">全部一次答对。</p>';
  showModal(`<h2>成绩单</h2><p class="gq-total"><b>${G.score}</b> / ${max}</p><ul class="gq-sum">${ROUNDS.map((r, i) => `<li><span>${r.name}</span><b>${G.rs[i]} / ${100 * r.items.length}</b></li>`).join('')}</ul>${log}<div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="again">再玩一次</button></div>`);
}
function askRestart() {
  // 还没开始得分就不用问
  if (G.screen !== 'play' || (G.round === 0 && G.idx === 0 && G.miss === 0 && G.score === 0)) return startGame();
  clearTimeout(waitId);
  waitId = 0;
  waitFn = null;
  showModal(`<h2>重新开始？</h2><p class="gq-lead">这一局的分数会清零。</p><div class="gq-cta"><button type="button" class="pg-button pg-button--ghost gq-lg" data-act="no">继续玩</button><button type="button" class="pg-button gq-lg" data-act="yes">重新开始</button></div>`);
}
function resume() {
  hideModal();
}

// ---------- 事件 ----------

actionsEl.addEventListener('click', (e) => {
  audioStart();
  const opt = e.target.closest('[data-opt]');
  if (opt) return pick(Number(opt.dataset.opt));
  const act = e.target.closest('[data-act]');
  if (!act) return;
  if (act.dataset.act === 'left') return move(-1);
  if (act.dataset.act === 'right') return move(1);
  if (act.dataset.act === 'lock') return G.round === 1 ? lockSlot() : lockDot();
});
actionsEl.addEventListener('input', (e) => {
  if (e.target.id === 'x') setX(Number(e.target.value));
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
// 键盘也能搬小数点、调滑杆。挂在 document 上：点了台面以后焦点在 body 上，挂在 gq 上收不到按键
document.addEventListener('keydown', (e) => {
  if (G.screen !== 'play' || G.round !== 2 || e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowLeft') return move(-1);
  if (e.key === 'ArrowRight') return move(1);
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
  else if (name === 'tick') beep(520, 0, 0.05, 'square', 0.03);
}

// ---------- 启动 ----------

watchTheme(() => {});
applyTheme(readTheme());
showStart();
new ResizeObserver(() => {
  if (G.screen === 'play' && G.round === 1 && actionsEl.querySelector('#x')) fitChips();
}).observe(board);

// ---------- 截图摆位与自测 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, PICK, SLOT, DOT, S, cur, startGame, go, pick, setX, lockSlot, move, lockDot, leftOf, expOf, resOf, chipsFor, dotOf, askRestart,
    busy: () => busy,
    state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.innerHTML, x: S.x, pos: S.pos }),
  };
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
  const buttonHeights = () => Math.min(...[...actionsEl.querySelectorAll('button:not([disabled])')].map((b) => b.getBoundingClientRect().height));
  const text = () => sayEl.textContent;

  // 题目本身
  check('第一关十道题，每道四张卡片各不相同，三张错卡片都写了错在哪', PICK.length === 10 && PICK.every((it) => new Set([it.ok, ...it.bad.map((b) => b[0])]).size === 4 && it.bad.every((b) => b[1].length > 8) && it.note));
  check('第二关每道题只有一个指数能让两边相等', SLOT.every((s) => [...Array(10).keys()].filter((x) => expOf(s, x) === s.t).join() === String(s.x)), SLOT.map((s) => s.x).join());
  const want = { mul: (s) => s.x + s.k, pow: (s) => s.x * s.k, div: (s) => s.x + s.k, mul2: (s) => s.x + s.k, prod: (s) => s.x * 2, pow2: (s) => s.x * s.k };
  check('第二关：滑杆调到答案时，台面上的方片数和式子对得上', SLOT.every((s) => (chipsFor(s, s.x).match(/gq-chip /g) || []).length === want[s.kind](s)), SLOT.map((s) => (chipsFor(s, s.x).match(/gq-chip /g) || []).length).join());
  check('相除的题：成对的方片一对一对约掉', (chipsFor(SLOT[2], 7).match(/is-pair/g) || []).length === 8 && (chipsFor(SLOT[4], 5).match(/is-pair/g) || []).length === 10);
  check('第三关每个小数该在的位置都是 1 到 10 之间', DOT.every((d) => dotOf(d, d.at).ok && dotOf(d, d.start).a < 1 && Math.abs(dotOf(d, d.at).a * 10 ** dotOf(d, d.at).k - Number(d.text)) < 1e-15), DOT.map((d) => `${dotOf(d, d.at).text}×10^${dotOf(d, d.at).k}`).join(' '));

  // 第一关
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，四张卡片', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-exp'));
  let it = cur();
  const wrong1 = [0, 1, 2, 3].find((i) => i !== it.ok);
  pick(wrong1);
  check('点错一张：记一次错，说出这种错法，卡片留下记号', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && text().length > 6 && actionsEl.querySelector(`[data-opt="${wrong1}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分，换下一题', G.score === 60 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of [0, 1, 2, 3].filter((i) => i !== it.ok)) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'), text());
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  for (let i = 2; i < PICK.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // 第二关
  minH = Math.min(minH, buttonHeights());
  check('第二关：台面下方片，下面是滑杆', G.round === 1 && board.querySelectorAll('.gq-chip').length > 0 && actionsEl.querySelector('#x'));
  let s = cur();
  setX(s.x === 0 ? 1 : s.x - 1);
  lockSlot();
  check('指数不对：记一次错，提示往哪边调', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && /滑杆/.test(text()), text());
  setX(s.x === 9 ? 8 : s.x + 1);
  lockSlot();
  check('又不对：滑杆跳到答案上，式子两边相等', G.reveal && S.x === s.x && board.querySelector('.gq-eqline').classList.contains('is-hit') && actionsEl.querySelector('#x').disabled, text());
  lockSlot();
  check('按下一题：得 20 分', G.score === 900 && G.idx === 1, String(G.score));
  for (let i = 1; i < SLOT.length; i++) {
    setX(cur().x);
    lockSlot();
  }
  check('第二关走完：1500 分，出过关心', G.score === 1500 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // 第三关
  minH = Math.min(minH, buttonHeights());
  let d = cur();
  check('第三关：一排数字格，小数点在原来的位置', G.round === 2 && board.querySelectorAll('.gq-dg').length === d.digits.length && S.pos === d.start && board.querySelector('.gq-eqline').textContent.startsWith('0.'));
  lockDot();
  check('没搬就按：记一次错，提示向右搬', G.miss === 1 && promptEl.dataset.tone === 'bad' && /向右/.test(text()), text());
  move(1);
  lockDot();
  check('搬一位还不够：错两次，小数点跳到答案上', G.reveal && S.pos === d.at && board.querySelector('.gq-eqline').classList.contains('is-hit') && actionsEl.querySelector('[data-act="left"]').disabled, board.querySelector('.gq-eqline').textContent);
  lockDot();
  check('按下一题：得 20 分', G.score === 1520 && G.idx === 1, String(G.score));
  d = cur();
  for (let i = 0; i < d.at - d.start; i++) move(1);
  check('一位一位搬到该在的位置：式子亮了', S.pos === d.at && board.querySelector('.gq-eqline').classList.contains('is-hit'), board.querySelector('.gq-eqline').textContent);
  move(1);
  move(-1);
  lockDot();
  check('搬过头再搬回来也算对：得 100 分', G.score === 1620 && G.idx === 2, String(G.score));
  for (let i = 2; i < DOT.length; i++) {
    const q = cur();
    S.pos = q.at;
    lockDot();
  }
  check('第三关走完：1920 分，出成绩单', G.score === 1920 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1920') && cardEl.textContent.includes('/ 2200') && G.rs.join() === '880,620,420', G.rs.join());
  check('答错过的题都记在成绩单上', G.log.length === 4 && cardEl.querySelectorAll('.gq-log li').length === 4, String(G.log.length));
  check('按钮都不小于 44 像素高', minH >= 44, String(minH));
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  startGame();
  // 自测是全屏打开的（台面高 100vh），嵌在课页里时小件最矮只有 40rem，题干折行时才会被盖住：下面按嵌入模式量一遍，量完换回去
  const mode0 = document.documentElement.dataset.mode;
  document.documentElement.dataset.mode = 'embed';
  heightLock = 0; fitHeight();
  seeQ();
  check('再玩一次：分数清零，回到第一关第一题', G.score === 0 && G.round === 0 && G.idx === 0 && G.screen === 'play');
  check('每一题的题干都在答案卡片之上、题图在顶栏之下（按嵌入模式量的）', coveredAll.length === 0, coveredAll.slice(0, 4));
  document.documentElement.dataset.mode = mode0;
  heightLock = 0; fitHeight();
  return { checks };
});
