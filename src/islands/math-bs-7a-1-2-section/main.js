// 截一截：北师大版七年级上册 1.2「动手」里的小件。用平面截几何体。
// 金色的一片是刀面。三个滑杆移动、倾斜刀面；按住空白的地方拖动，转动几何体。
// 切出来的面是截面，画面上写着平面截到了几个面、截面是什么形状。
// 算法和课文线稿图用的是同一份（_shared/section.js），课文里的图和这里切出来的一样。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';
import { SOLIDS, box, buildSolid } from '../_shared/solids.js';
import { describeSection, sectionLoops } from '../_shared/section.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const Y = V(0, 1, 0);

// 观察台里的正方体为了和别的几何体一样高，压扁过；讲截面要用真正的正方体
const KINDS = [{ id: 'cube', name: '正方体', make: () => box(0.85, 0.85, 0.85) }, ...['cylinder', 'cone', 'sphere'].map((id) => SOLIDS.find((d) => d.id === id))];

// ---------- 舞台 ----------

const wrap = $('#wrap');
const stage = createStage($('#stage'));
const { renderer, scene, camera } = stage;
addLights(scene);
// rig 管俯仰。里面的 model 管几何体的水平转动；刀面挂在 rig 上，跟着俯仰、不跟着转：拖动时像转动被切的豆腐
const rig = new THREE.Group();
scene.add(rig);
const shadow = contactShadow(0.3);
shadow.position.y = -1.5;
rig.add(shadow);
const model = new THREE.Group();
rig.add(model);
const knife = new THREE.Group();
rig.add(knife);
const tilt = new Tilt(wrap, { yaw: 0.62, pitch: 0.42, minPitch: -0.9, maxPitch: 1.2 });

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), floor: 0.68 };
const cutMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
const knifeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
let cutMesh = null, cutLine = null;
// 刀面是比几何体大一圈的方块，几何体怎么转都切得着
knife.add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), knifeMat));
const K = 1.35;
const knifeEdge = makeLine([[-K, -K, K, -K], [K, -K, K, K], [K, K, -K, K], [-K, K, -K, -K]].map(([a, b, c, d]) => [V(a, b, 0), V(c, d, 0)]), 2, stage.size);
knife.add(knifeEdge.obj);

function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  cutMat.color.copy(C.hi);
  cutMat.emissive.copy(C.hi).multiplyScalar(C.floor);
  knifeMat.color.copy(C.hi);
  knifeEdge.setAll(C.hi);
  cutLine?.setAll(C.edge);
  for (const k of built.values()) paintFaces(k);
  dirty = true;
}

// ---------- 几何体 ----------

const built = new Map();
let current = null;

function build(def) {
  const s = buildSolid(def, stage.size);
  // 面做成半透明的，看得到里面的截面；截面是不透明的金色，挡住它后面的面，像真的切开了一样
  for (const f of s.faceMeshes) {
    Object.assign(f.material, { transparent: true, opacity: 0.5, depthWrite: false });
    f.material.needsUpdate = true;
  }
  if (s.points) s.points.obj.visible = false;
  paintFaces(s);
  return s;
}

/** 面色，再垫一层底色：侧面不靠灯也亮得起来（和观察台一样） */
function paintFaces(s) {
  for (const f of s.faceMeshes) {
    f.material.color.copy(C.body);
    f.material.emissive.copy(C.body).multiplyScalar(C.floor);
  }
}

function select(id) {
  const def = KINDS.find((k) => k.id === id) || KINDS[0];
  if (current && current.def === def) return;
  if (current) model.remove(current.model);
  if (!built.has(def)) built.set(def, build(def));
  current = built.get(def);
  model.add(current.model);
  appear = 1;
  for (const b of $('#shapes').children) b.setAttribute('aria-pressed', String(b.dataset.solid === def.id));
  $('#hud').textContent = def.name;
  changed = true;
}

// ---------- 刀面与截面 ----------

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

function setCut(pts) {
  if (cutMesh) model.remove(cutMesh);
  if (cutLine) model.remove(cutLine.obj);
  cutMesh?.geometry.dispose();
  cutLine?.dispose();
  cutMesh = cutLine = null;
  if (!pts || pts.length < 3) return;
  cutMesh = new THREE.Mesh(polygonGeometry(pts), cutMat);
  model.add(cutMesh);
  cutLine = makeLine(pts.map((p, i) => [p, pts[(i + 1) % pts.length]]), 2.5, stage.size);
  cutLine.setAll(C.edge);
  model.add(cutLine.obj);
}

// ---------- 状态 ----------

const state = { solid: 'cube', tilt: 0, up: 0.45, depth: 0, sweep: 0, anim: null };
// 自测和截图摆位用：直接给几何体自己坐标里的平面 n·p = d，不走滑杆
let ovr = null;
let last = { name: '', sides: 0, faces: 0 };
let changed = true;
let dirty = true;
let appear = 0;

function recompute() {
  let nR, cR, nM, dM;
  if (ovr) {
    nM = ovr.n.clone().normalize();
    dM = ovr.d;
    nR = nM.clone().applyAxisAngle(Y, tilt.yaw);
    cR = nR.clone().multiplyScalar(dM);
  } else {
    // 刀面的倾角：0 度是平的，90 度是立的。它过点 (0, 上下, 前后)，再沿自己的法线挪 sweep
    const th = state.tilt * DEG;
    nR = V(0, Math.cos(th), Math.sin(th));
    cR = V(0, state.up, state.depth).addScaledVector(nR, state.sweep);
    // 换到几何体自己的坐标里去算：几何体绕竖直轴转了多少，刀面就反向转多少
    nM = nR.clone().applyAxisAngle(Y, -tilt.yaw);
    dM = nR.dot(cR);
  }
  knife.position.copy(cR);
  knife.quaternion.setFromUnitVectors(V(0, 0, 1), nR);

  const { rec, def } = current;
  // 落在曲面上的线也有是直的时候：刀面平行于圆柱的轴，或者经过圆锥的顶点
  const apex = rec.verts.length === 1 ? rec.verts[0].p : null;
  const straightCurved = def.id === 'cylinder' ? Math.abs(nM.y) < 0.02 : apex ? Math.abs(nM.dot(apex) - dM) < 0.02 : false;
  const info = describeSection(sectionLoops(rec, nM, dM), { n: nM, straightCurved, sphere: def.id === 'sphere' });
  setCut(info.pts);
  last = { name: info.name, sides: info.sides, faces: info.faces };
  paintText();
}

function lineText() {
  if (!last.name) return '刀面还没有碰到几何体。拖「上下」或「前后」，让它切进去。';
  if (last.sides) return current.def.id === 'cube' ? `平面截到了 ${last.faces} 个面，截面是${last.name}，有 ${last.sides} 条边。` : `截面是${last.name}，有 ${last.sides} 条边。`;
  return `截面是${last.name}，边是曲线，数不出几条直边。`;
}
function paintText() {
  const out = last.name ? `截面：${last.name}` : '还没有切到';
  if ($('#out').textContent !== out) $('#out').textContent = out;
  if ($('#line').textContent !== lineText()) $('#line').textContent = lineText();
}

const fmt = (v) => (Math.abs(v) < 0.026 ? '0' : v.toFixed(2).replace(/0$/, ''));
function paintControls() {
  const set = (id, pct, text) => {
    const s = $(`#s-${id}`);
    s.style.setProperty('--pg-slider-start', '0%');
    s.style.setProperty('--pg-slider-end', `${pct}%`);
    $(`#o-${id}`).textContent = text;
  };
  if (document.activeElement !== $('#tilt')) $('#tilt').value = String(state.tilt);
  set('tilt', (state.tilt / 90) * 100, `${state.tilt}°`);
  for (const id of ['up', 'depth']) {
    if (document.activeElement !== $(`#${id}`)) $(`#${id}`).value = String(state[id]);
    set(id, ((state[id] + 1.2) / 2.4) * 100, fmt(state[id]));
  }
}

function setSlider(id, value) {
  state.anim = null;
  state.sweep = 0;
  // 离 0 很近就吸到 0：刀面正好经过中心和顶点，才切得出长方形和三角形
  state[id] = id === 'tilt' ? Math.round(value) : Math.abs(value) < 0.026 ? 0 : Math.round(value * 20) / 20;
  paintControls();
  changed = true;
}

/** 切一刀：刀面从一头扫到另一头，截面长出来、变了形状、又消失 */
function sweep() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  state.anim = { t0: performance.now(), dur: 5200 };
}
function advance(now) {
  if (!state.anim) return;
  const k = Math.min(1, (now - state.anim.t0) / state.anim.dur);
  state.sweep = k >= 1 ? 0 : -2.4 + 4.8 * k;
  if (k >= 1) state.anim = null;
  changed = true;
}

// ---------- 每一帧 ----------

let raf = 0;
const vis = visibility();
// 时间一律取 performance.now()：嵌在课页的 iframe 里时，回调传进来的时间戳和它起点不同
function frame() {
  raf = requestAnimationFrame(frame);
  const moved = tilt.update(0.18);
  advance(performance.now());
  rig.rotation.x = tilt.pitch;
  model.rotation.y = tilt.yaw;
  model.scale.setScalar(1 - 0.12 * appear * appear);
  appear = Math.max(0, appear - 0.07);
  if (moved) {
    if (!ovr) changed = true;
    dirty = true;
  }
  if (appear > 0 || state.anim) dirty = true;
  if (changed) {
    recompute();
    changed = false;
    dirty = true;
  }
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

$('#shapes').innerHTML = KINDS.map((k) => `<button type="button" class="sc-pick" data-solid="${k.id}" aria-pressed="false">${k.name}</button>`).join('');
$('#shapes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-solid]');
  if (b && b.dataset.solid !== state.solid) select(b.dataset.solid);
});
$('#tilt').addEventListener('input', (e) => setSlider('tilt', Number(e.target.value)));
$('#up').addEventListener('input', (e) => setSlider('up', Number(e.target.value)));
$('#depth').addEventListener('input', (e) => setSlider('depth', Number(e.target.value)));
$('.sc-sweep').addEventListener('click', sweep);
$('.sc-reset').addEventListener('click', () => {
  state.anim = null;
  state.sweep = 0;
  Object.assign(state, { tilt: 0, up: 0.45, depth: 0 });
  tilt.reset();
  paintControls();
  changed = true;
});

watchTheme(() => syncColors());
applyTheme(readTheme());
syncColors();
select('cube');
paintControls();
start();

// ?pv=1 是截图验收用的摆位：solid=cube&tilt=54&up=0&depth=0&yaw=45&pitch=0.3
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (q.get('solid')) select(q.get('solid'));
    for (const id of ['tilt', 'up', 'depth']) if (q.get(id)) setSlider(id, Number(q.get(id)));
    if (q.get('yaw')) tilt.targetYaw = tilt.yaw = (Number(q.get('yaw')) * Math.PI) / 180;
    if (q.get('pitch')) tilt.targetPitch = tilt.pitch = Number(q.get('pitch'));
    changed = true;
    window.__dbg = { state, last, select, setSlider, recompute, tilt, current };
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
  // 直接给几何体坐标里的平面，和课文线稿图的预设是同一组数
  const plane = (solid, [a, b, c, d]) => {
    select(solid);
    ovr = { n: V(a, b, c), d };
    changed = false;
    recompute();
    return last;
  };
  const PRESETS = [
    ['cube', [1, 0.6, 0.5, 1.4], '三角形', 3, 3],
    ['cube', [0, 0, 1, 0.3], '正方形', 4, 4],
    ['cube', [0, 0.85, -0.85, 1e-6], '长方形', 4, 4],
    ['cube', [1, 0.6, 0.5, 0.42], '五边形', 5, 5],
    ['cube', [1, 1, 1, 1e-6], '六边形', 6, 6],
    ['cylinder', [0, 1, 0, 0.2], '圆', 0, 1],
    ['cylinder', [0, 0, 1, 1e-4], '长方形', 4, 3],
    ['cylinder', [0, 1, 0.5, 0.1], '椭圆', 0, 1],
    ['cone', [0, 1, 0, -0.2], '圆', 0, 1],
    ['cone', [1, 0, 0, 0], '三角形', 3, 2],
    ['cone', [0, 1, 0.6, 0.3], '椭圆', 0, 1],
    ['sphere', [0, 1, 0, 0.3], '圆', 0, 1],
    ['sphere', [0.6, 0.8, 0, 0.2], '圆', 0, 1],
  ];
  for (const [solid, p, name, sides, faces] of PRESETS) {
    const r = plane(solid, p);
    check(`${KINDS.find((k) => k.id === solid).name} ${p.join(',')}：${name}，截到 ${faces} 个面`, r.name === name && r.sides === sides && r.faces === faces, `${r.name} ${r.sides} 边 ${r.faces} 面`);
  }
  const none = plane('cube', [1, 0, 0, 2]);
  check('刀面在几何体外面对：什么也没切到', none.name === '' && !cutMesh && $('#out').textContent === '还没有切到');
  const mixed = plane('cylinder', [0, 1, 0.5, 0.95]);
  check('斜着切只切到一个底面和侧面：截面带着曲线', mixed.name === '带着曲线的截面', mixed.name);

  // 走滑杆：正方体水平切是正方形；立着沿对角线切是长方形；斜着穿过中心是六边形
  ovr = null;
  const yaw = tilt.yaw;
  tilt.yaw = tilt.targetYaw = 0;
  select('cube');
  Object.assign(state, { tilt: 0, up: 0.45, depth: 0, sweep: 0 });
  changed = false;
  recompute();
  check('滑杆：刀面放平切正方体，截面是正方形', last.name === '正方形' && $('#line').textContent.includes('4 个面'), last.name);
  state.tilt = 45;
  state.up = 0;
  recompute();
  check('滑杆：刀面斜 45 度、过中心，截面是长方形', last.name === '长方形' && last.sides === 4, last.name);
  state.tilt = 90;
  state.depth = 0;
  recompute();
  check('滑杆：刀面立着过中心、平行于一个面，截面是正方形', last.name === '正方形', last.name);
  tilt.yaw = tilt.targetYaw = Math.atan(0.5);
  recompute();
  check('几何体转一个角度再立着切，截面是长方形（过两条相对的棱）', last.name === '长方形', `${last.name}`);
  tilt.yaw = tilt.targetYaw = (45 * Math.PI) / 180;
  recompute();
  check('几何体转到对角线方向再立着切，截面是四边形', last.sides === 4, `${last.name}`);
  select('cone');
  Object.assign(state, { tilt: 90, up: 0, depth: 0 });
  recompute();
  check('滑杆：刀面立着、前后为 0，正好经过圆锥的顶点，截面是三角形', last.name === '三角形', last.name);
  state.depth = 0.3;
  recompute();
  check('刀面偏开顶点一点，截面带着曲线', last.name === '带着曲线的截面', last.name);
  select('cube');
  state.tilt = 54;
  state.up = 0;
  state.depth = 0;
  tilt.yaw = tilt.targetYaw = yaw;
  recompute();
  const ink = inkRatio();
  check('画面不是空的', ink > 0.03, `${(ink * 100).toFixed(1)}%`);
  check('刀面、截面都在场上', knife.children.length === 2 && !!cutMesh && !!cutLine);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  return { checks };
});
