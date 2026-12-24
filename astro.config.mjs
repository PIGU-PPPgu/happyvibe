// @ts-check
import { defineConfig } from 'astro/config';
import { visit } from 'unist-util-visit';

// GitHub Pages 项目站部署时用 PUBLIC_BASE=/happyvibe/ 构建；Vercel/根域名留空即可
const base = process.env.PUBLIC_BASE || '/';

/** Markdown 里的绝对路径图片/文件链接加上 base 前缀（GitHub Pages 项目站必需） */
function remarkBaseAssets() {
  const prefix = base === '/' ? '' : base.replace(/\/$/, '');
  return (tree) => {
    visit(tree, 'image', (node) => {
      if (node.url.startsWith('/')) node.url = `${prefix}${node.url}`;
    });
    visit(tree, 'link', (node) => {
      if (node.url.startsWith('/') && !node.url.startsWith('//')) node.url = `${prefix}${node.url}`;
    });
  };
}

/** 课文里的 ```quiz q1、```island <名> <图题>、```video <名> <图题> 和 ```fig <图意>：默认渲染只留语言名，附加的那一段会丢。
 *  这里把语言和附加信息写进属性，渲染成 HTML 以后 lib/courseRender.ts 才认得出来。 */
export function remarkCourseFences() {
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return (tree) => {
    visit(tree, 'code', (node) => {
      if (!['quiz', 'island', 'video', 'fig'].includes(node.lang)) return;
      const meta = esc(String(node.meta || '').replace(/"/g, '&quot;'));
      node.type = 'html';
      node.value = `<pre class="co-fence" data-lang="${node.lang}" data-meta="${meta}"><code>${esc(node.value)}</code></pre>`;
    });
  };
}

export default defineConfig({
  site: process.env.PUBLIC_SITE || 'https://pigupppgu.github.io',
  base,
  trailingSlash: 'ignore',
  markdown: {
    // 关闭 Shiki 内联深色代码块（浅色模式下会变成黑框）；样式由 tokens.css 的 .prose pre 接管
    syntaxHighlight: false,
    remarkPlugins: [remarkBaseAssets, remarkCourseFences],
  },
  build: {
    inlineStylesheets: 'auto',
  },
});
