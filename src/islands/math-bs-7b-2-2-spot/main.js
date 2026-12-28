// 认一认：北师大版七年级下册第二章第 2 节「动手」里的小件。六张图，每张有一个要求：
// 点出和 ∠1（第二张是 ∠2）成同位角、内错角或者同旁内角的角。点对了亮起来，点错了说明它为什么不对；
// 最后一张图里 a、b 没有被同一条直线所截，一个也找不到，要点「没有」。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Qs = new URLSearchParams(location.search);
const INSTANT = Qs.has('selftest') || Qs.has('pv'); // 自测和截图摆位时，点错的闪动不自己消失
const RAD = Math.PI / 180;
const VW = 460, VH = 340; // 画面的大小
const W = 50; // 角能点的范围的半径
const n = (v) => Math.round(v * 100) / 100;
const norm180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;
/** 从 o 出发、方向 ang（度，逆时针是正的，y 向上）、长 len 的那一点在画面里的位置（画面 y 向下） */
const pt = (o, ang, len) => [o[0] + Math.cos(ang * RAD) * len, o[1] - Math.sin(ang * RAD) * len];
const f2 = (a) => a.map(n).join(',');
const line = (a, b, cls = 'sp-line') => `<line class="${cls}" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`;
const text = (p, s, cls = 'sp-lab') => `<text class="${cls}" x="${n(p[0])}" y="${n(p[1] + 5)}" text-anchor="middle">${s}</text>`;
const arcPts = (from, to, r, o, steps = 20) => Array.from({ length: steps + 1 }, (_, i) => pt(o, from + ((to - from) * i) / steps, r));

// ---------- 两条直线被第三条直线所截 ----------
/** 一个角写成 [哪个交点（0 是上线和截线的交点，1 是下线）, 在线的哪一头（+ 右 − 左）, 在截线的哪一头（+ 上 − 下）] */
function frame({ O, P, t1, t2, len1 = [150, 150], len2 = [150, 150], ext = [64, 50], names = ['a', 'b', 'c'] }) {
  const tt = Math.atan2(P[1] - O[1], O[0] - P[0]) / RAD; // 截线的方向：从 P 朝 O
  /** 这个角的两条边：顶点，两个方向 */
  const rays = ([c, sl, st]) => {
    const o = c ? P : O, t = c ? t2 : t1;
    return { o, dA: sl > 0 ? t : t + 180, dB: st > 0 ? tt : tt + 180 };
  };
  const draw = () =>
    line(pt(O, t1 + 180, len1[0]), pt(O, t1, len1[1])) +
    line(pt(P, t2 + 180, len2[0]), pt(P, t2, len2[1])) +
    line(pt(P, tt + 180, ext[1]), pt(O, tt, ext[0])) +
    text(pt(pt(O, t1, len1[1]), t1, 16), names[0]) +
    text(pt(pt(P, t2, len2[1]), t2, 16), names[1]) +
    text(pt(pt(O, tt, ext[0]), tt, 16), names[2]);
  return { tt, rays, draw };
}
/** 两个角的位置关系。同位角、内错角、同旁内角是三类角；其余的都不是。
 *  在线的哪一头相同，两个角就在截线的同旁：再在截线的同一头，是同位角；不同头而且都在两条直线之间，是同旁内角。
 *  在线的哪一头相反，两个角在截线的两旁：都在两条直线之间，是内错角 */
function relation(a, b) {
  if (a[0] === b[0]) return a[1] !== b[1] && a[2] !== b[2] ? 'vertical' : 'adjacent';
  const upper = a[0] === 0 ? a : b;
  const inner = upper[2] < 0; // 上交点那个角朝着下交点，两个角才都在两条直线之间
  if (a[1] === b[1]) return a[2] === b[2] ? 'corr' : inner ? 'co' : 'ext';
  if (a[2] !== b[2]) return inner ? 'alt' : 'ext';
  return 'mixed';
}
const KIND = { corr: '同位角', alt: '内错角', co: '同旁内角' };
/** 点对了、点错了以后说的话。x、t 是两个角的编号，nm 是上线、下线、截线的名字 */
function say(rel, x, t, nm) {
  const [U, L, T] = nm;
  return {
    corr: `∠${x} 和 ∠${t} 的顶点各在直线 ${U}、${L} 和截线 ${T} 的交点上，都在截线 ${T} 的同旁，各在 ${U}、${L} 的同一方，是同位角。`,
    alt: `∠${x} 和 ∠${t} 都在直线 ${U}、${L} 之间，各在截线 ${T} 的两旁，是内错角。`,
    co: `∠${x} 和 ∠${t} 都在直线 ${U}、${L} 之间，在截线 ${T} 的同旁，是同旁内角。`,
    vertical: `∠${x} 和 ∠${t} 有公共顶点，两边互为反向延长线，是对顶角。对顶角的顶点在同一个交点上，不是同位角、内错角，也不是同旁内角。`,
    adjacent: `∠${x} 和 ∠${t} 有公共顶点，拼成一个平角，是邻补角。它们的顶点在同一个交点上，不是这三类角。`,
    ext: `∠${x} 和 ∠${t} 都在直线 ${U}、${L} 的外侧，又各在截线 ${T} 的两旁，不是这三类角。`,
    mixed: `∠${x} 和 ∠${t} 一个在直线 ${U}、${L} 之间，一个在外侧，不是这三类角。`,
  }[rel];
}
/** 用一张三线图出一张卡：target 是题目给的角，cands 是能点的角，tl 是题目给的角的编号，extra 再画别的线 */
function card3({ ask, target, cands, tl = '1', note, start, extra, ...geo }) {
  const f = frame(geo);
  const nums = [1, 2, 3, 4, 5, 6, 7, 8].filter((k) => String(k) !== tl);
  const targets = [{ id: 't', ang: target, label: String(tl), target: true }, ...cands.map((ang, i) => ({ id: 'c' + i, ang, label: String(nums[i]) }))];
  for (const t of targets) Object.assign(t, f.rays(t.ang));
  const answers = [], relOf = {}, names = geo.names || ['a', 'b', 'c'];
  targets.forEach((t, i) => {
    if (!i) return;
    const rel = relation(target, t.ang);
    relOf[t.id] = rel;
    if (rel === ask) answers.push(t.id);
    t.found = say(rel, t.label, tl, names);
    t.miss = t.found;
  });
  return { name: KIND[ask], task: `点出 ∠${tl} 的${KIND[ask]}`, note, start, draw: () => f.draw() + (extra ? extra(geo) : ''), targets, answers, relOf, ask, geo };
}
/** 手工的一张卡：每个角写明顶点和两条边的方向。没有对的答案时写 none，要按「没有」 */
function cardM({ task, note, start, targets, draw, none }) {
  for (const t of targets.slice(1)) t.found = t.found || t.miss;
  return { task, note, start, draw, none, targets, answers: none ? [] : targets.filter((t) => t.right).map((t) => t.id) };
}

// ---------- 六张图 ----------
const CARDS = [
  // 第一张：正着放的 F。∠1 在上交点的右上
  card3({ ask: 'corr', target: [0, 1, 1], cands: [[1, 1, 1], [1, -1, 1], [0, -1, -1], [0, -1, 1]], O: [250, 118], P: [198, 236], t1: 4, t2: -3,
    note: '直线 a、b 被直线 c 所截', start: '先找出截线，再看两个角各在截线的哪一旁。' }),
  // 第二张：整张图歪着放，还多了一条和 n 平行的直线 m。∠2 在 a 和 n 的交点上
  card3({ ask: 'alt', tl: '2', target: [0, -1, -1], cands: [[1, 1, 1], [1, -1, 1], [1, 1, -1], [1, -1, -1], [0, 1, 1]], O: [230, 110], P: [242.6, 229.3], t1: 24, t2: 24,
    names: ['a', 'b', 'n'], len1: [128, 120], len2: [120, 120], ext: [60, 44],
    extra: (g) => { const M0 = pt(g.P, 24 + 180, 95); return line(pt(M0, 96 + 180, 36), pt(M0, 96, 150)) + text(pt(M0, 96, 166), 'm'); },
    note: '直线 a、b 被直线 n 所截，m 和 n 平行', start: '图歪着放，位置关系不变。先找截线 n。' }),
  // 第三张：Z 是歪的（教材图 2-23 的样子）。∠1 在上交点的左下
  card3({ ask: 'alt', target: [0, -1, -1], cands: [[1, 1, 1], [1, -1, 1], [1, 1, -1], [0, 1, -1], [0, 1, 1]], O: [268, 112], P: [212.6, 216.2], t1: -12, t2: 0,
    len1: [150, 150], len2: [150, 140], ext: [66, 44],
    note: '直线 a、b 被直线 c 所截', start: 'Z 歪着也是 Z。看两个角是不是各在 c 的两旁、都在两条直线之间。' }),
  // 第四张：倒过来的 F，截线朝左上。∠1 在下交点的右下
  card3({ ask: 'corr', target: [1, 1, -1], cands: [[0, 1, -1], [0, -1, -1], [0, -1, 1], [1, -1, -1], [1, 1, 1]], O: [215, 118], P: [267.6, 225.8], t1: 2, t2: -2,
    len1: [140, 150], len2: [150, 130], ext: [66, 46],
    note: '直线 a、b 被直线 c 所截', start: 'F 倒过来了。还是看两个角是不是在同一个位置。' }),
  // 第五张：看着像 Z，要找的却是同旁内角。∠1 在下交点的右上
  card3({ ask: 'co', target: [1, 1, 1], cands: [[0, 1, -1], [0, -1, 1], [1, -1, 1], [1, 1, -1]], O: [240, 112], P: [206.4, 229.3], t1: 8, t2: -6,
    len1: [150, 150], len2: [150, 140], ext: [64, 44],
    note: '直线 a、b 被直线 c 所截', start: '同旁内角都在两条直线之间，并且在截线的同旁。' }),
  // 第六张：a 被 l 所截，b 被 m 所截，没有一条直线同时截 a、b
  cardM({
    task: '点出 ∠1 的同位角', note: '直线 a 被直线 l 所截，直线 b 被直线 m 所截', start: '先找一圈。找不到就按「没有」。', none: true,
    draw: () =>
      line([40, 120], [420, 120]) + line([40, 258], [420, 258]) +
      line(pt([170, 120], 250, 60), pt([170, 120], 70, 85)) + line(pt([300, 258], 250, 60), pt([300, 258], 70, 85)) +
      text([436, 120], 'a') + text([436, 258], 'b') + text(pt([170, 120], 70, 99), 'l') + text(pt([300, 258], 70, 99), 'm'),
    targets: [
      { id: 't', label: '1', target: true, o: [170, 120], dA: 0, dB: 70 },
      { id: 'c0', label: '2', o: [300, 258], dA: 0, dB: 70, miss: '∠2 和 ∠1 看起来位置相同，可是 ∠1 的两条边在直线 a、l 上，∠2 的两条边在直线 b、m 上。截 a 的是 l，截 b 的是 m，没有一条直线同时截 a、b，它们不是同位角。' },
      { id: 'c1', label: '3', o: [300, 258], dA: 180, dB: 70, miss: '∠3 在直线 b、m 的交点上，∠1 在直线 a、l 的交点上。没有一条直线同时截 a、b，这两个角不是同位角。' },
      { id: 'c2', label: '4', o: [300, 258], dA: 0, dB: 250, miss: '∠4 在直线 b、m 的交点上，∠1 在直线 a、l 的交点上。没有一条直线同时截 a、b，这两个角不是同位角。' },
      { id: 'c3', label: '5', o: [170, 120], dA: 180, dB: 250, miss: '∠5 和 ∠1 有公共顶点，两边互为反向延长线，是对顶角。同位角的顶点要在另一个交点上。' },
    ],
  }),
];
// 第六张找到头上的那句话
const NONE_LINE = '这张图里没有 ∠1 的同位角：a、b 没有被同一条直线所截。两个角度数相等，位置看着相同，也判断不了什么。';

const S = { card: 0, found: new Set(), miss: '', line: '', done: new Set(), timer: 0 };
const figEl = $('#fig'), taskEl = $('#task'), noteEl = $('#note'), progEl = $('#progress'), lineEl = $('#line'), dotsEl = $('#dots');
const noneBtn = $('#none');
const mainEl = $('main');
const card = () => CARDS[S.card];
/** 一个角的范围：从 dA 逆时针转到 dB，走不到 180° 的那一边。方向留到小数点后六位：相邻两个角的公共边才算得上是同一条 */
function sector(t) {
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  let from = t.dA, to = t.dB;
  if (norm180(to - from) < 0) [from, to] = [to, from];
  to = from + Math.abs(norm180(t.dB - t.dA));
  return { o: t.o, from: r6(from), to: r6(to), r: W };
}
const wedge = (s) => [s.o, ...arcPts(s.from, s.to, s.r, s.o)].map(f2).join(' ');
/** 一个角的中间点（编号写在哪儿、点哪儿最稳） */
const heart = (t) => { const s = sector(t); return pt(s.o, (s.from + s.to) / 2, s.r * 0.55); };

// ---------- 画面 ----------
function render() {
  const c = card();
  let h = c.draw();
  for (const t of c.targets) h += `<polygon class="sp-hit sp-wedge${t.target ? ' is-target' : ''}" data-id="${t.id}" points="${wedge(sector(t))}"/>`;
  for (const t of c.targets) {
    if (t.target) continue;
    const s = sector(t);
    h += `<polyline class="sp-arc" points="${arcPts(s.from, s.to, s.r - 12, s.o).map(f2).join(' ')}"/>`;
    h += text(heart(t), t.label, 'sp-num');
  }
  h += text(heart(c.targets[0]), c.targets[0].label, 'sp-num sp-tnum');
  figEl.innerHTML = h;
  for (const t of c.targets) {
    const el = figEl.querySelector(`[data-id="${t.id}"]`);
    if (t.target) continue;
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.setAttribute('aria-label', `∠${t.label}`);
    el.setAttribute('aria-pressed', String(S.found.has(t.id)));
    el.classList.toggle('is-found', S.found.has(t.id));
    el.classList.toggle('is-miss', S.miss === t.id);
  }
  taskEl.textContent = c.task;
  noteEl.textContent = c.note;
  const left = c.answers.length - [...S.found].filter((id) => c.answers.includes(id)).length;
  progEl.textContent = c.none ? (S.found.has('none') ? '这张图找全了' : '还没有找') : left ? `已找到 ${c.answers.length - left} 个，还要找 ${left} 个` : '这张图找全了';
  lineEl.textContent = S.line;
  lineEl.classList.toggle('is-ok', [...S.found].some((id) => c.answers.includes(id)) && !S.miss);
  dotsEl.innerHTML = CARDS.map((x, i) => `<i class="sp-dot${i === S.card ? ' is-now' : ''}${S.done.has(i) ? ' is-done' : ''}"></i>`).join('');
  $('#prev').disabled = S.card === 0;
  $('#next').disabled = S.card === CARDS.length - 1;
  noneBtn.hidden = !c.none;
  noneBtn.setAttribute('aria-pressed', String(S.found.has('none')));
}

// ---------- 点 ----------
function tap(id) {
  const c = card(), t = c.targets.find((x) => x.id === id);
  if (!t || t.target || S.found.has(id)) return;
  clearTimeout(S.timer);
  if (c.answers.includes(id)) {
    S.found.add(id);
    S.miss = '';
    S.line = t.found;
    S.done.add(S.card);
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
noneBtn.addEventListener('click', () => {
  const c = card();
  if (!c.none || S.found.has('none')) return;
  clearTimeout(S.timer);
  S.found.add('none');
  S.miss = '';
  S.line = NONE_LINE;
  S.done.add(S.card);
  render();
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
  window.__dbg = { S, CARDS, render, tap, go, heart, pt, sector, relation, KIND, frame };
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
  const segs = () => [...figEl.querySelectorAll('.sp-line')].map((l) => [Number(l.getAttribute('x1')), Number(l.getAttribute('y1')), Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))]);
  const distTo = (q, [x1, y1, x2, y2]) => {
    const ux = x2 - x1, uy = y2 - y1, L = ux * ux + uy * uy;
    const t = Math.max(0, Math.min(1, ((q[0] - x1) * ux + (q[1] - y1) * uy) / L));
    return Math.hypot(q[0] - x1 - ux * t, q[1] - y1 - uy * t);
  };
  // 教材图 2-17 的编号：上交点 1 右上、3 左上、7 左下、5 右下；下交点 2 右上、4 左上、8 左下、6 右下
  const STD = { 1: [0, 1, 1], 3: [0, -1, 1], 7: [0, -1, -1], 5: [0, 1, -1], 2: [1, 1, 1], 4: [1, -1, 1], 8: [1, -1, -1], 6: [1, 1, -1] };

  // ---------- 卡片本身 ----------
  check('六张图，每张的要求和要找的目标都对得上，每个目标点对、点错都有话说，只有最后一张要点「没有」', CARDS.length === 6 && CARDS.every((c) => c.task && c.note && c.start && c.targets.length >= 4 && c.answers.every((id) => c.targets.some((t) => t.id === id && t.found)) && c.targets.slice(1).every((t) => t.found && t.miss && t.label) && new Set(c.targets.map((t) => t.label)).size === c.targets.length && !!c.none === (c.answers.length === 0)) && CARDS[5].none);
  // 按教材图 2-17 的编号验一遍位置的算法：三类角各是哪几对
  const pairs = (k) => Object.keys(STD).map(Number).filter((j) => j !== k && relation(STD[k], STD[j]) === 'corr');
  check('位置的算法和教材一致：四对同位角', [1, 3, 5, 7].every((k) => pairs(k).join() === String(k + 1)) && pairs(2).join() === '1' && pairs(8).join() === '7', [1, 3, 5, 7, 2, 8].map((k) => k + ':' + pairs(k)).join(' '));
  const relPairs = (r) => Object.keys(STD).map(Number).flatMap((k) => Object.keys(STD).map(Number).filter((j) => j < k && relation(STD[k], STD[j]) === r).map((j) => `${j}${k}`)).sort().join('');
  check('位置的算法和教材一致：两对内错角 (2,7)(4,5)，两对同旁内角 (2,5)(4,7)', relPairs('alt') === '2745' && relPairs('co') === '2547', `内错角 ${relPairs('alt')} 同旁内角 ${relPairs('co')}`);
  check('同一个交点上：对顶角和邻补角分得清', relation(STD[1], STD[7]) === 'vertical' && relation(STD[1], STD[3]) === 'adjacent' && relation(STD[1], STD[5]) === 'adjacent' && relation(STD[2], STD[8]) === 'vertical');
  check('不同交点上的其余八对都不是三类角：∠1 和 ∠6、∠3 和 ∠8 等四对都在两条直线外侧，∠1 和 ∠4、∠3 和 ∠2 等四对一个在内一个在外', relPairs('ext') === '16183638' && relPairs('mixed') === '14235867', `外侧 ${relPairs('ext')} 一内一外 ${relPairs('mixed')}`);
  let bad = [];
  CARDS.slice(0, 5).forEach((c, ci) => {
    const want = c.targets.slice(1).filter((t) => relation(c.targets[0].ang, t.ang) === c.ask).map((t) => t.id);
    if (want.length !== 1 || want.join() !== c.answers.join()) bad.push(`${ci}:答案${c.answers}算${want}`);
    c.targets.slice(1).forEach((t) => {
      const rel = relation(c.targets[0].ang, t.ang);
      const tail = { corr: '是同位角。', alt: '是内错角。', co: '是同旁内角。', vertical: '是对顶角', adjacent: '是邻补角', ext: '的外侧', mixed: '一个在直线' }[rel];
      if (!t.found.startsWith(`∠${t.label} 和 ∠${c.targets[0].label}`) || !t.found.includes(tail)) bad.push(`${ci}:${t.label}:${rel}`);
    });
  });
  check('前五张：每张恰好一个答案，答案就是按位置算出来和题目同类的那一个；说的话和位置对得上', bad.length === 0, bad.slice(0, 5).join(' | '));
  check('前五张里同位角两道、内错角两道、同旁内角一道，题目给的角在四个不同的位置，有一张多画了一条线', CARDS.slice(0, 5).filter((c) => c.ask === 'corr').length === 2 && CARDS.slice(0, 5).filter((c) => c.ask === 'alt').length === 2 && CARDS.slice(0, 5).filter((c) => c.ask === 'co').length === 1 && new Set(CARDS.slice(0, 5).map((c) => c.targets[0].ang.join())).size === 4 && CARDS[1].draw().split('class="sp-line"').length === 5 && CARDS[0].draw().split('class="sp-line"').length === 4, CARDS.slice(0, 5).map((c) => c.targets[0].ang.join()).join(' '));

  // 画面：每个能点的角，图上都画着它的两条边；同一个交点上的范围不重叠；字都在画面里
  bad = [];
  let bad2 = [], bad3 = [];
  CARDS.forEach((c, ci) => {
    go(ci);
    const ls = segs();
    for (const t of c.targets) {
      const s = sector(t);
      for (const q of [pt(s.o, s.from, s.r * 0.8), pt(s.o, s.to, s.r * 0.8)]) if (Math.min(...ls.map((l) => distTo(q, l))) > 1) bad.push(`${ci}:${t.label}`);
    }
    for (const t of figEl.querySelectorAll('text')) {
      const x = Number(t.getAttribute('x')), w = t.textContent.length * 17;
      if (x - w / 2 < 4 || x + w / 2 > VW - 4 || Number(t.getAttribute('y')) < 12 || Number(t.getAttribute('y')) > VH - 2) bad3.push(`${ci}:${t.textContent}`);
    }
  });
  check('每个能点的角，图上都画着它的两条边', bad.length === 0, bad.slice(0, 6).join(' '));
  check('六张图的名字和编号都在画面里', bad3.length === 0, bad3.slice(0, 6).join(' '));
  // 同一个交点上的几个范围：按起点排一遍，任何时刻最多只有一个开着
  bad2 = [];
  CARDS.forEach((c, ci) => {
    go(ci);
    for (const o of [c.targets[0].o, c.targets[1].o]) {
      const ev = c.targets.filter((t) => t.o === o).map(sector).flatMap((s) => [[s.from, 1], [s.to, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let open = 0;
      for (const e of ev) {
        open += e[1];
        if (open > 1) bad2.push(`${ci}:${open}`);
      }
    }
  });
  check('同一个交点上的几个角的范围不重叠', bad2.length === 0, bad2.slice(0, 6).join(' '));
  check('题目给的角涂了颜色，别的角没有', CARDS.every((c, ci) => { go(ci); return el('t').classList.contains('is-target') && figEl.querySelectorAll('.is-target').length === 1 && !el('t').hasAttribute('tabindex'); }));

  // ---------- 第一张 ----------
  go(0);
  check('一打开是第一张：点出 ∠1 的同位角，还没有「没有」这个按钮', taskEl.textContent === '点出 ∠1 的同位角' && progEl.textContent === '已找到 0 个，还要找 1 个' && lineEl.textContent === CARDS[0].start && noneBtn.hidden && $('#prev').disabled && figEl.querySelectorAll('.sp-wedge').length === 5, taskEl.textContent + ' | ' + progEl.textContent);
  press(el('c3')); // 上交点左上：∠1 的邻补角
  check('点了 ∠1 旁边的角：说明它是邻补角，红一下', S.found.size === 0 && lineEl.textContent.includes('拼成一个平角，是邻补角') && el('c3').classList.contains('is-miss'), lineEl.textContent);
  press(el('c2')); // 上交点左下：∠1 的对顶角
  check('点了 ∠1 的对顶角：说明它是对顶角', S.found.size === 0 && lineEl.textContent.includes('是对顶角') && !lineEl.textContent.includes('，是同位角。'), lineEl.textContent);
  press(el('c1')); // 下交点左上：∠1 在两条直线外，这个角在里面
  check('点了下交点左上的角：说明一个在两条直线之间、一个在外侧', lineEl.textContent.includes('一个在直线 a、b 之间，一个在外侧'), lineEl.textContent);
  press(el('c0'));
  check('点了下交点右上的角：亮了，找全了，这张记成完成', S.found.has('c0') && el('c0').classList.contains('is-found') && el('c0').getAttribute('aria-pressed') === 'true' && progEl.textContent === '这张图找全了' && S.done.has(0) && lineEl.textContent.includes('各在 a、b 的同一方，是同位角') && !el('c2').classList.contains('is-miss'), progEl.textContent + ' | ' + lineEl.textContent);
  press(el('c0'));
  check('再点已经找对的角不重复计数', S.found.size === 1);
  realClick(heart(CARDS[0].targets[0]));
  check('点题目给的 ∠1 没有反应', S.found.size === 1 && !S.miss);

  // ---------- 第二张：歪着放的，键盘 ----------
  press($('#next'));
  check('第二张：点出 ∠2 的内错角，上一张亮着的角不带过来', S.card === 1 && taskEl.textContent === '点出 ∠2 的内错角' && S.found.size === 0 && !figEl.querySelector('.is-found') && figEl.querySelectorAll('.sp-wedge').length === 6, taskEl.textContent);
  el('c3').focus();
  el('c3').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  check('键盘：在 b、n 交点左下的角上按回车：它是同位角，不算', lineEl.textContent.includes('是同位角') && S.found.size === 0, lineEl.textContent);
  el('c1').dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  check('点了 b、n 交点左上的角：同旁内角', lineEl.textContent.includes('是同旁内角'), lineEl.textContent);
  el('c4').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  check('点了 ∠2 的对顶角：说明它是对顶角', lineEl.textContent.includes('是对顶角'), lineEl.textContent);
  el('c0').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  check('点了 b、n 交点右上的角：内错角，亮了', S.found.has('c0') && lineEl.textContent.includes('各在截线 n 的两旁，是内错角') && S.done.has(1), lineEl.textContent);
  press($('#redo'));
  check('重找：这张清空，别的不动', S.card === 1 && S.found.size === 0 && !figEl.querySelector('.is-found') && S.done.has(0), progEl.textContent);

  // ---------- 第三到第五张：真实指针，先点错再点对 ----------
  const trail = [];
  for (let ci = 2; ci < 5; ci++) {
    go(ci);
    const c = CARDS[ci];
    const wrong = c.targets.slice(1).find((t) => !c.answers.includes(t.id));
    realClick(heart(wrong));
    if (!el(wrong.id).classList.contains('is-miss') || !lineEl.textContent) trail.push(`${ci}:点错没反应`);
    const right = c.targets.find((t) => t.id === c.answers[0]);
    if (!right) {
      trail.push(`${ci}:这张没有答案`);
      continue;
    }
    const hit = realClick(heart(right));
    const got = hit && hit.closest ? (hit.closest('[data-id]') || {}).dataset : null;
    if (!got || got.id !== right.id) trail.push(`${ci}:点到的是 ${hit && hit.tagName}`);
    if (!S.found.has(right.id) || progEl.textContent !== '这张图找全了' || !S.done.has(ci)) trail.push(`${ci}:${progEl.textContent}`);
  }
  check('第三、四、五张：真实指针先点错再点对，都找全', trail.length === 0, trail.slice(0, 5).join(' '));

  // ---------- 第六张：一个也没有 ----------
  go(5);
  check('第六张：点出 ∠1 的同位角，「没有」亮出来了', taskEl.textContent === '点出 ∠1 的同位角' && !noneBtn.hidden && progEl.textContent === '还没有找' && lineEl.textContent === CARDS[5].start, taskEl.textContent + ' | ' + progEl.textContent);
  const look = realClick(heart(CARDS[5].targets[1]));
  check('点了看着位置相同的 ∠2：说明截 a 的是 l、截 b 的是 m', look && S.found.size === 0 && lineEl.textContent.includes('截 a 的是 l，截 b 的是 m') && el('c0').classList.contains('is-miss'), lineEl.textContent);
  realClick(heart(CARDS[5].targets[4]));
  check('点了 ∠1 的对顶角：说明它是对顶角', lineEl.textContent.includes('是对顶角'), lineEl.textContent);
  press(noneBtn);
  check('按「没有」：找全了，说 a、b 没有被同一条直线所截', S.found.has('none') && progEl.textContent === '这张图找全了' && S.done.has(5) && lineEl.textContent === NONE_LINE && noneBtn.getAttribute('aria-pressed') === 'true' && !el('c0').classList.contains('is-miss'), lineEl.textContent);
  check('最后一张：下一张不能按', $('#next').disabled && !$('#prev').disabled);
  press($('#prev'));
  check('回到第五张：「没有」收起', S.card === 4 && noneBtn.hidden);

  // 每个目标在画面上都点得到（没有别的元素盖着）
  bad = [];
  CARDS.forEach((c, ci) => {
    go(ci);
    for (const t of c.targets.slice(1)) {
      const [cx, cy] = toPx(heart(t));
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || !hit.closest('[data-id]') || hit.closest('[data-id]').dataset.id !== t.id) bad.push(`${ci}:${t.label}`);
    }
  });
  check('六张图的每个目标，按在正中上都落到它自己身上', bad.length === 0, bad.slice(0, 6).join(' '));
  go(0);
  realClick([30, 310]);
  check('点在图外空白处没有反应', S.found.size === 0 && S.line === CARDS[0].start, S.line);
  press($('#prev'));
  check('第一张上按上一张不动', S.card === 0);

  // 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素）
  go(5);
  if (window.innerWidth >= 720) {
    mainEl.style.width = '720px';
    const ok = fits();
    const btnW = Math.min(...[...document.querySelectorAll('.sp-actions button')].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect().width));
    mainEl.style.width = '';
    check('嵌进课页的宽度（720 像素）：题目和四个按钮不横向溢出，按钮放得下两个字', ok && btnW > 50, `${document.querySelector('.sp-stage').clientWidth} 按钮 ${btnW.toFixed(0)}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  go(0);
  return { checks };
});
