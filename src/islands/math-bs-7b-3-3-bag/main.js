// 装一装：北师大版七年级下册第三章第 3 节「动手」里的小件。五道题，按要求往袋里装红球、白球、黄球，
// 装一步概率跟着算一步：袋里 n 个球，红球 m 个，每个球被摸到的可能性相同，P(红) = m/n。
// 最后一题用 7 个球各一半：7 的一半是 3.5，做不到。球和课文线稿用同一份画法（src/islands/_shared/chance.js）。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);

/** 五道题。want 里 [a, b] 是这种颜色的概率要等于 a/b，'eq' 是要和另一种颜色相等；zero 是不能放的；total 是球的总数 */
const LEVELS = [
  { ask: '只放红球和白球，让 P(红) = P(白) = 1/2。', want: { 0: [1, 2], 1: [1, 2] }, zero: [2], start: [0, 0, 0] },
  { ask: '放红球、白球、黄球三种颜色，让 P(红) = 1/2，P(白) = 1/4，P(黄) = 1/4。', want: { 0: [1, 2], 1: [1, 4], 2: [1, 4] }, start: [0, 0, 0] },
  { ask: '用 8 个球，让 P(红) = 1/2，P(白) = 3/8，P(黄) = 1/8。', want: { 0: [1, 2], 1: [3, 8], 2: [1, 8] }, start: [0, 0, 0], total: 8 },
  { ask: '袋里是 3 个红球、5 个白球。添一些，或者拿走一些，让摸到红球和摸到白球的可能性一样大。', want: { 0: 'eq', 1: 'eq' }, zero: [2], start: [3, 5, 0] },
  { ask: '用 7 个球，让摸到红球和摸到白球的可能性一样大。', want: { 0: 'eq', 1: 'eq' }, zero: [2], start: [0, 0, 0], total: 7, trick: true },
];
const NAME = ['红球', '白球', '黄球'];
/** 写概率时的记号：P(红)、P(白)、P(黄) */
const SHORT = ['红', '白', '黄'];
/** 课文线稿里球的颜色名 */
const FILL = ['红', '白', '黄'];
const MAX_EACH = 10, MAX_ALL = 12;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** m/n 写成最简分数；分母约成 1 就只写整数 */
const frac = (m, n) => {
  const g = gcd(m, n);
  return n / g === 1 ? String(m / g) : `${m / g}/${n / g}`;
};
/** 没约分的和约分以后不一样时两个都写：4/8 = 1/2 */
const fracFull = (m, n) => (m === 0 ? '0' : m === n ? '1' : gcd(m, n) === 1 ? frac(m, n) : `${m}/${n} = ${frac(m, n)}`);

// ---------- 界面上的几块 ----------
const objEl = $('#obj'), probsEl = $('#probs'), stepEl = $('#step'), askEl = $('#ask'), nowEl = $('#now');
const checkBtn = $('#check'), trickBtn = $('#trick'), nextBtn = $('#next'), clearBtn = $('#clear');
const countEls = [$('#c0'), $('#c1'), $('#c2')];
const stepBtns = [...document.querySelectorAll('.tp-stepb')];

// ---------- 状态 ----------
let level = 0;
/** 红球、白球、黄球各几个 */
let counts = [0, 0, 0];
/** 这一题对过了：对一对按不动，等下一题 */
let solved = false;
/** 五道题里对过的 */
const done = new Set();
/** 总结说过了，下一题按钮变成「再来一遍」 */
let finished = false;
const total = () => counts[0] + counts[1] + counts[2];

// ---------- 袋子和概率 ----------
function render() {
  const n = total();
  // 球：红的在前，白的在后，黄的最后，都不写号码
  const items = counts.flatMap((c, k) => Array.from({ length: c }, () => `-:${FILL[k]}`));
  if (items.length) {
    const { svg, box } = chanceSvg('balls', { items: items.join(',') });
    const pad = 4;
    objEl.innerHTML = `<svg viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" style="width:min(100%, max(14rem, ${items.length * 2.9}rem))" role="img" aria-label="袋里的球：红球 ${counts[0]} 个，白球 ${counts[1]} 个，黄球 ${counts[2]} 个">${svg}</svg>`;
  } else {
    objEl.innerHTML = '<p class="tp-empty">袋里还没有球</p>';
  }
  probsEl.innerHTML = counts.map((c, k) => `<div class="tp-chip is-${k}"><span>P(${SHORT[k]})</span><b>${n ? fracFull(c, n) : '—'}</b></div>`).join('') + `<div class="tp-chip tp-total"><span>一共</span><b>${n} 个球</b></div>`;
  countEls.forEach((el, k) => (el.textContent = String(counts[k])));
  for (const b of stepBtns) {
    const k = Number(b.dataset.c), d = Number(b.dataset.d);
    b.disabled = solved || (d < 0 ? counts[k] <= 0 : counts[k] >= MAX_EACH || n >= MAX_ALL);
  }
  stepEl.textContent = `第 ${level + 1} 题，共 ${LEVELS.length} 题`;
  askEl.textContent = LEVELS[level].ask;
  trickBtn.hidden = !LEVELS[level].trick || solved;
  nextBtn.hidden = !solved;
  checkBtn.disabled = solved;
}
/** 现在的袋子里每种颜色的概率，写成一句话：P(红) = 2/5，P(白) = 3/5 */
const probText = (ks) => ks.filter((k) => counts[k] > 0 || ks.length === 1).map((k) => `P(${SHORT[k]}) = ${fracFull(counts[k], total())}`).join('，');

/** 对一对：按这一题的要求查现在的袋子，说清楚为什么 */
function judge() {
  if (solved) return;
  const L = LEVELS[level], n = total();
  const wrong = (text) => say('bad', text);
  const right = (text) => {
    say('ok', text);
    solved = true;
    done.add(level);
    render();
  };
  if (n === 0) return wrong('袋里还没有球，先按「+」装几个。');
  for (const k of L.zero ?? []) if (counts[k] > 0) return wrong(`这一题只放红球和白球。袋里现在有 ${counts[k]} 个黄球，按「−」拿走。`);
  if (L.total != null && n !== L.total) return wrong(`这一题要用 ${L.total} 个球，袋里现在是 ${n} 个。`);
  const ks = Object.keys(L.want).map(Number);
  for (const k of ks) {
    const w = L.want[k], other = ks.find((j) => j !== k && L.want[j] === 'eq');
    const want = w === 'eq' ? counts[other] / n : w[0] / w[1];
    if (Math.abs(counts[k] / n - want) > 1e-9) {
      const wantText = w === 'eq' ? frac(counts[other], n) : `${w[0]}/${w[1]}`;
      return wrong(`∵ 袋里 ${n} 个球，${NAME[k]} ${counts[k]} 个，每个球被摸到的可能性相同，∴ P(${SHORT[k]}) = ${fracFull(counts[k], n)}，${w === 'eq' ? `和 P(${SHORT[other]}) = ${wantText} 不相等` : `不是 ${wantText}`}。`);
    }
  }
  return right(`∵ 袋里 ${n} 个球，每个球被摸到的可能性相同，${ks.map((k) => `${NAME[k]} ${counts[k]} 个`).join('、')}，∴ ${probText(ks)}，符合要求。`);
}
/** 做不到：只有最后一题有这个按钮 */
function giveUp() {
  const L = LEVELS[level];
  if (solved || !L.trick) return;
  say('ok', `∵ 可能性一样大要求红球和白球一样多，${L.total} 的一半是 ${L.total / 2}，不是整数，∴ 用 ${L.total} 个球做不到。用 ${L.total - 1} 个或者 ${L.total + 1} 个就可以。`);
  solved = true;
  done.add(level);
  render();
}
function say(tone, text) {
  nowEl.dataset.tone = tone;
  nowEl.innerHTML = rs(text);
}
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}

// ---------- 装球、换题 ----------
function step(k, d) {
  if (solved) return;
  const n = total();
  if (d < 0 ? counts[k] <= 0 : counts[k] >= MAX_EACH || n >= MAX_ALL) return;
  counts[k] += d;
  // 改了袋子，上一回的话就不算了
  nowEl.dataset.tone = '';
  nowEl.textContent = d > 0 ? `放进一个${NAME[k]}。现在 ${probText([k])}。` : `拿走一个${NAME[k]}。${n + d ? `现在 ${probText([k])}。` : '袋里空了。'}`;
  render();
}
function clearAll() {
  if (solved) return;
  counts = [0, 0, 0];
  nowEl.dataset.tone = '';
  nowEl.textContent = '袋里空了。';
  render();
}
function loadLevel(i) {
  level = i;
  counts = [...LEVELS[i].start];
  solved = false;
  nowEl.dataset.tone = '';
  nowEl.textContent = LEVELS[i].start.some((c) => c) ? `袋里已经是 ${probText([0, 1])}。添一些，或者拿走一些。` : '装好了就按「对一对」。';
  render();
}
function next() {
  if (!solved) return;
  if (finished) {
    // 再来一遍：回到第 1 题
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
  // 五道题都对过了：说完总结，按钮变成「再来一遍」
  say('ok', `${LEVELS.length} 道题都对过了。∵ 袋里 n 个球，每个球被摸到的可能性相同，一种颜色 m 个，∴ 摸到这种颜色的概率是 m/n。`);
  finished = true;
  nextBtn.textContent = '再来一遍';
}

// ---------- 事件 ----------
for (const b of stepBtns) b.addEventListener('click', () => step(Number(b.dataset.c), Number(b.dataset.d)));
checkBtn.addEventListener('click', judge);
trickBtn.addEventListener('click', giveUp);
nextBtn.addEventListener('click', next);
clearBtn.addEventListener('click', clearAll);

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
loadLevel(0);

// 留一个口给自测和截图摆位：装球、换题、读状态
const api = {
  step, clearAll, loadLevel, judge, giveUp, next,
  state: () => ({ level, counts: [...counts], n: total(), solved, done: [...done], probs: [...probsEl.querySelectorAll('.tp-chip')].map((c) => c.textContent), step: stepEl.textContent, ask: askEl.textContent, tone: nowEl.dataset.tone, now: nowEl.textContent, balls: (objEl.innerHTML.match(/class="sw-(r|w|y)"/g) || []).map((c) => c.slice(-2, -1)), trickShown: !trickBtn.hidden, nextShown: !nextBtn.hidden, checkDisabled: checkBtn.disabled, nextText: nextBtn.textContent, disabled: stepBtns.map((b) => b.disabled) }),
};
if (Q.has('pv') || Q.has('selftest')) {
  window.__bag = api;
  if (Q.has('pv')) {
    // ?pv=1&lv=3&r=5&w=5&y=0&check：摆到第 lv 题（从 0 数），在开局的袋子上再装 r、w、y 个球（clear 是先倒空），带 check 就对一对，giveup 是按做不到
    const lv = Math.max(0, Math.min(LEVELS.length - 1, Number(Q.get('lv')) || 0));
    api.loadLevel(lv);
    const r = Number(Q.get('r')) || 0, w = Number(Q.get('w')) || 0, y = Number(Q.get('y')) || 0;
    for (let i = 0; i < r; i++) api.step(0, 1);
    for (let i = 0; i < w; i++) api.step(1, 1);
    for (let i = 0; i < y; i++) api.step(2, 1);
    if (Q.has('clear')) api.clearAll();
    if (Q.has('check')) api.judge();
    if (Q.has('giveup')) api.giveUp();
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const st = () => api.state();
  const count = (html, re) => (html.match(re) || []).length;

  // ---------- 开局 ----------
  let s0 = st();
  check('开局是第 1 题：袋里没有球，三个概率都是 —（还没有球，算不了），一共 0 个球，题干是「只放红球和白球」', s0.level === 0 && s0.counts.join() === '0,0,0' && s0.probs.join('|') === 'P(红)—|P(白)—|P(黄)—|一共0 个球' && s0.ask === LEVELS[0].ask && s0.step === `第 1 题，共 ${LEVELS.length} 题` && objEl.textContent.includes('袋里还没有球'), JSON.stringify(s0.probs));
  check('开局：三个「−」按不动，「+」能按；对一对能按，做不到和下一题真的没画出来（不只是 hidden 属性）', s0.disabled.join() === 'true,false,true,false,true,false' && !s0.checkDisabled && !s0.trickShown && !s0.nextShown && trickBtn.offsetParent === null && nextBtn.offsetParent === null && nowEl.textContent === '装好了就按「对一对」。', `${s0.disabled} ${nowEl.textContent}`);

  // ---------- 装一个 ----------
  stepBtns[1].click();
  let s1 = st();
  check('按红球的「+」：袋里一个红球，P(红) = 1，没有的白球、黄球概率是 0，一共 1 个球；话说放进一个红球', s1.counts.join() === '1,0,0' && s1.balls.join('') === 'r' && s1.probs.join('|') === 'P(红)1|P(白)0|P(黄)0|一共1 个球' && s1.now === '放进一个红球。现在 P(红) = 1。' && s1.disabled.join() === 'false,false,true,false,true,false', `${s1.probs} ${s1.now}`);
  stepBtns[3].click();
  stepBtns[3].click();
  let s3 = st();
  check('一红二白：球画成 1 个红 2 个白，P(红) = 1/3，P(白) = 2/3', s3.balls.join('') === 'rww' && s3.probs.join('|') === 'P(红)1/3|P(白)2/3|P(黄)0|一共3 个球' && objEl.querySelector('svg').getAttribute('aria-label') === '袋里的球：红球 1 个，白球 2 个，黄球 0 个', `${s3.balls} ${s3.probs} ${objEl.querySelector('svg')?.getAttribute('aria-label')}`);
  stepBtns[2].click();
  check('按白球的「−」：拿走一个白球，一红一白，两个概率都是 1/2', st().counts.join() === '1,1,0' && st().probs.slice(0, 2).join('|') === 'P(红)1/2|P(白)1/2' && st().now === '拿走一个白球。现在 P(白) = 1/2。', `${st().counts} ${st().now}`);
  stepBtns[2].click();
  stepBtns[2].click();
  stepBtns[0].click();
  stepBtns[0].click();
  check('白球拿光了再按「−」按不动，红球也是：袋里空了', st().counts.join() === '0,0,0' && st().now === '拿走一个红球。袋里空了。' && st().disabled.join() === 'true,false,true,false,true,false' && objEl.textContent.includes('袋里还没有球'), st().now);

  // ---------- 没约分的分数两个都写 ----------
  api.step(0, 1); api.step(0, 1); api.step(1, 1); api.step(1, 1); api.step(1, 1); api.step(1, 1);
  check('二红四白：没约分的分数两个都写，P(红) = 2/6 = 1/3，P(白) = 4/6 = 2/3，P(黄) = 0', st().probs.join('|') === 'P(红)2/6 = 1/3|P(白)4/6 = 2/3|P(黄)0|一共6 个球', st().probs.join());

  // ---------- 第 1 题：各一半 ----------
  api.loadLevel(0);
  checkBtn.click();
  check('空袋子对一对：说袋里还没有球', st().tone === 'bad' && st().now === '袋里还没有球，先按「+」装几个。' && !st().solved, st().now);
  api.step(1, 1); api.step(1, 1); api.step(0, 1);
  checkBtn.click();
  let w1 = st();
  check('一红二白对一对：不对，说 ∵ 3 个球、红球 1 个 ∴ P(红) = 1/3，不是 1/2；「∵」「∴」包成放大的记号', w1.tone === 'bad' && w1.now === '∵ 袋里 3 个球，红球 1 个，每个球被摸到的可能性相同，∴ P(红) = 1/3，不是 1/2。' && !w1.solved && count(nowEl.innerHTML, /class="rs/g) === 2, w1.now);
  api.step(2, 1);
  checkBtn.click();
  check('放了黄球：说这一题只放红球和白球', st().tone === 'bad' && st().now === '这一题只放红球和白球。袋里现在有 1 个黄球，按「−」拿走。', st().now);
  api.step(2, -1); api.step(0, 1);
  checkBtn.click();
  let r1 = st();
  check('二红二白对一对：对了，说 ∵ 4 个球、红球 2 个、白球 2 个 ∴ P(红) = 2/4 = 1/2，P(白) = 2/4 = 1/2；出现下一题，对一对按不动', r1.tone === 'ok' && r1.now === '∵ 袋里 4 个球，每个球被摸到的可能性相同，红球 2 个、白球 2 个，∴ P(红) = 2/4 = 1/2，P(白) = 2/4 = 1/2，符合要求。' && r1.solved && r1.nextShown && r1.checkDisabled && r1.done.join() === '0', r1.now);
  check('对了以后再装球装不进去', (api.step(0, 1), st().counts.join() === '2,2,0'));
  api.step(1, -1);
  check('对了以后六个步进按钮都灰掉，按不动', st().counts.join() === '2,2,0' && st().disabled.join() === 'true,true,true,true,true,true' && st().balls.join('') === 'rrww', `${st().disabled.join()} ${st().balls.join()} ${st().counts}`);

  // ---------- 第 2 题：三种颜色 ----------
  nextBtn.click();
  let l2 = st();
  check('按下一题：第 2 题，袋子清空，话回到开局的样了', l2.level === 1 && l2.counts.join() === '0,0,0' && l2.ask === LEVELS[1].ask && l2.step === '第 2 题，共 5 题' && !l2.solved && !l2.nextShown && !l2.checkDisabled && nowEl.textContent === '装好了就按「对一对」。', `${l2.level} ${l2.ask}`);
  for (const k of [0, 1, 2]) api.step(k, 1);
  checkBtn.click();
  check('一红一白一黄：不对，P(红) = 1/3 不是 1/2', st().tone === 'bad' && st().now === '∵ 袋里 3 个球，红球 1 个，每个球被摸到的可能性相同，∴ P(红) = 1/3，不是 1/2。', st().now);
  api.step(0, 1);
  checkBtn.click();
  check('二红一白一黄：对了，三个概率 1/2、1/4、1/4', st().tone === 'ok' && st().now.includes('∴ P(红) = 2/4 = 1/2，P(白) = 1/4，P(黄) = 1/4，符合要求。') && st().done.join() === '0,1', st().now);
  // 重做第 2 题：都乘 2 也对
  api.loadLevel(1);
  for (let i = 0; i < 4; i++) api.step(0, 1);
  for (let i = 0; i < 2; i++) api.step(1, 1);
  for (let i = 0; i < 2; i++) api.step(2, 1);
  checkBtn.click();
  check('四红二白二黄（都乘 2）也对：4/8 = 1/2，2/8 = 1/4', st().tone === 'ok' && st().now.includes('∴ P(红) = 4/8 = 1/2，P(白) = 2/8 = 1/4，P(黄) = 2/8 = 1/4，符合要求。') && st().probs.join('|') === 'P(红)4/8 = 1/2|P(白)2/8 = 1/4|P(黄)2/8 = 1/4|一共8 个球', st().now);

  // ---------- 第 3 题：用 8 个球 ----------
  nextBtn.click();
  check('第 3 题：袋子清空，题干是用 8 个球', st().level === 2 && st().counts.join() === '0,0,0' && st().ask === LEVELS[2].ask, st().ask);
  api.step(0, 1); api.step(1, 1); api.step(1, 1); api.step(1, 1);
  checkBtn.click();
  check('一红三白（4 个球）：不对，说要用 8 个球', st().tone === 'bad' && st().now === '这一题要用 8 个球，袋里现在是 4 个。', st().now);
  for (let i = 0; i < 3; i++) api.step(0, 1);
  api.step(2, 1);
  checkBtn.click();
  check('四红三白一黄：对了，1/2、3/8、1/8', st().tone === 'ok' && st().now.includes('∴ P(红) = 4/8 = 1/2，P(白) = 3/8，P(黄) = 1/8，符合要求。') && st().balls.length === 8, st().now);

  // ---------- 第 4 题：3 红 5 白改成公平 ----------
  nextBtn.click();
  let l4 = st();
  check('第 4 题：一开局袋里就是 3 红 5 白，话说的是现在的概率', l4.level === 3 && l4.counts.join() === '3,5,0' && l4.balls.join('') === 'rrrwwwww' && nowEl.textContent === '袋里已经是 P(红) = 3/8，P(白) = 5/8。添一些，或者拿走一些。' && l4.probs.slice(0, 2).join('|') === 'P(红)3/8|P(白)5/8', `${l4.counts} ${nowEl.textContent}`);
  checkBtn.click();
  check('不动就对一对：不对，P(红) = 3/8 和 P(白) = 5/8 不相等', st().tone === 'bad' && st().now === '∵ 袋里 8 个球，红球 3 个，每个球被摸到的可能性相同，∴ P(红) = 3/8，和 P(白) = 5/8 不相等。', st().now);
  api.step(0, 1); api.step(0, 1);
  checkBtn.click();
  check('添 2 个红球（5 红 5 白）：对了', st().tone === 'ok' && st().now === '∵ 袋里 10 个球，每个球被摸到的可能性相同，红球 5 个、白球 5 个，∴ P(红) = 5/10 = 1/2，P(白) = 5/10 = 1/2，符合要求。', st().now);
  api.loadLevel(3);
  for (let i = 0; i < 2; i++) api.step(1, -1);
  checkBtn.click();
  check('重做：拿走 2 个白球（3 红 3 白）也对', st().tone === 'ok' && st().counts.join() === '3,3,0' && st().now.includes('∴ P(红) = 3/6 = 1/2，P(白) = 3/6 = 1/2，符合要求。'), st().now);

  // ---------- 第 5 题：7 个球 ----------
  nextBtn.click();
  let l5 = st();
  check('第 5 题：题干是用 7 个球，有「做不到」按钮', l5.level === 4 && l5.ask === LEVELS[4].ask && l5.trickShown && !l5.nextShown, `${l5.ask} ${l5.trickShown}`);
  for (let i = 0; i < 3; i++) api.step(0, 1);
  for (let i = 0; i < 4; i++) api.step(1, 1);
  checkBtn.click();
  check('三红四白（7 个）对一对：不对，3/7 和 4/7 不相等', st().tone === 'bad' && st().now === '∵ 袋里 7 个球，红球 3 个，每个球被摸到的可能性相同，∴ P(红) = 3/7，和 P(白) = 4/7 不相等。' && !st().solved, st().now);
  api.step(0, 1); api.step(1, -1);
  checkBtn.click();
  check('四红三白也不对', st().tone === 'bad' && st().now.includes('P(红) = 4/7，和 P(白) = 3/7 不相等'), st().now);
  for (let i = 0; i < 3; i++) api.step(1, -1);
  for (let i = 0; i < 3; i++) api.step(0, 1);
  checkBtn.click();
  check('七个红球也不对：P(红) = 1，和 P(白) = 0 不相等', st().tone === 'bad' && st().now === '∵ 袋里 7 个球，红球 7 个，每个球被摸到的可能性相同，∴ P(红) = 1，和 P(白) = 0 不相等。', st().now);
  trickBtn.click();
  let t5 = st();
  check('按「做不到」：对了，说 ∵ 7 的一半是 3.5，不是整数 ∴ 做不到；按钮收起来，出现「再来一遍」', t5.tone === 'ok' && t5.now === '∵ 可能性一样大要求红球和白球一样多，7 的一半是 3.5，不是整数，∴ 用 7 个球做不到。用 6 个或者 8 个就可以。' && t5.solved && !t5.trickShown && t5.nextShown && t5.nextText === '下一题' && t5.done.length === 5, t5.now);
  nextBtn.click();
  check('最后一题的下一题：五道题都对了，说总结，「下一题」变成「再来一遍」', st().level === 4 && st().now === '5 道题都对过了。∵ 袋里 n 个球，每个球被摸到的可能性相同，一种颜色 m 个，∴ 摸到这种颜色的概率是 m/n。' && st().nextText === '再来一遍' && st().nextShown, st().now);
  nextBtn.click();
  check('再来一遍：回到第 1 题，袋子空了', st().level === 0 && st().counts.join() === '0,0,0' && !st().solved && st().done.length === 0 && st().nextText === '下一题' && !st().nextShown, `${st().level} ${st().counts}`);

  // ---------- 上限 ----------
  for (let i = 0; i < 12; i++) api.step(0, 1);
  check('红球最多放 10 个：按了 12 次「+」只有 10 个，红球的「+」按不动', st().counts.join() === '10,0,0' && st().disabled.join() === 'false,true,true,false,true,false', `${st().counts} ${st().disabled}`);
  for (let i = 0; i < 3; i++) api.step(1, 1);
  check('袋里一共最多 12 个球：红 10 白 2 以后白球的「+」也按不动', st().counts.join() === '10,2,0' && st().disabled.join() === 'false,true,false,true,true,true', `${st().counts} ${st().disabled}`);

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
    for (const el of [...document.querySelectorAll('.tp-ask, .tp-probs, .tp-ctl, .tp-btns, .tp-now, #obj svg')]) {
      if (!el) continue;
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of liveButtons()) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    // 概率和次数没伸出各自的格子
    for (const el of [...document.querySelectorAll('.tp-chip, .tp-count, .tp-name')]) if (el.scrollWidth > el.clientWidth + 1) bad.push(`「${el.textContent}」伸出格子`);
    // 球上的字没有（不写号码）；图里的字都在图里、两两不叠
    const svg = objEl.querySelector('svg');
    if (svg) {
      const vb = svg.viewBox.baseVal;
      [...svg.querySelectorAll('text')].forEach((t) => {
        const b = t.getBBox();
        if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) bad.push(`图上的「${t.textContent}」伸出图`);
      });
      // 球两两不叠：相邻两个球心的距离不小于直径
      const cs = [...svg.querySelectorAll('circle.sw-rim')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]);
      for (let i = 1; i < cs.length; i++) if (cs[i][0] - cs[i - 1][0] < 26 - 0.01 && Math.abs(cs[i][1] - cs[i - 1][1]) < 26) bad.push('图上的球叠在一起');
    }
    [root.style.width, tp.style.width, tp.style.margin, root.style.fontSize] = prev;
    return bad;
  };
  const liveButtons = () => [...document.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  api.loadLevel(2);
  for (let i = 0; i < 4; i++) api.step(0, 1);
  for (let i = 0; i < 3; i++) api.step(1, 1);
  api.step(2, 1);
  checkBtn.click(); // 八个球、最长的一句对的话
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下（第 3 题对了以后），题干、八个球、概率、三排按钮和话都在小件里，字没伸出按钮和格子，球没叠', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  check('所有按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  check('「−」「+」按钮不小于 44 像素宽', Math.min(...stepBtns.map((b) => b.getBoundingClientRect().width)) >= 44, String(Math.min(...stepBtns.map((b) => b.getBoundingClientRect().width))));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  api.loadLevel(0);
  return { checks };
});
