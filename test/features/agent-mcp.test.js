// API Key 登录与本地 MCP 的端到端回归：真实 HTTP 服务（本机 Node 入口）+ 真实
// python3 子进程。服务和测试在同一个进程里，所以子进程一律用异步 spawn ——
// spawnSync 会堵住事件循环，服务端永远回不了包。
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildEnv, createServer } from '../../src/node-server.js';
import { createToken } from '../../src/admin/auth.js';
import { createTestUser } from '../helpers/mock-env.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'skills', 'onimg', 'scripts', 'onimg-agent.py');

let tmp, app, base, key, keyId, session;

function childEnv(extra = {}) {
  const env = { ...process.env, XDG_CONFIG_HOME: path.join(tmp, 'config'), ONIMG_URL: base, ...extra };
  if (!extra.ONIMG_TOKEN) delete env.ONIMG_TOKEN;
  return env;
}

function cli(args, { input = '', env = {} } = {}) {
  return new Promise((resolve) => {
    const child = spawn('python3', [script, ...args], { env: childEnv(env) });
    let stdout = '', stderr = '';
    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });
    child.on('close', code => resolve({ code, stdout, stderr, json: () => JSON.parse(stdout) }));
    child.stdin.end(input);
  });
}

function startMcp() {
  const child = spawn('python3', [script, 'mcp'], { env: childEnv() });
  const waiting = new Map();
  let buffer = '', seq = 0;
  child.stdout.on('data', (d) => {
    buffer += d;
    let nl;
    while ((nl = buffer.indexOf('\n')) !== -1) {
      const msg = JSON.parse(buffer.slice(0, nl));   // stdout 上出现非 JSON 会在这里炸
      buffer = buffer.slice(nl + 1);
      waiting.get(msg.id)?.(msg);
    }
  });
  const send = msg => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
  const request = (method, params) => new Promise((resolve) => {
    const id = ++seq;
    waiting.set(id, resolve);
    send({ id, method, params });
  });
  const tool = async (name, args = {}) => {
    const res = await request('tools/call', { name, arguments: args });
    const text = res.result.content[0].text;
    return { isError: res.result.isError, text, data: res.result.isError ? null : JSON.parse(text) };
  };
  const close = () => new Promise((resolve) => { child.on('close', resolve); child.stdin.end(); });
  return { request, send, tool, close };
}

beforeAll(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'onimg-mcp-test-'));
  const env = {
    ...buildEnv({ root: path.join(tmp, 'server') }),
    ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'admin-pass',
    TOKEN_SECRET: 'test-secret-at-least-32-bytes!!',
  };
  app = createServer(env);
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await createTestUser(env, 'alice', 'pass');
  session = await createToken({ type: 'user', username: 'alice' }, 3600_000, env.TOKEN_SECRET);
  const res = await fetch(base + '/api/keys', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + session, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'it', scope: 'write', password: 'pass' }),
  });
  ({ key, id: keyId } = await res.json());
});

afterAll(async () => {
  await app.drain();
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe('CLI 用 API Key 登录', () => {
  test('auth key 从 stdin 读，文件权限 600，输出里不含 Key', async () => {
    const r = await cli(['auth', 'key', '--json'], { input: key + '\n' });
    expect(r.code, r.stdout + r.stderr).toBe(0);
    expect(r.stdout + r.stderr).not.toContain(key);
    const file = path.join(tmp, 'config', 'onimg', 'apikey');
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    const status = (await cli(['auth', 'status', '--json'])).json();
    expect(status).toMatchObject({ loggedIn: true, via: 'api_key', username: 'alice', scope: 'write', expiresAt: null });
  }, 30_000);

  test('服务器地址换了就不带上这个 Key', async () => {
    const r = await cli(['auth', 'status', '--json'], { env: { ONIMG_URL: 'http://127.0.0.1:9' } });
    expect(r.code).toBe(3);
    expect(r.json().loggedIn).toBe(false);
  }, 30_000);

  test('乱填的字符串不保存', async () => {
    expect((await cli(['auth', 'key', '--json'], { input: 'hello\n' })).code).toBe(2);
    expect((await cli(['auth', 'key', '--json'], { input: 'oik_deadbeef\n' })).code).toBe(3);
  }, 30_000);
});

describe('本地 MCP', () => {
  test('握手、工具清单、写读改删全流程', async () => {
    const mcp = startMcp();
    // 新版客户端先探测 server/discover，必须拿到错误才会回退到握手
    expect((await mcp.request('server/discover', {})).error.code).toBe(-32601);
    const init = await mcp.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    expect(init.result.protocolVersion).toBe('2025-06-18');
    mcp.send({ method: 'notifications/initialized' });
    const tools = (await mcp.request('tools/list', {})).result.tools.map(t => t.name);
    expect(tools).toEqual(['onimg_status', 'onimg_search', 'onimg_get', 'onimg_upload_images',
      'onimg_publish_page', 'onimg_upload_prototype', 'onimg_edit', 'onimg_delete']);

    const png = path.join(tmp, '截图 一.png');
    fs.writeFileSync(png, Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'));
    const up = await mcp.tool('onimg_upload_images', { paths: [png] });
    expect(up.data, up.text).toMatchObject({ ok: true, uploaded: 1 });
    const imgKey = up.data.results[0].key;

    const found = await mcp.tool('onimg_search', { query: '截图', kind: 'img' });
    expect(found.data.items.map(i => i.ref)).toEqual(['img:' + imgKey]);

    const page = await mcp.tool('onimg_publish_page', {
      content: '<p class="a">旧 标题</p>', type: 'html', slug: 'mcp-demo', public: false,
    });
    expect(page.data, page.text).toMatchObject({ ok: true, slug: 'mcp-demo' });
    // 写操作后检索缓存要失效
    expect((await mcp.tool('onimg_search', { kind: 'page' })).data.total).toBe(1);

    const edit = await mcp.tool('onimg_edit', { ref: 'page:mcp-demo', replace: [{ old: 'class="a">旧', new: 'class="b">新' }] });
    expect(edit.isError, edit.text).toBe(false);
    expect((await mcp.tool('onimg_get', { ref: 'page:mcp-demo' })).data.content).toBe('<p class="b">新 标题</p>');

    const site = path.join(tmp, 'site');
    fs.mkdirSync(site);
    fs.writeFileSync(path.join(site, 'index.html'), '<h1>ok</h1>');
    const proto = await mcp.tool('onimg_upload_prototype', { path: site, title: '-- 以横线开头' });
    expect(proto.data, proto.text).toMatchObject({ ok: true, files: 1 });

    const dry = await mcp.tool('onimg_delete', { refs: ['page:mcp-demo'] });
    expect(dry.data).toMatchObject({ dryRun: true, permanent: ['page:mcp-demo'] });
    // 图片进回收站，不能被标成永久删除
    expect((await mcp.tool('onimg_delete', { refs: ['img:' + imgKey] })).data.permanent).toEqual([]);
    expect((await mcp.tool('onimg_get', { ref: 'page:mcp-demo' })).isError).toBe(false);
    const gone = await mcp.tool('onimg_delete', { refs: ['page:mcp-demo'], confirm: true });
    expect(gone.data, gone.text).toMatchObject({ deleted: ['page:mcp-demo'], trashed: [], permanent: ['page:mcp-demo'] });
    const desc = (await mcp.request('tools/list', {})).result.tools.find(t => t.name === 'onimg_delete').description;
    expect(desc).toContain('永久删除');

    expect(proto.data.url.startsWith(base + '/proto/')).toBe(true);

    // 本机文件的口子：不覆盖已有文件、页面只读文本、原型目录不带隐藏文件
    expect((await mcp.tool('onimg_get', { ref: 'img:' + imgKey, save_to: png })).text).toContain('已存在');
    expect((await mcp.tool('onimg_publish_page', { file: path.join(tmp, 'id_rsa'), public: false })).text).toContain('只接受');
    fs.writeFileSync(path.join(site, '.env'), 'DUMMY=1');
    fs.mkdirSync(path.join(site, '.git'));
    fs.writeFileSync(path.join(site, '.git', 'config'), 'x');
    fs.writeFileSync(path.join(site, '.DS_Store'), 'x');
    const hidden = await mcp.tool('onimg_upload_prototype', { path: site });
    expect(hidden.data, hidden.text).toMatchObject({ files: 1, skippedHidden: ['.env', '.git/'] });
    expect((await fetch(hidden.data.url + '.env')).status).toBe(404);
    expect((await mcp.tool('onimg_upload_prototype', { path: path.join(tmp, 'config') })).text).toContain('HTML');
    expect((await mcp.request('tools/call', [1])).error.code).toBe(-32602);
    expect((await mcp.request('ping', {})).result).toEqual({});

    expect((await mcp.tool('onimg_upload_images', { paths: ['rel.png'] })).text).toContain('绝对路径');
    expect((await mcp.tool('onimg_delete', { refs: ['page:../keys/x'], confirm: true })).isError).toBe(true);
    expect((await mcp.tool('onimg_publish_page', { content: 'x', slug: 'y', type: 'html' })).text).toContain('public');
    await mcp.close();
  }, 120_000);

  test('Key 吊销后，命令行和 MCP 都报未授权并给出处理办法', async () => {
    const res = await fetch(`${base}/api/keys/${keyId}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + session } });
    expect(res.status).toBe(200);
    const status = await cli(['auth', 'status', '--json']);
    expect(status.code).toBe(3);
    const mcp = startMcp();
    await mcp.request('initialize', { protocolVersion: '2025-11-25' });
    const r = await mcp.tool('onimg_search', {});
    expect(r.isError).toBe(true);
    expect(r.text).toContain('auth key');
    await mcp.close();

    expect((await cli(['auth', 'logout', '--json'])).code).toBe(0);
    expect(fs.existsSync(path.join(tmp, 'config', 'onimg', 'apikey'))).toBe(false);
  }, 60_000);
});
