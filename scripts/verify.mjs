// 统一验收入口：一条命令跑完整套 harness（构建 → 闸门 → 预览图 → 无头自测），课页小件的三段排在最前
// 用法：npm run verify（全部）；--fast 跳过预览图重生成（只查现有图的新鲜度）
import { spawnSync } from 'node:child_process';

const fast = process.argv.includes('--fast');
const stages = [
  {
    name: '单文件构建',
    desc: 'esbuild 树摇打包 + 模板注入（港中深紫 UI / 检测引擎 / 键盘翻环节）',
    cmd: ['node', 'scripts/build_interactives.mjs'],
  },
  {
    name: '课页小件构建',
    desc: 'src/islands/<名>/ 打包成 public/islands/<名>.html（three.js 与 Pigou 样式全部内联，零外链）',
    cmd: ['node', 'scripts/build_islands.mjs'],
  },
  {
    name: '课页小件闸门',
    desc: '体积 / 零外链 / 无 emoji / title / 双主题 / 高度与主题消息 / 教材锚点真伪 / 产物新鲜度 / 课页引用',
    cmd: ['node', 'scripts/check_islands.mjs'],
  },
  {
    name: 'Skill 工坊校验',
    desc: '条目 schema / 分数与证据重算一致 / 检查单对齐 / 证据截图 / 技能包新鲜 / 无 emoji 与填充词',
    cmd: ['node', 'scripts/check_skills.mjs'],
  },
  {
    name: '工具箱校验',
    desc: '条目 schema / 进推荐的条目配齐截图、地址、依据、相关课程 / 名称不带括号 / 无 emoji 与填充词',
    cmd: ['node', 'scripts/check_tools.mjs'],
  },
  {
    name: 'Skill 实测台自测',
    desc: '提示拼装 / 运行计划 / 脚本可判定事实 / 评审解析 / 证据合成 / 命令行全流程',
    cmd: ['node', 'scripts/test_skilllab.mjs'],
  },
  ...(fast
    ? []
    : [{
        name: '卡片预览图',
        desc: '无头 Chrome 实拍每个资源首环节界面 → 720 宽 JPEG（资源库卡片用）',
        cmd: ['node', 'scripts/build_resource_previews.mjs'],
      }]),
  {
    name: '十二项产物闸门',
    desc: '体积 / 零外链 / 无 emoji / title / 全屏 / 双主题 / 教材锚点真伪 / 操作提示 / 预览新鲜度 / 交互绑定 / 上手引导',
    cmd: ['node', 'scripts/check_interactives.mjs'],
  },
  {
    name: '视觉闸门',
    desc: '截图取证（双主题×首末帧）+ 像素规则（非空白/双主题生效）+ 目检册新鲜度（过期即挡，provisional 显式列出）',
    cmd: ['node', 'scripts/visual_gate.mjs'],
  },
  {
    name: '课页小件自测',
    desc: '软件 WebGL 加载 ?selftest=1，深色、浅色、手机宽各一遍：报错 / 场景数量 / 点选 / 面板数字与场景同源',
    cmd: ['node', 'scripts/test_islands.mjs'],
  },
  {
    name: '课页线稿与记法自测',
    desc: '正方体的展开图是 11 种、四类的数目 / 各个截面预设是几边形 / 每种图意都画得出来、写错了会报错 / 选项带图 / 上标记法与公式段 / 每篇课文（草稿也算）渲染得出来、小件名带册章节',
    cmd: ['node', 'scripts/test_figs.mjs'],
  },
  {
    name: '课文代数核对',
    desc: '每篇课文里带等号的式子链逐节验等 / 选择题的四个选项逐个和期望的结果比 / 填空题的每种写法都等于算对的结果',
    cmd: ['node', 'scripts/check_lesson_math.mjs', '--all'],
  },
  {
    name: '开场视频闸门',
    desc: '配音齐不齐 / 讲解词没改过没重配 / 成片在、不超 24MB、能边下边播、时长对得上 / 课文引用',
    cmd: ['node', 'scripts/check_videos.mjs'],
  },
  {
    name: '无头自测 harness',
    desc: '真浏览器加载 ?selftest=1 深浅双主题：JS 零报错 / 场景断言 / 画布主体占比 / 教研契约 v2 / 检测作答流程',
    cmd: ['node', 'scripts/test_interactives.mjs'],
  },
];

console.log('happyvibe 资源验收 · ' + new Date().toISOString().slice(0, 16).replace('T', ' '));
for (let i = 0; i < stages.length; i++) {
  const st = stages[i];
  console.log(`\n[${i + 1}/${stages.length}] ${st.name} —— ${st.desc}`);
  const r = spawnSync(st.cmd[0], st.cmd.slice(1), { stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`\nverify: 第 ${i + 1} 阶段「${st.name}」未过，验收中止。`);
    process.exit(1);
  }
}
console.log('\nverify: 全链路通过。');
