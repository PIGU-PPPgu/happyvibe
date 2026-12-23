// 因数条：北师大版七年级下册 1.1「动手」里的小件。指数记的是因数的个数，一块小方片是一个因数。
// 乘：两串因数接成一串，数一数一共几个；除：上下两串一对对约掉，约光是 1，不够约是分数。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const MINUS = '\u2212';
const BASES = [
  { id: '2', value: 2 },
  { id: '3', value: 3 },
  { id: '10', value: 10 },
  { id: 'a', value: 0 },
];
const MAX = 8;
const GAP = 5; // 小方片之间的缝，和 style.css 里的 gap 一致
const TIMES = 40; // 乘号占的宽，和 style.css 里 .ft-times 的宽一致

const state = { base: '2', mode: 'mul', m: 3, n: 2, done: false };
const b = () => state.base;
const value = () => BASES.find((x) => x.id === state.base).value;

const fmt = (e) => (e < 0 ? `${MINUS}${-e}` : `${e}`);
/** 底数的 e 次幂；指数是 1 时不写指数 */
const pow = (e) => (e === 1 ? b() : `${b()}<sup>${fmt(e)}</sup>`);
/** 底数的 e 次幂写成数 */
const numOf = (e) => String(value() ** e);
/** 指数相减的那一步：m−n */
const less = () => `${state.m}${MINUS}${state.n}`;

const board = $('#board');

// ---------- 画面 ----------

const chip = (cls) => `<i class="ft-chip ${cls}">${b()}</i>`;
const brace = (count) => `<span class="ft-brace"><em>${count} 个 ${b()}</em></span>`;

/** 乘：两串方片，中间一个乘号 */
function renderMul() {
  const { m, n } = state;
  board.innerHTML = `
    <div class="ft-row">
      <div class="ft-unit"><div class="ft-stack"><div class="ft-chips">${chip('is-a').repeat(m)}</div>${brace(m)}</div></div>
      <div class="ft-unit"><span class="ft-times" aria-hidden="true">×</span><div class="ft-stack"><div class="ft-chips">${chip('is-b').repeat(n)}</div>${brace(n)}</div></div>
    </div>
    <p class="ft-total"></p>`;
}

/** 除：一个分数，上下两串按列对齐；成对的列中间留一根连线 */
function renderDiv() {
  const { m, n } = state;
  const pair = Math.min(m, n);
  let html = '';
  for (let i = 0; i < m; i++) html += `<i class="ft-chip is-a${i < pair ? ' is-pair' : ''}" style="grid-area:1 / ${i + 1}">${b()}</i>`;
  for (let i = 0; i < pair; i++) html += `<i class="ft-link" style="grid-area:2 / ${i + 1}"></i>`;
  html += '<i class="ft-bar"></i>';
  for (let i = 0; i < pair; i++) html += `<i class="ft-link" style="grid-area:4 / ${i + 1}"></i>`;
  for (let i = 0; i < n; i++) html += `<i class="ft-chip is-b${i < pair ? ' is-pair' : ''}" style="grid-area:5 / ${i + 1}">${b()}</i>`;
  board.innerHTML = `<div class="ft-frac" style="--cols:${Math.max(m, n)}">${html}</div>`;
}

/** 小方片跟着台面的宽窄变大变小：片数多就小一点，尽量不换行 */
function fit() {
  const w = board.clientWidth - 12;
  const { m, n, done, mode } = state;
  const count = mode === 'mul' ? m + n : Math.max(m, n);
  const extra = mode === 'mul' && !done ? TIMES + GAP : 0;
  // 最小 26 像素：再小就看不清了，宁可换行
  const size = Math.max(26, Math.min(64, Math.floor((w - extra - (count - 1) * GAP) / count)));
  board.style.setProperty('--chip', `${size}px`);
}

function paint() {
  const { m, n, done, mode } = state;
  const k = b();
  const q = '<span class="is-q">= ?</span>';
  let formula = '';
  let real = '';
  let line = '';
  if (mode === 'mul') {
    formula = `${pow(m)} · ${pow(n)} ${done ? `= ${k}<sup>${m}+${n}</sup> = ${pow(m + n)}` : q}`;
    line = done
      ? `${m} 个 ${k} 接上 ${n} 个 ${k}，一共 ${m} + ${n} = ${m + n} 个 ${k} 相乘，是 ${pow(m + n)}。`
      : `${pow(m)} 是 ${m} 个 ${k} 相乘，${pow(n)} 是 ${n} 个 ${k} 相乘。`;
    if (value()) {
      real = done
        ? `用数检验：${numOf(m)} × ${numOf(n)} = ${numOf(m + n)}，${pow(m + n)} = ${numOf(m + n)}。`
        : `用数检验：${pow(m)} = ${numOf(m)}，${pow(n)} = ${numOf(n)}。`;
    }
  } else {
    const d = m - n;
    if (d > 0) {
      formula = `${pow(m)} ÷ ${pow(n)} ${done ? `= ${k}<sup>${less()}</sup> = ${pow(d)}` : q}`;
      line = done
        ? `约掉 ${n} 对，上面还剩 ${d} 个 ${k}，是 ${pow(d)}。`
        : `上面是 ${pow(m)}，${m} 个 ${k} 相乘；下面是 ${pow(n)}，${n} 个 ${k} 相乘。`;
      if (value()) {
        real = done
          ? `用数检验：${numOf(m)} ÷ ${numOf(n)} = ${numOf(d)}，${pow(d)} = ${numOf(d)}。`
          : `用数检验：${pow(m)} = ${numOf(m)}，${pow(n)} = ${numOf(n)}。`;
      }
    } else if (d === 0) {
      formula = `${pow(m)} ÷ ${pow(n)} ${done ? `= ${k}<sup>${less()}</sup> = ${pow(0)} = 1` : q}`;
      line = done
        ? `${n} 对全约光了，结果是 1。指数相减 ${less()} = 0，要让它也说得通，就规定 ${pow(0)} = 1。`
        : `上面是 ${pow(m)}，${m} 个 ${k} 相乘；下面也是 ${pow(n)}，${n} 个 ${k}。`;
      if (value()) real = done ? `用数检验：${numOf(m)} ÷ ${numOf(n)} = 1。` : `用数检验：${pow(m)} = ${numOf(m)}。`;
    } else {
      formula = `${pow(m)} ÷ ${pow(n)} ${done ? `= 1/${pow(-d)} = ${pow(d)}` : q}`;
      line = done
        ? `上面的 ${m} 个 ${k} 全约掉，下面还多 ${-d} 个，结果是 1/${pow(-d)}。指数相减 ${less()} = ${MINUS}${-d}，就把它记作 ${pow(d)}。`
        : `上面是 ${pow(m)}，${m} 个 ${k} 相乘；下面是 ${pow(n)}，${n} 个 ${k} 相乘。`;
      if (value()) {
        real = done
          ? `用数检验：${numOf(m)} ÷ ${numOf(n)} = 1/${numOf(-d)}，1/${pow(-d)} = 1/${numOf(-d)}。`
          : `用数检验：${pow(m)} = ${numOf(m)}，${pow(n)} = ${numOf(n)}。`;
      }
    }
  }
  $('#formula').innerHTML = formula;
  $('#real').innerHTML = real;
  $('#line').innerHTML = line;
  const total = $('.ft-total');
  if (total) total.textContent = mode === 'mul' && done ? `一共 ${m + n} 个 ${k}` : '';
}

function paintControls() {
  for (const [id, key] of [['#sliderM', 'm'], ['#sliderN', 'n']]) {
    const v = state[key];
    $(`#${key}`).value = String(v);
    $(`#out${key.toUpperCase()}`).textContent = String(v);
    $(id).style.setProperty('--pg-slider-end', `${((v - 1) / (MAX - 1)) * 100}%`);
  }
  for (const el of $('#bases').children) el.setAttribute('aria-pressed', String(el.dataset.base === state.base));
  for (const el of $('#modes').children) el.setAttribute('aria-pressed', String(el.dataset.mode === state.mode));
  $('#go span').textContent = state.mode === 'mul' ? (state.done ? '分开' : '接起来') : state.done ? '还原' : '约掉';
}

/** 底数、指数、运算变了：重搭画面，式子跟着换 */
function render() {
  if (state.mode === 'mul') renderMul();
  else renderDiv();
  board.classList.toggle('is-done', state.done);
  paint();
  paintControls();
  fit();
}

/** 按了一下按钮：接起来或分开，约掉或还原 */
function toggle() {
  state.done = !state.done;
  board.classList.toggle('is-done', state.done);
  paint();
  paintControls();
  // 式子重新亮一次
  for (const el of [$('#formula'), $('#real')]) {
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
  }
}

// ---------- 事件 ----------

$('#bases').innerHTML = BASES.map((x) => `<button type="button" data-base="${x.id}" aria-pressed="${x.id === state.base}">${x.id}</button>`).join('');
$('#bases').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-base]');
  if (!btn || btn.dataset.base === state.base) return;
  state.base = btn.dataset.base;
  render();
});
$('#modes').innerHTML = [['mul', '乘'], ['div', '除']].map(([id, name]) => `<button type="button" data-mode="${id}" aria-pressed="${id === state.mode}">${name}</button>`).join('');
$('#modes').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === state.mode) return;
  state.mode = btn.dataset.mode;
  state.done = false;
  render();
});
for (const key of ['m', 'n']) {
  $(`#${key}`).addEventListener('input', (e) => {
    state[key] = Number(e.target.value);
    render();
  });
}
$('#go').addEventListener('click', toggle);
new ResizeObserver(fit).observe(board);

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：base=10&mode=div&m=5&n=3&done=1
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => {
    if (BASES.some((x) => x.id === q.get('base'))) state.base = q.get('base');
    if (q.get('mode') === 'div') state.mode = 'div';
    for (const key of ['m', 'n']) {
      const v = Number(q.get(key));
      if (v >= 1 && v <= MAX) state[key] = v;
    }
    state.done = q.get('done') === '1';
    render();
    window.__dbg = { state, render, toggle };
  });
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const set = (baseId, mode, m, n, done = false) => {
    Object.assign(state, { base: baseId, mode, m, n, done });
    render();
  };
  const html = (sel) => $(sel).innerHTML;
  const count = (sel) => board.querySelectorAll(sel).length;

  for (const x of BASES) {
    const k = x.id;
    set(k, 'mul', 3, 2);
    check(`${k}：没接起来是两串，中间一个乘号`, count('.ft-chip') === 5 && count('.ft-times') === 1 && !board.classList.contains('is-done') && html('#formula') === `${pow(3)} · ${pow(2)} <span class="is-q">= ?</span>`);
    set(k, 'mul', 3, 2, true);
    check(`${k}：接起来一共 5 个方片，指数相加`, count('.ft-chip') === 5 && board.classList.contains('is-done') && html('#formula') === `${pow(3)} · ${pow(2)} = ${k}<sup>3+2</sup> = ${pow(5)}`, html('#formula'));
    set(k, 'mul', 1, 4, true);
    check(`${k}：指数是 1 时不写指数`, html('#formula') === `${k} · ${pow(4)} = ${k}<sup>1+4</sup> = ${pow(5)}`, html('#formula'));
    set(k, 'div', 5, 3);
    check(`${k}：没约时上下两串对齐，5 根连线还看不见`, count('.ft-chip') === 8 && count('.ft-link') === 6 && count('.ft-chip.is-pair') === 6);
    set(k, 'div', 5, 3, true);
    check(`${k}：约掉 3 对，上面剩 2 个`, count('.ft-chip.is-pair') === 6 && count('.ft-chip:not(.is-pair)') === 2 && html('#formula') === `${pow(5)} ÷ ${pow(3)} = ${k}<sup>5${MINUS}3</sup> = ${pow(2)}`, html('#formula'));
    set(k, 'div', 4, 4, true);
    check(`${k}：全约光，规定 ${k} 的 0 次幂等于 1`, count('.ft-chip:not(.is-pair)') === 0 && html('#formula') === `${pow(4)} ÷ ${pow(4)} = ${k}<sup>4${MINUS}4</sup> = ${k}<sup>0</sup> = 1`, html('#formula'));
    set(k, 'div', 3, 5, true);
    check(`${k}：不够约，下面多 2 个，记作负指数`, count('.ft-chip:not(.is-pair)') === 2 && html('#formula') === `${pow(3)} ÷ ${pow(5)} = 1/${pow(2)} = ${k}<sup>${MINUS}2</sup>`, html('#formula'));
  }

  // 底数是数时，式子两头的数要对得上
  for (const x of BASES.filter((y) => y.value)) {
    const v = x.value;
    for (const [m, n] of [[8, 7], [6, 2], [1, 8]]) {
      set(x.id, 'mul', m, n, true);
      check(`${x.id}：${m}+${n} 个 ${x.id} 相乘，数对得上`, html('#real') === `用数检验：${v ** m} × ${v ** n} = ${v ** (m + n)}，${x.id}<sup>${m + n}</sup> = ${v ** (m + n)}。`, html('#real'));
    }
    for (const [m, n] of [[8, 2], [6, 6], [2, 9 - 1]]) {
      set(x.id, 'div', m, n, true);
      const d = m - n;
      const want = d > 0 ? `用数检验：${v ** m} ÷ ${v ** n} = ${v ** d}，${x.id}<sup>${d}</sup> = ${v ** d}。` : d === 0 ? `用数检验：${v ** m} ÷ ${v ** n} = 1。` : `用数检验：${v ** m} ÷ ${v ** n} = 1/${v ** -d}，1/${x.id}<sup>${-d}</sup> = 1/${v ** -d}。`;
      check(`${x.id}：${m} 个除以 ${n} 个，数对得上`, html('#real') === want, html('#real'));
    }
  }
  set('a', 'mul', 3, 2, true);
  check('底数是字母时不写真实的数', html('#real') === '');

  // 按钮和运算
  set('2', 'mul', 3, 2);
  check('乘的时候按钮写着「接起来」', $('#go span').textContent === '接起来');
  toggle();
  check('按一下接起来，按钮变成「分开」', state.done && board.classList.contains('is-done') && $('#go span').textContent === '分开' && $('.ft-total').textContent === '一共 5 个 2');
  toggle();
  check('再按一下分开', !state.done && !board.classList.contains('is-done') && $('.ft-total').textContent === '');
  set('2', 'div', 5, 3);
  check('除的时候按钮写着「约掉」', $('#go span').textContent === '约掉');
  toggle();
  check('按一下约掉，按钮变成「还原」', state.done && $('#go span').textContent === '还原');
  set('2', 'mul', 2, 2);
  check('换了运算，回到没按过的样子', !state.done && $('#go span').textContent === '接起来');
  set('10', 'mul', 8, 7, true);
  check('开头比邻星的问题：10 的 8 次幂乘 10 的 7 次幂是 10 的 15 次幂', html('#formula') === '10<sup>8</sup> · 10<sup>7</sup> = 10<sup>8+7</sup> = 10<sup>15</sup>' && count('.ft-chip') === 15, html('#formula'));
  const widest = board.scrollWidth <= board.clientWidth + 1;
  check('15 个方片也排得下', widest, `${board.scrollWidth} / ${board.clientWidth}`);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  set('2', 'mul', 3, 2);
  return { checks };
});
