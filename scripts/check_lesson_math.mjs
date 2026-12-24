// 课文代数核对的入口：找一个装了 sympy 的 python 来跑 scripts/check_lesson_math.py（PATH 里的 python3 不一定有）
// 用法：node scripts/check_lesson_math.mjs --all [-v]；也可以用 PYTHON_FOR_MATH 指定 python
import { spawnSync } from 'node:child_process';

const candidates = [...new Set([process.env.PYTHON_FOR_MATH, 'python3', '/usr/bin/python3', 'python3.9', 'python3.10', 'python3.11', 'python3.12', 'python3.13'].filter(Boolean))];
const args = process.argv.slice(2);
for (const py of candidates) {
  if (spawnSync(py, ['-c', 'import sympy'], { stdio: 'ignore' }).status !== 0) continue;
  process.exit(spawnSync(py, ['scripts/check_lesson_math.py', ...args], { stdio: 'inherit' }).status ?? 1);
}
console.error('check_lesson_math：找不到装了 sympy 的 python。pip install sympy，或者用 PYTHON_FOR_MATH 指定一个装了 sympy 的 python。');
process.exit(2);
