// 感受可能性 · 开场讲解，平板速写版：分镜。《商场门口的转盘》
// 周末小敏陪妈妈逛商场，门口的转盘先别转：三件事里，有的一定发生、有的一定不发生、有的可能发生，也可能不发生。
// 回到家她和哥哥小杰掷骰子：点数和是 5 时继续掷、是 9 时停止掷，都是先数一数六个面，再比较可能性的大小。
// 片子分五块，每块讲完停下让学生做题（video.json 的 chapters、tasks）：
//   1 商场门口的转盘 → 选一选；2 三类事件 → 点一点；3 掷骰子游戏 → 填一填；4 可能性有大有小 → 点一点；5 小结。
// 凡是推一步的地方，纸面上写成推理的两行：∵ 一行、∴ 一行，讲解词也说「因为…所以…」。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 会转的转盘不走纸面的笔迹：引擎画完纸面以后调它的 draw(t, c)（和 2.4 的圆规同一个办法），
// 它先盖一张纸色的圆遮住纸上画好的转盘，再把转盘画在画布上，停下以后一直画到镜头挪走。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000）。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, rrect, ell } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const RAD = Math.PI / 180;
const kY = (k) => k * H; // 第 k 段在全片纸面上的纵坐标起点
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

timeline(script, timing);
const LINE = new Map(script.scenes.flatMap((sc) => sc.lines.map((ln) => [ln.id, ln])));
const SC = Object.fromEntries(script.scenes.map((sc) => [sc.id, sc.t0])); // 每一场开始的时刻，也就是翻到那一段纸的时刻
/** 全片里某句话说到某个词的时刻（秒） */
const at = (id, sub, nth = 0) => {
  const ln = LINE.get(id);
  let from = -1;
  for (let k = 0; k <= nth; k++) from = ln.text.indexOf(sub, from + 1);
  if (from < 0) throw new Error(`「${id}」里找不到「${sub}」`);
  return ln.t0 + ln.lead + Math.max(0, ln.dur - ln.lead - ln.tail) * ((from + sub.length * 0.55) / ln.text.length);
};
/** 某句话开始说、说完的时刻 */
const span = (id) => {
  const ln = LINE.get(id);
  const a = ln.t0 + ln.lead;
  return [a, a + ln.dur - ln.lead - ln.tail];
};

// 纸上的颜色：系统色（芥末黄垫在要紧的话下面，珊瑚色画强调的记号），其余是这一课自己的颜色
const C = { paper: '#f3eadb', graphite: '#43362e', light: '#a8998a', coral: '#dc6a4c', mustard: '#f1c04f' };
const COL = { slip: '#fbf7ee', green: '#8fc36b', white: '#fbf7ee' };
const CORAL = { layer: 'coral' };

/** 铅笔手写的字（Caveat） */
const tx = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, o);
/** 纸面上的中文（龙藏体） */
const zh = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, { f: 'ZH', cps: 2600, k: 0.82, ...o });
const ZH = { f: 'ZH' };
const width = (runs, size, o = {}) => textWidth(runs, size, o);
/** 以 xc 为中心写一行 */
const mid = (p, xc, y, size, runs, o = {}) => tx(p, xc - width(runs, size, o) / 2, y, size, runs, o);
const midZh = (p, xc, y, size, runs, o = {}) => zh(p, xc - width(runs, size, { f: 'ZH', ...o }) / 2, y, size, runs, o);
/** 色块：垫在一块的下面，往右下错开一点 */
const wash = (p, x, y, w, h, col, o = {}) => p.blob(rrect(x, y, w, h, 6), col, { dx: 7, dy: 6, ang: -0.35, sp: 12, a: 0.72, d: 0.45, ...o });
/** 珊瑚色的一圈 */
const loopR = (p, x, y, w, h, r, o = {}) => p.loop(rrect(x, y, w, h, r, 4), { w: 2.6, d: 0.5, ...CORAL, ...o });
/** 一张白纸片：错开的纸色块加一圈框 */
const card = (p, x, y, w, h, o = {}) => [p.blob(rrect(x + 5, y + 5, w - 10, h - 10, 8), COL.slip, { dx: 0, dy: 0, ang: 0, sp: 16, a: 0.8, d: o.fast ? 0.2 : 0.4 }), p.box(x, y, w, h, 10, { w: 2.4, d: o.fast ? 0.4 : 0.8 })];
/** 这一段的笔排成一条队：上一串画完才开下一串。返回这一串画完的时刻 */
const queue = (p) => {
  let last = -1;
  return (t0, items, o = {}) => {
    const s = Math.max(t0, last + 0.04);
    last = p.seq(s, items, o);
    return last;
  };
};

// ---------- 几何 ----------
/** 以 (cx, cy) 为中心、方向 a（度，数学的规矩：逆时针，y 向上）、半径 r 的点（返回画面坐标，y 向下） */
const P = (cx, cy, a, r) => [cx + Math.cos(a * RAD) * r, cy - Math.sin(a * RAD) * r];
const arcPts = (cx, cy, r, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => P(cx, cy, a0 + ((a1 - a0) * i) / n, r));
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---------- 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者手画的符号（字体子集里没有的 ∵、∴） ----------
const BEC = Symbol('bec');
const THR = Symbol('thr');
const isMark = (g) => [BEC, THR].includes(g);
/** ∵ 和 ∴：三个点（画实）。坐标是相对字号的比例：x 往右，y 从基线往上 */
const three = (p, x, y, s, pts, o = {}) => pts.map(([u, v]) => p.circle(x + s * u, y - s * v, s * 0.105, { w: s * 0.12, wob: 0.2, d: 0.05, ...o }));
/** 因为的记号 ∵：上面两个点，下面一个 */
const becSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.2, 0.66], [0.46, 0.66], [0.33, 0.3]], o);
/** 所以的记号 ∴：上面一个点，下面两个 */
const thrSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.33, 0.66], [0.2, 0.3], [0.46, 0.3]], o);
const mark = (g, p, x, y, s, o) => (g === BEC ? becSym(p, x, y, s, o) : g === THR ? thrSym(p, x, y, s, o) : tx(p, x, y, s, g, o));
const MARKW = { [BEC]: 0.8, [THR]: 0.8 }; // 手画的符号在一行里占多宽（字号的几倍；含着和后面那个字之间的空）
/** 一行式子：算出每一截的起点和整行的宽度 */
const row = (x0, parts, size) => {
  let x = x0;
  const xs = parts.map((g) => {
    const s = x;
    x += isMark(g) ? size * MARKW[g] : width(g, size);
    return s;
  });
  return { xs, w: x - x0 };
};
const CB = { f: 'CB' };
/** 一句混着字母、数字的话拆成几截：汉字（连着标点、空格）走龙藏体，字母和数字每个一截、走手写体。
 *  数字别留在龙藏体那一截里：中文子集里的数字没有骨架，排在一句末尾的那个永远画不出来 */
const runs = (s) =>
  s
    .split(/([A-Za-z0-9]+)/)
    .filter((t) => t)
    .map((t) => (/^[A-Za-z0-9]+$/.test(t) ? [...t].map((ch) => [ch, CB]) : [[t, ZH]]))
    .flat();
/** 一行里中文那几截按 3200 写（推理的一行中文多，按 2600 写赶不上下一句的「∴」），其余的截照写 */
const writeRow = (p, x0, y, size, parts, o = {}) => {
  const r = row(x0, parts, size);
  return parts.map((g, i) => (Array.isArray(g) && g[1] === ZH ? zh(p, r.xs[i], y, size, g, o.layer ? { cps: 3200, layer: o.layer } : { cps: 3200 }) : mark(g, p, r.xs[i], y, size, o)));
};
/** 推理的一行：∵ 或 ∴ 开头（lead 是 BEC 或 THR） */
const rline = (p, x0, y, size, lead, parts, o = {}) => writeRow(p, x0, y, size, [lead, ...parts], o);
/** 没有记号的一行（接着上一行往下说） */
const line = (p, x0, y, size, text, o = {}) => writeRow(p, x0, y, size, runs(text), o);

// ---------- 转盘（图 3-1）：十二格等分，从 12 点起顺时针是 黄、空、绿、空、绿、空、绿、空、绿、红、黄、空 ----------
const ORDER = ['黄', '-', '绿', '-', '绿', '-', '绿', '-', '绿', '红', '黄', '-'];
const WCOL = { 红: C.coral, 黄: C.mustard, 绿: COL.green };
const GROUPS = {};
ORDER.forEach((c, k) => {
  (GROUPS[c] = GROUPS[c] || []).push(k);
});
/** 第 k 格（从 12 点起顺时针数第 k 格，k 从 0 起）的多边形 */
const sector = (c, r, k, n = 8) => [[c[0], c[1]], ...arcPts(c[0], c[1], r, 90 - 30 * (k + 1), 90 - 30 * k, n)];
/** 某一种颜色的格子涂上颜色（col 是 红、黄、绿；'-' 是没涂色的格子，只铺一层淡淡的铅笔底） */
const sectorsOf = (p, c, r, col, o = {}) => {
  if (col === '-') return GROUPS['-'].map((k) => p.blob(sector(c, r - 2, k), C.light, { dx: 0, dy: 0, ang: 0, sp: 9, a: 0.18, d: o.fast ? 0.15 : 0.3 }));
  return GROUPS[col].map((k) => p.blob(sector(c, r - 2, k), WCOL[col], { dx: 0, dy: 0, ang: 0, sp: 9, a: 0.92, d: o.fast ? 0.25 : 0.5 }));
};
const PTR = (c, r) => [[c[0], c[1] - r + 36], [c[0] - 13, c[1] - r - 10], [c[0] + 13, c[1] - r - 10]];
const pointer = (p, c, r, o = {}) => [p.blob(PTR(c, r), C.coral, { dx: 0, dy: 0, ang: 0, sp: 6, a: 0.85, d: o.fast ? 0.1 : 0.2 }), p.loop(PTR(c, r), { w: 2.2, d: o.fast ? 0.1 : 0.2 })];
/** 纸上画的转盘：外圈、六条直径、指针、中心 */
const wheelLine = (p, c, r, o = {}) => [p.circle(c[0], c[1], r, { w: 2.6, d: o.fast ? 0.4 : 1.0 }), ...[0, 30, 60, 90, 120, 150].map((a) => p.pen([P(c[0], c[1], a, -r), P(c[0], c[1], a, r)], { w: 2, d: o.fast ? 0.12 : 0.28 })), ...pointer(p, c, r, o), p.circle(c[0], c[1], 5, { w: 3, d: 0.08 })];

const hsh = (a, b) => {
  let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** 会转的转盘：盖在纸上的转盘上面（先盖一张纸色的圆），转盘本体在画布上直接画。
 *  从 o.t0 起顺时针转 turns 圈再多 extra 度，d 秒里减速停下；停下以后一直画着，直到镜头挪到下一段。
 *  extra 是 150：指针最后停在 6 点到 7 点之间那一格，那一格没涂色。 */
const spinner = (p, c, r, o) => {
  const total = o.turns * 360 + o.extra;
  let g = null;
  // 纸面坐标换到画面上（和引擎的 toScreen 是同一个式子）
  const pt = (cam, x, y) => {
    const dx = (x - cam.x) * cam.z, dy = (y + p.page.y0 - cam.y) * cam.z, cs = Math.cos(cam.r), sn = Math.sin(cam.r);
    return [W / 2 + dx * cs - dy * sn, H / 2 + dx * sn + dy * cs];
  };
  const wob = (i, k) => (hsh(i, k) - 0.5) * 2.4; // 顶点上的小抖动（固定的，不随时间变）
  return {
    kind: 'burst',
    d: o.d,
    t0: 0,
    t1: 1e9,
    wx: [c[0], c[1] + p.page.y0],
    apply() {},
    draw(t, cam) {
      const u = clamp((t - o.t0) / o.d);
      const th = total * (1 - Math.pow(1 - u, 3));
      g = g || (g = document.getElementById('sk').getContext('2d'));
      const z = cam.z;
      const C0 = pt(cam, c[0], c[1]);
      const at2 = (a, rr) => pt(cam, c[0] + Math.cos(a * RAD) * rr, c[1] - Math.sin(a * RAD) * rr);
      g.save();
      // 盖住纸上画好的转盘：纸色的圆，边上渐隐
      const rg = g.createRadialGradient(C0[0], C0[1], (r + 3) * z, C0[0], C0[1], (r + 12) * z);
      rg.addColorStop(0, C.paper);
      rg.addColorStop(1, 'rgba(243,234,219,0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(C0[0], C0[1], (r + 12) * z, 0, Math.PI * 2);
      g.fill();
      // 转着的时候两侧几道风线
      if (u < 1) {
        g.strokeStyle = `rgba(220,106,76,${(0.55 * (1 - u)).toFixed(3)})`;
        g.lineWidth = 3 * z;
        g.lineCap = 'round';
        for (const [a0, a1] of [[150, 200], [-30, 20], [60, 100]]) {
          g.beginPath();
          for (let i = 0; i <= 10; i++) {
            const Q = at2(a0 + ((a1 - a0) * i) / 10, r + 16);
            if (i) g.lineTo(Q[0], Q[1]);
            else g.moveTo(Q[0], Q[1]);
          }
          g.stroke();
        }
      }
      // 十二格的颜色
      for (let k = 0; k < 12; k++) {
        const col = WCOL[ORDER[k]];
        if (!col) continue;
        const a0 = 90 - 30 * (k + 1) - th, a1 = 90 - 30 * k - th;
        g.globalAlpha = 0.86;
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(C0[0], C0[1]);
        for (let i = 0; i <= 8; i++) {
          const Q = at2(a0 + ((a1 - a0) * i) / 8, r + wob(k, i));
          g.lineTo(Q[0], Q[1]);
        }
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;
      // 十二条半径、外圈、中心
      g.strokeStyle = 'rgba(67,54,46,0.82)';
      g.lineWidth = 2 * z;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (let k = 0; k < 12; k++) {
        const Q = at2(90 - 30 * k - th, r);
        g.beginPath();
        g.moveTo(C0[0], C0[1]);
        g.lineTo(Q[0], Q[1]);
        g.stroke();
      }
      g.lineWidth = 2.6 * z;
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (360 * i) / 60;
        const Q = at2(a, r + wob(0, i));
        if (i) g.lineTo(Q[0], Q[1]);
        else g.moveTo(Q[0], Q[1]);
      }
      g.closePath();
      g.stroke();
      g.fillStyle = 'rgba(67,54,46,0.95)';
      g.beginPath();
      g.arc(C0[0], C0[1], 5 * z, 0, Math.PI * 2);
      g.fill();
      // 指针固定在上方
      const ptr = PTR(c, r).map(([x, y]) => pt(cam, x, y));
      g.beginPath();
      ptr.forEach((Q, i) => (i ? g.lineTo(Q[0], Q[1]) : g.moveTo(Q[0], Q[1])));
      g.closePath();
      g.fillStyle = C.coral;
      g.fill();
      g.strokeStyle = C.paper;
      g.lineWidth = 2 * z;
      g.stroke();
      g.restore();
    },
  };
};

// ---------- 骰子 ----------
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
/** 一个骰子面：(x, y) 是左上角，边长 s。col 是涂的颜色（得分增加涂绿、得分变成 0 涂珊瑚色），不涂就不传 */
const face = (p, x, y, s, n, col, o = {}) => {
  const c = [x + s / 2, y + s / 2], r = s * 0.27;
  return [
    ...(col ? [p.blob(rrect(x + 4, y + 4, s - 8, s - 8, s * 0.16), col, { dx: 0, dy: 0, ang: 0, sp: 7, a: col === COL.green ? 0.5 : 0.42, d: o.fast ? 0.12 : 0.25 })] : []),
    p.box(x, y, s, s, s * 0.18, { w: 2.4, d: o.fast ? 0.12 : 0.3 }),
    ...PIPS[n].map(([u, v]) => p.circle(c[0] + u * r, c[1] + v * r, s * 0.075, { w: s * 0.11, d: 0.04 })),
  ];
};
/** 还没掀开的面：一个问号 */
const faceHidden = (p, x, y, s, o = {}) => [p.box(x, y, s, s, s * 0.18, { w: 2.4, d: o.fast ? 0.12 : 0.3 }), tx(p, x + s / 2 - width('?', s * 0.5) / 2, y + s * 0.68, s * 0.5, '?', { layer: 'light', cps: 900 })];
/** 一排六个面：(x, y) 是第一面的左上角，边长 s，每面隔 pitch。
 *  faces 是掀开的面（不写就是全掀开），mark 是涂色的面，bad 为真时涂珊瑚色（得分变成 0），不然涂绿；sums 是每面下面写的点数和 */
const faceRow = (p, x, y, s, pitch, o = {}) => {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const n = i + 1, fx = x + i * pitch, on = o.mark && o.mark.includes(n);
    if (o.faces && !o.faces.includes(n)) out.push(...faceHidden(p, fx, y, s, o));
    else out.push(...face(p, fx, y, s, n, on ? (o.bad ? C.coral : COL.green) : null, o));
    if (o.sums && o.sums[i] !== null) out.push(tx(p, fx + s / 2 - width(String(o.sums[i]), 22) / 2, y + s + 28, 22, String(o.sums[i]), { layer: on && o.bad ? 'coral' : 'graph', cps: 1200 }));
  }
  return out;
};

// ---------- 口袋 ----------
const ball = (p, x, y, r, red, o = {}) => [p.blob(ell(x, y, r - 2, r - 2), red ? C.coral : COL.white, { dx: 0, dy: 0, ang: 0, sp: 5, a: red ? 0.7 : 0.9, d: o.fast ? 0.04 : 0.08 }), p.circle(x, y, r, { w: 2, d: o.fast ? 0.03 : 0.06 })];
/** 袋里的球排成几行：cols 每行几个，colors 是每个球的颜色（红、白），按行的顺序 */
const ballGrid = (p, cx, y, r, pitch, cols, colors, o = {}) =>
  colors.map((c, i) => ball(p, cx + ((i % cols) - (cols - 1) / 2) * pitch, y + (Math.floor(i / cols) - (colors.length > cols ? 0.5 : 0)) * pitch, r, c === '红', o)).flat();
/** 习题 3.1 第 1 题的口袋：8 个红球、2 个白球 */
const BAG85 = ['红', '白', '红', '红', '红', '红', '红', '白', '红', '红'];
/** 一个口袋：袋口左上角在 (x, y)，袋身宽 w；balls 是袋里的球 */
const bag = (p, x, y, w, balls, o = {}) => {
  const cx = x + w / 2, nw = w * 0.4, nh = w * 0.26, bh = w * 1.05, hw = (w / 2) * (o.wide ?? 1), sh = hw * 0.84; // hw 是袋身最宽处的半宽
  const body = [[cx - nw / 2, y + nh], [cx - sh, y + nh + bh * 0.2], [cx - hw, y + nh + bh * 0.52], [cx - sh, y + nh + bh * 0.84], [cx - w * 0.26, y + nh + bh], [cx + w * 0.26, y + nh + bh], [cx + sh, y + nh + bh * 0.84], [cx + hw, y + nh + bh * 0.52], [cx + sh, y + nh + bh * 0.2], [cx + nw / 2, y + nh]];
  return [p.pen(body, { w: 2.6, d: o.fast ? 0.25 : 0.6 }), p.pen([[cx - nw / 2 - 5, y + nh], [cx - nw / 2, y], [cx + nw / 2, y], [cx + nw / 2 + 5, y + nh]], { w: 2.4, d: o.fast ? 0.12 : 0.3 }), p.pen([[cx - nw / 2 - 4, y + nh * 0.62], [cx + nw / 2 + 4, y + nh * 0.5]], { ...CORAL, w: 2.6, d: o.fast ? 0.08 : 0.14 }), ...balls];
};

// ---------- 小结里的小图 ----------
const wheelIcon = (p, cx, cy, r, o = {}) => [p.blob(sector([cx, cy], r - 2, 2, 4), COL.green, { dx: 0, dy: 0, ang: 0, sp: 5, a: 0.7, d: 0.1 }), p.blob(sector([cx, cy], r - 2, 9, 4), C.coral, { dx: 0, dy: 0, ang: 0, sp: 5, a: 0.75, d: 0.1 }), ...wheelLine(p, [cx, cy], r, { fast: true })];
const flagIcon = (p, x, y, o = {}) => [p.pen([[x + 14, y - 70], [x + 14, y]], { w: 2, d: 0.16 }), p.pen([[x + 14, y - 68], [x + 58, y - 68], [x + 58, y - 40], [x + 14, y - 40]], { w: 2, d: 0.22 }), p.blob([[x + 16, y - 66], [x + 56, y - 66], [x + 56, y - 42], [x + 16, y - 42]], C.coral, { dx: 0, dy: 0, ang: 0, sp: 6, a: 0.5, d: 0.1 })];

const PAGES = [
  // 1 商场门口：课题；牌子上的规则；小票 110 元；转盘涂色；图例；前面的顾客转了一次，停在没涂色的格子；三件事
  {
    build(p) {
      const q = queue(p);
      const title = '感受可能性';
      const TW = width(title, 56, ZH);
      const WC = [1010, 250], R = 130; // 转盘的圆心和半径
      const LEG = [ // 图例三行：颜色、区域、购物券
        ['红', '红色区域 100 元'],
        ['黄', '黄色区域 50 元'],
        ['绿', '绿色区域 20 元'],
      ];
      const QS = ['指针一定落在红色区域吗？', '能获得 10 元的购物券吗？', '购物券一定不超过 100 元吗？'];
      q(0.3, [zh(p, 84, 86, 56, title, { cps: 1300 })], { until: 1.8 });
      q(1.9, [p.pen([[84, 98], [84 + TW, 97]], { ...CORAL, w: 3.2, d: 0.25 }), zh(p, 84 + TW + 40, 86, 44, '商场门口的转盘', { ...CORAL, cps: 2200 })], { gap: 0.04, until: at('l00', '门口') - 0.1 });
      // 门口的转盘：外圈、十二格、指针
      q(at('l00', '门口立着一个转盘') - 0.1, wheelLine(p, WC, R), { gap: 0.02, until: at('l00', '牌子上写着') + 0.4 });
      // 牌子：名字、规则
      q(at('l00', '牌子上写着') - 0.1, [...card(p, 84, 124, 516, 138), zh(p, 108, 170, 30, '商场抽奖')], { gap: 0.03, until: at('l00', '每购买') - 0.1 });
      q(at('l00', '每购买') - 0.1, [zh(p, 108, 226, 26, runs('每购买 100 元商品，就能转动一次。'))], { gap: 0.03, until: span('l00')[1] + 0.3 });
      // 小票：110 元，一次机会
      q(at('l01', '110 元') - 0.5, [...card(p, 640, 118, 200, 148), zh(p, 660, 150, 20, '小票'), tx(p, 660, 218, 56, '110', { cps: 900 }), zh(p, 660 + width('110', 56) + 6, 218, 26, '元'), zh(p, 660, 254, 22, '转动一次')], { gap: 0.03, until: at('l01', '得到一次机会') + 0.6 });
      // 涂色：红、黄、绿
      q(at('l01', '涂着红') - 0.1, sectorsOf(p, WC, R, '红'), { gap: 0.02, until: at('l01', '黄、绿') - 0.05 });
      q(at('l01', '黄、绿') - 0.05, sectorsOf(p, WC, R, '黄'), { gap: 0.02, until: at('l01', '绿三种') - 0.05 });
      q(at('l01', '绿三种') - 0.05, sectorsOf(p, WC, R, '绿'), { gap: 0.02, until: at('l01', '剩下的') + 0.4 });
      // 图例：指针落在哪种颜色，得多少购物券
      LEG.forEach(([col, text], i) => {
        const y = 334 + i * 46, x = 100;
        q(at('l02', ['红色', '黄色', '绿色'][i]) - 0.1, [p.blob(rrect(x, y - 19, 22, 22, 4), WCOL[col], { dx: 1, dy: 1, ang: 0, sp: 6, a: 0.85, d: 0.2 }), p.box(x, y - 19, 22, 22, 4, { w: 1.8, d: 0.2 }), zh(p, x + 36, y, 26, runs(text.split(' ')[0]))], { gap: 0.02, until: at('l02', ['100 元', '50 元', '20 元'][i]) - 0.1 });
        q(at('l02', ['100 元', '50 元', '20 元'][i]) - 0.1, [line(p, x + 36 + width(text.split(' ')[0], 26, ZH) + 14, y, 26, `${text.split(' ')[1]} 元`)], { gap: 0.02, until: at('l02', ['100 元', '50 元', '20 元'][i]) + 0.7 });
      });
      // 前面的顾客转了一下：转盘转起来，停在没涂色的格子（它不走笔迹，可是在队伍里占 3 秒，后面的笔迹等它停了再落）
      const tSpin = at('l03', '转了一下') - 0.25;
      q(tSpin, [spinner(p, WC, R, { t0: tSpin, d: 3.0, turns: 5, extra: 150 })], { gap: 0, until: tSpin + 3.1 });
      q(at('l03', '什么也没得到') - 0.2, [zh(p, 880, 424, 26, '什么也没得到')], { gap: 0.02, until: span('l03')[1] + 0.2 });
      // 轮到妈妈：说不准；先别转，想一想三件事
      q(at('l04', '谁也说不准') - 0.1, [mid(p, 1176, 426, 56, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: at('l04', '先别转') - 0.1 });
      q(at('l04', '先别转') - 0.1, card(p, 84, 450, 1116, 112), { gap: 0.03, until: at('l05', '指针一定') - 0.1 });
      QS.forEach((text, i) => {
        q(at('l05', ['指针一定', '能获得', '购物券一定'][i]) - 0.1, [tx(p, 108, 484 + i * 34, 24, String(i + 1), { ...CORAL, cps: 1200 }), zh(p, 140, 484 + i * 34, 26, runs(text))], { gap: 0.04, until: (i < 2 ? at('l05', ['能获得', '购物券一定'][i]) : span('l05')[1]) - 0.15 });
      });
      q(span('l05')[1], [loopR(p, 128, 484 + 34 - 28, width(runs(QS[1]), 26) + 24, 38, 8)], { gap: 0.05, until: span('l05')[1] + 1.2 });
      q(at('l06', '第二个') + 0.3, [mid(p, 1176, 548, 56, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l06')[1] + 0.3 });
    },
  },
  // 2 三类事件：三个框，每个框里是转盘前的一个问题、它的答案、叫什么；最后一张彩票，点一点放进哪一类
  {
    build(p) {
      const q = queue(p);
      const BX = [84, 462, 840], BW = 356, BY = 160, BH = 340; // 三个框：不可能事件、必然事件、随机事件
      const cols = [
        { q: '能获得 10 元的购物券吗？', a: '不能', rule: '规则里只有 100 元、50 元、20 元三种券', name: '不可能事件', def: '一定不会发生' },
        { q: '购物券一定不超过 100 元吗？', a: '一定', rule: '只有一次机会，最多 100 元', name: '必然事件', def: '一定会发生' },
        { q: '指针一定落在红色区域吗？', a: '不一定', rule: '可能落，也可能不落', name: '随机事件', def: '可能发生，也可能不发生' },
      ];
      const cx = (i) => BX[i] + BW / 2;
      q(SC.kinds + 0.3, [zh(p, 84, 72, 36, '三类事件', { cps: 1600 })], { until: at('l07', '答案是不能') - 0.2 });
      q(at('l07', '答案是不能') - 0.1, card(p, BX[0], BY, BW, BH), { gap: 0.03, until: at('l07', '规则里只有') - 0.3 });
      q(at('l07', '答案是不能') + 0.3, [midZh(p, cx(0), 212, 22, runs(cols[0].q))], { gap: 0.03, until: at('l07', '规则里只有') - 0.1 });
      q(at('l07', '规则里只有') + 0.2, [midZh(p, cx(0), 392, 20, runs(cols[0].rule))], { gap: 0.03, until: at('l07', '一定不会发生') - 0.1 });
      // 一定不会发生：答案用珊瑚色圈出来，写成大字
      q(at('l07', '一定不会发生') - 0.1, [wash(p, cx(0) - 60, 254, 120, 50, C.mustard, { a: 0.6 }), midZh(p, cx(0), 292, 40, cols[0].a)], { gap: 0.05, until: span('l07')[1] + 0.3 });
      // 「在一定条件下进行可重复试验时」：三个框共用的前提，写在上面，下面一条大括号
      q(at('l08', '在一定条件下') - 0.1, [zh(p, 84, 122, 26, runs('在一定条件下进行可重复试验时'))], { gap: 0.04, until: at('l08', '一定不会发生的事件') - 0.2 });
      q(at('l08', '一定不会发生的事件') - 0.1, [p.brace(84, 144, 1112, { h: 26, d: 1.2 })], { gap: 0.03, until: at('l08', '叫做不可能事件') - 0.1 });
      q(at('l08', '叫做不可能事件') - 0.1, [midZh(p, cx(0), 446, 30, '不可能事件', { ...CORAL, cps: 1600 })], { gap: 0.03, until: at('l08', '叫做不可能事件') + 0.9 });
      q(at('l08', '叫做不可能事件') + 0.9, [midZh(p, cx(0), 486, 22, runs(cols[0].def))], { gap: 0.03, until: span('l08')[1] + 0.3 });
      // 第三个问题：一定不超过 100 元 → 必然事件
      q(at('l09', '第三个问题') - 0.1, card(p, BX[1], BY, BW, BH), { gap: 0.03, until: at('l09', '妈妈只有一次机会') - 0.2 });
      q(at('l09', '第三个问题') + 0.4, [midZh(p, cx(1), 212, 22, runs(cols[1].q))], { gap: 0.03, until: at('l09', '妈妈只有一次机会') - 0.1 });
      q(at('l09', '妈妈只有一次机会') + 0.1, [midZh(p, cx(1), 392, 20, runs(cols[1].rule))], { gap: 0.03, until: at('l09', '购物券一定不超过') - 0.1 });
      q(at('l09', '购物券一定不超过') - 0.1, [wash(p, cx(1) - 60, 254, 120, 50, C.mustard, { a: 0.6 }), midZh(p, cx(1), 292, 40, cols[1].a)], { gap: 0.05, until: at('l09', '一定会发生的事件') - 0.2 });
      q(at('l09', '叫做必然事件') - 0.1, [midZh(p, cx(1), 446, 30, '必然事件', { ...CORAL, cps: 1600 })], { gap: 0.03, until: at('l09', '叫做必然事件') + 0.9 });
      q(at('l09', '叫做必然事件') + 0.9, [midZh(p, cx(1), 486, 22, runs(cols[1].def))], { gap: 0.03, until: span('l09')[1] + 0.3 });
      // 第一个问题：一定落在红色区域吗 → 不一定 → 随机事件
      q(at('l10', '第一个问题') - 0.1, card(p, BX[2], BY, BW, BH), { gap: 0.03, until: at('l10', '也可能落在') - 0.2 });
      q(at('l10', '第一个问题') + 0.4, [midZh(p, cx(2), 212, 22, runs(cols[2].q))], { gap: 0.03, until: at('l10', '也可能落在') - 0.1 });
      q(at('l10', '也可能落在') + 0.2, [midZh(p, cx(2), 392, 20, runs(cols[2].rule))], { gap: 0.03, until: at('l10', '可能发生、也可能不发生的事件') - 0.1 });
      q(at('l10', '可能发生、也可能不发生的事件') - 0.3, [wash(p, cx(2) - 70, 254, 140, 50, C.mustard, { a: 0.6 }), midZh(p, cx(2), 292, 40, cols[2].a)], { gap: 0.05, until: at('l10', '叫做随机事件') - 0.2 });
      q(at('l10', '叫做随机事件') - 0.1, [midZh(p, cx(2), 446, 30, '随机事件', { ...CORAL, cps: 1600 })], { gap: 0.03, until: at('l10', '叫做随机事件') + 0.9 });
      q(at('l10', '叫做随机事件') + 0.9, [midZh(p, cx(2), 486, 22, runs(cols[2].def))], { gap: 0.03, until: span('l10')[1] + 0.3 });
      // 判断的办法
      q(at('l11', '看条件给定以后') - 0.1, [zh(p, 84, 548, 26, runs('看条件给定以后：一定发生、一定不发生，还是两种可能都有。'))], { gap: 0.03, until: span('l11')[1] + 0.3 });
      // 彩票：该放进哪一类
      q(at('l12', '买一张彩票') - 0.1, [...card(p, 760, 66, 440, 48, { fast: true }), midZh(p, 980, 100, 26, runs('买一张彩票，中奖'))], { gap: 0.03, until: at('l12', '哪一类') - 0.1 });
      q(at('l12', '哪一类') - 0.1, [mid(p, 1240, 104, 40, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l12')[1] + 0.3 });
    },
  },
  // 3 掷骰子游戏：规则；小敏点数和是 5，再掷一次的六个面，五个面得分增加、一个面变成 0，推理；轮到小杰，点数和是 9
  {
    build(p) {
      const q = queue(p);
      const FX = 100, FS = 60, FP = 78; // 一排六个面：第一面的左上角、边长、间隔
      const RX = 600; // 右边一列推理的左端
      q(SC.dice + 0.3, [zh(p, 84, 72, 36, '掷骰子游戏', { cps: 1600 })], { until: at('l13', '小敏和哥哥小杰') - 0.2 });
      // 两个人的骰子
      q(at('l13', '小敏和哥哥小杰') - 0.1, [...face(p, 760, 104, 68, 3), midZh(p, 794, 196, 22, '小敏'), ...face(p, 872, 104, 68, 5), midZh(p, 906, 196, 22, '小杰')], { gap: 0.03, until: at('l13', '两人各掷') - 0.1 });
      // 规则
      q(at('l13', '两人各掷') - 0.1, [...card(p, 84, 96, 640, 120), zh(p, 108, 128, 24, runs('各掷一枚骰子，可以连续掷几次。'))], { gap: 0.03, until: at('l14', '点数和不超过') - 0.2 });
      q(at('l14', '点数和不超过') - 0.1, [zh(p, 108, 166, 24, runs('点数和不超过 10 时可以停止，得分就是点数和；'))], { gap: 0.03, until: at('l14', '超过 10') - 0.1 });
      q(at('l14', '超过 10') - 0.1, [zh(p, 108, 204, 24, runs('超过 10 时必须停止，得分是 0。'))], { gap: 0.03, until: span('l14')[1] + 0.3 });
      // 小敏：点数和是 5。再掷一次，先画出六个面
      q(at('l15', '小敏的点数和是') - 0.1, [zh(p, 84, 252, 24, runs('小敏 点数和是 5'))], { gap: 0.03, until: at('l15', '掷出 1、2、3、4、5') - 0.1 });
      q(at('l15', '掷出 1、2、3、4、5') - 0.1, faceRow(p, FX, 262, FS, FP, { mark: [] }), { gap: 0.02, until: at('l15', '点数和是 6 到 10') - 0.1 });
      // 掷出 1 到 5：涂绿，点数和是 6 到 10，得分增加
      q(at('l15', '点数和是 6 到 10') - 0.1, [...faceRow(p, FX, 262, FS, FP, { mark: [1, 2, 3, 4, 5] }).filter((m) => m.kind === 'color'), ...faceRow(p, FX, 262, FS, FP, { sums: [6, 7, 8, 9, 10, null] })], { gap: 0.02, until: at('l15', '掷出 6') - 0.1 });
      // 掷出 6：涂珊瑚色，点数和是 11，得分变成 0
      q(at('l15', '掷出 6') - 0.1, [...faceRow(p, FX, 262, FS, FP, { mark: [6], bad: true }).filter((m) => m.kind === 'color'), ...faceRow(p, FX, 262, FS, FP, { sums: [null, null, null, null, null, 11] })], { gap: 0.02, until: span('l15')[1] + 0.3 });
      // 推理：∵ 一行、∴ 一行，最后是决定
      q(at('l16', '得分增加的面有') - 0.1, [rline(p, RX, 268, 24, BEC, runs('得分增加的面有 5 个，'))], { gap: 0.04, until: at('l16', '得分变成 0 的面') - 0.1 });
      q(at('l16', '得分变成 0 的面') - 0.1, [line(p, RX + 24 * 0.8, 302, 24, '变成 0 的面只有 1 个，')], { gap: 0.04, until: at('l16', '掷出的点数不是') - 0.1 });
      q(at('l16', '掷出的点数不是') - 0.1, [rline(p, RX, 336, 24, THR, runs('不是 6 的可能性比是 6 的可能性大，'))], { gap: 0.04, until: at('l16', '小敏决定继续掷') - 0.1 });
      q(at('l16', '小敏决定继续掷') - 0.1, [wash(p, RX - 12, 358, 210, 38, C.mustard, { a: 0.65 }), rline(p, RX, 386, 26, THR, runs('小敏决定继续掷。'))], { gap: 0.04, until: span('l16')[1] + 0.3 });
      // 轮到小杰：点数和是 9，再掷一次的六个面还没掀开
      q(at('l17', '轮到小杰') - 0.1, [zh(p, 84, 440, 24, runs('小杰 点数和是 9'))], { gap: 0.03, until: at('l17', '再掷一次') - 0.1 });
      q(at('l17', '再掷一次') - 0.1, faceRow(p, FX, 450, FS, FP, { faces: [] }), { gap: 0.02, until: at('l17', '有几个面') - 0.1 });
      q(at('l17', '有几个面') - 0.1, [wash(p, RX - 12, 474, 450, 38, C.mustard, { a: 0.6 }), zh(p, RX, 502, 24, runs('再掷一次，有几个面会让得分变成 0？'))], { gap: 0.04, until: at('l17', '轮到你了') - 0.2 });
      q(at('l17', '轮到你了') - 0.1, [mid(p, 1150, 508, 56, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l17')[1] + 0.3 });
    },
  },
  // 4 5 个面：小杰的六个面画大一点，五个面涂珊瑚色、一个面涂绿；推理；两个人都是先数一数；随机事件发生的可能性有大有小
  {
    build(p) {
      const q = queue(p);
      const FX = 100, FY = 198, FS = 80, FP = 100; // 小杰那一排的六个面（比上一段大）
      const RX = 720; // 右边一列推理的左端
      q(SC.nine + 0.3, [zh(p, 84, 72, 36, '可能性有大有小', { cps: 1600 })], { until: at('l18', '5 个面') + 0.3 });
      // 上一段的结论写一行；小杰的一排标上名字
      q(SC.nine + 0.6, [line(p, 84, 134, 24, '小敏 点数和是 5：得分增加的面有 5 个，变成 0 的面只有 1 个，继续掷。', { cps: 3400 })], { gap: 0.03, until: at('l18', '掷出 2、3、4、5、6') - 0.3 });
      q(at('l18', '5 个面') - 0.1, [zh(p, 84, 186, 24, runs('小杰 点数和是 9'))], { gap: 0.03, until: at('l18', '掷出 2、3、4、5、6') - 0.1 });
      // 掷出 2 到 6：五个面涂上珊瑚色，点数和变成 11 到 15
      q(at('l18', '掷出 2、3、4、5、6') - 0.1, faceRow(p, FX, FY, FS, FP, { mark: [2, 3, 4, 5, 6], bad: true }), { gap: 0.015, until: at('l18', '11 到 15') + 0.3 });
      q(at('l18', '11 到 15') - 0.1, faceRow(p, FX, FY, FS, FP, { mark: [2, 3, 4, 5, 6], bad: true, sums: [null, 11, 12, 13, 14, 15] }), { gap: 0.015, until: at('l18', '只有掷出 1') - 0.1 });
      // 只有掷出 1：涂绿，点数和是 10，得分增加
      q(at('l18', '只有掷出 1') - 0.1, [face(p, FX, FY, FS, 1, COL.green), ...faceRow(p, FX, FY, FS, FP, { mark: [1], sums: [10, null, null, null, null, null] })], { gap: 0.02, until: span('l18')[1] + 0.3 });
      // 推理
      q(at('l19', '得分增加的面只有') - 0.1, [rline(p, RX, 210, 24, BEC, runs('得分增加的面只有 1 个，'))], { gap: 0.04, until: at('l19', '得分变成 0 的面') - 0.1 });
      q(at('l19', '得分变成 0 的面') - 0.1, [line(p, RX + 24 * 0.8, 246, 24, '变成 0 的面有 5 个，')], { gap: 0.04, until: at('l19', '掷出的点数是') - 0.1 });
      q(at('l19', '掷出的点数是') - 0.1, [rline(p, RX, 282, 24, THR, runs('是 1 的可能性比不是 1 的可能性小，'))], { gap: 0.04, until: at('l19', '小杰决定停止掷') - 0.1 });
      q(at('l19', '小杰决定停止掷') - 0.1, [wash(p, RX - 12, 306, 210, 38, C.mustard, { a: 0.65 }), rline(p, RX, 334, 26, THR, runs('小杰决定停止掷。'))], { gap: 0.04, until: span('l19')[1] + 0.3 });
      // 两个人都是先数一数；两行对照
      q(at('l20', '先数一数') - 0.1, [zh(p, 84, 392, 24, runs('两个人都是先数一数六个面里，对自己有利的有几个、不利的有几个，再比较可能性的大小。'))], { gap: 0.03, until: at('l20', '一般地') - 0.2 });
      q(at('l20', '一般地') + 0.2, [line(p, 84, 444, 24, '小敏：有利 5 个面、不利 1 个面，继续掷。'), line(p, 84, 482, 24, '小杰：有利 1 个面、不利 5 个面，停止掷。')], { gap: 0.06, until: span('l20')[1] + 0.2 });
      q(at('l20', '一般地') - 0.1, [wash(p, 76, 514, 560, 42, C.mustard, { a: 0.7 }), zh(p, 88, 546, 28, runs('随机事件发生的可能性是有大有小的。'))], { gap: 0.04, until: span('l20')[1] + 0.3 });
    },
  },
  // 5 比可能性的大小：回到转盘数格子；口袋 8 红 2 白；骰子 5 个面对 1 个面；五个口袋，点一点哪个摸到红球的可能性最大
  {
    build(p) {
      const q = queue(p);
      const WC = [300, 220], R = 110; // 小转盘
      const BG = [600, 100, 150]; // 大口袋：袋口左上角、袋身宽（整列往上收一点，下面要给五个小口袋的编号留地方）
      q(SC.size + 0.3, [zh(p, 84, 72, 36, '比较可能性的大小', { cps: 1600 })], { until: at('l21', '回到商场的转盘') - 0.1 });
      // 转盘：数格子
      q(at('l21', '回到商场的转盘') - 0.1, wheelLine(p, WC, R, { fast: true }), { gap: 0.02, until: at('l21', '红色 1 格') - 0.1 });
      q(at('l21', '红色 1 格') - 0.1, [...sectorsOf(p, WC, R, '红'), mid(p, 118, WC[1] - 30, 26, runs('红 1 格'))], { gap: 0.03, until: at('l21', '黄色 2 格') - 0.1 });
      q(at('l21', '黄色 2 格') - 0.1, [...sectorsOf(p, WC, R, '黄'), mid(p, 352, 100, 26, runs('黄 2 格'))], { gap: 0.03, until: at('l21', '绿色 4 格') - 0.1 });
      q(at('l21', '绿色 4 格') - 0.1, [...sectorsOf(p, WC, R, '绿'), mid(p, 466, WC[1] + 8, 26, runs('绿 4 格'))], { gap: 0.03, until: at('l21', '没涂色的 5 格') - 0.1 });
      q(at('l21', '没涂色的 5 格') - 0.1, [...sectorsOf(p, WC, R, '-'), mid(p, WC[0], 356, 22, runs('没涂色 5 格'))], { gap: 0.03, until: span('l21')[1] + 0.3 });
      // 落在哪一格都是随机事件，可能性的大小不一样
      q(at('l22', '可能性最大') - 0.1, [zh(p, 84, 392, 24, runs('落在没涂色的格子的可能性最大'))], { gap: 0.03, until: at('l22', '可能性最小') - 0.1 });
      q(at('l22', '可能性最小') - 0.1, [zh(p, 84, 428, 24, runs('落在红色区域的可能性最小'))], { gap: 0.03, until: span('l22')[1] + 0.3 });
      // 口袋：8 个红球、2 个白球
      const balls = ballGrid(p, BG[0] + BG[2] / 2, BG[1] + 150 * 0.26 + 150 * 1.05 * 0.62, 14, 27, 5, BAG85); // 8 个红球、2 个白球
      q(at('l23', '再看一个口袋') - 0.1, [...bag(p, ...BG, balls), zh(p, 520, 358, 22, runs('8 个红球、2 个白球'))], { gap: 0.02, until: at('l23', '红球有 8 个') - 0.2 });
      q(at('l23', '红球有 8 个') - 0.1, [rline(p, 520, 392, 22, BEC, runs('红球有 8 个，白球只有 2 个，'))], { gap: 0.04, until: at('l23', '摸到红球的可能性大') - 0.1 });
      q(at('l23', '摸到红球的可能性大') - 0.1, [rline(p, 520, 426, 22, THR, runs('摸到红球的可能性大。'))], { gap: 0.04, until: span('l23')[1] + 0.3 });
      // 五个口袋：各摸出一个球
      const MINI = [
        ['0', '10', Array(10).fill('白')],
        ['2', '8', ['白', '红', '白', '白', '红', '白', '白', '白', '白', '白']],
        ['5', '5', ['红', '白', '红', '白', '红', '白', '红', '白', '红', '白']],
        ['9', '1', ['红', '红', '红', '红', '红', '红', '红', '红', '红', '白']],
        ['10', '0', Array(10).fill('红')],
      ];
      q(at('l24', '比较可能性的大小') - 0.1, [faceRow(p, 770, 140, 44, 58, { mark: [1, 2, 3, 4, 5], fast: true }), ...faceRow(p, 770, 140, 44, 58, { mark: [6], bad: true, fast: true }).filter((m) => m.kind === 'color'), zh(p, 770, 222, 22, runs('不是 6：5 个面')), zh(p, 770, 256, 22, runs('是 6：1 个面'))], { gap: 0.02, until: at('l24', '各占多少') - 0.2 });
      // 看每一种结果各占多少
      q(at('l24', '比较可能性的大小') + 0.6, [zh(p, 820, 452, 22, runs('比较可能性的大小，'))], { gap: 0.03, until: at('l24', '转盘看格子数') - 0.1 });
      q(at('l24', '各占多少') - 0.1, [zh(p, 820, 484, 22, runs('看每一种结果各占多少：'))], { gap: 0.03, until: at('l24', '转盘看格子数') - 0.1 });
      q(at('l24', '转盘看格子数') - 0.1, [zh(p, 820, 516, 22, runs('转盘看格子数，口袋看球的个数，'))], { gap: 0.03, until: at('l24', '骰子看面数') - 0.1 });
      q(at('l24', '骰子看面数') - 0.1, [zh(p, 820, 548, 22, runs('骰子看面数。'))], { gap: 0.03, until: span('l24')[1] + 0.3 });
      // 五个口袋：各摸出一个球
      q(at('l25', '五个口袋') - 0.1, MINI.flatMap(([r, w, colors], i) => {
        const x = 96 + i * 150, by = 458; // 袋口左上角；袋身 76 高，球在 458 + 17 + 67 × 0.6 那一条
        return [...bag(p, x, by, 64, ballGrid(p, x + 32, by + 17 + 67 * 0.62, 6.5, 14, 5, colors, { fast: true }), { fast: true, wide: 1.22 }), tx(p, x + 4, by - 4, 18, `(${i + 1})`, { ...CORAL, cps: 1400 }), line(p, x - 10, 556, 20, `${r} 红 ${w} 白`)];
      }), { gap: 0.012, until: at('l25', '可能性最大的是哪个') - 0.3 });
      // 问题
      q(at('l25', '可能性最大的是哪个') - 0.1, [zh(p, 820, 380, 22, runs('哪个口袋摸到红球的可能性最大？'))], { gap: 0.03, until: at('l25', '轮到你了') - 0.2 });
      q(at('l25', '轮到你了') - 0.1, [mid(p, 1200, 386, 48, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l25')[1] + 0.3 });
    },
  },
  // 6 小结：三类事件（左框）；可能性有大有小，三样各看什么（右框）；接下来动手的四样
  {
    build(p) {
      const q = queue(p);
      q(SC.recap + 0.1, [p.box(84, 104, 560, 296, 16, { w: 2.4, d: 1.2 }), p.box(680, 104, 520, 296, 16, { w: 2.4, d: 1.2 })], { gap: 0.04, until: at('l26', '小结') + 0.5 }); // 两个框要走三秒多，一翻页就画
      q(at('l26', '小结') - 0.1, [zh(p, 84, 80, 40, '小结', { cps: 1600 })], { until: at('l26', '一定发生的是必然事件') - 0.2 });
      q(at('l26', '小结') + 0.4, [zh(p, 108, 150, 30, '三类事件'), zh(p, 108, 190, 22, runs('在一定条件下进行可重复试验时'), { cps: 3200 })], { gap: 0.04, until: at('l26', '一定发生的是必然事件') - 0.1 });
      q(at('l26', '一定发生的是必然事件') - 0.1, [zh(p, 108, 240, 26, runs('必然事件：一定发生'))], { gap: 0.03, until: at('l26', '一定不发生的是不可能事件') - 0.1 });
      q(at('l26', '一定不发生的是不可能事件') - 0.1, [zh(p, 108, 292, 26, runs('不可能事件：一定不发生'))], { gap: 0.03, until: at('l26', '随机事件') - 0.1 });
      q(at('l26', '随机事件') - 0.1, [zh(p, 108, 344, 26, runs('随机事件：可能发生，也可能不发生'))], { gap: 0.03, until: span('l26')[1] + 0.3 });
      q(at('l27', '可能性有大有小') - 0.1, [zh(p, 704, 150, 30, '可能性有大有小')], { until: at('l27', '转盘看格子数') - 0.15 });
      const items = [
        ['转盘看格子数', (x, y) => wheelIcon(p, x + 24, y - 24, 22)],
        ['口袋看球的个数', (x, y) => bag(p, x + 6, y - 48, 40, ballGrid(p, x + 26, y - 48 + 10 + 42 * 0.62, 4.5, 9, 5, BAG85, { fast: true }), { fast: true })],
        ['骰子看面数', (x, y) => face(p, x + 4, y - 46, 44, 5, COL.green, { fast: true })],
      ];
      items.forEach(([text, draw], i) => {
        const y = 226 + i * 56;
        q(at('l27', ['转盘看格子数', '口袋看球的个数', '骰子看面数'][i]) - 0.3, [...draw(704, y + 10), zh(p, 760, y, 26, runs(text))], { gap: 0.02, until: at('l27', ['口袋看球的个数', '骰子看面数', '占得多的可能性大'][i]) - 0.1 });
      });
      q(at('l27', '占得多的可能性大') - 0.1, [wash(p, 694, 352, 250, 38, C.mustard, { a: 0.65 }), zh(p, 704, 380, 26, runs('占得多的可能性大。'))], { gap: 0.03, until: span('l27')[1] + 0.3 });
      // 做决定之前先数一数
      q(at('l28', '先数一数') - 0.1, [wash(p, 74, 420, 560, 38, C.mustard, { a: 0.6 }), zh(p, 84, 448, 26, runs('做决定之前先数一数，再用因为、所以说出理由。'))], { gap: 0.03, until: at('l28', '接下来') - 0.2 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      const names = ['抽奖转盘', '掷一掷', '分一分', '可能性闯关'];
      const cues = ['转一转转盘', '掷一掷', '分一分', '闯关'].map((s) => at('l28', s));
      const pos = [[120, 540], [400, 540], [660, 540], [930, 540]];
      const icon = [
        (x, y) => wheelIcon(p, x + 24, y - 24, 22),
        (x, y) => face(p, x + 4, y - 46, 44, 5, COL.green),
        // 分一分：三张卡片
        (x, y) => [p.box(x + 26, y - 40, 30, 38, 4, { layer: 'light', w: 2, d: 0.14 }), p.box(x + 14, y - 44, 30, 38, 4, { layer: 'light', w: 2, d: 0.14 }), p.box(x + 2, y - 48, 30, 38, 4, { w: 2.2, d: 0.18 })],
        (x, y) => flagIcon(p, x, y),
      ];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, x + 80, y - 14, 26, names[i])], { gap: 0.02, until: cues[i] + 0.8 });
      });
    },
  },
];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去。每一段的字都不少，都不推近。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  [0.0, 0, 640, 360, 1.0, -0.6],
  [SC.kinds - 0.2, 0, 640, 360, 1.0, 0.6],
  [SC.kinds + 0.3, 1, 640, 360, 1.0, -0.6, 'g'],
  [SC.dice - 0.2, 1, 640, 360, 1.0, 0.6],
  [SC.dice + 0.3, 2, 640, 360, 1.0, -0.6, 'g'],
  [SC.nine - 0.2, 2, 640, 360, 1.0, 0.6],
  [SC.nine + 0.3, 3, 640, 360, 1.0, -0.6, 'g'],
  [SC.size - 0.2, 3, 640, 360, 1.0, 0.6],
  [SC.size + 0.3, 4, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap - 0.2, 4, 640, 360, 1.0, 0.6],
  [SC.recap + 0.3, 5, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap + 60.0, 5, 640, 360, 1.0, 0.6],
].map(([t, k, x, y, z, r, e]) => ({ t, x, y: kY(k) + y, z, r, k: e }));

const sk = createSketch({
  W,
  H,
  frame: document.getElementById('frame'),
  pages: PAGES.map((pg, k) => ({
    build(p) {
      try {
        pg.build(p);
      } catch (e) {
        throw new Error(`第 ${k + 1} 段分镜出错：${e && e.stack}`); // 报错带上是哪一段，不然只有一行压缩过的堆栈
      }
    },
  })),
  cam: CAM,
  fonts: ZH_FONTS,
  glyphs: ZH_GLYPHS,
});
// 共用舞台只管时间轴、字幕和片头片尾：每一场把全片的时刻交给速写引擎去画
const scenes = script.scenes.map((sc) => ({ id: sc.id, make: () => ({ update(local) { sk.render(sc.t0 + local); return ''; } }) }));
sk.ready
  .then(() => {
    start({ script, timing, scenes });
    window.__sketch = sk;
  })
  .catch((e) => {
    // 纸没建起来：把原因放在页面上，截图脚本能看到（不然舞台一直不就绪，又没有报错）
    console.error('速写的纸没建起来：', e);
    window.__skErr = String((e && e.stack) || e);
  });
