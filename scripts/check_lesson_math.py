#!/usr/bin/env python3
"""核对课文里的代数：全文带等号的式子链逐节验等，选择题的选项逐个和期望的结果比，填空题「算对的写法」逐个比。

用法（在仓库根目录）：
  npm run check:math [-- --all] [-v]                  找一个装了 sympy 的 python 来跑这个脚本
  python3 scripts/check_lesson_math.py --all [-v]     查 src/content/courses/ 下的每一篇课文
  python3 scripts/check_lesson_math.py <课文.md> [期望.json] [-v]

期望文件放在 scripts/lesson-math/<名>.json，一篇课文一份；没有期望文件的课文只验式子链：
  {
    "_lesson": "src/content/courses/math-bs-7b/1-2.md",
    "q3": {"kind": "result", "expr": "2a³·3a²"},      选项里只有 answer 那一项等于 expr
    "q21": {"kind": "notequal", "expr": "(a+b)(m+n)"} 选项里只有 answer 那一项不等于 expr
    "q28": {"kind": "wrong"}                           选项是等式，只有 answer 那一项不成立
    "q14": {"kind": "right"}                           选项是等式，只有 answer 那一项成立
    "q17": {"kind": "count", "expr": "(a²+b+1)(a−2b)"} expr 展开后的项数，等于 answer 那一项写的数
    "q9": {"kind": "pair", "expr": "a^5，a^6"}         选项是「甲，乙」两个结果，只有 answer 那一项和 expr 逐个相等
    "q6": {"kind": "sci", "expr": "12×10^8"}           科学记数法：和 expr 的值相等，而且乘号前面在 1 到 10 之间
    "q34": {"kind": "solve", "lhs": "…", "rhs": "…", "sym": "m"}   lhs = rhs 关于 sym 的解，写在 answer 那一项里
    "q8": {"kind": "value", "expr": "x^{2m}", "given": {"x^m": "3"}}   按已知条件求值，等于 answer 那一项的数
    "q38": {"kind": "approx", "expr": "…", "tol": "0.01"}            四舍五入以后的近似值，相对误差不超过 tol
    "q5": {"kind": "deg", "expr": "142"}                               选项是「∠2 = 142°」这样的句子或「142°」，只有 answer 那一项写的度数等于 expr
    "_inputs": {"t1": "(−2a²b³)·3ab"}       填空题：accepts 里的每种写法都要等于 expr 的结果
    "_allow": ["2x³·(−3x^m) = −6x^{10}"]    式子链里只在特定条件下成立的等式（题目给的已知条件）
    "_identities": ["(x+3)(x−7) = x²−4x−21"]  课文里靠「M = …」这类定义推出来的等式，单独列出来验
  }
式子和 expr 都按课文里的写法：−、·、×、÷、^ 和上标数字，字母连写表示相乘。要装 sympy。

数据表（概率初步起用）不用写期望：表头是「试验总次数 n」这种、下面有「…次数 m」和「…频率 m/n」两行的，
每个频率按表里写的小数位数四舍五入重算一遍；表后面紧跟的折线图（fig freq）的 n=、vals= 要和表一致。

角（相交线与平行线起用）：「∠2 = 180° − 38° = 142°」这样的链里，纯数字的几节照常验等（180 − 38 = 142）；
有一边是角的名目（∠2 = 142°、∠AOC + ∠BOC = 180°）的几节是图形给的条件或由图形得出的结论，数字上验不了，另列一栏不算对错。
度数的「°」只是单位，比较时去掉。"""
import glob
import json
import os
import re
import sys
import time

try:
    import sympy as sp
except ImportError:
    print('check_lesson_math：这个 python 没装 sympy。换一个装了 sympy 的 python（npm run check:math 会自己找），或者 pip install sympy。')
    sys.exit(2)

SUP = {'⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9'}
# 式子里会出现的字符。全角括号里是中文说明，不算
MATH = set('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZπ +-−×·÷/^()[]{}=.°∠' + ''.join(SUP))
ALNUM = re.compile(r'[0-9a-zA-Z]')


def split_top(s, chars):
    """按括号外面的某几个字符把式子切成 (分隔符, 段)，第一段的分隔符是空串。乘方的 ** 不算乘号；
    紧跟在运算符或左括号后面的减号是一元的，不当减法。"""
    out, cur, op, depth, i = [], [], '', 0, 0
    while i < len(s):
        ch = s[i]
        if ch == '*' and s[i + 1:i + 2] == '*':
            cur.append('**')
            i += 2
            continue
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        binary = depth == 0 and ch in chars and not (ch == '-' and (not cur or cur[-1] in '+-*/('))
        if binary:
            out.append((op, ''.join(cur)))
            cur, op = [], ch
        else:
            cur.append(ch)
        i += 1
    out.append((op, ''.join(cur)))
    return out


def div_groups(s):
    """÷ 后面挨着写的因式连成一个除式：8m²n²÷2m²n 是 (8m²n²)÷(2m²n)，教材就这么写（七下 1.4 的脚注）。
    写成 · 或 × 的乘法会把除式截断：8a⁴b³c÷2a²b³·(…) 是先除、再乘。先按 + − · 切成段，段内再按 ÷ 切。"""
    out = []
    for op, g in split_top(s, '+-*'):
        parts = split_top(g, '/')
        out.append(op + ('(' + ')/('.join(p for _, p in parts) + ')' if len(parts) > 1 else g))
    return ''.join(out)


def to_expr(s):
    """课文里的写法 → sympy 表达式。带汉字的（「无法确定」这种选项）不是式子，报错。
    角的名目 ∠1、∠AOC 各当一个符号；度数的 ° 去掉。"""
    s = s.strip().strip('。；，、:：')
    if re.search(r'[\u4e00-\u9fff]', s):
        raise ValueError(f'不是式子：{s}')
    # 角的名目换成 α1、α2 这样的占位（首字母后面只能跟数字，不然会被当成连乘），最后再换成叫「∠AOC」的符号
    angles = {}

    def ang(m):
        return angles.setdefault(m.group(1), f'α{len(angles) + 1}')

    s = re.sub(r'∠(\d+|[A-Za-z]+)', ang, s.replace('°', ''))
    # 线段的名目 AB、O′C′（尺规作图起用）：两个以上大写字母连写当一个符号，不然会被当成 A*B 连乘
    segs = {}
    s = re.sub(r'(?<![A-Za-zα-ω])([A-Z]{2,})(?![A-Za-z])', lambda m: segs.setdefault(m.group(1), f'β{len(segs) + 1}'), s)
    s = (s.replace('−', '-').replace('·', '*').replace('×', '*').replace('÷', '/').replace(' ', '')
         .replace('[', '(').replace(']', ')'))
    s = re.sub('[⁰¹²³⁴⁵⁶⁷⁸⁹]+', lambda m: '**(' + ''.join(SUP[c] for c in m.group(0)) + ')', s)
    s = re.sub(r'\^\{([^}]*)\}', r'**(\1)', s)
    s = re.sub(r'\^([0-9a-zA-Z])', r'**\1', s)
    s = div_groups(s)
    out, prev = [], ''
    for ch in s:
        # 字母、数字、右括号后面紧跟字母或左括号，中间是相乘：2ab、x**2y、3(x+1)、(1/2)a、)(1/2)
        if prev and (prev.isalnum() or prev == ')') and (ch.isalpha() or ch == '('):
            out.append('*')
        out.append(ch)
        prev = ch
    t = ''.join(out)
    # 小数按分数算：按浮点算，3.5×10^−5 和 0.000035 会对不上
    t = re.sub(r'(?<![0-9^*.])([0-9]+)\.([0-9]+)(?![0-9.])', lambda m: f'Rational({int(m.group(1) + m.group(2))}, 10**{len(m.group(2))})', t)
    local = {c: sp.Symbol(c) for c in set(s) if c.isalpha() and c not in 'πα'}
    local.update({ph: sp.Symbol('∠' + name) for name, ph in angles.items()})
    local.update({ph: sp.Symbol(name) for name, ph in segs.items()})
    return sp.sympify(t.replace('π', 'pi'), locals=local)


def to_answer(s):
    """学生填的答案：没写 ^ 的时候，字母后面的数字当指数（a3b4 就是 a³b⁴）；10 前面的 x 当乘号（5.7x10^-6）。"""
    s = re.sub(r'(?<=[0-9.])\s*x\s*(?=10\^)', '×', s)
    return to_expr(s if '^' in s else re.sub(r'([a-zA-Z])([0-9]+)', r'\1^\2', s))


def opt_expr(v):
    """选项里的式子，去掉结尾的「倍」；解析不了（「没有意义」「求不出来」这种）返回 None。"""
    try:
        return to_expr(v.strip().rstrip('倍'))
    except Exception:
        return None


def flat(e):
    """先展开乘积，再把 (a^m)^n、a^m÷a^n 这类带字母指数的幂并成一个幂（m、n 是整数时才成立，课文里的指数都是整数）。"""
    return sp.powdenest(sp.expand(e), force=True)


def equal(ea, eb, subs=None):
    """两个式子相等吗。两边先按恒等变形比；比不上、又给了已知条件（取 a = 1，b = 2）的，代入以后再比。"""
    diff = flat(ea) - flat(eb)
    if diff != 0 and subs:
        diff = flat(ea.subs(subs)) - flat(eb.subs(subs))
    return sp.expand(diff) == 0 or sp.simplify(diff) == 0


def value_of(expr, given):
    """按已知条件求数值。已知 x^m = 3：取 x = 2，m = log(3)/log(2)；已知 10^a = 2：取 a = log(2)/log(10)。
    同一个底数的几个条件（a^m = 2，a^n = 3）就都能用上。求不出来返回 None。"""
    subs = {}
    for lhs, v in given.items():
        e, val = to_expr(lhs), sp.Rational(v)
        if isinstance(e, sp.Symbol):
            subs[e] = val
        elif isinstance(e, sp.Pow):
            b, x = e.base, e.exp
            if isinstance(b, sp.Symbol) and b not in subs:
                subs[b] = sp.Integer(2)
            subs[x] = sp.log(val) / sp.log(subs.get(b, b))
        else:
            return None
    r = sp.N(expr.subs(subs))
    return None if r.free_symbols else r


def given(line):
    """一行里的已知条件：「取 a = 1，b = 2」「已知 a^m = 3，10^a = 2」。
    只认「一个字母、一个数或一个幂 = 一个数」，前面还得是句子的开头；式子链里的「a(2b+3a) = 2×(…)」「a^m·a^n = 2×3」不是赋值。"""
    out = {}
    for lhs, v in re.findall(r'(?<![0-9a-zA-Z^)}(+−·×/])((?:[0-9]+|[a-z])(?:\^(?:\{[0-9a-z+−]+\}|[0-9a-z]))?) = (-?[0-9]+(?:/[0-9]+)?)', line):
        try:
            out[to_expr(lhs)] = sp.Rational(v)
        except Exception:
            pass
    return out


def runs(line):
    """一行里的式子：连续的数学字符，里面有等号。"""
    out, cur = [], ''
    for ch in line + '\n':
        if ch in MATH:
            cur += ch
        else:
            cur = ' '.join(cur.replace('（', ' ').replace('）', ' ').split())
            if '=' in cur and ALNUM.search(cur.split('=', 1)[1]):
                out.append(cur)
            cur = ''
    return out


def check_chain(run, subs=None):
    """一条式子链逐节验等。返回 (不相等的, 像方程或定义的, 解析不了的)。"""
    run = re.sub(r'^\(\d\)\s*', '', run.strip())
    run = re.sub(r'^\d+\.\s+', '', run)  # 列表序号「1. 」；后面没有空格的「0.29」是小数
    parts = [p.strip() for p in run.split('=') if p.strip()]
    bad, look, unparsed = [], [], []
    for a, b in zip(parts, parts[1:]):
        if not (ALNUM.search(a) and ALNUM.search(b)):
            continue
        try:
            ea, eb = to_expr(a), to_expr(b)
            ok = equal(ea, eb, subs)
        except Exception as e:
            unparsed.append(f'{a} = {b}　（{type(e).__name__}: {str(e)[:70]}）')
            continue
        if ok:
            continue
        # 有一边带着角的名目（∠2 = 142°、∠AOC + ∠BOC = 180°）：是图形给的条件或由图形得出的结论，数字上验不了
        if any(str(v).startswith('∠') for e in (ea, eb) for v in e.free_symbols):
            look.append(f'{a} = {b}　（角的条件或结论）')
            continue
        # 带着线段的名目（AB = AP、BP = AC）：是作图给的条件或由图形得出的结论，数字上验不了
        if any(len(v.name) >= 2 and v.name.isupper() for e in (ea, eb) for v in e.free_symbols):
            look.append(f'{a} = {b}　（线段的条件或结论）')
            continue
        # 一边是单个字母、另一边是式子：是给这个字母起的定义或赋的值，不是要验的等式
        if len(a) == 1 or len(b) == 1:
            look.append(f'{a} = {b}　（定义或赋值）')
            continue
        free = sorted(str(v) for v in (ea - eb).free_symbols)
        if len(free) == 1:
            look.append(f'{a} = {b}　解得 {free[0]} = {sp.solve(sp.Eq(ea, eb), free[0])}')
        else:
            bad.append(f'{a} = {b}')
    return bad, look, unparsed


def parse_quizzes(src):
    out = {}
    for m in re.finditer(r'^```quiz (\w+)\n(.*?)\n```$', src, re.S | re.M):
        fields, cur = {}, None
        for line in m.group(2).split('\n'):
            k = re.match(r'^([A-Za-z]+): ?(.*)$', line)
            if k:
                cur = k.group(1)
                fields[cur] = k.group(2)
            elif cur:
                fields[cur] += '\n' + line
        out[m.group(1)] = fields
    return out


def check_quiz(qid, f, want):
    """一道选择题和期望比。不对返回说明，对返回空串。"""
    opts = {k: f.get(k, '') for k in 'ABCD'}
    ans = f.get('answer', '')
    if ans not in opts or any(not v for v in opts.values()):
        return f'{qid}：选项或 answer 不完整'
    kind = want['kind']
    if kind in ('wrong', 'right'):
        holds = {}
        for k, v in opts.items():
            try:
                a, b = v.split('=')
                holds[k] = equal(to_expr(a), to_expr(b))
            except Exception:
                holds[k] = False
        wrong = sorted(k for k, h in holds.items() if not h)
        goal = [ans] if kind == 'wrong' else [k for k in opts if k != ans]
        return '' if wrong == goal else f'{qid}：不成立的等式是 {wrong}，应该是 {goal}（answer 是 {ans}）'
    if kind == 'solve':
        sols = sp.solve(sp.Eq(to_expr(want['lhs']), to_expr(want['rhs'])), sp.Symbol(want['sym']))
        hit = sorted(k for k, v in opts.items() if v.strip() in [str(x) for x in sols])
        return '' if hit == [ans] else f'{qid}：解是 {sols}，写着解的选项是 {hit}，answer 是 {ans}'
    goal = [ans] if kind != 'notequal' else [k for k in opts if k != ans]
    if kind == 'count':
        n = len(sp.Add.make_args(sp.expand(to_expr(want['expr']))))
        hit = sorted(k for k, v in opts.items() if v.strip().rstrip(' 项') == str(n))
        what = f'展开后 {n} 项'
    elif kind == 'pair':
        want_parts = [to_expr(p) for p in want['expr'].split('，')]
        hit = sorted(k for k, v in opts.items() if len(v.split('，')) == len(want_parts) and all(equal(to_expr(a), b) for a, b in zip(v.split('，'), want_parts)))
        what = f'逐个等于「{want["expr"]}」'
    elif kind == 'deg':
        val = to_expr(want['expr'])
        def deg(v):
            m = re.search(r'(-?[0-9]+(?:\.[0-9]+)?)\s*°', v)
            return sp.Rational(m.group(1)) if m else None
        hit = sorted(k for k, v in opts.items() if (d := deg(v)) is not None and equal(d, val))
        what = f'写的度数等于 {want["expr"]}°'
    elif kind == 'sci':
        val = to_expr(want['expr'])
        sci_form = re.compile(r'\s*([0-9.]+)×10\^?\{?[-−0-9]+\}?\s*')
        hit = sorted(k for k, v in opts.items() if (m := sci_form.fullmatch(v)) and equal(to_expr(v), val) and 1 <= sp.Rational(m.group(1)) < 10)
        what = f'值等于 {want["expr"]}、乘号前面在 1 到 10 之间'
    elif kind in ('value', 'approx'):
        val = value_of(to_expr(want['expr']), want.get('given', {})) if kind == 'value' else to_expr(want['expr'])
        if val is None:
            return f'{qid}：按已知条件求不出值，检查 given 的写法'
        tol = sp.Rational(want.get('tol', '0')) if kind == 'approx' else sp.Rational(1, 10**9)
        def near(e):
            try:
                return e is not None and abs(sp.N(e - val)) <= tol * max(1, abs(sp.N(val)))
            except Exception:
                return False
        hit = sorted(k for k, v in opts.items() if near(opt_expr(v)))
        what = f'数值等于 {sp.N(val, 8)}'
    else:
        val = sp.expand(to_expr(want['expr']))
        hit = sorted(k for k, v in opts.items() if (e := opt_expr(v)) is not None and equal(e, val))
        what = f'等于 {want["expr"]}'
    return '' if hit == goal else f'{qid}：{what}的选项是 {hit}，应该是 {goal}（answer 是 {ans}）'


def check_tables(src):
    """数据表：表头是「…次数 n」，下面有「…次数 m」和「…频率 m/n」两行的，逐个验 m/n，保留的小数位数按表里写的
    （四舍五入）；表后面紧跟的折线图（fig freq）的 n= 和 vals= 要和表一致。返回不对的地方。"""
    bad, n_checked = [], 0
    for m in re.finditer(r'((?:^\|.*\|\s*$\n?)+)', src, re.M):
        rows = [[c.strip().replace(' ', '') for c in r.strip().strip('|').split('|')] for r in m.group(1).strip().split('\n')]
        if len(rows) < 4 or not re.match(r'^.{0,8}(次)?数n$', rows[0][0]):
            continue
        row_m = next((r for r in rows[2:] if re.match(r'^.{0,8}(次)?数m$', r[0])), None)
        row_f = next((r for r in rows[2:] if re.match(r'^.{0,8}(频率|率)m/n$', r[0])), None)
        if not row_m or not row_f or len(row_m) != len(row_f) or len(row_m) != len(rows[0]):
            bad.append(f'数据表「{rows[0][0]}」的次数行和频率行的格数对不上')
            continue
        for n, mm, f in zip(rows[0][1:], row_m[1:], row_f[1:]):
            try:
                val = sp.Rational(int(mm), int(n))
                digits = len(f.split('.')[1]) if '.' in f else 0
                q = 10 ** digits
                want = sp.Rational(sp.floor(val * q + sp.Rational(1, 2)), q)  # 四舍五入
            except (ValueError, ZeroDivisionError):
                bad.append(f'数据表「{rows[0][0]}」里有写不清的数：n={n}，m={mm}，频率={f}')
                continue
            n_checked += 1
            if sp.Rational(f) != want:
                bad.append(f'数据表「{rows[0][0]}」：{mm}/{n} 四舍五入以后应是 {float(want):.{digits}f}，表里写的是 {f}')
        # 表后面紧跟的折线图（中间没有别的代码块）；乒乓球的抽查表那种没配图的就跳过
        k = src.find('```fig freq', m.end())
        if k >= 0 and src[m.end():k].count('```') == 0:
            spec = src[k:src.index('\n', k)]
            ns = re.search(r'\bn=([\d,]+)', spec).group(1).split(',')
            vals = re.search(r'\bvals=([\d.,]+)', spec).group(1).split(',')
            if ns != rows[0][1:] or [sp.Rational(v) for v in vals] != [sp.Rational(v) for v in row_f[1:]]:
                bad.append(f'数据表「{rows[0][0]}」下面的折线图和表里的数不一致')
    return bad


def check_lesson(path, expect=None):
    """返回 (这一篇的问题清单, 统计)。问题清单是空的就是全对。"""
    expect = expect or {}
    src = re.sub(r'^---\n.*?\n---\n', '', open(path, encoding='utf-8').read(), count=1, flags=re.S)
    allow = set(expect.get('_allow', []))
    bad, look, unparsed, cond, total = [], [], [], [], 0
    bad += check_tables(src)

    # 式子链：去掉 fig 代码块（里面是画图参数）、HTML 块、题目的四个选项行和 figA 到 figD（由选择题核对管）
    body, in_fig, carry = [], False, {}
    for raw in src.split('\n'):
        line = re.sub(r'^(?:>\s?)+', '', raw)
        in_fig = line.startswith('```fig') or (in_fig and not line.startswith('```'))
        # 题目里「已知 a^m = 3」这样的条件，带到这道题的其他行
        if line.startswith('```'):
            carry = {}
        elif line.startswith('q:'):
            carry = given(line)
        if not in_fig and not re.match(r'^[A-D]: ', line) and not re.match(r'^fig[A-F]: ', line) and not line.lstrip().startswith('<'):
            body.append((re.sub(r'^- ', '', line), dict(carry)))
    for line, carry in body:
        subs = {**carry, **given(line)}
        for run in runs(line):
            total += 1
            b, l, u = check_chain(run, subs)
            bad += [x for x in b if x not in allow]
            cond += [x for x in b if x in allow]
            look += l
            unparsed += u
    for chain in expect.get('_identities', []):
        total += 1
        b, _, u = check_chain(chain)
        bad += b
        unparsed += u

    # 线稿：有事实文件（<课文名>.figs.json）的课文，按坐标重算每个角的度数和平行、垂直关系
    # 事实文件的名字和期望文件一样：<册>-<节>.figs.json
    figs_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lesson-math', os.path.basename(os.path.dirname(path)) + '-' + os.path.basename(path)[:-3] + '.figs.json')
    figs = 0
    if os.path.exists(figs_path):
        sys.path.insert(0, os.path.dirname(figs_path))
        import plane_figs
        figs, bad_figs = plane_figs.check(path, figs_path)
        bad += bad_figs

    quizzes = parse_quizzes(src)
    for qid, expr in expect.get('_inputs', {}).items():
        f = quizzes.get(qid)
        if not f or not f.get('accepts'):
            bad.append(f'{qid}：找不到这道填空题或它的 accepts')
            continue
        val = sp.expand(to_expr(expr))
        off = [a.strip() for a in re.split(r'[,，]', f['accepts']) if not equal(to_answer(a.strip()), val)]
        if off:
            bad.append(f'{qid}：{expr} 的结果和这些「算对的写法」不相等：{off}')
    for qid, want in expect.items():
        if qid.startswith('_'):
            continue
        if qid not in quizzes:
            bad.append(f'{qid}：课文里没有这道题')
            continue
        try:
            bad.append(check_quiz(qid, quizzes[qid], want))
        except Exception as ex:
            bad.append(f'{qid}：核对时出错 {type(ex).__name__}: {str(ex)[:90]}')
    bad = [b for b in bad if b]
    return bad, dict(chains=total, quizzes=len(quizzes), checked=sum(1 for k in expect if not k.startswith('_')),
                     inputs=len(expect.get('_inputs', {})), look=look, unparsed=unparsed, cond=cond, figs=figs)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    verbose = '-v' in sys.argv
    jobs = []
    if '--all' in sys.argv:
        expects = {}
        for f in sorted(glob.glob('scripts/lesson-math/*.json')):
            if f.endswith('.figs.json'):        # 线稿的事实文件不是期望文件，由 check_lesson 自己找
                continue
            e = json.load(open(f, encoding='utf-8'))
            expects[os.path.normpath(e['_lesson'])] = e
        for path in sorted(glob.glob('src/content/courses/*/*.md')):
            jobs.append((path, expects.get(os.path.normpath(path))))
    elif args:
        jobs.append((args[0], json.load(open(args[1], encoding='utf-8')) if len(args) > 1 else None))
    else:
        print(__doc__)
        sys.exit(2)

    failed = 0
    for path, expect in jobs:
        t0 = time.time()
        bad, info = check_lesson(path, expect)
        tag = os.path.basename(os.path.dirname(path)) + '/' + os.path.basename(path)
        figs_note = f"线稿 {info['figs']} 个角，" if info['figs'] else ''
        print(f"{'FAIL' if bad else '  ok'}  {tag}：式子链 {info['chains']} 条，选择题 {info['checked']}/{info['quizzes']} 道逐项核对，填空题 {info['inputs']} 道，{figs_note}{time.time() - t0:.1f} 秒")
        for b in bad:
            print('       ' + b)
        notes = info['look'] + info['unparsed'] + info['cond']
        if notes:
            print(f"       另有 {len(notes)} 条是方程、定义、给定条件或解析不了的，没有当作对错：{'都列在下面' if verbose else '加 -v 列出来'}")
            if verbose:
                for n in notes:
                    kind = '解析不了' if n in info['unparsed'] else '给定条件' if n in info['cond'] else '方程或定义'
                    print(f'       {kind}　{n}')
        failed += bool(bad)
    if failed:
        print(f'\n课文代数核对：{failed} 篇有问题。')
        sys.exit(1)
    print(f'\n课文代数核对：{len(jobs)} 篇都对上。')


if __name__ == '__main__':
    main()
