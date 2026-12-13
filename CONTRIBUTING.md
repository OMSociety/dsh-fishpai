# 参与开发

鱼排（FishPai）是 DSH 插件：宿主侧（Node）与客户端侧（浏览器）两半在同一个包里。
改动前请先读 [`AGENTS.md`](AGENTS.md)——其中的硬约束必须遵守，尤其是渲染字节级一致、
Markdown 管线的 8 个兼容性约束不许"修好"、以及"绝不静默覆盖人的手改"。

## 本地跑起来

开发用 Node 22（与 CI 一致）和 npm。运行时由 DSH 宿主提供 Node 和必需的 peer 依赖 `@deepseek-ai/dsh-tools`，`@deepseek-ai/dsh-storage-domain` 为可选 peer 依赖。

插件有两个运行时依赖：`cheerio@1.2.0` 负责解析导入的文章；`playwright-core` 调用本机浏览器，为 `fishpai_render` 生成审稿截图，也用于构建 README 预览。安装插件不会下载浏览器。

```powershell
npm install
npm test             # 全量回归（golden + 核心单测 + 宿主红线 + 客户端时序）
npm run typecheck    # 客户端 TSX 类型检查
npm run build        # 改过 client/ 就必须跑，并把 lib/client.js 一起提交
npm run check:build  # 确认 lib/ 与源码同步
npm run check:pack   # 核对 npm 发布物清单
```

CI（`.github/workflows/ci.yml`）在 Ubuntu 与 Windows 上运行 `npm ci`，随后执行 `npm test`、`npm run typecheck`、
`npm run check:build`、`npm run check:pack`。改过 `client/` 时，把重新生成的 `lib/client.js` 一起提交。

## 提 PR 的硬要求

1. **`npm test` / `npm run typecheck` / `npm run check:build` / `npm run check:pack` 四条全绿**。
2. **改过 `client/` 就必须提交重新构建的 `lib/client.js`**：`dsh plugin add` 不做构建，
   产物不同步 = 用户装到的还是旧界面。
3. **不要为了让测试变绿去动 `test/golden/**`**。golden 只能用 `npm run test:golden:regen`
   重生成，而且要在 PR 里说清"渲染行为为什么变了"（硬约束 1）。
4. **新增依赖前先看许可**（硬约束 3）：GPL、无证、MPL 一律不进。
5. **宿主工具用 raw JSON-Schema 注册**，不要 `import { defineTool }`（见 `AGENTS.md` 架构边界）。
6. **版本号与 CHANGELOG 属于同一次发布**：PR 里不要顺手改 `package.json` 的 `version`，发版单独走一次提交。发布前核对版本号、CHANGELOG 与 npm 包内容，全量验收通过后在最终发布提交上创建 annotated tag（例如 `git tag -a v2.0.0 -m "v2.0.0"`），推送提交与 tag，再由维护者执行 `npm publish`，并用该版本 CHANGELOG 的中英条目创建 GitHub Release。

## 改渲染内核时

`plugin/core/` 的渲染与文档处理保持纯函数；仅 `plugin/core/import/` 使用 `cheerio`，其余 core 模块无运行时 npm 依赖。`plugin/vendor/` 是数据（内置主题定义与两个压缩库）。
"预览看起来不对"绝大多数不是内核 bug——预览与发布是两条渲染路径，
判据见 `AGENTS.md` 硬约束 17。

## 安全问题

不要开公开 issue，走 [`SECURITY.md`](SECURITY.md) 里的私密渠道。
