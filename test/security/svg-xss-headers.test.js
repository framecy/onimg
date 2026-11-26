import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { handleGet } from '../../src/get.js';
import { createEnv } from '../helpers/mock-env.js';

// SVG 是可执行文档：直接打开 /x.svg 时 <script> 会在本站源运行，能读 localStorage
// 里的登录令牌。修复是给图片响应加 CSP sandbox + nosniff。
function fakeCaches() {
  const store = new Map();
  return {
    default: {
      async match(req) { return store.get(req.url)?.clone(); },
      async put(req, res) { store.set(req.url, res.clone()); },
      async delete(req) { store.delete(req.url); },
    },
  };
}

function makeCtx() {
  const pending = [];
  return { ctx: { waitUntil(p) { pending.push(p); } }, drain: () => Promise.all(pending) };
}

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(document.domain)</script></svg>';

let originalCaches;
beforeEach(() => {
  originalCaches = globalThis.caches;
  globalThis.caches = fakeCaches();
});
afterEach(() => {
  if (originalCaches === undefined) delete globalThis.caches;
  else globalThis.caches = originalCaches;
});

describe('图片响应的安全头（SVG 同源 XSS）', () => {
  test('回源的 SVG 带 CSP sandbox 与 nosniff', async () => {
    const env = createEnv();
    await env.BUCKET.put('x.svg', SVG, { httpMetadata: { contentType: 'image/svg+xml' } });
    const { ctx, drain } = makeCtx();

    const res = await handleGet(env, ctx, 'x.svg', new Request('http://localhost/x.svg'));
    await drain();

    const csp = res.headers.get('Content-Security-Policy') || '';
    expect(csp).toContain('sandbox');
    expect(csp).toContain("default-src 'none'");
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    // 内容本身照常返回（<img> 内联展示不受影响）
    expect(await res.text()).toBe(SVG);
  });

  test('边缘缓存命中时同样带安全头（旧副本也没有缺口）', async () => {
    const env = createEnv();
    await env.BUCKET.put('y.svg', SVG, { httpMetadata: { contentType: 'image/svg+xml' } });
    const { ctx, drain } = makeCtx();
    const url = 'http://localhost/y.svg';

    await handleGet(env, ctx, 'y.svg', new Request(url));
    await drain();
    const hit = await handleGet(env, ctx, 'y.svg', new Request(url));
    await drain();

    expect(hit.headers.get('X-Cache')).toBe('HIT');
    expect(hit.headers.get('Content-Security-Policy') || '').toContain('sandbox');
    expect(hit.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  test('普通位图也带 nosniff（不影响正常图片展示）', async () => {
    const env = createEnv();
    await env.BUCKET.put('z.png', new Uint8Array([1, 2, 3]), { httpMetadata: { contentType: 'image/png' } });
    const { ctx, drain } = makeCtx();
    const res = await handleGet(env, ctx, 'z.png', new Request('http://localhost/z.png'));
    await drain();
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Content-Type')).toBe('image/png');
  });
});
