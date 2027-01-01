# tools · 现役入口与归档边界

轻衡为单 Activity + WebView 的零 Gradle 项目。本目录顶层只放当前仍会使用的构建/生成、校验/审计/测试与设备工具；历史一次性补丁已归档，不再作为现役入口。

## 构建与生成

| 入口 | 用途 |
| --- | --- |
| `tools/assemble-app.ps1` | 把 `app/src/fragments/*.fragment.js` 拼成 `assets/app.js`，并把 `app/src/styles/*.css` 按名拼成 `assets/styles.css`；两份生成物均禁止手改 |
| `build.ps1`（仓库根） | 自带 JDK/Android build-tools 直接 `javac + d8 + aapt2 + apksigner` 打包 APK（默认版本 1.5.97 / 597），结束自动同步 README 的版本与 APK 体积徽章 |
| `tools/sync-version.mjs` | 唯一版本同步入口，对齐源码、`build.ps1` 与测试字面量；禁止手改版本号 |
| `tools/dev-loop.ps1` | 同步版本 → 构建 → 测试 → 装机 → smoke 的开发循环 |
| `tools/build-anchors.mjs` | 从估算锚点源生成 `app/src/main/assets/anchors.js` |
| `tools/build-food-library.mjs` | 用 USDA catalogue + `tools/food-models.template.js` 生成 `assets/food-models.js`；需 USDA CSV 或 `USDA_CSV_DIR` |
| `tools/import-cn-food-composition.mjs` | 从社区转录的《中国食物成分表》第6版 JSON 目录过滤生成 `tools/cn-food-catalogue.json`；需先下载到 `build/cn-food/`（见脚本头部），产物由 `build-food-library.mjs` 编译进 `food-models.js` |
| `tools/cn-food-catalogue.json` | 已过滤的中国食物成分表条目（foodCode/名称/分类/每100g 四值），供 `build-food-library.mjs` 读取 |
| `tools/food-models.template.js` | 食品库与 `calibrateDraft` 的唯一手改模板；不要直接改生成物 |
| `tools/usda-catalogue.json` | 生成食材条目的来源目录（fdc_id、别名、基准、份量） |
| `tools/usda-ingredients.resolved.json` | 生成器解析 USDA 后的中间清单 |
| `tools/build-vendor.mjs` | 重建 `assets/motion.min.js` 并做哈希/预算校验 |
| `tools/desktop-app.mjs`（根目录 `轻衡电脑版.cmd` 启动） | 电脑本地版：只读托管 `app/src/main/assets`、仅监听 127.0.0.1，用独立 Chrome/Edge 应用窗口打开；数据落 `.browser-profile/`（已忽略）；无构建步骤、无第三方依赖；`--no-open` 只起服务不拉窗口 |

## 校验、审计、测试与设备

| 入口 | 用途 |
| --- | --- |
| `tools/test-all.mjs` | 架构体检 + 13 个测试套件（断言数以实际运行输出为准） |
| `tools/check-architecture.mjs` | 片段分层编号、`*-domain` 零 DOM、app.js 与片段一致、无 DOM 下 `window.QH` 可执行 |
| `tools/verify-all.ps1` | 测试 + 构建 + 打包校验 + 电脑版冒烟（不碰手机设备；`-SkipBuild` / `-SkipDesktopSmoke` 可跳过） |
| `tools/verify-training-library.mjs` | 训练知识库 schema、引用、模板与目录校验 |
| `tools/preflight.mjs` | 开工前形状/工具/adb/测试/版本体检 |
| `tools/aesthetic-audit.mjs` | 审美静态审计：只报告不修改 |
| `tools/entry-budget-audit.mjs` | 同动作入口预算与每页卡片预算：只报告，WARN 不阻断 |
| `tools/ai-flavor-audit.mjs` | 「AI 味」静态审计：装饰渐变、阴影、大圆角、chip/tag、模糊、营销词；只报告 |
| `tools/device.mjs` | adb 截图、坐标换算与 `smoke`（版本 + JS errors + 截图） |
| `tools/desktop-smoke.mjs` | 电脑版冒烟：Node 起 `desktop-app.mjs`（`--no-open`），用本机 Chrome/Edge headless + CDP 自动走查食品查询弹窗、本地估算预览、来源摘要与「记住菜品」prefs 恢复，截图存 `build/desktop-smoke-*.png`；零依赖 |
| `tools/eval-vision-log.mjs` | 离线统计 `vision-eval.jsonl`：按 config_tag 与 sample_type（dish/label/combo）分组输出热量/脂肪/克重偏差、有符号方向、锚点命中均值等；真机识图后在「我的 → 数据与关于」导出日志再运行 |
| `tools/publish-pages.ps1` | 刷新 gh-pages 展示页；仅在明确发布时手动执行，不自动推送 master |

## 素材与内容辅助

`art-brand-*.py`、`art-light-ledger.py`：品牌/账本视觉资产生成；
`asr.py`、`bili_asr_batch.py`、`fetch_whisper_model.py`：本地音频转写辅助。
它们不参与 APK 构建、测试与审计链路，按需手动调用。

## 历史归档（只读，不执行）

`tools/archive/one-off/`：2026-12-16 P2 从旧 `tools/one-off/` 整体迁入的 **939 个文件**（938 个历史脚本 + 归档说明），含 880 `.mjs`、33 `.py`、25 `.js`：

- `bump-*.mjs` 等 108 个版本递增/发布辅助脚本；
- `patch-* / add-* / 迁移 / 实验调整` 等 364 个历史改写脚本；
- `show-* / find-* / inspect-* / extract* / 审计验证` 等 346 个只读诊断、测量与一次性校验脚本；
- 其他 120 个历史实验/辅助脚本。

这些脚本记录了当时的改动锚点与排查过程，可作为历史资料阅读；**不要在新流程里执行，重复执行可能重复插入内容或改坏当前源码**。归档脚本内部硬编码的旧路径已更新为 `tools/archive/one-off/`，内部历史引用保持可查。

`tools/archive/lib/patch.mjs`：历史一次性补丁共用的 CRLF/锚点/幂等辅助库，随 one-off 同步归档；归档脚本里的 `../lib/patch.mjs` 相对引用仍可解析。

现行 `tools/` 顶层不再保留 `one-off/` 或 `lib/`。版本递增只用 `node tools/sync-version.mjs`；日常验证只用 `node tools/test-all.mjs` 或 `tools\verify-all.ps1`。

Remotes: `localmirror`（bare mirror）与 `source`（私有 GitHub）承接全量历史；`public` 镜像 master，`publish-pages.ps1` 刷新其 gh-pages。`backups/` 与 `.signing/` 不入版本控制。
