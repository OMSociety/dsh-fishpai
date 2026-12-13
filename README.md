<p align="center"><strong>中文</strong> • <a href="README_en.md">English</a></p>

<div align="center">
<h1><img src="https://raw.githubusercontent.com/OMSociety/dsh-fishpai/main/docs/logo.png" width="192" alt="鱼排 FishPai"><br>鱼排编辑器 FishPai</h1>

  <p>公众号排版工作台，长在 DeepSeek Harness 的右侧栏里。</p>
  <p>人在侧栏改字、加批注与占位；模型用<strong>块级 diff</strong> 看懂你改了什么、想要什么；成品可复制粘贴进公众号编辑器，也可导出自包含 HTML。</p>

  <p>
    <a href="https://github.com/OMSociety/dsh-fishpai/releases"><img src="https://img.shields.io/github/v/tag/OMSociety/dsh-fishpai?label=version&color=4f6ef7" alt="Version"></a>
    <a href="https://github.com/deepseek-ai/dsh"><img src="https://img.shields.io/badge/DSH-DeepSeek%20Harness-4D6BFE" alt="DSH"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/OMSociety/dsh-fishpai?color=4f6ef7" alt="License"></a>
    <a href="https://github.com/OMSociety/dsh-fishpai/stargazers"><img src="https://img.shields.io/github/stars/OMSociety/dsh-fishpai?color=4f6ef7" alt="Stars"></a>
    <a href="https://github.com/OMSociety/dsh-fishpai/issues"><img src="https://img.shields.io/github/issues/OMSociety/dsh-fishpai?color=4f6ef7" alt="Issues"></a>
  </p>

<a href="#这是什么">这是什么</a> • <a href="#效果">效果</a> • <a href="#安装方式">安装方式</a> • <a href="#模型工具">模型工具</a> • <a href="#面板快捷键">面板快捷键</a> • <a href="#开发">开发</a> • <a href="#许可证与作者">许可证与作者</a>
</div>

## 这是什么

**鱼排编辑器**是面向微信公众号的**排版与改稿工具**。写作、样式调整和交互组件都在同一个专业画布里完成，复制到公众号编辑器即可得到成品。

它同时支持**人与模型协同改稿**：双方围绕同一篇文档工作，人的手改与批注、模型的修改与建议，都能清晰衔接。

快速模式使用本仓库维护的渲染内核与主题；专业模式提供文档级画布规格、语义组件与自由 HTML / SVG 创作区。署名与许可链条见 [`NOTICE.md`](NOTICE.md)。

## 效果

<table>
<tr>
<td width="64%" align="center"><img src="https://raw.githubusercontent.com/OMSociety/dsh-fishpai/main/docs/panel-preview.png" alt="鱼排编辑器专业模式：公众号预览、组件排版与文档辅助栏" width="540"></td>
<td width="36%" align="center"><a href="https://raw.githubusercontent.com/OMSociety/dsh-fishpai/main/docs/wechat-fishpai.png"><img src="https://raw.githubusercontent.com/OMSociety/dsh-fishpai/main/docs/wechat-fishpai.png" alt="发布到公众号后的实机效果" width="235"></a></td>
</tr>
<tr>
<td align="center">鱼排编辑器工作台预览</td>
<td align="center">产出文章的微信实机截图</td>
</tr>
</table>

## 安装方式

鱼排 `2.3.0` 仅支持 DSH `0.3.0-rc.1`。请以宿主所有者身份打开右侧栏中的「鱼排编辑器」。

**从 npm 安装**

```powershell
# 先停掉正在运行的 DSH（运行中的服务会锁住依赖，装完再起）
dsh plugin --profile <profile> add "dsh-fishpai"
```

桌面版把 `<profile>` 替换为 `desktop`；其他环境填写实际使用的 profile 名称。

> 安装后刷新 DSH 页面，在右侧栏打开「鱼排编辑器」。模型调用 `fishpai_open` 时也会自动打开。

**装完怎么用**

1. 让模型 `fishpai_open` 打开一篇 Markdown → 右侧栏应**自动弹出**鱼排并显示正文与预览
2. 在面板里打字 → 预览跟着变；选中文字按 `Ctrl/⌘+B` → 变成 `**加粗**`，`Ctrl+Z` 能撤销
3. 截图后 `Ctrl/⌘+V` → 正文出现 `![](assets/…)`，预览里能看到图，文档同级多出 `assets/` 目录
4. 光标放在某段上点「＋批注」写一句要求，再到正文里写一行 `<!-- 鱼排: 这里补个过渡 -->`
5. 让模型 `fishpai_read` → 它应当说出**你改了哪一块、批注要求什么、占位在哪一行**
6. 让模型 `fishpai_write`（`mode: "patch"`）→ 只有那块变了，你其它改动原样保留
7. 点「复制到剪贴板」→ 粘进公众号编辑器，版式正确（标题 / 列表 / 引用 / 表格 / 信息卡片）
8. 微信编辑器弹出「内容结构检测」时，点**「继续插入」**即可——它对 SVG 包裹层的 `line-height:0` 报「行高异常」，这是 SVG 排版的正常写法，不影响正文阅读

> **提示**：微信的 HTML 清洗比浏览器严格。实测会把 `:::raw` 里的 `<div>` 转成不带内联样式的 `<p>`（字号、颜色等随样式一起丢失），也会剥离 SVG `<image>` 的 `href`。因此 raw 区块请使用 `<section>` / `<p>` / `<span>` / `<table>` / `<svg>` 并写内联样式，SVG 图形用 `path` / `rect` 等形状直绘。需要顶到页面左右边缘的内容用 `:::full_bleed`，不要手写固定负外边距；全幅容器靠 `max-width:none !important` 对抗微信临时预览的高优先级限宽。表格单元格先写 `border:0`，再保留指定边线。需要固定造型的 SVG 展示字转成带 `aria-label` 的矢量路径，不依赖手机字体。含手写 raw 的复制或导出候选，可用 `fishpai_lint` 检查发布形态。`expand` / `swap` 的折叠态可以正常显示；点击展开依赖 SMIL 动画，请在目标账号上实测后再依赖。需要严格一致的场景，把补充内容写成普通段落或 `:::raw` 静态结构。

## 模型工具

调用 `fishpai` 技能后，只有当前 Agent 会获得以下工具。恢复会话时，如果最近一次模型请求里列出了鱼排工具，宿主会恢复整组工具；否则请重新调用技能。右侧栏可直接打开。

挂载插件和展开工具都不会创建 `.fishpai/`。工具执行失败时，DSH 会标记失败，直接调用 `execute()` 的程序需捕获异常。`fishpai_lint` 查出排版问题仍正常返回检查报告。

| 工具 | 作用 | 关键参数 |
|---|---|---|
| `fishpai_open` | 打开 / 新建文档，并在右侧栏弹出面板 | `path`（可省扩展名，自动补 `.md`）、`markdown`（新建时写正文）、`theme`、`professional_spec`（专业画布持久规格） |
| `fishpai_read` | **改稿前必做**：读块级 diff、批注、占位、图片提醒与块 id，返回 `doc_key`、`base_revision`、`read_token` | `doc_key`、`include` |
| `fishpai_write` | 按同一次读取的文档与版本改稿；优先按块改 | `read_token`、`base_revision`（均必填）、`doc_key`（省略则写回读过的文档）、`mode`（`patch` / `replace`）、`patches[{block_id 或 block_index, op, markdown}]` |
| `fishpai_render` | 导出可粘贴 / 归档的自包含 HTML（本地图片内嵌 base64） | `out_path`（可省扩展名）、`theme`、`theme_spec`（仅 `'quick'` 快速目标的临时自定义主题，不落盘）、`target`（`'professional'` 专业默认 / `'quick'` 快速）、`professional_spec`（在文档规格上逐项覆盖，仅本次有效）、`snippetId`（装配页头页尾片段）、`publish`（`false` = 预览原样形态）、`embed_images` |
| `fishpai_import` | 从公众号 URL、粘贴 HTML 或工作区 HTML 导入为新专业文档；raw 保真、保守提升、素材本地化，附结构 / 规格 / lint 报告 | `url` / `html` / `path`（三选一）、`out_path`（必须是不存在的 `.md`） |
| `fishpai_theme` | 用户级**「命名主题库」**（多套，`set` / `show` / `clear` / `list`）：模型在某套内置主题上只覆盖想改的槽位，存为 `custom:<id>` 命名主题 | `action`、`theme_id`、`theme_spec` |
| `fishpai_snippets` | 页头页尾片段库：预览确认后入库，渲染时按名装配 | `action`、`name`、`headerHtml` / `footerHtml` / `footerImg`、`footerAnchors`、`pending_id`、`confirm` |
| `fishpai_lint` | 微信约束检查：全内联、禁用标签 / 属性、position、CSS 变量、grid、文本包裹、正文对比度、全幅限宽与表格默认边框 | `html` |

模型的标准动作顺序是 **`open` → 等你改 → `read` → `write` → 你点复制**；技能 `fishpai`
（随插件注册）里写明了这套纪律与排版口径，模型会在需要时自己读。

### 如何处理冲突和导出结果

- 模型写稿时原样传回同次读取的 `read_token` 和 `base_revision`。切换面板文档不会改变写入对象；若正文在外部编辑器或面板里已改，请重读后合并。面板保存、恢复历史也核对操作时所见的版本。文档设置先校验，再保存正文。
- 导出会新建文件。同名 HTML 已存在时，实际文件名依次取 `文章-2.html`、`文章-3.html`。默认内嵌要求图片齐全；失败时根据报告补齐素材后再导出。若要保留引用，显式设 `embed_images:false`，交付时一并提供图片，并核对报告中的内嵌数与引用数。
- 导入保留段首的字面标记；特殊编号与嵌套列表保留为 raw HTML。公开文章网页抓取的 15 秒总时限包含域名解析、重定向和正文读取。页头页尾片段从预览到确认之间若同名记录有变，请重新预览并确认。

## 面板快捷键

| 快捷键 | 作用 | 快捷键 | 作用 |
|---|---|---|---|
| `Ctrl/⌘ + B` | 加粗 | `Ctrl/⌘ + Alt + 1/2/3` | 一级 / 二级 / 三级标题 |
| `Ctrl/⌘ + I` | 斜体 | `Ctrl/⌘ + Alt + 0` | 正文（去掉标题） |
| `Ctrl/⌘ + E` | 行内代码 | `Ctrl/⌘ + Shift + .` | 引用 |
| `Ctrl/⌘ + K` | 链接 | `Ctrl/⌘ + Shift + 8` / `+ 7` | 无序 / 有序列表 |
| `Ctrl/⌘ + Shift + X` | 删除线 | `Tab` / `Shift + Tab` | 缩进 / 反缩进 |
| `Ctrl/⌘ + S` | 保存 | `Ctrl/⌘ + Shift + C` | 复制到剪贴板 |
| `Ctrl/⌘ + V` | 粘贴图片（或拖进来） | `Ctrl/⌘ + Enter` | 添加批注（在批注框里） |

编辑器右上角的「快捷键」按钮里就是这份表（Mac 显示 `⌘`、Windows 显示 `Ctrl`）。

## 数据放在哪

| 位置 | 内容 | 说明 |
|---|---|---|
| 你指定的 `.md` | 文档正文 | 普通 Markdown，任何编辑器都能改；鱼排不往正文里塞标记 |
| `.fishpai/docs/` | 没指定路径时新建的文档 | `fishpai_open` 省略 `path` 就落在这里，按标题命名 |
| `<文档同级>/assets/` | 粘贴或导入的图片 | 相对路径引用（`assets/xxx.png`），文档搬走图也跟着走 |
| `.fishpai/state/` | revision、baseline、批注与文档渲染状态 | 按文档路径哈希命名；删掉会丢批注、历史与「模型上次写入的基线」（正文不动，但模型暂时看不出你改了什么） |
| `.fishpai/history/` | 最近历史快照（最多 50 份） | 在面板「历史」抽屉中恢复；用于比较人工修改的模型基线独立保留 |
| 用户级存储（`storageDomain`） | 命名主题库、页头页尾片段库 | 跨工作目录、跨重启持久；命名主题为 `custom:<id>` |
| `.fishpai/.gitignore` | 忽略 `state/`、`history/` | 插件自建，只追加缺失的行（你写的改动一字不动）；正文与图片是否入库由你自己决定 |

## 开发

```powershell
npm install        # 安装运行与开发依赖
npm test           # 全量回归：golden + 站点对照 + 块/diff/批注/补丁 + 宿主红线 + 微信兼容层 + 主题规格 + 主题图标内联核对 + bundle + 快捷键 + 挂载 + 客户端 store 时序 + 接口层（api）
npm run typecheck  # 客户端 TSX 类型检查
npm run build      # 重新打包 lib/client.js（改完客户端必须跑，并提交产物）
npm run build:preview  # 用正式面板与 fixture 重建 README 预览，并在 Chrome 验收展开交互
npm run check:build  # 确认 lib/ 无漂移
npm run check:pack   # 核对 npm 发布物清单
node scripts/regen-golden.mjs --check  # 确认渲染快照可复现
```

目录与「改东西去哪」：

```
plugin/index.mjs        宿主入口：注册工具 + /fishpai/api 路由 + fishpai 技能
plugin/core/            渲染与解析核心：runtime / markdown / render / diff / notes / patch / theme-info / theme-spec / snippets / wechat-lint / professional/；HTML 导入解析器用 cheerio
plugin/host/            宿主侧：工具契约、HTTP 路由、文档存储、图片、命名主题与 storageDomain 封装
plugin/vendor/          内置主题 themes.js + markdown-it 14.1.0 + highlight.js 11.9.0 + hljs-map.json
client/                 客户端源码（TSX → esbuild 打成 lib/client.js）
lib/client.js           客户端 bundle（入库；dsh plugin add 不做构建）
scripts/preview/        正式 README 面板预览入口与确定性 fixture
docs/preview/           自包含面板 HTML 与接口数据
skills/fishpai/         鱼排技能：教模型怎么选主题、怎么按块改稿
test/                   golden、站点对照、块/diff/批注/补丁、宿主红线、微信兼容层、主题规格、主题图标内联核对、bundle 形态、快捷键、真实 Cordis 挂载、客户端 store 时序、接口层（api）
```

用微信官方校验器复验（需要本机 Chrome，不进依赖）：

```powershell
git clone --depth 1 https://github.com/wechatjs/verify-article-structure-spec "$env:TEMP\was"
cd "$env:TEMP\was\cli"; $env:PUPPETEER_SKIP_DOWNLOAD='true'; npm install
$env:PUPPETEER_EXECUTABLE_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe'
$article = 'D:\path\article.html'                  # 换成实际导出路径
npx tsx src/index.ts $article --json                # isValid: true 即通过
```

Bash / zsh 使用实际路径作为普通参数：

```bash
npx tsx src/index.ts /path/to/article.html --json
```

## 支持与致谢

- 如果这个插件对你有帮助，欢迎点亮 Star，有问题和建议请提交 [Issue](https://github.com/OMSociety/dsh-fishpai/issues) 或 [Pull Request](https://github.com/OMSociety/dsh-fishpai/pulls)；动手前请读 [`CONTRIBUTING.md`](CONTRIBUTING.md)，安全相关问题走 [`SECURITY.md`](SECURITY.md) 的私密渠道。

- [MoPai 墨排 / mopai-markdown](https://github.com/ye4wzp/mopai-markdown)（MIT）：快速管线的早期设计参考
- [markdown-it](https://github.com/markdown-it/markdown-it)（MIT）与 [highlight.js](https://github.com/highlightjs/highlight.js)（BSD-3-Clause）：随包内嵌的 vendor 资产
- [cheerio](https://cheerio.js.org/)（MIT）：导入现有文章时的 HTML 解析与语义分块
- [DeepSeek Harness](https://github.com/deepseek-ai/dsh)：插件、右侧栏与技能的宿主

## 许可证与作者

本项目以 [MIT 许可证](LICENSE)发布，由 [@OMSociety](https://github.com/OMSociety) 维护。第三方组件的许可与署名见 [`NOTICE.md`](NOTICE.md)。
