// 转一转：北师大版七年级下册第二章第 2 节「动手」里的小件。直线 b、c 不动，直线 a 绕它和 c 的交点转。
// 换着看同位角、内错角、同旁内角：∠1 在上交点、∠2 在下交点。同位角或者内错角相等、同旁内角互补时，a 与 b 平行。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演转动的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 500, VH = 340; // 画面的大小
const GAMMA = 68; // 截线 c 的方向（度，从下交点朝上交点）
const P0 = [250, 268]; // 下交点：b 和 c 相交
const DIST = 132; // 两个交点的距离
const O0 = [P0[0] + DIST * Math.cos(GAMMA * RAD), P0[1] - DIST * Math.sin(GAMMA * RAD)]; // 上交点：a 和 c 相交
const LEN_A = 165, LEN_B = 160; // a 从交点到左、右两头的长
const KNOB = 118, KR = 9; // 圆点在 a 朝右的那一头上，离交点的距离；圆点的半径
const ARC = 44; // 弧的半径
const LAB = 16; // 编号离弧至少这么远
const GAP = 11; // 编号离两条边至少这么远
const MIN = -30, MAX = 40; // a 能转到的范围（度）：再转过去，a 的一头要碰到 b 或者出画面
const DUR = 420;
const S = { deg: 24, pair: 'corr', mode: 'show', raf: 0, drag: false };
const figEl = $('#fig'), legendEl = $('#legend'), lineEl = $('#line'), pairEl = $('#pair'), modeEl = $('#mode'), presetsEl = $('#presets');
const mainEl = $('main');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n = (v) => Math.round(v * 100) / 100;
/** 从 c 出发、方向 ang（度，逆时针是正的，y 向上）、长 len 的那一点在画面里的位置（画面 y 向下） */
const pt = (c, ang, len) => [c[0] + Math.cos(ang * RAD) * len, c[1] - Math.sin(ang * RAD) * len];
const norm180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;
/** 两个方向的夹角（0° 到 180°） */
const between = (d1, d2) => Math.abs(norm180(d1 - d2));
/** 两个方向的角平分线：从 d1 转到 d2，走不到 180° 的那一边 */
const mid = (d1, d2) => d1 + norm180(d2 - d1) / 2;

// 三对角。t 是 a 的方向。∠1 在上交点，两条边朝着 dirs1；∠2 在下交点，两条边朝着 dirs2。
// ok：按整数度数，这一对角满不满足「两直线平行」的条件
const PAIRS = {
  corr: { name: '同位角', dirs1: (t) => [t, GAMMA], dirs2: () => [0, GAMMA], ok: (x, y) => x === y },
  alt: { name: '内错角', dirs1: (t) => [t + 180, GAMMA - 180], dirs2: () => [0, GAMMA], ok: (x, y) => x === y },
  co: { name: '同旁内角', dirs1: (t) => [t, GAMMA - 180], dirs2: () => [0, GAMMA], ok: (x, y) => x + y === 180 },
};
/** 这一对角的度数（整数） */
function degrees(t, key) {
  const p = PAIRS[key];
  return [Math.round(between(...p.dirs1(t))), Math.round(between(...p.dirs2(t)))];
}
const isPar = (t) => Math.round(t * 10) === 0;
/** 编号写在角平分线上：角很窄时写远一点，离两条边才有空 */
const labelR = (d1, d2) => Math.max(ARC + LAB, GAP / Math.sin((between(d1, d2) / 2) * RAD));
/** 两个编号的位置 */
function labelPos(t, key) {
  const p = PAIRS[key];
  const [a1, b1] = p.dirs1(t), [a2, b2] = p.dirs2();
  return [pt(O0, mid(a1, b1), labelR(a1, b1)), pt(P0, mid(a2, b2), labelR(a2, b2))];
}
/** 扇形：顶点 c，从 from 转到 to（走不到 180° 的那一边），半径 r */
function sector(c, from, to, r, cls) {
  const m = mid(from, to), half = between(from, to) / 2, steps = 20;
  let d = `M${n(c[0])},${n(c[1])} L${n(pt(c, from, r)[0])},${n(pt(c, from, r)[1])}`;
  for (let i = 1; i <= steps; i++) {
    const q = pt(c, m - half + (2 * half * i) / steps, r);
    d += ` L${n(q[0])},${n(q[1])}`;
  }
  return `<path class="${cls}" d="${d}Z"/>`;
}
/** 平行记号：线上的一个小箭头，朝着 ang */
function arrow(c, ang) {
  const tip = pt(c, ang, 6), p1 = pt(c, ang + 150, 10), p2 = pt(c, ang - 150, 10);
  return `<polyline class="tn-arrow" points="${n(tip[0])},${n(tip[1])} ${n(p1[0])},${n(p1[1])} ${n(c[0])},${n(c[1])} ${n(p2[0])},${n(p2[1])}"/>`;
}

// ---------- 画面 ----------
function render() {
  const t = S.deg, key = S.pair, p = PAIRS[key], par = isPar(t), show = S.mode === 'show';
  const [d1a, d1b] = p.dirs1(t), [d2a, d2b] = p.dirs2();
  const [x, y] = degrees(t, key);
  let h = `<line class="tn-b${par && show ? ' is-par' : ''}" x1="46" y1="${n(P0[1])}" x2="462" y2="${n(P0[1])}"/>`;
  h += `<line class="tn-c" x1="${n(pt(P0, GAMMA - 180, 62)[0])}" y1="${n(pt(P0, GAMMA - 180, 62)[1])}" x2="${n(pt(O0, GAMMA, 118)[0])}" y2="${n(pt(O0, GAMMA, 118)[1])}"/>`;
  const aL = pt(O0, t + 180, LEN_A), aR = pt(O0, t, LEN_B);
  h += `<line class="tn-a${par && show ? ' is-par' : ''}" x1="${n(aL[0])}" y1="${n(aL[1])}" x2="${n(aR[0])}" y2="${n(aR[1])}"/>`;
  if (par && show) {
    h += arrow([O0[0] - 150, O0[1]], 0);
    h += arrow([130, P0[1]], 0);
  }
  h += sector(O0, d1a, d1b, ARC, 'tn-arc tn-ca');
  h += sector(P0, d2a, d2b, ARC, 'tn-arc tn-cb');
  const [l1, l2] = labelPos(t, key);
  h += `<text class="tn-num tn-ca" x="${n(l1[0])}" y="${n(l1[1] + 5)}" text-anchor="middle">1</text>`;
  h += `<text class="tn-num tn-cb" x="${n(l2[0])}" y="${n(l2[1] + 5)}" text-anchor="middle">2</text>`;
  const la = pt(O0, t, LEN_B + 17);
  h += `<text class="tn-lab" x="${n(la[0])}" y="${n(la[1] + 5)}" text-anchor="middle">a</text>`;
  h += `<text class="tn-lab" x="478" y="${n(P0[1] + 5)}" text-anchor="middle">b</text>`;
  const lc = pt(O0, GAMMA, 118 + 15);
  h += `<text class="tn-lab" x="${n(lc[0])}" y="${n(lc[1] + 5)}" text-anchor="middle">c</text>`;
  const kb = pt(O0, t, KNOB);
  h += `<circle class="tn-knob" cx="${n(kb[0])}" cy="${n(kb[1])}" r="${KR}"/>`;
  figEl.innerHTML = h;

  // 读数：先猜时不写度数，也不写结论
  const chip = (k) => `<span class="tn-chip tn-c${k === 1 ? 'a' : 'b'}">∠${k}</span>`;
  const val = (v) => (show ? ` = <b>${v}°</b>` : '');
  // 行里、行和行之间都留一个空格：flex 和 grid 不显示只含空白的文本，读出来和复制出来却有间隔
  const row = (parts, cls = '') => `<div class="tn-row${cls}">${parts.map((s) => ` <span>${s}</span>`).join('')}</div>`;
  const rows = [row([`${chip(1)}${val(x)}`, `${chip(2)}${val(y)}`])];
  if (key === 'co') rows.push(row([`∠1 + ∠2${show ? ` = <b>${x + y}°</b>` : ''}`]));
  if (show) {
    const ok = p.ok(x, y);
    const verdict = key === 'co' ? (ok ? '∠1 + ∠2 = 180°，互补' : '∠1 + ∠2 ≠ 180°，不互补') : ok ? '∠1 = ∠2' : '∠1 ≠ ∠2';
    rows.push(row([`<span class="tn-verdict${ok ? ' tn-ok' : ' tn-no'}">${verdict}</span>${par ? ' a ∥ b' : ''}`], ' tn-last'));
  }
  legendEl.innerHTML = rows.join(' ');
  lineEl.textContent = lineText(x, y);
  pairEl.querySelectorAll('[data-pair]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.pair === S.pair)));
  modeEl.querySelectorAll('[data-mode]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === S.mode)));
  presetsEl.querySelectorAll('[data-deg]').forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.deg) === Math.round(t))));
}
function lineText(x, y) {
  const p = PAIRS[S.pair], name = p.name;
  if (S.mode === 'hide') return `先看图判断 a 与 b 平不平行，再按「显示度数」对一对。`;
  if (isPar(S.deg)) return `∠1 和 ∠2 是直线 a、b 被直线 c 所截得到的${name}。${name === '同旁内角' ? '∠1 + ∠2 = 180°，同旁内角互补' : '∠1 = ∠2，' + name + '相等'}，两直线平行，a ∥ b。`;
  return `∠1 和 ∠2 是直线 a、b 被直线 c 所截得到的${name}。${name === '同旁内角' ? `∠1 + ∠2 = ${x + y}°，不是 180°，同旁内角不互补` : `∠1 = ${x}°，∠2 = ${y}°，${name}不相等`}，a 与 b 不平行。`;
}

// ---------- 拖动 ----------
/** 指针对着交点的方向对应 a 转到了多少度：指针在 a 朝左的那一头时，朝右的那一头在对面 */
function degFrom(ev) {
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  const dx = (ev.clientX - box.left) / k - O0[0], dy = O0[1] - (ev.clientY - box.top) / k;
  const th = Math.atan2(dy, dx) / RAD;
  const c1 = norm180(th), c2 = norm180(th + 180);
  let d = Math.abs(c1 - 5) <= Math.abs(c2 - 5) ? c1 : c2; // 离能转到的范围的中间近的那一头
  d = clamp(d, MIN, MAX);
  return Math.abs(d) < 1.5 ? 0 : d; // 快到 0° 时吸住，平行看得清
}
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.tn-knob, .tn-a')) return;
  S.drag = true;
  cancelAnimationFrame(S.raf);
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 合成的指针事件没有活动的指针，抓不住也不要紧 */
  }
  S.deg = degFrom(e);
  render();
});
figEl.addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  S.deg = degFrom(e);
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

// ---------- 按度数转 ----------
function turnTo(target) {
  cancelAnimationFrame(S.raf);
  if (INSTANT || STILL) {
    S.deg = target;
    return render();
  }
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数，转不动
  const from = S.deg, t0 = performance.now();
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / DUR);
    S.deg = from + (target - from) * (p * p * (3 - 2 * p));
    if (p < 1) {
      render();
      S.raf = requestAnimationFrame(tick);
    } else {
      S.deg = target;
      render();
    }
  };
  S.raf = requestAnimationFrame(tick);
}
presetsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-deg]');
  if (btn) turnTo(Number(btn.dataset.deg));
});
pairEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pair]');
  if (!btn || btn.dataset.pair === S.pair) return;
  S.pair = btn.dataset.pair;
  render();
});
modeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === S.mode) return;
  S.mode = btn.dataset.mode;
  render();
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：deg 是 a 的方向，pair 是 corr/alt/co，mode=hide 是先猜
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, PAIRS, O0, P0, GAMMA, VW, VH, KNOB, KR, MIN, MAX, ARC, GAP, pt, mid, between, degrees, labelPos, isPar, render, turnTo, degFrom };
  if (Q.has('pv')) {
    const dv = Number(Q.get('deg'));
    S.deg = clamp(Q.has('deg') && !Number.isNaN(dv) ? dv : 24, MIN, MAX);
    S.pair = PAIRS[Q.get('pair')] ? Q.get('pair') : 'corr';
    S.mode = Q.get('mode') === 'hide' ? 'hide' : 'show';
    render();
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const txt = () => legendEl.textContent.replace(/\s+/g, ' ').trim();
  const nums = () => [...figEl.querySelectorAll('.tn-num')].map((t) => t.textContent).join('');
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const preset = (d) => press(presetsEl.querySelector(`[data-deg="${d}"]`));
  /** 真实指针：按在画面上这一点的那个元素上（命中测试），事件冒泡到画面 */
  const ptr = (type, x, y) => {
    figEl.scrollIntoViewIfNeeded?.();
    const box = figEl.getBoundingClientRect(), k = box.width / VW;
    const cx = box.left + x * k, cy = box.top + y * k;
    const el = type === 'pointerdown' ? document.elementFromPoint(cx, cy) || figEl : figEl;
    el.dispatchEvent(new PointerEvent(type, { clientX: cx, clientY: cy, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  };
  const set = (deg, pair = S.pair, mode = S.mode) => {
    cancelAnimationFrame(S.raf);
    S.deg = deg;
    S.pair = pair;
    S.mode = mode;
    S.drag = false;
    render();
  };
  const clickPair = (k) => press(pairEl.querySelector(`[data-pair="${k}"]`));
  const clickMode = (m) => press(modeEl.querySelector(`[data-mode="${m}"]`));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1 && legendEl.scrollWidth <= legendEl.clientWidth + 1;
  /** 不经过 render 用的公式：从画面里三条线段的端点读出两个交点，按边的方向算 ∠1、∠2 */
  function fromSvg(key) {
    const seg = (cls) => ['.x1', '.y1', '.x2', '.y2'].map((a) => Number(figEl.querySelector(cls).getAttribute(a.slice(1))));
    const [a, b, c] = [seg('.tn-a'), seg('.tn-b'), seg('.tn-c')];
    const at = (s, f) => [s[0] + (s[2] - s[0]) * f, s[1] + (s[3] - s[1]) * f];
    const meet = (s, u) => {
      const d1 = [s[2] - s[0], s[3] - s[1]], d2 = [u[2] - u[0], u[3] - u[1]];
      const k = ((u[0] - s[0]) * d2[1] - (u[1] - s[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]);
      return [s[0] + d1[0] * k, s[1] + d1[1] * k];
    };
    const ang = (v, p, q) => {
      const u = [p[0] - v[0], p[1] - v[1]], w = [q[0] - v[0], q[1] - v[1]];
      return (Math.acos((u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w))) / RAD);
    };
    // 画面 y 向下：y 小的那一头是「上」。a 的一头按 x 分左右
    const top = (s) => (s[1] < s[3] ? at(s, 0) : at(s, 1));
    const bottom = (s) => (s[1] < s[3] ? at(s, 1) : at(s, 0));
    const right = (s) => (s[0] < s[2] ? at(s, 1) : at(s, 0));
    const left = (s) => (s[0] < s[2] ? at(s, 0) : at(s, 1));
    const O = meet(a, c), P = meet(b, c);
    const rays = { corr: [[right(a), top(c)], [right(b), top(c)]], alt: [[left(a), bottom(c)], [right(b), top(c)]], co: [[right(a), bottom(c)], [right(b), top(c)]] }[key];
    return [Math.round(ang(O, ...rays[0])), Math.round(ang(P, ...rays[1]))];
  }
  /** 两个编号：各自离自己两条边的距离（像素）、中心 */
  function labelInfo(deg, key) {
    const p = PAIRS[key], [l1, l2] = labelPos(deg, key);
    const clear = (c, l, [d1, d2]) => {
      const R = dist(c, l);
      const th = Math.atan2(c[1] - l[1], l[0] - c[0]) / RAD; // 编号的方向，y 向上，和边的方向同一个说法
      return Math.min(Math.abs(R * Math.sin(((th - d1) * Math.PI) / 180)), Math.abs(R * Math.sin(((th - d2) * Math.PI) / 180)));
    };
    return { l1, l2, c1: clear(O0, l1, p.dirs1(deg)), c2: clear(P0, l2, p.dirs2()) };
  }
  const allDeg = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
  const inView = (p, m = 12) => p[0] > m && p[0] < VW - m && p[1] > m && p[1] < VH - m;

  // ---------- 起手 ----------
  // 计时只能用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度算成负数，转不动。
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法（打包会改变量名，不能按名字找）
  const src = turnTo.toString();
  check('转动的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  set(24, 'corr', 'show');
  check('一打开：a 在 24°，看同位角，∠1 = 44°，∠2 = 68°，不平行', txt() === '∠1 = 44° ∠2 = 68° ∠1 ≠ ∠2' && nums() === '12' && !figEl.querySelector('.tn-arrow') && !figEl.querySelector('.is-par') && lineEl.textContent.startsWith('∠1 和 ∠2 是直线 a、b 被直线 c 所截得到的同位角') && pairEl.querySelector('[data-pair="corr"]').getAttribute('aria-pressed') === 'true', txt());
  check('画面里三条线、两段弧、两个编号、线的名字 a、b、c 和圆点', ['tn-a', 'tn-b', 'tn-c'].every((c) => figEl.querySelectorAll('.' + c).length === 1) && figEl.querySelectorAll('.tn-arc').length === 2 && [...figEl.querySelectorAll('.tn-lab')].map((t) => t.textContent).join('') === 'abc' && !!figEl.querySelector('.tn-knob'), [...figEl.querySelectorAll('.tn-lab')].map((t) => t.textContent).join(''));

  // ---------- 按度数 ----------
  preset(0);
  check('按「平行」：a 转到 0°，∠1 = ∠2 = 68°，两条线上亮出平行记号，读数写 a ∥ b', S.deg === 0 && txt() === '∠1 = 68° ∠2 = 68° ∠1 = ∠2 a ∥ b' && figEl.querySelectorAll('.tn-arrow').length === 2 && figEl.querySelectorAll('.is-par').length === 2 && lineEl.textContent.includes('同位角相等，两直线平行，a ∥ b') && presetsEl.querySelector('[data-deg="0"]').getAttribute('aria-pressed') === 'true', txt());
  preset(9);
  check('按「差一点」：∠1 = 59°，∠2 = 68°，不平行，记号收起', S.deg === 9 && txt() === '∠1 = 59° ∠2 = 68° ∠1 ≠ ∠2' && !figEl.querySelector('.tn-arrow') && !figEl.querySelector('.is-par') && lineEl.textContent.includes('∠1 = 59°，∠2 = 68°，同位角不相等'), txt());
  preset(-28);
  check('按「差得多」：∠1 = 96°，∠2 = 68°', S.deg === -28 && txt() === '∠1 = 96° ∠2 = 68° ∠1 ≠ ∠2', txt());

  // ---------- 三对角换着看 ----------
  set(9, 'alt', 'show');
  check('换到内错角：∠1 = 59°，∠2 = 68°，∠1 在 a 朝左的那一头、c 朝下的那一头之间', txt() === '∠1 = 59° ∠2 = 68° ∠1 ≠ ∠2' && fromSvg('alt').join() === '59,68' && lineEl.textContent.includes('内错角不相等') && pairEl.querySelector('[data-pair="alt"]').getAttribute('aria-pressed') === 'true', txt() + ' | ' + fromSvg('alt').join());
  set(0, 'alt', 'show');
  check('内错角、a 在 0°：∠1 = ∠2 = 68°，平行', txt() === '∠1 = 68° ∠2 = 68° ∠1 = ∠2 a ∥ b' && lineEl.textContent.includes('内错角相等，两直线平行，a ∥ b'), txt());
  set(9, 'co', 'show');
  check('换到同旁内角：∠1 = 121°，∠2 = 68°，和是 189°，不互补', txt() === '∠1 = 121° ∠2 = 68° ∠1 + ∠2 = 189° ∠1 + ∠2 ≠ 180°，不互补' && fromSvg('co').join() === '121,68' && lineEl.textContent.includes('∠1 + ∠2 = 189°，不是 180°，同旁内角不互补') && pairEl.querySelector('[data-pair="co"]').getAttribute('aria-pressed') === 'true', txt() + ' | ' + fromSvg('co').join());
  set(0, 'co', 'show');
  check('同旁内角、a 在 0°：∠1 = 112°，∠2 = 68°，和是 180°，互补，平行', txt() === '∠1 = 112° ∠2 = 68° ∠1 + ∠2 = 180° ∠1 + ∠2 = 180°，互补 a ∥ b' && lineEl.textContent.includes('同旁内角互补，两直线平行，a ∥ b'), txt());
  set(-28, 'co', 'show');
  check('同旁内角、a 在 −28°：∠1 = 84°，∠2 = 68°，和是 152°', txt().startsWith('∠1 = 84° ∠2 = 68° ∠1 + ∠2 = 152°') && fromSvg('co').join() === '84,68', txt());
  // 从 −30° 到 40° 每一度、三对角：读数和从画面里量出来的一样，平行的判定也对
  let bad = [];
  for (const key of ['corr', 'alt', 'co']) {
    for (const d of allDeg) {
      set(d, key, 'show');
      const want = fromSvg(key), got = degrees(d, key);
      const [x, y] = got, ok = PAIRS[key].ok(x, y), par = isPar(d);
      if (want.join() !== got.join()) bad.push(`${key}:${d}:读${got}/量${want}`);
      if (ok !== par || !!figEl.querySelector('.tn-arrow') !== par) bad.push(`${key}:${d}:平行${ok}/${par}`);
      const t = txt();
      const head = key === 'co' ? `∠1 = ${x}° ∠2 = ${y}° ∠1 + ∠2 = ${x + y}°` : `∠1 = ${x}° ∠2 = ${y}°`;
      if (!t.startsWith(head)) bad.push(`${key}:${d}:字`);
    }
  }
  check('从 −30° 到 40° 每一度、三对角：读数和从画面里量出来的一样，平行的时候才亮记号', bad.length === 0, bad.slice(0, 6).join(' '));

  // ---------- 真实指针点按钮 ----------
  set(24, 'corr', 'show');
  clickPair('co');
  check('点「同旁内角」：换成这一对', S.pair === 'co' && txt().startsWith('∠1 = 136° ∠2 = 68° ∠1 + ∠2 = 204°'), txt());
  clickPair('co');
  check('再点一下「同旁内角」：不变', S.pair === 'co');

  // ---------- 先猜 ----------
  clickMode('hide');
  check('先猜：读数里没有度数、没有结论，平行记号也不亮', S.mode === 'hide' && txt() === '∠1 ∠2 ∠1 + ∠2' && lineEl.textContent.startsWith('先看图判断') && modeEl.querySelector('[data-mode="hide"]').getAttribute('aria-pressed') === 'true', txt());
  set(0, 'corr', 'hide');
  check('先猜、a 正好在 0°：也不给记号，不说平行', txt() === '∠1 ∠2' && !figEl.querySelector('.tn-arrow') && !figEl.querySelector('.is-par'), txt());
  clickMode('show');
  check('再显示：度数、结论和平行记号都回来', txt() === '∠1 = 68° ∠2 = 68° ∠1 = ∠2 a ∥ b' && figEl.querySelectorAll('.tn-arrow').length === 2, txt());

  // ---------- 真实指针拖 ----------
  set(24, 'corr', 'show');
  const kb = figEl.querySelector('.tn-knob').getBoundingClientRect(), kbox = figEl.getBoundingClientRect(), kk = kbox.width / VW;
  const kc = [(kb.left + kb.width / 2 - kbox.left) / kk, (kb.top + kb.height / 2 - kbox.top) / kk];
  ptr('pointerdown', kc[0], kc[1]);
  const [tx, ty] = pt(O0, 0, KNOB);
  ptr('pointermove', tx, ty);
  ptr('pointerup', tx, ty);
  check('在圆点上按下、拖到 0° 的方向、抬起：吸在 0°，两条直线平行', S.deg === 0 && !S.drag && txt() === '∠1 = 68° ∠2 = 68° ∠1 = ∠2 a ∥ b' && figEl.querySelectorAll('.tn-arrow').length === 2, `${S.deg} | ${txt()}`);
  ptr('pointerdown', ...pt(O0, 0, KNOB));
  ptr('pointermove', ...pt(O0, 22, KNOB));
  ptr('pointerup', ...pt(O0, 22, KNOB));
  check('再拖到 22°：∠1 = 46°，不平行', Math.abs(S.deg - 22) < 0.6 && txt().startsWith('∠1 = 46° ∠2 = 68°') && !figEl.querySelector('.tn-arrow'), `${S.deg} | ${txt()}`);
  // 指针在 a 朝左的那一头，a 朝右的那一头在对面
  ptr('pointerdown', ...pt(O0, 202, 100));
  ptr('pointermove', ...pt(O0, 156, 100));
  ptr('pointerup', ...pt(O0, 156, 100));
  check('拖 a 朝左的那一头也行：指针在 156° 的方向，a 朝右的那一头在 −24°', Math.abs(S.deg + 24) < 0.6, S.deg.toFixed(1));
  ptr('pointerdown', ...pt(O0, -24, 100)); // 按在线 a 上（现在在 −24°）
  ptr('pointermove', ...pt(O0, -60, 100));
  ptr('pointerup', ...pt(O0, -60, 100));
  check('拖不出范围：转过头了停在 −30°', S.deg === MIN, String(S.deg));
  ptr('pointermove', ...pt(O0, -50, 100));
  ptr('pointerup', ...pt(O0, -50, 100));
  check('没按下就移动，a 不动', S.deg === MIN);
  ptr('pointerdown', ...pt(O0, -30, 100)); // 按在线 a 上（现在在 −30°）
  ptr('pointermove', ...pt(O0, 70, 100));
  ptr('pointerup', ...pt(O0, 70, 100));
  check('从 −30° 往另一头转过头：停在 40°', S.deg === MAX, String(S.deg));
  // a 在 40°、c 在 68°，这个方向离两条线都远
  ptr('pointerdown', ...pt(O0, 120, 80));
  ptr('pointermove', ...pt(O0, 0, 100));
  ptr('pointerup', ...pt(O0, 0, 100));
  check('按在两条线以外的地方不拖动', S.deg === MAX, String(S.deg));

  // ---------- 编号不压线 ----------
  const info = {};
  let worst = { c: 1e9 }, worstK = { d: 1e9 }, worstPair = { d: 1e9 }, out = [];
  for (const key of ['corr', 'alt', 'co']) {
    for (const d of allDeg) {
      const li = labelInfo(d, key), knob = pt(O0, d, KNOB);
      info[key + d] = li;
      if (Math.min(li.c1, li.c2) < worst.c) worst = { c: Math.min(li.c1, li.c2), at: `${key}:${d}` };
      if (dist(li.l1, knob) < worstK.d) worstK = { d: dist(li.l1, knob), at: `${key}:${d}` };
      if (dist(li.l1, li.l2) < worstPair.d) worstPair = { d: dist(li.l1, li.l2), at: `${key}:${d}` };
      const la = pt(O0, d, LEN_B + 17);
      if (![li.l1, li.l2, la, knob].every((p) => inView(p, 9))) out.push(`${key}:${d}`);
    }
  }
  check('从 −30° 到 40° 每一度、三对角：两个编号离自己两条边都有空', worst.c >= GAP - 0.01, `最小 ${worst.c.toFixed(1)}（${worst.at}），要 ${GAP}`);
  check('每一度：∠1 的编号不压圆点', worstK.d >= KR + 9, `最小 ${worstK.d.toFixed(1)}（${worstK.at}），要 ${KR + 9}`);
  check('每一度：两个编号不相撞', worstPair.d >= 18, `最小 ${worstPair.d.toFixed(1)}（${worstPair.at}）`);
  check('每一度：两个编号、a 的名字、圆点都在画面里', out.length === 0, out.slice(0, 6).join(' '));
  check('线 b、c 的名字在画面里', inView([478, P0[1]], 6) && inView(pt(O0, GAMMA, 118 + 15), 6));

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素） ----------
  set(24, 'corr', 'show');
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const sideW = document.querySelector('.tn-side').getBoundingClientRect().width;
    const btnW = Math.max(...[...pairEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().width));
    const hgt = Math.max(...[...pairEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：读数和侧栏不横向溢出，三个按钮的名字不折行', ok && sideW > 200 && btnW > 60 && hgt < 50, `${document.querySelector('.tn-stage').clientWidth} 侧栏 ${sideW.toFixed(0)} 按钮 ${btnW.toFixed(0)}×${hgt.toFixed(0)}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  set(24, 'corr', 'show');
  return { checks };
});
