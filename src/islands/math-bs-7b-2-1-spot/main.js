// 认一认：北师大版七年级下册第二章第 1 节「动手」里的小件。六张图，每张有一个要求，
// 把符合条件的角（最后一张是线段）都点出来：点对一个亮一个，点错了说明为什么不对。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Qs = new URLSearchParams(location.search);
const INSTANT = Qs.has('selftest') || Qs.has('pv'); // 自测和截图摆位时，点错的闪动不自己消失
const RAD = Math.PI / 180;
const VW = 420, VH = 320; // 画面的大小
const n = (v) => Math.round(v * 100) / 100;
const pt = (ang, r, o = [210, 150]) => [o[0] + Math.cos(ang * RAD) * r, o[1] - Math.sin(ang * RAD) * r];
const f2 = (a) => a.map(n).join(',');
const line = (a, b, cls = 'sp-line', extra = '') => `<line class="${cls}" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"${extra}/>`;
/** 过点 o、方向 ang 的直线，两头画到离 o 半径 r 的地方 */
const through = (o, ang, r) => line(pt(ang + 180, r, o), pt(ang, r, o));
const ray = (o, ang, r, cls = 'sp-line') => line(o, pt(ang, r, o), cls);
const dot = (p) => `<circle class="sp-pt" cx="${n(p[0])}" cy="${n(p[1])}" r="3.4"/>`;
const text = (p, s, cls = 'sp-lab') => `<text class="${cls}" x="${n(p[0])}" y="${n(p[1] + 5)}" text-anchor="middle">${s}</text>`;
const arcPts = (from, to, r, o, steps = 20) => Array.from({ length: steps + 1 }, (_, i) => pt(from + ((to - from) * i) / steps, r, o));
/** 一个角能点的范围：顶点 o，从 from 逆时针转到 to，涂到半径 r */
const wedge = (s) => [s.o, ...arcPts(s.from, s.to, s.r, s.o)].map(f2).join(' ');
/** 一个目标的中间点（编号写在哪儿、点哪儿最稳） */
const heart = (t) => (t.kind === 'seg' ? [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2] : pt((t.from + t.to) / 2, t.r * 0.55, t.o));

// ---------- 三种底图 ----------
const O = [210, 150];
const cross = () =>
  through(O, 0, 162) +
  through(O, 112, 137) +
  dot(O) +
  text(pt(0, 168, O), 'A') +
  text(pt(180, 168, O), 'B') +
  text(pt(112, 152, O), 'C') +
  text(pt(292, 152, O), 'D') +
  text(pt(281, 18, O), 'O'); // 写在 ∠3、∠4 的编号中间
const crossRay = () => cross() + ray(O, 146, 120) + text(pt(146, 138, O), 'E');
const B0 = [210, 110], AA = 243.4, AB = 296.6; // 台球：库边 DC 在上面，法线 ON 朝下，球路 OA、OB
const ball = () =>
  line([24, 110], [396, 110]) +
  text([36, 99], 'D') +
  text([384, 99], 'C') +
  text([210, 96], 'O') +
  ray(B0, 270, 182, 'sp-dash') +
  text(pt(270, 198, B0), 'N') +
  ray(B0, AA, 165) +
  ray(B0, AB, 165) +
  `<circle class="sp-ball" cx="${n(pt(AA, 165, B0)[0])}" cy="${n(pt(AA, 165, B0)[1])}" r="6.5"/>` +
  text(pt(AA, 184, B0), 'A') +
  text(pt(AB, 184, B0), 'B') +
  dot(B0);
const OD = [252, 210], PD = [252, 78], AD = [96, 210], BD = [192, 210], CD = [312, 210]; // 垂线段：P 在 l 外，A、B、O、C 在 l 上
const dist = () =>
  line([30, 210], [402, 210]) +
  text([394, 198], 'l') +
  [AD, BD, CD, OD].map((p) => line(PD, p)).join('') +
  `<polyline class="sp-right" points="${f2([OD[0], OD[1] - 9])} ${f2([OD[0] + 9, OD[1] - 9])} ${f2([OD[0] + 9, OD[1]])}"/>` +
  [AD, BD, CD, OD, PD].map(dot).join('') +
  text([AD[0], OD[1] + 17], 'A') +
  text([BD[0], OD[1] + 17], 'B') +
  text([OD[0], OD[1] + 17], 'O') +
  text([CD[0], OD[1] + 17], 'C') +
  text([PD[0], PD[1] - 13], 'P');
const W = 62, WB = 70; // 角能点的范围的半径
const ang = (id, from, to, label, found, miss, o = O, r = W) => ({ id, kind: 'angle', from, to, r, o, label, found, miss });
const seg = (id, a, b, label, found, miss) => ({ id, kind: 'seg', a, b, label, found, miss });

const CARDS = [
  {
    name: '对顶角',
    task: '点出 ∠1 的对顶角',
    note: '直线 AB、CD 相交于点 O',
    start: '点图里的角。',
    draw: cross,
    answers: ['s3'],
    targets: [
      ang('s1', 0, 112, '∠1', '', '这是题目给的角，要找的是它的对顶角。'),
      ang('s2', 112, 180, '∠2', '', '∠2 和 ∠1 有一条公共边 OC，拼在一起是平角。它们互补，不是对顶角。'),
      ang('s3', 180, 292, '∠3', '∠3 和 ∠1 是对顶角：顶点相同，两边互为反向延长线。对顶角相等。', ''),
      ang('s4', 292, 360, '∠4', '', '∠4 和 ∠1 有一条公共边 OA，拼在一起是平角。它们互补，不是对顶角。'),
    ],
  },
  {
    name: '互补',
    task: '点出所有和 ∠1 互补的角',
    note: '直线 AB、CD 相交于点 O',
    start: '点图里的角，可能不止一个。',
    draw: cross,
    answers: ['s2', 's4'],
    targets: [
      ang('s1', 0, 112, '∠1', '', '这是题目给的角，要找和它加起来是 180° 的角。'),
      ang('s2', 112, 180, '∠2', '∠2 + ∠1 = 180°，∠1 和 ∠2 互为补角。', ''),
      ang('s3', 180, 292, '∠3', '', '∠3 和 ∠1 是对顶角，两个角相等，合起来不是 180°。'),
      ang('s4', 292, 360, '∠4', '∠4 + ∠1 = 180°，∠1 和 ∠4 也互为补角。', ''),
    ],
  },
  {
    name: '多了一条射线',
    task: '点出所有和 ∠1 互补的角',
    note: '直线 AB、CD 相交于点 O，OE 是一条射线',
    start: '射线 OE 把一个角分成了两半，看清楚再点。',
    draw: crossRay,
    answers: ['s5'],
    targets: [
      ang('s1', 0, 112, '∠1', '', '这是题目给的角，要找和它加起来是 180° 的角。'),
      ang('s2', 112, 146, '∠2', '', '∠2 只是 ∠BOC 的一部分，∠2 + ∠3 才和 ∠1 互补。单个都不到 180°。', O, 66),
      ang('s3', 146, 180, '∠3', '', '∠3 只是 ∠BOC 的一部分，∠2 + ∠3 才和 ∠1 互补。单个都不到 180°。', O, 66),
      ang('s4', 180, 292, '∠4', '', '∠4 和 ∠1 是对顶角，两个角相等，合起来不是 180°。'),
      ang('s5', 292, 360, '∠5', '∠5 + ∠1 = 180°，它们互为补角。∠2 + ∠3 合起来也和 ∠1 互补，但单个都不是。', ''),
    ],
  },
  {
    name: '互余',
    task: '点出所有和 ∠1 互为余角的角',
    note: 'ON⊥DC，∠1 = ∠2',
    start: '和 ∠1 加起来是 90° 的角，可能不止一个。',
    draw: ball,
    answers: ['s3', 's4'],
    targets: [
      ang('s1', 180, AA, '∠1', '', '这是题目给的角，要找和它加起来是 90° 的角。', B0, WB),
      ang('s2', AB, 360, '∠2', '', '∠2 = ∠1，两个角相等，加起来不一定是 90°。', B0, WB),
      ang('s3', AA, 270, '∠3', '∠1 + ∠3 = 90°，它们拼成直角 ∠DON，互为余角。', '', B0, WB),
      ang('s4', 270, AB, '∠4', '∠4 + ∠2 = 90°，∠2 = ∠1，所以 ∠4 + ∠1 = 90°，∠4 也是 ∠1 的余角。', '', B0, WB),
    ],
  },
  {
    name: '等角的余角',
    task: '点出所有和 ∠3 相等的角',
    note: 'ON⊥DC，∠1 = ∠2',
    start: '先想 ∠3 是多少度：它是 90° 减去哪个角？',
    draw: ball,
    answers: ['s4'],
    targets: [
      ang('s1', 180, AA, '∠1', '', '∠1 + ∠3 = 90°，∠1 和 ∠3 互余，图上 ∠1 比 ∠3 大。', B0, WB),
      ang('s2', AB, 360, '∠2', '', '∠2 = ∠1，它和 ∠3 互余，不和 ∠3 相等。', B0, WB),
      ang('s3', AA, 270, '∠3', '', '这是题目给的角，要找和它相等的角。', B0, WB),
      ang('s4', 270, AB, '∠4', '∠3 = 90° − ∠1，∠4 = 90° − ∠2，∠1 = ∠2，等角的余角相等，所以 ∠4 = ∠3。', '', B0, WB),
    ],
  },
  {
    name: '点到直线的距离',
    task: '点出点 P 到直线 l 的距离',
    note: 'PO⊥l，A、B、C 是 l 上的点',
    start: '点图里的线段。',
    draw: dist,
    answers: ['PO'],
    targets: [
      seg('PA', PD, AD, 'PA', '', 'PA 是斜着连的线段，比 PO 长。点到直线的距离是垂线段的长。'),
      seg('PB', PD, BD, 'PB', '', 'PB 是斜着连的线段，比 PO 长。点到直线的距离是垂线段的长。'),
      seg('PO', PD, OD, 'PO', 'PO⊥l，垂线段 PO 最短，它的长度就是点 P 到直线 l 的距离。', ''),
      seg('PC', PD, CD, 'PC', '', 'PC 是斜着连的线段，比 PO 长。点到直线的距离是垂线段的长。'),
    ],
  },
];

const S = { card: 0, found: new Set(), miss: '', line: '', done: new Set(), timer: 0 };
const figEl = $('#fig'), taskEl = $('#task'), noteEl = $('#note'), progEl = $('#progress'), lineEl = $('#line'), dotsEl = $('#dots');
const mainEl = $('main');
const card = () => CARDS[S.card];

// ---------- 画面 ----------
function render() {
  const c = card();
  let h = c.draw();
  for (const t of c.targets) {
    if (t.kind === 'seg') h += `<line class="sp-hit sp-seg" data-id="${t.id}" x1="${n(t.a[0])}" y1="${n(t.a[1])}" x2="${n(t.b[0])}" y2="${n(t.b[1])}"/>`;
    else h += `<polygon class="sp-hit sp-wedge" data-id="${t.id}" points="${wedge(t)}"/>`;
  }
  for (const t of c.targets) {
    if (t.kind !== 'angle') continue;
    h += `<polyline class="sp-arc" points="${arcPts(t.from, t.to, t.r - 12, t.o).map(f2).join(' ')}"/>`;
    h += text(pt((t.from + t.to) / 2, t.r * 0.52, t.o), t.label.slice(1), 'sp-num');
  }
  figEl.innerHTML = h;
  for (const t of c.targets) {
    const el = figEl.querySelector(`[data-id="${t.id}"]`);
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.setAttribute('aria-label', t.label);
    el.setAttribute('aria-pressed', String(S.found.has(t.id)));
    el.classList.toggle('is-found', S.found.has(t.id));
    el.classList.toggle('is-miss', S.miss === t.id);
  }
  taskEl.textContent = c.task;
  noteEl.textContent = c.note;
  const left = c.answers.length - S.found.size;
  progEl.textContent = left ? `已找到 ${S.found.size} 个，还要找 ${left} 个` : '这张图找全了';
  lineEl.textContent = S.line;
  lineEl.classList.toggle('is-ok', c.answers.some((id) => S.found.has(id)) && !S.miss);
  dotsEl.innerHTML = CARDS.map((x, i) => `<i class="sp-dot${i === S.card ? ' is-now' : ''}${S.done.has(i) ? ' is-done' : ''}"></i>`).join('');
  $('#prev').disabled = S.card === 0;
  $('#next').disabled = S.card === CARDS.length - 1;
}

// ---------- 点 ----------
function tap(id) {
  const c = card(), t = c.targets.find((x) => x.id === id);
  if (!t || S.found.has(id)) return;
  clearTimeout(S.timer);
  if (c.answers.includes(id)) {
    S.found.add(id);
    S.miss = '';
    S.line = t.found;
    if (S.found.size === c.answers.length) S.done.add(S.card);
  } else {
    S.miss = id;
    S.line = t.miss;
    if (!INSTANT) S.timer = setTimeout(() => {
      S.miss = '';
      render();
    }, 900);
  }
  render();
}
figEl.addEventListener('click', (e) => {
  const el = e.target.closest('[data-id]');
  if (el) tap(el.dataset.id);
});
figEl.addEventListener('keydown', (e) => {
  const el = e.target.closest('[data-id]');
  if (el && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    tap(el.dataset.id);
  }
});
function go(i) {
  clearTimeout(S.timer);
  S.card = Math.max(0, Math.min(CARDS.length - 1, i));
  S.found = new Set();
  S.miss = '';
  S.line = card().start;
  render();
}
$('#prev').addEventListener('click', () => go(S.card - 1));
$('#next').addEventListener('click', () => go(S.card + 1));
$('#redo').addEventListener('click', () => go(S.card));

watchTheme(() => {});
applyTheme(readTheme());
go(0);

// ?pv=1 是截图验收用的摆位：c 是第几张，found 是已经点对的，miss 是刚点错的
if (Qs.has('pv') || INSTANT) {
  window.__dbg = { S, CARDS, render, tap, go, heart, pt };
  if (Qs.has('pv')) {
    go(Math.max(0, Math.min(CARDS.length - 1, Number(Qs.get('c')) || 0)));
    for (const id of (Qs.get('found') || '').split(',').filter(Boolean)) tap(id);
    if (Qs.get('miss')) tap(Qs.get('miss'));
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const el = (id) => figEl.querySelector(`[data-id="${id}"]`);
  const toPx = (p) => {
    const box = figEl.getBoundingClientRect(), k = box.width / VW;
    return [box.left + p[0] * k, box.top + p[1] * k];
  };
  /** 真实指针：在画面上这一点的那个元素上点一下（命中测试） */
  const realClick = (p) => {
    figEl.scrollIntoViewIfNeeded?.();
    const [cx, cy] = toPx(p);
    const hit = document.elementFromPoint(cx, cy);
    (hit || figEl).dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
    return hit;
  };
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1 && taskEl.scrollWidth <= taskEl.clientWidth + 1;

  // 六张图的题目
  check('六张图，每张的要求和要找的目标都对得上，每个目标点对、点错都有话说', CARDS.length === 6 && CARDS.every((c) => c.task && c.note && c.answers.length && c.answers.every((id) => c.targets.some((t) => t.id === id && t.found)) && c.targets.every((t) => (c.answers.includes(t.id) ? t.found : t.miss) && t.label) && new Set(c.targets.map((t) => t.id)).size === c.targets.length));
  // 同一张图里角的范围按起点排一遍，任何时刻最多只有一个角开着
  const noOverlap = (c) => {
    const ev = c.targets.filter((t) => t.kind === 'angle').flatMap((t) => [[t.from, 1], [t.to, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let open = 0;
    for (const e of ev) {
      open += e[1];
      if (open > 1) return false;
    }
    return open === 0;
  };
  check('每个角的范围不重叠，编号写在角的里面', CARDS.every((c) => noOverlap(c) && c.targets.filter((t) => t.kind === 'angle').every((t) => t.to > t.from && Math.hypot(heart(t)[0] - t.o[0], heart(t)[1] - t.o[1]) < t.r - 12)));
  let bad = [];
  CARDS.forEach((c, ci) => {
    go(ci);
    for (const t of figEl.querySelectorAll('text')) {
      const x = Number(t.getAttribute('x')), w = t.textContent.length * 17;
      const lo = t.getAttribute('text-anchor') === 'middle' ? x - w / 2 : x, hi = t.getAttribute('text-anchor') === 'middle' ? x + w / 2 : x + w;
      if (lo < 4 || hi > VW - 4 || Number(t.getAttribute('y')) < 12 || Number(t.getAttribute('y')) > VH - 2) bad.push(`${ci}:${t.textContent}`);
    }
  });
  check('六张图的名字和编号都在画面里', bad.length === 0, bad.slice(0, 6).join(' '));

  // 每个能点的目标，图上都画着它的边（漏画了线，学生就只能在空白处乱点）
  const segs = () => [...figEl.querySelectorAll('.sp-line, .sp-dash')].map((l) => [Number(l.getAttribute('x1')), Number(l.getAttribute('y1')), Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))]);
  const distTo = (q, [x1, y1, x2, y2]) => {
    const ux = x2 - x1, uy = y2 - y1, L = ux * ux + uy * uy;
    const tt = Math.max(0, Math.min(1, ((q[0] - x1) * ux + (q[1] - y1) * uy) / L));
    return Math.hypot(q[0] - x1 - ux * tt, q[1] - y1 - uy * tt);
  };
  bad = [];
  CARDS.forEach((c, ci) => {
    go(ci);
    const ls = segs();
    for (const t of c.targets) {
      const sides = t.kind === 'seg' ? [[t.a, t.b]] : [[t.o, pt(t.from, t.r * 0.8, t.o)], [t.o, pt(t.to, t.r * 0.8, t.o)]];
      for (const [p, q] of sides) {
        const near = (x) => Math.min(...ls.map((l) => distTo(x, l)));
        if (near(p) > 1 || near(q) > 1) bad.push(`${ci}:${t.id}`);
      }
    }
  });
  check('每个能点的角和线段，图上都画着它的两条边', bad.length === 0, bad.slice(0, 6).join(' '));

  // 第一张：对顶角
  go(0);
  check('一打开是第一张：点出 ∠1 的对顶角，还没找到', taskEl.textContent === '点出 ∠1 的对顶角' && progEl.textContent === '已找到 0 个，还要找 1 个' && lineEl.textContent === '点图里的角。' && $('#prev').disabled && figEl.querySelectorAll('.sp-wedge').length === 4, taskEl.textContent + ' | ' + progEl.textContent);
  press(el('s2'));
  check('点了 ∠2：不算，下面说明它和 ∠1 互补不是对顶角，∠2 红一下', S.found.size === 0 && lineEl.textContent.includes('互补，不是对顶角') && el('s2').classList.contains('is-miss') && !el('s3').classList.contains('is-found'), lineEl.textContent);
  press(el('s3'));
  check('点了 ∠3：亮了，找全了，这张记成完成', S.found.has('s3') && el('s3').classList.contains('is-found') && el('s3').getAttribute('aria-pressed') === 'true' && progEl.textContent === '这张图找全了' && S.done.has(0) && lineEl.textContent.includes('对顶角相等') && !el('s2').classList.contains('is-miss'), progEl.textContent + ' | ' + lineEl.textContent);
  press(el('s3'));
  check('再点已经找对的角不重复计数', S.found.size === 1);

  // 第二张：互补，两个答案
  press($('#next'));
  check('下一张：点出所有和 ∠1 互补的角，上一张的亮着的角不带过来', S.card === 1 && S.found.size === 0 && !figEl.querySelector('.is-found') && progEl.textContent === '已找到 0 个，还要找 2 个' && lineEl.textContent === '点图里的角，可能不止一个。', progEl.textContent);
  press(el('s3'));
  check('点了 ∠3：说明它是对顶角', lineEl.textContent.includes('对顶角') && S.found.size === 0, lineEl.textContent);
  press(el('s2'));
  check('点了 ∠2：亮一个，还要找一个', progEl.textContent === '已找到 1 个，还要找 1 个' && el('s2').classList.contains('is-found') && !el('s3').classList.contains('is-miss'), progEl.textContent);
  press($('#redo'));
  check('重找：这张清空，别的不动', S.card === 1 && S.found.size === 0 && !figEl.querySelector('.is-found') && S.done.has(0), progEl.textContent);
  press(el('s4'));
  press(el('s2'));
  check('先点 ∠4 再点 ∠2 也找全', progEl.textContent === '这张图找全了' && S.done.has(1));

  // 第三张：多了一条射线，键盘
  press($('#next'));
  el('s5').focus();
  el('s5').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  check('键盘：在 ∠5 上按回车也算点', S.found.has('s5') && progEl.textContent === '这张图找全了' && lineEl.textContent.includes('∠2 + ∠3 合起来也和 ∠1 互补'), lineEl.textContent);
  el('s2').dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  check('点 ∠2：说明它只是 ∠BOC 的一半', lineEl.textContent.includes('∠2 + ∠3 才和 ∠1 互补'), lineEl.textContent);

  // 第四张到第六张：真实指针，先点错再点对
  const trail = [];
  for (let ci = 3; ci < 6; ci++) {
    go(ci);
    const c = CARDS[ci];
    const wrong = c.targets.find((t) => !c.answers.includes(t.id));
    if (wrong) {
      realClick(heart(wrong));
      if (!el(wrong.id).classList.contains('is-miss') || !lineEl.textContent) trail.push(`${ci}:点错没反应`);
    }
    for (const id of c.answers) {
      const hit = realClick(heart(c.targets.find((t) => t.id === id)));
      const got = hit && hit.closest ? (hit.closest('[data-id]') || {}).dataset : null;
      if (!got || got.id !== id) trail.push(`${ci}:${id}:点到的是 ${hit && hit.tagName}`);
      if (!S.found.has(id)) trail.push(`${ci}:${id}:没亮`);
    }
    if (progEl.textContent !== '这张图找全了' || !S.done.has(ci)) trail.push(`${ci}:${progEl.textContent}`);
  }
  check('第四、五、六张：真实指针先点错再点对，都找全', trail.length === 0, trail.slice(0, 5).join(' '));
  go(5);
  check('最后一张：下一张不能按', $('#next').disabled && !$('#prev').disabled && taskEl.textContent === '点出点 P 到直线 l 的距离');

  // 每个目标在画面上都点得到（没有别的元素盖着）
  bad = [];
  CARDS.forEach((c, ci) => {
    go(ci);
    for (const t of c.targets) {
      const [cx, cy] = toPx(heart(t));
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || !hit.closest('[data-id]') || hit.closest('[data-id]').dataset.id !== t.id) bad.push(`${ci}:${t.id}`);
    }
  });
  check('六张图的每个目标，按在正中上都落到它自己身上', bad.length === 0, bad.slice(0, 6).join(' '));
  go(0);
  const empty = realClick([30, 290]);
  check('点在图外空白处没有反应', S.found.size === 0 && S.line === CARDS[0].start, S.line);
  press($('#prev'));
  check('第一张上按上一张不动', S.card === 0);

  // 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素）
  go(2);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const btnW = Math.min(...[...document.querySelectorAll('.sp-actions button')].map((b) => b.getBoundingClientRect().width));
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：题目和按钮不横向溢出', ok && btnW > 56, `${document.querySelector('.sp-stage').clientWidth} 按钮 ${btnW.toFixed(0)}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  go(0);
  return { checks };
});
