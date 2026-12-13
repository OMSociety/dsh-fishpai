# Changelog

本项目的更改记录在此文件。

All notable changes to this project are documented in this file.

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)；
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.3.0] - 2026-12-13

### 更新说明

- 本版本以 DSH `0.3.0-rc.1` 为基线，不再支持旧版 DSH。面板读写依赖宿主 WebServer 提供的所有者身份，模型工具使用宿主的 `AgentToolRegistry`。

### 变更

- 工具执行失败时抛出异常，DSH 会标记失败。写入冲突仍提供最新差异，排版检查发现的问题仍随报告返回。
- 挂载插件时不再向各会话工作区写入 `.fishpai/`。面板初始化与首次轮询交错时也能载入新打开的文档。
- 编辑器只轮询右侧栏当前挂载的会话。切换会话后，迟到的响应不会打开面板或确认上一会话的打开请求。
- 调用 `fishpai` 技能只为当前 Agent 展开工具。恢复会话时，最近一次模型请求中列过鱼排工具才会自动恢复整组工具。
- 开发依赖 `@deepseek-ai/cordis` 升至 4.2.0，与工具注册表的版本要求一致。
- 文章导入的 HTML 解析依赖 `cheerio` 升至 1.2.0。
- 包的 `engines` 只声明 DSH 宿主版本，运行时 Node 由宿主提供。
- React、React DOM 和类型声明对齐宿主的 React 19，Dependabot 不再自动提出这些依赖的大版本升级。

### Upgrade Notes

- This release targets DSH `0.3.0-rc.1` and no longer supports earlier versions. Panel requests require the owner identity supplied by the host WebServer. Model tools use the host's `AgentToolRegistry`.

### Changed

- Tool execution errors now throw so DSH marks the call as failed. Write conflicts still include the latest changes, and lint findings remain part of a successful report.
- Mounting the plugin no longer creates `.fishpai/` in session workspaces. The panel loads newly opened documents even when initialization overlaps the first poll.
- The editor polls only the session mounted in the right sidebar. After a session switch, late responses no longer open the panel or acknowledge the previous session's request.
- Invoking `fishpai` reveals tools only to the current Agent. Resumed sessions restore the set only if the last model request listed a FishPai tool.
- The `@deepseek-ai/cordis` development dependency moves to 4.2.0 to match the tool registry's requirements.
- `cheerio`, the HTML parser behind article import, moves to 1.2.0.
- The package's `engines` declares only the DSH host version; the host supplies the Node runtime.
- React, React DOM and their types match the host's React 19 runtime. Dependabot no longer proposes major upgrades to these dependencies.

## [2.2.1] - 2026-11-27

### 变更

- 模型工具按需展开：插件启动时只注册 `fishpai` 技能与面板路由，模型成功 invoke `fishpai` 技能后才注册全部 `fishpai_*` 工具；恢复的会话若历史里已 invoke 过技能，启动时直接展开。

### Changed

- Model tools are revealed on demand: on startup the plugin registers only the `fishpai` skill and the panel routes, and registers all `fishpai_*` tools after the model successfully invokes the `fishpai` skill; resumed sessions whose history already invoked the skill get the tools at startup.

## [2.2.0] - 2026-11-27

### 新增

- 面板工具栏新增「普通 / 深色」切换，按微信公众平台 Dark Mode 转换规则近似还原读者开启深色模式后的效果；切换只作用于预览，复制与导出内容与普通模式相同。
- `fishpai_lint` 与 `POST /lint` 返回 `dark` 段，提示深色模式下的低对比度、渐变文字与背景、SVG 文字和缺失背景。
- 交付质检：面板复制、导出 HTML 与 `fishpai_render` 在写出前检查粘贴结构，结构问题列出位置后停止交付；对比度与深色可读性只作提示，并在成功消息中给出处数。
- `fishpai_render` 新增 `screenshot` 参数，用本机 Chrome、Edge 或 Chromium 按 375px 手机宽度截取普通与深色整页图；浏览器可由 `FISHPAI_BROWSER` 指定。没有可用浏览器或当前模型不读图时，返回原因与文字版面摘要。
- 专业模式底栏新增「画布」页签，可编辑全部 19 个画布键并恢复默认。
- 技能新增「交付审稿」流程：截图或版面摘要，按首屏、层级、宽度、图片、深色、交互六项复核。

### 变更

- 快速模式复制与导出会拦下文稿中手写的 raw `<div>` 等结构问题，需改为 `<section>` 等可粘贴结构。
- 工具栏固定为「专业 | 快速」「编辑 | 预览 | 并排」「普通 | 深色」、刷新，右侧为导出 HTML 与复制到剪贴板；快速模式设置位于第二行，主题色收进下拉面板，脚注与 Mac 代码框仅在文稿含外链或代码时显示。
- 底栏页签按模式显示：专业模式为画布、页头页尾、历史；快速模式为页头页尾、历史、块、待补；批注在编辑与并排视图显示。历史版本显示为「第 N 版」。
- 从专业切换到快速时，若文稿含专业组件，面板内确认后再切换。
- 下拉菜单、浮层与确认框使用 DSH 原生菜单材质；字号选择改为与主题、字体一致的下拉面板。
- 快速模式默认主题色调整为 `#4a69f2`，白底对比度达到 4.5:1。
- 模型工具说明按当前能力重写：专业模式为默认目标，`theme` 只作用于快速模式，补全 `fishpai_snippets` 参数说明。
- `playwright-core` 改为运行时依赖，用于驱动本机浏览器截图。
- 面板文案统一为简洁的动作描述，空状态统一为「暂无…」。

### 修复

- 代码高亮的多类名不再被交付检查误报。
- mermaid 代码块在复制形态中以 `<section>` 占位。
- 光标定位与批注位置跟随编辑器选区。

### Added

- The panel toolbar adds a Normal / Dark switch that approximates what readers see with dark mode enabled, following the WeChat Official Accounts Dark Mode conversion rules. The switch affects only the preview; copied and exported content is identical to normal mode.
- `fishpai_lint` and `POST /lint` return a `dark` section flagging low contrast, gradient text and backgrounds, SVG text, and missing backgrounds under dark mode.
- Delivery check: panel copy, HTML export, and `fishpai_render` check paste structure before writing; structural problems are listed by location and stop delivery, while contrast and dark-mode readability are reported as counts in the success message.
- `fishpai_render` adds a `screenshot` option that captures full-page normal and dark images at 375px phone width using local Chrome, Edge, or Chromium; `FISHPAI_BROWSER` selects the browser. Without a usable browser, or when the current model does not read images, it returns the reason and a text layout digest.
- Professional mode adds a Canvas tab in the bottom bar for editing all 19 canvas keys and restoring defaults.
- The skill adds a delivery review workflow: screenshots or a layout digest, reviewed for first screen, hierarchy, width, images, dark mode, and interaction.

### Changed

- Quick-mode copy and export stop on structural problems such as hand-written raw `<div>`; use pasteable structures such as `<section>`.
- The toolbar is fixed as Professional | Quick, Edit | Preview | Side by side, Normal | Dark, and Reload, with Export HTML and Copy on the right. Quick-mode settings sit on the second row; accent colors move into a dropdown, and footnote and Mac code-frame toggles appear only when the document contains links or code.
- Bottom-bar tabs follow the mode: Canvas, Header & footer, and History in professional mode; Header & footer, History, Blocks, and Placeholders in quick mode; Annotations in Edit and Side-by-side views. History entries read "Version N".
- Switching from professional to quick asks for confirmation inside the panel when the document uses professional components.
- Dropdowns, popovers, and confirmation dialogs use the DSH native menu material; font size uses the same dropdown as theme and font.
- The quick-mode default accent is `#4a69f2`, reaching 4.5:1 contrast on white.
- Model tool descriptions are rewritten for current behavior: professional is the default target, `theme` applies only to quick mode, and all `fishpai_snippets` parameters are documented.
- `playwright-core` becomes a runtime dependency for driving the local browser for screenshots.
- Panel copy uses concise action wording; empty states read "No … yet".

### Fixed

- Multi-class syntax highlighting is no longer flagged by the delivery check.
- Mermaid code blocks use a `<section>` placeholder in copied output.
- Cursor location and annotation placement follow the editor selection.

## [2.1.0] - 2026-11-25

### 变更

- `fishpai_read` 返回 `doc_key`、`read_token` 与 `base_revision`。`fishpai_write` 必须传回同次读取的后两项：省略 `doc_key` 会写回读过的文档，显式指定则须一致。模型写入与面板保存均核对磁盘正文；外部编辑后请重读并合并。面板历史恢复也以用户所见版本为准。
- 文档先校验设置，再保存正文与状态。模型上次写入的基线独立于最近 50 份历史快照，长期人工改稿仍可查看块级差异。
- HTML 导出新建文件，同名时在扩展名前加 `-2`、`-3` 等序号。默认导出须完成图片内嵌，遇到未解决的图片会列出原因并停止写文件；`embed_images:false` 允许保留引用，成功报告列出实际内嵌与保留引用的数量。单次 `professional_spec` 按键叠加到文档画布，持久设置保持原值。
- HTML 导入保留段首 Markdown 标记的字面含义；特殊编号、嵌套列表等结构保留为 raw HTML。公开网页抓取共用 15 秒时限，覆盖域名解析、重定向与正文读取。
- 页头页尾片段确认时复核预览时的同名记录；如有变动，须重新预览并确认。面板 API 在 DSH 0.2.2-rc.5 与 0.2.3-alpha.2 上均要求宿主认证的 owner 身份。

### Changed

- `fishpai_read` returns `doc_key`, `read_token`, and `base_revision`. Pass the latter two from the same read to `fishpai_write`. Omitting `doc_key` targets the document that was read; an explicit key must match. Both tool writes and panel saves check the text on disk. After an external edit, read again and merge. History restoration also checks the revision the user saw.
- Document settings are validated before saving text and state. The model’s last write is retained separately from the 50 recent history snapshots, so block diffs remain available throughout a long editing session.
- HTML export creates a file, adding `-2`, `-3`, and so on before the extension when a name is taken. Default export requires all images to be embedded; it reports unresolved images and their reasons before writing any file. `embed_images:false` permits references. Successful exports report embedded and referenced counts. A one-off `professional_spec` overrides only the supplied keys and leaves the saved canvas settings intact.
- HTML import preserves literal Markdown markers at the start of paragraphs. Lists with custom numbering or nesting retain their structure as raw HTML. Public page retrieval has a single 15-second deadline covering DNS, redirects, and body reads.
- Committing a header or footer snippet checks the named entry against its preview; if it changed, preview and confirm again. The panel API requires a host-authenticated owner on both DSH 0.2.2-rc.5 and 0.2.3-alpha.2.

## [2.0.3] - 2026-11-24

### 修复

- DSH 0.2.3-alpha.1 起面板读写一律 HTTP 400。新版宿主的 `connection` 服务不再提供 `requestRejection`，路由首行调用它而抛 TypeError。现在 `requestRejection` 存在时沿用原检查（宿主 <= 0.2.2-rc.5，WebServer 不传 Peer）；不存在时要求 WebServer 传入的 Peer 为 owner，否则回 403。

### Fixed

- Panel reads and writes answered HTTP 400 from DSH 0.2.3-alpha.1. The newer host `connection` service no longer provides `requestRejection`, and the routes called it first and threw a TypeError. When `requestRejection` exists the original check still applies (hosts <= 0.2.2-rc.5, whose WebServer passes no Peer); otherwise the Peer passed by the WebServer must be an owner, else the response is 403.

## [2.0.2] - 2026-11-23

### 修复

- 同源校验不再要求 Host 是环路字面量。远程访问、局域网地址与反向代理（Host 为域名）下，所有 `/fishpai/api/*` 请求此前一律回 `403`，面板无法加载；现在 Host 白名单与登录态认证由宿主 `requestRejection` 负责，本插件只比对 `Origin` 与 `Host` 归一后是否一致，并继续拒绝 `sec-fetch-site: cross-site` 与 `Origin: null`。

### Fixed

- The same-origin check no longer requires `Host` to be a loopback literal. Behind remote access, a LAN address or a reverse proxy (`Host` is a domain name), every `/fishpai/api/*` request used to get `403` and the panel could not load; the Host allowlist and sign-in are now left to the host's `requestRejection`, and this plugin only compares `Origin` with `Host` after normalisation, still rejecting `sec-fetch-site: cross-site` and `Origin: null`.
## [2.0.1] - 2026-11-22

### 修复

- 所有 `/fishpai/api/*` 路由在解析请求与执行读写前，先通过 DSH `ctx.connection.requestRejection` 完成 Host/Origin 检查与浏览器登录态认证；返回 `401` 或 `403` 时立即结束请求。

### Fixed

- All `/fishpai/api/*` routes now apply DSH `ctx.connection.requestRejection` for Host/Origin checks and browser authentication before parsing requests or performing reads and writes; requests rejected with `401` or `403` end immediately.

## [2.0.0] - 2026-11-22

### 新增

- 新增专业模式与专业渲染管线：`fishpai_render` 与 `POST /render` 使用 `target:'professional'`，微信渲染管线保持独立；Markdown、语义组件与 `:::raw` 可混合，组成自由排版画布，raw 承载安全 HTML / SVG 原创与同等素材复刻，拒绝脚本、事件属性与主动内容；本地 `<img>` 与 `<image>` 素材纳入统一素材清单，预览可读取，复制与导出默认内嵌 base64。
- 新增文档级专业画布规格（19 项）：`fishpai_open({professional_spec})` 校验并持久化，预览、复制与导出共用；`fishpai_render({professional_spec})` 仅覆盖当次。
- 新增章节头、信息卡、重点行与制作名单四个语义组件，以及版式设计指南 `skills/fishpai/references/layout.md`。
- 新增专业组件手册 `skills/fishpai/references/components.md`，含 8 个 SMIL 交互组件（点击展开 `expand`、点击换图 `swap`、滑动图集 `swiper`、探照灯 `spotlight`、弹幕 `danmaku`、进度条 `progress`、时间线 `timeline`、对比卡 `compare`）与静态版式组件；`fishpai_lint` 补 CSS 动画禁令与 SMIL 循环校验。
- 新增 `fishpai_lint` 与 `POST /lint`：检查微信粘贴结构、内联样式与正文对比度，并明确区分 API 路径观察与粘贴路径推论。
- 新增 `fishpai_snippets` 与 `POST /snippets`：页头首图、可配置页尾锚点片段经预览确认后入库；`fishpai_render` 与 `POST /render` 可用 `snippetId` 在渲染前装配。
- 专业管线新增 `full_bleed` 全幅容器：按文档 `page_padding_x` 计算左右出血，并以 `max-width:none !important` 保持全宽；`fishpai_lint` 新增 `full-bleed-width` 与 `table-cell-border-reset` 检查及对应技能指引。
- 新增 `fishpai_import`：从公开公众号 URL、粘贴 HTML 或工作区 HTML 新建专业文档。复杂 SVG / 表格 / 微信专用节点保留为可编辑 raw，高置信标题、段落、列表与图片提升为原生 Markdown；公开图片下载到文档旁 `assets/`，并返回分块、素材、19 键规格证据与 lint 报告。导入不覆盖已有文档，临时 URL 查询凭据不进入文稿或报告。

### 变更

- **BREAKING**：文档默认走专业组件管线（`target:'professional'`）；快速渲染内核保留为「快速」模式（`target:'quick'`）。`fishpai_render` 省略 `target` 时跟随文档当前模式。
- 声明可选 peer `@deepseek-ai/dsh-storage-domain`（用户级库存储）；`playwright-core` 用于 README 正式预览构建，属于开发依赖。
- **BREAKING**：命名自定义主题改为用户级多主题库，存入 storageDomain themes 表，主题 key 使用 `custom:<id>`；`fishpai_theme` 支持 `set` / `show` / `clear` / `list`，并可用 `theme_id` 指定主题。不再读取 `.fishpai/theme.json` 或主题名 `custom`。
- 渲染 golden 改为当前核心自产 snapshot，`scripts/regen-golden.mjs` 只从 `plugin/core/render.mjs` 生成；站点样本 parity 由 `FISHPAI_SITE_PARITY=1` 显式启用。
- 项目说明、代码注释与技能文档统一以本仓库为行为依据；MoPai 保留为早期设计参考与许可证出处。
- 公众号预览固定采用 375px 手机阅读宽度（栏位不足时随可用宽度收缩），不再提供独立宽度开关与预览外框；文档元数据同步移除 `mobile` 字段。
- 专业画布的 `page_padding_y` 控制顶部留白，默认为 `0`；`page_padding_bottom` 独立控制底部画布底色延伸，默认为 `24`，文末以带占位字符的全宽块承载画布底色。

### 移除

- 移除 `test/oracle/` 与 regen 的 `--from-core` 分支，渲染测试只保留当前核心这一份实现。

### 修复

- 会话工作目录在启动阶段尚未就绪时，面板保持“鱼排插件启动中”加载态，并在成功轮询后自动恢复文档初始化。

### Added

- Added the professional mode and rendering pipeline: `fishpai_render` and `POST /render` accept `target:'professional'` while the WeChat pipeline remains independent; Markdown, semantic components, and `:::raw` can be mixed into a free-form canvas, with raw carrying safe HTML / SVG original designs and same-material recreations while rejecting scripts, event handlers, and active content; local `<img>` and `<image>` assets join the unified asset inventory, readable in previews and embedded as base64 by default for copy and export.
- Added a 19-key document-level professional canvas spec: `fishpai_open({professional_spec})` validates and persists it for preview, copy, and export; `fishpai_render({professional_spec})` overrides only the current render.
- Added four semantic components (chapter headers, info cards, highlight lines, and credits) plus the layout guide `skills/fishpai/references/layout.md`.
- Added the component reference `skills/fishpai/references/components.md` with 8 SMIL interactive components plus static layout components; `fishpai_lint` now flags CSS animations and risky SMIL loops.
- Added `fishpai_lint` and `POST /lint` for WeChat paste-structure, inline-style, and text-contrast checks with explicit evidence boundaries.
- Added `fishpai_snippets` and `POST /snippets`: confirm header/footer fragments before storage, then compose them by `snippetId` before rendering.
- Added the professional `full_bleed` container, which derives horizontal bleed from the document's `page_padding_x` and preserves full width with `max-width:none !important`; `fishpai_lint` now checks `full-bleed-width` and `table-cell-border-reset`, with matching skill guidance.
- Added `fishpai_import` for creating professional documents from public WeChat article URLs, pasted HTML, or workspace HTML. Complex SVG, tables, and WeChat-specific nodes remain editable raw blocks, while high-confidence headings, paragraphs, lists, and images become native Markdown. Public images are saved beside the document in `assets/`; the report covers blocks, assets, 19-key spec evidence, and lint results. Import never overwrites an existing document, and temporary URL credentials are excluded from documents and reports.

### Changed

- **BREAKING**: Documents default to the professional component pipeline (`target:'professional'`); the quick rendering core remains available as the "quick" mode (`target:'quick'`). `fishpai_render` follows the document's current mode when `target` is omitted.
- Declared the optional peer `@deepseek-ai/dsh-storage-domain` for user-level stores; `playwright-core` supports the formal README preview build as a development dependency.
- **BREAKING**: Named custom themes now live in the user-level storageDomain themes table and use `custom:<id>` keys. `fishpai_theme` supports `set` / `show` / `clear` / `list` with an optional `theme_id`. `.fishpai/theme.json` and the bare `custom` theme name are no longer read.
- Rendering goldens are now snapshots produced by the current core, with `scripts/regen-golden.mjs` using only `plugin/core/render.mjs`; site parity is an opt-in soft reference via `FISHPAI_SITE_PARITY=1`.
- Project guides, code comments, and skill documentation now use this repository as the behavioral source of truth; MoPai remains credited as an early design reference and license origin.
- The article preview now uses a fixed 375px mobile reading width, shrinking only when the pane is narrower. The separate width toggle and preview outline are gone, and the `mobile` field has been removed from document metadata.
- The professional canvas's `page_padding_y` controls top padding and defaults to `0`; `page_padding_bottom` independently controls the bottom canvas-background extension and defaults to `24`, rendered as a full-width block with a placeholder character.

### Removed

- Removed `test/oracle/` and the regen `--from-core` branch, leaving a single rendering implementation for tests.

### Fixed

- When the session working directory is not ready during startup, the panel stays in its startup loading state and automatically resumes document initialization after a successful poll.

## [1.2.1] - 2026-11-02

### 修复

- **右侧栏页签声明槽位属主包。** `client/index.tsx` 注册 `sidebar.right.pane.tab` 与 `.title`；`package.json` 的 `dsh.client.inject` 声明 `@deepseek-ai/dsh-client-ui-sidebar-right`，以包依赖边约束属主包的装载顺序。

### Fixed

- **Declared the sidebar tab's slot owner.** `client/index.tsx` registers `sidebar.right.pane.tab` and `.title`; `dsh.client.inject` in `package.json` declares `@deepseek-ai/dsh-client-ui-sidebar-right`, constraining the owner package's load order through a package dependency edge.

## [1.2.0] - 2026-10-11

### 新增

- 治理面补件：`CONTRIBUTING.md`、`SECURITY.md`、`CODE_OF_CONDUCT.md`、`CODEOWNERS`、Issue 与 PR 模板、`dependabot.yml`。
- 测试补强：接口层 `client/api.ts` 的 409 → 冲突映射与错误文案、主题图标内联核对、补丁游标与拼接空行、正文缺失回 404、DNS rebinding 守卫、工具注册失败回滚、主题字号的五种写法与引号陷阱。

### 变更

- `peerDependencies` 去掉已不再 require 的 `@deepseek-ai/dsh-client-ui-primitives`，由七个降到六个——rc2 的安装闸门逐条判定 peer 区间，声明一个用不到的包会误拒合法宿主。宿主下限仍是 `>=0.2.0-rc.2 <0.3.0-0`。
- `devDependencies` 的 `@deepseek-ai/cordis` 由 `^4.0.2` 收到 `~4.0.4`，与宿主包 peer 声明的 `~4.0.4` 对齐。
- **同源守卫按平台判据重写**：`Host` 必须是环路字面量（`localhost` / 整段 `127/8` / `[::1]`）——这一条挡的是 DNS rebinding，光比 `Origin === Host` 挡不住"攻击者域名解析到 127.0.0.1"。判据与平台 `dsh-client-connection` 的 `parseAuthority` / `isLoopbackHostname` 一致。
- 自定义主题写在 `wrapper` 上的 `font-size` 会得到一条提示：它不生效，要固定正文字号请改具体槽位（`p` / `li` / `blockquote`）。规格照常通过，声明一字不丢。

### 修复

- **主题与控件图标内联**：14 支图标的几何位于本包 `client/theme-icons.tsx`（复制自 DSH 内建图标集，MIT，见 `NOTICE.md`）。图标渲染与宿主图标包的导出名解耦。
- **图标守卫核对本包内联几何**：直接验证 14 支几何的导出、渲染与接线。
- **正文读取失败返回 404**：文档被删除或改名时，`/doc` 给出可读原因，面板进入错误态并保留屏幕上的正文；`fishpai_read` 对缺失正文明确报错。
- **缺失基线快照明确提示**：`.fishpai` 状态被清理时，`fishpai_read` 给出提示与空差异统计。
- **同块多条补丁按块内游标连续计算**：变长 `replace` 后的补丁落在正确位置，拼接处的空行由补丁器保证。
- **面板「字号」支持 wrapper 上的合法字号写法**：`1rem` / `16.5px` / `17PX` / `16` 等形式均按声明边界替换；引号内的分号不作为边界，同名声明全部替换，预览与发布采用同一口径。
- **批注身份字段由宿主控制**：调用方不能覆盖 `id` / `author` / `at`，`resolved` 仍可修改。
- **工具或路由注册失败整体回滚并抛出**：插件挂载失败在界面与日志中呈现。
- **`rebase` 与 `/doc` 共用正文读取口径**：正文不可读时经 `readDocText` 返回 404。
- **同块 `replace` 与 `delete` 组合采用确定规则**：保留 `replace`、跳过 `delete`，并在 `errors` 中报告冲突，结果与补丁顺序无关。
- **`replace` 的首尾空行与块间分隔空行去重**：删除首块时同时收掉文档开头的前导空行。
- **自定义主题校验与渲染共用引号感知的声明切分**：`font-family: 'a; font-size: 99px', serif` 中引号内的分号保留在值内，字号提示与自动补全使用同一份解析结果。

### Added

- Governance: `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CODEOWNERS`, issue and PR templates, `dependabot.yml`.
- Test coverage: the API layer's 409 → conflict mapping and error text, inlined theme icons, patch cursors and seam blank lines, missing-body 404, the DNS rebinding guard, tool-registration rollback, and five legal spellings of the theme font size plus its quoting traps.

### Changed

- Dropped `@deepseek-ai/dsh-client-ui-primitives` from `peerDependencies` (seven down to six) since nothing requires it any more — the rc2 install gate checks every peer range, so declaring an unused package rejects legitimate hosts. The host floor stays `>=0.2.0-rc.2 <0.3.0-0`.
- `@deepseek-ai/cordis` in `devDependencies` tightened from `^4.0.2` to `~4.0.4`, matching the host packages' own peer range.
- **The same-origin guard was rewritten to the platform's criteria**: `Host` must be a loopback literal (`localhost` / any `127/8` / `[::1]`), which is what stops DNS rebinding — comparing `Origin === Host` alone does not. Criteria now match `dsh-client-connection`'s `parseAuthority` / `isLoopbackHostname`.
- A `font-size` written on a custom theme's `wrapper` now produces a note: it has no effect, and a fixed body size belongs on the concrete slots (`p` / `li` / `blockquote`). The spec still validates and keeps every declaration.

### Fixed

- **Inlined theme and control icons**: the 14 geometries live in `client/theme-icons.tsx` (copied from the DSH built-in icon set, MIT, see `NOTICE.md`). Icon rendering is decoupled from host icon-package export names.
- **Icon guards check the inlined geometries**: they validate the export, rendering, and wiring of all 14 geometries directly.
- **Unreadable document bodies return 404**: when a file is deleted or renamed, `/doc` returns a readable reason and the panel enters its error state while keeping the text on screen; `fishpai_read` reports the missing body explicitly.
- **Missing baseline snapshots produce an explicit warning**: when `.fishpai` state is cleaned, `fishpai_read` returns empty diff statistics with a warning.
- **Multiple patches to one block advance an in-block cursor**: patches after a length-changing `replace` land at the correct position, and the patcher guarantees the blank line at each seam.
- **The font-size control supports legal `wrapper` spellings**: `1rem` / `16.5px` / `17PX` / `16` and similar forms are replaced on declaration boundaries; semicolons inside quotes stay inside values, same-named declarations are all replaced, and preview and publish share the same behavior.
- **Note identity fields are controlled by the host**: callers cannot override `id` / `author` / `at`, while `resolved` remains editable.
- **Tool or route registration failures roll back and throw**: mount failures appear in the interface and logs.
- **`rebase` and `/doc` share body-read behavior**: unreadable bodies return 404 through `readDocText`.
- **Same-block `replace` + `delete` uses a deterministic rule**: the replace is kept, the delete is skipped, and the conflict is reported in `errors`, regardless of patch order.
- **Leading/trailing blank lines in `replace` are deduplicated against block separators**: deleting the first block also strips the leading blank line at the start of the document.
- **Theme-spec validation and rendering share the quote-aware declaration splitter**: in `font-family: 'a; font-size: 99px', serif`, the quoted semicolon stays inside the value, and font-size notes and auto-completion use the same parse result.

## [1.1.0] - 2026-10-09

### 变更

- 客户端挂载改为只走 DSH **官方右侧栏**：标签页与引导列表经 `sidebarRightTabs.register` 加两个 `sidebar.right.pane.tab` 槽位注册，打开走 `sidebarRight.openTab`。此前与之并存的 `dsh-better-sidebar` 回退通道移除。
- 宿主依赖下限抬到 `>=0.2.0-rc.2 <0.3.0-0`：`peerDependencies` 的七个 `@deepseek-ai/dsh-*` 包与新增的 `engines.dsh` 一条同口径。此前声明的下限是 0.1.5-rc.2。
- 内置图标名改用宿主当前导出的拼写（`*Regular` 字重后缀），去掉两代拼写的对照表：下限抬高后只需服务一条线；某个名字取不到时仍降级成纯文字。
- 面板空白页的品牌标改用 `FishMark`——与包根 `icon.svg` 同一份 36 画板几何内联渲染，删掉此前的 16 画板 `FishGlyph`。同一支鱼在全仓库只剩一份几何，改 `icon.svg` 只需回来改一处。
- 移除仓库内的 MoPai 静态站点副本 `legacy-site/`（27 个文件），安装说明收口到 npm 包：本仓库此后只保留插件本体，`dsh plugin add dsh-fishpai` 是唯一安装入口。

### Changed

- The client now mounts only through the DSH **official right sidebar**: the tab and the guide entry are registered via `sidebarRightTabs.register` plus the two `sidebar.right.pane.tab` slots, and opening goes through `sidebarRight.openTab`. The parallel `dsh-better-sidebar` fallback channel that previously accompanied it is removed.
- Raised the host floor to `>=0.2.0-rc.2 <0.3.0-0`, applied uniformly to the seven `@deepseek-ai/dsh-*` packages in `peerDependencies` and to a new `engines.dsh` entry. The previous floor was 0.1.5-rc.2.
- Built-in icon names now use the host's current export spelling (the `*Regular` weight suffix), dropping the two-generation alias table; with the floor raised there is only one line to serve. A name that cannot be resolved still degrades to plain text.
- The panel blank page's brand mark now uses `FishMark` — the same 36-canvas geometry as the package-root `icon.svg`, inlined — and the earlier 16-canvas `FishGlyph` is gone. One fish, one drawing in the whole repository: changing `icon.svg` means coming back to a single place.
- Removed the in-repo copy of the source project's static site (`legacy-site/`, 27 files) and settled the install instructions on the npm package: this repository now carries the plugin only, with `dsh plugin add dsh-fishpai` as the single entry point.

## [1.0.4] - 2026-10-04

### 新增

- 插件提供包根 `icon.svg`（36×36，渐变描边的侧视鱼），由 `package.json` 顶层 `icon` 字段声明并列入 `files`，插件列表显示鱼排图标。
- 插件列表的显示名与描述提供中英两份（`locale/en.json`、`locale/zh.json` 的 `meta.title` 与 `meta.description`），中文名为「鱼排编辑器」；`package.json` 的 `exports` 与 `files` 包含 `locale/*.json`。

### 变更

- 右侧栏标签页、引导列表、回退标签页的那条鱼改用包根 `icon.svg` 的**同一份图**（36 画板内联渲染，放大 1.3 倍取景）。插件列表的磁贴与侧边栏不再各画一套。
- 面板内部（空白页的品牌行）仍用 16 画板的 `FishGlyph`，颜色走 `currentColor`；它与 `icon.svg` 同轮廓，按 36 ÷ 16 = 2.25 折算（描边 0.89，眼睛 0.72）。

### Added

- The plugin ships `icon.svg` at the package root (36×36, a gradient-outlined side-view fish), declared through the top-level `icon` field in `package.json` and listed in `files`; the plugin list displays the FishPai artwork.
- The plugin list display name and description ship in both languages (`meta.title` and `meta.description` in `locale/en.json` and `locale/zh.json`), with the Chinese name 鱼排编辑器; `exports` and `files` in `package.json` include `locale/*.json`.

### Changed

- The fish in the sidebar tab, the guide list, and the fallback tab now renders the **same artwork** as the package-root `icon.svg` (inlined on the 36-canvas, scaled 1.3× to take up the frame). The plugin-list tile and the sidebar no longer carry two separate drawings.
- Inside the panel (the blank page's brand row) the 16-canvas `FishGlyph` stays, coloured through `currentColor`; it shares its contour with `icon.svg`, derived by 36 ÷ 16 = 2.25 (stroke 0.89, eye radius 0.72).

## [1.0.3] - 2026-09-28

### 变更

- 声明宿主依赖区间 `>=0.1.5-rc.2 <0.3.0-0`（`peerDependencies`，覆盖本插件注入与运行时依赖的七个 `@deepseek-ai/dsh-*` 包）。DSH 0.1.7-rc.1 起的兼容闸按该字段逐条判定插件能否在宿主上加载；本插件在 DSH 0.2.0-rc.1 上安装与加载正常。

### Changed

- Declared the host range `>=0.1.5-rc.2 <0.3.0-0` in `peerDependencies`, covering the seven `@deepseek-ai/dsh-*` packages this plugin injects or requires at runtime. The compatibility gate in dsh 0.1.7-rc.1 and later checks this field entry by entry to decide whether the plugin may load on the host; this plugin installs and loads normally on dsh 0.2.0-rc.1.

## [1.0.2] - 2026-09-25

### 安全

- **复制回退路径先清理再插入**（没有 `ClipboardItem` 的环境）：渲染产物经解析、剥除脚本类容器与事件属性后才插入 WebUI 主文档。该文档与宿主同源，事件属性会在挂载时执行。
- **自定义主题样式值拒绝双引号**：样式值会原样拼进 `style="…"`，双引号可闭合属性并注入任意属性；单引号仍可用。主题色与正文字号共用形态校验，`POST /render` 与文档保存两条写入口采用同一规则。
- **复制与导出产物在清理阶段剥除危险标签与事件属性**：`<script>`、`<style>`、`<iframe>`、`<object>`、`<embed>`、`<link>`、`<meta>`、事件属性与危险协议 URL 一律移除，双击打开导出的 `.html` 时，稿件中的裸 HTML 不执行。
- **外链判定采用「归一化 + 协议白名单」**：`JavaScript:`、`java\tscript:`、实体编码等变体按危险协议处理。
- 代码块的围栏语言串、语言标签与提示卡片标题在拼入产物前转义，畸形语言串不能生成额外 `style` 属性或注入元素。

### 变更

- 「参考资料」脚注的判定改为协议白名单（`http`/`https`/`mailto`）：相对路径（如 `./notes.md`）与 `ftp:`、`tel:` 等不再计入脚注，但仍原样保留在产物里。

### Security

- **The copy fallback path sanitizes before insertion** (environments without `ClipboardItem`): rendered output is parsed, stripped of script-like containers and event attributes, and only then inserted into the WebUI main document. That document is same-origin with the host, so event attributes execute when mounted.
- **Custom theme style values reject double quotes**: a style value is concatenated verbatim into `style="…"`, where a double quote can close the attribute and inject arbitrary attributes; single quotes remain valid. Theme colors and body font size share shape validation across `POST /render` and document saving.
- **Copy and export output strips dangerous tags and event attributes during cleanup**: `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<link>`, `<meta>`, event attributes and dangerous-protocol URLs are removed, so bare HTML in the manuscript does not execute when the exported `.html` is opened by double-clicking.
- **External link detection uses normalization plus a protocol whitelist**: variants such as `JavaScript:`, `java\tscript:`, and entity-encoded forms are handled as dangerous protocols.
- Code block fence language strings, language labels, and prompt card titles are escaped before output composition, so malformed language strings cannot produce extra `style` attributes or inject elements.

### Changed

- The "References" footnote check now uses a protocol whitelist (`http`/`https`/`mailto`): relative paths (such as `./notes.md`) and `ftp:`, `tel:` and the like are no longer counted as footnotes, but they are still kept verbatim in the output.

## [1.0.1] - 2026-09-23

### 修复

- 适配 DSH 0.1.7 的 ui-primitives 图标导出名（尺寸后缀与字重后缀两种形式）：主题图标、下拉箭头与选中勾按「0.1.7 名 → 0.1.5 名」在运行时探测解析，两代宿主共用一份产物。
- 适配 DSH 0.1.7 客户端「Session 多实例」的当前会话解析：0.1.7 读取右侧栏座位的挂载会话，0.1.5 读取会话列表快照；轮询在两代宿主上均能定位当前会话。
- 右侧栏引导页的鱼排入口补上条目 id（0.1.7 起引导条目按 id 标识）。
