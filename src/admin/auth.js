const ADMIN_TOKEN_TTL = 24 * 60 * 60 * 1000;
const USER_TOKEN_TTL  = 7 * 24 * 60 * 60 * 1000; // 7 days
export const REMEMBER_TOKEN_TTL = 30 * 24 * 60 * 60 * 1000; // "记住我" 30 天

// ── Admin login ──────────────────────────────────────────────────────────────

export async function handleAdminLogin(request, env) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD || !env.TOKEN_SECRET) {
    return Response.json({ error: 'Admin not configured' }, { status: 503 });
  }
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  // `null` / 字符串 / 数组都是合法 JSON，但不是凭证对象：直接判为无效请求，
  // 而不是在下面读 body.username 时抛 TypeError（那是 500，不是 401）。
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const ok = timingSafeEqual(body.username ?? '', env.ADMIN_USERNAME)
           & timingSafeEqual(body.password  ?? '', env.ADMIN_PASSWORD);
  if (!ok) return Response.json({ error: 'Invalid credentials' }, { status: 401 });

  const ttl = body.remember ? REMEMBER_TOKEN_TTL : ADMIN_TOKEN_TTL;
  const token = await createToken({ type: 'admin' }, ttl, env.TOKEN_SECRET);
  return Response.json({ token, username: env.ADMIN_USERNAME });
}

export async function verifyAdminToken(request, env) {
  if (!env.TOKEN_SECRET) return false;
  const raw = bearerToken(request);
  if (!raw) return false;
  const payload = await verifyToken(raw, env.TOKEN_SECRET);
  return payload?.type === 'admin';
}

// ── Shared crypto helpers (exported for user-auth.js) ────────────────────────

// btoa 只接受 Latin-1：payload 里一旦有非 ASCII 字符（例如 ADMIN_USERNAME 是中文），
// 登录会直接抛 InvalidCharacterError → 500，且没有任何可用的管理员令牌。
// 统一按 UTF-8 编码成字节再 base64；纯 ASCII 时与旧格式逐字节相同，旧令牌不受影响。
function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function b64decode(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function createToken(payload, ttl, secret) {
  const full = { ...payload, iat: Date.now(), exp: Date.now() + ttl };
  const b64  = b64encode(JSON.stringify(full));
  const sig  = await hmacSign(b64, secret);
  return b64 + '.' + sig;
}

export async function verifyToken(token, secret) {
  const dot = token.lastIndexOf('.');
  if (dot < 1) return null;
  const b64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  try {
    const expected = await hmacSign(b64, secret);
    if (!timingSafeEqual(sig, expected)) return null;
    const payload = JSON.parse(b64decode(b64));
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch { return null; }
}

export async function hmacSign(data, secret) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

export function timingSafeEqual(a, b) {
  // 非字符串（数组 / 对象 / null，典型来源是未校验的 JSON 请求体）一律判为不相等：
  // 它们没有 charCodeAt，循环会抛 TypeError → 500；也绝不能 String() 强转
  // （`["admin"]` 会被转成 "admin"，反而成了绕过）。
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) diff |= (a.charCodeAt(i) ?? 0) ^ (b.charCodeAt(i) ?? 0);
  return diff === 0;
}

export function bearerToken(request) {
  const h = request.headers.get('Authorization') ?? '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}
