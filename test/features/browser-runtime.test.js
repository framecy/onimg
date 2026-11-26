// 浏览器端运行时回归测试 —— 把产物里的主 <script> 真的跑起来（node:vm + 最小 DOM 桩）。
//
// 为什么需要它：其它测试要么直接调 handler，要么对渲染出的 HTML 做字符串断言。但用户数据
// 是在**浏览器里**被拼进 innerHTML 的（fetch 回来的 owner / name / tags），这类拼接错误
// 在 Node 端完全看不见：
//   · 未转义的 owner 会被当成 HTML 元素插进 DOM（XSS）—— 源码里的 `\${esc(x)}` 看起来
//     完全正常，只有把脚本跑起来、喂一份恶意数据、再读回 innerHTML 才能发现；
//   · localStorage 里的坏 JSON 会让整段内联脚本抛错 —— 页面 HTTP 200、按钮却全失效，
//     表现和「浏览器端语法错误」一样，但 node --check 与 render-smoke 都抓不到；
//   · 「删除失败却当成成功」这类逻辑错，只有真调一次 fetch 才能确认。
// 所以这里用 node:vm 执行内联脚本，用桩元素记录 innerHTML / textContent / 事件监听，
// 断言的是**运行时行为**而不是源码字符串。
import { describe, test, expect } from 'vitest';
import vm from 'node:vm';
import { renderPage } from '../../src/page.js';
import { renderAdminPage } from '../../src/admin-page.js';

// ── 最小 DOM 桩 ────────────────────────────────────────────────────────────────

function extractScripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .map(m => ({ attrs: m[1] || '', body: m[2] }));
}

// 主脚本 = 最长的那块（页面逻辑），排除 type="text/plain" 的数据块
function mainScript(html) {
  const blocks = extractScripts(html).filter(b => !/type\s*=\s*["']text\/plain/.test(b.attrs));
  return blocks.sort((a, b) => b.body.length - a.body.length)[0].body;
}

function makeEl(id) {
  const el = {
    id, innerHTML: '', textContent: '', value: '', checked: false, disabled: false,
    className: '', type: '', src: '', href: '', title: '', selectedIndex: -1,
    style: {}, dataset: {}, children: [], options: [], offsetWidth: 0,
    scrollHeight: 0, clientHeight: 0, scrollTop: 0, _h: new Map(),
    classList: {
      _s: new Set(),
      add(...c) { c.forEach(x => this._s.add(x)); },
      remove(...c) { c.forEach(x => this._s.delete(x)); },
      toggle(c, f) { const on = f === undefined ? !this._s.has(c) : !!f; if (on) this._s.add(c); else this._s.delete(c); return on; },
      contains(c) { return this._s.has(c); },
    },
    addEventListener(t, fn) { if (!this._h.has(t)) this._h.set(t, []); this._h.get(t).push(fn); },
    removeEventListener() {}, dispatchEvent() {},
    fire(t, ev) { (this._h.get(t) || []).forEach(f => f(ev)); },
    appendChild(c) { this.children.push(c); return c; },
    append(...c) { this.children.push(...c); },
    insertBefore(c) { this.children.push(c); return c; },
    contains() { return false; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    focus() {}, select() {}, click() {},
    setAttribute() {}, removeAttribute() {}, getAttribute() { return null; },
    getBoundingClientRect() { return { height: 0, width: 0, top: 0, left: 0 }; },
  };
  el.parentNode = { insertBefore() {}, appendChild() {}, insertAdjacentHTML() {} };
  return el;
}

// 返回 { ctx, getEl, store }：
//   ctx     —— vm 上下文（顶层 function 声明会成为它的全局，可直接调用页面函数）
//   getEl   —— 取桩元素，读 innerHTML / textContent / classList 断言渲染结果
//   store   —— localStorage 的 Map 视图
function createPageEnv({ html, storage = {}, fetchImpl, path = '/', nullIds = [] } = {}) {
  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, makeEl(id));
    return els.get(id);
  };
  const doc = {
    // nullIds：模拟「模板里已经没有这个元素了」—— 直接链式取属性就会 TypeError
    getElementById: (id) => (nullIds.includes(id) ? null : getEl(id)),
    querySelector: (s) => getEl('sel:' + s),
    querySelectorAll: () => [],
    createElement: (t) => makeEl('new:' + t),
    addEventListener() {}, removeEventListener() {},
    documentElement: { setAttribute() {}, removeAttribute() {}, getAttribute() { return null; } },
    head: { appendChild() {} },
    body: { appendChild() {} },
    visibilityState: 'visible',
  };
  const store = new Map(Object.entries(storage));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
  const ctx = {
    console, document: doc, localStorage,
    location: { origin: 'https://img.example', href: 'https://img.example' + path, pathname: path, search: '', protocol: 'https:', host: 'img.example' },
    // 浏览器里 window.origin 是标准全局；页面代码多处裸用 `origin`，vm 里要显式给
    origin: 'https://img.example',
    navigator: { clipboard: { writeText: async () => {} }, userAgent: 'node' },
    confirm: () => true, alert: () => {}, prompt: () => null,
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    URLSearchParams, URL, TextEncoder, TextDecoder, Blob, Response, Headers, Request,
    crypto: globalThis.crypto,
    CSS: { escape: (s) => s },
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    Event: class { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } },
    CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (fn) => setTimeout(fn, 0),
    fetch: fetchImpl || (async () => ({ ok: true, status: 200, json: async () => ({}) })),
  };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(mainScript(html), ctx);
  return { ctx, getEl, store };
}

const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));

// HTML 属性值解码（只覆盖 esc/escAttr/jsStr 会产出的那五个实体）
function htmlUnescape(s) {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// 一份典型「用户可控内容里混进 HTML」的载荷
const HOSTILE = '<img src=x onerror=alert(1)>';

describe('浏览器端运行时：前台脚本', () => {
  test('公共图库把 owner 当文本转义，不当作 HTML 插入', async () => {
    const env = createPageEnv({
      html: renderPage({}),
      fetchImpl: async (url) => (String(url).includes('/api/gallery')
        ? { ok: true, status: 200, json: async () => ({ items: [{ key: '123-abcdefgh.jpg', owner: HOSTILE }] }) }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    await tick();
    const html = env.getEl('pubGrid').innerHTML;
    // 修复前：owner 原样出现 → @<img src=x onerror=alert(1)> 被浏览器解析成真元素
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('@<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  test('公共图库的 onclick 用 jsStr 带引号，key 里有引号也不会突破属性边界', async () => {
    const payload = "a'); alert(1); //.jpg";
    const env = createPageEnv({
      html: renderPage({}),
      fetchImpl: async (url) => (String(url).includes('/api/gallery')
        ? { ok: true, status: 200, json: async () => ({ items: [{ key: payload, owner: null }] }) }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    await tick();
    const html = env.getEl('pubGrid').innerHTML;
    const m = html.match(/onclick="([^"]*)"/);
    expect(m).not.toBeNull();
    // 属性值按 HTML 规则解码后必须仍是一段「只有一个函数调用」的合法 JS，
    // 并且传进去的参数就是原始 key —— 引号/反斜杠没有突破字符串或属性边界。
    let got = null;
    new Function('openLb', htmlUnescape(m[1]))((k) => { got = k; });
    expect(got).toBe(payload);
  });

  test('localStorage 里的权限快照是坏 JSON 时，脚本照常跑完（不整段死掉）', () => {
    // 修复前：顶层裸 JSON.parse 抛 SyntaxError → 整段 <script> 中断，
    // 页面 200 但所有 onclick 都没注册（"按钮点不动"）
    const env = createPageEnv({ html: renderPage({}), storage: { onimg_perms: '{"canUpload":' } });
    expect(typeof env.ctx.toast).toBe('function');
    expect(typeof env.ctx.esc).toBe('function');
    // 坏值被清掉，下次启动是干净状态
    expect(env.store.has('onimg_perms')).toBe(false);
  });

  test('用户名写进用户区时做 HTML 转义', () => {
    const env = createPageEnv({
      html: renderPage({}),
      storage: { onimg_token: 'x', onimg_user: HOSTILE, onimg_perms: '{"canUpload":true}' },
    });
    const html = env.getEl('userArea').innerHTML;
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('>'+'<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

describe('浏览器端运行时：管理端脚本', () => {
  test('删除接口返回 403 时，单张删除提示失败、不谎报成功', async () => {
    const calls = [];
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin',
      fetchImpl: async (url, opts) => {
        calls.push([String(url), opts && opts.method]);
        if (String(url).startsWith('/delete/')) return { ok: false, status: 403, json: async () => ({ error: '无权限' }) };
        return { ok: true, status: 200, json: async () => ({}) };
      },
    });
    await env.ctx.deleteSingle('k.jpg');
    expect(calls).toEqual([['/delete/k.jpg', 'DELETE']]);
    // 修复前：无条件 toast('已删除')，且把图片从 allImages 里抹掉
    expect(env.getEl('toast').textContent).toContain('删除失败');
    expect(env.getEl('toast').textContent).not.toBe('已删除');
  });

  test('管理端页面表格：owner 与 slug 各按上下文转义，onclick 走 jsStr', async () => {
    const slug = "x');alert(1);//";
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin',
      fetchImpl: async (url) => (String(url).includes('/admin/pages')
        ? { ok: true, status: 200, json: async () => ({ pages: [{ slug, title: 'T', owner: HOSTILE, type: 'markdown', isPublic: true, updatedAt: Date.now(), projectId: '', groupId: '' }] }) }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    await env.ctx.loadAdminPages();
    const html = env.getEl('adminPagesBody').innerHTML;
    // 文本节点：owner 里的标签必须是实体，不能成为真元素
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    // 属性节点：href 解码后仍是一条纯路径
    expect(htmlUnescape(html.match(/<a href="([^"]*)"/)[1])).toBe('/p/' + slug);
    // onclick：解码后求值，参数原样等于 slug（引号没有突破字符串）
    const m = html.match(/onclick="(event\.stopPropagation\(\);adminEditPage\([^"]*\))"/);
    expect(m).not.toBeNull();
    let got = null;
    new Function('adminEditPage', 'event', htmlUnescape(m[1]))((s2) => { got = s2; }, { stopPropagation() {} });
    expect(got).toBe(slug);
  });

  test('访问统计模态：IP / 国家 / 城市 / 运营商与分布 key 都按文本转义', async () => {
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin',
      fetchImpl: async (url) => (String(url).includes('/admin/page-stats/')
        ? {
          ok: true, status: 200,
          json: async () => ({
            count: 3, uniqueIps: 1, lastAccess: Date.now(),
            countries: { '<b>x</b>': 2 }, ips: { '<i>ip</i>': 2 },
            accesses: [{ ts: Date.now(), ip: HOSTILE, country: '<b>CN</b>', city: '<i>c</i>', region: 'r', org: '<u>o</u>' }],
          }),
        }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    await env.ctx.openPageStatsModal('s', 't');
    const log = env.getEl('psmLogBody').innerHTML;
    expect(log).not.toContain('<img src=x');
    expect(log).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(log).toContain('&lt;b&gt;CN&lt;/b&gt;');
    expect(log).toContain('&lt;u&gt;o&lt;/u&gt;');
    // 分布图的 key 也是同一批来源数据
    expect(env.getEl('psmCountryBars').innerHTML).not.toContain('<b>x</b>');
    expect(env.getEl('psmIpBars').innerHTML).not.toContain('<i>ip</i>');
  });

  test('刷新额度：模板里已移除的元素不会中断后面的 D1 用量渲染', async () => {
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin', nullIds: ['cfDay', 'cfMonth'],
      fetchImpl: async (url) => (String(url).includes('/admin/cf-quota')
        ? {
          ok: true, status: 200,
          json: async () => ({
            source: 'cf-api',
            workers: { reqToday: 10, limit: 100000 },
            r2: { storageBytes: 1024, storageLimitBytes: 10000000000, classAMonth: 1, classALimit: 1000000, classBMonth: 1, classBLimit: 10000000 },
            d1: { rowsReadToday: 5, rowsReadMonth: 50, rowsReadDaily: 100000, rowsWrittenToday: 2, rowsWrittenMonth: 20, rowsWrittenDaily: 100000 },
            day: '2026-01-01', month: '2026-01',
          }),
        }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    await env.ctx.loadCfQuota();
    // 修复前：getElementById('cfDay') 返回 null → TypeError 被 catch 吞掉，
    // 紧跟其后的 renderD1Usage() 不执行，D1 用量一栏永远是 '—'
    expect(env.getEl('d1ReadVal').textContent).toBe('5');
    expect(env.getEl('d1WriteVal').textContent).toBe('2');
  });

  test('用户表：username 按文本转义，onclick 走 jsStr', async () => {
    const username = "a<i>b</i>'x');alert(1);//";
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin',
      fetchImpl: async (url) => (String(url).includes('/admin/users')
        ? {
          ok: true, status: 200,
          json: async () => ({
            users: [{
              username, isAdmin: false, disabled: false, quota: null,
              permissions: { canUpload: true, canDelete: false, canEdit: false, apiAccess: 'off', dailyUploadLimit: -1, maxTotalUploads: -1 },
            }],
          }),
        }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    await env.ctx.loadUsers();
    const html = env.getEl('usersBody').innerHTML;
    // 文本节点：username 里的标签是实体
    expect(html).not.toContain('<i>b</i>');
    expect(html).toContain('&lt;i&gt;b&lt;/i&gt;');
    // onclick：解码后求值，openEditUser 拿到的仍是完整用户名
    const m = html.match(/onclick="openEditUser\(([^"]*)\)"/);
    expect(m).not.toBeNull();
    let got = null;
    new Function('openEditUser', 'openEditUser(' + htmlUnescape(m[1]) + ')')((u2) => { got = u2; });
    expect(got).toBe(username);
  });

  test('批量删除部分失败时，失败的那几张仍留在列表里', async () => {
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin',
      fetchImpl: async (url) => {
        const u = String(url);
        if (u.startsWith('/admin/all-image-stats')) return { ok: true, status: 200, json: async () => ({ stats: {} }) };
        if (u.startsWith('/list?')) {
          return { ok: true, status: 200, json: async () => ({ items: [{ key: 'good.jpg' }, { key: 'bad.jpg' }], total: 2 }) };
        }
        if (u === '/delete/good.jpg') return { ok: true, status: 200, json: async () => ({ trashed: 'good.jpg' }) };
        if (u === '/delete/bad.jpg') return { ok: false, status: 403, json: async () => ({ error: '无权限' }) };
        return { ok: true, status: 200, json: async () => ({}) };
      },
    });
    await env.ctx.loadGallery(true);
    env.ctx.toggleSel('good.jpg');
    env.ctx.toggleSel('bad.jpg');
    env.getEl('bulkDeleteBtn').fire('click');
    await tick();

    // 修复前：无条件按 selected 过滤，bad.jpg 也被抹掉（刷新后又回来）
    const grid = env.getEl('galleryGrid').innerHTML;
    expect(grid).not.toContain('good.jpg');
    expect(grid).toContain('bad.jpg');
    expect(env.getEl('toast').textContent).toContain('1 成功');
    expect(env.getEl('toast').textContent).toContain('1 失败');
  });

  test('删除接口返回 403 时，灯箱删除不关灯箱', async () => {
    const env = createPageEnv({
      html: renderAdminPage({}), path: '/admin',
      fetchImpl: async (url) => (String(url).startsWith('/delete/')
        ? { ok: false, status: 403, json: async () => ({ error: '无权限' }) }
        : { ok: true, status: 200, json: async () => ({}) }),
    });
    const lb = env.getEl('lightbox');
    lb.classList.add('show');
    env.getEl('lbDelete').fire('click');
    await tick();
    expect(env.getEl('toast').textContent).toContain('删除失败');
    expect(lb.classList.contains('show')).toBe(true);
  });
});
