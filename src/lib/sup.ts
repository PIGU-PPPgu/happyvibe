/**
 * 课页里的上标记法：x^2、10^{−3} 渲染时写成上标。
 * 指数是一个字母或数字时直接写；带运算、带符号的用花括号括起来：a^{m+n}、10^{−3}。
 * 只在文字里认。代码、代码块、题目的源码、学生填的答案里原样保留。
 * 构建期（lib/courseRender.ts）和浏览器里（lib/courseClient.ts）用同一份，不带别的东西。
 */
export const supText = (s: string): string =>
  s.replace(/\^(\{[^{}]+\}|[0-9A-Za-z])/g, (all, e: string) => `<sup>${e.startsWith('{') ? e.slice(1, -1) : e}</sup>`);

/** 一段 HTML 里只有标签之间的文字认上标记法；code、pre、script 里面不动 */
export function supHtml(html: string): string {
  return html.replace(/(<(?:code|pre|script)\b[\s\S]*?<\/(?:code|pre|script)>|<[^>]+>)|([^<]+)/g, (all, keep: string | undefined, text: string | undefined) =>
    keep ? keep : supText(text ?? ''),
  );
}

/** Markdown 里写成 $$ … $$ 的是一行公式：居中、放大。相邻的两行公式在 Markdown 里同属一段，这里拆成两行 */
export const formulaHtml = (html: string): string =>
  html.replace(/<p>((?:\s*\$\$[^$]*\$\$\s*)+)<\/p>/g, (_, body: string) =>
    [...body.matchAll(/\$\$\s*([\s\S]*?)\s*\$\$/g)].map((m) => `<p class="co-formula">${m[1]}</p>`).join(''),
  );
