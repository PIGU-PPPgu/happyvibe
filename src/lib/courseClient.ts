/**
 * 课页在浏览器里的行为：五步进度、本页目录的高亮、作答、页内切换、小件的主题与高度。
 * 题目和小件的外壳都在构建期生成好了（见 lib/courseRender.ts），这里不改内容，只切换状态。
 * 进度只存在本机 localStorage，键是 hv-course:v1。
 */
import { COURSE_STEPS, type CourseStepId } from '../data/courses';
import { supText } from './sup';

const KEY = 'hv-course:v1';
const LETTERS = 'ABCDEF';

interface LessonState {
  /** 读到的步骤 */
  steps: CourseStepId[];
  /** 答对过的题 */
  right: string[];
}
type Store = Record<string, LessonState>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Store;
  } catch {
    return {};
  }
}

function write(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* 存储不可用时进度不保留，不影响作答 */
  }
}

function normalizeAnswer(s: string) {
  return s
    .normalize('NFKC')
    .replace(/[−–—－]/g, '-')
    .replace(/\s+/g, '')
    .toLowerCase();
}

const STEP_TOTAL = COURSE_STEPS.length;

/** 已读的步数；五步都读到算这一节学完。键是 math/<册>/<章>-<节>。 */
function lessonProgress(store: Store, key: string) {
  return store[key]?.steps.length ?? 0;
}

/** 给带 data-progress 的元素写上「已读步数/总步数」；学完的显示「已完成」。 */
function paintProgress(root: ParentNode) {
  const store = read();
  root.querySelectorAll<HTMLElement>('[data-progress]').forEach((el) => {
    const n = lessonProgress(store, el.dataset.progress as string);
    el.textContent = n >= STEP_TOTAL ? '已完成' : n > 0 ? `${n}/${STEP_TOTAL}` : '';
    el.classList.toggle('is-done', n >= STEP_TOTAL);
  });
}

/** 册首页：按目录顺序找第一节没学完的课，放到「接着学」里。 */
function initCourseBookPage() {
  const root = document.querySelector<HTMLElement>('[data-coursebook]');
  if (!root) return;
  paintProgress(root);
  const store = read();
  const rows = [...root.querySelectorAll<HTMLElement>('[data-lesson]')];
  const pick =
    rows.find((r) => {
      const n = lessonProgress(store, r.dataset.lesson as string);
      return n > 0 && n < STEP_TOTAL;
    }) ?? rows.find((r) => lessonProgress(store, r.dataset.lesson as string) === 0);
  const box = root.querySelector<HTMLElement>('[data-continue]');
  if (!box || !pick) return;
  const label = box.querySelector('span');
  if (label) label.textContent = `接着学 ${pick.dataset.label}`;
  const link = box.querySelector('a');
  if (link) link.href = pick.dataset.href as string;
  box.hidden = false;
}

export function initCoursePage() {
  const page = document.querySelector<HTMLElement>('[data-course]');
  if (!page) return;
  const key = page.dataset.course as string;
  const total = STEP_TOTAL;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sections = [...page.querySelectorAll<HTMLElement>('section.co-step')];
  // 右边的「本页目录」（宽屏才显示）：每条链接和它在正文里的落点
  const outlineLinks = [...page.querySelectorAll<HTMLAnchorElement>('[data-outline-link]')];
  const outlineTargets = outlineLinks
    .map((a) => document.getElementById(a.dataset.outlineLink as string))
    .filter((el): el is HTMLElement => el !== null);
  const bar = page.querySelector<HTMLElement>('[data-stepbar]');
  const items = bar ? [...bar.querySelectorAll<HTMLElement>('.pg-stepper__item')] : [];
  const counter = page.querySelector<HTMLElement>('[data-stepcount]');

  /* ---------- 五步进度 ---------- */
  let visited = new Set<CourseStepId>(read()[key]?.steps ?? []);
  let frame = 0;

  const saveSteps = () => {
    const store = read();
    store[key] = { steps: [...visited], right: store[key]?.right ?? [] };
    write(store);
    paintList();
  };

  const paintList = () => paintProgress(page);

  const paint = () => {
    const line = window.innerHeight * 0.35;
    let cur = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) cur = i;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = sections.length - 1;
    // 本页目录看同一条线：过了线的最后一个落点就是当前这一条；一条都没过线（刚打开、在页顶）就亮第一条，和五步条一样
    let curOutline = 0;
    outlineTargets.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= line) curOutline = i;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) curOutline = outlineTargets.length - 1;
    outlineLinks.forEach((a, i) => a.classList.toggle('is-current', i === curOutline));
    items.forEach((li, i) => {
      const done = visited.has(COURSE_STEPS[i].id);
      li.classList.toggle('is-current', i === cur);
      li.classList.toggle('is-complete', i !== cur && done);
      li.classList.toggle('is-upcoming', i !== cur && !done);
      const marker = li.querySelector('.pg-stepper__marker');
      if (marker) marker.textContent = i !== cur && done ? '✓' : String(i + 1);
      li.querySelector('button')?.setAttribute('aria-current', i === cur ? 'step' : 'false');
    });
    if (counter) counter.textContent = `${cur + 1}/${total}`;
    return cur;
  };

  const track = () => {
    frame = 0;
    const cur = paint();
    const id = COURSE_STEPS[cur].id;
    if (!visited.has(id)) {
      visited.add(id);
      saveSteps();
    }
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(track);
  };
  if (sections.length === total) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    track();
  }

  /** 小件刚打开时先占着一块高度，加载完才报真实的高度，页面会一下子长高几百像素：这时候往后面跳，落点会差一截
   *  （顶上的五步条、右边的本页目录都这样）。跳过去以后盯两秒半，落点挪了就按回原位；用户自己一动手就不盯了 */
  let holdSeq = 0;
  function holdPlace(el: HTMLElement) {
    const seq = ++holdSeq; // 新的一跳开始，上一跳的盯防作废
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const until = performance.now() + 3000;
    const inputs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    const start = window.scrollY;
    let last = start;
    let moved = false;
    let still = 0;
    let cancelled = false;
    const stop = () => {
      cancelled = true;
    };
    inputs.forEach((ev) => window.addEventListener(ev, stop, { capture: true, passive: true }));
    const tick = () => {
      if (cancelled || seq !== holdSeq || performance.now() > until) {
        inputs.forEach((ev) => window.removeEventListener(ev, stop, { capture: true }));
        return;
      }
      const y = window.scrollY;
      if (y !== last) moved = true;
      still = y === last ? still + 1 : 0;
      last = y;
      // 滚动真的动过、又停下来（平滑滚动走完了）才去对齐：别跟动画抢，本来就在落点上的也不用管
      const gap = el.getBoundingClientRect().top - margin;
      if (moved && still >= 8 && Math.abs(gap) > 1) window.scrollBy(0, gap);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const jumpTo = (el: HTMLElement) => {
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    holdPlace(el);
  };

  bar?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('.pg-stepper__item button');
    if (!btn) return;
    const i = items.findIndex((li) => li.contains(btn));
    if (sections[i]) jumpTo(sections[i]);
  });
  // 本页目录照常按锚点跳（地址栏带上 #），再盯住落点
  page.querySelector('.co-outline')?.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-outline-link]');
    const el = a ? document.getElementById(a.dataset.outlineLink as string) : null;
    if (el) holdPlace(el);
  });

  /* ---------- 题目 ---------- */
  type QuizData = { type: 'choice' | 'input' | 'solution'; answer: number; why: string; miss: Record<string, string>; accepts: string[]; solution: string };
  const dataOf = (quiz: HTMLElement): QuizData => JSON.parse(quiz.querySelector('.co-quiz-data')?.textContent || '{}');
  const fbOf = (quiz: HTMLElement) => quiz.querySelector<HTMLElement>('.co-quiz-fb');

  const finish = (quiz: HTMLElement, right: boolean) => {
    const store = read();
    const prev = store[key];
    if (!right) {
      write({ ...store, [key]: { steps: prev?.steps ?? [], right: (prev?.right ?? []).filter((id) => id !== quiz.dataset.quiz) } });
    } else if (!prev?.right.includes(quiz.dataset.quiz as string)) {
      write({ ...store, [key]: { steps: prev?.steps ?? [], right: [...(prev?.right ?? []), quiz.dataset.quiz as string] } });
    }
  };

  const showChoice = (quiz: HTMLElement, chosen: number) => {
    const d = dataOf(quiz);
    const fb = fbOf(quiz);
    if (!fb) return;
    quiz.classList.add('is-answered');
    quiz.querySelectorAll<HTMLButtonElement>('.co-opt').forEach((b, i) => {
      const right = i === d.answer;
      b.setAttribute('aria-disabled', 'true');
      b.tabIndex = -1;
      b.classList.toggle('is-correct', right);
      b.classList.toggle('is-wrong', !right && i === chosen);
      b.classList.toggle('is-dim', !right && i !== chosen);
      if (right) b.querySelector('.co-opt-key')!.textContent = '✓';
      else if (i === chosen) b.querySelector('.co-opt-key')!.textContent = '×';
    });
    const right = chosen === d.answer;
    fb.hidden = false;
    fb.classList.toggle('is-right', right);
    fb.classList.toggle('is-wrong', !right);
    fb.querySelector('.co-verdict')!.textContent = right ? '答对了' : '答错了';
    const miss = d.miss[String(chosen)];
    // 解析是成段的 HTML，诊断不能再包进 <p>（段落里套段落会被浏览器拆开），用 div
    fb.querySelector('.co-quiz-why')!.innerHTML = right ? d.why : `<div class="co-miss">${miss || `<p>正确答案是 ${LETTERS[d.answer]}。</p>`}</div>${d.why}`;
    return right;
  };

  const showInput = (quiz: HTMLElement, value: string) => {
    const d = dataOf(quiz);
    const fb = fbOf(quiz);
    if (!fb) return;
    const right = d.accepts.some((a) => normalizeAnswer(a) === normalizeAnswer(value));
    quiz.classList.toggle('is-right', right);
    quiz.classList.toggle('is-wrong', !right);
    fb.hidden = false;
    fb.querySelector('.co-verdict')!.textContent = right ? '答对了' : '答错了';
    // 答案的写法是课文里写的原样（a^5），提示里按课页的上标记法显示出来
    fb.querySelector('.co-quiz-why')!.innerHTML = right ? d.why : `<div class="co-miss"><p>一种正确的写法是 ${supText(d.accepts[0].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))}。</p></div>${d.why}`;
    return right;
  };

  const reset = (quiz: HTMLElement) => {
    const fb = fbOf(quiz);
    quiz.classList.remove('is-answered', 'is-right', 'is-wrong');
    quiz.querySelectorAll<HTMLButtonElement>('.co-opt').forEach((b, i) => {
      b.removeAttribute('aria-disabled');
      b.tabIndex = 0;
      b.classList.remove('is-correct', 'is-wrong', 'is-dim');
      const key = b.querySelector('.co-opt-key');
      if (key) key.textContent = LETTERS[i];
    });
    const input = quiz.querySelector<HTMLInputElement>('.co-quiz-input');
    if (input) input.value = '';
    if (fb) {
      fb.hidden = true;
      fb.classList.remove('is-right', 'is-wrong');
    }
    quiz.querySelector<HTMLElement>('.co-opt, .co-quiz-input')?.focus({ preventScroll: true });
  };

  page.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;

    const opt = target.closest<HTMLElement>('.co-opt');
    if (opt) {
      const quiz = opt.closest<HTMLElement>('.co-quiz')!;
      if (quiz.classList.contains('is-answered')) return;
      finish(quiz, Boolean(showChoice(quiz, Number(opt.dataset.opt))));
      return;
    }

    if (target.closest('.co-quiz-redo')) {
      reset(target.closest<HTMLElement>('.co-quiz')!);
      return;
    }

    const mark = target.closest<HTMLElement>('.co-selfmark-btn');
    if (mark) {
      const quiz = mark.closest<HTMLElement>('.co-quiz')!;
      quiz.querySelectorAll('.co-selfmark-btn').forEach((b) => b.classList.toggle('is-on', b === mark));
      finish(quiz, mark.dataset.mark === 'right');
      return;
    }

    const toggle = target.closest<HTMLElement>('.co-fold-toggle');
    if (toggle) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      (toggle.closest('.pg-accordion__item')?.querySelector<HTMLElement>('.co-fold-panel') ?? toggle).hidden = !open;
      return;
    }

    const tab = target.closest<HTMLElement>('[data-switch] [data-target]');
    if (tab) {
      const scope = tab.closest<HTMLElement>('[data-switch]')!;
      const name = tab.dataset.target as string;
      const panels = [...scope.querySelectorAll<HTMLElement>('[data-panel]')];
      if (!panels.some((p) => p.dataset.panel === name)) console.error(`页内切换没有对应的面板：${name}`);
      scope.querySelectorAll<HTMLElement>('[data-target]').forEach((b) => b.setAttribute('aria-pressed', String(b === tab)));
      panels.forEach((p) => (p.hidden = p.dataset.panel !== name));
    }
  });

  page.addEventListener('submit', (e) => {
    const form = (e.target as HTMLElement).closest<HTMLFormElement>('.co-quiz-form');
    if (!form) return;
    e.preventDefault();
    const quiz = form.closest<HTMLElement>('.co-quiz')!;
    const input = quiz.querySelector<HTMLInputElement>('.co-quiz-input');
    if (!input || !input.value.trim()) {
      input?.focus();
      return;
    }
    finish(quiz, Boolean(showInput(quiz, input.value)));
  });

    /* 解答题的参考答案先放进折叠面板，展开才看得到 */
    for (const quiz of page.querySelectorAll<HTMLElement>('.co-quiz--solution')) {
      const why = quiz.querySelector<HTMLElement>('.co-fold-panel .co-quiz-why');
      if (why) why.innerHTML = dataOf(quiz).solution;
    }

    /* 进度里记着上次答对的题，回到这一页时把作答的样子恢复出来 */
  for (const id of read()[key]?.right ?? []) {
    const quiz = page.querySelector<HTMLElement>(`.co-quiz[data-quiz="${CSS.escape(id)}"]`);
    if (!quiz) continue;
    const d = dataOf(quiz);
    if (d.type === 'choice') showChoice(quiz, d.answer);
    else if (d.type === 'input') {
      const input = quiz.querySelector<HTMLInputElement>('.co-quiz-input');
      if (input) {
        input.value = d.accepts[0];
        showInput(quiz, d.accepts[0]);
      }
    } else quiz.querySelector<HTMLElement>('.co-selfmark-btn[data-mark="right"]')?.classList.add('is-on');
  }

  /* ---------- 小件：主题和高度 ---------- */
  const frames = [...page.querySelectorAll<HTMLIFrameElement>('.co-island iframe')];
  const postTheme = () => {
    const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    frames.forEach((f) => f.contentWindow?.postMessage({ type: 'hv:theme', theme }, '*'));
  };
  frames.forEach((f) => f.addEventListener('load', postTheme));
  new MutationObserver(postTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('message', (e) => {
    const f = frames.find((x) => x.contentWindow === e.source);
    const d = e.data as { type?: string; height?: number } | null;
    if (!f || !d || d.type !== 'hv:island-resize') return;
    const h = Number(d.height) || 0;
    if (h > 0) f.style.height = `${Math.max(240, Math.min(1100, h))}px`;
  });

  paintList();
}

// 只在浏览器里执行：课页和册首页各认各的标记
function boot() {
  initCoursePage();
  initCourseBookPage();
  // 目录在宽屏常驻展开，窄屏叠起来只留标题
  if (window.matchMedia('(max-width: 980px)').matches) {
    document.querySelectorAll<HTMLDetailsElement>('details.co-toc').forEach((d) => (d.open = false));
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
