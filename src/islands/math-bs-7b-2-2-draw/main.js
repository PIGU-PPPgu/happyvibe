// 画一画：北师大版七年级下册第二章第 2 节「动手」里的小件。三角尺的一条直角边贴着直尺，沿着直尺拖动，
// 斜边画出的直线和直尺的边所成的角是同位角：贴正时两个角相等，画出的两条直线平行；按「歪一点」，三角尺斜了，两个角不相等。
// 亮出点 P：贴正时斜边经过 P 的位置只有一个，这是过点 P 和虚线平行的唯一一条直线；歪了以后经过 P 的那条和虚线相交。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演滑动的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 520, VH = 400; // 画面的大小
const RX = 70; // 直尺右边的那条边（截线）的 x
const S0 = 60; // 虚线画好时三角尺的位置：斜边的上端在直尺边上的 y
const LEG = 130; // 三角尺的直角边长（等腰直角三角尺）
const TILT = 14; // 「歪一点」时三角尺绕斜边上端转过的度数
const PT = [170, 210]; // 点 P
const MIN = 24, MAX = 236; // 三角尺能拖到的位置（斜边上端的 y）
const SNAP = 5; // 离「斜边经过 P」的位置不到这么多像素时吸住
const R1 = 28, R2 = 46; // ∠1、∠2 的弧的半径
const L1 = 40, L2 = 64; // 编号离顶点的距离
const DUR = 420;
const S = { s: 150, tilt: 0, p: false, drag: false, off: 0, raf: 0 };
const figEl = $('#fig'), legendEl = $('#legend'), lineEl = $('#line'), tiltEl = $('#tilt');
const pBtn = $('#p'), homeBtn = $('#home');
const mainEl = $('main');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n = (v) => Math.round(v * 100) / 100;
/** 画面里的方向 ang（度，从 x 轴正方向起，顺时针是正的，画面 y 向下） */
const d = (ang) => [Math.cos(ang * RAD), Math.sin(ang * RAD)];
/** 从 c 出发、方向 ang、长 len 的点 */
const at = (c, ang, len) => [c[0] + Math.cos(ang * RAD) * len, c[1] + Math.sin(ang * RAD) * len];

/** 这一刻的几何：斜边的方向 φ、∠2 的度数、斜边经过 P 时三角尺的位置 */
function geo() {
  const phi = 45 - S.tilt, rad = Math.tan(phi * RAD);
  return { phi, ang2: 90 - phi, sP: PT[1] - (PT[0] - RX) * rad };
}
/** 吸到「斜边经过 P」的位置 */
const snap = (s) => (S.p ? (Math.abs(s - geo().sP) < SNAP ? geo().sP : s) : s);
const isPar = () => S.tilt === 0;
const atP = () => S.p && Math.abs(S.s - geo().sP) < 0.01;

// ---------- 画面 ----------
function render() {
  const s = S.s, g = geo(), par = isPar(), onP = atP();
  const C = [RX, s], A = [RX + LEG * Math.sin(S.tilt * RAD), s + LEG * Math.cos(S.tilt * RAD)], B = [RX + LEG * (Math.cos(S.tilt * RAD) + Math.sin(S.tilt * RAD)), s + LEG * (Math.cos(S.tilt * RAD) - Math.sin(S.tilt * RAD))];
  const G = [(C[0] + A[0] + B[0]) / 3, (C[1] + A[1] + B[1]) / 3];
  const hole = [C, A, B].map((p) => [G[0] + (p[0] - G[0]) * 0.5, G[1] + (p[1] - G[1]) * 0.5]);
  const f2 = (p) => `${n(p[0])},${n(p[1])}`;
  let h = '';
  // 直尺
  h += `<rect class="dr-ruler" x="36" y="16" width="34" height="368" rx="3"/>`;
  for (let y = 26; y < 380; y += 10) h += `<line class="dr-tick${(y - 26) % 50 ? '' : ' dr-tick5'}" x1="${(y - 26) % 50 ? 62 : 54}" y1="${y}" x2="70" y2="${y}"/>`;
  // 虚线：一开始沿着斜边画好的直线 l
  h += `<line class="dr-dash${par ? ' is-par' : ''}" x1="36" y1="26" x2="356" y2="346"/>`;
  if (par) h += `<polyline class="dr-arrow" points="${f2(at([236, 226], 45, 6))} ${f2(at([236, 226], 225, 10))} ${f2([236, 226])} ${f2(at([236, 226], 135, 10))}"/>`;
  h += `<text class="dr-lab" x="366" y="351" text-anchor="middle">l</text>`;
  // 三角尺的斜边画出的直线 m：斜边那一段画粗，两头再延长
  const L = Math.min(330, (380 - s) / Math.sin(g.phi * RAD));
  const m0 = at(C, g.phi + 180, 34), m1 = at(C, g.phi, L);
  h += `<line class="dr-m${par ? ' is-par' : ''}" x1="${n(m0[0])}" y1="${n(m0[1])}" x2="${n(m1[0])}" y2="${n(m1[1])}"/>`;
  if (par) {
    const q = at(C, g.phi, Math.min(200, L - 30));
    h += `<polyline class="dr-arrow" points="${f2(at(q, g.phi, 6))} ${f2(at(q, g.phi + 135, 10))} ${f2(q)} ${f2(at(q, g.phi - 135, 10))}"/>`;
  }
  h += `<text class="dr-lab" x="${n(m1[0] + 10)}" y="${n(m1[1] + 5)}" text-anchor="middle">m</text>`;
  // 三角尺
  h += `<polygon class="dr-tri" points="${[C, A, B].map(f2).join(' ')}"/><polygon class="dr-hole" points="${hole.map(f2).join(' ')}"/>`;
  // 点 P
  if (S.p) h += `<circle class="dr-p${onP ? ' is-hit' : ''}" cx="${PT[0]}" cy="${PT[1]}" r="6"/><text class="dr-lab${onP ? ' dr-plab-on' : ''}" x="${PT[0] - 12}" y="${PT[1] + 22}" text-anchor="middle">P</text>`;
  // ∠1：虚线和直尺的边；∠2：斜边画出的直线和直尺的边。两个角的顶点都在直尺右边的那条边上
  const arc = (c, a0, a1, r, steps = 16) => Array.from({ length: steps + 1 }, (_, i) => at(c, a0 + ((a1 - a0) * i) / steps, r)).map(f2).join(' ');
  h += `<polyline class="dr-arc dr-ca" points="${arc([RX, S0], 45, 90, R1)}"/>`;
  // ∠2 的编号跟着三角尺走：经过 ∠1 的编号旁边时写远一点，两个编号不打架
  const l1 = at([RX, S0], 67.5, L1);
  h += `<text class="dr-num dr-ca" x="${n(l1[0])}" y="${n(l1[1] + 5)}" text-anchor="middle">1</text>`;
  let c2 = at(C, (g.phi + 90) / 2, L2);
  if (Math.hypot(c2[0] - l1[0], c2[1] - l1[1]) < 22) c2 = at(C, (g.phi + 90) / 2, L2 + 40);
  h += `<polyline class="dr-arc ${par ? 'dr-cb' : 'dr-cm'}" points="${arc(C, g.phi, 90, R2)}"/>`;
  h += `<text class="dr-num ${par ? 'dr-cb' : 'dr-cm'}" x="${n(c2[0])}" y="${n(c2[1] + 5)}" text-anchor="middle">2</text>`;
  figEl.innerHTML = h;

  // 读数
  const row = (parts, cls = '') => `<div class="dr-row${cls}">${parts.map((x) => ` <span>${x}</span>`).join('')}</div>`;
  const chip = (k) => `<span class="dr-chip ${k === 1 ? 'dr-ca' : par ? 'dr-cb' : 'dr-cm'}">∠${k}</span>`;
  const rows = [row([`${chip(1)} = <b>45°</b>`, `${chip(2)} = <b>${g.ang2}°</b>`, `<span class="dr-verdict${par ? ' dr-ok' : ' dr-no'}">${par ? '∠1 = ∠2，m ∥ l' : '∠1 ≠ ∠2'}</span>`])];
  if (S.p) rows.push(row([onP ? (par ? 'm 经过点 P' : 'm 经过点 P，和 l 相交') : 'm 不经过点 P']));
  legendEl.innerHTML = rows.join(' ');
  lineEl.textContent = lineText();
  tiltEl.querySelectorAll('[data-tilt]').forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.tilt) === S.tilt)));
  pBtn.setAttribute('aria-pressed', String(S.p));
  pBtn.querySelector('span').textContent = S.p ? '收起点 P' : '亮出点 P';
}
function lineText() {
  const g = geo(), par = isPar();
  if (atP()) return par ? '斜边画出的直线 m 经过点 P，并且 m ∥ l。过点 P 画 l 的平行线，只有这一条。' : `m 经过点 P，可是 ∠1 = 45°，∠2 = ${g.ang2}°，m 和 l 不平行，它们相交。过点 P 和 l 平行的直线，只有贴正时画出的那一条。`;
  if (par) return '∠1 和 ∠2 是直线 l、m 被直尺的边所截得到的同位角。三角尺贴正时 ∠1 = ∠2 = 45°，同位角相等，两直线平行。';
  return `三角尺歪了：∠1 = 45°，∠2 = ${g.ang2}°，同位角不相等，斜边画出的直线 m 和 l 不平行，它们相交。`;
}

// ---------- 拖动 ----------
/** 指针对应三角尺的位置：按住时记下指针离斜边上端多远，拖动时不跳 */
function sFrom(ev) {
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  return clamp((ev.clientY - box.top) / k - S.off, MIN, MAX);
}
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.dr-tri, .dr-hole')) return;
  S.drag = true;
  cancelAnimationFrame(S.raf);
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  S.off = (e.clientY - box.top) / k - S.s;
  if (Math.abs(S.off) > LEG) S.off = 0; // 按在空处，就近贴住
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 合成的指针事件没有活动的指针，抓不住也不要紧 */
  }
  S.s = snap(sFrom(e));
  render();
});
figEl.addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  S.s = snap(sFrom(e));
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

// ---------- 按钮 ----------
function slideTo(target) {
  cancelAnimationFrame(S.raf);
  if (INSTANT || STILL) {
    S.s = target;
    return render();
  }
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数，滑不动
  const from = S.s, t0 = performance.now();
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / DUR);
    S.s = from + (target - from) * (p * p * (3 - 2 * p));
    if (p < 1) {
      render();
      S.raf = requestAnimationFrame(tick);
    } else {
      S.s = target;
      render();
    }
  };
  S.raf = requestAnimationFrame(tick);
}
homeBtn.addEventListener('click', () => slideTo(S0));
tiltEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tilt]');
  if (!btn) return;
  cancelAnimationFrame(S.raf);
  S.tilt = Number(btn.dataset.tilt);
  S.s = snap(S.s);
  render();
});
pBtn.addEventListener('click', () => {
  S.p = !S.p;
  S.s = snap(S.s);
  render();
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：s 是三角尺的位置，tilt=1 是歪一点，p=1 是亮出点 P
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, geo, render, slideTo, snap, atP, isPar, RX, S0, LEG, TILT, PT, MIN, MAX, RAD };
  if (Q.has('pv')) {
    S.tilt = Q.get('tilt') === '1' ? TILT : 0;
    S.p = Q.get('p') === '1';
    const sv = Number(Q.get('s'));
    S.s = snap(clamp(Q.has('s') && !Number.isNaN(sv) ? sv : 150, MIN, MAX)); // 和真用的时候一样，经过 P 的位置吸住
    render();
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const txt = () => legendEl.textContent.replace(/\s+/g, ' ').trim();
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  /** 真实指针：按在画面上这一点的那个元素上（命中测试），事件冒泡到画面 */
  const ptr = (type, x, y) => {
    figEl.scrollIntoViewIfNeeded?.();
    const box = figEl.getBoundingClientRect(), k = box.width / VW;
    const cx = box.left + x * k, cy = box.top + y * k;
    const el = type === 'pointerdown' ? document.elementFromPoint(cx, cy) || figEl : figEl;
    el.dispatchEvent(new PointerEvent(type, { clientX: cx, clientY: cy, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  };
  const set = (s, tilt = 0, p = false) => {
    cancelAnimationFrame(S.raf);
    S.s = s;
    S.tilt = tilt;
    S.p = p;
    S.drag = false;
    render();
  };
  const triPt = (f = 0.72) => { // 三角尺夹层里的一点：重心和顶点 A 之间
    const tri = figEl.querySelector('.dr-tri').getAttribute('points').split(' ').map((p) => p.split(',').map(Number));
    const G = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3];
    return [G[0] + (tri[1][0] - G[0]) * f, G[1] + (tri[1][1] - G[1]) * f];
  };
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1 && legendEl.scrollWidth <= legendEl.clientWidth + 1;
  /** 不经过 render 用的公式：从画面里虚线、直线 m 的端点量它们和直尺的边（竖直方向）的夹角 */
  function fromSvg() {
    const seg = (cls) => ['.x1', '.y1', '.x2', '.y2'].map((a) => Number(figEl.querySelector(cls).getAttribute(a.slice(1))));
    const ang = ([x1, y1, x2, y2]) => Math.round(Math.atan2(Math.abs(x2 - x1), Math.abs(y2 - y1)) / RAD);
    const l = seg('.dr-dash'), m = seg('.dr-m');
    return { a1: ang(l), a2: ang(m), dirL: Math.round((Math.atan2(l[3] - l[1], l[2] - l[0]) / RAD) * 100) / 100, dirM: Math.round((Math.atan2(m[3] - m[1], m[2] - m[0]) / RAD) * 100) / 100 };
  }
  const textAt = (cls) => { const t = figEl.querySelector(cls); return [Number(t.getAttribute('x')), Number(t.getAttribute('y')) - 5]; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const inView = (p, m = 10) => p[0] > m && p[0] < VW - m && p[1] > m && p[1] < VH - m;

  // ---------- 起手 ----------
  // 计时只能用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度算成负数，滑不动。
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法（打包会改变量名，不能按名字找）
  const src = slideTo.toString();
  check('滑动的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  set(150, 0, false);
  check('一打开：三角尺在 150，贴正，∠1 = 45°，∠2 = 45°，两条直线平行，点 P 没亮', txt() === '∠1 = 45° ∠2 = 45° ∠1 = ∠2，m ∥ l' && figEl.querySelectorAll('.dr-arrow').length === 2 && figEl.querySelectorAll('.is-par').length === 2 && !figEl.querySelector('.dr-p') && lineEl.textContent.includes('同位角相等，两直线平行') && lineEl.textContent.startsWith('∠1 和 ∠2 是直线 l、m'), txt());
  check('画面里有直尺、虚线 l、直线 m、三角尺和它的孔、两个编号', !!figEl.querySelector('.dr-ruler') && !!figEl.querySelector('.dr-dash') && !!figEl.querySelector('.dr-m') && !!figEl.querySelector('.dr-tri') && !!figEl.querySelector('.dr-hole') && [...figEl.querySelectorAll('.dr-num')].map((t) => t.textContent).join('') === '12' && [...figEl.querySelectorAll('.dr-lab')].map((t) => t.textContent).join('') === 'lm', [...figEl.querySelectorAll('.dr-lab')].map((t) => t.textContent).join(''));
  check('从画面里量：虚线和直尺的边成 45°，直线 m 也成 45°', fromSvg().a1 === 45 && fromSvg().a2 === 45, JSON.stringify(fromSvg()));

  // ---------- 歪一点 ----------
  press(tiltEl.querySelector('[data-tilt="14"]'));
  check('按「歪一点」：三角尺绕斜边的上端转了 14°，∠2 = 59°，平行记号收起，说它们相交', S.tilt === TILT && txt() === '∠1 = 45° ∠2 = 59° ∠1 ≠ ∠2' && !figEl.querySelector('.dr-arrow') && !figEl.querySelector('.is-par') && lineEl.textContent.startsWith('三角尺歪了：∠1 = 45°，∠2 = 59°') && fromSvg().a2 === 59 && tiltEl.querySelector('[data-tilt="14"]').getAttribute('aria-pressed') === 'true', txt() + ' | ' + JSON.stringify(fromSvg()));
  check('歪了以后三角尺的直角边离开了直尺', Number(figEl.querySelector('.dr-tri').getAttribute('points').split(' ')[1].split(',')[0]) > RX + 20, figEl.querySelector('.dr-tri').getAttribute('points').split(' ')[1]);
  press(tiltEl.querySelector('[data-tilt="0"]'));
  check('按「贴着直尺」：回到 45°，又平行', S.tilt === 0 && txt() === '∠1 = 45° ∠2 = 45° ∠1 = ∠2，m ∥ l' && figEl.querySelectorAll('.dr-arrow').length === 2, txt());

  // ---------- 真实指针拖 ----------
  set(150, 0, false);
  const [px0, py0] = triPt();
  ptr('pointerdown', px0, py0);
  check('在三角尺上按下：三角尺不跳', S.drag && S.s === 150, String(S.s));
  ptr('pointermove', px0, py0 - 60);
  ptr('pointerup', px0, py0 - 60);
  check('往上拖 60 像素：三角尺到了 90，两个角还是 45°，还是平行', S.s === 90 && !S.drag && txt() === '∠1 = 45° ∠2 = 45° ∠1 = ∠2，m ∥ l' && figEl.querySelectorAll('.dr-arrow').length === 2, String(S.s));
  ptr('pointerdown', ...triPt());
  ptr('pointermove', triPt()[0], triPt()[1] - 400);
  ptr('pointerup', triPt()[0], triPt()[1] - 400);
  check('拖不出画面：停在 24', S.s === MIN, String(S.s));
  ptr('pointermove', triPt()[0], triPt()[1] + 200);
  ptr('pointerup', triPt()[0], triPt()[1] + 200);
  check('没按下就移动，三角尺不动', S.s === MIN);
  ptr('pointerdown', ...triPt());
  ptr('pointermove', triPt()[0], triPt()[1] + 500);
  ptr('pointerup', triPt()[0], triPt()[1] + 500);
  check('往下拖过头：停在 236', S.s === MAX, String(S.s));
  ptr('pointerdown', 400, 380); // 直尺、线、三角尺以外的地方
  ptr('pointermove', 400, 200);
  ptr('pointerup', 400, 200);
  check('按在空白处不拖动', S.s === MAX, String(S.s));
  // 回到虚线的位置：m 和 l 重合
  ptr('pointerdown', ...triPt());
  ptr('pointermove', triPt()[0], 60 + (triPt()[1] - S.s));
  ptr('pointerup', triPt()[0], 60 + (triPt()[1] - S.s));
  check('拖到虚线的位置：m 和 l 重合，两个角在一起，还是平行', Math.abs(S.s - 60) < 0.6 && txt() === '∠1 = 45° ∠2 = 45° ∠1 = ∠2，m ∥ l', String(S.s));

  // ---------- 点 P ----------
  press(pBtn);
  check('按「亮出点 P」：点 P 亮出来，按钮改叫「收起点 P」', S.p && !!figEl.querySelector('.dr-p') && !figEl.querySelector('.dr-p').classList.contains('is-hit') && pBtn.textContent.trim() === '收起点 P' && txt().endsWith('m 不经过点 P'), txt());
  ptr('pointerdown', ...triPt());
  ptr('pointermove', triPt()[0], 108 + (triPt()[1] - S.s)); // 快到「斜边经过 P」的位置
  ptr('pointerup', triPt()[0], 108 + (triPt()[1] - S.s));
  check('拖到斜边经过 P：吸在这个位置，P 亮起来，说过点 P 只有这一条', S.s === geo().sP && Math.abs(S.s - 110) < 0.01 && atP() && figEl.querySelector('.dr-p').classList.contains('is-hit') && txt().endsWith('m 经过点 P') && lineEl.textContent.startsWith('斜边画出的直线 m 经过点 P，并且 m ∥ l'), `${S.s} | ${txt()} | ${lineEl.textContent}`);
  set(150, 0, true);
  press(tiltEl.querySelector('[data-tilt="14"]'));
  ptr('pointerdown', ...triPt());
  ptr('pointermove', triPt()[0], geo().sP - 2 + (triPt()[1] - S.s));
  ptr('pointerup', triPt()[0], geo().sP - 2 + (triPt()[1] - S.s));
  check('歪了以后再拖到经过 P：吸住了，可是 ∠1 ≠ ∠2，说 m 和 l 相交、不是平行线', atP() && txt() === '∠1 = 45° ∠2 = 59° ∠1 ≠ ∠2 m 经过点 P，和 l 相交' && lineEl.textContent.startsWith('m 经过点 P，可是') && !figEl.querySelector('.dr-arrow'), `${S.s.toFixed(1)} | ${txt()}`);
  // 经过 P 的那条斜线和虚线真的相交，交点在画面里
  const l = ['.x1', '.y1', '.x2', '.y2'].map((a) => Number(figEl.querySelector('.dr-dash').getAttribute(a.slice(1)))), m = ['.x1', '.y1', '.x2', '.y2'].map((a) => Number(figEl.querySelector('.dr-m').getAttribute(a.slice(1))));
  const den = (l[2] - l[0]) * (m[3] - m[1]) - (l[3] - l[1]) * (m[2] - m[0]);
  const t = ((m[0] - l[0]) * (m[3] - m[1]) - (m[1] - l[1]) * (m[2] - m[0])) / den;
  const X = [l[0] + (l[2] - l[0]) * t, l[1] + (l[3] - l[1]) * t];
  check('这时候 m 和 l 的交点在画面里、在直尺右边，两条线确实相交', Math.abs(den) > 1 && X[0] > RX + 20 && X[1] > 20 && X[1] < VH - 20, X.map((v) => v.toFixed(1)).join(','));
  press(pBtn);
  check('按「收起点 P」：点 P 收起', !S.p && !figEl.querySelector('.dr-p') && pBtn.textContent.trim() === '亮出点 P');
  press(homeBtn);
  check('按「回到虚线」：三角尺回到 60', S.s === S0, String(S.s));

  // ---------- 每个位置：读数和从画面里量出来的一致 ----------
  let bad = [], out = [], close = 99;
  for (const tilt of [0, TILT]) {
    for (let s = MIN; s <= MAX; s += 4) {
      set(s, tilt, true);
      const v = fromSvg();
      if (v.a1 !== 45 || v.a2 !== 90 - (45 - tilt) || (v.dirM === v.dirL) !== (tilt === 0) || !!figEl.querySelector('.dr-arrow') === (tilt !== 0)) bad.push(`${tilt}:${s}:${v.a2}`);
      const nums = [...figEl.querySelectorAll('.dr-num, .dr-lab')].map((t) => [Number(t.getAttribute('x')), Number(t.getAttribute('y')) - 5]);
      if (nums.some((p) => !inView(p, 8))) out.push(`${tilt}:${s}`);
      close = Math.min(close, dist(textAt('.dr-num.dr-ca'), textAt('.dr-num:not(.dr-ca)')));
    }
  }
  check('贴正和歪一点、从 24 到 236 每隔 4：两个角的读数和从画面里量出来的一样，贴正才亮平行记号', bad.length === 0, bad.slice(0, 6).join(' '));
  check('每个位置：编号、线的名字、点 P 的名字都在画面里', out.length === 0, out.slice(0, 6).join(' '));
  check('三角尺拖到虚线的位置时，两个编号不相撞', close >= 18, `最小 ${close.toFixed(1)}`);

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素） ----------
  set(150, 0, false);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const sideW = document.querySelector('.dr-side').getBoundingClientRect().width;
    const hgt = Math.max(...[...document.querySelectorAll('.dr-side button')].map((b) => b.getBoundingClientRect().height));
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：读数和侧栏不横向溢出，按钮的名字不折行', ok && sideW > 200 && hgt < 50, `${document.querySelector('.dr-stage').clientWidth} 侧栏 ${sideW.toFixed(0)} 按钮 ${hgt.toFixed(0)}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  set(150, 0, false);
  return { checks };
});
