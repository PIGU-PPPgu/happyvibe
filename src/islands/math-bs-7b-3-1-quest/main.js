// 可能性闯关：北师大版七年级下册第三章第 1 节「动手」里的闯关小件，三关：分一分、比大小、做决定。
// 引擎和前面几节的闯关是同一套：每题 100 分，答错一次扣 40，错两次答案亮出来；不计时；成绩单列出答错过的题和要点。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg, parseChance } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成

// ---------- 题目 ----------
// ok 是对的那张卡片，bad 里是另三张和错在哪，note 是点对以后（或者答案亮出来以后）的讲解。
// fig 是台面上的图，和课页的线稿用同一套画法（src/islands/_shared/chance.js）。
// v 是这道题的数据，自测按它把答案重算一遍。

/** 把一份画图说明包成台面上的图。高度按图的种类定（样式表里窄屏再缩） */
const FIG_H = { wheel: 15, dice: 6.5, bags: 9.5 };
const figOf = (spec, pad = 8) => {
  const kind = spec.trim().split(/\s+/)[0];
  const { svg, box } = chanceSvg(kind, parseChance(spec.slice(spec.indexOf(kind) + kind.length)));
  return `<svg class="gq-pf gq-ch gq-ch-${kind}" style="--ch-h:${FIG_H[kind]}rem" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};
const bagFig = (caps, bags) => figOf(`bags items=${bags.map(([r, w]) => `${r}个红球|${w}个白球`).join(',')} caps=${caps.join(',')}`);

// ---------- 第一关：分一分 ----------
const KIND3 = { cer: '必然事件', imp: '不可能事件', rnd: '随机事件' };
/** 分一类的一道题。fact 是判断的依据，按错时写成「∵ 依据，∴ 结论」 */
function sortItem(q, kind, fact, title) {
  const wrong = {
    cer: { imp: `∵ ${fact}，∴ 它一定会发生，不是一定不会发生。`, rnd: `∵ ${fact}，∴ 它每次都发生，是一定会发生的必然事件，不是随机事件。` },
    imp: { cer: `∵ ${fact}，∴ 它一定不会发生，不是一定会发生。`, rnd: `∵ ${fact}，∴ 它没有发生的可能。可能发生也可能不发生的才是随机事件。` },
    rnd: { cer: `∵ ${fact}，∴ 它不是一定会发生，是随机事件。`, imp: `∵ ${fact}，∴ 它有发生的可能，不是不可能事件。` },
  };
  return {
    q,
    title,
    ok: KIND3[kind],
    bad: Object.keys(KIND3).filter((k) => k !== kind).map((k) => [KIND3[k], wrong[kind][k]]),
    note: kind === 'cer' ? `这件事一定会发生，是必然事件。${fact}。` : kind === 'imp' ? `这件事一定不会发生，是不可能事件。${fact}。` : `这件事可能发生也可能不发生，是随机事件。${fact}。`,
    v: { rule: 'class', kind },
  };
}
const SORT = [
  sortItem('掷一枚质地均匀的骰子，掷出的点数是 7。', 'imp', '骰子只有 1 到 6 六个点数，没有 7', '掷出 7 点'),
  sortItem('打开电视，正在播动画片。', 'rnd', '打开时可能正在播动画片，也可能在播别的', '打开电视'),
  sortItem('掷一枚骰子，掷出的点数小于 7。', 'cer', '点数是 1 到 6，每一个都小于 7', '点数小于 7'),
  sortItem('口袋里只有 5 个白球，任意摸出一个，是红球。', 'imp', '口袋里没有红球', '只有白球的口袋'),
  sortItem('明天下雨。', 'rnd', '明天可能下雨，也可能不下', '明天下雨'),
  sortItem('太阳从东方升起。', 'cer', '太阳每天都从东方升起', '太阳从东方升起'),
  sortItem('买一张彩票，中奖。', 'rnd', '这一张可能中奖，也可能不中奖，中奖的可能性很小', '买一张彩票'),
  sortItem('10 个同类产品里有 9 个合格品、1 个次品，从中一次性任意抽出 2 个，抽到的都是次品。', 'imp', '次品只有 1 个，抽不出两个次品', '抽到两个次品'),
  sortItem('将花生油滴入水中，油会浮在水面上。', 'cer', '油比水轻，每次都浮在水面上', '油浮在水面上'),
];

// ---------- 第二关：比大小 ----------
/** 教材图 3-1：从 12 点方向顺时针每一格的颜色 */
const W12 = '黄,-,绿,-,绿,-,绿,-,绿,红,黄,-';
const COMPARE = [
  {
    q: '图 3-1 的转盘停下时，指针落在哪里的可能性最大？',
    title: '图 3-1 的转盘',
    fig: figOf(`wheel n=12 order=${W12} ptr=1`),
    ok: '没涂色的区域',
    bad: [
      ['红色区域', '红色只有 1 格，是四种里最少的。'],
      ['绿色区域', '绿色有 4 格，比没涂色的 5 格少。'],
      ['一样大', '四种地方的格子数不一样多，可能性不一样大。'],
    ],
    note: '∵ 没涂色的格子有 5 格，绿色 4 格，黄色 2 格，红色 1 格，∴ 指针落在没涂色的格子的可能性最大。',
    v: { rule: 'wheelmax', seq: W12 },
  },
  {
    q: '习题第 2 题的转盘停下时，指针落在哪个区域的可能性最大？',
    title: '习题第 2 题的转盘',
    fig: figOf('wheel parts=黄:120,白:180,红:60'),
    ok: '白色区域',
    bad: [
      ['红色区域', '红色区域最小，落在那里的可能性最小。'],
      ['黄色区域', '黄色区域比红色的大，比白色的小。'],
      ['一样大', '三个区域的大小不一样，可能性不一样大。'],
    ],
    note: '∵ 白色区域的面积最大，黄色区域其次，红色区域最小，∴ 指针落在白色区域的可能性最大。',
    v: { rule: 'partmax', parts: [['黄', 120], ['白', 180], ['红', 60]] },
  },
  {
    q: '五个口袋里各任意摸出一个球，从哪个口袋摸到红球的可能性最大？',
    title: '习题第 3 题的五个口袋',
    fig: bagFig(['(1)', '(2)', '(3)', '(4)', '(5)'], [[0, 10], [2, 8], [5, 5], [9, 1], [10, 0]]),
    ok: '(5) 号口袋',
    bad: [
      ['(1) 号口袋', '(1) 号口袋里没有红球，摸到红球的可能性最小。'],
      ['(3) 号口袋', '(3) 号口袋里红球、白球一样多，摸到红球的可能性不是最大。'],
      ['一样大', '五个口袋里红球的个数不一样多，可能性不一样大。'],
    ],
    note: '∵ 红球的个数依次是 0、2、5、9、10，∴ 摸到红球的可能性从大到小是 (5)、(4)、(3)、(2)、(1)；(5) 号口袋全是红球，摸到红球是必然事件。',
    v: { rule: 'bagmax', bags: [[0, 10], [2, 8], [5, 5], [9, 1], [10, 0]], caps: ['(1) 号口袋', '(2) 号口袋', '(3) 号口袋', '(4) 号口袋', '(5) 号口袋'] },
  },
  {
    q: '从甲、乙两个口袋里各任意摸出一个球，从哪个口袋摸到红球的可能性大？',
    title: '甲、乙两个口袋',
    fig: bagFig(['甲', '乙'], [[8, 2], [5, 5]]),
    ok: '甲袋',
    bad: [
      ['乙袋', '乙袋里红球有 5 个，甲袋里有 8 个。'],
      ['一样大', '两个口袋里都是 10 个球，红球的个数不一样多。'],
      ['无法比较', '两个口袋里球的个数都知道，数一数就能比较。'],
    ],
    note: '∵ 甲袋里红球有 8 个，乙袋里红球只有 5 个，∴ 从甲袋摸到红球的可能性大。',
    v: { rule: 'bagcmp', bags: [[8, 2], [5, 5]], caps: ['甲袋', '乙袋'], color: 'red' },
  },
  {
    q: '掷一枚质地均匀的骰子，哪个可能性最大？',
    title: '骰子：哪个可能性最大',
    fig: figOf('dice faces=1,2,3,4,5,6 mark=2,4,6'),
    ok: '点数是偶数',
    bad: [
      ['点数是 6', '是 6 的只有 1 个面，偶数点有 3 个面。'],
      ['点数大于 4', '大于 4 的有 5、6 两个面，偶数点有 3 个面。'],
      ['点数是 1', '是 1 的只有 1 个面，偶数点有 3 个面。'],
    ],
    note: '∵ 偶数点有 2、4、6 三个面，大于 4 的有两个面，是 6、是 1 的各只有一个面，∴ 掷出偶数点的可能性最大。',
    v: { rule: 'dicemax', sets: [['点数是 6', [6]], ['点数大于 4', [5, 6]], ['点数是偶数', [2, 4, 6]], ['点数是 1', [1]]] },
  },
  {
    q: '掷一枚质地均匀的骰子，哪个可能性最小？',
    title: '骰子：哪个可能性最小',
    fig: figOf('dice faces=1,2,3,4,5,6 mark=6'),
    ok: '点数是 6',
    bad: [
      ['点数小于 3', '小于 3 的有 1、2 两个面，是 6 的只有一个面。'],
      ['点数大于 4', '大于 4 的有 5、6 两个面，是 6 的只有一个面。'],
      ['点数不小于 2', '不小于 2 的有 2 到 6 五个面，是最多的。'],
    ],
    note: '∵ 是 6 的只有 1 个面，小于 3、大于 4 的各有 2 个面，不小于 2 的有 5 个面，∴ 掷出 6 点的可能性最小。',
    v: { rule: 'dicemin', sets: [['点数小于 3', [1, 2]], ['点数大于 4', [5, 6]], ['点数是 6', [6]], ['点数不小于 2', [2, 3, 4, 5, 6]]] },
  },
  {
    q: '台面上的转盘等分成 8 格。转动转盘，停下时指针停在红色和停在黄色，哪个可能性大？',
    title: '八格的转盘',
    fig: figOf('wheel order=红,红,红,黄,黄,黄,黄,黄'),
    ok: '黄色可能性大',
    bad: [
      ['红色可能性大', '红色有 3 格，黄色有 5 格。'],
      ['一样大', '红色 3 格，黄色 5 格，格子数不一样多。'],
      ['无法比较', '数一数两种颜色各有多少格就能比较。'],
    ],
    note: '∵ 黄色有 5 格，红色只有 3 格，∴ 指针停在黄色的可能性大。',
    v: { rule: 'wheelcmp', seq: '红,红,红,黄,黄,黄,黄,黄', a: '红', b: '黄' },
  },
  {
    q: '从丙、丁两个口袋里各任意摸出一个球，从哪个口袋摸到白球的可能性大？',
    title: '丙、丁两个口袋',
    fig: bagFig(['丙', '丁'], [[6, 4], [9, 1]]),
    ok: '丙袋',
    bad: [
      ['丁袋', '丁袋里白球只有 1 个，丙袋里有 4 个。'],
      ['一样大', '两个口袋里都是 10 个球，白球的个数不一样多。'],
      ['无法比较', '两个口袋里球的个数都知道，数一数就能比较。'],
    ],
    note: '∵ 丙袋里白球有 4 个，丁袋里白球只有 1 个，∴ 从丙袋摸到白球的可能性大。',
    v: { rule: 'bagcmp', bags: [[6, 4], [9, 1]], caps: ['丙袋', '丁袋'], color: 'white' },
  },
];

// ---------- 第三关：做决定 ----------
/** 点数和是 sum 时再掷一次，让得分变成 0 的点数 */
const bustOf = (sum) => [1, 2, 3, 4, 5, 6].filter((f) => sum + f > 10);
/** 点数和是 sum 时再掷一次的图：让得分变成 0 的面涂色（样式里涂红，其余的面涂绿） */
const bustFig = (sum) => {
  const bust = bustOf(sum);
  return figOf(`dice faces=1,2,3,4,5,6${bust.length ? ` mark=${bust.join(',')}` : ''}`);
};
const DECIDE = [
  {
    q: '掷骰子游戏里，已经掷出的点数和是 5。再掷一次，让得分变成 0 的有几个面？',
    title: '点数和是 5：几个面',
    fig: bustFig(5),
    ok: '1',
    bad: [
      ['2', '5 加上 5、6 不都超过 10：5 + 5 = 10 不超过。让得分变成 0 的只有 6 一个面。'],
      ['5', '5 个面是得分增加的：5 加上 1 到 5 是 6 到 10。让得分变成 0 的只有 6 一个面。'],
      ['6', '每一个点数加上 5 都超过 10 才是 6 个面，可 5 + 1 = 6 没有超过。让得分变成 0 的只有 6 一个面。'],
    ],
    note: '∵ 5 + 6 = 11，超过 10，∴ 让得分变成 0 的只有 6 这 1 个面；5 加上 1 到 5 是 6 到 10，得分增加的面有 5 个。',
    v: { rule: 'count', sum: 5 },
  },
  {
    q: '掷骰子游戏里，已经掷出的点数和是 9。再掷一次，该继续掷还是停止？',
    title: '点数和是 9：继续还是停止',
    fig: bustFig(9),
    ok: '停止掷',
    bad: [
      ['继续掷', '让得分增加的只有 1 一个面，让得分变成 0 的有 5 个面。'],
      ['继续掷、停止掷都行', '两种结果的面数不一样多：增加的 1 个面，变成 0 的 5 个面。'],
      ['必须停止掷', '规则里点数和不超过 10 就可以继续掷，不是必须停止。∵ 继续掷变成 0 的可能性大，∴ 决定停止。'],
    ],
    note: '∵ 再掷一次，掷出 1 这 1 个点数时得分增加，掷出 2、3、4、5、6 这 5 个点数时得分变成 0，∴ 变成 0 的可能性大，决定停止掷。',
    v: { rule: 'decide', sum: 9 },
  },
  {
    q: '掷骰子游戏里，已经掷出的点数和是 7。再掷一次，该继续掷还是停止？',
    title: '点数和是 7：继续还是停止',
    fig: bustFig(7),
    ok: '继续掷、停止掷都行',
    bad: [
      ['继续掷，增加的可能性大', '让得分增加的有 3 个面，变成 0 的也有 3 个面，一样多。'],
      ['停止掷，变成 0 的可能性大', '让得分变成 0 的有 3 个面，得分增加的也有 3 个面，一样多。'],
      ['必须停止掷', '规则里点数和不超过 10 就可以继续掷，7 不超过 10。'],
    ],
    note: '∵ 再掷一次，掷出 1、2、3 这 3 个点数时得分增加，掷出 4、5、6 这 3 个点数时得分变成 0，∴ 两种可能性一样大，继续掷、停止掷都说得通。',
    v: { rule: 'decide', sum: 7 },
  },
  {
    q: '掷骰子游戏里，已经掷出的点数和是 8。再掷一次，让得分变成 0 的有几个面？',
    title: '点数和是 8：几个面',
    fig: bustFig(8),
    ok: '4',
    bad: [
      ['2', '8 + 3 = 11 已经超过 10，3 也要算上；让得分变成 0 的有 4 个面。'],
      ['3', '3 是让得分变成 0 的最小的点数，面数是 3、4、5、6 一共 4 个。'],
      ['5', '8 + 2 = 10 不超过 10，掷出 2 时得分增加；让得分变成 0 的有 4 个面。'],
    ],
    note: '∵ 8 + 3 = 11，超过 10，∴ 让得分变成 0 的有 3、4、5、6 这 4 个面；8 加上 1、2 是 9、10，得分增加的面有 2 个。',
    v: { rule: 'count', sum: 8 },
  },
  {
    q: '掷骰子游戏里，已经掷出的点数和是 10。再掷一次，得分变成 0 是哪一类事件？',
    title: '点数和是 10：哪一类事件',
    fig: bustFig(10),
    ok: '必然事件',
    bad: [
      ['不可能事件', '10 加上任何一个点数都超过 10，得分变成 0 一定会发生，不是一定不发生。'],
      ['随机事件', '六个面都让得分变成 0，没有得分增加的可能，不是可能发生也可能不发生。'],
      ['无法判断', '每一个点数加上 10 都算得出，都是 11 以上，能判断。'],
    ],
    note: '∵ 骰子的点数最小是 1，10 + 1 = 11，超过 10，∴ 再掷一次得分变成 0 这件事一定会发生，是必然事件，按 10 分停止。',
    v: { rule: 'kind', sum: 10 },
  },
  {
    q: '掷骰子游戏里，已经掷出的点数和是 4。再掷一次，得分变成 0 是哪一类事件？',
    title: '点数和是 4：哪一类事件',
    fig: bustFig(4),
    ok: '不可能事件',
    bad: [
      ['必然事件', '4 加上最大的点数 6 是 10，不超过 10，得分不会变成 0，不是一定会发生。'],
      ['随机事件', '六个面都让得分增加，没有变成 0 的可能，不是可能发生也可能不发生。'],
      ['无法判断', '每一个点数加上 4 都不超过 10，能判断。'],
    ],
    note: '∵ 4 加上最大的点数 6 是 10，不超过 10，∴ 再掷一次得分不会变成 0，这件事一定不会发生，是不可能事件。',
    v: { rule: 'kind', sum: 4 },
  },
];

const ROUNDS = [
  { name: '分一分', blurb: '一件事是一定发生、一定不发生，还是两种可能都有', ask: '想一想，这件事属于哪一类事件？', text: true, items: [] },
  { name: '比大小', blurb: '数转盘的格子、口袋里的球、骰子的面，比一比哪个可能性大', ask: '数一数，哪个可能性大？', text: true, items: [] },
  { name: '做决定', blurb: '掷骰子游戏里，点数和是多少时继续掷、多少时停止', ask: '想一想，该继续还是停止？', text: true, items: [] },
];
const LISTS = [SORT, COMPARE, DECIDE];

// ---------- 界面上的几块 ----------

const gq = $('#gq'), board = $('#board'), actionsEl = $('#actions'), fx = $('#fx');
const roundsEl = $('#rounds'), dotsEl = $('#dots'), scoreEl = $('#score');
const promptEl = $('#prompt'), askEl = $('#ask'), sayEl = $('#say');
const modalEl = $('#modal'), cardEl = $('#card'), soundEl = $('#sound');
// 从课页图题上「全屏打开」时独占整个窗口；嵌在课页里时不定高，高度报给课页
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
      const opts = shuffle([{ html: W(it.ok), why: '' }, ...it.bad.map(([html, why]) => ({ html: W(html), why }))]);
      return { ...it, opts, ok: opts.findIndex((o) => !o.why) };
    });
  ROUNDS.forEach((r, i) => (r.items = withOpts(LISTS[i])));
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
  sayEl.innerHTML = rs(html);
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
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}
/** 题干里的数和量词不拆开：「5 个」「第 3 关」里的空格换成不断开的空格 */
const tight = (html) => html.replace(/(\d) (?=[个面号题格次关])/g, '$1\u00a0');
/** 卡片上的句子按顿号、逗号分成几段，窄屏上在段后面折行，不把一个词拆开 */
const W = (h) => {
  const out = [];
  let cur = '';
  for (const ch of h) {
    cur += ch;
    if (ch === '、' || ch === '，') {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  return out.map((seg) => `<span class="gq-w">${seg}</span>`).join('');
};
/** 台面上是一张图和一句话，下面是一排卡片 */
function renderPick() {
  const it = cur(), r = ROUNDS[G.round];
  const bust = G.round === 2;
  board.innerHTML = `${it.fig ? `<div class="gq-fig${bust ? ' is-bust' : ''}">${it.fig}</div>` : ''}<div class="gq-exp">${rs(tight(it.q))}</div>`;
  actionsEl.innerHTML = `<div class="gq-choices${r.text ? ' is-text' : ''}">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${rs(o.html)}</span></button>`).join('')}</div>`;
  for (const i of S.tried) actionsEl.querySelector(`[data-opt="${i}"]`)?.classList.add('is-bad');
  if (G.reveal) actionsEl.querySelector(`[data-opt="${it.ok}"]`)?.classList.add('is-reveal');
  fitChoices();
  fitHeight();
}
/** 卡片一排放不下（句子长、窗口窄）：改成两排。窗口大小变了再量一次 */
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
  cardEl.innerHTML = rs(html);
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
    <h1>可能性闯关</h1>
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
}

// ---------- 启动 ----------

watchTheme(() => {});
applyTheme(readTheme());
showStart();

// ---------- 截图摆位 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, LISTS, cur, startGame, go, pick, askRestart, bustOf,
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
      Object.assign(G, { score: 1760, rs: [780, 680, 300] });
      G.log = [{ title: SORT[0].title, note: SORT[0].note }, { title: COMPARE[1].q, note: COMPARE[1].note }, { title: DECIDE[0].q, note: DECIDE[0].note }];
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
  const cardsOf = (it) => [it.ok, ...it.bad.map((x) => x[0])];
  /** 卡片各不相同、错的都写了为什么、有讲解（分一分那一关是三张卡片，其余四张） */
  const tidy = (it, k, n = 4) => {
    const out = [];
    if (new Set(cardsOf(it)).size !== n || it.bad.length !== n - 1) out.push(`第 ${k + 1} 题的卡片有重复或者不是 ${n} 张`);
    if (it.bad.some((x) => x[1].length < 8) || !it.note) out.push(`第 ${k + 1} 题没写清为什么`);
    return out;
  };

  // ---------- 把答案重算一遍 ----------
  const count = (seq) => seq.split(',').reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), Object.create(null));
  const areaName = (k) => (k === '-' ? '没涂色的区域' : `${k}色区域`);
  /** 卡片上的话（点数是 6、点数大于 4、点数是偶数……）说的是哪几个面 */
  const facesOf = (t) => {
    let m;
    if ((m = t.match(/^点数是 ([1-6])$/))) return [Number(m[1])];
    if (t === '点数是偶数') return [2, 4, 6];
    if (t === '点数是奇数') return [1, 3, 5];
    if ((m = t.match(/^点数大于 ([0-6])$/))) return [1, 2, 3, 4, 5, 6].filter((f) => f > Number(m[1]));
    if ((m = t.match(/^点数小于 ([1-7])$/))) return [1, 2, 3, 4, 5, 6].filter((f) => f < Number(m[1]));
    if ((m = t.match(/^点数不小于 ([1-7])$/))) return [1, 2, 3, 4, 5, 6].filter((f) => f >= Number(m[1]));
    throw new Error(`看不懂卡片上的话：${t}`);
  };
  /** 比大小的一道题，对的那张卡片上应该写什么 */
  const compareKey = (it) => {
    const v = it.v;
    if (v.rule === 'wheelmax') {
      const c = count(v.seq), best = Math.max(...Object.values(c)), tops = Object.keys(c).filter((k) => c[k] === best);
      return tops.length > 1 ? '一样大' : areaName(tops[0]);
    }
    if (v.rule === 'partmax') {
      const best = Math.max(...v.parts.map((p) => p[1])), tops = v.parts.filter((p) => p[1] === best);
      return tops.length > 1 ? '一样大' : `${tops[0][0]}色区域`;
    }
    if (v.rule === 'wheelcmp') {
      const c = count(v.seq);
      return c[v.a] === c[v.b] ? '一样大' : `${c[v.a] > c[v.b] ? v.a : v.b}色可能性大`;
    }
    if (v.rule === 'bagmax') {
      const best = Math.max(...v.bags.map((b) => b[0])), tops = v.bags.filter((b) => b[0] === best);
      return tops.length > 1 ? '一样大' : v.caps[v.bags.indexOf(tops[0])];
    }
    if (v.rule === 'bagcmp') {
      const k = v.color === 'red' ? 0 : 1;
      return v.bags[0][k] === v.bags[1][k] ? '一样大' : v.caps[v.bags[0][k] > v.bags[1][k] ? 0 : 1];
    }
    const ns = v.sets.map(([, fs]) => fs.length), want = v.rule === 'dicemax' ? Math.max(...ns) : Math.min(...ns);
    return ns.filter((n) => n === want).length > 1 ? '一样大' : v.sets[ns.indexOf(want)][0];
  };
  /** 做决定的一道题，对的那张卡片上应该写什么 */
  const decideKey = (it) => {
    const bust = bustOf(it.v.sum).length, safe = 6 - bust;
    if (it.v.rule === 'count') return String(bust);
    if (it.v.rule === 'decide') return bust === safe ? '继续掷、停止掷都行' : bust > safe ? '停止掷' : '继续掷';
    return bust === 6 ? '必然事件' : bust === 0 ? '不可能事件' : '随机事件';
  };
  /** 从画出来的口袋里读回写的字 */
const bagWords = (html) => [...html.matchAll(/class="sw-bt"[^>]*>([^<]+)</g)].map((m) => m[1]);
/** 从画出来的骰子图里读回每个面涂没涂色（第几个面、是不是涂色的） */
  const diceMarks = (html) => [...html.matchAll(/<rect x="([\d.]+)" y="0" width="34" height="34" rx="6" class="(sm|sq)"\/>/g)].map((m) => ({ face: Number(m[1]) / 43 + 1, on: m[2] === 'sm' }));
  /** 从画出来的转盘里读回每种颜色几格 */
  const wheelCount = (html) => [...html.matchAll(/<polygon points="[^"]+" class="sw sw-([rygwnb])"\/>/g)].reduce((m, k) => ((m[k[1]] = (m[k[1]] || 0) + 1), m), {});

  // ---------- 题目本身 ----------
  let bad = [];
  check('做决定的规矩：点数和是 5、7、8、9、10、4 时，让得分变成 0 的面依次是 1、3、4、5、6、0 个', [5, 7, 8, 9, 10, 4].map((s) => bustOf(s).length).join() === '1,3,4,5,6,0' && bustOf(10).join() === '1,2,3,4,5,6' && bustOf(4).length === 0);
  check('卡片上的话翻译成面：点数是 6 → [6]，点数大于 4 → [5,6]，点数是偶数 → [2,4,6]，点数不小于 2 → [2..6]', JSON.stringify(facesOf('点数是 6')) === '[6]' && facesOf('点数大于 4').join() === '5,6' && facesOf('点数是偶数').join() === '2,4,6' && facesOf('点数不小于 2').join() === '2,3,4,5,6' && facesOf('点数小于 3').join() === '1,2');
  SORT.forEach((it, k) => {
    bad.push(...tidy(it, k, 3));
    if (it.fig) bad.push(`第 ${k + 1} 题分一分的题不该带图`);
    const kinds = cardsOf(it).map((c) => Object.values(KIND3).indexOf(c));
    if (kinds.includes(-1) || new Set(kinds).size !== 3) bad.push(`第 ${k + 1} 题的三张卡片不是必然、不可能、随机各一张`);
    if (it.ok !== KIND3[it.v.kind]) bad.push(`第 ${k + 1} 题对的那张和它写的事件类别对不上`);
    if (!it.note.includes(KIND3[it.v.kind]) || !it.note.includes(it.v.kind === 'cer' ? '一定会发生' : it.v.kind === 'imp' ? '一定不会发生' : '可能发生也可能不发生')) bad.push(`第 ${k + 1} 题的讲解里没说清类别`);
    // 另两张卡片的话里都说到了这件事的依据
    for (const [, why] of it.bad) if (!/一定|可能|没有/.test(why)) bad.push(`第 ${k + 1} 题按错时的话没讲到依据：${why}`);
  });
  check('第一关九道题：每题三张卡片是必然、不可能、随机事件各一张，对的那张和写的类别一致，讲解和按错的话都说到了依据', SORT.length === 9 && !bad.length, bad.join('；'));
  bad = [];
  COMPARE.forEach((it, k) => {
    bad.push(...tidy(it, k));
    const want = compareKey(it);
    if (plain(it.ok) !== want) bad.push(`第 ${k + 1} 题按数据算对的该是「${want}」，卡片写的是「${plain(it.ok)}」`);
    if (!it.fig || !it.fig.includes('<svg')) bad.push(`第 ${k + 1} 题没有图`);
    if (it.bad.some(([h]) => plain(h) === want)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
    // 图上读回来的数和题目里的数据一样
    const v = it.v;
    if (v.rule === 'wheelmax' || v.rule === 'wheelcmp') {
      const c = count(v.seq), back = wheelCount(it.fig);
      for (const [lab, n] of Object.entries(c)) if ((back[{ 红: 'r', 黄: 'y', 绿: 'g', 白: 'w', 蓝: 'b', '-': 'n' }[lab]] || 0) !== n) bad.push(`第 ${k + 1} 题图上${lab === '-' ? '没涂色' : lab}的格数和数据对不上`);
    }
    if (v.rule === 'dicemax' || v.rule === 'dicemin') {
      // 卡片上的话自己算一遍面数，别只信题目里列的面
      v.sets.forEach(([t, fs]) => { if (facesOf(t).join() !== fs.join()) bad.push(`第 ${k + 1} 题「${t}」列的面不对`); });
      if (!it.fig.includes('mark=') && !it.fig.includes('class="sm"')) bad.push(`第 ${k + 1} 题的骰子图没涂色`);
    }
    if (v.rule.startsWith('bag')) {
      const lines = bagWords(it.fig);
      const wantLines = v.bags.flatMap(([r, w]) => [`${r}个红球`, `${w}个白球`]);
      if (lines.join() !== wantLines.join()) bad.push(`第 ${k + 1} 题图上口袋里写的字和数据对不上：${lines.join()}`);
      const caps = [...it.fig.matchAll(/class="st"[^>]*>([^<]+)</g)].map((m) => m[1]);
      if (caps.length !== v.bags.length) bad.push(`第 ${k + 1} 题图上的口袋数和数据对不上`);
    }
    if (!it.note.includes('∵') || !it.note.includes('∴')) bad.push(`第 ${k + 1} 题的讲解没写成「∵ …，∴ …」`);
  });
  check('第二关八道题：按转盘的格数、圆心角、口袋里的球数、骰子的面数把答案重算一遍都和卡片一致；图上读回来的格数、面数、球数和题目数据一样', COMPARE.length === 8 && !bad.length, bad.join('；'));
  bad = [];
  DECIDE.forEach((it, k) => {
    bad.push(...tidy(it, k));
    const want = decideKey(it);
    if (plain(it.ok) !== want) bad.push(`第 ${k + 1} 题按点数和算对的该是「${want}」，卡片写的是「${plain(it.ok)}」`);
    if (it.bad.some(([h]) => plain(h) === want)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
    // 图上涂色的面正是让得分变成 0 的那几个
    const bust = bustOf(it.v.sum), marks = diceMarks(it.fig);
    if (marks.length !== 6 || marks.filter((m) => m.on).map((m) => m.face).join() !== bust.join()) bad.push(`第 ${k + 1} 题图上涂色的面和让得分变成 0 的点数对不上`);
    if (!it.q.includes(`点数和是 ${it.v.sum}`)) bad.push(`第 ${k + 1} 题题干里的点数和和数据对不上`);
    if (!it.note.includes('∵') || !it.note.includes('∴')) bad.push(`第 ${k + 1} 题的讲解没写成「∵ …，∴ …」`);
  });
  check('第三关六道题：按点数和把面数、继续还是停止、哪一类事件重算一遍都和卡片一致；图上涂色的面正是让得分变成 0 的点数', DECIDE.length === 6 && !bad.length, bad.join('；'));

  // ---------- 二十三道题挨个量一遍 ----------
  // 字没伸出按钮、卡片没超出行、下头没有挤出台面。除了现在的窗口，再按课页里嵌进来的大小量一遍（宽 720、根字号 15 像素、高 40rem）
  const fitAll = (embed) => {
    const root = document.documentElement, prev = [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock];
    if (embed) {
      // 窗口比 720 宽就当嵌在 720 的课页栏里；窗口本身窄（手机宽）就按窗口宽。
      // 一局里只长不缩的那个最小高度也要从头量：不清掉的话台面还是全屏那么高，纵向什么都量不出来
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
        if (gq.scrollHeight > gq.clientHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题挤出了台面`);
        clipped().forEach((t) => bad.push(`第 ${ri + 1} 关第 ${k + 1} 题「${t}」伸出按钮`));
        // 答错以后的话（最长）也要放得下
        pick(wrongs()[0]);
        if (gq.scrollHeight > gq.clientHeight + 1 || sayEl.scrollWidth > sayEl.clientWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题答错的话挤出了台面`);
        // 图上的每个字都在图里，没被裁掉
        const svg = board.querySelector('.gq-pf');
        if (svg) {
          const vb = svg.viewBox.baseVal;
          [...svg.querySelectorAll('text')].forEach((t) => {
            const b = t.getBBox();
            if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题图上的「${t.textContent}」伸出图`);
          });
          // 图上的字两两不叠
          const ts = [...svg.querySelectorAll('text')];
          for (let i = 0; i < ts.length; i++)
            for (let j = i + 1; j < ts.length; j++) {
              const r = ts[i].getBBox(), s = ts[j].getBBox();
              if (r.x < s.x + s.width && s.x < r.x + r.width && r.y < s.y + s.height && s.y < r.y + r.height) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题图上的「${ts[i].textContent}」和「${ts[j].textContent}」叠在一起`);
            }
        }
      })
    );
    [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock] = prev;
    return bad;
  };
  startGame(); // 题目的卡片洗好位置才量得了
  hideModal();
  const here = fitAll(false);
  heightLock = 0; // 全屏那一遍量出的最小高度不带进嵌入的那一遍
  const embed = fitAll(true);
  check('现在的窗口下，二十三道题的卡片、图和答错以后的话都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是一句话，下面三张卡片是必然事件、不可能事件、随机事件', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 3 && !board.querySelector('.gq-fig') && board.querySelector('.gq-exp')?.textContent === SORT[0].q && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '想一想，这件事属于哪一类事件？' && actionsEl.querySelector('.gq-choices').classList.contains('is-text'), board.textContent);
  let it = cur();
  check('三张卡片各不相同，对的那张是「不可能事件」', new Set(it.opts.map((o) => o.html)).size === 3 && plain(it.opts[it.ok].html) === '不可能事件', it.opts.map((o) => plain(o.html)).join(' '));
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
  for (let i = 2; i < SORT.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：780 分，出过关心', G.score === 780 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是图 3-1 的转盘和一句话，下面四张卡片', G.round === 1 && board.querySelector('.gq-fig svg.gq-ch-wheel') && board.querySelector('.gq-exp')?.textContent === COMPARE[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '数一数，哪个可能性大？', board.textContent);
  check('四张卡片各不相同，对的那张是「没涂色的区域」', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '没涂色的区域' && it.opts[it.ok].html.includes('gq-w'), it.opts.map((o) => plain(o.html)).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong2].why, text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 840 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 860 && G.idx === 2, String(G.score));
  for (let i = 2; i < COMPARE.length; i++) { seeQ(); pick(cur().ok); }
  check('第二关走完：1460 分，出过关心', G.score === 1460 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上是涂了一个面的骰子和一句话，下面四张卡片是数', G.round === 2 && board.querySelector('.gq-fig.is-bust') && diceMarks(it.fig).filter((m) => m.on).length === 1 && board.querySelector('.gq-exp')?.textContent === DECIDE[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && askEl.textContent === '想一想，该继续还是停止？', it.opts.map((o) => o.html).join(' '));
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
  for (let i = 2; i < DECIDE.length; i++) { seeQ(); pick(cur().ok); }
  check('第三关走完：1940 分，出成绩单', G.score === 1940 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1940') && cardEl.textContent.includes('/ 2300') && G.rs.join() === '780,680,480', G.rs.join());
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === COMPARE[0].title, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? COMPARE[i % 8].title : DECIDE[i % 6].title, note: i % 2 ? COMPARE[i % 8].note : DECIDE[i % 6].note }));
  showEnd();
  const prevH = [gq.style.height, gq.style.minHeight, heightLock];
  heightLock = 0;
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
  // 每一道题都量一遍；顺手记下每题的高度：嵌入模式下一局里高度只长不缩
  const hs = [];
  ROUNDS.forEach((r, ri) =>
    r.items.forEach((_, k) => {
      G.round = ri;
      G.idx = k;
      loadItem();
      seeQ();
      hs.push(gq.getBoundingClientRect().height);
    })
  );
  check('每一题的题干都在答案卡片之上、题图在顶栏之下（按嵌入模式量的）', coveredAll.length === 0, coveredAll.slice(0, 4));
  check('嵌入模式下一局里高度只长不缩', hs.every((h, i) => i === 0 || h >= hs[i - 1] - 1), hs.map((h) => Math.round(h)).join(','));
  document.documentElement.dataset.mode = mode0;
  heightLock = 0; fitHeight();
  return { checks };
});
