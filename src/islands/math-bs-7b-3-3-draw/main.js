// 摸一摸：北师大版七年级下册第三章第 3 节「动手」里的小件。袋里 5 个球除颜色外都相同，摸出一个、放回去再摸，
// 表里按球记着每个球被摸到的次数和频率，横条图跟着长：次数少时长短不齐，次数多了每个球的频率都稳在 1/5 附近。
// 等可能的是每一个球，不是每一种颜色，所以摸到红球的概率是 2/5。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不做动画，摸完直接落到结果上
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 两袋球：balls 里 c 是颜色（- 是不涂色），n 是号码；ev 是要算概率的那个事件：包含哪几个球（从 0 数） */
const BAGS = {
  color: {
    name: '2 红 3 白',
    balls: [{ n: '1', c: '红' }, { n: '2', c: '红' }, { n: '3', c: '白' }, { n: '4', c: '白' }, { n: '5', c: '白' }],
    ev: { name: '摸到红球', idx: [0, 1] },
    headline: '还没有摸。每个球被摸到的可能性一样大吗？红球和白球呢？',
  },
  num: {
    name: '1 到 5 号',
    balls: [{ n: '1', c: '-' }, { n: '2', c: '-' }, { n: '3', c: '-' }, { n: '4', c: '-' }, { n: '5', c: '-' }],
    ev: { name: '摸到 1 到 3 号球', idx: [0, 1, 2] },
    headline: '还没有摸。每个球被摸到的可能性一样大吗？',
  },
};
const FILL = { 红: 'sw-r', 白: 'sw-w', '-': 'sw-n' };
/** 袋子里五个球的位置（袋子图自己的坐标） */
const POS = [[40, 54], [60, 54], [80, 54], [50, 82], [70, 82]];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** m/n 写成最简分数（n 是 1 就只写 m） */
const frac = (m, n) => {
  const g = gcd(m, n);
  return `${m / g}/${n / g}`;
};

// ---------- 界面上的几块 ----------
const objEl = $('#obj'), nowEl = $('#now'), getEl = $('#get'), noteEl = $('#note'), chartEl = $('#chart'), rowsEl = $('#rows');
const colorBtn = $('#pick-color'), numBtn = $('#pick-num'), oneBtn = $('#one'), tenBtn = $('#ten'), hundredBtn = $('#hundred'), clearBtn = $('#clear');
const BTN = [colorBtn, numBtn, oneBtn, tenBtn, hundredBtn, clearBtn];

// ---------- 状态 ----------
let which = 'color';
/** 每一次摸到的是第几个球（从 0 数） */
const seq = [];
let busy = false;
/** 随机数：自测时换成定死的 */
let rand = Math.random;
const bag = () => BAGS[which];
const counts = () => {
  const c = Array(5).fill(0);
  for (const i of seq) c[i] += 1;
  return c;
};
/** 写成 0.6、0.605 这样的数；整数不带小数点 */
const dec = (x, d = 3) => (Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d).toFixed(d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');

// ---------- 袋子 ----------
/** 一个球：涂色（不涂色的球是纸色的）、一圈边、号码 */
function ballSvg(i, x, y) {
  const it = bag().balls[i];
  return `<g class="tp-ball"><circle cx="${x}" cy="${y}" r="11" class="${FILL[it.c]}"/><circle cx="${x}" cy="${y}" r="11" class="sw-rim"/><text x="${x}" y="${y + 4}" class="${it.c === '-' ? 'sw-bt' : 'sw-t'}">${it.n}</text></g>`;
}
/** 画袋子和里面的五个球；袋口上留一个空位（#out），摸出来的球画在那里 */
function drawBag() {
  const b = bag();
  const parts = ['<rect x="52" y="0" width="16" height="12" rx="3" class="sq"/>', '<path d="M42 11 C18 30 20 96 34 116 Q60 130 86 116 C100 96 102 30 78 11 Z" class="sq"/>'];
  b.balls.forEach((_, i) => parts.push(ballSvg(i, POS[i][0], POS[i][1])));
  parts.push('<g id="out" class="tp-out"></g>');
  objEl.innerHTML = `<svg viewBox="-4 -24 128 158" role="img" aria-label="一个袋子，里面装着 ${b.name}${b.balls[0].c === '-' ? '球' : '的球'}">${parts.join('')}</svg>`;
}
/** 摸出来的球从袋子口升上来。时长 0 就直接放好 */
function showOut(idx, ms, done) {
  const g = $('#out');
  if (!g) return done();
  g.dataset.ball = String(idx);
  g.innerHTML = ballSvg(idx, 60, -2);
  if (INSTANT || reduceMotion || ms <= 0) {
    g.classList.add('is-out');
    return done();
  }
  // 先落回袋口里，再升上来
  g.classList.remove('is-out');
  void g.getBoundingClientRect();
  setTimeout(() => {
    g.classList.add('is-out');
    done();
  }, ms);
}

// ---------- 表、横条图、几行字 ----------
function render() {
  const b = bag(), n = seq.length, c = counts();
  const m = b.ev.idx.reduce((s, i) => s + c[i], 0);
  rowsEl.innerHTML = b.balls.map((it, i) => `<tr><td>${it.n} 号球${it.c === '-' ? '' : `（${it.c}）`}</td><td>${c[i]}</td><td>${n ? dec(c[i] / n) : '—'}</td><td>1/5</td></tr>`).join('') + `<tr class="tp-ev"><td>${b.ev.name}</td><td>${m}</td><td>${n ? dec(m / n) : '—'}</td><td>${frac(b.ev.idx.length, 5)}</td></tr>`;
  getEl.textContent = n ? `${b.ev.name} ${m} 次，频率 ${dec(m / n)}` : '';
  drawChart(c, n);
  noteEl.innerHTML = rs(note(n, c));
}
/** 五根横条是五个球的频率（轴从 0 到 1），一道竖虚线是每个球的概率 1/5：横条的右头都往这道线靠 */
function drawChart(c, n) {
  const b = bag(), ax = 72, L = 300, rowH = 22, y0 = 28, barH = 14, right = 412;
  const ref = ax + L / 5;
  const parts = [`<text x="0" y="12" class="tp-lab" style="text-anchor:start">频率</text>`, `<text x="${ref}" y="12" class="tp-rl">每个球的概率 1/5</text>`, `<line x1="${ref}" y1="${y0 - 8}" x2="${ref}" y2="${y0 + 5 * rowH - 6}" class="tp-ref"/>`];
  b.balls.forEach((it, i) => {
    const y = y0 + i * rowH, w = n ? (c[i] / n) * L : 0;
    parts.push(`<text x="${ax - 8}" y="${y + barH - 3}" class="tp-lab">${it.n} 号球</text>`);
    // 还没有摸时长度是 0，只剩一道边线，像轴上的一个刻度
    parts.push(`<rect x="${ax}" y="${y}" width="${num(w)}" height="${barH}" class="tp-bar ${it.c === '-' ? 'is-plain' : `is-${it.c === '红' ? 'red' : 'white'}`}"/>`);
    if (n) parts.push(`<text x="${ax + num(w) + 5}" y="${y + barH - 3}" class="tp-val">${dec(c[i] / n)}</text>`);
  });
  const ay = y0 + 5 * rowH - 6;
  parts.push(`<line x1="${ax}" y1="${ay}" x2="${ax + L}" y2="${ay}" class="tp-ax"/>`);
  for (const t of [0, 0.5, 1]) parts.push(`<text x="${ax + t * L}" y="${ay + 15}" class="tp-tick">${dec(t)}</text>`);
  chartEl.innerHTML = `<svg viewBox="-2 -2 ${right} ${ay + 24}" role="img" aria-label="五个球被摸到的频率的横条图，虚线是每个球的概率 1/5">${parts.join('')}</svg>`;
}
const num = (x) => Math.round(x * 100) / 100;
/** 提示：按摸了多少次说不同的话，二百次以上用「∵ …，∴ …」说概率 */
function note(n, c) {
  const b = bag();
  if (n === 0) return '先猜一猜：五个球被摸到的次数会一样多吗？摸了再看。';
  if (n < 40) return `才摸了 ${n} 次，五个球有的多、有的少：次数少时，频率还不稳定。`;
  if (n < 200) return `摸了 ${n} 次，横条还不齐。多摸一些，看它停在哪里。`;
  const m = b.ev.idx.reduce((s, i) => s + c[i], 0);
  return `∵ 袋里 5 个球除颜色外都相同，每个球被摸到的可能性相同，${b.ev.name}包含 ${b.ev.idx.length} 种结果，∴ P(${b.ev.name}) = ${frac(b.ev.idx.length, 5)}；摸了 ${n} 次，频率 ${dec(m / n)}，在 ${frac(b.ev.idx.length, 5)} 附近。`;
}
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}

// ---------- 摸 ----------
function setBusy(on) {
  busy = on;
  for (const x of BTN) x.disabled = on;
}
/** 摸 count 次：一次一次摸，每一次都记进表里、画到横条上 */
function draw(count) {
  if (busy) return;
  setBusy(true);
  // 结果先一次定下来：横条画到哪里就是哪里的频率
  const results = Array.from({ length: count }, () => Math.floor(rand() * 5));
  const from = seq.length;
  const single = count === 1;
  const still = INSTANT || reduceMotion;
  // 一次一次升上来（摸一个慢一点，摸十个快一点）；摸一百次不一个个升，横条一段一段长；自测和减少动效时全部立刻完成
  const stepMs = still ? 0 : single ? 420 : count <= 10 ? 120 : 0;
  let i = 0;
  const step = () => {
    const r = results[i];
    seq.push(r);
    i += 1;
    const n = seq.length, b = bag();
    if (single) {
      const it = b.balls[r];
      nowEl.innerHTML = `第 ${n} 次：摸到 <span class="tp-nw">${it.n} 号球${it.c === '-' ? '' : `（${it.c}）`}</span>。`;
    } else if (n === from + count) {
      nowEl.innerHTML = b.balls[0].c === '-' ? `第 ${from + 1} 到 ${n} 次：<span class="tp-nw">摸到 1 到 3 号球</span> ${results.filter((k) => k <= 2).length} 次，<span class="tp-nw">4、5 号球</span> ${results.filter((k) => k >= 3).length} 次。` : `第 ${from + 1} 到 ${n} 次：<span class="tp-nw">摸到红球</span> ${results.filter((k) => k < 2).length} 次，<span class="tp-nw">摸到白球</span> ${results.filter((k) => k >= 2).length} 次。`;
    }
    render();
    if (i < count) {
      if (stepMs) showOut(results[i], stepMs, step);
      else if (still) step();
      else setTimeout(step, 12);
    } else {
      showOut(r, stepMs, () => setBusy(false));
    }
  };
  step();
}
function switchTo(w) {
  if (busy || w === which) return;
  which = w;
  seq.length = 0;
  for (const [x, k] of [[colorBtn, 'color'], [numBtn, 'num']]) {
    x.classList.toggle('is-on', k === w);
    x.setAttribute('aria-pressed', String(k === w));
  }
  nowEl.textContent = bag().headline;
  getEl.textContent = '';
  drawBag();
  render();
}
function clearAll() {
  if (busy) return;
  seq.length = 0;
  nowEl.textContent = bag().headline;
  getEl.textContent = '';
  drawBag();
  render();
}

// ---------- 事件 ----------
colorBtn.addEventListener('click', () => switchTo('color'));
numBtn.addEventListener('click', () => switchTo('num'));
oneBtn.addEventListener('click', () => draw(1));
tenBtn.addEventListener('click', () => draw(10));
hundredBtn.addEventListener('click', () => draw(100));
clearBtn.addEventListener('click', clearAll);

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
clearAll();

// 留一个口给自测和截图摆位：定死随机数、直接摸、读状态
const api = {
  draw, clearAll, switchTo, setRand: (r) => (rand = r), busy: () => busy,
  state: () => {
    const c = counts(), n = seq.length, b = bag();
    const m = b.ev.idx.reduce((s, i) => s + c[i], 0);
    const rows = [...rowsEl.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => td.textContent));
    const bars = [...chartEl.querySelectorAll('rect.tp-bar')].map((r) => Number(r.getAttribute('width')));
    return { which, seq: [...seq], n, c, m, rows, now: nowEl.textContent, get: getEl.textContent, note: noteEl.textContent, bars, out: $('#out')?.dataset.ball, ref: chartEl.querySelector('.tp-ref')?.getAttribute('x1') };
  },
};
if (Q.has('pv') || INSTANT) {
  window.__draw = api;
  if (Q.has('pv')) {
    // ?pv=1&n=400&bag=num：定死的随机数摸 n 次，截图用
    let seed = 27;
    rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    if (Q.get('bag') === 'num') switchTo('num');
    draw(Math.max(1, Math.min(4000, Number(Q.get('n')) || 1)));
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  /** 一个能复现的随机数 */
  const seeded = (s0) => {
    let s = s0;
    return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  };
  const count = (html, re) => (html.match(re) || []).length;
  const st = () => api.state();
  const L = 300, AX = 72;
  const barsOk = (s) => s.bars.length === 5 && s.c.every((k, i) => Math.abs(s.bars[i] - (s.n ? (k / s.n) * L : 0)) < 0.011);

  // ---------- 开局 ----------
  const bagSvg = objEl.querySelector('svg').outerHTML;
  check('袋子照课文的图 3-5 画：五个球，1、2 号红，3、4、5 号白，都写着号码', count(bagSvg, /class="sw-r"/g) === 2 && count(bagSvg, /class="sw-w"/g) === 3 && ['>1<', '>2<', '>3<', '>4<', '>5<'].every((t) => bagSvg.includes(t)) && count(bagSvg, /class="sw-rim"/g) === 5 && objEl.querySelector('svg').getAttribute('aria-label').includes('2 红 3 白'), bagSvg.slice(0, 120));
  let s0 = st();
  check('开局：表里五行每个球 0 次、频率 —、概率 1/5，第六行是摸到红球 0 次、概率 2/5；五根横条是 0 长', s0.rows.length === 6 && s0.rows.slice(0, 5).every((r, i) => r[0] === `${i + 1} 号球（${i < 2 ? '红' : '白'}）` && r[1] === '0' && r[2] === '—' && r[3] === '1/5') && s0.rows[5].join() === '摸到红球,0,—,2/5' && s0.bars.length === 5 && s0.bars.every((w) => w === 0) && !s0.out, JSON.stringify(s0.rows));
  check('横条图上有一道竖虚线在 1/5 的位置，写着「每个球的概率 1/5」；开局说的是「还没有摸」、提示说先猜一猜', Math.abs(Number(s0.ref) - (AX + L / 5)) < 0.01 && chartEl.textContent.includes('每个球的概率 1/5') && nowEl.textContent === BAGS.color.headline && s0.note.startsWith('先猜一猜') && !api.busy() && !oneBtn.disabled, `${s0.ref} ${s0.note}`);
  check('没有摸出来过的球：袋口上没有球', !objEl.querySelector('#out .tp-ball'), objEl.innerHTML.slice(-200));

  // ---------- 摸一个 ----------
  rand = seeded(11);
  oneBtn.click();
  let s1 = st();
  const b1 = s1.seq[0];
  check('按「摸一个」：记录多了 1 次，摸到的那个球 1 次、频率 1，别的 0 次、频率 0', s1.n === 1 && s1.c[b1] === 1 && s1.c.reduce((a, b) => a + b, 0) === 1 && s1.rows[b1][1] === '1' && s1.rows[b1][2] === '1' && s1.rows.filter((r, i) => i !== b1 && i < 5).every((r) => r[1] === '0' && r[2] === '0'), JSON.stringify(s1.rows));
  check('第六行是红球那两行的和：摸到的若是 1、2 号球就是 1 次、频率 1，否则 0 次', s1.rows[5][1] === String(b1 < 2 ? 1 : 0) && s1.rows[5][2] === String(b1 < 2 ? 1 : 0) && s1.get === `摸到红球 ${b1 < 2 ? 1 : 0} 次，频率 ${b1 < 2 ? 1 : 0}`, `${s1.rows[5]} ${s1.get}`);
  check('话说的是第 1 次摸到几号球，袋口画着这个球', s1.now === `第 1 次：摸到 ${b1 + 1} 号球（${b1 < 2 ? '红' : '白'}）。` && s1.out === String(b1) && count(objEl.innerHTML, /class="sw-rim"/g) === 6, `${s1.now} ${s1.out}`);
  check('横条：摸到的那个球拉满，别的 0 长', barsOk(s1) && Math.abs(s1.bars[b1] - L) < 0.01, JSON.stringify(s1.bars));

  // ---------- 摸的时候按不动 ----------
  setBusy(true);
  const n0 = st().n;
  oneBtn.click(); tenBtn.click(); hundredBtn.click(); clearBtn.click(); numBtn.click(); colorBtn.click();
  check('摸的时候按钮都按不动，次数不变', st().n === n0 && BTN.every((x) => x.disabled));
  setBusy(false);

  // ---------- 摸十个 ----------
  rand = seeded(5);
  tenBtn.click();
  let s10 = st();
  check('按「摸十个」：记录多了十个，表里每行的次数加起来是 11', s10.n === 11 && s10.seq.length === 11 && s10.rows.slice(0, 5).map((r) => Number(r[1])).reduce((a, b) => a + b, 0) === 11 && s10.c.reduce((a, b) => a + b, 0) === 11, `${s10.n} ${JSON.stringify(s10.c)}`);
  check('每一行的频率等于这一行的次数除以 11（三位小数）', s10.rows.slice(0, 5).every((r, i) => r[2] === dec(s10.c[i] / 11)) && s10.rows[5][2] === dec(s10.m / 11) && s10.get === `摸到红球 ${s10.m} 次，频率 ${dec(s10.m / 11)}`, JSON.stringify(s10.rows));
  check('五根横条的长度就是五个球的频率（从画出来的长度读回来重算）', barsOk(s10), JSON.stringify(s10.bars));
  const red10 = s10.seq.slice(1).filter((k) => k < 2).length;
  check('摸十个说的话：第 2 到 11 次，红球几次、白球几次', s10.now.startsWith('第 2 到 11 次：') && s10.now.includes(`摸到红球 ${red10} 次，摸到白球 ${10 - red10} 次。`) && s10.out === String(s10.seq[10]), s10.now);
  check('没到四十次，提示说次数少、频率还不稳定', s10.note.startsWith('才摸了 11 次'), s10.note);

  // ---------- 摸一百次 ----------
  rand = seeded(23);
  hundredBtn.click();
  let s100 = st();
  check('按「摸一百次」：记录多了 100 个，表里 111 次', s100.n === 111 && s100.c.reduce((a, b) => a + b, 0) === 111 && barsOk(s100), `${s100.n}`);
  check('四十次以上、二百次以下，提示说横条还不齐', s100.note.startsWith('摸了 111 次，横条还不齐'), s100.note);
  check('图上每根横条的右头写着这个球的频率，左边写着几号球；轴上标着 0、0.5、1', [...chartEl.querySelectorAll('.tp-val')].map((t) => t.textContent).join() === s100.c.map((k) => dec(k / 111)).join() && [...chartEl.querySelectorAll('.tp-lab')].map((t) => t.textContent).join() === '频率,1 号球,2 号球,3 号球,4 号球,5 号球' && [...chartEl.querySelectorAll('.tp-tick')].map((t) => t.textContent).join() === '0,0.5,1', chartEl.textContent);

  // ---------- 二百次以上 ----------
  rand = seeded(31);
  api.draw(400);
  let s500 = st();
  check('摸到五百多次：提示用「∵ …，∴ …」说概率，说的次数、事件和表里一样', s500.n === 511 && s500.note.includes('∵ 袋里 5 个球除颜色外都相同') && s500.note.includes('∴ P(摸到红球) = 2/5') && s500.note.includes(`摸了 511 次，频率 ${dec(s500.m / 511)}`) && s500.rows[5][3] === '2/5', s500.note);
  check('每个球的频率都在 1/5 附近（0.12 到 0.28 之间），横条差不多齐', s500.c.every((k) => k / 511 > 0.12 && k / 511 < 0.28) && barsOk(s500), JSON.stringify(s500.c));

  // ---------- 重新开始、换袋子 ----------
  clearBtn.click();
  let sc0 = st();
  check('按「重新开始」：表回到 0，横条 0 长，袋口没有球，话回到开局', sc0.rows.slice(0, 5).every((r) => r[1] === '0' && r[2] === '—') && sc0.bars.every((w) => w === 0) && !sc0.out && nowEl.textContent === BAGS.color.headline, JSON.stringify(sc0.rows));
  rand = seeded(9);
  numBtn.click();
  let sn = st();
  check('换成 1 到 5 号：五个球不涂色、写着号码，表清零，第六行是「摸到 1 到 3 号球」、概率 3/5', sn.which === 'num' && sn.n === 0 && count(objEl.innerHTML, /class="sw-n"/g) === 5 && count(objEl.innerHTML, /class="sw-r"/g) === 0 && sn.rows[0].join() === '1 号球,0,—,1/5' && sn.rows[5].join() === '摸到 1 到 3 号球,0,—,3/5' && nowEl.textContent === BAGS.num.headline && numBtn.classList.contains('is-on') && !colorBtn.classList.contains('is-on'), JSON.stringify(sn.rows));
  hundredBtn.click();
  let sn100 = st();
  const small = sn100.c[0] + sn100.c[1] + sn100.c[2];
  check('摸一百次：第六行是 1、2、3 号球三行的和', sn100.n === 100 && sn100.m === small && sn100.rows[5][1] === String(small) && sn100.rows[5][2] === dec(small / 100) && sn100.get === `摸到 1 到 3 号球 ${small} 次，频率 ${dec(small / 100)}`, `${sn100.rows[5]} ${sn100.get}`);
  check('摸一百次说的话：1 到 3 号球几次、4、5 号球几次', sn100.now.startsWith('第 1 到 100 次：') && sn100.now.includes(`摸到 1 到 3 号球 ${small} 次，4、5 号球 ${100 - small} 次。`), sn100.now);
  rand = seeded(41);
  api.draw(150);
  check('二百次以上：提示说的是 1 到 3 号球、3/5', st().n === 250 && st().note.includes('∴ P(摸到 1 到 3 号球) = 3/5') && st().note.includes('在 3/5 附近'), st().note);
  clearBtn.click();
  colorBtn.click();
  check('换回 2 红 3 白：又是它的开局', st().which === 'color' && st().n === 0 && nowEl.textContent === BAGS.color.headline && st().rows[5][3] === '2/5');

  // ---------- 版面 ----------
  const fitAll = (width) => {
    // 窗口本身比要模拟的宽度窄（手机宽）时模拟不了，那一遍不量
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, tp = $('#tp');
    const prev = [root.style.width, tp.style.width, tp.style.margin, root.style.fontSize];
    if (width) {
      // 嵌在课页里时窗口就是 iframe：宽是课页栏的宽，根字号按它算下来是 15 像素
      Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    }
    const bad = [];
    // 模拟嵌入时把 html 定窄了，html 自己的 scrollWidth 还是窗口宽：内容有没有伸出去看 body 的；窗口本身溢不溢出看 html 的
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const r = tp.getBoundingClientRect();
    for (const el of [...document.querySelectorAll('.tp-table, .tp-btns, .tp-obj svg, .tp-now, .tp-get, .tp-note, #chart svg')]) {
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of liveButtons()) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    // 表格里每格的字没伸出格子，一列的数对得齐（居中）
    for (const td of document.querySelectorAll('.tp-table td')) if (td.scrollWidth > td.clientWidth + 1) bad.push(`表格里「${td.textContent}」伸出格子`);
    // 图上的字都在图里、两两不叠（不同宽窄下图的大小在变，这里只按现在的窗口量）
    const svg = chartEl.querySelector('svg');
    if (svg) {
      const vb = svg.viewBox.baseVal;
      const ts = [...svg.querySelectorAll('text')];
      [...ts].forEach((t) => {
        const b = t.getBBox();
        if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) bad.push(`图上的「${t.textContent}」伸出图`);
      });
      for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
        const a = ts[i].getBBox(), c = ts[j].getBBox();
        if (a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height) bad.push(`图上的「${ts[i].textContent}」和「${ts[j].textContent}」叠在一起`);
      }
    }
    [root.style.width, tp.style.width, tp.style.margin, root.style.fontSize] = prev;
    return bad;
  };
  const liveButtons = () => [...document.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  rand = seeded(77);
  api.draw(400); // 横条最长、数最多的时候量版面
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下（摸了四百次），袋子、按钮、表、横条图和几行字都在小件里，字没伸出按钮和格子，图上的字没叠', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  check('六个按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  rand = Math.random;
  clearAll();
  return { checks };
});
