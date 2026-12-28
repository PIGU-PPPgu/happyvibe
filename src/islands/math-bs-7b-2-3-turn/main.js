// 转一转：北师大版七年级下册第二章第 3 节「动手」里的小件。直线 a 不动，拖动截线 c 上的圆点，c 绕它和 b 的交点转；
// 按一下把 b 转歪。换着看同位角、内错角、同旁内角：a∥b 时同位角相等、内错角相等、同旁内角互补；b 转歪以后三条都不成立。
// 八个角的编号和教材图 2-28 一样：上交点 1 左上、2 右上、3 左下、4 右下；下交点 5 左上、6 右上、7 左下、8 右下。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演转动的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 500, VH = 340; // 画面的大小
const YA = 96; // 直线 a 的高度
const P0 = [320, 256]; // 直线 b 和截线 c 的交点
const GAPY = 160; // a、b 平行时隔着的高度，也就是 a 的高度到 P0 的高度
const TILT = -12; // b 转歪以后的方向（度）
const MIN = 104, MAX = 140, HOME = 132; // 截线 c 的方向（度，从 b 的交点朝 a 的交点）；132° 时小角是 48°，和课本的图一样
const LEN_C = 46; // 截线伸出两个交点以外的长
const ARC = 34; // 弧的半径
const LAB = 12; // 编号离弧至少这么远
const GAP = 11; // 编号离两条边至少这么远
const KR = 9; // 圆点的半径
const DUR = 420;
const S = { deg: HOME, pair: 'corr', mode: 'show', tilt: false, raf: 0, drag: false };
const figEl = $('#fig'), legendEl = $('#legend'), lineEl = $('#line'), pairEl = $('#pair'), modeEl = $('#mode'), presetsEl = $('#presets'), tiltEl = $('#tilt');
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

const t2 = () => (S.tilt ? TILT : 0); // 直线 b 的方向
const isPar = () => Math.abs(norm180(t2())) < 1e-9;
/** 上交点：a 和 c 相交。c 从 P0 朝着 deg 走，走到 a 的高度 */
const O0 = (deg = S.deg) => {
  const L = GAPY / Math.sin(deg * RAD);
  return [P0[0] + L * Math.cos(deg * RAD), P0[1] - GAPY];
};
// 八个角：k 是编号，rays 给两条边的方向（deg 是截线的方向，t 是 b 的方向），at 是 0 在上交点、1 在下交点
const RAY = {
  1: (deg, t) => [180, deg],
  2: (deg, t) => [0, deg],
  3: (deg, t) => [180, deg + 180],
  4: (deg, t) => [0, deg + 180],
  5: (deg, t) => [t + 180, deg],
  6: (deg, t) => [t, deg],
  7: (deg, t) => [t + 180, deg + 180],
  8: (deg, t) => [t, deg + 180],
};
const AT = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 1, 7: 1, 8: 1 };
/** 一个角的度数（整数） */
const measure = (k, deg = S.deg, t = t2()) => Math.round(between(...RAY[k](deg, t)));
// 三类角，每类看两对（一个小角、一个大角）。ok：按整数度数，这一对角满不满足 a∥b 时的性质
const PAIRS = {
  corr: { name: '同位角', pairs: [[1, 5], [2, 6]], ok: (x, y) => x === y },
  alt: { name: '内错角', pairs: [[3, 6], [4, 5]], ok: (x, y) => x === y },
  co: { name: '同旁内角', pairs: [[3, 5], [4, 6]], ok: (x, y) => x + y === 180 },
};
/** 这一类角的两对都满足性质 */
const holds = (key, deg = S.deg, t = t2()) => PAIRS[key].pairs.every(([m, k]) => PAIRS[key].ok(measure(m, deg, t), measure(k, deg, t)));
/** 编号写在角平分线上：角很窄时写远一点，离两条边才有空 */
const labelR = (rays) => Math.max(ARC + LAB, GAP / Math.sin((between(...rays) / 2) * RAD));
/** 编号 k 的位置 */
const labelPos = (k, deg = S.deg, t = t2()) => {
  const rays = RAY[k](deg, t);
  return pt(AT[k] ? P0 : O0(deg), mid(...rays), labelR(rays));
};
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
const line = (cls, a, b) => `<line class="${cls}" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`;
const text = (cls, p, s) => `<text class="${cls}" x="${n(p[0])}" y="${n(p[1] + 5)}" text-anchor="middle">${s}</text>`;

// ---------- 画面 ----------
function render() {
  const deg = S.deg, key = S.pair, p = PAIRS[key], t = t2(), par = isPar(), show = S.mode === 'show';
  const O = O0(deg), hl = new Set(p.pairs.flat());
  const parCls = par && show ? ' is-par' : '';
  let h = line('tn-a' + parCls, [40, YA], [462, YA]);
  h += line('tn-b' + parCls, pt(P0, t + 180, 280), pt(P0, t, 142));
  h += line('tn-c', pt(P0, deg + 180, LEN_C), pt(O, deg, LEN_C));
  if (par && show) {
    h += arrow([396, YA], 0);
    h += arrow(pt(P0, t, 76), t);
  }
  for (const k of hl) {
    const rays = RAY[k](deg, t);
    h += sector(AT[k] ? P0 : O, rays[0], rays[1], ARC, 'tn-arc ' + (AT[k] ? 'tn-cb' : 'tn-ca'));
  }
  for (let k = 1; k <= 8; k++) h += text('tn-num ' + (hl.has(k) ? (AT[k] ? 'tn-cb' : 'tn-ca') : 'tn-mute'), labelPos(k), k);
  h += text('tn-lab', [480, YA], 'a');
  h += text('tn-lab', pt(P0, t, 160), 'b');
  h += text('tn-lab', pt(O, deg, 60), 'c');
  h += `<circle class="tn-knob" cx="${n((O[0] + P0[0]) / 2)}" cy="${n((O[1] + P0[1]) / 2)}" r="${KR}"/>`;
  figEl.innerHTML = h;

  // 读数：先猜时不写度数，也不写结论
  const chip = (k, cls) => `<span class="tn-chip ${cls}">∠${k}</span>`;
  const val = (v) => (show ? ` = <b>${v}°</b>` : '');
  // 行里、行和行之间都留一个空格：flex 和 grid 不显示只含空白的文本，读出来和复制出来却有间隔
  const row = (parts, cls = '') => `<div class="tn-row${cls}">${parts.map((s) => ` <span>${s}</span>`).join('')}</div>`;
  const cls = (k) => (AT[k] ? 'tn-cb' : 'tn-ca');
  const rows = p.pairs.map(([m, k]) => {
    const x = measure(m), y = measure(k);
    if (key === 'co') {
      const sum = show ? ` = <b>${x + y}°</b>` : '';
      const rel = show ? `<span class="tn-verdict${p.ok(x, y) ? ' tn-ok' : ' tn-no'}">${x + y === 180 ? '互补' : '不互补'}</span>` : '';
      return row([`${chip(m, cls(m))} + ${chip(k, cls(k))}${sum}`, rel]);
    }
    const rel = show ? `<span class="tn-verdict${p.ok(x, y) ? ' tn-ok' : ' tn-no'}">${x === y ? `∠${m} = ∠${k}` : `∠${m} ≠ ∠${k}`}</span>` : '';
    return row([`${chip(m, cls(m))}${val(x)}`, `${chip(k, cls(k))}${val(y)}`, rel]);
  });
  if (show) {
    const ok = holds(key);
    const word = key === 'co' ? '互补' : '相等';
    const verdict = par ? rs(`∵ a ∥ b，∴ ${p.name}${word}`) : `a 与 b 不平行，${p.name}${key === 'co' ? '不互补' : '不相等'}`;
    rows.push(row([`<span class="tn-verdict${ok ? ' tn-ok' : ' tn-no'}">${verdict}</span>`], ' tn-last'));
  }
  legendEl.innerHTML = rows.join(' ');
  lineEl.innerHTML = rs(lineText()); // 自带的文字，没有学生的输入
  pairEl.querySelectorAll('[data-pair]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.pair === S.pair)));
  modeEl.querySelectorAll('[data-mode]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === S.mode)));
  presetsEl.querySelectorAll('[data-deg]').forEach((btn) => btn.setAttribute('aria-pressed', String(!S.tilt && Number(btn.dataset.deg) === Math.round(deg))));
  tiltEl.setAttribute('aria-pressed', String(S.tilt));
  tiltEl.querySelector('span').textContent = S.tilt ? '把 b 转正' : '把 b 转歪';
}
function lineText() {
  const p = PAIRS[S.pair], name = p.name, [[m, k], [m2, k2]] = p.pairs;
  if (S.mode === 'hide') return '先看图判断：a 与 b 平行时，每一类角有什么关系？想好了再按「显示度数」对一对。';
  // 平行的时候把性质写成推理的一行：∵ 已知（平行、这一对角是哪一类），∴ 结论（括号里是理由）
  if (isPar()) return `∵ a ∥ b（已知），∠${m} 和 ∠${k}、∠${m2} 和 ∠${k2} 是直线 a、b 被直线 c 所截得到的${name}，∴ ${name === '同旁内角' ? `∠${m} + ∠${k} = 180°，∠${m2} + ∠${k2} = 180°` : `∠${m} = ∠${k}，∠${m2} = ∠${k2}`}（两直线平行，${name}${name === '同旁内角' ? '互补' : '相等'}）。`;
  const x = measure(m), y = measure(k);
  const nums = name === '同旁内角' ? `∠${m} + ∠${k} = ${x + y}°，不是 180°，${name}不互补` : `∠${m} = ${x}°，∠${k} = ${y}°，${name}不相等`;
  return `b 转歪了，a 与 b 不平行。${nums}：没有平行，就没有这条性质。`;
}

// ---------- 拖动 ----------
/** 指针相对 b 的交点的方向对应截线转到了多少度 */
function degFrom(ev) {
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  const dx = (ev.clientX - box.left) / k - P0[0], dy = P0[1] - (ev.clientY - box.top) / k;
  let d = Math.abs(norm180((Math.atan2(dy, dx) / RAD)));
  d = clamp(d, MIN, MAX);
  return Math.abs(d - HOME) < 1.5 ? HOME : d; // 快到课本那个位置时吸住，48° 看得清
}
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.tn-knob, .tn-c')) return;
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
  if (!btn) return;
  S.tilt = false; // 按位置的时候 b 先转正
  turnTo(Number(btn.dataset.deg));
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
tiltEl.addEventListener('click', () => {
  S.tilt = !S.tilt;
  render();
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：deg 是截线的方向，pair 是 corr/alt/co，mode=hide 是先猜，tilt=1 是 b 转歪
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, PAIRS, RAY, AT, O0, P0, VW, VH, KR, MIN, MAX, HOME, ARC, GAP, pt, mid, between, measure, labelPos, holds, isPar, render, turnTo, degFrom };
  if (Q.has('pv')) {
    const dv = Number(Q.get('deg'));
    S.deg = clamp(Q.has('deg') && !Number.isNaN(dv) ? dv : HOME, MIN, MAX);
    S.pair = PAIRS[Q.get('pair')] ? Q.get('pair') : 'corr';
    S.mode = Q.get('mode') === 'hide' ? 'hide' : 'show';
    S.tilt = Q.get('tilt') === '1';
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
  const set = (deg, pair = S.pair, mode = S.mode, tilt = S.tilt) => {
    cancelAnimationFrame(S.raf);
    S.deg = deg;
    S.pair = pair;
    S.mode = mode;
    S.tilt = tilt;
    S.drag = false;
    render();
  };
  const clickPair = (k) => press(pairEl.querySelector(`[data-pair="${k}"]`));
  const clickMode = (m) => press(modeEl.querySelector(`[data-mode="${m}"]`));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1 && legendEl.scrollWidth <= legendEl.clientWidth + 1;
  /** 不经过 render 用的公式：从画面里三条线段的端点读出两个交点，按边的方向算八个角 */
  function fromSvg() {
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
      return Math.round((Math.acos((u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w))) * 180) / Math.PI);
    };
    // 画面 y 向下：y 小的那一头是「上」。a、b 的一头按 x 分左右
    const top = (s) => (s[1] < s[3] ? at(s, 0) : at(s, 1));
    const bottom = (s) => (s[1] < s[3] ? at(s, 1) : at(s, 0));
    const right = (s) => (s[0] < s[2] ? at(s, 1) : at(s, 0));
    const left = (s) => (s[0] < s[2] ? at(s, 0) : at(s, 1));
    const O = meet(a, c), P = meet(b, c);
    return [ang(O, left(a), top(c)), ang(O, right(a), top(c)), ang(O, left(a), bottom(c)), ang(O, right(a), bottom(c)), ang(P, left(b), top(c)), ang(P, right(b), top(c)), ang(P, left(b), bottom(c)), ang(P, right(b), bottom(c))];
  }
  /** 八个编号：各自离自己两条边的距离（像素） */
  function labelInfo(deg, tilt) {
    const t = tilt ? TILT : 0;
    return Array.from({ length: 8 }, (_, i) => {
      const k = i + 1, c = AT[k] ? P0 : O0(deg), l = labelPos(k, deg, t), rays = RAY[k](deg, t), R = dist(c, l);
      const th = Math.atan2(c[1] - l[1], l[0] - c[0]) / RAD; // 编号的方向，y 向上，和边的方向同一个说法
      const clear = Math.min(Math.abs(R * Math.sin(((th - rays[0]) * Math.PI) / 180)), Math.abs(R * Math.sin(((th - rays[1]) * Math.PI) / 180)));
      return { l, clear };
    });
  }
  const allDeg = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
  const inView = (p, m = 12) => p[0] > m && p[0] < VW - m && p[1] > m && p[1] < VH - m;
  const knobAt = (deg) => {
    const O = O0(deg);
    return [(O[0] + P0[0]) / 2, (O[1] + P0[1]) / 2];
  };

  // ---------- 起手 ----------
  // 计时只能用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度算成负数，转不动。
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法（打包会改变量名，不能按名字找）
  const src = turnTo.toString();
  check('转动的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  set(HOME, 'corr', 'show', false);
  check('一打开：截线像课本那样，看同位角，∠1 = ∠5 = 48°，∠2 = ∠6 = 132°，a ∥ b', txt() === '∠1 = 48° ∠5 = 48° ∠1 = ∠5 ∠2 = 132° ∠6 = 132° ∠2 = ∠6 ∵ a ∥ b，∴ 同位角相等' && nums() === '12345678' && figEl.querySelectorAll('.tn-arrow').length === 2 && figEl.querySelectorAll('.is-par').length === 2 && lineEl.textContent === '∵ a ∥ b（已知），∠1 和 ∠5、∠2 和 ∠6 是直线 a、b 被直线 c 所截得到的同位角，∴ ∠1 = ∠5，∠2 = ∠6（两直线平行，同位角相等）。' && presetsEl.querySelector(`[data-deg="132"]`).getAttribute('aria-pressed') === 'true', txt() + ' | ' + lineEl.textContent);
  check('画面里三条线、四段弧、八个编号、线的名字 a、b、c 和圆点', ['tn-a', 'tn-b', 'tn-c'].every((c) => figEl.querySelectorAll('.' + c).length === 1) && figEl.querySelectorAll('.tn-arc').length === 4 && [...figEl.querySelectorAll('.tn-lab')].map((t) => t.textContent).join('') === 'abc' && figEl.querySelectorAll('.tn-num.tn-mute').length === 4 && !!figEl.querySelector('.tn-knob'), [...figEl.querySelectorAll('.tn-lab')].map((t) => t.textContent).join(''));
  const eight = fromSvg();
  check('从画面里量出来：48°、132°、132°、48°、48°、132°、132°、48°', eight.join() === '48,132,132,48,48,132,132,48', eight.join());

  // ---------- 按度数 ----------
  preset(112);
  check('按「竖一点」：小角 68°、大角 112°，平行', S.deg === 112 && txt() === '∠1 = 68° ∠5 = 68° ∠1 = ∠5 ∠2 = 112° ∠6 = 112° ∠2 = ∠6 ∵ a ∥ b，∴ 同位角相等' && presetsEl.querySelector('[data-deg="112"]').getAttribute('aria-pressed') === 'true', txt());
  preset(140);
  check('按「斜一点」：小角 40°、大角 140°', S.deg === 140 && txt().startsWith('∠1 = 40° ∠5 = 40° ∠1 = ∠5 ∠2 = 140° ∠6 = 140°'), txt());

  // ---------- 三类角换着看 ----------
  set(HOME, 'alt', 'show', false);
  check('换到内错角：∠3 = ∠6 = 132°，∠4 = ∠5 = 48°，涂色的是 3、4、5、6', txt() === '∠3 = 132° ∠6 = 132° ∠3 = ∠6 ∠4 = 48° ∠5 = 48° ∠4 = ∠5 ∵ a ∥ b，∴ 内错角相等' && [...figEl.querySelectorAll('.tn-num:not(.tn-mute)')].map((t) => t.textContent).join('') === '3456' && lineEl.textContent.includes('∴ ∠3 = ∠6，∠4 = ∠5（两直线平行，内错角相等）'), txt());
  set(HOME, 'co', 'show', false);
  check('换到同旁内角：∠3 + ∠5 = 180°，∠4 + ∠6 = 180°，互补', txt() === '∠3 + ∠5 = 180° 互补 ∠4 + ∠6 = 180° 互补 ∵ a ∥ b，∴ 同旁内角互补' && [...figEl.querySelectorAll('.tn-num:not(.tn-mute)')].map((t) => t.textContent).join('') === '3456' && lineEl.textContent.includes('∴ ∠3 + ∠5 = 180°，∠4 + ∠6 = 180°（两直线平行，同旁内角互补）'), txt());
  // 从 104° 到 140° 每一度、b 正着和歪着、三类角：读数和从画面里量出来的一样，性质只在平行的时候成立
  let bad = [];
  for (const tilt of [false, true]) {
    for (const key of ['corr', 'alt', 'co']) {
      for (const d of allDeg) {
        set(d, key, 'show', tilt);
        const want = fromSvg(), got = Array.from({ length: 8 }, (_, i) => measure(i + 1));
        const p = PAIRS[key], ok = holds(key), par = isPar();
        if (want.join() !== got.join()) bad.push(`${key}:${d}${tilt ? '歪' : ''}:读${got}/量${want}`);
        if (ok !== !tilt || par !== !tilt || !!figEl.querySelector('.tn-arrow') !== !tilt) bad.push(`${key}:${d}${tilt ? '歪' : ''}:性质${ok}/${par}`);
        const t = txt();
        // 每一行先写这一对角的度数，再写它们的关系
        const rowsOf = p.pairs.map(([m, k]) => {
          const x = measure(m), y = measure(k);
          return key === 'co' ? [`∠${m} + ∠${k} = ${x + y}°`, x + y === 180 ? '互补' : '不互补'] : [`∠${m} = ${x}° ∠${k} = ${y}°`, x === y ? `∠${m} = ∠${k}` : `∠${m} ≠ ∠${k}`];
        });
        const head = rowsOf.map(([a, b]) => `${a} ${b}`).join(' ');
        if (!t.startsWith(head)) bad.push(`${key}:${d}${tilt ? '歪' : ''}:字`);
        if (!t.includes(tilt ? '不平行' : '∴')) bad.push(`${key}:${d}${tilt ? '歪' : ''}:结论`);
      }
    }
  }
  check('从 104° 到 140° 每一度、b 正着和歪着、三类角：八个读数和从画面里量出来的一样，性质和平行记号只在 a∥b 时出现', bad.length === 0, bad.slice(0, 6).join(' '));

  // ---------- 把 b 转歪 ----------
  set(HOME, 'corr', 'show', false);
  press(tiltEl);
  check('按「把 b 转歪」：∠1 = 48°，∠5 = 36°，∠2 = 132°，∠6 = 144°，不平行，记号收起，按钮改成「把 b 转正」', S.tilt && txt() === '∠1 = 48° ∠5 = 36° ∠1 ≠ ∠5 ∠2 = 132° ∠6 = 144° ∠2 ≠ ∠6 a 与 b 不平行，同位角不相等' && !figEl.querySelector('.tn-arrow') && !figEl.querySelector('.is-par') && tiltEl.textContent === '把 b 转正' && tiltEl.getAttribute('aria-pressed') === 'true' && lineEl.textContent === 'b 转歪了，a 与 b 不平行。∠1 = 48°，∠5 = 36°，同位角不相等：没有平行，就没有这条性质。' && !presetsEl.querySelector('[aria-pressed="true"]'), txt() + ' | ' + lineEl.textContent);
  clickPair('co');
  check('b 歪着看同旁内角：∠3 + ∠5 = 168°，∠4 + ∠6 = 192°，都不互补', txt() === '∠3 + ∠5 = 168° 不互补 ∠4 + ∠6 = 192° 不互补 a 与 b 不平行，同旁内角不互补' && lineEl.textContent.startsWith('b 转歪了，a 与 b 不平行。∠3 + ∠5 = 168°，不是 180°'), txt());
  clickPair('alt');
  check('b 歪着看内错角：∠3 = 132°，∠6 = 144°；∠4 = 48°，∠5 = 36°', txt() === '∠3 = 132° ∠6 = 144° ∠3 ≠ ∠6 ∠4 = 48° ∠5 = 36° ∠4 ≠ ∠5 a 与 b 不平行，内错角不相等', txt());
  press(tiltEl);
  check('按「把 b 转正」：三条都成立', !S.tilt && txt() === '∠3 = 132° ∠6 = 132° ∠3 = ∠6 ∠4 = 48° ∠5 = 48° ∠4 = ∠5 ∵ a ∥ b，∴ 内错角相等' && figEl.querySelectorAll('.tn-arrow').length === 2, txt());
  set(112, 'corr', 'show', true);
  preset(140);
  check('b 歪着的时候按位置：b 先转正，截线再转过去', !S.tilt && S.deg === 140, `${S.deg} 歪 ${S.tilt}`);

  // ---------- 真实指针点按钮 ----------
  set(HOME, 'corr', 'show', false);
  clickPair('co');
  check('点「同旁内角」：换成这一类', S.pair === 'co' && txt().startsWith('∠3 + ∠5 = 180°'), txt());
  clickPair('co');
  check('再点一下「同旁内角」：不变', S.pair === 'co');

  // ---------- 先猜 ----------
  clickMode('hide');
  check('先猜：读数里只有编号，没有度数、没有结论，平行记号也不亮', S.mode === 'hide' && txt() === '∠3 + ∠5 ∠4 + ∠6' && lineEl.textContent.startsWith('先看图判断') && modeEl.querySelector('[data-mode="hide"]').getAttribute('aria-pressed') === 'true', txt());
  clickMode('show');
  check('再显示：度数、结论和平行记号都回来', txt() === '∠3 + ∠5 = 180° 互补 ∠4 + ∠6 = 180° 互补 ∵ a ∥ b，∴ 同旁内角互补' && figEl.querySelectorAll('.tn-arrow').length === 2, txt());

  // ---------- 真实指针拖 ----------
  set(HOME, 'corr', 'show', false);
  const kc = knobAt(HOME);
  ptr('pointerdown', kc[0], kc[1]);
  ptr('pointermove', ...knobAt(112));
  ptr('pointerup', ...knobAt(112));
  check('在圆点上按下、拖到 112° 的方向、抬起：∠1 = ∠5 = 68°，平行', Math.abs(S.deg - 112) < 0.6 && !S.drag && txt().startsWith('∠1 = 68° ∠5 = 68° ∠1 = ∠5') && figEl.querySelectorAll('.tn-arrow').length === 2, `${S.deg} | ${txt()}`);
  ptr('pointerdown', ...knobAt(112));
  ptr('pointermove', ...knobAt(HOME + 1));
  ptr('pointerup', ...knobAt(HOME + 1));
  check('再拖回课本那个位置旁边：吸在 132°', S.deg === HOME, S.deg.toFixed(1));
  // 指针相对交点的方向（度，y 向上）：30° 在范围外，夹到 104°；160° 夹到 140°；131° 吸到 132°
  const at = (deg, r = 120) => pt(P0, deg, r);
  const box0 = figEl.getBoundingClientRect(), k0 = box0.width / VW;
  const dirOf = (p) => degFrom({ clientX: box0.left + p[0] * k0, clientY: box0.top + p[1] * k0 });
  check('指针换算成截线的方向：范围外的夹到两头，课本那个位置旁边吸住', dirOf(at(30)) === MIN && dirOf(at(160)) === MAX && dirOf(at(131)) === HOME && dirOf(at(120)) === 120 && dirOf(at(139)) === 139, [30, 160, 131, 120, 139].map((d) => dirOf(at(d))).join(','));
  ptr('pointerdown', ...knobAt(HOME)); // 圆点现在在课本那个位置
  ptr('pointermove', ...at(30)); // 拖到交点右上方，离范围的这一头远
  ptr('pointerup', ...at(30));
  check('按在圆点上往右上方拖过了头：停在 104°', !S.drag && S.deg === MIN, String(S.deg));
  ptr('pointerdown', ...knobAt(MIN));
  ptr('pointermove', ...at(160)); // 往另一头拖过了头
  ptr('pointerup', ...at(160));
  check('往另一头拖过了头：停在 140°', S.deg === MAX, String(S.deg));
  ptr('pointermove', ...knobAt(112));
  ptr('pointerup', ...knobAt(112));
  check('没按下就移动，截线不动', S.deg === MAX);
  ptr('pointerdown', ...pt(O0(MAX), 0, 60)); // 按在直线 a 上
  ptr('pointermove', ...knobAt(HOME));
  ptr('pointerup', ...knobAt(HOME));
  check('按在直线 a 上不拖动', S.deg === MAX, String(S.deg));
  ptr('pointerdown', ...pt(O0(MAX), MAX + 90, 150)); // 按在空白处
  ptr('pointermove', ...knobAt(HOME));
  ptr('pointerup', ...knobAt(HOME));
  check('按在空白处不拖动', S.deg === MAX, String(S.deg));
  set(HOME, 'corr', 'show', true);
  const kcT = knobAt(HOME);
  ptr('pointerdown', kcT[0], kcT[1]);
  ptr('pointermove', ...knobAt(112));
  ptr('pointerup', ...knobAt(112));
  check('b 歪着的时候圆点也拖得动：拖到 112°', !S.drag && S.deg === 112 && S.tilt && txt().startsWith('∠1 = 68° ∠5 = 56°'), `${S.deg} | ${txt()}`);
  set(HOME, 'corr', 'show', false);
  // 按在截线伸出上交点的那一头上也拖得动
  ptr('pointerdown', ...pt(O0(HOME), HOME, 30));
  ptr('pointermove', ...knobAt(112));
  ptr('pointerup', ...knobAt(112));
  check('按在截线上（不是圆点）也拖得动', S.deg === 112, S.deg.toFixed(1));

  // ---------- 编号不压线 ----------
  let worst = { c: 1e9 }, worstK = { d: 1e9 }, worstPair = { d: 1e9 }, out = [];
  for (const tilt of [false, true]) {
    for (const d of allDeg) {
      const li = labelInfo(d, tilt), knob = knobAt(d), t = tilt ? TILT : 0;
      if (Math.min(...li.map((x) => x.clear)) < worst.c) worst = { c: Math.min(...li.map((x) => x.clear)), at: `${d}${tilt ? '歪' : ''}` };
      for (let i = 0; i < 8; i++) {
        if (dist(li[i].l, knob) < worstK.d) worstK = { d: dist(li[i].l, knob), at: `${i + 1}:${d}${tilt ? '歪' : ''}` };
        for (let j = i + 1; j < 8; j++) if (dist(li[i].l, li[j].l) < worstPair.d) worstPair = { d: dist(li[i].l, li[j].l), at: `${i + 1}${j + 1}:${d}${tilt ? '歪' : ''}` };
      }
      const O = O0(d);
      const lab = [
        [480, YA],
        pt(P0, t, 160),
        pt(O, d, 60),
      ];
      if (![...li.map((x) => x.l), ...lab, knob].every((p) => inView(p, 9))) out.push(`${d}${tilt ? '歪' : ''}`);
    }
  }
  check('从 104° 到 140° 每一度、b 正着和歪着：八个编号离自己两条边都有空', worst.c >= GAP - 0.01, `最小 ${worst.c.toFixed(1)}（${worst.at}），要 ${GAP}`);
  check('每一度：编号不压圆点', worstK.d >= KR + 9, `最小 ${worstK.d.toFixed(1)}（${worstK.at}），要 ${KR + 9}`);
  check('每一度：八个编号两两不相撞', worstPair.d >= 22, `最小 ${worstPair.d.toFixed(1)}（${worstPair.at}）`);
  check('每一度：八个编号、三条线的名字、圆点都在画面里', out.length === 0, out.slice(0, 6).join(' '));

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素） ----------
  set(HOME, 'corr', 'show', false);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const sideW = document.querySelector('.tn-side').getBoundingClientRect().width;
    const btnW = Math.max(...[...pairEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().width));
    const hgt = Math.max(...[...pairEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
    const preH = Math.max(...[...presetsEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
    const sideH = document.querySelector('.tn-side').scrollHeight, stageH = document.querySelector('.tn-stage').clientHeight;
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：读数和侧栏不横向溢出，按钮的名字不折行，侧栏比台面矮', ok && sideW > 200 && btnW > 60 && hgt < 50 && preH < 60 && sideH <= stageH + 1, `${document.querySelector('.tn-stage').clientWidth} 侧栏 ${sideW.toFixed(0)} 按钮 ${btnW.toFixed(0)}×${hgt.toFixed(0)} 位置 ${preH.toFixed(0)} 侧栏高 ${sideH} 台面高 ${stageH}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  set(HOME, 'corr', 'show', false);
  return { checks };
});
