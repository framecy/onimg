// 页面加固回归：密码 cookie 作用域、畸形 cookie、私有页缓存头、访问密码校验
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { createEnv, createRequest } from '../helpers/mock-env.js';
import { servePage } from '../../src/pages/handler.js';
import { handleCreatePage, handleUpdatePage } from '../../src/pages/manage.js';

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

let origCaches, origFetch, store_;
beforeEach(() => {
  origCaches = globalThis.caches;
  store_ = fakeCaches();
  globalThis.caches = store_;
  origFetch = globalThis.fetch;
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

async function seedPage(env, slug, extra = {}) {
  await env.STATS.put('page:' + slug, JSON.stringify({
    slug, title: '测试页', content: '# 标题\n\n正文', type: 'markdown',
    owner: 'admin', isPublic: true, projectId: null, groupId: null,
    sort: 0, createdAt: 1, updatedAt: 1, ...extra,
  }));
}

const req = (path, headers = {}) =>
  new Request(ORIGIN + '/p/' + path, { headers: new Headers(headers) });

const jreq = (method, url, body) => createRequest(method, url, { body });

describe('密码页 cookie 作用域', () => {
  test('slug a/b 与 a-b 不共用 cookie（同密码也不能互相解锁）', async () => {
    const env = createEnv();
    await seedPage(env, 'a/b', { isPublic: false, accessPassword: 'abc123' });
    await seedPage(env, 'a-b', { isPublic: false, accessPassword: 'abc123' });

    const unlock = await servePage(env, 'a/b', null, req('a/b?pwd=abc123'));
    expect(unlock.status).toBe(302);
    const setCookie = unlock.headers.get('Set-Cookie');
    expect(setCookie).toBeTruthy();
    const pair = setCookie.split(';')[0];
    const [name, value] = pair.split('=');

    // 拿 a/b 的 cookie 去读 a-b：必须仍然要密码
    const other = await servePage(env, 'a-b', null, req('a-b', { Cookie: `${name}=${value}` }));
    expect(other.status).toBe(403);
  });

  test('畸形百分号编码的 cookie 不会把请求打成 500', async () => {
    const env = createEnv();
    await seedPage(env, 'pwd', { isPublic: false, accessPassword: 'xyz789' });
    const res = await servePage(env, 'pwd', null, req('pwd', { Cookie: 'onimg_p_pwd=%zz' }));
    expect(res.status).toBe(403);          // 正常密码提示页
  });
});

describe('私有页缓存头', () => {
  test('私有页声明 private, no-store 且不进边缘缓存', async () => {
    const env = createEnv();
    await seedPage(env, 'priv', { isPublic: false, accessPassword: 'abc123' });
    const { ctx, drain } = makeCtx();
    const res = await servePage(env, 'priv', ctx, req('priv', { Cookie: 'onimg_p_priv=abc123' }));
    expect(res.status).toBe(200);
    // 旧实现宣告 public, max-age=0 —— 允许中间缓存保存受访问控制保护的内容
    expect(res.headers.get('Cache-Control')).toContain('private');
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    await drain();
    expect(store_._store.size).toBe(0);
  });

  test('HTML 私有页同样不宣告 public', async () => {
    const env = createEnv();
    await seedPage(env, 'phtml', {
      isPublic: false, accessPassword: 'abc123', type: 'html', content: '<html><body>x</body></html>',
    });
    const res = await servePage(env, 'phtml', null, req('phtml', { Cookie: 'onimg_p_phtml=abc123' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('private');
  });
});

describe('访问密码校验', () => {
  test('创建页时只给中文/符号的密码 → 400，而不是存成「私有但无密码」', async () => {
    const env = createEnv();
    await env.STATS.put('userpages:alice', JSON.stringify([]));
    const res = await handleCreatePage(jreq('POST', ORIGIN + '/api/pages', {
      slug: 'cn-pwd', content: '# x', type: 'markdown', isPublic: false, accessPassword: '密码',
    }), env, 'alice');
    expect(res.status).toBe(400);
    // 不能留下一个 403 且无法设置的页面
    expect(await env.STATS.get('page:cn-pwd', 'json')).toBe(null);
  });

  test('PATCH 只给中文/符号的密码 → 400，原密码保持不变', async () => {
    const env = createEnv();
    await seedPage(env, 'keep', { owner: 'alice', isPublic: false, accessPassword: 'abc123' });
    const res = await handleUpdatePage(jreq('PATCH', ORIGIN + '/api/pages/keep', {
      accessPassword: '密码',
    }), env, 'keep', 'alice', false);
    expect(res.status).toBe(400);
    const page = await env.STATS.get('page:keep', 'json');
    expect(page.accessPassword).toBe('abc123');
  });

  test('合法密码会被归一化为 1-6 位字母数字', async () => {
    const env = createEnv();
    await seedPage(env, 'norm', { owner: 'alice', isPublic: false, accessPassword: 'abc123' });
    const res = await handleUpdatePage(jreq('PATCH', ORIGIN + '/api/pages/norm', {
      accessPassword: 'ab-12-3x',
    }), env, 'norm', 'alice', false);
    expect(res.status).toBe(200);
    const page = await env.STATS.get('page:norm', 'json');
    expect(page.accessPassword).toBe('ab123x');
  });
});
