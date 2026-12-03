// 回归：压缩包「上传成功但打开是空的 / 目录层级不对」与「`_s` 前缀目录 404」。
//
// 历史 bug（两个独立成因，都表现为「上传成功但打开原型无内容」）：
//
// 1. 剥目录只剥一层。`out/MyProto/index.html` 这种双层结构的剥完还剩
//    `MyProto/index.html`，detectEntryPoint 退到「一层深」分支把入口识别成
//    子目录路径，根地址 302 过去落在子目录页面，页面内 `../`、`resources/`
//    之类相对路径整体错位 —— 用户看到空白或错乱。
//    修复：反复剥到出现根级 .html（入口层）为止，前后端同一规则。
//
// 2. 版本化路由只看首段 startsWith('_s')，原型包里任何以 `_s` 开头的顶层目录
//   （如 Axure 常见的 `_sre_assets/`）都被当成签名段：没有 `-` 直接 404，
//    有 `-` 则按别的签名去校验。修复：只有 `_s{sig}-{stamp}` 真的符合签名
//    生成规则（sig 为 '0' 或 16 位小写 hex，stamp 为纯数字）才走版本化通道。
import { describe, test, expect, beforeEach } from 'vitest';
import { zipSync, unzipSync } from 'fflate';
import { handleProtoUpload, handleProtoUploadInit, handleProtoFileBatch, handleProtoFinalize } from '../../src/proto/upload.js';
import { serveProto } from '../../src/proto/serve.js';
import { PROTO_ENGINE_JS } from '../../src/proto-upload-engine.js';
import { createEnv, createRequest } from '../helpers/mock-env.js';

const OWNER = 'alice';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36';

function html(body) {
  return `<!DOCTYPE html><html><head><title>t</title></head><body>${body}</body></html>`;
}

function zipUploadRequest(files, fields = {}) {
  const bytes = zipSync(Object.fromEntries(
    Object.entries(files).map(([p, s]) => [p, new TextEncoder().encode(s)]),
  ));
  const fd = new FormData();
  fd.append('file', new File([bytes], 'site.zip', { type: 'application/zip' }));
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return new Request('http://localhost/upload/proto', { method: 'POST', body: fd });
}

const ctx = { waitUntil() {} };

/** 走一遍真实打开流程：入口页 → 302 → 取回真正渲染的内容 */
async function openProto(env, protoId) {
  const first = await serveProto(env, protoId, '',
    new Request(`http://localhost/proto/${protoId}/`, { headers: { 'User-Agent': UA } }), ctx);
  const loc = first.headers.get('Location');
  const page = await serveProto(env, protoId, loc.slice(`/proto/${protoId}/`.length),
    new Request('http://localhost' + loc, { headers: { 'User-Agent': UA } }), ctx);
  return { first, loc, page, text: page.status === 200 ? await page.clone().text() : '' };
}

describe('压缩包目录层级：剥到入口层为止', () => {
  let env;
  beforeEach(() => { env = createEnv(); });

  // 每种结构都应落平：meta.entryPoint 为根级 index.html，302 落在根级
  const CASES = [
    ['单层目录', ['ai-blog/index.html', 'ai-blog/resources/a.css'], 'ai-blog'],
    ['双层目录', ['out/MyProto/index.html', 'out/MyProto/r/a.css'], 'out/MyProto'],
    ['三层目录', ['a/b/c/index.html', 'a/b/c/x.css'], 'a/b/c'],
    ['无目录', ['index.html', 'r/a.css'], null],
  ];

  for (const [label, paths, insideDir] of CASES) {
    test(`${label}：入口落平到根级，打开的是真正的 index.html`, async () => {
      const files = Object.fromEntries(paths.map(p => [p, html(`MARK:${p}`)]));
      const res = await handleProtoUpload(zipUploadRequest(files, { title: label }), env, OWNER);
      expect(res.status).toBe(201);
      const { protoId } = await res.json();

      // 落盘结构：入口必须在根级
      const meta = await env.STATS.get(`proto:${protoId}`, 'json');
      expect(meta.entryPoint).toBe('index.html');

      // 真实打开流程：302 的落点必须是根级入口，且打开后看到的是真入口文件
      const { loc, page, text } = await openProto(env, protoId);
      expect(loc).toBe(`/proto/${protoId}/_s0-1/index.html`);
      expect(page.status).toBe(200);
      expect(text).toContain('MARK:');
      // 关键断言：拿到的不是子目录里那份同名页面
      expect(text).toContain(`MARK:${insideDir ? insideDir + '/index.html' : 'index.html'}`);
      expect(text).not.toContain(`MARK:${paths[0]}`.replace('MARK:' + paths[0], 'MARK:' + paths[0] + 'x'));

      // 资源也按同一套路径落盘（跟着入口一起剥掉目录）
      const assetKey = paths.find(p => !p.endsWith('.html'));
      const strippedAsset = insideDir ? assetKey.slice(insideDir.length + 1) : assetKey;
      expect(await env.BUCKET.head(`proto/${protoId}/${strippedAsset}`)).toBeTruthy();
      if (insideDir) {
        // 剥掉的那几层不该还留在 R2 里
        expect(await env.BUCKET.head(`proto/${protoId}/${assetKey}`)).toBeNull();
      }
    });
  }

  test('真实 zip -r 的目录条目不会打断剥目录（2026-12-03 线上烟测回归）', async () => {
    // zip -r 会把目录本身也写成 0 字节的条目，而且常常排在最前面。
    // 剥掉一层后 "out/" 在键里变成空串 ""，下一轮取 Object.keys()[0] 拿到空串，
    // 公共前缀算成 ''，剥目录当场停住 —— out/MyProto/index.html 只剥掉 out/，
    // 入口仍在子目录里。线上表现：finalize 返回 400「还有一层目录没有拆开」。
    const files = {
      'out/': '',
      'out/MyProto/': '',
      'out/MyProto/index.html': html('MARK:root'),
      'out/MyProto/r/': '',
      'out/MyProto/r/a.css': 'a{}',
    };

    // 先确认压缩包里真的有目录条目，否则这条回归是空跑
    const probe = zipSync(Object.fromEntries(
      Object.entries(files).map(([p, s]) => [p, new TextEncoder().encode(s)]),
    ));
    const probeKeys = Object.keys(unzipSync(probe));
    expect(probeKeys).toContain('out/');
    expect(probeKeys[0]).toBe('out/');

    const res = await handleProtoUpload(zipUploadRequest(files, { title: 'dir-entry' }), env, OWNER);
    expect(res.status).toBe(201);
    const { protoId } = await res.json();

    const meta = await env.STATS.get(`proto:${protoId}`, 'json');
    expect(meta.entryPoint).toBe('index.html');

    const { loc, text } = await openProto(env, protoId);
    expect(loc).toBe(`/proto/${protoId}/_s0-1/index.html`);
    expect(text).toContain('MARK:root');

    // 落盘的键不能还带着外层目录，也不能留空键
    expect(await env.BUCKET.head(`proto/${protoId}/index.html`)).toBeTruthy();
    expect(await env.BUCKET.head(`proto/${protoId}/r/a.css`)).toBeTruthy();
    expect(await env.BUCKET.head(`proto/${protoId}/out/MyProto/index.html`)).toBeNull();
  });

  test('剥目录不会剥掉「本来就是子页面」的目录', async () => {
    // 根级有 index.html 时就不该再往下剥：pages/ 是正常的子目录
    const res = await handleProtoUpload(zipUploadRequest({
      'index.html': html('ROOT'),
      'pages/about.html': html('ABOUT'),
      'assets/a.css': 'a{}',
    }, { title: 't' }), env, OWNER);
    expect(res.status).toBe(201);
    const { protoId } = await res.json();
    const meta = await env.STATS.get(`proto:${protoId}`, 'json');
    expect(meta.entryPoint).toBe('index.html');
    expect(await env.BUCKET.head(`proto/${protoId}/pages/about.html`)).toBeTruthy();
    expect(await env.BUCKET.head(`proto/${protoId}/assets/a.css`)).toBeTruthy();
  });

  test('确实没有入口时报错，而不是静默成功', async () => {
    const res = await handleProtoUpload(zipUploadRequest({ 'a/x.css': 'a{}' }, { title: 't' }), env, OWNER);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('未找到原型入口文件');
  });
});

describe('分片通道：入口与落盘结构自洽', () => {
  let env;
  beforeEach(() => { env = createEnv(); });

  async function chunkedUpload(protoId, paths) {
    const fd = new FormData();
    fd.append('protoId', protoId);
    for (const p of paths) {
      fd.append('paths[]', p);
      fd.append('enc[]', '');
      fd.append('files[]', new Blob([html('X')]), p);
    }
    await handleProtoFileBatch(new Request('http://localhost/upload/proto/files', { method: 'POST', body: fd }), env, OWNER);
    return handleProtoFinalize(createRequest('POST', 'http://localhost/upload/proto/finalize',
      { body: { protoId, filePaths: paths } }), env, OWNER);
  }

  async function newSession() {
    return (await handleProtoUploadInit(createRequest('POST',
      'http://localhost/upload/proto/init',
      { body: { title: 'T', entryPoint: 'index.html', totalSize: 100 } }), env, OWNER)).json();
  }

  test('客户端已剥到入口层时正常落盘', async () => {
    const init = await newSession();
    // 网页引擎 _protoStripToEntry 的产物：目录已剥掉
    const res = await chunkedUpload(init.protoId, ['index.html', 'r/a.css']);
    expect(res.status).toBe(201);

    const meta = await env.STATS.get(`proto:${init.protoId}`, 'json');
    expect(meta.entryPoint).toBe('index.html');
    const { loc, page } = await openProto(env, init.protoId);
    expect(loc).toBe(`/proto/${init.protoId}/_s0-1/index.html`);
    expect(page.status).toBe(200);
  });

  test('上报的路径还带着外层目录时直接拒绝，不写一个打开必 404 的元数据', async () => {
    const init = await newSession();
    // 模拟「客户端忘了剥目录」：entryPoint 说 index.html，文件却在 out/MyProto/ 下
    const res = await chunkedUpload(init.protoId, ['out/MyProto/index.html', 'out/MyProto/r/a.css']);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('没有拆开');

    // 关键：不能留下一个 entryPoint 指向不存在文件的原型
    const meta = await env.STATS.get(`proto:${init.protoId}`, 'json');
    expect(meta).toBeNull();
  });
});

describe('`_s` 开头的顶层目录不再被当成签名段', () => {
  let env;
  beforeEach(() => { env = createEnv(); });

  test('_sre_assets/ 这类目录里的资源能正常取到（原来是 404）', async () => {
    const res = await handleProtoUpload(zipUploadRequest({
      'index.html': html('<link rel="stylesheet" href="_sre_assets/a.css">'),
      '_sre_assets/a.css': 'body{color:red}',
    }, { title: 't' }), env, OWNER);
    expect(res.status).toBe(201);
    const { protoId } = await res.json();

    // 普通路径：302 到版本化 URL
    const r1 = await serveProto(env, protoId, '_sre_assets/a.css',
      new Request(`http://localhost/proto/${protoId}/_sre_assets/a.css`), ctx);
    expect(r1.status).toBe(302);
    const loc = r1.headers.get('Location');
    expect(loc).toBe(`/proto/${protoId}/_s0-1/_sre_assets/a.css`);

    // 跟随 302 拿字节：必须 200 且内容正确
    const r2 = await serveProto(env, protoId, loc.slice(`/proto/${protoId}/`.length),
      new Request('http://localhost' + loc), ctx);
    expect(r2.status).toBe(200);
    expect(await r2.text()).toBe('body{color:red}');
  });

  test('形如 _sx-1/ 的目录名（带 - 但不是签名）也能正常当普通路径走', async () => {
    const res = await handleProtoUpload(zipUploadRequest({
      'index.html': html('ROOT'),
      '_sx-1/a.css': 'ok{}',
    }, { title: 't' }), env, OWNER);
    expect(res.status).toBe(201);
    const { protoId } = await res.json();
    const r1 = await serveProto(env, protoId, '_sx-1/a.css',
      new Request(`http://localhost/proto/${protoId}/_sx-1/a.css`), ctx);
    expect(r1.status).toBe(302);
    const loc = r1.headers.get('Location');
    const r2 = await serveProto(env, protoId, loc.slice(`/proto/${protoId}/`.length),
      new Request('http://localhost' + loc), ctx);
    expect(r2.status).toBe(200);
    expect(await r2.text()).toBe('ok{}');
  });

  test('真正的签名段仍然走版本化通道（校验没被放松）', async () => {
    const res = await handleProtoUpload(zipUploadRequest({
      'index.html': html('ROOT'), 'a.css': 'x{}',
    }, { title: 't' }), env, OWNER);
    const { protoId } = await res.json();

    // 伪造 16 位签名：格式合法但校验不通过 → 302 回入口
    const bad = await serveProto(env, protoId, '_sdeadbeefdeadbeef-1/a.css',
      new Request(`http://localhost/proto/${protoId}/_sdeadbeefdeadbeef-1/a.css`), ctx);
    expect(bad.status).toBe(302);
    expect(bad.headers.get('Location')).toBe(`/proto/${protoId}/`);

    // 公开原型的真实签名（_s0）能直接取到
    const ok = await serveProto(env, protoId, '_s0-1/a.css',
      new Request(`http://localhost/proto/${protoId}/_s0-1/a.css`), ctx);
    expect(ok.status).toBe(200);
  });
});

// 网页端引擎（src/proto-upload-engine.js）与服务端必须同一套剥离规则。
// 引擎是从 renderPage 注入到浏览器的字符串，这里用 new Function 直接加载，
// 顺带守住「模板字符串吃掉反斜杠」那类只在产物里出现的问题。
// 用例走引擎真实的「解压 ZIP → 剥目录 → 识别入口 → 上报」路径，
// 而不是只调剥目录函数本身 —— 只测函数的话，调用处改回旧实现是测不出来的。
describe('浏览器端引擎：剥到入口层', () => {
  const engine = new Function(
    PROTO_ENGINE_JS + '; return { _protoChunkedUpload: _protoChunkedUpload };',
  )();

        /** 造一个假后端，记录 init 上报的 entryPoint 与 finalize 收到的 filePaths */
  function fakeBackend() {
    const seen = { init: null, finalize: null, putPaths: [] };
    const fetchImpl = async (url, init) => {
      const u = String(url);
      if (u.includes('/init')) {
        seen.init = JSON.parse(init.body);
        return new Response(JSON.stringify({ protoId: 'p1', manifest: null }), { status: 200 });
      }
      if (u.includes('/files')) {
        const fd = init.body;
        for (const p of fd.getAll('paths[]')) seen.putPaths.push(p);
        return new Response(JSON.stringify({ ok: true, uploaded: 1 }), { status: 200 });
      }
      seen.finalize = JSON.parse(init.body);
      return new Response(JSON.stringify({ url: '/proto/p1/' }), { status: 201 });
    };
    return { seen, fetchImpl };
  }

  /** 走引擎真实的「解压 ZIP → 剥目录 → 识别入口 → 上传」路径 */
  async function uploadZip(paths) {
    const bytes = zipSync(Object.fromEntries(
      paths.map(p => [p, new TextEncoder().encode(html('X'))]),
    ));
    const { seen, fetchImpl } = fakeBackend();
    const zipFile = { arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
    await engine._protoChunkedUpload({
      zipFile,
      unzip: async b => unzipSync(new Uint8Array(b)),
      title: 'T',
      authToken: 'tok',
      fetchImpl,
      initUrl: 'http://x/upload/proto/init',
      filesUrl: 'http://x/upload/proto/files',
      finalizeUrl: 'http://x/upload/proto/finalize',
    });
    return seen;
  }

  test('两层 / 三层目录：真正的上传路径也会先剥到入口层', async () => {
    for (const [paths, expected] of [
      [['out/MyProto/index.html', 'out/MyProto/r/a.css'], ['index.html', 'r/a.css']],
      [['a/b/c/index.html', 'a/b/c/x.css'], ['index.html', 'x.css']],
    ]) {
      const seen = await uploadZip(paths);
      // init 上报的入口必须是根级
      expect(seen.init.entryPoint).toBe('index.html');
      // 实际 POST 出去的每一个路径都必须是剥好的（内外层目录去掉，子目录保留）
      expect(seen.putPaths).toEqual(expected);
      expect(seen.finalize.filePaths).toEqual(expected);
    }
  });

  test('真实 zip 里的目录条目不会打断剥目录（与 Worker 侧同一回归）', async () => {
    // 与上面 handleProtoUpload 那条同因：目录条目剥一层后变成空键。
    // 这里走的是浏览器里真实的解压链路（fflate unzipSync → 剥目录 → 上传）。
    const files = {
      'out/': '',
      'out/MyProto/': '',
      'out/MyProto/index.html': html('MARK:root'),
      'out/MyProto/r/': '',
      'out/MyProto/r/a.css': 'a{}',
    };
    const bytes = zipSync(Object.fromEntries(
      Object.entries(files).map(([p, s]) => [p, new TextEncoder().encode(s)]),
    ));
    expect(Object.keys(unzipSync(bytes))[0]).toBe('out/');

    const { seen, fetchImpl } = fakeBackend();
    const zipFile = { arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
    await engine._protoChunkedUpload({
      zipFile,
      unzip: async b => unzipSync(new Uint8Array(b)),
      title: 'T',
      authToken: 'tok',
      fetchImpl,
      initUrl: 'http://x/upload/proto/init',
      filesUrl: 'http://x/upload/proto/files',
      finalizeUrl: 'http://x/upload/proto/finalize',
    });

    expect(seen.init.entryPoint).toBe('index.html');
    expect(seen.putPaths).toEqual(['index.html', 'r/a.css']);
    expect(seen.finalize.filePaths).toEqual(['index.html', 'r/a.css']);
  });

  test('根级本来就有入口时不动', async () => {
    const seen = await uploadZip(['index.html', 'pages/about.html']);
    expect(seen.init.entryPoint).toBe('index.html');
    expect(seen.putPaths).toEqual(['index.html', 'pages/about.html']);
  });
});
