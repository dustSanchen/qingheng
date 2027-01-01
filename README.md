# 轻衡

**每一天，轻一点。** 一本只存在你手机里的健康账：饮食、训练、身体三栏记在一处，断网也能用，不上传任何记录。

![Version](https://img.shields.io/badge/version-1.5.97-informational) ![Tests](https://img.shields.io/badge/tests-13%20suites-green) ![MinSdk](https://img.shields.io/badge/minSdk-26-blue) ![TargetSdk](https://img.shields.io/badge/targetSdk-35-blue) ![APK](https://img.shields.io/badge/APK-867%20KB-lightgrey) ![License](https://img.shields.io/badge/license-%E7%A6%81%E6%AD%A2%E8%BD%AC%E5%94%AE-critical)

[**展示页**](https://dustsanchen.github.io/qingheng/) · [**下载最新安装包**](https://github.com/dustSanchen/qingheng/releases/latest) · [**更新记录**](https://github.com/dustSanchen/qingheng/releases)

<table>
<tr>
<td align="center"><img src="site/shots/today.jpg" width="210" alt="今天页：纸感主题、今日焦点与能量环"><br><sub>今天 · 一屏看完怎么吃</sub></td>
<td align="center"><img src="site/shots/training.jpg" width="210" alt="训练页：周计划与今天已记录的上肢日"><br><sub>训练 · 计划与已记录</sub></td>
<td align="center"><img src="site/shots/food.jpg" width="210" alt="记录页：自然语言记一餐与本地估算"><br><sub>记录 · 像写便笺一样记一餐</sub></td>
<td align="center"><img src="site/shots/trends.jpg" width="210" alt="趋势页：30天体重折线与周均值"><br><sub>趋势 · 只连实测点</sub></td>
</tr>
</table>

## 它解决什么问题

多数健康 App 要么把记录做成表格，要么把建议做成口号。轻衡只做两件事：**让记录足够短**、**让结论有出处**。

- 记一餐：说一句「米饭 100 克、鸡胸 150 克」就能算，数字跟着输入实时变；本地食品库常年可用，常吃的一餐轻点带出最近一次，也可在「最近的餐食记录」里复制一餐。
- 记训练：一组一行，10 次 × 60 kg 写在同一行，容量立刻看得见；组间休息按动作给时长，勾完自动开始；全部动作完成后提醒结束并确认保存。
- 看结论：热量区间、蛋白缺口、本周容量、体重趋势——缺数据就写缺，不补零、不编数。
- 要建议：先给依据，再给行动；不诊断、不开处方、不推荐极端节食。

## 五页功能地图

| 页面 | 能做什么 |
|---|---|
| **今天** | 今日焦点与「为什么·看依据」、三枚快捷入口、今日能量环与三大宏量、今日记录按餐次折叠、小习惯、给今天的一点建议（标注手动获取/推送与来源） |
| **记录** | 饮食：拍照 / 相册 / 一句话估算，预览确认后入档，本地食品库、常吃的一餐（长按可隐藏，仅不展示）、复制一餐、只看收藏；训练：训练计划（频率/分化/器械/时长/常练与不想练动作/训练要求）、关节不适避让与替代动作、4–6 周中周期自动减载、本周安排与教练口吻说明、顶组余力 RIR（可不填，用于判断下次该加档还是守住，见文档说明）、处方重量（双进阶/可装档位/推算值标「约」）、可选跑步日、逐组记录与组间休息、自调节、训练教练结构化建议替换未完成排班；身体：体重等身体数据、日常习惯（步数/饮水/睡眠） |
| **问答** | 流式回答、联网检索开关、按天回看、收藏与搜索、拍照提问；训练教练可输出结构化处方并替换今天训练；发送前可展开核对将发送的数据 |
| **趋势** | 体重按真实测量日期绘制、不插值；上周回看；饮食、训练与体重三块面板 |
| **我的** | 身体档案与目标、AI 与提醒（模型/密钥、用量与余额、每日推送与今天的建议）、外观与偏好（含偏好与记忆、餐次时间）、数据与关于（导出/导入、自动备份、隐私中心） |

## 数据在哪

- 全部记录存在本机（`state.json` + SQLite 镜像），没有账号、没有云同步、没有服务端。
- 断网可用；联网只在你主动提问或让模型估一餐时发生。
- 导出的备份是明文 JSON，放在你自己选的位置。

## AI 是可选的

模型连接是可选项：填自己的 key（存在系统 Keystore），或干脆不填——饮食、训练、趋势都能本地算。
不填 key 时，餐食估算走本地食品库；问答页会说明「还没连接模型」。

## 整体框架

- **形态**：单 Activity（`MainActivity`）+ WebView 的离线 Android app，无账号、无服务端；`minSdk 26 / targetSdk 35`，零第三方运行时依赖，随仓库工具链用 `javac + d8 + aapt2 + apksigner` 直接打包。
- **前端**：`app/src/fragments/` 下 40 个按编号分层的 fragment 拼成单个 `assets/app.js`（禁止手改生成物），配 `assets/index.html`、由 `app/src/styles/` 9个分层源文件拼成的 `app/src/main/assets/styles.css`（生成物，禁止手改）与 `native-adapter.js`；模块统一用 `QH.define` 注册，领域层保持 DOM-free，`paper / ledger` 双皮肤 + 夜间。
- **原生能力（Java）**：`MainActivity` 与 `bridge/*` 路由负责状态、导出导入、AI 代理；`AlarmScheduler/AlarmReceiver/BootReceiver/PushService/PushNotify` 负责每日提醒；`ChatCompletion/DeepSeekWebSearch/OpenFoodFacts/WebSearch` 负责可选外部 AI；`SecretStore` 存 Keystore；`SyncDatabase` 写 SQLite 镜像；`HealthConnectSync` 为可选手表/健康连接。
- **本地数据与知识库**：`state.json` + SQLite 镜像保存记录；`training-principles.js`（v2026-12-19.1）内含 18 来源、105 条规则、6 套训练模板、33 个规范动作目录与内部证据合并策略（证据等级只用于内部评估，不在界面展示）；`food-models.js / anchors.js / calc.js` 负责本地营养估算与计算。
- **质量与发布**：`tests/` 13 个测试套件，由 `tools/test-all.mjs` 串行运行；`tools/assemble-app.ps1` 同时拼装 `app.js` 与 `styles.css`、`check-architecture.mjs` 架构体检、`verify-training-library.mjs` 校验知识库、`dev-loop.ps1` 统一同步版本号/构建/装机，`tools/publish-pages.ps1` 刷新展示页。`tools/README.md` 是现役工具清单；历史一次性补丁已统一只读归档到 `tools/archive/one-off/`（939 文件，含共用 `tools/archive/lib/patch.mjs`），不在现役 `tools/` 顶层保留 `one-off/`。

## 安装

1. 到 [Releases](https://github.com/dustSanchen/qingheng/releases/latest) 下载 `qingheng-<版本>.apk`。
2. 按系统提示允许安装；应用会在首次真正用到相机、相册/文件、通知或健康连接时再向你申请对应权限，拒绝不影响本地手记与计算。

## 在电脑上使用（电脑本地版）

Windows 下双击仓库根目录的 `轻衡电脑版.cmd`（或在终端运行 `node tools/desktop-app.mjs`），会用独立的应用窗口打开轻衡。冒烟自检可运行 `node tools/desktop-smoke.mjs`（无头 Chrome/Edge 自动走查食品查询、本地估算预览与记住菜品恢复，截图写入 `build/desktop-smoke-*.png`）。页面由只监听 `127.0.0.1` 的本机服务加载，记录只保存在这台电脑的独立浏览器配置目录 `.browser-profile/`（不入版本库、不上传）。

- 可用：饮食/训练/身体/习惯记录、本地食品估算、趋势、本地规则建议，以及导出/导入。
- 暂不可用：AI 问答与拍照识读、提醒推送、Health Connect、与手机自动同步。手机上的记录可先从手机导出，再在电脑版导入。
- 电脑版与 APK 共用同一套前端源码；修改片段后重新运行 `tools\assemble-app.ps1`，下次打开或刷新窗口即生效。

## 版本与测试

当前 1.5.97（versionCode 597），13 个测试套件全绿（断言数以 test-all 实际输出为准）。版本号由 `tools/sync-version.mjs` 一处同步到源码、构建脚本与测试，禁止手改。

## 许可

个人作品，按 [LICENSE](LICENSE) 授权：可阅读、可自用；修改后再发布、转售不在授权范围内。

作者：Sanchen
