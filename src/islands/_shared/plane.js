// 平面上的直线、线段、角和方格纸：课文的线稿图（src/lib/figs.ts 的 plane）和闯关小件里的题图共用这一份画法。
// 这里只算几何、出 SVG 的片段，不碰页面。颜色和线宽都由类名决定，和课文线稿的类名一致：
// .se 实线、.sb 粗线、.sh 虚线、.sl 细线（方格）、.sa 角的弧和直角标记、.sm 涂色的角、.st 字、.sn 角的度数、.sd 点。
//
// 一份说明（单位坐标，y 向上）：
//   U       一个单位画成多少像素；不写按点和方格铺开的范围定
//   grid    { cols, rows, cx, cy }  方格纸：cols 列、rows 行，中心在 (cx, cy)
//   dots    { cols, rows, cx, cy }  点阵：cols 列、rows 行小方格的顶点，中心在 (cx, cy)
//   pts     { 名: [x, y] }          点。名字是一个字符
//   labels  { 名: 方向 }            点的名字写在哪边：l r t b 或两个字母（lt rt lb rb），后面可以跟 @距离（像素）；
//                                   不写的：线头上的点顺着线写到线头外头，别的点背离图的中心
//   hide    [名]                    不写名字；只被直线用到、没别的用处的点连点也不画
//   nodots  [名]                    不画点（木条的两头、三角尺中间的洞这些地方不该有圆点）
//   lines   ['AB']                  过两点的直线，两头各延长一点
//   segs    ['OA', '~PB', '*TR']     线段，前面加 ~ 是虚线，加 * 是粗线（两个都加也行）
//   angs    [{ a, o, b, r, label, dir, fill }]  角 AOB：顶点 o 在中间，取小于 180° 的那一边；dir 写 'ccw' 或 'cw' 强制方向；
//                                   r 是弧的半径（像素），label 写在角的平分线上，fill 把角涂上色
//   rights  ['AOC']                 直角标记：和角一样顶点写在中间，两边朝着 A、C；两边不垂直就报错
//   pars    ['AB@0.5']              平行线的记号：在线段 AB 上（@后面是从 A 到 B 的位置，不写是中点）画一个小箭头，尖端指着从 A 到 B 的方向
//   pard   ['AB']                  同上，画两个小箭头（另一组平行线用）
//   ticks  ['AB', 'CD@0.4']          等长的记号：线段 AB 中间一道和线段垂直的短横（@后面是从 A 到 B 的位置）；ticks2 画两道
//   txt     [{ at: [x, y], s, anchor }]  另写的字
// 返回 { svg, box }：box 是 [x0, y0, x1, y1]（像素，y 向下），svg 是片段，没有 <svg> 外壳。

const TAU = Math.PI * 2;
const num = (v) => String(Math.round(v * 100) / 100);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unit = (x, y) => {
  const n = Math.hypot(x, y);
  return n ? [x / n, y / n] : [0, 0];
};
/** 角度归到 (−180°, 180°]，正好 180° 记成 +180° */
const norm = (a) => {
  const r = ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return r <= -Math.PI + 1e-9 ? Math.PI : r;
};
const textW = (s, size) => [...s].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2e7f ? size : size * 0.56), 0);
const finite = (s) => typeof s === 'number' && Number.isFinite(s);
const isNum = (s) => /^-?\d+(\.\d+)?$/.test(s);
// 点名：一个字母，后面最多带两个撇（O′、C″）：尺规作图里新作的点和原来的点同名加撇
const NAME_SRC = "[A-Za-z\\u03b1-\\u03c9][′'″]{0,2}";
const NAME_RE = new RegExp(`^${NAME_SRC}$`);
const NAMES_RE = new RegExp(NAME_SRC, 'g');
const toNames = (s, what, count) => {
  const list = s.match(NAMES_RE) || [];
  if (list.length !== count || list.join('') !== s) throw new Error(`plane 的${what}要写 ${count} 个点名（一个字母，后面可以带撇），现在是「${s}」`);
  return list;
};

export function planeSvg(spec) {
  const pts = spec.pts || {};
  const names = Object.keys(pts);
  if (!names.length) throw new Error('plane 要写 pts=名字:横坐标,纵坐标，比如 pts=A:-3,0;B:3,0;O:0,0');
  for (const [k, v] of Object.entries(pts)) {
    if (!Array.isArray(v) || v.length !== 2 || !finite(v[0]) || !finite(v[1])) throw new Error(`plane 的点 ${k} 要写成 名:横坐标,纵坐标`);
  }
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const box = (a, b, c, d) => {
    x0 = Math.min(x0, a);
    y0 = Math.min(y0, b);
    x1 = Math.max(x1, c);
    y1 = Math.max(y1, d);
  };
  // 没给比例时，铺得最开的那一边（点和方格一起算）画 170：线稿显示时再放大三分之四，和课文里别的线稿差不多大
  const xs = names.map((n) => pts[n][0]);
  const ys = names.map((n) => pts[n][1]);
  let span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (spec.grid) {
    if (!(Number.isInteger(spec.grid.cols) && spec.grid.cols > 0 && Number.isInteger(spec.grid.rows) && spec.grid.rows > 0)) throw new Error('plane 的方格纸要写正整数行列');
    span = Math.max(span, spec.grid.cols, spec.grid.rows);
  }
  if (spec.dots) {
    if (!(Number.isInteger(spec.dots.cols) && spec.dots.cols > 0 && Number.isInteger(spec.dots.rows) && spec.dots.rows > 0)) throw new Error('plane 的点阵要写正整数行列');
    span = Math.max(span, spec.dots.cols, spec.dots.rows);
  }
  const U = spec.U || Math.min(30, 170 / Math.max(span, 0.5));
  const P = (n, what) => {
    if (!pts[n]) throw new Error(`plane 的${what}里没有叫 ${n} 的点`);
    return pts[n];
  };
  // 单位坐标 → 画布坐标（y 向下）
  const px = ([x, y]) => ({ x: x * U, y: -y * U });
  const back = [];
  const front = [];
  // 每个点被几条线用到、顺着线朝外的方向、线头外面延长了多少：定点的名字写在哪边
  const uses = {};
  // 被线段、角、直角标记用到的点：hide 了不写名字，点还是要画
  const solid = new Set();
  const outward = {};
  const beyond = {};
  const touch = (n, d, ext) => {
    uses[n] = (uses[n] || 0) + 1;
    outward[n] = d;
    if (ext) beyond[n] = ext;
  };

  if (spec.grid) {
    const { cols, rows } = spec.grid;
    const cx = spec.grid.cx ?? 0;
    const cy = spec.grid.cy ?? 0;
    const left = (cx - cols / 2) * U;
    const top = -(cy + rows / 2) * U;
    for (let i = 0; i <= cols; i++) back.push(`<line x1="${num(left + i * U)}" y1="${num(top)}" x2="${num(left + i * U)}" y2="${num(top + rows * U)}" class="sl" opacity="0.55"/>`);
    for (let j = 0; j <= rows; j++) back.push(`<line x1="${num(left)}" y1="${num(top + j * U)}" x2="${num(left + cols * U)}" y2="${num(top + j * U)}" class="sl" opacity="0.55"/>`);
    box(left, top, left + cols * U, top + rows * U);
  }

  // 点阵：每个小方格的顶点上画一个点
  if (spec.dots) {
    const { cols, rows } = spec.dots;
    const cx = spec.dots.cx ?? 0;
    const cy = spec.dots.cy ?? 0;
    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) back.push(`<circle cx="${num((cx - cols / 2 + i) * U)}" cy="${num(-(cy - rows / 2 + j) * U)}" r="2.4" class="sd" opacity="0.65"/>`);
    }
    box((cx - cols / 2) * U, -(cy + rows / 2) * U, (cx + cols / 2) * U, -(cy - rows / 2) * U);
  }

  // 直线和线段
  for (const [key, cls, straight] of [
    ['lines', 'se', true],
    ['segs', 'se', false],
  ]) {
    for (const item of spec[key] || []) {
      const marks = item.replace(/^[~*]+/, '');
      const kind = item.slice(0, item.length - marks.length);
      if (kind.length > 2 || /([~*])\1/.test(kind)) throw new Error(`plane 的 ${key} 里每一项前面最多加一个 ~ 和一个 *，现在是「${item}」`);
      const name = toNames(marks, key, 2);
      // 只有直线才用到的点，画出来是线的两个端点，不是图里真有的点：不画点
      if (key === 'segs') for (const n of name) solid.add(n);
      const a = px(P(name[0], key));
      const b = px(P(name[1], key));
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 1e-6) throw new Error(`plane 的 ${key} 里 ${name} 的两个点是同一个点`);
      const u = unit(b.x - a.x, b.y - a.y);
      // 直线的两头各延长一点；短线段延长得少些
      const e = straight ? Math.min(20, len * 0.35) : 0;
      const p = { x: a.x - u[0] * e, y: a.y - u[1] * e };
      const q = { x: b.x + u[0] * e, y: b.y + u[1] * e };
      front.push(`<polyline points="${num(p.x)},${num(p.y)} ${num(q.x)},${num(q.y)}" class="${kind.includes('~') ? 'sh' : kind.includes('*') ? 'sb' : cls}"/>`);
      box(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.max(p.x, q.x), Math.max(p.y, q.y));
      touch(name[0], [-u[0], -u[1]], e);
      touch(name[1], u, e);
    }
  }

  // 直角标记
  for (const r of spec.rights || []) {
    const abc = toNames(r, '直角标记', 3);
    const o = px(P(abc[1], '直角标记'));
    const a = px(P(abc[0], '直角标记'));
    const c = px(P(abc[2], '直角标记'));
    const u = unit(a.x - o.x, a.y - o.y);
    const v = unit(c.x - o.x, c.y - o.y);
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) > 0.03) throw new Error(`plane 的直角标记 ${r} 的两边不垂直`);
    const s = 9;
    const q = [
      [o.x + u[0] * s, o.y + u[1] * s],
      [o.x + (u[0] + v[0]) * s, o.y + (u[1] + v[1]) * s],
      [o.x + v[0] * s, o.y + v[1] * s],
    ];
    front.push(`<polyline points="${q.map((p) => `${num(p[0])},${num(p[1])}`).join(' ')}" class="sa"/>`);
    box(Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1])));
    touch(abc[1], null, 0);
    touch(abc[1], null, 0);
    solid.add(abc[1]);
  }

  // 平行线的记号：小箭头，尖端指着从第一个点到第二个点的方向；两个箭头的从位置往前挪 10 像素
  const PAIR_RE = (what) => new RegExp(`^(${NAME_SRC})(${NAME_SRC})(?:@(\\d+(?:\\.\\d+)?))?$`);
  for (const [key, count] of [
    ['pars', 1],
    ['pard', 2],
  ]) {
    for (const item of spec[key] || []) {
      const m = PAIR_RE(key).exec(item);
      if (!m) throw new Error(`plane 的 ${key} 每一项写成 两个点，后面可以跟@位置，比如 AB@0.5，现在是「${item}」`);
      const a = px(P(m[1], '平行记号'));
      const b = px(P(m[2], '平行记号'));
      const t = m[3] != null ? Number(m[3]) : 0.5;
      if (!(t > 0 && t < 1)) throw new Error(`plane 的 ${key} ${item} 的位置要在 0 和 1 之间`);
      const u = unit(b.x - a.x, b.y - a.y);
      if (!u[0] && !u[1]) throw new Error(`plane 的 ${key} ${item} 的两个点是同一个点`);
      for (let k = 0; k < count; k++) {
        const c = { x: a.x + (b.x - a.x) * t - u[0] * k * 10, y: a.y + (b.y - a.y) * t - u[1] * k * 10 };
        const wing = (s) => ({ x: num(c.x - u[0] * 9 - u[1] * 5.5 * s), y: num(c.y - u[1] * 9 + u[0] * 5.5 * s) });
        const p = wing(1);
        const q = wing(-1);
        front.push(`<polyline points="${p.x},${p.y} ${num(c.x)},${num(c.y)} ${q.x},${q.y}" class="sa"/>`);
        box(Math.min(p.x, q.x, c.x), Math.min(p.y, q.y, c.y), Math.max(p.x, q.x, c.x), Math.max(p.y, q.y, c.y));
      }
    }
  }

  // 等长的记号：线段中点上一道（ticks）或两道（ticks2）短横，和线段垂直；@后面是从第一个点到第二个点的位置
  for (const [key, count] of [
    ['ticks', 1],
    ['ticks2', 2],
  ]) {
    for (const item of spec[key] || []) {
      const m = PAIR_RE(key).exec(item);
      if (!m) throw new Error(`plane 的 ${key} 每一项写成 两个点，后面可以跟@位置，比如 AB@0.5，现在是「${item}」`);
      const a = px(P(m[1], '等长记号'));
      const b = px(P(m[2], '等长记号'));
      const t = m[3] != null ? Number(m[3]) : 0.5;
      if (!(t > 0 && t < 1)) throw new Error(`plane 的 ${key} ${item} 的位置要在 0 和 1 之间`);
      const u = unit(b.x - a.x, b.y - a.y);
      if (!u[0] && !u[1]) throw new Error(`plane 的 ${key} ${item} 的两个点是同一个点`);
      for (let k = 0; k < count; k++) {
        const c = { x: a.x + (b.x - a.x) * t + u[0] * (k - (count - 1) / 2) * 6, y: a.y + (b.y - a.y) * t + u[1] * (k - (count - 1) / 2) * 6 };
        const p = { x: c.x - u[1] * 5, y: c.y + u[0] * 5 };
        const q = { x: c.x + u[1] * 5, y: c.y - u[0] * 5 };
        front.push(`<line x1="${num(p.x)}" y1="${num(p.y)}" x2="${num(q.x)}" y2="${num(q.y)}" class="sa"/>`);
        box(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.max(p.x, q.x), Math.max(p.y, q.y));
      }
    }
  }

  // 角：弧、度数、涂色
  for (const g of spec.angs || []) {
    const abc = toNames(`${g.a}${g.o}${g.b}`, 'angs', 3);
    const o = px(P(abc[1], '角'));
    const a = px(P(abc[0], '角'));
    const b = px(P(abc[2], '角'));
    // 画布的 y 向下，这里按数学的角算：逆时针是正的
    const a0 = Math.atan2(-(a.y - o.y), a.x - o.x);
    const a1 = Math.atan2(-(b.y - o.y), b.x - o.x);
    let d = norm(a1 - a0);
    if (Math.abs(d) < 1e-6) throw new Error(`plane 的角 ${g.a}${g.o}${g.b} 的两边重合`);
    if (g.dir === 'ccw' && d < 0) d += TAU;
    if (g.dir === 'cw' && d > 0) d -= TAU;
    const r = g.r ?? 14;
    if (!(finite(r) && r > 0)) throw new Error(`plane 的角 ${g.a}${g.o}${g.b} 的半径要是正数`);
    const n = Math.max(8, Math.ceil((Math.abs(d) * r) / 2.5));
    const arc = Array.from({ length: n + 1 }, (_, i) => {
      const t = a0 + (d * i) / n;
      return [o.x + Math.cos(t) * r, o.y - Math.sin(t) * r];
    });
    const ptsAttr = (list) => list.map((p) => `${num(p[0])},${num(p[1])}`).join(' ');
    if (g.fill) front.push(`<polygon points="${ptsAttr([[o.x, o.y], ...arc])}" class="sm"/>`);
    front.push(`<polyline points="${ptsAttr(arc)}" class="sa"/>`);
    box(Math.min(...arc.map((p) => p[0])), Math.min(...arc.map((p) => p[1])), Math.max(...arc.map((p) => p[0])), Math.max(...arc.map((p) => p[1])));
    if (g.label != null && g.label !== '') {
      const size = 14;
      const w = textW(g.label, size);
      const m = a0 + d / 2;
      const c = { x: o.x + Math.cos(m) * (r + 11), y: o.y - Math.sin(m) * (r + 11) };
      front.push(`<text x="${num(c.x)}" y="${num(c.y + size * 0.36)}" text-anchor="middle" class="sn">${esc(g.label)}</text>`);
      box(c.x - w / 2, c.y - size, c.x + w / 2, c.y + size * 0.4);
    }
    touch(g.o, null, 0);
    solid.add(g.o);
  }

  // 另写的字
  for (const t of spec.txt || []) {
    const c = px(t.at);
    const size = 15;
    const w = textW(t.s, size);
    const anchor = t.anchor || 'middle';
    const half = anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0;
    front.push(`<text x="${num(c.x)}" y="${num(c.y + size * 0.36)}" text-anchor="${anchor}" class="st">${esc(t.s)}</text>`);
    box(c.x - half, c.y - size, c.x - half + w, c.y + size * 0.4);
  }

  // 点和点的名字
  const hide = spec.hide || [];
  const nodots = spec.nodots || [];
  const gx = names.reduce((s, n) => s + pts[n][0], 0) / names.length;
  const gy = names.reduce((s, n) => s + pts[n][1], 0) / names.length;
  for (const n of names) {
    const c = px(pts[n]);
    if ((!hide.includes(n) || solid.has(n)) && !nodots.includes(n)) {
      front.push(`<circle cx="${num(c.x)}" cy="${num(c.y)}" r="2.7" class="sd"/>`);
      box(c.x - 2.7, c.y - 2.7, c.x + 2.7, c.y + 2.7);
    }
    if (hide.includes(n)) continue;
    let d;
    let gap = 12;
    const L = spec.labels?.[n];
    if (L) {
      const m = /^(l|r|t|b)(l|r|t|b)?(?:@(\d+(?:\.\d+)?))?$/.exec(L);
      if (!m) throw new Error(`plane 的点 ${n} 的名字方向写成 l r t b 或两个字母，后面可以跟 @距离，比如 rb 或 lt@22，现在是「${L}」`);
      const code = m[1] + (m[2] && m[2] !== m[1] ? m[2] : '');
      // 方向按画布算：x 向右、y 向下
      d = unit((code.includes('r') ? 1 : 0) - (code.includes('l') ? 1 : 0), (code.includes('b') ? 1 : 0) - (code.includes('t') ? 1 : 0));
      gap = m[3] ? Number(m[3]) : 12;
    } else if (outward[n] && uses[n] === 1) {
      // 只在一条线的头上：顺着线写到线头外头
      d = outward[n];
      gap = (beyond[n] || 0) + 10;
    } else {
      d = unit(pts[n][0] - gx, -(pts[n][1] - gy));
      if (!d[0] && !d[1]) d = [1, 0];
    }
    const size = 15;
    const w = textW(n, size);
    const at = { x: c.x + d[0] * gap, y: c.y + d[1] * gap };
    const anchor = d[0] > 0.35 ? 'start' : d[0] < -0.35 ? 'end' : 'middle';
    const tx = at.x + (anchor === 'start' ? w / 2 : anchor === 'end' ? -w / 2 : 0);
    front.push(`<text x="${num(tx)}" y="${num(at.y + size * 0.36)}" text-anchor="${anchor}" class="st">${esc(n)}</text>`);
    box(tx - w / 2, at.y - size, tx + w / 2, at.y + size * 0.4);
  }
  return { svg: back.join('') + front.join(''), box: [x0, y0, x1, y1] };
}

/** 课文里的写法 → 一份说明。各项用分号隔开：
 *   pts=A:-3,1;B:3,-2;O:0,0,lb@22     点：名字:横坐标,纵坐标,名字的方向（名字是一个字母，后面可以带撇：O′、C″）
 *   grid=6x4 或 grid=6x4@0,-1         方格纸：列x行，@后面是中心
 *   dots=6x4 或 dots=6x4@0,-1         点阵：列x行，@后面是中心
 *   lines=AB;CD  segs=OA;~PB;*TR  rights=AOC  pars=AB@0.3;CD  pard=EF  ticks=OC;O′C′  ticks2=CD;C′D′
 *   angs=1:AOC:14;2:COB:14:fill;30°:ABC:16:ccw+fill    角：名字:三个字母:半径:记号（fill 涂色，ccw、cw 强制方向）
 *   txt=a:-3.6,0.4;l:4.2,-0.4         另写的字：字:横坐标,纵坐标；hide=N,M 只画点不写名字；nodots=N,M 连点也不画；U=24 一个单位画成多少像素
 */
export function parsePlane(p) {
  const spec = { pts: {}, labels: {} };
  if (p.grid) {
    const m = /^(\d+)x(\d+)(?:@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?))?$/.exec(p.grid);
    if (!m) throw new Error(`plane 的 grid 写成 列x行，比如 grid=6x4，现在是「${p.grid}」`);
    spec.grid = { cols: Number(m[1]), rows: Number(m[2]), cx: m[3] ? Number(m[3]) : 0, cy: m[4] ? Number(m[4]) : 0 };
  }
  if (p.dots) {
    const m = /^(\d+)x(\d+)(?:@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?))?$/.exec(p.dots);
    if (!m) throw new Error(`plane 的 dots 写成 列x行，比如 dots=6x4，现在是「${p.dots}」`);
    spec.dots = { cols: Number(m[1]), rows: Number(m[2]), cx: m[3] ? Number(m[3]) : 0, cy: m[4] ? Number(m[4]) : 0 };
  }
  if (!p.pts) throw new Error('plane 要写 pts=名字:横坐标,纵坐标，比如 pts=A:-3,0;B:3,0;O:0,0');
  for (const item of p.pts.split(';')) {
    const [head, y, dir] = item.split(',');
    const i = head.indexOf(':');
    const name = head.slice(0, i);
    const x = head.slice(i + 1);
    if (i < 0 || !NAME_RE.test(name) || !isNum(x) || !isNum(y)) throw new Error(`plane 的点写成 名字:横坐标,纵坐标，名字是一个字母（后面可以带撇），现在是「${item}」`);
    if (spec.pts[name]) throw new Error(`plane 里点 ${name} 写了两次`);
    spec.pts[name] = [Number(x), Number(y)];
    if (dir) spec.labels[name] = dir;
  }
  for (const key of ['lines', 'segs', 'pars', 'pard', 'ticks', 'ticks2']) {
    spec[key] = (p[key] || '').split(';').filter(Boolean);
  }
  spec.rights = (p.rights || '')
    .split(';')
    .filter(Boolean)
    .map((s) => {
      toNames(s, 'rights', 3);
      return s;
    });
  spec.angs = (p.angs || '')
    .split(';')
    .filter(Boolean)
    .map((s) => {
      const [label, abc, r, flags] = s.split(':');
      if (!abc) throw new Error(`plane 的 angs 每一项写成 名字:三个字母:半径:记号，顶点在中间，比如 1:AOC:14，现在是「${s}」`);
      const abc3 = toNames(abc, 'angs', 3);
      const g = { label, a: abc3[0], o: abc3[1], b: abc3[2] };
      if (r && !isNum(r)) throw new Error(`plane 的角 ${abc} 的半径要是数字，现在是「${r}」`);
      if (r) g.r = Number(r);
      for (const f of (flags || '').split('+').filter(Boolean)) {
        if (f === 'fill') g.fill = true;
        else if (f === 'ccw' || f === 'cw') g.dir = f;
        else throw new Error(`plane 的角 ${abc} 的记号只有 fill、ccw、cw，现在是「${f}」`);
      }
      return g;
    });
  spec.txt = (p.txt || '')
    .split(';')
    .filter(Boolean)
    .map((s) => {
      const [t, xy, anchor] = s.split(':');
      const [x, y] = (xy || '').split(',');
      if (!t || !isNum(x) || !isNum(y)) throw new Error(`plane 的 txt 每一项写成 字:横坐标,纵坐标，比如 l:4.2,-0.4，现在是「${s}」`);
      if (anchor && !['start', 'middle', 'end'].includes(anchor)) throw new Error(`plane 的 txt 的对齐只有 start、middle、end，现在是「${anchor}」`);
      return { at: [Number(x), Number(y)], s: t, anchor };
    });
  spec.hide = (p.hide || '').split(',').filter(Boolean);
  spec.nodots = (p.nodots || '').split(',').filter(Boolean);
  if (p.U) {
    if (!isNum(p.U) || Number(p.U) <= 0) throw new Error(`plane 的 U 是一个单位画成多少像素，要是正数，现在是「${p.U}」`);
    spec.U = Number(p.U);
  }
  return spec;
}
