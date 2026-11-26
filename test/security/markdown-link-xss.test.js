import { describe, it, expect } from 'vitest';
import { renderMarkdown } from '../../src/pages/markdown.js';

// Markdown 页面与后台同源，渲染出的 <a href> 会被浏览器解一次 HTML 实体再当 URL 用。
// 所以只判字面 `javascript:` 不够：`&#106;avascript:` 一样执行。
const dangerous = [
  '[x](javascript:alert(1))',
  '[x](JaVaScRiPt:alert(1))',
  '[x]( JAVASCRIPT:alert(1))',
  '[x](java\tscript:alert(1))',
  '[x](&#106;avascript:alert(1))',
  '[x](&#106avascript:alert(1))',
  '[x](&#x6a;avascript:alert(1))',
  '[x](java&#115;cript:alert(1))',
  '[x](javascript&colon;alert(1))',
  '[x](vbscript:msgbox(1))',
  '[x](data:text/html,<script>alert(1)</script>)',
];

describe('Markdown 链接协议过滤', () => {
  for (const md of dangerous) {
    it(`危险链接被改写为 #：${md}`, () => {
      const html = renderMarkdown(md);
      expect(html).not.toMatch(/href="\s*(javascript|vbscript|data):/i);
      expect(html).not.toMatch(/href="[^"]*(javascript|vbscript|data):/i);
    });
  }

  it('实体编码的 javascript: 不会原样留在 href 里', () => {
    const html = renderMarkdown('[x](&#106;avascript:alert(1))');
    expect(html).toContain('href="#"');
    expect(html).not.toContain('&#106;');
  });

  it('普通链接、相对链接与 data: 图片不受影响', () => {
    expect(renderMarkdown('[x](https://example.com/a?b=1)')).toContain('href="https://example.com/a?b=1"');
    expect(renderMarkdown('[x](/p/docs/intro)')).toContain('href="/p/docs/intro"');
    expect(renderMarkdown('[x](#anchor)')).toContain('href="#anchor"');
    expect(renderMarkdown('![x](data:image/png;base64,iVBORw0KGgo=)'))
      .toContain('src="data:image/png;base64,iVBORw0KGgo="');
  });
});
