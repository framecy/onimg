// onimg-agent 的行为回归：CLI 契约、非 UTF-8 locale 下的中文、原型路径穿越。
// 与 src/agent-cli.generated.js 无关，直接跑 skills/onimg/scripts/onimg-agent.py 源文件。
// 用例本体在 test/agent-cli-behavior.test.py（Python 侧要 import 模块拿到真实函数），
// 这里只负责用真解释器跑起来并把失败信息带出去。
import { describe, test, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const pyTest = path.join(root, 'test', 'agent-cli-behavior.test.py');

describe('onimg-agent 行为回归', () => {
  test('CLI 退出码 / 非 UTF-8 locale 下的中文 / 原型路径穿越', () => {
    const r = spawnSync('python3', [pyTest], { cwd: root, encoding: 'utf8' });
    expect(r.error).toBeUndefined();
    const detail = `${r.stdout || ''}\n${r.stderr || ''}`;
    expect(r.status, detail).toBe(0);
    expect(detail).toContain('OK');
  }, 60_000);
});
