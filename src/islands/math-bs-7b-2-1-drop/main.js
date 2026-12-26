// 量一量：北师大版七年级下册第二章第 1 节「动手」里的小件。方格纸上点 P 在直线 l 外，PO⊥l，垂足是 O。
// 沿着 l 拖动点 Q，PQ 的长跟着变，PO 不变；Q 落在 O 上时 PQ 最短。PO 的长就是点 P 到 l 的距离。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Qs = new URLSearchParams(location.search);
const INSTANT = Qs.has('selftest') || Qs.has('pv'); // 自测和截图摆位时不演滑动的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VW = 500, VH = 290; // 画面的大小
const U = 30; // 方格纸一格的边长
const GX0 = -5, GX1 = 9, GY0 = -2, GY1 = 6; // 方格纸从哪到哪（格点坐标，y 向上）；右边多留两列，PQ 的读数写在斜边外侧才放得下
const M = 25; // 方格纸离画面边的空白
const QX0 = -4, QX1 = 7; // Q 能拖到的范围（格点坐标）
const PS = [[3, 3], [1, 2], [5, 4], [0, 3], [6, 2]]; // 「换一点」依次换到的点 P
const DUR = 420;
const S = { pi: 0, qx: PS[0][0] + 2, raf: 0, drag: false };
const figEl = $('#fig'), readEl = $('#read'), lineEl = $('#line');
const bq = $('#bq'), bo = $('#bo'), vq = $('#vq'), vo = $('#vo');
const mainEl = $('main');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n = (v) => Math.round(v * 100) / 100;
const X = (gx) => M + (gx - GX0) * U;
const Y = (gy) => M + (GY1 - gy) * U;
/** 长度写成文字：整数就写整数，不是整数保留一位小数 */
const len = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1));
/** 这一刻的点和线段的长（单位：格） */
function geo() {
  const [px, py] = PS[S.pi];
  return { px, py, ox: px, oy: 0, qx: S.qx, qy: 0, po: Math.abs(py), pq: Math.hypot(S.qx - px, py) };
}
/** 条最长画到多长：Q 拖到离垂足最远的那一头时 PQ 的长 */
const capOf = ({ px, py }) => Math.hypot(Math.max(px - QX0, QX1 - px), py);

// ---------- 画面 ----------
function render() {
  const g = geo(), atO = g.qx === g.ox;
  const P = [X(g.px), Y(g.py)], O = [X(g.ox), Y(g.oy)], Qp = [X(g.qx), Y(g.qy)];
  const side = atO || g.qx < g.ox ? 1 : -1; // 直角标记画在离 Q 远的那一边
  let h = '';
  for (let gx = GX0; gx <= GX1; gx++) h += `<line class="dp-g" x1="${X(gx)}" y1="${Y(GY1)}" x2="${X(gx)}" y2="${Y(GY0)}"/>`;
  for (let gy = GY0; gy <= GY1; gy++) h += `<line class="dp-g" x1="${X(GX0)}" y1="${Y(gy)}" x2="${X(GX1)}" y2="${Y(gy)}"/>`;
  h += `<line class="dp-l" x1="${X(GX0) - 4}" y1="${Y(0)}" x2="${X(GX1) + 4}" y2="${Y(0)}"/>`;
  h += `<text class="dp-lab" x="${X(GX1) - 2}" y="${Y(0) - 9}">l</text>`;
  // PQ 和 PO：Q 落在 O 上时两条重合，只画一条
  if (!atO) h += `<line class="dp-pq" x1="${n(P[0])}" y1="${n(P[1])}" x2="${n(Qp[0])}" y2="${n(Qp[1])}"/>`;
  h += `<line class="dp-po${atO ? ' is-shortest' : ''}" x1="${n(P[0])}" y1="${n(P[1])}" x2="${n(O[0])}" y2="${n(O[1])}"/>`;
  const s = 9;
  h += `<polyline class="dp-right" points="${n(O[0])},${n(O[1] - s)} ${n(O[0] + s * side)},${n(O[1] - s)} ${n(O[0] + s * side)},${n(O[1])}"/>`;
  h += `<circle class="dp-p" cx="${n(P[0])}" cy="${n(P[1])}" r="4"/>`;
  h += `<circle class="dp-o" cx="${n(O[0])}" cy="${n(O[1])}" r="3.2"/>`;
  h += `<circle class="dp-q" cx="${n(Qp[0])}" cy="${n(Qp[1])}" r="9"/>`;
  h += `<text class="dp-lab" x="${n(P[0] - 12)}" y="${n(P[1] - 9)}" text-anchor="middle">P</text>`;
  // Q 落在 O 上时只写 Q，读数里说明它在垂足上
  if (!atO) h += `<text class="dp-lab" x="${n(O[0])}" y="${n(O[1] + 21)}" text-anchor="middle">O</text>`;
  h += `<text class="dp-lab" x="${n(Qp[0])}" y="${n(Qp[1] + 21)}" text-anchor="middle">Q</text>`;
  // PO 的长写在离 Q 远的那一边
  const ls = atO || g.qx > g.ox ? -1 : 1;
  h += `<text class="dp-num dp-ok" x="${n(O[0] + 9 * ls)}" y="${n((P[1] + O[1]) / 2 + 5)}" text-anchor="${ls < 0 ? 'end' : 'start'}">PO = ${len(g.po)}</text>`;
  if (!atO) {
    // PQ 的长写在 PQ 外侧（离 O 远的那一边）的中间
    const dx = Qp[0] - P[0], dy = Qp[1] - P[1], L = Math.hypot(dx, dy);
    const m = [(P[0] + Qp[0]) / 2, (P[1] + Qp[1]) / 2];
    let nx = -dy / L, ny = dx / L;
    if (nx * (m[0] - O[0]) + ny * (m[1] - O[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    // 离线多远按字的方框算：字是横着的，线是斜的，方框的角比中心伸得远
    const t = `PQ = ${len(g.pq)}`;
    const ext = t.length * 4.3 * Math.abs(nx) + 5 * Math.abs(ny);
    const D = ext + 7;
    h += `<text class="dp-num dp-ck pq-lab" x="${n(m[0] + nx * D)}" y="${n(m[1] + ny * D + 5)}" text-anchor="middle">${t}</text>`;
  }
  figEl.innerHTML = h;

  const cap = capOf(g);
  bq.style.width = `${(g.pq / cap) * 100}%`;
  bo.style.width = `${(g.po / cap) * 100}%`;
  vq.textContent = len(g.pq);
  vo.textContent = len(g.po);
  readEl.innerHTML = `<span class="dp-ck">PQ = ${len(g.pq)}</span> <span class="dp-ok">PO = ${len(g.po)}</span>`;
  lineEl.textContent = atO
    ? `Q 落在垂足 O 上，PQ 和 PO 重合，这是 PQ 最短的时候。PO 的长 ${len(g.po)} 就是点 P 到直线 l 的距离。`
    : `PQ 比 PO 长 ${len(g.pq - g.po)}。Q 不在垂足上，连起来的线段都比 PO 长：垂线段 PO 最短。`;
}

// ---------- 拖动 ----------
/** 指针在方格纸上的位置对应哪个格点（Q 只能停在格点上） */
function qxFrom(ev) {
  const box = figEl.getBoundingClientRect(), k = box.width / VW;
  return clamp(Math.round(((ev.clientX - box.left) / k - M) / U) + GX0, QX0, QX1);
}
figEl.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.dp-q')) return;
  S.drag = true;
  cancelAnimationFrame(S.raf);
  try {
    figEl.setPointerCapture(e.pointerId);
  } catch {
    /* 合成的指针事件没有活动的指针，抓不住也不要紧 */
  }
  S.qx = qxFrom(e);
  render();
});
figEl.addEventListener('pointermove', (e) => {
  if (!S.drag) return;
  S.qx = qxFrom(e);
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
function goHome() {
  cancelAnimationFrame(S.raf);
  const target = PS[S.pi][0];
  if (INSTANT || STILL) {
    S.qx = target;
    return render();
  }
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数，滑不动
  const from = S.qx, t0 = performance.now();
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / DUR);
    S.qx = from + (target - from) * (p * p * (3 - 2 * p));
    if (p < 1) {
      render();
      S.raf = requestAnimationFrame(tick);
    } else {
      S.qx = target;
      render();
    }
  };
  S.raf = requestAnimationFrame(tick);
}
$('#home').addEventListener('click', goHome);
$('#next').addEventListener('click', () => {
  cancelAnimationFrame(S.raf);
  S.pi = (S.pi + 1) % PS.length;
  S.qx = clamp(PS[S.pi][0] + 2, QX0, QX1);
  render();
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：pi 是第几个点 P，q 是 Q 的位置
if (Qs.has('pv') || INSTANT) {
  window.__dbg = { S, PS, geo, render, goHome, qxFrom };
  if (Qs.has('pv')) {
    S.pi = clamp(Number(Qs.get('pi')) || 0, 0, PS.length - 1);
    S.qx = clamp(Number(Qs.get('q')) || PS[S.pi][0], QX0, QX1);
    render();
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const txt = () => readEl.textContent.replace(/\s+/g, ' ').trim();
  const labs = () => [...figEl.querySelectorAll('.dp-lab')].map((t) => t.textContent).join('');
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  /** 真实指针：按在画面上这一点的那个元素上（命中测试），事件冒泡到画面 */
  const ptr = (type, gx, gy) => {
    figEl.scrollIntoViewIfNeeded?.();
    const box = figEl.getBoundingClientRect(), k = box.width / VW;
    const cx = box.left + X(gx) * k, cy = box.top + Y(gy) * k;
    const el = type === 'pointerdown' ? document.elementFromPoint(cx, cy) || figEl : figEl;
    el.dispatchEvent(new PointerEvent(type, { clientX: cx, clientY: cy, pointerId: 7, pointerType: 'mouse', bubbles: true, isPrimary: true }));
  };
  const reset = (pi, qx) => {
    cancelAnimationFrame(S.raf);
    S.pi = pi;
    S.qx = qx;
    S.drag = false;
    render();
  };
  const barW = (el) => el.getBoundingClientRect().width;
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1 && readEl.scrollWidth <= readEl.clientWidth + 1;

  // 起手
  // 计时只能用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度算成负数，滑不动。
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法（打包会改变量名，不能按名字找）
  const src = goHome.toString();
  check('滑动的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(src), (src.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  reset(0, 5);
  check('一打开：P 在 (3, 3)，Q 在 (5, 0)，PQ = 3.6，PO = 3', S.pi === 0 && S.qx === 5 && txt() === 'PQ = 3.6 PO = 3' && vq.textContent === '3.6' && vo.textContent === '3' && labs() === 'lPOQ', txt() + ' | ' + labs());
  check('方格纸 15 条竖线、9 条横线，直线 l 一条', figEl.querySelectorAll('.dp-g').length === 24 && figEl.querySelectorAll('.dp-l').length === 1, String(figEl.querySelectorAll('.dp-g').length));
  check('Q 不在垂足上：两条线段都画，直角标记在离 Q 远的左边', figEl.querySelectorAll('.dp-pq, .dp-po').length === 2 && figEl.querySelector('.dp-right').getAttribute('points').split(' ')[1].startsWith(`${X(3) - 9},`) && lineEl.textContent.startsWith('PQ 比 PO 长 0.6'), lineEl.textContent);
  const w0 = [barW(bq), barW(bo)];
  check('条：PQ 的条比 PO 的长', w0[0] > w0[1] && w0[0] > 0 && w0[1] > 0, w0.map((w) => w.toFixed(0)).join('/'));

  // 回到垂足
  press($('#home'));
  check('回到垂足：Q 落在 O 上，只画一条线段，读数相等', S.qx === 3 && txt() === 'PQ = 3 PO = 3' && figEl.querySelectorAll('.dp-pq, .dp-po').length === 1 && labs() === 'lPQ' && lineEl.textContent.includes('PO 的长 3 就是点 P 到直线 l 的距离'), txt() + ' | ' + labs());
  check('落在垂足上：两条条一样长', Math.abs(barW(bq) - barW(bo)) < 0.5, `${barW(bq).toFixed(1)}/${barW(bo).toFixed(1)}`);

  // 真实指针拖 Q
  reset(0, 5);
  ptr('pointerdown', 5, 0);
  ptr('pointermove', -1, 0);
  ptr('pointerup', -1, 0);
  check('在 Q 上按下、拖到 (−1, 0)、抬起：Q 过了垂足，PQ = 5', S.qx === -1 && !S.drag && txt() === 'PQ = 5 PO = 3' && labs() === 'lPOQ' && lineEl.textContent.startsWith('PQ 比 PO 长 2'), txt() + ' | ' + labs());
  const mk = figEl.querySelector('.dp-right').getAttribute('points').split(' ')[1];
  const pol = figEl.querySelector('.dp-num.dp-ok');
  check('Q 在垂足左边：直角标记和 PO 的长都在离 Q 远的右边', mk.startsWith(`${X(3) + 9},`) && Number(pol.getAttribute('x')) > X(3) && pol.getAttribute('text-anchor') === 'start', `${mk} | ${pol.getAttribute('x')}`);
  check('PQ 的长写在 PQ 的中点附近', (() => { const t = figEl.querySelector('.pq-lab'); const x = Number(t.getAttribute('x')), y = Number(t.getAttribute('y')); return Math.hypot(x - (X(3) + X(-1)) / 2, y - 5 - (Y(3) + Y(0)) / 2) > 25 && Math.hypot(x - (X(3) + X(-1)) / 2, y - 5 - (Y(3) + Y(0)) / 2) < 28; })(), '');
  check('拖远以后 PQ 的条变长，PO 的条不变', barW(bq) > w0[0] && Math.abs(barW(bo) - w0[1]) < 0.5, `${barW(bq).toFixed(0)}/${barW(bo).toFixed(0)}`);
  ptr('pointerdown', -1, 0);
  ptr('pointermove', -9, 0);
  ptr('pointerup', -9, 0);
  check('拖不出方格纸：停在 −4', S.qx === QX0 && txt() === 'PQ = 7.6 PO = 3' && Math.abs(barW(bq) - barW(bq.parentElement)) < 1, txt() + ` | ${barW(bq).toFixed(1)}/${barW(bq.parentElement).toFixed(1)}`);
  ptr('pointermove', 2, 0);
  ptr('pointerup', 2, 0);
  check('没按下就移动，Q 不动', S.qx === QX0);
  ptr('pointerdown', 0, 3);
  ptr('pointermove', 2, 0);
  ptr('pointerup', 2, 0);
  check('按在方格纸的空处不拖动', S.qx === QX0, String(S.qx));

  // 每个点 P、Q 的每个位置：只有垂足上最短，读数和算出来的一致
  let bad = [];
  PS.forEach(([px, py], pi) => {
    for (let qx = QX0; qx <= QX1; qx++) {
      reset(pi, qx);
      const pq = Math.hypot(qx - px, py), po = py;
      if (pq < po - 1e-9 || (qx === px) !== (pq === po) || vq.textContent !== len(pq) || vo.textContent !== len(po)) bad.push(`${pi}:${qx}`);
      const sum = barW(bq) + 0;
      if (qx === px ? Math.abs(sum - barW(bo)) > 0.5 : !(sum > barW(bo))) bad.push(`条${pi}:${qx}`);
      if (!lineEl.textContent.startsWith(qx === px ? 'Q 落在垂足 O 上' : 'PQ 比 PO 长 ')) bad.push(`话${pi}:${qx}`);
      const ps = [...figEl.querySelectorAll('text')].map((t) => [Number(t.getAttribute('x')), Number(t.getAttribute('y'))]);
      if (ps.some(([x, y]) => x < 14 || x > VW - 14 || y < 12 || y > VH - 4)) bad.push(`出界${pi}:${qx}`);
      if (labs() !== (qx === px ? 'lPQ' : 'lPOQ')) bad.push(`名${pi}:${qx}`);
      const mk = Number(figEl.querySelector('.dp-right').getAttribute('points').split(' ')[1].split(',')[0]);
      if (mk !== X(px) + (qx <= px ? 9 : -9)) bad.push(`标记${pi}:${qx}`);
    }
  });
  check('五个点 P、Q 的每个位置：只有垂足上 PQ 最短，读数、条、话、名字都对，字都在画面里', bad.length === 0, bad.slice(0, 8).join(' '));
  // PQ 的长不压 PQ、PO 和直线 l，也不和 P、Q、O 的名字、PO 的长相撞
  bad = [];
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  PS.forEach(([px, py], pi) => {
    for (let qx = QX0; qx <= QX1; qx++) {
      if (qx === px) continue;
      reset(pi, qx);
      const box = (t) => {
        const x = Number(t.getAttribute('x')), y = Number(t.getAttribute('y')), w = t.textContent.length * 8.6;
        if (t.getAttribute('text-anchor') === 'end') return [x - w, y - 12, x, y + 3];
        if (t.getAttribute('text-anchor') === 'start') return [x, y - 12, x + w, y + 3];
        return [x - w / 2, y - 12, x + w / 2, y + 3];
      };
      const lab = figEl.querySelector('.pq-lab');
      const x = Number(lab.getAttribute('x')), y = Number(lab.getAttribute('y')) - 5, hw = lab.textContent.length * 4.3;
      const d = (ax, ay, bx, by) => {
        const ux = bx - ax, uy = by - ay, L = Math.hypot(ux, uy);
        const tt = clamp(((x - ax) * ux + (y - ay) * uy) / (L * L), 0, 1);
        return Math.hypot(x - ax - ux * tt, y - ay - uy * tt) - hw * Math.abs(uy) / L - 5 * Math.abs(ux) / L;
      };
      const dmin = Math.min(d(X(px), Y(py), X(qx), Y(0)), d(X(px), Y(py), X(px), Y(0)), Y(0) - y - 5);
      if (dmin < 4) bad.push(`${pi}:${qx}:线${dmin.toFixed(1)}`);
      const others = [...figEl.querySelectorAll('text')].filter((t) => t !== lab).map(box);
      const mine = box(lab);
      if (mine[0] < 4 || mine[2] > VW - 4 || mine[1] < 4 || others.some((b) => hit(mine, b))) bad.push(`${pi}:${qx}:撞`);
    }
  });
  check('PQ 的长不压 PQ、PO 和直线 l，不和别的字相撞，在画面里', bad.length === 0, bad.slice(0, 6).join(' '));

  // 换一点
  reset(0, 5);
  press($('#next'));
  check('换一点：P 到 (1, 2)，Q 回到垂足右边，PO = 2', S.pi === 1 && S.qx === 3 && txt() === 'PQ = 2.8 PO = 2', txt());
  for (let i = 0; i < 4; i++) press($('#next'));
  check('换五次回到第一个点', S.pi === 0 && txt() === 'PQ = 3.6 PO = 3', txt());

  // 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素）
  reset(0, 5);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const sideW = document.querySelector('.dp-side').getBoundingClientRect().width;
    const btnW = Math.min(...[...document.querySelectorAll('.dp-actions button')].map((b) => b.getBoundingClientRect().width));
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：读数和侧栏不横向溢出', ok && sideW > 200 && btnW > 60, `${document.querySelector('.dp-stage').clientWidth} 侧栏 ${sideW.toFixed(0)} 按钮 ${btnW.toFixed(0)}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  reset(0, 5);
  return { checks };
});
