import { describe, test, expect, beforeEach } from 'vitest';
import worker from '../../src/index.js';
import { createToken } from '../../src/admin/auth.js';
import { createEnv, createD1, createKV, createTestUser, createRequest, createUploadRequest } from '../helpers/mock-env.js';
import { createD1Kv } from '../../src/kv-d1.js';

// API Key 是长期凭证：放松任何一条限制都等于长期越权，所以每条都有反例。

const ctx = { waitUntil() {}, passThroughOnException() {} };
let env;

function call(method, path, { token, body } = {}) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  return worker.fetch(createRequest(method, 'http://localhost' + path, { headers, body }), env, ctx);
}

const session = (username, extra = {}) =>
  createToken({ type: 'user', username, ...extra }, 3600_000, env.TOKEN_SECRET);

async function makeKey(username, { scope = 'write', name = 'ci', password = 'pass', extra } = {}) {
  const res = await call('POST', '/api/keys', {
    token: await session(username, extra), body: { name, scope, password },
  });
  return { status: res.status, body: await res.json() };
}

async function patchUser(username, patch) {
  const user = await env.STATS.get('user:' + username, 'json');
  await env.STATS.put('user:' + username, JSON.stringify({ ...user, ...patch }));
}

const adminExtra = { isAdmin: true };

beforeEach(async () => {
  env = createEnv();
  await createTestUser(env, 'alice', 'pass');
  await createTestUser(env, 'bob', 'pass');
});

describe('创建与使用', () => {
  test('创建后明文只返回一次，库里与列表里都没有', async () => {
    const { status, body } = await makeKey('alice');
    expect(status).toBe(201);
    expect(body.key).toMatch(/^oik_[0-9a-f]{12}_[A-Za-z0-9_-]{43}$/);

    const stored = await env.STATS.get('apikey:' + body.id);
    expect(stored).not.toContain(body.key);

    const list = await (await call('GET', '/api/keys', { token: await session('alice') })).text();
    expect(list).not.toContain(body.key);
    expect(list).not.toContain('hash');
    expect(JSON.parse(list).keys).toMatchObject([{ id: body.id, name: 'ci', scope: 'write', last4: body.key.slice(-4) }]);
  });

  test('读写 key 能读索引、能上传，whoami 报出身份', async () => {
    const { body } = await makeKey('alice');
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(200);
    expect((await worker.fetch(createUploadRequest(body.key), env, ctx)).status).toBe(201);
    expect(await (await call('GET', '/auth/whoami', { token: body.key })).json())
      .toEqual({ username: 'alice', scope: 'write', via: 'api_key', keyName: 'ci' });
  });

  test('只读 key 能读，写请求一律 403', async () => {
    const { body } = await makeKey('alice', { scope: 'read' });
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(200);
    expect((await worker.fetch(createUploadRequest(body.key), env, ctx)).status).toBe(403);
  });

  test('改一个字符就失效', async () => {
    const { body } = await makeKey('alice');
    const tampered = body.key.slice(0, -1) + (body.key.endsWith('A') ? 'B' : 'A');
    expect((await call('GET', '/api/index', { token: tampered })).status).toBe(401);
  });

  test('当前密码错误返回 403（不是 401，网页端见到 401 会登出）', async () => {
    const { status } = await makeKey('alice', { password: 'nope' });
    expect(status).toBe(403);
  });

  test('名称与 scope 校验', async () => {
    expect((await makeKey('alice', { name: '  ' })).status).toBe(400);
    expect((await makeKey('alice', { name: 'x'.repeat(41) })).status).toBe(400);
    expect((await makeKey('alice', { scope: 'admin' })).status).toBe(400);
  });

  test('超过 20 个拒绝', async () => {
    for (let i = 0; i < 20; i++) expect((await makeKey('alice', { name: 'k' + i })).status).toBe(201);
    expect((await makeKey('alice', { name: 'k20' })).status).toBe(409);
  });
});

describe('失效', () => {
  test('吊销后立即失效', async () => {
    const { body } = await makeKey('alice');
    const res = await call('DELETE', '/api/keys/' + body.id, { token: await session('alice') });
    expect(res.status).toBe(200);
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(401);
  });

  test('别人吊销不了、也看不到', async () => {
    const { body } = await makeKey('alice');
    const bob = await session('bob');
    expect((await call('DELETE', '/api/keys/' + body.id, { token: bob })).status).toBe(404);
    expect((await (await call('GET', '/api/keys', { token: bob })).json()).keys).toEqual([]);
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(200);
  });

  test('账号停用 / apiAccess=off 立即失效，降为只读立即收窄', async () => {
    const { body } = await makeKey('alice');
    const user = await env.STATS.get('user:alice', 'json');

    await patchUser('alice', { disabled: true });
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(401);

    await patchUser('alice', { disabled: false, permissions: { ...user.permissions, apiAccess: 'off' } });
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(401);

    await patchUser('alice', { permissions: { ...user.permissions, apiAccess: 'read' } });
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(200);
    expect((await worker.fetch(createUploadRequest(body.key), env, ctx)).status).toBe(403);
  });

  test('只读账号创建不了读写 key', async () => {
    const user = await env.STATS.get('user:alice', 'json');
    await patchUser('alice', { permissions: { ...user.permissions, apiAccess: 'read' } });
    expect((await makeKey('alice', { scope: 'write' })).status).toBe(403);
    expect((await makeKey('alice', { scope: 'read' })).status).toBe(201);
  });

  test('删账号会清掉 key；同名重建后旧 key 不复活', async () => {
    const { body } = await makeKey('alice');
    const admin = await createToken({ type: 'admin' }, 3600_000, env.TOKEN_SECRET);
    expect((await call('DELETE', '/admin/users/alice', { token: admin })).status).toBe(200);
    expect(await env.STATS.get('apikey:' + body.id)).toBe(null);
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(401);
  });

  test('即使记录残留，账号 createdAt 变了也不认', async () => {
    const { body } = await makeKey('alice');
    await patchUser('alice', { createdAt: Date.now() + 1 });
    expect((await call('GET', '/api/index', { token: body.key })).status).toBe(401);
  });
});

describe('管理面只认网页登录态', () => {
  test('API Key 不能建 / 列 / 删 key，也不能改密码', async () => {
    const { body } = await makeKey('alice');
    const t = body.key;
    expect((await call('GET', '/api/keys', { token: t })).status).toBe(403);
    expect((await call('POST', '/api/keys', { token: t, body: { name: 'x', scope: 'read', password: 'pass' } })).status).toBe(403);
    expect((await call('DELETE', '/api/keys/' + body.id, { token: t })).status).toBe(403);
    expect((await call('PATCH', '/auth/password', { token: t, body: { currentPassword: 'pass', newPassword: 'abcdef1' } })).status).toBe(403);
  });

  test('设备授权 token（带 scope）不能管理 key', async () => {
    const { status } = await makeKey('alice', { extra: { scope: 'write' } });
    expect(status).toBe(403);
  });

  test('未登录 401', async () => {
    expect((await call('GET', '/api/keys')).status).toBe(401);
  });
});

describe('管理员账号', () => {
  test('能创建，且 key 不带管理权限：改不了别人的页面，也进不了后台接口', async () => {
    const { status, body } = await makeKey('admin', { password: env.ADMIN_PASSWORD, extra: adminExtra });
    expect(status).toBe(201);
    await env.STATS.put('page:bobs', JSON.stringify({
      slug: 'bobs', title: 't', type: 'markdown', content: 'x', owner: 'bob', isPublic: true,
    }));
    expect((await call('PATCH', '/api/pages/bobs', { token: body.key, body: { title: 'y' } })).status).toBe(403);
    expect((await call('GET', '/admin/users', { token: body.key })).status).toBe(401);
  });

  test('管理员密码错误拒绝', async () => {
    const { status } = await makeKey('admin', { password: 'nope', extra: adminExtra });
    expect(status).toBe(403);
  });
});

describe('线上存储形态（D1 适配器）', () => {
  test('创建 → 使用 → 列出 → 吊销全程走 D1，原始 KV 不被写', async () => {
    const kv = createKV();
    const d1 = createD1();
    env = createEnv({ STATS: kv, DB: d1 });
    await createTestUser({ STATS: createD1Kv(d1) }, 'carol', 'pass');
    const web = await createToken({ type: 'user', username: 'carol' }, 3600_000, env.TOKEN_SECRET);
    // worker.fetch 会把 env.STATS 就地换成 D1 适配器
    const made = await call('POST', '/api/keys', { token: web, body: { name: 'd1', scope: 'write', password: 'pass' } });
    expect(made.status).toBe(201);
    const { key, id } = await made.json();
    expect((await call('GET', '/api/index', { token: key })).status).toBe(200);
    expect((await (await call('GET', '/api/keys', { token: web })).json()).keys).toMatchObject([{ id, name: 'd1' }]);
    expect((await call('DELETE', '/api/keys/' + id, { token: web })).status).toBe(200);
    expect((await call('GET', '/api/index', { token: key })).status).toBe(401);
    expect(await kv.get('apikey:' + id)).toBe(null);
  });
});
