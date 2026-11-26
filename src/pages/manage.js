import { listAllKeys } from '../kv-list.js';

// ── Cache purge ────────────────────────────────────────────────────────────────

/**
 * 页面内容变更后清缓存：两处都要清，缺一个就会出现「改完刷新还是旧版」。
 *
 *   1. Cache API（本 Worker 自己的边缘副本）—— servePage 现在会缓存公开页，
 *      不删的话编辑后最多 1 小时才能看到新版。
 *   2. Cloudflare 的 URL purge —— 覆盖 CDN 层可能存在的副本。
 *
 * 域名不写死：优先用 env.SITE_ORIGIN，其次用请求来源；都没有就只清 Cache API。
 * best-effort：任何失败都不影响主流程。
 */
async function purgePageCache(env, slug, origin) {
  // ── 1. Cache API ──
  try {
    const cache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
    if (cache && origin) {
      await cache.delete(new Request(`${origin}/p/${encodeURIComponent(slug)}`, { method: 'GET' }));
    }
  } catch { /* 忽略 */ }

  // ── 2. CF URL purge ──
  const token = env.CF_API_TOKEN;
  const base = env.SITE_ORIGIN?.replace(/\/$/, '') || origin;
  if (!token || !base) return;
  try {
    const zoneName = new URL(base).hostname;
    const zoneRes = await fetch(
      `https://api.cloudflare.com/client/v4/zones?name=${encodeURIComponent(zoneName)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const zoneData = await zoneRes.json();
    const zoneId = zoneData?.result?.[0]?.id;
    if (!zoneId) return;
    await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: [`${base}/p/${encodeURIComponent(slug)}`] }),
    });
  } catch { /* best-effort, never block main request */ }
}


/** 从请求里取站点 origin（用于拼缓存键 / purge URL） */
function originFrom(request) {
  try { return request?.url ? new URL(request.url).origin : undefined; } catch { return undefined; }
}

/**
 * 页面内容变更后「同步重写静态下发」：先清缓存，再自取一次回源重暖。
 *
 * 为什么不能只调 purgePageCache 就完事（2026-11-16 修复的线上 bug）：
 *   · 此前 edit / delete 都是 `purgePageCache(...)` 不加 await —— 在 Cloudflare
 *     Workers 里，没挂在响应上的游离 Promise 会随响应返回被冻结，Cache API 删除
 *     和 CF URL purge 根本没跑完，/p/ 继续吐旧文件（实测等 80 秒仍是旧版）。
 *   · 新建（删除后同 slug 重推）此前完全没调清理，旧缓存永远在。
 *   · 只清不暖，下一个访客要吃一次 MISS 回源；自取一次把新内容立刻写回边缘。
 *
 * 自取从 Worker 内部直达源站，不经过 CDN 边缘副本；带 X-Onimg-Warm 头让
 * servePage 跳过访问统计，避免给编辑动作记一次假浏览量。
 * best-effort：整体失败不影响主写流程（此时至少 D1 已是新内容，等 TTL 自然过期）。
 */
export async function refreshPageStatic(env, slug, origin) {
  await purgePageCache(env, slug, origin);
  if (!origin || !slug) return;
  try {
    await fetch(`${origin}/p/${encodeURIComponent(slug)}`, {
      headers: { 'X-Onimg-Warm': '1' },
    });
  } catch { /* best-effort, never block main request */ }
}

// CRUD for hosted pages (MD / HTML)

const SLUG_RE = /^[a-zA-Z0-9_\-][a-zA-Z0-9_\-/]{0,119}$/;

/**
 * 校验并规范化页面的归属（projectId / groupId）。
 *
 * create 与 update 必须用同一套规则：历史上只有 create 校验，PATCH 可以随手把页面
 * 挂到别人的项目、或不存在的分组下 —— 之后按项目过滤的列表里页面直接"消失"，
 * 删项目/删分组时的清理也扫不到它。
 */
async function resolvePagePlacement(env, owner, projectId, groupId) {
  let resolvedProjectId = projectId ?? null;
  let resolvedGroupId = groupId ?? null;
  if (resolvedProjectId) {
    const proj = await env.STATS.get('proj:' + owner + ':' + resolvedProjectId, 'json');
    if (!proj || proj.owner !== owner) return { error: '项目不存在或无权限' };
  }
  if (resolvedGroupId) {
    // 扫该属主的全部分组（项目内 + 独立 _none_）
    const found = await findOwnedGroup(env, owner, resolvedGroupId);
    if (!found) return { error: '分组不存在或无权限' };
    // auto-fill projectId from group when missing; reject mismatch
    if (found.projectId) {
      if (resolvedProjectId && resolvedProjectId !== found.projectId) {
        return { error: '分组与项目不匹配' };
      }
      resolvedProjectId = found.projectId;
    }
  }
  return { projectId: resolvedProjectId, groupId: resolvedGroupId };
}

/** 访问密码只保留 1-6 位字母数字（分享码形态）；空串表示「没有可用密码」 */
function normalizeAccessPassword(value) {
  return String(value ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || null;
}

async function findOwnedGroup(env, owner, groupId) {
  const grpKv = await env.STATS.list({ prefix: 'grp:' + owner + ':' });
  for (const k of grpKv.keys) {
    if (!k.name.endsWith(':' + groupId)) continue;
    const g = await env.STATS.get(k.name, 'json');
    if (g && g.id === groupId && g.owner === owner) return g;
  }
  return null;
}

export async function listPages(env, ownerFilter) {
  // prefer userpages index; fallback to legacy scan (one-time lazy migration)
  if (ownerFilter) {
    let pages = await ensureUserPagesIndex(env, ownerFilter);
    if (pages) {
      // backfill accessPassword for private pages missing it on older indexes
      let dirty = false;
      pages = await Promise.all(pages.map(async p => {
        if (p.isPublic || p.accessPassword) return p;
        const full = await env.STATS.get('page:' + p.slug, 'json');
        if (full?.accessPassword) {
          dirty = true;
          return { ...p, accessPassword: full.accessPassword };
        }
        return p;
      }));
      if (dirty) {
        await env.STATS.put('userpages:' + ownerFilter, JSON.stringify(pages));
      }
      return pages;
    }
  }
  // legacy path or admin (no owner filter)
  const pageKeys = await listAllKeys(env.STATS, 'page:');
  const pages = await Promise.all(
    pageKeys.map(async k => {
      const p = await env.STATS.get(k.name, 'json');
      return p ? {
        slug: k.name.slice(5),
        title: p.title,
        type: p.type,
        content: p.content,
        owner: p.owner,
        isPublic: p.isPublic,
        accessPassword: p.accessPassword,
        projectId: p.projectId ?? null,
        groupId: p.groupId ?? null,
        sort: p.sort ?? 0,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        contentLength: p.content?.length ?? 0,
      } : null;
    })
  );
  const all = pages.filter(Boolean);
  return ownerFilter ? all.filter(p => p.owner === ownerFilter) : all;
}

export async function handleListPages(request, env, ownerFilter) {
  const pages = await listPages(env, ownerFilter);

  // resolve projects & groups for tree data
  let projects = [], groups = [];
  if (ownerFilter) {
    const { listUserProjects } = await import('./project.js');
    const { listUserGroups } = await import('./group.js');
    projects = await listUserProjects(env, ownerFilter);
    // one prefix scan — includes independent groups (projectId null)
    groups = await listUserGroups(env, ownerFilter);
  } else {
    // admin: list all projects & groups
    const projKv = await env.STATS.list({ prefix: 'proj:' });
    const grpKv = await env.STATS.list({ prefix: 'grp:' });
    projects = (await Promise.all(projKv.keys.map(k => env.STATS.get(k.name, 'json')))).filter(Boolean).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    groups = (await Promise.all(grpKv.keys.map(k => env.STATS.get(k.name, 'json')))).filter(Boolean).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  }

  return Response.json({ pages, projects, groups });
}

export async function handleCreatePage(request, env, owner) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { slug, title, content, type, isPublic, accessPassword, projectId, groupId } = body;
  // typeof 检查不能省：slug 传数字/数组时正则会先 toString 通过，随后 'page:' + slug
  // 写进去的键永远读不回来；content 非字符串则存进 D1 后在 /p/ 渲染时 500。
  if (typeof slug !== 'string' || !slug || !SLUG_RE.test(slug)) {
    return Response.json({ error: 'Invalid slug. Use letters, numbers, - _ / (max 120 chars)' }, { status: 400 });
  }
  if (!content) return Response.json({ error: 'content is required' }, { status: 400 });
  if (typeof content !== 'string') return Response.json({ error: 'content must be a string' }, { status: 400 });
  if (!['markdown', 'html'].includes(type)) return Response.json({ error: 'type must be markdown or html' }, { status: 400 });

  const key = 'page:' + slug;
  const existing = await env.STATS.get(key, 'json');
  if (existing) {
    const msg = existing.owner === owner
      ? 'Slug already exists. Use the edit function to update it.'
      : 'Slug already taken by another user';
    return Response.json({ error: msg }, { status: 409 });
  }

  // validate projectId/groupId ownership (skip for admin — handled by caller)
  const placement = await resolvePagePlacement(env, owner, projectId, groupId);
  if (placement.error) return Response.json({ error: placement.error }, { status: 400 });
  const resolvedProjectId = placement.projectId;
  const resolvedGroupId = placement.groupId;

  const pub = isPublic !== false;
  const now = Date.now();

  // auto sort within group (or project root, or ungrouped)
  const pageIdx = await env.STATS.get('userpages:' + owner, 'json') ?? [];
  const siblings = pageIdx.filter(p =>
    (resolvedGroupId ? p.groupId === resolvedGroupId : (resolvedProjectId ? p.projectId === resolvedProjectId && !p.groupId : !p.projectId && !p.groupId))
  );
  const maxSort = siblings.reduce((m, p) => Math.max(m, p.sort ?? 0), -1);

  const page = {
    slug, title: title || slug, content, type,
    isPublic: pub, owner,
    projectId: resolvedProjectId,
    groupId: resolvedGroupId,
    sort: maxSort + 1,
    createdAt: now, updatedAt: now,
  };
  if (!pub && accessPassword) {
    const pwd = normalizeAccessPassword(accessPassword);
    // 归一化后为空（例如只给了中文 / 符号）必须报错：以前会静默存成 undefined，
    // 页面变成「私有且没有密码」→ 访问永远 403，作者也不知道哪里错了。
    if (!pwd) return Response.json({ error: 'accessPassword must be 1-6 letters or numbers' }, { status: 400 });
    page.accessPassword = pwd;
  }

  await env.STATS.put(key, JSON.stringify(page));

  // update userpages index
  pageIdx.unshift({
    slug, title: page.title, type, isPublic: pub,
    owner, projectId: page.projectId, groupId: page.groupId,
    sort: page.sort, contentLength: content.length,
    accessPassword: page.accessPassword || null,
    createdAt: now, updatedAt: now,
  });
  await env.STATS.put('userpages:' + owner, JSON.stringify(pageIdx));

  // 同步重写静态下发：删除后同 slug 重推走的就是这条路径，
  // 不刷新的话边缘还留着被删页面的旧副本
  await refreshPageStatic(env, slug, originFrom(request));

  return Response.json({
    slug, title: page.title, type, isPublic: page.isPublic,
    projectId: page.projectId, groupId: page.groupId, sort: page.sort,
    accessPassword: page.accessPassword || null,
  }, { status: 201 });
}

export async function handleGetPage(env, slug, callerUsername, isAdmin) {
  const page = await env.STATS.get('page:' + slug, 'json');
  if (!page) return Response.json({ error: 'Page not found' }, { status: 404 });
  if (!isAdmin && page.owner !== callerUsername) return Response.json({ error: 'Forbidden' }, { status: 403 });
  return Response.json({
    slug,
    title: page.title,
    content: page.content,
    type: page.type,
    isPublic: page.isPublic,
    accessPassword: page.accessPassword,
    owner: page.owner,
    projectId: page.projectId ?? null,
    groupId: page.groupId ?? null,
    sort: page.sort ?? 0,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
  });
}

export async function handleUpdatePage(request, env, slug, callerUsername, isAdmin) {
  const page = await env.STATS.get('page:' + slug, 'json');
  if (!page) return Response.json({ error: 'Page not found' }, { status: 404 });
  if (!isAdmin && page.owner !== callerUsername) return Response.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  if (body.title    != null) page.title    = body.title;
  if (body.content  != null) {
    if (typeof body.content !== 'string') return Response.json({ error: 'content must be a string' }, { status: 400 });
    page.content = body.content;
  }
  if (body.type     != null) {
    if (!['markdown', 'html'].includes(body.type)) {
      return Response.json({ error: 'type must be markdown or html' }, { status: 400 });
    }
    page.type = body.type;
  }
  if (body.isPublic != null) page.isPublic = !!body.isPublic;
  if (body.accessPassword !== undefined) {
    if (!body.accessPassword) {
      page.accessPassword = undefined;
    } else {
      const pwd = normalizeAccessPassword(body.accessPassword);
      if (!pwd) return Response.json({ error: 'accessPassword must be 1-6 letters or numbers' }, { status: 400 });
      page.accessPassword = pwd;
    }
  }
  // public pages never keep access password
  if (page.isPublic) page.accessPassword = undefined;
  // project/group reassignment（与 create 同规则，不能挂到别人的项目 / 不存在的分组）
  if (body.projectId !== undefined || body.groupId !== undefined) {
    const placement = await resolvePagePlacement(
      env, page.owner,
      body.projectId !== undefined ? (body.projectId ?? null) : (page.projectId ?? null),
      body.groupId   !== undefined ? (body.groupId   ?? null) : (page.groupId   ?? null),
    );
    if (placement.error) return Response.json({ error: placement.error }, { status: 400 });
    page.projectId = placement.projectId;
    page.groupId = placement.groupId;
  }
  if (body.sort      !== undefined) page.sort      = body.sort;
  page.updatedAt = Date.now();

  await env.STATS.put('page:' + slug, JSON.stringify(page));

  // update userpages index
  const owner = page.owner;
  const pageIdx = await env.STATS.get('userpages:' + owner, 'json') ?? [];
  const idx = pageIdx.findIndex(p => p.slug === slug);
  if (idx !== -1) {
    pageIdx[idx].title = page.title;
    pageIdx[idx].type = page.type;
    pageIdx[idx].isPublic = page.isPublic;
    pageIdx[idx].projectId = page.projectId;
    pageIdx[idx].groupId = page.groupId;
    pageIdx[idx].sort = page.sort;
    pageIdx[idx].updatedAt = page.updatedAt;
    pageIdx[idx].contentLength = page.content?.length ?? 0;
    pageIdx[idx].accessPassword = page.isPublic ? null : (page.accessPassword || null);
    await env.STATS.put('userpages:' + owner, JSON.stringify(pageIdx));
  }

  // 内容变了立刻失效边缘缓存并同步重写，否则编辑者刷新还是旧版。
  // 必须 await：游离的 Promise 在 Workers 里会随响应返回被冻结（线上 bug 根因）。
  await refreshPageStatic(env, slug, originFrom(request));

  return Response.json({
    slug, title: page.title, isPublic: page.isPublic,
    projectId: page.projectId, groupId: page.groupId, sort: page.sort,
    accessPassword: page.isPublic ? null : (page.accessPassword || null),
  });
}

export async function handleDeletePage(env, slug, callerUsername, isAdmin, request) {
  const page = await env.STATS.get('page:' + slug, 'json');
  if (!page) return Response.json({ error: 'Page not found' }, { status: 404 });
  if (!isAdmin && page.owner !== callerUsername) return Response.json({ error: 'Forbidden' }, { status: 403 });

  await env.STATS.delete('page:' + slug);

  // remove from userpages index
  const owner = page.owner;
  const pageIdx = await env.STATS.get('userpages:' + owner, 'json') ?? [];
  const newIdx = pageIdx.filter(p => p.slug !== slug);
  if (newIdx.length !== pageIdx.length) {
    await env.STATS.put('userpages:' + owner, JSON.stringify(newIdx));
  }

  // 内容变了立刻失效边缘缓存，否则编辑者刷新还是旧版。同样要 await。
  await purgePageCache(env, slug, originFrom(request));

  return Response.json({ deleted: slug });
}

export async function handleReorderPages(request, env, callerUsername, isAdmin) {
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { groupId, projectId, order } = body;
  if (!Array.isArray(order)) return Response.json({ error: 'order must be an array' }, { status: 400 });

  const inScope = (page) => {
    if (groupId) return page.groupId === groupId;
    // groupId null/empty: project root or uncategorized
    if (page.groupId != null && page.groupId !== '') return false;
    if (projectId) return page.projectId === projectId;
    return !page.projectId;
  };

  // slug → 真正写进 page 记录的 sort；索引只同步这些条目
  const touched = new Map(); // owner -> Map(slug -> sort)
  for (let i = 0; i < order.length; i++) {
    const page = await env.STATS.get('page:' + order[i], 'json');
    if (!page) continue;
    if (!isAdmin && page.owner !== callerUsername) continue;
    if (!inScope(page)) continue;
    page.sort = i;
    page.updatedAt = Date.now();
    await env.STATS.put('page:' + order[i], JSON.stringify(page));
    if (!touched.has(page.owner)) touched.set(page.owner, new Map());
    touched.get(page.owner).set(order[i], i);
  }

  // 只回写真正改过的页面，且写到它自己的 owner 索引：
  // 此前非管理员分支把 order 里每个 slug 都写成 0..n（越界页面/别人的页面索引被写脏），
  // 管理员分支则完全不写索引（属主的列表顺序永远不更新）。
  for (const [owner, bySlug] of touched) {
    const pageIdx = await env.STATS.get('userpages:' + owner, 'json');
    if (!Array.isArray(pageIdx)) continue;
    let changed = false;
    for (const entry of pageIdx) {
      if (!bySlug.has(entry.slug)) continue;
      entry.sort = bySlug.get(entry.slug);
      changed = true;
    }
    if (changed) await env.STATS.put('userpages:' + owner, JSON.stringify(pageIdx));
  }

  return Response.json({ ok: true });
}

export async function handleImportPage(request, env, owner) {
  let formData;
  try { formData = await request.formData(); } catch { return Response.json({ error: 'Invalid form data' }, { status: 400 }); }

  const file = formData.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: '请上传 Markdown/HTML 文件' }, { status: 400 });

  const text = await file.text();
  const { metadata, content } = parseFrontmatter(text);

  // explicit form fields override frontmatter
  const slug = (formData.get('slug')?.trim()) || metadata.slug || generateSlugFromFile(file.name);
  const title = (formData.get('title')?.trim()) || metadata.title || slug;
  const defaultType = /\.(html?|htm)$/i.test(file.name || '') ? 'html' : 'markdown';
  const type = formData.get('type') || metadata.type || defaultType;
  const isPublic = formData.has('isPublic') ? formData.get('isPublic') === 'true' : (metadata.isPublic !== false);
  const projectId = formData.get('projectId') || metadata.projectId || null;
  const groupId = formData.get('groupId') || metadata.groupId || null;

  const body = { slug, title, content, type, isPublic, projectId, groupId };

  // reuse create handler logic（保留 request.url，让刷新时能拿到站点 origin）
  return handleCreatePage({ json: async () => body, url: request?.url }, env, owner);
}

// ── Helpers ──────────────────────────────────────────────

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { metadata: {}, content: text };
  const yaml = match[1];
  const content = text.slice(match[0].length);
  const metadata = {};
  for (const line of yaml.split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();
    if (key === 'isPublic') metadata[key] = val === 'true';
    else if (key === 'projectId' || key === 'groupId') metadata[key] = val || null;
    else metadata[key] = val;
  }
  return { metadata, content };
}

function generateSlugFromFile(filename) {
  return filename
    .replace(/\.(md|markdown|html?|htm)$/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120) || 'imported-' + Date.now();
}

async function ensureUserPagesIndex(env, owner) {
  const key = 'userpages:' + owner;
  const existing = await env.STATS.get(key, 'json');
  if (existing) return existing;

  // one-time lazy build from page: prefix scan
  const pageKeys = await listAllKeys(env.STATS, 'page:');
  const pages = [];
  for (const k of pageKeys) {
    const p = await env.STATS.get(k.name, 'json');
    if (p && p.owner === owner) {
      pages.push({
        slug: k.name.slice(5), title: p.title, type: p.type,
        isPublic: p.isPublic, owner: p.owner,
        projectId: p.projectId ?? null, groupId: p.groupId ?? null,
        sort: p.sort ?? 0, contentLength: p.content?.length ?? 0,
        accessPassword: p.isPublic ? null : (p.accessPassword || null),
        createdAt: p.createdAt, updatedAt: p.updatedAt,
      });
    }
  }
  await env.STATS.put(key, JSON.stringify(pages));
  return pages;
}
