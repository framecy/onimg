#!/usr/bin/env python3
"""onimg-agent：HTML 本地图片外链化的纯逻辑测试（由 vitest 测试调用）。

只验证本地收集 / 替换 / 上传链路，不碰真实网络：api() 用 mock 替换。
"""
import importlib.util
import os
import shutil
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location(
    'onimg_agent_under_test', os.path.join(ROOT, 'skills', 'onimg', 'scripts', 'onimg-agent.py'))
agent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(agent)

HTML = '''<!doctype html>
<html><head>
<link rel="icon" href="assets/d.svg">
<style>
  .bg { background: url("assets/b.jpg") no-repeat; }
  .bg2 { background: url(assets/a.png); }
</style>
</head><body>
<img src="assets/a.png" alt="a">
<img src='assets/b.jpg' srcset="assets/b.jpg 1x, assets/sub/c.webp 2x">
<img src="https://cdn.example.com/e.png">
<img src="data:image/png;base64,AAA">
<img src="#anchor">
<img src="assets/font.woff">
<img src="assets/missing.png">
<img src="./assets/d.svg">
<video poster="assets/sub/c.webp"></video>
<div style="background:url('assets/b.jpg')"></div>
<source srcset="assets/sub/c.webp">
</body></html>'''

EXPECTED_REFS = ['assets/a.png', 'assets/b.jpg', 'assets/sub/c.webp', './assets/d.svg']


class Args:
    json = False
    concurrency = 4


class HtmlImageTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        os.makedirs(os.path.join(self.tmp, 'assets', 'sub'))
        for name in ['assets/a.png', 'assets/b.jpg', 'assets/sub/c.webp',
                     'assets/d.svg', 'assets/font.woff']:
            with open(os.path.join(self.tmp, name), 'wb') as f:
                f.write(b'fake')
        self.orig_api = agent.api

    def tearDown(self):
        agent.api = self.orig_api
        shutil.rmtree(self.tmp)

    def test_collect_filters_and_dedups(self):
        refs = agent.collect_html_images(HTML, self.tmp)
        self.assertEqual([r for r, _ in refs], EXPECTED_REFS)
        # ./assets/d.svg 与 assets/d.svg 指向同一文件：按绝对路径去重
        self.assertEqual(len(set(p for _, p in refs)), 4)

    def test_replace_keeps_quotes_and_externals(self):
        refs = agent.collect_html_images(HTML, self.tmp)
        url_by_ref = {r: 'https://img.example/' + os.path.basename(p) for r, p in refs}
        new, n = agent.replace_html_images(HTML, url_by_ref)
        self.assertGreaterEqual(n, 9)
        for frag in [
            'src="https://img.example/a.png"',
            "src='https://img.example/b.jpg'",
            'srcset="https://img.example/b.jpg 1x, https://img.example/c.webp 2x"',
            'url("https://img.example/b.jpg")',
            'url(https://img.example/a.png)',
            "url('https://img.example/b.jpg')",
            'href="https://img.example/d.svg"',   # 归一化兜底：./assets/d.svg
            'poster="https://img.example/c.webp"',
        ]:
            self.assertIn(frag, new, frag)
        for untouched in ['cdn.example.com', 'base64,AAA', '#anchor',
                          'font.woff', 'missing.png']:
            self.assertIn(untouched, new, untouched)

    def test_push_images_uploads_once_each(self):
        calls = []

        def fake_api(method, path, body=None, raw=None, headers=None, base=None, token=None):
            calls.append(path)
            return {'url': 'https://img.example/up/%d' % len(calls), 'key': 'k%d' % len(calls)}

        agent.api = fake_api
        report = agent.push_page_images(Args(), HTML, self.tmp)
        self.assertEqual(len(report['images']), 4)
        self.assertEqual(len(calls), 4)
        self.assertGreaterEqual(report['replaced'], 9)
        for img in report['images']:
            self.assertIn(img['url'], report['content'])
        self.assertNotIn('src="assets/a.png"', report['content'])

    def test_any_upload_failure_aborts_page(self):
        state = {'n': 0}

        def fail_api(method, path, body=None, raw=None, headers=None, base=None, token=None):
            state['n'] += 1
            if state['n'] == 1:
                raise agent.ApiError(500, {'error': 'boom'})
            return {'url': 'https://img.example/ok', 'key': 'k'}

        agent.api = fail_api
        with self.assertRaises(SystemExit) as cm:
            agent.push_page_images(Args(), HTML, self.tmp)
        self.assertEqual(cm.exception.code, agent.EXIT_PARTIAL)

    def test_markdown_content_ignored(self):
        self.assertEqual(agent.collect_html_images('![x](a.png)', self.tmp), [])


if __name__ == '__main__':
    unittest.main(verbosity=2)
