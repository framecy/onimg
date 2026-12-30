// API Key 管理接口（/api/keys）。
//
// 只接受网页登录态，不接受 API Key，也不接受设备授权签出的 token（带 scope 字段）。
// 创建还要再输一次密码：旧版 `onimg` 与 Typora 脚本的 token 不带 scope，
// 单看 token 分不出来源，不加这一步就能用一个 7 天的 token 换出永久凭证。

import { verifyToken, bearerToken, timingSafeEqual } from './admin/auth.js';
import { apiAccessOf } from './agent-access.js';
import { getUser, hashPassword } from './user-auth.js';
import {
  API_KEY_PREFIX, MAX_KEYS_PER_USER,
  listApiKeys, createApiKey, revokeApiKey,
} from './api-keys.js';

const NAME_MAX = 40;

function fail(status, error) {
  return Response.json({ error }, { status });
}

/** 返回 { session } 或 { response }。 */
async function requireSession(request, env) {
  const raw = bearerToken(request);
  if (raw?.startsWith(API_KEY_PREFIX)) return { response: fail(403, 'API Key 不能管理 API Key，请在网页端登录') };
  const payload = raw && env.TOKEN_SECRET ? await verifyToken(raw, env.TOKEN_SECRET) : null;
  if (!payload || payload.type !== 'user') return { response: fail(401, 'Unauthorized') };
  if (payload.scope !== undefined) return { response: fail(403, '请在网页端登录后管理 API Key') };

  if (payload.isAdmin) {
    return { session: { username: payload.username, admin: true, apiAccess: 'write' } };
  }
  const user = await getUser(env, payload.username);
  if (!user || user.disabled) return { response: fail(401, 'Unauthorized') };
  return { session: { username: payload.username, admin: false, apiAccess: apiAccessOf(user.permissions), user } };
}

export async function handleListApiKeys(request, env) {
  const { session, response } = await requireSession(request, env);
  if (response) return response;
  const keys = await listApiKeys(env, session.username, session.admin);
  return Response.json({ keys, apiAccess: session.apiAccess, limit: MAX_KEYS_PER_USER });
}

export async function handleCreateApiKey(request, env) {
  const { session, response } = await requireSession(request, env);
  if (response) return response;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'Invalid JSON'); }
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const scope = body?.scope;
  const password = body?.password;
  if (!name || name.length > NAME_MAX) return fail(400, `名称需要 1–${NAME_MAX} 个字符`);
  if (scope !== 'read' && scope !== 'write') return fail(400, 'scope 只能是 read / write');
  if (typeof password !== 'string' || !password) return fail(400, '请输入当前密码');

  if (session.apiAccess === 'off') return fail(403, '该账号未开放 Agent 访问');
  if (session.apiAccess === 'read' && scope === 'write') return fail(403, '账号权限为只读，只能创建只读 Key');

  const passwordOk = session.admin
    ? timingSafeEqual(password, env.ADMIN_PASSWORD ?? '') && session.username === env.ADMIN_USERNAME
    : timingSafeEqual(await hashPassword(password, session.user.salt), session.user.passwordHash);
  // 403 而不是 401：网页端见到 401 会直接登出
  if (!passwordOk) return fail(403, '当前密码错误');

  const existing = await listApiKeys(env, session.username, session.admin);
  if (existing.length >= MAX_KEYS_PER_USER) return fail(409, `最多保留 ${MAX_KEYS_PER_USER} 个 Key，请先吊销不用的`);

  const created = await createApiKey(env, {
    owner: session.username,
    admin: session.admin,
    ownerCreatedAt: session.user?.createdAt,
    name,
    scope,
  });
  return Response.json(created, { status: 201, headers: { 'Cache-Control': 'no-store' } });
}

export async function handleRevokeApiKey(request, env, id) {
  const { session, response } = await requireSession(request, env);
  if (response) return response;
  const revoked = await revokeApiKey(env, session.username, session.admin, id);
  if (!revoked) return fail(404, '找不到这个 Key');
  return Response.json({ revoked: revoked.id, name: revoked.name });
}
