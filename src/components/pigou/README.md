# Pigou UI 接入

界面组件、配色与交互统一用 Pigou UI（集团设计系统）。本目录是它在 Astro 站里的接法。

## 目录约定

- `<组件>/`：用 Skill 的 CLI 拉下来的组件包，上游原样，一个字不改。里面的 React 源码只当参照，不参与构建；`<组件>.css` 被同名的 Astro 组件逐字节引用；`.pigou-ui.json` 是清单，记着版本和每个文件的校验值。
- `<组件名>.astro`：同一组件的 Astro 版。标记与交互照上游重写，只移植用得到的部分，没移植的写在文件头。
- `tokens/themes.css`：上游设计变量（`--pg-*`），原样。`themes.css` 的校验值是 `2a97223e2023f9e6c946e1d4f76dd1daf94b73c5f55effba25fb9705018da6f4`。
- `../../styles/pigou.css`：本站接入层。上游只有浅色一组变量，深色主题的映射、阅读字号、站内全局样式的抵消都在这里；本站和上游的差别只写在这个文件。

当前接入：`card`、`badge`、`description-list`、`empty-state`、`navigation-menu`、`button`、`stepper`、`segmented-control`、`accordion`、`input`、`slider`（Pigou UI 0.1.0，tokens 0.2.0），用在推荐页、资源中心页头和数学同步课页。

两种用法：页面上直接写组件的地方用 `<组件名>.astro`；课文是构建时转出来的 HTML 字符串，提示卡、选择题、解答折叠这些在 `src/lib/courseRender.ts` 里照组件包的标记拼字符串，样式同样是逐字节引用组件包的 css。课页小件（`src/islands/`）在自己的 `style.css` 里 `@import` 组件包的 css，也照同一份标记写。

## 再接一个组件

组件库在维护者本机的 iCloud 里：`~/Library/Mobile Documents/com~apple~CloudDocs/pigou-ui`。动界面前先读它的 `skills/pigou-ui/SKILL.md`、`skills/pigou-ui/references/agent-design-contract.md` 和 `docs/unification-contract-20261118.md`。

```sh
cd "<组件库目录>"
node skills/pigou-ui/scripts/pigou-ui.mjs search "<用途>"
node skills/pigou-ui/scripts/pigou-ui.mjs show <id> --framework react --local
node skills/pigou-ui/scripts/pigou-ui.mjs pull <id> --framework react --local \
  --out <本目录>/<id> --record --adapter astro
```

拉下来后读 `<id>/<id>.tsx` 和 `Example.tsx`，在旁边写 `<组件名>.astro`，样式用 `import './<id>/<id>.css'` 引用。组件库目录不在这台机器上时说明情况，不要凭印象仿写。

## 升级

```sh
cd "<组件库目录>"
node skills/pigou-ui/scripts/pigou-ui.mjs diff <id> --local --out <本目录>/<id>
node skills/pigou-ui/scripts/pigou-ui.mjs update <id> --local --out <本目录>/<id>
```

`update` 只换仍与清单一致的文件。上游改了标记或交互时，对照新的 tsx 改 Astro 组件。

## 已知情况

- 上游的 `themes.css` 在 `:root` 下写的是浅色，深色主题的 `--pg-*` 是本站用大屏色板（`--pg-dashboard-*`）映射的。上游补了深色语义变量后，`pigou.css` 第 1 节可以撤。
- 上游按仪表盘定的字号是 10 到 13px，站规是大字号，`pigou.css` 第 2 节整体提了一档。
- 组件包里的 tsx 引用了 `react`，站里没有装。构建不碰它们；`astro check` 会对这些文件报找不到模块。
- 导航菜单的 `count`、卡片的 `media` 插槽是本站加的，上游没有。
