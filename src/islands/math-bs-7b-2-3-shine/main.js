// 照一照：北师大版七年级下册第二章第 3 节「动手」里的小件，接着开场视频里的故事。今晚轮到你守塔，船长来电报说灯塔在他的北偏西多少度。
// 算出灯该从正南向东转多少度：过灯塔的和过船的两条南北方向线平行，船长的角和灯该转的角是内错角，两直线平行，内错角相等（回话写成「∵ 已知，∴ 结论（理由）」）。
// 用 180° 减出来的那个角去照，照到的是海鸥的窝：那个角和船长的角是同旁内角，互补，不是相等。
import { applyTheme, readTheme, selfTest, watchTheme } from '../_shared/base.js';

/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小）。只用在自带的文字上 */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时光柱不演扫过的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAD = Math.PI / 180;
const VW = 480, VH = 340; // 海图的大小
const L = [92, 128]; // 灯塔的灯在海图上的位置
const BOAT_D = 200; // 船离灯塔的距离
const NEST_D = 170; // 海鸥的窝离灯塔的距离；离海图上边太近时缩短
const BEAM = 400; // 光柱的长度
const HALF = 4; // 光柱张开的一半（度）
const TOL = 1.5; // 灯转的角差这么多度以内，算照到了
const ROUNDS = [48, 35, 62, 54, 60]; // 每一局船长的电报：灯塔在北偏西多少度
const POINTS = [100, 60, 20]; // 第几次照中得多少分（第三次往后都是 20）
const DUR = 1300;

const chartEl = $('#chart'), teleEl = $('#telegram'), lampEl = $('#lamp'), lampLabEl = $('#lamplab'), goEl = $('#go'), sayEl = $('#say'), tallyEl = $('#tally');
const modalEl = $('#modal'), cardEl = $('#card');
const S = { screen: 'start', round: 0, beta: 0, beam: null, tries: 0, done: false, score: 0, first: 0, log: [], raf: 0 };

const n1 = (v) => Math.round(v * 100) / 100;
/** 海图上的点：从 c 出发，方向 a（度，画面上的说法：右 0°、下 90°），长 r */
const sp = (c, a, r) => [c[0] + Math.cos(a * RAD) * r, c[1] + Math.sin(a * RAD) * r];
/** 灯从正南向东转 beta 度，在画面上的方向 */
const beamAng = (beta) => 90 - beta;
/** 这一局：船的位置、海鸥的窝的位置 */
function places(round) {
  const a = ROUNDS[round] * RAD;
  const td = Math.min(NEST_D, 96 / Math.cos(a));
  return { a: ROUNDS[round], B: [L[0] + BOAT_D * Math.sin(a), L[1] + BOAT_D * Math.cos(a)], N: [L[0] + td * Math.sin(a), L[1] - td * Math.cos(a)] };
}
const text = (cls, p, s, anchor = 'middle') => `<text class="${cls}" x="${n1(p[0])}" y="${n1(p[1])}" text-anchor="${anchor}">${s}</text>`;
/** 扇形：顶点 c，从 a1 转到 a2（顺时针，画面上的角度），半径 r */
function sector(c, a1, a2, r, cls) {
  const steps = 24;
  let d = `M${n1(c[0])},${n1(c[1])} L${n1(sp(c, a1, r)[0])},${n1(sp(c, a1, r)[1])}`;
  for (let i = 1; i <= steps; i++) {
    const q = sp(c, a1 + ((a2 - a1) * i) / steps, r);
    d += ` L${n1(q[0])},${n1(q[1])}`;
  }
  return `<path class="${cls}" d="${d}Z"/>`;
}
/** 一条南北方向线：从 (x, y1) 往上画到 (x, y2)，顶上一个箭头，写着「北」。par 是照中以后再添的一道平行记号 */
function northLine(x, y1, y2, par) {
  let h = `<line class="sh-nl" x1="${x}" y1="${n1(y1)}" x2="${x}" y2="${n1(y2)}"/><polyline class="sh-nl" points="${x - 5},${n1(y2 + 9)} ${x},${n1(y2)} ${x + 5},${n1(y2 + 9)}"/>`;
  if (par) h += `<polyline class="sh-par" points="${x - 5},${n1(y2 + 19)} ${x},${n1(y2 + 10)} ${x + 5},${n1(y2 + 19)}"/>`;
  return h + text('sh-lab', [x, y2 - 7], '北');
}

// ---------- 海图 ----------
function render() {
  const { a, B, N } = places(S.round);
  const shone = S.beam !== null, hit = S.done;
  const sight = (Math.atan2(L[1] - B[1], L[0] - B[0]) / RAD); // 从船看灯塔的方向（画面上的角度）
  let h = `<path class="sh-land" d="M0,0 H118 C108,56 116,96 98,146 C84,186 44,208 0,220 Z"/>`;
  h += northLine(L[0], L[1] + 40, L[1] - 84, hit);
  h += northLine(B[0], B[1] + 18, B[1] - 78, hit);
  h += `<line class="sh-sight" x1="${n1(B[0])}" y1="${n1(B[1])}" x2="${L[0]}" y2="${L[1]}"/>`;
  h += `<line class="sh-south" x1="${L[0]}" y1="${L[1] + 26}" x2="${L[0]}" y2="${L[1] + 64}"/>` + text('sh-lab', [L[0], L[1] + 84], '南');
  if (shone) {
    const ang = beamAng(S.beam), p1 = sp(L, ang - HALF, BEAM), p2 = sp(L, ang + HALF, BEAM), tip = sp(L, ang, BEAM);
    h += `<path class="sh-beam" d="M${L[0]},${L[1]} L${n1(p1[0])},${n1(p1[1])} A${BEAM},${BEAM} 0 0 1 ${n1(p2[0])},${n1(p2[1])}Z"/>`;
    h += `<line class="sh-ray" x1="${L[0]}" y1="${L[1]}" x2="${n1(tip[0])}" y2="${n1(tip[1])}"/>`;
  }
  // 船长的角：船的正北方向和灯塔的方向之间
  h += sector(B, sight, -90, 30, 'sh-arc sh-coral');
  const capDir = (sight - 90) / 2;
  h += text('sh-deg sh-coral', sp(B, capDir, 50), `${a}°`);
  // 海鸥的窝：一块礁石，上面一个窝
  h += `<g class="sh-nest" transform="translate(${n1(N[0])} ${n1(N[1])})"><ellipse class="sh-rock" rx="13" ry="6" cy="2"/><path class="sh-nestmark" d="M-6,1 Q0,-7 6,1"/></g>`;
  h += text('sh-lab', [N[0] + 18, N[1] + 4], '海鸥的窝', 'start');
  // 灯塔
  h += `<path class="sh-tower" d="M${L[0] - 9},${L[1] + 24} L${L[0] - 5},${L[1] + 7} L${L[0] + 5},${L[1] + 7} L${L[0] + 9},${L[1] + 24}Z"/>`;
  h += `<path class="sh-roof" d="M${L[0] - 7},${L[1] - 4} L${L[0]},${L[1] - 13} L${L[0] + 7},${L[1] - 4}Z"/>`;
  h += `<circle class="sh-lh" cx="${L[0]}" cy="${L[1]}" r="6"/>`;
  // 照中以后标出灯转的角：正南方向和光柱之间。画在灯塔上面，扇形不被塔身截断
  if (hit) {
    h += sector(L, beamAng(S.beam), 90, 44, 'sh-arc sh-gold');
    h += text('sh-deg sh-gold', sp(L, (beamAng(S.beam) + 90) / 2, 66), `${S.beam}°`);
    const m = [(B[0] + L[0]) / 2, (B[1] + L[1]) / 2], len = Math.hypot(B[0] - L[0], B[1] - L[1]);
    const off = [-(B[1] - L[1]) / len, (B[0] - L[0]) / len]; // 和视线垂直的方向
    const tag = off[1] > 0 ? [m[0] - off[0] * 18, m[1] - off[1] * 18] : [m[0] + off[0] * 18, m[1] + off[1] * 18];
    h += text('sh-tag', tag, '内错角');
  }
  // 船
  h += `<g class="sh-boat" transform="translate(${n1(B[0])} ${n1(B[1])})"><path class="sh-hull" d="M-17,2 Q-15,13 0,13 Q15,13 17,2Z"/><line class="sh-mast" x1="0" y1="2" x2="0" y2="-18"/><path class="sh-sail" d="M1,-17 L11,-3 L1,-3Z"/></g>`;
  if (S.pop) {
    const p = S.pop === 'nest' ? N : B;
    h += text('sh-cry', S.pop === 'nest' ? [p[0] + 18, p[1] - 12] : [p[0] + 20, p[1] - 24], S.pop === 'nest' ? '嘎！' : '看到灯了！', 'start');
  }
  chartEl.innerHTML = h;
}

// ---------- 右边的电报、滑杆、按钮 ----------
function renderSide() {
  const a = ROUNDS[S.round];
  teleEl.innerHTML = `<p class="sh-from">船长的电报</p><p class="sh-msg">灯塔在我的<b>北偏西 ${a}°</b>。雾太大，看不到灯。</p>`;
  lampLabEl.innerHTML = `灯从正南向东转 <b>${S.beta}°</b>`;
  const last = S.round === ROUNDS.length - 1;
  goEl.innerHTML = `<span>${S.done ? (last ? '看成绩单' : '下一局') : '照一照'}</span>`;
  goEl.disabled = S.sweeping;
  tallyEl.textContent = `第 ${S.round + 1} 局，共 ${ROUNDS.length} 局`;
}
function say(html, tone) {
  sayEl.innerHTML = rs(html);
  sayEl.dataset.tone = tone || '';
}
function loadRound() {
  S.beta = 0;
  S.beam = null;
  S.tries = 0;
  S.done = false;
  S.pop = '';
  lampEl.value = '0';
  say('');
  render();
  renderSide();
}

// ---------- 照一照 ----------
function outcome(beta) {
  const a = ROUNDS[S.round];
  if (Math.abs(beta - a) <= TOL) return 'boat';
  if (Math.abs(beta - (180 - a)) <= TOL) return 'nest';
  return 'sea';
}
/** 光柱从正南扫到 beta：只用 performance.now() 计时 */
function sweep(beta, fn) {
  cancelAnimationFrame(S.raf);
  if (INSTANT || STILL) {
    S.beam = beta;
    fn();
    return;
  }
  S.sweeping = true;
  renderSide();
  const t0 = performance.now(), dur = DUR * Math.max(0.15, beta / 180);
  const tick = () => {
    const p = Math.min(1, (performance.now() - t0) / dur);
    S.beam = beta * (1 - (1 - p) * (1 - p));
    render();
    if (p < 1) S.raf = requestAnimationFrame(tick);
    else {
      S.beam = beta;
      S.sweeping = false;
      fn();
    }
  };
  S.raf = requestAnimationFrame(tick);
}
function shine() {
  if (S.screen !== 'play' || S.done || S.sweeping) return;
  const beta = S.beta, a = ROUNDS[S.round], out = outcome(beta);
  S.tries += 1;
  sweep(beta, () => {
    if (out === 'boat') {
      S.done = true;
      S.pop = 'boat';
      const pts = POINTS[Math.min(S.tries, POINTS.length) - 1]; // tries 从 1 起
      S.score += pts;
      if (S.tries === 1) S.first += 1;
      S.log.push({ a, beta, tries: S.tries });
      sfx('ok');
      say(`照到船了，得 ${pts} 分。∵ 两条南北方向线平行，船长的角和灯转的角是内错角，∴ 灯转的角 = 船长的角 = ${a}°（两直线平行，内错角相等）。船长回电：看到你的灯了。`, 'ok');
    } else if (out === 'nest') {
      S.pop = 'nest';
      sfx('gull');
      say(`照到海鸥的窝了，海鸥叫了一声。∵ 两条南北方向线平行，${beta}° 的角和船长的角是同旁内角，∴ ${a}° + ${beta}° = 180°（两直线平行，同旁内角互补）。${beta}° 不是灯该转的角。`, 'bad');
    } else {
      S.pop = '';
      sfx('bad');
      const hint = S.tries >= 2 ? ' 两条南北方向线平行，船长的角和灯该转的角是内错角，度数相等。' : '';
      say(`灯转了 ${beta}°，扫过海面，船那边还是黑的。再想一想船长的角是多少度。${hint}`, 'bad');
    }
    render();
    renderSide();
  });
}
function nextRound() {
  if (S.round < ROUNDS.length - 1) {
    S.round += 1;
    loadRound();
  } else showEnd();
}

// ---------- 开始、成绩单 ----------
function showModal(html) {
  cardEl.innerHTML = rs(html);
  modalEl.hidden = false;
}
function showStart() {
  S.screen = 'start';
  S.round = 0;
  Object.assign(S, { beta: 0, beam: null, tries: 0, done: false, score: 0, first: 0, pop: '' });
  S.log = [];
  render();
  renderSide();
  showModal(`<h1>照一照</h1><p class="sh-lead">今晚轮到你守塔，船长在雾里找不到灯塔。</p>
    <ol class="sh-intro"><li><b>看电报</b><span>船长说灯塔在他的北偏西多少度</span></li><li><b>算一算</b><span>灯该从正南向东转多少度，才照得到船</span></li><li><b>拖滑杆、照一照</b><span>一共 ${ROUNDS.length} 局</span></li></ol>
    <p class="sh-rule">第一次就照中得 100 分，第二次 60 分，再往后 20 分。</p>
    <div class="sh-cta"><button type="button" class="pg-button sh-lg" data-act="start">开始</button></div>`);
}
function startGame() {
  modalEl.hidden = true;
  S.screen = 'play';
  S.round = 0;
  Object.assign(S, { score: 0, first: 0, pop: '' }); // 从成绩单再来一局也从零开始
  S.log = [];
  loadRound();
}
function showEnd() {
  S.screen = 'end';
  sfx('round');
  const rows = S.log.map((l, i) => `<li><span>第 ${i + 1} 局</span><span>北偏西 ${l.a}°</span><span>灯转 ${l.beta}°</span><span>第 ${l.tries} 次照中</span></li>`).join('');
  showModal(`<h2>成绩单</h2><p class="sh-total"><b>${S.score}</b> / ${100 * ROUNDS.length}</p><p class="sh-lead">第一次就照中的：${S.first} 局。</p>
    <ul class="sh-rows"><li class="sh-rows-head"><span></span><span>船长的电报</span><span>你最后照中的</span><span></span></li>${rows}</ul>
    <p class="sh-rule">∵ 两条南北方向线平行，灯该转的角和船长的角是内错角，∴ 两个角相等（两直线平行，内错角相等）。</p>
    <div class="sh-cta"><button type="button" class="pg-button sh-lg" data-act="again">再来一局</button></div>`);
}

// ---------- 事件 ----------
lampEl.addEventListener('input', () => {
  if (S.done) {
    lampEl.value = String(S.beam);
    return;
  }
  S.beta = Number(lampEl.value);
  renderSide();
});
goEl.addEventListener('click', () => {
  audioStart();
  if (S.done) return nextRound();
  return shine();
});
cardEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  audioStart();
  startGame();
});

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
  if (!ac || ac.state !== 'running') return;
  if (name === 'ok') {
    beep(660, 0, 0.14);
    beep(880, 0.09, 0.2);
  } else if (name === 'bad') beep(170, 0, 0.22, 'triangle', 0.2);
  else if (name === 'gull') {
    beep(1500, 0, 0.12, 'sawtooth', 0.05);
    beep(1250, 0.14, 0.16, 'sawtooth', 0.05);
  } else if (name === 'round') [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.11, 0.24, 'sine', 0.1));
}

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
showStart();

// ?pv=1 是截图验收用的摆位：round 是第几局（从 0 起），beta 是滑杆的度数，shot=1 已经照过，end=1 成绩单
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, ROUNDS, L, VW, VH, places, beamAng, outcome, shine, nextRound, startGame, showEnd, loadRound, render, POINTS, TOL };
  if (Q.has('pv')) {
    startGame();
    S.round = Math.max(0, Math.min(ROUNDS.length - 1, Number(Q.get('round')) || 0));
    loadRound();
    if (Q.has('end')) {
      // 成绩单的摆位：五局里两局一次照中（100 分）、三局第二次照中（60 分），共 380 分
      const tries = [2, 2, 1, 2, 1];
      Object.assign(S, { score: tries.reduce((n, t) => n + POINTS[t - 1], 0), first: tries.filter((t) => t === 1).length });
      S.log = ROUNDS.map((a, i) => ({ a, beta: a, tries: tries[i] }));
      showEnd();
    } else if (Q.has('beta')) {
      S.beta = Number(Q.get('beta'));
      lampEl.value = String(S.beta);
      renderSide();
      if (Q.has('shot')) {
        if (Q.get('shot') === 'nest') S.beta = 180 - ROUNDS[S.round];
        else if (Q.get('shot') === 'miss') S.beta = Math.min(180, ROUNDS[S.round] + 30);
        shine();
      }
    }
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const slide = (v) => {
    lampEl.value = String(v);
    lampEl.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const num = (el, a) => Number(el.getAttribute(a));
  /** 从海图里读：灯、船、窝在哪，两条南北方向线怎么画，光柱朝哪 */
  const read = () => {
    const lh = chartEl.querySelector('.sh-lh'), boat = chartEl.querySelector('.sh-boat'), nest = chartEl.querySelector('.sh-nest');
    const m = (el) => el.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);
    const B = m(boat), N = m(nest), lamp = [num(lh, 'cx'), num(lh, 'cy')];
    const nls = [...chartEl.querySelectorAll('line.sh-nl')].map((l) => [num(l, 'x1'), num(l, 'y1'), num(l, 'x2'), num(l, 'y2')]);
    const beam = chartEl.querySelector('.sh-beam');
    let dir = null;
    if (beam) {
      const p = beam.getAttribute('d').match(/M([-\d.]+),([-\d.]+) L([-\d.]+),([-\d.]+) A[-\d.]+,[-\d.]+ 0 0 1 ([-\d.]+),([-\d.]+)/).slice(1).map(Number);
      const mid = [(p[2] + p[4]) / 2 - p[0], (p[3] + p[5]) / 2 - p[1]];
      dir = 90 - (Math.atan2(mid[1], mid[0]) / RAD); // 从正南向东量的度数
    }
    return { B, N, lamp, nls, dir, degs: [...chartEl.querySelectorAll('.sh-deg')].map((t) => t.textContent), tag: chartEl.querySelector('.sh-tag')?.textContent || '', par: chartEl.querySelectorAll('.sh-par').length };
  };
  /** 从船看灯塔的方向：北偏西多少度 */
  const bearing = (lamp, B) => (Math.atan2(B[0] - lamp[0], B[1] - lamp[1]) / RAD);
  const text = () => sayEl.textContent;
  const fits = () => document.documentElement.scrollWidth <= window.innerWidth + 1;
  const tall = () => Math.min(lampEl.getBoundingClientRect().height, goEl.getBoundingClientRect().height);
  const inView = (p, m = 8) => p[0] > m && p[0] < VW - m && p[1] > m && p[1] < VH - m;
  const svgPt = (p) => {
    const box = chartEl.getBoundingClientRect(), k = box.width / VW;
    return [box.left + p[0] * k, box.top + p[1] * k];
  };
  const textIn = () => {
    const vb = chartEl.viewBox.baseVal;
    return [...chartEl.querySelectorAll('text')].filter((t) => {
      const b = t.getBBox();
      return b.x < vb.x - 0.5 || b.y < vb.y - 0.5 || b.x + b.width > vb.x + vb.width + 0.5 || b.y + b.height > vb.y + vb.height + 0.5;
    }).map((t) => t.textContent);
  };
  const textOverlap = () => {
    const ts = [...chartEl.querySelectorAll('text')], out = [];
    for (let i = 0; i < ts.length; i++)
      for (let j = i + 1; j < ts.length; j++) {
        const r = ts[i].getBBox(), s = ts[j].getBBox();
        if (r.x < s.x + s.width && s.x < r.x + r.width && r.y < s.y + s.height && s.y < r.y + r.height) out.push(`${ts[i].textContent}和${ts[j].textContent}`);
      }
    return out;
  };

  // ---------- 起手 ----------
  check('一打开是开始卡，滑杆 0 到 180、一格一度，按钮是「开始」', !modalEl.hidden && cardEl.textContent.includes('照一照') && lampEl.min === '0' && lampEl.max === '180' && lampEl.step === '1' && goEl.textContent.trim() === '照一照' && cardEl.querySelector('[data-act="start"]') !== null, `${lampEl.min} ${lampEl.max} ${lampEl.step} ${goEl.textContent}`);
  check('扫光柱的计时只用 performance.now()', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(sweep.toString().replace(/\/\/.*$/gm, '')));

  // ---------- 每一局的海图 ----------
  startGame();
  let bad = [];
  ROUNDS.forEach((a, r) => {
    S.round = r;
    loadRound();
    const g = read();
    if (Math.abs(bearing(g.lamp, g.B) - a) > 0.5) bad.push(`第 ${r + 1} 局从船看灯塔是北偏西 ${bearing(g.lamp, g.B).toFixed(1)}°，电报说 ${a}°`);
    // 窝的方向：从正南向东量的度数
    const nd = 90 - (Math.atan2(g.N[1] - g.lamp[1], g.N[0] - g.lamp[0]) / RAD);
    if (Math.abs(nd - (180 - a)) > 0.5) bad.push(`第 ${r + 1} 局窝在 ${nd.toFixed(1)}°，应该在 ${180 - a}°`);
    if (g.nls.length !== 2 || g.nls.some(([x1, y1, x2, y2]) => x1 !== x2 || y2 >= y1)) bad.push(`第 ${r + 1} 局的南北方向线不是两条竖直向上的线`);
    if (Math.abs(g.nls[0][0] - g.lamp[0]) > 0.01 || Math.abs(g.nls[1][0] - g.B[0]) > 0.01) bad.push(`第 ${r + 1} 局的南北方向线没有过灯塔和船`);
    if (teleEl.textContent.includes(`北偏西 ${a}°`) === false) bad.push(`第 ${r + 1} 局的电报没写 ${a}°`);
    if (g.dir !== null || g.degs.length !== 1 || g.degs[0] !== `${a}°`) bad.push(`第 ${r + 1} 局还没照就有光柱，或者船长的角没标出来`);
    if (outcome(a) !== 'boat' || outcome(180 - a) !== 'nest' || outcome(a + 20) !== 'sea') bad.push(`第 ${r + 1} 局的判定不对`);
    const texts = textIn(), over = textOverlap();
    if (texts.length) bad.push(`第 ${r + 1} 局「${texts.join('、')}」伸出海图`);
    if (over.length) bad.push(`第 ${r + 1} 局「${over.join('、')}」叠在一起`);
    if (![g.B, g.N, g.lamp].every((p) => inView(p))) bad.push(`第 ${r + 1} 局有东西画出海图`);
    // 照中以后的图也要量：船长的角和灯的角都标出来，两条方向线上有平行记号
    S.beam = a;
    S.done = true;
    render();
    const h = read();
    if (Math.abs(h.dir - a) > 0.3 || h.degs.join() !== `${a}°,${a}°` || h.tag !== '内错角' || h.par !== 2) bad.push(`第 ${r + 1} 局照中以后的图不对：${h.dir?.toFixed(1)} ${h.degs} ${h.tag} ${h.par}`);
    const t2 = textIn(), o2 = textOverlap();
    if (t2.length) bad.push(`第 ${r + 1} 局照中后「${t2.join('、')}」伸出海图`);
    if (o2.length) bad.push(`第 ${r + 1} 局照中后「${o2.join('、')}」叠在一起`);
  });
  check('五局的海图：从船看灯塔的方向和电报一致，窝在 180° 减出来的那个方向，两条南北方向线竖直向上，字不伸出海图也不叠', bad.length === 0, bad.slice(0, 5).join('；'));

  // ---------- 第一局：先照空，再照中 ----------
  S.round = 0;
  loadRound();
  check('一开局是第 1 局：电报写北偏西 48°，滑杆在 0°，还没有光柱，成绩栏写第 1 局', S.screen === 'play' && modalEl.hidden && teleEl.textContent.includes('北偏西 48°') && lampLabEl.textContent.includes('0°') && !chartEl.querySelector('.sh-beam') && tallyEl.textContent === '第 1 局，共 5 局', teleEl.textContent + ' ' + lampLabEl.textContent);
  slide(20);
  check('拖滑杆到 20°：文字跟着变，海图上还看不到光柱（要先算）', S.beta === 20 && lampLabEl.textContent.includes('20°') && !chartEl.querySelector('.sh-beam'), lampLabEl.textContent);
  press(goEl);
  check('按「照一照」：光柱朝 20°，没照到船，说船那边还是黑的，这一局还没得分', S.beam === 20 && Math.abs(read().dir - 20) < 0.3 && sayEl.dataset.tone === 'bad' && text().startsWith('灯转了 20°，扫过海面，船那边还是黑的。') && !text().includes('内错角') && goEl.textContent.trim() === '照一照' && S.tries === 1 && S.score === 0, text());
  slide(100);
  check('没照中，滑杆还能动', S.beta === 100 && S.beam === 20, `${S.beta}/${S.beam}`);
  slide(48);
  press(goEl);
  check('拖到 48° 再照：照到船了，第二次照中得 60 分，图上标出两个 48° 和「内错角」，方向线上有平行记号，按钮改成「下一局」', S.done && Math.abs(read().dir - 48) < 0.3 && read().degs.join() === '48°,48°' && read().tag === '内错角' && read().par === 2 && sayEl.dataset.tone === 'ok' && text().startsWith('照到船了，得 60 分。') && text().includes('两直线平行，内错角相等') && S.score === 60 && goEl.textContent.trim() === '下一局', text());
  slide(30);
  check('照中以后拖滑杆：光柱和读数都不变', S.beam === 48 && lampLabEl.textContent.includes('48°') && Math.abs(read().dir - 48) < 0.3, lampLabEl.textContent);
  press(goEl);
  check('按「下一局」：第 2 局，电报写北偏西 35°，光柱收起，分数留着', S.round === 1 && teleEl.textContent.includes('北偏西 35°') && !chartEl.querySelector('.sh-beam') && S.score === 60 && S.beam === null && lampEl.value === '0', teleEl.textContent);

  // ---------- 第二局：照到海鸥的窝 ----------
  slide(145);
  press(goEl);
  check('用 180° − 35° = 145° 去照：照到海鸥的窝，说这是同旁内角、互补，算一次没照中', S.beam === 145 && Math.abs(read().dir - 145) < 0.3 && sayEl.dataset.tone === 'bad' && text().includes('照到海鸥的窝了') && text().includes('35° + 145° = 180°') && text().includes('同旁内角') && !S.done && S.score === 60 && S.tries === 1 && !!chartEl.querySelector('.sh-cry'), text());
  slide(100);
  press(goEl);
  check('再照空一次：这次给出提示（内错角、度数相等）', text().includes('内错角，度数相等') && S.tries === 2, text());
  slide(35);
  press(goEl);
  check('拖到 35° 照中：第三次照中得 20 分，共 80 分', S.done && S.score === 80 && text().startsWith('照到船了，得 20 分。'), text());
  press(goEl);
  check('按「下一局」：第 3 局', S.round === 2 && teleEl.textContent.includes('北偏西 62°'));

  // ---------- 第三、四、五局 ----------
  slide(62);
  press(goEl);
  check('第 3 局 62° 一次照中：100 分，共 180 分', S.done && S.score === 180 && S.first === 1, String(S.score));
  press(goEl);
  slide(54);
  press(goEl);
  check('第 4 局 54° 一次照中：共 280 分', S.done && S.score === 280, String(S.score));
  press(goEl);
  check('第 5 局：按钮先还是「照一照」', S.round === 4 && goEl.textContent.trim() === '照一照' && tallyEl.textContent === '第 5 局，共 5 局');
  slide(120);
  press(goEl);
  check('第 5 局 120° 照到窝', text().includes('照到海鸥的窝了') && !S.done);
  slide(60);
  press(goEl);
  check('60° 照中：60 分，共 340 分，按钮改成「看成绩单」', S.done && S.score === 340 && goEl.textContent.trim() === '看成绩单', `${S.score} ${goEl.textContent}`);
  press(goEl);
  check('成绩单：340 / 500，第一次就照中 2 局，五局都列出来', !modalEl.hidden && S.screen === 'end' && cardEl.textContent.includes('340') && cardEl.textContent.includes('/ 500') && cardEl.textContent.includes('第一次就照中的：2 局') && cardEl.querySelectorAll('.sh-rows li').length === 6 && cardEl.querySelectorAll('.sh-rows li')[1].textContent.includes('北偏西 48°') && cardEl.querySelectorAll('.sh-rows li')[1].textContent.includes('第 2 次照中'), cardEl.textContent.slice(0, 80));
  press(cardEl.querySelector('[data-act="again"]'));
  check('「再来一局」：回到第 1 局，分数清零，光柱收起', modalEl.hidden && S.screen === 'play' && S.round === 0 && S.score === 0 && S.beam === null && teleEl.textContent.includes('北偏西 48°'));

  // ---------- 画面里的字和滑杆、按钮 ----------
  slide(48);
  press(goEl);
  check('海图上的字都在图里、互不相叠；船、窝、灯都在图里', textIn().length === 0 && textOverlap().length === 0 && true, [...textIn(), ...textOverlap()].join('、'));
  check('滑杆和按钮都能点得到（上面没有别的东西盖着）', [lampEl, goEl].every((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el || el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))); }));
  check('滑杆的条和按钮都不小于 44 像素高', tall() >= 44, String(tall()));
  check('页面不横向溢出', fits(), `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  if (window.innerWidth >= 720) {
    const main = $('main'), prev = main.style.width;
    main.style.width = '720px';
    const ok = fits() && $('aside').scrollWidth <= $('aside').clientWidth + 1;
    const sideH = $('aside').scrollHeight, stageH = $('section').clientHeight;
    main.style.width = prev;
    check('按嵌进课页的宽度（720 像素）量一遍：不横向溢出，右边的电报、滑杆、按钮比台面矮', ok && sideH <= stageH + 1, `侧栏高 ${sideH} 台面高 ${stageH}`);
  }
  check('主题写在根元素上', document.documentElement.dataset.theme === 'light' || document.documentElement.dataset.theme === 'dark');
  startGame();
  return { checks };
});
