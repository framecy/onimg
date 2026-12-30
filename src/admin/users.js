import { getUser, putUser, hashPassword, randomSalt, getUserQuotaInfo } from '../user-auth.js';
import { API_ACCESS_LEVELS } from '../agent-access.js';
import { listAllKeys } from '../kv-list.js';
import { revokeAllApiKeys } from '../api-keys.js';

const UNLIMITED_PERMS = {
  canUpload: true,
  canDelete: true,
  canEdit: true,
  maxTotalUploads: -1,
  dailyUploadLimit: -1,
  apiAccess: 'write',
};

/**
 * 只接受已知字段并按类型规范化 permissions。
 *
 * 以前直接把请求体 `{...existing.permissions, ...body.permissions}` 展开：
 * `canUpload: "false"` 是真值（权限反而被打开）、`maxTotalUploads: "x"` 变成 NaN
 * （`NaN !== -1` 且 `total >= NaN` 恒为 false → 配额形同不存在）。未知字段也会
 * 原样落库。这里按白名单取值：布尔只认 true/"true"，数字只认有限整数或 -1（无限）。
 */
function normalizePermissions(input, base) {
  const out = { ...base };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
  for (const k of ['canUpload', 'canDelete', 'canEdit']) {
    if (input[k] !== undefined) out[k] = input[k] === true || input[k] === 'true';
  }
  for (const k of ['maxTotalUploads', 'dailyUploadLimit']) {
    if (input[k] === undefined) continue;
    const n = Number(input[k]);
    // -1 = 无限；其余必须是有限非负整数。非法值直接忽略，保留原值
    if (n === -1) out[k] = -1;
    else if (Number.isFinite(n) && n >= 0) out[k] = Math.floor(n);
  }
  if (API_ACCESS_LEVELS.includes(input.apiAccess)) out.apiAccess = input.apiAccess;
  return out;
}

export async function handleListUsers(env) {
  const [userKeys, adminLastLoginRaw] = await Promise.all([
    listAllKeys(env.STATS, 'user:'),
    env.STATS.get('admin:lastLoginAt'),
  ]);
  const users = await Promise.all(
    userKeys.map(async k => {
      const username = k.name.slice(5);
      const user = await env.STATS.get(k.name, 'json');
      const quota = await getUserQuotaInfo(env, username);
      return {
        username,
        disabled: user?.disabled ?? false,
        permissions: user?.permissions ?? UNLIMITED_PERMS,
        createdAt: user?.createdAt,
        lastLoginAt: user?.lastLoginAt ?? null,
        tokenTtlDays: user?.tokenTtlDays ?? 7,
        quota,
      };
    })
  );
  const adminEntry = {
    username: env.ADMIN_USERNAME ?? 'admin',
    isAdmin: true,
    disabled: false,
    permissions: UNLIMITED_PERMS,
    createdAt: null,
    lastLoginAt: adminLastLoginRaw ? parseInt(adminLastLoginRaw) : null,
    tokenTtlDays: 7,
    quota: null,
  };
  return Response.json({ users: [adminEntry, ...users] });
}

export async function handleCreateUser(request, env) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { username, password, permissions } = body;
  if (!username || !password) return Response.json({ error: 'username and password required' }, { status: 400 });
  if (!/^[a-zA-Z0-9_-]{2,32}$/.test(username)) {
    return Response.json({ error: 'username must be 2-32 chars: letters, numbers, _ -' }, { status: 400 });
  }
  if (username === (env.ADMIN_USERNAME ?? 'admin')) {
    return Response.json({ error: 'Cannot create user with admin username' }, { status: 409 });
  }
  const existing = await getUser(env, username);
  if (existing) return Response.json({ error: 'User already exists' }, { status: 409 });

  const salt = randomSalt();
  const passwordHash = await hashPassword(password, salt);

  const ttlDays = body.tokenTtlDays !== undefined ? parseInt(body.tokenTtlDays) : 7;
  const user = {
    passwordHash,
    salt,
    disabled: false,
    // 默认值：可上传、不可删改、总量 100 / 每日 20；apiAccess 默认 write
    //（与历史行为一致，这些账号本来就能用 CLI 上传）
    permissions: normalizePermissions(permissions, {
      canUpload: true,
      canDelete: false,
      canEdit: false,
      maxTotalUploads: 100,
      dailyUploadLimit: 20,
      apiAccess: 'write',
    }),
    tokenTtlDays: (isNaN(ttlDays) || ttlDays < 1) ? 7 : Math.min(ttlDays, 365),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await putUser(env, username, user);
  return Response.json({ username, permissions: user.permissions }, { status: 201 });
}

export async function handleUpdateUser(request, env, username) {
  if (username === (env.ADMIN_USERNAME ?? 'admin')) {
    return Response.json({ error: 'Cannot modify built-in admin' }, { status: 403 });
  }
  const existing = await getUser(env, username);
  if (!existing) return Response.json({ error: 'User not found' }, { status: 404 });

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  if (body.password) {
    existing.salt = randomSalt();
    existing.passwordHash = await hashPassword(body.password, existing.salt);
  }
  if (body.disabled !== undefined) existing.disabled = !!body.disabled;
  if (body.permissions) {
    if (body.permissions.apiAccess !== undefined && !API_ACCESS_LEVELS.includes(body.permissions.apiAccess)) {
      return Response.json({ error: 'apiAccess 只能是 off / read / write' }, { status: 400 });
    }
    existing.permissions = normalizePermissions(body.permissions, existing.permissions);
  }
  if (body.tokenTtlDays !== undefined) {
    const ttl = parseInt(body.tokenTtlDays);
    existing.tokenTtlDays = (!isNaN(ttl) && ttl >= 1) ? Math.min(ttl, 365) : 7;
  }
  existing.updatedAt = Date.now();

  await putUser(env, username, existing);
  return Response.json({ username, permissions: existing.permissions, disabled: existing.disabled });
}

export async function handleDeleteUser(env, username) {
  if (username === (env.ADMIN_USERNAME ?? 'admin')) {
    return Response.json({ error: 'Cannot delete built-in admin' }, { status: 403 });
  }
  const existing = await getUser(env, username);
  if (!existing) return Response.json({ error: 'User not found' }, { status: 404 });

  await revokeAllApiKeys(env, username);
  await env.STATS.delete('user:' + username);
  return Response.json({ deleted: username });
}
