// onimg-agent HTML 本地图片外链化的逻辑回归：用真 Python 解释器验证收集/替换/上传链路。
// 与 src/agent-cli.generated.js 的构建产物无关，直接测 skills/onimg/scripts/onimg-agent.py 源文件。
import { describe, test, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pyTest = path.join(root, 'test', 'agent-html-imgs.test.py');

describe('onimg-agent HTML 本地图片外链化', () => {
  test('收集/替换/上传/失败中止的纯逻辑验证', () => {
    const r = spawnSync('python3', [pyTest], { cwd: root, encoding: 'utf8' });
    expect(r.error).toBeUndefined();
    expect(r.status, (r.stderr || '') + '\n' + (r.stdout || '')).toBe(0);
    expect(r.stderr).toContain('OK');
  }, 30_000);
});
