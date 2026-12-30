// 平行线闯关：北师大版七年级下册 2.2「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着学习目标，教学设计写在课页的「教学设计」里。三关都是从四张卡片里点一张，每张错卡片都说了为什么不对：
//   认角 台面上一张图，说出 ∠1 和 ∠2 是同位角、内错角、同旁内角，还是都不是
//   判平行 台面上一张图，按两个角的度数判断能判定哪两条直线平行
//   速算 同位角、内错角、同旁内角里求 x、求角度的口算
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
//   认角  a、b 是两个角：[哪个交点（0 上 1 下）, 在线的哪一头（+ 右 − 左）, 在截线的哪一头（+ 上 − 下）]，按位置算出是三类角里的哪一种；cut 写 false 的是没有被同一条直线所截
//   判平行  kind 这一对角是哪一类，x、y 是两个角的度数，lines 是平行时写哪两条线的名字
//   速算  half（∠1 = 2x° = ∠2）、third（∠1 = 3x° = ∠2）、supp（同旁内角，180° 减）、cosupp（2x° = 180° − ∠2）

/** 一份画图说明和课页 fig plane 的写法一样：几个「键=值」用空格隔开，值里没有空格 */
const specOf = (s) => Object.fromEntries(s.trim().split(/\s+/).map((tok) => [tok.slice(0, tok.indexOf('=')), tok.slice(tok.indexOf('=') + 1)]));
/** 把一份画图说明包成台面上的图 */
const figOf = (spec, pad = 10) => {
  const { svg, box } = planeSvg(parsePlane(specOf(spec)));
  return `<svg class="gq-pf" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};
const RAD = Math.PI / 180;
const n1 = (v) => Math.round(v * 100) / 100;

/** 两个角的位置关系，和「认一认」小件同一个算法。同位角、内错角、同旁内角是三类角；同一个交点上的 vertical 对顶角、adjacent 邻补角，
 *  ext 都在两条直线的外侧、mixed 一个在外一个在内，都不是三类角 */
function relation(a, b) {
  if (a[0] === b[0]) return a[1] !== b[1] && a[2] !== b[2] ? 'vertical' : 'adjacent';
  const upper = a[0] === 0 ? a : b;
  const inner = upper[2] < 0; // 上交点那个角朝着下交点，两个角才都在两条直线之间
  if (a[1] === b[1]) return a[2] === b[2] ? 'corr' : inner ? 'co' : 'ext';
  if (a[2] !== b[2]) return inner ? 'alt' : 'ext';
  return 'mixed';
}
const KIND = { corr: '同位角', alt: '内错角', co: '同旁内角' };
const nameOf = (k) => KIND[k] || '都不是';
/** 这一对角能不能判定两条直线平行：同位角、内错角要相等，同旁内角要互补 */
const holds = (kind, x, y) => (kind === 'corr' || kind === 'alt' ? x === y : kind === 'co' ? x + y === 180 : false);

/** 两条直线被第三条直线所截。O 是上线和截线的交点，P 是下线和截线的交点（画面的坐标，像素，y 向下），t1、t2 是两条线的方向（度，数学角）。
 *  ang 把一个角 [交点, 线的哪一头, 截线的哪一头] 写成三个字母；draw 给它几个角，画出这张图 */
function threeFig({ O, P, t1, t2, len1 = [150, 150], len2 = [150, 150], ext = [80, 50], names = ['a', 'b', 'c'] }) {
  const tt = Math.atan2(P[1] - O[1], O[0] - P[0]) / RAD; // 截线的方向：从 P 朝 O
  const at = (c, ang, len) => [c[0] + Math.cos(ang * RAD) * len, c[1] - Math.sin(ang * RAD) * len];
  // 画得紧凑一点：线短、字相对大，和 2.1 闯关的题图一个样子（字的大小是 plane 定的，这里只缩线）
  const S = 0.55;
  const raw = { A: at(O, t1 + 180, len1[0]), B: at(O, t1, len1[1]), C: at(P, t2 + 180, len2[0]), D: at(P, t2, len2[1]), E: at(O, tt, ext[0]), F: at(P, tt + 180, ext[1]), O, P };
  const pts = Object.fromEntries(Object.entries(raw).map(([k, p]) => [k, [p[0] * S, p[1] * S]]));
  const end = { 0: { L: ['A', 'B'], T: ['F', 'E'] }, 1: { L: ['C', 'D'], T: ['F', 'E'] } };
  const ang = ([c, sl, st]) => `${end[c].L[sl > 0 ? 1 : 0]}${c ? 'P' : 'O'}${end[c].T[st > 0 ? 1 : 0]}`;
  // 直线的名字写在右端的右上，截线的名字写在上端的右边
  const side = (p, dir) => at(at(p, dir, 12), dir + 90, 12);
  const txt = [[names[0], side(pts.B, t1)], [names[1], side(pts.D, t2)], [names[2], at(at(pts.E, tt, 8), tt - 90, 12)]];
  const xy = (p) => `${n1(p[0])},${n1(-p[1])}`; // plane 的坐标 y 向上，这里的画面坐标 y 向下
  return {
    ang,
    draw: (marks) =>
      figOf(
        `U=1 pts=${Object.entries(pts).map(([k, p]) => `${k}:${xy(p)}`).join(';')} hide=${Object.keys(pts).join(',')} nodots=${Object.keys(pts).join(',')} lines=AB;CD;EF angs=${marks.join(';')} txt=${txt.map(([s, p]) => `${s}:${xy(p)}`).join(';')}`,
      ),
  };
}
/** 一个角的弧和编号：abc 是三个字母，lab 是编号，r 是弧的半径，涂上色 */
const mark = (abc, lab, r) => `${lab}:${abc}:${r}:fill`;

/** 认角的一道题：图上标出 ∠1、∠2，四张卡片是三类角和「都不是」。title 写在成绩单上，说出这张图的样子；why 是另外三张错在哪 */
const rec = (title, geo, A, B, note, why) => {
  const f = threeFig(geo), kind = relation(A, B), r = A[0] === B[0] ? [16, 28] : [18, 18];
  return { q: '∠1 和 ∠2 是哪一种角？', title, fig: f.draw([mark(f.ang(A), 1, r[0]), mark(f.ang(B), 2, r[1])]), ok: nameOf(kind), bad: Object.entries(why).map(([k, w]) => [nameOf(k), w]), note, v: { a: A, b: B, kind } };
};
/** 判平行的一道题（两条直线被第三条直线所截）：图上标出两个角，四张卡片是「X ∥ Y」和「不能判定」 */
const judge = (geo, A, x, B, y, lines, note, why) => {
  const f = threeFig(geo), kind = relation(A, B);
  return {
    q: `∠1 = ${x}°，∠2 = ${y}°。能判定哪两条直线平行？`,
    fig: f.draw([mark(f.ang(A), 1, 18), mark(f.ang(B), 2, 18)]),
    ok: holds(kind, x, y) ? `${lines[0]} ∥ ${lines[1]}` : '不能判定',
    bad: why,
    note,
    v: { rule: 'judge', kind, x, y, lines },
  };
};
const CUT = 'a 和 c 相交，交点就是 ∠1 的顶点，相交的两条直线不平行。';
const CUT2 = 'b 和 c 相交，交点就是 ∠2 的顶点，相交的两条直线不平行。';
// 截线 70°、两条线平行的一张图：O 是上交点，P 是下交点
const cut70 = (more = {}) => ({ O: [250, 118], P: [250 - 132 * Math.cos(70 * RAD), 118 + 132 * Math.sin(70 * RAD)], t1: 0, t2: 0, ...more });

// a 被 l 所截，b 被 m 所截：没有一条直线同时截 a、b。lab 是两个角的编号
const TWO_CUT =
  'U=1 pts=A:-40,-20;B:40,-20;C:-40,20;D:40,20;P:-22,-20;R:18,20;E:-12.4,-46.3;F:-24.7,-12.5;G:24.8,1.2;H:15.3,27.5 ' +
  'hide=A,B,C,D,P,R,E,F,G,H nodots=A,B,C,D,P,R,E,F,G,H lines=AB;CD;EF;GH angs=1:BPE:20:fill;2:DRG:20:fill ' +
  'txt=a:44,-32;b:-44,32;l:-20.3,-59.8;m:23.2,41';
// 直线 l、m、n 被直线 a 所截：∠1 在 a、m 的交点上（m 的左侧、a 的上方），∠2 在 a、l 的交点上（l 的右侧、a 的下方）
const THREE_CUT =
  'U=1 pts=A:-68,0;B:68,0;Q:-44,0;R:0,0;S:44,0;U:-33.1,-30.1;V:-54.9,30.1;X:10.9,-30.1;Y:-10.9,30.1;Z:54.9,-30.1;T:33.1,30.1 ' +
  'hide=A,B,Q,R,S,U,V,X,Y,Z,T nodots=A,B,Q,R,S,U,V,X,Y,Z,T lines=AB;UV;XY;ZT angs=1:ARX:20:fill;2:BQV:20:fill ' +
  'txt=a:74,11;l:-41,-43.6;m:3,-43.6;n:47,-43.6';

// 正着放的 F
const F_UP = { O: [250, 118], P: [198, 236], t1: 4, t2: -3 };
// 歪着放的 Z：截线斜向左上
const SKEW = { O: [268, 112], P: [212.6, 216.2], t1: -12, t2: 0 };
// 整张图歪着放：两条线斜着，截线差不多竖直
const TILT = { O: [230, 110], P: [242.6, 229.3], t1: 24, t2: 24, names: ['a', 'b', 'n'] };
// 倒过来的 F：截线斜向左上，上交点在左
const F_DOWN = { O: [215, 118], P: [267.6, 225.8], t1: 2, t2: -2 };

const RECOG = [
  rec('F 形的图：两个角在截线的同旁', F_UP, [0, 1, 1], [1, 1, 1], '∠1 和 ∠2 都在截线 c 的右侧，各在直线 a、b 的上方，是同位角。', {
    alt: '内错角要各在截线的两旁。∠1 和 ∠2 都在 c 的右侧。',
    co: '同旁内角的两个角都要在直线 a、b 之间。∠1 在 a 的上方，∠2 在 b 的上方，都在两条直线的外侧。',
    none: '两个角的顶点各在一个交点上，又被同一条直线 c 所截，位置相同，是同位角。',
  }),
  rec('Z 形的图：两个角在截线的两旁', SKEW, [0, -1, -1], [1, 1, 1], '∠1 和 ∠2 都在直线 a、b 之间，各在截线 c 的两旁，是内错角。图歪着放，位置关系不变。', {
    corr: '同位角在截线的同旁。∠1 在 c 的左侧，∠2 在 c 的右侧。',
    co: '同旁内角在截线的同旁。这两个角各在 c 的两旁。',
    none: '两个角都在 a、b 之间，又各在 c 的两旁，是内错角。',
  }),
  rec('两个角都在两条直线之间，各在截线的两旁', F_UP, [0, 1, -1], [1, -1, 1], '∠1 和 ∠2 都在直线 a、b 之间，∠1 在 c 的右侧、∠2 在 c 的左侧，是内错角。', {
    corr: '同位角在截线的同旁。∠1 和 ∠2 各在 c 的两旁。',
    co: '同旁内角在截线的同旁。这两个角各在 c 的两旁。',
    none: '都在 a、b 之间，又各在 c 的两旁，是内错角。',
  }),
  rec('斜着放的图：两个角都在截线的左侧', TILT, [0, -1, -1], [1, -1, 1], '∠1 和 ∠2 都在直线 a、b 之间，都在截线 n 的左侧，是同旁内角。图歪着放，位置关系不变。', {
    corr: '同位角的两个角在两条直线的同一方。∠1 在 a 的下方，∠2 在 b 的上方。',
    alt: '内错角各在截线的两旁。这两个角都在 n 的左侧。',
    none: '都在 a、b 之间，又在 n 的同旁，是同旁内角。',
  }),
  rec('倒过来的 F 形的图', F_DOWN, [1, 1, -1], [0, 1, -1], 'F 倒过来了：∠1 和 ∠2 都在截线 c 的右侧，各在直线 b、a 的下方，是同位角。', {
    alt: '内错角各在截线的两旁。∠1 和 ∠2 都在 c 的右侧。',
    co: '同旁内角的两个角都在两条直线之间。∠1 在 b 的下方，∠2 在 a 的下方，都在两条直线的外侧。',
    none: '两个角的顶点各在一个交点上，又被同一条直线 c 所截，位置相同，是同位角。',
  }),
  rec('两个角都在两条直线之间、截线的右侧', F_UP, [0, 1, -1], [1, 1, 1], '∠1 和 ∠2 都在直线 a、b 之间，都在截线 c 的右侧，是同旁内角。', {
    corr: '同位角的两个角在两条直线的同一方。∠1 在 a 的下方，∠2 在 b 的上方。',
    alt: '内错角各在截线的两旁。这两个角都在 c 的右侧。',
    none: '都在 a、b 之间，又在 c 的同旁，是同旁内角。',
  }),
  rec('同一个交点上的两个角', F_UP, [0, -1, 1], [0, 1, -1], '∠1 和 ∠2 有公共顶点，两边互为反向延长线，是对顶角。三类角的两个角，顶点要各在一个交点上。', {
    corr: '同位角的顶点各在一个交点上。这两个角的顶点是同一个交点，它们是对顶角。',
    alt: '内错角的顶点也各在一个交点上。这两个角有公共顶点，是对顶角。',
    co: '同旁内角的顶点各在一个交点上。这两个角有公共顶点，是对顶角。',
  }),
  rec('歪着的 Z 图上，同一个交点的两个角', SKEW, [1, -1, 1], [1, 1, -1], '∠1 和 ∠2 有公共顶点，两边互为反向延长线，是对顶角，不是三类角。', {
    corr: '同位角的顶点各在一个交点上。这两个角都在下边的交点上，是对顶角。',
    alt: '内错角的顶点也各在一个交点上。这两个角是对顶角。',
    co: '同旁内角的顶点各在一个交点上。这两个角是对顶角。',
  }),
  rec('一个角在直线的外侧，一个角在两条直线之间', F_UP, [0, 1, 1], [1, -1, 1], '∠1 在直线 a 的上方，∠2 在直线 a、b 之间。一个在外侧、一个在两条直线之间，不是这三类角。', {
    corr: '同位角的两个角在两条直线的同一方。∠1 在 a 的上方，∠2 在 b 的上方、a 的下方，不在同一方。',
    alt: '内错角的两个角都在两条直线之间，∠1 在 a 的外侧。',
    co: '同旁内角的两个角都在两条直线之间，∠1 在 a 的外侧。',
  }),
  {
    // a 被 l 所截，b 被 m 所截：没有一条直线同时截 a、b
    q: '∠1 和 ∠2 是哪一种角？',
    title: '两条直线被两条不同的直线所截',
    fig: figOf(TWO_CUT),
    ok: '都不是',
    bad: [
      ['同位角', '位置看着相同，可是截 a 的是 l，截 b 的是 m，没有一条直线同时截 a、b。'],
      ['内错角', '这两个角没有被同一条直线所截，谈不上内错角。'],
      ['同旁内角', '没有被同一条直线所截的两个角，不是同旁内角。'],
    ],
    note: '∠1 的两条边在直线 a、l 上，∠2 的两条边在直线 b、m 上。没有一条直线同时截 a、b，这两个角不是同位角、内错角，也不是同旁内角。',
    v: { cut: false, kind: 'none' },
  },
];

// ---------- 第二关：判平行 ----------

const JUDGE = [
  judge(cut70(), [0, 1, 1], 70, [1, 1, 1], 70, ['a', 'b'], '∠1 和 ∠2 是直线 a、b 被 c 所截得到的同位角，∠1 = ∠2 = 70°，同位角相等，两直线平行。', [
    ['不能判定', '同位角相等，两直线平行。∠1 = ∠2 = 70°，能判定 a ∥ b。'],
    ['a ∥ c', CUT],
    ['b ∥ c', CUT2],
  ]),
  judge({ ...cut70(), P: [250 - 132 * Math.cos(65 * RAD), 118 + 132 * Math.sin(65 * RAD)] }, [0, 1, -1], 115, [1, -1, 1], 115, ['a', 'b'], '∠1 和 ∠2 是直线 a、b 被 c 所截得到的内错角，∠1 = ∠2 = 115°，内错角相等，两直线平行。', [
    ['不能判定', '内错角相等，两直线平行。∠1 = ∠2 = 115°，能判定 a ∥ b。'],
    ['a ∥ c', CUT],
    ['b ∥ c', CUT2],
  ]),
  judge(cut70(), [0, 1, -1], 110, [1, 1, 1], 70, ['a', 'b'], '∠1 和 ∠2 是直线 a、b 被 c 所截得到的同旁内角，∠1 + ∠2 = 110° + 70° = 180°，同旁内角互补，两直线平行。', [
    ['不能判定', '同旁内角互补，两直线平行。110° + 70° = 180°，能判定 a ∥ b。'],
    ['a ∥ c', CUT],
    ['b ∥ c', CUT2],
  ]),
  judge(cut70({ t1: 10 }), [0, 1, 1], 60, [1, 1, 1], 70, ['a', 'b'], '∠1 = 60°，∠2 = 70°，同位角不相等，a 与 b 不平行。', [
    ['a ∥ b', '同位角相等才平行。∠1 = 60°，∠2 = 70°，不相等。'],
    ['a ∥ c', CUT],
    ['b ∥ c', CUT2],
  ]),
  judge(cut70({ t1: -40, len1: [150, 70] }), [0, 1, -1], 70, [1, 1, 1], 70, ['a', 'b'], '∠1 和 ∠2 是同旁内角，∠1 + ∠2 = 70° + 70° = 140°，不是 180°，同旁内角不互补，a 与 b 不平行。', [
    ['a ∥ b', '同旁内角要互补才平行。70° + 70° = 140°，不是 180°。'],
    ['a ∥ c', CUT],
    ['b ∥ c', CUT2],
  ]),
  {
    // a 被 l 所截，b 被 m 所截：∠1、∠2 不是同位角
    q: '∠1 = 70°，∠2 = 70°。能判定哪两条直线平行？',
    fig: figOf(TWO_CUT),
    ok: '不能判定',
    bad: [
      ['a ∥ b', '∠1 的两条边在 a、l 上，∠2 的两条边在 b、m 上，它们不是同位角。度数相等也判断不了平行。'],
      ['a ∥ l', 'a 和 l 相交，交点就是 ∠1 的顶点，相交的两条直线不平行。'],
      ['b ∥ m', 'b 和 m 相交，交点就是 ∠2 的顶点，相交的两条直线不平行。'],
    ],
    note: '截 a 的是 l，截 b 的是 m，∠1 和 ∠2 不是同位角。两个角度数相等，判断不了 a 与 b 平行。',
    v: { rule: 'judge', kind: 'none', x: 70, y: 70, lines: ['a', 'b'], cut: false },
  },
  {
    q: '∠1 = 110°，∠2 = 110°。能判定哪两条直线平行？',
    fig: figOf(THREE_CUT),
    ok: 'l ∥ m',
    bad: [
      ['l ∥ n', '图上给的是 l、m 被 a 所截的两个角，只能判定 l 和 m 平行，n 的方向没有给。'],
      ['m ∥ n', '两个角的顶点在 l、m 和 a 的交点上，截线是 a，只能判定 l ∥ m。'],
      ['不能判定', '∠1 和 ∠2 是直线 l、m 被 a 所截得到的内错角，∠1 = ∠2，内错角相等，两直线平行。'],
    ],
    note: '∠1 和 ∠2 是直线 l、m 被直线 a 所截得到的内错角，∠1 = ∠2 = 110°，内错角相等，两直线平行。',
    v: { rule: 'judge', kind: 'alt', x: 110, y: 110, lines: ['l', 'm'] },
  },
];

// 第三关：速算

const FAST = [
  {
    q: '∠1 与 ∠2 是同位角，∠1 = 48°，∠2 = 2x°。a ∥ b 时，x 是多少？',
    ok: '24',
    bad: [
      ['48', '48 是 ∠2 的度数。∠2 = 2x°，x 是它的一半。'],
      ['12', '12 的话 ∠2 = 24°，和 ∠1 不相等。'],
      ['96', '96 的话 ∠2 = 192°，比平角还大，不可能。'],
    ],
    note: '同位角相等，两直线平行。a ∥ b 时 ∠1 = ∠2，2x° = 48°，x = 24。',
    v: { rule: 'half', a: 48 },
  },
  {
    q: '∠1 与 ∠2 是同旁内角，∠1 = 112°。a ∥ b 时，∠2 是多少度？',
    ok: '68°',
    bad: [
      ['112°', '同旁内角互补，两个角加起来是 180°，不是相等。'],
      ['78°', '112° + 78° = 190°，不是 180°。'],
      ['22°', '22° 是 90° − 68°。这里是互补，不是互余。'],
    ],
    note: '同旁内角互补，两直线平行。a ∥ b 时 ∠1 + ∠2 = 180°，∠2 = 180° − 112° = 68°。',
    v: { rule: 'supp', a: 112, deg: true },
  },
  {
    q: '∠1 = 2x°，∠2 = 52°，它们是内错角。a ∥ b 时，x 是多少？',
    ok: '26',
    bad: [
      ['52', '52 是 ∠2 的度数。∠1 = 2x°，x 是它的一半。'],
      ['13', '13 的话 ∠1 = 26°，和 ∠2 不相等。'],
      ['104', '104 的话 ∠1 = 208°，比平角还大，不可能。'],
    ],
    note: '内错角相等，两直线平行。a ∥ b 时 ∠1 = ∠2，2x° = 52°，x = 26。',
    v: { rule: 'half', a: 52 },
  },
  {
    q: '∠1 = 2x°，∠2 = 120°，它们是同旁内角。a ∥ b 时，x 是多少？',
    ok: '30',
    bad: [
      ['60', '60 是 ∠1 的度数。∠1 = 2x°，x 是它的一半。'],
      ['120', '120 是 ∠2 的度数。'],
      ['50', '50 的话 ∠1 = 100°，∠1 + ∠2 = 220°，不是 180°。'],
    ],
    note: '同旁内角互补，两直线平行。a ∥ b 时 ∠1 + ∠2 = 180°，2x° = 180° − 120° = 60°，x = 30。',
    v: { rule: 'cosupp', a: 120 },
  },
  {
    q: '∠1 = 3x°，∠2 = 75°，它们是同位角。a ∥ b 时，x 是多少？',
    ok: '25',
    bad: [
      ['75', '75 是 ∠2 的度数。∠1 = 3x°，x 是它的三分之一。'],
      ['15', '15 的话 ∠1 = 45°，和 ∠2 不相等。'],
      ['225', '225 的话 ∠1 = 675°，比平角还大，不可能。'],
    ],
    note: '同位角相等，两直线平行。a ∥ b 时 ∠1 = ∠2，3x° = 75°，x = 25。',
    v: { rule: 'third', a: 75 },
  },
];

const ROUNDS = [
  { name: '认角', blurb: '看图，说出 ∠1 和 ∠2 是哪一种角', ask: '看一看，是哪一种角？', text: true, items: [] },
  { name: '判平行', blurb: '看图上的两个角，判断能判定哪两条直线平行', ask: '想一想，能判定什么？', text: true, items: [] },
  { name: '速算', blurb: '同位角、内错角、同旁内角里求 x、求角度，口算', ask: '算一算，是多少？', items: [] },
];
const LISTS = [RECOG, JUDGE, FAST];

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
    <h1>平行线闯关</h1>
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

/** 卡片上的数：68°、24、2.4 厘米，都取出 68、24、2.4 */
const numOf = (html) => Number(String(html).replace(/[^\d.]/g, ''));
/** 按题目写的算法，把答案重算一遍：判平行写成「a ∥ b」或者「不能判定」，速算写成一个数 */
const expect = (v) => {
  if (v.rule === 'judge') return holds(v.kind, v.x, v.y) ? `${v.lines[0]} ∥ ${v.lines[1]}` : '不能判定';
  if (v.rule === 'half') return v.a / 2;
  if (v.rule === 'third') return v.a / 3;
  if (v.rule === 'supp') return 180 - v.a;
  return (180 - v.a) / 2;
};

// ---------- 截图摆位 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, LISTS, cur, startGame, go, pick, askRestart, expect, relation, holds,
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
      G.log = [{ title: RECOG[0].q, note: RECOG[0].note }, { title: JUDGE[0].q, note: JUDGE[0].note }, { title: FAST[1].q, note: FAST[1].note }];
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
  /** 题目里点名的 ∠1、∠2 这些角，图上都得有这个编号 */
  const named = (it) => [...it.q.matchAll(/∠(\d)/g)].map((m) => m[1]).every((d) => it.fig.includes(`>${d}<`));
  /** 四张卡片各不相同、三张错的都写了为什么、有讲解 */
  const tidy = (it, k) => {
    const out = [];
    if (new Set(cardsOf(it)).size !== 4 || it.bad.length !== 3) out.push(`第 ${k + 1} 题的卡片有重复或者不是四张`);
    if (it.bad.some((x) => x[1].length < 8) || !it.note) out.push(`第 ${k + 1} 题没写清为什么`);
    return out;
  };

  // ---------- 从画出来的图里重读一遍 ----------
  // 直线、角的编号、线的名字都从 SVG 里读出来，不经过题目里的算法：编号离哪个交点最近、在交点的哪一侧、两条线在那里成多少度
  const read = (html) => ({
    lines: [...html.matchAll(/<polyline points="([^"]+)" class="se"\/>/g)].map((m) => m[1].split(' ').map((s) => s.split(',').map(Number))),
    nums: [...html.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" text-anchor="middle" class="sn">([^<]+)<\/text>/g)].map((m) => ({ s: m[3], at: [Number(m[1]), Number(m[2]) - 5] })),
    names: [...html.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" text-anchor="\w+" class="st">([^<]+)<\/text>/g)].map((m) => ({ s: m[3], at: [Number(m[1]), Number(m[2]) - 5] })),
  });
  /** 两条线画出来的那一段相交的交点；平行的不算，延长线才相交的不算 */
  const crossAt = (s, t) => {
    const d1 = [s[1][0] - s[0][0], s[1][1] - s[0][1]], d2 = [t[1][0] - t[0][0], t[1][1] - t[0][1]], den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-6) return null;
    const r = [t[0][0] - s[0][0], t[0][1] - s[0][1]], k = (r[0] * d2[1] - r[1] * d2[0]) / den, w = (r[0] * d1[1] - r[1] * d1[0]) / den;
    if (k < -0.02 || k > 1.02 || w < -0.02 || w > 1.02) return null;
    return [s[0][0] + k * d1[0], s[0][1] + k * d1[1]];
  };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  /** 每个编号的角：顶点在哪两条线的交点上，两条线在那里成多少度，编号在交点的哪一侧 */
  const anglesIn = (fig) => {
    const cs = [];
    for (let i = 0; i < fig.lines.length; i++)
      for (let j = i + 1; j < fig.lines.length; j++) {
        const at = crossAt(fig.lines[i], fig.lines[j]);
        if (at) cs.push({ at, pair: [i, j] });
      }
    return fig.nums.map((n) => {
      const c = cs.reduce((b, x) => (!b || dist(n.at, x.at) < dist(n.at, b.at) ? x : b), null);
      const d = [n.at[0] - c.at[0], n.at[1] - c.at[1]];
      const ray = (ln) => {
        const a = [ln[0][0] - c.at[0], ln[0][1] - c.at[1]];
        return a[0] * d[0] + a[1] * d[1] > 0 ? a : [ln[1][0] - c.at[0], ln[1][1] - c.at[1]];
      };
      const u = ray(fig.lines[c.pair[0]]), v = ray(fig.lines[c.pair[1]]);
      const dot = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
      return { s: n.s, cross: c.at, pair: c.pair, d, deg: Math.round((Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI) };
    });
  };
  /** 线的名字：每个名字离哪条线的线头最近，就是那条线的 */
  const lineNames = (fig) => {
    const of = {};
    for (const nm of fig.names) {
      let best = null;
      fig.lines.forEach((ln, i) => ln.forEach((e) => { const dd = dist(nm.at, e); if (!best || dd < best.dd) best = { dd, i }; }));
      if (of[best.i] && of[best.i] !== nm.s) throw new Error(`名字 ${nm.s} 和 ${of[best.i]} 都像是同一条线的`);
      of[best.i] = nm.s;
    }
    return of;
  };
  /** 图上重读的位置关系。两个角共有的那条线是截线；离截线画出来的第一个端点近的交点算上交点；
   *  编号在交点右边的算线的那一头是 +，朝截线第一个端点那边的算截线的那一头是 + */
  const figKind = (it) => {
    const fig = read(it.fig), angs = anglesIn(fig), shared = angs[0].pair.filter((i) => angs[1].pair.includes(i));
    if (dist(angs[0].cross, angs[1].cross) < 1) return angs[0].d[0] * angs[1].d[0] + angs[0].d[1] * angs[1].d[1] < 0 ? 'vertical' : 'adjacent';
    if (shared.length !== 1) return 'none';
    const tr = fig.lines[shared[0]], u = [tr[0][0] - tr[1][0], tr[0][1] - tr[1][1]], L = Math.hypot(...u);
    const spot = angs.map((a) => {
      const d = [a.cross[0] - tr[0][0], a.cross[1] - tr[0][1]];
      return [d[0] * u[0] + d[1] * u[1], a.d[0] > 0 ? 1 : -1, a.d[0] * u[0] + a.d[1] * u[1] > 0 ? 1 : -1];
    });
    const c0 = spot[0][0] > spot[1][0] ? 0 : 1; // 投影大的离截线第一个端点近，是上交点
    return relation([c0, spot[0][1], spot[0][2]], [1 - c0, spot[1][1], spot[1][2]]);
  };

  // ---------- 题目本身：把每一道题的答案重算一遍 ----------
  let bad = [];
  // 教材第 42 页图 2-17 的编号：上交点右上 1、左上 3、左下 7、右下 5；下交点右上 2、左上 4、左下 8、右下 6
  const STD = { 1: [0, 1, 1], 3: [0, -1, 1], 7: [0, -1, -1], 5: [0, 1, -1], 2: [1, 1, 1], 4: [1, -1, 1], 8: [1, -1, -1], 6: [1, 1, -1] };
  const TABLE = [['corr', [1, 2], [3, 4], [5, 6], [7, 8]], ['alt', [5, 4], [7, 2]], ['co', [5, 2], [7, 4]]];
  check('位置的规矩和教材的表一致：同位角 (1,2)(3,4)(5,6)(7,8)，内错角 (5,4)(7,2)，同旁内角 (5,2)(7,4)', TABLE.every(([kind, ...pairs]) => pairs.every(([m, n]) => relation(STD[m], STD[n]) === kind && relation(STD[n], STD[m]) === kind)));
  check('判平行的规矩：同位角、内错角相等，同旁内角互补', holds('corr', 70, 70) && holds('alt', 115, 115) && holds('co', 110, 70) && !holds('corr', 60, 70) && !holds('alt', 80, 100) && !holds('co', 70, 70) && !holds('none', 70, 70) && !holds('vertical', 70, 70));
  check('速算的规矩', expect({ rule: 'half', a: 48 }) === 24 && expect({ rule: 'supp', a: 112 }) === 68 && expect({ rule: 'third', a: 75 }) === 25 && expect({ rule: 'cosupp', a: 120 }) === 30);

  RECOG.forEach((it, k) => {
    try {
      bad.push(...tidy(it, k));
      if (!it.fig || !it.fig.includes('<svg') || !named(it)) bad.push(`第 ${k + 1} 题的图缺了题目里点名的角`);
      if (it.bad.some(([html]) => html === it.ok) || ![it.ok, ...it.bad.map((x) => x[0])].every((h) => ['同位角', '内错角', '同旁内角', '都不是'].includes(h))) bad.push(`第 ${k + 1} 题的卡片不是三类角和「都不是」这四张`);
      const drawn = figKind(it);
      if (it.v.cut === false) {
        if (it.ok !== '都不是' || drawn !== 'none') bad.push(`第 ${k + 1} 题应该画成两条不同的截线，卡片是「都不是」`);
      } else {
        if (relation(it.v.a, it.v.b) !== it.v.kind || it.ok !== nameOf(it.v.kind)) bad.push(`第 ${k + 1} 题的卡片和按位置算出来的不一样`);
        if (drawn !== it.v.kind) bad.push(`第 ${k + 1} 题图上两个角的位置是 ${drawn}，题目按 ${it.v.kind} 写的`);
      }
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第一关十道题：按位置重算都对，图上重读的位置和卡片一致，错卡片是另外三种', RECOG.length === 10 && !bad.length, bad.join('；'));
  bad = [];
  JUDGE.forEach((it, k) => {
    try {
      const v = it.v;
      bad.push(...tidy(it, k));
      if (!it.fig || !it.fig.includes('<svg') || !named(it)) bad.push(`第 ${k + 1} 题的图缺了题目里点名的角`);
      if (it.ok !== expect(v)) bad.push(`第 ${k + 1} 题的卡片没按规矩写`);
      for (const [html] of it.bad) if (html === expect(v)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      // 图上重读：两个角量出来的度数、它们的位置、被截的是哪两条线
      const fig = read(it.fig), angs = anglesIn(fig), shared = angs[0].pair.filter((i) => angs[1].pair.includes(i));
      if (angs.map((a) => a.deg).join() !== `${v.x},${v.y}`) bad.push(`第 ${k + 1} 题图上量出来是 ${angs.map((a) => a.deg).join('°、')}°，题目写的是 ${v.x}°、${v.y}°`);
      if (v.cut === false) {
        if (shared.length) bad.push(`第 ${k + 1} 题图上两个角被同一条直线所截了`);
      } else if (shared.length !== 1) bad.push(`第 ${k + 1} 题图上两个角没有被同一条直线所截`);
      else {
        if (figKind(it) !== v.kind) bad.push(`第 ${k + 1} 题图上两个角的位置是 ${figKind(it)}，题目按 ${v.kind} 写的`);
        const nm = lineNames(fig), cut = angs.map((a) => nm[a.pair.find((i) => i !== shared[0])]);
        if (cut.join() !== v.lines.join() && cut.slice().reverse().join() !== v.lines.join()) bad.push(`第 ${k + 1} 题图上被截的是 ${cut.join('、')}，题目按 ${v.lines.join('、')} 写的`);
      }
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第二关七道题：按同位角、内错角、同旁内角的规矩重算都对；图上量出的度数、角的位置、被截的两条线都和题目对得上', JUDGE.length === 7 && !bad.length, bad.join('；'));
  bad = [];
  FAST.forEach((it, k) => {
    try {
      bad.push(...tidy(it, k));
      if (numOf(it.ok) !== expect(it.v)) bad.push(`第 ${k + 1} 题的答案不对`);
      for (const [html] of it.bad) if (numOf(html) === expect(it.v)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (it.ok !== `${expect(it.v)}${it.v.deg ? '°' : ''}` || it.q.includes('x') === it.ok.includes('°')) bad.push(`第 ${k + 1} 题问 x 的没写数、问角的没带度`);
      if (it.fig) bad.push(`第 ${k + 1} 题速算带了图`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第三关五道题：求 x 和求角的口算答案都对，错卡片都是错的、各不相同', FAST.length === 5 && !bad.length, bad.join('；'));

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
          // 图上的字两两不叠（线的名字、角的编号）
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
  const embed = fitAll(true);
  check('现在的窗口下，二十二道题的卡片和图都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是题图和一句话，下面四张卡片', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-fig svg') && board.querySelector('.gq-exp')?.textContent === RECOG[0].q && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '看一看，是哪一种角？', askEl.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张是「同位角」', new Set(it.opts.map((o) => o.html)).size === 4 && it.opts[it.ok].html === '同位角' && actionsEl.querySelector('.gq-choices').classList.contains('is-text'), it.opts.map((o) => o.html).join(' '));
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
  for (let i = 2; i < RECOG.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是标着两个角的图，问能判定什么，四张卡片写着哪两条线平行', G.round === 1 && board.querySelector('.gq-fig svg') && board.querySelector('.gq-exp')?.textContent === JUDGE[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '想一想，能判定什么？', board.textContent);
  check('四张卡片各不相同，对的那张是 a ∥ b', new Set(it.opts.map((o) => o.html)).size === 4 && it.opts[it.ok].html === 'a ∥ b', it.opts.map((o) => o.html).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说判不了或者判错的道理', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong2].why, text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 940 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 960 && G.idx === 2, String(G.score));
  for (let i = 2; i < JUDGE.length; i++) { seeQ(); pick(cur().ok); }
  check('第二关走完：1460 分，出过关心', G.score === 1460 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第三关 ----------
  it = cur();
  check('第三关第一题：台面上没有图，只有一句话，下面四张卡片是数', G.round === 2 && !board.querySelector('.gq-fig') && board.querySelector('.gq-exp')?.textContent === FAST[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && !actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '算一算，是多少？', it.opts.map((o) => o.html).join(' '));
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
  for (let i = 2; i < FAST.length; i++) { seeQ(); pick(cur().ok); }
  check('第三关走完：1840 分，出成绩单', G.score === 1840 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1840') && cardEl.textContent.includes('/ 2200') && G.rs.join() === '880,580,380', G.rs.join());
  // 第一关第 1、3 题，第二关第 1、2 题，第三关第 1、2 题都错过
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === JUDGE[0].q, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? JUDGE[i % 7].q : RECOG[i % 10].q, note: i % 2 ? JUDGE[i % 7].note : RECOG[i % 10].note }));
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
