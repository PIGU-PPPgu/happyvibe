// 用平面截几何体。课文的线稿图（src/lib/figs.ts）和「截一截」小件共用这一份算法，两边的截面才对得上。
// 每个面和平面求交，收到一堆线段，再首尾相接连成闭合的回路。
import * as THREE from 'three';

const AXIS = new THREE.Vector3(0, 1, 0);

/**
 * 平面 n·p = d 截几何体，返回所有的回路，点最多的排在最前。
 * 每个回路是 { pts, curved, faces }：pts 是一圈点，首尾不重复；curved 是落在曲面上的线段占多少，0 到 1 之间；
 * faces 是这一刀碰到了几个面。
 */
export function sectionLoops(rec, n, d) {
  const segs = [];
  const tri = (t, curved, fi) => {
    const ds = t.map((q) => n.dot(q) - d);
    const hit = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (ds[i] > 0 !== ds[j] > 0) hit.push(t[i].clone().lerp(t[j], ds[i] / (ds[i] - ds[j])));
    }
    if (hit.length === 2 && hit[0].distanceToSquared(hit[1]) > 1e-12) segs.push({ a: hit[0], b: hit[1], curved, fi });
  };
  rec.faces.forEach((face, fi) => {
    if (face.pts) {
      for (let i = 1; i < face.pts.length - 1; i++) tri([face.pts[0], face.pts[i], face.pts[i + 1]], false, fi);
    } else {
      // 圆柱、圆锥的底面也是网格（圆片），没有 pts，但它们是平的；只有侧面才是曲面
      const g = face.mesh.geometry;
      const geo = g.index ? g.toNonIndexed() : g;
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) tri([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, i + k)), face.kind !== 'base', fi);
    }
  });
  // 连成一圈。同一个交点在相邻的两个三角形里各算一次，末位会有出入，所以按「离得最近的点」认，
  // 不能把坐标四舍五入以后当键：交点正好落在进位边界上时两个键对不上，回路会从那里断开
  const nodes = [];
  const nodeOf = (v) => {
    let best = -1;
    let bestD = 1e-10;
    nodes.forEach((p, i) => {
      const dist = p.distanceToSquared(v);
      if (dist < bestD) {
        bestD = dist;
        best = i;
      }
    });
    if (best < 0) {
      nodes.push(v);
      best = nodes.length - 1;
    }
    return best;
  };
  const links = segs.map((s) => ({ a: nodeOf(s.a), b: nodeOf(s.b), curved: s.curved, fi: s.fi }));
  const ends = new Map();
  links.forEach((l, i) => {
    ends.set(l.a, [...(ends.get(l.a) ?? []), i]);
    ends.set(l.b, [...(ends.get(l.b) ?? []), i]);
  });
  const used = links.map(() => false);
  const loops = [];
  for (let i = 0; i < links.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const loop = [nodes[links[i].a]];
    let cur = links[i].b;
    let nCurved = links[i].curved ? 1 : 0;
    let nLinks = 1;
    const faces = new Set([links[i].fi]);
    for (let guard = 0; guard <= links.length; guard++) {
      loop.push(nodes[cur]);
      const next = (ends.get(cur) ?? []).find((j) => !used[j]);
      if (next == null) break;
      used[next] = true;
      nCurved += links[next].curved ? 1 : 0;
      nLinks += 1;
      faces.add(links[next].fi);
      cur = links[next].a === cur ? links[next].b : links[next].a;
    }
    loops.push({ pts: loop.slice(0, -1), curved: nCurved / nLinks, faces: faces.size });
  }
  return loops.sort((x, y) => y.pts.length - x.pts.length);
}

/** 最大的那一圈 */
export function sectionLoop(rec, n, d) {
  return sectionLoops(rec, n, d)[0]?.pts ?? [];
}

/**
 * 把一圈点整理成顶点：挨得很近的并成一个，共线的去掉。
 * 平面让开顶点只让开了一点点，贴着顶点还会切出几个挤在一起的点；面是三角化以后裁的，对角线上也会切出点
 */
export function tidyLoop(loop, tol = 0.01) {
  const pts = [];
  for (const p of loop) if (!pts.length || p.distanceTo(pts[pts.length - 1]) > tol) pts.push(p);
  while (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < tol) pts.pop();
  return pts.filter((b, i) => {
    const a = pts[(i + pts.length - 1) % pts.length];
    const c = pts[(i + 1) % pts.length];
    const u = b.clone().sub(a);
    const v = c.clone().sub(b);
    const lu = u.length();
    const lv = v.length();
    return lu > 1e-9 && lv > 1e-9 && u.cross(v).length() > 1e-4 * lu * lv;
  });
}

/**
 * 截面是什么形状、是几边形。
 * opts.n 是刀面的单位法线，用来分圆和椭圆；opts.sphere 是球，怎么截都是圆；opts.straightCurved：这一刀落在曲面上的线其实是直的
 * （圆柱：刀面平行于轴；圆锥：刀面经过顶点），按直线算
 * 返回 { pts, sides, name, curved }：没截到时 sides 是 0、name 是空串。
 * 边都是直的，就数顶点；有边真的是弯的，圆和椭圆能叫出名字，其余的只说带着曲线
 */
export function describeSection(loops, { n, straightCurved = false, sphere = false } = {}) {
  const loop = loops[0];
  if (!loop || loop.pts.length < 3) return { pts: [], sides: 0, name: '', curved: 0, faces: 0 };
  const curved = straightCurved ? 0 : loop.curved;
  if (curved < 1e-6) {
    const pts = tidyLoop(loop.pts);
    const sides = pts.length;
    const NAMES = { 3: '三角形', 4: '四边形', 5: '五边形', 6: '六边形', 7: '七边形', 8: '八边形' };
    let name = NAMES[sides] ?? `${sides} 边形`;
    if (sides === 4) {
      const len2 = (a, b) => a.distanceToSquared(b);
      const e = pts.map((p, i) => len2(p, pts[(i + 1) % 4]));
      const cos = (a, b, c) => new THREE.Vector3().subVectors(a, b).dot(new THREE.Vector3().subVectors(c, b)) / (len2(a, b) * len2(b, c));
      if (pts.every((p, i) => Math.abs(cos(pts[(i + 3) % 4], p, pts[(i + 1) % 4])) < 1e-3)) name = e.every((x) => Math.abs(x - e[0]) < 1e-3 * e[0]) ? '正方形' : '长方形';
    }
    return { pts, sides, name, curved: 0, faces: loop.faces };
  }
  const pts = loop.pts;
  if (curved < 1 - 1e-6) return { pts, sides: 0, name: '带着曲线的截面', curved, faces: loop.faces };
  // 整圈都在曲面上：刀面和轴垂直的是圆，其余是椭圆（有底面的圆锥、圆柱，抛物线那类的两条臂总会先被底面截断）
  // 球怎么截都是圆
  return sphere || Math.abs(n.dot(AXIS)) > 0.999 ? { pts, sides: 0, name: '圆', curved: 1, faces: loop.faces } : { pts, sides: 0, name: '椭圆', curved: 1, faces: loop.faces };
}
