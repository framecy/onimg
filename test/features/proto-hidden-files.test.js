import { describe, test, expect, beforeEach } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import worker from '../../src/index.js';
import { createToken } from '../../src/admin/auth.js';
import { isHiddenPath } from '../../src/proto/hidden.js';
import { PROTO_ENGINE_JS } from '../../src/proto-upload-engine.js';
import { createEnv, createTestUser, createRequest } from '../helpers/mock-env.js';

// 原型内容匿名可访问，隐藏文件漏出去就是泄密。三层都要挡：
// 上传时丢弃、历史数据不对外、清单不泄露。

const ctx = { waitUntil() {}, passThroughOnException() {} };
let env, token;

function call(method, path, { auth, body, headers = {} } = {}) {
  const h = { ...headers };
  if (auth) h.Authorization = 'Bearer ' + auth;
  return worker.fetch(createRequest(method, 'http://localhost' + path, { headers: h, body }), env, ctx);
}

function form(path, fd) {
  return worker.fetch(new Request('http://localhost' + path, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd,
  }), env, ctx);
}

function zipForm(files) {
  const bytes = zipSync(Object.fromEntries(Object.entries(files).map(([p, s]) => [p, strToU8(s)])));
  const fd = new FormData();
  fd.append('file', new File([bytes], 'site.zip', { type: 'application/zip' }));
  return fd;
}

const stored = async id => (await env.BUCKET.list({ prefix: `proto/${id}/` })).objects
  .map(o => o.key.slice(`proto/${id}/`.length)).sort();

beforeEach(async () => {
  env = createEnv();
  await createTestUser(env, 'alice', 'pass');
  token = await createToken({ type: 'user', username: 'alice' }, 3600_000, env.TOKEN_SECRET);
});

test('判据：任一级以点开头；a..b 和 ./ 不算', () => {
  for (const p of ['.env', 'a/.git/config', '.well-known/x', 'a\\.env']) expect(isHiddenPath(p), p).toBe(true);
  for (const p of ['index.html', 'a..b.css', './index.html', 'a/b.min.js']) expect(isHiddenPath(p), p).toBe(false);
});

describe('上传时丢弃', () => {
  test('整包通道：丢弃隐藏文件，系统杂项不计数，不妨碍剥外层目录', async () => {
    const res = await form('/upload/proto', zipForm({
      'site/index.html': '<h1>ok</h1>', 'site/.env': 'DUMMY=1', '.git/config': 'x',
      '__MACOSX/site/._index.html': 'x', 'site/.DS_Store': 'x',
    }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({ fileCount: 1, skippedHidden: 2 });
    expect(await stored(body.protoId)).toEqual(['index.html']);
  });

  test('整包里只有隐藏内容时说明原因', async () => {
    const res = await form('/upload/proto', zipForm({ '.output/index.html': 'x' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('隐藏');
  });

  test('分片通道：批次里不落盘，finalize 清单里不记', async () => {
    const { protoId } = await (await call('POST', '/upload/proto/init', {
      auth: token, body: { title: 't', entryPoint: 'index.html', totalSize: 2 },
    })).json();
    const fd = new FormData();
    fd.append('protoId', protoId);
    for (const p of ['index.html', '.env', '.git/config']) {
      fd.append('paths[]', p);
      fd.append('files[]', new File(['x'], 'f'));
    }
    expect((await (await form('/upload/proto/files', fd)).json()).uploaded).toBe(1);
    const done = await (await call('POST', '/upload/proto/finalize', {
      auth: token, body: { protoId, filePaths: ['index.html', '.env', '.git/config'], manifest: { 'index.html': 'a', '.env': 'b' } },
    })).json();
    expect(done.fileCount).toBe(1);
    expect(await stored(protoId)).toEqual(['index.html']);
    expect(await env.STATS.get(`proto:vfiles:${protoId}:v1`, 'json')).toEqual(['index.html']);
    expect(await (await env.BUCKET.get(`manifests/${protoId}.json`)).json()).toEqual({ 'index.html': 'a' });
  });

  test('网页引擎：文件夹与压缩包两条路都丢弃并计数', async () => {
    const { _protoDropHidden } = new Function(PROTO_ENGINE_JS + '; return { _protoDropHidden };')();
    const out = _protoDropHidden({ 'index.html': 1, '.env': 1, 'a/.git/x': 1, '.DS_Store': 1, '__MACOSX/._a': 1, 'a..b.js': 1 });
    expect(Object.keys(out.files)).toEqual(['index.html', 'a..b.js']);
    expect(out.skipped).toBe(2);
  });
});

describe('历史数据（规则上线前已经传上去的）', () => {
  const id = 'old-proto';
  const paths = ['index.html', '.env', 'sub/.git/config', '.x.js', 'app.js'];

  beforeEach(async () => {
    for (const p of paths) await env.BUCKET.put(`proto/${id}/${p}`, strToU8('SECRET-' + p).buffer);
    await env.STATS.put(`proto:${id}`, JSON.stringify({
      protoId: id, title: 'P', owner: 'alice', entryPoint: 'index.html', fileCount: 5,
      totalSize: 5, version: 1, versions: [], isPrivate: false, bundle: ['.x.js', 'app.js'],
    }));
    await env.STATS.put(`proto:vfiles:${id}:v1`, JSON.stringify(paths));
    await env.BUCKET.put(`manifests/${id}.json`, JSON.stringify({ '.env': 'h' }));
  });

  test('各种写法都是 404，属主带 token 也一样', async () => {
    for (const p of ['.env', '%2Eenv', '_s0-1/.env', '_s0-1/sub/.git/config', '_s0-1/sub%2F.git%2Fconfig']) {
      expect((await call('GET', `/proto/${id}/${p}`)).status, p).toBe(404);
      expect((await call('GET', `/proto/${id}/${p}`, { auth: token })).status, p).toBe(404);
    }
    expect((await call('GET', `/proto/${id}/_s0-1/app.js`)).status).toBe(200);
  });

  test('文件清单与打包接口不带隐藏文件', async () => {
    const mine = await (await call('GET', `/api/proto-vfiles/${id}/v1`, { auth: token })).json();
    expect(mine.files).toEqual(['index.html', 'app.js']);
    const admin = await createToken({ type: 'admin' }, 3600_000, env.TOKEN_SECRET);
    const all = await (await call('GET', `/admin/proto-vfiles/${id}/v1`, { auth: admin })).json();
    expect(all.files).toEqual(['index.html', 'app.js']);
    const bundle = await (await call('GET', `/proto/${id}/_s0-1/__bundle.json`)).text();
    expect(bundle).toContain('SECRET-app.js');
    expect(bundle).not.toContain('SECRET-.x.js');
  });

  test('清单文件不能从图片直链读出', async () => {
    expect((await call('GET', `/manifests/${id}.json`)).status).toBe(404);
  });
});
