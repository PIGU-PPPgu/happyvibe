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
    // 开场视频里的任务卡：做没做完由播放器记（见 initChaptersVideo），不记进课页答对的题里
    if (quiz.classList.contains('co-quiz--task')) {
      quiz.dispatchEvent(new CustomEvent('co:taskanswer', { bubbles: true, detail: { right } }));
      return;
    }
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
    fb.querySelector('.co-quiz-why')!.innerHTML = right ? d.why : `<div class="co-miss">${miss || `<p>正确答案是 ${LETTERS[d.answer]}。</p>`}</div>${quiz.classList.contains('co-quiz--task') ? '' : d.why}`;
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
    fb.querySelector('.co-quiz-why')!.innerHTML = right
      ? d.why
      : quiz.classList.contains('co-quiz--task')
        ? '<div class="co-miss"><p>还不对，再算一算。</p></div>'
        : `<div class="co-miss"><p>一种正确的写法是 ${supText(d.accepts[0].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))}。</p></div>${d.why}`;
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

/* ---------- 开场视频的板块：讲完一块停一下，做完任务才接着看 ---------- */
interface VideoData {
  slug: string;
  total: number;
  /** stop 是这一块停下让学生动手的时刻（下一场开始前一点，画面还定在这一块最后一张图上） */
  chapters: { id: string; title: string; t0: number; stop: number }[];
  tasks: { c: string; type: 'choice' | 'input' | 'tap' }[];
}
interface VideoSpot {
  x: number;
  y: number;
  r: number;
  ok?: boolean;
  say: string;
}
const VKEY = 'hv-video:v1';
type VideoStore = Record<string, { done: string[]; t: number }>;
function readVideos(): VideoStore {
  try {
    return JSON.parse(localStorage.getItem(VKEY) || '{}') as VideoStore;
  } catch {
    return {};
  }
}
const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// 回话里的推理记号 ∵ ∴ 包一层（和构建时 markReasons 一样），样式表里放大加粗
const rsText = (s: string) => escText(s).replace(/[∵∴]/g, (c) => `<span class="co-rs${c === '∴' ? ' co-rs--thr' : ''}">${c}</span>`);

function initChaptersVideo(page: ParentNode) {
  for (const fig of page.querySelectorAll<HTMLElement>('.co-video--chapters')) {
    const video = fig.querySelector<HTMLVideoElement>('video');
    const data: VideoData = JSON.parse(fig.querySelector('.co-video-data')?.textContent || '{}');
    if (!video || !data.chapters?.length) continue;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = [...fig.querySelectorAll<HTMLElement>('.co-vch__item')];
    const slot = fig.querySelector<HTMLElement>('.co-vtask-slot')!;
    const slotTitle = slot.querySelector<HTMLElement>('.co-vtask-title')!;
    const body = slot.querySelector<HTMLElement>('.co-vtask-body')!;
    const go = slot.querySelector<HTMLButtonElement>('.co-vgo')!;
    const park = fig.querySelector<HTMLElement>('.co-vtasks')!;
    const spots = fig.querySelector<HTMLElement>('.co-vspots')!;
    const linearBox = fig.querySelector<HTMLInputElement>('.co-vlinear input')!;
    const stateLine = fig.querySelector<HTMLElement>('.co-vstate')!;
    const resume = fig.querySelector<HTMLButtonElement>('.co-vresume')!;
    const chapters = data.chapters;
    const taskOf = new Map(data.tasks.map((t) => [t.c, t]));
    const quizOf = new Map([...fig.querySelectorAll<HTMLElement>('.co-quiz--task')].map((q) => [q.dataset.ch as string, q]));
    const saved = readVideos()[data.slug];
    const done = new Set((saved?.done ?? []).filter((id) => chapters.some((c) => c.id === id)));
    let linear = false;
    let active = ''; // 现在停在哪个板块的任务上，空串是没停
    let lastSave = 0;

    const save = (t = video.currentTime) => {
      try {
        localStorage.setItem(VKEY, JSON.stringify({ ...readVideos(), [data.slug]: { done: [...done], t } }));
      } catch {
        /* 存不下来就不记进度，不影响看 */
      }
      lastSave = video.currentTime;
    };
    const indexOf = (id: string) => chapters.findIndex((c) => c.id === id);
    // 第一个有任务又没做完的板块：片子只放到它的结尾
    const pending = () => chapters.find((c) => taskOf.has(c.id) && !done.has(c.id)) ?? null;
    const current = () => chapters.find((c) => video.currentTime < c.stop) ?? chapters[chapters.length - 1]; // 看完了停在最后一块上，别回头亮第一块
    const say = (text: string) => (stateLine.textContent = text);
    const idleText = () => (linear ? '整片连播，中途不停。' : '每块讲完会停一下，做完下面的任务再接着看。');

    const paint = () => {
      const pend = pending();
      const cur = active || current().id;
      items.forEach((li) => {
        const id = li.dataset.ch as string;
        const ok = done.has(id);
        const locked = !linear && pend !== null && indexOf(id) > indexOf(pend.id) && !ok;
        li.classList.toggle('is-done', ok);
        li.classList.toggle('is-now', id === cur);
        li.classList.toggle('is-locked', locked);
        li.querySelector('.co-vch__n')!.textContent = ok ? '✓' : String(indexOf(id) + 1);
        const btn = li.querySelector('button')!;
        if (id === cur) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
        if (locked) btn.setAttribute('aria-disabled', 'true');
        else btn.removeAttribute('aria-disabled');
      });
    };

    const hideTask = () => {
      if (!active) return;
      const quiz = quizOf.get(active);
      if (quiz) park.appendChild(quiz); // 收回一边，再停到这块时挪出来，作答过的样子还在
      spots.hidden = true;
      spots.innerHTML = '';
      slot.hidden = true;
      go.hidden = true;
      active = '';
      paint();
    };
    const showTask = (c: VideoData['chapters'][number]) => {
      hideTask();
      active = c.id;
      const quiz = quizOf.get(c.id)!;
      slotTitle.textContent = `第 ${indexOf(c.id) + 1} 块「${c.title}」`;
      body.appendChild(quiz);
      if (quiz.dataset.task === 'tap') {
        const d = JSON.parse(quiz.querySelector('.co-quiz-data')?.textContent || '{}') as { spots: VideoSpot[] };
        d.spots.forEach((s, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'co-vspot';
          b.dataset.spot = String(i);
          b.style.setProperty('--x', `${s.x}%`);
          b.style.setProperty('--y', `${s.y}%`);
          b.style.setProperty('--r', `${s.r}%`);
          b.setAttribute('aria-label', `画面上的第 ${i + 1} 处`);
          spots.appendChild(b);
        });
        spots.hidden = false;
      }
      slot.hidden = false;
      // 把整个播放器挪到吸顶的步骤条下面：答题时看得见图，点一点的热点也不会被盖住；任务卡的题目紧跟在视频下面，选项放不下就往下滚一点
      (fig as HTMLElement).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      say('这一块讲完了，先做下面的任务。');
      paint();
    };
    // 停在关卡上：画面定在这一块的最后一张图，任务卡出来
    const stop = (c: VideoData['chapters'][number]) => {
      video.pause();
      if (Math.abs(video.currentTime - c.stop) > 0.05) video.currentTime = c.stop;
      save(c.stop);
      showTask(c);
    };
    const solved = (c: VideoData['chapters'][number]) => {
      done.add(c.id);
      save();
      go.hidden = false;
      say(`第 ${indexOf(c.id) + 1} 块做完了。`);
      go.focus({ preventScroll: true });
      paint();
    };

    video.addEventListener('play', () => {
      if (linear) return;
      const p = pending();
      // 停在关卡上又按了播放：还是先做任务
      if (p && video.currentTime >= p.stop - 0.05) {
        stop(p);
        return;
      }
      hideTask();
    });
    video.addEventListener('timeupdate', () => {
      if (!linear) {
        const p = pending();
        if (p && video.currentTime >= p.stop - 0.05) stop(p);
      }
      paint(); // 板块条上亮着哪一块跟着播放走
      if (Math.abs(video.currentTime - lastSave) > 5) save();
    });
    video.addEventListener('seeked', () => {
      if (linear) return;
      const p = pending();
      // 往后拖过了头：拉回关卡，照常停下
      if (p && video.currentTime > p.stop + 0.3) {
        stop(p);
        return;
      }
      if (active && (!p || Math.abs(video.currentTime - p.stop) > 0.3)) hideTask();
    });
    video.addEventListener('pause', () => save());
    video.addEventListener('ended', () => {
      done.add(chapters[chapters.length - 1].id);
      save(0);
      hideTask();
      say('看完了。想再看哪一块，点上面它的名字。');
      paint();
    });

    go.addEventListener('click', () => {
      const c = chapters[indexOf(active)];
      hideTask();
      say('');
      video.currentTime = c.stop;
      void video.play().catch(() => {});
    });
    linearBox.addEventListener('change', () => {
      linear = linearBox.checked;
      if (linear) hideTask();
      say(idleText());
      paint();
    });
    resume.addEventListener('click', () => {
      resume.hidden = true;
      hideTask();
      say('');
      video.currentTime = saved.t;
      void video.play().catch(() => {});
    });
    // 板块条：做过的和正在看的能回头看；后面的要先做完前面的任务
    fig.querySelector('.co-vch')!.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('.co-vch__btn');
      const li = btn?.closest<HTMLElement>('.co-vch__item');
      if (!li) return;
      const i = indexOf(li.dataset.ch as string);
      const prev = chapters[i - 1];
      const allowed = linear || !prev || done.has(prev.id);
      if (!allowed) {
        const p = pending()!;
        if (active !== p.id) showTask(p);
        say(`先做完第 ${indexOf(p.id) + 1} 块的任务，才看得了这块。`);
        return;
      }
      hideTask();
      say('');
      video.currentTime = chapters[i].t0;
      void video.play().catch(() => {});
    });
    // 点一点：热点在画面上，任务卡本身只有题干和回话
    spots.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.co-vspot');
      const quiz = active ? quizOf.get(active) : undefined;
      if (!b || !quiz || quiz.classList.contains('is-answered')) return;
      const d = JSON.parse(quiz.querySelector('.co-quiz-data')?.textContent || '{}') as { spots: VideoSpot[] };
      const s = d.spots[Number(b.dataset.spot)];
      const fb = quiz.querySelector<HTMLElement>('.co-quiz-fb')!;
      fb.hidden = false;
      if (s.ok) {
        b.classList.add('is-right');
        b.disabled = true;
        fb.classList.add('is-right');
        fb.classList.remove('is-wrong');
        fb.querySelector('.co-verdict')!.textContent = '点对了';
        // 一块里有几个对的 hotspot（把这几个球都点出来）：全点对才算过关，中间先说还剩几个
        const total = d.spots.filter((x) => x.ok).length;
        const left = total - spots.querySelectorAll('.co-vspot.is-right').length;
        if (left > 0) {
          fb.querySelector('.co-quiz-why')!.innerHTML = `<p>${rsText(s.say)}还有 ${left} 个，接着点。</p>`;
          return;
        }
        spots.querySelectorAll<HTMLButtonElement>('.co-vspot').forEach((x) => (x.disabled = true));
        quiz.classList.add('is-answered', 'is-right');
        fb.querySelector('.co-quiz-why')!.innerHTML = `<p>${rsText(s.say)}</p>${total > 1 ? d.why : ''}`;
        quiz.dispatchEvent(new CustomEvent('co:taskanswer', { bubbles: true, detail: { right: true } }));
      } else {
        b.classList.add('is-wrong');
        b.disabled = true;
        fb.classList.add('is-wrong');
        fb.classList.remove('is-right');
        fb.querySelector('.co-verdict')!.textContent = '这里不对，再点一点';
        fb.querySelector('.co-quiz-why')!.innerHTML = `<div class="co-miss"><p>${rsText(s.say)}</p></div>`;
      }
    });
    fig.addEventListener('co:taskanswer', (e) => {
      const quiz = (e.target as HTMLElement).closest<HTMLElement>('.co-quiz--task');
      if (quiz && (e as CustomEvent<{ right: boolean }>).detail.right && quiz.dataset.ch === active) solved(chapters[indexOf(active)]);
    });
    // 点一点的任务按了重做：热点上点过、点对的记号一并擦掉
    fig.addEventListener('click', (e) => {
      const redo = (e.target as HTMLElement).closest<HTMLElement>('.co-quiz--tap .co-quiz-redo');
      if (!redo) return;
      spots.querySelectorAll<HTMLButtonElement>('.co-vspot').forEach((x) => {
        x.disabled = false;
        x.classList.remove('is-right', 'is-wrong');
      });
    });

    paint();
    if (saved && saved.t > 2 && saved.t < data.total - 1) {
      resume.hidden = false;
      const at = chapters.findIndex((c) => saved.t < c.stop);
      say(`上次看到第 ${at < 0 ? chapters.length : at + 1} 块。`);
    } else if (pending() === null && saved && saved.t <= 2) say('这块片子看过了。想再看哪一块，点它的名字。');
    else say(idleText());
  }
}

// 只在浏览器里执行：课页和册首页各认各的标记
function boot() {
  initCoursePage();
  initChaptersVideo(document);
  initCourseBookPage();
  // 目录在宽屏常驻展开，窄屏叠起来只留标题
  if (window.matchMedia('(max-width: 980px)').matches) {
    document.querySelectorAll<HTMLDetailsElement>('details.co-toc').forEach((d) => (d.open = false));
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
