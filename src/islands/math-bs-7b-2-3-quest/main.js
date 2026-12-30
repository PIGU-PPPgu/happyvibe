// 平行线性质闯关：北师大版七年级下册第二章第 3 节「动手」里的闯关小件，三关：求角、选理由、速算。
// 引擎和 2.1、2.2 的闯关是同一套：每题 100 分，答错一次扣 40，错两次答案亮出来；不计时；成绩单列出答错过的题和要点。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { parsePlane, planeSvg } from '../_shared/plane.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成
const M = '\u2212';
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

// ---------- 题目 ----------
// ok 是对的那张卡片，bad 里是另三张和错在哪，note 是点对以后（或者答案亮出来以后）的讲解。
// fig 是台面上的图，和课页的线稿用同一套画法（src/islands/_shared/plane.js）。
// v 是这道题的算法，自测按它把答案重算一遍：
//   求角  from 是图上给了度数的角，x 是度数，to 是要求的角；两个角不是三类角、也不是对顶角或邻补角时，via 是中间那一个角
//   选理由  kind 是性质（prop）、判定（crit）还是对顶角（vert），pair 是这一对角是哪一类
//   速算  half（∠1 = 2x° = ∠2）、third（∠1 = 3x° = ∠2）、supp（同旁内角，180° 减）、cosupp（2x° = 180° − ∠2）、less（∠1 = x° + 20° = ∠2）

/** 一份画图说明和课页 fig plane 的写法一样：几个「键=值」用空格隔开，值里没有空格 */
const specOf = (s) => Object.fromEntries(s.trim().split(/\s+/).map((tok) => [tok.slice(0, tok.indexOf('=')), tok.slice(tok.indexOf('=') + 1)]));
/** 把一份画图说明包成台面上的图 */
const figOf = (spec, pad = 10) => {
  const { svg, box } = planeSvg(parsePlane(specOf(spec)));
  return `<svg class="gq-pf" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};
const RAD = Math.PI / 180;
const n1 = (v) => Math.round(v * 100) / 100;

/** 两个角的位置关系。a、b 各是 [哪个交点（0 上 1 下）, 在线的哪一头（+ 右 − 左）, 在截线的哪一头（+ 上 − 下）]。
 *  同位角、内错角、同旁内角是三类角；同一个交点上的 vertical 对顶角、adjacent 邻补角，
 *  ext 都在两条直线的外侧、mixed 一个在外一个在内，都不是三类角 */
function relation(a, b) {
  if (a[0] === b[0]) return a[1] !== b[1] && a[2] !== b[2] ? 'vertical' : 'adjacent';
  const upper = a[0] === 0 ? a : b;
  const inner = upper[2] < 0;
  if (a[1] === b[1]) return a[2] === b[2] ? 'corr' : inner ? 'co' : 'ext';
  if (a[2] !== b[2]) return inner ? 'alt' : 'ext';
  return 'mixed';
}
const KIND = { corr: '同位角', alt: '内错角', co: '同旁内角' };
const WORD = { corr: '相等', alt: '相等', co: '互补' };
/** 教材第 50 页图 2-28 的编号：上交点 1 左上、2 右上、3 左下、4 右下；下交点 5 左上、6 右上、7 左下、8 右下 */
const STD = { 1: [0, -1, 1], 2: [0, 1, 1], 3: [0, -1, -1], 4: [0, 1, -1], 5: [1, -1, 1], 6: [1, 1, 1], 7: [1, -1, -1], 8: [1, 1, -1] };
const TABLE = [['corr', [1, 5], [2, 6], [3, 7], [4, 8]], ['alt', [3, 6], [4, 5]], ['co', [3, 5], [4, 6]]];

/** 两条平行线被第三条直线所截。O 是上线和截线的交点，P 是下线和截线的交点（画面的坐标，像素，y 向下），t1、t2 是两条线的方向（度，数学角）。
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

/** 截线斜向左上、∠1 = a° 的三线八角：O 是上交点，P 由截线的方向定。t 是两条线一起转多少度，right 是截线斜向右上 */
function cut(a, { t = 0, right = false } = {}) {
  const tt = (right ? a : 180 - a) + t;
  return { O: [250, 118], P: [250 - 132 * Math.cos(tt * RAD), 118 + 132 * Math.sin(tt * RAD)], t1: t, t2: t };
}
/** 八个角的编号在图上的位置（[交点, 线的哪一头, 截线的哪一头]），和教材图 2-28 一样。位置是按画出来的线说的，图斜着放、翻过来放都不变 */
const posOf = (k) => STD[k];
/** 求角的一道题：图上角 from 写着 x°，角 to 写着「?」。note 是讲解，why 是三张错卡片 */
function angle(title, geo, from, x, to, note, why, right = false, via) {
  const f = threeFig(geo), v = { rule: 'angle', from, x, to, via, right };
  return {
    q: `a ∥ b，∠${from} = ${x}°。∠${to} 是多少度？`,
    title,
    fig: f.draw([
      mark(f.ang(posOf(from, right)), `${x}°`, from === 3 || from === 7 ? 20 : 15),
      mark(f.ang(posOf(to, right)), '?', to === 3 || to === 7 ? 20 : 15),
    ]),
    ok: `${answer(v)}°`,
    bad: why,
    note,
    v,
  };
}
/** 求角：同位角、内错角、对顶角相等；同旁内角、邻补角互补。不是这几种时，经过 via 那个角转一步 */
function answer(v) {
  const same = (r) => r === 'corr' || r === 'alt' || r === 'vertical';
  let x = v.x, cur = v.from;
  for (const k of [...(v.via || []), v.to]) {
    const r = relation(posOf(cur, v.right), posOf(k, v.right));
    if (!same(r) && r !== 'co' && r !== 'adjacent') throw new Error(`∠${cur} 和 ∠${k} 不是三类角，也不是对顶角、邻补角`);
    x = same(r) ? x : 180 - x;
    cur = k;
  }
  return x;
}
/** 错卡片：另一类角的关系（互补的写成相等、相等的写成互补），再各差一点 */
function wrongs(rel, x, m, k, via) {
  const name = KIND[rel] || (rel === 'vertical' ? '对顶角' : '邻补角');
  const supp = rel === 'co' || rel === 'adjacent';
  const mid = via ? `∠${m} 和 ∠${k} ${via}，` : '';
  const out = [[`${supp ? x : 180 - x}°`, supp ? `${mid}∠${m} 和 ∠${k} 是${name}，${rel === 'co' ? '∵ a∥b，∴ ' : ''}${name}互补：两个角加起来是 180°，不是相等。` : `${mid}∠${m} 和 ∠${k} 是${name}，∵ a∥b，∴ ${name}相等，不用 180° 减。`]];
  const y = supp ? 180 - x : x;
  const off = [[y + 12, y + 24], [y - 12, y - 24]].filter(([a, b]) => a > 0 && b > 0 && b <= 180 && a !== x && a !== (supp ? x : 180 - x));
  const how = supp ? ([a, b]) => `∠${m} + ∠${k} = ${a + x}°，不是 180°。` : ([a]) => `∠${k} 要和 ∠${m} 相等，不是差 12°。`;
  return [...out, ...off.map((o) => [`${o[0]}°`, how(o)])];
}

// ---------- 第一关：求角 ----------
const FIND = [
  angle('∠1 = 65°，求 ∠5', cut(65), 1, 65, 5, '∵ a∥b（已知），∠1 和 ∠5 是同位角，∴ ∠5 = ∠1 = 65°（两直线平行，同位角相等）。', wrongs('corr', 65, 1, 5)),
  angle('∠3 = 120°，求 ∠6', cut(60), 3, 120, 6, '∵ a∥b（已知），∠3 和 ∠6 是内错角，∴ ∠6 = ∠3 = 120°（两直线平行，内错角相等）。', wrongs('alt', 120, 3, 6)),
  angle('∠5 = 48°，求 ∠4', cut(48), 5, 48, 4, '∵ a∥b（已知），∠4 和 ∠5 是内错角，∴ ∠4 = ∠5 = 48°（两直线平行，内错角相等）。', wrongs('alt', 48, 5, 4)),
  angle('∠5 = 48°，求 ∠3', cut(48), 5, 48, 3, '∵ a∥b（已知），∠3 和 ∠5 是同旁内角，∴ ∠3 + ∠5 = 180°（两直线平行，同旁内角互补），∠3 = 180° − 48° = 132°。', wrongs('co', 48, 5, 3)),
  angle('∠2 = 110°，求 ∠6（两条线斜着放）', cut(70, { t: 20 }), 2, 110, 6, '图斜着放，规矩不变。∵ a∥b（已知），∠2 和 ∠6 是同位角，∴ ∠6 = ∠2 = 110°（两直线平行，同位角相等）。', wrongs('corr', 110, 2, 6)),
  angle('∠1 = 70°，求 ∠7', cut(70), 1, 70, 7, '∵ ∠3 和 ∠1 是邻补角，∠1 = 70°，∴ ∠3 = 180° − 70° = 110°（邻补角互补）。∵ a∥b，∠7 和 ∠3 是同位角，∴ ∠7 = ∠3 = 110°（两直线平行，同位角相等）。', wrongs('co', 70, 3, 7, '是同位角'), false, [3]),
  angle('∠1 = 70°，求 ∠8', cut(70), 1, 70, 8, '∵ ∠4 和 ∠1 是对顶角，∠1 = 70°，∴ ∠4 = 70°（对顶角相等）。∵ a∥b，∠8 和 ∠4 是同位角，∴ ∠8 = ∠4 = 70°（两直线平行，同位角相等）。', wrongs('corr', 70, 4, 8, '是同位角'), false, [4]),
  angle('∠4 = 62°，求 ∠5', cut(62), 4, 62, 5, '∵ a∥b（已知），∠4 和 ∠5 是内错角，∴ ∠5 = ∠4 = 62°（两直线平行，内错角相等）。', wrongs('alt', 62, 4, 5)),
  angle('∠2 = 58°，求 ∠6（截线斜向右上）', cut(58, { right: true }), 2, 58, 6, '截线斜向右上的图是左右翻过来的，规矩不变。∵ a∥b（已知），∠2 和 ∠6 是同位角，∴ ∠6 = ∠2 = 58°（两直线平行，同位角相等）。', wrongs('corr', 58, 2, 6), true),
  angle('∠5 = 38°，求 ∠6', cut(38), 5, 38, 6, '∠6 和 ∠5 是邻补角，∠6 = 180° − 38° = 142°。这一步不用平行线。', wrongs('adjacent', 38, 5, 6)),
];

// ---------- 第二关：选理由 ----------
const P = { corr: '同位角', alt: '内错角', co: '同旁内角' };
const law = (kind, pair) => (kind === 'prop' ? `两直线平行，${P[pair]}${WORD[pair]}` : `${P[pair]}${WORD[pair]}，两直线平行`);
/** 在三线八角的图上标出几个角（写编号） */
const eight = (geo, ks, right = false) => {
  const f = threeFig(geo);
  return f.draw(ks.map((k) => mark(f.ang(posOf(k, right)), k, k === 3 || k === 7 ? 20 : 15)));
};
/** 卡片上的句子按逗号分成两段，窄屏上在逗号后面折行 */
const W = (h) => `<span class="gq-w">${h.replace('，', '，</span><span class="gq-w">')}</span>`;
/** 选理由的一道题：台面上是一句推理和图，四张卡片是依据。pre 是条件，con 是结论 */
function whyItem(title, geo, from, to, pre, con, kind, pair, note, bad, right = false) {
  return {
    q: `∵ ${pre}，∴ ${con}。这一步的依据是？`,
    title,
    fig: eight(geo, [from, to], right),
    // 卡片上的句子在逗号后面折行（窄屏上两段各占一行，不会把一个词拆开）
    ok: W(kind === 'vert' ? '对顶角相等' : law(kind, pair)),
    bad: bad.map(([h, why]) => [W(h), why]),
    note,
    v: { rule: 'why', kind, pair, from, to },
  };
}
const other = (pair, kind) => Object.keys(P).filter((k) => k !== pair).map((k) => [law(kind, k), `∠{m} 和 ∠{k} 是${P[pair]}，不是${P[k]}。`]);
const WHY = [
  whyItem('同位角相等，依据是性质', cut(48), 1, 5, 'a ∥ b，∠1 和 ∠5 是同位角', '∠1 = ∠5', 'prop', 'corr', '∵ a∥b（已知），∠1 和 ∠5 是同位角，∴ ∠1 = ∠5（两直线平行，同位角相等）。由平行推角，用的是性质。', [
    [law('crit', 'corr'), '这是判定：已知角相等，推平行。这一步是已知 a∥b，推角相等。'],
    ...other('corr', 'prop'),
  ]),
  whyItem('内错角相等，依据是性质', cut(60), 3, 6, 'a ∥ b，∠3 和 ∠6 是内错角', '∠3 = ∠6', 'prop', 'alt', '∵ a∥b（已知），∠3 和 ∠6 是内错角，∴ ∠3 = ∠6（两直线平行，内错角相等）。由平行推角，用的是性质。', [
    [law('crit', 'alt'), '这是判定：已知角相等，推平行。这一步是已知 a∥b，推角相等。'],
    ...other('alt', 'prop'),
  ]),
  whyItem('同旁内角互补，依据是性质', cut(48), 3, 5, 'a ∥ b，∠3 和 ∠5 是同旁内角', '∠3 + ∠5 = 180°', 'prop', 'co', '∵ a∥b（已知），∠3 和 ∠5 是同旁内角，∴ ∠3 + ∠5 = 180°（两直线平行，同旁内角互补）。由平行推角，用的也是性质。', [
    [law('crit', 'co'), '这是判定：已知角互补，推平行。这一步是已知 a∥b，推角互补。'],
    ...other('co', 'prop'),
  ]),
  whyItem('同位角相等，推平行，依据是判定', cut(48), 1, 5, '∠1 = ∠5，∠1 和 ∠5 是同位角', 'a ∥ b', 'crit', 'corr', '∵ ∠1 = ∠5（已知），∠1 和 ∠5 是同位角，∴ a∥b（同位角相等，两直线平行）。由角推平行，用的是判定。', [
    [law('prop', 'corr'), '这是性质：已知平行，推角相等。这一步是已知角相等，推平行。'],
    [law('crit', 'alt'), '∠1 和 ∠5 是同位角，不是内错角。'],
    ['对顶角相等', '∠1 和 ∠5 不在同一个交点上，不是对顶角；这一步要推的是 a∥b。'],
  ]),
  whyItem('同旁内角互补，推平行，依据是判定', cut(48), 3, 5, '∠3 + ∠5 = 180°，∠3 和 ∠5 是同旁内角', 'a ∥ b', 'crit', 'co', '∵ ∠3 + ∠5 = 180°（已知），∠3 和 ∠5 是同旁内角，∴ a∥b（同旁内角互补，两直线平行）。由角推平行，用的是判定。', [
    [law('prop', 'co'), '这是性质：已知平行，推角互补。这一步是已知角互补，推平行。'],
    [law('crit', 'corr'), '∠3 和 ∠5 是同旁内角，不是同位角；它们是互补，不是相等。'],
    [law('crit', 'alt'), '∠3 和 ∠5 是同旁内角，不是内错角。'],
  ]),
  whyItem('对顶角相等，不用平行线', cut(70), 1, 4, '∠1 和 ∠4 是对顶角', '∠1 = ∠4', 'vert', 'corr', '∵ ∠1 和 ∠4 是对顶角，∴ ∠1 = ∠4（对顶角相等）。这一步不用平行线。', [
    [law('prop', 'corr'), '∠1 和 ∠4 在同一个交点上，是对顶角，不是同位角。'],
    [law('prop', 'alt'), '∠1 和 ∠4 在同一个交点上，是对顶角，不是内错角。'],
    ['邻补角互补', '∠1 和 ∠4 是对顶角，相等；邻补角才互补。'],
  ]),
  whyItem('内错角相等，推平行，依据是判定', cut(48), 4, 5, '∠4 = ∠5，∠4 和 ∠5 是内错角', 'a ∥ b', 'crit', 'alt', '∵ ∠4 = ∠5（已知），∠4 和 ∠5 是内错角，∴ a∥b（内错角相等，两直线平行）。由角推平行，用的是判定。', [
    [law('prop', 'alt'), '这是性质：已知平行，推角相等。这一步是已知角相等，推平行。'],
    [law('crit', 'corr'), '∠4 和 ∠5 是内错角，不是同位角。'],
    [law('crit', 'co'), '∠4 和 ∠5 是内错角，是相等，不是互补。'],
  ]),
];

// ---------- 第三关：速算 ----------
const FAST = [
  {
    q: '∠1 与 ∠2 是同位角，∠1 = 2x°，∠2 = 54°。a ∥ b 时，x 是多少？',
    ok: '27',
    bad: [
      ['54', '54 是 ∠2 的度数。∠1 = 2x°，x 是它的一半。'],
      ['13', '13 的话 ∠1 = 26°，和 ∠2 不相等。'],
      ['108', '108 的话 ∠1 = 216°，比平角还大，不可能。'],
    ],
    note: '∵ a∥b，∠1 与 ∠2 是同位角，∴ ∠1 = ∠2（两直线平行，同位角相等），2x° = 54°，x = 27。',
    v: { rule: 'half', a: 54 },
  },
  {
    q: '∠1 与 ∠2 是内错角，∠1 = 3x°，∠2 = 81°。a ∥ b 时，x 是多少？',
    ok: '27',
    bad: [
      ['81', '81 是 ∠2 的度数。∠1 = 3x°，x 是它的三分之一。'],
      ['9', '9 的话 ∠1 = 27°，和 ∠2 不相等。'],
      ['243', '243 的话 ∠1 = 729°，比平角还大，不可能。'],
    ],
    note: '∵ a∥b，∠1 与 ∠2 是内错角，∴ ∠1 = ∠2（两直线平行，内错角相等），3x° = 81°，x = 27。',
    v: { rule: 'third', a: 81 },
  },
  {
    q: '∠1 与 ∠2 是同旁内角，∠1 = 124°。a ∥ b 时，∠2 是多少度？',
    ok: '56°',
    bad: [
      ['124°', '同旁内角互补，两个角加起来是 180°，不是相等。'],
      ['66°', '124° + 66° = 190°，不是 180°。'],
      ['34°', '34° 是 90° − 56°。这里是互补，不是互余。'],
    ],
    note: '∵ a∥b，∠1 与 ∠2 是同旁内角，∴ ∠1 + ∠2 = 180°（两直线平行，同旁内角互补），∠2 = 180° − 124° = 56°。',
    v: { rule: 'supp', a: 124, deg: true },
  },
  {
    q: '∠1 与 ∠2 是同旁内角，∠1 = 2x°，∠2 = 108°。a ∥ b 时，x 是多少？',
    ok: '36',
    bad: [
      ['72', '72 是 ∠1 的度数。∠1 = 2x°，x 是它的一半。'],
      ['108', '108 是 ∠2 的度数。'],
      ['54', '54 的话 ∠1 = 108°，∠1 + ∠2 = 216°，不是 180°。'],
    ],
    note: '∵ a∥b，∠1 与 ∠2 是同旁内角，∴ ∠1 + ∠2 = 180°（两直线平行，同旁内角互补），2x° = 180° − 108° = 72°，x = 36。',
    v: { rule: 'cosupp', a: 108 },
  },
  {
    q: '∠1 与 ∠2 是同位角，∠1 = (x + 20)°，∠2 = 75°。a ∥ b 时，x 是多少？',
    ok: '55',
    bad: [
      ['75', '75 是 ∠2 的度数。∠1 = (x + 20)°，x 要再减 20。'],
      ['95', '95 的话 ∠1 = 115°，和 ∠2 不相等。'],
      ['20', '20 是加上的那一个数，不是 x。'],
    ],
    note: '∵ a∥b，∠1 与 ∠2 是同位角，∴ ∠1 = ∠2（两直线平行，同位角相等），x + 20° = 75°，x = 55。',
    v: { rule: 'less', a: 75, b: 20 },
  },
];

const ROUNDS = [
  { name: '求角', blurb: '看图求角：a∥b，图上给了一个角的度数，求另一个角', ask: '算一算，是多少度？', text: false, items: [] },
  { name: '选理由', blurb: '性质和判定混在一起，选出这一步的依据', ask: '想一想，依据是哪一条？', text: true, items: [] },
  { name: '速算', blurb: '同位角、内错角、同旁内角里求 x、求角度的口算', ask: '算一算，是多少？', text: false, items: [] },
];
const LISTS = [FIND, WHY, FAST];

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
  board.innerHTML = `${it.fig ? `<div class="gq-fig">${it.fig}</div>` : ''}<div class="gq-exp">${rs(tight(it.q))}</div>`;
  actionsEl.innerHTML = `<div class="gq-choices${r.text ? ' is-text' : ''}">${it.opts.map((o, i) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt" data-opt="${i}"><span>${rs(o.html)}</span></button>`).join('')}</div>`;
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
    <h1>平行线性质闯关</h1>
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

/** 卡片上的数：68°、24，都取出 68、24 */
const numOf = (html) => Number(String(html).replace(/[^\d.]/g, ''));
/** 按题目写的算法，把速算的答案重算一遍 */
const expect = (v) => {
  if (v.rule === 'half') return v.a / 2;
  if (v.rule === 'third') return v.a / 3;
  if (v.rule === 'supp') return 180 - v.a;
  if (v.rule === 'less') return v.a - v.b;
  return (180 - v.a) / 2;
};

// ---------- 截图摆位 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, LISTS, cur, startGame, go, pick, askRestart, expect, answer, relation,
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
      Object.assign(G, { score: 1640, rs: [880, 580, 180] });
      G.log = [{ title: FIND[3].q, note: FIND[3].note }, { title: WHY[0].q, note: WHY[0].note }, { title: FAST[1].q, note: FAST[1].note }];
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
  /** 题目里点名的 ∠1、∠5 这些角，图上都得有这个编号 */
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
  /** 图上重读的位置关系。两个角共有的那条线是截线；离截线画出来的第一个端点近的交点算上交点；
   *  编号在交点右边的算线的那一头是 +，朝截线第一个端点那边的算截线的那一头是 + */
  /** 一个角的两条边：两条线上各朝向编号那一头的射线（单位向量） */
  const raysOf = (lines, x) =>
    x.pair.map((i) => {
      const e = lines[i].map((p) => [p[0] - x.cross[0], p[1] - x.cross[1]]).find((v) => v[0] * x.d[0] + v[1] * x.d[1] > 0);
      const L = Math.hypot(...e);
      return [e[0] / L, e[1] / L];
    });
  const kindOf = (lines, a, b) => {
    if (dist(a.cross, b.cross) < 1) {
      // 同一个交点上：有一条公共边的是邻补角，两条边都反过来的是对顶角（看射线，不看编号偏向哪边：邻补角的平分线也可能差不多垂直）
      const ra = raysOf(lines, a), rb = raysOf(lines, b);
      const shared = ra.filter((u) => rb.some((w) => u[0] * w[0] + u[1] * w[1] > 0.99)).length;
      return shared === 1 ? 'adjacent' : shared === 0 ? 'vertical' : 'none';
    }
    const shared = a.pair.filter((i) => b.pair.includes(i));
    if (shared.length !== 1) return 'none';
    const tr = lines[shared[0]], u = [tr[0][0] - tr[1][0], tr[0][1] - tr[1][1]];
    const spot = (x) => {
      const d = [x.cross[0] - tr[0][0], x.cross[1] - tr[0][1]];
      return [d[0] * u[0] + d[1] * u[1], x.d[0] > 0 ? 1 : -1, x.d[0] * u[0] + x.d[1] * u[1] > 0 ? 1 : -1];
    };
    const s0 = spot(a), s1 = spot(b);
    const c0 = s0[0] > s1[0] ? 0 : 1;
    return relation([c0, s0[1], s0[2]], [1 - c0, s1[1], s1[2]]);
  };
  /** 图上写着 s1、s2 的两个角：量出来的度数和位置关系 */
  const figPair = (it, s1, s2) => {
    const fig = read(it.fig), angs = anglesIn(fig);
    const a = angs.find((x) => x.s === s1), b = angs.find((x) => x.s === s2);
    if (!a || !b) throw new Error(`图上找不到「${s1}」「${s2}」`);
    return { a, b, kind: kindOf(fig.lines, a, b), fig };
  };
  /** 一个角在图上的位置 [哪个交点（0 上 1 下）, 在线的哪一头（+ 右 − 左）, 在截线的哪一头（+ 上 − 下）]，和教材图 2-28 的编号同一个说法。
   *  这个角的两条边里，和第三条线也相交的那条是截线；截线是从上端往下端画的，上线、下线都是从左端往右端画的 */
  const posOfLabel = (fig, x) => {
    const third = [0, 1, 2].find((i) => !x.pair.includes(i));
    const ti = x.pair.find((i) => crossAt(fig.lines[i], fig.lines[third]));
    const li = x.pair.find((i) => i !== ti);
    const tr = fig.lines[ti], ln = fig.lines[li];
    const up = [tr[0][0] - tr[1][0], tr[0][1] - tr[1][1]], rt = [ln[1][0] - ln[0][0], ln[1][1] - ln[0][1]];
    const other = crossAt(fig.lines[ti], fig.lines[third]);
    const proj = (c) => (c[0] - tr[0][0]) * up[0] + (c[1] - tr[0][1]) * up[1];
    return [proj(x.cross) >= proj(other) ? 0 : 1, x.d[0] * rt[0] + x.d[1] * rt[1] > 0 ? 1 : -1, x.d[0] * up[0] + x.d[1] * up[1] > 0 ? 1 : -1];
  };

  // ---------- 题目本身：把每一道题的答案重算一遍 ----------
  let bad = [];
  check('位置的规矩和教材图 2-28 一致：同位角 (1,5)(2,6)(3,7)(4,8)，内错角 (3,6)(4,5)，同旁内角 (3,5)(4,6)，对顶角 (1,4)(2,3)(5,8)(6,7)', TABLE.every(([kind, ...pairs]) => pairs.every(([m, k]) => relation(STD[m], STD[k]) === kind && relation(STD[k], STD[m]) === kind)) && [[1, 4], [2, 3], [5, 8], [6, 7]].every(([m, k]) => relation(STD[m], STD[k]) === 'vertical') && [[1, 3], [5, 7]].every(([m, k]) => relation(STD[m], STD[k]) === 'adjacent'));
  check('求角的规矩：同位角、内错角、对顶角相等，同旁内角、邻补角互补；隔着两步的也能算', answer({ from: 1, x: 65, to: 5 }) === 65 && answer({ from: 5, x: 48, to: 3 }) === 132 && answer({ from: 1, x: 70, to: 4 }) === 70 && answer({ from: 5, x: 38, to: 6 }) === 142 && answer({ from: 5, x: 38, to: 8 }) === 38 && answer({ from: 1, x: 70, to: 8, via: [4] }) === 70 && answer({ from: 1, x: 70, to: 6, via: [2] }) === 110);
  check('速算的规矩', expect({ rule: 'half', a: 54 }) === 27 && expect({ rule: 'supp', a: 124 }) === 56 && expect({ rule: 'third', a: 81 }) === 27 && expect({ rule: 'cosupp', a: 108 }) === 36 && expect({ rule: 'less', a: 75, b: 20 }) === 55);

  FIND.forEach((it, k) => {
    try {
      bad.push(...tidy(it, k));
      const v = it.v;
      if (!it.fig || !it.fig.includes('<svg')) bad.push(`第 ${k + 1} 题没有图`);
      if (!it.fig.includes(`>${v.x}°<`) || !it.fig.includes('>?<')) bad.push(`第 ${k + 1} 题图上没写 ${v.x}° 和「?」`);
      // 题里点名的角只有图上那两个（要转两步的，中间那个也可以点名）
      if (![...it.q.matchAll(/∠(\d)/g)].map((m) => m[1]).every((d) => d === String(v.from) || d === String(v.to) || [...(v.via || [])].includes(Number(d)))) bad.push(`第 ${k + 1} 题题目点名的角不是图上那两个`);
      if (it.ok !== `${answer(v)}°`) bad.push(`第 ${k + 1} 题的卡片没按规矩写`);
      for (const [html] of it.bad) if (numOf(html) === answer(v)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (!it.q.startsWith('a ∥ b，')) bad.push(`第 ${k + 1} 题没说 a ∥ b`);
      // 图上重读：给了度数的角量出来就是那个度数，要求的角量出来是答案；两个角的位置和按编号算的一样
      const byLab = figPair(it, `${v.x}°`, '?');
      if (byLab.a.deg !== v.x || byLab.b.deg !== answer(v)) bad.push(`第 ${k + 1} 题图上量出来是 ${byLab.a.deg}° 和 ${byLab.b.deg}°，题目写的是 ${v.x}° 和 ${answer(v)}°`);
      // 写着度数的角在图上的位置就是 ∠from 的编号位置，写着「?」的就是 ∠to 的：按教材图 2-28 的编号量
      const pf = posOfLabel(byLab.fig, byLab.a), pt = posOfLabel(byLab.fig, byLab.b);
      if (pf.join() !== STD[v.from].join()) bad.push(`第 ${k + 1} 题写着 ${v.x}° 的角在图上的位置是 ${pf}，∠${v.from} 应该在 ${STD[v.from]}`);
      if (pt.join() !== STD[v.to].join()) bad.push(`第 ${k + 1} 题写着「?」的角在图上的位置是 ${pt}，∠${v.to} 应该在 ${STD[v.to]}`);
      const want = relation(STD[v.from], STD[v.to]);
      if (byLab.kind !== want) bad.push(`第 ${k + 1} 题图上两个角的位置是 ${byLab.kind}，按编号算的是 ${want}`);
      // 题里说的数和讲解里的数对得上
      if (!it.note.includes(`${answer(v)}°`)) bad.push(`第 ${k + 1} 题的讲解里没有答案`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第一关十道题：按位置的规矩重算都对；图上量出的度数、角的位置都和题目对得上', FIND.length === 10 && !bad.length, bad.join('；'));
  bad = [];
  WHY.forEach((it, k) => {
    try {
      bad.push(...tidy(it, k));
      const v = it.v;
      if (!it.fig || !it.fig.includes('<svg') || !named(it)) bad.push(`第 ${k + 1} 题的图缺了题目里点名的角`);
      const [pre, con] = it.q.split('，∴ ');
      if (!con || !pre.startsWith('∵ ')) bad.push(`第 ${k + 1} 题没有写成「∵ …，∴ …」`);
      else {
        const concl = con.replace('。这一步的依据是？', '');
        // 性质：条件里有平行，结论是角的关系；判定：条件是角的关系，结论是平行；对顶角：同一个交点上
        if (v.kind === 'prop' && (!pre.includes('∥') || concl.includes('∥') || !concl.includes('∠'))) bad.push(`第 ${k + 1} 题说是性质，可条件里没有平行或者结论不是角`);
        if (v.kind === 'crit' && (pre.includes('∥') || !concl.includes('∥'))) bad.push(`第 ${k + 1} 题说是判定，可条件里有平行或者结论不是平行`);
        if (v.kind === 'vert' && (pre.includes('∥') || concl.includes('∥') || concl.includes('180°'))) bad.push(`第 ${k + 1} 题说是对顶角，条件或结论不对`);
        const said = (pre.match(/同位角|内错角|同旁内角|对顶角/) || [''])[0];
        const want = v.kind === 'vert' ? '对顶角' : P[v.pair];
        if (said !== want) bad.push(`第 ${k + 1} 题题目说的是「${said}」，按 ${want} 写的`);
        // 同旁内角互补：性质写在结论里，判定写在条件里；别的几类是相等
        const fact = v.kind === 'prop' ? concl : pre;
        if (v.kind !== 'vert' && v.pair === 'co' && !fact.includes('180°')) bad.push(`第 ${k + 1} 题是同旁内角，${v.kind === 'prop' ? '结论' : '条件'}里该有 180°`);
        if (v.kind !== 'vert' && v.pair !== 'co' && !/= ∠/.test(fact)) bad.push(`第 ${k + 1} 题不是同旁内角，${v.kind === 'prop' ? '结论' : '条件'}该是相等`);
        // 卡片的话：性质以「两直线平行」开头，判定以「两直线平行」结尾，对顶角只有一种说法
        const okTxt = plain(it.ok);
        if (v.kind === 'prop' && !okTxt.startsWith('两直线平行')) bad.push(`第 ${k + 1} 题性质那张卡片的话不对`);
        if (v.kind === 'crit' && !okTxt.endsWith('两直线平行')) bad.push(`第 ${k + 1} 题判定那张卡片的话不对`);
        if (v.kind !== 'vert' && !okTxt.includes(want)) bad.push(`第 ${k + 1} 题对的卡片没说是${want}`);
        if (v.kind === 'vert' && okTxt !== '对顶角相等') bad.push(`第 ${k + 1} 题对顶角那张卡片的话不对`);
      }
      for (const [html] of it.bad) if (plain(html) === plain(it.ok)) bad.push(`第 ${k + 1} 题的错卡片和对的卡片一样`);
      // 图上重读：两个角的位置和题目说的一样
      const fp = figPair(it, String(v.from), String(v.to));
      const want = v.kind === 'vert' ? 'vertical' : v.pair;
      if (fp.kind !== want) bad.push(`第 ${k + 1} 题图上 ∠${v.from}、∠${v.to} 的位置是 ${fp.kind}，题目说的是 ${want}`);
    } catch (e) {
      bad.push(`第 ${k + 1} 题算不了：${e.message}`);
    }
  });
  check('第二关七道题：条件、结论、卡片的话和性质、判定、对顶角的规矩对得上；图上两个角的位置和题目说的一样', WHY.length === 7 && !bad.length, bad.join('；'));
  bad = [];
  FAST.forEach((it, k) => {
    try {
      bad.push(...tidy(it, k));
      if (numOf(it.ok) !== expect(it.v)) bad.push(`第 ${k + 1} 题的答案不对`);
      for (const [html] of it.bad) if (numOf(html) === expect(it.v)) bad.push(`第 ${k + 1} 题的错卡片 ${html} 其实是对的`);
      if (it.ok !== `${expect(it.v)}${it.v.deg ? '°' : ''}` || it.q.includes('x') === it.ok.includes('°')) bad.push(`第 ${k + 1} 题问 x 的没写数、问角的没带度`);
      if (it.fig) bad.push(`第 ${k + 1} 题速算带了图`);
      if (!it.q.includes('a ∥ b')) bad.push(`第 ${k + 1} 题没说 a ∥ b`);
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
  check('现在的窗口下，二十二道题的卡片、图和答错以后的话都在台面里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));

  // ---------- 第一关 ----------
  startGame();
  let minH = buttonHeights();
  check('一开局是第一关第一题，台面上是题图和一句话，下面四张卡片是度数', G.screen === 'play' && G.round === 0 && G.idx === 0 && actionsEl.querySelectorAll('.gq-opt').length === 4 && board.querySelector('.gq-fig svg') && board.querySelector('.gq-exp')?.textContent === FIND[0].q && board.getAttribute('aria-hidden') === 'true' && askEl.textContent === '算一算，是多少度？' && !actionsEl.querySelector('.gq-choices').classList.contains('is-text'), board.textContent);
  let it = cur();
  check('四张卡片各不相同，对的那张是 65°', new Set(it.opts.map((o) => o.html)).size === 4 && it.opts[it.ok].html === '65°', it.opts.map((o) => o.html).join(' '));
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
  for (let i = 2; i < FIND.length; i++) { seeQ(); pick(cur().ok); }
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();
  seeQ();

  // ---------- 第二关 ----------
  it = cur();
  check('第二关：台面上是一句推理和图，问依据是哪一条，四张卡片写着依据', G.round === 1 && board.querySelector('.gq-fig svg') && board.querySelector('.gq-exp')?.textContent === WHY[0].q && actionsEl.querySelectorAll('.gq-opt').length === 4 && actionsEl.querySelector('.gq-choices').classList.contains('is-text') && askEl.textContent === '想一想，依据是哪一条？', board.textContent);
  check('四张卡片各不相同，对的那张是「两直线平行，同位角相等」', new Set(it.opts.map((o) => o.html)).size === 4 && plain(it.opts[it.ok].html) === '两直线平行，同位角相等' && it.opts[it.ok].html.includes('gq-w'), it.opts.map((o) => plain(o.html)).join(' '));
  minH = Math.min(minH, buttonHeights());
  const wrong2 = wrongs()[0];
  pick(wrong2);
  check('点错一张：记一次错，说说错在哪', G.miss === 1 && promptEl.dataset.tone === 'bad' && text() === it.opts[wrong2].why, text());
  pick(it.ok);
  check('点对：得 60 分', G.score === 940 && G.idx === 1 && G.marks[1][0] === 60, String(G.score));
  it = cur();
  for (const i of wrongs()) pick(i);
  check('错两次：对的那张亮出来', G.reveal && actionsEl.querySelector(`[data-opt="${it.ok}"]`).classList.contains('is-reveal'));
  pick(it.ok);
  check('亮出答案后点对：得 20 分', G.score === 960 && G.idx === 2, String(G.score));
  for (let i = 2; i < WHY.length; i++) { seeQ(); pick(cur().ok); }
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
  check('答错过的 6 道题都记在成绩单上', G.log.length === 6 && cardEl.querySelectorAll('.gq-log li').length === 6 && G.log[2].title === WHY[0].title, G.log.map((l) => l.title).join(' | '));
  // 成绩单再长也不能伸出台面：按嵌进课页时的高度（40rem）量，答错的题很多时在卡片里滚
  G.log = Array.from({ length: 12 }, (_, i) => ({ title: i % 2 ? WHY[i % 7].title : FIND[i % 10].title, note: i % 2 ? WHY[i % 7].note : FIND[i % 10].note }));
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
