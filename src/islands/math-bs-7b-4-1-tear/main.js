// 拼一拼：北师大版七年级下册第四章第 1 节「动手」里的小件。三角形的三个内角涂了颜色，三个角撕下来，
// 顶点对着顶点拼在一条直线上：三角形怎么变，三个角都正好拼成一个平角，∠A + ∠B + ∠C = 180°。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const RAD = Math.PI / 180;
const VW = 520, VH = 600; // 画面的大小
const R = 30; // 三角形里涂色的角离顶点多远
const PR = 50; // 撕下来的角纸片的两条直边多长
const O = [110, 530]; // 直线上的那个点：三张纸片的顶点都落在它上面
const TRAY = [[90, 360], [260, 360], [430, 360]]; // 三张纸片原来的位置
const SNAP = 72; // 纸片的顶点离 O 不到这么远就拼上去
const NAMES = ['A', 'B', 'C'];
const PRESETS = {
  acute: [[210, 60], [70, 260], [450, 260]],
  right: [[70, 60], [70, 260], [450, 260]],
  obtuse: [[150, 125], [70, 260], [450, 260]],
};
const S = { P: PRESETS.acute.map((p) => [...p]), preset: 'acute', pos: TRAY.map((p) => [...p]), placed: [], done: 0 };
const figEl = $('#fig'), nowEl = $('#now'), whyEl = $('#why');
const pickBtns = [...document.querySelectorAll('.tp-pick')], resetBtn = $('#reset');

const n1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
/** 点写成 x="…" y="…" */
const xy = (p) => `x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}"`;
const at = (c, deg, r) => [c[0] + Math.cos(deg * RAD) * r, c[1] + Math.sin(deg * RAD) * r];
const norm = (d) => ((d % 360) + 360) % 360;

/** 顶点 P[i] 的内角：从 P[j]、P[k] 两个方向里取小的那一个。返回 [起始方向, 终止方向]，终止比起始大（画面上顺时针，y 向下） */
function span(P, i) {
  const [j, k] = [0, 1, 2].filter((x) => x !== i);
  const a1 = norm(Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]) / RAD);
  const a2 = norm(Math.atan2(P[k][1] - P[i][1], P[k][0] - P[i][0]) / RAD);
  const d = norm(a2 - a1);
  return d <= 180 ? [a1, a1 + d] : [a2, a2 + 360 - d];
}
/** 三个内角的度数（精确值，和是 180） */
const angles = (P) => [0, 1, 2].map((i) => span(P, i)[1] - span(P, i)[0]);
/** 写在图上的度数：各留一位小数，把凑整差出来的那一点点记在最大的角上，三个数加起来正好是 180.0 */
function labels(P) {
  const r = angles(P).map((x) => Math.round(x * 10) / 10);
  const k = r.indexOf(Math.max(...r));
  r[k] = Math.round((180 - (r[0] + r[1] + r[2]) + r[k]) * 10) / 10;
  return r;
}
const sector = (c, a1, a2, r) => `M${f(c)} L${f(at(c, a1, r))} A${r} ${r} 0 0 1 ${f(at(c, a2, r))} Z`;
/** 撕下来的角纸片：两条直边、一条撕出来的毛边。顶点在原点，从 0° 到 alpha（画面坐标） */
function torn(alpha, seed) {
  const steps = Math.max(4, Math.round(alpha / 9));
  const pts = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const r = PR * (s === 0 || s === steps ? 1 : 1 + 0.11 * Math.sin(s * 2.7 + seed * 1.9) * Math.sin(t * Math.PI));
    pts.push(at([0, 0], alpha * t, r));
  }
  return `M0,0 L${f(pts[0])} ${pts.slice(1).map((p) => `L${f(p)}`).join(' ')} Z`;
}
/** 一张纸片：i 是哪个角；x、y 是顶点的位置，rot 是纸片转了多少度（角平分线朝上时转 270 − alpha/2） */
function piece(i, alpha, x, y, rot, cls) {
  return `<g class="tt-piece tt-${i} ${cls}" data-i="${i}" transform="translate(${f([x, y])}) rotate(${rot.toFixed(2)})"><path d="${torn(alpha, i)}"/><text class="tt-pl" ${xy(at([0, 0], alpha / 2, 26))} text-anchor="middle" dominant-baseline="middle">${NAMES[i]}</text></g>`;
}
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}

// ---------- 画面 ----------
function render() {
  const P = S.P, lab = labels(P), parts = [];
  const full = S.placed.length === 3;
  parts.push(`<line class="tt-line" x1="30" y1="${O[1]}" x2="${VW - 30}" y2="${O[1]}"/>`);
  parts.push(`<circle class="tt-dot" cx="${O[0]}" cy="${O[1]}" r="5"/>`);
  if (!S.placed.length) parts.push(`<text class="tt-hint" x="${O[0] + 10}" y="${O[1] - 62}" text-anchor="middle">拖到这里</text>`);
  parts.push(`<polygon class="tt-tri" points="${P.map(f).join(' ')}"/>`);
  for (let i = 0; i < 3; i++) {
    const [a1, a2] = span(P, i), mid = (a1 + a2) / 2;
    parts.push(`<path class="tt-ang tt-${i}${S.placed.includes(i) ? ' is-gone' : ''}" d="${sector(P[i], a1, a2, R)}"/>`);
    parts.push(`<text class="tt-deg" ${xy(at(P[i], mid, R + 30))} text-anchor="middle" dominant-baseline="middle">${n1(lab[i])}°</text>`);
  }
  // 拼上去的纸片：从直线左头起，一张接一张，顶点都在 O
  let start = 180;
  S.placed.forEach((i) => {
    const [a1, a2] = span(P, i), al = a2 - a1;
    parts.push(piece(i, al, O[0], O[1], start, 'is-set'));
    start += al;
  });
  for (let i = 0; i < 3; i++) {
    if (S.placed.includes(i)) continue;
    const [a1, a2] = span(P, i);
    parts.push(piece(i, a2 - a1, S.pos[i][0], S.pos[i][1], 270 - (a2 - a1) / 2, S.drag === i ? 'is-drag' : ''));
  }
  if (full) parts.push(`<text class="tt-sum" x="${O[0] + 205}" y="${O[1] - 14}" text-anchor="middle">∠A + ∠B + ∠C = 180°</text>`);
  parts.push(`<text class="tt-cap" x="${TRAY[0][0] + 170}" y="${TRAY[0][1] + 66}" text-anchor="middle">撕下来的三个角</text>`);
  // 顶点的名字和拖柄画在最上面
  for (let i = 0; i < 3; i++) {
    const g = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    const away = at(P[i], Math.atan2(P[i][1] - g[1], P[i][0] - g[0]) / RAD, 22);
    parts.push(`<text class="tt-name" ${xy(away)} text-anchor="middle" dominant-baseline="middle">${NAMES[i]}</text>`);
    parts.push(`<circle class="tt-v" data-i="${i}" cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="10"/>`);
  }
  figEl.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${full ? '三个角拼在一起，正好拼成一个平角' : '一个三角形，三个内角涂了颜色；下面是撕下来的三个角和一条直线'}">${parts.join('')}</svg>`;
}

function renderText() {
  const lab = labels(S.P), m = S.placed.length;
  if (m === 3) {
    nowEl.textContent = S.done >= 2 ? `这是拼的第 ${S.done} 个三角形，三个角还是拼成一个平角。` : '三个角拼在一起，正好拼成一个平角。';
    whyEl.innerHTML = rs(`∵ ∠A、∠B、∠C 拼在一起是一个平角，∴ ∠A + ∠B + ∠C = ${n1(lab[0])}° + ${n1(lab[1])}° + ${n1(lab[2])}° = 180°。`);
  } else if (m > 0) {
    nowEl.textContent = `拼上了 ${m} 个角，还差 ${3 - m} 个。`;
    whyEl.textContent = '';
  } else {
    nowEl.textContent = '把三张角纸片拖到下面的直线上，让它们的顶点都落在那个点上。';
    whyEl.textContent = '';
  }
}

// ---------- 操作 ----------
function resetPieces() {
  S.placed = [];
  S.pos = TRAY.map((p) => [...p]);
}
function setPreset(key) {
  S.P = PRESETS[key].map((p) => [...p]);
  S.preset = key;
  pickBtns.forEach((b) => {
    const on = b.id === `p-${key}`;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  resetPieces();
}
/** 松手时纸片的顶点离 O 够近就拼上去 */
function drop(i) {
  if (Math.hypot(S.pos[i][0] - O[0], S.pos[i][1] - O[1]) > SNAP) {
    S.pos[i] = [...TRAY[i]];
    return false;
  }
  S.placed.push(i);
  if (S.placed.length === 3) S.done += 1;
  return true;
}
/** 拖顶点：三个角都在 12° 到 168° 之间才要这个位置，太扁的三角形不收 */
function move(i, x, y) {
  const P = S.P.map((p) => [...p]);
  P[i] = [Math.max(40, Math.min(VW - 40, x)), Math.max(40, Math.min(270, y))];
  const a = angles(P);
  if (Math.min(...a) < 12 || Math.max(...a) > 168) return false;
  S.P = P;
  S.preset = null;
  pickBtns.forEach((b) => {
    b.classList.remove('is-on');
    b.setAttribute('aria-pressed', 'false');
  });
  resetPieces();
  return true;
}

function paint() {
  render();
  renderText();
}
pickBtns.forEach((b) => b.addEventListener('click', () => { setPreset(b.id.slice(2)); paint(); }));
resetBtn.addEventListener('click', () => { resetPieces(); paint(); });

// ---------- 拖动 ----------
/** 鼠标的屏幕位置换算成画面里的位置 */
function toSvg(e) {
  const svg = figEl.querySelector('svg');
  if (!svg) return [0, 0];
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return [p.x, p.y];
}
figEl.addEventListener('pointerdown', (e) => {
  const pieceEl = e.target.closest('.tt-piece:not(.is-set)');
  const vEl = e.target.closest('.tt-v');
  if (!pieceEl && !vEl) return;
  const i = Number((pieceEl || vEl).dataset.i);
  S.drag = i;
  S.kind = pieceEl ? 'piece' : 'vertex';
  S.off = pieceEl ? [S.pos[i][0] - toSvg(e)[0], S.pos[i][1] - toSvg(e)[1]] : [0, 0];
  figEl.setPointerCapture(e.pointerId);
  e.preventDefault();
  paint();
});
figEl.addEventListener('pointermove', (e) => {
  if (S.drag < 0) return;
  const p = toSvg(e);
  if (S.kind === 'piece') S.pos[S.drag] = [p[0] + S.off[0], p[1] + S.off[1]];
  else move(S.drag, p[0], p[1]);
  paint();
});
const endDrag = (e) => {
  if (S.drag < 0) return;
  if (S.kind === 'piece') drop(S.drag);
  S.drag = -1;
  paint();
};
figEl.addEventListener('pointerup', endDrag);
figEl.addEventListener('pointercancel', endDrag);

watchTheme(() => {});
applyTheme(readTheme());
paint();

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass, detail: String(detail) });
  const sum = () => angles(S.P).reduce((a, b) => a + b, 0);
  const lastEnd = () => {
    // 最后拼上去的那张纸片，毛边的终点（角的那条直边）在哪：三个角拼完，它应该正好落在直线的右头上
    const g = [...figEl.querySelectorAll('.tt-piece.is-set')].pop();
    const d = g.querySelector('path').getAttribute('d');
    const m = d.match(/L([\d.-]+),([\d.-]+) Z$/);
    const r = g.getAttribute('transform').match(/translate\(([\d.-]+),([\d.-]+)\) rotate\(([\d.-]+)\)/);
    const [x, y] = [Number(m[1]), Number(m[2])], rot = Number(r[3]) * RAD;
    return [Number(r[1]) + x * Math.cos(rot) - y * Math.sin(rot), Number(r[2]) + x * Math.sin(rot) + y * Math.cos(rot)];
  };
  const right = [O[0] + PR, O[1]]; // 最后一条直边的终点：从 O 顺着直线往右

  setPreset('acute');
  paint();
  check('开局：锐角三角形，三张纸片都在托盘里，没有拼上去的', S.preset === 'acute' && S.placed.length === 0 && figEl.querySelectorAll('.tt-piece.is-set').length === 0 && nowEl.textContent.startsWith('把三张角纸片拖到'));
  const a0 = labels(S.P);
  check('锐角三角形三个角都是锐角，加起来 180', a0.every((x) => x < 90) && Math.abs(sum() - 180) < 1e-9, a0);
  S.pos[1] = [O[0] + 5, O[1] - 6];
  drop(1);
  paint();
  check('拖到点上：B 拼上去了', S.placed.join('') === '1' && nowEl.textContent === '拼上了 1 个角，还差 2 个。');
  S.pos[2] = [O[0] - 4, O[1] + 3];
  drop(2);
  S.pos[0] = [300, 300];
  check('拖得不够近的纸片回到托盘，没有拼上去', drop(0) === false && S.placed.join('') === '12' && S.pos[0][0] === TRAY[0][0]);
  paint();
  S.pos[0] = [O[0], O[1]];
  drop(0);
  paint();
  const e1 = lastEnd();
  check('三个角都拼上：最后一条直边正好落在直线右头，拼成的是平角', S.placed.length === 3 && Math.hypot(e1[0] - right[0], e1[1] - right[1]) < 0.2, e1.map((x) => x.toFixed(2)));
  check('拼完说的话：三个角拼成一个平角，∠A + ∠B + ∠C = 180°', nowEl.textContent === '三个角拼在一起，正好拼成一个平角。' && whyEl.textContent.includes('∴ ∠A + ∠B + ∠C = ') && whyEl.textContent.endsWith('= 180°。'), whyEl.textContent);
  check('拼完的式子里三个数加起来是 180', Math.abs(a0.reduce((x, y) => x + y, 0) - 180) < 1e-9 && whyEl.textContent.includes(`${n1(a0[0])}° + ${n1(a0[1])}° + ${n1(a0[2])}°`));
  check('图上写着 ∠A + ∠B + ∠C = 180°', figEl.querySelector('.tt-sum')?.textContent === '∠A + ∠B + ∠C = 180°');
  check('拼上去的三个角在三角形里变淡了', figEl.querySelectorAll('.tt-ang.is-gone').length === 3);

  resetBtn.click();
  check('按「重新拼」：纸片回到托盘', S.placed.length === 0 && nowEl.textContent.startsWith('把三张角纸片拖到') && whyEl.textContent === '');
  $('#p-right').click();
  const ar = angles(S.P);
  check('换成直角三角形：有一个角正好是 90°，纸片回到托盘', Math.abs(ar[1] - 90) < 1e-9 && S.placed.length === 0 && $('#p-right').getAttribute('aria-pressed') === 'true' && $('#p-acute').getAttribute('aria-pressed') === 'false');
  [2, 1, 0].forEach((i) => { S.pos[i] = [...O]; drop(i); });
  paint();
  const e2 = lastEnd();
  check('直角三角形：换一个顺序拼，最后还是落在直线右头', Math.hypot(e2[0] - right[0], e2[1] - right[1]) < 0.2 && nowEl.textContent === '这是拼的第 2 个三角形，三个角还是拼成一个平角。', nowEl.textContent);
  $('#p-obtuse').click();
  const ao = angles(S.P);
  [0, 1, 2].forEach((i) => { S.pos[i] = [...O]; drop(i); });
  paint();
  const e3 = lastEnd();
  check('钝角三角形：有一个角大于 90°，三个角还是拼成平角', ao[0] > 90 && Math.hypot(e3[0] - right[0], e3[1] - right[1]) < 0.2);
  // 拖顶点
  const ok = move(0, 300, 90);
  paint();
  check('拖动顶点 A：三角形变了，纸片回到托盘，三个形状按钮都不亮', ok === true && S.preset === null && S.placed.length === 0 && pickBtns.every((b) => !b.classList.contains('is-on')) && Math.abs(sum() - 180) < 1e-9);
  const before = angles(S.P);
  const bad = move(1, 300, 92);
  check('三个点快挤成一条线时，顶点拖不过去', bad === false && Math.abs(angles(S.P)[1] - before[1]) < 1e-9);
  [2, 0, 1].forEach((i) => { S.pos[i] = [...O]; drop(i); });
  paint();
  const e4 = lastEnd();
  check('自己拖出来的三角形：三个角也拼成平角', Math.hypot(e4[0] - right[0], e4[1] - right[1]) < 0.2);

  // ---------- 版面 ----------
  const fitAll = (width) => {
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, tp = $('#tp');
    const prev = [root.style.width, tp.style.width, root.style.margin, root.style.fontSize];
    if (width) Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    const bad = [];
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const r = tp.getBoundingClientRect();
    for (const el of [figEl.querySelector('svg'), nowEl, whyEl, document.querySelector('.tp-btns')]) {
      if (el.offsetParent === null) continue;
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of [...document.querySelectorAll('button')]) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    // 图上的字都在图里、两两不叠（纸片是带着变换画的，量屏幕上的框，不量它自己的坐标）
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
  setPreset('acute');
  paint();
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下，图、字和按钮都在小件里，图上的字没叠', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  const hb = Math.min(...[...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
  check('四个按钮都不小于 44 像素高', hb >= 44, String(hb));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  setPreset('acute');
  paint();
  return { checks };
});
