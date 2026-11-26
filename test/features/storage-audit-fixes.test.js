import { describe, test, expect } from 'vitest';
import { handleUpload } from '../../src/upload.js';
import { handleDelete } from '../../src/delete.js';
import { handleTrashList, handleTrashPurge } from '../../src/trash.js';
import { handleUpdateConfig } from '../../src/admin/config-handler.js';
import { verifyUserToken, getUser, putUser } from '../../src/user-auth.js';
import { mergeUserImgEntry } from '../../src/imglist.js';
import { createToken } from '../../src/admin/auth.js';
import {
  createEnv,
  createRequest,
  authedRequest,
  createTestUser,
  createTestImage,
  createUploadRequest,
} from '../helpers/mock-env.js';

// 审查期发现并修复的存储/权限缺陷的回归用例。
// 每个用例在修复前都会失败（见对应注释里的实测结果），修复后通过。

function userToken(env, username, scope) {
  return createToken({ type: 'user', username, ...(scope ? { scope } : {}) }, 3600_000, env.TOKEN_SECRET);
}

// ── imglist：清单写回只保留最小种子，写后校验不能比对被压掉的字段 ──────────────

describe('userimgs manifest: write-after-check only watches persisted fields', () => {
  test('soft delete rewrites the manifest once instead of six times', async () => {
    const env = createEnv();
    await createTestUser(env, 'alice', 'pass', { canDelete: true });
    await createTestImage(env, 'a.png', 'alice');
    const token = await userToken(env, 'alice');

    let manifestWrites = 0;
    const put = env.STATS.put.bind(env.STATS);
    env.STATS.put = (key, value, opts) => {
      if (key === 'userimgs:alice') manifestWrites++;
      return put(key, value, opts);
    };

    const res = await handleDelete(authedRequest('DELETE', 'http://localhost/delete/a.png', token), env, 'a.png');
    expect(res.status).toBe(200);
    // 修复前：deletedAt 写进清单后会被压成最小种子，读后校验永远为假 →
    // 6 轮整表重写 + 约 1.2s 退避等待，然后仍返回 false。
    expect(manifestWrites).toBe(1);
  });

  test('a patch that only lives in the single-image record still reports success', async () => {
    const env = createEnv();
    await createTestImage(env, 'b.png', 'bob');
    const ok = await mergeUserImgEntry(env, 'bob', 'b.png', { deletedAt: Date.now() });
    // 修复前：false（6 轮全失败）；修复后：true（字段本就不在清单里承载）
    expect(ok).toBe(true);
  });
});

// ── upload：配额只能被真正落盘的上传消耗 ──────────────────────────────────────

describe('upload quota is charged only for uploads that can land', () => {
  test('a 415 rejection does not consume the daily quota', async () => {
    const env = createEnv();
    await createTestUser(env, 'daily', 'pass', { dailyUploadLimit: 1 });
    const token = await userToken(env, 'daily');

    const rejected = await handleUpload(createUploadRequest(token, { mimeType: 'text/plain' }), env);
    expect(rejected.status).toBe(415);

    // 修复前：这里 429（额度在 415 之前就被扣掉）
    const accepted = await handleUpload(createUploadRequest(token), env);
    expect(accepted.status).toBe(201);
  });

  test('a 413 rejection does not consume the daily quota', async () => {
    const env = createEnv({ MAX_FILE_SIZE: '2048' });
    await createTestUser(env, 'big', 'pass', { dailyUploadLimit: 1 });
    const token = await userToken(env, 'big');

    const huge = await handleUpload(createUploadRequest(token, { size: 8192 }), env);
    expect(huge.status).toBe(413);

    const ok = await handleUpload(createUploadRequest(token, { size: 1024 }), env);
    expect(ok.status).toBe(201);
  });
});

// ── trash/purge：没有索引就不许普通用户硬删除；彻底删除要有 canDelete ─────────

describe('trash purge authorization', () => {
  test('non-admin cannot permanently delete an object that has no index entry', async () => {
    const env = createEnv();
    await createTestUser(env, 'mallory', 'pass', { canDelete: true });
    await env.BUCKET.put('victim-object.bin', new Uint8Array(8).buffer);
    const token = await userToken(env, 'mallory');

    const res = await handleTrashPurge(
      authedRequest('DELETE', 'http://localhost/api/trash/purge', token, { body: { type: 'image', key: 'victim-object.bin' } }),
      env,
    );
    // 修复前：200 且 R2 对象被删（任意登录用户可清掉任意裸对象）
    expect(res.status).toBe(404);
    expect(await env.BUCKET.head('victim-object.bin')).not.toBeNull();
  });

  test('purging your own image still requires the delete permission', async () => {
    const env = createEnv();
    await createTestUser(env, 'nodel', 'pass', { canDelete: false });
    await createTestImage(env, 'mine.png', 'nodel');
    const token = await userToken(env, 'nodel');

    const res = await handleTrashPurge(
      authedRequest('DELETE', 'http://localhost/api/trash/purge', token, { body: { type: 'image', key: 'mine.png' } }),
      env,
    );
    // 修复前：200，绕过 canDelete 直接物理删除
    expect(res.status).toBe(403);
    expect(await env.BUCKET.head('mine.png')).not.toBeNull();
  });

  test('purging your own prototype also requires the delete permission', async () => {
    const env = createEnv();
    await createTestUser(env, 'nodel', 'pass', { canDelete: false });
    await env.STATS.put('proto:p1', JSON.stringify({ protoId: 'p1', owner: 'nodel', title: 't', fileCount: 1, totalSize: 4 }));
    await env.BUCKET.put('proto/p1/index.html', new Uint8Array(4).buffer);
    const token = await userToken(env, 'nodel');

    const res = await handleTrashPurge(
      authedRequest('DELETE', 'http://localhost/api/trash/purge', token, { body: { type: 'proto', protoId: 'p1' } }),
      env,
    );
    // 修复前：200（原型被彻底删除）
    expect(res.status).toBe(403);
    expect(await env.STATS.get('proto:p1', 'json')).not.toBeNull();
  });
});

// ── 权限：撤销 apiAccess 必须对已签出的 CLI / Agent token 立即生效 ─────────────

describe('apiAccess revocation applies to already-issued scoped tokens', () => {
  test("apiAccess changed to 'off' invalidates a scoped token immediately", async () => {
    const env = createEnv();
    await createTestUser(env, 'cli', 'pass', { apiAccess: 'write' });
    const token = await userToken(env, 'cli', 'write');

    expect((await handleUpload(createUploadRequest(token), env)).status).toBe(201);

    const user = await getUser(env, 'cli');
    user.permissions.apiAccess = 'off';
    await putUser(env, 'cli', user);

    // 修复前：201（token 里没 scope 校验 apiAccess，撤销形同虚设）
    expect((await handleUpload(createUploadRequest(token), env)).status).toBe(401);
  });

  test("apiAccess downgraded to 'read' caps a write-scope token to read", async () => {
    const env = createEnv();
    await createTestUser(env, 'cli', 'pass', { apiAccess: 'write' });
    const token = await userToken(env, 'cli', 'write');

    const user = await getUser(env, 'cli');
    user.permissions.apiAccess = 'read';
    await putUser(env, 'cli', user);

    const actor = await verifyUserToken(authedRequest('POST', 'http://localhost/upload', token), env);
    expect(actor).not.toBeNull();
    // 修复前：'write'（降级对已签出的 token 无效）
    expect(actor.scope).toBe('read');
  });

  test('web-login tokens (no scope) keep working after apiAccess is set to off', async () => {
    const env = createEnv();
    await createTestUser(env, 'web', 'pass', { apiAccess: 'off' });
    const token = await userToken(env, 'web');
    const actor = await verifyUserToken(authedRequest('GET', 'http://localhost/list', token), env);
    expect(actor?.username).toBe('web');
  });
});

// ── 后台配置：allowedTypes 必须是字符串，否则上传路径 .split() 直接 500 ───────

describe('upload config validation', () => {
  test('rejects a non-string allowedTypes instead of corrupting every upload', async () => {
    const env = createEnv();
    const res = await handleUpdateConfig(
      createRequest('PUT', 'http://localhost/admin/config', { body: { allowedTypes: ['image/png'] } }),
      env,
    );
    // 修复前：200，随后每一次上传都在 `config.allowedTypes.split(',')` 处 TypeError 500
    expect(res.status).toBe(400);

    const adminToken = await createToken({ type: 'admin' }, 3600_000, env.TOKEN_SECRET);
    const upload = await handleUpload(createUploadRequest(adminToken), env);
    expect(upload.status).toBe(201);
  });

  test('still accepts a comma separated string', async () => {
    const env = createEnv();
    const res = await handleUpdateConfig(
      createRequest('PUT', 'http://localhost/admin/config', { body: { allowedTypes: 'image/png' } }),
      env,
    );
    expect(res.status).toBe(200);
    expect((await res.json()).allowedTypes).toBe('image/png');
  });
});

// ── 回收站列表：必须翻页（单次 list 上限 1000） ───────────────────────────────
// mock 的 list() 忽略 cursor/limit，只有真实存储（SQLite + 磁盘）能复现截断。
const realOnly = process.env.ONIMG_REAL_STORAGE === '1' ? describe : describe.skip;

realOnly('trash list pagination (ONIMG_REAL_STORAGE=1)', () => {
  test('lists entries beyond the first 1000 keys', async () => {
    const env = createEnv();
    await createTestUser(env, 'alice', 'pass', { canDelete: true });
    const token = await userToken(env, 'alice');
    const now = Date.now();
    const total = 1001;
    for (let i = 0; i < total; i++) {
      await env.STATS.put(
        'imgmeta:seed-' + String(i).padStart(4, '0') + '.png',
        JSON.stringify({ size: 1, uploadedAt: now }),
        { metadata: { deletedAt: now, owner: 'alice', isPublic: false } },
      );
    }
    const res = await handleTrashList(authedRequest('GET', 'http://localhost/api/trash', token), env);
    const { images } = await res.json();
    // 修复前：1000（第 1001 张静默丢失）
    expect(images.length).toBe(total);
  }, 120_000);
});
