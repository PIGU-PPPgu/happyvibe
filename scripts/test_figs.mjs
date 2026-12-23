// 课文线稿图（src/lib/figs.ts）的自测：正方体的展开图、各个截面预设是几边形、每种图意都画得出来、写错了会报错
// 用法：node scripts/test_figs.mjs；npm run verify 里会跑
import { build } from 'esbuild';

// 线稿模块是 TypeScript，先打包成一段脚本再导入
const packed = await build({
  stdin: { contents: "export * from './src/lib/figs'; export * from './src/lib/courseRender';", resolveDir: process.cwd() },
  bundle: true,
  minify: true,
  write: false,
  platform: 'node',
  format: 'esm',
  logLevel: 'silent',
});
const fig = await import(`data:text/javascript;base64,${Buffer.from(packed.outputFiles[0].text).toString('base64')}`);

const checks = [];
const check = (name, pass, detail = '') => checks.push({ name, pass, detail });
const near = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;

// ---------- 正方体的展开图 ----------
const nets = fig.cubeNets();
const classes = fig.cubeNetClasses();
const ofClass = (k) => classes.filter((c) => c === k).length;
check('正方体的展开图是 11 种', nets.length === 11, `${nets.length} 种`);
check('展开图各不相同', new Set(nets).size === nets.length);
check('1-4-1 型六种、2-3-1 型三种、2-2-2 和 3-3 各一种', ofClass('141') === 6 && ofClass('231') === 3 && ofClass('222') === 1 && ofClass('33') === 1, classes.join(' '));
for (const bad of ['111111', '111,111', '11111,1']) check(`一行太长或者 2×3 的方块折不成（${bad}）`, !nets.includes(bad));
for (const rows of nets) check(`每种展开图都是六个正方形（${rows}）`, rows.split(',').join('').split('1').length === 7);

// 写题目时靠这两个函数核对：一张方格图折不折得成、哪两块相对
const opposites = (rows) => {
  const f = fig.netFaces(rows);
  const out = [];
  f.forEach((a, i) => f.forEach((b, j) => {
    if (j > i && a.dot(b) < -0.99) out.push(`${i}${j}`);
  }));
  return out.sort().join(' ');
};
check('11 种展开图都折得成', nets.every((rows) => fig.netFolds(rows)));
for (const bad of ['111,111', '11111,1', '110,110,011', '101,111,010', '11,11,10,10']) check(`折不成的说折不成（${bad}）`, !fig.netFolds(bad));
check('1-4-1 型：上下两片相对，一行里隔一个的相对', opposites('0001,1111,0001') === '05 13 24');
check('每一种里每一块都恰好有一块相对', nets.every((rows) => /^[0-5]{2}( [0-5]{2}){2}$/.test(opposites(rows)) && new Set(opposites(rows).match(/\d/g)).size === 6));
// 有田字形（四个正方形拼成一个大正方形）的一定折不成，所以 11 种里一个都没有
const hasBlock = (rows) => rows.split(',').some((row, y, g) => [...row].some((c, x) => c === '1' && row[x + 1] === '1' && g[y + 1]?.[x] === '1' && g[y + 1]?.[x + 1] === '1'));
check('11 种展开图里没有田字形', nets.every((rows) => !hasBlock(rows)));

// ---------- 截面是几边形 ----------
const names = { cube: '正方体', box: '长方体', prism3: '三棱柱', prism6: '六棱柱', cylinder: '圆柱', cone: '圆锥', sphere: '球' };
const corners = { cube: { tri: 3, square: 4, rect: 4, penta: 5, hexa: 6 }, box: { rect: 4 }, prism3: { tri: 3, rect: 4 }, prism6: { hexa: 6, rect: 4 }, cylinder: { rect: 4 }, cone: { tri: 3 } };
for (const [id, cuts] of Object.entries(corners)) {
  for (const [cut, want] of Object.entries(cuts)) {
    const v = fig.sectionVertices(id, cut);
    check(`${names[id]}的 ${cut} 截面是 ${want} 边形`, v.length === want, `${v.length} 个顶点`);
  }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const sides = (v) => v.map((p, i) => dist(p, v[(i + 1) % v.length]));
const hex = fig.sectionVertices('cube', 'hexa');
// 预设为了让开顶点偏了一点点，边长和直角也跟着差百万分之一，容差放到万分之一
check('正方体的六边形截面六条边一样长（正六边形）', sides(hex).every((s) => near(s, sides(hex)[0], 1e-4)));
const sq = fig.sectionVertices('cube', 'square');
check('正方体的 square 截面四条边一样长', sides(sq).every((s) => near(s, sides(sq)[0], 1e-4)));
const rect = fig.sectionVertices('cube', 'rect');
const dots = rect.map((p, i) => {
  const a = rect[(i + 3) % 4], b = rect[(i + 1) % 4];
  return (a.x - p.x) * (b.x - p.x) + (a.y - p.y) * (b.y - p.y) + (a.z - p.z) * (b.z - p.z);
});
check('正方体的 rect 截面四个角都是直角', dots.every((d) => Math.abs(d) < 1e-4));

// 曲面的截面是一条闭合的曲线：核它离轴多远、落在哪个高度
const loops = [
  ['cylinder', 'circle', (p) => near(Math.hypot(p.x, p.z), 0.95) && near(p.y, 0.2)],
  ['cone', 'circle', (p) => near(Math.hypot(p.x, p.z), 1.05 * (1 - (-0.2 + 0.75) / 1.75)) && near(p.y, -0.2)],
  ['sphere', 'circle', (p) => near(Math.hypot(p.x, p.y - 0.3, p.z), Math.sqrt(1.15 ** 2 - 0.3 ** 2), 0.02)],
  // 斜截：截线贴在侧面上，够不着底面，也没有碰到顶点
  ['cylinder', 'ellipse', (p) => near(Math.hypot(p.x, p.z), 0.95, 0.01) && p.y > -0.8 && p.y < 0.8],
  ['cone', 'ellipse', (p) => near(Math.hypot(p.x, p.z), 1.05 * (1 - (p.y + 0.75) / 1.75), 0.01) && p.y > -0.75 + 0.1 && p.y < 1 - 0.1],
];
for (const [id, cut, on] of loops) {
  const v = fig.sectionVertices(id, cut);
  check(`${names[id]}的 ${cut} 截面是一条闭合曲线`, v.length >= 16 && dist(v[0], v[v.length - 1]) > 0.001, `${v.length} 个点`);
  check(`${names[id]}的 ${cut} 截线都落在曲面上`, v.every(on), v.map(on).filter((ok) => !ok).length + ' 个点不在面上');
}

// ---------- 每种图意都画得出来 ----------
const specs = [
  'solid name=prism6',
  'solid name=cube cut=hexa',
  'solid name=cylinder view=left cap=从左面看',
  'solid name=sphere',
  'net cube=11 mark=0,5',
  'net cube=6',
  'net rows=0100,1111,0010 labels=一,二,三,四,五,六',
  'net n=3 up=0 down=2 mark=u,d tag=side:侧面,up:底面,down:底面',
  'net n=5 up=0 down=1',
  'net cylinder tag=side:侧面',
  'net cone',
  'cubes stacks=21,11 nums=1',
  'cubes stacks=21,11 view=front',
  'cubes stacks=21,11 view=left',
  'cubes stacks=21,11 view=top nums=1',
  'shape rows=110,111,100',
  'shape nums=21,11',
];
for (const s of specs) {
  let html = '';
  let err = '';
  try {
    html = fig.figHtml(s);
  } catch (e) {
    err = e.message;
  }
  check(`画得出 ${s}`, !err && html.includes('<svg') && html.includes('viewBox=') && !/NaN|undefined|Infinity/.test(html), err);
}
const row = fig.figHtml('row', 'solid name=cube cap=正 方 体\nnet cube=1');
check('row 每行一张图，图注里可以有空格', (row.match(/co-fig-item/g) || []).length === 2 && row.includes('正 方 体'));

// ---------- 写错了要报错，不能悄悄画出一张错图 ----------
for (const bad of ['net cube=12', 'net cube=abc', 'net rows=012', 'net', 'solid name=ball', 'solid name=cube cut=ellipse', 'solid', 'cubes stacks=2x', 'cubes', 'shape', 'shape rows=1a0', 'fig', 'solid cube', 'row']) {
  let threw = false;
  try {
    fig.figHtml(bad);
  } catch {
    threw = true;
  }
  check(`写错了会报错：${bad || '（空）'}`, threw);
}

// ---------- 题目的选项带图 ----------
const z = fig.parseQuiz('q1', 'q: 哪个能折成正方体？\nA:\nfigA: net cube=1\nB: 十字形的\nfigB: net cube=6\nanswer: A\nwhy: 试一试。');
check('选项上的图和选项一一对应', z.figs.length === 2 && z.figs[0] === 'net cube=1' && z.figs[1] === 'net cube=6');
const q = fig.quizHtml(fig.parseQuiz('q2', 'q: 哪个是圆锥？\nA:\nfigA: solid name=cone\nB:\nfigB: solid name=cylinder\nanswer: A\nwhy: 试一试。'));
check('带图的选项画成了卡片', q.includes('co-opts has-figs') && (q.match(/co-opt has-fig/g) || []).length === 2 && q.includes('aria-label="选项 A"'));
const plain = fig.quizHtml(fig.parseQuiz('q3', 'q: 哪个是圆锥？\nA: 甲\nB: 乙\nanswer: A\nwhy: 试一试。'));
check('没有图的选项还是原样', !plain.includes('has-fig') && !plain.includes('<svg'));
let mixed = false;
try {
  fig.parseQuiz('q4', 'q: 混着写\nA:\nfigA: net cube=1\nB:\nanswer: A\nwhy: 试一试。');
} catch {
  mixed = true;
}
check('同一道题里，没有图的选项不写字就报错', mixed);
const all = fig.convertFences('<pre class="co-fence" data-lang="fig" data-meta="net cube=6 cap=第 6 种"><code></code></pre>');
check('fig 代码块换成了图', all.html.includes('co-fig-solo') && all.html.includes('第 6 种'));

// ---------- 报告 ----------
let failed = 0;
for (const c of checks) {
  if (!c.pass) failed++;
  console.log(`${c.pass ? '  ok' : 'FAIL'}  ${c.name}${c.pass || !c.detail ? '' : `：${c.detail}`}`);
}
console.log(`\n线稿自测：${checks.length - failed}/${checks.length} 通过`);
process.exit(failed ? 1 : 0);
