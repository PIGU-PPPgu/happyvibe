// 尺规作图闯关：北师大版七年级下册第二章第 4 节「动手」里的闯关小件，三关：针尖落点、选理由、找等长。
// 引擎和前面几节的闯关是同一套：每题 100 分，答错一次扣 40，错两次答案亮出来；不计时；成绩单列出答错过的题和要点。
// 题图和课页的线稿用同一套画法（src/islands/_shared/plane.js），坐标和课页的图一致（scripts/lesson-math 的线稿事实也是按这些坐标算的）。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { planeSvg } from '../_shared/plane.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

// ---------- 几何：和课页的图同一套坐标（y 向上，一个单位 U 像素） ----------
const RAD = Math.PI / 180;
const U = 44;
const n1 = (v) => Math.round(v * 100) / 100;
const n3 = (v) => Math.round(v * 1000) / 1000;
const at = (c, ang, d) => [c[0] + Math.cos(ang * RAD) * d, c[1] + Math.sin(ang * RAD) * d];
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const r3 = (p) => [n3(p[0]), n3(p[1])];

/** 把一份画图说明包成台面上的图 */
const figOf = (spec, pad = 10) => {
  const { svg, box } = planeSvg(spec);
  return `<svg class="gq-pf" viewBox="${n1(box[0] - pad)} ${n1(box[1] - pad)} ${n1(box[2] - box[0] + 2 * pad)} ${n1(box[3] - box[1] + 2 * pad)}" aria-hidden="true">${svg}</svg>`;
};

// 作一个角等于已知角：∠AOB = th°，半径 1.2。C、D 是第一条弧和两边的交点，C′、D′ 是新角上对应的点
function copyGeom(th = 50) {
  const O = [0, 0], A = at(O, 0, 3), B = at(O, th, 3), C = at(O, 0, 1.2), D = at(O, th, 1.2);
  const O2 = [4.4, 0], A2 = at(O2, 0, 3), C2 = at(O2, 0, 1.2), D2 = at(O2, th, 1.2), B2 = at(O2, th, 3);
  const CD = dist(C, D);
  const aD = (Math.atan2(D2[1] - C2[1], D2[0] - C2[0]) / RAD);
  const F = at(C2, aD - 25, CD), G = at(C2, aD + 25, CD);
  const pts = { O: r3(O), A: r3(A), B: r3(B), C: r3(C), D: r3(D), 'O′': r3(O2), 'A′': r3(A2), 'C′': r3(C2), 'D′': r3(D2), 'B′': r3(B2), F: r3(F), G: r3(G) };
  const labels = { O: 'lb', A: 'rt', B: 'lt', C: 'b', D: 'l@14', 'O′': 'lb', 'A′': 'rb', 'C′': 'b', 'D′': 'l@14', 'B′': 'rt' };
  const all = Object.keys(pts);
  const arc1 = { label: '', a: 'C', o: 'O', b: 'D', r: 1.2 * U };
  const arc2 = { label: '', a: 'C′', o: 'O′', b: 'D′', r: 1.2 * U };
  const arc3 = { label: '', a: 'G', o: 'C′', b: 'F', r: CD * U };
  /** step 是作到第几步（1 到 5） */
  const spec = (step, { marks = true } = {}) => {
    const hide = all.filter((k) => (k === 'F' || k === 'G') || (step < 5 && k === 'B′') || (step < 2 && (k === 'C' || k === 'D')) || (step < 3 && k === 'C′') || (step < 4 && k === 'D′'));
    const segs = ['OA', 'OB', 'O′A′'];
    if (step >= 3) segs.push('~CD');
    if (step >= 5) segs.push('O′B′');
    const angs = [];
    if (marks) angs.push({ label: '1', a: 'A', o: 'O', b: 'B', r: 18 });
    if (step >= 2) angs.push(arc1);
    if (step >= 3) angs.push(arc2);
    if (step >= 4) angs.push(arc3);
    return { pts, labels, hide, U, segs, angs, ticks: step >= 5 ? ['OC', 'OD', 'O′C′', 'O′D′'] : [] };
  };
  return { pts, spec, O, A, B, C, D, O2, C2, D2, B2 };
}

// 过点 P 作 l 的平行线：l 上有 M、Q、R，P 在 l 的上方，∠PQR = 62°；照着它作 ∠QPS，半径 1.1
function parGeom(th = 62) {
  const Qp = [0, 0], Mp = [-2.4, 0], Rp = [2.8, 0];
  const P = at(Qp, th, 2.3);
  const angPQ = Math.atan2(Qp[1] - P[1], Qp[0] - P[0]) / RAD; // P→Q 的方向
  const S = at(P, angPQ - th, 2.6);
  const rr = 1.1;
  const C = at(Qp, th, rr), D = at(Qp, 0, rr), C2 = at(P, angPQ, rr), D2 = at(P, angPQ - th, rr);
  const CD = dist(C, D);
  const aC = Math.atan2(D2[1] - C2[1], D2[0] - C2[0]) / RAD;
  const F = at(C2, aC - 25, CD), G = at(C2, aC + 25, CD);
  const pts = { M: r3(Mp), Q: r3(Qp), R: r3(Rp), P: r3(P), S: r3(S), C: r3(C), D: r3(D), 'C′': r3(C2), 'D′': r3(D2), F: r3(F), G: r3(G) };
  const labels = { M: 'lb', Q: 'rb@14', R: 'rb', P: 'r@14', S: 'lt', C: 'lt', D: 'b@12', 'C′': 'r@14', 'D′': 't' };
  const all = Object.keys(pts);
  const spec = (step) => {
    // step 1：连了 PQ；2：弧 1；3：弧 2；4：弧 3；5：射线 PS
    const hide = all.filter((k) => k === 'F' || k === 'G' || (step < 5 && k === 'S') || (step < 2 && (k === 'C' || k === 'D')) || (step < 3 && k === 'C′') || (step < 4 && k === 'D′'));
    const segs = ['PQ'];
    if (step >= 3) segs.push('~CD');
    if (step >= 5) segs.push('PS');
    const angs = [{ label: '1', a: 'R', o: 'Q', b: 'P', r: 30 }];
    if (step >= 2) angs.push({ label: '', a: 'C', o: 'Q', b: 'D', r: rr * U });
    if (step >= 3) angs.push({ label: '', a: 'C′', o: 'P', b: 'D′', r: rr * U });
    if (step >= 4) angs.push({ label: '', a: 'G', o: 'C′', b: 'F', r: CD * U });
    if (step >= 5) angs.push({ label: '2', a: 'S', o: 'P', b: 'Q', r: 30 });
    return { pts, labels, hide, U, lines: ['MR'], segs, angs, txt: [{ at: [3.0, 0.25], s: 'l' }], pars: step >= 5 ? ['MR@0.7', 'PS@0.6'] : [] };
  };
  return { pts, spec, P, Q: Qp, C, D, C2, D2 };
}

// 三弧法：l 上有 L、B、A、R，P 在 l 外；AB = AP = PC，AC = PB
function threeGeom() {
  const A = [2.6, 0], P = [1.3, 1.5];
  const AP = dist(A, P), B = [A[0] - AP, 0], PB = dist(P, B);
  const H = [A[0] - PB, 0];
  const u = [(A[0] - P[0]) / AP, (A[1] - P[1]) / AP], nn = [-u[1], u[0]];
  const a = (AP * AP + AP * AP - PB * PB) / (2 * AP), h = Math.sqrt(AP * AP - a * a);
  const C = [P[0] + a * u[0] + h * nn[0], P[1] + a * u[1] + h * nn[1]];
  const pts = { L: r3([-0.3, 0]), B: r3(B), A: r3(A), R: r3([4, 0]), P: r3(P), C: r3(C), H: r3(H) };
  const labels = { L: 'lb', B: 'b', A: 'b', R: 'rb', P: 'lt', C: 'rt' };
  const spec = (step) => {
    // step 1：弧 1（B 有了）；2：弧 2；3：弧 3（C 有了）；4：直线 PC
    const hide = ['H', ...(step < 1 ? ['B'] : []), ...(step < 3 ? ['C'] : [])];
    // PA 是给定的（点和直线上的点），一直画着；B 作出来以后画 PB，C 作出来以后画 AC：三条弧的半径都看得见
    const segs = ['~PA'];
    if (step >= 1) segs.push('~PB');
    if (step >= 3) segs.push('~AC');
    if (step >= 4) segs.push('PC');
    const angs = [];
    if (step >= 1) angs.push({ label: '', a: 'P', o: 'A', b: 'B', r: AP * U });
    if (step >= 2) angs.push({ label: '', a: 'C', o: 'P', b: 'A', r: AP * U });
    if (step >= 3) angs.push({ label: '', a: 'H', o: 'A', b: 'C', r: PB * U });
    return { pts, labels, hide, U, lines: ['LR'], segs, angs, pars: step >= 4 ? ['LR@0.2', 'PC@0.5'] : [] };
  };
  return { pts, spec, A, P, B, C };
}

const CG = copyGeom(), PG = parGeom(), TG = threeGeom();
const needle = (fig, q, center, bad, note, arc) => ({ fig, q, ok: `点 ${center}`, bad: bad.map(([p, why]) => [`点 ${p}`, why]), note, title: q, center, arc });
const card = (html, why) => [html, why];

// ---------- 第一关：针尖落点 ----------
const NEEDLE = [
  needle(figOf(CG.spec(1)), '已知 ∠AOB，作一个角等于已知角。射线 O′A′ 画好了，第 2 步要画弧：针尖落在哪个点？', 'O', [['O′', '以 O′ 为圆心的弧是第 3 步的事。第 2 步先在原来的角上画弧，定出 C、D。'], ['A', 'A 只是角的一边上的点，不是圆心。'], ['B', 'B 和 A 一样是边上的点，不是圆心。']], '第 2 步以 O 为圆心、适当长为半径画弧，交 OA 于 C，交 OB 于 D。', [CG, 1]),
  needle(figOf(CG.spec(2)), '第一条弧画好了，交两边于 C、D。第 3 步要画弧：针尖落在哪个点？', 'O′', [['O', '以 O 为圆心的弧刚画过。第 3 步要画到新角上。'], ['C', 'C 是弧和 OA 的交点，第 4 步才用它量 CD。'], ['A′', 'A′ 是新角一边上的点；弧的圆心是顶点。']], '第 3 步半径不变，以 O′ 为圆心画弧，交 O′A′ 于 C′。', [CG, 2]),
  needle(figOf(CG.spec(3)), '新角上的弧画好了，交 O′A′ 于 C′。第 4 步先要量出 CD：针尖落在哪个点？', 'C', [['D', '针尖落在 D、笔尖落在 C，量的是 DC，长短和 CD 一样；可是接着画弧时针尖要落在 C′，所以这里针尖落在 C。'], ['C′', 'C′ 在新角上，量 CD 要回到原来的角上去。'], ['O', 'O 是原来角的顶点；CD 是弧上两点间的距离，针尖要落在弧上的点。']], '第 4 步圆规的针尖落在 C、笔尖落在 D，量出 CD。', null),
  needle(figOf(CG.spec(3)), 'CD 量好了。接着以 CD 为半径画弧，交前一条弧于 D′：这时针尖落在哪个点？', 'C′', [['O′', '落在 O′ 画出的弧和前一条弧同圆心，交不出 D′。'], ['C', 'C 在原来的角上；要把 CD 搬到新角上，针尖得落在 C′。'], ['D', 'D 在原来的角上，是量 CD 时笔尖落过的点，不是圆心。']], '针尖落在 C′、开口不变画弧，交前一条弧于 D′，C′D′ = CD。', [CG, 3]),
  needle(figOf(PG.spec(1)), '过点 P 作直线 l 的平行线：在 l 上取了 Q、R，连接了 PQ。第 2 步要画弧：针尖落在哪个点？', 'Q', [['P', '新角的顶点 P 是第 3 步的圆心。第 2 步先在原来的角 ∠1 上画弧。'], ['R', 'R 只是 l 上取的点，用来定 ∠1 的一边。'], ['M', 'M 是直线 l 上的点，用来写出直线 l，不是圆心。']], '第 2 步以 Q 为圆心、适当长为半径画弧，交 QP 于 C，交 QR 于 D。', [PG, 1]),
  needle(figOf(PG.spec(2)), '在 ∠1 上画好了弧，交 QP 于 C、交 QR 于 D。第 3 步要画弧：针尖落在哪个点？', 'P', [['Q', '以 Q 为圆心的弧刚画过。第 3 步要把半径搬到 P 去。'], ['C', 'C 是弧和 QP 的交点，不是圆心。'], ['R', 'R 是 l 上取的点，用来定 ∠1 的一边，不是圆心。']], '第 3 步半径不变，以 P 为圆心画弧，交 PQ 于 C′。', [PG, 2]),
  needle(figOf(PG.spec(3)), '以 P 为圆心的弧画好了，交 PQ 于 C′。第 4 步以 CD 为半径画弧：针尖落在哪个点？', 'C′', [['P', '落在 P 画出的弧和前一条弧同圆心，交不出 D′。'], ['C', 'C 在 ∠1 上；要把 CD 搬过来，针尖得落在 C′。'], ['Q', 'Q 在 l 上，是 ∠1 的顶点；要把 CD 搬到 P 旁边，针尖得落在 C′。']], '针尖落在 C′、以 CD 为半径画弧，交前一条弧于 D′；再过 P、D′ 画射线 PS。', [PG, 3]),
  needle(figOf(TG.spec(0)), '三弧法：点 P 在直线 l 外，在 l 上取了点 A。第 1 条弧以 AP 为半径：针尖落在哪个点？', 'A', [['P', '针尖落在 A、笔尖落在 P，张开的两脚才是 AP；画弧时针尖也在 A。'], ['B', 'B 还没有作出来，它是第 1 条弧和 l 的交点。'], ['L', 'L 是直线 l 上的点，和第 1 条弧没有关系。']], '第 1 条弧以 A 为圆心、AP 为半径，交 l 于 B，所以 AB = AP。', [TG, 0]),
  needle(figOf(TG.spec(1)), '第 1 条弧交 l 于 B。第 2 条弧还是以 AP 为半径：针尖落在哪个点？', 'P', [['A', '以 A 为圆心的弧刚画过。第 2 条弧以 P 为圆心。'], ['B', 'B 是第 1 条弧和 l 的交点，不是圆心。'], ['L', 'L 是直线 l 上的点，不是圆心。']], '第 2 条弧以 P 为圆心、PA 为半径画，所以 PC 也会等于 PA。', [TG, 1]),
  needle(figOf(TG.spec(2)), '两条弧画好了。第 3 条弧以 PB 为半径：针尖落在哪个点？', 'A', [['P', '以 P 为圆心的弧刚画过。第 3 条弧要交它于 C，圆心得是 A。'], ['C', 'C 还没有作出来，它是第 3 条弧和第 2 条弧的交点。'], ['B', 'B 是第 1 条弧和 l 的交点；第 3 条弧要以 A 为圆心，才能交第 2 条弧于 C。']], '针尖落在 P、笔尖落在 B 量出 PB，再把针尖移到 A 画弧，交第 2 条弧于 C，所以 AC = PB。', [TG, 2]),
];

// ---------- 第二关：选理由 ----------
const REASON = [
  { q: '∵ OC 和 O′C′ 是第 2、3 步画弧的半径，∴ OC = O′C′', ok: '第 2、3 步圆规的开口没有变', bad: [card('对顶角相等', 'OC 和 O′C′ 没有公共顶点，不是对顶角。'), card('两直线平行，同位角相等', '这里说的是两条线段相等，和角无关。'), card('等量代换', '等量代换是拿两个都和第三个量相等的量来换，这一步没有中间的量。')], note: '∵ 第 2、3 步圆规的开口没有变，∴ OC = O′C′，OD = O′D′。' },
  { q: '∵ OC = O′C′，OD = O′D′，CD = C′D′，∴ △OCD 和 △O′C′D′ 重合，∠A′O′B′ = ∠AOB', ok: '三边分别相等的两个三角形能完全重合，对应的角相等', bad: [card('两直线平行，内错角相等', '图里没有平行线，这两个角也不是内错角。'), card('对顶角相等', '两个角的顶点一个是 O、一个是 O′，不是对顶角。'), card('圆规量过了', '圆规只搬长度，量不出角；相等要靠三角形重合来说明。')], note: '∵ OC = O′C′，OD = O′D′，CD = C′D′，∴ △OCD 和 △O′C′D′ 重合，∴ ∠A′O′B′ = ∠AOB（重合的三角形对应的角相等，第四章会正式学）。' },
  { q: '作平行线时，∵ ∠2 是照着 ∠1 作出来的，∴ ∠2 = ∠1', ok: '作一个角等于已知角', bad: [card('两直线平行，内错角相等', '平行还没有说明，正是要由这一步推出来的，不能用。'), card('对顶角相等', '∠1 的顶点是 Q，∠2 的顶点是 P，不是对顶角。'), card('等量代换', '这里没有中间的量可以换。')], note: '∵ ∠2 是照着 ∠1 作出来的，∴ ∠2 = ∠1（作一个角等于已知角）。' },
  { q: '∵ ∠2 = ∠1，∠1 和 ∠2 是直线 l、PS 被 PQ 所截的内错角，∴ PS∥l', ok: '内错角相等，两直线平行', bad: [card('两直线平行，内错角相等', '那是性质：知道了平行再推角。这里是由角推平行。'), card('同位角相等，两直线平行', '∠1 和 ∠2 各在截线 PQ 的一侧，是内错角，不是同位角。'), card('过直线外一点有且只有一条直线和已知直线平行', '这一条说的是平行线只有一条，不是 PS∥l 的理由。')], note: '∵ 里是角的关系，∴ 里是平行，由角推平行是判定：内错角相等，两直线平行。' },
  { q: '复习题 3：∵ EF∥AB，∠FDM 和 ∠AGM 是同位角，∴ ∠FDM = ∠AGM', ok: '两直线平行，同位角相等', bad: [card('同位角相等，两直线平行', '那是判定，由角推平行；这里平行是已知的，推的是角。'), card('对顶角相等', '两个角的顶点一个是 D、一个是 G。'), card('等量代换', '等量代换用在下一步，∠FDM = ∠AGM = ∠GAC。')], note: '∵ 里是平行，∴ 里是角的关系，是性质：两直线平行，同位角相等。' },
  { q: '复习题 3：∵ ∠FDM = ∠AGM，∠AGM = ∠GAC，∴ ∠FDM = ∠GAC', ok: '等量代换', bad: [card('两直线平行，内错角相等', '那是上一步 ∠AGM = ∠GAC 的理由，这一步只是把相等的量换过去。'), card('对顶角相等', '三个角的顶点各不相同。'), card('作一个角等于已知角', '这三个角不是作图作出来的，是推理推出来的。')], note: '两个角都和 ∠AGM 相等，所以它们相等，这一步叫等量代换。' },
  { q: '三弧法：∵ ∠BPA = ∠PAC，∠BPA 和 ∠PAC 是直线 l、PC 被 PA 所截的内错角，∴ PC∥l', ok: '内错角相等，两直线平行', bad: [card('两直线平行，内错角相等', '那是性质；这里平行是结论，不是已知。'), card('同位角相等，两直线平行', '∠BPA 和 ∠PAC 各在 PA 的一侧，是内错角。'), card('三边分别相等的两个三角形能完全重合', '那是上一步 ∠BPA = ∠PAC 的理由。')], note: '由角相等推出平行，是判定：内错角相等，两直线平行。' },
];

// ---------- 第三关：找等长 ----------
// seg 是卡片上写的线段；geom 是这张图的坐标，自测按它量一遍：ok 的那条和目标一样长，另三条不一样长
const equal = (fig, geom, q, target, ok, bad, note) => ({ fig, pts: geom.pts, q, ok, bad: bad.map(([h, w]) => card(h, w)), note, title: q, target });
const EQUAL = [
  equal(figOf(CG.spec(5)), CG, '作完一个角等于已知角。和 CD 相等的线段是？', 'CD', 'C′D′', [['OC', 'OC 是半径，CD 是弧上两点间的距离，一般不相等。'], ['O′C′', 'O′C′ 是半径，和 OC 相等，不和 CD 相等。'], ['OA', 'OA 是角的边上取的点，长短是随便定的。']], '∵ CD 和 C′D′ 是同一种开口量出、画出的，∴ CD = C′D′。'),
  equal(figOf(CG.spec(5)), CG, '和 OC 相等的线段是？', 'OC', 'O′C′', [['CD', 'CD 是弧上两点间的距离，不是半径。'], ['C′D′', 'C′D′ 等于 CD，不等于半径 OC。'], ['OA', 'OA 是边上随便取的点，不在弧上。']], '∵ 第 2、3 步半径不变，∴ OC = O′C′（OD、O′D′ 也和它们相等）。'),
  equal(figOf(PG.spec(5)), PG, '作完平行线。和 QC 相等的线段是？', 'QC', 'PC′', [['CD', 'CD 是弧上 C、D 两点间的距离，QC 是半径。'], ['PQ', 'PQ 是连接 P、Q 的线段，比半径长。'], ['C′D′', 'C′D′ 等于 CD，不是半径。']], '∵ 第 2、3 步半径不变，∴ QC = QR = PC′ = PD′。'),
  equal(figOf(TG.spec(3)), TG, '三弧法的三条弧画好了。和 AP 相等的线段是？', 'AP', 'AB', [['PB', 'PB 是第 3 条弧的半径，和 AP 不是同一个半径。'], ['AC', 'AC 等于 PB，不等于 AP。'], ['AR', 'AR 是直线 l 上的一段，和三条弧没有关系。']], '∵ AB 是第 1 条弧的半径，AP 是第 2 条弧的半径，两条弧同一个半径，∴ AB = AP（PC 也等于 AP）。'),
  equal(figOf(TG.spec(3)), TG, '和 PB 相等的线段是？', 'PB', 'AC', [['AB', 'AB 等于 AP，是另一个半径。'], ['AP', 'AP 是第 1、2 条弧的半径。'], ['PA', 'PA 和 AP 是同一条线段，它等于 AB，不等于 PB。']], '∵ AC 是第 3 条弧画出来的，这条弧的半径是 PB，∴ AC = PB。'),
];

// ---------- 三关 ----------
const LISTS = [NEEDLE, REASON, EQUAL];
const ROUNDS = [
  { name: '针尖落点', blurb: '作角、作平行线、三弧法：下一步画弧，针尖落在哪个点', ask: '下一步画弧，针尖落在哪？', text: false, items: [] },
  { name: '选理由', blurb: '每一步 ∵ ∴ 的理由，性质和判定别混', ask: '想一想，理由是哪一条？', text: true, items: [] },
  { name: '找等长', blurb: '看图找出和它相等的线段', ask: '找一找，哪条线段和它相等？', text: false, items: [] },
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
    <h1>尺规作图闯关</h1>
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
    G.round = Number(Q.get('round')) || 0;
    G.idx = Number(Q.get('i')) || 0;
    loadItem();
    const it = cur();
    const wrongOpt = () => it.opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
    if (Q.has('brk')) {
      G.round = Math.min(1, G.round);
      G.idx = 0;
      loadItem();
      showBreak();
    }
    else if (Q.has('end')) {
      Object.assign(G, { score: 1640, rs: [880, 580, 180] });
      G.log = [{ title: NEEDLE[3].q, note: NEEDLE[3].note }, { title: REASON[0].q, note: REASON[0].note }, { title: EQUAL[1].q, note: EQUAL[1].note }];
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
  const liveButtons = () => [...gq.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  const buttonHeights = () => Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height));
  const clipped = () =>
    liveButtons()
      .map((b) => {
        const cs = getComputedStyle(b);
        const avail = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const rg = document.createRange();
        rg.selectNodeContents(b);
        return { t: b.textContent.slice(0, 16), bad: rg.getBoundingClientRect().width > avail + 1 };
      })
      .filter((x) => x.bad)
      .map((x) => x.t);
  const wrongs = () => cur().opts.map((o, i) => (o.why ? i : -1)).filter((i) => i >= 0);
  const cardsOf = (it) => [it.ok, ...it.bad.map((x) => x[0])];
  const tidy = (it, k) => {
    const out = [];
    if (new Set(cardsOf(it)).size !== 4 || it.bad.length !== 3) out.push(`第 ${k + 1} 题的卡片有重复或者不是四张`);
    if (it.bad.some((x) => x[1].length < 8) || !it.note) out.push(`第 ${k + 1} 题没写清为什么`);
    return out;
  };
  const NAME = /[A-Za-zα-ω][′'″]{0,2}/g;
  const names = (s) => {
    const out = s.match(NAME) || [];
    return out.join('') === s ? out : null;
  };
  /** 一条线段的长：按图上的坐标量（单位坐标，和像素无关） */
  const lenOf = (pts, seg) => {
    const [a, b] = names(seg) || [];
    return a && b && pts[a] && pts[b] ? Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) : NaN;
  };
  const overflow = () => document.documentElement.scrollWidth - innerWidth;
  /** 题干、题图没被盖住：题干的底边在答案卡片的顶边之上，题图的顶边在顶栏的底边之下。
   *  2026-12-30 线上截图才看出题干折成两三行时下面一行压进了卡片（小件写死 40rem 高），以前的检查只量横向 */
  const coveredAll = [];
  const seeQ = () => {
    const e = board.querySelector('.gq-exp').getBoundingClientRect();
    const bar = document.querySelector('.gq-bar').getBoundingClientRect();
    const fig = board.querySelector('.gq-fig'), f = fig ? fig.getBoundingClientRect() : null;
    const c = (actionsEl.querySelector('.gq-choices') || actionsEl).getBoundingClientRect();
    const under = c.top - e.bottom, over = f ? f.top - bar.bottom : 99;
    if (under < -0.5 || over < -0.5) coveredAll.push(`${cur().q.slice(0, 14)}：题干压进卡片 ${(-under).toFixed(0)} 像素${over < 0 ? `，题图顶出顶栏 ${(-over).toFixed(0)} 像素` : ''}`);
  };

  // ---------- 题目本身 ----------
  check('三关：针尖落点 10 题、选理由 7 题、找等长 5 题', NEEDLE.length === 10 && REASON.length === 7 && EQUAL.length === 5, [NEEDLE.length, REASON.length, EQUAL.length]);
  const messy = [...NEEDLE, ...REASON, ...EQUAL].flatMap(tidy);
  check('每题四张各不相同的卡片，三张错的都写了为什么，有讲解', messy.length === 0, messy);
  // 针尖落点：下一步画的那条弧，圆心就是答案
  const badCenters = NEEDLE.filter((it) => it.arc).filter((it) => {
    const [geom, step] = it.arc;
    const next = geom.spec(step + 1).angs;
    return next[next.length - 1].o !== it.center;
  });
  check('针尖落点：答案都是下一步那条弧的圆心（按作图的坐标重算）', badCenters.length === 0, badCenters.map((it) => it.center));
  check('针尖落点：量 CD 的那一步针尖落在 C（另一头是 D，CD 和 DC 一样长）', NEEDLE[2].ok === '点 C' && NEEDLE[2].arc === null);
  // 针尖落点：对的那个点图上写着名字（错卡片里有「还没作出来」的点，图上故意不画）
  const unlabeled = NEEDLE.filter((it) => !it.fig.includes(`>${it.center}<`));
  check('针尖落点：对的那个点，图上都写着名字', unlabeled.length === 0, unlabeled.map((it) => it.q.slice(0, 12)));
  // 针尖落点：错卡片里说「还没作出来」的点，图上确实没有
  const early = NEEDLE.filter((it) => it.bad.some(([c, why]) => why.includes('还没有作出来') && it.fig.includes(`>${c.slice(2)}<`)));
  check('针尖落点：说「还没作出来」的点，图上没有画', early.length === 0, early.map((it) => it.q.slice(0, 12)));
  // 找等长：按坐标量，对的那张和目标一样长，另三张不一样长
  // 坐标留了三位小数，相等按 0.01 以内算，不等按相差 0.02 以上算
  const lenBad = [];
  EQUAL.forEach((it, k) => {
    const t0 = lenOf(it.pts, it.target);
    if (!(Math.abs(lenOf(it.pts, it.ok) - t0) < 0.01)) lenBad.push(`第 ${k + 1} 题对的卡片 ${it.ok} 不等于 ${it.target}`);
    for (const [seg] of it.bad) if (!(Math.abs(lenOf(it.pts, seg) - t0) > 0.02)) lenBad.push(`第 ${k + 1} 题错的卡片 ${seg} 和 ${it.target} 差得太少`);
  });
  check('找等长：对的那张和目标一样长，错的三张都不一样长（按坐标量）', lenBad.length === 0, lenBad);
  // 作图的几何本身：等角、平行、等长
  const angOf = (p, o, q) => {
    const a = [p[0] - o[0], p[1] - o[1]], b = [q[0] - o[0], q[1] - o[1]];
    return (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
  };
  const c = CG.pts;
  check('作角：作出来的角和原来的角相等，六条线段两两相等', Math.abs(angOf(c.A, c.O, c.B) - angOf(c['A′'], c['O′'], c['B′'])) < 1e-9 && [dist(c.O, c.C), dist(c.O, c.D), dist(c['O′'], c['C′']), dist(c['O′'], c['D′'])].every((v) => Math.abs(v - 1.2) < 0.01) && Math.abs(dist(c.C, c.D) - dist(c['C′'], c['D′'])) < 0.01);
  const p = PG.pts;
  check('作平行线：∠1 = ∠2，PS∥l，四条半径相等', Math.abs(angOf(p.R, p.Q, p.P) - angOf(p.S, p.P, p.Q)) < 1e-9 && Math.abs(p.P[1] - p.S[1]) < 0.01 && [p.M, p.Q, p.R].every((x) => Math.abs(x[1]) < 1e-9) && [dist(p.Q, p.C), dist(p.Q, p.D), dist(p.P, p['C′']), dist(p.P, p['D′'])].every((v) => Math.abs(v - 1.1) < 0.01) && Math.abs(dist(p.C, p.D) - dist(p['C′'], p['D′'])) < 0.01);
  const t = TG.pts;
  check('三弧法：AB = AP = PC，AC = PB，PC∥l，C 在 l 上方', Math.abs(dist(t.A, t.B) - dist(t.A, t.P)) < 0.01 && Math.abs(dist(t.P, t.C) - dist(t.A, t.P)) < 0.01 && Math.abs(dist(t.A, t.C) - dist(t.P, t.B)) < 0.01 && Math.abs(t.P[1] - t.C[1]) < 0.01 && t.C[1] > 0, [dist(t.A, t.B), dist(t.A, t.P), dist(t.P, t.C), dist(t.A, t.C), dist(t.P, t.B)]);
  // 选理由：同一个说法在这一题是对的、在别的题可以是错的（等量代换、作一个角等于已知角都是这样），这正是这一关要练的
  const both = [];
  for (const it of REASON) if (it.bad.some(([c]) => c === it.ok)) both.push(it.q.slice(0, 14));
  check('选理由：同一题里对的说法没有同时出现在错卡片里', both.length === 0, both);
  const noReason = REASON.filter((it) => !it.q.includes('∴'));
  check('选理由：七题的题干都是一句 ∵ ∴', noReason.length === 0, noReason.map((it) => it.q.slice(0, 14)));

  // ---------- 一局：答对、答错、亮答案、过关、成绩单 ----------
  check('一打开是开始卡片', G.screen === 'start' && !modalEl.hidden && cardEl.textContent.includes('针尖落点'));
  startGame();
  // 自测是全屏打开的（台面高 100vh），嵌在课页里时小件最矮只有 40rem，题干折行时才会被盖住：下面按嵌入模式量一遍，量完换回去
  const mode0 = document.documentElement.dataset.mode;
  document.documentElement.dataset.mode = 'embed';
  heightLock = 0; fitHeight();
  check('开局：第 1 关第 1 题，得 0 分', G.screen === 'play' && G.round === 0 && G.idx === 0 && G.score === 0 && modalEl.hidden && cur().fig && board.querySelector('.gq-pf'));
  seeQ();
  pick(wrongs()[0]);
  const w0 = wrongs()[0];
  check('点错一张：记一次错，讲评错在哪，这一题还没得分', G.miss === 1 && G.score === 0 && !G.reveal && sayEl.textContent.includes(cur().opts[w0].why.slice(0, 8)) && actionsEl.querySelector(`[data-opt="${w0}"]`).classList.contains('is-bad'), sayEl.textContent.slice(0, 30));
  seeQ(); // 讲评的话出来以后，台面被挤矮，题干更容易被盖住
  pick(cur().ok);
  // 自测里答对后的停顿是立即完成的，所以这一下已经走到第 2 题；讲评的话在正式打开时会停 1.5 秒
  check('再点对：这一题记 60 分，接着出第 2 题', G.score === 60 && G.idx === 1 && G.marks[0][0] === 60 && G.log.length === 1 && sayEl.textContent === '', [G.score, G.idx]);
  for (let k = 0; k < 9; k++) { seeQ(); pick(cur().ok); }
  check('第 1 关十题答完：出过关心', G.round === 0 && G.idx === 10 && !modalEl.hidden && cardEl.textContent.includes('选理由') && cardEl.textContent.includes('960'), cardEl.textContent.slice(0, 40));
  go();
  check('进第 2 关：题干是长句，台面上没有图', G.round === 1 && G.idx === 0 && !board.querySelector('.gq-pf') && actionsEl.querySelector('.gq-choices').classList.contains('is-text'));
  seeQ();
  pick(wrongs()[0]);
  pick(wrongs().filter((i) => i !== wrongs()[0])[0]);
  check('连错两张：答案亮出来', G.miss === 2 && G.reveal && actionsEl.querySelector('.is-reveal') && actionsEl.querySelector('.is-reveal').dataset.opt === String(cur().ok));
  seeQ();
  for (let k = 0; k < 7; k++) { seeQ(); pick(cur().ok); }
  go();
  check('进第 3 关：找等长，有图', G.round === 2 && !!board.querySelector('.gq-pf'));
  for (let k = 0; k < 5; k++) { seeQ(); pick(cur().ok); }
  check('打完：成绩单，总分对得上', !modalEl.hidden && cardEl.textContent.includes('成绩单') && cardEl.textContent.includes('2080') && G.score === 60 + 900 + 20 + 600 + 500, G.score);
  check('成绩单列出答错过的两道题和要点', G.log.length === 2 && cardEl.textContent.includes(NEEDLE[0].q.slice(0, 10)) && cardEl.textContent.includes(NEEDLE[0].note.slice(0, 8)) && cardEl.textContent.includes(REASON[0].q.slice(0, 10)), G.log.length);
  check('22 道题的题干都在答案卡片之上、题图都在顶栏之下（按嵌入模式量的；折成两三行也不被盖住）', coveredAll.length === 0, coveredAll.slice(0, 4));
  check('嵌入模式下一局里高度只长不缩', gq.style.minHeight === `${heightLock}px` && heightLock >= 40 * rem(), [gq.style.minHeight, Math.round(40 * rem())]);
  document.documentElement.dataset.mode = mode0;
  heightLock = 0; fitHeight();
  check('整局没有横向溢出，按钮不小于 44 像素，字没伸出按钮', overflow() <= 0 && buttonHeights() >= 44 && clipped().length === 0, [overflow(), buttonHeights(), clipped()]);

  return { checks };
});
