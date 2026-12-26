# HappyVibe 数智学园

集团教师 AI 赋能学习站 —— 由「数智赋能教育教学」系列培训 PPT 整理而成。

**学会「偷懒」 = 减负增效**

## 本地开发

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # 构建到 dist/（含 Pagefind 搜索索引）
npm run preview    # 本地预览构建结果
```

## 怎么加一节新课（最重要）

在 `src/content/lessons/<模块目录>/` 下新建一个 `.md` 文件：

```md
---
title: 课程标题
module: basics          # basics / agent / teaching / class-management / edu-data / research / creation
order: 7                # 模块内序号
description: 一句话简介（会显示在列表和搜索里）
source: 道远 PPT S30-31
status: ready           # ready = 已校对；draft = 内容校对中（页面会显示徽章）
---

正文用 Markdown 写，图片放 public/images/lessons/ 后引用：
![说明](/images/lessons/xxx.webp)
```

保存后重新构建发布即可，导航、搜索、进度自动收录。

## 怎么加一条教学资源（资源库）

1. 写资源本体：`src/interactives/<学科>/<名>/` 下 `index.mjs`（入口，用 `_shared/runtime.mjs` 的 `init`）+ `meta.json`（`{"title":"中文名","hint":"一句操作提示"}`）
2. 写条目：`src/content/resources/<学科>/<名>.md`（frontmatter 字段与约束见 `src/content.config.ts` 的 resources schema：external 条目必填 url+source，自产条目必填 file，二者互斥）
3. `npm run build:interactives && npm run check:interactives` 六项全过（命令后可加资源名单独构建校验），再 `npm run build` 看页面

规范细节（形态选择、视觉红线、事实校验）见 `skills/teaching-interactives/SKILL.md`。

## 怎么加一节教材同步课（数学）

跟着教材一节一节走的课页在 `/math/<册>/<节>/`，一页五步：从例子进入、讲清楚、动手、练一练、过关检测，最后一段「教学设计」折叠着给老师看。一节一节做，先写教学设计，再写正文和动手件，不批量套模板。

1. **目录先行**：`src/data/courses.ts` 里是整册的章、节和一句话简介。课文文件名 `<章>-<节>.md`、frontmatter 的 `chapter`、`lesson`、`title` 都要和目录对得上，构建时会拦
2. **新课文**放 `src/content/courses/<册>/`，frontmatter 见 `src/content.config.ts` 的 courses schema：`aims` 三到五条、`prior` 学之前要知道什么、`unlocks` 学会了能看懂什么。`status: draft` 时不出页面，校对完改 `ready`
3. **正文写法**。构建时由 `src/lib/courseRender.ts` 转成组件，答题、进度、目录跟随在 `src/lib/courseClient.ts`：
   - 前五个二级标题就是那五步，顺序固定；第六个二级标题「教学设计」可省
   - 概念、注意、易错、小结、例题写成引用块：`> [!概念] 标题`，下面每行以 `>` 开头
   - 选择题用代码块：

     ````text
     ```quiz q1
     q: 题干
     A: 选项
     B: 选项
     answer: B
     why: 答对的理由
     missA: 选了这个说明哪里没懂
     ```
     ````

     填空题加 `type: input` 和 `accepts: 答案, 另一种写法`；解答题写 `type: solution` 和 `solution:`，由学生自己判对错。题号全篇不能重复
   - 动手件写 ` ```island <名> <图题> `，见下一节
   - 线稿图写 ` ```fig <图意> `，构建时由 `src/lib/figs.ts` 画出来，课文里不用贴一长串 SVG：`solid`（几何体，`cut=` 画出截面，`view=front|left|top` 换看点）、`net`（展开图）、`cubes`（小立方块）、`shape`（方格图）、`rect`（边长是代数式的长方形，`w`、`h` 写各段的长）、`plane`（平面上的直线、线段、角、方格纸：`pts` 给点，`lines`、`segs`、`angs`、`rights` 画线和角，写法在 `src/islands/_shared/plane.js` 开头，和闯关小件里的题图是同一份画法）；` ```fig row ` 的正文每行一张图，排成一行；图注写 `cap=`。各种图意的写法在 figs.ts 开头
   - 选择题的选项可以带图：写 `figA: <图意>`，这一项就成了图在上、字在下的卡片。同一道题里没有图的选项要写字
   - 上标写成 `x^2`、`a^{m+n}`、`10^{−3}`：指数是一个字母或数字时直接写，带运算或符号的用花括号括起来。正文、题干、选项、解析都认，代码和代码块里不认；单独成段的 `$$ … $$` 是一行居中的公式。学生在填空题里填的答案不认这个记法，`accepts` 里按学生原样会写的字列几种，比如 `a^8, a8`
   - 算式有脚本兜底：`npm run check:math` 把每篇课文里带等号的式子链逐节验等，不相等的报出来；方程、定义、解析不了的另列一栏，不算对错。选择题的选项和填空题的写法要写了期望才查：在 `scripts/lesson-math/<课文同名>.json` 里按题号写 `"q3": {"kind": "result", "expr": "2a³·3a²"}`，各种 kind 的写法在 `scripts/check_lesson_math.py` 开头。新写的课，选择题和填空题都要写期望
4. `npm run build` 后在课页里从上到下点一遍、答一遍题，深浅色和手机宽都看一遍，再发布

一节的完成标准：讲清楚有例题和「想一想」；练一练的每个错项都写清错在哪；过关检测三到五题；标了「改编自某年某地中考」的题必须查过原题。

## 课页里的小件

「动手」那一步嵌的是小件：一个只做一件事的单文件 HTML。它和资源库里整节课的课件是两种东西，没有环节和进度，主题和高度都跟着课页走。

源码在 `src/islands/<学科>-<册>-<节>-<名>/`，四个文件：`meta.json`（`title`、`hint`、`anchor` 教材锚点）、`body.html`、`style.css`（可以 `@import` 站内的 Pigou 样式）、`main.js`（可以 import three 和 `../_shared/kit.js`）。`npm run build:islands` 打包到 `public/islands/<名>.html`，样式、脚本、three.js 全部内联，断网也能打开。

约定：

- 主题跟着课页：`readTheme()` 取初值，`watchTheme()` 收课页发来的消息；深浅两套颜色写成 `--isl-*` 变量
- 高度跟着内容：`createStage` 和页面高度变化时会把自己的高度报给课页
- 自测：`selfTest(() => ({ checks }))` 在 `?selftest=1` 时把结果写成 `__HV__{…}__HV__` 放进页面
- 验收：`npm run check:islands`（闸门）+ `npm run test:islands`（深色、浅色、手机宽各跑一遍自测），再截图亲眼看；全屏入口在课页的图题上，小件自己不带
- 闯关小件（如 `math-bs-7a-1-1-quest`）：自带几道题和本局的分数，分数不存盘。给学生在大屏上玩的，根字号跟着屏宽放大、界面全用 rem、按钮比手指大、只靠手指也能玩；自测要把一局从头走到成绩单

## 课页的开场视频

一节课开头可以放一段两三分钟的讲解片：学生先看一遍主线，再读课文、动手。第一支是 1.1 的 `math-bs-7a-1-1-intro`。画面从七下起统一用平板速写（下面 `sketch/` 风格包）：七下 1.1、1.2 课页上的开场讲解都是速写版，同一节课的深色版留作样片。

源码在 `src/videos/<名>/`，都进仓库：

- `video.json`：分镜与讲解词。一场一组句子，句子的 `id` 全片唯一；配音、字幕、画面都从它来。多音字被念错时给那一句加 `say`，见下面的约定
- `voice/`：每句一段配音（`l00.mp3`…）；`timing.json`：每句多长、首尾多少静音、全片多长
- `stage.js`：画面。每场一个 `update(t)`，只按「这一场开始后第几秒」摆画面，不从上一格积累；几何体从 `src/islands/_shared/solids.js` 来，和课页里的观察台是同一份模型
- 通用的舞台在 `src/videos/_shared/`（画框、字幕、时间轴、三维展位），换一支片不用动。`_shared/<子目录>/` 是可选的风格包，目前有 `sketch/`（平板速写：米色纸、铅笔线、错位的色块、一支触控笔，照 Lemo-Opuscar 的 iPad 速写风格重写），`stage.js` 里引到才打进这支片。字体分两处，都由仓库外的 `~/src/happyvibe-videos/tools/sketch_fonts.py <仓库根> …` 生成：`--latin` 出风格包自带的 `fonts.js`、`glyphs.js`，只有 Caveat（英文、数字）；中文是龙藏体子集，每支片自己带一份（片目录里的 `fonts.js`、`glyphs.js`），照片目录的 `page-zh.txt` 出——纸面上要写哪些中文就列哪些字，添了中文要重新生成。速写的笔画一直在动，这种片出片要加 `--crf 26`（默认的 20 会超过 24MB）
- `video.json` 里写 `"draft": true` 的是样片（比如同一节课换一种画面的对照片），闸门不要求课文引用它；七下 1.1、1.2 的深色版 `math-bs-7b-1-*-intro` 就是样片，课页用的是 `math-bs-7b-1-*-sketch`
- 速写风格的镜头是手在玻璃上的手势，`stage.js` 的 `CAM` 是关键帧。排镜头有三条规矩，仓库外的 `~/src/happyvibe-videos/tools/sk_view.py <片名>` 按这三条扫全片：镜头里已有的笔迹要整个在画面里，画面边落在空白的纸上；左下角是字幕条（画面上 y > 572、x < 1000），笔迹不进去；笔要去哪儿写，镜头先一步挪好
- 速写全程只有一支笔：每一段纸上的笔串排成一条队，上一串画完才开下一串，`sk_report.py <片名>` 查同时落笔和赶不上说话，两项都要是 0。每段开头的标题别写太快：镜头刚推上去还没退开，字会在画面外写；标题的 `cps` 放到 1300 到 1800，落定的倍数不超过 2.1，镜头跟着笔退开

成片 `public/videos/<名>.mp4` 和封面 `<名>.jpg` 不进仓库（Cloudflare Pages 单个文件上限 25MB），出片后另存一份到 `~/src/happyvibe-videos/`。

```bash
npm run video -- tts <名>        # 按讲解词合成配音，写 timing.json（改了讲解词要重跑）
npm run video -- shots <名>      # 抽几格画面拼缩略图，亲眼检查分镜（--at 12,15.5 指定时刻）
npm run video -- render <名>     # 逐帧截图、合音轨、编码，出 mp4 和封面
```

课文里放在第一个二级标题之前（那之前就是开头）：

    ```video <名> 开场讲解
    ```

约定：

- 配音是微软的在线语音（edge-tts，免费，不是官方接口），要能连外网，代理读环境变量 `HTTPS_PROXY`。换人改 `video.json` 的 `voice`，重跑 tts 和 render。AI 听不了声音：换人、改词以后要有人听过再上线
- 多音字：机器会把不常见的搭配念错，1.1 里「侧棱」念成了 zhāi，「数棱柱的面」「照这个办法数」里的「数」念成了 shù（「数一数」又是对的）。念错的给那一句加 `say`，写念出来的字（「测棱」「暑」），要和 `text` 一样长，字幕仍然用 `text`。AI 查念法不能靠语音识别（识别器按常见词纠错，听不出声调）：同一个配音人、同一段字合成两次几乎一模一样，把几种念法各换一组同音字合成出来和原句比，对得上的就是它实际念的音；整句的距离会被节奏差异带偏，要看目标词附近那一段和音高走势。目标词在音频里的起止时刻别按字数估：edge-tts 合成时加 `boundary='WordBoundary'`（默认只给句边界）能拿到每个词的起止，拿同一句的词边界按时长比折算到真实配音上
- 字母连写：讲解词里 `2ab`、`2ax` 这种字母挨着写的，机器会当成一个音节念（「ab」只占 0.3 秒左右），`2b`、`3a` 这种数字带一个字母的没事。给那一句加 `say`，把连写的字母写成大写（`2AB`，按字母名念要 0.5 秒），字数不变，字幕仍然用 `text`
- 画面只由时间决定：`window.__seek(t)` 摆好第 t 秒的画面，所以能多路并行截，也能跳着截
- 视频不在时 `npm run build` 报错；镜像站那样只拿源码构建的地方设 `COURSE_VIDEO_MISSING=skip`，那一块留空
- 验收：`npm run check:videos`（配音齐不齐、讲解词改了没重配、成片不超限不比源码旧、时长对得上、课文引用），再抽帧亲眼看

## 怎么把一个工具放进推荐（资源中心 · 推荐）

Skill 不用手工挑：实测档位到「可用」及以上的自动进 `/picks/`，规则在 `src/lib/picks.ts`。

好物是在 `src/content/tools/` 的条目里加 `pick`（字段见 `src/data/tool-schema.ts`）：写明 `audience` 给谁用、`why` 为什么推它、`cost` 收不收费、`start` 上手第一步、`checked` 依据（哪天打开核对，或依据站内哪份材料），并配 `image` 截图；站内自带的网页工具用 `href` 填打开的地址，`lesson` 填相关课程编号。

`npm run check:tools` 会把缺字段、没配图、地址或课程不存在、正文还是模板文字的条目报出来。

## 界面组件（Pigou UI）

界面统一用 Pigou UI 的组件、配色与交互。接法、怎么再接一个组件、怎么升级见 `src/components/pigou/README.md`。要点：

- `src/components/pigou/<组件>/` 是用 Skill 的 CLI 拉下来的组件包，上游原样；`<组件名>.astro` 是同一组件的 Astro 版，样式逐字节引用组件包里的 css
- 颜色、间距、圆角、阴影、动效只用 `--pg-*` 变量；本站和上游的差别（深色主题映射、阅读字号、全局样式抵消）只写在 `src/styles/pigou.css`
- 目前接了推荐页和资源中心页头，其余页面还是原来的样式

## 部署

- **GitHub Pages（默认）**：推送到 GitHub 仓库 main 分支，Actions 自动构建发布（见 `.github/workflows/deploy.yml`）。仓库设置 → Pages → Source 选 **GitHub Actions**。项目站会自动以仓库名作为 base 路径构建。
- **Vercel**：导入仓库即可，构建命令 `npm run build`，输出目录 `dist`，无需配置 base。

## 目录速览

```
src/content/lessons/   课程（Markdown）
src/content/tools/     工具箱条目
src/content/resources/ 教学资源条目（K12 资源库）
src/content/courses/   教材同步课课文（一册一个目录）
src/interactives/      教学交互资源源码（构建产物为单文件 HTML）
src/islands/           课页里的小件源码（构建产物为单文件 HTML，gitignore）
src/data/modules.ts    模块定义
src/data/courses.ts    教材同步课的册、章、节目录
src/data/path.ts       学习路线图七站
src/components/pigou/  Pigou UI 组件包与 Astro 版（见该目录的 README）
src/styles/pigou.css  Pigou UI 本站接入层
public/images/lessons/ 课程截图（webp）
public/interactives/   交互资源构建产物（单文件 HTML，gitignore）
docs/                  设计文档、计划、隐私清单、待补充清单
scripts/               构建/校验/图片脚本
```

## 内容维护约定

- 涉及真实学生信息的截图一律不上线（见 `docs/图片待确认清单.md`）
- 未校对的课程 `status: draft`，页面显示「内容校对中」
- 内容仅供集团内部学习交流
