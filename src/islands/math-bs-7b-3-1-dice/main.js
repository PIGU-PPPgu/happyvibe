// 掷一掷：北师大版七年级下册第三章第 1 节「动手」里的小件。掷骰子的游戏里，已经掷出的点数和叫起点；
// 选一个起点再掷一次，看得分增加了还是变成了 0。掷过一次，六个面亮出来：让得分变成 0 的面涂红，其余涂绿。
// 每个起点都多掷几次，两种结果各出现多少次记在表里，和六个面涂色的个数比一比。
// 骰子和课文线稿用同一份画法（src/islands/_shared/chance.js）。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不做动画，掷完直接出结果
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
const rs = (s) => s.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);

/** 游戏的规矩：点数和不超过 LIMIT 时可以继续掷，超过就得 0 分 */
const LIMIT = 10;
const STARTS = [4, 5, 6, 7, 8, 9, 10];
/** 点数和是 s 时再掷一次，让得分变成 0 的点数 */
const bustOf = (s) => [1, 2, 3, 4, 5, 6].filter((f) => s + f > LIMIT);
/** 按六个面说的结论 */
function verdict(s) {
  const b = bustOf(s).length, a = 6 - b;
  return b === 0 ? '再掷一次得分一定增加' : a === 0 ? '再掷一次得分一定变成 0' : a > b ? '再掷一次，得分增加的可能性大' : b > a ? '再掷一次，变成 0 的可能性大' : '再掷一次，两种可能性一样大';
}
const shortVerdict = (s) => {
  const b = bustOf(s).length, a = 6 - b;
  return b === 0 ? '一定增加' : a === 0 ? '一定变成 0' : a > b ? '增加的可能性大' : b > a ? '变成 0 的可能性大' : '一样大';
};

// ---------- 图 ----------
const wrap = ({ svg, box }, pad = 3) => `<svg viewBox="${box[0] - pad} ${box[1] - pad} ${box[2] - box[0] + 2 * pad} ${box[3] - box[1] + 2 * pad}" aria-hidden="true">${svg}</svg>`;
/** 再掷一次的六个面：让得分变成 0 的涂色 */
const facesSvg = (s) => wrap(chanceSvg('dice', { faces: '1,2,3,4,5,6', mark: bustOf(s).join(',') }));
/** 还没掷过：六个空面，各写一个问号 */
const hiddenSvg = () => `<svg viewBox="-3 -3 ${5 * 43 + 34 + 6} 40" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 43}" y="0" width="34" height="34" rx="6" class="sq"/><text x="${i * 43 + 17}" y="${17 + 5.5}" class="st">?</text>`).join('')}</svg>`;
/** 掷出的那一个面 */
const dieSvg = (f) => wrap(chanceSvg('dice', { faces: String(f) }));

// ---------- 界面上的几块 ----------
const startsEl = $('#starts'), sumEl = $('#sum'), dieEl = $('#die'), nowEl = $('#now'), whyEl = $('#why');
const facesBox = $('#facesbox'), facesEl = $('#faces'), facesnEl = $('#facesn'), rowsEl = $('#rows'), noteEl = $('#note');
const rollBtn = $('#roll'), manyBtn = $('#many'), clearBtn = $('#clear');

// ---------- 状态 ----------
const S = { start: 5, counts: Object.fromEntries(STARTS.map((s) => [s, { inc: 0, bust: 0 }])), seen: new Set(), last: null };
const faces = []; // 每一次掷出的点数（自测用）
let rolling = false;
/** 随机数：自测时换成定死的 */
let rand = Math.random;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const total = () => STARTS.reduce((n, s) => n + S.counts[s].inc + S.counts[s].bust, 0);

function selectStart(s) {
  if (!STARTS.includes(s) || rolling) return;
  S.start = s;
  S.last = null;
  render();
}
/** 掷一次并记账。f 是掷出的点数 */
function settle(f) {
  const s = S.start, bust = s + f > LIMIT;
  S.counts[s][bust ? 'bust' : 'inc'] += 1;
  S.seen.add(s);
  S.last = { f, bust };
  faces.push(f);
  return { f, bust, sum: s + f };
}
const saidSingle = (r) => {
  const s = S.start;
  return {
    now: `掷出 ${r.f}：点数和变成 ${r.sum}${r.bust ? `，超过 ${LIMIT}，得分变成 0` : `，得分 ${r.sum}`}。`,
    why: `∵ ${s} + ${r.f} = ${r.sum}，${r.bust ? `超过 ${LIMIT}，∴ 得分变成 0` : `不超过 ${LIMIT}，∴ 得分增加，变成 ${r.sum} 分`}。`,
  };
};
function setBusy(on) {
  rolling = on;
  for (const b of [rollBtn, manyBtn, clearBtn]) b.disabled = on;
  for (const b of startsEl.querySelectorAll('button')) b.disabled = on;
}
/** 掷一次：先闪几下再停 */
function roll() {
  if (rolling) return;
  setBusy(true);
  const done = () => {
    const r = settle(1 + Math.floor(rand() * 6));
    const said = saidSingle(r);
    nowEl.innerHTML = said.now;
    whyEl.innerHTML = rs(said.why);
    setBusy(false);
    render();
  };
  if (INSTANT || reduceMotion) return done();
  let n = 0;
  const flick = () => {
    dieEl.innerHTML = dieSvg(1 + Math.floor(Math.random() * 6));
    if (++n < 8) setTimeout(flick, 65);
    else setTimeout(done, 120);
  };
  flick();
}
/** 从现在的起点连掷 n 次 */
function rollMany(n) {
  if (rolling) return;
  setBusy(true);
  const s = S.start, before = { ...S.counts[s] };
  let left = n;
  const one = () => {
    settle(1 + Math.floor(rand() * 6));
    if (--left > 0) {
      if (!INSTANT && !reduceMotion) dieEl.innerHTML = dieSvg(S.last.f);
      return INSTANT || reduceMotion ? one() : setTimeout(one, 120);
    }
    const inc = S.counts[s].inc - before.inc, bust = S.counts[s].bust - before.bust;
    nowEl.textContent = `从起点 ${s} 掷了 ${n} 次：得分增加 ${inc} 次，变成 0 ${bust} 次。`;
    whyEl.textContent = verdict(s) + '。';
    setBusy(false);
    render();
  };
  one();
}
function clearAll() {
  if (rolling) return;
  for (const s of STARTS) S.counts[s] = { inc: 0, bust: 0 };
  S.seen.clear();
  S.last = null;
  faces.length = 0;
  render();
}
function render() {
  const s = S.start, seen = S.seen.has(s), bust = bustOf(s);
  startsEl.innerHTML = STARTS.map((k) => `<button type="button" class="pg-button pg-button--outline dz-start${k === s ? ' is-now' : ''}" data-start="${k}" aria-pressed="${k === s}">${k}</button>`).join('');
  for (const b of startsEl.querySelectorAll('button')) b.disabled = rolling;
  sumEl.textContent = String(s);
  dieEl.innerHTML = S.last ? dieSvg(S.last.f) : `<svg viewBox="0 0 40 40" aria-hidden="true"></svg>`;
  facesEl.innerHTML = seen ? facesSvg(s) : hiddenSvg();
  facesBox.classList.toggle('is-hidden', !seen);
  facesnEl.innerHTML = seen
    ? `让得分变成 0 的有 ${bust.length} 个面${bust.length ? `（${bust.join('、')}）` : ''}，得分增加的有 ${6 - bust.length} 个面。${verdict(s)}。`
    : '掷过一次，六个面会亮出来：让得分变成 0 的面涂红，其余涂绿。';
  rowsEl.innerHTML = STARTS.map(
    (k) =>
      `<tr class="${k === s ? 'is-now' : ''}"><td>${k}</td><td class="${S.counts[k].inc ? '' : 'is-zero'}">${S.counts[k].inc}</td><td class="${S.counts[k].bust ? '' : 'is-zero'}">${S.counts[k].bust}</td><td>${S.counts[k].inc + S.counts[k].bust ? shortVerdict(k) : ''}</td></tr>`,
  ).join('');
  noteEl.textContent =
    total() === 0
      ? '先选一个起点，按「再掷一次」。'
      : '记一记：每个起点多掷几次，两种结果各出现多少次，再和六个面里涂红、涂绿的个数比一比。';
}

// ---------- 事件 ----------
startsEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-start]');
  if (b) selectStart(Number(b.dataset.start));
});
rollBtn.addEventListener('click', roll);
manyBtn.addEventListener('click', () => rollMany(20));
clearBtn.addEventListener('click', clearAll);

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
render();

// 留一个口给自测和截图摆位：定死随机数、直接掷、读状态
const api = { roll, rollMany, clearAll, selectStart, bustOf, verdict, setRand: (r) => (rand = r), busy: () => rolling, state: () => ({ start: S.start, counts: JSON.parse(JSON.stringify(S.counts)), seen: [...S.seen], last: S.last, faces: [...faces], now: nowEl.textContent, why: whyEl.textContent, facesn: facesnEl.textContent, total: total() }) };
if (Q.has('pv') || INSTANT) {
  window.__dice = api;
  if (Q.has('pv')) {
    // ?pv=1&s=9&n=40：定死的随机数从起点 s 掷 n 次，截图用
    let seed = 13;
    rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    selectStart(Math.max(4, Math.min(10, Number(Q.get('s')) || 5)));
    rollMany(Math.max(1, Math.min(200, Number(Q.get('n')) || 1)));
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const seeded = (s0) => {
    let s = s0;
    return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  };
  const st = () => api.state();
  /** 从六个面的图里读回每个面涂没涂色 */
  const marks = () => [...facesEl.querySelectorAll('rect')].map((r, i) => ({ face: i + 1, on: r.classList.contains('sm') }));
  const count = (html, re) => (html.match(re) || []).length;

  // ---------- 规矩 ----------
  check('规矩：起点 4 到 10 时让得分变成 0 的面依次是 0、1、2、3、4、5、6 个', STARTS.map((s) => api.bustOf(s).length).join() === '0,1,2,3,4,5,6' && api.bustOf(7).join() === '4,5,6' && api.bustOf(9).join() === '2,3,4,5,6' && api.bustOf(10).join() === '1,2,3,4,5,6');
  check('按六个面说的结论：4 一定增加，10 一定变成 0，5、6 增加的可能性大，8、9 变成 0 的可能性大，7 一样大', api.verdict(4).includes('一定增加') && api.verdict(10).includes('一定变成 0') && api.verdict(5).includes('增加的可能性大') && api.verdict(6).includes('增加的可能性大') && api.verdict(7).includes('一样大') && api.verdict(8).includes('变成 0 的可能性大') && api.verdict(9).includes('变成 0 的可能性大'), [4, 5, 6, 7, 8, 9, 10].map((s) => api.verdict(s)).join(' | '));

  // ---------- 开局 ----------
  check('开局：起点是 5，七个起点按钮是 4 到 10，六个面还没亮出来（写着问号），表上七行都是 0', st().start === 5 && [...startsEl.querySelectorAll('button')].map((b) => b.textContent).join() === '4,5,6,7,8,9,10' && facesEl.querySelectorAll('text').length === 6 && facesEl.textContent.trim() === '??????' && !st().seen.length && rowsEl.querySelectorAll('tr').length === 7 && Object.values(st().counts).every((c) => c.inc === 0 && c.bust === 0) && sumEl.textContent === '5' && nowEl.textContent === '再掷一次，会掷出几点？', facesEl.textContent);

  // ---------- 掷一次 ----------
  rand = seeded(4);
  rollBtn.click();
  let a = st();
  const f0 = a.last.f, s0 = a.start, bust0 = s0 + f0 > LIMIT;
  check('按「再掷一次」：掷出 1 到 6 里的一个点数，这个起点的两种结果里恰有一种多了 1 次，多的是按点数和算的那种', f0 >= 1 && f0 <= 6 && a.counts[s0].inc + a.counts[s0].bust === 1 && (bust0 ? a.counts[s0].bust === 1 : a.counts[s0].inc === 1) && a.last.bust === bust0, JSON.stringify(a.last));
  check('说的话：点数和变成几、得分是几或者变成 0；理由写成「∵ 加法，∴ 结论」', a.now === `掷出 ${f0}：点数和变成 ${s0 + f0}${bust0 ? '，超过 10，得分变成 0' : `，得分 ${s0 + f0}`}。` && a.why === `∵ ${s0} + ${f0} = ${s0 + f0}，${bust0 ? '超过 10，∴ 得分变成 0' : `不超过 10，∴ 得分增加，变成 ${s0 + f0} 分`}。` && whyEl.querySelector('.rs') && whyEl.querySelectorAll('.rs').length === 2, `${a.now} / ${a.why}`);
  check('掷过一次，六个面亮出来：起点 5 时只有 6 涂色；话里说 1 个面变成 0、5 个面增加', marks().filter((m) => m.on).map((m) => m.face).join() === '6' && marks().length === 6 && !facesBox.classList.contains('is-hidden') && a.facesn === '让得分变成 0 的有 1 个面（6），得分增加的有 5 个面。再掷一次，得分增加的可能性大。' && dieEl.querySelectorAll('circle').length === f0, a.facesn);
  check('骰子面上画的点数就是掷出的点数', dieEl.querySelectorAll('circle').length === f0);

  // ---------- 掷的时候按不动 ----------
  setBusy(true);
  const before = st().total;
  rollBtn.click();
  manyBtn.click();
  clearBtn.click();
  api.selectStart(9);
  check('掷的时候按钮按不动、起点换不了，记录不变', st().total === before && st().start === 5 && rollBtn.disabled && startsEl.querySelector('button').disabled);
  setBusy(false);

  // ---------- 每个起点掷 120 次 ----------
  clearBtn.click();
  check('按「清空记录」：七行回到 0，六个面收回去', Object.values(st().counts).every((c) => !c.inc && !c.bust) && !st().seen.length && facesEl.textContent.trim() === '??????');
  rand = seeded(2024);
  const bad = [];
  for (const s of STARTS) {
    api.selectStart(s);
    api.rollMany(120); // 掷过一次六个面才亮出来
    const on = marks().filter((m) => m.on).map((m) => m.face).join();
    if (on !== api.bustOf(s).join()) bad.push(`起点 ${s} 涂色的面是 ${on || '无'}，应该是 ${api.bustOf(s).join() || '无'}`);
    const c = st().counts[s];
    if (c.inc + c.bust !== 120) bad.push(`起点 ${s} 的两种结果加起来不是 120`);
    if (s === 4 && c.bust !== 0) bad.push('起点 4 竟然有变成 0 的');
    if (s === 10 && c.inc !== 0) bad.push('起点 10 竟然有得分增加的');
    if ((s === 5 || s === 9) && (!c.inc || !c.bust)) bad.push(`起点 ${s} 掷 120 次只有一种结果`);
    const row = rowsEl.querySelectorAll('tr')[STARTS.indexOf(s)];
    if (row.children[1].textContent !== String(c.inc) || row.children[2].textContent !== String(c.bust) || row.children[3].textContent !== shortVerdict(s)) bad.push(`起点 ${s} 表上写的和记录对不上`);
  }
  check('七个起点各掷 120 次：涂色的面正是让得分变成 0 的点数；两种结果加起来都是 120；起点 4 从不变成 0，起点 10 从不增加，5 和 9 两种结果都出现过；表上写的和记录对得上', !bad.length, bad.join('；'));
  const c5 = st().counts[5];
  check('记出来的次数和面数的比例差不多：起点 5 变成 0 的占二十分之一到三分之一之间（期望六分之一）', c5.bust >= 6 && c5.bust <= 40, `${c5.bust} / 120`);
  rand = seeded(31);
  for (let i = 0; i < 60; i++) rollBtn.click(); // 一按一按的掷法也要查：点数同样只能在 1 到 6 之间
  const t = st();
  check('掷出的点数都在 1 到 6 之间，而且六种点数都出现过', t.faces.length === 900 && t.faces.every((f) => Number.isInteger(f) && f >= 1 && f <= 6) && new Set(t.faces).size === 6, `${t.faces.length} ${[...new Set(t.faces)].join()}`);
  check('每一行都写上了结论，当前起点的行高亮', [...rowsEl.querySelectorAll('tr')].every((r) => r.children[3].textContent === shortVerdict(Number(r.children[0].textContent))) && rowsEl.querySelector('tr.is-now').children[0].textContent === '10' && t.total === 900 && st().now.startsWith('掷出 '), st().now);

  // ---------- 换起点 ----------
  api.selectStart(7);
  check('换到起点 7：点数和显示 7，六个面重新涂（4、5、6 涂色），话里说两种可能性一样大', sumEl.textContent === '7' && marks().filter((m) => m.on).map((m) => m.face).join() === '4,5,6' && st().facesn === '让得分变成 0 的有 3 个面（4、5、6），得分增加的有 3 个面。再掷一次，两种可能性一样大。' && startsEl.querySelector('[data-start="7"]').classList.contains('is-now'), st().facesn);

  // ---------- 版面 ----------
  const liveButtons = () => [...document.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  const fitAll = (width) => {
    // 窗口本身比要模拟的宽度窄（手机宽）时模拟不了，那一遍不量
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, dz = $('#dz');
    const prev = [root.style.width, root.style.fontSize];
    if (width) {
      // 嵌在课页里时窗口就是 iframe：宽是课页栏的宽，根字号按它算下来是 15 像素
      Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    }
    const bad = [];
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const r = dz.getBoundingClientRect();
    for (const el of [...document.querySelectorAll('.dz-table, .dz-btns, .dz-stage, .dz-faces svg, .dz-now, .dz-note, #starts')]) {
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${(el.className.baseVal ?? el.className) || el.id} 伸出小件`);
    }
    for (const b of liveButtons()) {
      if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
      const rg = document.createRange();
      rg.selectNodeContents(b);
      const cs = getComputedStyle(b);
      if (rg.getBoundingClientRect().width > b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    }
    [root.style.width, root.style.fontSize] = prev;
    return bad;
  };
  // 版面要在最长的一句话和表上都有数的时候量
  rand = seeded(77);
  for (const s of STARTS) {
    api.selectStart(s);
    api.rollMany(3);
  }
  api.selectStart(9);
  rollBtn.click();
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下，起点按钮、骰子、六个面、表和几行字都在小件里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  check('按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  check('七个起点按钮都不小于 44 像素宽', Math.min(...[...startsEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().width)) >= 44, String(Math.min(...[...startsEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().width))));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  rand = Math.random;
  api.selectStart(5);
  clearAll();
  return { checks };
});
