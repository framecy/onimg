# Changelog

所有重要变更均记录于此，格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)。

---

## [未发布] — 删除提示更正

### Fixed
- `onimg-agent rm` 与 MCP `onimg_delete` 原先称删除项都可在回收站恢复。实际只有图片和原型进回收站，页面、项目、分组是永久删除。现在预演和结果都用 `permanent` 标出（1.5.1），Skill 说明同步更正

## [未发布] — Agent 接入

### Security
- **原型里的隐藏文件不再公开**：此前目录里的 `.env`、`.git` 等会一起上传，且不登录即可访问。现在网页、分片接口、整包接口、`onimg-agent` 四处上传都丢弃任一级以 `.` 开头的文件；**已经传上去的**也不再提供访问、不列进文件清单（存储里的对象保留，重新上传该原型即清掉）
- 图片直链路由不再能读出 `manifests/` 下的原型文件清单

### Added
- **API Key**：网页端账号菜单里创建 / 吊销，只读或读写，长期有效。库里只存哈希，明文只显示一次。管理接口 `/api/keys` 只接受网页登录态，创建需再输密码；Key 不带管理员权限。新增 `GET /auth/whoami`
- **`onimg-agent auth key`**：保存 API Key（交互输入或 stdin），绑定服务器地址
- **`onimg-agent mcp`**：本地 stdio MCP 服务器，上传只传本机路径
- `npx skills add framecy/onimg` 一次装好 Skill 与脚本

### Changed
- **脚本源码移到 `skills/onimg/scripts/onimg-agent.py`**（1.5.0）。服务器下发地址 `/scripts/onimg-agent.py` 不变；旧的 GitHub raw 地址 `.../main/scripts/onimg-agent.py` 失效
- `onimg-agent update` 不再用服务器上的旧版本覆盖本地新版本

## [未发布] — 2026-10-19

### Added
- **图片与公开原型走边缘缓存**：此前 Worker 生成的响应不进边缘缓存（响应里连 `cf-cache-status` 都没有），每个访客、每次刷新都是一次 Worker + R2 读取。现在图片与公开原型资源经 `caches.default` 入缓存，响应带 `X-Cache: HIT/MISS`
  - 只缓存 **GET 且不带 Authorization** 的请求；带凭据一律绕过（属主通道不受影响）
  - 私有 / 带密码原型一次都不缓存，访问控制仍实时判定
  - 原型的缓存键带 `meta.updatedAt`：改标题、切私有、换密码、重新上传都会让旧缓存自动失效
  - 缓存副本 1 天过期（Cache API 的 delete 只作用于当前 colo）；访问统计在命中时照记，计数口径不变
- **Agent / Skill 接入（`onimg-agent` 非交互 CLI + `/api/index` 索引接口）**：让 Agent 在「已登录并授权」的前提下读取、检索、上传、编辑、删除本账号内容。三层设计：Skill 文本负责「何时调哪条命令」，CLI 负责把分片/增量/并发/续期等易错逻辑写死，服务端只补缺口
  - 新增 `GET /api/index`：一次返回本账号的项目/分组/页面/图片/原型（含版本列表），图片带原名与体积。刻意不返回页面正文、任何密码字段与访问统计（统计仅管理员可见）
  - 私有 / 带密码原型此前对**所有人** 403（连属主自己都用 token 拿不到文件），现在带合法 token 且 `username === owner` 时放行；只认 Bearer token，不认 Cookie 或查询参数
  - 新增账号权限 `permissions.apiAccess`（`off` / `read` / `write`，缺省 `write` 向后兼容），后台「用户管理 → 编辑」里可改，列表页显示「API 只读 / API 关闭」徽标；`off` 时该账号的索引接口与私有原型 owner 通道一并关闭
  - 设备授权新增 `scope=read|write`：授权页会显示「本次申请权限：只读 / 读写」，只读 token 在请求入口统一拒绝一切写方法（`code: read_only_scope`）。申请额度不得超过账号的 `apiAccess` 上限；网页登录不申请 scope，行为不变
  - `scripts/onimg-agent.py`：`auth / ls / tree / get / pull / push / edit / rm / versions`，全部支持 `--json`，退出码 0/1/2/3/4 区分成功、失败、参数错、授权问题、部分成功；`rm` 默认 dry-run，`--yes` 才执行。`pull` 产出 `index.json` + `tree.json` + `images/` + `pages/` + `protos/<id>/`
  - 经 `npm run build:agent` 打包成 `src/agent-cli.generated.js`（与 `build:rp` 同一模式，避免手写模板字符串转义），由 `GET /scripts/onimg-agent.py` 下发
  - 技能说明见仓库 `skills/onimg/SKILL.md`
- **上传页直接支持 Axure `.rp`**：不再要求先用 Axure「发布 HTML」再打包 ZIP。选中 `.rp` 后由浏览器内的 Web Worker 解析（Axure RP 9/10/11 的 `AC EF` 容器：LZ4 manifest + gzip 对象包），生成静态 HTML 后走原有原型上传流程，线上仍是 `/proto/<id>/index.html`
  - 解析引擎源码 `src/rp/engine-src.js`，`npm run build:rp` 打包成 `src/rp-engine.js` 字符串常量注入页面（与 `PROTO_ENGINE_JS` 同一模式）
  - 支持：页面/文件夹结构、控件坐标与层级、文字（字体/字号/字重/颜色/对齐/runs）、填充、描边、圆角、内嵌图片、表格与单元格、动态面板默认状态、图层容器
  - 不支持：交互（用例/变量/表达式/面板切换）——只做静态浏览；`thumbnail` 与 `.version` part 跳过
  - `.rp` 同样支持「上传新版本」弹窗；解析在 Worker 中执行，20 MB / 22 页约 1 秒，不阻塞 UI
- **后台回收站（按用户分级）**：新增「回收站」分区，复用用户端同一套 `/api/trash` 接口（后端已认 admin token 并按角色决定范围），管理员能看到所有用户的删除项，支持按用户下拉筛选 + 列表按用户分组、按类型（图片 / 原型）筛选、按文件名/标题/用户搜索，单项恢复与彻底删除。列表带图片原名（`/api/trash` 现在会补 `name`），不再只显示随机 key
- **后台图库搜索与排序**：`/list` 管理端分支支持 `q` / `owner` / `tag` / `visibility` / `sort` / `order` / `offset`，搜索覆盖 key、原始文件名、标签、归属用户；排序（上传时间 / 大小 / 名称 / 访问量）是**全局**的而不是只排当前页。新增 `src/admin/image-index.js` 一次性读入 imgmeta 索引（D1 一条 SQL，KV 回滚路径降级为只有 metadata）
- **审计日志后台界面**：新增「审计日志」标签页，支持按时间范围（今天 / 7 / 30 / 31 天）、操作类型、操作者筛选，展示时间 / 操作 / 操作者 / 对象 / 状态 / 来源 IP。此前只有后端接口，后台没有入口
- **趋势图改用真实数据**：新增按天计数 `daily:{metric}:{YYYY-MM-DD}`（图片访问 / 页面访问 / 原型访问 / 上传）与 `GET /admin/trend` 接口，仪表盘迷你趋势线读取真实历史。数据未积累够时显示「趋势数据积累中」，不再画模拟曲线
- **管理端图片管理补齐**：lightbox 增加复制 BBCode、可见性切换、标签编辑；`/list` 的管理员分支带出 `isPublic` / `owner` / `indexed`；新增 `GET /api/image/{key}/meta`
- **上传保留原始文件名**：`key` 仍为随机串（直链路径不变），原名额外存入 `imgmeta` value、`userimgs` 条目与 R2 对象自定义元数据
- 上传响应新增 `name`（原样，含路径前缀）与 `basename`（展示用）字段；`/list` 条目同步带出
- `X-File-Name` 请求头：raw-body 上传（CLI / Typora 脚本）用它声明原名（URL 编码，兼容中文名）
- `GET /{key}` 响应新增 `Content-Disposition`，浏览器「另存为」可得原文件名（中文名走 RFC 5987 `filename*=`）
- 前端「我的图库」：卡片显示原文件名、搜索支持按原名匹配、按名排序、大图预览显示原名
- CLI `onimg`：上传回显原名，「最近上传」列表的文件名列改为原名
- **上传页批量操作**：上传完成后结果区顶部出现批量栏——逐条勾选、全选（半选状态）、一键复制全部选中项的「链接 / Markdown / BBCode」，可收起；「重试成功」的图片会自动并入选区
- 上传完成提示细分成功 / 失败张数；服务端落盘为 0 字节时明确提示（原先这类空图只在图库里表现为「点开是空白」）

- **后台 D1 数据面板**：概览页「Cloudflare 免费额度」里的 Workers KV 分组换成 D1 分组——行读取 / 行写入（今日 + 本月，对免费版 500 万行读、10 万行写）、元数据条目总数与平均每行体积、库占用与 500 MB 单库上限、按前缀的「条目构成」占比条、近 30 天用量趋势（写入实线 + 读取虚线双轴）、最近 / 最早写入时间。新增 `GET /admin/d1-stats`
- D1 用量采集：`src/kv-d1.js` 每次读写后按官方计费口径累加 `meta.rows_read` / `meta.rows_written` 到 `d1u:{r|w}:{YYYY-MM-DD}`（走 `ctx.waitUntil`，不阻塞响应）。配了 `CF_API_TOKEN` + `CF_D1_DB_ID` 时面板改用 CF Analytics 的 `d1AnalyticsAdaptiveGroups`

### Changed
- `/list` 管理端分支现在返回 `name` / `tags` / `views` / `uploadedAt`（此前只有 key/size/isPublic/owner，所以后台看不到原名与标签）；默认视图仍是 R2 列表（能带出未索引的裸对象），只在带搜索/筛选/非默认排序时切到索引视图
- **抽出共享浏览器端工具层 `src/ui/client/shared.js`**：前台与后台此前各写一份同样的工具函数，语义已经漂移 —— `fmtSize` 前台只到 MB（1.2 GB 的图显示成 `1228.8 MB`）、后台 `timeAgo(0)` 显示「刚刚」、`toast` 停留 2600/2800ms 不一致、复制反馈两套实现。现在只留一份，两个页面以 `<script>${CLIENT_SHARED_JS}</script>` 注入，语义取两边超集；新增 `shared-client.test.js` 在真实 V8 里执行注入源码并检查两端没有重新定义（防漂移复发）。同时修正后台批量删除的确认文案 —— 它写着「此操作不可撤销」，实际是软删除进回收站
- **存储层从 KV 迁移到 D1**：新增 `src/kv-d1.js`（KVNamespace 契约 + D1 内核），在请求入口把 `env.STATS` 就地替换，业务代码零改动。写入额度从 KV 免费版 1000 次/天提升到 D1 的 10 万行/天，并摆脱 KV 的最终一致性读延迟。KV 绑定保留作回滚路径
- 审计日志、访问统计等数据统一存于 D1 的 `kv_store` 表（键格式不变）
- **图片 key 随机段 48 → 64 位，并在生成时探测是否已存在**：`{毫秒时间戳}-{16位hex}.{ext}`，格式与直链形态不变
- **`userimgs` 清单改存「最小种子」**：上传时只写 `{ key, size, uploadedAt, isPublic }`，文件名 / 标签等只存在单图记录里，由 `/list` 按需补全（单次上限 40 条）。老清单在下次 `/list` 时自动瘦身。清单每张图占用从约 200 字节降到约 100 字节，容量翻倍

### Removed
- **概览页的 Workers KV 用量面板**：底层早已不再读写 KV，那组读 / 写 / 列表 / 删除指标恒为 0 或不存在，只会误导。一并移除 `CF_KV_STATS_ID` 变量与 `kvOperationsAdaptiveGroups` 查询（配了也不再生效，可顺手从 `wrangler.toml` 删掉）

### Fixed
- **页面编辑 / 删除后同 slug 重推，`/p/` 静态下发不刷新（只更新存储，仍吐旧文件）**：根因有两处——① edit / delete 里的 `purgePageCache(...)` 没有 `await`，在 Cloudflare Workers 中游离 Promise 会随响应返回被冻结，Cache API 删除与 CF URL purge 都没跑完（实测等 80 秒仍是旧版）；② 新建路径（删除后同 slug 重推）完全没调缓存清理，旧边缘副本永远在。修复为「同步重写静态下发」：新增 `refreshPageStatic` —— 先 `await` 清 Cache API + CF URL purge，再由 Worker 内部自取一次 `/p/<slug>` 回源，把新内容立刻写回边缘缓存；edit / create / delete 全部同步执行。自取带 `X-Onimg-Warm` 头，`servePage` 对其跳过访问统计，不污染浏览量。新增 3 个回归用例（edit 同步失效 + 重暖写回、重暖不计统计、删除后同 slug 重推刷新）
- **原型元数据被 serve 路径覆盖导致从列表消失**：策略缓存命中时 `serveVersionedAsset` 里的 `meta` 为 `null`，bundle 修正分支不判空直接 `{...meta, bundle}` 写回，把整条元数据覆盖成只剩 bundle，`protoId/title/owner` 全部丢失（直链仍可开、所有列表查不到）。写回前判空，命中时跳过修正；加回归用例。事故记录与后续优化方案见 `docs/incident-2026-11-04-proto-meta-clobber.md`
- **单 ZIP 原型更新后从列表消失**：`onimg-agent` 用的 `/upload/proto` 更新分支保留了旧元数据里的 `deletedAt`，导致已删除过的原型重传后有新地址、直链可开，但所有列表过滤回收站而查不到；现与分片通道保持一致，更新内容时清除回收站标记。`listProtos` 改为按 cursor 翻完全部 `proto:` key，避免第一页截断静默丢条目
- **公开图库空白**：骨架屏样式常量用 `const` 声明在文件后段，首屏初始化早于它执行，命中暂时性死区抛 ReferenceError 导致整个初始化链中断。改为 `var` 提升
- **上传勾选公开后图库不刷新**：上传完成后只刷新结果列表，未刷新图库
- **单张删除不检查响应**：后端失败也提示「已移至回收站」，刷新后图片复现
- **复制按钮反馈时高度跳动**：原先整体替换按钮内容为图标，改为文字与图标叠放、只切换可见性；编辑按钮固定宽度不足导致的折行一并修正
- 图库搜索框标注「搜索文件名」但实际只匹配随机 key，现可按真实文件名检索
- CLI「文件名」列实际显示的是随机 key，现显示上传时记录的原名
- **批量上传出现重复图 / 缺图**（两个独立根因）：
  1. *key 碰撞*：48 位随机在「同一毫秒内并发 20 张」时已不可忽略，多标签页 / 多用户并发更高。碰撞的两张图共用一个 key，后写者覆盖前一张的对象与索引 —— 表现为两张图同一个 URL（重复），或前一张变成另一张 / 空白（缺失）。现在随机段扩到 64 位，并在落盘前探测 `imgmeta:` 是否已存在，撞了就重抽（最多 5 次，几乎不会走到）
  2. *清单溢出*：`userimgs:{owner}` 是单个 KV 值（硬上限 25 MB），而它把文件名、标签原样复制了一份（每张约 200 字节）。图库到约一万张时清单写不进去，之后每张新图照样返回 201 却永远不进「我的图库」—— 表现为「一批一批地缺图」。现在清单只存最小种子，名额容量翻倍且与名字长度无关
- **重复上传同名文件会丢名字**：`mergeUserImgEntry` 与既有条目合并后，种子里的 `undefined` 盖掉了单图记录里的真实值，导致同一文件第二次上传后该图在 `/list` 里没有文件名。现在合并时会忽略未定义字段，残缺种子也会走补全
- **上传页额度栏显示「每日限undefined张」**：`perms` 为空（例如只写入了 token、没有权限缓存）时仍拿 `undefined !== -1` 去判断
- **登录态失效后界面「装死」**：服务端 token 是无状态 HMAC，不落库。`TOKEN_SECRET` 变化（本地重启换了 secret、线上轮换密钥）或 token 到期后，本地存着的 token 变成「格式合法但一律 401」。此前前端只在「我的图库」一处识别 401，于是侧栏照样显示「已登录 admin」、上传按钮可以点，直到上传时每张图都返回 `Unauthorized`，界面上没有任何线索指向「需要重新登录」。现在：
  - 所有接口的 401 统一走 `handleAuthFailure()`：清本地登录态、提示「登录已过期，请重新登录」、自动弹出登录框
  - 启动时的用量 / 上传配置 / 图库等首个请求就会暴露失效，不必等用户操作
  - 批量上传遇到 401 **立刻中止**（不再把 20 张挨个失败一遍），文件保留在队列里，重新登录后点「上传」即可继续
- **「新建页面」弹窗内容超长时无法选中标题与自定义后缀**：弹窗内容区被写死 `overflow: hidden !important`，而 Vditor 编辑器按 `clientHeight` 撑高到约 440px，内容总高超过可视区后顶部字段被裁掉且无法滚动。修复：
  - 弹窗改为有界高度（`min(92dvh, 900px)`），中部区域 `overflow-y-auto`，页头/页脚固定
  - 编辑器高度改用 `scrollHeight` 分配，并设下限 240px，不再把上方字段顶出可视区
  - Vditor 初始化会 focus 编辑器导致中部自动滚到编辑器处（一打开就看不到标题），现在打开后多点复位到顶部，同时保留焦点
  - 内容区高度改用 `dvh`，手机上不再是「底下被裁掉」
  - 后台「页面编辑」弹窗同样的 `overflow-hidden !important` 与高度算法一并修复
- **自定义后缀的访问地址提示**：新建时为空，看不出要填什么；现在默认显示 `…/p/你的后缀` 示例，并注明「必填，可用 / 分级」
- 按字节截断超长文件名时会切出半个多字节字符（U+FFFD），改为整字丢弃
- **原型上传性能优化**：对 js/css/html/svg/json 等文本资源启用浏览器端 gzip 压缩（压缩比 70–95%），只减少上行字节。实测 Axure 导出原型（15.0 MB）上传体积降到 10.2 MB（省 32%），535 文件那版从约 2 分钟缩到 80 秒左右。压缩仅作用于上传：R2 存压缩字节，回放时服务端解压后给明文，客户端响应压缩交给 Cloudflare 自己协商（线上实测直接用 `Content-Encoding` 回放会被 CF 剥头或二次压缩，把原型打坏）
- **原型上传界面修复**：ZIP 选择框露出浏览器原生「未选择任何文件」控件（漏了 `hidden`）；进度状态行第二次上传后不再显示（`resetProg` 写了内联 `display:none`，压过后面的 class 切换）；压缩阶段补齐「正在压缩文本资源 n/N」进度，上传按钮加「上传中…」忙碌态
- **D1 面板用量两处口径不一致**：`/admin/d1-stats` 只返回自追踪计数器，且后于额度接口渲染，会把 CF Analytics 的精确值覆盖掉 —— 线上表现为额度卡片 6.9 万行、趋势图 4.6 千行，标签还写着「本站自追踪」。现在 `d1-stats` 也优先取 CF Analytics（`d1AnalyticsAdaptiveGroups` 逐日序列），查不到才退回自追踪，并用 `usageSource` 标注来源；前端只允许 self → cf-api 升级，不再降级覆盖
- **概览页 Top 10 表格列宽失控**：`max-width` / `text-overflow` 写在 `<td>` 上在 Chrome 里不生效（auto 布局的表格单元格不是块级容器），文件名一长就把「类型 / 总访问 / 最后访问 / 详情」往右挤，实测文件名列摊到 620px、缩略图列 166px。改为 `table-fixed` + 窄列定宽（图片 64 / 类型 88 / 总访问 96 / 最后访问 120 / 操作 88），文件名在列内用 `.truncate` 截断并 `title` 显示全名，三个 Tab（图片 / 页面 / 原型）统一；操作列补上表头
- **概览页 Top 10 面板被吞进「Cloudflare 免费额度」卡片**：D1 面板替换 KV 面板时漏了这张卡片的收尾 `</div>`，浏览器把后面的访问统计面板自动闭合进卡片内部 —— 视觉上整块 Top 10 被多套了一层边框。补回闭合标签，并在 `render-smoke.test.js` 增加结构断言（`<div>` 配平、面板嵌套深度、各分区同级），负向验证过能抓住这类漏闭合
- **原型列表出现「预览 → `/proto/undefined/`」的幽灵行**：上传被中断（关标签页 / 网关超时 / 批次重试耗尽）时，`proto:staging:…` 暂存记录要留到 1 小时 TTL 才消失，而列表扫描 `proto:` 前缀时只排除了 `proto:vfiles:`，暂存记录被当成正式原型读出来 —— `protoId` 为空，行内「预览」就指向 `/proto/undefined/`，打开是 `Prototype Not Found`；它还会占住标题，让同名重传被「已存在同名原型」挡住。现在列表 / 回收站 / 定时清理统一用 `isProtoKey()` 排除 vfiles 与 staging，并跳过缺 `protoId` 的残缺记录（`test/features/proto-staging-leak.test.js`）

---

## [v1.4-b] — 2026-06-04

### Added
- **ByteMD 编辑器**：以 ByteMD 双栏编辑器（GFM + highlight 插件）完整替换 Admin 后台的 Vditor，更接近 Typora 的写作体验
- **亮色/暗色预览切换**：编辑区右上角切换按钮，默认亮色预览
- **锚点跳转**：编辑器内点击目录标题链接，平滑滚动到对应预览区段落
- **Worker `/static/` 路由**：从 R2 `_static/` 前缀读取静态资源（JS/CSS），带 1 年强缓存，无需外部 CDN

### Changed
- ByteMD bundle（bytemd.bundle.js / bytemd.css / highlight.css）由 esbuild 预构建为 IIFE，存入 R2，通过 Worker 同域提供，消除跨域加载延迟
- CSP 移除 `http://localhost:9000`，bundle 由 `'self'` 覆盖

### Fixed
- 编辑器全屏模式只占半屏（`height: 100vh !important` 覆盖固定高度）
- 暗色主题下表格文字与背景同色不可见

---

## [v1.4-a] — 2026-06-02

### Added
- **浏览器设备授权**：`GET /auth/device` 页面，本地回调获取 JWT token，不存储密码
- **Typora 上传脚本** `scripts/typora-upload.sh`：token 缓存 + 过期自动重授权 + Typora stdout 协议输出
- **CLI 管理工具** `scripts/onimg-cli.py`：状态/登录/上传/记录/帮助，纯标准库无需 pip
- **一键安装脚本** `GET /install.sh`：由 Worker 动态生成并注入当前 origin，避免依赖外部 CDN 的可用性与访问限制
- **用户 Token 有效期**：per-user `tokenTtlDays`（1–365 天，默认 7 天），用户编辑弹窗支持配置
- **登录状态展示**：admin 用户表新增「登录状态」列（活跃/离线 + 最近登录时间 + N 天后过期）
- `docs/cli-usage.md` — CLI 与 Typora 集成完整使用手册

### Fixed
- Admin 列表不过滤软删除图片，导致删除后刷新重现
- Python `urllib` 默认 UA 会被边缘节点的 Bot 防护拦截，CLI 请求统一带浏览器 UA

---

## [v1.3（部分）] — 2026-05-31

### Added
- **审计日志后端**：按 UTC 天滚动写入（`audit:{day}`，cap 500，TTL 92 天），路由层集中埋点，记录 actor / target / status / IP
- `GET /admin/audit` 查询接口（支持日期/操作类型/actor 过滤）
- 覆盖范围：登录、删除、彻底清除、用户增删改、配置变更
- 新增 8 项单测（共 93 项）

---

## [v1.2] — 2026-05-30

### Added
- **回收站**：删除改为软删除，保留 30 天可恢复；每日 03:00 UTC cron 彻底清理到期内容
- **标签系统**：图片与原型支持自定义标签，admin/用户端标签筛选栏（AND 语义）；`normalizeTags` 去重/限长/XSS 清理
- **我的图库增强**：按名称/标签搜索 + 可见性筛选 + 排序（时间/体积/名称），全客户端
- **原型增量上传**：按内容指纹（FNV-1a）diff，仅传新增/变更文件；finalize 清理 orphan 文件，写回 manifest
- 新增 35 项单测（共 85 项）

### Performance
- **批间并发上传**：浏览器端并发池（CONCURRENCY=3）并行发多个批次，约 3× 提速，含指数退避重试
- **解析移出主线程**：`fflate.unzipSync` 移入 Blob Web Worker，大 ZIP 解压不再冻结 UI
- **批大小 40→45**：减少批次数（45 put + 3 KV ≤ 50 subrequest 免费版上限）
- **文件夹上传**：拖拽/选择文件夹直接构建 filesMap，跳过 zipSync + 服务端解压双重耗时

### Fixed
- 代码审查修复：标签 XSS、回收站操作防护（409）、孤儿状态异常

---

## [v1.2-a] — 2026-05-29

### Performance
- **全局图片计数缓存**（`gstats:v1` KV）：替代后台概览 O(n) R2 全桶扫描；上传/删除时 `waitUntil` 增量维护，冷启动/手动 reconcile 兜底

### Fixed
- 后台原型列表字段与前台对齐
- `prstats` slice 越界
- Slug 即时校验 + 保存前拦截重复/非法后缀

---

## [v1.1] — 2026-05-29

### Added
- **粘贴上传**：全局 `paste` 捕获剪贴板截图直传
- **批量操作**：图库多选 → 批量删除 / 批量改可见性
- **上传失败重试**：失败条目显示「重试」按钮
- **加载骨架屏**：图库/列表加载态骨架占位
- Vditor / fflate 懒加载 + 字体非阻塞加载（提升首屏性能）

---

## [v1.0] — 2026-05-15

### Added
- **图床**：拖拽/点击/多文件上传，R2 存储 + KV 元数据，公开/私密可见性，图片大图预览（lightbox），一键复制直链/Markdown/BBCode
- **用户系统**：登录/改密/`canUpload` 权限/配额（总量+每日）
- **页面托管**：Markdown/HTML 页面，Vditor 编辑器，`/p/:slug` 路由，密码保护，访问统计
- **原型托管**：ZIP 分片上传，多版本管理，版本对比 diff，密码保护与有效期，`/proto/:id` 静态服务
- **管理后台**：统计仪表盘，CF 额度监控，用户 CRUD（权限/配额/Token），配置管理，R2/成员/页面/原型统计
- **设计系统**：前后台统一侧边栏 + CSS 变量 token + Outfit/JetBrains Mono 字体
- **安全**：CSP allowlist，CORS 白名单，自定义 token，security headers
