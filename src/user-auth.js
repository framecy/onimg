import { createToken, verifyToken, bearerToken, timingSafeEqual, REMEMBER_TOKEN_TTL } from './admin/auth.js';
import { apiAccessOf } from './agent-access.js';
import { API_KEY_PREFIX, verifyApiKey } from './api-keys.js';

const DEFAULT_TOKEN_TTL_DAYS = 7;

function tokenTtlMs(ttlDays) {
  return (ttlDays ?? DEFAULT_TOKEN_TTL_DAYS) * 24 * 60 * 60 * 1000;
}

// ── token scope（只读授权） ──────────────────────────────────────────────────
// 登录请求里带了 scope 字段 = 这次是设备授权（CLI / Agent）在申请额度。
// 网页登录不带这个字段，走历史路径，token 里也不出现 scope。
function needsScope(body) {
  return body?.scope === 'read' || body?.scope === 'write';
}

/** 返回要写进 token 的 scope；网页登录（没申请）返回 null，payload 里就不写字段。 */
function requestedScope(body, ceiling) {
  if (!needsScope(body)) return null;
  return (body.scope === 'read' || ceiling === 'read') ? 'read' : 'write';
}

/** 老 token 没有 scope 字段，按 write 处理（向后兼容）。 */
function normalizeScope(scope) {
  return scope === 'read' ? 'read' : 'write';
}

export async function handleUserLogin(request, env) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { username, password } = body;
  if (!username || !password) return Response.json({ error: 'Missing credentials' }, { status: 400 });

  // Check admin credentials first (stored in env secrets, not KV)
  if (env.ADMIN_USERNAME && timingSafeEqual(username, env.ADMIN_USERNAME)) {
    if (!env.ADMIN_PASSWORD || !timingSafeEqual(password, env.ADMIN_PASSWORD)) {
      return Response.json({ error: 'Invalid credentials' }, { status: 401 });
    }
    const unlimitedPerms = { canUpload: true, canDelete: true, canEdit: true, maxTotalUploads: -1, dailyUploadLimit: -1, apiAccess: 'write' };
    const ttl = body.remember ? REMEMBER_TOKEN_TTL : tokenTtlMs(DEFAULT_TOKEN_TTL_DAYS);
    const scope = requestedScope(body, 'write');
    const token = await createToken({ type: 'user', username, isAdmin: true, ...(scope ? { scope } : {}) }, ttl, env.TOKEN_SECRET);
    // Best-effort: record admin last login (no await — don't delay response)
    env.STATS?.put('admin:lastLoginAt', String(Date.now())).catch(() => {});
    return Response.json({ token, username, isAdmin: true, permissions: unlimitedPerms, scope: scope ?? 'write', tokenTtlDays: ttl / 86400000 });
  }

  const user = await getUser(env, username);
  if (!user || user.disabled) return Response.json({ error: 'Invalid credentials' }, { status: 401 });

  const hash = await hashPassword(password, user.salt);
  if (!timingSafeEqual(hash, user.passwordHash)) {
    return Response.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  // 设备授权（CLI / Agent）可以显式申请只读额度；网页登录不带 scope，
  // 行为与历史完全一致。申请额度不得超过账号上限（apiAccess）。
  const apiAccess = apiAccessOf(user.permissions);
  if (needsScope(body) && apiAccess === 'off') {
    return Response.json({ error: '该账号未开放 Agent 访问', code: 'agent_access_denied' }, { status: 403 });
  }
  const scope = requestedScope(body, apiAccess === 'read' ? 'read' : 'write');

  const ttl = body.remember ? REMEMBER_TOKEN_TTL : tokenTtlMs(user.tokenTtlDays);
  const token = await createToken({ type: 'user', username, ...(scope ? { scope } : {}) }, ttl, env.TOKEN_SECRET);

  // Record last login time (update only lastLoginAt, avoid full rewrite race)
  user.lastLoginAt = Date.now();
  await putUser(env, username, user);

  return Response.json({ token, username, permissions: user.permissions, scope: scope ?? 'write', tokenTtlDays: ttl / 86400000 });
}

// Returns { username, permissions } or null
export async function verifyUserToken(request, env) {
  if (!env.TOKEN_SECRET) return null;
  const raw = bearerToken(request);
  if (!raw) return null;
  // API Key 是查库校验的随机串，不是签名 token
  if (raw.startsWith(API_KEY_PREFIX)) return verifyApiKey(env, raw);
  const payload = await verifyToken(raw, env.TOKEN_SECRET);
  if (!payload || payload.type !== 'user') return null;

  // Admin user token — skip KV lookup, return unlimited permissions
  if (payload.isAdmin) {
    return {
      username: payload.username,
      isAdmin: true,
      scope: normalizeScope(payload.scope),
      permissions: { canUpload: true, canDelete: true, canEdit: true, maxTotalUploads: -1, dailyUploadLimit: -1, apiAccess: 'write' },
    };
  }

  const user = await getUser(env, payload.username);
  if (!user || user.disabled) return null;

  // apiAccess 是账号级的 Agent/API 权限面，必须在每次校验时重新读（而不是只在登录时
  // 读一次）：设备授权签出的 token 有效期 7 天，管理员事后把 apiAccess 改成 off 或
  // 从 write 降成 read，已签出的 token 必须立刻跟着收窄，否则「撤销」等于没做。
  // 只对带 scope 的 token（设备授权 / CLI / Agent）生效；网页登录不带 scope，
  // 走历史路径，行为不变。
  let scope = normalizeScope(payload.scope);
  if (payload.scope === 'read' || payload.scope === 'write') {
    const apiAccess = apiAccessOf(user.permissions);
    if (apiAccess === 'off') return null;
    if (apiAccess === 'read') scope = 'read';
  }
  return { username: payload.username, scope, permissions: user.permissions };
}

// ── User helpers ─────────────────────────────────────────────────────────────

export async function getUser(env, username) {
  return env.STATS.get('user:' + username, 'json');
}

export async function putUser(env, username, data) {
  await env.STATS.put('user:' + username, JSON.stringify(data));
}

export async function hashPassword(password, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' },
    keyMaterial, 256
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export function randomSalt() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}

// ── Upload quota helpers ──────────────────────────────────────────────────────

export async function checkAndIncrementQuota(env, username, permissions) {
  // -1 means unlimited
  const today = new Date().toISOString().slice(0, 10);
  const totalKey = 'ucount:total:' + username;
  const dailyKey = 'ucount:daily:' + username + ':' + today;

  const [totalStr, dailyStr] = await Promise.all([
    env.STATS.get(totalKey),
    env.STATS.get(dailyKey),
  ]);
  const total = parseInt(totalStr ?? '0');
  const daily = parseInt(dailyStr ?? '0');

  if (permissions.maxTotalUploads !== -1 && total >= permissions.maxTotalUploads) {
    return { allowed: false, reason: `已达上传总量限制 (${permissions.maxTotalUploads} 张)` };
  }
  if (permissions.dailyUploadLimit !== -1 && daily >= permissions.dailyUploadLimit) {
    return { allowed: false, reason: `已达今日上传限制 (${permissions.dailyUploadLimit} 张/天)` };
  }

  await Promise.all([
    env.STATS.put(totalKey, String(total + 1)),
    env.STATS.put(dailyKey, String(daily + 1), { expirationTtl: 172800 }), // 2 days TTL
  ]);
  return { allowed: true };
}

export async function getUserQuotaInfo(env, username) {
  const today = new Date().toISOString().slice(0, 10);
  const [totalStr, dailyStr] = await Promise.all([
    env.STATS.get('ucount:total:' + username),
    env.STATS.get('ucount:daily:' + username + ':' + today),
  ]);
  return { total: parseInt(totalStr ?? '0'), daily: parseInt(dailyStr ?? '0') };
}

// 上传页预检用的站点配置（体积上限 / 允许的类型），登录用户可读。
// 管理员在后台改配置后，普通用户也能拿到一致的上限，避免整个文件
// 传完才被服务端 413 拒绝（白等十几秒 + 白耗上行带宽）。
export async function getUploadLimits(env) {
  const { getUploadConfig } = await import('./admin/config-handler.js');
  const config = await getUploadConfig(env);
  return { maxFileSize: config.maxFileSize, allowedTypes: config.allowedTypes };
}
