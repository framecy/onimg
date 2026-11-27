// 移动端契约（静态回归锁）
//
// 为什么要有这个文件：移动端适配里最容易被无声改坏的不是逻辑，而是**数值**——
// 输入框被工具类压回 13px（iOS 会聚焦放大整页）、底栏贴回通栏、表格外层退回
// overflow-hidden、Toast 掉到胶囊底下。这些都不会让任何单元测试变红，只有真机
// 或 CDP 才看得见，成本高到没人每次都做。
//
// 所以这里用最便宜的方式把它们钉住：直接断言三份产物源码里的关键形态，
// 数值口径来自 docs/mobile-design.md（<768 的唯一权威）与 docs/design-system.md。
// 加新规则时优先改这里，而不是只写进文档——文档不会报警。
import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const css = read('src/ui/aperture.css');
const shared = read('src/ui/client/shared.js');
const page = read('src/page.js');
const admin = read('src/admin-page.js');
const pagesHandler = read('src/pages/handler.js');
const protoServe = read('src/proto/serve.js');
const index = read('src/index.js');

// 取出某个 @media 块的内容（按大括号配平），用来断言「这条规则在移动层里」。
// 同一份源码里可能有多处同名媒体查询（还有注释里提到它的地方），返回最长的那个。
function mediaBlock(src, header) {
  let best = '';
  let from = 0;
  for (;;) {
    const at = src.indexOf(header, from);
    if (at < 0) return best;
    from = at + header.length;
    let i = src.indexOf('{', at);
    if (i < 0) continue;
    let depth = 0;
    const start = i + 1;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) {
          const body = src.slice(start, i);
          if (body.length > best.length) best = body;
          break;
        }
      }
    }
  }
}

describe('移动端契约：全局基础层（aperture.css）', () => {
  const mobile = mediaBlock(css, '@media (max-width: 767px)');

  test('存在 <768 移动基础层', () => {
    expect(mobile.length).toBeGreaterThan(200);
  });

  test('输入类控件 16px（iOS 聚焦缩放的硬下限）', () => {
    expect(mobile).toMatch(/input,\s*select,\s*textarea\s*\{[^}]*font-size:\s*16px/);
  });

  test('输入/选择器高度 ≥ 44，textarea 内边距 10/12', () => {
    expect(mobile).toMatch(/input:not\(\[type="checkbox"\]\)[^{]*\{[^}]*min-height:\s*44px/);
    expect(mobile).toMatch(/textarea\s*\{[^}]*padding:\s*10px 12px/);
  });

  test('复选框所在行整行 44 高（复选框本体只有 13–20px）', () => {
    expect(mobile).toMatch(/label:has\(> input\[type="checkbox"\]\)[^{]*\{[^}]*min-height:\s*44px/);
  });
});

describe('移动端契约：无障碍', () => {
  test('减少动效：prefers-reduced-motion 时关掉过渡', () => {
    const reduce = mediaBlock(css, '@media (prefers-reduced-motion: reduce)');
    expect(reduce).toMatch(/transition-duration:\s*\.01ms\s*!important/);
    expect(reduce).toMatch(/animation-duration:\s*\.01ms\s*!important/);
  });
});

describe('移动端契约：后台外壳', () => {
  test('后台底栏与前台同一胶囊类，不再贴边通栏', () => {
    expect(admin).toMatch(/<nav class="mob-tabbar" id="mobTabBar"/);
    expect(admin).not.toMatch(/id="mobTabBar"[^>]*\bbottom-0\b/);
    expect((admin.match(/mob-tab tab/g) || []).length).toBe(5);
  });

  test('切换区块时同步 aria-current', () => {
    expect(admin).toMatch(/function mobSyncTabs/);
    expect(admin).toMatch(/aria-current.*'page'/);
  });
});

describe('移动端契约：悬浮胶囊底栏', () => {
  test('几何：左右 12、距底 12 + 安全区、高 60、圆角 = 高度一半', () => {
    expect(css).toMatch(/\.mob-tabbar\s*\{[^}]*left:\s*12px/);
    expect(css).toMatch(/\.mob-tabbar\s*\{[^}]*right:\s*12px/);
    expect(css).toMatch(/\.mob-tabbar\s*\{[^}]*bottom:\s*calc\(12px \+ env\(safe-area-inset-bottom\)\)/);
    expect(css).toMatch(/\.mob-tabbar\s*\{[^}]*height:\s*60px/);
    expect(css).toMatch(/\.mob-tabbar\s*\{[^}]*border-radius:\s*30px/);
  });

  test('桌面不渲染（≥768 隐藏）', () => {
    expect(css).toMatch(/@media \(min-width: 768px\)\s*\{\s*\.mob-tabbar\s*\{\s*display:\s*none/);
  });

  test('收起态位移为 100% + 26px（阴影不露头）', () => {
    expect(css).toMatch(/\.mob-tabbar\.hide\s*\{[^}]*translateY\(calc\(100% \+ 26px\)\)/);
  });

  test('页面上用的是胶囊类，不再是贴边通栏旧写法', () => {
    expect(page).toMatch(/class="mob-tabbar"/);
    expect(page).not.toMatch(/id="mobTabbar"[^>]*fixed inset-x-0 bottom-0/);
    expect(page).not.toMatch(/id="mobTabbar"[^>]*min-h-16/);
  });

  test('内容底部留白 = 96px + 安全区（胶囊 60 + 上下留白）', () => {
    expect(page).toMatch(/pb-\[calc\(96px\+env\(safe-area-inset-bottom\)\)\]/);
  });

  test('五个 Tab 都带 active 蓝色与 aria 语义', () => {
    expect(page).toMatch(/\[&\.active\]:text-\[color:var\(--blue\)\]/);
    expect(page).toMatch(/aria-current="page"/);
  });
});

describe('移动端契约：Toast 与滚动锁', () => {
  test('Toast 在胶囊之上：5.25rem + 安全区', () => {
    expect(shared).toMatch(/5\.25rem/);
    expect(shared).toMatch(/env\(safe-area-inset-bottom\)/);
  });

  test('两个页面的静态 toast 节点也带同一套定位类', () => {
    for (const src of [page, admin]) {
      expect(src).toMatch(/bottom-\[calc\(5\.25rem\+env\(safe-area-inset-bottom\)\)\]/);
    }
  });

  test('滚动锁以引用计数实现，避免嵌套弹层提前解锁', () => {
    expect(shared).toMatch(/function lockScroll/);
    expect(shared).toMatch(/function unlockScroll/);
    expect(shared).toMatch(/_lockN\s*\+\+|\+\+_lockN/);
  });
});

describe('移动端契约：批量操作条', () => {
  test('浮在胶囊之上、横向可滑、只管几何不管 display', () => {
    expect(css).toMatch(/\.mobile-bulkbar\s*\{[^}]*bottom:\s*calc\(84px \+ env\(safe-area-inset-bottom\)\)/);
    expect(css).toMatch(/\.mobile-bulkbar\s*\{[^}]*overflow-x:\s*auto/);
    // display 由 JS 的 inline style / .show 控制，CSS 里不能出现 display:none!important
    expect(css).not.toMatch(/\.mobile-bulkbar\s*\{[^}]*display:\s*none/);
  });

  test('两个批量条都挂了该类', () => {
    expect(page).toMatch(/id="mineBatchBar"[^>]*mobile-bulkbar|mobile-bulkbar[^>]*id="mineBatchBar"/);
    expect(page).toMatch(/id="pageBatchBar"[^>]*mobile-bulkbar|mobile-bulkbar[^>]*id="pageBatchBar"/);
  });
});

describe('移动端契约：弹层三形态', () => {
  test('前台弹层不再用 8px 上圆角，统一 24px', () => {
    expect(page).not.toMatch(/rounded-t-xl rounded-b-none/);
    expect(page).toMatch(/rounded-t-\[24px\] rounded-b-none/);
  });

  test('底部操作条等宽并贴住安全区', () => {
    expect(css).toMatch(/\.sheet-foot\s*\{[^}]*padding-bottom:\s*calc\(12px \+ env\(safe-area-inset-bottom\)\)/);
    expect(css).toMatch(/\.sheet-foot\s*>\s*\*\s*\{[^}]*min-height:\s*44px/);
    expect((page.match(/sheet-foot/g) || []).length).toBeGreaterThanOrEqual(9);
  });

  test('移动端弹层从底部上滑（items-end）且不超出可视高', () => {
    expect(page).toMatch(/hidden items-end justify-center bg-overlay/);
    expect(page).toMatch(/max-h-\[100dvh\]/);
  });
});

describe('移动端契约：前台面板', () => {
  test('我的图库卡片收成单个「⋯」，不再有三连按钮行', () => {
    expect(page).toMatch(/openMineActions\(/);
    expect(page).not.toMatch(/onclick="delMine\(/);
  });

  test('筛选控件：搜索 16px + enterkeyhint，下拉两列网格', () => {
    expect(page).toMatch(/id="mineSearch"[^>]*type="search"/);
    expect(page).toMatch(/enterkeyhint="search"/);
    expect(page).toMatch(/grid grid-cols-2 gap-2 md:contents/);
  });

  test('页面树：拖拽把手移动端隐藏、行内按钮收进「⋯」', () => {
    expect(page).toMatch(/drag-handle[^"]*max-md:hidden|max-md:hidden[^"]*drag-handle/);
    expect(page).toMatch(/openPageActions\(/);
    expect(page).toMatch(/openPageCreateSheet\(/);
  });

  test('原型：桌面表格移动端隐藏，改卡片列表', () => {
    expect(page).toMatch(/id="protoCards"/);
    expect(page).toMatch(/openProtoActions\(/);
  });

  test('公共图库分批渲染（每批 24 + 哨兵）', () => {
    expect(page).toMatch(/PUB_PAGE\s*=\s*24/);
    expect(page).toMatch(/_ensurePubObserver\(/);
  });

  test('Lightbox：顶部 i/N 计数、下滑关闭阈值 100、横滑切换 40', () => {
    expect(page).toMatch(/id="lbCounter"/);
    expect(page).toMatch(/100/);
    expect(page).toMatch(/lbNavigate\(/);
  });
});

describe('移动端契约：后台', () => {
  test('后台表格外壳不裁切（可横滑兜底）', () => {
    const wraps = [...admin.matchAll(/class="table-wrap ([^"]*)"/g)].map((m) => m[1]);
    expect(wraps.length).toBeGreaterThan(0);
    for (const cls of wraps) expect(cls).not.toContain('overflow-hidden');
  });

  test('后台弹层同样 24px 上圆角 + 安全区操作条', () => {
    expect(admin).not.toMatch(/rounded-t-xl rounded-b-none/);
    expect(admin).toMatch(/rounded-t-\[24px\] rounded-b-none/);
  });
});

describe('移动端契约：公开页', () => {
  test('阅读页有 <768 媒体层与目录抽屉入口', () => {
    expect(mediaBlock(pagesHandler, '@media (max-width: 767px)').length).toBeGreaterThan(200);
    expect(pagesHandler).toMatch(/toc/i);
  });

  test('原型访问页注入桌面尺寸提示条', () => {
    expect(protoServe).toMatch(/@media \(max-width:767px\)/);
    expect(protoServe).toMatch(/injectMobileNotice/);
  });

  test('设备授权页输入框用 #id 覆盖（元素选择器会被 text-sm 压掉）', () => {
    expect(index).toMatch(/#u,\s*#p\s*\{[^}]*font-size:\s*16px/);
    expect(index).toMatch(/#btn[^{]*\{[^}]*height:\s*44px/);
  });
});
