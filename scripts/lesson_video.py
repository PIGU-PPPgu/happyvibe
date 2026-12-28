#!/usr/bin/env python3
"""课页开场视频：配音、抽帧看画面、渲染成片。

用法（<名> 是 src/videos/ 下的目录名，分镜和讲解词写在里面的 video.json）：
  python3 scripts/lesson_video.py tts <名>
      按讲解词逐句合成配音，量出每句多长、首尾有多少静音，写 timing.json。改了讲解词要重跑。
  python3 scripts/lesson_video.py shots <名> [--at 1.2,5,9] [--step 3] [--scale 0.5] [--out 目录]
      只截几格画面，拼成带时间戳的缩略图，用来亲眼检查分镜。
  python3 scripts/lesson_video.py render <名> [--workers 3] [--crf 20]
      逐帧截图、合音轨、编码，出 public/videos/<名>.mp4 和封面 <名>.jpg。
      没截完中断了再跑一次会接着截；改了某一句讲解词，只有那一句之后的帧重截。

依赖：python3 的 edge-tts、playwright（同步和异步两套都要装全，pip install playwright 即可）、Pillow；系统 Chrome（或环境变量 CHROME）；ffmpeg。
配音走微软的在线语音（edge-tts，免费，不是官方接口），要能连外网，代理读环境变量 HTTPS_PROXY。
视频文件不进仓库（public/videos/ 在 .gitignore 里），渲染完另存一份到 HV_VIDEO_BACKUP（默认 ~/src/happyvibe-videos/）。
分镜和配音进仓库，丢了视频可以照着重出。
"""
import argparse
import array
import asyncio
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src' / 'videos'
CACHE = ROOT / 'node_modules' / '.cache' / 'hv-video'
OUT = ROOT / 'public' / 'videos'
BACKUP = Path(os.environ.get('HV_VIDEO_BACKUP') or Path.home() / 'src' / 'happyvibe-videos')
FFMPEG = os.environ.get('FFMPEG') or 'ffmpeg'
LIMIT_MB = 24  # Cloudflare Pages 单个文件的上限是 25MB，留一点余量


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def ffmpeg(*args, **kw):
    return subprocess.run([FFMPEG, '-v', 'error', *args], check=True, **kw)


# ---------- 配音 ----------


def measure(path):
    """解码成单声道 24k 的原始采样，量出总长、开头和结尾各有多少静音（秒）"""
    raw = ffmpeg('-i', str(path), '-f', 's16le', '-ac', '1', '-ar', '24000', '-', stdout=subprocess.PIPE).stdout
    pcm = array.array('h')
    pcm.frombytes(raw[: len(raw) // 2 * 2])
    loud = [i for i, v in enumerate(pcm) if abs(v) > 300]
    if not loud:
        raise SystemExit(f'{path} 里全是静音')
    rate = 24000
    return len(pcm) / rate, loud[0] / rate, (len(pcm) - loud[-1]) / rate


async def synth(text, voice, rate, out):
    import edge_tts

    proxy = next((os.environ[k] for k in ('HTTPS_PROXY', 'https_proxy', 'ALL_PROXY', 'all_proxy') if os.environ.get(k)), None)
    last = None
    for attempt in range(4):
        try:
            kw = {'rate': rate}
            if proxy:
                kw['proxy'] = proxy
            await edge_tts.Communicate(text, voice, **kw).save(str(out))
            return
        except Exception as e:  # 网络抖动就再试，edge-tts 的报错各种各样
            last = e
            await asyncio.sleep(1.5 * (attempt + 1))
    raise SystemExit(f'配音合成失败：{last}')


def cmd_tts(a):
    slug = a.slug
    video = load(SRC / slug / 'video.json')
    voice, rate = video['voice'], video.get('rate', '+0%')
    vdir = SRC / slug / 'voice'
    vdir.mkdir(exist_ok=True)
    old = {}
    if (SRC / slug / 'timing.json').exists():
        old = load(SRC / slug / 'timing.json').get('lines', {})
    ids = [ln['id'] for sc in video['scenes'] for ln in sc['lines']]
    for stray in vdir.glob('*.mp3'):  # 讲解词里已经删掉的句子，配音也清掉
        if stray.stem not in ids:
            stray.unlink()
    out, said = {}, 0.0
    # say 是念出来的字，不写就和 text 一样；字幕始终用 text
    for ln_id, text in [(ln['id'], ln.get('say') or ln['text']) for sc in video['scenes'] for ln in sc['lines']]:
        h = hashlib.sha1(f'{voice}|{rate}|{text}'.encode()).hexdigest()[:12]
        mp3 = vdir / f'{ln_id}.mp3'
        fresh = mp3.exists() and old.get(ln_id, {}).get('hash') == h
        if not fresh:
            asyncio.run(synth(text, voice, rate, mp3))
        dur, lead, tail = measure(mp3)
        out[ln_id] = {'dur': round(dur, 3), 'lead': round(lead, 3), 'tail': round(tail, 3), 'hash': h}
        said += dur - lead - tail
        shown = next(ln['text'] for sc in video['scenes'] for ln in sc['lines'] if ln['id'] == ln_id)
        print(f"{ln_id}  {'沿用' if fresh else '新配'}  {dur:5.2f}s  {shown}" + (f"   （念：{text}）" if text != shown else ''))
    total = 0.0  # 和 src/videos/_shared/lib.js 的 timeline 是同一个式子
    starts = {}  # 每一场从几秒到几秒：课页的板块按它停下，也在这里算，免得两处各算一遍对不上
    for sc in video['scenes']:
        starts[sc['id']] = {'t0': round(total, 3)}
        total += video.get('lead', 0.5)
        for i, ln in enumerate(sc['lines']):
            total += out[ln['id']]['dur']
            if i < len(sc['lines']) - 1:
                total += video.get('gap', 0.2)
        total += sc.get('hold', 0.6)
        starts[sc['id']]['t1'] = round(total, 3)
    total += video.get('tail', 0.5)
    (SRC / slug / 'timing.json').write_text(
        json.dumps({'voice': voice, 'rate': rate, 'total': round(total, 3), 'lines': out, 'scenes': starts}, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f'timing.json 已更新：{len(out)} 句，净说话 {said:.0f} 秒，全片 {total:.1f} 秒')


# ---------- 舞台 ----------


def bundle(slug):
    work = CACHE / slug
    work.mkdir(parents=True, exist_ok=True)
    js = work / 'stage.js'
    subprocess.run(
        [str(ROOT / 'node_modules' / '.bin' / 'esbuild'), str(SRC / slug / 'stage.js'), '--bundle', '--format=iife',
         '--minify', '--target=es2019', f'--outfile={js}'],
        check=True, cwd=ROOT,
    )
    css = (SRC / '_shared' / 'style.css').read_text(encoding='utf-8')
    if (SRC / slug / 'style.css').exists():
        css += (SRC / slug / 'style.css').read_text(encoding='utf-8')
    title = load(SRC / slug / 'video.json')['title']
    html = (SRC / '_shared' / 'template.html').read_text(encoding='utf-8')
    html = html.replace('__TITLE__', title).replace('__CSS__', css).replace('__BUNDLE__', js.read_text(encoding='utf-8'))
    target = work / 'stage.html'
    if not target.exists() or target.read_text(encoding='utf-8') != html:
        target.write_text(html, encoding='utf-8')
    return work


def stage_hash(slug):
    """画面代码的指纹（不含配音时长）：变了，已有的帧全部作废。片目录里的 js 都算（分镜，和速写片自带的字体、字形）"""
    h = hashlib.sha1()
    for f in [*sorted((SRC / slug).glob('*.js')), *sorted((SRC / '_shared').glob('**/*')), *([SRC / slug / 'style.css'] if (SRC / slug / 'style.css').exists() else [])]:
        if f.is_file():
            h.update(f.read_bytes())
    return h.hexdigest()


def video_hash(slug):
    """分镜里台词以外的部分（片名、各场停留多久、全片节奏）：这些变了，已有的帧也要作废"""
    video = load(SRC / slug / 'video.json')
    rest = {k: v for k, v in video.items() if k != 'scenes'}
    rest['hold'] = [(sc['id'], sc.get('hold')) for sc in video['scenes']]
    return hashlib.sha1(json.dumps(rest, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]


def launch(pw):
    args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--force-color-profile=srgb']
    chrome = os.environ.get('CHROME')
    return pw.chromium.launch(executable_path=chrome, args=args) if chrome else pw.chromium.launch(channel='chrome', args=args)


def open_page(browser, work, w, h, scale=1):
    from playwright.sync_api import Error

    pg = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale)
    errors = []

    def fail(msg):
        errors.append(msg)
        print('页面报错：', msg, file=sys.stderr)

    pg.on('pageerror', lambda e: fail(str(e)))
    pg.goto((work / 'stage.html').as_uri())
    try:
        pg.wait_for_function('window.__ready === true', timeout=120000)
    except Error:
        raise SystemExit('舞台没有起来（上面有页面报错）' if errors else '舞台 120 秒没就绪')
    return pg


def shot(pg, t, path, quality=None):
    pg.evaluate('(t) => window.__seek(t)', t)
    if quality:
        pg.screenshot(path=str(path), type='jpeg', quality=quality)
    else:
        pg.screenshot(path=str(path), type='png')


def cmd_shots(a):
    from PIL import Image, ImageDraw
    from playwright.sync_api import sync_playwright

    video = load(SRC / a.slug / 'video.json')
    w, h = video['size']
    work = bundle(a.slug)
    out = Path(a.out) if a.out else CACHE / a.slug / 'shots'
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    with sync_playwright() as pw:
        browser = launch(pw)
        pg = open_page(browser, work, w, h, a.scale)
        total, tl = pg.evaluate('[window.__duration, window.__timeline]')
        for sc in tl:
            print(f"{sc['id']:8s} {sc['t0']:7.2f} → {sc['t1']:7.2f}   " + ' '.join(f"{l['id']}@{l['t0']:.1f}" for l in sc['lines']))
        if a.at:
            times = [float(x) for x in a.at.split(',')]
        else:
            times = [round(x * a.step, 2) for x in range(int(total / a.step) + 1)]
        files = []
        for t in times:
            f = out / f't{t:07.2f}.png'
            shot(pg, t, f)
            files.append((t, f))
        browser.close()

    # 拼缩略图：每行 2 格，每张最多 4 格，左上角写时间
    cols, rows = 2, 2
    per = cols * rows
    sw, sh = w // 2, h // 2
    sheets = []
    for k in range(0, len(files), per):
        part = files[k:k + per]
        sheet = Image.new('RGB', (sw * cols, sh * rows), (0, 0, 0))
        d = ImageDraw.Draw(sheet)
        for i, (t, f) in enumerate(part):
            im = Image.open(f).convert('RGB').resize((sw, sh), Image.LANCZOS)
            x, y = (i % cols) * sw, (i // cols) * sh
            sheet.paste(im, (x, y))
            d.rectangle([x, y, x + 92, y + 26], fill=(0, 0, 0))
            d.text((x + 8, y + 6), f'{t:.2f}s', fill=(255, 220, 120))
        name = out / f'sheet{k // per + 1:02d}.jpg'
        sheet.save(name, quality=90)
        sheets.append(name)
    print(f'{len(files)} 格画面，缩略图 {len(sheets)} 张：{out}')
    for s in sheets:
        print(' ', s)


def cmd_render(a):
    """逐帧截图（一个进程里开几页同时截）→ 合音轨 → 编码。多线程各开一个无头浏览器的话，退出时会卡住，所以不用线程。"""
    import asyncio

    from PIL import Image

    video = load(SRC / a.slug / 'video.json')
    w, h = video['size']
    fps = video.get('fps', 30)
    work = bundle(a.slug)
    frames = work / 'frames'
    frames.mkdir(exist_ok=True)
    args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--force-color-profile=srgb']

    async def capture():
        from playwright.async_api import async_playwright

        async with async_playwright() as pw:
            chrome = os.environ.get('CHROME')
            browser = await (pw.chromium.launch(executable_path=chrome, args=args) if chrome else pw.chromium.launch(channel='chrome', args=args))
            errors = []

            async def open():
                ctx = await browser.new_context(viewport={'width': w, 'height': h})
                pg = await ctx.new_page()
                pg.on('pageerror', lambda e: errors.append(str(e)))
                await pg.goto((work / 'stage.html').as_uri())
                await pg.wait_for_function('window.__ready === true', timeout=120000)
                return ctx, pg

            ctx, pg = await open()
            total, tl = await pg.evaluate('[window.__duration, window.__timeline]')
            await ctx.close()
            n = int(total * fps)
            # 上次没截完的接着截：画面代码没变、某一句之前的时间轴和字幕也没变，那些帧还可用
            stamp = f'{stage_hash(a.slug)}:{video_hash(a.slug)}'
            shown = {ln['id']: ln['text'] for sc in video['scenes'] for ln in sc['lines']}
            marks = [(ln['id'], ln['t0'], ln['dur'], shown[ln['id']]) for sc in tl for ln in sc['lines']] + [('__end__', total, 0, '')]
            meta_file = frames / 'meta.json'
            keep = 0
            try:
                old = json.loads(meta_file.read_text())
            except (OSError, ValueError):
                old = None
            if old and old.get('stage') == stamp and isinstance(old.get('marks'), list):
                same = [a == b for a, b in zip(old['marks'], marks)] + [len(old['marks']) == len(marks)]
                keep = int(marks[min(same.index(False), len(marks) - 1)][1] * fps) if False in same else n
            for f in frames.glob('f*.png'):
                if int(f.stem[1:]) >= keep:
                    f.unlink()
            have = len(list(frames.glob('f*.png')))
            print(f'全长 {total:.2f} 秒，{n} 格；已有 {have} 格可用，还要截 {n - have} 格，{a.workers} 页同时截', flush=True)
            # 先记下这批帧对应的时间轴：中途崩了下一次才能判断哪些帧还能用
            meta_file.write_text(json.dumps({'stage': stamp, 'marks': marks}))
            done = [0]
            t0 = time.time()

            async def run(k):
                ctx, pg = await open()
                for i in range(k, n, a.workers):
                    out = frames / f'f{i:05d}.png'
                    if out.exists():
                        continue
                    for attempt in range(4):  # 机器忙的时候截图会超时，重试；seek 摆画面只看时间，重来一遍结果一样
                        try:
                            await pg.evaluate('(t) => window.__seek(t)', (i + 0.5) / fps)
                            await pg.screenshot(path=str(out), type='png', timeout=120000)
                            break
                        except Exception:
                            if attempt == 3:
                                raise
                            await asyncio.sleep(2)
                    done[0] += 1
                    if done[0] % 600 == 0 or done[0] == n - have:
                        el = time.time() - t0
                        print(f'  新截 {done[0]}/{n - have}  {el:.0f}s', flush=True)
                await ctx.close()

            await asyncio.gather(*[run(k) for k in range(a.workers)])
            await browser.close()
            if errors:
                raise SystemExit('截图时页面报错：' + errors[0])
            return total, tl, n

    total, tl, n = asyncio.run(capture())
    missing = [i for i in range(n) if not (frames / f'f{i:05d}.png').exists()]
    if missing:
        raise SystemExit(f'有 {len(missing)} 格没截出来，第一格是 {missing[0]}')

    # 音轨：每句配音放到时间轴上自己的位置
    voice = SRC / a.slug / 'voice'
    inputs, filters, starts = [], [], []
    for sc in tl:
        for ln in sc['lines']:
            k = len(starts)
            inputs += ['-i', str(voice / f"{ln['id']}.mp3")]
            ms = int(round(ln['t0'] * 1000))
            filters.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms}[a{k}]')
            starts.append(ln)
    # apad 把音轨垫到和画面一样长：不然最后一场的停留和片尾淡出会被 -shortest 切掉
    filters.append(''.join(f'[a{k}]' for k in range(len(starts))) + f'amix=inputs={len(starts)}:normalize=0:duration=longest,apad,atrim=0:{total:.3f}[mix]')
    wav = work / 'voice.wav'
    ffmpeg('-y', *inputs, '-filter_complex', ';'.join(filters), '-map', '[mix]', '-c:a', 'pcm_s16le', wav)
    # 响度拉到 -16 LUFS，响的地方不削顶；片尾跟着画面一起收
    audio = work / 'narration.m4a'
    ffmpeg('-y', '-i', wav, '-af', f'loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st={max(0, total - 0.45):.3f}:d=0.45', '-c:a', 'aac', '-b:a', '96k', audio)

    tmp = work / f'{a.slug}.mp4'
    encode_t0 = time.time()
    ffmpeg('-y', '-framerate', str(fps), '-i', str(frames / 'f%05d.png'), '-i', str(audio), '-c:v', 'libx264', '-preset', a.preset,
           '-crf', str(a.crf), '-tune', 'animation', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
           '-c:a', 'aac', '-b:a', '96k', '-shortest', tmp)
    size = tmp.stat().st_size
    mb = size / 1024 / 1024
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(tmp)],
                               check=True, stdout=subprocess.PIPE).stdout)
    if mb > LIMIT_MB:
        raise SystemExit(f'成片 {mb:.1f}MB，超过 {LIMIT_MB}MB：把 --crf 调大（比如 23）再出一次')

    # 封面：片头最后那一格
    poster_frame = min(n - 1, int((tl[0]['t1'] - 0.3) * fps))
    OUT.mkdir(parents=True, exist_ok=True)
    Image.open(frames / f'f{poster_frame:05d}.png').convert('RGB').save(OUT / f'{a.slug}.jpg', quality=88)
    shutil.copy2(tmp, OUT / f'{a.slug}.mp4')
    BACKUP.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT / f'{a.slug}.mp4', BACKUP / f'{a.slug}.mp4')
    shutil.copy2(OUT / f'{a.slug}.jpg', BACKUP / f'{a.slug}.jpg')
    shutil.rmtree(frames, ignore_errors=True)
    print(f'{OUT / (a.slug + ".mp4")}  {mb:.1f}MB  {dur:.2f} 秒  平均 {size * 8 / dur / 1000:.0f} kbps  crf {a.crf} {a.preset}  编码 {time.time() - encode_t0:.0f}s')
    print(f'副本：{BACKUP / (a.slug + ".mp4")}')


def main():
    ap = argparse.ArgumentParser(description='课页开场视频：配音、抽帧、渲染')
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('tts')
    p.add_argument('slug')
    p = sub.add_parser('shots')
    p.add_argument('slug')
    p.add_argument('--at', help='只截这些时刻（秒，逗号分隔）')
    p.add_argument('--step', type=float, default=3, help='每隔几秒截一格')
    p.add_argument('--scale', type=float, default=1, help='缩小画面的倍数，0.5 出片快四倍')
    p.add_argument('--out')
    p = sub.add_parser('render')
    p.add_argument('slug')
    p.add_argument('--workers', type=int, default=3)
    p.add_argument('--crf', type=int, default=20)
    p.add_argument('--preset', default='slow')
    a = ap.parse_args()
    {'tts': cmd_tts, 'shots': cmd_shots, 'render': cmd_render}[a.cmd](a)


if __name__ == '__main__':
    main()
