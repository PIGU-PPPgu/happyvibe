// 尺规作图的小件（作一作、作平行线）共用的一套：画 SVG 片段的小工具、圆规的样子、弧的路径、一段一段慢悠悠播放的动画。
// 这里只算几何、出片段、管计时，不碰页面。画面坐标 y 向下，角用「度」、顺时针是正的。
export const RAD = Math.PI / 180;
export const n = (v) => Math.round(v * 100) / 100;
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const smooth = (p) => p * p * (3 - 2 * p);
/** 从 c 出发、方向 ang（度）、长 r 的那一点 */
export const along = (c, ang, r) => [c[0] + Math.cos(ang * RAD) * r, c[1] + Math.sin(ang * RAD) * r];
/** p 在 c 的哪个方向（度） */
export const angOf = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]) / RAD;

export const line = (cls, a, b) => `<line class="${cls}" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`;
export const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;
export const text = (cls, p, s) => `<text class="${cls}" x="${n(p[0])}" y="${n(p[1] + 5)}" text-anchor="middle">${s}</text>`;
export const dot = (cls, p, r = 9) => `<circle class="${cls}" cx="${n(p[0])}" cy="${n(p[1])}" r="${r}"/>`;

/** 一条弧 { c 圆心, r 半径, from 起始方向, to 终止方向 } 画到 t（0 到 1）的路径。方向从 from 转到 to：差是正的就在画面上顺时针转 */
export function arcPath(a, t = 1) {
  const s = along(a.c, a.from, a.r), e = along(a.c, a.from + (a.to - a.from) * t, a.r);
  return `M${n(s[0])},${n(s[1])} A${n(a.r)},${n(a.r)} 0 0 ${a.to > a.from ? 1 : 0} ${n(e[0])},${n(e[1])}`;
}

/** 圆规：针尖 c、笔尖 p，两脚各长 leg。铰链在「针尖看笔尖」的方向再偏 β 的那一侧（side 是 +1 顺时针、−1 逆时针），
 *  一次画弧的中间不换边，铰链绕着针尖转过去 */
export function compassSvg(c, p, leg, side = -1) {
  const d = dist(c, p);
  const beta = Math.acos(Math.min(1, d / (2 * leg))) / RAD;
  const H = along(c, angOf(c, p) + side * beta, leg);
  const t = [p[0] - H[0], p[1] - H[1]], L = Math.hypot(...t), w = [p[0] - (t[0] / L) * 12, p[1] - (t[1] / L) * 12]; // 笔尖上 12 像素是铅笔木头
  return line('cv-leg', H, c) + line('cv-pencil', H, w) + line('cv-tip', w, p) + line('cv-handle', H, [H[0], H[1] - 16]) + dot('cv-hinge', H, 5) + dot('cv-hinge', [H[0], H[1] - 16], 3.5);
}
/** 圆规的铰链在哪（和 compassSvg 画的是同一个点） */
export const hingeOf = (c, p, leg, side = -1) => along(c, angOf(c, p) + (side * Math.acos(Math.min(1, dist(c, p) / (2 * leg)))) / RAD, leg);
/** 一条弧该让铰链在哪一侧：画到一半时铰链朝上（画面上 y 小的一边）的那一侧 */
export function sideFor(a, leg) {
  const beta = Math.acos(Math.min(1, a.r / (2 * leg))) / RAD, mid = (a.from + a.to) / 2;
  return Math.sin((mid + beta) * RAD) < Math.sin((mid - beta) * RAD) ? 1 : -1;
}

/** 一段一段播放动画的播放器。每段 { ms, run(p) }：run 把进度 p（0 到 1）画出来。
 *  计时只用 performance.now()：嵌在课页的 iframe 里时，回调带的时间戳和它起点不同，进度会算成负数。
 *  instant 为真（自测、截图摆位、「减少动态效果」）时不演，每一段直接落到末尾 */
export function createPlayer(instant) {
  const st = { raf: 0, seq: null };
  function cancel() {
    cancelAnimationFrame(st.raf);
    st.seq = null;
  }
  /** 动画还没完就想干别的：直接落到末尾 */
  function skip() {
    if (!st.seq) return;
    cancelAnimationFrame(st.raf);
    const { parts, i, onEnd } = st.seq;
    st.seq = null;
    for (let j = i; j < parts.length; j++) parts[j].run(1);
    onEnd();
  }
  function play(parts, onEnd) {
    cancel();
    if (instant) {
      for (const p of parts) p.run(1);
      return onEnd();
    }
    st.seq = { parts, i: 0, onEnd };
    let t0 = performance.now();
    const tick = () => {
      if (!st.seq) return; // 取消或者跳到末尾以后，排着的那一帧还会来一次
      const { parts, i, onEnd: end } = st.seq;
      const p = Math.min(1, (performance.now() - t0) / parts[i].ms);
      parts[i].run(p);
      if (p < 1) return (st.raf = requestAnimationFrame(tick));
      st.seq.i += 1;
      if (st.seq.i < parts.length) {
        t0 = performance.now();
        st.raf = requestAnimationFrame(tick);
      } else {
        st.seq = null;
        end();
      }
    };
    st.raf = requestAnimationFrame(tick);
  }
  return { play, skip, cancel, busy: () => !!st.seq, seq: () => st.seq };
}

/** 画一条射线的几段：尺子放上、铅笔沿着尺子画、尺子拿开。run 把 { kind: 'ray', … } 交给 put */
export function rayParts(from, to, put, ms) {
  const len = dist(from, to), ang = angOf(from, to), e = smooth;
  return [
    { ms: ms.ruler, run: (t) => put({ kind: 'ray', from, to, len, ang, t: 0, ruler: e(t) }) },
    { ms: ms.draw, run: (t) => put({ kind: 'ray', from, to, len, ang, t, ruler: 1 }) },
    { ms: ms.ruler, run: (t) => put({ kind: 'ray', from, to, len, ang, t: 1, ruler: 1 - e(t) }) },
  ];
}
/** 尺子（半透明的一条，下边是靠着画线的那条边）和正在画的线、铅笔 */
export function raySvg(m, cls) {
  const at = lerp(m.from, m.to, m.t);
  return `<g class="${cls}-ruler" opacity="${n(m.ruler)}" transform="translate(${n(m.from[0])},${n(m.from[1])}) rotate(${n(m.ang)})"><rect x="-26" y="-22" width="${n(m.len + 42)}" height="22" rx="4"/><line x1="-26" y1="0" x2="${n(m.len + 16)}" y2="0"/></g>` + (m.t > 0 ? line(`${cls}-new`, m.from, at) : '') + dot(`${cls}-pen`, at, 4.5);
}
/** 圆规画一条弧的几段：落下来（先悬在上方 30 像素，再落到针尖上）、[张开]、画弧、抬起来。
 *  open0 是落下来时开口是半径的几倍（1 就是开口不变；小于 1 要配 open 段张开）；withOpen 为真才有一段张开 */
export function arcParts(a, leg, side, put, ms, open0 = 1) {
  const e = smooth, up = [a.c[0], a.c[1] - 30];
  const putC = (c, p, alpha, trail) => put({ kind: 'compass', c, p, alpha, trail, side });
  const parts = [
    { ms: ms.hover, run: (t) => putC(up, along(up, a.from, a.r * open0), e(t)) },
    { ms: ms.settle, run: (t) => putC(lerp(up, a.c, e(t)), along(lerp(up, a.c, e(t)), a.from, a.r * open0), 1) },
  ];
  if (open0 < 1) parts.push({ ms: ms.open, run: (t) => putC(a.c, along(a.c, a.from, a.r * (open0 + (1 - open0) * e(t))), 1) });
  parts.push({ ms: ms.sweep, run: (t) => putC(a.c, along(a.c, a.from + (a.to - a.from) * t, a.r), 1, arcPath(a, t)) });
  parts.push({ ms: ms.lift, run: (t) => putC(lerp(a.c, up, e(t)), lerp(along(a.c, a.to, a.r), [along(a.c, a.to, a.r)[0], along(a.c, a.to, a.r)[1] - 30], e(t)), 1 - e(t), arcPath(a)) });
  return parts;
}
/** 量一条线段：针尖落在 c、笔尖落到 p（开口从小张到 |cp|）、抬起来 */
export function measureParts(c, p, leg, side, put, ms) {
  const e = smooth, up = [c[0], c[1] - 30], dir = angOf(c, p), len = dist(c, p);
  const putC = (cc, pp, alpha) => put({ kind: 'compass', c: cc, p: pp, alpha, side });
  return [
    { ms: ms.hover, run: (t) => putC(up, along(up, dir, 10), e(t)) },
    { ms: ms.settle, run: (t) => putC(lerp(up, c, e(t)), along(lerp(up, c, e(t)), dir, 10), 1) },
    { ms: ms.open, run: (t) => putC(c, along(c, dir, 10 + (len - 10) * e(t)), 1) },
    { ms: ms.lift, run: (t) => putC(lerp(c, up, e(t)), lerp(p, [p[0], p[1] - 30], e(t)), 1 - e(t)) },
  ];
}
/** 圆规（连同画出来的那截弧）、尺子正在画的东西 */
export function animSvg(m, leg, cls) {
  if (m.kind === 'ray') return raySvg(m, cls);
  return (m.trail ? path(`${cls}-trail`, m.trail) : '') + `<g opacity="${n(m.alpha)}">${compassSvg(m.c, m.p, leg, m.side)}</g>`;
}
