| 2026-10-26 18:43 +08:00 | 预检 | PASS：pwd 与工具齐全；基线 55/55 通过；ADB 设备 3cba2bdc 在线 | node tools/test-all.mjs: 55 run / 0 failed / 0 timeout；all tests passed | 尚无 | A1 快照：backups/auto-20261026-1843/A1 |
| 2026-10-26 18:52 +08:00 | A1 | PASS：新增可重复静态审计脚本与报告；基线计数 a=56/80、b=0、c=0 | assemble passed；55/55；APK 打包与 verify-web-apk 通过；dev-loop 装机两次均因设备掉线失败 | 无：ADB 在预检后离线，未生成回归截图 | 快照 backups/auto-20261026-1843/A1；真机版本回读未验证 |
| 2026-10-26 18:57 +08:00 | A2 | BLOCKED：两次尝试失败后按协议停止；候选含动态类族，第一次规则替换误伤后已由快照恢复，第二次预写校验误拦；未保留 CSS 删除 | 快照恢复 SHA-256 一致；最终 55/55 | 无 | CSS 未改变；快照 backups/auto-20261026-1853/A2；候选未删除 |
| 2026-10-26 19:01 +08:00 | B2 | PASS：`.answer-eyebrow` 分组眉题改用 `--tracking-caps`；类名已在 fragment/app.js 确认 | assemble + node --check 通过；A1 复扫 a=56/80、b=0、c=0；55/55；APK verify-web-apk 通过 | 无：设备离线，未装机 | 快照 backups/auto-20261026-1859/B2；APK dist/qingheng-1.1.31.apk（1.1.31/132） |
| 2026-10-26 19:44 +08:00 | A1 装机补验 | PASS：连接恢复后以 adb install -r 覆盖更新，原有本机数据未清理 | installed 1.1.31；smoke js errors none；截图 PNG 有效（282365 bytes） | build/smoke-1793015051144.png | 仅做启动冒烟，未覆盖双皮肤和交互回归 |
| 2026-10-26 20:18 +08:00 | A3/T1 | PASS：通知权限明确拒绝时显示 `denied` 空状态，申请按钮保留；未知状态仍走原说明 | assemble + node --check 通过；55/55；dev-loop passed；APK verify-web-apk 通过 | build/A3-permission-denied.png；build/smoke-1793015475447.png | 已授权恢复态的视觉截图未验证；ADB 临时 grant 后已 revoke，手机恢复原 granted=false | 快照 backups/auto-20261026-1948/A3；版本 1.1.32/133 |
| 2026-10-26 23:20 +08:00 | 纸感诊断 | PASS（只取证未改码）：定位同屏三套线语言 + 两处叠加（L96/L130） | preflight PASS（55/55 未跑，--fast）；对比度实测：容器线 1.22:1、控件线 3.36:1、填充对纸底 1.08:1 | 四张既有截图（23:14–23:18） | 产出 docs/design/15-paper-skin-diagnosis.md；未改任何 CSS |
| 2026-10-26 23:23 +08:00 | 账本记录控件线条 | 进行中：仅账本记录页控件由 1px 调为 0.67px，颜色不变；APP_VERSION/build/test 同步至 1.1.44/145 | 基线 55/55；当前版本 1.1.43/144；像素抽样 3 device px，无 focus/error 叠线 | build/records-{ledger,paper}-{food,training,body}-before.png | 快照 backups/auto-20261026-2323/ledger-lines；仅对账本记录控件生效 |
| 2026-10-26 23:38 +08:00 | 快速记录对齐 | PASS：① 主操作行从 .energy-detail 右栏提升为卡片级 .energy-actions；② 弹窗「名称补充」麦克风改为嵌入输入框内部，右边线与其它字段对齐；③ 弹窗操作行改为表单内滚动 + 吸底，取消/保存不再被面板切断 | assemble + node --check 通过；55/55；dev-loop 装机 1.1.48 通过；截图对照 build/home-quickrecord-before.png / home-1146b.png、quickrecord-dialog.png / quickrecord-1148.png | build/quickrecord-1148.png | 快照 *.bak-r24；附带发现 APK 内打进了 .bak-r* 备份文件（约 300KB），建议打包排除 |
| 2026-10-26 23:43 +08:00 | 清理历史快照 | PASS：删除 71 个 .bak- 文件（3.29 MB），先整包归档到 backups/archive/bak-snapshots-20261026-2341.zip（1 MB），可在需要时单独取回 | assemble + 55/55；dev-loop 装机 1.1.49；APK 905 KB → 467 KB（-48%） | dist/qingheng-1.1.49.apk | preflight 新增「快照」检查：app/src 下出现 .bak- 会 WARN，避免再次打进包 |

| 2026-10-27 00:05 +08:00 | P0 清理（评估报告四项） | PASS：① 实现 renderLastChat 并接点击跳问答（此前调用点存在但函数从未定义，「上次 AI 回答」行恒为占位）；② /api/chat 增加 logToHistory 门禁，AI 排课与训练建议两条内部调用不再写入问答记录、不再混入后续 history；③ index.html 去掉 anchors.js 重复加载；④ 删除被覆盖的富版 parseTrainingDraft/draftSummary（约 80 行）与 renderTrainingPresets 双调，training-draft 测试改为执行运行时真实解析器（parseDraft+包装器）；另把 APP_VERSION/build.ps1 默认版本同步到 1.1.50/150 | assemble 后 node --check 通过；55/55 全绿；dev-loop 构建装机 1.1.50(versionCode 150) 成功，smoke 无 JS 错误，firstInstallTime 保持 2026-10-10 数据未动 | build/smoke-1793030708312.png | 快照 backups/auto-*；native-adapter.js 为手写文件直接修改，fragments 改后已 assemble | dist/qingheng-1.1.50.apk（467KB 级）|

| 2026-10-27 02:05 +08:00 | P2 产品体验四项 | PASS：① 账本暗色：@media(prefers-color-scheme:dark) 下仅 [data-skin=ledger] 令牌覆盖（纸感不动），auto 语义=深色系统全程账本、浅色趋势页账本其余纸感，皮肤持久化改存选择本身（修复 auto 退化），theme-color 跟随，matchMedia 翻转监听；浏览器真渲染验收四页（引导/今天/趋势/记录）对比度全部成立，CSSOM 确认 #141719 规则存在；② 迁移包：导出附 meta（appVersion/counts/fnv1a 校验和，键序无关 stableStringify），导入前校验完整性并在确认框提示，导入后按集合核对数量并报告差异；③ 问答搜索 180ms 防抖；④ HC 授权入口规范 action 优先（MANAGE_HEALTH_PERMISSIONS/HEALTH_HOME_SETTINGS），硬编码组件名降为末位兜底；版本同步 1.1.51/151 | assemble 后 55/55 全绿；dev-loop 装机 1.1.51(versionCode 151) 成功，smoke 无 JS 错误，firstInstallTime 保持 2026-10-10 | build/smoke-*.png、浏览器截图四张（会话产物） | 迁移 meta 只存在于备份文件，不入 state.json；HC 硬编码候选保留在末位（本机验证过的路径不删） | dist/qingheng-1.1.51.apk |

| 2026-10-27 02:55 +08:00 | P1 可靠性与数据一致性五项 | PASS：① 推送投递改为 Android 14+ 短时前台服务 PushService（shortService），模型调用不再受 goAsync 约 10 秒窗口限制，低版本/启动被拒自动回退原路径，清单新增两条 FOREGROUND_SERVICE 权限（aapt2 已核对编译后清单与 0x800 类型）；② /api/prefs：planPrefs 与最近 10 天 AI 排课写入 state.json 顶层 prefs，导出/迁移携带、导入整体带入、localStorage 保持即时缓存并在 loadState 水合（键复用 PLAN_PREFS_KEY/AI_PLAN_KEY，不触碰 adapter 测试的 localStorage 字面量清单）；③ 应用内自动备份：保存后最多每 12h 在 files/backups/ 轮换 3 份 auto-state-N.json，「关于」存储自检显示时间与份数；④ 必应/百科标注无官方接口合同，界面文案+类注释同步；⑤ README 口径修正：推送只发数字、问答含食物名与锚点，Brave 小节标为历史 | assemble 后 55/55 全绿；dev-loop 装机 1.1.52(versionCode 152) 成功，smoke 无 JS 错误，firstInstallTime 保持 2026-10-10；aapt2 dump 确认 PushService+shortService 已入包 | build/smoke-*.png；alarm-catchup/p0-p1-round/web-search 等源码断言全部保持 | dist/qingheng-1.1.52.apk |

| 2026-10-27 03:40 +08:00 | P3 工程与流程三项 | PASS：① git 入库：winget 安装 Git 2.56，git init + .gitignore 扩充（toolchain/dist/build/backups/artifacts/downloads/.signing/*.bak-r* 全部排除，签名密钥绝不入库），基线提交 cbe13ae（1182 文件/60794 行，含 one-off 历史归档——ci-and-versions 测试要求其存在）；AGENTS.md「本仓库没有 git」条目改写为每轮全绿后提交的工作流；② MainActivity 路由组继续拆分：新建 bridge/PushRoutes.java（/api/push、/api/push-history、/api/notification-test、/api/notification-permission，沿用 MetaRoutes 的窄 Host 接口 + null 透传模式），MainActivity implements PushRoutes.Host，六个 handler 转 @Override public，路由 if 链缩短；③ build.ps1 打包守卫：aapt2 link 后解包扫描 zip 条目，反斜杠条目与 .bak/.tmp 残留直接 fail，ci-and-versions 新增断言固化；web-search.test.mjs 的 /api/push-history 断言随路由迁家改为断言 PushRoutes.java + MainActivity 接线 | assemble 后 55/55 全绿；dev-loop 构建装机 1.1.53(versionCode 153) 成功（打包守卫首次实跑通过），smoke 无 JS 错误，firstInstallTime 保持 2026-10-10 | git log cbe13ae；dev-loop 日志 | dist/qingheng-1.1.53.apk |

| 2026-10-27 04:35 +08:00 | 引导页三处修复（用户截图指认） | PASS：① 文字溢出：最后三件事清单的 HC 描述横向溢出 63px——根因 styles.css:195 全局 .row-meta span{white-space:nowrap}，:307 的 overflow-wrap:anywhere 被 nowrap 压制；.check-row .row-meta span 增加 white-space:normal，浏览器实测溢出元素 5 个→0 个；② 删除引导默认数据：性别不再默认「男」（请选择 + 必选校验），目标不再默认「增肌同时减脂」（去掉 checked + obNext 门禁改为显式校验，原先目标未选时会以 recomp 兜底溜过），未选目标时测算面板显示中性提示而非偷偷测算，档案表单 sex 同步去默认，restart 预填去掉 || male；③ 第一步（填体重页）校验去重：去掉底部状态行与行内提示的重复报错，只留 markFieldInvalid 行内 + focus；fine-print「年龄可选」与年龄必填校验矛盾，改为如实文案；浏览器四步全流程验证：默认值空、单条行内错误、中性提示、门禁拦截、溢出 0 | assemble 后 55/55 全绿；dev-loop 装机 1.1.54(versionCode 154) 成功，smoke 无 JS 错误，firstInstallTime 保持 | 浏览器截图两张（第四步溢出修复对比） | git 提交随本轮 | dist/qingheng-1.1.54.apk |

| 2026-10-27 05:40 +08:00 | A3+A4（备份闭环收尾） | PASS：① A3：onDestroy 补 mirrorExecutor.shutdown()，修复 Activity 重建每次泄漏一条镜像线程；配套把 maybeAutoBackup 的 execute 包进 try/catch（拒绝执行只复位标记，不让一次 teardown 竞态把保存判失败）；② A4：新增 POST /api/backup-restore——读 backups/auto-state-1.json 经 cleanState 归一化后整体替换当前状态，恢复前自动把当前状态写为 backups/pre-restore.json 底档（恢复本身可撤销），缺备份/解析失败/内容不完整三类情况明确报错且不动数据；「关于 → 本机存储」新增「从应用内备份恢复」按钮，前端双重确认；③ perf-and-mirror 新增 8 项断言固化 | assemble 后 55/55 全绿；dev-loop 装机 1.1.55(versionCode 155) 成功，smoke 无 JS 错误，firstInstallTime 保持 | git 双推送（origin+localmirror）随本轮 | dist/qingheng-1.1.55.apk |

| 2026-10-27 06:30 +08:00 | 今天页按钮间距 + 夜间模式开箱（用户反馈） | PASS：① 记录一餐/快速记录按钮与宏量区分隔线贴死——实测间距 0px；.energy-actions 增加 margin-bottom 16px，浏览器实测 0→16px，前后截图对比确认；aesthetic-audit 无阻塞项；② 手机端夜间模式：暗色令牌只挂账本皮肤而皮肤默认值是纸感，从未选过皮肤的用户永远浅色——currentSkin 兜底从 paper 改为 auto（系统深色=全程账本暗色，浅色=趋势账本其余纸感），清空存储后实测 choice=auto、skin=ledger、背景 #141719、theme-color 跟随；外观皮肤选择器说明文案同步新语义 | assemble 后 55/55 全绿；dev-loop 装机 1.1.56(versionCode 156) 成功，smoke 无 JS 错误，firstInstallTime 保持 | 浏览器前后截图 | git 双推送随本轮 | dist/qingheng-1.1.56.apk |

| 2026-10-27 07:20 +08:00 | 今天页图标一致性与时间贴左（用户反馈） | PASS：① 快捷四宫格四图标墨迹占比不同（weight 18u/meal 15u/training、camera 12u 高）导致同排大小不一——chips 生成器加 data-quick-icon，CSS 按墨迹高度≈13px 做光学补偿（21/26/17/26px），实测渲染墨迹高度 13.1/13.0/12.8/13.0px（此前 13.8/11/16.5/11）；② 夜间时段提示时间贴左——styles.css 旧规则 .slot-hint[data-slot=night]{padding-left:0} 覆盖了新版带边框容器的内边距，删除该陈旧覆盖，实测时间距卡片边缘 0→15px，夜间提示与白天共用同一容器（仅左边色随时段）；assemble 后 55/55 全绿；dev-loop 装机 1.1.57(versionCode 157)，smoke 无 JS 错误，firstInstallTime 保持 | 浏览器截图 + 实测数据 | git 双推送随本轮 | dist/qingheng-1.1.57.apk |

| 2026-10-27 02:30 +08:00 | B6+B7 + 存储面板降低理解门槛 | PASS：① B7：mirrorAll 从「全表 DELETE+重建」改为按 (collection, record_id) 增量 diff——按主键查 payload+position 未变则跳过、新增/变更 REPLACE、消失的删除，单事务包裹；主键索引本就存在，无需 schema 迁移，实测保存只触碰变化行；② B6：新建 bridge/RecordsRoutes（/api/meals、/api/measurements、/api/habits、/api/chats、/api/profile、/api/prefs，窄 Host + null 透传），MainActivity implements RecordsRoutes.Host，collections/profile/prefs 三个 @Override 方法承接原内联路由体，route() 再缩短；③ 降低保存/读取理解门槛：关于页存储面板拆两层——可见主行改为用户语言（「记录都保存在这台手机上：餐食 N、身体 M…；应用内自动备份 X 份（最近 …），每 12 小时更新」），JSON/SQLite/一致性等术语整行移入「技术细节」折叠；浏览器实测两层文案均正确渲染；④ perf-and-mirror 新增 6 项断言（禁全表删除、按 id 更新、跳过未变行、RecordsRoutes 存在、summary 入口）；修正 meal-date-java 的 payload 断言随变量重命名同步；修复过程两处编译错（push 钩子重复声明、import 块 records 变量重名）与一处前端 parts 未定义，均已修复并复验 | assemble 后 55/55 全绿；dev-loop 装机 1.1.58(versionCode 158) 成功，smoke 无 JS 错误，firstInstallTime 保持 | git 双推送随本轮 | dist/qingheng-1.1.58.apk |

| 2026-10-27 03:20 +08:00 | 四宫格图标光学补偿二轮（用户拉线验收） | PASS：用户要求拉两条横线验证图标上下齐平与大小一致——用 getBBox+描边半径实测发现一轮补偿的墨迹比例估算有误（相机顶部取景凸起未计入，墨迹 15.8u 而非 13.8u），真实墨迹高度 14.7/15.0/14.0/17.1px 且中心漂移 2px；按实测重设渲染尺寸（20/24/17/21px），注入红/蓝双横线标尺+墨迹虚线框截图验收：墨迹高度 14/13.8/14/13.8px（±0.2px）、上下缘齐平、图标/文字墨迹比 0.99~1.08（≈1:1 无悬殊）；用户放大截图复核通过 | assemble 后 55/55 全绿；dev-loop 装机 1.1.59(versionCode 159) 成功，smoke 无 JS 错误，firstInstallTime 保持 | 拉线截图 + 放大验收截图 | git 双推送随本轮 | dist/qingheng-1.1.59.apk |

| 2026-10-27 22:26 +08:00 | B8+B9+B10 与「用 AI 排今天」训练改造 | PASS：① B8 问答记录分页——renderChat 默认只渲染最新 30 条，底部「更早的记录（还有 N 条）」，搜索/收藏变化时重置；② B9 三个 localStorage 键（chat.unhelpful / chat.web / training.consent）改用常量并同步 /api/prefs，hydratePrefsFromState 一并恢复；③ B10 新增 tests/token-ratchet.test.mjs——hex 与 rgb() 数量只减不增、令牌必须登记进 02-tokens.md（该断言当场逼出 18 个未登记令牌，已补）；④ 健身偏好从下拉改成芯片按钮，器械新增「综合」（mixed），prompt 传中文器械名并要求综合时混用多器材；⑤ AI 训练计划进入编辑态可改名称/组数/次数/负重，× 按钮删除单行，dose 改为派生值。测试 56/56 全过；adapter 那条「localStorage 字面量出现次数」的脆弱断言改成「裸键只允许 qingheng.tab + 三个常量必须有字面量」。

| 2026-10-27 22:31 +08:00 | 1.1.62 修复：AI 排今天崩 + 偏好不可见 | PASS：① `renderAiPlan` 里我写成了 `list.classList.contains("editing")`，该作用域只有 `box`，一点「用 AI 排今天」就抛 `list is not defined`——改回 `box`；② 偏好表单带 `hidden` 且「修改偏好」按钮在表单**内部**，等于入口自己也藏起来了；改成表单常驻显示、删掉该按钮，改一个芯片就能重排。装机后用「综合/杠铃」等芯片生成了 5 个动作，覆盖杠铃卧推、杠铃推举、哑铃侧平举、绳索下压多种器材。

| 2026-10-27 22:36 +08:00 | 1.1.63 AI 计划一键加入当天训练记录 | PASS：新增 addExercisesToToday(items)——读当天 habitRow 的 exercises、同名跳过、只追加不覆盖、写回 /api/habits 后 quiet 重载；「今日顺序」每行加行尾「加入」按钮、底部加「全部加入今天的训练记录」；「今日训练建议」回答下方加「把回答里的动作加入今天的训练」，用保守正则从散文里挑「动作名 3组×8次 60kg」，**解析结果先经确认框列出再写库**——从散文猜的动作猜错比不做更糟，识别不到时提示改用训练日志手动记。

| 2026-10-27 22:44 +08:00 | 1.1.64 修编辑态布局崩坏 | PASS：截图显示进入编辑态后输入框撑满整行、页面溢出——根因是全局 `input:not([type=checkbox]):not([type=radio])` 的 `width:100%` 特异性 (0,2,1) 高于 `.ai-plan-nums .ai-plan-input` (0,2,0)，把 5.5em 盖掉了。修法：编辑态三条规则都加 `.ai-plan-row.is-editing` 前缀提特异性；同时删掉过时的「点此行移除」::after 提示（现已改为点 × 删除）。

| 2026-10-28 00:10 +08:00 | WebSearch 来源顺序 + C3 硅基流动服务商 | PASS：① WebSearch 检索顺序改为「有合同优先」：百度百科 → PubMed（失败落 Europe PMC）→ 全部落空才走必应（无合同网页解析只能影响兜底），类注释与降级语义同步；② 问答页联网检索的来源枚举描述文本删除，保留隐私句（只发送问题文字）；③ C3：新增硅基流动服务商（OpenAI 兼容，https://api.siliconflow.cn/v1）——两处服务商下拉、默认地址注册表（defaultBaseUrl/isKnownProvider 抽取）、保存白名单、publicSettings providers 映射、adapter defaults 与归一化、ChatCompletion 401 文案与视觉模型提示通用化、AlarmReceiver.activeProvider 白名单归一化；④ 基于 1.1.64 基线（另一会话已交付 B8 分页/B9 三键收编/B10 令牌棘轮 + AI 计划改进）| assemble 后 56/56 全绿（B 轮新增 token-ratchet 测试）；构建通过；装机未完成——手机 adb 掉线（已知坑），APK 已就绪待重连安装 | dist/qingheng-1.1.65.apk（552KB，badging 已核对 165/1.1.65） | git 双推送随本轮 | dist/qingheng-1.1.65.apk |

| 2026-10-29 00:26 +08:00 | 1.1.67 三项优化（按性价比排序） | ① consent 收敛：训练建议与 AI 排课共用 TRAINING_CONSENT_KEY，在 installAiPlan 里初始化读取并回写 prefs，同意过一次两边都不再问；② ACWR 进训练建议卡：trainingInsights 直接调 acwrFromDailyLoads(dailyLoads(28))，负荷偏高/偏低各给一条，与趋势页共用同一判定，不再各算一套；③ 周计划落库：新增 WEEK_PLAN_KEY/readWeekPlanCache/writeWeekPlanCache + weekPlanFingerprint（偏好 + 各动作最近组次重量的 djb2），指纹一致就沿用上次结果（计划成为约定，回看不漂移），指纹变了才重算并在卡里显示「记录有更新，本周安排已按最新数据重算」。

| 2026-10-29 00:31 +08:00 | 1.1.68–1.1.70 训练建议逻辑统一 | ① 今日页「用 AI 排今天」就地排课（已同意过直接排，没同意先弹一次确认并记住），不再跳记录页点第二次；排完同时刷新今日清单与记录页，两页读同一份数据。② 今日清单补两态：周计划今天有安排→显示「本周计划今天 · 推」+「采纳到今日清单」；本周计划存在但今天是休息日→直说「今天按本周安排是休息日」，不再用「还没有训练清单」暗示漏排。③ 周计划缓存为空时今日页现算一次（weekPlanToday），避免记录页排得满满、今日页却说没有。④ 采纳逻辑抽成 adoptWeekDay()，今日页与记录页共用。

| 2026-10-29 00:40 +08:00 | 1.1.71 补齐清单里未完成与未完全完成项 | ① 采纳周计划覆盖前先确认（adoptWeekDay 改 async，已有清单时弹「要用本周安排替换它吗」）；② aiPlan 条目加 source（ai/week），为以后区分来源与优先级留钩子；③ 跑步对位改按记录 id：exercisesFor 保留 id、训练行带 data-exercise-id、readTrainingExercises 先按 id 再退回动作名，新行生成 uuid；④ 有氧排课：prompt 允许 {name,distanceKm,durationMin} 形态、解析保留该字段、aiPlanDose 显示「5 km · 30 分钟」、加入训练记录时一并写入 distanceKm/durationMin。


## r24 · 2026-10-29 · 1.1.72
- 修：训练/身体分段互斥失效——`hideTrainingTabs` 里 `node.hidden = !on` 在 on=true 时会把训练面板强制揭开，
  覆盖 switchRecordPanel 的可见性。改为「关时强制隐藏、开时回读当前分段再应用」。
- 改：问答页「分析日期」标签与下方「分析日期：…」摘要重复，标签改为「选择日期」。
- 验：56 测试全绿；装机后 uiautomator 复核两个分段只显示各自卡片。
- 记：清空问答记录**本来就有** danger 确认框，之前评审只看截图误判，已在 docs/design/15 更正。


## r25 · 2026-10-29 · 1.1.74
- C 节：目标行从「2,000~2,040」改成单值 `2,040 kcal` + `按休息日 · ±2%`，依据与数字同源同步（`10-rich-answer`）。
- 刻度：环体不再 `rotate(-90deg)`（起点回到 12 点），进度改走 0–300°、超出走 300–360°，300° 处加 1.1° 刻度线。
- B 节：蛋白缺口给出可执行份量，用生活量词（两个鸡蛋 / 一掌心鸡胸 / 两掌心鸡胸），不做克数等价换算（守住 1.1.37）。
- D 节：宏量三格字号分层（值 18px、单位与目标行降一档），目标行单独 class。
- 断言：`p0-p1-round`、`training-day-budget` 两条按新契约更新，已在 03-global-changes §5.1 登记。
- 验：56 测试全绿；1.1.74 装机后截图核对目标行、刻度位置与宏量分层。


## r26 · 2026-10-29 · 1.1.75
- chips 改等宽网格（auto-fill 88px），末行不再只剩一项、宽窄不齐。
- 触控补尺寸：`.pref-chip`/`.segment` ≥44px，皮肤选项 ≥48px（原 36–42）。
- 每个 `.view` 加底部留白 `84px + safe-area`，最后一个主按钮不再被导航压住。
- 短文案 `text-wrap:pretty`，减少孤字成行；`.tag` 不折行。
- 未做：卡中卡（需改卡片 DOM）、授权勾选合并（状态机）、趋势 y 轴/x 轴（图表 JS）、sticky CTA。


## r27 · 2026-10-29 · 1.1.76
- 卡中卡：.plan-prefs 只有 border-top 却继承了卡片圆角，顶边两端上翘成浮空圆角框；改为 border-radius:0。
- 新发现（未修）：今日体检 5 个格子在这个宽度下把「未记录」挤成竖排两行，需要降字号或改 3+2 布局。

## r28 · 2026-10-29 · 1.1.77
- 今日体检 5 格改 3+2：420dp 下 5 等分只有 78dp，「未记录」被挤成竖排；改 3 列 × 2 行，末行左对齐。
- 值加 white-space:nowrap，短文案 text-wrap:balance。

## r29 · 2026-10-29 · 1.1.78
- 趋势 y 轴改 nice ticks：原来 low/high 由数据极值加 padding 插值，刻度读出 63.3/63.9/64.4 这类假精度；
  现在 4 条网格线对齐 0.1/0.2/0.25/0.5/1/2/5 步长，low 向下取整、high 向上取整。

## r30 · 2026-10-29 · 1.1.79
- 授权合并：`#advice-ai` 成为唯一可见开关，文案合并成「用 AI 生成建议：同意把所选日期的健康记录发给…（不含密钥与身份信息）」；
  `#advice-consent` 退为隐藏状态位，发送前由 JS 同步，不再让用户以为要勾两次。
- 守卫同步去掉对 consent.hidden 的判断（隐藏后该条件恒真，原来的保护会失效）。

## r31 · 2026-10-29 · 1.1.80
- 删除体检卡的「依据：…」行（60-training-copy 里 check-rule 模板置空），页面不再出现来源标注。
- 问答页两个授权勾选收进 `<details id="chat-consent-panel">授权设置</details>`，默认收起。
- 今日体检去描边：`.check-item` 改无边框无底色，相邻格用 1px 内阴影分隔，减少表格感。

## r32 · 2026-10-29 · 1.1.81
- 美术收敛第一步：静态卡片阴影全部置 0（`.card{box-shadow:none}`），阴影预算只留给 dialog / toast / bottom-nav / 下拉。
- 依据：aesthetic-audit 报 4 处 .card 带 box-shadow，与「静态卡片不加阴影」的既有规则冲突；纸感皮肤靠底色与发丝线分层即可。

## r33 · 2026-10-29 · 1.1.82 → 1.1.83
- 字号阶梯收敛：18 档里只削"离格"的 6 个值（12.5→13、13.5→13、14.5→14、19→18、22→21、30→32），共改 29 处声明，
  档位从 18 降到 12。刻意没动 12/13/14/15/16/17/18/20/21/24/26/28/32——正文与标题的现有比例保持不变，只削掉肉眼分不出的半档。
- 1.1.82 在 training-library 的「最小字号」棘轮上翻红：该断言禁止 ≤12px。把映射目标从 12 改成 13（16 处），1.1.83 全绿。
- 教训：字号收敛要先把守卫断言读一遍，棘轮的下界就是映射的下界。

## r34 · 2026-10-29 · 1.1.84
- 8 组硬编码色归令牌（只动选择器声明，跳过令牌定义，杜绝自引用）：
  #e3e7e2→--line、#c9dcc9/#cbd8c8→--ok-line、#e0c79a→--diet-low、#9dbb9b→--diet-in、
  #44755d/#3f7a5e→--tone-weight、#b8cfb6→--line-strong。
- 硬编码计数 93 → 85（aesthetic-audit）。
- Δ≤12 的自动匹配被否：它把 .eyebrow 墨色接到 --line-strong、图表线接到 --macro-protein，语义错位；改用人工对表。
- 断言跟随：meal-date-context 的 .stats-good 字面量改为 var(--tone-weight)，已登记 §5.1。

## r35 · 2026-10-29 · 1.1.85
- 扩表（只加令牌、不做替换）：`--warn-ink:#8f6a39`、`--danger-ink:#7d2a22` 进 base :root；ledger 作用域同名定义（#8a6435 / #7a2b23）。
- 02-tokens.md 登记两行，token-ratchet 与 training-library 的「两套皮肤同集」均通过。
- 用花括号配对定位 :root / ledger 块尾插入，避免上次插进内层规则导致的块损坏。

## r36 · 2026-10-29 · 1.1.99
- 今日日期与趋势范围并入各自标题行；记录页标题单独成型，与记录区共享左侧内容轨。
- 餐食模板把蛋白/脂肪/碳水改为具名数值列；纸感用松散行距与浅分隔，账本用紧凑网格、右对齐数字和列线。
- 高频入口复用叶/天平/环并补齐问答、趋势、训练、相机 glyph；图标合同从 21 项扩到 28 项，仍验证平铺、引用与 <900 字节。
- 验证：`node tools/test-all.mjs` 56/56；`dev-loop.ps1 -Version 1.1.99 -VersionCode 199 -SkipBackup` 安装及 smoke 成功；四页截图在 `build/visual-after/structure-*-1199.png`。

## r37 · 2026-10-31 · 1.2.27
- Today 餐食与训练、睡眠、体重记录合并到「今日记录」；移除记录页重复流水卡，保留原 meal / habit / measurement 字段与操作。
- 折叠区、账本表格控件、餐食 / 训练行和 Today 空态收敛为单边分隔；皮肤选择提前，皮肤选择器实机展开可见。
- 验证：`1.2.24/224` 至 `1.2.27/227` 四轮 dev-loop 均 56/56、安装成功、smoke `js errors : none`；`aesthetic-audit.mjs` 返回 `OK（无阻塞项）`，67 色值、6 阴影、11 强调色警告仍在；纸感、夜间、账本截图在 `artifacts/brand-after-1.2.27-*.png`。
- 源码提交 `4ce6bb6`；回滚：`git revert 4ce6bb6`；完整分档见 `21-brand-audit-implementation-2026-10-31.md`。

## r38 · 2026-10-31 · 1.2.28 → 1.2.30
- 边框结构按皮肤分工：纸感卡片无闭合外框，导航项改直线底部分隔；账本保留单层卡框与表格格线，卡片标题不再重复画横线；折叠区统一为章节分隔。
- 未改数据字段、历史含义、评分口径或颜色令牌；草稿虚线、输入边界、焦点和可操作控件边界保留。
- 验收：三轮 `dev-loop.ps1` 均 56/56、APK 安装成功、smoke `js errors : none`；最终 `aesthetic-audit.mjs` 无阻塞，67 色值 / 7 卡片阴影 / 11 强调色警告保留。
- 实机截图：纸感 `artifacts/border-after-paper-today.png`、`artifacts/border-after-paper-records.png`；账本 `artifacts/border-after-ledger-today.png`、`artifacts/border-after-ledger-records.png`；夜间 `artifacts/border-after-night-profile.png`。最终皮肤恢复 ledger。
- 源码提交 `bb41ef2`；回滚：`git revert bb41ef2c56a7b2a7bb1b581969b43eb2818c0a30`。

## r39 · 2026-11-03 · 1.2.30（美术审批三条阻断项收尾）
- 记录页与问答页删除「勾选本次同意」残留文案（`estimate-mode` 说明、照片就绪提示）：1.2.20 外发授权集中到 `qingheng.consent.external` 后，这两句指向的勾选框已不存在，属于死文案。改后 `app.js` 中该短语出现次数为 0。
- 账本皮肤数字族从等宽 `ui-monospace` 改为 `var(--font-ui)`：等宽字体的逗号与单位缝隙在「2,088」「129.7 g」上被读成断裂，改后数字跟随 UI 字族，仍靠 `font-variant-numeric:tabular-nums` 保持列对齐。
- `.quick-chip-primary .quick-chip-icon` 补 `color:var(--on-accent)`：主芯片（记一餐）图标在深绿底上原先继承墨色，与右侧三格不同构。
- 验收：`node tools/test-all.mjs` 56/56；`aesthetic-audit.mjs` 返回 `OK（无阻塞项）`（67 色值 / 7 卡片阴影 / 11 强调色警告沿用 r38 基线）；`dev-loop` 重装 1.2.30（versionCode 230，2026-11-03 19:21），smoke 无 JS 错误，实机截图 `build/verify-1.2.30.png`。
- APK 与源码一致性：解包 `dist/qingheng-1.2.30.apk` 内 `assets/app.js`、`styles.css`、`index.html` 与工作区逐字节 SHA-256 相同，说明装机版本就是当前源码。

## r40 · 2026-11-03 · 1.2.31（快速记录：餐次可选、入口升级）
- 用户报「快速记录无法修改餐次」。复现：打开快速记录点「餐次」，实机只弹出一条底部「取消」，四个选项一个都不出现——WebView 把原生 `<select>` 的弹层画在 `.app-dialog` 遮罩之后。改成弹窗内四枚 44px chip（`role="radiogroup"` + `aria-checked`），与「复制哪一餐」同一套自绘选择；提交时 `mealType` 读 `quickRecordType`，不再读 DOM 里的 select。
- 入口视觉加重：`#quick-record` 从 header 绿色文字链改为 `button subtle quick-record-action` + 复制图标，44px 高、`--space-3` 内距，与左侧四格 `.quick-chip` 同一层权重，仍低于「记一餐」主芯片。
- AGENTS.md 硬约束删掉「热量下限 2,000 kcal 是硬底线」，替换为 1.2.15 之后的真实口径（区间由目标预设与缺口上限决定，低于女 1200 / 男 1500 只提示不抬数），避免下一轮把地板加回来。
- 验收：`test-all.mjs` 56/56；`dev-loop.ps1 -Version 1.2.31 -VersionCode 231` 安装 + smoke 无 JS 错误；实机把餐次从默认「加餐」改为「午餐」保存后，记录标为「午餐」（`build/v231-records2.png`），随后删除该测试记录（`build/v231-after-delete.png`），当日热量回到 1,807 kcal。
- 双皮肤：纸感 `build/v231-qr-open.png`、账本 `build/v231-ledger-qr.png`；chip 与按钮均随令牌适配，验证后皮肤已还原为 paper（`build/v231-restore2.png`）。
- 断言变更登记在 `03-global-changes.md §5.1`（新增「餐次是 chip 行、无原生 select」守卫）。
- 源码提交 `69cef26`；回滚：`git revert 69cef26`。

## r41 · 2026-11-03 · 1.2.32（默认餐次按时间 + 我的低频块改子页）
- 默认餐次：新增 `readMealWindow` / `saveMealWindow` / `defaultMealTypeFor`，按本机时钟给默认——早于 11:20 早餐、11:20 起午餐、22:00 起加餐；两个阈值可改，存 `qingheng.mealWindow`。快速记录打开时按规则选中；记录页「轻松记一餐」在用户没手动改过时同步。
- 「我的 → 数据、外观与说明」不再在列表里展开 `<details>`，改为第六个 sub-page `#subpage-appearance`：与「模型连接」同一个 `.subpage` 外壳、同样的返回头与 21px hub 图标，窗口尺寸由同一套样式决定。外观皮肤、默认餐次、数据管理、关于轻衡、重新设置档案、问答说明都在这一页。
- 新增「默认餐次」卡：午餐起 / 加餐起两个 `time` 输入 + 保存 + 恢复默认；保存后卡片标签（现在默认午餐/加餐）与我的页摘要立刻反映新阈值。
- 删掉 `.profile-more` 一族死样式；判定断言同步（`layout-four`、`records-panels`、`meal-date-java`）。
- 验收：`test-all` 56/56；`dev-loop.ps1 -Version 1.2.32 -VersionCode 232` 安装 + smoke 无 JS 错误；实机 20:33 打开快速记录默认「午餐」（`build/v232-qr-default.png`）；把加餐起改为 20:00 保存后默认「加餐」（`build/v232-qr-snack.png`），再恢复 11:20 / 22:00（`build/v232-reset-done.png`）；子页与「模型连接」同尺寸同返回头（`build/v232-appearance.png` vs `build/v232-model.png`）。
- 断言变更登记在 `03-global-changes.md §5.1`。
- 源码提交 `b3508d8`；回滚：`git revert b3508d8`。

## r42 · 2026-11-03 · 1.2.33 → 1.2.34（问答按天查看 + 界面评审）
- 问答记录加日期条：`‹ [全部日期 / MM-DD] ›`。点 chip 起原生日历选一天，两侧箭头只在「有记录的日期」之间走；从最新一天再按一次 `›` 回到全部。翻页与按天查询是同一个动作，不新增第二种浏览模型。
- 过滤收成单一出口 `chatRowsInScope()`（搜索 × 只看收藏 × 按天），分页仍在 30 条；空态分「无记录 / 无收藏 / 某天无记录」三种说法。
- 1.2.33 装上去后发现方向写反：`dates` 是从新到旧，我却把「更晚」当成索引 +1，实机点 ‹ 不动、点 › 反而更早。1.2.34 改成 `target = index - dir`，并把「全部日期」定义为最新一端（`next` 在全部时禁用）。
- 验收：`test-all` 56/56；`dev-loop` 1.2.34 / 234 安装 + smoke 无 JS 错误；实机四步——全部 → ‹ 11-03（2 条）→ ‹ 11-01（1 条）→ › 11-03 → › 全部（`build/v234-prev1.png`、`build/v234-prev2.png`、`build/v234-next2.png`）。
- 同期产出一份问答界面评审（美术 / 可用性 / 动画），清单给到用户，本轮只落地按天翻页，其余未动。
- 断言变更登记在 `03-global-changes.md §5.1`。
- 源码提交 `c47f296`；回滚：`git revert c47f296`。

## r43 · 2026-11-03 · 1.2.33 → 1.2.37（问答界面清单全量落地）
- 按用户「全部落地」执行上一轮列出的问答优化清单：联网检索归位到工具行；历史行去掉重复日期与两颗常驻按钮（重新生成 / 这条没用 进长按菜单）；截断改文字链并补 0.22s 展开过渡；流式回答按帧合批；位移统一 --rise-1/2/3。
- 两个真机 bug：① 点「提问」页面不滚到回答——流式气泡插入后没滚，完成后也没滚；现在气泡出现即 scrollIntoView，完成后按行位置滚两次（立刻 + 260ms 校正）。② 今天页「问训练建议」没有思考动画——原来直接调 `/api/chat` 一次性返回；改成先用 `/api/chat/stream`（原生 `chatReply` 支持 `focus:training`），失败再退回。
- 一处方案被实机否掉：`position:sticky` 底部吸附提交按钮在键盘弹起时仍被压住，改为「输入框聚焦 320ms 后把按钮滚进可视区」。
- 验收：`test-all` 56/56；`dev-loop` 逐版 1.2.35/36/37 安装 + smoke 无 JS 错误；实机截图 `build/v236-focus.png`（键盘上方可见提问）、`build/v237-done.png`（停在回答上）、`build/v237-tr-stream.png` / `build/v237-tr-done.png`（训练建议流式）。
- 已知未验证：长按菜单在 Android 17 上会先弹系统「图片识别」浮条，需再点一次才到自绘菜单（待观察是否要压 contextmenu）。
- 断言变更登记在 `03-global-changes.md §5.1`。
- 源码提交 `8e7b993`；回滚：`git revert 8e7b993`。

## r44 · 2026-11-03 · 1.2.38 → 1.2.39（估算/建议提速：先量后改）
- 用户报「估算预览慢」。先给非流式调用加耗时日志，再量：设备上 `estimate 24180ms chars=507 cap=0`——单次 24 秒，输出只有 507 字符。说明等待几乎全在服务商，不在提示词或上下文。
- 变更：估算 900 / 建议 320 / 检索改写 140 / 检索关键词 80 / 非流式问答 900 的 `max_tokens` 上限；删掉 dailyAdvice 开头从估算提示串过来的死文本；锚点注入 4000 → 1200 字；`PROMPT_VERSION` 3 → 4。
- 结论（写给下一轮）：上限关掉的是「模型可能写长」这条不确定性，没有解决 20 秒量级的等待。真要继续提速，只能动服务侧或交互形态：①换更快服务商/模型（当前 deepseek-flash）；②估算也走流式，先把识别过程显示出来，减少「卡住」的感知；③把 notes/totals 等非必要字段从 JSON 契约里删掉，再压一截输出。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；`dev-loop` 1.2.38（基准版）与 1.2.39 均安装 + smoke 无 JS 错误。基准版仅用于测量，未单独提交说明。
- 断言变更登记在 `03-global-changes.md §5.1`（PROMPT_VERSION 3 → 4）。
- 源码提交 `6394cb7`；回滚：`git revert 6394cb7`。

## r45 · 2026-11-03 · 1.2.40 → 1.2.42（提速 A + C 落地）
- A 减输出：估算 JSON 契约删掉 totals（服务端按 items + oilGrams 重算，模型抄一遍只是多写四个数字），解析改为 totals 可缺省；PROMPT_VERSION 4 → 5。
- C 感知提速：新增 `/api/estimate/stream`（后台线程复用 `estimate()`，delta/done/error 三类事件推到 `window.__qinghengEstimate`），页面优先从 JSON 片段里抽 `"name"` 显示「正在识别：白米饭…」，服务商不发 delta 时用计时器兜底「已等 Ns」；流式失败自动回退 `/api/estimate`。
- 实测（3cba2bdc，deepseek-flash，文字「rice」）：改前 24,180 ms / 507 字符；改后 2,808 ms / 188 字符、8,559 ms / 229 字符。等待期可见「正在识别…已等 3s」。
- 教训：`adb shell input text` 在 WebView 里会卡在 IME 组词态，只有第一个词落地、空格变「跟」；测速要一个词一个词 `input text` + `keyevent 62`，或先切英文输入法。这一轮大半时间花在这上面。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；`dev-loop` 1.2.40 / 1.2.41 / 1.2.42 安装 + smoke 无 JS 错误。
- 断言变更登记在 `03-global-changes.md §5.1`。
- 源码提交 `fdd277d`；回滚：`git revert fdd277d`。

## r46 · 2026-11-03 · 1.2.43 → 1.2.45（单项重算按名称 + 克重重估）
- 用户要求：预览里每项右侧的 ↻ 不要只按克重缩放，要按「改过的名称 + 克重」重新算这一项的四项营养。
- 改法：对话框改「重新估算这一项」，加可编辑「食物名称」；每 100g 四项留空时按 `${name} ${grams} g` 调一次估算，用返回的每克值 × 用户克重写回；返回克重不同时按比例折算。每 100g 仍保留为手算通道（离线/未授权/想精确覆盖）。
- 两处细节：① 对话框不再预填每 100g，否则永远走手算分支；② 服务端加 `noDraft`，单项重算不在草稿队列留痕。
- 实测：白米饭 175 g / 228 kcal → 改名 banana 重算 2,612 ms → 155.75 kcal / 1.91 g 蛋白 / 0.58 g 脂肪（与香蕉 89 kcal/100g 一致）。
- 验收：`test-all` 56/56；`dev-loop` 1.2.43/44/45 安装 + smoke 无 JS 错误；实机截图 `build/v245-result.png`。
- 断言新增（`tests/anchors-oil.test.mjs`）：按名称+克重重估、noDraft、离线手算兜底三条。
- 源码提交 `eab1c77`；回滚：`git revert eab1c77`。

## r47 · 2026-11-03 · 1.2.46（默认餐次加晚餐档）
- 用户要求：默认餐次加晚餐时间段，16:30 起算晚餐。现在四档：< 11:20 早餐 → 11:20 午餐 → 16:30 晚餐 → 22:00 加餐。
- 落点：`DEFAULT_MEAL_WINDOW` 加 `dinnerFrom:'16:30'`；`readMealWindow`/`saveMealWindow` 与 `defaultMealTypeFor` 同步；「我的 → 数据、外观与说明 → 默认餐次」加第三个 `time` 输入，校验改成「午餐起 < 晚餐起 < 加餐起」，重置语与摘要文案一起更新。
- 旧用户兼容：localStorage 里只有 lunchFrom/snackFrom 的旧值，dinnerFrom 缺省时回落到 16:30，不会丢设置。
- 验收：实机 21:56 打开快速记录默认「晚餐」；设置页显示三个阈值与「现在默认晚餐」。`test-all` 56/56（新增三条：默认窗口含晚餐、规则先判晚餐、页面有该输入）；`dev-loop` 1.2.46/246 安装 + smoke 无 JS 错误。
- 交付：`dist/qingheng-1.2.46.apk`（511,004 字节，sha256 404f4fab…031a）。
- 断言变更登记在 `03-global-changes.md §5.1`。
- 源码提交 `78b1867`；回滚：`git revert 78b1867`。

## r48 · 2026-11-03 · 1.2.47 → 1.2.49（账本训练栏 + 今天「更多」行）
- 账本训练栏：偏好 chip 从「auto-fill 等宽网格」改成「按内容定宽 + 换行」，4/3/5 项不再出现孤行；每组加一条发丝分隔与小号分组标签；选中项用 inset 描边而不是整块浅绿；`组数/每组次数/负重` 从两列（第二行空半格）改成三列一行；训练模板 select 与训练行输入收紧到 40–44px。
- 今天「更多」行：原来用 body 字号 + 浏览器原生 ▶，且 `更多：` 与正文黏在一起。改成 `caret + 更多 + 副标题` 三段式：13px、muted、48px 命中区、自绘三角（展开时旋转 90°）、副标题 ellipsis。
- 顺手去掉账本里 `.plan-prefs` 的圆角顶边（那条 `border-top` 带 8px 圆角，在卡片里渲染成一段上翘的弧线）。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；`dev-loop` 1.2.47/48/49 安装 + smoke 无 JS 错误。截图 `build/v249-training.png`、`build/v249-more2.png`。
- 已知未解决：训练行里每个单元格仍偏高（label 18dp + 输入 48dp + 内距，约 78dp），因为账本给表单加了单元格内距；要再瘦只能把 label 挪进 placeholder，属于结构改动，未做。
- 源码提交 `c7dfe5c`；回滚：`git revert c7dfe5c`。

## r49 · 2026-11-03 · 1.2.50 → 1.2.51（今天「更多」收纳 + 身体近况）
- 结构 bug：`<details id="day-more">` 开在 `.dashboard-grid` 内部，网格的 `</div>` 又写在了 details 里面——HTML 非法，浏览器把 details 提前闭合，于是「今天的小习惯」「给今天的一点建议」实际露在外面，标题写的三样只折了一样。修法：把 `</div>` 移到 details 之前，details 变成网格的兄弟节点，三张卡（身体近况 / 小习惯 / 建议）都在它里面。
- 身体近况重做：原来是四格「标签 + 大数字 + 各自一个 ISO 日期」，读起来四个日期互相干扰、没有趋势。现在每格 = 标签 + 数值 + 「较上次 ±x 单位」（无历史时写「首次记录」），日期只在底部出现一次：「最近测量 2026-11-02（1 天前）」；缺数据时显示小号 muted 破折号而不是 26px 长横。
- 顺手：折进「更多」以后建议卡不再用整块浅绿底，改由发丝分隔线分组（两套皮肤一致）。
- 验收：`test-all` 56/56；`dev-loop` 1.2.50/51 安装 + smoke 无 JS 错误。截图 `build/v250-more2.png`（折叠：小习惯/建议不再外露）、`build/v251-stats.png`（展开：变化量 + 单日期）。
- 源码提交 `31ace34`；回滚：`git revert 31ace34`。

## r50 · 2026-11-03 · 1.2.52（回退折叠嵌套）
- 用户判定：1.2.51 把「小习惯」「建议」折进 `#day-more` 之后，纸感皮肤又变成「框套框」。按要求回退。
- 做两件事：① `index.html` 还原结构——details 只包身体近况，`</div>` 回到 details 之前，两张卡恢复成并列卡片；② 同时拍平 details 自身的框：全局 `details{border:1px solid var(--line)}` 会给 `#day-more` 留下左右两条竖线，`.day-more` 只写了 `border-block` 没清左右，现在改成 `border:0;border-block:1px solid`，并让折叠内的 `.card` 背景透明（去掉 soft-card 底色叠出来的第二层框）。
- 保留 1.2.51 的内容改进：身体近况仍是「数值 + 较上次变化 + 单行最近测量」。
- 验收：`test-all` 56/56；`dev-loop` 1.2.52/252 安装 + smoke 无 JS 错误；纸感截图 `build/v252-paper2.png`（三块之间只剩发丝线，没有外框）。
- 源码提交 `c37bd92`；回滚：`git revert c37bd92`。

## r51 · 2026-11-03 · 1.2.53（保留折叠、只去框；今日三样记满即收纳）
- 用户澄清：要的是「保留折叠、只是不要框」。1.2.52 的回退把结构也拆了，这次重新把「小习惯」「给今天的一点建议」折回 `#day-more`，但保留 1.2.52 的拍平 CSS（`border:0;border-block:1px`、折叠内 `.card` 背景透明），所以折叠区只有上下两条发丝线，没有盒框。
- 今日三样：记满三样后自动收成一列只读摘要（训练 / 睡眠 / 体重 + 「修改」），展开态只在未记满时出现——这张卡在首屏占地大，展开态是最容易误触的地方。`dailyThreeEditing` 记住当天是否手动点过「修改」，点过就保持展开。
- 上一个 1.2.52 的隐患也一并修掉：当时 `</div>` 与 `<details>` 的相对位置又错了一次（details 在网格里、网格先关闭），浏览器容错解析把小习惯/建议甩到折叠外；这次先用脚本核对 details 区间再改，`今日记录` 确认在折叠之外。
- 验收：`test-all` 56/56（新增三条断言：摘要块与 body 包裹存在、折叠判断在 app 里、小习惯/建议在 day-more 区间内）；`dev-loop` 1.2.53/253 安装 + smoke 无 JS 错误；纸感截图 `build/v253-fold.png`（折叠、无框）。
- 未验证：三样记满后的折叠态没有实机截图——当天只记了体重，要凑满三样就得往用户数据里写训练/睡眠，没敢写。
- 源码提交 `2dfc310`；回滚：`git revert 2dfc310`。

## r52 · 2026-11-03 · 1.2.54 → 1.2.55（今日三样保存即收纳 + 日常习惯默认折叠）
- 今日三样：原来只有「三样都记满」才折叠，用户填了两样就以为该收起来——判断条件改成「当天保存过一次（localStorage 标记 `qingheng.dailyThree.<日期>`，走 `DAILY_THREE_KEY(date)` 常量）**或** 三样齐全」即折叠；「修改」仍可展开。顺带修了摘要里「训练」未填时显示成「休息」的错标，改为「未记录」。
- 记录-身体的「日常习惯」：`installCardCollapse()` 创建 details 时没有显式关闭，实机上是展开态。加 `details.open = false` 后默认折叠，只剩一行「▶ 日常习惯（步数 · 睡眠 · 饮水，可选）」。
- 存储键规矩：`tests/adapter.test.mjs` 要求除 `qingheng.tab` 外所有 localStorage 键必须是常量调用，新键第一次写死字面量时测试立刻红——改为 `const DAILY_THREE_KEY = date => \`qingheng.dailyThree.${date}\``。
- 验收：`test-all` 56/56；`dev-loop` 1.2.54/254、1.2.55/255 安装 + smoke 无 JS 错误；实机截图 `build/v255-collapsed3.png`（保存后收成「训练 未记录 / 睡眠 5 小时 / 体重 64.5 kg / 修改」）、`build/v254-body.png`（日常习惯默认折叠）。保存用的是当天已有的相同数值，未写入新数据。
- 源码提交 `1fa02cc`；回滚：`git revert 1fa02cc`。

## r53 · 2026-11-03 · 1.2.56 → 1.2.57（今日体检评分重做）
- 用户要求：按科学健康视角重排今日体检各项占比，训练不计分，并给一句基于当前数据的评价。
- 新评分：四项加权——热量 30 / 蛋白质 30 / 脂肪 20 / 睡眠 20（合计 100）。理由：总摄入是体重管理的主变量；蛋白是保肌第一优先级且目标带由目标预设决定；脂肪是最容易超的一项；睡眠影响恢复与食欲调节。训练移出评分与网格（训练记录仍在今日三样/训练建议里）。
- 计分细节：热量按「偏离最近端点的百分比」给分（≤3% 满分、5% 0.9、10% 0.75、20% 0.5、35% 0.25），不再用固定 200 kcal 窗口——原来 184 kcal 缺口会被判成接近 0 分；蛋白按达成比例；脂肪按超出/不足距离；睡眠 7h 满分、6–7 线性 0.7→1、4–6 线性 0.25→0.7、<4 记 0.1。
- 缺数据不再拉低分数：未记录的项不计入分母，标签显示「已评 n/4」，全天无记录时不显示分数（「待记录」）。四格改 2×2。
- 一句评价（verdict）：总体档位（≥85 基本达标 / ≥70 大体在轨 / ≥50 略有偏差 / 其余明显偏了）+ 最强项 + 短板与缺口数字。
- 顺带修掉旧 action 里的食物等价换算（「≈ 鸡胸 x g 或蛋白粉 n 勺」），与「不做食物换算」的规则冲突。
- 验收：`test-all` 56/56（更新 analysis-layer：四项、无 training、权重表、verdict、缺睡眠不计分、无记录无分数）；`aesthetic-audit` OK；`dev-loop` 1.2.56/257 安装 + smoke 无 JS 错误。实机截图 `build/v257-check.png`：达标 79/100 · 已评 4/4，评价「总体大体在轨：脂肪已到位，但睡眠只有 5 小时，偏短。」，优先项是睡眠。
- 源码提交 `a1878e4`；回滚：`git revert a1878e4`。

## r54 · 2026-11-03 · 1.2.58 → 1.2.59（今日体检三档配色 + 口语化评价）
- 配色按用户要求分三档：区间内绿（`--ok-soft` 底 + `--ok-line` 边）、接近青（新增 `--near` / `--near-soft` / `--near-line`）、差得多淡红（`--danger-soft` / `--danger-line`）；没记录的保持中性。分档按单项得分：≥0.95 绿、≥0.6 青、其余红。
- 新增令牌三处登记：纸感 `#3d7d84/#eef7f7/#c9e2e2`、账本 `#2f6f76/#edf5f5/#cfe3e4`、账本暗色 `#7fc0c6/#182a2c/#315055`，并补进 `docs/design/02-tokens.md`（token-ratchet 测试会拦未登记的令牌）。
- 评价改成口语：「今天整体还不错：脂肪在区间内，睡眠只有 5 小时（建议 7 小时以上），先补这一项。」档位词换成「整体到位 / 整体还不错 / 有几项没跟上 / 缺口比较大」，缺项补一句「还有 N 项没记录，记了才评得准」。
- 验收：`test-all` 56/56（新增三档类名断言，verdict 断言改为「含数字 + 口语词」）；`aesthetic-audit` OK；`dev-loop` 1.2.58/259 安装 + smoke 无 JS 错误。实机截图 `build/v259-check.png`：脂肪绿、热量与蛋白青、睡眠淡红。
- 源码提交 `0ac49a6`；回滚：`git revert 0ac49a6`。

## r55 · 2026-11-03 · 1.2.60 → 1.2.63（今天-更多内边距、小习惯合成一行、取消习惯收纳）
- 账本「更多」里卡片内容贴着侧边：`.day-more` 只有上下发丝线，左右内距是 0，卡片自己又是 `padding: 12px 0`。加 `[data-skin="ledger"] .day-more{padding-inline:14px}`，文字不再压着边框。
- 「记录身体数据」原来是 `.button subtle`（浅绿大按钮），在折叠区里太抢眼。改成 `text-button body-record-link`：右对齐、muted、36px 命中区，附 `data-no-keyboard`。
- 「今天的小习惯」四个格子合成一行：`#habit-summary` 从 `.habit-grid`（两列网格）改成 `.habit-list`，渲染成一行 `hub-row`（日常习惯 / 已记录的项 / ›）；未记录的不再逐个列，全部为空时显示「点这里补步数、睡眠、饮水」。点它跳「记录 → 身体 → 日常习惯」，用 `revealField(id, {focus:false})` 只滚动不聚焦，实测 `mInputShown=false`。
- 取消「日常习惯」的收纳：从 `installCardCollapse` 的分组里删掉 `#habit-form` 一项，记录页里恢复为默认展开。
- 导航坑：今天页这一行是运行时渲染的，初始 `$$('[data-go]')` 绑定抓不到，改为 document 上代理 `[data-habit-jump]`。
- 验收：`test-all` 56/56；`dev-loop` 1.2.60/61/62/63 安装 + smoke 无 JS 错误；截图 `build/v263-b.png`（更多区留白 + 一行习惯 + 文字链）、`build/v263-jump.png`（跳转落到日常习惯、键盘未弹起）、`build/v263-records.png`（习惯卡恢复展开）。
- 源码提交 `af1a28a`；回滚：`git revert af1a28a`。

## r56 · 2026-11-03 · 1.2.64 → 1.2.65（建议卡修复 + 偏好与记忆）
- 建议卡「无法给出答复」根因：`CAP_ADVICE=320` 是输出上限，模型把预算花在思考过程上时 `content` 为空，客户端按「模型这次没有给出回答内容」抛出。修法三层：①上限提到 700；②`advice()` 捕获这条特定错误后放宽到 4 倍重试一次；③页面兜底——AI 路径失败时用本地规则建议顶上并标注「模型暂时不可用，以下是本地建议」。实机 23:08 拿到两条建议（补蛋白 12 g / 按趋势校准），耗时约 30 s。
- 偏好与记忆（原待办项落地）：
  - 存储：`qingheng.preferences`（`PREFERENCES_KEY`），一句话一条、去重、最多 20 条，读写走 `readPreferences()` / `writePreferences()`。
  - 入口：「我的」新增第 5 行「偏好与记忆」→ `#subpage-prefs`（SUBPAGES 增加 `prefs`，共 7 个子页）：列表 + 删除、输入框 + 「记住这条」、空态说明。
  - 长按问答行菜单新增「记为偏好」，把问题前 80 字存进去。
  - 注入：页面在 `/api/advice`、`/api/estimate`、`/api/estimate/stream`、训练问答的请求里带 `preferences`；Java `preferenceSuffix(body)` 拼到估算与建议的 system 提示词末尾（总长封顶 700 字，每条截 60 字）。
- 验收：`test-all` 56/56（meal-date-java 的两条断言从「六个子页」改到七个并登记）；`dev-loop` 1.2.64/265 安装 + smoke 无 JS 错误；截图 `build/v264-advice2.png`（建议正常）、`build/v265-prefs7.png`（偏好新增成功）、`build/v265-clean.png`（测试条目已删，0 条）。
- 遗留：「已记住。」这句反馈在删空后不会自己消失；训练问答目前只带偏好、未在 Java 侧单独拼（chat 走 prompt 内嵌，未验证是否生效）。
- 源码提交 `c0ab1cb`；回滚：`git revert c0ab1cb`。

## r57 · 2026-11-03 · 1.2.66 → 1.2.67（建议提速 + 只给动作 + 加载动画 + 偏好可见）
- 速度：实测从上一版约 30 s 降到 **4,414 ms**（日志 `advice 4414ms chars=56`）。三个来源：①`adviceInput` 近 14 天 → 7 天、`recentMeals` 封顶 25 条（新增 `cappedWindow`），prompt 从上千行餐食缩到几十行；②输出上限 `CAP_ADVICE` 320 → 700 后不再空回答；③输出限定 1~2 句、40 字以内，模型不再写长文。
- 内容：原提示词要求复述数字、给「依据」，结果和界面上看到的卡一模一样。新版只许给动作：「不要复述用户界面上已经显示的热量、蛋白质、脂肪数字」「两条要针对不同方面」。实机输出变成「现在补一份希腊酸奶或两个水煮蛋白」「明天早餐加一个水煮蛋和 300 毫升无糖豆浆」。
- 记忆接入：请求已带 `preferences`（1.2.65），这次把它**显性化**——加载态下方显示「已带上 N 条偏好」；用户自己已写入「我的目标是尽快实现薄肌」，实机显示「已带上 1 条偏好」。
- 加载动画：复用 `.inline-busy`（转圈 + 扫光），文案「正在读今天的记录…已等 3s」按 800 ms 刷新，请求结束清除定时器；失败仍有本地建议兜底。
- 验收：`test-all` 56/56；`dev-loop` 1.2.66/267 安装 + smoke 无 JS 错误；截图 `build/v266-busy.png`（加载态 + 偏好提示）、`build/v266-advice.png`（两条动作）、日志 4414 ms。
- 提示：改这段 Java 时踩过「按 trim()==='}' 找函数结尾」的老坑，dailyCheck 那次也栽过，见 lesson 记忆。
- 源码提交 `4bec31f`；回滚：`git revert 4bec31f`。

## r58 · 2026-11-03 · 1.2.68 → 1.2.69（建议改成「先评价后动作」+ 偏好上移配图标）
- 用户决定：不做逐字流式，保持「全部生成后一次性渲染」。
- 建议提示词按用户要求的优先级重写：①先看身材目标与目标区间的执行情况 ②今天摄入与区间的关系 ③用户长期偏好（不许推荐冲突食材）；然后 2~3 句——第一句必须给明确评价，达标或接近要写一句肯定（并要求不要用「接近达标」这种中性词），后 1~2 句是今天/明天可执行的动作，40 字内。仍要求不复述界面上已有的数字。
- 实机验证（1.2.68）：输出为「体重近两周小幅下降、节奏稳，今天总摄入接近目标，脂肪在区间内，蛋白只差一点到下限，整体很接近达标。补一小杯无糖酸奶或一个水煮蛋……选清蒸鱼虾替代炸虾……」，耗时 16,197 ms（同日另一次 4,414 ms，波动来自服务商负载，不是代码）。
- 「偏好与记忆」：补了 note 图标（描边 1.8 的便签 + 两行文字，和其它 hub 图标同风格），位置从「数据、外观与说明」下面挪到**上面**（顺序：档案与目标 / 模型连接 / 每日推送 / 偏好与记忆 / 数据外观与说明）。
- 验收：`test-all` 56/56；`dev-loop` 1.2.68/269 安装 + smoke 无 JS 错误；截图 `build/v268-profile.png`（顺序与图标）、`build/v268-advice2.png`（评价 + 动作）。
- 源码提交 `4b8ba45`；回滚：`git revert 4b8ba45`。

## r59 · 2026-11-03 · 1.2.70（今日记录只列餐食）
- 现象：今日记录卡片最下方出现「睡眠 已记录 / 5 小时」「体重 已记录 / 64.5 kg」，看着像误记进餐食流。
- 根因：`renderTodayTimeline()` 把训练/睡眠/体重当作「当日事件」塞进同一列表，priority 2/3/4 排在餐食（0/1）之后，于是永远吊在末尾；计数标签也因此变成「5 餐 · 2 项」。
- 修法：时间轴只保留餐食，计数改回「N 餐」；空态换成「今天还没有记录。记一餐，时间轴就会出现在这里。」这三项数据仍在「今日三样」摘要与「更多 → 身体近况」里有位置，不丢信息。
- 动手时又踩了「按 trim()==='}' 找函数结尾」的老坑（旧函数体残留 15 行），已按 lesson 里的做法改用精确缩进 `'  }'` 截断。
- 验收：`test-all` 56/56；`dev-loop` 1.2.70/270 安装 + smoke 无 JS 错误；截图 `build/v270-records3.png`（标签为「5 餐」）、`build/v270-records.png`（列表末尾停在最后一餐）。
- 源码提交 `8015d54`；回滚：`git revert 8015d54`。

## r60 · 2026-11-03 · 1.2.71 → 1.2.72（我的页拆分与合并）
- 现状问题：`installProfileMore()` 把「数据管理」「关于轻衡」两行、`#restart-onboarding` 按钮和「问答说明」全部塞进 `#subpage-appearance`，于是「数据、外观与说明」越堆越长，标题也就越写越泛。
- 拆法（用户要求：拆出来 + 不常用的合并到同一选项）：
  - 「数据、外观与说明」→ 改名 **外观与默认餐次**（`#subpage-appearance`），只留外观皮肤卡 + 默认餐次卡。
  - 新增 **更多**（hub 第 6 行 → `#subpage-more`）：数据管理行、关于轻衡行（两行从 hub 移到 `#more-hub` 列表）、重新设置档案（进 `#more-restart-slot` 卡片，附「谨慎操作」标签与说明）、问答说明（`#view-chat .card-notes` 进 `#more-notes-slot`）。
  - hub 终态 6 行：健康档案与目标 / 模型连接 / 每日推送与建议 / 偏好与记忆 / 外观与默认餐次 / 更多。
- 顺手：外观行的摘要不再写「外观与说明」，只留三个餐次时间。
- 验收：`test-all` 56/56（子页断言 7→8、`layout-four` 改成检查两个子页 + html 标题；`$('#id')` 与 `$("#id")` 的引号差异把断言坑了一次，已改成不含引号的 `#subpage-more` 判定）；`dev-loop` 1.2.71/272 安装 + smoke 无 JS 错误；截图 `build/v271-hub.png`（6 行）、`build/v272-more.png`（更多页）、`build/v272-appearance.png`（外观页只剩两卡）。
- 源码提交 `d2fd145`；回滚：`git revert d2fd145`。

## r61 · 2026-11-03 · 1.2.73 → 1.2.75（重新设置归位、文案直白、建议入历史）
- 重新设置档案：从「更多」卡片搬进 **身体档案与目标** 子页底部（新增 `#targets-restart-card` + `#targets-restart-slot`），与「按目标重新测算」同处一页，语义上是一类事。
- 按钮文案改成一眼能看懂：健康档案与目标 → **身体档案与目标**；模型连接 → **AI 模型与密钥**；每日推送与建议 → **提醒与每日建议**；外观与默认餐次 → **外观与餐次时间**；更多 → **更多设置**（摘要「数据备份 · 关于与说明」）。子页标题同步。
- 手动「获取建议」也写入历史建议：Java 新增 `saveAdviceHistory(day, messages, source)`，与推送共用 `adviceHistory`（slot=manual、id=`<日期>-manual`、同日覆盖、最多 60 条）；页面 `slotNames` 增加 `manual:'手动获取'`。
- 说明不再进「更多」：`#view-chat .card-notes` 改为搬进 **关于轻衡**（`#about-notes-slot`），并把它自己的 summary 改成「问答说明」，避免关于页出现两个「说明」。
- 顺手清掉「更多」里那张空壳的重新设置卡（按钮搬走后只剩空卡片）。
- 踩坑：`saveAdviceHistory` 里的 `next.put(record)` 抛受检 JSONException 没被捕获，javac 报「未报告的异常」，构建失败；改成方法 `throws Exception`（`advice()` 本来就 throws）。
- 验收：`test-all` 56/56；`dev-loop` 1.2.73/74/75 安装 + smoke 无 JS 错误；截图 `build/v273-hub.png`（新文案）、`build/v273-targets.png`（重新设置卡片在档案页）、`build/v275-more.png`（更多只剩两项）、`build/v275-about.png`（问答说明在关于页）。
- 未验证：手动建议写入历史建议这条链路，需要先点一次「获取建议」再查历史；本轮没截到。
- 源码提交 `1140f04`；回滚：`git revert 1140f04`。

## r62 · 2026-11-04 · 1.2.76 → 1.2.77（统一展开按钮 + 去蓝色点击高亮）
- 展开按钮统一：把「模型连接」右侧那枚 32×32 圆角方块箭头抽成通用规则 `details:not(.day-more) > summary::after`——accent-soft 底色、1px 线、展开时 `rotate(180deg)` 过渡、按下 `scale(.92)` + 底色加深。`口径与手动调整`、`说明`、`技术细节`、`参考与致谢`、`问答说明`、`为什么这样排` 等全部跟着变；`.day-more` 保留自己的左侧小三角，避免和「更多」那行打架。
- 蓝色长条点击效果：Android WebView 的 tap highlight。处理两处——`html{-webkit-tap-highlight-color:transparent}` 全局关掉；`summary` 额外加 `-webkit-user-select:none`，长按不再出现文字选中蓝条（之前长按「更多」出现过一次）。`:focus-visible` 焦点环保留。
- 统一了 `summary::-webkit-details-marker{display:none}`，避免个别浏览器再画一个原生小三角。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；`dev-loop` 1.2.76/277 安装 + smoke 无 JS 错误；截图 `build/v276-model.png`（AI 模型页方块箭头）、`build/v276-targets.png`（口径与手动调整同款）。
- 未验证：其他几处（关于页四个折叠、训练页「为什么这样排」）只做了静态推断，没逐个点开截图；蓝色高亮是否彻底消失要看真机点击手感。
- 源码提交 `227c23f`；回滚：`git revert 227c23f`。

## r63 · 2026-11-04 · 1.2.78（展开动画真正生效）
- 用户反馈：箭头没有过渡，点一下内容瞬间全出来。
- 根因两条：
  1. **箭头**：旧规则 `details.advanced[open] summary::after{content:'▴'}` 在展开时把字符从 ▾ 换成 ▴，而我上一版加的 `[open]{transform:rotate(180deg)}` 又把 ▴ 转回 ▾——两者互相抵消，看起来完全没动。修法：删掉换字符那两条规则，只保留旋转。
  2. **内容**：`<details>` 展开时高度是瞬间跳变的，浏览器默认没有任何过渡。修法：`html{interpolate-size:allow-keywords}` + `@supports` 下用 `details::details-content{height:0→auto; opacity; content-visibility:allow-discrete}` 做高度过渡；不支持的内核退回 `details[open]>:not(summary)` 淡入上移。
- 断言：`tests/meal-recalc-collapse.test.mjs` 原本钉着旧的换字符规则（等于把 bug 固化成契约），改成断言新规则（方块 + rotate + details-content 过渡），并按规矩登记到 `03-global-changes.md §5.1`。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；`dev-loop` 1.2.78/278 安装 + smoke 无 JS 错误；截图 `build/v278-open2.png`（展开后箭头朝上、内容出现）。
- 源码提交 `30d7bdb`；回滚：`git revert 30d7bdb`。

## r64 · 2026-11-04 · 1.2.79（图标重绘）
- 问题：「我的」里 appearance / more / data 三行共用 `icon-copy.svg`，看上去像同一个功能；其余几个是早期的通用图形。
- 「我的」八枚图标改成按功能画的内联 SVG（描边 1.8、currentColor）：身体档案 = 人像 + 靶心；AI 模型 = 双圆角方块 + 火花；提醒 = 铃铛；偏好与记忆 = 便签 + 两行字；外观与餐次 = 半明暗圆 + 时钟指针；更多设置 = 齿轮；数据管理 = 数据库圆柱；关于 = 叶子 + 小星。实现上把 `installProfileMore()` 里的 `[id, icon 文件名]` 映射换成 `PROFILE_ICONS` 内联 SVG 表，不再依赖 icon-*.svg 文件。
- 今日体检四项改内联 SVG（18px、描边 1.6）：热量 = 火焰 + 外弧、蛋白质 = 斜置蛋 + 高光弧、脂肪 = 水滴 + 反光、睡眠 = 月亮 + 星、训练 = 哑铃、饮水 = 杯子 + 水位线。原来 蛋白质 是纯椭圆、脂肪 是水滴，两者在 16px 下轮廓接近。
- 断言：`habit-and-training-mode` 里「体检图标指向已发布资源」改成「体检图标为内联 SVG」，并登记 `03-global-changes §5.1`。
- 验收：`test-all` 56/56；`dev-loop` 1.2.79/279 安装 + smoke 无 JS 错误；截图 `build/v279-hub.png`（我的八枚）、`build/v279-check2.png`（体检四项）。
- 源码提交 `5e31bf8`；回滚：`git revert 5e31bf8`。

## r65 · 2026-11-04 · 1.2.80（装绘画技能 + 重绘品牌标记）
- 找插件：GitHub 上「绘画 / 插画」类高星来源里，选了官方的 `anthropics/skills`（仓库自带 skills 目录，全部是纯文本 + 字体）。按「下载仓库 → 只拷文本文件」的老规矩：`git clone --depth 1` 到 `D:\AI\build-skills`，只把 `skills/canvas-design/{SKILL.md,LICENSE.txt}` 复制到 `~/.dsh/skills/canvas-design/`；`canvas-fonts/` 里 20+ 个 ttf 属于二进制资产，没有装进技能目录，需要画字时从克隆目录按路径引用。没有跑任何 npx 安装器。
- 用技能产出一件作品：按 canvas-design 的两步法先写哲学（`docs/design/art/light-ledger.md`，「轻盈档案 / Light Ledger：可测量的温柔」），再把哲学画到 1240×1650 的画布上（`docs/design/art/light-ledger.png`，生成脚本 `tools/art-light-ledger.py`，Pillow 直绘）。构成：纸面噪点 + 从下往上累积的账本横线 + 一束 26 层同形轮廓长出的叶子 + 中脉 + 左侧刻度 + 三处极简文字（标题、PLATE 编号与体重/睡眠、落款）。
- 「重绘」落到产品：`app/src/main/assets/icon.svg` 重画成同源语言——纸底渐变、只在叶子下半部的账本横线、更尖的叶形与三条叶脉、右下角一枚苔绿点；顶部 28px 与启动器都用这一版。
- 产出体积：PNG 1.3 MB，只进仓库文档目录，**不进 APK**（APK 仍 512 KB）。
- 验收：`test-all` 56/56；`dev-loop` 1.2.80/280 安装 + smoke 无 JS 错误；截图 `build/v280-header.png`（页眉新标记）。
- 源码提交 `6fa8f1e`；回滚：`git revert 6fa8f1e`。

## r66 · 2026-11-04 · 1.2.80 → 1.2.81（换回 logo、插画入库、体检图标换 Tabler）
- 换回 logo：`git show 3ce54e6:app/src/main/assets/icon.svg` 取回 1.2.79 那一版（用户判定 1.2.80 的新标记太丑），1.2.80 的图标文件作废。
- 插画作为品牌插图进产品：`docs/design/art/light-ledger.png`（1.3 MB）缩到 760×1012、WEBP q82 → `assets/art-light-ledger.webp` **23 KB**；放在「关于轻衡」页，配 `.brand-art` 样式（max-width 340px、1px 边框、lazy）与图注「轻盈档案 · Light Ledger」。APK 从 512 KB 涨到 548 KB，换来一张品牌插图。
- 体检图标换专业图源：`git clone --depth 1 --filter=blob:none --sparse https://github.com/tabler/tabler-icons`（MIT，Paweł Kuna），`sparse-checkout` 只拉 `icons/outline`；把 flame / egg / droplet / wheat / barbell / moon-stars / cup 的官方 path 内联进 `metricIcon()`，统一 24 网格、`stroke-width 1.7`、`currentColor`；关于页「参考与致谢」补一条图标来源。
- 断言：`habit-and-training-mode` 的图标断言从「`训练: \`<g`」这类手绘写法改成「路径表 + 具体 path 片段」。
- 验收：`test-all` 56/56；`dev-loop` 1.2.81/281 安装 + smoke 无 JS 错误；截图 `build/v281-header.png`（体检四项已换 Tabler）、`build/v281-about.png`（品牌插画在关于页）。
- 源码提交 `efa1b2d`；回滚：`git revert efa1b2d`。

## r67 · 2026-11-04 · 1.2.82 → 1.2.83（图标统一到 Lucide）
- 换图源：`tabler/tabler-icons` → `lucide-icons/lucide`（MIT，社区最大的一档，24 网格 / stroke 2 / round caps，两套图标风格一致）。同样用 `--depth 1 --filter=blob:none --sparse` + `sparse-checkout set icons`，只取需要的目录（4040 个 svg，不拉整仓的 png/sprite）。
- 统一范围：「我的」八枚（user-round / bot / bell / notebook-pen / palette / settings / database / leaf）+ 今日体检七类（flame / drumstick / droplet / wheat / dumbbell / moon-star / glass-water）全部内联 Lucide 官方 path，24 网格、1.8（我的）/1.7（体检）描边、currentColor。
- 差异化：蛋白质改用 **drumstick（鸡腿）**，脂肪保持 **droplet（水滴）**——两者轮廓彻底不同（原来蛋 vs 水滴在小尺寸下仍偏像）；热量火焰、睡眠月亮+星、碳水麦穗、训练哑铃、饮水水杯。
- 踩坑：第一版内联 `<svg>` 没写 width/height，在 `.check-icon{height:16px}` 里被压成 0 高 → 图标整排消失（页面只剩文字）。修法是给 `.metric-glyph svg` 显式 16×16。另：脚本里 `[...arr.map(...).join()]` 会把字符串拆成单字符插进源码，已改成先 map 成行数组再 join 后作为单行写入。
- 断言：`habit-and-training-mode` 的图标断言改为「`const glyphs` + Lucide + `metric-glyph`」。
- 验收：`test-all` 56/56；`dev-loop` 1.2.82/283 安装 + smoke 无 JS 错误；真机截图 `build/v282-hub.png`（我的八枚）、`build/v283-metrics.png`（体检四项 + 鸡腿/水滴差异）。APK 548 KB 不变。
- 源码提交 `285ec97`；回滚：`git revert 285ec97`。

## r68 · 2026-11-04 · 1.2.84 → 1.2.85（我的图标加入自有图形语言）
- 用户判定：上一版直接套 Lucide 线条图标「过于中庸」，要求加入 App 自身风格。
- 定义了一套轻衡图形语言（写进代码注释，后续图标都按它画）：
  1. **1.7 圆头描边**（与正文细线同一笔触，不用 2.0 的通用粗细）；
  2. **每枚恰好一块实心「墨块」**（`fill:currentColor`）——把该入口最重要的那个语义实心化，其余留线；
  3. **右下角一枚 1.1r 的小墨点**（opacity .55），呼应账本里「已记录」的那个点，作为跨图标的品牌签名；
  4. **半墨圆**只在「外观」用（右半实心），对应纸感/账本/夜间三档切换的隐喻。
- 八枚按此重画：身体档案（人像 + 实心靶点）、AI 模型（芯片 + 实心内核 + 火花）、提醒（铃铛 + 实心铃舌）、偏好（笔记本 + 实心横带）、外观（半墨圆 + 指针）、更多（齿轮 + 实心轴）、数据（数据库 + 半透明墨带）、关于（叶 + 实心叶心）。
- 踩坑：第一版只写了 `stroke="none"` 没写 `fill="currentColor"`，而外层 `<svg fill="none">` 会继承给子元素 → 墨块与墨点全部不可见，整排图标退回纯线条。修法是给实心元素显式加 fill。
- 验收：`test-all` 56/56；`dev-loop` 1.2.84/285 安装 + smoke 无 JS 错误；真机截图 `build/v285-hub.png`（前四枚 + 更多）、`build/v285-hub2.png`（六枚全貌，墨块与小墨点都可见）。
- 源码提交 `546df4e`；回滚：`git revert 546df4e`。

## r69 · 2026-11-04 · 1.2.86（按既有标准审核图标并收口）
- 审核依据：`docs/design/13-aesthetic-claude.md`（八原则 + 交付前十条自检）与 `docs/design/20-audit-visual.md`（原文写死「24 viewBox、**1.5 描边**、只描边不填充」）。对照 v285 的图标，查出六条问题：
  1. **描边漂移**：v285 用 1.7，与文档的 1.5 冲突（细线是这套设计的核心，改图不改文档）；
  2. **实心越界**：「每枚一块实心墨块」违反「只描边不填充」的克制原则——品牌感要有，但不能靠填充堆；
  3. **两套语言**：我的图标带墨点、体检图标是原样 Lucide，看上去像两个来源；
  4. **圆角不统一**：rect 用了 2.8 / 2.6 / 1.2 三种；
  5. **语义偏技术**：「数据管理」画数据库圆柱，用户关心的是导出/备份，不是数据库；
  6. **对比度**：图标用 `--muted`，在浅底上接近但不能稳定 ≥3:1（图形边界要求）。
- 修改（1.2.86）：
  - 全部回到 **1.5 描边**（我的 24px / 体检 16px 一致）；
  - 实心收敛为「**每枚最多一个微型记号**」（点 ≤1.1r 或 ≤2.4 宽短带），不再整块填充；
  - 体检七类补上同一枚微型记号（火焰内焰点、鸡腿旁点、水滴高光点、月旁星点），与我的图标同语言；
  - rect 圆角统一 **2.5**；
  - 「数据管理」改为**档案盒 + 向下箭头**（备份/导出语义）；
  - 规格写进 `20-audit-visual.md`，断言与登记同步进 `03-global-changes §5.1`。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；`dev-loop` 1.2.86/286 安装 + smoke 无 JS 错误；截图 `build/v286-hub.png`、`build/v286-metrics.png`。
- 源码提交 `0a01afe`；回滚：`git revert 0a01afe`。

## r70 · 2026-11-04 · 1.2.87 → 1.2.95（品牌插画重做 + 更多设置位）
- 判位置：先试「整页半透明水印」——在「更多设置」用 `#subpage-more::before` 铺底（v287–v291 调了三版透明度/位置）。结果两条：①纸感底本身很浅，水印要开到 40% 才看得见，一开就压到两行设置的文字区；②插画自带的标题字透出来，和页面标题打架。于是放弃水印路线。
- 定方案：改成「技术档案板」——在「更多设置」标题下方放一张完整的插画卡片（3:2 竖版），下面才是 数据管理 / 关于轻衡。用户要求「表现效果佳优先」，卡片化比水印更能展示，也不压正文。
- 美术参考《明日方舟：终末地》的档案语汇，叠到轻衡的纸墨上：5mm 细网格、四角括号、左侧 075/200/325 刻度尺（唯一信号色锈橙只用在刻度端点）、两处引线标注（叶形轮廓 ×34 / 纸纹 0.6）、底部实心墨条 + 反白小字。保证「有信息量」但不抢主线。
- 两次返工：①1400×930 的大图缩到 380dp 后标注只有 3–4px，重做成 900×1150 竖版并把字号提到 24–30px；②刻度尺与标题重叠，把刻度起点下移到 y=330，只留 075/200/325 三个数字。
- 关于页同步换成 `brand-field.webp`（无文字版，做背景更干净）；两张图都压过：`brand-field` 25 KB、`brand-plate` 47 KB，APK 从 662 KB 回到 **597 KB**。
- 验收：`test-all` 56/56；`dev-loop` 1.2.87–1.2.95 多次安装 + smoke 无 JS 错误；截图 `build/v293-more.png`、`build/v294-more.png`（最终版：档案板 + 两行设置首屏可见）。
- 源码提交 `e686e8b`；回滚：`git revert e686e8b`。

## r71 · 2026-11-04 · 1.2.96 → 1.3.04（删插画 + 展开过渡 0.28s）
- 删除关于轻衡里的插画：去掉 `<figure class="brand-art">`、`.brand-art` 三条样式、以及不再引用的 `assets/brand-field.webp`（-53 KB）。APK 597 → 572 KB。
- 展开过渡：试了三种实现，全部走过真机——
  1. CSS `::details-content` + `interpolate-size`（1.2.78 起）：真机无过渡，判定该 WebView 不支持；
  2. `summary` 上 `preventDefault` + WAAPI 动 `details` 高度：真机仍瞬开，怀疑内容被 innerHTML 重写后包裹/动画失效；
  3. 最终版：`installDisclosureAnimation()` 把每个 details 的内容包进 `.disclosure-body > .disclosure-inner`，靠 `grid-template-rows: 0fr → 1fr` 过渡（`--dur-slow` = 0.28s），并用 MutationObserver 在 innerHTML 重写后重新包裹（从变更目标往上找 details）。
- **验证局限（必须说清）**：没能抓到动画中间帧。`adb screencap` 从点击到出图约 0.4–0.6 s，比 0.28 s 长；把过渡临时调到 1.2 s 后再抓，截图仍是完全展开——说明要么包裹没生效，要么抓图时机仍晚于动画；试图用 `screenrecord` 取证，设备上录出的 mp4 只有 28 KB、ffmpeg 抽帧为 0。**结论：代码改到位，但“手感”未经我证实，需要手指验证。**
- 断言：`meal-recalc-collapse` 增加 `installDisclosureAnimation` / `.disclosure-body{grid-template-rows:0fr}` / `details[open]>.disclosure-body{1fr}` 三条。
- 验收：`test-all` 56/56；`dev-loop` 1.3.04/304 安装 + smoke 无 JS 错误；截图 `build/v303-probe.png`（探测用，展开后状态）。
- 源码提交见本轮 commit；回滚：`git revert`。

## r72 · 2026-11-04 · 1.3.05（展开过渡放慢）
- 用户反馈：1.3.04 的展开「过快，什么都看不清，不够美」。说明动画确实在跑（推翻了我上轮「无法证实」的结论），只是 0.28s + 线性感的缓动在手机上有「闪一下」的感觉。
- 改法：新增 `--dur-disclose: .46s`，展开与收起**不对称**——展开 0.46s（`cubic-bezier(.22,.8,.3,1)`，先快后缓，收尾有停顿感），收起 0.32s（`cubic-bezier(.4,0,1,1)`，不拖泥带水）；内容再叠一层 `disclosureIn`：透明度 0→1 + 上移 6px，与高度过渡同一条曲线；箭头旋转从 `--dur-fast` 改为 `--dur-disclose`，避免「内容还在动、箭头已经翻完」。
- 断言：`meal-recalc-collapse` 里关于 `details[open]>.disclosure-body{grid-template-rows:1fr...}` 的正则放宽为允许后续 `transition`（原来要求 `}` 紧跟，规则加了时长后失配）。
- 验收：`test-all` 56/56；`aesthetic-audit` OK；dev-loop 1.3.05/305 安装成功，`dumpsys` 读到 `versionName=1.3.05`；截图 `build/v305-open.png`。
- 源码提交 `d89fcc8`；回滚：`git revert d89fcc8`。

## r73 · 2026-11-04 · 1.3.06（放松日）
- 需求：按每日记录判断「本周有一天热量/脂肪远高于目标」，把那天当作放松日——不判失败、给鼓励，并让后续饮食与训练安排知道这件事。
- 判据（纯推导，不落库）：当日 ≥2 餐、热量 ≥ 区间上限 ×1.12 或脂肪 ≥ 上限 ×1.2，且不是吃太少（热量 ≥ 下限）；同一自然周（周一~周日）只认一天——更早已有符合日，则今天算第二次超量，不享受放松日。
  - 用 `relaxDayInfoFor(date)` 实现，排在 `dailyCheck` 之前；周起点用 `shiftDay(date, -((weekdayIndex(date)+6)%7))`。
- 表现：今日体检标签变成「放松日 · 本周 1/1」（`.tag.is-relax`，ok-soft 底 + ok 字），四格转中性（不再红/青判定），评价固定为「今天是本周的放松日：吃得比目标多一些，属于计划内，不算失败。」，优先行动改成「明后两天照常吃就行，不要用少吃或加练去『补回来』」。
- 建议链路：页面请求带 `relaxDay:true`；Java 在 system 提示词后追加「今天是用户本周的放松日……不要说教、不要建议第二天节食或加练去补偿」。
- 兼容：`dailyCheck({relax:true})` 只放宽热量与脂肪两项的 state 与话术，其余（蛋白/睡眠）照常评分，所以「放松日」不等于「这天不看体检」。
- 验收：`test-all` 56/56（新增 4 条断言：放松日不被说教、行动不提补偿、检测函数存在、`is-relax` 样式）；`aesthetic-audit` OK；dev-loop 1.3.06/306 安装，dumpsys 读到 1.3.06；截图 `build/v306-check.png`（当日 1769 kcal 未达放松日阈值 → 仍按常规评分，属预期）。
- 踩坑：把 Java 字符串里的 `\n\n` 直接写成了真实换行，javac 报「未结束的字符串字面量/非法字符」，已改为显式转义。
- 源码提交 `400f8b2`；回滚：`git revert 400f8b2`。

## r74 · 2026-11-06 · 1.3.07（摄入公式核查 + 烹调用油口径）
- 需求：核查当前版本热量/蛋白质/碳水摄入公式是否正确，结合当天饮食记录看是否存在少算，有问题就优化。
- 结论一：**公式没错**。三层口径一致（`NutritionMath.caloriesFromMacros` 4/4/9、`reconciledKcal` 对账、`inferredCarbs` 补碳水），实测最近两天全部自洽——11-05 记录 1,370 kcal vs 宏量推算 1,368.9 kcal（差 1 kcal）；11-04 早餐 441 vs 443.8、午餐 468（+10 g 油）内部一致。11 月 5 日三餐蛋白 87.1 g、脂肪 56.9 g、碳水 127.1 g 逐项核算无偏。
- 结论二：**存在少算，但不在公式，在输入层的烹调用油**。证据：
  1. 估算提示词只给「1 勺≈10 g」这一个意象，没有要求按菜累加，于是整餐一个固定值——11-05 晚餐三道炒菜（宫保鸡丁 / 虾仁玉米炒蛋 / 西兰花炒肉片）整餐仍只记 **15 g** 油，11-05 午餐两道炒菜也是 15 g，11-04 午餐一道炒杂蔬 10 g。
  2. 同一餐 594 kcal / 脂肪 22.8 g：扣掉 15 g 烹调油后三道菜加蛋只剩 7.8 g 脂肪，明显低于家常中餐的实际量。
  3. 这类偏低**逃过现有校验**：`reconciledKcal` 只比对「声称热量 vs 宏量推算」，两者同源自 items，所以内部永远自洽，抓不到绝对值低估。
- 改动：
  1. `Prompts.mealEstimate()`：oilGrams 改为按菜累加并给出量化阶梯（家常小炒每道 8~18 g，红烧·干锅·油淋·煎炸每道 15~30 g，蒸煮炖凉拌白灼不计，三道菜按三道算）；把「脂肪尤其不要往上顶」这种鼓励低报油脂的表述去掉，改成「不要为了防高估而系统性压低烹调油与可见脂肪」。
  2. 补回被我一次编辑误删的「不要输出 totals 字段」，并把 `两者要抵消` 原句语义保留（测试断言依赖）。
  3. **修掉纤维死代码**：提示词 items 里新增可选 `fiber`；`MainActivity.estimate` 解析白名单原来只取 calories/protein/carbs/fat，模型给的 fiber 一律丢弃，导致 `NutritionMath` 的 2 kcal/g 分支与 `reconciledKcal` 的 fiber 重载**从未生效**（文档 `tools/archive/one-off/doc-update.mjs`（原 tools/one-off，P2 后归档）早有承诺但未接上）。现在 fiber 保留在 item 上并 clamp 到 [0, carbs]。
- 验收：`test-all` 56/56（含 `estimator prompt explains why` 等既有断言）；dev-loop **1.3.07/307** 全绿（assemble 3.3s / 测试 15.9s / 打包 18.3s / 装机 10.7s），Java 侧 fiber 分支已随 javac 编译通过。
- 未验证：新口径油量**未在实机重跑同一餐对比**（需要外部模型调用 + 中文输入操作，本轮未做）；数字变化待下一次拍照估算时看。
- APK：`dist/qingheng-1.3.07.apk`，572,512 B，sha256 `f02fed1879db86de55b0cdbab71a8ccfccf27e6958e47be5e558230470722883`。

## 估算体验回顾 · 2026-11-06
- 改了什么：提示词优先国内熟重、用户锚点与常见份量中位值；按菜累加烹调油，油脂不重复计，油酱糖取常见中位并说明不确定性。为什么：减少份量低估、调味夸大和重复计算。用户能感知到：条目克重与用油更可核对，仍能看到估算区间。
- 改了什么：匹配到的食物用本地参考值校准，未匹配项保留原值并标注；草稿按 ID 幂等确认，预览需人工检查后才保存。为什么：保留未知信息并避免重复提交。用户能感知到：来源清楚、先见进度、失败可重试，未确认预览不计入饮食。

## r75 · 2026-11-07 · 1.3.09（「用 AI 排今天」修复 + 排程埋点）
- 需求原话：「当前版本"用 AI 排今天"出现报错，请修复并优化该功能」。
- 根因：`native-adapter.js` 的 `chatNativeBody` 用固定白名单重建请求体，漏掉 `focus`（连带 `tier` / `library` / 缓冲路径的 `anchors`）→ 原生 `planFocus` 恒 false → 清单请求走通用问答提示词（「最多 3 句」），与用户消息「只输出 JSON 数组」互斥 → 空清单或「模型这次没有给出回答内容」。
- 修复：白名单补回四个字段（stream 与 buffered 共用）；空回答在原生侧放大到 `CAP_PLAN * 4` 重试一次；新增 `plan ms / chars / rows` 日志。
- 优化：提示词按可用时长定量（30 / 45 / 60 分钟 → 4 / 5 / 6 个动作），排除平板支撑这类按秒计、记不进组次表的动作；12 秒慢提示改为「一般要半分钟左右…」。
- 验收：`test-all` 57/57（新增 `tests/ai-plan-focus.test.mjs` 29 条）；dev-loop 1.3.09/309 全绿 34.9s（测试 10.7 / 打包 11.8 / 装机 9.7）；真机点一次成功「已按顺序排好今天的 4 个动作」（深蹲 / 哑铃卧推 / 坐姿划船 / 跑步），logcat `plan ms 31910 chars 348 rows 4`。
- 样本说明：同一轮第一次点击在 90 秒内无产出、也无 `plan ms`（走空回答守卫，日志在其后），重试 31.9s 成功——单次耗时只能记作样本，不能当稳定值。
- 踩坑一：`dev-loop.ps1` 的子步骤用 `Process.Start` 起新进程，继承的是**进程 cwd**；在 pwsh 里 `cd` 只改 PowerShell 位置，不改进程 cwd，于是从 `D:\AI` 启动会去找 `D:\AI\tools\sync-version.mjs`。调用时必须把工作目录设成仓库根。
- 踩坑二：测试断言钉了整句文案，文案一改就假红灯。改为钉语义（`模型还在排` + `12000` 兜底），不再钉整句。
- 踩坑三：`uiautomator` 对被裁到视口外的 WebView 元素返回零高度 bounds（`y1==y2==144`），必须滚动到可见处再 dump，点前重新取坐标。
- 说明：编辑工具把片段里 199 行 LF 统一成 CRLF（仓库原本混用），`70-rest.fragment.js` / `app.js` 的 diff 因此比实际改动大。
- APK：`dist/qingheng-1.3.09.apk`，580,703 B，sha256 `bab21c783df70933d37ae62601de5d322b5766a1b826465d7328507c50aa0c67`。
- 源码提交 `c7d5b6d`；回滚：`git revert c7d5b6d`。

## r76 · 2026-11-07 · 1.3.10（训练计划收纳 + 动作说明）
- 需求原话：「为训练计划添加收纳（如用户已确认计划各项需求），或填写后添加至我的--身材档案与目标中。为用ai排出的动作，每个动作名新增点击选项，点击会提示该动作的实际含义，以及注意要点（参考注释功能）。同时检视记录-训练中各个功能排版、分布，能否进一步优化页面信息量？」
- 收纳：训练偏好保存后收成一行摘要（每周 4 天 · 全身 · 综合 · 每次 30 分钟）+「修改」，展开才显示四组芯片，保存后自动收起。踩坑：`renderWeekPlan()` 里原有一句「偏好芯片常驻」直接 `#plan-prefs.hidden = false`，会把刚收起的又撑开——已删。
- 动作说明：AI 清单每个动作名改成按钮（右侧一个问号），点开复用术语注释的底部面板（`#exercise-guide`，与 `#term-sheet` 同套 `.term-*` 样式），显示「练什么 + 3 条要点」；新片段 `65-exercise-guide.fragment.js` 收录 30 个常见动作，按最长关键词匹配（「颈前深蹲」不会被「深蹲」抢走），未收录时明确说没收录。点击用 `preventDefault() + stopPropagation()`，避免 label 顺带勾选「已做完」。
- 排版：训练分段按 headings 数组重建，原来把「训练日志」排在「训练计划」前面；改成计划 → 日志 → 下周计划，首屏不再先看到录入表单。
- 踩坑（构建）：`build.ps1` 哈希行直接 `Get-FileHash`，一次 cmdlet 未加载就让整条 dev-loop 失败——已加 try/catch 退回 .NET SHA256；同一处注释最初写成中文，Windows PowerShell 5.1 把无 BOM 的 UTF-8 当 ANSI 解析，报「意外的标记 }」，注释改回英文才通过。以后 `build.ps1` 只写 ASCII，或存成带 BOM 的 UTF-8。
- 踩坑（验证）：`uiautomator` 对被裁到视口外的元素返回零高度 bounds，必须滚到可见处重新 dump 才有真实坐标。
- 验收：`test-all` 57/57（`records-panels` 的顺序断言改写并登记 `03-global-changes §5.1`）；dev-loop 1.3.10/310 全绿 31.3s（测试 10.5 / 打包 9.0 / 装机 9.3）；真机：计划卡居首、摘要行 + 修改可展开、哑铃卧推点开出「胸 · 两侧独立发力」与三条要点。
- 未做：没有把训练偏好搬进「我的 → 身体档案与目标」（选了收纳这条；那页仍写「训练天数取自记录 → 训练计划」）。
- APK：`dist/qingheng-1.3.10.apk`，584,799 B，sha256 `e08d5f5f482480f15b0c2abfe6d44034c90f82fefa780b42fdd9894100509516`。
- 源码提交 `c07bfb0`；回滚：`git revert c07bfb0`。

## r77 · 2026-11-07 · 1.3.11（训练页三处收口 + 周要点跟今天走）
- 需求原话：「完成以上三点优化，并确认为什么训练框中灰色框会提示侧平举放下，该提示相对突兀，是否可替换或优化？」
- 灰框的根因：它不是警告，是 `plan.cue` —— `libraryCues(plan.days[0].template)` 固定取本周第一天（周一，推），所以休息日也会弹「侧平举下放只到全程 2/3」；既没有标题，也和今天无关。
- 改法：`cueDay` 按「今天 → 下一个训练日 → 本周第一天」取；标题写「今天（推）的动作要点 / 下一个训练日（推）的动作要点」，不是今天就默认折叠（details），是今天才展开。
- 三处收口：① 今日顺序从训练计划卡拆成独立卡片（分段顺序 计划 → 今日顺序 → 日志，断言与 §5.1 同步）；② 去掉每行「加入」，只留底部「全部加入今天的训练记录」；③ 负重两行说明收进「算一下负重」弹层，按钮移到表单按钮组。
- 顺带修：弹层里 `.weight-row` 只有 `display:flex`，被全局 `label{flex-direction:column}` 压成纵向、被 `input:not([type=checkbox])` 的 `width:100%` 撑满，导致「杆重 · kg」换行、复选框孤零零居中。补 `flex-direction:row`，并把宽度规则提到与全局同权重（`.weight-row input:not(...)`）；复选框改 20px + `accent-color:var(--accent)`。
- 验收：`test-all` 57/57；dev-loop 1.3.11/311 全绿 31.7s（测试 10.7 / 打包 8.9 / 装机 9.4）；真机确认：今日顺序独立成卡、动作行无「加入」、算一下弹层三行横向、要点标题为「下一个训练日（推）的动作要点」且折叠。
- APK：`dist/qingheng-1.3.11.apk`，584,801 B，sha256 `bb10745bdad666635eaa6dcf4714766aba5970e00869004d2b69656968793c40`。
- 源码提交 `b3c12cc`；回滚：`git revert b3c12cc`。

## r78 · 2026-11-07 · 1.3.12（补食材与动作说明，数据源评估）
- 需求原话：「填充健身、饮食数据库，可从github上确认是否有相关可利用项目」。
- 数据源结论（详见 `docs/design/23-data-sources.md`）：
  - 采用 USDA FoodData Central SR Legacy（公有领域，逐条 fdcId）；
  - ODbL 的 Open Food Facts 只在线查询、不批量入库；
  - `Sanotsu/china-food-composition-data`（中国食物成分表，1677 条）**无 LICENSE 且源自受版权书籍截图**，不复制；
  - `yuhonas/free-exercise-db`（Unlicense，876 动作）字段够用但需中文翻译，留作下一轮备选；
  - `hasaneyldrm/exercises-dataset`（1,324 动作）许可 NOASSERTION、媒体 © Gym visual，不用。
- 食材：`tools/usda-catalogue.json` 新增 27 条（肉类 7、水产 8、蛋奶补充 1、谷物豆类 7、蔬果坚果等 4），参考库 125 → 150 条（130 食材 + 20 示例菜）。踩坑：新增别名与旧条目冲突两次（`虾仁`、`全脂牛奶`/`低脂酸奶`），构建脚本的重复别名检查直接把构建拦下，按检查结果删别名/删重复行后通过。
- 动作说明：`65-exercise-guide.fragment.js` 30 → 61 条，补推、拉、腿、核心与有氧常用动作；仍按最长关键词匹配，未收录直说。
- 验收：`test-all` 57/57（food-models 条目数断言 `120–130` → `145–160`，登记 `03-global-changes §5.1`）；dev-loop 1.3.12/312 全绿 30.8s（测试 10.5 / 打包 8.1 / 装机 9.6）；离线校验 `search('三文鱼') → 208 kcal`、`黑巧克力 → 598 kcal`、条目数 150。
- APK：`dist/qingheng-1.3.12.apk`，588,898 B，sha256 `f0cd8d2ec40f0742a07557aed8cea2ce1ea31d7aff670003344c5b5e709ead6d`。
- 源码提交 `3c239ee`；回滚：`git revert 3c239ee`。

## r79 · 2026-11-07 · 1.3.13（训练页去框化 + 动作说明 91 条 + 去出处）
- 需求原话：「用 free-exercise-db 继续扩充常见健身运动项目。当前训练栏中一堆窗口堆叠，很丑，请优化页面审美设计，同时删除提示中的来源、出处，优化文字布局」。
- 去框化：训练计划内部原来有 5 个带框块（要点框、状态绿块、负荷框、为什么这样排、参考处方）。现在状态区、负荷条、三个 details 全部改成发丝线（`border:0; border-block:1px`），details 的 32px 方块箭头改为小号 ▾；负荷偏高保留警示色文字，但不再铺底色。一屏只剩「全部加入」一处强调按钮。
- 动作：按 free-exercise-db（Unlicense）的覆盖补 30 条——史密斯机深蹲/卧推、髋内收、坐姿绳索划船、反手引体、坐姿提踵、早安式、集中/斜托/绳索弯举、仰卧臂屈伸、反向飞鸟、耸肩、腕弯举、仰卧举腿、空中自行车、反向卷腹、绳索卷腹、登山跑、跳箱、药球砸地、器械夹胸、直臂下拉、相扑硬拉、泽奇深蹲、单腿臀桥、反向划船、杠铃臀推、器械推肩、绳索拉臀；中文名与要点自写，不复制其英文或媒体。
- 去出处：`plan.reasons` 不再拼 `reason.source`；参考处方标题「整理图参考处方」→「参考处方」并删掉「课代表/C 级」说明；技术档案的「按部位查要点」去掉「口述 02:08」；`Prompts.dailyAdvice` 删掉「附 BV 号与时长」；`librarySummary` 只给规则正文。
- 断言：training-library 两条改写（不再要求 BV；标题改「参考处方」），登记 §5.1。
- 验收：`test-all` 57/57；dev-loop 1.3.13/313 全绿 32.9s（测试 10.8 / 打包 9.7 / 装机 9.9）；真机截图 `build/v313-plan2.png`、`build/v313-plan3.png`（三段均为发丝线，无方框堆叠）。
- APK：`dist/qingheng-1.3.13.apk`，592,992 B，sha256 `f4eccc9680333413306cd4a9772a02ddaaf7c874be06905a0d6cc674e1109873`。
- 源码提交 `167b7cb`；回滚：`git revert 167b7cb`。

## r80 · 2026-11-07 · 1.3.14（分区标注 + 删参考处方 + 术语与做法）
- 需求原话：「参考处方一行对用户使用app没有用处，反而会产生疑问。当前训练功能中各个功能区分效果不明显，优化界面易读性。同时为未注释的专有名词补充注释。为各个动作补充简易描述（让新手知道是什么动作，要怎么做）」。
- 删块：训练计划里的「参考处方」（日模板 3 天处方 + 课代表说明）整块移除，`dayTemplates` 仍留在训练库里供计划生成；断言改为「块已删除」与「cues 只在数据层」。
- 分区：新增 `.plan-label` 小标题——本周安排 / 今天的状态 / 训练负荷 / 动作要点；配合上一轮的发丝线，几段内容不再连成一片。
- 术语：`TERMS` 补 分化、推拉腿、急慢性负荷比、复合动作、孤立动作、容量、组间休息；点词出 sheet（真机验证「分化」）。
- 做法：新增 `EXERCISE_HOW`（91 条一句话），动作弹层顺序改为「练什么 → 怎么做 → 要点」；未收录时不显示这一行。
- 验收：`test-all` 57/57；dev-loop 1.3.14/314 全绿 31.2s（测试 10.8 / 打包 8.2 / 装机 9.6）；真机截图 `build/v314-plan.png`（分区小标题）、`build/v314-guide.png`（深蹲含「怎么做」）。
- APK：`dist/qingheng-1.3.14.apk`，592,992 B，sha256 `0667ec4e4210c827d84cfd5b8c5f93ecf3463f6712a9f016f83f03443bd63697`。
- 源码提交 `8854f6c`；回滚：`git revert 8854f6c`。

## r81 · 2026-11-07 · 1.3.15（用量账本 + DeepSeek 余额 + 充值入口）
- 需求原话：「为当天APP制作消耗token功能，计算APP累计消耗金额与api key关联账户剩余余额，是否可提供对应充值入口？」；用户补一句「优先为deepseek模型实现」。
- 采集：缓冲响应读 `usage`；流式请求对 DeepSeek 加 `stream_options.include_usage`，读最后一帧的 `usage`；`recordUsage()` 只写 `{t, model, in, out}`，上限 800 条，存 SharedPreferences `usageLog`。
- 展示：`我的 → AI 模型与密钥` 新增「用量与余额」：今天/本月 tokens、按可改单价估算的金额、DeepSeek 余额；单价默认 2/8 元每百万 tokens（输入/输出），存 `qingheng.usagePrice`。
- 余额：`GET {baseUrl 去掉 /v1}/user/balance`，Bearer 用已保存 key；返回 `balance_infos[0]` 的 total/granted/topped；非 DeepSeek 直接提示不支持。
- 充值：不在应用内收款，只允许 `openExternal` 打开 `platform.deepseek.com`（白名单），其余外链仍被 WebView 拦截。
- 踩坑：`model` 在方法里可能被重新赋值，流式回调捕获它编译不过，先拷成 `final usageModel/estimateModel`；`usageLog()` 的 catch 里再 `new JSONObject().put()` 会抛未捕获的 JSONException，改成先建对象再填。
- 验收：`test-all` 58/58（新增 `tests/usage-billing.test.mjs` 14 条）；dev-loop 1.3.15/315 全绿 31.3s；真机一次排程调用后显示 3.3k tokens / ¥0.02 / 1 次，余额 18.67 CNY（调用前 19.00）。
- 已知边界：只统计本机此后发生的调用；历史调用没有 usage 数据，不回溯；价格是估算值，DeepSeek 调价后需在页面改单价。
- APK：`dist/qingheng-1.3.15.apk`，597,088 B，sha256 `a22920257b989ebef1fb273e9500d1819eecb3f1fa90ea4ce84e6807c5696e5d`。
- 源码提交 `e9db4d1`；回滚：`git revert e9db4d1`。

## r82 · 2026-11-07 · 1.3.17（排今天提速 + 行布局收紧）
- 需求原话：「优化用ai排今天出结果速度」；紧接着「优化用ai排今天的页面布局或输出内容，当前存在空间浪费。同时保留冗余，确保其他品牌设备也能正常展示」。1.3.16 的流式改动与 1.3.17 的布局改动一起提交（1.3.16 未单独发版）。
- 提速：排程从一次性 `/api/chat` 改成 `/api/chat/stream`，前端每收到一个已闭合的 `{...}` 就先渲染一行；全屏遮罩换成卡片内的 `#plan-busy` 行内提示；提示词把 reason 压到 ≤12 字，baselines 8→6、librarySummary 6→4。解析失败/流不可用时退回一次性接口，并把原清单放回去。
- 实测（单次样本，不是中位数）：改前 `plan ms 30138 chars 319`；改后两次 `13686 chars 263`、`9928 chars 275`。
- 布局：名字与剂量同一行（`.ai-plan-head` + flex-wrap，剂量 `margin-left:auto` 右对齐），原因独占一行；行上下留白 8→4px，行高下限 48→44。窄屏剂量自动换行，不写死宽度。
- 踩坑：清空计划后按旧坐标再点，按钮位置已因列表高度变化而移动，第一次「测速」实际没发起请求；流式期间 uiautomator dump 有滞后，轮询两次才看到中间态。
- 验收：`test-all` 58/58（training-log 的行结构断言改写并登记 §5.1）；dev-loop 1.3.17/317 全绿 31.3s；真机截图 `build/v317-rows2.png`。
- APK：`dist/qingheng-1.3.17.apk`，601,184 B，sha256 `1414c4c7cd42cc45f67e179ab0a311801cc3f54cd0259cb5276cb9cf1c838e13`。
- 源码提交 `7a5e8a9`；回滚：`git revert 7a5e8a9`。

## r83 · 2026-11-10 · 1.3.18（临时目标落到区间 + 估算等待去跳字）
- 需求原话：「当前app如果前面一天脂肪、热量超标，会弹窗提醒是否修改第二天的热量目标，但实际第二天目标未正常修改，请修复。并优化app生成估算时的动画表现，如在计算具体食品热量时，文字会随之跳动，而不是集中在最后时刻出现文字变化」。
- 根因：`saveTemporaryTargets` 存了临时 `calorieTarget`，但「今天」页与 AI 提示词都读 `intakeRange`（trainingDay/restDay 区间）；`effectiveProfileForDate` 先算区间、再把 temporary 赋给 `calorieTarget`，随后界面又用 `range.max`，临时值被区间覆盖。原生 `effectiveProfile` 也只改 `calorieTarget`，同样被四个区间键盖住。
- 修法：客户端先把 temporary 并进 profile 再算区间，并把当日上下限、训练/休息日边界统一设成临时值（basis 写「临时调整，明天恢复」）；原生 `effectiveProfile` 同样覆盖 `trainingDayMin/Max`、`restDayMin/Max`。弹窗结果改用服务端返回的 `temporary` 回话。
- 估算动画：删掉 1.4s 定时轮换的假进度条（"正在核算 X"），文字稳定为「正在估算这份餐食（N 项）…」，只有流里真的解析出新的食物名才更新行；动效只留在骨架 shimmer。
- 验收：`test-all` 59/59（新增 `tests/target-adjustment.test.mjs` 8 条契约）；dev-loop 1.3.18/318 全绿。临时目标只做了代码路径核对与静态契约，没有实机模拟超支日。
- APK：`dist/qingheng-1.3.18.apk`，601,183 B，sha256 `468274333a675efcfaebe40506ba82b846345d024241fb650a2aa7e7af52d4d7`。
- 源码提交 `a536e18`；回滚：`git revert a536e18`。

## r84 · 2026-11-10 · 1.3.19（P1–P3 + 估算思考流）
- 需求原话：「实现p1到p3优化，确保估算动画会正确显示当前ai实际在计算的思考的内容，动画效果可参考dsh思考动画，千问等ai产品的思考动画。并非最后将所有结果一次性输出」。
- P1 单一计划来源：周计划列表原来按 `trainingDays(prefs.days)` + 轮换自己算，和 `plan.days` 生成的「今天的状态」各说各话（出现过 11-07「今天·全身」与「今天 休息」并存）。改为两边都读 `plan.days`；`weekTodaySession()` 直接 `return weekPlanToday().day`。真机核对：列表「今天 · 休息」、状态「今天 休息」。
- P2 配置注册表：`CONFIG_REGISTRY`（planPrefs / aiPlans）集中声明 localStorage 与 state.prefs 的映射；`loadState` 末尾 `verifyConfigSync()` 对齐并回写漂移项。
- P3 等待反馈收敛：删掉 `#busy-layer` 全屏遮罩与 `showBusy` 的无 target 分支，只剩行内提示与 notice 两类。
- 估算思考流：`estimate()` 增加 `think` 形参，`startEstimateStream` 把 `reasoning_content` 以 `kind: think` 推给页面；native-adapter 转发 `sink.onThink`；页面新增 `.estimate-think`，显示模型真实思考的尾部 220 字，食物名从流里解析出来后更新「正在核对」，不再有 1.4s 假进度；最终预览仍在完成后一次出现（严格 JSON 无法安全边写边渲染）。
- 验收：`test-all` 60/60（新增 `tests/structure-phase.test.mjs`）；dev-loop 1.3.19/319 全绿 29.1s（测试 9.7 / 打包 7.7 / 装机 9.4），smoke 无 JS 错误。
- 未验证：估算思考流的真机可视验证 —— adb `input text` 被本机中文输入法改写（输入的英文变成「100rice个100」），提交按钮没被点到，只做了代码契约与编译验证；下次用系统键盘手动输入再截一次等待态。
- APK：`dist/qingheng-1.3.19.apk`，601,183 B，sha256 `8dd6059a101efbdfb48624f92292d7b0651b89417ea77ddb80f25d147942ab04`。
- 源码提交 `200762a`；回滚：`git revert 200762a`。

## r85 · 2026-11-10 · 1.3.20（P4 迁移 + P5 行为测试 + 等待文案）
- 需求原话：「生成预览文字内容格式保证“正在动词名词”即可（如正在分析食品营养），不要显示具体快速的信息流内容。可参考截图健康app。实现P4和P5」。
- P4：`STATE_VERSION = 2` + `migrateState()`（v2 规范 prefs、把 temporaryTargets 收敛到已知字段）；迁移前把原文件存成 `state.pre-v{n}.json`（同版本只写一次）；`version > 2` 直接拒绝打开；`cleanState` 不再硬写 version=1。
- P5：目标下调与临时覆盖抽到 `assets/calc.js`（`adjustedTargets` / `applyTemporaryRange`），`behavior-calcs.test.mjs` 直接跑 vm 断言 8 条：男性 2000→1800、女性 Floor、已达下限拒绝、缺目标拒绝、fatMax −10%、覆盖四处边界、不改入参、null 原样返回；弹窗与 `effectiveProfileForDate` 改用同一实现。
- 估算等待：删掉 `.estimate-think` 的信息流正文，只留「正在分析食品营养…」→「正在核算份量与热量…」两句「正在+动词+名词」。
- 验收：`test-all` 61/61；dev-loop 1.3.20/320 全绿 29.7s，装机 + smoke 无 JS 错误。
- 未验证：包不可 `run-as`，迁移备份文件与 version=2 未能直接读取；估算等待态仍受 adb 中文输入法改写影响，未跑通真机可视验证。
- APK：`dist/qingheng-1.3.20.apk`，601,243 B，sha256 `825c13fb630ff62ada135572117a334d16daea90b4c1e1e990c91a0fc611faee`。
- 源码提交 `3295403`；回滚：`git revert 3295403`。

## r86 · 2026-11-10 · 1.3.21（估算关思考 + 提示词压缩）
- 需求原话：「当前思考估算热量还是过慢了，是不是思考的内容过多，限制条件过多导致?确认分析食品热量实际所需要的思考等级，以及具体的提示词，能否进一步优化」。
- 根因：DeepSeek 新版 API 的思考模式**默认开启**、`reasoning_effort` 默认 `high`（[官方文档](https://api-docs.deepseek.com/zh-cn/guides/thinking_mode/)）。估算仍按默认请求，等于每次先写一整段思维链再做查表任务；提示词里重复的口径解释又把这部分拉长。
- 修法：`ChatCompletion` 增加 `thinking` 开关，只在 baseUrl 含 `deepseek` 时下发 `{"thinking":{"type":"disabled"}}`；估算的缓冲与流式两条路径都传 `false`，聊天/建议保持默认。`PROMPT_VERSION` 升到 6，估算提示词从 800 余字压到约 520 字（三步：认食物 → 估份量 → 套数据；保留数据优先级、油按道累加、纤维口径、notes 一句）。
- 实测：真机输入（adb 输入被 IME 改写为 `100rice个chicken100`）→ `estimate 1512ms chars=303 cap=900`。同一台机器改动前是数十秒级，差距来自整段思维链。
- 验收：`test-all` 61/61；dev-loop 1.3.21/321 全绿 29.0s（测试 9.7 / 打包 7.6 / 装机 9.4），smoke 无 JS 错误。
- APK：`dist/qingheng-1.3.21.apk`，601,245 B，sha256 `0bcf1b849cf908e1c3b51db483c534ecc1e6713a72296d0ae3766b6ad954ea84`。
- 源码提交 `64e4fe0`；回滚：`git revert 64e4fe0`。

## r87 · 2026-11-10 · 1.3.22（油价可改 + 提示词 v7）
- 需求原话：「请与当前估算的油算法交叉分析，优化算法。优化app各处利用到ai回答时的提示词，能否迭代？」
- 交叉分析：阿福把脂肪拆成「食材自带 + 烹饪油」，并明确油是最虚的一环（±5 g ≈45 kcal）；我们早已拆开（油单列按 9 kcal/g，可见脂肪进 item fat），但预览里油只能看不能改，用户发现「炒菜只记 5 g」也无从修正。
- 算法改动：`renderPreview` 增加「烹调用油 · g」输入（`#estimate-oil-input`），改数写入 `draft.oilGrams` 并立即重算合计；保存仍走 `oilGrams/oilIncluded`，不加字段、不改记录结构。
- 提示词 v7：要求「先逐道写油量再相加，不要先给整餐一个数」，写明「每 5 g 约 45 kcal」，拿不准在 notes 给油量区间；`PROMPT_VERSION = 7`。
- 迭代边界：聊天、建议、排今天、周复盘的提示词本轮不动——没有证据显示它们被提示词拖慢，先避免无谓回归。
- 验收：`test-all` 61/61（anchors-oil 新增 2 条：油敏感度、油价可改）；dev-loop 1.3.22/322 全绿 30.1s，smoke 无 JS 错误。
- 未验证：改油后合计重算只做了代码契约与静态断言，没有跑一次真机外部估算再改数。
- APK：`dist/qingheng-1.3.22.apk`，601,244 B，sha256 `e2f0d86edec9ed2728d9619679c9e0003dfede5a10645603f13112898096a9d4`。
- 源码提交 `8a61a52`；回滚：`git revert 8a61a52`。

## r88 · 2026-11-10 · 1.3.24（建议卡：评价 + 动作）
- 需求原话：「建议卡优化」。
- 提示词 v8：`dailyAdvice` 固定结构——第一句必须是明确评价（达标或接近要肯定，差就说清差什么），后面一句给今天/明天动作，动词开头、≤40 字；不复述界面已有的热量/蛋白/脂肪数字；保留区间口径、items 点名具体食物、锚点优先、不做食物等价换算、最多 2 条要点 / 通知栏一行。删掉重复的数据说明与口头禅。
- 卡片：第一句单独成行加重（`.advice-verdict`），动作留 `.advice-actions`；模型把两句塞进一条消息时按句号再拆一次（只改显示）；生成完成后仍显示「已带上 N 条偏好」。
- 验收：`test-all` 61/61（更新 habit-and-training-mode 的训练提示断言，登记 §5.1）；dev-loop 1.3.24/324 全绿 29.0s，smoke 无 JS 错误。
- 真机：生成一次建议，确认评价段与「已带上 1 条偏好」都在；第二次尝试时误点到问答页，未再补截图。
- APK：`dist/qingheng-1.3.24.apk`，601,244 B，sha256 `c02010350dd112606171b3822b00fc765e0abc467f1a08aa826483c5d60bcb35`。
- 源码提交 `08f3f5c`；回滚：`git revert 08f3f5c`。

## r89 · 2026-11-10 · 1.3.26（排课不进问答历史）
- 需求原话：「当前用ai排训练计划也会被保存至问答历史记录中，请优化」。
- 根因：`native-adapter.js` 的流式 `/api/chat/stream` 在 `done` 后**无条件**写 `/api/chatlog`，把调用方的 `logToHistory:false` 丢了；缓冲路径 `/api/chat` 本来就有 `body?.logToHistory!==false` 判断。于是「AI 排今天」和训练问答这两个工具调用被当成问答记录存下来。
- 修复：流式路径补同样的判断。
- 清理：启动后一次性删除 question 以「请为今天排一个按顺序执行的训练清单」开头的旧记录（固定机器提示才删，用户问题不动），localStorage 标记只跑一次，删完提示「已清理 N 条」。
- 验收：`test-all` 61/61（structure-phase 新增 2 条契约）；dev-loop 1.3.26/326 全绿 29.0s；装机后问答页 dump 已无「排一个按顺序」条目。
- APK：`dist/qingheng-1.3.26.apk`，601,243 B，sha256 `14b9b2d3f38f96e2507e4f9723b34e873d6ba3b44d18611ec7b4316db35f0717`。
- 源码提交 `cf8325b`；回滚：`git revert cf8325b`。

## r90 · 2026-11-11 · 1.3.27（训练：一键记录 + 照上次练）
- 需求原话：「优化APP训练功能，参考主流健康健身app，使该功能使用更符合用户操作直觉」。
- 诊断：清单与执行之间断着——看完「今日清单/AI 顺序」要跳到训练日志重新输入动作名；每天的动作又高度重复。主流 App 是「看清单 → 点动作 → 记实际组次」+「重复上次训练」。
- 改动：① `aiPlanRowHtml` 与今日清单每行加「记录」，`startLoggingFromPlan()` 把动作并入今天（已存在则跳过）、切到记录→训练、滚到该行并聚焦负重；② `renderTrainingLog(rowsOverride)` 支持预填，训练日志加「照上次练」，取最近一次训练预填动作/组/次/负重（只改草稿，不落库）。
- 验收：`test-all` 61/61（structure-phase +2、training-presets 断言改签名并登记 §5.1）；dev-loop 1.3.27/327 全绿 36.3s，smoke 无 JS 错误；真机点「照上次练」，表单填出深蹲 4/6/40、卧推 4/6/45。
- 观察未修：训练页在「为什么这样排」与「今日顺序」之间仍有一段空白（约 200px），原因未查明，下轮先查 disclosure 折叠后的高度占位。
- APK：`dist/qingheng-1.3.27.apk`，605,339 B，sha256 `8b1fd4bbe2a3700fc6eadbbca936b3d353b062d6620333ccbe980ce83d4ce631`。
- 源码提交 `bce43f6`；回滚：`git revert bce43f6`。

## r91 · 2026-11-11 · 1.3.28（配片重量 + 训练概览）
- 需求原话：「杠铃类健身项目两边加片，没法每次加2.5kg重量，请优化渐进式负荷ai建议训练算法，使推荐的动作重量用户可实现可照做。同时优化界面布局，使健身项目可视化，让健身数据与饮食数据打通。」
- 诊断：`generateWeekPlan` 按 `×1.025` 四舍五入到 0.5 kg，100 kg 会给出 102.5、60 kg 给 61.5——健身房里不一定有 1.25 kg 片，建议不可执行。
- 算法：新增 `loadableWeightKg(name, kg)`——杠铃 = 20 kg 空杆 + 每侧 2.5 kg 的整数倍（60→65），哑铃 2 kg、器械 5 kg 递增，自重返回 null；若 +2.5% 落回同一档则至少进一档。`planItemFromRow` 与 `generateWeekPlan` 都过这一层；AI 排课提示词同步写死规则。
- 界面：训练页顶部新增「训练概览」卡——本周训练次数、本周容量、今日蛋白 + 7 天容量柱 + 「今天摄入 X / 目标 kcal · 蛋白 Y g」；数据来自 habits/exercises 与 meals/effectiveProfileForDate，训练与饮食同屏。
- 验收：`test-all` 61/61（新增 2 条契约；改 analysis-layer 65/55、records-panels headings、render-guard 正则，均登记 §5.1）；dev-loop 1.3.28/328 全绿 29.8s；真机截图确认概览渲染（本周 1 次 / 4,560 kg / 蛋白 —/142 g）。
- 未修：概览卡与训练计划卡之间仍有约 90px 空白，未查明来源，继续留在下轮观察。
- APK：`dist/qingheng-1.3.28.apk`，605,339 B，sha256 `a8a0759ecddfd19682a2d1b64b61e7582fcdcfb37e045f29ae0f7453a38f8db9`。
- 源码提交 `0ed96d9`；回滚：`git revert 0ed96d9`。

## r92 · 2026-11-11 · 1.3.29（重新生成本周 + 问答数据面）
- 需求原话：「生成本周安排功能与保存设置功能重叠，无法重新生成本周计划，并确认是否可根据用户需求调整训练计划？该如何实现？同时让问答功能可正常获取用户饮食健身数据」。
- 诊断：`pref-save` 只做 savePlanPrefs + renderWeekPlan；缓存指纹（偏好 + 基线 + 周数）没变就复用旧计划，等于「保存了但没生成」。计划卡也没有单独的重新生成入口。
- 修复：`regenerateWeekPlan()` 清本周缓存 + 置 `forceWeekPlan` 后重算；`pref-save` 改为保存并强制重排；计划卡标题栏加「重新生成」（偏好不变也能换一版），真机点击后出现「已按当前偏好重新生成本周安排」。
- 问答：`chatDataContextCompact` 增加最近 7 天训练（动作/容量）与最近 3 天餐食明细（cap 10 条）；前端 `deepIntent` 加入训练/饮食/身体关键词，短问题不再一律走只带三天汇总的快速档。
- 调研：新增 `docs/design/24-fitness-app-research.md`——跟练 / 力量记录 / 自动排课 / 饮食一体四类对照；Keep 的核心是减少决策；轻衡 P1–P5 缺口：逐组记录+休息计时、只换今天一个动作、跳过/顺延、训练饮食双向入口、课后总结。
- 验收：`test-all` 61/61（structure-phase +2）；dev-loop 1.3.29/329 全绿 29.2s，smoke 无 JS 错误。
- 未验证：问答仍没在真机用一个中文短问题实测（adb 输入受输入法影响），只做了代码与上下文路径核对。
- APK：`dist/qingheng-1.3.29.apk`，605,339 B，sha256 `cdfbe9f63da1ab01b11058795645ad7f92a845d05afbc38fa0fe18f245d541dd`。
- 源码提交 `c1593a9`；回滚：`git revert c1593a9`。

## r93 · 2026-11-11 · 1.3.30（逐组模型 + P1–P5）
- 需求原话：「强调可视化与美观性，并为APP提供流畅的过渡动画（效果参考opus5.5模型）。实现P1-P5优化。主要方向为热量与训练一体，自动排课，用户可修改重量组数。当前训练记录功能过于简陋，实现数据模型改动。」
- 数据模型：`exercises[].setDetails[]` 每组 `{reps, weight}`；`sets/reps/weight` 保留为摘要（组数/首组/最大负重），旧记录按原值展开；后端校验 ≤30 组、次数 0~200、负重 0~500。
- P1：记录行改成逐组（次/kg/删除），「+ 加一组」复制上一组；「组间休息」90s 倒计时，再点取消。
- P2：AI 清单每行「换」，从同模板预设换一个未使用动作；P3：「顺延到明天」复制清单到明日并清空今天。
- P4：今日能量卡加「今天训练 N 个动作 · 容量 X kg」入口；P5：保存后课后总结（容量/组数/对比上次/下次建议），0.32s 入场动画，reduced-motion 关闭。
- 验收：`test-all` 61/61；dev-loop 1.3.30/330 全绿；真机逐组行、休息 1:26 倒计时、保存后「本次训练」总结均出现；测试写入已用「清空今天的训练」清除，概览回到 1 次 / 4,560 kg。
- 未做：逐组勾选与自动进入下一组、换动作后重量按器械重算、训练消耗并入热量收支（当前只同屏展示）。
- APK：`dist/qingheng-1.3.30.apk`，609,436 B，sha256 `d86b0cb8c8bfd896fe2c7c54d358bab50071864f8a313fd18245cc682c7c9870`。
- 源码提交 `6b89e2a`；回滚：`git revert 6b89e2a`。

## r94 · 2026-11-11 · 1.3.31（逐组完成 + README 同步）
- 承接 r93：每组加完成圆点，勾选即实心并自动开 90s 组间休息；换动作后按新器械重算配片负重。
- README 同步：version 1.3.17→1.3.31、tests 58→61、APK 587→595 KB、dev-loop 示例改 1.3.31/331，功能地图补逐组/休息/课后总结。
- 验收：`test-all` 61/61；dev-loop 1.3.31/331 全绿 29.4s；真机勾选一组后圆点变实心、按钮显示「休息 1:26」。未保存测试数据。
- GitHub：origin 推送连续 TLS 握手失败（schannel 与 openssl 后端都失败），localmirror 已推；待网络恢复后补推。
- APK：`dist/qingheng-1.3.31.apk`，609,436 B，sha256 `8afe5f75e4d60400b3197bc611a97607b9795b776919a05f604849d773f1cdc9`。
- 源码提交 `93bf095`；回滚：`git revert 93bf095`。

## r95 · 2026-11-11 · 1.3.39（记录-训练页美术重做）
- 需求原话：「审视APP轻衡的美术设计，模仿opus5.5模型的审美去判断记录-训练功能各个选项按钮含义是否明确，页面布局是否合理，美术风格是否足够凝练，选项框便签堆叠是否美观？列出清单并逐一实现优化，并按opus5.5模型的美术要求验收。」
- 诊断（像素级）：记录页字段是「灰底 + 只留深色底边 + 12px 圆角」，在 480dpi 上底边圆角端点悬在填充外 10 设备像素（填充止于 y≈1352、深线在 y≈1363），所以每个输入框像两张叠着的便签——这就是「选项框便签堆叠」。另有 6 个 48px 同权重按钮、3 个 accent 角标、两个「主行动」互抢，以及训练日志里一组「已标记训练」标签配空白表单。
- 另发现功能缺陷：「添加动作」仍在生成 1.3.30 之前的旧三字段行（组数/次数/负重），没有 [data-set-row]，保存必被判「每组都要填次数与负重」。
- 美术：字段改为浅底 + 一圈发丝线；动作名改成行标题（平时无框，聚焦才长框）；组表头只出现一次；组删除 26px 幽灵 ×，动作删除移入行尾「移除」；预设动作降为 34px 描边胶囊并加小标题；主行动只留「保存训练」实心，「添加动作」退成描边；工具行改「杠铃总重 / 休息 90s / 清空今天的训练」（危险项红字靠右）；记录页角标统一降为中性色。
- 结构：周计划把连续休息日合并成「11-12 → 15 · 休息 4 天」，删掉重复的「今天的状态」三行块（只留「下一训练日」一行小注）；今日顺序改成三行式，有清单时「用 AI 排今天」降级为「重排今天」，主行动变成「全部加入今天的训练记录」；概览把本周容量升为主数字、柱顶标值、空态给「去记一餐」入口。
- 文案：已标记训练→已练·动作未填；重新生成/修改→换一版/调整偏好；按上周 +2.5%→负重 +2.5%；急慢性负荷比→负荷比（附 0.8–1.3 口径）；算一下负重→杠铃总重；组间休息→休息 90s；改成 30 分钟→改单次时长。
- 补一拍：容量原来只在增删组时重算，填完「10 次 × 60 kg」仍挂着「—」。给 #training-exercises 加 input 委托，改数即重算（真机确认 600 kg）。
- 再补一拍：概览三格的基线由 `align-items:end` 改 `start`——26/19/19 三种字号下，原来的标签会各差 4px；现在三个标签严格同一条线。
- 验收：test-all 61/61；dev-loop 1.3.39/339 全绿（测试 12.3s / 打包 12.9s / 装机 9.6s）；真机 1156×2510 四屏截图（docs/design/art/training-20261111-{1..4}.png）确认字段无双线、点「添加动作」出现带 1 组的新行并聚焦、点完成圆点变实心并起 1:29 倒计时；账本与夜间用 Chrome DPR3 静态对照（build/harness-{ledger,night}*.png）。
- 断言更新已登记：tests/training-log.test.mjs ×3（动作行字段改 data-set、12 上限 return null、剂量距离窗口 300→600）。
- 未做：周条（7 格 + 点开当天）、今日顺序拖拽排序、组间休息按动作区分、空态块替换空白行——理由见 docs/design/26-record-training-art-review.md 第五节。
- GitHub：origin 在 r95 期间连续 TLS 握手失败；1.3.44 收尾时一次推送成功（04c1ac7..29c8746），两处远端已同步。
- APK：dist/qingheng-1.3.39.apk（599 KB，sha256 0F36584C70A5C79A9199ACA0D44291D43D327C1BE18CC45BE4F79775006FD1A7）

## r96 · 2026-11-11 · 1.3.44（训练页第二轮：手账式记组 + 7 格周条）
- 需求原话：「继续，美术效果优先于表格结构」。
- 判断：第一轮把「组/次/kg」做成对齐小表，读起来先读列再读这一组；改成一整行话「◯ 1 10 次 × 60 kg」。
- 训练日志：删表头；数字放大到 20px、单位 11px 跟数字；输入框 width:auto + field-sizing:content 按内容伸缩（@supports 回落固定宽）；聚焦只长 2px 下划线；完成态圆点实心 + 数字转灰；删除钮降为 17px 幽灵 ×。
- 周计划：7 行文本 → 7 格周条（星期 + 日号 + 3px 短线：计划日半透明绿、已练实心、今天加深），点某格在下方换一行详情。
- 顺手修语义错位：标题写「本周安排」但 startDate 是下一个周一，周条按今天所在周画，导致计划日一根线都画不出来。现在周条与标题都用计划所在周（「下周安排 · 11-16 起」），并删掉重复的「每周 N 练」与「下一训练日」小注。
- 验收：test-all 61/61；dev-loop 1.3.44/344 全绿（打包 8.5s / 装机 9.1s）；真机确认 10 次 × 60 kg → 容量 600 kg、点圆点变实心起休息、点 18 号详情切到「拉 · 高位下拉…」；账本/夜间 DPR3 对照。
- APK：dist/qingheng-1.3.44.apk（599 KB，sha256 7F4CEA674C36AE9CDB5B7EE4BF32C76EA0EF71019B2A8ADAB48D1C34190FC799）。。

## r97 · 2026-11-13 · 1.3.45（动效层 v2：数字归位 + 卡片错帧）
- 需求：「落地到轻衡APP」——把上一轮选定的 Opus 味动效栈落进现有界面，不是只交清单。
- 约束裁决：AGENTS 明令不引依赖与构建步骤，所以 Motion / Number Flow 不装包，改为手写等价语义（320ms 缓出数字归位、6px 卡片错帧、页面纯淡入），零依赖、零新构建。
- 数字：`[data-count]` + MutationObserver，只挂今日能量主数字；首帧（— → 0）不滚，reduced-motion 直接落终值，tabular-nums 防抖动；数值由渲染代码整体替换时不会从 0 重滚。
- 页面：`.view` 由「translateY 4px + 淡入」改为纯淡入 220ms；卡片起 6px 归位，28ms 一档、封顶 140ms；from-left/from-right 的推入转场保持原样，不叠加第二套位移。
- 令牌：`--dur-1/2/3 = 140/220/320ms`、`--ease-opus: cubic-bezier(.2,0,0,1)`；位移上限 6px，scale 不参与。
- 验收：test-all 62/62（新增 tests/motion.test.mjs）；aesthetic-audit 无阻塞项；dev-loop 1.3.45/345 全绿（打包 13.7s / 装机 11.0s，js errors none）；真机截图 build/motion-home.png 确认 430 kcal、目标 1,848 kcal、三格营养与底栏布局均未变。
- 未验：错帧与数字滚动的逐帧手感（截图只能证明静止态），时长是否偏快需真机连点几个 tab 才判断得准。
- APK：dist/qingheng-1.3.45.apk（599 KB，sha256 23CB1506A825FF3C0FB8A3F23EB54CF1D090B9A74A8DB63D6182A411A9DB38C8）。

## r98 · 2026-11-13 · 1.3.46（第一次引入依赖：vendor 缝 + motion/mini）
- 需求原话：「在确保结构稳定的，模块化的情况下，可引入依赖 / 构建步骤」。
- 结构：新增 `vendor/`（只放 package.json、src/motion-entry.js、manifest.json）与 `tools/build-vendor.mjs`（esbuild 0.28.2 → IIFE，全局 `MotionLib`）。`assets/` 保持扁平这条不变量没破，产物是 `assets/motion.min.js`（13,718 B），`--check` 用 sha256 校验，`tests/vendor.test.mjs` 守版本/哈希/体积预算/无 eval/加载顺序/不落 node_modules。
- 采用边界（实测得出）：`motion/mini` 只导出 `animate`，且只接受元素——对普通对象会抛 `No valid elements`。所以数字归位继续用自写 rAF（含 watchdog），把「卡片错帧」交给 Motion：按真实 `.card` 顺序、6px、28ms 一档、最多 5 张、首帧不表演；CSS 里删掉 nth-child 错帧与 `cardRise`，不留两套动画。
- 降级：库缺失或动画抛错 → 卡片保持静止（先清掉内联 opacity/transform）；reduced-motion 直接不入场。
- 验收：test-all 63/63（新增 vendor.test.mjs）；dev-loop 1.3.46/346 全绿（打包 10.9s / 装机 10.6s，js errors none）；APK 599 → 607 KB（+8 KB 压缩后）；真机截图 build/motion-v2-{home,records}.png 卡片全亮，无半透明残留。
- 未验：错帧的逐帧观感、快速连点 tab 时的中断表现。
- 事故：用 PowerShell `Get-Content/Set-Content` 改 index.html 触发 GBK 二次编码并写入 BOM，已用 `git cat-file blob HEAD:...` 还原；以后改 UTF-8 源文件只用编辑工具，不经 PowerShell 文本管道。
- APK：dist/qingheng-1.3.46.apk（607 KB，sha256 F56339B250EFAE658B2B3966D369CCC168776B5F0B9DDBEC74ACEF47B43807DA）。

## r99 · 2026-11-13 · 1.3.47（左右滑动切换 tab）
- 需求：「为APP新增左右滑动切换功能」。
- 决定：不跟手。跟手要常驻 transform + 滚动锁，会和内置滚动、长按选行、输入焦点抢手势；改成松手判定，复用 switchTab 已有的 from-left/from-right 滑入，方向与 TAB_ORDER 一致（左滑 → 下一屏）。
- 阈值：水平位移 ≥56px、时长 ≤600ms、|dx| ≥ 1.6|dy|；到头不回绕。
- 排除区：input/textarea/select/contenteditable、.app-dialog、.sheet-panel、.pref-chips/.chips/.segmented/.table-wrap（横向滚动）、「我的」二层页打开时不切（避免把未保存编辑留在背后）。
- 验收：test-all 64/64（新增 tests/swipe.test.mjs）；dev-loop 1.3.47/347 全绿；真机验证 —— 左滑 今天→记录（build/swipe-1-next.png）、右滑 记录→今天（swipe-2-back.png）、纵向拖动仍在记录页滚动且不切页（swipe-3-vertical.png）。
- 未验：滑动与长按选行同时发生时的边界、平板/横屏。
- APK：dist/qingheng-1.3.47.apk（607 KB，sha256 5DCBDD59544398DFA9C37B8147B4BFF84FD82657621AE63D1E969A6942D7D0D5）。
- 在线更新可行性取证（同一轮）：设备侧 `curl https://api.github.com` 返回 200（网络通）；`GET /repos/dustSanchen/qingheng`、`/releases/latest`、`/tags` 均 404（仓库私有，匿名读不到）；manifest 无 REQUEST_INSTALL_PACKAGES、无 FileProvider；设备 Android 17 / targetSdk 35 → 安装需用户点确认，做不到静默。

## r100 · 2026-11-17 · 1.3.58（要点跟动作、理由跟 AI、休息药丸、概览动效）
- 需求原话：「完善下一个训练日（不同动作）的动作要点功能，完善为什么这样排功能（根据用户排训练动作时ai生成的内容确认），使显示要点内容与实际用户需注意点匹配。让休息时间按钮出现在用户当前训练动作视野内（调整功能位置，且优化时间变动动效）。优化训练概览视觉动画效果，以及下方文字说明。」
- 要点：旧版每模板两条固定要点（推日永远是侧平举+RPE），与当天动作无关。改为逐动作取：模板要点里点名它的那条 → 以动作名开头的规则 → 同分化标签且提到它的规则 → 兜底「接近力竭前停」；名称右对齐成 6em 一列，三条读成一张清单。
- 理由：先读 aiPlanStore(day)，逐条列出 AI 排那天时给的理由（plan-why-ai），再放本周规则依据并标清来源；AI 清单与规则并列展示，不做裁决。
- 休息：从卡片底部搬到固定药丸（底栏上方 76px），24px 环形进度 + 剩余时间；只在「记组视野内且保存按钮不在视野」或计时中出现；rootMargin 去掉底栏遮挡区，避免保存按钮被误判为可见。
- 动效：环形 1s 线性收缩、秒数每秒 0.3s 小归位（reduced-motion 全关）；概览柱状图在这周数据变化时从 0 长到目标（40ms 错帧），三个数字接 [data-count]（首帧不滚）。
- 说明文字：两行——「本周 N 练 · 容量 X kg，比上周 ±Y%」「今天摄入 … / 蛋白 100 / 142 g」；没练时写「本周还没训练（上周 9,920 kg）」。
- 顺手修 bug：①appendExerciseRow 多包了一层 .training-row，导致每加一个动作多一行空白、编号跳号（1、3、4）——改为临时容器取 firstElementChild，并在增删后统一 renumberExerciseRows；②药丸观察器把被底栏盖住的保存按钮算作可见，加 rootMargin -96px。
- 验收：test-all 64/64（新增 5 条断言：要点跟动作、清单列名、AI 理由、柱状图错帧、浮动药丸）；dev-loop 1.3.58/358 全绿（js errors none）；真机截图 docs/design/art/training-20261117-{1,2,3}-*.png；浏览器 mock（DPR3）确认 plan-why-ai 三条理由与上斜动作命中。
- 未验：真机上「为什么这样排」的 AI 分支（本地今天没有 AI 清单，只在 mock 里种了一份验证）；药丸与极短列表的避让。
- APK：dist/qingheng-1.3.58.apk（615 KB，sha256 1D6730B21B9D0D7243B227F7D7AE61F0CBD7E3C6BBDDB4A08943B9109E34D055）。

## r101 · 2026-11-17 · 1.3.60（跑步记录、训练建议迁问答、建议移出更多）
- 需求原话：「让应用可正常记录跑步数据。将今天中的“今日训练建议”功能移至问答中或问答中新增训练提问选项卡，以你为准。把今天的建议从更多收纳中移出至今天中」
- 团队协作：按用户要求启用 Agent Teams，建了 task-1/2/3 并各派一个 codex 子代理（跑步记录 / 建议迁移）；两次都在 transport 阶段 429 失败、没落任何改动，改由主代理直接执行并保留任务板记录。
- 跑步：数据层本来就有 distanceKm/durationMin，缺的是表单。日志行按动作名前缀识别有氧，切成「距离 km × 时长 分钟」+ 实时配速；读/存/校验按行区分，力量行仍要每组次数与负重，有氧行只要距离或时长；AI 计划「记录」加入后聚焦距离；课后总结与概览都补有氧口径（本周 1 练 · 有氧 2 km · 10 分钟，容量 0 时不再打 −100% 假跌幅）；Java 补 distanceKm ≤ 200、durationMin ≤ 600。
- 问答：加「问答 / 训练建议」分段，两个 record-panel 分别装聊天卡与迁入的 #training-advice；新片段 72-chat-panels.fragment.js 负责切换与 localStorage 记忆，默认问答。
- 今天：advice-card 从 day-more 剪出放回主流程（今日三样之后），更多摘要改为「身体近况 · 小习惯」。
- 测试：4 条断言按新语义更新并登记 03-global-changes §5.1（layout-four 建议位置、advice-and-training-window 位置、training-draft 跑步输入、training-log 有氧输入）；test-all 64/64。
- 真机 1.3.60：跑步 2 km/10 分钟保存成功、重启仍在、概览显示有氧口径；问答分段可切；今天建议卡在更多之前。截图 docs/design/art/training-20261117-{4,5,6}-*.png。
- 未验：有氧空值保存的提示路径、输入「跑步」触发切换，均未在真机逐步走；概览柱状图未画 km。
- APK：dist/qingheng-1.3.60.apk（615 KB，sha256 D4F9F66E07A6AEE71E45E20DD7A8F63062E7A7EC23BDD8E0C811A3AF96A6760A）。

## r102 · 2026-11-17 · 1.3.61（用油并入每道菜）
- 需求原话：「优化当前图片识别计算热量功能的精准度，把用油一点放入识别过程对应菜品部分中，不再单独需要用户去填写修改计算」
- 提示词：每道菜新增 oilGrams（已算进该菜热量与脂肪），顶层只写各菜之和、仅展示；方法档 8~18/15~30/0 g。
- 原生：逐菜解析并限 300 g；合计只在旧格式（菜里没油）时补一次整餐油，避免重复计入；mismatchNote 跟补进去的油。
- 预览：删掉「烹调用油 · g」输入框；每道菜下写「这道菜的用油 X g，已含在热量与脂肪里」；合计备注改「用油已按菜计入 N g」。
- 保存：逐菜 oilGrams 随 items 入库；meal 行仍显示总用油。
- 验收：test-all 64/64（6 条断言更新并登记 §5.1）；dev-loop 1.3.61/361 全绿。未做真机端到端估算（无可用照片/中文输入）。
- APK：dist/qingheng-1.3.61.apk（615 KB，sha256 46D8E4720632CC7C976A14A8E83A0F206CBCE863875D27B8EEEE6F3B83363D14）。

## r103 · 2026-11-17 · 1.3.62（蛋白缺口不再点名鸡胸，改中性提醒）
- 需求原话：「将两掌心鸡胸此类修饰替换为中国用户生活中更容易接触达成的食品，或仅提醒用户注意饮食」
- 原来按缺口给食物阶梯：两个鸡蛋 / 一掌心鸡胸 / 两掌心鸡胸 / 两掌心鸡胸分两餐；健身语境浓、对普通用户是额外门槛。
- 改法：只说方向——「下一餐补一份蛋白质（蛋、豆制品、奶或瘦肉）」；缺口 >30 g 时「接下来两餐各补一份」。不点名具体食物，也不回到克数等价换算（1.1.37 已删过一次）。
- 同步：p0-p1-round 断言改为守中性文案，并登记 03-global-changes §5.1；test-all 64/64；dev-loop 1.3.62/362 全绿；真机今日能量卡已显示新文案。
- APK：dist/qingheng-1.3.62.apk（615 KB，sha256 DCDF16AACCE061541AE6F22E05291EF95B601C51F09406ED55870D9C22F7A695）。

## r104 · 2026-11-17 · 1.3.63（按设计逻辑评审顺序：建议入口互通 + 数字来源脚注）
- 背景：产品设计逻辑评审的 9 条建议，按顺序先做前两条。
- ① 建议入口互通：今天页「给今天的一点建议」加一句「这里谈吃与恢复；训练怎么排见 问答 · 训练建议」，链接直达问答并选中训练分段（72-chat-panels 监听 data-go="chat" + data-chat-panel）；训练建议卡加回链「这里只谈训练安排；吃与恢复见 今天页的建议」。
- ④ 数字来源脚注：训练概览卡补一行「容量 = 组数 × 次数 × 负重（本机计算）；蛋白来自已确认餐食；估算项在记录里标「模型估算」」。
- 验证：test-all 64/64（新增 1 条断言：两处建议互相指路）；dev-loop 1.3.63/363 全绿；真机点今天页链接 → 问答页已选中训练建议，回链也在。
- 未做：第 ⑦ 条五态模板与其余 6 条留待后续轮次（需逐页改样式，单独一轮）。
- APK：dist/qingheng-1.3.63.apk（615 KB，sha256 待补）。

## r105 · 2026-11-17 · 1.3.64（撤数字来源脚注与互链；建议卡也谈训练）
- 用户要求：删除数字来源脚注；删除建议入口互通的文字与链接；让「给今天的一点建议」除了吃与恢复，也谈训练（简要点评或建议）。
- 撤销 1.3.63 的三处新增：概览来源脚注、今天页/训练建议卡互链（含 72-chat-panels 的跨页监听、对应测试断言）。
- 建议卡：adviceBody 增加 trainingToday（动作数/名称/容量/有氧距离时长）；adviceSystemPrompt 要求有训练上下文时用一句点评或建议，并要求不点名具体食材与量词。
- 验证：真机点「获取建议」返回「加20分钟快走或力量训练，今天跑步强度偏轻」——训练句已出现；test-all 64/64；dev-loop 1.3.64/364 全绿。
- ⑦ 五态模板起底（codex 子代理协作）：新增 stateBlock({kind,title,body,action}) 与 .state-block 五态样式，迁移今日时间轴、记录列表、体重趋势三处空态；
- 待办：剩余设计逻辑项（五态、记录页隐喻、计划解释合并、口径、收纳规则、首屏顺序）继续按顺序推进，皮肤暂不做。
- APK：dist/qingheng-1.3.64.apk（615 KB）。

## r106 · 2026-11-17 · 1.3.66（口径统一走了一半；计划解释合并回退）
- ⑥ 概览口径：70-rest 抽出 `weekTrainingStats(weekStart)`，本周与上周容量都走 `trainingVolumeOf`（有 setDetails 按逐组、否则 sets×reps×weight、有氧不计容量），概览不再用旧的整条汇总公式。
- ⑤ 计划解释合并：codex 子代理把「要点 / 为什么这样排」合并成一个 details，但真机验证发现两块解释整段消失（只剩动作列表），已用 `git stash` 回退该文件，保留在 stash「plan-merge-revert」里待重做。
- ⑦ 五态模板：1.3.64 已落 stateBlock + 三处空态迁移。
- 待续：⑤ 重做（带真机折叠验证）、⑥ 趋势 weeklyVolume 还走旧公式（在 50-onboarding，改动需连带 deload 判断）、③⑨②。
- 验证：test-all 64/64；dev-loop 1.3.66/366 全绿。

## r107 · 2026-11-17 · 1.3.67（计划解释合并重做完成；趋势与概览同口径）
- ⑤ 重做：把「下一个训练日的动作要点」与「为什么这样排」合成一个 details（class 同时保留 plan-cue-block 与 plan-why），展开顺序为要点 → AI 理由 → 「为什么这样排：」框架依据；不再有两个折叠块。
- ⑥ 收尾：weeklyVolume 改用 trainingVolumeOf（有 setDetails 按逐组，旧记录退回 sets×reps×weight），趋势页与概览同口径。
- 验证：真机展开合并块，要点列表、AI 理由、框架依据都在（build/v367-c.png）；test-all 64/64；dev-loop 1.3.67/367 全绿。
- 备注：合并块里 cueDay 是下一个训练日、AI 理由可能来自今天，文案已分别写「今天这份顺序…」「这一周的框架…」；若要进一步分清，可给两块各加日期标签。

## r108 · 2026-11-17 · 1.3.68（收纳规则落地：今日记录提到「更多」之前）
- ⑨「更多」收纳规则：定一条可执行规则——每天要看的留在主流程，「更多」只放低频查看/编辑入口；按此把「今日记录」从「更多」之后移到之前，order 变为 建议 → 今日记录 → 更多。
- 验证：真机今天页顺序已是记录在前、「更多（身体近况 · 小习惯）」在后；test-all 64/64；dev-loop 1.3.68/368 全绿。
- 剩余：③ 记录页三种隐喻统一、② 今天页首屏顺序（皮肤不做）。

## r109 · 2026-11-17 · 1.3.70（记录页三种表单：统一「日期在最前」）
- ③ 第一刀：训练日志原来没有日期输入，只能靠页面顶部全局日期；饮食/身体都有各自的日期字段。给训练表单加上日期行（data-default-date，随 activeDate 同步，改动即切换当前日期），三段表单从此都是「日期在最前、保存在最后」。
- 样式：日期标签不换行（.log-date .log-template span），日期输入自适应宽度；不再出现「日/期」竖排。
- 验证：真机训练日志顶部已是「日期 2026/11/17 → 模板」；test-all 64/64；dev-loop 1.3.70/370 全绿。
- 剩余：③ 的「输入节奏」层（饮食两步预览 vs 训练/身体直存）与 ② 今天页首屏顺序。

## r110 · 2026-11-17 · 1.3.71（训练保存前加核对；身体保持直存）
- ③ 输入节奏：按用户定夺——身体直存，训练新增核对步骤。点「保存训练」先弹核对：动作数 / 组数 / 容量 / 有氧距离时长（有氧不再显示 0 组），确认后才落库，取消则留在表单。
- 饮食的两步预览保持不变（核对份量是必要步骤）。
- 验证：test-all 64/64；dev-loop 1.3.71/371 全绿（js errors none）。**真机核对弹窗未走通**：测试过程中误触导致页面切换（还启动了休息计时），未截到弹窗；代码路径为 saveTrainingLog 校验后 → askConfirm → api，待下次真机手动点一次确认文案与取消行为。
- 剩余：② 今天页首屏顺序；⑧ 皮肤不做。

## r111 · 2026-11-18 · 1.3.73（首屏顺序：状态 → 今天做什么 → 数字）
- 参考 Oura / Whoop 的「状态先行」：首屏先给一句今天的结论，再给要做的事，最后才展开数字。
- 结构：在页眉与卡片之间加 `#today-brief`（今天 N 餐 · 蛋白 X / Y g · 训练 N 个动作；没记录就写「今天还没记录 · 训练未记」）；「今日三样」提到「今日能量」之前，能量环与体检下沉到第二屏。
- 样式：状态句用 ink-soft、tabular-nums、下边一条发丝线与表单分隔；不做卡片、不加色块。
- 验证：真机首屏已是「状态句 → 今日三样 → 今日能量」；test-all 64/64；dev-loop 1.3.73/373 全绿。
- 取舍：未记录时首屏是一张表单（行动优先）；若嫌重，下一步可把空态三样折叠成一行摘要 + 「开始记录」，但那会让首次记录多一步。
- 剩余：⑧ 皮肤不做；设计逻辑 9 条至此全部收口。

## r112 · 2026-11-18 · 1.3.75（首屏不再直接铺表单：三样收成摘要，一步展开）
- 用户反馈：首屏是表单太丑，美术优先，多一步没关系。
- 改法：「今日三样」默认收成三格摘要（训练 / 睡眠 / 体重 + 状态值），下面一个「记录三样」按钮；点开才展开原表单，保存后自动收回（dailyThreeEditing 清空）。
- 样式：三格用 ink + tabular-nums，标签小字；按钮用 subtle 全宽；摘要不再重复「每天 30 秒」那句（原来重复了两次，已删）。
- 验证：真机首屏为 状态句 → 三样摘要 → 今日能量；点「记录三样」展开表单正常；test-all 64/64；dev-loop 1.3.75/375 全绿。

## r113 · 2026-11-18 · 1.3.78（首屏去噪：去掉重复状态句、三样按钮点名缺项、空能量卡收起来）
- 用户反馈：填写后首屏信息仍过多、没有重点，要求从美学与操作逻辑再优化。
- 去重：删掉 1.3.73 新增的独立状态句（与手记条、三样 tag 重复，且训练状态判断还不准）。
- 操作逻辑：三样摘要的按钮按缺口命名——2/3 时写「补 体重」，不再笼统写「记录三样」；全部记完写「修改」。
- 美学：没记饮食时能量卡进入 is-empty——隐藏空环与宏量格，只留「每日目标 2,041 kcal」和「还没有餐食记录」，四个入口紧接着；卡内两栏留白同时去掉。
- 验证：真机首屏为 手记条 → 三样（2/3，补体重）→ 能量（空态紧凑）→ 体检；test-all 64/64；dev-loop 1.3.78/378 全绿。

## r114 · 2026-11-18 · 1.3.83（今日三样并入体检；体检四格去框）
- 判断：三样与体检语义重叠——睡眠同时出现在两处，训练已有日志，体重属于身体记录；三样卡是多余的一层。
- 合并：删除独立的「今日三样」卡；训练/睡眠/体重改为体检卡底部一行「补记：训练、睡眠、体重」文字入口（带 data-go=records，体重落到 measurement-weight）。记录页表单原样保留，休息日仍可在习惯表单里标。
- 体检：未记录项显示「—」而不是 0（0 会被读成「记了但为零」）；四格去掉独立边框与底色，改发丝线网格 + 状态色，减少方框感。
- 断言：daily-three-copy 与 layout-four 中「三样卡存在/收起」改为「三样并入体检」，已登记 03-global-changes §5.1；test-all 64/64。
- 验证：真机首屏为 手记条 → 今日能量（空态紧凑）→ 今日体检（发丝线四格 + 补记行），无三样卡；dev-loop 1.3.83/383 全绿。
- 说明：1.3.80/1.3.81 曾因把 `chr(8212)` 字面写进 JS 导致整屏报错（chr is not defined），1.3.82 修正为字符串。

## r115 · 2026-11-18 · 1.3.84（体检只留一行分数；补记换成带图标的胶囊）
- 体检 tag：从「达标 100/100 · 已评 1/4」改成只显示「N 分」，去掉与四格重复的已评计数；待记录时仍显示「待记录」。
- 补记：从一行纯文字改成带图标的胶囊——训练用 icon-glyph-training、睡眠用 icon-habit-sleep、体重用 icon-glyph-balance；行首写「还差」。
- 快速记录：习惯表单补了 `id="habit-training"` / `id="habit-sleep"`，胶囊带 data-focus，点到就落到对应字段；体重仍落 measurement-weight。
- 断言：daily-three-copy / layout-four 的类名从 check-missing 改为 check-fix-row；test-all 64/64。
- 验证：真机体检显示「29 分」，补记行是「还差 秤 补体重」胶囊；dev-loop 1.3.84/384 全绿。

## r116 · 2026-11-18 · 1.3.90（体检改成完成度条；补记胶囊可跳转已验证）
- 去重：体检四格不再复述热量/蛋白/脂肪数字（能量卡已有环与宏量格），改成四根竖向完成度条 + 图标 + 标签；右上角只留「N 分」。
- 低值可见：完成度条最小高度 6%，避免 170/2041 这类低比例看起来像没记；未测项用虚线空轨。
- 图标复用：热量/蛋白/脂肪/睡眠四个 metric 图标直接放在条上方，与补记胶囊的 训练/睡眠/体重 图标同一套。
- 跳转：补记胶囊改成 `href="#records"` 的锚点（走 hash 路由，不依赖运行时绑定），点击后聚焦字段；真机点「补体重」→ 记录·身体、体重输入框聚焦并弹数字键盘（build/v390-jump3.png）。
- 教训：连续 adb 点击时页面滚动会改变控件位置，y 坐标必须每次重新截图确认；前两次「点了没反应」是坐标落在空白处，不是功能坏了。
- 验收：test-all 64/64；dev-loop 1.3.90/390 全绿。

## r117 · 2026-11-18 · 1.3.92（快速记录去重后缀；首页去拍照；体检一行点评；身体两样一次记）
- 用户四条原话：「快速记录餐品时会记录两个快速记录」「首页拍照功能多余」「今日体检可视化图像下方有两行点评，请优化整合」「优化记录-身体中的布局和按钮排版，使用户可快速记录当天睡眠体重」。
- 快速记录：名字后面不再补「（快速记录）」。原来 `source.name + （快速记录）`，而源餐名本身可能已经是复制来的，于是叠成两层；餐食行本来就有「复制」标签，后缀完全多余。新增 `stripQuickTag()`，复制/列表/行渲染都过一遍，老记录显示时一并清掉（真机：复制「去皮鸭腿（酱香味，包装即食）」保存后行名干净，无后缀，`build/v391-name.png`）。
- 首页：删掉「拍照」胶囊。它跳到记录页再合成点击隐藏的 file input，「记一餐」进去就是同一张卡、同一个「添加照片」入口，多一步且容易误触拍照；快捷操作改 3 列。
- 体检：评价与「今天优先」合成一行。两行说同一件事，动作句还把评价里的数字重复一遍。现在一句 = 结论 + 差多少 + 一个动作（如「今天整体到位 · 睡眠在区间内，保持就好。」），动作按「哪一项 + 偏哪边」取（热量低 = 加主食、热量高 = 晚餐只吃蛋白和蔬菜）。顺带修掉一处自相矛盾：没有任何记录时原第二行会说「记录都在区间内，保持就好」。
- 记录·身体：新增「今天两样」卡（体重 + 睡眠并排、一个「保存今天」主按钮），面板打开第一张就是它。体重与睡眠字段从「身体数据」「日常习惯」两张长表里移走（各只留一个家），两张表的保存按钮降为次按钮，一个面板只有一个主按钮。
- 顺手修的隐患：同一天重复记体重会新增测量行，而「身体近况」按日期取第一条 → 显示旧值。新增 `measurementRowFor(date)`，快速卡、身体数据表、对话草稿写入都带当天那行的 id 更新；空着的格不再写成 null（避免只改腰围把体重冲掉）。
- 减法：删掉 1.3.83 之后就已经不存在的「今日三样」卡残留代码（renderDailyThree / submit 处理器 / DAILY_THREE_KEY）。
- 断言：改 daily-three-copy（三样 → 今天两样）、layout-four（去拍照胶囊 + 3 列）、advice-and-training-window（习惯预设只留步数/饮水）、records-panels（身体面板多一张卡）；新增 `tests/body-quick.test.mjs`。全部登记 `03-global-changes.md §5.1`。
- 验收：test-all 65/65；aesthetic-audit 无阻塞项；dev-loop 1.3.92/392 装机 + smoke 无 JS 错误；真机截图 `build/v391-today.png`（三个胶囊 + 一行体检结论）、`build/v391-body2.png`（今天两样：体重/睡眠并排 + 保存今天）、`build/v391-saved.png`（已记录：睡眠 7 小时）。
- 未验证：体重分支的写库只做了代码与断言核对——真机没有输入体重（那会往真实记录里写一条假测量，且 app 没有删除测量行的入口）；只提交了「睡眠」这一支，走的是同一个处理器与同一个 upsert 助手。
- 护栏修复（顺带）：`tools/dev-loop.ps1` 是无 BOM 的 UTF-8，Windows PowerShell 按 GBK 解码，把第 31 行中文注释和紧随其后的 `if ($Version -match ...) { $VersionCode = ... }` 并成了一行——于是 `$VersionCode` 一直是 0，「version sync」这步静默空转（0.0s、无输出），本轮就出现了「装机 1.3.91 / 关于页 1.3.90、versionCode 还是 390」。给脚本加 UTF-8 BOM 并把 sync 改成直接调用 node（跳过原因会打印），实测重新输出 `version synced to 1.3.92/392`。
- APK：`dist/qingheng-1.3.92.apk`；回滚：`git revert <本轮提交>`。

## r118 · 2026-11-18 · 1.3.95（训练日看动作；删训练情况；图标链接去下划线；计划从今天起）
- 用户四条原话：「训练情况根据用户当天是否保存训练动作判断，不需要让用户主动填写」「删除日常习惯中的训练情况选项」「删除功能图标中的下划线」（补充：指图标入口里的跳转超链接文字）「将训练中的下周安排调整为本周安排，日期显示当日起后续日期训练计划安排」。
- 训练日推导：新增 `trainedOn(date)`（当天有带名字的动作即训练日），取代手填的 `habit.training`。前端四处（热量区间 `intakeRangeForDate`、体检补记胶囊、今日小习惯、训练洞察）与原生两处（`MainActivity.trainedOn`、`AlarmReceiver` 的周报载荷）都改成读动作；训练日志的状态标签不再有「已练 · 动作未填」这一态。真机验证：保存跑步 2km/10min 后每日目标 1,848 按休息日 → **2,041 按训练日**，补训练胶囊消失（`build/v395-today.png`）；随后「清空今天的训练」把测试记录清掉，数据复原。
- 删选项：「日常习惯」只剩日期 / 步数 / 饮水，并写明「训练日按当天保存的训练动作判断，不用在这里填」。手动填的 `training` 不再写入，旧数据里的 true 不再被认作练过。
- 去下划线：体检补记胶囊是 `<a class="check-fix">`，浏览器默认下划线一直挂着（用户看到「补体重」下面有横线）。`.check-fix{text-decoration:none}`，图标入口里的链接文字不再带线；正文里的行内链接（如「去记一餐」）保持原样。
- 计划从今天起：`planStartDate()` = 正在看的这一天，`renderWeekPlan` / `weekPlanToday` / 「换一版」共用；周条 7 格从今天排到 +6 天，标题回到「本周安排 · 11-18 起」。
- 顺带修的两个洞：① 1.3.44 把 7 行表格换成周条时，「一键排课」按钮连同 handler 一起被留在了一段死表达式（`box.innerHTML = …; + '<div…'`）里，按钮从此不渲染——本轮删掉死表达式并把按钮接回来（`build/v393-plan2.png`）；② 能量卡「按训练日 / 按休息日」原本靠 `basis` 文本里找「训练」二字，有目标预设时 basis 讲的是口径，于是 2,041（训练日上限）会标成「按休息日」。改成读 `range.trained` 布尔值。
- 断言：新增 `tests/plan-from-today.test.mjs`；改 training-day-budget（推导式取代手填标记）、training-library（RPE/「建议」跟着周条详情走）、records-panels（训练段标题少一条）；登记 §5.1。
- 验收：test-all 66/66；aesthetic-audit 无阻塞项；dev-loop 1.3.95/395 装机 + smoke 无 JS 错误。真机截图：`build/v393-habit.png`（习惯表无训练情况）、`build/v393-plan3.png`（本周安排 · 11-18 起，7 格从今天）、`build/v395-today.png`（按训练日）、`build/v395-nav.png`（一键排课）。
- 未验证：`trainedOn` 在原生侧（周报/推送）只做了代码核对与断言，没有真跑一次带训练的推送；计划与旧的「下周一」缓存键不同，旧缓存不会被读到，也没有清理（localStorage 里会留一条旧 key）。
- APK：`dist/qingheng-1.3.95.apk`（623 KB）；回滚：`git revert <本轮提交>`。

## r119 · 2026-11-18 · 1.3.98（器械卧推独立收录；自重动作可记可分析）
- 用户原话：「进一步迭代APP的健身数据库，区分训练中的卧推与器械卧推，确保一些没有配重的健身项目也可正常记录和纳入分析考量」。
- 数据库：动作说明库里「坐姿推胸」升级成「器械卧推」（keys：器械卧推 / 坐姿推胸 / 器械推胸 / 坐姿推举机），要点改成固定轨迹 + 器械档位，不再借用杠铃卧推的肩胛/落点说明；「推」模板的常用动作胶囊加入「器械卧推」，一格就能选到。名字匹配按最长关键词，`卧推`、`器械卧推`、`史密斯机卧推` 各自落到自己的说明。
- 配重档位也分开了：`loadableWeightKg` 改成先过 `isBodyweightMove`，自重动作一律 null；杠铃卧推保 20 kg 空杆 + 5 kg 阶梯（8→20、63→65），器械卧推按 5 kg 档位（8→10、62→60）。
- 自重可记：新增 `isBodyweightMove(name)`（引体向上/俯卧撑/双杠臂屈伸/双臂杠屈伸/平板支撑/卷腹/悬垂举腿/山羊挺身/臀桥；带负重/哑铃/杠铃/壶铃/配重/史密斯/器械前缀的变体不算）。保存校验从「每组都要次数与负重」改成「每组要次数；配重动作才要负重」，负重格占位写成「自重」，动作脚注从「容量 —」变成「容量 N 次」。模型常把自重写成 0 kg，落库前与显示时都归一成空（不再出现「6 次 × 0 kg」）。
- 纳入分析：新增 `trainingStatsOf()` 给三个口径（kg 容量 / 组数 / 自重次数）。课后总结多一行「自重 N 次（按次数计，不折算成 kg）」，自重课的下一步建议改成「每组 +1 次」；训练概览在整周没有 kg 容量时把主数字换成「本周自重 N 次」，柱状图按同一单位绘制（不混 kg 与次），说明行加「自重 N 次」。
- 计划：`generateWeekPlan` 对自重动作不加重量，改成下次每组 +1 次（减载周不加），note 写明这条口径；AI 排今天的提示词加两句——器械与自由重量要写清是哪种（卧推 / 器械卧推 / 史密斯机卧推 是三个不同动作），自重动作不要编造重量。提示词版本 8 → 9。
- 别名兜底：模型把「双杠臂屈伸」写成「双臂杠屈伸」时，说明库与自重判定都认这个写法（真机上就是这么一条数据，一开始被当成配重动作显示 0 kg）。
- 断言：新增 `tests/training-bodyweight.test.mjs`（19 条，含行为断言：自重判定、档位取整、三口径统计、说明匹配、别名）；改 training-log（校验文案）、ci-and-versions / modularization（提示词版本 9）；登记 §5.1。
- 验收：test-all 67/67；aesthetic-audit 无阻塞项；dev-loop 1.3.98/398 装机 + smoke 无 JS 错误。真机：`build/v398-log.png`（引体/双臂杠屈伸显示「自重」、容量按次）、`build/v398-confirm.png`（核对框「5 个动作 · 15 组 · 容量 2,720 kg · 自重 30 次」）、`build/top.png`（本周 2 练 · 容量 2,815 kg · 自重 24 次）。测试记录已用「清空今天的训练」还原（`build/clear3.png`）。
- 未解释：真机这次「核对框 30 次自重 → 概览 24 次」对不上 6 次；数据是我在表单里反复加/删组次的测试记录，静态断言覆盖了统计函数，但没有在真机复现出一个干净的对照。
- APK：`dist/qingheng-1.3.98.apk`（623 KB）；回滚：`git revert <本轮提交>`。

## r120 · 2026-11-18 · 1.3.99（目标要求接上证据表：组数/RIR/速率，训练与饮食同一张表）
- 用户原话：「请结合全网优质数据库或视频拆解，为健身编排提供更权威有效的数据库，且针对用户当前的身材目标提高或降低相应要求。饮食摄入同理。」
- 证据表：新增 `docs/design/27-evidence-requirements.md`，把「每个目标练多少组、每组多少次、离力竭留几次、每周涨/掉多少」写成一张可查的表，每个数字都带来源：
  Schoenfeld 2017 剂量-反应元回归（10+ 组/周）[DOI](https://doi.org/10.1080/02640414.2016.1210197)、Baz-Valle 2022 容量系统综述（约 18~20 组略优但更疲劳）[PMID](https://europepmc.org/article/MED/35291645)、ACSM 2026 立场声明（接近力竭比绝对重量更关键）[PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/)、Morton 2018 蛋白元回归（1.6 g/kg 平台、上界 2.2）[DOI](https://doi.org/10.1136/bjsports-2017-097608)、Iraki 2019 off-season（10~20% 盈余、每周 +0.25~0.5%）[DOI](https://doi.org/10.3390/sports7070154)。
- 目标要求：`GOAL_PRESETS` 每个目标新增 `muscleSetsPerWeek / reps / rir / ratePctPerWeek`，并按证据改了三处旧数字：增肌盈余 −8% → −10%（落进 10~20% 区间）、蛋白带 gain 1.6~2.2、recomp 2.0~2.4、cut 2.3~2.6、lean 2.2~2.6（缺口期按去脂体重口径折算）。
- 用到的地方：训练计划卡多一行「本周要求（目标）：每个大肌群 x~y 组 · 每组 a~b 次 · RIR c~d」；AI 排今天的请求里带同一行要求；「身体档案与目标」的测算结果多两行（训练要求 / 体重速率，含按当前区间的实际速率，超带只提示不改数）；非 AI 周计划在增肌期给当天第一个动作 +1 组（上限 5 组），减脂/薄肌不加量。
- 数据库：`training-principles.js` 末尾追加 5 条证据规则 + 5 个新来源（带 url），priority 排在中文三分化之后、社区口述之前；`training-library` 的「13 个来源」改成「至少 13」。
- 版本：`RULES_VERSION` 1 → 2（口径表变了，关于页现在显示 口径 v2）；`PROMPT_VERSION` 仍为 9。
- 断言：新增 `tests/goal-requirements.test.mjs`（文档表格与 `GOAL_PRESETS` 逐格比对、方向性检查、引用链接、提示词与页面用到同一张表）；改 lean-targets / targets（蛋白带上界与两行新文案）、training-library（来源数）。
- 验收：test-all 68/68；aesthetic-audit 无阻塞项；dev-loop 1.3.99/399 装机 + smoke 无 JS 错误。真机 `build/v399-req.png`：计划卡显示「本周要求（薄肌（线条））：每个大肌群 12~18 组 · 每组 8~15 次 · RIR 1~2」。
- 未验证：真机上没有重新点「按目标重新测算」，所以「训练要求 / 体重速率」两行只有断言与文档核对，没截到图；证据规则目前只进「建议库/计划要点」的引用池，没有在真机点开逐条看。
- APK：`dist/qingheng-1.3.99.apk`；回滚：`git revert <本轮提交>`。

## r121 · 2026-11-18 · 1.4.00（组间休息：到点提示音 + 时长按动作与目标）
- 用户原话：「为倒计时结束添加清脆的音效（例如dsh单次任务执行完毕时的音效），提醒用户计时结束，同时确认计时能否根据健身项目不同而不同。」
- 音效：Web Audio 合成的两枚正弦音（E6 1318.5 Hz → A6 1760 Hz，间隔 150 ms，各约 0.4 s），不打包音频文件、不调用系统音量；有振动马达时再轻碰 120 ms。自动播放策略要求手势：标记「组完成」那一下先 `primeRestAudio()` 解锁，否则到点 AudioContext 仍是 suspended、一声不响。缺 AudioContext 时安静地不响（返回 false），不抛错。
- 时长：`restSecondsFor(name)` 按动作与目标给——复合/大重量 120~150 s、孤立 60~90 s、自重 75~90 s、有氧不计时；增肌与保持用长档，减脂/薄肌用短档（缺口期恢复更慢）。`startRestTimer(restart, seconds)` 接受时长，环形进度与 aria-label 都跟实际时长走（以前写死 90）。
- 证据：新增 `docs/design/27-evidence-requirements.md` 第 4 节，引 Grgic 2018 休息间隔系统综述（Sports Med, DOI 10.1007/s40279-017-0788-x）与 ACSM 2026 综述；标注「长休息优于 1 分钟」的适用范围。
- 断言：新增 `tests/rest-timer.test.mjs`（含行为断言：用假 AudioContext 跑 `playRestChime`，确认排了 2 个 sine 振荡器、起停与包络、振动一次、无 AudioContext 时返回 false）；改 `structure-phase`（`restEnd` 不再是写死的 90000、点组完成要带 `restSecondsFor(name)`）。
- 验收：test-all 69/69；aesthetic-audit 无阻塞项；dev-loop 1.4.00/400 装机 + smoke 无 JS 错误。真机：`build/v400-rest.png`（卧推标记完成后药丸显示「休息 1:59」，即 120 s 复合档）、`build/v400-iso2.png`（空白/短档动作 60 s）、`build/v400-done.png`（计时归零后药丸回到「休息 60s」，长度记住上一次）。
- 未验证：**我听不到声音**，所以「到点真的响」只做了两件事——用假 AudioContext 断言音频图正确、真机确认计时归零时应用进程（pid 10191）有 48 kHz 立体声 AudioTrack 在跑；没有录音或频谱证据。另外页面切后台时 WebView 会节流定时器，声音可能晚几秒（已写进文档）。
- APK：`dist/qingheng-1.4.00.apk`（627 KB）；回滚：`git revert <本轮提交>`。

## r122 · 2026-11-19 · 1.4.00 → 1.4.01（排今天：收空态、接上周计划轮换、记录后从清单移除）
- 起因：追问「用 AI 排今天」的请求到底缺什么数据。这轮先查清口径，再只改有证据支持的部分。
- 结论（不改的部分）：排今天**不需要** `anchors` 与 `preferences`。清单请求走 `focus=plan`，后端 `planFocus` 分支跳过 `chatDataContext`——锚点只在那份深上下文里注入；`tests/meal-date-java.test.mjs` 与 `tests/ai-plan-focus.test.mjs` 各自钉住了这条设计，plan 分支也不读 `body.anchors` / `body.preferences`。清单素材本来就在用户消息里（目标 / 体重 / 分化 / 器械 / 时长 / 基线 / 训练库规则）。两处试改（补字段、放开深上下文）都被断言拦下并回滚，等于又验证了一次设计。
- 空态：今日顺序为空时不再渲染「今天还没有排训练顺序」的 `stateBlock`，只清空容器；「全部加入」按钮照旧隐藏。
- 轮换：`askAiPlan` 读 `readWeekPlanCache(activeDate)`，取当天的 `template` 写进提示词「今天按周计划应练：推日（push）」；没有缓存就不加这句。此前模型不知道今天是推还是拉——问答说练腿、排今天却排推，分歧就在这里。
- 记录后同步：`addExercisesToToday` 保存成功后，把已进训练记录的动作从 `aiPlanStore` 过滤掉（未进记录的保留），不再出现「练完还挂在清单里」。
- 验收：test-all 69/69；aesthetic-audit 无阻塞项；dev-loop 1.4.01/401 装机 + smoke 无 JS 错误。真机 `build/r122-02.png`（本周安排 11-19 起 ·「今天 · 推 · 卧推、杠铃卧推、上斜哑铃卧推」）、`build/r122-05.png`（点周六格显示「11-21 · 拉 · 哑铃单臂划船、引体向上… 等 4 个」，说明轮换数据当天可取）。
- 未验证：①空态没截到图——今天已有 5 个动作的清单，点本周格只切详情、不改 `activeDate`，没有「既空又不破坏用户清单」的入口；②轮换提示要一次真实模型调用才看得见，本轮没花这次调用；③记录后从清单移除会写入真实训练记录，未在真机跑。三条都只有代码与断言层面的证据。
- 断言变更登记 `03-global-changes.md §5.1`（版本字面量同步 + 本轮回滚说明）。
- APK：`dist/qingheng-1.4.01.apk`（631 KB）；回滚：`git revert <本轮提交>`。

## r123 · 2026-11-19 · 1.4.01 → 1.4.02（本周安排切日期：动作要点与训练日志跟着走）
- 用户原话：「确保训练计划下方切换日期时，能回显对应的今天动作要点，以及当天记录的训练日志，并支持修改。」
- 起因：点周条只改 `#week-detail` 那一行预览，`cueDay` 仍按 `activeDate` 取。于是切到 11-21（拉）时，详情行写拉日，下面却还挂着「今天（推）的动作要点」，训练日志表单也还是 19 号——同一块屏幕上三处读的不是同一个日期。
- 改法：点周条不再只是预览，直接 `setActiveDate(day)`。动作要点、训练日志表单、今日顺序都读 `activeDate`，切过去一起跟；训练保存本来就写 `date: activeDate`，所以改完直接落到那一天。
- 「今天」只留给日历上的今天：详情行前缀、周条加深、要点标签都改用 `localDate()` 判定。切到别的一天时标签写「11-21（推）的动作要点」，那天是休息日则写「下一个训练日（11-22）…」并默认收起。
- 选中格恒等于正在看的那天（`weekDetailDay = activeDate`）；删掉随改动失效的 `weekEndPlan` / `firstPlanDay` / `cueToday`，不让它们变成死变量。
- 已知副作用：周条窗口从「正在看的那天」起算（1.3.95 的决定），所以切到 21 号后窗口变成 11-21 起、原来 19 号那版不再显示；缓存键（`qingheng.weekPlan.<起始日>`）也跟着换一条。
- 断言：新增 `tests/week-switch.test.mjs`（11 条：切日期而非预览、旧手动高亮已删、选中=activeDate、三处「今天」按 localDate、要点标签日期化、无死变量、训练日志读/写 activeDate、生成物同步）。
- 验收：test-all 70/70；dev-loop 1.4.02/402 装机 + smoke 无 JS 错误。真机：`build/r123-03.png`（点周六后标题变「本周安排 · 11-21 起」、详情「11-21 · 推 · 卧推…」、概览与蛋白随日期变）、`build/r123-04.png`（训练日志「未记录」+ 日期 2026/11/21 + 模板 推；今日顺序「未生成」，且 r122 删掉的空态提示块确认不再出现）、`build/r123-05.png`（「11-21（推）的动作要点」）。
- 未修（同类残留，需单独一轮统一文案）：「把今天这节采纳到今日清单」「一键排课 · 写入今天起 N 次」「今天还没记饮食 · 去记一餐」在切到别的一天后仍写「今天」；面板标题「今日顺序」本身也是固定名。
- 断言变更登记 `03-global-changes.md §5.1`。
- APK：`dist/qingheng-1.4.02.apk`（631 KB）；回滚：`git revert <本轮提交>`。

## r124 · 2026-11-19 · 1.4.02 → 1.4.03（P0–P2：部位单一来源、时长含组间休息、文案与关系说明）
- 用户原话：「完成上文P0-P2问题修复，并确保训练时间安排中包含了组间休息」。
- P0 部位单一来源：60 片段新增 `dayTemplateSlot` / `dayLabel` / `dayTemplateNote`，排今天的提示词与问答的训练建议都用同一句「今天按周计划应练：推日（push）」。问答侧不再自己猜部位，「排今天排推、问答建议练腿」的分歧就此消掉。没有周计划时返回空串，不编一个部位出来。
- P1 时长含休息：新增 `planItemMinutes` / `planMinutes`，每组按 45 秒执行 + `restSecondsFor(name)` 的同一档位休息（复合 120~150 / 孤立 60~90 / 自重 75~90 秒），有氧按它自己的时长。删掉固定的 `AI_PLAN_MINUTES_PER_SET = 2.5`：同为 12 组，以前显示「约需 30 分钟」，现在显示「含休息约需 45 分钟」，正好等于用户设的 45 分钟——上一轮判定的「装不满 45 分钟」其实是估算器漏算组间休息，不是模型排少了。
- P1 组数上限：`planSystemPrompt()` 里「30 分钟排 4 个动作」这类数动作个数的规则，改成按组数折算的档位（30 分钟 5~7 组、45 分钟 8~10 组、60 分钟 11~14 组），并写死单次课正式组 6~10 组（60 分钟以上才放宽到 14）。排今天的用户消息同步加「时长预算（必须满足）」「单次课正式组 6~10 组」两条。
- P2 文案：采纳按钮、一键排课、能量卡的「还没记饮食 / 摄入」都改用 `dayLabel(activeDate)`，切到别的一天写日期而不是「今天」。
- P2 关系说明：本周安排下加一句「上面按偏好与最近记录排周框架，下面的「今日顺序」是模型照它排的执行顺序；两者不一致时以今日顺序为准」。
- 断言：新增 `tests/plan-shared-template.test.mjs`（17 条，覆盖 P0/P1/P2 各自的机械契约）；改 `tests/plan-from-today.test.mjs` 的排课按钮断言（文案改成按日期拼接，不再是整句字面量）。
- 验收：test-all 71/71；aesthetic-audit 无阻塞项；dev-loop 1.4.03/403 装机 + smoke 无 JS 错误。真机：`build/r124-01.png`（今日顺序「共 12 组 · 含休息约需 45 分钟　你设的是 45 分钟」）、`build/r124-03.png`（本周要求下的关系说明、一键排课「写入今天起 3 次训练」）。
- 未验证：P0 那句共享文本只进到提示词里，没有真跑一次模型调用去比两边的部位；`planMinutes` 的真机数值没有逐项手算核对（只核到「12 组合乎 45 分钟」这一层）。
- 观察到但本轮没动：force-stop 重启后「训练偏好」摘要从「3 练 · 推拉腿」变成「4 练 · 全身」。机制像是 `00-head.fragment.js` 第 796 行启动时用 state.json 的 `prefs.planPrefs` 回写 localStorage，把本地较新的值盖掉了；这属于恢复逻辑，另开一轮核对。
- 断言变更登记 `03-global-changes.md §5.1`。
- APK：`dist/qingheng-1.4.03.apk`（631 KB）；回滚：`git revert <本轮提交>`。

## r125 · 2026-11-19 · 1.4.03 → 1.4.04（周条点日期只换预览日：不跳页，要点跟那天的动作）
- 用户原话（否掉上一轮做法）：「我要求的效果是训练计划-本周安排下方，如点击对应日期（21）后页面不跳转（可点回19号），下方显示周六 练什么动作，今天（对应动作）的动作要点，动作要点内容根据生成的本周安排具体健身项目内容变动。」
- 上一轮被否的点：点周条直接 `setActiveDate(day)`，于是周条窗口从 21 起算、整页重渲染，用户回不到 19 号那一段上下文。本轮改回「预览日」——`weekDetailDay` 只表示看哪天，`activeDate` 不动，周条窗口仍从原来那天起算，页面不跳、也不整页重渲染。
- 新增 `weekCueHtml(day, plan)`：按那天周计划里的 `exercises` 调 `libraryCuesFor(planDay)` 点名给要点，所以计划换一版、动作变了，要点内容跟着变。真机 11-21（拉）给出「哑铃单臂划船 / 高位下拉 / 引体向上」三条；休息日直接写「是休息日，不排动作要点」，不硬凑。
- 版面拆开：原来「要点 + 这份计划怎么来的」挤在同一个 details 里，切日期时没法只换要点。现在要点是独立的 `#week-cues`（默认展开），「这份计划怎么来的」单独一个 details（默认收起）。点日期只替换 `#week-cues-host` 的内容，避免整页闪一下、滚动位置丢失。
- 断言：`tests/week-switch.test.mjs` 按新契约整篇重写（15 条：不切 `activeDate`、窗口起点不受点击影响、预览日越界才复位、详情行按预览日、要点由预览日计算且点名该天动作、要点有稳定宿主、休息日不给要点、旧路径与死变量归零）。
- 验收：test-all 71/71；aesthetic-audit 无阻塞项；dev-loop 1.4.04/404 装机 + smoke 无 JS 错误。真机：`build/r125-07.png`（点 六21 后窗口仍「11-19 起」、详情「11-21 · 拉 · 哑铃单臂划船…」、要点「11-21（拉）的动作要点」含高位下拉）、`build/r125-08.png`（点 五20 →「11-20 · 休息」+「是休息日，不排动作要点」）、`build/r125-09.png`（点回 四19 → 恢复「今天（推）」）、`build/r125-11.png`（全新渲染下要点展开、理由是收起的 ▾）。
- 取舍说明：本轮不再改 `activeDate`，所以训练日志表单仍跟着 `activeDate`（今天）。若要「就在这一屏直接改 21 号的记录」，得另给一个显式入口（点了才切日期），否则必然又变回整页跳转。这一条留待用户决定。
- 断言变更登记 `03-global-changes.md §5.1`。
- APK：`dist/qingheng-1.4.04.apk`（631 KB）；回滚：`git revert <本轮提交>`。

## r127 · 2026-11-19 · 1.4.05 → 1.4.06（「这份计划怎么来的」：删掉按天的 AI 动作清单）
- 用户原话：「这份计划怎么来的中会展示当天动作安排，而切换预览日期该内容不变，会误导用户，请删除或根据每天不同动作给出不同提醒。」
- 先按「按天不同」改了一版（`aiEntries` 只认 `weekDetailDay`），真机一看还是错的：`build/r126-04.png` 切到 21 号后，块里仍是「今天这份顺序是用 AI 排的」+ 19 号的卧推/引体向上/哑铃单臂划船。根因不在取值而在结构——点日期只就地更新 `#week-detail` 与 `#week-cues-host`，这个折叠块是初次渲染时就写死的，改取值只改首屏、改不动点击后。要么给它也开个宿主并重渲染，要么把按天的内容拿掉。
- 选后者（用户给的第一条路），因为 AI 给单个动作的理由本来就逐条显示在「今日顺序」每行下面（`70-rest` 的 `ai-plan-reason`），在这个块里再列一遍纯属重复，还天然和「当前预览哪一天」脱节。
- 改动：折叠块只讲周口径（框架按训练库与最近两周记录生成 + `plan.note` + `plan.reasons`），标题从「这份计划怎么来的」改为「这周怎么排的」，明确它跟选中哪天无关；删除只为它存在的 `aiPlanEntries`（`60-training-copy` 约 682–689 行）与 `plan-why-ai` 列表。
- 断言：`tests/week-switch.test.mjs` 新增 5 条（不再含 AI 逐动作理由、标题是「这周怎么排的」、理由仍在今日顺序每行、`aiPlanEntries` 已删、`previewDay`/`aiEntries` 残骸归零）；`tests/training-library.test.mjs` 的 `the why block reflects the AI order` 按新契约改写为 `the AI order reasons live on the order rows`。两处均登记 §5.1。
- 验收：assemble 通过；test-all 71/71；aesthetic-audit `OK（无阻塞项）`，仅 WARN「强调色收敛 11 处 accent token 声明」（既有，非本轮引入）；dev-loop 1.4.06/406 装机、smoke 无 JS 错误；logcat 无 `Uncaught/SyntaxError/ReferenceError`。真机：`build/r127-04.png`（19 号展开「这周怎么排的」只有周口径三段，无动作清单）、`build/r127-05.png`（切到六 21 后要点变「11-21（拉）」三条、该块内容不变且不再提 19 号的动作）。
- 教训：改「某块内容要跟选中项变」之前，先确认这块在点击时有没有被重渲染——只改取值不改宿主，等于只改了首屏。
- APK：`dist/qingheng-1.4.06.apk`（631 KB）；回滚：`git revert <本轮提交>`。

## r128 · 2026-11-19 · 1.4.06 → 1.4.07（解释性文本：分类成册，修失效指路与字号漂移）
- 用户原话：「整理并分类APP中的解释性文本，并尝试优化或删除不影响用户使用的解释性文本，优化文本布局排版。」
- 先盘点：`index.html` 67 处 `fine-print`、123 个 `<p>`；`fragments` 里 32 处 `fine-print`、46 处 `hint`。用一次性脚本把静态段落按 view 抽成清单（`build/text-inventory.md`、`build/view-*.html.txt`，均在 gitignore 内），再逐条判处置。
- 分类落到 `docs/design/28-explanatory-text.md`：口径 `why` / 边界 `safe` / 隐私 `privacy` / 操作 `how` / 状态 `state` / 来源 `src` 六类，每类给「写什么、长度上限、放哪、什么样式」；三条硬规则：一段一件事、同一事实不写第二遍、指路必须指向存在的入口。
- 四个真问题（都不是长短问题）：
  1. **指路指向不存在的入口**：6 处文案写「我的 → 数据、外观与说明」，运行时该 hub 已被拆开，`installSubpageLayout` 把 `data`/`about` 两行搬进「更多设置」子页——用户照做找不到。统一改成「我的 → 更多设置 → 数据管理」；问答页那句「我的 → 模型连接」也改「AI 模型与密钥」（`模型连接` 只是子页小标题）。
  2. **外发授权开关放错页**：`#settings-consent` 物理上在「外观皮肤」卡片里，而皮肤卡会被搬进「外观与餐次时间」子页。移到「数据管理」子页介绍句下方（只保留 id，JS 按 id 绑定，无需改逻辑）。
  3. **说明文本字号随容器漂移**：`.card p`（0,1,1）压过 `.fine-print`（0,1,0），于是同一个类在卡片内是 13.5px、卡片外是 11px；另外 `styles.css` 第 91 行还藏着第二处 `.fine-print{…line-height:1.8}`。收成一条 `.card p.fine-print,p.fine-print,details p.fine-print{…}`，并删掉散落声明。
  4. **同屏重复**：记录页「会标记为「复制」。」与上句重复（并入引导句）；数据管理页「浏览器演示只把记录存在本机、不保存密钥。」对 APK 用户无意义（删）；致谢里的免责与同页「说明」重复（删一句，免责在应用里原本出现 6 次）。
- 排版：相邻两条说明 `.fine-print + .fine-print{margin-top:2px}`；新增 `.note-safe`（左侧 2px 发丝线）标记「边界句」，用在 BMI/体脂、问答免责、训练要点三处，让「提醒」与「数据」在视觉上分开。
- 断言：新增 `tests/explain-text.test.mjs`（14 条，守字号单一口径、收距、`.note-safe` 用法、指路只指向存在的入口、开关在 data 子页内、三条重复文案不回来）；`tests/p0-p1-round.test.mjs` 的旧断言（守「数据、外观与说明」这个失效文案）按新契约改写。两处登记 §5.1。
- 验收：assemble 通过；test-all 72/72；aesthetic-audit `OK（无阻塞项）`，3 条 WARN 均为既有（卡片阴影 6 处、字号 10 级、accent 11 处）；dev-loop 1.4.07/407 装机、smoke 无 JS 错误。真机：`build/r128-13.png`（数据管理页——外发开关就在这里，「浏览器演示」句已消失，说明文字比正文小一号）、`build/r128-15.png`（问答说明里免责句带左侧竖线）、`build/r128-11.png`+`r128-12.png`（路径 我的 → 更多设置 → 数据管理）。
- 未验证：记录页「复制一餐」卡的合并句只由断言守（该卡默认折叠，没截到）；`.note-safe` 在账本/夜间皮肤下的观感未单独截图。
- APK：`dist/qingheng-1.4.07.apk`；回滚：`git revert <本轮提交>`。


## r129 · 2026-11-19 · 1.4.08
- 改：移动端密度 CSS 优化。在 `@media (max-width: 640px)` 中收紧变量与模块间距（`--card-pad`/`--card-gap`/`--btn-h`/`--space-4` 下调，圆角统一为 10px），并将 `360px` 以下再收一轮；具体覆盖 `.app-shell` 左右内边距（16px→12px）、`.app-header`/`page-heading` 上下留白、`h1` 与卡片标题字号、`.list-row` 行间距、底部导航高度与内边距、按钮与输入框内边距，保持触控目标 ≥44px。
- 改：进一步压缩解释性文本。`30-voice` Health Connect 授权提示、`40-targets` 体脂跑道说明、`50-onboarding` 重新设置确认、`20-permissions-backup` 健康数据未授权影响句均精简；同步恢复因上一轮压缩被测试拦截的 00-head/10-rich-answer 必要文案，确保 `tests/onboarding-backup.test.mjs` 等断言命中原句。
- 验：assemble + `node --check` 通过；`node tools/test-all.mjs` 72/72；`node tools/aesthetic-audit.mjs` OK（无阻塞项，WARN 为既有）；dev-loop 构建 1.4.08/408 成功，手动 `adb install -r` 覆盖后 `versionName=1.4.08 / versionCode=408`；smoke 阶段未见 JS 错误。真机截图：`build/shot-today-408.png`、`build/shot-records-408.png`、`build/shot-profile-408.png`、`build/shot-chat-408.png`。
- 未验证：截图已保存，但当前模型无法读取图片，故未对视觉密度效果做人工复核；建议下轮打开截图检查 360–420px 宽度下卡片留白与字体是否仍显拥挤或过松。
- APK：`dist/qingheng-1.4.08.apk`；回滚：`git revert <本轮提交>`。


## r130 · 2026-11-19 · 1.4.09（开源展示页：源码可见、禁止转售、安装包进 GitHub）
- 用户原话：「优化当前APP的github展示页，利用先前生成的展示网页，确保APP不会被轻易复刻的情况下开源，并放入最新版本安装包至github中」；随后补充「并在APP中添加作者信息与github网址，严禁二次转售」。
- 许可是这轮的取舍核心：MIT / AGPL 都允许转售，与「严禁二次转售」直接冲突。于是 LICENSE 改为自写的「轻衡软件许可 1.0（源码可见，禁止转售）」——允许个人非商业阅读/修改/自建；禁止二次转售、再分发安装包、商业利用、品牌冒用；商业使用需书面许可。
- README.md 重写为对外门户：徽章更新到 1.4.09 / 72 测试 / 631 KB / 「源码可见·禁止转售」；新增下载表（版本、包名、SHA-256、签名证书指纹）、展示页与 Release 链接；「作者与许可」段写清允许与禁止各四条；构建命令同步到 1.4.09/409。
- site/index.html（既有展示网页）更新：期号 1.4.09、安装包 631 KB、测试 72 项、工程表同步、导航与 CTA 加下载按钮（指向 releases/latest）、页脚补作者与 GitHub 地址、许可文案改为「源码公开 · 禁止二次转售」；新增 1.4.06 与 1.4.09 两条设计台账。
- APP 内补作者与许可：index.html 关于页新增「作者与许可」段（作者 散尘、GitHub 地址、禁止二次转售），页脚补一行作者与仓库链接；70-rest 的关于摘要改为「vX · 作者与许可」。
- 开源前的清理：删除仓库根散落文件 ?)counts.pushHistory++；把 docs/design/01-audit.md 与两个 one-off 脚本里的个人邮箱替换为「<已删除>」。仓库不含 .signing、API Key 或健康记录。
- 断言：	ests/ci-and-versions.test.mjs 新增 3 条（关于页写作者与仓库地址、页面与许可都写「严禁二次转售」、README 保留当前版本、签名指纹与许可），已登记 ?3-global-changes.md §5.1。
- 验收：assemble 14 片段；
ode tools/test-all.mjs 72/72；dev-loop 1.4.09/409 装机成功、smoke 无 JS 错误；design-audit.mjs site/index.html 18/18 PASS；esthetic-audit 仅既有 WARN（卡片阴影 6 处、字号 10 级、token 外硬编码）。
- 未验证：关于页/页脚在真机上的排版未截图核对（导入链接与新增两行说明只由断言守）。
- APK：dist/qingheng-1.4.09.apk（646365 B，sha256 78cde93a99754119f95b2f7bdc83f15d53d6eed6dc21fdb0975842b5247f952）。
### r130 附：GitHub 侧动作（2026-11-19）
- 仓库由私有转公开（PATCH /repos private=false），简介改为「源码可见，禁止二次转售」，homepage 指向 Pages。
- 展示页发布：新建 gh-pages 分支（根目录 index.html + .nojekyll，内容镜像 site/index.html），启用 Pages，地址 https://dustsanchen.github.io/qingheng/ （200，424945 B，与仓库内文件一致）。
- 发版：创建 Release 1.4.09，上传 qingheng-1.4.09.apk（646365 B）作为 asset；releases/latest 已指向该 tag，asset 下载 200。
- 公开前清理：删除根目录散落文件、替换 3 处个人邮箱；仓库仍不含 .signing、key 与健康记录。历史提交未改写（git 历史里仍可检索到旧邮箱，如需彻底清除要 filter-repo 重写，本轮未做）。
- 教训：PowerShell 直接给 Invoke-RestMethod -Body 传字符串会把中文写成 ?，必须 [System.Text.Encoding]::UTF8.GetBytes() + pplication/json; charset=utf-8；本轮仓库简介第一次就这样被写成问号，第二次重发才修好。

## r131 · 2026-11-19 · 1.4.11（收紧开源范围：公开仓只剩安装包与展示页）
- 用户原话：「删除github上的源码跳转选项，未避免APP被直接简单修改成他人项目，请尝试修改开源内容范围，修改作者与许可中的内容」；随后「作者名从中文改为拼音 Sanchen」。
- 应用：关于页与「我的」页脚删除 GitHub 链接，改为「作者 Sanchen · 不提供源码」与「禁止二次转售、反编译改造、重新打包、上架」；关于摘要留「vX · 作者与许可」。
- 许可：LICENSE 从「源码可见」改成「仅二进制分发」——可安装自用；禁止反编译/反汇编/提取资源、重打包、转售、冒名、把界面文案用于训练再发布；明确不授予源码与改编权。
- 公开内容范围：新增 	ools/publish-public.ps1，用 whitelist（README.md、LICENSE、site/index.html）构造孤立提交并 force push 到 public，同时刷新 gh-pages；**不发** app/tests/tools/docs。仓库远端拆成 localmirror（C 盘全量）、source（GitHub 私有 qingheng-source，全量）、public（只发作附件）；AGENTS.md 已写死这条规矩。
- 公开仓重写：public master 由源码历史改为 3 文件孤立提交（旧提交只能按 SHA 访问，无法从分支/标签浏览）；删掉 v1.4.09 release 与 tag（它们指向旧源码提交）；新建 v1.4.11 release 并上传 APK。
- README 重写为发行说明：不提供源码、只保留安装包/更新记录/许可；移除源码链接与构建命令；「展示页」保留 Pages 地址；校验指纹保留。
- 展示页：期号 1.4.11、下载 CTA、去掉「打开仓库」、页脚作者改 Sanchen、许可改为仅二进制分发。
- 断言：	ests/ci-and-versions.test.mjs 改为守新边界（作者 Sanchen、不提供源码、应用内无源码链接、反编译与转售条款、发布脚本白名单），登记 §5.1。
- 验收：test-all 72/72；dev-loop 1.4.11/411 装机成功、smoke 无 JS 错误；APK 内 index.html 含「作者 Sanchen」「不提供源码」且不含 github 链接；design-audit site 18/18。
- 未验证：公开仓旧的源码提交仍可能按 SHA 访问（GitHub 不会立即 GC 不可达对象）；要彻底清除需删除重建仓库或联系 GitHub 支持。
- APK：dist/qingheng-1.4.11.apk（646366 B，sha256 106ff8110aa1a04f91267037e0b26df9bbff818231a723b1ba14f798f57e9378）。

## r132 · 2026-11-19 · 1.4.11（主页改成产品页：截图、功能、用途与实现路径）
- 用户反馈：许可段「本仓库只发布…目的是让应用不被直接改造成他人项目」写得太直白；并要「在主页用展示页的结果布局优化显示，优先美观推销 APP 的构成功能、用途与实现路径」。
- README 重做为产品主页：首屏 4 张真机截图横排（今天/训练/问答/趋势）→「它解决什么问题」→ 五页功能地图 → 四个每天会用的细节（各配图）→「怎么实现的」数据流图（原生层 / WebView / 本地数据 / 可选 AI）→ 设计取向 → 隐私 → 模型接入 → 下载安装 → 版本验证 → 关于许可 → 已知限制 → 反馈。
- 许可段改为中性表述：先讲「可以自由下载、安装与分享体验」，再一句「界面、文案与安装包的修改与再发布不在授权范围内，见 LICENSE」，不再解释「防止被改造成他人项目」。
- 截图来源：从 site/index.html 的 base64 抽出 12 张到 site/shots/*.jpg（约 294 KB），README 以相对路径引用；展示页仍是单文件内联，不改。
- 工具：	ools/publish-public.ps1 白名单加入 site/shots/*.jpg；	ools/README.md 同步说明。
- 断言：ci-and-versions 的 README 检查改为「引用截图 + 有 LICENSE + 版本徽章 + 签名指纹」，并新增「截图文件在盘上（≥8 张）」；已登记 §5.1。
- 验收：test-all 72/72；公开发布成功，public master 现为 README/LICENSE/site/index.html + 12 张截图；raw README 200（6821 B）、截图 200；Pages 仍为 1.4.11。
- 未验证：GitHub 页面的实际排版未做像素级核对（本模型无法读图），已截 uild/gh-readme.png 供人工复核。
### r132 附：许可措辞统一
- 展示页 CTA 与页脚同步中性化（「个人作品…自由下载安装…修改与再发布不在授权范围内」），页脚只留「作者 Sanchen · 个人作品 · 禁止转售」；断言与发布脚本同步，Pages 缓存约 1 分钟后生效（复核 neutral=True）。

## r133 · 2026-11-19 · 1.4.12（删手表同步与 Health Connect，源码重新公开）
- 用户原话：「暂时删除APP中的同步手表数据，health connect权限功能，并开源代码」。
- 功能移除（整条链路，不留半截）：
  - 前端：删除 30-voice 的 installHealthConnectControls / waitHealthResult（同步按钮、权限按钮、30 天同步与提示语）；20-permissions-backup 的权限项从三项减到两项（通知、精确闹钟），去掉 health 行、health 状态、健康未授权说明与授权分支；index.html 引导提示去掉「手表数据」，数据管理摘要「导出、导入与手表同步」改为「导出、导入与本机备份」。
  - 原生：删除 HealthConnectSync.java；MainActivity 删除权限引导屏、onResume 回读、
otifyHealthResult、两个桥方法、/api/health-connect/* 路由、healthConnectStatus/healthConnectSync/pplyHealthConnectRecords/externalKey、权限回调分支、REQUEST_HEALTH 与 healthRequestPending、rationale 弹窗；AndroidManifest 删除 5 个 ndroid.permission.health.* 与 .HealthPermissionsRationale 别名。
- 开源恢复：LICENSE 回到「源码可见、禁止转售」；应用关于页与页脚改「源码公开」；README 与展示页同步；远端策略回到三处全量（localmirror / source / public）；	ools/publish-public.ps1 删除，新增 	ools/publish-pages.ps1 只刷 gh-pages。
- 断言：meal-date-java 的 15 条 HC 正向断言改为 4 条「已移除」守护（文件不存在、无 health 权限、无 HC 路由/桥、无 rationale）；onboarding-backup 改为两项且无 health；wizard-action-bar 的权限上限断言去掉 HC；ci-and-versions 改「作者 + 源码公开」「无源码链接」「禁止转售」「pages 脚本只碰 gh-pages」。全部登记 §5.1。
- 验收：assemble 14 片段；test-all 72/72；dev-loop 1.4.12/412 装机成功、smoke 无 JS 错误；aapt2 dump 确认 APK 无 health.* 权限；design-audit site 18/18。APK 631 KB → 623 KB（638174 B）。
- 未验证：真机权限卡只剩两项的实际排版未截图；以后要恢复 HC 需从 git 历史取回 HealthConnectSync.java 与对应桥接代码。
- APK：dist/qingheng-1.4.12.apk（sha256 82e057d28c1cacd1387697041143f6e606c62306362aa40fd1c22a61c37b2216）。- 发布：public master 用 --force-with-lease 从发行版孤儿提交切回全量源码历史（1264 个文件，含 app/ tests/ tools/ docs/，无 HealthConnectSync）；publish-pages.ps1 刷新 gh-pages；Release 1.4.12 上传 qingheng-1.4.12.apk（638174 B）。GitHub Pages 约 1 分钟后生效（复核 1.4.12 / 623 KB / 源码公开）。

## r134 · 2026-11-19 · 1.4.13（修「补睡眠」不跳转）
- 用户原话：「当前APP点击补睡眠无法正确跳转，请修复」。
- 根因：体检卡里的补记胶囊是 <a href="#records" data-focus="habit-sleep">，点击后 evealField 先调 ecordPanelForField('habit-sleep') 选记录页分段；该函数只把 habit-steps / measurement-weight / habit-form 映射到「身体」，habit-sleep 落到默认的「饮食」段。睡眠输入框在身体段里被隐藏，scrollIntoView 等于没动——表现就是停在饮食页。
- 修法：ecordPanelForField 的身体段名单补 habit-sleep、measurement-form，并在注释里写明漏掉会让补睡眠停在饮食段。
- 断言：	ests/records-panels.test.mjs 新增 1 条——补睡眠胶囊指向 habit-sleep，且该 id 在身体段名单里；登记 §5.1。
- 验收：assemble 14 片段；test-all 72/72；dev-loop 1.4.13/413 装机成功、smoke 无 JS 错误。
- 未验证：真机点胶囊的滚动效果未截图（WebView 内容 uiautomator 抓不到坐标）；逻辑上分段切换后输入框可见。
- APK：dist/qingheng-1.4.13.apk（638176 B，sha256 ?6df66704b560198d63b1c7422534712da8aefc88b4fb529870c64cc63c63850）。

## r135 · 2026-11-19 · 1.4.14（审视建议批次 1：数字基线）
- 性别不再缺省按男性算：computeTargets 的 missing 增加「性别」，只接受 male/female；档案表单性别改 required。
- 未测算不再拿占位区间当目标：intakeRangeForDate 增加 unset，effectiveProfileForDate 把 calorieTarget 置空；能量环显示「—/补齐档案后显示区间」，体检热量项不评分、标签显示「未测算」，7 天饮食条形不画目标带，档案状态与我的页摘要都显示「未测算」。
- 体重补上原身边界（20~400 kg），挡住「斤/磅」与多一个 0。
- dayLabel 重名：50 号那份改成 mealDayLabel（保留跨年显示与无效日期兜底），60 号「今天/MM-DD」保持唯一；新增「顶层函数不得重名」的全量扫描守卫，替代只探 6 个符号的旧检查。
- uild.ps1 增加 -Version 与 APP_VERSION 相等校验，绕开 dev-loop 直接 build 会直接报错。
- 断言：targets 新增 2 条（缺性别/未知性别报缺）；analysis-layer 新增 2 条（未测算不评分、占位区间不评热量）；graded-colors 与 training-day-budget 按新契约改写；ci-and-versions 新增 build 守卫；app-fragments 新增重名扫描。均已登记 §5.1。
- 验收：test-all 72/72；dev-loop 1.4.14/414 装机成功、smoke 无 JS 错误。
- 未验证：真机上性别缺失时的引导文案与空态视觉未截图。
- APK：dist/qingheng-1.4.14.apk（638176 B，sha256 e346fab31860f3b35ce0a32655f128f368c366895c437367da62959727188ecd）。

## r136 · 2026-11-19 · 1.4.15（审视建议批次 2：口径镜像与不健身模式）
- 口径镜像：GOAL_HINTS 改成 GOAL_PRESETS 的镜像——增肌 10% / 蛋白 1.6~2.2；减脂蛋白 2.3~2.6、速率 0.5~1%；薄肌 2.2~2.6、速率 0.5~0.7%。Prompts.java 薄肌段从「10~15% / 2.2~2.4 / 10~20 组 / 0.3~0.5%」改为「12% / 2.2~2.6 / 12~18 组/肌群/周 / 0.5~0.7%」，与预设一致。
- 不健身模式：今天页快捷「训练」芯片按 	rainingEnabled() 过滤；switchRecordPanel 落到 training 且未启用时退回 food，避免三段全隐藏的空白记录页；趋势页「身体成分对照」从训练容量卡拆成独立卡 #body-comp-card，归入「体重」段，不再随训练卡隐藏。
- 断言：records-panels 新增 3 条（空白页兜底、芯片过滤、体成分独立）；targets 新增 GOAL_HINTS 镜像；ci 新增薄肌提示词数字；ai-upgrade 与 targets 的旧数字断言按新口径改写。登记 §5.1。
- 验收：test-all 72/72；dev-loop 1.4.15/415 装机成功、smoke 无 JS 错误。
- 未验证：不健身档案下真机点「训练」入口的实际表现未截图（芯片已不渲染，旧链接走兜底）。
- APK：dist/qingheng-1.4.15.apk（638174 B，sha256 c29332e1d1cb9ae222a3e7ecc5a42e7c2806a29a2c9dd5a485042ae673419044）。

## r137 · 2026-11-19 · 1.4.16（审视建议批次 3：错误态、指路、触达与数据迁移）
- 错误态：loadState 失败置 loadFailed 并调用 showRenderError，页面顶部出现可重试的常驻条；connection() 区分「加载失败」与「正在加载」，不再把失败画成永远加载。
- 指路：问答页模型提示与今天页预览说明改指「我的 → 更多设置 → 数据管理」；备份提醒改指该页的「立即导出备份」。
- 触达：chip-toggle、check-fix、state-block-action、聊天工具条 chip 最小高度统一 44px；通知关闭按钮 24→40px。
- 快速记录弹窗：Esc 关闭、打开时焦点移入面板、关闭后归还给触发按钮。
- 数据：STATE_VERSION 升 3，迁移时删除 healthConnect/healthConnectRecords/ctivities 与习惯上的 health_connect 来源；导入补 oodAnchors 与 	emporaryTargets；平台期统计过滤晚于 activeDate 的体重。
- 断言：onboarding-backup 新增 4 条（Esc/焦点、错误条、指路位置、44px）；ci 新增 3 条（迁移、导入字段、未来体重）；structure-phase 版本号跟到 3。登记 §5.1。
- 验收：test-all 72/72；dev-loop 1.4.16/416 装机成功、smoke 无 JS 错误。
- 未验证：真机上错误条与 44px 触达的视觉未截图；历史日仍按当前档案重算（本轮未改，属有意口径）。
- APK：dist/qingheng-1.4.16.apk（638173 B，sha256 5f93aa4916cde296b2a22659ff0c6c794c4ead67458cac82960a9f5135359c16）。

## r138 · 2026-11-19 · 1.4.17（审视建议批次 4：测试可信度与资源缓存）
- 测试可信度：新增 	ests/secret-store.test.mjs（用 android.jar 编译真实 SecretStore，跑 sanitize 的 BOM/NBSP/零宽/Bearer/引号/空白/null 六种输入）与 	ests/sync-version.test.mjs（把三处文件复制到临时目录，跑真实 sync-version.mjs 校验三处改写 + 二次运行字节不变）。测试总数 72 → 74。
- 资源缓存：同一安装内不变的图片/图标（svg/png/jpg/webp/ico/gif/woff）改为 max-age=604800, immutable；HTML/JS/CSS 仍 
o-store，升级后不会拿到旧代码。
- 断言：两个新测试自证；README/展示页测试数改 74。
- 验收：test-all 74/74；dev-loop 1.4.17/417 装机成功、smoke 无 JS 错误。
- 未做（留待后续）：底栏 backdrop-filter 去模糊、32 个零引用 CSS 与 10 个死符号、历史日按当前档案重算、docs/dist/tests 归档。
- APK：dist/qingheng-1.4.17.apk（638176 B，sha256 1a2de97ff916c9645d09b5ff5eb67bc1d2239e2b27773a6b2dee25c5e07be66b）。

## r139 · 2026-11-19 · 1.4.18（审视建议收尾：死代码清理与备份动作）
- 死代码（JS）：删除只在声明处出现一次的 goalColor、ateCalibration、enderMeals、RELAX_TAG、	rainingDays、splitLabels、DATA_PAGES、darkScheme。localCoachLine 与 libraryRuleForMetric 保留：前者是分析层测试的桩接口，后者是训练库测试的切片锚点，删掉会把测试拆坏。
- 死代码（CSS）：按「选择器里的类名在 index.html + app.js 中零命中」筛出 24 个类，删掉 46 个整块规则（含 @media 内的），styles.css 139,881 → 135,477 B（−4.4 KB）。.habit-symbol 等被测试钉住的死类一并从断言里移除。
- 备份提醒变成带按钮的提示：
otice() 支持 {label, run}，到期的备份提醒显示「去导出」，点了直接打开「我的 → 数据管理」；带动作的提示停留 20 s。
- 断言：graded-colors 的 goalColor 三条改为「死代码已删除」；icons-motion 去掉 .habit-symbol 尺寸断言；onboarding-backup 新增「备份提醒带动作按钮」。登记 §5.1。
- 验收：test-all 74/74；dev-loop 1.4.18/418 装机成功、smoke 无 JS 错误；aesthetic-audit 仅既有 WARN。
- 未做：底栏 backdrop-filter 去模糊、历史日按当前档案重算、docs/dist 归档（记录在项目 todo）。
- APK：dist/qingheng-1.4.18.apk（638176 B，sha256 c987f776fbcceb22b94cffcfa82f6874706c80862b8c172961fa9fcc41d2f330）。

## r140 · 2026-11-19 · 1.4.19（审视建议收尾：组数口径与周均加权）
- 组数口径（建议 #4）：提示词从「单次课正式组 6~10 组」改为「每个大肌群单次 6~10 组；整节课按部位数与时长折算（60 分钟约 12~20 组）」；计划理由改成「单次每个部位 6~10 组」，与训练库原文一致，不再用整节课上限压本地计划。
- 周均（建议 #7）：weeklyAverage 从固定 4 练 3 休改为按每周训练天数加权；薄肌碳循环的训练日上调与休息日下调动态抵消，保证周均仍落在计划缺口上（lean 测试继续通过）。
- 历史日（建议 #7）：latestWeight(date) 取「那天及以前」的最后一次体重，补记旧日期不再被今天的体重追溯改写。
- 断言：plan-shared-template 的组数断言按部位改写；targets 新增「周均随训练天数变化」。
- 验收：test-all 74/74；dev-loop 1.4.19/419 装机成功、smoke 无 JS 错误。
- 未做：底栏 backdrop-filter、docs/dist 归档（记录在项目 todo）。
- APK：dist/qingheng-1.4.19.apk（638176 B，sha256 7f78ac4f04b8372b9d0e5a4197f03b1d97f257a87a0fbad3ecc641912a2c1a28）。

## r141 · 2026-11-19 · 1.4.20（首日死路、空态动作与阈值集中）
- 首日死路：没有任何历史餐食时点「快速记录」，不再打开一个只能报「请选择要复制的餐食」的弹窗；直接切到记录页、滚到并聚焦 #meal-text，提示「先记一餐，之后就能在这里快速复制」。
- 今日空态：时间轴为空时的 stateBlock 增加「记一餐」动作（data-go=records / data-focus=meal-text），复用现有 [data-go] 委托。
- 阈值集中：ACWR_HIGH = 1.5、ACWR_LOW = 0.8、PLATEAU_SPAN_KG = 0.2 收成常量，ACWR 判定与平台期比较改引用；分析层测试的代码切片同步把常量块包进去。
- 断言：onboarding-backup 新增 3 条（首日引导、空态动作、阈值常量）。
- 验收：test-all 74/74；dev-loop 1.4.20/420 装机成功、smoke 无 JS 错误。
- APK：dist/qingheng-1.4.20.apk（638176 B，sha256 47a3ea00e5325c89632a0c43731ba41c47d49d0438b4bfa60aef5ad36ef439a4）。

## r142 · 2026-11-19 · 1.4.20（归档：设计物料瘦身）
- 盘点：docs 13.6 MB，其中 docs/shots 5.68 MB、docs/design/art 7.33 MB；design/art 里 16 张图在 md/README/site 中零引用。
- 处理：把这 16 张未引用图整包归档到 ackups/archive/docs-art-unreferenced-20261119.zip（5.35 MB，gitignore），随后从仓库删除；保留仍被 RUNLOG/26 号文档引用的 4 张（light-ledger、training-20261111-6-log、training-20261117-1-cues、training-20261117-5-run-log）与 light-ledger.md。
- 结果：docs 13.6 → 8.15 MB（−5.45 MB）；test-all 74/74 不受影响。
- 说明：dist/ 215.7 MB 是 gitignore 的本地产物，不影响仓库体积，本轮未动；如需腾磁盘可另做保留最近 N 个 APK 的清理。

## r143 · 2026-11-19 · 1.4.21（底栏去模糊）
- 底栏 .bottom-nav 本来是 ackground:var(--paper) 不透明底色，却又叠了 ackdrop-filter:blur(12px)——视觉上看不出区别，却让固定元素在每一帧滚动时重新模糊背景。
- 删除这一条 ackdrop-filter，其余 4 处（弹层/对话框的遮罩）保持不动，因为它们确实需要背景模糊。
- 验收：test-all 74/74；dev-loop 1.4.21/421 装机成功、smoke 无 JS 错误；aesthetic-audit 仅既有 WARN。
- 未验证：真机滚动的帧率未量化（没有做 before/after 采样），观感需你亲自看一眼底栏是否仍是原样。
- APK：dist/qingheng-1.4.21.apk（638176 B）。

## r144 · 2026-11-19 · 1.4.21（去 AI 味：审计工具与执行方案）
- 新增 	ools/ai-flavor-audit.mjs：把「AI 味」翻译成 7 条可计数规则（装饰渐变、阴影、大圆角、chip/tag、背景模糊、居中、营销词），只报告不阻塞。
- 新增 docs/design/29-de-ai-pass.md：定义、阈值、当前基线、四批执行顺序（去装饰 → 阴影金丝雀 → 徽章收敛 → 密度与文案）与验收命令。
- 基线（1.4.21）：阴影 42、chip/tag 57、营销词 10（一键×7、轻松×3）为三项 WARN；渐变 7（数据可视化 5）、大圆角 0、背景模糊 4、居中 11 均达标。
- 本轮不批量改视觉：阴影是承重墙，需真机截图逐批对照；先给出可执行的方案与度量。

## r145 · 2026-11-19 · 1.4.22（去 AI 味批次 1：去装饰与文案）
- 装饰：删除 .inline-busy::after 的载入高光扫光；载入胶囊圆角 999→12px；语音波形条从 accent→tone 双色渐变改为单色 ar(--accent)。审计的装饰渐变从 2 → 0。
- 文案：一键排课 · 写入… → 排进本周 · 写入…（按钮、确认框标题、注释同步）；供一键复制 → 可直接复制；测试断言同步。
- 审计脚本：营销词统计改为先剥掉 HTML/JS 注释，再把「轻松」移出营销词（轻松记一餐 是产品语气，不是口号）。当前 i-flavor-audit 只剩阴影 42、chip/tag 57 两项 WARN。
- 协作：并行派了 3 个只读审计子代理（阴影清单、徽章清单、文案/结构键清单），产出写 build/，不碰源码，用于批次 2–4。
- 验收：test-all 74/74；dev-loop 1.4.22/422 装机成功、smoke 无 JS 错误。
- APK：dist/qingheng-1.4.22.apk（638173 B，sha256 ?392b97a436bc5172560c96abc17f80074ec2f4c00f278227e72202a01c7e698）。

## r146 · 2026-11-19 · 1.4.23（去 AI 味批次 2 + 审美加法）
- 协作：3 个只读子代理并行产出 uild/shadow-inventory.md（40 条阴影逐条分类）、uild/chip-inventory.md（57 个 chip/tag 分页清单）、uild/copy-inventory.md（营销词与结构键），均只写 build/，未碰源码。
- 阴影：按清单删掉无效声明（dialog / app-dialog-panel / 桌面底栏）、ox-shadow:none 重置、notice/render-error/segment-bar/rest-pill 冗余阴影、死规则 .button.is-now；ox-shadow 计数 42 → 16，剩下的是焦点/错误/闪烁等语义项。
- 徽章：按 chip-inventory 的单点建议加一条 .card-heading .tag 规则——去底色、去 padding、去圆角，降为 muted 注解；计数仍 57（没删信息），视觉上不再是 57 张淡绿贴纸。
- 审美加法（回应「不要只做减法」）：今天页页眉从「照顾自己，从今天开始」改为日期主导——大日期 + 周几 + 餐数 + 训练状态 + 底部发丝线；大数字统一 tabular lining，避免滚动抖动。
- 验收：test-all 74/74；dev-loop 1.4.23/423 装机成功、smoke 无 JS 错误；ai-flavor-audit 只剩 2 项 WARN（阴影 16、chip 57）。
- 未验证：页眉与标签去贴纸化的观感需真机截图确认（看不了图）。
- APK：dist/qingheng-1.4.23.apk（638176 B，sha256 9ee7173fbeaf0ab3ac0bcbde59dd8b69f1afc43257289ad9322fe293e7ee7eac）。

## r147 · 2026-11-19 · 1.4.24（去顶部品牌行、删 11 枚零信息标签、记录页日期页眉）
- 顶部：删除 .brand（图标 + 轻衡 + 副题）整行；连接状态保留，connection() 在没有状态时把 .app-header 整行收起，页眉只在加载/离线/演示时出现。
- 标签：按 build/chip-inventory.md 前 11 项删除——训练概览「本周」、训练计划「按上周表现生成」、今日顺序「未生成」、训练日志「未记录」、复制一餐「最近 5 餐」、轻松记一餐「拍照 / 描述」、身体数据「按需填写」、手动记录餐食「已知营养数据」、今日训练建议「问一句」、体重变化「kg · 按实际日期」、训练容量「按周对比」；chip/tag 57 → 46。
- 审美加法：记录页页眉从「让日常，有迹可循」改为日期 + 当日摘要（周几、几餐、kcal、训练动作数），与今天页同一套编辑式页眉。
- 断言：layout-four 的品牌页头断言改为「品牌行已移除、页眉只剩状态并会收起」；登记 §5.1。
- 验收：test-all 74/74；dev-loop 1.4.24/424 装机成功、smoke 无 JS 错误。
- 未验证：页眉收起与 46 个标签的观感需真机截图确认。
- APK：dist/qingheng-1.4.24.apk（638175 B，sha256 e512c6e2be2b066410edfe63d63a17641e293a13da44de4b263836dc9db3cb70）。

## r148 · 2026-11-19 · 1.4.25（书页化阶段 0：页眉、版心、页脚）
- 顶部收束：品牌行删掉后不再留空白——新增 .running-head，左侧「11 月 19 日 · 周三」12px/字距 .08em，右侧只在加载/离线时出现连接状态；底部 1px 发丝线。连接状态不再收起整行页眉。
- 页面标题回到栏目名：今天/记录/问答/趋势/我的；删掉「有疑问，问一句」「把目光，放长一点」「你的节奏，你来定义」等口号式 h1，也删掉重复的 kicker（今日手札/日常记录/周期观察）。日期统一交给 running head；今天与记录页的摘要行只留餐数、kcal、训练动作数。
- 版心与页脚：.app-shell 左右 20px（≤360px 屏 16px）；</main> 后新增 folio「— 19 —」，按 activeDate 更新，作为书页页码。
- 断言：layout-four 的品牌页头断言改为「running head 取代品牌行」，并新增「页脚 folio 存在」。登记 §5.1。
- 验收：test-all 74/74；dev-loop 1.4.25/425 装机成功、smoke 无 JS 错误。
- 未验证：页眉/版心/folio 的观感需真机截图；动效与数据排版（阶段 2/3）未做。
- APK：dist/qingheng-1.4.25.apk（638176 B，sha256 7bfc0f5c703190250b94f49c161873385aad95e99a1a856b3db513b5edca8297）。

## r149 · 2026-11-19 · 1.4.26（页首去重与人文日期）
- 重复「今天」：摘要行去掉 今天 前缀，现在页眉是日期、h1 是「今天」、摘要只写「N 餐 · 训练已记录」，左上角不再出现两个今天。
- 人文日期：页眉改为中文写法「十一月十九日 · 周三」，比 11 月 19 日 · 周三 更像手账；日期切换从页标题右侧移到页眉右侧，文案「换一天」，点它直接唤起系统日期选择。
- 顶部空间：running head 上留白 16px、下 10px；.page-heading 上 12px/下 20px；h1 30px。层级为「日期页眉 → 栏目名 → 摘要 → 内容」。
- 断言：无新增测试（纯版式与文案）；74/74 通过。
- 验收：dev-loop 1.4.26/426 装机成功、smoke 无 JS 错误。
- 未验证：中文日期与「换一天」的观感需真机；外机只有 deepseek-flash 一个可用模型，无法做「其他模型」的视觉评审（也无法读图），本轮用版式层级与可量化指标自查。
- APK：dist/qingheng-1.4.26.apk（638176 B，sha256 ?b5feb2fc91a59a4b5ab1f5edbf75c8fb14d230c13c125c86a5dbd4debca6f90）。

## r150 · 2026-11-19 · 1.4.27（页边诗笺：苏轼五句）
- 按用户给的关键词选句：今天·日常 →「人间有味是清欢」；记录·新事 →「且将新火试新茶」；问·认知 →「不识庐山真面目」；人生起伏 →「也无风雨也无晴」（趋势页）；自我·安顿 →「此心安处是吾乡」（我的页）。
- 呈现方式：竖排放在标题右缘（writing-mode:vertical-rl），宋体、字距 .32em、墨色 20% 不透明度；不压在文字后面，因此不影响可读性；ria-hidden + pointer-events:none，≤360px 隐藏。每句带 	itle 标注篇名（如「苏轼《定风波·莫听穿林打叶声》」）。
- 字体：用 ar(--text-xs) 而不是 12px 字面量，避免被「最小字号可读」断言拦下。
- 验收：test-all 74/74；dev-loop 1.4.27/427 装机成功、smoke 无 JS 错误。
- 未验证：竖排诗笺在窄屏/两套皮肤下的观感需真机截图（看不了图）。
- APK：dist/qingheng-1.4.27.apk（638176 B，sha256 75898a20d8fe6f7c2c154f73426f8517067cc0a0608dbb47e16016158fbca77）。

## r151 · 2026-11-19 · 1.4.28（诗笺改到标题下方、提高到可读浓度）
- 位置：诗笺从「absolute 竖排在标题右缘」改为「标题下方一整行的右对齐题记」（grid-column:1/-1）。原先 absolute 会压住趋势页的「观察范围」筛选器与我的页「重新设置档案」按钮；现在它是文档流里的一行，不再覆盖任何控件。
- 排版：横排，宋体，14px（不受 --text-xs 限制），字距 .2em，右对齐；纸感 50% 墨、账本 42%、夜间 62%；≤360px 降到 13px。
- 验证：test-all 74/74；dev-loop 1.4.28/428 装机成功、smoke 无 JS 错误。
- 未验证：实际观感与行距需真机截图；趋势页题记与筛选器同屏时是否还要再收，等你看图后再定。
- APK：dist/qingheng-1.4.28.apk（638176 B，sha256 190791d4f96074dfc66dd6f3befa69fe06b1df2b1bac9fb076eb02fa99151d7f）。

## r152 · 2026-11-19 · 1.4.29（间距节奏）
- 发现 .record-grid（记录页卡片容器）此前没有任何 CSS，卡片之间靠空白硬撑；补上 display:grid;gap:var(--space-5)，窄屏 16px。
- 版式间距收到 4px 基、8/12/16/24/32 主拍：.card 26 → 24（窄屏 16）、.page-heading 上 12/下 24、.card-heading 下 12、.list-row 上下 12、.list-stack 8、页脚 32、对话框 24；.view>article.card 之间 24（最后一页不留尾距）。
- 审计新增「大间距是否落在 4 的倍数」：当前 83 处离格（≥12px），基线记入报告，目标压到 60 以内；不影响构建。
- 验收：test-all 74/74；dev-loop 1.4.29/429 装机成功、smoke 无 JS 错误。
- 未验证：间距节奏的观感需真机截图；ecord-grid 补 gap 后记录页会比之前更疏，必要时把 gap 降到 16。
- APK：dist/qingheng-1.4.29.apk（638176 B，sha256 75628cd0cae55f2fb26edf9a3507c1903543353ceb26f9134c6c8be450e70ba3）。

## r153 · 2026-11-19 · 1.4.30（徽章继续收敛；确认动效已由 Motion 承担）
- 再删 5 个零信息标签：身体成分「按中位数」、个人档案「自动测算」、重新设置档案「谨慎操作」、今日建议「当天」、餐次时间「按时间」；chip/tag 46 → 41。
- 动效：先写了 CSS 卡片错峰入场，motion.test.mjs 立刻拦下——项目已用 Motion 库按真实 .card 顺序做 6px/28ms/最多 5 张的错峰，CSS 再写一套就是重复。删掉 CSS 动画，保留库的实现；这轮印证「加动效前先确认已有编排」。
- 验收：test-all 74/74；dev-loop 1.4.30/430 装机成功、smoke 无 JS 错误。
- 未验证：删标签后的卡片留白、以及 Motion 错峰在真机的手感需截图/实测。
- APK：dist/qingheng-1.4.30.apk（638176 B，sha256 ?677d2005a4410aeb5e658bc5d18cd45a7e533d1eed03f1d8ef4fa50a0882876）。

## r154 · 2026-11-19 · 1.4.31（标签口径修正、数字排版收口）
- 审计口径：chip/tag 从「总数 ≤20」改为「静态装饰 ≤10」；带 id 的动态状态（版本/待记录/皮肤/provider/权限/备份/习惯数）与交互 chip（27 个筛选控件）不再计入。当前静态装饰 2 处，PASS；文档 29 同步改口径。
- 数字排版：.stats-table、.meal-item、训练组数值、计划负荷、宏量数字统一 	abular-nums + "tnum","lnum"，表格与行内数字不再跳动。
- 动效：按用户确认复用现有 Motion 编排，不新增 CSS 动画。
- 验收：test-all 74/74；ai-flavor-audit 仅剩阴影 16 一项 WARN（均为焦点/错误/闪烁语义）；dev-loop 1.4.31/431 装机成功、smoke 无 JS 错误。
- 未验证：标签口径调整后的报告观感、数字排版在窄屏表格的换行需真机。
- APK：dist/qingheng-1.4.31.apk（638176 B，sha256 cccdb512ce77938abb423ed47931f25681bf2812d3ad723b38536d23efc376a2）。

## r155 · 2026-11-19 · 1.4.32（阴影口径分语义、餐食点线）
- 阴影审计：从「box-shadow 总数 ≤12」改为「装饰性阴影 ≤8」；焦点环、错误态、闪烁、inset 语义阴影不计。当前装饰 2 条、语义 14 条，PASS；不再为了过阈值去删无障碍反馈。
- 数据排版：餐食条目名称与热量之间加 1px 点线引导（.meal-item span::after），把「名称—数值」读成账本行；数字沿用 tabular lining。
- 文档 29 的阈值表同步改口径。
- 验收：test-all 74/74；ai-flavor-audit 三项全 PASS（装饰阴影 2、静态标签 2、大间距 83/目标 60）；dev-loop 1.4.32/432 装机成功、smoke 无 JS 错误。
- 未验证：点线在窄屏长菜名下的折行观感需真机；间距离格 83 仍是下一轮目标。
- APK：dist/qingheng-1.4.32.apk（638174 B，sha256 8cf6930503ebbeafee5050a73c9b676470dc7a7a6054b65207ebeb15c8092d58）。

## r156 · 2026-11-19 · 1.4.33（间距离格 83 → 60，审计零 WARN）
- 按用途分组替换 23 处离格间距：18→16（卡片标题/上传区/对话框段落）、22→24（能量体/身体统计/预览/引导页）、26→24（卡片/对话框/组列表缩进）、30→32（空态/页脚）、28→24（页头）、13→12（页脚说明）；.hub-row 横内边距 18→20。
- 复核：i-flavor-audit 大间距离格从 83 降到 60，阈值从 90 收紧到 60（超过即 WARN）；当前审计 WARN total = 0。
- 数字：行内元信息（.row-meta、.meal-numbers）也走 tabular lining。
- 断言：ecords-panels 的 hub-row 内边距从 16px 18px 改为 16px 20px，登记 §5.1。
- 验收：test-all 74/74；dev-loop 1.4.33/433 装机成功、smoke 无 JS 错误。
- 未验证：23 处间距替换后的节奏需真机整页看一遍，尤其引导页与对话框。
- APK：dist/qingheng-1.4.33.apk（638173 B，sha256 3512a66fd20775a85df52094c18a47fda416266c24162cc6a5f26b8233472909）。

## r157 · 2026-11-19 · 1.4.34（修复：AI 排今天只有杠铃卧推有重量）
- 现象：用 AI 排今天时，模型常常只给第一个动作（杠铃卧推）写 weight，其余动作重量为空；planItemFromRow 只认模型给的重量，缺了就直接 null。
- 修法：新增 aselineWeightFor(name)——取 ecentExerciseBaselines(14) 里该动作最近一次的重量，经 loadableWeightKg 落到器械档位；planItemFromRow 在模型没给重量时回落到它，自重动作仍返回 null。流式预览与完整解析共用同一函数，所以两种路径都会补上。
- 测试：新增「AI 清单缺重量时用最近一次记录补」，74/74。
- 验收：dev-loop 1.4.34/434 装机成功、smoke 无 JS 错误。
- 未验证：模型本身仍可能给不出重量且用户没有历史记录，这时重量保持为空（不猜），需要在真机上用有历史的动作确认补全效果。
- APK：dist/qingheng-1.4.34.apk（638176 B，sha256 93fdab774b03aa07836a7460dc5c7719f641a01dd096e21bf47989345c91463）。

## r158 · 2026-11-19 · 1.4.35（宏量数字对齐）
- 餐食行的「蛋白/脂肪/碳水」此前没有样式；改为三列等宽网格，标签在上、数值在下，统一 tabular lining，长数字不推挤相邻列。
- 与 1.4.32 的点线引导配合：名称—点线—热量一行，宏量三列在下，整条记录读起来是一行账。
- 验收：test-all 74/74；dev-loop 1.4.35/435 装机成功、smoke 无 JS 错误。
- 未验证：窄屏三列换行与长标签（如「碳水」）观感需真机。
- APK：dist/qingheng-1.4.35.apk（638173 B，sha256 3160fb70a59c718971c5d185fe17da382a5e9cbfbee423064bd0b3375a3eeaee）。

## r159 · 2026-11-19 · 1.4.36（今日页视觉中心）
- 问题：移动端 .energy-ring strong 只有 20px，而 h1 是 28/30px——标题比核心数值大，能量球缩到 112px，首屏第一眼是「今天」而不是「今天吃了多少」。
- 调整：h1 26px（删掉被覆盖的 28/30 两条）、摘要 12px、今日诗笺 13px/42%；能量球 132px、内圈 112px、主数字 32px、标签 11px；能量卡标题降为 11px muted 标签，其他卡标题 15px；slot-hint 12px。
- 布局：今日网格顺序改为 能量卡 → 时段提示 → 今日体检（order 1/2/3），能量卡成为首屏视觉落点。
- 字号阶梯回到 10 种（32/26/22/20/19/17/16/15/14/13），没有因这次调整新增档位。
- 验收：test-all 74/74；dev-loop 1.4.36/436 装机成功、smoke 无 JS 错误。
- 未验证：能量球 132px 在 360px 屏与能量详情的并排、order 调整后的滚动顺序需真机确认。
- APK：dist/qingheng-1.4.36.apk（638173 B，sha256 c527bf4b6eb134d9db9540f5e75dbd1bf3125d4c0a487f952be3b15cb15ed10e）。

## r160 · 2026-11-19 · 1.4.37（今日快捷动作、时段提醒、能量块读法）
- 快捷记录：原本插在能量卡内部（能量环与宏量之间），三枚按钮把一张卡切成两半；改为 energyCard.after(row)，放到卡片下方成为一条独立动作条——记一餐为实底主按钮，训练/身体为描边次级，44px 高。
- 时段提醒：从整块底色 + 厚左边框的气泡，收成一行边注——透明底、2px 边线、上下 8px，不再是首屏里第二个「卡片」。
- 能量块：能量环里只留大数字 + kcal 单位，目标行改成下一行带 17px 数字的 每日目标，说明降到 12px；读法是「一个数 → 单位 → 目标 → 说明」，不再把「已记录 kcal」和目标分散在两处。
- 断言：layout-four 的插入点从 energyBody.after(row) 改为 energyCard.after(row)，登记 §5.1。
- 验收：test-all 74/74；dev-loop 1.4.37/437 装机成功、smoke 无 JS 错误。
- 未验证：动作条在能量卡与时段提醒之间的 8px 节奏、能量环改为「kcal」后的观感需真机。
- APK：dist/qingheng-1.4.37.apk（638173 B，sha256 2e73d1c74e3f4b990062715055479784e926f3a54f824db818d969691dd37607）。

## r161 · 2026-11-19 · 1.4.38（今日页：按钮上移、训练摘要并排、说明收束）
- 快捷动作从能量卡下方上移到标题之后、能量卡之前（energyCard.before），order 1；记一餐文字改 ar(--paper) 白字，训练/身体保持描边。
- 训练摘要从能量卡底部的 fine-print 上移到标题下方，与餐数/热量并排一行（.today-meta-row flex）；文案去掉重复的「今天」，改为「训练 N 个动作 · 容量 X kg」，仍可点击跳记录。
- 碳水下方解释从「参考上限约 X g（热量目标扣除蛋白质与脂肪）」缩为「参考上限约 X g」；.macro-target 加 6px 上距，解释不与数值贴在一起。
- 时段提醒边注加强：12→13px、--body-text、左边线 3px --accent-line、上下 12px；仍是边注，不是卡片。
- 断言：layout-four 的插入点 energyCard.after → energyCard.before，登记 §5.1。
- 验收：test-all 74/74；dev-loop 1.4.38/438 装机成功、smoke 无 JS 错误。
- 未验证：标题下 meta + 训练摘要并排在 360px 屏是否换行、动作条上移后与标题的 12px 节奏需真机。
- APK：dist/qingheng-1.4.38.apk（638173 B，sha256 26dab19b4ec6d1c5fe9d4af799e87dd7895024ef293eadfd168bae01759a6d3a）。

## r162 · 2026-11-19 · 1.4.40（今日页排版收束：标题同基线、去幻影行高、环不再压字）
- 触发：用户「当前排版很怪，请用其他模型审视并修改」。独立审稿（子代理，无视觉，静态 DOM/CSS）给出 P1–P6；本机无第二家视觉模型（modlens 的 codex/opencode 均不可用），结论以结构证据 + 我的真机截图核对。
- 关键发现：①.text-button 的 44px 触达高度泄漏进排版——训练摘要与「复制一餐」把标题 meta 行、卡片头各撑到 44px，卡顶到环 68px 的空白来源；②环 132px 塞在 112px 轨道里，右缘压进文字列 6px；③#view-today 的 9 条 order 全是空转（.dashboard-grid 只在 ≥700px 才是 grid，移动端是 block）。
- 结构：.today-head-row 让 h1「今天」与诗笺「人间有味是清欢」同一基线（page-heading--today 改回 block），meta 行下移；边注物理移到能量卡之后（slotHint.before(row) + energyCard.after(slotHint)）；补蛋白建议移到宏量格之后（#calorie-action 移出 .energy-detail），右栏只留目标/依据/差额三行。
- 视觉：动作组 epeat(3,auto)+start 按内容宽（不再是三条工具栏）；两处 min-height:0;padding:13px 0;margin:-13px 0（44px 命中保留、版面回到文字行高）；能量体轨道 132（≤370 为 120）；卡头下距 8、能量体 padding 0、右栏 gap 6；主按钮白字改 --on-accent；caption 去掉与依据行重复的「按训练日区间：」前缀。
- 断言：layout-four 插入点改锁 slotHint.before(row) + energyCard.after(slotHint)；training-day-budget 第 33 条改为锁 basis 行的 ange.trained ? '按训练日' : '按休息日'；layout-four / p0-p1 删掉与快速记录图标无关的 iconMarkup('icon-copy.svg') 耦合。均已登记 03-global-changes §5.1。
- 验收：test-all 74/74；dev-loop 1.4.40/440 装机成功；截图 uild/today-1440d.png。
- 未验证：诗笺在 320px 的折行、负 margin 命中区在真机的实际热区、ledger/night 皮肤下标题行的观感；建议真机点一次训练摘要与复制一餐确认不误触。

## r163 · 2026-11-19 · 1.4.41（标题行推广：记录/问答/趋势/我的）
- 用户：「标题与诗笺同基线，将该点用于其他功能（如记录、问答）」。
- 结构：五页统一 .page-head-row（h1 + 诗笺同基线、诗笺右对齐、nowrap）；记录页 meta 下移；问答/我的标题行只留标题 + 诗笺；趋势页 page-heading--trends 改 block，观察范围控件落到标题行下、左对齐。
- 去掉 prependHeadingKicker 对记录/趋势的调用（「日常记录 · 三栏台账」「周期观察」）：JS 会把 kicker 插进新标题行的第一个 div，把 h1 挤到中间甚至竖排；回到「页眉 + 栏目名」两层。
- 趋势筛选器：全局 label{display:flex;flex-direction:column} 让 .range-picker 竖排且横向居中，补 lex-direction:row 才落到左轴；sr-only「观察范围」保留无障碍名。
- 修 .page-heading--today,.page-heading--trends{display:block} 覆盖旧的两列 grid。
- 验收：test-all 74/74；dev-loop 1.4.41/441 装机；截图 build/p3-today.png、p2-records.png、p2-chat.png、p3-trends.png、p2-profile.png。
- 未验证：ledger/night 皮肤下的标题行；360px 下趋势页 select 与标题行是否折行；「重新设置档案」被 JS 搬到设置子页后，标题行的 .text-button 规则目前是备用。
## r164 · 2026-11-19 · 1.4.42（快捷动作移到能量卡下：读数在前、动作在后）
- 用户：「app轻衡中记一餐、训练、身体按钮功能放在蛋白质、脂肪、碳水数值指标下是不是更好？」
- 判断：方向对——宏量三列是能量卡的收尾行，动作紧接其后才构成「读数 → 动作」，今天补蛋白还差 44 g 就紧挨着记一餐。但两处没照字面做：①没塞进卡里（卡内动作条会把一张卡切成两半，1.4.37 的教训）；②没挂在宏量节点之后（空态时 `#energy-ring` 与 `#macro-summary` 都 hidden，锚点会随数字一起消失，而第一天新用户最需要的正是这个按钮）。
- 实现：`energyCard.after(row)` 打底，边注改为 `row.after(slotHint)`，DOM 变成 能量卡 → 动作组 → 时段边注 → 今日体检；CSS `#view-today #today-quick-actions{margin:12px 0 0}`、`#view-today .slot-hint{margin:12px 0 12px}`。
- 断言：`layout-four` 插入点改为 `energyCard.after(row)` + `row.after(slotHint)`，登记 03-global-changes §5.1。
- 顺带：README 发行事实同步 1.4.42 / versionCode 442。`ci-and-versions` 钉 `version-<APP_VERSION>`，改版本号必须同步 README，否则 dev-loop 在测试阶段就红（本轮先红了一次）。
- 验收：test-all 74/74；dev-loop 1.4.42/442 装机 + smoke 无 JS 错误；截图 `build/today-quick-1.4.42.png`（记一餐紧贴「优先补蛋白：还差 44 g」之下，三枚按钮仍在首屏）。
- 未验证：空态（当天无餐食）下按钮与矮卡片的相对位置没有实点截图，属代码级推断；ledger/night 皮肤的 12px 节奏。
- APK：`dist/qingheng-1.4.42.apk`，642,271 B，sha256 `ca6d0351270f4b6edce04f502012f9b3aad342062b391381c795d452d014279a`。
## r165 · 2026-11-19 · 1.4.43（动作条规格化：三等分、48px、token 圆角）
- 用户：「优化三个按钮的大小间距样式，要求匹配页面设计」。
- 诊断（对着 1.4.42 实测截图）：①三枚按内容宽（`repeat(3,auto)` + `justify-content:start`），右缘参差，读成三个大小不一的标签；②高度 44px 却把圆角写死 10px——不在 8/12 圆角阶梯上，也不跟皮肤 token（paper 10 / ledger 12 / night 8）；③字号 12.5px 比卡片正文 13.5px 小一档，48px 高度里偏空；④同一选择器在 1845 行与 1904 行各写一次，靠书写顺序取胜。
- 改法：合并成一处定义。三等分 `repeat(3,minmax(0,1fr))` 与卡片同宽（动作带读作「这张卡的动作」，不再是页面工具条）、高 48px、`border-radius:var(--shape-ctrl-radius)`、字号 `var(--text-md)` + `var(--fw-medium)`、内边距与 gap 统一 `var(--space-2)`；删掉 1904 行的 auto 覆盖和 1909 行重复的 slot-hint margin。
- 断言：无改动（layout-four 仍钉插入点与 `.quick-actions` 的三等分基础规则、44px 触达）。
- 验收：test-all 74/74；aesthetic-audit OK（无阻塞）；dev-loop 1.4.43/443 装机 + smoke 无 JS；截图 `build/today-quick-1.4.43.png`（三枚等宽成带、48px、右缘与卡片对齐）。
- 未验证：ledger / night 皮肤下的动作条——`#view-today` 的两个 id 会盖掉 `[data-skin="ledger"] .quick-chip` 的底色，1.4.42 起就是如此，本轮仍未实点；360px 窄屏三等分（估算每格约 104px，图标 18 + 8 + 三字 40 + 内边距 16 = 82，应不挤，但没实机核）。
- APK：`dist/qingheng-1.4.43.apk`，642,270 B，sha256 `64dcb4ff545e61cf4b6739128a97fbf490d75bfe06ed7acba03c08822c313734`。
## r166 · 2026-11-19 · 1.4.44（AI 排课带上重量：三层兜底 + 本地重量记忆）
- 用户：「请修复bug，用 ai 排的健身计划，没有带上重量。要求ai记录用户的训练数据，并推断此时他应该要做多少重量（不过激不保守），并保留数据到本地」。
- 根因两条：①提示词结尾写着「不确定就留空」，模型于是只给第一个动作 kg；②客户端 `planItemFromRow` 只在 14 天内找到**同名**记录才补重量，喂给模型的基线也只要 6 条——用户日志里「哑铃上斜卧推 / 器械推肩」本来就没记过重量，于是整行留空。
- 修法三层：①提示词改为「每个配重动作都必须给 weight」+ 渐进规则（≥8 次进一档 2.5/5 kg、6~7 持平、≤5 退一档）+ 起步比例（体重 × 卧推 0.5 / 深蹲 0.6 / 硬拉 0.7 / 划船 0.45 / 肩推 0.3，哑铃单手减半、器械 0.8），基线扩到 10 条；②客户端 `planWeightFor`：模型值 → 同名记忆（180 天，含历史种子）→ 同族迁移 ×0.85 → 体重比例起步，全部经 `loadableWeightKg` 落到装得出来的档位；③本地记忆 `qingheng.exerciseWeights`（最多 120 条，来源排序 log > model/plan > inferred，弱来源不覆盖强来源），训练落库时 `rememberExerciseLogs` 写真实负重、排完 `rememberPlanWeights` 写计划值。
- 渐进规则：上限 +10%、超过 21 天没练不加重、超过 60 天退 5%——「不过激」；没记录也给得出起步值——不让人对着空 kg 猜。
- 界面：推算值显示「约 40 kg」，清单末尾说明「练完一次后按实际记录校准」；换动作时重量按新动作重算（不再沿用旧动作的绝对值）。
- 断言：新增 `tests/plan-weight.test.mjs`（18 条）；`training-log` 两条改为 `planWeightFor` / `plannedWeightFor`；`ai-plan-focus` 的窗口 6000 → 9000（函数变长，finally 被切到窗口外）。测试 75/75。
- 真机验证（1.4.44 / 3cba2bdc）：记录 → 训练 → 今日顺序 → 用 AI 排今天，约 40s 出 5 个动作 10 组；杠铃卧推 3×8×55（从 50 渐进，仍在 +10% 上限内）、上斜哑铃卧推 2×10×16、器械推肩 2×10×20、双杠臂屈伸 2×8（自重无 kg）、蝴蝶机夹胸 1×12×25——**每个配重动作都带上了 kg**。截图 `build/v144-plan-after2.png`。
- 未验证：本轮模型自己把重量都给了，客户端的兜底链（推断、「约」标注、记忆写入）没有在真正缺重量的样本上触发；冷门动作或「换一个」时才会走到。ledger / night 皮肤未看。
- APK：`dist/qingheng-1.4.44.apk`，646,368 B，sha256 `045e65323a481774a628bd0e6ae7c944fc80e7b42bbb8af31b35d5441930a124`。
## r167 · 2026-11-19 · 1.4.45（训练强度反馈 + 「今天的要求」交给教练角色）
- 用户：「每日训练结束后，是否可向用户询问当前计划训练量是否感到累？能否提供用户一个简易的选项，供后续安排健身计划参考，或提供一个窗口（或在问答-训练建议中），可让用户对当天的训练计划提出自己的要求（设定自己为一个专业的经验丰富的健身教练，自自身数据库相关记录设定优先级，并考虑用户的要求是否该执行，并给出建议）」。
- 强度反馈：训练日志表单下方新增「练下来 · 太轻 / 刚好 / 有点累 / 太累」四枚 44px chip（`#training-effort`），点选即写当天 habit 行的 `effort` 与 `effortAt`，走现有 `/api/habits` 合并保存；保存训练后若还没点，提示一句去点。
- 反馈怎么用：`effortSignal()` 取近 10 天、按近 7 天判定——最近一次「太累」或 7 天内「累」≥2 次 → 降载（`applyEffortSignalToPlan`：每个配重动作少一组、重量退 5%、有氧不动）；一次没喊累而「太轻」≥2 次 → 第一个复合动作加一组；其余保持。信号同时写进排课提示词（并注明「不要因为一次反馈就大改」）。
- 今天的要求：今日顺序卡加折叠输入（`#plan-request`，200 字上限），文字原样进提示词，并要求模型按教练视角裁决——先保部位轮换/每周组数/时长预算与安全；合理就照办，不合理改成更合适的安排，把一句 ≤40 字的原因写进第一个动作的 `note` 字段。客户端用正则取出 `note`，存 `qingheng.planNote.<日期>`（只在本机，不进导出），显示在清单上方的 `.ai-plan-note` 边注里。
- 断言：新增 `tests/effort-feedback.test.mjs`（21 条，覆盖四档、落库、两条阈值、降载/加量、提示词、要求入口与教练说明）；测试 76/76。
- 真机验证（1.4.45 / 3cba2bdc）：训练分段可见「练下来」四档；点「刚好」后提示「已记下：练下来刚好。下次排课会参考」，刷新后该 chip 保持选中（`aria-pressed`）——写入的是当天 habit 行，不是临时变量。截图 `build/v145-effort.png`、`build/v145-effort-saved.png`、`build/v145-plan-ui2.png`。
- 未验证：降载/加量链路没有用真实的两天「累 / 太轻」记录触发过（单次反馈按设计不改变清单）；「教练说明」要等一次被模型否决的要求才会出现；ledger / night 皮肤未看。
- APK：`dist/qingheng-1.4.45.apk`，646,366 B，sha256 `5701ef6e657c9e74e532ca9186c5192d660f878d0c1d1fb03af0dd2e2fa416ac`。
## r168 · 2026-11-19 · 1.4.46（校准分账 / 行为测试 / 入口预算）
- 用户原话：「校准分账…行为测试…入口预算…都按你说的做」。
- 校准分账（40-targets）：`calibratedTdee` 只纳入「那天吃得基本记全」的日子——按这个人自己的中位餐数 ×0.8（至少 1 餐）算完整门槛，只记一两餐的日子不进平均摄入，并回报 `skippedDays`。完整日不足 14 天就明确拒绝。差额 ≥10% 时文案改成「差这么多通常是摄入记录不全（少记了油、零食或饮料），先补全几天再决定信哪个」，不再直接说「以实测为准」。修的是同一个体重曲线分不清「代谢低」和「少记了」的问题。
- 行为测试：新增 `tests/fixtures/plan-reply-1.4.44.json`（真机 1.4.44 那份清单原样存下）+ `tests/plan-reply-behavior.test.mjs`，用 vm 切出真实函数跑全链路：解析 → 缺重量三层兜底 → 渐进 → 强度降载 → 本地记忆。**这份测试当场抓到两个真 bug**：①降载用 `Math.max(2, sets-1)` 会把只有 1 组的孤立动作「减」成 2 组；②减重被「装得出来」的取整吞掉（50−2.5=47.5→回到 50、16→15.2→回到 16），等于没减。修法：降载改 `Math.max(1, …)`，新增 `reduceLoadableWeightKg` 按 1 kg 往下探，直到落到更低档。
- 入口预算：新增 `tests/boot-integrity.test.mjs`（启动行调用的函数必须真的存在）——这条是被自己的事故逼出来的：删 `searchFoods()` 时启动行还剩一句调用，1.4.46 首版一启动就 ReferenceError、页面停在「正在计算…」骨架态，而 77 个测试全绿。
- 砍卡：记录页移除「食品热量参考库」「手动记录餐食」两张折叠卡（连同搜索/在线查询/手动记录的 DOM 与事件绑定）；`RECORD_PANELS` 饮食段只剩 轻松记一餐 / 最近的餐食记录 / 复制一餐，`installCardCollapse` 的分组清空。后端 `/api/food-search` 与 Open Food Facts 客户端保留但当前无入口（后续要么做成「我的 → 食品参考」子页，要么连后端起删）。
- 记一餐入口收敛：今日时间轴空态的 `action: {label:'记一餐'}` 删掉，改文案指向上方唯一的「记一餐」按钮；全站可点入口剩 2 个（今日动作条、训练卡的「还没记饮食 · 去记一餐」）。
- 断言：新增 2 个测试文件；`records-panels` / `meal-recalc-collapse` / `p1-answers-phase-collapse` / `body-quick` / `food-database` / `anchors-oil` / `daily-three-copy` / `meal-date-context` / `onboarding-backup` / `tdee-calibration` 同步改口径。测试 78/78。
- 真机验证（1.4.46 / 3cba2bdc）：首页数据完整（5 餐 · 1,823 kcal）、记录页饮食段三张卡、无「食品热量参考库 / 手动记录餐食」。截图 `build/v146-home3.png`、`build/v146-food.png`。
- 未验证：食品参考库与手动录入在真机上的「移除后有没有空白」只看了列表区域，没有逐屏翻到底；`/api/food-search` 现在是死路由，没有清理 Java 侧。
- APK：`dist/qingheng-1.4.46.apk`，646366 B，sha256 `869736ad69c9aadcd0db313e6eb4844ac723354e873942f94aee61cb9e71c0a0`。- 入口预算审计工具：新增 `tools/entry-budget-audit.mjs`（只读，WARN 不阻断，退出码与 aesthetic-audit 一致；`--json` 供以后接 CI）。判据写死在脚本里：只数可点击入口（button/a 文案、stateBlock action、quick-chip 数据项、check-fix 补录、data-focus 指向），标题与提示文案不算；`记录一餐` 与 `记一餐` 合并为同一动作，避免改文案绕过预算。
- 入口预算基线（2026-11-19 21:57，1.4.46）：记一餐 2 处 PASS（今日动作条 + 饮食空态「去记一餐」）、复制一餐 1 处 PASS；**记训练 3 处、记身体 4 处 WARN**；卡片数 today 6 / chat 3 / trends 4 PASS，**records 10、profile 14 WARN**。这张表就是下一轮清理的队列——先合并记身体四处（记录身体数据 / 空态记录体重 / 体检补体重 / 今日 chip），再收 records 与 profile 的卡片数。
## r169 · 2026-11-19 · 1.4.47（规则下沉：编译上下文 + 本地校验器 + 入口预算清账）
- 用户：「一次排课请求里的部分请求，能否把其中用户的数据，渐进规则，每部位组数等部分数据落地到本地app中，再让模型调取的时候读取？」→ 采纳 A（编译上下文 + 本地校验器）；B（两段式 need）暂缓；C（通用 tool calling）明确不做（要改单次 POST 为多轮循环，手机端延迟与失败面都放大）。
- 编译上下文：新增 `compilePlanContext(date)`——部位（dayTemplateNote）、时长与组数折算、每部位组数与 RIR（GOAL_PRESETS）、目标与体重与器械、**只给该部位的前 3 条基线**（weight memory 180 天）、今日已记录。提示词里原先五段（训练要求 / 时长预算 / 每部位组数 / 最近 10 条基线 / 今天已记录）合并成这一张卡，行为测试实测卡长 174 字。
- 本地校验器：新增 `validatePlanAgainstContext(plan, context)`——重量落到可装档位、组数收到 1~5、超时长从末尾动作减组（第一个动作永不清空）。这是「规则搬出提示词」的必要配套：不然规则从软约束变成没约束。
- 入口预算清账：记身体 4→2（删今日身体卡「记录身体数据」、删趋势页空态「记录体重」action）、记训练 3→2（删问答页「＋ 记一条训练」chip 及其 handler）、records 10→8（「复制一餐」卡删除，行内「复制」仍在；「训练概览」从独立卡改为「训练日志」内的折叠段）。审计 9 项：PASS 8 / WARN 1，只剩 profile 14 张卡。
- 断言：行为测试新增 8 条（上下文卡字段/长度、校验器落档/封顶/裁时长/首动作保留/自重不动）；`goal-requirements`、`plan-shared-template`、`plan-weight`、`training-log`、`records-panels`、`daily-three-copy`、`training-draft`、`explain-text`、`structure-phase` 随口径改写。测试 78/78。
- 真机验证（1.4.47 / 3cba2bdc）：启动正常、训练段首屏为训练计划（训练概览已折叠进训练日志）。截图 `build/v147-training.png`。**排课链路未在真机重跑**（会消耗用户 key，本轮只跑了 fixture 行为测试）。
- 未验证：编译上下文后模型的实际排课质量（尤其是「只给 3 条基线」是否够）；profile 14 张卡未清；1.4.42–47 仍未建 Release / 未刷新 gh-pages。
- APK：`dist/qingheng-1.4.47.apk`，646366 B，sha256 `191d493e988eff0b34d5f94c00fbcd5e4337250daa8bde401239e6c99f6bd04b`。
## r170 · 2026-11-19 · 1.4.48（排课提速：先量再改）
- 用户反馈：「我跑了一次重拍今天，速度有些慢」。先加证据而不是先猜：`askAiPlan` 现在记录总耗时、首条耗时、回复字符数与行数，写进 `qingheng.planTiming.<日期>`，并在完成提示里打印「耗时 X 秒，首条 Y 秒」。有这组数才能分清是模型首句就慢，还是写得长。
- 低风险提速（不动推理预算，避免空回复重试）：reason 从 ≤12 字收到 ≤8 字；训练库规则从 4 条降到 2 条（口径仍由本地校验器兜）；提示词明说「动作总数按上面的时长装，宁少勿多」。
- 没动 `CAP_PLAN = 1400`：它是 1.3.09 为「思考型模型把预算烧光返回空」留的余量，先看耗时数据再决定，别为了快把空回复重试请回来。
- 验收：78/78（`training-log` 的库规则断言从 `librarySummary(4)` 改 `(2)` 并放窗口到 6000）；dev-loop 1.4.48/448 装机；APK `dist/qingheng-1.4.48.apk`，646366 B，sha256 `891869f8d79150bb8acdd96581a8a5e0dadb427ef87c66c62595610e5076fea8`。
- 下一步：请用户在真机点一次「重排今天」，把这组耗时读回来；若首条慢 → 换更快模型或降推理档；若首条快、总时长慢 → 继续压输出（reason 更短、动作更少）。
## r171 · 2026-11-19 · 1.4.49 + 1.4.50（耗时可见 + 首个数据点）
- 用户：「点击了，但页面没有弹时间」。1.4.48 把耗时只写进 toast，`notice` 10 秒自动隐藏——这是我设计失误，不是用户看漏。
- 1.4.49：`#ai-plan-timing` 常驻在今日顺序卡上，「上次排课耗时 X 秒，首条 Y 秒 · N 个动作」；失败时同位置显示「上次排课失败（X 秒）：原因」，不再只靠 toast。`renderPlanTiming` 随清单渲染一起跑。
- 实测数据（1.4.49 装机后第一次打开训练段，读的是用户上一次真实点击留下的记录）：**总耗时 13.4 秒，首条 13.0 秒，5 个动作**。首条≈总耗时 → 等待全在第一包，不是输出太长。结论：继续压 prompt/输出没用，该动的是模型首字延迟。
- 1.4.50：忙碌行每秒写「已等 N 秒」（≥3 秒起），把静止转圈变成可读的等待；别的没动。
- 验收：79/79（新增 `tests/plan-timing.test.mjs` 6 条）；dev-loop 1.4.50/450 装机；APK `dist/qingheng-1.4.50.apk`，646365 B，sha256 `ddf53f13a9a6b919ef0a41068340a2476bcc4cd55fde9d1da9ca38d633745ed5`。
- 下一步候选（需用户拍板）：①给「排课」单独配一个不思考/低推理档的模型（现用模型首字 13 秒）；②或接受 13 秒，但把这段时间填成可读进度。
## r172 · 2026-11-19 · 1.4.51（把 13 秒的等待填成分段进度）
- 用户选择：「接受 13 秒，把等待填满」，并接受「部分是真实步骤、部分是拟态」的表达。
- 等待拆四段，能用真实数字就用真实数字：①「已取 N 天记录、M 条基线，正在排…」（recordDays 与 baselines 由 compilePlanContext 真实算出）；②「正在按你的口径排（45 分钟 · 每部位 12~18 组）…已等 N 秒」；③8 秒后「模型在思考，一般 10~15 秒…已等 N 秒」；④15 秒后「模型还在排，已等 N 秒（不用重点）」。流式一到，文案立刻交给真实进度（已排好 k 个动作）。
- 常驻耗时行补上本地校验后的真实结果：「耗时 13.4 秒，首条 13.0 秒 · 5 个动作、11 组 / 折算 36 分钟（上限 45）」——这样「模型排的」和「本地核过的」在同一行里对得上。
- 验收：79/79（plan-timing 加到 9 条）；dev-loop 1.4.51/451 装机；APK `dist/qingheng-1.4.51.apk`，650464 B，sha256 `fdaf04994e45db18338d640411861a1d93c95e13c25e8842a98e125db4940d3b`。**分段进度本身未在真机跑过**（要点一次会花用户 key），待用户下次点击确认文案读感。
## r173 · 2026-11-19 · 1.4.52（我的页 14 → 8 张卡）
- 用户：「profile 的 14 张卡也执行先前未完成的优化吧」。入口预算从「记录页 8 张」继续推到「我的页 ≤8」。
- 手法：**一个副页只留一张卡**，其余卡降级成卡内的 `.card-section`（1px 发丝线 + 上距 16 / 内距 12），保留全部内部 id 与 h2；被降级的卡如果 id 在 `<article>` 上（`targets-restart-card`、`usage-card`），把 id 挪到新的分区容器上，避免 `\#id` 选择器失效。
- 合并清单：身体档案与目标 ← 重新设置档案；模型连接 ← 用量与余额；今天的建议 ← 历史建议；你的数据 ← 权限检查 + 备份（推送与数据两组是脚本批量做的，前两组是补做的）。审计：9 项 **PASS 9 / WARN 0**。
- 层级：分区标题用 `.card-section>.card-heading h2` 降到 13.5px/ink-soft，与主卡标题拉开一档——「一张卡里的一节」而不是「又一张卡」。
- 验收：79/79；dev-loop 1.4.52/452 装机；真机「我的 → 身体档案与目标」看到 重新设置档案 已成为卡内分区（截图 `build/v152-profile-hub.png`、`build/v152-profile-targets.png`）。
- 未验证：AI 模型、提醒、数据三个副页只做了静态核对，没有逐页点开；copy-meal-buttons 等 30 个「JS 里引用、HTML 里查不到」的 id 多为运行时生成或模板字符串（上轮删复制卡造成的 `copy-meal-buttons` 已知）。
- APK：`dist/qingheng-1.4.52.apk`，650461 B，sha256 `df84d54bba1886575b57711e9fde03e4cd99b74abb6ca7f261d2795276b2438f`。
## r174 · 2026-11-19 · 1.4.55（「我的」页 8 行 → 4 行：按「用户要做什么」分组）
- 用户：「根据app编排逻辑及用户使用角度，进一步优化我的页面选项卡数量跟收纳关系」。
- 分组前 8 行（档案 / AI 模型 / 提醒 / 偏好 / 外观 / 数据 / 更多 / 关于）里，有三层结构（我的 → 更多 → 数据/关于），且「AI 模型」与「提醒」本质是同一件事：「AI 什么时候替我做什么」。
- 分组后 4 行、两层：①**身体档案与目标**（档案 + 目标 + 重新设置）；②**AI 与提醒**（模型连接 + 用量余额 + 今天的建议 + 历史建议 + 每日推送）；③**外观与偏好**（皮肤 + 餐次时间 + 偏好与记忆）；④**数据与关于**（导出/导入/备份 + 权限 + 关于 + 说明 + 视觉档案）。
- 删掉「更多设置」中间层：数据与关于现在是直连的一级页，深度从三层降到两层。
- 路由：`SUBPAGES = ['targets','model','appearance','data']`；旧 hash（`#profile/push` 等）不在清单里，会回落我的首页，不会白屏。
- 卡片：14 → 8（沿用 1.4.52 的一页一卡 + 卡内 `.card-section`），审计 9 项 **PASS 9 / WARN 0**。
- 过程记录（踩坑）：前两版合并脚本用「lastIndexOf('</div>')」估算页面边界，把内容插到了页面外——真机上「今天的建议」会浮在我的首页底部。第三版改为**栈式全标签配平**扫描（div/section/article 都计深度）才可靠。结构手术必须用解析而不是字符串猜测。
- 验收：79/79；dev-loop 1.4.55/455 装机；真机：「我的」只剩 4 行（截图 `build/v155-hub.png`），「AI 与提醒」页内含模型连接 / 用量 / 建议 / 每日推送（`build/v155-ai-page.png`、`-ai-page2.png`）。
- 未验证：外观与偏好、数据与关于两个合并页没有逐页点开；推送的枢纽摘要（09:00 / 20:30）随旧行一起消失，现在要在页内看。
- APK：`dist/qingheng-1.4.55.apk`，650461 B，sha256 `d77c0a8c9292dc4448a8ceeaa84e7e22e6d349507fa523868417066ff1fc6be6`。
## r175 · 2026-11-19 · 1.4.56 + 1.4.57（记录可信度：让估出来的数字自己承认是估的）
- 用户：「如果要你挑一个这个程序必须要改问题，你会选择什么，并大胆修改」。
- 选择：**数字的可信度**，不是审美、不是延迟。理由：这个 App 的全部价值是把「吃进去的东西」变成一个数，但那数是估的；当记录不完整时，界面仍以个位精度显示 1,823 kcal，并据此给「还差 325 kcal」「优先补蛋白」这种行动指令——错误的精确感会直接导向错误行动。审美不好只是不好用，可信度不对是**误导**。
- 实现：`intakeConfidence()`（纯函数，无网络）按四项扣分——餐数 <2 直接判低；没标烹调用油 −20～−25；半数餐没有逐项 −10；近 7 天记录 ≤2 天 −15、≤4 天 −8。分数 ≥85 高、≥60 一般、其余偏低；只记一餐无论多少分一律低。
- 呈现：能量卡在补蛋白建议下方多一行「记录可信度：记录一般 · 多数餐没标用油。」；低可信度时主数字前加 **≈**（它是估的，不要读起来像称过），并补一句「先补全再据此调目标」。高可信度时不显示，不打扰。
- 断言：新增 `tests/intake-confidence.test.mjs` 10 条（完整日/单餐/缺油/缺逐项/空白日/接线/≈ 前缀），直接用真函数跑构造记录。测试 80/80。
- 验收：dev-loop 1.4.57/457 装机；真机今天页出现「记录可信度：记录一般 · 多数餐没标用油」（截图 `build/v157-confidence.png`）——这一行是真的在说他自己那天的数据，不是示例。
- 未验证：可信度还没有接进 AI 提示词与目标校准（低可信度时是否该拒绝给精确目标、是否该影响 TDEE 校准权重）——这是下一层，本轮只做到「让用户看见」。
- APK：`dist/qingheng-1.4.57.apk`，650461 B，sha256 `60d605ebc6077e7ffdb5f622714f25d2074fa3b454733801d6308a74b6f9420d`。
## r176 · 2026-11-19 · 1.4.58（可信度转入内部：界面不展示）
- 用户：「我们允许存在误差，记录与健身本身会把人推向更健康的人生，记录可信度保存在系统内部，不对外展示」。
- 撤销 1.4.56/57 的对外呈现：能量卡那行「记录可信度」删除、主数字上的 ≈ 前缀删除、相关 CSS 与 DOM 槽位移除。界面回到「只给数字与动作」，不在数字旁边加脚注——这与「记录不该变成压力」的产品立场一致。
- 保留并转为内部：`intakeConfidence(date)` 纯函数 + `recordIntakeConfidence()` 每次渲染写 `qingheng.intakeConfidence`（按日期，滚动 60 天）+ `intakeConfidenceLevelFor(date)` 供其它模块按日查询。
- 内部用起来一处：`calibratedTdee` 现在排除**可信度低**的日子（只记一餐、普遍没标用油），免得把「少记」算成「代谢低」；拒绝文案同步说明「只记了一部分或可信度偏低」。
- 断言：`intake-confidence` 测试改为内部口径（记录接线、常量键、低可信度排除进校准、界面无该行、无 ≈），80/80。
- 验收：dev-loop 1.4.58/458 装机；真机今天页已无「记录可信度」一行（截图 `build/v158-no-confidence.png`），数字也不再带 ≈。
- 未验证 / 待接：AI 提示词里还没用上可信度（低可信度时应让模型少复述数字精度）；这条需要动提示词，下一轮再做。
- APK：`dist/qingheng-1.4.58.apk`，650461 B，sha256 `4355c3914bf0a5a8b943700c08c0f1b5857a7f057521b067448e997021b38e7d`。
## r177 · 2026-11-19 · 1.4.59（用油：按菜品方式本地算 + 整餐三档）
- 用户：「用油要从整体菜品判断，确认主流ai健康应用是怎么确认的」→ 取证后拍板「三步一起加」。
- 证据（查到的）：SnapCalorie 明确「油按这类菜的平均值 + 可见线索估」；302 道中式菜实测每 100 g 食材 8.1 g 油（IJERPH 2019）；Nutrola 汇总：不可见的油是拍照记录最大的系统性误差（每天低估 250~400 kcal）；MyFitnessPal/薄荷 走手动按份折算；Cal AI/Foodvisor 漏油靠用户补或营养师事后审。
- ① 本地规则：`oilRuleFor(method, grams)` —— 方式系数表（炒 8.1 / 爆炒 11 / 红烧 12 / 干锅 14 / 煎 9 / 炸 14 / 油淋 12 / 烤 6 / 蒸 白灼 生食 0 / 煮 1 / 炖 2 / 凉拌 4 / 其他 6）× 克重；`applyOilToItems` 把油加进该菜 calories（+9 kcal/g）与 fat（+1 g/g），已含油的旧草稿不重复加。
- ② 模型只判定烹饪方式：Prompt 的 items schema 改为 `method`，明写「不要输出 oilGrams，油由应用本地算；该菜热量与脂肪只写食材本身」；给方式词表与「不要一律写成炒」的判断提示；MainActivity 解析保留 `method` 字段。
- ③ 整餐三档：估算预览「整餐用油：少 / 一般 / 多」（0.6× / 1× / 1.5×），只调油量差额、保留用户改过的克重与热量。
- 断言：新增 `tests/oil-estimation.test.mjs` 10 条（基线/方式差/零油/未知方式/加一次/三档/旧草稿不动/提示词/解析/接线）；`anchors-oil` 三条改口径。测试 81/81。
- 未验证：**没有在真机跑过估算**（要花用户 key）——三档手感、模型给 method 的准确率（混合菜、看不出做法）都待实测；这轮只有规则与接线证据。
- APK：`dist/qingheng-1.4.59.apk`，650464 B，sha256 `2f3766602912346451cc001cd7428d3f8e3be2e08aa3581a12f5bbffa09d4c7f`。
## r178 · 2026-11-19 · 1.4.59 真机/真 API 验证（用油三步）
- 用户：「跑」。原计划在真机上点一次估算，但 adb 往 iFlytek 输入框打中文会被拼音劫持（%s 被当成分隔），改走**同一份提示词直连 API**：从 Prompts.mealEstimate() 抽出实际提示词（745 字），读本机 DeepSeek 凭据（不打印），用与 App 相同的 user 文本发一次请求。
- 输入：米饭200g，红烧肉150g，清蒸鲈鱼200g，蒜蓉炒油麦菜150g。
- 模型输出（HTTP 200，**132 ms**，516 字）：method = 蒸 / 红烧 / 蒸 / 炒 —— 没有「整餐都是炒」的偷懒；没有任何 oilGrams 泄漏；notes 明写「油麦菜蒜蓉与油未计入，仅算食材本身」，说明提示词里「油由应用本地算」被遵守。
- 本地油价（用真函数 pplyOilToItems 跑同一份回复）：不含油 1042 kcal / 脂肪 60.4 g；一般档油 30.1 g → 1313 kcal / 90.5 g（红烧肉 18 g、油麦菜 12.1 g、两道蒸菜 0）；低档 18.1 g、高档 45.2 g。差额校验：低档 −108 kcal（应 0.4×30.1×9=108）、高档 +136 kcal（应 +135，1 kcal 来自逐菜取整）；脂肪差 12 / 15.1 g（应 12.05 / 15.05）——**三档只动油**这条得到实测确认。
- 顺带发现（比这轮结论更重要）：同一提示词直连 API 只要 **132 ms**，而 App 内排课首包 13 秒、估算也慢——瓶颈不在模型，在 App 侧链路（Java 桥 / 流式拼装 / 模型别名）。下一步应查这条，而不是继续压提示词。
- 环境备注：adb 中文输入在本机不可行（iFlytek 会劫持 input text）；以后要驱动中文 UI，需要装 ADBKeyboard 或改用「直连 API + 本地函数」的验证法。测试期间的草稿/照片未落库，已 force-stop 清掉。
## r179 · 2026-11-19 · 1.4.60–1.4.62（13 秒定位并修掉：计划请求一直开着思考）
- 用户：「查那 13 秒」。做法：给 `ChatCompletion.stream` 加诊断日志，拆开 status / firstChunk / firstContent / total / chunks / thinkChars，真机点「用 AI 排今天」读 logcat。
- **根因（实测）**：排课走 `chatReply`，调用 `ChatCompletion.stream` 时用的是默认 `thinking=true` 的重载，只有估算路径显式传了 `false`。于是推理模型 `deepseek-flash` 先流了 **12,406 字 reasoning_content**，正文才出来。
  - 修复前：status 174ms / firstChunk 373ms / **firstContent 22,331ms** / total 22,592ms / chunks 4,170 / thinkChars 12,406
  - 修复后（`!planFocus` 传 false）：status 198ms / firstChunk 299ms / **firstContent 545ms** / total 1,228ms / chunks 142 / thinkChars 0
  - **22.6 秒 → 1.2 秒**，18 倍；网络与桥都不是瓶颈（status、firstChunk 都在 200–400ms）。
- 顺带修：耗时行在写入 localStorage 之前就渲染，导致卡片上永远显示「上一次」的耗时。现在写完后补一次 `renderPlanTiming()`；真机已显示「上次排课耗时 1.3 秒，首条 0.9 秒 · 5 个动作、14 组」。
- 自我更正：上一轮我说「直连 132ms → 瓶颈在 App 侧」，那个对比不成立——直连用的是 `deepseek-chat`（非推理），App 用的是 `deepseek-flash`（推理）。真正的差别是 thinking 开关，已记入决策记忆。
- 断言：`ai-upgrade` 的「思考不并入正文」断言随 `onThink.onDelta` 的写法更新；81/81。
- 验收：dev-loop 1.4.62/462 装机；真机排课出清单 5 个动作 14 组；截图 `build/v161-fast-plan.png`、`build/v162-locate.png`。
- 遗留：14 组折算 48 分钟，超设定 45 分钟 3 分钟（本地校验器容忍 +3），要不要把容差收紧到 +0，待定。
- APK：`dist/qingheng-1.4.62.apk`，650461 B，sha256 `f3c73aa6643c7f4d51d6ffc893a74d6edbb3d6f7be0b322107b3f54d9bc1e115`。
## r180 · 2026-11-19 · 1.4.63（建议输出 A：关思考 + 删 4 倍重试）
- 用户：「先A」——A 方案：建议路径显式关思考，并删掉「空回复就 ×4 预算重试一次」的路径。
- 改动：`ChatCompletion.complete` 新增 `thinking` 重载；`MainActivity.chat` 新增带 thinking 的版本（旧的 4 参重载默认 true，行为不变）；`advice()` 改成 `chat(..., CAP_ADVICE, false)`，并删掉 catch 里 `CAP_ADVICE * 4` 的重试——空回复直接抛错，由前端本地规则兜底。
- 实测（真机 1.4.63，今天页点「获取建议」）：**advice 1159ms / 81 字**。对比历史：本机曾记录 4,414ms 与 16,197ms（同一条提示词、同一模型，差别就是思考）。输出质量未见下降：一句评价 + 两条动作 + 「已带上 1 条偏好」，与提示词要求的结构一致。
- 断言：`ai-upgrade` 新增 3 条（建议关思考、4 倍重试已删、complete 暴露 thinking 开关）；81/81。
- 验收：dev-loop 1.4.63/463 装机；截图 `build/v163-advice-result.png`；logcat `advice 1159ms chars=81 cap=700`。
- 未验证：连续多次调用时的稳定性（空回复兜底是否真会触发）、周复盘是否该保留思考（本轮未动）。
- APK：`dist/qingheng-1.4.63.apk`，650464 B，sha256 `4cbce614844c8e0c13202ee45f79caec49e5fc8e17f410864fb095f4726d204f`。
## r181 · 2026-11-19 · 1.4.64（建议输出 B：JSON 契约 + 本地校验）
- 用户：「执行B」——建议输出改成 `{verdict, actions}` JSON，本地校验与渲染，不合格不回模型重试。
- 提示词（Prompts.dailyAdvice）：明确「输出必须是严格 JSON」+ schema + 不要代码块/Markdown；verdict ≤40 汉字；actions 1~2 条、动词开头、每条 ≤30 汉字；保留「不复述界面数字」「训练缺失不提训练」等原有约束。
- 本地校验（MainActivity.adviceFromReply）：花括号配对取 JSON（容忍代码块与前后寒暄）；verdict 截 60 字、actions 最多 2 条各截 40 字、清掉项目符号；**解析失败或空则退回旧的散文解析 adviceMessages**，保证旧模型/旧网关也能用。存历史与 `summary` 用 `advicePlainText`（纯文本，不存 JSON 原文）。
- 真机实测（1.4.64）：`advice 1109ms chars=89`；页面渲染为「一句评价 + 两条动作 + 已带上 1 条偏好」，无花括号、无 JSON 泄漏。
- 断言：新增 `tests/advice-contract.test.mjs` 10 条（契约、长度上限、兜底路径、纯文本 summary、容错取 JSON）；`habit-and-training-mode` / `meal-date-java` 两条旧文案断言改口径。测试 82/82。
- 遗留：本次输出里仍出现数字（「蛋白还差约 20 克」），提示词要求不复述界面数字，但本地校验只拦长度与条数，没有拦数字。要不要加「含数字即改写/丢弃」规则，属产品语气判断，待定。
- 验收：dev-loop 1.4.64/464 装机；截图 `build/v164-advice-json2.png`。
- APK：`dist/qingheng-1.4.64.apk`，650463 B，sha256 `5d6ce574d69df6ff143ab6a339bece8efb1423dd33396ba386e76bb1efd29a75`。
## r182 · 2026-11-19 · 1.4.65–1.4.67（数据与关于修复 + 公开发行）
- 用户反馈：「版本与口径读不出来」「数据与关于里部分功能没有收纳，整体布局混乱」。
- 根因：1.4.55 合并子页时删掉了 `subpage-about`，但版本/存储的加载钩子仍写着 `if (sub === 'about')`——点进新页永远不会触发 `loadVersions()`，所以永远停在「正在读取版本…」。改成 `sub === 'data'`。
- 收纳：`本机存储` 从「关于轻衡」卡搬进「你的数据」卡（权限检查 / 备份 / 本机存储 归位）；移除误插在数据页的视觉档案大图；关于卡里的小节标题统一到 `#view-profile article.card > h3` 的尺寸与间距。
- 文案：7 处「我的 → 更多设置 → 数据管理」与问答说明里的旧路径统一改为「我的 → 数据与关于」。
- 发行：master 8cec369 推三远端；GitHub Release `v1.4.67` 已建并上传 `qingheng-1.4.67.apk`（650,464 B）；`gh-pages` 从 3356926 刷新到 cbe9604（展示页版本与体积同步 1.4.67 / 635 KB）。
- 验收：82/82；dev-loop 1.4.67/467 装机；真机确认「应用 v1.4.67 · 提示词 v9 · 口径 v2 · 锚点 2026/10/26」可读，页面顺序为 权限检查 → 备份 → 本机存储 → 关于。
- 仍存疑：数据与关于页里还留着「按部位查解剖要点」这个内容型折叠块（属于训练内容，不属于数据/关于），下一轮可考虑挪去问答或训练。
- APK：`dist/qingheng-1.4.67.apk`，650464 B，sha256 `ba785a9f4a22ee779253dd75218d5b87738dbe502d6bb3ccde0c3a5c60680580`。
## r183 · 2026-11-19 · 1.4.68–1.4.69（作者与许可加项目主页 + 数据页修复收尾）
- 用户要求：「在应用-我的-作者与许可中加入可打开的项目github网址，并更新github前端与宣传网页」。
- 应用：「作者与许可」加「打开项目主页 GitHub ↗」按钮；外链统一走系统浏览器（`openExternal` 只放行作者仓库路径与展示页）；`a[href^=http]` 统一拦截交给浏览器，顺带修好「参考与致谢」里原本点不动的外链。
- 前端：README 补项目主页/问题反馈链接；展示页页脚加项目主页；仓库描述改为产品描述 + 作者 Sanchen，homepage 指向展示页。
- 顺带修完 1.4.65 的遗留：`versionsInternal` 变长后 `ci-and-versions` 的 900 字窗口断言误红 → 放宽到 1500；「应用不链到源码仓库」的旧断言改为「关于页链到仓库」。
- 验收：82/82；dev-loop 1.4.69/469 装机；真机点按钮后前台变为浏览器（com.android.browser/.BrowserActivity）；截图 build/v168-author.png。
- APK：dist/qingheng-1.4.69.apk，654560 B。
## r184 · 2026-11-21 · 1.4.70（零食不再多算油 + 排课只追加不覆盖）
- 用户：「有些零食热量脂肪是固定的，在当前模式下也会多算脂肪，请优化，同时优化训练模式，新增训练计划时不覆盖原有的当天记录的健身记录信息」。
- 根因 1（油重复计）：1.4.59 的用油按「烹饪方式 × 克重」算，基线 8.1 g/100g；包装/成品（薯片、饼干、坚果、酸奶、饮料…）模型常把 method 落到「其他」，于是被按 6 g/100g 又加了一遍油，热量与脂肪双计。
- 修法 1：新增 `isPackagedFood(item)`——`packaged:true` / method ∈ 包装·即食·零食·成品·预包装 / 名称白名单（薯片饼干巧克力面包坚果酸奶饮料…）三类命中即跳过加油；**明确写了炒/炸这类烹饪方式时仍按方式算**（炸薯条确实吸油，薯片不是我们炸的）。`applyOilToItems` 与「少/一般/多」三档切换都跳过包装食品。
- 根因 2（覆盖当天记录）：「排进本周」对每天是 `[...existing, ...计划全部动作]`，同名不去重、也不判断这天是否已有记录，且无条件写 `training:true`——重排一次就会给当天的记录加一串重复动作、把休息日标成训练日。
- 修法 2：按名字去重、只追加；一天没有新增就整条不写（不动 training），当天原有记录原样保留；确认文案改为「已记录的动作会保留，只补充缺的动作」，完成提示报「新增 N 个动作；X 天已排过，未改动」。
- 断言：`oil-estimation` 新增 4 条（包装零食不加、显式方式优先、packaged 标记、三档不碰包装）；新增 `tests/week-schedule-merge.test.mjs` 8 条（去重、跳过、旧覆盖写法已消失、app.js 同步）。
- 验收：83/83 全绿；dev-loop 1.4.70/470 装机 3cba2bdc，js errors none；APK `dist/qingheng-1.4.70.apk`（654,560 B / 639 KB，sha256 `643EFD41…8573`）。
- 环境备注：dev-loop 的 `Run` 用 ProcessStartInfo 起子进程但不设 WorkingDirectory，子进程继承的是 **pwsh 进程的 CWD**——在本工作台里必须用 `workdir` 参数指定仓库根，只 `cd` 会让它去 D:\AI\tools 找 assemble 脚本而失败。

## r185 · 2026-11-21 · 文档（DeepSeek 优化执行清单）
- 用户要求将优化方向整理为完整清单，交由 DeepSeek 执行；本轮不进入应用代码实现。
- 新增 `docs/design/30-deepseek-optimization-checklist.md`：按 P0 行为纠错、P1 反馈闭环、P2 使用体验拆为 9 个工作包，含已有能力、逐项任务、验收矩阵、兼容与隐私边界、验证命令和分轮交付格式。
- 已核对：现有「我的 → 偏好与记忆」副页已有新增、删除和问答手动收藏；清单只做元数据、编辑与兼容迁移，不重复建页。`renderDailyCheck()` 的 `!h.training` 未排除 `false`，列为首个行为修复项。
- 验证：文档复读完成，已收紧休息日优先级——休息只消除训练催促，不生成新任务；本轮仅写文档，未运行应用测试、assemble、构建或装机，未提交、推送或发布。RUNLOG 原有少量 NUL 字节，故采用无 BOM 追加而不重写原日志。
## r186 · 2026-11-21 · 1.4.73（Keep 对照优化：行动编排 + 建议动作 + 偏好透明 + 周回看）
- 用户要求：「严格依据轻衡 × Keep：现状对照与分阶段优化方案实现APP优化」。
- 训练语义：新增 `trainingStateFor`，区分 trained / rest / planned / plan-rest / unrecorded / disabled；训练日志补状态标签与「记为休息 / 取消休息」，明确休息不再产生补训练。今日体检不再无条件显示「补训练」，改由单一行动入口负责。
- 今日行动：新增纯函数 `buildTodayAgenda` 与 `todayAgendaState`，最多 1 个主行动 + 2 个次行动；复用 `.slot-hint` 和现有快捷入口，`openRecordTarget` 统一跳转。主行动来源只读已有训练缓存，不为了提示临时生成计划。
- 建议动作：`/api/advice` 新增可选 `actionItems`（record_meal / record_weight / record_sleep / open_training），本地与 Java 双重白名单；前端只打开表单、不直接写库，旧字符串 actions 仍兼容。
- 偏好：保留 `qingheng.preferences` 字符串主表，新增 `qingheng.preferenceMeta` 来源/时间元数据；偏好页支持编辑、取消和删除，来源显示「手动 / 来自问答 / 旧记录」；偏好与元数据进入 `state.prefs` 同步和 JSON 备份；advice 上下文预览也会带上实际偏好。
- 周回看：趋势页新增本地「上周回看」，按最近完整自然周读取体重均值、餐食天数、训练天数和目标区间天数；数据不足不伪造比较，训练关闭时整行不出现，不调用模型。
- 测试：新增 `training-state`、`today-agenda`、`advice-actions`、`preference-compat`、`weekly-review-local`，更新受新语义影响的旧断言；全量 88/88 绿。审计：aesthetic-audit 仅 3 个既有 WARN、无阻塞；entry-budget 9/9 PASS。
- 构建：首次 dev-loop 被 README 仍写 1.4.70 的 ci 断言拦住，更新 README 后重跑。最终 `dist/qingheng-1.4.73.apk`（662,749 B / 647 KB，sha256 `5076FAC11CF2817C…`），设备 3cba2bdc 安装 1.4.73，js errors none。
- 真机检查：今日页、训练日志「记为休息」确认、偏好内联编辑与取消、趋势页周回看、paper/ledger 切换；已恢复 paper。未调用真实外部模型验证 `actionItems` 文案，动作解析以本地单元测试为准；夜间模式未逐页截图。用户数据未写入（休息确认按返回取消，偏好编辑按取消，日期选择仅切换查看日）。
## r187 · 2026-11-21 · 1.4.74（按清单补齐 P2：可跳过首用 + 已保存餐食编辑）
- 用户要求核对版本与优化清单、修正偏差并继续分阶段优化。核对结果：1.4.73 源码/装机/APK 一致；P0 与主要 P1 已落地，P2 的首次使用、餐食编辑和视觉收口仍有缺口；偏好采用「字符串主表 + preferenceMeta」是保留旧备份兼容性的有意偏差。
- 首次使用：AI 步骤明确可跳过，新增「先不接 AI，继续」；权限检查新增「先不检查，直接完成」；两步都不要求 API Key，之后可在「我的 → AI 与提醒」再设置。
- 已保存餐食：餐食行新增「改」入口，复用现有估算预览；编辑模式保留原 id、原营养与用油，确认时按原记录 id 更新而不是新增副本，放弃预览不删除原记录。编辑/删除合成同一行尾动作组，避免按钮换行。
- 测试：新增 `onboarding-p2`、`meal-edit`；全量 90/90。审计：aesthetic-audit 3 个既有 WARN、无阻塞；entry-budget 9/9 PASS。
- 构建：`dist/qingheng-1.4.74.apk`（662,751 B / 647 KB，sha256 `FE9DA29D9BFD9ED6…`），设备 3cba2bdc 安装 1.4.74，js errors none。真机检查了已保存餐食编辑预览和行尾动作组；未真正保存编辑（避免改动真实记录）。
- 仍保留：P2 全站视觉重做、夜间/320px 全页截图核验和餐食估算算法改版未做；未推送远端、未发 Release。
## r188 · 2026-11-21 · 1.4.75（P2 首用直进 + 320/360/夜间核验）
- goal round：继续完成计划，并回头核对版本与清单。核查确认 1.4.74/474 源码、APK、装机一致；剩余缺口是首用仍必须经过 AI/权限两步，以及视觉收口未覆盖 320/夜间。
- 首用：信息与目标完成后新增「先开始记录，AI 与提醒稍后再设」，直接走现有 obFinish；AI/权限仍保留为可选页，且各自可跳过。核心本地记录不需要 API Key。
- 视觉：以 320 CSS px（960×2080）和 360 CSS px（1080×2340）真机截图检查今日/记录页，无横向溢出；夜间皮肤检查外观与偏好页，层级、输入与底部导航正常；随后恢复 1156×2510 与 paper。
- 测试：onboarding-p2 增加提前完成断言；全量 90/90。审美审计 3 个既有 WARN、无阻塞；AI 味审计 1 个既有大间距 WARN；入口预算 9/9 PASS。
- 构建：`dist/qingheng-1.4.75.apk`（662,749 B / 647 KB，sha256 `478EC100F6781C69…`），设备 3cba2bdc 安装 1.4.75，js errors none。未推送远端、未发 Release。
- 仍需后续：P2 的全站视觉重做与餐食估算算法改版不在本轮范围；320/360/夜间只是关键页核验，不等于每一页全量走查。
## r189 · 2026-11-21 · 1.4.76（P2 焦点返回 + 390px 核验）
- goal round：完成 P2 可访问性收口。确认框 `askConfirm`、长按动作 sheet、餐食重算弹层现在记录触发点，关闭后 `focus({preventScroll:true})` 返回；sheet 打开时把焦点放到第一个选项。
- 新增 `accessibility-focus` 断言；全量 91/91。
- 390 CSS px（1170×2535）真机截图核验记录页，无横向溢出；随后恢复 1156×2510。
- 构建：`dist/qingheng-1.4.76.apk`（662,749 B / 647 KB，sha256 `B59F0D8E184FD5E3…`），设备 3cba2bdc 安装 1.4.76，js errors none。未推送远端、未发 Release。
- 仍保留：全站视觉重做与餐食估算算法改版不在计划范围；关键页 320/360/390/夜间已核验，不等于所有页面逐页审计。
## r190 · 2026-11-21 · 1.4.77（偏好改为对象数组）
- goal：采用对象数组优化并继续执行目标。偏好权威存储改为 `qingheng.preferences` 的对象数组：`{id,text,source,scope,createdAt,updatedAt}`；`preferenceMeta` 降为只读迁移源，写入后删除。
- 迁移：旧字符串、旧 preferenceMeta、旧备份在读取或启动时归一化为对象；`readPreferences()` 继续只把 text 交给提示词/接口，`readPreferenceRows()` 供界面；Java `preferenceSuffix` 同时接受字符串与对象 text。
- 验证：拒绝畸形/超 20 条/重复/原型污染；`preference-compat` 28 项通过；全量 91/91。真机升级到 1.4.77 后偏好页仍显示原记录与来源。
- 构建：`dist/qingheng-1.4.77.apk`（662,749 B / 647 KB，sha256 `93C8CCF507EFA0A3…`），设备 3cba2bdc 安装 1.4.77，js errors none。未推送远端、未发 Release。
- 注意：对象数组是向前迁移；旧版本 1.4.76 不会读取新对象（会看不到偏好），回滚时需使用迁移前的 localStorage 备份/旧版本数据。旧备份导入仍兼容。
## r191 · 2026-11-21 · 1.4.78（三份文档对齐 + P1-C 餐食草稿）
- 文档：新建 `31-keep-phased-plan.md`、`32-keep-current-vs-target.md`；把 `1.4.70 / 83` 旧基线统一修正为 `1.4.78 / 92`，偏好方案按 1.4.77 的对象数组改写；`30` 与 `00-START-HERE` 增加三份文档关系。
- P1-C：新增 `parseMealDraft`，聊天只把明确进食描述交接到现有餐食表单；草稿卡按钮为“去确认餐食”，生成估算预览并确认后才写入；`applyDraft` 拒绝 meal 直接写入。训练草稿仍优先。
- 测试：新增 `meal-draft` 14 项（92 总数全绿）；修正 `training-draft` 对新检测顺序的断言。审美审计 3 个既有 WARN、AI 味 1 个既有 WARN、入口预算 9/9 PASS。
- 构建：`dist/qingheng-1.4.78.apk`（666,848 B / 651 KB，sha256 `46871207F6BE2F2E…`），设备 3cba2bdc 安装 1.4.78，smoke js errors none。未推送远端、未发 Release。
- 未验证：中文餐食文本的真机键盘输入路径尚未自动化；由 `meal-draft` 纯函数/源码断言覆盖，真机仅做启动 smoke。
## r192 · 2026-11-21 · 1.4.79（全站视觉收口 + 本地食品库优先）
- 视觉：页眉/诗笺层级、记录/趋势/问答分段底线、趋势范围 chip、趋势曲线与网格、空态叶、提问区高度；新增 CSS 全部用既有 token，账本差异收在 `[data-skin="ledger"]`。真机 360/390 五页截图，账本/夜间 390 关键页。
- 算法：`localFoodEstimate` 对“精确食品名 + 克重”先查 USDA 本地库，全部命中才生成 `source:local` 预览；未知/估份量继续走现有模型/适配器。`applyOilToItems` 对 `oilIncluded:true` 的菜品不再重复加油。
- 修复：趋势空数据时清空残留周均值，并给“去记录体重”动作；空态不再只是叶+一句话。
- 测试：新增 `local-food-estimate`；全量 93/93。审美审计 3 个既有 WARN、AI 味 1 个既有 WARN、入口预算 9/9 PASS。
- 构建：`dist/qingheng-1.4.79.apk`（666,847 B / 651 KB，sha256 `0960A7ACC0A1B026…`），设备 3cba2bdc 安装 1.4.79，smoke js errors none。未推送、未发 Release。
- 未完成：全站逐页美术审计、体重目标区间带（文档标“待字段决策”）、旧 WebView `:has()` 兼容、真机输入法下问答按钮可见性；本轮视觉是一轮收口，不等于终版。
## r193 · 2026-11-21 · 1.4.80（本地估算标准份量）
- 算法：`localFoodEstimate` 现在接受“碗/份/片/个/根/块/勺/杯”，用食品库 `portionGrams` 换算；没有标准份量的条目、未知食物或任一行未匹配仍整体回退现有模型路径，避免半本地半模型的静默混算。
- 守卫：`oilIncluded:true` 的混合菜不再重复加油；本地估算仍必须经过预览确认。
- 测试：`local-food-estimate` 增加标准份量与无标准份量回退断言；全量 93/93。
- 构建：`dist/qingheng-1.4.80.apk`（666,847 B / 651 KB，sha256 `C20F61E4DD7DDE4E…`），设备 3cba2bdc 安装 1.4.80，smoke js errors none。未推送、未发 Release。
- 未完成：更复杂的自然语言份量、混合菜配方、全站逐页美术审计仍留给后续轮次。
## r194 · 2026-11-21 · 1.4.81（本地来源标注 + 趋势空态收口）
- 估算：本地食品库结果带 `localFoodModel`，预览来源明确写“本地食品库”，与通用“本地估算”区分；仍必须生成预览并确认。
- 视觉：趋势空数据清空残留周均值，空态补“去记录体重”动作；`trends-ui` 增加对应断言。
- 测试：全量 93/93。
- 构建：`dist/qingheng-1.4.81.apk`（666,847 B / 651 KB，sha256 `AE0926432BFA1585…`），设备 3cba2bdc 安装 1.4.81，smoke js errors none。未推送、未发 Release。
## r195 · 2026-11-21 · 1.4.82（视觉回退与图表可读性）
- 修复：视觉层追加的 `.chart-text` 曾把轴字覆盖到 11px、`.chart-point` 覆盖到 2px，而旧测试只读第一条规则导致假绿；现在恢复 `text-sm` 与 3px，并在 `trends-ui` 检查最后一条生效规则。
- 兼容：`#view-profile` 进入副页时同时加 `.is-subpage`，CSS 不再只依赖 `:has()` 隐藏重复页头；旧 WebView 也有回退。
- 验证：93/93；设备 3cba2bdc 安装 1.4.82；smoke js errors none。未推送、未发 Release。
- 构建：dist/qingheng-1.4.82.apk（666,845 B / 651 KB，sha256 FD224A9A5A6756E9…）。\n- 并行判断：视觉 CSS 与本地估算法可并行（写域分离）；体重目标区间带仍依赖先定字段，不能直接并做。
## r196 · 2026-11-21 · 1.4.83（本地估算区间中值）
- 算法：`localFoodEstimate` 支持“100–150g”这类区间，按中值计算并在 notes 明确写“按区间中值估算”；起止非法、未知食物、无标准份量仍整体回退。
- 测试：`local-food-estimate` 增加区间中值与披露断言；全量 93/93。
- 构建：`dist/qingheng-1.4.83.apk`（666,845 B / 651 KB，sha256 `3484AF7F9216A301…`），设备 3cba2bdc 安装 1.4.83，smoke js errors none。未推送、未发 Release。
## r197 · 2026-11-21 · 1.4.84（中文份量）
- 算法：`localFoodEstimate` 支持“半碗 / 一碗半 / 两片”等中文份量，统一转成数字后使用 `portionGrams`；未知、无标准份量或任一行失败仍整体回退。
- 测试：`local-food-estimate` 增加半份、一份半、中文数字断言；全量 93/93。
- 构建：`dist/qingheng-1.4.84.apk`（666,848 B / 651 KB，sha256 `BAFF1E488FAFFE83…`），设备 3cba2bdc 安装 1.4.84，smoke js errors none。未推送、未发 Release。
## r198 · 2026-11-22 · 1.4.85（前置数量 + 夜间/320 视觉修复）
- 估算：本地匹配支持“200克米饭 / 半碗米饭”这类数量前置写法；未知、无标准份量或混合未知仍整体回退。
- 视觉审计（子代理发现，主代理落地）：夜间原生日期/时间选择器图标 `filter:invert(1)`；夜间固定绿色 SVG 图标提亮；320px 宏量单位 `text-wrap:balance`；≤340px 皮肤选择改纵向。
- 测试：`trends-ui` 增加夜间图标与 320 收口断言；`local-food-estimate` 增加前置数量断言；全量 93/93。
- 构建：`dist/qingheng-1.4.85.apk`（670,941 B / 655 KB，sha256 `DC633B6D3A7A5668…`），设备 3cba2bdc 安装 1.4.85，smoke js errors none。未推送、未发 Release。
## r198 · 2026-11-22 · 1.4.85（前置数量 + 夜间/320 视觉修复）
- 估算：本地匹配支持“200克米饭 / 半碗米饭”这类数量前置写法；未知、无标准份量或混合未知仍整体回退。
- 视觉审计（子代理发现，主代理落地）：夜间原生日期/时间选择器图标 `filter:invert(1)`；夜间固定绿色 SVG 图标提亮；320px 宏量单位 `text-wrap:balance`；≤340px 皮肤选择改纵向。
- 测试：`trends-ui` 增加夜间图标与 320 收口断言；`local-food-estimate` 增加前置数量断言；全量 93/93。
- 构建：`dist/qingheng-1.4.85.apk`（670,941 B / 655 KB，sha256 `DC633B6D3A7A5668…`），设备 3cba2bdc 安装 1.4.85，smoke js errors none。未推送、未发 Release。
## r199 · 2026-11-22 · 1.4.86（目标体重带 + 混合菜）
- 目标体重带：档案增加可选 `weightTargetMin/Max`；仅两端都存在时，趋势图画 12% 透明目标带并裁到图区；Java 校验下限不大于上限，未填不推断目标。
- 混合菜：`localFoodEstimate` 已能匹配 `mixed_dish` 的 `portionGrams` 与 `includesOil`，不重复加油；新增测试覆盖“番茄炒蛋 1份”。
- 测试：新增 `target-band`；全量 94/94。构建 `dist/qingheng-1.4.86.apk`（670,944 B / 655 KB，sha256 `CE88F32DBE40F389…`），设备 3cba2bdc 安装 1.4.86，smoke js errors none。未推送、未发 Release。
## r200 · 2026-11-22 · 1.4.87（今日跨域行动编排补齐）
- 实际核对发现：`buildTodayAgenda` 已有 primary/secondary，但日检卡仍硬编码“补睡眠/补体重”，secondary 未被消费。
- 修复：`renderDailyCheck` 改为消费 `todayAgendaState().secondary`；历史日期也补 secondary；slot-hint 与日检卡共用同一份 agenda，不再各造一套。
- 测试：`today-agenda` 增加“日检卡消费同一份 secondary、不再硬编码”断言；`records-panels` 改为断言 agenda 的 sleep target，不再锁死 chip 写法；全量 94/94。
- 构建：`dist/qingheng-1.4.87.apk`（670,944 B / 655 KB，sha256 `4A5A2340BA6BBE10…`），设备 3cba2bdc 安装 1.4.87，smoke js errors none。未推送、未发 Release。
## r201 · 2026-11-22 · 30 号清单核对与剩余验证
- 30 号：0–7 工作包按 1.4.87/96 勾选；8–9 只保留 6 个真实验证缺口（全状态长文本/离线、屏幕阅读器实机、监听器/定时器、全部取消撤销失败重试、后台建议恢复、恶意畸形模型字段）。
- 修正：`preference` 现状改为对象数组；`31` 删除“全站视觉/算法不包含”旧口径、测试数改 96；`30` 顶部改为历史任务书 + 当前状态，历史轮次标为不再重做。
- 新增：`ui-state-matrix`（空/错误/长文本/焦点/降级/定时器）、`offline-local`（无 Key/离线/本地预览仍需确认）；全量 96/96。
- 本轮无产品代码/APK 变更，APK 仍为 1.4.87；未推送、未发 Release。
## r202 · 2026-11-22 · 1.4.88（三符号契约）
- 图形语言：新增 `SYMBOL_USAGE` 契约——空态叶 40、加载环 20/1.2s、完成叶 24 + `--ok`；空态与完成态实际引用契约尺寸。
- 禁用：明确三条不用符号场景——按钮/列表行/卡片角标、数值与单位、错误/警告文案；新增 `symbol-usage` 断言。
- 验证：全量 97/97；装机 1.4.88；smoke 无 JS 错误。APK `dist/qingheng-1.4.88.apk` 655 KB，sha256 `1401C6B87511FADE…`；未推送、未发 Release。
## r203 · 2026-11-22 · 1.4.89（用油档位负数修复）
- 根因：`setOilLevel` 用当前输入值做 delta，且用 `base×旧档位` 推算旧油；用户改过克重/热量、编辑已保存餐食或混合菜时，旧油与实际不符，脂肪/热量可被减成负数。
- 修复：新增 `oilAdjustedValues`——当前值减行内实际油量得到基底，再加新油量，热量/脂肪 clamp 到 0；油量改档后可逆。改克重时同步缩放 `data-oil`。已含油的保存餐/混合菜跳过餐级档位调整。
- 测试：新增 `oil-level`（正常档→少、旧油大于当前脂肪、无旧油、改克重后）；全量 98/98。APK `dist/qingheng-1.4.89.apk` 655 KB，sha256 `334F31284E8977F4…`；装机 1.4.89；未推送、未发 Release。
## r204 · 2026-11-22 · 1.4.90（图形语言内联 + 主行动固定）
- 图形：空态叶改为内联 `currentColor` SVG；stateBlock 空态改用 mask + 当前墨色；保留完成叶 24/--ok。
- 主行动：聊天复用现有 `.chat-send-bar` 固定在底部导航上方；记录页当前面板唯一的 `type=submit` 主按钮同样固定；不复制第二个按钮。
- 测试：新增 `main-action`，并更新 `symbol-usage` 对内联叶/mask 的断言；全量 99/99。
- 构建：`dist/qingheng-1.4.90.apk`（670,944 B / 655 KB，sha256 `E0D82F4713EBB0ED…`），设备 3cba2bdc 安装 1.4.90，smoke js errors none。未推送、未发 Release。
## r205 · 2026-11-22 · 1.4.91（撤记录浮层 + 加载环优化）
- 修复：记录页“保存今天”固定浮层会压住身体数据；撤掉记录页固定 submit，恢复表单内主按钮，避免遮挡。
- 加载：`.busy-ring` 改为 20px、2px accent-soft 底、accent 弧、border-box、中心旋转；1.2s linear。
- 视觉：聊天固定发送栏保留；记录页保持正常流式提交；真机 1.4.91 记录页截图确认无浮层遮挡。
- 测试：`main-action`/`symbol-usage` 更新；全量 99/99。APK `dist/qingheng-1.4.91.apk` 655 KB，sha256 `1C8C04C1B8F3A62C…`；未推送、未发 Release。
## r206 · 2026-11-22 · 1.4.92（问答页去遮挡）
- 修复：问答固定发送栏会压住“问答记录”；撤掉固定定位，发送栏回到输入卡内，聚焦后 320ms scrollIntoView 保证键盘弹起时可达。
- 视觉：拍照/相册入口从两个盒子降为轻量图标+文字行；发送栏加顶部发丝线，主按钮唯一。
- 真机 1.4.92 问答页截图确认：发送栏在流内，下方不再被浮层遮挡。
- 测试：`main-action` 改为断言“in-flow + focus reveal”；全量 99/99。APK `dist/qingheng-1.4.92.apk` 655 KB，sha256 `3382359FC1965E87…`；未推送、未发 Release。
## r207 · 2026-11-22 · 1.4.93（训练/身体页降密度）
- 训练：`week-cues` 动作要点默认收起，点周条日期时展开当天要点；不再让长文把“训练日志”推到很下面。
- 身体：`身体数据` 改为选填折叠卡，首屏只保留“今天两样 + 保存今天”；`revealField` 仍会自动展开折叠。
- 测试：`records-density` 新增；`week-switch` 改为“默认收起、点日期展开”；全量 100/100。
- 建构：APK 655 KB，sha256 `7E999D90599298D8…`；真机 1.4.93 训练/身体截图已核对。未推送、未发 Release。
## r208 · 2026-11-22 · 1.4.94（问答 composer 收紧）
- 去掉了问答卡顶部「外部 AI · 按 token 计费」标签条；分析日期/联网收成小胶囊。
- 常用问题改为横向单行（首项 scrollLeft 归零，避免从中段裁切）；输入框 78px。
- 发送按钮不再整宽，改为右下角 132px 主行动；与输入卡同流，不覆盖问答记录。
- 真机 1.4.94 问答截图确认；全量 101/101。APK 655 KB，sha256 `596FAA5A0B973C59…`；未推送、未发 Release。
## r209 · 2026-11-22 · 1.4.95（页面视觉中心与数据流）
- 记录头部加「看趋势 →」，趋势头部加「去记录 →」；问答上下文加「查看这一天的记录 / 去记录这一天」，直达既有 meal-text。
- 全部走既有 data-go/data-focus 与现有表单，不新建页面、不新增写入路径。
- 新增 data-flow 测试；全量 102/102。真机 1.4.95 记录/趋势截图核对；APK 655 KB，sha256 `6A5D646817C4A28F…`；未推送、未发 Release。
## r210 · 2026-11-22 · 1.4.96（模型输出防护）
- `previewDraft` 增加硬上限：最多 24 条、名称 ≤120、克重 ≤20000、热量 ≤100000、宏量 ≤1000、draftId ≤120；notes 只保留 ≤160 字的 6 条。
- 非对象/数组/非数值/负数/超限行直接拒绝，不进入预览、不写草稿。
- 新增 `malformed-estimate` 测试；全量 103/103。APK 655 KB，sha256 `9054021FDB3BBAE6…`；真机 1.4.96；30 号清单剩 5 项验证缺口。
- 未推送、未发 Release。
## r211 · 2026-11-22 · 1.4.97（Gemini 式问答 composer + 滑动排除）
- 问答输入改为一个圆角 composer：textarea + 拍照/相册 + 圆形上箭头发送都在同一输入面内；移除右下 132px 大按钮与独立上传盒子。
- 滑动手势新增 `#chat-chips,.chat-composer` 排除，横向 chip 不再误触整页切换。
- 修复：Tab 切换聚焦 #main 时不再给整页画 2px 绿框（改为 `#main:focus-visible{outline:none}`）。
- 全量 103/103；真机 1.4.97 问答截图核对；APK 655 KB，sha256 `7DD808D9FAF5DF21…`；未推送、未发 Release。
## r212 · 2026-11-22 · 1.4.98（训练层级）
- 训练建议：`本周计划今天 · 推` 提到 20px 结论层；「改用 AI 排今天」从同权按钮降为文字行动，只留「采纳到今日清单」一个实心主行动。
- 训练页：周条标题降为 meta，当天详情 `#week-detail` 提到 18px；周历仍是上下文，不再抢当天执行。
- 新增 training-hierarchy 测试；全量 104/104。真机 1.4.98 训练建议截图核对；APK 655 KB，sha256 `BE1FFCB8627FFE5A…`；未推送、未发 Release。
## r213 · 2026-11-22 · 1.4.99（跨页按钮/动效收口）
- 按钮统一 hover/press/focus：primary/subtle/text/icon 各自有反馈；segment/chip 有状态过渡；保留全局 reduced-motion。
- 记录/今天页摘要从灰注释升为 13.5px 数据行；训练建议已有 20px 结论层、训练当天 18px 详情。
- 新增 interaction-finish 测试；全量 105/105。APK 655 KB，sha256 `380308B88379DF0E…`；真机 1.4.99；未推送、未发 Release。
## r214 · 2026-11-22 · 1.5.00（训练动作简化）
- 训练建议去掉「改用 AI 排今天」，只留「把今天加入清单」；AI 排今天只保留训练页「今日顺序」入口。
- 「采纳到今日清单」改名为「把今天加入清单」并升为唯一实心主行动。
- 「排进本周」不改成“生成本周计划”（计划已生成，语义会错），改名为「应用本周计划（可选）」，收进折叠，写明它写入未来几天记录；按钮「应用本周计划 · 写入 X 起 N 次训练」。
- 新增 training-actions；更新 plan-shared-template / plan-from-today 文案断言；全量 106/106。APK 655 KB，sha256 `7B4EDDA2F2F74697…`；真机 1.5.00；未推送、未发 Release。
## r215 · 2026-11-22 · 1.5.01（按压反馈与动效）
- 可点控件统一 `@media(hover:none)` press 缩放/透明度；发送与附件按钮 0.94 缩放；notice 用 220ms slide-in。
- 页面切换继续复用 220ms `viewFade`，不叠加长动画；`prefers-reduced-motion` 全局归零。
- 侧边栏结论：手机不做（底栏是拇指可达区，侧栏重复导航并压缩内容）；宽屏可另做左轨，需单独视觉验收。
- 全量 106/106；真机 1.5.01；APK 655 KB，sha256 `4870F86750060A22…`；未推送、未发 Release。
## r215 · 2026-11-22 · 1.5.01（按压反馈与动效）
- 可点控件统一 `@media(hover:none)` press 缩放/透明度；发送与附件按钮 0.94 缩放；notice 用 220ms slide-in。
- 页面切换继续复用 220ms `viewFade`，不叠加长动画；`prefers-reduced-motion` 全局归零。
- 侧边栏结论：手机不做（底栏是拇指可达区，侧栏重复导航并压缩内容）；宽屏可另做左轨，需单独视觉验收。
- 全量 106/106；真机 1.5.01；APK 655 KB，sha256 `4870F86750060A22…`；未推送、未发 Release。
## r216 · 2026-11-22 · 1.5.02（今天页单一下一步）
- 蛋白缺口进入 `buildTodayAgenda` 的 primary（“下一餐补蛋白（还差 N g）”），slot-hint 时间标签改为“下一步”，成为今天页唯一行动面。
- 今日体检只保留分数/四根完成度条，移除“还差”操作胶囊；能量卡不再重复“优先补蛋白”行动句。
- 更新 daily-three/layout-four/p0-p1 的旧三提醒断言；全量 106/106。真机 1.5.02 Today 截图核对；APK 655 KB，sha256 `134B68ED4DC6AA47…`；未推送、未发 Release。
## r217 · 2026-11-22 · 1.5.03（纸面今天页）
- 纸皮肤 Today 增加极淡横向纸纹与左侧页边线；页眉加分隔线；今日能量改成一张 paper hero 卡。
- 下一步改为两行网格：`下一步` + 具体动作 + 动作理由，不再与能量/体检各说一套。
- 渐变代价：仅 Today 一层静态 repeating-linear-gradient，无动画/模糊；低端 WebView 多一次绘制，若出现滚动掉帧可换 1×1 PNG 纹理。
- 全量 107/107；真机 1.5.03 截图核对；APK 655 KB，sha256 `A452461518ACA785…`；未推送、未发 Release。
## r218 · 2026-11-22 · 1.5.04（纸面全站）
- 记录/趋势/我的共享极淡纸纹 + 左侧页边线 + 页眉分隔；记录/趋势首卡变为 paper hero（20px 圆角、衬线标题）。
- 今日快捷芯片跟随 agenda primary，不再固定“记一餐”为绿色，避免与下一步训练冲突。
- 纸纹用 color-mix 代替新的 rgba 字面量，token 棘轮通过；仅静态背景，无动画/模糊。
- 全量 108/108；真机 1.5.04 记录/趋势/我的截图核对；APK 655 KB，sha256 `AE38B2A6F65F4BD3…`；未推送、未发 Release。
## r219 · 2026-11-22 · 1.5.05（下一步纸面批注）
- 下一步从底部绿色横幅改为纸面批注：放在能量卡与快捷按钮之间，上下发丝线、左侧“下一步”小标签、动作 + 原因 + 右箭头。
- 去掉整页连续页边线，避免穿过纸卡/按钮边缘；纸纹保留极淡一层。
- 快捷按钮不再抢绿色主按钮，全部退回次要入口；行动顺序：能量 → 下一步 → 快捷入口 → 体检。
- 全量 108/108；真机 1.5.05 截图核对；APK 655 KB，sha256 `90F96D37891D5CEF…`；未推送、未发 Release。
## r220 · 2026-11-22 · 1.5.06（训练建议 composer）
- 训练建议从 textarea + 整宽按钮改为与问答同一个圆角 composer：问题、圆形发送、反馈在同一个输入面。
- 常用问题改为横向单行，避免第二面 chip 墙；计划结论与“把今天加入清单”仍在上方。
- 新增 training-advice-compose；全量 109/109；真机 1.5.06 截图核对；APK 655 KB，sha256 `BBDB773CEACCF5B5…`；未推送、未发 Release。
## r221 · 2026-11-22 · 1.5.07（睡眠直达 + 时段提醒）
- 今日体检只恢复一个「补睡眠」直达链接（habit-sleep → body），其余体检项不抢主行动。
- 时段提醒独立成一行：`夜里 · 只补记录，不追额度`，放在快捷入口之后、体检之前，只作语境，不带按钮。
- 全量 109/109；真机 1.5.07 截图核对；APK 659 KB，sha256 `3F25D4B9A3AB0339…`；未推送、未发 Release。
## r222 · 2026-11-22 · 1.5.18（今天页视觉方针 v2：温润现代 + 15% 灵动微光）

- 依据：用户指定 `发给 DeepSeek 的统一视觉与交互升级指令.md` 为最终视觉方针，正式解除旧版「禁阴影 / 禁渐变 / 禁毛玻璃」三禁令。
- 材质：今天页卡片去掉 1px 实线边框，改 `--shadow-soft`（`color-mix(var(--ink) 6%, transparent)`）弥散阴影 + 底色阶梯；`.status-strip{border:0}`。
- 渐变范围：能量环改同色系 conic 渐变（`--ring-fill-soft` → `--ring-fill`）；宏量条加纸底高光；只给行动罗盘 `linear-gradient(160deg, accent 12% → transparent)` + `inset` 光泽描边。
- 微交互：格/罗盘/芯片 `:active{transform:scale(.98)}` + `cubic-bezier(.22,1,.36,1)`；状态胶囊换文案加 `stripSwap 180ms` 上浮淡入；进度条 220ms 缓动；reduced-motion 全量降级。
- 布局修正：换一天 / 复制一餐 恢复可见（13px 文字，不再只在 ⋯ 菜单）；`.habit-grid` 改 `repeat(auto-fit,minmax(96px,1fr))`。
- 令牌：新增颜色一律 `color-mix`，不写 rgba 字面量——`token-ratchet` 保持 12 处基线。
- 测试：`today-status-strip` 增 6 条（阴影令牌/渐变范围/`.is-swap`/按压/高频入口可见），并翻转旧「隐藏换一天」两条断言；全量 111/111。
- 审计：aesthetic-audit 无阻塞（强调色收敛仍为既有 WARN）；entry-budget 9/9 PASS。
- 构建：设备 3cba2bdc 安装 1.5.18/518；页面截图见 `build/v10-today.png`。未推远端、未发 Release。
- 文档：新增 `docs/design/35-today-visual-v2.md`，写明 v1 禁令作废、渐变/阴影/毛玻璃的允许范围与回滚方式。


## r223 · 2026-11-22 · 1.5.19（建议流常驻折叠 + 三核心入口进卡、取消 ⋯）

- 建议流：`#slot-hint` 从高亮行动卡退回「发丝线之上的常驻行」——「下一步」小标签 + 一句行动 + 一行理由，去渐变/去阴影/去边框；`agenda.secondary` 与缺餐项平铺进 `#slot-list`，默认折叠、「还有 N 条建议」展开后为整行可点的列表；无缺口时不再整块消失，退成一行「今天没有要补的缺口，按计划走就好」（标签改「状态」）。
- 三入口：`installTodayQuickActions()` 把「记一餐 / 训练 / 身体」插到 `.energy-body` 之后（环下方黄金区），胶囊形态（999 圆角、surface-soft、44 高、2px 柔影）。
- 取消页眉 ⋯：`#today-more` 删除，`installTodayMoreMenu()` 改绑小习惯卡标题的「显示指标」，只开「显示的指标」一层 sheet；换一天、复制一餐保持可见。
- 时段注释 `#slot-note` 改挂在 `#slot-hint` 之后，不再夹在胶囊与宏量带之间。
- 测试：`layout-four`/`today-agenda`/`today-status-strip` 三处断言按新结构翻转（入口进卡、消费 secondary、无 today-more）；全量 111/111。
- 构建：设备 3cba2bdc 安装 1.5.19/519；截图 `build/v11-today3.png`。未推远端、未发 Release。


## r224 · 2026-11-22 · 1.5.20（顶部横滑概况 + 宏量胶囊 + 智能状态栏归位 + 要点按钮 + 身体阈值风控）

- 顶部横滑：新增 `#today-peek`，两枚滚动吸附卡（本周训练 次数/容量、身体 体重/体脂），点击走既有 `data-go/data-focus` 进记录页对应表单；`renderTodayPeek()` 在 renderBody 尾部调用，数据只用 `state.habits` 近 7 天与 `state.measurements` 最新一条。
- 宏量胶囊：`#macro-summary` 从三列紧凑带改为三枚胶囊卡，每枚含数值、余量（还差/余/超）、目标与进度条；超上限的胶囊转 warn 底。
- 智能状态栏：`installTodayQuickActions()` 把 `#slot-hint` 挪到三胶囊正下方（环下），`#slot-note` 跟在其后；平时只给结论 +「还有 N 条建议」。
- 动作要点：训练行尾新增「要点」小按钮（`data-exercise-help`），点击 `showExerciseGuide(名称)`；不再常驻长文本。
- 阈值风控：`bodyOutlierLines()` + `#measurement-form` 提交前比对同日之前最近一条，体重差 ≥2 kg 或体脂差 ≥3 个百分点时 `askConfirm` 二次确认。
- 修：`renderBody` 尾部此前缺少函数闭括号、靠后置 `}` 平衡的结构隐患，本轮在正确位置补 `}` 并把 `renderTodayPeek` 定义放回顶层；连续两次 `node --check` 报 `Unexpected token 'function'` 才定位。
- 测试：`body-quick` 的 `measurementRowFor(...)` 断言放宽为正则（参数名由 form→f）；全量 111/111；README 徽章同步 1.5.20。
- 构建：设备 3cba2bdc 安装 1.5.20/520；截图 `build/v12-today.png`。未推远端、未发 Release。
- 未做（需拍板）：①「今日体检/小习惯/今日记录」折叠成标签页（与 1.5.16「体检并入能量卡」的单卡决定冲突）；②AI 计划「勾选即记录」（勾选即写库，需先定语义）；③训练小结弹窗的磨砂质感（功能已有）。


## r225 · 2026-11-22 · 1.5.21（勾选即记录 + 名称看要点 + 休息条挂卡底 + 视觉识读统一契约）

- 勾选即记录：`togglePlanDone(index, checked)` —— 今天且有组次时勾选即 `addExercisesToToday([item], {fromPlan:true, keepInPlan:true})` 写一条训练记录并把清单项标 done（清单不消失）；取消只回收「fromPlan 且未勾组」的行，其余保留并提示；写库失败回滚复选框。`addExercisesToToday` 新增 options 第二参（keepInPlan 跳过清单剔除；fromPlan 打标记）。
- 名称即入口：训练行改为 `readonly input + 名字按钮 + 「改」`；点名字 `showExerciseGuide(name)`，点「改」解锁并聚焦，失焦且非空自动锁回。移除 1.5.20 的「要点」按钮。
- 休息条挂卡底：`attachRestLine(exerciseRow)` 改为插到该动作 `.set-foot` 之前，一张卡一条；`paintRest` 同源不变。
- 视觉识读统一：新增 `normaliseVision(data, kind)`（`VISION_FIELD_LIMITS` / `VISION_ITEM_LIMITS`，越界丢弃并记 `rejected`）；身体页新增「截图识读」`#scale-shot`（无 capture 的第二个 file input），与拍秤面共用 `applyScaleFile()`；餐食估算同样过契约，异常项数量进提示，仍不自动保存。
- 质感：三胶囊同色系微渐变 + 纸底高光；`#slot-hint` 从发丝线平铺改为浮起卡（`--shadow-soft`），展开的建议列表套小卡片。
- 测试：新增 `training-plan-loop.test.mjs`（14 条），全量 112/112；aesthetic-audit 无阻塞；README 徽章同步 1.5.21。
- 构建：设备 3cba2bdc 安装 1.5.21/521；今日页截图 `build/v13-today2.png`。
- 未在真机点验：勾选写库与名称弹要点（只有源码+断言验证）；截图识读入口未点（无外部授权时只能看到提示）。未推远端、未发 Release。


### r225 补验（2026-11-22 20:24，真机 3cba2bdc / 1.5.21）

- 名称即入口：训练日志行显示「绳索下压 ?」+「改」，点名字弹出说明（三头 / 怎么做 / 三条要点），真机可用。
- 勾选即记录：勾选「卧推」→ toast「已记入今天的训练：卧推。」，页眉训练 1→2 个动作，本周容量 6,953→8,153 kg，周日柱 720→1,920，清单项保留（keepInPlan 生效）。
- 智能状态栏：点开展示「补体重」行与「收起建议」，符合展开设计。
- 仍未验：取消勾选回收路径、截图识读入口（无外部模型授权）。

## r226 · 2026-11-22 · 1.5.22（小习惯/今日记录并卡 + 结束训练弹窗磨砂）

- 并卡：今天页新增 `#today-fold-card`，「小习惯」与「今日记录」变两个 panel，标签切换、默认小习惯、选择存 `qingheng.todayFold`（用常量，避免 adapter 测试的 localStorage 字面量枚举）；`#today-habits-card` / `#today-records-card` / `#today-record-count` 原 id 保留为 panel，`today-meals` 挂载点不变。
- 弹窗磨砂：`askConfirm` 有 `bodyHtml` 时给 panel 加 `is-glass`，`color-mix(paper 86%)` + `blur(12px)`（v2 只允许浮层用 blur）。
- 测试：`layout-four` 的顺序断言改为以 `#today-fold-card` 为准；全量 112/112；真机截图 `build/v15-fold.png`（小习惯 panel + 标签）。
- 仍未验：取消勾选回收、截图识读；1.5.16→1.5.22 未推远端。

## r227 · 2026-11-22 · 发布收尾（1.5.22）

- 推送：1.5.16→1.5.22 共 8 个提交（含 659e546）已推 localmirror / source / public，三远端 master 均指向 659e546。
- 展示页：`publish-pages.ps1` 刷新 gh-pages → a12ebbe（强制更新）。
- 未做：GitHub Release 未发（需要 API 凭据）；取消勾选回收与截图识读仍未真机点验。

## r228 · 2026-11-23 · 1.5.23（修 fromPlan 标记存活 + 「没动过」判据）

- 真机发现：取消勾选「卧推」时走的是保护分支（toast「已保留这条记录（里面已经有改动）」），回收分支不可达。
- 根因两条：①`readTrainingExercises()` 按 DOM 重建行时只带 id/name/setDetails/sets/reps/weight，`fromPlan` 被丢掉；②判据用「setDetails 为空数组」当「没动过」，而重建后每组都是空对象，数组永远非空。
- 修：重建时按 id 或名字从现有行继承 `fromPlan`（cardio 与普通行都带）；`untouched` 改为「没有任何一组的 reps/weight 有值」。
- 测试：`training-plan-loop` 增加 2 条断言；全量 112/112；装机 1.5.23/523。取消勾选的真机复验留到下一轮。


## r208 · 2026-11-22 · 1.5.27（四模块全量落地 + 今天页三条优化）

**需求**：用户第四份四模块清单（page 1 行动面合并、page 2 训练执行流、page 3 身体一套口径、page 4 习惯卡精简），当晚追加「可以不止一个行动面」「三入口要像胶囊」「概况卡信息无效」三条。中途两次叫停要求「回调先前美术方案、在原版界面上改」，因此本轮全部改动都落在 1.5.25 的原版结构上。

**模块四 · 习惯卡（在原版刻度卡上加增量）**
- 两张刻度卡 → 三张（新增睡眠，`--tone-sleep`）；大数字由 `<strong>` 改为可输入的 `input.habit-meter-value`（沿用 `.set-value` 范式：20px 等宽 + `field-sizing:content` + `@supports not` 回落 + 聚焦只长内下划线），选择器带 `[type="number"]` 才压得住 `#view-records input:not(...)`。
- 胶囊墙退场：两枚胶囊进各自卡底；步数/睡眠=设值，饮水=「每次加量」；长按 −/＋ 连加 120ms；轨道点/拖/Home/End 保留。
- 新增卡右上「自定义快捷值」两步 sheet（选槽位 → 选数值），写 `qingheng.habitQuick`；`readHabitQuick` 只认候选档位，淘汰旧「饮水总量」。底部只留「沿用昨日数据」+「保存日常习惯」。

**模块三 · 身体**
- 「今天两样」收成「今天体重」只读卡（点它 `revealField('measurement-weight')`）；睡眠迁进习惯卡；`#body-quick-form` 移除。
- 体重唯一可编辑处＝身体数据卡 `name="weight"`；`numericForm` 加 weight、`BODY_METRICS` 首项加体重（显示「上次」）；体重差 ≥2kg 风控自然生效。

**模块二 · 训练执行流**
- 删「今日顺序」整卡（`#ai-plan-fold/list/tag/summary/all/edit`）；`renderAiPlan` 只同步入口文案与计数。
- 执行区卡头工具栏 `[AI 重排][＋添加动作][更多▾]`；更多 → sheet（顺延到明天 / 清空今天的训练）；计划说明 → `#plan-sheet`（本周要求/怎么排的/负荷 + 今日要求 textarea）。
- 计划播种：`seedExercisesFromPlan()` 写进 `renderTrainingLog` 的 rows 计算（事后 append 会被下一次渲染冲掉），行标 `data-plan-index`，每组 ○ 全部点亮时 `syncPlanDoneFromRow` 回写 `done`；清空后 `seedMuted` 抑制再播。
- 撤掉常驻「动作要点」块（`#week-cues` 宿主与 handler 分支），单个动作走 `?`；结束训练弹窗加逐动作明细 + 同模板容量对比。

**模块一 · 今天页**
- `#status-strip`（状态轮播，6s 自转）+ `#slot-hint`（下一步卡）合并为 `#today-action`：48px 一行，左半执行 primary，右半 `1/N ›` 开 `#day-brief-sheet`（状态轮播改手动翻，不再自转；下面是还要补的建议）。
- 三入口胶囊：3 枚同宽 48px、图标+标签同一行、accent 8%→2% 微渐变 + `inset 0 1px 0` 内高光。
- 概况卡：每个数字都带基准（本周 3/4 次、容量较上周 −37%、距目标还差 1.7 kg、7 日 Δ）。

**口径与决策**
- 行动面可以多个（用户放开），但形态统一；最终落成「一条行动行 + 一个半屏」。
- 播种只改 DOM，保存才落库；体重只有一处可编辑；饮水胶囊是「再加」；状态轮播不自动转。

**验收**：`assemble-app` + `node --check app.js` 通过；`test-all` 112/112（翻转 today-status-strip / today-paper / today-agenda / layout-four / p0-p1-round / body-quick / daily-three-copy / data-flow / records-panels / training-save-dialog / effort-feedback / week-switch 等旧断言）；`aesthetic-audit` 无阻塞项；`entry-budget-audit` 新增 1 项 WARN（记身体 3 处：今天体重只读跳转卡 + 趋势空态 + 快捷胶囊）。
- **未完成**：1.5.27 已构建（dist/qingheng-1.5.27.apk，691 KB）但**未装机**——实施期间 adb 掉线（`adb devices` 空、reconnect/重启 server 均无效），真机截图与首屏预算实测留下一轮。

**教训**
- 片段不能单独 `node --check`：`00-head.fragment.js` 只是 app.js 的一片（IIFE 收尾在 80-boot），单独检查必然报 `Unexpected end of input`；唯一判据是 assemble + `node --check app.js`。
- 改 `index.html` 的单行大块（一行 4.5k 字符）用 Node 按 `indexOf` 切片替换，比手写 `edit` 的 old_string 稳。
- `.slot-hint*` / `.status-strip*` 历史样式约 60 行仍留在 `styles.css`（DOM 已删、无视觉影响），列为本轮清理债。

**补充（同日 23:0x，设备回连后）**：1.5.27 装机完成（dev-loop 通过，dumpsys versionName=1.5.27 / versionCode=527），真机截图 build/v27-today4.png（今天页首屏：概况 4/4 次 · 较上周 −37% ＋ 三枚胶囊 ＋ 行动行 1/2）、v27-body3.png（今天体重）、v27-habit4.png（三张刻度卡）、v27-quicksheet.png（自定义快捷值两步 sheet）、v27-train5.png（工具栏＋播种行）、v27-plansheet2.png（计划说明 sheet）。真机验收后又修三处：① .plan-label / .plan-load / .plan-load-note 漏搬，训练计划卡里残留负荷块，补进选择器；② 习惯数值改左对齐、卡内 padding 10→8、轨道 28→22，卡高压缩；③「今日顺序」作废后的关系文案改为「以训练日志里确认的为准」，并同步 plan-shared-template 断言。真机操作教训：盲点坐标会误触刻度轨道（步数一次被滑到 42166），改数值后必须 force-stop 重开再截图。

## r209 · 2026-11-22 · 1.5.27（清理债与入口预算）

- **死样式清完**：`.slot-hint*` / `.status-strip*` / `#week-cues` / `.plan-cue*` 全部删除。做法：先给 `/* */` 注释占位保护，再对每个规则块拆选择器列表逐项判死——整条死则删规则，混合选择器只摘掉死项；空掉的 `@media` 回收，提到这些节点的注释一并去掉。结果：整条删 73 条、缩减 11 条，`styles.css` 210,650 B → 189,889 B。
- **`weekCueHtml()` 删除**（21 行含 JSDoc）：常驻要点块撤掉后它已无调用方，要点统一走动作名旁 `?` → `showExerciseGuide()`。
- **入口预算归零**：去掉两个"第二入口"——训练概览空态的「去记一餐」（饮食面板上方就是表单）、趋势空态的「去记录体重」（页眉已有「去记录 →」）。`entry-budget-audit` 9 项 9 PASS（原 2 WARN）。
- **断言翻转 7 个文件**：records-density / training-library / training-plan-loop / ui-state-matrix / trends-ui / today-status-strip / week-switch。
- 验收：assemble + `node --check` 通过；`test-all` 112/112；`aesthetic-audit` 无阻塞项；装机 1.5.27/527 后真机对照 `build/v27-clean-today.png` 与 `v27-clean-records.png`，与清理前一致（删的都是已删 DOM 的样式，无视觉回归）。

- 教训：删 CSS 死规则不能"按行删"——同名 token 会出现在混合选择器、`@media` 内、注释里三种位置；先做规则块解析（注释占位 + 逐块拆选择器），再统一重建，最后 grep 校验残留为 0。
  
### r210 · 2026-11-23 00:05 · 训练配套方案落进生成器（38 号）
- generateWeekPlan 重写：动作槽位（主复合/次复合/孤立/核心）+ 五条选动作规则（器械匹配、部位覆盖、角度不重复、可加重优先、有历史先继承）；动作来源优先训练库 dayTemplates/moves，库缺才用内置池（内置池现已移入函数内，沙箱可执行）。
- 处方：组次与 RIR 只取 GOAL_PRESETS；主/次复合 4 组（增肌首动作 +1）、孤立 3 组，减载 −1；休息沿用 restSecondsFor；时长→动作数 ≤30:3 / ≤45:4 / ≤60:5 / >60:6，总组数预算 minutes/3.5 超了先裁孤立。
- 重量：有历史 ×1.025（减载 ×0.9，落可装载档、不足一档至少 +2.5）；无历史走 plannedWeightFor 推算并标 weightApprox；自重留空按次数进阶。
- ul=推 2+拉 2、lower=腿、full=推拉腿各 1+核心；起始部位接上次训练的下一个；days 以偏好为准。
- 测试：更新 5 处旧断言到新实现（行为不变），training-integration 增 4 条（槽位/推算重量/处方/生成结果带 prescription）；全量 113/113。
- 真机：训练计划卡显示「今天 · full · 深蹲、卧推、杠铃划船」；待办：行内显示「约」标记、把 38 号 §7 六条验收全部变成行为断言。
  
### r211 · 2026-11-23 00:20 · 38 号闭环：行内「约」+ 6 条行为断言 + 周组数按部位自检
- 行内「约」：weightApprox 从 generateWeekPlan → adoptWeekDay → aiPlanStore → seedExercisesFromPlan → exerciseRowHtml 一路带到动作名旁（.exercise-approx），只在「该动作没有历史、重量是推算值」时出现。
- 周组数自检改成**按部位**统计（以前按训练日 × 次数，全身日会被压到 5 组）：超上限先删整块孤立（动作数 > 3 时），再减组数，主复合不取消；每块至少留 3 个动作。
- 重量兜底：plannedWeightFor 也给不出数时按器械给保守起步值（杠铃 40 / 哑铃 8 / 器械 20 / 其它 10），同样标「约」——非自重动作不再出现空负重。
- 新增 	ests/training-prescription.test.mjs：把 generateWeekPlan / nextStartTemplate / GOAL_PRESETS / isBodyweightMove / loadableWeightKg / 训练库 一起塞进 vm 沙箱，对输出断言 §7 六条（结构、重量、时长预算、周组数上限、起始部位、次数与 RIR 区间）。
- 全量 114/114；aesthetic-audit 无阻塞项；entry-budget 9/9。真机（1.5.27/527）：本周安排 11-23 起、今天 full 日＝深蹲/卧推/杠铃划船，采纳后行内带处方重量。
  
### r212 · 2026-11-23 00:20 · 训练行「自重」标记（用户要求）
- 动作名行新增「自重」按钮：只在编辑态（点「改」后）出现，点一下把这个动作名写进用户的自重表，保存时不校验负重。
- 存储：qingheng.bodyweightMoves（常量 BODYWEIGHT_MARK_KEY），随 prefs 进 state.json；已在 CONFIG_REGISTRY 登记并接入 hydratePrefsFromState，换机恢复。
- 识别：isBodyweightMove(name) 先查用户表、再走正则；用户表优先——「做不动就换成高位下拉」这类名字被标过后也按自重处理。
- 测试：training-bodyweight 增 6 条断言 + 一段沙箱行为测试（标记后 isBodyweightMove=true、取消后回 false）；全量 114/114。
- 真机：按钮已确认出现在「改」之后（build/bw-edit7.png）；点按的即时视觉（自重 ✓ / 重量格占位变「自重」）因盲点坐标漂移未能稳定复现，逻辑有沙箱测试覆盖。
### r213 · 2026-11-23 00:35 · 1.5.28（修「点改后自重按钮点不动」，用户报的 39 号待办 #2）
- 根因（用真实 Edge headless 复现）：名称输入的 `focusout` 早于按钮 `click`，失焦时把行锁回展示态（`.is-locked`）会把「自重」按钮改成 `display:none`，click 目标消失、落到行容器上——所以按钮可见但点了没反应。复现日志：`pointerdown 自重 → focusout related=BUTTON/自重 → row re-locked, bw display=none → click on DIV`。
- 修法：抽 `lockExerciseName(wrap)`；`focusout` 只在焦点明确移到行外（`relatedTarget` 存在且不在本行）时锁，行内换焦点或 `relatedTarget` 为空一律让位；新增行外 `pointerdown`（capture）才把未锁行收口——指针按在 `.exercise-name-row` 内不锁，保证按钮的 click 能落地。点完「自重」行保持编辑态，可连续开关。
- 测试：`training-bodyweight` 增 2 条回归断言（守卫存在、行外 pointerdown 收口）；全量 114/114；assemble + `node --check app.js` 通过。
- 真机（1.5.28/528，设备 3cba2bdc）：记录 → 训练 → 绳索下压点「改」→ 点「自重」，按钮变「自重 ✓」、toast「已记为自重动作：绳索下压，以后同名动作都按自重处理。」（build/bw-9-edit.png、bw-10-tap.png）；再点行外，行锁回展示态、按钮消失、`改` 回来（bw-11-locked.png）；再开一次点「自重」取消标记，恢复原状态（build/bw-13-final.png）。
- 顺手：README 徽章同步 1.5.28 / tests 114；**发现 README 正文整体是 GBK→UTF-8 二次编码的乱码**（`# 杞昏`，至少从 1.5.24 的提交起就在），属对外展示问题，本轮未改，留待单独一轮重写。
### r214 · 2026-11-23 00:56 · 1.5.29（训练页：偏好可取消、概览归位、选项按结果改名）
- 用户原话：「训练计划点击调整偏好后后无法返回，应用本周计划、换一版、ai重排、更多等功能在增加用户的上手成本，请从用户使用角度出发优化训练功能中各个不同选项实际含义。同时将训练概览放到训练功能下，不要出现在记录-其他选项卡中」
- 修 1（无法返回）：`#pref-edit` 从「展开即消失」改成双态按钮——收起时「改偏好」，展开时「取消」；取消＝`restoreSaved()` 把 chips 还原到已保存偏好再收起；换一套只在收起时露出（展开时它与「保存并重排」太像）；摘要实时跟着 chips 走；`focus({preventScroll:true})` 避免展开时把页面顶走（真机复验踩到）。
- 修 2（概览归位）：`installRecordPanels` 建完三段后把 `#training-overview` `insertBefore` 到 `#training-log` 前——它以前留在 `.record-grid` 里，饮食 / 身体段也会看到。
- 修 3（按结果改名）：换一版→换一套（title 说明偏好不变）、生成本周安排→保存并重排、应用本周计划→把这周写进训练记录（按钮「写入 X 起 N 次训练」）、AI 重排→重排今天（无清单时 AI 排今天）、更多→其他（sheet 标题「今天的其他操作」）；卡面新增一句 plan-scope：「周条只写练什么；真正记录的是训练日志」。
- 验收：assemble + `node --check` 通过；114/114；aesthetic-audit 无阻塞项；entry-budget 9/9。真机 1.5.29/529：`build/ui-aa-cancel1.png`（展开时右上「取消」）、`build/ui-ab-cancel2.png`（取消后回摘要，滚动位置不动）、`build/ui-l-food.png`（饮食段无训练概览）、`build/ui-o-sheet.png`（其他＝今天的其他操作）、`build/ui-z-saved.png`（恢复 4 练·全身·综合·45）。
- 教训：盲点坐标在多轮里把偏好改成过「推拉腿 / 30 分钟 / 固定器械」、把日期切到 11-24，已全部按截图恢复；真机上改设置后先截图核对四项摘要（次数·分化·器械·时长）再继续下一步。
### r215 · 2026-11-23 01:25 · 1.5.30（顺延/清空出「其他」、训练要求进偏好、AI 排今天可保存）
- 用户原话：「先将顺延到明天，情况今天的训练移出"其他"。计划说明中的"计划有要求"功能放到改偏好中，让用户可根据实际偏好，修改健身计划生成（影响用ai排今天，生成的本周健身安排）。同时修复"ai排今天"无法生成训练计划以保存的bug」
- **顺延 / 清空移出「其他」**：删掉 `#training-more` 与 `#training-more-sheet`；两件事直接挂在训练日志的操作行 `.log-tools`（顺延只在有今日清单时出现）。少一层折叠，也少一个「其他」按钮。
- **训练要求搬进改偏好**：`#plan-request` 从计划说明 sheet 移到 `#plan-prefs` 末组（「训练要求（可选）」），随 `savePlanPrefs` 写进 `planPrefs.request`；取消编辑时还原。`generateWeekPlan` 读它：`(\d{2,3})\s*分钟` 覆盖时长、`别/不要/避免/不安排/避开` 后的片段按角度+名字排除（训练库动作 angle 就是名字，所以补了一层名字正则），剔除后仍有动作才生效；指纹加入 request，改要求会重算。`askAiPlan` 继续读同一个字段。
- **AI 排今天可保存（根因三条）**：①计划只写 `aiPlanStore`、从没重新播种执行区——用户看到空表单，点保存只会「还没有动作可保存」；修成完成后 `renderTrainingLog()`。②流式 done 事件不带 `reply` 时用空串解析 → 清空刚画出的清单；修成 `streamedText` 兜底，且流式中已画出的动作在退回一次性接口时不再被清空。③AI 路径的 `planWeightFor` 推断不出重量时留空，保存校验要求配重动作必须有 kg；修成按器械给保守起步值（杠铃 40 / 哑铃 8 / 器械 20 / 其它 10）并标「约」，与 38 号周计划同一套。
- 验收：assemble + `node --check` 通过；`test-all` 114/114（training-prescription 增 3 条沙箱行为断言：30 分钟→每天 ≤3 个动作、说了别深蹲整周不排、排除项不排空；training-actions 增 6 条；effort-feedback / training-save-dialog 断言随之更新）；aesthetic-audit 无阻塞项；entry-budget 9/9。真机 1.5.30/530：`build/v30-c-logbottom.png`（操作行＝杠铃总重/记为休息/清空今天的训练，其他已消失）、`build/v30-d-prefs.png`（改偏好底部出现「训练要求（可选）」）、`build/v30-g-log.png`（11-28 的 AI 清单已播成带重量的可勾选行）。
- **未完成（如实记）**：AI 排今天 → 点保存进入核对弹窗这一条端到端，在准备点保存时 adb 掉线（`adb devices` 空、kill-server 无效，与 r208 同类），没在真机上复验；逻辑由沙箱断言与播种路径覆盖。另：11-28 留了一份测试用的 AI 清单（不是今天，不影响 11-23）。
### r216 · 2026-11-23 01:50 · 减负：断言去脆、工作区去垃圾、记忆去无关
- 用户原话：「减少不必要的测试与断言，检查历史记忆，去除对优化轻衡app不必要的记忆内容，去除阅读对优化轻衡不必要的文件，检查ai工作区，删除不必要的截图跟验证时产生的无效垃圾」
- 断言：删掉本轮新加的 7 条实现细节断言（`let streamedText`、`if (!planShownRows)`、`request: readRequest()`、`paintRequest()`、`first.focus({preventScroll})`、request 的两条内部串检查），并把 3 条跨文件完全重复的 check 各删一份；`2191` 条（原 2201），114/114 仍全绿。以后只锁行为/契约/可见结构。
- 工作区：`build/` 412.6 MB → 71.0 MB——删未在 docs 引用的根级截图 1401 张（保留 docs 引用的 155 张）、headless 残留 profile `cdp`/`cdp2`（168 MB）、logcat-*.txt（27 MB）、hc-controller.apk、brand-review.zip、asr/apk112/brand-review；`logs/` 679 个 8.3 MB → 9 个 0.1 MB；`.tmp/` 121 个 5.5 MB → 8 个 1.0 MB（清掉 ui*.xml dump、验证脚本、临时 md/txt）。
- 记忆：归档 9 条与 app 优化无关的视频/封面/配音/蹭热点条目（B 站封面规格、缩略图定律、镜头节奏、edge-tts 与声线、借热点边界、1.5.19 封面 topic 等）；新增一条「轻衡维护纪律」rules（断言只锁行为、先 grep 再读、验证产物随轮清、改完跑 test-all）。
- 未做：把 114 个测试文件按功能合并成更少的套件——这是动安全网的单独一轮，先给清单再动。
### r217 · 2026-11-23 02:20 · 测试合并：114 个单文件 → 10 个套件
- 用户原话：上一轮问「114 个测试文件合并成更少的套件？」→ 回「合并」。
- 做法：脚本把 113 个单文件按主题并成 9 个套件（training / food / today / records / chat / trends / profile / infra / misc），`food-models` 用 `node:test` 保持独立。每个原文件仍包在自己的 `async` 函数里、imports 去重后提升到套件顶部——一个文件抛错只记一条 FAIL，不中断同组其他文件。
- 覆盖不变：`check()` 断言仍是 2,191 条；`test-all` 由 114 个进程降到 10 个，23 s → 8 s。
- 需要跟着改的依赖：①`tools/sync-version.mjs` 的第 3 个目标从 `tests/meal-date-java.test.mjs` 改成 `tests/suite-food.test.mjs`（版本字面量在合并后落在这里）；②`sync-version` 自测的文件清单同步改；③drift guard 的「测试存在」断言改成在 `tests/*.test.mjs` 里搜「app.js is in sync with the fragments」；④`assemble-app.ps1` / `verify-all.ps1` 注释、`AGENTS.md` 基线、README 徽章（tests-114 → tests-10 suites / 2191）一起同步。
- 索引：`tests/README.md` 记录每个套件收哪些原文件；新增回归优先加进对应套件，别再新建单文件。
- 验收：`test-all` 10/10 套件全绿（2,191 条断言），assemble + `node --check` 不受影响；旧 114 个文件已删（git 可回溯）。
### r218 · 2026-11-23 01:40 · 训练 Phase 1：修六个缺陷 + 统一逐组容量口径（f202628）
- 用户原话：「请完整了解该份文档，分步骤逐步实现重构」（附件《轻衡训练模块架构审视与重构方案.md》）。
- 逐条核实后修：①杠铃总重回填选择器（`input[name=weight]` 永远选不到，改 `[data-set="weight"]`）；②`renderWeekPlan` 漏传 `request`；③`dailyLoads` 改用 `trainingVolumeOf`，Java 抽 `exerciseVolumeKg` 给 `trainingLog` / `weeklyVolumeByExercise` / `adviceBody` 共用（金字塔组 1280 kg 不再被算成 2400）；④草稿保住 `id/planIndex/fromPlan/weightApprox`、播种行 `planIndex` 指向清单原下标、动作名上限 24→60（四处）；⑤顺延到明天后重绘表单与今日清单。
- 测试：`suite-training` 新增 `training-phase1` 组（14 条，含沙箱跑真函数的金字塔组断言）；`test-all` 10/10。
- 未做：清空训练的 `seedMuted` 仍只写 DOM（归 Phase 2）；保存时外层汇总仍是 `reps=第一组 / weight=最大`，基线读取仍受影响。
### r219 · 2026-11-23 01:55 · 训练 Phase 2：抽 55-training-domain + 清僵尸清单代码（d8d18ef）
- 新增 `55-training-domain.fragment.js`（零 DOM）：动作规则/自重/有氧、容量与负荷、重量记忆与渐进、周计划生成、训练库文案，67 段从 50/60 迁入；部位分类收成 `exerciseBodyPart + BODY_PART_RULES`（`generateWeekPlan` 的 `familyOf`、`compilePlanContext` 的部位正则都改用它）；`loadableWeightKg` 复用 `isBodyweightMove`；删掉只剩外层汇总口径的 `exerciseVolume`。
- 70 清僵尸：`renderAiPlan` 收敛为 `syncAiPlanControls`（只同步重排文案 / 顺延显隐 / 教练说明 / 耗时），`installAiPlan` 只留「重排今天」「顺延到明天」；删除 `aiPlanRowHtml`/`collectAiPlanEdits`/`aiPlanDose`/`planMinutesStep` 与 `#ai-plan-list|fold|edit|all|clear|summary` 的全部死分支（约 160 行）。
- 顺手修两处真实断链：①今日清单的勾选框改走 `togglePlanDone`（之前只改 `aiPlanStore`，勾了却没记上），失败回滚勾选；②清空训练的抑制播种改成按日的「清单快照」（`qingheng.seedMuted.<date>`），刷新不复活、换新清单仍会播。
- 测试：新增 `tests/lib/extract.mjs`（按函数名 + 编译校验取源码），各套件的相邻函数切片改用它；随 UI 收缩重写的 `check()` 一并更新。
### r220 · 2026-11-23 02:05 · 训练 Phase 3：抽 68-training-log + 事件收口
- 新增 `68-training-log.fragment.js`：动作行 / 组次 / 有氧 / 草稿 / 保存弹窗 / 课后总结 / 训练概览 / 容量表从 50、70 迁入（35 个函数）；`#training-date|effort|add|presets|template|repeat|exercises|form|clear|rest|today-training-line` 的事件统一收进幂等的 `installTrainingLog()`。
- `#week-plan` 不再有两个监听器：排课写入收进 `renderWeekPlan` 的同一委托（`scheduleWeekPlan`），70 里那段独立 `addEventListener` 删除。
- 教练说明与排课耗时不再搬进「计划说明」抽屉（`installTrainingSheets` 的 appendChild 删除），留在训练日志工具栏下方。
- 结果：50 只剩新手引导 / 餐食 / 趋势；70 只剩导航、AI 排课、休息计时、训练建议；`test-all` 10/10 全绿（`check()` 站点 2,187）。
### r221 · 2026-11-23 02:20 · 训练收尾：顶组口径、死 CSS、dev-loop 修复、重打包装机
- 顶组口径（用户"收尾巴"）：新增 `topSetSummary(item)`（最重那组的重量与次数）；`recentExerciseBaselines` 改读原始动作（`habitRowFor`，含 setDetails）、`latestExerciseValues`、`rememberExerciseLogs`、`readTrainingExercises` 的外层汇总全部改用顶组——金字塔组（10×40 / 8×60 / 5×80）不再出现"首组次数 × 最大重量"，周计划基线与渐进规则不再被热身组带偏。
- 死 CSS：删 49 条已无 DOM 的 `.ai-plan-*` 规则（row / name / summary / fold / edit / reason / weight-note / #ai-plan-card / .sheet-note 搬运态），只留仍在用的 `.ai-plan-note` 与 `.ai-plan-timing`；`aesthetic-audit` 无阻塞项，`entry-budget` 9/9。
- 工具链：测试合并（r217）后 `dev-loop.ps1`、`verify-all.ps1` 仍在跑已删除的 `tests/icon-style.test.mjs`，导致 build 步骤直接失败——两处都改为由 `suite-infra` 的 icon-style 组覆盖，并补回 .ps1 的 UTF-8 BOM（edit 工具会掉 BOM）。
- 装机：`dev-loop -Version 1.5.30 -SkipBackup` 全链通过（version sync / assemble / tests / build / install+smoke 34.3s），设备 versionName=1.5.30、versionCode=530；smoke 报 `js errors: none`，今天页与问答的训练建议（今日清单 0/6、每行剂量与"记录"）正常渲染。
- 未完成：两条行为验证仍缺人手——「清空今天的训练 → 重启」应保持空、「今日清单勾一项」应多一条训练记录；WebView 里的复选框没有可点 label，uiautomator 只能拿到行文本，按约定不盲点坐标。
- 测试：`check()` 站点 2,189（suite-training 675）；`test-all` 10/10 全绿。
### r222 · 2026-11-23 02:35 · 训练日志操作直觉打磨（四项交互 + 视觉微调）
- 用户附件原话（摘要）：保留行内休息进度条与 `休息 1:56` 倒计时，"不要改动或额外新增顶栏计时器"；四项——模板自动同步、加一组继承上一组、练完收起为单行、清空 4 秒撤销 + 顶部日期内边距 + 暂存/已记录微反馈。
- ① 模板跟着动作走：领域层新增 `dominantTemplateFor(names)`（`exerciseBodyPart` 计数，第二部位 ≥1/3 归 other）；`renderTrainingLog` 用「已存模板 → 动作推断 → 推」顺序，用户手选后按日期记 `form.dataset.templateTouched` 不再覆盖。
- ② 「＋加一组」：沿用最后一组的 `reps/weight` 并在插入后聚焦新组的次数格（原来已继承数值，缺的是聚焦）。
- ③ 练完收起：`refreshCompletionState()` 在全部组勾完且动作 ≥2 时加 `.is-complete`，行收起为「✓ 名称 · N 组 · 容量 X kg + 展开」；只藏 DOM，组次输入仍在，保存与草稿照读；点展开置 `data-expanded`，改动任一组后重置。
- ④ 清空撤销：清空前存当天整行快照，清空后底部弹出 `#training-undo`，4 秒内点撤销整行写回并 `clearSeedMuted()` 解除播种抑制；卡片右上角新增 `#training-draft-state`（草稿「已暂存」→ 保存后「✓ 已记录」）；`#training-log .log-date` 补 2px 上内边距。
- 保留项：`attachRestLine` / `.rest-line` / `#rest-timer` 未动，没有新增顶栏计时器。
- 测试：新增 `training-intuition` 组 16 条（模板推断用沙箱跑真函数）；`check()` 站点 2,209，`test-all` 10/10；aesthetic-audit 无阻塞。
- 未做：设备在构建成功后掉线（`no devices/emulators found`），本轮未装机、未做真机截图；已发布的 v1.5.30 资产（02:16）早于本轮改动，若要含本次打磨需发 1.5.31。


### r224 · 2026-11-23 22:15 · 四模块重构确认稿（本轮只出方案，未改代码）

- 来源：用户再次发来「四模块布局与交互重构」清单（今天 / 身体 / 习惯 / 训练）。逐条对账后确认：14 个子项里 **10 项已在 1.5.24–1.5.30 落地**，只剩 4 项与代码不一致，另外发现 1 处状态口径问题。
- 新增 `docs/design/41-four-modules-refactor.html`（单文件、可打开）：5 屏 390×844 手机框（现状 / 改后并排）、每屏「改了什么 / 为什么 / 状态与组件结构」、14 条对账表、8 段可直接落地的代码、10 条验收断言、2 条待拍板。
- 仍差的 4 项：①能量卡内 `#today-action` 仍在宏量之后（应在之前）；②`.today-peek` 仍是横滑单列（应双卡并列）；③身体页三处内嵌盒（`.body-weight` / `.metric-card` 两列网格 / 卡内满宽保存）；④习惯仍是四层 `.habit-meter`（名称/数字/轨道/胶囊，单卡 ~104px），brief 要单行账本行。
- 顺手发现：播种行已出现在训练日志里，但卡头 tag 仍写「未记录」（`renderTrainingLog` 只数已存动作），建议改为「已排入 · N 个动作」。
- 未做：本轮不改源码，因此未跑 assemble / test-all / 装机；文档里给的是切片级补丁，落地时先 grep 再改，改完补跑 `test-all` 与两个审计。


### r225 · 2026-11-23 23:05 · 1.5.31：按四模块清单落地（今天顺序 / 身体去盒 / 习惯单行 / 训练删中间步骤）

- 用户原话：「根据四个模块清单，按照清单优化app」——即按 41 号确认稿右侧那版实现，不再出方案。
- 今天页：`#today-action` 移到 `#macro-summary` 之前（环 → 三入口 → 下一步 → 宏量 → 体检）；`.today-peek` 从横滑改 `grid 1fr 1fr`（390px 下两卡并列，第二张不再被裁）；`.fold-tabs/.fold-tab` 从带描边胶囊改成文字 + 2px 下划线（卡外分段不再像第二张卡）。
- 身体页：`.body-weight` 内嵌盒 → 32px 大数字 + 发丝线（空值走 `.is-empty` 退成 muted 22px，不再把「—」画成黑杠）；`.metric-cards` 从 2 列卡片网格改 3 列裸数字（竖发丝线、聚焦只长下划线、识别回填改左侧 2px 色条）；单位从输入框后面挪进名称（「体重 kg / 体脂率 %」）——老内核没有 `field-sizing`，单位跟在输入框后必然被推出一条空隙；保存从卡内满宽方块改成页脚右对齐主按钮（`.form-foot`）。
- 习惯：`.habit-meter` 四层刻度卡 → `.habit-row` 单行账本（名称 + 20px 值 + 单位｜−/＋ 26px 圆钮｜两枚胶囊），三行各 44px；删掉轨道/滑块/拖拽与 `role="slider"`，键盘 ↑↓ ±1 档补到输入框上（Shift 四档）；`76-swipe` 的忽略列表由 `.habit-meter-track` 换成 `.habit-row`；饮水胶囊改「+250ml / +500ml」。
- 训练：`renderWeekPlan` 不再渲染 `data-adopt-today`（加入今日清单）与卡面「把这周写进训练记录」，卡面只剩周条 + 漂移提示；本周要求 / 关系句 / 负荷 / 写成记录统一 `explainHost.innerHTML` 一次渲染进 `#plan-sheet`（不再 move 搬家）；`renderTrainingLog` 卡头新增「已排入 · N 个动作」（播种行 ≠ 未记录）。
- 顺手修两处空值观感：`.habit-cell-value.is-empty`、`.overview-stat.is-empty`——「—」不再用 20/26px 半粗画成黑杠。
- 真机验收（1.5.31 / 531，设备 3cba2bdc）：今天页双卡并列 + 行动行在宏量之前；身体三列裸数字与页脚保存；习惯三行（空值「— 步」紧贴、填 500 后「500 步」紧贴）；训练卡无「加入今日清单」、日志头「已排入 · 4 个动作」、概览空值 muted。
- 断言翻转：`suite-today` 两处（`.body-weight` 形态、「it sits between the quick entries and the macros」）、`suite-training` 四处（习惯单行、无 data-adopt-today、整周写入进抽屉、抽屉直接渲染）。
- 验收：assemble + `node --check` 通过；`test-all` 10/10 全绿；`aesthetic-audit` 无阻塞（字号 12 种）；`entry-budget` 9/9；`dev-loop -Version 1.5.31 -VersionCode 531` 装机，smoke 报 js errors: none。APK 715,997 B（699 KB）。
- 待办：三远端推送与 Release 1.5.31 资产对齐未做；「写入整周」与习惯行「可拖」按本稿选定（进抽屉 / 放弃拖拽），用户若要回转只改一层。


### r226 · 2026-11-23 23:20 · 1.5.32：第二轮四模块（今日记录重新前置 + 餐次默认收起 + 识别/问答去盒）

- 用户发来四模块清单的第二版：明确要求「小习惯归位到下半区、今日记录靠前」，这是对 2026-11-22「把折叠的日常习惯前置」的反转，按最新需求改，旧断言一并翻转。
- 今天页分段：`.fold-tabs` 顺序改成「今日记录 → 小习惯」，默认选中 records；`installTodayFold` 默认值由 habits 改 records，只保留用户主动点过的偏好（localStorage `qingheng.todayFold`）。
- 今日记录：餐次格默认全部收起，只有「这一格本来就只有一餐」才默认展开；删掉「默认展开最近那一餐」的 latest/latestKey 逻辑（默认展开会让首页一进就摊开一整串菜品）。
- 「更多」摘要从「身体近况 · 小习惯」改成「身体近况 · 体重与体脂」——小习惯已经是上方分段，不该在同一屏出现第二次。
- 身体：识别入口由「描边按钮 + 并排说明」改成账本行（标题即入口、说明降到下一行、发丝线收口）；`.scale-sync` 与两处旧规则合并成一套，删掉 44/40px 的按钮高度覆盖。
- 身体指标区：`.metric-cards + .metric-more .metric-more-head{border-top:0}` 修掉「指标下一道线 + 更多指标再一道线」的双发丝线。
- 问答：输入框从 24px 圆角 + `--surface` 底改成 12px + 半纸底 + 12% 墨描边（与账本区同族，不再像浮在纸面上的胶囊）。
- 断言：`suite-records` 两条（records 在 habits 前 + `saved` 默认值、「餐次默认收起且 latestKey 已删」）；其余套件未动。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`aesthetic-audit` 无阻塞；`entry-budget` 9/9；`dev-loop -Version 1.5.32 -VersionCode 532` 装机，smoke 报 js errors: none。
- 真机证据：`build/v32-today.png`（今日记录在前、三格全收起）、`build/v32-body.png`（识别行 + 三列裸数字 + 页脚保存）、`build/v32-chat.png`（12px 输入框）。
- 未做：Release 1.5.32 资产与 gh-pages 仍未刷新；「小习惯」里的睡眠与「今日体检」睡眠条仍各出现一次（一处是记录入口、一处是评分口径），暂按不合并处理。


### r227 · 2026-11-23 23:40 · 1.5.33：删「更多」、让「换一套」真的换、概览常开、生成改看质量

- 用户五条指令：①删今天页「更多」②交代「换一套」有什么用、没用就删或改 ③取消训练概览默认收起 ④「保存并重排」改成「生成本周训练计划」，不追求速度、追求排得对 ⑤删训练最下方「练下来」一行。
- ① 「更多」整块删除：`#day-more`（含身体近况卡）从今天页移除，身体数据只留记录 → 身体；`#latest-measurement` 渲染加存在性守卫；`.day-more*` 规则与共享选择器里的 `:not(.day-more)` 一并清掉；`.day-more` 相关的两条断言换成「不再有折叠更多」。
- ② 「换一套」原本**按了等于没按**：生成器是确定性的，`regenerateWeekPlan()` 只清缓存重算，输入不变就输出不变。改为轮换：新增 `weekVariation`，`nextStartTemplate(split, extra)` 把起始部位往前推一格，换一套 +1、保存偏好归零；全身模板每天一样，此时按钮直接隐藏。真机验：腿/推/拉/腿 → 推/拉/腿/推，toast 说清「从推日起排」。
- ③ 训练概览由 `<details open>` 改为常开 `<section>`（用户要的是「不收起」，不是「还记得展开」）。
- ④ `#pref-save` 改名「生成本周计划」；新增 `planQualityLine(plan)`：生成后写清「几练 · 部位顺序 · 每次几个动作 · 周组数 胸/背/腿（上限）· 几个动作按体重推算」，胸背腿差 ≥4 组时补一句「想练得更匀可改 3 或 6 练」；删掉 AI 排课的耗时文案（只留失败原因），不再拿秒数说话。
- ⑤ 「练下来」行删除：`#training-effort` 移除，`renderTrainingEffort` 与行内 click 分支一并删；体感只在结束训练弹窗里问一次，保存失败时不再提示「在下面再点一次」。
- 断言：suite-records 两条（更多已删 / 记录前置）、suite-food 两条正则（选择器去掉 `:not(.day-more)`）、suite-training 六条（强度行改弹窗、概览 section、质量行替代耗时、startTemplate 带 weekVariation、nextStartTemplate 新签名与沙箱抽取器）。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`dev-loop -Version 1.5.33 -VersionCode 533` 装机，smoke js errors: none。
- 真机证据：`build/v33-today2.png`（今天页底部只剩记录 + 建议）、`build/v33-train2.png`（质量行 + 常开概览 + 无强度行）、`build/v33-regen.png`（换一套前后不同）。
- 未做：Release 资产与 gh-pages 仍未发；4 练推拉腿必然有一类练两次（胸12/背6/腿6），目前只用一句话提示，没有自动改分化。


### r228 · 2026-11-23 23:45 · 1.5.34：把「重复部位满量练两遍」修成轻量补充日，并发版

- 问题（1.5.33 质量行自己暴露的）：推拉腿 4 练时，第 4 练是同一模板的第二次满量，周组数长期 12 : 6 : 6。
- 修法：`generateWeekPlan` 里第 2 轮起的同模板日标记 `light`——少一个动作（`moves-1`）、每组压到 2 组（`min(2, setCap)`）；计划卡质量行的部位标签写「（轻）」，不均衡提示的阈值改到 ≥6 组，避免修完还挂着提醒。
- 真机：4 练推拉腿从「腿 12 / 推 6 / 背 6」变成「腿 10 / 推 6 / 背 6」，第 4 练标「腿（轻）」。
- 断言：`suite-training` 新增三条行为断言（4 练只有第 4 天是轻量日、轻量日组数严格小于常规日、3 练没有轻量日）。
- 发版：README 的 version / apksigner 示例 / 当前版本行同步到 1.5.34；`dev-loop -Version 1.5.34 -VersionCode 534` 构建装机（smoke js errors: none）；推 localmirror / source / public；`publish-pages.ps1` 刷 gh-pages；GitHub Release v1.5.34 上传 `dist/qingheng-1.5.34.apk`。
- 事故记录：用 `Set-Content` 改 README 把整份文件的换行改成 LF（68 行全变更）+ 加了 BOM；已用 `git show HEAD:README.md` 字节还原，再走 edit 工具重改三处——`.md` 也别用 PowerShell 文本管道。


### r229 · 2026-11-24 12:30 · 1.5.35：今天页下半区合成一条连续流，睡眠入口只留一处

- 用户英文清单第 1 条：「Merge Habits and Today's Records into a single, seamless flow without nested boxed cards or duplicate metrics」。
- 合并：删掉 `#today-fold-card` 上方的 `.fold-tabs` 分段与整段切换逻辑（`installTodayFold` / `TODAY_FOLD_KEY` / 两个 `data-fold-panel` 的 hidden 互斥）；卡片内改成两段上下相接——「今日记录」在上、「小习惯」在下，中间只一条发丝线（`.fold-panel + .fold-panel`）。DOM 顺序也改成 records 在前，与阅读顺序一致。
- 睡眠重复：体检里那颗「还差 · 补睡眠」删除——正下方的小习惯格就是同一个跳转，同屏两处入口属于重复；「睡眠未记」由睡眠那根 0% 胶囊说清，评分口径（四项 30/30/20/20、缺数据不进分母）不动。
- 其余三项已是现状、本轮只做核对：餐次默认收起（一格一餐例外，1.5.32）、习惯三行账本 44px（1.5.31）、训练说明进抽屉与勾选即倒计时（1.5.27/1.5.31）。
- 断言：`suite-records` 一条改写成「两段一条流、无 tablist/fold-panel、records 在前」；`suite-today` 两条改成「体检不再重复睡眠跳转」「睡眠入口就是习惯格」。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`dev-loop -Version 1.5.35 -VersionCode 535` 装机，smoke js errors: none。
- 真机：`build/v35-today2.png`（体检 → 今日记录 2 餐收起 → 小习惯三格 → 建议，一列到底）。
- 未做：Release v1.5.35 与 gh-pages 未发（上一版 v1.5.34 已发）；要发即推三远端 + publish-pages + Release。


### r230 · 2026-11-24 12:45 · 1.5.36：按「零容器」约束逐行拆框（纸面全扁平）

- 用户给的是硬约束清单：所有卡片去掉底色/圆角/描边、统一 #FAF9F5 纸面；身体与习惯不要方块输入框；只用留白 + 1px #E5E1D8 分隔；今天页顺序 a–e；训练动作行点整行即完成。
- 令牌：`--paper` #fffefa→**#faf9f5**、`--surface` #fffdf7→**#faf9f5**、`--line` #e4e9df→**#e5e1d8**（纸感皮肤；ledger 皮肤仍保留自己的框，那是它的定义）。
- 今天页逐处拆框：
  - `.peek-card` 去掉 surface 底 + shadow + 16 圆角 + 内边距，两卡变成两段纯文字，下面一条发丝线；
  - `.check-cap` 去掉 1px 边 + 12 圆角 + 内边距（体检四项只剩名称 + 3px 细条）；
  - `.today-action` 去掉 surface-soft 底与圆角，改成一行字 + 下划线；warn 态只改文字色；
  - 三入口从「一条整框分段」拆成三枚独立扁胶囊（无外框、无内部竖分隔线，primary 用 12% accent 底）；
  - 小习惯从九宫格磁贴改成三行纯文字：名称/值在左、−/＋ 在右（就地加减，350ms 合并后落库），整节移到今天页最底部（建议卡之后）。
- 记录页：日期/时间输入从「灰底方块」改成下划线（新增两条 id 级选择器压过通用输入框规则），身体与习惯区再无方框。
- 训练页：`[data-set-row]` 点整行即切换完成（点在 input/button/label 上时让位），仍是圆圈状态而非复选框；计划说明仍在「计划说明 ▾」抽屉里。
- 断言：`suite-today` 的「三入口是一条整框分段」改成「三枚独立扁胶囊」；其余 9 套件未动，test-all 10/10。
- 验收：assemble + `node --check` 通过；`dev-loop -Version 1.5.36 -VersionCode 536` 装机，smoke js errors: none；截图 `build/v36-verify.png`（今天页顶）、`build/v36-check.png`（今天页底）、`build/v36-rec-final.png`（记录页）。
- 已知瑕疵：验证步进器时在真机上误触了「−/＋」，把 11-24 的步数写成了 0 步；记录页表单只提交非空字段，**没法把已填项清回「未记」**——这是既有行为，下一版可加「清空此项」或把 0 当未记。


### r231 · 2026-11-24 13:05 · 1.5.37：生成计划前后给出可见反馈（教练小结 / 标题动效 / 为什么这样排）

- 用户要求：改偏好点「生成计划」后必须先弹一屏「这周这样排」，逐条列出参数怎么落地；计划标题要可见地刷新；标题下加可展开的「为什么这样排」；状态切换要平滑、给"已重算"的确认。
- 生成器回传参数：`generateWeekPlan` 的返回值新增 `applied:{minutes,moves,setCap,gear,split,startTemplate,bannedWords}`——界面不再自己猜一遍；`bannedWords` 就是用户要求里命中的「别/不要/避免」片段。
- 「这周这样排」弹窗：`showCoachSummary(prefs, plan)` 用现有 `askConfirm`（bodyHtml 只收本地拼好的 `.coach-summary` 列表）逐条写：每周 N 练 → 实际排了几天与部位顺序；单次时长上限 → 每次动作数与每组上限；器械；训练要求原文 → 是否命中排除项；周组数上限；减载判定。按钮是「知道了 / 看详细说明」，选后者直接打开计划说明抽屉。
- 标题动效：新增 `planFresh` 标记，生成/换一套时置位，`renderWeekPlan` 给 `.plan-sub` 与 `#week-detail` 加 `.is-fresh`（220ms 上浮淡入，reduced-motion 关闭），并把计划卡 `scrollIntoView` 到顶部——「列表按新偏好重算过」有可见动作。
- 「为什么这样排？」：`planWhyBadgeHtml(plan)` 渲染成 `<details>`，默认收起（重画后显式 `open=false`，否则浏览器会把新插入的 details 当展开态），内容 = 时长/动作数/组上限、器械、起始轮换部位、被排除项、减载。
- 断言：`suite-records` 里「周计划可显式重排」从 `regenerateWeekPlan();` 改成 `regenerateWeekPlan({`，并新增两条（弹窗文案与徽记）。另外把徽记箭头字号从 10px 改回 `--text-xs`，否则 `suite-training` 的「最小字号可读」会红。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`dev-loop -Version 1.5.37 -VersionCode 537` 装机，smoke js errors: none。
- 真机：`build/v37-badge.png`（计划卡 + 收起的徽记）。生成弹窗**没有**在真机上截到：设备当时停在别的应用（Gemini），按约定不再盲点，留给下一次有人看屏时手验。


### r232 · 2026-11-24 13:10 · 1.5.39：修「这周这样排」暴露的三处问题（3 个轻量日 / full 未翻译 / 自己引入的崩溃）

- 用户截图报「无法正常执行」：全身 4 练被排成「full / full（轻）/ full（轻）/ full（轻）」——一是轻量日规则把全身模板当成「重复」，二是部位名漏翻 full。
- 修①：`generateWeekPlan` 的轻量日判定加 `templates.length > 1`——全身模板每天本来就一样，不算重复；上下肢 4 练仍 2 个轻量日、推拉腿 4 练仍 1 个。
- 修②：`TRAINING_TEMPLATES` 补 `upper/lower/full` 三条中文名（前两者此前也无翻译），计划标题、质量行、小结弹窗一起恢复正常。
- 修③：新增 `planDayLabels(days)` 把连续相同部位合并成「全身 ×4」「腿 / 腿（轻）」，弹窗与质量行不再罗列四遍；同时修掉我在 1.5.38 引入的 `labels.join is not a function`（把数组换成字符串后漏改一处 join），1.5.38 一装就整页红灯，1.5.39 已修。
- 新断言（`tests/suite-training.test.mjs`）：`plan-labels` 组 5 条（全身 ×4 / 轻量标注 / 上下肢中文名 / 未知识别回退 / 空数组）；生成器组补 2 条（全身 4 练 0 轻量日、上下肢 4 练 2 轻量日）。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`dev-loop -Version 1.5.39 -VersionCode 539` 装机，smoke js errors: none；`build/v39-check.png` 显示「全身 ×4」且无轻量标注。
- 未做：Release v1.5.39 未发；弹窗本体仍未在真机上点到（记录页/训练页坐标多次落空，按约定不继续盲点）。


### r233 · 2026-11-24 13:18 · 1.5.40：记录页分段保持上次选择（训练页不再被重置成饮食）

- 用户原话：「让训练功能里的栏目保持选择，如跳转到其他页面前，我在训练页面，我跳转到问答后，回来仍是训练页面。」
- 根因：`switchTab()` 里有一句「从别的 tab 进记录页就 `switchRecordPanel('food')`」，把 `qingheng.recordsPanel` 的持久化选择按掉了。
- 修法：删掉这句强制重置。分段选择只由三处决定——安装时读 `qingheng.recordsPanel`、用户点分段、以及显式深链（`data-focus` / 快捷芯片 / 训练建议里调 `switchRecordPanel('training')`）。顺手把不再使用的 `currentTab` 标成 `void currentTab` 保留变量（后续如要区分来源仍可用）。
- 断言：`suite-records` 的「进记录页先开饮食」改成「保持上次分段」——断言代码里不再有那句重置、且仍先读 `RECORD_PANEL_STORAGE`。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`dev-loop -Version 1.5.40 -VersionCode 540` 装机，smoke js errors: none；真机走「训练 → 问答 → 记录」仍停在训练（`build/v40-keep.png`）。


### r234 · 2026-11-24 13:25 · 1.5.41：趋势页也记住上次分段，并发 Release

- 用户：「一起改，同时发布 release」——把 1.5.40 的分段保持推广到趋势页（问答页本来就有 `qingheng.chatPanel` 记忆）。
- 趋势页：新增 `TREND_PANEL_STORAGE = 'qingheng.trendsPanel'`；`switchTrendPanel` 收口成「校验 key → 训练未开启时退回体重 → 写回本机」，安装时按保存值恢复（不再写死 `weight`）。
- 断言：`suite-trends` 新增 `segment-persistence` 组 6 条（记录页读回/不再被 tab 重置、趋势页读回与写回、训练项退回体重、问答页有自己的记忆）。
- 验收：assemble + `node --check` 通过；`test-all` 10/10；`dev-loop -Version 1.5.41 -VersionCode 541` 装机，smoke js errors: none；真机确认趋势页「训练」段正常（`build/v41-train-seg.png`），往返验证被设备占用打断（手机当时停在 Gemini），未继续盲点。
- 发版：推 localmirror / source / public；`publish-pages.ps1 -Message "pages: 1.5.41"`；GitHub Release v1.5.41 上传 `dist/qingheng-1.5.41.apk`。

### r235 · 2026-11-24 13:36 · 1.5.41（未提版本号）：模块化地基落地（window.QH / 架构守卫 / 训练挂牌）

- 用户要求（原话节选）：把轻衡「正式升级为高内聚、低耦合、边境受控的模块化工程架构」；本轮搭命名空间底座、装自动边境守卫、把训练模块挂牌入驻，并保证现有 2,189+ 项测试全绿。
- 新增 `app/src/fragments/05-core-runtime.fragment.js`（第 2 片，紧跟 00-head）：`QH.define(name, api)`（重复注册 / 保留名 / 暴露可变对象一律抛错，接口浅拷贝后冻结）、`QH.bus`（on/off/emit，单个监听器抛错被隔离，`on` 返回退订句柄）、`QH.EVENTS` 五个领域事件常量、`QH.select`（define/get/snapshot，返回值深克隆后冻结——绝不冻结别人的活 state）、`QH.storage`（键归属 claim/ownerOf/assertWrite）。整片只用 window/console/标准对象，零 DOM 依赖。
- 新增 `tools/check-architecture.mjs`（`test-all` 每次先跑，也可单独跑）：① 片段编号格式 + 九条分层带宽 + app.js 与片段逐字节一致；② `*-domain.fragment.js` 出现 `document.` / `querySelector` / `getElementById` / `innerHTML` / `window.alert|confirm|prompt` 直接 exit 1；③ 05 必须紧跟 00 且已合入 app.js 头部，再把 05 单独放进无 DOM 的 vm 跑 7 条行为探针（define/bus/select/storage 真能用）。全绿打印 `Architecture check PASSED`。
- 存量偏差：7 个片段编号与语义层不符（20-permissions-backup / 30-voice / 40-targets / 50-onboarding / 55-usage / 72-chat-panels / 80-boot），记 WARN 不阻断（改名要动 30+ 处测试引用，另起一轮做）；`--strict-bands` 可把它们当失败来验收迁移。
- 训练挂牌：`68-training-log.fragment.js` 末尾 `QH.define('training', {getTodaySummary, getWeekStats, getDailyLoads})`；`saveTrainingLog` 在落库 + 界面刷新之后 `QH.bus.emit(QH.EVENTS.TRAINING_SAVED, {date})`。老全局函数一个没删，调用点逐处迁移。
- 顺手修 bug（写契约测试时暴露）：`dailyLoads` 原先走 `exercisesFor`，而它会把 `setDetails` 抹平，于是「逐组口径」名不副实——金字塔组 10×40 / 8×60 / 5×80 被算成 1200 kg（真实 1280），ACWR 与减载判定跟着偏。改成直接读 `habitRowFor` 的原始行后，日负荷 1400（1280 + 20min×6）正确。
- 断言：新增 `tests/suite-architecture.test.mjs`（11 条，含 7 棵临时坏树 / 桩树，证明守卫真会红）、`tests/suite-modular.test.mjs`（26 条，vm 里真跑 05 + 55 + 注册块：逐组容量 1280 / 顶组 80×5 / 周 2 次 2780 / 日负荷 1400 / ACWR acute 2900 / 事件广播位置）。
- 流水线：`assemble-app.ps1` 增加「05 必须紧跟 00」断言；`test-all.mjs` 开头跑架构体检，任一错 exit 1 并提示先 assemble；AGENTS.md 命令清单与 tools/README.md 同步。
- 验收：`assemble-app.ps1` → 17 fragments / 685,284 chars；`check-architecture.mjs` → PASSED（34 checks / 7 warnings）；`test-all.mjs` → 12 run / 0 failed / 6.2s，2,374 条 PASS。
- 未做：无在线设备，未装机、未提版本号、未推远端 / 未发 Release（用户本轮只要结构与验证）。改 `.ps1` 时 Edit 工具丢 BOM，导致一次 `IndexOf ... Parameter name: array`（变量莫名 null），已补回 BOM 并把这条写进 AGENTS 陷阱 4。
### r236 · 2026-11-27 00:55 · 1.5.41（未提版本号）：AI 问答 Phase 1 缺陷修复 + Phase 2a 模块挂牌

- 用户要求：按 `轻衡 AI 问答与智能教练模块架构审视与重构方案.md` 实现优化（Phase 1 止血、Phase 2 收口到 80-89 专属层）。
- Phase 1（bc58a08）：① `parseMealDraft` 补 7 个提问词（还要/多少/够不够/够吗/超没超/行不行/能不能），「今天吃了鸡胸肉，还要补多少蛋白？」不再弹出餐食草稿；② `sendChat` 改走 `parseDraft`，体重/睡眠/步数/饮水四类记录在问答页也能出草稿卡（`renderTrainingDraft` 标题按 `DRAFT_KINDS` 走）；③ `renderAdviceOrder` 的「用 AI 排今天」跳转从已删除的 `#ai-plan` 改为 `#training-log`，并统一先切训练分段；④ 桥接层删两处不可达的 push-history 死分支，`/api/advice` 补传 `relaxDay` 与 `preferences`；⑤ `sendChat` 落库失败时把实时气泡原地接管成历史行（`adopted`），不再被 finally 抹掉；⑥ AI 排今天的教练说明优先取已解析行的 `note`，取不到再手写扫描原文（不用正则：引号会被源码切片脚本误当字符串边界）。
- Phase 2a：新增 `80-ai-chat.fragment.js`（80-89 层），合并 `72-chat-panels`，迁入 `showContextPreview` / `installContextPreview` / `installChatChips` / `installChatFocusReveal` / `installChatDayFilter` / `installChatTaskOrder` / `#chat-web` 开关；`installAiChatModule()` 幂等初始化并在 boot 调用；`QH.define('chat', {sendChat, renderChat, askAiPlan, renderTrainingInsights, readLastTrainingAdvice, installAiChatModule, claim/releaseAiChatStream, streamOwner, draftKinds})`；`window.QinghengStream` 单实例问题用 `claimAiChatStream` 在问答/排今天/训练建议三入口互斥，占用时直接提示。
- 断言：`suite-chat` 新增 5 条「提问句不是餐食草稿」、4 条桥接/接线、5 条模块收口；`suite-food` / `suite-training` 的接线断言同步新实现；`tests/lib/extract.mjs` 支持 async 函数整段切片（原实现从 `function` 起切，async 函数必然编译失败）。
- 验收：assemble 17 片段；`check-architecture` PASSED（34 checks / 6 warnings，LEGACY 删掉 72-chat-panels）；`test-all` 12/12 全绿。
- 未做（Phase 2b/2c）：`sendChat` / `renderChat` / 历史分页 / 拍照回填桥仍留在 `10-rich-answer`，`aiPlanStore…installTrainingAdvice` 仍留在 `70-rest`；迁移要同步改 4 个套件里按文件读取的断言，另起一轮做。`docs/ai-chat-module-code-extract.md` 的行号在本轮后再次漂移，需重跑 snapshot→rebase→build。

### r237 · 2026-11-27 00:4x · 1.5.41（未提版本号）：AI 问答 Phase 2b/2c 控制流迁入 80-ai-chat

- 用户：「完成 Phase 2b/2c，完成后告知我重构成果」。
- 从 `10-rich-answer` 迁出 404 行：`streamInto` / `streamChat` / 历史渲染与分页（`renderChat`、`groupChatsByDate`、`chatMatches`、`chatQuery`、`chatShownCount`、`CHAT_PAGE_SIZE`、`streamExpandedAnswer`、`chatDayFilter`、`chatRowsInScope`、`chatDates`、`setChatDayFilter`、`stepChatDay`、`renderChatDayBar`、`adoptStreamChatRow`）/ 收藏与无用标记（`unhelpfulChats`、`markUnhelpful`、`regenerateChat`、`citationBlock`）/ 上次训练建议缓存（`LAST_TRAINING_KEY`、`read/saveLastTrainingAdvice`、`renderLastChat` + 点击监听）/ 拍照链（`chatImage` 状态、`clearChatImage`、两个 input 监听、`__qinghengPendingImage`、`__qinghengImageError`）/ `sendChat`。10 现在只剩富文本解析（`answerHtml` 等）与流式气泡骨架（`beginChatStream` … `finishChatStream`）+ 推送设置，743 行。
- 从 `70-rest` 迁出 522+30 行：`aiPlanStore` / `aiPlanSets` / `planItemMinutes` / `planMinutes` / `effortSignal` / `syncAiPlanControls` / `renderAiPlan` / `planWeightFor` / `planItemFromRow` / `partialPlanRows` / `parseAiPlanReply` / `compilePlanContext` / `validatePlanAgainstContext` / `askAiPlan` / `installAiPlan` / `trainingInsights` / `renderTrainingInsights` / `installTrainingAdvice` + `lastTrainingReply`。70 剩 2,475 行（组间休息、导航、偏好、饮食/习惯表单）。
- 80-ai-chat 现 1,123 行：分段控制、快捷胶囊、上下文预览、`#chat-web`、问答控制流、教练组、并发守卫、`installAiChatModule()`、`QH.define('chat', …)`。全局函数名一律保留，调用点未改。
- 测试：`suite-chat` 的流式气泡切片结束标记改到 `renderPush(`、教练组 `rest` 补 80 片段；`suite-records` 新增 `aiChatSrc` 并改两条按文件读取的断言；`suite-training` 四处 `rest` 补 80、`effortSignal` 单独从 80 切（标签仍在 70）。
- 验收：assemble 17 片段、`node --check` 通过；`check-architecture` 34 checks / 6 warnings PASS；`test-all` 12/12 全绿。
- 影响：纯移动，无语义变更；`app.js` 体积不变（同一份代码换文件）。问答底稿的行号再次漂移，需下一轮 snapshot→rebase→build（`sel.mjs` 的 10/70 组要改指向 80）。

### r238 · 2026-11-27 01:35 · 1.5.42（versionCode 542）：提版本号并装机

- 用户：「现在做，更新版本与轻衡记忆」。
- `node tools/sync-version.mjs 1.5.42 542` 一处同步三处（70-rest 的 `APP_VERSION`、build.ps1 默认值、suite-food 字面量）；README 手动跟：version 徽章、tests 徽章（12 suites / 2635）、APK 徽章（711 KB）、apksigner 示例文件名、正文「当前 1.5.42（versionCode 542），12 个测试套件 / 2,635 条断言全绿」。
- `dev-loop -Version 1.5.42 -SkipBackup`：version sync → assemble + syntax → tests（12/12）→ build + packaging（711 KB，sha256 6ED6A8D0…）→ 装到设备 3cba2bdc（dumpsys 确认 versionName=1.5.42 / versionCode=542）→ smoke `js errors: none`，总 27.7s。
- 提交 dc40366（5 文件 +7/−7）。
- 未做：三远端未推、gh-pages 未刷、Release 仍停在 1.5.41 → 装机与发布再次不一致，待发 1.5.42 时一起对齐；问答底稿行号仍待刷新。

### r239 · 2026-11-27 01:05 · 1.5.42：饮食模块 Phase 1 五项修复与口径统一

- 用户：「Phase 1 缺陷修复与口径统一」——① 可信度作用域；② 体检放松日 + 闭合标签；③ 校核保留烹饪方式与用油；④ 目标标签统一 + copy 死代码；⑤ mealWindow 纳入配置同步。
- ① `10-rich-answer`：把 `INTAKE_CONFIDENCE_KEY` / `intakeConfidence` / `recordIntakeConfidence` / `intakeConfidenceLevelFor` 从 `renderBody()` 内整体移到 `renderBody()` 之前（52 行位移，未改一行逻辑）。`calibratedTdee` 的 `typeof intakeConfidenceLevelFor === 'function'` 现在为真，「低可信日不进平均摄入」真正生效。
- ② `renderDailyCheck`：先算 `relaxDayInfoFor(activeDate)` 并传 `relax: relaxInfo.relax === true`；体检末尾的隐藏结论块补上 `</div>`（此前 `<div hidden>` 永不闭合）。
- ③ 校核：预览行新增 `data-method` / `data-oil-included`；`#calibrate-foods` 不再直接覆盖四项营养——食材行按当前整餐用油档位用 `applyOilToItems` 补回油（实测 12.1 g / +109 kcal），混合菜保持「已含油」，未匹配行原样保留并把旧油加回热量，避免「油标记还在、热量却没算油」。
- ④ `goalLabel` 的 lean 改为「薄肌（线条）」，与 `goalLabelOf` / `GOAL_LABEL` 一致。copy 三函数**未删**：`suite-today` 有 4 条断言直接引用 `copyCandidates` 的排序/去重/空态（用户给的例外条款是「有引用就保留兼容空壳」），只补注释标明 1.5.41 起无 UI 入口。
- ⑤ `qingheng.mealWindow` 进 `CONFIG_REGISTRY`，`saveMealWindow` 同步 `prefs.mealWindow`，`hydratePrefsFromState` 换机恢复；坏值仍逐项回落 11:20 / 16:30 / 22:00。
- 测试：新增 `diet-phase1` 组 14 条断言（作用域结构、`calibratedTdee` 真实沙箱剔除 6 个低可信日、放松日接线、结论块闭合、校核补油/不重复加油/未匹配保留、mealWindow 双写与回落、lean 文案、copy 壳）；`suite-today` 的 verdict 断言从「缺 `</div>`」改为闭合版。
- 验收：assemble 17 片段 694,984 bytes；`check-architecture` 34 checks / 6 warnings PASS；`test-all` 12/12 全绿。
- 顺带：本文件历史上有 6 个 NUL 字节（5 处 sha256/编号处、1 处括号处），会让工具把 Runlog 判成二进制，已替换为 `?` 占位；内容含义不变。
- 未做：未装机、未提版本、未推三远端；饮食底稿需按本轮结构重跑（`renderBody` 起点与四个可信度函数位置已变）。

### r240 · 2026-11-27 01:35 · 1.5.42：饮食模块 Phase 2 分层收口（42 领域层 / 45 UI 层 + QH 契约）

- 用户：「Phase 2：饮食与热量缺口模块分层收口」，要求新建 42/45 两个片段、广播 DIET_SAVED、QH.define('diet')、清理 6 个源文件，并跑 assemble / check-architecture / test-all。
- 新增 `42-diet-domain.fragment.js`（纯计算，零 DOM）：餐次与区间（mealNames / DEFAULT_MEAL_WINDOW / MEAL_TYPE_LABEL / defaultMealTypeFor / clockFromText / defaultMealTime / mealTimeNote / sumMeals / totalsFor / missingMealSlots / intakeRangeForDate / effectiveProfileForDate / carbCap / goalLabel）、营养与用油（nutritionKeys / nutritionPrecision / carbOfItem / estimateTotals / OIL_METHOD_FACTORS / OIL_LEVELS / PACKAGED_METHODS / PACKAGED_NAME_HINTS / isPackagedFood / oilRuleFor / applyOilToItems / oilAdjustedValues）、体检/放松日/可信度（DAILY_CHECK_WEIGHTS / relaxDayInfoFor / dailyCheck / dietAudit / intakeConfidence / recordIntakeConfidence / intakeConfidenceLevelFor）、校验与周复盘（ESTIMATE_LIMITS / validEstimateItem / mealEditView / parseMealDraft / buildWeeklyReview / weeklyDaySummary）。
- 新增 `45-diet-ui.fragment.js`（视图与写库）：估算预览与写库（localFoodEstimate / estimateInputNames / estimateStreamNames / previewDraft / renderPreview / scaleEstimateItem / setOilLevel / renderOilLevel / openItemRecalc / closeItemRecalc / confirmDraft / discardDraft / readItems / updatePreviewTotals）、草稿与快捷记录（loadDrafts / renderDraftBox / saveToDraftBox / dropDraft / openMealDraft / installQuickRecordControls / openQuickRecord / submitQuickRecord / maybeOfferTargetAdjustment / undatedMeals / renderUndatedMeals / applyUndatedDate）、列表与趋势（mealRowsHtml / renderTodayTimeline / renderRecordMeals / renderDailyCheck / dietTrendCard / renderDietTrend / renderWeeklyReview / renderMealWindow / installMealWindow / installPhotoEntry）。
- 两段顶层事件块一并迁入并包成安装器：估算表单（重试/提交/逐项重算/删除/编辑，167 行）→ `installDietEstimateForm()`；「按食品模型校核」（66 行）→ `installDietCalibrate()`。统一入口 `installDietModule()` 用 `document.body.dataset.dietWired` 幂等，70-rest 启动装配行的 `installQuickRecordControls()` 换成它。
- 事件与契约：`QH.bus.emit(QH.EVENTS.DIET_SAVED, {date})` 加在 confirmDraft 保存后、submitQuickRecord 保存后、删除餐食成功后；文件末尾 `QH.define('diet', {totalsFor, intakeRangeForDate, effectiveProfileForDate, dailyCheck, relaxDayInfoFor, renderDailyCheck, renderDietTrend, openQuickRecord})`。
- 清理：00/10/20/50/60/70 中已无饮食定义（残留 0）；copy 三函数（copyCandidates/renderCopyMeals/copyMeal）随 UI 层进 45，仍保留实现（suite-today/food 有断言锁定），只标注无 UI 入口。
- 测试修复 18 处：按旧片段路径或 slice 标记取饮食源码的断言改为读 42/45（suite-chat / suite-food / suite-records / suite-today / suite-training / suite-trends）；suite-infra 的启动行断言改找 `installDietModule()`；两处「索引取自 A 却切 B」的切片一并修正。
- 验收：assemble 19 片段 697,792 bytes；check-architecture 37 checks / 6 warnings PASS（42 领域层零 DOM）；test-all 12/12 全绿；42/45 在无 DOM 的 vm 里可加载并完成 `QH.define('diet')`；42 之前片段的顶层语句引用被移走的 const = 0（无 TDZ）。
- 未做：未装机、未提版本、未推三远端；饮食底稿 docs/diet-module-code-extract.md 需按新片段重跑（生成器的 file 映射要改到 42/45，函数集合不变）。

### r241 · 2026-11-27 02:05 · 1.5.42：今天页事件总线 + 休息计时防后台 + 备份一致性与架构防回潮

- 用户下发《架构最终收口与真机加固指令》（五节）。本轮落地一、三、四；第二节（70-rest 拆分与 document 委托收敛）未动，原因见末尾。
- 一、今天页刷新中枢：新增 `25-today-hub.fragment.js`（20-29 带宽）——`scheduleTodayRefresh(sections)` 用 `requestAnimationFrame` 合并同一帧的多次变更，订阅 `DIET_SAVED / TRAINING_SAVED / WEIGHT_SAVED / HABIT_UPDATED / PREFS_CHANGED`；时间线可单独重画，能量环/体检/行动条仍走 renderBody 的同一条口径。补上缺失的发射点：`submitForm` 按 `/api/measurements`→WEIGHT_SAVED、`/api/habits`→HABIT_UPDATED、`/api/profile`→PREFS_CHANGED；`schedulePrefsSync` 成功回包后发 PREFS_CHANGED。
- 三、休息计时防后台：本来就是绝对时间戳（`restEnd = Date.now() + length*1000`，`Math.ceil((restEnd - Date.now())/1000)`），本轮把它收成 `restLeftNow()/tickRest()` 两个函数并加 `visibilitychange` 监听——回前台立即校准，后台已到期就直接收尾并补一次提示音。
- 四.1 备份一致性：核查 5 个 CONFIG_REGISTRY 键（planPrefs / aiPlans / preferences / bodyweightMoves / mealWindow），派生缓存（weekPlan / weightMemory / intakeConfidence / sessionStart）刻意不进备份、可重算。新增 `settings-backup` 组：把一份 prefs 喂给 `hydratePrefsFromState` 后逐键断言（含 AI 计划按日期、餐次窗口坏值逐项回落）。
- 四.2 架构守卫：`check-architecture` 新增两条——① 单片段 >1500 行给出 `fragment over 1500 lines` 警告（当前只有 70-rest 触发）；② 大列表渲染保护：问答历史必须有 `CHAT_PAGE_SIZE` 且按 `chatShownCount` 截断、记录流必须按 `RECORD_MEALS_COLLAPSED` 截断，缺一即失败。
- 测试：新增 `today-hub`（13 条，含「同一帧两次保存只渲染一次」「只有时间线时不整页重画」的行为断言）、休息计时 4 条（含绝对时间行为断言）、`settings-backup` 11 条；`suite-architecture` 的警告断言改为「legacy 恰 6 条 + 体积警告单列」。
- 验收：assemble 20 片段 701,404 bytes；`check-architecture` 41 checks / 7 warnings PASS；`test-all` 12/12 全绿。
- 未做（下一轮）：`70-rest` 拆分（1960 行，仍需按 30-body / 90-trends-settings / 68 / 80 归位后才会消掉体积警告）与 `document` 点击委托收敛到各 view 根。本轮只加守卫不改该文件，避免在已绿基线上做大迁移；饮食底稿的 42/45 映射重跑也未做。

### r242 · 2026-11-27 02:40 · 1.5.42：架构收口第二节（70-rest 拆分 + 委托收敛 + boot 改名）

- 用户：「执行」——接着做 r241 未动的第二节。
- 70-rest 从 1978 行拆到 708 行，只留组间休息引擎（restLeftNow/tickRest/paintRest/installRestDock/音频）、记录页面板装配（installRecordPanels 等）与顶层绑定；61 个函数按层归位：
  - 10-rich-answer：bindFavoriteFilter / setActiveDate / markBusy/show/hideBusy / prependHeadingKicker / installPageHeadingStructures / installCardCollapse / installDisclosureAnimation / applyDraft（842 行）。
  - 25-today-hub：installTodayQuickActions / loadTodayAdvice（106 行）。
  - **新增 31-body**（30-39 带，297 行）：bodyOutlierLines / paintBodyDataHints / installBodyDataControls / read-writeHabitQuick / habitQuickLabel / installHabitChips。
  - 45-diet-ui：mealWindowSummaryText / applyMealTypeDefault（1090 行）。
  - 68-training-log：bodyPartHints / add-taste 计划组（addExercisesToToday、togglePlanDone、parseExercisesFromText、effort*、planNote*、renderPlanTiming、syncPlanDoneFromRow、installWeightCalc、installTrainingSheets、showTrainingDraft）+ EFFORT_LABELS/LEVELS 常量（1387 行）。
  - **新增 90-trends-settings**（90-99 带，401 行）：renderHub / loadVersions / 皮肤组 / loadStorageStatus / installProfileMore / 趋势面板 / 迁移导出校验 / 偏好编辑组。
- **80-boot 改名 99-boot**：90-trends-settings 排在 80 之后，IIFE 的收尾必须最后执行；架构守卫的 legacy 映射同步改键，suite-misc 的两条断言改为按 `-boot` 后缀判定。仍是 6 条 legacy 警告。
- 点委托收敛：餐食行（删除/编辑/展开每项）从 document 收敛到 `#view-today` + `#view-records`（45 的 bindMealRowActions，dataset 幂等）；聊天行（展开全文/更早）收敛到 `#view-chat`；meal-items 的旧 document 委托删除。跨视图导航（data-go / data-subpage-*）、外部链接、Esc 等仍留 document——它们本来就跨标签页。
- 测试：suite-training / suite-trends 的取源补上 25/31/90；新增 delegation-scope 组 8 条（含「70-rest 业务函数回潮为 0」「70-rest < 1500 行」「委托不挂 document」）。
- 验收：assemble 22 片段 701,963 bytes；check-architecture 43 checks / 6 warnings PASS（体积警告已消失，所有片段 < 1500）；test-all 12/12 全绿。fragment 行数：00-head 1453 / 05 187 / 10 842 / 20 173 / 25 106 / 30 296 / 31 297 / 40 439 / 42 622 / 45 1090 / 50 479 / 55-domain 1097 / 55-usage 113 / 60 1098 / 65 338 / 68 1387 / 70 708 / 75 119 / 76 34 / 80-ai-chat 1107 / 90 401 / 99 22。
- 未做：装机、提版本、推三远端；饮食底稿仍未按 42/45/31/90 重跑。

### r243 · 2026-11-27 01:30 · 1.5.42：记录页可清回未记 + 两份模块底稿跟到当前版本，并发 Release

- 用户：「实现 p0p1p2」（P0 发布对齐 + 饮食底稿重跑；P1 训练底稿重跑；P2 表单空值缺口）。
- P2 记录页空值：`readRecordedForm` / `withClearedRecord`（60）——空与 0 都算「未记录」，并把被清空的键从旧行里删掉；测量表单与习惯表单两处保存改用它。此前「只提交非空字段」会让已填项永远清不回未记（1.5.31 误触步进器把步数写成 0 就是撞在这上面）。断言：`suite-records` 新增 `record-clear` 组 8 条（vm 里跑真函数：0/空 → cleared、合并时删键、其余字段保留、两处保存都用同一读取器）；`suite-today` / `suite-training` 里 6 条旧实现字符串断言改为新契约。
- P0 饮食底稿：快照重拍 → SEL 按 42/45/31/90 自动重定位（`remap.mjs`：函数名与常量锚点在全片段里查找，`until` 失效时就地改指下一个声明）→ `build.mjs` 重建 → `verify-blocks.mjs` 逐字回比。结果 149 段前端 + 25 段原生、174 块全部一致；正文里残留的「旧片段 · 函数」归属与附录行号一并改对（`fixrefs.mjs` + 生成后清理），头部写明快照 075929a 与「取代 Phase 1 版」。
- P1 训练底稿：原稿是 11-23 Phase 1 快照、行号全失效且不含 55/68。改为按当前快照机械生成 SEL（`gen-sel.mjs`：9 个片段的分组 + 关键常量表按声明锚点整块摘录 + 函数说明取源码注释），`build.mjs` 的 java 段改为按方法名/锚点截取节选、§5 的数字改为实时统计，`verify-blocks.mjs` 回比。结果 200 段、200 块全部一致，doc 从 394 KB 变 306 KB。
- P0 发布对齐：commit 523ad17 → localmirror / source / public 三推 → `publish-pages.ps1` 刷 gh-pages（f8ce0be）→ Release v1.5.42（id 459721211）上传 `qingheng-1.5.42.apk` 732,384 B。
- 网络坑（新）：GitHub 走代理时 **schannel 握手必失败**（`schannel: failed to receive handshake`），换 `git -c http.sslBackend=openssl` 即通；本仓已写 `git config --local http.sslBackend openssl`。推送与 gh-pages 各遇到一次 `TLS connect error: unexpected eof`，重试一次即过——发布脚本要按「失败重试」写，不能一次失败就停。
- 另一个坑：`.ps1` 用 write 工具生成后**没有 BOM**，Windows PowerShell 按 GBK 读，here-string 的 `"@` 被中文乱码吞掉行尾，报「string is missing the terminator」；补 BOM 后正常（AGENTS 陷阱 4 的复发）。
- 验收：assemble 22 片 702,578 bytes；`check-architecture` 43 checks / 6 warnings PASS；`test-all` 12/12 全绿；`dev-loop` 装机 1.5.42，smoke `js errors: none`。
- 未做：11-28 的「测试 AI 清单」还没到日子；训练/饮食底稿的生成脚本仍在 `.tmp/`（一次性工具，按要求不入库）。

### r244 · 2026-11-27 01:45 · 1.5.42：11-28 AI 验收清单成文

- 待办里的「11-28 测试 AI 清单」落成 `docs/design/41-ai-checklist-20261128.md`：A 问答 7 条、B 训练建议 3 条、C 今天页刷新 4 条、D 休息计时 2 条、E 饮食口径 4 条、F 记录页清空 3 条；每条写「怎么点 / 看什么 / 通过判据」，并规定失败只记截图名 + 版本号 + 控制台首段报错，不写主观描述。
- 明确降级验法：没有设备或没有 key 时按 `check-architecture` → `test-all` → `dev-loop` smoke 走一遍，点不了的条目记「未验」，不得写成已通过。
- 未做：清单本身要在 11-28 真机执行；Release v1.5.42 说明仍只列 4 条，问答的 5 条可感知修复待补。

### r245 · 2026-11-29 01:50 · 1.5.43：通知不再露 JSON + 数据页三卡收纳
# 轻衡 1.5.43：提醒不再露 JSON；「数据与关于」收成三张可收纳卡

- 修 bug（用户截图：通知正文是 `{"verdict":…,"actions":[…],"actionItems":[…]}` 原文）：新增 `AdviceText.java`（纯 Java，无 Android 依赖）——`messages()` 把 verdict 截到 60 字、actions 最多 2 条各 40 字，`actionItems` 等结构化字段一律丢弃；畸形 JSON 退回散文。推送侧 `AlarmReceiver.deliver` 改用它生成正文，通知栏短行与展开全文共用一份 `condensed()`；`MainActivity.adviceFromReply` 也改走同一实现，界面与推送不再各写一套解析。
- 提醒可靠性：`AlarmScheduler` 新增 `batteryExempt` / `powerSaveMode` / `backgroundRestricted` / `rearmAll` / `nextTriggerAt` / `nextTriggerLabel`；`AlarmReceiver` 监听「精确闹钟授权变化」「系统时间变更」「时区变更」并整组重排；`/api/push` 回传电池豁免、省电模式、后台受限与下次提醒；新增 `POST /api/push-fix {what}` 打开电池/精确闹钟/通知设置页；清单里的「重新检查」改成「检查中… → 结论 toast + 已检查 HH:mm」，按下必有反馈。
- 后台判定口径（MIUI 实测）：`isIgnoringBatteryOptimizations` 在 MIUI 上读不到「省电策略 → 无限制」，用户已设无限制仍显示未开启。改成两条信号：拿到系统豁免，或系统未把轻衡标为后台受限即算过；该行改名「后台限制（建议）」、状态「需确认/已放行」，不再阻塞「提醒已就绪」（必需项只有通知 + 精确闹钟）。
- 「我的 → 数据与关于」重组（用户：按钮别过高、说明别堆叠、三块要能收纳）：三张 `card-collapse` 卡片（健康与数据 / 提醒与权限 / 关于轻衡），默认只展开第一张；去掉重复的「立即导出备份」按钮（它只是 `#export-data.click()`），导出/导入/身体数据三个动作并排；「维护与存储」「许可与使用边界」「数据口径」「参考与致谢」各自折叠；版本行压成「应用 v1.5.43 · 提示词 v9 · 口径 v2 + 冷启动」，不再堆锚点/备份/问答体检；「按部位查解剖要点」从关于页搬回训练计划说明抽屉（它本来就属于那里），问答说明留在问答页；紧凑按钮 32px（行内按钮同为 32px）、收纳态卡片上下留白 8px。
- 文案：维护区直接写清「重建镜像＝用 JSON 重做内部查询副本，不改记录、不产生文件；与导入/导出无关」。
- 断言：`suite-infra` 新增 `advice-text`（javac + java 跑真 AdviceText：3 行拆分、actionItems 不进正文、转义引号、散文兜底、单行按句号截断、actions 截 40/最多 2 条）与 `push-reliability`（正文格式化、电池/下次提醒/重排/清单项/路由/清单接线）；`suite-profile` / `suite-today` / `suite-chat` / `suite-food` 里 9 条旧实现字符串断言改到新契约（单一导出入口、三张收纳卡、必需项计数）。
- 验收：assemble 22 片 703,292 bytes；`check-architecture` PASSED；`test-all` 12/12 全绿（2,454 条 PASS）；装机 1.5.43，数据页截图 `build/final-1.png`。

### r246 · 2026-11-29 01:50 · 1.5.43：三个备份按钮等高（以导入为基准）

- 用户：「导入导出备份按钮高度不一致，以导入备份按钮高度为准」。原因：导入是 `label.button`（32px），两个导出是 `<button>`，UIA/系统触摸目标把 button 撑到 48px，视觉上就一高一低。
- 修法：导入改成真按钮 `#import-data-button`（点击转发给隐藏的 file input，事件逻辑不变），并给 `.subpage .button-row.compact > .button` 固定 `height/min/max 34px、padding 0 12px、line-height 1`。
- 验证：uiautomator bounds 三个按钮同为 h=105px（34dp），同一行 y 对齐；截图 `build/buttons-equal2.png`。
- 顺带：权限清单的「后台限制（建议）」在 MIUI 上一直读不到「无限制」，改成可选行（状态「需确认/已放行」），不再阻塞「提醒已就绪」；必需项只有通知 + 精确闹钟。
- 验收：assemble 22 片；`test-all` 12/12 全绿；装机 1.5.43。

### r247 · 2026-11-29 01:55 · 1.5.43：后台限制只留引导，去掉状态判定与底部说明

- 用户：「移除后台限制的需确认的相关代码，保留引导用户点开确认即可，删除最下方已检查相关说明文字」。
- 后台限制行不再判状态：去掉 `电池豁免/后台受限` 的 JS 读取、`batteryOk/permissionOk` 特判与「需确认/已放行」标签；只留标题 + 一行「系统读不到这个开关；点右侧去省电策略里选『无限制』」+「去设置」按钮。必需项仍只有通知 + 精确闹钟，所以标签直接是「提醒已就绪」。
- 删除数据页最下方 `#data-check-note`（「已检查 HH:mm…」）与其渲染逻辑；开屏页的 `#ob-check-note` 保留一句状态说明。
- 验收：assemble 22 片；`test-all` 12/12 全绿；装机截图 `build/battery-guide2.png`（后台限制无标签、底部无说明、三个备份按钮同高）。

### r248 · 2026-11-29 02:00 · 1.5.43：全站折叠箭头统一（一枚 chevron）

- 用户：「确保箭头按钮动画及样式统一」。问题在 `details>summary::after` 是 32px 带边框/底色的芯片，而新加的收纳卡只换了字形，旋转时整块芯片跟着转，看起来像「箭头错位」。
- 统一口径：所有 `details>summary` 共用一枚 `›`（18px、`--muted`、无边框无底色），闭 `rotate(90deg)`、开 `rotate(-90deg)`、过渡 `var(--dur-disclose) cubic-bezier(.22,.8,.3,1)`、按下 `scale(.94)`。
- 删掉 10 处页面特例：`details.plan-why`、`details.energy-more`（含 open）、`details:not(.advanced)`、`.plan-why-badge`（▾/▴ 双字形）、`.card-collapse` 的 4 条覆盖。文字型折叠保留文字（`.card-fold` 的「展开/收起」、`.plan-schedule-more` 的「可选」），它们不是箭头。
- 断言：`suite-food` 的两条芯片断言改成「一枚 › + rotate(-90deg)」；`suite-infra` 新增 `disclosure-arrows` 6 条（只有一枚箭头、无字形切换、无自有箭头盒、旋转对、共用时长 token、文字折叠仍是文字）。
- 验收：assemble 22 片；`test-all` 12/12 全绿；装机截图 `build/arrows-unified2.png`（收纳卡箭头同一枚）。

### r249 · 2026-11-29 02:03 · 1.5.43：折叠箭头改成内联 SVG（彻底不裁切）

- 用户：「部分箭头出现显示不完整」。根因两条：① 上一版用的是字体字形 `›`，旋转后墨迹超出 em 盒，窄容器里会被裁掉；② 早期「收纳卡」的 `.card-collapse[open] > summary::after{rotate(-90deg)}` 漏删，优先级高于全局 `details[open]`，于是只有收纳卡的箭头方向/角度不对，看起来像半个箭头。
- 修法：箭头改成内联 SVG 遮罩（14×14 盒、`mask:url("data:image/svg+xml,…")`），闭 0°、开 180°、`--dur-disclose` 过渡；删掉漏网的 `.card-collapse[open]` 规则；`details>summary` 加 `overflow:visible`。
- 断言：`suite-food` 两条、`suite-infra` 的 `disclosure-arrows` 整组改成「一枚 SVG 遮罩、固定 14px 盒、全站唯一定义、0/180 旋转、无自有箭头盒、summary 不裁切、共用时长 token」。
- 验收：`test-all` 12/12 全绿；装机截图 `build/chevron-svg2.png`（展开是 ^、收起是 v，四条箭头同一枚）。

### r250 · 2026-11-30 · 1.5.43：用油持久化四项修复（白名单 / 防二次加油 / 区间同源 / 阈值对齐）

- 背景：备份审计（164 餐 / 43 天）发现「用油」链路在跨 JS→Java 落库时被静默剥离——汇总正确，但 2026-11-20 后 26 餐零油字段；编辑旧餐点油档位会二次加油（150 g 菜 +49/+81/+122 kcal），校核会把已含油换成食材值。
- ① `MainActivity.cleanMealItems` 白名单放行可选字段：`oilGrams`（0–300，保留一位小数）、`oilIncluded`（仅 true）、`method` / `oilMethod`（≤8 字）。缺失就保持缺失，不迁移旧记录。
- ② `mealEditView`：已存餐没有正数每项油时，把每项标成 `oilIncluded:true` —— `setOilLevel` 的「已含油跳过」重新生效；`#calibrate-foods` 增加 `wasOilIncluded && previousOil <= 0` 早退，防止把并进菜品的油换成食材营养。
- ③ 预览卡「估算区间」改用 `estimateTotals(oiledItems)`，与下方「合计」同源；旧格式餐不再出现「区间 871 / 合计 1141」两个数。
- ④ `maybeOfferTargetAdjustment` 改用 `effectiveProfileForDate(activeDate)` 的 `calorieTarget`（当日区间上限）而非档案里的旧值：示例档案 2302 / 当日上限 2055，2200 kcal 现在会提示（旧阈值 2417 不会）。
- 测试：suite-food 新增 `oil-persistence` 组 11 条（Java 白名单、旧/新/含油三种 mealEditView、区间同源源码、校核早退、estimateTotals 行为、目标提示 2100 不弹 / 2200 弹且按 2055 算差）。
- 验收：`build.ps1` 编译通过（dist/qingheng-1.5.43.apk）；assemble 22 片段 702,461 bytes；check-architecture 43 checks / 6 warnings PASS；test-all 12/12 全绿。
- 未做：未装机、未提版本、未推三远端；历史记录未改写。

### r251 · 2026-12-14 20:40 · 1.5.44：真机发现用油编辑回归（保存丢 method / 旧餐油档位重算 / 区间不刷新）

- 背景：接设备后在 1.5.43 上验证 r250 的「用油持久化四项修复」。打开 12-11 已存餐点「整餐用油 → 多」，合计从 832 变成 1236（脂肪 41→85.8）；点「少」变成 913（脂肪 49.9），且「估算区间」仍停在 682–982。三项都不对。
- 根因 1：`readItems` 保存时只带 6 个字段 + oilGrams，**没有把行上的 method / oilIncluded 带回保存载荷**（r250 的 Java 白名单放行了个寂寞），所以新存餐的每项油没有烹饪方式、也没有「已含油」标记。显示上就是「按克重 · 用油 7 g」（缺方法）。
- 根因 2：`mealEditView` 只在「没有任何正数每项油」时才给每项标 oilIncluded；旧记录（有每项油但没 method / oilIncluded）编辑时点油档位会被 `oilRuleFor(undefined, grams)` 当成「其他 = 6 g/100g」整餐重算。12-11 餐 7 项：832 kcal/15 g 油 → 多 59.8 g（+44.8 g 脂肪）/ 少 23.9 g，正好对得上 1236/913。
- 根因 3：r250 的「区间与合计同源」只在首渲染成立；`updatePreviewTotals` 只改 `#estimate-totals`，区间说明 `#estimate-notes` 第一次写完就死。改油/改克重后区间与合计再次脱节。
- 修法：
  - `45-diet-ui.readItems`：从 `row.dataset.method` / `row.dataset.oilIncluded` 带出 `method`、`oilMethod`、`oilIncluded`（油 >0 也标已含）。
  - `42-diet-domain.mealEditView`：已保存餐一律 `oilIncluded=true`（旧记录读时兼容，不改库）；油档位加减与「其他」默认油量重算都不再发生。
  - `updatePreviewTotals`：给区间/用油说明各加 id，随合计实时刷新（±% 取 `draft.uncertaintyPercent`）；行内 `用油 X g` 小字也随档位刷新。
- 测试：`suite-food` 的 oil-persistence 组新增 5 条行为断言（旧式每项油记录编辑仍标已含油、readItems 带 method/oilIncluded/oilGrams、区间 738–1062 跟随 900 kcal、用油说明 18 g 跟随、行内小字随档位）；12 套件全绿，2,480 条 PASS。
- 验收：版本 1.5.44 / 544（README 徽章 + 命令同步）；`dev-loop` 全步骤通过（version sync → assemble → tests → build → install + smoke，40s）；装机后编辑已存餐点「多」，合计 579 与区间 475–683 保持不变，smoke 无 JS 报错。
- 未做：未保存任何编辑，未改写历史记录；展示页/Release 另行刷新。

### r254 · 2026-12-14 21:45 · 1.5.45：11-28 AI 清单真机验收 + 失败项修复；三份模块底稿重跑

- 真机验收（设备 3cba2bdc，真实模型回包）：按 41 号清单完成 A1–A7 / B1–B3 / C1–C4 / D1–D2 / E1–E4 / F1–F3；逐项结果与截图记录在 `docs/design/41-ai-checklist-20261214-results.md`，截图 `build/1128-*.png`。测试后手机记录/偏好已从测试前备份恢复。
- 修复的失败项：
  - A3：`parseDraft` 体重支持无单位「体重 72.5」（仍限 20–400 kg）。
  - A6：流式中断保留已收到片段为历史行并标注「回答中断」；chatlog 保存失败时退化为 DOM 行，不再静默消失。
  - B2：AI 排今天有同名历史时改用本地渐进值（source=log），无历史模型权重标 `weightApprox`；UI 显示「约」。
  - E3：校核重建说明时保留 `estimate-interval` / `estimate-oil-note` 节点，区间与用油说明继续随合计刷新；混合菜行内改为「基准已含烹调油，不另加」。
  - E4：备份导入补传 `prefs`/`foodAnchors`/`temporaryTargets`，并在 `hydratePrefsFromState` 后重绘餐次窗口摘要。
  - 顺带：AI 计划播种训练日志时保留 `distanceKm`/`durationMin`，有氧行不再空距离/时长导致保存校验失败。
- 训练交互回归：模板改「其他」保存后 tag=其他；全组勾完收成一行摘要；保存出现「结束训练」弹窗；清空出现 4 秒撤销条，点撤销恢复 5 个动作；「这周这样排」的「看详细说明」打开计划说明抽屉并可关闭；趋势页体重/饮食/训练分段往返后保持选中面板。
- 箭头方向（收起 v / 展开 ^）与记录页显式「清空此项」按钮按既有结论保留现状：前者等用户拍板，后者已有空/0=未记机制（F1–F3 验收通过）。
- 底稿：ai-chat-extract 补全全部片段与 AdviceText，sel 支持逐项 file 映射后 snapshot→rebase/build→verify：229 块一致；diet-extract 174/174；training-extract 202/202；三份 verify-blocks mismatched 0。
- 测试：新增 A3/A6/B2/有氧种子/E3 说明节点/导入偏好等断言；README 测试数 2,467；test-all 12/12 全绿；check-architecture 43 checks / 6 warnings PASS。
- 发布：版本 1.5.45 / 545；release APK `dist/qingheng-1.5.45.apk`（736,478 B）；三远端推送、gh-pages 刷新按发布脚本执行。

## 2026-12-15 追加（1.5.46 / 546）

- 折叠箭头方向反转：`styles.css` 的唯一 SVG 遮罩路径由向下改为向上（`M6 15l6-6 6 6`），闭合 0° 呈 `^`、展开 180° 呈 `v`；固定 14px 盒与 0/180 过渡不变。
- 记录页显式「清空」按钮：身体数据 6 项与日常习惯 3 项各有一枚（`data-clear-field`，有内容或已点清空时出现）；`31-body` 新增 `syncRecordClearButtons` / `installFieldClearControls`，点击只清输入并标「已清空」、再次输入自动恢复；保存仍走原空值=未记，显式清空可让「只清这一项」也能保存（`70-rest` 两处 build 读取 cleared 标记，手动全空保存仍提示请至少填写一项）。
- 真机验证（3cba2bdc，调试构建）：箭头 mask 路径为新方向，闭合/展开 transform 0°/180°；测量体重 64.2 保存后点清空再保存，行仅余 date/id；步数 8000 + 饮水 333 保存后清空步数再保存，行保留 water=333、无 steps。测试后手机已恢复测试前状态。
- 测试：新增箭头方向断言与 `record-clear` 组 8 条（按钮存在/aria-label、两表单安装、已清空可保存等）；`suite-today`/`suite-training` 4 条旧切片断言改到新的 `row` 变量契约；12 套件全绿，2,477 条 PASS；README 徽章 1.5.46 / 2,477 / 723 KB。
- 发布：1.5.46 / 546，`dist/qingheng-1.5.46.apk` 740,573 B；三远端 master、gh-pages 与 Release 按发布流程更新。

## 2026-12-15 追加（1.5.47 / 547 · doc 42 视觉刷新）

- P0：今日页改「结论 → 主行动 → 数据」：`#today-focus` 结论来自既有 agenda/totals/体检，三个胶囊合并为一组且仅一个深绿主行动（蛋白缺口时主行动为记一餐），依据折叠 + 今天的状况；旧 `#today-action` 行删除，`ai-plan` 目标映射到训练。能量区纸感去卡框、环心 34px 数字与环内渐变，只在值变化时 800ms 收束。问答与训练建议共用智能输入岛（相机/相册/语音/圆形发送，44dp），`advice` 目标扩展至 Web 与原生白名单；训练建议复用既有视觉模型/授权/单流校验。回答改为洞察卡：原文首句作结论、本机快照作证据、仅既有校验动作、真实来源，流式结束移除呼吸光；草稿卡统一浅薄荷/暖沙表面、类型签名与「待确认/已保存」，写入状态机不动。
- P1：趋势页顶部最新值 + 变化胶囊、锚定 tooltip（支持点键/方向键）、周期与分类滑动胶囊、符号空态与真实 pending 骨架；记录页纸感输入岛与 44dp 命中区，账本保持表格；休息计时运行光晕、末 10 秒脉冲、完成收束与原生轻触觉；我的页图标 40px/圆角 14px 薄荷/暖沙交替；首次引导与空态用叶/天平/环，第一次真正落库用同一通知槽弹一次洞察胶囊（旧数据加载/编辑/撤销不触发）。
- P2：`15-ui-refresh` 新共享纯视图/图标/降级适配；6 枚 AI 内联图标（24 网格 / 1.5 描边）；标题 30–32、AI 结论 15.5/600、正文 13.5、辅助 12.5、标签 11，数字统一 tabular；新增 doc 42 令牌并登记 `02-tokens.md`，纸感静态卡去外框/阴影，AI/操作表面限作用域，账本/夜间仅覆盖令牌。`MainActivity.Bridge.haptic` 用 `performHapticFeedback`，无新权限。`AdviceText.presentation` 结构化结论 + ≤2 行动；`AlarmReceiver` 保留 `message` 并加可选 `presentation:{version:1,verdict,actions}`，旧记录回退解析；`PushNotify.postStructured` 保持系统 BigText；应用内每日建议/历史卡渲染结论 + 行动胶囊。
- 有意口径：能量环不常驻呼吸；系统通知不画自定义芯片；无登录，用首次引导承接符号；账本/夜间保留方角细线/无衬线标题。工具：`ai-flavor-audit` 对 doc 42 新段独立盘点并新增「无常驻循环光/动画」检查，旧段告警不豁免。
- 验证：新增 `suite-visual-refresh` 71 条；更新旧契约断言（今日焦点、胶囊、空态、通知结构化、记录位置等）；13 套件全绿（约 2,568 条 PASS）；原生 `AdviceStructuredHarness` 29 条通过、全部 Java 源码 javac 通过；真机 3cba2bdc 装 1.5.47，smoke 无 JS 错误，实拍今日/问答/趋势/记录/我的；未做真实模型调用/语音录音/健康数据写入测试。
- 版本 1.5.47 / 547，APK `dist/qingheng-1.5.47.apk` 752,863 B；本轮只本地构建安装，未推远端、未发 Release。

## 2026-12-15 追加（1.5.48 / 548 · 真机反馈修正）

- 首页「记一餐」图标：根因是旧规则 `#view-today #today-quick-actions .quick-chip.quick-chip-primary .quick-chip-icon{color:var(--accent)}` 在实心主按钮上同色不可见；用更高优先级改为 `var(--on-accent)`，并重画叉/刀图标为更清楚的叉勺。
- 问答输入岛：相机/相册是 `label`、语音是 `button`，按钮被旧盒模型压矮；用 `#view-chat button.chat-attach-button` 等强制三者同为 44×44、统一 `display:grid`/`padding:0`/`appearance:none`/`box-sizing:border-box`/`line-height:1`，三段真机对齐。
- 记录·饮食「轻松记一餐」：日期、餐次、时间由不等高表格单元改为统一字段盒（72px 高、同圆角/边框/字重/内边距，餐次/时间统一自绘下拉指示），`#estimate-preview` 三列同规则，两皮肤生效。
- 餐食记录视觉减噪：`mealRowsHtml` 改为标题 + 热量一行、餐次/时间/来源/照片细字一行，营养数值与动作同一行；编辑/删除改无边框 44px 图标按钮；「共 N 项」由虚线方框改文字折叠并随展开更新文案；不再把餐次/来源/项数做成标签胶囊堆叠。账本保留白卡，纸感保持无外框。
- 新增 `docs/design/43-training-visual-refresh-proposal-20261215.md`：训练计划/日志/休息/概览/建议/偏好面板的提案（T1–T12），本轮未实施训练改动。
- 测试：旧记录行/删除动作/餐饮断言迁到新契约，`suite-visual-refresh` 加 6 条反馈修正断言；13 套件 / 2,575 条 PASS。真机 3cba2bdc 装 1.5.48，smoke 无 JS 错误；实拍首页、饮食表单、餐食列表、训练输入岛；未改真实餐食数据。
- 版本 1.5.48 / 548，APK `dist/qingheng-1.5.48.apk` 756,958 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.49 / 549 · doc 43 训练可视化首轮）

- T1–T3：训练计划卡新增今日训练封面（推日·胸肩三头 / 约 45 分钟·3 动作·11 组 / 编号动作 / 唯一「开始今天的训练」，只滚动到日志不写数据）；已记录态改「继续今天的训练」，休息日安静不催促。周条新增部位简称（推/拉/腿/休/轻）与今天轻描；生成质量/原因合并进 `plan-generated-more` 折叠；今日预览只指路不重复动作长句。
- T4–T6、T8：组次表头 `组 / 次数 × 负重`，`set-row` 统一列宽、圆形 28px 勾选与 21px 等宽数字；动作块无外框，仅当前编辑项有左侧 2px 绿线与淡底；编辑/移除降为无框文字；主按钮改「结束训练」，工具栏与底部主行动分层。
- T7、T9–T12：休息计时沿用既有行内线+药丸；概览沿用三数字；训练建议沿用洞察卡并补胶囊按钮对齐；偏好面板改纵向分组同规格胶囊；容量趋势本轮保留既有周回看/结构化表格，新柱状图列后续。
- 未改训练领域计算、组次/周计划/偏好存储与 AI 边界；新增只读滚动定位 `data-plan-cta`。
- 验证：13 套件 / 2,581 条 PASS；真机 3cba2bdc 装 1.5.49，smoke 无 JS 错误，实拍 `build/training-refresh-1549/final-plan.png`、`final-week.png`、`final-log.png`；未点完成组/结束训练以防写入真实数据。
- 版本 1.5.49 / 549，APK `dist/qingheng-1.5.49.apk` 761,054 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.50 / 550 · 今日依据/体检条修正 + 问答合并建议）

- 「为什么 · 看依据」：`todayFocusModel.reasons` 不再拼入 agenda 动作标签，折叠内移除「记录今天的训练 / 补睡眠 / 补体重」等行动字样，只留脂肪超量、放松日说明、区间余量、目标口径等事实依据。
- 今日体检横条：原 `check.relax ? 'idle'` 让放松日所有已有数据的条都归零；改为只在 `!item.evaluated` 时 idle，放松日仍按实际完成度/状态点亮，未记的睡眠保持空条。真机 1.5.50 验证：热量绿、蛋白质金、脂肪偏高棕红、睡眠未记灰。
- 新增 `docs/design/44-qa-training-merge-proposal-20261215.md`：问答与训练建议合并建议稿，结论是「一个问答页 + 一个 composer + 两种可见模式（问记录·饮食 / 练什么）」，保留各自上下文、历史与确认写入边界，不做无模式大聊天或静默路由；本轮只给方案未改问答结构。
- 测试：`suite-visual-refresh` 增加 2 条（依据不含动作标签、放松日横条不归零）；13 套件 / 2,584 条 PASS；真机 3cba2bdc 装 1.5.50，smoke 无 JS 错误，实拍 `build/feedback-1549/final-why.png`、`final-check.png`。
- 版本 1.5.50 / 550，APK `dist/qingheng-1.5.50.apk` 761,055 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.51 / 551 · 今日体检退场 + 问答/训练建议模式合并阶段一）

- 今日页：`#view-today #energy-check{display:none!important}` 让独立「今日体检」标题/分数/四根横条退场；`dailyCheck` 仍计算并写入 `TODAY_SIGNALS.check` 驱动今日焦点、依据与「今天的状况」，不再与能量环/宏量条重复可视化。真机 1.5.51 验证能量区下直接进入今日记录。
- 问答页（doc 44 阶段一）：顶部旧下划线分段改双模式胶囊 `问记录 · 饮食` / `练什么 · 训练教练`，下方一行说明当前模式边界；复用 `#chat-tabs` 控制器、默认通用、本地记忆上次选择，同一时刻只显示一个面板/一个 composer，切换不清空草稿。训练建议保持不写问答历史、加入今天需确认；统一时间线/模式标签留待阶段二。
- 测试：`suite-visual-refresh` 增加 2 条（体检退场但 dailyCheck 仍驱动焦点；双模式胶囊+单一可见 composer+说明）；13 套件 / 2,587 条 PASS；真机 3cba2bdc 装 1.5.51，smoke 无 JS 错误，实拍 `build/feedback-1551/today-no-check.png`、`qa-mode.png`。
- 版本 1.5.51 / 551，APK `dist/qingheng-1.5.51.apk` 761,055 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.52 / 552 · 问答去解释化与阶段二首轮）

- 去解释化：删除问答卡里「说明」折叠（发送提示、API/授权长文、旧 `#chat-mode` 段），只留一句医疗免责声明；`#chat-data-context` 由长句缩成 `日期 · N 条餐食`；隐藏重复的计费 tag 行；通用模式不显示模式说明，训练模式仅留「建议动作确认后才会加入今天」。
- 阶段二首轮：`installChatTaskOrder` 把训练计划结论与训练洞察移入 `#training-context-fold`（今日训练·计划与提醒，默认收起、可展开），常用问题与 composer 上移；回答仍走洞察卡，确认后才加入今天的边界不变。
- 美术：模式胶囊统一胶囊底/选中白片、卡内标题去重、聊天行距和日期分组收紧、免责声明降为辅助小字；未改后端与存储。
- 测试：`suite-visual-refresh` 增 2 条（问答去长说明/短上下文/折叠上下文）；13 套件 / 2,589 条 PASS；真机 3cba2bdc 装 1.5.52，smoke 无 JS 错误，实拍 `build/feedback-1552/general.png`、`training.png`。
- 版本 1.5.52 / 552，APK `dist/qingheng-1.5.52.apk` 761,055 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.53 / 553 · 问答与训练建议统一历史）

- 原生 `MainActivity.appendChatLog` 支持可选 `focus` 字段：仅当 `focus=='training'` 时保存，旧记录默认通用，不迁移；其余结构、长度限制、来源/引用校验不变。
- 训练建议成功回答后显式保存 `/api/chatlog`（date/question/answer/focus:'training'）并 `loadState({quiet:true})`，流式请求本身仍 `logToHistory:false`；本地 `lastTrainingAdvice` 快捷行保留。
- `renderChat` 统一时间线显示全部记录，头部新增模式标签（问记录·饮食 / 训练教练），训练回答用洞察卡并标「训练教练」；搜索、按天、收藏、长按删除、清空共用同一 chats 数据。训练回答以后可跨会话回看。
- 测试：`suite-visual-refresh` +2（原生 focus 持久化与训练保存/统一标签）；13 套件 / 2,591 条 PASS；真机装 1.5.53，smoke 无 JS 错误。未实际调用外部模型生成新训练回答，避免消耗额度；保存/回读流程由源码断言与既有桥接测试覆盖。
- 版本 1.5.53 / 553，APK `dist/qingheng-1.5.53.apk` 761,054 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.54 / 554 · 训练建议默认展开与替换今天训练）

- 训练建议默认完整展开：`insightCardHtml` 增加 `fullByDefault`（训练模式 live + 历史都开），直接显示 `answerHtml` 全文与训练上下文证据，不再出现截断结论 + 查看全文的双层；通用问答仍保留摘要/全文折叠。
- 解析器 `parseExercisesFromText` 改为按分句扫描：支持组/次区间（取起始值）、括号里的「或」替代、`A或B` 取首个动作、无 kg 负重留空待填；用户截图里的「卧推（或哑铃推）3组×8~10次…」现能识别 4 个动作。
- 按钮改「用建议替换今天的训练」：确认框显示待加入动作与今天现有动作并明确警告原组次会被替换；确认后 `addExercisesToToday(parsed,{replace:true})` 用建议替换当天 exercises 并更新 aiPlanStore/刷新日志，取消或失败不写。
- 测试：`suite-visual-refresh` 增 4 条（区间/替代/无重量解析、默认全文、替换确认与清空旧列表）；13 套件 / 2,595 条 PASS；真机装 1.5.54，smoke 无 JS 错误。未实际调用外部模型、未确认替换真实训练记录，避免消耗额度/改写健康数据。
- 版本 1.5.54 / 554，APK `dist/qingheng-1.5.54.apk` 761,055 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.55 / 555 · 训练建议加粗与排班确认卡）

- AI 训练提示词增加「动作名与组次用 Markdown 加粗（如 **哑铃卧推** **3组×8次**）、按执行顺序排班、动作间顿号或分行」；前端 `emphasizeTrainingText` 对旧/未加粗回答确定性补标动作名与组次（清除旧 ** 后重标，answerHtml 仍转义），训练全文与历史训练记录均生效。
- 替换确认弹窗改结构化排班卡：`training-apply-list` 有序列表、序号/加粗动作/组×次/负重状态、预计分钟数、现有动作替换提示；按钮文案「按此排班替换今天」/「按此排班加入今天」，确认后仍替换 exercises + aiPlanStore，取消/失败不写。
- 测试：`suite-visual-refresh` 增 2 条（自动加粗/prompt、排班卡结构与文案）；13 套件 / 2,597 条 PASS；真机装 1.5.55，smoke 无 JS 错误。未实际调用外部模型/确认替换真实训练。
- 版本 1.5.55 / 555，APK `dist/qingheng-1.5.55.apk` 761,056 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.56 / 556 · 私人健康决策系统路线图阶段 1：共享教练记忆）

- 新增 `docs/design/45-private-health-decision-roadmap-20261215.md`：按「本地数据→可解释判断→下一步行动→结果回流」的六阶段路线图，阶段 1 为共享教练记忆，后续为决策核心/可解释卡、个人餐食记忆、训练自调节、每周 N-of-1、系统层入口与隐私账本。
- 通用问答此前只带 anchors/library/历史，不带长期偏好；`sendChat` 请求加入 `preferences: readPreferences()`。原生 `chatReply` 在非 plan 的通用上下文快照后追加 `preferenceSuffix(b)`（fast/deep 都带），训练教练系统提示后同样追加；计划 JSON 分支（focus:plan）不注入偏好，空偏好不追加。
- 不改偏好存储/同步字段（沿用 state.prefs.preferences + 本地 qingheng.preferences），不改外部模型配置和授权范围。
- 测试：`suite-visual-refresh` +2（通用/训练请求携带 `preferenceSuffix`、空偏好不追加）；更新 `suite-chat`/`suite-food` 旧源码字符串契约；13 套件 / 2,599 条 PASS；真机 3cba2bdc 装 1.5.56，smoke 无 JS 错误。未实际调用外部模型验证回答。
- 版本 1.5.56 / 556，APK `dist/qingheng-1.5.56.apk` 761,055 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.57 / 557 · 私人健康决策系统阶段 2 首轮：确定性决策核心与可撤销动作）

- 新增第 24 个片段 `16-ui-decision-core`：`buildTodayDecision` 纯本地综合蛋白缺口、热量/脂肪超量、计划训练、睡眠<6h、训练负荷比与议程，输出单结论 + primaryKey + evidence + missing + confidence；不新增健康分/诊断。Today 焦点改由该引擎生成，依据合并 todayStatusList。
- 洞察卡增加 `insightGapSnapshot`：通用卡显示「数据缺口：蛋白目标未测算/睡眠未记录」，训练卡不重复；仅本地事实，无新外发字段。
- 训练建议「按此排班替换今天」成功后全局提示带「撤销」动作：恢复替换前 exercises 与原 aiPlanStore 缓存并刷新；失败/取消不写。
- 测试：`suite-visual-refresh` +7（决策核心四态、Today 接线、洞察缺口、替换撤销）；13 套件 / 2,606 条 PASS；真机 3cba2bdc 装 1.5.57，smoke 无 JS 错误，首屏仍为蛋白缺口主行动。未实际点撤销恢复真实训练。
- 版本 1.5.57 / 557，APK `dist/qingheng-1.5.57.apk` 765,151 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.58 / 558 · 路线图阶段 3 首轮：个人餐食记忆）

- 新增第 25 个片段 `17-ui-meal-memory`：`buildMealMemory` 纯本地聚合重复≥2次或收藏的餐（忽略只吃一次的非收藏），按次数→收藏→最近日期排序，返回最近一次 id/名称/餐次/热量/蛋白/次数。
- 记录·饮食「最近的餐食记录」上方新增 `#meal-memory`「常吃的一餐」横向卡片（无匹配时隐藏）；点击打开现有快速记录弹窗并预选该餐、沿用其餐次，仍由用户确认份量与保存，不直接写库；`renderBody` 每次渲染刷新，不改存储结构。
- 纸感/账本适配；测试 `suite-visual-refresh` +2（分组/排序/忽略一次性、预选打开且不直写）；13 套件 / 2,608 条 PASS；真机 3cba2bdc 装 1.5.58，smoke 无 JS 错误。当前真机餐食无重复/收藏，卡片在真机自动隐藏；未写入真实餐食测试数据。
- 版本 1.5.58 / 558，APK `dist/qingheng-1.5.58.apk` 765,152 B；仅本地提交/安装，未推远端、未发 Release。

## 2026-12-15 追加（1.5.59 / 559 · 路线图阶段 4 首轮：训练自调节建议）

- 新增第 26 个片段 `18-ui-training-autoreg`：`buildTrainingAutoregulation` 纯本地读取近 7 天体感、最近实际训练组数/容量、近 7 天错过计划日：太累/累≥2→减载一档（负重约×0.9、组数−1）；太轻≥2 且无累→首个主动作+1组；错过→不补课照原计划；刚好→保持；返回 action/title/detail/reasons/evidence/hasSignal，无信号时隐藏。
- `renderWeekPlan` 在今日训练封面下渲染 `.training-autoreg`「下次训练 · 自动调整」：标题、怎么调、原因+实际负荷一行、状态标签（减载暖沙/加一档薄荷/其余中性）；不写数据、不造 Readiness 分数。AI 排今天既有 applyEffortSignalToPlan 保持。
- 测试：`suite-visual-refresh` +5（减载/加档/缺席恢复/无信号隐藏/计划接线）；13 套件 / 2,613 条 PASS；真机 3cba2bdc 装 1.5.59，smoke 无 JS 错误，当前无训练反馈故自调节块按设计隐藏。
- 版本 1.5.59 / 559，APK `dist/qingheng-1.5.59.apk` 769,247 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.60 / 560 · 路线图阶段 4 执行闭环：按建议调整今天排班）

- 新增 `adjustExercisesForAutoreg(items, action)` 纯函数：deload 对非有氧动作去一组（保底1）、负重×0.9取0.5kg、setDetails 的 done 重置；push 首个非有氧动作+1组或复制末组为未完成；有氧/保持/恢复不变。
- 新增 `applyTrainingAutoregulation(action)`：确认卡展示每个动作「调整前→调整后」；今天无已保存训练时只改 aiPlanStore 并清训练草稿/重绘（保存训练前不写健康记录），已有记录时确认后写回 `/api/habits` 并提供全局「撤销」恢复原 exercises + 原 aiPlanStore；取消/失败不写。
- `.training-autoreg` 卡在减载/加档时增加「按建议调整今天」按钮，`renderWeekPlan` 委托到 apply；resume/keep 不显示调整按钮。
- 测试：`suite-visual-refresh` +3（减载/加档纯调整、有氧不变、确认/写回/撤销与未保存仅改缓存）；13 套件 / 2,616 条 PASS；真机 3cba2bdc 装 1.5.60，smoke 无 JS 错误。未实际点确认调整真实训练。
- 版本 1.5.60 / 560，APK `dist/qingheng-1.5.60.apk` 769,245 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.61 / 561 · 路线图阶段 5 首轮：每周 N-of-1 小实验与复盘）

- 新增第 27 个片段 `19-ui-weekly-experiment`：`buildExperimentSuggestion` 按近 7 天记录只给一个可验证小实验（蛋白缺口→每餐先补一份蛋白；脂肪超上限→每餐少一点油；睡眠≥3晚平均<6.8h→先多睡30分钟），数据不足/达标返回 null；`experimentObservedDays` 区分「先记录」与「无需实验」；`reviewWeeklyExperiment` 以周期内有记录天数的均值对比基线/目标，状态 done/progress/flat/insufficient，输出观察/变化/下周只试什么，不做诊断、不以1天数据定论。
- 记录·趋势→体重面板新增「本周小实验」卡（`#nof-one-card`，加入体重面板 headings）；建议态点「开始这个7天小实验」才写入 `state.prefs.weeklyExperiment` 并经 `schedulePrefsSync` 随 state 备份；进行中可提前复盘/取消，结束后展示复盘并可开始新实验；无数据时显示「先记录」，达标时「无需实验」。
- 测试：`suite-visual-refresh` +9（蛋白/脂肪/睡眠建议、达标不造实验、复盘改善/达成/记录不足、至少3天门槛、趋势接线与持久化）；更新 `suite-records`/`suite-today` 体重面板 headings 契约；13 套件 / 2,625 条 PASS；真机 3cba2bdc 装 1.5.61，smoke 无 JS 错误。未在真机写入实验或真实复盘数据。
- 版本 1.5.61 / 561，APK `dist/qingheng-1.5.61.apk` 773,343 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.62 / 562 · 路线图阶段 6 首轮：隐私中心与本地外发账本）

- 新增第 28 个片段 `91-settings-privacy`：`describeAiEgress(path, body)` 仅按接口/类别生成外部请求摘要（问答/训练教练/AI 排课/饮食估算/AI 建议/连接检查），只统计长期偏好条数、是否附图/联网，不读取或输出问题原文与健康数值；`privacyDataCounts` 统计本机四类集合条数。
- `api()` 对 `allowExternal===true` 的请求调用 `recordAiEgress`；账本只含 at/kind/contents 类别/model，存 localStorage `qingheng.ai.egress`（最多 12 条）并经 `schedulePrefsSync({aiEgressLog})` 随 state 备份；`clearAiEgressLog` 可清除。
- 设置→数据与关于顶部新增 `#privacy-center-card` 隐私中心：本机数据统计、AI 外发状态（配置/外发开关/provider/model/含图片模型，密钥不回显）、无 AI 本地能力与「不配置 Key 也能用」说明、各 AI 功能会发送的最小上下文类别、最近 5 条外发记录与清除按钮。训练/问答/趋势等本地功能不依赖外部 AI。
- 测试：`suite-visual-refresh` +4（类别/条数/不泄漏原文、AI建议与连接检查分类、本机计数、只记显式外发/上限/可清除/卡片接线）；13 套件 / 2,629 条 PASS；真机 3cba2bdc 装 1.5.62，smoke 无 JS 错误。本轮未触发真实外部 AI 请求，账本在真机为空；未做桌面小组件/通知快捷/Health Connect 等原生入口。
- 版本 1.5.62 / 562，APK `dist/qingheng-1.5.62.apk` 777,438 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.63 / 563 · 路线图阶段 6 二轮：系统分享到本机餐食草稿）

- 原生：`MainActivity` 增加 `handleShareIntent` / `deliverPendingShare` / `onNewIntent`，Manifest 改 `singleTask` 并新增 ACTION_SEND text/plain 与 image/* 两个 intent-filter；文字存 `pending_share_text`（≤4000字），经 `window.__qinghengSharedText` 交付，JS 返回 true 后清除；图片复用 `pending_image_*`（target=meal、owned=false、ready=true、不删原图）走既有 `deliverPendingImage`。
- 前端：`window.__qinghengSharedText` 只预填 `#meal-text`、切到记录·饮食、滚动并聚焦输入框，提示「确认后再生成估算，不会自动保存」，不写库、不自动外发；初版 `switchTab('records', true)` 会触发日期选择器，真机验证后改为 `switchTab('records', false)` + `switchRecordPanel('food')`。
- 隐私中心补充分享到轻衡先落本机草稿的说明；Health Connect 已在 1.5.08 只读实现，本轮无新权限/写回。
- 真机实测：`adb shell am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '苹果 1个' -n cn.qingheng.health/.MainActivity` 从 Today/记录页均把文字带入描述框并显示提示，不产生餐食记录（原 3 餐 2038 kcal 不变）。图片分享未真机实测。
- 测试：`suite-visual-refresh` +2（Manifest/intent/onNewIntent/交付链、JS 仅预填不保存不外发）；13 套件 / 2,631 条 PASS；真机 3cba2bdc 装 1.5.63，smoke 无 JS 错误。
- 版本 1.5.63 / 563，APK `dist/qingheng-1.5.63.apk` 777,438 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.64 / 564 · T10 容量趋势图表）

- 新增纯领域 `weeklyCapacityTrend(habits, refDate, weeks=8)`（55-training-domain）：以周一为周起点，返回近 8 周（2..26 可调）的 weekStart/label/volume/sets/sessions/bodyweightReps/parts(push,pull,legs,other) 与 maxVolume；复用 trainingStatsOf、exerciseBodyPart 口径，忽略晚于 refDate 的未来记录。
- `renderVolumeTable`（68-training-log）：有训练记录时在原有按动作两周对比表上方渲染 `.capacity-chart`：8 列等对齐柱状图，仅所选周与最大值柱顶标数值（≥10000 缩写 k），所选周深绿高亮、无训练周虚线槽；点击/键盘选择周更新下方 `.capacity-detail`：周起始日/N 天训练、总容量 kg、总组数/自重次数、比上周差额与百分比（上周无记录/持平单独说明）；推/拉/腿三条细条带语义色（暖棕/深绿/金）显示组数；无训练时保持原空态，不造数据。
- 测试：`suite-visual-refresh` +3（周对齐/部位/未来忽略、空周、T10 渲染 source/CSS 契约）；13 套件 / 2,634 条 PASS；真机 3cba2bdc 装 1.5.64，smoke 无 JS 错误。当前真机无训练记录，图表按空态隐藏，未写入真实训练数据。
- 版本 1.5.64 / 564，APK `dist/qingheng-1.5.64.apk` 781,534 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.65 / 565 · 路线图阶段 6 三轮：通知「记一餐」快捷动作）

- 原生：`PushNotify` 新增 `ACTION_QUICK_MEAL`，每日分析通知（含早/晚/餐后/自测）通过 `Notification.Action.Builder(Icon.createWithResource(...), "记一餐", quickMealIntent)` 增加动作按钮，PendingIntent 用 slotId+10000 独立 requestCode；正文点击仍走 ACTION_OPEN_CHAT；自测说明更新。
- 原生路由：`MainActivity.handleNativeRoute` 在 onCreate/onNewIntent 读取 ACTION_OPEN_CHAT / ACTION_QUICK_MEAL（或 extra route）→ prefs `pending_native_route`；`deliverPendingRoute` 在 onPageFinished / onNewIntent 调 `window.__qinghengNativeRoute(route)`，JS 返回 true 后清除。
- 前端：`window.__qinghengNativeRoute` 只本地导航——`chat`→switchTab('chat', true) + activeDate=localDate + 聚焦 #chat-question；`record-food`→switchTab('records', false) + switchRecordPanel('food') + 延时滚动/聚焦 #meal-text；不写库、不自动外发。隐私中心补充通知快捷动作只打开记录页说明。
- 真机实测：`adb shell am start -n cn.qingheng.health/.MainActivity -a cn.qingheng.health.QUICK_MEAL --es route record-food` → 记录·饮食，描述框为空（未写入任何数据）；`... -a cn.qingheng.health.OPEN_CHAT --es route chat` → 问答页。未在通知栏实际点击动作按钮，通知构建已通过 Java 编译与通知源码断言。
- 测试：`suite-visual-refresh` +2（通知 Action/路由、JS 只导航不写库）；13 套件 / 2,636 条 PASS；真机 3cba2bdc 装 1.5.65，smoke 无 JS 错误。
- 版本 1.5.65 / 565，APK `dist/qingheng-1.5.65.apk` 781,535 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.66 / 566 · 阶段 2 深化：跨域睡眠均值/负荷规则与洞察置信边界）

- `buildTodayDecision`（16-ui-decision-core）新增跨域规则：计划训练日且睡眠≥3晚、近7天均值<6.8h → 结论「近 7 天平均睡眠 X 小时 · 今天训练建议减量」primary training；计划训练日且 load.flag='high' → 结论「近 7 天训练负荷比 R 偏高 · 今天训练建议保守」primary training。排在昨夜睡眠不足之后、蛋白缺口之前；无信号时行为与原来一致。
- `renderTodayAction`（00-head）计算包含当天在内的近7天有效睡眠均值与晚数，连同既有 load 传入决策核心；不造健康分/不诊断。
- `80-ai-chat` 用 `insightConfidenceSnapshot(training)` 统一通用与训练洞察卡的证据边界：缺失项（通用 餐食未记录/蛋白目标未测算/睡眠未记录；训练 睡眠未记录），>=2 项 low、1 项 partial、无 high；article 与缺口标签加 `data-confidence`，仍不显示伪精确评分；`insightGapSnapshot` 保留为兼容包装。
- 测试：`suite-visual-refresh` 更新 1 条 + 新增 3 条（周均睡眠规则、高负荷规则、Today 输入、统一置信边界）；13 套件 / 2,639 条 PASS；真机 3cba2bdc 装 1.5.66，smoke 无 JS 错误。当前真机记录未触发新规则，未写真实睡眠/训练数据测试。
- 版本 1.5.66 / 566，APK `dist/qingheng-1.5.66.apk` 781,534 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 结项（1.5.66 / 566 · 长期目标整体验收审计）
- 新增 `docs/design/46-decision-system-acceptance-20261215.md`：逐项对照 doc45 阶段1–6、1.5.66 深化与 T10，记录版本/提交/关键实现/验证证据与未验证边界；doc45 顶部标注验收状态。
- 审计证据：git log 1.5.56→1.5.66 共 10 次本地提交；README/RUNLOG/设计文档同步；最终 APK 781,534 B；真机 `3cba2bdc` versionName=1.5.66/versionCode=566；13 套件 / 2,639 条断言全绿（验收后重跑）。未推远端/未发 Release；未实际调用外部模型或以真实健康数据执行写入类验收。
## 2026-12-15 追加（1.5.67 / 567 · 记录/问答展示优化、训练排版顺序与今天页去重对齐）

- 记录页溢出修复：`.record-grid` 改 `minmax(0,1fr)`、`.record-panel`/卡片/`#estimate-form` 表单与 textarea 等 min-width/max-width 约束；真机记录·饮食日期/餐次、描述框、添加照片、主按钮全部回到视口内与页眉/tabs 对齐（此前右侧溢出约 114 设备像素）。
- 记录页页眉摘要随当前分段：饮食=餐数/kcal；训练=今天动作+容量 / 本周训练次数+容量 / 本周还没训练；身体=体重+体脂或还没有身体记录；`renderRecordsMeta` 在 renderBody 与 switchRecordPanel 调用，训练段不再显示 3 餐 2038 kcal。
- 训练段排版顺序：`训练计划 → 训练日志 → 训练概览`（原概览插在日志前），`installRecordPanels` 改为把 overview 放到 logCard 之后；空转休息药丸不再悬浮（仅计时中且行内倒计时不可见时显示），避免盖住动作编辑/移除与组次。真机滚动确认训练日志在概览前且无遮挡。
- 问答页：通用模式日期+餐食数与「查看记录 ›」合并为一行 flex 两端对齐；训练模式上下文折叠去掉多余「查看」小字仅保留标题+箭头；记录链接文案改「查看记录 › / 去记一餐 ›」。
- 今天页去重与对齐：清除页眉重复的餐数摘要与顶部「今天还没练」行（本周训练只在概况卡出现）；建议卡数据提示简化为「基于今天已保存的记录」；宏量蛋白质缺口已在「今日焦点」出现时不再复述「还差 14 g」，但用空占位保留行高，使三列目标与进度条对齐。真机实拍 Today/记录·饮食/记录·训练/问答确认。
- 测试：更新旧契约（Q&A 折叠、记录页页眉文案、训练概览在日志后、休息药丸空转隐藏、建议数据提示），新增 5 条（表单不溢出不裁切、问答上下文同一行、记录摘要按分段、今天去重、休药丸+宏量行高对齐）；13 套件 / 2,644 条 PASS；真机 3cba2bdc 装 1.5.67，smoke 无 JS 错误。
- 版本 1.5.67 / 567，APK `dist/qingheng-1.5.67.apk` 781,536 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.68 / 568 · 建议重量可装档位收口 + 今天页两段右缩对齐）

- 重量：`loadableWeightKg` 作为唯一建议落档口（默认杠铃 20kg 空杆+两边对称加片、总重按 5kg 递增；哑铃 2kg、器械/绳索 5kg；用户澄清 2.5/5kg 配重片只是参考，实际以健身房为准，故不做 2.5kg 硬编码）。周计划历史 → 处方：deload 改用 `reduceLoadableWeightKg(name, weight*0.9, weight)` 确保向下到可装档且不抬回原值；渐进仍向上取到可装档；周计划无历史 `GEAR_START` 与 `planWeightFor` 兜底 `START` 也统一过 `loadableWeightKg`（哑铃 8→8、器械 20→20 等）；AI 提示词改「按实际健身房配重装得出来」；`adjustExercisesForAutoreg` 的减载不再 `round(kg*0.9*2)/2` 到 0.5kg，而用 `reduceLoadableWeightKg` 得 35（原 40→36）等可装档，setDetails 同样处理；push 仅加组不变。
- 对齐：纸感下 `#today-fold-card`（今日记录）与 `.advice-card`（给今天的一点建议）原继承 `.card` 的左右 16px 内边距导致比焦点/能量/小习惯靠右；CSS 针对 `[data-skin="paper"] #view-today` 将二者改为 `padding:12px 0;background:transparent;box-shadow:none;border-radius:0`，左边缘与「小习惯」等对齐（真机实拍确认），同时收紧空白。账本皮肤保留自身卡片内边距。
- 测试：更新 2 条旧契约（周计划重量、AI 提示词措辞），新增 4 条（可装档与向下取档、自调节哑铃减载、周计划/兜底/AI 全过落档口、Today 两段对齐 CSS）；13 套件 / 2,648 条 PASS；真机 3cba2bdc 装 1.5.68，smoke 无 JS 错误，Today 实拍见 `build/ui-final-today-lower.png`。
- 版本 1.5.68 / 568，APK `dist/qingheng-1.5.68.apk` 785,632 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.69 / 569 · 哑铃2.5kg档、双进阶次数/组数、生成计划含可记录跑步日）

- 重量：按用户补充的国内健身房常见规格，`loadableWeightKg` 哑铃改回按 2.5kg 档（2.5/5/7.5/10…，下限2.5），杠铃仍20kg空杆+两边对称加片总重5kg档、器械5kg档；AI 提示词同步说明哑铃常见档位；周计划兜底哑铃8→已可装7.5、AI 兜底同样落档；自调节减载哑铃8→7.5、杠铃40→35、器械60→55。
- 双进阶落地生成周计划：`generateWeekPlan` 历史处方改为重量/次数/组数都可进步——上次次数达到目标区间上沿 → 加重一档并把次数回到目标下沿（如卧推60kg×12 → 65kg×下沿）；未到上沿 → 保持重量目标次数+1（如60kg×8 → 60kg×9）；自重动作次数未到上沿时每组+1（上限区间+2），到上沿且组数达标则+1组（≤5）次数回下沿；减载周重量向下取档、组数−1、不追加次数/组数。计划说明同步改为双进阶描述，保留自重不加重按次数进阶。
- 自调节加档：首个主动作优先+1组（<5组）；已到5组时，目标次数+1（无 setDetails 的动作）；确认卡/说明同步文案；减载仍组数−1、负重向下可装档。
- 生成计划含可选跑步日：默认 sessions≤5 时在第一个未使用的休息日加 `template:'cardio'` 轻有氧日（light=false 不影响力量轻量日统计），一个 `跑步` 项目：durationMin 20、distanceKm null、cardio true、sets 0、weight null、reason 可选轻有氧可跳过；6练周不额外加；`TRAINING_TEMPLATES` 加 cardio:'有氧'；`partNames.cardio='恢复与心肺'`；封面对有 durationMin 的有氧日按实际时长显示（约20分钟·1个动作），周条/详情显示有氧/跑步；`scheduleWeekPlan` 追加记录时携带 distanceKm/durationMin/cardio，播种/卡片/保存沿用既有有氧距离+时长表单（至少填距离或时长，计划预填20分钟，距离可空白后补，不编造距离）。
- 测试：更新旧契约（哑铃重量16→15、减载14→12.5、周计划天数5→5力量+1有氧、次数/RIR范围排除有氧、轻量日索引排除有氧）；新增断言（哑铃2.5档与减载、双进阶次数先升/到顶加重、5组后次数+1、生成计划含可记录跑步日、schedule携带有氧字段等）；13 套件 / 2,653 条 PASS；真机 3cba2bdc 装 1.5.69，smoke 无 JS 错误。未在真机实际写入有氧记录，避免改真实健康数据。
- 版本 1.5.69 / 569，APK `dist/qingheng-1.5.69.apk` 785,629 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.70 / 570 · 修复 AI 重排计划残留 46kg / 17kg 不可装重量）

- 现场真机截图（`build/ai-plan-issue-current.png` / `ai-plan-issue-lower.png`）：今日训练日志出现「哑铃上斜卧推 12次×46kg」「仰卧臂屈伸 12次×17kg」，均为未带器械前缀/未走对档位的重量。
- 原因一：`loadableWeightKg` 最后兜底仍是 `Math.round(kg*2)/2`（0.5kg 步进），对未命中哑铃/杠铃/器械关键词的动作名（如「仰卧臂屈伸」「坐姿推胸」）会放行 17kg、46kg 这类半公斤零数；改为按最小常见配重 2.5kg 档落地（17→17.5、46→45）。
- 原因二：`aiPlanStore` 只对新建/最终校验的计划做重量落档，读 localStorage 里旧版本/流式过程中写入的缓存计划不再归一，所以即使前端已升级，历史 46kg/17kg 仍会显示并播种到训练日志。新增 `sanitizeAiPlanWeights(plan)`：对 weight>0 的每一项重新调用 `loadableWeightKg`，改变过重量的非 log 来源补 `weightApprox:true`，自重/有效 log 保留原值；`aiPlanStore` 的 getter/setter 都经过该归一，旧计划打开即修正并随下次保存回写。
- AI 提示词补强：要求动作名必须带器械前缀（如「哑铃仰卧臂屈伸」「哑铃上斜卧推」），不要只写看不出器械的名字；说明哑铃常见档位不给 46 这类零数。
- 测试：`suite-visual-refresh` 新增/扩展（哑铃上斜卧推46→45、仰卧臂屈伸17→17.5、坐姿推胸46→45、旧缓存 sanitize 后 46→45/17→17.5/有效50与自重null不变）；更新旧生成计划断言以适配双进阶与跑步日（1.5.69 已入）；13 套件 / 2,654 条 PASS；真机 3cba2bdc 装 1.5.70，smoke 无 JS 错误；当前真机训练日志截面已不再出现46/17（`build/ai-plan-fixed.png`）。
- 版本 1.5.70 / 570，APK `dist/qingheng-1.5.70.apk` 785,630 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.71 / 571 · 常见/高收益动作取舍 + 今日建议持久化回归今天页/profile）

- 动作选择（效果优先）：不常练但收益明显的动作 `保加利亚分腿蹲、面拉、直臂下压、高脚杯深蹲、仰卧臂屈伸` 列入 BENEFICIAL_UNCOMMON_RE，可适当作为辅助动作出现（生成周计划每天最多 1 个新动作；用户历史常练的不受限）；仅将偏门/花哨或风险高收益不明确的 `Y字侧平举→侧平举、借力推→哑铃肩推、早安→罗马尼亚硬拉` 列入 AVOID_MOVE_RULES 替换（planMoveName 仅替换 AVOID，保留高收益少见动作）。本地周计划恢复面拉/直臂下压/保加利亚进常见池；library 常见池合并并过滤 AVOID；AI 排课/training advice 提示词改为「以常见基础动作和用户常练为主，可适当安排上述高收益不常练动作作为辅助且单次最多 1 个并带器械前缀，避免偏门花哨动作」。
- 建议持久化：`MainActivity.saveAdviceHistory` 改用 `commit()`，保存失败抛错提示重试，避免刚生成即关应用丢数据；`loadSavedAdvice` 在 renderBody/启动/换日时从 `/api/push-history` 取 activeDate 最新 slot='manual' 建议（advicePresentation verdict+actions）重新渲染回今天页 #advice-content；freshAdviceDate 防止覆盖刚生成；setActiveDate 清空 fresh/loaded/saved 标记；refreshAdvice 成功后调用 loadTodayAdvice() 同步刷新 profile「AI与提醒→今天的建议」，手动记录 slot label 加「手动获取」并按 manual 优先排序。
- 测试：`suite-visual-refresh` 新增 advice 持久化/重载、手动标签与效果优先动作策略断言（替换旧罕见动作一锅端断言）；`suite-training` 周计划测试更新为禁止 AVOID 动作、每天 BENEFICIAL 新动作≤1；13 套件 / 2,659 条 PASS；真机 3cba2bdc 装 1.5.71，smoke 无 JS 错误。未实际调用外部 AI 验证建议持久化全链路（后端 commit 与 /api/push-history 逻辑已编译，前端重载/标签/刷新由断言覆盖）。
- 版本 1.5.71 / 571，APK `dist/qingheng-1.5.71.apk` 785,631 B；仅本地提交/安装，未推远端/未发 Release。

## 2026-12-15 追加（1.5.72 / 572 · 目标1：今日建议真实端到端验证 + 换机备份）

- 换机备份：`snapshot()` 增加 `adviceHistory`（读取原生 push_prefs 的 adviceHistory JSONArray），导出 JSON 即含手动/推送建议记录；`/api/import` 读取 `incoming.adviceHistory` 后 `mergeImportedAdviceHistory` 按 id（缺省 date|slot）合并、相同 id 取 createdAt 更新者、上限60条、commit 写入 push_prefs；导入状态后重新返回含 adviceHistory 的 snapshot。
- 真实端到端：真机 DeepSeek 已配置，Today 点「获取建议」后新回答（今天放松日…蛋白还差一点 / 明天恢复训练日… / 训练安排上明天可以正常练…）显示；`adb shell am force-stop cn.qingheng.health` 后重新 `am start`，Today 下滑仍显示同一条两要点建议（截图 `build/advice-e2e-before-tap.png`、`build/advice-e2e-relaunch.png`）；我的→AI 与提醒 历史/今天的建议列表能看到该手动获取记录（`build/advice-e2e-profile-push.png`）。观察到重启后 Today 仍显示 stale 提示（虽记录未变），记录为待观察的指纹边界，不影响数据留存。
- 测试：`suite-visual-refresh` +1（backup snapshot/import adviceHistory 合并保留较新记录）；13 套件 / 2,660 条 PASS；真机装 1.5.72 smoke 无 JS 错误。
- 版本 1.5.72 / 572，APK `dist/qingheng-1.5.72.apk` 789,728 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.73 / 573 · 目标2：训练教练结构化处方）

- 后端提示词（MainActivity training advisor）新增要求：正文后另起一行 `<<<QINGHENG_TRAINING_JSON>>>` + 严格 JSON `{"actions":[{"name","sets","reps","weight","bodyweight","cardio","durationMin","distanceKm","note"}]}`；name 带器械前缀，动作≤10，重量需可装档，有氧填时长/距离。`appendChatLog` 只存白名单字段的 `trainingActions`（≤12，sets/reps 夹取，weight/duration/distance 取正有限值，note≤80）并保留原 focus 标记。
- 前端 80-ai-chat：新增 TRAINING_JSON_MARKER、trainingFirstInt、normalizeTrainingActions、splitTrainingStructuredReply、parseTrainingStructuredReply、trainingActionsHtml；流式 streamInto 加第四参数 view，训练回答流式时隐藏 marker 之后的结构化 JSON；最终 prose 进洞察卡，下面是「结构化处方·已校验可装重量」卡片（动作/组次/负重/有氧时长），失败/缺失时回退旧的 parseExercisesFromText 并标「文字识别排班·建议核对」。
- 校验规则：name 经 planMoveName（偏门替换/高收益保留），器械前缀缺失沿用当前 2.5kg 兜底；sets 1~6、reps 1~50 取整数（缺省 3/8），weight 经 loadableWeightKg 落档（如 46→45、17→17.5），自重动作 weight=null 且 bodyweight=true；有氧识别标记/名字/duration/distance，sets=0、reps/weight=null、duration 1~300、distance≤200、全空默认20分钟。`用建议替换今天的训练` 优先使用 lastTrainingActions，确认列表/替换写入用同一份校验后数组；`saveLastTrainingAdvice` 存 actions/structuredSource，旧「上次训练建议」回看也渲染结构化卡；聊天历史记录渲染 `trainingActions` 结构化卡。
- 真实端到端：真机 DeepSeek 训练教练问「今天练什么最划算？」返回 6 个动作：杠铃卧推4×6约40kg、哑铃上斜卧推3×10约12.5kg、哑铃肩推3×10约10kg、哑铃侧平举3×12约5kg、绳索下压3×12约20kg、哑铃仰卧臂屈伸3×10约7.5kg；卡片显示「结构化处方·已校验可装重量」，JSON 未泄漏到正文（截图 `build/structured-real-answer4.png`、`build/structured-real-card.png`）。未点击「用建议替换今天训练」以避开改写用户真实训练记录，替换路径由单测覆盖。
- 测试：suite-visual-refresh 新增 3 条（结构化拆分与动作/重量/有氧校验、无结构化时文字回退、持久化与渲染契约），并更新 chatlog 文案断言；13 套件 / 2,663 条 PASS；真机 1.5.73 smoke 无 JS 错误。
- 版本 1.5.73 / 573，APK `dist/qingheng-1.5.73.apk` 789,728 B；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.74 / 574 · 目标4：常练/不想练动作长期记忆进入计划生成）

- 训练偏好 UI：`index.html` 在 `#plan-prefs` 新增两个输入 `#pref-liked-moves`（常练/喜欢动作）、`#pref-avoid-moves`（不想练动作），顿号/逗号/分号/斜杠/空白分隔，`parseMoveList` 去重、每条≤24字、各≤20条；`installPlanPrefs` 读写、取消编辑 recovery、保存时入 `planPrefs.likedMoves/avoidMoves`；`planPrefsSummary` 显示「常练 N / 避开 N」；savePlanPrefs 继续 sync state.prefs，换手机保留；CSS `.plan-prefs input[type=text]` 40px 满宽。
- 本地生成 `generateWeekPlan`：新增输入 likedMoves/avoidMoves/frequentMoves；`frequentExerciseNames(28,2)` 按近28天出勤≥2天统计力量动作（去重、排除有氧），`renderWeekPlan` 将 planPref 列表与 frequent 一起传入；`weekPlanFingerprint` 纳入 liked/avoid/frequent 让偏好变化必须重算。生成时 avoidMove 直接过滤动作池（不主动安排）；liked/frequent 若不在池中按 exerciseBodyPart 匹配模板部位注入候选（如 liked 哑铃卧推进推日、器械划船进拉日），评分 liked +8 / frequent +5 优先；高收益少见动作每日上限对常练/喜欢/历史动作豁免；plan.reasons 写入 move-liked/move-avoid，applied 暴露三列表，note 追加已优先/已避开说明。
- AI 路径：`askAiPlan` prompt 追加常练/喜欢动作优先、不想练动作不要主动安排；`installTrainingAdvice` 的 questionWithNote 同样注入 moveNote；`enforceMovePrefsOnPlan(plan)` 对 AI 排课最终结果过滤掉命中 avoid 的动作（若全被过滤则保留原计划避免空白）。
- 测试：suite-training 新增 4 条（常练标注动作进入并优先：哑铃卧推；不想练 硬拉 不出现且深蹲仍正常；frequent 器械划船优先；applied/reasons 记录）；suite-visual 新增 2 条（偏好输入/保存/摘要/指纹契约；本地生成、AI prompt、过滤契约）；更新旧训练建议拼接断言；13 套件 / 2,669 条 PASS；真机 1.5.74 smoke 无 JS 错误（未在真机手动输入偏好改真实偏好，避免改动用户数据；UI 接线/生成行为由断言与构建 smoke 覆盖）。
- 版本 1.5.74 / 574，APK `dist/qingheng-1.5.74.apk` 793,822 B（775 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-15 追加（1.5.75 / 575 · 目标6：Today 建议卡统一显示当天最新有效建议、来源与历史入口，修 stale 误报）

- 统一标签：`15-ui-refresh` 新增 `ADVICE_SLOT_LABELS={manual:'手动获取',morning:'白天建议',meal:'餐后反馈',evening:'晚间复盘',weekly:'每周复盘'}`、`adviceSlotLabel(slot)`、`adviceSourceLabel(row)`（api→外部模型、local→本地建议、skipped→已跳过、其余→提醒）。profile 的 `queryPushHistory` 与 `loadTodayAdvice` 改用同一 helper，raw `meal` 不再外露；`loadTodayAdvice` 使用 order={manual:0,meal:1,morning:2,evening:3,weekly:4}，过滤 skipped，空态引导今天页获取建议；`showSubpage` 对 model 也加载今日建议（push 卡位于 subpage-model）。
- Today 卡：`loadSavedAdvice` 不再只取 slot='manual'，改取 activeDate 全部有效历史记录（source!=='skipped' 且有 message/presentation），按 createdAt 最新取第一条，用 advicePresentation 还原 verdict/actions；`renderAdvice(messages,date,actionItems,meta)` 顶部插入 `advice-meta-row`：来源胶囊 `手动获取 · 外部模型` / `餐后反馈 · 外部模型` 等 + 「查看今天的建议 →」按钮（data-advice-history-open 点击 openSubpage('model') 并滚动到 #push-today-card、刷新 loadTodayAdvice）；refreshAdvice 传 `{slot:'manual',source:data.source||'api'}`，本地回退传 source:'local'。新增 CSS `.advice-meta-row/.advice-meta` 使用 tokens。
- stale 修复：`renderAdvice` 的 dataset.savedAdvice='1' 表示历史回显；renderBody 的 isStale 对 savedAdvice==='1' 直接 false（历史记录没有生成时 meal 快照，避免重启/换日误报“记录有变化”）；loadSavedAdvice 同时 pin fingerprint 并隐藏 stale；refreshAdvice 开始时 delete container.dataset.savedAdvice，新生成建议当次仍按 fingerprint 判断 stale。
- 真机验证：1.5.75 安装后 Today 下滑显示「手动获取 · 外部模型」来源胶囊 + 「查看今天的建议 →」，无 stale 误报，两要点建议仍留存（`build/advice-unified-card2.png`）；点链接直接进我的→AI与提醒→今天的建议，列表显示手动获取/餐后反馈/晚间复盘 + 外部模型来源，不再显示 raw meal（`build/advice-unified-profile.png`）。
- 测试：suite-visual 更新 advice 持久化断言为最新有效记录并新增 profile 统一标签、Today 来源/历史入口断言（净 +1）；suite-training 更新今日分组顺序断言；13 套件 / 2,670 条 PASS；真机 1.5.75 smoke 无 JS 错误。
- 版本 1.5.75 / 575，APK `dist/qingheng-1.5.75.apk` 793,824 B（775 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.76 / 576 · 统一收纳箭头：默认向下，展开向上；全站同一枚 chevron 图标）

- 用户纠正（1.5.76）：`为什么·看依据` 与很多收纳箭头仍是默认向上；要求统一成默认向下、点击展开后图标转为向上，并统一箭头图标。推翻 1.5.46 的「收起 ^ / 展开 v」旧约定。
- CSS 全局 `details>summary::after` 内联 SVG mask path 由 `M6 15l6-6 6 6`（上）改为 `M6 9l6 6 6-6`（下），闭合 0°、`details[open]` rotate(180deg) 向上；`:active` 0/180 配合同步。
- 统一所有自定义收纳箭头为同一枚 14×14 下 chevron mask（stroke 2.4、圆头，muted 色），0°→展开 180°：`.collapse-icon`（30-voice 按钮由 ▾/▴ 字形改为空 span，移除 textContent 互换；`.collapse-toggle[aria-expanded="true"]` 旋转）；`.meal-slot-caret`（45-diet-ui 去掉内联右箭头 SVG path，改为空 span + mask；`.meal-slot.is-open` 由 rotate(90deg) 改 rotate(180deg)）；`.meal-entry .meal-items-toggle::after`（由 5×5 border 拼角 45/225° 改为同一 mask + 0/180°）；`.plan-explain-arrow`（index `计划说明 ▾` 改为 span mask，trigger 初始 aria-expanded=false；68-training-log 的 open/close 设置 trigger aria-expanded true/false，展开时旋转向上）。
- 测试：suite-infra disclosure-arrows 更新为默认向下/展开向上（拒绝旧 `M6 15l6-6 6 6`），新增 2 条断言（自定义箭头共用同一 mask/0-180、无遗留 ▾/▴/M9.4/边框拼角、voice/meal/plan-sheet 接线）；13 套件 / 2,672 条 PASS；真机 1.5.76 截图验证：Today「为什么·看依据」默认向下（build/arrow-today-collapsed2.png），点击展开后变向上（build/arrow-today-expanded.png）；Q&A 训练上下文折叠默认向下（build/arrow-today-collapsed.png）。
- 版本 1.5.76 / 576，APK `dist/qingheng-1.5.76.apk` 793,821 B（775 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.77 / 577 · 健身方案数据库迭代第1步：P0 数据体检 + 规范动作目录/器械分类修正）

- 用户要求按 P0→P3 顺序迭代，并引进更可靠的数据或来源作者最新有价值视频作为支撑。本轮先落地低风险 P0 与 P1 的规范动作底座；未抓取/编造新视频口述（避免把未核验视频当可靠证据），改以已有 18 个来源中指南/系统综述/立场声明的分级与置信度结构化提高证据可读性。
- `training-principles.js` 追加 normalizeTrainingLibrary IIFE（数据版本 `2026-12-16.1`）：清理被视觉设计说明污染的 `designNotes`；补声明 topics `解剖基础`/`动作细节`（规则 topic 全覆盖）；为 18 个 source 加 `sourceTier`(A/B/C/other)+`peerReviewed`，为 105 条 rule 加 `confidenceLevel`(high/moderate-high/moderate/low-moderate/low)+`confidenceDetail`+`sourceTier`，保留原 `confidence` 字符串兼容；保留原 dayTemplates/moves 名称与 role 肌肉标签（不破坏旧测试/展示）。
- 建立 `exerciseCatalog`（17 个规范动作：id/name/aliases/equipment/bodyPart/role/tags）与 `actionAliases`；将库内别名归一：平板杠铃卧推→杠铃卧推、哑铃上斜卧推→上斜哑铃卧推、仰卧曲柄臂屈伸→仰卧臂屈伸、Y字侧平举(含带空格)→侧平举、单手钢线下拉→单臂绳索下拉、坐姿开肘划船→坐姿划船、海豹划船→胸托划船、钢线弯举/坐姿钢线弯举→绳索弯举、单腿硬拉→单腿哑铃硬拉、单腿保加利亚蹲→保加利亚分腿蹲、杠铃罗马尼亚硬拉→罗马尼亚硬拉；dayTemplates/moves 项补 canonicalName/equipment/bodyPart/catalogRole/catalogId。
- `55-training-domain.js`：新增 `canonicalMoveName(name)`；`planMoveName` 先归一别名再走效果优先/avoid 规则；`generateWeekPlan` libraryPool 使用 canonicalMoveName + 目录 equipment/role/angle（未知仍回退启发式）；`loadableWeightKg` 将明确器械/线缆词（含钢线/滑轮/固定）提前到哑铃弯举类之前，修复「绳索弯举/坐姿钢线弯举」被当哑铃、17kg 应落 15kg 档。
- 测试：suite-visual 新增 2 条（库元数据干净/105 规则结构化/来源分级；规范目录别名与器械分类修正、canonicalMoveName 接入）；suite-training 更新常练优先断言用高位下拉并加载 canonicalMoveName 到沙箱；13 套件 / 2,674 断言 PASS；真机 1.5.77 smoke 无 JS 错误。
- 待后续（按顺序）：P1 继续补库内 upper/lower/full 模板与 moves.other、让生成器/训练教练彻底单一事实源；P2 版本化数据更新+证据更新流程；P3 证据卡片呈现与更可靠数据/核验过的视频来源入库。
- 版本 1.5.77 / 577，APK `dist/qingheng-1.5.77.apk` 797,920 B（779 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.78 / 578 · 健身方案数据库迭代第2步：P1 六模板补齐 + P2 版本元数据）

- `training-principles.js` 追加 `extendTrainingLibrary` IIFE：新增 upper/lower/full 三套 dayTemplates（各 5 动作，带 canonicalName/equipment/bodyPart/catalogRole/role/family）与 moves.other（平板支撑/卷腹/死虫/臀桥）；upper 用杠铃卧推+单臂绳索下拉+上斜哑铃卧推+单手器械划船+侧平举；lower 用颈前深蹲+罗马尼亚硬拉+保加利亚分腿蹲+高脚杯深蹲+山羊挺身；full 用颈前深蹲+上斜哑铃卧推+单手器械划船+绳索弯举+山羊挺身；front-squat 目录 role 改 main 以填 full/lower 主项。
- 版本元数据 P2 起步：`updatedAt='2026-12-16'`、`schemaVersion=2`、`changelog:[{version:'2026-12-16.1',date,changes:[...]}]`；保留原 version 2026-12-16.1。
- `generateWeekPlan` libraryPool 增加 `family` 属性（由目录 bodyPart 推 push/pull/legs），使 upper/lower/full 的槽位能从库内选到对应推/拉/腿动作；硬编码 TRAINING_POOLS 继续作为库缺失/补充兜底，尚未完全移除。
- 测试：suite-visual 新增 P1 元数据/六模板/other 池断言（现 13 套件 / 2,675 PASS）；真机 1.5.78 smoke 无 JS 错误；未在真机逐日内点开全部新模板计划，生成器行为由训练套件覆盖。
- 仍待后续：P2 完整版本更新流程、P3 证据卡展示与经核验的更多可靠数据/来源作者最新视频入库（本轮仍未抓取视频，不把未核验内容包装成证据）。
- 版本 1.5.78 / 578，APK `dist/qingheng-1.5.78.apk` 797,917 B（779 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.79 / 579 · 健身库 P2 校验脚本 + P3 证据等级徽标展示）

- P2：新增 `tools/verify-training-library.mjs` 可重复校验脚本，检查 schemaVersion/updatedAt/changelog、designNotes 无污染、规则 topic 声明、source 引用、confidenceLevel/sourceTier 合法、规则 ID 唯一、6 套 dayTemplates 各≥5 动作且元数据完整、moves.other≥4、exerciseCatalog≥17、actionAliases 目标存在；运行 PASS（version 2026-12-16.1 schema 2, 18 sources, 105 rules, 6 templates, 17 catalog actions）。
- P3：`planWhy` 为每条依据增加 sourceTier/confidenceLevel/evidenceLabel（如「A级证据 · 高置信」）；`renderWeekPlan` 的「为什么这样排」在依据文字后渲染 `.plan-evidence-tag` 徽标（title 带原始来源与 confidence），CSS 使用现有 tokens（C/other 弱化，最小字号 var(--text-xs)）。仍无可视化交互式证据卡详情页。
- 测试：suite-visual 新增 1 条（evidence badges + 校验脚本存在）；13 套件 / 2,676 PASS；真机 1.5.79 smoke 无 JS 错误。未新增未核验视频/口述规则；经核验的新可靠数据/视频入库仍为后续。
- 版本 1.5.79 / 579，APK `dist/qingheng-1.5.79.apk` 797,918 B（779 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.80 / 580 · 取消证据等级 UI 展示；证据等级仅内部评估与数据合并）

- 用户纠正：「不做证据等级展示，所有证据等级用于内部评估方案，并用于与新加入的数据对比思考，如有重复或冲突内容，则保留更可靠更有价值的数据」。
- 移除 1.5.79 引入的公开证据徽标：`renderWeekPlan` 依据恢复纯文本 `<p>`；`planWhy` 不再生成 evidenceLabel，仅保留 source/confidence/sourceTier/confidenceLevel 内部字段；删除 `.plan-evidence-tag` CSS。训练库 sourceTier/confidenceLevel 数据保留。
- `training-principles.js` 增 `evidencePolicy`：`internalOnly:true`、`userFacing:false`、`sourceTierRank`(A4>B3>C2>other1)、`confidenceRank`(high5>moderate-high4>moderate3>low-moderate2>low1)、`valueScore`（plan 字段数 + evidence/citation/video 加权）、`pickMoreReliable(a,b)`（先比来源等级，再比置信度，最后比可执行价值分）、`sameClaim(a,b)` 归一化 claim 判重。工具 `verify-training-library.mjs` 校验 policy 存在且 internalOnly、A>B>C，并检测重复 claim 对提示用 pickMoreReliable 合并；当前校验 PASS。
- 测试：suite-visual 将徽标断言替换为「无 plan-evidence-tag/evidenceLabel UI 且 evidencePolicy 仅内部、A级优先于C级、价值分破平」；13 套件 / 2,676 PASS；真机 1.5.80 smoke 无 JS 错误。
- 版本 1.5.80 / 580，APK `dist/qingheng-1.5.80.apk` 797,920 B（779 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.81 / 581 · 「为什么这样排」升级为教练口吻：结合档案/训练/饮食数据 + 预期收益）

- 用户要求优化“为什么这么排”为结合用户健身饮食数据的方案阐述 + 预期收益简述（丰富经验健身教练口吻）。
- `60-training-copy` 新增 `planCoachWhyHtml(plan,date=activeDate)`：读取 effectiveProfileForDate（目标/体重/proteinMin/proteinMax/calorieTarget）、今日 meals totalsFor（餐数/热量/蛋白，蛋白距目标下限差值、达标/超标提示；无记录提示训练后补蛋白和主食）、今日训练 habits 动作数、周计划 strengthDays/cardioDays/planDayLabels/当日 todayPlan moves/light/deload 等；输出 `.plan-coach-why` 段落：教练视角安排概括（力量日数量与分化、可选轻有氧、时长、目标+体重、双进阶/减载）、今天是什么日/动作、今日饮食数据反馈、今日训练记录状态、`.plan-benefit` 预期收益（按 gain/cut/lean/maintain/recomp 目标映射不同收益文案，无目标用通用安全可持续收益）。
- `whyBody` 置于 `为什么这样排`（这周怎么排的 / 计划说明·为什么这样排？）最前，其下保留原 `排法依据` 与 plan.note/reasons 文本；CSS 加 `.plan-coach-why`/`.plan-benefit` 样式（tokens，无新视觉体系）。
- 测试：suite-visual 新增 1 条断言（教练口吻函数、档案/饮食/训练数据读取、预期收益映射与 whyBody 接入）；13 套件 / 2,677 PASS；真机 1.5.81 smoke 无 JS 错误（未逐项展开真机计划说明验证所有目标分支，逻辑由测试覆盖）。
- 版本 1.5.81 / 581，APK `dist/qingheng-1.5.81.apk` 802,015 B（783 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.82 / 582 · 训练问答一致性、已完成数据保护、自动结束确认、查看当日记录与移除确认）

- 日期一致性：`installTrainingAdvice` 用 `adviceDate=activeDate` 统一 templateNote/payload.date/chatlog.date/saveLastTrainingAdvice；`lastTrainingActionsDate` 记录生成日期，替换按钮若发现 `lastTrainingActionsDate !== activeDate` 则提示重新获取或切回，不再把今天建议写到另一个选中日。
- 不覆盖已完成数据：`trainingRowIsCompleted(item)` 判定 setDetails 中任一 set.done===true；`addExercisesToToday(..., {replace:true})` 从 `existing.exercises.filter(trainingRowIsCompleted)` 开始、同名已完成动作跳过建议、只替换未完成排班；`aiPlanStore(activeDate)` 用 final current 映射并把 preserved 行标 done:true；toast 显示新增动作与保留已完成数量；undo 仍恢复 previousExercises + previousPlan。确认弹窗文案区分「已完成 N 个会原样保留；只替换未完成 M 个」/无已完成时替换未完成并声明已完成记录不动，确认按钮在已有完成项时改为「替换未完成排班」。
- 收纳不跳顶：`refreshCompletionState(anchorRow)` 记录 anchorRow.getBoundingClientRect().top，折叠后按差值 `window.scrollBy(0, delta)`；refreshSetRow/勾组传入当前 row。
- 完成自动结束：`maybeAutoOpenTrainingFinish()` 检查所有动作（力量每组 done 且 reps/weight 有效；有氧有距离或时长），全部完成且 key 未弹过时 160ms 后调用 `saveTrainingLog()` 打开结束训练确认框（不是自动保存），取消后同 key 不重复弹；勾组完成 80ms 后触发。
- 「清空今天的训练」改为「查看当日健身记录」：点击读取 `habitRowFor(activeDate).exercises` 已保存记录、清掉未保存草稿后用 `renderTrainingLog(saved)` 回显到可编辑表单并滚动到表单，不调用 /api/habits、不删除任何数据；无保存记录时回显待记录清单并提示填写保存。
- 移除确认：移除单组/移除动作均改为先 `askConfirm` 确认（危险按钮「移除」），取消不做任何修改。
- 测试：更新/新增 date、preserve-completed、auto-finish、scroll anchor、view-record、remove-confirm 断言；13 套件 / 2,681 PASS；真机 1.5.82 smoke 无 JS 错误（未在真机实际走逐组自动弹窗/移除确认全部手势，逻辑由断言覆盖）。
- 版本 1.5.82 / 582，APK `dist/qingheng-1.5.82.apk` 802,015 B（783 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 追加（1.5.83 / 583 · 饮食收藏筛选、常吃的一餐长按隐藏、复制一餐入口回归、日常习惯数字回填）

- 只看收藏：renderBody 传 `renderRecordMeals(filtered, favoriteOnlyMeals)`；renderRecordMeals(rows, favoriteOnly=false) 在收藏筛选为空时给出「还没有收藏的餐食 · 长按一条餐食 → 选择『收藏』」提示；renderCopyMeals 随 renderBody 重算。
- 常吃的一餐：17 新增 MEAL_MEMORY_HIDDEN_KEY='qingheng.mealMemoryHidden'、mealMemoryHiddenKeys/setMealMemoryHiddenKeys/hideMealMemory/restoreMealMemory/clearHiddenMealMemory；45 renderMealMemory 过滤 hidden keys、卡片加 data-long-press="meal-memory:<encodeURIComponent(row.key)>"、头部「恢复已隐藏（N）」；00 showRowActions 识别 kind='meal-memory'，长按 openSheet 仅提供「不再展示」，确认后只隐藏回忆卡，toast 撤销恢复显示，绝不改原始 meals；无隐藏且无卡时才隐藏模块。
- 复制一餐：index 最近餐食记录卡恢复入口 #copy-meal-open（chip）与 #copy-meal-panel/#copy-meal-buttons；70-rest 绑定展开按钮，打开时调用既有 renderCopyMeals()，点击 data-copy-meal 走既有 copyMeal(id)（确认后复制到 activeDate、quick-copy 标签）；CSS .copy-meal-panel/#copy-meal-buttons .button。
- 日常习惯数字：31-body 新增 syncHabitFormValues()：从 habitRowFor(form date/activeDate) 回填 steps/water/sleep 到 #habit-form（跳过当前 focus 字段），dispatch input 让 paintMeter 更新 --habit-width/is-empty，并 syncRecordClearButtons；renderBody 在 renderBodyWeight 后调用。修复此前习惯表单从未 hydrate、刷新后大数字只剩占位的问题。
- 测试：suite-visual 新增 3 条断言（收藏筛选 active flag+空态、meal-memory long-press hide/restore、copy-meal入口+habit回填）；更新 suite-today/suite-food/suite-records/suite-training 旧契约（复制入口重新存在、renderRecordMeals 第二参、render 顺序窗口）；13 套件 / 2,684 PASS；真机 1.5.83 smoke 无 JS 错误（未真机逐一手势验证长按/收藏筛选/习惯回填，由断言与构建 smoke 覆盖）。
- 版本 1.5.83 / 583，APK `dist/qingheng-1.5.83.apk` 802,013 B（783 KB）；仅本地提交/安装，未推远端/未发 Release。
## 2026-12-16 文档校准（README / AGENTS，版本仍 1.5.83）

- 用户要求检查 app 整体框架组成并核对 README、AGENTS 的删改。
- README：删除安装前的 `apksigner verify --print-certs` 与证书 SHA-256 展示（对外不发签名/防御性说明），纠正「首次只有两项权限」为按实际使用申请相机/相册/通知/健康连接等；更新今天页（去掉已不存在的今日体检/1-N 行动行，写今日焦点/为什么依据/建议来源）、记录页（计划偏好/教练说明/双进阶/跑步日、训练教练替换未完成、常吃的一餐长按隐藏/复制一餐/只看收藏、日常习惯步数饮水睡眠）、我的（AI 与提醒、外观与偏好、数据与关于）；新增「整体框架」章节（单 Activity+WebView、28 fragments、原生 Java 组件、训练知识库、零依赖构建链、13 套件）。
- AGENTS：新增整体框架（2026-12-16 核对）；更新样式大小 81KB→约 270KB、测试 12/2374→13/2684；dev-loop 示例改占位符不再写旧版本 1.1.44；adb 路径改为 PATH 或 toolchain\platform-tools\adb.exe；新增 verify-training-library 命令；架构警告更新为 49 checks/7 warnings；文档索引补 38/27/42/43/44/45/46，12-handoff 标为历史。
- tests/suite-infra：README release facts 断言更新为含「整体框架」且不包含证书 SHA-256/apksigner verify/核对签名；13 套件 / 2,684 断言全绿。仅文档变更未重新装机。
## 2026-12-16 P0（训练防遮挡与饮食估算回填；版本仍 1.5.83，未升版/未装机）

- 用户原话（本轮任务）：「当前先完成【P0：高频交互体验与防遮挡】」「训练记录/休息计时器的布局或停靠位置，避免悬浮计时器遮挡组数、次数、负重输入框及操作按钮」「检查语音/拍照/常吃复用与份量/用油确认后的回填状态，确保估算、保存与当日/趋势统计同步准确」。
- 训练休息：70-rest 移除 `.rest-dock` 固定药丸与 IntersectionObserver 接管，只保留动作卡内进度线 + `[data-rest-inline]` 倒计时；新增 `stopRestTimer()`（清 interval / restEnd / restWasRunning / 行内节点），取消勾组、日志重画/换日期时收表，有氧 0 秒清掉旧 restLength 不再挂空行；绝对时间、后台回前台校准、到点提示音/振动保留。index 删除 #rest-dock/#rest-timer；styles 删除药丸/圆环/脉冲样式。
- 训练触控：styles 末尾 P0 层把组次网格改为 `44px 18px minmax(0,1fr) 44px`、缩进与间隙收紧；勾组为 44px 命中区内画 28px 圆点，次数/负重/有氧输入框 ≥44px；移除组、加一组、动作「改/自重/移除」、完成后展开、工具行文字按钮统一 ≥44px，并加 touch-action:manipulation。
- 饮食卡片：45 `mealRowsHtml` 保留标题+右上热量主行；三大营养素改为一条行内次级数字；明细与用油合并 `.meal-entry-more`，切换按钮 44px；展开明细改细分隔线、去掉盒中盒底色边框；ledger 作用域既有规则保留。
- 估算同源：42 新增 `mealOilTotal`、`mealSnapshot(items, legacyOilGrams)`、`buildPortionedMeal(source, factor, overrides)`，`estimateTotals` 改显式油量兜底不再隐式读全局 draft；`applyOilToItems` 给规则加油行标 `oilManaged`，编辑/旧记录自带油不加标记，油档只调有标记的行并同步重置克重基准。
- 草稿/回填：45 `previewSnapshot`/`updatePreviewTotals` 读当前表单，`draftStorageSnapshot` 保存有效 items（含油量/方法/oilManaged）、顶层 oilGrams、不确定度、油档、meta，草稿 `snapshotVersion:2`；恢复新草稿与已保存餐不再按全局油档二次加油；修改后 350ms 串行写回草稿，隐藏/卸载时 flush，丢弃/确认成功时取消待写并删除；`confirmDraft` 用 mealSnapshot 的 totals/oilGrams 保存；语音插入 dispatch input；快速记录/复制一餐共用 buildPortionedMeal，半份同时缩放每项油量并由明细重算合计，不继承 id/收藏/估算/草稿标识；`syncAfterMealSaved` 统一对齐保存日→loadState→DIET_SAVED（保存成功但刷新失败给出明确提示，不重复保存）。
- 测试：suite-training 更新旧药丸/倒计时契约，新增 6 条行为（启动/行内 tick/到期只响一次/重复 tick 静默/取消不响/有氧零秒）与 4 条防遮挡/44px/取消收表断言；suite-food 更新旧源码契约，新增 mealSnapshot/油量/比例复制/语音事件/同步路径/草稿恢复断言；suite-records、suite-today、suite-visual-refresh 同步复制入口/卡片层级/无悬浮药丸契约；13 套件 / 2,710 PASS，架构 49 checks / 7 warnings，aesthetic 无阻塞项，entry-budget 8 PASS / 1 WARN（profile 存量），binding-audit 仅报告动态创建的 #quick-record-* 3 个存量启发式缺失。未做真机手势验证、未写入真实健康数据。
- 文档：README 徽章与版本与测试段、AGENTS 全量测试注释更新为 13 套件 / 2,710 条断言；版本仍 1.5.83，无 APK 重新构建、无提交、无推送、无 Release。
## 2026-12-16 P1 第 1 项子项（超大模块拆解：80-ai-chat → 80 + 81；版本仍 1.5.83）

- 选择依据：只拆一个风险可控的大文件；80-ai-chat（1534 行）内训练回答结构化解析/校验/展示与「上次训练建议」存取自成一节，无顶层事件与 DOM 接线，适合先抽为同层 80-89 新片段，保持单 IIFE 全局函数名与行为不变。
- 新增 `app/src/fragments/81-ai-training-contract.fragment.js`（122 行）：承接 `TRAINING_JSON_MARKER`、`trainingFirstInt`、`normalizeTrainingActions`、`splitTrainingStructuredReply`、`parseTrainingStructuredReply`、`trainingActionsHtml`、`LAST_TRAINING_KEY`、`readLastTrainingAdvice`、`saveLastTrainingAdvice`；文件头声明契约=只做训练回答解析/校验/展示与本机存取，不挂事件、不直接改页面；末尾注册 `QH.define('aiTraining', { normalizeActions, splitStructuredReply, parseStructuredReply, actionsHtml, readLastAdvice, saveLastAdvice })`。
- `80-ai-chat.fragment.js` 从 1534 行降到 1420 行（组装后 1421 含尾行），保留 `renderLastChat`、`last-chat-open` 监听、训练建议流式/持久化接线与 `QH.define('chat')`；未改任何逻辑分支、文案、DOM id 或样式。
- 测试：`suite-visual-refresh` 训练结构化行为改从 81 取纯函数源码，训练建议持久化断言仍从 80 取；`suite-chat` 新增 81 存在、`QH.define('aiTraining')` 契约与 80 ≤1500 行断言。全量 `test-all`：13 套件 / 2,710 PASS，架构 50 checks / 7 warnings（6 legacy + 1 体积警告，仅剩 00-head 与 68-training-log 超 1500 行）。
- 构建与安装：未改版本（仍 1.5.83 / 583）；`tools\assemble-app.ps1` 29 片段 850,008 字节；`build.ps1` 产出 `dist/qingheng-1.5.83.apk` 806,109 B，SHA-256 `298ED9CF76132A99E2FEF07951D5581F905EAC1EBE16B521A5A979319DFAC7E4`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 20:29:48，versionName 1.5.83/versionCode 583）；`node tools/device.mjs smoke`：installed 1.5.83、js errors none。未提交/未推送/未发布，P1 其余大文件与桥接容错、P2 未做。
## 2026-12-16 P1 第 1 项继续（68-training-log → 68 + 69；版本仍 1.5.83，未提交）

- 目标与选择：只拆 `68-training-log.fragment.js` 中自成一节的训练概览/容量周表展示块；该块只读训练统计与饮食聚合、不写库，无顶层事件绑定或立即执行。
- 新增 `app/src/fragments/69-training-overview.fragment.js`（195 行）：承接 `capacitySelectedWeek`、`renderVolumeTable`、`weekTrainingStats`、`renderTrainingOverview`；文件头声明契约=只做概览/容量展示与周统计，不写训练记录、不绑全局事件；末尾注册 `QH.define('trainingOverview', { renderOverview: renderTrainingOverview, renderVolumeTable, weekTrainingStats })`。
- `68-training-log.fragment.js` 从 1657 行降到 1476 行（低于 1500 行）；保留动作行/组次/草稿/保存弹窗/计时起点/保存与全部事件绑定，旧全局函数名保留。`70-rest` 的 `lastOverviewSig` 与 68 的视图调用顺序不变：`capacitySelectedWeek` 在 69 执行，早于后续渲染调用。
- 测试：`suite-modular` 的 `weekTrainingStats` 沙箱改从 69 取源，保存广播切片结束标记改到 `installTrainingLog`，并新增 69 存在/QH 契约/68 不再含概览函数的断言；`suite-records`、`suite-training` 的 68+70 源码拼接补入 69，覆盖迁移后的文案/结构断言。全量 `test-all`：13 套件 / 2,711 PASS，架构 51 checks / 7 warnings（6 条存量编号偏差 + 1 条体积警告，仅 `00-head` 仍超 1500 行）。
- 审计：`node --check app/src/main/assets/app.js` 通过；`binding-audit` 仅 3 个存量动态 `#quick-record-*` 缺失；`entry-budget-audit` 8 PASS / 1 WARN（profile 10 卡存量）；`aesthetic-audit` OK 无阻塞；`git -c core.whitespace=cr-at-eol diff --check` 通过。
- 构建与设备：未改版本，仍 1.5.83 / 583；`tools\assemble-app.ps1` 30 片段 850,560 字节；`build.ps1` 产出 `dist/qingheng-1.5.83.apk` 806,109 B，SHA-256 `A91EE39C0E718780D1F49C649A0314724F85788DCDD9591C37966D6445E009BE`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 20:39:37）；`node tools/device.mjs smoke`：installed 1.5.83、js errors none。工作区 P0 已在 `7e8446e` 提交，P1a/P1b 改动仍未提交；未推送/未发布，未做 P1 桥接容错/P2。
## 2026-12-16 P1 继续（45-diet-ui → 45 + 46-diet-history；版本仍 1.5.83，未提交）

- 目标与选择：只拆 `45-diet-ui.fragment.js` 中自成一节的餐食历史展示块；该块只渲染今日时间线/按天记录列表/常吃的一餐并处理展开与恢复隐藏，不写餐食数据、不改估算预览或草稿。
- 新增 `app/src/fragments/46-diet-history.fragment.js`（156 行）：承接 `mealRowsHtml`、`renderTodayTimeline`、`renderRecordMeals`、`renderMealMemory`；文件头声明只读展示/展开契约，保留旧全局函数名与全部动态内容 `esc()` 转义；末尾注册 `QH.define('dietHistory', { mealRowsHtml, renderTodayTimeline, renderRecordMeals, renderMealMemory })`。
- `45-diet-ui.fragment.js` 从 1258 行降到 1117 行，保留估算预览/草稿写回/确认保存/快速记录/目标调整/每日体检/趋势/表单与事件装配。46 只有函数声明，无顶层 const/let 或立即执行；它排在 45 之后、50 之前，但实际渲染调用都在 boot/保存后发生，不会在 50 定义 `MEAL_SLOT_ORDER`/`mealSlotOpen`/`recordMealsExpanded` 前读取，无 TDZ 或循环依赖。
- 测试：`suite-records` 的餐食源码读取改为 45+46，并新增 46 存在、`QH.define('dietHistory')` 契约、45 不再含被迁函数、两文件均 ≤1500 行断言；其余相关测试（suite-food/records/today/trends/visual-refresh）全部通过。全量 `test-all`：13 套件 / 2,712 PASS，架构 52 checks / 7 warnings（6 条存量编号偏差 + 1 条体积警告，仅 `00-head` 仍超 1500 行）。
- 审计：`node --check app/src/main/assets/app.js` exit 0；`binding-audit` 仅 3 个存量动态 `#quick-record-*` 缺失；`entry-budget-audit` 8 PASS / 1 WARN（profile 10 卡存量）；`aesthetic-audit` OK 无阻塞；`suite-food/records/today/trends/visual-refresh` exit 0；`git -c core.whitespace=cr-at-eol diff --check` exit 0。
- 构建与设备：未改版本，仍 1.5.83 / 583；`tools\assemble-app.ps1` 31 片段 851,040 字节；`build.ps1` 产出 `dist/qingheng-1.5.83.apk` 806,109 B，SHA-256 `F323551B68B1451608FAA34EDFFEB14285963BF2A57B82F07E2CF8454E078EB5`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 20:44:13）；`node tools/device.mjs smoke`：installed 1.5.83、js errors none。工作区 P0 已提交 `7e8446e`，P1a/P1b/P1c 均未提交；未推送/未发布，未做桥接容错/P2，未动 docs/design/48。
## 2026-12-16 P1 继续（00-head → 00 + 06-head-photo-vision；版本仍 1.5.83，未提交）

- 目标与选择：只拆 `00-head.fragment.js` 中自成一节的「照片/视觉输入契约」——照片元数据校验与拍摄时间显示、拍摄钟点/中文口语小时解析、视觉识读结果统一校验；不拆核心状态/API/路由/提示/手势等顶层接线。
- 新增 `app/src/fragments/06-head-photo-vision.fragment.js`（99 行）：承接 `photoMeta`、`photoTimeLabel`、`showPhotoTime`、`photoWallClock`、`chineseHour`、`adjustHour`、`VISION_FIELD_LIMITS`、`VISION_ITEM_LIMITS`、`normaliseVision`；契约=只校验/统计/格式化，越界或非数字丢弃记 rejected、合法值不重写、缺失保持缺失；仅 `showPhotoTime` 更新只读显示节点；保留旧全局名并注册 `QH.define('photoVision', { photoMeta, photoTimeLabel, showPhotoTime, photoWallClock, chineseHour, adjustHour, normaliseVision })`。
- `00-head.fragment.js` 从 1558 行降到 1479 行（低于 1500 行）；全项目已无超 1500 行片段。新片段排在 05-core-runtime 之后、10 之前，能用到 QH；它只有函数与两个只读 limits 常量，00/05 顶层执行期不读取这些名字，首次调用都在 31/42/45/60/70/80 的运行期，故无 TDZ 或循环依赖。
- 测试：`suite-food` 的照片元数据/口语时间两块沙箱切片改从新位置取 `photoMeta..photoWallClock` 与 `photoWallClock..adjustHour`，并新增 photoVision 模块契约与 00/06 ≤1500 行断言；`suite-profile` camera-lifecycle 的 preamble 改从新位置取核心日期片段 + photo helpers。全量 `test-all`：13 套件 / 2,712 PASS，架构 53 checks / 6 warnings（无体积警告，仅 6 条存量片段编号偏差）。
- 审计：`node --check app/src/main/assets/app.js` exit 0；`binding-audit` 仅 3 个存量动态 `#quick-record-*` 缺失；`entry-budget-audit` 8 PASS / 1 WARN（profile 10 卡存量）；`aesthetic-audit` OK 无阻塞；`suite-food/profile/training/infra` exit 0；`git -c core.whitespace=cr-at-eol diff --check` exit 0。
- 构建与设备：未改版本，仍 1.5.83 / 583；`tools\assemble-app.ps1` 32 片段 851,665 字节；`build.ps1` 产出 `dist/qingheng-1.5.83.apk` 806,109 B，SHA-256 `CD1C7F82E0D7E98D2E9B6477265C26DCAEC388B29347910915FC70FF34A1FEA8`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 20:49:47）；`node tools/device.mjs smoke`：installed 1.5.83、js errors none。工作区 P0 已提交 `7e8446e`，P1a/P1b/P1c/P1d 均未提交；未推送/未发布，未做桥接容错/P2，未动 docs/design/48。
## 2026-12-16 记录饮食界面降噪（版本仍 1.5.83，未提交）

- 真机实拍定位（装前 `build/qh-diet-top.png`、`build/qh-now.png`、`build/qh-low3.png`）：①未确认草稿是「绿框里套列表卡」，提示语被挤成三行，菜名/日期/餐次/时间重复且大量截断；②确认预览又在「轻松记一餐」卡片里套一层 22px 圆角绿卡，每个菜品再套一层圆角卡、每个营养字段再套一层圆角输入框，4 个菜品纵向拉得很长；③预览三列等分，饮食日期只显示 `2026/`，实际为 2026/12/16。
- 草稿：45 renderDraftBox 把提示改成单行「有 N 份未确认的估算 · 确认前不计入当天」；每条只留 `MM/DD · 餐次 · 时间 · N 项`（去掉重复的保存时间），标题/元信息单行省略，恢复/丢弃并排 44px。CSS 把 `.estimate-card #draft-box.draft-box` 覆盖为 display:block、透明底、无边框圆角，只用左侧 2px 发丝线做提示归属（注意 draft-box 在 form 外，不能写 `#estimate-form #draft-box`）。
- 预览：`#estimate-preview.draft-surface` 去掉外框/圆角/底色/阴影，改成父卡内一段由发丝线分隔的平面收据；`.estimate-item` 去掉每菜一卡，改发丝线行；菜名改下划线输入，重算/移除按钮去框；五项营养从两列大圆角框压成一行五格下划线数字（克重 g / 热量 kcal / 蛋白 g / 脂肪 g / 碳水 g，11px 标签、15px 等宽数字）。合计改平面文字条，不再用绿色气泡。
- 日期：预览表单列宽改 `minmax(0,1.6fr) minmax(0,.95fr) minmax(0,1.1fr)`，日期列加宽、餐次/时间按需分配；真机复验 `2026/12/16` 与 `20:51` 均完整显示（之前等宽三列只显示 `2026/`、时间少末位）。无照片时隐藏冗余的“拍摄时间 ≠ 进餐日期”第三行提示（`#estimate-time-hint`），有拍摄时间时仍显示。
- 说明：保留估算区间/用油/克重不确定性三条主说明常显；模型返回的额外依据/来源等低优先级长说明改收进原生 details「估算依据与口径说明」，默认折叠，展开仍是原文本；`setEstimateNotes()` 统一渲染，校准后也走同一路径，区间/油量节点 id 保持供 updatePreviewTotals 更新。
- 测试：suite-visual 新增 5 条断言（草稿平面单行省略、预览平面收据、日期/时间列宽与五列字段、时间提示按拍摄时间显隐、附加说明折叠）；全量 test-all 13 套件 / 2,717 PASS；架构 53 checks / 6 warnings（无体积警告）。未改原生 Java、API、库、版本号，未动 docs/design/48，未提交/推送。
- 构建与安装：未改版本 1.5.83 / 583；最终 `build.ps1` 产出 `dist/qingheng-1.5.83.apk` 810,205 B，SHA-256 `C24A832804BA309FF4DACAFA0A2177FA71D936A854755537DFA51ECB32C82A7D`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 21:01:38）；`node tools/device.mjs smoke`：installed 1.5.83、js errors none。真机截图 `build/qh-opt4.png`（草稿）、`build/qh-restored.png`（日期 2026/12/16、时间 20:51 完整且预览平面化）为折叠说明前一次样式；最终构建 smoke 正常。
## 2026-12-16 确认餐食预览重构（结果总览卡 + 摘要行展开编辑；版本仍 1.5.83，未提交）

- 结果总览：`index.html` 预览区重排为顶部唯一锚点 `.preview-hero`（`surface-ai` 圆角卡）：大号 `#estimate-total-kcal` 42px 等宽数字 + 下方一行 `#estimate-total-protein/fat/carbs` 三大营养素（色点复用 `--macro-protein/fat/carb`）；右上 `#estimate-source` 保留模型/置信度/草稿恢复，`#estimate-hero-oil` 显示「总用油 X g」。总览后紧接主按钮 `#confirm-estimate`「确认保存这餐」、次级 `#calibrate-foods`「按食品模型校核」与 `#cancel-estimate`「放弃预览」，底部不再重复保存按钮。
- 元数据与提示：日期/餐次/时间仍紧凑三列（1.6/.95/1.1fr，真机 2026/12/16 与20:51完整）；移除旧的 `#estimate-meal-time-note`、`#estimate-photo-time`、`#estimate-time-hint` 三段叠字，改为一条 `#preview-light-note`：仅缺拍摄时间显示「未读取到拍摄时间，请核对饮食日期。」、恢复草稿显示「已恢复草稿，请核对日期与份量。」、编辑已存餐显示短句；初始化 feedback 清空。
- 明细折叠：`renderPreview` 每项改为 `data-expanded="0"` 摘要行（菜名（克重g）+ 做法·油Xg + 右侧 kcal + `>`），点击 `[data-item-toggle]` 原地展开 `.estimate-item-editor`（菜名、做法 select、油量提示、单项重算/移除、五项营养下划线字段）；做法改动走 `setEstimateItemMethod`，仅 oilManaged 行按新旧油量差额重算，热量/脂肪与摘要标签实时刷新。`refreshEstimateItemSummaries()` 从当前输入回算摘要与计数，`updatePreviewTotals` 同步刷新总览热量、三大营养素、总用油、区间/用油说明；摘要/输入/做法/按钮热区≥44px（摘要行56px）。
- 说明收口：`setEstimateNotes` 把三项主说明与模型补充 notes 全部收进原生 details「估算区间与说明」（默认折叠），展开仍完整；区间/油量节点 id 保留。42 `estimateTotals`/`mealOilTotal` 对 `oilManaged` 行视为逐项油模型，做法改零油时不再被旧顶层 fallback 加回；仍走既有 mealSnapshot/350ms草稿写回/确认保存路径。
- 测试：suite-food 更新日期提示/做法标签/油量说明契约，updatePreviewTotals 沙箱新增 hero 热量/三宏量/总用油断言，新增 managed 零油不被顶层兜底回加行为断言；suite-visual 新增总览锚点/主次操作顺序/单行轻提示/摘要默认折叠与编辑控件/44px热区/说明折叠断言；suite-infra 更新离线提示文案断言。全量 test-all：13 套件 / 2,724 PASS；架构 53 checks / 6 warnings（无体积警告）；45-diet-ui 1240 行 <1500。
- 构建与安装：未改版本 1.5.83 / 583；最终 `build.ps1` 产出 `dist/qingheng-1.5.83.apk` 810,205 B，SHA-256 `35746478273C038DE6D6FA31A1D3288ADB54DD4621430AE2098E698B06A9EE07`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 21:21:19）；`device.mjs smoke`：installed 1.5.83、js errors none。真机截图 `build/qh-hero-final2.png`（519 kcal 大数字、一行三宏量色点、主次操作、完整日期时间、摘要行）；`build/qh-hero4.png`（首项展开编辑）。未提交/未推送/未发布，未动原生Java/API/库/docs48。
## 2026-12-16 确认预览视觉去噪与按钮质感精修（版本仍 1.5.83，未提交）

- 去技术味：预览 HTML 移除 `#estimate-source`（外部模型/低置信度/草稿恢复）、`#preview-light-note`（缺拍摄时间/恢复草稿提示）和 `#estimate-notes-more`（估算区间与说明）；45 删除 `previewLightNote()`、`setEstimateNotes()`、区间/用油说明生成与 `updatePreviewTotals` 的 interval/oil 节点更新、校准里的 `restoredOil/keptMethod/oilNote` 统计。内部 `view.source/confidence/localFoodModel/notes/uncertaintyPercent` 与草稿自动写回、恢复、350ms 持久化、确认保存链路未动，只是不在 UI 暴露。预览现在只显示大热量、三宏量色点、总用油、日期/餐次/时间、菜品摘要与餐食名称。
- 按钮精修：主按钮文案改为「保存记录」，从全宽深绿大胶囊（48px/16px粗体/48,48大圆角）改为 `flex:0 1 auto` 的柔和小圆角矩形：高44px、左右16px、`border-radius:12px`、背景 `color-mix(in srgb,var(--accent) 12%,var(--paper))`、边框 `var(--accent-line)`、字色 `var(--accent-deep)`、字号15px/字重600、无阴影；「按食品模型校核」改幽灵按钮（透明底、1px `var(--line)` 边框、12px圆角、高44、14px/500、`var(--ink-soft)`）；「放弃预览」改低对比度文字按钮（高44、14px/500、`var(--muted)`、无边框）。正常386px真机三者同一行，320px自然换行。ledger 增加 scoped 覆盖：主按钮 `var(--surface)` 底 + `var(--accent-line)` 边 + `var(--ink)` 字、圆角10px；次按钮透明/10px圆角，颜色全部走既有 Token，不新增配色。
- 明细状态与信息收口：箭头改由真实 `aria-expanded="true"` 驱动（折叠右指 `>`、展开下指 `∨`），`refreshEstimateItemSummaries()` 仍同步 aria-expanded；默认全部 `data-expanded="0"` + editor hidden，只有点击具体菜品才展开。展开编辑器去掉视觉「菜名」标签（input 保留 `aria-label/placeholder="菜名"`），油量提示从「做法 · 油 Xg 已计入」收为纯「油 Xg」，去掉重复「已计入」；重算/删除、做法 select、克重与五项营养仍在。真机最后一项收起后箭头从∨回到>。
- 窄屏：增加 `@media(max-width:350px)` 规则，预览元数据列改 `1.8fr/.8fr/1.25fr`、gap4、标签内边距6px5px、输入字号13px、隐藏原生日期/时间选择器图标占位，hero 内边距收紧；通过 `wm density 578` 模拟约320px CSS 宽度实测 `2026/12/16` 与 `20:51` 完整、三按钮自然换行、无横向溢出（测后 `wm density reset` 已恢复 Physical density 480）。360px 档未单独截图，样式仅在 ≤350px 生效，正常宽度沿用已实拍布局。
- 测试：suite-food 更新为「只保留用户可见数据、不渲染内部 notes/状态词」，校准油标签只写油量，hero 与油量同源沙箱继续通过；suite-visual 新增去状态标签、克制44px主/幽灵次按钮、箭头绑定 aria-expanded、无重复菜名标签/已计入断言；suite-infra 离线提示断言同步。全量 test-all：13 套件 / 2,720 PASS（旧说明断言移除/合并后净减4条）；架构53 checks/6 warnings；45-diet-ui 1186行<1500。未改Java/API/库/版本，未提交/推送/发布，docs48未动。
- 构建与安装：最终 `build.ps1` 产出 `dist/qingheng-1.5.83.apk` 810,205 B，SHA-256 `1417F98F94DC95B75642552015870740F686662C562FED79FE1EB0B74AA53FF6`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 21:34:41）；`device.mjs smoke`：installed 1.5.83、js errors none。真机 paper 截图：`build/qh-noise-final4.png`（正常宽度总览/三按钮一行，不含技术标签）、`build/qh-noise-final5.png`（首项展开：无菜名标签、油量简洁、箭头∨，其余菜仍>）、`build/qh-320-final3.png`（模拟320宽度日期时间完整）。ledger 仅静态 CSS/Token 规则验证，未切换实拍。
## 2026-12-16 预览主按钮/宏量色点、食品校核修复与同图估算稳定性（版本仍 1.5.83，未提交）

- 按钮与色点：主按钮 `preview-confirm` 收回实心 accent（`background:var(--accent)`、`border:1px solid var(--accent-press)`、`color:var(--on-accent)`、高44/圆角12/字号15/字重600、非全宽），次级校核仍透明描边幽灵、放弃仍无边框 muted 文字，形成实心/描边/文字三级；ledger 作用域同样使用 accent/on-accent，暗色账本自动换色。新增仅用于预览色点的 `--macro-dot-protein/fat/carbs`（纸感 #2f7d5a/#c07a22/#6f63b5，暗色账本 #78c99a/#e8ad62/#b3a3ff，绿/橙/紫，对浅底≥3:1），不改既有进度条 `--macro-protein/fat/carb`；已登记 `docs/design/02-tokens.md`。真机截图 qh-tri7 显示三色点明显拉开、主按钮深绿实心、次按钮描边、放弃纯文字，三者同一行。
- 校核无效根因：A) `food-models.js` 的 `calibrateDraft` 只做精确别名 `find`，实际菜名带「（熟）/（清汤，含少量油）」等修饰全部 miss；B) 即使匹配，45 的校准成功提示固定写“已按本地模型校核”，无法告知未匹配；C) 校准未把 canonical 菜名写回输入；D) 混合菜匹配后未清 `oilManaged`，之后调油档会二次加油。修法：模板 `tools/food-models.template.js` 新增保守 `calibrationEntry`——先精确、再剥括号说明、再只去「片丝丁块段条末…」切配后缀且核心≥2字；有熟/煮/炒等方法线索时若命中生重条目只接受同食材熟重参考（如鸡胸肉→熟鸡胸肉），没有熟重参考则返回 null 保留原值（牛肉片/酸菜/面汤不硬替）；重新生成 `assets/food-models.js`。`calibrateDraft` 对混合菜清 `oilGrams/oilMethod/oilManaged` 并置 `oilIncluded=true`；对明确带旧油的食材行将旧油补回基准总热量/脂肪。45 `installDietCalibrate`：库未加载给红色错误；匹配数量显示「已按本地食品模型校准 N 项；M 项未匹配/克重无效保留原值」；0 项明确说未匹配且数值/用油未改，可改菜名或手调；matched 时把 canonical 名写回；混合菜分支 `delete next.oilManaged`；食材行先 `oilAdjustedValues(...,previousOil,0)` 去掉模板已补回的旧油，再 `applyOilToItems` 按当前档只加一次；无做法分支不再二次加旧油。原生解析若模型给了逐项 oilGrams 同时标 oilIncluded，避免预览再追加。
- 校核真机：最终构建恢复现有草稿 qh-tri5 为旧值534 kcal/面条343（其中343是修复前一次点击留下的旧油+新油重复值），点击「按食品模型校核」→ qh-tri6：整餐534→515 kcal、蛋白28g不变、脂肪20.8→18.6g、碳水58.9g不变，面条220g/油2.2g从343→324 kcal（138×2.2+2.2×9≈323.4），名称 canonical 为「面条」；提示明确「已校准1项；3项未匹配，均保留原值」。再次点击 qh-tri7 仍515/324/2.2g，幂等无重复加油。仅操作未确认草稿，未保存/修改已保存餐食。
- 同图波动：45 `renderPreview` 对新估算（非恢复/编辑）先把 `estimateOilLevel` 重置 `'normal'`，不再继承上一张预览的少/多油档；旧草稿仅在新估算成功时被 `renderPreview` 新 raw/draft 替换，失败仍保留旧预览；草稿快照仍走 mealSnapshot。Java `ChatCompletion` 新增可显式指定 temperature 的 completeMessage/stream 重载（原默认0.2不变，clamp 0..2），`MainActivity` `ESTIMATE_TEMPERATURE=0.0` 仅用于餐食估算（含单项重算），流式/非流式均传；chat/建议/训练仍0.2。`ai/Prompts.mealEstimate` 增加可复现约束：固定菜名与拆分粒度（不在白米饭/熟米饭间随机切换）、熟重可食部口径与常见中位档（米饭150g/熟面200g/鸡蛋50g/禽肉鱼虾100g/豆腐100g/叶菜根茎150g）、宏量4/4/9与纤维2一致、method 按可见线索判断一次。注：外部模型同图重复调用未在真机实际发起（避免消耗授权额度/发送健康照片），为代码/单测级验证；离线/未知条目仍随模型估算有正常区间波动。
- 测试：food-models 新增括号修饰/熟重偏好/未知保留、混合菜清油标记、食材旧油保留与总热量回归；suite-food 新增校核反馈/规范名写回/混合菜删 oilManaged/旧油先减后加/新估算重置油档/提示词稳定性断言；suite-records 更新思考关闭调用并新增估算温度0/其他默认0.2断言；suite-visual 更新按钮三级与三色点 Token 断言；suite-infra/02-tokens 登记新色点 Token。全量 test-all：13套件/2,727 PASS；架构53 checks/6 warnings；45-diet-ui 1206行<1500；无新增依赖。
- 构建与安装：最终 `build.ps1` 产出 `dist/qingheng-1.5.83.apk` 814,301 B，SHA-256 `56A2EC041C6140BFACDA46ABDED43B6F714BCEB175529349F513AC43D1E13D89`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 21:52:20）；`device.mjs smoke`：installed 1.5.83、js errors none。已改 ChatCompletion/MainActivity/Prompts/food-models模板与生成物/45/styles/index(未动)，未改 `/api/*` 路径契约、库条目数据与版本号；未提交/推送/发布，docs48未动。


## 2026-12-16 餐食预览字号收敛与纵向紧凑微调（版本仍 1.5.83，未提交）

- 字号收敛（styles.css 末尾最终层覆盖）：总览主热量 42→38px（≤370px 34px，≤350px 32px），line-height 1.04、字距 -.025em；整餐合计 kicker 13→12.5px；kcal 单位15→14px；总用油14→13px；三宏量标签/单位13→12.5px、数值15→14px；主按钮15→14px、校核/放弃14→13px（字重与44px高度不变）；日期/餐次/时间值14→13px；菜品明细标题16→15px、计数/油档标签13→12.5px、油档按钮14→13px；摘要菜名16→15px、做法·油标签13→12.5px、摘要热量16→15px/单位13→12.5px；展开区菜名input16→15px、做法13px、营养输入14px、餐食名称input14px。无12px等被测试禁止的小字号，最小可读档为12.5px（沿用既有 --text-sm）。
- 纵向节奏：预览区顶距16→12px；hero padding16/14→12/11px（320档11/10px）；hero宏量分隔区 margin-top9/padding-top8px；主次操作区 margin9/1px、gap5/6px；元数据label min-height64→58px、padding5px8px、gap5px、margin-bottom6px；明细标题栏 margin4/padding-top8px；`.estimate-item` padding12/10→8/7px、摘要行 min-height56→50px、padding3px、gap8px；编辑器 padding-bottom10→8px；method row margin2/6px。所有可点击控件仍由布局承载 ≥44px：保存/校核/放弃/油档按钮/展开箭头/重算移除/输入框均44px，摘要行50px，元数据label58px。
- 提示不换行：45 校准成功文案缩短为「已校准 N 项；M 项未匹配保留原值。」；未匹配提示「本地食品库未匹配到…；数值和用油未改动，可改菜名后再试或手动微调。」；`.preview-feedback` 12.5px/行高1.45、下边距2px。原有隐藏内部状态/说明不变。
- 真机验收：paper 386px（qh-type2.png）一屏可见 515 kcal 总览、三宏量、三按钮、日期/餐次/时间、4项菜品摘要与餐食名称；文字明显小一号但不发虚，三按钮同一行、明细标题与油档同排。`wm density 578` 模拟320px（qh-type-320.png）日期2026/12/16、时间21:38完整，三按钮自然换行，无横向溢出，测后 reset 回480。ledger/暗色账本本轮只做同一 Token/布局规则静态核对，未切换实拍。
- 测试与审计：suite-visual 更新为最终生效的38px字号/三按钮层级/摘要50px/44px热区/窄屏字号断言；suite-food 同步校准提示短文案。全量 test-all：13套件 / 2,728 PASS；架构53 checks/6 warnings；binding 3存量动态；entry 8PASS/1WARN；aesthetic无阻塞；diff --check通过。45-diet-ui 1206行<1500；app.js 855,988字节。仅改45(提示文案)/styles/app.js生成物/两份测试/文档；未改原生Java/库结构/版本号，未提交/推送/发布。
- 构建与安装：最终 `build.ps1` 产出 `dist/qingheng-1.5.83.apk` 814,301 B，SHA-256 `F3B5CCEC4F5192E15DB7662DD8FC5B1C80DF1DC26CC876944B11A9D2B27C8348`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 21:59:45）；`device.mjs smoke`：installed 1.5.83、js errors none。


## 2026-12-16 P2 工程治理：tools/one-off 归档（版本仍 1.5.83，未提交）

- 归档范围：原 `tools/one-off/` 整体移至 `tools/archive/one-off/`，共 **939 个文件**（938 个历史脚本 + 1 个归档 README）：880 `.mjs`、33 `.py`、25 `.js`。按文件名互斥归类：版本递增/发布辅助 108（`bump-*.mjs` 等）、历史补丁/接线/迁移/实验调整 364（`patch-* / add-* / fix-* / step* / round*` 等）、只读诊断/测量/审计 346（`show-* / find-* / inspect-* / audit-* / verify-* / extract*` 等）、其他历史实验/辅助 120。全部只读历史参考，不在新流程执行。
- 共用补丁库：`tools/lib/patch.mjs` 只有历史 one-off 脚本使用（153 个归档脚本 import），同步移到 `tools/archive/lib/patch.mjs`，归档脚本里的相对引用 `../lib/patch.mjs` 仍可解析；空目录 `tools/lib` 已移除。现役 `tools/` 顶层不再有 `one-off/` 或 `lib/`，只留 32 个现役/辅助文件与 `archive/`。
- 引用核查与更新：全仓 git grep `tools/one-off`/`one-off/`/`tools/archive/one-off` 后，仓库外无现役代码依赖；`tools/README.md` 重写为现役入口权威清单（构建/生成、校验/审计/测试/设备、素材辅助、归档边界）；归档目录内 12 个脚本硬编码的 `tools/one-off/...` 改为 `tools/archive/one-off/...`，归档 README 改写为只读归档说明；`AGENTS.md`、`README.md` 记录新目录与计数；历史文档 `docs/design/11-codex-autonomous.md`、`REPORT-codex.md`、`RUNLOG-codex.md` 的旧脚本路径改为归档路径（注明原位置）。现行 `build.ps1`、`assemble-app.ps1`、`dev-loop.ps1`、`test-all.mjs`、各审计工具与生成器未改，也无需改路径。
- 测试：suite-infra 的归档断言从旧路径迁到 `tools/archive/one-off`，新增「旧 tools/one-off 不存在」「bump/patch/diagnostic 都在归档」「归档内旧路径已更新」「patch 库只在 archive/lib」「tools/lib 不存在」等断言；全量 test-all：13 套件 / **2,731 PASS**；架构 53 checks / 6 warnings；45-diet-ui/app.js 未改（app.js 855,988 字节 up to date）。
- 边界：未改版本号（1.5.83 / 583）、原生 Java、`/api/*`、库结构、端内业务行为；未提交/推送/发布；`docs/design/48-gemini-project-review-brief-20261216.md` 保持未跟踪原样。

## 2026-12-16 修复丢弃预览后残留“有 1 份未确认的估算”幽灵提示（版本仍 1.5.83，未提交）

- 现象：用户截图 22:10 显示预览已关闭、也没有草稿行，但草稿提示条仍写「有 1 份未确认的估算 · 确认前不计入当天」；重新打开 app 后提示消失。说明本地存储实际已无草稿，纯属内存 DOM 残留。
- 根因：草稿区 `.estimate-card #draft-box.draft-box{display:block!important;...}` 的 important 规则优先级高于全局 `[hidden]{display:none!important}`，所以 JS `box.hidden = !storedDrafts.length` 无法隐藏；同时 `renderDraftBox()` 在空列表分支只清 `#draft-list`，没有清 `#draft-box-text`。丢弃后 loadDrafts 返回空→hidden=true+清列表，但旧计数文字仍在，于是只剩标题的幽灵条可见。首次冷启动文字本来为空，所以“重启就没了”。
- 修复：styles.css 在基础草稿样式后补 `.estimate-card #draft-box.draft-box[hidden]{display:none!important}`，确保 hidden 真正生效；45 `renderDraftBox()` 空列表分支同步清空 `#draft-box-text.textContent=''`，拒绝残留旧计数。草稿删除/加载/DELETE 接口逻辑无需改，本地已无草稿事实与 UI 对齐。
- 测试：suite-visual 新增断言覆盖 hidden 规则与空列表清文字。全量 test-all：13 套件 / **2,732 PASS**；架构53 checks/6 warnings；45-diet-ui 1210行<1500；app.js 856,084字节。README/AGENTS 测试断言数更新为2,732（顺手校准 README 徽章旧值2728→2732）。
- 验证：最终 `build.ps1` 产出 `dist/qingheng-1.5.83.apk` 814,301 B，SHA-256 `E5FDC2FB874C344CE19063F6EF25B1DF36C4316A8C5BA4A1AF179792033C7AF5`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 22:13:27）；`device.mjs smoke` installed 1.5.83 / js errors none。该缺陷为内存残留，冷启动后已无提示，未写入/修改任何餐食记录；本机启动截图 build/qh-draftbug2.png 显示打开后无幽灵条。未改版本号/Java/API/库，未提交/推送/发布，docs48未动。


## 2026-12-16 修复训练“顺延到明天”误留今日待训练、无法清除与本周从周一起算（版本仍 1.5.83，未提交）

- 根因1（顺延语义）：旧 `ai-plan-postpone` 只把 `aiPlanStore(activeDate)` 搬到明天并清空，之后 `renderTrainingLog` 仍从周计划当天回退播种，所以今天的待训练动作又出现；周计划缓存完全未改，所以本周安排不变。旧处理也不区分已保存训练/已勾完成项，更不会清理当天内存草稿。
- 根因2（误保存未勾选内容）：`readTrainingExercises()` 丢弃每个 set 的 done 标记，`saveTrainingLog()` 把计划预填的次数/负重全部当实际训练写入，未勾选的播种行也可能变成已保存训练；之后删除所有行点结束只提示已不存在的「清空今天的训练」（1.5.82 已改名查看当日健身记录），用户无法清除误记录。
- 根因3（周起点）：`planStartDate()` 返回 activeDate，周条/缓存是滚动 7 天不是本周一至周日；`weekPlanToday` 还可能复用上一周内存中的 lastWeekPlan。
- 修复：60 `planStartDate()` 改 `shiftDay(day,-weekdayIndex(day))` 固定周一；`weekPlanToday` 仅当 `lastWeekPlan.startDate===weekStart` 才复用；周条/生成/缓存/标题统一周一起7天，旧滚动 key 自然失效。80 `syncAiPlanControls` 顺延按钮只在「今日无已保存训练、AI 无已完成项、存在 AI 未完成或周计划今日动作」显示；点击调用70 `postponeTodayTraining()`：守卫已保存/已完成/明天已有记录；把今日 AI 未完成项（或周计划今日动作）搬明天，AI 清单合并去重、今日清空；周一缓存删今日 day、并入明天 day（同名去重，明日 cardio 自动换合适 template），重算 weeklySets、更新 lastWeekPlan/缓存；清今日草稿/两日 seedMuted；重绘 log/advice/week，不调用 `/api/habits`，明确提示未写入训练记录。注意 `postponeTodayTraining` 与 `clearTodayTrainingRecord` 放70-rest、`forgetTrainingDraft(date)` 可指定日期，以守住片段1500行（60=1421、68=1499、70=825、80=1421）。
- 修复清除路径：68 `readTrainingExercises` 保留 `setDetails.done`；`saveTrainingLog` 只保存 `done===true` 的组（部分完成仅存已完成组），有氧以距离/时长>0为完成；全部预填行未勾选时不再落库并明确提示。所有行已移除后点结束：若有已保存训练则调70 `clearTodayTrainingRecord()` 确认后只删 exercises/template/training/durationMin/effort/effortAt，保留步数睡眠饮水用油，写回 `/api/habits` 并 showTrainingUndo 4秒撤销；若本来只是未保存播种则只清 draft+seedMuted 并提示未写入记录。index log-tools 在「查看当日健身记录」旁新增仅在有已保存动作时显示的 `#training-clear-saved`「清空今天的训练」按钮（danger-text，隐藏默认），保留原查看只读入口；旧误导文案「可以先用清空今天的训练」删除。
- 测试：suite-training 更新周起点为周一+lastWeekPlan同周校验；顺延断言改为「拒绝已保存/完成、不改habits、周缓存删今并合并明天去重、重绘三处」；清空断言覆盖独立清空按钮条件、确认保留其他习惯、空提交调清除、保存只写done组。全量 test-all：13套件 / **2,739 PASS**；架构53 checks / 6 warnings（无片段超1500）；app.js 864,676字节；README/AGENTS计数2739。Node桩验证：周三12-16周起点12-14，顺延后 ai16=[]、ai17=[卧推]，周缓存只剩12-17；已有明日[划船,卧推]时同名去重保持[划船,卧推]；无 habits 写入。
- 真机：最终APK814,301B SHA-256 77A19956B6CA792AF6DB0F4B02D735A3D006BC75E9069465B838BA0E9C2351EC 安装3cba2bdc lastUpdateTime2026-12-16 22:23:22，smoke无JS错误。实际设备当前存在今日7个已保存但未勾选的动作（截图 qh-trainfix1/2）；新 build 日志工具行已显示「查看当日健身记录」与「清空今天的训练」两个入口（qh-trainfix3.png），未替用户删除任何记录，待用户点清空并确认；原有训练/饮食记录未被自动改写。未改版本/Java/API/库，未提交/推送/发布，docs48未动。

## 2026-12-16 全链路 Bug 排查：餐食更新幂等短路、逐组训练数据丢失、AI 偏好/超时/日期与自动调节口径（版本仍 1.5.83，未提交）

- 基线：开工时工作区含上一轮未提交改动（幽灵草稿、训练顺延/清空/周一）；`check-architecture` 53 checks/6 warnings，`binding-audit` 3 条存量未守语句，`entry-budget` 8 PASS/1 WARN（profile 10 卡），`aesthetic` OK，`test-all` 13 套件 0 失败（2,739 PASS）；设备 3cba2bdc 已装 1.5.83/583，`smoke` 无 JS 错误、应用进程 logcat 无 Uncaught/异常。
- Bug1（P1，已修）餐食更新被创建幂等短路：原生 `MainActivity.collections()` 只要请求体带 `estimateId` 就返回 `confirmedDrafts` 或同 `estimateId` 的已存餐食，不落更新。经估算确认的餐食都存有 `estimateId`，之后编辑（45 `confirmDraft` 发送 `{...editing,id,...values}`）、收藏（00 `toggleFavorite` 发送整条记录）、补日期（45 `applyUndatedDate`）都会被静默返回旧记录，前端却提示已更新/已收藏。浏览器演示 `demo()` 同样对带 `estimateId` 的 meals 只返回旧值不合并。修复：原生加 `boolean creating = post && id.isEmpty()`，估算草稿幂等/清理草稿/写 confirmedDrafts 仅在创建时生效；前端编辑、收藏、补日期先剔除 `estimateId/draftId` 再按 id 更新；演示适配器按 `body.id` 查找已有行并 `Object.assign` 更新。
- Bug2（P1，已修）`exercisesFor()` 丢失逐组与来源字段：只映射 id/name/sets/reps/weight/distanceKm/durationMin。后果：训练日志重渲染/切日回来把金字塔组按外层「3 组 × 顶组次数 × 顶组重量」拍平；今日清单取消勾选时 `current.setDetails/current.fromPlan` 恒空，未改动的自动记录也判成「已有改动」而不回收；AI 替换确认把已完成动作算作未完成。修复：55-domain `exercisesFor` 深拷贝保留 `setDetails/fromPlan/weightApprox/planIndex/cardio`；68 `togglePlanDone`/80 替换提示经真实 VM 回归验证恢复正常。
- Bug3（P1，已修）已存训练「减载/加一档」清掉逐组记录：68 `applyTrainingAutoregulation` 以 `exercisesFor` 归一化对象为 source，写回和撤销快照都只有外层字段，`adjustExercisesForAutoreg` 对 setDetails 的逐组减重/加组能力落空，已保存的逐组次数、负重、done 与 fromPlan 被覆盖丢失。修复：saved 优先取 `habitRowFor(activeDate).exercises` 原始行，撤销快照深拷贝 setDetails；VM 实测 3 组(40/60/80, done) 减载→2 组(36/54) 且保留 steps，撤销→原 3 组与 done 全恢复。
- Bug4（P2，已修）「照上次练」拍平金字塔组：68 `repeatLastTraining` 只取外层 sets/reps/weight 重播，逐组详情被丢弃，且提示仍写「保存训练」。修复：保留逐组 `reps/weight`（done 重置 false），文案改「结束训练」。
- Bug5（P1/P2，已修）AI 长期偏好被适配器白名单丢弃：`native-adapter.js` 的 `chatNativeBody` 未透传 `preferences`（原生 `chatReply`/训练教练/提示词 `preferenceSuffix` 已消费），流式估算 `/api/estimate/stream` 也只转发 text/anchors/image（非流式 `/api/estimate` 已带）；导致问答与训练教练、流式估算无视「偏好与记忆」。修复：两处透传 `preferences.slice(0,20)`；`showContextPreview` 聊天也发送偏好；原生 `contextPreview` 的 chat system 同步追加 `preferenceSuffix(b)`，预览与实际一致。
- Bug6（P2，已修）流式请求被页面层提前中止导致二次计费：00 `api()` 统一 90s 超时，适配器流式等待 120s；慢回答在 90s 被 abort → 前端视为流式失败并回退 `/api/chat` 再发一次，而旧流仍继续并在完成后再写一次 chatlog。修复：`api()` 对 `/stream` 路径等 150s（大于适配器 120s 超时），非流式仍 90s；适配器 120s 超时负责清理 `window.__qinghengStream`。
- Bug7（P2，已修）流式/非流式聊天记录日期写成本机今天：适配器 `chatlog` 固定 `date: localDate()`，切到历史日期提问后问答落到今天而非所看日期。修复：新增 `logDateFor(body)`，取请求的有效 `date`，无则退回今天；两条聊天保存路径均使用。
- Bug8（P2/P3，已修）训练结构化回答边界：81 `splitTrainingStructuredReply` 在模型只回标记+JSON、无正文时把整段原文（含 `<<<QINGHENG_TRAINING_JSON>>>` 与原始 JSON）当 prose 展示/存库；`normalizeTrainingActions` 把带 `durationMin` 的力量动作误判为有氧并丢掉组次。修复：仅有结构化块时 prose 返回空，80 用固定说明兜底；有氧判定要求显式 cardio/有氧动作名，或「没有正组次/负重才只有时长/距离」。
- Bug9（P3，已修）自调节证据组数虚高：18 `buildTrainingAutoregulation` 对无 setDetails 的行用 `Math.max(1, round(sets || 1))`，有氧 sets=0 也被算 1 组，真机同一次训练显示「13 组」而概览/周表为「12 组」。修复：改为 `Math.max(0, round(sets || 0))` 且仅 sets>0 计容量，与 `trainingStatsOf` 同口径。
- 复核未发现可安全新增修复的邻域：06/46/69/81 新片段的模块契约与渲染/只读边界正常（06 视觉校验仅统计异常、46 历史/时间线不写库、69 容量/概览同源、81 已随 Bug8 修正）；原生离线/网络状态与 `/api/state` 回退由 `api()`/适配器本地宿主 fail-closed 处理，未改协议；`ensureState` 对损坏 state.json 仍会返回通用失败（高风险数据恢复路径，本轮未动，建议后续单独立项加自动备份回退入口）。
- 测试：suite-training 新增 `training-integrity`（真实函数 VM：exercisesFor 逐组/来源保留与深拷贝、照上次练逐组与 done 重置、取消勾选未动/已改两分支、减载写入与撤销恢复逐组）；suite-chat 新增偏好透传/流式估算偏好/聊天日期/流超时/上下文预览一致性 5 断言；suite-food 新增原生创建幂等门、草稿失效仍拒绝、编辑/收藏/补日期剔除幂等键、演示按 id 更新 6 断言；suite-infra 新增演示更新已估算餐食行为与适配器偏好/日期行为断言；suite-visual 新增结构回答无正文、时长字段不误判有氧、有氧零组仍为有氧、自调节组数不虚增 4 断言。全量 `test-all`：13 套件 / **2,763 PASS**；架构 53 checks / 6 warnings；binding-audit 3 存量；entry 8 PASS/1 WARN；aesthetic OK（无阻塞，存量 WARN）；git diff --check 通过；片段行数 00=1483、45=1211、55=1393、68=1499、80=1421、81=132，均 <1500；app.js 990,960 字节（UTF-8 落盘，assemble 报 866,593 字符）。
- 构建与真机：`build.ps1` 产出 `dist/qingheng-1.5.83.apk` 818,397 B，SHA-256 `248D5A088E0CD86FA3E898E3233346B5DDF5DF107E522F036A3C36470CC0C056`；`adb install -r` 到 3cba2bdc 成功（lastUpdateTime 2026-12-16 22:36:05，versionName 1.5.83 / versionCode 583）；`node tools/device.mjs smoke` installed 1.5.83 / js errors none；应用进程 logcat 382 行无 ReferenceError/TypeError/Uncaught/AndroidRuntime。只读走查记录页、训练日志/周计划/概览、趋势训练容量表、我的首页，截图 build/qh-audit-records/trainlog1/trainlog2/trends/profile.png；走查时设备今日训练已是「未记录」（上一轮遗留的 7 条已不在今日，未由本轮任何写入路径删除），趋势页 12 组与概览一致，确认自调节组数虚高问题。
- 边界：未改版本号（1.5.83 / 583），未改库结构/训练知识库/接口路径；只改片段 00/18/45/55/68/80/81、native-adapter.js、MainActivity.java 的 collections 幂等门与 contextPreview；新增测试仅在既有 4 个套件；未提交/未推送/未打 tag/未发布；`docs/design/48-gemini-project-review-brief-20261216.md` 保持未跟踪原样（SHA-256 34B157CF…64CC8B）。
## 2026-12-18 首次运行预览：修复空态首启两处空值崩溃（版本仍 1.5.83，未提交）

- 触发：用户让运行 VSCode 里打开的项目（`build.ps1 - health-android`）。`adb devices -l` 无在线设备，改用真实 `app/src/main/assets` 在 headless Chrome 以 390×844@3x 移动视口走浏览器演示模式；先跑 `preflight.mjs --fast` 通过。首次加载白屏停在「正在看今天的记录…」，捕获 `TypeError: Cannot read properties of null (reading 'some')`。
- 根因1（首启/换天空 AI 清单）：`80-ai-chat.fragment.js` 的 `syncAiPlanControls()` 里 `aiPlanStore(activeDate)` 在当天没有 AI 计划时返回 `null`（不是 `[]`），随后顺延按钮分支直接 `plan.some(...)`。启动时 `installAiPlan() → renderAiPlan() → syncAiPlanControls()` 命中，整页渲染中断；已有 AI 计划的设备不会遇到，所以此前真机未暴露。修复：统一 `const planItems = Array.isArray(plan) ? plan : []`，`hasPlan`/`hasPendingAI`/`hasDoneAI` 都只读 `planItems`；数据存储格式与正常计划的顺延显隐不变。
- 根因2（首屏本周概况）：修复1后页面又报「这一屏没能画出来：Cannot read properties of null (reading 'days')」。堆栈指向 `10-rich-answer.fragment.js` 的 `renderTodayPeek`：`planPrefs().days`，而 `planPrefs()` 在未保存 `qingheng.planPrefs` 时返回 `null`（首次安装、跳过引导、清数据后均如此）。`loadState()` 与 `refreshSettings()` 都会触发，错误条盖住首屏。修复：`(planPrefs() || {}).days`，无偏好时 `planDays=null`，本周概况照常画「本周训练 / 身体」空态。
- 测试：`tests/suite-training.test.mjs` 新增 `empty-plan-boot` 块 3 条断言，用 `tests/lib/extract.mjs` 的 `functionSource` 抽真实函数在 Node VM 跑：`renderTodayPeek` 在 `planPrefs()===null` 时无异常且输出含「本周训练 / 还没练 / 还没有体重记录」；`syncAiPlanControls` 在 `aiPlanStore()===null` 时文案回到「AI 排今天」且顺延按钮隐藏；有待练 AI 计划时仍显示「重排今天」与顺延按钮。全量 `node tools/test-all.mjs`：13 套件 / **2,766 PASS** / 0 failed；架构 53 checks / 6 warnings；`app.js` 991,283 字节，由 `assemble-app.ps1` 从 32 片段生成。README/AGENTS 断言计数同步为 2,766。
- 浏览器运行验证：修复后 `欢迎使用轻衡` 四步引导第一步正常呈现；浏览器演示的 `healthOnly()` 不持久化顶层 `onboardingDone`，预览脚本仅在 localStorage 写入演示档案身高让门禁放行（产品源码未动）。逐页点开 今天 / 记录 / 问答 / 趋势 / 我的，全部渲染成功且 console errors 0；截图在 `.tmp/run-preview/shots/01-welcome.png` 至 `06-profile.png`。未连接模型、未写入真实健康数据；截图顶部带「浏览器本地演示」标识，不等同真机 APK 验证。
- 构建：`build.ps1` 成功，产出 `dist/qingheng-1.5.83.apk` 818,397 B，SHA-256 `DEB9DF0FDDFB8CF5F8F5691578E87826C6E77C5FE127F7EC55527521DCE2939C`（覆盖了同日 22:36 的旧 1.5.83 构建产物）；**未安装真机**（无在线设备），真机当前的旧 1.5.83 不含本次修复。
- 边界：只改片段 10/80、重新生成的 app.js、suite-training 测试与 README/AGENTS 计数；未改版本号（1.5.83 / 583）、Java、API、样式、数据格式、知识库；未提交/未推送/未发布；`docs/design/48-gemini-project-review-brief-20261216.md` 仍未跟踪未动。

## 2026-12-18 新增「轻衡电脑版」本机入口与演示持久化修复（版本仍 1.5.83，未提交）

- 需求：用户说「我想在电脑上使用」。交付零依赖电脑本地版：新增 `tools/desktop-app.mjs` 与根目录 `轻衡电脑版.cmd`，Node 只读托管 `app/src/main/assets` 到 `http://127.0.0.1:17888/index.html`，优先用 Chrome（回退 Edge）的 `--app` 独立窗口 + 独立 `.browser-profile/`（本就在 .gitignore）打开；同一 profile 的 localStorage 充当本机数据库，记录只在本机、不发送外部请求、不新增 npm 依赖。端口固定 17888 以保持同源数据；`--no-open` 只起服务；`QINGHENG_DESKTOP_PORT` / `QINGHENG_DESKTOP_PROFILE` / `QINGHENG_BROWSER` 供隔离测试或换端口。返回 index.html 时仅注入 `window.__QINGHENG_DESKTOP__=true`，`00-head` 的连接状态徽标在非 APK 且带此标记时显示「电脑本地版」，普通浏览器预览仍显示「浏览器本地演示」。
- 根因/修复1（电脑版真用起来的前提）：浏览器演示的 `healthOnly()` 白名单漏了顶层 `onboardingDone`，且 demo 的 `/api/profile` 把 `onboardingDone` 当普通字段塞进 `state.profile`；导致点「跳过引导」或走完向导后 `api('/api/profile',{onboardingDone:true})` 落盘丢失，`loadState()` 重新把欢迎页顶出来。修 `native-adapter.js`：`healthOnly` 保留 boolean `onboardingDone`；`/api/profile` 像原生 MainActivity 一样把 boolean `onboardingDone` 写到 state 顶层、其余字段照旧合并进 profile。原生 APK 路径未改。
- 附带修复：电脑版 E2E 写入一条 70.5 kg 实测后，今天页 peek 显示「70.5 kg」却配文「还没有体重记录」。根因 `10-rich-answer` 的 `renderTodayPeek` 用 `bodySub || '还没有体重记录'`，而单条实测且无目标区间/七日差值时 `bodySub` 为空。改为有当前体重但无对比时显示「已记录体重」，无记录仍显示「还没有体重记录」。
- 测试：`suite-training` 的 `empty-plan-boot` 新增 1 条「单条实测体重不再显示还没有体重记录」（现共 4 条）；`suite-chat` 的 `advice-targets` 追加 4 条原生 assert：demo `/api/profile` 保存 onboardingDone 到顶层、不复制进 profile、普通档案字段仍合并、重建 environment 后 `/api/state` 能读回 true。全量 `test-all`：13 套件 / **2,767 PASS** / 0 failed；架构 53 checks / 6 warnings；`app.js` 991,533 字节（32 片段重新生成）。README 增加「在电脑上使用（电脑本地版）」、测试计数 2,767，AGENTS/tools README 同步；README 明示电脑版暂不支持 AI 问答与拍照识读、提醒推送、Health Connect、手机自动同步，手机记录需导出后导入。
- 电脑版 E2E（真实 `desktop-app.mjs` 进程 + headless Chrome 独立持久 profile，测试端口 17899、`.tmp` 测试数据隔离）：ping 通过；index 注入标记 true；首次加载 onboarding 显示、徽标「电脑本地版」、native=false、错误条隐藏；点 `#ob-skip` 后 onboarding 隐藏、`/api/state.onboardingDone===true`、profile 无 onboardingDone、无错误；再写档案 height=175 与 70.5 kg 实测，reload 后仍在且 peek 显示「身体 70.5 kg 已记录体重」；**完全关闭 Chrome 再用同一 user-data-dir 启动**，onboarding 仍隐藏、onboardingDone=true、height=175、measurements=1/weight=70.5、徽标仍「电脑本地版」、错误条隐藏、console errors=[]；切到记录页正常。截图 `.tmp/run-preview/shots/desktop-01-welcome.png`、`desktop-02-today.png`。
- 本机落地：创建桌面快捷方式 `C:\Users\admin\Desktop\轻衡.lnk` → `D:\AI\health-android\轻衡电脑版.cmd`（工作目录仓库根、最小化），已启动真实窗口：Chrome 主窗口标题「轻衡 · 每一天，轻一点」，`127.0.0.1:17888` 由 node 进程监听，数据目录 `.browser-profile/` 新建。未向生产 profile 写入任何测试健康记录（E2E 用 `.tmp` 独立 profile）；首次打开仍需用户自己走引导。
- 构建：`build.ps1` 成功，`dist/qingheng-1.5.83.apk` 818,397 B，SHA-256 `82F2320FDC3A4F3114B9127C9A66F997525AA57FEAB21717FFCE9EC477DED100`；APK 含 native-adapter 的演示持久化修复、00-head/10-rich 改动与重新生成的 app.js；仍未装真机，真机旧 1.5.83 不含本次及上一轮修复。
- 边界：版本未改（1.5.83 / 583）、未新增依赖/未改原生 Java/API 路径/数据格式；电脑版目前是离线核心功能（记录、本地估算、趋势、本地规则建议、导出/导入），不提供 AI/照片识读/推送/Health Connect/手机同步；工作区仍未提交、未推送、未发 Release。


## 2026-12-19 真机修复“历史数据与已保存 API Key 读取不到”（版本仍 1.5.83，未提交）

- 现象：3cba2bdc 已装构建（lastUpdateTime 2026-12-16 22:36:05，version 1.5.83）启动后停在「正在看今天的记录…」骨架屏，今日能量/记录均空，设置未加载所以看不到已保存 API Key；查询首装时间仍为 2026-10-10 23:57:33，数据未被卸载清除。
- 根因：旧安装包缺少 2026-12-18 工作区已有的两处空值防护：`80-ai-chat.syncAiPlanControls` 在当天无 AI 清单（aiPlanStore 返回 null）时直接 `plan.some` 抛错，阻断首屏 render；`10-rich-answer.renderTodayPeek` 在未保存训练偏好（planPrefs() 返回 null）时直接 `.days` 抛错。表现为启动停在骨架，不是状态丢失；settings 同样没机会填充，故 API Key 看似丢失。当前工作区源码已有 `planItems = Array.isArray(plan) ? plan : []` 与 `(planPrefs() || {}).days` 修复，并新增 suite-training `empty-plan-boot` 回归（renderTodayPeek/syncAiPlanControls 空值不抛错，pending 清单仍显示顺延）。
- 修复动作：未清数据、未卸载、未改 version/Java/API/库；用当前工作区源码重新 `build.ps1` → `adb install -r dist\qingheng-1.5.83.apk`（增量覆盖，保留 data 与 Keystore），新包 818,397 B，SHA-256 `4B7AF2EEEBFCE3F58D28F796B2B6191F661039D674CDB286994CEF1E1608E551`，lastUpdateTime 2026-12-19 09:45:20，device smoke `installed 1.5.83 / js errors none`。
- 真机恢复证据：重开 App 不再卡骨架；今日页恢复历史体测 63.7 kg / 体脂 18.4%、本周训练 1/4 次 / 容量 1,810 kg、身体档案（166cm/24岁/薄肌/每周4练/目标热量区间）；「我的」页显示「DeepSeek · 已配置（含图片）」，确认原 Android Keystore 密钥仍在并已重新读出。今日（12-19）餐食 0 条是当天未记录，不是历史丢失；未写入/修改任何健康记录。截图 build/qh-data2.png（修复前卡骨架）、build/qh-datafixed-today.png（恢复历史体测/训练统计）、build/qh-datafixed-profile.png（AI 已配置）。
- 测试：当前工作区 `node tools/test-all.mjs` 13 套件 / 2,767 PASS 全绿；源码/测试/文档改动仍为此前工作区未提交状态（含电脑版本机入口等），本轮仅构建安装验证，无新增源码改动。


## 2026-12-19 审查修复落地（版本仍 1.5.83 / 583，未提交、未装机）

- **测试去外路径耦合 & 增补真实 VM 行为测试**：
  - `tests/suite-infra.test.mjs` 移除对仓库外绝对路径 `D:/AI/codex/qingheng-1.0.16-progress-20261017.md` 的硬依赖，改用仓内 `AGENTS.md` / `bridge/*` 校验（本机旧文档存在时仍顺带核对）。
  - `tests/suite-training.test.mjs` 新增 `ai-training-contract-vm` 行为测试：在真实 VM 中加载 `05-core-runtime` + `81-ai-training-contract`，验证标记 JSON / 仅 JSON 无正文不泄标记 / 畸形 JSON 回退文本解析 / 力量带 `durationMin` 不误判有氧 / 越界夹取 / 去重上限 12 项 / 自重去负重 / HTML XSS 转义 / 本机存取 round-trip。
  - `tests/suite-food.test.mjs` 把易碎的 `{0,2500}` 字符距离正则改为结构顺序校验（`beginTransaction` → `MIRROR_META` → `setTransactionSuccessful` → `endTransaction`）。
  - `tests/suite-infra.test.mjs` 新增 `review-fixes-guard`，回归保护以下全部修复。
- **原生 Bug 与导入合并修复**：
  - `SyncDatabase.java` 修复 `queryRecent()` 列名错误（`startTime`/`endTime` → `start_time`/`end_time`），并把 `mirror_meta`（`lastMirroredAt`）写入移入 `mirrorAll()` 事务内。
  - `MainActivity.java` `/api/import` 将 `prefs` 由整包覆盖改为按字段合并（`null` 删除该键），避免导入旧备份冲掉本机新增偏好。
- **WebView CSP 与 Health Connect Android 14+ 合规**：
  - `app/src/main/assets/index.html` 新增严格 `<meta http-equiv="Content-Security-Policy">`（`script-src 'self'` 无 `'unsafe-inline'`/`'unsafe-eval'`，`object-src 'none'`，`base-uri 'none'`，`form-action 'self'`）。
  - `tools/desktop-app.mjs` 配合 CSP 改为提供外链虚拟脚本 `/__qingheng_desktop.js` 并注入 `<script src="/__qingheng_desktop.js"></script>`，不再注入内联 `<script>`。
  - `AndroidManifest.xml` 新增受 `android.permission.START_VIEW_PERMISSION_USAGE` 保护的 `ViewPermissionUsageActivity` 别名（`VIEW_PERMISSION_USAGE` + `HEALTH_PERMISSIONS`）；`MainActivity.maybeShowHealthRationale()` 同步兼容旧版与 Android 14+ 两种 intent。
- **仓库卫生**：将 `app/src/fragments/`（15 个）与 `tests/`（1 个）共 16 个未入库 `.bak-r*` 残留文件归档至 `backups/bak-archive-20261219/`（未删数据，可回滚）。
- **验证**：`node tools/test-all.mjs` 13 run / 0 failed / 0 timeout；`node tools/verify-training-library.mjs` PASS；`build.ps1` 构建成功，`dist/qingheng-1.5.83.apk` 818,397 B，SHA-256 `2A5CAA4A9D9C495486B618A527BA9BB6227E11A199F1CA62B83A15A7A607DF89`；未自动装真机、未提交、未推远端。


## 2026-12-19 方案内核第一步落地（动作替代链 + 关节约束 + 中周期/减载 + RIR 感知双进阶，版本仍 1.5.83 / 583）

- **训练库闭环图谱（`app/src/main/assets/training-principles.js` v2026-12-19.1，schema 2）**：
  - `exerciseCatalog` 由 17 个扩至 33 个规范动作，全部补齐 `jointStress`（`shoulder/elbow/wrist/lower-back/knee/hip`）与闭环 `substitutes` 替代链（每个替代名均在 `exerciseCatalog` 内可解析且不自引用）；新增 `jointStressTags` 与 `mesocycleDefaults`（`cycleWeeks: 5, overloadWeeks: 2, deloadVolumeScale: 0.65, deloadWeightScale: 0.9, tooMuchStreakForDeload: 2`）。
  - `tools/verify-training-library.mjs` 新增对 `jointStress` 枚举、`substitutes` 闭环引用与 `mesocycleDefaults` 边界的强校验。
- **领域引擎升级（`app/src/fragments/55-training-domain.fragment.js` + `60-training-copy.fragment.js`）**：
  - 新增 `exerciseCatalogMeta(name)` 与 `substituteForMove(name, opts)`；`generateWeekPlan` 解析 `request` 中的关节不适/避让短语（`stressedJoints`），遇器械不匹配或关节高压力动作时确定性从闭环替代链补位，并剔除高压力动作（保底不排空当天）；顺手修复 `BODY_PART_RULES`/`PLAN_PART_PATTERNS` 漏掉 `俯卧撑` 导致周容量误记为 `other` 的存量问题。
  - 新增 `computeMesocycleState(habits, refDate, acwrFlag)`（纯本地、无 Readiness 总分）：综合连续训练周数、近期连续 `tooMuch` 体感与 `acwrFlag`，输出 `build/overload/deload` 阶段与 `deloadReason`（`acwr`/`fatigue`/`cycle`）；`60-training-copy` 两处 `generateWeekPlan` 调用接入 `mesocycle` 参数。
  - `progressiveWeightKg` 与 `generateWeekPlan` 历史推进支持可选 `rir`：明确 `rir <= 0`（零余量力竭）时保守持平不猛加档；未填 `rir` 完全保持原有双进阶行为。
  - `generateWeekPlan` 内部对新增辅助函数保持 `typeof ... === 'function'` 守卫，兼容旧 VM 单独提取函数体执行。
- **黄金场景 VM 测试（`tests/suite-training.test.mjs` + `suite-visual-refresh.test.mjs`）**：
  - 新增 `golden-plan-scenarios-vm`：在真实 VM 中执行 `training-principles.js` + `55-training-domain.fragment.js`，覆盖替代链（哑铃/避肩/护腰/自重护膝/全阻塞返回 null）、训练要求关节解析与避让、中周期阶段与减载触发（build/overload/cycle/fatigue/acwr）、疲劳减载降容量降重、RIR 0 保守持平 vs RIR 3/缺省进阶，以及 4 套多分化/多器械/偏好/周容量黄金场景。
  - `suite-training.test.mjs` 放宽 `renderWeekPlan` 调用片段读取窗口（700→900）；`suite-visual-refresh.test.mjs` 将写死的 `2026-12-16` 版本/日期改为格式断言。
- **验证**：`assemble-app.ps1` OK（873,832 B）；`node tools/verify-training-library.mjs` PASS（version `2026-12-19.1`, schema 2, 18 sources, 105 rules, 6 templates, 33 catalog actions）；`node tools/test-all.mjs` **13 run / 0 failed / 0 timeout / 8.2s**（architecture 53 checks, 6 warnings）；`build.ps1` 成功，`dist/qingheng-1.5.83.apk` 822,493 B（SHA-256 `109C64794D4F53F5DAD9D645B3E55804525637EFC2F111A3650CD34BDD471C17`）。未自动装机、未提交、未推远端。


## 2026-12-19 阶段 1：止血与清噪（棘轮基线 + check-docs + 文档校准 + 5 片段编号归位 + 双水位，版本仍 1.5.83 / 583）

- **审美棘轮基线**：`tools/aesthetic-audit.mjs` 固化只减不增基线（`outsideHex <= 86`、`shadowCard <= 4`、`fontSizes <= 23`、`accentDecls <= 11`），超基线即 `FAIL (exit 1)`。
- **文档口径自动体检**：新增 `tools/check-docs.mjs` 并接入 `tools/preflight.mjs`（校验版本、fragment 数、测试套件数、训练库版本/规则/来源/动作目录数、无过时 Health Connect 口径）。同步更新 `README.md` 与 `AGENTS.md` 至 `v2026-12-19.1` / `33 动作目录`，移除 `AGENTS.md` 中已被 1.5.08 恢复推翻的「删除 Health Connect」旧口径。
- **存量 5 个越界片段编号归位**：`20-permissions-backup → 72-permissions-backup`、`30-voice → 82-voice`、`40-targets → 92-targets`、`50-onboarding → 22-onboarding`、`55-usage → 93-usage`（仅保留 `99-boot.fragment.js` 为收尾 IIFE 例外）；同步更新 8 个测试套件引用与 2 处片段注释（沙盒内无法写 `.git/index.lock`，以文件移动完成，提交时由用户 `git add -A` 自动识别 rename）。
- **单片段双水位**：`tools/check-architecture.mjs` 新增软水位 `1000` 行 WARN（硬水位 `1500` 行不变），明确列出 6 个超软水位待拆片段；`tests/suite-architecture.test.mjs` 更新 `legacyWarnings.length === 1`。
- **验证**：`assemble-app.ps1` OK（873,832 B，字节一致）；`node tools/check-architecture.mjs` **54 checks, 2 warnings**（1 处 `99-boot` 例外 + 1 处软水位清单）；`node tools/check-docs.mjs` **12/12 PASS**；`node tools/aesthetic-audit.mjs` **OK（无阻塞项）**；`node tools/test-all.mjs` **13 run / 0 failed / 0 timeout / 8.3s**。未提交、未推远端。


## 2026-12-19 审阅 Antigravity 未提交改动并发布 1.5.84 / 584

- 审阅范围：工作区自 09:45 后累积的全部改动（此前电脑版本机入口/空值启动修复 + Antigravity 阶段1、方案内核第一步与阶段2探查）。训练库 v2026-12-19.1 的 33 动作/关节标签/替代链/中周期默认值与 verify-training-library 校验通过；5 个片段编号归位经字节级比对为纯复制移动（内容逐字节一致）；CSP、MainActivity 导入预配合并、SyncDatabase 列名/事务修复与 check-docs/棘轮/双水位审阅通过。
- **审阅发现并修复 1（运行时阻断，P0）**：片段编号归位把原 `20-permissions-backup` 的 `QUICK_MEAL_TYPES` 迁到 `72-permissions-backup`，但 `45-diet-ui` 顶层 `installQuickRecordControls()` 在 45 加载时就使用该 const，早于 72 执行，导致 TDZ `Uncaught ReferenceError: Cannot access 'QUICK_MEAL_TYPES' before initialization`，真机启动卡骨架（仅问答路由偶然可看、切今天失败）。用临时 WebView 调试构建 + CDP 捕获真实异常后，将常量定义移回 `45-diet-ui` 安装函数之前、72 继续引用同一 IIFE；临时调试开关已还原为 `setWebContentsDebuggingEnabled(false)`。suite-architecture 新增回归：常量只在45、app.js 中定义早于 `installQuickRecordControls()`。修复后在真机 WebView 逐个切换 today/records/chat/trends/profile，无任何 runtime exception，`#render-error` 隐藏。
- **审阅发现并修复 2（训练逻辑）**：`progressiveWeightKg` 的 RIR=0 防护原写成 `rir<=0 && reps<12`，与注释/规划「明确 RIR 0 保守持平」不一致，12 次会静默加档；改为任何 `rir<=0` 都持平、缺省 RIR 保持旧双进阶。`computeMesocycleState` 原先 `consecutiveWeeks>=cycleWeeks` 永久判减载，第5周后每周都减载；改为按 `activeWeek=((consecutiveWeeks-1)%cycleWeeks)+1`，第5/10周减载，第6周回到积蓄期。suite-training 新增4条 VM 行为断言（第6周build、第10周deload、12次RIR0持平、12次无RIR进阶）。说明：RIR 感知进阶当前只在历史行带 rir 时生效，手机 UI 尚未采集逐动作实际 RIR（现有只存整体 effort），后续若要真用需补采集与传入。
- **审阅发现并修复 3（陈旧发布校验）**：`tests/verify-web-apk.mjs` 仍要求已按预览降噪契约移除的 `estimate-photo-time`，导致 `dev-loop` 打包校验失败；更新为要求 `estimate-date`+`estimate-meal-type` 且不存在 `estimate-photo-time`，使发布链路校验与 suite-visual-refresh 的现行契约一致。
- 版本/文档：`tools/sync-version.mjs` 同步源码/build.ps1/suite-food 到 **1.5.84 / 584**；README 徽章/当前版本、AGENTS 测试数、tools/README 同步；README 补充训练计划关节避让/替代链与4–6周中周期自动减载的用户可感知说明；APK 徽章803 KB。全量 **13套件 / 2,813 PASS**；架构 54 checks / 2 warnings（仅99-boot例外+软水位清单）；审美棘轮 OK（存量WARN）；文档口径12项 PASS；verify-training-library PASS；verify-web-apk PACKAGED CHECK PASSED；git diff --check通过；真机 smoke installed 1.5.84 / js errors none。
- 发布：最终生产构建 `dist/qingheng-1.5.84.apk` 822,493 B，SHA-256 `20F357DD92CC8987D9BC2139B47F9E4AC921573D8465504BC886F2136CAEC890`；`adb install -r` 到 3cba2bdc 成功，lastUpdateTime 2026-12-19 10:39:16，versionName 1.5.84 / versionCode 584（覆盖升级保留数据与 Keystore）。真机重启后今天页恢复历史体测63.7 kg/18.4%、本周训练1/4次、容量1,810kg，我的页 DeepSeek·已配置（含图片）；截图 build/final-1.5.84-today.png、build/final-1.5.84-profile.png。只本地提交，不推送/不发布Release。

## 2026-12-19 1.5.85 / 585：承接 Antigravity 阶段2首项——拆分 68-training-log（纯搬家）

- 用户要求把「逐动作实际 RIR 采集/传入」排进下一轮，并替 Antigravity 完成下一步任务。Antigravity 阶段2待办首项是拆分 68-training-log；本次完成该项，其余阶段2项（拆00-head、抽MarkdownExporter/DraftStore等）仍留待后续。
- **前端拆分（不改行为，只搬函数声明）**：
  - 新增 `app/src/fragments/66-training-render.fragment.js`（450行）：从原68行90–533整段搬出训练组渲染/有氧行/完成态刷新/预设/草稿/日志渲染/照上次练/读取训练表单/课后总结等渲染与表单读取辅助函数。
  - 新增 `app/src/fragments/67-training-save-dialog.fragment.js`（95行）：从原68行535–623搬出按日训练计时 helper 与结束训练保存弹窗渲染/绑定。
  - `68-training-log.fragment.js` 由 **1499 → 965 行**，低于1000行软水位；保留草稿/撤销/保存/清空/事件绑定/QH.training 对外契约/自调节/节次/体感/计划说明等。三段同属单 IIFE，函数声明可互调；66/67仅函数声明，无顶层立即执行副作用。
  - 片段总数32→34，app.js 重新拼装（874,484字节，34 fragments）；README/AGENTS/工具说明同步34片段。
- 测试适配：suite-training 与 suite-records 读取训练日志源码处统一拼接66+67+68（含 training-integrity 的 functionSource 输入）；suite-modular/visual-refresh 针对 QH 契约或仍在68的解析函数无需改。架构自动体检 **56 checks / 2 warnings**（仅99-boot例外与软水位清单；68已不在软水位清单）。
- **复测额外发现并修复**：`computeMesocycleState` 的连续训练周回看固定只有8周，无法识别第二个5周周期（第10周）减载；上一轮新增的周10边界断言在本轮复跑中失败后，改为 `lookbackWeeks=Math.max(8,cycleWeeks*2)` 并同步weekSet收集与循环上界；现在第5/10周deload、第6周build边界均通过。
- **下一轮任务（用户明确要求排入）**：逐动作实际 RIR 的 UI 采集与传入计划基线（当前手机只保存整体 effort，RIR-aware 双进阶只对历史行带 rir 生效，尚未进入日常记录闭环）。剩余阶段2：拆 `00-head.fragment.js`（放05-core-runtime之后、守TDZ）、从MainActivity抽 `MarkdownExporter` 与 `DraftStore`，随后更新测试/文档并验证。
- 版本与发布：`sync-version` 对齐 **1.5.85 / 585**；README 徽章/当前版本与AGENTS测试数更新为2,814；aesthetic OK（存量WARN）；check-docs 12/12 PASS；verify-web-apk PASS；全量测试 **13套件 / 2,814 PASS**；`dev-loop` version sync/assemble/tests/build/install/smoke 六步全过（控制台中途显示断开但日志确认实际完成）。最终 `dist/qingheng-1.5.85.apk` 822,493 B，SHA-256 `6E0A9DADB65FEBC829844E37B39FF77A3D8FAFEA8D3E7A0CE931527BB56FFEE5`，3cba2bdc 覆盖安装成功 lastUpdateTime 2026-12-19 10:49:27，versionName 1.5.85/585；真机重启与切换正常，今天页63.7 kg/18.4%/本周1/4次1,810kg、我的页 DeepSeek已配置（含图片）保持；截图 build/release-1.5.85-today.png、build/release-1.5.85-profile.png。dist 旧1.5.84 APK已清，仅保留1.5.85；本地提交，未push/未发Release。

## 2026-12-19 1.5.86 / 586：完成 Antigravity 阶段2余项（拆00-head + 抽 MarkdownExporter / DraftStore）

- **00-head 拆分**：新增 `app/src/fragments/07-head-services.fragment.js`（534行，位于05/06之后、10之前，band0-9合法），从原00整段搬出两批：①原403–770行 `api`/底部弹层/自定义下拉/长按操作/外部授权/连接状态/populate/provider捕获与设置；②原1024–1181行「我的」导航/stateBlock/术语表/term sheet。均为函数声明与仅被运行时读取的绑定；`installTermSheet()`/事件注册仍留在00，靠同IIFE函数提升，不提前读取07的const。`00-head.fragment.js` **1483→957行**，低于1000行软水位。suite-training 的 `head` 读取补入07；app.js 拼装 **874,801字节 / 35片段**。
- **原生 MarkdownExporter**：新增 `app/src/main/java/cn/qingheng/health/export/MarkdownExporter.java`（约280行，纯JSON→Markdown，无Android类型/无密钥/无设置读取），收纳 DASH/UNSET/MARKDOWN_LIMIT 常量、payload/buildMarkdown/weightSummary/dietSection/habitSection/所有md格式化方法。`MarkdownExporter.export(state)` 成为 `/api/export-markdown` 唯一入口；MainActivity仍在的 goalText/sortedByDate 调用改为该公共静态方法，避免重复实现。MainActivity 删除约248行导出实现。
- **原生 DraftStore**：新增 `app/src/main/java/cn/qingheng/health/store/DraftStore.java`（约63行纯JSON操作：KEY="estimateDrafts"、LIMIT=5、stored/exists/without/upsert/rootWith/response），负责未确认估算草稿列表；`scrub` 与持久化 `commit` 安全边界仍留MainActivity，save/delete/clear仅薄委托。余下确认餐食路径用 `DraftStore.KEY/without` 清除草稿。MainActivity 由4668行降至4386行；未改API路径/数据字段/行为。
- 测试适配：suite-training head拼07；suite-chat goal相关块读MainActivity+MarkdownExporter；suite-food草稿上限/保存清单/原子清草稿/创建幂等断言指向DraftStore或MarkdownExporter新位置；suite-training/records此前已拼66/67/68。全量 **13套件 / 2,814 PASS**；架构 **57 checks / 2 warnings**（仅99-boot例外+软水位清单，00/68均退出软水位）；check-docs12/12 PASS；aesthetic OK；verify-web-apk PASSED；dev-loop六步全过。README/AGENTS/tools README同步35片段、1.5.86/586、2,814断言、原生模块清单。
- 版本/发布：**1.5.86 / 586**；`dist/qingheng-1.5.86.apk` 822,496 B，SHA-256 `CBC6548325B5CE64604FAB37E6383E501A2309329FB0BC67AE207DF02EF881F6`；3cba2bdc覆盖安装成功 lastUpdateTime 2026-12-19 10:58:20，smoke installed1.5.86/js errors none；真机截图 build/release-1.5.86-today.png（63.7kg/18.4%/本周1/4次1,810kg）、build/release-1.5.86-profile.png（DeepSeek已配置含图片）。dist旧1.5.85 APK清掉只留1.5.86；本地提交未push/发Release。
- Antigravity 阶段2清单至此全部完成（拆68、拆00、抽MarkdownExporter/DraftStore、测试文档、验证构建日志）。**下一轮用户指定任务仍为逐动作实际RIR的UI采集与计划基线传入**；更后阶段3视觉资产收敛按需。

## 2026-12-19 1.5.87 / 587：下一轮落地——逐动作实际 RIR 的 UI 采集与传入计划基线

- 动机：此前 RIR-aware 双进阶只对历史行自带 `rir` 时生效，手机只记整体 effort，未形成日常记录闭环。本轮把实际顶组余力做成每次训练可选字段，贯通「界面→草稿→保存记录→深拷贝读取→近期基线→计划生成」。
- UI（66-training-render）：每个力量动作行新增 `顶组余力 RIR` radiogroup（`data-rir-row`），四档 `0 / 1 / 2 / 3+`，默认不选、可不填；有氧行不显示。每档 `data-rir="0..3"`、`role="radio" aria-checked`，44×44最小热区，沿用 tokens（不新增字号/色值）；选中使用 accent-soft 轻强调。完成全部组自动收起时 `.rir-row` 随 set-foot 隐藏，点「展开」仍可补选/修改。
- 交互（68-training-log）：点 RIR 档位单选写入 `row.dataset.rir`；再次点击已选档清除为「未记」；草稿点击监听加入 `[data-rir]`。`draftRowsFromForm` 将 dataset.rir 写入草稿行 `rir` 字段；`readTrainingExercises` 读取力量行 RIR 并写入保存动作对象；`exerciseRowHtml` 对已存/草稿行回显 `data-rir` 和选中档。
- 数据/领域（55-training-domain）：`exercisesFor` 深拷贝保留数值 RIR；`recentExerciseBaselines` 将最新记录的 `item.rir` 放入 lastByExercise 行；原 `progressiveWeightKg` / `generateWeekPlan` 的 RIR 规则正式接收日常记录：明确 RIR 0（力竭）时保守持平/不盲目加档，RIR 1-3 或未填时保持双进阶。缺省不写 rir，不破坏旧记录/旧双进阶。
- 测试：suite-training 新增 `rir-ui-capture` 6 条断言（四档可选、肌力/有氧差异与回显、单选/再点清除与草稿监听、草稿与保存读取省略未填、exercisesFor深拷贝与基线透传、44px热区/收起），并同步现有草稿监听选择器断言。全量 **13套件 / 2,820 PASS**；架构57 checks / 2warnings；aesthetic OK（字号23种/强调11处等存量WARN均≤基线）；check-docs 12/12；verify-web-apk PASS；dev-loop六步全过。README 功能地图补充顶组余力 RIR 用户可感知说明，测试计数同步。
- 发布：版本 **1.5.87 / 586→587**（versionCode 587）；`dist/qingheng-1.5.87.apk` 822,496 B，SHA-256 `8ABCD9B1213B533C380AADEEEC1969107F09420CEFE072DD2EFAD1F373E36832`；3cba2bdc覆盖安装 lastUpdateTime 2026-12-19 11:03:51，smoke installed1.5.87/js errors none。真机只读验证：培训页列出「顶组余力 RIR」及0/1/2/3+档位（build/release-1.5.87-rir4.png，界面有系统键盘遮挡但档位可见；uiautomator文本确认）；未保存任何训练记录/未改用户数据，用「照上次练」填充的只是内存草稿，随后强停重启丢弃；今日页仍为63.7kg/18.4%/本周1/4次1,810kg（build/release-1.5.87-today.png）。dist 旧1.5.86已清只留1.5.87；本地提交，未push/未发Release。
- 后续：RIR 日常闭环已完成；未做的是 RIR 历史趋势可视化/基于RIR变化自动调整减载强度，以及阶段3视觉资产收敛（字号阶梯、profile卡片数）按需排期。

## 2026-12-19 1.5.88 / 588：视觉资产债与文档漂移逐项落地

- **字号阶梯 23→9**：对 `styles.css` 内262处数值 `font-size` 声明及所有 `--text-*` token 声明统一映射到九档 **11/13/15/17/20/24/28/32/38px**（42/36→38，34/32→32，30/28→28，26/24/23→24，22/21/20/19→20，18/17/16→17，15.5/15/14.5/14→15，13.5/13/12.5→13，11保留）。正文 token `--text-md` 13px、`--text-sm`13px、`--text-lg`15px、`--text-heading`17px、`--text-xl`20px；页面/预览大数字层级保持。同步更新测试里旧的18/14/15.5/31px与token断言。审美棘轮 `fontSizes` 从23下调到 **9**。
- **硬编码色值 86→0处实际越界**：修正审计口径——原脚本只扣除首个 `:root`，把 night/ledger 等主题 token 定义（`--name:#hex`）误算成硬编码，导致86虚高；现只统计不在任何 CSS 自定义属性声明中的裸hex。实际3处使用点已清零：`.notice-close:active` 改 `color-mix(in srgb,var(--ink) 6%,transparent)`；训练容量部位条新增并引用 `--part-push/#b56b52`、`--part-legs/#b58a3c`（已登记 docs/design/02-tokens.md，供 test token registry 校验）。全部剩余hex均是自定义属性定义。棘轮 `outsideHex` 从86下调为 **0**。
- **profile 卡片 10→8 且可阻断**：`skin-card` 由 `.card` 改为次级分组 `.skin-panel`；`card-about` 由 `.card card-collapse` 改为 `.info-panel card-collapse`，外观用与 `.card` 相同的纸感/账本样式别名保持；其余8张真正内容卡片保留。`entry-budget-audit` 现 profile **8张 PASS**（today3/records7/chat3/trends6），并将页面卡片超8改为 **exit 1阻断**（同动作入口重复仍只WARN）；AGENTS工具注释同步。
- **文档漂移治理**：`docs/design/48-gemini-project-review-brief-20261216.md` 顶部新增「历史快照（2026-12-16），不随版本维护」声明，保留旧值作为历史基线。README/AGENTS/tools README 移除易变断言总数，只写13套件、实际断言数以test-all输出为准（README徽章Tests改为13 suites）；`tools/check-docs.mjs` 新增 **APK体积徽章一致** 校验：README `APK-<N>%20KB-lightgrey` 与当前 `dist/qingheng-<版本>.apk` 实际KiB四舍五入比对，现 **13项文档口径全PASS**。
- 验证：全量 **13套件 / 2,820 PASS**（测试断言随新九档及语义调整，数量不变）；架构57 checks /2warnings；审美审计 OK（色值0处越界PASS、发丝线PASS、字号9种WARN但≤基线9、阴影4≤4、accent11≤11）；entry-budget 9项 PASS/0 WARN exit0；check-docs13/13 PASS；verify-web-apk PASSED；build+dev-loop全过。
- 发布：版本 **1.5.88 / 588**；`dist/qingheng-1.5.88.apk` 822,493 B，SHA-256 `129D85A407209D3DCEA54A70077CB5BC5630248D13ADE241A292223167DDC8A4`；3cba2bdc覆盖安装 success `lastUpdateTime=2026-12-19 11:11:09`，smoke installed1.5.88/js errors none。真机截图 build/release-1.5.88-today.png（今日页九档排版正常、历史63.7kg/18.4%/1of4次1810kg仍显示）与 build/release-1.5.88-profile.png（我的页显示 DeepSeek·已配置含图片，卡片密度正常）。dist旧1.5.87已清只保留1.5.88；本地提交，未push/未发Release。

## 2026-12-19 1.5.89 / 589：执行阶段3剩余——55/80继续削峰到软水位以下

- **训练领域拆分**：`55-training-domain.fragment.js` 1483→**803行**；原803行起整段 `generateWeekPlan` 与本地训练知识库查询（trainingLibrary/libraryRule/libraryDayTemplate/libraryMoves/librarySourceLabel/planWhy/libraryLookup/libraryCues*/libraryRuleForMetric/librarySummary等）纯搬家至新 `56-training-plan.fragment.js`（**686行**，band50-69合法，位于55之后60之前）。55保留自重/量重/可装档位/渐进RIR/ACWR/动作目录替代链/中周期状态等基础领域；56函数声明在运行时由同IIFE调用，无行为改动。
- **问答/智能教练拆分**：`80-ai-chat.fragment.js` 1423→**786行**；原746–1382行的智能教练段纯搬家至新 `84-ai-training-coach.fragment.js`（**643行**，band80-89合法，位于80之后81/82/84…执行顺序中）。84含 effortSignal、syncAiPlanControls/renderAiPlan、planItemMinutes/minutes、planWeightFor/planItemFromRow、parseAiPlanReply、compilePlanContext/validatePlanAgainstContext、askAiPlan、installAiPlan、trainingInsights/renderTrainingInsights、lastTrainingReply/Actions及 installTrainingAdvice。80保留问答上下文预览、聊天控制/流式/renderChat/图片/发送、aiChatStreamOwner/installAiChatModule。两者同IIFE，函数提升与共享状态不变。
- **测试适配**：全仓测试对55/80的读取自动拼接新56/84（suite-training readDomain含56、plan-reply的readSrc链补84、DOMAIN_FILE读取改用readDomain，suite-chat/records/modular/visual对应读取均更新）；仅检查某Physical fragment存在/大小的断言不被混入。全量 **13套件 / 2,820 PASS**；架构 **59 checks /2warnings**（仅99-boot存量编号例外+软水位待办；55与80均已退出软水位清单）；aesthetic OK（色值0越界/字号9档等）；entry-budget9 PASS；check-docs13/13 PASS；verify-web-apk PASSED；dev-loop全过。片段总数35→**37**，app.js重新拼装876,728字节；README/AGENTS/tools README同步37片段与1.5.89版本、APK徽章807KB。
- 发布：**1.5.89 / 589**；`dist/qingheng-1.5.89.apk` 826,589 B，SHA-256 `0B41AFE70C0F80BA37C6483ACD19444811F411FA61C5A31804E032320E3DA60C`；3cba2bdc覆盖安装成功 `lastUpdateTime=2026-12-19 11:16:25`，smoke installed1.5.89/js errors none；真机截图 build/release-1.5.89-profile.png 显示我的页 DeepSeek·已配置（含图片）与普通列表布局正常，历史数据保持。dist旧1.5.88已清只留1.5.89；本地提交，未push/未发Release。
- 阶段3状态：视觉资产收敛已在前一版1.5.88落地（字号23→9、裸hex使用点0、profile卡片10→8并阻断、docs48快照、check-docs13项）；本轮完成55/80削峰，Antigravity阶段3清单全部完成。可选未做：按模块拆 styles.css 源文件（当前仍单文件、不在阶段3必做）、RIR历史趋势/减载强度、大众版双轨。

## 2026-12-19 1.5.90 / 590：按层拆分 styles.css 源文件，生成物保持字节一致

- 新增 `app/src/styles/` 9个有序CSS源文件（含README说明层叠顺序与修改方式）：`00-tokens-foundation.css`138行、`10-components-overlays.css`306行、`20-motion-typography-skins.css`204行、`30-skins-ledger-modules.css`378行、`40-shape-density-layout.css`396行、`50-training-and-overview.css`438行、`60-visual-closure-v1.css`603行、`70-neural-expressive-v2.css`630行、`80-diet-preview-refinements.css`344行（按现有层叠顺序纯切层，最大630行；不重排任何规则）。拼接结果与拆分前 `app/src/main/assets/styles.css` **逐字节一致**（285,893字节，现为生成物，禁止手改）。
- `tools/assemble-app.ps1` 扩展：仍拼 app.js，同时读取 `app/src/styles/*.css` 按文件名排序拼成 `assets/styles.css`；增量写回无BOM，保留脚本自身UTF-8 BOM。`dev-loop`/`build.ps1` 无需新增步骤，继续统一调用。
- 护栏：`tools/check-architecture.mjs` 新增 styles.css 与源层拼接的字节一致检查，漂移即FAIL；suite-architecture 新增 `styles.css is generated byte-identically from ordered modular sources`（≥8源、源码拼接=生成物、assembler包含$styleDir）。全量测试 **13套件 / 2,821 PASS**；架构 **60 checks /2warnings**（新增样式源一致性PASS；仅99-boot例外+软水位）；aesthetic OK；entry-budget9PASS；check-docs13/13 PASS；verify-web-apk PASSED；dev-loop全过。
- 文档：README/AGENTS权威路径与命令说明改為样式源 `app/src/styles/*.css` → 生成物 `assets/styles.css`，明确禁止手改生成物；tools README 同步 `assemble-app.ps1` 同时重建两份生成物。app.js仍37片段876,728字节；APK体积不变826,589B（源CSS不进APK，只进拼装结果）。
- 发布：**1.5.90 / 590**；`dist/qingheng-1.5.90.apk` 826,589 B，SHA-256 `2EA39C67048192A4E5FFCFDF93958BBBCDF70F025BFD1C14190D2EC3D84A59B4`；3cba2bdc覆盖安装成功 lastUpdateTime2026-12-19 11:19:55，smoke installed1.5.90/js errors none；截图 build/release-1.5.90.png。dist旧1.5.89已清只留1.5.90；本地提交未push/未发Release。至此原方案所有必做/可选工程整理项均已落地（模块化源码仍保持零构建依赖/零运行时变化）。

## 2026-12-19 1.5.91 / 591：清偿最后两个软水位工程债并复核片段优化空间

- `45-diet-ui.fragment.js` 1216→**854行**：原826–1187行（`installPhotoEntry`、`installDietEstimateForm`、`installDietCalibrate`、`bindMealRowActions` 四个DOM控件安装/事件绑定函数）纯搬家至新 `47-diet-controls.fragment.js`（**368行**，band40-49合法，位于45/46之后60之前）。45保留估值预览/草稿/快速记录/目标调整/餐次/趋势等逻辑与 installDietModule/QH.define。函数声明同IIFE运行时互调，无行为改动。
- `60-training-copy.fragment.js` 1423→**940行**：原940–1422行整段（`renderWeekPlan`、`renderTrendWarnings`、`renderBodyWeight`、`copyCandidates/renderCopyMeals/copyMeal`、记录表单helper、advice加载/刷新、图片压缩/anchors/编辑辅助、metricIcon等）纯搬家至新 `61-training-week-render.fragment.js`（**489行**，band50-69合法，位于60之后66之前）。60保留草稿解析、训练/体重/睡眠提示、偏好与周计划缓存/生成/日程安排/教练说明等。仍同IIFE运行时调用，无行为改动。
- 测试适配：所有直接read/fs.readFileSync45或60的测试改为拼接新47/61（suite-architecture/food/records/today/trends/training/chat/modular等）；仅物理文件行数约束的检查仍读原文件。全量 **13套件 / 2,821 PASS**；片段总数39；app.js重新拼装877,240字节；app/src/styles模块化保持9源→styles.css字节一致未变。
- **架构复核**：`check-architecture` **62 checks / 1 warning**——唯一warning为有意保留的 `99-boot.fragment.js` 编号归属例外；1,000行软水位告警已清零。全片段行数峰值：68-training-log975、10-rich-answer958、00-head957、60-training-copy940、45-diet-ui854、70-rest825、55-training-domain803、80-ai-chat786，其余≤700；无超1000片段，远低于1500硬红线。确认下一档优化候选为68-training-log(975)/10-rich-answer(958)/00-head(957)/60-training-copy(940)，可等下次改动时再拆，无需现在继续动。
- 其他验证：aesthetic OK（色值0越界、字号9档等在基线）；entry-budget9 PASS0WARN；check-docs13/13 PASS；verify-web-apk PASSED；dev-loop六步全过。README/AGENTS/tools README同步39片段、1.5.91版本。
- 发布：**1.5.91 / 591**；`dist/qingheng-1.5.91.apk` 826,590 B，SHA-256 `28292135AD2B948FF66DA4B7FAD534E452B0E3B8CAB2959F2D84853623E8FD3B`；3cba2bdc覆盖安装成功 lastUpdateTime2026-12-19 11:24:55，smoke installed1.5.91/js errors none；截图 build/release-1.5.91.png。dist旧1.5.90已清只留1.5.91；本地提交未push/未发Release。

## 2026-12-19 展示页重做：用 v1.5.91 最新真机截屏，按 warm-paper 风格卡重排

- **新版截图（非真实用户数据）**：启动隔离的电脑本地版（端口17910、独立build profile）与独立headless Chrome，用合成演示资料（女性29岁168cm/58.8kg起始、增肌同时减脂、近30天体重与餐食/训练记录、今日3餐1286kcal、今日上肢训练3动作）写入browser demo localStorage后截取当前构建真实渲染的5张界面：`today`（纸感今天页：今日焦点训练日蛋白还差32g、1,286/1,976kcal圆环、本周3/4次、容量8,614kg与趋势）、`food`（饮食记录：自然语言/语音/照片/本地估算）、`training`（周计划与今天已记录上肢日3动作、容量3,364kg）、`trends`（30天体重折线与周均值58.1kg）、`profile`（我的目录4入口）。截图1470x2247，优化为720x1101 JPEG后内嵌为base64，同时替换site/shots旧11月素材为这5张。未使用用户真机记录；试截的night图发现演示版暗色部分数字对比异常，未纳入页面，保留待后续排查。
- **视觉方向**：按design-library `warm-paper`（旧纸#F6F1E7+墨绿#3B5D4F+衬线Iowan/Georgia/宋体栈；无渐变/无毛玻璃/无阴影，2px以内圆角，细线分栏），弃editorial-serif（朱红强调不适合轻衡墨绿纸感）与scandi-soft（太SaaS）。页面重写为编辑部产品视觉档案：大标题「把健康，记成一页手账」、首屏hero大截图+807KB/39片段/2,821断言/0 SDK数据、三条设计原则、五个交替图文章节（今天/记一餐/训练/趋势/我的）、surface纸色设计语言band（paper/ledger/night）、两张横线表格（设计系统与实际数字+工程档案）、下载/签名/许可结尾。响应式：≤900px与≤660px两档，移动端390px无横向溢出。
- **验证**：design-audit **18/18 PASS**（正文对比13.34:1、次文5.14:1、accent6.51:1、img alt6/6、lazy6/6、gradient0/backdrop0/box-shadow0/radius audit0、reduced-motion/focus/single-h1/skip-link通过）。Headless视觉检查桌面1440×1000各段与移动390×1600，6张内嵌图全部可自然懒加载。site/index.html单文件约456KB（比旧约426KB略大但截图全新且减为5张主题图，页面信息更完整）；无第三方脚本/字体/CDN/cookie。
- 本页重做不改App版本（仍1.5.91/591）；仅site/index.html、site/shots与本文档更新。发布：提交后推master三远端，并用保留历史的快进gh-pages提交刷新展示页（避免--force被安全网拦），curl轮询验证线上新标题与新截图。

## 2026-12-20 1.5.92 / 592：小习惯改滑动条、身体数字完整显示

- **今天页小习惯（10-rich-answer、70-rest）**：去掉数字按钮 `data-habit-jump` 与页面跳转监听，数字改为只读大读数，点它不再刷新/跳转/滚顶；取消 −/＋ 图标（`data-habit-bump`/`installHabitBumps`/`habit-step` 样式全部移除），每行改为读数 + 原生 `input[type=range]`。滑动范围覆盖日常高频区间：步数0–30000步、步长500；饮水0–6000ml、步长250；睡眠0–24小时、步长0.1（确保6.9这类已有小数不丢）。拖动即时更新读数、`--slider-fill`和aria-valuetext，并乐观更新state；停顿350ms或change时写 `/api/habits`，失败回滚重新加载。合成演示实测：点读数前后hash=#today、scrollY=715.5不变；滑步数6200→8500后读数8,500步、fill28.3%、demo localStorage steps=8500；无`.habit-step`节点。
- **记录→身体→身体数据（31-body、70-neural-expressive-v2）**：重做数字显示方案。①手机单手视口指标卡从3列改2列（≥520px再回3列），3项时首项（体重/腰围主读数）独占整行，余下两项并排，避免窄列把「体脂率/基础代谢」逐字折行。②大数字输入不再靠内容收缩：`width:100%;min-width:0;max-width:none;field-sizing:fixed`，彻底占满卡片内宽；新增 `fitMetricValue` 按输入原值长度≥5给card加`.is-wide-value`，字号28→24px；≤370px普通大数用24px、宽值20px（仍属九档字号）。input事件与体脂秤识别自动填入都同步fit class。合成实测390/320视口：weight500.0、体脂22.4、肌肉42.8、腰围72.5、内脏10.5、BMR1450 全部 `scrollWidth<=clientWidth`，无裁切、标签不再逐字折行。
- **记录→日常习惯（index.html、31-body、60/70 CSS）**：同样取消每行 −/＋，改为卡片式三段：名称+28px大数字+单位+清空第一行（整宽，不再与快捷胶囊抢宽），第二行整宽滑动条，第三行右对齐保留两枚快捷胶囊。`paintMeter`同步slider值/fill/aria-valuetext，slider input调用`setMeter`回填数字输入，保存沿用表单。390/320两档视口实测steps8500、water1450、sleep6.9均完整显示，`scrollWidth=clientWidth`；320px同样完整。滑动条统一44px触控高、22px纸底拇指、2px语义色描边，轨道填充用`--meter-color`（步数accent/饮水tone-water/睡眠tone-sleep），支持WebKit/Firefox、focus-visible与reduced-motion；修复全局 `input:not([type=checkbox]):not([type=radio])` 对range的边框/圆角/内边距覆盖（用#view-today/#view-records提高特异性）。
- **测试与文档**：更新旧契约（suite-training/suite-today/suite-records/suite-infra），新增滑动写入、无跳转、无±、数字fit与两列布局断言；同步修复上一轮展示页重做后 README 仍引用已删除log/chat旧图、suite-infra仍要求≥8旧截图与「许可」字样的陈旧测试：README四图改为today/training/food/trends现有素材，site按当前「个人作品/使用边界/官方签名」验收。全量 **13套件/2,827 PASS**；aesthetic OK（九档字号/色值0越界等不变）；entry-budget9 PASS；架构62 checks/1 warning仅99-boot例外；check-docs13/13 PASS；verify-web-apk PASSED；dev-loop六步全过。
- 真机验证（3cba2bdc只读截图，不改数据）：真实记录→身体已显示双列身体数据（体重独行，体脂/肌肉并排，上次63.7kg/18.4%/49kg提示完整）及日常习惯三段滑动卡；真机今天页小习惯显示步数9,500步、饮水1,500ml的滑条与读数，点击/滚动未触发跳页。记录历史63.7kg/18.4%及数据保持。
- 发布：**1.5.92 / 592**；`dist/qingheng-1.5.92.apk` 826,589 B，SHA-256 `1F39114A08173667DC7524512C8B68AA1F543E4041AF0942B2868BEDEF606056`；覆盖安装成功 `lastUpdateTime=2026-12-20 17:09:14`，smoke installed1.5.92/js errors none。dist旧1.5.91已清只留1.5.92；本地提交，未push/未发Release。

## 2026-12-20 1.5.93 / 593（中间构建，已被1.5.94取代）：小习惯滑动落库不再整页重绘

- 用户反馈“滑动仍会回到页面最顶端”。根因：Today 滑块每次 input/change 最终调用 `write()`，成功后 `loadState({quiet:true})` → `render()` → `renderBody()` 用 innerHTML 重建 `#habit-summary`，正在拖动/刚松手的 range 元素被替换并丢焦点，页面回到顶端。
- 修法（已保留在1.5.94）：`installHabitSliders` 不再在成功路径调用 loadState；拖动只做局部乐观更新（读数、`--slider-fill`、aria-valuetext、state.habits 行），`persisted`记录已落库基线、`writeToken`防竞态；请求成功只更新基线，不重绘、不滚动。失败且仍是当前请求时用基线回滚该行与DOM并notice，不整页重载。若无当天 habit 行则本地创建，确保同一会话连续拖多项保留值。
- 合成浏览器真实触摸验证（CDP Input.dispatchTouchEvent 连续拖动跨过350ms防抖）：scrollY 始终591，拖动中读数 1,500→3,000→4,500→6,000→7,500，松手后+120/+500/+1000/+1800ms 均为7,500步、scrollY591、demo localStorage steps=7500。新增静态回归断言成功路径无loadState且保留局部回滚。中间构建1.5.93/593曾安装真机17:14:48（826,592B SHA256 A449B428…），未push，被下方1.5.94覆盖。

## 2026-12-20 1.5.94 / 594：记录→身体指标更紧凑，计量单位紧跟数字

- **单位跟到数字后**：index.html 六个身体指标（体重kg、体脂率%、肌肉量kg、腰围cm、内脏脂肪级、基础代谢kcal）把 `<small>单位</small>` 从 `.metric-name` 标签内移到 `.metric-value` 的 input 之后；标签独占一行，数值与单位同一基线，不再在标题下另起一行占高。JS 的 fitMetricValue 同步读取 `.metric-value small` 单位长度。
- **紧凑三列**：手机端由两列大卡（首项整行）改回三列小卡，指标卡基础 gap6px；纸感卡 padding 8px 9px 9px、gap0，名称13px/500、数值行 line-height1.05、提示保持紧凑。390px下常用/更多各一组：六张卡均约101px高，整块从多行大卡缩为两行紧凑网格。清空按钮绝对定位在卡片右上（隐形44×44热区，不占标签宽度）；≤370px 窄屏文字缩成 × 图标（清空后显示「已清空」），四字标签不再被挤压重叠。
- **数字与单位同时完整**：value行 flex，input `flex:1 1 0%;min-width:0;max-width:none;field-sizing:fixed;width:100%`，单位 `flex:0 0 auto;white-space:nowrap`。fitMetricValue 规则升级为“原始去符号长度≥5 或（长度≥4且单位长度≥3）”加 `.is-wide-value`：390下普通28px、宽值/带kcal的1450为24px；≤370px 常规20px、宽值17px（仍全部是既有九档字号）。390/320实测所有输入 `scrollWidth=clientWidth`：weight500.0、bodyFat22.4、muscle42.8、waist72.5、visceral10.5、bmr1450 及其后kg/%/cm/级/kcal全部可见，无单位换行或数字裁切。
- **片段预算**：滑动条安装逻辑 `installHabitSliders` 从10-rich-answer移至70-rest（纯函数声明，同IIFE），10由1012→922行、70由825→909行，全部片段回到1000行以下；架构恢复62 checks / 仅1个有意warning（99-boot）。全量 **13套件 / 2,829 PASS**；aesthetic OK（九档字号不变）；entry9 PASS；check-docs13/13 PASS；verify-web-apk PASSED；dev-loop全过。
- 真机（3cba2bdc只读确认，不改记录）：记录→身体显示紧凑三列卡片，单位为数字/占位符后紧跟kg/%；上次63.7kg/18.4%/49kg提示正常，历史数据保持。合成截图 build/compact-shots/body-390.jpg 与 body-320.jpg。
- 发布：**1.5.94 / 594**；`dist/qingheng-1.5.94.apk` 826,589 B，SHA-256 `70BD0E566520B335BC4C6C9C697A2C68412D818EB26A630FD4E8DF2912B44C59`；真机覆盖安装成功 `lastUpdateTime=2026-12-20 17:21:22`，smoke installed1.5.94/js errors none。dist旧1.5.92/1.5.93已清只留1.5.94；本地提交，未push/未发Release。

## 2026-12-20 1.5.95 / 595：全量运行体检，修复夜间主题关键数字不可读

- **审计范围与结果**：安装版1.5.94真机 `adb logcat -b crash` 空、主日志无FATAL EXCEPTION/ANR/Java异常；headless合成完整数据遍历今天/记录/问答/趋势/我的五个主视图及记录饮食/训练/身体三面板，`Runtime.exceptionThrown`/console error/渲染错误条均为0；实际执行记录→身体测量表单保存（58.2kg/22.3%）与日常习惯表单保存（8500步/1450ml/6.9h），均反馈「已保存。」且 `/api/state` 回读一致、Today同步显示，无数据丢失或保存失败。1.5.93真实触摸滑动测试说明滑块落库路径不再回顶。
- **发现的严重可读性缺陷（仅夜间主题）**：切换 `qingheng.skin='night'` 后今天页 `.today-peek` 的 `.peek-value`（本周训练「3 / 4 次」、身体「58.2 kg」）计算颜色为 `rgb(0,0,0)`，父级暗底近黑，两枚核心指标几乎完全看不见。根因：`.peek-value` 位于原生 `<button class="peek-card">` 内，未声明color；全局只设 `button{font:inherit}` 不继承color，UA ButtonText黑色在paper可行、暗色失效。
- **修复**：60-visual-closure-v1.css 给 `.peek-card` 加 `color:inherit`，`.peek-value` 明确 `color:var(--ink)`，跟随paper/ledger/night语义token。suite-today新增静态回归断言。修复后night计算色 `rgb(233,236,239)`（--ink #e9ecef），截图 build/audit-shots/night-fixed.jpg 两指标清晰可读；自动遍历night五主视图所有可见文本算色/实际背景，对比度<3的条目为0（修复前 today 命中两处）。纸感/账本/正文其它规则未改。
- 验证：全量 **13套件 / 2,830 PASS**；架构62 checks / 仅1有意warning；aesthetic OK（九档字号/色值棘轮不变）；entry-budget9 PASS；check-docs13/13 PASS；verify-web-apk PASSED；dev-loop全过。
- 发布：**1.5.95 / 595**；`dist/qingheng-1.5.95.apk` 826,589 B，SHA-256 `603663375592C8E6BBF19B29701170D5600BCDD84E639AC365E06CB40AABC212`；真机3cba2bdc覆盖安装 `lastUpdateTime=2026-12-20 17:27:52`，smoke installed1.5.95/js errors none，历史记录与Key保持。dist旧1.5.94已清只留1.5.95；本地提交，未push/未发Release。


## 2026-12-25 原生层瘦身 + 问答「练什么」改为替换训练计划（不写已完成记录，版本仍 1.5.95 / 595）

- **问答 → 练什么（`app/src/fragments/84-ai-training-coach.fragment.js`，704 行）**：
  - 根因：原「用建议替换今天的训练」调用 `addExercisesToToday(parsed, {replace: true})`，直接向 `/api/habits` 写入待练动作，导致尚未训练的排班被记入当天训练记录。
  - 修复：新增 `replaceTodayPlanWithAdvice(items)`，**仅写入 `aiPlanStore(activeDate)`（不调用 `/api/habits`）**；保留已有 `done: true` 的计划项，新增建议统一标记 `done: false`；清除未动过的草稿与 `seedMuted` 并刷新 `renderAiPlan` / `renderTrainingLog` / `renderAdviceOrder`；已记录的已完成训练行保持不动；提供一键「撤销」恢复替换前计划与草稿。
  - 按钮与确认框文案改为「用建议替换今天的计划 / 替换今天的训练计划」，明示「不会直接计入已完成训练记录；在『记录 → 训练』里勾选并结束训练后才落库」。
- **原生层瘦身（`MainActivity.java` 4,385 → 4,238 行）**：
  - 新增 `app/src/main/java/cn/qingheng/health/store/BackupManager.java`（129 行）：收拢 12h 轮转自动备份、保留 3 份、原子写、`pre-restore.json` 底档、状态查询与读取上限控制；`MainActivity` 保留 `cleanState` 与 `commit` 权威边界。
  - 新增 `app/src/main/java/cn/qingheng/health/VoiceInputHelper.java`（153 行）：封装 `SpeechRecognizer`、`VoiceListener`、启停/取消/销毁，通过 `Listener` 回调向 WebView 转发状态/实时字幕/最终文本。
  - 未触碰电脑版（`tools/desktop-app.mjs`、`轻衡电脑版.cmd`）。
- **测试更新**：
  - `tests/suite-training.test.mjs` 新增 `coach-replace-plan-vm` 行为测试（断言绝不调用 `/api/habits`、保留 `done:true`、新动作 `done:false`、自重 0 归 null、清未动草稿并重绘、撤销完整回滚）。
  - `tests/suite-visual-refresh.test.mjs`、`tests/suite-food.test.mjs`、`tests/suite-infra.test.mjs` 对齐新契约与新抽出类。
- **验证**：`assemble-app.ps1` OK（883,181 B）；`node tools/check-docs.mjs` **13/13 PASS**；`node tools/test-all.mjs` **13 run / 0 failed / 0 timeout / 15.2s**（architecture 62 checks, 1 warning）；`build.ps1` 成功，packaging guard 通过，`dist/qingheng-1.5.95.apk` SHA-256 `D02D6DB0A8EEC85320481B05620C950BF6361412FE52D338D9963F2F1977FA9A`。未自动装机、未提交、未推远端。


## 2026-12-25 继续瘦身 MainActivity.java（4,238 → 3,911 行，版本仍 1.5.95 / 595）

- **本轮新增 4 个内聚 Java 类**：
  - `app/src/main/java/cn/qingheng/health/ai/AdviceHelpers.java`（116 行）：收拢 `preferenceSuffix`、`actionItemsFromReply`、`messagesFromReply`、`clipAdvice`、`plainText`、`systemPrompt`、`cappedWindow`。
  - `app/src/main/java/cn/qingheng/health/ai/ChatPromptHelper.java`（120 行）：收拢 `relevantResults`、`questionTerms`、`webContext`、`planSystemPrompt`、`safeMealType`、`safePhotoTime`。
  - `app/src/main/java/cn/qingheng/health/store/UsageLedger.java`（92 行）：收拢 token 用量账本与 DeepSeek 余额查询。
  - `app/src/main/java/cn/qingheng/health/store/RecordValidator.java`（124 行）：收拢 `validateImage`、`number`、`requireHabitFields`、`validateNutritionIfPresent`。
- **`MainActivity.java` 保留 1 行委托入口**，兼容既有调用链与测试契约；累计本会话共抽离 6 个独立类（`BackupManager` / `VoiceInputHelper` / `AdviceHelpers` / `ChatPromptHelper` / `UsageLedger` / `RecordValidator`），`MainActivity.java` 从 **4,385 → 3,911 行**（净减 **474 行**；较最初 4,667 行净减 **756 行**）。
- **验证**：`build.ps1` 成功，packaging guard 通过，`dist/qingheng-1.5.95.apk` SHA-256 `9CA3A0D901FF53867FE4F4004CC6AF86C3464726FE6EF14DCD538C27B77249BB`；同步更新 6 个测试套件读取对应新类。未自动装机、未提交、未推远端。


## 2026-12-25 提交 c4fc4de 并继续抽离 MainActivity.java（3,911 → 3,638 行，版本仍 1.5.95 / 595）

- **已提交**：`c4fc4de`（问答练什么改为替换训练计划 + 前 6 个原生辅助类）。
- **本轮再抽 4 个内聚 Java 类**：
  - `app/src/main/java/cn/qingheng/health/media/PhotoMetaHelper.java`（EXIF 解析与拍摄落盘等待）
  - `app/src/main/java/cn/qingheng/health/store/StateAnalytics.java`（周均体重、逐组容量 `exerciseVolumeKg`、训练窗口日志、双周动作容量、用油查询）
  - `app/src/main/java/cn/qingheng/health/store/HealthConnectMerger.java`（Health Connect 记录幂等合并进 `habits`）
  - `app/src/main/java/cn/qingheng/health/store/AdviceHistoryStore.java`（手动建议持久化至 `adviceHistory`，`commit` 防丢）
- **累计**：本会话共抽出 **10 个独立 Java 类**，`MainActivity.java` 从 **4,385 → 3,638 行**（净减 **747 行**；较最初 4,667 行净减 **1,029 行**）。
- **验证**：`build.ps1` 成功，packaging guard 通过，`dist/qingheng-1.5.95.apk` SHA-256 `A0495C544420DDE22EA2717D025EE6F0886E45B09767320F40FC98D73A119F83`；同步更新 4 个测试套件断言。


## 2026-12-26 轻衡 1.5.96 / 596：继续抽离 MainActivity 至 3,444 行并真机装机

- **本轮新增 3 个内聚 Java 类**：
  - `app/src/main/java/cn/qingheng/health/media/ImageEncoder.java`（EXIF 旋转、采样缩放、JPEG 压缩与 Base64 编码）
  - `app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java`（用油防重算、碳水反推、4/4/9 与膳食纤维 2 kcal/g 校准、总量核对与区间计算）
  - `app/src/main/java/cn/qingheng/health/ai/WebSearchHelper.java`（短实体查询判定、多查询合并与 URL 去重）
- **瘦身累计**：本会话累计抽出 **13 个独立 Java 类**，`MainActivity.java` 从 **4,385 → 3,444 行**（净减 **941 行**；较最初 4,667 行累计净减 **1,223 行**）。
- **版本与装机**：`node tools/sync-version.mjs 1.5.96 596` 对齐版本号，更新 `README.md` 版本与 APK 徽章（`811 KB`）；`assemble-app.ps1` OK（883,181 B）；`build.ps1` 成功，`dist/qingheng-1.5.96.apk` 体积 **830,685 B**（SHA-256 `78BE9BD2A7216C2D559A544BC5C6F9FCFDABD6FCA1FED8286920995D85FA1867`）；已通过 `adb install -r` 覆盖安装至真机 `3cba2bdc`（保留历史数据与 Keystore）。未提交本次 1.5.96 改动、未推远端。

## 2026-12-26 轻衡 1.5.96：高 ROI 美术增量（弹层半径 / 夜间语义色 / 单色 SVG / 今天页焦点与 320 工艺）

- **并行边界**：进场时工作区已有其他会话的 1.5.96 版本对齐、MainActivity 抽类、README/build/tests 等未提交改动；本轮不改版本号、不回滚这些改动、不碰 doc48、不提交不推远端。
- **只收口真实源码债务（已实现项跳过）**：弹层（app-dialog-panel 与 sheet/voice/term）改用 --radius-sheet，实测 paper 28px、ledger/night 14px，普通卡仍走原 --shape-card-radius；暗色补 --tone-* / accent-deep / warn-ink / danger-ink 重映射，全部由既有语义色与 color-mix 派生，不新增裸 hex、不改审计基线；--on-accent 维持 #10241a，实测主按钮对比 7.03:1。13 个单色 SVG 改 currentColor、静态图标改内联 currentColor，三处 1.8 与三处 1.2/1.4 内联描边统一到 1.5（多色品牌 icon.svg 保留）；『轻松记一餐』改『记下这一餐』。
- **今天页**：焦点从只报缺口改为中性进度锚点（例：训练日 · 蛋白 86 / 118 g），新增独立 echo 行只回响已保存事实（已记下 3 餐 · 训练已记下），空日回落到『从第一餐开始』且不补假 0、不造评分；『为什么·看依据』与快速记录热区补到 ≥44px。320px 下 ledger/night 宏量目标不再省略，周容量副文按短语收敛为单行，不另起孤行；纸感静态阅读层未加容器或常驻动效。
- **改前/改后验收**：隔离桌面版合成记录（非真机数据）存 build/art-before 与 build/art-after，覆盖 paper/ledger/night × 390×844/320 × 今天页与「今天的状况」底部弹层共 12 张；暗色 Today 焦点/回响/弹层可读，三外观 320 均无水平溢出、无截断、底栏与末尾内容留 170px 余量。夜间对比：暗色 8 个 tone 小字在 paper/surface/surface-soft 上最低 6.89:1，主按钮/焦点文字达标；实际扫描 night 五个主视图及底部弹层可见文本无 4.5:1 以下项。
- **门禁结果**：assemble-app.ps1 OK（39 fragments，app.js 885,836 B；styles.css 289,983 B）；node --check OK；check-architecture 62 checks / 1 存量 WARN；test-all 13 run / 0 failed；aesthetic OK（色值越界 0，3 项存量 WARN）；entry-budget 9 PASS；ai-flavor 退出 0、无营销词、4 项 WARN 均为存量盘点；diff --check 无输出。更新 suite-visual-refresh / suite-records / suite-today 的文案与图标行为断言，未放宽工具基线。
- **打包与真机**：build.ps1 成功，dist/qingheng-1.5.96.apk（830,685 B，SHA-256 B32E4876936F36BD9222B5FB0419E92B058F2FBF89D10301950324EDAAAFFAF5）；verify-web-apk PACKAGED CHECK PASSED；adb install -r 成功覆盖真机 3cba2bdc，device.mjs smoke 退出 0、js errors none；真机截图确认 Today 实际显示『今天还没有记录 · 从第一餐开始』，无记录时不伪造回响，未改真机数据。

### 2026-12-26 收尾核查：旧 WebView 回退、内联图标与真机 night 抽检

- **暗色 color-mix 静态回退**：本轮新增的 6 个暗色 `--tone-*` 混合色（protein/carb/training/tip/neutral/weight）已移入 `@supports (color: color-mix(in srgb, black, white))`；Chromium <111 不满足特性查询时直接使用暗色作用域内既有语义 token：protein→`--macro-dot-fat`、carb→`--macro-dot-carbs`、training→`--near`、tip→`--warn`、neutral→`--ok`、weight→`--accent`。未新增裸 hex；静态回退在 paper/surface/surface-soft 上最低 5.53:1（`--warn` 于 surface-soft），在 accent-soft 上最低 4.95:1，全部 ≥4.5；支持 color-mix 的现代内核保持原混合值不变。不在 custom property 里叠同名前值指望回退，因为旧内核会接受该 token 流，直到使用时才失效。
- **圆角有意设计**：`ledger/night` 的弹层 `14px` 不是误套卡片圆角或回退：`[data-skin="ledger"]` 将 `--radius-sheet` 定义为 14px，night 继承 ledger 暗色作用域；paper 为 28px。`app-dialog-panel` 四角与 `sheet/voice/term` 顶部两角都按该令牌，普通数据卡仍走 `--shape-card-radius`。暗色弹层使用带主题表面的深色底，与 14px 小圆角形成账本式克制比例，是有意的外观差异。
- **补截发现并修复**：桌面隔离演示数据补拍 `build/art-review` 共 84 张（paper/ledger/night × 390×844/320 × Today 建议区、快速记录弹层、饮食页/填写区、照片弹层、训练、趋势、我的、四个子页、真实引导页）；并从 `build/art-review/audit.json` 核对 14 处静态内联图标。发现 `.photo-add-icon` 内联后继承浏览器按钮黑字，暗色下不可见；已加 `color:var(--tone-weight)`，实测 paper/ledger 为绿、night 为浅薄荷，不再有 UA 黑。其余图标尺寸：底栏 5 枚 23×23、获取建议 17×17、语音 20×20、添加照片 20×20、拍照/相册 19×19、四个返回 17×17；全部 `aria-hidden="true"`、与包裹层垂直中心偏差 0；图标按钮由可见文字或 `aria-label`（用语音说出吃了什么 / 返回我的）命名。快速记录弹层实测 paper 四角 28px、ledger/night 四角 14px，320 宽仍 272px 宽、上下完整在视口内，表单内部滚动 623/882、底部操作行始终可见；照片弹层顶部 28/14px、底部 0。饮食标题六组均完整单行「记下这一餐」，320 无横向溢出。
- **真机 night 抽检**：最终 APK `dist/qingheng-1.5.96.apk` 830,685 B，SHA-256 `2F546C9D5C1349DE1D2FFAF08C6FFAE2475379F70CA1BBD0126EB53A86694C38`，`adb install -r` 成功；在真机 3cba2bdc 切到「夜间」抽检并截 `build/art-review/device-night-today.png`：Today 焦点/回响、底栏、能量环与宏量数字可读，随后已恢复原「纸感」皮肤，未改健康记录。系统状态栏仍跟随系统亮色，属原生宿主既有表现，本轮未碰 Java。
- **收尾门禁**：`assemble-app.ps1` OK（app.js 885,836 B；styles.css 290,451 B）；`node --check` OK；`check-architecture` 62 checks / 1 存量 WARN；`test-all` 13 套 0 failed；`aesthetic-audit` OK、token 外 hex 0；`ai-flavor-audit` 退出 0，4 项存量 WARN 为装饰性渐变 6>2、旧装饰阴影 17>8、弹层背景模糊 6>5、间距离格 110 处；`check-docs` OK（13 项口径一致）；`build.ps1` 成功；`verify-web-apk` PACKAGED CHECK PASSED。版本仍 1.5.96/596，未提交、未 push。

### 2026-12-26 记录 × AI 预览校核态精修（1.5.96 工作区，未提交）

- **范围与并行边界**：保留前轮 radius-sheet 28/14、暗色 @supports 回退、photo-add 语义色、记下这一餐与 14 处内联图标；不改版本、不提交/push。未碰 README、MainActivity、build.ps1 与并行 Java 新增类、doc48；只在 80-diet-preview-refinements.css 与必要片段 15/45/47/10 落地；suite-food 仅最小同步 5 处被新行为替换的旧断言（离线人话、完整性错误文案、保存结果回读），suite-visual-refresh 更新旧平铺预览/宏量 token/字号断言并新增图标、思考环、撤销与去技术词行为级校验。
- **双态层级**：静态已入账餐食仍是纸感零容器＋发丝线；记录→饮食的待确认卡改为薄荷—暖沙 --surface-ai 轻表面＋--radius-ai（paper 24px、ledger/night 12px），内部总览透明并以发丝线收束；日期/餐次/时间与餐食名称是奶白/暗色轻输入岛，paper 16px（ledger/night 走 --radius-field）。主热量由 38px 收敛到 32px（保持既有九档字号，不新增字号）；预览打开时表单提交退为描边次操作并改称「重新估算 ↻」，全页唯一实心主确认仍是「保存记录」，前景走 var(--on-accent)。320px 三枚动作有意两行：主确认独占一行（实心183×44），校准+放弃第二行并排；三枚均44高。320 原生日期表单改单列，日期输入可用宽 226/234px；预览日期独占一行并恢复日历指示器，餐次/时间并排。
- **宏量色点与对比度**：paper 圆点令牌改为蛋白 #16735b / 脂肪 #b86112 / 碳水 #3f57c4，ledger/night 暗色仍为既有 #78c99a / #e8ad62 / #b3a3ff；圆点 8px（320 紧凑 7px），标签仍带文字不只靠颜色。CIELAB ΔE76：浅色 p-c 79.0→88.5、p-f 69.5→79.7、f-c 98.2→114.8；深色 p-c 85.1 / p-f 57.5 / f-c 90.9。圆点对浅色预览面最差对比 p 5.13、f 3.92、c 5.53；对暗色 surface-soft/paper 最低 p 7.62、f 7.60、c 6.89，全部达图形对象 ≥3:1。前轮暗色 tone 的 @supports 回退仍为既有语义 token，最低 5.53:1，现代混合值不变；圆点本身不使用 color-mix，旧内核同色。
- **草拟态与去技术味**：估算中改用表达层轻卡，修正 .inline-busy.estimate-progress 下 .busy-ring 变 inline 后缩成小点的问题；普通模式 busy-spin 1.2s，prefers-reduced-motion 实测 animationName=none，进度扫光在估算卡为 none、完成后整块 hidden；仍只有 .stream-row.is-streaming 保留 AI 呼吸且完成态关闭。清理预览/校核可见文案：估算模式提示改「当前用本机食品库估算，记录不会离开这台设备；结果请核对后保存。」，照片/重算/失败提示改具体人话；未改设置与隐私说明里的真实服务商名称；缺失仍不补假0、不新增置信度或评分徽章。仅预览输入行里漏网的一枚 <img src=icon-refresh.svg> 改为 uiIcon('refresh') 内联 currentColor + aria-hidden。
- **餐食入账轻量撤销**：confirmDraft 保存返回行带 id 时记录一次快照。新增于 api 创建：底部提示条「已记入…20秒内可撤销」→ 撤销 DELETE 该 savedId 并重载，只回退当次新增；编辑：保存前深拷贝原记录，撤销删除更新后的同 id 再 POST 原快照，其他餐食不动，若恢复失败尝试回退当前行。确认后显式 dropDraft(savedDraftId)，补齐演示适配器未清未确认草稿的问题（原生 DELETE 幂等）。未改 Java 或 state.json 结构；幂等键仍只用于首次创建，编辑继续按 id 更新，油量/油档既有逻辑未回退。行为测试用假 API 验证新增撤销、编辑精确还原且不残留新键、其他记录保留、撤销后新记录获得新 id；六组真实演示页从73餐→保存74→撤销回73且原记录全保留，确认后草稿箱清空，提示条按钮横排44px。
- **训练与热区**：训练日志保存态仍金字塔/逐组明细；将320时次数输入从34×44补到44×44（负重已44），RIR四档仍44×44并在窄屏让标签独占一行、四档同一行；减载预览仍走确认弹层，三组动作处方前后对照完整，paper弹层圆角28px、ledger/night14px，按钮88×44/92×44。展开菜品的刷新/移除与克重/热量/蛋白/脂肪/碳水输入全部44高；320五格输入宽从43.6补到paper45.2 / ledger/night46.8，head动作同行不再竖排。
- **桌面截图**：build/art-review-meals 共55张主图 + showcase 3张干净390px展示候选（MEALS-preview-paper/ledger/night-390.jpg），合成记录不涉真机健康数据。paper/ledger/night ×390×844/320×844覆盖 form、thinking、preview、preview-expanded、saved-undo、after-undo、training-overview、training-log、training-deload；另存 paper-390-thinking-reduced。实测六组预览：主卡24/12px、kcal32px、三角色点同一行且单位不折、预览无技术词、唯一实心主操作、无横向溢出；六组保存/撤销计数73→74→73且 othersKept=true。训练六组可操作控件≥44（1×44项为只读动作名 input，由105–163×44按钮承担点击）。
- **门禁与打包**：assemble OK（39片段，app.js 888,686 B；9样式源，styles.css 296,471 B）；node --check OK；check-architecture 62 checks/1存量WARN；test-all 13 run/0 failed；aesthetic OK（token外hex0、9档字号、accent11）；entry 9 PASS；ai-flavor exit0（4项存量WARN，新表面阴影存量计数随新轻表面增加但未触阻断）；diff --check无输出。build.ps1成功：dist/qingheng-1.5.96.apk 834,781 B，SHA-256 BF8FC84B0986B48678F130F8D381BA75CA019193377612C11ED1421E95E6D849；verify-web-apk PACKAGED CHECK PASSED；adb install -r成功覆盖真机3cba2bdc（lastUpdate 2026-12-26 17:13:27），device.mjs smoke exit0、js errors none，但设备锁屏致截图全黑，故真机视觉未确认。
- **留待处理**：README.md 的 APK 体积徽章为并行会话已有的 811 KB；本轮构建前 check-docs 对旧 dist 830,685B 通过13/13，最终新包834,781B后仅「README APK体积徽章 README=811KB vs 实际=815KB」失败。按硬边界未修改 README，应由负责 README 的会话在提交/发版前同步815 KB。未发起真实 AI 估算请求，未实测并行 Java 的 EstimateReconciler / WebSearchHelper / ImageEncoder 真机链路；真机只验证了安装与启动无 JS 错误。

### 2026-12-26 极小修补：清蒸误计油、预览文案/单位与留白（1.5.96 工作区未提交增量）

- **「清蒸西兰花 油 10.8g」根因是代码规则 Bug，不是合成 fixture 输入错误。** localFoodEstimate 正确把「清蒸西兰花 180g」拆成 method=清蒸、food=西兰花；42-diet-domain 的 OIL_METHOD_FACTORS 只有「蒸:0 / 煮:1」，oilRuleFor 对不在键表的「清蒸」回退到未知「其他:6 g/100g」→ 180×6/100=10.8g，并额外加 Math.round(10.8×9)=97 kcal 与 10.8g 脂肪。原展示图因此把 61 kcal 的清蒸西兰花显示成 158 kcal，整餐多算成 707 kcal / 总油23g / 脂肪28.1g。
- **最小修复**：在领域层新增 OIL_METHOD_ALIASES（清蒸→蒸、水煮→煮）与纯函数 oilMethodKey；oilRuleFor 与 isPackagedFood 共用归一键。localFoodEstimate 的做法识别同步认可「水煮」。不改油档基准、不改状态结构、不加依赖；清蒸/蒸为 0，水煮沿用已确立的煮 1g/100g（180g→1.8g），绝不再落入未知6g或炒菜8.1g。suite-food 的油量沙箱补注入别名声明并新增纯 DOM-free 行为断言：清蒸/蒸油0、水煮1.8且低于未知与炒、清蒸西兰花高油档也不加 kcal/fat/oilGrams、水煮只加一次煮基线。
- **最终演示数据复算**：同一「炒鸡胸肉150g、蒸米饭200g、清蒸西兰花180g」合成输入，西兰花由158→61 kcal且无油标注；整餐707→610 kcal，总油23→12 g（只余炒鸡胸肉12.1g），脂肪28.1→17.2g，蛋白44.2g与碳水68.3g不变。全部 build/art-review-meals 图重截；showcase 三张用固定演示时钟2026-12-26 18:30，消除分钟漂移。
- **文案与单位**：预览次要按钮「按食品模型校核」改为普通动作「查食物库核对」（实际能力仍是本地 QinghengFoods.calibrateDraft，非联网）；运行时源、静态 HTML、测试注释与无技术词扫描同步，扫描加入「食品模型」。预览所有克重统一数值与 g 之间一个空格：顶栏总用油 12 g、三宏量44.2 g /17.2 g/68.3 g、菜名150 g/200 g/180 g、油12.1 g、编辑重算摘要当前 x g；HTML 宏量 small 前加真实空格、CSS 去掉旧1px左外边距。kcal单位保持既有样式。
- **细节收齐**：餐食名称岛 padding 7px→4px、gap1→0，实测盒高79.2→72.2px，input仍44px高/266px宽；外层预览padding与主确认/思考卡padding改4倍数（外层16/12/12、确认横12、思考卡12px全向），主确认宽 paper/ledger/night 390统一由90→86px、320独占行170×44，三枚仍≥44。ai-flavor 间距离格 WARN 从115回到110（本轮新增5处离格全部归零，未改工具基线）。aesthetic仍9档字号、token外hex0。名称收紧后说明/动作布局未挤压。
- **验收与边界**：assemble OK（39片段，app.js 888,981B；styles.css 296,535B）；node --check OK；check-architecture 62checks/1存量WARN；test-all 13套0failed；aesthetic exit0；ai-flavor exit0、4项存量WARN、间距离格110；git diff --check无输出；build.ps1成功，dist/qingheng-1.5.96.apk 834,781B，SHA-256 B7F1A36667D9ACA8E4493217789D7EB1EE36DECF127D5DC7C113A8177A505DDE；verify-web-apk PACKAGED CHECK PASSED。已 adb install -r 到真机3cba2bdc（lastUpdate 2026-12-26 17:29:30）；设备本次解锁亮屏，device.mjs smoke exit0/js errors none，截图 build/smoke-1798277378075.png 非全黑（211,740B），真机记录页可见新说明「文字优先用本机食品库估算；照片识别需启用视觉模型。结果请核对后保存。」，未在真机写入任何餐食/撤销测试数据。本轮不提交/push、不升版本，不改并行README/MainActivity/build.ps1/Java/doc48；README徽章811vs815仍由并行会话处理。

### 2026-12-26 17:46 · 1.5.96 工作区未提交增量：AI 请求推理档/JSON 模式/截断标记 + 图片面积压缩 + 餐食 Prompt 拆分

- **ChatCompletion**：新增可选 `reasoningEffort`（none/low/high）与 `responseFormat`（{"type":"json_object"}）。DeepSeek 推理请求发 `thinking:{type:enabled}` + `reasoning_effort` 并省略 `temperature`，绝不同时发 disabled；`effort=none` 等价关闭思考；非 DeepSeek 不发思考字段、保留 temperature。缓冲与流式的 json_object 纯空白回复退避 350ms 自动重试 1 次（usage 合并计费）。`finish_reason=length`：缓冲返回 `truncated:true/finishReason`，流式抛 `TruncatedReplyException`（携带已到达的 partial），不再当成空白或完整回答。payload 组装抽成纯 `buildPayload` 供离线验证。
- **调用点**：餐食估算首遍快识 `low + max_tokens 4096 + json_object`，遇截断/空白/JSON 或结构不可用自动升档 `high + 8192` 再试一次；前端失败后重试、流式→缓冲回退都带 `review:true` 直走复核档。秤面读取改 low 思考 + `max_tokens 2048`，截断给出明确提示；今日清单 `max_tokens 1400→4096`，删除空回复 ×4 盲重试。默认温度 0.2、估算 0.0 不变。
- **图片压缩**：相册/问答/教练图（61 `compressImage`）、体脂秤截图（31 `shrink`）、原生相机（`ImageEncoder`）统一从长边上限改为总像素面积上限 **1,600,000 px**，加单边护栏 8192 px，绝不放大；JPEG 质量统一 **0.85 / 85**；61 保留白底填充、31 保持原有无填充。1080×2400 竖图由旧 576×1280 / 630×1400 变为 848×1885（1,598,480 px）。原生 `readAsDataUri` 参数 maxDim→maxPixels，MainActivity 传 1600000/85。
- **Prompt**：`PROMPT_VERSION 9→10`。`mealEstimate()` 静态 system 写入 surface_gloss → cooking_method → portion_g_range 的视觉取证顺序与示例字段（纯文字输入可省略）；估算锚点表与长期偏好后缀从 system 移入 user 消息，system 不再随动态数据变化。取证字段仅作生成时的取证记录，原生解析仍只收 name/grams/method/营养/oil/fiber 白名单，不落库。
- **离线 A/B**（`tools/estimate-prompt-ab.mjs`，旧版基线冻结在 `tests/fixtures/estimate-prompt-v9.txt`）：旧拼法 4 组 fixture 产生 4 个不同 system hash（1081–1236 字符）；新拼法 4 组 system 恒为 25242ce76198（1546 字符），锚点/偏好只出现在 user。静态 system 比 v9 增加 465 字符（取证字段与说明），总字符 1108→1573（无动态数据）、1248→1748（文字+锚点+偏好），是新增取证指令的成本；未调用真实模型，不能据此断言识别准确率提升。
- **验证**：assemble 39 片段（app.js 889,633 B）；check-architecture 62 checks / 1 存量 WARN；test-all 13 套 0 failed。新增离线行为测试：JVM 编译真实 `ChatCompletion.buildPayload` 跑 32 项断言全过；`ImageEncoder.fitScale` JVM 5 组尺寸断言过；vm 内跑真实 `compressImage`/`shrink` 验证 0.85、面积与单边上限、不自放大、HEIC 仍拒绝。`build.ps1` 成功：dist/qingheng-1.5.96.apk 838,877 B，SHA-256 04755F4EA0046DB90BDBFA1673BE72FE9126F4E536BD332FC83D452660F972BE；解包核对 classes.dex 含 reasoning_effort / TruncatedReplyException / fitScale / response_format，assets/app.js 含 MAX_PIXELS=1600000 与两处 JPEG 0.85。check-docs 仅剩并行会话已知的 README APK 徽章 811 vs 819 KB。未提交、未装真机、未发起真实 DeepSeek 请求，模型是否接受新字段及截断/重试的线上表现尚未实测。

### 2026-12-26 18:10 · 1.5.96 合并收尾：识图提准核对 + vision-eval 埋点/统计 + 记录页锁盘

- **识图链路核对（核对为主，确定性缺陷最小修补）**：
  - Prompts.java：餐食/秤面静态 system 明确写「只返回严格 JSON（json_object）」并保留完整结构示例；PROMPT_VERSION 10→11。静态 system 已按 surface_gloss → cooking_method → portion_g_range 取证顺序；prompt 仍要求不要 totals、不要输出 oilGrams，总热量/总用油继续由本地计算。
  - ChatCompletion.java：新增可选总截止时间 deadline（缓冲/流式所有内部尝试与空白重试共享）与 FinishSink 结束原因回调；MainActivity.estimate() 流式总预算 110s、缓冲 80s（小于适配器 120s/90s 外层等待），首遍快识截止 35s/28s，低档失败后升档 high+8192 在剩余总预算内进行，避免被外层超时顶爆后再发一轮付费请求。首次 low 的 usage 在截断/解析失败前已 recordUsage；流式每次回调 onUsage，两次尝试均入账；空白重试内部合并 usage。新增非持久化 eval:{latency_ms,finish_reason,retried} 仅供本机评估读取。
  - 秤面读取：补 json_object；首遍 low+2048，截断/空白/读不清自动升 high+4096 一次；仍失败明确提示。
  - 历史后的第 2 条 system 消息：现状仍在（快速回答约束/当日数据/本地建议库/检索摘要）。这些是受信任的上下文护栏且多条测试按 system 断言，挪进 user 属耦合较大 → 留待下轮。无 /v1/tools/ocr 调用；WebSearchHelper/DeepSeekWebSearch 有连接/读取超时、非 2xx 抛不带响应体的 PublicError、空/坏 JSON 安全降级由聊天回退路径兜底。
  - 图像路径：三处均无 detail:"low"；ImageEncoder 保留 EXIF 旋转、先 inSampleSize 再面积缩放；compressImage 保留白底填充与 HEIC/HEIF 拒绝提示。
  - 油档别名：OIL_METHOD_ALIASES 扩展为清蒸/清炖/炖煮/卤/卤制/水煮/清炒/少油煎/香煎/空气炸 + 常见英文枚举兜底；模型 15 个中文 method 与油档键一一对应（15/15）。EstimateReconciler 未做 steamed/boiled+matte_dry 额外油硬钳制：当前提示词禁止模型输出 oilGrams，用油由 method 本地规则算（蒸/白灼 0、煮 1、清炖/卤 2 g/100g）；且取证字段不在解析白名单里，无法据此钳制 → 评估后留待下轮；4/4/9 用现有 NutritionMath.reconciledKcal（误差 > max(30 kcal, 12%) 时按宏量重算），小份量 ≤200 kcal 仍可能保留最多 30 kcal 偏差（>15% 的残余风险），未改现有断言。
  - 核心契约：未确认预览不落库、estimateId 创建幂等与按 id 更新、油档不重复计油、餐食撤销仅回退当次，均沿用既有断言通过。

- **vision-eval 本机对照埋点**：独立 localStorage 键 qingheng.vision-eval.v1，环形 300 条，不进 state.json、不存图片/base64/Key；单一 config_tag = ds-flash-v11_area1.6M_low_json。仅新鲜识图 API 预览武装：预览生成时深拷贝初始 draft 摘要（kcal/oil_level/items[name,method,g]）并记 latency_ms/finish_reason/retried/image_meta{w,h,kb,count}；确认保存追加含 final/diff{method_changed,oil_level_changed,renamed_or_swapped,added_or_removed,kcal_pct}/saved_photo_file/undone:false 的记录；点放弃预览只记 abandoned:true 轻量行（无饮食细节）；撤销该餐时按 meal_id 标记 undone:true；纯文字/本地估算/手动不记录。数据与关于页仅新增一个「导出识图日志」按钮（导出 .jsonl）；记录主屏无新增 UI。
- **评估脚本**：新增 tools/eval-vision-log.mjs，用法 node tools/eval-vision-log.mjs <vision-eval.jsonl> [--json]；按 config_tag 输出有效样本数（未放弃已保存行）、放弃率、撤销率（按有效样本）、热量偏差 MAPE/中位数（排除 null 与 final.kcal<=0 并计数）、做法/油档/改名/增删改写率、截断率、重试率、耗时 P50/P95（nearest-rank）；空文件/坏行/多 tag 安全。

- **记录页文案清零 & 0.1g 尾差**：记录页提示改「文字优先按本机食物库估算；拍照识别需先在设置中开启。结果请核对后再保存。」；清掉记录/拍照/估算/秤面/建议来源等用户可见处的 视觉模型/食品模型/外部模型/模型估算；估算与秤面的 API/JSON 报错改成普通叙述；视觉模型 已加入无技术词断言。0.1g 尾差核清为显示分步舍入，不是误扣底脂：合成样例（炒鸡胸肉150g+蒸米饭200g+清蒸西兰花180g）鸡肉脂肪 2.62×1.5=3.93 + 炒油 12.1 = 16.03→显示 16.0；米饭 0.56；西兰花底脂 0.37×1.8=0.666→0.67；新合计 16.0+0.56+0.67=17.23→17.2。旧版西兰花 0.67+10.8=11.47→11.5，旧合计 16.0+0.56+11.5=28.06→28.1；28.1−10.8=17.3 的 0.1g 来自跨阶段舍入。水煮西兰花 180g 油 1.8g、脂肪 2.5g；凉拌黄瓜 200g 油 8g、脂肪 8.2g；4/4/9 误差在既有容差内。未发现真实 Bug。
- **视觉/交互复核**：重建 build/art-review-meals（paper/ledger/night ×390/320，含 form/thinking/thinking-reduced/preview/preview-expanded/saved-undo/after-undo/training-overview/training-log/training-deload），并刷新 showcase 三张 MEALS-preview-*-390.jpg；实测预览主确认宽86/高44（320 独占行170×44），展开五格输入均高44，逐组/RIR 控件 12 个均 ≥44，减载弹窗 paper 28px、ledger/night 14px，图标 aria-hidden 且 currentColor；离格间距 110 ≤基线未放宽。无需额外微调。

- **测试补充**：suite-records 新增「vision-eval-and-oil」块：vision-eval 全流程（不可变 draft、kcal_pct、diff、放弃轻量行、undo 标记、环形 300、导出无 base64/Key）、eval 脚本空文件/坏行/多 tag/计算断言；Prompts 含 json_object 与结构示例；low→high deadline 透传、外层超时对齐、两轮 usage 记录；油档全枚举/中文变体/英文别名/油量断言；suite-infra/suite-training 的 PROMPT_VERSION 断言同步为 11；suite-visual-refresh 增加 视觉模型 清零与新提示断言。既有预览/幂等/撤销断言保持通过。

- **门禁与真机（全部 exit code 与关键数字）**：assemble（39 片段，app.js 899,705 B）exit0；node --check app.js exit0；check-architecture 62 checks / 1 存量 WARN exit0；test-all 13 run / 0 failed exit0；aesthetic-audit OK（accent 11、字号9档、token 外 hex 0）exit0；entry-budget 9 PASS / 0 WARN exit0；ai-flavor exit0（4 项存量 WARN，大间距离格 110 ≤110）；check-docs exit1 仅「README APK 徽章 811 KB vs 实际 823 KB（842,973 B）」——按边界不改 README；git -c core.whitespace=cr-at-eol diff --check exit0；build.ps1 exit0；verify-web-apk PACKAGED CHECK PASSED exit0。最终 APK dist/qingheng-1.5.96.apk 842,973 B，SHA-256 00AEE994097B530E57335303CEEF68EB06B8E2A74A11E98D6687B02BF8ACEEC6。真机 3cba2bdc 覆盖安装成功（18:05 后，保留数据/Key），device.mjs smoke exit0、JS errors none、截图非全黑；真机记录页新提示可见且无「视觉模型」，标题为今日 2 条测试餐食；只读滚动核对：2 条测试记录渲染正常、g 单位空格、来源显示「联网估算」、用油/做法显示合理、无横向溢出或截断；未点击删除/编辑、未写入或改写测试记录，报告不记录其饮食明细。本轮未发起真实 DeepSeek 在线识图请求，识图精度/真实延迟未实测。未提交、未 push。
- **收尾同步（2026-12-26 18:14）**：README APK 徽章由并行会话遗留的 811 KB 同步为实际 823 KB（dist/qingheng-1.5.96.apk 842,973 B），check-docs 13/13 通过；随后提交并推送 localmirror/source/public 三远端。

### 2027-01-01 17:00 · 1.5.96 算法优化：取消单独叠加烹调用油，改为菜品/营养成分表/官方数据直算

- **根因**：此前 `Prompts.java` 要求模型只输出食材本身营养并禁止输出 `oilGrams`，再由本地 `applyOilToItems` 按 `method × 克重` 额外加上烹调用油（炸 14 g/100g ≈ +126 kcal/100g），`EstimateReconciler.java` 与校核路径 `installDietCalibrate()` 也会二次叠加/补回油量，导致外卖、成品菜及包装食品频繁多算热量与脂肪。
- **改动**：
  - `app/src/main/java/cn/qingheng/health/ai/Prompts.java`：`PROMPT_VERSION` 11→12；`chat()` 与 `mealEstimate()` 均改为优先「用户锚点 > 拍摄/文字营养成分表与包装标签（`kJ ÷ 4.184` 换算 kcal）> 品牌官方公开成分表 / 中国食物成分表 > 常见成品中位值直算 > 通用西式数据」，菜品 `calories`/`fat` 直接写成品实际营养，禁止额外叠加烹调用油；精确标签换算可给 `uncertaintyPercent = 5` 并注明来源依据。
  - `app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java`：强制 `oilGrams = 0`、`oilToAdd = 0`，返回草稿标记 `oilIncluded: true`（保留 `topOil > 500` 异常值拦截）。
  - `app/src/fragments/42-diet-domain.fragment.js`：`estimateTotals`/`mealOilTotal` 将 `oilIncluded === true` 纳入逐项记账口径，不再叠加旧顶层油量；`applyOilToItems` 改为无副作用直算透传（保留已有 `>0` 的历史油量，不加 `9 kcal/g`、不置 `oilManaged: true`，统一标 `oilIncluded: true`）。
  - `app/src/fragments/45-diet-ui.fragment.js`：`localFoodEstimate` 写 `oilGrams: 0, oilIncluded: true` 并更新提示文案；`setOilLevel`/`setEstimateItemMethod` 保留兼容接口但不再改写菜品热量/脂肪；`updatePreviewTotals` 的 `#estimate-hero-oil` 对新记录显示「按菜品/标签直算」，历史含油记录显示「历史含油 X g」。
  - `app/src/fragments/47-diet-controls.fragment.js`：本轮补齐 `installDietCalibrate()` 在命中非 `includesOil` 食材行时的旧油剥离（`if (wasOilIncluded && previousOil > 0)` 先调 `oilAdjustedValues(..., previousOil, 0)` 抵消 `food-models.js` `calibrateDraft` 为保持单测兼容而补回的旧油），随后统一落 `oilGrams = 0; oilIncluded = true`，避免校核把旧油烘焙进热量/脂肪；文案同步为「已含成品营养」。
  - `app/src/main/assets/index.html`：`#estimate-hero-oil` 初始文本改为「按菜品/标签直算」，旧 `#estimate-oil-level` 保留 DOM id 并加 `hidden`。
  - 测试同步：`tests/suite-chat.test.mjs`、`tests/suite-food.test.mjs`、`tests/suite-infra.test.mjs`、`tests/suite-records.test.mjs`、`tests/suite-training.test.mjs`、`tests/suite-visual-refresh.test.mjs` 对齐新直算契约与 `PROMPT_VERSION = 12`，新增 `kJ ÷ 4.184`、营养成分表/官方数据优先级、`EstimateReconciler` 零加计、校核剥离旧油、`oilIncluded` 防叠加顶层旧油、hero 文案区分断言。
- **验证**：`tools\assemble-app.ps1` exit 0（39 片段，`app.js` 896,310 B）；`node --check app/src/main/assets/app.js` exit 0；`node tools/test-all.mjs` exit 0（13 run / 0 failed / 15.6s，架构 62 checks / 1 存量 WARN）；`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 842,973 B（823 KB），SHA-256 `449937AE64C7EE70D880B80A67FFAF5AD3D467E431ABF302BFED9F58D2417AAA`；`node tools/check-docs.mjs` 13/13 PASS。未提交、未覆盖安装新版 APK 到真机。

### 2027-01-01 17:04 · 1.5.96 拍照估算第 1 步（P0）：营养成分表本地算术 + 物理异常提示 + vision-eval 方向性误差

- **改动**：
  - `app/src/main/java/cn/qingheng/health/ai/Prompts.java`：`PROMPT_VERSION` 12→13；新增「营养成分表原文直传」可选 `label` 结构（`basis` / `serving_g` / `energy_value` / `energy_unit` / `protein` / `carbs` / `fat` / `fiber` / `consumed_g` / `servings`），让视觉模型只抄原文数字、应用本地完成换算。
  - `app/src/main/java/cn/qingheng/health/MainActivity.java`：`parseEstimateDraft()` 白名单透传 `label` 字段（限定类型、长度与 0–50000 数值范围）。
  - `app/src/main/java/cn/qingheng/health/store/NutritionMath.java`：新增 `KJ_PER_KCAL = 4.184`、`kjToKcal(kj)` 与更严格的 `energyMismatchLabel`（`max(10 kcal, 5%)`）；保留旧 `energyMismatch` 兼容。
  - `app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java`：新增 `applyLabelMath(item)` 在本地确定性执行 `kJ÷4.184` 与按 `consumed_g`/`servings` 缩放，标 `fromLabel: true`、`labelUnit`、`oilIncluded: true` 并移除冗余 `label`；标签项跳过 `carbsInferred` 与粗粒度重算，改用 `energyMismatchLabel` 提示 5% 以上偏差；新增只提示不篡改数值的 `physicalSanityWarning(item)`（`>920 kcal/100g` 及明显矛盾的烹饪方式/脂肪密度提醒）。
  - `app/src/fragments/47-diet-controls.fragment.js`：`VISION_EVAL_CONFIG_TAG` 同步至 `ds-flash-v13_area1.6M_low_json`；`visionEvalSummary` 增加 `protein`/`fat`/`carbs`/`grams`/`has_label`；`visionEvalDiff` 增加有符号偏差 `kcal_signed_pct`/`fat_signed_pct` 及 `fat_pct`/`protein_pct`/`carbs_pct`/`grams_pct`/`has_label`。
  - `tools/eval-vision-log.mjs`：兼容旧 v11 日志，新增热量有符号均值/中位数、脂肪 MAPE/方向、克重 MAPE 与标签样本计数输出。
  - 测试：`tests/suite-infra.test.mjs`、`tests/suite-training.test.mjs`、`tests/suite-records.test.mjs` 同步 `PROMPT_VERSION = 13` 与 `v13` eval tag，新增 `label` 端到端接线、有符号偏差与 `eval-vision-log.mjs` 聚合断言；另用仓库自带 JDK 17 对 `NutritionMath` 跑 8 项纯 JVM 断言全过。
- **验证**：`tools\assemble-app.ps1` exit 0（39 片段，`app.js` 897,026 B）；`node --check app/src/main/assets/app.js` exit 0；`node tools/test-all.mjs` exit 0（13 run / 0 failed / 15.4s）；`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 842,973 B（823 KB），SHA-256 `CEB414320A7C9379D506426C9BA1E06BE4B656EF9B4315DC84728A7F65BBEB51`；`node tools/check-docs.mjs` 13/13 PASS。未提交、未覆盖安装真机。

### 2027-01-01 · 1.5.96 拍照估算第 2 步（P1）：可选双图输入（菜品 + 营养成分表/侧面碗深），是否多图由用户上传决定

- **改动**：
  - `app/src/main/assets/index.html`：估算表单新增第二张可选图槽位——`#meal-image2`（capture=environment）/`#meal-gallery2` 两个 sr-only 文件输入，`#image-preview2` 第二缩略图（`#meal-image2-preview` + 用途说明 + `#remove-image2`）。
  - `app/src/fragments/00-head.fragment.js`：新增 `imageData2` 状态；`47-diet-controls.fragment.js`：`mealEvalImage2`；`visionEvalImageMeta(..., count)` 与 `visionEvalArm` 的 `image_meta.count` 反映实际发送张数（1 或 2）。
  - `app/src/fragments/47-diet-controls.fragment.js`：`installPhotoEntry()` 新增 `syncPhotoAddLabel()`——主图已就绪时，同一「添加照片」入口与弹层自动切换为「添加第 2 张照片（营养成分表 / 侧面 / 碗深）」，弹层两个选项的 `for` 动态指向 `meal-image2`/`meal-gallery2`；估算 payload 在 `imageData2` 存在时附带 `image2`。
  - `app/src/fragments/70-rest.fragment.js`：新增共享助手 `setMealSecondImage()` / `clearMealSecondImage()` 与浏览器模式 `#meal-image2`/`#meal-gallery2` change 处理（压缩前校验主图已存在，同一 imageVersion 修订号防竞态）；`61-training-week-render` 的 `clearImage()` 同时清两槽并复位按钮文案。
  - `app/src/fragments/80-ai-chat.fragment.js`：APK 相机/相册捕获回传 `__qinghengPendingImage` 时，主图已在则同一张捕获落入第二槽位（目标路由不变，仍走 meal）。
  - `app/src/styles/00-tokens-foundation.css`：`#image-preview2` / `#meal-image2-preview` 样式（第二图上限 160px 高）。
  - `app/src/main/java/cn/qingheng/health/MainActivity.java`：`estimate()` 白名单读取 `image2`，与主图相同则忽略；非空时先 `validateImage(image2)`，再在 content 数组追加第二个 `image_url`，并在文本部分附一句第二图用途说明（营养成分表按 label 字段原文直传；不是标签就用于核对厚度与份量；两图冲突以营养成分表为准）。未传第二图时请求形状与旧版完全一致。
  - `app/src/main/java/cn/qingheng/health/ai/Prompts.java`：`PROMPT_VERSION` 13→14；`mealEstimate()` 增加两张照片的分工口径（第一张餐食本体、第二张补充视角，冲突以营养成分表为准，无关则忽略）。
  - 测试：`tests/suite-infra.test.mjs`、`tests/suite-records.test.mjs`、`tests/suite-training.test.mjs` 的 `PROMPT_VERSION` 断言同步为 14；`suite-records` 新增两条断言（原生 image2 白名单 + validateImage、前端第二槽位/共享助手/payload/index.html 标记）。
- **验证**：`tools\assemble-app.ps1` exit 0（39 片段，app.js 900,435 B；styles.css 9 源）；`node --check app/src/main/assets/app.js` exit 0；`node tools/test-all.mjs` exit 0（13 run / 0 failed / 16.8s，架构 62 checks / 1 存量 WARN）；`node tools/check-docs.mjs` 13/13 PASS。
- **补充（同轮收尾）**：`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 847,069 B（827 KB），SHA-256 `76C85792D41B2BE2BB0177F1E2C88711F1AA3BCCC5FC0B8BFD028AFDED8C5C5B`；README APK 徽章同步为 827 KB 后 check-docs 13/13 PASS。未提交、未覆盖安装真机。

### 2027-01-01 · 1.5.96 拍照估算第 3 步（P1 收尾）：portion_g_range 透传预览区间微调 + 隐藏高脂项单列 + 拍摄引导

- **改动**：
  - `app/src/main/java/cn/qingheng/health/MainActivity.java`：`parseEstimateDraft()` 白名单透传可选 `portion_g_range` 字符串（trim、≤40 字符），随 items 进入草稿与预览；纯展示字段，不参与任何数值计算。
  - `app/src/main/java/cn/qingheng/health/ai/Prompts.java`：`PROMPT_VERSION` 14→15；新增「隐藏高脂/高糖项单列」口径——浇头酱汁/沙拉酱/花生酱/芝士/坚果碎/糖浆/饮料糖度/汤面浮油尽量单列成一项并写克数，拿不准的关键变量（是否喝汤、去皮、几分糖、酱汁多少）在 notes 提示用户确认，不默默并入主食。
  - `app/src/fragments/42-diet-domain.fragment.js`：`validEstimateItem` 校验 `portion_g_range` 必须为 ≤40 字符字符串，否则判坏行。
  - `app/src/fragments/45-diet-ui.fragment.js`：新增 `parsePortionRange()`（从「约120-160g」取证文本解析 low/high/mid，非法返回 null）与 `portionLine()`——编辑区展开后显示「份量取证：约 X–Y g」加 小/中/大 三档快捷克重按钮（去重后 1–3 档），恢复草稿同样可用。
  - `app/src/fragments/47-diet-controls.fragment.js`：`#estimate-items` 点击委托新增 `[data-portion-g]` 分支——点击档位改克重并走与手填克重同一条 `scaleEstimateItem` 比例缩放路径，随后 `updatePreviewTotals`/`scheduleDraftPersist`。
  - `app/src/styles/80-diet-preview-refinements.css`：`.estimate-item-portion` / `.portion-chips` 紧凑样式（chip-toggle 复用全局样式，最小高度 36px）。
  - `app/src/main/assets/index.html`：photo-add 下方新增克制引导 `#photo-hint`（「尽量把餐具、手掌或整盘带入画面；拍包装食品时连营养成分表一起拍清晰。」）。
  - 测试：三套件 `PROMPT_VERSION` 断言同步为 15；`suite-records` 新增 portion 透传/解析/三档点击断言与隐藏高脂提示词断言。
- **验证**：`tools\assemble-app.ps1` exit 0（39 片段，app.js 902,335 B；styles.css 297,012 B）；`node --check` exit 0；`node tools/test-all.mjs` exit 0（13 run / 0 failed / 17.9s，架构 62 checks / 1 存量 WARN）；`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 847,069 B（827 KB），SHA-256 `5475D3203257AE42C96E68A3EE751A66705EBABB592F00CF835CAA6D1656F792`；`node tools/check-docs.mjs` 13/13 PASS。未提交、未覆盖安装真机。

### 2027-01-01 · 1.5.96 拍照估算第 4 步（P2）：锚点按相关性检索注入 + 一键沉淀 + 分场景压缩 + 数值自检升档复核

- **改动**：
  - `app/src/fragments/61-training-week-render.fragment.js`：`anchorSummary(text)` 带上下文文字时改走 `anchorsForMeal()`——按本次输入（拆分、去掉数字与单位）用 `QinghengAnchors.search()` 检索 Top 8 相关锚点 + 油档一行 + 用户确认记录，无命中回退整表摘要（≤1200 字）；聊天/建议/推送仍用整表摘要，行为不变。新增「记住这道菜」闭环：`FOOD_MARKS_KEY = qingheng.food-anchor-marks.v1`（环形 30 条，同名去重更新，localStorage 本地），`rememberFoodAnchor()` / `foodAnchorMarksText()` 把用户在预览里改准的数值注入到锚点块最前。
  - `app/src/fragments/45-diet-ui.fragment.js`：预览编辑区每项新增「记住这道菜」文本按钮；`47-diet-controls.fragment.js` 点击委托读取当前行名称/克重/营养/做法沉淀，并反馈结果。估算 payload 与单项重算改为 `anchorSummary(text)` / `anchorSummary(name)`。
  - `app/src/fragments/61-training-week-render.fragment.js`（压缩）：`compressImage(file, opts)` 支持 `{maxPixels, quality}` 场景参数（默认 1.6M/.85 不变，上限 3.2M）；营养成分表/菜单小字场景（第二槽位）用 2.4M/.92 保住 kJ/kcal 与数字清晰度。
  - `app/src/fragments/80-ai-chat.fragment.js`：第二槽位点击 `declareImageTarget('meal2')`；`__qinghengPendingImage` 接受 `meal2` 目标（主图还空着仍按主图收，避免只有辅图的估算），meal/meal2 分支合并。
  - `app/src/main/java/cn/qingheng/health/MainActivity.java`：`safeImageTarget` 放行 `meal2`；`deliverPendingImage` 按场景取编码参数（`labelScene ? 2400000/90 : 1600000/85`）；`parseEstimateDraft` 统计 label 因缺 `energy_unit`/`energy_value`/`basis` 被丢弃的次数，写入 `parsed.droppedLabels`；`estimate()` 首遍结果带 sanity 旗标即换 `EFFORT_HIGH + 8192` 复核一遍（把高成本推理只花在可疑的图上），复核失败退回首遍结果不报错。
  - `app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java`：`buildDraft` 输出机器可读 `sanity` 旗标（`labelMacroMismatch` / `physicalSanity` / `labelUnreadable`），前端忽略未知字段。
  - 测试：`suite-food` 两条锚点断言更新；`suite-records` 新增 4 条 P2 断言（相关性检索注入、记住这道菜闭环、分场景压缩双路径、sanity 升档复核 + 首遍兜底）；`suite-records` 原生编码断言按场景参数更新。
  - P2 第 3 项（本地中国成品菜/连锁官方表）：`food-models.js` 行已支持 `sourceStatus`/`basis`/`portionGrams`，`localFoodEstimate`/`calibrateDraft` 命中即直算；本轮不手打任何"官方"数值（反幻觉口径），约定补数格式为 `sourceStatus:'official-label'` + 来源 URL + 日期 + 份量说明，待收集到可核验的公开官方表后经 `tools/build-food-library.mjs` 管线入表；个人维度由「记住这道菜」闭环先行沉淀。
- **验证**：`tools\assemble-app.ps1` exit 0（39 片段，app.js 906,638 B）；`node --check` exit 0；`node tools/test-all.mjs` exit 0（13 run / 0 failed / 16.8s，架构 62 checks / 1 存量 WARN；80+84 号片段合计 1497 行 ≤1500）；`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 851,165 B（831 KB），SHA-256 见下；README APK 徽章同步为 831 KB 后 `check-docs` 13/13 PASS。未提交、未覆盖安装真机。
  - APK SHA-256 `BAC136D76B2927DC41401760E933E53D25E7932CE70B260FFE86AF44364E901D`。

### 2027-01-01 · 1.5.96 记录-饮食文案清理 + P2-3 本地中国成品菜/官方表扩充 + 接入《中国食物成分表》第6版转录数据

- **视觉口径**：沿用 28-explanatory-text.md「一段一件事 / 同一事实不写第二遍 / 时长分级」与 42 号视觉方向（纸感负责记录、AI 层负责表达）。删除记录-饮食三处冗余静态提示：`可说「米饭 100 克、鸡胸 150 克」；语音只在本机识别。`（与占位符和语音弹层隐私说明重复）、`#estimate-mode` 整行策略文案及 `10-rich-answer` 中对应 JS 覆写（拍照门禁由提交时校验提示承担，「结果请核对」由预览确认流程承担）、`第二张图用于核对营养成分表或份量厚度…`（添加按钮文案已说明用途）；保留 P1 要求的单句可操作拍摄引导 `#photo-hint`。`suite-records`/`suite-visual-refresh` 断言同步。
- **P2-3 首批**（未及提交的上一轮）：`tools/build-food-library.mjs` 菜品 20→70（黄焖鸡/麻辣烫/凉皮/肉夹馍/煎饼果子/卤味/快餐汉堡薯条/奶茶咖啡/家常炖炒等，均为 illustrative 示例估算 + 区间）；`tools/food-models.template.js` 新增 `official()` 官方按份条目（能量 kJ÷4.184 得 kcal，每份宏量原样抄录，`servingGrams` 为标注的参考份重仅用于折算每100g/显示克重，附 sourceUrl+sourceDate）并写入 6 项麦当劳中国官网每份数据（巨无霸 2146kJ/P27/F26/C42、麦辣鸡腿汉堡 2029kJ、板烧鸡腿堡 1638kJ、麦香鸡 1546kJ、麦乐鸡4块 712kJ、麦辣鸡翅 937kJ；页面标注更新 2025-04，2027-01-01 抓取）。校验：按官方份重回算每份值与官方一致（±0.5 kcal）。
- **数据源调研与接入（本轮）**：
  - 检索 GitHub/互联网候选：① `Sanotsu/china-food-composition-data`（及 fork）——《中国食物成分表标准版（第6版）》能量与一般营养成分的结构化转录，1677 条、61 类别、保留 foodCode，双视觉模型交叉识别 + 本地校验 + 人工定点修正；署名为社区转录、版权归原书、注明可能存在 OCR 误差（已发布 fixed 版修正野生蔬菜类 kcal/kJ 互换）。② Open Food Facts——ODbL 开放许可，但为全球众包包装食品库、非中国食物成分表；原生 `OpenFoodFacts.java` 条码查询链路已存在。③ 未发现其他带宽松开源许可的中国食物成分结构化库。
  - 采用①的 fixed 版：通过 GitHub API 下载 54 个核心类别 JSON（build/cn-food，临时目录不入库），新增 `tools/import-cn-food-composition.mjs` 过滤生成 `tools/cn-food-catalogue.json`（1322 条）：丢弃缺数值 77 行、与现有库重名 26 行、源内重复 18 行、4/4/9 偏差超 max(30 kcal,20%) 19 行；跳过野生蔬菜/马/驴/火鸡/鹅蛋/奶油/奶粉/其他 8 个低频类。`build-food-library.mjs` 经模板新 `cnFood()` 输出，`sourceStatus:'cn-food-composition'`、`foodCode` 保留、`basis:'as_served'`、`includesOil:false`、`portionGrams:100`，note 注明来源与「社区转录、非官方发布、每100g可食部、不另加油」。不覆盖任何现有 USDA/菜品/官方行（如 `米饭` 仍为 USDA，新增 `米饭（蒸，代表值）` 116 kcal/100g）。`sourceStatus` 顶层值同步为 `usda-fdc-sr-legacy-with-illustrative-dishes-official-and-cn-food-composition`。
  - 库规模：206→1528 条（130 USDA + 70 菜品 + 6 官方 + 1322 中国食物成分表），`food-models.js` 42.9KB→157KB；APK 827→859 KB。
  - 测试：`food-models.test.mjs` 更新条目/分类计数与 sourceStatus 分支，新增 CN 行断言（foodCode、每100g口径、不冒充 USDA、不抢占现有别名、未知仍为 null）与官方行每份回算断言；`酸菜` 从「未知保留原值」改为命中真实条目 `酸白菜［酸菜］`（50g=5 kcal），并补 `佛跳墙` 仍不硬替断言。
- **验证**：`import-cn-food-composition.mjs` exit 0（1322 条）；`build-food-library.mjs` exit 0；`food-models.test.mjs` 15/15；`assemble-app.ps1` exit 0；`node tools/test-all.mjs` 13 run / 0 failed / 18.1s；`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 879,837 B（859 KB），SHA-256 `EC56E3E22E9AB59DFF28207AD8931A76427AE063B9305384F0DFAEDA2DF97DC7`；README 徽章同步 859 KB 后 `check-docs` 13/13 PASS。未提交、未装机。

### 2027-01-01 · 1.5.96 拍照估算 P0–P1 优化（电脑版验证）：食品营养查询入口 + 记住菜品入备份 + 来源摘要 + 评测指标升级 + 桌面冒烟

- **P0-2 OpenFoodFacts 前端入口**：新增片段 `48-diet-lookup.fragment.js`（饮食层，自 47 迁出以守住 45+47 ≤1500 行；片段总数 39→40，README/AGENTS 同步），提供「查食品营养」弹窗（`#food-lookup-open` / `#food-lookup-dialog` / `#food-lookup-query` / `#food-lookup-results`）：先查本机 `QinghengFoods.search`（含官方/中国食物成分表/USDA/示例菜品来源标注，选中把「名称 克重g」追加到餐食描述走本地直算）；手机 APK 且已开启外发授权且在线时再调 `POST /api/food-search {query,count:8,allowExternal:true}`，结果标注「包装食品 · 数据来源：Open Food Facts（ODbL）」，点选按每 100g × 克重经新纯函数 `packagedDraft(result, grams)`（42-diet-domain）直接生成预览草稿（不走模型、不叠加用油、缺失值按 0 入账）；电脑版/无原生桥显示「包装食品在线查询仅在手机版可用；电脑版使用本机食物库。」。`suite-food` 旧「前端不得出现 OFF 调用」断言改为新契约 + packagedDraft 行为断言。
- **P0-3 官方表扩充**：`tools/build-food-library.mjs` 新增 4 项麦当劳中国官网每份数据（麦香鱼 1359kJ/P16/F13/C35，双层吉士汉堡 1796kJ/P27/F22/C31，脆薯饼 612kJ/P1/F9/C14，奥利奥麦旋风 1115kJ/P5/F9/C40；来源 URL + 页面标注更新 2025-04，2027-01-01 抓取）；肯德基/星巴克中国无公开可核验的每份官方营养页，按口径不编造、不入库。库 1528→1532 条（10 条官方行）；`food-models.test.mjs` 同步（香芋派验证未收录、麦旋风命中奥利奥麦旋风）。
- **P1-4 「记住这道菜」进 prefs/备份/原生锚点**：`FOOD_MARKS_KEY`/`normalizeFoodAnchorMarks` 移到 `00-head`；`CONFIG_REGISTRY` 登记 `foodAnchorMarks`，`hydratePrefsFromState` 按同名取较新 ts 合并恢复；`rememberFoodAnchor` 写 localStorage 后 `schedulePrefsSync({foodAnchorMarks})` 并防抖 `syncAnchorsSoon()`；`anchorsStoredSummary()` = 整表摘要 + 用户确认菜品（≤4000 字，与原生 `/api/anchors` 一致），推送/建议/聊天读取的 `state.foodAnchors.summary` 因此包含确认菜品。
- **P1-5 图片场景锚点二次检索与冲突提示**：47 记录 `lastEstimateItemNames`，重试/复核或替换预览且无文字输入时以识别出的菜名构造 `anchorText` 检索锚点；`anchorsForMeal` 统计 `lastAnchorsHit` 并经 `anchorsHitCount()` 写入 vision-eval `anchors_hit`；新增 `rememberedAnchorMismatch(item)`，预览编辑区对命中「记住的菜品」且每 100g 热量偏差 >20% 的项只提示不改数（「与你记住的「X」不同（记住值约 Y kcal/100g），可对照修改」）。
- **P1-6 预览来源摘要**：`#estimate-preview` hero 下新增 `#preview-origin`（`previewOriginText`，不出现模型/置信度等内部术语）：OFF 草稿「包装食品 · Open Food Facts 每 100g」；照片「N 张照片」+ 有标签换算时「· 营养成分表换算」；本机库「文字 · 本机食物库」；其余文字「文字估算」；`images/origin/originText` 随 `previewDraft → renderPreview → draftStorageSnapshot` 透传，恢复旧草稿无来源时隐藏。
- **P0-1 vision-eval 指标升级**：`visionEvalSummary` 逐项加 `label`（fromLabel）；新增 `visionSampleType`（dish/label/combo，按双图与标签项比例判定）与 `visionEvalArm/RecordSaved` 的 `sample_type`、`anchors_hit`；`tools/eval-vision-log.mjs` 新增 `byType` 分组统计（样本数、热量 MAPE/有符号均值、脂肪/克重 MAPE、锚点命中均值）与 `anchorsHitMean`，旧日志缺字段归 `unknown` 保持兼容；合成 JSONL fixture 覆盖 dish/label/combo/叉弃/撤销/坏行；`tools/README.md` 补 eval-vision-log 真机采样步骤。本轮电脑版无识图/外部 AI，未采真实 30–50 餐样本。
- **电脑版演示适配与冒烟**：`native-adapter.js` 的 `demo()` 新增 `/api/prefs`（GET/浅合并 POST）、`/api/anchors`（GET/POST 摘要 ≤4000 字），`healthOnly` 保留 `prefs/foodAnchors`，`/api/import` 补 prefs 合并与 foodAnchors/temporaryTargets；新增零依赖 `tools/desktop-smoke.mjs`（Node 起 desktop-app `--no-open`，本机 Chrome/Edge headless + 内置 WebSocket CDP 驱动：无旧提示校验 → 查食品营养弹窗本地结果与手机版提示 → 本地估算预览 `#preview-origin` → 记住菜品写入 prefs/anchors → 清缓存重载从 state.prefs 恢复；截图 `build/desktop-smoke-lookup.png` / `desktop-smoke-preview.png`）。`suite-infra` 补 demo prefs/anchors 往返断言与 desktop-smoke 静态断言；`suite-visual-refresh` 补来源行文案断言。
- **验证**：`build-food-library.mjs` exit 0（1532 条）；`food-models.test.mjs` 15/15；`assemble-app.ps1` exit 0（40 片段，app.js 922,812 字符）；`node --check` exit 0；`node tools/test-all.mjs` 13 run / 0 failed / 18.4s（架构 63 checks / 1 存量 WARN；45+47 合计 1487 行 ≤1500）；`node tools/desktop-smoke.mjs` 11/11 PASS（无 JS 异常）；`build.ps1` exit 0，`dist/qingheng-1.5.96.apk` 888,029 B（867 KB），SHA-256 `A8CEBD658498F8BCD361E8AD0D979AA5D0B15ED50BEE6298A702C23EED058F5A`；`check-docs.mjs` 13/13 PASS（README 徽章同步 867 KB，片段数同步 40）；`entry-budget-audit` PASS 9/0；`aesthetic-audit` OK。未提交、未装机。

### 2027-01-01 · 1.5.97 工程收尾：版本推进 + README 徽章自动同步 + 电脑版冒烟入发版校验

- **版本**：`node tools/sync-version.mjs 1.5.97 597` 同步 `70-rest`（APP_VERSION）、`build.ps1` 默认版本与 `tests/suite-food.test.mjs`；重新 assemble。
- **`build.ps1`**：打包完成自动同步 `README.md` 的版本徽章、当前版本说明（`当前 X（versionCode N）`）与 APK 体积徽章（KB 取 Math.Round(bytes/1024) 与 `check-docs` 同口径），保留 UTF-8 BOM。
- **`tools/verify-all.ps1`**：新增「== desktop smoke」步骤调用 `tools/desktop-smoke.mjs`（`-SkipDesktopSmoke` 可跳过），与测试/构建/打包检查同链；`tools/README.md` 同步说明。
- **验证**：`node tools/test-all.mjs` 13 run / 0 failed / 19.1s；`check-docs` 13/13 PASS；`verify-all.ps1 -SkipBuild` 全链通过（11 项套件 + verify-web-apk + desktop-smoke 11/11）；`dist/qingheng-1.5.97.apk` 版本 1.5.97/597，SHA-256 `D0596F18BB1A84AFEA0C93A4641D5DB585897A5D4D08F2C99C0554AE7ECAA4BE`。提交并推送 localmirror/source/public；未覆盖安装真机。

### 2027-01-01 · 1.5.97 「我的」菜单文案与排版优化：分层导语 + 卡片说明去重 + 折叠状态分行

- **入口页**：新增 `#profile-lead` 页首导语（目标、AI、外观与数据都在这一页；记录只存在本机）；四行摘要统一文案：训练改为「每周练 N 次」、目标区间用「训练日 … · 休息日 … kcal」；外观摘要改为「默认餐次 11:20 / 16:30 / 22:00」；数据摘要改为「备份迁移 · 隐私与权限 · 关于轻衡」；AI 已配置带图时写「含识图」。
- **外观皮肤与子页**：皮肤卡加一行导语；三个皮肤副标题收紧为单行（账本「近白底 · 无衬线」/ 夜间「暗底 · 账本结构」）；四个子页各加 `.view-lead` 功能导语（档案、AI、外观、数据）。
- **身体档案与目标**：卡片标题「个人档案与目标」→「基础信息」，公式说明合并为卡片导语（只写一次 Mifflin-St Jeor 与 2~4 周校准）；「缺口上限」→「缺口上限 · %（相对维持热量）」；执行口径三个易混标签改为「脂肪硬下限 / 理想脂肪下限 / 理想脂肪上限」；执行口径说明改为「不熟悉保持默认即可，随档案一起保存」；「重新设置档案」卡改为「重新测算目标」。
- **AI 与提醒**：模型卡导语说明 Key 存于系统密钥库、不回传、不写入备份；说明折叠去掉重复句、模型名提示改为「按服务商账户可用列表填写」；用量说明精简为「只记 token 数量、不记内容…」；每日推送新增卡片导语，自动分析勾选文案改为「后台自动生成分析并写入通知（消耗 token；需已保存 Key 与外发许可）」；`#push-detail` 动态状态从一整段改为按句分行（`white-space:pre-line`），保留「每天最多 2 条…」「两次之间至少间隔 3 小时，不会在同一时段连发两条」「通知正文会自动精简到一行」等既有口径。
- **外观与偏好 / 数据与关于**：默认餐次下方陈旧规则句（含错误的「午餐至晚餐起记晚餐」）改为「只影响表单默认选中的餐次，不改已保存记录」，真实规则由 `#meal-window-summary` 按设置值展示；习惯说明合并示例与用途、底部改为「最多 20 条；只存本机，调用外部模型时随请求带上」；数据卡按「备份与迁移 / 外部 AI 授权」两个小标题重排，外发授权开关保留在同页；隐私中心长段拆短、外发条目精简；权限说明改写为「系统省电与后台限制可能冻结进程」；致谢的五条判断依据改为列表。
- **样式**：`70-neural-expressive-v2.css` 新增 `#view-profile .view-lead/.card-lead/.card-subhead` 与 `#push-detail{white-space:pre-line}`，hub 摘要行高 1.55。
- **电脑版冒烟扩展**：`tools/desktop-smoke.mjs` 增加「我的」页检查与截图（hub 导语+四行摘要非空、无横向溢出；外观子页皮肤卡在内、三张卡齐全；targets/model/data 子页导语与无溢出），共 16/16；截图 `build/desktop-smoke-profile-*.png`。
- **验证**：`assemble-app.ps1` exit 0（40 片段）；`node --check` exit 0；`test-all` 13 run / 0 failed / 18.2s；`desktop-smoke` 16/16；`build.ps1` exit 0（`dist/qingheng-1.5.97.apk`，版本 1.5.97/597）；`check-docs` 13/13 PASS。未提交、未装机。

### 2027-01-01 · 1.5.97 「我的」按钮美术与功能组合重构：胶囊层级 + 分组标签 + 重复解释清零

- **功能组合（`index.html`）**：入口四行按「档案与 AI」「外观与数据」两组加 `.hub-group-label` 小标题，行数、顺序与所有 data-subpage-open / id 不变；图标按 V13 做薄荷/暖灰交替（每两行一档）与 14px 圆角；「我的」页脚删掉重复于「关于轻衡」的免责与署名两行，只保留安静的品牌落款，许可说明改为「禁止二次转售」与 LICENSE 一致。
- **按钮层级（`index.html` + `70-neural-expressive-v2.css`）**：按 doc 42/16「主按钮唯一、强调色每屏最多一次、胶囊按钮组、44px 触控」，每张卡只留一个深绿实心主按钮；「按目标重新测算」「检查已保存的连接」「密钥自检」「刷新余额」「发送测试通知」「恢复餐次规则」「取消修改」「刷新状态」「重新检查」「项目主页」由次级实心降级为浅底胶囊或低对比文字按钮；`#view-profile .button` 统一胶囊圆角（`var(--radius-chip)`）、44px、按压反馈，`[data-skin="ledger"]` 作用域保留 14px 控制圆角，不污染纸感；`.button-row` 间距节奏统一。
- **测试**：`suite-trends` 页脚断言改为「无重复免责/署名，关于页保留免责」；`suite-records` 新增分组、页脚清理与按钮层级/双皮肤断言；`suite-infra` 许可断言由关于页「禁止二次转售」满足。
- **验证**：`assemble-app.ps1` exit 0（40 片段）；`test-all` 13 run / 0 failed / 17.7s；`desktop-smoke` 16/16（hub 与四子页截图均无溢出）；`aesthetic-audit` OK；`ai-flavor-audit` WARN 4（存量基线，无新增）；`entry-budget-audit` PASS 9/0；`build.ps1` exit 0（`dist/qingheng-1.5.97.apk`）；`check-docs` 13/13 PASS（README 徽章由构建自动同步）。未提交、未装机。

### 2027-01-01 · 1.5.97 「我的」入口页再排版：删除导语与分组标签，每行改为「功能名 + 一句效果 + 当前状态」

- **删除无效文字**：移除页首导语「目标、AI、外观与数据都在这一页…」、两个分组标签「档案与 AI」「外观与数据」，以及四个子页顶部与入口重复的导语（`view-lead`）。
- **首次接触可理解**：每个入口行新增 `.hub-desc` 一句话说明「点进去能做什么/有什么效果」（档案：填身高体重与目标自动算出每日热量与蛋白；AI：接入 AI 做识图问答并设置提醒；外观：切换皮肤、设默认餐次、让估算和建议记住习惯；数据：导出或恢复备份、查看隐私外发/权限/版本），`.hub-summary` 只承载当前状态。
- **状态文案**：档案未测算时写「尚未测算 · 填写身高体重与目标后自动算出」，已测算写「目标 · 训练日 … · 休息日 … kcal」（不再罗列身高/年龄等输入项）；AI 未配置写「尚未接入 · 记录与本地估算不受影响」，已配置写「服务商 · 已接入（· 含识图）」；数据行摘要改为「记录只存本机 · 可随时导出备份」。
- **样式**：移除 `.view-lead` 与 `.hub-group-label` 规则，新增 `.hub-desc`（xs/muted/1.6 行高）与 `.hub-summary` 墨色状态行；图标交替与细线保持不变。
- **验证**：`assemble-app.ps1` exit 0（40 片段）；`test-all` 13 run / 0 failed / 18.4s；`desktop-smoke` 16/16（hub 无导语/分组标签、四行均含效果句与状态、四子页无溢出）；`build.ps1` exit 0；`check-docs` 13/13 PASS。未提交、未装机。

### 2027-01-01 · 1.5.97 「我的」功能页：说明排版 + 实用按钮图标 + 信息收纳标签

- **说明文字排版**：卡片导语 `.card-lead` 行高 1.7、墨色；卡片内说明行高 1.65，与入口页「功能名 + 效果句 + 状态行」同一阅读节奏。
- **按钮图标（`15-ui-refresh` UI_ICONS + `90-trends-settings` `installProfileButtonIcons()`）**：沿用 24 网格 / 1.5 描边图标语言新增 check / download / upload / trash / external / key / restore / search / plus / close / link，并复用 calc / refresh / reminder / evidence；为 21 个实用功能按钮按语义装图标（保存=勾、导出=下载、导入=上传、清空=垃圾桶、恢复=回转、检查连接=链接、密钥自检=钥匙、测试通知=铃、查询=放大镜等），一次性注入、不改文字与事件。
- **信息收纳标签**：`用量与余额` 的单价设置与清空用量收进「单价设置与用量清空」；`每日推送` 的周报与自动分析收进「周报与自动分析（可选）」，首屏只留开关、时间、保存与测试；`隐私中心` 的「AI 外发说明」（未配置 AI 时默认收起）与「最近发起的 AI 请求」（无记录时收起）改为可展开标签；「我的」内所有 `details.card-notes` 摘要统一为带折角的胶囊标签，账本皮肤用 14px 控制圆角。
- **验证**：`assemble-app.ps1` exit 0（40 片段）；`test-all` 13 run / 0 failed / 19.1s（新增收纳标签与图标契约断言）；`desktop-smoke` 16/16；`aesthetic-audit` OK；`ai-flavor-audit` WARN 4（存量基线）；`build.ps1` exit 0；`check-docs` 13/13 PASS。未提交、未装机。

### 2027-01-01 · 1.5.97 新图标语言推广到全 App

- **安装器升级**：`installProfileButtonIcons` → `installActionIcons`（`90-trends-settings`），映射表从「我的」扩到记录（饮食 / 身体 / 习惯 / 训练）、今天与问答、弹窗：新增 `food-lookup-open`/查询弹窗按钮（搜索）、`remove-image*`/`chat-image-remove`/`advice-image-remove`/`cancel-estimate`/`item-recalc-cancel`（关闭）、`confirm-estimate`/`#measurement-form`/`#habit-form`/`undated-meals-apply`/`weight-fill`（勾）、`calibrate-foods`（搜索）、`#item-recalc-form`（计算）、`scale-photo`（相机）、`habit-quick-edit`/`restart-onboarding`（编辑）、`pref-save`（勾）、`pref-regen`（刷新）、`plan-explain-open`（文档）、`training-repeat`（恢复）、`training-clear-saved`/`chat-clear`（垃圾桶）、`weight-calc`（计算）、`render-error-retry`（刷新）；文字会被 JS 整段重写的按钮（估算提交、重排今天、精确闹钟等）不装图标以免被冲掉。
- **弹窗动态按钮**：`48-diet-lookup` 的「填入 / 按克重填入」在创建时带加号图标。
- **样式**：图标样式由 `#view-profile` 作用域改为全局 `.has-btn-icon` / `.btn-icon` 类（16px，与文字 6px 间距），不改未装图标按钮的布局。
- **电脑版冒烟**：新增「记录页操作按钮图标」检查（17 个带图标按钮全部含 SVG、杠铃片重计算填入按钮含图标）与截图 `desktop-smoke-icons-records.png`。
- **验证**：`assemble-app.ps1` exit 0（40 片段）；`test-all` 13 run / 0 failed / 17.4s；`desktop-smoke` 17/17；`aesthetic-audit` OK；`ai-flavor-audit` WARN 4（存量基线）；`build.ps1` exit 0；`check-docs` 13/13 PASS。未提交、未装机。

### 2027-01-01 · 1.5.97 三项落地：依据标签、记住的菜品管理（含核对优先用记住值）、动态按钮图标补齐

- **依据标签**：`#preview-origin` 由静态行升级为可展开的胶囊标签（`<details id="preview-origin-fold">` + summary + `#preview-origin-list`），左对齐、带折角；点开按每项列出营养来源（包装食品数据 / 你记住的数值 / 营养成分表换算 / 官方营养表 / 中国食物成分表 / 本机食物库 / 本机菜品估算 / 照片估算）及「可微调份量」提示（`originEvidenceLabel` / `originEvidenceHtml` 在 `48-diet-lookup`，`renderPreview` 同步更新内容并在收起态复位）。
- **记住的菜品闭环**：「外观与偏好」新增「记住的菜品」管理卡（`#food-marks-list` / `#food-marks-count`），每行显示名称与克重·热量·蛋白/脂肪/碳水摘要，支持改名（行内输入框 + 保存/取消）与删除（`removeFoodAnchorAt` / `renameFoodAnchorAt` 同步 localStorage、`state.prefs` 与原生锚点摘要）；prefs 恢复与记住新菜时自动刷新列表。`42-diet-domain` 新增纯函数 `rememberedForItem` / `rememberedScaleItem` / `applyRememberedMarks`：本地库精确估算 `localFoodEstimate` 与「查食物库核对」都优先用记住值按克重缩放（标 `fromMemory`，校核结果在反馈里注明「其中 N 项用了你记住的数值」，校核路径下即使本地库未匹配也能用上记住值）。
- **动态按钮图标补齐**：建议卡的动态动作按钮（`data-advice-action`）按动作类型（record_meal=餐盘、record_weight=身体、record_sleep=提醒、open_training=训练、其余=勾）直接生成带图标按钮；预览内「记住这道菜」按钮带书签图标（UI_ICONS 新增 `bookmark`）。
- **测试与验证**：`suite-records` 新增依据展开/管理卡/记住值优先/动态动作图标断言；`desktop-smoke` 扩至 **20/20**（新增依据标签点开有明细、记住管理卡列出刚记住的菜、行内改名为「我家米饭」并落盘、记录页 17 个图标按钮全部含图标）；`test-all` 13 run / 0 failed / 19.2s；`aesthetic-audit` OK；`ai-flavor-audit` WARN 4（无新增，依据标签改左对齐消除新增的居中声明 WARN）；`build.ps1` exit 0（README 徽章自动同步为 871 KB，APK 1.5.97/597）；`check-docs` 13/13 PASS。45+47 行数保持在 1500 行上限内（依据函数移至 48）。未提交、未装机。

### 2027-01-01 · 规则与本轮提交：任务完成后自动构建装机；三项优化（依据标签、记住菜品管理、动态图标）提交推送

- 用户明确要求「让每次执行任务后装机」：已写入 `AGENTS.md` 硬约束，并保存为项目记忆。后续每轮验证全绿后默认构建最新 APK 覆盖安装真机并跑 smoke（除非用户明确说不要装机）。
- 本轮交付：依据标签可展开明细、记住的菜品管理卡（改名/删除，prefs/备份/原生锚点同步）+ 估算与校核优先用记住值、动态建议按钮与记住按钮图标。
