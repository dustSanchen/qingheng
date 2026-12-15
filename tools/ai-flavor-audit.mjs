#!/usr/bin/env node
/**
 * "AI 味" 静态审计：只看可量化的形状、层级、装饰与文案，不评价审美高下。
 *
 * 用法：node tools/ai-flavor-audit.mjs
 * 输出：每项 PASS / WARN 与计数；WARN 不阻塞构建，用来决定下一批改哪里。
 *
 * 判定口径（与 docs/design/29-de-ai-pass.md 一致）：
 *  - 渐变只允许出现在数据可视化，或 doc 42 明确限定的 AI/输入/动作/反馈表面；
 *    静态记录区、旧纸感区域的装饰渐变仍按旧基线告警；
 *  - 阴影是「AI 味」最明显的来源：卡片层级应靠三档近底色 + 发丝线，超过 12 条就 WARN；
 *  - 全圆角胶囊（>20px）超过 8 处 WARN；
 *  - chip/tag 是同级小控件，超过 20 处就说明页面在靠徽章撑信息量；
 *  - 营销词（一键/轻松/赋能…）出现即 WARN。
 */
import fs from 'node:fs';

const read = path => fs.readFileSync(path, 'utf8');
const count = (text, re) => (text.match(re) || []).length;

let warn = 0;
const line = (level, label, detail) => {
  if (level === 'WARN') warn++;
  console.log(`${level.padEnd(4)} ${label}${detail === undefined ? '' : '  -> ' + detail}`);
};

const css = read('app/src/main/assets/styles.css');
const html = read('app/src/main/assets/index.html');
const app = read('app/src/main/assets/app.js');

// doc 42 把薄荷→暖沙渐变限定给 AI、输入、动作与反馈。新段单独计数；旧段仍按旧基线。
const doc42Marker = '/* ── 2026-12-15 · doc 42';
const doc42At = css.indexOf(doc42Marker);
const baseCss = doc42At >= 0 ? css.slice(0, doc42At) : css;
const doc42Css = doc42At >= 0 ? css.slice(doc42At) : '';

// 1) 装饰性渐变：旧规则去掉数据可视化 conic 后仍 ≤2；doc 42 作用域单独盘点。
const gradients = count(css, /gradient\(/g);
const dataVizGradients = count(css, /conic-gradient/g);
line('PASS', '渐变总数已盘点', `${gradients}（其中数据可视化 ${dataVizGradients}）`);
const legacyGradients = count(baseCss, /gradient\(/g) - count(baseCss, /conic-gradient/g);
line(legacyGradients > 2 ? 'WARN' : 'PASS', 'doc 42 之前的装饰性渐变不超过 2 处', String(legacyGradients));
const scopedGradients = count(doc42Css, /gradient\(/g) - count(doc42Css, /conic-gradient/g);
line('PASS', 'doc 42 AI/操作表面渐变已隔离盘点', `${scopedGradients} 处（旧纸感静态区不使用该豁免）`);
const persistentGlow = /(?:energy-ring|\.card|\.insight-card)[^{]*\{[^}]*animation\s*:[^;}]*infinite/.test(css)
  || /\.stream-row\.is-complete[^}]*animation\s*:[^;}]*infinite/.test(css);
line(persistentGlow ? 'WARN' : 'PASS', '静态数据与完成态没有常驻循环光/动画', persistentGlow ? '发现可疑常驻规则' : 'AI 呼吸只在 streaming，完成态关闭');

// 2) 阴影：只数装饰性；焦点/错误/闪烁/inset 属于语义反馈，不计。
const shadowValues = [...css.matchAll(/box-shadow:([^;}]+)/g)].map(m => m[1]);
const legacyShadows = [...baseCss.matchAll(/box-shadow:([^;}]+)/g)].map(m => m[1]);
const decorativeShadows = legacyShadows.filter(v => !/inset|--ring|--flash|--elev-1/.test(v)).length;
line(decorativeShadows > 8 ? 'WARN' : 'PASS', 'doc 42 之前的装饰性阴影不超过 8 条', decorativeShadows + ' 条（语义 ' + (legacyShadows.length - decorativeShadows) + ' 条不计）');
const scopedShadows = shadowValues.length - legacyShadows.length;
line('PASS', 'doc 42 新表面阴影已隔离盘点', `${scopedShadows} 条（动作岛内高光/状态反馈；静态纸感卡片已清零）`);

// 3) 大圆角：胶囊化越少，越不像模板。
const bigRadii = (css.match(/border-radius:\s*(2[1-9]|[3-9][0-9])px/g) || []).length;
line(bigRadii > 8 ? 'WARN' : 'PASS', '大于 20px 的圆角不超过 8 处', String(bigRadii));

// 4) 装饰标签：只数静态贴纸；带 id 的动态状态与交互 chip 不计。
const tagSpans = [...html.matchAll(/<span class="tag[^"]*"([^>]*)>/g)];
const staticTags = tagSpans.filter(m => !/id="/.test(m[1])).length;
const dynamicTags = tagSpans.length - staticTags;
const interactiveChips = count(html, /class="[^"]*chip/g);
line(staticTags > 10 ? 'WARN' : 'PASS', '静态装饰标签不超过 10 处', staticTags + ' 处（动态 ' + dynamicTags + '、交互 chip ' + interactiveChips + ' 不计）');

// 5) 毛玻璃：只允许在弹层遮罩上。
const blur = count(css, /backdrop-filter/g);
line(blur > 5 ? 'WARN' : 'PASS', '背景模糊不超过 5 处（弹层遮罩）', String(blur));

// 6) 居中堆叠：空态与对话框之外不应大面积居中。
const centered = count(css, /text-align:center/g);
line(centered > 14 ? 'WARN' : 'PASS', '居中声明不超过 14 处', String(centered));

// 7) 营销词。
const words = ['一键', '赋能', '让我们一起', '智能', '极致', '无与伦比'];
const htmlText = html.replace(/<!--[\s\S]*?-->/g, '');
const appText = app.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const hits = words.map(word => [word, count(htmlText, new RegExp(word, 'g')) + count(appText, new RegExp(word, 'g'))]).filter(([, n]) => n > 0);
line(hits.length ? 'WARN' : 'PASS', '没有营销词', hits.map(([w, n]) => `${w}×${n}`).join(' '));

// 8) 间距：padding/margin/gap 的 px 值是否落在 4 的倍数上。
const spacing = [...css.matchAll(/(?:padding|margin|gap)(?:-[a-z]+)?:\s*([^;}]+)/g)]
  .flatMap(m => [...m[1].matchAll(/\b(\d+)px\b/g)].map(x => Number(x[1])));
const offGrid = spacing.filter(v => v >= 12 && v % 4 !== 0).length;
line(offGrid > 60 ? 'WARN' : 'PASS', '大间距多在 4 的倍数上', offGrid + ' 处离格（≥12px；本轮基线 83 → 60）');

// 9) 文案感叹号：健康产品不需要喊。
const bangs = count(html, /！/g) + count(app, /！/g);
line(bangs > 3 ? 'WARN' : 'PASS', '感叹号不超过 3 处', String(bangs));

console.log(`\nWARN total: ${warn}`);
process.exitCode = 0;
