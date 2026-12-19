# 轻衡（health-android）给 Gemini 的项目审查说明

> **历史快照（2026-12-16），不随版本维护。** 下文中的版本、片段数、动作目录数与测试数仅代表当时基线；当前状态以 README / AGENTS / RUNLOG 为准。

> 用法：把本文件作为提示词开头，再附上仓库（或允许 Gemini 读取仓库）。不要附加 `~/.dsh`、`.signing/`、API Key、个人 `state.json`、备份文件或真实健康记录。以下内容只含项目架构与公开口径。

---

## 角色
你是一位资深 Android / WebView 客户端架构师 + 本地优先健康产品审查员 + 训练循证与数据治理顾问。请对「轻衡」当前代码做务实、可执行的代码审查与产品建议；结论先行，重证据，不写空泛套话。

## 项目一句话
轻衡（包名 `cn.qingheng.health`，目录 `D:\AI\health-android`）是 Android 本地优先健康记录 app：饮食/训练/身体记录 + 本地决策与训练教练；无服务端、无账号、无云同步；AI 可选（用户自带 key），不诊断、不开处方。作者 Sanchen。

## 基线（注意：只信仓库里的当前事实）
- README.md = 对用户介绍；AGENTS.md = 开发/工具/路径权威说明；先读这两个 + `docs/design/00-START-HERE.md`，再按需读 `docs/design/RUNLOG-codex.md`。
- 当前版本基线：**1.5.83**（versionCode 583；应用提交 `a9a1ef0`，文档校准提交 `c424cbe`）；APK `dist/qingheng-1.5.83.apk` 约 802 KB；**13 个测试套件 / 2,684 条断言**应全绿（`node tools/test-all.mjs`）。
- 仅本地提交/安装，尚未推远端/发 Release；不要把尚未推送说成已发布。

## 整体框架（2026-12-16 核对）
- **形态**：单 Activity（`app/src/main/java/cn/qingheng/health/MainActivity.java`）+ WebView；`minSdk 26 / targetSdk 35`；无 Gradle、无第三方运行时依赖。`build.ps1` 用仓库自带 JDK/Android build-tools 直接 `javac + d8 + aapt2 + apksigner` 打包。
- **前端**：`app/src/fragments/*.fragment.js` 共 28 个按编号分层片段，拼装成 `app/src/main/assets/app.js`（生成物，禁止手改；`tools/assemble-app.ps1`）；页面 `assets/index.html`，样式 `assets/styles.css`（约 270KB），`native-adapter.js`，双皮肤 `paper / ledger` + 夜间。模块用 `QH.define`，事件用 `QH.bus`，领域片段（`42-diet-domain` / `55-training-domain`）必须 DOM-free。
- **原生 Java（22 个文件）**：`MainActivity` + `bridge/*`（MetaRoutes / PushRoutes / RecordsRoutes）路由；`AlarmScheduler / AlarmReceiver / BootReceiver / PushService / PushNotify` 每日提醒；`ChatCompletion / DeepSeekWebSearch / OpenFoodFacts / WebSearch` 可选外部 AI；`SecretStore`（Keystore）；`SyncDatabase`（SQLite 镜像）；`HealthConnectSync`；`ai/Prompts`；`store/NutritionMath、RecordMath`；`AdviceText`、`PublicError`。
- **数据**：`state.json` + SQLite 镜像保存饮食/训练/身体/习惯/问答等记录；导出备份是明文 JSON，导入按 id 合并；`prefs` 同步进 state 以随换机备份；AI Key 存 Keystore。
- **本地知识库**：`assets/training-principles.js` v2026-12-16.1：18 来源、105 规则、6 套日模板（push/pull/legs/upper/lower/full）、17 个规范动作目录（`exerciseCatalog/actionAliases`）与 `evidencePolicy`（证据等级**仅内部评估/合并用**，不在 UI 展示）；`food-models.js / anchors.js / calc.js` 负责本地营养估算/计算。
- **质量工具**：`tools/test-all.mjs`（先跑 `check-architecture.mjs`，再跑 13 套件）、`tools/verify-training-library.mjs`、`tools/dev-loop.ps1`（同步版本→构建→装机）、`tools/publish-pages.ps1`、`tools/preflight.mjs`、`aesthetic-audit.mjs`、`entry-budget-audit.mjs`。

## 关键用户流程（审查时请沿链路看）
1. **记录 → 训练**（运行时视觉顺序）：训练计划卡（首次填偏好：每周次数 / 分化 / 器械 / 时长 / 常练与不想练 / 训练要求；下方周计划 + 教练口吻说明）→ 训练日志（重排今天 AI、添加动作、逐组记录、休息计时、结束训练确认弹窗、自调节）→ 训练概览。
2. **周计划生成**：`55-training-domain` 的 `generateWeekPlan` → 读取最近 14 天历史 / ACWR / 目标 / 偏好 + `training-principles.js` 模板与规范动作目录 → 避让不想练动作、常练优先、双进阶（次数到上沿加重/加组，否则次数+1）、可装重量落档、可选轻有氧跑步日、周容量自检 → 缓存与指纹。
3. **AI 训练教练**：`80-ai-chat` 训练建议流式回答，要求正文后带 `<<<QINGHENG_TRAINING_JSON>>>` + `actions` JSON；前端 `normalizeTrainingActions` 校验动作/器械前缀/组次/可装重量/有氧字段；「用建议替换今天的训练」用 `lastTrainingActions`，确认后 `addExercisesToToday(..., {replace:true})` **只替换未完成排班、保留 `setDetails.done` 已完成动作**；同步 `aiPlanStore`，可撤销；日期用 `adviceDate=activeDate`，若切日期则拒绝替换。
4. **记录 → 饮食**：估算/预览/确认入档、常吃的一餐（长按仅隐藏回忆卡、不删原始饮食记录）、复制一餐（`#copy-meal-open` + 候选列表）、只看收藏筛选、收藏/长按动作菜单、删除确认。
5. **记录 → 身体**：体重/围度/体成分测量 + 日常习惯 steps/water/sleep；`syncHabitFormValues` 从 `habitRowFor(date)` 回填输入并触发 `paintMeter` 更新宽度/空态；`habitRowFor`/`measurementRowFor` 是读模型。
6. **今天页**：今日焦点 + 「为什么·看依据」纯文本（不展示证据等级）、能量环/宏量、今日记录按餐次折叠、小习惯、给今天的一点建议（当天最新有效建议：手动/早间/餐后/晚间/每周；来源胶囊 + 「查看今天的建议」直达「我的 → AI 与提醒」；`#advice-content` 启动/换日回填）。
7. **隐私/权限**：外部 AI 需显式授权 `allowExternal:true`；外发审计只记元数据不记原文/健康数值/密钥；本地估算不联网；AI Key 不回传、不进仓库。

## 最近已落地的改动（可重点回归/找回归）
- 1.5.76：全站收纳箭头统一为同一枚 14×14 下 chevron mask，默认向下，展开旋转 180° 向上。
- 1.5.77–1.5.80：训练库 P0/P1/P2 数据治理（清 `designNotes` 污染、补 topics、来源分级/105 规则 `confidenceLevel/sourceTier`、17 动作 catalog/alias、六模板与 `moves.other`、`tools/verify-training-library.mjs`）；证据等级仅内部 `evidencePolicy`，不做 UI 展示。
- 1.5.81：`planCoachWhyHtml` 教练口吻计划说明，结合目标/体重、今日餐食热量蛋白、训练记录、周计划与预期收益。
- 1.5.82：训练教练日期统一、替换保留已完成排班、组完自动折叠用锚点 `scrollBy` 防跳顶、全部完成自动打开结束训练确认框（不自动写库）、「查看当日健身记录」只回显不写库、移除动作/组前确认。
- 1.5.83：只看收藏筛选与空态、常吃的一餐长按隐藏（仅不展示、可撤销/恢复已隐藏）、记录饮食恢复复制一餐入口、`syncHabitFormValues` 修复日常习惯数字回显。
- README 已移除对外签名/证书展示与不准确的权限说明，并新增「整体框架」章节；AGENTS 同步最新工具/路径/测试数量/架构警告（49 checks / 7 warnings）。

## 已知边界与建议审查重点（按优先级）
1. **数据一致性与安全（P0）**：本地状态/SQLite 镜像/导出导入/自动备份之间的一致性；`/api/state`、`/api/prefs`、`/api/import`、`/api/habits`、`/api/meals` 的校验与异常路径；训练替换/撤销/自动结束/清空改名后是否有残留写入或并发竞态；`activeDate` 与 `localDate()` 是否还有混用；XSS/HTML 注入面（大量 `innerHTML` 拼接）与导入不受信 JSON 的边界；敏感字段（API Key、健康数据）是否可能进日志/导出云端。
2. **AI 输出契约（P1）**：训练教练 JSON `actions` 解析容错、流式中断/空回复/重复动作/越界组次/器械前缀缺失/重量落档；若模型不守格式，回退解析与用户确认边界是否仍然安全；AI 排今天与周计划/训练日志/今日顺序是否有唯一事实源。
3. **训练科学/数据治理（P1）**：`training-principles.js` 的 6 模板覆盖、别名归一、`dayTemplates`/`moves`/`TRAINING_POOLS` 双源并存是否产生新漂移；动作名称/器械分类（绳索/钢线弯举 vs 哑铃）与可装重量档位；`evidencePolicy` 的合并规则是否真的覆盖新数据引入；不要建议把证据等级展示给用户（产品已明确只内部使用）。
4. **交互/可用性/可访问性（P1）**：记录页三个分段的实际顺序与滚动位置、自动弹结束训练弹窗的触发时机/取消后重复触发风险、长按手势与普通点击/文字选择冲突、仅收藏/复制一餐/常吃的一餐隐藏的可发现性、双皮肤（paper/ledger）与夜间对比度、`details>summary` 箭头与自定义箭头一致性、触摸目标 ≥44px、reduced-motion。
5. **架构/性能/测试（P2）**：28 片段单 IIFE、超过 1500 行片段（00-head/68-training-log/80-ai-chat）的可维护性；大量 `localStorage` 与 DOM 直接读取的耦合；测试以源码字符串断言为主，缺少真实 DOM/交互/E2E 的盲点；`check-architecture` 存量 7 warnings 的治理优先级；避免无谓大重构，优先低风险高价值改动。

## 输出要求
- 先给 **总评（一句话）+ 最值得做的 Top 5**；
- 再按 **P0（必须修：安全/数据丢失/错写）/ P1（应修：正确性/体验/科学口径）/ P2（可选：可维护性/表现）** 列问题，每条必须带：**证据**（文件:函数/字段，必要时引用片段，不要编造行号）+ **影响/复现路径** + **最小修复建议**（伪代码或 diff 思路）；不确认真实性的内容标注「需验证」，不要脑补不存在的接口；
- 最后列 **建议新增的测试用例**（行为断言优先，别只测源码字符串）和 **明确不建议做的改动**（防过度设计/回退既有产品决策）；
- 不改代码、不输出密钥、不需要医疗诊断结论；用中文回答，尽量 ≤ 2500 字。

---

## 可复制短提示词（如果不想整份粘贴）
> 请审查 `D:\AI\health-android`（轻衡 1.5.83，单 Activity+WebView 的本地优先健康 app；28 个 fragments 拼 app.js；零 Gradle；训练库 v2026-12-16.1 18来源/105规则/6模板/17动作目录，证据等级仅内部）。先读 README.md、AGENTS.md、docs/design/RUNLOG-codex.md，再重点审查：①数据一致性/隐私/导入导出/XSS 与 innerHTML；②AI 训练教练结构化 actions 校验与替换排班只保留已完成 `setDetails.done`；③周计划生成与训练库/硬编码池漂移；④记录-训练/饮食/身体交互与双皮肤可访问性；⑤测试缺口。输出：总评 + Top5，按 P0/P1/P2，每条带文件:函数证据、影响、最小修复建议、建议测试；不要泛泛而谈，不要医疗诊断，不展示证据等级。
