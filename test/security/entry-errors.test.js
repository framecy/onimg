import { describe, test, expect, beforeEach } from 'vitest';
import worker from '../../src/index.js';
import { createToken } from '../../src/admin/auth.js';
import { createEnv, createTestUser, createRequest } from '../helpers/mock-env.js';

// 入口的两类「客户端把请求写坏」的情况，曾经都会掉进兜底 catch 变成 500：
//   1. 路径里有非法百分号编码 → decodeURIComponent 抛 URIError；
//   2. PATCH 体不是合法 JSON   → request.json() 抛 SyntaxError。
// 这两种都不是服务端故障，应为 400，否则监控会被误报、客户端也拿不到可行动的信息。

const ctx = { waitUntil() {}, passThroughOnException() {} };
let env;

beforeEach(async () => {
  env = createEnv();
  await createTestUser(env, 'alice', 'Passw0rd!');
});

async function userToken() {
  return createToken({ type: 'user', username: 'alice' }, 3600_000, env.TOKEN_SECRET);
}

describe('入口错误处理', () => {
  test('页面 slug 的非法百分号编码返回 400 而不是 500', async () => {
    const res = await worker.fetch(new Request('http://localhost/p/%E0%A4%A'), env, ctx);
    expect(res.status).toBe(400);
  });

  test('用户 PATCH 原型元数据带非法 JSON 返回 400', async () => {
    const token = await userToken();
    const req = createRequest('PATCH', 'http://localhost/api/protos/p_demo', {
      headers: { Authorization: 'Bearer ' + token },
      body: 'not-json{{{',
    });
    const res = await worker.fetch(req, env, ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid JSON');
  });

  // HEAD 只取头部，链接预览 / 监控探针普遍用它。之前入口只认 method === 'GET'，
  // HEAD / 直接 404，和 GET / 表现不一致。现在 HEAD 复用 GET 路由，运行时丢 body。
  test('HEAD / 与 GET / 状态码一致（不再 404）', async () => {
    const head = await worker.fetch(new Request('http://localhost/', { method: 'HEAD' }), env, ctx);
    const get = await worker.fetch(new Request('http://localhost/'), env, ctx);
    expect(head.status).toBe(200);
    expect(head.status).toBe(get.status);
    expect(head.headers.get('content-type')).toBe(get.headers.get('content-type'));
  });

  test('HEAD 也走鉴权：未登录 /list → 401', async () => {
    const res = await worker.fetch(new Request('http://localhost/list', { method: 'HEAD' }), env, ctx);
    expect(res.status).toBe(401);
  });

  test('管理员 PATCH 原型元数据带非法 JSON 返回 400', async () => {
    const token = await createToken({ type: 'admin' }, 3600_000, env.TOKEN_SECRET);
    const req = createRequest('PATCH', 'http://localhost/admin/protos/p_demo', {
      headers: { Authorization: 'Bearer ' + token },
      body: 'not-json{{{',
    });
    const res = await worker.fetch(req, env, ctx);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid JSON');
  });
});
