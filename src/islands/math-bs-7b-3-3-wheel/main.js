// 涂一涂：北师大版七年级下册第三章第 3 节「动手」里的小件。六道题：前四题给等分的转盘涂色（点一下扇形，空、红、白、黄轮着换），
// 后两题拖滑杆调红色区域的圆心角。概率跟着算：涂色看扇形个数÷总个数，角度看圆心角÷360°。
// 转盘和课文线稿用同一份画法（src/islands/_shared/chance.js）。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不做动画，转完直接落到结果上
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 六道题。涂色的：n 等份，want 是每种颜色要占几分之几（[分子, 分母]），only 是只能用的颜色，all 是每个扇形都要涂；
 *  调角度的：want 是红色区域的圆心角 */
const LEVELS = [
  { mode: 'paint', n: 16, ask: '转盘等分成 16 个扇形。给一些扇形涂上红色，让指针落在红色区域的概率是 3/8。', want: { 红: [3, 8] }, only: ['红'] },
  { mode: 'paint', n: 16, ask: '转盘等分成 16 个扇形。涂上红、白、黄三种颜色，让 P(红) = 3/8，P(白) = 3/8，P(黄) = 1/4。', want: { 红: [3, 8], 白: [3, 8], 黄: [1, 4] }, all: true },
  { mode: 'paint', n: 8, ask: '转盘等分成 8 个扇形。给一些扇形涂上红色，让指针落在红色区域的概率是 1/4。', want: { 红: [1, 4] }, only: ['红'] },
  { mode: 'paint', n: 8, ask: '转盘等分成 8 个扇形。涂上红色和白色，让指针落在红色区域和落在白色区域的可能性一样大。', want: { 红: [1, 2], 白: [1, 2] }, only: ['红', '白'] },
  { mode: 'angle', ask: '拖动滑杆，调红色区域的圆心角，让指针落在红色区域的概率是 11/36。', want: 110 },
  { mode: 'angle', ask: '拖动滑杆，调红色区域的圆心角，让指针落在红色区域的概率是 23/72。', want: 115 },
];
const COLORS = ['', '红', '白', '黄']; // 点一下扇形按这个顺序轮着换
const CLASS = { 红: 'sw-r', 白: 'sw-w', 黄: 'sw-y', '': 'sw-n' };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** m/n 写成最简分数；分母约成 1 就只写整数 */
const frac = (m, n) => {
  const g = gcd(m, n);
  return n / g === 1 ? String(m / g) : `${m / g}/${n / g}`;
};
/** 没约分的和约分以后不一样时两个都写：6/16 = 3/8 */
const fracFull = (m, n) => (m === 0 ? '0' : m === n ? '1' : gcd(m, n) === 1 ? frac(m, n) : `${m}/${n} = ${frac(m, n)}`);

// ---------- 界面上的几块 ----------
const objEl = $('#obj'), probsEl = $('#probs'), paletteEl = $('#palette'), sliderWrap = $('#sliderWrap'), degEl = $('#deg'), degvEl = $('#degv');
const stepEl = $('#step'), askEl = $('#ask'), nowEl = $('#now'), tallyEl = $('#tally');
const checkBtn = $('#check'), nextBtn = $('#next'), resetBtn = $('#reset'), oneBtn = $('#one'), hundredBtn = $('#hundred'), clearBtn = $('#clear');

// ---------- 状态 ----------
let level = 0;
/** 涂色题：每个扇形的颜色（'' 是空） */
let colors = [];
/** 调角度题：红色区域的圆心角 */
let deg = 0;
/** 这一题对过了：不能再改转盘，对一对按不动，等下一题 */
let solved = false;
/** 总结说过了，下一题按钮变成「再来一遍」 */
let finished = false;
const done = new Set();
/** 转一转：spins 是转了几次，reds 是落在红色区域几次 */
let spins = 0, reds = 0;
let busy = false;
/** 随机数：自测时换成定死的 */
let rand = Math.random;
/** 转盘现在转到了多少度（一次比一次多转几圈） */
let rot = 0;
const L = () => LEVELS[level];
const counts = () => {
  const c = { 红: 0, 白: 0, 黄: 0, '': 0 };
  for (const x of colors) c[x] += 1;
  return c;
};
/** 红色的概率写成数：涂色题按红色扇形个数算，调角度题按圆心角算 */
const pRed = () => (L().mode === 'paint' ? fracFull(counts().红, L().n) : fracFull(deg, 360));

// ---------- 转盘 ----------
/** 画转盘。扇形可以点（tp-sec），指针不跟着转（tp-rot 是会转的那一层） */
function drawDisc() {
  const lv = L();
  let spec;
  if (lv.mode === 'paint') spec = { order: colors.map((c) => (c ? `${c}-` : '-')).join(','), n: lv.n, grid: String(lv.n), ptr: '1' };
  else spec = deg === 0 ? { parts: '白:360', ptr: '1' } : deg === 360 ? { parts: '红:360', ptr: '1' } : { parts: `红:${deg},白:${360 - deg}`, deg: '1', ptr: '1' };
  const { svg, box } = chanceSvg('wheel', spec);
  const pad = 6;
  let body = svg;
  // 扇形多边形：标上序号，点得到
  if (lv.mode === 'paint') {
    let k = 0;
    body = body.replace(/<polygon points="([^"]+)" class="sw sw-(\w+)"\/>/g, (m, pts, c) => `<polygon points="${pts}" class="sw sw-${c} tp-sec" data-i="${k++}" tabindex="-1"/>`);
  }
  const ptr = body.match(/<polygon points="[^"]+" class="sw-ptr"\/>/);
  body = body.replace(ptr[0], '');
  objEl.innerHTML = `<svg viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" role="img" aria-label="${lv.mode === 'paint' ? `等分成 ${lv.n} 个扇形的转盘，红色 ${counts().红} 个、白色 ${counts().白} 个、黄色 ${counts().黄} 个` : `红色区域圆心角 ${deg}° 的转盘`}"><g class="tp-rot" style="transform:rotate(${rot}deg)">${body}</g>${ptr[0]}</svg>`;
}
/** 现在的概率，写成 chips */
function renderProbs() {
  const lv = L(), c = counts();
  const chips = [];
  if (lv.mode === 'paint') {
    for (const k of ['红', '白', '黄']) chips.push(`<div class="tp-chip is-${k}"><span>P(${k})</span><b>${c[k] ? fracFull(c[k], lv.n) : '0'}</b></div>`);
    chips.push(`<div class="tp-chip tp-total"><span>没有涂色</span><b>${c['']} 个</b></div>`);
  } else {
    chips.push(`<div class="tp-chip is-红"><span>P(红)</span><b>${deg ? fracFull(deg, 360) : '0'}</b></div>`);
    chips.push(`<div class="tp-chip tp-total"><span>圆心角</span><b>${deg}°</b></div>`);
  }
  probsEl.innerHTML = chips.join('');
}
function render() {
  stepEl.textContent = `第 ${level + 1} 题，共 ${LEVELS.length} 题`;
  askEl.textContent = L().ask;
  const paint = L().mode === 'paint';
  paletteEl.hidden = !paint;
  sliderWrap.hidden = paint;
  if (!paint) {
    degEl.value = String(deg);
    degvEl.textContent = `${deg}°`;
    degEl.disabled = solved;
  }
  drawDisc();
  renderProbs();
  nextBtn.hidden = !solved;
  checkBtn.disabled = solved;
  resetBtn.disabled = solved;
  for (const b of [oneBtn, hundredBtn, clearBtn]) b.disabled = false;
  renderTally();
}
function renderTally() {
  if (!spins) {
    tallyEl.textContent = '还没有转。';
    return;
  }
  tallyEl.innerHTML = `转了 <b>${spins}</b> 次：落在红色区域 <b>${reds}</b> 次，频率 <b>${fracFull(reds, spins)}</b>；P(红) = ${pRed()}。`;
}
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}
function say(tone, text) {
  nowEl.dataset.tone = tone;
  nowEl.innerHTML = rs(text);
}

// ---------- 对一对 ----------
/** 按这一题的要求查现在的转盘，说清楚为什么 */
function judge() {
  if (solved) return;
  const lv = L();
  const wrong = (text) => say('bad', text);
  const right = (text) => {
    say('ok', text);
    solved = true;
    done.add(level);
    render();
  };
  if (lv.mode === 'angle') {
    return deg === lv.want
      ? right(`∵ 红色区域的圆心角是 ${deg}°，∴ P(落在红色区域) = ${deg}/360 = ${frac(deg, 360)}，符合要求。`)
      : wrong(`∵ 红色区域的圆心角是 ${deg}°，∴ P(落在红色区域) = ${deg ? fracFull(deg, 360) : '0'}，不是 ${frac(lv.want, 360)}。`);
  }
  const c = counts(), n = lv.n;
  for (const k of ['红', '白', '黄']) if (!(lv.only ?? ['红', '白', '黄']).includes(k) && c[k] > 0) return wrong(`这一题只涂${lv.only.map((x) => `${x}色`).join('和')}，转盘上现在有 ${c[k]} 个${k}色扇形。再点一下它们换颜色。`);
  if (lv.all && c[''] > 0) return wrong(`这一题要把 ${n} 个扇形都涂上颜色，现在还有 ${c['']} 个没有涂。`);
  for (const [k, [a, b]] of Object.entries(lv.want)) {
    if (Math.abs(c[k] / n - a / b) > 1e-9) return wrong(`∵ ${n} 个扇形一样大，指针落在每个扇形的可能性相同，${k}色有 ${c[k]} 个，∴ P(${k}) = ${c[k] ? fracFull(c[k], n) : '0'}，不是 ${frac(a, b)}。`);
  }
  const parts = Object.keys(lv.want).map((k) => `${k}色 ${c[k]} 个`).join('、');
  const probs = Object.keys(lv.want).map((k) => `P(${k}) = ${fracFull(c[k], n)}`).join('，');
  return right(`∵ ${n} 个扇形一样大，指针落在每个扇形的可能性相同，${parts}，∴ ${probs}，符合要求。`);
}

// ---------- 涂色、调角度 ----------
function paint(i) {
  if (solved || busy || L().mode !== 'paint') return;
  const k = COLORS.indexOf(colors[i]);
  colors[i] = COLORS[(k + 1) % COLORS.length];
  resetSpins();
  const c = counts();
  nowEl.dataset.tone = '';
  nowEl.textContent = colors[i] ? `第 ${i + 1} 个扇形涂成${colors[i]}色。现在 P(红) = ${c.红 ? fracFull(c.红, L().n) : '0'}。` : `第 ${i + 1} 个扇形换回空白。现在 P(红) = ${c.红 ? fracFull(c.红, L().n) : '0'}。`;
  drawDisc();
  renderProbs();
  renderTally();
}
function setDeg(d) {
  if (solved || busy || L().mode !== 'angle') return;
  deg = Math.max(0, Math.min(360, Math.round(d / 5) * 5));
  resetSpins();
  nowEl.dataset.tone = '';
  nowEl.textContent = `红色区域的圆心角是 ${deg}°。P(红) = ${deg ? fracFull(deg, 360) : '0'}。`;
  degEl.value = String(deg);
  degvEl.textContent = `${deg}°`;
  drawDisc();
  renderProbs();
  renderTally();
}
function resetPaint() {
  if (solved || busy) return;
  if (L().mode === 'paint') {
    colors = Array(L().n).fill('');
    paintMsg();
  } else {
    deg = 0;
    nowEl.dataset.tone = '';
    nowEl.textContent = '红色区域的圆心角是 0°。P(红) = 0。';
  }
  resetSpins();
  render();
}
function paintMsg() {
  const c = counts();
  nowEl.dataset.tone = '';
  nowEl.textContent = `转盘涂干净了。P(红) = ${c.红 ? fracFull(c.红, L().n) : '0'}。`;
}
function loadLevel(i) {
  level = i;
  colors = Array(LEVELS[i].n ?? 0).fill('');
  deg = 0;
  solved = false;
  resetSpins();
  nowEl.dataset.tone = '';
  nowEl.textContent = LEVELS[i].mode === 'paint' ? '点一下扇形开始涂。' : '拖动滑杆，调红色区域的圆心角。';
  render();
}
function next() {
  if (!solved) return;
  if (finished) {
    finished = false;
    nextBtn.textContent = '下一题';
    done.clear();
    loadLevel(0);
    return;
  }
  if (level < LEVELS.length - 1) {
    loadLevel(level + 1);
    return;
  }
  say('ok', `${LEVELS.length} 道题都对过了。∵ 等分的转盘上每个扇形被指到的可能性相同，∴ 指针落在某个区域的概率是它的扇形数÷总扇形数，也是它的圆心角÷360°。`);
  finished = true;
  nextBtn.textContent = '再来一遍';
}
/** 转盘改了，前面的记录就不算了 */
function resetSpins() {
  spins = 0;
  reds = 0;
}

// ---------- 转一转 ----------
function setBusy(on) {
  busy = on;
  // 转的时候转的按钮、对一对、重涂、滑杆都按不动；转完由 render() 按现在的状态重新定
  for (const b of [oneBtn, hundredBtn, clearBtn, checkBtn, resetBtn]) b.disabled = on;
  degEl.disabled = on;
  if (!on) render();
}
/** 转盘转过去：一次比一次多转几圈，最后停在结果所在的扇形上 */
function turnTo(result, ms, done) {
  const lv = L();
  const s = lv.mode === 'paint' ? 360 / lv.n : 1;
  const target = lv.mode === 'paint' ? (result + 0.5) * s : result + 0.5;
  rot += 360 * (3 + Math.floor(rand() * 3)) + ((360 - target - (rot % 360)) + 360) % 360;
  const g = objEl.querySelector('.tp-rot');
  if (g) g.style.transform = `rotate(${rot}deg)`;
  if (INSTANT || reduceMotion || ms <= 0) return done();
  setTimeout(done, ms);
}
/** 这次的结果：涂色题是落在第几个扇形，调角度题是落在多少度（从指针的位置顺着转过去量） */
const oneResult = () => (L().mode === 'paint' ? Math.floor(rand() * L().n) : rand() * 360);
const isRed = (r) => (L().mode === 'paint' ? colors[r] === '红' : r < deg);
/** 转 count 次：一次一次转，每一次都记下来 */
function spin(count) {
  if (busy) return;
  setBusy(true);
  // 结果先一次定下来
  const results = Array.from({ length: count }, () => oneResult());
  const single = count === 1;
  const still = INSTANT || reduceMotion;
  const stepMs = still ? 0 : single ? 900 : 0;
  let i = 0;
  const step = () => {
    spins += 1;
    if (isRed(results[i])) reds += 1;
    i += 1;
    renderTally();
    if (i < count) {
      if (still) step();
      else setTimeout(step, 12);
    } else {
      turnTo(results[i - 1], stepMs, () => setBusy(false));
    }
  };
  step();
}
function clearSpins() {
  if (busy) return;
  resetSpins();
  renderTally();
}

// ---------- 事件 ----------
objEl.addEventListener('click', (e) => {
  const p = e.target.closest('.tp-sec');
  if (p) paint(Number(p.dataset.i));
});
degEl.addEventListener('input', () => setDeg(Number(degEl.value)));
checkBtn.addEventListener('click', judge);
nextBtn.addEventListener('click', next);
resetBtn.addEventListener('click', resetPaint);
oneBtn.addEventListener('click', () => spin(1));
hundredBtn.addEventListener('click', () => spin(100));
clearBtn.addEventListener('click', clearSpins);

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
loadLevel(0);

// 留一个口给自测和截图摆位：涂色、调角度、换题、转、读状态
const api = {
  paint, setDeg, judge, next, resetPaint, loadLevel, spin, clearSpins, setRand: (r) => (rand = r), busy: () => busy,
  state: () => {
    const polys = [...objEl.querySelectorAll('polygon.sw')];
    return {
      level, mode: L().mode, n: L().n ?? 0, colors: [...colors], deg, counts: counts(), solved, done: [...done], finished,
      probs: [...probsEl.querySelectorAll('.tp-chip')].map((c) => c.textContent), step: stepEl.textContent, ask: askEl.textContent, tone: nowEl.dataset.tone, now: nowEl.textContent,
      secs: polys.map((p) => (p.getAttribute('class').match(/sw-(\w+)/) || [])[1]), grids: objEl.querySelectorAll('.sw-grid').length, ptr: objEl.querySelectorAll('.sw-ptr').length, redSpan: (() => {
        const p = polys.find((x) => x.getAttribute('class').includes('sw-r'));
        if (!p) return 0;
        const q = p.getAttribute('points').split(' ').slice(1).map((s) => s.split(',').map(Number));
        const ang = (x, y) => ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
        return polys.length === 1 ? 360 : (ang(q[q.length - 1][0], q[q.length - 1][1]) - ang(q[0][0], q[0][1]) + 360) % 360;
      })(),
      degLabel: objEl.querySelectorAll('.sw-lab').length ? objEl.querySelector('.sw-lab').textContent : '', slider: degEl.value, sliderShown: sliderWrap.offsetParent !== null, paletteShown: paletteEl.offsetParent !== null,
      nextShown: nextBtn.offsetParent !== null, nextText: nextBtn.textContent, checkDisabled: checkBtn.disabled, sliderDisabled: degEl.disabled, spins, reds, tally: tallyEl.textContent,
    };
  },
};
if (Q.has('pv') || INSTANT) {
  window.__wheel = api;
  if (Q.has('pv')) {
    // ?pv=1&lv=2&r=1,2,5&w=3,4&y=6&deg=110&check&spin=100：摆到第 lv 题（从 0 数），r、w、y 是涂成红、白、黄的扇形序号（从 1 数），deg 是圆心角，check 是对一对，spin 是转几次
    api.loadLevel(Math.max(0, Math.min(LEVELS.length - 1, Number(Q.get('lv')) || 0)));
    for (const k of ['r', 'w', 'y']) {
      for (const i of (Q.get(k) || '').split(',').filter(Boolean)) {
        const idx = Number(i) - 1;
        // 空白扇形点 1 次红、2 次白、3 次黄
        api.paint(idx);
        if (k === 'w') api.paint(idx);
        if (k === 'y') { api.paint(idx); api.paint(idx); }
      }
    }
    if (Q.has('deg')) api.setDeg(Number(Q.get('deg')) || 0);
    if (Q.has('check')) api.judge();
    if (Q.has('spin')) {
      let seed = 27;
      api.setRand(() => ((seed = (seed * 9301 + 49297) % 233280) / 233280));
      api.spin(Math.max(1, Math.min(1000, Number(Q.get('spin')) || 1)));
    }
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
  const st = () => api.state();
  const sec = (i) => objEl.querySelector(`.tp-sec[data-i="${i}"]`);
  /** 真的点一下扇形（svg 的元素没有 click()，用鼠标事件） */
  const clickSec = (i) => sec(i).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const paintRed = (idxs) => idxs.forEach((i) => { if (sec(i).getAttribute('class').includes('sw-n')) clickSec(i); });

  // ---------- 第 1 题：16 等份，涂红色 3/8 ----------
  let s0 = st();
  check('开局是第 1 题：16 个空白扇形、16 条分界线、一个指针，P(红) = 0；写着怎么换颜色，没有滑杆', s0.level === 0 && s0.mode === 'paint' && s0.secs.length === 16 && s0.secs.every((c) => c === 'n') && s0.grids === 16 && s0.ptr === 1 && s0.probs.join('|') === 'P(红)0|P(白)0|P(黄)0|没有涂色16 个' && s0.paletteShown && !s0.sliderShown && s0.step === '第 1 题，共 6 题' && s0.ask === LEVELS[0].ask && nowEl.textContent === '点一下扇形开始涂。', `${s0.secs.join()} ${s0.probs}`);
  clickSec(3);
  let s1 = st();
  check('点第 4 个扇形：涂成红色，P(红) = 1/16', s1.secs[3] === 'r' && s1.secs.filter((c) => c === 'r').length === 1 && s1.probs.join('|') === 'P(红)1/16|P(白)0|P(黄)0|没有涂色15 个' && s1.now === '第 4 个扇形涂成红色。现在 P(红) = 1/16。', `${s1.secs.join()} ${s1.now}`);
  clickSec(3);
  check('再点一下：换成白色', st().secs[3] === 'w' && st().probs[0] === 'P(红)0' && st().probs[1] === 'P(白)1/16' && st().now === '第 4 个扇形涂成白色。现在 P(红) = 0。', st().now);
  clickSec(3);
  check('再点一下：换成黄色', st().secs[3] === 'y' && st().probs[2] === 'P(黄)1/16');
  clickSec(3);
  check('再点一下：换回空白', st().secs[3] === 'n' && st().probs[3] === '没有涂色16 个' && st().now === '第 4 个扇形换回空白。现在 P(红) = 0。', st().now);
  checkBtn.click();
  check('什么都没涂就对一对：说 P(红) = 0，不是 3/8', st().tone === 'bad' && st().now === '∵ 16 个扇形一样大，指针落在每个扇形的可能性相同，红色有 0 个，∴ P(红) = 0，不是 3/8。', st().now);
  paintRed([0, 1, 2, 3, 4]);
  checkBtn.click();
  check('涂 5 个红：不对，P(红) = 5/16 不是 3/8', st().tone === 'bad' && st().now === '∵ 16 个扇形一样大，指针落在每个扇形的可能性相同，红色有 5 个，∴ P(红) = 5/16，不是 3/8。' && st().probs[0] === 'P(红)5/16', st().now);
  clickSec(5); clickSec(5);
  checkBtn.click();
  check('5 个红又点了白色：说这一题只涂红色', st().tone === 'bad' && st().now === '这一题只涂红色，转盘上现在有 1 个白色扇形。再点一下它们换颜色。', st().now);
  clickSec(5); clickSec(5);
  check('白色再点两下换回空白：还是 5 个红', st().secs[5] === 'n' && st().probs[0] === 'P(红)5/16', st().probs.join());
  clickSec(5);
  check('再点一下涂成红色：6 个红，P(红) = 6/16 = 3/8', st().secs.filter((c) => c === 'r').length === 6 && st().probs[0] === 'P(红)6/16 = 3/8', st().probs.join());
  checkBtn.click();
  let r1 = st();
  check('6 个红：对了，说 ∵ 16 个扇形一样大、红色 6 个 ∴ P(红) = 6/16 = 3/8；出现下一题，对一对按不动，扇形点不动', r1.tone === 'ok' && r1.now === '∵ 16 个扇形一样大，指针落在每个扇形的可能性相同，红色 6 个，∴ P(红) = 6/16 = 3/8，符合要求。' && r1.solved && r1.nextShown && r1.nextText === '下一题' && r1.checkDisabled && r1.done.join() === '0' && (clickSec(7), st().secs[7] === 'n'), r1.now);
  check('对了以后「重涂」也按不动', resetBtn.disabled && (resetBtn.click(), st().secs.filter((c) => c === 'r').length === 6));

  // ---------- 第 2 题：三种颜色 ----------
  nextBtn.click();
  let l2 = st();
  check('按下一题：第 2 题，转盘涂干净了，题干是三种颜色', l2.level === 1 && l2.secs.every((c) => c === 'n') && l2.ask === LEVELS[1].ask && l2.step === '第 2 题，共 6 题' && !l2.solved && !l2.nextShown && !l2.checkDisabled && !resetBtn.disabled && nowEl.textContent === '点一下扇形开始涂。', `${l2.level} ${l2.ask}`);
  checkBtn.click();
  check('没涂就对一对：说要把 16 个扇形都涂上颜色', st().tone === 'bad' && st().now === '这一题要把 16 个扇形都涂上颜色，现在还有 16 个没有涂。', st().now);
  paintRed([0, 1, 2, 3, 4, 5]);
  for (const i of [6, 7, 8, 9, 10]) { clickSec(i); clickSec(i); }
  for (const i of [11, 12, 13, 14, 15]) { clickSec(i); clickSec(i); clickSec(i); }
  checkBtn.click();
  check('6 红 5 白 5 黄：不对，P(白) = 5/16 不是 3/8', st().tone === 'bad' && st().now === '∵ 16 个扇形一样大，指针落在每个扇形的可能性相同，白色有 5 个，∴ P(白) = 5/16，不是 3/8。', st().now);
  clickSec(15);
  check('第 16 个扇形从黄色换成空白', st().secs[15] === 'n');
  clickSec(15); clickSec(15);
  check('再点两下成白色：6 红 6 白 4 黄', st().secs.filter((c) => c === 'w').length === 6 && st().secs.filter((c) => c === 'y').length === 4 && st().probs.join('|') === 'P(红)6/16 = 3/8|P(白)6/16 = 3/8|P(黄)4/16 = 1/4|没有涂色0 个', st().probs.join());
  checkBtn.click();
  check('6 红 6 白 4 黄：对了，三个概率都说出来', st().tone === 'ok' && st().now === '∵ 16 个扇形一样大，指针落在每个扇形的可能性相同，红色 6 个、白色 6 个、黄色 4 个，∴ P(红) = 6/16 = 3/8，P(白) = 6/16 = 3/8，P(黄) = 4/16 = 1/4，符合要求。', st().now);

  // ---------- 第 3 题：8 等份，红色 1/4 ----------
  nextBtn.click();
  check('第 3 题：8 个扇形，涂干净了', st().level === 2 && st().n === 8 && st().secs.length === 8 && st().secs.every((c) => c === 'n') && st().grids === 8 && st().ask === LEVELS[2].ask, st().ask);
  paintRed([0, 1, 2]);
  checkBtn.click();
  check('涂 3 个红：不对，3/8 不是 1/4', st().tone === 'bad' && st().now === '∵ 8 个扇形一样大，指针落在每个扇形的可能性相同，红色有 3 个，∴ P(红) = 3/8，不是 1/4。', st().now);
  clickSec(2); clickSec(2); clickSec(2);
  checkBtn.click();
  check('涂 2 个红：对了，P(红) = 2/8 = 1/4', st().tone === 'ok' && st().now === '∵ 8 个扇形一样大，指针落在每个扇形的可能性相同，红色 2 个，∴ P(红) = 2/8 = 1/4，符合要求。', st().now);

  // ---------- 第 4 题：8 等份，红白各一半 ----------
  nextBtn.click();
  check('第 4 题：8 个扇形，红色和白色可能性一样大', st().level === 3 && st().ask === LEVELS[3].ask && st().paletteShown, st().ask);
  paintRed([0, 1, 2]);
  for (const i of [3, 4, 5, 6]) { clickSec(i); clickSec(i); }
  checkBtn.click();
  check('3 红 4 白：不对，P(红) = 3/8 不是 1/2', st().tone === 'bad' && st().now === '∵ 8 个扇形一样大，指针落在每个扇形的可能性相同，红色有 3 个，∴ P(红) = 3/8，不是 1/2。', st().now);
  clickSec(2); clickSec(2);
  checkBtn.click();
  check('第 3 个红换成黄色：说这一题只涂红色和白色', st().tone === 'bad' && st().now === '这一题只涂红色和白色，转盘上现在有 1 个黄色扇形。再点一下它们换颜色。', st().now);
  clickSec(2);
  checkBtn.click();
  check('2 红 4 白：不对，P(红) = 2/8 = 1/4 不是 1/2', st().tone === 'bad' && st().now === '∵ 8 个扇形一样大，指针落在每个扇形的可能性相同，红色有 2 个，∴ P(红) = 2/8 = 1/4，不是 1/2。', st().now);
  clickSec(2); clickSec(7);
  checkBtn.click();
  check('4 红 4 白：对了', st().tone === 'ok' && st().now === '∵ 8 个扇形一样大，指针落在每个扇形的可能性相同，红色 4 个、白色 4 个，∴ P(红) = 4/8 = 1/2，P(白) = 4/8 = 1/2，符合要求。', st().now);

  // ---------- 第 5 题：调角度 11/36 ----------
  nextBtn.click();
  let l5 = st();
  check('第 5 题：换成滑杆，没有换颜色的提示；圆心角 0°，转盘上没有红色，P(红) = 0', l5.level === 4 && l5.mode === 'angle' && l5.sliderShown && !l5.paletteShown && l5.slider === '0' && l5.secs.length === 1 && l5.secs[0] === 'w' && l5.probs.join('|') === 'P(红)0|圆心角0°' && l5.ask === LEVELS[4].ask && nowEl.textContent === '拖动滑杆，调红色区域的圆心角。', `${l5.probs} ${l5.secs}`);
  degEl.value = '110';
  degEl.dispatchEvent(new Event('input'));
  let d110 = st();
  check('滑杆拖到 110°：红色区域画成 110°，图上标着 110°，P(红) = 110/360 = 11/36', Math.abs(d110.redSpan - 110) < 0.5 && d110.secs.filter((c) => c === 'r').length === 1 && d110.degLabel === '110°' && d110.probs.join('|') === 'P(红)110/360 = 11/36|圆心角110°' && d110.slider === '110' && degvEl.textContent === '110°' && d110.now === '红色区域的圆心角是 110°。P(红) = 110/360 = 11/36。', `${d110.redSpan} ${d110.degLabel} ${d110.probs}`);
  checkBtn.click();
  check('110°：对了，说 ∵ 圆心角 110° ∴ P = 110/360 = 11/36；滑杆按不动了', st().tone === 'ok' && st().now === '∵ 红色区域的圆心角是 110°，∴ P(落在红色区域) = 110/360 = 11/36，符合要求。' && st().sliderDisabled && st().done.join() === '0,1,2,3,4', st().now);
  check('对了以后滑杆拖不动', (degEl.value = '200', degEl.dispatchEvent(new Event('input')), st().deg === 110));
  api.loadLevel(4);
  degEl.value = '100';
  degEl.dispatchEvent(new Event('input'));
  checkBtn.click();
  check('重做，拖到 100°：不对，100/360 = 5/18 不是 11/36', st().tone === 'bad' && st().now === '∵ 红色区域的圆心角是 100°，∴ P(落在红色区域) = 100/360 = 5/18，不是 11/36。' && Math.abs(st().redSpan - 100) < 0.5, st().now);
  degEl.value = '360';
  degEl.dispatchEvent(new Event('input'));
  check('拖到 360°：整个转盘都是红色，P(红) = 1', st().secs.length === 1 && st().secs[0] === 'r' && st().probs[0] === 'P(红)1' && Math.abs(st().redSpan - 360) < 0.5, `${st().secs} ${st().probs}`);
  api.loadLevel(4);
  degEl.value = '110';
  degEl.dispatchEvent(new Event('input'));
  checkBtn.click();
  nextBtn.click();
  check('第 6 题：23/72', st().level === 5 && st().ask === LEVELS[5].ask && st().slider === '0' && !st().solved, st().ask);
  degEl.value = '120';
  degEl.dispatchEvent(new Event('input'));
  checkBtn.click();
  check('120°：不对，1/3 不是 23/72', st().tone === 'bad' && st().now === '∵ 红色区域的圆心角是 120°，∴ P(落在红色区域) = 120/360 = 1/3，不是 23/72。', st().now);
  degEl.value = '115';
  degEl.dispatchEvent(new Event('input'));
  checkBtn.click();
  check('115°：对了，115/360 = 23/72', st().tone === 'ok' && st().now === '∵ 红色区域的圆心角是 115°，∴ P(落在红色区域) = 115/360 = 23/72，符合要求。', st().now);
  nextBtn.click();
  check('最后一题的下一题：六道题都对了，说总结，按钮变成「再来一遍」', st().finished && st().now === '6 道题都对过了。∵ 等分的转盘上每个扇形被指到的可能性相同，∴ 指针落在某个区域的概率是它的扇形数÷总扇形数，也是它的圆心角÷360°。' && st().nextText === '再来一遍' && st().done.length === 6, st().now);
  nextBtn.click();
  check('再来一遍：回到第 1 题，转盘涂干净了', st().level === 0 && st().secs.every((c) => c === 'n') && !st().solved && st().done.length === 0 && st().nextText === '下一题' && !st().nextShown, `${st().level} ${st().nextText}`);

  // ---------- 转一转 ----------
  check('还没有转：话说还没有转', st().spins === 0 && st().tally === '还没有转。');
  paintRed([0, 1, 2, 3, 4, 5]);
  rand = seeded(7);
  hundredBtn.click();
  let sp = st();
  const r7 = seeded(7);
  const exp1 = Array.from({ length: 100 }, () => Math.floor(r7() * 16));
  check('按「转一百次」：记录 100 次，落在红色区域的次数和按随机数重算的一样；话说频率和概率', sp.spins === 100 && sp.reds === exp1.filter((i) => i < 6).length && sp.tally === `转了 100 次：落在红色区域 ${sp.reds} 次，频率 ${fracFull(sp.reds, 100)}；P(红) = 6/16 = 3/8。`, sp.tally);
  rand = seeded(19);
  oneBtn.click();
  let sp1 = st();
  check('按「转一次」：记录 101 次', sp1.spins === 101 && (sp1.reds === sp.reds || sp1.reds === sp.reds + 1) && sp1.tally.startsWith('转了 101 次：'), sp1.tally);
  clickSec(7);
  check('改了转盘，记录清零', st().spins === 0 && st().tally === '还没有转。' && st().reds === 0);
  rand = seeded(7);
  hundredBtn.click();
  const sp7 = st();
  clearBtn.click();
  check('按「重新开始」：记录清零', st().spins === 0 && st().tally === '还没有转。');
  check('转盘没改，转一百次两次结果一样', (rand = seeded(7), hundredBtn.click(), st().reds === sp7.reds && st().spins === 100), `${st().reds} / ${sp7.reds}`);
  api.loadLevel(4);
  api.setDeg(110);
  rand = seeded(3);
  hundredBtn.click();
  let spa = st();
  const r3 = seeded(3);
  const exp2 = Array.from({ length: 100 }, () => r3() * 360);
  check('调角度的转盘也能转：落在红色区域 = 落在 110° 以内，次数和按随机数重算的一样', spa.spins === 100 && spa.reds === exp2.filter((a) => a < 110).length && spa.tally.endsWith('P(红) = 110/360 = 11/36。'), spa.tally);
  checkBtn.click();
  check('调角度的题对了以后还能接着转（转盘已经定下来了）', st().solved && (hundredBtn.click(), st().spins === 200));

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
    for (const el of [...document.querySelectorAll('.tp-ask, .tp-probs, .tp-palette, .tp-slider, .tp-btns, .tp-now, .tp-tally, #obj svg')]) {
      const b = el.getBoundingClientRect();
      if (!b.width) continue; // 藏起来的（display:none）量的全是 0
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of liveButtons()) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    for (const el of document.querySelectorAll('.tp-chip')) if (el.scrollWidth > el.clientWidth + 1) bad.push(`「${el.textContent}」伸出格子`);
    [root.style.width, tp.style.width, tp.style.margin, root.style.fontSize] = prev;
    return bad;
  };
  const liveButtons = () => [...document.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  api.loadLevel(1);
  paintRed([0, 1, 2, 3, 4, 5]);
  for (const i of [6, 7, 8, 9, 10, 11]) { clickSec(i); clickSec(i); }
  for (const i of [12, 13, 14, 15]) { clickSec(i); clickSec(i); clickSec(i); }
  checkBtn.click(); // 概率最长、话说得最长的时候量版面
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下（第 2 题对了以后），题干、转盘、概率、换颜色的提示、话和按钮都在小件里，字没伸出按钮和格子', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  api.loadLevel(4);
  api.setDeg(115);
  const here2 = fitAll(0), w720b = fitAll(720), w390b = fitAll(390);
  check('调角度的题（滑杆）按三种宽度再量一遍也一样', !here2.length && !w720b.length && !w390b.length, [...here2, ...w720b, ...w390b].join('；'));
  check('所有按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  check('藏起来的按钮真的没画出来（调角度的题里没有换颜色的提示）', paletteEl.offsetParent === null && sliderWrap.offsetParent !== null);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  rand = Math.random;
  api.loadLevel(0);
  return { checks };
});
