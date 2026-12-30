// 前端原型上传共享引擎 —— page.js（用户端）与 admin-page.js（管理端）共用。
//
// 导出源码字符串，由两个页面以 <script>${PROTO_ENGINE_JS}</script> 注入
// （与 fflate-inline.js 的 FFLATE_UMD 同一模式），注入后页面脚本作用域内
// 可直接调用 _protoChunkedUpload 等函数。
//
// 注意：字符串内不使用反引号与 ${（用 + 拼接），避免与页面外层模板字面量冲突。
//
// 引擎特性：双约束切批（文件数 ≤ 45 且单批 ≤ 24 MB）、批间并发（上限见引擎内
// CONCURRENCY）、单批 3 次指数退避重试（4xx 除 429 不重试）、增量上传（内容指纹 diff）。
// 认证与解压通过参数注入：authToken + fetchImpl（用户端传 fetch，
// 管理端传 adminFetch 以复用 401 处理），unzip（用户端传 Worker 解压，
// 管理端传同步解压）。
export const PROTO_ENGINE_JS = `
// ── 原型上传共享引擎（page.js / admin-page.js 共用） ─────────────────────────
// 双约束切批：文件数受服务端 subrequest 预算约束（45 R2 put + staging KV 读取
// + cfBump 两次 KV = 48 ≤ 免费版 50），字节数受请求体与内存约束（Cloudflare
// 免费站点套餐单请求体上限 100 MB；服务端批内按组物化，单 isolate 上限 128 MB）。
// 只按个数切会让「45 张 3MB 大图」凑成 135 MB 的一批，内存和请求体双双爆掉。
var PROTO_BATCH_MAX_FILES = 45;
var PROTO_BATCH_MAX_BYTES = 24 * 1024 * 1024;
function _fmtMB(b) {
  if (!b) return '0';
  return b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
}
function _protoPlanBatches(paths, files) {
  var batches = [];
  var cur = [], curBytes = 0;
  for (var i = 0; i < paths.length; i++) {
    var p = paths[i];
    var size = (files[p] && files[p].byteLength) || 0;
    if (cur.length && (cur.length >= PROTO_BATCH_MAX_FILES || curBytes + size > PROTO_BATCH_MAX_BYTES)) {
      batches.push(cur); cur = []; curBytes = 0;
    }
    cur.push(p); curBytes += size;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

function _protoDetectEntry(paths) {
  var rootHtml = paths.filter(function (p) { return !p.includes('/') && p.toLowerCase().endsWith('.html'); });
  var find = function (arr, name) { return arr.find(function (p) { return p.toLowerCase() === name; }); };
  if (find(rootHtml, 'start.html')) return 'start.html';
  if (find(rootHtml, 'index.html')) return 'index.html';
  if (rootHtml.length) return rootHtml[0];
  var deep = paths.filter(function (p) { var s = p.split('/'); return s.length === 2 && s[1].toLowerCase().endsWith('.html'); });
  return deep.find(function (p) { return p.toLowerCase().endsWith('start.html'); })
      || deep.find(function (p) { return p.toLowerCase().endsWith('index.html'); })
      || null;
}

// ZIP 内文件名可能是 Latin-1 误编码的 UTF-8，尝试修正
function _protoFixEnc(path) {
  if ([...path].every(function (c) { return c.charCodeAt(0) <= 255; })) {
    try {
      var b = new Uint8Array([...path].map(function (c) { return c.charCodeAt(0); }));
      var d = new TextDecoder('utf-8', { fatal: true }).decode(b);
      if (d !== path) return d;
    } catch (e) {}
  }
  return path;
}

function _protoStrip(files) {
  var paths = Object.keys(files); if (!paths.length) return files;
  var first = paths[0].split('/')[0];
  if (paths.every(function (p) { return p.startsWith(first + '/'); })) {
    var out = {}; for (var p in files) out[p.slice(first.length + 1)] = files[p]; return out;
  }
  return files;
}

// 与 Worker 侧 stripToEntryLevel 同一规则：反复剥掉「所有文件共有的顶层目录」，
// 直到某一层出现根级 .html（入口层）。
// 只剥一层是不够的：out/MyProto/index.html 剥一层后还剩 MyProto/index.html，
// _protoDetectEntry 就会把入口识别到子目录，根地址 302 过去落在子目录页面，
// 页面内的相对路径整体错位（用户看到「打开是空的 / 目录层级不对」）。
// 两边规则必须逐字一致，否则前端算出的 entryPoint 与落盘结构对不上。
// 注意：本字符串会被塞进模板字面量，注释里不要出现反引号与美元加大括号。
var _PROTO_MAX_STRIP = 4;
function _protoHasRootHtml(paths) {
  for (var i = 0; i < paths.length; i++) {
    if (paths[i].indexOf('/') === -1 && paths[i].toLowerCase().endsWith('.html')) return true;
  }
  return false;
}
// 丢掉目录条目（以 / 结尾，fflate 会给它们 0 字节）和空键。
// 这不是洁癖：zip -r 打的包首条就是 out/，剥一层后它还留在键里变成空串，
// 下一轮 Object.keys(...)[0] 拿到空串，公共前缀就算成 ''，剥目录直接停住。
// 线上真实症状：out/MyProto/index.html 只剥掉 out/，入口仍在子目录，
// finalize 被入口自洽校验拦下（400），或旧版本里静默变成空白原型。
function _protoCleanKeys(files) {
  var out = {};
  for (var p in files) {
    if (!p || p.charAt(p.length - 1) === '/') continue;
    out[p] = files[p];
  }
  return out;
}
function _protoStripToEntry(files) {
  var out = _protoCleanKeys(files);
  for (var level = 0; level < _PROTO_MAX_STRIP; level++) {
    var paths = Object.keys(out);
    if (!paths.length) break;
    if (_protoHasRootHtml(paths)) break;
    var first = paths[0].split('/')[0];
    if (!first) break;
    var all = true;
    for (var i = 0; i < paths.length; i++) {
      if (!paths[i].startsWith(first + '/')) { all = false; break; }
    }
    if (!all) break;
    var next = {};
    for (var p in out) next[p.slice(first.length + 1)] = out[p];
    out = _protoCleanKeys(next);
  }
  return out;
}

// 与 Worker 侧 hasDotDotSegment 同语义：判据是「某一段等于 ..」，
// 不能用 p.includes('..')（会把 a..b.css 这类合法文件名一起丢掉，
// 表现为上传成功但站点缺资源）。
function _protoHasDotDot(p) {
  var segs = String(p).split('/');
  for (var i = 0; i < segs.length; i++) if (segs[i] === '..') return true;
  return false;
}
// 与服务端 src/proto/hidden.js 同一判据：任一级以 . 开头即隐藏。
function _protoIsHidden(p) {
  var segs = String(p).split('/');
  for (var i = 0; i < segs.length; i++) {
    if (segs[i].charAt(0) === '.' && segs[i] !== '.' && segs[i] !== '..') return true;
  }
  return false;
}
// 返回去掉隐藏文件后的新对象；skipped 只数值得告诉用户的（系统杂项不算）。
function _protoDropHidden(files) {
  var out = {}, skipped = 0;
  for (var p in files) {
    if (!_protoIsHidden(p)) { out[p] = files[p]; continue; }
    var name = p.slice(p.lastIndexOf('/') + 1);
    var junk = p.charAt(p.length - 1) === '/' || p.indexOf('__MACOSX/') === 0
      || name === '.DS_Store' || name.indexOf('._') === 0;
    if (!junk) skipped++;
  }
  return { files: out, skipped: skipped };
}
function _protoFilter(files) {
  return Object.keys(files).filter(function (p) {
    if (!p || p.startsWith('/') || _protoHasDotDot(p) || p.endsWith('/')) return false;
    if (p.startsWith('__MACOSX/') || p.includes('/.DS_Store') || p === '.DS_Store') return false;
    return true;
  });
}

// ── 文本资源 gzip（上行压缩） ───────────────────────────────────────────────
// 为什么要压：跨境上行是原型上传的主要成本之一，能少传字节就少传。
// Axure 导出的 js/css/html 压缩比很高（75%/94%/92%），PNG 等已压缩格式完全跳过。
// 注意：gzip 是纯 CPU 计算，在浏览器主线程单线程执行，并行压缩不会更快，所以这里
// 保持逐文件串行（配合下方的进度回调，避免界面卡在 15% 无反馈）。
//
// 「省字节」和「加并发」是两件独立的事，别混淆：
//   · 省字节靠 gzip（本段）。
//   · 加并发靠批间并发（见下方 CONCURRENCY）。实测线上：同样一份 332 文件 / 7.9MB
//     的原型，批间并发 3 路时上传 20.1s，提到 8 路（=批数满并行）降到 10.7s ——
//     HTTP/2 多路复用下批间并发确实有效，直到批数打满。早期「同域一条 TCP、加并发
//     不会变快」的结论对批间并发不成立，已于 2026-11-16 用真实链路实测修正。
var PROTO_TEXT_EXT = { html: 1, htm: 1, js: 1, mjs: 1, css: 1, json: 1, xml: 1, svg: 1, txt: 1, md: 1, map: 1 };
var PROTO_GZ_MIN_BYTES = 1024;  // 太小反而压大，且有 20 字节 gzip 头开销

function _protoExt(p) {
  var i = p.lastIndexOf('.');
  return i < 0 ? '' : p.slice(i + 1).toLowerCase();
}
function _protoCanGz(p, bytes) {
  return typeof CompressionStream !== 'undefined'
      && !!bytes && bytes.byteLength >= PROTO_GZ_MIN_BYTES
      && PROTO_TEXT_EXT[_protoExt(p)] === 1;
}
// 内容指纹：FNV-1a 32-bit（含长度前缀防碰撞），返回 hex 字符串。
// 仅用于「内容是否变化」的快速判断，非加密用途。
function _fnv1a(bytes) {
  var h = 0x811c9dc5;
  for (var i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return (bytes.length >>> 0).toString(16) + '-' + h.toString(16);
}

async function _protoGzip(bytes) {
  var stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
// 单个文件的上行形态：{ blob, enc }，enc 非空时服务端原样存并以 Content-Encoding 回放。
// 压缩后反而变大（极小文件、已压缩内容）就退回原始字节。
async function _protoMakePart(path, bytes) {
  if (bytes && _protoCanGz(path, bytes)) {
    try {
      var gz = await _protoGzip(bytes);
      if (gz.byteLength + 32 < bytes.byteLength) return { blob: new Blob([gz]), enc: 'gzip' };
    } catch (e) {}
  }
  return { blob: new Blob([bytes || new Uint8Array(0)]), enc: '' };
}

// 共享分片上传引擎。
// 参数：
//   zipFile / filesMap  二选一：ZIP 文件对象，或 {相对路径: Uint8Array}
//   unzip(bytes, zipFile) -> Promise<files>   解压实现（两端各自注入）
//   authToken / fetchImpl                     认证与请求实现（两端各自注入）
//   setStatus(msg, pct)                       进度回调
//   initUrl / filesUrl / finalizeUrl          三段接口地址（两端不同）
async function _protoChunkedUpload(opts) {
  var zipFile = opts.zipFile, filesMap = opts.filesMap, unzip = opts.unzip;
  var title = opts.title, password = opts.password, existingProtoId = opts.existingProtoId;
  var authToken = opts.authToken;
  var doFetch = opts.fetchImpl || fetch;
  var setStatus = opts.setStatus || function () {};
  var initUrl = opts.initUrl, filesUrl = opts.filesUrl, finalizeUrl = opts.finalizeUrl;
  // 批间并发：多个独立 Worker 调用并行，各自独立子请求预算。
  // 实测线上（2026-11-16，332 文件 / 7.9MB）：3 路 20.1s → 6 路 12.8s → 8 路 10.7s。
  // 取 8 已接近「批数满并行」的上限，再高也不会更快（没有更多批次可并行）。
  var CONCURRENCY = 8;

  var files, skippedHidden = 0;
  if (filesMap) {
    var kept = _protoDropHidden(filesMap);
    files = kept.files; skippedHidden = kept.skipped;
    setStatus('分析文件结构… ' + Object.keys(files).length + ' 个文件', 8);
  } else {
    setStatus('正在解压 ZIP…', 3);
    var bytes = new Uint8Array(await zipFile.arrayBuffer());
    try {
      var raw = await unzip(bytes, zipFile);
      var fixed = {}; for (var p in raw) fixed[_protoFixEnc(p)] = raw[p];
      var visible = _protoDropHidden(fixed);
      skippedHidden = visible.skipped;
      files = _protoStripToEntry(visible.files);
    } catch (e) { throw new Error('解压失败：' + (e && e.message || e)); }
    setStatus('分析文件结构… 发现 ' + Object.keys(files).length + ' 个文件', 8);
  }

  var safePaths = _protoFilter(files);
  if (!safePaths.length) throw new Error('ZIP 中未找到有效文件');
  var entryPoint = _protoDetectEntry(safePaths);
  if (!entryPoint) throw new Error('未找到入口文件：ZIP 根目录需要有 index.html 或 start.html（嵌套过深或没有入口页的包无法托管）');
  var totalSize = safePaths.reduce(function (s, p) { return s + ((files[p] && files[p].byteLength) || 0); }, 0);

  // 计算本次所有文件的内容指纹（用于增量 diff 与写回 manifest）
  var newManifest = {};
  for (var pi = 0; pi < safePaths.length; pi++) newManifest[safePaths[pi]] = _fnv1a(files[safePaths[pi]] || new Uint8Array(0));

  // Step 1: init（更新模式下后端回传上一版本 manifest）
  setStatus('初始化上传会话…', 12);
  var initRes = await doFetch(initUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
    body: JSON.stringify({ title: title, password: password, entryPoint: entryPoint, totalSize: totalSize, protoId: existingProtoId || undefined }),
  });
  var initData = await initRes.json().catch(function () { return {}; });
  if (!initRes.ok) throw new Error(initData.error || '初始化失败');
  var protoId = initData.protoId, prevManifest = initData.manifest;

  // 增量上传：仅上传新增 / 内容变更的文件。无历史 manifest 时退化为全量上传。
  var uploadPaths = prevManifest
    ? safePaths.filter(function (p) { return prevManifest[p] !== newManifest[p]; })
    : safePaths;
  var skipped = safePaths.length - uploadPaths.length;

  // Step 2: upload in batches —— 双约束切批 + 并发池 + 单批重试
  var batches = _protoPlanBatches(uploadPaths, files);
  var totalBatches = batches.length;
  if (skipped > 0) setStatus('增量上传：' + uploadPaths.length + ' 个变更，跳过 ' + skipped + ' 个未变文件', 15);

  // 上行预压缩：先把每批要发的字节压好，顺便算出真实上行总量（进度按字节走，
  // 不再按批数跳——12 批时按批数走会长时间"卡在同一格"）。
  // 535 个文件在浏览器里串行压缩要几秒，必须报进度，否则界面像卡死在 15%。
  var parts = {}, wireBytes = 0, rawBytes = 0;
  var gzTotal = uploadPaths.length;
  for (var ui = 0; ui < uploadPaths.length; ui++) {
    var up = uploadPaths[ui], ub = files[up] || new Uint8Array(0);
    var part = await _protoMakePart(up, ub);
    parts[up] = part;
    wireBytes += part.blob.size; rawBytes += ub.byteLength;
    if (gzTotal > 60 && (ui + 1) % 20 === 0) {
      setStatus('正在压缩文本资源… ' + (ui + 1) + '/' + gzTotal, 15);
    }
  }
  var savedPct = rawBytes ? Math.round(100 - (wireBytes / rawBytes) * 100) : 0;
  if (savedPct > 0) {
    setStatus('文本资源已压缩 ' + _fmtMB(rawBytes) + ' → ' + _fmtMB(wireBytes) + '（省 ' + savedPct + '%）', 18);
  }

  // 单批上传：最多重试 3 次（指数退避）；4xx（除 429）不重试
  async function uploadBatch(b) {
    var batchPaths = batches[b];
    var fd = new FormData();
    fd.append('protoId', protoId);
    batchPaths.forEach(function (p) {
      var part = parts[p] || { blob: new Blob([files[p] || new Uint8Array(0)]), enc: '' };
      fd.append('paths[]', p);
      fd.append('enc[]', part.enc);
      fd.append('files[]', part.blob, p);
    });
    var lastErr = null;
    for (var attempt = 0; attempt < 3; attempt++) {
      // 可重试性必须在 try 外面判定：原来的写法是「throw 一个不可重试错误」，
      // 但 throw 落在同一个 try 的 catch 里，被吞掉后照样睡 400/800ms 再重发，
      // 于是 400/403/410（如 staging 已过期）也会发满 3 次 —— 与注释承诺相反。
      var retriable = true;
      try {
        var bRes = await doFetch(filesUrl, { method: 'POST', headers: { 'Authorization': 'Bearer ' + authToken }, body: fd });
        if (bRes.ok) return;
        var d = await bRes.json().catch(function () { return {}; });
        lastErr = new Error(d.error || ('批次 ' + (b + 1) + ' 上传失败'));
        if (bRes.status >= 400 && bRes.status < 500 && bRes.status !== 429) retriable = false;
      } catch (e) { lastErr = e; }
      if (!retriable) break;
      if (attempt < 2) await new Promise(function (r) { setTimeout(r, 400 * (attempt + 1)); });
    }
    throw lastErr || new Error('批次 ' + (b + 1) + ' 上传失败');
  }

  // 并发池：CONCURRENCY 个 worker 从队列取批次；任一批彻底失败则中止
  var queue = [];
  for (var qi = 0; qi < totalBatches; qi++) queue.push(qi);
  var done = 0, abortErr = null, sentBytes = 0;
  async function poolWorker() {
    while (queue.length && !abortErr) {
      var b = queue.shift();
      try { await uploadBatch(b); }
      catch (e) { abortErr = e; return; }
      done++;
      var batchBytes = batches[b].reduce(function (s, p) { return s + (parts[p] ? parts[p].blob.size : 0); }, 0);
      sentBytes += batchBytes;
      var pct = Math.round(18 + (wireBytes ? sentBytes / wireBytes : done / totalBatches) * 72);
      setStatus('已上传 ' + _fmtMB(sentBytes) + ' / ' + _fmtMB(wireBytes) + '（' + done + '/' + totalBatches + ' 批）', Math.min(pct, 90));
    }
  }
  if (totalBatches > 0) {
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, totalBatches) }, function () { return poolWorker(); }));
    if (abortErr) throw abortErr;
  }

  // Step 3: finalize（filePaths 记录完整清单，manifest 写回供下次 diff）
  setStatus('正在写入元数据…', 93);
  var fRes = await doFetch(finalizeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
    body: JSON.stringify({ protoId: protoId, filePaths: safePaths, manifest: newManifest }),
  });
  var fData = await fRes.json().catch(function () { return {}; });
  if (!fRes.ok) throw new Error(fData.error || '最终化失败');
  setStatus(skipped > 0
    ? '完成！增量上传 ' + uploadPaths.length + ' 个文件（节省 ' + skipped + ' 个）'
    : '上传完成！', 100);
  return Object.assign({}, fData, { protoId: protoId, safePaths: safePaths, totalSize: totalSize, skippedHidden: skippedHidden });
}
`;
