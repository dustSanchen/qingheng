# tools/archive/one-off

历史一次性补丁、版本递增与诊断脚本的只读归档，**不要在新流程里执行**。

2026-12-16 P2 治理时从 `tools/one-off/` 整体迁入：939 个文件（938 个历史脚本 + 本说明），
含 880 个 `.mjs`、33 个 `.py`、25 个 `.js`。脚本内容仅更新了内部硬编码路径，执行语义未改。

- `bump-*.mjs` 等：历史版本递增/发布辅助脚本；现行版本只由 `node tools/sync-version.mjs` 同步。
- `*.py`：早期用 Python 直接改写 assets 的补丁（已被 tests 与正规补丁脚本取代）。
- `patch-*.mjs` / `add-*.mjs` / 迁移与实验脚本：记录每一步「改了什么、锚点在哪」，可作变更说明阅读；
  **重复执行会重复插入内容**，只应作为历史参考。
- `show-*` / `find-*` / `inspect-*` / `audit-*` / `verify-*` / `extract*` / `dedup*` 等：当时用于定位锚点、
  检查重复 id、测量版式与还原误插入内容的临时脚本，不是现役审计入口。
- 共用补丁库已同步归档到 `tools/archive/lib/patch.mjs`；归档脚本里的 `../lib/patch.mjs` 相对引用保持可解析。

现役工具在 `tools/` 顶层：构建/装配 `assemble-app.ps1`、`build.ps1`、`dev-loop.ps1`、
`sync-version.mjs`、`build-food-library.mjs`、`build-anchors.mjs`；校验/审计 `check-architecture.mjs`、
`test-all.mjs`、`verify-all.ps1`、`verify-training-library.mjs`、`aesthetic-audit.mjs`、
`entry-budget-audit.mjs`、`ai-flavor-audit.mjs`、`preflight.mjs`；设备 `device.mjs`；发布 `publish-pages.ps1`。
日常验证请用 `node tools/test-all.mjs` 或 `tools\verify-all.ps1`。
