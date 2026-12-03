// 小件质量闸门：体积、零外链、无 emoji、title、双主题、高度与主题消息、教材锚点、产物新鲜度、课页引用。
// 小件是课页「动手」里嵌的单文件（src/islands/<名>/ → public/islands/<名>.html），和资源库的课件是两种东西，
// 所以不查课件才有的几项（全屏按钮、操作提示、上手引导、预览图）：全屏入口在课页的图题上，主题和高度由课页脚本管。
// 功能和场景对不对，在 test_islands.mjs 里跑各小件自带的 ?selftest=1。
// 用法：node scripts/check_islands.mjs [<名>...]（不带参数查全部）
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

import { validateTextbookAnchor } from './textbook-index.mjs';

const only = process.argv.slice(2);
const SRC = 'src/islands';
const SUBJECT = { math: '数学', geography: '地理', history: '历史', chinese: '语文' };
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u;
// 只拦真正的资源加载，代码里的命名空间字符串（createElementNS 用）不算
const EXT_URL = /(src|href|action)\s*=\s*["']https?:\/\/|fetch\(\s*["'`]https?:\/\/|import\s*\(?\s*["']https?:\/\/|url\(\s*["']?\s*https?:\/\/|new\s+URL\(\s*["'`]https?:\/\/|\.open\(\s*["'`](GET|POST|PUT|DELETE)["'`]\s*,\s*["'`]https?:\/\//i;

let report = {};
try {
  report = JSON.parse(await readFile('scripts/.islands-report.json', 'utf8'));
} catch {}

const dirs = (await readdir(SRC, { withFileTypes: true })).filter((e) => e.isDirectory() && e.name !== '_shared').map((e) => e.name);
const names = only.length ? only : dirs;
const shared = await Promise.all((await readdir(path.join(SRC, '_shared'))).map(async (f) => (await stat(path.join(SRC, '_shared', f))).mtimeMs));
const sharedTime = Math.max(...shared);

// 课页正文里引用到的小件：每一篇课文的 ```island 行
const refs = new Map();
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (p.endsWith('.md')) {
      const src = await readFile(p, 'utf8');
      for (const m of src.matchAll(/^```island\s+(\S+)/gm)) refs.set(m[1], [...(refs.get(m[1]) || []), p]);
    }
  }
}
if (existsSync('src/content/courses')) await walk('src/content/courses');

let failed = 0;
if (!names.length) console.log('check islands: 没有小件');
for (const name of names) {
  const problems = [];
  const dir = path.join(SRC, name);
  const file = `public/islands/${name}.html`;
  if (!report[name]) {
    failed++;
    console.log(`FAIL ${name}: 未构建（scripts/.islands-report.json 里没有，先跑 npm run build:islands）`);
    continue;
  }
  const meta = JSON.parse(await readFile(path.join(dir, 'meta.json'), 'utf8'));
  if (!existsSync(file)) {
    failed++;
    console.log(`FAIL ${name}: 产物缺失`);
    continue;
  }
  const html = await readFile(file, 'utf8');
  const { bytes, is3d, title } = report[name];

  // G1 体积：带 three.js 的单文件给到 4MB，不带的 1MB
  if (bytes > (is3d ? 4 * 1024 * 1024 : 1024 * 1024)) problems.push(`体积超限 ${bytes}`);
  // G2 零外链：断网也能打开
  if (EXT_URL.test(html)) problems.push('有外部请求');
  // G3 无 emoji：只看给人看的文字，脚本和样式里的字符不管
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  if (EMOJI.test(visible)) problems.push('有 emoji');
  if (EMOJI.test(title + meta.hint + meta.anchor)) problems.push('meta 里有 emoji');
  // G4 title
  const t = html.match(/<title>([^<]*)<\/title>/);
  if (!t || !t[1].trim()) problems.push('没有 title');
  else if (t[1] !== meta.title) problems.push(`title「${t[1]}」和 meta.title「${meta.title}」不一致`);
  // G5 双主题 + 跟着课页换主题
  // 压缩以后引号会被去掉，两种写法都认
  if (!/:root\[data-theme=['"]?light['"]?\]/.test(html) || !/:root:not\(\[data-theme=['"]?light['"]?\]\)/.test(html)) problems.push('缺深浅两套主题变量');
  if (!html.includes('hv:theme') || !html.includes('hv-theme')) problems.push('没有跟着课页换主题');
  // G6 高度上报 + 手机视口
  if (!html.includes('hv:island-resize')) problems.push('没有把自己的高度报给课页');
  if (!/name="viewport"/.test(html)) problems.push('缺 viewport');
  // G7 自测接口在
  if (!html.includes('__HV__')) problems.push('没有 ?selftest=1 自测接口');
  // G8 教材锚点真伪：目录名第一段是学科
  const subject = SUBJECT[name.split('-')[0]];
  if (!subject) problems.push(`从小件名「${name}」认不出学科，应写成 <学科>-<册>-<节>-<名>`);
  else {
    const r = validateTextbookAnchor(subject, meta.anchor);
    if (!r.ok) problems.push(`教材锚点不实：${r.note}`);
  }
  // G9 产物不比源码旧
  const times = await Promise.all((await readdir(dir)).map(async (f) => (await stat(path.join(dir, f))).mtimeMs));
  const fresh = (await stat(file)).mtimeMs;
  if (fresh < Math.max(...times) || fresh < sharedTime) problems.push('产物比源码旧，先跑 npm run build:islands');
  // G10 课页引用：做出来的小件要有人在课文里用；课文引用的要存在
  const used = refs.get(name) || [];
  if (!used.length) problems.push('没有课页引用这个小件');

  if (problems.length) {
    failed++;
    console.log(`FAIL ${name}: ${problems.join('；')}`);
  } else {
    console.log(`ok   ${name}  ${title}  ${(bytes / 1024).toFixed(0)}KB${is3d ? ' 3D' : ''}  用在 ${[...new Set(used)].length} 篇课文`);
  }
}
for (const [name, where] of refs) {
  if (!report[name]) {
    failed++;
    console.log(`FAIL ${name}: 课文 ${[...new Set(where)].join('、')} 引用了它，但没有构建出来`);
  }
}
if (names.length && !failed) console.log('check islands: all ok');
process.exit(failed ? 1 : 0);
