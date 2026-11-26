import { marked } from 'marked';

// Slug logic must stay in sync between renderMarkdown and extractHeadings.
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w一-鿿\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim() || 'heading';
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Module-level state reset before each parse (marked.parse is synchronous).
let _usedIds = {};

// 浏览器在解析 href 之前会先解一次 HTML 实体（`&#106;avascript:` 就是 javascript:），
// 所以判协议前必须按浏览器的方式解一轮实体，否则实体编码是现成的绕过通道。
// 只解一层：`&amp;#106;` 在浏览器里仍是字面 `&#106;`，这里同样不解第二次。
const NAMED_ENTITIES = { colon: ':', tab: '\t', newline: '\n', amp: '&', sol: '/', semi: ';' };
function decodeEntities(s) {
  return s.replace(/&(#[xX][0-9a-fA-F]+|#\d+|colon|tab|newline|amp|sol|semi);?/gi, (m, e) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X'
        ? parseInt(e.slice(2), 16)
        : parseInt(e.slice(1), 10);
      if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return m;
      try { return String.fromCodePoint(cp); } catch { return m; }
    }
    return NAMED_ENTITIES[e.toLowerCase()] ?? m;
  });
}

// 浏览器解析 URL 时会忽略 scheme 里的控制符与空白（`jav\tascript:` 一样能执行），
// 所以先解实体、再剔掉 U+0000–U+0020 与 DEL，最后判前缀。
function isUnsafeUrl(href, kind) {
  if (!href) return false;
  const s = decodeEntities(String(href)).replace(/[\u0000-\u0020\u007f]/g, '').toLowerCase();
  if (s.startsWith('javascript:') || s.startsWith('vbscript:')) return true;
  // data: 只拦链接：<a href="data:text/html,..."> 会在同源执行脚本；
  // <img src="data:image/png;base64,..."> 是正常用法，且图片上下文不执行脚本。
  return kind === 'link' && s.startsWith('data:');
}

const ALERT_LABELS = {
  note: '注意', tip: '提示', important: '重要', warning: '警告', caution: '当心',
};

// $$...$$ / $...$ 交给前端 KaTeX 渲染，服务端只做标记与转义
const mathExtensions = [
  {
    name: 'mathBlock',
    level: 'block',
    start(src) { return src.indexOf('$$'); },
    tokenizer(src) {
      const m = /^\$\$([\s\S]+?)\$\$(?:\n+|$)/.exec(src);
      if (m) return { type: 'mathBlock', raw: m[0], text: m[1].trim() };
    },
    renderer(token) { return `<div class="math math-block">${escapeHtml(token.text)}</div>\n`; },
  },
  {
    name: 'mathInline',
    level: 'inline',
    start(src) { return src.indexOf('$'); },
    tokenizer(src) {
      const m = /^\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s)\$(?!\d)/.exec(src);
      if (m) return { type: 'mathInline', raw: m[0], text: m[1] };
    },
    renderer(token) { return `<span class="math math-inline">${escapeHtml(token.text)}</span>`; },
  },
];

marked.use({
  gfm: true,
  breaks: false,
  extensions: mathExtensions,
  // marked 不做 URL 协议过滤，而页面与后台同源 —— Markdown 里的 javascript:
  // 链接等于给每个访客（含管理员）埋了一个 XSS。渲染前把危险 href 改写掉。
  walkTokens(token) {
    if (token.type !== 'link' && token.type !== 'image') return;
    if (isUnsafeUrl(token.href, token.type)) token.href = '#';
  },
  renderer: {
    // mermaid 代码块交给前端 mermaid.js 渲染，不能进 <pre><code>
    code({ text, lang }) {
      const info = (lang || '').trim().split(/\s+/)[0].toLowerCase();
      if (info === 'mermaid') return `<pre class="mermaid">${escapeHtml(text)}</pre>\n`;
      const cls = info ? ` class="language-${escapeHtml(info)}"` : '';
      return `<pre><code${cls}>${escapeHtml(text)}</code></pre>\n`;
    },
    // GitHub 警告块：> [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION]
    blockquote({ tokens }) {
      const body = this.parser.parse(tokens);
      const m = /^\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i.exec(body);
      if (!m) return `<blockquote>\n${body}</blockquote>\n`;
      const type = m[1].toLowerCase();
      const rest = body.slice(m[0].length).replace(/^<\/p>\n?/, '');
      return `<blockquote class="alert alert-${type}">\n<p class="alert-title">${ALERT_LABELS[type]}</p>\n${rest.startsWith('<') ? rest : '<p>' + rest}</blockquote>\n`;
    },
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      const base = slugify(text.replace(/<[^>]+>/g, ''));
      _usedIds[base] = (_usedIds[base] ?? 0) + 1;
      const id = _usedIds[base] === 1 ? base : `${base}-${_usedIds[base]}`;
      return `<h${depth} id="${id}">${text}</h${depth}>\n`;
    },
  },
});

export function renderMarkdown(md) {
  _usedIds = {};
  return marked.parse(md);
}

// Extract headings for server-side TOC — 与 heading renderer 完全同源。
//
// 逐行正则的旧实现只在「纯文本标题」上碰巧正确：`## See [docs](https://x.y)`
// 渲染出 id="see-docs"，TOC 却算成 "see-docshttpsxy"，锚点直接失效；
// 行内代码、HTML 标签、引用块里的标题同理。现在复用 marked 的 token 流 +
// parseInline（渲染器算 id 用的就是这个），两边不可能再漂移。
export function extractHeadings(md) {
  const headings = [];
  const usedIds = {};
  const walk = (tokens) => {
    for (const t of tokens ?? []) {
      if (t.type === 'heading') {
        const inline = Array.isArray(t.tokens)
          ? marked.Parser.parseInline(t.tokens)
          : marked.parseInline(t.text ?? '');
        const base = slugify(String(inline).replace(/<[^>]+>/g, ''));
        usedIds[base] = (usedIds[base] ?? 0) + 1;
        const id = usedIds[base] === 1 ? base : `${base}-${usedIds[base]}`;
        headings.push({ level: t.depth, text: t.text, id });
        continue;
      }
      if (Array.isArray(t.tokens)) walk(t.tokens);
      if (Array.isArray(t.items)) for (const it of t.items) walk(it.tokens);
    }
  };
  walk(marked.lexer(md));
  return headings;
}
