// KV 前缀列举的公共助手。
//
// KVNamespace.list 单次最多返回 1000 个 key，超出部分通过 cursor 分页。
// 直接 `const { keys } = await kv.list({ prefix })` 只拿到第一页，超过 1000 条
// 会**静默截断**：图库、页面列表、后台统计看起来「丢了数据」，且随数据量增长才出现。
//
// 用法：`const keys = await listAllKeys(env.STATS, 'page:');`（返回 [{ name, metadata }]）
export async function listAllKeys(kv, prefix, { limit = 1000 } = {}) {
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor, limit });
    out.push(...(page.keys ?? []));
    // 防御 list_complete 异常：没有 cursor 就停，避免死循环
    cursor = page.list_complete ? undefined : (page.cursor || undefined);
  } while (cursor);
  return out;
}
