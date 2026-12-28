// 辨一辨：北师大版七年级下册第二章第 3 节「动手」里的小件。十二步推理，每一步按「性质」「判定」「说错了」里的一张。
// 性质：已知平行，推角的关系（两直线平行，同位角相等 / 内错角相等 / 同旁内角互补）。
// 判定：已知角的关系，推平行（同位角相等 / 内错角相等 / 同旁内角互补，两直线平行）。
// 说错了：同旁内角当成相等、内错角当成互补、没有给平行就用性质、拿性质去推平行。
// 引擎和闯关小件是同一套：每题 100 分，答错一次扣 40；成绩单列出答错过的卡片和要点。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时等待都立即完成
const KIND = { prop: '性质', crit: '判定', wrong: '说错了' };
const ORDER = ['prop', 'crit', 'wrong'];

// pre 是条件（写在「∵」后面），con 是结论（写在「∴」后面）。ans 是对的那一张；why 是讲解（照「∵ 已知，∴ 结论（理由）」写）；fix 是说错了的卡片应该怎么写
const CARDS = [
  { pre: 'a∥b，∠1 和 ∠2 是同位角', con: '∠1 = ∠2', ans: 'prop', why: '∵ a∥b（已知），∠1 和 ∠2 是同位角，∴ ∠1 = ∠2（两直线平行，同位角相等）。已知平行、推角的关系，用的是性质。' },
  { pre: '∠1 = ∠2，∠1 和 ∠2 是内错角', con: 'a∥b', ans: 'crit', why: '∵ ∠1 = ∠2（已知），∠1 和 ∠2 是内错角，∴ a∥b（内错角相等，两直线平行）。已知角的关系、推平行，用的是判定。' },
  { pre: 'a∥b，∠1 和 ∠2 是同旁内角', con: '∠1 = ∠2', ans: 'wrong', fix: '∠1 + ∠2 = 180°', why: '∵ a∥b（已知），∠1 和 ∠2 是同旁内角，∴ ∠1 + ∠2 = 180°（两直线平行，同旁内角互补），不是相等。' },
  { pre: '∠1 + ∠2 = 180°，∠1 和 ∠2 是同旁内角', con: 'a∥b', ans: 'crit', why: '∵ ∠1 + ∠2 = 180°（已知），∠1 和 ∠2 是同旁内角，∴ a∥b（同旁内角互补，两直线平行）。已知角的关系、推平行，用的是判定。' },
  { pre: '∠1 和 ∠5 是同位角', con: '∠5 = ∠1', ans: 'wrong', fix: '加上 a∥b，才有 ∠5 = ∠1', why: '只是同位角，不一定相等。要有 a∥b，才能写「∵ a∥b，∴ ∠5 = ∠1（两直线平行，同位角相等）」。' },
  { pre: 'a∥b，∠1 = ∠5', con: 'a∥b', ans: 'wrong', fix: '∠6 = ∠5 = ∠1', why: '要推的 a∥b 已经当条件给了，这一步什么也没推出来。a∥b 是用来推角的：∵ a∥b，∠6 和 ∠5 是同位角，∴ ∠6 = ∠5 = ∠1（两直线平行，同位角相等）。' },
  { pre: 'AB∥CD，∠1 和 ∠2 是内错角', con: '∠1 = ∠2', ans: 'prop', why: '∵ AB∥CD（已知），∠1 和 ∠2 是内错角，∴ ∠1 = ∠2（两直线平行，内错角相等）。已知平行、推角的关系，用的是性质。' },
  { pre: '∠2 = ∠M，∠2 和 ∠M 是同位角', con: 'AM∥BF', ans: 'crit', why: '∵ ∠2 = ∠M（已知），∠2 和 ∠M 是同位角，∴ AM∥BF（同位角相等，两直线平行）。这是例 1 的第二问。已知角的关系、推平行，用的是判定。' },
  { pre: 'a∥b，∠3 和 ∠5 是同旁内角', con: '∠3 + ∠5 = 180°', ans: 'prop', why: '∵ a∥b（已知），∠3 和 ∠5 是同旁内角，∴ ∠3 + ∠5 = 180°（两直线平行，同旁内角互补）。这也是性质。' },
  { pre: '∠1 = ∠2，∠1 和 ∠2 是同位角', con: 'a∥b', ans: 'crit', why: '∵ ∠1 = ∠2（已知），∠1 和 ∠2 是同位角，∴ a∥b（同位角相等，两直线平行）。已知角的关系、推平行，用的是判定。' },
  { pre: 'a∥b，∠4 和 ∠5 是内错角', con: '∠4 + ∠5 = 180°', ans: 'wrong', fix: '∠4 = ∠5', why: '∵ a∥b（已知），∠4 和 ∠5 是内错角，∴ ∠4 = ∠5（两直线平行，内错角相等），不是互补。互补的是同旁内角。' },
  { pre: 'a∥b，∠2 和 ∠6 是同位角', con: '∠6 = ∠2', ans: 'prop', why: '∵ a∥b（已知），∠2 和 ∠6 是同位角，∴ ∠6 = ∠2（两直线平行，同位角相等）。已知平行、推角的关系，用的是性质。' },
];
/** 按错了的时候说的话 */
function missWhy(card, picked) {
  if (picked === 'prop' && card.ans === 'crit') return '这一步是已知角的关系、推平行，用的是判定。性质是已知平行、推角的关系。';
  if (picked === 'crit' && card.ans === 'prop') return '这一步是已知 a∥b、推角的关系，用的是性质。判定是已知角的关系、推平行。';
  if (picked === 'wrong') return '这一步的条件、结论和理由都对，没有说错。再想想这一步是从什么推出什么。';
  if (picked === 'prop') return `这一步像是在用性质，可结论写错了。${card.why}`;
  return `这一步推不出 a∥b。${card.why}`;
}

const gq = $('#gq'), board = $('#board'), actionsEl = $('#actions'), fx = $('#fx');
const dotsEl = $('#dots'), scoreEl = $('#score');
const askEl = $('#ask'), sayEl = $('#say'), promptEl = $('#prompt');
const modalEl = $('#modal'), cardEl = $('#card');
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
  askEl.textContent = '这一步用的是性质、判定，还是说错了？';
  sayEl.innerHTML = '';
  promptEl.dataset.tone = '';
  renderTop();
  render();
  if (!INSTANT) board.animate([{ opacity: 0, transform: 'translateY(1.2rem)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
}
function say(html, tone) {
  sayEl.innerHTML = rs(html);
  promptEl.dataset.tone = tone || '';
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
  if (G.miss) G.log.push({ title: `∵ ${c.pre}，∴ ${c.con}`, note: c.ans === 'wrong' ? `${c.why}应该写成：${c.fix}。` : c.why });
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
const tight = (html) => {
  let d = 0;
  return [...html].map((ch, i, a) => {
    if (ch === '(') d++;
    else if (ch === ')') d--;
    if (ch !== ' ') return ch;
    return d > 0 || '+−·÷'.includes(a[i - 1] || '') ? '&nbsp;' : ch;
  }).join('');
};
function render() {
  const c = cur();
  board.innerHTML = `<div class="st-card"><p class="st-pre"><span class="st-so">∵</span>${tight(c.pre)}</p><p class="st-con"><span class="st-so">∴</span>${tight(c.con)}</p></div>`;
  actionsEl.innerHTML = `<div class="gq-choices is-text st-choices">${ORDER.map((k) => `<button type="button" class="pg-button pg-button--outline gq-lg gq-opt${G.tried.has(k) ? ' is-bad' : ''}${G.reveal && k === c.ans ? ' is-reveal' : ''}" data-kind="${k}"><span>${KIND[k]}</span></button>`).join('')}</div>`;
}
function pick(kind) {
  if (G.screen !== 'play' || busy) return;
  const c = cur();
  const btn = actionsEl.querySelector(`[data-kind="${kind}"]`);
  if (kind === c.ans) {
    btn.classList.add('is-ok');
    return right(c.why);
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
    <h1>辨一辨</h1>
    <p class="gq-lead">十二步推理，每一步按一张卡片。</p>
    <ol class="gq-intro"><li><b>性质</b><span>已知平行，推角的关系：两直线平行，同位角相等、内错角相等、同旁内角互补</span></li><li><b>判定</b><span>已知角的关系，推平行：同位角相等、内错角相等、同旁内角互补，两直线平行</span></li><li><b>说错了</b><span>条件、结论或者理由不对</span></li></ol>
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
      Object.assign(G, { score: 760 });
      G.marks = CARDS.map((_, i) => (i % 3 === 0 ? 60 : i % 5 === 0 ? 20 : 100));
      G.log = [{ title: `∵ ${CARDS[2].pre}，∴ ${CARDS[2].con}`, note: `${CARDS[2].why}应该写成：${CARDS[2].fix}。` }, { title: `∵ ${CARDS[4].pre}，∴ ${CARDS[4].con}`, note: CARDS[4].why }];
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
  const kindOf = (pre) => (pre.includes('同旁内角') ? 'co' : pre.includes('内错角') ? 'alt' : pre.includes('同位角') ? 'corr' : null);
  /** 按卡片的写法重判一遍：条件里有平行、结论是角 → 该是性质；条件是角、结论是平行 → 该是判定；条件结论都对不上、或者和三类角的规矩矛盾 → 说错了 */
  const judge = (c) => {
    const par = /∥/.test(c.pre), parCon = /∥/.test(c.con);
    const k = kindOf(c.pre);
    if (par && parCon) return 'wrong';
    if (par) {
      // 性质：同位角、内错角相等；同旁内角互补
      const good = k === 'co' ? /^∠\d \+ ∠\d = 180°$/.test(c.con) : /^∠\d = ∠\d$/.test(c.con);
      return good ? 'prop' : 'wrong';
    }
    if (parCon) {
      const good = k === 'co' ? /^∠\d \+ ∠\d = 180°，/.test(c.pre) : /^∠\d = ∠\d，/.test(c.pre) || /^∠2 = ∠M，/.test(c.pre);
      return good ? 'crit' : 'wrong';
    }
    return 'wrong'; // 没有给平行，也没有推平行：推不出角的关系
  };

  // ---------- 题目本身 ----------
  let bad = [];
  CARDS.forEach((c, k) => {
    if (judge(c) !== c.ans) bad.push(`第 ${k + 1} 张按写法判是「${KIND[judge(c)]}」，卡片写的是「${KIND[c.ans]}」`);
    if (c.ans === 'wrong' && !c.fix) bad.push(`第 ${k + 1} 张说错了的没写应该怎么写`);
    if (c.why.length < 12) bad.push(`第 ${k + 1} 张没写讲解`);
    for (const p of ORDER) if (p !== c.ans && missWhy(c, p).length < 12) bad.push(`第 ${k + 1} 张按「${KIND[p]}」时没话说`);
    if (new Set([c.pre, c.con]).size !== 2) bad.push(`第 ${k + 1} 张条件和结论一样`);
  });
  const count = ORDER.map((k) => CARDS.filter((c) => c.ans === k).length);
  check('十二张卡片：按「条件里有没有平行、结论是角还是平行、三类角的规矩」重判一遍，和卡片上的答案一样；性质、判定、说错了各 4 张', CARDS.length === 12 && !bad.length && count.join() === '4,4,4', bad.join('；') + ' ' + count.join());
  check('重判的规矩本身：把一张对的卡片改错，要判成说错了', judge({ pre: 'a∥b，∠1 和 ∠2 是同位角', con: '∠1 + ∠2 = 180°' }) === 'wrong' && judge({ pre: '∠1 = ∠2，∠1 和 ∠2 是同位角', con: 'a∥b' }) === 'crit' && judge({ pre: '∠1 和 ∠2 是同位角', con: '∠1 = ∠2' }) === 'wrong');

  // ---------- 逐张走一遍 ----------
  startGame();
  check('一开局是第一张卡片：台面上是「∵」后面的条件和「∴」后面的结论，下面三张卡片依次是性质、判定、说错了', G.screen === 'play' && modalEl.hidden && board.querySelector('.st-pre') && board.querySelector('.st-con') && [...actionsEl.querySelectorAll('.gq-opt')].map((b) => b.textContent.trim()).join() === '性质,判定,说错了' && dotsEl.querySelectorAll('.gq-dot').length === 12 && board.getAttribute('aria-hidden') === 'true', [...actionsEl.querySelectorAll('.gq-opt')].map((b) => b.textContent.trim()).join());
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
    if (!said.startsWith('对了。') || !said.includes(c.why)) bad.push(`第 ${i + 1} 张按对以后没讲道理：${said.slice(0, 30)}`);
    minH = Math.min(minH, buttonHeights());
    if (i < CARDS.length - 1 && (G.idx !== i + 1 || G.screen !== 'play')) bad.push(`第 ${i + 1} 张以后没有走到下一张`);
  }
  check('十二张挨个走：每张按错两次留下两个记号、亮出对的；再按对得 20 分、讲道理、走到下一张', !bad.length, bad.slice(0, 4).join('；'));
  check('十二张走完：240 分，出成绩单，答错过的 12 张都记在上面', G.screen === 'end' && G.score === 240 && G.log.length === 12 && cardEl.querySelectorAll('.gq-log li').length === 12 && cardEl.textContent.includes('240') && cardEl.textContent.includes('/ 1200'), `${G.score} ${G.log.length}`);

  // ---------- 分数、说错了的卡片 ----------
  startGame();
  G.order = CARDS.map((_, i) => i);
  G.idx = 0;
  loadItem();
  let c = cur();
  holdNext = true;
  pick(c.ans);
  const said1 = text();
  holdNext = false;
  next();
  check('第一张一次答对：100 分，讲性质', G.score === 100 && G.marks[0] === 100 && said1.includes('用的是性质') && G.idx === 1, `${G.score} ${said1}`);
  c = cur(); // 内错角相等 → a∥b：判定
  pick('prop');
  check('把判定按成性质：记一次错，说这一步是推平行、用判定', G.miss === 1 && promptEl.dataset.tone === 'bad' && text().includes('推平行，用的是判定') && actionsEl.querySelector('[data-kind="prop"]').classList.contains('is-bad') && !actionsEl.querySelector('.is-reveal'), text());
  pick('crit');
  check('再按对：60 分', G.score === 160 && G.marks[1] === 60, String(G.score));
  c = cur(); // 同旁内角当成相等：说错了
  pick('prop');
  check('同旁内角当成相等的那张按成性质：说结论写错了，说出对的写法', G.miss === 1 && text().includes('结论写错了') && text().includes('∠1 + ∠2 = 180°'), text());
  pick('crit');
  check('再按成判定：第二个记号，对的那张亮出来', G.miss === 2 && G.reveal && actionsEl.querySelector('[data-kind="wrong"]').classList.contains('is-reveal'), text());
  pick('wrong');
  check('按「说错了」：20 分，成绩上记下这张和要点', G.score === 180 && G.log.length === 2 && G.log[1].note.includes('应该写成：∠1 + ∠2 = 180°'), `${G.score} ${G.log.map((l) => l.note.slice(0, 20)).join(' / ')}`);
  c = cur();
  pick('wrong');
  check('把对的卡片按成「说错了」：说这一步没有说错', text().includes('没有说错'), text());

  // ---------- 版面：现在的窗口和嵌进课页的宽度 ----------
  const fitAll = (embed) => {
    const root = document.documentElement, prev = [gq.style.width, gq.style.margin, gq.style.height, root.style.fontSize];
    if (embed) {
      Object.assign(gq.style, { width: window.innerWidth >= 720 ? '720px' : '', margin: '0 auto', height: '40rem' });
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
      const card = board.querySelector('.st-card');
      if (card.scrollWidth > card.clientWidth + 1) out.push(`第 ${k + 1} 张的卡片文字伸出`);
      // 答错以后的提示最长：也要放得下
      pick(ORDER.filter((k2) => k2 !== cur().ans)[0]);
      if (gq.scrollHeight > gq.clientHeight + 1) out.push(`第 ${k + 1} 张答错以后挤出了台面`);
      if (sayEl.scrollWidth > sayEl.clientWidth + 1) out.push(`第 ${k + 1} 张答错的话伸出`);
    });
    [gq.style.width, gq.style.margin, gq.style.height, root.style.fontSize] = prev;
    return out;
  };
  startGame();
  hideModal();
  const here = fitAll(false);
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
  showStart();
  return { checks };
});
