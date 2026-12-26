// 倒一倒：北师大版七年级下册 1.4「动手」里的小件。圆柱形桶（直径 a、高 b）装满了水，倒进长方体容器（长 b、宽 a、高 a）。
// 水的体积是 (π/4)a²b，容器的底面积是 ab，水面的高度是两者相除，得 (π/4)a，大约是 a 的 0.79 倍，和 b 没有关系。
import { applyTheme, cssVar, readTheme, selfTest, watchTheme } from '../_shared/base.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest') || Q.has('pv'); // 自测和截图摆位时不演倒水的动画
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (INSTANT || STILL) document.documentElement.classList.add('is-instant');
const PI = '\u03c0';
const r = (n) => Math.round(n * 100) / 100;
const n1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

// 画面：一个单位长 20 像素，地面在 y = 230，桶的中心在 x = 120，容器的中心在 x = 300。
// 桶要抬到容器口上面才能倒，a、b 都取 6 的时候桶最高，画面顶上留的就是那个位置
const SC = 20, GY = 230, BCX = 120, TCX = 300, RY = 8, WALL = 6, TILT = 42, DUR = 2000;

const S = { mode: 'letter', a: 4, b: 6, poured: false, p: 0, raf: 0, log: [], last: 'none' };
const figEl = $('#fig'), formulaEl = $('#formula'), logEl = $('#log'), lineEl = $('#line'), goEl = $('#go'), modeEl = $('#mode');
const SL = {
  a: { box: $('#sa'), input: $('#ra'), out: $('#oa'), label: document.querySelector('label[for="ra"]') },
  b: { box: $('#sb'), input: $('#rb'), out: $('#ob'), label: document.querySelector('label[for="rb"]') },
};

const heightOf = (a) => (Math.PI / 4) * a; // 水面的高度（单位长）
const volOf = (a, b) => ((Math.PI / 4) * a * a * b); // 水的体积（单位立方）

function geo() {
  const rx = (S.a * SC) / 2, bh = S.b * SC, tw = S.b * SC, th = S.a * SC;
  return { rx, bh, x0: BCX - rx, x1: BCX + rx, topY: GY - bh, tw, th, tankTop: GY - th, tankL: TCX - tw / 2, tankR: TCX + tw / 2 };
}
/** 多边形用一条水平线 y = yl 去截，只留下面那部分 */
function clipY(poly, yl) {
  const out = [];
  const cross = (p, q) => p[0] + ((q[0] - p[0]) * (yl - p[1])) / (q[1] - p[1]);
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i], prev = poly[(i + poly.length - 1) % poly.length];
    const cin = cur[1] >= yl, pin = prev[1] >= yl;
    if (cin && !pin) out.push([cross(prev, cur), yl]);
    if (cin) out.push(cur);
    else if (pin) out.push([cross(prev, cur), yl]);
  }
  return out;
}
const toPath = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('') + 'Z';
/** 箭头：尖在 (x, y)，朝着 (dx, dy) */
function arrow(x, y, dx, dy) {
  const bx = x - 7 * dx, by = y - 7 * dy;
  return `M${r(x)} ${r(y)} L${r(bx - 4 * dy)} ${r(by + 4 * dx)} L${r(bx + 4 * dy)} ${r(by - 4 * dx)} Z`;
}
function dimH(x1, x2, y, label, pos) {
  return `<line class="cp-dim" x1="${r(x1)}" y1="${y}" x2="${r(x2)}" y2="${y}"/><path class="cp-head" d="${arrow(x1, y, -1, 0)} ${arrow(x2, y, 1, 0)}"/><text x="${r((x1 + x2) / 2)}" y="${pos === 'above' ? y - 9 : y + 19}" text-anchor="middle">${label}</text>`;
}
function dimV(x, y1, y2, label, pos) {
  return `<line class="cp-dim" x1="${x}" y1="${r(y1)}" x2="${x}" y2="${r(y2)}"/><path class="cp-head" d="${arrow(x, y1, 0, -1)} ${arrow(x, y2, 0, 1)}"/><text x="${pos === 'left' ? x - 9 : x + 9}" y="${r((y1 + y2) / 2 + 5)}" text-anchor="${pos === 'left' ? 'end' : 'start'}">${label}</text>`;
}

// ---------- 画面 ----------
function render() {
  const g = geo(), num = S.mode === 'number', p = S.p;
  const flowing = p > 0 && p < 1;
  // 倒水：前四分之一抬起并倾斜，中间流，最后收回来
  const tilt = flowing ? (p < 0.25 ? smooth(p / 0.25) : p < 0.85 ? 1 : 1 - smooth((p - 0.85) / 0.15)) : 0;
  const flow = flowing ? smooth((p - 0.22) / 0.6) : S.poured ? 1 : 0;
  const rad = ((TILT * tilt) * Math.PI) / 180;
  const px = g.x1; // 桶绕右下角转，抬起来让桶口高过容器口
  const lift = Math.min(0, g.tankTop - 18 - (GY - g.bh * Math.cos(rad)));
  const W = (x, y) => {
    const dx = x - px, dy = y - GY;
    return [px + dx * Math.cos(rad) - dy * Math.sin(rad), GY + dx * Math.sin(rad) + dy * Math.cos(rad) + lift];
  };
  const tf = `translate(0 ${r(lift)}) rotate(${r(TILT * tilt)} ${px} ${GY})`;
  let h = `<line class="cp-ground" x1="16" y1="${GY}" x2="404" y2="${GY}"/>`;

  // 容器里的水
  const hW = heightOf(S.a) * SC * flow;
  const wx = g.tankL + WALL / 2, ww = g.tw - WALL, wBottom = GY - WALL;
  // 容器：开口朝上的长方体。先铺底色，再画水，最后描边，不然水被底色盖住
  const tankD = `M${r(g.tankL)} ${r(g.tankTop - 3)} L${r(g.tankL)} ${GY - 3} L${r(g.tankR)} ${GY - 3} L${r(g.tankR)} ${r(g.tankTop - 3)}`;
  h += `<path class="cp-fill" d="${tankD}Z"/>`;

  // 桶里的水：桶倾斜的时候水面还是水平的。先把桶里面的四个角转出来，再用一条水平线去截
  const body = `M${g.x0} ${g.topY} L${g.x0} ${GY} A${g.rx} ${RY} 0 0 0 ${g.x1} ${GY} L${g.x1} ${g.topY} Z`;
  // 下面的两个角伸到桶底以下，剪裁的时候桶底鼓出来的那一块也是水
  const poly = [[g.x0 + 3, g.topY + 3], [g.x1 - 3, g.topY + 3], [g.x1 - 3, GY + RY], [g.x0 + 3, GY + RY]].map(([x, y]) => W(x, y));
  const ys = poly.map((q) => q[1]);
  const yMax = Math.max(...ys), yMin = Math.min(...ys);
  const water = clipY(poly, yMax - (1 - flow) * (yMax - yMin));
  if (flow > 0.02) h += `<rect class="cp-water" id="tankWater" x="${r(wx)}" y="${r(wBottom - hW)}" width="${r(ww)}" height="${r(hW)}"/>`;
  h += `<path class="cp-wall" d="${tankD}"/>`;
  // 倒完以后标出水面
  if (!flowing && flow > 0.02) {
    const wy = wBottom - hW;
    h += `<line class="cp-level" x1="${r(wx)}" y1="${r(wy)}" x2="${r(g.tankR - WALL / 2)}" y2="${r(wy)}"/>`;
    h += `<text class="cp-lab" x="${r(g.tankR - 4)}" y="${r(g.tankTop - 12)}" text-anchor="end">水面高 ≈ ${num ? n1(heightOf(S.a)) : '0.79a'}</text>`;
  }
  // 水流
  if (flow > 0.02 && flow < 0.98 && flowing) {
    const [sx, sy] = W(g.x1 - 4, g.topY + 2);
    const ex = g.tankL + 10, ey = g.tankTop + 6;
    h += `<path class="cp-stream" id="stream" d="M${r(sx)} ${r(sy)} Q${r(sx + (ex - sx) * 0.75)} ${r(sy + 4)} ${r(ex)} ${r(ey)}"/>`;
  }
  // 桶：底色跟着桶转；水是按水平面截出来的，盖在底色上；最后描边、画桶口
  h += `<defs><clipPath id="cp-bc"><path transform="${tf}" d="${body}"/></clipPath></defs>`;
  h += `<g transform="${tf}"><path class="cp-fill" d="${body}"/></g>`;
  if (water.length >= 3 && flow < 0.99) h += `<path class="cp-water" id="bucketWater" clip-path="url(#cp-bc)" d="${toPath(water)}"/>`;
  h += `<g id="bucketG" transform="${tf}"><path class="cp-body" d="${body}"/><ellipse class="${flow < 0.01 ? 'cp-top cp-top-full' : 'cp-top'}" cx="${BCX}" cy="${g.topY}" rx="${g.rx}" ry="${RY}"/></g>`;

  // 尺寸：桶倾斜时不标桶的
  if (tilt < 0.05) {
    h += dimH(g.x0, g.x1, g.topY - 22, num ? S.a : 'a', 'above');
    h += dimV(g.x0 - 16, g.topY, GY, num ? S.b : 'b', 'left');
  }
  h += dimH(g.tankL, g.tankR, GY + 18, num ? S.b : 'b', 'below');
  h += dimV(g.tankR + 16, g.tankTop, GY, num ? S.a : 'a', 'right');
  figEl.innerHTML = h;

  // 式子
  const res = S.poured || flowing ? (num ? `≈ ${n1(heightOf(S.a))}` : `= (${PI}/4)a ≈ 0.79a`) : `= <span class="cp-qmark">?</span>`;
  formulaEl.innerHTML = num
    ? `<span class="cp-nw">水的体积 ${n1(volOf(S.a, S.b))}</span>${op('÷')}<span class="cp-nw">容器的底面积 ${S.a * S.b}</span>${op(res)}`
    : `<span class="cp-nw">水的体积 (${PI}/4)a<sup>2</sup>b</span>${op('÷')}<span class="cp-nw">容器的底面积 ab</span>${op(res)}`;
  logEl.innerHTML = S.log.length
    ? S.log.slice(-3).reverse().map((e) => `<li><span>a = ${e.a}，b = ${e.b}</span><span>水面高约 ${n1(e.h)}</span></li>`).join('')
    : '<li class="cp-empty">每倒一次水，记下 a、b 和水面的高度</li>';
  lineEl.innerHTML = lineText();
  goEl.querySelector('span').textContent = S.poured ? '倒回去' : '倒水';
  renderSliders();
}
const op = (t) => `<span class="cp-op"> ${t} </span>`;
function lineText() {
  const num = S.mode === 'number', a = S.a, b = S.b;
  if (S.poured) {
    let out = num
      ? `倒完了。水的体积 ${n1(volOf(a, b))}，容器的底面积 ${a * b}，相除得水面高度约 ${n1(heightOf(a))}。`
      : `倒完了。水的体积除以容器的底面积：(${PI}/4)a<sup>2</sup>b ${op('÷')} (ab) ${op('=')} (${PI}/4)a ${op('≈')} 0.79a。`;
    if (S.last === 'b') out += ` b 变了，水的体积和容器的底面积跟着变，商里 b 约掉了，水面高度没变。`;
    if (S.last === 'a') out += ` a 变了，水面高度跟着变，还是大约 a 的 0.79 倍。`;
    return out;
  }
  if (S.last === 'a' || S.last === 'b') return `${S.last} 变成 ${S[S.last]}：桶和容器跟着变了，桶里还是满的。按「倒水」。`;
  return '桶里装满了水。按「倒水」，看水面升到多高。';
}
function renderSliders() {
  const num = S.mode === 'number';
  for (const k of ['a', 'b']) {
    const s = SL[k], v = S[k];
    const name = k === 'a' ? '桶的直径' : '桶的高';
    s.input.value = String(v);
    s.input.setAttribute('aria-label', num ? name : `${name} ${k}`);
    s.label.textContent = num ? name : `${name} ${k}`;
    s.box.style.setProperty('--pg-slider-end', `${((v - 2) / 4) * 100}%`);
    s.out.textContent = num ? String(v) : `${k} = ${v}`;
  }
  modeEl.querySelectorAll('[data-mode]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === S.mode)));
}

// ---------- 倒水 ----------
function done() {
  cancelAnimationFrame(S.raf);
  S.p = 1;
  S.poured = true;
  S.last = 'pour';
  S.log.push({ a: S.a, b: S.b, h: heightOf(S.a) });
  render();
}
function pour() {
  if (S.poured) {
    // 倒回去：桶里重新装满
    S.poured = false;
    S.p = 0;
    S.last = 'none';
    render();
    return;
  }
  if (INSTANT || STILL) return done();
  // 起止都用 performance.now()：iframe 里 rAF 回调的时间戳和它不是一个起点，混着用进度会是负数，倒水停在起点不动
  const t0 = performance.now();
  const tick = () => {
    S.p = Math.min(1, (performance.now() - t0) / DUR);
    if (S.p < 1) {
      render();
      S.raf = requestAnimationFrame(tick);
    } else done();
  };
  S.raf = requestAnimationFrame(tick);
}
goEl.addEventListener('click', pour);
for (const k of ['a', 'b']) {
  SL[k].input.addEventListener('input', (e) => {
    if (S.p > 0 && S.p < 1) done(); // 正倒着的时候换了尺寸：这一倒算倒完
    S[k] = Number(e.target.value);
    S.last = k;
    render();
  });
}
modeEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn || btn.dataset.mode === S.mode) return;
  S.mode = btn.dataset.mode;
  render();
});

watchTheme(() => {});
applyTheme(readTheme());
render();

// ?pv=1 是截图验收用的摆位：a、b 是两个滑杆的值，poured=1 是倒完了，mid=1 是倒到一半，mode=number 是数字
if (Q.has('pv') || INSTANT) {
  window.__dbg = { S, SL, geo, heightOf, volOf, render, pour, done, clipY };
  if (Q.has('pv')) {
    S.a = Math.max(2, Math.min(6, Number(Q.get('a')) || 4));
    S.b = Math.max(2, Math.min(6, Number(Q.get('b')) || 6));
    S.mode = Q.get('mode') === 'number' ? 'number' : 'letter';
    if (Q.get('poured') === '1') {
      S.p = 1;
      S.poured = true;
      S.log.push({ a: S.a, b: S.b, h: heightOf(S.a) });
    } else if (Q.get('mid') === '1') {
      S.p = 0.55;
    }
    render();
  }
}

// ---------- 自测 ----------
selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  /** 把式子读成一行字：上标读成 ^ */
  const norm = (el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('sup').forEach((s) => s.replaceWith(`^${s.textContent}`));
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const tankH = () => {
    const w = figEl.querySelector('#tankWater');
    return w ? Number(w.getAttribute('height')) : 0;
  };
  const bucketFull = () => !!figEl.querySelector('#bucketWater');
  const texts = () => [...figEl.querySelectorAll('text:not(.cp-lab)')].map((t) => t.textContent).join(' | ');
  const set = (k, v) => {
    SL[k].input.value = String(v);
    SL[k].input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const near = (x, y) => Math.abs(x - y) < 0.6;
  const go = () => goEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

  // ---------- 起手 ----------
  // 计时只能用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度算成负数，倒水停在起点。
  // 自测是顶层页面又走 INSTANT，动画本身在这里跑不出来，所以只查写法：pour 里不该有带参数的箭头函数（打包会改变量名，不能按名字找）。
  // 2026-12-27 嵌进课页点才发现，单独打开和原来的自测都看不出来
  const pourSrc = pour.toString();
  check('倒水的进度只用 performance.now() 算，不用回调带的时间戳', !/(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>/.test(pourSrc), (pourSrc.match(/.{0,20}(?:\(\s*[\w$]+\s*\)|[\w$]+)\s*=>.{0,40}/) || [''])[0]);
  S.mode = 'letter';
  S.a = 4;
  S.b = 6;
  S.p = 0;
  S.poured = false;
  S.log = [];
  S.last = 'none';
  render();
  check('一打开：桶是满的，容器是空的，式子还没算，按钮是「倒水」', bucketFull() && tankH() === 0 && norm(formulaEl).endsWith('= ?') && goEl.textContent === '倒水' && logEl.querySelectorAll('li').length === 1 && logEl.querySelector('.cp-empty'), norm(formulaEl));
  check('式子：水的体积 (π/4)a²b ÷ 容器的底面积 ab = ?', norm(formulaEl) === '水的体积 (π/4)a^2b ÷ 容器的底面积 ab = ?', norm(formulaEl));
  check('用字母：图上标的是 a、b，滑杆写 a = 4、b = 6', texts() === 'a | b | b | a' && SL.a.out.textContent === 'a = 4' && SL.b.out.textContent === 'b = 6' && SL.a.label.textContent === '桶的直径 a', `${texts()} | ${SL.a.out.textContent}`);
  check('水面高度是 (π/4)a ≈ 0.79a，和 b 没关系', near(heightOf(4), 0.7854 * 4) && near(heightOf(4), heightOf(4) * 1) && Math.abs(heightOf(6) / 6 - heightOf(2) / 2) < 1e-12);

  // ---------- 倒水 ----------
  go();
  const h4 = tankH();
  check('倒完：桶空了，容器里的水高约 0.79a（4 个单位长 ≈ 94 像素）', !bucketFull() && near(h4, 0.7854 * 4 * SC) && S.poured && !figEl.querySelector('#stream'), `${h4}`);
  check('倒完的式子：(π/4)a²b ÷ ab = (π/4)a ≈ 0.79a', norm(formulaEl) === '水的体积 (π/4)a^2b ÷ 容器的底面积 ab = (π/4)a ≈ 0.79a', norm(formulaEl));
  check('按钮变成「倒回去」，记录里有一条 a = 4，b = 6', goEl.textContent === '倒回去' && logEl.querySelectorAll('li').length === 1 && logEl.textContent.includes('a = 4，b = 6') && logEl.textContent.includes('3.1'), logEl.textContent);
  check('图上标了水面高', figEl.textContent.includes('水面高 ≈ 0.79a'));

  // ---------- 倒完再拖 b、拖 a ----------
  set('b', 2);
  check('只拖 b：水面高度没变，话说的是 b 约掉了', near(tankH(), h4) && S.b === 2 && lineEl.textContent.includes('b 变了') && lineEl.textContent.includes('没变') && SL.b.out.textContent === 'b = 2' && SL.b.box.style.getPropertyValue('--pg-slider-end') === '0%', `${tankH()} | ${lineEl.textContent}`);
  set('b', 6);
  set('a', 2);
  check('拖 a：水面高度跟着变，是原来的一半', near(tankH(), h4 / 2) && lineEl.textContent.includes('a 变了') && SL.a.box.style.getPropertyValue('--pg-slider-end') === '0%', `${tankH()}`);
  set('a', 6);
  check('a 拖到 6：水面高约 0.79 × 6', near(tankH(), 0.7854 * 6 * SC), `${tankH()}`);

  // ---------- 数字 ----------
  S.mode = 'number';
  render();
  check('换成数字：式子写数，a = 6、b = 6 时 169.6 ÷ 36 ≈ 4.7', norm(formulaEl) === '水的体积 169.6 ÷ 容器的底面积 36 ≈ 4.7' && SL.a.out.textContent === '6' && SL.b.out.textContent === '6' && SL.a.label.textContent === '桶的直径', norm(formulaEl));
  check('换成数字：图上标的是 6', texts() === '6 | 6 | 6 | 6' && figEl.textContent.includes('水面高 ≈ 4.7'), texts());
  S.a = 4;
  S.b = 6;
  S.last = 'pour';
  render();
  check('换成数字：a = 4、b = 6 时 75.4 ÷ 24 ≈ 3.1', norm(formulaEl) === '水的体积 75.4 ÷ 容器的底面积 24 ≈ 3.1' && lineEl.textContent.startsWith('倒完了。水的体积 75.4，容器的底面积 24，相除得水面高度约 3.1。'), `${norm(formulaEl)} | ${lineEl.textContent}`);
  S.mode = 'letter';
  render();

  // ---------- 倒回去、再倒、记录 ----------
  go();
  check('倒回去：桶又满了，容器空了，记录还在', bucketFull() && tankH() === 0 && norm(formulaEl).endsWith('= ?') && goEl.textContent === '倒水' && logEl.querySelectorAll('li').length === 1 && lineEl.textContent.startsWith('桶里装满了水'), `${norm(formulaEl)} | ${lineEl.textContent}`);
  set('b', 3);
  check('没倒的时候拖滑杆：桶还是满的，话是「b 变成 3」', bucketFull() && tankH() === 0 && lineEl.textContent === 'b 变成 3：桶和容器跟着变了，桶里还是满的。按「倒水」。', lineEl.textContent);
  go();
  go();
  set('a', 3);
  go();
  check('倒了几次：记录按最近的排在前面，最多留三条', logEl.querySelectorAll('li').length === 3 && logEl.textContent.startsWith('a = 3，b = 3') && logEl.textContent.includes('a = 4，b = 3') && logEl.textContent.includes('a = 4，b = 6'), logEl.textContent);

  // ---------- 倒到一半：桶倾斜并抬起，桶口高过容器口，有水流 ----------
  S.a = 4;
  S.b = 6;
  S.poured = false;
  S.p = 0.55;
  render();
  const g = geo();
  const corners = [[g.x0, g.topY], [g.x1, g.topY]].map(([x, y]) => {
    const rad = (42 * Math.PI) / 180;
    const dx = x - g.x1, dy = y - GY;
    const lift = Math.min(0, g.tankTop - 18 - (GY - g.bh * Math.cos(rad)));
    return [g.x1 + dx * Math.cos(rad) - dy * Math.sin(rad), GY + dx * Math.sin(rad) + dy * Math.cos(rad) + lift];
  });
  check('倒到一半：桶倾斜 42 度，桶口比容器口高出 18 像素，有水流，两处都有水', figEl.querySelector('#bucketG').getAttribute('transform').includes('rotate(42') && Math.abs(corners[1][1] - (g.tankTop - 18)) < 0.6 && corners[0][1] < g.tankTop - 18 && !!figEl.querySelector('#stream') && bucketFull() && tankH() > 0 && tankH() < 0.7854 * 4 * SC, `${corners.map((c) => c.map(r))} 容器口 ${g.tankTop}`);
  check('倒到一半：式子已经写出商，尺寸不标桶的', norm(formulaEl).endsWith('= (π/4)a ≈ 0.79a') && texts() === 'b | a', texts());
  check('桶倾斜时最左的角还在画面里', (() => { const rad = (42 * Math.PI) / 180; const dx = g.x0 - g.x1, dy = g.topY - GY; return g.x1 + dx * Math.cos(rad) - dy * Math.sin(rad) > 0; })());
  S.p = 0;
  S.poured = false;
  render();

  // ---------- 真实指针：滑杆的轨道点得到 ----------
  const hit = (el) => {
    el.scrollIntoView({ block: 'center' });
    const b = el.getBoundingClientRect();
    return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  };
  check('两根滑杆的轨道都能点', hit(SL.a.input) === SL.a.input && hit(SL.b.input) === SL.b.input, `${hit(SL.a.input)?.id} ${hit(SL.b.input)?.id}`);
  check('按钮和字母数字开关没被盖住', hit(goEl)?.closest('#go') === goEl && hit(modeEl.querySelector('[data-mode="number"]'))?.closest('button')?.dataset.mode === 'number', `${hit(goEl)?.id} ${hit(modeEl.querySelector('[data-mode="number"]'))?.textContent}`);
  window.scrollTo(0, 0);

  // ---------- 所有尺寸组合都在画面里 ----------
  let outside = '';
  for (let a = 2; a <= 6; a++) {
    for (let b = 2; b <= 6; b++) {
      for (const mid of [0, 0.55]) {
        S.a = a;
        S.b = b;
        S.p = mid;
        S.poured = mid === 0;
        render();
        const sr = figEl.getBoundingClientRect();
        for (const el of figEl.querySelectorAll('text, rect, path, ellipse')) {
          const box = el.getBoundingClientRect();
          if (!box.width && !box.height) continue; // 剪裁路径里的不算
          if (box.left < sr.left - 1 || box.top < sr.top - 1 || box.right > sr.right + 1 || box.bottom > sr.bottom + 1) outside += ` (${a},${b},${mid}:${el.tagName}.${el.getAttribute('class')})`;
        }
      }
    }
  }
  check('a、b 从 2 到 6 的每一种组合，站着和倒到一半，桶、容器和标注都在画面里', outside === '', outside);

  // ---------- 嵌进课页的宽度、倒水前后高度不变 ----------
  S.a = 4;
  S.b = 6;
  S.p = 0;
  S.poured = false;
  S.log = [];
  render();
  const main = document.querySelector('main');
  const prevW = main.style.width;
  const fits = () => {
    const fr = figEl.getBoundingClientRect(), sr = document.querySelector('.cp-stage').getBoundingClientRect();
    return fr.width <= sr.width + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1;
  };
  if (window.innerWidth >= 720) {
    main.style.width = '720px';
    check('嵌进课页的宽度（720 像素）：画面在舞台里，页面不横向溢出', fits(), `${figEl.getBoundingClientRect().width}`);
    const h0 = document.documentElement.getBoundingClientRect().height;
    go();
    const h1 = document.documentElement.getBoundingClientRect().height;
    check('倒完水：小件的高度不变', Math.abs(h1 - h0) <= 1, `${h0} → ${h1}`);
    main.style.width = prevW;
  }
  S.poured = false;
  S.p = 0;
  S.log = [];
  render();
  check(`现在的宽度（${window.innerWidth} 像素）：画面在舞台里，页面不横向溢出`, fits(), `${figEl.getBoundingClientRect().width}`);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  applyTheme(readTheme());
  S.mode = 'letter';
  S.a = 4;
  S.b = 6;
  render();
  return { checks };
});
