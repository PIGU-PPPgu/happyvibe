// 抽奖转盘：北师大版七年级下册第三章第 1 节「动手」里的小件。照教材图 3-1 画的十二格转盘，转一次或连转十次，每次停在哪里记在表里。
// 每一次转都是随机事件：转之前说不准停在哪里；转得多了，格子多的颜色出现的次数多，可下一次仍然说不准。
// 转盘和课文线稿用同一份画法（src/islands/_shared/chance.js）。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不做动画，转完直接停到结果上
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;

/** 教材图 3-1：从 12 点方向顺时针每一格的颜色，- 是没涂色 */
const SEQ = ['黄', '-', '绿', '-', '绿', '-', '绿', '-', '绿', '红', '黄', '-'];
const N = SEQ.length;
const STEP = 360 / N;
/** 每种地方：名字、格数、能得的购物券 */
const PLACES = [
  { key: '红', name: '红色区域', cells: 1, coupon: 100 },
  { key: '黄', name: '黄色区域', cells: 2, coupon: 50 },
  { key: '绿', name: '绿色区域', cells: 4, coupon: 20 },
  { key: '-', name: '没涂色的格子', cells: 5, coupon: 0 },
];
const placeOf = (k) => PLACES.find((p) => p.key === SEQ[k]);

// ---------- 转盘 ----------
const wheelEl = $('#wheel'), rotorBox = $('#rotor');
const nowEl = $('#now'), getEl = $('#get'), rowsEl = $('#rows'), sumEl = $('#sum'), noteEl = $('#note');
const oneBtn = $('#one'), tenBtn = $('#ten'), clearBtn = $('#clear');
{
  // 色块和名字一起转，外圈、中心点和指针不转
  const { svg } = chanceSvg('wheel', { n: N, order: SEQ.join(',') });
  const cut = svg.indexOf('<circle cx="0" cy="0" r="70" class="sw-rim"/>');
  wheelEl.innerHTML = `<svg viewBox="-76 -76 152 152" role="img" aria-label="十二格的转盘：红色 1 格、黄色 2 格、绿色 4 格，5 格没涂色，指针在上方"><g id="rotor">${svg.slice(0, cut)}</g>${svg.slice(cut)}<polygon points="-4,5 4,5 0,-60" class="sw-ptr"/></svg>`;
}
const rotor = $('#rotor');

// ---------- 状态 ----------
/** 每种地方转到的次数 */
const T = Object.fromEntries(PLACES.map((p) => [p.key, 0]));
const landings = []; // 每一次停在哪一格（自测、截图摆位用）
let theta = 0; // 转盘转过的角度（度，顺时针）
let spinning = false;
/** 随机数：自测时换成定死的 */
let rand = Math.random;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 指针下方的那一格：转盘顺时针转了 θ 以后，原来在 −θ 处的格子跑到了指针下 */
const sectorAt = (deg) => Math.floor((((360 - (deg % 360)) % 360) + 360) % 360 / STEP);
/** 要让第 k 格停到指针下，转盘最后停的角度（再转整圈也一样） */
const degFor = (k) => (360 - STEP * k - STEP / 2) % 360;
const setTheta = (deg) => {
  theta = ((deg % 360) + 360) % 360;
  rotor.setAttribute('transform', `rotate(${theta})`);
};
/** 转一次：转 over 圈再多转一点，停在匀速的任意角度上 */
function spinOnce(ms, over, done) {
  const from = theta, to = over * 360 + rand() * 360;
  if (INSTANT || reduceMotion || ms <= 0) {
    setTheta(from + to);
    return done();
  }
  wheelEl.classList.add('is-spinning');
  const t0 = performance.now();
  const frame = () => {
    // 时间只认 performance.now()：requestAnimationFrame 回调带的时间戳和它不是同一个钟
    const p = Math.min(1, (performance.now() - t0) / ms);
    const e = 1 - Math.pow(1 - p, 3);
    setTheta(from + to * e);
    if (p < 1) requestAnimationFrame(frame);
    else {
      wheelEl.classList.remove('is-spinning');
      done();
    }
  };
  requestAnimationFrame(frame);
}
function land(seqNo) {
  const k = sectorAt(theta), p = placeOf(k);
  T[p.key] += 1;
  landings.push(k);
  sfx('tick');
  return { k, p, seqNo };
}
function setBusy(on) {
  spinning = on;
  for (const b of [oneBtn, tenBtn, clearBtn]) b.disabled = on;
}
/** 转 count 次，一次停稳了再转下一次 */
function spin(count) {
  if (spinning) return;
  setBusy(true);
  const total0 = landings.length;
  const batch = [];
  const one = (left) => {
    spinOnce(count > 1 ? 420 : 2200, count > 1 ? 2 : 5, () => {
      const r = land(landings.length);
      batch.push(r.p.key);
      if (count > 1 && left > 1) return one(left - 1);
      finish(count, batch, total0);
    });
  };
  one(count);
}
function finish(count, batch, total0) {
  setBusy(false);
  const total = landings.length;
  if (count === 1) {
    const p = placeOf(landings[total - 1]);
    nowEl.textContent = `第 ${total} 次：停在${p.name}。`;
    getEl.textContent = p.coupon ? `得到 ${p.coupon} 元购物券` : '没有购物券';
  } else {
    const parts = PLACES.map((p) => `${p.key === '-' ? '没涂色' : p.key} ${batch.filter((k) => k === p.key).length} 次`).join('、');
    const got = batch.reduce((s, k) => s + PLACES.find((p) => p.key === k).coupon, 0);
    nowEl.textContent = `第 ${total0 + 1} 到 ${total} 次：${parts}。`;
    getEl.textContent = `这 ${count} 次一共得到 ${got} 元购物券`;
    sfx('round');
  }
  render();
}
function clearAll() {
  if (spinning) return;
  for (const p of PLACES) T[p.key] = 0;
  landings.length = 0;
  nowEl.textContent = '还没有转。指针会停在哪里？';
  getEl.textContent = '';
  render();
}
function render() {
  const total = landings.length;
  const most = Math.max(...PLACES.map((p) => T[p.key]));
  const hot = total >= 10 && most > 0 ? PLACES.filter((p) => T[p.key] === most) : [];
  rowsEl.innerHTML = PLACES.map(
    (p) => `<tr><td><i class="sp-chip sw-${{ 红: 'r', 黄: 'y', 绿: 'g', '-': 'n' }[p.key]}"></i>${p.name}</td><td>${p.cells}</td><td class="${hot.includes(p) ? 'is-hot' : ''}">${T[p.key]}</td><td>${p.coupon ? `${p.coupon} 元` : '没有'}</td></tr>`,
  ).join('');
  const got = PLACES.reduce((s, p) => s + T[p.key] * p.coupon, 0);
  sumEl.textContent = total
    ? `一共转了 ${total} 次：红 ${T['红']} 次、黄 ${T['黄']} 次、绿 ${T['绿']} 次、没涂色 ${T['-']} 次，得到 ${got} 元购物券。`
    : '还没有转过。';
  noteEl.textContent =
    total === 0
      ? '转之前想一想：下一次一定停在绿色区域吗？'
      : total < 10
        ? '下一次停在哪里，转之前说不准：每一次转都是随机事件。'
        : hot.length === 1
          ? `转了 ${total} 次，停在${hot[0].name}的次数最多。格子多的颜色出现的次数多，可下一次停在哪里，仍然说不准。`
          : `转了 ${total} 次，停在${hot.map((p) => p.name).join('和')}的次数并列最多。转得再多，下一次停在哪里仍然说不准。`;
}

// ---------- 事件 ----------
for (const b of [oneBtn, tenBtn, clearBtn]) b.addEventListener('click', audioStart);
oneBtn.addEventListener('click', () => spin(1));
tenBtn.addEventListener('click', () => spin(10));
clearBtn.addEventListener('click', clearAll);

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
function sfx(name) {
  if (!ac || ac.state !== 'running') return;
  const beep = (freq, at, dur, type = 'sine', gain = 0.1) => {
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  };
  if (name === 'tick') beep(520, 0, 0.06, 'square', 0.03);
  else if (name === 'round') [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.11, 0.24));
}

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
setTheta(0);
render();

// 留一个口给自测和截图摆位：定死随机数、直接转、读状态
const api = { spin, clearAll, sectorAt, degFor, setTheta, setRand: (r) => (rand = r), busy: () => spinning, state: () => ({ T: { ...T }, landings: [...landings], theta, now: nowEl.textContent, get: getEl.textContent, sum: sumEl.textContent, note: noteEl.textContent }) };
if (Q.has('pv') || INSTANT) {
  window.__spin = api;
  if (Q.has('pv')) {
    // ?pv=1&n=23：定死的随机数转 n 次，截图用
    let seed = 7;
    rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    spin(Math.max(1, Math.min(200, Number(Q.get('n')) || 1)));
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  /** 一个能复现的随机数 */
  const seeded = (s0) => {
    let s = s0;
    return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  };
  const count = (html, re) => (html.match(re) || []).length;
  const cells = () => [...rowsEl.querySelectorAll('td:nth-child(3)')].map((td) => Number(td.textContent));

  // ---------- 转盘和表 ----------
  const svg = wheelEl.querySelector('svg');
  const parts = count(svg.innerHTML, /class="sw sw-r"/g) + count(svg.innerHTML, /class="sw sw-y"/g) + count(svg.innerHTML, /class="sw sw-g"/g) + count(svg.innerHTML, /class="sw sw-n"/g);
  check('转盘照图 3-1 画：十二格，红 1 格、黄 2 格、绿 4 格、没涂色 5 格；指针在上方，色块和名字一起转，外圈和指针不转', parts === 12 && count(svg.innerHTML, /class="sw sw-r"/g) === 1 && count(svg.innerHTML, /class="sw sw-y"/g) === 2 && count(svg.innerHTML, /class="sw sw-g"/g) === 4 && count(svg.innerHTML, /class="sw sw-n"/g) === 5 && rotor.querySelectorAll('polygon.sw').length === 12 && rotor.querySelectorAll('text.sw-t').length === 7 && !rotor.querySelector('.sw-ptr') && svg.querySelector('.sw-ptr') && rotor.getAttribute('transform') === 'rotate(0)', `${parts}`);
  check('表的四行：格数 1、2、4、5，加起来是 12；购物券 100 元、50 元、20 元、没有', [...rowsEl.querySelectorAll('td:nth-child(2)')].map((td) => td.textContent).join() === '1,2,4,5' && [...rowsEl.querySelectorAll('td:nth-child(4)')].map((td) => td.textContent).join() === '100 元,50 元,20 元,没有');
  check('转的角度和停的格子对得上：要让第 k 格停到指针下，转 degFor(k) 以后 sectorAt 就是 k；再多转整圈也一样', [...SEQ.keys()].every((k) => api.sectorAt(api.degFor(k)) === k && api.sectorAt(api.degFor(k) + 720) === k && api.sectorAt(api.degFor(k) + 360 * 3) === k) && api.sectorAt(15) === 11 && api.sectorAt(0) === 0 && api.sectorAt(45) === 10);

  // ---------- 开局 ----------
  check('开局：四行都是 0 次，还没有转，按钮都能按', cells().join() === '0,0,0,0' && nowEl.textContent === '还没有转。指针会停在哪里？' && sumEl.textContent === '还没有转过。' && noteEl.textContent.startsWith('转之前想一想') && !oneBtn.disabled && !tenBtn.disabled && !clearBtn.disabled, nowEl.textContent);

  // ---------- 转一次 ----------
  rand = seeded(11);
  oneBtn.click();
  let st = api.state();
  const k0 = st.landings[0], p0 = placeOf(k0);
  check('按「转一次」：转盘转到一个角度，四行里恰好那一行多了 1 次，说的是第 1 次停在哪种地方', st.landings.length === 1 && cells().reduce((a, b) => a + b, 0) === 1 && cells()[PLACES.indexOf(p0)] === 1 && api.sectorAt(st.theta) === k0 && nowEl.textContent === `第 1 次：停在${p0.name}。` && rotor.getAttribute('transform') === `rotate(${st.theta})` && !api.busy() && !oneBtn.disabled, `${nowEl.textContent} θ=${st.theta.toFixed(1)}`);
  check('购物券那一行说的是这一下的结果', st.get === (p0.coupon ? `得到 ${p0.coupon} 元购物券` : '没有购物券'), st.get);
  check('转过一次：记录里说一共转了 1 次，提示说每一次转都是随机事件', st.sum.startsWith('一共转了 1 次') && st.note.startsWith('下一次停在哪里，转之前说不准'), st.sum);

  // ---------- 转的时候按不动 ----------
  setBusy(true);
  oneBtn.click();
  tenBtn.click();
  clearBtn.click();
  check('转的时候三个按钮都按不动，次数不变', api.state().landings.length === 1 && oneBtn.disabled && tenBtn.disabled && clearBtn.disabled);
  setBusy(false);

  // ---------- 连转十次 ----------
  rand = seeded(5);
  tenBtn.click();
  st = api.state();
  const ten = st.landings.slice(1);
  const got = ten.reduce((s, k) => s + placeOf(k).coupon, 0);
  check('按「连转十次」：记录多了十条，每一条都是十二格里的一格，四行的次数加起来是 11', ten.length === 10 && st.landings.length === 11 && ten.every((k) => k >= 0 && k < 12) && cells().reduce((a, b) => a + b, 0) === 11, `${ten.join(',')} ${cells().join()}`);
  check('连转十次说的话：第 2 到 11 次，各种地方各几次，这十次一共得的购物券算对了', st.now.startsWith('第 2 到 11 次：') && st.now.endsWith('次。') && st.get === `这 10 次一共得到 ${got} 元购物券` && PLACES.every((p) => st.now.includes(`${p.key === '-' ? '没涂色' : p.key} ${ten.filter((k) => placeOf(k) === p).length} 次`)), `${st.now} / ${st.get}`);
  const tally = PLACES.map((p) => st.landings.filter((k) => placeOf(k) === p).length);
  const gotAll = PLACES.reduce((s, p, i) => s + tally[i] * p.coupon, 0);
  check('一共那一行：各种地方的次数和四行对得上，购物券的总数是 100 × 红 + 50 × 黄 + 20 × 绿', tally.join() === cells().join() && st.sum === `一共转了 11 次：红 ${tally[0]} 次、黄 ${tally[1]} 次、绿 ${tally[2]} 次、没涂色 ${tally[3]} 次，得到 ${gotAll} 元购物券。`, st.sum);

  // ---------- 十二格都停得到 ----------
  clearBtn.click();
  check('按「清空记录」：四行回到 0，话回到开局', cells().join() === '0,0,0,0' && api.state().landings.length === 0 && nowEl.textContent.startsWith('还没有转') && sumEl.textContent === '还没有转过。');
  // 随机数定死成让转盘依次停在第 0 到 11 格的正中：spinOnce 的终点是「现在的角度 + 整圈 + rand × 360」，
  // 要让终点落在 wants[i] 上，rand 就取 (wants[i] − 现在的角度) ÷ 360 的小数部分
  const wants = [...SEQ.keys()].map((k) => api.degFor(k));
  let wi = 0;
  const aimed = () => {
    const need = ((wants[wi++ % 12] - theta) % 360 + 360) % 360;
    return need / 360;
  };
  rand = aimed;
  for (let i = 0; i < 12; i++) oneBtn.click();
  st = api.state();
  check('十二格都停得到：让转盘依次停在每一格的正中，四行是 1、2、4、5 次', st.landings.join() === '0,1,2,3,4,5,6,7,8,9,10,11' && cells().join() === '1,2,4,5', `${st.landings.join()} ${cells().join()}`);
  check('转满十次以后，记录里说停在哪种地方的次数最多，表里那一行标出来', st.note.startsWith('转了 12 次，停在没涂色的格子的次数最多') && rowsEl.querySelectorAll('td.is-hot').length === 1 && rowsEl.querySelector('tr:nth-child(4) td.is-hot'), st.note);

  // ---------- 并列最多 ----------
  clearBtn.click();
  rand = seeded(21);
  for (let i = 0; i < 5; i++) oneBtn.click();
  check('没到十次不说「次数最多」', api.state().landings.length === 5 && api.state().note.startsWith('下一次停在哪里'));
  clearBtn.click();
  rand = seeded(3);
  for (let i = 0; i < 60; i++) oneBtn.click();
  st = api.state();
  const c60 = cells(), most60 = Math.max(...c60), hotN = c60.filter((n) => n === most60).length;
  check('转六十次：四行加起来 60；并列最多时说「并列最多」，不并列时说「次数最多」', c60.reduce((a, b) => a + b, 0) === 60 && (hotN > 1 ? st.note.includes('并列最多') : !st.note.includes('并列最多')) && rowsEl.querySelectorAll('td.is-hot').length === hotN, `${c60.join()} ${st.note}`);

  // ---------- 版面 ----------
  const fitAll = (width) => {
    // 窗口本身比要模拟的宽度窄（手机宽）时模拟不了，那一遍不量
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, sp = $('#sp');
    const prev = [root.style.width, sp.style.width, sp.style.margin, root.style.fontSize];
    if (width) {
      // 嵌在课页里时窗口就是 iframe：宽是课页栏的宽，根字号按它算下来是 15 像素
      Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    }
    const bad = [];
    // 模拟嵌入时把 html 定窄了，html 自己的 scrollWidth 还是窗口宽：内容有没有伸出去看 body 的；窗口本身溢不溢出看 html 的
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const r = $('#sp').getBoundingClientRect();
    for (const el of [...document.querySelectorAll('.sp-table, .sp-btns, .sp-wheel svg, .sp-now, .sp-sum, .sp-note')]) {
      const b = el.getBoundingClientRect();
      if (b.left < r.left - 1 || b.right > r.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of liveButtons()) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    [root.style.width, sp.style.width, sp.style.margin, root.style.fontSize] = prev;
    return bad;
  };
  const liveButtons = () => [...document.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下，转盘、按钮、表和几行字都在小件里，字没伸出按钮', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  check('三个按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  rand = Math.random;
  clearAll();
  return { checks };
});
