// 小件自测：无头 Chrome（软件 WebGL）逐个加载 ?selftest=1，深色、浅色、手机宽各跑一遍，
// 读页面里 __HV__{…}__HV__ 报告，报错和没过的断言都列出来，全过才 PASS。
// 要测的是：场景搭得对不对、点得到不到、面板上的数和场景是否同源；闯关小件还要能把一局从头走到成绩单。
// 用法：node scripts/test_islands.mjs [<名>...]（不带参数跑全部）
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';

const exec = promisify(execFile);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const report = JSON.parse(await readFile('scripts/.islands-report.json', 'utf8'));
const only = process.argv.slice(2);
const names = only.length ? only : Object.keys(report);
// 无头 Chrome 的合成器对 WebGL 拍出空帧，但软件 WebGL 照常算、能读像素，自测够用
const FLAGS = ['--headless=new', '--disable-gpu-sandbox', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--virtual-time-budget=9000', '--dump-dom'];
const RUNS = [
  { name: '深色', query: '', size: '1280,800' },
  { name: '浅色', query: '&theme=light', size: '1280,800' },
  { name: '手机宽', query: '', size: '390,800' },
];

async function fetchReport(slug, run) {
  const url = `file://${process.cwd()}/public/islands/${slug}.html?selftest=1${run.query}`;
  let dom;
  try {
    const { stdout } = await exec(CHROME, [...FLAGS, `--window-size=${run.size}`, url], { maxBuffer: 32 * 1024 * 1024, timeout: 90000 });
    dom = stdout;
  } catch (e) {
    return { err: 'chrome 运行失败: ' + String(e.message).slice(0, 160) };
  }
  const m = dom.match(/__HV__(\{[\s\S]*?\})__HV__/);
  if (!m) return { err: '无自测报告（页面没执行到自测，多半是脚本报错或 WebGL 没起来）' };
  try {
    return { report: JSON.parse(m[1]) };
  } catch {
    return { err: '自测报告解析失败' };
  }
}

let failed = 0;
for (const slug of names) {
  if (!report[slug]) {
    failed++;
    console.log(`FAIL ${slug}: 未构建（scripts/.islands-report.json 里没有）`);
    continue;
  }
  let pass = true;
  let checks = 0;
  const notes = [];
  for (const run of RUNS) {
    const { err, report: r } = await fetchReport(slug, run);
    if (err) {
      pass = false;
      notes.push(`${run.name}: ${err}`);
      continue;
    }
    checks = Math.max(checks, (r.checks || []).length);
    if (r.errors && r.errors.length) {
      pass = false;
      notes.push(`${run.name} 报错: ${r.errors.join(' | ').slice(0, 240)}`);
    }
    for (const c of (r.checks || []).filter((c) => !c.pass)) notes.push(`${run.name} 断言失败「${c.name}」${c.detail ? '：' + String(c.detail).slice(0, 120) : ''}`);
  }
  if (notes.length) {
    pass = false;
    failed++;
  }
  if (pass) console.log(`PASS  ${slug}  ${report[slug].title}  ${checks} 项断言 × ${RUNS.length} 种跑法`);
  else {
    console.log(`FAIL  ${slug}  ${report[slug].title}`);
    for (const n of notes) console.log(`      ${n}`);
  }
}
console.log(failed ? `islands test: ${failed} failed` : 'islands test: all pass');
process.exit(failed ? 1 : 0);
