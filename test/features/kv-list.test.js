import { describe, test, expect } from 'vitest';
import { listAllKeys } from '../../src/kv-list.js';

// 模拟真实 KVNamespaces 的分页语义：limit 上限、cursor、list_complete
function pagedKV(names, { pageCap = 1000 } = {}) {
  return {
    async list({ prefix = '', cursor, limit = 1000 }) {
      const all = names.filter(n => n.startsWith(prefix));
      const start = cursor ? Number(String(cursor).replace('c:', '')) : 0;
      const take = Math.min(limit, pageCap);
      const slice = all.slice(start, start + take);
      const next = start + take;
      return {
        keys: slice.map(name => ({ name, metadata: null })),
        list_complete: next >= all.length,
        cursor: next < all.length ? 'c:' + next : undefined,
      };
    },
  };
}

describe('listAllKeys 分页', () => {
  test('超过 1000 条时取全量，而不是静默截断', async () => {
    const names = Array.from({ length: 2500 }, (_, i) => 'page:p' + i);
    const keys = await listAllKeys(pagedKV(names), 'page:');
    expect(keys.length).toBe(2500);
    expect(keys[2499].name).toBe('page:p2499');
  });

  test('只返回匹配前缀的 key', async () => {
    const names = ['page:a', 'user:b', 'page:c'];
    const keys = await listAllKeys(pagedKV(names), 'page:');
    expect(keys.map(k => k.name)).toEqual(['page:a', 'page:c']);
  });

  test('list_complete 缺 cursor 时停止，不会死循环', async () => {
    let calls = 0;
    const kv = {
      async list() {
        calls++;
        return { keys: [{ name: 'page:x', metadata: null }], list_complete: false, cursor: undefined };
      },
    };
    const keys = await listAllKeys(kv, 'page:');
    expect(calls).toBe(1);
    expect(keys.length).toBe(1);
  });
});
