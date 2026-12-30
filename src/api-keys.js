// API Key —— 给 Agent / 脚本 / SSH / 容器用的长期凭证。
//
// 设计取舍：
//   · 明文格式 `oik_<12位id>_<43位随机串>`，只在创建时返回一次；库里只存整串的 SHA-256。
//   · 记录键 `apikey:<id>`，展示字段同时放进 metadata，列表不用逐条读。
//   · 鉴权只读不写（不记「最近使用」）：每次请求 2 次读（key 记录 + 账号记录）。
//   · 权限上限跟随账号：停用 / apiAccess=off 立即失效，账号只读时 key 也只读。
//   · 永远不带 isAdmin：长期凭证只能操作本人名下内容，管理员签发的也一样。
//   · 绑定账号的 createdAt：账号删掉后重建同名账号，旧 key 不会复活。

import { timingSafeEqual } from './admin/auth.js';
import { apiAccessOf } from './agent-access.js';
import { listAllKeys } from './kv-list.js';

export const API_KEY_PREFIX = 'oik_';
export const MAX_KEYS_PER_USER = 20;

const RECORD_PREFIX = 'apikey:';
const TOKEN_RE = /^oik_([0-9a-f]{12})_[A-Za-z0-9_-]{43}$/;

const ADMIN_PERMS = {
  canUpload: true, canDelete: true, canEdit: true,
  maxTotalUploads: -1, dailyUploadLimit: -1, apiAccess: 'write',
};

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function randomBytes(n) {
  return crypto.getRandomValues(new Uint8Array(n));
}

/** 校验 Bearer 里的 API Key，成功返回与 verifyUserToken 同形的对象，否则 null。 */
export async function verifyApiKey(env, raw) {
  const m = TOKEN_RE.exec(raw);
  if (!m) return null;
  const rec = await env.STATS.get(RECORD_PREFIX + m[1], 'json');
  if (!rec) return null;
  if (!timingSafeEqual(await sha256Hex(raw), rec.hash)) return null;

  let permissions;
  if (rec.admin) {
    // 管理员账号在环境变量里，没有用户记录
    if (!env.ADMIN_USERNAME || rec.owner !== env.ADMIN_USERNAME) return null;
    permissions = ADMIN_PERMS;
  } else {
    const user = await env.STATS.get('user:' + rec.owner, 'json');
    if (!user || user.disabled) return null;
    if ((user.createdAt ?? null) !== rec.ownerCreatedAt) return null;
    permissions = user.permissions;
  }

  const apiAccess = apiAccessOf(permissions);
  if (apiAccess === 'off') return null;
  return {
    username: rec.owner,
    scope: rec.scope === 'read' || apiAccess === 'read' ? 'read' : 'write',
    permissions,
    apiKey: { id: m[1], name: rec.name },
  };
}

/** 列出某账号的 key（不含任何可用于鉴权的信息），按创建时间倒序。 */
export async function listApiKeys(env, owner, admin) {
  const keys = await listAllKeys(env.STATS, RECORD_PREFIX);
  return keys
    .filter(k => k.metadata?.owner === owner && !!k.metadata.admin === !!admin)
    .map(k => ({
      id: k.name.slice(RECORD_PREFIX.length),
      name: k.metadata.name,
      scope: k.metadata.scope,
      last4: k.metadata.last4,
      createdAt: k.metadata.createdAt,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** 生成并落库，返回值里的 key 是明文，只有这一次能拿到。 */
export async function createApiKey(env, { owner, admin, ownerCreatedAt, name, scope }) {
  const id = [...randomBytes(6)].map(b => b.toString(16).padStart(2, '0')).join('');
  const secret = btoa(String.fromCharCode(...randomBytes(32)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const key = `${API_KEY_PREFIX}${id}_${secret}`;
  const shown = { owner, admin: !!admin, name, scope, last4: key.slice(-4), createdAt: Date.now() };

  await env.STATS.put(
    RECORD_PREFIX + id,
    JSON.stringify({ ...shown, ownerCreatedAt: ownerCreatedAt ?? null, hash: await sha256Hex(key) }),
    { metadata: shown },
  );
  return { key, id, name, scope, last4: shown.last4, createdAt: shown.createdAt };
}

/** 吊销本人的一个 key；不存在或不是本人的返回 null。 */
export async function revokeApiKey(env, owner, admin, id) {
  if (!/^[0-9a-f]{12}$/.test(id)) return null;
  const rec = await env.STATS.get(RECORD_PREFIX + id, 'json');
  if (!rec || rec.owner !== owner || !!rec.admin !== !!admin) return null;
  await env.STATS.delete(RECORD_PREFIX + id);
  return { id, name: rec.name };
}

/** 删账号时顺手清掉它的 key。 */
export async function revokeAllApiKeys(env, owner) {
  const keys = await listApiKeys(env, owner, false);
  await Promise.all(keys.map(k => env.STATS.delete(RECORD_PREFIX + k.id)));
}
