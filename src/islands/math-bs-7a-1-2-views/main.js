// 看一看：北师大版七年级上册 1.2「动手」里的小件。用小立方块搭一个几何体，从正面、左面、上面看它。
// 在格子上点一下放一块，再点加高一层；打开「拆」点了减一层。三个方向看到的形状，右边同时画出来。
// 方向和课文线稿图（src/lib/figs.ts 的 cubes）是一个约定：格子的第一行是后排，从左面看后面在左边。
// 按住空白的地方拖动，转着看。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const N = 4;
const TOP = 4;
const HALF = N / 2;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---------- 三个方向看到的形状 ----------
// stacks[z][x]：第 z 行（0 是后排）、第 x 列（0 是左列）上小立方块的个数
const viewsOf = (stacks) => ({
  // 从正面看：每一列的高度是这一列里最高的那一摞
  front: stacks[0].map((_, x) => Math.max(...stacks.map((row) => row[x]))),
  // 从左面看：每一列的高度是每一行里最高的那一摞；后面一行在左边
  left: stacks.map((row) => Math.max(...row)),
});
/** '21,11' → [[2, 1], [1, 1]]，和课文里 stacks=… 、nums=… 的写法一样 */
const parse = (text) => text.split(',').map((r) => [...r].map(Number));
/** 不足 4×4 的补到 4×4，左上角对齐 */
const pad = (rows) => Array.from({ length: N }, (_, z) => Array.from({ length: N }, (_, x) => rows[z]?.[x] ?? 0));
const total = (stacks) => stacks.flat().reduce((a, b) => a + b, 0);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const CELL = 24;
/** 一张 4×4 的方格图。cells 从上到下、从左到右；0 是空格，正数填色，nums 为真时把数写上去 */
function gridSvg(cells, { nums = false, label = '' } = {}) {
  const L = N * CELL;
  let d = '';
  for (let i = 0; i <= N; i++) d += `M${i * CELL} 0V${L}M0 ${i * CELL}H${L}`;
  const fill = [];
  const num = [];
  cells.forEach((row, r) => row.forEach((v, c) => {
    if (!v) return;
    fill.push(`<rect x="${c * CELL + 0.75}" y="${r * CELL + 0.75}" width="${CELL - 1.5}" height="${CELL - 1.5}" rx="3"/>`);
    if (nums) num.push(`<text x="${(c + 0.5) * CELL}" y="${(r + 0.5) * CELL}">${v}</text>`);
  }));
  return `<svg class="vw-svg" viewBox="0 0 ${L} ${L}" role="img" aria-label="${label}"><path class="vw-grid" d="${d}"/><g class="vw-fill">${fill.join('')}</g><g class="vw-num">${num.join('')}</g></svg>`;
}
// 立着看的两个视图：从上往下是第 3 层到第 0 层
const sideCells = (heights) => Array.from({ length: N }, (_, r) => heights.map((h) => (h >= N - r ? 1 : 0)));

function viewsHtml(stacks, nums) {
  const v = viewsOf(stacks);
  return [
    ['主视图', sideCells(v.front), false],
    ['左视图', sideCells(v.left), false],
    ['俯视图', stacks, nums],
  ].map(([name, cells, withNums]) => `<figure class="vw-view"><figcaption>${name}</figcaption>${gridSvg(cells, { nums: withNums, label: name })}</figure>`).join('');
}

// ---------- 舞台 ----------

const wrap = $('#wrap');
const stage = createStage($('#stage'), { distance: 7.2 });
const { renderer, scene, camera } = stage;
addLights(scene);
// rig 管俯仰，model 管水平转动；桌面往下挪一点，搭高了也在画面里
const rig = new THREE.Group();
scene.add(rig);
const model = new THREE.Group();
model.position.y = -0.55;
model.scale.setScalar(0.86);
rig.add(model);
const tilt = new Tilt(wrap, { yaw: 0.5, pitch: 0.5, minPitch: 0.08, maxPitch: 1.35 });

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), floor: 0.68 };
const cubeMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
const boxGeo = new THREE.BoxGeometry(0.94, 0.94, 0.94);
const cubeGroup = new THREE.Group();
model.add(cubeGroup);
// 桌面：4×4 的格子，靠正面的一边是金色的
const tablePairs = [];
for (let i = 0; i <= N; i++) {
  const t = i - HALF;
  tablePairs.push([V(-HALF, 0, t), V(HALF, 0, t)], [V(t, 0, -HALF), V(t, 0, HALF)]);
}
const tableLine = makeLine(tablePairs, 1.5, stage.size, 0.7);
model.add(tableLine.obj);
const frontLine = makeLine([[V(-HALF, 0, HALF + 0.12), V(HALF, 0, HALF + 0.12)]], 4, stage.size);
model.add(frontLine.obj);
const shadow = contactShadow(0.3);
shadow.scale.set(1.7, 1.7, 1);
shadow.position.y = -0.02;
model.add(shadow);
// 点下去会变化的那一块：金色的虚框
const hover = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false }));
hover.visible = false;
model.add(hover);
let edges = null;

// 小立方块的 12 条棱
const CORNERS = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) CORNERS.push([a, b, c]);
const EDGES = [];
CORNERS.forEach((p, i) => CORNERS.forEach((q, j) => { if (j > i && p.filter((v, k) => v !== q[k]).length === 1) EDGES.push([p, q]); }));

function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  cubeMat.color.copy(C.body);
  cubeMat.emissive.copy(C.body).multiplyScalar(C.floor);
  hover.material.color.copy(C.hi);
  tableLine.setAll(C.edge);
  frontLine.setAll(C.hi);
  edges?.setAll(C.edge);
  dirty = true;
}

// ---------- 状态 ----------

// 一开场就是例 2 的几何体：后排 2、1，前排 1、1
let stacks = pad(parse('21,11'));
let mode = 'add';
let nums = false;
let challenge = null;
let dirty = true;
let pop = null;

function buildCubes() {
  cubeGroup.clear();
  const pairs = [];
  stacks.forEach((row, z) => row.forEach((h, x) => {
    for (let k = 0; k < h; k++) {
      const c = V(x - HALF + 0.5, k + 0.5, z - HALF + 0.5);
      const m = new THREE.Mesh(boxGeo, cubeMat);
      m.position.copy(c);
      m.userData.cell = [x, z];
      cubeGroup.add(m);
      for (const [a, b] of EDGES) pairs.push([c.clone().add(V(...a).multiplyScalar(0.47)), c.clone().add(V(...b).multiplyScalar(0.47))]);
    }
  }));
  if (edges) {
    model.remove(edges.obj);
    edges.dispose();
  }
  edges = makeLine(pairs, 2, stage.size);
  edges.setAll(C.edge);
  model.add(edges.obj);
}

/** 这一刻点下去会动的那一块：加的时候是新的一块，拆的时候是最上面那一块 */
function hoverSpot(x, z) {
  const h = stacks[z][x];
  if (mode === 'add') return h < TOP ? [x, h, z] : null;
  return h > 0 ? [x, h - 1, z] : null;
}

const matched = () => !!challenge && same(viewsOf(stacks), viewsOf(challenge.stacks)) && same(stacks, challenge.stacks);

function paintText() {
  const out = $('#out');
  const line = $('#line');
  if (challenge) {
    if (challenge.done) {
      out.textContent = '搭对了';
      line.textContent = '三个方向都对上了。点「换一题」再来一题。';
    } else {
      out.textContent = `${total(stacks)} 个小立方块`;
      line.textContent = '照着下面的三个视图搭。三个方向的形状都对上，才算搭对。';
    }
  } else {
    out.textContent = `${total(stacks)} 个小立方块`;
    line.textContent = nums ? '俯视图里的数字，是这个位置小立方块的个数。' : '金色的一边是正面。';
  }
  out.classList.toggle('is-done', !!challenge?.done);
  $('#hud').textContent = '按住空白的地方拖动，转着看';
}

function render() {
  buildCubes();
  if (challenge && !challenge.done && matched()) challenge.done = true;
  paintViews();
  paintText();
  // 搭到三层以上，桌面往下挪、整体缩小一点，后角的塔尖不出画面
  const extra = Math.max(0, Math.max(...stacks.flat()) - 2);
  model.position.y = -0.55 - 0.45 * extra;
  model.scale.setScalar(0.86 * (1 - 0.08 * extra));
  dirty = true;
}

/** 画面下面那三个视图。考别人的时候先不给自己搭的看，要靠想象；搭对了才亮出来对照 */
function paintViews() {
  const showing = challenge && !challenge.done ? challenge.stacks : stacks;
  $('#views').innerHTML = viewsHtml(showing, nums || !!challenge);
  const title = $('#vtitle');
  title.textContent = challenge
    ? challenge.done
      ? '搭对了。这是你搭的几何体从三个方向看到的样子。'
      : '题目：照着这三个视图搭。俯视图里的数字，是这个位置小立方块的个数。'
    : '从三个方向看到的形状';
  title.classList.toggle('is-done', !!challenge?.done);
}

function tap(x, z) {
  if (x < 0 || x >= N || z < 0 || z >= N) return;
  const before = stacks[z][x];
  stacks[z][x] = Math.min(TOP, Math.max(0, before + (mode === 'remove' ? -1 : 1)));
  if (stacks[z][x] === before) return;
  // 新放上的那一块从小弹到大
  if (mode === 'add') pop = { cell: [x, z], top: stacks[z][x] - 1, t0: performance.now() };
  render();
}

function setMode(next) {
  mode = next;
  $('[data-key="remove"]').setAttribute('aria-pressed', String(mode === 'remove'));
  hover.visible = false;
  dirty = true;
}
function setNums(on) {
  nums = on;
  document.querySelector('[data-key="nums"]').setAttribute('aria-pressed', String(on));
  paintViews();
  paintText();
}

/** 考考我：给一个几何体的三个视图，清空格子让学生照着搭 */
function startChallenge(target) {
  challenge = { stacks: pad(target), done: false };
  stacks = pad([]);
  $('.vw-ask span').textContent = '换一题';
  $('.vw-quit').hidden = false;
  hover.visible = false;
  render();
}
function stopChallenge() {
  challenge = null;
  $('.vw-ask span').textContent = '考考我';
  $('.vw-quit').hidden = true;
  render();
}

/** 随机搭一个连在一起的几何体：从一个格子出发往旁边长，占 4 到 7 格，每格摞 1 到 3 块 */
function randomStacks() {
  const cells = [[1, 1]];
  const want = 4 + Math.floor(Math.random() * 4);
  for (let guard = 0; cells.length < want && guard < 200; guard++) {
    const [x, z] = cells[Math.floor(Math.random() * cells.length)];
    const [dx, dz] = DIRS[Math.floor(Math.random() * 4)];
    const nx = x + dx, nz = z + dz;
    if (nx < 0 || nx >= N || nz < 0 || nz >= N || cells.some(([a, b]) => a === nx && b === nz)) continue;
    cells.push([nx, nz]);
  }
  const rows = pad([]);
  for (const [x, z] of cells) rows[z][x] = 1 + Math.floor(Math.random() * 3);
  return rows;
}

// ---------- 点哪儿 ----------

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
/** 指针指着哪一格：先看有没有点在小立方块上，没有就落到桌面上 */
function cellAt(e) {
  const r = wrap.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(cubeGroup.children, false)[0];
  if (hit) return hit.object.userData.cell;
  // 把射线换到模型自己的坐标里，再和桌面（y = 0）相交。模型整体往下挪过，桌面不在过世界原点的那个平面上，
  // 照那个平面去算，点后排会落到前排，最前排点不着
  model.updateWorldMatrix(true, false);
  const local = ray.ray.clone().applyMatrix4(model.matrixWorld.clone().invert()).intersectPlane(new THREE.Plane(V(0, 1, 0), 0), new THREE.Vector3());
  if (!local) return null;
  const x = Math.floor(local.x + HALF);
  const z = Math.floor(local.z + HALF);
  return x >= 0 && x < N && z >= 0 && z < N ? [x, z] : null;
}
wrap.addEventListener('pointermove', (e) => {
  if (tilt.dragging) return;
  const cell = cellAt(e);
  const spot = cell ? hoverSpot(cell[0], cell[1]) : null;
  hover.visible = !!spot;
  if (spot) hover.position.set(spot[0] - HALF + 0.5, spot[1] + 0.5, spot[2] - HALF + 0.5);
  dirty = true;
});
wrap.addEventListener('pointerleave', () => {
  hover.visible = false;
  dirty = true;
});
wrap.addEventListener('pointerup', (e) => {
  if (tilt.moved > 6) return;
  const cell = cellAt(e);
  if (cell) tap(cell[0], cell[1]);
});

// ---------- 每一帧 ----------

let raf = 0;
const vis = visibility();
// 时间一律取 performance.now()：嵌在课页的 iframe 里时，回调传进来的时间戳和它起点不同
function frame() {
  raf = requestAnimationFrame(frame);
  const moved = tilt.update(0.18);
  rig.rotation.x = tilt.pitch;
  model.rotation.y = tilt.yaw;
  if (pop) {
    // 新放上的那一块 180 毫秒里从小弹到大
    const k = Math.min(1, (performance.now() - pop.t0) / 180);
    const m = cubeGroup.children.find((c) => same(c.userData.cell, pop.cell) && c.position.y - 0.5 === pop.top);
    cubeGroup.children.forEach((c) => c.scale.setScalar(1));
    if (m) m.scale.setScalar(0.5 + 0.5 * (1 - (1 - k) * (1 - k)));
    if (k >= 1) pop = null;
    dirty = true;
  }
  if (moved) dirty = true;
  if (dirty) {
    rig.updateMatrixWorld(true);
    renderer.render(scene, camera);
    dirty = false;
  }
}
function start() {
  if (!raf && vis.visible) raf = requestAnimationFrame(frame);
}
function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
vis.onChange = () => (vis.visible ? start() : stop());

// ---------- 事件 ----------

document.querySelectorAll('.vw-toggle').forEach((b) => b.addEventListener('click', () => (b.dataset.key === 'remove' ? setMode(mode === 'remove' ? 'add' : 'remove') : setNums(!nums))));
$('.vw-clear').addEventListener('click', () => {
  stacks = pad([]);
  render();
});
// 没在考的时候就出一道题；考着的时候这个按钮是「换一题」
$('.vw-ask').addEventListener('click', () => startChallenge(randomStacks()));
$('.vw-quit').addEventListener('click', stopChallenge);

watchTheme(() => syncColors());
applyTheme(readTheme());
syncColors();
render();
start();

// ?pv=1 是截图验收用的摆位：stacks=21,11&nums=1&ask=21,11&yaw=45&pitch=0.6
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (q.get('stacks')) { stacks = pad(parse(q.get('stacks'))); render(); }
    if (q.get('nums')) setNums(true);
    if (q.get('ask')) startChallenge(parse(q.get('ask')));
    if (q.get('yaw')) tilt.targetYaw = tilt.yaw = (Number(q.get('yaw')) * Math.PI) / 180;
    if (q.get('pitch')) tilt.targetPitch = tilt.pitch = Number(q.get('pitch'));
    window.__dbg = { stacks: () => stacks, mode: () => mode, tap, setMode, setNums, startChallenge, stopChallenge, randomStacks, viewsOf, viewsHtml, pad, parse, matched, challenge: () => challenge, tilt };
  }));
}

// ---------- 自测 ----------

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
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const v = (text) => { const r = viewsOf(pad(parse(text))); return `${r.front.join('')} / ${r.left.join('')}`; };
  /** 占着的格子四邻接着走，能不能全部走到 */
  /** 下面那排视图此刻画着什么：填了几个格子，写了哪些数字 */
  const shown = () => ({ fill: document.querySelectorAll('#views .vw-fill rect').length, nums: [...document.querySelectorAll('#views .vw-num text')].map((t) => t.textContent).join('') });
  const connected = (rows) => {
    const on = [];
    rows.forEach((row, z) => row.forEach((h, x) => { if (h) on.push(`${x},${z}`); }));
    const seen = new Set([on[0]]);
    const queue = [on[0]];
    while (queue.length) {
      const [x, z] = queue.shift().split(',').map(Number);
      for (const [dx, dz] of DIRS) {
        const k = `${x + dx},${z + dz}`;
        if (on.includes(k) && !seen.has(k)) { seen.add(k); queue.push(k); }
      }
    }
    return seen.size === on.length;
  };

  // 和课文里的例题、题目是同一组数：主视图取每一列的最大数，左视图取每一行的最大数，后面在左边
  check('例 2 的几何体（后排 2、1，前排 1、1）：主视图左列 2 层、右列 1 层，左视图一样', v('21,11') === '2100 / 2100', v('21,11'));
  check('概念卡的几何体（后排 1、2，前排 1、1）：主视图左低右高，左视图左高右低', v('12,11') === '1200 / 2100', v('12,11'));
  check('t5（三行：2、1 / 1、1 / 1、1）：主视图 2、1，左视图 2、1、1', v('21,11,11') === '2100 / 2110', v('21,11,11'));
  check('两行三列（后排 2、1、1，前排 1、1、1）：主视图 2、1、1，左视图 2、1', v('211,111') === '2110 / 2100', v('211,111'));
  check('q21（一列 2、1、1、1）：主视图只有一列 2 层，左视图从左到右 2、1、1、1', v('2,1,1,1') === '2000 / 2111', v('2,1,1,1'));
  check('q22（后排 1、2、1）：主视图 1、2、1', v('121,111') === '1210 / 2100', v('121,111'));

  // 点格子
  stopChallenge();
  stacks = pad([]);
  render();
  // 真实的指针路径：格子的中心投到画面上，再从那个点反查，要查回同一格。转着看的角度各试一遍
  const misHit = (yaw, pitch) => {
    tilt.yaw = tilt.targetYaw = yaw;
    tilt.pitch = tilt.targetPitch = pitch;
    rig.rotation.x = pitch;
    model.rotation.y = yaw;
    rig.updateMatrixWorld(true);
    const r = wrap.getBoundingClientRect(), bad = [];
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const s = V(x - HALF + 0.5, 0, z - HALF + 0.5).applyMatrix4(model.matrixWorld).project(camera);
      const px = r.left + ((s.x + 1) / 2) * r.width, py = r.top + ((1 - s.y) / 2) * r.height;
      if (px < r.left || px > r.right || py < r.top || py > r.bottom) continue;
      const got = cellAt({ clientX: px, clientY: py });
      if (!got || got[0] !== x || got[1] !== z) bad.push(`${x},${z}→${got ? got.join(',') : '无'}`);
    }
    return bad;
  };
  const mis = [[tilt.yaw, tilt.pitch], [tilt.yaw + 2.1, 0.9], [tilt.yaw - 1.3, 1.3]].flatMap(([a, b]) => misHit(a, b));
  check('指哪格是哪格：空盘上每个格子的中心都反查回自己，转着看也一样', mis.length === 0, mis.join(' '));
  tap(1, 0);
  tap(1, 0);
  tap(2, 1);
  check('点两下摞两层，再点旁边一格放一块：一共 3 块', total(stacks) === 3 && stacks[0][1] === 2 && stacks[1][2] === 1, JSON.stringify(stacks));
  for (let i = 0; i < 6; i++) tap(1, 0);
  check('一格最多摞 4 块', stacks[0][1] === 4, `${stacks[0][1]} 块`);
  setMode('remove');
  for (let i = 0; i < 6; i++) tap(1, 0);
  check('打开「拆」：点一下减一层，减到 0 就不再减', stacks[0][1] === 0 && $('[data-key="remove"]').getAttribute('aria-pressed') === 'true', `${stacks[0][1]} 块`);
  const before = total(stacks);
  tap(9, 9);
  tap(-1, 0);
  check('点格子外面没有事', total(stacks) === before, `${before} → ${total(stacks)}`);
  setMode('add');

  // 三个视图
  stacks = pad(parse('21,11'));
  render();
  const filled = (i) => document.querySelectorAll(`#views .vw-view:nth-child(${i}) .vw-fill rect`).length;
  check('主视图画了 3 个格子，左视图画了 3 个格子，俯视图画了 4 个格子', filled(1) === 3 && filled(2) === 3 && filled(3) === 4, `${filled(1)} ${filled(2)} ${filled(3)}`);
  setNums(true);
  const numsNow = [...document.querySelectorAll('#views .vw-view:nth-child(3) .vw-num text')].map((t) => t.textContent).join('');
  check('打开「写数字」：俯视图里写着 2、1、1、1', numsNow === '2111' && $('[data-key="nums"]').getAttribute('aria-pressed') === 'true', numsNow);
  setNums(false);
  check('关掉「写数字」：数字没有了', !document.querySelector('#views .vw-num text'));

  // 考考我
  startChallenge(parse('21,11'));
  startChallenge(parse('21,11'));
  check('点「考考我」：格子清空，下面换成题目的三个视图，俯视图带着数字', total(stacks) === 0 && eq(shown(), { fill: 10, nums: '2111' }) && $('#vtitle').textContent.startsWith('题目') && $('.vw-ask span').textContent === '换一题' && !$('.vw-quit').hidden, $('#vtitle').textContent);
  check('还没搭：不算对', !challenge.done && $('#out').textContent === '0 个小立方块', $('#out').textContent);
  tap(0, 0);
  tap(0, 0);
  tap(1, 0);
  tap(0, 1);
  check('搭了 4 块还差一块：不算对，自己搭的视图先不给看', !challenge.done && total(stacks) === 4 && eq(shown(), { fill: 10, nums: '2111' }), `${$('#out').textContent} / ${shown().fill} ${shown().nums}`);
  tap(1, 1);
  check('照着搭完：搭对了，亮出自己搭的视图对照', challenge.done && $('#out').textContent === '搭对了' && $('#out').classList.contains('is-done') && eq(shown(), { fill: 10, nums: '2111' }) && $('#vtitle').textContent.startsWith('搭对了'), `${$('#out').textContent} / ${shown().fill} ${shown().nums}`);
  // 主视图、左视图都对，俯视图的数字对不上，也不算对
  startChallenge(parse('21,11'));
  tap(0, 0);
  tap(0, 0);
  tap(1, 0);
  tap(1, 1);
  const mine = viewsOf(stacks), goal = viewsOf(challenge.stacks);
  check('换一种摆法：主视图、左视图和题目一样，俯视图不一样', eq(mine.front, goal.front) && eq(mine.left, goal.left) && !eq(stacks, challenge.stacks), `${mine.front.join('')}/${mine.left.join('')} 对 ${goal.front.join('')}/${goal.left.join('')}`);
  check('这种摆法不算对', !challenge.done && !matched(), $('#out').textContent);
  const randoms = Array.from({ length: 40 }, () => randomStacks());
  check('随机出的题目占 4 到 7 格，每格 1 到 3 块', randoms.every((r) => { const n = r.flat().filter((x) => x > 0).length; return n >= 4 && n <= 7 && r.flat().every((x) => x >= 0 && x <= 3); }), randoms.map((r) => r.flat().filter((x) => x > 0).length).join(' '));
  check('随机出的题目都连在一起', randoms.every(connected));
  stopChallenge();
  check('点「不考了」：回到自己搭的', challenge === null && $('.vw-quit').hidden && $('.vw-ask span').textContent === '考考我' && $('#vtitle').textContent === '从三个方向看到的形状', $('#vtitle').textContent);

  stacks = pad(parse('21,11'));
  render();
  const ink = inkRatio();
  check('画面不是空的', ink > 0.03, `${(ink * 100).toFixed(1)}%`);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  return { checks };
});
