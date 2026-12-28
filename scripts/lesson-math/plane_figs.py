"""平面线稿（```fig plane）的出图和核对，相交线与平行线起用。课文里的写法在 src/islands/_shared/plane.js。

出图：three() 画「两条直线被第三条直线所截」，按教材图 2-17 的编号出八个角，角的度数由三条线的方向算出来。
核对：check() 读课文里每个 plane 线稿，按坐标重算每个角的度数、每对线的位置关系，和事实文件比。
  事实文件（scripts/lesson-math/<册>-<节>.figs.json，和期望文件同一个名字加 .figs）：
    { "图注": { "angles": {"1": 55, "65°": 65}, "parallel": ["AB|CD"], "perp": ["AB|CD"] } }
  angles 的键是 angs 里写的名字（角的编号或度数）；parallel、perp 每项写两条线各两个点名；图注就是 cap= 后面的字。

用法：
  /usr/bin/python3 scripts/lesson-math/plane_figs.py three <下交点x,y> <两交点的距离> <截线方向> <上线方向> <下线方向>
  /usr/bin/python3 scripts/lesson-math/plane_figs.py check <课文.md> [事实.json]   （check:math 会自己跑这一步）
"""
import json
import math
import os
import re
import sys

R = math.pi / 180


def dirv(deg):
    return (math.cos(deg * R), math.sin(deg * R))


def ang_measure(a, o, b):
    """角 AOB 的度数（小于 180° 的那一边），和 plane.js 的取法一样。"""
    ua = (a[0] - o[0], a[1] - o[1])
    ub = (b[0] - o[0], b[1] - o[1])
    c = (ua[0] * ub[0] + ua[1] * ub[1]) / (math.hypot(*ua) * math.hypot(*ub))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


NAME = re.compile(r"[A-Za-zα-ω][′'″]{0,2}")


def names(s, what='点名', count=None):
    """把 OC′ 这类写法拆成点名（一个字母，后面可以带撇），和 _shared/plane.js 的规矩一样。"""
    out = NAME.findall(s)
    if ''.join(out) != s or (count is not None and len(out) != count):
        raise ValueError(f'{what}要写点名（一个字母，后面可以带撇），现在是「{s}」')
    return out


def line_angle(pts, a, b):
    """两条线 a、b（各两个点名）的夹角：取 0° 到 90° 之间的那一个。平行是 0°，垂直是 90°。"""
    a, b = names(a, '平行、垂直的线', 2), names(b, '平行、垂直的线', 2)
    u = (pts[a[1]][0] - pts[a[0]][0], pts[a[1]][1] - pts[a[0]][1])
    v = (pts[b[1]][0] - pts[b[0]][0], pts[b[1]][1] - pts[b[0]][1])
    m = ang_measure((u[0], u[1]), (0, 0), (v[0], v[1]))
    return min(m, 180 - m)


def r3(v):
    return round(v + 0.0, 3)


def spec_of(pts, hide=(), nodots=(), lines=(), segs=(), angs=(), rights=(), pars=(), pard=(), txt=(), grid=None, dots=None, U=None, extra='', cap='', dirs=None):
    """把一份说明拼成课文里的写法。angs 每项 (名字, 三个字母, 半径, 记号)；txt 每项 (字, x, y)；dirs 写点名=label 方向码（l r t b）。"""
    parts = ['plane']
    if grid:
        parts.append(f'grid={grid}')
    if dots:
        parts.append(f'dots={dots}')
    dirs = dirs or {}
    parts.append('pts=' + ';'.join(f'{n}:{r3(x)},{r3(y)}' + (f',{dirs[n]}' if n in dirs else '') for n, (x, y) in pts.items()))
    if U:
        parts.append(f'U={U}')
    if hide:
        parts.append('hide=' + ','.join(hide))
    if nodots:
        parts.append('nodots=' + ','.join(nodots))
    if lines:
        parts.append('lines=' + ';'.join(lines))
    if segs:
        parts.append('segs=' + ';'.join(segs))
    if rights:
        parts.append('rights=' + ';'.join(rights))
    if pars:
        parts.append('pars=' + ';'.join(pars))
    if pard:
        parts.append('pard=' + ';'.join(pard))
    if angs:
        parts.append('angs=' + ';'.join(f'{lab}:{abc}:{r}' + (f':{flags}' if flags else '') for lab, abc, r, flags in angs))
    if txt:
        flat = []
        for t in txt:
            s, pos = t[0], (t[1], t[2]) if len(t) == 3 else t[1]      # 每项 (字, x, y) 或 (字, (x, y))
            flat.append(f'{s}:{r3(pos[0])},{r3(pos[1])}')
        parts.append('txt=' + ';'.join(flat))
    if extra:
        parts.append(extra.strip())
    return ' '.join(parts) + (f' cap={cap}' if cap else '')


def facts_of(pts, angs, parallel=(), perp=()):
    """按坐标算出每个角的度数。"""
    return {
        'angles': {lab: r3(ang_measure(pts[abc[0]], pts[abc[1]], pts[abc[2]])) for lab, abc, _, _ in angs},
        'parallel': list(parallel),
        'perp': list(perp),
    }


# 教材图 2-17 的编号：上交点 1 右上、3 左上、5 右下、7 左下；下交点 2 右上、4 左上、6 右下、8 左下。
# 「上」是截线朝上交点的那一头，「右」是两条线朝着 x 增大的那一头。
# 按这个编号：同位角 (1,2)(3,4)(5,6)(7,8)；内错角 (5,4)(7,2)；同旁内角 (5,2)(7,4)
CORRESPONDING = ((1, 2), (3, 4), (5, 6), (7, 8))
ALTERNATE = ((5, 4), (7, 2))
CO_INTERIOR = ((5, 2), (7, 4))


def three(p2, dist, tt, t1, t2, half=1.6, ext=None, marks=range(1, 9), fills=(), relabel=None, r=13, names=None, hide_ends=True,
          lines=None, txt=(), extra='', cap='', alt=True, line_names=None, dots_at_cross=True, U=None, segs=(), dots=False):
    """两条直线被第三条直线所截。p2 是下交点，截线从 p2 朝着 tt（度）走 dist 到上交点；t1、t2 是上线、下线的方向（度）。

    点名默认：上线 C、D（左、右），下线 A、B（左、右），截线 E、F（上、下），交点 O（上）、P（下）。
    marks 写要标出来的编号，fills 写要涂色的编号，relabel 把编号换成别的名字（比如 {'7': '1'}）。
    返回 (线稿说明, 事实)。
    """
    for t in (t1, t2):
        if not -90 < t < 90:
            raise ValueError(f'线的方向要朝着 x 增大，现在 {t}°')
    p1 = (p2[0] + dist * math.cos(tt * R), p2[1] + dist * math.sin(tt * R))
    names = names or {}
    C, D = names.get('up', ('C', 'D'))
    A, B = names.get('lo', ('A', 'B'))
    E, F = names.get('tr', ('E', 'F'))
    O, P = names.get('cross', ('O', 'P'))
    ext = ext or half * 0.6
    pts = {
        C: (p1[0] - half * math.cos(t1 * R), p1[1] - half * math.sin(t1 * R)),
        D: (p1[0] + half * math.cos(t1 * R), p1[1] + half * math.sin(t1 * R)),
        A: (p2[0] - half * math.cos(t2 * R), p2[1] - half * math.sin(t2 * R)),
        B: (p2[0] + half * math.cos(t2 * R), p2[1] + half * math.sin(t2 * R)),
        E: (p1[0] + ext * math.cos(tt * R), p1[1] + ext * math.sin(tt * R)),
        F: (p2[0] - ext * math.cos(tt * R), p2[1] - ext * math.sin(tt * R)),
        O: p1,
        P: p2,
    }
    # 八个角：编号 → 三个字母（顶点在中间）。相邻的角用两种半径，四段弧才不会连成一个圆
    rays = {1: (D, O, E), 3: (C, O, E), 5: (D, O, F), 7: (C, O, F), 2: (B, P, E), 4: (A, P, E), 6: (B, P, F), 8: (A, P, F)}
    angs = []
    for k, abc in rays.items():
        if k in marks:
            rr = r + (5 if alt and k in (3, 5, 2, 8) else 0)
            angs.append(((relabel or {}).get(str(k), str(k)), ''.join(abc), rr, 'fill' if k in fills else ''))
    # 教材的图里没有点：默认一个点都不画
    nodots = [] if dots_at_cross else [O, P]
    if not dots:
        nodots = list(pts)
    hide = [O, P] + ([C, D, A, B, E, F] if hide_ends else [])
    # 线的名字写在右端、上端的外侧：按像素算距离，所以先按 plane.js 的办法算出一个单位是多少像素
    txt = list(txt)
    ln = line_names or {}
    xs = [v[0] for v in pts.values()]
    ys = [v[1] for v in pts.values()]
    unit = U or min(30, 170 / max(max(xs) - min(xs), max(ys) - min(ys), 0.5))
    if ln.get('up') not in (None, '', '-'):
        txt.append((ln['up'], pts[D][0] + (22 * math.cos(t1 * R) - 12 * math.sin(t1 * R)) / unit, pts[D][1] + (22 * math.sin(t1 * R) + 12 * math.cos(t1 * R)) / unit))
    if ln.get('lo') not in (None, '', '-'):
        txt.append((ln['lo'], pts[B][0] + (22 * math.cos(t2 * R) - 12 * math.sin(t2 * R)) / unit, pts[B][1] + (22 * math.sin(t2 * R) + 12 * math.cos(t2 * R)) / unit))
    if ln.get('tr') not in (None, '', '-'):
        txt.append((ln['tr'], pts[E][0] + 28 * math.cos(tt * R) / unit, pts[E][1] + 28 * math.sin(tt * R) / unit))
        hide += [E, F]
    if not hide_ends:
        if ln.get('up') not in (None, '', '-'):
            hide += [C, D]
        if ln.get('lo') not in (None, '', '-'):
            hide += [A, B]
    lines = lines if lines is not None else [f'{C}{D}', f'{A}{B}', f'{E}{F}']
    spec = spec_of(pts, hide=hide, nodots=nodots, lines=lines, segs=segs, angs=angs, txt=txt, extra=extra, cap=cap, U=U)
    u1, u2 = dirv(t1), dirv(t2)
    facts = facts_of(pts, angs)
    if abs(u1[0] * u2[1] - u1[1] * u2[0]) < 1e-6:
        facts['parallel'].append(f'{C}{D}|{A}{B}')
    if abs(u1[0] * u2[0] + u1[1] * u2[1]) < 1e-6:
        facts['perp'].append(f'{C}{D}|{A}{B}')
    return spec, facts


def parse_spec(spec):
    """把 ```fig plane 后面的说明拆成点、线、角。只认核对要用的几项。"""
    body = re.sub(r'\scap=[\s\S]*$', '', spec.strip()).strip()
    toks = body.split()
    if not toks or toks[0] != 'plane':
        raise ValueError('不是 plane 线稿')
    p = {}
    for t in toks[1:]:
        m = re.match(r'^([A-Za-z][A-Za-z0-9]*)=(.*)$', t)
        if not m:
            raise ValueError(f'参数要写成「名字=值」，现在是「{t}」')
        p[m.group(1)] = m.group(2)
    pts = {}
    for item in p.get('pts', '').split(';'):
        if item:
            head, y = item.split(',')[:2]
            n, x = head.split(':')
            pts[n] = (float(x), float(y))
    angs = []
    for s in p.get('angs', '').split(';'):
        if s:
            label, abc = s.split(':')[:2]
            angs.append((label, names(abc, '角的三个字母', 3) if label else None))
    return pts, angs


def check(md_path, facts_path=None, tol=0.6):
    """课文里每个 plane 线稿：按坐标重算角的度数，和事实文件比；事实文件里的平行、垂直也按坐标验。"""
    text = open(md_path, encoding='utf-8').read()
    if facts_path is None:
        facts_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), os.path.basename(os.path.dirname(os.path.abspath(md_path))) + '-' + os.path.basename(md_path)[:-3] + '.figs.json')
    facts = json.load(open(facts_path, encoding='utf-8'))
    seen = set()
    bad = []
    n_ang = 0
    for m in re.finditer(r'```fig (plane[^\n]*)\n', text):
        spec = m.group(1)
        cap = re.search(r'\scap=(.*)$', spec)
        key = cap.group(1).strip() if cap else ''
        if key not in facts:
            bad.append(f'{key or spec[:40]}：事实文件里没有这一张')
            continue
        seen.add(key)
        pts, angs = parse_spec(spec)
        f = facts[key]
        for label, abc in angs:
            if not label:
                continue  # 尺规作图里的弧不写名字，只画弧，不核度数
            if label not in f.get('angles', {}):
                bad.append(f'{key}：角「{label}」在事实文件里没写')
                continue
            got = ang_measure(pts[abc[0]], pts[abc[1]], pts[abc[2]])
            n_ang += 1
            if abs(got - f['angles'][label]) > tol:
                bad.append(f'{key}：角「{label}」画出来是 {got:.1f}°，事实文件写 {f["angles"][label]}°')
        drawn = [a for a, _ in angs]
        for label in f.get('angles', {}):
            if label not in drawn:
                bad.append(f'{key}：事实文件里的角「{label}」线稿上没有')
        for kind, want in (('parallel', 0.0), ('perp', 90.0)):
            for pair in f.get(kind, []):
                a, b = pair.split('|')
                got = line_angle(pts, a, b)
                if abs(got - want) > tol:
                    bad.append(f'{key}：{a} 和 {b} 画出来夹角 {got:.1f}°，不是事实文件写的{kind}')
    for key in facts:
        if key not in seen:
            bad.append(f'{key}：课文里没有这一张线稿')
    return n_ang, bad


if __name__ == '__main__':
    if sys.argv[1] == 'three':
        a = tuple(float(v) for v in sys.argv[2].split(','))
        spec, facts = three(a, float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6]))
        print(spec)
        print(json.dumps(facts, ensure_ascii=False))
    elif sys.argv[1] == 'check':
        n, bad = check(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
        for b in bad:
            print('  错', b)
        print(f'线稿核对：{n} 个角', '都对上' if not bad else f'{len(bad)} 处不对')
        sys.exit(1 if bad else 0)
