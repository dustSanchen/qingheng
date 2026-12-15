# 46 · 私人健康决策系统阶段验收审计

> 验收日期：2026-12-15
> 验收版本：轻衡 1.5.66 / versionCode 566 / commit `ab6292f`
> 对应路线图：doc 45（2026-12-15）

## 1. 验收结论

**本次长期目标的范围内交付通过验收。** 路线图阶段 1–6 首轮、阶段 2 跨域深化与 T10 容量趋势均已落地到可运行版本，每一步都有：源码实现、13 套件回归断言、真机安装/ smoke、README/RUNLOG/设计文档与本地提交。测试命令 `node tools/test-all.mjs`：13 个套件 / 2,639 条断言全绿；最终产物 `dist/qingheng-1.5.66.apk` 781,534 B，真机 `3cba2bdc` 已安装 1.5.66。仅本地提交与安装，未推送远端、未发 Release。

「成为最强的私人健康决策系统」是持续产品目标，不等于本次范围交付：以下是已经可验证的能力与仍保留的边界，后续可继续迭代。

## 2. 逐项交付证据

| 目标项 | 版本 / 提交 | 关键实现 | 验证证据 |
|---|---|---|---|
| 阶段 1 共享教练记忆 | 1.5.56 / `6c22474` | 通用问答请求带 `preferences:readPreferences()`；原生 `chatReply` 在通用（fast/deep）与训练教练上下文追加 `preferenceSuffix(b)`；plan 分支不注入、空列表不追加 | 源码断言、旧源码契约更新、真机 smoke |
| 阶段 2 确定性决策核心与可解释卡 | 1.5.57 / `06a61e7`；1.5.66 / `ab6292f` | `16-ui-decision-core.buildTodayDecision` 纯本地综合蛋白/脂肪/热量、计划训练、昨夜与近 7 天睡眠、负荷比、议程，输出 conclusion/primaryKey/evidence/missing/confidence；Today 焦点接入；`insightConfidenceSnapshot` 统一通用/训练卡 data-confidence 与数据缺口；训练替换后有「撤销」恢复 exercises + aiPlanStore | 决策四态、周均睡眠规则、高负荷规则、置信边界、撤销契约断言；真机首屏蛋白缺口正常 |
| 阶段 3 个人餐食记忆 | 1.5.58 / `2884ac3` | `17-ui-meal-memory.buildMealMemory` 纯本地聚合重复≥2次/收藏餐，次数→收藏→最近排序；记录·饮食「常吃的一餐」卡；点卡预选既有快速记录且需确认份量后保存，不直写 | 分组/排序/忽略一次性断言、预选不直写、无匹配隐藏；真机当前无重复餐故自动隐藏 |
| 阶段 4 训练自调节闭环 | 1.5.59 / `991e714`；1.5.60 / `559732c` | `buildTrainingAutoregulation` 从实际体感/组次容量/近7天缺席给减载/加档/照原计划/保持建议与证据；`adjustExercisesForAutoreg` + `applyTrainingAutoregulation` 确认前→后，未保存只改 aiPlanStore/草稿，已保存写回 `/api/habits` 并撤销恢复；无信号隐藏、不造 Readiness 分数 | 减载/加档/缺席/无信号/有氧不变/确认写回撤销断言；真机无训练信号时自动隐藏 |
| 阶段 5 N-of-1 小实验与复盘 | 1.5.61 / `f184787` | `19-ui-weekly-experiment`：蛋白/脂肪/睡眠只挑一个 7 天实验；少于3天→「先记录」，达标→「无需实验」；复盘周期内均值 vs 基线与目标，输出达成/改善/暂无变化/记录不足与下周只试什么；趋势·体重面板「本周小实验」，点开始才写 `state.prefs.weeklyExperiment` | 蛋白/脂肪/睡眠建议、达标不造实验、1天不判断、复盘改善/达成/不足、持久化与趋势接线断言；未在真机写入实验 |
| 阶段 6 隐私可感知 | 1.5.62 / `9d48c09` | `91-settings-privacy` 隐私中心：本机四类计数、AI 配置/外发开关/provider/model/视觉模型、无 AI 本地能力与最小上下文说明；`api()` 只对 `allowExternal===true` 记本地账本（at/kind/contents类别/model，最多12条，显示最近5条，可清除），随 state.prefs.aiEgressLog 备份；不含原文/数值/照片/密钥 | 分类/条数/不泄漏原文、连接检查分类、本机计数、仅显式外发/上限/清除/卡片接线断言；真机未触发外部 AI 账本为空 |
| 阶段 6 系统分享入口 | 1.5.63 / `c44ae74` | MainActivity `singleTask` + `ACTION_SEND` text/plain、image/*；`handleShareIntent` / `deliverPendingShare` / `pending_share_text`；JS `__qinghengSharedText` 只预填 #meal-text、切记录·饮食并提示确认后估算、不保存不外发；图片复用既有 pending_image→预览确认估算；隐私中心补充分享落本机草稿 | Manifest/原生/JS 契约断言；adb 真机分享「苹果 1个」从 Today/记录页带入描述框且餐数/kcal 不变；初版日期选择器问题已修复并复测；图片分享未真机实测 |
| 阶段 6 通知快捷动作 | 1.5.65 / `5037261` | PushNotify 每日分析通知加 `Notification.Action`「记一餐」（ACTION_QUICK_MEAL + 独立 PendingIntent）；MainActivity `handleNativeRoute` / `deliverPendingRoute` / `pending_native_route`；JS `__qinghengNativeRoute` 仅本地导航：chat→问答聚焦问题框，record-food→记录·饮食聚焦描述框，不写库不外发；Health Connect 五类只读同步沿用 1.5.08 | 通知 Action/原生路由/JS 只导航断言；adb 真机 QUICK_MEAL→记录·饮食空描述框、OPEN_CHAT→问答；未在通知栏实际点击按钮 |
| T10 周容量趋势图表 | 1.5.64 / `c66d8b5` | `weeklyCapacityTrend(habits,refDate,8)` 自然周一对齐、排除未来日期、容量/组数/训练天数/自重次数/推拉腿组数；训练容量卡 8 周可选柱状图（只标所选/最大，空周虚线槽）、所选周对比与百分比、推拉腿语义细条，保留按动作两周表；无训练保持空态 | 周对齐/部位/未来忽略、空周/最大值、渲染与 CSS 契约断言；真机无训练故图表按空态隐藏 |

## 3. 未验证与保留边界

- 未在本次阶段实际调用外部模型验证回答质量/额度；偏好注入、AI 卡证据/缺口、训练建议解析等以源码/行为断言与既有真机 smoke 验证。
- 未在真机执行会改写真实健康记录的动作（训练替换确认、自调节写回、N-of-1 开始/复盘、餐食估价保存）；对应成功/取消/失败/撤销路径由断言与隔离数据覆盖。
- 系统分享图片复用既有图片管线但未真机实测；通知按钮源码/构建通过且路由由 adb 真机验证，但未在通知栏实际点击；桌面小组件未在本次范围实现。
- 所有建议均为本地规则/外部模型文本，不是医疗诊断；缺失数据以缺口显示，不做伪精确置信百分比；不做 Readiness 总分/健康评分/社交排行/广告追踪。
- 仅本地提交与安装，未推送三个远端、未发布 Release。

## 4. 后续可选深化（不阻塞本次验收）

1. 在真实授权下跑一轮外部模型端到端验收（问答/训练建议/照片估算）并对照隐私中心外发账本。
2. 扩展体感/负荷之外的恢复信号与 N-of-1 实验类型（仍保持单指标、不诊断）。
3. 让撤销覆盖餐食/身体状况等其他 AI 草稿写入；为「记一餐」/分享图片补真机端到端测试。
4. 评估桌面小组件与无网本地模型回退；继续观察真实使用中的决策卡优先级与降噪。
