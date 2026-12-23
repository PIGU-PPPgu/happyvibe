// 1.1 生活中的立体图形 · 开场讲解：分镜。
// 每一场的 update(t) 只看 t（这一场开始后的秒数）摆画面，不从上一格积累。
// 配音每句多长在 timing.json 里；改了讲解词要重出配音，画面会跟着新长度重排。
// 几何体都从 islands/_shared/solids.js 来，和课页里「立体图形观察台」是同一份模型。
import * as THREE from 'three';
import { makeLine, contactShadow } from '../../islands/_shared/kit.js';
import { box, prism, ring, outward } from '../../islands/_shared/solids.js';
import { start, actor, solid, el, put, anim, pop, text, seg, easeOut, easeInOut, backOut, mix, idx, onScreen, faceDot, pickAnchor, Leader, COL } from '../_shared/lib.js';
import script from './video.json';
import timing from './timing.json';

const R = (x, y, w, h) => ({ x, y, w, h });
/** 以中心定位的一块 */
const cellR = (cx, cy, w, h) => R(cx - w / 2, cy - h / 2, w, h);
const SIZE = { w: 100, h: 100 };
const PITCH = 0.42;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 摆一个字：p 是进场进度 */
function label(parent, cls, str, x, y, ax = 0, ay = 0) {
  const n = el(parent, 'p', `t ${cls}`, str);
  put(n, x, y, ax, ay);
  anim(n, { o: 0 });
  return n;
}

// ---------- 搭实物 ----------

const std = (color, flat = true) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0,
    flatShading: flat,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    emissive: color,
    emissiveIntensity: 0.5,
  });
const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: opacity < 1, opacity });
const c = (hex) => new THREE.Color(hex);
const tint = (m, from, p, to = COL.body) => {
  m.color.copy(from).lerp(to, p);
  if (m.emissive && m.emissiveIntensity !== 0) m.emissive.copy(m.color);
};

/** 自己搭的实物（文具盒这些）：一块展位加一个支架 */
function object(gl, dist) {
  const spot = gl.spot(dist);
  const rig = new THREE.Group();
  spot.group.add(rig);
  const model = new THREE.Group();
  rig.add(model);
  const o = {
    spot,
    rig,
    model,
    yaw: 0.62,
    pitch: PITCH,
    scale: 1,
    y: 0,
    line(pairs, color, width = 2.5, opacity = 0.999) {
      const l = makeLine(pairs, width, SIZE, opacity);
      l.setAll(color);
      spot.mats.push(l.obj.material);
      model.add(l.obj);
      return l;
    },
    /** 让底面落在和小件里的几何体同一个高度：hh 是底面到中心的距离 */
    ground(hh) {
      o.y = (hh - 0.75) * Math.cos(PITCH);
      return o;
    },
    draw(r) {
      rig.rotation.x = o.pitch;
      model.rotation.y = o.yaw;
      model.scale.setScalar(Math.max(1e-4, o.scale));
      rig.position.y = o.y;
      gl.draw(spot, r);
    },
  };
  return o;
}

/** 文具盒：扁扁的长方体，金色，顶面正中一道拉链 */
function makeCase(gl) {
  const o = object(gl, 6.2).ground(0.36);
  const rec = box(1.05, 0.36, 0.62);
  outward(rec);
  const own = c('#e2a53c');
  const ownEdge = c('#8a5a10');
  const mats = rec.faces.map((f) => {
    const m = std(own);
    f.mesh.material = m;
    o.model.add(f.mesh);
    return m;
  });
  const lines = o.line(rec.edges.map((e) => [e.a, e.b]), ownEdge);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.03, 0.07), basic('#3a2a08'));
  zip.position.y = 0.365;
  o.model.add(zip);
  o.drain = (p) => {
    mats.forEach((m) => tint(m, own, p));
    lines.setAll(ownEdge.clone().lerp(COL.edge, p));
    zip.scale.z = Math.max(1e-3, 1 - p);
    zip.visible = p < 0.97;
  };
  return o;
}

/** 魔方：黑色的芯，六个面各贴九块彩色的小片 */
function makeCube(gl) {
  const half = 0.78;
  const o = object(gl, 6.2).ground(half);
  const plastic = c('#141218');
  const body = std(plastic, false);
  o.model.add(new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.56, 1.56), body));
  const stick = [];
  const faces = [
    [[0, 0, 1], '#d82b2b'],
    [[0, 0, -1], '#f07a1e'],
    [[1, 0, 0], '#2367d6'],
    [[-1, 0, 0], '#22a84c'],
    [[0, 1, 0], '#f4f4f4'],
    [[0, -1, 0], '#f3d21b'],
  ];
  for (const [n, color] of faces) {
    const N = V(...n);
    const U = Math.abs(n[1]) === 1 ? V(1, 0, 0) : V(0, 1, 0);
    const T = new THREE.Vector3().crossVectors(N, U);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const m = basic(color);
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), m);
        p.position.copy(N).multiplyScalar(half + 0.004).addScaledVector(U, a * 0.5).addScaledVector(T, b * 0.5);
        p.lookAt(p.position.clone().add(N));
        o.model.add(p);
        stick.push({ p, m, own: c(color) });
      }
  }
  const edges = [];
  for (const a of [-half, half])
    for (const b of [-half, half]) {
      edges.push([V(a, b, -half), V(a, b, half)], [V(a, -half, b), V(a, half, b)], [V(-half, a, b), V(half, a, b)]);
    }
  const lines = o.line(edges, COL.edge, 2.5, 0.999);
  lines.obj.material.opacity = 0;
  o.drain = (p) => {
    stick.forEach((s) => {
      s.m.color.copy(s.own).lerp(COL.body, p);
      s.p.visible = p < 0.8;
    });
    tint(body, plastic, p);
    lines.obj.material.opacity = seg(p, 0.35, 1);
  };
  return o;
}

/** 笔筒：六棱柱，口是开的，里面插着三支笔 */
function makePen(gl) {
  const o = object(gl, 6.2).ground(0.75);
  const rec = prism(ring(6, 0.72, -0.75), ring(6, 0.72, 0.75));
  outward(rec);
  const own = c('#3aa0a6');
  const ownEdge = c('#1b5f5c');
  const mats = rec.faces.map((f) => {
    const m = std(own);
    f.mesh.material = m;
    o.model.add(f.mesh);
    return m;
  });
  // 棱柱的最后两个面是上、下底面；上底面先藏着，露出口子
  const top = rec.faces[6].mesh;
  top.visible = false;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.6, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), basic('#1f5f63'));
  inner.position.y = 0.5;
  o.model.add(inner);
  const lines = o.line(rec.edges.map((e) => [e.a, e.b]), ownEdge);
  const pens = ['#d94848', '#f2c14e', '#3b6fd6'].map((color, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 12), basic(color));
    const a = i * 2.1 + 0.4;
    m.position.set(Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3);
    m.rotation.set((i - 1) * 0.1, 0, (i - 1) * 0.16);
    o.model.add(m);
    return m;
  });
  o.drain = (p) => {
    mats.forEach((m) => tint(m, own, p));
    lines.setAll(ownEdge.clone().lerp(COL.edge, p));
    const keep = 1 - seg(p, 0, 0.6);
    pens.forEach((m) => m.scale.set(Math.max(1e-3, keep), Math.max(1e-3, keep), Math.max(1e-3, keep)));
    inner.visible = p < 0.5;
    top.visible = p >= 0.5;
  };
  return o;
}

/** 足球的贴图：白底，正十二面体各个顶点的方向上各一块黑五边形 */
function ballTexture() {
  const w = 1024;
  const h = 512;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  const img = g.createImageData(w, h);
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [0, 1, phi], [0, 1, -phi], [0, -1, phi], [0, -1, -phi],
    [1, phi, 0], [1, -phi, 0], [-1, phi, 0], [-1, -phi, 0],
    [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1],
  ];
  const P = raw.map((v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return v.map((x) => x / l);
  });
  for (let j = 0; j < h; j++) {
    const th = ((j + 0.5) / h) * Math.PI;
    const st = Math.sin(th);
    const ct = Math.cos(th);
    for (let i = 0; i < w; i++) {
      const ph = ((i + 0.5) / w) * Math.PI * 2;
      // 与 three 的球面展开一一对应：方位角从 -x 起算
      const x = -Math.cos(ph) * st;
      const z = Math.sin(ph) * st;
      let best = -1;
      for (const p of P) best = Math.max(best, x * p[0] + ct * p[1] + z * p[2]);
      const k = (j * w + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = best > Math.cos(0.36) ? 26 : 238;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 足球：一层紫色的球，外面套一层带花纹的球；褪色时把花纹那层退掉 */
function makeBall(gl) {
  const o = object(gl, 6.2).ground(0.95);
  const own = c('#f1f1f1');
  const plain = std(own, false);
  o.model.add(new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 32), plain));
  const skin = new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.6, transparent: true, opacity: 1 });
  const skinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.957, 64, 40), skin);
  o.model.add(skinMesh);
  o.drain = (p) => {
    tint(plain, own, p);
    skin.opacity = 1 - seg(p, 0, 0.8);
    skinMesh.visible = p < 0.8;
  };
  return o;
}

/** 漏斗：上面是圆锥形的口，下面接一根管子 */
function makeFunnel(gl) {
  const o = object(gl, 6.2).ground(0.85);
  const own = c('#ece8ef');
  const mats = [];
  const part = (geo, y, flat) => {
    const m = std(own, flat);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = y;
    o.model.add(mesh);
    mats.push(m);
    return mesh;
  };
  part(new THREE.CylinderGeometry(0.98, 0.16, 1.0, 48, 1, true), 0.25, false);
  part(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 24, 1, true), -0.55, false);
  const rim = part(new THREE.TorusGeometry(0.98, 0.045, 12, 64), 0.75, false);
  rim.rotation.x = Math.PI / 2;
  o.drain = (p) => mats.forEach((m) => tint(m, own, p));
  return o;
}

// ---------- 第 0 场 片头 ----------

const title = {
  id: 'title',
  make({ root, gl, W }) {
    const sup = el(root, 'p', 't sup', '北师大版 · 七年级上册 · 第一章 丰富的图形世界');
    put(sup, W / 2, 196, 0.5, 0.5);
    const h1 = el(root, 'h1', 't title');
    el(h1, 'b', '', '1.1');
    el(h1, 'span', '', '生活中的立体图形');
    put(h1, W / 2, 312, 0.5, 0.5);
    const row = ['box', 'cube', 'prism6', 'sphere', 'cone'].map((id) => actor(gl, solid(id), { dist: 6.8 }));
    return {
      update(t) {
        pop(sup, seg(t, 0.1, 0.7));
        pop(h1, seg(t, 0.3, 0.95), { dy: 26 });
        row.forEach((a, i) => {
          a.scale = Math.max(1e-4, backOut(seg(t, 0.8 + i * 0.13, 1.45 + i * 0.13)));
          a.yaw = 0.62 + t * 0.28;
          a.paint();
          a.draw(cellR(285 + i * 177.5, 505, 210, 210));
        });
        return '';
      },
    };
  },
};

// ---------- 第 1 场 书桌 ----------

const desk = {
  id: 'desk',
  make({ root, gl, fx, W }) {
    const cells = Array.from({ length: 5 }, (_, i) => R(84 + i * 232, 196, 196, 240));
    const cx = (i) => cells[i].x + cells[i].w / 2;
    const items = [
      { name: '文具盒', solid: '长方体', o: makeCase(gl) },
      { name: '魔方', solid: '正方体', o: makeCube(gl) },
      { name: '笔筒', solid: '棱柱', o: makePen(gl) },
      { name: '足球', solid: '球', o: makeBall(gl) },
      { name: '漏斗', solid: '圆锥', o: makeFunnel(gl) },
    ];
    items.forEach((it, i) => {
      it.n1 = label(root, 'name', it.name, cx(i), 420, 0.5);
      it.n2 = label(root, 'solid-name', it.solid, cx(i), 480, 0.5);
    });
    // 漏斗看成几何体时，换成和观察台一样的圆锥（下面那根管子不算）
    const coneA = actor(gl, solid('cone'), { dist: 6.2, shadow: 0 });
    return {
      update(t) {
        const named = items.map((it) => this.at('l01', it.name));
        const again = items.map((it) => this.at('l03', it.name));
        const sol = ['长方体', '正方体', '棱柱', '是球', '圆锥'].map((s) => this.at('l03', s));
        const tDrain = this.at('l02', '只看形状') - 0.6;
        const drain = easeInOut(seg(t, tDrain, tDrain + 1.6));
        const tFun = this.at('l03', '漏斗');
        const pulse = (tc) => 1 + 0.08 * Math.sin(Math.PI * seg(t, tc, tc + 0.5));
        // 桌面：一块厚边的板，画在几何体后面
        fx.globalAlpha = easeOut(seg(t, 0.1, 0.6));
        fx.fillStyle = '#2e2149';
        fx.beginPath();
        fx.roundRect(52, 384, 1176, 16, 8);
        fx.fill();
        fx.fillStyle = 'rgba(246,238,251,0.1)';
        fx.beginPath();
        fx.roundRect(52, 384, 1176, 3, 2);
        fx.fill();
        fx.globalAlpha = 1;
        // 一开场五样东西就摆在桌上；念到谁，谁跳一下、出名字
        items.forEach((it, i) => {
          let k = backOut(seg(t, 0.3 + i * 0.16, 0.85 + i * 0.16)) * pulse(named[i]) * pulse(again[i]);
          if (i === 4) k *= 1 - easeInOut(seg(t, tFun, tFun + 0.35));
          it.o.scale = Math.max(1e-4, k);
          it.o.yaw = 0.62 + t * 0.16;
          it.o.drain(drain);
          it.o.draw(cells[i]);
          pop(it.n1, seg(t, named[i], named[i] + 0.45), { dy: 10 });
          pop(it.n2, seg(t, sol[i], sol[i] + 0.45), { dy: 10 });
        });
        coneA.scale = Math.max(1e-4, backOut(seg(t, tFun + 0.25, tFun + 0.75)));
        coneA.yaw = 0.62 + t * 0.16;
        coneA.paint();
        coneA.draw(cells[4]);
        return '书桌上的五样东西';
      },
    };
  },
};

// ---------- 第 2 场 分三类 ----------

const family = {
  id: 'family',
  make({ root, gl, at, span }) {
    const Y = 250;
    const cols = [
      {
        key: 'zhu', name: '柱体', x: 64,
        items: [['prism3', '三棱柱', '棱柱'], ['box', '长方体', '棱柱'], ['cube', '正方体', '棱柱'], ['prism6', '六棱柱', '棱柱'], ['cylinder', '圆柱', '圆柱']],
      },
      {
        key: 'zhui', name: '锥体', x: 690,
        items: [['pyramid3', '三棱锥', '棱锥'], ['pyramid4', '四棱锥', '棱锥'], ['cone', '圆锥', '圆锥']],
      },
      { key: 'qiu', name: '球体', x: 1066, items: [['sphere', '球', '曲面']] },
    ];
    let k = 0;
    for (const col of cols) {
      col.head = label(root, 'col-head', col.name, col.x, 158);
      col.bar = el(root, 'div', 'gbar t');
      put(col.bar, col.x, 228);
      col.bar.style.width = '76px';
      anim(col.bar, { o: 0 });
      col.sep = el(root, 'div', 'sep');
      Object.assign(col.sep.style, { left: `${col.x - 20}px`, top: '150px', height: '400px' });
      anim(col.sep, { o: 0 });
      col.nodes = col.items.map(([id, name, tag], j) => {
        const w = id === 'sphere' ? 130 : 110;
        const cx = col.x + j * 118 + w / 2;
        const a = actor(gl, solid(id), { dist: id === 'sphere' ? 5.4 : 5.2, shadow: 0.4 });
        return { a, k: k++, r: R(cx - w / 2, Y, w, 120), name: label(root, 'name sm', name, cx, 382, 0.5), tag: label(root, 'tag', tag, cx, 428, 0.5) };
      });
    }
    cols[0].extra = [1, 2].map((j) => label(root, 'tag', '四棱柱', cols[0].x + j * 118 + 55, 484, 0.5));
    // 说到哪一类，哪一类亮着，其余两栏暗下去
    const focus = [
      { t: at('l04', '柱体') - 0.1, key: 'zhu' },
      { t: at('l04', '锥体') - 0.1, key: 'zhui' },
      { t: at('l04', '球体') - 0.1, key: 'qiu' },
      { t: span('l05')[0] - 0.2, key: 'zhu' },
      { t: span('l07')[0] - 0.2, key: 'zhui' },
      { t: span('l08')[0] - 0.2, key: 'qiu' },
    ];
    /** 这一栏在 t 这一刻暗下去多少（0 正常，1 全暗） */
    const dimOf = (key, t) => {
      let was = 0;
      for (const f of focus) {
        if (t < f.t - 0.4) break;
        was = mix(was, f.key === key ? 0 : 1, easeInOut(seg(t, f.t - 0.4, f.t + 0.15)));
      }
      return was;
    };
    const body = new THREE.Color();
    const edge = new THREE.Color();
    return {
      update(t) {
        const named = cols.map((col) => this.at('l04', col.name) - 0.1);
        const tTag = {
          棱柱: this.at('l06', '棱柱'), 圆柱: this.at('l06', '圆柱'), 四棱柱: this.at('l06', '四棱柱'),
          棱锥: this.at('l07', '棱锥'), 圆锥: this.at('l07', '圆锥'), 曲面: span('l08')[0],
        };
        const pulse = (tc) => 1 + 0.1 * Math.sin(Math.PI * seg(t, tc, tc + 0.5));
        const lit = (tc, dur = 1.8) => t >= tc && t < tc + dur;
        cols.forEach((col, ci) => {
          pop(col.head, seg(t, named[ci], named[ci] + 0.45), { dy: 10 });
          anim(col.bar, { o: easeOut(seg(t, named[ci] + 0.15, named[ci] + 0.6)), s: easeOut(seg(t, named[ci] + 0.15, named[ci] + 0.6)) });
          anim(col.sep, { o: ci ? easeOut(seg(t, named[ci] - 0.1, named[ci] + 0.4)) : 0 });
          const dim = dimOf(col.key, t);
          const dimO = 1 - 0.62 * dim;
          body.copy(COL.body).lerp(COL.dimBody, dim);
          edge.copy(COL.edge).lerp(COL.dimEdge, dim);
          col.nodes.forEach((n, j) => {
            const [id, , tag] = col.items[j];
            let scale = backOut(seg(t, 0.3 + n.k * 0.09, 0.8 + n.k * 0.09));
            const set = (pred) => new Set(idx(n.a.rec.faces, pred));
            let faces = null;
            let dots = false;
            let verts = null;
            if (col.key === 'zhu') {
              if (lit(this.at('l05', '底面'))) faces = set((f) => f.kind === 'base');
              if (lit(tTag.棱柱)) scale *= pulse(tTag.棱柱);
              if (id === 'cylinder' && lit(tTag.圆柱)) faces = set((f) => f.kind === 'base');
              if ((id === 'box' || id === 'cube') && lit(tTag.四棱柱, 2.2)) scale *= pulse(tTag.四棱柱);
            }
            if (col.key === 'zhui') {
              if (lit(this.at('l07', '底面'))) faces = set((f) => f.kind === 'base');
              if (lit(this.at('l07', '顶点'))) {
                dots = true;
                verts = new Set(n.a.rec.verts.map((_, i) => i));
              }
            }
            if (col.key === 'qiu' && t >= tTag.曲面) faces = new Set([0]);
            n.a.scale = Math.max(1e-4, scale);
            n.a.yaw = 0.62 + t * 0.2 + j * 0.7;
            n.a.paint({ faces, verts, dots, body, edge });
            n.a.draw(n.r);
            pop(n.name, seg(t, named[ci] + 0.15 + j * 0.08, named[ci] + 0.6 + j * 0.08), { dy: 8, o: dimO });
            pop(n.tag, seg(t, tTag[tag], tTag[tag] + 0.45), { dy: 8, o: dimO });
          });
        });
        cols[0].extra.forEach((n) => pop(n, seg(t, tTag.四棱柱, tTag.四棱柱 + 0.45), { dy: 8 }));
        return '几何体分三类';
      },
    };
  },
};

// ---------- 引线标签 ----------

/** 标在几何体左边或右边的名字，拉一条线到几何体上 */
function leaderChip(root, svg, str) {
  const n = el(root, 'span', 'chip t', str);
  const lead = new Leader(svg);
  let w = 0;
  anim(n, { o: 0 });
  return (on, side, x, y, tx, ty, p = 1) => {
    if (!w) w = n.offsetWidth;
    pop(n, on ? p : 0, { dy: 0 });
    put(n, x, y, side === 'right' ? 0 : 1, 0.5);
    lead.set(on && p > 0.4, side === 'right' ? x : x - w, y, tx, ty);
  };
}

/**
 * 引线的落点定住：标签进场一会儿（t 秒）之后，按几何体那时候的姿态（yaw、pitch）排一份锚点顺序。
 * 每帧重挑「最朝着镜头的」不行：几何体在慢慢转，最朝着镜头的面会换人，落点就从一个面跳到另一个面。
 * 这里只算方向，不动舞台上的矩阵（画面只由时间决定）。
 */
function lockedOrder(anchors, t, pitch) {
  const yaw = 0.62 + t * 0.1;
  const facing = (k) => k.n.clone().applyAxisAngle(V(0, 1, 0), yaw).applyAxisAngle(V(1, 0, 0), pitch).z;
  return anchors.map((_, j) => j).sort((a, b) => facing(anchors[b]) - facing(anchors[a]));
}

/** 按定好的顺序找落点：排前面还朝着镜头、又在画框里的那个；都不行才退回到现在最朝着镜头的 */
function anchorFor(hero, r, anchors, order) {
  for (const j of order) {
    const k = anchors[j];
    if (faceDot(hero, k.n) <= 0.12) continue;
    const s = onScreen(hero, r, k.p);
    if (s.y >= r.y + 34 && s.y <= r.y + r.h - 34) return s;
  }
  return pickAnchor(hero, anchors, r, 34);
}

/** 数数用的序号，第 i 个上面写 i + 1 */
function badges(root, n) {
  return Array.from({ length: n }, (_, i) => label(root, 'num mono', String(i + 1), 0, 0, 0.5, 0.5));
}
const placeBadge = (b, on, x, y, p = 1) => {
  pop(b, on ? p : 0, { dy: 0, from: 0.4 });
  if (on) put(b, x, y, 0.5, 0.5);
};

// ---------- 第 3 场 棱柱的各个部分 ----------

const parts = {
  id: 'parts',
  make({ root, gl, svg }) {
    const r = R(60, 150, 560, 450);
    const hero = actor(gl, solid('prism6'), { dist: 6.6 });
    hero.points.obj.material.size = 16; // 视频里顶点的点画大一点
    const [dBase, dSide, dEdge, dVert] = hero.def.parts(hero.rec);
    const all = (list) => new Set(list);
    // 斜棱柱：上下底面错开，侧棱斜着
    const skew = actor(
      gl,
      { id: 'skew', name: '斜棱柱', make: () => prism(ring(6, 0.9, -0.5), ring(6, 0.9, 0.5).map((p) => p.clone().add(V(0.95, 0, 0.45)))) },
      { dist: 7.4, shadow: 0.3 },
    );
    const skewR = R(610, 380, 200, 190);
    const rows = [
      ['底面', '2 个', '上、下两个面，形状相同、大小也相同'],
      ['侧面', '6 个', '连接两个底面的面'],
      ['侧棱', '6 条', '相邻两个侧面的交线，不在底面上'],
      ['顶点', '12 个', '棱与棱相交的地方'],
    ].map(([n, k, note], i) => {
      const y = 168 + i * 104;
      const bar = el(root, 'div', 'bar');
      Object.assign(bar.style, { left: '760px', top: `${y + 10}px` });
      anim(bar, { o: 0 });
      return { bar, a: label(root, 'rname', n, 784, y), b: label(root, 'rcount mono', k, 1216, y + 4, 1), c: label(root, 'note', note, 784, y + 60) };
    });
    const chips = [leaderChip(root, svg, '底面'), leaderChip(root, svg, '侧面'), leaderChip(root, svg, '侧棱'), leaderChip(root, svg, '顶点')];
    const nums = badges(root, 6);
    const straight = label(root, 'label', '直棱柱', 520, 168, 1, 0.5);
    const slanted = label(root, 'label', '斜棱柱', 710, 352, 0.5);
    return {
      update(t) {
        const T = [this.at('l09', '底面'), this.at('l10', '侧面'), this.at('l11', '侧棱'), this.span('l12')[0] + 0.1];
        const [tB, tS, tE, tV] = T;
        const tSix = this.at('l10', '六个侧面');
        const tR = this.at('l11', '直棱柱');
        // 说「上、下两个底面」时镜头低下去，从下面看一眼下底面
        const under = Math.min(easeInOut(seg(t, tB, tB + 0.7)), 1 - easeInOut(seg(t, tB + 2.2, tB + 2.9)));
        hero.pitch = mix(0.42, -0.5, under);
        hero.yaw = 0.62 + t * 0.1;
        hero.scale = Math.max(1e-4, backOut(seg(t, 0, 0.6)));
        const on = (a, b) => t >= a - 0.1 && t < b - 0.1;
        let faces = new Set();
        let edges = new Set();
        let verts = new Set();
        let dots = false;
        let counted = 0;
        if (on(tB, tS)) faces = all(dBase.lit.faces);
        if (on(tS, tE)) {
          // 先六个一起亮；说「六个侧面」时再一个一个数
          counted = t >= tSix - 0.2 ? Math.min(6, Math.floor((t - tSix + 0.2) / 0.3) + 1) : 6;
          faces = all(dSide.lit.faces.slice(0, counted));
        }
        if (on(tE, tV)) edges = all(dEdge.lit.edges);
        if (t >= tV - 0.1) {
          verts = all(dVert.lit.verts);
          dots = true;
        }
        hero.paint({ faces, edges, verts, dots });
        hero.draw(r);
        nums.forEach((b, k) => {
          const f = hero.rec.faces[dSide.lit.faces[k]];
          const s = onScreen(hero, r, f.center);
          placeBadge(b, on(tS, tE) && t >= tSix - 0.2 && k < counted, s.x, s.y, seg(t, tSix - 0.2 + k * 0.3, tSix + 0.05 + k * 0.3));
        });
        // 引线标签：每个零件挑一个最朝着镜头的地方
        const order = [dBase, dSide, dEdge, dVert].map((d, i) => lockedOrder(d.anchors, T[i] + 1.2, i === 0 ? -0.5 : 0.42));
        const states = [
          [on(tB, tS), dBase, 'right'],
          [on(tS, tE), dSide, 'right'],
          [on(tE, tV), dEdge, 'left'],
          [t >= tV - 0.1, dVert, 'right'],
        ];
        chips.forEach((chip, i) => {
          const [show, d, side] = states[i];
          const s = show ? anchorFor(hero, r, d.anchors, order[i]) : null;
          const x = side === 'right' ? r.x + r.w - 8 : r.x + 150;
          // 底面：镜头绕下去再绕上来的时候，两个底面轮流侧对镜头。标签跟着镜头淡出再淡进，别闪一下再跳到另一头
          const dip = i === 0 ? Math.max(0, 1 - 4 * under * (1 - under)) : 1;
          chip(!!s, side, x, s ? s.y : 0, s ? s.x : 0, s ? s.y : 0, seg(t, T[i] - 0.1, T[i] + 0.35) * dip);
        });
        // 直棱柱、斜棱柱：说到直棱柱时拿来对比，说顶点时退场
        const ps = seg(t, tR, tR + 0.5);
        const out = 1 - easeInOut(seg(t, tV - 0.5, tV - 0.15));
        skew.scale = Math.max(1e-4, backOut(ps) * out);
        skew.yaw = 0.62 + t * 0.1;
        skew.paint();
        if (skew.scale > 1e-3) skew.draw(skewR);
        pop(straight, ps, { dy: 8, o: out });
        pop(slanted, ps, { dy: 8, o: out });
        rows.forEach((row, i) => {
          const hot = t >= T[i] - 0.2 && t < (i < 3 ? T[i + 1] - 0.2 : Infinity);
          for (const n of [row.a, row.b, row.c]) anim(n, { o: hot ? 1 : 0.4 });
          anim(row.bar, { o: hot ? 1 : 0 });
        });
        return '棱柱的各个部分';
      },
    };
  },
};

// ---------- 第 4 场 数一数 ----------

const count = {
  id: 'count',
  make({ root, gl }) {
    const r = R(60, 140, 520, 400);
    const A = {};
    for (const id of ['prism3', 'box', 'prism5', 'prism6']) A[id] = actor(gl, solid(id), { dist: 7.0 });
    const sides = idx(A.prism6.rec.faces, (f) => f.kind === 'side');
    const bases = idx(A.prism6.rec.faces, (f) => f.kind === 'base');
    const faceOrder = [...sides, ...bases]; // 先数侧面，再数底面
    const stats = [
      ['面', '个', '6 个侧面 + 2 个底面'],
      ['顶点', '个', '上底面 6 个 + 下底面 6 个'],
      ['棱', '条', '6 条侧棱 + 2 × 6 条底边'],
    ].map(([n, u, note], i) => {
      const y = 160 + i * 126;
      const hr = el(root, 'div', 'hr');
      Object.assign(hr.style, { left: '680px', top: `${y + 112}px`, width: '536px' });
      return { hr, a: label(root, 'stat-name', n, 680, y + 4), b: label(root, 'stat-num mono', '0', 1140, y - 6, 1), u: label(root, 'stat-unit', u, 1160, y + 52), c: label(root, 'note', note, 680, y + 70) };
    });
    const X = [680, 860, 985, 1110];
    const th = ['棱柱', '面', '顶点', '棱'].map((s, k) => label(root, 'tbl-h mono', s, X[k], 164));
    const table = [
      ['三棱柱', 5, 6, 9], ['四棱柱', 6, 8, 12], ['五棱柱', 7, 10, 15], ['六棱柱', 8, 12, 18],
    ].map((cells, i) => cells.map((v, k) => label(root, k ? 'tbl-c mono' : 'tbl-c', String(v), X[k], 214 + i * 62)));
    const rule = el(root, 'div', 'rule-card t');
    el(rule, 'span', 'k', 'n 棱柱');
    el(rule, 'span', 'v', 'n + 2 个面 · 2n 个顶点 · 3n 条棱');
    put(rule, 80, 508);
    anim(rule, { o: 0 });
    const faceBadges = badges(root, 8);
    const vertBadges = badges(root, 12);
    for (const a of Object.values(A)) a.points.obj.material.size = 16;
    return {
      update(t) {
        const tS6 = this.at('l13', '六个侧面');
        const tB2 = this.at('l13', '两个底面');
        const tAll = this.at('l13', '一共八个');
        const tV12 = this.at('l14', '顶点');
        const tE18 = this.at('l14', '棱');
        const tSwap = this.span('l15')[0];
        const cues = [
          [this.at('l15', '三棱柱'), 'prism3'],
          [this.at('l15', '四棱柱'), 'box'],
          [this.at('l15', '五棱柱'), 'prism5'],
          [this.at('l15', '照这个办法数'), 'prism6'],
        ];
        const tN = this.at('l15', 'n 棱柱');
        // 数面：六个侧面、两个底面；再数顶点、数棱
        let nf = 0;
        if (t >= tS6) nf = Math.min(6, Math.floor((t - tS6) / 0.3) + 1);
        if (t >= tB2) nf = 6 + Math.min(2, Math.floor((t - tB2) / 0.4) + 1);
        const nv = t >= tV12 ? Math.min(12, Math.floor((t - tV12) / 0.14) + 1) : 0;
        const ne = t >= tE18 ? Math.min(18, Math.floor((t - tE18) / 0.1) + 1) : 0;
        const swapped = t >= tSwap;
        // 换几何体以后不再数，只是照着表换给大家看
        let cur = 'prism6';
        let since = 0;
        for (const [tc, id] of cues) if (t >= tc) [cur, since] = [id, tc];
        const a = A[cur];
        a.yaw = 0.62 + t * 0.12;
        a.scale = Math.max(1e-4, swapped ? backOut(seg(t, since, since + 0.45)) : backOut(seg(t, 0, 0.6)));
        // 数顶点、数棱的时候面不再亮着，免得看不清
        const showFaces = t < tV12 - 0.2;
        const showVerts = t >= tV12 && t < tE18 + 0.2;
        a.paint(swapped ? {} : { faces: showFaces ? new Set(faceOrder.slice(0, nf)) : null, verts: showVerts ? new Set(a.rec.verts.map((_, i) => i).slice(0, nv)) : null, edges: new Set(a.rec.edges.map((_, i) => i).slice(0, ne)), dots: showVerts });
        a.draw(r);
        faceBadges.forEach((b, k) => {
          const f = A.prism6.rec.faces[faceOrder[k]];
          const s = onScreen(A.prism6, r, f.center);
          const born = k < 6 ? tS6 + k * 0.3 : tB2 + (k - 6) * 0.4;
          placeBadge(b, !swapped && showFaces && nf > k, s.x, s.y, seg(t, born, born + 0.25));
        });
        vertBadges.forEach((b, k) => {
          const s = onScreen(A.prism6, r, A.prism6.rec.verts[k].p);
          placeBadge(b, showVerts && nv > k, s.x, s.y, seg(t, tV12 + k * 0.14, tV12 + k * 0.14 + 0.25));
        });
        const fade = easeOut(seg(t, 0.15, 0.6)) * (1 - easeOut(seg(t, tSwap - 0.1, tSwap + 0.25)));
        const nums = swapped ? [8, 12, 18] : [nf, nv, ne];
        const notes = [tAll, tV12 + 12 * 0.14, tE18 + 1.9];
        stats.forEach((s, i) => {
          const o = fade * (i === 0 ? 1 : 1);
          for (const n of [s.a, s.b, s.u]) anim(n, { o });
          anim(s.c, { o: fade * seg(t, notes[i] - 0.2, notes[i] + 0.3) });
          anim(s.hr, { o: fade * 0.9 });
          text(s.b, String(nums[i]));
        });
        th.forEach((n, k) => pop(n, seg(t, tSwap + 0.15 + k * 0.05, tSwap + 0.5 + k * 0.05), { dy: 8 }));
        table.forEach((cells, i) => cells.forEach((n) => pop(n, seg(t, cues[i][0], cues[i][0] + 0.4), { dy: 8 })));
        pop(rule, seg(t, tN, tN + 0.5), { dy: 12 });
        return swapped ? '数出来的规律' : '数一数六棱柱';
      },
    };
  },
};

// ---------- 第 5 场 圆柱 ----------

const cylinder = {
  id: 'cylinder',
  make({ root, gl, svg }) {
    const r = R(60, 150, 560, 450);
    const hero = actor(gl, solid('cylinder'), { dist: 6.6 });
    const chipBase = leaderChip(root, svg, '底面');
    const chipCurve = leaderChip(root, svg, '曲线');
    const facts = ['两个底面', '也是柱体', '侧面是曲面', '没有棱，没有顶点', '两条曲线'].map((s, i) => {
      const n = el(root, 'p', 'fact t');
      el(n, 'b', '', `0${i + 1}`);
      el(n, 'span', '', s);
      put(n, 760, 172 + i * 86);
      anim(n, { o: 0 });
      return n;
    });
    const soft = c('#b8860b'); // 侧面整片亮起来时用得柔和一点的金色
    return {
      update(t) {
        const tBase = this.at('l16', '两个底面');
        const tZhu = this.at('l16', '柱体');
        const tCurve = this.at('l17', '曲面');
        const tNone = this.at('l17', '没有棱');
        const tTwo = this.at('l17', '两条曲线');
        hero.yaw = 0.62 + t * 0.1;
        hero.scale = Math.max(1e-4, backOut(seg(t, 0, 0.6)));
        const basesOn = t >= tBase && t < tCurve;
        hero.paint({ faces: basesOn ? new Set([0, 1]) : t >= tCurve && t < tTwo ? new Set([2]) : null, curves: t >= tTwo, hi: soft });
        hero.draw(r);
        const s0 = onScreen(hero, r, V(0, 0.8, 0.5));
        chipBase(basesOn, 'right', r.x + r.w - 8, s0.y, s0.x, s0.y, seg(t, tBase, tBase + 0.4));
        // 曲线标签指在下底面那条交线上（右前方，看得见的一段），不指在侧面中间
        const s1 = onScreen(hero, r, V(0.95 * Math.cos(0.5), -0.8, 0.95 * Math.sin(0.5)).applyAxisAngle(V(0, 1, 0), -hero.yaw));
        chipCurve(t >= tTwo, 'right', r.x + r.w - 8, s1.y, s1.x, s1.y, seg(t, tTwo, tTwo + 0.4));
        facts.forEach((n, i) => pop(n, seg(t, [tBase, tZhu, tCurve, tNone, tTwo][i], [tBase, tZhu, tCurve, tNone, tTwo][i] + 0.45), { dy: 12 }));
        return '再看圆柱';
      },
    };
  },
};

// ---------- 第 6 场 点、线、面动起来 ----------

const motion = {
  id: 'motion',
  make({ root, gl, fx, W }) {
    const PR = R(120, 160, 1040, 420);
    const glyphs = ['点', '线', '面'].map((s, i) => {
      const n = el(root, 'div', 'glyph t', s);
      put(n, W / 2 + (i - 1) * 200, 340, 0.5, 0.5);
      anim(n, { o: 0 });
      return n;
    });
    const chipP = el(root, 'span', 'chip t', '点');
    const chipL = el(root, 'span', 'chip t', '线');
    const chipS = el(root, 'span', 'chip t', '扇面');
    for (const n of [chipP, chipL, chipS]) anim(n, { o: 0 });
    const hash = (i) => {
      const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    // 流星的路线：一条略微弯的线
    const P0 = [1020, 216];
    const P1 = [700, 300];
    const P2 = [300, 476];
    const bez = (q) => {
      const u = 1 - q;
      return [u * u * P0[0] + 2 * u * q * P1[0] + q * q * P2[0], u * u * P0[1] + 2 * u * q * P1[1] + q * q * P2[1]];
    };
    const path = (fill) => {
      fx.beginPath();
      fx.moveTo(...P0);
      for (let k = 1; k <= 40; k++) fx.lineTo(...bez(k / 40));
      if (fill) fx.closePath();
    };
    const pivot = [640, 556];
    const ARM = 330;
    const SWING = (75 * Math.PI) / 180;
    const PERIOD = 3.4;
    const ang = (u) => SWING * Math.sin(2 * Math.PI * u);
    const arm = (a) => [pivot[0] + ARM * Math.sin(a), pivot[1] - ARM * Math.cos(a)];
    // 面动成体：三个轮廓，绕轴转一周（轮廓和转一转小件里的一样）
    const semi = Array.from({ length: 33 }, (_, i) => {
      const a = -Math.PI / 2 + (i / 32) * Math.PI;
      return [Math.cos(a) * 1.05, Math.sin(a) * 1.05];
    });
    const shapes = [
      ['长方形', '圆柱', [[0, -0.75], [0.9, -0.75], [0.9, 0.75], [0, 0.75]]],
      ['直角三角形', '圆锥', [[0, -0.8], [1, -0.8], [0, 0.8]]],
      ['半圆', '球', semi],
    ].map(([name, result, profile], i) => {
      const r = R(90 + i * 400, 170, 300, 340);
      const spot = gl.spot(4.7);
      const rig = new THREE.Group();
      spot.group.add(rig);
      // 镜头稍微抬高一点，看得出来是立体的，轴在画面上还是竖直的
      spot.camera.position.set(spot.group.position.x, 1.2, 4.55);
      spot.camera.lookAt(spot.group.position.x, 0, 0);
      const dash = [];
      for (let y = -1.3; y < 1.3; y += 0.16) dash.push([V(0, y, 0), V(0, y + 0.09, 0)]);
      const axis = makeLine(dash, 2, SIZE, 0.999);
      axis.setAll(c('#8f7ba8'));
      spot.mats.push(axis.obj.material);
      rig.add(axis.obj);
      // 一个轮廓：金色的线围一圈，里面淡淡填一层
      const outline = (alpha) => {
        const g = new THREE.Group();
        const loop = profile.map((p, k) => {
          const q = profile[(k + 1) % profile.length];
          return [V(p[0], p[1], 0), V(q[0], q[1], 0)];
        });
        const l = makeLine(loop, 3, SIZE, alpha);
        l.setAll(COL.hi);
        spot.mats.push(l.obj.material);
        g.add(l.obj);
        g.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y)))), basic('#e9b321', 0.3 * alpha)));
        rig.add(g);
        return g;
      };
      const start = outline(0.3); // 出发位置的轮廓，淡淡的
      const lead = outline(1); // 跟着转的轮廓
      const body = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ color: COL.body, roughness: 0.62, side: THREE.DoubleSide, emissive: COL.body, emissiveIntensity: 0.5 }),
      );
      rig.add(body);
      const shadow = contactShadow(0.4);
      shadow.position.y = -1.35;
      rig.add(shadow);
      let last = -1;
      return {
        r,
        name: label(root, 'profile-name', name, r.x + r.w / 2, r.y + 14, 0.5),
        out: label(root, 'solid-name', result, r.x + r.w / 2, r.y + r.h + 12, 0.5),
        draw(t, born) {
          const p = seg(t, born, born + 3.2);
          const theta = 2 * Math.PI * easeInOut(p);
          rig.scale.setScalar(Math.max(1e-4, backOut(seg(t, born - 0.25, born + 0.3))));
          // 转完以后整体慢慢转，看得清转出来的是什么
          rig.rotation.y = p >= 1 ? (t - born - 3.2) * 0.25 : 0;
          start.visible = p < 1;
          shadow.material.opacity = 0.4 * p;
          lead.rotation.y = theta;
          if (theta !== last) {
            body.geometry.dispose();
            body.geometry = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 64, Math.PI / 2, Math.max(1e-3, theta));
            last = theta;
          }
          gl.draw(spot, r);
          pop(this.name, seg(t, born - 0.25, born + 0.2), { dy: 6 });
          pop(this.out, seg(t, born + 3.1, born + 3.6), { dy: 8 });
        },
      };
    });
    return {
      update(t) {
        const [a18] = this.span('l18');
        const [a19] = this.span('l19');
        const tPoint = this.at('l18', '点运动');
        const tLine = this.at('l19', '线运动');
        const tFan = this.at('l19', '扇面');
        // 第一句「面运动，转出一个体」一开口，长方形就开始转：这一句说的就是它，不等报到「长方形」三个字
        const born = [this.span('l20')[0] + 0.5, this.at('l20', '直角三角形'), this.at('l20', '半圆')];
        // 前两段在同一块面板里，第一个轮廓出场前它才让位
        const glass = t >= a19 - 0.05;
        const panelP = t >= a18 + 0.05 && t < born[0] - 0.3 ? Math.max(seg(t, a18 + 0.05, a18 + 0.5), glass ? seg(t, a19 - 0.05, a19 + 0.3) : 0) : 0;
        if (panelP > 0) {
          fx.globalAlpha = easeOut(panelP);
          const grad = fx.createLinearGradient(0, PR.y, 0, PR.y + PR.h);
          grad.addColorStop(0, glass ? '#302150' : '#130d2c');
          grad.addColorStop(1, '#170f22');
          fx.fillStyle = grad;
          fx.beginPath();
          fx.roundRect(PR.x, PR.y, PR.w, PR.h, 20);
          fx.fill();
          fx.strokeStyle = '#594060';
          fx.lineWidth = 2;
          fx.stroke();
          fx.globalAlpha = 1;
        }
        if (panelP > 0 && !glass) {
          // 夜空：点点星星，一颗流星划过去，身后留下一条线
          for (let i = 0; i < 64; i++) {
            fx.fillStyle = `rgba(246,238,251,${0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7))})`;
            fx.beginPath();
            fx.arc(150 + hash(i) * 980, 185 + hash(i + 90) * 370, 0.9 + hash(i + 180) * 1.3, 0, Math.PI * 2);
            fx.fill();
          }
          if (t >= tPoint) {
            const CYCLE = 2.8;
            const q = ((t - tPoint) / CYCLE) % 1;
            const first = t - tPoint < CYCLE;
            // 上一遍留下的线，淡淡的
            if (!first) {
              fx.strokeStyle = 'rgba(233,179,33,0.42)';
              fx.lineWidth = 2.5;
              path(false);
              fx.stroke();
            }
            fx.lineCap = 'round';
            for (let k = 0; k < 30; k++) {
              const q0 = q - (k + 1) * 0.013;
              if (q0 < 0) break;
              fx.strokeStyle = `rgba(233,179,33,${(1 - k / 30) * 0.95})`;
              fx.lineWidth = 6 - k * 0.12;
              fx.beginPath();
              fx.moveTo(...bez(q0));
              fx.lineTo(...bez(Math.min(1, q - k * 0.013)));
              fx.stroke();
            }
            const head = bez(Math.min(1, q));
            fx.fillStyle = '#ffe08a';
            fx.beginPath();
            fx.arc(head[0], head[1], 10, 0, Math.PI * 2);
            fx.fill();
            pop(chipP, first && q < 0.96 ? 1 : 0, { dy: 0 });
            put(chipP, head[0] + 34, head[1] - 38, 0, 0.5);
            pop(chipL, t >= tPoint + CYCLE * 0.55 ? 1 : 0, { dy: 0 });
            put(chipL, 712, 262, 0.5, 1);
          }
        }
        if (panelP > 0 && glass) {
          // 雨刮器：一条线绕着一个点扫来扫去，扫过的地方是一个扇面
          const u = Math.max(0, (t - tLine) / PERIOD);
          let lo = 0;
          let hi = 0;
          for (let k = 0; k <= 200; k++) {
            const a = ang((u * k) / 200);
            lo = Math.min(lo, a);
            hi = Math.max(hi, a);
          }
          fx.fillStyle = 'rgba(233,179,33,0.2)';
          fx.beginPath();
          fx.moveTo(pivot[0], pivot[1]);
          fx.arc(pivot[0], pivot[1], ARM, -Math.PI / 2 + lo, -Math.PI / 2 + hi);
          fx.closePath();
          fx.fill();
          fx.strokeStyle = 'rgba(233,179,33,0.5)';
          fx.lineWidth = 2;
          fx.beginPath();
          fx.moveTo(pivot[0], pivot[1]);
          fx.lineTo(...arm(lo));
          fx.moveTo(pivot[0], pivot[1]);
          fx.lineTo(...arm(hi));
          fx.stroke();
          const a = ang(u);
          const tip = arm(a);
          fx.strokeStyle = '#e9b321';
          fx.lineWidth = 9;
          fx.lineCap = 'round';
          fx.beginPath();
          fx.moveTo(pivot[0], pivot[1]);
          fx.lineTo(tip[0], tip[1]);
          fx.stroke();
          fx.fillStyle = '#e9b321';
          fx.beginPath();
          fx.arc(pivot[0], pivot[1], 11, 0, Math.PI * 2);
          fx.fill();
          pop(chipL, 1, { dy: 0 });
          put(chipL, (pivot[0] + tip[0]) / 2 + 36, (pivot[1] + tip[1]) / 2, 0, 0.5);
          pop(chipS, seg(t, tFan, tFan + 0.4), { dy: 0 });
          put(chipS, pivot[0] - 60, pivot[1] - 160, 0.5, 0.5);
        }
        if (!(panelP > 0 && !glass)) anim(chipP, { o: 0 });
        if (!(panelP > 0)) anim(chipL, { o: 0 });
        if (!(panelP > 0 && glass && t >= tFan)) anim(chipS, { o: 0 });
        shapes.forEach((s, i) => {
          if (t >= born[i] - 0.25) s.draw(t, born[i]);
        });
        glyphs.forEach((n, i) => pop(n, seg(t, a18 + 0.25 + i * 0.15, a18 + 0.7 + i * 0.15), { dy: 10, o: 1 - easeOut(seg(t, tPoint - 0.3, tPoint + 0.1)) }));
        const heads = [
          [this.span('l20')[0], '面动成体'],
          [this.at('l19', '线动成面'), '线动成面'],
          [this.at('l18', '点动成线'), '点动成线'],
        ];
        return heads.find(([tc]) => t >= tc)?.[1] || '点、线、面动起来';
      },
    };
  },
};

// ---------- 第 7 场 收尾 ----------

const recap = {
  id: 'recap',
  make({ root, at, span }) {
    const cards = [
      ['柱体 · 锥体 · 球体', '柱体、锥体、球体'],
      ['n 棱柱：n + 2 个面，2n 个顶点，3n 条棱', '数棱柱'],
      ['点动成线，线动成面，面动成体', '点动成线'],
    ].map(([s, cue], i) => {
      const n = el(root, 'p', 'recap t');
      el(n, 'b', '', `0${i + 1}`);
      el(n, 'span', '', s);
      put(n, 90, 150 + i * 118);
      anim(n, { o: 0 });
      return { n, cue };
    });
    const next = el(root, 'p', 'next t');
    el(next, 'span', '', '下一步');
    el(next, 'span', '', '动手 · 立体图形观察台 →');
    put(next, 90, 520);
    anim(next, { o: 0 });
    return {
      update(t) {
        cards.forEach(({ n, cue }, i) => pop(n, seg(t, i ? at('l21', cue) : span('l21')[0], i ? at('l21', cue) : span('l21')[0] + 0.5), { dy: 14 }));
        pop(next, seg(t, span('l22')[0], span('l22')[0] + 0.5), { dy: 14 });
        return '这一节要记住的';
      },
    };
  },
};

start({ script, timing, scenes: [title, desk, family, parts, count, cylinder, motion, recap] });
