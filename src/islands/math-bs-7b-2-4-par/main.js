// 作平行线：北师大版七年级下册第二章第 4 节「动手」里的小件。过直线 l 外一点 P 作 l 的平行线，两种作法切换着看：
//   照着 ∠1 作 ∠2：在 l 上取 Q、R，连接 PQ，用尺规把 ∠PQR 搬到 P 上，画射线 PS（内错角相等，两直线平行）；
//   三弧法：在 l 上取 A，三条弧作出 C，作直线 PC（两个三角形重合，内错角相等，两直线平行）。
// 画弧以前先点一点针尖落在哪个点，点对了圆规才落下来，慢慢把弧画出来。作完可以拖动点 P（或点 A）换一个位置。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { n, lerp, dist, along, angOf, line, path, text, dot, arcPath, hingeOf, compassSvg, sideFor, createPlayer, rayParts, arcParts, measureParts, animSvg } from '../_shared/compass.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演动画，每一步直接落到末尾
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 470, VH = 290;
const LY = 244; // 直线 l 的高度
const LX0 = 24, LX1 = 446; // 直线 l 的两头
const LEG = 80; // 圆规一条脚的长（两种作法的弧半径最长 134，两脚张开 160 以内；作法一的 P 最高时铰链、把手还在画面里）
const MARGIN = 12; // 弧伸出要交的线多少度
const KR = 9; // 圆点的半径
// 每一段多慢（毫秒）：尺子放上、画线、圆规落下来、张开、画弧、抬起来。尺规作图要慢，弧才看得清
const HOVER = 500, SETTLE = 500, OPEN = 600, SWEEP = 2400, SWEEP_SHORT = 1800, LIFT = 500, RULER = 500, DRAW = 1400;
const MS = { hover: HOVER, settle: SETTLE, open: OPEN, sweep: SWEEP, lift: LIFT, ruler: RULER, draw: DRAW };

// ---------- 作法一：照着 ∠1 作 ∠2 ----------
const M = [95, LY], Qp = [205, LY], R = [345, LY]; // l 上的三个点
const DP = 110, DS = 92, RA = 46; // QP 的长、PS 的长、作图弧的半径
const TH_MIN = 50, TH_MAX = 72, TH_HOME = 62; // ∠1 的度数范围
const NAME_A = { M: 'M', Q: 'Q', R: 'R', P: 'P', C: 'C', D: 'D', C2: 'C′', D2: 'D′', S: 'S' };
/** 作法的五步。kind 是 ray 的画线（按一下按钮）；arc、measure 画弧（先点针尖落在哪个点，点对了才画）。
 *  asks 里每一问：ok 是对的点，bad 里是点错了以后说的话 */
const STEPS_A = [
  { name: '连接 PQ', text: '在 l 上取点 Q、R，连接 PQ。', kind: 'ray', from: 'P', to: 'Q', btn: '连接 PQ' },
  { name: '以 Q 为圆心画弧', text: '以 Q 为圆心、适当长为半径画弧，交 QP 于 C，交 QR 于 D。', kind: 'arc', asks: [{ ok: 'Q', bad: { P: '新角的顶点 P 是第 3 步的圆心。第 2 步先在原来的角 ∠1 上画弧。', R: 'R 只是 l 上取的点，用来定 ∠1 的一边。', M: 'M 是直线 l 上的点，不是圆心。' } }] },
  { name: '以 P 为圆心画弧', text: '半径不变，以 P 为圆心画弧，交 PQ 于 C′。', kind: 'arc', asks: [{ ok: 'P', bad: { Q: '以 Q 为圆心的弧刚画过。第 3 步要把同样的开口搬到 P 上。', C: 'C 是弧和 QP 的交点，第 4 步才用它量 CD。', R: 'R 是 l 上取的点，不是圆心。' } }] },
  {
    name: '量 CD，以 C′ 为圆心画弧',
    text: '圆规的针尖落在 C、笔尖落在 D，量出 CD；针尖落在 C′、开口不变画弧，交前一条弧于 D′。',
    kind: 'measure',
    asks: [
      { q: '先量 CD：针尖落在哪个点？', ok: 'C', bad: { D: '针尖落在 D、笔尖落在 C，量的也是这么长；可是下一步针尖要落到 C′ 上，和 C′ 对应的是 C，所以针尖落在 C。', C2: 'C′ 在 P 的旁边，量 CD 要回到 Q 的角上去。', Q: 'Q 是 ∠1 的顶点；CD 是弧上两点间的距离，针尖要落在弧上的点 C。' } },
      { q: 'CD 量好了。接着画弧：针尖落在哪个点？', ok: 'C2', bad: { P: '落在 P 画出的弧和前一条弧同圆心，交不出 D′。', C: 'C 在 Q 的角上；要把 CD 搬到 P 旁边，针尖得落在 C′。', D: 'D 是量 CD 时笔尖落过的点，不是圆心。' } },
    ],
  },
  { name: '画射线 PS', text: '过 P、D′ 画射线 PS。', kind: 'ray', from: 'P', to: 'S', btn: '画射线 PS' },
];
const ROWS_A = [
  '∵ ∠2 是照着 ∠1 作出来的，∴ ∠2 = ∠1（作一个角等于已知角）。',
  '∵ ∠1 和 ∠2 是直线 l、PS 被 PQ 所截的内错角，∠2 = ∠1，∴ PS∥l（内错角相等，两直线平行）。',
];
const LINE_A = [
  '在 l 上取了 Q、R。连接 PQ，∠PQR 就是要照着作的角，记作 ∠1。',
  '圆规只量长短：开口不变，画出来的弧半径就相同。',
  '弧和 ∠1 的两边交于 C、D。CD 是下一步要搬到 P 旁边的长度。',
  '∵ 第 2、3 步圆规的开口没有变，∴ QC = PC′，QD = PD′。',
  '∵ CD 和 C′D′ 是开口不变量出、画出的，∴ CD = C′D′。',
  '∵ ∠2 是照着 ∠1 作出来的，∴ ∠2 = ∠1（作一个角等于已知角）。∵ ∠1 和 ∠2 是直线 l、PS 被 PQ 所截的内错角，∠2 = ∠1，∴ PS∥l（内错角相等，两直线平行）。',
];
/** 第几步以后哪个点才有 */
const VIS_A = { C: 2, D: 2, C2: 3, D2: 4, S: 5 };
/** 作法一的点：∠PQR = th°；PS 和 l 平行、朝左，∠QPS = th°，和 ∠1 是内错角 */
function ptsA(th) {
  const v = [Math.cos(th * RAD), -Math.sin(th * RAD)]; // Q→P 的方向
  const P = [Qp[0] + v[0] * DP, Qp[1] + v[1] * DP];
  return { M, Q: Qp, R, P, S: [P[0] - DS, P[1]], C: [Qp[0] + v[0] * RA, Qp[1] + v[1] * RA], D: [Qp[0] + RA, LY], C2: [P[0] - v[0] * RA, P[1] - v[1] * RA], D2: [P[0] - RA, P[1]] };
}
/** 作法一的三条弧：第 1 条以 Q 为圆心，交 QP 于 C、QR 于 D；第 2 条以 P 为圆心、半径不变，交 PQ 于 C′；
 *  第 3 条以 C′ 为圆心、CD 为半径，交第 2 条弧于 D′ */
function arcsA(th) {
  const p = ptsA(th), a3 = angOf(p.C2, p.D2);
  return { 1: { c: Qp, r: RA, from: MARGIN, to: -(th + MARGIN) }, 2: { c: p.P, r: RA, from: 180 - th - MARGIN, to: 180 + MARGIN }, 3: { c: p.C2, r: dist(p.C, p.D), from: a3 + 25, to: a3 - 25 } };
}
/** 作法一的点名写在哪（画面坐标，字的中线） */
function labelsA(th) {
  const p = ptsA(th), out = [-Math.sin(th * RAD), -Math.cos(th * RAD)]; // out 和 QP 垂直、朝 ∠1 的外面（左上）；C′ 的名字写在它的反方向，朝 ∠2 的外面
  return {
    M: [M[0], LY + 19], Q: [Qp[0], LY + 19], R: [R[0], LY + 19], P: [p.P[0] + 14, p.P[1] + 5], S: [p.S[0], p.S[1] - 16],
    C: [p.C[0] + out[0] * 17, p.C[1] + out[1] * 17], D: [p.D[0] + 14, LY + 19], C2: [p.C2[0] - out[0] * 17, p.C2[1] - out[1] * 17], D2: [p.D2[0], p.D2[1] - 16],
    n1: along(Qp, -th / 2, 40), n2: along(p.P, 180 - th / 2, 40), l: [LX0 + 12, LY - 12], // D 的名字写在右下，避开第 1 条弧伸过 l 的那一截；l 写在左头
  };
}

// ---------- 作法二：三弧法 ----------
const L = [60, LY], R2 = [436, LY]; // l 的两头上的点
const PB_ = [225, 140]; // l 外的一点 P
const AX_MIN = 250, AX_MAX = 305, AX_HOME = 290; // A 在 l 上的位置（弧的半径最长 134，圆规两脚张开 80×2 以内才够得着；R 和第 3 条弧交 l 的点不打架）
const NAME_B = { L: 'L', B: 'B', A: 'A', R: 'R', P: 'P', C: 'C' };
const STEPS_B = [
  { name: '以 A 为圆心、AP 为半径画弧', text: '以 A 为圆心、AP 为半径画弧，交 l 于 B。', kind: 'arc', open: true, asks: [{ ok: 'A', bad: { P: '针尖落在 A、笔尖落在 P，张开的两脚才是 AP；画弧时针尖也在 A。', L: 'L 是直线 l 上的点，和这条弧没有关系。', R: 'R 在 l 上 A 的右边；第 1 条弧以 A 为圆心，交 l 于 A 左边的 B。' } }] },
  { name: '以 P 为圆心、PA 为半径画弧', text: '以 P 为圆心、PA 为半径画弧。', kind: 'arc', open: true, asks: [{ ok: 'P', bad: { A: '以 A 为圆心的弧刚画过。第 2 条弧以 P 为圆心。', B: 'B 是第 1 条弧和 l 的交点，不是圆心。', L: 'L 是直线 l 上的点，不是圆心。' } }] },
  { name: '量 PB，以 A 为圆心、PB 为半径画弧', text: '针尖落在 P、笔尖落在 B，量出 PB；以 A 为圆心、PB 为半径画弧，交第 2 条弧于 C。', kind: 'measure3', asks: [{ ok: 'A', bad: { P: '以 P 为圆心的弧刚画过。第 3 条弧要交它于 C，圆心得是 A。', B: 'B 是第 1 条弧和 l 的交点；第 3 条弧要以 A 为圆心，才能交第 2 条弧于 C。', L: 'L 是直线 l 上的点，和第 3 条弧没有关系。' } }] },
  { name: '作直线 PC', text: '作直线 PC。', kind: 'ray', from: 'Pl', to: 'Cr', btn: '作直线 PC' },
];
const ROWS_B = [
  '∵ AB 是第 1 条弧的半径，AP 是第 2 条弧的半径，两条弧同一个半径，∴ AB = AP = PC。',
  '∵ AC 是第 3 条弧画出来的，这条弧的半径是 PB，∴ AC = PB。',
  '∵ AB = PC，BP = CA，AP 是公共边，∴ △ABP 和 △PCA 重合，∠BPA = ∠PAC。∵ ∠BPA 和 ∠PAC 是直线 l、PC 被 PA 所截的内错角，∠BPA = ∠PAC，∴ PC∥l（内错角相等，两直线平行）。',
];
const LINE_B = [
  '点 P 在直线 l 外，在 l 上取了点 A，连接 PA。三条弧的半径都是 AP 或 PB。',
  '∵ AB 是第 1 条弧的半径，AP 也是，∴ AB = AP。',
  '∵ 第 2 条弧还是以 AP 为半径，∴ 它上面的点到 P 的距离都是 AP，C 是两条弧的交点，PC = AP。',
  '∵ AC 是第 3 条弧画出来的，这条弧的半径是 PB，∴ AC = PB。',
  '∵ AB = PC，BP = CA，AP 是公共边，∴ △ABP 和 △PCA 重合，∠BPA = ∠PAC。∵ ∠BPA 和 ∠PAC 是直线 l、PC 被 PA 所截的内错角，∴ PC∥l（内错角相等，两直线平行）。',
];
const VIS_B = { B: 1, C: 3 };
/** 作法二的点：AB = AP = PC，AC = PB；H 是第 3 条弧和 l 的交点（没有名字） */
function ptsB(ax) {
  const A = [ax, LY], AP = dist(A, PB_);
  const B = [ax - AP, LY], PB = dist(PB_, B);
  return { L, R: R2, A, P: PB_, B, C: [PB_[0] + AP, PB_[1]], H: [ax + PB, LY], Pl: [PB_[0] - 60, PB_[1]], Cr: [PB_[0] + AP + 60, PB_[1]] };
}
/** 作法二的三条弧。每条弧从 from 转到 to，差不到半圈（差过了半圈，SVG 会画成另一侧圆心的弧） */
function arcsB(ax) {
  const p = ptsB(ax);
  return {
    1: { c: p.A, r: dist(p.A, p.P), from: angOf(p.A, p.P), to: 180 - MARGIN - 360 }, // 从 P 往左下画下来，交 l 于 B
    2: { c: p.P, r: dist(p.A, p.P), from: angOf(p.P, p.A), to: -MARGIN }, // 从 A 画过去，交过 P 的水平线于 C
    3: { c: p.A, r: dist(p.P, p.B), from: MARGIN, to: angOf(p.A, p.C) - MARGIN }, // 从 l 上 A 的右边画上去，交第 2 条弧于 C
  };
}
function labelsB(ax) {
  const p = ptsB(ax);
  return { L: [L[0], LY + 19], R: [R2[0], LY + 19], A: [p.A[0], LY + 19], B: [p.B[0] + 14, LY + 19], P: [p.P[0] - 10, p.P[1] - 16], C: [p.C[0] + 12, p.C[1] - 12], l: [LX0 + 12, LY - 12] };
}

// ---------- 状态 ----------
const S = { mode: 'A', th: TH_HOME, ax: AX_HOME, step: 0, phase: 'ask', sub: 0, miss: 0, wrong: null, hint: '', why: false, drag: false, anim: null };
// step 是作完了几步；phase 是 ask 等学生、anim 圆规在画、done 都作完；sub 是这一步的第几问
let player = createPlayer(INSTANT || STILL);
const figEl = $('#fig'), legendEl = $('#legend'), stepsEl = $('#steps'), askEl = $('#ask'), presetsEl = $('#presets'), whyEl = $('#why'), resetEl = $('#reset'), lineEl = $('#line'), modeEl = $('#mode');
const mainEl = $('main');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const isA = () => S.mode === 'A';
const STEPS = () => (isA() ? STEPS_A : STEPS_B);
const NAME = () => (isA() ? NAME_A : NAME_B);
const pts = () => (isA() ? ptsA(S.th) : ptsB(S.ax));
const arcs = () => (isA() ? arcsA(S.th) : arcsB(S.ax));
const labels = () => (isA() ? labelsA(S.th) : labelsB(S.ax));
const visible = (k) => ((isA() ? VIS_A : VIS_B)[k] || 0) <= S.step;
const step = () => STEPS()[S.step];
const asks = () => step()?.asks || null;
const ask = () => (asks() ? asks()[S.sub] : null);
const done = () => S.step >= STEPS().length;

/** 两个方向的夹角（0° 到 180°），从画面上的点量 */
const ang = (v, p, q) => {
  const a = [p[0] - v[0], p[1] - v[1]], b = [q[0] - v[0], q[1] - v[1]];
  return (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
};
/** 平行记号：线上的一个小箭头，朝着 ang */
function arrow(c, ang_) {
  const tip = along(c, ang_, 6), p1 = along(c, ang_ + 150, 10), p2 = along(c, ang_ - 150, 10);
  return `<polyline class="pp-arrow" points="${n(tip[0])},${n(tip[1])} ${n(p1[0])},${n(p1[1])} ${n(c[0])},${n(c[1])} ${n(p2[0])},${n(p2[1])}"/>`;
}

// ---------- 画面 ----------
function render() {
  const P = pts(), Lb = labels(), A = arcs(), why = S.why && done(), fin = done();
  let h = line('pp-l', [LX0, LY], [LX1, LY]) + text('pp-lab pp-lname', Lb.l, 'l');
  if (isA()) {
    if (S.step >= 1) h += line('pp-new', P.P, P.Q);
    if (S.step >= 2) h += path('pp-arc', arcPath(A[1]));
    if (S.step >= 3) h += path('pp-arc', arcPath(A[2]));
    if (S.step >= 4) h += path('pp-arc', arcPath(A[3]));
    if (fin) h += line('pp-new', P.P, P.S) + arrow([P.S[0] + 24, P.P[1]], 180) + arrow([300, LY], 0);
    // ∠1 的记号；作完以后 ∠2 的记号
    h += path('pp-mark', `M${n(along(P.Q, -S.th, 26)[0])},${n(along(P.Q, -S.th, 26)[1])} A26,26 0 0 1 ${n(along(P.Q, 0, 26)[0])},${n(along(P.Q, 0, 26)[1])}`) + text('pp-num', Lb.n1, '1');
    if (fin) h += path('pp-mark pp-mark--new', `M${n(along(P.P, 180 - S.th, 26)[0])},${n(along(P.P, 180 - S.th, 26)[1])} A26,26 0 0 1 ${n(along(P.P, 180, 26)[0])},${n(along(P.P, 180, 26)[1])}`) + text('pp-num', Lb.n2, '2');
    if (why) {
      for (const [a, b] of [['Q', 'C'], ['Q', 'D'], ['P', 'C2'], ['P', 'D2']]) h += line('pp-rad', P[a], P[b]);
      h += line('pp-dash', P.C, P.D) + line('pp-dash', P.C2, P.D2);
    }
  } else {
    h += line('pp-dash pp-given', P.P, P.A);
    if (S.step >= 1) h += path('pp-arc', arcPath(A[1]));
    if (S.step >= 2) h += path('pp-arc', arcPath(A[2]));
    if (S.step >= 3) h += path('pp-arc', arcPath(A[3]));
    if (fin) h += line('pp-new', P.Pl, P.Cr) + arrow([P.Pl[0] + 26, P.P[1]], 0) + arrow([345, LY], 0); // l 上的箭头放在 A 和第 3 条弧交 l 的点之间
    if (why) {
      for (const [a, b] of [['A', 'B'], ['A', 'P'], ['P', 'C']]) h += line('pp-rad', P[a], P[b]);
      h += line('pp-dash', P.P, P.B) + line('pp-dash', P.A, P.C);
    }
  }
  // 点错了以后：以那个点为圆心也会画出一条弧，虚线画出来看看它交不上该交的地方
  if (S.wrong && S.phase === 'ask') {
    const k = S.step + 1, a = arcs();
    const wrong = isA() ? (k === 4 && S.sub === 1 ? { c: P[S.wrong], r: a[3].r, from: a[3].from, to: a[3].to } : { c: P[S.wrong], r: RA, from: MARGIN, to: -(S.th + MARGIN) }) : { c: P[S.wrong], r: a[k].r, from: a[k].from, to: a[k].to };
    h += path('pp-wrong', arcPath(wrong));
  }
  if (S.anim) h += animSvg(S.anim, LEG, 'pp');
  // 点的名字和圆点
  for (const k of Object.keys(NAME())) if (visible(k) || !VIS(k)) h += text('pp-lab', Lb[k], NAME()[k]);
  for (const k of Object.keys(NAME())) if (visible(k) || !VIS(k)) h += dot('pp-dot', P[k]);
  h += dot('pp-knob', isA() ? P.P : P.A);
  // 该点的时候：能点的点画一圈亮环；错了两次，对的那个点亮成金色
  const a = S.phase === 'ask' ? ask() : null;
  if (a) {
    for (const k of [a.ok, ...Object.keys(a.bad)]) {
      const hint = k === a.ok && S.miss >= 2;
      h += dot(`pp-ring${hint ? ' is-hint' : ''}`, P[k], hint ? 14 : 12) + dot('pp-halo', P[k], 12) + `<circle class="pp-hit" data-p="${k}" cx="${n(P[k][0])}" cy="${n(P[k][1])}" r="24" tabindex="0" role="button" aria-label="针尖落在点 ${NAME()[k]}"/>`;
    }
  }
  figEl.innerHTML = h;
  renderSide();
}
/** 这一点是不是一开始就有的（不是作出来的） */
const VIS = (k) => (isA() ? VIS_A : VIS_B)[k];
function lineText() {
  return (isA() ? LINE_A : LINE_B)[S.step];
}
function renderSide() {
  const st = step(), a = S.phase === 'ask' ? ask() : null, fin = done();
  stepsEl.innerHTML = STEPS().map((s, i) => `<li class="${i < S.step ? 'is-done' : i === S.step && !fin ? 'is-now' : ''}"><b>${i + 1}</b><span>${s.name}</span></li>`).join('');
  askEl.innerHTML = fin
    ? `<p class="pp-done">${isA() ? '射线 PS 就是所作的平行线。拖动点 P 换一个位置试试。' : '直线 PC 就是所作的平行线。拖动点 A 换一个位置试试。'}</p>`
    : st.kind === 'ray'
      ? S.phase === 'ask'
        ? `<button type="button" class="pg-button pp-go" data-act="go"><span>${st.btn}</span></button>`
        : '<p class="pp-wait">正在画</p>'
      : S.phase === 'anim'
        ? `<p class="pp-wait">${st.kind === 'measure' && S.sub === 0 ? '圆规正在量 CD' : st.kind === 'measure3' ? '圆规正在量 PB、画弧' : '圆规正在画弧'}</p>`
        : `<p class="pp-q">${a && a.q ? a.q : '针尖落在哪？'}</p><p class="pp-tip">点一点图上亮着的点。</p>`;
  whyEl.disabled = !fin;
  whyEl.setAttribute('aria-pressed', String(S.why));
  presetsEl.hidden = !isA();
  presetsEl.querySelectorAll('[data-th]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.th) === S.th)));
  modeEl.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)));
  lineEl.innerHTML = rs(S.why && fin ? '换一个位置再作一遍：平行线总是作得出来，和 P（或 A）在哪里没有关系。' : lineText());
  legendEl.innerHTML = S.why && fin
    ? `<div class="pp-rows">${(isA() ? ROWS_A : ROWS_B).map((r) => `<div class="pp-row">${rs(r)}</div>`).join('')}</div>`
    : `<p class="pp-step">${fin ? '作完了。' : `<b>第 ${S.step + 1} 步</b>　${rs(st.text)}`}</p>${S.hint ? `<p class="pp-hint">${S.hint}</p>` : ''}`;
}

// ---------- 一步的动画 ----------
/** 第 k 步（第 sub 问）分成几段：每段 run(p) 把进度 p（0 到 1）画到 S.anim 上 */
function partsFor(k, sub = 0) {
  const P = pts(), A = arcs(), put = (m) => (S.anim = m);
  const st = STEPS()[k - 1];
  if (st.kind === 'ray') return rayParts(P[st.from], P[st.to], put, MS);
  const side = (a) => sideFor(a, LEG);
  if (isA()) {
    if (k === 2 || k === 3) return arcParts(A[k - 1], LEG, side(A[k - 1]), put, MS, k === 2 ? 0.25 : 1); // 第 2 步先张开到「适当长」，第 3 步开口不变
    if (sub === 0) return measureParts(P.C, P.D, LEG, side({ c: P.C, r: dist(P.C, P.D), from: angOf(P.C, P.D), to: angOf(P.C, P.D) }), put, MS);
    return arcParts(A[3], LEG, side(A[3]), put, { ...MS, sweep: SWEEP_SHORT });
  }
  // 三弧法：第 1、2 条弧先张开到 AP（铅笔落在 P 或 A 上）再画；第 3 条先量 PB，再以 A 为圆心画弧
  if (k === 1 || k === 2) return arcParts(A[k], LEG, side(A[k]), put, MS, 0.25);
  const m = { c: P.P, r: dist(P.P, P.B), from: angOf(P.P, P.B), to: angOf(P.P, P.B) };
  return [...measureParts(P.P, P.B, LEG, side(m), put, MS), ...arcParts(A[3], LEG, side(A[3]), put, MS)];
}

// ---------- 一局 ----------
function beginStep() {
  S.phase = 'ask';
  S.sub = 0;
  S.miss = 0;
  S.wrong = null;
  S.hint = '';
  S.anim = null;
  render();
}
function choose(k) {
  if (S.phase !== 'ask') return;
  const a = ask();
  if (!a || (k !== a.ok && !(k in a.bad))) return;
  if (k === a.ok) return runStep();
  S.miss += 1;
  S.wrong = k;
  S.hint = a.bad[k];
  render();
}
function runStep() {
  S.phase = 'anim';
  S.wrong = null;
  S.hint = '';
  S.anim = null;
  render();
  const last = S.sub >= (asks() ? asks().length : 1) - 1;
  player.play(partsFor(S.step + 1, S.sub), () => {
    S.anim = null;
    if (last) {
      S.step += 1;
      if (done()) {
        S.phase = 'done';
        return render();
      }
      return beginStep();
    }
    S.sub += 1;
    S.phase = 'ask';
    S.miss = 0;
    S.wrong = null;
    S.hint = '';
    render();
  });
}
function reset() {
  player.cancel();
  S.step = 0;
  S.why = false;
  S.drag = false;
  beginStep();
}
function setMode(m) {
  if (m === S.mode) return;
  player.cancel();
  S.mode = m;
  reset();
}
/** 换一个已知角（作法一）或者换 A 的位置（作法二）：作过的部分跟着变 */
function setPos(v) {
  if (S.phase === 'anim') player.skip();
  if (isA()) S.th = clamp(Math.round(v), TH_MIN, TH_MAX);
  else S.ax = clamp(Math.round(v), AX_MIN, AX_MAX);
  render();
}

// ---------- 事件 ----------
askEl.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="go"]') && S.phase === 'ask') runStep();
});
resetEl.addEventListener('click', reset);
whyEl.addEventListener('click', () => {
  if (!done()) return;
  S.why = !S.why;
  render();
});
modeEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]');
  if (b) setMode(b.dataset.mode);
});
presetsEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-th]');
  if (b) setPos(Number(b.dataset.th));
});
/** 指针在画面上的位置（画面坐标） */
function at(ev) {
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  return [(ev.clientX - box.left) / k, (ev.clientY - box.top) / k];
}
/** 这一下落在哪个亮环上：亮环会叠在一起（C 和 C′ 只隔 18，亮环半径 24），按离哪个点的中心最近算，不按谁压在谁上面。
 *  合成的指针事件没有坐标（clientX、clientY 都是 0），照事件落在哪个环上算 */
function hitAt(ev) {
  const direct = ev.target.closest('.pp-hit');
  if (!direct) return null;
  if (!ev.clientX && !ev.clientY) return direct.dataset.p;
  const [x, y] = at(ev);
  let best = null, bestD = Infinity;
  figEl.querySelectorAll('.pp-hit').forEach((c) => {
    const d = Math.hypot(Number(c.getAttribute('cx')) - x, Number(c.getAttribute('cy')) - y);
    if (d <= Number(c.getAttribute('r')) && d < bestD) { bestD = d; best = c.dataset.p; }
  });
  return best || direct.dataset.p;
}
/** 指针对应的位置：作法一是 ∠1 的度数（P 绕着 Q 转），作法二是 A 在 l 上的横坐标 */
function posFrom(ev) {
  const [x, y] = at(ev);
  return isA() ? Math.atan2(LY - y, x - Qp[0]) / RAD : x;
}
figEl.addEventListener('pointerdown', (e) => {
  const hit = hitAt(e);
  if (hit) return choose(hit);
  if (!e.target.closest('.pp-knob')) return;
  if (S.phase === 'anim') player.skip();
  S.drag = true;
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 合成的指针事件没有活动的指针，抓不住也不要紧 */
  }
  setPos(posFrom(e));
});
figEl.addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  setPos(posFrom(e));
});
const dragEnd = (e) => {
  if (!S.drag) return;
  S.drag = false;
  try {
    figEl.releasePointerCapture(e.pointerId);
  } catch {
    /* 同上 */
  }
  render();
};
figEl.addEventListener('pointerup', dragEnd);
figEl.addEventListener('pointercancel', dragEnd);
// 键盘也能点：亮环上的点聚焦以后按回车或者空格
figEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const hit = e.target.closest('.pp-hit');
  if (!hit) return;
  e.preventDefault();
  choose(hit.dataset.p);
});

// 从课页图题上「全屏打开」时独占整个窗口（教室大屏）：图放大；嵌在课页里时按嵌入的宽度排
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';
watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：mode 是 A 或 B，th 是 ∠1 的度数，ax 是 A 的横坐标，step 是作完了几步，
// phase=anim 是圆规正在画（part 第几段、p 画到哪），sub 是第几问，wrong=点 是点错的那个点，why=1 是看道理
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, STEPS_A, STEPS_B, ROWS_A, ROWS_B, ptsA, arcsA, labelsA, ptsB, arcsB, labelsB, pts, arcs, labels, visible, partsFor, player, setPlayer: (x) => (player = x), choose, runStep, reset, setMode, setPos, posFrom, render, done, ask, hingeOf, compassSvg, sideFor, ang, Qp, M, R, L, R2, PB_, LEG, RA, DP, DS, VW, VH, KR, TH_MIN, TH_MAX, TH_HOME, AX_MIN, AX_MAX, AX_HOME, LY, LX0, LX1, MARGIN, HOVER, SETTLE, OPEN, SWEEP, SWEEP_SHORT, LIFT, RULER, DRAW, along, angOf };
  if (Q.has('pv')) {
    if (Q.get('mode') === 'B') S.mode = 'B';
    S.th = clamp(Number(Q.get('th')) || TH_HOME, TH_MIN, TH_MAX);
    S.ax = clamp(Number(Q.get('ax')) || AX_HOME, AX_MIN, AX_MAX);
    S.step = clamp(Number(Q.get('step')) || 0, 0, STEPS().length);
    S.sub = Number(Q.get('sub')) || 0;
    S.phase = S.step >= STEPS().length ? 'done' : Q.get('phase') === 'anim' ? 'anim' : 'ask';
    S.miss = Number(Q.get('miss')) || 0;
    S.wrong = Q.get('wrong') || null;
    S.hint = S.wrong && ask() ? ask().bad[S.wrong] || '' : '';
    S.why = Q.has('why');
    if (S.phase === 'anim') {
      const parts = partsFor(S.step + 1, S.sub), i = clamp(Number(Q.get('part')) || 0, 0, parts.length - 1);
      parts.slice(0, i).forEach((x) => x.run(1));
      parts[i].run(Number(Q.get('p')) || 0);
    }
    render();
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const txt = () => legendEl.textContent.replace(/\s+/g, ' ').trim();
  const lineTxt = () => lineEl.textContent;
  const labs = () => [...figEl.querySelectorAll('.pp-lab:not(.pp-lname)')].map((t) => t.textContent).join('');
  const nums = () => [...figEl.querySelectorAll('.pp-num')].map((t) => t.textContent).join('');
  const hits = () => [...figEl.querySelectorAll('.pp-hit')].map((c) => c.dataset.p).sort().join(',');
  const go = () => askEl.querySelector('[data-act="go"]');
  const readArc = (d) => {
    const m = /^M([\d.-]+),([\d.-]+) A([\d.-]+),[\d.-]+ 0 0 ([01]) ([\d.-]+),([\d.-]+)$/.exec(d);
    return m ? { s: [Number(m[1]), Number(m[2])], r: Number(m[3]), sweep: Number(m[4]), e: [Number(m[5]), Number(m[6])] } : null;
  };
  const arcsIn = () => [...figEl.querySelectorAll('.pp-arc')].map((p) => readArc(p.getAttribute('d')));
  // 画出来的弧是不是真的以 a.c 为圆心：路径字串里两头和半径对还不够（两头一样、方向标志一样时，跨度过了半圈 SVG 会画成另一侧圆心的弧），
  // 所以把路径交给浏览器，沿着它取 9 个点，每个点到圆心的距离都是半径
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const trueArc = (d, a) => {
    probe.setAttribute('d', d);
    const len = probe.getTotalLength();
    for (let i = 0; i <= 8; i++) {
      const q = probe.getPointAtLength((len * i) / 8);
      if (Math.abs(dist([q.x, q.y], a.c) - a.r) > 0.05) return false;
    }
    return true;
  };
  const dsIn = () => [...figEl.querySelectorAll('.pp-arc')].map((p) => p.getAttribute('d'));
  const set = (mode, pos, step) => {
    player.cancel();
    Object.assign(S, { mode, th: pos, ax: pos, step, phase: step >= (mode === 'A' ? 5 : 4) ? 'done' : 'ask', sub: 0, miss: 0, wrong: null, hint: '', why: false, drag: false, anim: null });
    render();
  };
  /** 一条弧画出来对不对：圆心、半径、两头都在圆上、从 from 到 to 的方向对 */
  const on = (arc, a) => arc && Math.abs(arc.r - a.r) < 0.01 && [arc.s, arc.e].every((q) => Math.abs(dist(q, a.c) - a.r) < 0.02) && arc.sweep === (a.to > a.from ? 1 : 0) && Math.abs(angOf(a.c, arc.s) - a.from) < 0.01 && Math.abs(((angOf(a.c, arc.e) - a.to + 540) % 360) - 180) < 0.01;

  // ---------- 起手 ----------
  const src = player.play.toString();
  check('动画的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  check('尺规作图要慢：每条弧画 1.8 秒以上，圆规落下来、抬起来各半秒', SWEEP >= 1800 && SWEEP_SHORT >= 1800 && SETTLE >= 500 && LIFT >= 500 && DRAW >= 1200, [HOVER, SETTLE, OPEN, SWEEP, SWEEP_SHORT, LIFT, RULER, DRAW].join(','));
  set('A', TH_HOME, 0);
  check('作法一打开：直线 l，点 M、Q、R、P，等第 1 步按「连接 PQ」', S.phase === 'ask' && labs() === 'MQRP' && figEl.querySelectorAll('.pp-l').length === 1 && !figEl.querySelector('.pp-arc, .pp-new, .pp-hit') && !!go() && stepsEl.querySelector('.is-now b').textContent === '1' && whyEl.disabled && !presetsEl.hidden, labs());
  set('B', AX_HOME, 0);
  check('三弧法打开：直线 l，点 L、R、A、P，虚线 PA，等第 1 步点针尖', labs() === 'LARP' && figEl.querySelectorAll('.pp-dash').length === 1 && hits() === 'A,L,P,R' && presetsEl.hidden, labs() + ' | ' + hits());

  // ---------- 几何 ----------
  const run = (mode, pos, step, fn) => {
    set(mode, pos, step);
    S.why = true;
    render();
    return fn(pts(), labels(), arcs(), arcsIn());
  };
  const eachArc = (A, parsed) => parsed.map((arc, i) => on(arc, A[i + 1]) && trueArc(dsIn()[i], A[i + 1]));
  /** 画面上的角 q 在从 f 转到 t 的中间（f、t 按弧的写法，差不到一圈） */
  const between = (f, t, q) => {
    const d = t - f, qq = q + 360 * Math.round((f - q) / 360); // 先把 q 挪到 f 旁边
    return d >= 0 ? qq - f >= -1e-6 && qq - f <= d + 1e-6 : f - qq >= -1e-6 && f - qq <= -d + 1e-6;
  };
  /** 弧 a 盖住点 q：q 在圆上，方向在弧的中间 */
  const covers = (a, q) => !!a && Math.abs(dist(a.c, q) - a.r) < 0.02 && between(a.from, a.to, angOf(a.c, q));
  let bad = [], outs = [], worst = { d: 1e9 };
  // 作法一：从 50° 到 72° 每一度
  for (let th = TH_MIN; th <= TH_MAX; th++) {
    run('A', th, 5, (P, Lb, A, [a1, a2, a3]) => {
      if (!eachArc(A, [a1, a2, a3]).every(Boolean)) bad.push(`${th}°:弧`);
      if (!(Math.abs(dist(Qp, P.C) - RA) < 0.02 && Math.abs(dist(Qp, P.D) - RA) < 0.02 && Math.abs(dist(P.P, P.C2) - RA) < 0.02 && Math.abs(dist(P.P, P.D2) - RA) < 0.02 && Math.abs(dist(P.C, P.D) - dist(P.C2, P.D2)) < 0.02)) bad.push(`${th}°:等长`);
      // 弧盖住要交的线：第 1 条弧过 C、D，第 2 条弧过 C′ 和 D′，第 3 条弧过 D′
      if (!covers(A[1], P.C) || !covers(A[1], P.D) || !covers(A[2], P.C2) || !covers(A[2], P.D2) || !covers(A[3], P.D2)) bad.push(`${th}°:盖`);
      // 作出来的 PS 和 l 平行，∠1 = ∠2 = th°（从画面里的线量）
      const seg = (cls) => [...figEl.querySelectorAll(cls)].map((l) => [[Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))], [Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))]]);
      const ps = seg('.pp-new').find(([s, e]) => s[1] === e[1]);
      const l0 = seg('.pp-l')[0];
      if (!ps || Math.abs(ps[0][1] - P.P[1]) > 0.01 || Math.abs(ps[1][1] - P.P[1]) > 0.01 || Math.abs(l0[0][1] - LY) > 0.01 || Math.abs(ang(P.Q, P.P, P.R) - th) > 0.01 || Math.abs(ang(P.P, P.Q, P.S) - th) > 0.01) bad.push(`${th}°:平行`);
      // 相等的线段用颜色成对地画
      const rad = seg('.pp-rad');
      for (const [a, b] of [['Q', 'C'], ['Q', 'D'], ['P', 'C2'], ['P', 'D2']]) if (!rad.some(([s, e]) => (dist(s, P[a]) < 0.02 && dist(e, P[b]) < 0.02) || (dist(s, P[b]) < 0.02 && dist(e, P[a]) < 0.02))) bad.push(`${th}°:半径${a}${b}`);
      if (seg('.pp-dash').length !== 2 || figEl.querySelectorAll('.pp-arrow').length !== 2) bad.push(`${th}°:虚线`);
    });
  }
  check('作法一，从 50° 到 72° 每一度：三条弧以 Q、P、C′ 为圆心、半径和方向对，弧过 C、D、C′、D′', bad.filter((b) => /弧|盖/.test(b)).length === 0, bad.filter((b) => /弧|盖/.test(b)).slice(0, 5).join(' '));
  check('作法一，每一度：PS∥l，∠1 = ∠2，六条线段两两相等，相等的线段用颜色成对地画', bad.filter((b) => /等长|平行|半径|虚线/.test(b)).length === 0, bad.filter((b) => /等长|平行|半径|虚线/.test(b)).slice(0, 5).join(' '));
  bad = [];
  // 三弧法：A 从 250 到 305 每一个像素位置
  for (let ax = AX_MIN; ax <= AX_MAX; ax++) {
    run('B', ax, 4, (P, Lb, A, parsed) => {
      if (!eachArc(A, parsed).every(Boolean)) bad.push(`${ax}:弧`);
      // 第 1 条弧从 P 画下来交 l 于 B；第 2 条弧从 A 画过去交过 P 的水平线于 C；第 3 条弧从 l 画上去，交 l、交第 2 条弧于 C
      if (!(parsed[0] && dist(parsed[0].s, P.P) < 0.02 && covers(A[1], P.B) && parsed[1] && dist(parsed[1].s, P.A) < 0.02 && covers(A[2], P.C) && covers(A[3], P.H) && covers(A[3], P.C))) bad.push(`${ax}:交点`);
      const eq = [['A', 'B'], ['A', 'P'], ['P', 'C'], ['P', 'B'], ['A', 'C']];
      if (!(Math.abs(dist(P.A, P.B) - dist(P.A, P.P)) < 0.01 && Math.abs(dist(P.P, P.C) - dist(P.A, P.P)) < 0.01 && Math.abs(dist(P.A, P.C) - dist(P.P, P.B)) < 0.01)) bad.push(`${ax}:等长`);
      if (P.C[1] !== P.P[1]) bad.push(`${ax}:平行`);
      if (!(Math.abs(dist(P.C, along(P.P, 0, dist(P.P, P.A)))) < 0.01 && Math.abs(dist(P.B, along(P.A, 180, dist(P.A, P.P)))) < 0.01)) bad.push(`${ax}:点`);
      const seg = (cls) => [...figEl.querySelectorAll(cls)].map((l) => [[Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))], [Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))]]);
      const pc = seg('.pp-new')[0];
      if (!pc || Math.abs(pc[0][1] - P.P[1]) > 0.01 || Math.abs(pc[1][1] - P.P[1]) > 0.01 || figEl.querySelectorAll('.pp-arrow').length !== 2) bad.push(`${ax}:直线`);
      const rad = seg('.pp-rad');
      for (const [a, b] of [['A', 'B'], ['A', 'P'], ['P', 'C']]) if (!rad.some(([s, e]) => (dist(s, P[a]) < 0.02 && dist(e, P[b]) < 0.02) || (dist(s, P[b]) < 0.02 && dist(e, P[a]) < 0.02))) bad.push(`${ax}:半径${a}${b}`);
      const dash = seg('.pp-dash');
      for (const [a, b] of [['P', 'B'], ['A', 'C']]) if (!dash.some(([s, e]) => (dist(s, P[a]) < 0.02 && dist(e, P[b]) < 0.02) || (dist(s, P[b]) < 0.02 && dist(e, P[a]) < 0.02))) bad.push(`${ax}:虚线${a}${b}`);
    });
  }
  check('三弧法，A 从 250 到 305 每一个位置：三条弧以 A、P、A 为圆心、半径和方向对，弧过 P、B、A、C，AB = AP = PC，AC = PB，PC∥l', bad.length === 0, bad.slice(0, 5).join(' '));

  // ---------- 名字不撞、圆规在画面里（两种作法，每一个位置） ----------
  bad = [];
  outs = [];
  const sweepAll = (mode, pos, step, P, Lb, A) => {
    const ks = Object.keys(NAME()).filter((k) => P[k]);
    const items = ks.map((k) => ({ k, l: Lb[k], p: P[k] })).concat(mode === 'A' ? [{ k: 'n1', l: Lb.n1, p: Lb.n1 }, { k: 'n2', l: Lb.n2, p: Lb.n2 }] : []);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const d = dist(items[i].l, items[j].l);
        if (d < worst.d) worst = { d, at: `${mode}${pos}:${items[i].k}${items[j].k}` };
        if (d < 19) bad.push(`${mode}${pos}:${items[i].k}${items[j].k}相距${d.toFixed(0)}`);
      }
      for (const k of ks) if (k !== items[i].k && dist(items[i].l, P[k]) < 15) bad.push(`${mode}${pos}:${items[i].k}压${k}`);
      if (P[items[i].k] && dist(items[i].l, P[items[i].k]) > 26) bad.push(`${mode}${pos}:${items[i].k}离自己的点远`);
      if (!(items[i].l[0] > 9 && items[i].l[0] < VW - 9 && items[i].l[1] > 9 && items[i].l[1] < VH - 9)) outs.push(`${mode}${pos}:名${items[i].k}`);
    }
    for (const k of ks) if (!(P[k][0] > KR && P[k][0] < VW - KR && P[k][1] > KR && P[k][1] < VH - KR)) outs.push(`${mode}${pos}:点${k}`);
  };
  const hingeAll = (mode, pos, tag) => {
    for (const [k, sub] of mode === 'A' ? [[2, 0], [3, 0], [4, 0], [4, 1], [1, 0], [5, 0]] : [[1, 0], [2, 0], [3, 0], [4, 0]]) {
      const cross = [];
      let center = null;
      partsFor(k, sub).forEach((part) => {
        for (const tt of [0, 0.5, 1]) {
          part.run(tt);
          const m = S.anim;
          if (m.kind === 'ray') continue;
          const H = hingeOf(m.c, m.p, LEG, m.side ?? -1);
          if (!(H[0] > 5 && H[0] < VW - 5 && H[1] > 22 && H[1] < VH)) outs.push(`${tag}:圆规${H.map((v) => v.toFixed(0))}`);
          const hg = compassSvg(m.c, m.p, LEG, m.side ?? -1).match(/cv-hinge" cx="([\d.-]+)" cy="([\d.-]+)" r="5"/);
          if (!hg || dist([Number(hg[1]), Number(hg[2])], H) > 0.02) bad.push(`${tag}:铰链`);
          if (Math.hypot(H[0] - m.c[0], H[1] - m.c[1]) < LEG - 0.01) bad.push(`${tag}:脚长`);
          // 针尖落定的地方换了一次（量完 PB 搬到 A 上），就算另一次落笔，铰链可以换边
          if (tt === 0 && center && dist(m.c, center) > 40) cross.length = 0;
          if (tt === 0) center = m.c;
          cross.push(Math.sign((m.p[0] - m.c[0]) * (H[1] - m.c[1]) - (m.p[1] - m.c[1]) * (H[0] - m.c[0])));
        }
      });
      S.anim = null;
      if (cross.some((s) => s !== cross[0])) bad.push(`${tag}:铰链换边${k}`);
    }
  };
  bad = [];
  for (let th = TH_MIN; th <= TH_MAX; th++) run('A', th, 5, (P, Lb, A) => (sweepAll('A', th, 5, P, Lb, A), hingeAll('A', th, `A${th}`)));
  for (let ax = AX_MIN; ax <= AX_MAX; ax += 1) run('B', ax, 4, (P, Lb, A) => (sweepAll('B', ax, 4, P, Lb, A), hingeAll('B', ax, `B${ax}`)));
  check('两种作法、每一个位置：名字和角号两两不相撞、不压别的点、离自己的点不远', bad.filter((b) => /相距|压|离/.test(b)).length === 0, bad.filter((b) => /相距|压|离/.test(b)).slice(0, 5).join(' ') || `最近 ${worst.d.toFixed(1)}（${worst.at}）`);
  check('两种作法、每一个位置：画弧时铰链和把手在画面里，画出来的铰链和算出来的一致，脚长不变，一步里面不换边', bad.filter((b) => /铰链|脚长/.test(b)).length === 0 && outs.length === 0, [...bad.filter((b) => /铰链|脚长/.test(b)), ...[...new Set(outs)]].slice(0, 6).join(' '));

  // ---------- 作法一：一步一步作 ----------
  set('A', TH_HOME, 0);
  press(go());
  check('按「连接 PQ」：PQ 画好，∠1 标出来，进第 2 步，Q、P、R、M 亮着等点', S.step === 1 && S.phase === 'ask' && labs() === 'MQRP' && nums() === '1' && hits() === 'M,P,Q,R' && txt().startsWith('第 2 步 以 Q 为圆心') && figEl.querySelectorAll('.pp-new').length === 1, labs() + ' | ' + hits());
  choose('P');
  check('点 P（错了）：说清错在哪，虚线画出以 P 为圆心的弧，还在第 2 步', S.step === 1 && S.miss === 1 && S.wrong === 'P' && figEl.querySelectorAll('.pp-wrong').length === 1 && S.hint === STEPS_A[1].asks[0].bad.P, txt().slice(-24));
  choose('R');
  check('再点 R（又错了）：对的那个点亮成金色', S.miss === 2 && !!figEl.querySelector('.pp-ring.is-hint') && S.wrong === 'R');
  choose('S');
  check('点还没有的点：不算', S.miss === 2 && S.step === 1);
  S.phase = 'anim';
  choose('Q');
  check('圆规在画的时候点什么都不算', S.step === 1 && S.phase === 'anim');
  S.phase = 'ask';
  choose('Q');
  check('点 Q（对了）：弧画好，交出 C、D，进第 3 步', S.step === 2 && figEl.querySelectorAll('.pp-arc').length === 1 && labs() === 'MQRPCD' && hits() === 'C,P,Q,R' && lineTxt().startsWith('弧和 ∠1 的两边交于 C、D'), labs() + ' | ' + hits());
  choose('C');
  choose('P');
  check('第 3 步：点 C 错了说一句，点 P 对了，弧画好交出 C′，推理写成 ∵ ∴', S.step === 3 && figEl.querySelectorAll('.pp-arc').length === 2 && labs().endsWith('C′') && hits() === 'C,C2,D,Q' && lineTxt() === '∵ 第 2、3 步圆规的开口没有变，∴ QC = PC′，QD = PD′。', lineTxt());
  check('第 4 步第一问：先量 CD', txt().startsWith('第 4 步') && askEl.textContent.includes('先量 CD') && S.sub === 0);
  choose('D');
  check('针尖点在 D 上（错了）：说的是下一步针尖要落到 C′', S.miss === 1 && S.hint.startsWith('针尖落在 D、笔尖落在 C'));
  // 真实的指针点在 C 的正中：C、C′ 只隔 18，两个亮环（半径 24）叠在一起，压在上面的是 C′ 的亮环，也要算点在 C 上
  const cEl = figEl.querySelector('.pp-hit[data-p="C"]'), cr = cEl.getBoundingClientRect();
  const cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2, top = document.elementFromPoint(cx, cy) || cEl;
  top.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: cx, clientY: cy, pointerId: 9, pointerType: 'mouse' }));
  check('针尖点在 C 上（对了，带坐标的指针事件落在压在上面的 ' + (top.dataset.p || top.tagName) + ' 的亮环上）：量完 CD，接着问画弧的针尖落在哪', S.step === 3 && S.sub === 1 && S.phase === 'ask' && S.miss === 0 && askEl.textContent.includes('CD 量好了') && hits() === 'C,C2,D,P', labs() + ' | ' + hits());
  choose('C2');
  check('针尖落在 C′（对了）：小弧画好交出 D′，进第 5 步', S.step === 4 && figEl.querySelectorAll('.pp-arc').length === 3 && labs().endsWith('D′') && hits() === '' && !!go() && lineTxt() === '∵ CD 和 C′D′ 是开口不变量出、画出的，∴ CD = C′D′。', labs() + ' | ' + lineTxt());
  press(go());
  check('按「画射线 PS」：作完，PS∥l，平行记号两个，∠1、∠2 都标着，推理写成 ∵ ∴', S.step === 5 && S.phase === 'done' && labs() === 'MQRPCDC′D′S' && nums() === '12' && figEl.querySelectorAll('.pp-arrow').length === 2 && lineTxt().startsWith('∵ ∠2 是照着 ∠1 作出来的，∴ ∠2 = ∠1（作一个角等于已知角）。∵ ∠1 和 ∠2') && lineTxt().endsWith('（内错角相等，两直线平行）。') && stepsEl.querySelectorAll('.is-done').length === 5, labs());
  press(whyEl);
  check('按「看道理」：四条半径金色，CD、C′D′ 紫色虚线，两行推理', S.why && whyEl.getAttribute('aria-pressed') === 'true' && figEl.querySelectorAll('.pp-rad').length === 4 && figEl.querySelectorAll('.pp-dash').length === 2 && txt() === ROWS_A.join('') && legendEl.querySelectorAll('.rs').length === 4, txt());
  press(whyEl);
  check('再按一下：道理收起', !S.why && !figEl.querySelector('.pp-rad') && txt().startsWith('作完了。'));
  press(resetEl);
  check('按「重新作一遍」：回到第 1 步', S.step === 0 && S.phase === 'ask' && labs() === 'MQRP' && nums() === '1' && !!go());

  // ---------- 作法二：一步一步作 ----------
  set('B', AX_HOME, 0);
  choose('P');
  check('三弧法第 1 条弧点 P（错了）：说清开口才是 AP', S.miss === 1 && S.hint.startsWith('针尖落在 A、笔尖落在 P'));
  choose('A');
  check('点 A（对了）：弧从 P 画下来交 l 于 B，进第 2 步', S.step === 1 && figEl.querySelectorAll('.pp-arc').length === 1 && labs() === 'LBARP' && hits() === 'A,B,L,P' && lineTxt() === '∵ AB 是第 1 条弧的半径，AP 也是，∴ AB = AP。', labs() + ' | ' + hits());
  choose('B');
  choose('P');
  check('第 2 条弧：点 B 错了，点 P 对了，进第 3 步', S.step === 2 && figEl.querySelectorAll('.pp-arc').length === 2 && lineTxt().startsWith('∵ 第 2 条弧还是以 AP 为半径'));
  choose('L');
  check('第 3 条弧点 L（错了）：说清第 3 条弧的圆心是 A', S.miss === 1 && S.hint.startsWith('L 是直线 l 上的点') && hits() === 'A,B,L,P');
  choose('A');
  check('点 A（对了）：量 PB、画弧，交出 C，进第 4 步', S.step === 3 && labs().endsWith('C') && hits() === '' && !!go() && lineTxt() === '∵ AC 是第 3 条弧画出来的，这条弧的半径是 PB，∴ AC = PB。', labs());
  press(go());
  check('按「作直线 PC」：作完，PC∥l，平行记号两个', S.step === 4 && S.phase === 'done' && figEl.querySelectorAll('.pp-arrow').length === 2 && lineTxt().startsWith('∵ AB = PC，BP = CA，AP 是公共边') && lineTxt().endsWith('（内错角相等，两直线平行）。'), lineTxt());
  press(whyEl);
  check('三弧法「看道理」：AB、AP、PC 金色，PB、AC 紫色虚线，三行推理', S.why && figEl.querySelectorAll('.pp-rad').length === 3 && figEl.querySelectorAll('.pp-dash:not(.pp-given)').length === 2 && txt() === ROWS_B.join(''), txt());
  press(whyEl);
  press(resetEl);
  check('三弧法「重新作一遍」：回到第 1 条弧', S.step === 0 && S.phase === 'ask' && hits() === 'A,L,P,R');

  // ---------- 换位置、换作法 ----------
  set('A', TH_HOME, 3);
  press(presetsEl.querySelector('[data-th="70"]'));
  check('作到一半按「70°」：∠1 换成 70°，作过的部分跟着变，还在第 4 步', S.th === 70 && S.step === 3 && presetsEl.querySelector('[data-th="70"]').getAttribute('aria-pressed') === 'true' && arcsIn().length === 2, String(S.th));
  setPos(55);
  check('换成 55°：弧的端点变了', S.th === 55);
  set('A', 60, 4);
  press(modeEl.querySelector('[data-mode="B"]'));
  check('切到三弧法：从头开始，A 可以拖，「35°」那排收起，右边的字换了', S.mode === 'B' && S.step === 0 && S.phase === 'ask' && hits() === 'A,L,P,R' && presetsEl.hidden && modeEl.querySelector('[data-mode="B"]').getAttribute('aria-pressed') === 'true' && labs() === 'LARP' && stepsEl.querySelectorAll('li').length === 4, labs());
  press(modeEl.querySelector('[data-mode="B"]'));
  check('再点一下「三弧法」：不变', S.mode === 'B' && S.step === 0);
  choose('A');
  choose('P');
  press(modeEl.querySelector('[data-mode="A"]'));
  check('切回照着 ∠1 作 ∠2：从头开始，∠1 还是 60°', S.mode === 'A' && S.step === 0 && S.th === 60 && !presetsEl.hidden && stepsEl.querySelectorAll('li').length === 5 && hits() === '');
  set('B', 305, 2);
  setPos(AX_MIN);
  check('三弧法把 A 拖到最左（250）：还在第 3 步，弧跟着变', S.ax === AX_MIN && S.step === 2 && arcsIn().length === 2);

  // ---------- 真实指针拖 ----------
  // 图在页面上的位置每按一次都重量：两种模式的右栏不一样高，图会上下挪，量一次用到后面会点空
  const at = (p) => {
    const box = figEl.getBoundingClientRect(), k = box.width / VW;
    return [box.left + p[0] * k, box.top + p[1] * k];
  };
  // q 是画面坐标；at 把它换成页面坐标（别先 at 再传进来，那样会换两次）
  const ptr = (type, q) => {
    const [cx, cy] = at(q);
    const el = type === 'pointerdown' ? document.elementFromPoint(cx, cy) || figEl : figEl;
    el.dispatchEvent(new PointerEvent(type, { clientX: cx, clientY: cy, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  };
  set('A', TH_HOME, 5);
  const knobA = (th) => [Qp[0] + Math.cos(th * RAD) * DP, LY - Math.sin(th * RAD) * DP];
  ptr('pointerdown', knobA(TH_HOME));
  ptr('pointermove', knobA(66.6));
  ptr('pointerup', knobA(66.6));
  check('作法一在点 P 上按下、拖到 67° 的方向、抬起：∠1 变成 67°，PS 还是和 l 平行', !S.drag && S.th === 67 && Math.abs(ang(pts().Q, pts().P, pts().R) - 67) < 0.01 && pts().S[1] === pts().P[1], String(S.th));
  ptr('pointerdown', knobA(67));
  ptr('pointermove', knobA(10));
  ptr('pointerup', knobA(10));
  check('拖过了头：停在 50°', S.th === TH_MIN, String(S.th));
  ptr('pointerdown', knobA(TH_MIN));
  ptr('pointermove', knobA(100));
  ptr('pointerup', knobA(100));
  check('往另一头拖过了头：停在 72°', S.th === TH_MAX, String(S.th));
  ptr('pointerdown', [330, LY]);
  ptr('pointermove', knobA(TH_HOME));
  ptr('pointerup', knobA(TH_HOME));
  check('按在直线 l 上不拖动', S.th === TH_MAX, String(S.th));
  set('B', AX_HOME, 4);
  ptr('pointerdown', [AX_HOME, LY]);
  ptr('pointermove', [302.4, LY]);
  ptr('pointerup', [302.4, LY]);
  check('三弧法在点 A 上按下、拖到 302、抬起：A 到了 302，PC 还是和 l 平行', !S.drag && S.ax === 302 && ptsB(302).C[1] === PB_[1], String(S.ax));
  ptr('pointerdown', [302, LY]);
  ptr('pointermove', [480, LY]);
  ptr('pointerup', [480, LY]);
  check('拖过了头：停在 305', S.ax === AX_MAX, String(S.ax));
  // 动画没完就拖：直接落到这一步的末尾。换上一个会真的排动画的播放器来试
  set('A', TH_HOME, 1);
  const fast = player;
  player = createPlayer(false);
  S.phase = 'anim';
  render();
  player.play(partsFor(2, 0), () => {
    S.anim = null;
    S.step = 2;
    beginStep();
  });
  const busy = player.busy();
  figEl.querySelector('.pp-knob').dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, clientY: 0, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  figEl.dispatchEvent(new PointerEvent('pointerup', { clientX: 0, clientY: 0, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  player = fast;
  check('圆规正在画的时候拖点 P：这一步直接作完（第 2 步画好、进第 3 步），没有残留的圆规', busy && S.step === 2 && S.phase === 'ask' && !S.anim && figEl.querySelectorAll('.pp-arc').length === 1 && !figEl.querySelector('.cv-leg'), `${S.step} ${S.phase}`);

  // ---------- 键盘 ----------
  set('A', TH_HOME, 1);
  figEl.querySelector('.pp-hit[data-p="Q"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  check('亮环上的点聚焦后按回车：和点一下一样', S.step === 2 && S.phase === 'ask');

  // ---------- 摆位：圆规画到一半 ----------
  set('A', TH_HOME, 2);
  S.phase = 'anim';
  const parts = partsFor(3, 0);
  parts.slice(0, 2).forEach((x) => x.run(1));
  parts[2].run(0.5);
  render();
  const mid = figEl.querySelector('.pp-trail');
  check('圆规画到一半：画面里有半条弧和圆规（两脚、铰链、把手）', !!mid && Math.abs(dist(readArc(mid.getAttribute('d')).s, pts().P) - RA) < 0.02 && figEl.querySelectorAll('.cv-leg, .cv-pencil, .cv-handle').length === 3 && figEl.querySelectorAll('.cv-hinge').length === 2 && figEl.querySelectorAll('.pp-hit').length === 0, mid && mid.getAttribute('d'));

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素） ----------
  set('A', TH_HOME, 0);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = document.documentElement.scrollWidth <= window.innerWidth + 1 && legendEl.scrollWidth <= legendEl.clientWidth + 1 && stepsEl.scrollWidth <= stepsEl.clientWidth + 1 && modeEl.scrollWidth <= modeEl.clientWidth + 1;
    const hs = [...document.querySelectorAll('.pp-side button')].filter((b) => !b.disabled && b.offsetParent !== null).map((b) => b.getBoundingClientRect().height);
    const sideH = document.querySelector('.pp-side').scrollHeight, stageH = document.querySelector('.pp-stage').clientHeight;
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：不横向溢出，能按的按钮不小于 44 像素，侧栏比台面矮', ok && hs.length > 0 && Math.min(...hs) >= 44 && sideH <= stageH + 1, `按钮 ${hs.map((h) => h.toFixed(0)).join(',')} 侧栏高 ${sideH} 台面高 ${stageH}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  set('A', TH_HOME, 0);
  return { checks };
});
