// 页面托管（/p/<slug>）审计回归测试
//
// 每条都对应一个真实缺陷：修复前断言失败，修复后通过。
//   1. 含 '/' 的 slug：缓存键与清理键拼法不一致 → 编辑/删除后边缘继续吐旧内容
//   2. HTML 页 ETag 取自 Response.body（ReadableStream）→ 假 ETag、且响应无 ETag 头
//   3. 空 body 的 304 分支此前不认 W/ 弱校验
//   4. PATCH 不校验项目/分组归属 → 页面被挂到别人的项目或空分组下
//   5. PATCH 不校验 content/type 类型 → 存进去后在 /p/ 渲染 500
//   6. 重排把不在范围内的页面索引写成脏值；管理员重排完全不写索引
//   7. TOC id 用逐行正则算，与渲染器算出的 id 不一致
//   8. Markdown 的 javascript: / data: 链接可直达（同源存储型 XSS）
//   9. 管理员把分组移到别人项目：页面索引按新属主去查 → 一条也更新不到
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { createEnv, createRequest } from '../helpers/mock-env.js';
import { servePage } from '../../src/pages/handler.js';
import { renderMarkdown, extractHeadings } from '../../src/pages/markdown.js';
import {
  handleCreatePage, handleUpdatePage, handleDeletePage, handleReorderPages,
} from '../../src/pages/manage.js';
import { handleCreateProject } from '../../src/pages/project.js';
import { handleCreateGroup, handleUpdateGroup } from '../../src/pages/group.js';

const ORIGIN = 'https://img.diswant.space';

function fakeCaches() {
  const store = new Map();
  return {
    default: {
      async match(req) { const r = store.get(req.url); return r ? r.clone() : undefined; },
      async put(req, res) { store.set(req.url, res.clone()); },
      async delete(req) { return store.delete(req.url); },
    },
    _store: store,
  };
}

let origCaches;
let origFetch;
let caches_;
beforeEach(() => {
  origCaches = globalThis.caches;
  caches_ = fakeCaches();
  globalThis.caches = caches_;
  origFetch = globalThis.fetch;
  // 自取重暖必须 best-effort：单测里禁止真实网络
  globalThis.fetch = async () => { throw new Error('tests must not hit the network'); };
});
afterEach(() => {
  if (origCaches === undefined) delete globalThis.caches;
  else globalThis.caches = origCaches;
  globalThis.fetch = origFetch;
});

function makeCtx() {
  const pending = [];
  return {
    ctx: { waitUntil: p => pending.push(Promise.resolve(p).catch(() => {})) },
    drain: () => Promise.all(pending.splice(0)),
  };
}

const jreq = (body) => createRequest('POST', ORIGIN + '/api', { body });

async function seedPage(env, slug, extra = {}) {
  const page = {
    slug, title: '测试页', content: '# 标题\n\n正文', type: 'markdown',
    owner: 'admin', isPublic: true, projectId: null, groupId: null,
    sort: 0, createdAt: 1, updatedAt: 1, ...extra,
  };
  await env.STATS.put('page:' + slug, JSON.stringify(page));
  return page;
}

async function seedIndex(env, owner, entries) {
  await env.STATS.put('userpages:' + owner, JSON.stringify(entries));
}

const req = (slug, headers = {}) =>
  new Request(ORIGIN + '/p/' + slug, { headers: new Headers(headers) });

describe('1. 边缘缓存键与清理键一致（含 / 的 slug）', () => {
  // 真实请求长这样：访客直接访问 /p/docs/intro（不手写百分号编码），
  // index.js 解码后把 'docs/intro' 交给 servePage，而 request.url 仍是未编码的原样。
  test('slug "docs/intro"：缓存键与清理键一致，删除后重推不会吐旧内容', async () => {
    const env = createEnv();
    await seedPage(env, 'docs/intro', { content: 'OLDVERSION' });
    const { ctx, drain } = makeCtx();

    const first = await servePage(env, 'docs/intro', ctx, req('docs/intro'));
    expect(await first.text()).toContain('OLDVERSION');
    await drain();

    // 键必须与 purgePageCache / refreshPageStatic 的拼法一致（整体 encodeURIComponent）
    expect(caches_._store.has(ORIGIN + '/p/docs%2Fintro')).toBe(true);
    expect(caches_._store.has(ORIGIN + '/p/docs/intro')).toBe(false);

    // 删除（清理缓存）后同 slug 重推新内容，访客必须拿到新内容
    await handleDeletePage(env, 'docs/intro', 'admin', true, req('docs/intro'));
    await seedPage(env, 'docs/intro', { content: 'NEWVERSION' });

    const second = await servePage(env, 'docs/intro', ctx, req('docs/intro'));
    expect(await second.text()).toContain('NEWVERSION');
    await drain();
  });
});

describe('2. HTML 页 ETag', () => {
  test('HTML 页带真实 ETag，不同页面不会互相判成 304', async () => {
    const env = createEnv();
    await seedPage(env, 'h-a', { type: 'html', content: '<html><body>PAGE-A</body></html>' });
    await seedPage(env, 'h-b', { type: 'html', content: '<html><body>PAGE-B</body></html>' });
    // 带 Cookie → 绕过共享缓存，直奔响应头逻辑
    const bypass = { Cookie: 'session=1' };

    const a = await servePage(env, 'h-a', null, req('h-a', bypass));
    const etagA = a.headers.get('ETag');
    expect(etagA).toBeTruthy();
    expect(await a.text()).toContain('PAGE-A');

    // 用 A 的 ETag 去问 B：内容不同，必须 200（旧实现两个页共用一个假 ETag → 304）
    const b = await servePage(env, 'h-b', null, req('h-b', { ...bypass, 'If-None-Match': etagA }));
    expect(b.status).toBe(200);
    expect(await b.text()).toContain('PAGE-B');

    // 自己的 ETag 才 304
    const a2 = await servePage(env, 'h-a', null, req('h-a', { ...bypass, 'If-None-Match': etagA }));
    expect(a2.status).toBe(304);
    expect(a2.headers.get('ETag')).toBe(etagA);
  });

  test('Markdown 页接受 W/ 弱校验（此前只认逐字相等）', async () => {
    const env = createEnv();
    await seedPage(env, 'md-weak', { content: 'hello' });
    const bypass = { Cookie: 'session=1' };
    const res = await servePage(env, 'md-weak', null, req('md-weak', bypass));
    const etag = res.headers.get('ETag');
    expect(etag).toBeTruthy();

    const weak = await servePage(env, 'md-weak', null, req('md-weak', { ...bypass, 'If-None-Match': 'W/' + etag }));
    expect(weak.status).toBe(304);
    // 304 也要带缓存指令，否则中间层会丢掉可缓存性
    expect(weak.headers.get('Cache-Control')).toBeTruthy();
  });
});

describe('3/4. PATCH 的归属与类型校验', () => {
  test('不能把页面挂到别人的项目下', async () => {
    const env = createEnv();
    const bobProj = await (await handleCreateProject(jreq({ name: 'Bob 项目' }), env, 'bob', false)).json();
    await seedPage(env, 'alice-page', { owner: 'alice' });
    await seedIndex(env, 'alice', [{ slug: 'alice-page', title: '测试页', type: 'markdown', isPublic: true, owner: 'alice', projectId: null, groupId: null, sort: 0 }]);

    const res = await handleUpdatePage(
      createRequest('PATCH', ORIGIN + '/api', { body: { projectId: bobProj.id } }),
      env, 'alice-page', 'alice', false,
    );
    expect(res.status).toBe(400);

    const page = await env.STATS.get('page:alice-page', 'json');
    expect(page.projectId).toBeNull();
  });

  test('挂到不存在的分组 → 400；只给 groupId 时自动补上 projectId', async () => {
    const env = createEnv();
    const proj = await (await handleCreateProject(jreq({ name: 'P' }), env, 'alice', false)).json();
    const grp = await (await handleCreateGroup(jreq({ name: 'G', projectId: proj.id }), env, 'alice', false)).json();
    await seedPage(env, 'p2', { owner: 'alice' });
    await seedIndex(env, 'alice', [{ slug: 'p2', title: '测试页', type: 'markdown', isPublic: true, owner: 'alice', projectId: null, groupId: null, sort: 0 }]);

    const bad = await handleUpdatePage(
      createRequest('PATCH', ORIGIN + '/api', { body: { groupId: 'gr_nope' } }),
      env, 'p2', 'alice', false,
    );
    expect(bad.status).toBe(400);

    const ok = await handleUpdatePage(
      createRequest('PATCH', ORIGIN + '/api', { body: { groupId: grp.id } }),
      env, 'p2', 'alice', false,
    );
    expect(ok.status).toBe(200);
    const page = await env.STATS.get('page:p2', 'json');
    expect(page.groupId).toBe(grp.id);
    expect(page.projectId).toBe(proj.id);
  });

  test('content 非字符串 / type 非法 → 400（此前会存进去，/p/ 渲染时 500）', async () => {
    const env = createEnv();
    await seedPage(env, 'p3', { owner: 'alice' });
    await seedIndex(env, 'alice', []);

    const badContent = await handleUpdatePage(
      createRequest('PATCH', ORIGIN + '/api', { body: { content: 123 } }),
      env, 'p3', 'alice', false,
    );
    expect(badContent.status).toBe(400);

    const badType = await handleUpdatePage(
      createRequest('PATCH', ORIGIN + '/api', { body: { type: 'text/html<script>' } }),
      env, 'p3', 'alice', false,
    );
    expect(badType.status).toBe(400);

    const page = await env.STATS.get('page:p3', 'json');
    expect(page.content).toBe('# 标题\n\n正文');
    expect(page.type).toBe('markdown');

    // create 侧同样拦
    const createBad = await handleCreatePage(jreq({ slug: 'p4', content: 42, type: 'markdown' }), env, 'alice');
    expect(createBad.status).toBe(400);
  });
});

describe('5. 重排只写真正改过的页面', () => {
  test('不在范围内的页面索引不被写成脏 sort', async () => {
    const env = createEnv();
    await seedPage(env, 'grouped', { owner: 'alice', groupId: 'g1', sort: 5 });
    await seedPage(env, 'rooted', { owner: 'alice', sort: 0 });
    await seedIndex(env, 'alice', [
      { slug: 'grouped', owner: 'alice', groupId: 'g1', projectId: null, sort: 5 },
      { slug: 'rooted', owner: 'alice', groupId: null, projectId: null, sort: 0 },
    ]);

    const res = await handleReorderPages(
      createRequest('POST', ORIGIN + '/api', { body: { order: ['grouped', 'rooted'] } }),
      env, 'alice', false,
    );
    expect(res.status).toBe(200);

    const idx = await env.STATS.get('userpages:alice', 'json');
    const grouped = idx.find(p => p.slug === 'grouped');
    const rooted = idx.find(p => p.slug === 'rooted');
    // grouped 不在本次范围（属于 g1），记录与索引都保持原样
    expect(grouped.sort).toBe(5);
    expect((await env.STATS.get('page:grouped', 'json')).sort).toBe(5);
    // rooted 按新顺序排到 1
    expect(rooted.sort).toBe(1);
    expect((await env.STATS.get('page:rooted', 'json')).sort).toBe(1);
  });

  test('管理员重排别人的页面也会更新属主索引', async () => {
    const env = createEnv();
    await seedPage(env, 'b1', { owner: 'bob', sort: 0 });
    await seedPage(env, 'b2', { owner: 'bob', sort: 1 });
    await seedIndex(env, 'bob', [
      { slug: 'b1', owner: 'bob', groupId: null, projectId: null, sort: 0 },
      { slug: 'b2', owner: 'bob', groupId: null, projectId: null, sort: 1 },
    ]);

    const res = await handleReorderPages(
      createRequest('POST', ORIGIN + '/api', { body: { order: ['b2', 'b1'] } }),
      env, null, true,
    );
    expect(res.status).toBe(200);

    const idx = await env.STATS.get('userpages:bob', 'json');
    expect(idx.find(p => p.slug === 'b2').sort).toBe(0);
    expect(idx.find(p => p.slug === 'b1').sort).toBe(1);
  });
});

describe('6. markdown：TOC id 与渲染一致', () => {
  test('标题含链接 / 位于引用块时，TOC id 与 <hN id> 一致', () => {
    const md = '## See [docs](https://x.y)\n\n> ### Quoted [l](/a)\n\n## See [docs](https://x.y)\n';
    const html = renderMarkdown(md);
    const heads = extractHeadings(md);
    expect(heads.map(h => h.id)).toEqual(['see-docs', 'quoted-l', 'see-docs-2']);
    for (const h of heads) expect(html).toContain(`id="${h.id}"`);
  });

  test('代码块里的 ## 不算标题', () => {
    const heads = extractHeadings('```\n## not a heading\n```\n\n## real\n');
    expect(heads.map(h => h.text)).toEqual(['real']);
  });
});

describe('7. markdown：危险链接协议', () => {
  test('javascript: / vbscript: / 链接上的 data: 被拦，data: 图片保留', () => {
    const html = renderMarkdown(
      '[a](javascript:alert(1)) [b](JaVaScRiPt:alert(1)) [c](vbscript:msgbox) '
      + '[d](data:text/html;base64,PHNjcmlwdD4=) ![e](data:image/png;base64,AAA)',
    );
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toMatch(/vbscript:/i);
    expect(html).not.toContain('data:text/html');
    expect(html).toContain('data:image/png;base64,AAA');
  });

  test('普通链接与相对链接不受影响', () => {
    const html = renderMarkdown('[a](https://example.com/x) [b](/rel) [c](#anchor)');
    expect(html).toContain('href="https://example.com/x"');
    expect(html).toContain('href="/rel"');
    expect(html).toContain('href="#anchor"');
  });
});

describe('8. 分组跨属主移动', () => {
  test('管理员把分组移到别人的项目：页面与索引一起更新', async () => {
    const env = createEnv();
    const aliceProj = await (await handleCreateProject(jreq({ name: 'A' }), env, 'alice', false)).json();
    const grp = await (await handleCreateGroup(jreq({ name: 'G', projectId: aliceProj.id }), env, 'alice', false)).json();
    const bobProj = await (await handleCreateProject(jreq({ name: 'B' }), env, 'bob', false)).json();

    const created = await handleCreatePage(jreq({
      slug: 'in-group', title: '组内页', content: '# x', type: 'markdown',
      projectId: aliceProj.id, groupId: grp.id,
    }), env, 'alice');
    expect(created.status).toBe(201);

    const res = await handleUpdateGroup(jreq({ projectId: bobProj.id }), env, grp.id, 'admin', true);
    expect(res.status).toBe(200);

    const page = await env.STATS.get('page:in-group', 'json');
    expect(page.projectId).toBe(bobProj.id);   // 修复前仍是 aliceProj.id（索引查错了属主）
    const idx = await env.STATS.get('userpages:alice', 'json');
    expect(idx.find(p => p.slug === 'in-group').projectId).toBe(bobProj.id);
  });
});
