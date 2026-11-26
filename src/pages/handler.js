import { renderMarkdown, extractHeadings } from './markdown.js';
import { bumpDaily } from '../admin/dailyStats.js';
import { recordAccess } from '../admin/access-stats.js';
// ETag / 304 统一走公共实现（支持 W/ 弱比较、列表、`*`，并回带 Cache-Control）
import { shortEtag, notModified } from '../http-cache.js';

export async function servePage(env, slug, ctx, request) {
  const page = await env.STATS.get('page:' + slug, 'json');
  if (!page) return new Response('Page Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

  if (!page.isPublic) {
    if (!page.accessPassword) return new Response('This page is private', { status: 403 });
    const url = new URL(request.url);
    const urlPwd = url.searchParams.get('pwd');
    const cookies = parseCookies(request.headers.get('Cookie') || '');
    // cookie 名：只含 [A-Za-z0-9_] 的 slug 直接用（保持既有 cookie 有效）；
    // 其余用摘要，避免把非法字符一律替换成 _ 导致 a/b 与 a-b 共用 onimg_p_a_b
    // —— 知道其中一个密码就能读另一个（同密码时）。
    const cookieName = 'onimg_p_' + (/^[A-Za-z0-9_]+$/.test(slug) ? slug : slugDigest(slug));
    if (urlPwd !== null) {
      if (urlPwd !== page.accessPassword) return servePasswordPrompt(slug, page, true);
      const cleanUrl = url.origin + url.pathname;
      return new Response(null, {
        status: 302,
        headers: {
          Location: cleanUrl,
          'Set-Cookie': `${cookieName}=${encodeURIComponent(page.accessPassword)}; Path=/; Max-Age=${7 * 86400}; SameSite=Lax`,
        },
      });
    }
    if (cookies[cookieName] !== page.accessPassword) return servePasswordPrompt(slug, page, false);
  }

  // ── 边缘缓存（2026-11-04）───────────────────────────────────────────────
  // 现状：88 个文档页每个都要回源，gzip 只有 7 KB 却要等 TTFB ~1s ——
  // 性能报告两次都把这条列为最大短板。
  //
  // 只有「公开且无密码」的页能进缓存：
  //   · 私有 / 密码页 → no-store（访问控制必须实时判定，缓存会被别人读到）
  //   · 带 Cookie / Authorization 的请求 → 绕过缓存（可能是属主或已解锁的访客）
  //
  // TTL 取 1 小时 + stale-while-revalidate 1 天：编辑后最坏 1 小时可见新版，
  // 这期间旧副本还能先返回、后台悄悄刷新，用户不必等回源。
  const cache = edgeCache();
  // 内容变更后的「同步重写静态下发」自取请求（见 manage.js refreshPageStatic）：
  // 它是服务端发起的回源，不是真实访客，不能计入访问统计
  const isWarm = request?.headers?.get('X-Onimg-Warm') === '1';
  const shared = !!cache
    && page.isPublic && !page.accessPassword
    && request.method === 'GET'
    && !request.headers.get('Cookie')
    && !request.headers.get('Authorization');

  // 缓存键必须与清理 / 重暖（manage.js purgePageCache、refreshPageStatic）用同一种拼法：
  // /p/<encodeURIComponent(slug)>。此前直接用 request.url，含 '/' 的 slug（如 docs/intro）
  // 存成 /p/docs/intro，而清理删的是 /p/docs%2Fintro —— 删不掉，编辑后旧版最长留 1 小时。
  const cacheKey = shared ? pageCacheRequest(request.url, slug) : null;
  if (cacheKey) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      // 命中也要记访问：计数口径与改造前一致（自取重暖请求除外）
      if (ctx && !isWarm) {
        ctx.waitUntil(recordPageAccess(env, slug, request));
        ctx.waitUntil(bumpDaily(env.STATS, 'pageview'));
      }
      const res = new Response(hit.body, hit);
      res.headers.set('X-Cache', 'HIT');
      return res;
    }
  }

  if (ctx && request && !isWarm) ctx.waitUntil(recordPageAccess(env, slug, request));
  // 按天计数：后台趋势图的真实数据源（自取重暖请求不计入）
  if (ctx && !isWarm) ctx.waitUntil(bumpDaily(env.STATS, 'pageview'));

  // Auto-detect HTML if type is ambiguous or content starts with a doctype/html tag
  const isHtml = page.type === 'html' ||
    (page.type !== 'markdown' && /^\s*(<\s*!DOCTYPE html|<\s*html[\s>])/i.test(page.content));

  const CACHEABLE = 'public, max-age=3600, stale-while-revalidate=86400';
  const PLAIN     = 'public, max-age=0, must-revalidate';

  // 私有 / 密码页必须 private, no-store：宣告 public 等于允许中间缓存保存
  // 一份受访问控制保护的内容（max-age=0 只是要求回源校验，不是不能存）。
  const cacheControl = page.isPublic ? (shared ? CACHEABLE : PLAIN) : 'private, no-store';

  if (isHtml) {
    const res = serveHtmlPage(page, cacheControl);
    // ETag 必须由内容算出来：Response.body 是 ReadableStream，它 .toString() 只会得到
    // "[object ReadableStream]" —— 所有 HTML 页共用同一个假 ETag，且响应里根本没带 ETag
    // 头（永远无法真 304），却可能把「内容已变」的旧缓存判成未修改。
    const etag = shortEtag(`${page.title ?? ''}\u0000${page.content ?? ''}`);
    res.headers.set('ETag', etag);
    // HTML 页的可缓存性同样受上面的 shared 约束
    res.headers.set('Cache-Control', cacheControl);
    const notMod = notModified(request, etag, res.headers);
    if (notMod) return notMod;
    if (cacheKey) storeInEdgeCache(cache, cacheKey, res, ctx);
    return res;
  }

  const body = renderMarkdown(page.content);
  const headings = extractHeadings(page.content);
  let html = renderMdPage(page, body, headings);
  const etag = shortEtag(html);
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': cacheControl,
    'ETag': etag,
  });
  // 传 Headers 而不是普通对象：304 由 notModified 生成，需要带上 Cache-Control
  const notMod = notModified(request, etag, headers);
  if (notMod) return notMod;
  const res = new Response(html, { headers });
  if (cacheKey) storeInEdgeCache(cache, cacheKey, res, ctx);
  return res;
}

/**
 * /p/<slug> 的边缘缓存键（servePage / 清理 / 重暖共用）。
 *
 * 三条路径必须算出同一个 URL，否则清理就是空操作：slug 里可以带 '/'，
 * 所以一律按段整体 encodeURIComponent。
 */
function pageCacheRequest(url, slug) {
  const origin = new URL(url).origin;
  return new Request(origin + '/p/' + encodeURIComponent(slug), { method: 'GET' });
}

/** Cache API 只在 Workers 运行时存在；本地 node-server / 单测里没有 */
function edgeCache() {
  try {
    return (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
  } catch {
    return null;
  }
}

/**
 * 把响应写进边缘缓存（不阻塞返回）。
 *
 * 必须先 clone 再存：响应体只能被消费一次，写缓存不能影响回给客户端的那份。
 */
function storeInEdgeCache(cache, cacheKey, res, ctx) {
  if (!cache || !cacheKey) return;
  const stored = new Response(res.clone().body, { headers: new Headers(res.headers) });
  const p = cache.put(cacheKey, stored).catch(() => {});
  if (ctx?.waitUntil) ctx.waitUntil(p);
}

/**
 * 页面被编辑 / 删除 / 改了可见性时，主动清掉它的边缘缓存。
 *
 * 光靠 TTL 过期不够：编辑者自己改完刷新却看到旧版，会以为没保存成功。
 * 与 proto 的版本化思路一致 —— 内容变了就让旧副本立刻失效。
 */
export async function invalidatePageCache(slug, request) {
  const cache = edgeCache();
  if (!cache || !slug || !request?.url) return;
  const key = pageCacheRequest(request.url, slug);
  await cache.delete(key).catch(() => {});
}

// ── HTML page ─────────────────────────────────────────────────────────────

function renderMdPage(page, body, headings) {
  const hasToc = headings.length >= 2;
  const minLevel = hasToc ? Math.min(...headings.map(h => h.level)) : 1;

  // 扩展语法按需加载：只有正文用到才注入对应 CDN 资源
  const hasMermaid = body.includes('<pre class="mermaid">');
  const hasMath = body.includes('class="math ');
  const hasCode = body.includes('<code class="language-');

  const mathHead = hasMath
    ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">`
    : '';
  const codeHead = hasCode
    ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/highlight.js@11.10.0/styles/github-dark.min.css">`
    : '';

  const mermaidScript = hasMermaid ? `
<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
  mermaid.initialize({ startOnLoad: true, securityLevel: 'strict', theme: 'neutral' });
</script>` : '';

  const mathScript = hasMath ? `
<script type="module">
  import katex from 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.mjs';
  document.querySelectorAll('.math').forEach(function(el) {
    try {
      katex.render(el.textContent, el, { displayMode: el.classList.contains('math-block'), throwOnError: false });
    } catch (e) { /* 保留源码文本 */ }
  });
</script>` : '';

  const codeScript = hasCode ? `
<script type="module">
  import hljs from 'https://cdn.jsdelivr.net/npm/highlight.js@11.10.0/es/highlight.min.js';
  // hljs 模块名别名；语言名做白名单校验，避免拼出任意 CDN 路径
  const ALIAS = { js: 'javascript', ts: 'typescript', sh: 'bash', shell: 'bash', yml: 'yaml', py: 'python', md: 'markdown', html: 'xml', jsx: 'javascript', tsx: 'typescript' };
  const langs = new Set();
  document.querySelectorAll('code[class^="language-"]').forEach(function(el) {
    const raw = el.className.slice('language-'.length);
    if (!/^[a-z0-9+#-]{1,20}$/.test(raw)) return;
    langs.add(ALIAS[raw] || raw);
  });
  await Promise.all([...langs].map(async function(name) {
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/highlight.js@11.10.0/es/languages/' + name + '.min.js');
      hljs.registerLanguage(name, mod.default);
    } catch (e) { /* 未知语言：跳过高亮 */ }
  }));
  document.querySelectorAll('code[class^="language-"]').forEach(function(el) {
    const raw = el.className.slice('language-'.length);
    const name = ALIAS[raw] || raw;
    if (!hljs.getLanguage(name)) return;
    el.className = 'language-' + name;
    hljs.highlightElement(el);
  });
</script>` : '';

  const tocItems = hasToc ? headings.map(h => {
    const indent = h.level - minLevel;
    return `        <a href="#${h.id}" class="toc-a toc-l${indent}">${esc(h.text)}</a>`;
  }).join('\n') : '';

  const tocSidebar = hasToc ? `
  <aside class="toc-sidebar" aria-label="目录">
    <div class="toc-inner">
      <div class="toc-hd">目录</div>
      <nav class="toc-nav">
${tocItems}
      </nav>
    </div>
  </aside>` : '';

  return `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(page.title || page.slug)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<!-- 字体异步加载：与主页/后台同一写法。同步 <link> 会阻塞首屏，
     而 fonts.googleapis.com 在部分网络不可达时会白屏数秒。 -->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet"></noscript>
${mathHead}${codeHead}
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    margin: 0;
    color: #1c1c1c;
    background:
      radial-gradient(ellipse 90% 50% at 50% -10%, rgba(0,0,0,.035), transparent 55%),
      #f4f4f2;
    line-height: 1.8;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  .page-layout {
    display: flex;
    max-width: 1600px;
    margin: 0 auto;
    padding: 0 32px;
    gap: 48px;
    align-items: flex-start;
    justify-content: center;
  }
  /* 无目录时内容区水平居中 */
  .page-layout.no-toc { justify-content: center; }
  .page-layout.no-toc .prose { margin-left: auto; margin-right: auto; }

  .prose {
    flex: 0 1 1280px;
    width: 100%;
    min-width: 720px;
    max-width: 1280px;
    margin: 40px 0 80px;
    padding: 52px 56px 64px;
    background: #fffefb;
    border: 1px solid rgba(0,0,0,.06);
    border-radius: 18px;
    box-shadow:
      0 1px 0 rgba(255,255,255,.8) inset,
      0 18px 50px rgba(0,0,0,.05),
      0 2px 8px rgba(0,0,0,.03);
  }
  .prose > :first-child { margin-top: 0; }

  h1,h2,h3,h4,h5,h6 {
    font-weight: 700; line-height: 1.28; scroll-margin-top: 28px;
    letter-spacing: -.025em; color: #111;
  }
  h1 { font-size: 2.15rem; margin: 0 0 .55em; padding-bottom: .45em; border-bottom: 1px solid #eceae4; }
  h2 { font-size: 1.45rem; margin: 2.1em 0 .55em; padding-bottom: .35em; border-bottom: 1px solid #f0eee8; }
  h3 { font-size: 1.15rem; margin: 1.7em 0 .45em; }
  h4 { font-size: 1.02rem; margin: 1.4em 0 .4em; color: #2a2a2a; }
  p  { margin: 1em 0; color: #2e2e2e; }
  a  {
    color: #171717;
    text-decoration: underline;
    text-decoration-color: #d4d0c8;
    text-underline-offset: 3px;
    text-decoration-thickness: 1px;
    transition: text-decoration-color .15s;
  }
  a:hover { text-decoration-color: #171717; }
  strong { color: #111; font-weight: 700; }
  em { color: #3a3a3a; }

  code {
    background: #f3f1eb;
    padding: 2px 6px;
    border-radius: 5px;
    font-size: .86em;
    font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace;
    color: #2a2a2a;
    border: 1px solid rgba(0,0,0,.04);
  }
  pre {
    background: #161616;
    color: #ececec;
    padding: 20px 22px;
    border-radius: 12px;
    overflow-x: auto;
    margin: 1.5em 0;
    border: 1px solid #222;
    box-shadow: 0 8px 24px rgba(0,0,0,.12);
  }
  pre code { background: none; padding: 0; border: none; color: inherit; font-size: .88em; }
  /* mermaid 图表容器：渲染前隐藏源码，渲染后为浅色画布 */
  pre.mermaid {
    background: #fffefb;
    color: transparent;
    border: 1px solid #ebe8e1;
    box-shadow: none;
    text-align: center;
    overflow-x: auto;
  }
  pre.mermaid[data-processed="true"] { color: inherit; }
  pre.mermaid svg { max-width: 100%; height: auto; }
  /* hljs 主题只负责着色，容器样式沿用 pre */
  pre code.hljs { background: none; padding: 0; }

  /* 数学公式 */
  .math-block { margin: 1.5em 0; text-align: center; overflow-x: auto; overflow-y: hidden; }
  .math-inline { white-space: nowrap; }

  /* GitHub 警告块 */
  blockquote.alert { border-left-width: 3px; background: #f7f5f0; }
  .alert-title { font-weight: 700; margin: 0 0 .3em; font-size: .9em; letter-spacing: .02em; }
  .alert-note      { border-left-color: #6b8fd4; } .alert-note .alert-title      { color: #3f63a8; }
  .alert-tip       { border-left-color: #62a87c; } .alert-tip .alert-title       { color: #3d7a55; }
  .alert-important { border-left-color: #9a7ec8; } .alert-important .alert-title { color: #6f52a0; }
  .alert-warning   { border-left-color: #d8a94a; } .alert-warning .alert-title   { color: #9c751f; }
  .alert-caution   { border-left-color: #d47a72; } .alert-caution .alert-title   { color: #a8443b; }

  /* 任务列表 */
  li:has(> input[type="checkbox"]) { list-style: none; margin-left: -1.2em; }
  li > input[type="checkbox"] { margin-right: .5em; accent-color: #4a4a4a; }

  blockquote {
    border-left: 3px solid #d8d4cc;
    margin: 1.4em 0;
    padding: .7em 1.1em;
    color: #5a5a5a;
    background: #f7f5f0;
    border-radius: 0 10px 10px 0;
  }
  blockquote p { color: inherit; margin: .4em 0; }
  hr { border: none; border-top: 1px solid #ebe8e1; margin: 2.4em 0; }
  img {
    max-width: 100%;
    border-radius: 12px;
    margin: 1.2em 0;
    box-shadow: 0 8px 28px rgba(0,0,0,.06);
  }
  ul, ol { padding-left: 1.35em; margin: 1em 0; color: #2e2e2e; }
  li { margin: .4em 0; padding-left: .15em; }
  li::marker { color: #a8a49c; }

  table {
    border-collapse: separate; border-spacing: 0;
    width: 100%; margin: 1.5em 0;
    border: 1px solid #ebe8e1; border-radius: 12px; overflow: hidden;
    font-size: .94em;
  }
  th, td { border-bottom: 1px solid #f0eee8; padding: 11px 16px; text-align: left; }
  th { background: #f7f5f0; font-weight: 600; color: #3a3a3a; font-size: .88em; letter-spacing: .01em; }
  tr:last-child td { border-bottom: none; }
  tr:nth-child(even) td { background: #fcfbf8; }

  .meta {
    font-size: .8rem; color: #9a968e; margin: -.4em 0 2em;
    font-weight: 500; letter-spacing: .02em;
  }
  .footer {
    margin-top: 3.5em; padding-top: 1.5em;
    border-top: 1px solid #ebe8e1;
    font-size: .76rem; color: #9a968e; text-align: center; letter-spacing: .02em;
  }
  .footer a { color: #6e6a62; text-decoration: none; }
  .footer a:hover { color: #171717; }

  .toc-sidebar {
    width: 200px; flex-shrink: 0;
    padding: 56px 0 80px;
    position: sticky; top: 0;
    align-self: flex-start;
    max-height: 100vh;
  }
  .toc-inner { max-height: calc(100vh - 80px); overflow-y: auto; padding-right: 4px; }
  .toc-inner::-webkit-scrollbar { width: 3px; }
  .toc-inner::-webkit-scrollbar-thumb { background: #ddd9d0; border-radius: 2px; }
  .toc-hd {
    font-size: .6rem; font-weight: 700; text-transform: uppercase;
    letter-spacing: .14em; color: #a8a49c; margin-bottom: 12px; padding-left: 12px;
  }
  .toc-nav { display: flex; flex-direction: column; gap: 2px; border-left: 1px solid #e6e2d9; }
  .toc-a {
    display: block; font-size: .76rem; line-height: 1.5; color: #7a766e;
    text-decoration: none; padding: 5px 12px; border-radius: 0 8px 8px 0;
    border-left: 2px solid transparent; margin-left: -1px;
    transition: color .12s, background .12s, border-color .12s;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .toc-l0 { padding-left: 12px; }
  .toc-l1 { padding-left: 22px; font-size: .74rem; }
  .toc-l2 { padding-left: 32px; font-size: .72rem; }
  .toc-l3 { padding-left: 40px; font-size: .72rem; }
  .toc-l4 { padding-left: 48px; font-size: .72rem; }
  .toc-a:hover  { color: #2a2a2a; background: rgba(0,0,0,.03); }
  .toc-a.active { color: #111; border-left-color: #1a1a1a; background: rgba(0,0,0,.045); font-weight: 600; }

  @media (max-width: 1020px) {
    .toc-sidebar { display: none; }
    .page-layout { padding: 0 20px; justify-content: center; max-width: 1280px; }
    .prose { min-width: 0; max-width: 1280px; }
  }
  @media (max-width: 760px) {
    .prose { min-width: 0; }
  }
  @media (max-width: 640px) {
    body { line-height: 1.75; }
    .page-layout { padding: 0 12px; }
    .prose { margin: 16px 0 40px; padding: 28px 20px 40px; border-radius: 14px; min-width: 0; max-width: 100%; }
    h1 { font-size: 1.7rem; }
    h2 { font-size: 1.25rem; }
  }
</style>
</head>
<body>
<div class="page-layout${hasToc ? '' : ' no-toc'}">
  <article class="prose">
${body}
<div class="footer">Powered by <a href="/">Onimg</a>${page.owner ? ' · @' + esc(page.owner) : ''}</div>
  </article>${tocSidebar}
</div>
<script>
(function() {
  var tocLinks = document.querySelectorAll('.toc-nav a');
  if (!tocLinks.length) return;
  var headings = Array.from(document.querySelectorAll('article h1[id],article h2[id],article h3[id],article h4[id],article h5[id],article h6[id]'));

  // Click: smooth scroll
  tocLinks.forEach(function(a) {
    a.addEventListener('click', function(e) {
      e.preventDefault();
      var target = document.getElementById(a.getAttribute('href').slice(1));
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.pushState(null, '', a.getAttribute('href')); }
    });
  });

  // Scroll: highlight active section.
  // Near the bottom of the page the last heading may never scroll past the 80px
  // threshold (too little content below it), so we widen the net when atBottom.
  function update() {
    var atBottom = window.scrollY + window.innerHeight >= document.body.scrollHeight - 60;
    var threshold = atBottom ? window.innerHeight : 80;
    var active = null;
    for (var i = headings.length - 1; i >= 0; i--) {
      if (headings[i].getBoundingClientRect().top <= threshold) { active = headings[i]; break; }
    }
    tocLinks.forEach(function(a) {
      a.classList.toggle('active', !!active && a.getAttribute('href') === '#' + active.id);
    });
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
</script>${mermaidScript}${mathScript}${codeScript}
</body>
</html>`;
}

// ── HTML page ─────────────────────────────────────────────────────────────────

function serveHtmlPage(page, cacheControl = 'public, max-age=0, must-revalidate') {
  // HTML pages are served as-is — no injected TOC sidebar
  return new Response(page.content, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cacheControl },
  });
}

function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function parseCookies(header) {
  const out = {};
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 1) continue;
    const raw = part.slice(eq + 1).trim();
    try { out[part.slice(0, eq).trim()] = decodeURIComponent(raw); }
    // 畸形编码（`%zz`、被截断的 `%E4%B8`）不能把请求打成 500：
    // 解不开就按原样存，它不会等于真实密码，结果是正常的密码提示页。
    catch { out[part.slice(0, eq).trim()] = raw; }
  }
  return out;
}

/** 8 位 FNV-1a 摘要（cookie 名用，见 servePage 的 cookieName） */
function slugDigest(slug) {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function servePasswordPrompt(slug, page, wrong) {
  const title = esc(page.title || slug);
  return new Response(`<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',system-ui,-apple-system,sans-serif;background:#121212;color:#f7f7f7;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;-webkit-font-smoothing:antialiased}
  .card{background:#222;border:1px solid #333;border-radius:16px;padding:40px 36px;width:100%;max-width:380px;box-shadow:0 24px 60px rgba(0,0,0,.85)}
  .icon{font-size:2.2rem;margin-bottom:16px;line-height:1}
  h1{font-size:1.1rem;font-weight:700;margin-bottom:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:-.02em}
  .sub{font-size:.82rem;color:#9a9a9a;margin-bottom:28px}
  .err{color:#f87171;font-size:.82rem;margin-bottom:12px}
  input{width:100%;padding:12px 14px;background:#1a1a1a;border:1px solid #333;border-radius:8px;color:#f7f7f7;font-size:1.1rem;letter-spacing:.25em;text-align:center;outline:none;transition:border .15s,box-shadow .15s;margin-bottom:14px;font-family:'JetBrains Mono',monospace}
  input:focus{border-color:#7a7a7a;box-shadow:0 0 0 3px rgba(255,255,255,.10)}
  button{width:100%;padding:12px;background:#f0f0f0;color:#121212;border:none;border-radius:8px;font-size:.95rem;font-weight:700;cursor:pointer;transition:background .15s,transform .15s;font-family:inherit}
  button:hover{background:#fff;transform:translateY(-1px)}
  .footer{margin-top:24px;text-align:center;font-size:.72rem;color:#9a9a9a}
  .footer a{color:#c2c2c2;text-decoration:none}
  .footer a:hover{color:#f7f7f7}
</style>
</head>
<body>
<div class="card">
  <div class="icon">🔒</div>
  <h1>${title}</h1>
  <div class="sub">此页面已加密，请输入 6 位访问密码</div>
  ${wrong ? '<div class="err">密码错误，请重试</div>' : ''}
  <form action="/p/${slug}" method="get">
    <input type="password" name="pwd" placeholder="• • • • • •" maxlength="6" autocomplete="off" autofocus>
    <button type="submit">验证访问</button>
  </form>
  <div class="footer">Powered by <a href="/">Onimg</a></div>
</div>
</body>
</html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, status: wrong ? 401 : 403 });
}

async function recordPageAccess(env, slug, request) {
  if (!env.STATS) return;
  // 定长计数行（1 读 + 1 写，不再整行重写 200 条明细）—— 见 admin/access-stats.js
  await recordAccess(env.STATS, 'page', slug, request);
}
