import { describe, test, expect } from 'vitest';
import { createToken, verifyToken } from '../../src/admin/auth.js';

// 令牌载荷用 base64(JSON) 编码；btoa 只接受 Latin-1，非 ASCII 会抛
// InvalidCharacterError。当前载荷都是 ASCII，这里锁住「将来加中文也能用」。
describe('token base64 编码', () => {
  test('非 ASCII 载荷可签发与校验', async () => {
    const token = await createToken({ type: 'admin', username: '管理员' }, 60_000, 'secret');
    const payload = await verifyToken(token, 'secret');
    expect(payload?.username).toBe('管理员');
  });

  test('纯 ASCII 载荷仍解码出合法 JSON（旧令牌不受影响）', async () => {
    const token = await createToken({ type: 'admin' }, 60_000, 'secret');
    const b64 = token.slice(0, token.lastIndexOf('.'));
    const payload = JSON.parse(atob(b64));
    expect(payload.type).toBe('admin');
    expect(payload.exp - payload.iat).toBe(60_000);
  });
});
