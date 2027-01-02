// 画一画：北师大版七年级下册第四章第 1 节「动手」里的小件。三角形的高、中线、角平分线各画三条：拖动顶点，三角形变了，
// 三条中线总交于一点（重心），三条角平分线总交于一点，三条高所在的直线也总交于一点；钝角三角形的垂足落在对边的延长线上。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const RAD = Math.PI / 180;
const VW = 520, VH = 400; // 画面的大小
const BOX = { x0: 50, y0: 40, x1: VW - 50, y1: VH - 70 }; // 顶点能拖到的范围（下面留出写垂足名字的地方）
const NAMES = ['A', 'B', 'C'];
const FEET = ['D', 'E', 'F']; // 从 A、B、C 出发的那条线，终点的名字
const HOME = [[230, 50], [60, 320], [460, 320]]; // 锐角三角形
const S = { P: HOME.map((p) => [...p]), kind: 'height', drag: -1 };
const KINDS = { height: '高', median: '中线', bisect: '角平分线' };
const figEl = $('#fig'), nowEl = $('#now'), whyEl = $('#why'), resetBtn = $('#reset');
const kindBtns = [...document.querySelectorAll('.tp-kind')];

const f = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => (len(a) ? mul(a, 1 / len(a)) : [0, 0]);
/** 一条线段（x1、y1、x2、y2 各写各的） */
const seg = (a, b, cls) => `<line class="${cls}" x1="${a[0].toFixed(2)}" y1="${a[1].toFixed(2)}" x2="${b[0].toFixed(2)}" y2="${b[1].toFixed(2)}"/>`;
const at = (c, deg, r) => [c[0] + Math.cos(deg * RAD) * r, c[1] + Math.sin(deg * RAD) * r];
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}

/** 三个内角的度数 */
function angles(P) {
  const one = (i, j, k) => {
    const u = sub(P[j], P[i]), v = sub(P[k], P[i]);
    return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v))))) / RAD;
  };
  return [one(0, 1, 2), one(1, 2, 0), one(2, 0, 1)];
}
const shape = (P) => {
  const a = angles(P);
  if (a.some((x) => Math.abs(x - 90) < 0.5)) return 'right';
  if (a.some((x) => x > 90)) return 'obtuse';
  return 'acute';
};
/** 从 p 到直线 ab 的垂足，和它在 ab 上的位置（0 到 1 之间就在线段上） */
function foot(p, a, b) {
  const d = sub(b, a);
  const t = dot(sub(p, a), d) / dot(d, d);
  return { q: add(a, mul(d, t)), t };
}
/** 两条直线 p1p2、p3p4 的交点 */
function cross(p1, p2, p3, p4) {
  const d1 = sub(p2, p1), d2 = sub(p4, p3);
  const t = (d2[0] * (p1[1] - p3[1]) - d2[1] * (p1[0] - p3[0])) / (d2[1] * d1[0] - d2[0] * d1[1]);
  return add(p1, mul(d1, t));
}
/** 三条线：从每个顶点出发，终点在对边上（高的垂足可能落在对边的延长线上） */
function lines(P) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const [j, k] = [0, 1, 2].filter((x) => x !== i);
    if (S.kind === 'height') out.push(foot(P[i], P[j], P[k]));
    else if (S.kind === 'median') out.push({ q: mul(add(P[j], P[k]), 0.5), t: 0.5 });
    else {
      const pa = len(sub(P[i], P[j])), pb = len(sub(P[i], P[k]));
      out.push({ q: add(P[j], mul(sub(P[k], P[j]), pa / (pa + pb))), t: pa / (pa + pb) });
    }
  }
  return out;
}

// ---------- 画面 ----------
function render() {
  const P = S.P, L = lines(P), parts = [];
  parts.push(`<polygon class="tl-tri" points="${P.map(f).join(' ')}"/>`);
  // 高：垂足不在对边上时，把对边延长（虚线）到垂足
  if (S.kind === 'height') L.forEach((l, i) => {
    const [j, k] = [0, 1, 2].filter((x) => x !== i);
    if (l.t < 0) parts.push(seg(P[j], l.q, 'tl-ext'));
    if (l.t > 1) parts.push(seg(P[k], l.q, 'tl-ext'));
  });
  // 三条线
  L.forEach((l, i) => parts.push(seg(P[i], l.q, 'tl-line')));
  // 记号：高的垂足上是直角，中线的对边中点两边各一道等长记号，角平分线两边各一道弧
  L.forEach((l, i) => {
    const [j] = [0, 1, 2].filter((x) => x !== i);
    if (S.kind === 'height') {
      const u = unit(sub(P[j], l.q)), w = unit(sub(P[i], l.q)), s = 9;
      parts.push(`<path class="tl-mark" d="M${f(add(l.q, mul(u, s)))} L${f(add(add(l.q, mul(u, s)), mul(w, s)))} L${f(add(l.q, mul(w, s)))}"/>`);
    } else if (S.kind === 'median') {
      const k = 3 - i - j, u = unit(sub(P[k], P[j])), nv = [-u[1], u[0]];
      for (const tt of [0.25, 0.75]) {
        const m = add(P[j], mul(sub(P[k], P[j]), tt));
        parts.push(seg(sub(m, mul(nv, 5)), add(m, mul(nv, 5)), 'tl-mark'));
      }
      parts.push(`<circle class="tl-pt" cx="${l.q[0].toFixed(2)}" cy="${l.q[1].toFixed(2)}" r="3.5"/>`);
    } else {
      const k = 3 - i - j, b = Math.atan2(l.q[1] - P[i][1], l.q[0] - P[i][0]) / RAD;
      for (const o of [j, k]) {
        const a = Math.atan2(P[o][1] - P[i][1], P[o][0] - P[i][0]) / RAD;
        const d = (((a - b + 540) % 360) - 180) / 2, mid = b + d;
        parts.push(`<path class="tl-mark" d="M${f(at(P[i], mid - 9, 22))} A22 22 0 0 1 ${f(at(P[i], mid + 9, 22))}"/>`);
      }
    }
  });
  // 三条线交于一点
  const X = cross(P[0], L[0].q, P[1], L[1].q);
  parts.push(`<circle class="tl-x" cx="${X[0].toFixed(2)}" cy="${X[1].toFixed(2)}" r="5"/>`);
  // 图上的字一个个放：先占住顶点的圆，每个字顺着自己喜欢的方向放，和放过的字挤在一起就换个方向
  const g = mul(add(add(P[0], P[1]), P[2]), 1 / 3);
  const taken = P.map((p) => ({ p, r: 15 }));
  const free = (c, r) => c[0] > 10 && c[0] < VW - 10 && c[1] > 10 && c[1] < VH - 10 && taken.every((t) => Math.hypot(t.p[0] - c[0], t.p[1] - c[1]) > t.r + r + 3);
  const place = (q, prefer, r) => {
    const u = unit(prefer);
    for (const dist of [20, 30, 40]) {
      const c = add(q, mul(u, dist));
      if (free(c, r)) return taken.push({ p: c, r }), c;
    }
    for (let a = 0; a < 360; a += 45) {
      const c = at(q, a, 24);
      if (free(c, r)) return taken.push({ p: c, r }), c;
    }
    const c = add(q, mul(u, 20));
    taken.push({ p: c, r });
    return c;
  };
  L.forEach((l, i) => {
    const [j, k] = [0, 1, 2].filter((x) => x !== i);
    const side = unit(sub(P[k], P[j])), nv = [-side[1], side[0]];
    const w = dot(sub(g, l.q), nv) > 0 ? -1 : 1; // 往三角形的外侧
    const away = l.t < 0 ? mul(unit(sub(P[j], P[k])), 1) : l.t > 1 ? mul(unit(sub(P[k], P[j])), 1) : [0, 0];
    const fp = place(l.q, add(mul(nv, w), away), 10);
    parts.push(`<text class="tl-foot" x="${fp[0].toFixed(2)}" y="${fp[1].toFixed(2)}" text-anchor="middle" dominant-baseline="middle">${FEET[i]}</text>`);
  });
  if (S.kind === 'median') {
    const xp = place(X, [1, 0], 14);
    parts.push(`<text class="tl-xlab" x="${xp[0].toFixed(2)}" y="${xp[1].toFixed(2)}">重心</text>`);
  }
  // 顶点
  for (let i = 0; i < 3; i++) {
    const np = place(P[i], sub(P[i], g), 11);
    parts.push(`<text class="tl-name" x="${np[0].toFixed(2)}" y="${np[1].toFixed(2)}" text-anchor="middle" dominant-baseline="middle">${NAMES[i]}</text>`);
  }
  for (let i = 0; i < 3; i++) parts.push(`<circle class="tl-v" data-i="${i}" cx="${P[i][0].toFixed(2)}" cy="${P[i][1].toFixed(2)}" r="10"/>`);
  figEl.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${KINDS[S.kind]}：从三个顶点各画一条，交于一点">${parts.join('')}</svg>`;
}
function renderText() {
  const P = S.P, L = lines(P), sh = shape(P);
  const name = { acute: '锐角三角形', right: '直角三角形', obtuse: '钝角三角形' }[sh];
  const shBtn = kindBtns.find((b) => b.id === `k-${S.kind}`);
  kindBtns.forEach((b) => {
    const on = b === shBtn;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  if (S.kind === 'median') {
    nowEl.textContent = `${name}的三条中线 AD、BE、CF 交于一点，这个点叫作三角形的重心。`;
    whyEl.innerHTML = rs('∵ D、E、F 分别是 BC、AC、AB 的中点，AD、BE、CF 是三条中线，∴ 三条中线交于一点，这一点就是三角形的重心。');
  } else if (S.kind === 'bisect') {
    nowEl.textContent = `${name}的三条角平分线 AD、BE、CF 交于一点，交点在三角形里面。`;
    whyEl.innerHTML = rs('∵ AD 平分 ∠A，BE 平分 ∠B，CF 平分 ∠C，∴ 三条角平分线交于一点，交点在三角形里面。');
  } else {
    const outside = L.filter((l) => l.t < 0 || l.t > 1).length;
    nowEl.textContent = sh === 'acute' ? `${name}的三条高 AD、BE、CF 都在三角形里面，它们交于一点。` : sh === 'right' ? `${name}有两条高正好是两条直角边，三条高交在直角的顶点上。` : `${name}有两条高在三角形外面：垂足落在对边的延长线上。三条高所在的直线交于一点，交点也在外面。`;
    whyEl.innerHTML = rs('∵ AD ⊥ BC，BE ⊥ AC，CF ⊥ AB，∴ 三条高所在的直线交于一点。');
  }
}

// ---------- 操作 ----------
function paint() {
  render();
  renderText();
}
function setKind(k) {
  S.kind = k;
  paint();
}
/** 拖顶点：三个角都在 12° 到 168° 之间才要这个位置 */
function move(i, x, y) {
  const P = S.P.map((p) => [...p]);
  P[i] = [Math.max(BOX.x0, Math.min(BOX.x1, x)), Math.max(BOX.y0, Math.min(BOX.y1, y))];
  const a = angles(P);
  if (Math.min(...a) < 12 || Math.max(...a) > 168) return false;
  S.P = P;
  return true;
}
function setPoints(pts) {
  S.P = pts.map((p) => [...p]);
  paint();
}
kindBtns.forEach((b) => b.addEventListener('click', () => setKind(b.id.slice(2))));
resetBtn.addEventListener('click', () => setPoints(HOME));

// ---------- 拖动 ----------
function toSvg(e) {
  const svg = figEl.querySelector('svg');
  if (!svg) return [0, 0];
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return [p.x, p.y];
}
figEl.addEventListener('pointerdown', (e) => {
  const v = e.target.closest('.tl-v');
  if (!v) return;
  S.drag = Number(v.dataset.i);
  figEl.setPointerCapture(e.pointerId);
  e.preventDefault();
});
figEl.addEventListener('pointermove', (e) => {
  if (S.drag < 0) return;
  const p = toSvg(e);
  move(S.drag, p[0], p[1]);
  paint();
});
const endDrag = () => {
  S.drag = -1;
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
  const near = (a, b, eps = 1e-6) => Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;
  const side = (i) => [0, 1, 2].filter((x) => x !== i);
  /** 三条线的几何：垂不垂直、是不是中点、平不平分、交不交于一点 */
  const facts = () => {
    const P = S.P, L = lines(P), X = cross(P[0], L[0].q, P[1], L[1].q);
    const out = { X, perp: [], mid: [], bis: [], meet: [] };
    for (let i = 0; i < 3; i++) {
      const [j, k] = side(i);
      out.perp.push(Math.abs(dot(sub(P[i], L[i].q), sub(P[k], P[j]))) / (len(sub(P[i], L[i].q)) * len(sub(P[k], P[j]))) < 1e-9);
      out.mid.push(near(L[i].q, mul(add(P[j], P[k]), 0.5)));
      const a1 = Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]) / RAD, a2 = Math.atan2(L[i].q[1] - P[i][1], L[i].q[0] - P[i][0]) / RAD, a3 = Math.atan2(P[k][1] - P[i][1], P[k][0] - P[i][0]) / RAD;
      const ang = (x, y) => Math.abs(((x - y + 540) % 360) - 180);
      out.bis.push(Math.abs(ang(a1, a2) - ang(a2, a3)) < 1e-6);
      // 第三条线到前两条的交点：交点在直线 P[i]→L[i].q 上
      const d = sub(L[i].q, P[i]);
      const dist = Math.abs(d[0] * (X[1] - P[i][1]) - d[1] * (X[0] - P[i][0])) / len(d);
      out.meet.push(dist < 1e-6);
    }
    return out;
  };

  setKind('height');
  setPoints(HOME);
  const h0 = facts();
  check('开局是锐角三角形的三条高：三条都和对边垂直，交于一点', h0.perp.every(Boolean) && h0.meet.every(Boolean) && nowEl.textContent === '锐角三角形的三条高 AD、BE、CF 都在三角形里面，它们交于一点。' && whyEl.textContent.includes('∴ 三条高所在的直线交于一点'), nowEl.textContent);
  check('锐角三角形：三个垂足都在对边上，图上有三个直角记号、没有延长线', lines(S.P).every((l) => l.t > 0 && l.t < 1) && figEl.querySelectorAll('.tl-mark').length === 3 && figEl.querySelectorAll('.tl-ext').length === 0);
  check('三条线的终点标着 D、E、F，顶点标着 A、B、C', [...figEl.querySelectorAll('.tl-foot')].map((t) => t.textContent).join('') === 'DEF' && [...figEl.querySelectorAll('.tl-name')].map((t) => t.textContent).join('') === 'ABC');
  setPoints([[52, 70], [80, 320], [470, 320]]);
  const ho = facts();
  check('拖成钝角三角形：两条高的垂足落在对边的延长线上，图上多出两条虚线延长线', lines(S.P).filter((l) => l.t < 0 || l.t > 1).length === 2 && figEl.querySelectorAll('.tl-ext').length === 2 && ho.perp.every(Boolean) && ho.meet.every(Boolean));
  check('钝角三角形说的话：两条高在外面，所在的直线还是交于一点', nowEl.textContent.startsWith('钝角三角形有两条高在三角形外面') && nowEl.textContent.endsWith('交点也在外面。'), nowEl.textContent);
  setPoints([[60, 50], [60, 320], [460, 320]]);
  check('直角三角形：两条高正好是直角边，话说对了', shape(S.P) === 'right' && nowEl.textContent === '直角三角形有两条高正好是两条直角边，三条高交在直角的顶点上。', nowEl.textContent);
  $('#k-median').click();
  const m0 = facts();
  check('换成中线：三个终点都是对边的中点，三条中线交于一点', S.kind === 'median' && m0.mid.every(Boolean) && m0.meet.every(Boolean) && $('#k-median').getAttribute('aria-pressed') === 'true' && $('#k-height').getAttribute('aria-pressed') === 'false');
  check('中线说的话：交于一点，这个点是重心；图上标着「重心」', nowEl.textContent === '直角三角形的三条中线 AD、BE、CF 交于一点，这个点叫作三角形的重心。' && whyEl.textContent.includes('∴ 三条中线交于一点') && figEl.querySelector('.tl-xlab')?.textContent === '重心', nowEl.textContent);
  check('中线的对边上有等长记号：每条边两道', figEl.querySelectorAll('.tl-mark').length === 6 && figEl.querySelectorAll('.tl-pt').length === 3);
  $('#k-bisect').click();
  setPoints(HOME);
  const b0 = facts();
  check('换成角平分线：每条线和两边成的角相等，三条交于一点', S.kind === 'bisect' && b0.bis.every(Boolean) && b0.meet.every(Boolean) && nowEl.textContent === '锐角三角形的三条角平分线 AD、BE、CF 交于一点，交点在三角形里面。', nowEl.textContent);
  check('角平分线在每个顶点两边各画一道弧：一共六道', figEl.querySelectorAll('.tl-mark').length === 6);
  setPoints([[52, 70], [80, 320], [470, 320]]);
  check('钝角三角形的角平分线：交点还在三角形里面，三个终点都在对边上', facts().meet.every(Boolean) && lines(S.P).every((l) => l.t > 0 && l.t < 1) && nowEl.textContent.startsWith('钝角三角形的三条角平分线'));
  // 拖顶点：拖不动的地方不收
  $('#k-height').click();
  resetBtn.click();
  check('「回到锐角三角形」：顶点回到开局的位置', S.P.every((p, i) => p[0] === HOME[i][0] && p[1] === HOME[i][1]) && nowEl.textContent.startsWith('锐角三角形的三条高'));
  const before = angles(S.P);
  const bad = move(1, 220, 60);
  check('三个点快挤成一条线时，顶点拖不过去', bad === false && Math.abs(angles(S.P)[1] - before[1]) < 1e-9);
  const ok = move(0, 320, 60);
  paint();
  check('拖动顶点以后三条线重画，还是垂直、还是交于一点', ok === true && facts().perp.every(Boolean) && facts().meet.every(Boolean));

  // ---------- 版面 ----------
  const fitAll = (width) => {
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, tp = $('#tp');
    const prev = [root.style.width, tp.style.width, root.style.margin, root.style.fontSize];
    if (width) Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    const bad = [];
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const r = tp.getBoundingClientRect();
    for (const el of [figEl.querySelector('svg'), nowEl, whyEl, document.querySelector('.tp-kinds'), document.querySelector('.tp-btns')]) {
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
  setPoints([[52, 70], [80, 320], [470, 320]]);
  $('#k-height').click();
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  $('#k-median').click();
  const here2 = fitAll(0), w390b = fitAll(390);
  check('现在的窗口下（钝角三角形，字最多的时候），图、字和按钮都在小件里，图上的字没叠', !here.length && !here2.length, [...here, ...here2].join('；'));
  check('按嵌进课页的宽度（720、390）再量一遍也一样', !w720.length && !w390.length && !w390b.length, [...w720, ...w390, ...w390b].join('；'));
  const hb = Math.min(...[...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
  check('四个按钮都不小于 44 像素高', hb >= 44, String(hb));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  setKind('height');
  setPoints(HOME);
  return { checks };
});
