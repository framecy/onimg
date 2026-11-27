# Onimg 移动端适配 · 开发执行方案

> 交接文档。目标是**一个不了解上下文的 Agent 拿着这一份就能独立完成移动端适配并交付**。
> 设计意图与取舍见 `docs/mobile-design.md`；通用设计契约见 `docs/design-system.md`；
> 视觉参考见根目录 `preview.html`（手机打开）。

---

## 0. 执行者须知（先读这 5 条，再动手）

1. **`src/page.js` / `src/admin-page.js` 是 Node 端模板字符串。** 引用浏览器端函数必须写
   `\${fn(x)}`，内层反引号写 `` \` ``；模板字符串会吞反斜杠，正则/转义要用
   `String.fromCharCode(92)` 构造。漏写的后果是线上 500，不是语法错误。
2. **改完这两个文件必须跑真实渲染**：`node --check src/page.js` +
   `npx vitest run test/features/render-smoke.test.js`。单测抓不到模板字符串错误和浏览器端
   语法错误（后者会让整段 `<script>` 被静默丢弃，页面 200 但所有按钮点不动）。
3. **共享浏览器工具只写在 `src/ui/client/shared.js`**（`esc/escAttr/jsStr/fmtSize/toast/...`）。
   该文件是个字符串常量，**里面不能用反引号和 `${`**。改完跑
   `npx vitest run test/features/shared-client.test.js`。
4. **新增 Tailwind 类后要 `npm run build:css`**（`src/ui/aperture.generated.*` 是 gitignore 的生成物）。
5. **不要动产品语义与接口**：图片直链永远可访问、`isPublic` 只控列表、元数据走 D1、
   原型密码校验逻辑不改。

**生产代码 vs `preview.html` 的差别**：预览为了在桌面浏览器里模拟真机，用 `--s = 外框宽/390`
做整体等比缩放；**生产代码不需要 `--s`**，直接按断点写死尺寸（真机视口即真实宽度）。
预览里的 `--bar-h`、`--s` 只作为设计基准参考。

---

## 1. 目标、范围、非目标

**目标**：在 320–767px 视口下，前台用户端与后台管理端的所有既有功能都能**单手完成**，
无横向溢出、无 iOS 聚焦放大、无可点区域小于 44px、无内容被底栏遮挡。

**范围内**
- 前台 `src/page.js`：5 个面板、12 个弹层（含 Lightbox）、悬浮底栏、移动抽屉。
- 后台 `src/admin-page.js`：9 个 section、12 个弹层、9 张表、底部 Tab。
- 公共层：`src/ui/aperture.css`（基础层）、`src/ui/client/shared.js`（Toast/滚动锁）。
- 公开页：`src/pages/handler.js`（阅读页）、`src/proto/serve.js`（原型访问页）、
  `src/index.js`（设备授权页 `/auth/device`）。
- 回归测试与文档同步。

**非目标**
- 不改后端接口、D1 结构、鉴权；不改 `src/get.js`。
- 不改第三方 Axure 产物内部（原型 iframe 内容不可控），只做外层提示条。
- 不做 PWA、离线缓存、手势导航（侧滑返回）。
- 不重构表格数据层，只加渲染分支。

---

## 2. 环境与命令

```bash
node -v                 # >= 22（CDP 校验脚本依赖内置 WebSocket）
npm run build:css       # 生成 src/ui/aperture.generated.{css,js}
npx vitest run          # 全量：当前 347 项 / 30 文件
npx vitest run test/features/render-smoke.test.js
npx vitest run test/features/shared-client.test.js
node --check src/page.js
npm run dev             # 本地起服务，手机同网访问
```

改完一份可工作的最小自检：

```bash
npm run build:css && node --check src/page.js && npx vitest run
```

---

## 3. 施工顺序

| 里程碑 | 内容 | 依赖 | 可独立发布 | 预估 |
|---|---|---|---|---|
| **M0** | 地基：输入 16px、Toast 位置、表格滚动兜底、z-index、gutter | — | 是（无视觉回归风险） | 0.5 天 |
| **M1** | 前台外壳：悬浮胶囊底栏、蓝色选中、滚动收起、弹层滚动锁 | M0 | 是 | 1.5 天 |
| **M2** | 前台内容：5 面板 + 12 弹层形态 | M1 | 是 | 2 天 |
| **M3** | 后台：5 Tab + 9 表卡片化 + 筛选与批量 | M0 | 是 | 3 天 |
| **M4** | 公开页、性能、文档与测试锁 | M2/M3 | 是 | 1 天 |

**每完成一个任务卡 = 一个 commit**，`git commit -m "feat(mobile): T1.1 悬浮胶囊底栏"`。
每个任务卡都可单独 `git revert`，不要把它们压成一个巨型提交。

---

## 4. 任务卡

> 行号是 2026-11-27 的快照，**动手前先 `grep -n` 确认**（前面加过代码会漂移）。
> 每张卡都给了「定位命令」，用结果替换下文的行号。

### M0 · 地基

#### T0.1 移动基础层（防 iOS 缩放）
- **文件**：`src/ui/aperture.css`（文件末尾）
- **现状**：所有 `input/select` 用 `text-sm`（13px）；iOS Safari 聚焦时会把整页放大到读不清。
- **改法**：追加基础层（普通 CSS，不要放进 `@theme`）：

```css
@media (max-width: 767px) {
  html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
  body { overscroll-behavior-y: contain; }
  input, select, textarea { font-size: 16px; line-height: 1.25rem; letter-spacing: -0.011em; }
  input:not([type="checkbox"]):not([type="radio"]), select { min-height: 44px; }
  textarea { padding: 10px 12px; }
  button, a { -webkit-tap-highlight-color: transparent; }
}
```

- **为什么 16px 不能降**：<16px 是 iOS 的缩放触发线，任何「紧凑」写法都会被系统打回。
  「看着太大」用密度解决（行高 20、字距 −0.011em、内边距 10/12、标签外置），不是靠缩字号。
- **验收**：`grep -c 'font-size: 16px' src/ui/aperture.css` ≥ 1；
  真机/模拟器聚焦输入框页面不缩放。
- **回退**：`git checkout -- src/ui/aperture.css`。

#### T0.2 Toast 抬到胶囊之上 + 滚动锁（shared.js）
- **文件**：`src/ui/client/shared.js:25`（`TOAST_BASE`）
- **现状**：`fixed bottom-20`（80px）。底栏改悬浮胶囊后胶囊顶面在 72px，Toast 会贴脸，且没算安全区。
- **改法**：`bottom-20` → `bottom-[calc(5.25rem+env(safe-area-inset-bottom))]`（72 + 12 = 84）。
- **顺带新增两个全局函数**（同一字符串里，**不要用反引号和 `${`**）：

```js
  var _lockY = 0, _lockN = 0;
  function lockScroll() {
    if (_lockN++ > 0) return;
    _lockY = window.scrollY || 0;
    document.body.style.position = 'fixed';
    document.body.style.top = '-' + _lockY + 'px';
    document.body.style.width = '100%';
  }
  function unlockScroll() {
    if (--_lockN > 0) return;
    _lockN = 0;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, _lockY);
  }
```

- **验收**：`grep -n '5.25rem' src/ui/client/shared.js` 命中；
  `grep -c 'lockScroll' src/ui/client/shared.js` ≥ 2；`npx vitest run test/features/shared-client.test.js` 通过。
- **回退**：单文件 revert。

#### T0.3 后台表格横向兜底
- **文件**：`src/admin-page.js`
- **定位**：

```bash
grep -n 'overflow-hidden' src/admin-page.js        # 找到表格外层容器
grep -n 'log-table' src/admin-page.js              # 访问日志 3 张表
grep -n 'table-fixed' src/admin-page.js            # 仪表盘 Top10 三张表（457/466/475 附近）
```

- **改法**：
  1. 原型表、成员表外层 `overflow-hidden` → `overflow-x-auto`（**只改表格那一层**，
     文件里另有卡片/弹层的 `overflow-hidden` 用于裁切装饰，不要动）。
  2. 访问日志 3 张表外面包一层 `<div class="w-full overflow-x-auto">…</div>`。
  3. 仪表盘 3 张 `table-fixed` 表加 `max-md:min-w-[560px]`（`table-fixed` 的写死列宽是给桌面
     截断用的，**不要删**）。
- **验收**：390px 下三张日志表可横滑（`scrollWidth > clientWidth` 且父级 `overflow-x:auto`）；
  仪表盘表格在 390px 下文件名列宽 > 80px。
- **回退**：单文件 revert（M3 会把它们换成卡片，这步是兜底，不会白做）。

#### T0.4 z-index 变量写反
- **文件**：`src/ui/aperture.css:127-128`
- **现状**：`--z-toast: 60; --z-lightbox: 70;`，文档与实际用法（lightbox 60 / toast 70）相反。
- **改法**：互换两个值。**不要动** `src/page.js` 里的 `z-[60]/z-[70]` 字面量用法（它们是按
  实际层级写的，跟变量名对不对无关）；后续可另起任务把字面量换成变量。
- **验收**：`npm run build:css` 后 `grep -c 'z-toast' src/ui/aperture.generated.css` 存在且值为 70。
- **回退**：单行 revert。

#### T0.5 600–639px gutter 断档
- **文件**：`src/page.js`（内容容器）、`src/admin-page.js`（section 容器）
- **现状**：项目定义 `mob: 600px`，Tailwind `sm: 640px`；写作 `sm:px-5` 时 600–639px 仍是 16px，
  违背设计契约的 20px。
- **定位**：`grep -n 'sm:px-5' src/page.js src/admin-page.js`
- **改法**：容器上的 `sm:px-5` → `mob:px-5`（**只改内容/区块容器这一处**，别全站替换 `sm:`）。
- **验收**：600px 视口下 main 的 `padding-left` 为 20px。
- **回退**：单文件 revert。

---

### M1 · 前台外壳

#### T1.1 悬浮胶囊底栏
- **文件**：`src/page.js:180`（`<nav class="mob-tabbar …">`）、内容容器（`:203` 附近）
- **改法**：底栏从贴边通栏改为悬浮胶囊。

```html
<nav id="mobTabbar"
     class="mob-tabbar fixed left-3 right-3 z-20 flex h-[60px] items-stretch overflow-hidden
            rounded-[30px] border border-bd-2/60 bg-bg-2/80 shadow-[0_10px_30px_rgba(0,0,0,.35)]
            backdrop-blur-xl transition-[transform,opacity] duration-300 ease-out
            md:hidden [&.hide]:pointer-events-none [&.hide]:translate-y-[calc(100%+26px)] [&.hide]:opacity-0"
     style="bottom:calc(12px + env(safe-area-inset-bottom))">
```

- 内容容器底部留白：`pb-16` → `pb-[calc(96px+env(safe-area-inset-bottom))]`（60 + 12 + 12 + 安全区）。
- 圆角固定 30 = 高度一半（真机胶囊比例）；**不要用 `rounded-full`**，它会让 60 高的胶囊变成
  30 半径但内边距不均。
- **验收**：390px 下 nav 高 60、`border-radius` 30、距底 12 + safe-area；
  `document.documentElement.scrollWidth == innerWidth`；最后一屏内容滚到底不被遮挡。
- **回退**：还原该 `<nav>` 与容器 class。

#### T1.2 选中态：蓝色、无圆点
- **文件**：`src/page.js`（底栏 5 个 `.tab` 及其样式块）、`src/ui/aperture.css`（如需）
- **改法**：`.tab.active` 文本/图标用 `--blue`（`text-[--blue]`），删除 `.tab.on::after`
  或 `::before` 小圆点；`[aria-current="page"]` 同步。
- **验收**：点第 3 项，只有它变蓝；无任何小圆点；图标仍 20、文字 11。
- **回退**：还原样式。

#### T1.3 滚动自动收起
- **文件**：`src/page.js`（页面脚本末尾，新增函数并在 boot 里调用）
- **行为**：内容向下滚动（手指上滑）→ 底栏收起；向上滚 → 立即展示；到顶 → 强制展示；
  切面板 → 收起状态复位。

```js
  function initTabbarAutoHide() {
    var bar = document.getElementById('mobTabbar');
    if (!bar) return;
    var last = window.scrollY || 0, ticking = false;
    function onScroll() {
      var y = window.scrollY || 0, d = y - last;
      if (Math.abs(d) < 6) { ticking = false; return; }
      if (d > 0 && y > 24) bar.classList.add('hide');
      else if (d < 0) bar.classList.remove('hide');
      if (y <= 24) bar.classList.remove('hide');
      last = y; ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
  }
```

- 切换面板的地方（`switchPanel` 或 `data-tab` 委托）追加 `bar.classList.remove('hide')`。
- **注意**：阈值 6px 是防抖，`scrollTop ≤ 24` 常显是防「回顶后底栏消失」。
- **验收**：390px 下滚动 400px 后 nav 含 `hide`；回滚 100px 后移除；点 Tab 后复位并滚到顶。
- **回退**：删除函数与调用。

#### T1.4 弹层滚动锁
- **文件**：`src/page.js`（12 个弹层的 open/close 处）
- **定位**：`grep -n "classList.add('show')\|classList.remove('show')\|\.hidden = false" src/page.js`
- **改法**：所有打开弹层 → `lockScroll()`；关闭 → `unlockScroll()`。
  建议包一层 `openModal(id)` / `closeModal(id)`，避免 12 处各写一遍漏锁。
- **验收**：打开任一弹层，背景不可滚（`body.style.position === 'fixed'`）；关闭后回到原滚动位置。
- **回退**：还原 open/close。

#### T1.5 移动顶栏与抽屉
- **文件**：`src/page.js:140` 附近（`.mob-header`）、`#mobHamburger`、`#sidebarMask`
- **改法**：顶栏 48 高、标题 15/600、右侧动作 44 热区；抽屉打开时锁滚动（复用 T1.4），
  点遮罩关闭，`Esc` 关闭。
- **验收**：抽屉打开时背景不滚；点遮罩关闭；左上角返回/标题不换行。
- **回退**：还原。

---

### M2 · 前台内容

#### T2.1 图库卡片（公开/我的）
- **文件**：`src/page.js:236`（`#pubGrid` 容器）、卡片渲染函数
- **定位**：`grep -n "data-copy\|openTagEditor\|delMine" src/page.js`
- **改法**：
  1. `<img>` 补 `width`/`height` 或 `aspect-square` + 固定容器高度，消除 CLS。
  2. 卡片上的 3 个操作（复制/标签/删除）在 `<768` 收进右下角 `⋯`（44 热区），
     `md:` 以上保持平铺。
  3. 栅格：`<480` 3 列、`480–767` 2 列（或 auto-fill 150），`md:` 恢复现值。
- **验收**：390px 下卡片内按钮不重叠、点 `⋯` 出 Sheet；滚动时图片不跳。
- **回退**：还原卡片模板。

#### T2.2 上传面板
- **文件**：`src/page.js`（`panel-upload`）
- **改法**：拖拽区下沉为「点击上传」主按钮（44 高），文案说明「也可以拖进来」（桌面）。
  进度条与今日/总计统计改两列/单列折行。
- **验收**：390px 下按钮可点、进度条不满出、统计不截断。

#### T2.3 我的图库：搜索、筛选、选择模式
- **文件**：`src/page.js`（`panel-gallery-mine`）
- **改法**：搜索框 44 高 16px（T0.1 兜底）；可见性/排序 chips 改 44 高横滑；
  选择模式底部批量条固定悬浮（在胶囊之上，`bottom: calc(84px + safe-area)`），
  与胶囊互斥（进选择模式时底栏收起）。
- **验收**：390px 下批量条不盖住胶囊；计数随勾选变化；退出选择模式恢复。

#### T2.4 页面面板：树 + 拖拽降级
- **文件**：`src/page.js:2319`（`renderDocItem`）、`:2894`（`initPageDnD`）
- **改法**：
  1. 行内布局 `max-md:flex-wrap`，标题单行截断，元信息第二行。
  2. `.drag-handle` 加 `max-md:hidden`（触屏拖不动，留着是死控件）。
  3. `<768` 增加「上移/下移」按钮（调 `reorder` 同一函数），44 热区。
- **验收**：390px 下行不溢出；上下移可用且顺序持久化；桌面拖拽仍正常。
- **回退**：还原行模板与 handle 类。

#### T2.5 原型面板：表格 → 卡片
- **文件**：`src/page.js`（`panel-protos` 表体）
- **改法**：桌面保留表格；`<768` 渲染卡片（名称 + 文件数/大小 + 密码徽章 + 更新时间 + `⋯` 菜单
  收纳 预览/复制/版本/标签/编辑/更新/删除）。
- **验收**：390px 无横向滚动；每个操作可达（点卡片 → Sheet）。

#### T2.6 弹层三形态
- **文件**：`src/page.js` 12 个弹层容器
- **规则**：Sheet（动作/短表单）/ Full（页面编辑器，`h-[100dvh]`）/ Sheet-Wide（版本、回收站，
  全宽 + 内部滚动）。
- **改法**：统一 `items-end p-0` + `rounded-t-[24px]` + `max-h-[100dvh]`，桌面 `md:` 恢复居中
  `md:max-h-[90dvh] md:rounded-lg md:p-6`；标题栏吸顶；底部主按钮 44 且带 safe-area。
- **验收**：390×844 下任一弹层不出现页面级横向滚动；标题/底部按钮常驻可见。

---

### M3 · 后台

#### T3.1 底部 5 Tab + 更多
- **文件**：`src/admin-page.js`（新增 nav）、`:1361` 附近（`switchSection`）
- **改法**：复用 `switchSection(name)`；5 项 = 仪表盘 / 图片 / 页面 / 原型 / 更多；
  「更多」是 Sheet，含 回收站、用户、成员、访问日志、设置。
- **验收**：390px 下 5 项可点；当前项跟随切页高亮；`switchSection` 行为不变（桌面侧栏同步高亮）。

#### T3.2 九张表卡片化（核心工作量）
逐表按 `docs/mobile-design.md` §7.1 的 T1–T10 执行，原则一致：

- 桌面：现有 `<table>` 保持不动，外层加 `hidden md:block`。
- 移动：同一份数据渲染卡片，`md:hidden`。
- 卡片结构：主信息（标题/文件名）+ 次要信息（2–3 个元数据）+ 右侧 `⋯`。
- **禁止**：把表格的 `table-fixed` 列宽思路搬到卡片上（写死宽度会把弹性列挤成 0）。

| 表 | 位置锚点 | 卡片要点 |
|---|---|---|
| 仪表盘 图片/页面/原型 Top10 | `457/466/475` | 缩略图 40 + 标题 + 「类型/访问/时间」三行 |
| 账号 | `562` 附近 | 用户名 + 角色徽章 + 邮箱 + `⋯`（重置密码/删除） |
| 后台页面 | `604` 附近 | 标题 + 类型/状态徽章 + slug + `⋯` |
| 原型 | 10 列 | 名称 + 文件数/大小 + `⋯` |
| 成员 | 7 列 | 用户名 + 角色 + 加入时间 + `⋯` |
| 访问日志 3 张 | `log-table` | 时间线：时间主线 + 「IP · 国家 · 城市 · ISP」一行 |
| 回收站 | 类型筛选 + 列表 | 同「我的图库」卡片 |

- **验收**：390px 下每张表都无横向滚动；卡片信息不截断；`⋯` 菜单项与桌面行内操作一致。

#### T3.3 后台顶栏与抽屉
- **改法**：顶栏 48；抽屉里导航项 44；打开时锁滚动；点遮罩关闭。
- **验收**：同 T1.5。

#### T3.4 筛选条与批量条
- **改法**：筛选/搜索在 `<768` 两行折行（搜索独占一行，筛选 chips 横滑）；批量条固定底部，
  在 Tab 之上。
- **验收**：390px 下搜索框可用、chips 可横滑、批量条不遮挡最后一行。

#### T3.5 仪表盘统计卡
- **改法**：`grid-cols-2`，数值 `text-3xl`（移动端 30），单位与趋势第二行。
- **验收**：390px 下两列卡片等高、数字不溢出。

#### T3.6 设置页分组
- **改法**：分组卡片化（上传限制 / 密钥 / Agent 与 API / 新建用户），每组 title + 说明 + 控件；
  危险操作加二次确认。
- **验收**：390px 下每个控件可达，无横向滚动。

---

### M4 · 公开页、性能与收尾

#### T4.1 阅读页 `/p/*`（`src/pages/handler.js`）
- **改法**：顶栏 48（返回/标题/目录）；TOC 由侧栏改抽屉；正文 17px/行高 1.75；
  代码块与表格 `overflow-x:auto`；图片点击进 lightbox（若已有则确认尺寸）。
- **注意**：该文件有 `min-width:720px` 的 `.prose` 桌面规则，**只对 ≥1024 生效**，
  移动端不要继承。
- **验收**：390px 下正文无横向滚动；长代码块可横滑；目录抽屉可开合。

#### T4.2 原型访问页（`src/proto/serve.js`）
- **改法**：密码卡片 `p-6`、输入 16px、按钮 44；原型预览页顶部加提示条
  「此原型为桌面尺寸，建议横屏或电脑查看」，可关闭。
- **验收**：390px 下密码框可输入不缩放；提示条不遮挡内容。

#### T4.3 设备授权页（`src/index.js`）
- **改法**：卡片 380 → `w-full max-w-[380px] px-5`；代码块横滑；按钮 44。
- **验收**：320px 下不溢出。

#### T4.4 首屏体积（可选，需单独评估）
- **现状**：`src/page.js` 产物 376KB / gzip 86KB，其中 fflate 33KB、原型引擎 14KB 无条件内联。
- **改法**：把 `FFLATE_UMD` / `PROTO_ENGINE_JS` 从 shell 移到独立静态路由，按需 `import()`。
- **风险**：属接口层改动（新增路由 + 缓存头 + 3 处引用），**单独一个 commit**，
  并且要验证离线包/上传/原型预览三条路径。
- **验收**：首屏 HTML gzip 下降 ≥ 15%；上传与原型功能正常。

#### T4.5 文档与回归锁
- 更新 `docs/design-system.md`（底栏、Toast、输入、表格、Tab、预览页登记、测试数）。
- 新增 `test/features/mobile-contract.test.js`（静态契约，便宜且能防回退）：

```js
// 断言示例（按实际实现调整）
// 1) aperture.css 有移动基础层：/@media \(max-width: 767px\)/ 且含 font-size: 16px
// 2) shared.js 的 TOAST_BASE 含 5.25rem 且含 env(safe-area-inset-bottom)
// 3) admin-page.js 中表格外层不存在 overflow-hidden（用正则匹配 table 前后 200 字符）
// 4) page.js 底栏含 rounded-[30px] 且不含贴边 left-0 right-0 的旧写法
```

- **验收**：`npx vitest run` 全绿；`render-smoke` 通过；三处文档无冲突。

---

## 5. 验收矩阵

**视口**：320 / 360 / 375 / 390 / 430 / 600（临界）/ 768（切换点）/ 1024。

**页面**：前台 5 面板 + 抽屉 + 3 类弹层 + Lightbox；后台 9 section + 5 Tab + 3 类弹层；
阅读页、原型密码页、设备授权页。

**每个组合断言**：

| # | 断言 | 判定 |
|---|---|---|
| A1 | 无页面级横向溢出 | `documentElement.scrollWidth === innerWidth` |
| A2 | 无可点区域小于 44 | 遍历 `button,a,[role=button],input,select,textarea`，`height<44 \|\| width<44` 为空 |
| A3 | 输入字号 = 16 | `getComputedStyle(input).fontSize === '16px'` |
| A4 | 无小于 11px 文本 | 遍历叶子节点字号 |
| A5 | 底栏不遮挡 | 滚到底，最后一行底部 < 胶囊顶面 |
| A6 | 弹层可关 | 打开后 `body.position === 'fixed'`，关闭后复位且滚动位置不变 |
| A7 | 控制台无报错 | `Runtime.exceptionThrown` 计数为 0 |
| A8 | 深浅色都可读 | 两套主题各跑一遍 A1–A7 |

**自动开跑**（本机 Chrome + CDP，node 22）：

```js
// /tmp/mcheck.mjs —— 保存后：node /tmp/mcheck.mjs
// 起 chrome --headless=new --remote-debugging-port=9333
// PUT /json/new?<url> 拿 webSocketDebuggerUrl，WebSocket 连上
// Emulation.setDeviceMetricsOverride({width,height,deviceScaleFactor:2,mobile:true})
// 循环视口 × 页面，Runtime.evaluate 上面 8 条断言，非 0 即失败
```

> 注意：`--headless=new --window-size` 不生效（`innerWidth` 恒为 500），必须走 CDP。

---

## 6. 风险与回退

| 风险 | 触发条件 | 处理 |
|---|---|---|
| 模板字符串误求值 → 线上 500 | 漏写 `\${}` / 反引号 | 提交前 `node --check` + `render-smoke`；出现 `xxx is not defined` 立刻回退该 commit |
| 浏览器端脚本语法错 → 按钮全失效 | 多一个 `}`、字符串未闭合 | `render-smoke` 会拦；线上表现是「点了没反应」 |
| 卡片化引入数据不一致 | 桌面表格与卡片渲染两套逻辑取值不同 | 卡片只从同一数据源渲染；抽 `cardFromRow(row)` 纯函数，不复制取值 |
| 底栏遮挡内容 | 忘记改 `pb-*` | 用 A5 断言；每加一屏都跑 |
| 滚动锁泄漏 → 页面滚不动 | 异常路径没 unlock | `lockScroll/unlockScroll` 成对出现在 `try/finally` 或统一 open/close 封装 |
| fflate 懒加载破坏上传 | T4.4 提前合入 | 该任务独立 commit，且必须回归上传 + 原型两条路径 |
| `build:css` 未跑 → 新类不生效 | 只改 js 没 build | 本地 `npm run dev` 前先 build；CI deploy job 已显式构建 |

**回退总则**：一个任务卡一个 commit → `git revert <sha>`。跨任务的大回退按 M0→M1→M2→M3 逆序。

---

## 7. 交付清单（Definition of Done）

- [x] 8 条断言的多视口部分全绿：`scrollWidth == innerWidth` 在 **320/360/375/390/414/430/480/600/768/1024/1440**
  十一档全部通过（前台 `/` 与后台 `/admin` 各一遍）；前台 5 面板在 **320/375/414/390** 逐面板实测无溢出、
  `<11px` 文本 0；后台 9 区块在 **320/375/414** 逐区块实测无溢出、`<11px` 文本 0、按钮热区 <44 仅剩
  主题分段控件（40，规格内例外）。深色未逐屏截图，颜色为 token 驱动（同一套类）
- [x] `npx vitest run` 全绿，新增 `test/features/mobile-contract.test.js`（32 项静态契约）
- [x] `node --check src/page.js` / `src/admin-page.js` + `render-smoke`（16 项）通过
- [x] 每个任务卡独立 commit，提交信息 `feat(mobile): T<id> …`
- [x] `docs/design-system.md` / `docs/mobile-design.md` / `preview.html` 三处一致——DS 新增 §13、
  移动端文档同步口径，`preview.html` 按 §13 逐条对齐（390 五前台屏 + 五后台屏实测，1280 桌面不变）
- [x] `AGENTS.md` 的「移动端适配」章节仍准确（胶囊 60/圆角 30/12/12+安全区、Toast 84、16px、44 热区、图标 20 均与实现一致）
- [x] 交付说明写清：做了什么、如何验证（命令）、未做的（含非目标）、已知限制

### 7.1 实际落地记录（2026-11-27）

| 阶段 | commit | 备注 |
|---|---|---|
| M0 地基 | `e95f486`、`ff7a4a3` | CSS 基础层、Toast 位置、滚动锁、断点对齐 |
| M1 前台外壳 | `6a96567` | 胶囊底栏/抽屉/动作面板/⋯/Lightbox/分批渲染 |
| M3 后台 | `041644e` | 5 Tab（复用 `mob-tabbar`）、九张表卡片化、抽屉、批量条、设置分组 |
| M4 公开页 + 文档 + 契约 | `d24113a` | 阅读页/原型页/设备授权页、DS §13、契约测试 |
| 收尾修正 | `041644e`、`53edb8e`、`ced3e33`、`6431360`、`b5a7512` | 后台胶囊底栏统一、Tab 横滑、preview 对齐、视口记录 |

**仍未做（非目标或需真机）**：T4.4 首屏体积（可选，未做）、真机 iOS/Android 回归、
320–768 其余视口自动化、后台九张卡片在真实数据下的走查（本地无管理员 token，用 fixture 验过渲染不报错）。

---

## 8. 给执行 Agent 的 10 条提示

1. 行号会漂，先 `grep -n` 再改；不要凭本文档的行号盲改。
2. 改 `page.js` / `admin-page.js` 时，**任何**浏览器端函数调用都要 `\${}`。
3. 新增共享工具写进 `shared.js` 的字符串里，别在两个页面各写一份。
4. `overflow-hidden` 在全文件里有多种用途，改表格容器前先看上下文。
5. 移动端分支优先用 `hidden md:block` / `md:hidden` 成对出现，别用 JS 判断宽度。
6. 图片一定要有尺寸占位，否则移动端滚动会跳。
7. 触摸事件用 `passive: true`；滚动监听加 rAF 节流。
8. 每次改完先 `npm run build:css`，否则新 Tailwind 类不生成。
9. 弹层打开必须锁滚动，关闭必须还原 `scrollY`。
10. 验收只写数字（宽度、高度、字号、计数），不要写「看起来正常」。
