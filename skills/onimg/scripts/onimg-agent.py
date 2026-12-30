#!/usr/bin/env python3
"""onimg-agent —— Onimg 的非交互 CLI（给 Agent / Skill 用）。

和 ~/.local/bin/onimg（交互式菜单，给人用）共用同一份配置与 token：
  ~/.config/onimg/config   ONIMG_URL=<服务器地址>
  ~/.config/onimg/token    JWT（600 权限）
  ~/.config/onimg/apikey   长期 API Key（600 权限，只有本脚本读，绑定服务器地址）

`onimg-agent mcp` 以本地 stdio MCP 服务器运行，工具背后就是这些子命令。

设计约束（改这个文件前先读）：
  · 只用 Python 3 标准库，单文件分发，不做版本依赖。
  · 默认人类可读输出；加 --json 输出机器可解析的 JSON，退出码见 EXIT_*。
  · token 永远不打印、不写进日志；只读授权(scope=read)拿到的 token 服务端会
    拒绝一切写操作，客户端不再重复判断。
  · 删除类操作默认 dry-run，必须显式 --yes 才执行。
"""

import os, sys, json, time, base64, argparse, mimetypes, webbrowser, threading, re
import urllib.request, urllib.parse, urllib.error, http.server, http.client, socket, zipfile, tempfile
import getpass, shutil, subprocess
from concurrent.futures import ThreadPoolExecutor

AGENT_VERSION = '1.5.1'

EXIT_OK, EXIT_ERR, EXIT_USAGE, EXIT_AUTH, EXIT_PARTIAL = 0, 1, 2, 3, 4

_cfg_dir = os.path.join(os.environ.get('XDG_CONFIG_HOME', os.path.expanduser('~/.config')), 'onimg')
CONFIG_FILE = os.path.join(_cfg_dir, 'config')
TOKEN_FILE = os.path.join(_cfg_dir, 'token')
KEY_FILE = os.path.join(_cfg_dir, 'apikey')
API_KEY_PREFIX = 'oik_'
DEFAULT_URL = 'https://img.diswant.space'


# ── 配置 / token ─────────────────────────────────────────────────────────────

def load_config():
    cfg = {'ONIMG_URL': DEFAULT_URL}
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE) as f:
            for line in f:
                line = line.strip()
                if '=' in line and not line.startswith('#'):
                    k, v = line.split('=', 1)
                    cfg[k.strip()] = v.strip().strip('"\'')
    if os.environ.get('ONIMG_URL'):
        cfg['ONIMG_URL'] = os.environ['ONIMG_URL']
    cfg['ONIMG_URL'] = cfg['ONIMG_URL'].rstrip('/')
    return cfg


def save_config(cfg):
    os.makedirs(_cfg_dir, mode=0o700, exist_ok=True)
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        f.write('ONIMG_URL=%s\n' % cfg['ONIMG_URL'])


def load_api_key():
    """读本机保存的 API Key。Key 长期有效，只发给保存时的那台服务器 ——
    ONIMG_URL 被改到别处时当作没有，避免把它带给陌生地址。"""
    try:
        with open(KEY_FILE, encoding='utf-8') as f:
            server, _, key = f.read().strip().partition('\n')
    except OSError:
        return ''
    return key.strip() if server == load_config()['ONIMG_URL'] else ''


def load_token():
    """优先级：环境变量 ONIMG_TOKEN（可以是 API Key）> 本机 API Key > 浏览器授权 token。"""
    if os.environ.get('ONIMG_TOKEN'):
        return os.environ['ONIMG_TOKEN'].strip()
    key = load_api_key()
    if key:
        return key
    if not os.path.exists(TOKEN_FILE):
        return ''
    with open(TOKEN_FILE, encoding='utf-8') as f:
        return f.read().strip()


def _write_private(path, text):
    os.makedirs(_cfg_dir, mode=0o700, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(text)


def save_token(token):
    _write_private(TOKEN_FILE, token)


def token_claims(token):
    """解析 JWT payload（不验签，只用来显示账号 / 到期 / scope）。"""
    try:
        seg = token.split('.')[0]
        seg += '=' * (-len(seg) % 4)
        return json.loads(base64.urlsafe_b64decode(seg))
    except Exception:
        return {}


# ── HTTP ─────────────────────────────────────────────────────────────────────

# 重试策略：只在「网络抖动」和「服务端临时错误」上重试。
# 线上实测：对 Cloudflare 连续请求时会偶发 SSL UNEXPECTED_EOF / IncompleteRead
# （同一个 URL 三次里坏一次），重试一次就好。4xx 一律不重试 —— 401/403/404 重试
# 只会把错误放大成更长的等待。
# 单次请求超时（秒）。线上实测：对 Cloudflare 偶发 30s+ 的挂起，把超时压到
# 20s 让坏连接尽快失败并重试，比「等 60 秒再重试」快得多。
TIMEOUT = 20

RETRY_STATUS = {408, 429, 500, 502, 503, 504}
RETRY_ATTEMPTS = 3
RETRY_BACKOFF = (0.6, 1.8)


def _retryable(exc):
    if isinstance(exc, urllib.error.HTTPError):
        return exc.code in RETRY_STATUS
    if isinstance(exc, urllib.error.URLError):
        return True
    if isinstance(exc, http.client.HTTPException):   # IncompleteRead / BadStatusLine …
        return True
    return isinstance(exc, (TimeoutError, ConnectionError))


class ApiError(Exception):
    def __init__(self, status, body, path=''):
        self.status, self.body, self.path = status, body, path
        msg = body.get('error') if isinstance(body, dict) else (body or '')
        super().__init__('%s %s' % (status, msg or path))


def api(method, path, body=None, raw=None, headers=None, base=None, token=None):
    base = base or load_config()['ONIMG_URL']
    tok = load_token() if token is None else token
    url = base + path
    hdrs = {'User-Agent': 'onimg-agent/1.0'}
    if tok:
        hdrs['Authorization'] = 'Bearer ' + tok
    if headers:
        hdrs.update(headers)
    data = None
    if raw is not None:
        data = raw
    elif body is not None:
        data = json.dumps(body).encode()
        hdrs['Content-Type'] = 'application/json'
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    for attempt in range(RETRY_ATTEMPTS):
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                payload = r.read()
                ctype = r.headers.get('Content-Type', '')
                if 'application/json' in ctype:
                    return json.loads(payload.decode() or '{}')
                return payload
        except urllib.error.HTTPError as e:
            body = e.read()
            try:
                parsed = json.loads(body.decode() or '{}')
            except Exception:
                parsed = {'error': body.decode('utf-8', 'replace')[:300]}
            if _retryable(e) and attempt < RETRY_ATTEMPTS - 1:
                time.sleep(RETRY_BACKOFF[min(attempt, len(RETRY_BACKOFF) - 1)])
                continue
            raise ApiError(e.code, parsed, path)
        except Exception as e:  # 网络层：超时 / 断连 / 半包
            if _retryable(e) and attempt < RETRY_ATTEMPTS - 1:
                time.sleep(RETRY_BACKOFF[min(attempt, len(RETRY_BACKOFF) - 1)])
                continue
            raise ApiError(0, {'error': '%s: %s' % (type(e).__name__, e)}, path)


def api_form(path, fields, files):
    """multipart/form-data 上传（原型 ZIP）。纯标准库实现。"""
    boundary = '----onimgagent%d' % int(time.time() * 1000)
    body = bytearray()
    for k, v in fields.items():
        if v is None:
            continue
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (boundary, k, v)).encode()
    for k, (filename, data, ctype) in files.items():
        body += ('--%s\r\nContent-Disposition: form-data; name="%s"; filename="%s"\r\nContent-Type: %s\r\n\r\n'
                 % (boundary, k, filename, ctype)).encode()
        body += data
        body += b'\r\n'
    body += ('--%s--\r\n' % boundary).encode()
    return api('POST', path, raw=bytes(body), headers={'Content-Type': 'multipart/form-data; boundary=' + boundary})


def download(url, dest, use_auth=True):
    """下载到本地文件。

    use_auth=False 时不带 Authorization：公共图片 / 公共原型走 Cloudflare 边缘缓存，
    又快又稳；带上 token 反而会被判定为「私有请求」绕过缓存，每次都回源。
    线上实测（本机链路很差的时段）：同一张图不带 token 2.6s 成功、带 token 15s 超时。
    需要鉴权的资源由调用方传 True，或在 401/403 后用 True 重试一次。
    """
    hdrs = {'User-Agent': 'onimg-agent/1.0'}
    tok = load_token() if use_auth else ''
    if tok:
        hdrs['Authorization'] = 'Bearer ' + tok
    req = urllib.request.Request(url, headers=hdrs)
    os.makedirs(os.path.dirname(dest) or '.', exist_ok=True)
    for attempt in range(RETRY_ATTEMPTS):
        try:
            with urllib.request.urlopen(req, timeout=max(TIMEOUT, 30)) as r, open(dest, 'wb') as f:
                total = 0
                while True:
                    chunk = r.read(65536)
                    if not chunk:
                        break
                    f.write(chunk)
                    total += len(chunk)
            return total
        except urllib.error.HTTPError as e:
            # 没带 token 被拒（私有资源）→ 带 token 再试一次，这条对调用方透明。
            if e.code in (401, 403) and not use_auth and load_token():
                return download(url, dest, use_auth=True)
            # 原型文件走的是 /proto/... 路由，返回的是纯文本而不是 JSON；
            # 统一成 ApiError，调用方才能按 401/403 翻译成授权错误，
            # 而不是抛出一整屏 Traceback。
            body = e.read()
            try:
                parsed = json.loads(body.decode() or '{}')
            except Exception:
                parsed = {'error': body.decode('utf-8', 'replace')[:200]}
            if _retryable(e) and attempt < RETRY_ATTEMPTS - 1:
                time.sleep(RETRY_BACKOFF[min(attempt, len(RETRY_BACKOFF) - 1)])
                continue
            raise ApiError(e.code, parsed, url)
        except Exception as e:
            # 半包会留下一个截断的文件：重试前必须删掉，否则最终得到一个
            # 「看起来拉成功了」的坏文件。这是最危险的一种失败。
            try: os.path.exists(dest) and os.unlink(dest)
            except Exception: pass
            if _retryable(e) and attempt < RETRY_ATTEMPTS - 1:
                time.sleep(RETRY_BACKOFF[min(attempt, len(RETRY_BACKOFF) - 1)])
                continue
            raise ApiError(0, {'error': '%s: %s' % (type(e).__name__, e)}, url)


# ── 输出 ─────────────────────────────────────────────────────────────────────

def emit(args, data=None, lines=None, code=EXIT_OK):
    if args.json:
        print(json.dumps(data if data is not None else {'ok': code == EXIT_OK}, ensure_ascii=False, indent=2))
    else:
        for ln in (lines or []):
            print(ln)
    sys.exit(code)


def fail(args, msg, code=EXIT_ERR, extra=None):
    if args.json:
        payload = {'ok': False, 'error': msg}
        if extra:
            payload.update(extra)
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        sys.stderr.write('错误: %s\n' % msg)
    sys.exit(code)


def translate_error(e, args):
    """把 ApiError 翻译成稳定退出码。401/403 分开，Agent 才能决定是重新授权还是换账号。"""
    if e.status == 401:
        if load_token().startswith(API_KEY_PREFIX):
            fail(args, 'API Key 无效、已吊销，或账号的 Agent 访问已关闭。请让账号主人在网页端确认，需要时重新创建后执行 auth key', EXIT_AUTH, {'status': 401})
        fail(args, '未登录或 token 已过期，请先执行 auth login', EXIT_AUTH, {'status': 401})
    if e.status == 403 and isinstance(e.body, dict) and e.body.get('code') == 'read_only_scope':
        if load_token().startswith(API_KEY_PREFIX):
            fail(args, '当前 API Key 是只读的，不能执行写操作；需要写权限请在网页端创建读写 Key，再执行 auth key', EXIT_AUTH)
        fail(args, '当前是只读授权，不能执行写操作；需要写权限请重新执行 auth login --scope write', EXIT_AUTH)
    if e.status == 403 and isinstance(e.body, dict) and e.body.get('code') == 'agent_access_denied':
        fail(args, '该账号未开放 Agent 访问，请联系管理员在后台开启', EXIT_AUTH)
    if e.status in (401, 403):
        fail(args, str(e) or '无权访问', EXIT_AUTH)
    fail(args, str(e) or '请求失败')


def guard(fn, args):
    try:
        return fn()
    except ApiError as e:
        translate_error(e, args)


# ── 账号 ─────────────────────────────────────────────────────────────────────

class _CallbackHandler(http.server.BaseHTTPRequestHandler):
    token = None

    def do_GET(self):
        q = urllib.parse.urlparse(self.path).query
        params = urllib.parse.parse_qs(q)
        _CallbackHandler.token = (params.get('token') or [''])[0]
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write('<meta charset=utf-8><p style="font-family:system-ui">授权成功，可以关闭此窗口。</p>'.encode())

    def log_message(self, *a):
        pass


def cmd_auth(args):
    if args.action == 'logout':
        for path in (TOKEN_FILE, KEY_FILE):
            if os.path.exists(path):
                os.remove(path)
        emit(args, {'ok': True}, ['已退出登录（本机凭证已删除；API Key 本身要在网页端吊销）'])

    if args.action == 'key':
        cfg = load_config()
        base = args.url.rstrip('/') if args.url else cfg['ONIMG_URL']
        # 不接受命令行参数传 Key：会留在 shell 历史和进程列表里
        if sys.stdin.isatty():
            key = getpass.getpass('粘贴 API Key（输入不回显）：').strip()
        else:
            key = sys.stdin.readline().strip()
        if not key.startswith(API_KEY_PREFIX):
            fail(args, '这不是 Onimg 的 API Key（应以 %s 开头）' % API_KEY_PREFIX, EXIT_USAGE)
        try:
            who = api('GET', '/auth/whoami', base=base, token=key)
        except ApiError as e:
            if e.status == 401:
                fail(args, 'API Key 无效、已吊销，或账号的 Agent 访问已关闭', EXIT_AUTH)
            raise
        if not isinstance(who, dict) or not who.get('username'):
            fail(args, '%s 不支持 API Key（服务端版本较旧）' % base)
        if args.url:
            cfg['ONIMG_URL'] = base
            save_config(cfg)
        _write_private(KEY_FILE, base + '\n' + key)
        emit(args, {'ok': True, 'username': who['username'], 'scope': who.get('scope'), 'server': base},
             ['已保存 API Key：%s（%s）' % (who['username'], '只读' if who.get('scope') == 'read' else '读写')])

    if args.action == 'status':
        tok = load_token()
        cfg = load_config()
        if not tok:
            emit(args, {'ok': False, 'loggedIn': False, 'server': cfg['ONIMG_URL']},
                 ['未登录  (%s)' % cfg['ONIMG_URL']], EXIT_AUTH)
        if tok.startswith(API_KEY_PREFIX):
            # API Key 是随机串，身份只能问服务器
            try:
                who = api('GET', '/auth/whoami')
            except ApiError as e:
                if e.status != 401:
                    raise
                emit(args, {'ok': False, 'loggedIn': False, 'server': cfg['ONIMG_URL'], 'via': 'api_key'},
                     ['API Key 无效、已吊销，或账号的 Agent 访问已关闭  (%s)' % cfg['ONIMG_URL']], EXIT_AUTH)
            emit(args, {'ok': True, 'loggedIn': True, 'server': cfg['ONIMG_URL'], 'agentVersion': AGENT_VERSION,
                        'username': who.get('username'), 'scope': who.get('scope'), 'via': 'api_key',
                        'keyName': who.get('keyName'), 'expiresAt': None, 'remainingHours': None}, [
                '服务器  %s' % cfg['ONIMG_URL'],
                '版本    v%s' % AGENT_VERSION,
                '账号    %s' % who.get('username'),
                '权限    %s' % ('只读' if who.get('scope') == 'read' else '读写'),
                '凭证    API Key（%s），不过期' % (who.get('keyName') or '环境变量'),
            ])
        claims = token_claims(tok)
        exp = (claims.get('exp') or 0) / 1000
        remaining = max(0, exp - time.time())
        info = {
            'ok': True, 'loggedIn': True, 'server': cfg['ONIMG_URL'], 'agentVersion': AGENT_VERSION,
            'username': claims.get('username'), 'scope': claims.get('scope', 'write'),
            'expiresAt': int(exp) if exp else None,
            'remainingHours': round(remaining / 3600, 1),
        }
        emit(args, info, [
            '服务器  %s' % cfg['ONIMG_URL'],
            '版本    v%s' % AGENT_VERSION,
            '账号    %s' % claims.get('username'),
            '权限    %s' % ('只读' if claims.get('scope') == 'read' else '读写'),
            '到期    %s' % (time.strftime('%Y-%m-%d %H:%M', time.localtime(exp)) if exp else '未知'),
        ])

    # login
    cfg = load_config()
    base = args.url.rstrip('/') if args.url else cfg['ONIMG_URL']
    if args.url:
        cfg['ONIMG_URL'] = base
        save_config(cfg)

    scope = args.scope or 'write'
    _CallbackHandler.token = None
    server = http.server.HTTPServer(('127.0.0.1', 0), _CallbackHandler)
    port = server.server_address[1]
    cb = 'http://127.0.0.1:%d/cb' % port
    url = '%s/auth/device?callback=%s&scope=%s' % (base, urllib.parse.quote(cb, safe=''), scope)
    if not args.json:
        print('请在浏览器中完成授权：%s' % url)
        print('（等待回调，最多 180 秒）')
    else:
        sys.stderr.write(url + '\n')
    try:
        webbrowser.open(url)
    except Exception:
        pass
    server.timeout = 180
    while _CallbackHandler.token is None:
        server.handle_request()
        if _CallbackHandler.token is None:
            break
    token = _CallbackHandler.token
    if not token:
        fail(args, '授权超时或未获取到 token', EXIT_AUTH)
    save_token(token)
    # 同一台服务器上存着的旧 Key 优先级更高，不删掉的话这次授权等于没生效
    if load_api_key():
        os.remove(KEY_FILE)
    claims = token_claims(token)
    emit(args, {'ok': True, 'username': claims.get('username'), 'scope': claims.get('scope', scope), 'server': base},
         ['授权成功：%s（%s）' % (claims.get('username'), '只读' if claims.get('scope') == 'read' else '读写')])


# ── 自更新 ───────────────────────────────────────────────────────────────────

def cmd_update(args):
    """从服务器重新下载自己并原地替换。

    脚本本身就是 Worker 下发的静态资源，所以「更新」= 重新拉一次。
    先落到同目录的临时文件、编译通过再原子替换 —— 半截文件覆盖掉自己会让
    CLI 直接不可用，这是最不该发生的失败。
    """
    target = os.path.abspath(__file__)
    raw = api('GET', '/scripts/onimg-agent.py')
    if isinstance(raw, dict):
        fail(args, '服务器返回的不是脚本内容', EXIT_ERR)
    new_src = raw.decode('utf-8')
    if 'AGENT_VERSION' not in new_src:
        fail(args, '下载到的内容不像 onimg-agent（缺少版本标记），已放弃替换', EXIT_ERR)

    old = ''
    try:
        with open(target, encoding='utf-8') as f:
            old = f.read()
    except Exception:
        pass
    if old == new_src:
        emit(args, {'ok': True, 'changed': False, 'version': AGENT_VERSION},
             ['已是最新（v%s）' % AGENT_VERSION])

    # 随 Skill 安装的脚本可能比自建服务器上的新，不能「更新」成旧版
    def ver_of(src):
        m = re.search(r"AGENT_VERSION = '(\d+)\.(\d+)\.(\d+)'", src)
        return tuple(int(x) for x in m.groups()) if m else (0, 0, 0)
    if ver_of(new_src) < ver_of("AGENT_VERSION = '%s'" % AGENT_VERSION):
        emit(args, {'ok': True, 'changed': False, 'version': AGENT_VERSION, 'note': '服务器上的版本更旧，未替换'},
             ['服务器上的版本比本地旧，保持 v%s' % AGENT_VERSION])

    tmp = target + '.new'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(new_src)
    try:
        compile(new_src, target, 'exec')
    except SyntaxError as e:
        os.unlink(tmp)
        fail(args, '下载到的脚本有语法错误，已放弃替换：%s' % e, EXIT_ERR)
    os.chmod(tmp, 0o755)
    os.replace(tmp, target)

    m = re.search(r"AGENT_VERSION = '([^']+)'", new_src)
    ver = m.group(1) if m else 'unknown'
    emit(args, {'ok': True, 'changed': True, 'from': AGENT_VERSION, 'to': ver, 'path': target},
         ['已更新 %s → v%s（%s）' % (AGENT_VERSION, ver, target)])


# ── 索引 / 检索 ──────────────────────────────────────────────────────────────

def load_index(index_file=None):
    """拉索引。传 --index-file 时直接读本地文件（同会话缓存复用，零网络）。

    /api/index 是全量索引、生成慢且偶发断流（实测 2–60s），同一次会话里
    多次 ls/tree 最优解是第一次落盘、之后读文件。显式传文件 = 调用方自担
    缓存新鲜度（写操作后要么重拉、要么用响应补齐），CLI 不做隐式缓存。
    """
    if index_file:
        try:
            with open(index_file, encoding='utf-8') as f:
                idx = json.load(f)
        except FileNotFoundError:
            raise SystemExit('索引文件不存在：%s（先跑一次不带 --index-file 的 ls/tree 落盘）' % index_file)
        except json.JSONDecodeError as e:
            raise SystemExit('索引文件不是合法 JSON：%s（%s）' % (index_file, e))
        if not isinstance(idx, dict) or not all(k in idx for k in ('images', 'pages', 'protos', 'projects', 'groups', 'counts')):
            raise SystemExit('索引文件结构不对（缺 images/pages/protos/projects/groups/counts）：%s' % index_file)
        return idx
    return api('GET', '/api/index')


def ref_split(ref):
    if ':' not in ref:
        raise SystemExit('引用格式应为 kind:id，例如 img:1711234-abcd.png / page:my-note / proto:abc123')
    kind, ident = ref.split(':', 1)
    return kind, ident


def _save_index(idx, path):
    """把原始索引落盘，供后续 --index-file 复用（ls/tree 共用同一份原始索引，
    只拉一次；ls/tree 的输出格式推不出原始索引，所以必须在在线拉取时存）。"""
    if not path:
        return
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)


def cmd_ls(args):
    def run():
        idx = load_index(getattr(args, 'index_file', None))
        if not getattr(args, 'index_file', None):
            _save_index(idx, getattr(args, 'save_index', None))
        kind = args.kind
        rows = []
        if kind in ('img', 'image'):
            rows = [{'ref': 'img:' + i['key'], 'name': i.get('name') or i['key'], 'size': i['size'],
                     'public': i.get('isPublic'), 'tags': i.get('tags') or []} for i in idx['images']]
        elif kind == 'page':
            rows = [{'ref': 'page:' + p['slug'], 'name': p.get('title') or p['slug'], 'type': p.get('type'),
                     'public': p.get('isPublic')} for p in idx['pages']]
        elif kind == 'proto':
            rows = [{'ref': 'proto:' + p['protoId'], 'name': p.get('title') or p['protoId'],
                     'files': p.get('fileCount'), 'size': p.get('totalSize'), 'version': p.get('version'),
                     'private': p.get('isPrivate')} for p in idx['protos']]
        elif kind in ('project', 'group'):
            key = 'projects' if kind == 'project' else 'groups'
            rows = [{'ref': '%s:%s' % (kind, r['id']), 'name': r.get('name')} for r in idx[key]]
        else:
            # all 与单 kind 的字段口径一致（之前 all 每行只有 ref/name/kind，
            # 查大小/版本要再拉一次索引）。新增字段是加法，老消费方不受影响。
            rows = ([{'ref': 'img:' + i['key'], 'name': i.get('name') or i['key'], 'kind': 'img',
                      'size': i.get('size'), 'public': i.get('isPublic'), 'tags': i.get('tags') or []} for i in idx['images']]
                    + [{'ref': 'page:' + p['slug'], 'name': p.get('title') or p['slug'], 'kind': 'page',
                        'type': p.get('type'), 'public': p.get('isPublic')} for p in idx['pages']]
                    + [{'ref': 'proto:' + p['protoId'], 'name': p.get('title') or p['protoId'], 'kind': 'proto',
                        'files': p.get('fileCount'), 'size': p.get('totalSize'), 'version': p.get('version'),
                        'private': p.get('isPrivate')} for p in idx['protos']])
        q = (args.q or '').lower()
        if q:
            rows = [r for r in rows if q in json.dumps(r, ensure_ascii=False).lower()]
        emit(args, {'ok': True, 'count': len(rows), 'items': rows},
             ['%s  %s' % (r['ref'], r.get('name')) for r in rows] or ['（空）'])
    guard(run, args)


def cmd_tree(args):
    def run():
        idx = load_index(getattr(args, 'index_file', None))
        if not getattr(args, 'index_file', None):
            _save_index(idx, getattr(args, 'save_index', None))
        out, lines = [], []
        by_group = {}
        for p in idx['pages']:
            by_group.setdefault(p.get('groupId'), []).append(p)
        for proj in idx['projects']:
            groups = [g for g in idx['groups'] if g.get('projectId') == proj['id']]
            node = {'id': proj['id'], 'name': proj.get('name'), 'groups': [], 'pages': by_group.get(None, [])}
            for g in groups:
                node['groups'].append({'id': g['id'], 'name': g.get('name'),
                                       'pages': [p['slug'] for p in idx['pages'] if p.get('groupId') == g['id']]})
            out.append(node)
            lines.append('%s  [%s]' % (proj.get('name'), proj['id']))
            for g in node['groups']:
                lines.append('  └ %s  [%s]  %d 页' % (g['name'], g['id'], len(g['pages'])))
        loose = [p['slug'] for p in idx['pages'] if not p.get('projectId')]
        if loose:
            lines.append('（未归类页面）' + ', '.join(loose))
        counts = idx['counts']
        lines.append('')
        lines.append('图片 %d · 页面 %d · 原型 %d · 项目 %d · 分组 %d'
                     % (counts['images'], counts['pages'], counts['protos'], counts['projects'], counts['groups']))
        emit(args, {'ok': True, 'tree': out, 'counts': counts}, lines)
    guard(run, args)


def _safe_rel_path(rel):
    """把服务端给的原型文件相对路径收窄成「只能落在备份目录里面」。

    服务端上传时已经滤过 `/` 开头与 `..` 段（src/proto/upload.js 的
    hasDotDotSegment），但历史数据里可能还留着更早写进去的条目；而 pull 是
    os.path.join(dest_dir, rel) 直接落盘 —— 一个 `../../x` 就能写到备份目录
    之外（Windows 上还有 `C:/x` 这种绝对路径）。备份工具不该无条件信任远端
    清单，这里按服务端同一套规则再过一遍，不安全的条目直接丢掉。
    """
    s = str(rel or '').replace('\\', '/')
    if not s or s.startswith('/') or s.endswith('/'):
        return None
    parts = s.split('/')
    if any(p in ('', '.', '..') for p in parts):
        return None
    if ':' in parts[0]:          # C:/x 这种盘符绝对路径（Windows）
        return None
    return s


def _fetch_proto_files(proto):
    """返回 [(相对路径, 下载 URL)]，只覆盖当前版本（历史版本的字节早就被覆盖了）。"""
    proto_id = proto['protoId']
    ver = proto.get('version') or 1
    files = api('GET', '/api/proto-vfiles/%s/v%d' % (urllib.parse.quote(proto_id), ver))
    paths = files.get('files') or []
    base = load_config()['ONIMG_URL']
    out = []
    for rel in paths:
        rel = _safe_rel_path(rel)
        if rel is None:
            continue
        quoted = urllib.parse.quote(rel, safe='/')
        out.append((rel, '%s/proto/%s/%s' % (base, urllib.parse.quote(proto_id), quoted)))
    return out


def cmd_get(args):
    def run():
        kind, ident = ref_split(args.ref)
        base = load_config()['ONIMG_URL']
        if kind in ('img', 'image'):
            url = base + '/' + urllib.parse.quote(ident)
            dest = args.output or os.path.basename(ident)
            if dest == '-':
                # -o - ：直接把字节写到 stdout，方便管道处理
                data = download(url, '/dev/stdout') if False else None
                hdrs = {'User-Agent': 'onimg-agent/1.0'}
                req = urllib.request.Request(url, headers=hdrs)
                with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                    sys.stdout.buffer.write(r.read())
                sys.exit(0)
            n = download(url, dest)
            emit(args, {'ok': True, 'path': os.path.abspath(dest), 'bytes': n}, ['已保存 %s (%d 字节)' % (dest, n)])
        if kind == 'page':
            page = api('GET', '/api/pages/' + urllib.parse.quote(ident))
            ext = 'md' if page.get('type') == 'markdown' else 'html'
            text = page.get('content') or ''
            dest = args.output or ('%s.%s' % (ident, ext))
            if dest == '-':
                # -o - ：正文直接打到 stdout（配合 shell 重定向 / 管道）
                if args.json:
                    emit(args, {'ok': True, 'slug': ident, 'title': page.get('title'), 'content': text})
                sys.stdout.write(text)
                sys.exit(0)
            with open(dest, 'w', encoding='utf-8') as f:
                f.write(text)
            emit(args, {'ok': True, 'path': os.path.abspath(dest), 'slug': ident, 'title': page.get('title')},
                 ['已保存 %s' % dest])
        if kind == 'proto':
            protos = api('GET', '/api/protos')['protos']
            proto = next((p for p in protos if p['protoId'] == ident), None)
            if not proto:
                fail(args, '找不到原型 %s' % ident, EXIT_ERR)
            dest_dir = args.output or ident
            total = 0
            for rel, url in _fetch_proto_files(proto):
                total += download(url, os.path.join(dest_dir, rel))
            emit(args, {'ok': True, 'dir': os.path.abspath(dest_dir), 'files': proto.get('fileCount'), 'bytes': total},
                 ['已保存到 %s（%d 文件）' % (dest_dir, proto.get('fileCount'))])
        fail(args, '不支持的引用类型：%s' % kind)
    guard(run, args)


def cmd_pull(args):
    global TIMEOUT
    TIMEOUT = max(5, args.timeout)

    def run():
        # 指定了 ref（pull proto:<id> / img:<key> / page:<slug>）时只拉那一个对象。
        # 早期版本只用了 ref 的类型、没用 id，导致「拉一个原型」实际把账号下所有
        # 原型都拉了一遍（900 文件压测时 planned=903 才暴露）。
        ref_kind = ref_id = None
        if args.ref:
            ref_kind, ref_id = ref_split(args.ref)
            if ref_kind == 'image':
                ref_kind = 'img'

        # 单拉 img / page 不需要索引：图片走直链、页面走 /api/pages/<slug>，
        # 之前也要先拉一遍全量 /api/index（2–60s），纯属浪费。
        # 单拉 proto 仍需要索引（要 version / isPrivate 才能拼文件列表），保持原路径。
        direct_single = ref_kind in ('img', 'page')
        idx = None
        if not direct_single:
            idx = load_index(getattr(args, 'index_file', None))
        out_dir = args.output or 'onimg-backup'
        os.makedirs(out_dir, exist_ok=True)
        if idx is not None:
            with open(os.path.join(out_dir, 'index.json'), 'w', encoding='utf-8') as f:
                json.dump(idx, f, ensure_ascii=False, indent=2)

        want = args.kind or ('all' if args.all or not args.ref else None)
        kinds = {'all': ['img', 'page', 'proto'], 'img': ['img'], 'page': ['page'], 'proto': ['proto']}
        if args.ref:
            k, ident = ref_split(args.ref)
            kinds = {'img': ['img'], 'image': ['img'], 'page': ['page'], 'proto': ['proto']}
            want = k
        plan = kinds.get(want or 'all', ['img', 'page', 'proto'])

        jobs, errors = [], []
        base = load_config()['ONIMG_URL']
        if 'img' in plan:
            if direct_single:
                # 图片按 key 直出，不带 token 走边缘缓存（见 download 的说明）
                jobs.append(('img', os.path.join(out_dir, 'images', ref_id),
                             base + '/' + urllib.parse.quote(ref_id), False))
            else:
                for img in (idx['images'] if not ref_id else [i for i in idx['images'] if i['key'] == ref_id]):
                    jobs.append(('img', os.path.join(out_dir, 'images', img['key']),
                                 base + '/' + urllib.parse.quote(img['key']), False))
        if 'page' in plan:
            if direct_single:
                # 先取一次正文定扩展名（markdown→.md 否则 .html）；work() 会再取一次正文落盘，
                # 两次单页请求仍远便宜过一次全量索引。
                page = api('GET', '/api/pages/' + urllib.parse.quote(ref_id))
                ext = '.md' if page.get('type') == 'markdown' else '.html'
                jobs.append(('page', os.path.join(out_dir, 'pages', ref_id + ext), ref_id, True))
            else:
                for p in (idx['pages'] if not ref_id else [x for x in idx['pages'] if x['slug'] == ref_id]):
                    jobs.append(('page', os.path.join(out_dir, 'pages', p['slug'] + ('.md' if p.get('type') == 'markdown' else '.html')), p['slug'], True))
        if 'proto' in plan:
            for proto in (idx['protos'] if not ref_id else [x for x in idx['protos'] if x['protoId'] == ref_id]):
                try:
                    # 私有 / 带密码的原型必须带 token；公开的走缓存更快
                    need_auth = bool(proto.get('isPrivate') or proto.get('hasPassword'))
                    for rel, url in _fetch_proto_files(proto):
                        jobs.append(('proto', os.path.join(out_dir, 'protos', proto['protoId'], rel), url, need_auth))
                except ApiError as e:
                    errors.append({'proto': proto['protoId'], 'error': str(e)})

        if idx is not None:
            with open(os.path.join(out_dir, 'tree.json'), 'w', encoding='utf-8') as f:
                json.dump({k: idx[k] for k in ('projects', 'groups', 'counts', 'account')}, f, ensure_ascii=False, indent=2)

        # 计数器要加锁：+= 是「读-改-写」，8 个线程并发会丢更新。
        # 之前 901 个文件只报 4.9MB（实际 46MB）就是被这个吃掉的。
        lock = threading.Lock()
        total_bytes = [0]
        done = [0]
        skipped = [0]
        total_jobs = len(jobs)
        started = time.time()

        def progress():
            # 进度写 stderr：--json 时 stdout 必须只有最终 JSON，但长时间拉取
            # 不能是个黑盒（线上几千个文件时尤其如此）。
            sys.stderr.write('\r  %d/%d 文件  %.1f MB  %.0fs   '
                             % (done[0], total_jobs, total_bytes[0] / 1048576.0, time.time() - started))
            sys.stderr.flush()

        def work(job):
            kind, dest, src, need_auth = job
            try:
                # 断点续传：已经落盘且非空的文件直接跳过。网络差的时候一次拉不全
                # 是常态，重跑一次只补缺口，而不是把几千个文件重下一遍。
                if not args.force and os.path.exists(dest) and os.path.getsize(dest) > 0:
                    with lock:
                        total_bytes[0] += os.path.getsize(dest)
                        skipped[0] += 1
                        done[0] += 1
                    return
                if kind == 'page':
                    page = api('GET', '/api/pages/' + urllib.parse.quote(src))
                    os.makedirs(os.path.dirname(dest) or '.', exist_ok=True)
                    with open(dest, 'w', encoding='utf-8') as f:
                        f.write(page.get('content') or '')
                    nbytes = os.path.getsize(dest)
                else:
                    nbytes = download(src, dest, use_auth=need_auth)
                with lock:
                    total_bytes[0] += nbytes
                    done[0] += 1
                    cur = done[0]
                if cur % 10 == 0 or cur == total_jobs:
                    progress()
            except Exception as e:
                with lock:
                    errors.append({'path': dest, 'error': str(e)})
                    done[0] += 1

        with ThreadPoolExecutor(max_workers=max(1, min(args.concurrency, 16))) as pool:
            list(pool.map(work, jobs))
        if not args.json:
            sys.stderr.write('\n')

        # 单拉直取（无索引）时 counts 按本次 jobs 记，不伪造全账号计数。
        counts = idx['counts'] if idx is not None else {
            'images': sum(1 for j in jobs if j[0] == 'img'),
            'pages': sum(1 for j in jobs if j[0] == 'page'),
            'protos': sum(1 for j in jobs if j[0] == 'proto'),
            'projects': 0, 'groups': 0}
        summary = {'ok': not errors, 'dir': os.path.abspath(out_dir), 'planned': total_jobs, 'files': done[0],
                   'skipped': skipped[0], 'bytes': total_bytes[0], 'errors': errors, 'counts': counts}
        lines = ['拉取完成：%d 个文件（跳过已存在 %d），%.1f MB'
                 % (done[0], skipped[0], total_bytes[0] / 1048576.0),
                 '输出目录：%s' % os.path.abspath(out_dir)]
        if errors:
            lines.append('失败 %d 项（见 --json 输出的 errors）' % len(errors))
        emit(args, summary, lines, EXIT_PARTIAL if errors else EXIT_OK)
    guard(run, args)


# ── 文档正文（页面）─────────────────────────────────────────────────────────

def read_content(args):
    """按 --file / --stdin / --content 取正文。都没给返回 None。

    push 的子命令没有这几个参数，所以统一走 getattr —— 否则 cmd_push 里
    一碰 args.file 就 AttributeError。
    """
    path = getattr(args, 'file', None)
    if path == '-':
        return sys.stdin.read()
    if path:
        if not os.path.isfile(path):
            fail(args, '文件不存在：%s' % path, EXIT_ERR)
        with open(path, encoding='utf-8') as f:
            return f.read()
    if getattr(args, 'stdin', False):
        return sys.stdin.read()
    if getattr(args, 'content', None) is not None:
        return args.content
    return None


def infer_type(path, default='markdown'):
    ext = os.path.splitext(path or '')[1].lower()
    if ext in ('.md', '.markdown', '.txt'):
        return 'markdown'
    if ext in ('.html', '.htm'):
        return 'html'
    return default


def slugify(name):
    base = os.path.basename(name or '')
    base = os.path.splitext(base)[0]
    out = []
    for ch in base:
        if ch.isalnum() or ch in '-_':
            out.append(ch)
        elif ch in ' _':
            out.append('-')
    # 注意：Python 的 isalnum 对中文返回 True，中文文件名 slug 里会保留中文。
    # 调用方（push page）对空结果 fail-fast，不再静默生成 page-<时间戳>。
    return ''.join(out).strip('-')[:120]


# ── HTML 本地图片外链化 ────────────────────────────────────────────────────────
# push page（HTML 类型）的配套能力：页面里引用的本地图片先传上 onimg，
# 再把 HTML 里的引用替换成直链。页面本身就是完整可访问的一页，
# 不用先手动传图、再改 HTML、再传页面。

# 只认明确是图片的扩展名：onimg 的 /upload 只收图片，字体等非图片会被服务端拒
IMG_EXTS = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.avif')

# 这些开头的引用已是外链 / 内联数据 / 锚点，不处理
_EXTERNAL_PREFIX = ('http://', 'https://', '//', 'data:', 'blob:', 'javascript:', 'mailto:', '#', 'ftp:')

_ATTR_PATTERNS = {
    'src': re.compile(r'(\bsrc\s*=\s*)(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', re.I),
    'srcset': re.compile(r'(\bsrcset\s*=\s*)(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', re.I),
    'href': re.compile(r'(\bhref\s*=\s*)(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', re.I),
    'poster': re.compile(r'(\bposter\s*=\s*)(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', re.I),
    # 与其他属性保持一致：第 1 组是前缀，值在 2~4 组（_attr_val 统一跳过第 1 组）
    'url': re.compile(r'(url\(\s*)(?:"([^"]*)"|\'([^\']*)\'|([^)]*?))\s*\)', re.I),
}
_IMG_TAG_RE = re.compile(r'<img\b[^>]*>', re.I)
_SOURCE_TAG_RE = re.compile(r'<source\b[^>]*>', re.I)
_LINK_TAG_RE = re.compile(r'<link\b[^>]*>', re.I)
_VIDEO_TAG_RE = re.compile(r'<video\b[^>]*>', re.I)
_STYLE_BLOCK_RE = re.compile(r'<style\b[^>]*>(.*?)</style>', re.I | re.S)
_STYLE_ATTR_RE = re.compile(r'(\bstyle\s*=\s*)(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', re.I)
_REL_ATTR_RE = re.compile(r'\brel\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', re.I)
_SRCSET_ITEM_RE = re.compile(r'^(\S+)')


def _srcset_items(raw):
    """srcset 原始串 → [(原片段, 首段引用或 None)]，兼容逗号后带空格的写法。"""
    out = []
    for item in raw.split(','):
        mm = _SRCSET_ITEM_RE.match(item.strip())
        out.append((item, mm.group(1) if mm else None))
    return out


def _attr_val(m):
    """取属性值：正则第 1 组是属性名前缀（src= 之类），值在 2~4 组（双引号/单引号/无引号）。"""
    return next((g for g in m.groups()[1:] if g), '')


def _is_external(ref):
    ref = ref.strip()
    return not ref or ref.lower().startswith(_EXTERNAL_PREFIX)


def _resolve_img_path(ref, base_dir):
    """HTML 引用 → 本地文件绝对路径；不是本地图片文件返回 None。"""
    if _is_external(ref):
        return None
    p = os.path.normpath(os.path.join(base_dir, urllib.parse.unquote(ref)))
    return p if os.path.isfile(p) else None


def _lookup_url(raw, url_by_ref):
    """按原始引用查直链；查不到时把写法归一化（./a.png vs a.png）再试。"""
    if raw in url_by_ref:
        return url_by_ref[raw]
    norm = os.path.normpath(urllib.parse.unquote(raw))
    for k, v in url_by_ref.items():
        if os.path.normpath(urllib.parse.unquote(k)) == norm:
            return v
    return None


def collect_html_images(content, base_dir):
    """扫描 HTML 正文，收集指向本地图片文件的引用。

    覆盖：<img src/srcset>、<source srcset>、<link rel=icon href>、
    <video poster>、<style> 块与内联 style 的 CSS url()。
    返回 [(原引用字符串, 本地绝对路径), ...]，按出现顺序、按文件去重。
    """
    refs = []
    seen = set()

    def add(raw):
        raw = raw.strip()
        if _is_external(raw):
            return
        ext = os.path.splitext(urllib.parse.unquote(raw))[1].lower()
        if ext not in IMG_EXTS:
            return
        path = _resolve_img_path(raw, base_dir)
        if path and path not in seen:
            seen.add(path)
            refs.append((raw, path))

    for tag in _IMG_TAG_RE.findall(content):
        for m in _ATTR_PATTERNS['src'].finditer(tag):
            add(_attr_val(m))
        for m in _ATTR_PATTERNS['srcset'].finditer(tag):
            for _item, ref in _srcset_items(_attr_val(m)):
                if ref:
                    add(ref)
    for tag in _SOURCE_TAG_RE.findall(content):
        for m in _ATTR_PATTERNS['srcset'].finditer(tag):
            for _item, ref in _srcset_items(_attr_val(m)):
                if ref:
                    add(ref)
    for tag in _LINK_TAG_RE.findall(content):
        rel_m = _REL_ATTR_RE.search(tag)
        rel = (rel_m.group(1) or rel_m.group(2) or '').lower() if rel_m else ''
        if 'icon' in rel:
            for m in _ATTR_PATTERNS['href'].finditer(tag):
                add(_attr_val(m))
    for tag in _VIDEO_TAG_RE.findall(content):
        for m in _ATTR_PATTERNS['poster'].finditer(tag):
            add(_attr_val(m))
    for block in _STYLE_BLOCK_RE.findall(content):
        for m in _ATTR_PATTERNS['url'].finditer(block):
            add(_attr_val(m))
    for m in _STYLE_ATTR_RE.finditer(content):
        for um in _ATTR_PATTERNS['url'].finditer(_attr_val(m)):
            add(_attr_val(um))
    return refs


def replace_html_images(content, url_by_ref):
    """把 HTML 里的本地图片引用替换为图床直链，扫描范围与 collect 一致。

    保留原引号风格；返回 (新正文, 替换处数)。
    """
    if not url_by_ref:
        return content, 0
    count = [0]

    def bump(new, old):
        if new != old:
            count[0] += 1
        return new

    def _repl_attr(m):
        url = _lookup_url(_attr_val(m), url_by_ref)
        if url is None:
            return m.group(0)
        prefix = m.group(1)
        if m.group(2) is not None:
            return bump(prefix + '"' + url + '"', m.group(0))
        if m.group(3) is not None:
            return bump(prefix + "'" + url + "'", m.group(0))
        return bump(prefix + url, m.group(0))

    def _repl_srcset(m):
        raw = _attr_val(m)
        items, changed = [], False
        for item, ref in _srcset_items(raw):
            url = _lookup_url(ref, url_by_ref) if ref else None
            if url:
                item = item.replace(ref, url, 1)
                changed = True
            items.append(item)
        if not changed:
            return m.group(0)
        prefix = m.group(1)
        joined = ','.join(items)
        if m.group(2) is not None:
            return bump(prefix + '"' + joined + '"', m.group(0))
        if m.group(3) is not None:
            return bump(prefix + "'" + joined + "'", m.group(0))
        return bump(prefix + joined, m.group(0))

    def _repl_url(m):
        url = _lookup_url(_attr_val(m), url_by_ref)
        if url is None:
            return m.group(0)
        if m.group(2) is not None:
            return bump('url("%s")' % url, m.group(0))
        if m.group(3) is not None:
            return bump("url('%s')" % url, m.group(0))
        return bump('url(%s)' % url, m.group(0))

    def _sub_img(m):
        tag = m.group(0)
        tag = _ATTR_PATTERNS['src'].sub(_repl_attr, tag)
        return _ATTR_PATTERNS['srcset'].sub(_repl_srcset, tag)

    def _sub_source(m):
        return _ATTR_PATTERNS['srcset'].sub(_repl_srcset, m.group(0))

    def _sub_link(m):
        tag = m.group(0)
        rel_m = _REL_ATTR_RE.search(tag)
        rel = (rel_m.group(1) or rel_m.group(2) or '').lower() if rel_m else ''
        if 'icon' not in rel:
            return tag
        return _ATTR_PATTERNS['href'].sub(_repl_attr, tag)

    def _sub_video(m):
        return _ATTR_PATTERNS['poster'].sub(_repl_attr, m.group(0))

    def _sub_style_block(m):
        whole = m.group(0)
        css = m.group(1)
        if not css or 'url(' not in css.lower():
            return whole
        new_css = _ATTR_PATTERNS['url'].sub(_repl_url, css)
        if new_css == css:
            return whole
        return whole.replace(css, new_css, 1)

    def _sub_inline_style(m):
        raw = _attr_val(m)
        if not raw or 'url(' not in raw.lower():
            return m.group(0)
        new = _ATTR_PATTERNS['url'].sub(_repl_url, raw)
        if new == raw:
            return m.group(0)
        prefix = m.group(1)
        if m.group(2) is not None:
            return bump(prefix + '"' + new + '"', m.group(0))
        if m.group(3) is not None:
            return bump(prefix + "'" + new + "'", m.group(0))
        return bump(prefix + new, m.group(0))

    content = _IMG_TAG_RE.sub(_sub_img, content)
    content = _SOURCE_TAG_RE.sub(_sub_source, content)
    content = _LINK_TAG_RE.sub(_sub_link, content)
    content = _VIDEO_TAG_RE.sub(_sub_video, content)
    content = _STYLE_BLOCK_RE.sub(_sub_style_block, content)
    content = _STYLE_ATTR_RE.sub(_sub_inline_style, content)
    return content, count[0]


def push_page_images(args, content, base_dir):
    """HTML 正文里引用的本地图片 → 上传 onimg → 替换引用为直链。

    任一张上传失败就整体失败：页面的完整性优先，不产出引用残缺的页面。
    返回 {'content': 新正文, 'replaced': 替换处数, 'images': [{ref, path, url}]}。
    """
    refs = collect_html_images(content, base_dir)
    if not refs:
        return {'content': content, 'replaced': 0, 'images': []}

    auth_errors = []

    def one(item):
        ref, path = item
        data = open(path, 'rb').read()
        ctype = mimetypes.guess_type(path)[0] or 'application/octet-stream'
        name = urllib.parse.quote(os.path.basename(path))
        try:
            r = api('POST', '/upload', raw=data,
                    headers={'Content-Type': ctype, 'X-File-Name': name})
            return ref, path, r.get('url'), None
        except ApiError as e:
            if e.status in (401, 403):
                auth_errors.append(e)
            return ref, path, None, str(e)

    workers = max(1, min(getattr(args, 'concurrency', 4) or 4, 16))
    if workers == 1 or len(refs) == 1:
        results = [one(x) for x in refs]
    else:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            results = list(pool.map(one, refs))
    if auth_errors:
        translate_error(auth_errors[0], args)

    failed = [r for r in results if r[3]]
    if failed:
        detail = '；'.join('%s（%s）' % (r[1], r[3]) for r in failed)
        fail(args, 'HTML 引用的本地图片上传失败：%s。页面未创建，修正后重试' % detail,
             EXIT_PARTIAL, {'failed': [{'ref': r[0], 'path': r[1], 'error': r[3]} for r in failed]})

    url_by_ref = {r[0]: r[2] for r in results}
    new_content, replaced = replace_html_images(content, url_by_ref)
    return {'content': new_content, 'replaced': replaced,
            'images': [{'ref': r[0], 'path': r[1], 'url': r[2]} for r in results]}


# ── 写操作 ───────────────────────────────────────────────────────────────────

# ── 原型打包 ─────────────────────────────────────────────────────────────────
# 原型内容匿名可访问，任一级以 . 开头的文件（.env / .git …）一律不上传。
# 服务端也会过滤；这里再做一遍，是因为自建实例的服务端可能还没升级。

def _is_hidden(rel):
    return any(x.startswith('.') and x not in ('.', '..') for x in rel.replace('\\', '/').split('/'))


def _is_junk(rel):
    name = rel.rsplit('/', 1)[-1]
    return rel.startswith('__MACOSX/') or name == '.DS_Store' or name.startswith('._')


def _zip_directory(src, dest):
    """打包目录，返回跳过的隐藏项（目录以 / 结尾）。"""
    skipped = []
    with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(src):
            def rel_of(n):
                return os.path.relpath(os.path.join(root, n), src).replace(os.sep, '/')
            skipped += [rel_of(d) + '/' for d in dirs if _is_hidden(d)]
            dirs[:] = [d for d in dirs if not _is_hidden(d)]
            for fn in files:
                if _is_hidden(fn):
                    if not _is_junk(rel_of(fn)):
                        skipped.append(rel_of(fn))
                    continue
                z.write(os.path.join(root, fn), rel_of(fn))
    return sorted(skipped)


def _strip_hidden_from_zip(src, dest):
    """zip 里有隐藏文件时写一份去掉它们的副本。返回跳过的条目；空列表 = 用原包。"""
    def real_name(info):
        # 没打 UTF-8 标记的包，zipfile 按 cp437 解名字；中文名要还原回 UTF-8
        if info.flag_bits & 0x800:
            return info.filename
        try:
            return info.filename.encode('cp437').decode('utf-8')
        except UnicodeError:
            return info.filename

    try:
        with zipfile.ZipFile(src) as zin:
            entries = [(i, real_name(i)) for i in zin.infolist() if not i.filename.endswith('/')]
            skipped = sorted(n for _i, n in entries if _is_hidden(n) and not _is_junk(n))
            if not skipped:
                return []
            with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as zout:
                for info, name in entries:
                    if not _is_hidden(name):
                        zout.writestr(name, zin.read(info))
        return skipped
    except (zipfile.BadZipFile, RuntimeError):     # 坏包 / 加密包：原样交给服务端报错
        return []


def cmd_push(args):
    if args.what == 'img':
        def run():
            # 批量传图并发（之前逐个串行 POST）。结果按输入顺序回填，
            # 401/403 仍是账号级错误：有任一命中就整体按授权错误退出，
            # 不伪装成「部分成功」让 Agent 以为可以重试。
            auth_errors = []

            def one(path):
                if not os.path.isfile(path):
                    return {'file': path, 'error': '文件不存在'}
                data = open(path, 'rb').read()
                ctype = mimetypes.guess_type(path)[0] or 'application/octet-stream'
                name = urllib.parse.quote(os.path.basename(path))
                try:
                    r = api('POST', '/upload', raw=data,
                            headers={'Content-Type': ctype, 'X-File-Name': name})
                    return {'file': path, 'url': r.get('url'), 'key': r.get('key')}
                except ApiError as e:
                    if e.status in (401, 403):
                        auth_errors.append(e)
                    return {'file': path, 'error': str(e)}

            workers = max(1, min(getattr(args, 'concurrency', 4) or 4, 16))
            if workers == 1 or len(args.files) == 1:
                results = [one(p) for p in args.files]
            else:
                with ThreadPoolExecutor(max_workers=workers) as pool:
                    results = list(pool.map(one, args.files))
            if auth_errors:
                translate_error(auth_errors[0], args)
            ok = [r for r in results if r.get('url')]
            emit(args, {'ok': len(ok) == len(results), 'uploaded': len(ok), 'results': results},
                 ['%s -> %s' % (r['file'], r['url']) for r in ok] + ['%s 失败：%s' % (r['file'], r['error']) for r in results if r.get('error')],
                 EXIT_OK if len(ok) == len(results) else EXIT_PARTIAL)
        guard(run, args)

    if args.what == 'page':
        def run_page():
            path = args.files[0]
            content = read_content(args) if (getattr(args, 'file', None) or getattr(args, 'stdin', False)
                                             or getattr(args, 'content', None) is not None) else None
            if content is None:
                if not os.path.isfile(path):
                    fail(args, '文件不存在：%s' % path, EXIT_ERR)
                with open(path, encoding='utf-8') as f:
                    content = f.read()
            slug = args.slug or slugify(path)
            if not slug:
                fail(args, '文件名无法生成 slug（没有可用字符），请显式传 --slug', EXIT_USAGE)
            img_report = None
            page_type = args.type or infer_type(path)
            if page_type == 'html' and not getattr(args, 'no_imgs', False):
                # HTML 页面：本地图片自动外链化——传图 + 替换引用，一次到位。
                # 图片处理失败会直接 fail，不会带着残缺引用把页面创建出去。
                img_report = push_page_images(args, content, os.path.dirname(os.path.abspath(path)) or '.')
                content = img_report['content']
            body = {
                'slug': slug,
                'title': args.title or os.path.splitext(os.path.basename(path))[0],
                'content': content,
                'type': page_type,
                'isPublic': not getattr(args, 'private', False),
            }
            if args.password:
                body['accessPassword'] = args.password
            if args.project:
                body['projectId'] = args.project
            if args.group:
                body['groupId'] = args.group
            r = api('POST', '/api/pages', body)
            lines = ['已创建：%s  %s' % (r.get('slug'), r.get('title'))]
            if img_report and img_report['images']:
                lines.append('本地图片已外链化 %d 处（%d 个文件，页面内引用已替换为直链）'
                             % (img_report['replaced'], len(img_report['images'])))
            emit(args, {'ok': True, 'slug': r.get('slug'), 'title': r.get('title'),
                        'type': r.get('type'),
                        'url': load_config()['ONIMG_URL'] + '/p/' + urllib.parse.quote(slug),
                        'images': img_report['images'] if img_report else []},
                 lines)
        guard(run_page, args)

    # proto：目录或 zip 一律打包成 zip 再走 /upload/proto（服务端自己解压）
    def run_proto():
        src = args.files[0]
        if not os.path.exists(src):
            fail(args, '路径不存在：%s' % src, EXIT_ERR)
        tmp = tempfile.NamedTemporaryFile(suffix='.zip', delete=False)
        tmp.close()
        zip_path = tmp.name
        if os.path.isdir(src):
            skipped = _zip_directory(src, zip_path)
        else:
            skipped = _strip_hidden_from_zip(src, zip_path)
            if not skipped:
                zip_path = src
        try:
            data = open(zip_path, 'rb').read()
            fields = {'title': args.title or os.path.basename(os.path.abspath(src)).replace('.zip', '')}
            if args.proto_id:
                fields['protoId'] = args.proto_id
            if args.password:
                fields['password'] = args.password
            r = api_form('/upload/proto', fields, {'file': (os.path.basename(src).replace('.zip', '') + '.zip', data, 'application/zip')})
            info = {'ok': True, 'protoId': r.get('protoId'), 'url': r.get('url'), 'version': r.get('version'),
                    'files': r.get('fileCount'), 'bytes': r.get('totalSize')}
            lines = ['已上传：%s  v%s  %d 文件' % (r.get('url'), r.get('version'), r.get('fileCount') or 0)]
            if skipped:
                info['skippedHidden'] = skipped[:20]
                info['skippedHiddenCount'] = len(skipped)
                lines.append('已跳过隐藏文件（不会公开）：%s%s' % (', '.join(skipped[:5]), ' 等' if len(skipped) > 5 else ''))
            emit(args, info, lines)
        finally:
            os.unlink(tmp.name)
    guard(run_proto, args)


def cmd_edit(args):
    def run():
        kind, ident = ref_split(args.ref)
        if kind in ('img', 'image'):
            meta = api('GET', '/api/image/%s/meta' % urllib.parse.quote(ident))
            changed = []
            if args.tags is not None:
                tags = [t.strip() for t in args.tags.split(',') if t.strip()]
                api('PATCH', '/api/image/%s/tags' % urllib.parse.quote(ident), {'tags': tags})
                changed.append('tags=%s' % ','.join(tags))
            if args.public or args.private:
                want = bool(args.public)
                if bool(meta.get('isPublic')) != want:
                    api('PATCH', '/api/image/%s/visibility' % urllib.parse.quote(ident))
                    changed.append('public=%s' % want)
            emit(args, {'ok': True, 'ref': args.ref, 'changed': changed}, ['%s 已更新：%s' % (args.ref, ', '.join(changed) or '无变化')])
        if kind == 'page':
            body = {}
            if args.title is not None:
                body['title'] = args.title
            if args.public or args.private:
                body['isPublic'] = bool(args.public)
            if args.password is not None:
                # 页面用的是 accessPassword，不是原型那个 password 字段
                body['accessPassword'] = args.password
            if args.type:
                body['type'] = args.type
            # 项目/分组归属（移动页面）：--project/--group 传 id，传 none 清除。
            # 服务端 PATCH 不校验归属一致性，只给 --group 时 CLI 在有索引时
            # 自动补上 group 所属的 projectId（与新建页面时的 auto-fill 一致），
            # 避免出现「group 属于 A 项目、projectId 却是 B」的不一致状态。
            want_project = getattr(args, 'project', None)
            want_group = getattr(args, 'group', None)
            if want_project is not None or want_group is not None:
                def _pid(v):
                    return None if v.lower() == 'none' else v
                proj_id = _pid(want_project) if want_project is not None else None
                grp_id = _pid(want_group) if want_group is not None else None
                idx_file = getattr(args, 'index_file', None)
                if idx_file:
                    idx = load_index(idx_file)
                    groups = {g['id']: g for g in idx.get('groups', [])}
                    projects = {p['id']: p for p in idx.get('projects', [])}
                    if grp_id is not None and grp_id not in groups:
                        fail(args, '分组 %s 不在索引缓存里（缓存可能已过期，先重拉索引）' % grp_id, EXIT_USAGE)
                    if proj_id is not None and proj_id not in projects:
                        fail(args, '项目 %s 不在索引缓存里（缓存可能已过期，先重拉索引）' % proj_id, EXIT_USAGE)
                    if grp_id is not None:
                        gproj = groups[grp_id].get('projectId') or None
                        if proj_id is not None and gproj != proj_id:
                            fail(args, '分组 %s 属于项目 %s，与 --project %s 不一致' % (grp_id, gproj, proj_id), EXIT_USAGE)
                        if want_project is None:
                            proj_id = gproj
                if want_project is not None:
                    body['projectId'] = proj_id
                elif grp_id is not None:
                    body['projectId'] = proj_id
                if want_group is not None:
                    body['groupId'] = grp_id

            content = read_content(args)
            if args.replace:
                # 定点改：先取回现有正文，逐条替换，再整篇写回。
                # 只改一个数字 / 一句话时不用把整篇下载下来再传一遍。
                current = api('GET', '/api/pages/' + urllib.parse.quote(ident)).get('content') or ''
                new = current
                for pair in args.replace:
                    if '=' not in pair:
                        fail(args, '--replace 需要 old=new 形式：%s' % pair, EXIT_USAGE)
                    old, repl = pair.split('=', 1)
                    if old not in new:
                        fail(args, '原文里找不到要替换的内容：%s' % old, EXIT_ERR)
                    new = new.replace(old, repl)
                content = new
            if content is not None:
                body['content'] = content
                if not args.type and args.file and args.file != '-':
                    body['type'] = infer_type(args.file, None) or None
                    if body['type'] is None:
                        del body['type']

            if not body:
                fail(args, '没有可改的字段（--title / --file / --stdin / --content / --replace / --public / --private / --password）', EXIT_USAGE)
            api('PATCH', '/api/pages/' + urllib.parse.quote(ident), body)
            changed = sorted(k for k in body if k != 'content')
            if 'content' in body:
                changed.append('content(%d 字符)' % len(body['content']))
            emit(args, {'ok': True, 'ref': args.ref, 'changed': changed},
                 ['%s 已更新：%s' % (args.ref, ', '.join(changed))])
        if kind == 'proto':
            body = {}
            if args.title is not None:
                body['title'] = args.title
            if args.tags is not None:
                body['tags'] = [t.strip() for t in args.tags.split(',') if t.strip()]
            if args.public or args.private:
                body['isPrivate'] = bool(args.private)
            if args.password is not None:
                body['password'] = args.password
            if not body:
                fail(args, '没有可改的字段（--title / --tags / --public / --private / --password）', EXIT_USAGE)
            api('PATCH', '/api/protos/' + urllib.parse.quote(ident), body)
            emit(args, {'ok': True, 'ref': args.ref, 'changed': sorted(body)}, ['%s 已更新' % args.ref])
        if kind in ('project', 'group'):
            body = {}
            if args.title is not None:
                body['name'] = args.title
            if not body:
                fail(args, '没有可改的字段（--title）', EXIT_USAGE)
            path = '/api/%ss/%s' % (kind, urllib.parse.quote(ident))
            api('PATCH', path, body)
            emit(args, {'ok': True, 'ref': args.ref, 'changed': body}, ['%s 已更新' % args.ref])
        fail(args, '不支持的引用类型：%s' % kind, EXIT_USAGE)
    guard(run, args)


def cmd_group_create(args):
    """新建分组（可挂在项目下，或独立分组）。服务端：POST /api/groups。"""
    def run():
        name = (args.name or '').strip()
        if not name or len(name) > 64:
            fail(args, '分组名称必填，最长 64 字符', EXIT_USAGE)
        body = {'name': name}
        if args.project:
            body['projectId'] = args.project
        r = api('POST', '/api/groups', body)
        emit(args, {'ok': True, 'ref': 'group:' + r.get('id', ''), 'id': r.get('id'),
                    'name': r.get('name'), 'projectId': r.get('projectId')},
             ['已创建分组：%s  [group:%s]  项目 %s' % (r.get('name'), r.get('id'), r.get('projectId') or '（独立）')])
    guard(run, args)


def cmd_rm(args):
    def run():
        targets = args.refs
        plan = []
        for ref in targets:
            kind, ident = ref_split(ref)
            plan.append({'ref': ref, 'kind': kind, 'id': ident})
        # 只有图片和原型进回收站；页面 / 项目 / 分组在服务端是直接删除
        forever = [p['ref'] for p in plan if p['kind'] not in ('img', 'image', 'proto')]
        if not args.yes:
            warn = ['注意，以下删除后无法恢复：%s' % ', '.join(forever)] if forever else []
            emit(args, {'ok': True, 'dryRun': True, 'toDelete': plan, 'permanent': forever,
                        'hint': ('permanent 里的对象删除后无法恢复，先向用户确认。' if forever else '') + '确认无误后加 --yes 执行'},
                 ['待删除（dry-run，未执行）：'] + ['  %s' % p['ref'] for p in plan] + warn + ['确认无误后加 --yes 执行'])
        done = []
        for p in plan:
            kind, ident = p['kind'], p['id']
            if kind in ('img', 'image'):
                api('DELETE', '/delete/' + urllib.parse.quote(ident))
            elif kind == 'page':
                api('DELETE', '/api/pages/' + urllib.parse.quote(ident))
            elif kind == 'proto':
                api('DELETE', '/api/protos/' + urllib.parse.quote(ident))
            elif kind in ('project', 'group'):
                api('DELETE', '/api/%ss/%s' % (kind, urllib.parse.quote(ident)))
            else:
                fail(args, '不支持的引用类型：%s' % kind, EXIT_USAGE)
            done.append(p['ref'])
        trashed = [d for d in done if d not in forever]
        lines = []
        if trashed:
            lines += ['已移至回收站（30 天内可在网页端恢复；彻底删除前链接仍能打开）：'] + ['  ' + d for d in trashed]
        if forever:
            lines += ['已永久删除（无法恢复）：'] + ['  ' + d for d in done if d in forever]
        emit(args, {'ok': True, 'deleted': done, 'trashed': trashed, 'permanent': forever}, lines)
    guard(run, args)


def cmd_versions(args):
    def run():
        protos = api('GET', '/api/protos')['protos']
        proto = next((p for p in protos if p['protoId'] == args.proto), None)
        if not proto:
            fail(args, '找不到原型 %s' % args.proto, EXIT_ERR)
        vers = proto.get('versions') or []
        note = '历史版本的文件字节会被新版本覆盖，只能拉当前版本的正文。'
        emit(args, {'ok': True, 'protoId': proto['protoId'], 'title': proto.get('title'),
                    'current': proto.get('version'), 'versions': vers, 'note': note},
             ['%s  v%s（当前）' % (proto.get('title'), proto.get('version'))]
             + ['  v%s  %s  %s 文件  %s' % (v.get('v'), time.strftime('%Y-%m-%d %H:%M', time.localtime((v.get('at') or 0) / 1000)),
                                             v.get('files'), '%.1f KB' % ((v.get('size') or 0) / 1024.0)) for v in vers]
             + ['', note])
    guard(run, args)


# ── MCP（本地 stdio）─────────────────────────────────────────────────────────
#
# `onimg-agent mcp`：给 MCP 客户端用。跑在用户本机，上传类工具只收**文件路径**，
# 由本机读文件直传服务器 —— 图片不经过模型上下文，服务端也不需要 MCP 接口。
#
# 每个工具调用 = 用同一个脚本跑一次对应的子命令，权限、校验、退出码与命令行
# 完全一致，不维护第二套实现。
#
# 只实现 initialize 握手（2025-11-25 及更早）。更新版规范的客户端探测到这类
# 服务器后会回退到握手，见规范 transports/stdio 的 Backward Compatibility。

MCP_PROTOCOLS = ('2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05')
MCP_PAGE_INLINE_MAX = 100000
MCP_CALL_TIMEOUT = 600
MCP_INDEX_TTL = 120


class McpToolError(Exception):
    pass


def _schema(props, required=()):
    return {'type': 'object', 'properties': props, 'required': list(required), 'additionalProperties': False}


_STR = {'type': 'string'}
_BOOL = {'type': 'boolean'}
_REF = {'type': 'string', 'description': 'kind:id，如 img:123-ab.png / page:weekly / proto:abc123，取自 onimg_search 的 ref'}
_PATH = {'type': 'string', 'description': '本机绝对路径'}

MCP_TOOLS = [
    {'name': 'onimg_status', 'description': '当前登录的账号、权限（只读/读写）和服务器地址。',
     'inputSchema': _schema({}), 'annotations': {'readOnlyHint': True}},
    {'name': 'onimg_search', 'description': '按关键字查找本账号的图片、页面、原型、项目、分组，返回 ref。找对象时先用它。',
     'inputSchema': _schema({
         'query': {'type': 'string', 'description': '名称 / 标题 / 标签里的子串；不给则列出全部'},
         'kind': {'type': 'string', 'enum': ['all', 'img', 'page', 'proto', 'project', 'group']},
         'limit': {'type': 'integer', 'minimum': 1, 'maximum': 100, 'description': '默认 20'},
         'refresh': {'type': 'boolean', 'description': '在网页端刚改过内容时传 true'},
     }), 'annotations': {'readOnlyHint': True}},
    {'name': 'onimg_get', 'description': '读取一个对象。页面不给 save_to 时直接返回正文；图片和原型必须给 save_to，下载到本机。',
     'inputSchema': _schema({'ref': _REF, 'save_to': _PATH}, ['ref'])},
    {'name': 'onimg_upload_images', 'description': '上传本机图片，返回直链。只传路径，不要把图片内容放进参数。图片直链任何人都能访问。',
     'inputSchema': _schema({'paths': {'type': 'array', 'items': _PATH, 'minItems': 1}}, ['paths'])},
    {'name': 'onimg_publish_page', 'description': '新建 Markdown / HTML 页面。file 与 content 二选一；用 content 时必须给 slug 和 type。'
     'HTML 里引用的本机图片会自动上传并换成直链。',
     'inputSchema': _schema({
         'file': _PATH, 'content': _STR,
         'type': {'type': 'string', 'enum': ['markdown', 'html']},
         'title': _STR, 'slug': {'type': 'string', 'description': '链接后缀，对外分享用英文'},
         'public': {'type': 'boolean', 'description': 'true = 出现在公开列表；false = 私有'},
         'project': _STR, 'group': _STR,
     }, ['public'])},
    {'name': 'onimg_upload_prototype', 'description': '上传原型（本机目录或 zip）。给 id 是更新已有原型。'
     '以 . 开头的隐藏文件不会上传，返回里的 skippedHidden 要告诉用户。',
     'inputSchema': _schema({'path': _PATH, 'title': _STR, 'id': {'type': 'string', 'description': '要更新的原型 ID'}}, ['path'])},
    {'name': 'onimg_edit', 'description': '改标题、标签、可见性或页面正文。正文三选一：content / file / replace。',
     'inputSchema': _schema({
         'ref': _REF, 'title': _STR, 'tags': {'type': 'array', 'items': _STR}, 'public': _BOOL,
         'content': _STR, 'file': _PATH,
         'replace': {'type': 'array', 'items': _schema({'old': _STR, 'new': _STR}, ['old', 'new'])},
     }, ['ref']), 'annotations': {'destructiveHint': True}},
    {'name': 'onimg_delete', 'description': '删除。图片和原型进回收站（30 天内可在网页端恢复，彻底删除前链接仍能打开）；'
     '页面、项目、分组是永久删除，无法恢复。默认只预览清单；把清单给用户确认后，才可带 confirm=true 再调一次。'
     '返回里的 permanent 是删了找不回的对象，确认前要明确告诉用户。',
     'inputSchema': _schema({'refs': {'type': 'array', 'items': _REF, 'minItems': 1}, 'confirm': _BOOL}, ['refs']),
     'annotations': {'destructiveHint': True}},
]


def _mcp_str(a, key, required=False):
    v = a.get(key)
    if v is None or v == '':
        if required:
            raise McpToolError('缺少参数 %s' % key)
        return None
    if not isinstance(v, str):
        raise McpToolError('参数 %s 应为字符串' % key)
    return v


def _mcp_path(value):
    if not isinstance(value, str) or not value:
        raise McpToolError('缺少文件路径')
    p = os.path.expanduser(value)
    if not os.path.isabs(p):
        raise McpToolError('请给绝对路径：%s' % value)
    return p


def _mcp_ident(value, label):
    if value in ('.', '..') or any(c in value for c in '/\\?#'):
        raise McpToolError('%s 里不能有 / \\ ? #：%s' % (label, value))
    return value


# MCP 客户端可能没有终端权限，读写本机文件的口子要比命令行收得紧：
# 页面只读文本文件、读取不覆盖已有文件、原型目录顶层要有 HTML。
MCP_TEXT_EXTS = ('.md', '.markdown', '.txt', '.html', '.htm')


def _mcp_text_path(value):
    p = _mcp_path(value)
    if not p.lower().endswith(MCP_TEXT_EXTS):
        raise McpToolError('页面正文只接受 %s 文件：%s' % (' / '.join(MCP_TEXT_EXTS), value))
    return p


def _mcp_new_path(value):
    p = _mcp_path(value)
    if os.path.isdir(p) and not os.listdir(p):
        return p
    if os.path.lexists(p):
        raise McpToolError('目标已存在，换一个路径（不会覆盖本机文件）：%s' % value)
    return p


def _mcp_proto_path(value):
    p = _mcp_path(value)
    if os.path.isfile(p):
        if not p.lower().endswith('.zip'):
            raise McpToolError('原型需要目录或 zip 文件：%s' % value)
        return p
    if not os.path.isdir(p):
        raise McpToolError('路径不存在：%s' % value)
    if not any(n.lower().endswith(('.html', '.htm')) for n in os.listdir(p)):
        raise McpToolError('目录顶层没有 HTML 文件，请指向原型的发布目录（含 index.html 的那一层）：%s' % value)
    return p


def _mcp_ref(value):
    kind, sep, ident = str(value).partition(':')
    if not sep or not ident or kind not in ('img', 'page', 'proto', 'project', 'group'):
        raise McpToolError('引用格式应为 kind:id（img / page / proto / project / group）：%s' % value)
    _mcp_ident(ident, '引用')
    return str(value)


def _mcp_run(argv, stdin=None):
    cmd = [sys.executable, os.path.abspath(__file__), '--json'] + argv
    # 子进程绝不能继承本进程的 stdin —— 那是 MCP 的消息通道
    feed = {'input': stdin} if stdin is not None else {'stdin': subprocess.DEVNULL}
    try:
        r = subprocess.run(cmd, capture_output=True, encoding='utf-8', timeout=MCP_CALL_TIMEOUT, **feed)
    except subprocess.TimeoutExpired:
        raise McpToolError('超过 %d 秒未完成。写操作可能已经生效，先用 onimg_search（refresh=true）核对再决定是否重试'
                           % MCP_CALL_TIMEOUT)
    try:
        data = json.loads(r.stdout)
    except ValueError:
        raise McpToolError((r.stderr or r.stdout or '命令失败').strip()[-500:])
    if r.returncode in (EXIT_OK, EXIT_PARTIAL):
        return data
    msg = data.get('error') or json.dumps(data, ensure_ascii=False)
    if r.returncode == EXIT_AUTH:
        msg += '\n请让用户在自己的终端运行（不要在对话里收密码或 Key）：python3 "%s" auth login 或 auth key' % os.path.abspath(__file__)
    raise McpToolError(msg)


def _mcp_tool(name, a, state):
    if name == 'onimg_status':
        return _mcp_run(['auth', 'status'])

    if name == 'onimg_search':
        kind = a.get('kind') or 'all'
        if kind not in ('all', 'img', 'page', 'proto', 'project', 'group'):
            raise McpToolError('kind 不支持：%s' % kind)
        limit = max(1, min(int(a.get('limit') or 20), 100))
        cache = os.path.join(state['dir'], 'index.json')
        fresh = (not a.get('refresh') and time.time() - state['index_at'] < MCP_INDEX_TTL)
        argv = ['ls', kind, '--index-file' if fresh else '--save-index', cache]
        query = _mcp_str(a, 'query')
        if query:
            argv.append('--q=' + query)
        data = _mcp_run(argv)
        if not fresh:
            state['index_at'] = time.time()
        items = data.get('items', [])
        return {'total': len(items), 'returned': min(len(items), limit), 'items': items[:limit]}

    if name == 'onimg_get':
        ref = _mcp_ref(_mcp_str(a, 'ref', True))
        kind = ref.split(':', 1)[0]
        if kind not in ('img', 'page', 'proto'):
            raise McpToolError('只能读取 img / page / proto')
        if a.get('save_to'):
            return _mcp_run(['get', ref, '--output=' + _mcp_new_path(a['save_to'])])
        if kind != 'page':
            raise McpToolError('读取图片和原型需要 save_to（本机绝对路径）')
        data = _mcp_run(['get', ref, '--output=-'])
        content = data.get('content') or ''
        if len(content) > MCP_PAGE_INLINE_MAX:
            data.update(content=content[:MCP_PAGE_INLINE_MAX], truncated=True, totalChars=len(content),
                        note='正文过长已截断；需要全文请带 save_to')
        return data

    # 以下都是写操作：无论成败，下次检索都重新拉索引
    state['index_at'] = 0

    if name == 'onimg_upload_images':
        paths = a.get('paths')
        if not isinstance(paths, list) or not paths:
            raise McpToolError('paths 应为非空数组')
        return _mcp_run(['push', 'img'] + [_mcp_path(p) for p in paths])

    if name == 'onimg_publish_page':
        if not isinstance(a.get('public'), bool):
            raise McpToolError('public 必须明确给 true 或 false')
        file, content = _mcp_str(a, 'file'), _mcp_str(a, 'content')
        if bool(file) == bool(content):
            raise McpToolError('file 与 content 二选一')
        slug, page_type = _mcp_str(a, 'slug'), _mcp_str(a, 'type')
        if slug:
            _mcp_ident(slug, 'slug')
        if content:
            if not slug or page_type not in ('markdown', 'html'):
                raise McpToolError('用 content 时必须给 slug 和 type（markdown / html）')
            file = os.path.join(state['dir'], 'content.' + ('html' if page_type == 'html' else 'md'))
            with open(file, 'w', encoding='utf-8') as f:
                f.write(content)
        else:
            file = _mcp_text_path(file)
        argv = ['push', 'page', file]
        for key, value in (('title', _mcp_str(a, 'title') or (slug if content else None)), ('slug', slug),
                           ('type', page_type), ('project', _mcp_str(a, 'project')), ('group', _mcp_str(a, 'group'))):
            if value:
                argv.append('--%s=%s' % (key, value))
        if not a['public']:
            argv.append('--private')
        return _mcp_run(argv)

    if name == 'onimg_upload_prototype':
        argv = ['push', 'proto', _mcp_proto_path(a.get('path'))]
        if _mcp_str(a, 'title'):
            argv.append('--title=' + a['title'])
        if _mcp_str(a, 'id'):
            argv.append('--id=' + _mcp_ident(a['id'], 'id'))
        data = _mcp_run(argv)
        if str(data.get('url') or '').startswith('/'):
            data['url'] = load_config()['ONIMG_URL'] + data['url']
        return data

    if name == 'onimg_edit':
        ref = _mcp_ref(_mcp_str(a, 'ref', True))
        argv, stdin = ['edit', ref], None
        if a.get('title') is not None:
            argv.append('--title=' + _mcp_str(a, 'title', True))
        if a.get('tags') is not None:
            if not isinstance(a['tags'], list):
                raise McpToolError('tags 应为数组')
            argv.append('--tags=' + ','.join(str(t) for t in a['tags']))
        if a.get('public') is not None:
            if not isinstance(a['public'], bool):
                raise McpToolError('public 应为 true / false')
            argv.append('--public' if a['public'] else '--private')
        body = [k for k in ('content', 'file', 'replace') if a.get(k) is not None]
        if len(body) > 1:
            raise McpToolError('content / file / replace 只能给一个')
        if body and not ref.startswith('page:'):
            raise McpToolError('只有页面能改正文')
        if a.get('file') is not None:
            argv.append('--file=' + _mcp_text_path(a['file']))
        elif a.get('content') is not None:
            argv, stdin = argv + ['--stdin'], _mcp_str(a, 'content', True)
        elif a.get('replace') is not None:
            # 在这里替换而不是走 --replace old=new：HTML 里到处是等号
            text = _mcp_run(['get', ref, '--output=-']).get('content') or ''
            for pair in a['replace']:
                old, new = pair.get('old'), pair.get('new')
                if not old or not isinstance(new, str) or old not in text:
                    raise McpToolError('原文里找不到要替换的内容：%s' % old)
                text = text.replace(old, new)
            argv, stdin = argv + ['--stdin'], text
        return _mcp_run(argv, stdin=stdin)

    if name == 'onimg_delete':
        refs = a.get('refs')
        if not isinstance(refs, list) or not refs:
            raise McpToolError('refs 应为非空数组')
        argv = ['rm'] + [_mcp_ref(r) for r in refs]
        if a.get('confirm') is True:
            argv.append('--yes')
        return _mcp_run(argv)

    raise McpToolError('没有这个工具：%s' % name)


def _mcp_handle(line, state):
    def error(mid, code, message):
        return {'jsonrpc': '2.0', 'id': mid, 'error': {'code': code, 'message': message}}

    try:
        msg = json.loads(line)
    except ValueError:
        return error(None, -32700, 'Parse error')
    if not isinstance(msg, dict):
        return error(None, -32600, 'Invalid Request')
    if 'id' not in msg or 'method' not in msg:
        return None                                  # 通知，或客户端的响应
    mid, method, params = msg['id'], msg['method'], msg.get('params') or {}
    if not isinstance(params, dict):
        return error(mid, -32602, 'Invalid params')

    if method == 'initialize':
        asked = params.get('protocolVersion')
        result = {
            'protocolVersion': asked if asked in MCP_PROTOCOLS else MCP_PROTOCOLS[0],
            'capabilities': {'tools': {}},
            'serverInfo': {'name': 'onimg', 'version': AGENT_VERSION},
            'instructions': 'Onimg 图床与页面托管。先用 onimg_search 找对象；上传只传本机路径。',
        }
    elif method == 'ping':
        result = {}
    elif method == 'tools/list':
        result = {'tools': MCP_TOOLS}
    elif method == 'tools/call':
        name, a = params.get('name'), params.get('arguments') or {}
        if name not in [t['name'] for t in MCP_TOOLS] or not isinstance(a, dict):
            return error(mid, -32602, 'Unknown tool or invalid arguments: %s' % name)
        try:
            data = _mcp_tool(name, a, state)
            result = {'content': [{'type': 'text', 'text': json.dumps(data, ensure_ascii=False)}], 'isError': False}
        except Exception as e:                       # 单个调用失败不能拖垮整个服务
            result = {'content': [{'type': 'text', 'text': str(e) or type(e).__name__}], 'isError': True}
    else:
        return error(mid, -32601, 'Method not found: %s' % method)
    return {'jsonrpc': '2.0', 'id': mid, 'result': result}


def cmd_mcp(args):
    try:
        sys.stdin.reconfigure(encoding='utf-8')
    except Exception:
        pass
    state = {'dir': tempfile.mkdtemp(prefix='onimg-mcp-'), 'index_at': 0}
    try:
        for line in sys.stdin:
            if not line.strip():
                continue
            reply = _mcp_handle(line, state)
            if reply is not None:
                # 默认的 ensure_ascii 保证一条消息一定是一行
                sys.stdout.write(json.dumps(reply) + '\n')
                sys.stdout.flush()
    finally:
        shutil.rmtree(state['dir'], ignore_errors=True)


# ── CLI ──────────────────────────────────────────────────────────────────────

def build_parser():
    p = argparse.ArgumentParser(prog='onimg-agent', description='Onimg 非交互 CLI（Agent / Skill 用）')
    p.add_argument('--json', action='store_true', help='输出机器可解析的 JSON')
    p.add_argument('--version', action='version', version='onimg-agent ' + AGENT_VERSION)
    # --json 放在子命令前后都要能用：Agent 自然会把全局开关写在最后，
    # 只定义在顶层的话 argparse 会直接报 unrecognized arguments。
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument('--json', action='store_true', default=argparse.SUPPRESS, help=argparse.SUPPRESS)
    sub = p.add_subparsers(dest='cmd', required=True)

    a = sub.add_parser('auth', help='登录 / 状态 / 退出', parents=[common])
    a.add_argument('action', choices=['login', 'key', 'status', 'logout'],
                   help='login=浏览器授权；key=保存 API Key（交互输入或从 stdin 读）')
    a.add_argument('--scope', choices=['read', 'write'], default='write', help='申请只读还是读写（默认读写）')
    a.add_argument('--url', help='服务器地址（首次使用或切换实例时）')
    a.set_defaults(func=cmd_auth)

    ls = sub.add_parser('ls', help='列出索引内容', parents=[common])
    ls.add_argument('kind', nargs='?', default='all', choices=['all', 'img', 'page', 'proto', 'project', 'group'])
    ls.add_argument('--q', help='本地关键字过滤')
    ls.add_argument('--index-file', help='读本地索引文件（同会话缓存复用，零网络；不给则在线拉 /api/index）')
    ls.add_argument('--save-index', metavar='PATH', help='在线拉取后把原始索引存到 PATH，供后续 --index-file 复用')
    ls.set_defaults(func=cmd_ls)

    t = sub.add_parser('tree', help='目录树（项目 / 分组 → 页面）', parents=[common])
    t.add_argument('--index-file', help='读本地索引文件（同会话缓存复用，零网络；不给则在线拉 /api/index）')
    t.add_argument('--save-index', metavar='PATH', help='在线拉取后把原始索引存到 PATH，供后续 --index-file 复用')
    t.set_defaults(func=cmd_tree)

    g = sub.add_parser('get', help='取单个对象（img / page / proto）', parents=[common])
    g.add_argument('ref', help='kind:id，例如 img:123-ab.jpg')
    g.add_argument('-o', '--output', help='输出路径（目录或文件）')
    g.set_defaults(func=cmd_get)

    pl = sub.add_parser('pull', help='批量拉取到本地（当前版本）', parents=[common])
    pl.add_argument('ref', nargs='?', help='可选：只拉某个对象，例如 proto:abc')
    pl.add_argument('--all', action='store_true', help='图片 + 页面 + 原型')
    pl.add_argument('--kind', choices=['img', 'page', 'proto'], help='只拉某一类')
    pl.add_argument('-o', '--output', default='onimg-backup')
    pl.add_argument('--concurrency', type=int, default=8)
    pl.add_argument('--timeout', type=int, default=20, help='单次请求超时秒数（默认 20）')
    pl.add_argument('--index-file', help='读本地索引文件（同会话缓存复用，零网络；单拉 img/page 时不需要索引）')
    pl.add_argument('--force', action='store_true', help='重新下载已存在的文件（默认跳过，用于断点续传）')
    pl.set_defaults(func=cmd_pull)

    ps = sub.add_parser('push', help='上传', parents=[common])
    ps.add_argument('what', choices=['img', 'proto', 'page'])
    ps.add_argument('files', nargs='+')
    ps.add_argument('--id', dest='proto_id', help='原型 ID：填了就是更新（增量）')
    ps.add_argument('--title')
    ps.add_argument('--password')
    ps.add_argument('--slug', help='页面 slug（默认取文件名）')
    ps.add_argument('--type', choices=['markdown', 'html'], help='页面类型（默认按扩展名猜）')
    ps.add_argument('--project', help='页面所属项目 ID')
    ps.add_argument('--group', help='页面所属分组 ID')
    ps.add_argument('--public', action='store_true', help='页面公开（默认）')
    ps.add_argument('--private', action='store_true', help='页面私有（不进公开列表）')
    ps.add_argument('--no-imgs', dest='no_imgs', action='store_true',
                    help='HTML 页面不自动外链化本地图片（默认会传图并替换引用）')
    ps.add_argument('--concurrency', type=int, default=4, help='push img / HTML 外链图片的并发数（默认 4，1=串行）')
    ps.set_defaults(func=cmd_push)

    e = sub.add_parser('edit', help='改元数据或文档正文（标题 / 标签 / 可见性 / 密码 / 内容）', parents=[common])
    e.add_argument('ref')
    e.add_argument('--title')
    e.add_argument('--tags')
    e.add_argument('--public', action='store_true')
    e.add_argument('--private', action='store_true')
    e.add_argument('--password')
    e.add_argument('--file', help='用文件内容替换页面正文（- 表示读 stdin）')
    e.add_argument('--stdin', action='store_true', help='从 stdin 读正文')
    e.add_argument('--content', help='直接给正文（适合短内容）')
    e.add_argument('--replace', action='append', metavar='OLD=NEW',
                   help='定点替换：把原文里的 OLD 换成 NEW，可重复')
    e.add_argument('--type', choices=['markdown', 'html'], help='改页面类型')
    e.add_argument('--project', help='页面所属项目 ID（none=清除；仅 page）')
    e.add_argument('--group', help='页面所属分组 ID（none=清除；仅 page；只给它时自动补所属项目）')
    e.add_argument('--index-file', help='本地索引文件（校验 --project/--group 归属一致性）')
    e.set_defaults(func=cmd_edit)

    gc = sub.add_parser('group', help='分组管理', parents=[common])
    gc.add_argument('action', choices=['create'])
    gc.add_argument('--name', required=True, help='分组名称（1–64 字符）')
    gc.add_argument('--project', help='所属项目 ID（不给则建独立分组）')
    gc.set_defaults(func=cmd_group_create)

    r = sub.add_parser('rm', help='删除（默认 dry-run）', parents=[common])
    r.add_argument('refs', nargs='+')
    r.add_argument('--yes', action='store_true', help='真的执行删除')
    r.set_defaults(func=cmd_rm)

    v = sub.add_parser('versions', help='原型版本列表', parents=[common])
    v.add_argument('proto')
    v.set_defaults(func=cmd_versions)

    m = sub.add_parser('mcp', help='以本地 MCP 服务器运行（stdio）')
    m.set_defaults(func=cmd_mcp)

    u = sub.add_parser('update', help='把自己更新到服务器上的最新版', parents=[common])
    u.set_defaults(func=cmd_update)

    return p


def main(argv=None):
    # 控制台 / 管道编码跟系统 locale 走：Docker 里 LANG 未设（ASCII）、Windows
    # 的 cp1252 都会让中文标题、中文错误信息在 print 时抛 UnicodeEncodeError，
    # 把一次正常的 pull 变成一整屏 Traceback。--json 的消费方（Agent）本来
    # 就按 UTF-8 解析，所以这里统一成 UTF-8；reconfigure 不存在（被替换成
    # StringIO 之类的流）时静默跳过，不影响功能。
    for _stream in (sys.stdout, sys.stderr):
        try:
            _stream.reconfigure(encoding='utf-8')
        except Exception:
            pass
    args = build_parser().parse_args(argv)
    try:
        args.func(args)
    except ApiError as e:
        translate_error(e, args)
    except KeyboardInterrupt:
        sys.exit(130)


if __name__ == '__main__':
    main()
