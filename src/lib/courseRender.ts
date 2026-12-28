/**
 * 课页正文的渲染：把 Markdown 渲染出来的 HTML 字符串再加工一遍。
 *
 * 课的正文是 src/content/courses/<册>/<章>-<节>.md。写法只用 Markdown 自带的东西，加三种约定：
 *  1 二级标题就是五步，顺序固定（见 data/courses.ts 的 COURSE_STEPS）。第一个二级标题之前是开篇。
 *  2 提示块用引用写法：第一行是 [!类型] 加可选的标题，类型有 概念、注意、易错、小结、例。
 *    > [!概念] 棱柱
 *    > 上下两个底面形状、大小相同。
 *  3 选择题、填空题、解答题写在语言标成 quiz 的代码块里；动手小件写成语言标成 island 的代码块。
 *    块的内容是「键: 值」一行一项，续行缩进。字段见 parseQuiz。
 *  4 开场视频写成语言标成 video 的代码块，第一项是 src/videos/ 下的目录名（渲染方法见 scripts/lesson_video.py）。
 *  5 线稿图写成语言标成 fig 的代码块，内容是图意，构建时由 lib/figs.ts 画出来；
 *    选择题的选项也能带图，写 figA: <图意>。
 *  6 上标写成 x^2、a^{m+n}（记法见 lib/sup.ts），正文和题目都认；单独成段的 $$ … $$ 是一行公式。
 * 加工后得到的是纯 HTML：题目、小件的外壳都在构建期生成，浏览器里的脚本只负责作答和进度。
 */
import { existsSync, readFileSync } from 'node:fs';
import { COURSE_STEPS, type CourseStepId } from '../data/courses';
import { withBase } from './urls';
import { figHtml } from './figs';
import { supHtml, supText, formulaHtml } from './sup';

export type QuizType = 'choice' | 'input' | 'solution';

export interface Quiz {
  /** 一节课里唯一；进度按它记 */
  id: string;
  type: QuizType;
  /** 题干 */
  q: string;
  /** 选项，选择题才有 */
  opts: string[];
  /** 选项上的线稿图，和 opts 一一对应，没有图的是空串 */
  figs: string[];
  /** 正确选项的序号，选择题才有 */
  answer: number;
  /** 解析 */
  why: string;
  /** 选了某个干扰项错在哪，键是选项序号 */
  miss: Record<number, string>;
  /** 填空题算对的写法 */
  accepts: string[];
  /** 解答题的参考答案 */
  answerText: string;
}

const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 行内只认三种标记：**加粗**、`代码`、上标记法 x^2、a^{m+n}（代码里不认）。其余按字面输出。 */
export function inline(s: string): string {
  return esc(s)
    .split(/(`[^`]+`)/)
    .map((part) => (part.startsWith('`') ? `<code>${part.slice(1, -1)}</code>` : supText(part).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')))
    .join('');
}

/** 解析、参考答案这类成段的文字：空行分段；连续的「- 」是项目列表，连续的「1. 」是编号列表。 */
export function prose(src: string = ''): string {
  const out: string[] = [];
  for (const para of src.split(/\n\s*\n/)) {
    const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    let i = 0;
    while (i < lines.length) {
      const bullet = /^[-*] /.test(lines[i]);
      const numbered = /^\d+\. /.test(lines[i]);
      if (!bullet && !numbered) {
        const plain: string[] = [];
        while (i < lines.length && !/^[-*] /.test(lines[i]) && !/^\d+\. /.test(lines[i])) plain.push(lines[i++]);
        out.push(`<p>${plain.map(inline).join('<br>')}</p>`);
        continue;
      }
      const items: string[] = [];
      const re = bullet ? /^[-*] / : /^\d+\. /;
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ''));
      out.push(bullet ? `<ul>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>` : `<ol>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ol>`);
    }
  }
  return out.join('');
}

/**
 * 推理的两个记号「∵」「∴」各包一层 .co-rs，样式表里把它们放大、加粗、染成紫色（正文的字体把这两个符号画得很小，大屏上看不清）。
 * 只改正文的文字：标签里面、script、code、pre 里的不动。
 */
export function markReasons(html: string): string {
  let inside = '';
  return html
    .split(/(<[^>]*>)/g)
    .map((part) => {
      if (part.startsWith('<')) {
        const m = part.match(/^<\/?(script|code|pre|style|textarea)\b/i);
        if (m) inside = part[1] === '/' ? '' : m[1].toLowerCase();
        return part;
      }
      return inside ? part : part.replace(/[∵∴]/g, (c) => `<span class="co-rs${c === '∴' ? ' co-rs--thr' : ''}">${c}</span>`);
    })
    .join('');
}

/**
 * 「键: 值」一行一项。值可以跨行：下一行以空格或制表符开头就是续行，接到上一项后面，中间换行。
 * 值里可以分段：空行之后只要还是缩进的，就还接在上一项后面（解析、参考答案常常不止一段）。
 * 题目用到的键：q、A 到 F、answer、why、missA 到 missF、type（input 填空、solution 解答、不写是选择）、
 * accepts（填空题算对的写法，逗号分隔）、solution（解答题的解析）、figA 到 figF（选项上的线稿图，值是 fig 的图意）。
 */
export function parseFields(src: string): { [key: string]: string } {
  const out: { [key: string]: string } = {};
  let last = '';
  let gap = false; // 上一行是不是空行：是的话，下一段和上一段之间留一个空行
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    if (!raw.trim()) {
      gap = true;
      continue;
    }
    if (/^\s/.test(raw) && last) {
      out[last] += `${gap ? '\n' : ''}\n${raw.trim()}`;
      gap = false;
      continue;
    }
    gap = false;
    const m = raw.match(/^([A-Za-z]+)\s*:\s*(.*)$/);
    if (!m) throw new Error(`题目里有一行读不懂：「${raw}」。每一行都要写成「键: 值」，续行要缩进。`);
    out[m[1]] = m[2];
    last = m[1];
  }
  return out;
}

const LETTERS = 'ABCDEF';

export function parseQuiz(id: string, src: string): Quiz {
  const f = parseFields(src);
  if (!f.q) throw new Error(`题目 ${id} 缺题干（q）`);
  const type = (f.type as QuizType) || 'choice';
  if (!['choice', 'input', 'solution'].includes(type)) throw new Error(`题目 ${id} 的 type 只能是 input 或 solution`);
  const noFigs: string[] = [];
  if (type === 'choice') {
    const opts = [...LETTERS].map((L) => f[L]).filter((v) => v != null);
    const figs = [...LETTERS].slice(0, opts.length).map((L) => f[`fig${L}`] ?? '');
    const answer = LETTERS.indexOf((f.answer || '').trim().toUpperCase());
    if (opts.length < 2) throw new Error(`题目 ${id} 的选项不足两个`);
    if (answer < 0 || answer >= opts.length) throw new Error(`题目 ${id} 的 answer 要是 A 到 ${LETTERS[opts.length - 1]} 中的一个`);
    const miss: Record<number, string> = {};
    for (const [k, v] of Object.entries(f)) {
      if (/^miss[A-F]$/.test(k)) miss[LETTERS.indexOf(k.slice(4))] = v;
    }
    if (!f.why) throw new Error(`题目 ${id} 缺解析（why）`);
    if (figs.some(Boolean) && !figs.every((v, i) => v || opts[i].trim())) throw new Error(`题目 ${id} 带图的选项里，没有图的那一项要写文字`);
    return { id, type, q: f.q, opts, figs, answer, why: f.why, miss, accepts: [], answerText: '' };
  }
  if (type === 'input') {
    if (!f.why) throw new Error(`填空题 ${id} 缺解析（why）`);
    const accepts = (f.accepts || '').split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    if (accepts.length === 0) throw new Error(`填空题 ${id} 缺 accepts（算对的写法）`);
    return { id, type, q: f.q, opts: [], figs: noFigs, answer: -1, why: f.why, miss: {}, accepts, answerText: '' };
  }
  if (!f.solution) throw new Error(`解答题 ${id} 缺 solution（参考答案与解析）`);
  return { id, type, q: f.q, opts: [], figs: noFigs, answer: -1, why: f.why, miss: {}, accepts: [], answerText: f.solution };
}

/** 选项按钮。带图的选项图在上、字在下；没有字的，按钮的名字只报「选项 A」。 */
function optBtn(i: number, text: string, fig = '') {
  const key = `<span class="co-opt-key" aria-hidden="true">${LETTERS[i]}</span>`;
  if (fig) {
    return `<button type="button" class="co-opt has-fig" data-opt="${i}"${text.trim() ? '' : ` aria-label="选项 ${LETTERS[i]}"`}>${key}<span class="co-opt-fig">${figHtml(fig)}</span><span class="co-opt-text">${inline(text)}</span></button>`;
  }
  return `<button type="button" class="co-opt" data-opt="${i}">${key}<span class="co-opt-text">${inline(text)}</span></button>`;
}

const redoBtn = '<button type="button" class="pg-button pg-button--ghost co-quiz-redo"><span>重做</span></button>';

/** 一道题的 HTML。作答后的状态由浏览器里的脚本切换，这里只出未作答的样子。 */
export function quizHtml(z: Quiz): string {
  // script 元素里的内容不转义实体，所以 JSON 原样放，只把 < 换成转义写法，免得解析文字里出现 </script> 把标签截断
  const data = JSON.stringify({ type: z.type, answer: z.answer, why: markReasons(prose(z.why)), miss: Object.fromEntries(Object.entries(z.miss).map(([k, v]) => [k, markReasons(prose(v))])), accepts: z.accepts, solution: markReasons(prose(z.answerText)) }).replace(/</g, '\\u003c');
  const head = `<p class="co-quiz-q">${inline(z.q)}</p>`;
  if (z.type === 'choice') {
    return `<div class="co-quiz" data-quiz="${esc(z.id)}">${head}<div class="co-opts${z.figs.some(Boolean) ? ' has-figs' : ''}" role="group" aria-label="选项">${z.opts.map((t, i) => optBtn(i, t, z.figs[i])).join('')}</div><div class="co-quiz-fb" hidden><p class="co-verdict" aria-live="polite"></p><div class="co-quiz-why"></div>${redoBtn}</div><script type="application/json" class="co-quiz-data">${data}</script></div>`;
  }
  if (z.type === 'input') {
    return `<div class="co-quiz co-quiz--input" data-quiz="${esc(z.id)}">${head}<form class="co-quiz-form"><label class="pg-input co-quiz-field"><span class="co-sr-only">填写答案</span><input class="co-quiz-input" type="text" autocomplete="off" spellcheck="false" /></label><button type="submit" class="pg-button pg-button--primary co-quiz-submit"><span>判定</span></button></form><div class="co-quiz-fb" hidden><p class="co-verdict" aria-live="polite"></p><div class="co-quiz-why"></div>${redoBtn}</div><script type="application/json" class="co-quiz-data">${data}</script></div>`;
  }
  return `<div class="co-quiz co-quiz--solution" data-quiz="${esc(z.id)}">${head}<div class="pg-accordion co-solution"><section class="pg-accordion__item"><h3 class="co-fold-h"><button type="button" class="co-fold-toggle" aria-expanded="false">看答案与解析<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></h3><div class="pg-accordion__panel co-fold-panel" hidden><div class="co-quiz-why"></div><div class="co-selfmark" role="group" aria-label="对照答案后，给自己判一下"><button type="button" class="pg-button pg-button--outline co-selfmark-btn" data-mark="right"><span>做对了</span></button><button type="button" class="pg-button pg-button--outline co-selfmark-btn" data-mark="wrong"><span>还没做对</span></button></div></div></section></div><script type="application/json" class="co-quiz-data">${data}</script></div>`;
}

/** 动手小件的外壳：一个沙箱 iframe，加一个全屏打开的链接。 */
export function islandHtml(file: string, title: string): string {
  const url = withBase(`/islands/${file}.html`);
  return `<figure class="co-island" data-island="${esc(file)}"><iframe title="${esc(title)}" src="${url}" loading="lazy" allow="fullscreen"></iframe><figcaption><span>${esc(title)}</span><a href="${url}" target="_blank" rel="noopener">全屏打开</a></figcaption></figure>`;
}

/** 秒数写成「3 分 14 秒」 */
function clock(sec: number): string {
  const s = Math.round(sec);
  return s < 60 ? `${s} 秒` : `${Math.floor(s / 60)} 分 ${s % 60} 秒`;
}

/** 开场视频分镜里的板块：片子切成几块，每块讲一个知识点，块末停一下让学生动手（tasks）。 */
export interface VideoChapter {
  id: string;
  title: string;
  /** 这一块从哪几场组成，按先后 */
  scenes: string[];
}
/** 点一点的热点：在画面上的位置和半径都按画面宽高的百分比 */
export interface VideoSpot {
  x: number;
  y: number;
  r: number;
  /** 对的就是它；一块里只有一个 */
  ok?: boolean;
  /** 点了它以后说的话 */
  say: string;
}
export interface VideoTask {
  /** 挂在哪个板块末尾 */
  c: string;
  /** 选一选、填一个数、在画面上点一点 */
  type: 'choice' | 'input' | 'tap';
  q: string;
  opts?: string[];
  answer?: number;
  miss?: Record<string, string>;
  why: string;
  accepts?: string[];
  /** 填空题输入框右边的单位，像 ° */
  unit?: string;
  spots?: VideoSpot[];
}
type VideoScript = { scenes: { id: string; lines: { text: string }[] }[]; chapters?: VideoChapter[]; tasks?: VideoTask[] };
type VideoTiming = { total: number; scenes?: Record<string, { t0: number; t1: number }> };

/** 分镜里的板块和任务写得不对就在构建时报出来，别等片子上了线才发现停错了地方。 */
function checkChapters(name: string, sc: VideoScript): void {
  const where = `开场视频 ${name}`;
  const ids = sc.scenes.map((s) => s.id);
  const flat = (sc.chapters ?? []).flatMap((c) => c.scenes);
  if (flat.join() !== ids.join()) throw new Error(`${where} 的 chapters 要按先后把每一场都分进板块里（现在是 ${flat.join(', ')}，分镜是 ${ids.join(', ')}）`);
  if (new Set((sc.chapters ?? []).map((c) => c.id)).size !== sc.chapters!.length) throw new Error(`${where} 的板块 id 重复`);
  sc.chapters!.forEach((c, i) => {
    if (!c.id || !c.title.trim()) throw new Error(`${where} 第 ${i + 1} 块要有 id 和标题`);
    const t = (sc.tasks ?? []).filter((x) => x.c === c.id);
    if (t.length > 1) throw new Error(`${where} 的板块「${c.title}」挂了 ${t.length} 个任务，一块只能有一个`);
    if (!t.length && i < sc.chapters!.length - 1) throw new Error(`${where} 的板块「${c.title}」没有任务：只有最后一块可以不停`);
  });
  for (const t of sc.tasks ?? []) {
    const c = sc.chapters!.find((x) => x.id === t.c);
    if (!c) throw new Error(`${where} 的任务挂在没出现的板块「${t.c}」上`);
    const at = `${where} 板块「${c.title}」的任务`;
    if (!t.q?.trim()) throw new Error(`${at} 缺题干（q）`);
    if (t.type === 'choice') {
      if (!t.opts || t.opts.length < 2) throw new Error(`${at} 选项不足两个`);
      if (!(t.answer! >= 0 && t.answer! < t.opts.length)) throw new Error(`${at} 的 answer 超出选项范围`);
      if (!t.why?.trim()) throw new Error(`${at} 缺解析（why）`);
    } else if (t.type === 'input') {
      if (!t.accepts?.length) throw new Error(`${at} 缺 accepts（算对的写法）`);
      if (!t.why?.trim()) throw new Error(`${at} 缺解析（why）`);
    } else if (t.type === 'tap') {
      const spots = t.spots ?? [];
      if (spots.length < 2) throw new Error(`${at} 至少要两个热点`);
      if (spots.filter((s) => s.ok).length !== 1) throw new Error(`${at} 要正好有一个热点是 ok`);
      spots.forEach((s, i) => {
        if (!(s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 80)) throw new Error(`${at} 第 ${i + 1} 个热点要在画面里（y 最多到 80，下面是播放条）`);
        if (!(s.r > 0 && s.r <= 20)) throw new Error(`${at} 第 ${i + 1} 个热点的半径不对`);
        if (!s.say?.trim()) throw new Error(`${at} 第 ${i + 1} 个热点缺点了以后说的话（say）`);
      });
    } else throw new Error(`${at} 的 type 只能是 choice、input 或 tap`);
  }
}

const taskFb = (data: string) => `<div class="co-quiz-fb" hidden><p class="co-verdict" aria-live="polite"></p><div class="co-quiz-why"></div><button type="button" class="pg-button pg-button--ghost co-quiz-redo"><span>重做</span></button><script type="application/json" class="co-quiz-data">${data}</script></div>`;

/** 板块末尾的任务卡，和课页里的题目同一副样子（作答也走同一段脚本），只是答错时先不亮整段解析。 */
function taskHtml(name: string, t: VideoTask): string {
  const id = `v-${name}-${t.c}`;
  const data = JSON.stringify({ type: t.type, answer: t.answer ?? -1, why: markReasons(prose(t.why ?? '')), miss: Object.fromEntries(Object.entries(t.miss ?? {}).map(([k, v]) => [k, markReasons(prose(v))])), accepts: t.accepts ?? [], spots: t.spots ?? [] }).replace(/</g, '\\u003c');
  const head = `<p class="co-quiz-q">${inline(t.q)}</p>`;
  const open = `data-quiz="${esc(id)}" data-ch="${esc(t.c)}" data-task="${t.type}"`;
  if (t.type === 'choice') return `<div class="co-quiz co-quiz--task" ${open}>${head}<div class="co-opts" role="group" aria-label="选项">${t.opts!.map((x, i) => optBtn(i, x)).join('')}</div>${taskFb(data)}</div>`;
  if (t.type === 'input')
    return `<div class="co-quiz co-quiz--task co-quiz--input" ${open}>${head}<form class="co-quiz-form"><div class="co-vfield"><label class="pg-input co-quiz-field"><span class="co-sr-only">填写答案，只填数</span><input class="co-quiz-input" type="text" inputmode="${t.unit === '°' ? 'numeric' : 'text'}" autocomplete="off" spellcheck="false" />${t.unit ? `<span class="co-vunit" aria-hidden="true">${esc(t.unit)}</span>` : ''}</label></div><button type="submit" class="pg-button pg-button--primary co-quiz-submit"><span>判定</span></button></form>${taskFb(data)}</div>`;
  return `<div class="co-quiz co-quiz--task co-quiz--tap" ${open}>${head}<p class="co-vtap-hint">在画面里点一点</p>${taskFb(data)}</div>`;
}

/** 带板块的开场视频：视频、板块条、任务卡（先都收在一边，讲完一块再挪出来）、连播开关。 */
function chaptersHtml(name: string, title: string, sc: VideoScript, timing: VideoTiming, src: string): string {
  checkChapters(name, sc);
  const starts = timing.scenes;
  if (!starts) throw new Error(`开场视频 ${name} 的 timing.json 里没有每一场的起止时刻（scenes），先跑 npm run video -- tts ${name}`);
  const chapters = sc.chapters!.map((c) => ({ ...c, t0: starts[c.scenes[0]].t0, t1: starts[c.scenes[c.scenes.length - 1]].t1 }));
  const tasks = new Map((sc.tasks ?? []).map((t) => [t.c, t]));
  const stateIcon = (i: number) => `<span class="co-vch__n" aria-hidden="true">${i + 1}</span>`;
  const strip = chapters
    .map((c, i) => `<li class="co-vch__item" data-ch="${esc(c.id)}"><button type="button" class="co-vch__btn"${i === 0 ? ' aria-current="step"' : ' aria-disabled="true"'}>${stateIcon(i)}<span class="co-vch__t">${esc(c.title)}</span></button></li>`)
    .join('');
  // 讲解词里把每块末尾的任务也列出来，读文字的人知道片子会在哪儿停
  const transcript: string[] = [];
  sc.scenes.forEach((s) => {
    s.lines.forEach((l) => transcript.push(`<li>${inline(l.text)}</li>`));
    const t = tasks.get(chapters.find((c) => c.scenes[c.scenes.length - 1] === s.id)?.id ?? '');
    if (t) transcript.push(`<li class="co-video-script__task">轮到你了：${inline(t.q)}</li>`);
  });
  // 每块停在下一场开始前 0.35 秒：镜头从下一场前 0.2 秒起就往下一页挪，停得再晚画面已经在动了
  const STOP_BEFORE = 0.35;
  const data = JSON.stringify({ slug: name, total: timing.total, chapters: chapters.map((c, i) => ({ id: c.id, title: c.title, t0: c.t0, stop: i < chapters.length - 1 ? c.t1 - STOP_BEFORE : timing.total })), tasks: [...tasks.values()].map((t) => ({ c: t.c, type: t.type })) }).replace(/</g, '\\u003c');
  return `<figure class="co-video co-video--chapters" data-video="${esc(name)}"><div class="co-vplayer"><video controls playsinline preload="metadata" poster="${withBase(`/videos/${name}.jpg`)}" aria-label="${esc(title)}"><source src="${src}" type="video/mp4" />你的浏览器放不了这个视频，可以<a href="${src}" download>下载</a>以后看。</video><div class="co-vspots" hidden></div></div><ol class="co-vch" aria-label="板块">${strip}</ol><div class="co-vtask-slot" tabindex="-1" hidden><p class="co-vtask-head"><span class="co-vtask-kicker">轮到你了</span><span class="co-vtask-title"></span></p><div class="co-vtask-body"></div><div class="co-vtask-actions"><button type="button" class="pg-button pg-button--primary co-vgo" hidden><span>继续看</span></button></div></div><div class="co-vctl"><label class="co-vlinear"><input type="checkbox" /><span>整片连播</span></label><p class="co-vstate" aria-live="polite"></p><button type="button" class="pg-button pg-button--ghost co-vresume" hidden><span>接着上次看</span></button></div><figcaption><span>${esc(title)} · ${clock(timing.total)}</span><a href="${src}" download>下载视频</a></figcaption><div class="co-vtasks" hidden>${[...tasks.values()].map((t) => taskHtml(name, t)).join('')}</div><details class="co-video-script"><summary>讲解词</summary><ol>${transcript.join('')}</ol></details><script type="application/json" class="co-video-data">${data}</script></figure>`;
}

/**
 * 开场视频的外壳，和小件同一副样子。视频不进仓库，放在 public/videos/（渲染见 scripts/lesson_video.py）；
 * 讲解词从分镜里抄一份放在视频下面（默认收起），搜得到，听不了的人也能读。
 * 分镜里写了 chapters 的，出来的是带板块的播放器：讲完一块停一下，做完任务才接着看。
 * 视频文件不在时构建报错；镜像站那样只拿源码去构建的地方设 COURSE_VIDEO_MISSING=skip，这一块就不出。
 */
export function videoHtml(file: string, title: string): string {
  const mp4 = `public/videos/${file}.mp4`;
  const poster = `public/videos/${file}.jpg`;
  if (!existsSync(mp4) || !existsSync(poster)) {
    const how = `python3 scripts/lesson_video.py render ${file}`;
    if (process.env.COURSE_VIDEO_MISSING === 'skip') return `<!-- 缺 public/videos/${file}.mp4，出片：${how} -->`;
    throw new Error(`开场视频 public/videos/${file}.mp4（或封面 .jpg）不存在，先跑 ${how}`);
  }
  const script = JSON.parse(readFileSync(`src/videos/${file}/video.json`, 'utf8')) as VideoScript;
  const timing = JSON.parse(readFileSync(`src/videos/${file}/timing.json`, 'utf8')) as VideoTiming;
  const src = withBase(`/videos/${file}.mp4`);
  const lines = script.scenes.flatMap((s) => s.lines.map((l) => l.text));
  if (script.chapters?.length) return chaptersHtml(file, title, script, timing, src);
  return `<figure class="co-video"><video controls playsinline preload="metadata" poster="${withBase(`/videos/${file}.jpg`)}" aria-label="${esc(title)}"><source src="${src}" type="video/mp4" />你的浏览器放不了这个视频，可以<a href="${src}" download>下载</a>以后看。</video><figcaption><span>${esc(title)} · ${clock(timing.total)}</span><a href="${src}" download>下载视频</a></figcaption><details class="co-video-script"><summary>讲解词</summary><ol>${lines.map((t) => `<li>${inline(t)}</li>`).join('')}</ol></details></figure>`;
}

/** 与 Pigou UI 卡片（src/components/pigou/Card.astro）同一套标记，这里是字符串版。 */
function card(variant: 'default' | 'soft' | 'outlined' | 'accent', head: string, body: string) {
  // head 已经是 <h3>…</h3> 时不再包一层：浏览器会把 <h3><h3> 拆成两个标题，前面多出一个空的
  const heading = /^\s*<h3[\s>]/.test(head) ? head : `<h3>${head}</h3>`;
  return `<article class="pg-card pg-card--${variant} co-block" data-interactive="false"><header class="pg-card__header"><div class="pg-card__heading">${heading}</div></header><div class="pg-card__body">${body}</div></article>`;
}

const BLOCK_KINDS: Record<string, { variant: 'default' | 'soft' | 'outlined' | 'accent'; tone: 'purple' | 'neutral' | 'gold' }> = {
  概念: { variant: 'soft', tone: 'purple' },
  注意: { variant: 'outlined', tone: 'neutral' },
  易错: { variant: 'default', tone: 'neutral' },
  小结: { variant: 'accent', tone: 'gold' },
  例: { variant: 'outlined', tone: 'purple' },
  推理: { variant: 'outlined', tone: 'purple' },
};

/** 引用块的第一行是 [!类型] 时转成提示块；其余引用块原样保留。 */
export function convertBlocks(html: string): string {
  return wrapTables(html.replace(/<blockquote>\s*<p>\[!(概念|注意|易错|小结|例|推理)\]([^<]*)<\/p>([\s\S]*?)<\/blockquote>/g, (all, kind: string, rawTitle: string, body: string) => {
    const conf = BLOCK_KINDS[kind];
    let title = rawTitle.trim();
    let label = kind;
    if (kind === '例') {
      const m = title.match(/^(例\s*\d+)\s*[　 ]*(.*)$/);
      if (m) {
        label = m[1].replace(/\s+/g, ' ');
        title = m[2];
      }
    }
    if (/<blockquote/.test(body)) throw new Error(`「${label} ${title}」这个提示块里又套了引用块，现在的写法读不了。`);
    const badge = `<span class="pg-badge pg-badge--${conf.tone}"><i aria-hidden="true"></i>${label}</span>`;
    const head = `<h3>${badge}${title ? `<span class="co-block-title">${inline(title)}</span>` : ''}</h3>`;
    return card(conf.variant, head, body.trim());
  }));
}

/** 表格外面包一层可横向滚动的容器：窄屏放不下时在层里滚动，不把正文撑宽。 */
export function wrapTables(html: string): string {
  return html.replace(/<table(?:\s[^>]*)?>[\s\S]*?<\/table>/g, (t) => `<div class="co-table-wrap" tabindex="0" role="region" aria-label="表格，放不下时可以左右滚动">${t}</div>`);
}

// astro.config.mjs 的 remarkCourseFences 把语言和附加信息写进了属性，这里只认这一种
const FENCE = /<pre class="co-fence" data-lang="(quiz|island|video|fig)" data-meta="([^"]*)"><code>([\s\S]*?)<\/code><\/pre>/g;

/** 把 quiz、island、video、fig 代码块换成题目的 HTML、小件的外壳、开场视频和线稿图。返回加工后的 HTML 和这一节课的题目清单。 */
export function convertFences(html: string): { html: string; quizzes: Quiz[] } {
  const quizzes: Quiz[] = [];
  const seen = new Set<string>();
  const out = html.replace(FENCE, (all, lang: string, meta: string, raw: string) => {
    if (lang === 'fig') return figHtml(decode(meta), decode(raw));
    const [id, ...rest] = decode(meta).trim().split(/\s+/);
    if (lang === 'video') {
      if (!id) throw new Error('video 代码块的第一项要写视频的名字（src/videos/ 下的目录名）');
      return videoHtml(id, rest.join(' ') || id);
    }
    if (lang === 'island') {
      if (!id) throw new Error('island 代码块的第一项要写小件的文件名');
      if (!existsSync(`public/islands/${id}.html`)) throw new Error(`小件 public/islands/${id}.html 不存在，先跑 npm run build:islands`);
      return islandHtml(id, rest.join(' ') || id);
    }
    if (!id) throw new Error('quiz 代码块的第一项要写题目编号');
    if (seen.has(id)) throw new Error(`题目编号重复：${id}`);
    seen.add(id);
    const z = parseQuiz(id, decode(raw));
    quizzes.push(z);
    return quizHtml(z);
  });
  return { html: out, quizzes };
}

export interface CourseHtml {
  /** 第一个二级标题之前的内容 */
  intro: string;
  /** 五步，各一段 HTML */
  steps: { id: CourseStepId; title: string; html: string }[];
  quizzes: Quiz[];
  islands: string[];
  /** 正文末尾可再写一个二级标题「教学设计」，给老师看；没有就是空串 */
  design: string;
}

export const DESIGN_HEADING = '教学设计';
export const STEP_SECTION_ID = (id: CourseStepId) => `step-${id}`;

export function renderCourse(rawHtml: string): CourseHtml {
  // 正文里先认上标记法和公式段；题目、小件的代码块这时还是源码，里面的上标等解析成题目时再认；最后把推理的记号 ∵ ∴ 包一层
  const { html: converted, quizzes } = convertFences(convertBlocks(formulaHtml(supHtml(rawHtml))));
  const html = markReasons(converted);
  const re = /<h2[^>]*>([\s\S]*?)<\/h2>/g;
  const marks = [...html.matchAll(re)];
  const titles = marks.map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const wanted = COURSE_STEPS.map((s) => s.title);
  const ok = titles.length >= wanted.length && titles.slice(0, wanted.length).every((t, i) => t === wanted[i]);
  const extraOk = titles.length === wanted.length + 1 && titles[wanted.length] === DESIGN_HEADING;
  if (!ok || (titles.length > wanted.length && !extraOk)) {
    throw new Error(`课的正文要有五个二级标题，顺序是「${wanted.join('、')}」，末尾可以再写一个「${DESIGN_HEADING}」；现在是「${titles.join('、') || '没有'}」`);
  }
  const intro = html.slice(0, marks[0].index);
  const steps = COURSE_STEPS.map((s, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : html.length;
    return { id: s.id, title: s.title, html: html.slice(marks[i].index + marks[i][0].length, end) };
  });
  if (steps[COURSE_STEPS.length - 1].html.trim() === '') throw new Error('最后一步「过关检测」是空的');
  const islands = [...html.matchAll(/data-island="([^"]+)"/g)].map((m) => m[1]);
  const last = marks[marks.length - 1];
  const design = extraOk ? html.slice(last.index + last[0].length) : '';
  return { intro, steps, quizzes, islands, design };
}

/** 给老师看的教学设计：默认收起，点开才看（标记与 Pigou UI 折叠面板一致）。 */
export function designHtml(body: string) {
  const chevron = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  return `<div class="pg-accordion co-design"><section class="pg-accordion__item"><h3 class="co-fold-h"><button type="button" class="co-fold-toggle" aria-expanded="false">教学设计${chevron}</button></h3><div class="pg-accordion__panel co-fold-panel" hidden><div class="co-prose">${body}</div></div></section></div>`;
}

export function lessonKey(book: string, lessonId: string) {
  return `math/${book}/${lessonId}`;
}
