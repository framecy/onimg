// 用户权限字段规范化 + 成员统计分页 回归测试
import { describe, test, expect } from 'vitest';
import { createEnv, createRequest } from '../helpers/mock-env.js';
import { handleCreateUser, handleUpdateUser } from '../../src/admin/users.js';
import { handleMemberStats } from '../../src/admin/stats.js';

const ORIGIN = 'https://img.diswant.space';
const jreq = (method, path, body) => createRequest(method, ORIGIN + path, { body });

describe('permissions 只接受白名单字段与正确类型', () => {
  test('canUpload: "false" 不能被当成真值，未知字段不落库', async () => {
    const env = createEnv();
    const res = await handleCreateUser(jreq('POST', '/admin/users', {
      username: 'perm_a', password: 'pw123456',
      permissions: { canUpload: 'false', canDelete: 'true', evil: 'x' },
    }), env);
    expect(res.status).toBe(201);
    const user = await env.STATS.get('user:perm_a', 'json');
    expect(user.permissions.canUpload).toBe(false);
    expect(user.permissions.canDelete).toBe(true);
    expect(user.permissions).not.toHaveProperty('evil');
  });

  test('maxTotalUploads: "x" 不会变成 NaN（那会让配额恒不触发）', async () => {
    const env = createEnv();
    await handleCreateUser(jreq('POST', '/admin/users', {
      username: 'perm_b', password: 'pw123456',
      permissions: { maxTotalUploads: 'x', dailyUploadLimit: -1 },
    }), env);
    const user = await env.STATS.get('user:perm_b', 'json');
    expect(user.permissions.maxTotalUploads).toBe(100);   // 保留默认值
    expect(user.permissions.dailyUploadLimit).toBe(-1);   // -1 = 无限，必须保留
  });

  test('PATCH 同规则：非法值忽略、旧值保留；-1 生效', async () => {
    const env = createEnv();
    await handleCreateUser(jreq('POST', '/admin/users', {
      username: 'perm_c', password: 'pw123456',
      permissions: { maxTotalUploads: 5, dailyUploadLimit: 2 },
    }), env);

    await handleUpdateUser(jreq('PATCH', '/admin/users/perm_c', {
      permissions: { maxTotalUploads: 'x', canEdit: 'false' },
    }), env, 'perm_c');
    let user = await env.STATS.get('user:perm_c', 'json');
    expect(user.permissions.maxTotalUploads).toBe(5);     // 非法值忽略
    expect(user.permissions.canEdit).toBe(false);

    await handleUpdateUser(jreq('PATCH', '/admin/users/perm_c', {
      permissions: { maxTotalUploads: -1 },
    }), env, 'perm_c');
    user = await env.STATS.get('user:perm_c', 'json');
    expect(user.permissions.maxTotalUploads).toBe(-1);
  });
});

describe('成员统计分页', () => {
  test('页面数超过 KV list 单次上限（1000）时不被截断', async () => {
    const env = createEnv();
    await env.STATS.put('user:bob', JSON.stringify({ permissions: {} }));
    const total = 1005;
    for (let i = 0; i < total; i++) {
      await env.STATS.put('page:p' + i, JSON.stringify({ owner: 'bob', slug: 'p' + i }));
    }
    const res = await handleMemberStats(env);
    expect(res.status).toBe(200);
    const body = await res.json();
    const bob = body.users.find(u => u.username === 'bob');
    expect(bob).toBeTruthy();
    expect(bob.pages).toBe(total);
  }, 30000);
});
