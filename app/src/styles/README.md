# 轻衡样式源文件

`app/src/main/assets/styles.css` 是生成物，禁止直接手改。

这里的 `*.css` 按文件名顺序由 `tools/assemble-app.ps1` 拼成单一 `styles.css` 供 WebView 加载，并与 `app/src/fragments/*.fragment.js` 拼成 `app.js` 的做法一致。保留 CSS 原有层叠顺序，因此拆源文件不改变任何选择器优先级或视觉结果。

| 顺序 | 源文件 | 负责的层 |
| --- | --- | --- |
| 00 | `00-tokens-foundation.css` | 设计令牌、根样式、基础排版与页面基底 |
| 10 | `10-components-overlays.css` | 通用输入/列表/行、弹层、对话框、选择器、无障碍与布局基础 |
| 20 | `20-motion-typography-skins.css` | 图标、动效、排版细化、可访问焦点与主题前的基础规则 |
| 30 | `30-skins-ledger-modules.css` | paper/ledger/夜间皮肤切换、账本规则、各页早期模块样式 |
| 40 | `40-shape-density-layout.css` | 形状/密度层、页眉、圆角、间距与训练/记录布局修正 |
| 50 | `50-training-and-overview.css` | 阶段补丁、训练日志/概览、五态、动效与今日页修订 |
| 60 | `60-visual-closure-v1.css` | 1.4.79 起的全站视觉收口、训练强度、账本行与纸面语言 |
| 70 | `70-neural-expressive-v2.css` | Paper × Neural Expressive 视觉刷新、训练可视化与问答/训练建议整合、RIR 选择器样式 |
| 80 | `80-diet-preview-refinements.css` | 训练热区、饮食录入降噪、确认预览/字号/紧凑度与最终覆盖层 |

## 修改方式

1. 按所属层修改 `app/src/styles/*.css`，不要改 `app/src/main/assets/styles.css`。
2. 运行 `tools\assemble-app.ps1`（会同时重建 `app.js` 与 `styles.css`）。
3. 运行 `node tools/check-architecture.mjs`：它会字节比对源文件拼接结果与 `assets/styles.css`，漂移即失败。
4. 运行全量测试与静态审计。

> 名字是层叠顺序，不是互斥的功能目录：历史覆盖规则可能存在跨模块引用。为保持零行为变化，拆分时没有重排任何规则；后续可在测试保护下逐步整理。
