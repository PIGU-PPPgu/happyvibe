// 整式除法闯关：北师大版七年级下册 1.4「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着学习目标，教学设计写在课页的「教学设计」里。三关都是从四张卡片里点一张，每张错卡片都说了为什么不对：
//   挑商 台面上一个除法，点出商；三张错卡片各对应一种错法（丢字母、指数加减错、系数错、符号错）
//   找错 台面上是一份算错的过程，点出错在哪里：漏了一项、符号错了、系数算错了、指数算错了
//   速算 口算得出来的除法，点出对的结果
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成
const M = '\u2212';
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

// ---------- 题目 ----------
// ok 是对的那张卡片，bad 里是另三张和错在哪，note 是点对以后（或者答案亮出来以后）的讲解。
// 式子和卡片上的上标写 <sup>，讲解里写上标字符。÷ 后面挨着写的因式连成一个除式，和教材、课页一样；要换顺序就加括号。
// 自测里每一道题都用下面的 poly 真的算一遍。

const D_SIGN = '符号错了', D_MISS = '漏了一项', D_COEF = '系数算错了', D_EXP = '指数算错了';

// 第一关 挑商：给一个除法，点出商
const QUOT = [
  {
    q: 'x<sup>5</sup>y ÷ x<sup>2</sup>',
    ok: 'x<sup>3</sup>y',
    bad: [
      ['x<sup>3</sup>', '只顾着算 x，把 y 丢了。被除式里的 y 没有被约掉，要写进商里。'],
      ['x<sup>7</sup>y', '指数算成了相加。同底数幂相除，指数相减：5 − 2 = 3。'],
      ['x<sup>5</sup>y', 'x 没有除。x⁵ ÷ x² = x³，被除式和商不一样。'],
    ],
    note: 'x⁵y ÷ x² = x³·y = x³y。x 的指数 5 − 2 = 3；y 只在被除式里有，原样写进商里。',
  },
  {
    q: '8m<sup>2</sup>n<sup>2</sup> ÷ 2m<sup>2</sup>n',
    ok: '4n',
    bad: [
      ['4n<sup>2</sup>', 'n 的指数算错了。n² ÷ n = n，指数 2 − 1 = 1。'],
      ['4', '把 n 也约掉了。被除式里 n 的指数是 2，除式里是 1，商里还有一个 n。'],
      ['16n', '系数算成了相乘。系数相除：8 ÷ 2 = 4。'],
    ],
    note: '8m²n² ÷ 2m²n = 4·n²/n = 4n。系数 8 ÷ 2 = 4，m 约完，n 的指数 2 − 1 = 1。',
  },
  {
    q: '−(3/5)x<sup>2</sup>y<sup>3</sup> ÷ 3x<sup>2</sup>y',
    ok: '−(1/5)y<sup>2</sup>',
    bad: [
      ['(1/5)y<sup>2</sup>', '负号丢了。被除式的系数是负的，除以正数 3，商还是负的。'],
      ['−(3/5)y<sup>2</sup>', '系数没有除。−(3/5) ÷ 3 = −(1/5)。'],
      ['−(1/5)y<sup>4</sup>', '指数算成了相加。y 的指数 3 − 1 = 2。'],
    ],
    note: '−(3/5)x²y³ ÷ 3x²y = −(1/5)y²。系数 −(3/5) ÷ 3 = −(1/5)，x 的指数 2 − 2 = 0，y 的指数 3 − 1 = 2。',
  },
  {
    q: '10a<sup>4</sup>b<sup>3</sup>c<sup>2</sup> ÷ 5a<sup>3</sup>bc',
    ok: '2ab<sup>2</sup>c',
    bad: [
      ['2ab<sup>3</sup>c', 'b 的指数算错了。3 − 1 = 2，不是 3。'],
      ['2ab<sup>2</sup>', 'c 丢了。被除式里 c 的指数是 2，除式里是 1，商里还有一个 c。'],
      ['(1/2)ab<sup>2</sup>c', '系数算反了。10 ÷ 5 = 2，不是 5 ÷ 10。'],
    ],
    note: '10a⁴b³c² ÷ 5a³bc = 2ab²c。系数 10 ÷ 5 = 2，指数 4 − 3 = 1、3 − 1 = 2、2 − 1 = 1。',
  },
  {
    q: 'a<sup>4</sup>b<sup>2</sup>c ÷ 3a<sup>2</sup>b',
    ok: '(1/3)a<sup>2</sup>bc',
    bad: [
      ['3a<sup>2</sup>bc', '系数算反了。被除式的系数是 1，1 ÷ 3 = 1/3。'],
      ['a<sup>2</sup>bc', '系数 1 ÷ 3 = 1/3，不能不写。'],
      ['(1/3)a<sup>2</sup>b<sup>2</sup>c', 'b 的指数算错了。2 − 1 = 1，商里是 b。'],
    ],
    note: 'a⁴b²c ÷ 3a²b = (1/3)a²bc。系数 1 ÷ 3 = 1/3；c 只在被除式里有，原样写进商里。',
  },
  {
    q: '(2a+b)<sup>4</sup> ÷ (2a+b)<sup>2</sup>',
    ok: '(2a+b)<sup>2</sup>',
    bad: [
      ['2a+b', '指数算错了。4 − 2 = 2，商里还有平方。'],
      ['(2a+b)<sup>6</sup>', '指数算成了相加。同底数幂相除，指数相减。'],
      ['(2a+b)<sup>8</sup>', '指数算成了相乘。4 − 2 = 2 才是商的指数。'],
    ],
    note: '(2a+b)⁴ ÷ (2a+b)² = (2a+b)²。把 2a+b 看成一个整体，指数相减：4 − 2 = 2。',
  },
  {
    q: '3m<sup>2</sup>n<sup>3</sup> ÷ (mn)<sup>2</sup>',
    ok: '3n',
    bad: [
      ['3mn', '(mn)² 是 m²n²。m 约完了，n 的指数 3 − 2 = 1。'],
      ['3m<sup>4</sup>n<sup>5</sup>', '指数算成了相加。商里字母的指数是相减得到的。'],
      ['3', 'n 还剩一个，不能丢。n³ ÷ n² = n。'],
    ],
    note: '3m²n³ ÷ (mn)² = 3m²n³ ÷ m²n² = 3n。先算 (mn)² = m²n²，再除。',
  },
  {
    q: '(1/48)x<sup>3</sup>y<sup>2</sup> ÷ (1/16)x<sup>2</sup>y',
    ok: '(1/3)xy',
    bad: [
      ['(1/3)x<sup>5</sup>y<sup>3</sup>', '指数算成了相加。3 − 2 = 1、2 − 1 = 1。'],
      ['3xy', '系数算反了。(1/48) ÷ (1/16) = (1/48)×16 = 1/3。'],
      ['(1/64)xy', '系数算成了相乘。除以一个分数是乘它的倒数：(1/48)×16 = 1/3。'],
    ],
    note: '(1/48)x³y² ÷ (1/16)x²y = (1/48)×16·xy = (1/3)xy。',
  },
  {
    q: '−12a<sup>3</sup>b<sup>2</sup> ÷ 4a<sup>2</sup>b',
    ok: '−3ab',
    bad: [
      ['3ab', '负号丢了。−12 ÷ 4 = −3。'],
      ['−3a<sup>5</sup>b<sup>3</sup>', '指数算成了相加。3 − 2 = 1、2 − 1 = 1。'],
      ['−3a<sup>6</sup>b<sup>2</sup>', '指数算成了相乘。a 的指数是相减：3 − 2 = 1。'],
    ],
    note: '−12a³b² ÷ 4a²b = −3ab。系数 −12 ÷ 4 = −3，指数 3 − 2 = 1、2 − 1 = 1。',
  },
  {
    q: '(2m<sup>2</sup>n)<sup>3</sup> ÷ (4m<sup>3</sup>n<sup>2</sup>)·(−3mn)',
    ok: '−6m<sup>4</sup>n<sup>2</sup>',
    bad: [
      ['6m<sup>4</sup>n<sup>2</sup>', '最后乘的 −3mn 是负的，负号丢了。'],
      ['−2m<sup>3</sup>n', '忘了乘 (−3mn)。先算除法，再乘。'],
      ['−(3/2)m<sup>4</sup>n<sup>2</sup>', '系数算错了。(2m²n)³ = 8m⁶n³，8 ÷ 4 = 2，2×3 = 6。'],
    ],
    note: '(2m²n)³ ÷ (4m³n²)·(−3mn) = 8m⁶n³ ÷ (4m³n²)·(−3mn) = 2m³n·(−3mn) = −6m⁴n²。先乘方，再除，最后乘。',
  },
];

// 第二关 找错：q 是原式，was 是算错的结果，ok 是错在哪，bad 是另外三种和为什么不是它们
const SPOT = [
  {
    q: '(9x<sup>2</sup>y − 6xy<sup>2</sup>) ÷ 3xy',
    was: '3x + 2y',
    ok: D_SIGN,
    bad: [
      [D_MISS, '两项都除了：第一项得 3x，第二项算的是 2y，没有漏。错在第二项的正负号。'],
      [D_COEF, '9 ÷ 3 = 3、6 ÷ 3 = 2，系数是对的。错在第二项的正负号。'],
      [D_EXP, 'x² ÷ x = x、y² ÷ y = y，指数也是对的。错在第二项的正负号。'],
    ],
    note: '(9x²y − 6xy²) ÷ 3xy = 3x − 2y。第二项是 −6xy²，要带着负号一起除，商是 −2y。',
  },
  {
    q: '(xy<sup>3</sup> − 2xy) ÷ xy',
    was: 'y<sup>2</sup>',
    ok: D_MISS,
    bad: [
      [D_SIGN, 'y² 是正的，本来就应该是正的。错在第二项没有除。'],
      [D_COEF, '第一项的系数 1 ÷ 1 = 1，没错。错在第二项没有除。'],
      [D_EXP, 'y³ ÷ y = y²，指数是对的。错在第二项没有除。'],
    ],
    note: '(xy³ − 2xy) ÷ xy = y² − 2。第二项 −2xy ÷ xy = −2，商里的常数项 −2 不能丢。',
  },
  {
    q: '(a<sup>2</sup>b + 3ab) ÷ a',
    was: 'ab + 3',
    ok: D_EXP,
    bad: [
      [D_MISS, '两项都除了，商里也有两项。错在第二项的字母：b 被多约掉了一个。'],
      [D_SIGN, '两项都是正的，没有符号的问题。错在第二项的字母：b 被多约掉了一个。'],
      [D_COEF, '系数 1 和 3 都没有变，是对的。错在第二项的字母：b 被多约掉了一个。'],
    ],
    note: '(a²b + 3ab) ÷ a = ab + 3b。第二项 3ab ÷ a = 3b，b 的指数 1 − 0 = 1，没有被约掉。',
  },
  {
    q: '10a<sup>4</sup>b<sup>3</sup>c<sup>2</sup> ÷ 5a<sup>3</sup>bc',
    was: '5ab<sup>2</sup>c',
    ok: D_COEF,
    bad: [
      [D_SIGN, '被除式和除式都是正的，商也是正的。错在系数：10 ÷ 5 算成了 5。'],
      [D_EXP, 'a 的指数 4 − 3 = 1、b 的 3 − 1 = 2、c 的 2 − 1 = 1，都对。错在系数：10 ÷ 5 算成了 5。'],
      [D_MISS, 'a、b、c 三个字母都在商里。错在系数：10 ÷ 5 算成了 5。'],
    ],
    note: '10a⁴b³c² ÷ 5a³bc = 2ab²c。系数 10 ÷ 5 = 2，不是 5。',
  },
  {
    q: '(3x<sup>2</sup>y − xy<sup>2</sup> + (1/2)xy) ÷ (−(1/2)xy)',
    was: '6x − 2y + 1',
    ok: D_SIGN,
    bad: [
      [D_MISS, '三项都除了，商里也有三项。错在每一项的正负号。'],
      [D_COEF, '3 ÷ (1/2) = 6、1 ÷ (1/2) = 2、(1/2) ÷ (1/2) = 1，系数是对的。错在每一项的正负号。'],
      [D_EXP, 'x² ÷ x = x、y² ÷ y = y，指数是对的。错在每一项的正负号。'],
    ],
    note: '(3x²y − xy² + (1/2)xy) ÷ (−(1/2)xy) = −6x + 2y − 1。除式是负的，每一项除出来的商都要变号。',
  },
  {
    q: '(ma + mb + mc) ÷ m',
    was: 'a + b',
    ok: D_MISS,
    bad: [
      [D_SIGN, '三项都是正的，没有符号的问题。错在第三项没有除。'],
      [D_COEF, '系数都是 1，除以 1 还是 1。错在第三项没有除。'],
      [D_EXP, 'a、b 除以 m 以后字母都没有了，是对的。错在第三项没有除。'],
    ],
    note: '(ma + mb + mc) ÷ m = a + b + c。多项式有几项，商就有几项，第三项 mc ÷ m = c 不能丢。',
  },
  {
    q: '(1/48)x<sup>3</sup>y<sup>2</sup> ÷ (1/16)x<sup>2</sup>y',
    was: '3xy',
    ok: D_COEF,
    bad: [
      [D_SIGN, '被除式和除式都是正的，商也是正的。错在系数：算反了。'],
      [D_EXP, 'x 的指数 3 − 2 = 1、y 的 2 − 1 = 1，都对。错在系数：算反了。'],
      [D_MISS, 'x 和 y 都在商里。错在系数：算反了。'],
    ],
    note: '(1/48)x³y² ÷ (1/16)x²y = (1/3)xy。除以分数是乘它的倒数：(1/48)×16 = 1/3，不是 3。',
  },
];

// 第三关 速算：口算得出来的除法
const SPEED = [
  {
    q: '(12x<sup>3</sup>y<sup>2</sup> − 6x<sup>2</sup>y<sup>3</sup>) ÷ 6x<sup>2</sup>y<sup>2</sup>',
    ok: '2x − y',
    bad: [
      ['2x + y', '第二项是 −6x²y³，带着负号除，商是 −y。'],
      ['2 − y', 'x³ ÷ x² = x，第一项的商是 2x。'],
      ['2x − y<sup>2</sup>', 'y³ ÷ y² = y，指数相减：3 − 2 = 1。'],
    ],
    note: '(12x³y² − 6x²y³) ÷ 6x²y² = 2x − y。每一项分别除：12x³y² ÷ 6x²y² = 2x，−6x²y³ ÷ 6x²y² = −y。',
  },
  {
    q: '(ma + mb + mc) ÷ m',
    ok: 'a + b + c',
    bad: [
      ['a + b', '漏了第三项。mc ÷ m = c，三项都要除。'],
      ['a + b + c + m', 'm ÷ m = 1，m 约完了，不用再加 m。'],
      ['3abc', '三项分别除，不是乘起来。ma ÷ m = a，mb ÷ m = b，mc ÷ m = c。'],
    ],
    note: '(ma + mb + mc) ÷ m = a + b + c。多项式除以单项式，每一项分别除。',
  },
  {
    q: '((x+1)(x+2) − 2) ÷ x',
    ok: 'x + 3',
    bad: [
      ['x + 1', '中间一项漏了。(x+1)(x+2) − 2 = x² + 3x，3x ÷ x = 3。'],
      ['x<sup>2</sup> + 3', 'x² ÷ x = x，指数相减：2 − 1 = 1。'],
      ['x + 5', '常数项已经减掉了。x² + 3x ÷ x，商里没有常数项。'],
    ],
    note: '((x+1)(x+2) − 2) ÷ x = (x² + 3x + 2 − 2) ÷ x = (x² + 3x) ÷ x = x + 3。先整理，再除。',
  },
  {
    q: '(3xy + y) ÷ y',
    ok: '3x + 1',
    bad: [
      ['3x', '常数项丢了。y ÷ y = 1，商里是 3x + 1。'],
      ['3x + y', '第二项 y ÷ y = 1，不是 y。'],
      ['4xy', '两项分别除以 y，不是把系数加起来。'],
    ],
    note: '(3xy + y) ÷ y = 3xy ÷ y + y ÷ y = 3x + 1。',
  },
  {
    q: '−16m<sup>3</sup>n<sup>2</sup> ÷ 8m<sup>2</sup>n<sup>2</sup>',
    ok: '−2m',
    bad: [
      ['2m', '负号丢了。−16 ÷ 8 = −2。'],
      ['−2mn', 'n² ÷ n² = 1，n 约完了。'],
      ['−2m<sup>5</sup>n<sup>4</sup>', '指数算成了相加。3 − 2 = 1、2 − 2 = 0。'],
    ],
    note: '−16m³n² ÷ 8m²n² = −2m。系数 −16 ÷ 8 = −2，m 的指数 3 − 2 = 1，n 约完。',
  },
];

// eq：台面上的式子后面加不加「= ？」；text：卡片上是字不是式子，字小一点
const ROUNDS = [
  { name: '挑商', blurb: '给一个除法，从四张卡片里点出商', ask: '商是哪一个？', eq: true, items: [] },
  { name: '找错', blurb: '看一份算错的过程，点出错在哪里', ask: '错在哪里？', text: true, raw: SPOT.map((it) => ({ ...it, answer: it.ok, title: `${it.q} = ${it.was}` })), items: [] },
  { name: '速算', blurb: '口算得出来的除法，从四张卡片里点出对的结果', ask: '算一算，是哪一个？', eq: true, items: [] },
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
      const opts = shuffle([{ html: it.ok, why: '' }, ...it.bad.map(([html, why]) => ({ html, why }))]);
      return { ...it, opts, ok: opts.findIndex((o) => !o.why) };
    });
  ROUNDS[0].items = withOpts(QUOT);
  ROUNDS[1].items = withOpts(ROUNDS[1].raw);
  ROUNDS[2].items = withOpts(SPEED);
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
/** 括号里面的空格换成不断开的：窄屏上式子要换行，只在括号外面断，加号减号不会孤零零留在行尾。
 *  括号外面的加、减、乘、除号也跟着后面的项走：断在符号前面，符号不吊在行尾（2026-12-27 手机宽上看到「…c² ÷」断在除号后面） */
const tight = (html) => {
  let d = 0;
  return [...html].map((ch, i, a) => {
    if (ch === '(') d++;
    else if (ch === ')') d--;
    if (ch !== ' ') return ch;
    return d > 0 || '+−·÷'.includes(a[i - 1] || '') ? '&nbsp;' : ch;
  }).join('');
};
/** 台面上是算式（找错那一关还带着算错的结果），下面是一排四张卡片 */
function renderPick() {
  const it = cur(), r = ROUNDS[G.round];
  board.innerHTML = `<div class="gq-exp">${tight(it.q)}${it.was ? `<span class="gq-was">算成了 ${it.was}</span>` : ''}${r.eq ? ' <span class="gq-eq">= ?</span>' : ''}</div>`;
  actionsEl.innerHTML = `<div class="gq-choices${r.text ? ' is-text' : ''}">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${o.html}</span></button>`).join('')}</div>`;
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
    <h1>整式除法闯关</h1>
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
  else if (name === 'tick') beep(520, 0, 0.05, 'square', 0.03);
}

// ---------- 启动 ----------

watchTheme(() => {});
applyTheme(readTheme());
showStart();

// ---------- 自测里核对题目用的小工具：把式子算成多项式 ----------

/** 把式子算成若干个单项式 [{ c: [分子, 分母], v: { 字母: 指数 } }]。认得加减乘、括号、分数系数，指数写成 <sup> 或上标 */
function poly(html) {
  const up = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const s = html
    .replace(/<sup>(\d+)<\/sup>/g, '^$1')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => up.indexOf(c)).join('')}`)
    .replace(/−/g, '-')
    .replace(/[·×]/g, '*')
    .replace(/÷/g, '/')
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
  // 一个单项式的倒数：分子分母颠倒，字母的指数变成负的。除式不止一项的这里不算
  const recip = (a) => {
    if (a.length !== 1) throw new Error(`除式不止一项：${html}`);
    const t = a[0];
    const c = t.c[0] < 0 ? [-t.c[1], -t.c[0]] : [t.c[1], t.c[0]];
    const v = {};
    for (const [k, e] of Object.entries(t.v)) if (e) v[k] = -e;
    return [{ c, v }];
  };
  const mul = (a, b) => {
    const out = [];
    for (const x of a)
      for (const y of b) {
        const v = { ...x.v };
        for (const [k, e] of Object.entries(y.v)) {
          v[k] = (v[k] || 0) + e;
          if (!v[k]) delete v[k]; // 指数减到 0 的字母不再写
        }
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
  // 一串挨着写的因式（2ab、(1/2)ab、(mn)²）：到乘号、加减号、右括号或者读完为止
  const product = () => {
    let r = factor();
    while (i < s.length && /[a-z0-9(]/.test(s[i])) r = mul(r, factor());
    return r;
  };
  // 一个乘积项：因式之间可以写乘号，也可以不写。除号后面挨着写的因式连成一个除式（8a⁴b³c÷2a²b³ 是 (8a⁴b³c)÷(2a²b³)）；
  // 写成 · 或 × 的乘法会把除式截断：8a⁴b³c÷2a²b³·(…) 是先除、再乘
  const term = () => {
    let r = factor();
    // 读到头就停：不能拿 undefined 去配正则（它会被当成 "undefined"，里面有字母）
    while (i < s.length && (s[i] === '*' || s[i] === '/' || /[a-z0-9(]/.test(s[i]))) {
      if (s[i] === '/') {
        i++;
        r = mul(r, recip(product()));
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

// ---------- 截图摆位 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, QUOT, SPOT, SPEED, cur, startGame, go, pick, askRestart,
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
      Object.assign(G, { score: 1840, rs: [880, 580, 380] });
      G.log = [{ title: QUOT[0].q, note: QUOT[0].note }, { title: ROUNDS[1].items[0].title, note: SPOT[0].note }, { title: SPEED[1].q, note: SPEED[1].note }];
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
  const wrongs = () => cur().opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
  // 上标要贴着前面的字：按钮是一排格子时，字和上标被拆成两格，中间会空出一截
  const supApart = () =>
    [...gq.querySelectorAll('button sup, .gq-exp sup')]
      .filter((s) => {
        const tn = s.previousSibling;
        if (!tn || tn.nodeType !== 3 || !tn.textContent.trim()) return false;
        const rg = document.createRange();
        rg.setStart(tn, tn.textContent.length - 1);
        rg.setEnd(tn, tn.textContent.length);
        return s.getBoundingClientRect().left - rg.getBoundingClientRect().right > 2;
      })
      .map((s) => s.parentElement.textContent.slice(0, 12));
  const plain = (html) => html.replace(/<[^>]+>/g, '');
  const cardsOf = (it) => [it.ok, ...it.bad.map((x) => x[0])];

  // ---------- 题目本身：把每一道题真的算一遍 ----------
  // 讲解里第一个句号前面是用等号连起来的一串，每一步都要和原式相等
  const chainOk = (it) => {
    const want = poly(it.q);
    const steps = it.note.split('。')[0].split('=').map((x) => x.replace(/，.*$/, '').trim());
    return steps.length >= 2 && steps.every((x) => same(poly(x), want));
  };
  // 同底数幂相除、底数是多项式的（(2a+b)⁴ ÷ (2a+b)²）：poly 不会除多项式，按结构核对——底数相同，指数相减
  const sameBase = (q) => q.match(/^(.*)<sup>(\d)<\/sup> ÷ \1<sup>(\d)<\/sup>$/);
  let bad = [];
  QUOT.forEach((it, k) => {
    try {
      const sb = sameBase(it.q);
      if (sb) {
        const last = plain(it.note.split('。')[0].split('=').pop().trim());
        // 讲解里写的是上标字符，卡片上写的是 <sup>，统一成数字再比
        const digits = (h) => h.replace(/<sup>(\d+)<\/sup>/g, '$1').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c));
        if (it.ok !== `${sb[1]}<sup>${Number(sb[2]) - Number(sb[3])}</sup>` || digits(last) !== digits(it.ok)) bad.push(`第 ${k + 1} 题的商不是底数不变、指数相减`);
      } else if (!same(poly(it.ok), poly(it.q))) bad.push(`第 ${k + 1} 题的商不对`);
      for (const [html] of it.bad) if (!sb && same(poly(html), poly(it.q))) bad.push(`第 ${k + 1} 题的错卡片 ${plain(html)} 其实是对的`);
      if (new Set(cardsOf(it)).size !== 4 || it.bad.length !== 3) bad.push(`第 ${k + 1} 题的卡片有重复或者不是四张`);
      if (it.bad.some((x) => x[1].length < 8) || !it.note) bad.push(`第 ${k + 1} 题没写清为什么`);
      if (!sb && !chainOk(it)) bad.push(`第 ${k + 1} 题的讲解算不通`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第一关十道题：商真的算对了，三张错卡片都是错的、各不相同，讲解里的每一步都算得通', QUOT.length === 10 && !bad.length, bad.join('；'));
  bad = [];
  const DS = [D_SIGN, D_MISS, D_COEF, D_EXP];
  SPOT.forEach((it, k) => {
    try {
      if (same(poly(it.was), poly(it.q))) bad.push(`第 ${k + 1} 题「算成了」的结果其实是对的`);
      if (!DS.includes(it.ok)) bad.push(`第 ${k + 1} 题的答案不是四种错之一`);
      if (it.bad.map((x) => x[0]).sort().join() !== DS.filter((x) => x !== it.ok).sort().join()) bad.push(`第 ${k + 1} 题的错卡片不是另外三种错`);
      if (it.bad.some((x) => x[1].length < 8) || !it.note) bad.push(`第 ${k + 1} 题没写清为什么不是别的错`);
      if (!chainOk(it)) bad.push(`第 ${k + 1} 题的讲解算不通`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第二关七道题：算成的结果真的错了，答案是四种错之一，错卡片是另外三种，讲解算得通', SPOT.length === 7 && !bad.length, bad.join('；'));
  bad = [];
  SPEED.forEach((it, k) => {
    try {
      if (!same(poly(it.ok), poly(it.q))) bad.push(`第 ${k + 1} 题的答案不对`);
      for (const [html] of it.bad) if (same(poly(html), poly(it.q))) bad.push(`第 ${k + 1} 题的错卡片 ${plain(html)} 其实是对的`);
      if (new Set(cardsOf(it)).size !== 4) bad.push(`第 ${k + 1} 题的卡片有重复`);
      if (it.bad.some((x) => x[1].length < 8) || !chainOk(it)) bad.push(`第 ${k + 1} 题没写清为什么、或者讲解算不通`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第三关五道题：答案真的算对了，三张错卡片都是错的、各不相同，讲解里的每一步都算得通', SPEED.length === 5 && !bad.length, bad.join('；'));
  // 读式子的规矩本身：÷ 后面挨着写的因式连成除式，写成 · 的乘法把除式截断
  check('读式子的规矩：8a⁴b³c÷2a²b³ 是先除；8a⁴b³c÷2a²b³·(−3a) 是除完再乘', same(poly('8a⁴b³c÷2a²b³'), poly('(8a⁴b³c)÷(2a²b³)')) && same(poly('8a⁴b³c÷2a²b³·(−3a)'), poly('(8a⁴b³c÷2a²b³)·(−3a)')) && !same(poly('8a⁴b³c÷2a²b³·(−3a)'), poly('8a⁴b³c÷(2a²b³·(−3a))')));

  // ---------- 二十二道题挨个量一遍 ----------
  // 字没伸出按钮、卡片没超出一行、下头没有挤出台面。除了现在的窗口，再按课页里嵌进来的大小量一遍（宽 720、根字号 15 像素、高 40rem）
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
        const row = actionsEl.querySelector('.gq-choices');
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
  check('式子里括号外面的除号跟着后面的因式走：窄屏折行时断在除号前面，符号不吊在行尾', /÷&nbsp;/.test(board.querySelector('.gq-exp')?.innerHTML || ''), (board.querySelector('.gq-exp')?.innerHTML || '').slice(0, 70));
  check('一开局是第一关第一题，台面上是除法加「= ？」，下面四张卡片', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-exp') && board.querySelector('.gq-eq') && !board.querySelector('.gq-was') && askEl.textContent === '商是哪一个？' && board.getAttribute('aria-hidden') === 'true', askEl.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张和原式相等', new Set(it.opts.map((o) => o.html)).size === 4 && same(poly(it.opts[it.ok].html), poly(it.q)), it.opts.map((o) => o.html).join(' '));
  check('真实指针：卡片没有被别的东西盖住', liveButtons().filter((b) => b.classList.contains('gq-opt')).every((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.gq-opt') === b; }));
  const wrong1 = wrongs()[0];
  pick(wrong1);
  check('点错一张：记一次错，说出为什么不对，卡片留下记号', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong1].why && actionsEl.querySelector(`[data-opt="${wrong1}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分，换下一题', G.score === 60 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'), text());
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  for (let i = 2; i < QUOT.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是原式和算错的结果，不加「= 」，下面四张卡片是四种错', G.round === 1 && board.querySelector('.gq-was')?.textContent === `算成了 ${plain(it.was)}` && !board.querySelector('.gq-eq') && actionsEl.querySelectorAll('.gq-opt').length === 4 && actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '错在哪里？', board.textContent);
  check('四种错各不相同，对的那种是这道题的错', new Set(it.opts.map((o) => o.html)).size === 4 && it.opts[it.ok].html === it.answer, it.opts.map((o) => o.html).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说不是这种错的道理', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong2].why, text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 940 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 960 && G.idx === 2, String(G.score));
  for (let i = 2; i < SPOT.length; i++) { seeQ(); pick(cur().ok); }
  check('第二关走完：1460 分，出过关心', G.score === 1460 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上是除法加「= ？」，下面四张卡片是式子', G.round === 2 && board.querySelector('.gq-eq') && !board.querySelector('.gq-was') && actionsEl.querySelectorAll('.gq-opt').length === 4 && !actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '算一算，是哪一个？', it.opts.map((o) => o.html).join(' '));
  const wrongA = wrongs()[0];
  minH = Math.min(minH, buttonHeights());
  pick(wrongA);
  check('点错一张：记一次错，说出错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && actionsEl.querySelector(`[data-opt="${wrongA}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分', G.score === 1520 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 1540 && G.idx === 2, String(G.score));
  for (let i = 2; i < SPEED.length; i++) { seeQ(); pick(cur().ok); }
  check('第三关走完：1840 分，出成绩单', G.score === 1840 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1840') && cardEl.textContent.includes('/ 2200') && G.rs.join() === '880,580,380', G.rs.join());
  // 第一关第 1、3 题，第二关第 1、2 题，第三关第 1、2 题都错过
  check('答错过的 6 道题都记在成绩单上，找错的那两道连算错的结果一起记', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === `${SPOT[0].q} = ${SPOT[0].was}`, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? `${SPOT[i % 7].q} = ${SPOT[i % 7].was}` : QUOT[i % 10].q, note: i % 2 ? SPOT[i % 7].note : QUOT[i % 10].note }));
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
