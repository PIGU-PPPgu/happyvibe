// 转一转：北师大版七年级下册第二章第 1 节「动手」里的小件。直线 a 不动，直线 b 绕交点 O 转。
// 四个角里，∠1 和 ∠3、∠2 和 ∠4 是对顶角，总相等；相邻的两个角拼成平角，互为补角。
// 有一个角是 90° 时两条直线垂直，四个角都是直角。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演转动的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 420, VH = 340; // 画面的大小
const A0 = -18; // 直线 a 的方向（度）
const OX = 210, OY = 170; // 交点 O 在画面里的位置
const LEN = 140; // 两条直线从交点到线头的长度
const KNOB = 118; // 圆点离交点的距离，放在线的前端：窄角的编号在 98 到 126 之间会扫过这里，范围收到 14° 就扫不到
const KR = 9; // 圆点的半径
const ARC = 32, ARC2 = 40; // 弧的半径：∠1、∠3 用 ARC，∠2、∠4 用 ARC2，错开才看得出是四段
const OLAB = 19; // 点 O 的名字离交点的距离，写在最宽的那个角里、弧的里面
const GAP = 11; // 角的编号离两边的线至少这么远
const MIN = 14, MAX = 166; // b 能转到的范围（度）：再转过去，窄角的编号就要压到圆点或线头
const DUR = 420;
const S = { deg: 60, mode: 'show', raf: 0, drag: false };
const figEl = $('#fig'), legendEl = $('#legend'), lineEl = $('#line'), modeEl = $('#mode'), presetsEl = $('#presets');
const mainEl = $('main');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n = (v) => Math.round(v * 100) / 100;
/** 方向 ang（度，逆时针是正的）、离交点 len 的那一点在画面里的位置 */
const P = (ang, len = LEN) => [OX + Math.cos(ang * RAD) * len, OY - Math.sin(ang * RAD) * len];
const norm180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;
/** 四个角：从哪条射线逆时针转到哪条射线，都小于 180°。∠1、∠3 是 deg，∠2、∠4 是 180° − deg */
function sectors(deg) {
  const b0 = A0 + deg;
  return [
    { k: 1, from: A0, to: b0, v: deg, r: ARC },
    { k: 2, from: b0, to: A0 + 180, v: 180 - deg, r: ARC2 },
    { k: 3, from: A0 + 180, to: b0 + 180, v: deg, r: ARC },
    { k: 4, from: b0 + 180, to: A0 + 360, v: 180 - deg, r: ARC2 },
  ];
}
/** 一段弧上的点：从 from 转到 to，半径 r */
const arcPts = (from, to, r, steps = 24) => Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return P(a, r); });
const poly = (pts, cls) => `<polyline class="${cls}" points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(' ')}"/>`;
/** 角的编号写在角平分线上：角很窄时写远一点，离两边的线才有空 */
const labelR = (from, to, r) => Math.max(r + 14, GAP / Math.sin(((to - from) / 2) * RAD));
/** 点 O 的名字写在最宽的那个角的平分线上（离两条线最远）。正好 90° 时直角标记画在 ∠1 里，名字放到对着的 ∠3 里 */
function oDir(deg) {
  const s = sectors(deg)[Math.round(deg) === 90 ? 2 : deg >= 90 ? 0 : 1];
  return (s.from + s.to) / 2;
}
/** 直角标记：顶点 O，两边朝着 from、to */
function rightMark(from, to) {
  const u = [Math.cos(from * RAD), -Math.sin(from * RAD)], v = [Math.cos(to * RAD), -Math.sin(to * RAD)], s = 12;
  const q = [
    [OX + u[0] * s, OY + u[1] * s],
    [OX + (u[0] + v[0]) * s, OY + (u[1] + v[1]) * s],
    [OX + v[0] * s, OY + v[1] * s],
  ];
  return poly(q, 'tn-right');
}

// ---------- 画面 ----------
function render() {
  const deg = S.deg, t = Math.round(deg), perp = t === 90;
  const b0 = A0 + deg;
  const a1 = P(A0 + 180), a2 = P(A0), b1 = P(b0 + 180), b2 = P(b0);
  const knob = P(b0, KNOB);
  let h = `<line class="tn-a" x1="${n(a1[0])}" y1="${n(a1[1])}" x2="${n(a2[0])}" y2="${n(a2[1])}"/>`;
  h += `<line class="tn-b${perp ? ' is-perp' : ''}" x1="${n(b1[0])}" y1="${n(b1[1])}" x2="${n(b2[0])}" y2="${n(b2[1])}"/>`;
  sectors(deg).forEach((s, i) => {
    if (perp) {
      if (i === 0) h += rightMark(s.from, s.to);
    } else h += poly(arcPts(s.from, s.to, s.r), `tn-arc tn-c${s.k % 2 ? 'a' : 'b'}`);
    const c = P((s.from + s.to) / 2, labelR(s.from, s.to, s.r));
    h += `<text class="tn-num tn-c${s.k % 2 ? 'a' : 'b'}" x="${n(c[0])}" y="${n(c[1] + 5)}" text-anchor="middle">${s.k}</text>`;
  });
  const la = P(A0, LEN + 15), lb = P(b0, LEN + 15), lo = P(oDir(deg), OLAB);
  h += `<text class="tn-lab" x="${n(la[0])}" y="${n(la[1] + 5)}" text-anchor="middle">a</text>`;
  h += `<text class="tn-lab" x="${n(lb[0])}" y="${n(lb[1] + 5)}" text-anchor="middle">b</text>`;
  h += `<circle class="tn-o" cx="${OX}" cy="${OY}" r="3.2"/>`;
  h += `<text class="tn-lab" x="${n(lo[0])}" y="${n(lo[1] + 5)}" text-anchor="middle">O</text>`;
  h += `<circle class="tn-knob" cx="${n(knob[0])}" cy="${n(knob[1])}" r="${KR}"/>`;
  figEl.innerHTML = h;

  // 图例：两条关系，垂直时再加一条
  const show = S.mode === 'show';
  const chip = (k) => `<span class="tn-chip tn-c${k % 2 ? 'a' : 'b'}">∠${k}</span>`;
  const val = (k, v) => (show ? ` = <b>${v}°</b>` : '');
  // 行里、行和行之间都留一个空格：flex 和 grid 不显示只含空白的文本，读出来和复制出来却有间隔
  const row = (key, parts, cls = '') => `<div class="tn-row${cls}"><span class="tn-key">${key}</span>${parts.map((p) => ` <span>${p}</span>`).join('')}</div>`;
  const rows = [
    row('对顶角', [`${chip(1)} = ${chip(3)}${val(1, t)}`, `${chip(2)} = ${chip(4)}${val(2, 180 - t)}`]),
    row('相邻的角', [`${chip(1)} + ${chip(2)}${show ? ` = ${t}° + ${180 - t}°` : ''} = 180°`]),
  ];
  if (perp) rows.push(row('垂直', [`${show ? '四个角都是 90°，' : ''}a⊥b`], ' tn-perp'));
  legendEl.innerHTML = rows.join(' ');
  lineEl.textContent = lineText();
  modeEl.querySelectorAll('[data-mode]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === S.mode)));
  presetsEl.querySelectorAll('[data-deg]').forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.deg) === t)));
}
function lineText() {
  const t = Math.round(S.deg);
  if (S.mode === 'hide') return t === 90 ? '四个角看起来都是直角？按「显示度数」对一对。' : '先说出 ∠3、∠2、∠4 各是多少度，再按「显示度数」对一对。';
  if (t === 90) return '有一个角是 90°，两条直线互相垂直，记作 a⊥b，点 O 是垂足。这时四个角都是直角。';
  return '∠1 和 ∠3 是对顶角，相等；∠2 和 ∠4 也是。∠1 和 ∠2 拼成一个平角，合起来是 180°。拖动圆点，这两条关系一直不变。';
}

// ---------- 拖动 ----------
/** 指针在画面里的位置对应 b 转到了多少度：指针在 b 朝下的那一头时，b 朝上的那一头在对面 */
function degFrom(ev) {
  const box = figEl.getBoundingClientRect();
  const k = box.width / VW;
  const x = (ev.clientX - box.left) / k - OX, y = (ev.clientY - box.top) / k - OY;
  let d = norm180(-Math.atan2(y, x) / RAD - A0);
  if (d < 0) d += 180;
  d = clamp(d, MIN, MAX);
  return Math.abs(d - 90) < 2.5 ? 90 : d; // 快到 90° 时吸住，垂直看得清
}
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.tn-knob, .tn-b')) return;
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
modeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === S.mode) return;
  S.mode = btn.dataset.mode;
  render();
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：deg 是 b 转到的度数，mode=hide 是先猜
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, sectors, labelR, oDir, P, render, turnTo, degFrom };
  if (Q.has('pv')) {
    S.deg = clamp(Number(Q.get('deg')) || 60, MIN, MAX);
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
  const ptOn = (ang, len) => P(ang, len);
  /** 每个角的编号：位置、离两条线的距离（像素） */
  const labelAt = (s) => {
    const mid = (s.from + s.to) / 2, R = labelR(s.from, s.to, s.r);
    return { mid, p: P(mid, R), clear: Math.min(Math.abs(R * Math.sin((mid - A0) * RAD)), Math.abs(R * Math.sin((mid - A0 - degOf(s)) * RAD))) };
  };
  const degOf = (s) => norm180(s.to - A0) || 180;
  const clearance = (deg) => sectors(deg).map((s) => labelAt(s).clear);
  const allDeg = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1 && legendEl.scrollWidth <= legendEl.clientWidth + 1;

  // ---------- 起手 ----------
  // 计时只能用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度算成负数，转不动。
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法（打包会改变量名，不能按名字找）
  const src = turnTo.toString();
  check('转动的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  S.mode = 'show';
  S.deg = 60;
  render();
  check('一打开：b 转到 60°，图上有四个编号、两条线、圆点和交点', nums() === '1234' && figEl.querySelectorAll('.tn-a, .tn-b').length === 2 && !!figEl.querySelector('.tn-knob') && !!figEl.querySelector('.tn-o') && figEl.querySelectorAll('.tn-arc').length === 4, nums());
  check('60°：对顶角相等，相邻的角合起来 180°', txt() === '对顶角 ∠1 = ∠3 = 60° ∠2 = ∠4 = 120° 相邻的角 ∠1 + ∠2 = 60° + 120° = 180°', txt());
  check('四个角：∠1、∠3 是 60°，∠2、∠4 是 120°', sectors(60).map((s) => s.v).join() === '60,120,60,120');

  // ---------- 按度数 ----------
  preset(90);
  check('按 90°：两条直线垂直，画出直角标记，图例多了一行垂直', Math.round(S.deg) === 90 && !!figEl.querySelector('.tn-right') && txt().includes('四个角都是 90°，a⊥b') && txt().includes('∠1 = ∠3 = 90° ∠2 = ∠4 = 90°') && lineEl.textContent.includes('a⊥b') && presetsEl.querySelector('[data-deg="90"]').getAttribute('aria-pressed') === 'true', txt());
  preset(30);
  check('按 30°：∠1 = ∠3 = 30°，∠2 = ∠4 = 150°', Math.round(S.deg) === 30 && txt() === '对顶角 ∠1 = ∠3 = 30° ∠2 = ∠4 = 150° 相邻的角 ∠1 + ∠2 = 30° + 150° = 180°' && !figEl.querySelector('.tn-right'), txt());
  preset(45);
  check('按 45°：两个对顶角都是 45°', txt().includes('∠1 = ∠3 = 45°') && txt().includes('45° + 135° = 180°'), txt());

  // ---------- 先猜 ----------
  press(modeEl.querySelector('[data-mode="hide"]'));
  check('先猜：图例里没有度数，关系还在', S.mode === 'hide' && !txt().replace(/= 180°/g, '').match(/\d+°/) && txt() === '对顶角 ∠1 = ∠3 ∠2 = ∠4 相邻的角 ∠1 + ∠2 = 180°' && lineEl.textContent.startsWith('先说出') && modeEl.querySelector('[data-mode="hide"]').getAttribute('aria-pressed') === 'true', txt());
  press(modeEl.querySelector('[data-mode="show"]'));
  check('再显示：度数回来了', txt().includes('∠1 = ∠3 = 45°') && S.mode === 'show', txt());

  // ---------- 真实指针拖圆点 ----------
  const kb = figEl.querySelector('.tn-knob').getBoundingClientRect();
  const kbox = figEl.getBoundingClientRect(), kk = kbox.width / VW;
  const kc = [(kb.left + kb.width / 2 - kbox.left) / kk, (kb.top + kb.height / 2 - kbox.top) / kk];
  ptr('pointerdown', kc[0], kc[1]);
  const [tx, ty] = ptOn(A0 + 125, 100);
  ptr('pointermove', tx, ty);
  ptr('pointerup', tx, ty);
  check('在圆点上按下、拖到 125° 的方向、抬起：b 转到了 125°', Math.abs(S.deg - 125) < 1.2 && txt().includes('∠1 = ∠3 = 125°') && txt().includes('125° + 55° = 180°') && !S.drag, `${S.deg.toFixed(1)} | ${txt()}`);
  ptr('pointerdown', ...ptOn(A0 + 125, 100));
  ptr('pointermove', ...ptOn(A0 + 92, 100));
  ptr('pointerup', ...ptOn(A0 + 92, 100));
  check('拖到 92°：快到 90° 时吸住，两条直线垂直', S.deg === 90 && !!figEl.querySelector('.tn-right'), String(S.deg));
  // 指针在 b 朝下的那一头，b 朝上的那一头在对面
  ptr('pointerdown', ...ptOn(A0 + 270, 100));
  ptr('pointermove', ...ptOn(A0 + 240, 100));
  ptr('pointerup', ...ptOn(A0 + 240, 100));
  check('拖 b 朝下的那一头也行：指针在 240° 的方向，b 朝上的那一头在 60°', Math.abs(S.deg - 60) < 1.2, S.deg.toFixed(1));
  ptr('pointerdown', ...ptOn(A0 + 60, 60)); // 按在线 b 上（现在在 60°）
  ptr('pointermove', ...ptOn(A0 + 178, 100));
  ptr('pointerup', ...ptOn(A0 + 178, 100));
  check('拖不出范围：转过头了停在 166°', S.deg === MAX, String(S.deg));
  ptr('pointerdown', ...ptOn(A0 + MAX, 60)); // 按在线 b 上（现在在 166°）
  ptr('pointermove', ...ptOn(A0 + 183, 100));
  ptr('pointerup', ...ptOn(A0 + 183, 100));
  check('从 166° 再往前转：跳到另一头的 14°', S.deg === MIN, String(S.deg));
  // b 在 14°、a 在 −18°，这个方向离两条线都远
  ptr('pointerdown', ...ptOn(A0 + 95, 80));
  ptr('pointermove', ...ptOn(A0 + 140, 100));
  ptr('pointerup', ...ptOn(A0 + 140, 100));
  check('按在两条线以外的地方不拖动', S.deg === MIN, String(S.deg));

  // ---------- 编号不压线 ----------
  check('从 14° 到 166° 每一度：四个编号离两条线都有空', allDeg.every((d) => clearance(d).every((c) => c >= GAP - 0.01)), allDeg.map((d) => `${d}:${clearance(d).map((c) => c.toFixed(0)).join('/')}`).join(' ').slice(0, 120));
  check('从 14° 到 166° 每一度：编号都不压圆点', allDeg.every((d) => sectors(d).every((s) => dist(labelAt(s).p, P(A0 + d, KNOB)) >= KR + 11)), allDeg.map((d) => `${d}:${Math.min(...sectors(d).map((s) => dist(labelAt(s).p, P(A0 + d, KNOB)))).toFixed(0)}`).join(' ').slice(0, 120));
  check('从 14° 到 166° 每一度：编号、线的名字、圆点都在画面里', allDeg.every((d) => [...sectors(d).map((s) => labelAt(s).p), P(A0, LEN + 15), P(A0 + d, LEN + 15), P(A0 + d, KNOB)].every((p) => p[0] > 12 && p[0] < VW - 12 && p[1] > 12 && p[1] < VH - 12)));
  const oClear = (d) => Math.abs(OLAB * Math.sin((oDir(d) - A0) * RAD)) + Math.abs(OLAB * Math.sin((oDir(d) - A0 - d) * RAD));
  check('交点的名字写在最宽的角里、弧的里面，离两条线都远', [MIN, 45, 89, 90, 91, 130, MAX].every((d) => OLAB + 10 < ARC && oClear(d) >= 2 * OLAB * 0.7) && Math.abs(norm180(oDir(90) - (A0 + 45))) === 180, [MIN, 90, MAX].map((d) => oClear(d).toFixed(1)).join('/'));

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素） ----------
  S.deg = 60;
  S.mode = 'show';
  render();
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const sideW = document.querySelector('.tn-side').getBoundingClientRect().width;
    const btnW = Math.max(...[...presetsEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().width));
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：图例和侧栏不横向溢出', ok && sideW > 200 && btnW > 40, `${document.querySelector('.tn-stage').clientWidth} 侧栏 ${sideW.toFixed(0)} 按钮 ${btnW.toFixed(0)}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  render();
  return { checks };
});
