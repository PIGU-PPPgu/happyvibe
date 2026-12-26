// 约一约：北师大版七年级下册 1.4「动手」里的小件。单项式除以单项式，看成约分：
// 被除式和除式都拆成卡片，系数一张、字母的每一次方一张。点除式的字母卡片，它飞上去和被除式里相同的一张配对约掉；
// 再点系数卡片，系数和系数相除。除式都约完了，被除式里剩下的卡片就是商。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时卡片不等动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (INSTANT || STILL) document.documentElement.classList.add('is-instant');
const M = '\u2212';
/** 卡片飞到位了再做的事：自测和减少动效时立即做 */
const afterMove = (fn) => (INSTANT || STILL ? fn() : setTimeout(fn, 400));
const R = (n) => Math.round(n * 100) / 100;

// ---------- 题目 ----------
// c 是系数 [分子, 分母]；l 是字母和指数，按顺序写
const PS = [
  { top: { c: [1], l: [['x', 5], ['y', 1]] }, bot: { c: [1], l: [['x', 2]] } },
  { top: { c: [8], l: [['m', 2], ['n', 2]] }, bot: { c: [2], l: [['m', 2], ['n', 1]] } },
  { top: { c: [10], l: [['a', 4], ['b', 3], ['c', 2]] }, bot: { c: [5], l: [['a', 3], ['b', 1], ['c', 1]] } },
  { top: { c: [1], l: [['a', 4], ['b', 2], ['c', 1]] }, bot: { c: [3], l: [['a', 2], ['b', 1]] } },
  { top: { c: [-12], l: [['a', 3], ['b', 2]] }, bot: { c: [4], l: [['a', 2], ['b', 1]] } },
  { top: { c: [1, 48], l: [['x', 3], ['y', 2]] }, bot: { c: [1, 16], l: [['x', 2], ['y', 1]] } },
];
// 换成数字时每个字母的值
const VAL = { x: 4, y: 3, m: 3, n: 2, a: 2, b: 3, c: 5 };

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const rat = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(Math.round(n), Math.round(d)) || 1;
  return [n / g, d / g];
};
/** 系数写成 [分子]（整数）或 [分子, 分母]；分母缺省是 1 */
const den = (c) => c[1] ?? 1;
const rdiv = (a, b) => rat(a[0] * den(b), den(a) * b[0]);
const isInt = (c) => den(c) === 1;
const isOne = (c) => c[0] === 1 && isInt(c);
const expOf = (m, ch) => (m.l.find((x) => x[0] === ch) || [, 0])[1];
const topTiles = (k) => PS[k].top.l.flatMap(([ch, e]) => Array(e).fill(ch));
const botTiles = (k) => PS[k].bot.l.flatMap(([ch, e]) => Array(e).fill(ch));
/** 商：系数相除，同一个字母的指数相减；只在被除式里含有的字母原样留下 */
const quotient = (k) => {
  const p = PS[k];
  return { c: rdiv(p.top.c, p.bot.c), l: p.top.l.map(([ch, e]) => [ch, e - expOf(p.bot, ch)]).filter(([, e]) => e > 0) };
};
/** 换成数字以后，这个单项式的值（算完是 [分子, 分母]） */
const value = (m) => {
  let v = m.c;
  for (const [ch, e] of m.l) v = rat(v[0] * VAL[ch] ** e, den(v));
  return rat(v[0], den(v));
};

// ---------- 写式子 ----------
const frac = (n, d) => `<span class="cc-fr"><b>${n}</b><i>${d}</i></span>`;
/** 系数的写法：整数直接写，分数竖着写，负号写在最前面 */
const coefHtml = (c) => {
  const body = isInt(c) ? String(Math.abs(c[0])) : frac(Math.abs(c[0]), den(c));
  return c[0] < 0 ? M + body : body;
};
/** 单项式的写法：系数是 1 且后面有字母时不写，是 −1 时只写负号。整块不拆行。 */
const monoHtml = (m) => {
  let out = '';
  if (m.l.length === 0 || !isOne([Math.abs(m.c[0]), den(m.c)])) out += coefHtml(m.c);
  else if (m.c[0] < 0) out += M;
  for (const [ch, e] of m.l) out += e === 1 ? ch : `${ch}<sup>${e}</sup>`;
  return `<span class="cc-nw">${out}</span>`;
};
/** 系数相除的那一行：除以分数时写出乘倒数 */
function coefLine(p) {
  const q = rdiv(p.top.c, p.bot.c);
  if (isInt(p.top.c) && isInt(p.bot.c)) return `${coefHtml(p.top.c)} ÷ ${coefHtml(p.bot.c)} = ${coefHtml(q)}`;
  return `${coefHtml(p.top.c)} ÷ ${coefHtml(p.bot.c)} = ${coefHtml(p.top.c)}×${coefHtml([den(p.bot.c), p.bot.c[0]])} = ${coefHtml(q)}`;
}

// ---------- 卡片的站位（画板自己的坐标，490×250） ----------
const BW = 490, TW = 38, TH = 42, GAP = 6, CW = 62, CGAP = 12;
const TOP_Y = 30, BOT_Y = 152, BAR_Y = 114, QM_Y = 41;
const rowW = (n, coef) => (coef ? CW + CGAP : 0) + (n ? n * (TW + GAP) - GAP : 0);
/** 一行卡片从哪儿开始：c 是系数卡片的左边，t(i) 是第 i 张字母卡片的左边 */
function rowPos(n, coef) {
  let x = (BW - rowW(n, coef)) / 2;
  const pos = {};
  if (coef) {
    pos.c = x;
    x += CW + CGAP;
  }
  pos.t = (i) => x + i * (TW + GAP);
  return pos;
}

// ---------- 界面上的几块 ----------
const S = { mode: 'letter', k: 0, coef: 0, top: [], bot: [], flyTo: {}, busy: false, fin: PS.map(() => false), part: PS.map(() => false) };
const boardEl = $('#board'), formulaEl = $('#formula'), realEl = $('#real'), lineEl = $('#line'), descEl = $('#desc');
const dotsEl = $('#dots'), modeEl = $('#mode'), stageEl = $('.cc-stage'), wrapEl = $('#wrap');
let E = null; // 这一道题的卡片

/** 换一道题：卡片重摆 */
function load(k) {
  S.k = k;
  S.coef = 0;
  S.busy = false;
  S.flyTo = {};
  S.top = topTiles(k).map(() => 0);
  S.bot = botTiles(k).map(() => 0);
  let h = '<span class="cc-bar"></span><span class="cc-qmark">商</span>';
  h += '<span class="cc-coef" id="tc"></span><button type="button" class="cc-coef is-den" id="bc"></button>';
  h += topTiles(k).map((c, j) => `<span class="cc-tile" data-j="${j}"></span>`).join('');
  h += botTiles(k).map((c, i) => `<button type="button" class="cc-tile is-den" data-i="${i}"></button>`).join('');
  boardEl.innerHTML = h;
  E = {
    bar: boardEl.querySelector('.cc-bar'),
    qm: boardEl.querySelector('.cc-qmark'),
    tc: boardEl.querySelector('#tc'),
    bc: boardEl.querySelector('#bc'),
    t: [...boardEl.querySelectorAll('.cc-tile:not(.is-den)')],
    b: [...boardEl.querySelectorAll('.cc-tile.is-den')],
  };
  sync();
  renderText();
  renderDots();
  renderMode();
  lineEl.innerHTML = lineNow();
}

/** 按现在的状态摆卡片：约掉的变淡，飞着的在上面，约完以后剩下的卡片排成商 */
function sync() {
  const k = S.k, p = PS[k], T = topTiles(k), B = botTiles(k), fin = S.fin[k], num = S.mode === 'number';
  const pt = rowPos(T.length, true), pb = rowPos(B.length, true);
  const kept = T.map((_, j) => j).filter((j) => !S.top[j]);
  const q = quotient(k), showCoef = !(isOne(q.c) && kept.length > 0);
  const pq = rowPos(kept.length, showCoef);
  const put = (el, x, y) => {
    el.style.left = `${R(x)}px`;
    el.style.top = `${y}px`;
  };
  // 分数线：盖住上下两行
  const left = Math.min(pt.c, pb.c);
  const right = Math.max(pt.t(T.length - 1) + TW, pb.t(B.length - 1) + TW);
  put(E.bar, left, BAR_Y);
  E.bar.style.width = `${R(right - left)}px`;
  // 「商」的字样，在商的第一张卡片左边
  put(E.qm, (showCoef ? pq.c : pq.t(0)) - 36, QM_Y);
  E.qm.classList.toggle('is-on', fin);
  // 被除式的系数：除完以后写商的系数；约完以后系数是 1 的不再写
  E.tc.innerHTML = coefHtml(S.coef === 1 || fin ? q.c : p.top.c);
  if (fin) {
    put(E.tc, showCoef ? pq.c : pt.c, TOP_Y);
    E.tc.className = 'cc-coef' + (showCoef ? ' is-q' : ' is-out');
  } else {
    put(E.tc, pt.c, TOP_Y);
    E.tc.className = 'cc-coef';
  }
  // 除式的系数
  E.bc.innerHTML = coefHtml(p.bot.c);
  E.bc.setAttribute('aria-label', `除式的系数 ${plainNum(coefHtml(p.bot.c))}`);
  if (S.coef === 'fly') {
    put(E.bc, pt.c, TOP_Y);
    E.bc.classList.add('is-fly');
  } else {
    put(E.bc, pb.c, BOT_Y);
    E.bc.classList.remove('is-fly');
  }
  E.bc.classList.toggle('is-out', S.coef === 1);
  // 被除式的字母卡片
  let ki = 0;
  E.t.forEach((el, j) => {
    el.textContent = num ? VAL[T[j]] : T[j];
    if (fin) {
      if (S.top[j]) {
        // 约掉的收走，不让虚线卡片从商的后面露出来
        put(el, pt.t(j), TOP_Y);
        el.className = 'cc-tile is-gone';
      } else {
        put(el, pq.t(ki++), TOP_Y);
        el.className = 'cc-tile is-q';
      }
    } else {
      put(el, pt.t(j), TOP_Y);
      el.className = 'cc-tile' + (S.top[j] ? ' is-out' : '');
    }
  });
  // 除式的字母卡片
  E.b.forEach((el, i) => {
    el.innerHTML = num ? VAL[B[i]] : B[i];
    el.setAttribute('aria-label', `除式的卡片 ${num ? VAL[B[i]] : B[i]}`);
    if (S.bot[i] === 'fly') {
      put(el, pt.t(S.flyTo[i]), TOP_Y);
      el.className = 'cc-tile is-den is-fly';
    } else {
      put(el, pb.t(i), BOT_Y);
      el.className = 'cc-tile is-den' + (S.bot[i] === 1 ? ' is-out' : '');
    }
  });
}
const plainNum = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  const f = d.querySelector('.cc-fr');
  if (f) return `${f.querySelector('b').textContent}/${f.querySelector('i').textContent}`;
  return d.textContent;
};

// ---------- 下面和右边的字 ----------
function renderText() {
  const k = S.k, p = PS[k], fin = S.fin[k], num = S.mode === 'number';
  const q = quotient(k);
  if (num) {
    formulaEl.innerHTML = `${coefHtml(value(p.top))} ÷ ${coefHtml(value(p.bot))} = <span class="cc-q">${fin ? coefHtml(value(q)) : '?'}</span>`;
  } else {
    formulaEl.innerHTML = `${monoHtml(p.top)} ÷ ${monoHtml(p.bot)} = <span class="cc-q">${fin ? monoHtml(q) : '?'}</span>`;
  }
  if (fin && num) {
    const names = p.top.l.map(([ch]) => `${ch} = ${VAL[ch]}`).join('，');
    const [a, b, c] = [value(p.top), value(p.bot), value(q)];
    realEl.innerHTML = `取 ${names}。被除式是 ${coefHtml(a)}，除式是 ${coefHtml(b)}，<span class="cc-nw">${coefHtml(a)} ÷ ${coefHtml(b)} = ${coefHtml(c)}</span>；剩下的卡片相乘也是 ${coefHtml(c)}。对上了。`;
  } else {
    realEl.innerHTML = '';
  }
}
/** 此刻该说的话 */
function lineNow() {
  const k = S.k, p = PS[k], num = S.mode === 'number';
  if (S.fin[k]) return finLine();
  const pairs = S.bot.filter((s) => s === 1).length;
  const left = S.bot.length - pairs;
  if (pairs === 0 && S.coef !== 1) {
    return num
      ? '点下面的数字卡片，它飞上去和上面相同的一张配对约掉；再点系数卡片，算系数相除。'
      : '点除式的字母卡片，它飞上去和被除式里相同的一张配对约掉；再点系数卡片，算系数相除。';
  }
  if (pairs === 0) return `系数相除：${coefLine(p)}。`;
  return `已经约掉 ${pairs} 对，还有 ${left} 对没约。${S.coef === 1 ? '' : '系数还没除。'}`;
}
function finLine() {
  const k = S.k, q = quotient(k), num = S.mode === 'number', p = PS[k];
  let out = num
    ? `除式都约完了。剩下的数相乘是商：${coefHtml(value(q))}。`
    : `除式都约完了。剩下的卡片是商：${monoHtml(q)}。`;
  // 只在被除式里有的字母：有的题一道也没有，有的题有好几个
  const only = q.l.filter(([ch]) => expOf(p.bot, ch) === 0).map(([ch]) => (num ? String(VAL[ch]) : ch));
  if (only.length) {
    out += num
      ? `${only.join('、')} 只在上面的卡片里有，没有被约掉，一起乘进商里。`
      : `${only.join('、')} 只在被除式里有，没有被约掉，连同指数一起写进商里。`;
  }
  return out;
}
const setLine = (h) => (lineEl.innerHTML = h);
function renderDots() {
  dotsEl.innerHTML = PS.map(
    (_, k) => `<button type="button" class="cc-dot${S.fin[k] ? ' is-ok' : S.part[k] ? ' is-part' : ''}${k === S.k ? ' is-cur' : ''}" aria-label="第 ${k + 1} 题"${k === S.k ? ' aria-current="true"' : ''}>${k + 1}</button>`
  ).join('');
}
function renderMode() {
  const main = document.querySelector('main');
  main.classList.toggle('is-number', S.mode === 'number');
  modeEl.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)));
  descEl.textContent =
    S.mode === 'number'
      ? '每个字母换成一个数。点下面的数字卡片，它飞上去和上面相同的一张配对约掉；再点系数卡片。除式都约完了，剩下的卡片相乘就是商。'
      : '被除式和除式都拆成卡片，系数一张，字母的每一次方一张。点除式的字母卡片，它飞上去和被除式里相同的一张配对约掉；再点系数卡片。除式都约完了，剩下的卡片就是商。';
}

// ---------- 点卡片 ----------
function tapDen(i) {
  if (S.busy || S.fin[S.k] || S.bot[i] === 1) return;
  const T = topTiles(S.k), B = botTiles(S.k);
  let j = -1;
  for (let a = T.length - 1; a >= 0; a--) if (T[a] === B[i] && !S.top[a]) { j = a; break; }
  if (j < 0) return; // 这套题里走不到：除式的字母在被除式里都有
  S.part[S.k] = true;
  if (INSTANT || STILL) {
    S.top[j] = 1;
    S.bot[i] = 1;
    sync();
    afterPair(B[i]);
    return;
  }
  S.busy = true;
  S.bot[i] = 'fly';
  S.flyTo[i] = j;
  sync();
  afterMove(() => {
    S.top[j] = 1;
    S.bot[i] = 1;
    S.busy = false;
    sync();
    afterPair(B[i]);
  });
}
function afterPair(L) {
  const T = topTiles(S.k), B = botTiles(S.k), num = S.mode === 'number';
  const rt = T.filter((c, j) => c === L && !S.top[j]).length;
  const rb = B.filter((c, i) => c === L && S.bot[i] !== 1).length;
  const et = expOf(PS[S.k].top, L), eb = expOf(PS[S.k].bot, L);
  const name = num ? VAL[L] : L;
  if (rb === 0) {
    setLine(et === eb ? `${name} 全约完了：被除式和除式里 ${name} 的个数一样多，商里不再写 ${name}。` : `${name} 约完了：被除式 ${et} 个，除式 ${eb} 个，剩下 ${rt} 个，${et}−${eb} = ${rt}。`);
  } else {
    setLine(`约掉一对 ${name}。被除式还剩 ${rt} 个，除式还剩 ${rb} 个。`);
  }
  finish();
}
function tapCoef() {
  if (S.busy || S.fin[S.k] || S.coef === 1) return;
  S.part[S.k] = true;
  if (INSTANT || STILL) {
    S.coef = 1;
    sync();
    setLine(`系数相除：${coefLine(PS[S.k])}。`);
    finish();
    return;
  }
  S.busy = true;
  S.coef = 'fly';
  sync();
  afterMove(() => {
    S.coef = 1;
    S.busy = false;
    sync();
    setLine(`系数相除：${coefLine(PS[S.k])}。`);
    finish();
  });
}
/** 除式的卡片都约掉了，这道题就约完了 */
function finish() {
  const k = S.k;
  if (S.fin[k] || S.coef !== 1 || S.bot.some((s) => s !== 1)) return;
  S.fin[k] = true;
  sync();
  renderText();
  renderDots();
  setLine(finLine());
}

boardEl.addEventListener('click', (e) => {
  const den = e.target.closest('.cc-tile.is-den');
  if (den) return tapDen(Number(den.dataset.i));
  if (e.target.closest('#bc')) tapCoef();
});
dotsEl.addEventListener('click', (e) => {
  const b = e.target.closest('.cc-dot');
  if (b) load(Number(b.textContent) - 1);
});
modeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === S.mode) return;
  S.mode = btn.dataset.mode;
  sync();
  renderText();
  renderMode();
  setLine(lineNow());
});
$('#redo').addEventListener('click', () => {
  S.fin[S.k] = false;
  load(S.k);
});
$('#next').addEventListener('click', () => load((S.k + 1) % PS.length));

// 画板比舞台宽的时候整体缩小
function fit() {
  const k = Math.max(0.4, Math.min(1, (stageEl.clientWidth - 32) / BW));
  wrapEl.style.setProperty('--cc-k', k.toFixed(4));
}
// 舞台窄的时候它自己的高度也跟着变，所以在观察者的回调里不能直接改，挪到下一帧再改，不然会报「ResizeObserver 循环」
let fitQueued = false;
const fitLater = () => {
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(() => {
    fitQueued = false;
    fit();
  });
};
new ResizeObserver(fitLater).observe(stageEl);
fit();

watchTheme(() => {});
applyTheme(readTheme());
load(0);

// ?pv=1 是截图验收用的摆位：mode=letter 或 number，p 是第几题，step 是已经约掉几对，coef=1 是系数已经除过，fin=1 是整道题约完
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, PS, VAL, quotient, value, coefHtml, monoHtml, load, sync, tapDen, tapCoef, finish, fit, rowPos, topTiles, botTiles, get E() { return E; } };
  if (Q.has('pv')) {
    S.mode = Q.get('mode') === 'number' ? 'number' : 'letter';
    const k = Math.max(0, Math.min(PS.length - 1, (Number(Q.get('p')) || 1) - 1));
    load(k);
    const step = Math.max(0, Number(Q.get('step')) || 0);
    for (let i = 0; i < step && i < E.b.length; i++) tapDen(i);
    if (Q.get('coef') === '1') tapCoef();
    if (Q.get('fin') === '1') {
      for (let i = 0; i < E.b.length; i++) tapDen(i);
      tapCoef();
    }
    renderMode();
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  /** 把式子读成一行字：上标读成 ^，分数读成 (分子/分母) */
  const norm = (el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('sup').forEach((s) => s.replaceWith(`^${s.textContent}`));
    c.querySelectorAll('.cc-fr').forEach((f) => f.replaceWith(`(${f.querySelector('b').textContent}/${f.querySelector('i').textContent})`));
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const coefText = (el) => {
    const f = el.querySelector('.cc-fr');
    return f ? `${f.querySelector('b').textContent}/${f.querySelector('i').textContent}`.replace(/^\-/, M) : el.textContent;
  };
  const qCards = () => ({
    c: E.tc.classList.contains('is-q') ? coefText(E.tc) : '',
    t: [...boardEl.querySelectorAll('.cc-tile.is-q')].map((el) => el.textContent).join(''),
  });
  /** 把一段式子的写法读成页面上的字（分数读成上下两个数挨着） */
  const textOf = (h) => {
    const d = document.createElement('div');
    d.innerHTML = h;
    return d.textContent;
  };
  const outs = () => [...E.b, E.bc].filter((el) => el.classList.contains('is-out')).length;
  const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

  // ---------- 六道题，每道都把除式的卡片点一遍 ----------
  const WANT = [
    { c: '', t: 'xxxy' },
    { c: '4', t: 'n' },
    { c: '2', t: 'abbc' },
    { c: '1/3', t: 'aabc' },
    { c: `${M}3`, t: 'ab' },
    { c: '1/3', t: 'xy' },
  ];
  const FORMULA = ['x^5y ÷ x^2 = x^3y', '8m^2n^2 ÷ 2m^2n = 4n', '10a^4b^3c^2 ÷ 5a^3bc = 2ab^2c', 'a^4b^2c ÷ 3a^2b = (1/3)a^2bc', `${M}12a^3b^2 ÷ 4a^2b = ${M}3ab`, '(1/48)x^3y^2 ÷ (1/16)x^2y = (1/3)xy'];
  const NUMS = ['3072 ÷ 16 = 192', '288 ÷ 36 = 8', '108000 ÷ 600 = 180', '720 ÷ 36 = 20', `${M}864 ÷ 48 = ${M}18`, '12 ÷ 3 = 4'];
  S.mode = 'letter';
  PS.forEach((_, k) => {
    S.fin = S.fin.map(() => false);
    load(k);
    const n = botTiles(k).length;
    check(`第 ${k + 1} 题：被除式 ${topTiles(k).length} 张字母卡片，除式 ${n} 张，都还没约`, E.t.length === topTiles(k).length && E.b.length === n && outs() === 0 && !S.fin[k] && norm(formulaEl).endsWith('= ?') && E.qm.classList.contains('is-on') === false, `${E.t.length} ${E.b.length} ${norm(formulaEl)}`);
    E.b.forEach((el) => click(el));
    check(`第 ${k + 1} 题：字母都约完，系数没除，还不算约完`, outs() === n && !S.fin[k] && E.tc.classList.contains('is-q') === false, `${outs()} / ${n}`);
    click(E.bc);
    const got = qCards();
    check(`第 ${k + 1} 题：约完，商是系数 ${WANT[k].c || '不写'} 加卡片 ${WANT[k].t}`, S.fin[k] && outs() === n + 1 && got.c === WANT[k].c && got.t === WANT[k].t, `${JSON.stringify(got)} | outs ${outs()}/${n + 1}`);
    check(`第 ${k + 1} 题：式子是 ${FORMULA[k]}`, norm(formulaEl) === FORMULA[k] && E.qm.classList.contains('is-on'), norm(formulaEl));
    const qt = textOf(monoHtml(quotient(k)));
    check(`第 ${k + 1} 题：说的话里有商`, lineEl.textContent.includes(qt), lineEl.textContent);
  });

  // ---------- 换成数字 ----------
  S.mode = 'number';
  S.fin = S.fin.map(() => false); // 约完的题再进来是约完的样子，这一轮要从头约
  const REAL = ['3072 ÷ 16 = 192', '288 ÷ 36 = 8', '108000 ÷ 600 = 180', '720 ÷ 36 = 20', `${M}864 ÷ 48 = ${M}18`, '12 ÷ 3 = 4'];
  PS.forEach((_, k) => {
    load(k);
    check(`第 ${k + 1} 题换成数字：卡片上是数，式子还没算完`, E.t.slice(0, 2).map((el) => el.textContent).join('') === String(VAL[topTiles(k)[0]]).repeat(2) && norm(formulaEl).endsWith('= ?'), `${E.t.map((el) => el.textContent).join('')} | ${norm(formulaEl)}`);
    E.b.forEach((el) => click(el));
    click(E.bc);
    check(`第 ${k + 1} 题换成数字：${NUMS[k]}`, S.fin[k] && norm(formulaEl) === NUMS[k], norm(formulaEl));
    check(`第 ${k + 1} 题换成数字：用数检验的那一行说得对`, realEl.textContent.includes(REAL[k]) && realEl.textContent.endsWith('对上了。'), realEl.textContent);
  });
  S.mode = 'letter';

  // ---------- 顺序、重复点、重新约、下一题 ----------
  S.fin = S.fin.map(() => false);
  load(2);
  click(E.bc);
  check('先点系数：被除式的系数卡片变成商的系数，除式的系数变淡', coefText(E.tc) === '2' && E.bc.classList.contains('is-out') && !S.fin[2] && lineEl.textContent.startsWith('系数相除：10 ÷ 5 = 2。'), `${coefText(E.tc)} | ${lineEl.textContent}`);
  click(E.bc);
  check('再点已经约掉的系数：没有反应', coefText(E.tc) === '2' && !S.fin[2]);
  click(E.b[0]);
  check('再点一张 a：约掉一对 a，被除式 4 个 a 剩下 3 个，除式 3 个 a 剩下 2 个', E.b[0].classList.contains('is-out') && lineEl.textContent === '约掉一对 a。被除式还剩 3 个，除式还剩 2 个。' && norm(formulaEl).endsWith('= ?'), lineEl.textContent);
  click(E.b[0]);
  check('再点已经约掉的卡片：没有反应', E.t.filter((el) => el.classList.contains('is-out')).length === 1);
  click(E.b[1]);
  click(E.b[2]);
  check('a 约完：4−3 = 1，说的话里写着', lineEl.textContent === 'a 约完了：被除式 4 个，除式 3 个，剩下 1 个，4−3 = 1。' && norm(formulaEl).endsWith('= ?'), lineEl.textContent);
  check('没约完的时候，商的字样不出现', !E.qm.classList.contains('is-on') && boardEl.querySelectorAll('.is-q').length === 0);
  $('#next').click();
  check('下一题：到第 4 题', S.k === 3 && dotsEl.querySelector('.is-cur').textContent === '4');
  $('#next').click();
  $('#next').click();
  $('#next').click();
  check('最后一题再按下一题：回到第 1 题', S.k === 0);
  dotsEl.querySelectorAll('.cc-dot')[4].click();
  check('点题号：到第 5 题', S.k === 4);
  E.b.forEach((el) => click(el));
  click(E.bc);
  check('第 5 题：系数是负的，商的系数是 −3', S.fin[4] && qCards().c === `${M}3` && qCards().t === 'ab' && dotsEl.querySelectorAll('.is-ok').length === 1 && dotsEl.querySelector('.is-ok').textContent === '5');
  $('#redo').click();
  check('重新约：这道题回到没约的样子，题号的记录也清了', !S.fin[4] && outs() === 0 && dotsEl.querySelectorAll('.is-ok').length === 0 && norm(formulaEl).endsWith('= ?'));
  dotsEl.querySelectorAll('.cc-dot')[3].click();
  E.b.forEach((el) => click(el));
  click(E.bc);
  check('第 4 题：c 只在被除式里有，约完以后说的话点明了', lineEl.textContent === `除式都约完了。剩下的卡片是商：${textOf(monoHtml(quotient(3)))}。c 只在被除式里有，没有被约掉，连同指数一起写进商里。` && boardEl.querySelectorAll('.is-gone').length === 3, lineEl.textContent);

  // ---------- 真实指针：按屏幕上的位置点得到卡片 ----------
  load(0);
  /** 按屏幕上的位置找能点的东西：卡片里面还有字，要认到卡片本身 */
  const hit = (el, sel) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(sel);
  };
  check('除式的卡片没有被别的东西盖住', hit(E.b[0], '.cc-tile') === E.b[0] && hit(E.b[1], '.cc-tile') === E.b[1] && hit(E.bc, '#bc') === E.bc, `${hit(E.b[0], '.cc-tile')?.className} ${hit(E.bc, '#bc')?.id}`);
  click(hit(E.b[0], '.cc-tile'));
  click(hit(E.bc, '#bc'));
  check('按位置点：约掉一对，系数除了', E.b[0].classList.contains('is-out') && E.bc.classList.contains('is-out') && !S.fin[0]);

  // ---------- 商的卡片挨着排，不重叠 ----------
  load(2);
  E.b.forEach((el) => click(el));
  click(E.bc);
  const qs = [...boardEl.querySelectorAll('.is-q')].map((el) => el.getBoundingClientRect());
  const scale = boardEl.getBoundingClientRect().width / BW;
  const gaps = qs.slice(1).map((b, i) => (b.left - qs[i].right) / scale);
  check('约完以后商的卡片排成一行：系数卡片后面空 12，字母卡片之间空 6', qs.length === 5 && Math.abs(gaps[0] - 12) < 0.5 && gaps.slice(1).every((g) => Math.abs(g - 6) < 0.5), `${qs.length} ${gaps.map((g) => g.toFixed(1)).join(',')}`);
  const all = [...boardEl.querySelectorAll('.cc-tile, .cc-coef')].map((el) => el.getBoundingClientRect());
  const fr = boardEl.getBoundingClientRect();
  check('所有卡片都在画板里', all.every((r) => r.left >= fr.left - 1 && r.right <= fr.right + 1 && r.top >= fr.top - 1 && r.bottom <= fr.bottom + 1), `${Math.min(...all.map((r) => r.left - fr.left))} ${Math.max(...all.map((r) => r.right - fr.right))}`);

  // ---------- 嵌进课页的宽度（宽屏课页里 iframe 约 720 像素）；手机宽的那一轮按它自己的宽度测 ----------
  const main = document.querySelector('main');
  const prevW = main.style.width;
  const fits = () => {
    fit();
    let ok = true;
    for (let k = 0; k < PS.length; k++) {
      load(k);
      E.b.forEach((el) => click(el));
      click(E.bc);
      const br = boardEl.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      const cards = [...boardEl.querySelectorAll('.cc-tile, .cc-coef')].map((el) => el.getBoundingClientRect());
      if (cards.some((r) => r.left < sr.left - 1 || r.right > sr.right + 1) || br.width > sr.width + 1) ok = false;
    }
    return ok && document.documentElement.scrollWidth <= window.innerWidth + 1;
  };
  if (window.innerWidth >= 720) {
    main.style.width = '720px';
    check('嵌进课页的宽度（720 像素）：六道题的卡片都在舞台里，页面不横向溢出', fits(), `${stageEl.clientWidth} ${wrapEl.style.getPropertyValue('--cc-k')}`);
    main.style.width = prevW;
  }
  check(`现在的宽度（${window.innerWidth} 像素）：六道题的卡片都在舞台里，页面不横向溢出`, fits(), `${stageEl.clientWidth} ${wrapEl.style.getPropertyValue('--cc-k')}`);

  // ---------- 学生点卡片的时候小件的高度不变；一打开就有说明 ----------
  S.mode = 'letter';
  load(0);
  check('一打开就有说明段', descEl.textContent.length > 20 && !document.querySelector('main').classList.contains('is-number') && modeEl.querySelector('[data-mode="letter"]').getAttribute('aria-pressed') === 'true', descEl.textContent);
  const steady = (mode) => {
    S.mode = mode;
    load(5);
    const h0 = document.documentElement.getBoundingClientRect().height;
    E.b.forEach((el) => click(el));
    click(E.bc);
    const h1 = document.documentElement.getBoundingClientRect().height;
    S.mode = 'letter';
    return [Math.round(h0), Math.round(h1)];
  };
  if (window.innerWidth >= 720) {
    main.style.width = '720px';
    for (const mode of ['letter', 'number']) {
      const [h0, h1] = steady(mode);
      check(`${mode === 'letter' ? '字母' : '数字'}模式：约完一道题，小件的高度不变`, Math.abs(h1 - h0) <= 1, `${h0} → ${h1}`);
    }
    main.style.width = prevW;
  }
  fit();
  load(0);

  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  load(0);
  return { checks };
});
