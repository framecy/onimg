// 把 skills/onimg/scripts/onimg-agent.py 打成字符串常量 src/agent-cli.generated.js。
// 为什么走构建而不是直接把 Python 塞进模板字符串：Python 里的反斜杠
// （正则、转义、\\n）在 JS 模板字面量里会被吃掉，历史上已经踩过一次。
// 生成产物由 /scripts/onimg-agent.py 路由直接吐给用户。
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../skills/onimg/scripts/onimg-agent.py', import.meta.url), 'utf8');
const out = `// 自动生成 —— 勿手改。源码：skills/onimg/scripts/onimg-agent.py；重新生成：npm run build:agent
export const ONIMG_AGENT_PY = ${JSON.stringify(src)};
`;
writeFileSync(new URL('../src/agent-cli.generated.js', import.meta.url), out);
// 报字节数而不是 out.length：中文注释每个字符在 UTF-8 里占 3 字节，
// 用 length 会把 70 KB 的产物说成 63 KB，对不上文件大小会让人以为没写全。
console.log('src/agent-cli.generated.js 已生成，', Buffer.byteLength(out), 'bytes');
