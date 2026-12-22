// 转一转：北师大版七年级上册 1.1「动手」里的小件。面动成体。
// 选一个平面图形（直角三角形还能选绕哪条线），拖滑杆改转过的角度，看这个面扫出什么几何体。
// 转到一半时，金色的那一片是正在转的面，淡的是它出发的位置，竖着的虚线是旋转轴。
import * as THREE from 'three';
import { Tilt, addLights, applyTheme, contactShadow, createStage, cssVar, makeLine, readTheme, selfTest, visibility, watchTheme } from '../_shared/kit.js';

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 平面图形给的是 [x, y]：x 是到轴的距离，轴是 x = 0 那条竖线
const semicircle = () =>
  Array.from({ length: 33 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 32) * Math.PI;
    return [Math.cos(a) * 1.05, Math.sin(a) * 1.05];
  });

const SHAPES = [
  { id: 'rect', name: '长方形', axes: [{ id: 'side', label: '绕一边', profile: [[0, -0.75], [0.9, -0.75], [0.9, 0.75], [0, 0.75]], result: '圆柱', half: '半个圆柱' }] },
  {
    id: 'tri',
    name: '直角三角形',
    axes: [
      { id: 'leg', label: '绕直角边', profile: [[0, -0.8], [1, -0.8], [0, 0.8]], result: '圆锥', half: '半个圆锥' },
      { id: 'hyp', label: '绕斜边', profile: [[0, -0.943], [0.849, 0], [0, 0.943]], result: '两个底面贴在一起的圆锥', half: '上下各半个圆锥，两个半圆的底面贴在一起' },
    ],
  },
  { id: 'half', name: '半圆', axes: [{ id: 'dia', label: '绕直径', profile: semicircle(), result: '球', half: '半个球' }] },
  { id: 'trap', name: '直角梯形', axes: [{ id: 'leg', label: '绕直角边', profile: [[0, -0.7], [1.1, -0.7], [0.55, 0.7], [0, 0.7]], result: '圆台', half: '半个圆台' }] },
];

/** 图形上真正拐弯的角：这些点转起来才会留下圆。半圆上的点是一路弯下去的，不算。 */
function corners(profile) {
  const out = [];
  const n = profile.length;
  for (let i = 0; i < n; i++) {
    const p = profile[i];
    if (p[0] < 0.02) continue; // 在轴上的点转不出圆
    const a = profile[(i - 1 + n) % n], b = profile[(i + 1) % n];
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]];
    const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1);
    // 两个邻点连过来的夹角是内角，直线上是 π；拐了多少要看 π 减去它
    if (Math.PI - Math.acos(Math.min(1, Math.max(-1, cos))) > 0.35) out.push(p);
  }
  return out;
}

// ---------- 舞台 ----------

const wrap = $('#wrap');
const stage = createStage($('#stage'));
const { renderer, scene, camera } = stage;
addLights(scene);
const rig = new THREE.Group();
scene.add(rig);
const model = new THREE.Group();
rig.add(model);
const shadow = contactShadow(0.3);
shadow.position.y = -1.42;
rig.add(shadow);
const tilt = new Tilt(wrap, { yaw: 0.62, pitch: 0.42, minPitch: -1.1, maxPitch: 1.2 });

// LatheGeometry 从 +z 那一面开始、往一边扫。让出发的那个面斜对着自己，转到 270° 时缺口正好朝前
const PHI0 = 0.166;
const rad = (deg) => (deg * Math.PI) / 180;

const C = { body: new THREE.Color(), edge: new THREE.Color(), hi: new THREE.Color(), muted: new THREE.Color(), floor: 0.68 };
const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
const ghostMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
const leadMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
let axisLine = null;

function syncColors() {
  C.body.set(cssVar('--isl-body'));
  C.edge.set(cssVar('--isl-edge'));
  C.hi.set(cssVar('--isl-hi'));
  C.muted.set(cssVar('--isl-muted'));
  C.floor = parseFloat(cssVar('--isl-floor')) || 0.68;
  bodyMat.color.copy(C.body);
  bodyMat.emissive.copy(C.body).multiplyScalar(C.floor);
  ghostMat.color.copy(C.body);
  leadMat.color.copy(C.hi);
  shadow.material.opacity = parseFloat(cssVar('--isl-shadow')) || 0.3;
  if (axisLine) axisLine.setAll(C.muted);
  dirty = true;
}

// ---------- 状态 ----------

const state = { shape: 'rect', axis: 'side', deg: 0, anim: null };
const shape = () => SHAPES.find((s) => s.id === state.shape);
const axis = () => shape().axes.find((a) => a.id === state.axis);
let lathe = null;
let rings = [];
let outlineStart = null, outlineLead = null;
let ghost = null, lead = null;
let dirty = true;

function shapeGeo(profile) {
  return new THREE.ShapeGeometry(new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y))));
}
function loop(profile) {
  return profile.map((p, i) => [V(p[0], p[1], 0), V(profile[(i + 1) % profile.length][0], profile[(i + 1) % profile.length][1], 0)]);
}
/** 从 from 转到 to 的一圈弧，拆成一段一段的线 */
function arc(x, y, from, to) {
  const n = Math.max(6, Math.round(((to - from) / (Math.PI * 2)) * 96));
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    return V(Math.sin(t) * x, y, Math.cos(t) * x);
  });
  return pts.slice(0, -1).map((p, i) => [p, pts[i + 1]]);
}
function dashed(a, b, on, off) {
  const out = [], len = a.distanceTo(b), dir = b.clone().sub(a).normalize();
  for (let t = 0; t < len; t += on + off) out.push([a.clone().addScaledVector(dir, t), a.clone().addScaledVector(dir, Math.min(len, t + on))]);
  return out;
}

function clearWork() {
  for (const o of [lathe, ghost, lead, axisLine?.obj, outlineStart?.obj, outlineLead?.obj, ...rings.map((r) => r.obj)]) if (o) model.remove(o);
  for (const o of [axisLine, outlineStart, outlineLead, ...rings]) o?.dispose();
  for (const o of [lathe, ghost, lead]) o?.geometry.dispose();
  lathe = ghost = lead = axisLine = outlineStart = outlineLead = null;
  rings = [];
}

/** 按当前的角度把场景重搭一遍 */
function rebuild() {
  clearWork();
  const ax = axis(), profile = ax.profile;
  const ys = profile.map((p) => p[1]);
  const theta = rad(state.deg);
  const phiLead = PHI0 + theta;
  const toPlane = (phi) => phi - Math.PI / 2;

  if (theta > 0.002) {
    const segs = Math.max(2, Math.round((state.deg / 360) * 96));
    lathe = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segs, PHI0, theta), bodyMat);
    model.add(lathe);
  }
  for (const c of corners(profile)) {
    const r = makeLine(arc(c[0], c[1], PHI0, phiLead), 2, stage.size);
    r.setAll(C.edge);
    rings.push(r);
    model.add(r.obj);
  }

  // 出发的位置：没转时它就是那个平面图形；转起来以后淡下去
  // 没转时它是不透明的那个平面图形，转起来以后淡成出发位置的影子
  ghost = new THREE.Mesh(shapeGeo(profile), state.deg === 0 ? bodyMat : ghostMat);
  ghost.rotation.y = toPlane(PHI0);
  ghost.visible = state.deg < 360;
  model.add(ghost);
  outlineStart = makeLine(loop(profile), 2, stage.size);
  outlineStart.setAll(state.deg === 0 ? C.edge : C.muted);
  outlineStart.obj.rotation.y = toPlane(PHI0);
  outlineStart.obj.visible = state.deg < 360;
  model.add(outlineStart.obj);

  // 正在转的面
  lead = new THREE.Mesh(shapeGeo(profile), leadMat);
  lead.rotation.y = toPlane(phiLead);
  lead.visible = state.deg > 0 && state.deg < 360;
  model.add(lead);
  outlineLead = makeLine(loop(profile), 2.5, stage.size);
  outlineLead.setAll(C.hi);
  outlineLead.obj.rotation.y = toPlane(phiLead);
  outlineLead.obj.visible = lead.visible;
  model.add(outlineLead.obj);

  axisLine = makeLine(dashed(V(0, Math.min(ys) - 0.2, 0), V(0, Math.max(ys) + 0.2, 0), 0.07, 0.05), 1.5, stage.size);
  axisLine.setAll(C.muted);
  model.add(axisLine.obj);

  shadow.position.y = Math.min(ys) - 0.3;
}

function lineText() {
  const a = axis(), d = state.deg;
  if (d === 0) return `${shape().name}${a.label}，还没有转。拖动滑杆，看它扫出什么。`;
  if (d >= 360) return `转满一周，得到${a.result}。`;
  if (d === 180) return `转到 180°：${a.half}。`;
  return `已经转过 ${d}°，还在转。`;
}

function paintControls() {
  const slider = $('#slider'), input = $('#angle');
  input.value = String(state.deg);
  slider.style.setProperty('--pg-slider-start', '0%');
  slider.style.setProperty('--pg-slider-end', `${state.deg / 3.6}%`);
  $('#out').textContent = `${state.deg}°`;
  $('#hud').textContent = `${shape().name} · ${axis().label}`;
  $('#line').textContent = lineText();
  for (const b of $('#shapes').children) b.setAttribute('aria-pressed', String(b.dataset.shape === state.shape));
  for (const b of $('#axes').children) b.setAttribute('aria-pressed', String(b.dataset.axis === state.axis));
}

function setDeg(deg) {
  state.deg = Math.max(0, Math.min(360, Math.round(deg)));
  rebuild();
  paintControls();
  dirty = true;
}

function select(shapeId, axisId) {
  state.shape = shapeId;
  const ax = shape().axes;
  state.axis = axisId && ax.some((a) => a.id === axisId) ? axisId : ax[0].id;
  state.anim = null;
  appear = 1;
  const axes = $('#axes');
  axes.hidden = shape().axes.length < 2;
  axes.innerHTML = shape().axes.map((a) => `<button type="button" data-axis="${a.id}" aria-pressed="${a.id === state.axis}">${a.label}</button>`).join('');
  setDeg(0);
}

/** 转一周：从现在的角度匀加速转到 360° */
function spin() {
  if (state.deg >= 360) setDeg(0);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setDeg(360);
  state.anim = { from: state.deg, t0: performance.now(), dur: ((360 - state.deg) / 360) * 4200 };
}
const ease = (k) => k * k * (3 - 2 * k);
function advance(now) {
  if (!state.anim) return;
  const k = Math.min(1, (now - state.anim.t0) / state.anim.dur);
  const d = state.anim.from + (360 - state.anim.from) * ease(k);
  if (k >= 1) {
    state.anim = null;
    setDeg(360);
  } else {
    state.deg = Math.round(d);
    rebuild();
    paintControls();
  }
}

// ---------- 每一帧 ----------

let raf = 0;
let appear = 0;
const vis = visibility();
// 时间一律取 performance.now()：嵌在课页的 iframe 里时，回调传进来的时间戳和它起点不同，转一周会先跳到一个错的角度
function frame() {
  raf = requestAnimationFrame(frame);
  const moved = tilt.update(0.18);
  advance(performance.now());
  rig.rotation.x = tilt.pitch;
  model.rotation.y = tilt.yaw;
  model.scale.setScalar(1 - 0.12 * appear * appear);
  appear = Math.max(0, appear - 0.07);
  if (moved || dirty || appear > 0 || state.anim) {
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

$('#shapes').innerHTML = SHAPES.map((s) => `<button type="button" class="sp-pick" data-shape="${s.id}" aria-pressed="false">${s.name}</button>`).join('');
$('#shapes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-shape]');
  if (b && b.dataset.shape !== state.shape) select(b.dataset.shape);
});
$('#axes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-axis]');
  if (b && b.dataset.axis !== state.axis) select(state.shape, b.dataset.axis);
});
$('#angle').addEventListener('input', (e) => {
  state.anim = null;
  setDeg(Number(e.target.value));
});
$('.sp-run').addEventListener('click', spin);
$('.sp-reset').addEventListener('click', () => {
  state.anim = null;
  setDeg(0);
});
new ResizeObserver(() => {
  dirty = true;
}).observe($('#stage'));

watchTheme(() => syncColors());
applyTheme(readTheme());
syncColors();
select('rect');
// ?pv=1 是截图验收用的摆位：shape=tri;axis=hyp;deg=180;yaw=1;pitch=0.2
const q = new URLSearchParams(location.search);
if (q.has('pv')) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (q.get('shape')) select(q.get('shape'), q.get('axis'));
    if (q.get('deg')) setDeg(Number(q.get('deg')));
    if (q.get('yaw')) tilt.targetYaw = tilt.yaw = Number(q.get('yaw'));
    if (q.get('pitch')) tilt.targetPitch = tilt.pitch = Number(q.get('pitch'));
    dirty = true;
    window.__dbg = { corners, setDeg, select, state };
  }));
}
start();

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
  for (const sh of SHAPES) {
    for (const ax of sh.axes) {
      select(sh.id, ax.id);
      setDeg(360);
      lathe.geometry.computeBoundingBox();
      const box = lathe.geometry.boundingBox;
      const maxR = Math.max(...ax.profile.map((p) => p[0]));
      const ys = ax.profile.map((p) => p[1]);
      const height = Math.max(...ys) - Math.min(...ys);
      const sizeOk = Math.abs(box.max.x - maxR) < 0.02 && Math.abs(box.max.z - maxR) < 0.02 && Math.abs(box.max.y - box.min.y - height) < 1e-3;
      check(`${sh.name}${ax.label}转一周：最宽 ${maxR}、最高 ${height.toFixed(2)}，得到${ax.result}`, sizeOk && $('#line').textContent.includes(ax.result));
    }
  }
  check('长方形只有两条边转成圆', corners(SHAPES[0].axes[0].profile).length === 2);
  check('半圆上没有拐角，转出来没有圆棱', corners(semicircle()).length === 0);
  select('tri', 'hyp');
  setDeg(180);
  check('绕斜边转到 180°：两个半圆锥底面贴在一起', $('#line').textContent.includes('半个圆锥') && lead.visible);
  setDeg(0);
  check('没转时只有那个平面图形和轴', !lathe && !lead.visible && ghost.visible && ghost.material === bodyMat);
  setDeg(360);
  check('转满一周以后出发位置的线和面都收起来', !ghost.visible && !outlineStart.obj.visible && !lead.visible);
  setDeg(360);
  const ink = inkRatio();
  check('画面不是空的', ink > 0.03, `${(ink * 100).toFixed(1)}%`);
  spin();
  advance(performance.now() + 10000);
  check('按「转一周」会一直转到 360°', state.deg === 360 && !state.anim);
  setDeg(250);
  advance(performance.now() + 10000);
  check('拖过滑杆以后不会接着自动转', state.deg === 250);
  check('页面不横向溢出', document.documentElement.scrollWidth <= window.innerWidth + 1, `${document.documentElement.scrollWidth} / ${window.innerWidth}`);
  applyTheme('light');
  const light = cssVar('--isl-paper').trim().toLowerCase();
  applyTheme('dark');
  check('深浅两套颜色都在', light === '#fbf7ee' && cssVar('--isl-paper').trim().toLowerCase() === '#170f22');
  return { checks };
});
