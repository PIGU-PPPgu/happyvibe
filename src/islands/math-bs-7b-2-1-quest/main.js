// 相交线与垂线闯关：北师大版七年级下册 2.1「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着学习目标，教学设计写在课页的「教学设计」里。三关都是从四张卡片里点一张，每张错卡片都说了为什么不对：
//   认角 台面上一张图加一句话，用对顶角、补角、余角算出一个角是多少度
//   找垂线 台面上一张图，数有几组互相垂直的线段
//   速算 补角、余角的口算
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { parsePlane, planeSvg } from '../_shared/plane.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成
const M = '\u2212';
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

// ---------- 题目 ----------
// ok 是对的那张卡片，bad 里是另三张和错在哪，note 是点对以后（或者答案亮出来以后）的讲解。
// fig 是台面上的图，和课页的线稿用同一套画法（src/islands/_shared/plane.js）。
// v 是这道题的算法，自测按它把答案重算一遍：
//   认角  vert 对顶角相等；supp 补角；ball3 台球里 ∠3 = 90° − ∠1；ball2 ∠2 = ∠1；ball1 ∠4 = 90° − ∠2，∠1 = ∠2；right 有一个直角时四个都是直角；dist 距离是垂线段的长
//   找垂线  pts、lines、segs 既是画图用的点，也是重数用的：数方向向量点乘为零的线段有几对
//   速算  supp、comp、triple（一个角是它补角的 3 倍）、both（互补又相等）、rest（90° − a 的余角）

/** 一份画图说明和课页 fig plane 的写法一样：几个「键=值」用空格隔开，值里没有空格 */
const specOf = (s) => Object.fromEntries(s.trim().split(/\s+/).map((tok) => [tok.slice(0, tok.indexOf('=')), tok.slice(tok.indexOf('=') + 1)]));
/** 把一份画图说明包成台面上的图 */
const figOf = (spec, pad = 10) => {
  const { svg, box } = planeSvg(parsePlane(specOf(spec)));
  return `<svg class="gq-pf" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};

// 相交的两条直线 a、b，四个角编了号：∠1 在左上，∠2 在右上，∠3 在右下，∠4 在左下；∠1 和 ∠3、∠2 和 ∠4 是对顶角
const CROSS = ['WOU', 'VOW', 'XOV', 'UOX'];
const crossFig = (given) =>
  figOf(
    `pts=U:-2.4,0;V:2.4,0;W:-1.59,1.24;X:1.59,-1.24;O:0,0 hide=O,U,V,W,X lines=UV;WX angs=${CROSS.map((a, i) => `${i + 1}:${a}:${given === i + 1 ? 38 : 14}${given === i + 1 ? ':fill' : ''}`).join(';')} txt=a:-2.75,0.25;b:-1.95,1.5`,
  );
// 台球：库边 DC 在上面，法线 ON 和库边垂直，球路 OA、OB；∠1 = ∠2
const BALL = ['DOA', 'BOC', 'AON', 'NOB'];
const ballFig = (given) =>
  figOf(
    `pts=D:-1.6,0;C:1.6,0;O:0,0,t@16;N:0,-2.2;A:-1.1,-2.2;B:1.1,-2.2 lines=DC;ON segs=OA;OB angs=${BALL.map((a, i) => `${i + 1}:${a}:${given === i + 1 ? 26 : i >= 2 ? 24 : 13}${given === i + 1 ? ':fill' : ''}`).join(';')}`,
  );
const VERT_MIX = '当成补角算了。这里是两条直线相交，相对的角是对顶角。';

const ANGLE = [
  {
    q: '∠1 = 38°，∠3 是多少度？',
    fig: crossFig(1),
    ok: '38°',
    bad: [
      ['142°', '把 ∠3 当成了 ∠1 的补角。∠1 和 ∠3 是对顶角，对顶角相等。'],
      ['52°', '算成了 90° − 38°。那是余角，图里没有直角。'],
      ['76°', '把 38° 加了一倍。对顶角相等，∠3 = ∠1，不是 ∠1 的 2 倍。'],
    ],
    note: '∠1 和 ∠3 是对顶角，对顶角相等，∠3 = ∠1 = 38°。',
    v: { rule: 'vert', a: 38 },
  },
  {
    q: '∠1 = 38°，∠2 是多少度？',
    fig: crossFig(1),
    ok: '142°',
    bad: [
      ['38°', '∠2 和 ∠1 有一条公共边，拼在一起是平角，它们不是对顶角。'],
      ['52°', '算成了 90° − 38°。∠1 和 ∠2 拼成的是平角，180° − 38°。'],
      ['218°', '把两个角加起来了。∠2 = 180° − ∠1，是减不是加。'],
    ],
    note: '∠1 和 ∠2 拼成一个平角，∠2 = 180° − 38° = 142°。它们互为补角。',
    v: { rule: 'supp', a: 38 },
  },
  {
    q: '∠1 = 32°，∠3 是多少度？',
    fig: ballFig(1),
    ok: '58°',
    bad: [
      ['32°', '∠1 和 ∠3 不相等，它们互余。'],
      ['148°', '算成了补角。∠1 和 ∠3 拼成的是直角 ∠DON，不是平角。'],
      ['122°', '把 90° 和 32° 加起来了。∠3 = 90° − ∠1，是减。'],
    ],
    note: 'ON 和 DC 垂直，∠1 + ∠3 = 90°，∠3 = 90° − 32° = 58°。它们互为余角。',
    v: { rule: 'ball3', a: 32 },
  },
  {
    q: '∠1 = 32°，∠2 是多少度？',
    fig: ballFig(1),
    ok: '32°',
    bad: [
      ['58°', '58° 是 ∠3。球撞在库边上反弹，∠2 和 ∠1 是相等的角。'],
      ['148°', '∠1 和 ∠2 不拼在一起，不是补角。反弹前后两个角相等。'],
      ['64°', '把 ∠1 加了一倍。∠2 = ∠1，不是 2 倍。'],
    ],
    note: '球从库边反弹，∠2 = ∠1 = 32°。',
    v: { rule: 'ball2', a: 32 },
  },
  {
    q: '∠4 = 25°，∠1 是多少度？',
    fig: ballFig(4),
    ok: '65°',
    bad: [
      ['25°', '∠4 和 ∠1 不相等。先算 ∠2：∠2 和 ∠4 拼成直角。'],
      ['155°', '算成了 180° − 25°。∠2 和 ∠4 拼成的是直角，90° − 25°。'],
      ['75°', '90 − 25 算错了，是 65。'],
    ],
    note: '∠2 + ∠4 = 90°，∠2 = 65°；∠1 = ∠2，所以 ∠1 = 65°。',
    v: { rule: 'ball1', a: 25 },
  },
  {
    q: '两条直线相交，∠1 = 90°。∠3 是多少度？',
    fig: figOf('pts=U:-2.378,0.773;V:2.378,-0.773;W:-0.494,-1.522;X:0.494,1.522;O:0,0 hide=O,U,V,W,X lines=UV;WX rights=WOU angs=2:VOW:14;3:XOV:14;4:UOX:14 txt=a:-2.7,0.5;b:-0.2,1.8;1:-0.62,-0.34'),
    ok: '90°',
    bad: [
      ['180°', '∠3 是一个角，这里要小于 180°。'],
      ['45°', '把 90° 平分成两半没有道理。'],
      ['270°', '角按小于 180° 的那一侧算，∠3 = 90°。'],
    ],
    note: '有一个角是直角，两条直线就垂直，四个角都是直角。∠3 = 180° − 90° = 90°。',
    v: { rule: 'right', a: 90 },
  },
  {
    q: '∠1 = 70°，∠2 + ∠3 是多少度？',
    fig: figOf('pts=A:-2.2,1;B:2.2,-1;C:-0.5,2.2;D:0.5,-2.2;O:0,0,lb@26;E:1.6,1.2 lines=AB;CD segs=OE angs=1:AOC:30:fill;2:COE:14;3:EOB:14'),
    ok: '110°',
    bad: [
      ['70°', '∠2 + ∠3 就是 ∠BOC，它和 ∠1 不相等。'],
      ['20°', '70° + 20° 是 90°，可 ∠BOC 和 ∠1 拼成的是平角。'],
      ['250°', '加起来了。∠BOC = 180° − ∠1。'],
    ],
    note: '射线 OE 把 ∠BOC 分成 ∠2 和 ∠3，∠2 + ∠3 = ∠BOC。∠BOC 和 ∠1 拼成平角：180° − 70° = 110°。',
    v: { rule: 'supp', a: 70 },
  },
  {
    q: '∠4 = 125°，∠2 是多少度？',
    fig: crossFig(4),
    ok: '125°',
    bad: [
      ['55°', VERT_MIX],
      ['35°', '算成了 90° − 125° 的绝对值。这里是补角，180° − 125°。'],
      ['235°', '加起来了。对顶角相等，∠2 = ∠4。'],
    ],
    note: '∠2 和 ∠4 是对顶角，∠2 = ∠4 = 125°。',
    v: { rule: 'vert', a: 125 },
  },
  {
    q: '∠4 = 125°，∠3 是多少度？',
    fig: crossFig(4),
    ok: '55°',
    bad: [
      ['125°', '∠4 成对顶角的是 ∠2，不是 ∠3。∠3 和 ∠4 拼成一个平角。'],
      ['35°', '算成了余角。这里是补角，180° − 125°。'],
      ['235°', '加起来了。∠3 = 180° − ∠4。'],
    ],
    note: '∠3 和 ∠4 拼成一个平角，∠3 = 180° − 125° = 55°。',
    v: { rule: 'supp', a: 125 },
  },
  {
    q: 'PO = 2.4 厘米，PA = 3.1 厘米，PB = 3.5 厘米。点 P 到直线 l 的距离是多少？',
    fig: figOf('pts=U:-2.6,0;V:2.6,0;A:-2,0;B:-0.8,0;C:1.6,0;P:0.6,2.2;O:0.6,0,b hide=U,V lines=UV segs=PA;PB;PO;PC rights=POC txt=l:2.85,0.25'),
    ok: '2.4 厘米',
    bad: [
      ['3.1 厘米', 'PA 是斜着连的线段，比 PO 长。点到直线的距离是垂线段的长。'],
      ['3.5 厘米', 'PB 是斜着连的线段，比 PO 长。点到直线的距离是垂线段的长。'],
      ['9 厘米', '把三条线段加起来了。距离是垂线段 PO 的长。'],
    ],
    note: 'PO⊥l，垂线段 PO 最短，它的长 2.4 厘米就是点 P 到直线 l 的距离。',
    v: { rule: 'dist', a: 2.4 },
  },
];

// 第二关：每个题目的点、线段既用来画图，也用来重数
const perpItem = (pts, lines, segs, extra, ok, bad, note) => {
  // pts=O:0,0;A:2,0 这样的写法，名字后面还可能带着名字写在哪边（,t@16），只取坐标
  const P = {};
  for (const one of pts.split(';')) {
    const m = one.match(/^([A-Za-z]):(-?[\d.]+),(-?[\d.]+)/);
    if (m) P[m[1]] = [Number(m[2]), Number(m[3])];
  }
  const dir = (nm) => {
    const [x, y] = P[nm[0]], [u, v] = P[nm[1]];
    return [u - x, v - y];
  };
  return {
    q: '图中共有几组互相垂直的线段？',
    fig: figOf(`pts=${pts} ${lines ? `lines=${lines.join(';')} ` : ''}${segs.length ? `segs=${segs.join(';')} ` : ''}${extra}`.trim()),
    ok: `${ok} 组`,
    bad: bad.map(([n, why]) => [`${n} 组`, why]),
    note,
    v: { segs: [...lines, ...segs].map(dir) },
  };
};
const PERP = [
  perpItem(
    'O:0,0;A:2,0;B:0,2;C:-1,1', [], ['OA', 'OB', 'OC'], 'grid=8x6',
    1,
    [
      [2, 'OC 是斜着画的，它和 OA、OB 都不垂直：横 1 格、竖 1 格，和横平竖直的线不成直角。'],
      [3, '只有 OA 和 OB 这一组：横平竖直，在 O 点成直角。'],
      [0, 'OA 是横的、OB 是竖的，它们在 O 点互相垂直。'],
    ],
    '只有 OA⊥OB。OC 斜着画，和另外两条都不成直角。',
  ),
  perpItem(
    'O:0,0;A:2,0;B:0,2;C:-1,1;D:1,1', [], ['OA', 'OB', 'OC', 'OD'], 'grid=8x6',
    2,
    [
      [1, '斜着的两条 OC、OD 也垂直：一条向左上、一条向右上，在 O 点成直角。'],
      [3, 'OC 和 OA 不垂直，OC 和 OB 也不垂直。'],
      [4, '数重复了，或者把斜的和横的、竖的也算上了。'],
    ],
    'OA⊥OB 一组，OC⊥OD 一组：两条斜线「×」形交叉，也是互相垂直的。',
  ),
  perpItem(
    'A:-2,-1;B:2,-1;C:2,1;D:-2,1', [], ['AB', 'BC', 'CD', 'DA'], 'grid=8x6',
    4,
    [
      [2, '长方形有四个角，每个角的两条边都互相垂直。'],
      [0, '长方形的四个角都是直角，相邻的两条边都垂直。'],
      [8, '每条边只和两头相邻的两条边垂直，不和对面的边垂直。'],
    ],
    '长方形的四个角都是直角：AB⊥BC、BC⊥CD、CD⊥DA、DA⊥AB，四组。',
  ),
  perpItem(
    'D:-1.6,0;C:1.6,0;O:0,0,t@16;N:0,-2.2;A:-1.1,-2.2;B:1.1,-2.2', ['DC'], ['ON', 'OA', 'OB'], '',
    1,
    [
      [2, '两条球路 OA、OB 不垂直，它们只是对称。'],
      [0, '法线 ON 和库边 DC 垂直，这是一组。'],
      [3, 'OA 和 DC、OB 和 DC 都是斜着相交，不成直角。'],
    ],
    '只有 ON⊥DC。两条球路和库边都是斜着相交的。',
  ),
  perpItem(
    'A:-1.5,-1.5;B:1.5,-1.5;C:1.5,1.5;D:-1.5,1.5;O:0,0', [], ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'], 'grid=8x6@0,0 hide=O',
    5,
    [
      [4, '四条边有四组，两条对角线 AC、BD 也互相垂直，再加一组。'],
      [6, '对角线和边不垂直：AC 斜着穿过正方形，和每条边都是 45°。'],
      [8, '对角线只和另一条对角线垂直，不和边垂直。'],
    ],
    '正方形四个角是直角，四组；两条对角线 AC、BD 也互相垂直，一共五组。',
  ),
  perpItem(
    'O:0,0;A:2,0;B:0,1.5;C:0,-1.5;M:1,-1;N:1,1', [], ['OA', 'OB', 'OC', 'MN'], 'grid=8x6',
    3,
    [
      [2, '还有一条竖着的 MN，它和 OA 也垂直。'],
      [4, 'OB 和 OC 在同一条竖线上，是同一条线的两段，不算互相垂直。'],
      [1, '竖着的线有三条：OB、OC、MN，每一条都和横着的 OA 垂直。'],
    ],
    'OA⊥OB、OA⊥OC、OA⊥MN，三组。OB、OC、MN 互相平行，不算。',
  ),
  perpItem(
    'A:-2,-1;B:2,-1;C:-2,1;D:-1.2,0.6,r', [], ['AB', 'BC', 'CA', 'AD'], 'rights=BAC;ADB',
    2,
    [
      [1, '还有一组：AD 是 BC 边上的高，AD⊥BC。'],
      [3, 'AD 和 AB 不垂直，AD 和 AC 也不垂直。'],
      [0, 'AB⊥AC 是一组，高 AD⊥BC 是一组。'],
    ],
    'AB⊥AC，一组；AD 是 BC 边上的高，AD⊥BC，又一组。',
  ),
];

const SPEED = [
  {
    q: '∠1 = 65°，它的补角是多少度？',
    ok: '115°',
    bad: [
      ['25°', '25° 是余角，90° − 65°。补角是 180° − 65°。'],
      ['65°', '补角和原来的角加起来是 180°，不会相等（除非是 90°）。'],
      ['245°', '加起来了。补角 = 180° − 这个角。'],
    ],
    note: '补角：180° − 65° = 115°。',
    v: { rule: 'supp', a: 65 },
  },
  {
    q: '∠A = 27°，它的余角是多少度？',
    ok: '63°',
    bad: [
      ['153°', '153° 是补角，180° − 27°。余角是 90° − 27°。'],
      ['27°', '27° + 27° = 54°，不是 90°。'],
      ['117°', '加起来了。余角 = 90° − 这个角。'],
    ],
    note: '余角：90° − 27° = 63°。',
    v: { rule: 'comp', a: 27 },
  },
  {
    q: '一个角是它的补角的 3 倍，这个角是多少度？',
    ok: '135°',
    bad: [
      ['60°', '180° ÷ 3 = 60° 是把两个角当成一样大了。'],
      ['45°', '45° 是补角。这个角是补角的 3 倍，要再乘 3。'],
      ['90°', '90° 的补角还是 90°，不是 3 倍。'],
    ],
    note: '这个角和补角合起来 180°，又是补角的 3 倍：180° ÷ 4 = 45°，45° × 3 = 135°。',
    v: { rule: 'triple', a: 180 },
  },
  {
    q: '∠1 和 ∠2 互为补角，∠1 = ∠2。∠1 是多少度？',
    ok: '90°',
    bad: [
      ['180°', '180° 是两个角加起来的度数。'],
      ['45°', '180° 平分成两份，每份是 90°，不是 45°。'],
      ['100°', '100° + 100° = 200°，不是 180°。'],
    ],
    note: '∠1 + ∠2 = 180°，∠1 = ∠2，∠1 = 180° ÷ 2 = 90°。',
    v: { rule: 'both', a: 180 },
  },
  {
    q: '∠α = 90° − 35°，∠α 的余角是多少度？',
    ok: '35°',
    bad: [
      ['55°', '55° 是 ∠α 自己，90° − 35° = 55°。问的是它的余角。'],
      ['145°', '145° 是 ∠α 的补角。'],
      ['125°', '∠α 的余角要和 55° 加起来等于 90°，不是 180°。'],
    ],
    note: '∠α = 90° − 35° = 55°，余角 = 90° − 55° = 35°。也可以直接看：∠α 和 35° 加起来正好是 90°。',
    v: { rule: 'rest', a: 35 },
  },
];

const ROUNDS = [
  { name: '认角', blurb: '看图，用对顶角、补角、余角算出一个角', ask: '算一算，是多少度？', items: [] },
  { name: '找垂线', blurb: '数一数图里有几组互相垂直的线段', ask: '数一数，有几组？', text: true, items: [] },
  { name: '速算', blurb: '补角、余角，口算', ask: '算一算，是多少度？', items: [] },
];
const LISTS = [ANGLE, PERP, SPEED];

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
/** 台面上是一张图和一句话（速算那一关没有图），下面是一排四张卡片 */
function renderPick() {
  const it = cur(), r = ROUNDS[G.round];
  board.innerHTML = `${it.fig ? `<div class="gq-fig">${it.fig}</div>` : ''}<div class="gq-exp">${tight(it.q)}</div>`;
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
    <h1>相交线与垂线闯关</h1>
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

// ---------- 自测里核对题目用的小工具 ----------

/** 卡片上的数：38°、2.4 厘米、3 组，都取出 38、2.4、3 */
const numOf = (html) => Number(String(html).replace(/[^\d.]/g, ''));
/** 方向向量点乘为零的两条线段互相垂直；数一共几对 */
function perpCount(segs) {
  let c = 0;
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const L = Math.hypot(...segs[i]) * Math.hypot(...segs[j]);
      if (L && Math.abs(segs[i][0] * segs[j][0] + segs[i][1] * segs[j][1]) / L < 1e-6) c++;
    }
  return c;
}
/** 按题目写的算法，把答案重算一遍 */
const RULES = {
  vert: (a) => a,
  supp: (a) => 180 - a,
  comp: (a) => 90 - a,
  ball3: (a) => 90 - a,
  ball2: (a) => a,
  ball1: (a) => 90 - a,
  right: () => 90,
  dist: (a) => a,
  triple: (a) => (a / 4) * 3,
  both: (a) => a / 2,
  rest: (a) => a,
};
const expect = (v) => (v.segs ? perpCount(v.segs) : RULES[v.rule](v.a));

// ---------- 截图摆位 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, LISTS, cur, startGame, go, pick, askRestart, expect,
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
      G.log = [{ title: ANGLE[0].q, note: ANGLE[0].note }, { title: PERP[0].q, note: PERP[0].note }, { title: SPEED[1].q, note: SPEED[1].note }];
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
  /** 题目里点名的 ∠1、∠3 这些角，图上都得有这个编号 */
  const named = (it) => [...it.q.matchAll(/∠(\d)/g)].map((m) => m[1]).every((d) => it.fig.includes(`>${d}<`));

  // ---------- 题目本身：把每一道题的答案重算一遍 ----------
  let bad = [];
  ANGLE.forEach((it, k) => {
    try {
      if (numOf(it.ok) !== expect(it.v)) bad.push(`第 ${k + 1} 题的答案不对`);
      for (const [html] of it.bad) if (numOf(html) === expect(it.v)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (new Set(cardsOf(it)).size !== 4 || it.bad.length !== 3) bad.push(`第 ${k + 1} 题的卡片有重复或者不是四张`);
      if (it.bad.some((x) => x[1].length < 8) || !it.note) bad.push(`第 ${k + 1} 题没写清为什么`);
      if (!it.fig || !it.fig.includes('<svg') || !named(it)) bad.push(`第 ${k + 1} 题的图缺了题目里点名的角`);
      if (it.ok !== `${expect(it.v)}${it.v.rule === 'dist' ? ' 厘米' : '°'}`) bad.push(`第 ${k + 1} 题的卡片没带单位`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第一关十道题：答案按对顶角、补角、余角重算都对，三张错卡片都是错的、各不相同，图上有题目点名的角', ANGLE.length === 10 && !bad.length, bad.join('；'));
  bad = [];
  PERP.forEach((it, k) => {
    try {
      if (numOf(it.ok) !== perpCount(it.v.segs)) bad.push(`第 ${k + 1} 题的组数不对`);
      for (const [html] of it.bad) if (numOf(html) === perpCount(it.v.segs)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (new Set(cardsOf(it)).size !== 4) bad.push(`第 ${k + 1} 题的卡片有重复`);
      if (it.bad.some((x) => x[1].length < 8) || !it.note) bad.push(`第 ${k + 1} 题没写清为什么`);
      if (it.ok !== `${perpCount(it.v.segs)} 组` || it.bad.some(([h]) => !/^\d+ 组$/.test(h))) bad.push(`第 ${k + 1} 题的卡片没写成几组`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第二关七道题：按线段的方向向量重数，组数都对，错卡片都是错的、各不相同', PERP.length === 7 && !bad.length, bad.join('；'));
  bad = [];
  SPEED.forEach((it, k) => {
    try {
      if (numOf(it.ok) !== expect(it.v)) bad.push(`第 ${k + 1} 题的答案不对`);
      for (const [html] of it.bad) if (numOf(html) === expect(it.v)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (new Set(cardsOf(it)).size !== 4) bad.push(`第 ${k + 1} 题的卡片有重复`);
      if (it.bad.some((x) => x[1].length < 8) || !it.note || it.fig) bad.push(`第 ${k + 1} 题没写清为什么，或者速算带了图`);
      if (it.ok !== `${expect(it.v)}°`) bad.push(`第 ${k + 1} 题的卡片没带度`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第三关五道题：补角、余角口算的答案都对，三张错卡片都是错的、各不相同', SPEED.length === 5 && !bad.length, bad.join('；'));
  // 重数的规矩本身：正方形的邻边垂直、对角线互相垂直、对角线和边不垂直；同一条线上的两段不算
  check('重数的规矩：正方形四条边四组，加两条对角线五组；同一直线上的两段不算', perpCount([[1, 0], [0, 1], [-1, 0], [0, -1]]) === 4 && perpCount([[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1]]) === 5 && perpCount([[1, 0], [2, 0], [0, 1]]) === 2);
  check('认角的规矩：对顶角相等，补角 180° 减，余角 90° 减，台球里 ∠4 = 25° 时 ∠1 = 65°', expect({ rule: 'vert', a: 38 }) === 38 && expect({ rule: 'supp', a: 38 }) === 142 && expect({ rule: 'comp', a: 27 }) === 63 && expect({ rule: 'ball1', a: 25 }) === 65 && expect({ rule: 'triple', a: 180 }) === 135);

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
        if (gq.scrollHeight > gq.clientHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题挤出了台面`);
        clipped().forEach((t) => bad.push(`第 ${ri + 1} 关第 ${k + 1} 题「${t}」伸出按钮`));
        // 图上的每个字都在图里，没被裁掉
        const svg = board.querySelector('.gq-pf');
        if (svg) {
          const vb = svg.viewBox.baseVal;
          [...svg.querySelectorAll('text')].forEach((t) => {
            const b = t.getBBox();
            if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) bad.push(`第 ${ri + 1} 关第 ${k + 1} 题图上的「${t.textContent}」伸出图`);
          });
        }
      })
    );
    [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock] = prev;
    return bad;
  };
  startGame(); // 题目的卡片洗好位置才量得了
  hideModal();
  const here = fitAll(false);
  const embed = fitAll(true);
  check('现在的窗口下，二十二道题的卡片和图都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是题图和一句话，下面四张卡片', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-fig svg') && board.querySelector('.gq-exp')?.textContent === ANGLE[0].q && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '算一算，是多少度？', askEl.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张是 38°', new Set(it.opts.map((o) => o.html)).size === 4 && it.opts[it.ok].html === '38°', it.opts.map((o) => o.html).join(' '));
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
  for (let i = 2; i < ANGLE.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是方格纸的图，问有几组，四张卡片写着几组', G.round === 1 && board.querySelector('.gq-fig svg') && board.querySelector('.gq-exp')?.textContent === PERP[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '数一数，有几组？', board.textContent);
  check('四张卡片各不相同，对的那张是 1 组', new Set(it.opts.map((o) => o.html)).size === 4 && it.opts[it.ok].html === '1 组', it.opts.map((o) => o.html).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说不是这个数的道理', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong2].why, text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 940 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 960 && G.idx === 2, String(G.score));
  for (let i = 2; i < PERP.length; i++) { seeQ(); pick(cur().ok); }
  check('第二关走完：1460 分，出过关心', G.score === 1460 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上没有图，只有一句话，下面四张卡片是度数', G.round === 2 && !board.querySelector('.gq-fig') && board.querySelector('.gq-exp')?.textContent === SPEED[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && !actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '算一算，是多少度？', it.opts.map((o) => o.html).join(' '));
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
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === PERP[0].q, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? PERP[i % 7].q : ANGLE[i % 10].q, note: i % 2 ? PERP[i % 7].note : ANGLE[i % 10].note }));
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
