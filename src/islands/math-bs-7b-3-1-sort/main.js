// 分一分：北师大版七年级下册第三章第 1 节「动手」里的小件。十二件事，每件事按「必然事件」「不可能事件」「随机事件」里的一张。
// 判断的依据只有一条：条件给定以后，这件事是一定发生、一定不发生，还是两种可能都有。按错了会说出依据。
// 引擎和闯关小件是同一套：每题 100 分，答错一次扣 40；成绩单列出答错过的卡片和要点。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg, parseChance } from '../_shared/chance.js';

/** 把一份画图说明包成一张小图，高度按图的种类定（样式表里窄屏再缩） */
const figOf = (spec, h) => {
  const kind = spec.trim().split(/\s+/)[0];
  const { svg, box } = chanceSvg(kind, parseChance(spec.slice(spec.indexOf(kind) + kind.length)));
  const pad = 6;
  return `<svg class="gq-pf gq-ch" style="--ch-h:${h}rem" viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
};
/** 教材图 3-1：从 12 点方向顺时针每一格的颜色 */
const W12 = '黄,-,绿,-,绿,-,绿,-,绿,红,黄,-';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成
const KIND = { cer: '必然事件', imp: '不可能事件', rnd: '随机事件' };
const ORDER = ['cer', 'imp', 'rnd'];

// text 是这件事，ans 是对的那一张，fact 是判断的依据（讲评和按错时都说它）
const CARDS = [
  { text: '掷一枚质地均匀的骰子，掷出的点数是 7。', ans: 'imp', fact: '骰子只有 1 到 6 六个点数，没有 7' },
  { text: '打开电视，正在播动画片。', ans: 'rnd', fact: '打开时可能正在播动画片，也可能在播别的节目' },
  { text: '掷一枚骰子，掷出的点数小于 7。', ans: 'cer', fact: '点数是 1 到 6，每一个都小于 7' },
  { text: '口袋里只有白球，任意摸出一个，是红球。', ans: 'imp', fact: '口袋里没有红球', fig: figOf('bags items=5个白球', 7) },
  { text: '明天下雨。', ans: 'rnd', fact: '明天可能下雨，也可能不下' },
  { text: '太阳从东方升起。', ans: 'cer', fact: '太阳每天都从东方升起' },
  { text: '买一张彩票，中奖。', ans: 'rnd', fact: '这一张可能中奖，也可能不中奖，只是中奖的可能性很小' },
  { text: '10 个同类产品里有 9 个合格品、1 个次品，从中一次性任意抽出 2 个，抽到的都是次品。', ans: 'imp', fact: '次品只有 1 个，抽不出两个次品' },
  { text: '将花生油滴入水中，油会浮在水面上。', ans: 'cer', fact: '油比水轻，每次都浮在水面上' },
  { text: '图 3-1 的转盘转动一次，指针落在红色区域。', ans: 'rnd', fact: '红色区域有 1 格，转盘上还有别的格子，指针可能停在红色区域，也可能不停在', fig: figOf(`wheel n=12 order=${W12} ptr=1`, 9) },
  { text: '口袋里有 8 个红球、2 个白球，任意摸出一个，是白球。', ans: 'rnd', fact: '白球只有 2 个，摸到白球的可能性小，但袋里有白球，就可能摸到', fig: figOf('bags items=8个红球|2个白球', 7) },
  { text: '口袋里有 8 个红球、2 个白球，任意摸出 3 个球，其中至少有 1 个红球。', ans: 'cer', fact: '白球只有 2 个，摸 3 个球至少有一个是红球，每次都这样', fig: figOf('bags items=8个红球|2个白球', 7) },
];
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (html) => html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
/** 按错了的时候说的话：写成「∵ 依据，∴ 结论」 */
function missWhy(card, picked) {
  const f = card.fact;
  if (picked === 'cer' && card.ans === 'imp') return `∵ ${f}，∴ 这件事一定不会发生，不是一定会发生。`;
  if (picked === 'imp' && card.ans === 'cer') return `∵ ${f}，∴ 这件事一定会发生，不是一定不会发生。`;
  if (picked === 'rnd' && card.ans === 'cer') return `∵ ${f}，∴ 这件事每次都发生，是一定会发生的必然事件，不是随机事件。`;
  if (picked === 'rnd' && card.ans === 'imp') return `∵ ${f}，∴ 这件事没有发生的可能。可能发生也可能不发生的才是随机事件。`;
  if (picked === 'cer') return `∵ ${f}，∴ 这件事不是一定会发生，是随机事件。可能性小也不是不可能。`;
  return `∵ ${f}，∴ 这件事有发生的可能，不是不可能事件。可能性小也仍然可能发生。`;
}
const noteOf = (card) => (card.ans === 'cer' ? `∵ ${card.fact}，∴ 这件事一定会发生，是必然事件。` : card.ans === 'imp' ? `∵ ${card.fact}，∴ 这件事一定不会发生，是不可能事件。` : `∵ ${card.fact}，∴ 这件事可能发生也可能不发生，是随机事件。`);

const gq = $('#gq'), board = $('#board'), actionsEl = $('#actions'), fx = $('#fx');
const dotsEl = $('#dots'), scoreEl = $('#score');
const askEl = $('#ask'), sayEl = $('#say'), promptEl = $('#prompt');
const modalEl = $('#modal'), cardEl = $('#card');
// 从课页图题上「全屏打开」时独占整个窗口；嵌在课页里时不定高，高度报给课页
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';

const G = { screen: 'start', idx: 0, miss: 0, reveal: false, score: 0, marks: [], log: [], order: [], tried: new Set() };
let busy = false;
const cur = () => CARDS[G.order[G.idx]];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function startGame() {
  flushWait();
  hideModal();
  Object.assign(G, { screen: 'play', idx: 0, score: 0, miss: 0, reveal: false });
  G.marks = [];
  G.log = [];
  G.order = shuffle(CARDS.map((_, i) => i)); // 卡片每局换顺序
  busy = false;
  loadItem();
}
function loadItem() {
  G.miss = 0;
  G.reveal = false;
  G.tried.clear();
  busy = false;
  askEl.textContent = '这件事属于哪一类事件？';
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  renderTop();
  render();
  if (!INSTANT) board.animate([{ opacity: 0, transform: 'translateY(1.2rem)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
}
function say(html, tone) {
  sayEl.innerHTML = rs(html);
  promptEl.dataset.tone = tone || '';
  fitHeight(); // 讲评的话写在台面上头那一行，长了会把台面挤矮、题干压进卡片：这里也量一次
}
function miss(html) {
  G.miss += 1;
  if (G.miss >= 2) G.reveal = true;
  sfx('bad');
  say(html, 'bad');
  render();
}
function right(html) {
  const c = cur();
  const pts = Math.max(20, 100 - 40 * G.miss);
  G.score += pts;
  G.marks[G.idx] = pts;
  if (G.miss) G.log.push({ title: c.text, note: noteOf(c) });
  sfx('ok');
  say(`对了。${html}`, 'ok');
  busy = true;
  renderTop();
  wait(next, G.miss ? 2600 : 1500);
}
let holdNext = false; // 自测用：停在这一张，好看按对以后的话
function next() {
  if (holdNext) return;
  busy = false;
  G.idx += 1;
  if (G.idx < G.order.length) loadItem();
  else showEnd();
}
let waitId = 0, waitFn = null;
function wait(fn, ms) {
  if (INSTANT) return fn();
  waitFn = fn;
  waitId = setTimeout(() => {
    waitId = 0;
    waitFn = null;
    fn();
  }, ms);
}
function flushWait() {
  clearTimeout(waitId);
  waitId = 0;
  waitFn = null;
}

// ---------- 台面 ----------

/** 台面上是一张卡片：一句话，有的带一张小图 */
function render() {
  const c = cur();
  board.innerHTML = `<div class="ev-card">${c.fig ? `<div class="ev-fig">${c.fig}</div>` : ''}<p class="ev-text">${c.text}</p></div>`;
  actionsEl.innerHTML = `<div class="gq-choices is-text st-choices">${ORDER.map((k) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt${G.tried.has(k) ? ' is-bad' : ''}${G.reveal && k === c.ans ? ' is-reveal' : ''}" data-kind="${k}"><span>${KIND[k]}</span></button>`).join('')}</div>`;
  fitHeight();
}
/** 小件的高度跟着题目长（样式表里只给了最矮 40rem）。一局里只长不缩：句子有长有短，每换一张卡片 iframe 跟着变高，
 *  下面的内容会上下跳；窗口大小变了从头量 */
let heightLock = 0;
function fitHeight() {
  gq.style.minHeight = '';
  heightLock = Math.max(heightLock, Math.ceil(gq.getBoundingClientRect().height));
  gq.style.minHeight = `${heightLock}px`;
}
addEventListener('resize', () => {
  heightLock = 0;
  requestAnimationFrame(fitHeight);
});
// 网页字体没到的时候字比后来的宽，量出来的高度不作数：字体到了重量一次
if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(fitHeight)));
function pick(kind) {
  if (G.screen !== 'play' || busy) return;
  const c = cur();
  const btn = actionsEl.querySelector(`[data-kind="${kind}"]`);
  if (kind === c.ans) {
    btn.classList.add('is-ok');
    return right(noteOf(c));
  }
  G.tried.add(kind);
  btn.classList.add('is-bad');
  miss(missWhy(c, kind));
}
function renderTop() {
  const playing = G.screen === 'play';
  dotsEl.innerHTML = playing
    ? G.order
        .map((_, i) => {
          const m = G.marks[i];
          return `<span class="gq-dot${m === 100 ? ' is-full' : m ? ' is-part' : i === G.idx ? ' is-now' : ''}"></span>`;
        })
        .join('')
    : '';
  scoreEl.innerHTML = `得分 <b>${G.score}</b>`;
}

// ---------- 开始、成绩单 ----------

function showModal(html) {
  cardEl.innerHTML = rs(html);
  modalEl.hidden = false;
}
function hideModal() {
  modalEl.hidden = true;
}
function showStart() {
  G.screen = 'start';
  flushWait();
  busy = false;
  renderTop();
  askEl.textContent = '';
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  board.innerHTML = '';
  actionsEl.innerHTML = '';
  showModal(`
    <h1>分一分</h1>
    <p class="gq-lead">十二件事，每件事按一张卡片。</p>
    <ol class="gq-intro"><li><b>必然事件</b><span>条件给定以后一定会发生</span></li><li><b>不可能事件</b><span>条件给定以后一定不会发生</span></li><li><b>随机事件</b><span>可能发生，也可能不发生</span></li></ol>
    <p class="gq-rule">每题 100 分，答错一次扣 40。错两次，对的那张会亮出来。</p>
    <div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="start">开始</button></div>`);
}
function showEnd() {
  G.screen = 'end';
  sfx('round');
  renderTop();
  const max = 100 * CARDS.length;
  const log = G.log.length
    ? `<div class="gq-scroll"><h3>这一局答错过的卡片</h3><ul class="gq-log">${G.log.map((l) => `<li><b>${l.title}</b><span>${l.note}</span></li>`).join('')}</ul></div>`
    : '<p class="gq-lead">全部一次答对。</p>';
  showModal(`<h2>成绩单</h2><p class="gq-total"><b>${G.score}</b> / ${max}</p><p class="gq-lead">十二张里一次答对 ${G.marks.filter((m) => m === 100).length} 张。</p>${log}<div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="again">再来一遍</button></div>`);
}
function askRestart() {
  if (G.screen !== 'play' || (G.idx === 0 && G.miss === 0 && G.score === 0)) return startGame();
  flushWait();
  showModal(`<h2>重新开始？</h2><p class="gq-lead">这一局的分数会清零。</p><div class="gq-cta"><button type="button" class="pg-button pg-button--ghost gq-lg" data-act="no">继续玩</button><button type="button" class="pg-button gq-lg" data-act="yes">重新开始</button></div>`);
}
function resume() {
  hideModal();
  if (busy) wait(next, 600);
}

// ---------- 事件 ----------

actionsEl.addEventListener('click', (e) => {
  audioStart();
  const opt = e.target.closest('[data-kind]');
  if (opt) pick(opt.dataset.kind);
});
cardEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  audioStart();
  const act = b.dataset.act;
  if (act === 'no') return resume();
  startGame();
});
$('#restart').addEventListener('click', () => {
  audioStart();
  askRestart();
});
gq.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('button, input') && modalEl.hidden && waitFn) {
    flushWait();
    next();
  }
}, true);
$('#sound').addEventListener('click', () => {
  soundOn = !soundOn;
  audioStart();
  $('#sound').textContent = soundOn ? '音效：开' : '音效：关';
  $('#sound').setAttribute('aria-pressed', String(soundOn));
});

// ---------- 声音 ----------

let ac = null, soundOn = true;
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
function beep(freq, at, dur, type = 'sine', gain = 0.12) {
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
function sfx(name) {
  if (!soundOn || !ac || ac.state !== 'running') return;
  if (name === 'ok') {
    beep(660, 0, 0.14);
    beep(880, 0.09, 0.2);
  } else if (name === 'bad') beep(170, 0, 0.22, 'triangle', 0.2);
  else if (name === 'round') [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.11, 0.24, 'sine', 0.1));
}

// ---------- 启动 ----------

watchTheme(() => {});
applyTheme(readTheme());
showStart();

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = { G, CARDS, cur, startGame, pick, showEnd, missWhy, busy: () => busy, hold: (v) => (holdNext = v), state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.innerHTML }) };
  if (Q.has('pv')) {
    startGame();
    G.order = CARDS.map((_, i) => i);
    G.idx = Math.max(0, Math.min(CARDS.length - 1, Number(Q.get('i')) || 0));
    loadItem();
    if (Q.has('end')) {
      Object.assign(G, { score: 820 });
      G.marks = CARDS.map((_, i) => (i % 3 === 0 ? 60 : i % 5 === 0 ? 20 : 100));
      G.log = [{ title: CARDS[0].text, note: noteOf(CARDS[0]) }, { title: CARDS[10].text, note: noteOf(CARDS[10]) }];
      showEnd();
    } else if (Q.has('miss')) pick(ORDER.filter((k) => k !== cur().ans)[0]);
    else if (Q.has('ok')) pick(cur().ans);
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const liveButtons = () => [...gq.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  const buttonHeights = () => Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height));
  const clipped = () =>
    liveButtons()
      .map((b) => {
        const cs = getComputedStyle(b);
        const avail = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const rg = document.createRange();
        rg.selectNodeContents(b);
        const r = rg.getBoundingClientRect();
        return { t: b.textContent.slice(0, 16), bad: r.width > avail + 1 };
      })
      .filter((x) => x.bad)
      .map((x) => x.t);
  const text = () => sayEl.textContent;
  /** 卡片上的字没被盖住：卡片的底边在答案卡片的顶边之上，顶边在顶栏的底边之下。
   *  2026-12-30 七下 2.4 的线上截图才看出题干折行时被卡片盖住（小件写死 40rem 高），以前的检查只量横向 */
  const coveredAll = [];
  const seeQ = () => {
    const card = board.querySelector('.ev-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const bar = document.querySelector('.gq-bar').getBoundingClientRect();
    const c = actionsEl.querySelector('.gq-choices').getBoundingClientRect();
    const under = c.top - r.bottom, over = r.top - bar.bottom;
    if (under < -0.5 || over < -0.5) coveredAll.push(`${cur().text.slice(0, 14)}：压进卡片 ${(-under).toFixed(0)} 像素${over < 0 ? `，顶出顶栏 ${(-over).toFixed(0)} 像素` : ''}`);
  };

  // ---------- 卡片本身 ----------
  let bad = [];
  CARDS.forEach((c, k) => {
    if (!ORDER.includes(c.ans)) bad.push(`第 ${k + 1} 张的类别不对`);
    if (c.text.length < 4) bad.push(`第 ${k + 1} 张没写这件事`);
    if (!c.fact || c.fact.length < 6) bad.push(`第 ${k + 1} 张没写判断的依据`);
    for (const p of ORDER) if (p !== c.ans && !missWhy(c, p).includes(c.fact)) bad.push(`第 ${k + 1} 张按「${KIND[p]}」时的话没带到依据`);
    if (!noteOf(c).includes(KIND[c.ans]) || !noteOf(c).includes(c.fact)) bad.push(`第 ${k + 1} 张的讲评里没有类别或者依据`);
    if (c.fig && !c.fig.includes('<svg')) bad.push(`第 ${k + 1} 张的图不对`);
  });
  const count = ORDER.map((k) => CARDS.filter((c) => c.ans === k).length);
  check('十二张卡片：必然事件 4 张、不可能事件 3 张、随机事件 5 张，各不相同；每张都写了这件事、判断的依据，按错和讲评的话都带着依据', CARDS.length === 12 && new Set(CARDS.map((c) => c.text)).size === 12 && !bad.length && count.join() === '4,3,5', bad.join('；') + ' ' + count.join());
  check('讲评的话按类别说：必然事件说「一定会发生」，不可能事件说「一定不会发生」，随机事件说「可能发生也可能不发生」', noteOf({ ans: 'cer', fact: '甲' }).includes('一定会发生') && noteOf({ ans: 'imp', fact: '甲' }).includes('一定不会发生') && noteOf({ ans: 'rnd', fact: '甲' }).includes('可能发生也可能不发生'));
  // 带图的三张：图上写的数和事情对得上
  const words = (html) => [...html.matchAll(/class="sw-bt"[^>]*>([^<]+)</g)].map((m) => m[1]).join();
  check('带图的三张：口袋里写的球数和事情里说的一样；转盘是图 3-1 的十二格', words(CARDS[3].fig) === '5个白球' && words(CARDS[10].fig) === '8个红球,2个白球' && words(CARDS[11].fig) === '8个红球,2个白球' && (CARDS[9].fig.match(/class="sw sw-/g) || []).length === 12 && CARDS[9].fig.includes('sw-ptr'), [words(CARDS[3].fig), words(CARDS[10].fig), (CARDS[9].fig.match(/class="sw sw-/g) || []).length].join(' / '));

  // ---------- 逐张走一遍 ----------
  startGame();
  check('一开局是第一张卡片：台面上是一件事，下面三张卡片依次是必然事件、不可能事件、随机事件', G.screen === 'play' && modalEl.hidden && board.querySelector('.ev-text')?.textContent === cur().text && [...actionsEl.querySelectorAll('.gq-opt')].map((b) => b.textContent.trim()).join() === '必然事件,不可能事件,随机事件' && dotsEl.querySelectorAll('.gq-dot').length === 12 && board.getAttribute('aria-hidden') === 'true', board.textContent);
  bad = [];
  let minH = buttonHeights();
  for (let i = 0; i < CARDS.length; i++) {
    // 每一张都先按错的、再按对的
    const c = cur(), wrongKinds = ORDER.filter((k) => k !== c.ans);
    for (const k of wrongKinds) pick(k);
    if (!G.reveal || G.miss !== 2 || !actionsEl.querySelector('.is-reveal')) bad.push(`第 ${i + 1} 张错了两次没有亮出对的`);
    if ([...actionsEl.querySelectorAll('.gq-opt.is-bad')].length !== 2) bad.push(`第 ${i + 1} 张错了两次没有留下记号`);
    if (promptEl.dataset.tone !== 'bad') bad.push(`第 ${i + 1} 张按错以后不是红色的提示`);
    holdNext = true;
    pick(c.ans);
    const said = text();
    holdNext = false;
    next();
    if (G.marks[i] !== 20) bad.push(`第 ${i + 1} 张亮出答案后按对没有得 20 分`);
    if (!said.startsWith('对了。') || !said.includes(noteOf(c))) bad.push(`第 ${i + 1} 张按对以后没讲依据：${said.slice(0, 30)}`);
    minH = Math.min(minH, buttonHeights());
    if (i < CARDS.length - 1 && (G.idx !== i + 1 || G.screen !== 'play')) bad.push(`第 ${i + 1} 张以后没有走到下一张`);
  }
  check('十二张挨个走：每张按错两次留下两个记号、亮出对的；再按对得 20 分、讲依据、走到下一张', !bad.length, bad.slice(0, 4).join('；'));
  check('十二张走完：240 分，出成绩单，答错过的 12 张都记在上面', G.screen === 'end' && G.score === 240 && G.log.length === 12 && cardEl.querySelectorAll('.gq-log li').length === 12 && cardEl.textContent.includes('240') && cardEl.textContent.includes('/ 1200'), `${G.score} ${G.log.length}`);

  // ---------- 分数、按错的话 ----------
  startGame();
  G.order = CARDS.map((_, i) => i);
  G.idx = 0;
  loadItem();
  let c = cur(); // 掷出 7 点：不可能事件
  holdNext = true;
  pick(c.ans);
  const said1 = text();
  holdNext = false;
  next();
  check('第一张一次答对：100 分，说这件事一定不会发生', G.score === 100 && G.marks[0] === 100 && said1.includes('一定不会发生') && said1.includes('没有 7') && G.idx === 1, `${G.score} ${said1}`);
  c = cur(); // 打开电视：随机事件
  pick('cer');
  check('把随机事件按成必然事件：记一次错，说它可能不发生', G.miss === 1 && promptEl.dataset.tone === 'bad' && text().includes('也可能在播别的节目') && text().includes('随机事件') && actionsEl.querySelector('[data-kind="cer"]').classList.contains('is-bad') && !actionsEl.querySelector('.is-reveal'), text());
  pick('rnd');
  check('再按对：60 分', G.score === 160 && G.marks[1] === 60, String(G.score));
  c = cur(); // 点数小于 7：必然事件
  pick('rnd');
  check('把必然事件按成随机事件：说它每次都发生', G.miss === 1 && text().includes('每次都发生') && text().includes('必然事件'), text());
  pick('imp');
  check('再按成不可能事件：第二个记号，对的那张亮出来', G.miss === 2 && G.reveal && actionsEl.querySelector('[data-kind="cer"]').classList.contains('is-reveal'), text());
  pick('cer');
  check('按「必然事件」：20 分，成绩上记下这张和要点', G.score === 180 && G.log.length === 2 && G.log[1].note.includes('每一个都小于 7'), `${G.score} ${G.log.map((l) => l.note.slice(0, 20)).join(' / ')}`);
  c = cur(); // 只有白球的口袋摸出红球：不可能事件
  pick('rnd');
  check('把不可能事件按成随机事件：说它没有发生的可能', text().includes('没有发生的可能') && text().includes('口袋里没有红球'), text());
  c = cur(); // 8 红 2 白摸一个是白球：随机事件，可能性小
  G.idx = 10;
  loadItem();
  pick('imp');
  check('可能性小的随机事件按成不可能事件：说可能性小也仍然可能发生', G.miss === 1 && text().includes('仍然可能发生') && board.querySelector('.ev-fig svg'), text());

  // ---------- 版面：现在的窗口和嵌进课页的宽度 ----------
  const fitAll = (embed) => {
    const root = document.documentElement, prev = [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock];
    if (embed) {
      // 窗口比 720 宽就当嵌在 720 的课页栏里；窗口本身窄（手机宽）就按窗口宽。
      // 一局里只长不缩的那个最小高度要从头量：不清掉的话台面还是全屏那么高，纵向什么都量不出来
      heightLock = 0;
      Object.assign(gq.style, { width: window.innerWidth >= 720 ? '720px' : '', margin: '0 auto', height: '40rem', minHeight: '' });
      root.style.fontSize = '15px';
    }
    const out = [];
    G.screen = 'play';
    G.order = CARDS.map((_, i) => i);
    CARDS.forEach((_, k) => {
      G.idx = k;
      loadItem();
      const row = actionsEl.querySelector('.gq-choices');
      if (row.scrollWidth > row.clientWidth + 1) out.push(`第 ${k + 1} 张的卡片超出一行`);
      if (gq.scrollHeight > gq.clientHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1) out.push(`第 ${k + 1} 张挤出了台面`);
      clipped().forEach((t) => out.push(`第 ${k + 1} 张「${t}」伸出按钮`));
      const card = board.querySelector('.ev-card');
      if (card.scrollWidth > card.clientWidth + 1) out.push(`第 ${k + 1} 张的卡片文字伸出`);
      // 图上的每个字都在图里，字两两不叠
      const svg = card.querySelector('svg');
      if (svg) {
        const vb = svg.viewBox.baseVal;
        [...svg.querySelectorAll('text')].forEach((t) => {
          const b = t.getBBox();
          if (b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5) out.push(`第 ${k + 1} 张图上的「${t.textContent}」伸出图`);
        });
      }
      // 答错以后的提示最长：也要放得下
      pick(ORDER.filter((k2) => k2 !== cur().ans)[0]);
      if (gq.scrollHeight > gq.clientHeight + 1) out.push(`第 ${k + 1} 张答错以后挤出了台面`);
      if (sayEl.scrollWidth > sayEl.clientWidth + 1) out.push(`第 ${k + 1} 张答错的话伸出`);
    });
    [gq.style.width, gq.style.margin, gq.style.height, gq.style.minHeight, root.style.fontSize, heightLock] = prev;
    return out;
  };
  startGame();
  hideModal();
  const here = fitAll(false);
  heightLock = 0; // 全屏那一遍量出的最小高度不带进嵌入的那一遍
  const embed = fitAll(true);
  check('现在的窗口下，十二张卡片和答错以后的话都在台面里', !here.length, here.join('；'));
  check('按嵌进课页时的大小（高 40rem，宽 720 或者窗口宽）再量一遍也一样', !embed.length, embed.join('；'));
  check('按钮都不小于 44 像素高', minH >= 44, String(minH));
  startGame();
  showEnd();
  check('成绩单上能看到的按钮也够大', buttonHeights() >= 44, String(buttonHeights()));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  startGame();
  // 自测是全屏打开的（台面高 100vh），嵌在课页里时小件最矮只有 40rem，句子折行时才会被盖住：下面按嵌入模式把十二张都量一遍，量完换回去
  const mode0 = document.documentElement.dataset.mode;
  document.documentElement.dataset.mode = 'embed';
  heightLock = 0; fitHeight();
  const hs = [];
  CARDS.forEach((_, k) => {
    G.idx = k;
    loadItem();
    seeQ();
    hs.push(gq.getBoundingClientRect().height);
  });
  check('每一张卡片都在答案卡片之上、在顶栏之下（按嵌入模式量的）', coveredAll.length === 0, coveredAll.slice(0, 4));
  check('嵌入模式下一局里高度只长不缩', hs.every((h, i) => i === 0 || h >= hs[i - 1] - 1), hs.map((h) => Math.round(h)).join(','));
  document.documentElement.dataset.mode = mode0;
  heightLock = 0; fitHeight();
  showStart();
  return { checks };
});
