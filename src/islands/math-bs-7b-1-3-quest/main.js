// 乘法公式闯关：北师大版七年级下册 1.3「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着学习目标，教学设计写在课页的「教学设计」里：
//   挑公式 台面上一个乘法，从三张卡片里点出它用哪个公式；另两张卡片各说了为什么不对
//   补一项 套公式以后缺一项，从四张卡片里点出缺的那一项；点下去就知道对不对
//   速算   103×97、102² 这样的算式，从四张卡片里点出算对的结果
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时等待都立即完成
const M = '\u2212';
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

// ---------- 题目 ----------

const F_DIFF = '平方差公式', F_SQ = '完全平方公式', F_NO = '不能用公式';

// 第一关 挑公式：ok 是对的公式，bad 里是另两个和错在哪。form 给自测验等用：
// ['diff', a, b] 是 a² − b²，['sq', a, b, 加还是减] 是 (a ± b)²，['none'] 是两个都套不上
const PICK = [
  {
    q: '(x+3)(x−3)',
    form: ['diff', 'x', '3'],
    ok: F_DIFF,
    bad: [
      [F_SQ, '两个因式不一样，不是同一个因式的平方。'],
      [F_NO, 'x 和 x 相同，3 和 −3 互为相反数，能用平方差公式。'],
    ],
    note: '(x+3)(x−3) = x² − 3² = x² − 9。',
  },
  {
    q: '(2x−3)<sup>2</sup>',
    form: ['sq', '2x', '3', M],
    ok: F_SQ,
    bad: [
      [F_DIFF, '两个因式一模一样，找不到互为相反数的项。'],
      [F_NO, '2x−3 乘它自己，是完全平方公式。'],
    ],
    note: '(2x−3)² = (2x)² − 2·2x·3 + 3² = 4x² − 12x + 9。',
  },
  {
    q: '(x+2)(x+3)',
    form: ['none'],
    ok: F_NO,
    bad: [
      [F_DIFF, 'x 和 x 相同，可是 2 和 3 不是互为相反数。'],
      [F_SQ, '两个因式不一样，一个是 x+2，一个是 x+3。'],
    ],
    note: '(x+2)(x+3) = x² + 5x + 6，只能照多项式乘多项式算。',
  },
  {
    q: '(−m+n)(−m−n)',
    form: ['diff', '−m', 'n'],
    ok: F_DIFF,
    bad: [
      [F_SQ, '两个因式不一样，不是同一个因式的平方。'],
      [F_NO, '−m 和 −m 相同，n 和 −n 互为相反数，能用平方差公式。'],
    ],
    note: '(−m+n)(−m−n) = (−m)² − n² = m² − n²。',
  },
  {
    q: '(a+b)(−a−b)',
    form: ['none'],
    ok: F_NO,
    bad: [
      [F_DIFF, 'a 和 −a、b 和 −b 是互为相反数，可是没有相同的一项。'],
      [F_SQ, '两个因式不一样，只差一个负号。'],
    ],
    note: '(a+b)(−a−b) = −(a+b)² = −a² − 2ab − b²，要先变形。',
  },
  {
    q: '(a−b)<sup>2</sup>',
    form: ['sq', 'a', 'b', M],
    ok: F_SQ,
    bad: [
      [F_DIFF, '这是同一个因式的平方，没有两个因式。'],
      [F_NO, 'a−b 乘它自己，是完全平方公式。'],
    ],
    note: '(a−b)² = a² − 2ab + b²。',
  },
  {
    q: '(a−b)(−a−b)',
    form: ['diff', '−b', 'a'],
    ok: F_DIFF,
    bad: [
      [F_SQ, '两个因式不一样，不是同一个因式的平方。'],
      [F_NO, '−b 和 −b 相同，a 和 −a 互为相反数，只是换了个位置，能用平方差公式。'],
    ],
    note: '(a−b)(−a−b) = (−b)² − a² = b² − a²。',
  },
  {
    q: '(a+b+3)(a+b−3)',
    form: ['diff', 'a+b', '3'],
    ok: F_DIFF,
    bad: [
      [F_SQ, '两个因式不一样，不是同一个因式的平方。'],
      [F_NO, 'a+b 和 a+b 相同，3 和 −3 互为相反数，把 a+b 看成一个整体，能用平方差公式。'],
    ],
    note: '(a+b+3)(a+b−3) = (a+b)² − 3² = a² + 2ab + b² − 9。',
  },
  {
    q: '(x+y)(x+y)',
    form: ['sq', 'x', 'y', '+'],
    ok: F_SQ,
    bad: [
      [F_DIFF, '两个因式一模一样，找不到互为相反数的项。'],
      [F_NO, '两个因式一模一样，是完全平方公式。'],
    ],
    note: '(x+y)(x+y) = (x+y)² = x² + 2xy + y²。',
  },
  {
    q: '(x−y)(y−x)',
    form: ['none'],
    ok: F_NO,
    bad: [
      [F_DIFF, 'x 和 −x、−y 和 y 都是互为相反数，没有相同的一项。'],
      [F_SQ, '两个因式不一样，只差一个负号。'],
    ],
    note: '(x−y)(y−x) = −(x−y)² = −x² + 2xy − y²，要先变形。',
  },
];

// 第二关 补一项：shape 是等号右边，字符串是写好的项和加号，null 是那个空（只有这一个空）。
// cards 第一张是缺的那一项，后面的是错卡片和错在哪。减号写在空的外面，空里填正的
const FILL = [
  {
    q: '(x+3)(x−3)',
    shape: ['x<sup>2</sup>', M, null],
    cards: [
      ['9', ''],
      ['3', '3 忘了平方。平方差公式是 a² − b²，减去的是 3²。'],
      ['6', '算成了 2×3。那是完全平方公式中间的那一项，这题是平方差。'],
      [`${M}9`, '减号已经写在空的外面，空里只填 9。'],
    ],
    note: '(x+3)(x−3) = x² − 3² = x² − 9。',
  },
  {
    q: '(x+2y)(x−2y)',
    shape: [null, M, '4y<sup>2</sup>'],
    cards: [
      ['x<sup>2</sup>', ''],
      ['x', 'x 忘了平方。平方差公式是 a² − b²，a = x。'],
      ['4x<sup>2</sup>', '把 2 乘到 x 上去了。x 和 2y 各管各的：x² − (2y)²。'],
      ['2x<sup>2</sup>', '把 2y 的 2 搬到了 x 上。平方是各乘各的：x² − (2y)²。'],
    ],
    note: '(x+2y)(x−2y) = x² − (2y)² = x² − 4y²。',
  },
  {
    q: '(2x+5y)(2x−5y)',
    shape: ['4x<sup>2</sup>', M, null],
    cards: [
      ['25y<sup>2</sup>', ''],
      ['5y<sup>2</sup>', '5 忘了平方。b 是整个 5y，(5y)² = 25y²。'],
      ['25y', 'y 忘了平方。(5y)² = 5²·y² = 25y²。'],
      ['10xy', '算成了 2x·5y。平方差公式没有中间那一项。'],
    ],
    note: '(2x+5y)(2x−5y) = (2x)² − (5y)² = 4x² − 25y²。',
  },
  {
    q: '(a+b)<sup>2</sup>',
    shape: ['a<sup>2</sup>', '+', null, '+', 'b<sup>2</sup>'],
    cards: [
      ['2ab', ''],
      ['ab', '漏了 2。中间一项是两个长方形，每个面积 ab，一共 2ab。'],
      ['ab<sup>2</sup>', '把 b 多平方了一次。中间一项是 2·a·b。'],
      ['a<sup>2</sup>b<sup>2</sup>', '那是 (ab)²。中间一项是 2·a·b。'],
    ],
    note: '(a+b)² = a² + 2ab + b²，中间一项别漏。',
  },
  {
    q: '(2x−3)<sup>2</sup>',
    shape: ['4x<sup>2</sup>', M, null, '+', '9'],
    cards: [
      ['12x', ''],
      ['6x', '漏了 2。中间一项是 2·2x·3。'],
      ['5x', '把 2x 和 3 加起来了。中间一项是两个数乘积的两倍。'],
      ['12x<sup>2</sup>', 'x 多平方了一次。2·2x·3 = 12x。'],
    ],
    note: '(2x−3)² = (2x)² − 2·2x·3 + 3² = 4x² − 12x + 9。',
  },
  {
    q: '(a−3b)<sup>2</sup>',
    shape: ['a<sup>2</sup>', M, null, '+', '9b<sup>2</sup>'],
    cards: [
      ['6ab', ''],
      ['3ab', '漏了 2。中间一项是 2·a·3b。'],
      ['9ab', '把 3 又乘了一次。中间一项是 2·a·3b = 6ab，3² = 9 用在最后一项上。'],
      [`${M}6ab`, '减号已经写在空的外面，空里只填 6ab。'],
    ],
    note: '(a−3b)² = a² − 2·a·3b + (3b)² = a² − 6ab + 9b²。',
  },
  {
    q: '(−m+n)(−m−n)',
    shape: ['m<sup>2</sup>', M, null],
    cards: [
      ['n<sup>2</sup>', ''],
      ['n', 'n 忘了平方。平方差公式减去的是 b²，b = n。'],
      ['m<sup>2</sup>n<sup>2</sup>', '把 m 也乘进去了。(−m)² = m² 已经写在等号右边，减去的只是 n²。'],
      [`${M}n<sup>2</sup>`, '减号已经写在空的外面，空里只填 n²。'],
    ],
    note: '(−m+n)(−m−n) = (−m)² − n² = m² − n²。',
  },
];

// 第三关 速算：ok 是算对的结果，bad 里每张错卡片对应一种错法
const SPEED = [
  {
    q: '103×97',
    ok: '9991',
    bad: [
      ['10009', '加成了 3²。103×97 = (100+3)(100−3) = 100² − 3²。'],
      ['9999', '3² 算成了 1。3² = 9，10000 − 9 = 9991。'],
      ['9993', '只减了一个 3。要减去 3² = 9。'],
    ],
    note: '103×97 = (100+3)(100−3) = 100² − 3² = 10000 − 9 = 9991。',
  },
  {
    q: '102<sup>2</sup>',
    ok: '10404',
    bad: [
      ['10004', '漏了中间一项。(100+2)² = 10000 + 2·100·2 + 4。'],
      ['10440', '中间一项算错了。2·100·2 = 400，不是 440。'],
      ['10402', '最后一项是 2² = 4，不是 2。'],
    ],
    note: '102² = (100+2)² = 10000 + 400 + 4 = 10404。',
  },
  {
    q: '98<sup>2</sup>',
    ok: '9604',
    bad: [
      ['9600', '漏了最后一项。(100−2)² = 10000 − 400 + 4，最后要加 4。'],
      ['10404', '中间一项的符号错了。差的平方，中间一项是减：10000 − 400。'],
      ['9596', '最后一项是加 4，不是减 4。'],
    ],
    note: '98² = (100−2)² = 10000 − 400 + 4 = 9604。',
  },
  {
    q: '59×61',
    ok: '3599',
    bad: [
      ['3601', '加成了 1。59×61 = (60−1)(60+1) = 60² − 1²。'],
      ['3598', '减成了 2·1。要减去 1² = 1。'],
      ['3540', '当成 59×60 了。61 比 60 多 1，还要再加一个 59。'],
    ],
    note: '59×61 = (60−1)(60+1) = 60² − 1² = 3600 − 1 = 3599。',
  },
  {
    q: '199×201',
    ok: '39999',
    bad: [
      ['40001', '加成了 1。199×201 = (200−1)(200+1) = 200² − 1²。'],
      ['39990', '减成了 10。1² = 1，不是 10。'],
      ['39800', '只乘了 199×200，漏了多的那一个 199。'],
    ],
    note: '199×201 = (200−1)(200+1) = 200² − 1² = 40000 − 1 = 39999。',
  },
];

const ROUNDS = [
  { name: '挑公式', blurb: '给一个乘法，点出它用哪个公式', items: [] },
  { name: '补一项', blurb: '套公式以后缺一项，从卡片里点出缺的那一项', items: FILL },
  { name: '速算', blurb: '103×97、102² 这样的算式，用公式算，点出对的结果', items: [] },
];
/** 这一题等号右边有几个空 */
const blanks = (it) => it.shape.filter((t) => t === null).length;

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
/** 这一题里学生的操作：补一项的空里放着第几张卡片、点过的错卡片 */
const S = { slots: [null], tried: new Set(), pending: false }; // pending：卡片放进去了，正在判，这一会儿不收操作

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
  // 卡片每局换位置：挑公式是三个选项，速算是四个选项，补一项的是一排卡片
  const withOpts = (list) =>
    list.map((it) => {
      const opts = shuffle([{ html: it.ok, why: '' }, ...it.bad.map(([html, why]) => ({ html, why }))]);
      return { ...it, opts, ok: opts.findIndex((o) => !o.why) };
    });
  ROUNDS[0].items = withOpts(PICK);
  ROUNDS[2].items = withOpts(SPEED);
  ROUNDS[1].items = FILL.map((it) => {
    const cards = shuffle(it.cards.map(([html, why], i) => ({ html, why, slot: i < blanks(it) ? i : -1 }))); // slot：对的是第几个空，−1 是错卡片
    const want = [...Array(blanks(it)).keys()].map((k) => cards.findIndex((c) => c.slot === k));
    return { ...it, cards, want, title: `${it.q} = ${shapeHtml(it, (k) => cards[want[k]].html)}` }; // 成绩单上留着上标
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
  S.slots = Array(G.round === 1 ? blanks(cur()) : 1).fill(null);
  S.tried.clear();
  S.pending = false;
  askEl.textContent = G.round === 0 ? '它用的是哪个公式？' : G.round === 1 ? '点出缺的那一项' : '算一算，是哪一个？';
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  // 补一项的空是按钮，台面要能点；别的时候台面只是看
  board.setAttribute('aria-hidden', G.round === 1 ? 'false' : 'true');
  renderTop();
  render();
  enter();
}
function say(html, tone) {
  sayEl.innerHTML = html;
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
/** 答对的话：讲解本来就是从原式写起的，前面不用再抄一遍原式和结果 */
/** 只留写出来的字：题目写的是 <sup>2</sup>，讲解里写的是上标 ²，统一成上标 */
const words = (h) => h.replace(/<sup>(\d)<\/sup>/g, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).replace(/<[^>]+>/g, '');
const praise = (lead, it, answer) => (words(it.note).startsWith(`${words(it.q)} = `) ? `${lead}${it.note}` : `${lead}${it.q} = ${answer}。${it.note}`);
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
  // 卡片放进去了还没判、或者判错了还没退回去，这时去问「重新开始」：不等了，把这一步当场走完，回来不会停在不三不四的样子
  if (holdId) {
    clearTimeout(holdId);
    holdId = 0;
    const fn = holdFn;
    holdFn = null;
    fn();
  }
}
// 放进去到判、判完到卡片退回去，中间的一小会儿；这一会儿点画面不会跳过去
let holdId = 0, holdFn = null;
function hold(fn, ms) {
  if (INSTANT) return fn();
  holdFn = fn;
  holdId = setTimeout(() => {
    holdId = 0;
    holdFn = null;
    fn();
  }, ms);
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
/** 点卡片的两关（挑公式、速算）：台面上是算式，下面是一排卡片。挑公式问的是用哪个公式，不写「= ？」 */
function renderPick() {
  const it = cur();
  board.innerHTML = `<div class="gq-exp">${it.q}${G.round === 2 ? ' <span class="gq-eq">= ?</span>' : ''}</div>`;
  actionsEl.innerHTML = `<div class="gq-choices${it.opts.length === 3 ? ' is-three' : ''}">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${o.html}</span></button>`).join('')}</div>`;
  for (const i of S.tried) actionsEl.querySelector(`[data-opt="${i}"]`)?.classList.add('is-bad');
  if (G.reveal) actionsEl.querySelector(`[data-opt="${it.ok}"]`)?.classList.add('is-reveal');
  fitChoices();
  fitHeight();
}
/** 四张卡片一排放不下（式子长、窗口窄）：改成两排。窗口大小变了再量一次 */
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
  if (!(G.screen === 'play' && G.round !== 1) || busy) return;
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

// 第二关 补一项：等号右边留着空，卡片填进去
/** 等号右边写出来的样子：cardAt 给出第几个空里放什么 */
const shapeHtml = (it, cardAt) => {
  let k = 0;
  return it.shape.map((t) => (t === null ? cardAt(k++) : t)).join(' ');
};
function renderFill() {
  const it = cur();
  const locked = G.reveal || busy || S.pending;
  const full = S.slots.every((c) => c !== null);
  let k = 0;
  // 一个符号带着它后面的项是一组，换行只在组和组之间：减号不会孤零零留在行尾
  // 按钮都是一排格子（flex）：卡片上的字和上标要包在同一个 span 里，不然会被拆成两格，上标掉下来
  const unit = (sign, t) => {
    let html = sign ? `<span class="gq-op">${sign}</span>` : '';
    if (t !== null) return html + `<span class="gq-term">${t}</span>`;
    const c = S.slots[k++];
    const cls = ['gq-blank', c === null ? 'is-empty' : 'is-filled', G.reveal ? 'is-reveal' : '', busy ? 'is-ok' : ''].join(' ');
    return html + `<button type="button" class="${cls}" data-slot="${k - 1}" aria-label="空"${locked ? ' disabled' : ''}>${c === null ? '' : `<span class="gq-term">${it.cards[c].html}</span>`}</button>`;
  };
  const units = [];
  for (let i = 0; i < it.shape.length; i++) {
    if (it.shape[i] === '+' || it.shape[i] === M) continue; // 符号跟在它前面的项后面，遇到下一项时一起带上
    units.push(unit(i && (it.shape[i - 1] === '+' || it.shape[i - 1] === M) ? it.shape[i - 1] : '', it.shape[i]));
  }
  board.innerHTML = `<div class="gq-fill"><span class="gq-unit"><span class="gq-term">${it.q}</span> <span class="gq-op">=</span></span>${units.map((u) => `<span class="gq-unit">${u}</span>`).join('')}</div>`;
  const cards = it.cards
    .map((c, i) => {
      const used = S.slots.includes(i), bad = S.tried.has(i);
      return `<button type="button" class="pg-button pg-button--outline gq-card${used ? ' is-used' : ''}${bad ? ' is-bad' : ''}" data-card="${i}"${locked || used ? ' disabled' : ''}><span>${c.html}</span></button>`;
    })
    .join('');
  // 只有一个空的题，点下去就知道对不对，不用再按「就是它」；答案亮出来以后留一个「下一题」
  const lock = `<button type="button" class="pg-button gq-lg${full && !G.reveal && !busy ? '' : ' pg-button--outline'}" data-act="lock"${!full || busy ? ' disabled' : ''}>${G.reveal ? '下一题' : '就是它'}</button>`;
  actionsEl.innerHTML = `<div class="gq-cards-wrap"><div class="gq-cards${blanks(it) === 1 ? ' is-four' : ''}">${cards}</div><div class="gq-lockrow">${blanks(it) === 1 && !G.reveal ? '' : lock}</div></div>`;
}
/** 点一张卡片：放进第一个空着的空 */
function place(i) {
  if (!(G.screen === 'play' && G.round === 1) || busy || S.pending || G.reveal) return;
  const k = S.slots.indexOf(null);
  if (k < 0 || !cur().cards[i]) return;
  S.slots[k] = i;
  sfx('tick');
  // 只有一个空：放进去就判。先让人看见自己点的那一项落进了式子，停一小会儿再说对错
  if (blanks(cur()) === 1) {
    S.pending = true;
    renderFill();
    return hold(lockFill, 420);
  }
  renderFill();
}
/** 点一个填好的空：卡片退回去 */
function unplace(k) {
  if (!(G.screen === 'play' && G.round === 1) || busy || S.pending || G.reveal || S.slots[k] === null) return;
  S.slots[k] = null;
  sfx('tick');
  renderFill();
}
function lockFill() {
  if (!(G.screen === 'play' && G.round === 1) || busy) return;
  S.pending = false;
  const it = cur();
  const btn = actionsEl.querySelector('[data-act="lock"]') || board.querySelector('.gq-blank');
  const answer = shapeHtml(it, (k) => it.cards[it.want[k]].html);
  if (G.reveal) return right(praise('对了。', it, answer), btn);
  const wrong = S.slots.map((c, k) => (c !== it.want[k] ? k : -1)).filter((k) => k >= 0);
  if (!wrong.length) {
    board.querySelectorAll('.gq-blank').forEach((b) => b.classList.add('is-ok'));
    return right(praise('对了。', it, answer), btn);
  }
  const card = it.cards[S.slots[wrong[0]]];
  const single = wrong.length === 1 && blanks(it) === 1;
  miss(single ? `填的 ${card.html} 不对。${card.why}` : `第 ${wrong[0] + 1} 个空填的是 ${card.html}。${card.why}`);
  // 填错的卡片退回去，留下记号
  const back = () => {
    S.pending = false;
    for (const j of wrong) {
      S.tried.add(S.slots[j]);
      S.slots[j] = null;
    }
    renderFill();
    if (G.reveal) {
      S.slots = [...it.want];
      renderFill();
      say(praise('答案亮出来了：', it, answer), 'bad');
    }
  };
  // 只有一个空的题：错的卡片先在空里红一下再退回去，看清自己填的是什么
  if (!single) return back();
  board.querySelectorAll('.gq-blank').forEach((b) => b.classList.add('is-bad'));
  S.pending = true;
  hold(back, 900);
}

function render() {
  if (G.round === 1) renderFill();
  else renderPick();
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
    <h1>乘法公式闯关</h1>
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
  const card = e.target.closest('[data-card]');
  if (card) return place(Number(card.dataset.card));
  const act = e.target.closest('[data-act]');
  if (!act) return;
  if (act.dataset.act === 'lock') return lockFill();
});
// 补一项的空在台面上
board.addEventListener('click', (e) => {
  const slot = e.target.closest('[data-slot]');
  if (!slot) return;
  audioStart();
  unplace(Number(slot.dataset.slot));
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
  else if (name === 'tick') beep(520, 0, 0.05, 'square', 0.03);
}

// ---------- 启动 ----------

watchTheme(() => {});
applyTheme(readTheme());
showStart();

// ---------- 截图摆位与自测 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, PICK, FILL, SPEED, S, cur, startGame, go, pick, place, unplace, lockFill, askRestart,
    busy: () => busy,
    state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.innerHTML, slots: [...S.slots] }),
  };
  if (Q.has('pv')) {
    startGame();
    G.round = Math.max(0, Math.min(2, Number(Q.get('round')) || 0));
    G.idx = Number(Q.get('i')) || 0;
    loadItem();
    const it = cur();
    const wrongOpt = () => it.opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
    const wrongCards = () => it.cards.map((c, i) => (c.slot < 0 ? i : -1)).filter((i) => i >= 0);
    if (Q.has('brk')) showBreak();
    else if (Q.has('end')) {
      Object.assign(G, { score: 1840, rs: [880, 580, 380] });
      G.log = [{ title: PICK[0].q, note: PICK[0].note }, { title: ROUNDS[1].items[0].title, note: FILL[0].note }, { title: SPEED[1].q, note: SPEED[1].note }];
      showEnd();
    } else
      hold(() => {
        // 台面升上来要 0.32 秒，升完再摆
        if (G.round === 1) {
          if (Q.has('miss')) place(wrongCards()[0]);
          if (Q.has('fill')) place(it.want[0]);
          // 一张放进去要停一小会儿才判：等第一张退回去、这一题又能点了，再放第二张
          if (Q.has('reveal')) {
            const wrongs = wrongCards();
            place(wrongs[0]);
            const again = () => {
              if (G.reveal) return;
              if (S.pending || busy) return hold(again, 100);
              place(wrongs[1 % wrongs.length]);
              hold(again, 100);
            };
            hold(again, 100);
          }
        } else if (Q.has('miss')) pick(wrongOpt()[0]);
        else if (Q.has('reveal')) {
          pick(wrongOpt()[0]);
          pick(wrongOpt()[1 % wrongOpt().length]);
        }
      }, 420);
  }
}

// ---------- 自测里核对题目用的小工具：把式子算成多项式 ----------

/** 把式子算成若干个单项式 [{ c: [分子, 分母], v: { 字母: 指数 } }]。认得加减乘、括号、分数系数，指数写成 <sup> 或上标 */
function poly(html) {
  const up = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const s = html
    .replace(/<sup>(\d+)<\/sup>/g, '^$1')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => up.indexOf(c)).join('')}`)
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/\s/g, '');
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  const frac = (n, d) => {
    const g = gcd(Math.abs(n), d) || 1;
    return [n / g, d / g];
  };
  const add = (a, b) => {
    const m = new Map();
    for (const t of [...a, ...b]) {
      const k = Object.keys(t.v).sort().map((x) => x + t.v[x]).join('');
      const o = m.get(k);
      if (o) o.c = frac(o.c[0] * t.c[1] + t.c[0] * o.c[1], o.c[1] * t.c[1]);
      else m.set(k, { c: [...t.c], v: { ...t.v } });
    }
    return [...m.values()].filter((t) => t.c[0] !== 0);
  };
  const neg = (a) => a.map((t) => ({ c: [-t.c[0], t.c[1]], v: t.v }));
  const mul = (a, b) => {
    const out = [];
    for (const x of a)
      for (const y of b) {
        const v = { ...x.v };
        for (const [k, e] of Object.entries(y.v)) v[k] = (v[k] || 0) + e;
        out.push({ c: frac(x.c[0] * y.c[0], x.c[1] * y.c[1]), v });
      }
    return out;
  };
  let i = 0;
  let expr;
  const factor = () => {
    if (i >= s.length) throw new Error(`式子没写完：${html}`);
    if (s[i] === '(') {
      i++;
      const r = expr();
      if (s[i] !== ')') throw new Error(`括号没有配上：${html}`);
      i++;
      let n = 1;
      if (s[i] === '^') {
        i++;
        n = Number(s[i++]);
      }
      let out = [{ c: [1, 1], v: {} }];
      for (let k = 0; k < n; k++) out = mul(out, r);
      return out;
    }
    if (/[0-9]/.test(s[i])) {
      let n = '';
      while (/[0-9]/.test(s[i])) n += s[i++];
      let v = Number(n);
      if (s[i] === '^') {
        i++;
        v **= Number(s[i++]);
      }
      return [{ c: [v, 1], v: {} }];
    }
    if (/[a-z]/.test(s[i])) {
      const k = s[i++];
      let e = 1;
      if (s[i] === '^') {
        i++;
        e = Number(s[i++]);
      }
      return [{ c: [1, 1], v: { [k]: e } }];
    }
    throw new Error(`认不出第 ${i} 个字符「${s[i]}」：${html}`);
  };
  // 一个乘积项：因式之间可以写乘号，也可以不写（2ab、(1/2)ab）；数和数之间可以写除号
  const term = () => {
    let r = factor();
    // 读到头就停：不能拿 undefined 去配正则（它会被当成 "undefined"，里面有字母）
    while (i < s.length && (s[i] === '*' || s[i] === '/' || /[a-z0-9(]/.test(s[i]))) {
      if (s[i] === '/') {
        i++;
        r = mul(r, factor().map((t) => ({ c: [t.c[1], t.c[0]], v: t.v })));
      } else {
        if (s[i] === '*') i++;
        r = mul(r, factor());
      }
    }
    return r;
  };
  // 一串正负号：几个负号就是负；一个都没有时得 0
  const sign = () => {
    let sg = 0;
    while (s[i] === '+' || s[i] === '-') {
      if (s[i] === '-') sg = -sg || -1;
      else if (!sg) sg = 1;
      i++;
    }
    return sg;
  };
  expr = () => {
    const first = sign();
    let r = term();
    if (first < 0) r = neg(r);
    for (let sg = sign(); sg; sg = sign()) {
      const t = term();
      r = add(r, sg < 0 ? neg(t) : t);
    }
    return r;
  };
  const r = expr();
  if (i !== s.length) throw new Error(`没有读完：${html}，剩下「${s.slice(i)}」`);
  return r;
}
// 合并同类项、字母按次序排好再比：x·x 和 x²、a·b 和 b·a 要算成一样
const norm = (a) => {
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  const m = new Map();
  for (const t of a) {
    const k = Object.keys(t.v)
      .sort()
      .map((x) => x + t.v[x])
      .join('');
    const o = m.get(k);
    if (o) {
      const n = o.c[0] * t.c[1] + t.c[0] * o.c[1], d = o.c[1] * t.c[1], g = gcd(Math.abs(n), d) || 1;
      o.c = [n / g, d / g];
    } else m.set(k, { c: [...t.c], k });
  }
  return [...m.values()].filter((t) => t.c[0]).sort((p, q) => (p.k < q.k ? -1 : p.k > q.k ? 1 : 0));
};
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
const show = (a) => a.map((t) => `${t.c.join('/')}${Object.entries(t.v).map(([k, e]) => k + e).join('')}`).join(' + ');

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
  const wrongCards = () => cur().cards.map((c, i) => (c.slot < 0 ? i : -1)).filter((i) => i >= 0);
  // 上标要贴着前面的字：按钮是一排格子时，字和上标被拆成两格，中间会空出一截
  const supApart = () =>
    [...gq.querySelectorAll('button sup, .gq-unit sup')]
      .filter((s) => {
        const tn = s.previousSibling;
        if (!tn || tn.nodeType !== 3 || !tn.textContent.trim()) return false;
        const rg = document.createRange();
        rg.setStart(tn, tn.textContent.length - 1);
        rg.setEnd(tn, tn.textContent.length);
        return s.getBoundingClientRect().left - rg.getBoundingClientRect().right > 2;
      })
      .map((s) => s.parentElement.textContent.slice(0, 12));
  const sq = (x) => `(${x})<sup>2</sup>`;
  /** (A+B)(C+D) 拆成两个因式各两项，带着符号 */
  const two = (q) => q.match(/^\(([^()]+)\)\(([^()]+)\)$/).slice(1).map((f) => f.split(/(?=[+−])/));

  // ---------- 题目本身：把每一道题真的算一遍 ----------
  let bad = [];
  PICK.forEach((it, k) => {
    try {
      const prod = poly(it.q), [kind, a, b, sign] = it.form;
      if (kind === 'diff') {
        if (!same(prod, poly(`${sq(a)}-${sq(b)}`))) bad.push(`第 ${k + 1} 题不是 ${a}² − ${b}²`);
      } else if (kind === 'sq') {
        if (!same(prod, poly(`(${a}${sign}(${b}))<sup>2</sup>`))) bad.push(`第 ${k + 1} 题不是 (${a} ${sign} ${b})²`);
      } else {
        // 「不能用公式」：两个因式里配不出「一项相同、一项相反」，两个因式也不一样
        const [f1, f2] = two(it.q), p2 = poly(`(${f2.join('')})`);
        if (same(poly(`(${f1.join('')})`), p2)) bad.push(`第 ${k + 1} 题两个因式一样，其实是完全平方`);
        if (same(p2, poly(`(${f1[0]})-(${f1[1]})`)) || same(p2, poly(`(${f1[1]})-(${f1[0]})`))) bad.push(`第 ${k + 1} 题其实能用平方差`);
      }
      const want = kind === 'diff' ? F_DIFF : kind === 'sq' ? F_SQ : F_NO;
      if (it.ok !== want) bad.push(`第 ${k + 1} 题答案写成 ${it.ok}，应是 ${want}`);
      if (it.bad.map((x) => x[0]).sort().join() !== [F_DIFF, F_SQ, F_NO].filter((x) => x !== want).sort().join()) bad.push(`第 ${k + 1} 题的错卡片不是另两个公式`);
      const steps = it.note.split('=').map((x) => x.replace(/[，。].*$/, '').trim());
      if (it.bad.some((x) => x[1].length < 8) || !it.note || !steps.every((x) => same(poly(x), prod))) bad.push(`第 ${k + 1} 题没写清为什么、或者讲解里有一步算不对`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第一关十道题：平方差的真是 a² − b²，完全平方真是 (a ± b)²，不能用公式的两个都套不上；答案和讲解都对', PICK.length === 10 && !bad.length, bad.join('；'));
  bad = [];
  FILL.forEach((it, k) => {
    try {
      if (blanks(it) !== 1) bad.push(`第 ${k + 1} 题不止一个空`);
      const got = shapeHtml(it, () => it.cards[0][0]);
      if (!same(poly(it.q), poly(got))) bad.push(`第 ${k + 1} 题 ${it.q} 填上对的卡片是 ${got}，算出来应是 ${show(poly(it.q))}`);
      for (let i = 1; i < it.cards.length; i++) if (same(poly(shapeHtml(it, () => it.cards[i][0])), poly(it.q))) bad.push(`第 ${k + 1} 题的错卡片 ${it.cards[i][0]} 填进去也算对`);
      if (new Set(it.cards.map((c) => c[0])).size !== it.cards.length || it.cards.length !== 4) bad.push(`第 ${k + 1} 题的卡片有重复或者不是四张`);
      if (it.cards.slice(1).some((c) => c[1].length < 8) || !it.note) bad.push(`第 ${k + 1} 题没写清错在哪`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第二关七道题：都只有一个空，填上对的卡片等号两边相等，别的卡片填进去都不相等', FILL.length === 7 && !bad.length, bad.join('；'));
  bad = [];
  SPEED.forEach((it, k) => {
    try {
      const num = (h) => poly(h.replace(/×/g, '*')); // 这里的乘号写成 ×
      const prod = num(it.q);
      if (!same(prod, num(it.ok))) bad.push(`第 ${k + 1} 题的答案不对，应是 ${show(prod)}`);
      for (const [html] of it.bad) if (same(num(html), prod)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (new Set([it.ok, ...it.bad.map((x) => x[0])]).size !== 4) bad.push(`第 ${k + 1} 题的卡片有重复`);
      // 讲解里的每一步都要算得通
      const steps = it.note.split('=').map((x) => x.replace(/[，。].*$/, '').trim());
      if (it.bad.some((x) => x[1].length < 8) || !steps.every((x) => same(num(x), prod))) bad.push(`第 ${k + 1} 题的讲解算不通`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第三关五道题：答案真的算对了，三张错卡片都是错的、各不相同，讲解里的每一步都算得通', SPEED.length === 5 && !bad.length, bad.join('；'));

  // ---------- 二十二道题挨个量一遍 ----------
  // 字没伸出按钮、卡片没超出一行、下头没有挤出台面。除了现在的窗口，再按课页里嵌进来的宽度量一遍（宽 720、根字号 15 像素、高 40rem）
  const fitAll = (embed) => {
    const root = document.documentElement, prev = [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock];
    if (embed) {
      // 窗口比 720 宽就当嵌在 720 的课页栏里；窗口本身窄（手机宽）就按窗口宽。
      // 一局里只长不缩的那个最小高度也要从头量：不清掉的话台面还是全屏那么高，纵向什么都量不出来（2026-12-31 补）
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
        if (ri === 1) {
          // 只摆不判：直接把对的卡片放进空里重画一遍
          S.slots[0] = cur().want[0];
          renderFill();
          // 卡片应该一样高：带上标的卡片高了，就是上标掉到了下一行
          const hs = [...actionsEl.querySelectorAll('.gq-card')].map((b) => b.getBoundingClientRect().height);
          if (Math.max(...hs) - Math.min(...hs) > 1) bad.push(`第 2 关第 ${k + 1} 题的卡片不一样高，上标掉到了下一行`);
          // 卡片和空都是一排格子：字和上标要包在同一个 span 里，不然被拆成两格，上标离开字
          const split = [...actionsEl.querySelectorAll('.gq-card'), ...board.querySelectorAll('.gq-blank.is-filled')].filter((b) => b.childNodes.length !== 1 || b.firstElementChild?.tagName !== 'SPAN');
          if (split.length) bad.push(`第 2 关第 ${k + 1} 题有 ${split.length} 张卡片里的字和上标没有包在一起`);
          // 填好的空是实线框：状态规则压不过基础规则时，它一直是虚线框
          const dashed = [...board.querySelectorAll('.gq-blank.is-filled')].filter((b) => getComputedStyle(b).borderTopStyle !== 'solid');
          if (dashed.length) bad.push(`第 2 关第 ${k + 1} 题填好的空还是虚线框`);
        }
        const row = actionsEl.querySelector('.gq-choices, .gq-cards');
        if (row && row.scrollWidth > row.clientWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题的卡片超出一行`);
        const apart = supApart();
        if (apart.length) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题的上标离字太远：${apart.join('、')}`);
        if (gq.scrollHeight > gq.clientHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题挤出了台面`);
        clipped().forEach((t) => bad.push(`第 ${ri + 1} 关第 ${k + 1} 题「${t}」伸出按钮`));
      })
    );
    [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock] = prev;
    return bad;
  };
  startGame(); // 题目的卡片洗好位置才量得了
  hideModal();
  const here = fitAll(false);
  const embed = fitAll(true);
  check('现在的窗口下，二十二道题的卡片都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是乘法，下面三张卡片', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 3 && board.querySelector('.gq-exp') && !board.querySelector('.gq-eq') && askEl.textContent === '它用的是哪个公式？' && board.getAttribute('aria-hidden') === 'true', askEl.textContent);
  let it = cur();
  const names = it.opts.map((o) => o.html);
  check('三张卡片是三个公式的名字，各不相同', names.slice().sort().join() === [F_DIFF, F_SQ, F_NO].sort().join(), names.join(' '));
  const wrong1 = it.opts.map((o, i) => (o.why ? i : -1)).find((i) => i >= 0);
  pick(wrong1);
  check('点错一张：记一次错，说出为什么不对，卡片留下记号', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong1].why && actionsEl.querySelector(`[data-opt="${wrong1}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分，换下一题', G.score === 60 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of it.opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0)) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'), text());
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  for (let i = 2; i < PICK.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  const good = it.want[0];
  const wrong = wrongCards();
  check('第二关：式子里一个空，下面一排四张卡片，没有「就是它」', G.round === 1 && board.querySelectorAll('.gq-blank').length === 1 && board.querySelectorAll('.gq-blank.is-empty').length === 1 && actionsEl.querySelectorAll('.gq-card').length === 4 && actionsEl.querySelector('.gq-cards').classList.contains('is-four') && !actionsEl.querySelector('[data-act="lock"]') && board.getAttribute('aria-hidden') === 'false' && askEl.textContent === '点出缺的那一项', it.q);
  minH = Math.min(minH, buttonHeights());
  // 点下去到说对错之间的那一下：卡片先进空里，下面那张变淡，这会儿别的都点不动
  S.slots[0] = good;
  S.pending = true;
  renderFill();
  place(wrong[0]);
  unplace(0);
  const held = board.querySelector('.gq-blank.is-filled');
  const open = [...board.querySelectorAll('button:not([disabled])'), ...actionsEl.querySelectorAll('button:not([disabled])')].length;
  check('点一张卡片：它先进空里，下面那张变淡，判完之前别的都点不动', held && held.textContent === plain(it.cards[good].html) && S.slots[0] === good && actionsEl.querySelector(`[data-card="${good}"]`).classList.contains('is-used') && open === 0, `${held?.textContent} / 还能点 ${open} 个`);
  S.pending = false;
  S.slots[0] = null;
  renderFill();
  place(wrong[0]);
  check('点一张错的卡片：记一次错，说错在哪，空又空出来', G.miss === 1 && promptEl.dataset.tone === 'bad' && S.slots[0] === null && board.querySelectorAll('.gq-blank.is-empty').length === 1 && actionsEl.querySelector(`[data-card="${wrong[0]}"]`).classList.contains('is-bad') && text() === `填的 ${it.cards[wrong[0]].html} 不对。${it.cards[wrong[0]].why}`, text());
  place(good);
  check('点对的卡片：填进空里，得 60 分', G.score === 940 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  const bad2 = wrongCards();
  place(bad2[0]);
  place(bad2[1]);
  check('错两次：答案亮出来，空里填好对的，按钮变成「下一题」，讲解只写一遍、从原式写起', G.reveal && S.slots[0] === it.want[0] && board.querySelectorAll('.gq-blank.is-reveal').length === 1 && actionsEl.querySelector('[data-act="lock"]')?.textContent === '下一题' && text() === `答案亮出来了：${words(it.note)}`, text());
  minH = Math.min(minH, buttonHeights());
  lockFill();
  check('按下一题：得 20 分', G.score === 960 && G.idx === 2, String(G.score));
  for (let i = 2; i < FILL.length; i++) place(cur().want[0]);
  check('第二关走完：1460 分，出过关心', G.score === 1460 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上是算式加「= ？」，下面四张卡片是数', G.round === 2 && board.querySelector('.gq-eq') && actionsEl.querySelectorAll('.gq-opt').length === 4 && askEl.textContent === '算一算，是哪一个？' && /^[\d,]+$/.test(it.opts.map((o) => o.html).join(',')), it.opts.map((o) => o.html).join(' '));
  const wrongA = it.opts.map((o, i) => (o.why ? i : -1)).find((i) => i >= 0);
  minH = Math.min(minH, buttonHeights());
  pick(wrongA);
  check('点错一张：记一次错，说出错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && actionsEl.querySelector(`[data-opt="${wrongA}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分', G.score === 1520 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of it.opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0)) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 1540 && G.idx === 2, String(G.score));
  for (let i = 2; i < SPEED.length; i++) { seeQ(); pick(cur().ok); }
  check('第三关走完：1840 分，出成绩单', G.score === 1840 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1840') && cardEl.textContent.includes('/ 2200') && G.rs.join() === '880,580,380', G.rs.join());
  // 第一关第 1、3 题，第二关第 1、2 题，第三关第 1、2 题都错过
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6, String(G.log.length));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: ROUNDS[1].items[i % 7].title, note: FILL[i % 7].note }));
  showEnd();
  const prevH = [gq.style.height, gq.style.minHeight, heightLock];
  heightLock = 0; // 同上：锁着的最小高度不清掉，台面比 40rem 高，量不出成绩单伸没伸出台面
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
  seeQ();
  check('每一题的题干都在答案卡片之上、题图在顶栏之下（按嵌入模式量的）', coveredAll.length === 0, coveredAll.slice(0, 4));
  document.documentElement.dataset.mode = mode0;
  heightLock = 0; fitHeight();
  return { checks };
});
