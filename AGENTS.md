# AGENTS.md — AI 协作说明

本仓库是 HappyVibe 数智学园（集团教师 AI 学习站），Astro 5 静态站，部署在 Cloudflare Pages（https://happyvibe.intelliedu.cc）。

## 给 AI 助手的必读规则

1. **做教程配图 / 录操作 GIF / 标注截图 / 发布更新** → 先读 `skills/tutorial-visuals/SKILL.md`，严格按其中流水线与视觉规范执行
2. **图表分工规则**：
   - **思维导图 / 路线图 / 全景图 → 用 Mermaid**。站内已支持渲染：markdown/页面里写 ` ```mermaid ` 代码块，页面引入 `src/components/Mermaid.astro` 即可（课程页按 `body.includes('```mermaid')` 按需加载）。主题跟随站内深浅色，写在 Mermaid.astro 的 themeVariables 里
   - **架构图 / 流程图 / 时序图 / 数据流图 → 用 archify**（`skills/archify/`，源自 github.com/tt-a1i/archify，MIT）：按 `skills/archify/SKILL.md` 写类型化 JSON → `node skills/archify/bin/archify.mjs validate <type> <json> --quality showcase` 全绿 → `deliver <type> <json> <输出.html> --quality showcase`。产物是单文件交互 HTML（动画 trace / 搜索 / 聚焦 / 演示模式 F），放 `public/interactives/`，页面用 iframe 嵌入并配「全屏打开」链接；引用路径去掉 `.html` 后缀（Pages 会 308 跳转）。`meta.locale` 用 `zh-CN`
   - 用户点名要哪种就用哪种，不重复造图
2.5 **做教学 3D/2D 交互资源（资源库）** → 先读 `skills/teaching-interactives/SKILL.md`，按其目录约定与验收命令执行；产物是单文件 HTML，验收 = 六项闸门（`npm run check:interactives`）+ 自测 harness（`node scripts/test_interactives.mjs`，可加 slug 跑单个）全过才算完成
2.6 **做 Skill 评测 / 往 Skill 工坊加技能 / 改评价标准** → 先读 `skills/skill-evaluation/SKILL.md`。没实测不出分；分数由脚本从记录的证据算出，并标明实测层级；`npm run check:skills` 不过不得提交。实测走后台对照，用 `scripts/skilllab.mjs`。SkillHub 上的技能只评不转，明确开源许可的才镜像
2.7 **设计或修改界面** → 统一用 Pigou UI 的组件、配色与交互。先读 `src/components/pigou/README.md`，按它的步骤搜组件、拉组件、写 Astro 版；颜色、间距、圆角、阴影、动效只用 `--pg-*` 变量，本站和上游的差别只写在 `src/styles/pigou.css`。做完实际运行页面，检查布局、交互和移动端效果
2.8 **做教材同步课（数学课页）** → 先在 `src/data/courses.ts` 对目录，写法见 README「怎么加一节教材同步课」和「课页里的小件」。一节一节做：先写教学设计，再写正文和动手件，不批量套模板。验收 = `npm run build` + 课页从上到下点一遍 + `npm run check:islands && npm run test:islands` + 深浅色与手机宽截图亲眼看
2.9 **做课页的开场视频** → 先写分镜和讲解词（`src/videos/<名>/video.json`），再写画面；出片前后都要抽帧亲眼看。配音是机器合成的，AI 听不了，上线前要有人听过。命令和约定见 README「课页的开场视频」
3. 课程内容在 `src/content/lessons/<模块>/<课>.md`，规范见 README「怎么加一节新课」；教材同步课课文在 `src/content/courses/<册>/<章>-<节>.md`，动手小件在 `src/islands/`；教学资源条目在 `src/content/resources/<学科>/<名>.md`，规范见 README「怎么加一条教学资源」；Skill 工坊条目在 `src/content/skills/<slug>.md`，镜像的技能源码在 `src/skills/<slug>/`（上游原样，不改一字）
4. 所有视觉产出遵循：傻瓜式步骤（精确到按钮）、图文并茂、无 emoji、大字号、隐私安全（真实学生信息不上线）
5. **文风红线（AI-isms 清单）**——以下模式一律禁止，出现即重写：
   - 按钮/导航/标题后加解释性括号（如「比赛专区（报名截止）」→ 只写「比赛专区」）
   - 填充词：扫码即得 / 一键直达 / 今天学今天用 / 轻松搞定 / 一看就会
   - 替读者下结论（「这就是满分答案」「堪称完美」）——事实说完就停
   - 三段式排比、强行升华的结尾、「值得注意的是」开头
   - 解释只出现在正文段落里；按钮/标题/导航/徽章 = 干净的名字
6. 每次内容改动收尾必须：`npm run build` → `npx wrangler pages deploy dist --project-name=happyvibe`（带 CF 环境变量）→ curl 线上 URL 验证 → git commit

## 关键脚本

| 脚本 | 用途 |
|---|---|
| `scripts/build_interactives.mjs` / `check_interactives.mjs` | 教学交互资源单文件构建与六项质量闸门（体积/零外链/无 emoji/双主题/title/全屏） |
| `scripts/build_islands.mjs` / `check_islands.mjs` / `test_islands.mjs` | 课页小件：单文件构建、闸门（体积/零外链/双主题/高度与主题消息/教材锚点/课页引用）、软件 WebGL 自测 |
| `scripts/lesson_video.py` / `check_videos.mjs` | 课页开场视频：配音（edge-tts）、抽帧看分镜、逐帧渲染成片；闸门（配音齐、成片不超限不比源码旧、时长对得上、课文引用） |
| `scripts/check_lesson_math.py` / `.mjs` | 课文代数核对（`npm run check:math`）：带等号的式子链逐节验等；选择题、填空题按 `scripts/lesson-math/<课文>.json` 里的期望逐项核对（sympy，包装脚本自己找装了 sympy 的 python） |
| `scripts/build_resource_previews.mjs` | 资源卡片预览图生成（无头截图到 public/previews/）；交互资源内容改动后必须重跑，否则资源库卡片是旧界面 |
| `scripts/verify.mjs` | 统一验收入口（`npm run verify`）：构建 → 预览图 → 十二项闸门 → 双主题无头自测，一条命令全链路，任一环失败即中止 |
| `scripts/audit_skill.mjs` / `check_skills.mjs` / `score_skill.mjs` / `build_skill_packages.mjs` | Skill 工坊：技能静态审查 / 条目校验 / 按证据算分 / 打技能包（规则见 `skills/skill-evaluation/SKILL.md`） |
| `scripts/skilllab.mjs` / `test_skilllab.mjs` | Skill 实测台：排计划、出提示、收产出、出评审、合成条目、出报告；自测用 `npm run test:skilllab` |
| `scripts/check_links.mjs` | 构建后站内链接巡检，列出 404（2026-11-24 基线 38 处遗留坏链，不得新增） |
| `scripts/make_tutorial_gif.py` | 教程 GIF 加工（聚焦放大/波纹/高亮/字幕条）+ 静态图红框箭头标注（annotate） |
| `scripts/build_material_packs.py` | 15 学科材料包生成（含二维码，MATERIALS_BASE_URL 可换域名） |
| `scripts/build_m0_visuals.py` / `build_teaching_visuals.py` | 教学示意图生成（紫金风格） |
| `scripts/new_interactive.mjs` | 脚手架：课题+锚点（先校验）→ 资源薄壳+spec+教学设计骨架（harness v2 入口） |
| `scripts/ship.mjs` | 一键发布：verify→build→deploy(CDN 重试)→字节级验证→commit/push 双端确认 |
| `scripts/extract_ppt.py` / `contact_sheet.py` / `build_lesson_images.mjs` | PPT 图片提取/审阅/压缩 |

## 站点事实

- 正式地址：https://happyvibe.intelliedu.cc（Cloudflare Pages，项目名 happyvibe，主分支 main 自动为生产）
- 本地开发：`npm run dev`；构建：`npm run build`（含 Pagefind 索引）
- 搜索/进度/主题切换均为零依赖原生实现，改动前读 `src/lib/progress.ts` 与 `src/styles/tokens.css`（浅色主题变量在 `:root[data-theme='light']`）
- 版心不设上限：`.container` 在宽屏下占满，只留两边的 `--gutter`（32 到 64px）。通篇要读的页面（关于、痛点、比赛专区、脚本工坊、Skill 详情、评估报告、课页）各自写 `max-width`，靠 `.container` 的自动外边距居中；新页面不要再给 `.container` 加上限。课页在 1600px 以上左边多一栏「本模块的课」；数学同步课的课页在 1600px 以上也放开版心：左边本册目录、中间正文（最宽 1040）、右边「本页目录」跟着滚动高亮，一册的目录页章卡排三栏（写在 `src/styles/course.css` 最后一节）。宽屏上两边不要留大片空白，新的阅读页照这个来
- 资源中心四个板块各有固定地址，不得改：推荐 `/picks/`、课件 `/resources/`、Skill 工坊 `/skills/`、工具箱 `/toolbox/`；入口页共用 `src/components/ResourceHubHeader.astro`，顶栏导航只保留「资源中心」一项
- Skill 测评报告页 `/skills/eval-report/` 读 `src/data/skill-eval-report.json`，由 `node scripts/skilllab.mjs report <批次>` 生成；没有批次时只显示一句说明
- archify 产物的查看器支持 `?embed=1&theme=light|dark`（嵌入模式、跟随站点主题）；嵌入时画布越窄字越大，画布宽度不能小于校验器给的下限
