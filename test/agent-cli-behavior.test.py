#!/usr/bin/env python3
"""onimg-agent 的行为回归（由 test/features/agent-cli-behavior.test.js 调用）。

覆盖三类真实缺陷：

1. CLI 契约：--help / 无参数 / 错误引用 / 未登录的退出码与输出
2. **非 UTF-8 locale 下的中文**：Docker（LANG 未设 → ASCII）、Windows（cp1252）
   都会让「写文件」和「print」抛 UnicodeEncodeError，把一次正常 pull 变成
   一整屏 Traceback。这里用 PYTHONUTF8=0 PYTHONCOERCECLOCALE=0 LC_ALL=C
   把子进程钉在 ASCII 默认编码上复现（3.15 下只设 LC_ALL=C 会被 PEP538/540
   自动转成 UTF-8，两个 PYTHON* 变量缺一不可）。
3. 原型文件清单是远端数据，落盘前必须挡住路径穿越。

所有子进程都用 ONIMG_URL=http://127.0.0.1:1（必然连不上），不会打到真站点。
"""
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AGENT = os.path.join(ROOT, 'skills', 'onimg', 'scripts', 'onimg-agent.py')

spec = importlib.util.spec_from_file_location('agent_under_test', AGENT)
agent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(agent)

# 与 locale 相关的变量必须显式接管：父进程若已经是 UTF-8，子进程测不出这个坑。
_LOCALE_KEYS = ('PYTHONUTF8', 'PYTHONIOENCODING', 'PYTHONCOERCECLOCALE',
                'LC_ALL', 'LANG', 'LANGUAGE')

# ASCII 默认编码的「最小容器 / cron / Windows 控制台」复现组合。
ASCII_LOCALE = {'PYTHONUTF8': '0', 'PYTHONCOERCECLOCALE': '0',
                'LC_ALL': 'C', 'LANG': 'C'}


def run_cli(args, cfg_dir, extra_env=None, **kwargs):
    env = {k: v for k, v in os.environ.items() if k not in _LOCALE_KEYS}
    env.update({
        'XDG_CONFIG_HOME': cfg_dir,
        # 必然连不上：任何用例都不该依赖真实服务，也不该有机会打到真站点
        'ONIMG_URL': 'http://127.0.0.1:1',
    })
    if extra_env:
        env.update(extra_env)
    return subprocess.run([sys.executable, AGENT] + args, env=env,
                          capture_output=True, text=True, encoding='utf-8',
                          timeout=120, **kwargs)


class CliContractTest(unittest.TestCase):
    def setUp(self):
        self.cfg = tempfile.mkdtemp(prefix='onimg-cfg-')
        self.addCleanup(shutil.rmtree, self.cfg, True)

    def test_help_exits_zero(self):
        r = run_cli(['--help'], self.cfg)
        self.assertEqual(r.returncode, agent.EXIT_OK, r.stderr)
        self.assertIn('usage:', r.stdout)

    def test_no_args_is_usage_error(self):
        r = run_cli([], self.cfg)
        self.assertEqual(r.returncode, agent.EXIT_USAGE, r.stdout + r.stderr)
        self.assertIn('usage:', r.stderr)

    def test_bad_ref_message_on_stderr(self):
        r = run_cli(['get', 'badref'], self.cfg)
        self.assertEqual(r.returncode, agent.EXIT_ERR)
        self.assertIn('kind:id', r.stderr)
        self.assertNotIn('Traceback', r.stderr)

    def test_auth_status_when_logged_out(self):
        r = run_cli(['auth', 'status', '--json'], self.cfg)
        self.assertEqual(r.returncode, agent.EXIT_AUTH)
        self.assertEqual(json.loads(r.stdout),
                         {'ok': False, 'loggedIn': False,
                          'server': 'http://127.0.0.1:1'})

    def test_auth_status_never_prints_token(self):
        tok = ('eyJ1c2VybmFtZSI6ICJhbGljZSIsICJzY29wZSI6ICJ3cml0ZSIsICJleHAiOiA5OTk5'
               'OTk5OTk5OTk5fQ.sig')
        cfg_dir = os.path.join(self.cfg, 'onimg')
        os.makedirs(cfg_dir, exist_ok=True)
        with open(os.path.join(cfg_dir, 'token'), 'w', encoding='utf-8') as f:
            f.write(tok)
        for extra in ([], ['--json']):
            r = run_cli(['auth', 'status'] + extra, self.cfg)
            self.assertNotIn(tok, r.stdout)
            self.assertNotIn(tok, r.stderr)
        r = run_cli(['auth', 'status', '--json'], self.cfg)
        self.assertIn('alice', r.stdout)

    def test_json_partial_failure_is_parseable(self):
        missing = os.path.join(self.cfg, 'nope.png')
        r = run_cli(['push', 'img', missing, '--json'], self.cfg)
        self.assertEqual(r.returncode, agent.EXIT_PARTIAL, r.stdout + r.stderr)
        payload = json.loads(r.stdout)
        self.assertFalse(payload['ok'])
        self.assertEqual(payload['results'][0]['error'], '文件不存在')


class AsciiLocaleTest(unittest.TestCase):
    """修复前：pull 在写 index.json 时抛
    UnicodeEncodeError: 'ascii' codec can't encode characters ...，退出码 1。"""

    def setUp(self):
        self.cfg = tempfile.mkdtemp(prefix='onimg-cfg-')
        self.addCleanup(shutil.rmtree, self.cfg, True)
        self.work = tempfile.mkdtemp(prefix='onimg-pull-')
        self.addCleanup(shutil.rmtree, self.work, True)

    def _write_index(self):
        idx = {
            'account': {'username': 'u'},
            'counts': {'images': 1, 'pages': 1, 'protos': 1,
                       'projects': 0, 'groups': 0},
            'projects': [], 'groups': [],
            'pages': [{'slug': 'note', 'title': '中文标题', 'type': 'markdown',
                       'isPublic': True}],
            'images': [{'key': 'a.png', 'name': '中文图片.png', 'size': 10,
                        'isPublic': True, 'tags': [], 'url': 'x'}],
            'protos': [{'protoId': 'p1', 'title': '中文原型', 'version': 1,
                        'versions': [], 'fileCount': 0, 'totalSize': 0,
                        'isPrivate': False}],
        }
        path = os.path.join(self.work, 'idx.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(idx, f, ensure_ascii=False)
        return path

    def test_pull_writes_chinese_index_under_ascii_locale(self):
        self._write_index()
        r = run_cli(['pull', 'proto:p1', '--index-file', 'idx.json',
                     '-o', 'out', '--timeout', '5'],
                    self.cfg, ASCII_LOCALE, cwd=self.work)
        self.assertNotIn('UnicodeEncodeError', r.stderr)
        self.assertNotIn('Traceback', r.stderr)
        # 原型清单必然取不到（连不上），所以是「部分成功」；关键是不崩
        self.assertEqual(r.returncode, agent.EXIT_PARTIAL, r.stdout + r.stderr)

        out = os.path.join(self.work, 'out')
        with open(os.path.join(out, 'index.json'), encoding='utf-8') as f:
            self.assertEqual(json.load(f)['pages'][0]['title'], '中文标题')
        with open(os.path.join(out, 'tree.json'), encoding='utf-8') as f:
            self.assertEqual(json.load(f)['account'], {'username': 'u'})

    def test_print_survives_ascii_locale(self):
        """控制台输出同理：--json 的下游（Agent）按 UTF-8 解析，不能被 locale 截断。"""
        self._write_index()
        r = run_cli(['ls', '--index-file', 'idx.json'],
                    self.cfg, ASCII_LOCALE, cwd=self.work)
        self.assertNotIn('UnicodeEncodeError', r.stderr)
        self.assertNotIn('Traceback', r.stderr)


class ProtoPathGuardTest(unittest.TestCase):
    def test_unsafe_paths_rejected(self):
        for bad in ('../../etc/passwd', '/etc/passwd', 'a/../../b', '..\\..\\evil',
                    'C:/Windows/x', 'a//b', './x', 'dir/', '', None):
            self.assertIsNone(agent._safe_rel_path(bad), bad)

    def test_normal_paths_kept(self):
        for good in ('index.html', 'assets/a.css', '.htaccess', '深/中文.html',
                     'a b.html'):
            self.assertEqual(agent._safe_rel_path(good), good)

    def test_fetch_proto_files_drops_escaping_entries(self):
        orig_api, orig_cfg = agent.api, agent.load_config
        agent.api = lambda *a, **kw: {'files': ['index.html', '../../evil.html',
                                                '/etc/passwd', 'assets/ok.js']}
        agent.load_config = lambda: {'ONIMG_URL': 'https://img.example'}
        try:
            out = agent._fetch_proto_files({'protoId': 'p1', 'version': 1})
        finally:
            agent.api, agent.load_config = orig_api, orig_cfg
        self.assertEqual([rel for rel, _ in out], ['index.html', 'assets/ok.js'])
        self.assertEqual(out[0][1], 'https://img.example/proto/p1/index.html')


class ProtoHiddenFileTest(unittest.TestCase):
    """打包阶段就丢掉隐藏文件：自建实例的服务端可能还没有这道过滤。"""

    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp, True)

    def put(self, rel, data=b'x'):
        full = os.path.join(self.tmp, 'src', rel)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, 'wb') as f:
            f.write(data)

    def test_directory(self):
        for rel in ('index.html', 'a..b.js', '.env', '.DS_Store', '.git/config', 'sub/.npmrc', 'sub/ok.css'):
            self.put(rel)
        out = os.path.join(self.tmp, 'out.zip')
        skipped = agent._zip_directory(os.path.join(self.tmp, 'src'), out)
        self.assertEqual(skipped, ['.env', '.git/', 'sub/.npmrc'])
        with zipfile.ZipFile(out) as z:
            self.assertEqual(sorted(z.namelist()), ['a..b.js', 'index.html', 'sub/ok.css'])

    def test_directory_that_is_itself_hidden(self):
        self.put('index.html')
        hidden = os.path.join(self.tmp, '.output')
        os.rename(os.path.join(self.tmp, 'src'), hidden)
        out = os.path.join(self.tmp, 'out.zip')
        self.assertEqual(agent._zip_directory(hidden, out), [])
        with zipfile.ZipFile(out) as z:
            self.assertEqual(z.namelist(), ['index.html'])

    def test_zip_keeps_non_utf8_flag_chinese_names(self):
        src = os.path.join(self.tmp, 'in.zip')
        with zipfile.ZipFile(src, 'w') as z:
            z.writestr('index.html', 'x')
            z.writestr('XXXXXX.js', 'y')          # 占位，下面换成 6 字节的 UTF-8 中文名
            z.writestr('.env', 'DUMMY=1')
        with open(src, 'rb') as f:
            raw = f.read()
        with open(src, 'wb') as f:
            f.write(raw.replace(b'XXXXXX', '中文'.encode('utf-8')))
        out = os.path.join(self.tmp, 'out.zip')
        self.assertEqual(agent._strip_hidden_from_zip(src, out), ['.env'])
        with zipfile.ZipFile(out) as z:
            self.assertEqual(sorted(z.namelist()), ['index.html', '中文.js'])

    def test_clean_zip_is_left_alone(self):
        src = os.path.join(self.tmp, 'in.zip')
        with zipfile.ZipFile(src, 'w') as z:
            z.writestr('index.html', 'x')
            z.writestr('__MACOSX/._index.html', 'junk')
        out = os.path.join(self.tmp, 'out.zip')
        self.assertEqual(agent._strip_hidden_from_zip(src, out), [])
        self.assertFalse(os.path.exists(out))


if __name__ == '__main__':
    unittest.main(verbosity=2)
