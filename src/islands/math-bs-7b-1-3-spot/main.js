// 认一认：北师大版七年级下册 1.3「动手」里的小件。给一个乘法，先认出它能用哪个公式，
// 再到两个因式里把相同的项、互为相反数的项点出来：点对的那一对一起变色，下面写出 a、b 各是什么和算得的结果。
// 写成平方的，两个因式一模一样，照样排成两行。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时不出闪一下的过渡
const MINUS = '\u2212';
/** 三种结论 */
const TYPES = { diff: '平方差公式', square: '完全平方公式', none: '不能用公式' };

// ---------- 题目 ----------

// rows 是两个因式各拆成的两项（带着符号）；写成平方的只有一行，排两遍。
// same、opp 是相同的一项、互为相反数的一项在两个因式里的位置；aIdx、bIdx 是完全平方里 a、b 的位置。
// mapA、mapB、out、why 是下面的说明和结果；{a|…}、{b|…} 里的是要涂色的一段。out 里每一行都是等式，自测会代数验一遍。
const PROBLEMS = [
  {
    eq: '(x+3)(x−3)',
    rows: [['x', '+3'], ['x', '−3']],
    type: 'diff',
    same: [0, 0], opp: [1, 1],
    mapA: '相同的一项是 a = {a|x}',
    mapB: '互为相反数的一项是 b = {b|3}',
    out: ['(x+3)(x−3) = {a|x}² − {b|3}²', '= {a|x}² − 9'],
  },
  {
    eq: '(x+2)(x+3)',
    rows: [['x', '+2'], ['x', '+3']],
    type: 'none',
    why: 'x 和 x 相同，可是 2 和 3 不是互为相反数。找不到「一项相同、一项相反」，只能照多项式乘多项式算。',
    diffHint: 'x 和 x 是相同的，可是 2 和 3 不是互为相反数。',
    squareHint: '两个因式不一样：一个是 x+2，一个是 x+3。',
    out: ['(x+2)(x+3) = x² + 3x + 2x + 6', '= x² + 5x + 6'],
  },
  {
    eq: '(2x−3)²',
    rows: [['2x', '−3']],
    type: 'square', sign: MINUS, aIdx: 0, bIdx: 1, a: '2x', b: '3',
    mapA: 'a = {a|2x}',
    mapB: 'b = {b|3}，式子是 (a − b)² 的样子',
    out: ['(2x−3)² = ({a|2x})² − 2·({a|2x})·{b|3} + {b|3}²', '({a|2x})² − 2·({a|2x})·{b|3} + {b|3}² = {a|4x²} − 12x + {b|9}'],
  },
  {
    eq: '(−m+n)(−m−n)',
    rows: [['−m', '+n'], ['−m', '−n']],
    type: 'diff',
    same: [0, 0], opp: [1, 1],
    mapA: '相同的一项是 a = {a|−m}',
    mapB: '互为相反数的一项是 b = {b|n}',
    out: ['(−m+n)(−m−n) = ({a|−m})² − {b|n}²', '({a|−m})² − {b|n}² = {a|m}² − {b|n}²'],
  },
  {
    eq: '(a+b)(−a−b)',
    rows: [['a', '+b'], ['−a', '−b']],
    type: 'none',
    why: 'a 和 −a、b 和 −b 都互为相反数，可是没有相同的一项。它等于 −(a+b)²，要先变形，才能用完全平方公式。',
    diffHint: 'a 和 −a、b 和 −b 是互为相反数，可是找不到相同的一项。',
    squareHint: '两个因式不一样：一个是 a+b，一个是 −a−b。',
    out: ['(a+b)(−a−b) = −(a+b)·(a+b)', '= −(a+b)² = −a² − 2ab − b²'],
  },
  {
    eq: '(2x+5y)(2x−5y)',
    rows: [['2x', '+5y'], ['2x', '−5y']],
    type: 'diff',
    same: [0, 0], opp: [1, 1],
    mapA: '相同的一项是 a = {a|2x}',
    mapB: '互为相反数的一项是 b = {b|5y}',
    out: ['(2x+5y)(2x−5y) = ({a|2x})² − ({b|5y})²', '({a|2x})² − ({b|5y})² = {a|4x²} − {b|25y²}'],
  },
  {
    eq: '(−3m+n)²',
    rows: [['−3m', '+n']],
    type: 'square', sign: '+', aIdx: 0, bIdx: 1, a: '−3m', b: 'n',
    mapA: 'a = {a|−3m}',
    mapB: 'b = {b|n}，式子是 (a + b)² 的样子',
    out: ['(−3m+n)² = ({a|−3m})² + 2·({a|−3m})·{b|n} + {b|n}²', '({a|−3m})² + 2·({a|−3m})·{b|n} + {b|n}² = {a|9m²} − 6{a|m}{b|n} + {b|n}²'],
  },
  {
    eq: '(a−b)(−a−b)',
    rows: [['a', '−b'], ['−a', '−b']],
    type: 'diff',
    same: [1, 1], opp: [0, 0],
    mapA: '相同的一项是 a = {a|−b}',
    mapB: '互为相反数的一项是 b = {b|a}',
    out: ['(a−b)(−a−b) = ({a|−b})² − {b|a}²', '({a|−b})² − {b|a}² = {a|b}² − {b|a}²'],
  },
  {
    eq: '(a−b)(a−b)',
    rows: [['a', '−b']],
    type: 'square', sign: MINUS, aIdx: 0, bIdx: 1, a: 'a', b: 'b',
    mapA: 'a = {a|a}',
    mapB: 'b = {b|b}，两个因式完全相同，就是 (a − b)²',
    out: ['(a−b)(a−b) = ({a|a} − {b|b})²', '({a|a} − {b|b})² = {a|a}² − 2{a|a}{b|b} + {b|b}²'],
  },
  {
    eq: '(b+a)(−a+b)',
    rows: [['b', '+a'], ['−a', '+b']],
    type: 'diff',
    same: [0, 1], opp: [1, 0],
    mapA: '相同的一项是 a = {a|b}，它在两个因式里的位置不一样',
    mapB: '互为相反数的一项是 b = {b|a}',
    out: ['(b+a)(−a+b) = ({a|b})² − ({b|a})²', '({a|b})² − ({b|a})² = {a|b}² − {b|a}²'],
  },
  {
    eq: '(a+b+3)(a+b−3)',
    rows: [['a+b', '+3'], ['a+b', '−3']],
    type: 'diff',
    same: [0, 0], opp: [1, 1],
    mapA: '相同的一项是 a = {a|a+b}，把 a+b 看成一个整体',
    mapB: '互为相反数的一项是 b = {b|3}',
    out: ['(a+b+3)(a+b−3) = ({a|a+b})² − {b|3}²', '({a|a+b})² − {b|3}² = {a|a² + 2ab + b²} − 9'],
  },
];

// ---------- 界面上的几块 ----------

const eqEl = $('#eq'), boardEl = $('#board'), askEl = $('#ask'), outEl = $('#out'), lineEl = $('#line'), dotsEl = $('#dots'), fieldEl = $('#field');
const prevEl = $('#prev'), nextEl = $('#next');
/** 每道题做到哪一步：ph 0 还没认，1 认过了正在点，2 做完了 */
const fresh = () => ({ ph: 0, wrong: 0, revealed: false, solo: false, a: false, b: false, tapWrong: 0, tapSolo: true, note: '', lastWrong: '', lastBad: '' });
let st = PROBLEMS.map(fresh);
const state = { i: 0, view: 'prob' }; // view：prob 一道题，sum 成绩
const cur = () => PROBLEMS[state.i];
const cs = () => st[state.i];
/** 涂色标记换成带底色的一段 */
const fmt = (s) => s.replace(/\{a\|([^}]*)\}/g, '<span class="sp-ta">$1</span>').replace(/\{b\|([^}]*)\}/g, '<span class="sp-tb">$1</span>');
/** 第 r 个因式里的第 j 项现在是不是亮的（a 紫还是 b 黄） */
function lit(p, s, r, j, which) {
  if (!s[which]) return false;
  if (p.type === 'diff') return j === p[which === 'a' ? 'same' : 'opp'][r];
  return j === p[which === 'a' ? 'aIdx' : 'bIdx'];
}

// ---------- 每一块怎么画 ----------

function renderBoard() {
  const p = cur(), s = cs();
  const two = p.type !== 'square';
  const row = (r) => {
    const tag = r === 0 ? '因式一' : two ? '因式二' : '和因式一一样';
    const chips = p.rows[Math.min(r, p.rows.length - 1)]
      .map((t, j) => {
        const a = lit(p, s, r, j, 'a'), b = lit(p, s, r, j, 'b');
        return `<button type="button" class="sp-chip${a ? ' is-a' : ''}${b ? ' is-b' : ''}${s.lastBad === `${r},${j}` ? ' is-bad' : ''}" data-r="${r}" data-j="${j}" aria-pressed="${a || b}">${t}</button>`;
      })
      .join('');
    return `<div class="sp-row"><span class="sp-tag">${tag}</span><span class="sp-paren" aria-hidden="true">(</span>${chips}<span class="sp-paren" aria-hidden="true">)</span></div>`;
  };
  return row(0) + '<span class="sp-times" aria-hidden="true">×</span>' + row(1);
}

function promptText() {
  const p = cur(), s = cs();
  if (p.type === 'none') return '这道题用不上公式。看下面的说明。';
  if (s.ph >= 2) return '做完了。把下面的结果和公式对一对，再按「下一题」。';
  if (p.type === 'diff') return s.a ? '点出互为相反数的一项' : '点出两个因式里相同的一项';
  return s.a ? '点出哪一项是 b' : `两个因式一模一样，是 (a ${p.sign} b)² 的样子。点出哪一项是 a`;
}

function renderAsk() {
  const p = cur(), s = cs();
  if (s.ph === 0) {
    askEl.innerHTML =
      '<p class="sp-prompt">这个乘法能用哪个公式？</p><div class="sp-choices" role="group" aria-label="选公式">' +
      Object.entries(TYPES).map(([k, name]) => `<button type="button" class="sp-choice${s.lastWrong === k ? ' is-wrong' : ''}" data-type="${k}">${name}</button>`).join('') +
      '</div>';
    return;
  }
  askEl.innerHTML = `<p class="sp-prompt">${promptText()}</p>`;
}

function renderOut() {
  const p = cur(), s = cs();
  let out = '';
  if (s.ph === 0) {
    // 还没认公式：用不上公式的题，说明和结果先不出来（一出来就写着「只能照多项式乘多项式算」，等于把答案亮出来）
    outEl.innerHTML = '';
    outEl.hidden = true;
    return;
  }
  if (p.type === 'none') out += `<p class="sp-why">${p.why}</p>`;
  else if (s.a) out += `<p class="sp-map">${fmt(p.mapA)}${s.b ? `；${fmt(p.mapB)}` : ''}</p>`;
  if (p.type === 'none' || s.b) out += p.out.map((l) => `<p class="sp-res">${fmt(l)}</p>`).join('');
  outEl.innerHTML = out;
  outEl.hidden = !out;
}

function defaultLine() {
  const p = cur(), s = cs();
  if (state.view === 'sum') return '';
  if (s.ph === 0) return '先看两个因式：有没有相同的一项？有没有互为相反数的一项？';
  if (s.ph === 1 && p.type !== 'none') return '点对的那一对会一起变色。';
  return '按「下一题」继续。';
}

function renderDots() {
  dotsEl.innerHTML = PROBLEMS.map((_, i) => {
    const s = st[i];
    const cls = s.ph === 2 ? (s.solo && s.tapSolo ? ' is-ok' : ' is-help') : s.ph > 0 ? ' is-part' : '';
    return `<button type="button" class="sp-dot${i === state.i && state.view === 'prob' ? ' is-cur' : ''}${cls}" data-i="${i}" aria-pressed="${i === state.i && state.view === 'prob'}" aria-label="第 ${i + 1} 题${s.ph === 2 ? '，做完了' : s.ph > 0 ? '，做了一半' : ''}">${i + 1}</button>`;
  }).join('');
}

function renderNav() {
  const sum = state.view === 'sum';
  prevEl.disabled = (state.i === 0 && !sum) || sum;
  nextEl.querySelector('span').textContent = sum ? '回到题上' : state.i === PROBLEMS.length - 1 ? '看成绩' : '下一题';
  // 这道题做完了，「下一题」才亮成黄的主按钮；没做完时是描边的，想跳过也能按
  const hot = cs().ph === 2 || sum;
  nextEl.classList.toggle('pg-button--outline', !hot);
}

function summaryHtml() {
  const done = st.filter((s) => s.ph === 2);
  const solo = done.filter((s) => s.solo).length;
  const tapDone = st.filter((s, i) => s.ph === 2 && PROBLEMS[i].type !== 'none');
  const clean = tapDone.filter((s) => s.tapSolo).length;
  const all = done.length === PROBLEMS.length;
  return `<div class="sp-sum"><p class="sp-sum-title">${all ? `${PROBLEMS.length} 道题都做完了` : `做了 ${done.length} 道，还有 ${PROBLEMS.length - done.length} 道没做`}</p><ul class="sp-sum-list"><li>第一次就认出能用哪个公式：<b>${solo}</b> 道（做了 ${done.length} 道）</li><li>相同项、相反项没点错就找着：<b>${clean}</b> 道（做了 ${tapDone.length} 道）</li></ul><p class="sp-sum-tip">点上面的题号可以回去再看。${all ? '不熟的题再做一遍。' : '没做的题回去做完。'}</p><button type="button" class="pg-button" id="again"><span>再做一遍</span></button></div>`;
}

function render() {
  const s = cs();
  const sum = state.view === 'sum';
  [eqEl, boardEl, askEl, outEl].forEach((el) => (el.hidden = sum)); // 题号留着，从成绩页点它回到题上
  const wrap = document.getElementById('sumwrap');
  if (sum) {
    if (wrap) wrap.innerHTML = summaryHtml();
    else boardEl.insertAdjacentHTML('afterend', `<div class="sp-sumwrap" id="sumwrap">${summaryHtml()}</div>`);
  } else {
    wrap?.remove();
    eqEl.textContent = cur().eq;
    boardEl.innerHTML = renderBoard();
    renderAsk();
    renderOut();
  }
  renderDots();
  renderNav();
  lineEl.innerHTML = s.note || defaultLine();
}

// ---------- 做题 ----------

function hintFor(p, chosen) {
  if (p.type === 'diff') {
    return chosen === 'square' ? '两个因式不一样，不是同一个因式的平方。' : `找找看：${p.rows[0][p.same[0]]} 在两个因式里都有，${p.rows[0][p.opp[0]]} 和 ${p.rows[1][p.opp[1]]} 互为相反数。`;
  }
  if (p.type === 'square') return chosen === 'diff' ? '两个因式一模一样，找不到互为相反数的项。' : '两个因式一模一样，是一个因式的平方。';
  return chosen === 'diff' ? p.diffHint : p.squareHint;
}
const DONE = '做完了。把下面的结果和公式对一对，再按「下一题」。';
const RIGHT = {
  diff: '对。两个因式里一项相同、一项互为相反数，用平方差公式。',
  square: '对。两个因式一模一样，是完全平方公式。',
  none: '对。这道题用不上公式，照多项式乘多项式算。',
};
/** 一项的平方：一项是一个字母时直接写 a²，不止一个字符时加括号 */
const sq = (t) => (/^[a-z]$/.test(t) ? `${t}²` : `(${t})²`);

/** 认公式：选对了进到点项；选错了给提示，错两次答案亮出来 */
function onChoose(type) {
  const p = cur(), s = cs();
  if (s.ph !== 0) return;
  if (type === p.type) {
    s.ph = 1;
    s.solo = s.wrong === 0 && !s.revealed;
    s.lastWrong = '';
    if (p.type === 'none') s.ph = 2;
    s.note = RIGHT[p.type];
  } else {
    s.wrong++;
    s.lastWrong = type;
    if (s.wrong >= 2) {
      s.revealed = true;
      s.ph = p.type === 'none' ? 2 : 1;
      s.lastWrong = '';
      s.note = `答案是「${TYPES[p.type]}」。${p.type === 'none' ? '看下面的说明。' : '跟着下面把它点出来。'}`;
    } else s.note = `不对。${hintFor(p, type)}再选一次。`;
  }
  if (s.ph === 2) s.note = s.note.startsWith('对') ? `${s.note}${DONE}` : s.note;
  render();
}

/** 点一项：先找相同的（或者 a），再找互为相反数的（或者 b）；点错两次，那一对亮出来 */
function onTap(r, j) {
  const p = cur(), s = cs();
  if (s.ph !== 1 || p.type === 'none' || s.b) return;
  const which = s.a ? 'b' : 'a';
  const ok = p.type === 'diff' ? j === p[which === 'a' ? 'same' : 'opp'][r] : j === p[which === 'a' ? 'aIdx' : 'bIdx'];
  if (ok) {
    s[which] = true;
    s.lastBad = '';
    s.note = p.type === 'diff' ? (which === 'a' ? '对，这一项在两个因式里都有。' : '对，它们只有符号不同。') : `对，这一项是 ${which}。`;
  } else {
    s.tapWrong++;
    s.tapSolo = false;
    s.lastBad = `${r},${j}`;
    if (s.tapWrong >= 2) {
      s[which] = true;
      s.lastBad = '';
      s.tapWrong = 0; // 这一对亮过了，下一对重新数
      s.note = '看好了，这一项已经亮出来。';
    } else {
      const t = p.rows[r][j];
      s.note =
        p.type === 'square'
          ? `不是 ${t}。想一想：哪一项自己乘自己，得到 ${sq(which === 'a' ? p.a : p.b)}？`
          : which === 'a'
            ? '这一项在另一个因式里找不到和它相同的。'
            : j === p.same[r]
              ? '这一项和另一个因式里的那一项相同，不是互为相反数。'
              : '这一项在另一个因式里找不到和它互为相反数的。';
    }
  }
  if (s.a && s.b) {
    s.ph = 2;
    s.note = `${s.note}${DONE}`;
  } else if (ok) s.tapWrong = 0; // 找到一对，下一对重新数
  render();
}

function go(i) {
  state.i = Math.max(0, Math.min(PROBLEMS.length - 1, i));
  state.view = 'prob';
  render();
}

// ---------- 事件 ----------

askEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-type]');
  if (btn) onChoose(btn.dataset.type);
});
boardEl.addEventListener('click', (e) => {
  const chip = e.target.closest('.sp-chip');
  if (chip) onTap(Number(chip.dataset.r), Number(chip.dataset.j));
});
dotsEl.addEventListener('click', (e) => {
  const dot = e.target.closest('[data-i]');
  if (dot) go(Number(dot.dataset.i));
});
prevEl.addEventListener('click', () => {
  if (state.view !== 'sum') go(state.i - 1);
});
nextEl.addEventListener('click', () => {
  if (state.view === 'sum') return go(state.i);
  if (state.i === PROBLEMS.length - 1) {
    state.view = 'sum';
    return render();
  }
  go(state.i + 1);
});
document.addEventListener('click', (e) => {
  if (e.target.closest('#again')) {
    st = PROBLEMS.map(fresh);
    go(0);
  }
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：i=第几题，ph=做到哪一步（0 没认，1 认过了，2 做完），bad=先认错一次，badtap=先点错一次，view=sum 看成绩
if (Q.has('pv') || INSTANT) {
  window.__dbg = { state, st, PROBLEMS, TYPES, onChoose, onTap, go, render, lit, fresh };
  if (Q.has('pv')) {
    go(Number(Q.get('i')) || 0);
    const ph = Number(Q.get('ph')) || 0;
    const p = cur();
    if (Q.has('bad')) onChoose(p.type === 'diff' ? 'square' : 'diff');
    if (ph >= 1) onChoose(p.type);
    if (ph >= 2 && p.type !== 'none') {
      if (Q.has('badtap')) onTap(0, 99);
      onTap(0, p.type === 'diff' ? p.same[0] : p.aIdx);
      if (Q.has('badtap')) onTap(0, 99);
      onTap(0, p.type === 'diff' ? p.opp[0] : p.bIdx);
    }
    if (Q.get('view') === 'sum') {
      st = st.map((s, i) => ({ ...s, ph: 2, a: true, b: true, solo: i % 3 !== 1, tapSolo: i % 4 !== 2 }));
      window.__dbg.st = st;
      state.view = 'sum';
      render();
    }
  }
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const chips = () => [...boardEl.querySelectorAll('.sp-chip')];
  const chipAt = (r, j) => boardEl.querySelector(`.sp-chip[data-r="${r}"][data-j="${j}"]`);
  const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const choices = () => [...askEl.querySelectorAll('.sp-choice')];
  const prompt = () => askEl.querySelector('.sp-prompt')?.textContent || '';
  const litCount = (cls) => chips().filter((el) => el.classList.contains(cls)).length;
  const txt = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const reset = () => {
    st = PROBLEMS.map(fresh);
    go(0);
  };

  /** 把一行等式变成能算的式子：上标换成平方函数，减号、乘号换掉，挨着的字母和括号之间补乘号 */
  const MARK = '\u0001'; // 上标先换成一个记号，乘号补完再换成 sq()，免得 s、q 被当成字母
  const toJs = (s) =>
    plain(s)
      .replace(/²/g, MARK)
      .replace(/−/g, '-')
      .replace(/[·×]/g, '*')
      .replace(/([a-z])(?=[a-z(])/g, '$1*')
      .replace(/\)(?=[a-z(])/g, ')*')
      .replace(/(\d)(?=[a-z(])/g, '$1*')
      .replace(new RegExp(`\\(([^()]*)\\)${MARK}`, 'g'), 'sq($1)')
      .replace(new RegExp(`([a-z\\d])${MARK}`, 'g'), 'sq($1)');
  const plain = (s) => s.replace(/\{[ab]\|([^}]*)\}/g, '$1');
  /** 等号两边代进数，看等不等 */
  const holds = (line, env) => {
    const parts = plain(line).split('=').map((x) => x.trim()).filter(Boolean);
    const vals = parts.map((x) => Function('sq', ...Object.keys(env), `return (${toJs(x)});`)((v) => v * v, ...Object.values(env)));
    return vals.slice(1).every((v, i) => Math.abs(v - vals[i]) < 1e-9 * Math.max(1, Math.abs(v)));
  };
  const envs = [
    { a: 1.3, b: -2.1, m: 0.7, n: 3.3, x: 1.9, y: -0.6 },
    { a: -0.4, b: 2.5, m: -1.8, n: 0.9, x: 0.3, y: 4.2 },
  ];

  // ---------- 题目本身 ----------
  const mag = (t) => t.replace(/^[+−]/, '');
  /** 卡片上的字：第一项前面的正号本来就不写，比的时候去掉 */
  const nosign = (t) => t.replace(/^\+/, '');
  const isOpp = (u, v) => u !== v && mag(u) === mag(v);
  /** 两个因式里能不能配出「一项相同、另一项互为相反数」 */
  const pairable = (p) => p.rows[0].some((t, j) => p.rows[1].some((u, k) => nosign(t) === nosign(u) && isOpp(p.rows[0][1 - j], p.rows[1][1 - k])));
  check('一共 11 道题：平方差 6 道、完全平方 3 道、不能用公式 2 道', PROBLEMS.length === 11 && PROBLEMS.filter((p) => p.type === 'diff').length === 6 && PROBLEMS.filter((p) => p.type === 'square').length === 3 && PROBLEMS.filter((p) => p.type === 'none').length === 2);
  PROBLEMS.forEach((p, i) => {
    const one = `(${p.rows[0].join('')})`;
    const built = p.type === 'square' ? (p.eq.endsWith('²') ? `${one}²` : one + one) : p.rows.map((r) => `(${r.join('')})`).join('');
    check(`第 ${i + 1} 题：两行卡片拼起来就是题目`, built === p.eq, `${built} vs ${p.eq}`);
    const ok = p.out.every((l) => envs.every((env) => holds(l, env)));
    check(`第 ${i + 1} 题：结果代进数验等`, ok, p.out.map((l) => plain(l)).join(' / '));
    check(`第 ${i + 1} 题：等号左边和题目一样`, plain(p.out[0]).split('=')[0].trim() === p.eq);
    if (p.type === 'diff') check(`第 ${i + 1} 题：相同的一项真的相同，相反的一项真的只差符号，题目没配错`, nosign(p.rows[0][p.same[0]]) === nosign(p.rows[1][p.same[1]]) && isOpp(p.rows[0][p.opp[0]], p.rows[1][p.opp[1]]) && p.same[0] === 1 - p.opp[0] && p.same[1] === 1 - p.opp[1]);
    if (p.type === 'none') check(`第 ${i + 1} 题：确实配不出「一项相同、一项相反」`, !pairable(p));
    if (p.type === 'square') check(`第 ${i + 1} 题：a、b 和卡片上的字对得上，写成 (a ${p.sign} b)² 的样子，结果是对的`, p.rows[0][p.aIdx] === p.a && mag(p.rows[0][p.bIdx]) === p.b && p.aIdx === 1 - p.bIdx && holds(`${p.eq} = ({a|${p.a}} ${p.sign} {b|${p.b}})²`, envs[0]) && holds(`${p.eq} = ({a|${p.a}} ${p.sign} {b|${p.b}})²`, envs[1]), `${p.a} | ${p.b} | ${p.rows[0].join(' ')}`);
  });

  // ---------- 开头 ----------
  reset();
  check('开头是第一题，题目写在上面，还没认', state.i === 0 && eqEl.textContent === '(x+3)(x−3)' && cs().ph === 0 && chips().length === 4 && choices().length === 3 && prompt() === '这个乘法能用哪个公式？' && outEl.hidden && prevEl.disabled && !nextEl.disabled && nextEl.textContent === '下一题', `${eqEl.textContent} | ${prompt()}`);
  check('两个因式各两项，写着 x、+3 和 x、−3，中间一个乘号', chips().map((c) => c.textContent).join(' ') === 'x +3 x −3' && boardEl.querySelectorAll('.sp-times').length === 1 && boardEl.querySelectorAll('.sp-tag').length === 2);
  check('三个选项是平方差公式、完全平方公式、不能用公式', choices().map((c) => c.textContent).join(' ') === '平方差公式 完全平方公式 不能用公式');

  // 认错
  click(choices()[1]);
  check('认错一次：停在第一步，提示为什么不是完全平方，错的那一个变红', cs().ph === 0 && cs().wrong === 1 && lineEl.textContent === '不对。两个因式不一样，不是同一个因式的平方。再选一次。' && choices().filter((c) => c.classList.contains('is-wrong')).length === 1 && choices()[1].classList.contains('is-wrong'));
  click(choices()[2]);
  check('又认错一次：答案亮出来，进到点项', cs().ph === 1 && cs().revealed && !cs().solo && choices().length === 0 && prompt() === '点出两个因式里相同的一项' && lineEl.textContent.startsWith('答案是「平方差公式」。'), lineEl.textContent);
  click(chipAt(0, 1));
  check('找相同的一项，点到 +3：提示另一个因式里没有和它相同的', !cs().a && !cs().solo && cs().tapWrong === 1 && chipAt(0, 1).classList.contains('is-bad') && lineEl.textContent === '这一项在另一个因式里找不到和它相同的。');
  click(chipAt(1, 1));
  check('又点错一次：相同的那一对自己亮了，紫色的正好两个', cs().a && !cs().tapSolo && litCount('is-a') === 2 && chipAt(0, 0).classList.contains('is-a') && chipAt(1, 0).classList.contains('is-a') && !chipAt(0, 1).classList.contains('is-a') && prompt() === '点出互为相反数的一项' && txt(outEl).includes('相同的一项是 a = x') && !txt(outEl).includes('互为相反数'), txt(outEl));
  click(chipAt(0, 0));
  check('找相反的一项，点到 x：提示它和另一个因式里的那一项相同', !cs().b && lineEl.textContent === '这一项和另一个因式里的那一项相同，不是互为相反数。');
  click(chipAt(0, 1));
  check('点到 +3：黄色的一对亮了，做完了，结果出来', cs().ph === 2 && cs().b && litCount('is-b') === 2 && chipAt(1, 1).classList.contains('is-b') && txt(outEl).includes('互为相反数的一项是 b = 3') && txt(outEl).includes('(x+3)(x−3) = x² − 3²') && txt(outEl).includes('= x² − 9') && prompt().startsWith('做完了') && lineEl.textContent.endsWith('再按「下一题」。') && dotsEl.querySelector('.is-help') && !dotsEl.querySelector('.is-ok'), txt(outEl));
  check('点亮的项，式子里对应的一段也涂了色', outEl.querySelectorAll('.sp-ta').length === 3 && outEl.querySelectorAll('.sp-tb').length === 2 && chipAt(0, 0).getAttribute('aria-pressed') === 'true' && chipAt(0, 0).textContent === 'x', `${outEl.querySelectorAll('.sp-ta').length} / ${outEl.querySelectorAll('.sp-tb').length}`);

  // 第一题自己做对的样子（重来）
  st[0] = fresh();
  go(0);
  click(choices()[0]);
  check('认对了：进到点项，提示先点相同的一项', cs().ph === 1 && cs().solo && prompt() === '点出两个因式里相同的一项' && lineEl.textContent === '对。两个因式里一项相同、一项互为相反数，用平方差公式。');
  click(chipAt(1, 0));
  check('在第二个因式里点 x 也行：两个 x 一起变紫', cs().a && litCount('is-a') === 2 && cs().tapWrong === 0 && cs().tapSolo && prompt() === '点出互为相反数的一项' && lineEl.textContent === '对，这一项在两个因式里都有。');
  click(chipAt(1, 1));
  check('点到 −3：做完了，圆点亮成自己做的', cs().ph === 2 && cs().solo && cs().tapSolo && dotsEl.querySelectorAll('.is-ok').length === 1 && dotsEl.querySelectorAll('.is-help').length === 0);
  click(chipAt(0, 0));
  check('做完以后再点卡片：不动', litCount('is-b') === 2 && litCount('is-a') === 2 && cs().ph === 2);

  // ---------- 不能用公式 ----------
  go(1);
  check('第二题一出来：下面空着，说明和结果要等认对了才出来（一出来就写「只能照多项式乘多项式算」，等于把答案亮出来了）', txt(outEl) === '' && outEl.hidden && choices().length === 3, txt(outEl));
  check('第二题 (x+2)(x+3)：认错了会说 2 和 3 不是互为相反数', (click(choices()[0]), lineEl.textContent === '不对。x 和 x 是相同的，可是 2 和 3 不是互为相反数。再选一次。' && cs().ph === 0));
  click(choices()[2]);
  check('认对了：直接做完，说明和结果一起出来，没有要点亮的项；认错过一次，不算自己认出来的', cs().ph === 2 && !cs().solo && prompt().startsWith('这道题用不上公式') && txt(outEl).includes('2 和 3 不是互为相反数') && txt(outEl).includes('= x² + 5x + 6') && litCount('is-a') === 0 && lineEl.textContent.endsWith('再按「下一题」。'), txt(outEl));

  // ---------- 完全平方 ----------
  go(2);
  check('第三题 (2x−3)²：两个因式一模一样，第二行写着「和因式一一样」', eqEl.textContent === '(2x−3)²' && chips().map((c) => c.textContent).join(' ') === '2x −3 2x −3' && boardEl.querySelectorAll('.sp-tag')[1].textContent === '和因式一一样' && (click(choices()[0]), lineEl.textContent === '不对。两个因式一模一样，找不到互为相反数的项。再选一次。'));
  click(choices()[1]);
  check('认对了：先点 a', cs().ph === 1 && !cs().solo && prompt() === '两个因式一模一样，是 (a − b)² 的样子。点出哪一项是 a');
  click(chipAt(0, 1));
  check('点到 −3：提示哪一项的平方是 (2x)²', !cs().a && lineEl.textContent === '不是 −3。想一想：哪一项自己乘自己，得到 (2x)²？');
  click(chipAt(1, 0));
  check('在第二行点 2x：两行的 2x 一起变紫，a = 2x', cs().a && litCount('is-a') === 2 && chipAt(0, 0).classList.contains('is-a') && chipAt(1, 0).classList.contains('is-a') && txt(outEl) === 'a = 2x' && cs().tapWrong === 0 && !cs().tapSolo && prompt() === '点出哪一项是 b' && lineEl.textContent === '对，这一项是 a。');
  click(chipAt(0, 1));
  check('点到 −3：它就是 b，做完了', cs().ph === 2 && litCount('is-b') === 2 && txt(outEl).includes('b = 3') && txt(outEl).includes('(2x−3)² = (2x)² − 2·(2x)·3 + 3²') && txt(outEl).includes('= 4x² − 12x + 9'));

  // 每一道都从头走一遍，按题目里写的位置点
  reset();
  const allOk = PROBLEMS.every((p, i) => {
    go(i);
    click(askEl.querySelector(`[data-type="${p.type}"]`));
    if (p.type !== 'none') {
      onTap(0, p.type === 'diff' ? p.same[0] : p.aIdx);
      onTap(1, p.type === 'diff' ? p.opp[1] : p.bIdx);
    }
    const good = cs().ph === 2 && cs().solo && cs().tapSolo && outEl.querySelectorAll('.sp-res').length === p.out.length && litCount('is-a') === (p.type === 'none' ? 0 : 2) && litCount('is-b') === (p.type === 'diff' || p.type === 'square' ? 2 : 0);
    return good && lineEl.textContent.endsWith('再按「下一题」。');
  });
  check('11 道题每一道都能一步步做完：做对的圆点亮色，结果都出来', allOk && st.every((s) => s.ph === 2 && s.solo && s.tapSolo) && dotsEl.querySelectorAll('.is-ok').length === 11, PROBLEMS.map((p, i) => `${i + 1}:${st[i].ph}${st[i].solo ? '' : '?'}`).join(' '));
  go(9);
  check('第 10 题 (b+a)(−a+b)：相同的一项在两个因式里位置不一样，各亮各的', chips().map((c) => `${c.textContent}${c.classList.contains('is-a') ? 'A' : c.classList.contains('is-b') ? 'B' : ''}`).join(' ') === 'bA +aB −aB +bA', chips().map((c) => c.textContent + c.className).join(' | '));
  go(10);
  check('第 11 题：a+b 是一张卡片，看成一个整体', chips().map((c) => c.textContent).join(' ') === 'a+b +3 a+b −3' && txt(outEl).includes('相同的一项是 a = a+b，把 a+b 看成一个整体') && txt(outEl).includes('= a² + 2ab + b² − 9'));

  // ---------- 换题、成绩 ----------
  reset();
  check('十一个圆点，第一个是当前题', dotsEl.querySelectorAll('.sp-dot').length === 11 && dotsEl.querySelectorAll('.is-cur').length === 1 && dotsEl.querySelector('.is-cur').textContent === '1');
  click(dotsEl.querySelector('[data-i="4"]'));
  check('点第 5 个圆点：跳到第 5 题', state.i === 4 && eqEl.textContent === '(a+b)(−a−b)' && !prevEl.disabled);
  click(prevEl);
  check('上一题', state.i === 3 && eqEl.textContent === '(−m+n)(−m−n)');
  for (let k = 0; k < 7; k++) click(nextEl);
  check('一直按下一题：到最后一题时按钮写着「看成绩」，还是描边的', state.i === 10 && nextEl.textContent === '看成绩' && nextEl.classList.contains('pg-button--outline'), `${state.i} | ${nextEl.textContent}`);
  click(nextEl);
  const sum = document.querySelector('.sp-sum');
  check('看成绩：做了几道、第几次认对都数出来，题号还留着', state.view === 'sum' && !!sum && sum.querySelector('.sp-sum-title').textContent === '做了 0 道，还有 11 道没做' && eqEl.hidden && boardEl.hidden && !fieldEl.hidden && dotsEl.querySelectorAll('.sp-dot').length === 11 && nextEl.textContent === '回到题上' && prevEl.disabled, sum?.textContent);
  click(nextEl);
  check('从成绩回到题上', state.view === 'prob' && state.i === 10 && !document.querySelector('.sp-sum') && !eqEl.hidden && chips().length === 4 && !prevEl.disabled && nextEl.textContent === '看成绩');
  go(0);
  click(askEl.querySelector('[data-type="diff"]'));
  onTap(0, 0);
  onTap(0, 1);
  go(1);
  click(askEl.querySelector('[data-type="square"]'));
  click(askEl.querySelector('[data-type="none"]'));
  go(10);
  click(nextEl);
  const sum2 = document.querySelector('.sp-sum');
  check('成绩单：做了两道，一道第一次就认对，一道看了答案', sum2 && sum2.querySelector('.sp-sum-list').textContent.includes('第一次就认出能用哪个公式：1 道（做了 2 道）') && sum2.querySelector('.sp-sum-list').textContent.includes('相同项、相反项没点错就找着：1 道（做了 1 道）') && sum2.querySelector('.sp-sum-title').textContent === '做了 2 道，还有 9 道没做' && dotsEl.querySelectorAll('.is-ok').length === 1 && dotsEl.querySelectorAll('.is-help').length === 1, sum2?.textContent);
  click(document.querySelector('#again'));
  check('再做一遍：全部回到开头', state.i === 0 && state.view === 'prob' && st.every((s) => s.ph === 0) && choices().length === 3 && prevEl.disabled && !document.querySelector('.sp-sum') && lineEl.textContent.startsWith('先看两个因式'));

  // ---------- 版面 ----------
  go(0);
  check('三个选项够大，大屏上点得着', choices().length === 3 && choices().every((el) => el.getBoundingClientRect().height >= 44), choices().map((el) => `${el.getBoundingClientRect().width}×${el.getBoundingClientRect().height}`).join(' '));
  click(askEl.querySelector('[data-type="diff"]'));
  onTap(0, 0);
  onTap(0, 1);
  const c0 = chipAt(0, 0).getBoundingClientRect();
  check('卡片够大，大屏上点得着', c0.height >= 44 && c0.width >= 44, `${c0.width}×${c0.height}`);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  const fa = getComputedStyle(chipAt(0, 0)), fb = getComputedStyle(chipAt(0, 1)), fc = getComputedStyle(chipAt(1, 0));
  check('相同的一项紫色、相反的一项黄色，和 1.2 的小件同一套', fa.backgroundColor !== fb.backgroundColor && fa.backgroundColor === fc.backgroundColor && chipAt(0, 0).classList.contains('is-a') && chipAt(0, 1).classList.contains('is-b'), `${fa.backgroundColor} | ${fb.backgroundColor}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  reset();
  return { checks };
});
