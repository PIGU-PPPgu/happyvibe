// 立体图形闯关：北师大版七年级上册 1.1「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着一条学习目标，教学设计写在课页的「教学设计」里：
//   分一分   把身边的实物看成几何体，分进柱体、锥体、球体
//   找零件   在棱柱上点出侧棱、底面、侧面、顶点
//   按单生产 按订单上的面数、顶点数、棱数做出棱柱
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩；同时只认第一根手指。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine as makeLineKit, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';
import { H, buildSolid, box, cone, prism, pyramid, ring } from '../_shared/solids.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const col = (hex) => new THREE.Color(hex);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时动画和等待都立即完成
const CN = ['三', '四', '五', '六', '七', '八'];
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const backOut = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;

// ---------- 题目 ----------

// 第一关 分一分：台上一件一件来的东西。say 是它归类的依据，放进对的筐或亮出答案时说。
const KINDS = ['柱体', '锥体', '球体'];
const ITEMS = [
  { id: 'case', name: '文具盒', kind: '柱体', say: '文具盒像长方体。长方体是四棱柱，上、下两个底面一样大，是柱体。', make: makeCase },
  { id: 'funnel', name: '漏斗', kind: '锥体', say: '漏斗像圆锥。只有一个底面，上面收成一个尖，是锥体。', make: makeFunnel },
  { id: 'ball', name: '足球', kind: '球体', say: '足球是球。它的面都是曲的，没有底面，是球体。', make: makeBall },
  { id: 'pen', name: '笔筒', kind: '柱体', say: '笔筒是六棱柱。上、下两个底面都是六边形，是柱体。', make: makePen },
  { id: 'pyramid', name: '金字塔', kind: '锥体', say: '金字塔是四棱锥。只有一个底面，四个侧面收成一个顶点，是锥体。', make: makePyramid },
  { id: 'can', name: '罐头', kind: '柱体', say: '罐头是圆柱。上、下两个底面都是圆，一样大，是柱体。', make: makeCan },
  { id: 'basketball', name: '篮球', kind: '球体', say: '篮球是球。它的面都是曲的，没有棱，也没有顶点，是球体。', make: makeBasketball },
  { id: 'tent', name: '帐篷', kind: '柱体', say: '帐篷是三棱柱。前、后两个底面是三角形，是柱体。', make: makeTent },
  { id: 'hat', name: '尖顶帽', kind: '锥体', say: '尖顶帽是圆锥。底面是圆，侧面收成一个顶点，是锥体。', make: makeHat },
  { id: 'cube', name: '魔方', kind: '柱体', say: '魔方像正方体。正方体也是四棱柱，是柱体。', make: makeCube },
];
for (const it of ITEMS) Object.assign(it, { ask: '把它放进合适的筐', title: `分一分：${it.name}` });
// 放错筐时说的话：按它属于哪一类、被放进了哪一类来查
const WRONG = {
  柱体: { 锥体: '它上、下一样粗，有两个底面。锥体只有一个底面，另一头收成尖。再看看。', 球体: '它有平平的面。球的面都是曲的，没有底面。再看看。' },
  锥体: { 柱体: '它只有一个底面，另一头收成尖。柱体有上、下两个底面。再看看。', 球体: '它有平平的底面，上面是一个尖。球的面都是曲的。再看看。' },
  球体: { 柱体: '它的面都是曲的，没有底面。柱体有上、下两个底面。再看看。', 锥体: '它的面都是曲的，没有平的底面，也没有尖。再看看。' },
};

// 第二关 找零件：先认这是几棱柱，再在同一个棱柱上点零件，最后换一个棱柱点侧棱
const PART_NAME = { sideEdges: '侧棱', bases: '底面', sides: '侧面', verts: '顶点' };
const RULE = {
  sideEdges: '侧棱是相邻两个侧面相交的线段，连接上、下两个底面。',
  bases: '底面是上、下两个面。',
  sides: '侧面是连接两个底面的面。',
  verts: '顶点是棱与棱相交的地方，是一个点。',
};
function prismDef(n) {
  const r = [1.3, 1.18, 1.14, 1.12, 1.1, 1.08][n - 3];
  // 起始角让一个侧面正对着镜头，再靠 yaw0 斜过来看：看到两个侧面和上底面，不拿尖角对人
  const rot = Math.PI / 2 - (Math.PI * 2) / n;
  return { id: `prism${n}`, name: `${CN[n - 3]}棱柱`, make: () => prism(ring(n, r, -H, rot), ring(n, r, H, rot)) };
}
function round2(n1, n2) {
  const a = CN[n1 - 3], b = CN[n2 - 3];
  return [
    { type: 'name', n: n1, ask: '这是几棱柱？', note: `底面是${a}边形，这是${a}棱柱。`, why: '数一数底面的边数。底面是几边形，就是几棱柱。' },
    { type: 'one', key: 'sideEdges', n: n1, ask: '点一条侧棱', note: `侧棱是相邻两个侧面相交的线段，连接上、下两个底面。${a}棱柱有 ${n1} 条侧棱。` },
    { type: 'one', key: 'bases', n: n1, ask: '点一个底面', note: `底面是上、下两个面，形状相同，大小也相同。${a}棱柱的底面是${a}边形。` },
    { type: 'all', key: 'verts', n: n1, ask: '把顶点都点出来', note: `顶点是棱与棱相交的地方。${a}棱柱有 ${2 * n1} 个顶点，上、下底面各有 ${n1} 个。` },
    { type: 'all', key: 'sides', n: n1, ask: '把侧面都点出来', note: `侧面是连接两个底面的面。${a}棱柱有 ${n1} 个侧面。` },
    { type: 'all', key: 'sideEdges', n: n2, ask: '换了一个棱柱，把侧棱都点出来', note: `${b}棱柱有 ${n2} 条侧棱。` },
  ];
}

// 第三关 按单生产：订单上的三个数，只有一种棱柱同时对得上
const ORDERS = [
  { faces: 7, verts: 10, edges: 15 },
  { faces: 9, verts: 14, edges: 21 },
  { faces: 6, verts: 8, edges: 12 },
].map((o) => {
  const n = o.edges / 3;
  return { ...o, n, ask: `订单：${o.faces} 个面、${o.verts} 个顶点、${o.edges} 条棱`, note: `${CN[n - 3]}棱柱有 ${o.faces} 个面、${o.verts} 个顶点、${o.edges} 条棱，和订单一样。` };
});

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  bin: svg('<path d="M4.5 9.5h15l-1.8 10h-11.4z"/><path d="M4.5 9.5l2.6-4h9.8l2.6 4"/>'),
  prism: svg('<path d="M6.5 8.2l5.5-3.2 5.5 3.2v7.6l-5.5 3.2-5.5-3.2z"/><path d="M6.5 8.2l5.5 3.2 5.5-3.2M12 11.4v7.6"/>'),
  order: svg('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'),
  柱体: svg('<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v11a7 3 0 0 0 14 0v-11"/>'),
  锥体: svg('<path d="M12 3.5L4.6 17.5M12 3.5l7.4 14"/><ellipse cx="12" cy="17.5" rx="7.4" ry="3"/>'),
  球体: svg('<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.2"/>'),
};

const ROUNDS = [
  { name: '分一分', blurb: '把东西放进柱体、锥体、球体的筐', icon: ICON.bin, items: ITEMS },
  { name: '找零件', blurb: '在棱柱上点出侧棱、底面、侧面、顶点', icon: ICON.prism, items: [] },
  { name: '按单生产', blurb: '按订单上的数量做出棱柱', icon: ICON.order, items: ORDERS },
];

// ---------- 场景 ----------

const gq = $('#gq'), canvas = $('#stage'), ovl = $('#ovl'), area = $('#area');
const roundsEl = $('#rounds'), dotsEl = $('#dots'), scoreEl = $('#score');
const promptEl = $('#prompt'), askEl = $('#ask'), sayEl = $('#say'), actionsEl = $('#actions');
const modalEl = $('#modal'), cardEl = $('#card'), soundEl = $('#sound'), fx = $('#fx');
// 从课页图题上「全屏打开」时独占整个窗口；嵌在课页里时定高，高度报给课页
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';

const stage = createStage(canvas);
const { renderer, scene, camera } = stage;
addLights(scene);
// rig 管俯仰和位置，里面的 model 管水平转动：拖动时东西像在转盘上转，影子跟着台面
const rig = new THREE.Group();
scene.add(rig);
const model = new THREE.Group();
rig.add(model);
const shadow = contactShadow(0.3);
rig.add(shadow);

// 点在东西上、拖东西的手势要抢在转动台面之前，所以这几条先于 Tilt 挂上
canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onUp);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const tilt = new Tilt(canvas, { yaw: 0.62, pitch: 0.42, minPitch: -1.2, maxPitch: 1.2, onDrag: () => redraw() });

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), faceHi: new THREE.Color(), bad: new THREE.Color(), floor: 0.68 };
function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.bad.set(cssVar('--isl-bad'));
  C.faceHi.copy(C.body).lerp(C.hi, parseFloat(cssVar('--isl-mix')) || 0.6);
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  redraw();
}

// ---------- 实物 ----------
// 开场视频里书桌上的五样照搬过来，再加罐头、金字塔、帐篷、尖顶帽、篮球。每样交出模型、能点到的面、默认的朝向。

const std = (color, flatShading = true) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0,
    flatShading,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    emissive: color,
    emissiveIntensity: 0.45,
  });
const plain = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
const fat = []; // 所有粗线，字号变了按比例改粗细
const dots = []; // 所有的点，同上

function thing(yaw = 0.62) {
  const g = new THREE.Group();
  const o = { model: g, meshes: [], yaw, zoom: 1 };
  o.add = (m) => {
    g.add(m);
    o.meshes.push(m);
    return m;
  };
  o.line = (pairs, color, w = 2.2) => {
    const l = makeLineKit(pairs, w, stage.size);
    l.setAll(color);
    l.w = w;
    g.add(l.obj);
    fat.push(l);
    return l;
  };
  return o;
}
const edgesOf = (rec) => rec.edges.map((e) => [e.a, e.b]);

/** 文具盒：扁扁的长方体，金色，顶面正中一道拉链 */
function makeCase() {
  const o = thing(0.55);
  const rec = box(1.05, 0.36, 0.62);
  for (const f of rec.faces) o.add(f.mesh).material = std(col('#e2a53c'));
  o.line(edgesOf(rec), col('#8a5a10'), 2.6);
  const zip = o.add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.03, 0.07), plain('#3a2a08')));
  zip.position.y = 0.365;
  o.zoom = 1.2;
  return o;
}

/** 魔方：黑色的芯，六个面各贴九块彩色的小片 */
function makeCube() {
  const o = thing(0.62);
  const half = 0.78;
  o.add(new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.56, 1.56), std(col('#141218'), false)));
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
        const p = o.add(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), plain(color)));
        p.position.copy(N).multiplyScalar(half + 0.004).addScaledVector(U, a * 0.5).addScaledVector(T, b * 0.5);
        p.lookAt(p.position.clone().add(N));
      }
  }
  const edges = [];
  for (const a of [-half, half])
    for (const b of [-half, half]) edges.push([V(a, b, -half), V(a, b, half)], [V(a, -half, b), V(a, half, b)], [V(-half, a, b), V(half, a, b)]);
  o.line(edges, col('#2a2430'), 2.6);
  return o;
}

/** 笔筒：六棱柱，口是开的，里面插着三支笔 */
function makePen() {
  const o = thing(0.5);
  const rec = prism(ring(6, 0.72, -0.75), ring(6, 0.72, 0.75));
  const own = col('#3aa0a6');
  rec.faces.forEach((f) => o.add(f.mesh).material = std(own));
  // 最后两个面是上、下底面；上底面先藏着，露出口子
  rec.faces[6].mesh.visible = false;
  const inner = o.add(new THREE.Mesh(new THREE.CircleGeometry(0.6, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), plain('#1f5f63')));
  inner.position.y = 0.5;
  o.line(edgesOf(rec), col('#1b5f5c'));
  ['#d94848', '#f2c14e', '#3b6fd6'].forEach((color, i) => {
    const m = o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 12), plain(color)));
    const a = i * 2.1 + 0.4;
    m.position.set(Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3);
    m.rotation.set((i - 1) * 0.1, 0, (i - 1) * 0.16);
  });
  return o;
}

/** 足球的花纹：白底，正十二面体各个顶点的方向上各一块黑五边形 */
function ballTexture() {
  const w = 1024, h = 512;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  const img = g.createImageData(w, h);
  const phi = (1 + Math.sqrt(5)) / 2;
  const P = [
    [0, 1, phi], [0, 1, -phi], [0, -1, phi], [0, -1, -phi],
    [1, phi, 0], [1, -phi, 0], [-1, phi, 0], [-1, -phi, 0],
    [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1],
  ].map((v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return v.map((x) => x / l);
  });
  for (let j = 0; j < h; j++) {
    const th = ((j + 0.5) / h) * Math.PI;
    const st = Math.sin(th), ct = Math.cos(th);
    for (let i = 0; i < w; i++) {
      const ph = ((i + 0.5) / w) * Math.PI * 2;
      // 与 three 的球面展开一一对应：方位角从 -x 起算
      const x = -Math.cos(ph) * st, z = Math.sin(ph) * st;
      let best = -1;
      for (const p of P) best = Math.max(best, x * p[0] + ct * p[1] + z * p[2]);
      const k = (j * w + i) * 4, black = best > Math.cos(0.36);
      img.data[k] = img.data[k + 1] = img.data[k + 2] = black ? 26 : 238;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeBall() {
  const o = thing(0.6);
  const tex = ballTexture();
  o.add(new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 })));
  return o;
}

/** 漏斗：上面是圆锥形的口，下面接一根管子 */
function makeFunnel() {
  const o = thing(0.6);
  const own = col('#e8734a');
  const part = (geo, y, color = own) => {
    const m = o.add(new THREE.Mesh(geo, std(color, false)));
    m.position.y = y;
    return m;
  };
  part(new THREE.CylinderGeometry(0.98, 0.16, 1.0, 48, 1, true), 0.25);
  part(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 24, 1, true), -0.55);
  const rim = part(new THREE.TorusGeometry(0.98, 0.05, 12, 64), 0.75, col('#c9552f'));
  rim.rotation.x = Math.PI / 2;
  o.line(ring(64, 0.98, 0.75).map((p, i, a) => [p, a[(i + 1) % 64]]), col('#9c3a1c'), 2);
  return o;
}

/** 罐头：铁皮的圆柱，中间一圈商标纸，上下各一道卷边 */
function makeCan() {
  const o = thing(0.5);
  const r = 0.72, h = 1.5;
  o.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), std(col('#d3d7dc'), false)));
  o.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.006, r * 1.006, h * 0.62, 64, 1, true), std(col('#2f9e6e'), false)));
  o.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.012, r * 1.012, 0.14, 64, 1, true), std(col('#e9b321'), false)));
  for (const s of [1, -1]) {
    o.add(new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX((-s * Math.PI) / 2).translate(0, (s * h) / 2, 0), std(col('#c2c7ce'), false)));
    const rim = o.add(new THREE.Mesh(new THREE.TorusGeometry(r - 0.02, 0.04, 10, 64), std(col('#9aa0a8'), false)));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = (s * h) / 2;
  }
  return o;
}

/** 金字塔：沙色的四棱锥，侧面上有两道石层的线 */
function makePyramid() {
  const o = thing(0.62);
  const base = ring(4, 1.35, -0.75, 0.34), apex = V(0, 0.95, 0);
  const rec = pyramid(base, apex);
  for (const f of rec.faces) o.add(f.mesh).material = std(col('#dcb96f'));
  o.line(edgesOf(rec), col('#9a7327'), 2.4);
  for (const t of [0.38, 0.7]) {
    const row = base.map((p) => p.clone().lerp(apex, t));
    o.line(row.map((p, i) => [p, row[(i + 1) % 4]]), col('#b8923f'), 1.6);
  }
  o.zoom = 1.15;
  return o;
}

/** 帐篷：躺放的三棱柱，前面是三角形，正中一个深色的门 */
function makeTent() {
  const o = thing(0.35);
  const lo = [V(0, 0.95, -1.45), V(-1.25, -0.6, -1.45), V(1.25, -0.6, -1.45)];
  const rec = prism(lo, lo.map((p) => V(p.x, p.y, 1.45)));
  // 三个侧面依次是左边的顶、地、右边的顶；最后两个是前、后底面
  const cols = ['#e98a3a', '#6b4a2a', '#e98a3a', '#f2a45c', '#e98a3a'];
  rec.faces.forEach((f, i) => o.add(f.mesh).material = std(col(cols[i])));
  o.line(edgesOf(rec), col('#8a4f14'), 2.6);
  const [a, b, c] = [V(0, 0.35, 1.456), V(-0.5, -0.6, 1.456), V(0.5, -0.6, 1.456)];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...c.toArray()], 3));
  o.add(new THREE.Mesh(geo, plain('#4a3324')));
  o.zoom = 1.05;
  return o;
}

/** 尖顶帽：圆锥，帽檐上一圈金边，顶上一个绒球 */
function makeHat() {
  const o = thing(0.5);
  const rec = cone(1.0, -0.75, 1.05);
  const own = col('#4f7fe0');
  rec.faces.forEach((f) => o.add(f.mesh).material = std(own, false));
  const at = (y) => ((1.05 - y) / 1.8) * 1.012;
  o.add(new THREE.Mesh(new THREE.CylinderGeometry(at(-0.3), at(-0.58), 0.28, 64, 1, true).translate(0, -0.44, 0), std(col('#e9b321'), false)));
  const pom = o.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), std(col('#e0453a'), false)));
  pom.position.y = 1.09;
  o.line(ring(64, 1.0, -0.75).map((p, i, a) => [p, a[(i + 1) % 64]]), col('#2b4f98'), 2.2);
  return o;
}

/** 篮球：橙色的球，上面三道黑线 */
function makeBasketball() {
  const o = thing(0.6);
  o.add(new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 32), std(col('#e8772b'), false)));
  const ringPts = ring(72, 0.956, 0);
  const loops = [ringPts, ringPts.map((p) => V(p.x, p.z, 0)), ringPts.map((p) => V(0, p.x, p.z))];
  o.line(loops.flatMap((pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]])), col('#2a1608'), 2.4);
  return o;
}

/** 东西大小不一，按最大的那一边统一缩到差不多大；bottom 是底面到中心的距离 */
function fit(o) {
  const b = new THREE.Box3();
  for (const m of o.meshes) b.expandByObject(m);
  const s = b.getSize(new THREE.Vector3());
  o.scale = (1.75 * o.zoom) / Math.max(s.x, s.y, s.z);
  // 各块面片的顶点（换到东西自己的坐标里），名字标签找画面上最低的那个点用；包围盒的角对圆的东西太低
  o.corners = [];
  const seen = new Set();
  for (const m of o.meshes) {
    m.updateMatrix();
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = V(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(m.matrix);
      const key = `${Math.round(v.x * 200)},${Math.round(v.y * 200)},${Math.round(v.z * 200)}`;
      if (!seen.has(key)) {
        seen.add(key);
        o.corners.push(v);
      }
    }
  }
  return o;
}

// ---------- 把东西摆上台 ----------

const things = new Map();
const solids = new Map();
// 十件东西趁页面空闲时先搭好，轮到它上台时不用现搭
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
idle(() => ITEMS.forEach((it) => things.has(it.id) || things.set(it.id, fit(it.make()))));
let current = null;

function swap(m) {
  while (model.children.length) model.remove(model.children[0]);
  model.add(m);
}
function resetTilt() {
  tilt.yaw = tilt.targetYaw = 0;
  tilt.pitch = tilt.targetPitch = 0.42;
}
function syncLines() {
  const k = rem() / 15;
  for (const l of fat) l.obj.material.linewidth = l.w * k;
  for (const p of dots) p.obj.material.size = 13 * k;
}
function showThing(it) {
  if (!things.has(it.id)) things.set(it.id, fit(it.make()));
  const t = things.get(it.id);
  swap(t.model);
  current = { type: 'thing', o: t, scale: t.scale, yaw0: t.yaw, floor: t.bottom };
  resetTilt();
  syncLines();
  applyFit();
}
function showPrism(n) {
  if (!solids.has(n)) {
    const s = buildSolid(prismDef(n), stage.size, { line: 2.2 });
    s.edgeLine.w = 2.2;
    fat.push(s.edgeLine);
    dots.push(s.points);
    solids.set(n, s);
  }
  const s = solids.get(n);
  if (!current || current.type !== 'solid' || current.n !== n) {
    swap(s.model);
    current = { type: 'solid', solid: s, n, scale: 0.9, yaw0: 0.55, floor: 0.78 };
    syncLines();
    applyFit();
  }
}
/** 画布窄（手机竖着）时东西整体缩小，免得出画面 */
const fitK = () => Math.min(1, stage.size.w / stage.size.h);
function applyFit() {
  model.scale.setScalar(current.scale * fitK());
  shadow.position.y = -current.floor * current.scale * fitK() - 0.02;
}
function allOf(kind) {
  const rec = current.solid.rec;
  if (kind === 'faces') return rec.faces.map((_, i) => i);
  if (kind === 'edges') return rec.edges.map((_, i) => i);
  return rec.verts.map((_, i) => i);
}
function targets(it) {
  const rec = current.solid.rec;
  const of = (arr, test) => arr.map((x, i) => (test(x) ? i : -1)).filter((i) => i >= 0);
  if (it.key === 'sideEdges') return of(rec.edges, (e) => e.kind === 'side').map((i) => ({ t: 'edges', i }));
  if (it.key === 'bases') return of(rec.faces, (f) => f.kind === 'base').map((i) => ({ t: 'faces', i }));
  if (it.key === 'sides') return of(rec.faces, (f) => f.kind === 'side').map((i) => ({ t: 'faces', i }));
  return rec.verts.map((_, i) => ({ t: 'verts', i }));
}
const atOf = (kind) => (kind === 'faces' ? (f) => f.center : kind === 'edges' ? (e) => e.mid : (v) => v.p);

// ---------- 状态 ----------

const G = { screen: 'start', round: 0, idx: 0, miss: 0, reveal: false, score: 0, rs: [0, 0, 0], marks: [[], [], []], log: [], n: 3 };
let busy = false; // 答对以后到下一题之间，不再收操作
const found = new Set(); // 这一道题里点中的零件（只会有一种）
let foundKind = null;
const order = []; // 点中的先后，画面上的编号
const glow = { faces: new Set(), edges: new Set(), verts: new Set() }; // 亮着提示的零件
let blink = { until: 0, on: true, temporary: false }; // temporary：亮一会儿就熄的提示，一闪一闪
let bad = { t: '', i: -1, until: 0 }; // 刚点错的那一下，红一下
let flashSteps = []; // 第三关发错货时，数量不对的零件挨个亮一遍：[{ kind, until }]

const cur = () => ROUNDS[G.round].items[G.idx];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function clearLit() {
  found.clear();
  foundKind = null;
  order.length = 0;
  for (const k in glow) glow[k].clear();
  blink = { until: 0, on: true, temporary: false };
  bad = { t: '', i: -1, until: 0 };
  flashSteps = [];
}

function startGame() {
  flushWait();
  hideModal();
  Object.assign(G, { screen: 'play', round: 0, idx: 0, score: 0, miss: 0, reveal: false });
  G.rs = [0, 0, 0];
  G.marks = [[], [], []];
  G.log = [];
  busy = false;
  startRound(0);
}
function startRound(r) {
  G.round = r;
  G.idx = 0;
  if (r === 1) {
    const n1 = Number(Q.get('n1')) || rand(3, 6);
    const rest = [3, 4, 5, 6].filter((x) => x !== n1);
    const n2 = Number(Q.get('n2')) || rest[rand(0, rest.length - 1)];
    ROUNDS[1].items = round2(n1, n2);
  }
  loadItem();
}
function loadItem() {
  const it = cur();
  G.miss = 0;
  G.reveal = false;
  busy = false;
  clearLit();
  if (G.round === 0) showThing(it);
  else {
    const n = G.round === 2 ? 3 : it.n;
    if (!current || current.type !== 'solid' || current.n !== n) {
      resetTilt();
      showPrism(n);
    }
    if (G.round === 2) G.n = 3;
  }
  rig.position.copy(home);
  askEl.textContent = it.ask;
  sayEl.textContent = '';
  promptEl.dataset.tone = '';
  renderTop();
  renderActions();
  enter();
}
function say(text, tone) {
  sayEl.textContent = text;
  promptEl.dataset.tone = tone || '';
}
function miss(text) {
  G.miss += 1;
  sfx('bad');
  say(text, 'bad');
  if (G.miss >= 2) G.reveal = true;
  renderTop();
}
function right(text, at) {
  const it = cur();
  const pts = Math.max(20, 100 - 40 * G.miss);
  G.score += pts;
  G.rs[G.round] += pts;
  G.marks[G.round][G.idx] = pts;
  if (G.miss) G.log.push({ title: it.title || it.ask, note: it.note || it.say });
  tagEl.hidden = true;
  sfx('ok');
  say(text, 'ok');
  if (at) pop(at, `+${pts}`);
  busy = true;
  renderTop();
  redraw();
  wait(next, G.miss ? 2600 : 1500);
}
function next() {
  busy = false;
  G.idx += 1;
  if (G.idx < ROUNDS[G.round].items.length) loadItem();
  else if (G.round < ROUNDS.length - 1) showBreak();
  else showEnd();
}
function go() {
  hideModal();
  G.screen = 'play';
  startRound(G.round + 1);
}

// 答对以后停一会儿再出下一题，这一会儿里点一下屏幕就直接往下走
let waitId = 0, waitFn = null;
function wait(fn, ms) {
  if (INSTANT) return fn();
  waitFn = fn;
  waitId = setTimeout(() => {
    waitId = 0;
    waitFn = null;
    fn();
  }, ms);
}
function flushWait() {
  clearTimeout(waitId);
  waitId = 0;
  waitFn = null;
}
function skip() {
  if (modalEl.hidden && waitFn) {
    flushWait();
    next();
  }
}

// 第一关：放进筐里。拖到筐上松手，或者直接点一个筐。
function drop(kind) {
  if (!(G.screen === 'play' && G.round === 0) || busy) return;
  const it = cur();
  const bin = actionsEl.querySelector(`[data-bin="${kind}"]`);
  if (G.reveal && kind !== it.kind) {
    flashEl(bin, 'is-bad');
    say('放进亮着的那个筐。', 'bad');
    return;
  }
  if (kind === it.kind) {
    flashEl(bin, 'is-ok');
    flyTo(bin);
    right(it.say, bin);
    return;
  }
  flashEl(bin, 'is-bad');
  goHome(true);
  miss(WRONG[it.kind][kind]);
  if (G.reveal) {
    actionsEl.querySelector(`[data-bin="${it.kind}"]`).classList.add('is-reveal');
    say(`放进${it.kind}。${it.say}`, 'bad');
  }
}

// 第二关：先答几棱柱，再在棱柱上点
function choose(n) {
  const it = cur();
  if (!(G.screen === 'play' && G.round === 1) || busy || it.type !== 'name') return;
  const b = actionsEl.querySelector(`[data-n="${n}"]`);
  if (G.reveal && n !== it.n) {
    flashEl(b, 'is-bad');
    return;
  }
  if (n === it.n) {
    flashEl(b, 'is-ok');
    clearLit();
    right(it.note);
    return;
  }
  flashEl(b, 'is-bad');
  miss(it.why);
  // 底面亮起来给它数：第一次错亮一会儿就熄，错了两次就一直亮到答对
  current.solid.rec.faces.forEach((f, i) => f.kind === 'base' && glow.faces.add(i));
  blink = G.reveal ? { until: 0, on: true, temporary: false } : { until: performance.now() + 2200, on: true, temporary: true };
  if (G.reveal) {
    for (const x of actionsEl.querySelectorAll('[data-n]')) {
      x.disabled = x.dataset.n !== String(it.n);
      x.classList.toggle('is-reveal', x.dataset.n === String(it.n));
    }
  }
  redraw();
}

/** 点错时说的话：先说点到的是什么，再说要找的是什么 */
function whyText(it, hit) {
  const rec = current.solid.rec;
  const what = hit.t === 'faces' ? (rec.faces[hit.i].kind === 'base' ? '底面' : '侧面') : hit.t === 'edges' ? (rec.edges[hit.i].kind === 'base' ? '底面上的边' : '一条棱') : '顶点';
  return `你点到了${what}。${RULE[it.key]}`;
}
function applyHit(hit) {
  const it = cur();
  if (busy) return;
  const list = targets(it);
  if (list.some((h) => h.t === hit.t && h.i === hit.i)) {
    if (found.has(hit.i)) return;
    foundKind = hit.t;
    found.add(hit.i);
    order.push(hit.i);
    glow[hit.t].delete(hit.i);
    if (it.type === 'all' && found.size < list.length) {
      sfx('tick');
      renderTally();
      redraw();
      return;
    }
    right(it.note);
    return;
  }
  bad = { t: hit.t, i: hit.i, until: performance.now() + 800 };
  miss(whyText(it, hit));
  const k = list[0].t;
  const all = list.map((h) => h.i);
  if (G.reveal) {
    blink = { until: 0, on: true, temporary: false };
    all.forEach((i) => !found.has(i) && glow[k].add(i));
  } else if (it.type === 'one' && G.miss === 1) {
    all.forEach((i) => glow[k].add(i));
    blink = { until: performance.now() + 2200, on: true, temporary: true };
  }
  redraw();
}

// 第三关：调棱柱、发货
function setN(n) {
  if (!(G.screen === 'play' && G.round === 2) || busy) return;
  n = Math.min(8, Math.max(3, n));
  if (n === G.n) return;
  G.n = n;
  showPrism(n);
  renderN();
  sfx('tick');
  redraw();
}
function cmpHTML(it, mine, diff) {
  const label = { faces: '面', verts: '顶点', edges: '棱' };
  const name = `${CN[G.n - 3]}棱柱`;
  const row = (who, o) => `<span class="gq-cmp"><i>${who}</i>${['faces', 'verts', 'edges'].map((k) => `${label[k]} <b${diff.includes(k) ? ' class="is-bad"' : ''}>${o[k]}</b>`).join(' ')}</span>`;
  const lead = diff.length === 3 ? `${name}的面、顶点、棱都和订单不一样。` : `${name}的${diff.map((k) => `${label[k]}数`).join('、')}和订单不一样。`;
  const rule = G.reveal ? `<span class="gq-cmp">n 棱柱有 n + 2 个面、2n 个顶点、3n 条棱。${it.edges} ÷ 3 = ${it.n}，做${CN[it.n - 3]}棱柱。</span>` : '';
  return `<span class="gq-cmp">${lead}</span>${row('订单', it)}${row('你做的', mine)}${rule}`;
}
function ship() {
  const it = cur();
  if (!(G.screen === 'play' && G.round === 2) || busy) return;
  const mine = { faces: G.n + 2, verts: 2 * G.n, edges: 3 * G.n };
  const diff = ['faces', 'verts', 'edges'].filter((k) => mine[k] !== it[k]);
  if (!diff.length) {
    spin();
    right(it.note);
    return;
  }
  miss('');
  sayEl.innerHTML = cmpHTML(it, mine, diff);
  const now = performance.now();
  flashSteps = diff.map((k, i) => ({ kind: k, until: now + 950 * (i + 1) }));
  redraw();
}

// ---------- 画面上的位置 ----------

let home = new THREE.Vector3(); // 台面正中

const worldTmp = new THREE.Vector3();
/** 画面上的一个位置（画布内的 CSS 像素）对着台面平面（z = 0）上的哪一点 */
function worldAt(x, y) {
  worldTmp.set((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2, 0.5).unproject(camera);
  worldTmp.sub(camera.position).normalize();
  return camera.position.clone().addScaledVector(worldTmp, -camera.position.z / worldTmp.z);
}
const local = (e) => {
  const r = canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
function elWorld(el) {
  const r = el.getBoundingClientRect(), c = canvas.getBoundingClientRect();
  return worldAt(r.left - c.left + r.width / 2, r.top - c.top + r.height / 2);
}
function layout() {
  stage.resize();
  const r = canvas.getBoundingClientRect(), a = area.getBoundingClientRect();
  home = worldAt(a.left - r.left + a.width / 2, a.top - r.top + a.height / 2);
  syncLines();
  if (current && !tweens.length) applyFit();
  redraw();
}
new ResizeObserver(layout).observe(canvas);
new ResizeObserver(layout).observe(area);

// 第一关的手势：按在东西上是拖它，按在空白处是转台面（交给 Tilt）
let drag = null;
function hitThing(x, y) {
  if (!current || current.type !== 'thing') return false;
  rig.updateMatrixWorld(true);
  ndc.set((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObjects(current.o.meshes, false).length > 0;
}
const binAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('.gq-bin') || null;
function hoverBin(bin) {
  for (const b of actionsEl.querySelectorAll('.gq-bin')) b.classList.toggle('is-over', b === bin);
}
function onDown(e) {
  if (drag || tilt.dragging) {
    // 已经有一根手指在操作，别的不算
    e.stopImmediatePropagation();
    e.preventDefault();
    return;
  }
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  audioStart();
  if (!(G.screen === 'play' && G.round === 0 && !busy)) return;
  const [x, y] = local(e);
  if (!hitThing(x, y)) return;
  e.stopImmediatePropagation();
  canvas.setPointerCapture(e.pointerId);
  const w = worldAt(x, y);
  // 手指按着的地方会被手挡住，拖的时候把东西托高一点
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, far: false, ox: rig.position.x - w.x, oy: rig.position.y - w.y, lift: e.pointerType === 'touch' ? 0.9 : 0.35 };
}
function onMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.far) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 12) return;
    drag.far = true;
    shadow.material.opacity = (parseFloat(cssVar('--isl-shadow')) || 0.3) * 0.35;
  }
  const w = worldAt(...local(e));
  rig.position.set(w.x + drag.ox, w.y + drag.oy + drag.lift, 0);
  hoverBin(binAt(e));
  redraw();
}
function onUp(e) {
  if (drag && e.pointerId === drag.id) {
    const d = drag;
    drag = null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
    if (!d.far) return;
    const bin = binAt(e);
    hoverBin(null);
    if (bin) drop(bin.dataset.bin);
    else goHome(false);
    return;
  }
  // 第二关：没拖动过的算点一下
  if (G.screen === 'play' && G.round === 1 && !busy && tilt.moved <= (e.pointerType === 'touch' ? 14 : 5)) {
    const [x, y] = local(e);
    const hit = hitAt(x, y);
    if (hit) applyHit(hit);
  }
}

// 第二关的点选：顶点最近，棱按到线段的距离，最后才是面
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const sp = new THREE.Vector3();
function screen(p) {
  rig.updateMatrixWorld(true);
  sp.copy(p).applyMatrix4(model.matrixWorld).project(camera);
  return { x: (sp.x * 0.5 + 0.5) * stage.size.w, y: (0.5 - sp.y * 0.5) * stage.size.h };
}
function occluded(p) {
  rig.updateMatrixWorld(true);
  sp.copy(p).applyMatrix4(model.matrixWorld);
  const dist = camera.position.distanceTo(sp);
  const q = sp.clone().project(camera);
  ndc.set(q.x, q.y);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(current.solid.faceMeshes, false)[0];
  return !!hit && hit.distance < dist - 0.06;
}
function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l = dx * dx + dy * dy;
  const t = l ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
function hitAt(x, y) {
  if (!current || current.type !== 'solid') return null;
  rig.updateMatrixWorld(true);
  const rec = current.solid.rec;
  const k = rem();
  let best = -1, bestD = (1.1 * k) ** 2;
  rec.verts.forEach((v, i) => {
    const s = screen(v.p);
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD && !occluded(v.p)) {
      bestD = d;
      best = i;
    }
  });
  if (best >= 0) return { t: 'verts', i: best };
  bestD = 1.5 * k;
  rec.edges.forEach((e, i) => {
    if (occluded(e.mid)) return;
    const d = distSeg({ x, y }, screen(e.a), screen(e.b));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  if (best >= 0) return { t: 'edges', i: best };
  ndc.set((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(current.solid.faceMeshes, false)[0];
  return hit ? { t: 'faces', i: current.solid.faceMeshes.indexOf(hit.object) } : null;
}

// ---------- 动画 ----------

const tweens = [];
function tween(dur, step, done, ease = easeOut) {
  if (INSTANT) {
    step(1);
    done?.();
    return;
  }
  tweens.push({ t0: performance.now(), dur, step, done, ease });
  redraw();
}
/** 新的一件东西从台面下方升上来 */
function enter() {
  const s = current.scale * fitK(), y0 = home.y;
  model.scale.setScalar(s * 0.2);
  rig.position.set(home.x, y0 - 0.7, 0);
  tween(430, (k) => {
    model.scale.setScalar(s * (0.2 + 0.8 * k));
    rig.position.y = y0 - 0.7 * (1 - k);
  }, null, backOut);
}
/** 放对了：缩进筐里 */
function flyTo(bin) {
  const to = elWorld(bin), from = rig.position.clone(), s = model.scale.x;
  tween(360, (k) => {
    rig.position.lerpVectors(from, to, k);
    model.scale.setScalar(s * (1 - k));
  });
}
/** 放错了或者没放进筐：回到台面正中 */
function goHome(shake) {
  const from = rig.position.clone(), s = model.scale.x, to = current.scale * fitK();
  tween(shake ? 380 : 260, (k) => {
    rig.position.lerpVectors(from, home, k);
    if (shake) rig.position.x += Math.sin(k * Math.PI * 6) * 0.14 * (1 - k);
    model.scale.setScalar(s + (to - s) * k);
  });
}
let spinExtra = 0;
/** 发货成功：棱柱转一圈 */
function spin() {
  tween(760, (k) => (spinExtra = Math.PI * 2 * k), () => (spinExtra = 0));
}
function pop(el, text) {
  const r = el.getBoundingClientRect(), c = canvas.getBoundingClientRect();
  const n = document.createElement('span');
  n.className = 'gq-pop';
  n.textContent = text;
  n.style.left = `${r.left - c.left + r.width / 2}px`;
  n.style.top = `${r.top - c.top + r.height / 2}px`;
  fx.append(n);
  setTimeout(() => n.remove(), 980);
}
function flashEl(el, cls, ms = 700) {
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

// ---------- 每一帧：有动画或有变化才画 ----------

let raf = 0, dirty = true;
const vis = visibility();
function redraw() {
  dirty = true;
  request();
}
function request() {
  if (!raf && vis.visible) raf = requestAnimationFrame(frame);
}
function tick(t) {
  let more = tweens.length > 0;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i], k = Math.min(1, (t - w.t0) / w.dur);
    w.step(w.ease(k));
    if (k >= 1) {
      tweens.splice(i, 1);
      w.done?.();
    }
  }
  if (tilt.update(0.18) || more) dirty = true;
  rig.rotation.x = tilt.pitch;
  if (current) model.rotation.y = tilt.yaw + current.yaw0 + spinExtra;
  const now = performance.now();
  if (blink.until) {
    more = true;
    if (now > blink.until) {
      blink = { until: 0, on: true, temporary: false };
      for (const k in glow) glow[k].clear();
      dirty = true;
    } else {
      const on = Math.floor(now / 170) % 2 === 0;
      if (on !== blink.on) {
        blink.on = on;
        dirty = true;
      }
    }
  }
  if (flashSteps.length) {
    more = true;
    for (const k in glow) glow[k].clear();
    while (flashSteps.length && now > flashSteps[0].until) flashSteps.shift();
    if (flashSteps.length) allOf(flashSteps[0].kind).forEach((i) => glow[flashSteps[0].kind].add(i));
    dirty = true;
  }
  if (bad.until) {
    more = true;
    if (now > bad.until) {
      bad.until = 0;
      dirty = true;
    }
  }
  return more;
}
// 时间一律取 performance.now()，不用回调传进来的时间戳：
// 嵌在课页的 iframe 里时，那个时间戳和 performance.now() 起点不同，两者一比，动画就算错了。
function frame() {
  raf = 0;
  const t = performance.now();
  const more = tick(t);
  if (dirty) {
    rig.updateMatrixWorld(true);
    paint(t);
    placeOverlay();
    renderer.render(scene, camera);
    dirty = false;
  }
  if (more) request();
}
vis.onChange = () => (vis.visible ? redraw() : null);

function paint(t) {
  if (!current || current.type !== 'solid') return;
  const s = current.solid, { rec } = s;
  const now = performance.now();
  const showGlow = !blink.temporary || !blink.until || blink.on;
  const isBad = (k, i) => bad.until > now && bad.t === k && bad.i === i;
  const on = (k, i) => (foundKind === k && found.has(i)) || (glow[k].has(i) && showGlow);
  rec.faces.forEach((f, i) => {
    const m = f.mesh.material;
    m.color.copy(isBad('faces', i) ? C.bad : on('faces', i) ? C.faceHi : C.body);
    m.emissive.copy(m.color).multiplyScalar(C.floor);
  });
  if (s.edgeLine) rec.edges.forEach((e, i) => s.edgeLine.set(i, isBad('edges', i) ? C.bad : on('edges', i) ? C.hi : C.edge));
  if (s.points) {
    // 第二关顶点一直在；第三关只在亮着的时候出来
    s.points.obj.visible = G.round === 1 || glow.verts.size > 0 || (bad.until > now && bad.t === 'verts');
    rec.verts.forEach((v, i) => s.points.set(i, isBad('verts', i) ? C.bad : on('verts', i) ? C.hi : C.edge));
  }
}

const tagEl = document.createElement('span');
tagEl.className = 'gq-tag';
tagEl.hidden = true;
ovl.append(tagEl);
let badges = [];
function placeOverlay() {
  // 第一关：东西的名字跟在它下面
  if (G.screen === 'play' && G.round === 0 && !busy && current && current.type === 'thing') {
    let top = -Infinity, left = 0;
    for (const p of current.o.corners) {
      const s = screen(p);
      if (s.y > top) {
        top = s.y;
        left = s.x;
      }
    }
    tagEl.textContent = cur().name;
    tagEl.hidden = false;
    tagEl.style.left = `${left}px`;
    tagEl.style.top = `${top + 0.45 * rem()}px`;
  } else tagEl.hidden = true;
  // 「都点出来」的题：点中的零件编号
  const numbered = foundKind && G.round === 1 && cur().type === 'all';
  const n = numbered ? order.length : 0;
  const list = numbered ? current.solid.rec[foundKind] : [];
  const at = foundKind ? atOf(foundKind) : null;
  while (badges.length < n) {
    const el = document.createElement('span');
    el.className = 'gq-badge';
    ovl.append(el);
    badges.push(el);
  }
  for (let i = order.length; i < badges.length; i++) badges[i].remove();
  badges.length = n;
  order.slice(0, n).forEach((i, k) => {
    const b = badges[k];
    // 转到背面去的编号不画，免得浮在别的面上
    b.hidden = occluded(at(list[i]));
    const s = screen(at(list[i]));
    b.textContent = String(k + 1);
    b.style.transform = `translate(${s.x}px, ${s.y}px)`;
  });
}

// ---------- 文字 ----------

function renderTop() {
  const playing = G.screen === 'play' || G.screen === 'break';
  roundsEl.innerHTML = ROUNDS.map((r, i) => {
    const now = playing && i === G.round;
    const done = G.screen === 'end' || (playing && i < G.round);
    return `<span class="gq-round${now ? ' is-now' : ''}${done ? ' is-done' : ''}">${i + 1}<span class="gq-round-name"> ${r.name}</span></span>`;
  }).join('');
  const items = ROUNDS[G.round].items;
  dotsEl.innerHTML =
    playing && items.length
      ? items
          .map((_, i) => {
            const m = G.marks[G.round][i];
            return `<span class="gq-dot${m === 100 ? ' is-full' : m ? ' is-part' : i === G.idx && G.screen === 'play' ? ' is-now' : ''}"></span>`;
          })
          .join('')
      : '';
  scoreEl.innerHTML = `得分 <b>${G.score}</b>`;
}
function renderActions() {
  const it = cur();
  if (G.round === 0) {
    actionsEl.innerHTML = `<div class="gq-bins">${KINDS.map((k) => `<button type="button" class="gq-bin" data-bin="${k}">${ICON[k]}<span>${k}</span></button>`).join('')}</div>`;
  } else if (it.type === 'name') {
    actionsEl.innerHTML = `<div class="gq-choices">${[3, 4, 5, 6].map((n) => `<button type="button" class="pg-button pg-button--outline gq-lg" data-n="${n}">${CN[n - 3]}棱柱</button>`).join('')}</div>`;
  } else if (it.type) {
    const multi = it.type === 'all';
    actionsEl.innerHTML = `<div class="gq-tally-wrap">${multi ? `<p class="gq-tally" id="tally"></p>` : ''}<p class="gq-tip">${multi ? '在棱柱上挨个点。' : '在棱柱上点。'}按住空白的地方拖动，可以转动它。</p></div>`;
    if (multi) renderTally();
  } else {
    actionsEl.innerHTML = `<div class="gq-make"><button type="button" class="pg-button pg-button--outline gq-step" data-step="-1" aria-label="底面少一条边">−</button><span class="gq-name" id="nname"></span><button type="button" class="pg-button pg-button--outline gq-step" data-step="1" aria-label="底面多一条边">＋</button><button type="button" class="pg-button gq-lg" data-act="ship">发货</button></div>`;
    renderN();
  }
}
function renderTally() {
  const it = cur();
  const el = $('#tally');
  if (el) el.innerHTML = `${PART_NAME[it.key]} <b>${found.size}</b> / ${targets(it).length}`;
}
function renderN() {
  const el = $('#nname');
  if (el) el.textContent = `${CN[G.n - 3]}棱柱`;
}
function showModal(html) {
  cardEl.innerHTML = html;
  modalEl.hidden = false;
}
function hideModal() {
  modalEl.hidden = true;
}
function showStart() {
  G.screen = 'start';
  flushWait();
  busy = false;
  clearLit();
  if (current) {
    swap(new THREE.Group());
    current = null;
  }
  renderTop();
  askEl.textContent = '';
  sayEl.textContent = '';
  promptEl.dataset.tone = '';
  actionsEl.innerHTML = '';
  placeOverlay();
  showModal(`
    <h1>立体图形闯关</h1>
    <p class="gq-lead">三关，看看这节课学得怎么样。</p>
    <ol class="gq-intro">${ROUNDS.map((r) => `<li>${r.icon}<b>${r.name}</b><span>${r.blurb}</span></li>`).join('')}</ol>
    <p class="gq-rule">每题 100 分，答错一次扣 40。错两次，答案会亮出来。</p>
    <div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="start">开始</button></div>`);
}
function showBreak() {
  G.screen = 'break';
  sfx('round');
  renderTop();
  const max = 100 * ROUNDS[G.round].items.length;
  const nextRound = ROUNDS[G.round + 1];
  showModal(`<h2>第 ${G.round + 1} 关完成</h2><p class="gq-points"><b>${G.rs[G.round]}</b> / ${max}</p><p class="gq-lead">下一关 ${nextRound.name}：${nextRound.blurb}</p><div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="go">下一关</button></div>`);
}
function showEnd() {
  G.screen = 'end';
  sfx('round');
  renderTop();
  const max = ROUNDS.reduce((s, r) => s + 100 * r.items.length, 0);
  const log = G.log.length
    ? `<h3>这一局答错过的题</h3><ul class="gq-log">${G.log.map((l) => `<li><b>${l.title}</b><span>${l.note}</span></li>`).join('')}</ul>`
    : '<p class="gq-lead">全部一次答对。</p>';
  showModal(`<h2>成绩单</h2><p class="gq-total"><b>${G.score}</b> / ${max}</p><ul class="gq-sum">${ROUNDS.map((r, i) => `<li><span>${r.name}</span><b>${G.rs[i]} / ${100 * r.items.length}</b></li>`).join('')}</ul>${log}<div class="gq-cta"><button type="button" class="pg-button gq-lg" data-act="again">再玩一次</button></div>`);
}
function askRestart() {
  // 还没开始得分就不用问
  if (G.screen !== 'play' || (G.round === 0 && G.idx === 0 && G.miss === 0 && G.score === 0)) return startGame();
  clearTimeout(waitId);
  waitId = 0;
  showModal(`<h2>重新开始？</h2><p class="gq-lead">这一局的分数会清零。</p><div class="gq-cta"><button type="button" class="pg-button pg-button--ghost gq-lg" data-act="no">继续玩</button><button type="button" class="pg-button gq-lg" data-act="yes">重新开始</button></div>`);
}
function resume() {
  hideModal();
  if (waitFn) wait(waitFn, 400);
}

// ---------- 事件 ----------

actionsEl.addEventListener('click', (e) => {
  audioStart();
  const bin = e.target.closest('[data-bin]');
  if (bin) return drop(bin.dataset.bin);
  const n = e.target.closest('[data-n]');
  if (n) return choose(Number(n.dataset.n));
  const step = e.target.closest('[data-step]');
  if (step) return setN(G.n + Number(step.dataset.step));
  if (e.target.closest('[data-act="ship"]')) return ship();
});
cardEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  audioStart();
  const act = b.dataset.act;
  if (act === 'go') return go();
  if (act === 'no') return resume();
  if (act === 'start' || act === 'again' || act === 'yes') return startGame();
});
$('#restart').addEventListener('click', () => {
  audioStart();
  askRestart();
});
// 答对以后停着的时候，点一下画面直接出下一题
gq.addEventListener('pointerdown', () => skip(), true);
soundEl.addEventListener('click', () => {
  soundOn = !soundOn;
  audioStart();
  soundEl.textContent = soundOn ? '音效：开' : '音效：关';
  soundEl.setAttribute('aria-pressed', String(soundOn));
});

// ---------- 声音：几个音，教室里听得出来对错就行 ----------

let ac = null, soundOn = true;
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
function beep(freq, at, dur, type = 'sine', gain = 0.12) {
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
function sfx(name) {
  if (!soundOn || !ac || ac.state !== 'running') return;
  if (name === 'ok') {
    beep(660, 0, 0.14);
    beep(880, 0.09, 0.2);
  } else if (name === 'bad') beep(170, 0, 0.22, 'triangle', 0.2);
  else if (name === 'round') [523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.11, 0.24, 'sine', 0.1));
  else if (name === 'tick') beep(520, 0, 0.05, 'square', 0.03);
}

// ---------- 启动 ----------

watchTheme(() => syncColors());
applyTheme(readTheme());
syncColors();
layout();
showStart();
redraw();

// ---------- 截图摆位与自测 ----------

// ?pv=1 时留一个口，让截图脚本把游戏摆到某一步再拍；正式打开时没有 pv 参数，不会走到这里
if (Q.has('pv') || INSTANT) {
  window.__game = {
    G, ROUNDS, cur, startGame, drop, choose, applyHit, setN, ship, go, targets, hitAt, tapPoint: (x, y) => applyHit(hitAt(x, y)), showEnd, askRestart, busy: () => busy,
    screen: (k, i) => screen(atOf(k)(current.solid.rec[k][i])),
    state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.textContent, found: found.size, glow: glow.faces.size + glow.edges.size + glow.verts.size }),
  };
}

function inkRatio() {
  renderer.render(scene, camera);
  const gl = renderer.getContext();
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const buf = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  let n = 0;
  for (let i = 3; i < buf.length; i += 4) if (buf[i] > 8) n += 1;
  return n / (w * h);
}

selfTest(() => {
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });
  const buttonHeights = () => Math.min(...[...actionsEl.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height));
  const roundMax = (r) => 100 * ROUNDS[r].items.length;

  // 题目本身
  const counts = { 柱体: 0, 锥体: 0, 球体: 0 };
  ITEMS.forEach((i) => (counts[i.kind] += 1));
  check('第一关十件东西：柱体 5、锥体 3、球体 2', ITEMS.length === 10 && counts.柱体 === 5 && counts.锥体 === 3 && counts.球体 === 2, JSON.stringify(counts));
  check('每件东西都有归类的依据，放错的三种错法都有话说', ITEMS.every((i) => i.say && KINDS.includes(i.kind)) && Object.values(WRONG).every((w) => Object.values(w).every(Boolean)));
  check('十件实物的模型都搭得出来', ITEMS.every((i) => fit(i.make()).meshes.length > 0));
  check('n 棱柱有 n+2 个面、3n 条棱、2n 个顶点', [3, 4, 5, 6, 7, 8].every((n) => {
    const r = prismDef(n).make();
    return r.faces.length === n + 2 && r.edges.length === 3 * n && r.verts.length === 2 * n;
  }));
  check('三张订单都正好有一个三到八棱柱能做', ORDERS.every((o) => [3, 4, 5, 6, 7, 8].filter((n) => n + 2 === o.faces && 2 * n === o.verts && 3 * n === o.edges).length === 1));
  check('第二关六个题：一个认名、两个单点、三个全点', round2(3, 4).length === 6 && round2(3, 4).filter((p) => p.type === 'all').length === 3);

  // 第一关
  startGame();
  const ink = inkRatio();
  check('画面不是空的', ink > 0.05, `${(ink * 100).toFixed(1)}%`);
  let minH = buttonHeights();
  drop('球体');
  check('放错筐：记一次错，说出它是什么', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && sayEl.textContent.length > 6, sayEl.textContent);
  drop('柱体');
  check('再放对：得 60 分，换下一件', G.score === 60 && G.idx === 1, String(G.score));
  drop('柱体');
  drop('球体');
  const revealBin = actionsEl.querySelector(`[data-bin="${cur().kind}"]`);
  check('错两次：正确的筐亮出来', G.reveal && revealBin.classList.contains('is-reveal'), sayEl.textContent);
  drop('锥体');
  check('亮出答案后放进对的筐：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  for (let i = 2; i < ITEMS.length; i++) drop(cur().kind);
  check('第一关走完：880 分，出过关心', G.score === 880 && G.screen === 'break', String(G.score));
  go();

  // 第二关
  minH = Math.min(minH, buttonHeights());
  const p0 = cur();
  choose(p0.n === 3 ? 4 : 3);
  check('几棱柱答错：记一次错，底面亮起来', G.miss === 1 && glow.faces.size === 2 && promptEl.dataset.tone === 'bad', sayEl.textContent);
  choose(p0.n);
  check('几棱柱答对：得 60 分', G.score === 940 && G.idx === 1, String(G.score));
  const side = current.solid.rec.faces.findIndex((f) => f.kind === 'side');
  applyHit({ t: 'faces', i: side });
  check('把侧面当成侧棱：记一次错，说到侧面', G.miss === 1 && sayEl.textContent.startsWith('你点到了侧面。'), sayEl.textContent);
  applyHit(targets(cur()).find((h) => !occluded(current.solid.rec.edges[h.i].mid)));
  check('点一条侧棱：得 60 分', G.score === 1000 && G.idx === 2, String(G.score));
  const base = targets(cur()).find((h) => !occluded(current.solid.rec.faces[h.i].center));
  const sb = screen(current.solid.rec.faces[base.i].center);
  applyHit(hitAt(sb.x, sb.y));
  check('在底面正中点一下：算点到底面', G.score === 1100 && G.idx === 3, String(G.score));
  for (const h of targets(cur())) applyHit(h);
  check('把顶点都点出来：得 100 分', G.score === 1200 && G.idx === 4, String(G.score));
  applyHit({ t: 'faces', i: current.solid.rec.faces.findIndex((f) => f.kind === 'base') });
  check('全点的题点错一次：记一次错，还在这一题', G.miss === 1 && G.idx === 4, sayEl.textContent);
  for (const h of targets(cur())) applyHit(h);
  check('接着点完侧面：得 60 分', G.score === 1260 && G.idx === 5, String(G.score));
  applyHit({ t: 'verts', i: 0 });
  check('换了棱柱以后先出的错记在新题上', G.miss === 1 && G.idx === 5 && bad.t === 'verts', sayEl.textContent);
  for (const h of targets(cur())) applyHit(h);
  check('第二个棱柱的侧棱点完：第二关 440 分，出过关心', G.score === 1320 && G.screen === 'break', String(G.score));
  go();

  // 第三关
  minH = Math.min(minH, buttonHeights());
  const o1 = cur();
  setN(o1.n === 3 ? 4 : 3);
  ship();
  check('发错货：记一次错，列出订单和所做的数量', G.miss === 1 && sayEl.querySelectorAll('.is-bad').length >= 2 && sayEl.textContent.includes('订单'), sayEl.textContent);
  setN(o1.n === 3 ? 5 : 3);
  ship();
  check('又发错：给出算法', G.reveal && sayEl.textContent.includes('n + 2'), sayEl.textContent);
  setN(o1.n);
  ship();
  check('按算法做对：得 20 分', G.score === 1340 && G.idx === 1, String(G.score));
  for (let i = 1; i < ORDERS.length; i++) {
    setN(cur().n);
    ship();
  }
  check('第三关走完：出成绩单', G.score === 1540 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1540') && G.rs.join() === '880,440,220', G.rs.join());
  check('答错过的题都记在成绩单上', G.log.length === 7 && cardEl.querySelectorAll('.gq-log li').length === 7, String(G.log.length));
  check('按钮都不小于 44 像素高', minH >= 44, String(minH));
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  startGame();
  check('再玩一次：分数清零，回到第一关第一件', G.score === 0 && G.round === 0 && G.idx === 0 && G.screen === 'play');
  return { checks };
});
