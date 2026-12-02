// 工具箱条目校验：node scripts/check_tools.mjs
// 逐条解析 src/content/tools/*.md：先过 schema（与 Astro 构建同一份），再查进了推荐的条目是否配齐。
// 推荐页上的每一条都要有截图、能点开、写明依据，正文不能还是模板文字。任一条出错退出码 1。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { toolSchema } from '../src/data/tool-schema.ts';
import { parseFrontmatter } from './lib/frontmatter.mjs';
import { EMOJI_RE, FILLER_WORDS } from './lib/check_skills_core.mjs';

const DIR = 'src/content/tools';
/** 模板里留给示例的两种正文 */
const BOILERPLATE = [/示例条目/, /点右侧「访问」直达。用 AI 做东西时/];
/** 名称后面不能带解释性括号（AGENTS.md 文风红线） */
const PAREN_NAME = /[（(][^（()）]*[）)]/;

// 站内地址在 public/ 下要有对应的文件或目录首页
const publicTarget = (href) => {
  const clean = href.split(/[?#]/)[0];
  const rel = clean.replace(/^\//, '');
  const base = join('public', rel);
  if (existsSync(base)) return base;
  return existsSync(join(base, 'index.html')) ? join(base, 'index.html') : null;
};

const checkPick = (slug, d, body) => {
  const errors = [];
  const p = d.pick;
  // 这几条对所有条目生效
  if (PAREN_NAME.test(d.name)) errors.push(`名称「${d.name}」带着解释性括号，只留名字`);
  if (d.image && !publicTarget(d.image)) errors.push(`配图不存在：${d.image}`);

  // 以下只管进了推荐的条目
  if (!p) return errors;
  if (!d.image) errors.push('进了推荐却没有配图');
  const href = p.href ?? d.url;
  if (!href) errors.push('进了推荐却没有能点开的地址，填 url 或 pick.href');
  else if (href.startsWith('/') && !publicTarget(href)) errors.push(`站内地址不存在：${href}`);
  if (p.lesson && !existsSync(join('src/content/lessons', `${p.lesson}.md`))) errors.push(`相关课程不存在：${p.lesson}`);
  if (BOILERPLATE.some((re) => re.test(body))) errors.push('正文还是模板文字，写清这个工具再进推荐');
  if (!/\d{4}-\d{2}-\d{2}|依据/.test(p.checked)) errors.push(`依据要写明是哪天核对的，或者依据站内哪份材料：${p.checked}`);
  const text = [d.name, p.audience, p.why, p.cost, p.start].join('\n');
  const emoji = text.match(EMOJI_RE);
  if (emoji) errors.push(`推荐文字含 emoji：${[...new Set(emoji)].join(' ')}`);
  for (const f of FILLER_WORDS) if (text.includes(f)) errors.push(`推荐文字含「${f}」，属于填充词或替读者下结论`);
  return errors;
};

const files = readdirSync(DIR).filter((f) => f.endsWith('.md')).sort();
let failed = 0;
let picked = 0;
for (const file of files) {
  const slug = file.replace(/\.md$/, '');
  const { data, body } = parseFrontmatter(readFileSync(join(DIR, file), 'utf8'));
  const parsed = toolSchema.safeParse(data);
  if (!parsed.success) {
    failed++;
    console.error(`✗ ${slug}`);
    for (const issue of parsed.error.issues) console.error(`    ${issue.path.join('.') || '(根)'}：${issue.message}`);
    continue;
  }
  if (parsed.data.pick) picked++;
  const errors = checkPick(slug, parsed.data, body);
  if (errors.length) {
    failed++;
    console.error(`✗ ${slug}`);
    for (const e of errors) console.error(`    ${e}`);
  } else {
    console.log(`✓ ${slug}`);
  }
}
console.log(`check_tools：${files.length} 条，${picked} 条进推荐，${failed} 条出错`);
process.exit(failed ? 1 : 0);
