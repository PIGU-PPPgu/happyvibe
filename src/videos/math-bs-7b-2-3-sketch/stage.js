// 平行线的性质 · 开场讲解，平板速写版：分镜。《灯往哪边照》
// 你是守塔人。船长的电报说灯塔在他的北偏西 48°，灯要照向船，先得算出船在灯塔的哪一边（课本问题解决第 7 题）。
// 片子分六块，每块讲完停下让学生做题（video.json 的 chapters、tasks），块和块之间靠海图上的三条线 a、b、c 串起来：
//   1 一封电报（夜里、电报、海图上的角）→ 点一点；2 量一量（八个角，同位角相等）→ 填数；
//   3 灯往哪边照（同位角加对顶角，推出内错角相等）→ 选一选；
//   4 别用反了（132° 是同旁内角那个角；从同位角推出互补；性质和判定方向相反）→ 选一选；
//   5 一道例题（例 3：两组平行线，先求 ∠3 再求 ∠2）→ 填数；6 灯亮了（转过灯、船长的回电、小结）。
// 凡是推一步的地方，纸面上写成推理的两行：∵ 一行（已知）、∴ 一行（右边小字是理由），讲解词也说成「因为…所以…，理由是…」。
// 画面引擎和各种笔的用法见 ../_shared/sketch/engine.js（平板速写风格包）。
// 每一段按「这一段的纸面坐标」写（x 0..1280，y 0..720）；左下角是字幕条（画面上 y > 572、x < 1000），推近的那几段按推近后的画面算。
// 只有一支笔：每一段里排成一条队落笔（queue），上一串没画完不开下一串；每一串最晚在 until 之前画完，赶不上就整体加快。
import { start, timeline } from '../_shared/lib.js';
import { createSketch, textWidth, bez, rrect, ell } from '../_shared/sketch/engine.js';
import ZH_FONTS from './fonts.js'; // 这支片纸面上的中文：龙藏体子集和字形骨架，由 sketch_fonts.py 按 page-zh.txt 生成
import ZH_GLYPHS from './glyphs.js';
import script from './video.json';
import timing from './timing.json';

const W = 1280;
const H = 720;
const RAD = Math.PI / 180;
const kY = (k) => k * H; // 第 k 段在全片纸面上的纵坐标起点
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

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
const COL = { sea: '#a9c4cf', rock: '#d9cbb8', hull: '#cbb8dc', sheet: '#efd58a', slip: '#fbf7ee' };
const CORAL = { layer: 'coral' };

/** 铅笔手写的字（Caveat） */
const tx = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, o);
/** 纸面上的中文（龙藏体） */
const zh = (p, x, y, size, runs, o = {}) => p.text(x, y, size, runs, { f: 'ZH', cps: 2600, k: 0.82, ...o });
const ZH = { f: 'ZH' };
const width = (runs, size, o = {}) => textWidth(runs, size, o);
/** 以 xc 为中心写一行 */
const mid = (p, xc, y, size, runs, o = {}) => tx(p, xc - width(runs, size, o) / 2, y, size, runs, o);
/** 色块：垫在一块的下面，往右下错开一点 */
const wash = (p, x, y, w, h, col, o = {}) => p.blob(rrect(x, y, w, h, 6), col, { dx: 7, dy: 6, ang: -0.35, sp: 12, a: 0.72, d: 0.45, ...o });
/** 珊瑚色的一圈 */
const loopR = (p, x, y, w, h, r, o = {}) => p.loop(rrect(x, y, w, h, r, 4), { w: 2.6, d: 0.5, ...CORAL, ...o });
/** 这一段的笔排成一条队：上一串画完才开下一串。返回这一串画完的时刻 */
const queue = (p) => {
  let last = -1;
  return (t0, items, o = {}) => {
    const s = Math.max(t0, last + 0.04);
    last = p.seq(s, items, o);
    return last;
  };
};

// ---------- 几何：纸面上的角按数学的规矩算（y 向上是正的） ----------
/** 以 (cx, cy) 为中心、方向 a（度）、半径 r 的点 */
const P = (cx, cy, a, r) => [cx + Math.cos(a * RAD) * r, cy - Math.sin(a * RAD) * r];
/** 从 a0 逆时针转到 a1 的一段弧上的点 */
const arcPts = (cx, cy, r, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => P(cx, cy, a0 + ((a1 - a0) * i) / n, r));
const arc = (p, cx, cy, r, a0, a1, o = {}) => p.pen(arcPts(cx, cy, r, a0, a1), { w: 2.2, ta: 0.1, tb: 0.1, ...o });
/** 一个点：小圈画实一点 */
const dot = (p, x, y, o = {}) => p.circle(x, y, 5, { w: 4, ...o });
/** 扇形：从 a0 逆时针转到 a1 的一块颜色 */
const wedge = (p, cx, cy, r, a0, a1, col, o = {}) => p.blob([[cx, cy], ...arcPts(cx, cy, r, a0, a1, 24)].reverse(), col, { dx: 0, dy: 0, sp: 10, ...o });
/** 平行的记号：在线上一点 (x, y)、朝着方向 a 的小箭头 */
const chev = (p, x, y, a, o = {}) => {
  const u = [Math.cos(a * RAD), -Math.sin(a * RAD)], n = [-u[1], u[0]];
  return p.pen([[x - u[0] * 16 + n[0] * 8, y - u[1] * 16 + n[1] * 8], [x, y], [x - u[0] * 16 - n[0] * 8, y - u[1] * 16 - n[1] * 8]], { w: 2.6, ta: 0.05, tb: 0.05, ...o });
};
/** 角的编号：c 是顶点，a 是平分线的方向，r 是离顶点多远；字的心落在那个点上 */
const num = (p, c, a, r, s, size = 36, o = {}) => mid(p, P(c[0], c[1], a, r)[0], P(c[0], c[1], a, r)[1] + size * 0.36, size, String(s), { cps: 1400, ...o });
/** 以 (x, y) 为顶点、从竖直向下起逆时针（往右、往上）转过的方向 a 度的点 */
const fromSouth = (x, y, a, r) => [x + Math.sin(a * RAD) * r, y + Math.cos(a * RAD) * r];

// 式子里的一行：每一截是字（字符串，或几段 [字, 样式]），或者手画的符号（字体子集里没有的 ∠、∥、°、∵、∴）
const ANG = Symbol('ang');
const PAR = Symbol('par');
const DEG = Symbol('deg');
const BEC = Symbol('bec');
const THR = Symbol('thr');
const isMark = (g) => g === ANG || g === PAR || g === DEG || g === BEC || g === THR;
/** 角的记号 ∠：顶点在左下，横着一条边，斜着一条边。x 是这一截的左端，y 是基线，s 是字号 */
const angSym = (p, x, y, s, o = {}) => [
  p.pen([[x + s * 0.06, y], [x + s * 0.78, y]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }),
  p.pen([[x + s * 0.06, y], [x + s * 0.56, y - s * 0.6]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.12, ...o }),
];
/** 平行的记号 ∥：两条往右斜的短线 */
const parSym = (p, x, y, s, o = {}) => [p.pen([[x + s * 0.16, y], [x + s * 0.36, y - s * 0.7]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o }), p.pen([[x + s * 0.4, y], [x + s * 0.6, y - s * 0.7]], { w: 3.2, ta: 0.15, tb: 0.15, d: 0.1, ...o })];
/** 度的记号 °：一个小圈 */
const degSym = (p, x, y, s, o = {}) => p.circle(x + s * 0.18, y - s * 0.62, s * 0.075, { w: 2.4, ta: 0.1, tb: 0.1, ...o });
/** ∵ 和 ∴：三个点（画实）。坐标是相对字号的比例：x 往右，y 从基线往上 */
const three = (p, x, y, s, pts, o = {}) => pts.map(([u, v]) => p.circle(x + s * u, y - s * v, s * 0.085, { w: s * 0.1, wob: 0.2, d: 0.05, ...o }));
/** 因为的记号 ∵：上面两个点，下面一个 */
const becSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.2, 0.66], [0.46, 0.66], [0.33, 0.3]], o);
/** 所以的记号 ∴：上面一个点，下面两个 */
const thrSym = (p, x, y, s, o = {}) => three(p, x, y, s, [[0.33, 0.66], [0.2, 0.3], [0.46, 0.3]], o);
const mark = (g, p, x, y, s, o) => (g === ANG ? angSym(p, x, y, s, o) : g === PAR ? parSym(p, x, y, s, o) : g === DEG ? degSym(p, x, y, s, o) : g === BEC ? becSym(p, x, y, s, o) : g === THR ? thrSym(p, x, y, s, o) : tx(p, x, y, s, g, o));
const MARKW = { [ANG]: 0.9, [PAR]: 0.62, [DEG]: 0.32, [BEC]: 0.8, [THR]: 0.8 }; // 手画的符号在一行里占多宽（字号的几倍；∵ ∴ 含着和后面那个字之间的空）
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
/** 按排好的起点，把第 from 到第 to 截写出来 */
const write = (p, x0, y, size, parts, o = {}, from = 0, to = parts.length) => {
  const r = row(x0, parts, size);
  return parts.slice(from, to).map((g, i) => mark(g, p, r.xs[from + i], y, size, o));
};
/** 一行的正中在 xc */
const midRow = (p, xc, y, size, parts, o) => write(p, xc - row(0, parts, size).w / 2, y, size, parts, o);
/** 几度的度数：48° */
const deg = (n) => [String(n), DEG];
/** ∠n */
const An = (n) => [ANG, String(n)];
/** 推理的一行：∵ 或 ∴ 开头（lead 是 BEC 或 THR）；why 是理由，小一号写在括号里，接在这一行的右边 */
/** 一行里中文那几截按 3200 写（推理的一行中文多，按 2600 写赶不上下一句的「∴」），其余的截照 write */
const writeRow = (p, x0, y, size, parts, o = {}) => {
  const r = row(x0, parts, size);
  return parts.map((g, i) => (Array.isArray(g) && g[1] === ZH ? zh(p, r.xs[i], y, size, g, o.layer ? { cps: 3200, layer: o.layer } : { cps: 3200 }) : mark(g, p, r.xs[i], y, size, o)));
};
const rline = (p, x0, y, size, lead, parts, why, o = {}) => {
  const head = [lead, ...parts];
  const out = writeRow(p, x0, y, size, head, o);
  if (why) out.push(zh(p, x0 + row(x0, head, size).w + size * 0.2, y, Math.round(size * 0.72), `（${why}）`, { cps: 3200, ...(o.layer ? { layer: o.layer } : {}) }));
  return out;
};

// ---------- 夜里的海：灯塔、船、海鸥、电报纸 ----------
/** 海面：水平线下面一块淡蓝，几道浪 */
const sea = (p, x0 = 60, x1 = 1220, y = 450, k = 1) => [
  p.blob([[x0, y], [x1, y], [x1, 552], [x0, 552]], COL.sea, { dx: 0, dy: 0, ang: 0, sp: 14, a: 0.42, d: 0.5 * k }),
  p.pen([[x0, y], [x1, y]], { layer: 'light', w: 2.2, d: 0.5 * k }),
  ...[[130, 498], [410, 524], [560, 484], [790, 512], [1080, 490], [1150, 534]].slice(0, k < 1 ? 4 : 6).map(([x, yy], i) => p.pen([[x, yy], [x + 18, yy - 7], [x + 36, yy], [x + 54, yy - 7], [x + 72, yy]], { layer: 'light', w: 2, d: (0.18 + (i % 3) * 0.04) * k })),
];
/** 灯塔：塔底在 (x, base)，灯室的灯在 (x, lampY)。返回画它的那几笔 */
const lighthouse = (p, x, base, lampY, o = {}) => {
  const D = (v) => v * (o.k ?? 1); // 各笔的时长：赶时间的那几段整体加快
  const roomB = lampY + 23, roomT = lampY - 23, towerT = roomB + 4, hgt = base - towerT;
  const hw = (y) => 19 + 15 * ((y - towerT) / hgt); // 塔身在 y 处的半宽（上窄下宽）
  const band = (y0, y1) => [[x - hw(y0), y0], [x + hw(y0), y0], [x + hw(y1), y1], [x - hw(y1), y1]];
  return [
    p.blob([[x - 72, base], [x + 72, base], [x + 88, base + 28], [x - 88, base + 28]], COL.rock, { dx: 0, dy: 0, ang: 0, a: 0.6, d: D(0.3) }),
    p.pen([[x - 88, base + 28], [x - 72, base], [x + 72, base], [x + 88, base + 28]], { w: 2.2, d: D(0.4) }),
    p.pen([[x - hw(base), base], [x - hw(towerT), towerT], [x + hw(towerT), towerT], [x + hw(base), base], [x - hw(base), base]], { w: 2.8, d: D(0.9) }),
    p.blob(band(towerT + 37, towerT + 69), C.coral, { dx: 0, dy: 0, ang: 0, a: 0.7, d: D(0.2) }),
    p.blob(band(towerT + 112, towerT + 144), C.coral, { dx: 0, dy: 0, ang: 0, a: 0.7, d: D(0.2) }),
    p.box(x - 30, roomB, 60, 12, 3, { w: 2.4, d: D(0.3) }),
    p.box(x - 18, roomT, 36, 46, 3, { w: 2.4, d: D(0.3) }),
    p.pen([[x - 24, roomT], [x, roomT - 32], [x + 24, roomT]], { w: 2.6, d: D(0.3) }),
    p.box(x - 8, base - 36, 16, 36, 6, { w: 2.2, d: D(0.25) }),
  ];
};
const lampGlow = (p, x, y, o = {}) => p.circle(x, y, 12, { w: 2.2, d: 0.2, ...o });
/** 小船：(x, y) 是吃水线正中。桅杆另画（它指着正北） */
const boat = (p, x, y, o = {}) => [
  p.blob([[x - 60, y], [x + 60, y], [x + 44, y + 26], [x - 44, y + 26]], COL.hull, { dx: 0, dy: 0, ang: 0, a: 0.6, d: 0.3 }),
  p.pen([[x - 60, y], [x + 60, y], [x + 44, y + 26], [x - 44, y + 26], [x - 60, y]], { w: 2.6, d: 0.6, ...o }),
  p.box(x + 14, y - 18, 24, 18, 3, { w: 2.2, d: 0.3 }),
];
/** 海鸥：朝右站着，(x, y) 是脚 */
const gull = (p, x, y, s = 1, o = {}) => [
  p.pen(ell(x, y - 14 * s, 24 * s, 13 * s, 0, 0, Math.PI * 2, 40), { w: 2.4, d: 0.35, ...o }),
  p.pen([[x - 22 * s, y - 18 * s], [x - 34 * s, y - 10 * s], [x - 20 * s, y - 9 * s]], { w: 2.2, d: 0.12, ...o }),
  p.pen(bez([x - 10 * s, y - 16 * s], [x - 4 * s, y - 30 * s], [x + 10 * s, y - 28 * s], [x + 12 * s, y - 14 * s]), { w: 2.2, d: 0.3, ...o }),
  p.circle(x + 24 * s, y - 30 * s, 9 * s, { w: 2.4, d: 0.3, ...o }),
  p.pen([[x + 32 * s, y - 32 * s], [x + 45 * s, y - 27 * s], [x + 32 * s, y - 24 * s]], { ...CORAL, w: 2.4, d: 0.12, ...o }),
  p.circle(x + 26 * s, y - 32 * s, 2, { w: 3.4, d: 0.08, ...o }),
  p.pen([[x - 4 * s, y - 3 * s], [x - 4 * s, y]], { w: 2, d: 0.06, ...o }),
  p.pen([[x + 5 * s, y - 3 * s], [x + 5 * s, y]], { w: 2, d: 0.06, ...o }),
];
/** 电报纸：圆角框、一张更白的纸、左上角一小块珊瑚色的签 */
const slip = (p, x, y, w, h) => [
  p.blob(rrect(x + 4, y + 4, w - 8, h - 8, 8), COL.slip, { dx: 0, dy: 0, ang: 0, sp: 16, a: 0.75, d: 0.35 }),
  p.box(x, y, w, h, 8, { w: 2.4, d: 0.7 }),
  p.blob(rrect(x + 22, y - 18, 84, 36, 6), C.coral, { dx: 2, dy: 2, ang: 0, a: 0.75, d: 0.25 }),
  zh(p, x + 40, y + 10, 28, '电报'),
];

// ---------- 光柱：灯亮起来往哪边照 ----------
// 引擎只在合成完纸面以后调 kind 为 burst 的笔迹的 draw(t, c)，这里借它画会动的光柱（纸上的笔迹是一笔一笔画出来的，光柱是转过去的）
let SK_CTX = null;
/** 从灯 apex 往外照的一道光：方向从「竖直向下」起往右（东）转 a 度；从 a0 转到 a1 用 sweep 秒（排笔的队伍只等这么久），转完停住，一直亮到 end 这个时刻 */
const beam = (p, sweep, apex, a0, a1, len, end) => ({
  kind: 'burst',
  d: sweep,
  t0: 0,
  y0: p.page.y0, // 这一段纸面在全片纸面上的纵坐标起点（引擎按全片的纸面坐标查笔迹出没出界）
  wx: [apex[0], apex[1] + p.page.y0],
  apply() {},
  get t1() {
    return end;
  },
  draw(t, c) {
    const g = SK_CTX || (SK_CTX = document.getElementById('sk').getContext('2d'));
    const u = eio((t - this.t0) / this.d);
    const a = lerp(a0, a1, u) * RAD;
    const half = 10 * RAD; // 光柱张开的一半角度
    // 纸面坐标换到画面上（和引擎的 toScreen 是同一个式子）
    const y0 = this.y0;
    const pt = (ang, r, k = 0) => {
      const X = apex[0] + Math.sin(ang) * r, Y = apex[1] + y0 + Math.cos(ang) * r;
      const dx = (X - c.x) * c.z, dy = (Y - c.y) * c.z, cs = Math.cos(c.r), sn = Math.sin(c.r);
      return [W / 2 + dx * cs - dy * sn + k, H / 2 + dx * sn + dy * cs];
    };
    const edge = Array.from({ length: 9 }, (_, i) => pt(a - half + (2 * half * i) / 8, len, Math.sin(t * 1.7 + i * 1.3) * 1.5));
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = 'rgba(241,192,79,0.36)';
    g.beginPath();
    g.moveTo(...pt(a, 0));
    edge.forEach((q) => g.lineTo(...q));
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(241,192,79,0.3)';
    g.beginPath();
    g.moveTo(...pt(a, 0));
    [pt(a - half * 0.32, len), pt(a + half * 0.32, len)].forEach((q) => g.lineTo(...q));
    g.closePath();
    g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(168,153,138,0.9)';
    g.lineWidth = 1.8;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(...pt(a, 0));
    g.lineTo(...edge[0]);
    g.moveTo(...pt(a, 0));
    g.lineTo(...edge[edge.length - 1]);
    g.stroke();
    g.restore();
  },
});

// ---------- 海图上的三条线：a 是灯塔的南北线，b 是船的南北线，c 是连线 ----------
const PA = [380, 180]; // 灯塔在 a 上的点
const QB = [670, 441]; // 船在 b 上的点
const BIS = { 1: [PA, 114], 2: [PA, 204], 3: [PA, 24], 4: [PA, 294], 5: [QB, 114], 6: [QB, 204], 7: [QB, 24], 8: [QB, 294] }; // 每个角的平分线
const RAY = { 1: [90, 138], 2: [138, 270], 3: [318, 450], 4: [270, 318], 5: [90, 138], 6: [138, 270], 7: [318, 450], 8: [270, 318] }; // 每个角的两条边
const C0 = [268.5, 79.6], C1 = [692.3, 461.1]; // 截线 c 的两头（过 PA、QB，从左上到右下）
// 八个角细弧的半径：相邻的角半径不同，四段弧不会连成一个圈；粗的强调弧画在 40，编号写在 62。
// ∠8 的编号朝下，写近一点（56），再远就压到字幕条
const AR = { 1: 32, 2: 40, 3: 40, 4: 32, 5: 32, 6: 40, 7: 40, 8: 32 };
const LR = (n) => (n === 8 ? 56 : 62);
// 扇形的半径取 66：∠6、∠8 的扇形往下伸到 y 507，再长就压到字幕条了
const hwedge = (p, n, col, r = 66, o = {}) => wedge(p, BIS[n][0][0], BIS[n][0][1], r, RAY[n][0], RAY[n][1], col, { a: 0.3, d: 0.25, ...o });
// 强调的粗弧贴着顶点画在 40：放在 62 会从编号上穿过去
const harc = (p, n, o = {}) => arc(p, BIS[n][0][0], BIS[n][0][1], 40, RAY[n][0], RAY[n][1], { w: 2.8, d: 0.3, ...o });
/** 八个角的图：两条竖着的平行线、一条截线、八个角的弧和编号 */
const eightBase = (p, fast) => [
  p.pen([[PA[0], 60], [PA[0], 470]], { w: 3, d: fast ? 0.4 : 0.9 }),
  tx(p, 394, 92, 40, 'a'),
  p.pen([[QB[0], 60], [QB[0], 470]], { w: 3, d: fast ? 0.4 : 0.9 }),
  tx(p, 684, 92, 40, 'b'),
  p.pen([C0, C1], { w: 3, d: fast ? 0.4 : 0.9 }),
  tx(p, 246, 84, 40, 'c'),
  ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [arc(p, BIS[n][0][0], BIS[n][0][1], AR[n], RAY[n][0], RAY[n][1], { w: 2, d: 0.16 }), num(p, BIS[n][0], BIS[n][1], LR(n), n, 34, { cps: 2600 })]),
];
/** 度数写在角里面 */
const valAt = (p, n, d, r, size = 36, ang, o = {}) => {
  const [x, y] = P(BIS[n][0][0], BIS[n][0][1], ang ?? BIS[n][1], r);
  return midRow(p, x, y + size * 0.36, size, deg(d), { cps: 1200, ...o });
};

// 十一段纸：夜里的灯塔、海图、八个角、灯往哪边照、海鸥的主意、同旁内角、从同位角推出互补、性质和判定、例 3、转过灯、小结
const PAGES = [
  // 1 夜里：课题；海、灯塔、船、电报纸；海鸥落在灯上
  {
    build(p) {
      const q = queue(p);
      const LX = 300, BASE = 450, LAMPY = 218; // 灯塔比别处矮一点，屋顶上的海鸥不压着课题
      const title = '平行线的性质';
      const TW = width(title, 56, ZH);
      q(0.3, [zh(p, 84, 86, 56, title, { cps: 1300 })], { until: 1.6 });
      q(1.7, [p.pen([[84, 98], [84 + TW, 97]], { ...CORAL, w: 3.2, d: 0.25 }), zh(p, 84 + TW + 40, 86, 44, '灯往哪边照', { ...CORAL, cps: 2200 })], { gap: 0.04, until: at('l00', '海上有雾') - 0.15 });
      q(at('l00', '海上有雾') - 0.1, sea(p, 60, 1220, BASE), { gap: 0.03, until: at('l00', '海上有雾') + 1.5 });
      q(at('l00', '海上有雾') + 1.5, [372, 398].map((y, i) => p.pen([[380 + i * 30, y], [520, y - 12], [660, y + 2], [800, y - 10], [950 - i * 30, y + 4]], { layer: 'light', w: 2, d: 0.45 })).flat(), { gap: 0.03, until: at('l00', '守塔人') - 0.1 });
      q(at('l00', '守塔人') - 0.1, [...lighthouse(p, LX, BASE, LAMPY, { k: 0.6 }), lampGlow(p, LX, LAMPY, { d: 0.15 })], { gap: 0.02, until: at('l01', '电报机') + 1.2 });
      q(at('l01', '电报机') - 0.1, slip(p, 640, 160, 480, 170), { gap: 0.04, until: at('l01', '灯塔在') - 0.3 });
      q(at('l01', '灯塔在') - 0.15, [...write(p, 672, 228, 38, [['灯塔在我的北偏西 ', ZH], ...deg(48)], { cps: 2200, k: 0.82 })], { gap: 0.04, until: at('l01', '雾太大') - 0.2 });
      q(at('l01', '雾太大') - 0.15, [zh(p, 672, 290, 32, '雾太大，我看不到你的灯。'), zh(p, 980, 322, 24, '——船长')], { gap: 0.06, until: at('l01', '雾太大') + 0.7 });
      q(at('l01', '雾太大') + 0.7, [...boat(p, 1000, BASE), p.pen([[1000, BASE], [1000, BASE - 84]], { w: 2.4, d: 0.4 }), p.circle(1000, BASE - 92, 7, { w: 2.2, d: 0.15 })], { gap: 0.04, until: at('l02', '一只海鸥') - 0.2 });
      q(at('l02', '一只海鸥') - 0.1, gull(p, LX, LAMPY - 55, 1), { gap: 0.02, until: at('l02', '灯，该往哪边照') - 0.2 });
      q(at('l02', '灯，该往哪边照') - 0.1, [mid(p, 364, 226, 64, '?', { ...CORAL, cps: 900 }), lampGlow(p, LX, LAMPY, { ...CORAL })], { gap: 0.1, until: span('l02')[1] + 0.3 });
    },
  },
  // 2 海图：船长的角（北偏西 48°）、反过来船在灯塔的南偏东（写成 ∵ ∴ 两行）、灯塔指南的箭头、连线；灯该照向的角打个问号
  {
    build(p) {
      const q = queue(p);
      const CP = [430, 182], CQ = [720, 443]; // 这一段里灯塔和船的位置（推近 1.15 倍，下面留出字幕条，船的小图只往下伸 13 像素）
      const smallBoat = [p.pen([[CQ[0] - 34, CQ[1]], [CQ[0] + 34, CQ[1]], [CQ[0] + 24, CQ[1] + 13], [CQ[0] - 24, CQ[1] + 13], [CQ[0] - 34, CQ[1]]], { w: 2.4, d: 0.5 })];
      q(SC.chart + 0.3, [zh(p, 96, 120, 40, '海图'), p.circle(990, 130, 28, { w: 2.2, d: 0.35 }), p.arrow([[990, 158], [990, 94]], { head: 12, w: 2.4, d: 0.3 }), zh(p, 1008, 106, 28, '北', CORAL)], { gap: 0.05, until: at('l03', '灯塔在船的') - 0.2 });
      // 灯塔的小图立在 CP 上，船的小图停在 CQ 上
      q(at('l03', '灯塔在船的') - 0.1, [p.blob([[CP[0] - 16.5, CP[1] - 28], [CP[0] + 16.5, CP[1] - 28], [CP[0] + 18.5, CP[1] - 16], [CP[0] - 18.5, CP[1] - 16]], C.coral, { dx: 0, dy: 0, ang: 0, a: 0.7, d: 0.15 }), p.pen([[CP[0] - 20, CP[1]], [CP[0] - 12, CP[1] - 40], [CP[0] + 12, CP[1] - 40], [CP[0] + 20, CP[1]], [CP[0] - 20, CP[1]]], { w: 2.4, d: 0.5 }), p.pen([[CP[0] - 16, CP[1] - 40], [CP[0] + 16, CP[1] - 40]], { w: 3, d: 0.12 }), p.box(CP[0] - 9, CP[1] - 52, 18, 12, 2, { w: 2.2, d: 0.2 }), p.pen([[CP[0] - 12, CP[1] - 52], [CP[0], CP[1] - 64], [CP[0] + 12, CP[1] - 52]], { w: 2.2, d: 0.15 }), p.circle(CP[0], CP[1] - 46, 3.5, { w: 2.4, d: 0.08 }), zh(p, 456, 146, 30, '灯塔'), ...smallBoat, zh(p, 764, 466, 30, '船')], { gap: 0.04, until: at('l03', '从船的正北方向') - 0.2 });
      q(at('l03', '从船的正北方向') - 0.1, [p.arrow([CQ, [CQ[0], CQ[1] - 120]], { head: 12, w: 2.8, d: 0.4 }), zh(p, 732, 334, 28, '北', CORAL)], { gap: 0.05, until: at('l03', '向西转') - 0.15 });
      q(at('l03', '向西转') - 0.1, [p.dash([CQ, P(CQ[0], CQ[1], 138, 120)], { w: 2, d: 0.04 }), arc(p, CQ[0], CQ[1], 56, 90, 138, { ...CORAL, w: 2.6, d: 0.5 }), midRow(p, 679, 372, 36, deg(48), { ...CORAL, cps: 1000 })], { gap: 0.05, until: at('l04', '船在哪边') - 0.2 });
      // 反过来：∵ 从船看，灯塔在北偏西 48°（圈出船长量的那个角），∴ 从灯塔看，船在南偏东 48°
      q(at('l04', '船在哪边') - 0.1, [zh(p, 110, 440, 30, '从灯塔看，船在哪边？')], { until: at('l04', '∵ 从船看') - 0.2 });
      q(at('l04', '∵ 从船看') - 0.1, [loopR(p, 634, 342, 90, 46, 12)], { until: at('l04', '∴ 从灯塔看') - 0.2 });
      q(at('l04', '∴ 从灯塔看') - 0.1, [p.erase(rect(96, 408, 300, 44)), ...rline(p, 110, 440, 30, THR, [['船在灯塔的南偏东 ', ZH], ...deg(48)])], { gap: 0.04, until: at('l04b', '指向正南的箭头') - 0.2 });
      q(at('l04b', '指向正南的箭头') - 0.1, [p.arrow([CP, [CP[0], CP[1] + 110]], { head: 14, w: 2.8, d: 0.4 }), zh(p, 444, 306, 28, '南', CORAL)], { gap: 0.05, until: at('l04b', '再画一条线') - 0.15 });
      q(at('l04b', '再画一条线') - 0.1, [p.pen([CP, CQ], { w: 3, d: 0.7 })], { until: at('l05', '灯该照向的角') - 0.2 });
      q(at('l05', '灯该照向的角') - 0.1, [wedge(p, CP[0], CP[1], 78, 270, 318, C.coral, { a: 0.32, d: 0.3 }), arc(p, CP[0], CP[1], 60, 270, 318, { ...CORAL, w: 2.6, d: 0.35 })], { gap: 0.05, until: at('l05', '轮到你了') - 0.2 });
      q(at('l05', '轮到你了') - 0.1, [mid(p, 470, 282, 64, '?', { ...CORAL, cps: 900 })], { gap: 0.1, until: span('l05')[1] + 0.3 });
    },
  },
  // 3 八个角：a、b 是两条南北线（平行），c 是连线（截线）；∠1 和 ∠5、∠2 和 ∠6 是同位角，量出来相等，写成推理的两行；换一张图填数
  {
    build(p) {
      const q = queue(p);
      // 海图上的两条南北线先画出来（船长没说那个角是几度，别急，找规律）
      q(SC.eight + 0.3, [p.pen([[PA[0], 60], [PA[0], 470]], { w: 3, d: 1.0 }), p.pen([[QB[0], 60], [QB[0], 470]], { w: 3, d: 1.0 })], { gap: 0.08, until: at('l06', '灯塔的南北线') - 0.2 });
      q(at('l06', '灯塔的南北线') - 0.1, [zh(p, 404, 92, 26, '灯塔的南北线'), zh(p, 694, 92, 26, '船的南北线')], { gap: 0.06, until: at('l06', '方向相同') - 0.2 });
      q(at('l06', '方向相同') - 0.1, [chev(p, PA[0], 100, 90), chev(p, QB[0], 100, 90)], { gap: 0.1, until: at('l06', '记作 a') - 0.2 });
      q(at('l06', '记作 a') - 0.1, [p.erase(rect(392, 60, 190, 42)), p.erase(rect(682, 60, 170, 42)), tx(p, 394, 92, 40, 'a'), tx(p, 684, 92, 40, 'b'), ...write(p, 60, 124, 44, ['a', PAR, 'b'], { cps: 900 }), zh(p, 60, 170, 26, '两条南北线互相平行')], { gap: 0.04, until: at('l07', '连线是一条截线') - 0.2 });
      q(at('l07', '连线是一条截线') - 0.1, [p.pen([C0, C1], { w: 3, d: 0.8 })], { until: at('l07', '记作 c') - 0.15 });
      q(at('l07', '记作 c') - 0.1, [tx(p, 246, 84, 40, 'c'), zh(p, 60, 224, 26, '连线 c 是截线')], { gap: 0.05, until: at('l07', '一共截出八个角') - 0.2 });
      q(at('l07', '一共截出八个角') - 0.1, [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [arc(p, BIS[n][0][0], BIS[n][0][1], AR[n], RAY[n][0], RAY[n][1], { w: 2, d: 0.14 }), num(p, BIS[n][0], BIS[n][1], LR(n), n, 34, { cps: 3000 })]), { gap: 0.02, until: at('l07', '船长的角') - 0.2 });
      q(at('l07', '船长的角') - 0.1, [hwedge(p, 5, C.coral), harc(p, 5), valAt(p, 5, 48, 100)], { gap: 0.05, until: at('l08', '位置相同的角') - 0.2 });
      q(at('l08', '位置相同的角') - 0.1, [hwedge(p, 1, C.mustard, 66, { a: 0.55 }), harc(p, 1)], { gap: 0.05, until: at('l08', '是一对同位角') - 0.2 });
      q(at('l08', '是一对同位角') - 0.1, [wash(p, 56, 346, 150, 50, C.mustard, { a: 0.7 }), zh(p, 68, 386, 40, '同位角', CORAL)], { gap: 0.06, until: at('l08', '量一量') - 0.2 });
      q(at('l08', '量一量') - 0.1, [valAt(p, 1, 48, 100)], { until: at('l08', '∠5 也是') - 0.2 });
      q(at('l08', '∠5 也是') - 0.1, [wedge(p, QB[0], QB[1], 66, 90, 138, C.coral, { a: 0.25, d: 0.2 })], { until: at('l09', '再量一对') - 0.2 });
      q(at('l09', '再量一对') - 0.1, [hwedge(p, 2, C.mustard, 66, { a: 0.55 }), harc(p, 2), hwedge(p, 6, C.mustard, 66, { a: 0.55 }), harc(p, 6)], { gap: 0.05, until: at('l09', '都是 132°') - 0.2 });
      q(at('l09', '都是 132°') - 0.1, [valAt(p, 2, 132, 110, 36, 226), valAt(p, 6, 132, 112, 36, 170)], { gap: 0.08, until: at('l09', '∵ a') - 0.2 });
      // 性质 1 写成推理：∵ a∥b（已知），∴ ∠1 = ∠5，∠2 = ∠6（两直线平行，同位角相等）。写在图的左下，最后一行的底贴着字幕条的上边
      q(at('l09', '∵ a') - 0.1, [...rline(p, 60, 430, 30, BEC, ['a', PAR, 'b'], '已知')], { gap: 0.04, until: at('l09', '∴') - 0.15 });
      q(at('l09', '∴') - 0.1, [wash(p, 50, 446, 272, 34, C.mustard, { dx: 4, dy: 4, a: 0.7 }), ...rline(p, 60, 470, 30, THR, [...An(1), [' = '], ...An(5), ['，', ZH], ...An(2), [' = '], ...An(6)])], { gap: 0.04, until: at('l09', '理由是') - 0.15 });
      q(at('l09', '理由是') - 0.1, [zh(p, 60, 506, 21, '（两直线平行，同位角相等）')], { until: at('l10', '换一张图') - 0.3 });
      // 换一张图：a 在上、b 在下，∠1 是 65°，∠5 打问号
      const T = { a: 150, b: 400, x0: 780, x1: 1150 }, S1 = [897.3, 150], S2 = [1013.9, 400];
      q(at('l10', '换一张图') - 0.1, [p.pen([[T.x0, T.a], [T.x1, T.a]], { w: 3, d: 0.6 }), tx(p, 1162, 160, 38, 'a'), p.pen([[T.x0, T.b], [T.x1, T.b]], { w: 3, d: 0.6 }), tx(p, 1162, 410, 38, 'b'), p.pen([[860, 70], [1030, 435]], { w: 3, d: 0.7 }), tx(p, 842, 68, 38, 'c'), chev(p, 960, T.a, 0), chev(p, 960, T.b, 0)], { gap: 0.04, until: at('l10', '∠1 是 65°') - 0.2 });
      q(at('l10', '∠1 是 65°') - 0.1, [arc(p, S1[0], S1[1], 38, 0, 65, { w: 2.2, d: 0.25 }), num(p, S1, 32.5, 58, 1, 34), midRow(p, P(S1[0], S1[1], 32.5, 108)[0], P(S1[0], S1[1], 32.5, 108)[1] + 13, 36, deg(65), { cps: 1100 })], { gap: 0.04, until: at('l10', '∠5 是多少度') - 0.2 });
      q(at('l10', '∠5 是多少度') - 0.1, [wedge(p, S2[0], S2[1], 70, 0, 65, C.coral, { a: 0.35, d: 0.25 }), arc(p, S2[0], S2[1], 38, 0, 65, { ...CORAL, w: 2.4, d: 0.25 }), num(p, S2, 32.5, 58, 5, 34, CORAL), mid(p, P(S2[0], S2[1], 32.5, 112)[0], P(S2[0], S2[1], 32.5, 112)[1] + 20, 56, '?', { ...CORAL, cps: 900 })], { gap: 0.05, until: span('l10')[1] + 0.3 });
    },
  },
  // 4 灯往哪边照：∠4 和 ∠8 是同位角，∠8 和 ∠5 是对顶角，两步都写成推理；∠4 和 ∠5 是内错角；∠4 打问号
  {
    build(p) {
      const q = queue(p);
      q(SC.alt + 0.3, eightBase(p, true), { gap: 0.02, until: at('l11', '可是要找的角是 ∠4') + 0.3 });
      q(at('l11', '可是要找的角是 ∠4') - 0.1, [hwedge(p, 4, C.coral), harc(p, 4), ...write(p, 60, 150, 28, [ANG, '4', ['：灯该照向的角', ZH]], { cps: 2200, k: 0.82 })], { gap: 0.05, until: at('l11', '位置相同的角是 ∠8') - 0.2 });
      q(at('l11', '位置相同的角是 ∠8') - 0.1, [hwedge(p, 8, C.mustard, 66, { a: 0.55 }), harc(p, 8)], { gap: 0.05, until: at('l11b', '∵ a') - 0.2 });
      // 第一步：∵ a∥b，∠4 和 ∠8 是同位角；∴ ∠4 = ∠8（两直线平行，同位角相等）
      q(at('l11b', '∵ a') - 0.1, [...rline(p, 740, 214, 30, BEC, ['a', PAR, 'b', ['，', ZH], ...An(4), [' 和 ', ZH], ...An(8), [' 是同位角', ZH]])], { gap: 0.04, until: at('l11b', '∴') - 0.15 });
      q(at('l11b', '∴') - 0.1, [wedge(p, PA[0], PA[1], 66, 270, 318, C.coral, { a: 0.2, d: 0.2 }), wedge(p, QB[0], QB[1], 66, 270, 318, C.coral, { a: 0.2, d: 0.2 }), ...rline(p, 740, 258, 30, THR, [...An(4), [' = '], ...An(8)], '两直线平行，同位角相等')], { gap: 0.05, until: at('l12', '再看') - 0.2 });
      // 第二步：∵ ∠5 = 48°，∠8 和 ∠5 是对顶角；∴ ∠8 = 48°（对顶角相等）
      q(at('l12', '再看') - 0.1, [hwedge(p, 5, C.coral), harc(p, 5), valAt(p, 5, 48, 100), ...rline(p, 740, 318, 30, BEC, [...An(5), [' = 48'], DEG, ['，', ZH], ...An(8), [' 和 ', ZH], ...An(5), [' 是对顶角', ZH]])], { gap: 0.05, until: at('l12', '∴ ∠8') - 0.15 });
      q(at('l12', '∴ ∠8') - 0.1, [wedge(p, QB[0], QB[1], 66, 270, 318, C.coral, { a: 0.25, d: 0.2 }), ...rline(p, 740, 362, 30, THR, [...An(8), [' = 48'], DEG], '对顶角相等')], { gap: 0.05, until: at('l13', '都在两条平行线之间') - 0.2 });
      q(at('l13', '都在两条平行线之间') - 0.1, [harc(p, 4, { w: 5.4, d: 0.5 }), harc(p, 5, { w: 5.4, d: 0.5 })], { gap: 0.1, until: at('l13', '叫作内错角') - 0.2 });
      q(at('l13', '叫作内错角') - 0.1, [wash(p, 736, 126, 180, 50, C.mustard, { a: 0.7 }), zh(p, 748, 166, 40, '内错角', CORAL)], { until: at('l14', '轮到你了') - 0.2 });
      q(at('l14', '轮到你了') - 0.1, [mid(p, 429, 308, 64, '?', { ...CORAL, cps: 900 }), ...rline(p, 762, 440, 40, THR, [...An(4), [' = ?']], null, { ...CORAL, cps: 900 }), loopR(p, 750, 400, 176, 58, 14)], { gap: 0.08, until: span('l14')[1] + 0.3 });
    },
  },
  // 5 海鸥的主意：180° 减 48° 得 132°，灯往那边一照，照到了海鸥的窝；划掉，把对的两步写在右上角，给出第二条性质
  {
    build(p) {
      const q = queue(p);
      const LX = 300, BASE = 450, LAMPY = 192;
      q(SC.trap + 0.3, [...sea(p, 60, 1220, BASE, 0.6), ...lighthouse(p, LX, BASE, LAMPY, { k: 0.35 }), lampGlow(p, LX, LAMPY, { d: 0.1 })], { gap: 0.02, until: at('l15', '反过来嘛') - 0.6 });
      q(at('l15', '反过来嘛') - 0.6, [...gull(p, LX, LAMPY - 55, 1), p.box(380, 84, 310, 80, 12, { w: 2.4, d: 0.5 }), p.pen([[400, 164], [386, 184], [422, 164]], { w: 2.4, d: 0.15 }), ...write(p, 404, 140, 40, [...deg(180), [' − 48'], DEG, [' = 132'], DEG], { cps: 1400 })], { gap: 0.02, until: at('l15', '灯往') - 0.3 });
      // 右边一根石柱，顶上有个窝
      q(at('l15', '灯往') - 0.3, [p.blob([[1040, BASE], [1050, 270], [1076, 232], [1130, 226], [1160, 262], [1172, BASE]], COL.rock, { dx: 0, dy: 0, ang: 0, a: 0.6, d: 0.4 }), p.pen([[1040, BASE], [1050, 270], [1076, 232], [1130, 226], [1160, 262], [1172, BASE]], { w: 2.6, d: 0.8 }), p.pen(ell(1103, 222, 34, 16, 0, 0, Math.PI, 24), { w: 3, d: 0.3 }), ...gull(p, 1100, 214, 0.7)], { gap: 0.02, until: at('l15', '你一试') - 0.3 });
      // 灯从竖直向下往右转，一直转到石柱那边（转过了头）
      q(at('l15', '你一试') - 0.3, [beam(p, 1.7, [LX, LAMPY], 0, 88, 830, span('l15')[1] + 0.6)], {});
      q(at('l15', '照到了') - 0.25, [p.blob(ell(1103, 216, 52, 34, 0, 0, Math.PI * 2, 32), C.mustard, { dx: 0, dy: 0, ang: 0, sp: 8, a: 0.6, d: 0.3 }), mid(p, 1160, 184, 60, '!', { ...CORAL, cps: 900 }), p.box(1168, 196, 100, 56, 12, { w: 2.2, d: 0.4 }), zh(p, 1188, 236, 30, '嘎？')], { gap: 0.04, until: span('l15')[1] + 0.3 });
      // 不对：把海鸥的算法划掉，对的两步写在右上角（右下角是石柱和窝）
      q(at('l15b', '不对') - 0.1, [p.pen([[392, 98], [678, 150]], { ...CORAL, w: 3.4, d: 0.3 }), p.pen([[678, 98], [392, 150]], { ...CORAL, w: 3.4, d: 0.3 })], { gap: 0.04, until: at('l15b', '∵ ∠4') - 0.15 });
      q(at('l15b', '∵ ∠4') - 0.1, [...rline(p, 730, 112, 30, BEC, [...An(4), [' = '], ...An(8), ['，', ZH], ...An(8), [' = '], ...An(5), [' = 48'], DEG])], { gap: 0.04, until: at('l15b', '∴ ∠4') - 0.15 });
      q(at('l15b', '∴ ∠4') - 0.1, [...rline(p, 730, 158, 30, THR, [...An(4), [' = '], ...An(5), [' = 48'], DEG], '等量代换')], { gap: 0.05, until: at('l15c', '这就是第二条性质') - 0.2 });
      q(at('l15c', '这就是第二条性质') - 0.1, [wash(p, 724, 204, 210, 88, C.mustard, { a: 0.7 }), zh(p, 740, 236, 30, '两直线平行，', CORAL), zh(p, 740, 276, 30, '内错角相等', CORAL)], { gap: 0.05, until: span('l15c')[1] + 0.3 });
    },
  },
  // 6 同旁内角：132° 是 ∠3；∠3 和 ∠5 都在两条平行线之间、截线的同一侧，写成推理；互补，不是相等
  {
    build(p) {
      const q = queue(p);
      q(SC.supp + 0.3, eightBase(p, true), { gap: 0.02, until: at('l16', '是 ∠3') + 0.2 });
      q(at('l16', '是 ∠3') - 0.1, [hwedge(p, 3, C.mustard, 66, { a: 0.55 }), harc(p, 3), valAt(p, 3, 132, 104), hwedge(p, 5, C.coral), harc(p, 5), valAt(p, 5, 48, 100)], { gap: 0.05, until: at('l16', '都在两条平行线之间') - 0.2 });
      q(at('l16', '都在两条平行线之间') - 0.1, [harc(p, 3, { w: 5.4, d: 0.5 }), harc(p, 5, { w: 5.4, d: 0.5 })], { gap: 0.1, until: at('l16', '叫作同旁内角') - 0.2 });
      q(at('l16', '叫作同旁内角') - 0.1, [wash(p, 736, 126, 230, 50, C.mustard, { a: 0.7 }), zh(p, 748, 166, 40, '同旁内角', CORAL)], { until: at('l17', '∵ a') - 0.2 });
      // 性质 3：∵ a∥b，∠3 和 ∠5 是同旁内角；∴ ∠3 + ∠5 = 180°（两直线平行，同旁内角互补）
      q(at('l17', '∵ a') - 0.1, [...rline(p, 740, 226, 30, BEC, ['a', PAR, 'b', ['，', ZH], ...An(3), [' 和 ', ZH], ...An(5), [' 是同旁内角', ZH]])], { gap: 0.04, until: at('l17', '∴') - 0.15 });
      q(at('l17', '∴') - 0.1, [...rline(p, 740, 270, 26, THR, [...An(3), [' + '], ...An(5), [' = 180'], DEG], '两直线平行，同旁内角互补')], { gap: 0.05, until: at('l17b', '48° 加') - 0.2 });
      q(at('l17b', '48° 加') - 0.1, [...write(p, 740, 332, 32, ['48', DEG, [' + 132'], DEG, [' = 180'], DEG], { cps: 2200 })], { gap: 0.03, until: at('l17b', '是互补') - 0.2 });
      q(at('l17b', '是互补') - 0.1, [zh(p, 740, 384, 32, '互补，不是相等', CORAL)], { until: span('l17b')[1] + 0.3 });
    },
  },
  // 7 从同位角推出互补：∵ a∥b，∴ ∠1 = ∠5；∵ ∠1 和 ∠3 是邻补角，∴ ∠1 + ∠3 = 180°；等量代换得 ∠5 + ∠3 = 180°
  {
    build(p) {
      const q = queue(p);
      q(SC.derive + 0.1, eightBase(p, true), { gap: 0.02, until: at('l17c', '也能从同位角') - 0.3 }); // 图走一秒多，标题跟着它后面写，都赶在「也能从同位角」之前
      q(at('l17c', '为什么互补') - 0.1, [zh(p, 740, 150, 36, '为什么互补？')], { until: at('l17c', '也能从同位角') - 0.15 });
      q(at('l17c', '也能从同位角') - 0.1, [hwedge(p, 1, C.mustard, 66, { a: 0.55 }), harc(p, 1), valAt(p, 1, 48, 100), hwedge(p, 5, C.mustard, 66, { a: 0.55 }), harc(p, 5), valAt(p, 5, 48, 100)], { gap: 0.05, until: at('l17c', '∵ a') - 0.2 });
      q(at('l17c', '∵ a') - 0.1, [...rline(p, 740, 214, 30, BEC, ['a', PAR, 'b'], '已知')], { gap: 0.04, until: at('l17c', '∴') - 0.15 });
      q(at('l17c', '∴') - 0.1, [...rline(p, 740, 258, 30, THR, [...An(1), [' = '], ...An(5)], '两直线平行，同位角相等')], { gap: 0.05, until: at('l17d', '∵ ∠1') - 0.2 });
      q(at('l17d', '∵ ∠1') - 0.1, [hwedge(p, 3, C.mustard, 66, { a: 0.55 }), harc(p, 3), valAt(p, 3, 132, 104), ...rline(p, 740, 318, 30, BEC, [...An(1), [' 和 ', ZH], ...An(3), [' 是邻补角', ZH]])], { gap: 0.05, until: at('l17d', '∴ ∠1 + ∠3') - 0.15 });
      q(at('l17d', '∴ ∠1 + ∠3') - 0.1, [...rline(p, 740, 362, 30, THR, [...An(1), [' + '], ...An(3), [' = 180'], DEG], '邻补角互补')], { gap: 0.05, until: at('l17d', '把 ∠1 换成') - 0.2 });
      // 把 ∠1 换成 ∠5：两个角都描粗（芥末黄的扇形底下不动，珊瑚色的层压在墨线下面，这里只在墨线上加粗）
      q(at('l17d', '把 ∠1 换成') - 0.1, [harc(p, 1, { w: 5.4, d: 0.5 }), harc(p, 5, { w: 5.4, d: 0.5 })], { gap: 0.1, until: at('l17d', '∴ ∠5 + ∠3') - 0.15 });
      q(at('l17d', '∴ ∠5 + ∠3') - 0.1, [wash(p, 752, 398, 232, 36, C.mustard, { a: 0.7 }), ...rline(p, 762, 424, 30, THR, [...An(5), [' + '], ...An(3), [' = 180'], DEG], '等量代换')], { gap: 0.05, until: span('l17d')[1] + 0.3 });
    },
  },
  // 8 性质和判定：两张卡各写一个推理，方向相反
  {
    build(p) {
      const q = queue(p);
      q(at('l18', '最容易错的事') - 0.1, [p.box(80, 90, 540, 250, 16, { w: 2.4, d: 1.2 })], { until: at('l18', '叫作平行线的性质') - 0.2 });
      q(at('l18', '叫作平行线的性质') - 0.1, [wash(p, 100, 112, 150, 52, C.mustard, { a: 0.7 }), zh(p, 116, 152, 40, '性质', CORAL)], { gap: 0.05, until: at('l18', '已知平行') - 0.2 });
      q(at('l18', '已知平行') - 0.1, [...rline(p, 108, 222, 34, BEC, [['已知平行', ZH]])], { gap: 0.05, until: at('l18', '推出角的关系') - 0.15 });
      q(at('l18', '推出角的关系') - 0.1, [...rline(p, 108, 284, 34, THR, [['推出角的关系', ZH]])], { until: at('l19', '叫作判定') - 0.2 });
      q(at('l19', '叫作判定') - 0.1, [p.box(680, 90, 520, 250, 16, { w: 2.4, d: 1.2 }), wash(p, 700, 112, 150, 52, COL.sheet, { a: 0.8 }), zh(p, 716, 152, 40, '判定')], { gap: 0.04, until: at('l19', '已知角的关系') - 0.2 });
      q(at('l19', '已知角的关系') - 0.1, [...rline(p, 708, 222, 34, BEC, [['已知角的关系', ZH]])], { gap: 0.05, until: at('l19', '推出平行') - 0.15 });
      q(at('l19', '推出平行') - 0.1, [...rline(p, 708, 284, 34, THR, [['推出平行', ZH]])], { until: at('l19', '方向相反') - 0.2 });
      // 两张卡之间一来一去两个箭头：方向相反
      q(at('l19', '方向相反') - 0.1, [zh(p, 330, 400, 36, '方向相反，别用反了', CORAL), p.arrow([[300, 440], [980, 440]], { head: 12, w: 2.4, d: 0.5 }), p.arrow([[980, 476], [300, 476]], { head: 12, w: 2.4, d: 0.5 })], { gap: 0.08, until: span('l19')[1] + 0.3 });
    },
  },
  // 9 例 3：a、b 横着，c、d 是两条陡线；先写已知，再写 ∵ c∥d 那一步求出 ∠3，∠2 打问号
  {
    build(p) {
      const q = queue(p);
      // c、d 往上那头的方向 TH（数学的度数，和竖直方向约成 17.6°）。E1 是 c 和 a、E3 是 d 和 a、E2 是 c 和 b 的交点
      const YA = 350, YB = 470, TH = 72.4;
      const E1 = [223.0, YA], E3 = [473.0, YA], E2 = [184.9, YB];
      const CX = [176, 498], CT = [230, 328], DX = [426, 498], DT = [480, 328];
      q(at('l20', '看这道题') - 0.1, [p.pen([[100, YA], [520, YA]], { w: 3, d: 0.7 }), tx(p, 534, YA + 12, 38, 'a'), p.pen([[100, YB], [520, YB]], { w: 3, d: 0.7 }), tx(p, 534, YB + 12, 38, 'b'), p.pen([CX, CT], { w: 3, d: 0.6 }), tx(p, 216, 318, 38, 'c'), p.pen([DX, DT], { w: 3, d: 0.6 }), tx(p, 466, 318, 38, 'd')], { gap: 0.04, until: at('l20', 'a 平行于 b') - 0.2 });
      // 已知一行分三截写：已知：a∥b，c∥d，∠1 = 107°
      const KX = 640, KY = 190, KS = 32, k1 = [['已知：', ZH], 'a', PAR, 'b'], k2 = [['，', ZH], 'c', PAR, 'd'], k3 = [['，', ZH], ...An(1), [' = 107'], DEG];
      q(at('l20', 'a 平行于 b') - 0.1, [chev(p, 400, YA, 0), chev(p, 400, YB, 0), ...writeRow(p, KX, KY, KS, k1)], { gap: 0.04, until: at('l20', 'c 平行于 d') - 0.2 });
      q(at('l20', 'c 平行于 d') - 0.1, [chev(p, 193, 444, TH), chev(p, 443, 444, TH), ...writeRow(p, KX + row(KX, k1, KS).w, KY, KS, k2)], { gap: 0.04, until: at('l20', '∠1 是 107°') - 0.2 });
      // ∠1 在 a 的下方、c 的右侧（钝角）；∠3 在 a 的下方、d 的左侧（锐角）；∠2 在 b 的上方、c 的左侧（钝角）
      q(at('l20', '∠1 是 107°') - 0.1, [arc(p, E1[0], E1[1], 40, TH + 180, 360, { w: 2.2, d: 0.25 }), num(p, E1, (TH + 540) / 2, 62, 1, 34), midRow(p, 311, 442, 30, deg(107), { cps: 1100 }), ...writeRow(p, KX + row(KX, [...k1, ...k2], KS).w, KY, KS, k3)], { gap: 0.04, until: at('l20b', '先求 ∠3') - 0.2 });
      q(at('l20b', '先求 ∠3') - 0.1, [arc(p, E3[0], E3[1], 40, 180, TH + 180, { w: 2.2, d: 0.25 }), num(p, E3, (TH + 360) / 2, 62, 3, 34)], { gap: 0.04, until: at('l20b', 'a 是截线') - 0.15 });
      // a 是截线：珊瑚色的粗线垫在 a 下面
      q(at('l20b', 'a 是截线') - 0.1, [p.pen([[100, YA], [520, YA]], { ...CORAL, w: 5, d: 0.5 }), ...writeRow(p, KX, 256, 28, ['a', [' 是截线，要用 ', ZH], 'c', PAR, 'd'])], { gap: 0.04, until: at('l20b', '要用 c 平行于 d') - 0.15 });
      q(at('l20b', '要用 c 平行于 d') - 0.1, [chev(p, 193, 444, TH, CORAL), chev(p, 443, 444, TH, CORAL)], { gap: 0.05, until: at('l20c', '∵ c') - 0.2 });
      // ∵ c∥d，∠1 和 ∠3 是同旁内角；∴ ∠1 + ∠3 = 180°（两直线平行，同旁内角互补）
      q(at('l20c', '∵ c') - 0.1, [...rline(p, KX, 316, 30, BEC, ['c', PAR, 'd', ['，', ZH], ...An(1), [' 和 ', ZH], ...An(3), [' 是同旁内角', ZH]])], { gap: 0.04, until: at('l20c', '是同旁内角') - 0.15 });
      q(at('l20c', '是同旁内角') - 0.1, [wedge(p, E1[0], E1[1], 86, TH + 180, 360, C.mustard, { a: 0.55, d: 0.25 }), wedge(p, E3[0], E3[1], 86, 180, TH + 180, C.mustard, { a: 0.55, d: 0.25 })], { gap: 0.04, until: at('l20c', '∴') - 0.15 });
      q(at('l20c', '∴') - 0.1, [...rline(p, KX, 362, 30, THR, [...An(1), [' + '], ...An(3), [' = 180'], DEG], '两直线平行，同旁内角互补')], { gap: 0.05, until: at('l20d', '∠3 等于') - 0.2 });
      q(at('l20d', '∠3 等于') - 0.1, [midRow(p, 377, 438, 30, deg(73), { cps: 1100 }), ...rline(p, KX, 424, 30, THR, [...An(3), [' = 180'], DEG, [' − 107'], DEG, [' = 73'], DEG])], { gap: 0.06, until: at('l20e', '轮到你了') - 0.2 });
      q(at('l20e', '轮到你了') - 0.1, [arc(p, E2[0], E2[1], 40, TH, 180, { ...CORAL, w: 2.2, d: 0.25 }), num(p, E2, 150, 64, 2, 34, CORAL), mid(p, 92, 418, 52, '?', { ...CORAL, cps: 900 }), ...rline(p, KX, 496, 40, THR, [...An(2), [' = ?']], null, { ...CORAL, cps: 900 }), loopR(p, 632, 456, 170, 56, 14)], { gap: 0.05, until: span('l20e')[1] + 0.3 });
    },
  },
  // 10 灯亮了：灯从正南向东转 48°，照到船的桅杆顶；船长的回电；∠4 = ∠5 写成推理
  {
    build(p) {
      const q = queue(p);
      const LX = 280, BASE = 450, LAMPY = 150;
      const MT = fromSouth(LX, LAMPY, 48, 400); // 桅杆顶在光柱上
      q(SC.turn + 0.1, [...sea(p, 60, 1220, BASE, 0.7), ...lighthouse(p, LX, BASE, LAMPY, { k: 0.45 }), lampGlow(p, LX, LAMPY, { d: 0.15 }), ...boat(p, MT[0], 480), p.pen([[MT[0], 480], MT], { w: 2.4, d: 0.35 })], { gap: 0.02, until: at('l21', '把灯从正南方向') + 0.9 });
      q(at('l21', '把灯从正南方向') - 0.1, [p.dash([[LX, LAMPY], [LX, 318]], { w: 2.4, layer: 'coral', d: 0.03 }), p.arrow([[LX, 306], [LX, 340]], { head: 12, w: 2.4, d: 0.25 }), zh(p, 294, 342, 28, '南', CORAL)], { gap: 0.03, until: at('l21', '向东转 48°') - 0.15 });
      q(at('l21', '向东转 48°') - 0.1, [beam(p, 1.9, [LX, LAMPY], 0, 48, 430, span('l22b')[1] + 1.2)], {});
      q(at('l21', '这正是 ∠4') - 0.2, [arc(p, LX, LAMPY, 64, 270, 318, { ...CORAL, w: 2.6, d: 0.4 }), midRow(p, 320.7, 254, 32, deg(48), { ...CORAL, cps: 1000 })], { gap: 0.05, until: at('l22', '电报机') - 0.2 });
      q(at('l22', '电报机') - 0.1, [slip(p, 720, 96, 420, 128), ...write(p, 350, 304, 36, An(4), { ...CORAL, cps: 900 })], { gap: 0.05, until: at('l22', '船长说') - 0.2 });
      q(at('l22', '船长说') - 0.1, [zh(p, 756, 176, 36, '看到你的灯了！'), zh(p, 1024, 206, 24, '——船长'), p.circle(MT[0], MT[1] - 6, 8, { w: 2.2, d: 0.15 }), p.blob(ell(MT[0], MT[1] - 6, 20, 20, 0, 0, Math.PI * 2, 24), C.mustard, { dx: 0, dy: 0, ang: 0, sp: 6, a: 0.7, d: 0.2 })], { gap: 0.05, until: at('l22', '你看他') - 0.2 });
      q(at('l22', '你看他') - 0.1, [p.arrow([[MT[0], 480], MT], { head: 12, w: 2.8, d: 0.4 }), zh(p, 590, 414, 28, '北', CORAL), arc(p, MT[0], MT[1], 46, 90, 138, { ...CORAL, w: 2.6, d: 0.4 }), midRow(p, 544.7, 362, 32, deg(48), { ...CORAL, cps: 1000 })], { gap: 0.04, until: at('l22b', '∵ a') - 0.2 });
      // ∵ a∥b，∠4 和 ∠5 是内错角；∴ ∠4 = ∠5 = 48°（两直线平行，内错角相等）。写在电报纸下面
      q(at('l22b', '∵ a') - 0.1, [...rline(p, 740, 262, 30, BEC, ['a', PAR, 'b', ['，', ZH], ...An(4), [' 和 ', ZH], ...An(5), [' 是内错角', ZH]])], { gap: 0.04, until: at('l22b', '∴') - 0.15 });
      q(at('l22b', '∴') - 0.1, [...write(p, 520, 466, 32, An(5), { ...CORAL, cps: 900 }), chev(p, LX, 372, 270, CORAL), chev(p, MT[0], 452, 90, CORAL), ...rline(p, 740, 308, 26, THR, [...An(4), [' = '], ...An(5), [' = 48'], DEG], '两直线平行，内错角相等')], { gap: 0.05, until: at('l22b', '课本问题解决') - 0.2 });
      q(at('l22b', '课本问题解决') - 0.1, [wash(p, 812, 476, 356, 46, C.mustard, { a: 0.7 }), zh(p, 830, 510, 30, '课本「问题解决」第 7 题', CORAL)], { gap: 0.05, until: span('l22b')[1] + 0.3 });
    },
  },
  // 11 小结：∵ a∥b，三条性质各配一张小图；性质和判定各是一个推理；下面动手的四样
  {
    build(p) {
      const q = queue(p);
      // 小图：两条竖着的平行线，一条截线从左下往右上穿过（交点 A 在左边那条线的下头、B 在右边那条线的上头），三张小图之间留空
      const mini = (x, y, kind) => {
        const A = [x, y + 12], B = [x + 68, y - 12], TH = 19.4; // TH 是截线往上那头的方向（数学的度数）
        const w = (c, r0, r1) => wedge(p, c[0], c[1], 16, r0, r1, C.coral, { dx: 0, dy: 0, sp: 6, a: 0.5, d: 0.15 });
        // 每个角的两条边（数学的度数，逆时针）：上左 90 到 180 + TH，上右 TH 到 90，下右 270 到 360 + TH
        const angs = { corr: [[A, 90, 180 + TH], [B, 90, 180 + TH]], alt: [[A, 270, 360 + TH], [B, 90, 180 + TH]], co: [[A, TH, 90], [B, 90, 180 + TH]] }[kind];
        return [p.pen([[x, y - 22], [x, y + 22]], { w: 2.2, d: 0.25 }), p.pen([[x + 68, y - 22], [x + 68, y + 22]], { w: 2.2, d: 0.25 }), p.pen([[x - 15, y + 17.3], [x + 83, y - 17.3]], { w: 2.2, d: 0.25 }), ...angs.map(([c, r0, r1]) => w(c, r0, r1))];
      };
      const card1 = { x: 80, y: 90, w: 600, h: 350 }, card2 = { x: 740, y: 90, w: 460, h: 350 };
      q(SC.recap + 0.1, [p.box(card1.x, card1.y, card1.w, card1.h, 16, { w: 2.4, d: 1.4 }), p.box(card2.x, card2.y, card2.w, card2.h, 16, { w: 2.4, d: 1.4 })], { gap: 0.04, until: at('l23', 'a 平行于 b') - 0.2 }); // 两个框要走三秒多，一翻页就画
      q(at('l23', '小结') - 0.1, [zh(p, 108, 150, 40, '小结')], { until: at('l23', 'a 平行于 b') - 0.15 });
      // 三条性质共一个 ∵ a∥b（已知），各是一个 ∴（讲解词一句一个）
      q(at('l23', 'a 平行于 b') - 0.1, [...rline(p, 108, 206, 32, BEC, ['a', PAR, 'b'], '已知')], { gap: 0.04, until: at('l23a', '∴') - 0.15 });
      q(at('l23a', '∴') - 0.1, [...mini(122, 268, 'corr'), ...rline(p, 244, 278, 30, THR, [['同位角相等', ZH]])], { gap: 0.02, until: span('l23a')[1] + 0.3 });
      q(at('l23b', '∴') - 0.1, [...mini(122, 334, 'alt'), ...rline(p, 244, 344, 30, THR, [['内错角相等', ZH]])], { gap: 0.02, until: span('l23b')[1] + 0.3 });
      q(at('l23c', '∴') - 0.1, [...mini(122, 400, 'co'), ...rline(p, 244, 410, 30, THR, [['同旁内角互补', ZH]])], { gap: 0.02, until: span('l23c')[1] + 0.3 });
      q(span('l23c')[1], [wash(p, card1.x + 10, card1.y + 10, card1.w - 20, card1.h - 20, COL.sheet, { a: 0.3 })], { until: at('l24', '怎么分') - 0.3 });
      // 怎么分：看 ∵ 和 ∴ 各写了什么
      q(at('l24', '怎么分') - 0.1, [...writeRow(p, 768, 150, 30, [['看 ', ZH], BEC, [' 和 ', ZH], THR, [' 各写了什么：', ZH]])], { gap: 0.03, until: at('l24', '∵ 写平行') - 0.2 });
      q(at('l24', '∵ 写平行') - 0.1, [...rline(p, 768, 206, 28, BEC, [['已知平行', ZH]])], { gap: 0.05, until: at('l24', '∴ 写角的关系') - 0.15 });
      q(at('l24', '∴ 写角的关系') - 0.1, [...rline(p, 768, 248, 28, THR, [['推出角的关系', ZH]])], { until: at('l24', '是性质') - 0.15 });
      q(at('l24', '是性质') - 0.1, [wash(p, 1024, 218, 96, 44, C.mustard, { a: 0.7 }), zh(p, 1040, 250, 32, '性质', CORAL)], { gap: 0.04, until: at('l24', '反过来') - 0.2 });
      q(at('l24', '反过来') - 0.1, [...rline(p, 768, 316, 28, BEC, [['已知角的关系', ZH]]), ...rline(p, 768, 358, 28, THR, [['推出平行', ZH]])], { gap: 0.05, until: at('l24', '是判定') - 0.15 });
      q(at('l24', '是判定') - 0.1, [wash(p, 1024, 328, 96, 44, C.mustard, { a: 0.7 }), zh(p, 1040, 360, 32, '判定', CORAL)], { gap: 0.04, until: at('l24b', '转一转') - 0.3 });
      // 接下来动手的四样：只起稿的小图，名字在旁边
      const names = ['转一转', '照一照', '辨一辨', '闯关'];
      const cues = names.map((s) => at('l24b', s));
      const pos = [[150, 478], [430, 478], [710, 478], [990, 478]];
      const icon = [
        // 转一转：两条平行线和一条截线，一个弯箭头
        (x, y) => [p.pen([[x + 4, y + 12], [x + 70, y + 10]], { w: 2 }), p.pen([[x + 4, y + 60], [x + 70, y + 58]], { w: 2 }), p.pen([[x + 14, y + 70], [x + 56, y]], { w: 2 }), p.arrow(bez([x + 60, y + 44], [x + 82, y + 40], [x + 96, y + 16], [x + 80, y - 2], 12), { head: 8, w: 2, d: 0.2 })],
        // 照一照：一面镜子，两道平行的光斜着照上去，反射出去的两道也互相平行
        (x, y) => [p.pen([[x - 4, y + 62], [x + 110, y + 62]], { w: 2.4 }), p.pen([[x + 6, y + 8], [x + 28, y + 62]], { w: 2 }), p.pen([[x + 28, y + 62], [x + 50, y + 8]], { ...CORAL, w: 2 }), p.pen([[x + 60, y + 8], [x + 82, y + 62]], { w: 2 }), p.pen([[x + 82, y + 62], [x + 104, y + 8]], { ...CORAL, w: 2 })],
        // 辨一辨：两个方向相反的箭头
        (x, y) => [p.arrow([[x + 8, y + 22], [x + 92, y + 22]], { head: 10, w: 2.4, layer: 'graph', d: 0.25 }), p.arrow([[x + 92, y + 50], [x + 8, y + 50]], { head: 10, w: 2.4, d: 0.25 })],
        // 闯关：旗（旗杆和一面方旗）
        (x, y) => [p.pen([[x + 14, y + 4], [x + 14, y + 58]], { w: 2, d: 0.16 }), p.pen([[x + 14, y + 6], [x + 58, y + 6], [x + 58, y + 34], [x + 14, y + 34]], { w: 2, d: 0.22 })],
      ];
      icon.forEach((draw, i) => {
        const [x, y] = pos[i];
        q(cues[i] - 0.3, [...draw(x, y), zh(p, x + [150, 150, 150, 68][i], y + 38, 30, names[i])], { gap: 0.02, until: cues[i] + 0.8 }); // 名字写在小图右边，离小图留一点空
      });
    },
  },
];

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// 镜头：两根手指在玻璃上
const CAM = [
  // 排镜头的规矩（sk_view.py 按这三条扫）：镜头里已经有的笔迹要整个在画面里，画面边落在空白的纸上，不切开字；
  // 左下角是字幕条（画面上 y > 572、x < 1000 那一块），笔迹不进去；落笔之前先把镜头挪好，别让笔到字幕条底下去写。
  // 每一下是 [时刻, 第几段, 纸面 x, 纸面 y, 倍数, 转了几度, 怎么动]；g 是一次手势，时刻是这一下做完的时候
  // 第 2 段海图推到 1.15 倍、镜头在 y 285，船那一头（y 到 460）推近以后还在字幕条上面；八个角的几段（第 3、4、6、7 段）不推近（∠6、∠8 的扇形往下伸到 y 521，推近就压到字幕条了）
  [0.0, 0, 640, 360, 1.0, -0.6],
  [SC.chart - 0.2, 0, 640, 360, 1.0, 0.6],
  [SC.chart + 0.3, 1, 575, 285, 1.15, -0.8, 'g'],
  [SC.eight - 0.2, 1, 575, 285, 1.15, 0.6],
  [SC.eight + 0.3, 2, 640, 300, 1.0, -0.6, 'g'],
  [SC.alt - 0.2, 2, 640, 300, 1.0, 0.6],
  [SC.alt + 0.3, 3, 640, 300, 1.0, -0.6, 'g'],
  [SC.trap - 0.2, 3, 640, 300, 1.0, 0.6],
  [SC.trap + 0.3, 4, 640, 360, 1.0, -0.8, 'g'],
  [SC.supp - 0.2, 4, 640, 360, 1.0, 0.6],
  [SC.supp + 0.3, 5, 640, 300, 1.0, -0.6, 'g'],
  [SC.derive - 0.2, 5, 640, 300, 1.0, 0.6],
  [SC.derive + 0.3, 6, 640, 300, 1.0, -0.6, 'g'],
  [SC.vs - 0.2, 6, 640, 300, 1.0, 0.6],
  [SC.vs + 0.3, 7, 640, 360, 1.0, -0.8, 'g'],
  [SC.example - 0.2, 7, 640, 360, 1.0, 0.6],
  [SC.example + 0.3, 8, 640, 360, 1.0, -0.8, 'g'],
  [SC.turn - 0.2, 8, 640, 360, 1.0, 0.6],
  [SC.turn + 0.3, 9, 640, 360, 1.0, -0.8, 'g'],
  [SC.recap - 0.2, 9, 640, 360, 1.0, 0.6],
  [SC.recap + 0.3, 10, 640, 360, 1.0, -0.6, 'g'],
  [SC.recap + 60.0, 10, 640, 360, 1.0, 0.6],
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
        throw new Error(`第 ${k + 1} 段分镜出错：${e && e.message}`); // 报错带上是哪一段，不然只有一行压缩过的堆栈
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
