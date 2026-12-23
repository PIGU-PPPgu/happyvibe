// 平面图形闯关：北师大版七年级上册 1.2「动手」里的闯关小件，给学生在教室的触控大屏上玩，电脑和手机上也能玩。
// 三关各对着一条学习目标，教学设计写在课页的「教学设计」里：
//   折一折   判断一张方格图能不能折成正方体，在展开图上找出相对的面，给圆锥、三棱柱挑展开图
//   切一切   移动刀面，切出题目要的截面
//   搭一搭   照三个视图搭几何体，由俯视图和数字挑主视图
// 计分：每题 100 分起，答错一次扣 40，扣到 20 为止；错两次答案亮出来，由学生自己完成。
// 大屏：根字号跟屏宽放大（style.css），界面全用 rem；只靠手指能玩。
// 版面、计分、成绩单沿用 1.1 的「立体图形闯关」；展开图和截面的算法和课文线稿图是同一份（_shared/nets.js、_shared/section.js）。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';
import { SOLIDS, box, buildSolid } from '../_shared/solids.js';
import { cubeNetClasses, cubeNets, netFaces, netFolds } from '../_shared/nets.js';
import { describeSection, sectionLoops } from '../_shared/section.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = new URLSearchParams(location.search);
const INSTANT = Q.has('selftest'); // 自测时动画和等待都立即完成
const DEG = Math.PI / 180;
const Y = V(0, 1, 0);
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 15;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const backOut = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- 题目 ----------

const NETS = cubeNets();
const CLASSES = cubeNetClasses();
const CLASS_NAME = { 141: '1-4-1', 231: '2-3-1', 222: '2-2-2', 33: '3-3' };
const CLASS_TEXT = { 141: '中间一行 4 块，上下各 1 块', 231: '三行，分别有 2 块、3 块、1 块', 222: '三行，每行 2 块，一层比一层错开', 33: '两行，每行 3 块' };
const netNo = (rows) => NETS.indexOf(rows) + 1;
const shapeText = (rows) => `${CLASS_NAME[CLASSES[netNo(rows) - 1]]} 型，${CLASS_TEXT[CLASSES[netNo(rows) - 1]]}`;
/** 能折成的那几种：说得出是第几种、什么形状 */
const valid = (rows) => ({ ok: true, note: `第 ${netNo(rows)} 种展开图，${shapeText(rows)}。折起来正好是一个正方体。`, why: `能折成。这是${shapeText(rows)}，正好围成一个正方体。` });

// 第一关 折一折：先判断四张方格图，再找相对的面，最后给圆锥、三棱柱挑展开图
const FOLD_ITEMS = [
  { rows: '0001,1111,1000', ...valid('0001,1111,1000') },
  { rows: '111,111', ok: false, why: '折不成。四个正方形拼成了一个大的正方形（田字形），折起来会撞在一起。', bad: [0, 1, 3, 4] },
  { rows: '00111,11100', ...valid('00111,11100') },
  { rows: '11111,1', ok: false, why: '折不成。一行有 5 块，太长了，折起来第一块和最后一块会重叠。', bad: [0, 1, 2, 3, 4] },
].map((it) => ({ ...it, type: 'fold', ask: '这张展开图，能折成正方体吗？', note: it.ok ? it.note : it.why, title: `折一折：${it.ok ? `第 ${netNo(it.rows)} 种展开图` : '一张折不成的方格图'}` }));

// 每种展开图上，每一块相对的那一块（算法来的）
const OPP_OF = NETS.map((rows) => {
  const f = netFaces(rows);
  return f.map((a, i) => f.findIndex((b, j) => j !== i && a.dot(b) < -0.99));
});
const opp = (rows, mark) => ({ type: 'opp', rows, mark, ans: OPP_OF[netNo(rows) - 1][mark], ask: '涂色的面折起来以后，和哪一个面相对？', note: '折起来以后，这两个面一个朝这边、一个朝那边，正好相对。', why: '折起来它们是相邻的两个面，挨在一起，不相对。再想一想。', title: `折一折：第 ${netNo(rows)} 种展开图上相对的面` });
const OPP_ITEMS = [opp('0001,1111,0001', 0), opp('0011,0110,1100', 2)];

const PIC = {
  cone: '<path class="gq-pic" d="M38 20L70 35.6A35 35 0 0 1 6 35.6Z"/><circle class="gq-pic" cx="92" cy="61" r="13"/>',
  cyl: '<rect class="gq-pic" x="10" y="14" width="44" height="56" rx="1"/><circle class="gq-pic" cx="89" cy="26" r="13"/><circle class="gq-pic" cx="89" cy="60" r="13"/>',
  prism: '<rect class="gq-pic" x="8" y="24" width="24" height="40" rx="1"/><rect class="gq-pic" x="32" y="24" width="24" height="40" rx="1"/><rect class="gq-pic" x="56" y="24" width="24" height="40" rx="1"/><path class="gq-pic" d="M32 24L56 24L44 8Z"/><path class="gq-pic" d="M56 64L80 64L68 80Z"/>',
  rect1: '<rect class="gq-pic" x="14" y="22" width="52" height="40" rx="1"/><circle class="gq-pic" cx="93" cy="42" r="13"/>',
};
const PIC_NAME = { cone: '扇形和一个圆', cyl: '长方形和两个圆', prism: '三个长方形和两个三角形', rect1: '长方形和一个圆' };
const pic = (k) => `<svg viewBox="0 0 120 84" aria-hidden="true">${PIC[k]}</svg>`;
const pick = (solid, opts, note, why) => {
  const key = solid === 'cone' ? 'cone' : 'prism';
  const name = solid === 'cone' ? '圆锥' : '三棱柱';
  return { type: 'pick', solid, opts, ans: opts.indexOf(key), note, why, ask: `哪一个是${name}的展开图？`, title: `折一折：给${name}挑展开图` };
};
const PICK_ITEMS = [
  pick('cone', ['cone', 'cyl', 'prism'], '圆锥的侧面展开是一个扇形，底面是一个圆。', { cyl: '长方形和两个圆是圆柱的展开图。再看看圆锥的侧面。', prism: '三个长方形和两个三角形是三棱柱的展开图。再看看圆锥的侧面。' }),
  pick('prism3', ['rect1', 'prism', 'cone'], '三棱柱的侧面展开是三个长方形，两个底面是三角形。', { rect1: '三棱柱有两个底面，都是三角形。一个长方形和一个圆拼不成三棱柱。', cone: '扇形和一个圆是圆锥的展开图。三棱柱的侧面是三个长方形。' }),
];

// 第二关 切一切：fix 是几何体自己坐标里的平面 n·p = d（n 不一定是单位向量），亮答案时刀面照它摆
const SOLID_NAME = { cube: '正方体', cylinder: '圆柱', cone: '圆锥', prism3: '三棱柱' };
const cut = (solid, want, note, fix) => ({ type: 'cut', solid, want, note, fix, ...poseOf(fix), ask: `移动刀面，切出一个${want}`, title: `切一切：${SOLID_NAME[solid]}切出${want}` });
const CUT_ITEMS = [
  cut('cube', '三角形', '刀面斜着切下一个角，只截到 3 个面，截面是三角形。', [1, 0.6, 0.5, 1.4]),
  cut('cube', '六边形', '刀面斜着穿过正方体的中心，一下子截到 6 个面，截面是六边形。', [1, 1, 1, 1e-6]),
  cut('cylinder', '长方形', '刀面立着，和圆柱的轴平行，截面是长方形。', [0, 0, 1, 1e-4]),
  cut('cone', '三角形', '刀面立着，经过圆锥的顶点，截面是三角形。', [1, 0, 0, 1e-4]),
];

/** 平面 n·p = d → 刀面的摆法。刀面只会往前翘，法线落在竖直面上；所以让几何体转过来，正对着要切的方向 */
function poseOf(fix) {
  const len = Math.hypot(fix[0], fix[1], fix[2]);
  let n = V(fix[0] / len, fix[1] / len, fix[2] / len);
  let d = fix[3] / len;
  let yaw = Math.atan2(-n.x, n.z);
  let r = n.clone().applyAxisAngle(Y, yaw);
  if (r.z < 0) {
    // 同一个平面，法线反过来写
    n = n.clone().negate();
    d = -d;
    r = r.clone().negate();
  }
  const tilt = Math.atan2(r.z, r.y) / DEG;
  // 刀面的中心取这个平面上离台面中心最近的点
  const k = d / (r.y * r.y + r.z * r.z);
  return { yaw, tilt, up: k * r.y, depth: k * r.z };
}

// 第三关 搭一搭：先照三个视图搭两个，再由俯视图和数字挑两个主视图
const N = 4;
const parse = (text) => text.split(',').map((r) => [...r].map(Number));
const pad = (rows) => Array.from({ length: N }, (_, z) => Array.from({ length: N }, (_, x) => rows[z]?.[x] ?? 0));
// stacks[z][x]：第 z 行（0 是后排）、第 x 列（0 是左列）上小立方块的个数
const viewsOf = (stacks) => ({ front: stacks[0].map((_, x) => Math.max(...stacks.map((row) => row[x]))), left: stacks.map((row) => Math.max(...row)) });
const build = (rows, note) => ({ type: 'build', stacks: pad(parse(rows)), note, ask: '照着左上角的三个视图，搭出这个几何体', why: '', title: '搭一搭：照三个视图搭几何体' });
const BUILD_ITEMS = [
  build('12,11', '主视图看每一列的最大数：左列最大是 1，右列最大是 2。左视图看每一行的最大数：后排 2，前排 1。'),
  build('211,111', '主视图看每一列的最大数：2、1、1。左视图看每一行的最大数：后排 2，前排 1。'),
];
const viewpick = (nums, opts, why) => ({ type: 'viewpick', nums: pad(parse(nums)), opts, ans: 1, why, ask: '俯视图和每个位置小立方块的个数如图。主视图是哪一个？', note: '主视图每一列的高度，是俯视图这一列里最大的数。', title: '搭一搭：由俯视图和数字挑主视图' });
const VIEW_ITEMS = [
  viewpick('21,11,11', [[2, 1, 1, 0], [2, 1, 0, 0], [1, 2, 0, 0]], { 0: '这是左视图。主视图看的是每一列的最大数，只有两列有小立方块。', 2: '左、右画反了。高的一列在左边。' }),
  viewpick('121,111', [[2, 1, 1, 0], [1, 2, 1, 0], [1, 1, 1, 0]], { 0: '只看了前排的数字。中列后排有一个 2，中列的高度是 2。', 2: '漏了中列的 2。中列最大是 2，高度是 2。' }),
];

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  fold: svg('<path d="M4 8.5l8-4 8 4-8 4z"/><path d="M4 8.5v7l8 4 8-4v-7M12 12.5v7"/>'),
  knife: svg('<path d="M3.5 15.5L17 4l3.5 3.5-6 6z"/><path d="M14.5 13.5l-3 6.5h9l-2-4"/>'),
  cubes: svg('<rect x="4" y="12" width="7" height="7" rx="1"/><rect x="13" y="12" width="7" height="7" rx="1"/><rect x="8.5" y="4" width="7" height="7" rx="1"/>'),
};

const ROUNDS = [
  { name: '折一折', blurb: '判断展开图，找出相对的面', icon: ICON.fold, items: [...FOLD_ITEMS, ...OPP_ITEMS, ...PICK_ITEMS] },
  { name: '切一切', blurb: '移动刀面，切出题目要的截面', icon: ICON.knife, items: CUT_ITEMS },
  { name: '搭一搭', blurb: '照三个视图搭几何体，由俯视图挑主视图', icon: ICON.cubes, items: [...BUILD_ITEMS, ...VIEW_ITEMS] },
];

// ---------- 方格图（SVG）：题目里的视图和选项卡片 ----------

const CELL = 12;
function gridSvg(cells, { nums = false, label = '' } = {}) {
  const L = N * CELL;
  let d = '';
  for (let i = 0; i <= N; i++) d += `M${i * CELL} 0V${L}M0 ${i * CELL}H${L}`;
  const fill = [];
  const num = [];
  cells.forEach((row, r) => row.forEach((v, c) => {
    if (!v) return;
    fill.push(`<rect x="${c * CELL + 0.5}" y="${r * CELL + 0.5}" width="${CELL - 1}" height="${CELL - 1}" rx="1.5"/>`);
    if (nums) num.push(`<text x="${(c + 0.5) * CELL}" y="${(r + 0.5) * CELL}">${v}</text>`);
  }));
  return `<svg viewBox="0 0 ${L} ${L}" role="img" aria-label="${label}"><path class="gq-grid" d="${d}"/><g class="gq-fill">${fill.join('')}</g><g class="gq-num">${num.join('')}</g></svg>`;
}
// 立着看的视图：从上往下是第 3 层到第 0 层
const sideCells = (heights) => Array.from({ length: N }, (_, r) => heights.map((h) => (h >= N - r ? 1 : 0)));
const figure = (name, cells, nums) => `<figure><figcaption>${name}</figcaption>${gridSvg(cells, { nums, label: name })}</figure>`;
const threeViews = (stacks) => {
  const v = viewsOf(stacks);
  return figure('主视图', sideCells(v.front)) + figure('左视图', sideCells(v.left)) + figure('俯视图', stacks, true);
};

// ---------- 场景 ----------

const gq = $('#gq'), canvas = $('#stage'), area = $('#area');
const roundsEl = $('#rounds'), dotsEl = $('#dots'), scoreEl = $('#score');
const promptEl = $('#prompt'), askEl = $('#ask'), sayEl = $('#say'), actionsEl = $('#actions');
const modalEl = $('#modal'), cardEl = $('#card'), soundEl = $('#sound'), fx = $('#fx'), targetEl = $('#target');
// 从课页上「全屏打开」时独占整个窗口；嵌在课页里时定高，高度报给课页
document.documentElement.dataset.mode = window.parent === window ? 'full' : 'embed';

const stage = createStage(canvas);
const { renderer, scene, camera } = stage;
addLights(scene);
// rig 管俯仰和位置；unit 管台面上东西的大小；里面的 model 管水平转动
const rig = new THREE.Group();
scene.add(rig);
const unit = new THREE.Group();
rig.add(unit);
const model = new THREE.Group();
unit.add(model);
const shadow = contactShadow(0.3);
rig.add(shadow);
const tilt = new Tilt(canvas, { yaw: 0.5, pitch: 0.42, minPitch: -0.2, maxPitch: 1.2, onDrag: () => redraw() });
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const fat = []; // 粗线，根字号变了要跟着改宽度
function line(pairs, w, opacity = 1) {
  const l = makeLine(pairs, w, stage.size, opacity);
  l.w = w;
  fat.push(l);
  return l;
}

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), bad: new THREE.Color(), floor: 0.68 };
const tint = (m, c) => {
  m.color.copy(c);
  m.emissive.copy(c).multiplyScalar(C.floor);
};
function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.bad.set(cssVar('--isl-bad'));
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  knifeMat.color.copy(C.hi);
  knifeEdge.setAll(C.hi);
  cubeMat.color.copy(C.body);
  cubeMat.emissive.copy(C.body).multiplyScalar(C.floor);
  hoverMat.color.copy(C.hi);
  for (const l of [cutLine]) l?.setAll(C.edge);
  paint();
  redraw();
}

// ---------- 第一关的台面：一张摊平的展开图，答对时折起来 ----------

const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellsOf = (rows) => {
  const cells = [];
  rows.split(',').forEach((row, b) => [...row].forEach((c, a) => { if (c === '1') cells.push([a, b]); }));
  return cells;
};
// 折痕坐标：原点在这块和上一块共用的那条边的中点，x 轴指向这一块里面，z 轴沿着折痕；折，就是绕 z 轴往上转 90 度
const frameOf = (o, x) => ({ o, x, z: [-x[1], x[0]] });
const toFrame = (f, p) => { const d = [p[0] - f.o[0], p[1] - f.o[1]]; return [dot2(d, f.x), dot2(d, f.z)]; };
const toDir = (f, d) => [dot2(d, f.x), dot2(d, f.z)];

function polyGeometry(verts) {
  const faces = THREE.ShapeUtils.triangulateShape(verts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const pos = [];
  for (const [a, b, c] of faces) {
    const [p, q, r] = [verts[a], verts[b], verts[c]];
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
    for (const i of up < 0 ? [a, c, b] : [a, b, c]) pos.push(verts[i][0], 0, verts[i][1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const netCache = new Map();
/** 和「展开与折叠」小件同样的折法：第一块不动，其余的从它出发一块一块挂在折痕上。块的顺序和 rows 里 1 的顺序一样 */
function netBoard(rows) {
  if (netCache.has(rows)) return netCache.get(rows);
  const cells = cellsOf(rows);
  const square = ([a, b], f) => [[a - 0.5, b - 0.5], [a + 0.5, b - 0.5], [a + 0.5, b + 0.5], [a - 0.5, b + 0.5]].map((p) => toFrame(f, p));
  const pieces = [];
  const root = frameOf(cells[0], [1, 0]);
  pieces[0] = { verts: square(cells[0], root), frame: root, parent: -1, angle: 0 };
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const i = queue.shift();
    const [a, b] = cells[i];
    for (const [dx, dy] of DIRS) {
      const j = cells.findIndex(([x, y], n) => !seen.has(n) && x === a + dx && y === b + dy);
      if (j < 0) continue;
      seen.add(j);
      const f = frameOf([a + dx / 2, b + dy / 2], [dx, dy]);
      pieces[j] = { verts: square(cells[j], f), frame: f, parent: i, angle: Math.PI / 2 };
      queue.push(j);
    }
  }
  const hingeRoot = new THREE.Group();
  const faces = pieces.map((p) => {
    const hinge = new THREE.Group();
    const mesh = new THREE.Mesh(polyGeometry(p.verts), new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide }));
    const n = p.verts.length;
    const l = line(p.verts.map((v, i) => [V(v[0], 0, v[1]), V(p.verts[(i + 1) % n][0], 0, p.verts[(i + 1) % n][1])]), 2);
    hinge.add(mesh, l.obj);
    return { hinge, mesh, line: l };
  });
  pieces.forEach((p, i) => {
    if (p.parent < 0) {
      hingeRoot.add(faces[i].hinge);
      return;
    }
    const f = pieces[p.parent].frame;
    const [px, pz] = toFrame(f, p.frame.o);
    const pivot = new THREE.Group();
    pivot.position.set(px, 0, pz);
    const x = toDir(f, p.frame.x);
    const z = toDir(f, p.frame.z);
    pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(x[0], 0, x[1]), V(0, 1, 0), V(z[0], 0, z[1])));
    faces[p.parent].hinge.add(pivot);
    pivot.add(faces[i].hinge);
  });
  // 展开图本来摊在桌面上。把桌子立起来让它正对着看的人：纸面上向下的方向还在下面，折起来的方向朝着看的人
  const group = new THREE.Group();
  group.rotation.x = Math.PI / 2;
  group.add(hingeRoot);
  const W = Math.max(...rows.split(',').map((r) => r.length));
  const H = rows.split(',').length;
  const base = 2.2 / Math.max(W, H);
  // 每一块的顶点是按它自己的折痕量的，整张图不一定在第一块两边一样多（1-4-1 的第一块在角上，其余都在它左边）。
  // 按摊平时实际的包围盒把中心挪到原点
  group.scale.setScalar(1);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const f of faces) box.union(new THREE.Box3().setFromObject(f.mesh));
  const c = box.getCenter(new THREE.Vector3());
  // group 绕 x 转了 90 度立起来：纸面上向下的方向（z）在世界里是 y 的负方向
  hingeRoot.position.set(-c.x, 0, c.y);
  group.scale.setScalar(base);
  const board = { group, root: hingeRoot, flat: hingeRoot.position.clone(), faces, base, set: (fold) => faces.forEach((o, i) => { o.hinge.rotation.z = pieces[i].angle * fold; }) };
  netCache.set(rows, board);
  return board;
}

// ---------- 第二关的台面：几何体和金色的刀面 ----------

const SOLID_DEFS = { cube: { id: 'cube', name: '正方体', make: () => box(0.85, 0.85, 0.85) }, prism3: SOLIDS.find((s) => s.id === 'prism3'), cylinder: SOLIDS.find((s) => s.id === 'cylinder'), cone: SOLIDS.find((s) => s.id === 'cone') };
const solidCache = new Map();
function solidOf(id) {
  if (!solidCache.has(id)) {
    const s = buildSolid(SOLID_DEFS[id], stage.size, { line: 2.2 });
    // 圆柱、圆锥没有直的棱，轮廓线在 curveLines 里
    for (const l of [s.edgeLine, ...s.curveLines].filter(Boolean)) {
      l.w = 2.2;
      fat.push(l);
    }
    if (s.points) s.points.obj.visible = false;
    solidCache.set(id, s);
  }
  return solidCache.get(id);
}
/** 切的时候面做成半透明的，看得到里面的截面 */
function setTranslucent(s, on) {
  for (const f of s.faceMeshes) {
    Object.assign(f.material, { transparent: on, opacity: on ? 0.55 : 1, depthWrite: !on });
    f.material.needsUpdate = true;
  }
}

const knife = new THREE.Group();
unit.add(knife);
const knifeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
knife.add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), knifeMat));
const K = 1.35;
const knifeEdge = line([[-K, -K, K, -K], [K, -K, K, K], [K, K, -K, K], [-K, K, -K, -K]].map(([a, b, c, d]) => [V(a, b, 0), V(c, d, 0)]), 2);
knife.add(knifeEdge.obj);
const cutMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
let cutMesh = null, cutLine = null;

/** 一圈点围成的不透明的面 */
function polygonGeometry(pts) {
  const e1 = new THREE.Vector3().subVectors(pts[1], pts[0]).normalize();
  const n = new THREE.Vector3().crossVectors(e1, new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1);
  const flat = pts.map((p) => new THREE.Vector2(p.dot(e1), p.dot(e2)));
  const pos = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) for (const i of [a, b, c]) pos.push(pts[i].x, pts[i].y, pts[i].z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function setCutMesh(pts) {
  if (cutMesh) model.remove(cutMesh);
  if (cutLine) model.remove(cutLine.obj);
  cutMesh?.geometry.dispose();
  cutLine?.dispose();
  const k = fat.indexOf(cutLine);
  if (k >= 0) fat.splice(k, 1);
  cutMesh = cutLine = null;
  if (!pts || pts.length < 3) return;
  cutMesh = new THREE.Mesh(polygonGeometry(pts), cutMat);
  model.add(cutMesh);
  cutLine = line(pts.map((p, i) => [p, pts[(i + 1) % pts.length]]), 2.5);
  cutLine.setAll(C.edge);
  model.add(cutLine.obj);
}

// ---------- 第三关的台面：4×4 的格子和小立方块 ----------

const CS = 0.5;
const HALF = (N * CS) / 2;
const boxGeo = new THREE.BoxGeometry(CS * 0.94, CS * 0.94, CS * 0.94);
const cubeMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
const hoverMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false });
const CORNERS = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) CORNERS.push([a, b, c]);
const CUBE_EDGES = [];
CORNERS.forEach((p, i) => CORNERS.forEach((q, j) => { if (j > i && p.filter((v, k) => v !== q[k]).length === 1) CUBE_EDGES.push([p, q]); }));
const buildObj = (() => {
  const group = new THREE.Group();
  const cubes = new THREE.Group();
  group.add(cubes);
  const pairs = [];
  for (let i = 0; i <= N; i++) {
    const t = i * CS - HALF;
    pairs.push([V(-HALF, 0, t), V(HALF, 0, t)], [V(t, 0, -HALF), V(t, 0, HALF)]);
  }
  group.add(line(pairs, 1.5, 0.7).obj);
  group.add(line([[V(-HALF, 0, HALF + 0.06), V(HALF, 0, HALF + 0.06)]], 4).obj);
  const hover = new THREE.Mesh(boxGeo, hoverMat);
  hover.visible = false;
  group.add(hover);
  return { group, cubes, hover, edges: null };
})();
let stacks = pad([]);
let removeMode = false;

function rebuildCubes() {
  buildObj.cubes.clear();
  const pairs = [];
  stacks.forEach((row, z) => row.forEach((h, x) => {
    for (let k = 0; k < h; k++) {
      const c = V(x * CS - HALF + CS / 2, k * CS + CS / 2, z * CS - HALF + CS / 2);
      const m = new THREE.Mesh(boxGeo, cubeMat);
      m.position.copy(c);
      m.userData.cell = [x, z];
      buildObj.cubes.add(m);
      for (const [a, b] of CUBE_EDGES) pairs.push([c.clone().add(V(...a).multiplyScalar((CS * 0.94) / 2)), c.clone().add(V(...b).multiplyScalar((CS * 0.94) / 2))]);
    }
  }));
  if (buildObj.edges) {
    buildObj.group.remove(buildObj.edges.obj);
    buildObj.edges.dispose();
    const k = fat.indexOf(buildObj.edges);
    if (k >= 0) fat.splice(k, 1);
  }
  buildObj.edges = line(pairs, 2);
  buildObj.edges.setAll(C.edge);
  buildObj.group.add(buildObj.edges.obj);
}

// ---------- 把东西摆上台 ----------

let current = null;
function swap(m) {
  while (model.children.length) model.remove(model.children[0]);
  model.add(m);
}
function resetTilt(yaw = 0, pitch = 0.42) {
  tilt.yaw = tilt.targetYaw = yaw;
  tilt.pitch = tilt.targetPitch = pitch;
}
function syncLines() {
  const k = rem() / 15;
  for (const l of fat) l.obj.material.linewidth = l.w * k;
}
function showNet(it) {
  const b = netBoard(it.rows);
  b.set(0);
  b.group.scale.setScalar(b.base);
  b.root.position.copy(b.flat);
  swap(b.group);
  current = { type: 'net', board: b, it, scale: 1, floor: 0 };
  knife.visible = false;
  shadow.visible = false;
  resetTilt(0, 0.08);
}
function showSolid(it, translucent) {
  const s = solidOf(it.solid);
  setTranslucent(s, translucent);
  swap(s.model);
  current = { type: translucent ? 'cut' : 'solid', solid: s, it, scale: 0.78, floor: translucent ? 0.9 : 0.78 };
  knife.visible = translucent;
  shadow.visible = true;
  resetTilt(translucent ? it.yaw : 0.55);
}
function showBuild(it) {
  swap(buildObj.group);
  current = { type: 'build', it, scale: 1, yaw0: 0, floor: 0.05 };
  knife.visible = false;
  shadow.visible = true;
  stacks = pad([]);
  removeMode = false;
  rebuildCubes();
  resetTilt(0.5, 0.5);
}
function applyFit() {
  const s = (current ? current.scale : 1) * fitK();
  unit.scale.setScalar(s);
  shadow.position.y = -(current?.floor ?? 0.3) * s - 0.02;
  syncLines();
}
function placeShadow() {
  shadow.position.y = -(current?.floor ?? 0.3) * (current?.scale ?? 1) * fitK() - 0.02;
}

// ---------- 状态 ----------

const G = { screen: 'start', round: 0, idx: 0, miss: 0, reveal: false, score: 0, rs: [0, 0, 0], marks: [[], [], []], log: [] };
let busy = false; // 答对以后到下一题之间，不再收操作
const glowNet = new Set(); // 亮着提示的展开图上的块
let blink = { until: 0, on: true, temporary: false }; // temporary：亮一会儿就熄的提示，一闪一闪
let bad = { until: 0, i: -1 }; // 刚点错的那一块，红一下
let knifePose = { tilt: 0, up: 0, depth: 0 }; // 刀面的摆法：倾角（度）、上下、前后
let cutName = ''; // 此刻切出来的截面叫什么

const cur = () => ROUNDS[G.round].items[G.idx];
const playing = (r) => G.screen === 'play' && G.round === r;

function clearLit() {
  glowNet.clear();
  blink = { until: 0, on: true, temporary: false };
  bad = { until: 0, i: -1 };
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
  loadItem();
}
function loadItem() {
  const it = cur();
  G.miss = 0;
  G.reveal = false;
  busy = false;
  clearLit();
  targetEl.hidden = true;
  targetEl.innerHTML = '';
  targetEl.classList.remove('is-centre');
  setCutMesh(null);
  if (it.type === 'fold' || it.type === 'opp') showNet(it);
  else if (it.type === 'pick') showSolid(it, false);
  else if (it.type === 'cut') {
    showSolid(it, true);
    knife.visible = true;
    knifePose = { tilt: 0, up: 0, depth: 0 };
    applyCut();
  } else if (it.type === 'build') {
    showBuild(it);
    targetEl.innerHTML = threeViews(it.stacks);
    targetEl.hidden = false;
  } else {
    swap(new THREE.Group());
    current = null;
    knife.visible = false;
    shadow.visible = false;
    targetEl.innerHTML = figure('俯视图', it.nums, true);
    targetEl.classList.add('is-centre');
    targetEl.hidden = false;
  }
  placeBoard();
  placeShadow();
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
function right(text, at, ms = 1500) {
  const it = cur();
  const pts = Math.max(20, 100 - 40 * G.miss);
  G.score += pts;
  G.rs[G.round] += pts;
  G.marks[G.round][G.idx] = pts;
  if (G.miss) G.log.push({ title: it.title, note: it.note });
  sfx('ok');
  say(text, 'ok');
  if (at) pop(at, `+${pts}`);
  busy = true;
  renderTop();
  redraw();
  wait(next, G.miss ? Math.max(ms, 2600) : ms);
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

// 答对以后停一会儿再出下一题，这一会儿里点一下画面就直接往下走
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

// ---------- 第一关 ----------

function answerFold(yes) {
  if (!playing(0) || busy || cur().type !== 'fold') return;
  const it = cur();
  const b = actionsEl.querySelector(`[data-ans="${yes ? 'yes' : 'no'}"]`);
  if (G.reveal && yes !== it.ok) {
    flashEl(b, 'is-bad');
    say('选亮着的那个。', 'bad');
    return;
  }
  if (yes === it.ok) {
    flashEl(b, 'is-ok');
    // 能折成的：当场折给学生看
    if (it.ok) foldUp();
    right(it.note, b, it.ok ? 2600 : 1500);
    return;
  }
  flashEl(b, 'is-bad');
  miss(it.why);
  if (G.reveal) revealFold(it);
}
/** 把台面上的展开图折起来：同时转一个角度、放大一点，看得出折成的是正方体 */
function foldUp() {
  const b = current.board;
  tilt.targetYaw = 0.55;
  tilt.targetPitch = 0.38;
  const from = b.root.position.clone();
  // 折成的正方体围着第一块（不动的那块）长，中心在它上方半格，不在摊平时的中心上。
  // 一边折一边把正方体的中心挪回台面正中：不然它会偏到一边，转头的时候还会甩出去
  const to = new THREE.Vector3(0, -0.5, 0);
  tween(900, (k) => {
    b.set(k);
    b.group.scale.setScalar(b.base * (1 + 0.8 * k));
    b.root.position.lerpVectors(from, to, k);
  });
}
function revealFold(it) {
  for (const x of actionsEl.querySelectorAll('[data-ans]')) {
    x.disabled = (x.dataset.ans === 'yes') !== it.ok;
    x.classList.toggle('is-reveal', (x.dataset.ans === 'yes') === it.ok);
  }
  if (it.ok) {
    foldUp();
    say('看，折起来了。选「能折成正方体」。', 'bad');
  } else {
    for (const i of it.bad) glowNet.add(i);
    say('折不成。选「折不成」。', 'bad');
  }
  redraw();
}
function tapNet(i) {
  if (!playing(0) || busy || cur().type !== 'opp') return;
  const it = cur();
  if (G.reveal && i !== it.ans) {
    bad = { until: performance.now() + 800, i };
    say('点亮着的那个面。', 'bad');
    redraw();
    return;
  }
  if (i === it.ans) {
    glowNet.add(it.mark);
    glowNet.add(it.ans);
    blink = { until: 0, on: true, temporary: false };
    foldUp();
    right(it.note, null, 2600);
    return;
  }
  bad = { until: performance.now() + 800, i };
  miss(it.why);
  if (G.reveal) {
    blink = { until: 0, on: true, temporary: false };
    glowNet.add(it.ans);
  } else if (G.miss === 1) {
    glowNet.add(it.ans);
    blink = { until: performance.now() + 2200, on: true, temporary: true };
  }
  redraw();
}
function pickCard(k) {
  if (!playing(0) || busy || cur().type !== 'pick') return;
  const it = cur();
  const b = actionsEl.querySelector(`[data-pick="${k}"]`);
  if (G.reveal && k !== it.ans) {
    flashEl(b, 'is-bad');
    say('选亮着的那个。', 'bad');
    return;
  }
  if (k === it.ans) {
    flashEl(b, 'is-ok');
    right(it.note, b);
    return;
  }
  flashEl(b, 'is-bad');
  miss(it.why[it.opts[k]]);
  if (G.reveal) revealCards(it.ans);
}
function revealCards(ans) {
  for (const x of actionsEl.querySelectorAll('[data-pick]')) {
    x.disabled = Number(x.dataset.pick) !== ans;
    x.classList.toggle('is-reveal', Number(x.dataset.pick) === ans);
  }
  say('选亮着的那个。', 'bad');
}

// ---------- 第二关 ----------

const fmt = (v) => (Math.abs(v) < 0.026 ? '0' : v.toFixed(2).replace(/0$/, ''));
function renderCutControls() {
  const set = (id, pct, text) => {
    const s = $(`#s-${id}`);
    if (!s) return;
    s.style.setProperty('--pg-slider-start', '0%');
    s.style.setProperty('--pg-slider-end', `${pct}%`);
    $(`#o-${id}`).textContent = text;
  };
  if (document.activeElement !== $('#c-tilt')) $('#c-tilt').value = String(Math.round(knifePose.tilt));
  set('tilt', (knifePose.tilt / 90) * 100, `${Math.round(knifePose.tilt)}°`);
  for (const id of ['up', 'depth']) {
    const el = $(`#c-${id}`);
    if (!el) continue;
    if (document.activeElement !== el) el.value = String(Math.round(knifePose[id] * 20) / 20);
    set(id, ((Math.max(-1.2, Math.min(1.2, knifePose[id])) + 1.2) / 2.4) * 100, fmt(knifePose[id]));
  }
}
function setCutSlider(id, value) {
  if (!playing(1) || busy) return;
  knifePose[id] = id === 'tilt' ? Math.round(value) : Math.abs(value) < 0.026 ? 0 : Math.round(value * 20) / 20;
  applyCut();
  renderCutControls();
}
function applyCut() {
  if (!current || current.type !== 'cut') return;
  const it = current.it;
  // 刀面的倾角：0 度是平的，90 度是立的
  const th = knifePose.tilt * DEG;
  const nR = V(0, Math.cos(th), Math.sin(th));
  const cR = V(0, knifePose.up, knifePose.depth);
  knife.position.copy(cR);
  knife.quaternion.setFromUnitVectors(V(0, 0, 1), nR);
  // 换到几何体自己的坐标里去算
  const nM = nR.clone().applyAxisAngle(Y, -tilt.yaw);
  const dM = nR.dot(cR);
  const { rec } = current.solid;
  const apex = rec.verts.length === 1 ? rec.verts[0].p : null;
  const straightCurved = it.solid === 'cylinder' ? Math.abs(nM.y) < 0.02 : apex ? Math.abs(nM.dot(apex) - dM) < 0.02 : false;
  const info = describeSection(sectionLoops(rec, nM, dM), { n: nM, straightCurved });
  cutName = info.name;
  cutMat.color.copy(C.hi);
  cutMat.emissive.copy(C.hi).multiplyScalar(C.floor);
  setCutMesh(info.pts);
  redraw();
}
function confirmCut() {
  if (!playing(1) || busy) return;
  const it = cur();
  const b = actionsEl.querySelector('[data-act="done"]');
  if (cutName === it.want) {
    right(it.note, b);
    return;
  }
  flashEl(b, 'is-bad');
  if (G.reveal) {
    say(`刀面已经摆好了，切出来是${it.want}。按「切好了」。`, 'bad');
    return;
  }
  miss(cutName ? `现在切出来的是${cutName}，不是${it.want}。再调一调刀面。` : '刀面还没有切到几何体。拖「上下」或「前后」。');
  if (G.reveal) revealCut(it);
}
function revealCut(it) {
  knifePose = { tilt: it.tilt, up: it.up, depth: it.depth };
  applyCut();
  renderCutControls();
  say(`刀面摆好了，切出来是${it.want}。按「切好了」。`, 'bad');
}

// ---------- 第三关 ----------

function tapCell(x, z) {
  if (!playing(2) || busy || cur().type !== 'build') return;
  if (x < 0 || x >= N || z < 0 || z >= N) return;
  const before = stacks[z][x];
  stacks[z][x] = Math.min(N, Math.max(0, before + (removeMode ? -1 : 1)));
  if (stacks[z][x] === before) return;
  rebuildCubes();
  sfx('tick');
  redraw();
}
function setRemove(on) {
  if (!playing(2) || busy) return;
  removeMode = on;
  actionsEl.querySelector('[data-act="remove"]').setAttribute('aria-pressed', String(on));
}
function confirmBuild() {
  if (!playing(2) || busy || cur().type !== 'build') return;
  const it = cur();
  const b = actionsEl.querySelector('[data-act="done"]');
  const mine = viewsOf(stacks);
  const goal = viewsOf(it.stacks);
  const diff = [['主视图', eq(mine.front, goal.front)], ['左视图', eq(mine.left, goal.left)], ['俯视图', eq(stacks, it.stacks)]].filter(([, ok]) => !ok).map(([name]) => name);
  if (!diff.length) {
    right(it.note, b);
    return;
  }
  flashEl(b, 'is-bad');
  if (G.reveal) {
    say('已经照着答案搭好了。按「搭好了」。', 'bad');
    return;
  }
  if (!stacks.flat().some((h) => h)) {
    miss('还没搭。在格子上点一下，放一个小立方块。');
    return;
  }
  miss(`${diff.join('、')}还不对。再调一调。`);
  if (G.reveal) {
    stacks = it.stacks.map((row) => [...row]);
    removeMode = false;
    actionsEl.querySelector('[data-act="remove"]').setAttribute('aria-pressed', 'false');
    rebuildCubes();
    say('照着答案搭好了。按「搭好了」。', 'bad');
    redraw();
  }
}
function pickView(k) {
  if (!playing(2) || busy || cur().type !== 'viewpick') return;
  const it = cur();
  const b = actionsEl.querySelector(`[data-pick="${k}"]`);
  if (G.reveal && k !== it.ans) {
    flashEl(b, 'is-bad');
    say('选亮着的那个。', 'bad');
    return;
  }
  if (k === it.ans) {
    flashEl(b, 'is-ok');
    right(it.note, b);
    return;
  }
  flashEl(b, 'is-bad');
  miss(it.why[k]);
  if (G.reveal) revealCards(it.ans);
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
function layout() {
  stage.resize();
  const r = canvas.getBoundingClientRect(), a = area.getBoundingClientRect();
  home = worldAt(a.left - r.left + a.width / 2, a.top - r.top + a.height / 2);
  // 课页改了 iframe 的大小、提示换了行数，台面都要跟着回到正中；只记下新的中心不挪的话，东西留在旧位置上
  placeBoard();
  if (!tweens.length) applyFit();
  placeShadow();
  redraw();
}
new ResizeObserver(layout).observe(canvas);
new ResizeObserver(layout).observe(area);

/** 台面回到版面正中；搭一搭的格子还要躲开题目的卡片 */
function placeBoard() {
  rig.position.copy(home);
  if (current?.type === 'build' && !targetEl.hidden) fitBesideTarget();
}

/**
 * 搭一搭：格子别压在题目的卡片底下。卡片贴在台面左上角，画面窄的时候它和格子差不多宽。
 * 卡片右边、卡片下面各放得下多大的格子，挑放得大的那一块；格子居中也碰不到卡片（大屏）就不动。
 */
function fitBesideTarget() {
  const r = canvas.getBoundingClientRect(), a = area.getBoundingClientRect(), t = targetEl.getBoundingClientRect();
  const gap = 10;
  const A = [a.left - r.left, a.top - r.top, a.right - r.left, a.bottom - r.top];
  const T = [t.left - r.left, t.top - r.top, t.right - r.left, t.bottom - r.top];
  const box = boardExtent();
  const [w0, h0] = [box.right - box.left, box.bottom - box.top];
  const [cx, cy] = [(A[0] + A[2]) / 2, (A[1] + A[3]) / 2];
  const [l, top] = [cx + box.left, cy + box.top];
  const clear = !(l < T[2] + gap && l + w0 > T[0] - gap && top < T[3] + gap && top + h0 > T[1] - gap);
  let k = 1;
  if (!clear) {
    // 这一块里再缩几成放得下（boardExtent 已经按画面宽窄缩过一道）
    const right = [T[2] + gap, A[1], A[2], A[3]], below = [A[0], T[3] + gap, A[2], A[3]];
    const room = ([x0, y0, x1, y1]) => Math.min(1, (x1 - x0) / w0, (y1 - y0) / h0);
    const [kR, kB] = [room(right), room(below)];
    k = Math.max(kR, kB);
    if (k > 0) {
      // 格子连上面留出来摞方块的地方，整体落在这一块的正中
      const [x0, y0, x1, y1] = kR >= kB ? right : below;
      rig.position.copy(worldAt((x0 + x1) / 2 - ((box.left + box.right) / 2) * k, (y0 + y1) / 2 - ((box.top + box.bottom) / 2) * k));
    } else {
      k = 1;
    }
  }
  current.scale = k;
  applyFit();
}

/** 格子连上面能摞起的三层，此刻在画面上占多大。四个边都是相对格子中心的偏移，单位是 CSS 像素 */
function boardExtent() {
  const keep = unit.scale.x;
  unit.scale.setScalar(fitK());
  rig.rotation.x = tilt.pitch;
  model.rotation.y = tilt.yaw + (current.yaw0 ?? 0);
  rig.updateMatrixWorld(true);
  const px = (v) => {
    const s = v.applyMatrix4(model.matrixWorld).project(camera);
    return [((s.x + 1) / 2) * stage.size.w, ((1 - s.y) / 2) * stage.size.h];
  };
  const c = px(V(0, 0, 0));
  const pts = [];
  for (const x of [-HALF, HALF]) for (const z of [-HALF, HALF]) for (const y of [0, 3 * CS]) pts.push(px(V(x, y, z)));
  unit.scale.setScalar(keep);
  rig.updateMatrixWorld(true);
  const xs = pts.map((p) => p[0] - c[0]), ys = pts.map((p) => p[1] - c[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function castAt(x, y, objects) {
  rig.updateMatrixWorld(true);
  ndc.set((x / stage.size.w) * 2 - 1, 1 - (y / stage.size.h) * 2);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObjects(objects, false)[0];
}
/** 指着展开图上的第几块 */
function hitFace(x, y) {
  if (!current || current.type !== 'net') return -1;
  const hit = castAt(x, y, current.board.faces.map((f) => f.mesh));
  return hit ? current.board.faces.findIndex((f) => f.mesh === hit.object) : -1;
}
/** 指着格子上的哪一格：先看有没有点在小立方块上，没有就落到桌面上 */
function hitCell(x, y) {
  if (!current || current.type !== 'build') return null;
  const hit = castAt(x, y, buildObj.cubes.children);
  if (hit) return hit.object.userData.cell;
  // 没点中方块就落到桌面上。castAt 已经把这一条射线对好了，接着用。
  // 射线要换到模型自己的坐标里再去和桌面相交：台面挪到了画面中间，不在过世界原点的那个平面上，
  // 照那个平面去算会落到别的格子
  model.updateWorldMatrix(true, false);
  const m = raycaster.ray.clone().applyMatrix4(model.matrixWorld.clone().invert()).intersectPlane(new THREE.Plane(V(0, 1, 0), 0), new THREE.Vector3());
  if (!m) return null;
  const x0 = Math.floor((m.x + HALF) / CS);
  const z0 = Math.floor((m.z + HALF) / CS);
  return x0 >= 0 && x0 < N && z0 >= 0 && z0 < N ? [x0, z0] : null;
}
function onUp(e) {
  if (G.screen !== 'play' || busy || tilt.moved > (e.pointerType === 'touch' ? 14 : 6)) return;
  const [x, y] = local(e);
  if (G.round === 0 && cur().type === 'opp') {
    const i = hitFace(x, y);
    if (i >= 0) tapNet(i);
  } else if (G.round === 2 && cur().type === 'build') {
    const c = hitCell(x, y);
    if (c) tapCell(c[0], c[1]);
  }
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
/** 新的一道题：台面上的东西从小到大长出来 */
/** 画布窄（手机竖着）时东西整体缩小，免得出画面 */
const fitK = () => Math.min(1, stage.size.w / stage.size.h);
function enter() {
  const s = (current ? current.scale : 1) * fitK();
  unit.scale.setScalar(s * 0.2);
  tween(430, (k) => unit.scale.setScalar(s * (0.2 + 0.8 * k)), null, backOut);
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
  // 切的时候几何体不转：刀面只会在一个方向上翘，转了就对不上亮答案时摆的位置
  if (G.screen === 'play' && current?.type === 'cut') tilt.targetYaw = tilt.yaw = cur().yaw;
  if (tilt.update(0.18) || more) dirty = true;
  rig.rotation.x = tilt.pitch;
  if (current) model.rotation.y = tilt.yaw + (current.yaw0 ?? 0);
  const now = performance.now();
  if (blink.until) {
    more = true;
    if (now > blink.until) {
      blink = { until: 0, on: true, temporary: false };
      glowNet.clear();
      dirty = true;
    } else {
      const on = Math.floor(now / 170) % 2 === 0;
      if (on !== blink.on) {
        blink.on = on;
        dirty = true;
      }
    }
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
    paint();
    renderer.render(scene, camera);
    dirty = false;
  }
  if (more) request();
}
vis.onChange = () => (vis.visible ? redraw() : null);

function paint() {
  if (!current) return;
  const now = performance.now();
  if (current.type === 'net') {
    const { board, it } = current;
    const showGlow = !blink.temporary || !blink.until || blink.on;
    board.faces.forEach((f, i) => {
      const isBad = bad.until > now && bad.i === i;
      const c = isBad ? C.bad : i === it.mark ? C.hi : glowNet.has(i) && showGlow ? C.hi : C.body;
      tint(f.mesh.material, c);
      f.line.setAll(isBad ? C.bad : c === C.hi ? C.hi : C.edge);
    });
  } else if (current.type === 'solid' || current.type === 'cut') {
    for (const f of current.solid.faceMeshes) tint(f.material, C.body);
  } else if (current.type === 'build') {
    cubeMat.color.copy(C.body);
    cubeMat.emissive.copy(C.body).multiplyScalar(C.floor);
  }
}

// ---------- 文字 ----------

function renderTop() {
  const playingNow = G.screen === 'play' || G.screen === 'break';
  roundsEl.innerHTML = ROUNDS.map((r, i) => {
    const now = playingNow && i === G.round;
    const done = G.screen === 'end' || (playingNow && i < G.round);
    return `<span class="gq-round${now ? ' is-now' : ''}${done ? ' is-done' : ''}">${i + 1}<span class="gq-round-name"> ${r.name}</span></span>`;
  }).join('');
  const items = ROUNDS[G.round].items;
  dotsEl.innerHTML =
    playingNow && items.length
      ? items
          .map((_, i) => {
            const m = G.marks[G.round][i];
            return `<span class="gq-dot${m === 100 ? ' is-full' : m ? ' is-part' : i === G.idx && G.screen === 'play' ? ' is-now' : ''}"></span>`;
          })
          .join('')
      : '';
  scoreEl.innerHTML = `得分 <b>${G.score}</b>`;
}
const slider = (id, name, min, max, step, text) => `<div class="pg-slider" id="s-${id}" style="--pg-slider-start: 0%; --pg-slider-end: 0%"><div class="pg-slider__header"><label for="c-${id}">${name}</label><output id="o-${id}" for="c-${id}">0</output></div><div class="pg-slider__track"><span class="pg-slider__fill" aria-hidden="true"></span><input id="c-${id}" type="range" min="${min}" max="${max}" step="${step}" value="0" aria-label="${text}" /></div></div>`;
function renderActions() {
  const it = cur();
  if (it.type === 'fold') {
    actionsEl.innerHTML = `<div class="gq-choices"><button type="button" class="pg-button pg-button--outline gq-lg" data-ans="yes">能折成正方体</button><button type="button" class="pg-button pg-button--outline gq-lg" data-ans="no">折不成</button></div>`;
  } else if (it.type === 'opp') {
    actionsEl.innerHTML = `<div class="gq-tally-wrap"><p class="gq-tip">在展开图上点一个面。按住空白的地方拖动，可以转动它。</p></div>`;
  } else if (it.type === 'pick') {
    actionsEl.innerHTML = `<div class="gq-cards">${it.opts.map((k, i) => `<button type="button" class="gq-card gq-card--pic" data-pick="${i}" aria-label="${PIC_NAME[k]}">${pic(k)}</button>`).join('')}</div>`;
  } else if (it.type === 'cut') {
    actionsEl.innerHTML = `<div class="gq-cut"><div class="gq-sliders">${slider('tilt', '倾斜', 0, 90, 1, '刀面的倾角，0 度是平的，90 度是立的')}${slider('up', '上下', -1.2, 1.2, 0.05, '刀面上下移动')}${slider('depth', '前后', -1.2, 1.2, 0.05, '刀面前后移动')}</div><button type="button" class="pg-button gq-lg" data-act="done">切好了</button></div>`;
    renderCutControls();
  } else if (it.type === 'build') {
    actionsEl.innerHTML = `<div class="gq-build"><button type="button" class="pg-button pg-button--outline gq-lg gq-toggle" data-act="remove" aria-pressed="false">拆</button><button type="button" class="pg-button pg-button--ghost gq-lg" data-act="clear">清空</button><button type="button" class="pg-button gq-lg" data-act="done">搭好了</button></div>`;
  } else {
    actionsEl.innerHTML = `<div class="gq-cards">${it.opts.map((h, i) => `<button type="button" class="gq-card" data-pick="${i}" aria-label="第 ${['一', '二', '三'][i]}个图形">${gridSvg(sideCells(h), { label: '主视图' })}</button>`).join('')}</div>`;
  }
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
  swap(new THREE.Group());
  current = null;
  knife.visible = false;
  shadow.visible = false;
  targetEl.hidden = true;
  renderTop();
  askEl.textContent = '';
  sayEl.textContent = '';
  promptEl.dataset.tone = '';
  actionsEl.innerHTML = '';
  showModal(`
    <h1>平面图形闯关</h1>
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
  const ans = e.target.closest('[data-ans]');
  if (ans) return answerFold(ans.dataset.ans === 'yes');
  const card = e.target.closest('[data-pick]');
  if (card) return G.round === 0 ? pickCard(Number(card.dataset.pick)) : pickView(Number(card.dataset.pick));
  const act = e.target.closest('[data-act]');
  if (!act) return;
  if (act.dataset.act === 'done') return G.round === 1 ? confirmCut() : confirmBuild();
  if (act.dataset.act === 'remove') return setRemove(!removeMode);
  if (act.dataset.act === 'clear' && playing(2) && !busy) {
    stacks = pad([]);
    removeMode = false;
    actionsEl.querySelector('[data-act="remove"]').setAttribute('aria-pressed', 'false');
    rebuildCubes();
    redraw();
  }
});
actionsEl.addEventListener('input', (e) => {
  const id = e.target.id?.replace(/^c-/, '');
  if (id && ['tilt', 'up', 'depth'].includes(id)) setCutSlider(id, Number(e.target.value));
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
    G, ROUNDS, cur, startGame, go, answerFold, tapNet, pickCard, setCutSlider, confirmCut, tapCell, setRemove, confirmBuild, pickView, showEnd, askRestart, showStart,
    busy: () => busy,
    // 直接跳到某一关的某一题
    jump: (r, i) => {
      flushWait();
      hideModal();
      Object.assign(G, { screen: 'play', round: r, idx: i });
      loadItem();
    },
    cutName: () => cutName,
    applyCut,
    // 量摆位用的
    home: () => home.clone(), rig, model, unit, camera, stage, area, canvas, target: targetEl, worldAt,
    state: () => ({ miss: G.miss, reveal: G.reveal, tone: promptEl.dataset.tone, say: sayEl.textContent, glow: glowNet.size }),
  };
}

function inkRatio() {
  rig.updateMatrixWorld(true);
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
  const planeName = (solid, pose) => {
    // 不走界面，直接按刀面的摆法算截面：和 applyCut 同一套数
    const rec = solidOf(solid).rec;
    const th = pose.tilt * DEG;
    const nR = V(0, Math.cos(th), Math.sin(th));
    const cR = V(0, pose.up, pose.depth);
    const nM = nR.clone().applyAxisAngle(Y, -pose.yaw);
    const apex = rec.verts.length === 1 ? rec.verts[0].p : null;
    const straightCurved = solid === 'cylinder' ? Math.abs(nM.y) < 0.02 : apex ? Math.abs(nM.dot(apex) - nR.dot(cR)) < 0.02 : false;
    return describeSection(sectionLoops(rec, nM, nR.dot(cR)), { n: nM, straightCurved }).name;
  };
  // 真实的指针路径：把台面上的一个点投到画布上，再从那里松开指针，走的是 onUp → hitFace / hitCell
  const screenOf = (local) => {
    // 先把矩阵更新到当前（平时每帧渲染时会更新），再投到画布上
    rig.updateMatrixWorld(true);
    const s = local.clone().applyMatrix4(model.matrixWorld).project(camera);
    return [((s.x + 1) / 2) * stage.size.w, ((1 - s.y) / 2) * stage.size.h];
  };
  const releaseAt = ([sx, sy]) => {
    const r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent('pointerup', { clientX: r.left + sx, clientY: r.top + sy, pointerType: 'mouse', bubbles: true }));
  };

  // 题目本身
  check('四张方格图：两张能折成、两张折不成，和算法说的一致', FOLD_ITEMS.length === 4 && FOLD_ITEMS.filter((f) => f.ok).length === 2 && FOLD_ITEMS.every((f) => netFolds(f.rows) === f.ok), FOLD_ITEMS.map((f) => `${f.rows}:${netFolds(f.rows)}`).join(' '));
  check('折不成的两张都标出了出问题的那几块', FOLD_ITEMS.filter((f) => !f.ok).every((f) => f.bad.length >= 4 && f.bad.every((i) => cellsOf(f.rows)[i])));
  check('找相对的面：答案正好是算法说的那一块，而且只有一块', OPP_ITEMS.every((o) => o.ans >= 0 && o.ans !== o.mark && OPP_OF[netNo(o.rows) - 1][o.ans] === o.mark));
  check('挑展开图：每个题只有一个对的选项', PICK_ITEMS.every((p) => p.ans >= 0 && new Set(p.opts).size === p.opts.length));
  check('切一切：按亮答案的摆法，刀面切出的正是题目要的形状', CUT_ITEMS.every((c) => planeName(c.solid, c) === c.want), CUT_ITEMS.map((c) => `${SOLID_NAME[c.solid]}→${planeName(c.solid, c)}`).join(' '));
  check('切一切：刚上台时（刀面放平）切出的不是答案', CUT_ITEMS.every((c) => planeName(c.solid, { ...c, tilt: 0, up: 0, depth: 0 }) !== c.want), CUT_ITEMS.map((c) => planeName(c.solid, { ...c, tilt: 0, up: 0, depth: 0 })).join(' '));
  check('切一切：刀面的倾角在 0 到 90 度之间，位置在滑杆的范围里', CUT_ITEMS.every((c) => c.tilt >= 0 && c.tilt <= 90 && Math.abs(c.up) <= 1.2 && Math.abs(c.depth) <= 1.2), CUT_ITEMS.map((c) => `${c.tilt.toFixed(1)}° ${c.up.toFixed(2)} ${c.depth.toFixed(2)}`).join(' | '));
  check('搭一搭：挑主视图的两个题，答案和俯视图算出来的一致', VIEW_ITEMS.every((v) => eq(v.opts[v.ans], viewsOf(v.nums).front)) && VIEW_ITEMS.every((v) => v.opts.filter((o) => eq(o, viewsOf(v.nums).front)).length === 1));
  check('八道题里的展开图都搭得出来', [...FOLD_ITEMS, ...OPP_ITEMS].every((f) => netBoard(f.rows).faces.length === 6));
  // 摊平的展开图，中心要在台面正中（原点）。每一块都以第一块为原点，按格子数去减会让整张图偏到一边去
  const offCentre = [...FOLD_ITEMS, ...OPP_ITEMS].map((f) => {
    const b = netBoard(f.rows);
    b.set(0);
    const c = new THREE.Box3().setFromObject(b.group).getCenter(new THREE.Vector3());
    return c.length() > 1e-6 ? `${f.rows} 偏 ${c.toArray().map((v) => v.toFixed(2))}` : '';
  }).filter(Boolean);
  check('每张展开图都摆在台面正中', offCentre.length === 0, offCentre.join(' | '));
  check('四个几何体都搭得出来', Object.keys(SOLID_DEFS).every((id) => solidOf(id).faceMeshes.length > 0));

  // 第一关 折一折
  startGame();
  const ink = inkRatio();
  check('画面不是空的', ink > 0.02, `${(ink * 100).toFixed(1)}%`);
  // 版面挪了（课页改 iframe 的大小、提示换了行数）：台面要跟着回到正中，不能留在旧位置上
  const areaCentre = () => {
    const a = area.getBoundingClientRect(), r = canvas.getBoundingClientRect();
    return [a.left - r.left + a.width / 2, a.top - r.top + a.height / 2];
  };
  const before = areaCentre();
  area.style.left = '120px';
  layout();
  const shifted = screenOf(V(0, 0, 0));
  area.style.left = '';
  layout();
  check('版面挪了，台面跟着回到正中', Math.abs(shifted[0] - before[0] - 120) < 1.5 && Math.abs(shifted[1] - before[1]) < 1.5, `${shifted.map((v) => v.toFixed(1))} 对 ${before.map((v) => v.toFixed(1))}`);
  let minH = buttonHeights();
  answerFold(false);
  check('能折成的说折不成：记一次错，说到它为什么能折成', G.miss === 1 && G.idx === 0 && promptEl.dataset.tone === 'bad' && sayEl.textContent.startsWith('能折成'), sayEl.textContent);
  answerFold(true);
  check('改口说能折成：得 60 分，换下一张', G.score === 60 && G.idx === 1, String(G.score));
  // 折起来的正方体围着不动的那一块长，不挪会偏在一边；折完它的中心要在台面正中
  const b0 = netBoard(FOLD_ITEMS[0].rows);
  b0.group.updateMatrixWorld(true);
  const cubeBox = new THREE.Box3();
  for (const f of b0.faces) cubeBox.union(new THREE.Box3().setFromObject(f.mesh));
  const cc = cubeBox.getCenter(new THREE.Vector3());
  check('折起来的正方体在台面正中', cc.length() < 1e-6, cc.toArray().map((v) => v.toFixed(3)).join(','));
  answerFold(true);
  answerFold(true);
  const yesBtn = actionsEl.querySelector('[data-ans="yes"]');
  check('折不成的错两次：「折不成」亮出来，出问题的块亮着', G.reveal && yesBtn.disabled && actionsEl.querySelector('[data-ans="no"]').classList.contains('is-reveal') && glowNet.size === 4, sayEl.textContent);
  answerFold(true);
  check('亮出答案以后还选「能」：不改分，让它选亮着的', G.score === 60 && G.miss === 2 && sayEl.textContent === '选亮着的那个。', sayEl.textContent);
  answerFold(false);
  check('选「折不成」：得 20 分', G.score === 80 && G.idx === 2, String(G.score));
  answerFold(true);
  answerFold(false);
  check('后面两张一次答对：第一关前四张 280 分', G.score === 280 && G.idx === 4, String(G.score));

  // 指针真的点在涂了色的那一块上，不是直接调 tapNet
  rig.updateMatrixWorld(true);
  const markCentre = new THREE.Box3().setFromObject(current.board.faces[cur().mark].mesh).getCenter(new THREE.Vector3());
  releaseAt(screenOf(model.worldToLocal(markCentre)));
  check('点回涂色的面本身：记一次错，说它们相邻', G.miss === 1 && promptEl.dataset.tone === 'bad' && glowNet.size === 1, sayEl.textContent);
  tapNet(cur().ans);
  check('点对相对的面：得 60 分', G.score === 340 && G.idx === 5, String(G.score));
  tapNet(cur().ans);
  check('第二张一次点对：得 100 分', G.score === 440 && G.idx === 6, String(G.score));

  pickCard(1);
  check('把圆柱的展开图当成圆锥的：记一次错，说到那是圆柱的', G.miss === 1 && sayEl.textContent.includes('圆柱'), sayEl.textContent);
  pickCard(0);
  check('挑对圆锥的展开图：得 60 分', G.score === 500 && G.idx === 7, String(G.score));
  pickCard(1);
  check('挑对三棱柱的展开图：第一关 600 分，出过关心', G.score === 600 && G.screen === 'break', String(G.score));
  go();

  // 第二关 切一切
  minH = Math.min(minH, buttonHeights());
  check('刀面在台上，一开场切出的是别的形状', knife.visible && cutName && cutName !== cur().want, cutName);
  confirmCut();
  check('切得不对就按「切好了」：记一次错，说现在切出的是什么', G.miss === 1 && sayEl.textContent.includes('现在切出来的是'), sayEl.textContent);
  confirmCut();
  check('又不对：刀面摆到答案的位置，截面正是三角形', G.reveal && cutName === '三角形', cutName);
  confirmCut();
  check('亮出答案后按「切好了」：得 20 分', G.score === 620 && G.idx === 1, String(G.score));
  // 六边形：刀面斜着穿过中心
  setCutSlider('tilt', 55);
  check('把刀面斜过来、过中心：切出六边形', cutName === '六边形', cutName);
  confirmCut();
  check('六边形切对：得 100 分', G.score === 720 && G.idx === 2, String(G.score));
  setCutSlider('tilt', 90);
  setCutSlider('depth', 0);
  check('圆柱：刀面立着过轴，切出长方形', cutName === '长方形', cutName);
  confirmCut();
  check('长方形切对：得 100 分', G.score === 820 && G.idx === 3, String(G.score));
  setCutSlider('tilt', 90);
  check('圆锥：刀面立着、经过顶点，切出三角形', cutName === '三角形', cutName);
  confirmCut();
  check('三角形切对：第二关 320 分，出过关心', G.score === 920 && G.screen === 'break', String(G.score));
  go();

  // 第三关 搭一搭
  minH = Math.min(minH, buttonHeights());
  check('题目的三个视图挂在台面左上角', !targetEl.hidden && targetEl.querySelectorAll('figure').length === 3 && targetEl.querySelectorAll('.gq-num text').length === 4);
  check('进了搭一搭，刀面收走', !knife.visible);
  // 格子的四个角在画面上的位置：不压着题目的卡片，整个在画布里，也够大（三种宽度各查一遍）
  const gridBox = () => {
    const keep = unit.scale.x;
    unit.scale.setScalar(current.scale * fitK());
    rig.rotation.x = tilt.pitch;
    model.rotation.y = tilt.yaw + (current.yaw0 ?? 0);
    rig.updateMatrixWorld(true);
    const r = canvas.getBoundingClientRect(), t = targetEl.getBoundingClientRect();
    const pts = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]].map(([x, z]) => {
      const q = V(x, 0, z).applyMatrix4(model.matrixWorld).project(camera);
      return [((q.x + 1) / 2) * stage.size.w, ((1 - q.y) / 2) * stage.size.h];
    });
    unit.scale.setScalar(keep);
    rig.updateMatrixWorld(true);
    const [l, top, right, bottom] = [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))];
    const T = [t.left - r.left, t.top - r.top, t.right - r.left, t.bottom - r.top];
    return { hit: l < T[2] && right > T[0] && top < T[3] && bottom > T[1], inside: l >= 0 && top >= 0 && right <= stage.size.w && bottom <= stage.size.h, w: right - l, detail: `格 ${[l, top, right, bottom].map(Math.round)} 卡 ${T.map(Math.round)} 缩 ${current.scale.toFixed(2)}` };
  };
  const box0 = gridBox();
  check('格子不压着题目的卡片', !box0.hit, box0.detail);
  check('格子整个在画面里，一边不小于 200 像素', box0.inside && box0.w >= 200, box0.detail);
  // 搭成例 2 的几何体（后排 2、1）：左视图碰巧一样，主视图和俯视图左右相反
  // 格子的中心投到画布上，从那个点反查，要查回同一格；转着看的几个角度各查一遍
  const [yaw0, pitch0] = [tilt.yaw, tilt.pitch];
  const off = [];
  for (const [yaw, pitch] of [[yaw0, pitch0], [yaw0 + 2.1, 0.9], [yaw0 - 1.3, 1.3]]) {
    tilt.yaw = tilt.targetYaw = yaw;
    tilt.pitch = tilt.targetPitch = pitch;
    rig.rotation.x = pitch;
    model.rotation.y = yaw + (current.yaw0 ?? 0);
    rig.updateMatrixWorld(true);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const [sx, sy] = screenOf(V((x + 0.5) * CS - HALF, 0, (z + 0.5) * CS - HALF));
      if (sx < 0 || sx > stage.size.w || sy < 0 || sy > stage.size.h) continue;
      const got = hitCell(sx, sy);
      if (!got || got[0] !== x || got[1] !== z) off.push(`${x},${z}→${got ? got.join(',') : '无'}`);
    }
  }
  check('指哪格是哪格：空盘上每个格子的中心都反查回自己，转着看也一样', off.length === 0, off.join(' '));
  tilt.yaw = tilt.targetYaw = yaw0;
  tilt.pitch = tilt.targetPitch = pitch0;
  rig.rotation.x = pitch0;
  model.rotation.y = yaw0 + (current.yaw0 ?? 0);
  rig.updateMatrixWorld(true);
  // 空盘上用指针点同一个格子两下：第一下放得下，第二下摞上去
  const corner = screenOf(V(0.5 * CS - HALF, 0, 0.5 * CS - HALF));
  releaseAt(corner);
  releaseAt(corner);
  check('空盘上用指针点格子：放得下第一块，再点摞到两层', stacks[0][0] === 2 && buildObj.cubes.children.length === 2, JSON.stringify(stacks));
  tapCell(1, 0);
  tapCell(0, 1);
  tapCell(1, 1);
  confirmBuild();
  check('搭成左右相反的几何体：记一次错，说主视图、俯视图还不对', G.miss === 1 && !G.reveal && sayEl.textContent.includes('主视图、俯视图'), sayEl.textContent);
  confirmBuild();
  check('又不对：亮出答案，台子上换成题目里的 5 块', G.miss === 2 && G.reveal && eq(stacks, cur().stacks) && buildObj.cubes.children.length === 5, sayEl.textContent);
  confirmBuild();
  check('亮出答案后按「搭好了」：得 20 分', G.score === 940 && G.idx === 1, String(G.score));
  confirmBuild();
  check('第二题还没搭就按「搭好了」：记一次错，说还没搭', G.miss === 1 && sayEl.textContent.startsWith('还没搭'), sayEl.textContent);
  for (const [x, z] of [[0, 0], [0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]) tapCell(x, z);
  setRemove(true);
  tapCell(2, 0);
  tapCell(2, 0);
  check('打开「拆」：点一下减一层，减到 0 就不再减', stacks[0][2] === 0 && buildObj.cubes.children.length === 6, String(buildObj.cubes.children.length));
  setRemove(false);
  tapCell(2, 0);
  confirmBuild();
  check('第二个搭对：错过的题得 60 分', G.score === 1000 && G.idx === 2, String(G.score));
  pickView(0);
  check('把左视图当成主视图：记一次错，说这是左视图', G.miss === 1 && sayEl.textContent.startsWith('这是左视图'), sayEl.textContent);
  pickView(1);
  check('挑对主视图：得 60 分', G.score === 1060 && G.idx === 3, String(G.score));
  pickView(1);
  check('再挑对一个：第三关 240 分，出成绩单', G.score === 1160 && G.screen === 'end', String(G.score));
  check('成绩单上的总分和每一关的分数', cardEl.textContent.includes('1160') && G.rs.join() === '600,320,240', G.rs.join());
  check('答错过的题都记在成绩单上', G.log.length === 8 && cardEl.querySelectorAll('.gq-log li').length === 8, String(G.log.length));
  check('按钮都不小于 44 像素高', minH >= 44, String(minH));
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22', `${light} / ${cssVar('--isl-paper').trim()}`);
  startGame();
  check('再玩一次：分数清零，回到第一关第一张', G.score === 0 && G.round === 0 && G.idx === 0 && G.screen === 'play');
  return { checks };
});
