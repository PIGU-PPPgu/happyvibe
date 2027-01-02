// 课文线稿图（src/lib/figs.ts）和课页记法的自测：正方体的展开图、各个截面预设是几边形、每种图意都画得出来、写错了会报错；
// 题目的选项带图；上标记法（x^2、a^{m+n}）和公式段
// 用法：node scripts/test_figs.mjs；npm run verify 里会跑
import { build } from 'esbuild';

// 这几个模块是 TypeScript，先打包成一段脚本再导入
const packed = await build({
  stdin: { contents: "export * from './src/lib/figs'; export * from './src/lib/courseRender'; export * from './src/lib/sup'; export * from './src/data/courses';", resolveDir: process.cwd() },
  bundle: true,
  minify: true,
  write: false,
  platform: 'node',
  format: 'esm',
  logLevel: 'silent',
  // 线稿、小件、视频的地址都带着站点 base，这里不在 Astro 里跑，按根域名给一个
  define: { 'import.meta.env': '{"BASE_URL":"/"}' },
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
  'rect w=2b,3a h=a,3b names=A,B,C,D all=1',
  'rect w=2b h=a names=A',
  'rect w=x:0.6,a−2x:3.6,x:0.6 h=x:0.6,b−2x:2.4,x:0.6 names=-,-,-,-,画面,-,-,-,- fill=4 hollow=1',
  'rect w=b−c,c h=a names=-,C hollow=1 all=1 wtotal=b',
  'plane pts=A:-2,1;B:2,-1;C:0.3,2;D:-0.3,-2;O:0,0,lb@22 lines=AB;CD angs=1:DOB:14;2:AOC:14;3:COB:14;4:AOD:14 cap=两条直线相交',
  'plane pts=A:-2,0;B:2,0;C:0,2;D:0,-2;O:0,0,rb lines=AB;CD rights=AOC',
  'plane grid=6x4 pts=O:0,0;B:3,0;D:0,2;A:-2,1;C:1,3 segs=OB;OD;OA;OC',
  'plane grid=6x4@0,-1 pts=P:1,1;A:2,0;B:0,0 lines=AB segs=~PB;PA rights=APB',
  'plane pts=D:-2,0;C:2,0;O:0,0,rb@16;A:-1.3,-2;B:1.3,-2;N:0,-2 lines=DC;ON segs=OA;OB angs=1:DOA:12;2:BOC:12;3:AON:22;4:NOB:22 fill=1 txt=l:2.4,0.3;m:-2.4,-0.3',
  'plane pts=O:0,0;D:0,-2;B:2,-1 segs=OD;OB angs=1:DOB:20:cw+fill hide=O',
  'plane dots=6x4 pts=A:-3,1;B:-1,-1;C:3,-1;D:1,1;E:-2,2;F:-2,-2;G:2,2;H:2,-2 hide=A,B,C,D,E,F,G,H segs=*AB;*CD;EF;GH;EH pars=AB;CD pard=EH;GH cap=点阵里互相平行的线段',
  'plane pts=A:-2,0;B:2,0;C:-2,1;D:2,1;E:-2,-1;F:2,-1 hide=A,B,C,D,E,F lines=AB;CD;EF pars=AB@0.25;CD pard=EF',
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

// ---------- 平面图：相交线、垂线（_shared/plane.js，和闯关小件的题图是同一份画法）----------
const cross = fig.figHtml('plane pts=A:-2,1;B:2,-1;C:0.3,2;D:-0.3,-2;O:0,0,lb@22 lines=AB;CD angs=1:DOB:14;2:AOC:14;3:COB:14;4:AOD:14');
check(
  'plane：两条直线、四段弧、五个点、角的名字和点的名字都画上了',
  (cross.match(/class="se"/g) || []).length === 2 && (cross.match(/class="sa"/g) || []).length === 4 && (cross.match(/class="sd"/g) || []).length === 5 && ['>1<', '>2<', '>3<', '>4<', '>A<', '>B<', '>C<', '>D<', '>O<'].every((t) => cross.includes(t)),
);
const strokes = (html, cls) => [...html.matchAll(new RegExp(`<polyline points="([^"]+)" class="${cls}"/>`, 'g'))].map((m) => m[1].split(' ').map((pt) => pt.split(',').map(Number)));
const low = strokes(fig.figHtml('plane pts=O:0,0;D:0,-2;B:2,-1 hide=O segs=OD;OB angs=1:DOB:20'), 'sa')[0];
check('plane：角取小于 180° 的那一边（∠DOB 的弧全在 O 的右下方）', low.length >= 8 && low.every(([x, y]) => x >= -0.01 && y > 0), JSON.stringify(low.slice(0, 3)));
// 从 OB 转到 OC，短的那一边是顺时针：弧不能绕一大圈
const back = strokes(fig.figHtml('plane pts=O:0,0;C:0,-2;B:2,-1 hide=O segs=OC;OB angs=1:BOC:20'), 'sa')[0];
check('plane：短的那一边是顺时针时也取短的那一边（∠BOC 的弧全在 O 的右下方、不到四分之一圈）', back.length >= 8 && back.length <= 16 && back.every(([x, y]) => x > -0.01 && y > -0.01), `${back.length} 个点`);
const round = strokes(fig.figHtml('plane pts=O:0,0;D:0,-2;B:2,-1 hide=O segs=OD;OB angs=1:DOB:20:cw'), 'sa')[0];
check('plane：写了 cw 就从 OD 起顺时针转一大圈到 OB', round.length > 40 && round.some(([, y]) => y < -10) && round.every(([x]) => x <= 20.01), `${round.length} 个点`);
const marks = strokes(fig.figHtml('plane pts=A:-2,0;B:2,0;C:0,2;D:0,-2;O:0,0 hide=O lines=AB;CD rights=AOC;BOD'), 'sa');
check(
  'plane：直角标记是边长 9 的小正方形的一角，两条边互相垂直',
  marks.length === 2 && marks.every(([p, q, r]) => near(Math.hypot(q[0] - p[0], q[1] - p[1]), 9) && near(Math.hypot(r[0] - q[0], r[1] - q[1]), 9) && near((p[0] - q[0]) * (r[0] - q[0]) + (p[1] - q[1]) * (r[1] - q[1]), 0)),
);
const label = (html, ch) => [...html.matchAll(new RegExp(`<text x="([-\\d.]+)" y="([-\\d.]+)" text-anchor="(\\w+)" class="st">${ch}</text>`, 'g'))].map((m) => m.slice(1).map((v, i) => (i < 2 ? Number(v) : v)));
const sided = fig.figHtml('plane pts=O:0,0,lb@22;A:2,0;B:-2,0;C:0,2 hide= segs=OA;OB;OC');
const [ox, oy, oa] = label(sided, 'O')[0];
// 记的是字的起点，字宽 8.4、高 15：换回名字中心离点多远
const od = Math.hypot(ox + (oa === 'end' ? 4.2 : 0), oy - 5.4);
check('plane：点的名字按写的方向写（O 写在左下，离点 22）', ox < 0 && oy > 0 && near(od - 22, 0, 0.1), `${ox},${oy} 离点 ${od.toFixed(1)}`);
const ends = fig.figHtml('plane pts=A:-2,0.5;B:2,-0.5;C:0,2;D:0,-2;O:0,0,rb lines=AB;CD');
const [ax] = label(ends, 'A')[0];
const [cx, cy] = label(ends, 'C')[0];
check('plane：线头上的点，名字顺着线写到线头外头（A 在左端的外侧，C 在上端的外侧）', ax < -2 * 30 + 1 && cy < -2 * 30 + 1, `${ax},${cy}`);
const paper = fig.figHtml('plane grid=6x4 pts=O:0,0;B:3,0;D:0,2 segs=OB;OD');
check('plane：方格纸 6 列 4 行是 7 条竖线、5 条横线', (paper.match(/class="sl" opacity="0.55"/g) || []).length === 12 && (paper.match(/<line /g) || []).length === 12);
const dash = fig.figHtml('plane pts=P:1,1;A:2,0;B:0,0 segs=AB;~PB;PA');
check('plane：线段前加 ~ 画成虚线', (dash.match(/class="sh"/g) || []).length === 1 && (dash.match(/class="se"/g) || []).length === 2);
const bare = fig.figHtml('plane pts=U:-2,0;V:2,0 hide=U,V lines=UV txt=l:2.3,0.25');
check('plane：只被直线用到的点不写名字时连点也不画，直线上没有多余的点', !bare.includes('class="sd"') && bare.includes('>l<'));
const thick = fig.figHtml('plane pts=T:0,0;R:0,1 segs=*TR;~TR');
check('plane：线段前加 * 画成粗线，加 ~ 画成虚线', (thick.match(/class="sb"/g) || []).length === 1 && (thick.match(/class="sh"/g) || []).length === 1);
const painted = fig.figHtml('plane pts=O:0,0;D:0,-2;B:2,-1 hide=O segs=OD;OB angs=1:DOB:20:fill');
check('plane：fill 把角涂上色，弧照样画', (painted.match(/class="sm"/g) || []).length === 1 && (painted.match(/class="sa"/g) || []).length === 1);
const lattice = fig.figHtml('plane dots=6x4 pts=O:0,0;B:3,0;D:0,2 segs=OB;OD');
check('plane：点阵 6 列 4 行是 7×5 = 35 个点', (lattice.match(/<circle [^>]*class="sd" opacity="0.65"\/>/g) || []).length === 35);
const unmarked = fig.figHtml('plane pts=O:0,0;A:1,0;B:0,1 hide=O segs=OA;OB angs=1:AOB:14 nodots=O,A,B');
check('plane：nodots 里的点连点也不画，线和角照样画', !unmarked.includes('class="sd"') && (unmarked.match(/class="se"/g) || []).length === 2 && unmarked.includes('class="sa"'));
const arrows = strokes(fig.figHtml('plane pts=A:-2,0;B:2,0;C:-2,1;D:2,1;E:-2,-1;F:2,-1 hide=A,B,C,D,E,F lines=AB;CD;EF pars=AB@0.25;CD pard=EF'), 'sa');
// 一个单位 30 像素：AB@0.25 的箭头尖端在 x = −30；两个箭头的第二个往回挪 10 像素
check(
  'plane：平行记号 pars 一个箭头、pard 两个箭头，尖端在线上、指着从 A 到 B 的方向',
  arrows.length === 4 && arrows.every((s) => s.length === 3) && near(arrows[0][1][0], -30) && near(arrows[0][1][1], 0) && near(arrows[0][0][1], -arrows[0][2][1]) && near(arrows[3][1][0] + 10, arrows[2][1][0]),
  JSON.stringify(arrows),
);
check('row 每行一张图，图注里可以有空格', (row.match(/co-fig-item/g) || []).length === 2 && row.includes('正 方 体'));

// ---------- 尺规作图用的：带撇的点名、过两点的弧、等长的记号（一个单位 40 像素，弧的半径写 40，正好经过离圆心一个单位的点） ----------
const compass = fig.figHtml('plane pts=O:0,0;A:2.4,0;B:1.4,1.667;C:1,0;D:0.6428,0.766;O′:3.6,0;A′:6,0;C′:4.6,0;E:4.2428,0.766 U=40 hide=E segs=OA;OB;O′A′ angs=:COD:40;:C′O′E:40 ticks=OC;O′C′ ticks2=CD');
const compassArcs = strokes(compass, 'sa');
const ticksOf = (html) => [...html.matchAll(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)" class="sa"\/>/g)].map((m) => m.slice(1).map(Number));
const compassTicks = ticksOf(compass);
check('plane：点名可以带撇（O′、C′），名字照写', compass.includes('>O′<') && compass.includes('>C′<') && label(compass, 'O′').length === 1);
check(
  'plane：不写名字的弧只画弧、不写度数；半径 40 的弧经过离圆心一个单位的点',
  compassArcs.length === 2 && !compass.includes('class="sn"') && compassArcs[0].every(([x, y]) => near(Math.hypot(x, y), 40, 0.05)) && compassArcs[1].every(([x, y]) => near(Math.hypot(x - 144, y), 40, 0.05)),
  JSON.stringify(compassArcs[0].slice(0, 2)),
);
const tickMid = (t) => [(t[0] + t[2]) / 2, (t[1] + t[3]) / 2];
const cdMid = [(40 + 25.712) / 2, -15.32];
check(
  'plane：ticks 一道短横、ticks2 两道，都在线段中点、和线段垂直',
  compassTicks.length === 4 &&
    near(compassTicks[0][0], 20, 0.05) &&
    near(compassTicks[0][1] + compassTicks[0][3], 0) &&
    near(compassTicks[0][2] - compassTicks[0][0], 0) &&
    near(Math.hypot(tickMid(compassTicks[2])[0] - tickMid(compassTicks[3])[0], tickMid(compassTicks[2])[1] - tickMid(compassTicks[3])[1]), 6, 0.05) &&
    near((tickMid(compassTicks[2])[0] + tickMid(compassTicks[3])[0]) / 2, cdMid[0], 0.05) &&
    near((tickMid(compassTicks[2])[1] + tickMid(compassTicks[3])[1]) / 2, cdMid[1], 0.05),
  JSON.stringify(compassTicks.map(tickMid)),
);

// ---------- 边长是代数式的长方形 ----------
const yard = fig.figHtml('rect w=2b,3a h=a,3b names=A,B,C,D all=1 cap=操场');
check(
  'rect：四格、四个名字、各段的长、整条边的长都画上了',
  (yard.match(/class="sq"/g) || []).length === 4 && ['>A<', '>B<', '>C<', '>D<', '>2b<', '>3a<', '>a<', '>3b<', '>2b+3a<', '>a+3b<'].every((t) => yard.includes(t)),
);
const frame = fig.figHtml('rect w=x:0.5,a−2x:3,x:0.5 h=x:0.5,b−2x:2,x:0.5 names=-,-,-,-,P,-,-,-,- fill=4 hollow=1');
check('rect：hollow 时没涂色的格子只画线，涂色的那一格是面', (frame.match(/class="se"/g) || []).length === 8 && (frame.match(/class="sm"/g) || []).length === 1 && frame.includes('>a−2x<') && frame.includes('>P<'));
const sup = fig.figHtml('rect w=a^2:2 h=b^{m+n} names=3a^2b');
check('rect：名字和边长里的上标画成上标', sup.includes('<tspan dy=') && sup.includes('>2</tspan><tspan dy=') && sup.includes('>m+n</tspan>') && !sup.includes('a^2') && !sup.includes('^{'));
const cut = fig.figHtml('rect w=b−c,c h=a names=-,C hollow=1 all=1 wtotal=b');
check('rect：边上有带减号的段时，整条边的长按 wtotal 写', cut.includes('>b<') && cut.includes('>b−c<') && !cut.includes('b−c+c'));

// ---------- 写错了要报错，不能悄悄画出一张错图 ----------
for (const bad of [
  'net cube=12', 'net cube=abc', 'net rows=012', 'net', 'solid name=ball', 'solid name=cube cut=ellipse', 'solid', 'cubes stacks=2x', 'cubes', 'shape', 'shape rows=1a0', 'fig', 'solid cube', 'row', 'rect', 'rect w=2b', 'rect w=2b h=a names=A,B', 'rect w=2b,3a h=a names=A', 'rect w=2b:0 h=a', 'rect w=2b:x h=a', 'rect w= h=a', 'rect w=b−c,c h=a all=1',
  'plane', 'plane lines=AB', 'plane pts=A:0,0;B:1,0 lines=AC', 'plane pts=A:0,0;B:1,0 lines=ABB', 'plane pts=A:0,0;B:1,0 lines=AB segs=ABA', 'plane pts=A:0,0;B:1,0 rights=OAB',
  // 转盘的格数和颜色对不上、圆心角加起来不是 360°、骰子写了 1 到 6 以外的点数、口袋的小字和口袋对不上：都要报错
  'wheel', 'wheel n=12 order=红,黄', 'wheel order=红,,黄', 'wheel parts=红:60,黄:100', 'wheel parts=红:0,黄:300', 'wheel parts=60,黄:300', 'wheel order=红,黄 grid=x', 'wheel order=红,黄 ptr=1 grid=1', 'dice faces=7', 'dice faces=abc', 'bags', 'bags items=a|,b|c', 'bags items=a|b caps=(1),(2)', 'wheel order=红,黄 随便',
  // 直角标记的两边不垂直、角的两边重合：图画出来就是错的，要报错
  'plane pts=O:0,0;A:1,0;B:1,1 rights=AOB', 'plane pts=O:0,0;A:1,0;B:2,0 angs=1:AOB:14', 'plane pts=O:0,0;A:1,0;B:2,0 angs=1:AB:14',
  'plane pts=A:0,0;B:x,0', 'plane pts=A:0,0;A:1,0', 'plane pts=AA:0,0', 'plane grid=ax4 pts=A:0,0', 'plane grid=6x4', 'plane pts=A:0,0;B:1,0 angs=1:AOB:14:diag', 'plane pts=A:0,0;B:1,0 angs=1:AOB:x', 'plane pts=A:0,0;B:1,0 txt=a:x,1', 'plane pts=A:0,0;B:1,0 txt=a:1,1:left', 'plane pts=A:0,0;B:1,0 segs=~~AB', 'plane pts=A:0,0,cc@2;B:1,0', 'plane pts=A:0,0;B:1,0 U=0',
  // 点阵的行列、平行记号的位置和点名写错了都要报错
  'plane pts=A:0,0;B:1,0 dots=6x', 'plane pts=A:0,0;B:1,0 dots=ax4', 'plane pts=A:0,0;B:1,0 dots=0x4', 'plane pts=A:0,0;B:1,0 pars=AB@1', 'plane pts=A:0,0;B:1,0 pars=AB@1.2', 'plane pts=A:0,0;B:1,0 pars=ABC', 'plane pts=A:0,0;B:1,0 pars=AA', 'plane pts=A:0,0;B:1,0 pars=AC', 'plane pts=A:0,0;B:1,0 pard=AB@x',
  // 带撇的点名只认「一个字母加撇」；等长记号的位置、点名写错了都要报错
  'plane pts=OA:0,0', 'plane pts=O′′′:0,0', 'plane pts=A:0,0;B:1,0;C:0,1 ticks=AB@1.2', 'plane pts=A:0,0;B:1,0;C:0,1 ticks=ABC', 'plane pts=A:0,0;B:1,0;C:0,1 ticks=AD', 'plane pts=A:0,0;B:1,0;C:0,1 ticks2=AA',
]) {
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

// ---------- 转盘、骰子、口袋（_shared/chance.js，概率初步起用） ----------
const wheel = fig.figHtml('wheel n=12 order=黄,-,绿,-,绿,-,绿,-,绿,红,黄,- ptr=1 cap=图 3-1');
const count = (html, cls) => (html.match(new RegExp(`class="${cls}"`, 'g')) || []).length;
check('等分的转盘：十二格各一块，黄 2、绿 4、红 1、空 5，每格里写自己的名字', count(wheel, 'sw sw-y') === 2 && count(wheel, 'sw sw-g') === 4 && count(wheel, 'sw sw-r') === 1 && count(wheel, 'sw sw-n') === 5 && count(wheel, 'sw-t') === 7 && wheel.includes('>黄<') && wheel.includes('sw-ptr') && wheel.includes('aria-label="图 3-1"'), [count(wheel, 'sw sw-y'), count(wheel, 'sw sw-g'), count(wheel, 'sw sw-r'), count(wheel, 'sw sw-n'), count(wheel, 'sw-t')].join());
const part = fig.figHtml('wheel parts=黄:120,白:180,红:60 grid=12');
check('不等分的转盘：三个区域各一块，名字各写一次，等分的虚线十二道', count(part, 'sw sw-y') === 1 && count(part, 'sw sw-w') === 1 && count(part, 'sw sw-r') === 1 && count(part, 'sw-t') === 3 && count(part, 'sw-grid') === 12 && part.includes('sw-w') && !part.includes('>空<'), [count(part, 'sw sw-y'), count(part, 'sw sw-w'), count(part, 'sw sw-r'), count(part, 'sw-t'), count(part, 'sw-grid')].join());
const blank = fig.figHtml('wheel order=红,-,黄');
check('写 - 的格子不写字', count(blank, 'sw-t') === 2 && !blank.includes('>-<'), blank);
const dice = fig.figHtml('dice faces=1,2,3,4,5,6 mark=5,6');
check('一排六个骰子面：5、6 两面涂色，点数 1 到 6 分别画 1 到 6 个点', count(dice, 'sm') === 2 && count(dice, 'sq') === 4 && count(dice, 'sd') === 21, `${count(dice, 'sm')} ${count(dice, 'sq')} ${count(dice, 'sd')}`);
const bags = fig.figHtml('bags items=0个红球|10个白球,2个红球|8个白球 caps=(1),(2)');
check('两个口袋：各写两行字，下面各有一个小字', count(bags, 'sq') === 4 && count(bags, 'sw-bt') === 4 && bags.includes('>(1)<') && bags.includes('>(2)<') && bags.includes('10个白球'), String(count(bags, 'sq')));
const optWheel = fig.quizHtml(fig.parseQuiz('q9', 'q: 哪个转盘停在红色的可能性最大？\nA:\nfigA: wheel order=红,红\nB:\nfigB: wheel order=红,黄\nanswer: A\nwhy: 试一试。'));
check('选项上能带转盘', (optWheel.match(/class="sw sw-/g) || []).length === 4 && optWheel.includes('co-opts has-figs'));

// ---------- 瓶盖、硬币、折线统计图（第三章第 2 节起用） ----------
for (const bad of ['cap', 'cap up=-', 'coin', 'coin down=-', 'freq', 'freq n=40,80 vals=0.5', 'freq n=40 vals=0.5,0.6', 'freq n=80,40 vals=0.5,0.6', 'freq n=40 vals=1.2', 'freq n=40 vals=0.5 xmax=20', 'freq n=40,80 vals=0.5,0.6 upto=3', 'freq n=40,80 vals=0.5,0.6 upto=-1', 'freq n=40,80 vals=0.5,0.6 upto=4', 'freq n=40 vals=0.5 mark=2', 'freq n=40 vals=0.5 ref=2', 'freq n=40 vals=0.5 ticks=99']) {
  let threw = false;
  try {
    fig.figHtml(bad);
  } catch {
    threw = true;
  }
  check(`写错了会报错：${bad}`, threw);
}
const capFig = fig.figHtml('cap up=盖口向上 down=盖口向下');
check('两个瓶盖：盖口向上有一个深色的里侧，盖口向下是顶面，名字各写一次', count(capFig, 'sq sw-y2') === 1 && count(capFig, 'sw-rim sw-thin') === 1 && count(capFig, 'sq sw-y') === 4 && capFig.includes('>盖口向上<') && capFig.includes('>盖口向下<'), [count(capFig, 'sq sw-y2'), count(capFig, 'sw-rim sw-thin'), count(capFig, 'sq sw-y')].join());
const coinFig = fig.figHtml('coin up=正面朝上 down=正面朝下');
check('两枚硬币：正面朝上写 1，正面朝下是七个点', coinFig.includes('>1<') && count(coinFig, 'sd') === 7 && coinFig.includes('>正面朝上<') && coinFig.includes('>正面朝下<'), count(coinFig, 'sd'));
const fr = fig.figHtml('freq n=40,80,120 vals=0.5,0.7,0.6 ref=0.6 xlabel=试验总次数 ylabel=盖口向上的频率');
check('折线图：三个点在各自的位置上，一条 0.6 的虚线，两根轴的名字，五道横虚线', fr.includes('points="132.67,102 225.33,66.8 318,84.4"') && fr.includes('x1="40" y1="84.4" x2="318" y2="84.4" class="sw-ref"') && fr.includes('>试验总次数<') && fr.includes('>盖口向上的频率<') && count(fr, 'sw-grid') === 5 && count(fr, 'sd') === 5, fr.slice(fr.indexOf('polyline') - 60, fr.indexOf('polyline') + 80));
const fr2 = fig.figHtml('freq n=40,80,120 vals=0.5,0.7,0.6 upto=2 mark=1 labels=1,2 ticks=40,120 xmax=160');
check('只画前两个点：折线只有两个坐标，第一个点涂色，两个点旁边写了数值，刻度只写 40 和 120', count(fr2, 'sm') === 1 && fr2.includes('>0.5<') && fr2.includes('>0.7<') && fr2.includes('x="248.5"') && fr2.includes('points="109.5,102 179,66.8"') && !fr2.includes('>80<'), fr2.slice(fr.indexOf('polyline') - 10, fr2.indexOf('polyline') + 70));

// ---------- 一排球、圆心角、扫雷棋盘（第三章第 3 节起用） ----------
for (const bad of ['balls', 'balls items=1,2,3', 'balls items=1:红,2:白 mark=3', 'balls items=1:红,2:白 caps=甲', 'mines n=2', 'mines n=9 at=10,1', 'wheel parts=红:120,白:240 deg=3', 'wheel parts=红:120,白:240 deg=0', 'wheel parts=红:120,白:240 div=400']) {
  let threw = false;
  try {
    fig.figHtml(bad);
  } catch {
    threw = true;
  }
  check(`写错了会报错：${bad}`, threw);
}
const bl = fig.figHtml('balls items=1:红,2:红,3:白,4:白,5:白 mark=1,2 caps=1号球,2号球,3号球,4号球,5号球');
check('一排球：五个球各写号码和名字，两个红的三个白的涂色，前两个套一圈', count(bl, 'sw-r') === 2 && count(bl, 'sw-w') === 3 && count(bl, 'sw-rim') === 5 && count(bl, 'sw-t') === 5 && count(bl, 'sw-mark') === 2 && bl.includes('>1号球<') && bl.includes('>5<'), [count(bl, 'sw-r'), count(bl, 'sw-w'), count(bl, 'sw-rim'), count(bl, 'sw-t'), count(bl, 'sw-mark')].join());
const bl0 = fig.figHtml('balls items=1:-,2:-,3:-,4:-,5:- mark=1,2,3');
check('不涂色的五个球：号码跟着主题的墨色走，前三个套一圈，没有涂色的球', count(bl0, 'sw-bt') === 5 && count(bl0, 'sw-t') === 0 && count(bl0, 'sw-mark') === 3 && count(bl0, 'sw-r') === 0 && count(bl0, 'sw-w') === 0, [count(bl0, 'sw-bt'), count(bl0, 'sw-t'), count(bl0, 'sw-mark')].join());
const bl2 = fig.figHtml('balls items=-:红,-:红,-:白,-:白,-:白');
check('不编号的球：不写数字，红 2 白 3', !bl2.includes('>-<') && count(bl2, 'sw-r') === 2 && count(bl2, 'sw-w') === 3 && count(bl2, 'sw-t') === 0 && count(bl2, 'sw-bt') === 0, bl2);
const bl3 = fig.figHtml('balls items=1:红,2:红,3:白,4:白,5:白 mark=1,2 caps=1号球,2号球,3号球,4号球,5号球');
check('编了号的红球白球：号码用固定的深色，前两个套一圈', count(bl3, 'sw-t') === 5 && count(bl3, 'sw-r') === 2 && count(bl3, 'sw-w') === 3 && count(bl3, 'sw-mark') === 2 && bl3.includes('>1号球<'), [count(bl3, 'sw-t'), count(bl3, 'sw-r'), count(bl3, 'sw-w'), count(bl3, 'sw-mark')].join());
const deg = fig.figHtml('wheel parts=红:120,白:240 deg=1 ptr=1');
check('转盘的圆心角：红区域画一段弧、两条半径，写 120°，指针照画', count(deg, 'sw-arc') === 1 && count(deg, 'sw sw-thin') === 2 && deg.includes('>120°<') && deg.includes('sw-ptr') && count(deg, 'sw-t') === 2 && count(deg, 'sw-t sw-lab') === 1, [count(deg, 'sw-arc'), count(deg, 'sw sw-thin'), count(deg, 'sw-t')].join());
const shop = fig.figHtml('wheel order=蓝-,黄,蓝-,红 n=4');
check('转盘里写 蓝- 的格子涂色不写字：蓝 2 块没有字，黄、红各写一次', count(shop, 'sw sw-b') === 2 && count(shop, 'sw sw-y') === 1 && count(shop, 'sw sw-r') === 1 && count(shop, 'sw-t') === 2 && !shop.includes('>蓝<'), [count(shop, 'sw sw-b'), count(shop, 'sw-t')].join());
const mn = fig.figHtml('mines n=9 at=5,5 num=3');
  // div=240：一道深色的虚线半径，白色区域的名字挪开，不压在虚线上
  const dv = fig.figHtml('wheel parts=红:120,白:240 div=240 deg=1 ptr=1 cap=图 3-8');
  const dvWhite = dv.match(/<text x="([\d.-]+)" y="([\d.-]+)" class="sw-t">白<\/text>/);
  check('3-3 图 3-8：白色 240° 的区域中间一道深色虚线半径（从圆心到 240° 方向的边），名字挪开 20° 不压在虚线上', count(dv, 'sw-div') === 1 && dv.includes('<line x1="0" y1="0" x2="-60.62" y2="35" class="sw-div"/>') && !!dvWhite && Math.abs((((Math.atan2(Number(dvWhite[1]), -(Number(dvWhite[2]) - 4.5)) * 180 / Math.PI) % 360) + 360) % 360 - 260) < 1, `${count(dv, 'sw-div')} ${dvWhite && dvWhite[0]}`);

check('扫雷棋盘：81 个格子，中间一格写 3，周围 8 格涂色', count(mn, 'sw-cell') === 72 && count(mn, 'sw-hl') === 8 && count(mn, 'sm') === 1 && mn.includes('>3<'), [count(mn, 'sw-cell'), count(mn, 'sw-hl'), count(mn, 'sm')].join());

// ---------- 上标记法与公式段（lib/sup.ts） ----------
const same = (name, got, want) => check(name, got === want, got);
same('题目文字里的上标', fig.inline('10^8×10^7，a^{m+n}'), '10<sup>8</sup>×10<sup>7</sup>，a<sup>m+n</sup>');
same('代码里不认上标', fig.inline('写 `a^2` 的时候'), '写 <code>a^2</code> 的时候');
same('加粗里能带上标', fig.inline('**a^2·a^3 = a^5**'), '<strong>a<sup>2</sup>·a<sup>3</sup> = a<sup>5</sup></strong>');
same('孤零零的 ^、没写完的花括号原样保留', fig.inline('x^ y、a^{m、3^'), 'x^ y、a^{m、3^');
same('上标记号会被转义', fig.inline('a^2 < b^3'), 'a<sup>2</sup> &lt; b<sup>3</sup>');
same('一段 HTML 里只动标签之间的文字', fig.supHtml('<p>a^2</p><pre><code>a^2</code></pre><p title="a^2">b^2</p>'), '<p>a<sup>2</sup></p><pre><code>a^2</code></pre><p title="a^2">b<sup>2</sup></p>');
same('公式段居中', fig.formulaHtml('<p>$$ a^2 = 4 $$</p><p>$$5</p>'), '<p class="co-formula">a^2 = 4</p><p>$$5</p>');
same('相邻两行公式拆成两行', fig.formulaHtml('<p>$$ 1×10^−6 $$\n$$ 2×10^−9 $$</p>'), '<p class="co-formula">1×10^−6</p><p class="co-formula">2×10^−9</p>');
const five = '<h2>讲清楚</h2><p>x</p><h2>动手</h2><p>x</p><h2>练一练</h2><p>x</p><h2>过关检测</h2><p>完</p>';
const course = fig.renderCourse(
  `<p>正文 2^3</p><h2>从例子进入</h2><pre class="co-fence" data-lang="quiz" data-meta="q1"><code>q: 计算 2^3\nA: 8\nB: 6\nanswer: A\nwhy: 2×2×2。</code></pre><p><code>x^2</code></p><p>$$ a^m·a^n = a^{m+n} $$</p>${five}`,
);
const stepHtml = course.steps[0].html;
check('整课渲染：开篇正文里认上标', course.intro.includes('<p>正文 2<sup>3</sup></p>'), course.intro);
check('整课渲染：题目里认上标', stepHtml.includes('<p class="co-quiz-q">计算 2<sup>3</sup></p>') && course.quizzes[0].q === '计算 2^3');
check('整课渲染：代码里的上标不动', stepHtml.includes('<p><code>x^2</code></p>'));
check('整课渲染：公式段居中、带上标', stepHtml.includes('<p class="co-formula">a<sup>m</sup>·a<sup>n</sup> = a<sup>m+n</sup></p>'));

// ---------- 把每一篇课文真的渲染一遍（草稿也渲染，出页面前就查出写错的地方） ----------
const { createMarkdownProcessor, parseFrontmatter } = await import('@astrojs/markdown-remark');
const { remarkCourseFences } = await import('../astro.config.mjs');
const { readFileSync, readdirSync, existsSync } = await import('node:fs');
const md = await createMarkdownProcessor({ syntaxHighlight: false, remarkPlugins: [remarkCourseFences] });
const DIR = 'src/content/courses';
const ANY_ISLAND = 'math-bs-7a-1-1-solids'; // 草稿里还没做出来的小件，渲染时先换成它
for (const folder of readdirSync(DIR)) {
  const book = fig.COURSE_BOOKS.find((b) => `math-${b.slug}` === folder);
  if (!book) {
    check(`${folder}：这一册在目录里`, false, `${folder} 没在 courses.ts 里`);
    continue;
  }
  for (const file of readdirSync(`${DIR}/${folder}`).filter((f) => f.endsWith('.md')).sort()) {
    const id = file.replace(/\.md$/, '');
    const tag = `${folder}/${id}`;
    const raw = readFileSync(`${DIR}/${folder}/${file}`, 'utf8');
    // 站点构建时 frontmatter 由内容集合先解析掉，正文再交给 Markdown；这里照同样的顺序做
    const { frontmatter: fm, content: rawBody } = parseFrontmatter(raw);
    // 草稿里还没做出来的小件，渲染前先换成已有的那一个（ready 的课文小件必须真的存在，不换）
    const content = fm.status !== 'ready' ? rawBody.replace(/^(```island )\S+/gm, `$1${ANY_ISLAND}`) : rawBody;
    const { code } = await md.render(content);
    const found = fig.findLesson(book.slug, id);
    check(`${tag}：在目录里，标题和章号对得上`, Boolean(found) && found.lesson.title === fm.title && found.chapter.no === fm.chapter && `math-${found.book.slug}` === folder && fm.book === found.book.slug, found ? `「${fm.title}」对「${found.lesson.title}」，第 ${fm.chapter} 章对第 ${found.chapter.no} 章` : '目录里没有这一节');
    if (!found) continue;
    let course;
    try {
      course = fig.renderCourse(code);
    } catch (e) {
      check(`${tag}：整课渲染通过`, false, String(e.message).slice(0, 160));
      continue;
    }
    check(`${tag}：整课渲染通过`, true);
    // 防空过：围栏插件没生效时下面几条检查查的是空清单，会全绿。代码块的个数要和解析出来的对上，输出里不能剩下没换掉的代码块
    const tick = String.fromCharCode(96).repeat(3);
    const written = (lang) => (content.match(new RegExp(`^${tick}${lang}\\b`, 'gm')) || []).length;
    const whole = course.intro + course.steps.map((s) => s.html).join('') + course.design;
    const left = (whole.match(/class="language-(quiz|island|video|fig)"/g) || []).length;
    check(`${tag}：题目和小件的代码块都换掉了`, written('quiz') === course.quizzes.length && written('island') === course.islands.length && left === 0, `课文里写了：题目 ${written('quiz')}、小件 ${written('island')}、线稿 ${written('fig')}；解析出：题目 ${course.quizzes.length}、小件 ${course.islands.length}；输出里没换掉的代码块 ${left} 个`);
    const choice = course.quizzes.filter((z) => z.type === 'choice');
    const noMiss = choice.filter((z) => z.opts.some((_, i) => i !== z.answer && !z.miss[i])).map((z) => z.id);
    check(`${tag}：选择题每个错项都写了错在哪`, noMiss.length === 0, noMiss.join('、'));
    const wasted = choice.filter((z) => z.miss[z.answer] !== undefined).map((z) => z.id);
    check(`${tag}：没有给正确选项写 miss`, wasted.length === 0, wasted.join('、'));
    const bare = course.quizzes.filter((z) => z.type === 'input' && !z.accepts[0]).map((z) => z.id);
    check(`${tag}：填空题都有算对的写法`, bare.length === 0, bare.join('、'));
    // 草稿里的小件渲染前换成了已有的那一个，「已构建」对草稿查不出什么，所以按课文里写的名字再查一遍：要带册、章、节
    const prefix = `${folder}-${id}-`;
    const misnamed = [...rawBody.matchAll(/^```island (\S+)/gm)].map((m) => m[1]).filter((n) => !n.startsWith(prefix));
    check(`${tag}：小件名带册、章、节`, misnamed.length === 0, misnamed.map((n) => `「${n}」要以 ${prefix} 开头`).join('、'));
    const gone = course.islands.filter((f) => !existsSync(`public/islands/${f}.html`));
    check(`${tag}：小件都已构建`, gone.length === 0, gone.join('、'));
  }
}

// ---------- 报告 ----------
let failed = 0;
for (const c of checks) {
  if (!c.pass) failed++;
  console.log(`${c.pass ? '  ok' : 'FAIL'}  ${c.name}${c.pass || !c.detail ? '' : `：${c.detail}`}`);
}
console.log(`\n课页线稿与记法自测：${checks.length - failed}/${checks.length} 通过`);
process.exit(failed ? 1 : 0);
