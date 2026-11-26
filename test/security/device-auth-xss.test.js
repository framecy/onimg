import { describe, test, expect, beforeEach } from 'vitest';
import worker from '../../src/index.js';
import { createEnv } from '../helpers/mock-env.js';

// /auth/device 是让用户输入账号密码换取 token 的页面。
// callback 查询参数只能指向 localhost，但它此前被 JSON.stringify 后直接内联进
// <script>：`</script>` 不会被转义，构造 callback=http://localhost/?x=</script><script>…
// 就能提前闭合脚本块、在这个"登录页"执行任意脚本（典型凭据钓鱼）。
// 这些用例锁住：字符串内联必须按 HTML/JS 双重上下文转义。

const ctx = { waitUntil() {}, passThroughOnException() {} };

function devicePage(callback) {
  const url = 'http://localhost/auth/device?callback=' + encodeURIComponent(callback);
  return worker.fetch(new Request(url), env, ctx);
}

let env;
beforeEach(() => { env = createEnv(); });

describe('Device auth page: callback 内联转义', () => {
  test('正常 callback 原样可用', async () => {
    const res = await devicePage('http://localhost:43210/cb');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('const CB = "http://localhost:43210/cb";');
  });

  test('</script> 不会提前闭合脚本块', async () => {
    const res = await devicePage('http://localhost:1234/cb?x=</script><script>alert(1)</script>');
    expect(res.status).toBe(200);
    const html = await res.text();

    // 原始注入串不得出现；转义后的形式才允许
    expect(html).not.toContain('</script><script>alert(1)</script>');
    expect(html).not.toContain('<script>alert(1)');
    expect(html).toContain('\\u003c/script\\u003e');
    expect(html).toContain('\\u003cscript\\u003ealert(1)');

    // 页面里每个 <script> 块仍然成对、且 CB 仍是单行字符串字面量
    expect((html.match(/<script/g) ?? []).length).toBe((html.match(/<\/script/g) ?? []).length);
  });

  test('U+2028/U+2029 内联后不换行', async () => {
    const res = await devicePage('http://localhost/cb?x=\u2028\u2029');
    const html = await res.text();
    expect(html).not.toContain('\u2028');
    expect(html).not.toContain('\u2029');
    expect(html).toContain('\\u2028\\u2029');
  });

  test('非 localhost callback 仍然拒绝', async () => {
    const res = await worker.fetch(
      new Request('http://localhost/auth/device?callback=' + encodeURIComponent('https://evil.example/cb')),
      env, ctx,
    );
    expect(res.status).toBe(400);
  });
});
