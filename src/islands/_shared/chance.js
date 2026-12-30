/**
 * 概率初步的线稿：转盘、骰子、口袋（北师大版七年级下册第三章起用）。
 * 课文里写 fig，构建时由 lib/figs.ts 画出来；闯关小件里的题图也是这一份画法。
 *
 *   wheel n=12 order=黄,空,绿,空,绿,空,绿,空,绿,红,黄,空   等分的转盘：从 12 点方向顺时针写每一格的颜色，每格里写自己的名字（写 - 的不写字）；
 *                                                            n 要和格数对得上。grid=12 再画出等分的虚线，ptr=1 画一根指向上方的指针
 *   wheel parts=黄:120,白:180,红:60                        不等分的转盘：每个区域的名字和圆心角（度），从 12 点方向顺时针，加起来要等于 360°
 *   dice faces=1,2,3,4,5,6 mark=5,6                        一排骰子面；mark 里的点数涂色
 *   bags items=0个红球|10个白球,2个红球|8个白球 caps=(1),(2)  一排口袋，口袋里写字（一个口袋里的两行用 | 隔开），caps 是口袋下面的小字
 *
 * 颜色的名字：红、黄、绿、白、蓝、空，各是样式里的 sw-r、sw-y、sw-g、sw-w、sw-b、sw-n；别的名字按「空」画。
 * 样式在 src/styles/course.css（课文）和各小件的 style.css 里。
 */
const DEG = Math.PI / 180;
const COLOR = { 红: 'r', 黄: 'y', 绿: 'g', 白: 'w', 蓝: 'b', 空: 'n' };
const num = (v) => String(Math.round(v * 100) / 100);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** 圆上的一点：ang 是从 12 点方向顺时针转过的角度（度） */
const on = (ang, r) => [Math.sin(ang * DEG) * r, -Math.cos(ang * DEG) * r];

/** 一份画图说明（几个「名字=值」用空格隔开，值里没有空格）拆成对象 */
export function parseChance(text) {
  const p = {};
  for (const tok of text.trim().split(/\s+/).filter(Boolean)) {
    const m = tok.match(/^([A-Za-z][A-Za-z0-9]*)=(.*)$/);
    if (!m) throw new Error(`转盘、骰子、口袋的画法要写成「名字=值」，现在是「${tok}」`);
    p[m[1]] = m[2];
  }
  return p;
}

function wheel(p) {
  const R = 70;
  let regions;
  if (p.order) {
    const seq = p.order.split(',');
    if (seq.some((s) => !s)) throw new Error('wheel 的 order 里每一格都要写颜色，不写字的写 -');
    if (p.n != null && Number(p.n) !== seq.length) throw new Error(`wheel 写了 n=${p.n}，order 里却是 ${seq.length} 格`);
    regions = seq.map((label, i) => ({ label, a0: (360 * i) / seq.length, a1: (360 * (i + 1)) / seq.length }));
  } else if (p.parts) {
    regions = p.parts.split(',').map((t) => {
      const [label, deg] = t.split(':');
      const d = Number(deg);
      if (!label || !(d > 0)) throw new Error(`wheel 的每个区域写成「名字:圆心角」，现在是「${t}」`);
      return { label, deg: d };
    });
    let a = 0;
    for (const r of regions) {
      r.a0 = a;
      a += r.deg;
      r.a1 = a;
    }
    if (Math.abs(a - 360) > 1e-6) throw new Error(`wheel 各区域的圆心角加起来要等于 360°，现在是 ${a}°`);
  } else throw new Error('wheel 要写 order=每一格的颜色，或者 parts=区域:圆心角');
  const out = [];
  for (const r of regions) {
    const steps = Math.max(2, Math.ceil((r.a1 - r.a0) / 5));
    const pts = [[0, 0], ...Array.from({ length: steps + 1 }, (_, k) => on(r.a0 + ((r.a1 - r.a0) * k) / steps, R))];
    out.push(`<polygon points="${pts.map((q) => q.map(num).join(',')).join(' ')}" class="sw sw-${COLOR[r.label] || 'n'}"/>`);
  }
  // 名字写在区域的正中
  for (const r of regions) {
    if (r.label === '-') continue;
    const [x, y] = on((r.a0 + r.a1) / 2, R * 0.6);
    out.push(`<text x="${num(x)}" y="${num(y + 4.5)}" class="sw-t">${esc(r.label)}</text>`);
  }
  if (p.grid != null) {
    const n = Number(p.grid);
    if (!(Number.isInteger(n) && n >= 2 && n <= 36)) throw new Error('wheel 的 grid 要是 2 到 36 的整数');
    for (let k = 0; k < n; k++) {
      const [x, y] = on((360 * k) / n, R);
      out.push(`<line x1="0" y1="0" x2="${num(x)}" y2="${num(y)}" class="sw-grid"/>`);
    }
  }
  out.push(`<circle cx="0" cy="0" r="${R}" class="sw-rim"/>`);
  out.push(`<circle cx="0" cy="0" r="4" class="sd"/>`);
  if (p.ptr === '1') out.push(`<polygon points="-4,5 4,5 0,${num(-R * 0.82)}" class="sw-ptr"/>`);
  return { svg: out.join(''), box: [-R - 5, -R - 5, R + 5, R + 5] };
}

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function dice(p) {
  const faces = (p.faces ?? '1,2,3,4,5,6').split(',').map(Number);
  if (!faces.length || faces.some((f) => !Number.isInteger(f) || f < 1 || f > 6)) throw new Error('dice 的 faces 要写 1 到 6 的点数');
  const mark = new Set((p.mark ?? '').split(',').filter(Boolean).map(Number));
  const S = 34, gap = 9;
  const out = faces.map((f, i) => {
    const x0 = i * (S + gap), c = x0 + S / 2;
    return `<rect x="${x0}" y="0" width="${S}" height="${S}" rx="6" class="${mark.has(f) ? 'sm' : 'sq'}"/>${PIPS[f].map(([a, b]) => `<circle cx="${num(c + a * S * 0.26)}" cy="${num(S / 2 + b * S * 0.26)}" r="${num(S * 0.085)}" class="sd"/>`).join('')}`;
  });
  return { svg: out.join(''), box: [0, 0, faces.length * S + (faces.length - 1) * gap, S] };
}

function bags(p) {
  if (!p.items) throw new Error('bags 要写 items=口袋里写的字');
  const items = p.items.split(',').map((t) => t.split('|'));
  if (items.some((ls) => ls.some((s) => !s))) throw new Error('bags 的每个口袋至少写一行字');
  const caps = p.caps ? p.caps.split(',') : [];
  if (caps.length && caps.length !== items.length) throw new Error(`bags 写了 ${caps.length} 个 caps，口袋却有 ${items.length} 个`);
  const W = 56, H = 58, gap = 10;
  const out = [];
  items.forEach((lines, i) => {
    const cx = i * (W + gap) + W / 2;
    // 口袋：上面扎着一小截口，下面鼓起来
    out.push(`<rect x="${cx - 7}" y="0" width="14" height="9" rx="2" class="sq"/>`);
    out.push(`<path d="M${cx - 10} 8 C${cx - 27} 20 ${cx - 25} 44 ${cx - 15} 55 Q${cx} 60 ${cx + 15} 55 C${cx + 25} 44 ${cx + 27} 20 ${cx + 10} 8 Z" class="sq"/>`);
    // 字的高度按 1.6 倍行距排，汉字的框比字高一圈，行距小了两行会叠上
    const size = Math.min(10.5, 44 / Math.max(...lines.map((s) => s.length)));
    const pitch = size * 1.6;
    const top = 33 - ((lines.length - 1) * pitch + size) / 2; // 几行字在口袋的肚子上下居中
    // 口袋里的字写在纸色的口袋上，跟着主题的墨色走（sw-bt）；转盘格子里的字压在色块上，用固定的深色（sw-t）
    lines.forEach((s, k) => out.push(`<text x="${cx}" y="${num(top + size * 0.9 + k * pitch)}" class="sw-bt" style="font-size:${num(size)}px">${esc(s)}</text>`));
    if (caps[i]) out.push(`<text x="${cx}" y="${H + 16}" class="st">${esc(caps[i])}</text>`);
  });
  return { svg: out.join(''), box: [0, -2, items.length * W + (items.length - 1) * gap, caps.length ? H + 20 : H + 4] };
}

/** 按画图说明出一张图：svg 是线稿（没有外层的 svg 标签），box 是它画到的范围 [x0, y0, x1, y1] */
export function chanceSvg(kind, p) {
  if (kind === 'wheel') return wheel(p);
  if (kind === 'dice') return dice(p);
  if (kind === 'bags') return bags(p);
  throw new Error(`没有叫 ${kind} 的转盘、骰子、口袋画法`);
}
