// 小数点搬家：北师大版七年级下册 1.1「动手」里的小件。用一把一米长的尺看小于 1 的数怎样写成科学记数法。
// 每按一次「十等分」，只看最左边的那一段，画面绕左端放大十倍；小数点向左搬一位，指数减 1。
// 「考考我」：把一个小数写成 a×10^{−n}，自己填 a 和 n，答完在尺上指出这个数的位置。
import { applyTheme, cssVar, readTheme, selfTest, visibility, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const MINUS = '\u2212';
const TOP = 9; // 一纳米：从一米按九次
/** 第 k 格这一段有多长 */
const NAMES = ['1 米', '1 分米', '1 厘米', '1 毫米', '100 微米', '10 微米', '1 微米', '100 纳米', '10 纳米', '1 纳米'];
const TRAIL = ['米', '分米', '厘米', '毫米', '', '', '微米', '', '', '纳米'];
/** 10 的 −k 次幂写成小数 */
const dec = (k) => (k === 0 ? '1' : `0.${'0'.repeat(k - 1)}1`);
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = { k: 0, quiz: null };
/** 正在放大或缩小的那一段动画 */
let anim = null;
/** 尺上的记号：考考我答完以后指出这个数在尺上的位置 */
let mark = null;
/** 刚放大到新的一格：整条尺先带着上一段的金色，再退回去 */
let fresh = false;

const wrap = $('#wrap');
const svg = $('#ruler');
const trail = $('#trail');
const X0 = 18; // 尺的左端
const H = 176;

// ---------- 尺 ----------

/** 第 k 格的尺：十段，每段再分十小格；最左边那一段涂成金色 */
function draw() {
  const k = state.k;
  const w = Math.max(280, wrap.clientWidth);
  const len = w - X0 * 2;
  const seg = len / 10;
  const fine = len / 100;
  let minor = '';
  for (let i = 1; i < 100; i++) {
    if (i % 10) minor += `<line x1="${(X0 + i * fine).toFixed(1)}" x2="${(X0 + i * fine).toFixed(1)}" y1="76" y2="90" />`;
  }
  let major = '';
  let nums = '';
  for (let i = 0; i <= 10; i++) {
    const x = (X0 + i * seg).toFixed(1);
    major += `<line x1="${x}" x2="${x}" y1="62" y2="90" />`;
    nums += `<text x="${x}" y="38">${i}</text>`;
  }
  const partLabel = k === TOP ? '0.0000000001 米，一个原子大约有这么宽' : `${dec(k + 1)} 米，是 ${NAMES[k + 1]}`;
  let marker = '';
  if (mark && mark.n === k) {
    const x = (X0 + len * (mark.a / 10)).toFixed(1);
    marker = `<g class="zm-mark"><line x1="${x}" x2="${x}" y1="22" y2="90" /><circle cx="${x}" cy="90" r="5" /><text x="${x}" y="16">${mark.text}</text></g>`;
  }
  // 视口和 viewBox 一样大，尺上的坐标就是像素，记号和放大的原点才对得准
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = `<g class="zm-world"><rect class="zm-base${fresh ? ' is-fresh' : ''}" x="${X0}" y="44" width="${len}" height="46" rx="9" /><rect class="zm-part" x="${X0}" y="44" width="${seg.toFixed(1)}" height="46" rx="9" /><g class="zm-minor">${minor}</g><g class="zm-major">${major}</g><g class="zm-nums">${nums}</g><text class="zm-unit" x="${X0 + len}" y="116" text-anchor="end">${NAMES[k]}</text><text class="zm-part-label" x="${X0}" y="140">${partLabel}</text>${marker}</g>`;
}

function drawTrail() {
  trail.innerHTML = TRAIL.map(
    (name, i) => `<span class="zm-cell${i < state.k ? ' is-past' : ''}${i === state.k ? ' is-now' : ''}"><i></i><em>${name}</em><small>${i === 0 ? '0' : `${MINUS}${i}`}</small></span>`,
  ).join('');
}

/** 数字靠右对齐：末尾的 1 不动，小数点一格一格往左搬 */
function drawNumber() {
  const k = state.k;
  const old = [$('.zm-point'), $('.zm-lead')].map((el) => el?.getBoundingClientRect());
  $('#num').innerHTML =
    k === 0 ? '<b>1</b><span class="zm-unit-inline">米</span>' : `<i class="zm-lead">0</i><i class="zm-point">.</i>${'<i class="zm-zero">0</i>'.repeat(k - 1)}<b>1</b><span class="zm-unit-inline">米</span>`;
  if (!anim && old[0] && !still()) {
    for (const [sel, r0] of [['.zm-point', old[0]], ['.zm-lead', old[1]]]) {
      const el = $(sel);
      if (!el) continue;
      const dx = r0.left - el.getBoundingClientRect().left;
      if (Math.abs(dx) > 0.5) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
  }
}

function paint() {
  const k = state.k;
  drawNumber();
  $('#sci').innerHTML = `写成 1×10<sup>${k === 0 ? '0' : `${MINUS}${k}`}</sup> 米`;
  $('#zeros').innerHTML =
    k === 0 ? '小数点还没有搬。' : `小数点前面有 1 个 0，后面有 ${k - 1} 个 0，一共 ${k} 个 0，指数就是 ${MINUS}${k}。`;
  $('#line').innerHTML =
    k === 0
      ? '现在是 1 米。按「十等分」，尺上多出 10 段，每段 0.1 米，是 1 分米。接下来只看最左边那一段。'
      : k === TOP
        ? `只看最左边那一段：${dec(k)} 米，是 ${NAMES[k]}。小数点向左搬了 ${k} 位，指数从 0 减到 ${MINUS}${k}。已经到一纳米，一共按了 ${k} 次。`
        : `只看最左边那一段：${dec(k)} 米，是 ${NAMES[k]}。小数点向左搬了 ${k} 位，指数从 0 减到 ${MINUS}${k}。`;
  $('#zin').disabled = k >= TOP;
  $('#zout').disabled = k <= 0;
  $('#zreset').disabled = k === 0;
}

function paintAll() {
  draw();
  drawTrail();
  paint();
}

// ---------- 放大与缩小 ----------

let raf = 0;
const vis = visibility();
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function frame() {
  if (!anim) {
    raf = 0;
    return;
  }
  // 一律用 performance.now()，不用回调带的时间戳：嵌在课页里时两者不同源，差着小件比课页晚加载的那几秒，
  // 一比进度就是负的，放大时比例算成 0（整条尺消失），缩小时算成无穷大
  const t = Math.min(1, (performance.now() - anim.t0) / anim.dur);
  const s = anim.dir > 0 ? 10 ** ease(t) : 10 ** -ease(t);
  const world = svg.querySelector('.zm-world');
  world.setAttribute('transform', `translate(${X0} 0) scale(${s} 1) translate(${-X0} 0)`);
  // 文字在放大快到头时淡回来；缩小的时候小格越来越密，看不清就先收起来
  world.classList.toggle('is-zooming', t < 0.86);
  world.querySelector('.zm-minor').style.opacity = anim.dir > 0 || s > 0.6 ? '' : '0';
  if (anim.dir < 0) world.querySelector('.zm-base').style.fill = 'var(--isl-b)';
  if (t < 1) {
    raf = requestAnimationFrame(frame);
    return;
  }
  // 动画走完：换到新的那一格
  state.k += anim.dir;
  anim = null;
  raf = 0;
  fresh = true;
  paintAll();
  fresh = false;
  // 整条尺带着金色，下一帧开始退回去
  requestAnimationFrame(() => svg.querySelector('.zm-base')?.classList.remove('is-fresh'));
}

/** dir 是 1 放大十倍，−1 缩小十倍。动画没走完就按，直接跳到头再接着走 */
function zoom(dir) {
  if (anim) {
    state.k += anim.dir;
    anim = null;
  }
  if ((dir > 0 && state.k >= TOP) || (dir < 0 && state.k <= 0)) return paintAll();
  mark = null;
  if (still()) {
    state.k += dir;
    return paintAll();
  }
  anim = { dir, t0: performance.now(), dur: 650 };
  if (!raf) raf = requestAnimationFrame(frame);
}
vis.onChange = () => {
  if (!vis.visible && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
    if (anim) {
      state.k += anim.dir;
      anim = null;
      paintAll();
    }
  }
};

// ---------- 考考我 ----------

function makeQuestion() {
  const qz = state.quiz;
  const digits = 1 + (qz.idx % 3); // 第一题一位数字，第二题两位，第三题三位
  const sig = digits === 1 ? 2 + Math.floor(Math.random() * 8) : digits === 2 ? 11 + Math.floor(Math.random() * 89) : 101 + Math.floor(Math.random() * 899);
  let n = 2 + Math.floor(Math.random() * 8);
  if (n === qz.lastN) n = n === 9 ? 2 : n + 1;
  qz.lastN = n;
  const text = `0.${'0'.repeat(n - 1)}${sig}`;
  return { a: sig / 10 ** (digits - 1), digits, n, text, tries: 0, resolved: false };
}
const sci = (a, digits, n) => `${a.toFixed(digits - 1)}×10<sup>${MINUS}${n}</sup>`;

function startQuiz() {
  state.quiz = { idx: 0, results: [], lastN: 0, done: false, cur: null };
  state.quiz.cur = makeQuestion(state.quiz);
  $('#quiz').hidden = false;
  $('#qstart').hidden = true;
  $('#qquit').hidden = false;
  paintQuiz();
}

function quitQuiz() {
  state.quiz = null;
  mark = null;
  $('#quiz').hidden = true;
  $('#qstart').hidden = false;
  $('#qquit').hidden = true;
  paintAll();
}

function paintQuiz() {
  const qz = state.quiz;
  if (!qz) return;
  const cur = qz.cur;
  if (qz.done) {
    const first = qz.results.filter((r) => r.ok && r.tries === 1).length;
    const second = qz.results.filter((r) => r.ok && r.tries > 1).length;
    const wrong = qz.results.filter((r) => !r.ok).length;
    $('#qtext').innerHTML = '三题做完';
    $('#qfb').className = 'zm-quiz-fb';
    $('#qfb').innerHTML = '';
    $('#qprog').innerHTML = `一次就对 ${first} 题，第二遍对 ${second} 题，错了 ${wrong} 题。`;
    $('#qgo').innerHTML = '<span>再来三题</span>';
    // 成绩单上只留一个按钮
    $('#qa').closest('.pg-input').hidden = true;
    $('#qn').closest('.pg-input').hidden = true;
    $('.zm-times').hidden = true;
    return;
  }
  $('#qtext').innerHTML = `第 ${qz.idx + 1} 题：把 <b>${cur.text}</b> 写成科学记数法`;
  $('#qprog').textContent = `第 ${qz.idx + 1} 题，共 3 题`;
  $('#qgo').innerHTML = '<span>对一对</span>';
  $('#qa').value = '';
  $('#qn').value = '';
  $('#qa').closest('.pg-input').hidden = false;
  $('#qn').closest('.pg-input').hidden = false;
  $('.zm-times').hidden = false;
  $('#qfb').className = 'zm-quiz-fb';
  $('#qfb').innerHTML = '';
  $('#qa').focus({ preventScroll: true });
}

function submit() {
  const qz = state.quiz;
  const cur = qz.cur;
  if (qz.done) return startQuiz();
  if (cur.resolved) {
    // 下一题
    qz.idx += 1;
    if (qz.idx >= 3) {
      qz.done = true;
      paintQuiz();
      return;
    }
    mark = null;
    qz.cur = makeQuestion();
    paintQuiz();
    return;
  }
  const a = Number($('#qa').value.trim());
  const n = Number($('#qn').value.trim());
  if ($('#qa').value.trim() === '' || $('#qn').value.trim() === '' || Number.isNaN(a) || Number.isNaN(n)) {
    $('#qfb').className = 'zm-quiz-fb';
    $('#qfb').innerHTML = '先填上 a 和 n，再对一对。';
    return;
  }
  cur.tries += 1;
  const aOk = Math.abs(a - cur.a) < 1e-9;
  const nOk = n === cur.n;
  const fb = $('#qfb');
  const answer = `答案是 <b>${sci(cur.a, cur.digits, cur.n)}</b>：小数点向右移 ${cur.n} 位，指数就是 ${MINUS}${cur.n}。`;
  if (aOk && nOk) {
    cur.resolved = true;
    qz.results.push({ ok: true, tries: cur.tries });
    fb.className = 'zm-quiz-fb is-right';
    fb.innerHTML = cur.tries === 1 ? `对了。小数点向右移了 ${cur.n} 位，指数就是 ${MINUS}${cur.n}。` : `对了，第二遍才对。${cur.text} 前面一共 ${cur.n} 个 0，指数就是 ${MINUS}${cur.n}。`;
  } else if (cur.tries >= 2) {
    cur.resolved = true;
    qz.results.push({ ok: false, tries: cur.tries });
    fb.className = 'zm-quiz-fb is-wrong';
    fb.innerHTML = answer;
  } else {
    fb.className = 'zm-quiz-fb is-wrong';
    fb.innerHTML = aOk
      ? `a 对了，n 不对。数一数第一个不是 0 的数字前面一共有几个 0：小数点前面 1 个，小数点后面 ${cur.n - 1} 个。`
      : nOk
        ? 'n 对了，a 不对。a 是把小数点移到第一个不是 0 的数字的后面得到的数。'
        : 'a 和 n 都不对。先把小数点移到第一个不是 0 的数字的后面，得到 a；再数它前面一共有几个 0，就是 n。';
  }
  if (cur.resolved) {
    // 到尺上找这个数：跳到它那一位，在尺上做个记号
    anim = null;
    state.k = cur.n;
    mark = { a: cur.a, n: cur.n, text: `${cur.text} 米` };
    paintAll();
    $('#line').innerHTML = `看尺：现在是 ${NAMES[cur.n]} 的一段，${cur.text} 米 在 ${cur.a.toFixed(cur.digits - 1)} 格那里。`;
    $('#qgo').innerHTML = `<span>${qz.idx + 1 >= 3 ? '看成绩' : '下一题'}</span>`;
    $('#qn').blur();
  }
}

// ---------- 事件 ----------

$('#zin').addEventListener('click', () => zoom(1));
$('#zout').addEventListener('click', () => zoom(-1));
$('#zreset').addEventListener('click', () => {
  if (state.k === 0) return;
  if (anim) {
    anim = null;
    cancelAnimationFrame(raf);
    raf = 0;
  }
  mark = null;
  state.k = 0;
  paintAll();
});
$('#qstart').addEventListener('click', startQuiz);
$('#qquit').addEventListener('click', quitQuiz);
$('#qform').addEventListener('submit', (e) => {
  e.preventDefault();
  submit();
});
new ResizeObserver(() => {
  if (!anim) draw();
}).observe(wrap);

watchTheme(() => {});
applyTheme(readTheme());
paintAll();

// ?pv=1 是截图验收用的摆位：k=6；quiz=1 加上一道题
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => {
    const k = Number(q.get('k'));
    if (k >= 0 && k <= TOP) state.k = k;
    paintAll();
    if (q.get('quiz') === '1') {
      startQuiz();
      if (q.get('mark') === '1') {
        Object.assign(state.quiz.cur, { a: 3.06, digits: 3, n: 5, text: '0.000306' });
        state.quiz.cur.tries = 1;
        state.quiz.cur.resolved = true;
        mark = { a: 3.06, n: 5, text: '0.000306 米' };
        state.k = 5;
        paintAll();
      }
    }
    window.__dbg = { state, paintAll, zoom, submit };
  });
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const setK = (k) => {
    anim = null;
    mark = null;
    state.k = k;
    paintAll();
  };
  const settle = () => {
    if (!anim) return;
    state.k += anim.dir;
    anim = null;
    paintAll();
  };
  const cell = (sel) => svg.querySelector(sel);

  for (let k = 0; k <= TOP; k++) {
    setK(k);
    check(
      `按了 ${k} 次：${dec(k)} 米`,
      $('#num').textContent === `${dec(k)}米` && $('#num').querySelectorAll('.zm-zero, .zm-lead').length === k && $('#sci').textContent === `写成 1×10${k === 0 ? '0' : `${MINUS}${k}`} 米` && cell('.zm-unit').textContent === NAMES[k],
      `${$('#num').textContent} / ${$('#sci').textContent} / ${cell('.zm-unit')?.textContent}`,
    );
  }
  setK(0);
  check('还没按：「十等分」能按，「退一格」和「回到一米」不能按', !$('#zin').disabled && $('#zout').disabled && $('#zreset').disabled && cell('.zm-part-label').textContent === '0.1 米，是 1 分米');
  setK(TOP);
  check('到一纳米：「十等分」不能按了', $('#zin').disabled && !$('#zout').disabled && cell('.zm-part-label').textContent.includes('一个原子'));
  setK(6);
  check('一微米：数 0', $('#zeros').textContent === `小数点前面有 1 个 0，后面有 5 个 0，一共 6 个 0，指数就是 ${MINUS}6。` && $('#line').textContent.includes('是 1 微米'), $('#zeros').textContent);
  check('走过的格：前 6 格走过，第 7 格是现在', trail.querySelectorAll('.is-past').length === 6 && trail.querySelectorAll('.is-now').length === 1 && trail.querySelector('.is-now em').textContent === '微米');

  setK(0);
  for (let i = 0; i < 12; i++) {
    zoom(1);
    settle();
  }
  check('从一米一直按到一纳米，按了 9 次', state.k === 9, String(state.k));
  for (let i = 0; i < 3; i++) {
    zoom(-1);
    settle();
  }
  check('退三格到一微米', state.k === 6 && cell('.zm-unit').textContent === '1 微米' && $('#zin').disabled === false && $('#zout').disabled === false);
  $('#zreset').click();
  check('回到一米', state.k === 0 && cell('.zm-unit').textContent === '1 米');
  zoom(-1);
  check('在一米上再退也退不动', state.k === 0 && !anim);

  // 考考我
  $('#qstart').click();
  const qz = state.quiz;
  const c1 = qz.cur;
  check('出的小数和 a、n 对得上', Math.abs(parseFloat(c1.text) - c1.a * 10 ** -c1.n) < 1e-16 && c1.text.startsWith('0.0') && c1.n >= 2 && !$('#quiz').hidden && $('#qstart').hidden, c1.text);
  const answer = (a, n) => {
    $('#qa').value = String(a);
    $('#qn').value = String(n);
    submit();
  };
  answer('', '');
  check('没填就说先填上', c1.tries === 0 && $('#qfb').textContent.includes('先填上'));
  answer(c1.a + 1, c1.n);
  check('答错一次：a 不对，提示再想想，这题还没完', c1.tries === 1 && !c1.resolved && qz.results.length === 0 && $('#qfb').textContent.startsWith('n 对了，a 不对'), $('#qfb').textContent);
  answer(c1.a, c1.n);
  check('第二遍答对：记下来，尺跳到那一位并做上记号', qz.results[0]?.ok && qz.results[0].tries === 2 && state.k === c1.n && mark?.n === c1.n && cell('.zm-mark') && $('#qfb').classList.contains('is-right'));
  check('答完的题只记一次', qz.results.length === 1);
  submit();
  const c2 = qz.cur;
  check('下一题：第 2 题，两位数字', qz.idx === 1 && c2.digits === 2 && !mark && $('#qa').value === '' && $('#qgo').textContent === '对一对');
  answer(c2.a, c2.n);
  check('第二题一次就对', qz.results[1]?.ok && qz.results[1].tries === 1);
  submit();
  const c3 = qz.cur;
  check('第 3 题：三位数字', qz.idx === 2 && c3.digits === 3);
  answer(99, 9);
  answer(98, 8);
  check('第三题错两次：答案亮出来', qz.results[2]?.ok === false && $('#qfb').innerHTML.includes(sci(c3.a, c3.digits, c3.n)) && $('#qfb').classList.contains('is-wrong'), $('#qfb').textContent);
  check('记号落在这个数该在的位置', mark.n === c3.n && Math.abs(cell('.zm-mark line').getAttribute('x1') - (X0 + (Math.max(280, wrap.clientWidth) - X0 * 2) * (c3.a / 10))) < 0.2);
  submit();
  check('三题做完出成绩', qz.done && $('#qprog').textContent === '一次就对 1 题，第二遍对 1 题，错了 1 题。' && $('#qgo').textContent === '再来三题', $('#qprog').textContent);
  submit();
  const again = state.quiz;
  check('再来三题：回到第 1 题', again !== qz && !again.done && again.idx === 0 && again.results.length === 0 && $('#qa').value === '' && !$('#qa').closest('.pg-input').hidden && !$('.zm-times').hidden);
  $('#qquit').click();
  check('不考了：面板收起来，记号擦掉', !state.quiz && $('#quiz').hidden && !$('#qstart').hidden && $('#qquit').hidden && !mark && !cell('.zm-mark'));

  setK(8);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  setK(0);
  return { checks };
});
