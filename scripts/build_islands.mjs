// 把 src/islands/<名>/ 打包成单文件 public/islands/<名>.html。
// 小件是课页「动手」那一步里嵌着的动手件（iframe），和资源库的课件是两种东西：
//   课件自带教学面板（环节、引导、检测），一个文件是一整节课；
//   小件只有场景和它自己的几个控件，一个文件只做一件事，主题和高度都跟着课页走。
// 每个小件的目录里放四样：meta.json（title、hint、anchor）、body.html（静态标记）、
// style.css（可以 @import 站内的 Pigou UI 样式）、main.js（入口，可以 import three 和 ../_shared/kit.js）。
// 产物零外链：样式、脚本、three.js 全部内联。报告写到 scripts/.islands-report.json，闸门与自测读它。
// 用法：node scripts/build_islands.mjs [<名>...]（不带参数构建全部）
import { build } from 'esbuild';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const SRC = 'src/islands';
const OUT = 'public/islands';
const only = process.argv.slice(2);
const template = await readFile(path.join(SRC, '_shared', 'template.html'), 'utf8');

let report = {};
try {
  report = JSON.parse(await readFile('scripts/.islands-report.json', 'utf8'));
} catch {}

await mkdir(OUT, { recursive: true });
let count = 0;
for (const e of await readdir(SRC, { withFileTypes: true })) {
  if (!e.isDirectory() || e.name === '_shared') continue;
  if (only.length > 0 && !only.includes(e.name)) continue;
  const dir = path.join(SRC, e.name);
  const entry = path.join(dir, 'main.js');
  if (!existsSync(entry)) continue;
  const meta = JSON.parse(await readFile(path.join(dir, 'meta.json'), 'utf8'));
  for (const k of ['title', 'hint', 'anchor']) if (!meta[k]) throw new Error(`${e.name}: meta.json 缺 ${k}`);

  const js = await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: ['es2019'], legalComments: 'none', metafile: true, drop: ['console', 'debugger'] });
  const css = await build({ entryPoints: [path.join(dir, 'style.css')], bundle: true, minify: true, write: false, loader: { '.css': 'css' } });
  const body = await readFile(path.join(dir, 'body.html'), 'utf8');
  const html = template
    .replaceAll('__TITLE__', meta.title)
    .replaceAll('__HINT__', meta.hint)
    .replace('__THEME__', 'dark')
    .replace('__CSS__', () => css.outputFiles[0].text.replace(/\s+$/, ''))
    .replace('__BODY__', () => body.replace(/\s+$/, ''))
    .replace('__BUNDLE__', () => js.outputFiles[0].text);
  // 内联完不许再留本地文件引用，单文件拿走以后才是完整的
  const left = [...html.matchAll(/\b(?:src|href)\s*=\s*["'](?!https?:|data:|#|mailto:)([^"']+\.js|[^"']+\.css)["']/g)].map((m) => m[1]);
  if (left.length) throw new Error(`${e.name}: 内联后仍有本地引用：${left.join('、')}`);
  await writeFile(path.join(OUT, `${e.name}.html`), html);
  report[e.name] = { title: meta.title, bytes: Buffer.byteLength(html), is3d: Object.keys(js.metafile?.inputs ?? {}).some((i) => i.includes(`node_modules${path.sep}three`)) };
  count++;
  console.log(`built islands/${e.name}.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)}KB`);
}
// 全量构建时，源码目录已经不在的小件从报告里去掉：报告是读旧的上往下盖的，小件删了条目还留着，自测会去测一个不存在的文件
if (only.length === 0) {
  for (const name of Object.keys(report)) {
    if (existsSync(path.join(SRC, name, 'main.js'))) continue;
    delete report[name];
    console.log(`dropped ${name}（src/islands/${name} 已经不在）`);
  }
}
await writeFile('scripts/.islands-report.json', JSON.stringify(report, null, 2));
console.log(`islands: ${count} built`);
