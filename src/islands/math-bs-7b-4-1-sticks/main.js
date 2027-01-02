// 摆一摆：北师大版七年级下册第四章第 1 节「动手」里的小件。三根木棒，最长的一根躺着，另外两根从它的两头竖着起步、往里转：
// 头能挨上头就围成三角形；够不着、或者头挨着头一起躺在长棒上，就围不成。较短两根的和比最长的那根长，才围得成。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演转动的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 520; // 画面的宽；高按木棒的长度算
const MAXLEN = 13; // 一根木棒最长几厘米
const NAMES = ['甲', '乙', '丙'];
const COLORS = ['a', 'b', 'c'];
const PRESETS = [
  [3, 4, 5],
  [2, 5, 8],
  [5, 8, 13],
  [9, 4, 4],
];
const S = { len: [3, 4, 5], t: 0, raf: 0, played: false };
const figEl = $('#fig'), nowEl = $('#now'), whyEl = $('#why'), rangeEl = $('#range'), sticksEl = $('#sticks'), goBtn = $('#go');
const preBtns = [...document.querySelectorAll('.tp-pre')];

const n1 = (x) => (Math.round(x * 10) / 10).toString();
const f = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
const at = (c, deg, r) => [c[0] + Math.cos(deg * RAD) * r, c[1] + Math.sin(deg * RAD) * r];
const norm = (d) => ((d % 360) + 360) % 360;
const ease = (t) => 1 - (1 - t) ** 3;
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}

/** 这一组的几何：最长的是第几根（k）、最长几厘米（z）、两根短棒的长度 x、y（x 不比 y 长）和它们的序号 */
function geo() {
  const L = S.len;
  const order = [0, 1, 2].sort((i, j) => L[i] - L[j]);
  const [li, ri, k] = order;
  const [x, y, z] = [L[li], L[ri], L[k]];
  // 一厘米画成多少：最长的一根占画面宽的七成多，短棒不长时放到 44 为止
  const U = Math.min(44, 380 / z);
  // 竖着起步时短棒有 len·U·0.94 那么高，画面要比它高一些
  const VH = Math.round(Math.max(x, y) * U * 0.94 + 90);
  const BASE_Y = VH - 34;
  const B = [(VW - z * U) / 2, BASE_Y], C = [B[0] + z * U, BASE_Y];
  // 两根短棒都转到贴着长棒：头挨上头时找到那个点（在长棒上方）；挨不上时 gap 是差的那一段
  let apex = null, gap = 0;
  if (x + y > z) {
    const d = z * U, px = ((x * U) ** 2 - (y * U) ** 2 + d * d) / (2 * d);
    apex = [B[0] + px, B[1] - Math.sqrt(Math.max(0, (x * U) ** 2 - px * px))];
  } else gap = (z - x - y) * U;
  // 转到位的方向：左头的从 180°（往左躺）转到指向顶点；右头的从 0° 转过去。挨不上时两根都躺在长棒上
  const leftEnd = apex ? norm((Math.atan2(apex[1] - B[1], apex[0] - B[0]) / RAD)) : 360;
  const rightEnd = apex ? norm(Math.atan2(apex[1] - C[1], apex[0] - C[0]) / RAD) : 180;
  return { li, ri, k, x, y, z, B, C, apex, gap, leftEnd, rightEnd, U, VH, BASE_Y };
}
/** 转到第 e 步（0 到 1）时两根短棒的方向：都从竖着往里倒，往上方转，不从底下穿过去 */
function anglesAt(g, e) {
  return [250 + (g.leftEnd - 250) * e, 290 + (g.rightEnd - 290) * e];
}

// ---------- 画面 ----------
/** 一根木棒：从头到尾的粗线、每一厘米一道刻度、中间写长度 */
function stick(a, b, i, len, long, U) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
  const u = [Math.cos(ang * RAD), Math.sin(ang * RAD)], nv = [-u[1], u[0]];
  const h = Math.min(13, U / 2.6), L = len * U;
  const p = (s, w) => `${(a[0] + u[0] * s + nv[0] * w).toFixed(2)},${(a[1] + u[1] * s + nv[1] * w).toFixed(2)}`;
  const parts = [`<polygon class="ts-stick ts-${COLORS[i]}${long ? ' is-long' : ''}" points="${p(0, h)} ${p(L, h)} ${p(L, -h)} ${p(0, -h)}"/>`];
  // 刻度是 <line>，四个坐标分开写（p() 给的是「x,y」一个点，整个塞进 x1 浏览器不认）
  for (let c = 1; c < len; c++) {
    const [x1, y1] = p(c * U, h).split(','), [x2, y2] = p(c * U, h - Math.min(7, h * 0.55)).split(',');
    parts.push(`<line class="ts-tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  }
  const mid = [a[0] + u[0] * L / 2, a[1] + u[1] * L / 2];
  parts.push(`<text class="ts-len" x="${mid[0].toFixed(2)}" y="${mid[1].toFixed(2)}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${ang.toFixed(2)} ${f(mid)})">${len}</text>`);
  return parts.join('');
}
function render() {
  const g = geo(), e = INSTANT || STILL ? 1 : ease(S.t), parts = [];
  const [la, ra] = anglesAt(g, e);
  const { U, VH, BASE_Y } = g;
  parts.push(`<line class="ts-base" x1="20" y1="${BASE_Y}" x2="${VW - 20}" y2="${BASE_Y}"/>`);
  parts.push(stick(g.B, g.C, g.k, g.z, true, U));
  parts.push(stick(g.B, at(g.B, la, g.x * U), g.li, g.x, false, U));
  parts.push(stick(g.C, at(g.C, ra, g.y * U), g.ri, g.y, false, U));
  if (S.played && e >= 1) {
    if (g.apex) parts.push(`<circle class="ts-dot" cx="${g.apex[0].toFixed(2)}" cy="${g.apex[1].toFixed(2)}" r="5"/>`);
    else if (g.gap > 0.5) {
      const gx = g.B[0] + g.x * U;
      parts.push(`<path class="ts-gap" d="M${gx.toFixed(2)},${BASE_Y - 15} v-8 h${g.gap.toFixed(2)} v8"/>`);
      parts.push(`<text class="ts-note" x="${(gx + g.gap / 2).toFixed(2)}" y="${BASE_Y - 34}" text-anchor="middle">还差 ${n1(g.z - g.x - g.y)} cm</text>`);
    } else {
      const tx = g.B[0] + g.x * U;
      parts.push(`<circle class="ts-dot is-flat" cx="${tx.toFixed(2)}" cy="${BASE_Y}" r="5"/>`);
      parts.push(`<text class="ts-note" x="${tx.toFixed(2)}" y="${BASE_Y - 30}" text-anchor="middle">头挨着头，躺在长棒上</text>`);
    }
  }
  figEl.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${g.apex ? '两根短棒的头挨在一起，围成了三角形' : '两根短棒的头够不着'}">${parts.join('')}</svg>`;
}
function renderText() {
  const g = geo();
  const s = g.x + g.y;
  preBtns.forEach((b) => {
    const on = [...b.dataset.l.split(',').map(Number)].sort().join() === [...S.len].sort().join();
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  if (!S.played) {
    nowEl.textContent = '点「摆一摆」，看这三根木棒能不能围成三角形。';
    whyEl.textContent = '';
    rangeEl.textContent = '';
    return;
  }
  if (g.apex) {
    nowEl.textContent = '两根短棒的头挨上了，围成了一个三角形。';
    whyEl.innerHTML = rs(`∵ ${g.x} + ${g.y} = ${s}，比最长的一根 ${g.z} 长（较短两根的和大于第三边），∴ 这三根木棒能围成三角形。`);
  } else if (g.gap > 0.5) {
    nowEl.textContent = `两根短棒的头够不着，还差 ${n1(g.z - s)} cm，围不成三角形。`;
    whyEl.innerHTML = rs(`∵ ${g.x} + ${g.y} = ${s}，比最长的一根 ${g.z} 短（较短两根的和小于第三边），∴ 这三根木棒围不成三角形。`);
  } else {
    nowEl.textContent = '两根短棒的头正好挨上，一起躺在长棒上，围不成三角形。';
    whyEl.innerHTML = rs(`∵ ${g.x} + ${g.y} = ${s}，和最长的一根 ${g.z} 一样长（较短两根的和等于第三边），∴ 这三根木棒围不成三角形。`);
  }
  rangeEl.textContent = g.y > g.x ? `两根 ${g.x} cm 和 ${g.y} cm 的木棒不动，第三根要比 ${n1(g.y - g.x)} cm 长、比 ${s} cm 短，才能围成三角形。` : `两根 ${g.x} cm 一样长的木棒不动，第三根要比 ${s} cm 短，才能围成三角形。`;
}

// ---------- 操作 ----------
function paint() {
  render();
  renderText();
}
function go() {
  cancelAnimationFrame(S.raf);
  S.played = true;
  if (INSTANT || STILL) {
    S.t = 1;
    paint();
    return;
  }
  S.t = 0;
  const start = performance.now(), DUR = 900;
  const tick = () => {
    S.t = Math.min(1, (performance.now() - start) / DUR);
    paint();
    if (S.t < 1) S.raf = requestAnimationFrame(tick);
  };
  S.raf = requestAnimationFrame(tick);
}
function setLen(i, v) {
  S.len[i] = Math.max(1, Math.min(MAXLEN, v));
  sticksEl.querySelectorAll('.ts-val')[i].textContent = `${S.len[i]} cm`;
  go();
}
function setPreset(l) {
  S.len = [...l];
  renderSticks();
  paint();
  go();
}
function renderSticks() {
  sticksEl.innerHTML = S.len.map((v, i) => `<div class="ts-row"><span class="ts-name"><i class="ts-sw ts-${COLORS[i]}"></i>木棒${NAMES[i]}</span><button type="button" class="pg-button pg-button--ghost ts-step" data-i="${i}" data-d="-1" aria-label="木棒${NAMES[i]}缩短一厘米">−</button><span class="ts-val">${v} cm</span><button type="button" class="pg-button pg-button--ghost ts-step" data-i="${i}" data-d="1" aria-label="木棒${NAMES[i]}加长一厘米">+</button></div>`).join('');
}
sticksEl.addEventListener('click', (e) => {
  const b = e.target.closest('.ts-step');
  if (b) setLen(Number(b.dataset.i), S.len[Number(b.dataset.i)] + Number(b.dataset.d));
});
preBtns.forEach((b) => b.addEventListener('click', () => setPreset(b.dataset.l.split(',').map(Number))));
goBtn.addEventListener('click', go);

watchTheme(() => {});
applyTheme(readTheme());
renderSticks();
paint();

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass, detail: String(detail) });
  const tip = () => {
    // 两根短棒转到位时头的位置：量多边形第 2、3 个点的中点
    const pts = [...figEl.querySelectorAll('.ts-stick:not(.is-long)')].map((p) => {
      const q = p.getAttribute('points').split(' ').map((s) => s.split(',').map(Number));
      return [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2];
    });
    return { pts, same: Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) < 0.05 };
  };
  // 长棒的两个头：多边形第 0、3 个点的中点是左头，第 1、2 个点的中点是右头
  const ends = () => {
    const q = figEl.querySelector('.ts-stick.is-long').getAttribute('points').split(' ').map((s) => s.split(',').map(Number));
    return [[(q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2], [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2]];
  };
  const baseLen = () => Math.hypot(ends()[1][0] - ends()[0][0], ends()[1][1] - ends()[0][1]) / geo().U;
  setPreset(PRESETS[0]);
  check('开局：3、4、5，围成了三角形', nowEl.textContent === '两根短棒的头挨上了，围成了一个三角形。' && whyEl.textContent.includes('∵ 3 + 4 = 7，') && whyEl.textContent.endsWith('∴ 这三根木棒能围成三角形。'), whyEl.textContent);
  let t = tip();
  check('图上两根短棒的头在同一点上，离两头分别是 3 cm 和 4 cm', t.same && Math.abs(Math.hypot(t.pts[0][0] - ends()[0][0], t.pts[0][1] - ends()[0][1]) / geo().U - 3) < 0.01 && Math.abs(Math.hypot(t.pts[1][0] - ends()[1][0], t.pts[1][1] - ends()[1][1]) / geo().U - 4) < 0.01, t.pts);
  check('长的那根画的是 5 cm', Math.abs(baseLen() - 5) < 0.01, baseLen());
  // 每一厘米一道刻度：三根木棒一共 Σ(长度 − 1) 道，每道四个坐标都得是数（写成「x,y」的坐标浏览器不认，线画不出来，控制台报错、页面上又看不出）
  const ticks = () => {
    const ls = [...figEl.querySelectorAll('.ts-tick')];
    const lens = ls.map((l) => Math.hypot(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1')), Number(l.getAttribute('y2')) - Number(l.getAttribute('y1'))));
    return { n: ls.length, want: S.len.reduce((a, v) => a + v - 1, 0), nums: ls.every((l) => ['x1', 'y1', 'x2', 'y2'].every((k) => Number.isFinite(Number(l.getAttribute(k))))), lens };
  };
  const tk = ticks();
  check('每一厘米一道刻度：三根木棒一共长度减一的和道，每道的四个坐标都是数、长短在 4 到 8 之间', tk.n === tk.want && tk.nums && tk.lens.every((d) => d >= 4 && d <= 8), `${tk.n}/${tk.want} 坐标是数 ${tk.nums} 长短 ${tk.lens.map((d) => d.toFixed(1)).join(',')}`);
  check('第三根的取值范围：比 1 cm 长、比 7 cm 短', rangeEl.textContent === '两根 3 cm 和 4 cm 的木棒不动，第三根要比 1 cm 长、比 7 cm 短，才能围成三角形。', rangeEl.textContent);
  check('「3，4，5」那个按钮亮着', preBtns[0].classList.contains('is-on') && preBtns.filter((b) => b.classList.contains('is-on')).length === 1);
  preBtns[1].click();
  check('2、5、8：够不着，还差 1 cm', nowEl.textContent === '两根短棒的头够不着，还差 1 cm，围不成三角形。' && whyEl.textContent.includes('∵ 2 + 5 = 7，') && figEl.querySelector('.ts-note')?.textContent === '还差 1 cm' && !figEl.querySelector('.ts-dot'), nowEl.textContent + ' / ' + figEl.querySelector('.ts-note')?.textContent);
  check('第三根的取值范围：比 3 cm 长、比 7 cm 短', rangeEl.textContent.includes('第三根要比 3 cm 长、比 7 cm 短'), rangeEl.textContent);
  preBtns[2].click();
  check('换成一组木棒：加减号旁的长度跟着换', [...sticksEl.querySelectorAll('.ts-val')].map((e) => e.textContent).join() === '5 cm,8 cm,13 cm', [...sticksEl.querySelectorAll('.ts-val')].map((e) => e.textContent).join());
  check('5、8、13：头挨着头躺在长棒上，围不成', nowEl.textContent === '两根短棒的头正好挨上，一起躺在长棒上，围不成三角形。' && whyEl.textContent.includes('∵ 5 + 8 = 13，') && figEl.querySelector('.ts-dot.is-flat') !== null && figEl.querySelector('.ts-note')?.textContent === '头挨着头，躺在长棒上', nowEl.textContent);
  t = tip();
  check('图上两根短棒的头也在同一点上', t.same, t.pts);
  preBtns[3].click();
  check('9、4、4：最长的是甲，4 + 4 < 9，围不成', nowEl.textContent === '两根短棒的头够不着，还差 1 cm，围不成三角形。' && figEl.querySelector('.ts-stick.is-long').classList.contains('ts-a') && whyEl.textContent.includes('∵ 4 + 4 = 8，'), whyEl.textContent);
  setPreset([4, 2, 3]);
  check('4、2、3：最长的是甲，围得成', figEl.querySelector('.ts-stick.is-long').classList.contains('ts-a') && whyEl.textContent.includes('∵ 2 + 3 = 5，') && rangeEl.textContent.includes('第三根要比 1 cm 长、比 5 cm 短'), whyEl.textContent);
  // 加减号
  setPreset([3, 4, 5]);
  sticksEl.querySelector('.ts-step[data-i="0"][data-d="1"]').click();
  check('甲加长一厘米：4、4、5，还能围成', S.len.join() === '4,4,5' && sticksEl.querySelectorAll('.ts-val')[0].textContent === '4 cm' && whyEl.textContent.includes('∵ 4 + 4 = 8，'));
  sticksEl.querySelector('.ts-step[data-i="0"][data-d="-1"]').click();
  sticksEl.querySelector('.ts-step[data-i="0"][data-d="-1"]').click();
  check('甲缩短两次：2、4、5', S.len[0] === 2 && whyEl.textContent.includes('∵ 2 + 4 = 6，'));
  for (let i = 0; i < 5; i++) sticksEl.querySelector('.ts-step[data-i="0"][data-d="-1"]').click();
  check('最短 1 cm，再按也不动', S.len[0] === 1 && sticksEl.querySelectorAll('.ts-val')[0].textContent === '1 cm');
  for (let i = 0; i < 20; i++) sticksEl.querySelector('.ts-step[data-i="1"][data-d="1"]').click();
  check('最长 13 cm，再按也不动；1、13、5 围不成', S.len[1] === 13 && whyEl.textContent.includes('∵ 1 + 5 = 6，'), S.len.join());
  setPreset([5, 5, 5]);
  check('三根一样长：围成一个三角形，没有按钮亮', nowEl.textContent.startsWith('两根短棒的头挨上了') && preBtns.every((b) => !b.classList.contains('is-on')) && rangeEl.textContent.includes('两根 5 cm 一样长的木棒不动，第三根要比 10 cm 短'), rangeEl.textContent);
  goBtn.click();
  check('按「摆一摆」再摆一次，说法不变', nowEl.textContent.startsWith('两根短棒的头挨上了'));

  // ---------- 版面 ----------
  const fitAll = (width) => {
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, tp = $('#tp');
    const prev = [root.style.width, tp.style.width, root.style.margin, root.style.fontSize];
    if (width) Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    const bad = [];
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const r = tp.getBoundingClientRect();
    for (const el of [figEl.querySelector('svg'), nowEl, whyEl, rangeEl, sticksEl, document.querySelector('.tp-btns'), document.querySelector('.tp-presets')]) {
      if (el.offsetParent === null) continue;
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of [...document.querySelectorAll('button')]) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    const svg = figEl.querySelector('svg');
    const sv = svg.getBoundingClientRect();
    const rs = [...svg.querySelectorAll('text')].map((t) => [t.textContent, t.getBoundingClientRect()]);
    rs.forEach(([txt, b]) => {
      if (b.left < sv.left - 0.5 || b.top < sv.top - 0.5 || b.right > sv.right + 0.5 || b.bottom > sv.bottom + 0.5) bad.push(`图上的「${txt}」伸出图`);
    });
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i][1], c = rs[j][1];
      if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) bad.push(`图上的「${rs[i][0]}」和「${rs[j][0]}」叠在一起`);
    }
    [root.style.width, tp.style.width, root.style.margin, root.style.fontSize] = prev;
    return bad;
  };
  setPreset(PRESETS[2]);
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下（字最多的一组），图、字、加减号和按钮都在小件里，图上的字没叠', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  const hb = Math.min(...[...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
  check('所有按钮都不小于 44 像素高', hb >= 44, String(hb));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  setPreset(PRESETS[0]);
  return { checks };
});
