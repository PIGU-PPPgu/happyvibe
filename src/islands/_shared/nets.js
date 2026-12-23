// 正方体的展开图。课文的线稿图（src/lib/figs.ts）和「展开与折叠」小件共用这一份算法。
// 11 种展开图是算出来的：六连方一共 35 种，能折成正方体的有 11 种，再把只差旋转或翻转的并成一种。
import * as THREE from 'three';

const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 把立方体往 dir 滚一格。up 是此刻朝上的那个面在立方体自己身上的朝向，east 是朝东的那个面的朝向。 */
function roll(up, east, dir) {
  const north = cross3(up, east);
  const D = dir[0] === 1 ? east : dir[0] === -1 ? east.map((v) => -v) : dir[1] === 1 ? north : north.map((v) => -v);
  const axis = cross3(up, D);
  const k = dot3(axis, east);
  // east 绕转轴转回 90 度：垂直的分量取反弯，平行的分量留着
  const turned = cross3(axis, east);
  return { up: D.map((v) => -v), east: turned.map((v, i) => -v + axis[i] * k) };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellKey = (c) => c.join(',');
const normCells = (cells) => {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const cellsKey = (cells) => cells.map(cellKey).join(';');

/** 一张方格图能不能折成正方体：从一块出发往外滚，滚到同一块时朝上的面要一样，六块朝上的面各不相同 */
function folds(cells) {
  const state = new Map();
  const queue = [cells[0]];
  state.set(cellKey(cells[0]), { up: [0, 0, 1], east: [1, 0, 0] });
  while (queue.length) {
    const [x, y] = queue.shift();
    const s = state.get(cellKey([x, y]));
    for (const dir of DIRS) {
      const nb = cells.find(([a, b]) => a === x + dir[0] && b === y + dir[1]);
      if (!nb) continue;
      const r = roll(s.up, s.east, dir);
      const old = state.get(cellKey(nb));
      if (old) {
        if (dot3(old.up, r.up) < 0.5) return false;
        continue;
      }
      state.set(cellKey(nb), r);
      queue.push(nb);
    }
  }
  return state.size === cells.length && new Set([...state.values()].map((s) => s.up.join(','))).size === 6;
}

const cellsOf = (rows) => {
  const cells = [];
  rows.split(',').forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '1') cells.push([x, y]);
  }));
  return cells;
};

/** 一张方格图（写成 net rows=… 的样子）能不能折成正方体。写题目时用它核对 */
export function netFolds(rows) {
  const cells = cellsOf(rows);
  return cells.length === 6 && folds(cells);
}

/**
 * 折成正方体以后，每一块朝外的方向，顺序和 rows 里 1 的顺序一样（从上到下、从左到右）。
 * 朝外方向正好相反的两块，折起来以后相对。写「找相对的面」的题目时用它核对
 */
export function netFaces(rows) {
  if (!netFolds(rows)) throw new Error(`「${rows}」折不成正方体`);
  const cells = cellsOf(rows);
  // 从第一块出发往外滚，记下滚到每一块时朝上的面
  const up = new Map([[cellKey(cells[0]), [0, 0, 1]]]);
  const east = new Map([[cellKey(cells[0]), [1, 0, 0]]]);
  const queue = [cells[0]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const dir of DIRS) {
      const nb = cells.find(([a, b]) => a === x + dir[0] && b === y + dir[1]);
      if (!nb || up.has(cellKey(nb))) continue;
      const r = roll(up.get(cellKey([x, y])), east.get(cellKey([x, y])), dir);
      up.set(cellKey(nb), r.up);
      east.set(cellKey(nb), r.east);
      queue.push(nb);
    }
  }
  // 立方体滚到一块上时朝上的面，和这一块正好相反
  return cells.map((c) => new THREE.Vector3(...(up.get(cellKey(c)).map((v) => -v))));
}

/** 六连方：从一格长起，长到六格 */
function hexominoes() {
  let shapes = [[[0, 0]]];
  for (let size = 1; size < 6; size++) {
    const next = new Map();
    for (const cells of shapes) {
      for (const [x, y] of cells) {
        for (const [dx, dy] of DIRS) {
          if (cells.some(([a, b]) => a === x + dx && b === y + dy)) continue;
          const n = normCells([...cells, [x + dx, y + dy]]);
          next.set(cellsKey(n), n);
        }
      }
    }
    shapes = [...next.values()];
  }
  return shapes;
}

const FLIPS = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const turns = (cells) =>
  FLIPS.map(([a, b], i) => normCells(cells.map(([x, y]) => (i < 4 ? ([x * a, y * b]) : ([y * a, x * b])))));

const rowsOf = (cells) => {
  const R = Math.max(...cells.map((c) => c[1])) + 1;
  const C = Math.max(...cells.map((c) => c[0])) + 1;
  return Array.from({ length: R }, (_, y) => Array.from({ length: C }, (_, x) => (cells.some(([a, b]) => a === x && b === y) ? '1' : '0')).join(''));
};
const CLASS_OF = { '1,1,4': '141', '1,2,3': '231', '2,2,2': '222', '3,3': '33' };

let NETS = null;
let NET_CLASSES = [];
export function cubeNets() {
  if (NETS) return NETS;
  const seen = new Set();
  const found = [];
  for (const cells of hexominoes()) {
    if (!folds(cells)) continue;
    const all = turns(cells);
    const k = all.map(cellsKey).sort()[0];
    if (seen.has(k)) continue;
    seen.add(k);
    // 摆法：最长的一行横着放，行数越少越好
    const widest = (rows) => Math.max(...rows.map((r) => r.split('1').length));
    const rows = [...all].map(rowsOf).sort((a, b) => widest(b) - widest(a) || a.length - b.length || a.join(',').localeCompare(b.join(',')))[0];
    const sig = [...rows].map((r) => r.split('1').length - 1).sort((a, b) => a - b).join(',');
    found.push({ rows: rows.join(','), cls: CLASS_OF[sig] ?? sig });
  }
  const order = ['141', '231', '222', '33'];
  found.sort((a, b) => order.indexOf(a.cls) - order.indexOf(b.cls) || a.rows.localeCompare(b.rows));
  NET_CLASSES = found.map((n) => n.cls);
  NETS = found.map((n) => n.rows);
  return NETS;
}

/** 和 cubeNets() 一一对应的形状类别：141、231、222、33 */
export const cubeNetClasses = () => (NETS ? NET_CLASSES : (cubeNets(), NET_CLASSES));
