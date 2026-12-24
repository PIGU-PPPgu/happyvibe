// 开场视频闸门：配音齐不齐、讲解词改了没重配、成片在不在且合规、课文里有没有用到（video.json 里 draft: true 的样片不要求被引用）。
// 视频的源码在 src/videos/<名>/（video.json 分镜与讲解词、timing.json 每句多长、voice/ 每句配音），都进仓库；
// 成片在 public/videos/<名>.mp4，不进仓库（Cloudflare Pages 单个文件上限 25MB），出片见 scripts/lesson_video.py。
// 画面好不好看这里管不了：出片前后用 shots 抽帧亲眼看。
// 用法：node scripts/check_videos.mjs [<名>...]（不带参数查全部）。设了 COURSE_VIDEO_MISSING=skip 时成片缺失只提醒不挡
//      （镜像站只拿源码构建，就是这个情形）。
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';

const only = process.argv.slice(2);
const SRC = 'src/videos';
const LIMIT = 24 * 1024 * 1024;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u;
const FILLER = ['扫码即得', '一键直达', '今天学今天用', '轻松搞定', '一看就会'];
const missing = process.env.COURSE_VIDEO_MISSING === 'skip';

const dirs = (await readdir(SRC, { withFileTypes: true })).filter((e) => e.isDirectory() && e.name !== '_shared').map((e) => e.name);
const names = only.length ? only : dirs;

// 课文里引用到的开场视频：每一篇课文里的 ```video 行
const refs = new Map();
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (p.endsWith('.md')) {
      const src = await readFile(p, 'utf8');
      for (const m of src.matchAll(/^```video\s+(\S+)/gm)) refs.set(m[1], [...(refs.get(m[1]) || []), p]);
    }
  }
}
if (existsSync('src/content/courses')) await walk('src/content/courses');

/** 一个目录里最新的那个文件的修改时间（没有文件时是 -Infinity） */
const newest = async (dir) => {
  const files = (await readdir(dir, { withFileTypes: true })).filter((e) => e.isFile());
  return Math.max(...(await Promise.all(files.map(async (e) => (await stat(path.join(dir, e.name))).mtimeMs))));
};
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

let failed = 0;
if (!names.length) console.log('check videos: 没有开场视频');
for (const name of names) {
  const problems = [];
  const dir = path.join(SRC, name);
  // V1 分镜
  if (!existsSync(path.join(dir, 'video.json'))) {
    failed++;
    console.log(`FAIL ${name}: 没有 video.json`);
    continue;
  }
  const video = JSON.parse(await readFile(path.join(dir, 'video.json'), 'utf8'));
  const lines = video.scenes.flatMap((s) => s.lines.map((l) => ({ ...l, scene: s.id })));
  for (const k of ['title', 'kicker', 'voice']) if (!video[k]) problems.push(`video.json 缺 ${k}`);
  if (![video.size?.[0], video.size?.[1]].every((n) => Number.isInteger(n) && n > 0)) problems.push('video.json 的 size 要写成 [宽, 高]');
  if (new Set(video.scenes.map((s) => s.id)).size !== video.scenes.length) problems.push('场景 id 重复');
  if (new Set(lines.map((l) => l.id)).size !== lines.length) problems.push('句子 id 重复');
  if (lines.some((l) => !l.id || !l.text)) problems.push('有句子缺 id 或 text');
  if (!existsSync(path.join(dir, 'stage.js'))) problems.push('没有 stage.js（分镜的画面）');

  // V2 文字：讲解词和字幕里不许有 emoji、填充词；一句别太长（字幕按 22 字一段轮着显示，放得下，太长了一句话念十几秒）
  const words = [video.title, video.kicker, ...lines.map((l) => l.text)].filter(Boolean).join('\n');
  if (EMOJI.test(words)) problems.push('讲解词里有 emoji');
  const bad = FILLER.filter((w) => words.includes(w));
  if (bad.length) problems.push(`讲解词里有填充词：${bad.join('、')}`);
  const long = lines.filter((l) => l.text.length > 80);
  if (long.length) problems.push(`句子太长（超过 80 字）：${long.map((l) => l.id).join('、')}`);

  // V3 配音：每句都有、和讲解词对得上（讲解词改过要重配）
  const voice = video.voice;
  const rate = video.rate || '+0%';
  let timing = null;
  try {
    timing = JSON.parse(await readFile(path.join(dir, 'timing.json'), 'utf8'));
  } catch {
    problems.push('没有 timing.json，先跑 npm run video -- tts ' + name);
  }
  if (timing) {
    if (timing.voice !== voice || timing.rate !== rate) problems.push('timing.json 里的配音人或语速和 video.json 不一致，重跑 tts');
    for (const l of lines) {
      const m = timing.lines?.[l.id];
      if (!existsSync(path.join(dir, 'voice', `${l.id}.mp3`))) problems.push(`缺配音 voice/${l.id}.mp3`);
      if (!m) problems.push(`timing.json 里没有「${l.id}」`);
      else if (m.hash !== hash(`${voice}|${rate}|${l.say || l.text}`)) problems.push(`「${l.id}」的讲解词改过，配音是旧的，重跑 tts`);
      if (l.say && [...l.say].length !== [...l.text].length) problems.push(`「${l.id}」的 say 和 text 要一样长（画面按字数比例估说到哪个词）`);
    }
    for (const id of Object.keys(timing.lines || {})) if (!lines.some((l) => l.id === id)) problems.push(`timing.json 里多出一句「${id}」`);
    if (!(timing.total > 0)) problems.push('timing.json 里没有全片时长 total');
  }

  // V4 成片：在、不超限、能边下边播、有画面有声音、时长和分镜对得上、不比源码旧
  const mp4 = `public/videos/${name}.mp4`;
  const poster = `public/videos/${name}.jpg`;
  // _shared 顶层的文件每支片都用；_shared/<子目录>/ 是可选的风格包（如 sketch/），这支片的 stage.js 引到了才算它的源码
  const stageSrc = await readFile(path.join(dir, 'stage.js'), 'utf8').catch(() => '');
  const packs = (await readdir(path.join(SRC, '_shared'), { withFileTypes: true })).filter((e) => e.isDirectory() && stageSrc.includes(`_shared/${e.name}/`)).map((e) => path.join(SRC, '_shared', e.name));
  const sources = await Promise.all([dir, path.join(dir, 'voice'), path.join(SRC, '_shared'), ...packs].map((d) => newest(d).catch(() => 0)));
  if (!existsSync(mp4) || !existsSync(poster)) {
    const msg = `成片缺失（public/videos/${name}.mp4 或封面 .jpg），先跑 npm run video -- render ${name}`;
    if (missing) console.log(`warn ${name}: ${msg}（设了 COURSE_VIDEO_MISSING=skip，不挡）`);
    else problems.push(msg);
  } else {
    const { size, mtimeMs } = await stat(mp4);
    if (size > LIMIT) problems.push(`成片 ${(size / 1024 / 1024).toFixed(1)}MB，超过 24MB`);
    const head = await readFile(mp4, { encoding: 'latin1' }).then((s) => s.slice(0, 1024 * 1024));
    const moov = head.indexOf('moov');
    const mdat = head.indexOf('mdat');
    if (moov < 0 || (mdat >= 0 && moov > mdat)) problems.push('成片没有把索引放在开头（faststart），不能边下边播');
    const r = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4], { encoding: 'utf8' });
    if (r.status !== 0) problems.push('成片读不出来（ffprobe 报错）');
    else {
      const info = JSON.parse(r.stdout);
      const v = info.streams.find((s) => s.codec_type === 'video');
      const a = info.streams.find((s) => s.codec_type === 'audio');
      if (!v) problems.push('成片里没有画面');
      else {
        if (v.codec_name !== 'h264') problems.push(`画面编码是 ${v.codec_name}，要 h264`);
        if (video.size && (v.width !== video.size[0] || v.height !== video.size[1])) problems.push(`画面是 ${v.width}×${v.height}，分镜写的是 ${video.size.join('×')}`);
        if (v.pix_fmt !== 'yuv420p') problems.push(`像素格式是 ${v.pix_fmt}，要 yuv420p`);
      }
      if (!a) problems.push('成片里没有声音');
      const dur = Number(info.format.duration);
      if (timing?.total && Math.abs(dur - timing.total) > 0.5) problems.push(`成片 ${dur.toFixed(1)} 秒，分镜算出来 ${timing.total.toFixed(1)} 秒，不是同一版`);
      if (mtimeMs < Math.max(...sources)) problems.push('成片比源码旧，先重出');
    }
  }

  // V5 课页引用
  const used = refs.get(name) || [];
  // draft：样片、对照片，不进课页
  if (!used.length && !video.draft) problems.push('没有课文引用这个视频');

  if (problems.length) {
    failed++;
    console.log(`FAIL ${name}: ${problems.join('；')}`);
  } else {
    const size = existsSync(mp4) ? `  ${((await stat(mp4)).size / 1024 / 1024).toFixed(1)}MB  ${Math.round(timing?.total || 0)} 秒` : '  无成片';
    console.log(`ok   ${name}  ${video.title}${size}  ${used.length ? `用在 ${[...new Set(used)].length} 篇课文` : '样片，不进课页'}`);
  }
}
for (const [name, where] of refs) {
  if (!dirs.includes(name)) {
    failed++;
    console.log(`FAIL ${name}: 课文 ${[...new Set(where)].join('、')} 引用了它，但 src/videos/ 下没有这个目录`);
  }
}
if (names.length && !failed) console.log('check videos: all ok');
process.exit(failed ? 1 : 0);
