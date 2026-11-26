import { deleteImageRecords, mergeUserImgEntry, putImageRecords } from './imglist.js';
import { verifyAdminToken } from './admin/auth.js';
import { verifyUserToken } from './user-auth.js';
import { cfBump, cfMonth } from './admin/cfCounters.js';
import { bumpGlobalStats } from './admin/gstats.js';
import { purgeProto, isProtoKey } from './proto/manage.js';
import { readImageNames } from './admin/image-index.js';
import { deleteAccessStats } from './admin/access-stats.js';

export const TRASH_RETENTION_MS = 30 * 86400 * 1000; // 30 天保留期
export const TRASH_RETENTION_DAYS = 30;

async function resolveActor(request, env) {
  if (await verifyAdminToken(request, env)) return { isAdmin: true, username: env.ADMIN_USERNAME ?? 'admin', permissions: null };
  const u = await verifyUserToken(request, env);
  return u ? { isAdmin: false, username: u.username, permissions: u.permissions } : null;
}

// ── GET /api/trash  (user: 自己；admin: 全部) ────────────────────────────────
export async function handleTrashList(request, env) {
  const actor = await resolveActor(request, env);
  if (!actor) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  // 图片：扫描 imgmeta，取带 deletedAt 的（metadata 即可，无需读取 value）。
  // 必须翻页：单次 list 最多返回 1000 条（D1 适配器与 KV 同口径），不翻页时图库一过
  // 1000 张，回收站就只显示最早的一页 —— 用户表现是「删掉的图在回收站里找不到」。
  const images = [];
  let cursor;
  do {
    const page = await env.STATS.list({ prefix: 'imgmeta:', cursor, limit: 1000 });
    for (const k of page.keys) {
      const md = k.metadata;
      if (!md?.deletedAt) continue;
      if (!actor.isAdmin && md.owner !== actor.username) continue;
      images.push({ key: k.name.slice(8), owner: md.owner, isPublic: !!md.isPublic, deletedAt: md.deletedAt });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  // 原型：扫描 proto:（排除 vfiles / staging），取带 deletedAt 的。
  // 批量读取而不是逐个 get —— D1 上每个 get 是一次跨区往返（20–60 ms），
  // 原型多的时候回收站会线性变慢（实测曾达 4.8 s）。
  const protoKeys = [];
  cursor = undefined;
  do {
    const page = await env.STATS.list({ prefix: 'proto:', cursor, limit: 1000 });
    for (const k of page.keys) if (isProtoKey(k.name)) protoKeys.push(k.name);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  const protoRecs = typeof env.STATS.getMany === 'function'
    ? await env.STATS.getMany(protoKeys, 'json')
    : null;
  const protos = [];
  for (const name of protoKeys) {
    const p = protoRecs ? protoRecs.get(name) : await env.STATS.get(name, 'json');
    if (!p?.protoId || !p.deletedAt) continue;
    if (!actor.isAdmin && p.owner !== actor.username) continue;
    protos.push({
      protoId: p.protoId, title: p.title, owner: p.owner,
      fileCount: p.fileCount, totalSize: p.totalSize, deletedAt: p.deletedAt,
    });
  }

  // 补图片原名：回收站里只有 key 的话，管理员分不清删掉的是哪张
  const names = await readImageNames(env, images.map(it => it.key)).catch(() => new Map());
  for (const it of images) it.name = names.get(it.key) ?? null;

  images.sort((a, b) => b.deletedAt - a.deletedAt);
  protos.sort((a, b) => b.deletedAt - a.deletedAt);
  return Response.json({ images, protos, retentionDays: TRASH_RETENTION_DAYS });
}

// ── POST /api/trash/restore  body { type, key|protoId } ──────────────────────
export async function handleTrashRestore(request, env, ctx) {
  const actor = await resolveActor(request, env);
  if (!actor) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  if (body.type === 'image') return restoreImage(env, actor, body.key, ctx);
  if (body.type === 'proto') return restoreProto(env, actor, body.protoId);
  return Response.json({ error: 'Invalid type' }, { status: 400 });
}

// ── DELETE /api/trash/purge  body { type, key|protoId } — 立即彻底删除 ────────
export async function handleTrashPurge(request, env, ctx) {
  const actor = await resolveActor(request, env);
  if (!actor) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  if (body.type === 'image') return purgeImageEndpoint(env, actor, body.key, ctx);
  if (body.type === 'proto') {
    if (!actor.isAdmin && !actor.permissions?.canDelete) {
      return Response.json({ error: 'Delete permission denied' }, { status: 403 });
    }
    const meta = await env.STATS.get(`proto:${body.protoId}`, 'json');
    if (!meta) return Response.json({ error: 'Not found' }, { status: 404 });
    if (!actor.isAdmin && meta.owner !== actor.username) return Response.json({ error: 'Forbidden' }, { status: 403 });
    await purgeProto(env, body.protoId);
    return Response.json({ purged: body.protoId });
  }
  return Response.json({ error: 'Invalid type' }, { status: 400 });
}

async function restoreImage(env, actor, key, ctx) {
  if (!key) return Response.json({ error: 'Missing key' }, { status: 400 });
  const metaKey  = 'imgmeta:' + key;
  const existing = await env.STATS.getWithMetadata(metaKey, 'json');
  if (!existing?.metadata) return Response.json({ error: 'Not found' }, { status: 404 });
  const md = existing.metadata;
  if (!actor.isAdmin && md.owner !== actor.username) return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (!md.deletedAt) return Response.json({ restored: key, alreadyActive: true });

  const value = existing.value ?? {};
  delete value.deletedAt;
  const newMd = { ...md }; delete newMd.deletedAt;
  await putImageRecords(env, key, value, newMd);

  // userimgs 列表项清除 deletedAt
  const owner  = md.owner;
  let size = 0;
  // userimgs 列表项清除 deletedAt（并发安全更新）
  const before = await env.STATS.get('userimgs:' + owner, 'json') ?? [];
  size = before.find(e => e.key === key)?.size ?? 0;
  await mergeUserImgEntry(env, owner, key, { deletedAt: null });

  // 恢复进「在用」统计
  ctx?.waitUntil(bumpGlobalStats(env, 1, size));
  return Response.json({ restored: key });
}

async function restoreProto(env, actor, protoId) {
  if (!protoId) return Response.json({ error: 'Missing protoId' }, { status: 400 });
  const meta = await env.STATS.get(`proto:${protoId}`, 'json');
  if (!meta) return Response.json({ error: 'Not found' }, { status: 404 });
  if (!actor.isAdmin && meta.owner !== actor.username) return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (!meta.deletedAt) return Response.json({ restored: protoId, alreadyActive: true });
  delete meta.deletedAt;
  await env.STATS.put(`proto:${protoId}`, JSON.stringify(meta));
  return Response.json({ restored: protoId });
}

async function purgeImageEndpoint(env, actor, key, ctx) {
  if (!key) return Response.json({ error: 'Missing key' }, { status: 400 });
  // 彻底删除是不可逆操作，必须与 /delete 同一条权限线：账号没有 canDelete 时，
  // 不能被 /api/trash/purge 绕过去直接物理删除。
  if (!actor.isAdmin && !actor.permissions?.canDelete) {
    return Response.json({ error: 'Delete permission denied' }, { status: 403 });
  }
  const metaKey  = 'imgmeta:' + key;
  const existing = await env.STATS.getWithMetadata(metaKey, 'json');
  const md = existing?.metadata;
  // 索引缺失（多为后台原始 R2 对象）时没有归属可判，普通用户一律拒绝 —— 否则任意
  // 登录用户都能拿一个 key 把别人的裸对象硬删除。管理员仍可直接清理（同 delete.js）。
  if (!md && !actor.isAdmin) return Response.json({ error: 'Not found' }, { status: 404 });
  if (md && !actor.isAdmin && md.owner !== actor.username) return Response.json({ error: 'Forbidden' }, { status: 403 });
  await purgeImage(env, key, md?.owner ?? actor.username);
  ctx?.waitUntil(cfBump(env.STATS, 'cf:r2a:' + cfMonth(), 1, true));
  return Response.json({ purged: key });
}

// 彻底删除单张图片：R2 对象 + imgmeta + userimgs 列表项 + 访问统计
export async function purgeImage(env, key, owner) {
  await env.BUCKET.delete(key);
  const tasks = [
    owner ? deleteImageRecords(env, key, owner) : env.STATS.delete('imgmeta:' + key),
    // 访问统计：新旧两种 key 都清（见 admin/access-stats.js）
    deleteAccessStats(env.STATS, 'img', key),
  ];
  if (owner) {
    tasks.push(mergeUserImgEntry(env, owner, key, {}, { remove: true }));
  }
  await Promise.all(tasks);
}

// ── Cron：彻底清理超过保留期的回收站内容 ─────────────────────────────────────
export async function purgeExpiredTrash(env) {
  const cutoff = Date.now() - TRASH_RETENTION_MS;
  let imagesPurged = 0, protosPurged = 0;

  // 图片
  let cursor;
  do {
    const r = await env.STATS.list({ prefix: 'imgmeta:', cursor });
    for (const k of r.keys) {
      const md = k.metadata;
      if (md?.deletedAt && md.deletedAt < cutoff) {
        try { await purgeImage(env, k.name.slice(8), md.owner); imagesPurged++; } catch {}
      }
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);

  // 原型
  cursor = undefined;
  do {
    const r = await env.STATS.list({ prefix: 'proto:', cursor });
    for (const k of r.keys) {
      if (!isProtoKey(k.name)) continue;
      const p = await env.STATS.get(k.name, 'json');
      if (p?.protoId && p.deletedAt && p.deletedAt < cutoff) {
        try { await purgeProto(env, p.protoId); protosPurged++; } catch {}
      }
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);

  return { imagesPurged, protosPurged };
}
