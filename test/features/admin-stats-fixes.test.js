// 后台统计 / 登录健壮性 的回归测试（2026-11 审查新增）。
//
// 这里钉住的都是「同一份数据被算两遍」或「算漏了」的真实缺陷：
//   1. 图片访问计数从旧 `stats:` 数组迁移到新 `astat:img:` 定长行之后，
//      批量读取把「同一张图的新旧两个 key」相加 —— 旧 key 不删，于是双计。
//   2. /admin/r2-stats 的 reads 先把旧 `stats:` 前缀累加一遍，再加一个
//      「已含旧前缀」的汇总 —— 旧计数被算了两次。
//   3. 后台图库的 views 只读旧 `stats:` 前缀，迁移后新访问一次也读不到，
//      排序「访问最多」和列表上的「N 次」全部失真。
//   4. D1 用量月度总额只用 30 天窗口内的天数 —— 31 天的月份在 31 号打开
//      面板时，1 号那天凭空少掉，与额度卡片（按月累加）对不上。
//   5. 管理员登录把请求体当对象用：JSON `null` / 数组字段会抛 TypeError → 500。
import { describe, test, expect } from 'vitest';
import { createEnv, createD1, createRequest } from '../helpers/mock-env.js';
import { createD1Kv } from '../../src/kv-d1.js';
import {
  recordAccess, readAccessStats, readAllAccessStats, sumAccessStats,
} from '../../src/admin/access-stats.js';
import { handleR2DetailedStats, handleD1Stats } from '../../src/admin/stats.js';
import { readImageIndex } from '../../src/admin/image-index.js';
import { handleAdminLogin } from '../../src/admin/auth.js';

const imgReq = (url = 'http://localhost/a.jpg', country = 'US') =>
  new Request(url, { headers: { 'CF-Connecting-IP': '1.2.3.4', 'CF-IPCountry': country } });

describe('访问计数的迁移口径：新旧 key 不能相加', () => {
  test('同一张图迁移后，批量读取不把旧计数再算一遍', async () => {
    const env = createEnv();
    // 迁移前：旧数组行记了 5 次
    await env.STATS.put('stats:moved.jpg', JSON.stringify([{ ip: '1', country: 'US', ts: 1 }]), {
      metadata: { count: 5, lastAccess: 10 },
    });

    // 迁移后一次访问：recordAccess 从旧计数接着累加，新 key 的 count = 6
    await recordAccess(env.STATS, 'img', 'moved.jpg', imgReq());
    expect((await readAccessStats(env.STATS, 'img', 'moved.jpg')).count).toBe(6);

    // 批量读（后台图库 / 概览用的就是它）：同一张图只能有一个数字
    const all = await readAllAccessStats(env.STATS, 'img');
    expect(all['moved.jpg'].count).toBe(6);      // 旧实现在这里给 11（6 + 旧 5）
    expect(await sumAccessStats(env.STATS, 'img')).toBe(6);
  });

  test('只有旧 key、还没迁移的图仍然算进去', async () => {
    const env = createEnv();
    await env.STATS.put('stats:only-legacy.jpg', JSON.stringify([]), {
      metadata: { count: 4, lastAccess: 7 },
    });
    const all = await readAllAccessStats(env.STATS, 'img');
    expect(all['only-legacy.jpg'].count).toBe(4);
    expect(all['only-legacy.jpg'].lastAccess).toBe(7);
  });
});

describe('/admin/r2-stats 的 reads 汇总', () => {
  test('旧 key 不被重复累加（迁移行 + 未迁移行）', async () => {
    const env = createEnv();
    await env.STATS.put('stats:moved.jpg', JSON.stringify([]), { metadata: { count: 5 } });
    await recordAccess(env.STATS, 'img', 'moved.jpg', imgReq());     // astat = 6
    await env.STATS.put('stats:legacy.jpg', JSON.stringify([]), { metadata: { count: 4 } }); // 未迁移

    const d = await (await handleR2DetailedStats(env)).json();
    // 6（迁移行，已含旧的 5）+ 4（未迁移）= 10
    // 旧实现：5 + 4（自己扫旧前缀）+ 11（汇总里又加了一次旧 5）= 24
    expect(d.reads).toBe(10);
  });
});

describe('后台图库的 views 来源', () => {
  test('D1 路径读新计数行 astat:img:（迁移后不再恒为旧值）', async () => {
    const d1 = createD1();
    const pending = [];
    const env = createEnv({ DB: d1 });
    env.STATS = createD1Kv(d1, { waitUntil: p => pending.push(p) });
    const drain = async () => {
      for (let i = 0; i < 20 && pending.length; i++) await Promise.all(pending.splice(0));
    };

    await env.STATS.put('imgmeta:a.jpg', JSON.stringify({ size: 512, uploadedAt: 1000 }), {
      metadata: { owner: 'alice', isPublic: true },
    });
    await env.STATS.put('stats:a.jpg', JSON.stringify([]), { metadata: { count: 3 } });
    // 迁移后：新行 count 已包含旧的 3
    await env.STATS.put('astat:img:a.jpg', '5', { metadata: { count: 5 } });
    await drain();

    const idx = await readImageIndex(env);
    const item = idx.items.find(i => i.key === 'a.jpg');
    expect(item.views).toBe(5);   // 旧实现只看 stats: → 3
  });

  test('KV 回退路径同样读新计数行', async () => {
    const env = createEnv();
    await env.STATS.put('imgmeta:b.jpg', JSON.stringify({ size: 1, uploadedAt: 1 }), {
      metadata: { owner: 'bob', isPublic: true },
    });
    await env.STATS.put('stats:b.jpg', JSON.stringify([]), { metadata: { count: 2 } });
    await env.STATS.put('astat:img:b.jpg', '9', { metadata: { count: 9 } });

    const idx = await readImageIndex(env);
    expect(idx.items.find(i => i.key === 'b.jpg').views).toBe(9);
  });
});

describe('D1 用量趋势：本月总额必须覆盖整月', () => {
  test('31 号打开面板时，1 号那天不能从月度总额里消失', async () => {
    const env = createEnv({ CF_API_TOKEN: 't', CF_ACCOUNT_ID: 'a', CF_D1_DB_ID: 'd' });
    const origNow = Date.now;
    const origFetch = global.fetch;
    const now = Date.parse('2026-03-31T12:00:00Z');
    Date.now = () => now;

    let asked = null;
    global.fetch = async (_url, init) => {
      asked = JSON.parse(init.body).variables;
      return new Response(JSON.stringify({
        data: { viewer: { accounts: [{
          d1AnalyticsAdaptiveGroups: [
            { dimensions: { date: '2026-03-01' }, sum: { rowsRead: 100, rowsWritten: 10 } },
            { dimensions: { date: '2026-03-02' }, sum: { rowsRead: 200, rowsWritten: 20 } },
            { dimensions: { date: '2026-03-31' }, sum: { rowsRead: 300, rowsWritten: 30 } },
          ],
        }] } },
      }), { status: 200 });
    };

    try {
      const d = await (await handleD1Stats(env)).json();
      // 窗口起点是 03-02（今天 - 29 天），但月度总额要按整月取
      expect(asked.s).toBe('2026-03-01');
      expect(d.usage.month.rowsRead).toBe(600);
      expect(d.usage.month.rowsWritten).toBe(60);
      // 趋势线本身仍是 30 天，最后一个点是今天
      expect(d.usage.days).toHaveLength(30);
      expect(d.usage.days[29].day).toBe('2026-03-31');
    } finally {
      Date.now = origNow;
      global.fetch = origFetch;
    }
  });
});

describe('管理员登录的输入健壮性', () => {
  const post = (body) => createRequest('POST', 'http://localhost/admin/login', { body });

  test('请求体是 JSON null 时返回 4xx，不是 500', async () => {
    const env = createEnv();
    const res = await handleAdminLogin(post('null'), env);
    expect(res.status).toBe(400);
  });

  test('username / password 不是字符串时返回 401，不是 500', async () => {
    const env = createEnv();
    const res = await handleAdminLogin(post({ username: [], password: [] }), env);
    expect(res.status).toBe(401);
  });

  test('正确凭证仍然登录成功（守卫不误伤正常路径）', async () => {
    const env = createEnv();
    const res = await handleAdminLogin(post({
      username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD,
    }), env);
    expect(res.status).toBe(200);
    expect((await res.json()).token).toBeTypeOf('string');
  });
});

// ── 旧数组形态（无 metadata）的批量口径 ─────────────────────────────────────────
//
// 迁移前的 `stats:` / `pstats:` / `prstats:` 是 JSON 数组、没有 metadata。
// 单条读（readAccessStats）会数数组长度；批量读却只看 metadata.count ——
// 没 migration 过的对象在后台列表里一律显示 0 次访问，概览的 reads 也少算。
describe('旧数组形态的批量口径', () => {
  const seedArrayOnly = (env, prefix, id, n) => env.STATS.put(
    `${prefix}${id}`,
    JSON.stringify(Array.from({ length: n }, (_, i) => ({ ip: `1.0.0.${i}`, country: 'CN', ts: 1000 - i }))),
  );

  test('批量读取要把旧数组的访问次数数进去，而不是当成 0', async () => {
    const env = createEnv();
    await seedArrayOnly(env, 'stats:', 'array-only.jpg', 3);
    // 单条读一直是对的
    expect((await readAccessStats(env.STATS, 'img', 'array-only.jpg')).count).toBe(3);
    // 批量读（后台列表 / 概览）旧实现给 0
    expect((await readAllAccessStats(env.STATS, 'img'))['array-only.jpg'].count).toBe(3);
    expect(await sumAccessStats(env.STATS, 'img')).toBe(3);
  });

  test('没有 getMany 的 KV 回滚实现同样数得出来', async () => {
    const env = createEnv();
    await seedArrayOnly(env, 'stats:', 'no-batch.jpg', 2);
    const kv = { ...env.STATS };
    delete kv.getMany;
    expect((await readAllAccessStats(kv, 'img'))['no-batch.jpg'].count).toBe(2);
  });
});
