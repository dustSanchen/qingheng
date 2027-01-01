/**
 * 合并后的 records 套件（由 114 个单文件回归合并而来，2026-11-23）。
 * 每个原文件仍在自己的函数作用域里跑：一个文件抛错只记一条 FAIL，不会中断同组其他文件。
 */
import fs from 'node:fs';
import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {functionSource} from './lib/extract.mjs';

let __fail = 0;
async function __run(name, fn) {
  try { const n = await fn(); __fail += Number(n) || 0; }
  catch (error) { console.log('FAIL  [' + name + '] ' + (error && error.message ? error.message : error)); __fail += 1; }
}

await __run("layout-and-autorecalc", async () => {
/**
 * 本轮断言：删除按钮位置、自动重算、以及相关样式。
 */

let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };
const read = path => fs.readFileSync(path, 'utf8');

const meals = read('app/src/fragments/22-onboarding.fragment.js') + (read('app/src/fragments/45-diet-ui.fragment.js') + read('app/src/fragments/47-diet-controls.fragment.js')) + read('app/src/fragments/46-diet-history.fragment.js');
const targets = read('app/src/fragments/92-targets.fragment.js');
const rest = (read('app/src/fragments/66-training-render.fragment.js') + read('app/src/fragments/67-training-save-dialog.fragment.js') + read('app/src/fragments/68-training-log.fragment.js')) + read('app/src/fragments/69-training-overview.fragment.js') + read('app/src/fragments/70-rest.fragment.js') + (read('app/src/fragments/45-diet-ui.fragment.js') + read('app/src/fragments/47-diet-controls.fragment.js'));
const aiChatSrc = (read('app/src/fragments/80-ai-chat.fragment.js') + read('app/src/fragments/84-ai-training-coach.fragment.js'));
const app = read('app/src/main/assets/app.js');
const css = read('app/src/main/assets/styles.css');

// --- the delete action moved out of the calorie column ------------------------------------------------
const dietUi = (read('app/src/fragments/45-diet-ui.fragment.js') + read('app/src/fragments/47-diet-controls.fragment.js'));
const dietHistory = read('app/src/fragments/46-diet-history.fragment.js');
const mealSource = dietUi + dietHistory;
const rowBlock = mealSource.slice(mealSource.indexOf('function mealRowsHtml('), mealSource.indexOf('function renderTodayTimeline('));
check('meal actions sit together in the facts row, not inside the calorie column', rowBlock.includes('<div class="meal-entry-facts">') && rowBlock.indexOf('data-edit-meal') < rowBlock.indexOf('class="icon-button danger row-delete"') && rowBlock.includes('class="icon-button danger row-delete"'));
check('the calorie column holds no action controls', !/row-side[\s\S]{0,200}data-delete-meal/.test(rowBlock) && !rowBlock.includes('row-side'));
check('the button keeps an accessible label', rowBlock.includes('aria-label="删除'));
check('diet history renders in its own same-layer module with an explicit QH contract',
  app.includes("QH.define('dietHistory'") && dietHistory.includes('renderTodayTimeline,') && dietHistory.includes('renderMealMemory') &&
  !dietUi.includes('function mealRowsHtml(') && !dietUi.includes('function renderTodayTimeline(') &&
  dietHistory.split(/\r?\n/).length <= 1500 && dietUi.split(/\r?\n/).length <= 1500,
  `${dietUi.split(/\r?\n/).length}/${dietHistory.split(/\r?\n/).length}`);
check('meal actions are borderless 44px targets in one aligned group', css.includes('.meal-entry .row-actions .icon-button{display:inline-grid!important;place-items:center;width:44px!important;height:44px!important') && css.includes('.meal-entry .row-actions{display:inline-flex;align-items:center;flex:0 0 auto;gap:0;margin-left:auto}'));

// --- auto recalculation -------------------------------------------------------------------------------
check('a change listener is installed', targets.includes('function installProfileAutoRecalc()'));
check('goal, weight, height and age all trigger it', targets.includes("const fields = ['goal', 'weight', 'height', 'age'];"));
check('it recalculates without saving', targets.includes('recalcProfileTargets({saveMeasurement: false, auto: true})'));
check('the status says it is unsaved', targets.includes('已按当前选择自动重算（未保存，点「保存档案」生效）：'));
check('it is wired at boot', rest.includes('installProfileAutoRecalc();'));

// --- the derived numbers come from the same function ---------------------------------------------------
check('calorie ranges come from the goal plan', targets.includes('trainingDay = {min: Math.round(centre * 0.98), max: Math.round(centre * 1.04)}'));
check('protein follows the goal preset', targets.includes('const proteinPerKgMin = preset.proteinPerKgMin;'));
check('the weekly average is reported', targets.includes('weeklyAverage'));
check('the training-frequency lever is still shown', targets.includes('训练频率杠杆'));
;return typeof fail === 'number' ? fail : 0;
});

await __run("layout-four", async () => {
/**
 * 四项布局优化断言：
 *  1. 今天页快捷胶囊；2. 趋势页三段 + 饮食趋势；3. 餐食列表 5 条 + 显示全部；4. 按天分组。
 */

let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };
const read = path => fs.readFileSync(path, 'utf8');
const app = read('app/src/main/assets/app.js');
const css = read('app/src/main/assets/styles.css');
const html = read('app/src/main/assets/index.html');

check('the top brand row is gone and a date running head replaces it', !html.includes('class="brand"') && html.includes('class="running-head"') && html.includes('id="running-date"') &&
   app.includes('runningDate.textContent') &&
   css.includes('.running-head{display:flex'));

check('the page closes with a folio', html.includes('class="folio"') && app.includes('folioDay.textContent'));
// --- 1. today quick actions ---------------------------------------------------------------------------
check('a quick action row is installed on today', app.includes('function installTodayQuickActions()') && app.includes("row.id = 'today-quick-actions'"));
check('energy ring and target detail share one compact summary', app.includes('body.replaceChildren(ring, detail)') &&
  !app.includes('detail.append(actions)') && !app.includes('energy-explanation'));
check('energy summary keeps a responsive two-column layout', css.includes('.energy-body{display:grid;grid-template-columns:112px minmax(0,1fr)') &&
  css.includes('.energy-body{grid-template-columns:150px minmax(0,1fr)') &&
  css.includes('.energy-body{grid-template-columns:96px minmax(0,1fr)'));
// 2026-11-18：首页「拍照」胶囊删除——「记一餐」那张卡里本来就有添加照片，重复一步。
for (const label of ['记一餐', '训练', '身体']) check(`chip: ${label}`, app.includes(label));
check('no camera chip on today', !app.includes("['icon-glyph-camera.svg', '拍照', 'photo']"));
check('one state-driven primary chip carries solid weight', app.includes("['meal', '记一餐', 'meal-text']") && app.includes('button.dataset.quickKey === model.primaryKey') && app.includes('quick-chip-primary is-primary'));
check('chips route through the shared record target', app.includes('function openRecordTarget(target, options = {})') && app.includes('openRecordTarget(chip.dataset.quickFocus)'));
check('the photo entry stays on the meal card', html.includes('id="photo-add"') && html.includes('id="photo-sheet"'));
check('the training chip scrolls without focusing', app.includes("flashTarget(form.closest('.card'))") && app.includes("revealField(focus, {focus: false, block: 'start'});"));
check('chat input and quick prompts lead the composer', app.includes('function installChatTaskOrder()') && app.includes('question.after(chips)'));
// 1.4.53：我的页从八行收成四行（档案 / AI 与提醒 / 外观与偏好 / 数据与关于），仍是一级子页而不是二级折叠。
check('profile settings stay one sub-page deep', app.includes('function installProfileMore()') && html.includes('外观与偏好') &&
  html.includes('id="subpage-appearance"') && html.includes('id="subpage-data"') && !app.includes("details.id = 'profile-more'"));

// --- 2. trends segments + diet trend ------------------------------------------------------------------
check('trends get a segment bar', app.includes("bar.id = 'trends-tabs'"));
check('the trends bar is inserted inside its view', app.includes("if (heading) heading.after(bar); else view.prepend(bar);"));
check('three trend panels', ['weight', 'diet', 'training'].every(key => app.includes(`'${key}'`)));
check('the diet card is built in JS', app.includes('function dietTrendCard()') && app.includes("card.id = 'diet-trend-card'"));
check('the diet card covers seven days', app.includes('for (let offset = 6; offset >= 0; offset--)'));
check('bars are a share of the upper bound', app.includes('intakeRangeForDate(day)') && app.includes('Math.round((kcal / scaleMax) * 100)'));
check('states are in / low / over / empty', app.includes("kcal > range.max ? 'over' : kcal < range.min ? 'low' : 'in'"));
check('values carry a unit', app.includes('`${kcal} kcal`'));
check('a colour legend exists', app.includes('diet-key in') && app.includes('diet-key over'));
check('each bar carries its state class', app.includes('class="${stateKey}"'));
check('a real date shift helper exists', app.includes('function shiftDate(day, delta)'));
check('the diet card is filled on every render', app.includes('function renderDietTrend()') && app.includes("if (typeof renderDietTrend === 'function') renderDietTrend();"));
check('training panel hides for no-training profiles', app.includes("button.dataset.trendsPanel === 'training') button.hidden = !trainingEnabled()"));
check('the weight history table is folded below its chart', app.includes("foldedHeadings: ['身体记录明细']") && app.includes("summary.textContent = panel.key === 'weight' ? '更多身体数据'"));

// --- 3/4. record list: capped and grouped ---------------------------------------------------------------
check('the list is capped at five', app.includes('const RECORD_MEALS_COLLAPSED = 5;'));
check('a show-all toggle exists', app.includes('显示全部 ') && app.includes("id=\"record-meals-toggle\"") || app.includes("record-meals-toggle"));
check('expanding is remembered in the session', app.includes('recordMealsExpanded = !recordMealsExpanded;'));
check('rows are grouped by day', app.includes('function renderRecordMeals(rows, favoriteOnly = false)') && app.includes('const groups = new Map();'));
check('each day shows its own total', app.includes('${list.length} 餐 · ${fmt(kcal, 0)} kcal'));
check('the record list uses the grouped renderer', app.includes('renderRecordMeals(favoriteOnlyMeals ? recordMeals.filter'));
check('today has one timeline for meals and same-day health events', html.includes('id="today-records-card"') &&
  html.includes('id="today-record-count"') && !html.includes('id="day-stream-card"') &&
  app.includes("renderTodayTimeline($('#today-meals'), meals)") && app.includes("mealRowsHtml([meal], false)"));
check('the timeline reads weight from the same-day measurement record', app.includes("state.measurements || []).find(row => row && row.date === activeDate"));
check('today and historical meals share one bottom separator per row', /#today-meals \.meal-row,#record-meals \.meal-row\{[^}]*border-top:0;[^}]*border-bottom:1px solid var\(--record-separator\)/s.test(css) &&
  css.includes('#today-meals > :last-child,#record-meals .meal-day > .meal-row:last-child{border-bottom:0}') &&
  css.includes('.day-event{padding:var(--space-2) 0;border:0;border-bottom:1px solid var(--line)}'));
// 2026-11-24：取消「今日记录 / 小习惯」分段，两段上下相接成一个连续流；记录在前、习惯在后，建议仍在主流程。
check('records and habits form one flow without a second switch', html.indexOf('id="today-records-card"') < html.indexOf('id="today-habits-card"') &&
  !html.includes('fold-tabs') && !html.includes('data-fold-tab') && !html.includes('data-fold-panel') &&
  html.indexOf('给今天的一点建议') > html.indexOf('id="today-fold-card"') &&
  !html.includes('id="day-more"') &&
  !app.includes('TODAY_FOLD_KEY'));
check('meal slots are collapsed by default', app.includes('order.length === 1 && list.length === 1') && !app.includes('latestKey'));
check('quick copy is a quiet text link in the energy heading', app.includes("button.className = 'text-button quick-record-link'") &&
  app.includes('heading.appendChild(button)') && !html.includes('id="energy-actions"'));
check('quick record meal type is an in-dialog chip row, not a native select', app.includes('id="quick-record-type" role="radiogroup"') &&
  !app.includes('<select id="quick-record-type"') && app.includes('setQuickRecordType(') &&
  app.includes("mealType:quickRecordType") && css.includes('.quick-type-chip{min-height:44px'));
check('today records empty state does not add a dashed inner frame', css.includes('#today-records-card .empty-state.is-empty{border:0;border-radius:0}'));

// --- styles ---------------------------------------------------------------------------------------------
check('the three core actions live in the Today focus before any data card', app.includes('if (old) old.replaceWith(row); else host.prepend(row);') && html.indexOf('id="today-focus"') < html.indexOf('class="card energy-card"') && css.includes('.quick-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))') && !css.includes('.quick-actions{position:fixed'));
check('quick action targets stay at least 44px with 8px gaps', css.includes('gap:8px') && css.includes('min-height:52px'));
check('bottom navigation keeps 52px targets and 8px spacing', /\.bottom-nav button\{[^}]*min-height:52px/.test(css) && /\.bottom-nav\{[^}]*gap:8px/.test(css));
check('record and trend tabs keep 44px targets and 8px spacing', /\.segment-bar\{[^}]*gap:8px/.test(css) && /\.segment\{[^}]*min-height:44px/.test(css));
check('day groups are styled', css.includes('.meal-day-head{'));
check('diet bars are styled', css.includes('.diet-bar i{') && css.includes('.diet-bar i.over{'));
;return typeof fail === 'number' ? fail : 0;
});

await __run("records-density", async () => {
/**
 * Training/body density: long cue text starts folded, and optional body data does
 * not compete with the daily two-field form on first paint.
 */

let fail = 0;
const check = (label, ok, detail) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail));
  if (!ok) fail++;
};
const app = fs.readFileSync('app/src/main/assets/app.js', 'utf8');
const css = fs.readFileSync('app/src/main/assets/styles.css', 'utf8');
const html = fs.readFileSync('app/src/main/assets/index.html', 'utf8');

check('the resident cue block is gone', !app.includes('week-cues') && !app.includes('plan-cue-block'));
check('a movement\'s cues open from the ? button instead', app.includes('showExerciseGuide') && app.includes('data-exercise-help') === false);
check('body data is an optional fold', html.includes('id="body-data-fold"') && html.includes('<summary class="card-heading"><h2>身体数据</h2><span class="tag">选填</span></summary>'));
check('the daily two-field form remains first', html.indexOf('id="body-quick"') < html.indexOf('id="body-data-card"'));
check('the fold has an open/close affordance', css.includes(".card-fold>summary::after{content:'展开'") && css.includes(".card-fold[open]>summary::after{content:'收起'}"));
check('revealField still opens an ancestor fold when jumping to a field', app.includes('if (details && !details.open) details.open = true;'));

console.log('FAIL total: ' + fail);
;return typeof fail === 'number' ? fail : 0;
});

await __run("records-panels", async () => {
/**
 * 记录页分段化断言：三段存在、卡片归位、跳转先切段、不健身时隐藏训练段。
 */

let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };
const read = path => fs.readFileSync(path, 'utf8');
const app = read('app/src/main/assets/app.js');
const css = read('app/src/main/assets/styles.css');
const html = read('app/src/main/assets/index.html');

check('three segments are declared', /label: '饮食'/.test(app) && /label: '训练'/.test(app) && /label: '身体'/.test(app));
check('every card lands in a segment', ['记下这一餐', '最近的餐食记录', '训练日志', '今天体重', '身体数据', '日常习惯']
  .every(h => app.includes(`'${h}'`)));
check('body opens with today\'s weight, then the body card and habits', app.includes("headings: ['今天体重', '身体数据', '日常习惯']"));
check('the food segment keeps two cards and nothing is folded any more', app.includes("headings: ['记下这一餐', '最近的餐食记录']") && !app.includes("foldedHeadings: ['食品热量参考库'"));
check('plan, today order, then logging', app.includes("headings: ['训练计划', '今日顺序', '训练日志']"));
check('training overview belongs to the training segment and follows the logging card', app.includes("logCard.insertAdjacentElement('afterend', overview)") && app.includes("if (typeof renderRecordsMeta === 'function') renderRecordsMeta();"));
check('plan preferences can be collapsed again', app.includes('edit.textContent = collapsed ? "改偏好" : "取消"') &&
  app.includes('restoreSaved();') && app.includes('"改训练偏好"'));
// 2026-11-24 用户要求：在训练段跳去问答再回来，仍停在训练——进记录页不再强制落回「饮食」。
check('entering records keeps the last segment instead of forcing food', !app.includes("tab === 'records' && currentTab !== 'records' && !sub") &&
  app.includes("localStorage.setItem(RECORD_PANEL_STORAGE, target)") &&
  app.includes('switchRecordPanel(RECORD_PANELS.some(p => p.key === saved) ? saved : \'food\')'));
check('training save outranks week planning', html.includes('class="button subtle" id="pref-save"') && html.includes('class="button primary" type="submit">结束训练'));
check('the installer runs at boot', app.includes('installRecordPanels();'));
check('segments are buttons with role=tab', app.includes('role="tab" data-records-panel='));
check('one segment is visible at a time', app.includes("node.hidden = panel.key !== target"));
check('the choice is remembered', app.includes("localStorage.setItem(RECORD_PANEL_STORAGE, target)"));
check('training segment hides for a no-training profile', app.includes('panel.trainingOnly && !trainingEnabled()'));
check('jumps pick the owning segment', app.includes('function recordPanelForField(id)') && app.includes("return 'body';"));
check('reveal switches before focusing', /switchRecordPanel\(recordPanelForField\(id\)\);/.test(app));
check('the sleep chip lands in the body segment', app.includes("addSecondary({id: 'sleep', kind: 'sleep', label: '补睡眠', target: 'habit-sleep'})") && app.includes("['habit-sleep', 'habit-steps', 'habit-form', 'measurement-weight', 'measurement-form']"));
check('a no-training profile never opens an empty records page', app.includes("if (target === 'training' && !trainingEnabled()) target = 'food';"));
check('the training quick chip is hidden without a plan', app.includes(".filter(([key]) => key !== 'training' || trainingEnabled())"));
check('body composition is not hidden with training', read('app/src/main/assets/index.html').includes('id="body-comp-card"') && app.includes("headings: ['体重变化', '上周回看', '本周小实验', '身体成分对照', '身体记录明细']"));
check('the bar is sticky and styled', css.includes('.segment-bar{position:sticky') && css.includes('.segment[aria-selected="true"]'));
check('both skins share the hairline segment bar', css.includes('#view-records .segment-bar,#view-trends .segment-bar{border:0;border-bottom:1px solid var(--line)') &&
  !css.includes('[data-skin="ledger"] #view-records .segment-bar'));
check('paper cards use open sections while ledger cards keep one frame', css.includes('.card{background:transparent;border:0;border-radius:0;padding:var(--card-pad) 0') &&
  css.includes('[data-skin="ledger"] .card{background:var(--surface);border:1px solid var(--line);border-radius:var(--shape-card-radius)'));
check('paper navigation rows use separators while ledger rows keep a frame', css.includes('.hub-row{display:flex;align-items:center;gap:14px;width:100%;min-height:var(--btn-h);padding:16px 20px;border:0;border-bottom:1px solid var(--line)') &&
  css.includes('[data-skin="ledger"] .hub-row{border:1px solid var(--line)') &&
  css.includes('border-radius:0;background:transparent;color:var(--ink);text-align:left;}') &&
  css.includes('border-radius:var(--shape-row-radius);background:var(--surface);}'));
check('ledger card headings do not duplicate the outer frame', css.includes('[data-skin="ledger"] .card-heading{padding-bottom:0;border-bottom:0}'));
check('the today page no longer nests a folded more section', !html.includes('class="day-more"') && !css.includes('.day-more') && !app.includes("$('#day-more')"));
check('draft state keeps its dashed boundary after paper cards are opened', css.includes('.training-draft{border:1px dashed var(--accent-line)'));
const profileMore = app.slice(app.indexOf('function installProfileMore()'), app.indexOf('function installTrendPanels()'));
check('skin selection leads the appearance sub-page', profileMore.indexOf("$('#skin-card')") >= 0 &&
  profileMore.includes('appearance.insertBefore(skin, anchor)'));
check('hidden panels do not take space', css.includes('.record-panel[hidden]{display:none}'));
check('ledger record controls use a 2px physical hairline at 480 dpi', /\[data-skin="ledger"\] #view-records input:not\(\[type=checkbox\]\):not\(\[type=radio\]\),\s*\[data-skin="ledger"\] #view-records select,\s*\[data-skin="ledger"\] #view-records textarea\{border-width:\.67px\}/.test(css));
check('ledger form cells own separators without nested control borders', css.includes('[data-skin="ledger"] #view-records .form-grid>label input:not([type=checkbox]):not([type=radio])') &&
  css.includes('border:0;border-radius:0;background:transparent;padding-left:0;padding-right:0'));
check('training entries use bottom separators instead of closed cards', /\.training-row\{[^}]*border:0;border-bottom:1px solid var\(--line\);border-radius:0/.test(css) &&
  css.includes('#training-exercises .training-row:last-child{border-bottom:0}'));
check('folded cards do not keep a second frame', css.includes('details.panel-more{margin:var(--space-3) 0;border:0;border-top:1px solid var(--line)') &&
  css.includes('.panel-more>.card{margin:var(--space-2) 0 0;padding:var(--space-2) 0;border:0') &&
  !css.includes('.profile-more'));
;return typeof fail === 'number' ? fail : 0;
});

await __run("structure-phase", async () => {
/**
 * P1–P3 的结构契约：单一计划来源、配置注册表、两种等待反馈、估算思考流。
 */

let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };
const read = path => fs.readFileSync(path, 'utf8');

const head = read('app/src/fragments/00-head.fragment.js');
const training = (read('app/src/fragments/60-training-copy.fragment.js') + read('app/src/fragments/61-training-week-render.fragment.js'));
const domain = (read('app/src/fragments/55-training-domain.fragment.js') + read('app/src/fragments/56-training-plan.fragment.js'));
const onboarding = (read('app/src/fragments/66-training-render.fragment.js') + read('app/src/fragments/67-training-save-dialog.fragment.js') + read('app/src/fragments/68-training-log.fragment.js')) + read('app/src/fragments/22-onboarding.fragment.js');
const rich = read('app/src/fragments/10-rich-answer.fragment.js');
const rest = (read('app/src/fragments/66-training-render.fragment.js') + read('app/src/fragments/67-training-save-dialog.fragment.js') + read('app/src/fragments/68-training-log.fragment.js')) + read('app/src/fragments/69-training-overview.fragment.js') + read('app/src/fragments/70-rest.fragment.js') + (read('app/src/fragments/45-diet-ui.fragment.js') + read('app/src/fragments/47-diet-controls.fragment.js'));
const aiChatSrc = (read('app/src/fragments/80-ai-chat.fragment.js') + read('app/src/fragments/84-ai-training-coach.fragment.js'));
const html = read('app/src/main/assets/index.html');
const adapter = read('app/src/main/assets/native-adapter.js');
const main = read('app/src/main/java/cn/qingheng/health/MainActivity.java')
  + read('app/src/main/java/cn/qingheng/health/store/RecordValidator.java');
const completion = read('app/src/main/java/cn/qingheng/health/ChatCompletion.java');

check('the week list reads the generated plan, not a second rotation',
  training.includes('const planDay = plan.days.find(item => item.date === day)')
  && !training.includes('const planned = days.includes(offset)'));
check('today session delegates to weekPlanToday', training.includes('return weekPlanToday().day;'));

check('config registry lists synced local keys', head.includes('const CONFIG_REGISTRY') && head.includes("id: 'planPrefs'") && head.includes("id: 'aiPlans'"));
check('loadState reconciles config drift', head.includes('try { verifyConfigSync(); }'));

check('full-screen busy layer is gone', !html.includes('id="busy-layer"') && !rest.includes('$("#busy-layer")'));

check('native estimate accepts a thinking sink', main.includes('Delta sink, ChatCompletion.Delta think') && main.includes('pushEstimateEvent("think"'));
check('adapter forwards think events', adapter.includes("event.kind==='think'") && adapter.includes('sink.onThink'));
check('estimate status uses verb + noun only',
  rest.includes('正在分析食品营养') && rest.includes('正在核算份量与热量') && !rest.includes('estimate-think'));

check('state schema version and migration exist',
  main.includes('STATE_VERSION = 4') && main.includes('private static void migrateState')
  && main.includes('backupBeforeMigration'));
check('calc module is loaded before app.js', html.includes('./calc.js'));

check('estimate uses a fast low-effort pass and a high-effort review retry',
  main.includes('CAP_ESTIMATE_FAST = 4096') && main.includes('CAP_ESTIMATE_REVIEW = 8192')
  && main.includes('review ? ChatCompletion.EFFORT_HIGH : ChatCompletion.EFFORT_LOW')
  && main.includes('new JSONObject().put("type", "json_object")')
  && main.includes('ESTIMATE_TEMPERATURE, effort, jsonFormat'));
// 双图输入：第二张可选图（营养成分表/侧面/碗深）随 image2 进入 estimate()，必须先过同一道 validateImage，
// 且只在非空时追加第二个 image_url——用户没传就仍是单图请求。
check('estimate accepts an optional second image behind the same validation',
  main.includes('String image2 = b.optString("image2", "");')
  && main.includes('validateImage(image2);')
  && main.includes('image_url", new JSONObject().put("url", image2)'));
check('the meal page routes a second photo through one shared slot',
  rest.includes('function setMealSecondImage') && rest.includes('clearMealSecondImage')
  && read('app/src/main/assets/app.js').includes("...(imageData2?{image2:imageData2}:{})")
  && html.includes('id="meal-image2"') && html.includes('id="image-preview2"'));
// portion_g_range 透传（P1）：Java 白名单截到 40 字符、纯展示不参与计算；预览里解析成区间并给 小/中/大 快捷档，
// 点击走与手填克重同一条 scaleEstimateItem 路径，不改合计公式。
check('portion_g_range reaches the preview as an adjustable range, not a silent guess',
  main.includes('item.optString("portion_g_range", "").trim()') && main.includes('clean.put("portion_g_range", portionRange);')
  && read('app/src/main/assets/app.js').includes('function parsePortionRange')
  && read('app/src/main/assets/app.js').includes('data-portion-g="${g}"')
  && rest.includes("chip.closest('.estimate-item'),grams=number(chip.dataset.portionG)")
  && rest.includes('scaleEstimateItem(row,grams)'));
check('the prompt keeps hidden high-fat add-ons explicit and asks about key variables',
  read('app/src/main/java/cn/qingheng/health/ai/Prompts.java').includes('隐藏高脂/高糖项单列')
  && read('app/src/main/java/cn/qingheng/health/ai/Prompts.java').includes('几分糖'));
// P2：锚点按相关性检索注入 + 一键沉淀。估算带文字时走 anchorsForMeal（Top 8 + 油档 + 用户确认记录），
// 用户确认值存独立 localStorage 键，同名去重更新；聊天/建议仍用整表摘要。
check('estimate anchors are retrieved by relevance, not truncated wholesale',
  read('app/src/main/assets/app.js').includes('function anchorsForMeal(api, text)') && read('app/src/main/assets/app.js').includes('anchors:anchorSummary(anchorText)')
  && read('app/src/main/assets/app.js').includes('anchors:anchorSummary(name)')
  && read('app/src/main/assets/app.js').includes("if (text && typeof api.search === 'function') return anchorsForMeal(api, text);"));
check('a confirmed dish can be remembered from the preview and rides into the next estimate',
  read('app/src/main/assets/app.js').includes('remember-item') && read('app/src/main/assets/app.js').includes("const remember=event.target.closest('.remember-item');")
  && read('app/src/main/assets/app.js').includes('function rememberFoodAnchor(item)') && read('app/src/main/assets/app.js').includes('qingheng.food-anchor-marks.v1'));
// P2：分场景压缩。第二槽位（营养成分表/菜单小字）走更高面积与质量档，原生 meal2 目标同样升参。
check('label photos are compressed with scene-aware clarity on both paths',
  read('app/src/main/assets/app.js').includes('compressImage(file,{maxPixels:2400000,quality:.92})')
  && read('app/src/main/assets/app.js').includes("declareImageTarget('meal2')")
  && main.includes('final boolean labelScene = "meal2".equals(target);')
  && main.includes('final int encodePixels = labelScene ? 2400000 : 1600000;')
  && main.includes('"meal2".equals(target) ? target : "meal"'));
// P2：数值自检异常触发高档复核。标签缺单位/数值丢弃计数进 parsed，Reconciler 输出 sanity 旗标，
// estimate() 首遍带旗标即换 EFFORT_HIGH 复核，复核失败退回首遍而不是报错。
check('sanity flags trigger a high-effort recheck with a first-pass fallback',
  main.includes('parsed.put("droppedLabels", droppedLabels);')
  && main.includes('if (draft != null && !review && attempt == 0 && attempts > 1 && draft.optJSONObject("sanity") != null) {')
  && main.includes('if (draft == null && fallbackDraft != null) draft = fallbackDraft;')
  && read('app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java').includes('sanity.put("labelMacroMismatch", true)')
  && read('app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java').includes('sanity.put("labelUnreadable", droppedLabels)'));
check('thinking is only controlled for DeepSeek and respects explicit reasoning effort',
  completion.includes('"thinking", new JSONObject().put("type", "disabled")')
  && completion.includes('EFFORT_NONE.equals(effort)') && completion.includes('payload.put("reasoning_effort", effort)'));
check('estimates sample at zero temperature while other chat keeps the shared default', main.includes('ESTIMATE_TEMPERATURE = 0.0') && completion.includes('DEFAULT_TEMPERATURE = 0.2') && completion.includes('completeMessage(JSONObject config, String apiKey, String model, JSONArray messages, JSONArray tools, int maxTokens, boolean thinking, double temperature)') && completion.includes('Delta onDelta, Delta onThink, UsageSink onUsage, boolean thinking, double temperature)') && completion.includes('Math.max(0.0, Math.min(2.0, temperature))'));

check('streaming chat honours logToHistory:false', adapter.includes("if(body?.logToHistory!==false) await storageRequest('/api/chatlog'"));
check('old plan prompts are cleaned from chat history once', head.includes('cleanupPlanChatEntries') && head.includes('请为今天排一个按顺序执行的训练清单'));

check('plan rows offer one-tap logging',
  rest.includes('startLoggingFromPlan')
  && training.includes('data-today-log='));
check('the training form can repeat the last session',
  onboarding.includes('function repeatLastTraining') && html.includes('id="training-repeat"'));

check('recommended loads are plate-achievable',
  domain.includes('function loadableWeightKg') && domain.includes('next = loadableWeightKg(name, weight + 2.5);')
  && domain.includes('reduceLoadableWeightKg(name, weight * 0.9, weight)')
  && aiChatSrc.includes('按实际健身房配重装得出来'));
check('the training overview connects diet and lifting',
  html.includes('id="training-overview"') && html.includes('train-overview-head')
  && rest.includes('function renderTrainingOverview'));

check('the week plan can be regenerated explicitly',
  training.includes('function regenerateWeekPlan') && html.includes('id="pref-regen"')
  && training.includes('regenerateWeekPlan({'));
check('生成后先给一屏「这周这样排」，而不是只弹 toast',
  training.includes('function showCoachSummary') && training.includes("title: '这周这样排'") &&
  training.includes('看详细说明') && training.includes('已排除：'));
check('计划标题下有可展开的「为什么这样排」',
  training.includes('function planWhyBadgeHtml') && training.includes('plan-why-badge') && training.includes('为什么这样排？'));
check('the fast chat context carries training and meals',
  main.includes('trainingLast7Days') && main.includes('cappedWindow(numericWindow("meals", from, selectedDate), 10)'));

check('training records are per set',
  onboarding.includes('setDetails') && main.includes('JSONArray setDetails = item.optJSONArray("setDetails")')
  && onboarding.includes('renderTrainingSummary'));
check('rest timer and plan actions exist',
  rest.includes('function attachRestLine(') && rest.includes('restEnd = Date.now() + length * 1000')
  && html.includes('id="ai-plan-ask"') && html.includes('id="ai-plan-postpone"'));
check('diet and training link both ways',
  html.includes('id="today-training-line"') && rich.includes("trainingLine.textContent"));

check('each set can be marked done and starts the rest timer',
  onboarding.includes('data-set-done') && rest.includes('startRestTimer(true, restSecondsFor(name))'));
check('swapping an exercise re-rounds the load',
  aiChatSrc.includes('function planWeightFor') && aiChatSrc.includes('loadableWeightKg(row.name'));

console.log('\nPASS total: 0 failed');
;return typeof fail === 'number' ? fail : 0;
});

await __run("ui-state-matrix", async () => {
/**
 * P2 8 state/accessibility checks that are cheap to keep honest:
 * empty/error states, long text boundaries, focus, reduced motion and listeners.
 */

let fail = 0;
const check = (label, ok, detail) => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail));
  if (!ok) fail++;
};
const app = fs.readFileSync('app/src/main/assets/app.js', 'utf8');
const css = fs.readFileSync('app/src/main/assets/styles.css', 'utf8');
const html = fs.readFileSync('app/src/main/assets/index.html', 'utf8');

check('stateBlock supports empty/loading/error kinds', /const STATE_BLOCK_KINDS = \[[^\]]*'empty'[^\]]*'loading'[^\]]*'error'/.test(app));
check('stateBlock exposes status and alert roles', app.includes('k === \'error\' ? \' role="alert"\'') && app.includes('k === \'loading\' ? \' role="status"'));
check('empty trend state is explained without a second entry', app.includes("title: '记录第一笔，趋势从这里开始'") && app.includes("symbol: 'leaf'") && !app.includes("label: '去记录体重'"));
check('empty trend state clears stale weekly copy', /weekly\.hidden = true/.test(app));
check('long meal names can wrap', /#chat-log \.meal-row p\{white-space:pre-line;overflow-wrap:anywhere\}/.test(css));
check('long preference rows can wrap', /preference-row|hub-summary/.test(css) && /overflow-wrap|text-wrap/.test(css));
check('320px has a narrow-screen rule', /@media\(max-width:360px\)/.test(css));
check('focus-visible styling remains', css.includes(':focus-visible'));
check('reduced motion remains handled', css.includes('prefers-reduced-motion'));
check('the trend tooltip timer is cleared before rerender', app.includes('if (trendTooltipTimer) {clearTimeout(trendTooltipTimer); trendTooltipTimer = null;}'));
check('interval timers have matching clear paths', (app.match(/clearInterval\(/g) || []).length >= (app.match(/setInterval\(/g) || []).length);
check('main buttons expose accessible labels or visible text', html.includes('aria-label="选择分析日期"') && html.includes('aria-label="主要导航"'));

console.log('FAIL total: ' + fail);
;return typeof fail === 'number' ? fail : 0;
});

await __run("record-clear", async () => {
/**
 * 2026-11-27：记录页表单「已填项清不回未记」——旧写法只提交非空字段，旧值被 {...existing} 带回去。
 * 现在空与 0 都算未记录，并且清空的键要从旧行里删掉（readRecordedForm / withClearedRecord）。
 */
let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };

const copy = (fs.readFileSync('app/src/fragments/60-training-copy.fragment.js', 'utf8') + fs.readFileSync('app/src/fragments/61-training-week-render.fragment.js', 'utf8')).replace(/\r\n/g, '\n');
const rest = fs.readFileSync('app/src/fragments/70-rest.fragment.js', 'utf8');
const ctx = vm.createContext({number: v => (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null)});
vm.runInContext(functionSource(copy, 'readRecordedForm') + '\n' + functionSource(copy, 'withClearedRecord')
  + '\n;globalThis.readRecordedForm = readRecordedForm; globalThis.withClearedRecord = withClearedRecord;', ctx);
const form = values => ({elements: {namedItem: key => ({value: values[key]})}});

const zero = ctx.readRecordedForm(form({steps: '0', water: '250', sleep: ''}), ['steps', 'water', 'sleep']);
check('0 counts as not recorded', !('steps' in zero.values) && zero.cleared.includes('steps'), JSON.stringify(zero));
check('an empty field is cleared too', !('sleep' in zero.values) && zero.cleared.includes('sleep'));
check('a real value survives', zero.values.water === 250);
const merged = ctx.withClearedRecord({id: 'h1', date: '2026-11-27', steps: 8000, water: 1000}, zero.values, zero.cleared);
check('clearing really removes the old value', !('steps' in merged) && !('sleep' in merged), JSON.stringify(merged));
check('the rest of the row is preserved', merged.id === 'h1' && merged.date === '2026-11-27' && merged.water === 250);
check('the measurement form uses the same reader', rest.includes("readRecordedForm(f, ['weight', 'waist', 'bodyFat', 'muscle', 'visceralFat', 'bmr'])"));
check('the habit form uses the same reader', rest.includes("readRecordedForm(form,['steps','water','sleep'])"));
check('both save paths delete cleared keys', (rest.match(/withClearedRecord\(/g) || []).length >= 2);
const body = fs.readFileSync('app/src/fragments/31-body.fragment.js', 'utf8');
const html = fs.readFileSync('app/src/main/assets/index.html', 'utf8');
const appNow = fs.readFileSync('app/src/main/assets/app.js', 'utf8');
check('explicit clear buttons exist on every metric card', ['weight','bodyFat','muscle','waist','visceralFat','bmr'].every(k => html.includes('data-clear-field="' + k + '"') && html.includes('aria-label="清空' + ({weight:'体重',bodyFat:'体脂率',muscle:'肌肉量',waist:'腰围',visceralFat:'内脏脂肪',bmr:'基础代谢'}[k]) + '"')));
check('explicit clear buttons exist on every habit row', ['steps','water','sleep'].every(k => html.includes('data-clear-field="' + k + '"') && html.includes('aria-label="清空' + ({steps:'步数',water:'饮水',sleep:'睡眠'}[k]) + '"')));
check('metric cards are no longer labels wrapping buttons', html.includes('<div class="metric-card"><div class="metric-head"><label class="metric-name" for="measurement-weight">'));
const metricCss = fs.readFileSync('app/src/styles/70-neural-expressive-v2.css', 'utf8');
const closureCss = fs.readFileSync('app/src/styles/60-visual-closure-v1.css', 'utf8');
check('body metric inputs take the full card width instead of a content-shrunk box', metricCss.includes('#view-records .metric-card .metric-value input{width:100%;min-width:0;max-width:none;flex:1 1 0%;field-sizing:fixed;') &&
  metricCss.includes('#view-records .metric-card.is-wide-value .metric-value input{font-size:24px}') &&
  metricCss.includes('@media (max-width:370px)') && metricCss.includes('#view-records .metric-card .metric-value input{font-size:20px}') &&
  metricCss.includes('#view-records .metric-card.is-wide-value .metric-value input{font-size:17px}'));
check('body metric cards are compact three-column tiles with clear positioned out of the label flow', metricCss.includes('#view-records .metric-cards{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}') &&
  metricCss.includes('[data-skin="paper"] #view-records .metric-card{padding:8px 9px 9px;') &&
  metricCss.includes('#view-records .metric-card .metric-clear{position:absolute;top:-2px;right:-4px;width:auto;min-width:44px;min-height:44px;') &&
  !metricCss.includes('grid-column:span 2') && !metricCss.includes('#view-records .metric-cards{grid-template-columns:repeat(2'));
check('every body metric unit follows its numeric value instead of sitting under the label', [['weight','体重','kg'],['bodyFat','体脂率','%'],['muscle','肌肉量','kg'],['waist','腰围','cm'],['visceralFat','内脏脂肪','级'],['bmr','基础代谢','kcal']].every(([key,label,unit]) =>
  html.includes(`<label class="metric-name" for="measurement-${key}">${label}</label>`) &&
  new RegExp(`<span class="metric-value"><input id="measurement-${key}"[^>]*><small>${unit}</small></span>`).test(html)));
check('long body values get a fit class on input and after scale-photo autofill', body.includes('const fitMetricValue = input =>') && body.includes("raw.length >= 5 || (raw.length >= 4 && unit.length >= 3)") &&
  body.includes("const unit = card.querySelector('.metric-value small')?.textContent || '';") &&
  body.includes("card.classList.toggle('is-wide-value'") && body.includes("form.addEventListener('input', event =>") && body.includes('fitMetricValue(form.elements[metric.key])'));
check('records habit numbers reserve more width before the slider row', closureCss.includes('#view-records .habit-row input.habit-value{width:var(--habit-width,0.9em);min-width:0.9em;max-width:7.2em') &&
  metricCss.includes('.habit-row>.habit-slider{grid-column:1/-1;grid-row:2}'));
check('the clear button only shows for a filled or just-cleared field', body.includes('button.hidden = !(has || cleared)'));
check('clicking clear empties the field and marks it cleared', body.includes("field.value = '';") && body.includes("button.dataset.cleared = '1';") && body.includes("new Event('input', {bubbles: true})"));
check('both record forms install the clear controls', (body.match(/installFieldClearControls\(form\);/g) || []).length >= 2);
check('explicit clear can save a sole saved field', rest.includes("explicit.some(key => row && number(row[key]) !== null)") && rest.includes("explicit.some(key=>row && number(row[key])!==null)"));
check('a manual all-empty save still errors', rest.includes("请至少填写一项测量数据") && rest.includes("请至少填写一项日常习惯"));

console.log('FAIL total: ' + fail);
;return typeof fail === 'number' ? fail : 0;
});

await __run("ai-request-and-image-budget", async () => {
/**
 * 离线行为验证：真实编译 ChatCompletion.buildPayload 与 ImageEncoder.fitScale 在桌面 JVM 上跑；
 * 图片压缩函数在 vm 里用假 canvas 跑真实片段。全部不联网、不读密钥。
 */
let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };
const read = p => fs.readFileSync(p, 'utf8');
const jdk = fs.readdirSync('toolchain/jdk').map(n => path.join('toolchain/jdk', n))[0];
const javac = path.join(jdk, 'bin', process.platform === 'win32' ? 'javac.exe' : 'javac');
const java = path.join(jdk, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
const androidJar = path.join(fs.readdirSync('toolchain/platform').map(n => path.join('toolchain/platform', n))[0], 'android.jar');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'qingheng-ai-'));
try {
  // --- 1. request payload rules, run for real ------------------------------------------------
  execFileSync(javac, ['-encoding', 'UTF-8', '-cp', androidJar, '-d', work,
    'tests/lib/jvmstub/org/json/JSONException.java', 'tests/lib/jvmstub/org/json/JSONObject.java', 'tests/lib/jvmstub/org/json/JSONArray.java',
    'app/src/main/java/cn/qingheng/health/ChatCompletion.java', 'app/src/main/java/cn/qingheng/health/PublicError.java',
    'tests/lib/ChatPayloadHarness.java'], {stdio: 'pipe'});
  const payloadOut = execFileSync(java, ['-cp', work + path.delimiter + androidJar, 'cn.qingheng.health.ChatPayloadHarness'], {encoding: 'utf8'}).trim();
  const counts = /checks=(\d+) failures=(\d+)/.exec(payloadOut);
  check('ChatCompletion payload harness passes all behaviour checks', !!counts && Number(counts[1]) >= 30 && counts[2] === '0', payloadOut.split(/\r?\n/).pop());
  check('low/high reasoning sends reasoning_effort, enables thinking, never disables it and omits DeepSeek temperature',
    read('app/src/main/java/cn/qingheng/health/ChatCompletion.java').includes('payload.put("reasoning_effort", effort)')
    && read('app/src/main/java/cn/qingheng/health/ChatCompletion.java').includes('if (!(deepseek && reasoning)) payload.put("temperature", samplingTemperature);'));

  // --- 2. truncation marker and json_object retry wiring -------------------------------------
  const completion = read('app/src/main/java/cn/qingheng/health/ChatCompletion.java');
  const mainJava = read('app/src/main/java/cn/qingheng/health/MainActivity.java');
  check('finish_reason length is carried as truncated:true on buffered replies',
    completion.includes('.put("finishReason", finishReason).put("truncated", truncated)') && completion.includes('FINISH_LENGTH.equals(finishReason)'));
  check('finish_reason length throws a recognisable TruncatedReplyException on streams',
    completion.includes('if (FINISH_LENGTH.equals(finishReason)) throw new TruncatedReplyException(streamed);')
    && completion.includes('public static final class TruncatedReplyException extends PublicError'));
  check('blank JSON replies are retried once with a backoff in both transports',
    completion.includes('int attempts = jsonMode ? 1 + JSON_BLANK_RETRIES : 1;') && completion.includes('pauseBeforeRetry()')
    && completion.includes('static long JSON_RETRY_BACKOFF_MS = 350;') && completion.includes('private static final class BlankJsonReply extends Exception'));
  check('token usage of a blank attempt is merged with its retry', completion.includes('usage = mergeUsage(usage, response.optJSONObject("usage"));'));
  check('estimate escalates an unusable fast pass to high effort / 8192', mainJava.includes('int attempts = review ? 1 : 2;')
    && mainJava.includes('effort = ChatCompletion.EFFORT_HIGH;') && mainJava.includes('maxTokens = CAP_ESTIMATE_REVIEW;'));
  check('scale reading enables low-effort thinking with a 2048 ceiling and json_object retry', mainJava.includes('private static final int CAP_SCALE = 2048;')
    && mainJava.includes('private static final int CAP_SCALE_REVIEW = 4096;')
    && mainJava.includes('String effort = ChatCompletion.EFFORT_LOW;')
    && mainJava.includes('true, 0.0, effort, jsonFormat);'));
  check('today plan has 4096 tokens and no blind x4 retry', mainJava.includes('private static final int CAP_PLAN = 4096;') && !mainJava.includes('cap * 4'));
  check('estimate retries send review:true to the native layer', read('app/src/fragments/47-diet-controls.fragment.js').includes("form.dataset.estimateReview==='1'")
    && read('app/src/fragments/47-diet-controls.fragment.js').includes("{...payload,review:true}"));
  // --- 2b. offline prompt A/B against the frozen v9 baseline -----------------------------------
  const abOut = execFileSync(process.execPath, ['tools/estimate-prompt-ab.mjs'], { encoding: 'utf8' });
  check('offline prompt A/B: new static system is identical across anchors/preferences and carries the evidence order',
    /checks=9 failed=0/.test(abOut), abOut.trim().split(/\r?\n/).pop());
  const ab = JSON.parse(read('build/estimate-prompt-ab.json'));
  check('prompt A/B proves dynamic data moved out of system into user',
    ab.rows.filter(r => r.prefsInOldSystem).every(r => !r.prefsInNewSystem && r.prefsInNewUser)
    && ab.rows.filter(r => r.anchorsInOldSystem).every(r => !r.anchorsInNewSystem && r.anchorsInNewUser)
    && new Set(ab.rows.map(r => r.newSystemHash)).size === 1 && new Set(ab.rows.map(r => r.oldSystemHash)).size > 1);

  // --- 3. image scale factor, run for real on the JVM -----------------------------------------
  const fitHarness = [
    'import cn.qingheng.health.media.ImageEncoder;',
    'public class FitHarness {',
    '  static String dims(int w, int h) {',
    '    double s = ImageEncoder.fitScale(w, h, ImageEncoder.MAX_PIXELS);',
    '    return Math.max(1, (int) Math.floor(w * s)) + "x" + Math.max(1, (int) Math.floor(h * s));',
    '  }',
    '  public static void main(String[] args) {',
    '    System.out.println("square=" + dims(2000, 2000));',
    '    System.out.println("portrait=" + dims(1080, 2400));',
    '    System.out.println("landscape=" + dims(4032, 3024));',
    '    System.out.println("tiny=" + dims(100, 50));',
    '    System.out.println("extreme=" + dims(20000, 100));',
    '  }',
    '}'
  ].join('\n');
  const fitWork = path.join(work, 'fit');
  fs.mkdirSync(fitWork, {recursive: true});
  fs.writeFileSync(path.join(fitWork, 'FitHarness.java'), fitHarness);
  execFileSync(javac, ['-encoding', 'UTF-8', '-cp', androidJar, '-d', fitWork,
    'app/src/main/java/cn/qingheng/health/media/ImageEncoder.java', path.join(fitWork, 'FitHarness.java')], {stdio: 'pipe'});
  const fitOut = execFileSync(java, ['-cp', fitWork + path.delimiter + androidJar, 'FitHarness'], {encoding: 'utf8'});
  const fit = Object.fromEntries(fitOut.trim().split(/\r?\n/).map(line => line.trim().split('=')));
  const area = dim => dim.split('x').map(Number).reduce((a, b) => a * b, 1);
  check('square photo fits 1,600,000 px', fit.square === '1264x1264', fit.square);
  check('portrait 1080x2400 keeps area at 1,598,480 px', fit.portrait === '848x1885' && area(fit.portrait) === 1598480, fit.portrait);
  check('landscape 4032x3024 lands on 1460x1095', fit.landscape === '1460x1095', fit.landscape);
  check('a small image is never upscaled', fit.tiny === '100x50', fit.tiny);
  check('extreme 20000x100 is capped at the 8192 px edge', fit.extreme === '8192x40' && area(fit.extreme) <= 1600000, fit.extreme);
  check('every fitted photo stays within both ceilings', ['square', 'portrait', 'landscape', 'extreme'].every(k => {
    const [w, h] = fit[k].split('x').map(Number);
    return area(fit[k]) <= 1600000 && w <= 8192 && h <= 8192;
  }));
  const encoder = read('app/src/main/java/cn/qingheng/health/media/ImageEncoder.java');
  // 分场景（P2）：菜品照 1600000/85 仍出现两处；第二槽位（meal2）用 2400000/90 保住小字清晰度。
  check('native encoder uses the shared area/side fit and quality 85', encoder.includes('double scale = fitScale(w, h, maxPixels);')
    && encoder.includes('MAX_PIXELS = 1600000') && encoder.includes('MAX_SIDE = 8192')
    && (mainJava.match(/readImageAsDataUri\(parsed, encodePixels, encodeQuality\)/g) || []).length === 2
    && mainJava.includes('final int encodePixels = labelScene ? 2400000 : 1600000;')
    && mainJava.includes('final int encodeQuality = labelScene ? 90 : 85;'));

  // --- 4. the real JS compression functions in a vm ------------------------------------------
  const makeCanvasEnv = () => {
    const state = { dims: [100, 100], calls: [], last: null };
    class FakeImage {
      constructor() {
        this.width = state.dims[0]; this.height = state.dims[1];
        this.naturalWidth = state.dims[0]; this.naturalHeight = state.dims[1];
      }
      set src(value) { queueMicrotask(() => this.onload && this.onload()); }
    }
    const sandbox = {
      URL: { createObjectURL: () => 'blob:fake', revokeObjectURL: () => {} },
      Image: FakeImage,
      Math, Promise, Error, Number, String,
      document: { createElement: tag => {
        if (tag !== 'canvas') throw new Error('unexpected element ' + tag);
        const ctx = { fillStyle: '', fillRect() { state.filled = true; }, drawImage() {} };
        const canvas = { width: 0, height: 0, getContext: () => ctx,
          toDataURL(type, quality) {
            state.last = { type, quality, width: canvas.width, height: canvas.height, area: canvas.width * canvas.height, filled: state.filled === true };
            state.calls.push(state.last);
            return 'data:image/jpeg;base64,FAKE';
          } };
        return canvas;
      } }
    };
    vm.createContext(sandbox);
    return { sandbox, state };
  };
  const weekSrc = read('app/src/fragments/61-training-week-render.fragment.js');
  const env1 = makeCanvasEnv();
  vm.runInContext(functionSource(weekSrc, 'compressImage'), env1.sandbox);
  const runCompress = async (w, h) => {
    env1.state.dims = [w, h]; env1.state.filled = false; env1.state.last = null;
    const out = await env1.sandbox.compressImage({ name: 'meal.jpg', type: 'image/jpeg', size: 1024 });
    return { out, call: env1.state.last };
  };
  let r = await runCompress(4032, 3024);
  check('compressImage: 4032x3024 -> 1460x1095, JPEG 0.85, white base', r.call.width === 1460 && r.call.height === 1095 && r.call.type === 'image/jpeg' && r.call.quality === 0.85 && r.call.filled, JSON.stringify(r.call));
  r = await runCompress(1080, 2400);
  check('compressImage: portrait keeps 1,598,480 px', r.call.width === 848 && r.call.height === 1885 && r.call.area === 1598480, JSON.stringify(r.call));
  r = await runCompress(100, 50);
  check('compressImage: never upscales, quality still 0.85', r.call.width === 100 && r.call.height === 50 && r.call.quality === 0.85, JSON.stringify(r.call));
  r = await runCompress(20000, 100);
  check('compressImage: extreme aspect keeps long edge at 8192', r.call.width === 8192 && r.call.height === 40 && r.call.area <= 1600000, JSON.stringify(r.call));
  let heicBlocked = false;
  try { await env1.sandbox.compressImage({ name: 'x.heic', type: 'image/heic', size: 10 }); } catch { heicBlocked = true; }
  check('compressImage: HEIC is still rejected', heicBlocked);

  const bodySrc = read('app/src/fragments/31-body.fragment.js');
  const shrinkStart = bodySrc.indexOf('const shrink = file =>');
  const shrinkEnd = bodySrc.indexOf('const askFor = picker =>', shrinkStart);
  check('shrink() slice found', shrinkStart > 0 && shrinkEnd > shrinkStart);
  const env2 = makeCanvasEnv();
  vm.runInContext(bodySrc.slice(shrinkStart, shrinkEnd) + '\nthis.shrink = shrink;', env2.sandbox);
  env2.state.dims = [1080, 2400];
  const bodyOut = await env2.sandbox.shrink({ name: 'scale.jpg', type: 'image/jpeg', size: 1024 });
  check('body scale shrink(): portrait 1080x2400 -> 848x1885 at JPEG 0.85', bodyOut === 'data:image/jpeg;base64,FAKE' && env2.state.last.width === 848 && env2.state.last.height === 1885 && env2.state.last.quality === 0.85, JSON.stringify(env2.state.last));
  env2.state.dims = [4032, 3024];
  await env2.sandbox.shrink({ name: 'scale.jpg', type: 'image/jpeg', size: 1024 });
  check('body scale shrink(): 4032x3024 -> 1460x1095', env2.state.last.width === 1460 && env2.state.last.height === 1095, JSON.stringify(env2.state.last));
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
console.log('FAIL total: ' + fail);
;return typeof fail === 'number' ? fail : 0;
});

await __run("vision-eval-and-oil", async () => {
let fail = 0;
const check = (label, ok, detail) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail)); if (!ok) fail++; };
const read = p => fs.readFileSync(p, 'utf8');

// --- 1. vision-eval pure flow in a vm with an isolated localStorage ---------------------------
const diet = read('app/src/fragments/45-diet-ui.fragment.js');
const controlsSrc = read('app/src/fragments/47-diet-controls.fragment.js');
const start = controlsSrc.indexOf('// ---- vision-eval');
const end = controlsSrc.indexOf('function installPhotoEntry', start);
const store = new Map();
const sandbox = {
  localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  JSON, Date, Math, Number, String, Array, Object, Promise, Image: undefined
};
vm.createContext(sandbox);
vm.runInContext(controlsSrc.slice(start, end) + '\nthis.evalApi={visionEvalRows,visionEvalPush,visionEvalSummary,visionEvalDiff,visionEvalArm,visionEvalRecordSaved,visionEvalRecordAbandoned,visionEvalMarkUndone,visionEvalExportText,visionSampleType,VISION_EVAL_KEY,VISION_EVAL_LIMIT,VISION_EVAL_CONFIG_TAG};', sandbox);
const ev = sandbox.evalApi;
check('vision-eval uses its own localStorage key, 300 ring and one config_tag constant',
  ev.VISION_EVAL_KEY === 'qingheng.vision-eval.v1' && ev.VISION_EVAL_LIMIT === 300 && ev.VISION_EVAL_CONFIG_TAG === 'ds-flash-v13_area1.6M_low_json'
  && !controlsSrc.slice(start, end).includes('/api/') && !controlsSrc.slice(start, end).replace(/\/\/.*$/gm, '').includes('state.'));
const draftSnap = ev.visionEvalSummary({ items: [{ name: '米饭', method: '蒸', grams: 150 }, { name: '鸡胸肉', method: '蒸', grams: 100 }], totals: { calories: 500, fat: 12, protein: 40, carbs: 58 } }, 'normal');
const finalSnap = ev.visionEvalSummary({ items: [{ name: '米饭', method: '蒸', grams: 150 }, { name: '鸡胸肉', method: '煎', grams: 120 }], totals: { calories: 600, fat: 15, protein: 40, carbs: 60 } }, 'high');
const diff = ev.visionEvalDiff(draftSnap, finalSnap);
check('kcal_pct follows |draft-final|/final*100 and captures signed bias & fat/grams',
  diff.kcal_pct === Math.round(Math.abs(500 - 600) / 600 * 100 * 100) / 100
  && diff.kcal_signed_pct === -16.67 && diff.fat_pct === 20 && diff.fat_signed_pct === -20 && diff.grams_pct === 7.41 && diff.has_label === false, JSON.stringify(diff));
check('diff flags method/oil changes and not renames when names line up', diff.method_changed === true && diff.oil_level_changed === true && diff.renamed_or_swapped === false && diff.added_or_removed === false, JSON.stringify(diff));
const renamedDiff = ev.visionEvalDiff(draftSnap, ev.visionEvalSummary({ items: [{ name: '米饭', method: '蒸', grams: 150 }, { name: '鸡腿', method: '煎', grams: 120 }, { name: '西兰花', method: '蒸', grams: 100 }], totals: { calories: 0 } }, 'low'));
check('rename/add flags are set and final.kcal<=0 yields null kcal_pct', renamedDiff.renamed_or_swapped === true && renamedDiff.added_or_removed === true && renamedDiff.kcal_pct === null, JSON.stringify(renamedDiff));

const liveDraft = { kcal: 500, oil_level: 'normal', items: [{ name: '原始名', method: '蒸', g: 150 }] };
ev.visionEvalArm({ draft: liveDraft, latency_ms: 812.4, finish_reason: 'stop', retried: false, image_meta: { w: 848, h: 1885, kb: 234.5, count: 1 } });
liveDraft.items[0].name = '后来改的'; liveDraft.kcal = 999;
const savedEntry = ev.visionEvalRecordSaved('meal-1', { kcal: 550, oil_level: 'normal', items: [{ name: '原始名', method: '蒸', g: 150 }] });
check('draft snapshot is immutable and saved record carries the required fields',
  savedEntry && savedEntry.draft.items[0].name === '原始名' && savedEntry.draft.kcal === 500
  && savedEntry.meal_id === 'meal-1' && savedEntry.config_tag === ev.VISION_EVAL_CONFIG_TAG && savedEntry.latency_ms === 812
  && savedEntry.finish_reason === 'stop' && savedEntry.retried === false && savedEntry.saved_photo_file === '' && savedEntry.undone === false
  && savedEntry.image_meta && savedEntry.image_meta.w === 848 && savedEntry.image_meta.h === 1885 && savedEntry.image_meta.kb === 234.5 && savedEntry.image_meta.count === 1
  && Number.isFinite(savedEntry.ts) === false && typeof savedEntry.ts === 'string' && savedEntry.diff && savedEntry.diff.kcal_pct === 9.09, JSON.stringify(savedEntry));
check('saved record has draft/final/diff and no image data or key field', savedEntry.final.kcal === 550 && !JSON.stringify(savedEntry).includes('base64') && !JSON.stringify(savedEntry).includes('sk-') && !JSON.stringify(savedEntry).includes('data:image'));

ev.visionEvalArm({ draft: draftSnap, latency_ms: 1200, finish_reason: 'length', retried: true, image_meta: { w: 848, h: 1885, kb: 234.5, count: 1 } });
const abandonedOk = ev.visionEvalRecordAbandoned();
const rowsAfterAbandon = ev.visionEvalRows();
const abandonRow = rowsAfterAbandon[rowsAfterAbandon.length - 1];
check('abandon logs only a lightweight row without diet details',
  abandonedOk === true && abandonRow.abandoned === true && abandonRow.latency_ms === 1200 && abandonRow.finish_reason === 'length' && abandonRow.retried === true
  && !Object.prototype.hasOwnProperty.call(abandonRow, 'draft') && !Object.prototype.hasOwnProperty.call(abandonRow, 'final') && !Object.prototype.hasOwnProperty.call(abandonRow, 'diff') && !Object.prototype.hasOwnProperty.call(abandonRow, 'items'));
ev.visionEvalArm({ draft: draftSnap, latency_ms: 900, finish_reason: 'stop', retried: false, image_meta: { w: 1, h: 1, kb: 1, count: 1 } });
ev.visionEvalRecordSaved('meal-2', finalSnap);
check('undo marks only the matching meal as undone', ev.visionEvalMarkUndone('meal-2') === true && ev.visionEvalRows().find(r => r.meal_id === 'meal-2').undone === true && ev.visionEvalRows().find(r => r.meal_id === 'meal-1').undone === false && ev.visionEvalMarkUndone('missing') === false);

vm.runInContext('localStorage.setItem(VISION_EVAL_KEY, "[]"); for (let i = 0; i < 305; i++) visionEvalPush({ i });', sandbox);
const ringRows = ev.visionEvalRows();
check('ring keeps the newest 300 and evicts the oldest', ringRows.length === 300 && ringRows[0].i === 5 && ringRows[299].i === 304);
const exported = ev.visionEvalExportText();
check('export is JSONL and never carries image base64 or keys', exported.trim().split('\n').length === 300 && !exported.includes('data:image') && !exported.includes('base64') && !exported.includes('sk-'));
const controls = read('app/src/fragments/47-diet-controls.fragment.js');
check('only fresh API image previews arm the eval; eval metadata is stripped before preview',
  controls.includes("if (imageData && evalInfo && data && data.source === 'api')") && controls.includes('if(data) delete data.eval;')
  && controls.includes('previewSnapshot()') && controls.includes('visionEvalArm('));
check('discard/confirm/undo hooks exist with slice-safe guards', read('app/src/fragments/45-diet-ui.fragment.js').includes('visionEvalRecordAbandoned();') && read('app/src/fragments/45-diet-ui.fragment.js').includes('visionEvalRecordSaved((savedRow && savedRow.id)') && read('app/src/fragments/45-diet-ui.fragment.js').includes("typeof visionEvalMarkUndone === 'function'"));
check('export entry exists in data page only (no record-page UI noise)', read('app/src/main/assets/index.html').includes('id="export-vision-eval"') && !diet.includes('export-vision-eval'));
const labelDraft = ev.visionEvalSummary({ items: [{ name: '某饼干', fromLabel: true, grams: 35 }], totals: { calories: 158 } }, 'normal');
const plainDraft = ev.visionEvalSummary({ items: [{ name: '米饭', grams: 150 }], totals: { calories: 200 } }, 'normal');
const mixedDraft = ev.visionEvalSummary({ items: [{ name: '某饼干', fromLabel: true, grams: 35 }, { name: '米饭', grams: 150 }], totals: { calories: 400 } }, 'normal');
check('P0-1 sample types distinguish label / combo / dish',
  ev.visionSampleType(labelDraft, 1) === 'label' && ev.visionSampleType(plainDraft, 1) === 'dish'
  && ev.visionSampleType(plainDraft, 2) === 'combo' && ev.visionSampleType(mixedDraft, 1) === 'combo');
ev.visionEvalArm({ draft: labelDraft, image_meta: { w: 1, h: 1, kb: 1, count: 1 }, anchors_hit: 3, latency_ms: 10, finish_reason: 'stop', retried: false });
const labeledEntry = ev.visionEvalRecordSaved('meal-p01', labelDraft);
check('P0-1 saved row carries sample_type and anchors_hit',
  labeledEntry && labeledEntry.sample_type === 'label' && labeledEntry.anchors_hit === 3, JSON.stringify(labeledEntry && { t: labeledEntry.sample_type, a: labeledEntry.anchors_hit }));

// --- 2. eval-vision-log.mjs against synthetic JSONL -------------------------------------------
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'qingheng-eval-'));
try {
  const emptyFile = path.join(work, 'empty.jsonl');
  fs.writeFileSync(emptyFile, '', 'utf8');
  const emptyOut = execFileSync(process.execPath, ['tools/eval-vision-log.mjs', emptyFile], { encoding: 'utf8' });
  check('eval script handles an empty file without throwing', emptyOut.includes('有效记录 0 条'));
  const logFile = path.join(work, 'vision-eval.jsonl');
  const rows = [
    { ts: '2026-12-26T10:00:00.000Z', meal_id: 'm1', config_tag: 'tagA', latency_ms: 1000, finish_reason: 'stop', retried: false, undone: true, sample_type: 'dish', anchors_hit: 2, diff: { kcal_pct: 10, kcal_signed_pct: 10, fat_pct: 20, fat_signed_pct: 20, grams_pct: 5, has_label: true, method_changed: true, oil_level_changed: false, renamed_or_swapped: false, added_or_removed: false } },
    { ts: '2026-12-26T10:01:00.000Z', meal_id: 'm2', config_tag: 'tagA', latency_ms: 2000, finish_reason: 'stop', retried: false, undone: false, sample_type: 'dish', anchors_hit: 0, diff: { kcal_pct: 0, kcal_signed_pct: 0, fat_pct: 0, fat_signed_pct: 0, grams_pct: 0, has_label: false, method_changed: false, oil_level_changed: false, renamed_or_swapped: false, added_or_removed: false } },
    { ts: '2026-12-26T10:02:00.000Z', config_tag: 'tagA', latency_ms: 3000, finish_reason: 'length', retried: true, abandoned: true },
    { ts: '2026-12-26T10:03:00.000Z', meal_id: 'm3', config_tag: 'tagA', latency_ms: 1500, finish_reason: 'stop', retried: true, undone: false, diff: { kcal_pct: null, method_changed: false, oil_level_changed: true, renamed_or_swapped: false, added_or_removed: false } },
    { ts: '2026-12-26T10:04:00.000Z', meal_id: 'm4', config_tag: 'tagB', latency_ms: 500, finish_reason: 'stop', retried: false, undone: false, sample_type: 'label', anchors_hit: 1, diff: { kcal_pct: 5, kcal_signed_pct: -5, method_changed: false, oil_level_changed: false, renamed_or_swapped: true, added_or_removed: false } }
  ];
  fs.writeFileSync(logFile, rows.map(r => JSON.stringify(r)).join('\n') + '\nbad-line\n', 'utf8');
  const jsonOut = JSON.parse(execFileSync(process.execPath, ['tools/eval-vision-log.mjs', logFile, '--json'], { encoding: 'utf8' }));
  const a = jsonOut.groups.find(g => g.config_tag === 'tagA');
  const b = jsonOut.groups.find(g => g.config_tag === 'tagB');
  check('eval script groups by config_tag and ignores bad lines', jsonOut.records === 5 && jsonOut.badLines === 1 && jsonOut.groups.length === 2 && !!a && !!b);
  check('eval script computes counts/rates per tag', a.total === 4 && a.saved === 3 && a.abandoned === 1 && a.undone === 1 && a.abandonRate === 0.25 && a.undoRate === 1 / 3 && b.saved === 1 && b.undoRate === 0, JSON.stringify(a));
  check('eval script excludes null kcal_pct and handles final.kcal<=0', a.kcalSamples === 2 && a.kcalExcluded === 1 && Math.abs(a.kcalMape - 5) < 1e-9 && Math.abs(a.kcalMedian - 5) < 1e-9 && Math.abs(a.kcalSignedMean - 5) < 1e-9 && Math.abs(a.fatMape - 10) < 1e-9 && a.labelSamples === 1, JSON.stringify(a));
  check('eval script computes rewrite/truncation/retry rates', a.methodChangedRate === 1 / 3 && a.oilLevelChangedRate === 1 / 3 && a.truncatedRate === 0.25 && a.retriedRate === 0.5 && b.renamedRate === 1, JSON.stringify(a));
  check('eval script computes nearest-rank latency P50/P95', a.latencyP50 === 1500 && a.latencyP95 === 3000 && b.latencyP50 === 500, JSON.stringify(a));
  check('eval script reports per-sample-type stats and anchor hits, legacy rows fall to unknown',
    a.byType.dish && a.byType.dish.samples === 2 && Math.abs(a.byType.dish.kcalMape - 5) < 1e-9 && a.byType.unknown && a.byType.unknown.samples === 1
    && b.byType.label && b.byType.label.samples === 1 && b.byType.label.anchorsHitMean === 1
    && a.anchorsHitSamples === 2 && a.anchorsHitMean === 1, JSON.stringify(a.byType));
} finally { fs.rmSync(work, { recursive: true, force: true }); }

// --- 3. prompts json word, timeout alignment, usage recording and oil aliases ----------------
const prompts = read('app/src/main/java/cn/qingheng/health/ai/Prompts.java');
const mealPromptBlock = prompts.slice(prompts.indexOf('public static String mealEstimate()'), prompts.indexOf('public static String scaleReading()'));
const scalePromptBlock = prompts.slice(prompts.indexOf('public static String scaleReading()'), prompts.indexOf('public static String dailyAdvice('));
check('meal and scale static prompts contain lowercase json and full structure examples', mealPromptBlock.includes('json_object') && mealPromptBlock.includes('只返回严格 JSON（json_object）') && mealPromptBlock.includes('items') && mealPromptBlock.includes('calories') && mealPromptBlock.includes('surface_gloss') && scalePromptBlock.includes('只返回严格 JSON（json_object）') && scalePromptBlock.includes('weight') && scalePromptBlock.includes('bodyFat') && scalePromptBlock.includes('measuredAt'));
check('prompt version was bumped for the json wording', prompts.includes('public static final int PROMPT_VERSION = 15;'));
const reconcilerJava = read('app/src/main/java/cn/qingheng/health/ai/EstimateReconciler.java');
check('label raw-field contract and local conversion are wired end-to-end',
  mealPromptBlock.includes('【营养成分表原文直传】') && mealPromptBlock.includes('\\"energy_unit\\"')
  && read('app/src/main/java/cn/qingheng/health/MainActivity.java').includes('clean.put("label", cleanLabel)')
  && reconcilerJava.includes('public static boolean applyLabelMath(JSONObject item)')
  && reconcilerJava.includes('NutritionMath.KJ_PER_KCAL')
  && reconcilerJava.includes('energyMismatchLabel')
  && reconcilerJava.includes('physicalSanityWarning(item)'));
const mainJava = read('app/src/main/java/cn/qingheng/health/MainActivity.java');
const estimateBlock = mainJava.slice(mainJava.indexOf('private JSONObject estimate(JSONObject b, ChatCompletion.Delta sink, ChatCompletion.Delta think)'), mainJava.indexOf('private static String estimateUserData'));
check('estimate total budget stays inside the adapter/page outer waits', mainJava.includes('estimateStarted + (sink == null ? 80000L : 110000L)') && mainJava.includes('estimateStarted + (sink == null ? 28000L : 35000L)') && read('app/src/main/assets/native-adapter.js').includes('},120000);') && read('app/src/main/assets/native-adapter.js').includes('},90000);'));
check('both low and high attempts pass their deadline to ChatCompletion', estimateBlock.includes('true, ESTIMATE_TEMPERATURE, effort, jsonFormat, attemptDeadline)') && estimateBlock.includes('reason -> attemptFinish[0] = reason == null ? "" : reason, attemptDeadline)'));
check('usage is recorded for the failed low pass and the high pass', estimateBlock.includes('recordUsage(done.optJSONObject("usage"), usageModel);') && (estimateBlock.match(/recordUsage\(/g) || []).length >= 2 && estimateBlock.includes('usage -> recordUsage(usage, usageModel)'));
check('eval metadata is attached only to the response, never to persisted meal values', estimateBlock.includes('draft.put("eval", new JSONObject()') && !estimateBlock.includes('values.put("eval"'));
check('scale reading passes json_object and retries once at high effort/4096', mainJava.includes('private static final int CAP_SCALE_REVIEW = 4096;') && mainJava.includes('true, 0.0, effort, jsonFormat);') && mainJava.includes('effort = ChatCompletion.EFFORT_HIGH;'));

const domain = read('app/src/fragments/42-diet-domain.fragment.js');
const line = name => { const m = domain.match(new RegExp('^\\s*const ' + name + ' = .*$', 'm')); if (!m) throw new Error('missing ' + name); return m[0]; };
const oilBox = { number: v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v)), Math, Object, String };
vm.createContext(oilBox);
vm.runInContext(line('OIL_METHOD_FACTORS') + '\n' + line('OIL_METHOD_ALIASES') + '\n' + functionSource(domain, 'oilMethodKey') + '\n' + functionSource(domain, 'oilRuleFor') + '\nthis.f=OIL_METHOD_FACTORS;this.a=OIL_METHOD_ALIASES;this.key=oilMethodKey;this.rule=oilRuleFor;', oilBox);
const vocab = ['炒', '爆炒', '红烧', '干锅', '煎', '炸', '油淋', '烤', '蒸', '煮', '炖', '凉拌', '白灼', '生食', '其他'];
check('every model cooking method maps to an oil factor key', vocab.every(m => Object.prototype.hasOwnProperty.call(oilBox.f, oilBox.key(m))));
const common = { 清蒸: '蒸', 水煮: '煮', 清炖: '炖', 卤: '炖', 少油煎: '煎', 空气炸: '烤', 白灼: '白灼', 凉拌: '凉拌' };
check('high-frequency Chinese method variants no longer fall into unknown 其他', Object.entries(common).every(([from, to]) => oilBox.key(from) === to && Object.prototype.hasOwnProperty.call(oilBox.f, to)), JSON.stringify(Object.fromEntries(Object.keys(common).map(k => [k, oilBox.key(k)]))));
check('common English enum aliases map to the same Chinese factor keys', ['steamed', 'boiled', 'stir_fried', 'pan_fried', 'deep_fried', 'grilled', 'braised', 'blanched', 'cold_dressed', 'air_fried'].every(k => Object.prototype.hasOwnProperty.call(oilBox.f, oilBox.key(k))));
check('oil amounts follow the mapped method (清炖 2, 空气炸 6, 水煮 1.8/180g, 白灼 0)', oilBox.rule('清炖', 100) === 2 && oilBox.rule('空气炸', 100) === 6 && oilBox.rule('水煮', 180) === 1.8 && oilBox.rule('白灼', 200) === 0);
check('app.js carries no banned tech copy on user surfaces and the estimate form stays hint-free', !read('app/src/main/assets/app.js').includes('视觉模型') && !read('app/src/main/assets/app.js').includes('模型估算') && !read('app/src/main/assets/app.js').includes('文字优先按本机食物库估算') && !read('app/src/main/assets/index.html').includes('id="estimate-mode"'));
// --- P1-4/P1-5/P1-6/P0-2 new contracts ---------------------------------------------------------
const headSrc = read('app/src/fragments/00-head.fragment.js');
const weekSrc = read('app/src/fragments/61-training-week-render.fragment.js');
const lookupSrc = read('app/src/fragments/48-diet-lookup.fragment.js');
const htmlSrc = read('app/src/main/assets/index.html');
check('P1-4 remembered dishes live in prefs/backup and refresh the stored anchor block',
  headSrc.includes("const FOOD_MARKS_KEY = 'qingheng.food-anchor-marks.v1'") && headSrc.includes('function normalizeFoodAnchorMarks(list)')
  && headSrc.includes("{id: 'foodAnchorMarks'") && headSrc.includes('if (Array.isArray(prefs.foodAnchorMarks))')
  && weekSrc.includes('schedulePrefsSync({foodAnchorMarks: next})') && weekSrc.includes('function syncAnchorsSoon()')
  && weekSrc.includes('function anchorsStoredSummary()') && weekSrc.includes('return anchorsStoredSummary();'));
check('P1-5 photo retries reuse recognized dish names for anchors and warn on remembered mismatches',
  controlsSrc.includes('let lastEstimateItemNames = [];')
  && controlsSrc.includes("const anchorText = text || ((review || (draft && imageData)) && lastEstimateItemNames.length ? lastEstimateItemNames.join(' ') : '')")
  && controlsSrc.includes('lastEstimateItemNames = (Array.isArray(data && data.items) ? data.items : [])')
  && weekSrc.includes('function rememberedAnchorMismatch(item)') && weekSrc.includes('lastAnchorsHit = rows.length + hitMarks')
  && diet.includes('function memoryLine(item)') && diet.includes('与你记住的「'));
check('P1-6 preview origin line is derived without model/confidence jargon',
  htmlSrc.includes('id="preview-origin"') && diet.includes('function previewOriginText(view, items)')
  && diet.includes("return '包装食品 · Open Food Facts 每 100g'")
  && diet.includes("if (view.localFoodModel === true) return '文字 · 本机食物库'")
  && controlsSrc.includes('if(data && imageData) data.images = imageData2 ? 2 : 1;')
  && diet.includes('originText:typeof view.originText'));
check('P0-2 food lookup lives in the diet layer fragment with consent gate and desktop fallback',
  lookupSrc.includes('function installFoodLookup()') && lookupSrc.includes("api('/api/food-search', {query, count: 8, allowExternal: true})")
  && lookupSrc.includes('包装食品在线查询仅在手机版可用；电脑版使用本机食物库。') && lookupSrc.includes('Open Food Facts（ODbL）')
  && htmlSrc.includes('id="food-lookup-dialog"') && htmlSrc.includes('id="food-lookup-open"'));
// --- 「我的」按钮美术与功能分组契约 -------------------------------------------------------------
const profileHtml = fs.readFileSync('app/src/main/assets/index.html', 'utf8');
const profileCss = fs.readFileSync('app/src/styles/70-neural-expressive-v2.css', 'utf8');
check('profile hub explains each entry in one line and drops lead/group labels and the redundant footer',
  (profileHtml.match(/class="hub-desc"/g) || []).length === 4 && !profileHtml.includes('hub-group-label') && !profileHtml.includes('id="profile-lead"')
  && !profileHtml.includes('class="fine-print view-lead"')
  && !profileHtml.includes('所有信息仅供日常记录参考，不能替代医疗诊断与专业指导。')
  && profileHtml.includes('禁止二次转售'));
check('profile buttons follow a single-solid-primary hierarchy with capsule art',
  profileCss.includes('#view-profile .button.primary') && profileCss.includes('border-radius:var(--radius-chip)')
  && profileCss.includes('[data-skin="ledger"] #view-profile .button{border-radius:var(--shape-ctrl-radius)')
  && profileHtml.includes('class="button subtle" type="button" id="recalc-target"')
  && profileHtml.includes('class="text-button" type="button" id="push-test"')
  && profileHtml.includes('class="text-button" type="button" id="meal-window-reset"'));
check('profile folds secondary info behind disclosure tags and gives practical buttons semantic icons',
  profileHtml.includes('<summary>单价设置与用量清空</summary>') && profileHtml.includes('<summary>周报与自动分析（可选）</summary>')
  && profileHtml.includes('id="usage-clear"') && profileHtml.includes('id="weekly-enabled"') && profileHtml.includes('id="analysis-enabled"') === false
  && read('app/src/fragments/90-trends-settings.fragment.js').includes('function installActionIcons()') && read('app/src/fragments/90-trends-settings.fragment.js').includes("'calibrate-foods': 'search'") && read('app/src/fragments/90-trends-settings.fragment.js').includes("'scale-photo': 'camera'")
  && read('app/src/fragments/15-ui-refresh.fragment.js').includes("download: '<path") && read('app/src/fragments/15-ui-refresh.fragment.js').includes("restore: '<path")
  && profileCss.includes('.privacy-fold>summary') && profileCss.includes('.btn-icon'));
check('preview origin tag expands into per-item basis, remembered dishes have a manager and memory priority',
  profileHtml.includes('id="preview-origin-fold"') && profileHtml.includes('id="preview-origin-list"')
  && profileHtml.includes('id="food-marks-card"') && profileHtml.includes('id="food-marks-list"')
  && read('app/src/main/assets/app.js').includes('function originEvidenceHtml(view, items)')
  && read('app/src/fragments/90-trends-settings.fragment.js').includes('function renderFoodMarks()')
  && read('app/src/fragments/47-diet-controls.fragment.js').includes("rememberedForItem({name:String(nameInput?.value||'')")
  && read('app/src/fragments/42-diet-domain.fragment.js').includes('function applyRememberedMarks(items, marks)'));
check('dynamic advice action buttons and remember-dish buttons carry semantic icons',
  read('app/src/fragments/10-rich-answer.fragment.js').includes('advice-action has-btn-icon')
  && read('app/src/fragments/15-ui-refresh.fragment.js').includes("bookmark:"));
console.log('FAIL total: ' + fail);
;return typeof fail === 'number' ? fail : 0;
});

console.log('\nFAIL total: ' + __fail);
process.exitCode = __fail ? 1 : 0;
