// 抛一抛：北师大版七年级下册第三章第 2 节「动手」里的小件。抛一个瓶盖或一枚硬币，落地以后哪一面朝上记一次，
// 表里是试验总次数、向上的次数和频率，折线图跟着长：次数少时上蹿下跳，次数多了平下来，稳定在一个常数附近。
// 瓶盖、硬币和折线图和课文线稿用同一份画法（src/islands/_shared/chance.js）。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不做动画，抛完直接落到结果上
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 抛什么：p 是向上落地的可能性（这个瓶盖的盖口轻、顶面重，向上落地的可能性大一些） */
const OBJ = {
  cap: { name: '瓶盖', kind: 'cap', up: '盖口向上', down: '盖口向下', p: 0.6, headline: '还没有抛。盖口向上和盖口向下的可能性一样大吗？' },
  coin: { name: '硬币', kind: 'coin', up: '正面朝上', down: '正面朝下', p: 0.5, headline: '还没有抛。正面朝上和正面朝下的可能性一样大吗？' },
};
/** 横轴最多画到多少次：次数多了就换大一档，前一档的折线被压扁，看起来像镜头往后拉 */
const TIERS = [
  { xmax: 40, ticks: [10, 20, 30, 40] },
  { xmax: 100, ticks: [20, 40, 60, 80, 100] },
  { xmax: 200, ticks: [50, 100, 150, 200] },
  { xmax: 400, ticks: [100, 200, 300, 400] },
  { xmax: 1000, ticks: [250, 500, 750, 1000] },
  { xmax: 2000, ticks: [500, 1000, 1500, 2000] },
  { xmax: 4000, ticks: [1000, 2000, 3000, 4000] },
];
const tierOf = (n) => TIERS.find((t) => n <= t.xmax) ?? TIERS[TIERS.length - 1];
/** 第 n 次要不要在折线上记一个点：前 400 次每次都记，以后每 4 次记一个 */
const recorded = (n) => n <= 400 || n % 4 === 0;

// ---------- 界面上的几块 ----------
const objEl = $('#obj'), nowEl = $('#now'), getEl = $('#get'), noteEl = $('#note'), chartEl = $('#chart');
const nEl = $('#n'), mEl = $('#m'), dEl = $('#d'), fEl = $('#f');
const capBtn = $('#pick-cap'), coinBtn = $('#pick-coin'), oneBtn = $('#one'), tenBtn = $('#ten'), hundredBtn = $('#hundred'), clearBtn = $('#clear');

// ---------- 状态 ----------
let which = 'cap';
/** 每一次的结果：1 是向上，0 是向下 */
const seq = [];
let busy = false;
/** 随机数：自测时换成定死的 */
let rand = Math.random;
const ups = (k = seq.length) => seq.slice(0, k).reduce((a, b) => a + b, 0);
const freqAt = (k) => (k ? ups(k) / k : 0);
/** 写成 0.6、0.605 这样的数 */
const dec = (x, d = 3) => (Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d).toFixed(d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); // 先四舍五入再写，0.575 不会写成 0.57

// ---------- 物件 ----------
const obj = () => OBJ[which];
/** 把物件画成向上或者向下的那一面 */
function drawObj(face) {
  const o = obj();
  // 只画物件，不在底下写字（物件放得很大，字跟着放大会压到别的东西上）；落在哪一面写在右边的话里
  const { svg, box } = chanceSvg(o.kind, face === 'up' ? { up: '' } : { down: '' });
  const pad = 4;
  objEl.innerHTML = `<svg viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" role="img" aria-label="${o.name}：${face === 'up' ? o.up : o.down}">${svg}</svg>`;
  objEl.dataset.face = face;
}

// ---------- 表、折线图、几行字 ----------
function render() {
  const o = obj(), n = seq.length, m = ups();
  nEl.textContent = n;
  mEl.textContent = m;
  dEl.textContent = n - m;
  fEl.textContent = n ? dec(freqAt(n)) : '—';
  // 折线：只画记了点的那些次
  const ns = [], vals = [];
  for (let k = 1; k <= n; k++) if (recorded(k)) {
    ns.push(k);
    vals.push(freqAt(k));
  }
  if (ns.length) {
    const t = tierOf(n);
    const { svg, box } = chanceSvg('freq', { n: ns.join(','), vals: vals.map((v) => v.toFixed(4)).join(','), xmax: t.xmax, ticks: t.ticks.join(','), ylabel: `${o.up}的频率`, mark: ns.length, dots: '0' });
    chartEl.innerHTML = `<svg viewBox="${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}" role="img" aria-label="${o.up}的频率的折线图，一共抛了 ${n} 次，频率 ${dec(freqAt(n))}">${svg}</svg>`;
  } else {
    // 还没有抛：只画两根轴
    const t = TIERS[0];
    const { svg, box } = chanceSvg('freq', { n: '1', vals: '0', upto: 0, xmax: t.xmax, ticks: t.ticks.join(','), ylabel: `${o.up}的频率` });
    chartEl.innerHTML = `<svg viewBox="${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}" role="img" aria-label="${o.up}的频率的折线图，还没有抛">${svg}</svg>`;
  }
  noteEl.innerHTML = rs(note(n, m));
}
/** 提示：按抛了多少次说不同的话，二百次以上用「∵ …，∴ …」估概率 */
function note(n, m) {
  const o = obj();
  if (n === 0) return `先猜一猜：${o.up}和${o.down}的可能性一样大吗？抛了再看。`;
  if (n < 40) return `才抛了 ${n} 次，折线上蹿下跳：次数少时，频率还不稳定。`;
  if (n < 200) return `抛了 ${n} 次，折线还在摆动。多抛一些，看它停在哪里。`;
  // 稳下来的常数：最后一段（至少二十个点）的频率的平均数，保留两位小数
  const from = Math.max(1, n - Math.max(20, Math.floor(n / 5)));
  let s = 0, c = 0;
  for (let k = from; k <= n; k++) {
    s += freqAt(k);
    c++;
  }
  const est = (s / c).toFixed(2).replace(/0$/, '');
  return `∵ 抛了 ${n} 次，${o.up} ${m} 次，频率是 ${dec(freqAt(n))}，最近这些次的频率都在 ${est} 附近摆动，∴ 估计${o.up}的概率约为 ${est}。`;
}
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}

// ---------- 抛 ----------
function setBusy(on) {
  busy = on;
  for (const b of [capBtn, coinBtn, oneBtn, tenBtn, hundredBtn, clearBtn]) b.disabled = on;
}
/** 抛一次的动画：物件翻一个跟头落下来。时长 0 就直接落 */
function flip(ms, face, done) {
  if (INSTANT || reduceMotion || ms <= 0) {
    drawObj(face);
    return done();
  }
  objEl.classList.remove('is-tossing');
  void objEl.offsetWidth;
  objEl.style.setProperty('--flip-ms', `${ms}ms`);
  objEl.classList.add('is-tossing');
  setTimeout(() => {
    objEl.classList.remove('is-tossing');
    drawObj(face);
    done();
  }, ms);
}
/** 抛 count 次：一次一次落，每一次都记进表里、画到折线上 */
function toss(count) {
  if (busy) return;
  setBusy(true);
  // 结果先一次定下来：折线画到哪里就是哪里的频率
  const results = Array.from({ length: count }, () => (rand() < obj().p ? 1 : 0));
  const from = seq.length;
  const single = count === 1;
  // 一次一次翻跟头（抛一次慢一点，抛十次快一点）；抛一百次不一个个翻，折线一段一段长；自测和减少动效时全部立刻完成
  const still = INSTANT || reduceMotion;
  const stepMs = still ? 0 : single ? 650 : count <= 10 ? 170 : 0;
  let i = 0;
  const step = () => {
    const r = results[i];
    seq.push(r);
    i += 1;
    const n = seq.length, o = obj();
    if (single) {
      nowEl.innerHTML = `第 ${n} 次：<span class="tp-nw">${r ? o.up : o.down}</span>。`;
    } else if (n === from + count) {
      const u = results.reduce((a, b) => a + b, 0);
      // 「盖口向上」这类词别被折行拆成两半（嵌入课页时这一栏只有二百多像素宽）
      nowEl.innerHTML = `第 ${from + 1} 到 ${n} 次：<span class="tp-nw">${o.up}</span> ${u} 次，<span class="tp-nw">${o.down}</span> ${count - u} 次。`;
    }
    const m = ups();
    getEl.textContent = `${o.up} ${m} 次，频率 ${dec(m / n)}`;
    render();
    if (i < count) {
      if (stepMs) flip(stepMs, results[i] ? 'up' : 'down', step);
      else if (still) step();
      else setTimeout(step, 12);
    } else {
      flip(stepMs, r ? 'up' : 'down', () => {
        setBusy(false);
      });
    }
  };
  flip(stepMs, results[0] ? 'up' : 'down', step);
}
function switchTo(w) {
  if (busy || w === which) return;
  which = w;
  seq.length = 0;
  for (const [b, k] of [[capBtn, 'cap'], [coinBtn, 'coin']]) {
    b.classList.toggle('is-on', k === w);
    b.setAttribute('aria-pressed', String(k === w));
  }
  nowEl.textContent = obj().headline;
  getEl.textContent = '';
  drawObj('up');
  render();
}
function clearAll() {
  if (busy) return;
  seq.length = 0;
  nowEl.textContent = obj().headline;
  getEl.textContent = '';
  drawObj('up');
  render();
}

// ---------- 事件 ----------
for (const b of [capBtn, coinBtn, oneBtn, tenBtn, hundredBtn, clearBtn]) b.addEventListener('click', audioStart);
capBtn.addEventListener('click', () => switchTo('cap'));
coinBtn.addEventListener('click', () => switchTo('coin'));
oneBtn.addEventListener('click', () => toss(1));
tenBtn.addEventListener('click', () => toss(10));
hundredBtn.addEventListener('click', () => toss(100));
clearBtn.addEventListener('click', clearAll);

// ---------- 声音 ----------
let ac = null;
function audioStart() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ac = null;
    }
  }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
drawObj('up');
render();

// 留一个口给自测和截图摆位：定死随机数、直接抛、读状态
const api = { toss, clearAll, switchTo, setRand: (r) => (rand = r), busy: () => busy, note: (n, m) => rs(note(n, m)), state: () => ({ which, seq: [...seq], n: seq.length, m: ups(), f: nEl.textContent && freqAt(seq.length), table: [nEl.textContent, mEl.textContent, dEl.textContent, fEl.textContent], now: nowEl.textContent, get: getEl.textContent, note: noteEl.textContent, face: objEl.dataset.face, points: chartPoints() }) };
function chartPoints() {
  const pl = chartEl.querySelector('polyline');
  if (!pl) return [];
  return pl.getAttribute('points').split(' ').map((p) => p.split(',').map(Number));
}
if (Q.has('pv') || INSTANT) {
  window.__toss = api;
  if (Q.has('pv')) {
    // ?pv=1&n=400&obj=coin：定死的随机数抛 n 次，截图用
    let seed = 27; // 这颗种子抛出来前十二次有起有落、四百次落在 0.6 附近
    rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    if (Q.get('obj') === 'coin') switchTo('coin');
    toss(Math.max(1, Math.min(4000, Number(Q.get('n')) || 1)));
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

  // ---------- 开局 ----------
  const capSvg = objEl.querySelector('svg').outerHTML;
  check('物件照图 3-2 画成盖口向上：有一个深色的里侧，底下不写字，名字写在 aria-label 里', count(capSvg, /class="sq sw-y2"/g) === 1 && !capSvg.includes('<text') && capSvg.includes('aria-label="瓶盖：盖口向上"') && objEl.dataset.face === 'up', capSvg.slice(0, 80));
  check('开局：表里是 0、0、0、—，折线图是空的横轴，说的是「还没有抛」，按钮都能按', st().table.join() === '0,0,0,—' && !chartEl.querySelector('polyline') && chartEl.querySelector('svg') && nowEl.textContent === OBJ.cap.headline && st().note.startsWith('先猜一猜') && !api.busy() && !oneBtn.disabled && st().points.length === 0, `${st().table.join()} ${nowEl.textContent}`);
  check('空图上横轴画到 40，刻度是 10、20、30、40，纵轴写着「盖口向上的频率」', count(chartEl.innerHTML, /class="sw-grid"/g) === 5 && ['>10<', '>20<', '>30<', '>40<'].every((t) => chartEl.innerHTML.includes(t)) && chartEl.innerHTML.includes('>盖口向上的频率<') && !chartEl.innerHTML.includes('>100<'), chartEl.innerHTML.slice(chartEl.innerHTML.indexOf('<text'), chartEl.innerHTML.indexOf('<text') + 300));

  // ---------- 抛一次 ----------
  rand = seeded(11);
  oneBtn.click();
  let s1 = st();
  check('按「抛一次」：表里 1 次，向上或向下的次数有一个是 1，频率是 1 或者 0，折线上有一个点', s1.n === 1 && (s1.m === 1 || s1.m === 0) && s1.table[1] === String(s1.m) && s1.table[2] === String(1 - s1.m) && s1.table[3] === String(s1.m) && s1.points.length === 1 && Math.abs(s1.points[0][0] - 46.95) < 0.01 && s1.points[0][1] === (s1.m ? 14 : 190), JSON.stringify(s1.points));
  check('物件翻到了落地的这一面，话说的是第 1 次落在哪一面', s1.face === (s1.m ? 'up' : 'down') && s1.now === `第 1 次：${s1.m ? '盖口向上' : '盖口向下'}。` && s1.get === `盖口向上 ${s1.m} 次，频率 ${s1.m}`, `${s1.face} ${s1.now} ${s1.get}`);
  check('折线图上的点：横坐标是 1 ÷ 40 的位置，纵坐标是频率在 0 到 1 之间的位置', Math.abs(s1.points[0][0] - (40 + (1 / 40) * 278)) < 0.01 && Math.abs((190 - s1.points[0][1]) / 176 - s1.m) < 1e-9);

  // ---------- 抛的时候按不动 ----------
  setBusy(true);
  const n0 = st().n;
  oneBtn.click();
  tenBtn.click();
  hundredBtn.click();
  clearBtn.click();
  coinBtn.click();
  capBtn.click();
  check('抛的时候按钮都按不动，次数不变', st().n === n0 && oneBtn.disabled && tenBtn.disabled && hundredBtn.disabled && clearBtn.disabled && coinBtn.disabled && capBtn.disabled);
  setBusy(false);

  // ---------- 抛十次 ----------
  rand = seeded(5);
  tenBtn.click();
  let s10 = st();
  const ten = s10.seq.slice(1);
  const u10 = ten.reduce((a, b) => a + b, 0);
  check('按「抛十次」：记录多了十次，表里是 11 次，折线上十一个点', s10.n === 11 && ten.length === 10 && s10.table[0] === '11' && s10.points.length === 11, `${s10.n} ${s10.points.length}`);
  check('折线上每个点的高度都等于那一点的频率（从画出来的坐标读回来重算）', s10.points.every((p, i) => Math.abs((190 - p[1]) / 176 - s10.seq.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1)) < 1e-4), JSON.stringify(s10.points)); // 坐标只保留两位小数，容差放到万分之一
  check('抛十次说的话：第 2 到 11 次，向上几次、向下几次', s10.now.startsWith('第 2 到 11 次：') && s10.now.endsWith('次。') && s10.now.includes(`盖口向上 ${u10} 次，盖口向下 ${10 - u10} 次`), s10.now);
  check('没到四十次，提示说次数少、频率还不稳定', s10.note.startsWith('才抛了 11 次'), s10.note);

  // ---------- 抛一百次 ----------
  rand = seeded(23);
  hundredBtn.click();
  let s100 = st();
  check('按「抛一百次」：记录多了 100 次，折线上 111 个点', s100.n === 111 && s100.points.length === 111, `${s100.n} ${s100.points.length}`);
  check('横轴换到 200 那一档，刻度是 50、100、150、200', chartEl.innerHTML.includes('>150<') && chartEl.innerHTML.includes('>50<') && !chartEl.innerHTML.includes('>30<') && chartEl.innerHTML.includes('>200<') && !chartEl.innerHTML.includes('>400<'), chartEl.innerHTML.slice(0, 200));
  check('四十次以上、二百次以下，提示说折线还在摆动', s100.note.startsWith('抛了 111 次，折线还在摆动'), s100.note);
  check('折线最后一个点涂色', chartEl.querySelectorAll('circle.sm').length === 1, String(chartEl.querySelectorAll('circle.sm').length));
  // 点的横坐标按 n 等比例
  const x100 = s100.points.map((p) => p[0]);
  check('点的横坐标按次数等比例：第 100 次的点离纵轴的距离是第 50 次的两倍', Math.abs((x100[99] - 40) - 2 * (x100[49] - 40)) < 0.02, `${x100[99] - 40} / ${(x100[49] - 40) * 2}`);

  // ---------- 二百次以上 ----------
  rand = seeded(31);
  api.toss(200);
  let s300 = st();
  check('抛到三百多次：横轴换到 400 那一档，折线上三百多个点', s300.n === 311 && chartEl.innerHTML.includes('>400<') && !chartEl.innerHTML.includes('>750<') && s300.points.length === 311, `${s300.n} ${s300.points.length}`);
  check('二百次以上，提示用「∵ …，∴ …」估概率：说的次数和表里一样，估的数在 0.5 到 0.7 之间', s300.note.includes('∵ 抛了 311 次，盖口向上') && s300.note.includes('∴ 估计盖口向上的概率约为') && Number(s300.note.match(/约为 ([\d.]+)。/)[1]) >= 0.5 && Number(s300.note.match(/约为 ([\d.]+)。/)[1]) <= 0.7, s300.note);
  check('估的数就是最后一段频率的平均数保留两位', (() => {
    const n = s300.n, from = Math.max(1, n - Math.max(20, Math.floor(n / 5)));
    let sum = 0;
    for (let k = from; k <= n; k++) sum += s300.seq.slice(0, k).reduce((a, b) => a + b, 0) / k;
    return s300.note.includes(`约为 ${(sum / (n - from + 1)).toFixed(2).replace(/0$/, '')}。`);
  })(), s300.note);

  // ---------- 重新开始、换硬币 ----------
  clearBtn.click();
  check('按「重新开始」：表回到 0，折线空了，话回到开局', st().table.join() === '0,0,0,—' && st().points.length === 0 && nowEl.textContent === OBJ.cap.headline);
  rand = seeded(9);
  coinBtn.click();
  let sc = st();
  check('换成硬币：物件是一枚正面朝上的硬币，表清零，话说的是硬币', sc.which === 'coin' && st().table.join() === '0,0,0,—' && count(objEl.innerHTML, /class="sq sw-c"/g) === 1 && objEl.innerHTML.includes('>1<') && nowEl.textContent === OBJ.coin.headline && coinBtn.classList.contains('is-on') && !capBtn.classList.contains('is-on') && coinBtn.getAttribute('aria-pressed') === 'true', `${sc.which} ${nowEl.textContent}`);
  for (let i = 0; i < 40; i++) oneBtn.click();
  sc = st();
  check('硬币抛四十次：每次都有一半的可能正面朝上，四十次里正面朝上的次数在 10 到 30 之间', sc.n === 40 && sc.m >= 10 && sc.m <= 30, String(sc.m));
  check('抛到四十次，提示说折线还在摆动', sc.note.startsWith('抛了 40 次，折线还在摆动'), sc.note);
  hundredBtn.click();
  hundredBtn.click();
  check('硬币再抛二百次：提示用硬币的说法估概率，估的数在 0.4 到 0.6 之间', st().n === 240 && st().note.includes('正面朝上') && st().note.includes('∴ 估计正面朝上的概率约为') && Math.abs(Number(st().note.match(/约为 ([\d.]+)。/)[1]) - 0.5) < 0.1, st().note);
  clearBtn.click();
  capBtn.click();
  check('换回瓶盖：又是瓶盖的开局', st().which === 'cap' && st().n === 0 && nowEl.textContent === OBJ.cap.headline);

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
    for (const el of [...document.querySelectorAll('.tp-table, .tp-btns, .tp-obj svg, .tp-now, .tp-note, #chart svg')]) {
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of liveButtons()) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    // 图上的字都在图里、两两不叠（不同宽窄下图的大小在变，这里只按现在的窗口量）
    const svg = chartEl.querySelector('svg');
    if (svg) {
      const vb = svg.viewBox.baseVal;
      [...svg.querySelectorAll('text')].forEach((t) => {
        const b = t.getBBox();
        if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) bad.push(`图上的「${t.textContent}」伸出图`);
      });
      const ts = [...svg.querySelectorAll('text')];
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
  api.toss(400); // 折线最长的时候量版面
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下（抛了四百次），物件、按钮、表、折线图和几行字都在小件里，字没伸出按钮，图上的字没叠', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  check('五个按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  check('抛到四百次：横轴在 400 那一档，折线上四百个点', st().n === 400 && st().points.length === 400 && chartEl.innerHTML.includes('>400<'), `${st().n} ${st().points.length}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  rand = Math.random;
  clearAll();
  return { checks };
});
