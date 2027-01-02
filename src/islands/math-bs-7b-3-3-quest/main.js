// 等可能闯关：北师大版七年级下册第三章第 3 节「动手」里的闯关小件，三关：算概率、读图算概率、辨一辨。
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
const FIG_H = { wheel: 18 };
const figOf = (spec, pad = 8) => {
  const kind = spec.trim().split(/\s+/)[0];
  const { svg, box } = chanceSvg(kind, parseChance(spec.slice(spec.indexOf(kind) + kind.length)));
  return `<svg class="gq-pf gq-ch gq-ch-${kind}" style="--ch-h:${FIG_H[kind]}rem" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};

// ---------- 第一关：算概率 ----------
// v 是这道题的数据：所有等可能的结果 n 种，事件包含 m 种，自测按 m/n 把答案重算一遍
const CALC = [
  {
    q: '任意掷一枚质地均匀的骰子，掷出的点数大于 4 的概率是多少？',
    title: '骰子：点数大于 4',
    data: [['所有等可能的结果 n', '6'], ['事件包含的结果 m', '2']],
    ok: '1/3',
    bad: [
      ['1/6', '∵ 点数大于 4 的结果有 5、6 两种，∴ 事件包含 2 种结果，不是 1 种。'],
      ['1/2', '∵ 偶数才有 3 种结果，3/6 = 1/2，∴ 大于 4 的概率不是 1/2。'],
      ['2/3', '∵ 2/3 = 4/6，表示事件包含 4 种结果，∴ 大于 4 的只有 2 种，不是 2/3。'],
    ],
    note: '∵ 骰子质地均匀，6 种点数等可能；点数大于 4 的结果只有 5、6 两种，∴ P(点数大于 4) = 2/6 = 1/3。',
    v: { m: 2, n: 6 },
  },
  {
    q: '任意掷一枚质地均匀的骰子，掷出的点数是偶数的概率是多少？',
    title: '骰子：点数是偶数',
    data: [['所有等可能的结果 n', '6'], ['事件包含的结果 m', '3']],
    ok: '1/2',
    bad: [
      ['1/3', '∵ 1/3 = 2/6，表示事件包含 2 种结果，∴ 偶数有 2、4、6 三种，不是 1/3。'],
      ['2/3', '∵ 2/3 = 4/6，∴ 偶数不是四种。'],
      ['1/6', '∵ 偶数有 2、4、6 三种，∴ 不是只有一种结果。'],
    ],
    note: '∵ 6 种点数等可能，偶数有 2、4、6 三种，∴ P(点数是偶数) = 3/6 = 1/2。',
    v: { m: 3, n: 6 },
  },
  {
    q: '一个袋中装有 2 个红球和 3 个白球，每个球除颜色外都相同，任意摸出一个球。摸到红球的概率是多少？',
    title: '2 个红球 3 个白球',
    data: [['所有等可能的结果 n', '5'], ['事件包含的结果 m', '2']],
    ok: '2/5',
    bad: [
      ['1/2', '∵ 等可能的是 5 个球，不是红、白两种颜色，∴ 不能按颜色各算一半。'],
      ['3/5', '∵ 3/5 = 3 个白球被摸到的概率，∴ 红球只有 2 个，是 2/5。'],
      ['1/5', '∵ 红球有 2 个，∴ 事件包含 2 种结果，不是 1 种。'],
    ],
    note: '∵ 5 个球被摸到的可能性相同，红球有 2 个，∴ P(摸到红球) = 2/5。等可能的是每一个球，不是每一种颜色。',
    v: { m: 2, n: 5 },
  },
  {
    q: '在 7 张完全相同的卡片上分别写上数字 1、1、2、2、3、4、5，从中任意抽出一张。抽出标有数字为奇数的卡片的概率是多少？',
    title: '7 张卡片：抽到奇数',
    data: [['所有等可能的结果 n', '7'], ['事件包含的结果 m', '4']],
    ok: '4/7',
    bad: [
      ['3/7', '∵ 写着奇数的卡片有 1、1、3、5 共 4 张，写着 1 的有两张，∴ 不是 3 张。'],
      ['2/7', '∵ 2/7 是抽到写着 1 的卡片的概率，∴ 奇数卡片还有 3 和 5。'],
      ['1/2', '∵ 分母是全部 7 张卡片，∴ 不是一半。'],
    ],
    note: '∵ 7 张卡片被抽到的可能性相同，写着奇数的有 1、1、3、5 共 4 张，∴ P(抽到奇数) = 4/7。要数卡片，不是数有几个不同的奇数。',
    v: { m: 4, n: 7 },
  },
  {
    q: '一个袋中装有 5 个红球、4 个白球和 3 个黄球，每个球除颜色外都相同，从中任意摸出一个球。摸到白球的概率是多少？',
    title: '5 红 4 白 3 黄：摸到白球',
    data: [['所有等可能的结果 n', '12'], ['事件包含的结果 m', '4']],
    ok: '1/3',
    bad: [
      ['1/4', '∵ 1/4 = 3/12，是摸到黄球的概率，∴ 白球有 4 个，不是 3 个。'],
      ['5/12', '∵ 5/12 是摸到红球的概率，∴ 白球只有 4 个。'],
      ['1/2', '∵ 分母是全部 12 个球，∴ 白球 4 个不到一半。'],
    ],
    note: '∵ 袋里一共 12 个球，每一个被摸到的可能性相同，白球有 4 个，∴ P(摸到白球) = 4/12 = 1/3。',
    v: { m: 4, n: 12 },
  },
  {
    q: '一道单项选择题有 A、B、C、D 四个备选答案，从中任意选一个答案。答案正确的概率是多少？',
    title: '四个选项选一个',
    data: [['所有等可能的结果 n', '4'], ['事件包含的结果 m', '1']],
    ok: '1/4',
    bad: [
      ['1/2', '∵ 备选答案有 4 个，∴ 不是两个里选一个。'],
      ['1/3', '∵ 备选答案有 4 个，∴ 分母是 4。'],
      ['3/4', '∵ 3/4 是选错的概率，∴ 选对的是 1/4。'],
    ],
    note: '∵ 四个备选答案被选到的可能性相同，正确答案只有 1 个，∴ P(选对) = 1/4。',
    v: { m: 1, n: 4 },
  },
  {
    q: '某班有 22 名男生和 18 名女生，把每名学生的姓名写在完全相同的纸条上，混合均匀后任意抽取 1 张。抽到男生姓名的概率是多少？',
    title: '22 名男生 18 名女生',
    data: [['所有等可能的结果 n', '40'], ['事件包含的结果 m', '22']],
    ok: '11/20',
    bad: [
      ['9/20', '∵ 9/20 = 18/40，是抽到女生的概率，∴ 男生是 22 名。'],
      ['1/2', '∵ 男生 22 名、女生 18 名，人数不相等，∴ 不是一半。'],
      ['5/11', '∵ 分母是全班 40 人，∴ 不是 22/40 约成 5/11。'],
    ],
    note: '∵ 全班 40 名学生，每张纸条被抽到的可能性相同，写着男生姓名的有 22 张，∴ P(抽到男生) = 22/40 = 11/20。',
    v: { m: 22, n: 40 },
  },
  {
    q: '一副扑克牌连大王、小王一共 54 张，任意抽取其中的一张。抽到 3 的概率是多少？',
    title: '54 张牌：抽到 3',
    data: [['所有等可能的结果 n', '54'], ['事件包含的结果 m', '4']],
    ok: '2/27',
    bad: [
      ['1/54', '∵ 写着 3 的牌有黑桃、红桃、梅花、方块 4 张，∴ 不是 1 张。'],
      ['1/13', '∵ 1/13 是抽到某一种花色任意一张的概率，∴ 和这道题无关。'],
      ['2/54', '∵ 4/54 约分以后是 2/27，∴ 概率要写成最简分数。'],
    ],
    note: '∵ 54 张牌被抽到的可能性相同，写着 3 的有 4 张，∴ P(抽到 3) = 4/54 = 2/27。',
    v: { m: 4, n: 54 },
  },
];

// ---------- 第二关：读图算概率 ----------
// v.kind 是 parts 的：按圆心角算，m 是 cs 这几种颜色合起来的度数、n 是 360；kind 是 order 的：按扇形个数算，m 个扇形是 cs 这几种颜色、一共 n 个扇形
const READ = [
  {
    q: '图中的转盘可以自由转动，红色区域的圆心角如图。转盘停止时，指针落在红色区域的概率是多少？',
    title: '转盘：红色 120°',
    fig: figOf('wheel parts=红:120,白:240 deg=1 ptr=1'),
    ok: '1/3',
    bad: [
      ['1/2', '∵ 红色 120°、白色 240°，两个区域不一样大，∴ 不是等可能的，不是一半。'],
      ['2/3', '∵ 240/360 = 2/3 是落在白色区域的概率，∴ 红色是 120/360 = 1/3。'],
      ['1/4', '∵ 120° 是 360° 的三分之一，∴ 不是四分之一。'],
    ],
    note: '∵ 红色区域的圆心角是 120°，把白色等分成 2 份，转盘等分成 3 个扇形，∴ P(落在红色区域) = 120/360 = 1/3。',
    v: { kind: 'parts', m: 120, n: 360, cs: ['r'] },
  },
  {
    q: '图中的转盘可以自由转动，红色区域的圆心角如图。转盘停止时，指针落在红色区域的概率是多少？',
    title: '转盘：红色 110°',
    fig: figOf('wheel parts=红:110,白:250 deg=1 ptr=1'),
    ok: '11/36',
    bad: [
      ['1/2', '∵ 红色区域 110°，不到半个圆，∴ 不是一半。'],
      ['25/36', '∵ 250/360 = 25/36 是落在白色区域的概率，∴ 红色是 110/360。'],
      ['11/360', '∵ 110/360 约分时分子分母同时除以 10，得 11/36，∴ 不是 11/360。'],
    ],
    note: '∵ 红色区域的圆心角是 110°，∴ P(落在红色区域) = 110/360 = 11/36。',
    v: { kind: 'parts', m: 110, n: 360, cs: ['r'] },
  },
  {
    q: '图中的转盘可以自由转动，红色区域的圆心角如图。转盘停止时，指针落在红色区域的概率是多少？',
    title: '转盘：红色 90°',
    fig: figOf('wheel parts=红:90,白:270 deg=1 ptr=1'),
    ok: '1/4',
    bad: [
      ['1/2', '∵ 红色区域 90°，是四分之一个圆，∴ 不是一半。'],
      ['3/4', '∵ 270/360 = 3/4 是落在白色区域的概率，∴ 红色是 90/360。'],
      ['1/3', '∵ 90° 是 360° 的四分之一，∴ 不是三分之一。'],
    ],
    note: '∵ 红色区域的圆心角是 90°，∴ P(落在红色区域) = 90/360 = 1/4。',
    v: { kind: 'parts', m: 90, n: 360, cs: ['r'] },
  },
  {
    q: '图中的转盘被分成三个区域，圆心角如图。转盘停止时，指针落在红色区域的概率是多少？',
    title: '转盘：红色 135°',
    fig: figOf('wheel parts=白:90,蓝:135,红:135 deg=2,3 ptr=1'),
    ok: '3/8',
    bad: [
      ['3/7', '∵ 分母是整个圆 360°，135/360 约分时分子分母同时除以 45，得 3/8，∴ 不是 3/7。'],
      ['1/2', '∵ 红色区域 135°，比半个圆小，∴ 不是一半。'],
      ['5/8', '∵ 白色和蓝色合起来 225°，225/360 = 5/8，∴ 那是不落在红色区域的概率。'],
    ],
    note: '∵ 红色区域的圆心角是 135°，∴ P(落在红色区域) = 135/360 = 3/8。',
    v: { kind: 'parts', m: 135, n: 360, cs: ['r'] },
  },
  {
    q: '图中的转盘被分成三个区域，圆心角如图。转盘停止时，指针落在红色区域的概率是多少？',
    title: '转盘：红色 115°',
    fig: figOf('wheel parts=红:115,蓝:167,白:78 deg=1,2,3 ptr=1'),
    ok: '23/72',
    bad: [
      ['23/115', '∵ 分母是整个圆 360°，不是红色区域自己的度数，∴ 115/360 约分得 23/72。'],
      ['1/3', '∵ 红色区域 115°，不是 120°，∴ 不是三分之一。'],
      ['1/2', '∵ 红色区域 115°，不到半个圆，∴ 不是一半。'],
    ],
    note: '∵ 三个区域的圆心角 78 + 115 + 167 = 360，红色区域是 115°，∴ P(落在红色区域) = 115/360 = 23/72。',
    v: { kind: 'parts', m: 115, n: 360, cs: ['r'] },
  },
  {
    q: '商场的转盘等分成 20 个扇形，红色 1 个、黄色 2 个、绿色 4 个、蓝色 13 个。指针落在红色、黄色或绿色区域可以获得购物券。获得购物券的概率是多少？',
    title: '商场的转盘：获得购物券',
    fig: figOf('wheel order=蓝-,黄,蓝-,蓝-,绿,蓝-,蓝-,蓝-,绿,绿,绿,蓝-,蓝-,红,蓝-,蓝-,黄,蓝-,蓝-,蓝- n=20 grid=20 ptr=1'),
    ok: '7/20',
    bad: [
      ['13/20', '∵ 13/20 是落在蓝色区域、什么也得不到的概率，∴ 获得购物券的是 7 个扇形。'],
      ['7/13', '∵ 分母是全部 20 个扇形，∴ 不是 13。'],
      ['1/4', '∵ 7/20 = 0.35，不是 1/4，∴ 分子分母没有公因数可约。'],
    ],
    note: '∵ 20 个扇形一样大，指针落在每个扇形的可能性相同；红色、黄色、绿色合起来 1 + 2 + 4 = 7 个扇形，∴ P(获得购物券) = 7/20。',
    v: { kind: 'order', m: 7, n: 20, cs: ['r', 'y', 'g'] },
  },
  {
    q: '还是商场的这个转盘，等分成 20 个扇形。指针落在黄色区域可以获得 50 元购物券。获得 50 元购物券的概率是多少？',
    title: '商场的转盘：50 元',
    fig: figOf('wheel order=蓝-,黄,蓝-,蓝-,绿,蓝-,蓝-,蓝-,绿,绿,绿,蓝-,蓝-,红,蓝-,蓝-,黄,蓝-,蓝-,蓝- n=20 grid=20 ptr=1'),
    ok: '1/10',
    bad: [
      ['1/20', '∵ 黄色有 2 个扇形，∴ 不是 1 个。'],
      ['1/5', '∵ 1/5 = 4/20，是落在绿色区域（20 元）的概率，∴ 黄色是 2/20。'],
      ['1/4', '∵ 2/20 约分得 1/10，∴ 不是 1/4。'],
    ],
    note: '∵ 20 种结果等可能，黄色包含 2 个扇形，∴ P(获得 50 元) = 2/20 = 1/10。',
    v: { kind: 'order', m: 2, n: 20, cs: ['y'] },
  },
  {
    q: '图中的转盘被等分成 8 个扇形，其中 3 个涂红色。转盘停止时，指针落在红色区域的概率是多少？',
    title: '8 等份的转盘：3 个红色',
    fig: figOf('wheel order=红,白,红,白,红,白,白,白 n=8 ptr=1'),
    ok: '3/8',
    bad: [
      ['5/8', '∵ 5/8 是落在白色区域的概率，∴ 红色是 3 个扇形。'],
      ['1/3', '∵ 分母是全部 8 个扇形，∴ 不是 3。'],
      ['3/5', '∵ 分母是全部 8 个扇形，不是没涂色的 5 个，∴ 是 3/8。'],
    ],
    note: '∵ 8 个扇形一样大，指针落在每个扇形的可能性相同，红色有 3 个，∴ P(落在红色区域) = 3/8。',
    v: { kind: 'order', m: 3, n: 8, cs: ['r'] },
  },
];

// ---------- 第三关：辨一辨 ----------
/** 一句说法。truth 是它对不对；why 用「∵ …，∴ …」说清事实，点对以后讲的就是它，点错了说的也是它 */
function judgeItem(q, title, truth, why) {
  return { q, title, ok: truth ? '对' : '错', bad: [[truth ? '错' : '对', why]], note: why, v: { rule: 'judge', truth } };
}
const JUDGE = [
  judgeItem('一个袋中装有 2 个红球和 3 个白球，每个球除颜色外都相同，任意摸出一个球，摸到红球和摸到白球的可能性相同。', '红球白球可能性相同？', false, '∵ 等可能的是 5 个球，红球 2 个、白球 3 个，∴ P(摸到红球) = 2/5，P(摸到白球) = 3/5，可能性不相同。'),
  judgeItem('掷一枚质地均匀的骰子，「点数是 6」和「点数不是 6」是等可能的结果。', '是 6 和不是 6 等可能？', false, '∵ 等可能的是 6 种点数，「点数是 6」包含 1 种，「点数不是 6」包含 5 种，∴ 这两种结果不是等可能的。'),
  judgeItem('如果一个试验有 n 种等可能的结果，事件 A 包含其中的 m 种结果，那么 P(A) = m/n。', '概率公式', true, '∵ 这就是等可能事件的概率公式：事件包含的结果数除以所有等可能的结果数，∴ 这句话对。'),
  judgeItem('用 2 个红球、2 个白球做摸球游戏，摸到红球小明胜，摸到白球小颖胜，这个游戏对双方公平。', '2 红 2 白公平吗', true, '∵ 4 个球被摸到的可能性相同，P(摸到红球) = 2/4 = 1/2，P(摸到白球) = 2/4 = 1/2，两人获胜的概率相等，∴ 游戏对双方公平。'),
  judgeItem('一个转盘上红色区域 120°、白色区域 240°，指针落在红色区域和落在白色区域是等可能的。', '120° 和 240° 等可能？', false, '∵ 红色区域和白色区域的圆心角不相等，∴ 落在两个区域不是等可能的，P(红色区域) = 1/3，P(白色区域) = 2/3。'),
  judgeItem('任意掷一枚质地均匀的骰子，掷出的点数是 7 的概率是 0。', '点数是 7', true, '∵ 6 种结果里没有一种点数是 7，这是不可能事件，∴ 概率是 0。'),
  judgeItem('选取 7 个除颜色外完全相同的球，可以让摸到红球和摸到白球的概率都是 1/2。', '7 个球各一半？', false, '∵ 概率都是 1/2 要求红球和白球各占一半，7 的一半是 3.5，不是整数，∴ 用 7 个球做不到。'),
  judgeItem('自由转动的转盘上，指针落在某个区域的概率等于这个区域的圆心角除以 360°。', '转盘看圆心角', true, '∵ 把转盘等分成 360 个圆心角是 1° 的小扇形，每个小扇形等可能，一个区域包含多少个小扇形就看它的圆心角，∴ 这句话对。'),
];

const ROUNDS = [
  { name: '算概率', blurb: '数清所有等可能的结果和事件包含的结果，一比就是概率', ask: '算一算，概率是多少？', text: false, items: [] },
  { name: '读图算概率', blurb: '看转盘的圆心角或者扇形的个数，算落在红色区域的概率', ask: '看图，概率是多少？', text: false, items: [] },
  { name: '辨一辨', blurb: '等可能、公平、转盘，一句话对不对', ask: '想一想，这句话对不对？', text: true, items: [] },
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
  // 算概率那一关台面上先摆一条数据（n 是多少、m 是多少），读图那一关摆转盘，然后是一句话
  board.innerHTML = `${it.data ? `<div class="gq-data">${it.data.map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>` : ''}${it.fig ? `<div class="gq-fig">${it.fig}</div>` : ''}<div class="gq-exp">${rs(tight(it.q))}</div>`;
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
    <h1>等可能闯关</h1>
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
      G.log = [{ title: CALC[0].title, note: CALC[0].note }, { title: READ[1].title, note: READ[1].note }, { title: JUDGE[0].title, note: JUDGE[0].note }];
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
  /** 卡片上的数：「2/5」是五分之二，「0.5」是二分之一 */
  const val = (t) => {
    const m = String(t).trim().match(/^(\d+)\/(\d+)$/);
    return m ? Number(m[1]) / Number(m[2]) : Number(String(t).trim());
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  /** 转盘图里每个扇形的颜色和圆心角：从画出来的多边形上量（多边形从圆心出发，第一点和最后一点在两条半径上） */
  const wheelParts = (html) => (html.match(/<polygon points="([^"]+)" class="sw sw-(\w+)"/g) || []).map((m) => {
    const [, pts, c] = m.match(/points="([^"]+)" class="sw sw-(\w+)"/);
    const q = pts.split(' ').slice(1).map((p) => p.split(',').map(Number));
    const ang = (x, y) => ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    return { c, span: (ang(q[q.length - 1][0], q[q.length - 1][1]) - ang(q[0][0], q[0][1]) + 360) % 360 };
  });
  const wheelLabs = (html) => [...html.matchAll(/class="sw-t sw-lab"[^>]*>(\d+)°<\/text>/g)].map((m) => Number(m[1]));

  // ---------- 题目本身：把答案重算一遍 ----------
  let bad = [];
  CALC.forEach((it, k) => {
    bad.push(...tidy(it, k, 4));
    const v = it.v, want = v.m / v.n;
    if (Math.abs(val(plain(it.ok)) - want) > 1e-9) bad.push(`第 ${k + 1} 题按 m/n 算该是 ${want}，卡片写的是「${plain(it.ok)}」`);
    if (it.bad.some(([h]) => Math.abs(val(plain(h)) - want) < 1e-9)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
    if (it.fig) bad.push(`第 ${k + 1} 题算概率的题不该带图`);
    // 台面上的数据条和题目的数一样
    if (!it.data || it.data[0][1] !== String(v.n) || it.data[1][1] !== String(v.m)) bad.push(`第 ${k + 1} 题台面上的数据条和题目的数对不上`);
    // 对的卡片写的是最简分数
    const f = plain(it.ok).match(/^(\d+)\/(\d+)$/);
    if (f && gcd(Number(f[1]), Number(f[2])) !== 1) bad.push(`第 ${k + 1} 题对的卡片「${plain(it.ok)}」没有约分`);
    // 讲解里写着没约分的 m/n 和最后的结果
    if (!it.note.includes(`${v.m}/${v.n}`) || !it.note.includes(plain(it.ok))) bad.push(`第 ${k + 1} 题的讲解里没有「${v.m}/${v.n} = ${plain(it.ok)}」这条线`);
  });
  check('第一关八道题：按 m/n 把概率重算一遍都和对的卡片一致，错卡片里没有对的，对的是最简分数；讲解和按错的话都是「∵ …，∴ …」', CALC.length === 8 && !bad.length, bad.join('；'));
  bad = [];
  READ.forEach((it, k) => {
    bad.push(...tidy(it, k, 4));
    const v = it.v, want = v.m / v.n;
    if (Math.abs(val(plain(it.ok)) - want) > 1e-9) bad.push(`第 ${k + 1} 题按 m/n 算该是 ${want}，卡片写的是「${plain(it.ok)}」`);
    if (it.bad.some(([h]) => Math.abs(val(plain(h)) - want) < 1e-9)) bad.push(`第 ${k + 1} 题的错卡片里有一张其实是对的`);
    if (!it.fig || !it.fig.includes('<svg class="gq-pf gq-ch gq-ch-wheel"')) bad.push(`第 ${k + 1} 题没有转盘图`);
    else {
      const parts = wheelParts(it.fig);
      const red = parts.filter((p) => v.cs.includes(p.c));
      if (Math.abs(parts.reduce((a, p) => a + p.span, 0) - 360) > 1) bad.push(`第 ${k + 1} 题图上各区域的圆心角加起来不是 360°`);
      if (v.kind === 'parts') {
        // 按圆心角算：红色区域的圆心角 = v.m；图上写的每个度数都对应一个区域
        if (red.length !== 1 || Math.abs(red[0].span - v.m) > 0.5) bad.push(`第 ${k + 1} 题图上红色区域的圆心角是 ${red.map((p) => p.span.toFixed(1))}，题目按 ${v.m} 算`);
        const labs = wheelLabs(it.fig);
        if (!labs.includes(v.m)) bad.push(`第 ${k + 1} 题图上没有标这个区域的 ${v.m}°`);
        if (!it.note.includes(`${v.m}/360`)) bad.push(`第 ${k + 1} 题的讲解里没有「${v.m}/360」这条线`);
        if (labs.some((d) => !parts.some((p) => Math.abs(p.span - d) < 0.5))) bad.push(`第 ${k + 1} 题图上标的度数和区域对不上`);
        if ((it.fig.match(/class="sw-arc"/g) || []).length !== labs.length) bad.push(`第 ${k + 1} 题图上的弧和度数的个数不一样`);
      } else {
        // 按扇形个数算：v.n 个一样大的扇形，红色 v.m 个；等分的转盘不标圆心角
        if (parts.length !== v.n || red.length !== v.m || parts.some((p) => Math.abs(p.span - 360 / v.n) > 0.5)) bad.push(`第 ${k + 1} 题图上是 ${parts.length} 个扇形、要数的颜色 ${red.length} 个，题目按 ${v.n} 个、${v.m} 个算`);
        if (it.fig.includes('sw-arc')) bad.push(`第 ${k + 1} 题等分的转盘不该标圆心角`);
      }
      // 指针、边框都在
      if (!it.fig.includes('class="sw-ptr"') || !it.fig.includes('class="sw-rim"')) bad.push(`第 ${k + 1} 题的转盘没有指针或者边框`);
    }
  });
  check('第二关八道题：按圆心角÷360° 或者红色扇形数÷总扇形数把概率重算一遍都和卡片一致；图上红色区域的圆心角、扇形个数、标的度数和题目的数据一样', READ.length === 8 && !bad.length, bad.join('；'));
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
  check('一开局是第一关第一题，台面上是一条数据和一句话，下面四张卡片是四个分数', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && !board.querySelector('.gq-fig') && board.querySelector('.gq-data')?.textContent === '所有等可能的结果 n6事件包含的结果 m2' && expText() === CALC[0].q && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '算一算，概率是多少？' && !actionsEl.querySelector('.gq-choices').classList.contains('is-text'), board.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张是 1/3', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '1/3', it.opts.map((o) => plain(o.html)).join(' '));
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
  check('第二关：台面上是转盘和一句话，下面四张卡片', G.round === 1 && board.querySelector('.gq-fig svg.gq-ch-wheel') && expText() === READ[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '看图，概率是多少？', board.textContent);
  check('图上的转盘红色 120°、白色 240°，标了红色区域的圆心角，没有把答案写在图上', (() => { const p = wheelParts(it.fig); return p.length === 2 && Math.abs(p[0].span - 120) < 0.5 && p[0].c === 'r' && Math.abs(p[1].span - 240) < 0.5 && p[1].c === 'w'; })() && wheelLabs(it.fig).join() === '120' && !it.fig.includes('1/3'), `${wheelParts(it.fig).map((p) => p.c + p.span.toFixed(1)).join(' ')} ${wheelLabs(it.fig)}`);
  check('四张卡片各不相同，对的那张是 1/3', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '1/3', it.opts.map((o) => plain(o.html)).join(' '));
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
  check('点错一张：记一次错，说出错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && actionsEl.querySelector(`[data-opt="${wrongA}"]`).classList.contains('is-bad') && text().includes('2/5') && text().includes('3/5'), text());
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
