import { verifyUserToken, checkAndIncrementQuota } from './user-auth.js';
import { mergeUserImgEntry, putImageRecords } from './imglist.js';
import { verifyAdminToken as checkAdmin } from './admin/auth.js';
import { getUploadConfig } from './admin/config-handler.js';
import { cfBump, cfMonth } from './admin/cfCounters.js';
import { bumpGlobalStats } from './admin/gstats.js';
import { bumpDaily } from './admin/dailyStats.js';

// ── 原始文件名 ───────────────────────────────────────────────────────────────
//
// key 仍然由时间戳 + 随机串生成（不派生自文件名），因此原名只作「展示 / 匹配」
// 用途：存入 imgmeta value、userimgs 条目、R2 自定义元数据，并在响应与列表里
// 返回。这样既不破坏已分享出去的直链，也不需要处理 URL 编码、同名覆盖与路径
// 穿越问题。
//
// 来源：multipart 取 file.name；raw-body（CLI / Typora）取 X-File-Name 请求头
// —— 该头由客户端 URL 编码后发送（HTTP 头只能承载 latin-1，中文名必须编码）。

export const MAX_NAME_LEN = 255;

const UTF8 = new TextEncoder();

function safeDecode(value) {
  if (!value) return '';
  const s = String(value);
  try { return decodeURIComponent(s); } catch { return s; }
}

// 按 UTF-8 字节截断：逐个字符累加字节数，放不下的整字丢弃，
// 保证结果里不会出现半个多字节字符（U+FFFD）。
function truncateByBytes(s, max) {
  const bytes = UTF8.encode(s);
  if (bytes.length <= max) return s;
  let out = '';
  let used = 0;
  for (const ch of s) {
    const len = UTF8.encode(ch).byteLength;
    if (used + len > max) break;
    out += ch;
    used += len;
  }
  return out;
}

export function sanitizeOriginalName(raw) {
  if (!raw) return '';
  const s = truncateByBytes(
    String(raw)
      .replace(/[\u0000-\u001f\u007f]/g, '')  // 控制符（含 tab / 换行 / DEL）
      // 剔除 HTML/属性上下文里有特殊含义的字符：原名会被渲染进 title=""、
      // data-*="" 等属性，也会出现在 Content-Disposition 头里。
      // 前端虽有 esc()，但它只转义 &<>，不含引号 —— 文件名里的 " 足以突破
      // 属性边界（如 a" onload="alert(1).jpg）。在源头拦掉最省事也最彻底。
      //
      // 注意不含反斜杠：\ 在文件名里是路径分隔符（Windows 风格），
      // baseName() 依赖它取最后一个路径分量。删掉会让 a"b\c.png 丢掉 c.png 这一段。
      .replace(/["'`<>&]/g, '')
      .replace(/\s+/g, ' ')                   // 连续空白折成一个空格
      .trim(),
    MAX_NAME_LEN,
  );
  // 不以点或空白开头（隐藏文件语义），末尾不留点或空白
  return s.replace(/^[\s.]+/, '').replace(/[\s.]+$/, '');
}

// 取最后一个路径分量（同时兼容 / 与 \ 分隔），供界面展示与下载名使用。
export function baseName(name) {
  if (!name) return '';
  const parts = String(name).split(/[\\/]/);
  return parts[parts.length - 1] || '';
}

export async function handleUpload(request, env, ctx) {
  const actor = await resolveActor(request, env);
  if (!actor) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  if (!actor.isAdmin && !actor.permissions.canUpload) {
    return Response.json({ error: 'Upload permission denied' }, { status: 403 });
  }

  const config = await getUploadConfig(env);
  const allowedTypes = config.allowedTypes.split(',').map(t => t.trim());
  const maxSize = config.maxFileSize;

  const contentType = request.headers.get('Content-Type') ?? '';
  let file;
  let originalName = '';
  // 「设为公开」在上传时一次写入（前端传 makePublic=1 / X-Make-Public: 1）。
  // 此前是上传成功后再 PATCH 一次可见性：两个写者改同一张图的清单条目，
  // 上传的合并写落晚时把公开标记盖回 false（表现为「勾选公开无效」）。
  let makePublic = /^(1|true)$/i.test(request.headers.get('X-Make-Public') ?? '');
  // 流式直传：raw-body 请求（CLI --data-binary / Typora 脚本）不再把整个文件
  // arrayBuffer() 读进内存。Workers 单 isolate 内存上限 128 MB，10 MB 级文件
  // × 少量并发请求就可能顶到内存墙；request.body 直接交给 R2 put 零拷贝。
  // R2 put 传 ReadableStream 需要已知长度，Content-Length 缺失时退回缓冲。
  const contentLength = parseInt(request.headers.get('Content-Length') ?? '0', 10);
  const rawBody = !contentType.includes('multipart/form-data')
    && Number.isFinite(contentLength) && contentLength > 0
    && request.body != null;

  if (rawBody) {
    const mime = contentType.split(';')[0].trim();
    // 流式路径没有 file.name，原名只能靠 X-File-Name 请求头带入
    originalName = sanitizeOriginalName(safeDecode(request.headers.get('X-File-Name')));
    file = { type: mime, size: contentLength, stream: () => request.body, name: 'upload.' + (mime.split('/')[1] ?? 'bin') };
  } else if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    file = formData.get('file');
    if (!file) return Response.json({ error: 'Missing file field' }, { status: 400 });
    const mp = formData.get('makePublic');
    if (mp === '1' || mp === 'true') makePublic = true;
    // X-File-Name 优先（Vditor 等编辑器会改写上传文件名），否则用 File.name
    originalName = sanitizeOriginalName(
      safeDecode(request.headers.get('X-File-Name')) || (typeof file.name === 'string' ? file.name : ''),
    );
  } else {
    const buffer = await request.arrayBuffer();
    const mime = contentType.split(';')[0].trim();
    originalName = sanitizeOriginalName(safeDecode(request.headers.get('X-File-Name')));
    file = { type: mime, size: buffer.byteLength, stream: () => buffer, name: 'upload.' + (mime.split('/')[1] ?? 'bin') };
  }

  if (!allowedTypes.includes(file.type)) {
    return Response.json({ error: `File type not allowed: ${file.type}` }, { status: 415 });
  }
  const size = file.size;
  if (size > maxSize) {
    return Response.json({ error: `File too large (max ${(maxSize/1048576).toFixed(0)}MB)` }, { status: 413 });
  }

  // 配额在「确定这次能落盘」之后才扣：415（类型不允许）、413（超出大小）这类必然
  // 失败的请求不该消耗额度。此前扣减排在解析与校验之前，被拒一次就永久吃掉一个额度
  // —— dailyUploadLimit=1 的账号先传个 txt 被 415，再传正确的图片仍然 429。
  if (!actor.isAdmin) {
    const quota = await checkAndIncrementQuota(env, actor.username, actor.permissions);
    if (!quota.allowed) return Response.json({ error: quota.reason }, { status: 429 });
  }

  const ext = file.type.split('/')[1].replace('jpeg','jpg').replace('svg+xml','svg');
  const key = await newImageKey(env, ext);
  const body = typeof file.stream === 'function' ? file.stream() : await file.arrayBuffer();

  await env.BUCKET.put(key, body, {
    httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000' },
    // 原名也落 R2 对象元数据：直接 wrangler / 控制台看 bucket 时也能对上文件
    customMetadata: { uploadedBy: actor.username, ...(originalName ? { name: originalName } : {}) },
  });

  // 流式路径下 Content-Length 只是声明值，以 R2 落盘结果为准。
  // 用 ?? 而不是 ||：旧写法在「R2 返回 0」时回落到声明值，会把一张 0 字节
  // 的对象在索引里记成几十 KB，列表能看到、点开是空图。
  const head = rawBody ? await env.BUCKET.head(key) : null;
  const storedSize = head && Number.isFinite(head.size) ? head.size : size;

  // R2 Class A 操作追踪（best-effort，不阻塞响应）
  ctx?.waitUntil(cfBump(env.STATS, 'cf:r2a:' + cfMonth(), 1, true));
  // 全局计数缓存增量（best-effort，不阻塞响应）
  ctx?.waitUntil(bumpGlobalStats(env, 1, storedSize));
  // 按天计数：后台趋势图的真实数据源
  ctx?.waitUntil(bumpDaily(env.STATS, 'upload'));

  // Track in KV: imgmeta + userimg 单图索引 + userimgs 清单
  await trackImage(env, actor.username, key, storedSize, makePublic, originalName);

  const origin = new URL(request.url).origin;
  return Response.json({
    url: `${origin}/${key}`,
    key,
    name: originalName,        // 原始文件名（含目录前缀，供匹配）
    basename: baseName(originalName),  // 展示用
    size: storedSize,
    type: file.type,
    uploadedBy: actor.username,
  }, { status: 201 });
}

export async function trackImage(env, username, key, size, isPublic, name, uploadedAt = Date.now()) {
  // 原名为可选：老图片 / 未声明名的客户端上传时不写入，读侧用 key 兜底
  const withName = n => (n ? { name: n, basename: baseName(n) } : {});
  const value = { uploadedAt, size, ...withName(name) };
  // 单图索引 + imgmeta：两个不同的键各写一次，不存在读改写，永不互相覆盖。
  // 单图索引是「该用户拥有这张图」的权威来源（/list 靠它自愈清单）。
  await putImageRecords(env, key, value, { isPublic, owner: username });
  // userimgs 清单：读优化缓存（一次 get 拿全表）。合并 + 读后校验 + 重试；
  // 返回 false 时数据并未丢失，下次 /list 的 repairUserManifest 会补进来。
  //
  // 只写「最小种子」：name / basename / tags 的唯一来源是上面的单图记录。
  // 清单是单个 KV 值（硬上限 25 MB），把名字等一并复制进去会让它在约一万张图
  // 处写不进去 —— 之后每张新图都 201 却不进图库，表现为「图片缺失」。详见
  // imglist.js 顶部「条目形态」一节。
  await mergeUserImgEntry(env, username, key, { size, uploadedAt, isPublic }, { ensure: true });
}

async function resolveActor(request, env) {
  if (await checkAdmin(request, env)) return { isAdmin: true, username: env.ADMIN_USERNAME ?? 'admin', permissions: null };
  const user = await verifyUserToken(request, env);
  if (user) return { isAdmin: false, ...user };
  return null;
}

function randomId(bytes = 6) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ── 图片 key ────────────────────────────────────────────────────────────────
//
// `{ms}-{hex}.{ext}` 的形态（时间戳 + 随机串 + 扩展名）被 CLI 与已分享的直链
// 依赖，保持不变；随机段从 48 位扩到 64 位，并加了存在性探测，解决
// 「批量上传后出现重复图 / 缺图」：
//
// 1. 随机段 48 位 → 64 位（8 字节）。48 位随机在 20 张同毫秒并发时碰撞概率
//    就已不可忽略（生日悖论），多标签页 + 多用户一起传时更高。碰撞的两张图
//    共用同一个 key，后写者覆盖前一张的对象与索引 —— 表现为「两张图同一个
//    URL（重复）」或「前一张变空/变成另一张（缺失）」。
//
// 2. 生成后探测 `imgmeta:` 是否已存在，撞了就换一个（最多 5 次）。这样唯一性
//    不再依赖概率，而是由「探测 + 重抽」保证；探测是一次本地 KV/D1 点查，
//    开销可忽略，正常路径每次都只查 1 下。
//
// 注意不能反过来「先 R2 put 再查重后改名」：改名要重传整个文件，且中途失败
// 会留下孤儿对象。这里先定 key 再落盘，顺序最简单也最安全。
export async function newImageKey(env, ext) {
  const now = Date.now();
  for (let attempt = 0; attempt < 5; attempt++) {
    const key = `${now}-${randomId(8)}.${ext}`;
    let taken = false;
    try {
      taken = (await env.STATS.get('imgmeta:' + key)) != null;
    } catch {
      // 探测失败（存储层抖动）不阻断上传：唯一性由 64 位随机兜底
      return key;
    }
    if (!taken) return key;
  }
  // 5 次都撞（几乎只可能是 RNG 被强灌固定值）：退化成「时间戳 + 32 位随机 + 序号」
  return `${Date.now()}-${randomId(16)}-${Math.floor(Math.random() * 1e6)}.${ext}`;
}
