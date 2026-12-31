// 估一估：北师大版七年级下册第三章第 2 节「动手」里的小件。四组真实的试验数据画成折线，学生拖「估计的概率」那条线放到折线平稳的地方，
// 再对一对。先只看前几组估一次、再看全部估一次，体会次数少时频率上下摆动、次数多了才稳定在一个常数附近。
// 折线图和课文线稿用同一份画法（src/islands/_shared/chance.js）；坐标也照它：横轴 40 到 318、纵轴 14 到 190。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';
import { chanceSvg } from '../_shared/chance.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv');

const L = 40, Rr = 318, T = 14, B = 190;
const Y = (v) => B - v * (B - T);
const num = (v) => String(Math.round(v * 100) / 100);
/** 写成 0.6、0.605 这样的数 */
const dec = (x, d = 3) => (Math.round((x + Number.EPSILON) * 10 ** d) / 10 ** d).toFixed(d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); // 先四舍五入再写，0.575 不会写成 0.57

/** 四组试验的数据（和课文里的一样）。ref 是稳定下来的常数；tick 是横轴上写数的刻度（次数不均匀的那两组只写一部分） */
const DATA = [
  { name: '抛瓶盖', what: '盖口向上', ns: [40, 80, 120, 160, 200, 240, 280, 320, 360, 400], ms: [21, 52, 74, 101, 121, 146, 169, 194, 217, 242], ref: 0.6, ticks: '40,80,120,160,200,240,280,320,360,400', story: '全班抛瓶盖，两个组凑成 40 次，一直累计到 400 次' },
  { name: '掷硬币', what: '正面朝上', ns: [40, 80, 120, 160, 200, 240, 280, 320, 360, 400], ms: [23, 44, 57, 83, 101, 119, 143, 159, 182, 199], ref: 0.5, ticks: '40,80,120,160,200,240,280,320,360,400', story: '全班掷硬币，一直累计到 400 次' },
  { name: '射击', what: '击中靶心', ns: [10, 20, 50, 100, 200, 500, 1000], ms: [9, 16, 41, 88, 168, 429, 861], ref: 0.86, ticks: '100,200,500,1000', story: '一位射击运动员在同一条件下射击，一直累计到 1 000 次' },
  { name: '乒乓球', what: '优等品', ns: [10, 20, 50, 100, 200, 500, 1000], ms: [7, 16, 43, 81, 164, 414, 825], ref: 0.83, ticks: '100,200,500,1000', story: '从某批乒乓球里随机抽查，一直累计到 1 000 个' },
];
for (const d of DATA) d.vals = d.ms.map((m, i) => m / d.ns[i]);

// ---------- 界面上的几块 ----------
const chartEl = $('#chart'), captionEl = $('#caption'), noteEl = $('#note'), estEl = $('#est'), estvEl = $('#estv'), checkBtn = $('#check');
const tabs = [...document.querySelectorAll('.es-tab')], ns = [...document.querySelectorAll('.es-n')];

// ---------- 状态 ----------
let tab = 0;
/** 看多少组：0 是全部 */
let k = 0;
/** 估计的概率 */
let est = 0.6;
/** 每一组用全部数据对上了没有 */
const done = [false, false, false, false];
let dragging = false;
const shown = () => (k ? Math.min(k, DATA[tab].ns.length) : DATA[tab].ns.length);

// ---------- 折线图 ----------
function render() {
  const d = DATA[tab], n = shown();
  const { svg, box } = chanceSvg('freq', { n: d.ns.slice(0, n).join(','), vals: d.vals.slice(0, n).map((v) => v.toFixed(4)).join(','), xmax: d.ns[d.ns.length - 1], ticks: d.ticks, ylabel: `${d.what}的频率` });
  const y = num(Y(est));
  // 线的名字写在轴右边；线在很靠下的地方时名字放到线的上头，不和横轴的名字挤
  const low = Y(est) > 172;
  const overlay = `<line x1="${L}" y1="${y}" x2="${Rr + 16}" y2="${y}" class="sw-ref es-line"/><text x="${Rr + 6}" y="${num(Y(est) + (low ? -7 : 4))}" class="st sw-lab es-lab">估计 ${est.toFixed(2)}</text>`;
  chartEl.innerHTML = `<svg viewBox="${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}" role="img" aria-label="${d.story}，现在看的是前 ${d.ns[n - 1]} 次，${d.what}的频率的折线图；估计的概率 ${est.toFixed(2)}">${svg}${overlay}</svg>`;
  captionEl.textContent = `${d.story}。现在看的是前 ${d.ns[n - 1]} 次。`;
}
function paint() {
  tabs.forEach((b, i) => {
    b.classList.toggle('is-on', i === tab);
    b.classList.toggle('is-done', done[i]);
    b.setAttribute('aria-pressed', String(i === tab));
    b.setAttribute('aria-label', `${DATA[i].name}${done[i] ? '，已经对上了' : ''}`);
  });
  ns.forEach((b) => {
    const on = Number(b.dataset.k) === k;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  estEl.value = String(Math.round(est * 100));
  estvEl.textContent = est.toFixed(2);
  render();
}
/** 估计的概率定成 v（0.05 到 0.95，保留两位小数），线、滑杆、数一起动 */
function setEst(v) {
  est = Math.min(0.95, Math.max(0.05, Math.round(v * 100) / 100));
  estEl.value = String(Math.round(est * 100));
  estvEl.textContent = est.toFixed(2);
  render();
}
/** 推理的记号 ∵ ∴ 包一层 .rs（样式表里换数学字体、放大加粗；正文的字体把它们画得很小） */
function rs(html) {
  return html.replace(/[∵∴]/g, (c) => `<span class="rs${c === '∴' ? ' rs-thr' : ''}">${c}</span>`);
}
function say(html, tone) {
  noteEl.innerHTML = rs(html);
  noteEl.dataset.tone = tone;
}

// ---------- 对一对 ----------
function check() {
  const d = DATA[tab], n = shown(), all = n === d.ns.length;
  const diff = Math.abs(est - d.ref);
  const ok = diff <= 0.02 + 1e-9;
  if (ok && all) {
    done[tab] = true;
    paint();
    const allDone = done.every(Boolean);
    say(
      allDone
        ? `四组都对上了。∵ 每一组试验里，次数多了以后频率都稳定在一个常数附近，∴ 可以用这个常数估计概率：盖口向上约 ${DATA[0].ref}、正面朝上约 ${DATA[1].ref}、击中靶心约 ${DATA[2].ref}、优等品约 ${DATA[3].ref}。`
        : `对上了。∵ 看了全部 ${d.ns[d.ns.length - 1]} 次试验，${d.what}的频率在 ${dec(d.ref, 2)} 附近摆动，∴ 估计${d.what}的概率约为 ${dec(d.ref, 2)}。`,
      'ok',
    );
    return;
  }
  if (ok) {
    const early = d.vals.slice(0, n).map((v) => dec(v, 2)).join('、');
    say(`只看前 ${n} 组也对上了，可这只是凑巧：这 ${n} 组的频率是 ${early}，还在上下摆动。切成「全部」再估一次，看折线平稳在哪里。`, 'ok');
    return;
  }
  say(
    all
      ? `∵ 折线最后平稳在 ${dec(d.ref, 2)} 附近，你的线在 ${est.toFixed(2)}，差了 ${dec(diff, 2)}，∴ 把线往${est < d.ref ? '上' : '下'}拖到平稳的那一段上，再对一次。`
      : `∵ 现在只看了前 ${n} 组，频率是 ${d.vals.slice(0, n).map((v) => dec(v, 2)).join('、')}，还在上下摆动，∴ 看不出稳定在哪里。切成「全部」再估一次。`,
    'bad',
  );
}

// ---------- 事件 ----------
tabs.forEach((b) =>
  b.addEventListener('click', () => {
    tab = Number(b.dataset.tab);
    say(`看${DATA[tab].name}这一组：折线最后平稳在哪条虚线附近，就把线拖到那里。`, '');
    paint();
  }),
);
ns.forEach((b) =>
  b.addEventListener('click', () => {
    k = Number(b.dataset.k);
    paint();
  }),
);
estEl.addEventListener('input', () => setEst(Number(estEl.value) / 100));
checkBtn.addEventListener('click', check);
// 在图上按住拖：线的位置跟着手指走
function fromPointer(e) {
  const svg = chartEl.querySelector('svg');
  const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const y = vb.y + ((e.clientY - r.top) / r.height) * vb.height;
  setEst((B - y) / (B - T));
}
chartEl.addEventListener('pointerdown', (e) => {
  dragging = true;
  try {
    chartEl.setPointerCapture(e.pointerId);
  } catch {}
  fromPointer(e);
  e.preventDefault();
});
chartEl.addEventListener('pointermove', (e) => {
  if (dragging) fromPointer(e);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) chartEl.addEventListener(ev, () => (dragging = false));
// 拖图的时候别把文字选出来、别让页面跟着滚
chartEl.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

// ---------- 启动 ----------
watchTheme(() => {});
applyTheme(readTheme());
paint();
say('先看「全部」：折线最后平稳在哪条虚线附近，就把线拖到那里，再点「对一对」。', '');

// 留一个口给自测和截图摆位
const api = { setEst, check, go: (t, kk) => { tab = t; k = kk; paint(); }, state: () => ({ tab, k, est, done: [...done], caption: captionEl.textContent, note: noteEl.textContent, tone: noteEl.dataset.tone, slider: estEl.value, points: chartPoints(), line: chartLine(), tabs: tabs.map((b) => b.className) }) };
function chartPoints() {
  const pl = chartEl.querySelector('polyline.sw-line');
  return pl ? pl.getAttribute('points').split(' ').map((p) => p.split(',').map(Number)) : [];
}
function chartLine() {
  const l = chartEl.querySelector('line.es-line');
  return l ? [Number(l.getAttribute('y1')), chartEl.querySelector('.es-lab').textContent] : null;
}
if (Q.has('pv') || INSTANT) {
  window.__est = api;
  if (Q.has('pv')) {
    // ?pv=1&tab=1&k=2&est=0.45：摆到某一组、看前几组、线放在哪里，截图用
    api.go(Number(Q.get('tab')) || 0, Number(Q.get('k')) || 0);
    if (Q.get('est')) setEst(Number(Q.get('est')));
    if (Q.has('check')) check();
  }
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const st = () => api.state();
  const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;

  // ---------- 四组数据本身 ----------
  let bad = [];
  DATA.forEach((d, i) => {
    if (d.ms.length !== d.ns.length) bad.push(`${d.name}的次数和数据个数不等`);
    d.ns.forEach((n, j) => {
      if (j && n <= d.ns[j - 1]) bad.push(`${d.name}的试验总次数不是越来越大`);
      if (Math.abs(d.vals[j] - d.ms[j] / n) > 1e-12) bad.push(`${d.name}第 ${j + 1} 个频率算错了`);
    });
    // 最后两个点的平均数离稳定下来的常数不超过 0.005；每一组都从上下两头摆过来（前一半里既有比常数大的也有比常数小的）
    const last2 = (d.vals[d.vals.length - 1] + d.vals[d.vals.length - 2]) / 2;
    if (Math.abs(last2 - d.ref) > 0.0051) bad.push(`${d.name}最后两个点的平均数是 ${last2.toFixed(4)}，离 ${d.ref} 太远`);
    const half = d.vals.slice(0, Math.ceil(d.vals.length / 2));
    if (!(half.some((v) => v > d.ref) && half.some((v) => v < d.ref))) bad.push(`${d.name}前一半的点没有上下摆动`);
    // 刻度都是试验总次数里的数
    if (d.ticks.split(',').map(Number).some((t) => !d.ns.includes(t))) bad.push(`${d.name}的刻度不在数据里`);
  });
  check('四组数据：每个频率都等于次数除以试验总次数；最后两个点的平均数就是稳定下来的常数；前一半的点上下摆动；刻度都在数据里', !bad.length, bad.join('；'));

  // ---------- 开局 ----------
  let s = st();
  check('开局：第一组抛瓶盖，看全部，折线上十个点，估计的线在 0.6，滑杆是 60，话说先看全部', s.tab === 0 && s.k === 0 && s.points.length === 10 && s.line && s.line[1] === '估计 0.60' && Math.abs(s.line[0] - Y(0.6)) < 0.01 && s.slider === '60' && estvEl.textContent === '0.60' && s.note.startsWith('先看「全部」') && s.caption === '全班抛瓶盖，两个组凑成 40 次，一直累计到 400 次。现在看的是前 400 次。', `${s.tab} ${s.k} ${s.points.length} ${s.line} ${s.caption}`);
  check('折线上每个点的高度等于那一点的频率、横坐标等于次数在轴上的位置（从画出来的坐标读回来重算）', s.points.every((p, i) => Math.abs((B - p[1]) / (B - T) - DATA[0].vals[i]) < 1e-4 && Math.abs(p[0] - (L + (DATA[0].ns[i] / 400) * (Rr - L))) < 0.01), JSON.stringify(s.points.slice(0, 3)));

  // ---------- 滑杆和拖动 ----------
  estEl.value = '45';
  estEl.dispatchEvent(new Event('input', { bubbles: true }));
  s = st();
  check('滑杆拖到 45：估计的概率是 0.45，线挪到 0.45 的高度，右边的数也变了', s.est === 0.45 && Math.abs(s.line[0] - Y(0.45)) < 0.01 && s.line[1] === '估计 0.45' && estvEl.textContent === '0.45', `${s.est} ${s.line}`);
  // 在图上按住拖：按在 0.7 的高度上
  const svg = chartEl.querySelector('svg'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const clientY = (v) => r.top + ((Y(v) - vb.y) / vb.height) * r.height;
  chartEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientY: clientY(0.7), pointerId: 1 }));
  chartEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientY: clientY(0.52), pointerId: 1 }));
  chartEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  s = st();
  check('在图上按住拖：线跟着手指走到 0.52，滑杆也跟到 52', s.est === 0.52 && Math.abs(s.line[0] - Y(0.52)) < 0.01 && s.slider === '52', `${s.est} ${s.line}`);
  // 线拖出图的上下边也不会小于 0.05、大于 0.95
  chartEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientY: clientY(-1), pointerId: 2 }));
  chartEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 2 }));
  chartEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientY: clientY(2), pointerId: 3 }));
  chartEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 }));
  check('拖到图外：最多到 0.95，最少到 0.05', st().est === 0.95 || st().est === 0.05, String(st().est));

  // ---------- 对一对 ----------
  api.go(0, 0);
  api.setEst(0.45);
  checkBtn.click();
  s = st();
  check('线放错了再对：说差了多少、往哪边拖，用「∵ …，∴ …」说，这一组不算对上', s.tone === 'bad' && s.note.includes('∵ 折线最后平稳在 0.6 附近，你的线在 0.45，差了 0.15，∴ 把线往上拖') && !s.done[0] && !tabs[0].classList.contains('is-done'), s.note);
  api.setEst(0.61);
  checkBtn.click();
  s = st();
  check('线放在 0.61，离 0.6 不超过 0.02：对上了，用「∵ …，∴ …」说估计的概率，这一组记上', s.tone === 'ok' && s.note === '对上了。∵ 看了全部 400 次试验，盖口向上的频率在 0.6 附近摆动，∴ 估计盖口向上的概率约为 0.6。' && s.done[0] && tabs[0].classList.contains('is-done') && tabs[0].getAttribute('aria-label') === '抛瓶盖，已经对上了', s.note);
  // 只看前两组：也对上了，但只说凑巧，不记
  api.go(1, 2);
  s = st();
  check('换成掷硬币、只看前 2 组：折线上两个点，话说的是前 80 次', s.tab === 1 && s.k === 2 && s.points.length === 2 && s.caption === '全班掷硬币，一直累计到 400 次。现在看的是前 80 次。', s.caption);
  api.setEst(0.51);
  checkBtn.click();
  s = st();
  check('只看前两组就估对：说这是凑巧，列出前两组的频率（四舍五入），让切成全部再估；不记上', s.tone === 'ok' && s.note.startsWith('只看前 2 组也对上了，可这只是凑巧：这 2 组的频率是 0.58、0.55') && !s.done[1], s.note);
  api.go(1, 0);
  api.setEst(0.1);
  checkBtn.click();
  s = st();
  check('看全部却放错了：说差了多少、往哪边拖', s.tone === 'bad' && s.note.includes('你的线在 0.10，差了 0.4，∴ 把线往上拖'), s.note);
  api.setEst(0.5);
  checkBtn.click();
  check('掷硬币全部对上了', st().done[1] && st().note.startsWith('对上了。∵ 看了全部 400 次试验，正面朝上的频率在 0.5 附近摆动'));
  api.go(2, 4);
  check('射击只看前 4 组就放错了：说只看了前几组、频率还在摆动，让切成全部', (api.setEst(0.1), checkBtn.click(), st()).note.includes('∵ 现在只看了前 4 组，频率是 0.9、0.8、0.82、0.88，还在上下摆动，∴ 看不出稳定在哪里'), st().note);
  api.go(2, 0);
  api.setEst(0.86);
  checkBtn.click();
  check('射击全部对上了：七次试验，估计约 0.86', st().done[2] && st().note.includes('看了全部 1000 次试验，击中靶心的频率在 0.86 附近摆动'), st().note);
  api.go(3, 0);
  api.setEst(0.82);
  checkBtn.click();
  s = st();
  check('乒乓球放在 0.82 也算对（离 0.83 不超过 0.02）：四组都对上了，说四组的估计', s.done.every(Boolean) && s.note.startsWith('四组都对上了。∵ 每一组试验里，次数多了以后频率都稳定在一个常数附近，∴ 可以用这个常数估计概率'), s.note);
  check('四个页签都记上了', tabs.every((b) => b.classList.contains('is-done')));

  // ---------- 版面 ----------
  const fitAll = (width) => {
    if (width && width > window.innerWidth) return [];
    const root = document.documentElement, es = $('#es');
    const prev = [root.style.width, es.style.width, es.style.margin, root.style.fontSize];
    if (width) Object.assign(root.style, { width: `${width}px`, fontSize: '15px' });
    const bad = [];
    if ((width && document.body.scrollWidth > width + 1) || root.scrollWidth > window.innerWidth + 1) bad.push('页面横向溢出');
    const rr = es.getBoundingClientRect();
    for (const el of [...document.querySelectorAll('.es-tabs, .es-view, .es-ctl, #chart svg, .es-caption, .es-note')]) {
      const b = el.getBoundingClientRect();
      if (b.left < rr.left - 1 || b.right > rr.right + 1) bad.push(`${el.className.baseVal ?? el.className} 伸出小件`);
    }
    for (const b of liveButtons()) if (b.scrollWidth > b.clientWidth + 1) bad.push(`「${b.textContent}」的字伸出按钮`);
    // 线的名字不和别的字叠
    const lab = chartEl.querySelector('.es-lab');
    if (lab) {
      const a = lab.getBBox();
      for (const t of chartEl.querySelectorAll('svg text')) {
        if (t === lab) continue;
        const c = t.getBBox();
        if (a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height) bad.push(`图上的「估计」和「${t.textContent}」叠在一起`);
      }
      const vb = chartEl.querySelector('svg').viewBox.baseVal;
      if (a.x < vb.x - 0.5 || a.y < vb.y - 0.5 || a.x + a.width > vb.x + vb.width + 0.5 || a.y + a.height > vb.y + vb.height + 0.5) bad.push('「估计」伸出图');
    }
    [root.style.width, es.style.width, es.style.margin, root.style.fontSize] = prev;
    return bad;
  };
  const liveButtons = () => [...document.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
  api.go(3, 0);
  api.setEst(0.08); // 线在很靠下的地方，名字要放到线的上头
  check('线在 0.08：名字写到线的上头，不和横轴的名字挤', st().line[0] > 172 && chartEl.querySelector('.es-lab').getAttribute('y') === String(num(Y(0.08) - 7)), `${st().line} ${chartEl.querySelector('.es-lab').getAttribute('y')}`);
  const here = fitAll(0), w720 = fitAll(720), w390 = fitAll(390);
  check('现在的窗口下，页签、图、滑杆、按钮和几行字都在小件里，字没伸出按钮，图上的字没叠', !here.length, here.join('；'));
  check('按嵌进课页的宽度（720、390，窗口装得下的那些）再量一遍也一样', !w720.length && !w390.length, [...w720, ...w390].join('；'));
  check('八个按钮都不小于 44 像素高', Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height)) >= 44, String(Math.min(...liveButtons().map((b) => b.getBoundingClientRect().height))));
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  applyTheme(readTheme());
  done.fill(false);
  api.go(0, 0);
  api.setEst(0.6);
  return { checks };
});
