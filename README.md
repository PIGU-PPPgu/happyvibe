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
src/interactives/      教学交互资源源码（构建产物为单文件 HTML）
src/data/modules.ts    模块定义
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
