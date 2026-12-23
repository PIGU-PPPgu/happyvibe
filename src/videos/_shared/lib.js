// 开场视频的舞台通用件：时间轴、字幕、文字层、三维展位、几何体角色。
// 每一支片（src/videos/<名>/stage.js）只写分镜：给一个时间点，摆好这一刻的画面。
// 画面只由时间决定，不从上一格积累，所以渲染脚本可以一格一格地跳着截。
import * as THREE from 'three';
import { addLights, contactShadow, makeLine } from '../../islands/_shared/kit.js';
import { SOLIDS, buildSolid } from '../../islands/_shared/solids.js';

export const COL = {
  paper: new THREE.Color('#170f22'),
  ink: '#f6eefb',
  muted: '#bcabc6',
  line: '#594060',
  body: new THREE.Color('#46326a'),
  edge: new THREE.Color('#c79be0'),
  hi: new THREE.Color('#e9b321'),
  // 暗下去的几何体：面和棱都压向底色
  dimBody: new THREE.Color('#2a1d42'),
  dimEdge: new THREE.Color('#5b4576'),
};

// ---------- 时间与缓动 ----------

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
/** t 在 t0 到 t1 之间的进度，两头都卡住 */
export const seg = (t, t0, t1) => clamp01((t - t0) / Math.max(1e-6, t1 - t0));
export const easeOut = (p) => 1 - Math.pow(1 - p, 3);
export const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/** 从 0 长到 1，中间略过一点头再收回来 */
export const backOut = (p) => {
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};
export const mix = (a, b, p) => a + (b - a) * p;
const mixColor = (out, a, b, p) => out.copy(a).lerp(b, p);

// ---------- 文字层 ----------
// 文字都摆在 1280×720 的画框里，用 left/top 定位，--ax、--ay 是锚点（0 左或上，1 右或下）。
// 进出场只改透明度和 --s（缩放）、--dx/--dy（挪动），锚点不受影响。

export function el(parent, tag = 'div', cls = '', text = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  parent.append(n);
  return n;
}

export function put(node, x, y, ax = 0, ay = 0) {
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  node.style.setProperty('--ax', ax);
  node.style.setProperty('--ay', ay);
}

export function anim(node, { o = 1, s = 1, dx = 0, dy = 0 } = {}) {
  node.style.opacity = o;
  node.style.visibility = o <= 0.004 ? 'hidden' : 'visible';
  node.style.setProperty('--s', s);
  node.style.setProperty('--dx', `${dx}px`);
  node.style.setProperty('--dy', `${dy}px`);
}

/** 进场：进度 p 从 0 到 1，向上浮起并略微回弹 */
/** o 是这一场的深浅（比如不在主角位置时压到 0.4），进场时再乘上进度 */
export function pop(node, p, { dy = 18, from = 0.72, o = 1 } = {}) {
  const e = easeOut(p);
  anim(node, { o: o * e, s: from + (1 - from) * backOut(p), dy: (1 - e) * dy });
}

export function text(node, s) {
  if (node.textContent !== s) node.textContent = s;
}

/** 一句话切成字幕条：先按句末标点切，太长的句子再在逗号处切 */
export function chunks(line, max = 22) {
  const out = [];
  for (const sent of line.split(/(?<=[。！？；])/).filter(Boolean)) {
    if (sent.length <= max) {
      out.push(sent);
      continue;
    }
    let cur = '';
    for (const tok of sent.split(/(?<=[，、：])/)) {
      if (cur && cur.length + tok.length > max) {
        out.push(cur);
        cur = '';
      }
      cur += tok;
    }
    if (cur) out.push(cur);
  }
  return out;
}

// ---------- 三维 ----------
// 整支片只有一块画布。每个几何体占一块「展位」，展位之间隔得很远，谁的镜头里都拍不到别家；
// 画的时候一格一格地设视口（视口就是文字层里量好的那一块地方）。

export class GL {
  constructor(canvas, w, h) {
    this.w = w;
    this.h = h;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.scene = new THREE.Scene();
    addLights(this.scene);
    this.count = 0;
  }

  /** 新展位。dist 是镜头离几何体多远，越小越大 */
  spot(dist = 7) {
    const group = new THREE.Group();
    group.position.x = this.count++ * 100;
    this.scene.add(group);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(group.position.x, 0, dist);
    return { group, camera, mats: [] };
  }

  clear() {
    this.renderer.setScissorTest(false);
    this.renderer.clear(true, true, false);
  }

  /** 把 spot 的画面画进画框的 r（{x,y,w,h}，从左上角量） */
  draw(spot, r) {
    const rd = this.renderer;
    const y = this.h - r.y - r.h;
    rd.setViewport(r.x, y, r.w, r.h);
    rd.setScissor(r.x, y, r.w, r.h);
    rd.setScissorTest(true);
    for (const m of spot.mats) m.resolution.set(r.w, r.h);
    spot.camera.aspect = r.w / r.h;
    spot.camera.updateProjectionMatrix();
    spot.group.updateMatrixWorld(true);
    rd.render(this.scene, spot.camera);
  }
}

/** 一个现成的几何体（solids.js 的 SOLIDS 里的一种，或者自己给 { id, name, make }） */
export function actor(gl, def, { line = 2, shadow = 0.5, dist = 7 } = {}) {
  const spot = gl.spot(dist);
  const s = buildSolid(def, { w: 100, h: 100 }, { line });
  const rig = new THREE.Group();
  rig.add(s.model);
  const sh = contactShadow(shadow);
  sh.position.y = -1.35;
  rig.add(sh);
  spot.group.add(rig);
  for (const l of [s.edgeLine, ...s.curveLines]) if (l) spot.mats.push(l.obj.material);
  const A = {
    def,
    spot,
    rig,
    model: s.model,
    rec: s.rec,
    edgeLine: s.edgeLine,
    curveLines: s.curveLines,
    points: s.points,
    yaw: 0.62,
    pitch: 0.42,
    scale: 1,
    y: 0,
    /** 画进画框的 r。extra 在画之前还能再改一下 */
    draw(r, extra) {
      rig.rotation.x = A.pitch;
      s.model.rotation.y = A.yaw;
      s.model.scale.setScalar(Math.max(1e-4, A.scale));
      rig.position.set(0, A.y, 0);
      if (extra) extra(A);
      gl.draw(spot, r);
    },
    /**
     * 上色。faces、edges、verts 是要亮起来的序号（Set，不写或 null 表示都不亮）；
     * curves 是不是把曲线交线亮起来；dots 是不是画出顶点的点。
     */
    paint({ faces, edges, verts, curves = false, body = COL.body, edge = COL.edge, hi = COL.hi, dots = false } = {}) {
      const rec = s.rec;
      rec.faces.forEach((f, i) => {
        const m = f.mesh.material;
        m.color.copy(faces && faces.has(i) ? hi : body);
        // 面自己垫一层底色，侧面不靠灯也亮得起来（和观察台一样）
        m.emissive.copy(m.color).multiplyScalar(0.5);
      });
      if (s.edgeLine) rec.edges.forEach((_, i) => s.edgeLine.set(i, edges && edges.has(i) ? hi : edge));
      for (const l of s.curveLines) l.setAll(curves ? hi : edge);
      if (s.points) {
        s.points.obj.visible = dots;
        rec.verts.forEach((_, i) => s.points.set(i, verts && verts.has(i) ? hi : edge));
      }
    },
  };
  return A;
}

/** 按序号挑元素：pred 为真的留下序号 */
export const idx = (arr, pred) => arr.map((x, i) => (pred(x) ? i : -1)).filter((i) => i >= 0);

/** 模型上的一个点，画到画框 r 里的位置。p 是几何体自己的坐标（随几何体一起转） */
export function onScreen(a, r, p) {
  a.rig.updateMatrixWorld(true);
  const v = p.clone().applyMatrix4(a.model.matrixWorld).project(a.spot.camera);
  return { x: r.x + ((v.x + 1) / 2) * r.w, y: r.y + ((1 - v.y) / 2) * r.h };
}

/** 几何体上朝外的方向 n，现在朝着镜头的程度：1 正对，0 侧对，负数背对 */
export function faceDot(a, n) {
  a.rig.updateMatrixWorld(true);
  const q = new THREE.Quaternion();
  a.model.getWorldQuaternion(q);
  return n.clone().applyQuaternion(q).z;
}

export const facing = (a, n, min = 0.12) => faceDot(a, n) > min;

/** 在几个锚点里挑最朝着镜头的那个，画到画框 r 里的位置；都不朝着镜头就返回 null */
export function pickAnchor(a, anchors, r, pad = 26) {
  let best = null;
  for (const k of anchors) {
    const d = faceDot(a, k.n);
    if (d <= 0.12 || (best && d <= best.d)) continue;
    const s = onScreen(a, r, k.p);
    if (s.y < r.y + pad || s.y > r.y + r.h - pad) continue;
    best = { d, x: s.x, y: s.y };
  }
  return best;
}

const SVG = 'http://www.w3.org/2000/svg';
const svgEl = (svg, tag, cls) => {
  const n = document.createElementNS(SVG, tag);
  n.setAttribute('class', cls);
  svg.append(n);
  return n;
};

/** 引线：从标签边上拉一条线到几何体上的某个点，点上带一个圆点 */
export class Leader {
  constructor(svg) {
    this.line = svgEl(svg, 'line', 'lead');
    this.dot = svgEl(svg, 'circle', 'lead-dot');
    this.dot.setAttribute('r', 5);
    this.on = false;
  }
  set(on, x1, y1, x2, y2) {
    if (on !== this.on) {
      this.line.style.display = this.dot.style.display = on ? '' : 'none';
      this.on = on;
    }
    if (!on) return;
    this.line.setAttribute('x1', x1);
    this.line.setAttribute('y1', y1);
    this.line.setAttribute('x2', x2);
    this.line.setAttribute('y2', y2);
    this.dot.setAttribute('cx', x2);
    this.dot.setAttribute('cy', y2);
  }
}

// ---------- 时间轴 ----------

export function timeline(script, timing) {
  let T = 0;
  for (const sc of script.scenes) {
    sc.t0 = T;
    T += script.lead ?? 0.5; // 这几个缺省值和 scripts/lesson_video.py 里算全片时长的那段要一致
    sc.lines.forEach((ln, i) => {
      const m = timing.lines[ln.id];
      if (!m) throw new Error(`timing.json 里没有「${ln.id}」的配音时长，先跑配音`);
      // say 是念出来的字（多音字读错时在里面换同音字），只管配音；字幕和画面的触发时刻都用 text
      Object.assign(ln, m, { chunks: chunks(ln.text), scene: sc.id });
      ln.t0 = T;
      T += ln.dur;
      if (i < sc.lines.length - 1) T += script.gap ?? 0.2;
    });
    sc.t1 = T + (sc.hold ?? 0.6);
    T = sc.t1;
  }
  return T + (script.tail ?? 0.5);
}

/**
 * 启动舞台。scenes 是分镜：{ id, make(ctx) → { update(t) } }，t 是这一场开始后的秒数。
 * 返回 seek(t)：摆好第 t 秒的画面。时间轴上的每句话都按字数比例估出「说到哪个词」的时刻。
 */
export function start({ script, timing, scenes }) {
  const W = script.size[0];
  const H = script.size[1];
  const total = timeline(script, timing);
  const frame = document.getElementById('frame');
  frame.style.width = `${W}px`;
  frame.style.height = `${H}px`;
  for (const c of document.querySelectorAll('canvas')) {
    c.width = W;
    c.height = H;
  }
  const gl = new GL(document.getElementById('gl'), W, H);
  const fx = document.getElementById('fx').getContext('2d');
  const ui = document.getElementById('ui');
  const capText = document.getElementById('cap-text');

  const kicker = el(ui, 'p', 'kicker t mono', script.kicker);
  put(kicker, W - 64, 40, 1, 0);
  const head = el(ui, 'h2', 'head t');
  put(head, 64, 58);

  const byId = new Map(scenes.map((s) => [s.id, s]));
  const built = new Map();

  /** 这一刻该是哪一场 */
  const sceneAt = (t) => {
    let sc = script.scenes[0];
    for (const s of script.scenes) if (t >= s.t0) sc = s;
    return sc;
  };

  let current = null;

  function seek(t) {
    t = Math.max(0, Math.min(total - 1e-3, t));
    const sc = sceneAt(t);
    if (current !== sc.id) {
      // 换场：上一场藏起来（留着，回来还能用），这一场没建过就建
      for (const [id, b] of built) b.root.style.display = id === sc.id ? '' : 'none';
      current = sc.id;
    }
    if (!built.has(sc.id)) {
      const root = el(ui, 'section', 'scene');
      const ctx = {
        W,
        H,
        gl,
        fx,
        root,
        // 引线要真的 svg 元素：createElement('svg') 建出来的是 HTML 命名空间里的同名元素，里面的线一条也不显示
        svg: svgEl(root, 'svg', 'leads'),
        kicker,
        /** 这一场里，某句话说到某个词的时刻（秒，从这一场开始算）。nth 是第几次出现。
         *  按字幕里的字找：say 只换念法、字数和 text 一样（闸门把关），位置相同 */
        at(lineId, sub, nth = 0) {
          const ln = sc.lines.find((l) => l.id === lineId);
          if (!ln) throw new Error(`第 ${sc.id} 场用到别场的句子「${lineId}」`);
          let from = -1;
          for (let k = 0; k <= nth; k++) from = ln.text.indexOf(sub, from + 1);
          if (from < 0) throw new Error(`第 ${sc.id} 场「${lineId}」里找不到「${sub}」`);
          const f = (from + sub.length * 0.55) / ln.text.length;
          return ln.t0 - sc.t0 + ln.lead + Math.max(0, ln.dur - ln.lead - ln.tail) * f;
        },
        /** 某句话开始说、说完的时刻（秒，从这一场开始算） */
        span(lineId) {
          const ln = sc.lines.find((l) => l.id === lineId);
          if (!ln) throw new Error(`第 ${sc.id} 场用到别场的句子「${lineId}」`);
          const a = ln.t0 - sc.t0 + ln.lead;
          return [a, a + ln.dur - ln.lead - ln.tail];
        },
        /** 这一场一共多长 */
        length: sc.t1 - sc.t0,
        scene: sc,
      };
      ctx.svg.setAttribute('width', W);
      ctx.svg.setAttribute('height', H);
      const def = byId.get(sc.id);
      if (!def) throw new Error(`分镜里没有第 ${sc.id} 场`);
      built.set(sc.id, { root, ctx, inst: def.make(ctx), headKey: undefined, headSince: 0, lastLocal: -1 });
    }
    const b = built.get(sc.id);
    const local = t - sc.t0;
    // 画布只清不攒：上一格、上一场留下的都要擦掉
    gl.clear();
    fx.clearRect(0, 0, W, H);
    // update 里的 this 就是 ctx：这一场的 at、span 都从这里拿
    const title = b.inst.update.call(b.ctx, local) || '';
    // 标题换了就重新进场一次。顺着时间走过来的才知道它是这一刻换的；
    // 跳进来第一格（并行渲染各截一段时）按早就换过了算，不然那一格标题是空的
    const inOrder = b.lastLocal >= 0 && local <= b.lastLocal + 0.12;
    if (title !== b.headKey) {
      b.headKey = title;
      b.headSince = b.lastLocal < 0 ? Math.min(local, 0) : inOrder ? local : local - 1;
    }
    b.lastLocal = local;
    text(head, title);
    pop(head, seg(local, b.headSince, b.headSince + 0.45), { dy: 14 });

    // 字幕：按字数比例把一句话的时间分给各条字幕
    let cap = '';
    for (const ln of sc.lines) {
      const a = ln.t0 - t;
      if (a > 0.06 || a + ln.dur < -0.35) continue;
      const said = Math.max(0, ln.dur - ln.lead - ln.tail);
      let clock = ln.lead;
      for (const c of ln.chunks) {
        const next = clock + (said * c.length) / ln.text.length;
        if (t - ln.t0 < next + 0.12) {
          cap = c;
          break;
        }
        clock = next;
      }
    }
    if (cap) {
      text(capText, cap);
      capText.parentElement.style.opacity = 1;
    } else {
      capText.parentElement.style.opacity = 0;
    }
    // 片头从黑里亮出来，片尾暗下去
    document.getElementById('fade').style.opacity = Math.max(1 - seg(t, 0, 0.35), seg(t, total - 0.5, total));
  }

  seek(0);
  window.__gl = gl; // 给检查脚本用的句柄
  window.__duration = total;
  // 渲染脚本按这份时间轴摆配音，和画面用同一个算出来的结果
  window.__timeline = script.scenes.map((sc) => ({ id: sc.id, t0: sc.t0, t1: sc.t1, lines: sc.lines.map((l) => ({ id: l.id, t0: l.t0, dur: l.dur })) }));
  window.__seek = async (t) => {
    seek(t);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
  window.__probe = () => ({ scene: current, headline: built.get(current)?.headKey, caption: capText.textContent, capShown: capText.parentElement.style.opacity === '1' });
  window.__ready = true;
  return { seek, total };
}

export const solid = (id) => {
  const d = SOLIDS.find((s) => s.id === id);
  if (!d) throw new Error(`没有叫「${id}」的几何体`);
  return d;
};
