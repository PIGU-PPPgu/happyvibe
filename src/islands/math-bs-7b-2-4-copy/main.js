// 作一作：北师大版七年级下册第二章第 4 节「动手」里的小件。用直尺和圆规作一个角等于已知角，五步一步一步作：
// 第 1、5 步画射线；第 2、3、4 步画弧，先点一点针尖落在哪个点，点对了圆规才落下来，慢慢把弧画出来。
// 作完可以拖动点 B 换一个角，新角跟着变、总和原来的角相等；「看道理」把相等的线段和推理亮出来。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { RAD, n, lerp, dist, along, angOf, line, path, text, dot, arcPath, hingeOf, compassSvg, createPlayer, rayParts, arcParts, measureParts, animSvg } from '../_shared/compass.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演动画，每一步直接落到末尾
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 画面（y 向下）：原来的角在左，新作的角在右
const VW = 470, VH = 290;
const O = [92, 240], O2 = [280, 240]; // 两个角的顶点
const LA = 150, LA2 = 170; // 两条射线的长
const R = 78; // 作图弧的半径
const MARK = 30; // 角的记号的半径；度数写在弧的外面（「看道理」时三角形里东西多）
const DEG = 104;
const LEG = 84; // 圆规一条脚的长
const MARGIN = 12; // 弧伸出两条边多少度
const TH_MIN = 30, TH_MAX = 80, TH_HOME = 50; // 已知角的范围（度）
const KR = 9; // 圆点的半径
const NAME = { O: 'O', A: 'A', B: 'B', C: 'C', D: 'D', O2: 'O′', A2: 'A′', B2: 'B′', C2: 'C′', D2: 'D′' };
// 每一段多慢（毫秒）：尺子放上、画线、圆规落下来、张开、画弧、抬起来。尺规作图要慢，弧才看得清
const HOVER = 500, SETTLE = 500, OPEN = 600, SWEEP = 2400, SWEEP_SHORT = 1800, LIFT = 500, RULER = 500, DRAW = 1400;

/** 作法的五步。kind 是 ray 的画射线（按一下按钮）；arc、measure 画弧（先点针尖落在哪个点，点对了才画）。
 *  asks 里每一问：ok 是对的点，bad 里是点错了以后说的话 */
const STEPS = [
  { name: '画射线 O′A′', text: '画射线 O′A′。', kind: 'ray', to: 'A2', btn: '画射线 O′A′' },
  { name: '以 O 为圆心画弧', text: '以 O 为圆心、适当长为半径画弧，交 OA 于 C，交 OB 于 D。', kind: 'arc', asks: [{ ok: 'O', bad: { O2: '以 O′ 为圆心的弧是第 3 步的事。第 2 步先在原来的角上画弧，定出 C、D。', A: 'A 只是角的一边上的点，不是圆心。' } }] },
  { name: '以 O′ 为圆心画弧', text: '半径不变，以 O′ 为圆心画弧，交 O′A′ 于 C′。', kind: 'arc', asks: [{ ok: 'O2', bad: { O: '以 O 为圆心的弧刚画过。第 3 步要把同样的开口搬到 O′ 上。', C: 'C 是弧和 OA 的交点，第 4 步才用它量 CD。' } }] },
  {
    name: '量 CD，以 C′ 为圆心画弧',
    text: '圆规的针尖落在 C、笔尖落在 D，量出 CD；针尖落在 C′、开口不变画弧，交前一条弧于 D′。',
    kind: 'measure',
    asks: [
      { q: '先量 CD：针尖落在哪个点？', ok: 'C', bad: { D: '针尖落在 D、笔尖落在 C，量的也是这么长；可是下一步针尖要落到 C′ 上，和 C′ 对应的是 C，所以针尖落在 C。', C2: 'C′ 在新角上，量 CD 要回到原来的角上去。', O: 'O 是顶点；CD 是弧上两点间的距离，针尖要落在弧上的点 C。' } },
      { q: 'CD 量好了。接着画弧：针尖落在哪个点？', ok: 'C2', bad: { O2: '落在 O′ 画出的弧和前一条弧同圆心，交不出 D′。', C: 'C 在原来的角上；要把 CD 搬到新角上，针尖得落在 C′。', D: 'D 是量 CD 时笔尖落过的点，不是圆心。' } },
    ],
  },
  { name: '画射线 O′B′', text: '过 O′、D′ 画射线 O′B′。', kind: 'ray', to: 'B2', btn: '画射线 O′B′' },
];
/** 「看道理」里的三行 */
const ROWS = [
  '∵ OC 和 O′C′、OD 和 O′D′ 是开口不变画出的两条弧的半径，∴ OC = O′C′，OD = O′D′。',
  '∵ CD 和 C′D′ 是开口不变量出、画出的，∴ CD = C′D′。',
  '∵ △OCD 和 △O′C′D′ 的三条边分别相等，∴ 两个三角形重合，∠A′O′B′ = ∠AOB（重合的三角形对应的角相等）。',
];

const S = { th: TH_HOME, step: 0, phase: 'ask', sub: 0, miss: 0, wrong: null, hint: '', why: false, drag: false, anim: null };
let player = createPlayer(INSTANT || STILL); // 动画一段一段地播；自测、截图摆位、「减少动态效果」时直接落到末尾
// step 是作完了几步（0 到 5）；phase 是 ask 等学生、anim 圆规在画、done 五步都作完；sub 是这一步的第几问
const figEl = $('#fig'), legendEl = $('#legend'), stepsEl = $('#steps'), askEl = $('#ask'), presetsEl = $('#presets'), whyEl = $('#why'), resetEl = $('#reset'), lineEl = $('#line');
const mainEl = $('main');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** OB 在画面上的方向（y 向下） */
const u = (th = S.th) => [Math.cos(th * RAD), -Math.sin(th * RAD)];
const step = () => STEPS[S.step];
const asks = () => step()?.asks || null;
const ask = () => (asks() ? asks()[S.sub] : null);
const done = () => S.step >= STEPS.length;

/** 十个点：原来的角 AOB，新角 A′O′B′，弧和两边的交点 C、D、C′、D′ */
function pts(th = S.th) {
  const v = u(th);
  return {
    O, A: [O[0] + LA, O[1]], B: [O[0] + v[0] * LA, O[1] + v[1] * LA], C: [O[0] + R, O[1]], D: [O[0] + v[0] * R, O[1] + v[1] * R],
    O2, A2: [O2[0] + LA2, O2[1]], B2: [O2[0] + v[0] * LA2, O2[1] + v[1] * LA2], C2: [O2[0] + R, O2[1]], D2: [O2[0] + v[0] * R, O2[1] + v[1] * R],
  };
}
/** 三条弧：圆心 c、半径 r、从 from 转到 to（画面上的角，度；越来越小，就是在画面上逆着转）。
 *  第 1、2 条弧从 OA 下面一点画到 OB 上面一点，两条边都交得上；第 3 条以 C′ 为圆心、CD 为半径，画一小段，交第 2 条弧于 D′ */
function arcs(th = S.th) {
  const p = pts(th), a3 = angOf(p.C2, p.D2);
  return {
    1: { c: O, r: R, from: MARGIN, to: -(th + MARGIN) },
    2: { c: O2, r: R, from: MARGIN, to: -(th + MARGIN) },
    3: { c: p.C2, r: dist(p.C, p.D), from: a3 + 25, to: a3 - 25 },
  };
}
/** 点的名字写在哪（画面坐标，字的中线） */
function labels(th = S.th) {
  const p = pts(th), v = u(th), off = [v[1], -v[0]]; // off 和 OB 垂直、朝角的外面
  return {
    O: [O[0] - 4, O[1] + 19], A: [p.A[0] + 5, p.A[1] - 13], B: [p.B[0] + v[0] * 17, p.B[1] + v[1] * 17], C: [p.C[0], p.C[1] + 19], D: [p.D[0] + off[0] * 15, p.D[1] + off[1] * 15],
    O2: [O2[0] - 4, O2[1] + 19], A2: [p.A2[0] + 5, p.A2[1] - 13], B2: [p.B2[0] + v[0] * 17, p.B2[1] + v[1] * 17], C2: [p.C2[0], p.C2[1] + 19], D2: [p.D2[0] + off[0] * 15, p.D2[1] + off[1] * 15],
    deg: along(O, -th / 2, DEG), deg2: along(O2, -th / 2, DEG),
  };
}
/** 第几步以后哪个点才有 */
const visible = (k) => ({ A2: 1, C: 2, D: 2, C2: 3, D2: 4, B2: 5 }[k] || 0) <= S.step;

/** 角的记号和度数 */
function mark(c, mid, s, cls = '') {
  return path(`cp-mark${cls}`, `M${n(along(c, 0, MARK)[0])},${n(along(c, 0, MARK)[1])} A${MARK},${MARK} 0 0 0 ${n(along(c, 2 * mid, MARK)[0])},${n(along(c, 2 * mid, MARK)[1])}`) + text('cp-deg', along(c, mid, DEG), s);
}
// ---------- 画面 ----------
function render() {
  const th = S.th, P = pts(th), L = labels(th), A = arcs(th), why = S.why && done();
  let h = line('cp-given cp-drag', O, P.A) + line('cp-given cp-drag', O, P.B) + mark(O, -th / 2, `${th}°`);
  // 作出来的部分：新角的两条边用另一种颜色
  if (S.step >= 1) h += line('cp-new', O2, P.A2);
  if (S.step >= 2) h += path('cp-arc', arcPath(A[1]));
  if (S.step >= 3) h += path('cp-arc', arcPath(A[2]));
  if (S.step >= 4) h += path('cp-arc', arcPath(A[3]));
  if (S.step >= 5) h += line('cp-new', O2, P.B2) + mark(O2, -th / 2, `${th}°`, ' cp-mark--new');
  if (why) {
    h += `<polygon class="cp-fill" points="${[P.O, P.C, P.D].map((q) => `${n(q[0])},${n(q[1])}`).join(' ')}"/><polygon class="cp-fill" points="${[P.O2, P.C2, P.D2].map((q) => `${n(q[0])},${n(q[1])}`).join(' ')}"/>`;
    // 相等的线段用颜色成对地表示：四条半径金色，CD、C′D′ 紫色虚线（角小的时候 CD 贴着弧，短横会压在弧上）
    for (const [a, b] of [['O', 'C'], ['O', 'D'], ['O2', 'C2'], ['O2', 'D2']]) h += line('cp-rad', P[a], P[b]);
    h += line('cp-dash', P.C, P.D) + line('cp-dash', P.C2, P.D2);
  }
  // 点错了以后：以那个点为圆心也会画出一条弧，虚线画出来看看它交不上该交的地方
  if (S.wrong && S.phase === 'ask') {
    const k = S.step + 1, r = k === 4 ? dist(P.C, P.D) : R, a3 = angOf(P.C2, P.D2);
    h += path('cp-wrong', arcPath(k === 4 && S.sub === 1 ? { c: P[S.wrong], r, from: a3 + 25, to: a3 - 25 } : { c: P[S.wrong], r, from: MARGIN, to: -(th + MARGIN) }));
  }
  if (S.anim) h += animSvg(S.anim, LEG, 'cp');
  // 点的名字和圆点
  for (const k of Object.keys(NAME)) {
    if (!visible(k)) continue;
    h += text('cp-lab', L[k], NAME[k]);
  }
  for (const k of Object.keys(NAME)) if (visible(k) && k !== 'B') h += dot('cp-dot', P[k]);
  h += dot('cp-knob', P.B);
  // 该点的时候：能点的点画一圈亮环；错了两次，对的那个点亮成金色
  const a = S.phase === 'ask' ? ask() : null;
  if (a) {
    for (const k of [a.ok, ...Object.keys(a.bad)]) {
      const hint = k === a.ok && S.miss >= 2;
      h += dot(`cp-ring${hint ? ' is-hint' : ''}`, P[k], hint ? 14 : 12) + dot('cp-halo', P[k], 12) + `<circle class="cp-hit" data-p="${k}" cx="${n(P[k][0])}" cy="${n(P[k][1])}" r="24" tabindex="0" role="button" aria-label="针尖落在点 ${NAME[k]}"/>`;
    }
  }
  figEl.innerHTML = h;
  renderSide();
}
function lineText() {
  if (S.step === 0) return '先画射线 O′A′，新角的顶点 O′ 就定了。';
  if (S.step === 1) return '圆规只量长短：开口不变，画出来的弧半径就相同。';
  if (S.step === 2) return '弧和角的两边交于 C、D。CD 是下一步要搬到新角上去的长度。';
  if (S.step === 3) return '∵ 第 2、3 步圆规的开口没有变，∴ OC = O′C′，OD = O′D′。';
  if (S.step === 4) return '∵ CD 和 C′D′ 是开口不变量出、画出的，∴ CD = C′D′。';
  return '∵ OC = O′C′，OD = O′D′，CD = C′D′，∴ △OCD 和 △O′C′D′ 的三条边分别相等，两个三角形重合，∴ ∠A′O′B′ = ∠AOB（重合的三角形对应的角相等）。';
}
function renderSide() {
  const st = step(), a = S.phase === 'ask' ? ask() : null, fin = done();
  stepsEl.innerHTML = STEPS.map((s, i) => `<li class="${i < S.step ? 'is-done' : i === S.step && !fin ? 'is-now' : ''}"><b>${i + 1}</b><span>${s.name}</span></li>`).join('');
  askEl.innerHTML = fin
    ? '<p class="cp-done">∠A′O′B′ 就是所作的角。拖动点 B 换一个角试试。</p>'
    : st.kind === 'ray'
      ? S.phase === 'ask'
        ? `<button type="button" class="pg-button cp-go" data-act="go"><span>${st.btn}</span></button>`
        : '<p class="cp-wait">正在画</p>'
      : S.phase === 'anim'
        ? `<p class="cp-wait">${st.kind === 'measure' && S.sub === 0 ? '圆规正在量 CD' : '圆规正在画弧'}</p>`
        : `<p class="cp-q">${a && a.q ? a.q : '针尖落在哪？'}</p><p class="cp-tip">点一点图上亮着的点。</p>`;
  whyEl.disabled = !fin;
  whyEl.setAttribute('aria-pressed', String(S.why));
  presetsEl.querySelectorAll('[data-th]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.th) === S.th)));
  lineEl.innerHTML = rs(S.why && fin ? '换一个角再量一量：两个角总是相等，和已知角多大、圆规张多大都没有关系。' : lineText());
  legendEl.innerHTML = S.why && fin
    ? `<div class="cp-rows">${ROWS.map((r) => `<div class="cp-row">${rs(r)}</div>`).join('')}</div>`
    : `<p class="cp-step">${fin ? '作完了。' : `<b>第 ${S.step + 1} 步</b>　${rs(st.text)}`}</p>${S.hint ? `<p class="cp-hint">${S.hint}</p>` : ''}`;
}

// ---------- 一步的动画 ----------
/** 第 k 步（第 sub 问）分成几段：每段 run(p) 把进度 p（0 到 1）画到 S.anim 上 */
function partsFor(k, sub = 0) {
  const P = pts(), A = arcs(), put = (m) => (S.anim = m), ms = { hover: HOVER, settle: SETTLE, open: OPEN, sweep: SWEEP, lift: LIFT, ruler: RULER, draw: DRAW };
  if (k === 1 || k === 5) return rayParts(O2, P[STEPS[k - 1].to], put, ms);
  if (k === 2 || k === 3) return arcParts(A[k - 1], LEG, sideOf(A[k - 1]), put, ms, k === 2 ? 0.25 : 1); // 第 2 步先张开到「适当长」，第 3 步开口不变
  if (sub === 0) {
    const a = { c: P.C, r: dist(P.C, P.D), from: angOf(P.C, P.D), to: angOf(P.C, P.D) - 20 };
    return measureParts(P.C, P.D, LEG, sideOf(a), put, ms);
  }
  return arcParts(A[3], LEG, sideOf(A[3]), put, { ...ms, sweep: SWEEP_SHORT });
}
const sideOf = (a) => (a.c === O || a.c === O2 ? -1 : 1); // 两条大弧：铰链从右上方绕到左上方；量 CD 和第 3 条小弧：铰链在右上方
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
function setTh(th) {
  if (S.phase === 'anim') player.skip();
  S.th = clamp(Math.round(th), TH_MIN, TH_MAX);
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
presetsEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-th]');
  if (b) setTh(Number(b.dataset.th));
});
/** 指针相对 O 的方向就是已知角 */
function thFrom(ev) {
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  return Math.atan2(O[1] - (ev.clientY - box.top) / k, (ev.clientX - box.left) / k - O[0]) / RAD;
}
/** 这一下落在哪个亮环上：亮环叠在一起时按离哪个点的中心最近算，不按谁压在谁上面（和作平行线那个小件同一个办法）。
 *  合成的指针事件没有坐标（clientX、clientY 都是 0），照事件落在哪个环上算 */
function hitAt(ev) {
  const direct = ev.target.closest('.cp-hit');
  if (!direct) return null;
  if (!ev.clientX && !ev.clientY) return direct.dataset.p;
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  const x = (ev.clientX - box.left) / k, y = (ev.clientY - box.top) / k;
  let best = null, bestD = Infinity;
  figEl.querySelectorAll('.cp-hit').forEach((c) => {
    const d = Math.hypot(Number(c.getAttribute('cx')) - x, Number(c.getAttribute('cy')) - y);
    if (d <= Number(c.getAttribute('r')) && d < bestD) { bestD = d; best = c.dataset.p; }
  });
  return best || direct.dataset.p;
}
figEl.addEventListener('pointerdown', (e) => {
  const hit = hitAt(e);
  if (hit) return choose(hit);
  if (!e.target.closest('.cp-knob')) return;
  if (S.phase === 'anim') player.skip();
  S.drag = true;
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 合成的指针事件没有活动的指针，抓不住也不要紧 */
  }
  S.th = clamp(Math.round(thFrom(e)), TH_MIN, TH_MAX);
  render();
});
figEl.addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  S.th = clamp(Math.round(thFrom(e)), TH_MIN, TH_MAX);
  render();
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
  const hit = e.target.closest('.cp-hit');
  if (!hit) return;
  e.preventDefault();
  choose(hit.dataset.p);
});

// 从课页图题上「全屏打开」时独占整个窗口（教室大屏）：图放大；嵌在课页里时按嵌入的宽度排
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：th 是已知角，step 是作完了几步，phase=anim 是圆规正在画（part 第几段、p 画到哪），
// sub 是第 4 步的第几问，wrong=点 是点错的那个点，why=1 是看道理
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, STEPS, ROWS, pts, arcs, arcPath, labels, visible, compass: hingeOf, sideOf, mark, partsFor, player, setPlayer: (x) => (player = x), choose, runStep, reset, setTh, beginStep, thFrom, render, done, ask, O, O2, R, LA, LA2, LEG, MARGIN, VW, VH, KR, TH_MIN, TH_MAX, TH_HOME, along, angOf };
  if (Q.has('pv')) {
    S.th = clamp(Number(Q.get('th')) || TH_HOME, TH_MIN, TH_MAX);
    S.step = clamp(Number(Q.get('step')) || 0, 0, STEPS.length);
    S.sub = Number(Q.get('sub')) || 0;
    S.phase = S.step >= STEPS.length ? 'done' : Q.get('phase') === 'anim' ? 'anim' : 'ask';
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
  const labs = () => [...figEl.querySelectorAll('.cp-lab')].map((t) => t.textContent).join('');
  const hits = () => [...figEl.querySelectorAll('.cp-hit')].map((c) => c.dataset.p).sort().join(',');
  const arcsIn = () => [...figEl.querySelectorAll('.cp-arc')].map((p) => p.getAttribute('d'));
  /** 画出来的一条弧：起点、终点、半径 */
  const readArc = (d) => {
    const m = /^M([\d.-]+),([\d.-]+) A([\d.-]+),[\d.-]+ 0 0 0 ([\d.-]+),([\d.-]+)$/.exec(d);
    return m ? { s: [Number(m[1]), Number(m[2])], r: Number(m[3]), e: [Number(m[4]), Number(m[5])] } : null;
  };
  const go = () => askEl.querySelector('[data-act="go"]');
  // 画出来的弧是不是真的以 c 为圆心：路径字串里两头和半径对还不够（两头一样时方向写反，SVG 会画成另一侧圆心的弧），
  // 把路径交给浏览器沿着取 9 个点，每个点到圆心的距离都是半径
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const trueArc = (d, c, r) => {
    probe.setAttribute('d', d);
    const len = probe.getTotalLength();
    for (let i = 0; i <= 8; i++) {
      const q = probe.getPointAtLength((len * i) / 8);
      if (Math.abs(dist([q.x, q.y], c) - r) > 0.05) return false;
    }
    return true;
  };
  const set = (th, step) => {
    player.cancel();
    Object.assign(S, { th, step, phase: step >= 5 ? 'done' : 'ask', sub: 0, miss: 0, wrong: null, hint: '', why: false, drag: false, anim: null });
    render();
  };
  const allTh = Array.from({ length: TH_MAX - TH_MIN + 1 }, (_, i) => TH_MIN + i);
  const ang = (v, p, q) => {
    const a = [p[0] - v[0], p[1] - v[1]], b = [q[0] - v[0], q[1] - v[1]];
    return (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
  };

  // ---------- 起手 ----------
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法：计时不能用回调带的时间戳
  const src = player.play.toString();
  check('动画的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  check('尺规作图要慢：每条弧画 1.8 秒以上，圆规落下来、抬起来各半秒', SWEEP >= 1800 && SWEEP_SHORT >= 1800 && SETTLE >= 500 && LIFT >= 500 && DRAW >= 1200, [HOVER, SETTLE, OPEN, SWEEP, SWEEP_SHORT, LIFT, RULER, DRAW].join(','));
  set(TH_HOME, 0);
  check('一打开：只有原来的角、点 O、A、B、O′，等第 1 步按「画射线 O′A′」', S.phase === 'ask' && labs() === 'OABO′' && figEl.querySelectorAll('.cp-given').length === 2 && !figEl.querySelector('.cp-arc, .cp-new, .cp-hit') && !!go() && stepsEl.querySelector('.is-now b').textContent === '1' && lineTxt() === '先画射线 O′A′，新角的顶点 O′ 就定了。' && whyEl.disabled, labs() + ' | ' + txt());

  // ---------- 几何：从 30° 到 80° 每一度 ----------
  let bad = [], worst = { d: 1e9 }, outs = [];
  for (const th of allTh) {
    set(th, 5);
    S.why = true;
    render(); // 「看道理」打开着，短横才画出来
    const P = pts(th), L = labels(th), A = arcs(th), [a1, a2, a3] = arcsIn().map(readArc);
    const on = (arc, c, r, ...ps) => arc && Math.abs(arc.r - r) < 0.01 && [arc.s, arc.e, ...ps].every((q) => Math.abs(dist(q, c) - r) < 0.02);
    // 三条弧：圆心、半径对，弧过 C、D（C′、D′）
    if (!on(a1, O, R, P.C, P.D) || !on(a2, O2, R, P.C2, P.D2) || !on(a3, P.C2, dist(P.C, P.D), P.D2)) bad.push(`${th}°:弧`);
    if (!arcsIn().every((d, i) => trueArc(d, [O, O2, P.C2][i], [R, R, dist(P.C, P.D)][i]))) bad.push(`${th}°:弧心`);
    // 弧的范围盖住两条边：起点在 OA 下面、终点在 OB 上面
    const cover = (arc, c, th) => arc && angOf(c, arc.s) > 0 && angOf(c, arc.e) < -th && angOf(c, arc.e) < angOf(c, arc.s);
    if (!cover(a1, O, th) || !cover(a2, O2, th)) bad.push(`${th}°:范围`);
    // 作出来的角和原来的角相等（从画面里射线的端点量）
    const rays = [...figEl.querySelectorAll('.cp-new')].map((l) => [Number(l.getAttribute('x2')) - Number(l.getAttribute('x1')), Number(l.getAttribute('y2')) - Number(l.getAttribute('y1'))]);
    if (rays.length !== 2 || Math.abs(ang(O2, [O2[0] + rays[0][0], O2[1] + rays[0][1]], [O2[0] + rays[1][0], O2[1] + rays[1][1]]) - th) > 0.01) bad.push(`${th}°:角`);
    // 等长的六条线段
    const eq = [['O', 'C'], ['O2', 'C2'], ['O', 'D'], ['O2', 'D2']];
    if (!eq.every(([a, b]) => Math.abs(dist(P[a], P[b]) - R) < 0.02) || Math.abs(dist(P.C, P.D) - dist(P.C2, P.D2)) > 0.02) bad.push(`${th}°:等长`);
    // 名字两两不相撞、不压别的点、都在画面里；圆点也在画面里
    const ks = Object.keys(NAME), items = ks.map((k) => ({ k, l: L[k], p: P[k] })).concat([{ k: 'deg', l: L.deg, p: L.deg }, { k: 'deg2', l: L.deg2, p: L.deg2 }]);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const d = dist(items[i].l, items[j].l);
        if (d < worst.d) worst = { d, at: `${th}°:${items[i].k}${items[j].k}` };
        if (d < 19) bad.push(`${th}°:${items[i].k}${items[j].k}相距${d.toFixed(0)}`);
      }
      for (const k of ks) if (k !== items[i].k && dist(items[i].l, P[k]) < 15) bad.push(`${th}°:${items[i].k}压${k}`);
      if (items[i].k in P && dist(items[i].l, P[items[i].k]) > 24) bad.push(`${th}°:${items[i].k}离自己的点远`);
      if (!(items[i].l[0] > 9 && items[i].l[0] < VW - 9 && items[i].l[1] > 9 && items[i].l[1] < VH - 9)) outs.push(`${th}°:${items[i].k}`);
    }
    for (const k of ks) if (!(P[k][0] > KR && P[k][0] < VW - KR && P[k][1] > KR && P[k][1] < VH - KR)) outs.push(`${th}°:点${k}`);
    // 「看道理」的四条金色半径：两头正是 O、C，O、D，O′、C′，O′、D′
    const rad = [...figEl.querySelectorAll('.cp-rad')].map((l) => [[Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))], [Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))]]);
    for (const [a, b] of [['O', 'C'], ['O', 'D'], ['O2', 'C2'], ['O2', 'D2']]) if (!rad.some(([s, e]) => (dist(s, P[a]) < 0.02 && dist(e, P[b]) < 0.02) || (dist(s, P[b]) < 0.02 && dist(e, P[a]) < 0.02))) bad.push(`${th}°:半径${a}${b}`);
    // 圆规画弧时铰链和把手在画面里（每一段的开头、一半、末尾都看），一步里面铰链不换边：按真正的动画段来
    for (const [k, sub] of [[2, 0], [3, 0], [4, 0], [4, 1]]) {
      const cross = [];
      partsFor(k, sub).forEach((part) => {
        for (const tt of [0, 0.5, 1]) {
          part.run(tt);
          const m = S.anim;
          if (m.kind === 'ray') continue;
          const H = hingeOf(m.c, m.p, LEG, m.side ?? -1);
          // 画出来的圆规，铰链和算出来的是同一个点（不按名字找打包后的变量，只认类名）
          const hg = compassSvg(m.c, m.p, LEG, m.side ?? -1).match(/cv-hinge" cx="([\d.-]+)" cy="([\d.-]+)" r="5"/);
          if (!hg || dist([Number(hg[1]), Number(hg[2])], H) > 0.02) bad.push(`${th}°:铰链${k}-${sub}`);
          if (!(H[0] > 5 && H[0] < VW - 5 && H[1] > 22 && H[1] < VH)) outs.push(`${th}°:圆规${H.map((v) => v.toFixed(0))}`);
          if (Math.hypot(H[0] - m.c[0], H[1] - m.c[1]) < LEG - 0.01) bad.push(`${th}°:脚长`);
          cross.push(Math.sign((m.p[0] - m.c[0]) * (H[1] - m.c[1]) - (m.p[1] - m.c[1]) * (H[0] - m.c[0])));
        }
      });
      S.anim = null;
      if (cross.some((s) => s !== cross[0])) bad.push(`${th}°:铰链换边${k}-${sub}`);
    }
  }
  check('从 30° 到 80° 每一度：三条弧的圆心、半径对，弧过 C、D、C′、D′，从 OA 下面画到 OB 上面，四条金色的半径两头对着点', bad.filter((b) => /弧|范围|半径/.test(b)).length === 0, bad.filter((b) => /弧|范围|半径/.test(b)).slice(0, 5).join(' '));
  check('每一度：作出来的角和原来的角相等，六条线段两两相等', bad.filter((b) => /角|等长/.test(b)).length === 0, bad.filter((b) => /角|等长/.test(b)).slice(0, 5).join(' '));
  check('每一度：十个名字和两个度数两两不相撞、不压别的点', bad.filter((b) => /相距|压[^弧]/.test(b)).length === 0, bad.filter((b) => /相距|压/.test(b)).slice(0, 5).join(' ') || `最近 ${worst.d.toFixed(1)}（${worst.at}）`);
  check('每一度：名字、圆点、画弧时的圆规都在画面里', outs.length === 0, [...new Set(outs)].slice(0, 5).join(' '));
  const rest = bad.filter((b) => !/弧|范围|半径|角|等长|相距|压/.test(b));
  check('每一度：名字离自己的点不远，一次画弧铰链不换边，画出来的铰链和算出来的一致、脚长不变', rest.length === 0, rest.slice(0, 5).join(' '));
  set(TH_HOME, 5);
  check('作完：十条线、三条弧、两个度数都是 50°，「看道理」能按了', labs() === 'OABCDO′A′B′C′D′' && figEl.querySelectorAll('.cp-new').length === 2 && figEl.querySelectorAll('.cp-arc').length === 3 && [...figEl.querySelectorAll('.cp-deg')].map((t) => t.textContent).join() === '50°,50°' && !whyEl.disabled && askEl.textContent.includes('所作的角'), labs());
  press(whyEl);
  check('按「看道理」：两个三角形涂色，四条半径金色，CD、C′D′ 画成紫色虚线，三行推理', S.why && whyEl.getAttribute('aria-pressed') === 'true' && figEl.querySelectorAll('.cp-fill').length === 2 && figEl.querySelectorAll('.cp-dash').length === 2 && figEl.querySelectorAll('.cp-rad').length === 4 && txt() === ROWS.join('') && txt().includes('∴ OC = O′C′') && legendEl.querySelectorAll('.rs').length === 6, txt());
  press(whyEl);
  check('再按一下：道理收起', !S.why && !figEl.querySelector('.cp-fill') && txt().startsWith('作完了。'));

  // ---------- 一步一步作 ----------
  set(TH_HOME, 0);
  press(go());
  check('按「画射线 O′A′」：射线画好，进第 2 步，O、O′、A 三个点亮着等点', S.step === 1 && S.phase === 'ask' && labs() === 'OABO′A′' && hits() === 'A,O,O2' && txt().startsWith('第 2 步 以 O 为圆心') && stepsEl.querySelectorAll('.is-done').length === 1, labs() + ' | ' + hits());
  figEl.querySelector('.cp-hit[data-p="O2"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, pointerType: 'mouse' }));
  check('点 O′（错了）：说清错在哪，虚线画出以 O′ 为圆心的弧，还在第 2 步', S.step === 1 && S.miss === 1 && S.wrong === 'O2' && figEl.querySelectorAll('.cp-wrong').length === 1 && txt().includes('第 3 步的事') && S.hint === STEPS[1].asks[0].bad.O2, txt().slice(-30));
  choose('A');
  check('再点 A（又错了）：对的那个点亮成金色', S.miss === 2 && !!figEl.querySelector('.cp-ring.is-hint') && figEl.querySelector('.cp-ring.is-hint').getAttribute('cx') === String(O[0]) && S.wrong === 'A');
  choose('B');
  check('点不在亮环里的点：不算', S.miss === 2 && S.step === 1);
  S.phase = 'anim';
  choose('O');
  check('圆规在画的时候点什么都不算', S.step === 1 && S.phase === 'anim');
  S.phase = 'ask';
  choose('O');
  check('点 O（对了）：弧画好，交出 C、D，进第 3 步', S.step === 2 && S.phase === 'ask' && figEl.querySelectorAll('.cp-arc').length === 1 && !figEl.querySelector('.cp-wrong') && !figEl.querySelector('.cp-hit.is-bad') && labs() === 'OABCDO′A′' && hits() === 'C,O,O2' && lineTxt().startsWith('弧和角的两边交于 C、D'), labs() + ' | ' + hits());
  choose('C');
  choose('O2');
  check('第 3 步：点 C 错了说一句，点 O′ 对了，弧画好交出 C′，推理多了一行 ∵ ∴', S.step === 3 && figEl.querySelectorAll('.cp-arc').length === 2 && labs().endsWith('C′') && hits() === 'C,C2,D,O' && lineTxt() === '∵ 第 2、3 步圆规的开口没有变，∴ OC = O′C′，OD = O′D′。', lineTxt());
  check('第 4 步第一问：先量 CD', txt().startsWith('第 4 步') && askEl.textContent.includes('先量 CD') && S.sub === 0);
  choose('D');
  check('针尖点在 D 上（错了）：说的是下一步针尖要落到 C′', S.miss === 1 && S.hint.startsWith('针尖落在 D、笔尖落在 C'));
  choose('C');
  check('针尖点在 C 上（对了）：量完 CD，接着问画弧的针尖落在哪', S.step === 3 && S.sub === 1 && S.phase === 'ask' && S.miss === 0 && askEl.textContent.includes('CD 量好了') && hits() === 'C,C2,D,O2');
  choose('C2');
  check('针尖落在 C′（对了）：小弧画好交出 D′，进第 5 步', S.step === 4 && figEl.querySelectorAll('.cp-arc').length === 3 && labs().endsWith('D′') && hits() === '' && !!go() && lineTxt() === '∵ CD 和 C′D′ 是开口不变量出、画出的，∴ CD = C′D′。', labs() + ' | ' + lineTxt());
  press(go());
  check('按「画射线 O′B′」：作完，两个角都是 50°，推理写成 ∵ ∴', S.step === 5 && S.phase === 'done' && [...figEl.querySelectorAll('.cp-deg')].map((t) => t.textContent).join() === '50°,50°' && lineTxt().startsWith('∵ OC = O′C′，OD = O′D′，CD = C′D′，∴') && lineTxt().endsWith('（重合的三角形对应的角相等）。') && stepsEl.querySelectorAll('.is-done').length === 5 && !figEl.querySelector('.is-now'), lineTxt());
  press(resetEl);
  check('按「重新作一遍」：回到第 1 步', S.step === 0 && S.phase === 'ask' && labs() === 'OABO′' && !!go());

  // ---------- 换一个角 ----------
  set(65, 3);
  press(presetsEl.querySelector('[data-th="70"]'));
  check('作到一半按「70°」：已知角换成 70°，作过的部分跟着变，还在第 4 步', S.th === 70 && S.step === 3 && [...figEl.querySelectorAll('.cp-deg')].map((t) => t.textContent).join() === '70°' && presetsEl.querySelector('[data-th="70"]').getAttribute('aria-pressed') === 'true' && readArc(arcsIn()[0]).r === R, String(S.th));
  const before = arcsIn()[1];
  setTh(35);
  check('换成 35°：弧的端点变了（弧跟着角变）', S.th === 35 && arcsIn()[1] !== before && readArc(arcsIn()[0]).r === R);

  // ---------- 真实指针拖点 B ----------
  set(TH_HOME, 5);
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  const at = (p) => [box.left + p[0] * k, box.top + p[1] * k];
  const ptr = (type, q) => {
    const [cx, cy] = at(q);
    const el = type === 'pointerdown' ? document.elementFromPoint(cx, cy) || figEl : figEl;
    el.dispatchEvent(new PointerEvent(type, { clientX: cx, clientY: cy, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  };
  const knob = (th) => [O[0] + Math.cos(th * RAD) * LA, O[1] - Math.sin(th * RAD) * LA];
  ptr('pointerdown', knob(TH_HOME));
  ptr('pointermove', knob(64.4));
  ptr('pointerup', knob(64.4));
  check('在点 B 上按下、拖到 64° 的方向、抬起：已知角变成 64°，新角也是 64°', !S.drag && S.th === 64 && [...figEl.querySelectorAll('.cp-deg')].map((t) => t.textContent).join() === '64°,64°', String(S.th));
  ptr('pointerdown', knob(64));
  ptr('pointermove', knob(10));
  ptr('pointerup', knob(10));
  check('拖过了头：停在 30°', S.th === TH_MIN, String(S.th));
  ptr('pointerdown', knob(TH_MIN));
  ptr('pointermove', knob(100));
  ptr('pointerup', knob(100));
  check('往另一头拖过了头：停在 80°', S.th === TH_MAX, String(S.th));
  ptr('pointerdown', at([O[0] + 100, O[1]]));
  ptr('pointermove', knob(TH_HOME));
  ptr('pointerup', knob(TH_HOME));
  check('按在射线 OA 上不拖动', S.th === TH_MAX, String(S.th));
  // 动画没完就拖：直接落到这一步的末尾。换上一个会真的排动画的播放器来试
  set(TH_HOME, 1);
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
  figEl.querySelector('.cp-knob').dispatchEvent(new PointerEvent('pointerdown', { clientX: 0, clientY: 0, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  figEl.dispatchEvent(new PointerEvent('pointerup', { clientX: 0, clientY: 0, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  player = fast;
  check('圆规正在画的时候拖点 B：这一步直接作完（第 2 步画好、进第 3 步），没有残留的圆规', busy && S.step === 2 && S.phase === 'ask' && !S.anim && figEl.querySelectorAll('.cp-arc').length === 1 && !figEl.querySelector('.cv-leg'), `${S.step} ${S.phase}`);

  // ---------- 键盘 ----------
  set(TH_HOME, 1);
  const hitEl = figEl.querySelector('.cp-hit[data-p="O"]');
  hitEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  check('亮环上的点聚焦后按回车：和点一下一样', S.step === 2 && S.phase === 'ask');

  // ---------- 摆位：圆规画到一半 ----------
  set(TH_HOME, 2);
  Object.assign(S, { phase: 'anim' });
  const parts = partsFor(3, 0);
  parts.slice(0, 2).forEach((x) => x.run(1));
  parts[2].run(0.5);
  render();
  const mid = figEl.querySelector('.cp-trail');
  check('圆规画到一半：画面里有半条弧和圆规（两脚、铰链、把手）', !!mid && Math.abs(dist(readArc(mid.getAttribute('d')).s, O2) - R) < 0.02 && figEl.querySelectorAll('.cv-leg, .cv-pencil, .cv-handle').length === 3 && figEl.querySelectorAll('.cv-hinge').length === 2 && figEl.querySelectorAll('.cp-hit').length === 0, mid && mid.getAttribute('d'));

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素） ----------
  set(TH_HOME, 0);
  const sizes = () => [...document.querySelectorAll('.cp-side button')].filter((b) => !b.disabled && b.offsetParent !== null).map((b) => b.getBoundingClientRect().height);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = document.documentElement.scrollWidth <= window.innerWidth + 1 && legendEl.scrollWidth <= legendEl.clientWidth + 1 && stepsEl.scrollWidth <= stepsEl.clientWidth + 1;
    const hs = sizes();
    const sideH = document.querySelector('.cp-side').scrollHeight, stageH = document.querySelector('.cp-stage').clientHeight;
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：不横向溢出，能按的按钮不小于 44 像素，侧栏比台面矮', ok && hs.length > 0 && Math.min(...hs) >= 44 && sideH <= stageH + 1, `按钮 ${hs.map((h) => h.toFixed(0)).join(',')} 侧栏高 ${sideH} 台面高 ${stageH}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  set(TH_HOME, 0);
  return { checks };
});
