// 原型通道审计回归（独立审查发现的问题，逐条锁定）：
//   1. 入口快路径把「仍是百分号编码的 filePath」再 encodePath → 二次编码，
//      中文 / 含空格文件名第二次进入原型就 404（慢路径没有这个问题）
//   2. 畸形 Cookie（`%`、`%zz`）让 decodeURIComponent 抛 URIError → 整个请求 500
//   3. HTML 标题注入用 String.replace 的字符串替换：标题含 `$'` / `$&` 时
//      被当成替换模式展开（`$'` 会把匹配点之后的整份文档塞进 <title>）；
//      无 <title> 分支还多插一个 </head>，提前闭合 head
//   4. ZIP 单包通道解包无上限：50MB 的 zip 可以声明几十 GB 展开体积，
//      fflate 一次性分配 → isolate 128MB 打爆（Worker 1102）
//   5. `..` 过滤写成 `includes('..')`：文件名里只要出现连续两点
//      （如 `a..b.css`）就被静默丢弃 —— R2 键是字面量，只该拒绝真正的 `..` 段
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { zipSync } from 'fflate';
import { serveProto } from '../../src/proto/serve.js';
import { handleProtoUpload, handleProtoUploadInit, handleProtoFinalize } from '../../src/proto/upload.js';
import { createEnv } from '../helpers/mock-env.js';
import { PROTO_ENGINE_JS } from '../../src/proto-upload-engine.js';

function fakeCaches() {
  const store = new Map();
  return {
    default: {
      async match(req) { const r = store.get(req.url); return r ? r.clone() : undefined; },
      async put(req, res) { store.set(req.url, res.clone()); },
      async delete(req) { store.delete(req.url); },
    },
    _store: store,
  };
}

let originalCaches;
beforeEach(() => { originalCaches = globalThis.caches; globalThis.caches = fakeCaches(); });
afterEach(() => {
  if (originalCaches === undefined) delete globalThis.caches;
  else globalThis.caches = originalCaches;
});

/** waitUntil 收集起来顺序 await，保证策略缓存真的写进去了再断言 */
function makeCtx() {
  const pending = [];
  return { waitUntil(p) { pending.push(p); }, async flush() { await Promise.all(pending); } };
}

const ENC = new TextEncoder();

async function seed(env, {
  protoId = 'p1', title = '原型', entryPoint = 'index.html', version = 1,
  files = { 'index.html': '<html><head><title>T</title></head><body>ok</body></html>' },
  meta: extraMeta = {},
} = {}) {
  const meta = {
    protoId, title, owner: 'alice', entryPoint,
    fileCount: Object.keys(files).length, totalSize: 100, version,
    versions: [{ v: version, at: Date.UTC(2026, 0, 1), files: Object.keys(files).length, size: 100 }],
    isPrivate: false,
    ...extraMeta,
  };
  await env.STATS.put(`proto:${protoId}`, JSON.stringify(meta));
  for (const [p, body] of Object.entries(files)) {
    await env.BUCKET.put(`proto/${protoId}/${p}`, ENC.encode(body).buffer,
      { httpMetadata: { contentType: p.endsWith('.html') ? 'text/html' : 'text/plain' } });
  }
  return meta;
}

const entryReq = (p, extra = {}, protoId = 'p1') =>
  new Request(`http://localhost/proto/${protoId}/${p}`, { method: 'GET', ...extra });

describe('原型审计：入口快路径的路径编码', () => {
  test('中文文件名：快路径与慢路径必须 302 到同一个版本化 URL', async () => {
    const env = createEnv();
    await seed(env, {
      files: { 'index.html': '<html><body>home</body></html>', '资源/首页.html': '<html><body>中文页</body></html>' },
    });
    const encoded = '/%E8%B5%84%E6%BA%90/%E9%A6%96%E9%A1%B5.html';
    const slow = makeCtx();
    const r1 = await serveProto(env, 'p1', encoded.slice(1), entryReq(encoded.slice(1)), slow);
    await slow.flush();
    expect(r1.status).toBe(302);
    const loc1 = r1.headers.get('Location');
    expect(loc1).toBe('/proto/p1/_s0-1/%E8%B5%84%E6%BA%90/%E9%A6%96%E9%A1%B5.html');

    // 第二次：策略缓存已写，走 P0-3 快路径，必须给出同一个 Location
    const fast = makeCtx();
    const r2 = await serveProto(env, 'p1', encoded.slice(1), entryReq(encoded.slice(1)), fast);
    await fast.flush();
    expect(r2.status).toBe(302);
    expect(r2.headers.get('Location')).toBe(loc1);

    // 跟着 Location 走一次，必须真的能读到（修复前是 404）
    const loc2 = r2.headers.get('Location');
    const filePath = loc2.slice('/proto/p1/'.length);
    const res = await serveProto(env, 'p1', filePath, entryReq(filePath), makeCtx());
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('中文页');
  });

  test('文件名含空格：快路径同样不能二次编码', async () => {
    const env = createEnv();
    await seed(env, { files: { 'index.html': '<html><body>home</body></html>', 'my page.html': '<html><body>spaced</body></html>' } });
    const slow = makeCtx();
    const r1 = await serveProto(env, 'p1', 'my%20page.html', entryReq('my%20page.html'), slow);
    await slow.flush();
    const loc1 = r1.headers.get('Location');
    expect(loc1).toBe('/proto/p1/_s0-1/my%20page.html');

    const fast = makeCtx();
    const r2 = await serveProto(env, 'p1', 'my%20page.html', entryReq('my%20page.html'), fast);
    await fast.flush();
    expect(r2.headers.get('Location')).toBe(loc1);
  });
});

describe('原型审计：畸形 Cookie', () => {
  test('Cookie 里的畸形百分号编码不能把请求变成 500，受保护页面应回密码页', async () => {
    const env = createEnv();
    await seed(env, { meta: { accessPassword: '123456', passwordExpiry: Date.now() + 86400000 } });
    for (const bad of ['%', '%zz', '%E4%B8']) {
      const res = await serveProto(env, 'p1', 'index.html', entryReq('index.html', {
        headers: { Cookie: `onimg_proto_p1=${bad}` },
      }), makeCtx());
      expect(res.status).toBe(403);
      expect(await res.text()).toContain('请输入访问密码');
    }
  });

  test('畸形 Cookie 出现在无关条目里也不影响正常访问', async () => {
    const env = createEnv();
    await seed(env);
    const res = await serveProto(env, 'p1', '_s0-1/index.html', entryReq('_s0-1/index.html', {
      headers: { Cookie: 'other=%zz; onimg_proto_p1=123456' },
    }), makeCtx());
    expect(res.status).toBe(200);
  });
});

describe('原型审计：标题注入的替换语义', () => {
  test("标题含 $' 时不能被当成替换模式，且 head 里只能有一个 </head>", async () => {
    const env = createEnv();
    await seed(env, {
      title: "A$'B",
      files: { 'index.html': '<html><head><meta charset="utf-8"></head><body>x</body></html>' },
    });
    const res = await serveProto(env, 'p1', '_s0-1/index.html', entryReq('_s0-1/index.html'), makeCtx());
    const html = await res.text();
    expect(html).toContain("<title>A$'B</title>");
    expect(html.split('</head>').length - 1).toBe(1);
    expect(html.split('<body>').length - 1).toBe(1);
  });

  test('标题含 $& 时已有 <title> 也不能被展开成原匹配串', async () => {
    const env = createEnv();
    await seed(env, {
      title: 'X$&Y',
      files: { 'index.html': '<html><head><title>Untitled Document</title></head><body>x</body></html>' },
    });
    const html = await (await serveProto(env, 'p1', '_s0-1/index.html', entryReq('_s0-1/index.html'), makeCtx())).text();
    // `&` 被 esc 成 `&amp;` 是正确的 HTML 转义；关键是 `$&` 不能再被当成替换模式
    // 展开成 `<title>X<title>Untitled Document</title>amp;Y</title>`。
    expect(html).toContain('<title>X$&amp;Y</title>');
    expect(html).not.toContain('Untitled Document');
  });

  test('<head> 带属性时也能注入标题', async () => {
    const env = createEnv();
    await seed(env, {
      title: '带属性',
      files: { 'index.html': '<html><head profile="x"><meta charset="utf-8"></head><body>x</body></html>' },
    });
    const html = await (await serveProto(env, 'p1', '_s0-1/index.html', entryReq('_s0-1/index.html'), makeCtx())).text();
    expect(html).toContain('<head profile="x"><title>带属性</title>');
  });
});

function zipUploadRequest(files, fields = {}) {
  const bytes = zipSync(Object.fromEntries(
    Object.entries(files).map(([p, s]) => [p, typeof s === 'string' ? ENC.encode(s) : s]),
  ));
  const fd = new FormData();
  fd.append('file', new File([bytes], 'site.zip', { type: 'application/zip' }));
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return new Request('http://localhost/upload/proto', { method: 'POST', body: fd });
}

describe('原型审计：ZIP 解包边界', () => {
  test('解压后总量超过上限时 413，而不是把 isolate 打爆', async () => {
    const env = createEnv({ PROTO_MAX_UNZIPPED: '1024' });
    // 4KB 文本，压后几十字节：压缩包很小，展开体积超限
    const res = await handleProtoUpload(
      zipUploadRequest({ 'index.html': '<html><body>x</body></html>', 'big.txt': 'a'.repeat(4096) }),
      env, 'alice',
    );
    expect(res.status).toBe(413);
    const body = await res.json();
    expect(body.error).toMatch(/解包/);
    // 拒绝时不能留下痕迹：R2 与元数据都不能有残留
    expect(env.BUCKET._store.size).toBe(0);
    expect([...env.STATS._store.keys()].filter(k => k.startsWith('proto:'))).toEqual([]);
  });

  test('条目数超过上限时 413', async () => {
    const env = createEnv({ PROTO_MAX_ENTRIES: '3' });
    const files = { 'index.html': '<html><body>x</body></html>' };
    for (let i = 0; i < 6; i++) files[`p${i}.txt`] = 'x';
    const res = await handleProtoUpload(zipUploadRequest(files), env, 'alice');
    expect(res.status).toBe(413);
    expect(env.BUCKET._store.size).toBe(0);
  });

  test('正常小包不受上限影响（防止误杀）', async () => {
    const env = createEnv({
      PROTO_MAX_UNZIPPED: String(1024 * 1024),
      PROTO_MAX_ENTRIES: '100',
    });
    const res = await handleProtoUpload(
      zipUploadRequest({ 'index.html': '<html><body>x</body></html>', 'a.css': 'body{}' }), env, 'alice',
    );
    expect(res.status).toBe(201);
    expect((await res.json()).fileCount).toBe(2);
  });
});

describe('原型审计：含连续两点的合法文件名', () => {
  test('a..b.css 不能被静默丢弃（ZIP 通道）', async () => {
    const env = createEnv();
    const res = await handleProtoUpload(
      zipUploadRequest({ 'index.html': '<html><body>x</body></html>', 'a..b.css': 'body{}' }), env, 'alice',
    );
    expect(res.status).toBe(201);
    const { protoId, fileCount } = await res.json();
    expect(fileCount).toBe(2);
    expect(env.BUCKET._store.has(`proto/${protoId}/a..b.css`)).toBe(true);
    const vfiles = await env.STATS.get(`proto:vfiles:${protoId}:v1`, 'json');
    expect(vfiles).toContain('a..b.css');
  });

  test('a..b.css 能通过版本化 URL 直连（serve 侧不能 404）', async () => {
    const env = createEnv();
    await seed(env, {
      files: { 'index.html': '<html><body>x</body></html>', 'a..b.css': 'body{color:red}' },
    });
    const res = await serveProto(env, 'p1', '_s0-1/a..b.css', entryReq('_s0-1/a..b.css'), makeCtx());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('body{color:red}');
  });

  test('真正的 .. 段仍必须被拒绝（穿越防护不许被放松）', async () => {
    const env = createEnv();
    await seed(env, {
      files: { 'index.html': '<html><body>x</body></html>' },
    });
    await env.BUCKET.put('proto/victim/secret.html', ENC.encode('secret').buffer, { httpMetadata: { contentType: 'text/html' } });
    for (const p of ['_s0-1/../victim/secret.html', '_s0-1/%2e%2e/victim/secret.html', '../victim/secret.html']) {
      const res = await serveProto(env, 'p1', p, entryReq(p), makeCtx());
      expect(res.status).toBe(404);
      expect(await res.text()).not.toContain('secret');
    }
    // ZIP 通道同样拒绝
    const up = await handleProtoUpload(
      zipUploadRequest({ 'index.html': '<html><body>x</body></html>', '../evil.txt': 'x' }), env, 'bob',
    );
    expect(up.status).toBe(201);
    const { protoId } = await up.json();
    expect(env.BUCKET._store.has(`proto/${protoId}/../evil.txt`)).toBe(false);
    expect(await env.STATS.get(`proto:vfiles:${protoId}:v1`, 'json')).toEqual(['index.html']);
  });
});

// ── 分片上传引擎（src/proto-upload-engine.js，浏览器端字符串） ───────────────
// 引擎是注入页面的源码字符串，Node 侧只能整体求值来测。
function loadEngine() {
  const src = PROTO_ENGINE_JS + `
return { _protoChunkedUpload: _protoChunkedUpload, _protoFilter: _protoFilter };`;
  const factory = new Function(src);
  return factory();
}

/** 只造 init / files / finalize 三段的假后端，记录每次 files 请求 */
function fakeBackend({ filesStatus = () => 200 } = {}) {
  const calls = { files: 0, finalizeBody: null };
  let n = 0;
  const fetchImpl = async (url, init) => {
    if (String(url).includes('init')) {
      return new Response(JSON.stringify({ protoId: 'p1', manifest: null }), { status: 200 });
    }
    if (String(url).includes('files')) {
      const status = filesStatus(++calls.files);
      return status === 200
        ? new Response(JSON.stringify({ ok: true, uploaded: 1 }), { status: 200 })
        : new Response(JSON.stringify({ error: '批次失败 ' + status }), { status });
    }
    calls.finalizeBody = JSON.parse(init.body);
    return new Response(JSON.stringify({ url: '/proto/p1/', version: 1 }), { status: 201 });
  };
  return { calls, fetchImpl };
}

function uploadThrough(engine, fetchImpl, filesMap) {
  return engine._protoChunkedUpload({
    filesMap,
    title: 'T',
    authToken: 'tok',
    fetchImpl,
    initUrl: 'http://x/upload/proto/init',
    filesUrl: 'http://x/upload/proto/files',
    finalizeUrl: 'http://x/upload/proto/finalize',
  });
}

describe('原型审计：分片上传引擎', () => {
  test('引擎自身过滤不能丢含连续两点的合法文件名', async () => {
    const engine = loadEngine();
    expect(engine._protoFilter({ 'index.html': 1, 'a..b.css': 1, '../evil.txt': 1, '/abs.txt': 1 }))
      .toEqual(['index.html', 'a..b.css']);
  });

  test('4xx（410 staging 过期等）不得重试：只发一次批次请求', async () => {
    const engine = loadEngine();
    const { calls, fetchImpl } = fakeBackend({ filesStatus: () => 410 });
    await expect(uploadThrough(engine, fetchImpl, { 'index.html': new Uint8Array(4) }))
      .rejects.toThrow(/批次失败 410/);
    expect(calls.files).toBe(1);
  });

  test('5xx 仍然重试（修复不能把重试一并砍掉）', async () => {
    const engine = loadEngine();
    const { calls, fetchImpl } = fakeBackend({ filesStatus: n => (n === 1 ? 500 : 200) });
    await uploadThrough(engine, fetchImpl, { 'index.html': new Uint8Array(4) });
    expect(calls.files).toBe(2);
    expect(calls.finalizeBody.filePaths).toEqual(['index.html']);
  });
});

// ── finalize 的清单校验 ─────────────────────────────────────────────────────
// finalize 的 filePaths 直接决定 vfiles、fileCount 和下一版的 orphan 删除集合，
// 却完全不做路径校验：`../../x`、`/etc/passwd` 会被原样写进 vfiles。
// 官方客户端会先过滤，但接口不能只依赖调用方。
function initRequest(extra = {}) {
  return new Request('http://localhost/upload/proto/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'T', entryPoint: 'index.html', totalSize: 10, ...extra }),
  });
}

function finalizeRequest(protoId, filePaths, manifest = {}) {
  return new Request('http://localhost/upload/proto/finalize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ protoId, filePaths, manifest }),
  });
}

describe('原型审计：finalize 清单校验', () => {
  test('穿越 / 绝对路径不能进 vfiles 与 fileCount', async () => {
    const env = createEnv();
    const init = await handleProtoUploadInit(initRequest(), env, 'alice');
    const { protoId } = await init.json();
    await env.BUCKET.put(`proto/${protoId}/index.html`, ENC.encode('<html></html>').buffer);

    const res = await handleProtoFinalize(
      finalizeRequest(protoId, ['index.html', '../../other/secret.html', '/etc/passwd']), env, 'alice',
    );
    expect(res.status).toBe(201);
    expect((await res.json()).fileCount).toBe(1);
    expect(await env.STATS.get(`proto:vfiles:${protoId}:v1`, 'json')).toEqual(['index.html']);
  });
});
