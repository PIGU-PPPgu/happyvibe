// 方阵：北师大版七年级下册 1.1「动手」里的小件。指数记的是因数的个数，一块小方片是一个因数。
// 幂的乘方：n 叠 a^m 排成 n 行 m 列的方阵，一共 mn 个 a；积的乘方：n 个 ab，a 和 b 各自归队。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const BASES = [
  { id: '2', value: 2 },
  { id: '3', value: 3 },
  { id: '10', value: 10 },
  { id: 'a', value: 0 },
];
const MAX = 6;

const state = { base: '2', mode: 'pow', m: 3, n: 4, done: false };
const b = () => state.base;
const value = () => BASES.find((x) => x.id === state.base).value;
/** base 的 e 次幂；指数是 1 时不写指数。base 里可以带着标记，(a^3)^4 就是套着写 */
const pow = (base, e) => (e === 1 ? `${base}` : `${base}<sup>${e}</sup>`);
/** 底数的 e 次幂写成数 */
const numOf = (e) => (BigInt(value()) ** BigInt(e)).toString();
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const board = $('#board');
/** 台面上的小方片，按位置记着：排开、归队、换位置时挪的是同一块 */
let chips = new Map();

// ---------- 画面 ----------

const slot = (key) => `<span class="ar-slot" data-k="${key}"></span>`;
const times = '<span class="ar-times" aria-hidden="true">×</span>';
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** 搭台面：返回所有放方片的槽位 */
function structure() {
  const { m, n, done, mode } = state;
  let html = '';
  if (mode === 'pow' && !done) {
    // n 叠竖着的方片，每叠 m 个，叠和叠之间是乘号
    html = `<div class="ar-piles">${range(n).map((p) => `<div class="ar-unit"><div class="ar-pile">${range(m).map((j) => slot(`${p}-${j}`)).join('')}<em class="ar-tag">${pow(b(), m)}</em></div>${p < n - 1 ? times : ''}</div>`).join('')}</div>`;
  } else if (mode === 'pow') {
    // 方阵：n 行，每行 m 个
    const rows = range(n).map((p) => `<div class="ar-row">${range(m).map((j) => slot(`${p}-${j}`)).join('')}</div>`).join('');
    html = `<div class="ar-array"><div class="ar-rows">${rows}<div class="ar-brace-y"><em>${n} 叠</em></div></div><div class="ar-brace-x"><em>每叠 ${m} 个</em></div></div><p class="ar-total"></p>`;
  } else if (done) {
    html = `<div class="ar-queues">${['a', 'b'].map((x) => `<div class="ar-row">${range(n).map((i) => slot(`${x}${i}`)).join('')}<em class="ar-tag">${pow(x, n)}</em></div>`).join('')}</div>`;
  } else {
    // n 个盒子，每个里一个 a 一个 b
    html = `<div class="ar-boxes">${range(n).map((i) => `<div class="ar-unit"><div class="ar-box">${slot(`a${i}`)}${slot(`b${i}`)}</div>${i < n - 1 ? times : ''}</div>`).join('')}</div>`;
  }
  board.innerHTML = html;
  board.classList.toggle('is-done', done);
  return [...board.querySelectorAll('.ar-slot')];
}

const makeChip = (kind) => {
  const c = document.createElement('i');
  c.className = `ar-chip ${kind === 'b' ? 'is-b' : 'is-a'}`;
  c.dataset.c = kind;
  return c;
};

/**
 * 按现在的样子重搭台面。方片不重做：位置还对得上的原样挪过去，剩下的按颜色补到缺的地方，不够才新做。
 * 挪动的地方量出来，让方片从原来的位置飞过去。
 */
function reflow() {
  const old = chips;
  const before = new Map([...old.values()].map((c) => [c, c.getBoundingClientRect()]));
  const slots = structure();
  const next = new Map();
  const pool = { a: [], b: [] };
  for (const s of slots) {
    const c = old.get(s.dataset.k);
    if (c) next.set(s.dataset.k, c);
  }
  for (const [key, c] of old) if (!next.has(key)) pool[c.dataset.c].push(c);
  for (const s of slots) {
    const key = s.dataset.k;
    const kind = key[0] === 'b' ? 'b' : 'a';
    let c = next.get(key);
    if (!c) {
      c = pool[kind].shift() ?? makeChip(kind);
      next.set(key, c);
    }
    const label = kind === 'b' ? 'b' : state.mode === 'prod' ? 'a' : b();
    if (c.textContent !== label) c.textContent = label;
    s.append(c);
  }
  chips = next;
  fit();
  if (still()) return;
  for (const c of chips.values()) {
    for (const a of c.getAnimations()) a.cancel();
    const r0 = before.get(c);
    const r1 = c.getBoundingClientRect();
    if (r0) {
      const dx = r0.left - r1.left;
      const dy = r0.top - r1.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    } else {
      c.animate([{ transform: 'scale(0.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
  }
}

/** 小方片跟着台面的宽窄变大变小；排开前后用同样大的方片，飞过去的时候不跳大小 */
function fit() {
  const w = board.clientWidth - 12;
  const { m, n, mode } = state;
  let size;
  if (mode === 'pow') {
    // 排开以前：n 叠和中间的乘号；排开以后：m 列和右边的括线
    size = Math.min((w - 70) / m, (w - (n - 1) * 48) / n, 330 / m, 256 / n, 52);
  } else {
    size = Math.min((w - (n - 1) * 48) / n / 2 - 11, (w - 60) / n, 44);
  }
  board.style.setProperty('--chip', `${Math.max(24, Math.floor(size))}px`);
}

function paint() {
  const { m, n, done, mode } = state;
  const k = b();
  const q = '<span class="is-q">= ?</span>';
  let formula = '';
  let real = '';
  let line = '';
  if (mode === 'pow') {
    const left = `(${pow(k, m)})<sup>${n}</sup>`;
    formula = `${left} ${done ? `= ${k}<sup>${m}×${n}</sup> = ${pow(k, m * n)}` : q}`;
    line = done
      ? `${n} 叠，每叠 ${m} 个，一共 ${n} × ${m} = ${m * n} 个 ${k} 相乘，是 ${pow(k, m * n)}。`
      : `${left} 是 ${n} 个 ${pow(k, m)} 相乘：${n} 叠，每叠 ${m} 个 ${k}。`;
    if (value()) {
      real = done ? `用数检验：${numOf(m)} 的 ${n} 次方是 ${numOf(m * n)}，${pow(k, m * n)} = ${numOf(m * n)}。` : `用数检验：${pow(k, m)} = ${numOf(m)}。`;
    }
    const total = $('.ar-total');
    if (total) total.textContent = done ? `一共 ${n} × ${m} = ${m * n} 个 ${k}` : '';
  } else {
    const left = `(ab)<sup>${n}</sup>`;
    formula = `${left} ${done ? `= ${pow('a', n)} · ${pow('b', n)}` : q}`;
    line = done
      ? `${n} 个 a 归一队，是 ${pow('a', n)}；${n} 个 b 归一队，是 ${pow('b', n)}。`
      : `${left} 是 ${n} 个 ab 相乘，每个因式里有一个 a、一个 b。`;
    real = done
      ? `代入 a=2、b=3 检验：(2×3)<sup>${n}</sup> = 6<sup>${n}</sup> = ${6 ** n}，2<sup>${n}</sup> × 3<sup>${n}</sup> = ${2 ** n} × ${3 ** n} = ${6 ** n}。`
      : `代入 a=2、b=3：每个因式是 2×3 = 6。`;
  }
  $('#formula').innerHTML = formula;
  $('#real').innerHTML = real;
  $('#line').innerHTML = line;
}

function paintControls() {
  for (const [key, max] of [['m', MAX], ['n', MAX]]) {
    const v = state[key];
    $(`#${key}`).value = String(v);
    $(`#out${key.toUpperCase()}`).textContent = String(v);
    $(`#slider${key.toUpperCase()}`).style.setProperty('--pg-slider-end', `${((v - 1) / (max - 1)) * 100}%`);
  }
  for (const el of $('#bases').children) el.setAttribute('aria-pressed', String(el.dataset.base === state.base));
  for (const el of $('#modes').children) el.setAttribute('aria-pressed', String(el.dataset.mode === state.mode));
  // 积的乘方里每个因式是 a 和 b，底数和 m 都用不上
  const prod = state.mode === 'prod';
  $('#baseField').hidden = prod;
  $('#sliderM').hidden = prod;
  $('#swap').hidden = prod;
  $('#go span').textContent = prod ? (state.done ? '回到一起' : '归队') : state.done ? '分开来叠' : '排成方阵';
}

function flash() {
  for (const el of [$('#formula'), $('#real')]) {
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
  }
}

function render() {
  reflow();
  paint();
  paintControls();
}

/** 按了一下主按钮：排成方阵或分开来叠，归队或回到一起 */
function toggle() {
  state.done = !state.done;
  render();
  flash();
}

function swap() {
  [state.m, state.n] = [state.n, state.m];
  render();
}

// ---------- 事件 ----------

$('#bases').innerHTML = BASES.map((x) => `<button type="button" data-base="${x.id}" aria-pressed="${x.id === state.base}">${x.id}</button>`).join('');
$('#bases').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-base]');
  if (!btn || btn.dataset.base === state.base) return;
  state.base = btn.dataset.base;
  render();
});
$('#modes').innerHTML = [['pow', '幂的乘方'], ['prod', '积的乘方']].map(([id, name]) => `<button type="button" data-mode="${id}" aria-pressed="${id === state.mode}">${name}</button>`).join('');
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
$('#swap').addEventListener('click', swap);
new ResizeObserver(fit).observe(board);

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：mode=pow&base=2&m=3&n=4&done=1
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => {
    if (q.get('mode') === 'prod') state.mode = 'prod';
    if (BASES.some((x) => x.id === q.get('base'))) state.base = q.get('base');
    for (const key of ['m', 'n']) {
      const v = Number(q.get(key));
      if (v >= 1 && v <= MAX) state[key] = v;
    }
    state.done = q.get('done') === '1';
    render();
    window.__dbg = { state, render, toggle, swap };
  });
}

// ---------- 自测 ----------

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const set = (patch) => {
    Object.assign(state, { base: '2', mode: 'pow', m: 3, n: 4, done: false }, patch);
    render();
  };
  const html = (sel) => $(sel).innerHTML;
  const count = (sel) => board.querySelectorAll(sel).length;
  const rows = () => board.querySelectorAll('.ar-row');
  const firstRow = () => rows()[0].querySelectorAll('.ar-slot').length;

  for (const x of BASES) {
    const k = x.id;
    set({ base: k });
    check(`${k}：没排开是 4 叠，每叠 3 个`, count('.ar-pile') === 4 && count('.ar-chip') === 12 && count('.ar-chip.is-a') === 12 && html('#formula') === `(${pow(k, 3)})<sup>4</sup> <span class="is-q">= ?</span>`, html('#formula'));
    const kept = [...chips.values()];
    toggle();
    check(
      `${k}：排成 4 行 3 列，一共 12 个`,
      rows().length === 4 && firstRow() === 3 && count('.ar-chip') === 12 && html('#formula') === `(${pow(k, 3)})<sup>4</sup> = ${k}<sup>3×4</sup> = ${pow(k, 12)}` && $('.ar-total').textContent === `一共 4 × 3 = 12 个 ${k}`,
      html('#formula'),
    );
    check(`${k}：排开时挪的是原来那 12 块方片`, kept.length === 12 && kept.every((c) => [...chips.values()].includes(c) && c.isConnected));
    swap();
    check(`${k}：m、n 换位置，转成 3 行 4 列，还是 12 个`, state.m === 4 && state.n === 3 && rows().length === 3 && firstRow() === 4 && count('.ar-chip') === 12 && $('.ar-total').textContent === `一共 3 × 4 = 12 个 ${k}`, $('.ar-total').textContent);
    set({ base: k, m: 1, n: 5, done: true });
    check(`${k}：每叠 1 个时，底数的指数不写`, html('#formula') === `(${k})<sup>5</sup> = ${k}<sup>1×5</sup> = ${pow(k, 5)}`, html('#formula'));
    set({ base: k, mode: 'prod', n: 3 });
    check(`${k}：积的乘方是 3 个盒子，每个里一个 a 一个 b`, count('.ar-box') === 3 && count('.ar-chip.is-a') === 3 && count('.ar-chip.is-b') === 3 && html('#formula') === `(ab)<sup>3</sup> <span class="is-q">= ?</span>`, html('#formula'));
    toggle();
    check(`${k}：归队以后 a 一队、b 一队`, rows().length === 2 && firstRow() === 3 && count('.ar-chip.is-a') === 3 && count('.ar-chip.is-b') === 3 && html('#formula') === `(ab)<sup>3</sup> = a<sup>3</sup> · b<sup>3</sup>`, html('#formula'));
  }

  // 底数是数时，式子两头的数要对得上
  for (const x of BASES.filter((y) => y.value)) {
    for (const [m, n] of [[3, 4], [6, 6], [2, 3]]) {
      set({ base: x.id, m, n, done: true });
      check(`${x.id}：${n} 叠、每叠 ${m} 个，数对得上`, html('#real') === `用数检验：${numOf(m)} 的 ${n} 次方是 ${numOf(m * n)}，${x.id}<sup>${m * n}</sup> = ${numOf(m * n)}。`, html('#real'));
    }
  }
  set({ base: 'a', done: true });
  check('底数是字母时不写真实的数', html('#real') === '');
  set({ base: '10', m: 2, n: 3, done: true });
  check('例 3 第 (1) 题：(10 的 2 次幂) 的 3 次方是 10 的 6 次幂', html('#formula') === '(10<sup>2</sup>)<sup>3</sup> = 10<sup>2×3</sup> = 10<sup>6</sup>', html('#formula'));
  set({ base: '10', mode: 'prod', n: 3, done: true });
  check('积的乘方代入 2 和 3 检验', html('#real') === '代入 a=2、b=3 检验：(2×3)<sup>3</sup> = 6<sup>3</sup> = 216，2<sup>3</sup> × 3<sup>3</sup> = 8 × 27 = 216。', html('#real'));
  set({ base: '2', mode: 'prod', n: 3 });
  check('积的乘方里底数、m 和换位置都不出来', $('#baseField').hidden && $('#sliderM').hidden && $('#swap').hidden && $('#go span').textContent === '归队');
  toggle();
  check('归队以后按钮变成「回到一起」', state.done && $('#go span').textContent === '回到一起');
  // 真的点一下「幂的乘方」：回到没排开的样子，底数、m 和换位置都回来
  $('#modes button[data-mode="pow"]').click();
  check('回到幂的乘方，底数、m 和换位置都回来，没排开', state.mode === 'pow' && !state.done && !$('#baseField').hidden && !$('#sliderM').hidden && !$('#swap').hidden && $('#go span').textContent === '排成方阵');

  set({ base: '2', m: 6, n: 6, done: false });
  check('6 叠、每叠 6 个：排开以前是 6 叠 36 块', count('.ar-pile') === 6 && count('.ar-chip') === 36);
  toggle();
  check('6 叠排成 6 行 6 列', rows().length === 6 && firstRow() === 6 && count('.ar-chip') === 36);
  check('台面不横向溢出', board.scrollWidth <= board.clientWidth + 1, `${board.scrollWidth} / ${board.clientWidth}`);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  set({});
  return { checks };
});
