// 课页里嵌着的动手小件共用的一小套东西：舞台、拖动旋转、主题、高度上报、自测。
// 小件是单文件 HTML（scripts/build_islands.mjs 打包），断网也能用，不发外部请求。
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

const search = () => new URLSearchParams(location.search);

/** 主题初值：先看地址里的 ?theme=，再看本机存的站内主题，都没有就是深色 */
export function readTheme() {
  const q = search().get('theme');
  if (q === 'light' || q === 'dark') return q;
  try {
    const t = localStorage.getItem('hv-theme');
    if (t === 'light' || t === 'dark') return t;
  } catch {
    /* 读不到就按深色 */
  }
  return 'dark';
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

/** 课页切换深浅色时发来消息，这里跟着换 */
export function watchTheme(onChange) {
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.type !== 'hv:theme') return;
    if (d.theme !== 'light' && d.theme !== 'dark') return;
    applyTheme(d.theme);
    onChange(d.theme);
  });
}

/** 读小件自己在 style.css 里定义的变量（--isl-*） */
export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

let lastHeight = 0;
/** 把自己的高度报给课页，课页据此定 iframe 的高度 */
export function postResize() {
  const h = Math.ceil(document.documentElement.getBoundingClientRect().height);
  if (h === lastHeight || window.parent === window) return;
  lastHeight = h;
  window.parent.postMessage({ type: 'hv:island-resize', height: h }, '*');
}
// 右边面板里的字变了、窄屏换行数变了，整页高度跟着变，也要报。
// 构建课文时画线稿的模块（src/lib/figs.ts）也会引到 solids.js，那时没有页面，就不挂
if (typeof document !== 'undefined') new ResizeObserver(postResize).observe(document.body);

/**
 * 按住拖动：水平方向转圈，竖直方向俯仰，松手后带一点惯性。
 * moved 是这一回按下以后指针挪了多少像素，用来区分「拖动」和「点一下」。
 */
export class Tilt {
  constructor(el, { yaw = 0.6, pitch = 0.42, minPitch = -0.25, maxPitch = 1.25, onDrag } = {}) {
    this.yaw = this.targetYaw = yaw;
    this.pitch = this.targetPitch = pitch;
    this.minPitch = minPitch;
    this.maxPitch = maxPitch;
    this.onDrag = onDrag;
    this.moved = 0;
    this.dragging = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.dragging = true;
      this.moved = 0;
      this.x = e.clientX;
      this.y = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-grabbing');
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.x;
      const dy = e.clientY - this.y;
      this.moved += Math.abs(dx) + Math.abs(dy);
      this.x = e.clientX;
      this.y = e.clientY;
      this.targetYaw += dx * 0.011;
      this.targetPitch = Math.min(this.maxPitch, Math.max(this.minPitch, this.targetPitch + dy * 0.008));
      this.onDrag?.();
    });
    const end = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      el.classList.remove('is-grabbing');
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    // 拖动的时候不要选中文字、不要滚动页面
    el.style.touchAction = 'none';
  }
  /** 每帧向目标靠拢；返回这一帧有没有变化 */
  update(k = 0.2) {
    const ny = this.yaw + (this.targetYaw - this.yaw) * k;
    const np = this.pitch + (this.targetPitch - this.pitch) * k;
    const changed = Math.abs(ny - this.yaw) > 1e-4 || Math.abs(np - this.pitch) > 1e-4;
    this.yaw = ny;
    this.pitch = np;
    return changed;
  }
  reset() {
    this.targetYaw = 0.6;
    this.targetPitch = 0.42;
  }
}

const lineMats = [];

/**
 * 粗线：宽度按屏幕像素算，不随远近变粗变细。pairs 是每一段的两端点。
 * set(i, 颜色) 改第 i 段，setAll 整条改。画布大小变了由 createStage 统一同步。
 */
export function makeLine(pairs, width, size, opacity = 1) {
  const pos = [], col = [];
  for (const [a, b] of pairs) {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    col.push(1, 1, 1, 1, 1, 1);
  }
  const geo = new LineSegmentsGeometry();
  geo.setPositions(pos);
  geo.setColors(col);
  const mat = new LineMaterial({ color: 0xffffff, linewidth: width, vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  mat.resolution.set(size.w, size.h);
  lineMats.push(mat);
  const buf = geo.attributes.instanceColorStart.data;
  return {
    obj: new LineSegments2(geo, mat),
    count: pairs.length,
    set(i, c) {
      buf.array.set([c.r, c.g, c.b], i * 6);
      buf.array.set([c.r, c.g, c.b], i * 6 + 3);
      buf.needsUpdate = true;
    },
    setAll(c) {
      for (let i = 0; i < pairs.length; i++) this.set(i, c);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      const k = lineMats.indexOf(mat);
      if (k >= 0) lineMats.splice(k, 1);
    },
  };
}

/** 画布、相机、渲染器。画布透明，底色和小点阵由页面样式画。 */
export function createStage(canvas, { fov = 30, distance = 7 } = {}) {
  const keep = search().has('selftest') || search().has('pv');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: keep });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 60);
  camera.position.set(0, 0, distance);
  const size = { w: 1, h: 1 };
  const resize = () => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    size.w = w;
    size.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (const m of lineMats) m.resolution.set(w, h);
    postResize();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  return { renderer, scene, camera, size, resize };
}

/** 小件滚出屏幕就停画，回来再画。onChange 在可见性变化时被调用。 */
export function visibility() {
  const state = { visible: true, onChange: null };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === state.visible) return;
    state.visible = e.isIntersecting;
    state.onChange?.();
  }).observe(document.documentElement);
  return state;
}

/**
 * 又亮又匀的布光：环境光大、方向光小，各个面只差一两成明暗，像书上的插图，不出死黑。
 * 灯不够亮时面色发灰，所以面材质自己再垫一层底色（见各小件的 paint）。
 */
export function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a90, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(2.5, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.25);
  fill.position.set(-5, 1.5, 3);
  scene.add(fill);
}

/** 几何体脚下的接触暗斑：一张径向渐变的贴图铺在平面上 */
export function contactShadow(opacity = 0.32) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.85)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 3),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * ?selftest=1 时的自测报告：页面里收集到报错就记下，一秒半以后执行 run，
 * 把结果写成 __HV__{…}__HV__ 放进文档，scripts/test_islands.mjs 读它。
 */
export function selfTest(run) {
  if (!search().has('selftest')) return;
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message || e)));
  window.addEventListener('unhandledrejection', (e) => errors.push(String((e.reason && e.reason.message) || e.reason)));
  setTimeout(() => {
    let report;
    try {
      report = run();
    } catch (e) {
      report = { checks: [{ name: '自测执行', pass: false, detail: String((e && e.message) || e) }] };
    }
    report.errors = errors;
    const s = document.createElement('script');
    s.type = 'application/json';
    s.id = 'hv-selftest';
    s.textContent = '__HV__' + JSON.stringify(report) + '__HV__';
    document.body.append(s);
    document.documentElement.dataset.selftest = 'done';
  }, 1500);
}
