// 整式乘法闯关：北师大版七年级下册 1.2「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着学习目标，教学设计写在课页的「教学设计」里：
//   挑结果 台面上一个单项式乘单项式的算式，从四张卡片里点出算对的；每张错卡片对应一种错法
//   补全式 展开以后缺两项，从卡片里点出缺的项填进空里，填完按「就是它」
//   选面积 给一个长方形，点出它的面积；反过来，给一个展开式，点出它是哪一个长方形
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时等待都立即完成
const M = '\u2212';
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;
/** b 的 e 次幂；指数是 1 时不写指数 */
const p = (b, e) => (e === 1 ? b : `${b}<sup>${e}</sup>`);

// ---------- 题目 ----------

// 第一关 挑结果：ok 是算对的结果，bad 里每张错卡片对应一种错法，点错了就说出错在哪
const PICK = [
  {
    q: `2${p('a', 2)} · 3${p('a', 3)}`,
    ok: `6${p('a', 5)}`,
    bad: [
      [`6${p('a', 6)}`, `指数相乘了。${p('a', 2)} · ${p('a', 3)} 是同底数幂相乘，指数相加：2 + 3 = 5。指数相乘是幂的乘方。`],
      [`5${p('a', 5)}`, '系数相加了。系数要相乘：2×3 = 6，不是 2+3。'],
      ['6a', `指数丢了。${p('a', 2)} · ${p('a', 3)} 里有 5 个 a 相乘，结果是 ${p('a', 5)}。`],
    ],
    note: `2${p('a', 2)} · 3${p('a', 3)} = (2×3)·(${p('a', 2)}·${p('a', 3)}) = 6${p('a', 5)}。系数相乘，同一个字母的指数相加。`,
  },
  {
    q: `3${p('x', 2)}y · (${M}2x${p('z', 2)})`,
    ok: `${M}6${p('x', 3)}y${p('z', 2)}`,
    bad: [
      [`6${p('x', 3)}y${p('z', 2)}`, '负号丢了。系数里有一个负号，积是负的。'],
      [`${M}6${p('x', 3)}${p('z', 2)}`, 'y 丢了。y 只在第一个单项式里出现，要连同指数照抄到结果里。'],
      [`${M}6${p('x', 2)}y${p('z', 2)}`, `x 的指数没有相加。${p('x', 2)} · x 是 3 个 x 相乘，得 ${p('x', 3)}。`],
    ],
    note: `3${p('x', 2)}y · (${M}2x${p('z', 2)}) = [3×(${M}2)]·(${p('x', 2)}·x)·y·${p('z', 2)} = ${M}6${p('x', 3)}y${p('z', 2)}。y 和 ${p('z', 2)} 照抄。`,
  },
  {
    q: `(${M}2${p('a', 2)}${p('b', 3)}) · (${M}3a)`,
    ok: `6${p('a', 3)}${p('b', 3)}`,
    bad: [
      [`${M}6${p('a', 3)}${p('b', 3)}`, '两个负号，积是正的。(−2)×(−3) = 6。'],
      [`6${p('a', 3)}b`, `${p('b', 3)} 的指数丢了。${p('b', 3)} 没有同伴，连同指数照抄。`],
      [`${M}5${p('a', 3)}${p('b', 3)}`, '系数相加了。系数要相乘：(−2)×(−3) = 6。'],
    ],
    note: `(${M}2${p('a', 2)}${p('b', 3)}) · (${M}3a) = [(${M}2)×(${M}3)]·(${p('a', 2)}·a)·${p('b', 3)} = 6${p('a', 3)}${p('b', 3)}。先定符号，再乘系数，最后加指数。`,
  },
  {
    q: `(${M}2ab) · (1/2)${p('a', 2)}c`,
    ok: `${M}${p('a', 3)}bc`,
    bad: [
      [`${p('a', 3)}bc`, '系数里有一个负号，积是负的。'],
      [`${M}${p('a', 2)}bc`, `指数没有相加。a · ${p('a', 2)} 是 3 个 a 相乘，得 ${p('a', 3)}。`],
      [`${M}4${p('a', 3)}bc`, '分数系数也要相乘：(−2)×(1/2) = −1，不是 −2÷(1/2)。'],
    ],
    note: `(${M}2ab) · (1/2)${p('a', 2)}c = [(${M}2)×(1/2)]·(a·${p('a', 2)})·b·c = ${M}${p('a', 3)}bc。系数是 −1，结果里只写负号。`,
  },
  {
    q: `3${p('a', 2)}b · (${M}4a${p('b', 2)})`,
    ok: `${M}12${p('a', 3)}${p('b', 3)}`,
    bad: [
      [`12${p('a', 3)}${p('b', 3)}`, '负号丢了。系数里有一个负号，积是负的。'],
      [`${M}12${p('a', 2)}${p('b', 2)}`, '指数没有相加。a²·a = a³，b·b² = b³。'],
      [`${M}7${p('a', 3)}${p('b', 3)}`, '系数相加了。系数要相乘：3×4 = 12。'],
    ],
    note: `3${p('a', 2)}b · (${M}4a${p('b', 2)}) = [3×(${M}4)]·(${p('a', 2)}·a)·(b·${p('b', 2)}) = ${M}12${p('a', 3)}${p('b', 3)}。`,
  },
  {
    q: `3x · (2${p('x', 2)})<sup>2</sup>`,
    ok: `12${p('x', 5)}`,
    bad: [
      [`6${p('x', 5)}`, `2 没有平方。${`(2${p('x', 2)})`}<sup>2</sup> 是积的乘方，每个因式都要平方：得 4${p('x', 4)}。`],
      [`12${p('x', 4)}`, 'x 自己的指数是 1。再做乘法时指数相加：1 + 4 = 5。'],
      [`12${p('x', 6)}`, '最后一步是相乘，指数相加：1 + 4 = 5，不是相乘。'],
    ],
    note: `3x · (2${p('x', 2)})<sup>2</sup> = 3x · 4${p('x', 4)} = 12${p('x', 5)}。式子里有乘方，先算乘方。`,
  },
  {
    q: `7x${p('y', 2)}z · (2xyz)<sup>2</sup>`,
    ok: `28${p('x', 3)}${p('y', 4)}${p('z', 3)}`,
    bad: [
      [`14${p('x', 3)}${p('y', 4)}${p('z', 3)}`, '(2xyz)² 是积的乘方，2 也要平方：得 4x²y²z²。'],
      [`28${p('x', 3)}${p('y', 3)}${p('z', 3)}`, 'y 的指数没有相加：y²·y² = y⁴。'],
      [`28${p('x', 3)}${p('y', 4)}${p('z', 2)}`, 'z 的指数没有相加：z·z² = z³。'],
    ],
    note: `7x${p('y', 2)}z · (2xyz)<sup>2</sup> = 7x${p('y', 2)}z · 4${p('x', 2)}${p('y', 2)}${p('z', 2)} = 28${p('x', 3)}${p('y', 4)}${p('z', 3)}。先算乘方，再把同一个字母的归成一组。`,
  },
  {
    q: `2x${p('y', 2)} · (1/3)xy`,
    ok: `(2/3)${p('x', 2)}${p('y', 3)}`,
    bad: [
      [`(2/3)x${p('y', 3)}`, 'x 的指数没有相加：x·x = x²。'],
      [`(2/3)${p('x', 2)}${p('y', 2)}`, 'y 的指数没有相加：y²·y = y³。'],
      [`(1/3)${p('x', 2)}${p('y', 3)}`, '分数系数也要相乘：2×(1/3) = 2/3，系数 2 不能丢。'],
    ],
    note: `2x${p('y', 2)} · (1/3)xy = [2×(1/3)]·(x·x)·(${p('y', 2)}·y) = (2/3)${p('x', 2)}${p('y', 3)}。系数是分数，也要相乘。`,
  },
  {
    q: '画面长 a 米、宽 (1/2)a 米，面积是',
    ok: `(1/2)${p('a', 2)}`,
    bad: [
      ['(1/2)a', '两个长度相乘，a·a = a²。面积是二次的。'],
      [`(1/4)${p('a', 2)}`, '宽是 (1/2)a，不是 (1/4)a。'],
      [`(3/2)${p('a', 2)}`, '长乘宽是相乘：1×(1/2) = 1/2，不是相加。'],
    ],
    note: `面积 = a · (1/2)a = (1/2)${p('a', 2)}。两个单项式相乘，系数相乘，指数相加。`,
  },
  {
    q: `(${M}a) · 2${p('a', 2)} · (${M}3ab)`,
    ok: `6${p('a', 4)}b`,
    bad: [
      [`${M}6${p('a', 4)}b`, '系数里有两个负号，积是正的。'],
      [`6${p('a', 3)}b`, 'a 一共有 4 个：1 + 2 + 1 = 4。'],
      [`${M}2${p('a', 4)}b`, '系数相加了。三个系数要乘在一起：(−1)×2×(−3) = 6。'],
    ],
    note: `(${M}a) · 2${p('a', 2)} · (${M}3ab) = [(${M}1)×2×(${M}3)]·(a·${p('a', 2)}·a)·b = 6${p('a', 4)}b。三个单项式连乘，系数全部乘在一起。`,
  },
];

// 第二关 补全式：shape 是等号右边，字符串是写好的项和加号，null 是一个空（缺的项）。
// cards 前两张是缺的项（按空的次序），后面的是错卡片和错在哪。括号里有减号的题，减号写在空的外面，空里填正的
const FILL = [
  {
    q: 'a(2b+3a)',
    shape: [null, '+', null],
    cards: [
      ['2ab', ''],
      [`3${p('a', 2)}`, ''],
      ['5ab', '把两个积加成了一项。合并以前，积的项数等于多项式的项数，两块要分开写。'],
      [`6${p('a', 2)}b`, '两个积乘到一起了。a·2b = 2ab，a·3a = 3a²，各算各的。'],
      ['ab', '系数 2 丢了：a·2b = 2ab。'],
      ['2b', 'a 没有乘进去。a 要乘括号里的每一项。'],
    ],
    note: 'a 去乘括号里的每一项：a·2b = 2ab，a·3a = 3a²。多项式有 2 项，积有 2 项。',
  },
  {
    q: `${M}6x(x${M}3y)`,
    shape: [null, '+', null],
    cards: [
      [`${M}6${p('x', 2)}`, ''],
      ['18xy', ''],
      [`${M}18xy`, '第二项前面是减号，带着负号去乘：(−6x)·(−3y)。负负得正，这一项是正的。'],
      [`6${p('x', 2)}`, '第一项 (−6x)·x = −6x²，是负的。'],
      ['3y', '第二项也要用 −6x 去乘，不能照抄。'],
    ],
    note: '(−6x)·x = −6x²，(−6x)·(−3y) = +18xy。每一项都带着符号去乘。',
  },
  {
    q: `5x(2${p('x', 2)}${M}3x+4)`,
    shape: [`10${p('x', 3)}`, M, null, '+', null],
    cards: [
      [`15${p('x', 2)}`, ''],
      ['20x', ''],
      [`${M}15${p('x', 2)}`, '减号已经写在外面了。5x·(−3x) = −15x²，空里填 15x²。'],
      ['4', '常数项 4 也要乘 5x，得 20x。'],
      ['9x', '最后一项是相乘：5x·4 = 20x，不是 5x + 4。'],
    ],
    note: '三项都乘到：5x·2x² = 10x³，5x·(−3x) = −15x²，5x·4 = 20x。多项式有 3 项，积有 3 项。',
  },
  {
    q: '(x+3)(x+4)',
    shape: [p('x', 2), '+', null, '+', null, '+', '12'],
    cards: [
      ['4x', ''],
      ['3x', ''],
      ['7x', '合并以前有四项。x·4 = 4x，3·x = 3x，先分开写，最后再合并。'],
      ['12x', '每一项要和另一个多项式的每一项相乘：x·4 = 4x，3·x = 3x。'],
      ['x', '3·x = 3x，系数 3 不能丢。'],
    ],
    note: 'x·x = x²，x·4 = 4x，3·x = 3x，3·4 = 12。4x 和 3x 是同类项，最后合并成 x²+7x+12。',
  },
  {
    q: '(a+3b)(2b+3a)',
    shape: ['2ab', '+', null, '+', null, '+', '9ab'],
    cards: [
      [`3${p('a', 2)}`, ''],
      [`6${p('b', 2)}`, ''],
      [`9${p('a', 2)}`, 'a·3a = 3a²，系数是 1×3 = 3。'],
      ['6ab', '3b·2b = 6b²：两个 b 相乘得 b²。'],
      ['3a', 'a·3a = 3a²：a·a 是两个 a 相乘。'],
    ],
    note: '四项正好是 A、B、C、D 四个区域的面积：2ab、3a²、6b²、9ab。2ab 和 9ab 是同类项，合并成 11ab。',
  },
  {
    q: `(a${M}2x)(b${M}2x)`,
    shape: ['ab', M, null, M, null, '+', `4${p('x', 2)}`],
    cards: [
      ['2ax', ''],
      ['2bx', ''],
      [`${M}2ax`, '减号已经写在外面了。a·2x = 2ax，空里填 2ax。'],
      ['4ax', 'a·2x = 2ax，不是 4ax。'],
      ['2x', 'a 也要乘进去：a·2x = 2ax。'],
    ],
    note: 'a·b = ab，a·(−2x) = −2ax，(−2x)·b = −2bx，(−2x)·(−2x) = 4x²。四个角每个被减了两次，加回来一次。',
  },
  {
    q: `((2/3)a${p('b', 2)}${M}2ab) · (1/2)ab`,
    shape: [null, M, null],
    cards: [
      [`(1/3)${p('a', 2)}${p('b', 3)}`, ''],
      [`${p('a', 2)}${p('b', 2)}`, ''],
      [`(2/3)${p('a', 2)}${p('b', 3)}`, '分数系数也要相乘：(2/3)×(1/2) = 1/3。'],
      [`${p('a', 2)}${p('b', 3)}`, '系数 (2/3)×(1/2) = 1/3，不能丢。'],
      [`2${p('a', 2)}${p('b', 2)}`, '减号写在外面。−2ab·(1/2)ab = −a²b²，空里填 a²b²。'],
    ],
    note: '(2/3)ab²·(1/2)ab = (1/3)a²b³，(−2ab)·(1/2)ab = −a²b²。单项式写在括号后面，也一样用分配律。',
  },
];

// 第三关 选面积：kind 是 rect 时，台面上是一个长方形（top 是上边的各段，left 是左边的各段），从四个式子里点出面积；
// kind 是 expr 时，台面上是一个展开式，从四张小图里点出它是哪一个长方形。opts 的第一个是对的那一个；
// expr 的小图 fig 是 [上边的各段, 左边的各段]
// names 写在分出来的每一块里；shade 是问的那一块（上边、左边各取第几段），图上涂深，不写就是整个长方形
const AREA = [
  {
    kind: 'rect',
    top: ['a', 'b'],
    left: ['m', 'n'],
    title: '长 a+b、宽 m+n 的长方形',
    opts: [
      ['am+an+bm+bn', ''],
      ['am+bn', '只把对应的项相乘，漏了 a·n 和 b·m。每一项要和另一个多项式的每一项相乘。'],
      ['am+an+bm', '漏了 b·n 这一块。合并以前有四项，一项都不能少。'],
      ['ab+mn', '不是把两个多项式分别乘起来再加。每一项要和另一个多项式的每一项相乘。'],
    ],
    note: '(a+b)(m+n) = am+an+bm+bn。四块的面积加起来，就是整个长方形的面积。',
  },
  {
    kind: 'rect',
    top: ['2b', '3a'],
    left: ['a', '3b'],
    title: '整个操场：长 2b+3a、宽 a+3b',
    names: ['A', 'B', 'C', 'D'], // 四个区域的名，和课页里的图一样
    opts: [
      [`2ab+3${p('a', 2)}+6${p('b', 2)}+9ab`, ''],
      [`2ab+3${p('a', 2)}+6${p('b', 2)}`, '漏了 D 区：3b·3a = 9ab。合并以前有四项。'],
      [`ab+3${p('a', 2)}+6${p('b', 2)}+9ab`, 'A 区 a·2b = 2ab，系数 2 丢了。'],
      [`2ab+3a+6${p('b', 2)}+9ab`, 'B 区 a·3a = 3a²：a·a 是两个 a 相乘。'],
    ],
    note: '(a+3b)(2b+3a) = 2ab+3a²+6b²+9ab。四项正好是 A、B、C、D 四个区域的面积。',
  },
  {
    kind: 'rect',
    top: ['x', `a${M}2x`, 'x'],
    left: ['x', `b${M}2x`, 'x'],
    w: [0.6, 3.6, 0.6],
    h: [0.6, 2.4, 0.6],
    title: '四周留边的风景画：长 a、宽 b，四周各留 x',
    ask: '画框里面风景画的面积是哪一个？',
    cap: '画框长 a、宽 b，四周留边都是 x',
    shade: [1, 1], // 问的是中间那一块：上边、左边各取第几段
    opts: [
      [`ab${M}2ax${M}2bx+4${p('x', 2)}`, ''],
      [`ab${M}2ax${M}2bx`, '漏了 (−2x)·(−2x) = 4x²。四个角每个被减了两次，要加回来一次。'],
      [`ab${M}2ax${M}2bx${M}4${p('x', 2)}`, '(−2x)·(−2x) 负负得正，这一项是 +4x²。'],
      [`ab${M}2ax${M}2bx+2${p('x', 2)}`, '四个角每个是 x²，一共 4x²。'],
    ],
    note: '(a−2x)(b−2x) = ab−2ax−2bx+4x²。上下两条、左右两条去掉了，四个角加回来。',
  },
  {
    kind: 'expr',
    text: `${p('x', 2)}+3x${M}10`,
    title: 'x²+3x−10',
    opts: [
      [[['x+5'], ['x−2']], ''],
      [[['x+5'], ['x+2']], '(x+5)(x+2) = x²+7x+10，中间一项的符号不对。'],
      [[['x−5'], ['x−2']], '(x−5)(x−2) = x²−7x+10，中间一项是 −7x。'],
      [[['x+3'], ['x−10']], '(x+3)(x−10) = x²−7x−30，后两项都对不上。'],
    ],
    note: '(x+5)(x−2) = x²−2x+5x−10 = x²+3x−10。',
  },
  {
    kind: 'expr',
    text: `3${p('x', 2)}+5xy${M}2${p('y', 2)}`,
    title: '3x²+5xy−2y²',
    opts: [
      [[['x+2y'], ['3x−y']], ''],
      [[['x+2y'], ['3x+y']], '(x+2y)(3x+y) = 3x²+7xy+2y²，三项的符号都不对。'],
      [[['x−2y'], ['3x−y']], '(x−2y)(3x−y) = 3x²−7xy+2y²，中间一项是 −7xy。'],
      [[['x+2y'], ['3x−2y']], '(x+2y)(3x−2y) = 3x²+4xy−4y²，后两项都对不上。'],
    ],
    note: '(x+2y)(3x−y) = 3x²−xy+6xy−2y² = 3x²+5xy−2y²。',
  },
];

const ROUNDS = [
  { name: '挑结果', blurb: '单项式乘单项式，从四张卡片里点出算对的结果', items: [] },
  { name: '补全式', blurb: '展开以后缺两项，从卡片里点出缺的项填进空里', items: FILL },
  { name: '选面积', blurb: '看长方形点出面积，看展开式点出长方形', items: AREA },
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
/** 这一题里学生的操作：补全式的每个空里放着第几张卡片、点过的错卡片 */
const S = { slots: [null, null], tried: new Set() };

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
  // 卡片每局换位置：挑结果和选面积的是四个选项，补全式的是一排卡片
  ROUNDS[0].items = PICK.map((it) => {
    const opts = shuffle([{ html: it.ok, why: '' }, ...it.bad.map(([html, why]) => ({ html, why }))]);
    return { ...it, opts, ok: opts.findIndex((o) => !o.why) };
  });
  ROUNDS[1].items = FILL.map((it) => {
    const cards = shuffle(it.cards.map(([html, why], i) => ({ html, why, slot: i < 2 ? i : -1 }))); // slot：对的是第几个空，−1 是错卡片
    const want = [0, 1].map((k) => cards.findIndex((c) => c.slot === k));
    return { ...it, cards, want, title: `${it.q} = ${shapeHtml(it, (k) => cards[want[k]].html)}` }; // 成绩单上留着上标
  });
  ROUNDS[2].items = AREA.map((it) => {
    const opts = shuffle(it.opts.map(([fig, why]) => ({ fig, why, ok: !why })));
    return { ...it, opts, ok: opts.findIndex((o) => o.ok) };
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
  S.slots = [null, null];
  S.tried.clear();
  askEl.textContent =
    G.round === 0 ? '哪一个算对了？' : G.round === 1 ? '把缺的项填进空里' : cur().ask || (cur().kind === 'rect' ? '这个长方形的面积是哪一个？' : '它是哪一个长方形的面积？');
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  // 补全式的空是按钮，台面要能点；别的时候台面只是看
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
/** 四选一的两关（挑结果、选面积）：台面和四张卡片 */
function renderPick() {
  const it = cur();
  if (G.round === 0) board.innerHTML = `<div class="gq-exp">${it.q} <span class="gq-eq">= ?</span></div>`;
  else if (it.kind === 'rect') board.innerHTML = rectSVG(it.top, it.left, it.w, it.h, it.names, it.shade) + (it.cap ? `<p class="gq-cap">${it.cap}</p>` : '');
  else board.innerHTML = `<div class="gq-exp">${it.text}</div>`;
  const face = (o) => (G.round === 2 && it.kind === 'expr' ? rectSVG(o.fig[0], o.fig[1], null, null, null, null, true) : o.html || o.fig);
  const cls = G.round === 2 && it.kind === 'expr' ? ' gq-fcard' : '';
  actionsEl.innerHTML = `<div class="gq-choices">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt${cls}" data-opt="${i}"><span>${face(o)}</span></button>`).join('')}</div>`;
  for (const i of S.tried) actionsEl.querySelector(`[data-opt="${i}"]`)?.classList.add('is-bad');
  if (G.reveal) actionsEl.querySelector(`[data-opt="${it.ok}"]`)?.classList.add('is-reveal');
  fitChoices();
  actionsEl.querySelectorAll('svg.gq-fig').forEach(fitFigure);
  fitHeight();
}
/** 图插进页面以后，按实际写出来的字校准范围：边长伸到哪儿，图就从哪儿开始，字不会被卡片裁掉 */
function fitFigure(svg) {
  const vb = svg.viewBox.baseVal;
  let x0 = vb.x, y0 = vb.y, x1 = vb.x + vb.width, y1 = vb.y + vb.height;
  for (const t of svg.querySelectorAll('text')) {
    const b = t.getBBox();
    x0 = Math.min(x0, b.x - 2);
    y0 = Math.min(y0, b.y - 2);
    x1 = Math.max(x1, b.x + b.width + 2);
    y1 = Math.max(y1, b.y + b.height + 2);
  }
  if (x0 !== vb.x || y0 !== vb.y || x1 !== vb.x + vb.width || y1 !== vb.y + vb.height) svg.setAttribute('viewBox', `${r2(x0)} ${r2(y0)} ${r2(x1 - x0)} ${r2(y1 - y0)}`);
}
const r2 = (n) => Math.round(n * 100) / 100;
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

// 一个长方形：上边、左边各分成几段，写上长度。w、h 是各段画出来的比例；names 写在每一块里；shade 那一块涂深；small 是卡片里的小图
function rectSVG(top, left, w, h, names, shade, small) {
  const T = small ? 14 : 16, W = small ? 58 : 84, H = small ? 38 : 54;
  // 左边留出写边长的地方：字数多的边长（3x−2y）不能伸到图外。一个字约 7.6
  const L = Math.max(small ? 24 : 30, 7.6 * Math.max(...left.map((s) => s.length)) + 11);
  const r = (n) => Math.round(n * 100) / 100;
  const cuts = (n, ws) => {
    const tot = (ws || []).reduce((a, b) => a + b, 0) || n;
    const xs = [0];
    for (let i = 0; i < n; i++) xs.push(xs[i] + ((ws || [])[i] || 1) / tot);
    return xs;
  };
  const xs = cuts(top.length, w).map((v) => L + v * W), ys = cuts(left.length, h).map((v) => T + v * H);
  let out = '';
  for (let i = 1; i < xs.length - 1; i++) out += `<line class="gq-fig-div" x1="${r(xs[i])}" y1="${r(ys[0])}" x2="${r(xs[i])}" y2="${r(ys[ys.length - 1])}"/>`;
  for (let i = 1; i < ys.length - 1; i++) out += `<line class="gq-fig-div" x1="${r(xs[0])}" y1="${r(ys[i])}" x2="${r(xs[xs.length - 1])}" y2="${r(ys[i])}"/>`;
  out += `<rect class="gq-fig-edge" x="${xs[0]}" y="${ys[0]}" width="${W}" height="${H}" rx="2"/>`;
  if (shade) out += `<rect class="gq-fig-in" x="${r(xs[shade[0]])}" y="${r(ys[shade[1]])}" width="${r(xs[shade[0] + 1] - xs[shade[0]])}" height="${r(ys[shade[1] + 1] - ys[shade[1]])}"/>`;
  if (names)
    left.forEach((_, j) =>
      top.forEach((_, i) => {
        out += `<text class="gq-fig-name" x="${r((xs[i] + xs[i + 1]) / 2)}" y="${r((ys[j] + ys[j + 1]) / 2 + 4.5)}" text-anchor="middle">${names[j * top.length + i]}</text>`;
      })
    );
  top.forEach((s, i) => {
    out += `<line class="gq-fig-dim" x1="${r(xs[i])}" y1="${T - 7}" x2="${r(xs[i + 1])}" y2="${T - 7}"/>`;
    for (const x of [xs[i], xs[i + 1]]) out += `<line class="gq-fig-dim" x1="${r(x)}" y1="${T - 9}" x2="${r(x)}" y2="${T - 5}"/>`;
    out += `<text x="${r((xs[i] + xs[i + 1]) / 2)}" y="${T - 11}" text-anchor="middle">${s}</text>`;
  });
  left.forEach((s, i) => {
    out += `<line class="gq-fig-dim" x1="${L - 7}" y1="${r(ys[i])}" x2="${L - 7}" y2="${r(ys[i + 1])}"/>`;
    for (const y of [ys[i], ys[i + 1]]) out += `<line class="gq-fig-dim" x1="${L - 9}" y1="${r(y)}" x2="${L - 5}" y2="${r(y)}"/>`;
    out += `<text x="${L - 10}" y="${r((ys[i] + ys[i + 1]) / 2 + 4)}" text-anchor="end">${s}</text>`;
  });
  return `<svg class="gq-fig" viewBox="0 0 ${L + W + 6} ${T + H + 4}" aria-hidden="true">${out}</svg>`;
}

// 第二关 补全式：等号右边留着空，卡片填进去
/** 等号右边写出来的样子：cardAt 给出第几个空里放什么 */
const shapeHtml = (it, cardAt) => {
  let k = 0;
  return it.shape.map((t) => (t === null ? cardAt(k++) : t)).join(' ');
};
function renderFill() {
  const it = cur();
  const locked = G.reveal || busy;
  const full = S.slots.every((c) => c !== null);
  let k = 0;
  // 一个符号带着它后面的项是一组，换行只在组和组之间：减号不会孤零零留在行尾
  const unit = (sign, t) => {
    let html = sign ? `<span class="gq-op">${sign}</span>` : '';
    if (t !== null) return html + `<span class="gq-term">${t}</span>`;
    const c = S.slots[k++];
    const cls = ['gq-blank', c === null ? 'is-empty' : 'is-filled', G.reveal ? 'is-reveal' : '', busy ? 'is-ok' : ''].join(' ');
    // 按钮是一排格子（flex）：卡片上的字和上标要包在同一个 span 里，不然会被拆成两格，上标离开字
    return html + `<button type="button" class="${cls}" data-slot="${k - 1}" aria-label="第 ${k} 个空"${locked ? ' disabled' : ''}>${c === null ? '' : `<span class="gq-term">${it.cards[c].html}</span>`}</button>`;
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
  actionsEl.innerHTML = `<div class="gq-cards-wrap"><div class="gq-cards">${cards}</div><div class="gq-lockrow"><button type="button" class="pg-button gq-lg${full && !G.reveal && !busy ? '' : ' pg-button--outline'}" data-act="lock"${!full || busy ? ' disabled' : ''}>${G.reveal ? '下一题' : '就是它'}</button></div></div>`;
}
/** 点一张卡片：放进第一个空着的空 */
function place(i) {
  if (!(G.screen === 'play' && G.round === 1) || busy || G.reveal) return;
  const k = S.slots.indexOf(null);
  if (k < 0 || !cur().cards[i]) return;
  S.slots[k] = i;
  sfx('tick');
  renderFill();
}
/** 点一个填好的空：卡片退回去 */
function unplace(k) {
  if (!(G.screen === 'play' && G.round === 1) || busy || G.reveal || S.slots[k] === null) return;
  S.slots[k] = null;
  sfx('tick');
  renderFill();
}
function lockFill() {
  if (!(G.screen === 'play' && G.round === 1) || busy) return;
  const it = cur();
  const btn = actionsEl.querySelector('[data-act="lock"]');
  const answer = shapeHtml(it, (k) => it.cards[it.want[k]].html);
  if (G.reveal) return right(`对了。${it.q} = ${answer}。${it.note}`, btn);
  const wrong = S.slots.map((c, k) => (c !== it.want[k] ? k : -1)).filter((k) => k >= 0);
  if (!wrong.length) {
    board.querySelectorAll('.gq-blank').forEach((b) => b.classList.add('is-ok'));
    return right(`对了。${it.q} = ${answer}。${it.note}`, btn);
  }
  const card = it.cards[S.slots[wrong[0]]];
  miss(`第 ${wrong[0] + 1} 个空填的是 ${card.html}。${card.why}`);
  // 填错的卡片退回去，留下记号
  for (const j of wrong) {
    S.tried.add(S.slots[j]);
    S.slots[j] = null;
  }
  renderFill();
  if (G.reveal) {
    S.slots = [...it.want];
    renderFill();
    say(`答案亮出来了：${it.q} = ${answer}。${it.note}`, 'bad');
  }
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
    <h1>整式乘法闯关</h1>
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
// 补全式的空在台面上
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
    G, ROUNDS, PICK, FILL, AREA, S, cur, startGame, go, pick, place, unplace, lockFill, rectSVG, askRestart,
    busy: () => busy,
    state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.innerHTML, slots: [...S.slots] }),
  };
  if (Q.has('pv')) {
    startGame();
    G.round = Math.max(0, Math.min(2, Number(Q.get('round')) || 0));
    G.idx = Number(Q.get('i')) || 0;
    loadItem();
    const it = cur();
    const wrongOpt = () => [0, 1, 2, 3].find((i) => i !== it.ok);
    const wrongCards = () => it.cards.map((c, i) => (c.slot < 0 ? i : -1)).filter((i) => i >= 0);
    if (Q.has('brk')) showBreak();
    else if (Q.has('end')) {
      Object.assign(G, { score: 1840, rs: [880, 580, 380] });
      G.log = [{ title: PICK[0].q, note: PICK[0].note }, { title: ROUNDS[1].items[0].title, note: FILL[0].note }, { title: AREA[1].title, note: AREA[1].note }];
      showEnd();
    } else if (G.round === 1) {
      if (Q.has('miss')) {
        place(wrongCards()[0]);
        place(it.want[1]);
        lockFill();
      }
      if (Q.has('fill')) {
        place(Q.has('wrong') ? wrongCards()[0] : it.want[0]);
        place(it.want[1]);
      }
      if (Q.has('reveal'))
        for (let k = 0; k < 2; k++) {
          place(wrongCards()[0]);
          place(wrongCards()[1 % wrongCards().length]);
          lockFill();
        }
    } else if (Q.has('miss')) pick(wrongOpt());
    else if (Q.has('reveal')) {
      pick(wrongOpt());
      pick(wrongOpt());
    }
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
      return [{ c: [Number(n), 1], v: {} }];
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
  // 按钮里的字有没有伸出按钮（被裁掉）：量文字实际铺开的宽度，不是它被压扁以后的宽度；图里写的边长也不能伸出按钮
  const clipped = () =>
    liveButtons()
      .map((b) => {
        const cs = getComputedStyle(b), box = b.getBoundingClientRect();
        const avail = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const rg = document.createRange();
        rg.selectNodeContents(b);
        const r = rg.getBoundingClientRect();
        const out = [...b.querySelectorAll('svg text')].filter((t) => {
          const q = t.getBoundingClientRect();
          return q.left < box.left || q.right > box.right;
        }).length;
        return { t: b.textContent.slice(0, 16), bad: r.width > avail + 1 || out > 0 };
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

  // ---------- 题目本身：把每一道题真的算一遍 ----------
  let bad = [];
  PICK.forEach((it, k) => {
    try {
      if (k === 8) {
        // 第 9 题是文字题：面积 = a · (1/2)a
        const prod = poly('a*(1/2)a');
        if (!same(prod, poly(it.ok))) bad.push(`第 ${k + 1} 题的答案不对`);
        for (const [html] of it.bad) if (same(poly(html), prod)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      } else {
        const prod = poly(it.q.replace(/= \?$/, ''));
        if (!same(prod, poly(it.ok))) bad.push(`第 ${k + 1} 题的答案不对：${it.q} 应是 ${show(prod)}`);
        for (const [html] of it.bad) if (same(poly(html), prod)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      }
      if (new Set([it.ok, ...it.bad.map((b) => b[0])]).size !== 4) bad.push(`第 ${k + 1} 题的卡片有重复`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第一关十道题：答案真的算对了，三张错卡片都是错的、各不相同，都写了错在哪', PICK.length === 10 && !bad.length && PICK.every((it) => it.bad.every((b) => b[1].length > 8) && it.note), bad.join('；'));
  bad = [];
  FILL.forEach((it, k) => {
    try {
      const got = shapeHtml(it, (slot) => it.cards[slot][0]);
      if (!same(poly(it.q), poly(got))) bad.push(`第 ${k + 1} 题 ${it.q} 填上对的卡片是 ${got}，算出来应是 ${show(poly(it.q))}`);
      // 每张错卡片都不能顶替对的那一项：放进任何一个空，等号两边都不相等
      for (let i = 2; i < it.cards.length; i++)
        for (let slot = 0; slot < 2; slot++) {
          const alt = shapeHtml(it, (s) => (s === slot ? it.cards[i][0] : it.cards[s][0]));
          if (same(poly(alt), poly(it.q))) bad.push(`第 ${k + 1} 题的错卡片 ${it.cards[i][0]} 填进第 ${slot + 1} 个空也算对`);
        }
      if (new Set(it.cards.map((c) => c[0])).size !== it.cards.length) bad.push(`第 ${k + 1} 题的卡片有重复`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第二关七道题：填上前两张卡片，等号两边相等；别的卡片填进去都不相等', FILL.length === 7 && !bad.length, bad.join('；'));
  bad = [];
  AREA.forEach((it, k) => {
    try {
      // 长方形两条边相乘（或者台面上的展开式），和每个选项比：对的那一个相等，错的三个都不相等
      const [tw, lw] = it.shade ? [it.top[it.shade[0]], it.left[it.shade[1]]] : [it.top && it.top.join('+'), it.left && it.left.join('+')];
      const whole = it.kind === 'rect' ? poly(`(${tw})*(${lw})`) : poly(it.text);
      it.opts.forEach(([fig, why], j) => {
        const value = it.kind === 'rect' ? poly(fig) : poly(`(${fig[0]})*(${fig[1]})`);
        if (same(value, whole) === !!why) bad.push(`第 ${k + 1} 题第 ${j + 1} 个选项${why ? '（错卡片）' : ''}不对`);
      });
      if (it.kind === 'expr' && !same(poly(it.title), poly(it.text))) bad.push(`第 ${k + 1} 题成绩单上的题目和台面上的不一样`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第三关五道题：对的那一个真的和长方形（或展开式）相等，三个错的都不相等', AREA.length === 5 && !bad.length, bad.join('；'));

  // ---------- 第一关 ----------
  // 二十二道题挨个量一遍：字没伸出按钮、卡片没超出一行、下头没有挤出台面。除了现在的窗口，再按课页里嵌进来的宽度量一遍（宽 720、根字号 15 像素、高 40rem）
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
          place(cur().want[0]);
          place(cur().want[1]);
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

  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是算式，下面四张卡片', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-exp') && board.getAttribute('aria-hidden') === 'true');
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

  // ---------- 第二关 ----------
  it = cur();
  const good = [...it.want];
  const wrong = wrongCards();
  check('第二关：式子里两个空，下面是一排卡片', G.round === 1 && board.querySelectorAll('.gq-blank').length === 2 && board.querySelectorAll('.gq-blank.is-empty').length === 2 && actionsEl.querySelectorAll('.gq-card').length === it.cards.length && board.getAttribute('aria-hidden') === 'false', it.q);
  check('空没填完时「就是它」按不了', actionsEl.querySelector('[data-act="lock"]').disabled);
  minH = Math.min(minH, buttonHeights());
  place(good[0]);
  place(good[1]);
  minH = Math.min(minH, buttonHeights());
  check('点两张对的卡片：填进两个空，卡片变淡，可以按了', S.slots.join() === good.join() && board.querySelectorAll('.gq-blank.is-filled').length === 2 && actionsEl.querySelectorAll('.gq-card.is-used').length === 2 && !actionsEl.querySelector('[data-act="lock"]').disabled);
  unplace(1);
  check('点填好的空：卡片退回去', S.slots[1] === null && board.querySelectorAll('.gq-blank.is-empty').length === 1 && actionsEl.querySelector('[data-act="lock"]').disabled);
  place(wrong[0]);
  lockFill();
  check('填错了按「就是它」：记一次错，说第几个空、错在哪，填错的卡片退回去', G.miss === 1 && promptEl.dataset.tone === 'bad' && S.slots[1] === null && actionsEl.querySelector(`[data-card="${wrong[0]}"]`).classList.contains('is-bad') && /第 2 个空/.test(text()), text());
  place(good[1]);
  lockFill();
  check('换上对的：得 60 分', G.score === 940 && G.idx === 1, String(G.score));
  it = cur();
  const bad2 = wrongCards();
  place(bad2[0]);
  place(bad2[1]);
  lockFill();
  check('两个都填错：只记一次错', G.miss === 1 && S.slots.join() === ',');
  place(bad2[1]);
  place(bad2[0]);
  lockFill();
  check('又错：答案亮出来，两个空填好，按钮变成「下一题」', G.reveal && S.slots.join() === it.want.join() && board.querySelectorAll('.gq-blank.is-reveal').length === 2 && actionsEl.querySelector('[data-act="lock"]').textContent === '下一题' && /^答案亮出来了/.test(text()), text());
  lockFill();
  check('按下一题：得 20 分', G.score === 960 && G.idx === 2, String(G.score));
  for (let i = 2; i < FILL.length; i++) {
    const q = cur();
    place(q.want[0]);
    place(q.want[1]);
    lockFill();
  }
  check('第二关走完：1460 分，出过关心', G.score === 1460 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  minH = Math.min(minH, buttonHeights());
  check('第三关第一题：台面上是长方形，四张卡片是式子', G.round === 2 && it.kind === 'rect' && board.querySelector('svg.gq-fig') && actionsEl.querySelectorAll('.gq-opt:not(.gq-fcard)').length === 4 && board.querySelector('text').textContent === it.top[0], '');
  const wrongA = [0, 1, 2, 3].find((i) => i !== it.ok);
  pick(wrongA);
  check('点错一张：记一次错，说出错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && actionsEl.querySelector(`[data-opt="${wrongA}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分', G.score === 1520 && G.idx === 1, String(G.score));
  it = cur();
  const names = [...board.querySelectorAll('.gq-fig-name')].map((e) => e.textContent).join('');
  check('操场那道题：图上四个区域写着 A、B、C、D', names === 'ABCD', names);
  for (const i of [0, 1, 2, 3].filter((i) => i !== it.ok)) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 1540 && G.idx === 2, String(G.score));
  it = cur();
  minH = Math.min(minH, buttonHeights());
  check('第三关的第三题是画框：三段的三段，中间风景画涂深，下面有一行说明', it.kind === 'rect' && board.querySelectorAll('.gq-fig-div').length === 4 && board.querySelector('.gq-fig-in') && /画框/.test(board.querySelector('.gq-cap').textContent), '');
  pick(it.ok);
  it = cur();
  check('反过来：台面上是展开式，四张卡片是小图，小图上写着两条边', it.kind === 'expr' && board.querySelector('.gq-exp').innerHTML === it.text && actionsEl.querySelectorAll('.gq-fcard').length === 4 && actionsEl.querySelectorAll('.gq-fcard svg').length === 4 && actionsEl.querySelector('.gq-fcard text').textContent === it.opts[0].fig[0].join(''));
  minH = Math.min(minH, buttonHeights());
  pick(it.ok);
  pick(cur().ok);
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
