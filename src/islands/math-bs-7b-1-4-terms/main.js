// 逐项除：北师大版七年级下册 1.4「动手」里的小件。多项式除以单项式：多项式的每一项分别除以这个单项式，再把所得的商相加。
// 点上面的一项，它的商落到下面的格子里；每一项都除完，按「乘回去」逐项检验：商 × 除式 = 这一项。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时商不落动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (INSTANT || STILL) document.documentElement.classList.add('is-instant');
const M = '\u2212', TIMES = '×';
const CN = ['一', '二', '三', '四', '五'];
const CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- 题目 ----------
/** 一个单项式：c 是系数 [分子] 或 [分子, 分母]（带符号），l 是字母和指数 */
const T = (c, l) => ({ c: Array.isArray(c) ? c : [c], l });
const PS = [
  { terms: [T(9, [['x', 2], ['y', 1]]), T(-6, [['x', 1], ['y', 2]])], div: T(3, [['x', 1], ['y', 1]]) },
  { terms: [T(1, [['a', 2], ['b', 1]]), T(3, [['a', 1], ['b', 1]])], div: T(1, [['a', 1]]) },
  { terms: [T(1, [['x', 1], ['y', 3]]), T(-2, [['x', 1], ['y', 1]])], div: T(1, [['x', 1], ['y', 1]]) },
  { terms: [T(3, [['x', 2], ['y', 1]]), T(-1, [['x', 1], ['y', 2]]), T([1, 2], [['x', 1], ['y', 1]])], div: T([-1, 2], [['x', 1], ['y', 1]]), long: true },
  { terms: [T(6, [['c', 2], ['d', 1]]), T(-1, [['c', 3], ['d', 3]])], div: T(-2, [['c', 2], ['d', 1]]) },
];

const den = (c) => c[1] ?? 1; // 系数写成 [分子]（整数）或 [分子, 分母]
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const rat = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(Math.round(n), Math.round(d)) || 1;
  return [n / g, d / g];
};
const rdiv = (a, b) => rat(a[0] * den(b), den(a) * b[0]);
const isInt = (c) => den(c) === 1;
const isOne = (c) => c[0] === 1 && isInt(c);
const expOf = (m, ch) => (m.l.find((x) => x[0] === ch) || [, 0])[1];
/** 一项除以除式：系数相除，同一个字母的指数相减；指数减到 0 的字母不再写 */
const quo = (t, d) => ({ c: rdiv(t.c, d.c), l: t.l.map(([ch, e]) => [ch, e - expOf(d, ch)]).filter(([, e]) => e > 0) });
const abs = (m) => ({ c: [Math.abs(m.c[0]), den(m.c)], l: m.l });
const quotients = (k) => PS[k].terms.map((t) => quo(t, PS[k].div));

// ---------- 写式子 ----------
const frac = (n, d) => `<span class="ct-fr"><b>${n}</b><i>${d}</i></span>`;
/** 系数的写法：整数直接写，分数竖着写，负号写在最前面 */
const coefHtml = (c) => {
  const body = isInt(c) ? String(Math.abs(c[0])) : frac(Math.abs(c[0]), den(c));
  return c[0] < 0 ? M + body : body;
};
/** 单项式的写法：系数是 1 且后面有字母时不写，是 −1 时只写负号。整块不拆行。 */
const monoHtml = (m) => {
  let out = '';
  if (m.l.length === 0 || !isOne(abs(m).c)) out += coefHtml(m.c);
  else if (m.c[0] < 0) out += M;
  for (const [ch, e] of m.l) out += e === 1 ? ch : `${ch}<sup>${e}</sup>`;
  return `<span class="ct-nw">${out}</span>`;
};
/** 卡片上的写法：后面的项把加号也写出来，读起来就是商 */
const cardHtml = (m, i) => (i > 0 && m.c[0] > 0 ? '+' + monoHtml(m) : monoHtml(m));
/** 多项式的写法：第一项带符号，后面的项写成 + 或 − */
const polyHtml = (terms) =>
  terms.map((t, i) => (i === 0 ? monoHtml(t) : t.c[0] < 0 ? ` ${M} ${monoHtml(abs(t))}` : ` + ${monoHtml(t)}`)).join('');
/** 负的单项式加上括号，写在除法或乘法里不会看错符号 */
const parenHtml = (m) => (m.c[0] < 0 ? `(${monoHtml(m)})` : monoHtml(m));
const divHtml = (d) => (d.c[0] < 0 ? `(${monoHtml(d)})` : monoHtml(d));
/** 把商加起来：有负的商时写出去括号的过程 */
function sumLine(k) {
  const qs = quotients(k);
  return qs.some((q) => q.c[0] < 0) ? `${qs.map(parenHtml).join(' + ')} = ${polyHtml(qs)}` : polyHtml(qs);
}
/** 式子的写法：被除式、除式、商各是一整块，要换行只在 ÷ 和 = 前面断；长的题固定在等号前换行 */
function formulaHtml(k, done) {
  const p = PS[k];
  const head = `<span class="ct-nw">(${polyHtml(p.terms)})</span> ÷ <span class="ct-nw">${divHtml(p.div)}</span>`;
  const tail = `<span class="ct-qmark ct-nw">${done ? polyHtml(quotients(k)) : '?'}</span>`;
  return p.long ? `${head}<br>\n= ${tail}` : `${head} = ${tail}`;
}
const textOf = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  return d.textContent;
};

// ---------- 界面 ----------
const BW = 560;
const S = { k: 0, done: [], check: false, fin: PS.map(() => false), part: PS.map(() => false) };
const gridEl = $('#grid'), formulaEl = $('#formula'), checkEl = $('#check'), lineEl = $('#line');
const dotsEl = $('#dots'), checkBtn = $('#checkBtn'), stageEl = $('.ct-stage'), wrapEl = $('#wrap');
let E = null; // 这一道题的卡片和格子

/** 换一道题：卡片重摆。之前约完的题再回来还是做完的样子 */
function load(k) {
  S.k = k;
  S.check = false;
  const p = PS[k], n = p.terms.length;
  let h = '';
  p.terms.forEach((t, i) => {
    h += `<button type="button" class="ct-term" data-i="${i}" style="grid-area: 1 / ${i + 1}" aria-label="第 ${i + 1} 项 ${textOf(cardHtml(t, i))}">${cardHtml(t, i)}</button>`;
  });
  h += `<div class="ct-div" style="grid-area: 1 / ${n + 1}">÷<span class="ct-den">${monoHtml(p.div)}</span></div>`;
  p.terms.forEach((_, i) => {
    h += `<div class="ct-slot" data-s="${i}" style="grid-area: 2 / ${i + 1}"></div>`;
  });
  gridEl.innerHTML = h;
  E = { terms: [...gridEl.querySelectorAll('.ct-term')], slots: [...gridEl.querySelectorAll('.ct-slot')] };
  S.done = p.terms.map(() => false);
  checkEl.hidden = true;
  formulaEl.innerHTML = formulaHtml(k, false);
  if (S.fin[k]) {
    p.terms.forEach((_, i) => fill(i));
    finish();
  } else {
    lineEl.innerHTML = `点上面的一项，算出它除以 ${monoHtml(p.div)} 的商，落到下面的格子里。`;
  }
  renderDots();
  renderBtn();
}
/** 第 i 项的商落进格子 */
function fill(i) {
  S.done[i] = true;
  E.terms[i].classList.add('is-done');
  E.slots[i].classList.add('is-filled');
  E.slots[i].innerHTML = `<span class="ct-q${INSTANT || STILL ? '' : ' is-new'}">${cardHtml(quo(PS[S.k].terms[i], PS[S.k].div), i)}</span>`;
}
function finish() {
  const k = S.k, p = PS[k];
  S.fin[k] = true;
  formulaEl.innerHTML = formulaHtml(k, true);
  lineEl.innerHTML = `每一项都除完了，把商相加：${sumLine(k)}。按「乘回去」检验。`;
  renderDots();
  renderBtn();
}
function tap(i) {
  if (S.done[i]) return;
  S.part[S.k] = true;
  fill(i);
  const p = PS[S.k];
  if (S.done.every(Boolean)) return finish();
  const left = S.done.filter((d) => !d).length;
  lineEl.innerHTML = `第${CN[i]}项：${parenHtml(p.terms[i])} ÷ ${parenHtml(p.div)} = ${monoHtml(quo(p.terms[i], p.div))}。还有 ${left} 项没除。`;
  renderDots();
}
/** 乘回去：每一项的商乘除式，回到被除式里对应的项 */
function renderCheck() {
  checkEl.hidden = !S.check;
  checkBtn.setAttribute('aria-pressed', String(S.check));
  if (!S.check) return;
  const p = PS[S.k];
  checkEl.innerHTML =
    `<p class="ct-sum">每一项的商乘除式：</p>` +
    quotients(S.k).map((q, i) => `<p class="ct-ck">${CHECK}<span>${parenHtml(q)} ${TIMES} ${parenHtml(p.div)} = ${monoHtml(p.terms[i])}</span></p>`).join('') +
    `<p class="ct-sum">每一项都回到被除式里对应的项，说明除对了。</p>`;
}
function renderDots() {
  dotsEl.innerHTML = PS.map(
    (_, k) => `<button type="button" class="ct-dot${S.fin[k] ? ' is-ok' : S.part[k] ? ' is-part' : ''}${k === S.k ? ' is-cur' : ''}" aria-label="第 ${k + 1} 题"${k === S.k ? ' aria-current="true"' : ''}>${k + 1}</button>`
  ).join('');
}
function renderBtn() {
  checkBtn.disabled = !S.fin[S.k];
}

gridEl.addEventListener('click', (e) => {
  const t = e.target.closest('.ct-term');
  if (t) tap(Number(t.dataset.i));
});
dotsEl.addEventListener('click', (e) => {
  const b = e.target.closest('.ct-dot');
  if (b) load(Number(b.textContent) - 1);
});
checkBtn.addEventListener('click', () => {
  if (!S.fin[S.k]) return;
  S.check = !S.check;
  renderCheck();
});
$('#redo').addEventListener('click', () => {
  S.fin[S.k] = false;
  S.part[S.k] = false;
  load(S.k);
});
$('#next').addEventListener('click', () => load((S.k + 1) % PS.length));

// 画板比舞台宽的时候整体缩小
function fit() {
  const k = Math.max(0.4, Math.min(1, (stageEl.clientWidth - 32) / BW));
  wrapEl.style.setProperty('--ct-k', k.toFixed(4));
}
// 舞台窄的时候它自己的高度也跟着变，在观察者的回调里不能直接改，挪到下一帧再改，不然会报「ResizeObserver 循环」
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

// ?pv=1 是截图验收用的摆位：p 是第几题，step 是已经点了几项，fin=1 是整道题除完，check=1 是乘回去的那一块打开着
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, PS, quo, quotients, polyHtml, monoHtml, load, tap, fill, finish, fit, get E() { return E; } };
  if (Q.has('pv')) {
    const k = Math.max(0, Math.min(PS.length - 1, (Number(Q.get('p')) || 1) - 1));
    load(k);
    const n = PS[k].terms.length;
    if (Q.get('fin') === '1') PS[k].terms.forEach((_, i) => tap(i));
    else for (let i = 0; i < Math.min(n, Math.max(0, Number(Q.get('step')) || 0)); i++) tap(i);
    if (Q.get('check') === '1' && S.fin[k]) {
      S.check = true;
      renderCheck();
    }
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
    c.querySelectorAll('.ct-fr').forEach((f) => f.replaceWith(`(${f.querySelector('b').textContent}/${f.querySelector('i').textContent})`));
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const cards = () => E.slots.map((s) => (s.querySelector('.ct-q') ? norm(s) : ''));
  const lines = () => [...checkEl.querySelectorAll('.ct-ck > span')].map(norm);
  const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

  const FORMULA = ['(9x^2y − 6xy^2) ÷ 3xy = 3x − 2y', '(a^2b + 3ab) ÷ a = ab + 3b', '(xy^3 − 2xy) ÷ xy = y^2 − 2', '(3x^2y − xy^2 + (1/2)xy) ÷ (−(1/2)xy) = −6x + 2y − 1', '(6c^2d − c^3d^3) ÷ (−2c^2d) = −3 + (1/2)cd^2'];
  const CARDS = [['3x', '−2y'], ['ab', '+3b'], ['y^2', '−2'], ['−6x', '+2y', '−1'], ['−3', '+(1/2)cd^2']];
  const LINES = [['3x × 3xy = 9x^2y', '(−2y) × 3xy = −6xy^2'], ['ab × a = a^2b', '3b × a = 3ab'], ['y^2 × xy = xy^3', '(−2) × xy = −2xy'], ['(−6x) × (−(1/2)xy) = 3x^2y', '2y × (−(1/2)xy) = −xy^2', '(−1) × (−(1/2)xy) = (1/2)xy'], ['(−3) × (−2c^2d) = 6c^2d', '(1/2)cd^2 × (−2c^2d) = −c^3d^3']];
  const FINLINE = ['每一项都除完了，把商相加：3x + (−2y) = 3x − 2y。按「乘回去」检验。', '每一项都除完了，把商相加：ab + 3b。按「乘回去」检验。'];

  // ---------- 五道题，每道都按顺序点一遍，再乘回去 ----------
  S.fin = S.fin.map(() => false);
  S.part = S.part.map(() => false);
  PS.forEach((_, k) => {
    const n = PS[k].terms.length;
    load(k);
    check(`第 ${k + 1} 题：${n} 项卡片，${n} 个空格子，式子还没算完，乘回去还按不了`, E.terms.length === n && cards().every((c) => c === '') && norm(formulaEl).endsWith('= ?') && checkEl.hidden && checkBtn.disabled, `${norm(formulaEl)}`);
    PS[k].terms.forEach((__, i) => {
      click(E.terms[i]);
      check(`第 ${k + 1} 题：点了第 ${i + 1} 项，它的商落进第 ${i + 1} 个格子，是 ${CARDS[k][i]}`, cards()[i] === CARDS[k][i] && E.terms[i].classList.contains('is-done') && S.done.filter((d) => !d).length === n - i - 1, JSON.stringify(cards()));
    });
    check(`第 ${k + 1} 题：式子是 ${FORMULA[k]}`, norm(formulaEl) === FORMULA[k] && S.fin[k] && !checkBtn.disabled, norm(formulaEl));
    if (FINLINE[k]) check(`第 ${k + 1} 题：说的话里有把商相加`, norm(lineEl) === FINLINE[k], norm(lineEl));
    click(checkBtn);
    check(`第 ${k + 1} 题：乘回去，每一项都对得上`, !checkEl.hidden && checkBtn.getAttribute('aria-pressed') === 'true' && JSON.stringify(lines()) === JSON.stringify(LINES[k]) && checkEl.textContent.endsWith('每一项都回到被除式里对应的项，说明除对了。'), JSON.stringify(lines()));
    click(checkBtn);
    check(`第 ${k + 1} 题：再按一次乘回去，收起来`, checkEl.hidden && checkBtn.getAttribute('aria-pressed') === 'false');
  });

  // ---------- 顺序随便、重复点、说的话 ----------
  S.fin = S.fin.map(() => false);
  load(0);
  click(E.terms[1]);
  check('先点第二项：话说的是第二项，还剩 1 项没除，式子还没算完', norm(lineEl) === '第二项：(−6xy^2) ÷ 3xy = −2y。还有 1 项没除。' && norm(formulaEl).endsWith('= ?') && cards()[1] === '−2y' && checkBtn.disabled, lineEl.textContent);
  click(E.terms[1]);
  check('再点已经除过的项：没有反应', gridEl.querySelectorAll('.ct-q').length === 1 && !S.fin[0]);
  click(checkBtn);
  check('没除完按乘回去：按不了，那一块不出现', checkEl.hidden);
  click(E.terms[0]);
  check('再点第一项：除完了', S.fin[0] && norm(formulaEl) === FORMULA[0] && JSON.stringify(cards()) === JSON.stringify(['3x', '−2y']), norm(formulaEl));
  click(E.terms[0]);
  check('除完以后再点：没有反应', gridEl.querySelectorAll('.ct-q').length === 2);

  load(3);
  [2, 0, 1].forEach((i) => click(E.terms[i]));
  check('第 4 题倒着点：三个商还是各归各位', S.fin[3] && JSON.stringify(cards()) === JSON.stringify(CARDS[3]) && norm(formulaEl) === FORMULA[3], JSON.stringify(cards()));
  click(checkBtn);
  check('第 4 题乘回去：三项都对得上，带分数的也写得清楚', JSON.stringify(lines()) === JSON.stringify(LINES[3]), JSON.stringify(lines()));

  // ---------- 重做、下一题、题号、回到做完的题 ----------
  $('#redo').click();
  check('重做：回到没除的样子', !S.fin[3] && cards().every((c) => c === '') && checkEl.hidden && checkBtn.disabled && norm(formulaEl).endsWith('= ?'));
  [0, 1, 2].forEach((i) => click(E.terms[i]));
  check('重做以后再做一遍：还是那三个商', S.fin[3] && JSON.stringify(cards()) === JSON.stringify(CARDS[3]), JSON.stringify(cards()));
  $('#next').click();
  check('下一题：到第 5 题', S.k === 4 && dotsEl.querySelector('.is-cur').textContent === '5');
  click(E.terms[0]);
  click(E.terms[1]);
  check('第 5 题：除式是负的，两个商是 −3 和 +(1/2)cd²', S.fin[4] && JSON.stringify(cards()) === JSON.stringify(CARDS[4]), JSON.stringify(cards()));
  $('#next').click();
  check('最后一题再按下一题：回到第 1 题', S.k === 0);
  dotsEl.querySelectorAll('.ct-dot')[3].click();
  check('回到做完的第 4 题：还是做完的样子，乘回去按得了', S.k === 3 && JSON.stringify(cards()) === JSON.stringify(CARDS[3]) && !checkBtn.disabled && checkEl.hidden && dotsEl.querySelectorAll('.is-ok').length === 3, JSON.stringify(cards()));

  // ---------- 真实指针：按屏幕上的位置点得到卡片 ----------
  load(1);
  const hit = (el, sel) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest(sel);
  };
  check('项的卡片没有被别的东西盖住', E.terms.every((el) => hit(el, '.ct-term') === el));
  click(hit(E.terms[0], '.ct-term'));
  check('按位置点：第一项的商落下来了', cards()[0] === 'ab' && !S.fin[1]);

  // ---------- 卡片不重叠、都在画板里 ----------
  S.fin = S.fin.map(() => false);
  PS.forEach((_, k) => {
    load(k);
    PS[k].terms.forEach((__, i) => click(E.terms[i]));
    const br = board().getBoundingClientRect();
    const mid = br.top + (br.height / 2);
    const rects = [...gridEl.querySelectorAll('.ct-term, .ct-den, .ct-q')].map((el) => el.getBoundingClientRect());
    const row1 = rects.filter((r) => r.top < mid);
    const row2 = rects.filter((r) => r.top >= mid);
    const noOverlap = (rs) => rs.every((a, i) => rs.slice(i + 1).every((b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5));
    check(`第 ${k + 1} 题：上下两行的卡片不重叠，都在画板里`, noOverlap(row1) && noOverlap(row2) && rects.every((r) => r.left >= br.left - 1 && r.right <= br.right + 1 && r.top >= br.top - 1 && r.bottom <= br.bottom + 1), `${rects.length} 张`);
  });
  function board() {
    return $('.ct-board');
  }

  // ---------- 嵌进课页的宽度、点的时候高度不变 ----------
  const main = document.querySelector('main');
  const prevW = main.style.width;
  const fits = () => {
    fit();
    let ok = true;
    for (let k = 0; k < PS.length; k++) {
      load(k);
      PS[k].terms.forEach((__, i) => click(E.terms[i]));
      const br = board().getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      if (br.width > sr.width + 1) ok = false;
    }
    return ok && document.documentElement.scrollWidth <= window.innerWidth + 1;
  };
  if (window.innerWidth >= 720) {
    main.style.width = '720px';
    check('嵌进课页的宽度（720 像素）：五道题的卡片都在舞台里，页面不横向溢出', fits(), `${stageEl.clientWidth} ${wrapEl.style.getPropertyValue('--ct-k')}`);
    for (const k of [3, 0]) {
      load(k);
      const h0 = document.documentElement.getBoundingClientRect().height;
      PS[k].terms.forEach((__, i) => click(E.terms[i]));
      const h1 = document.documentElement.getBoundingClientRect().height;
      check(`第 ${k + 1} 题：一项一项除的时候，小件的高度不变`, Math.abs(h1 - h0) <= 1, `${h0} → ${h1}`);
    }
    main.style.width = prevW;
  }
  S.fin = S.fin.map(() => false);
  check(`现在的宽度（${window.innerWidth} 像素）：五道题的卡片都在舞台里，页面不横向溢出`, fits(), `${stageEl.clientWidth} ${wrapEl.style.getPropertyValue('--ct-k')}`);
  fit();
  load(0);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  check('一打开就有说明段', $('#desc').textContent.length > 20 && lineEl.textContent.length > 10, norm(lineEl));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  load(0);
  return { checks };
});
