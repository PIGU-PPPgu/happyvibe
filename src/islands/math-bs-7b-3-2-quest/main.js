// 频率闯关：北师大版七年级下册第三章第 2 节「动手」里的闯关小件，三关：算频率、读图估概率、辨一辨。
// 引擎和前面几节的闯关是同一套：每题 100 分，答错一次扣 40，错两次答案亮出来；不计时；成绩单列出答错过的题和要点。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg, parseChance } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成

// ---------- 题目 ----------
// ok 是对的那张卡片，bad 里是另几张和错在哪，note 是点对以后（或者答案亮出来以后）的讲解。
// fig 是台面上的图，和课页的线稿用同一套画法（src/islands/_shared/chance.js）。
// v 是这道题的数据，自测按它把答案重算一遍。

/** 把一份画图说明包成台面上的图。高度按图的种类定（样式表里窄屏再缩） */
const FIG_H = { cap: 6, coin: 7, freq: 20 };
const figOf = (spec, pad = 8) => {
  const kind = spec.trim().split(/\s+/)[0];
  const { svg, box } = chanceSvg(kind, parseChance(spec.slice(spec.indexOf(kind) + kind.length)));
  return `<svg class="gq-pf gq-ch gq-ch-${kind}" style="--ch-h:${FIG_H[kind]}rem" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};

// ---------- 第一关：算频率 ----------
// rule 是 freq 的：按 n、m 把频率重算一遍；rule 是 count 的：按频率 f 和 n 把次数重算一遍
const CALC = [
  {
    q: '抛瓶盖 20 次，盖口向上 9 次。盖口向上的频率是多少？',
    title: '抛瓶盖 20 次',
    data: [['试验总次数 n', '20'], ['盖口向上的次数 m', '9']],
    ok: '0.45',
    bad: [
      ['9', '∵ 9 是盖口向上的次数，∴ 不是频率；频率要用次数除以试验总次数 20。'],
      ['0.55', '∵ 盖口向下 11 次，11 ÷ 20 = 0.55，∴ 0.55 是盖口向下的频率。'],
      ['0.045', '∵ 9 ÷ 20 = 0.45，∴ 不是 0.045，小数点挪了一位。'],
    ],
    note: '∵ 试验总次数 20，盖口向上 9 次，∴ 盖口向上的频率是 9 ÷ 20 = 0.45。',
    v: { rule: 'freq', n: 20, m: 9 },
  },
  {
    q: '抛瓶盖 40 次，盖口向上 26 次。盖口向上的频率是多少？',
    title: '抛瓶盖 40 次',
    data: [['试验总次数 n', '40'], ['盖口向上的次数 m', '26']],
    ok: '0.65',
    bad: [
      ['26', '∵ 26 是盖口向上的次数，∴ 不是频率；频率要用次数除以试验总次数 40。'],
      ['0.35', '∵ 盖口向下 14 次，14 ÷ 40 = 0.35，∴ 0.35 是盖口向下的频率。'],
      ['6.5', '∵ 26 ÷ 40 = 0.65，∴ 不是 6.5，小数点挪了一位；频率也不会大于 1。'],
    ],
    note: '∵ 试验总次数 40，盖口向上 26 次，∴ 盖口向上的频率是 26 ÷ 40 = 0.65。',
    v: { rule: 'freq', n: 40, m: 26 },
  },
  {
    q: '掷硬币 50 次，正面朝下 23 次。正面朝下的频率是多少？',
    title: '掷硬币 50 次',
    data: [['试验总次数 n', '50'], ['正面朝下的次数 m', '23']],
    ok: '0.46',
    bad: [
      ['23', '∵ 23 是正面朝下的次数，∴ 不是频率；频率要用次数除以试验总次数 50。'],
      ['0.54', '∵ 正面朝上 27 次，27 ÷ 50 = 0.54，∴ 0.54 是正面朝上的频率。'],
      ['0.046', '∵ 23 ÷ 50 = 0.46，∴ 不是 0.046，小数点挪了一位。'],
    ],
    note: '∵ 试验总次数 50，正面朝下 23 次，∴ 正面朝下的频率是 23 ÷ 50 = 0.46。',
    v: { rule: 'freq', n: 50, m: 23 },
  },
  {
    q: '在 200 次重复试验中，事件 A 发生了 150 次。事件 A 发生的频率是多少？',
    title: '事件 A 发生了 150 次',
    data: [['试验总次数 n', '200'], ['事件 A 发生的次数 m', '150']],
    ok: '0.75',
    bad: [
      ['150', '∵ 150 是事件 A 发生的次数，∴ 不是频率；频率要用次数除以试验总次数 200。'],
      ['0.25', '∵ 事件 A 没发生 50 次，50 ÷ 200 = 0.25，∴ 0.25 是事件 A 没发生的频率。'],
      ['0.075', '∵ 150 ÷ 200 = 0.75，∴ 不是 0.075，小数点挪了一位。'],
    ],
    note: '∵ 试验总次数 200，事件 A 发生 150 次，∴ 事件 A 发生的频率是 150 ÷ 200 = 0.75。',
    v: { rule: 'freq', n: 200, m: 150 },
  },
  {
    q: '抽查 500 个乒乓球，其中 414 个是优等品。优等品的频率是多少？',
    title: '抽查 500 个乒乓球',
    data: [['抽查的总数 n', '500'], ['优等品的个数 m', '414']],
    ok: '0.828',
    bad: [
      ['414', '∵ 414 是优等品的个数，∴ 不是频率；频率要用个数除以抽查的总数 500。'],
      ['0.172', '∵ 不是优等品的有 86 个，86 ÷ 500 = 0.172，∴ 0.172 是不是优等品的频率。'],
      ['0.0828', '∵ 414 ÷ 500 = 0.828，∴ 不是 0.0828，小数点挪了一位。'],
    ],
    note: '∵ 抽查 500 个，优等品 414 个，∴ 优等品的频率是 414 ÷ 500 = 0.828。',
    v: { rule: 'freq', n: 500, m: 414 },
  },
  {
    q: '抛瓶盖 80 次，盖口向上 52 次。盖口向上的频率是多少？',
    title: '抛瓶盖 80 次',
    data: [['试验总次数 n', '80'], ['盖口向上的次数 m', '52']],
    ok: '0.65',
    bad: [
      ['52', '∵ 52 是盖口向上的次数，∴ 不是频率；频率要用次数除以试验总次数 80。'],
      ['0.35', '∵ 盖口向下 28 次，28 ÷ 80 = 0.35，∴ 0.35 是盖口向下的频率。'],
      ['0.065', '∵ 52 ÷ 80 = 0.65，∴ 不是 0.065，小数点挪了一位。'],
    ],
    note: '∵ 试验总次数 80，盖口向上 52 次，∴ 盖口向上的频率是 52 ÷ 80 = 0.65。',
    v: { rule: 'freq', n: 80, m: 52 },
  },
  {
    q: '抛瓶盖 50 次，盖口向上的频率是 0.7。盖口向上的次数是多少？',
    title: '频率 0.7，次数是多少',
    data: [['试验总次数 n', '50'], ['盖口向上的频率', '0.7']],
    ok: '35',
    bad: [
      ['0.7', '∵ 0.7 是频率，∴ 不是次数；次数要用频率乘试验总次数 50。'],
      ['30', '∵ 50 × 0.7 = 35，∴ 30 不是；30 是盖口向下的次数，50 − 35 = 30。'],
      ['70', '∵ 0.7 × 100 = 70，可试验总次数是 50 不是 100，∴ 不是 70。'],
    ],
    note: '∵ 频率是次数和试验总次数的比，∴ 盖口向上的次数是 50 × 0.7 = 35。',
    v: { rule: 'count', n: 50, f: 0.7 },
  },
  {
    q: '射击 1 000 次，击中靶心的频率是 0.861。击中靶心多少次？',
    title: '频率 0.861，次数是多少',
    data: [['射击总次数 n', '1 000'], ['击中靶心的频率', '0.861']],
    ok: '861',
    bad: [
      ['0.861', '∵ 0.861 是频率，∴ 不是次数；次数要用频率乘射击总次数 1 000。'],
      ['139', '∵ 1 000 × 0.861 = 861，∴ 139 不是；139 是没击中靶心的次数，1 000 − 861 = 139。'],
      ['8 610', '∵ 0.861 × 1 000 = 861，∴ 不是 8 610，多乘了一个 10。'],
    ],
    note: '∵ 频率是次数和射击总次数的比，∴ 击中靶心 1 000 × 0.861 = 861 次。',
    v: { rule: 'count', n: 1000, f: 0.861 },
  },
];

// ---------- 第二关：读图估概率 ----------
// ns、vals 是折线上的点（和图上画的一样）；k 是估概率时看最后几个点：它们的平均数离对的那张卡片上的数不超过 0.005
const READ = [
  {
    q: '全班的抛瓶盖试验累计到 400 次，盖口向上的频率如图。估计盖口向上的概率约为多少？',
    title: '抛瓶盖：估计概率',
    fig: figOf('freq n=40,80,120,160,200,240,280,320,360,400 vals=0.525,0.65,0.617,0.631,0.605,0.608,0.604,0.606,0.603,0.605 ylabel=盖口向上的频率'),
    ok: '0.6',
    bad: [
      ['0.5', '∵ 从 200 次起频率都在 0.6 附近，没有往 0.5 靠，∴ 不是 0.5。'],
      ['0.4', '∵ 0.4 附近摆动的是盖口向下的频率，∴ 盖口向上的概率不是 0.4。'],
      ['0.8', '∵ 频率最高只到 0.65，没有到 0.8 附近，∴ 不是 0.8。'],
    ],
    note: '∵ 从 200 次起，盖口向上的频率是 0.605、0.608、0.604、0.606、0.603、0.605，都在 0.6 附近摆动，∴ 估计盖口向上的概率约为 0.6。',
    v: { rule: 'est', ns: [40, 80, 120, 160, 200, 240, 280, 320, 360, 400], vals: [0.525, 0.65, 0.617, 0.631, 0.605, 0.608, 0.604, 0.606, 0.603, 0.605], k: 2 },
  },
  {
    q: '某射击运动员射击 n 次时击中靶心的频率如图。估计他射击一次击中靶心的概率约为多少？',
    title: '射击：估计概率',
    fig: figOf('freq n=10,20,50,100,200,500,1000 vals=0.9,0.8,0.82,0.88,0.84,0.858,0.861 ylabel=击中靶心的频率'),
    ok: '0.86',
    bad: [
      ['0.9', '∵ 0.9 是只射 10 次时的频率，∴ 次数太少，不能拿它估计概率。'],
      ['0.5', '∵ 频率一直在 0.8 以上，没有往 0.5 靠，∴ 不是 0.5。'],
      ['1', '∵ 频率是 0.86 左右，没有到 1 附近，∴ 他不是每次都击中，概率不是 1。'],
    ],
    note: '∵ 射击 200、500、1 000 次时，击中靶心的频率是 0.84、0.858、0.861，在 0.86 附近摆动，∴ 估计击中靶心的概率约为 0.86。',
    v: { rule: 'est', ns: [10, 20, 50, 100, 200, 500, 1000], vals: [0.9, 0.8, 0.82, 0.88, 0.84, 0.858, 0.861], k: 2 },
  },
  {
    q: '全班的掷硬币试验累计到 400 次，正面朝上的频率如图。估计正面朝上的概率约为多少？',
    title: '掷硬币：估计概率',
    fig: figOf('freq n=40,80,120,160,200,240,280,320,360,400 vals=0.575,0.55,0.475,0.519,0.505,0.496,0.511,0.497,0.506,0.498 ylabel=正面朝上的频率'),
    ok: '0.5',
    bad: [
      ['0.6', '∵ 从 200 次起频率在 0.5 附近，没有到 0.6，∴ 不是 0.6。'],
      ['0.4', '∵ 频率在 0.5 上下摆动，没有往 0.4 靠，∴ 不是 0.4。'],
      ['0.45', '∵ 前 120 次的频率是 0.575、0.55、0.475，上下摆动，稳定以后在 0.5 附近，∴ 不是 0.45。'],
    ],
    note: '∵ 从 200 次起，正面朝上的频率是 0.505、0.496、0.511、0.497、0.506、0.498，在 0.5 附近摆动，∴ 估计正面朝上的概率约为 0.5。',
    v: { rule: 'est', ns: [40, 80, 120, 160, 200, 240, 280, 320, 360, 400], vals: [0.575, 0.55, 0.475, 0.519, 0.505, 0.496, 0.511, 0.497, 0.506, 0.498], k: 2 },
  },
  {
    q: '抽查某批乒乓球 n 个时优等品的频率如图。从这批乒乓球里任意取一个，它是优等品的概率约为多少？',
    title: '乒乓球：估计概率',
    fig: figOf('freq n=10,20,50,100,200,500,1000 vals=0.7,0.8,0.86,0.81,0.82,0.828,0.825 ylabel=优等品的频率'),
    ok: '0.83',
    bad: [
      ['0.7', '∵ 0.7 是只抽 10 个时的频率，∴ 次数太少，不能拿它估计概率。'],
      ['0.86', '∵ 0.86 是抽 50 个时的频率，∴ 后来频率落到了 0.82 到 0.83 之间，不是 0.86。'],
      ['1', '∵ 频率是 0.83 左右，∴ 抽查里出现了不是优等品的球，概率不是 1。'],
    ],
    note: '∵ 抽查 200、500、1 000 个时，优等品的频率是 0.82、0.828、0.825，在 0.83 附近摆动，∴ 估计优等品的概率约为 0.83。',
    v: { rule: 'est', ns: [10, 20, 50, 100, 200, 500, 1000], vals: [0.7, 0.8, 0.86, 0.81, 0.82, 0.828, 0.825], k: 2 },
  },
  {
    q: '某班 40 名学生每人抛 10 次瓶盖，累计的盖口向上的频率如图。估计盖口向上的概率约为多少？',
    title: '40 名学生：估计概率',
    fig: figOf('freq n=40,80,120,160,200,240,280,320,360,400 vals=0.65,0.625,0.658,0.6875,0.675,0.675,0.679,0.675,0.675,0.675 ylabel=盖口向上的频率'),
    ok: '0.675',
    bad: [
      ['0.5', '∵ 频率一直在 0.6 以上，没有往 0.5 靠，∴ 不是 0.5。'],
      ['0.6', '∵ 稳定以后的频率是 0.675，比 0.6 高，∴ 不是 0.6。'],
      ['0.9', '∵ 频率最高只到 0.6875，没有到 0.9 附近，∴ 不是 0.9。'],
    ],
    note: '∵ 从 200 次起，盖口向上的频率是 0.675、0.675、0.679、0.675、0.675、0.675，几乎不动了，∴ 估计盖口向上的概率约为 0.675。',
    v: { rule: 'est', ns: [40, 80, 120, 160, 200, 240, 280, 320, 360, 400], vals: [0.65, 0.625, 0.658, 0.6875, 0.675, 0.675, 0.679, 0.675, 0.675, 0.675], k: 2 },
  },
  {
    q: '抛一枚图钉 n 次时钉尖朝上的频率如图。估计钉尖朝上的概率约为多少？',
    title: '图钉：估计概率',
    fig: figOf('freq n=50,100,200,400,800 vals=0.46,0.395,0.41,0.4025,0.40125 ylabel=钉尖朝上的频率'),
    ok: '0.4',
    bad: [
      ['0.5', '∵ 频率在 0.4 附近，没有往 0.5 靠，∴ 不是 0.5。'],
      ['0.6', '∵ 频率最高只到 0.46，没有到 0.6 附近，∴ 不是 0.6。'],
      ['0.04', '∵ 稳定以后的频率在 0.4 附近，∴ 不是 0.04，小数点挪了一位。'],
    ],
    note: '∵ 从 200 次起，钉尖朝上的频率是 0.41、0.4025、0.40125，在 0.4 附近摆动，∴ 估计钉尖朝上的概率约为 0.4。',
    v: { rule: 'est', ns: [50, 100, 200, 400, 800], vals: [0.46, 0.395, 0.41, 0.4025, 0.40125], k: 2 },
  },
  {
    q: '播下 n 粒同一种种子时发芽的频率如图。估计这种种子发芽的概率约为多少？',
    title: '种子发芽：估计概率',
    fig: figOf('freq n=100,300,500,1000 vals=0.86,0.893,0.898,0.901 ylabel=发芽的频率'),
    ok: '0.9',
    bad: [
      ['0.86', '∵ 0.86 是只播 100 粒时的频率，∴ 后来频率往上走，稳定在 0.9 附近。'],
      ['1', '∵ 频率是 0.9 左右，∴ 有不发芽的种子，概率不是 1。'],
      ['0.09', '∵ 稳定以后的频率在 0.9 附近，∴ 不是 0.09，小数点挪了一位。'],
    ],
    note: '∵ 播种 500、1 000 粒时，发芽的频率是 0.898、0.901，在 0.9 附近摆动，∴ 估计发芽的概率约为 0.9。',
    v: { rule: 'est', ns: [100, 300, 500, 1000], vals: [0.86, 0.893, 0.898, 0.901], k: 2 },
  },
  {
    q: '只抛了 4 次瓶盖，盖口向上的频率如图。能据此估计盖口向上的概率吗？',
    title: '只抛 4 次',
    fig: figOf('freq n=1,2,3,4 vals=1,0,0.5,0.75 xmax=4 ticks=2,4 ylabel=盖口向上的频率'),
    ok: '次数太少，估计不了',
    bad: [
      ['0.75', '∵ 最后一点是 0.75，可那只是第 4 次的频率，∴ 次数太少，频率还不稳定，不能拿它当概率。'],
      ['0.5', '∵ 频率在 0、1、0.5、0.75 之间乱跳，∴ 看不出稳定在哪个常数附近，估计不了。'],
      ['1', '∵ 第 1 次盖口向上，频率是 1，可后面几次就不是了，∴ 不能拿第 1 次的频率当概率。'],
    ],
    note: '∵ 只抛了 4 次，频率从 1 掉到 0，又回到 0.5、0.75，上下乱跳，∴ 次数太少，频率还不稳定，估计不了概率；要大量重复试验才行。',
    v: { rule: 'few', ns: [1, 2, 3, 4], vals: [1, 0, 0.5, 0.75] },
  },
];

// ---------- 第三关：辨一辨 ----------
/** 一句说法。truth 是它对不对；why 用「∵ …，∴ …」说清事实，点对以后讲的就是它，点错了说的也是它 */
function judgeItem(q, title, truth, why) {
  return { q, title, ok: truth ? '对' : '错', bad: [[truth ? '错' : '对', why]], note: why, v: { rule: 'judge', truth } };
}
const JUDGE = [
  judgeItem('抛瓶盖 20 次，盖口向上 9 次，盖口向上的频率是 9。', '频率是 9？', false, '∵ 频率是盖口向上的次数和试验总次数的比，9 ÷ 20 = 0.45，∴ 频率是 0.45，不是 9。'),
  judgeItem('在大量重复试验中，一个随机事件发生的频率会在某一个常数附近摆动。', '频率的稳定性', true, '∵ 试验次数越大，频率摆动的幅度越小，∴ 它会在某一个常数附近摆动，这叫频率的稳定性。'),
  judgeItem('试验次数很大时，频率就一定等于概率。', '频率等于概率？', false, '∵ 皮尔逊掷了 24 000 次硬币，正面朝上的频率是 0.5005，不是 0.5，∴ 频率只在常数附近摆动，不一定等于概率。'),
  judgeItem('抛瓶盖 20 次，盖口向上的频率是 0.6，盖口向上 12 次。', '频率 0.6，12 次', true, '∵ 20 × 0.6 = 12，∴ 盖口向上 12 次，这句话对。'),
  judgeItem('小明抛瓶盖 4 次，3 次盖口向上，所以盖口向上的概率是 0.75。', '4 次就下结论？', false, '∵ 4 次太少，频率还不稳定，∴ 不能拿 4 次的频率估计概率。'),
  judgeItem('掷一枚质地均匀的硬币 10 次，一定有 5 次正面朝上。', '10 次一定 5 次？', false, '∵ 概率 0.5 说的是大量重复试验中频率稳定在 0.5 附近，∴ 不保证每 10 次恰好 5 次。'),
  judgeItem('必然事件发生的概率是 1，不可能事件发生的概率是 0。', '1 和 0', true, '∵ 必然事件每次都发生，频率一直是 1；不可能事件每次都不发生，频率一直是 0，∴ 它们的概率分别是 1 和 0。'),
  judgeItem('某个随机事件发生的概率是 1.2。', '概率 1.2？', false, '∵ 随机事件发生的概率是 0 与 1 之间的一个常数，∴ 1.2 不可能是概率。'),
];

const ROUNDS = [
  { name: '算频率', blurb: '次数和试验总次数一比，就是频率', ask: '算一算，是多少？', text: true, items: [] },
  { name: '读图估概率', blurb: '看折线平稳的地方，估计概率约为多少', ask: '看折线，估计概率约为多少？', text: false, items: [] },
  { name: '辨一辨', blurb: '频率、稳定性、概率，一句话对不对', ask: '想一想，这句话对不对？', text: true, items: [] },
];
const LISTS = [CALC, READ, JUDGE];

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
/** 题干里的数和量词不拆开：「5 个」「第 3 关」「1 000 次」里的空格换成不断开的空格 */
const tight = (html) => html.replace(/(\d) (?=[个面号题格次关粒])|(\d) (?=\d{3}\b)/g, (m, a, b) => `${a ?? b}\u00a0`);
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
  // 算频率那一关台面上先摆一条数据（n 是多少、m 是多少），读图那一关摆折线图（比别的图宽），然后是一句话
  board.innerHTML = `${it.data ? `<div class="gq-data">${it.data.map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>` : ''}${it.fig ? `<div class="gq-fig${it.fig.includes('gq-ch-freq') ? ' is-chart' : ''}">${it.fig}</div>` : ''}<div class="gq-exp">${rs(tight(it.q))}</div>`;
  actionsEl.innerHTML = `<div class="gq-choices${r.text ? ' is-text' : ''}${it.opts.length === 2 ? ' is-pair' : ''}">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${rs(o.html)}</span></button>`).join('')}</div>`;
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
    <h1>频率闯关</h1>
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
    G, ROUNDS, LISTS, cur, startGame, go, pick, askRestart,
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
      Object.assign(G, { score: 1840, rs: [680, 680, 480] });
      G.log = [{ title: CALC[0].title, note: CALC[0].note }, { title: READ[1].q, note: READ[1].note }, { title: JUDGE[0].q, note: JUDGE[0].note }];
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
  /** 题干（不断开的空格换回普通空格再比） */
  const expText = () => board.querySelector('.gq-exp')?.textContent.replace(/\u00a0/g, ' ');
  const wrongs = () => cur().opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
  const cardsOf = (it) => [it.ok, ...it.bad.map((x) => x[0])];
  /** 卡片各不相同、错的都写了为什么、有讲解；讲解和按错的话都写成「∵ …，∴ …」 */
  const tidy = (it, k, n) => {
    const out = [];
    if (new Set(cardsOf(it)).size !== n || it.bad.length !== n - 1) out.push(`第 ${k + 1} 题的卡片有重复或者不是 ${n} 张`);
    if (it.bad.some((x) => x[1].length < 8) || !it.note) out.push(`第 ${k + 1} 题没写清为什么`);
    if (!/[∵]/.test(it.note) || !/[∴]/.test(it.note)) out.push(`第 ${k + 1} 题的讲解没写成「∵ …，∴ …」`);
    if (it.bad.some(([, why]) => !/[∵]/.test(why) || !/[∴]/.test(why))) out.push(`第 ${k + 1} 题按错时的话没写成「∵ …，∴ …」`);
    return out;
  };
  /** 从画出来的折线图里读回每个点的坐标 */
  const freqPts = (html) => html.match(/<polyline points="([^"]+)" class="sw sw-line"/)[1].split(' ').map((p) => p.split(',').map(Number));
  /** 折线图上画了多少个点（箭头是 polygon，不混在里头） */
  const freqDots = (html) => (html.match(/<circle cx="[\d.]+" cy="[\d.]+" r="2\.8" class="sd"\/>/g) || []).length;

  // ---------- 题目本身：把答案重算一遍 ----------
  let bad = [];
  CALC.forEach((it, k) => {
    bad.push(...tidy(it, k, 4));
    const v = it.v;
    const want = v.rule === 'freq' ? v.m / v.n : v.f * v.n;
    if (Math.abs(Number(plain(it.ok)) - want) > 1e-9) bad.push(`第 ${k + 1} 题按数据算该是 ${want}，卡片写的是「${plain(it.ok)}」`);
    if (it.bad.some(([h]) => Math.abs(Number(plain(h)) - want) < 1e-9)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
    if (it.fig) bad.push(`第 ${k + 1} 题算频率的题不该带图`);
    // 台面上的数据条和题目里的数一样
    const n1 = v.rule === 'freq' ? v.n : v.n, m1 = v.rule === 'freq' ? String(v.m) : String(v.f);
    if (!it.data || it.data[0][1].replace(/\u00a0| /g, '') !== String(n1) || it.data[1][1] !== m1) bad.push(`第 ${k + 1} 题台面上的数据条和题目的数对不上`);
  });
  check('第一关八道题：按 n、m 把频率重算一遍（后两道按频率和次数反算），都和对的卡片一致，错卡片里没有对的；讲解和按错的话都是「∵ …，∴ …」', CALC.length === 8 && !bad.length, bad.join('；'));
  bad = [];
  READ.forEach((it, k) => {
    bad.push(...tidy(it, k, 4));
    const v = it.v;
    if (v.rule === 'est') {
      // 最后 k 个点的平均数离对的那张卡片上的数不超过 0.005
      const mean = v.vals.slice(-v.k).reduce((a, b) => a + b, 0) / v.k;
      if (Math.abs(mean - Number(plain(it.ok))) > 0.0051) bad.push(`第 ${k + 1} 题最后 ${v.k} 个点的平均数是 ${mean.toFixed(4)}，离卡片上的 ${plain(it.ok)} 太远`);
      if (it.bad.some(([h]) => Math.abs(Number(plain(h)) - mean) <= 0.0051)) bad.push(`第 ${k + 1} 题的错卡片里有一张也离折线平稳处很近`);
    } else if (v.rule === 'few') {
      if (plain(it.ok) !== '次数太少，估计不了' || v.vals.length !== 4) bad.push(`第 ${k + 1} 题只抛几次的那道题写的不对`);
    }
    // 图上画的点和数据一样：个数、横坐标的比例
    if (!it.fig || !it.fig.includes('<svg class="gq-pf gq-ch gq-ch-freq"')) bad.push(`第 ${k + 1} 题没有折线图`);
    else {
      const pts = freqPts(it.fig), n = v.ns.length;
      if (pts.length !== n || freqDots(it.fig) !== n) bad.push(`第 ${k + 1} 题图上的点数和数据的对不上`);
      // 横轴线性：相邻两点的横坐标之差，和 n 的差成比例
      for (let i = 2; i < n; i++) {
        const a = (pts[i][0] - pts[i - 1][0]) / (v.ns[i] - v.ns[i - 1]), b = (pts[1][0] - pts[0][0]) / (v.ns[1] - v.ns[0]);
        if (Math.abs(a - b) > 3e-4) bad.push(`第 ${k + 1} 题图上的横轴不是按 n 等比例画的`); // 坐标只保留两位小数，轴头上两点隔得近，比例的误差放大到千分之几
      }
      // 纵坐标：0.5 在正中
      const ys = pts.map((p) => p[1]);
      if (v.vals.some((f, i) => Math.abs((190 - ys[i]) / 176 - f) > 1e-4)) bad.push(`第 ${k + 1} 题图上点的高度和频率对不上`);
      if (!it.q.includes('如图')) bad.push(`第 ${k + 1} 题题干没说看图`);
    }
  });
  check('第二关八道题：按最后两个点的平均数把估计的概率重算一遍都和卡片一致；图上的点数、横纵坐标和题目的数据一样', READ.length === 8 && !bad.length, bad.join('；'));
  bad = [];
  JUDGE.forEach((it, k) => {
    bad.push(...tidy(it, k, 2));
    if (plain(it.ok) !== (it.v.truth ? '对' : '错')) bad.push(`第 ${k + 1} 题对的那张和写的对错对不上`);
  });
  check('第三关八道题：每题两张卡片是对、错各一张，对的那张和写的一致', JUDGE.length === 8 && !bad.length, bad.join('；'));

  // ---------- 二十四道题挨个量一遍 ----------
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
  check('现在的窗口下，二十四道题的卡片、图和答错以后的话都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是一条数据和一句话，下面四张卡片是四个数', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && !board.querySelector('.gq-fig') && board.querySelector('.gq-data')?.textContent === '试验总次数 n20盖口向上的次数 m9' && expText() === CALC[0].q && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '算一算，是多少？' && actionsEl.querySelector('.gq-choices').classList.contains('is-text'), board.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张是 0.45', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '0.45', it.opts.map((o) => plain(o.html)).join(' '));
  check('真实指针：卡片没有被别的东西盖住', liveButtons().filter((b) => b.classList.contains('gq-opt')).every((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.gq-opt') === b; }));
  const wrong1 = wrongs()[0];
  pick(wrong1);
  check('点错一张：记一次错，说出为什么不对，卡片留下记号', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && text() === plain(it.opts[wrong1].why) && text().includes('∵') && text().includes('∴') && actionsEl.querySelector(`[data-opt="${wrong1}"]`).classList.contains('is-bad'), text());
  pick(it.ok);
  check('再点对：得 60 分，换下一题', G.score === 60 && G.idx === 1, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'), text());
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  for (let i = 2; i < CALC.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：680 分，出过关心', G.score === 680 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是折线统计图和一句话，下面四张卡片', G.round === 1 && board.querySelector('.gq-fig.is-chart svg.gq-ch-freq') && expText() === READ[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '看折线，估计概率约为多少？', board.textContent);
  check('图上画了十个点、一条折线、五道横虚线，没有把答案的虚线画出来', freqDots(it.fig) === 10 && freqPts(it.fig).length === 10 && (it.fig.match(/class="sw-grid"/g) || []).length === 5 && !it.fig.includes('sw-ref'), `${freqDots(it.fig)} ${freqPts(it.fig).length}`);
  check('四张卡片各不相同，对的那张是 0.6', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '0.6', it.opts.map((o) => plain(o.html)).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === plain(it.opts[wrong2].why), text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 740 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 760 && G.idx === 2, String(G.score));
  for (let i = 2; i < READ.length; i++) { seeQ(); pick(cur().ok); }
  check('第二关走完：1360 分，出过关心', G.score === 1360 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上是一句话，下面两张卡片是对、错', G.round === 2 && !board.querySelector('.gq-fig') && expText() === JUDGE[0].q && actionsEl.querySelectorAll('.gq-opt').length === 2 && actionsEl.querySelector('.gq-choices').classList.contains('is-pair') && askEl.textContent === '想一想，这句话对不对？' && plain(it.opts[it.ok].html) === '错', it.opts.map((o) => o.html).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrongA = wrongs()[0];
  pick(wrongA);
  check('点错一张：记一次错，说出错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && actionsEl.querySelector(`[data-opt="${wrongA}"]`).classList.contains('is-bad') && text().includes('0.45'), text());
  pick(it.ok);
  check('再点对：得 60 分', G.score === 1420 && G.idx === 1, String(G.score));
  it = cur();
  // 这一关只有一张错卡片：同一张连点两次
  for (const i of [0, 1]) pick(wrongs()[0]);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 1440 && G.idx === 2, String(G.score));
  for (let i = 2; i < JUDGE.length; i++) { seeQ(); pick(cur().ok); }
  check('第三关走完：2040 分，出成绩单', G.score === 2040 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('2040') && cardEl.textContent.includes('/ 2400') && G.rs.join() === '680,680,680', G.rs.join());
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === READ[0].title && G.log[4].title === JUDGE[0].title, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? READ[i % 8].title : JUDGE[i % 8].title, note: i % 2 ? READ[i % 8].note : JUDGE[i % 8].note }));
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
