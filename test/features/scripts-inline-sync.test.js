// 线上分发的脚本 = scripts/ 源文件，否则跑的是旧脚本。
//
// 两份脚本以字符串常量内联在 src/index.js（ONIMG_CLI_PY / TYPORA_UPLOAD_SH），
// 运行时下发的是内联副本；skills/onimg/scripts/onimg-agent.py 则走 `npm run build:agent` 生成
// src/agent-cli.generated.js。三种副本任何一处漂移，用户/Agent 拿到的都是旧脚本，
// 而所有单元测试照样全绿 —— 这里把它们钉在一起。
//
// 注意：不能直接对 src/index.js 做文本比较。内联副本里有 `${'$'}{VAR}` 这种
// 「绕开模板插值」的写法（typora 脚本里满屏都是 shell 的 ${...}），文本比会得到
// 永远不一致的假结果，必须先按 JS 转义扫描出模板字面量、再交给 JS 求值。
import { describe, test, expect, afterEach } from 'vitest';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const indexPath = path.join(root, 'src', 'index.js');

/** 取出 `const NAME = `...`` 模板字面量的真实值（按转义扫描，再让 JS 求值一次）。 */
function inlineTemplate(name) {
  const src = readFileSync(indexPath, 'utf8');
  const head = `const ${name} = \``;
  const start = src.indexOf(head);
  expect(start, `src/index.js 里找不到 ${name}`).toBeGreaterThan(-1);
  let i = start + head.length;
  let raw = '';
  while (i < src.length) {
    const c = src[i];
    if (c === '\\') { raw += c + src[i + 1]; i += 2; continue; }
    if (c === '`') break;
    raw += c;
    i += 1;
  }
  expect(i, `${name} 的模板字面量没有闭合`).toBeLessThan(src.length);
  // eslint-disable-next-line no-new-func
  return new Function('return `' + raw + '`')();
}

/** 第一条不同的行，让失败信息能直接照着改。 */
function firstDiff(a, b) {
  const la = a.split('\n');
  const lb = b.split('\n');
  for (let i = 0; i < Math.max(la.length, lb.length); i += 1) {
    if (la[i] !== lb[i]) {
      return `第 ${i + 1} 行不同：\n  内联/产物: ${JSON.stringify(la[i])}\n  源文件      : ${JSON.stringify(lb[i])}`;
    }
  }
  return '行内容相同（差异在行尾换行）';
}

describe('脚本与线上副本一致性', () => {
  test('ONIMG_CLI_PY 与 scripts/onimg-cli.py 逐字一致', () => {
    const inline = inlineTemplate('ONIMG_CLI_PY');
    const file = readFileSync(path.join(root, 'scripts', 'onimg-cli.py'), 'utf8');
    expect(inline === file, firstDiff(inline, file)).toBe(true);
  });

  test('TYPORA_UPLOAD_SH 与 scripts/typora-upload.sh 逐字一致', () => {
    const inline = inlineTemplate('TYPORA_UPLOAD_SH');
    const file = readFileSync(path.join(root, 'scripts', 'typora-upload.sh'), 'utf8');
    expect(inline === file, firstDiff(inline, file)).toBe(true);
  });

  test('build:agent 产物与 skills/onimg/scripts/onimg-agent.py 一致', async () => {
    const genPath = path.join(root, 'src', 'agent-cli.generated.js');
    // 产物是 gitignore 的；没跑过 build:agent 就跳过（npm test / predeploy 会自动跑）
    if (!existsSync(genPath)) return;
    const { ONIMG_AGENT_PY } = await import(pathToFileURL(genPath).href);
    const file = readFileSync(path.join(root, 'skills', 'onimg', 'scripts', 'onimg-agent.py'), 'utf8');
    expect(ONIMG_AGENT_PY === file,
      `${firstDiff(ONIMG_AGENT_PY, file)}\n改了 skills/onimg/scripts/onimg-agent.py 就要跑 npm run build:agent，`
      + '否则 GET /scripts/onimg-agent.py 下发的还是旧脚本').toBe(true);
  });
});

describe('typora-upload.sh 上传链路', () => {
  const cleanups = [];
  afterEach(() => {
    while (cleanups.length) {
      try { cleanups.pop()(); } catch { /* 清理失败不影响断言 */ }
    }
  });

  // 修复前 upload_one 用的是 `curl -sf ... || http_code="000"`：4xx/5xx 时 curl
  // 以 22 退出，|| 分支把真正的状态码覆盖成 "000"，401 于是被当成网络错误，
  // 「token 被拒绝」的重授权分支（return 2）永远走不到。
  test('upload_one 的 curl 不能带 -f', () => {
    const sh = readFileSync(path.join(root, 'scripts', 'typora-upload.sh'), 'utf8');
    const m = sh.match(/http_code=\$\(curl([^\n]*)/);
    expect(m, 'typora-upload.sh 里没有找到 upload_one 的 curl 调用').toBeTruthy();
    expect(m[1], '带 -f 时 401 会被 || http_code="000" 覆盖，重授权分支失效').not.toMatch(/(^|\s)-[a-zA-Z]*f/);
  });

  test('有效 token + 中文文件名：带上 Authorization / X-File-Name 并输出 url', async () => {
    const requests = [];
    const server = createServer((req, res) => {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        requests.push({ headers: req.headers, body: Buffer.concat(chunks) });
        const payload = JSON.stringify({
          url: 'https://img.example/中文图片.png', key: 'k1',
        });
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(payload);
      });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    cleanups.push(() => server.close());

    const cfgDir = mkdtempSync(path.join(os.tmpdir(), 'onimg-sh-'));
    const workDir = mkdtempSync(path.join(os.tmpdir(), 'onimg-img-'));
    cleanups.push(() => rmSync(cfgDir, { recursive: true, force: true }));
    cleanups.push(() => rmSync(workDir, { recursive: true, force: true }));

    const onimgDir = path.join(cfgDir, 'onimg');
    mkdirSync(onimgDir, { recursive: true });
    const { port } = server.address();
    writeFileSync(path.join(onimgDir, 'config'), `ONIMG_URL=http://127.0.0.1:${port}\n`);
    // token = base64(payload).sig，payload.exp 单位是毫秒（见 src/admin/auth.js）
    const payload = Buffer.from(JSON.stringify({
      username: 'u', scope: 'write', exp: Date.now() + 3_600_000,
    })).toString('base64');
    writeFileSync(path.join(onimgDir, 'token'), `${payload}.sig`);

    const name = '中文图片.png';
    const imgPath = path.join(workDir, name);
    writeFileSync(imgPath, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

    // 必须用异步 spawn：spawnSync 会阻塞本进程的事件循环，同进程里的假服务器
    // 就永远回不了包，curl 一直等下去（表现为测试挂 30s 后 status=null）。
    const run = await new Promise((resolve) => {
      const child = spawn('bash', [path.join(root, 'scripts', 'typora-upload.sh'), imgPath], {
        env: { ...process.env, XDG_CONFIG_HOME: cfgDir, HOME: cfgDir },
      });
      let stdout = '';
      let stderr = '';
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (d) => { stdout += d; });
      child.stderr.on('data', (d) => { stderr += d; });
      const timer = setTimeout(() => child.kill('SIGKILL'), 25_000);
      child.on('close', (code) => { clearTimeout(timer); resolve({ code, stdout, stderr }); });
    });
    const detail = `${run.stdout}\n${run.stderr}`;
    expect(run.code, detail).toBe(0);
    expect(detail).toContain('Upload Success:');
    expect(detail).toContain('https://img.example/中文图片.png');

    expect(requests).toHaveLength(1);
    expect(requests[0].headers.authorization).toBe(`Bearer ${payload}.sig`);
    // 文件名走 percent-encoding 传，服务端 safeDecode 还原
    expect(decodeURIComponent(requests[0].headers['x-file-name'])).toBe(name);
    expect(requests[0].body.length).toBeGreaterThan(0);
  }, 40_000);
});
