// 课页里嵌着的动手小件共用的一小套东西里不带三维的部分：主题、高度上报、可见性、自测。
// 只有页面元素的小件引这一个文件就够了，不把 three.js 打进包里；带场景的小件引 kit.js，它把这些原样转出。
// 小件是单文件 HTML（scripts/build_islands.mjs 打包），断网也能用，不发外部请求。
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
// 构建课文时画线稿的模块（src/lib/figs.ts）在服务端跑，没有页面，就不挂
if (typeof document !== 'undefined') new ResizeObserver(postResize).observe(document.body);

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
