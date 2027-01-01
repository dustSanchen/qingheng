# AGENTS.md · 轻衡（health-android）

Android 本地优先的健康记录 app：单 Activity + WebView，无服务端、无账号、无云同步。
包名 `cn.qingheng.health`。本文件是**工具与路径的权威说明**，动手前先读它，能省掉一半试错。

## 整体框架（2026-12-16 核对）

- **前端**：`app/src/fragments/` 40 个编号片段拼成 `app/src/main/assets/app.js`（单 IIFE）；入口页 `assets/index.html`，样式由 `app/src/styles/*.css`（9个有序分层源）拼成 `assets/styles.css`，双皮肤 `paper/ledger`，模块走 `QH.define`。领域片段 `42-diet-domain` / `55-training-domain` 零 DOM；训练回答解析/存取契约在 `81-ai-training-contract`（`QH.define('aiTraining')`）；训练概览与容量周表在 `69-training-overview`（`QH.define('trainingOverview')`）；餐食历史/今日时间线/常吃的一餐渲染在 `46-diet-history`（`QH.define('dietHistory')`）；照片元数据/口语时间与视觉识读统一校验在 `06-head-photo-vision`（`QH.define('photoVision')`）。
- **原生 Java**：`MainActivity`（WebView 宿主/状态/API 路由/导出导入）+ `bridge/*`；`AlarmScheduler/AlarmReceiver/BootReceiver/PushService/PushNotify` 每日提醒；`ChatCompletion/DeepSeekWebSearch/OpenFoodFacts/WebSearch` 可选外部 AI；`SecretStore`（Keystore）；`SyncDatabase`（SQLite 镜像）；`HealthConnectSync`；`ai/Prompts`；`store/NutritionMath、RecordMath、DraftStore`；`export/MarkdownExporter`；`AdviceText`、`PublicError`。
- **数据与知识库**：`state.json` + SQLite 镜像保存记录；`assets/training-principles.js` 为本地训练知识库（v2026-12-19.1，18 来源、105 规则、6 模板、33 动作目录、`evidencePolicy` 仅内部使用，含 `jointStress`/`substitutes` 闭环图谱与 `mesocycleDefaults`）；`food-models.js/anchors.js/calc.js` 为本地营养估算/计算。
- **构建与质量**：`build.ps1` 用仓库自带 JDK/Android build-tools 直接 `javac + d8 + aapt2 + apksigner`，无 Gradle/第三方运行时依赖；`tools/test-all.mjs` 跑架构体检 + 13 套件；`tools/verify-training-library.mjs` 校验知识库；`tools/dev-loop.ps1` 同步版本→构建→装机；`tools/publish-pages.ps1` 刷新展示页。`tools/README.md` 是现役工具权威清单；2026-12-16 P2 已把旧 `tools/one-off/` 整体归档到 `tools/archive/one-off/`（939 文件只读参考，不执行），共用 `tools/lib/patch.mjs` 移至 `tools/archive/lib/patch.mjs`；现役 `tools/` 顶层不再有 `one-off/` 或 `lib/`，新工具不得再回填历史补丁目录。

## 权威路径（不要猜）

| 东西 | 真实路径 | 常见错误写法 |
|---|---|---|
| 逻辑源码（片段） | `app/src/fragments/*.fragment.js` | ~~`app/src/main/assets/fragments`~~（不存在） |
| 生成物 | `app/src/main/assets/app.js` | 手改它（**禁止**，由 assemble 生成） |
| 样式源 | `app/src/styles/*.css`（按文件名顺序拼装） | 直接改生成物 `app/src/main/assets/styles.css` |
| 样式生成物 | `app/src/main/assets/styles.css` | 手改生成物；应改源后运行 `tools\assemble-app.ps1` |
| 结构 | `app/src/main/assets/index.html` | — |
| 测试 | `tests/*.test.mjs`、`tools/test-all.mjs` | — |
| 装机/截图 | `tools/device.mjs`、`tools/dev-loop.ps1` | — |
| 打包 | `tools/assemble-app.ps1` | — |
| 设计文档 | `docs/design/` | — |

## 命令清单

```powershell
# 开工第一步：形状/工具/adb/测试/版本 一次校验（--fast 跳过测试）
node tools/preflight.mjs

# 审美静态审计（改完样式跑一次；含棘轮基线，只减不增，超基线 exit 1）
node tools/aesthetic-audit.mjs

# 文档口径体检（核对 README/AGENTS 的版本、片段数、套件数、训练库版本与代码一致）
node tools/check-docs.mjs

# 入口预算审计（同动作可点入口 ≤2只报WARN；每页卡片 ≤8，超限退出码1阻断）
node tools/entry-budget-audit.mjs

# 全量测试（13 个套件，必须全绿；会先跑架构体检）
node tools/test-all.mjs

# 架构边境体检（分层编号 / 领域层零 DOM / window.QH 在无 DOM 环境可执行）
node tools/check-architecture.mjs

# 训练知识库 schema/引用校验（schemaVersion、topics、6 模板、33 动作目录、替代链/关节标签、evidencePolicy）
node tools/verify-training-library.mjs

# 片段 → app.js
tools\assemble-app.ps1

# 装机（版本号 +1；版本同步由 dev-loop 第一步完成，不要手改版本字面量）
tools\dev-loop.ps1 -Version <版本号> -VersionCode <versionCode> -SkipBackup

# 设备交互（adb 在 PATH；或用 toolchain\platform-tools\adb.exe）
adb devices
node tools/device.mjs tap <x> <y>          # 设备像素
node tools/device.mjs tap <x> <y> --preview # 截图预览像素（877x1904）换算
node tools/device.mjs shot build\xxx.png
adb shell dumpsys package cn.qingheng.health | Select-String 'versionName'
```

## 工具陷阱（踩过的）

1. **别给 `rg` 传 PowerShell 通配符**。`rg ... app\src\fragments\*.fragment.js` 会把 `*` 当字面量，
   报 `os error 123`。正确：`rg -n "pattern" app/src/fragments -g '*.fragment.js'`。
2. **别把多个 `&` 命令 + 管道塞进一行**。`& node ...; & .\toolchain\...\adb.exe shell ... | Select-String`
   在某些 PowerShell 包装下会把 exe 当文本读出来（满屏 `MZx`）。拆成多条命令，或只用 `adb`（PATH 里就有），
   或先 `adb ... > build\tmp.txt` 再 grep。
3. **`--preview` 只接受预览像素**（≤877x1904）。设备像素 348,2320 配 `--preview` 会被脚本拒绝，
   这是**正确行为**，不是 bug。
4. **三个远端，源码与发行分开（2026-11-19 起）**：`.gitignore` 排除 toolchain/dist/build/backups/artifacts/downloads/.signing；签名密钥绝不入库。每轮改动在 assemble + `node tools/test-all.mjs` 全绿后提交一次，消息格式 `轻衡 <版本>：<摘要>`（中文，用 `git commit -F <文件>` 避免 cmd 转码）。
   - `localmirror` = `C:\qingheng-remote\qingheng.git`（C 盘 bare，全量备份）；`source` = GitHub 私有 `dustSanchen/qingheng-source`（全量备份）；`public` = GitHub 公开 `dustSanchen/qingheng`（源码公开，master 与本地一致）。三个远端都收全量 master：`git push localmirror master` + `git push source master` + `git push public master`。
   - 展示页：`tools\publish-pages.ps1 -Message "<摘要>"` 只刷新 `gh-pages` 分支（site/index.html），不动 master。
   - 发版：`dev-loop` 构建装机 → 推送三个远端 → `publish-pages.ps1` 刷新展示页 → Release 上传 `dist\qingheng-<版本>.apk`。
   - 权限边界：源码公开 + 许可禁止转售/再分发，安装包走 Release；`HealthConnectSync` 自 1.5.08 起作为可选只读手表同步保留（已兼容 Android 14+ 权限说明别名），拒绝授权不影响本地记录。
   - OneDrive `qingheng-backup/` 的 bundle 与密钥副本为云冷备。回滚优先 `git checkout -- <文件>` / `git revert`；`backups/auto-*` 快照与文件旁 `.bak-rNN` 降级为补充手段。

## 已装护栏（2026-10-29，防复发）

这几类问题已经发生过不止一次，现在由工具兜底，别再靠记忆：

1. **版本号漂移**（关于页写 1.1.71、装机是 1.1.91）。现在 `dev-loop.ps1` 第一步就是
   `node tools/sync-version.mjs <版本> <versionCode>`，一次对齐三处：`70-rest.fragment.js` 的
   `APP_VERSION`、`build.ps1` 的默认 `$Version/$VersionCode`、`tests/suite-food.test.mjs` 里的版本字面量。
   **不要手改版本号**，只跑 `dev-loop -Version X -VersionCode N`。
   版本号形如 `1.2.06`：patch 两位补零，逢百进一（1.2.99 → 1.3.00）；versionCode 由脚本按
   `minor*100 + patch` 派生，不用手算。
2. **`.bak` 备份被打进 APK**（体积 467 KB → 668 KB）。`build.ps1` 现在先把 assets 复制到
   `build/assets-stage` 并排除 `*.bak/.tmp`（含 `-rNN` 这类后缀）再交给 aapt2；打包 guard 的正则也覆盖了后缀。
   备份请放 `backups/`，不要留在 `app/src/main/assets`。
3. **报告里写「已完成」但其实没做**。规矩：总结里每条「已完成」都必须能指向一次具体的工具调用或一个文件证据；
   写总结前对着待办逐项核对，不拿「我打算做」的记忆冒充「我已经做」。
4. **`.ps1` 工具必须存成 UTF-8 带 BOM**（2026-11-18）。`dev-loop.ps1` 曾是无 BOM 的 UTF-8，Windows PowerShell
   按系统 ANSI（GBK）解码，一行中文注释把紧随其后的 `if ($Version -match ...)` 并进注释，`$VersionCode` 恒为 0，
   「version sync」静默空转（0.0s、无输出）——于是出现「装机 1.3.91 / 关于页 1.3.90」。改 .ps1 后先
   `powershell -NoProfile -Command "[System.Management.Automation.Language.Parser]::ParseFile(...)"` 或直接跑
   `dev-loop -Version X -SkipBuild -SkipInstall -SkipTests`，确认它打印了 `version synced to X/Y`。
   注：`Edit/Write` 工具会重写字并**丢掉 BOM**，改完 `.ps1` 立刻用
   `[System.IO.File]::WriteAllText($p,$text,(New-Object System.Text.UTF8Encoding($true)))` 补回，否则一跑就报
   `Exception calling "IndexOf" ... Parameter name: array` 这类「变量莫名是 null」的错。
5. **模块越界**（2026-11-24 起）。片段拼进同一个 IIFE 后任何一片都能摸别人的 DOM/state；现在
   `tools/check-architecture.mjs` 兜底：片段编号必须落在分层带宽、`*-domain.fragment.js` 出现 `document.` /
   `querySelector` / `innerHTML` 等直接 exit 1、app.js 与片段必须逐字节一致、`window.QH` 必须在无 DOM 的 vm 里
   跑通，并启用单片段双水位（软水位 1,000 行 WARN、硬水位 1,500 行）。`test-all` 每次先跑它。存量 5 个编号越界片段已于 2026-12-19 归位，仅保留 `99-boot.fragment.js` 作为收尾 IIFE 例外。

## 双皮肤约束

- 两套皮肤：`paper`（暖纸感、衬线标题）与 `ledger`（数据优先、无衬线标题）。
- 账本改动**只能**写在 `[data-skin="ledger"]` 作用域或账本专属 token 下，不得回流纸感。
- 线看起来「粗」先归因：宽度 / 颜色 / 叠加（描边+阴影+伪元素）；1x 屏 1px 已是物理最小。

## 硬约束

- `app.js` 是生成物，永远不要手改；改 `app/src/fragments/*` 后必须跑 assemble。
- 不引入依赖 / CSS 框架 / 构建步骤。
- 文案：不出现第三方品牌名；不写「加油」「坚持！」；不诊断、不开处方。热量区间只由目标预设与缺口上限决定，低于女 1200 / 男 1500 kcal 只提示不抬数（2026-10-30 起取消 2000 kcal 硬地板，勿加回）。
- 单轮输出别整份读 `styles.css`；用 `grep` 定位或读 `docs/design/02-color-groups.csv`。
- 餐食更新（编辑/收藏/补日期）按 `id` 更新，不得带回首次确认用的 `estimateId`/`draftId`；原生 `collections` 的 `estimateId` 幂等只保护创建（`creating = post && id.isEmpty()`）。
- `exercisesFor` 必须深拷贝保留 `setDetails`/`fromPlan`/`weightApprox`/`planIndex` 等原始标记，不能只映射外层 sets×顶组重量；自调节、取消勾选对账、照上次练都依赖逐组数据。
- 适配器的聊天/估算流必须透传 `preferences`、聊天记录日期取请求的 `date`；页面 `api()` 对 `/stream` 超时 150s（大于适配器 120s），避免慢回答被误判超时后二次计费。
- **任务完成后必装机（2027-01-01 起用户明确要求）**：每轮功能改动在 `assemble` + `node tools/test-all.mjs` 全绿后，除用户明确说「不要装机」外，都要运行 `build.ps1` 生成最新 APK，并用 `adb install -r dist/qingheng-<版本>.apk` 覆盖安装到连接的真机，再用 `node tools/device.mjs smoke`（版本号 + JS errors + 截图）确认。`build.ps1` 会自动同步 README 的版本与 APK 体积徽章，装机前后按需跑 `node tools/check-docs.mjs`。

## 文档索引

- `docs/design/00-START-HERE.md` 交接入口与必读顺序
- `docs/design/12-handoff-20261026-2310.md` 2026-10-26 历史交接（含 r19–r23 缺记说明）
- `docs/design/38-training-prescriptions.md`、`27-evidence-requirements.md` 训练处方与目标证据口径
- `docs/design/42-ai-era-visual-refresh-20261215.md`、`43-training-visual-refresh-proposal-20261215.md`、`44-qa-training-merge-proposal-20261215.md` 近期视觉/训练/问答设计
- `docs/design/45-private-health-decision-roadmap-20261215.md`、`46-decision-system-acceptance-20261215.md` 本地健康决策路线与验收
- `docs/design/RUNLOG-codex.md` 迭代日志（**每轮必须追加**）

## 交付格式

改完回三行：改了哪些文件 / 诊断结论 / 设计理由。
