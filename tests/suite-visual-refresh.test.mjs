/** Doc 42 visual refresh: behaviour contracts for the shared presentation layer. */
import fs from 'node:fs';
import assert from 'node:assert/strict';

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  -> ' + detail : ''));
  if (!ok) fail++;
};

const helperSource = fs.readFileSync('app/src/fragments/15-ui-refresh.fragment.js', 'utf8').replace(/\r\n/g, '\n');
const helpers = new Function(helperSource + '\nreturn {UI_ICONS,uiIcon,todayFocusModel,answerInsightModel,advicePresentation,firstRecordInsightModel,FOCUS_ACTIONS};')();
const app = fs.readFileSync('app/src/main/assets/app.js', 'utf8');
const html = fs.readFileSync('app/src/main/assets/index.html', 'utf8');
const css = fs.readFileSync('app/src/main/assets/styles.css', 'utf8');

// V1/V3 focus is a pure projection over existing facts and always offers one primary.
let focus = helpers.todayFocusModel({proteinNow: 98, proteinMin: 140, trained: true, hasFood: true, agenda: [], trainingEnabled: true, today: true});
check('focus names the protein gap as the conclusion', focus.conclusion === '训练日 · 蛋白还差 42 g', focus.conclusion);
check('no agenda item falls back to a calm meal action', focus.primaryKey === 'meal' && focus.actions.length === 3);
check('exactly one of three actions is marked primary', focus.actions.filter(item => item.key === focus.primaryKey).length === 1);
focus = helpers.todayFocusModel({proteinNow: null, proteinMin: null, trained: false, hasFood: true, agenda: [{label: '补记午餐', target: 'meal-text'}], trainingEnabled: true, today: true});
check('meal-target agenda maps to meal', focus.primaryKey === 'meal' && focus.conclusion === '补记午餐');
focus = helpers.todayFocusModel({agenda: [{label: '下一餐补蛋白', target: 'ai-plan'}], trainingEnabled: true});
check('legacy ai-plan target maps to an existing training action', focus.primaryKey === 'training');
focus = helpers.todayFocusModel({agenda: [{label: '下一餐补蛋白', target: 'meal-text'}], trainingEnabled: false, hasFood: false, today: true});
check('no-training profile never gets a training action', !focus.actions.some(item => item.key === 'training') && focus.actions.length === 2);
focus = helpers.todayFocusModel({hasFood: false, trainingEnabled: false, today: true});
check('an empty day gets a calm first-record conclusion', /先记一餐/.test(focus.conclusion));

// V5 card: no invented numbers, no mutation of the full answer.
const full = '先看今天的蛋白。\n\n目前还差 42 g，下一餐可以补一份蛋白。';
const insight = helpers.answerInsightModel(full, '建议');
check('insight conclusion is the first sentence', insight.conclusion === '先看今天的蛋白。', insight.conclusion);
check('insight keeps the full answer unchanged', insight.full === full);
const tableOnly = '| 项目 | 数值 |\n|---|---|\n| 蛋白 | 99.7 |';
check('a non-prose answer still has a readable card label', helpers.answerInsightModel(tableOnly).conclusion.length > 0);
check('evidence comes from a local snapshot, not parsed model prose', app.includes('function insightEvidenceSnapshot()') && app.includes('蛋白 ${fmt(proteinNow') && !app.includes('parseFloat(answer)'));
check('insight output escapes model text', app.includes('<p class="insight-conclusion">${esc(model.conclusion)}</p>') && app.includes('${esc(item)}</span>'));
check('an action is only an existing validated target button', app.includes('data-insight-target="${esc(action.target)}"') && app.includes('openRecordTarget(insightAction.dataset.insightTarget)'));
check('sources only accept https and render through citationBlock', app.includes("item && typeof item.url === 'string' && /^https:\\/\\//.test(item.url)"));

// V15/V5 stateful motion only.
check('AI breathing exists only on the streaming row', css.includes('.stream-row.is-streaming .stream-answer::before') && css.includes('@keyframes aiBreath') && css.includes('.stream-row.is-complete .stream-answer::before{display:none}'));
check('stream completion removes the active class', app.includes("box.box.classList.remove('is-streaming')") && app.includes("box.box.classList.add('is-complete')"));
check('energy ring only settles on a changed value', app.includes('lastEnergyValue !== null && lastEnergyValue !== energyText') && !css.includes('.energy-ring{animation:'));
check('reduced motion turns off new loops and transforms', css.includes('.stream-row.is-streaming .stream-answer::before,.state-block[data-kind="loading"]::before') && css.includes('.insight-action:active{transform:none}') && app.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
check('smooth scrolling is downgraded through one helper', app.includes("return uiMotionAllowed() ? 'smooth' : 'auto'") && app.includes('uiScrollIntoView(bar, {block: \'nearest\'})'));

// V7/V16/V17/V19 tokens and scoped surface policy.
for (const token of ['--radius-chip','--radius-field','--radius-ai','--radius-sheet','--surface-ai','--glow-ai','--dur-expressive','--ease-spring']) {
  check('token declared: ' + token, new RegExp(token.replace(/[-]/g, '\\-') + '\\s*:').test(css));
}
check('AI gradient colors match doc 42', css.includes('--mint-1:#eef7ee;--sand-1:#f8f3e8;--mint-2:#e9f2ef') && css.includes('var(--mint-1) 0%,var(--sand-1) 55%,var(--mint-2) 100%'));
check('ledger overrides AI surface without gradient', /\[data-skin="ledger"\]\{[\s\S]{0,450}--surface-ai:var\(--surface-soft\);--glow-ai:none/.test(css));
check('paper static data cards lose shadow and radius', css.includes('[data-skin="paper"] #view-today .card,') && /background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important/.test(css));
check('AI and draft surfaces reuse the scoped tokens', css.includes('.insight-card{') && css.includes('background:var(--surface-ai)') && css.includes('.card.training-draft.draft-surface,#estimate-preview.draft-surface{'));
check('page title, AI conclusion and tabular numbers are tokenised', css.includes('--text-page:31px') && css.includes('--text-ai:15.5px') && css.includes('font-variant-numeric:tabular-nums'));
check('primary buttons are solid accent with a light top highlight', css.includes('.button.primary{background-image:linear-gradient(180deg') && css.includes('min-height:48px'));
check('clear controls keep low visual weight with a 44px target', css.includes('.metric-clear,.habit-clear{display:inline-flex') && css.includes('min-height:44px;min-width:44px'));

// V4 composer parity and native target whitelist.
check('both composers have camera, gallery and voice capsules', (html.match(/data-voice-target="chat"/g) || []).length === 1 && (html.match(/data-voice-target="advice"/g) || []).length === 1 && html.includes('for="advice-image"') && html.includes('for="advice-gallery"'));
check('both send controls are 44px round in the shared stylesheet', css.includes('#view-chat .chat-attach-button{display:grid;place-items:center;width:44px') && css.includes('#view-chat .chat-send-button{display:grid;place-items:center;width:44px'));
check('voice targets map to the two AI inputs', app.includes("target === 'chat' ? $('#chat-question')") && app.includes("target === 'advice' ? $('#training-advice-input')"));
check('advice image sends through the existing stream payload', app.includes("...(submittedImage ? {image: submittedImage, ...submittedPhotoMeta} : {})") && app.includes('bindAdviceImage(\'#advice-image\''));
check('single-stream guard still surrounds both AI paths', (app.match(/claimAiChatStream\(/g) || []).length >= 4);

// V6 drafts, V12 timer, V14 first-record capsule.
check('draft cards have signature, surface and explicit statuses', app.includes('class="card training-draft draft-surface"') && app.includes('draft-signature') && app.includes('draft-signature') && app.includes('>已保存</span>'));
check('rest timer has running glow, final pulse and done contraction', css.includes('.rest-pill.is-running{') && css.includes('.rest-pill.is-final .rest-ring{animation:restPulse') && css.includes('.rest-pill.is-done .rest-ring{animation:restContract') && app.includes("button.classList.toggle('is-final'"));
check('first-record capsule only appears on a zero-to-one transition', app.includes('before.meals === 0 && after.meals > 0') && app.includes('before.measures === 0 && after.measures > 0') && app.includes('before.exercises === 0 && after.exercises > 0'));
let first = helpers.firstRecordInsightModel({proteinNow: 32, proteinMin: 140, kind: 'meal'});
check('first insight uses real local totals', first.text === '已记录蛋白质 32g，今天还差 108g', first.text);
first = helpers.firstRecordInsightModel({proteinNow: 32, proteinMin: null, kind: 'meal'});
check('missing target does not invent a difference', !/还差/.test(first.text) && /32g/.test(first.text), first.text);
first = helpers.firstRecordInsightModel({proteinNow: null, kind: 'weight', weight: 64.2});
check('weight first record copy stays factual', first.text === '已记录体重 64.2 kg，趋势从这里开始');

// V8/V9 trends.
check('trend headline shows latest value and delta capsule', app.includes('trend-latest') && app.includes('trend-delta-pill') && app.includes('较上次 ${latestDelta > 0') && app.includes('最新体重 · '));
check('trend empty state is symbolised and has no extra entry', app.includes("title: '记录第一笔，趋势从这里开始'") && app.includes("symbol: 'leaf'") && !app.includes("action: {label: '去记录体重'"));
check('trend loading only reacts to a real pending fetch', app.includes('if (window.__qinghengStatePending)') && app.includes('stateBlock({kind: \'loading\'') && app.includes('window.__qinghengStatePending = true'));
check('trend tooltip is anchored near the point with bounds', app.includes("tooltip.style.left = left + 'px'") && app.includes('if (top < 4) top = y + 14') && css.includes('.trend-point-tip{position:absolute;top:auto'));
check('trend segments expose sliding capsule geometry', css.includes('.capsule-segments::before') && app.includes("bar.className = 'segment-bar segment-bar--capsule'") && app.includes("group.className = 'capsule-segments'"));
check('trend keyboard supports per-point arrows and Home/End', app.includes("['ArrowLeft','ArrowRight','Home','End']") && app.includes("hits[next].focus(); showTrendPoint(hits[next])"));

// V10–V14.
check('record input islands are paper-scoped', css.includes('[data-skin="paper"] #view-records .metric-card{') && css.includes('[data-skin="paper"] #view-records .habit-row{'));
check('profile icon tiles are 40px with 14px radius and alternating tones', css.includes('.hub-icon{border-radius:14px') && css.includes('.hub-row:nth-child(even) .hub-icon{background:var(--sand-soft)'));
check('three empty-state symbols are mapped', css.includes('[data-symbol="ring"]') && css.includes('[data-symbol="balance"]') && css.includes('[data-symbol="leaf"]'));
check('onboarding uses the signature symbols', css.includes('.onboarding-step[data-step="1"]::before') && css.includes('.onboarding-step[data-step="3"]::before'));
check('rest completion uses the haptic bridge and keeps one fallback', app.includes("uiHaptic('done')") && app.includes('navigator.vibrate(120)'));

// V18 seven inline AI icon roles are present.
for (const name of ['insight','evidence','calc','reminder','summary','growth']) check('AI icon: ' + name, Object.prototype.hasOwnProperty.call(helpers.UI_ICONS, name) && helpers.uiIcon(name).includes('stroke-width="1.5"'));

// V21 structured daily advice: additive native field + legacy fallback + escaped rendering.
const adviceText = fs.readFileSync('app/src/main/java/cn/qingheng/health/AdviceText.java', 'utf8');
const alarm = fs.readFileSync('app/src/main/java/cn/qingheng/health/AlarmReceiver.java', 'utf8');
const push = fs.readFileSync('app/src/main/java/cn/qingheng/health/PushNotify.java', 'utf8');
const main = fs.readFileSync('app/src/main/java/cn/qingheng/health/MainActivity.java', 'utf8');
check('native structured parser caps actions and keeps legacy API', adviceText.includes('public static final class Presentation') && adviceText.includes('public static Presentation presentation(String reply)') && adviceText.includes('public static List<String> messages(String reply)'));
check('alarm stores message and optional presentation side by side', alarm.includes('put("presentation"') && alarm.includes('"version", 1') && alarm.includes('"verdict"') && alarm.includes('"actions"') && alarm.includes('body = AdviceText.plain(advice)'));
check('structured notification preserves BigText and legacy overload', push.includes('postStructured(') && push.includes('new Notification.BigTextStyle().bigText(expanded)') && push.includes('public static boolean post(Context context, String slot, String shortBody, String fullBody)'));
check('structured notification never persists actionItems or writes data', !alarm.includes('put("actionItems"') && !push.includes('startService') && !push.includes('performClick'));
check('native haptic bridge has no vibrator permission', main.includes('@JavascriptInterface public boolean haptic(String kind)') && main.includes('performHapticFeedback') && !fs.readFileSync('app/src/main/AndroidManifest.xml', 'utf8').includes('android.permission.VIBRATE'));
check('native image/voice whitelists accept advice without dropping legacy targets', main.includes('safeImageTarget') && main.includes('safeVoiceTarget') && main.includes('"advice"') && main.includes('"chat"'));
const modern = helpers.advicePresentation({message: '旧文本', presentation: {version: 1, verdict: '结论', actions: ['行动一', '行动二', '多余']}});
check('native presentation wins when present and caps two actions', modern.verdict === '结论' && modern.actions.length === 2 && modern.actions[1] === '行动二');
let legacy = helpers.advicePresentation({message: '结论。\n行动一\n行动二\n多余'});
check('legacy push history falls back to line parsing', legacy.verdict === '结论。' && legacy.actions.length === 2);
check('advice card escapes verdict and actions', app.includes('<p class="suggestion-verdict">${esc(view.verdict)}</p>') && app.includes('${esc(action)}</span>'));
check('push cards are rendered in Today advice and history', app.includes("rows.map(row => {\n          const view = advicePresentation(row);") && app.includes("const view = advicePresentation(row);"));

// 1.5.48 feedback: primary icon contrast, composer button parity, meal form/list hierarchy.
check('solid Today primary repaints its icon with the button foreground', css.includes('#view-today #today-quick-actions .quick-chip.quick-chip-primary .quick-chip-icon,') && css.includes('color:var(--on-accent)') && helpers.uiIcon('meal').includes('M7 3v7'));
check('camera, gallery and voice boxes all lock to 44px including the button', /#view-chat \.chat-attach-button,\r?\n#view-chat button\.chat-attach-button\{display:grid!important;place-items:center;flex:0 0 44px!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;max-height:44px!important/.test(css));
check('meal date and meal type share one field box geometry', css.includes('#view-records #estimate-form > .form-grid > label,') && css.includes('min-height:72px;margin:0!important;padding:9px 12px!important;border:1px solid var(--line)!important;border-radius:var(--radius-field)!important;background:var(--surface-soft)!important') && css.includes(':has(select)::after'));
check('meal rows use title + kcal top line, quiet meta line and compact numeric facts', app.includes('class="meal-entry-top"') && app.includes('class="meal-entry-meta"') && app.includes('class="meal-entry-facts"') && !app.includes('<span class="row-tag">${type}</span>'));
check('meal row edit/delete are borderless 44px icon actions in one aligned group', app.includes("${uiIcon('edit')}</button>") && app.includes('class="icon-button danger row-delete"') && css.includes('.meal-entry .row-actions .icon-button{display:inline-grid!important;place-items:center;width:44px!important;height:44px!important') && css.includes('.meal-entry .row-actions{display:inline-flex;align-items:center;flex:0 0 auto;gap:0;margin-left:auto}'));
check('meal item detail toggle is a quiet disclosure and updates its label', css.includes('.meal-entry .meal-items-toggle{display:inline-flex!important') && app.includes('toggle.textContent = open ? `收起 ${count} 项明细`'));

// 1.5.49 doc 43 training visualization.
check('today training cover leads with the session and one primary action', app.includes('class="today-train-cover') && app.includes('class="train-cover-title"') && app.includes('data-plan-cta="1"') && app.includes('开始今天的训练') && app.includes('继续今天的训练'));
check('today evidence fold contains observations only, never agenda action labels', !helpers.todayFocusModel({agenda: [{label: '记录今天的训练'}, {label: '补睡眠'}, {label: '补体重'}], reasons: ['脂肪超 30 g']}).reasons.includes('记录今天的训练') && helpers.todayFocusModel({reasons: ['脂肪超 30 g'], agenda: [{label: '补睡眠'}]}).reasons.length === 1);
check('relax day health-check bars still reflect recorded data instead of going idle', app.includes("// 放松日只影响评分与结论，不影响「今天已经记了什么」") && !app.includes("const level = check.relax ? 'idle'") && app.includes("const level = !item.evaluated ? 'idle'"));
check('Today health-check bars are retired visually while dailyCheck still drives the focus', css.includes('#view-today #energy-check{display:none!important}') && app.includes('TODAY_SIGNALS.check = check.verdict') && app.includes('renderTodayAction();'));
check('QA and training advice share one mode bar with one visible composer and mode hints', html.includes('问记录 · 饮食') && html.includes('练什么 · 训练教练') && html.includes('id="chat-mode-hint"') && app.includes("const HINTS = {") && app.includes("for (const node of panels()) node.hidden = node.dataset.chatPanel !== want;") && !html.includes('>问答</button><button type="button" class="segment" role="tab" data-chat-panel="training"'));
check('QA removes operational essays and keeps only a short date/meal context plus disclaimer', !html.includes('发送仍要点「提问」') && !html.includes('id="chat-mode"') && html.includes('chat-disclaimer') && app.includes('`${activeDate} · ${count} 条餐食`') && css.includes('#view-chat .card-heading--chat{display:none}'));
check('training context folds above the shared composer and hints only mention confirmation', app.includes("fold.id = 'training-context-fold'") && app.includes("fold.innerHTML = '<summary><span>今日训练 · 计划与提醒</span></summary>") && css.includes('.training-context-fold>summary{') && app.includes("training: '建议动作确认后才会加入今天。'") && app.includes("chat: ''"));
check('training answers persist into the unified chatlog on the viewed date with structured actions', fs.readFileSync('app/src/main/java/cn/qingheng/health/MainActivity.java', 'utf8').includes('if ("training".equals(focus)) saved.put("focus", focus);') && app.includes("api('/api/chatlog', {entry: {date: adviceDate, question, answer: prose, focus: 'training', trainingActions: parsedAdvice.actions}})") && app.includes('await loadState({quiet: true});'));
check('unified history labels both modes without dropping old rows', app.includes('row.focus === \'training\'') && app.includes('训练教练') && app.includes('问记录 · 饮食') && app.includes("label: row.focus === 'training' ? '训练教练' : undefined") && app.includes("focus: 'training'"));
const logSource = fs.readFileSync('app/src/fragments/68-training-log.fragment.js', 'utf8');
const parserCode = logSource.slice(logSource.indexOf('function parseExercisesFromText('), logSource.indexOf('const EFFORT_LABELS'));
const parseExercisesFromText = new Function(parserCode + '\nreturn parseExercisesFromText;')();
const parsedAdvice = parseExercisesFromText('今天走推日，但按“重启版”练：卧推（或哑铃推）3组×8~10次、上斜推或俯卧撑2~3组×8~12次、侧平举2~3组×12~15次、绳索下压2~3组×10~12次，强度取你以前重量的60%~70%，组间休息90~120秒。');
check('training advice parser reads ranges, alternatives and missing weights', parsedAdvice.length === 4 && parsedAdvice[0].name === '卧推' && parsedAdvice[0].sets === 3 && parsedAdvice[0].reps === 8 && parsedAdvice[0].weight === null && parsedAdvice[1].name === '上斜推' && parsedAdvice[1].sets === 2 && parsedAdvice[3].name === '绳索下压' && parsedAdvice[3].reps === 10, JSON.stringify(parsedAdvice));
check('training advice card defaults to the full answer, not a truncated fold', app.includes('fullByDefault: true') && app.includes("fullByDefault: row.focus === 'training'") && app.includes('id="training-advice-add">用建议替换今天的训练</button>') && app.includes('training: true'));
check('confirmed advice replaces only pending rows and preserves completed sets', app.includes('addExercisesToToday(parsed, {replace: true})') && app.includes('会原样保留') && app.includes('只替换未完成的') && app.includes('已完成') && app.includes('const replace = options.replace === true;'));
check('replace starts from preserved completed rows and syncs their done state into the AI plan cache', app.includes('const preserved = replace ? existingList.filter(trainingRowIsCompleted)') && app.includes('const current = replace ? preserved :') && app.includes('done: preservedNames.has(String(item.name).trim())') && app.includes('已用建议替换今天的训练：') && app.includes('保留 " + preserved.length + " 个已完成动作'));
check('training advice auto-bolds exercise names and set/rep doses and prompt asks for bold', app.includes('function emphasizeTrainingText(text)') && app.includes("out = out.split(name).join(`**${name}**`)") && app.includes('answerHtml(displayRaw)') && fs.readFileSync('app/src/main/java/cn/qingheng/health/MainActivity.java', 'utf8').includes('动作名与组次用 Markdown 加粗'));
check('training apply dialog renders an ordered schedule with one-click replace copy', app.includes('training-apply-list') && app.includes('今日排班 · 按顺序完成') && app.includes('按此排班替换今天') && app.includes('按此排班加入今天') && css.includes('.training-apply-list strong{') && css.includes('.insight-full-answer strong{'));
const mainSource = fs.readFileSync('app/src/main/java/cn/qingheng/health/MainActivity.java', 'utf8');
check('shared coach memory rides along general and training AI requests', app.includes("preferences:(typeof readPreferences === 'function' ? readPreferences() : [])") && mainSource.includes('(fastTier ? chatDataContextCompact(selectedDate) : chatDataContext(selectedDate)) + preferenceSuffix(b)') && mainSource.includes('并建议去问答页。" + preferenceSuffix(b)') && (mainSource.match(/preferenceSuffix\(b\)/g) || []).length >= 5);
check('empty coach memory adds nothing to prompts', mainSource.includes('if (prefs == null || prefs.length() == 0) return "";') && mainSource.includes('if (sb.length() == 0) return "";'));
const decisionSource = fs.readFileSync('app/src/fragments/16-ui-decision-core.fragment.js', 'utf8');
const buildTodayDecision = new Function('const fmt=(v,d=0)=>Number(v).toFixed(d);\n' + decisionSource + '\nreturn buildTodayDecision;')();
let decision = buildTodayDecision({proteinNow: 98, proteinMin: 140, caloriesNow: 1800, calorieRange: {min: 1800, max: 2100}, fatNow: 50, fatMax: 70, trained: true, hasFood: true, trainingEnabled: true, today: true});
check('decision core keeps protein gap as one prioritized action with evidence and gaps', decision.conclusion === '训练日 · 蛋白还差 42 g' && decision.primaryKey === 'meal' && decision.evidence.some(x => x.includes('98/140')) && decision.missing.includes('睡眠未记录') && decision.confidence === 'partial', JSON.stringify(decision));
decision = buildTodayDecision({proteinNow: 120, proteinMin: 140, caloriesNow: 1800, calorieRange: {min: 1800, max: 2100}, sleepHours: 5, plannedToday: true, trained: false, trainingEnabled: true, today: true});
check('low sleep on a planned training day outranks macros and asks to reduce training', decision.primaryKey === 'training' && /昨夜睡眠 5\.0 小时/.test(decision.conclusion) && decision.reasons.some(x => x.includes('降低强度')), decision.conclusion);
decision = buildTodayDecision({proteinNow: 140, proteinMin: 140, caloriesNow: 2200, calorieRange: {min: 1800, max: 2100}, fatNow: 95, fatMax: 70, sleepHours: 7.5, hasFood: true, trained: true, today: true});
check('fat overage becomes the next food action when protein is met', decision.primaryKey === 'meal' && /脂肪已超 25 g/.test(decision.conclusion) && decision.confidence === 'high', decision.conclusion);
decision = buildTodayDecision({hasFood: false, caloriesNow: null, trainingEnabled: false, plannedToday: true, today: true});
check('empty day never invents a training action when training is disabled', decision.primaryKey === 'meal' && !decision.actions.some(x => x.key === 'training') && /先记一餐/.test(decision.conclusion));
decision = buildTodayDecision({proteinNow: 100, proteinMin: 140, caloriesNow: 1800, calorieRange: {min: 1800, max: 2100}, sleepHours: null, sleepAvg7: 6.2, sleepNights: 5, plannedToday: true, trained: false, trainingEnabled: true, today: true});
check('weekly low sleep average also moderates a planned training day', decision.primaryKey === 'training' && /近 7 天平均睡眠 6\.2 小时/.test(decision.conclusion) && decision.reasons.some(x => x.includes('近 7 天睡眠偏少')), decision.conclusion);
decision = buildTodayDecision({proteinNow: 120, proteinMin: 140, caloriesNow: 1800, calorieRange: {min: 1800, max: 2100}, sleepHours: 7.5, sleepAvg7: 7.2, sleepNights: 5, load: {flag: 'high', ratio: 1.65}, plannedToday: true, trained: false, trainingEnabled: true, today: true});
check('high recent training load makes Today conservative before adding more work', decision.primaryKey === 'training' && /训练负荷比 1\.65 偏高/.test(decision.conclusion) && decision.reasons.some(x => x.includes('优先保证动作质量')), decision.conclusion);
check('Today feeds recent sleep nights and load into the decision core', app.includes('sleepAvg7, sleepNights, plannedToday, load,') && app.includes('if (sleepNights) sleepAvg7 = Math.round(sleepSum / sleepNights * 10) / 10;') && app.includes('sleepHours, sleepAvg7, sleepNights'));
check('Today uses the deterministic decision core with status facts', app.includes('const decision = typeof buildTodayDecision === "function" ? buildTodayDecision({') && app.includes('...(model.reasons || []), ...todayStatusList()') && app.includes('evidence: [...new Set(evidence.filter(Boolean))]'));
check('insight cards surface local data gaps with a unified confidence boundary', app.includes('function insightConfidenceSnapshot(training)') && app.includes('function insightGapSnapshot(training)') && app.includes('数据缺口：${esc(gaps.join') && app.includes('data-confidence="${esc(confidence)}"') && app.includes("level: unique.length >= 2 ? 'low' : unique.length === 1 ? 'partial' : 'high'") && app.includes("if (!training) {") && app.includes("if (!habit || number(habit.sleep) === null) missing.push('睡眠未记录')"));
check('replacing today via advice offers an undo that restores exercises and AI plan', app.includes('const previousExercises = Array.isArray(existing.exercises)') && app.includes('const previousPlan = typeof aiPlanStore === "function"') && app.includes('label: "撤销"') && app.includes('恢复替换前的训练') && app.includes('Array.isArray(previousPlan) ? previousPlan : []'));
const mealMemorySource = fs.readFileSync('app/src/fragments/17-ui-meal-memory.fragment.js', 'utf8');
const buildMealMemory = new Function('const stripQuickTag=v=>String(v||"").replace(/（快速记录）$/,"");\n' + mealMemorySource + '\nreturn buildMealMemory;')();
const remembered = buildMealMemory([
  {id: 'a1', name: '鸡蛋豆浆', date: '2026-12-10', mealTime: '08:00', calories: 320, protein: 20, mealType: 'breakfast'},
  {id: 'a2', name: ' 鸡蛋豆浆（快速记录）', date: '2026-12-12', mealTime: '08:10', calories: 340, protein: 22, mealType: 'breakfast'},
  {id: 'b1', name: '鸡胸肉沙拉', date: '2026-12-11', mealTime: '12:00', calories: 450, protein: 38, mealType: 'lunch', favorite: true},
  {id: 'c1', name: '只吃一次', date: '2026-12-12', mealTime: '19:00', calories: 500, protein: 10, mealType: 'dinner'}
], 3);
check('meal memory groups repeated/favorite meals and ignores one-off dishes', remembered.length === 2 && remembered[0].name === '鸡蛋豆浆' && remembered[0].count === 2 && remembered[0].id === 'a2' && remembered[0].kcal === 340 && remembered[1].name === '鸡胸肉沙拉' && remembered[1].favorite === true, JSON.stringify(remembered));
check('meal memory recall opens the quick record dialog preselected without direct writes', app.includes('renderMealMemory') && app.includes('data-meal-memory="${esc(row.id)}"') && app.includes('openQuickRecord(card.dataset.mealMemory)') && app.includes("const preferredKey = typeof preferredId === 'string' ? preferredId : '';") && app.includes('quickRecordSelected = preferred ? Math.max(0, merged.findIndex') && app.includes("setQuickRecordType(preferred && preferred.mealType ? preferred.mealType") && css.includes('.meal-memory-card{'));
const autoregSource = fs.readFileSync('app/src/fragments/18-ui-training-autoreg.fragment.js', 'utf8');
const buildTrainingAutoregulation = new Function(autoregSource + '\nreturn buildTrainingAutoregulation;')();
let auto = buildTrainingAutoregulation({refDate: '2026-12-15', habits: [
  {date: '2026-12-14', effort: 'tooMuch', exercises: [{name: '卧推', setDetails: [{reps: 8, weight: 40}, {reps: 8, weight: 40}]}]},
  {date: '2026-12-12', effort: 'tired', exercises: [{name: '划船', sets: 3, reps: 10, weight: 30}]}
], planned: []});
check('autoreg deloads from heavy effort feedback and reports actual workload', auto.action === 'deload' && /减载一档/.test(auto.title) && auto.reasons.some(x => x.includes('2 次练到累')) && auto.lastSets === 2 && auto.lastVolume === 640 && auto.hasSignal === true, JSON.stringify(auto));
auto = buildTrainingAutoregulation({refDate: '2026-12-15', habits: [
  {date: '2026-12-13', effort: 'tooLight'}, {date: '2026-12-11', effort: 'tooLight'}
], planned: []});
check('autoreg pushes one tier after repeated too-light feedback', auto.action === 'push' && /加一档/.test(auto.title) && auto.light === 2 && auto.evidence.some(x => x.includes('反馈')));
auto = buildTrainingAutoregulation({refDate: '2026-12-15', habits: [], planned: [{date: '2026-12-14', template: 'push'}]});
check('missed planned days resume instead of doubling up', auto.action === 'resume' && /照原计划继续/.test(auto.title) && /不补课/.test(auto.detail) && auto.missedCount === 1);
auto = buildTrainingAutoregulation({refDate: '2026-12-15', habits: [], planned: []});
check('autoreg hides itself when there is no training signal', auto.hasSignal === false && auto.action === 'keep');
check('training plan renders the autoregulation block after the cover only when signals exist', app.includes('buildTrainingAutoregulation({planned: plan.days || [], habits: state.habits || [], refDate: activeDate})') && app.includes('coverHtml + autoHtml + thisWeekHtml + generatedHtml') && app.includes('autoreg && autoreg.hasSignal') && css.includes('.training-autoreg{'));
const weightDomainSource = fs.readFileSync('app/src/fragments/55-training-domain.fragment.js', 'utf8');
const loadStart = weightDomainSource.indexOf('function loadableWeightKg(');
const reduceStart = weightDomainSource.indexOf('function reduceLoadableWeightKg(');
const weightRoundCode = 'const number = v => {if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) ? n : null;};\n'
  + 'const isBodyweightMove = n => /引体|俯卧撑|平板/.test(String(n || ""));\n'
  + weightDomainSource.slice(loadStart, weightDomainSource.indexOf('/**', loadStart)) + '\n'
  + weightDomainSource.slice(reduceStart, weightDomainSource.indexOf('/**', reduceStart));
const weightRound = new Function(weightRoundCode + '\nreturn {loadableWeightKg, reduceLoadableWeightKg};')();
const adjustExercisesForAutoreg = new Function(weightRoundCode + '\n' + autoregSource + '\nreturn adjustExercisesForAutoreg;')();
let adjusted = adjustExercisesForAutoreg([{name: '卧推', sets: 3, reps: 8, weight: 40}, {name: '跑步', distanceKm: 3, durationMin: 20}], 'deload');
check('autoreg apply preview deloads loadable sets and leaves cardio alone', adjusted[0].sets === 2 && adjusted[0].weight === 35 && adjusted[1].distanceKm === 3 && adjusted[1].durationMin === 20, JSON.stringify(adjusted));
check('suggested loads snap to gym-achievable steps and deload never rounds back up', weightRound.loadableWeightKg('杠铃卧推', 63) === 65 && weightRound.loadableWeightKg('杠铃卧推', 62.5) === 65 && weightRound.loadableWeightKg('杠铃卧推', 40) === 40 && weightRound.loadableWeightKg('哑铃卧推', 8) === 7.5 && weightRound.loadableWeightKg('哑铃卧推', 9) === 10 && weightRound.loadableWeightKg('哑铃上斜卧推', 46) === 45 && weightRound.loadableWeightKg('仰卧臂屈伸', 17) === 17.5 && weightRound.loadableWeightKg('坐姿推胸', 46) === 45 && weightRound.loadableWeightKg('高位下拉', 62) === 60 && weightRound.reduceLoadableWeightKg('杠铃卧推', 36, 40) === 35 && weightRound.reduceLoadableWeightKg('哑铃卧推', 7.2, 8) === 7.5 && weightRound.reduceLoadableWeightKg('高位下拉', 54, 60) === 55);
const planSanitizeSource = fs.readFileSync('app/src/fragments/80-ai-chat.fragment.js', 'utf8');
const sanitizeAiPlanWeights = new Function('loadableWeightKg', planSanitizeSource.slice(planSanitizeSource.indexOf('function sanitizeAiPlanWeights('), planSanitizeSource.indexOf('function aiPlanStore(')) + '\nreturn sanitizeAiPlanWeights;')(weightRound.loadableWeightKg);
const legacyPlan = sanitizeAiPlanWeights([{name: '哑铃上斜卧推', sets: 4, reps: 12, weight: 46, weightSource: 'model'}, {name: '仰卧臂屈伸', sets: 3, reps: 12, weight: 17}, {name: '杠铃卧推', sets: 4, reps: 8, weight: 50, weightSource: 'log'}, {name: '引体向上', weight: null}]);
check('existing cached AI plans are normalized on read (46→45, 17→17.5) without touching valid/bodyweight rows', legacyPlan[0].weight === 45 && legacyPlan[0].weightApprox === true && legacyPlan[1].weight === 17.5 && legacyPlan[2].weight === 50 && legacyPlan[2].weightApprox === undefined && legacyPlan[3].weight === null && app.includes('sanitizeAiPlanWeights(JSON.parse(localStorage.getItem(AI_PLAN_KEY(date))') && app.includes('JSON.stringify(sanitizeAiPlanWeights(value))'), JSON.stringify(legacyPlan));
check('autoreg deload uses the same gym-load engine for dumbbell weights', adjustExercisesForAutoreg([{name: '哑铃卧推', sets: 3, reps: 10, weight: 8}], 'deload')[0].weight === 7.5);
const pushedAtCap = adjustExercisesForAutoreg([{name: '卧推', sets: 5, reps: 8, weight: 40}], 'push')[0];
check('autoreg push progresses reps once sets are already at five', pushedAtCap.sets === 5 && pushedAtCap.reps === 9);
adjusted = adjustExercisesForAutoreg([{name: '卧推', setDetails: [{reps: 8, weight: 40, done: true}, {reps: 8, weight: 40, done: true}]}, {name: '划船', sets: 3, weight: 30}], 'push');
check('autoreg push adds one unfinished set to the first weighted move only', adjusted[0].sets === 3 && adjusted[0].setDetails.length === 3 && adjusted[0].setDetails[2].done === false && adjusted[1].sets === 3, JSON.stringify(adjusted));
check('autoreg adjust is confirmed, writes saved rows with undo, and only edits plan cache before save', app.includes('async function applyTrainingAutoregulation(action)') && app.includes('将按你的实际训练反馈调整今天的排班：') && app.includes('if (saved.length) {') && app.includes('adjustExercisesForAutoreg(source, mode)') && app.includes('已按建议调整今天的排班，保存训练后写入记录。') && app.includes('data-autoreg-apply="${esc(autoreg.action)}"') && app.includes('已恢复调整前的训练排班。'));
const experimentSource = fs.readFileSync('app/src/fragments/19-ui-weekly-experiment.fragment.js', 'utf8');
const experimentFns = new Function(experimentSource + '\nreturn {buildExperimentSuggestion, reviewWeeklyExperiment};')();
let suggestion = experimentFns.buildExperimentSuggestion({refDate: '2026-12-15', profile: {proteinMin: 140, fatMax: 70}, meals: [
  {date: '2026-12-15', protein: 100, fat: 50}, {date: '2026-12-14', protein: 95, fat: 55}, {date: '2026-12-13', protein: 105, fat: 48}
], habits: []});
check('N-of-1 picks one protein experiment from a real 7-day gap', suggestion && suggestion.key === 'protein' && suggestion.baseline === 100 && suggestion.target === 140 && suggestion.startDate === '2026-12-15' && suggestion.endDate === '2026-12-21', JSON.stringify(suggestion));
suggestion = experimentFns.buildExperimentSuggestion({refDate: '2026-12-15', profile: {proteinMin: 140, fatMax: 70}, meals: [
  {date: '2026-12-15', protein: 140, fat: 90}, {date: '2026-12-14', protein: 138, fat: 88}, {date: '2026-12-13', protein: 142, fat: 92}
], habits: []});
check('N-of-1 falls back to fat reduction when protein is already met', suggestion && suggestion.key === 'fat' && suggestion.direction === 'down' && suggestion.target === 70, JSON.stringify(suggestion));
suggestion = experimentFns.buildExperimentSuggestion({refDate: '2026-12-15', profile: {proteinMin: 140, fatMax: 70}, meals: [], habits: [
  {date: '2026-12-15', sleep: 6.0}, {date: '2026-12-14', sleep: 6.4}, {date: '2026-12-13', sleep: 6.2}
]});
check('N-of-1 suggests a sleep experiment only after enough nights are logged', suggestion && suggestion.key === 'sleep' && suggestion.baseline === 6.2 && suggestion.target === 6.7 && suggestion.unit === '小时', JSON.stringify(suggestion));
const noExp = experimentFns.buildExperimentSuggestion({refDate: '2026-12-15', profile: {proteinMin: 140, fatMax: 70}, meals: [
  {date: '2026-12-15', protein: 145, fat: 60}, {date: '2026-12-14', protein: 142, fat: 62}, {date: '2026-12-13', protein: 150, fat: 58}
], habits: [{date: '2026-12-15', sleep: 7.3}, {date: '2026-12-14', sleep: 7.1}, {date: '2026-12-13', sleep: 7.2}]});
check('N-of-1 declines to invent an experiment when metrics are on target', noExp === null);
const expRecord = {metric: 'protein', unit: 'g', baseline: 100, target: 140, direction: 'up', title: '每餐先补一份蛋白', startDate: '2026-12-15', endDate: '2026-12-21'};
let expReview = experimentFns.reviewWeeklyExperiment(expRecord, {refDate: '2026-12-20', meals: [
  {date: '2026-12-16', protein: 120}, {date: '2026-12-17', protein: 130}, {date: '2026-12-18', protein: 125}
], habits: []});
check('N-of-1 review reports baseline, period average and improving direction without diagnosis', expReview.status === 'progress' && expReview.current === 125 && expReview.delta === 25 && expReview.days === 3 && expReview.observation.includes('基线 100 g') && expReview.nextStep.includes('方向对了'), JSON.stringify(expReview));
expReview = experimentFns.reviewWeeklyExperiment(expRecord, {refDate: '2026-12-20', meals: [{date: '2026-12-16', protein: 142}], habits: []});
check('N-of-1 refuses to judge from a single day', expReview.status === 'insufficient' && expReview.days === 1 && expReview.nextStep.includes('至少 3 天'));
expReview = experimentFns.reviewWeeklyExperiment(expRecord, {refDate: '2026-12-20', meals: [
  {date: '2026-12-16', protein: 140}, {date: '2026-12-17', protein: 145}, {date: '2026-12-18', protein: 139}
], habits: []});
check('N-of-1 review marks target reached and says not to keep it as an experiment', expReview.status === 'done' && expReview.statusLabel === '达成' && expReview.nextStep.includes('不必继续当作实验'));
const experimentObservedDays = new Function(experimentSource + '\nreturn experimentObservedDays;')();
check('N-of-1 asks for at least three recorded days and does not call sparse data on-target', experimentObservedDays({refDate: '2026-12-15', meals: [{date: '2026-12-15', protein: 100}], habits: []}).enough === false && experimentObservedDays({refDate: '2026-12-15', meals: [], habits: [{date: '2026-12-15', sleep: 6}]}).mealDays === 0 && app.includes("observed.enough ? '无需实验' : '先记录'") && app.includes('暂时不够挑一个可验证的小实验'));
check('weekly experiment card is wired to Trends and persists only when the user starts it', html.includes('id="nof-one-card"') && app.includes('renderWeeklyExperiment') && app.includes("'本周小实验'") && app.includes("data-experiment-start=\"1\"") && app.includes("saveWeeklyExperiment(suggestion)") && app.includes("schedulePrefsSync({weeklyExperiment: exp || null})") && css.includes('.experiment-title{'));
const privacySource = fs.readFileSync('app/src/fragments/91-settings-privacy.fragment.js', 'utf8');
const privacyHelpers = new Function(privacySource + '\nreturn {describeAiEgress, privacyDataCounts};')();
const pChat = privacyHelpers.describeAiEgress('/api/chat', {allowExternal: true, focus: 'training', preferences: [{}, {}], image: 'data:x', question: 'secret raw question'});
const pPlan = privacyHelpers.describeAiEgress('/api/chat', {allowExternal: true, focus: 'plan', preferences: [{}, {}, {}]});
const pEst = privacyHelpers.describeAiEgress('/api/estimate', {allowExternal: true, text: 'secret food', preferences: [{}]});
check('privacy ledger describes egress categories and counts without echoing raw health text', pChat.kind === '训练教练' && pChat.contents.includes('长期偏好 2 条') && pChat.contents.includes('附带照片') && !pChat.contents.includes('secret') && pPlan.kind === 'AI 排课' && pEst.kind === '饮食估算' && pEst.contents.includes('食物文字描述') && !pEst.contents.includes('secret'), JSON.stringify([pChat, pPlan, pEst]));
check('privacy ledger classifies advice and connection checks with distinct contents', privacyHelpers.describeAiEgress('/api/advice', {allowExternal: true, useAI: true, preferences: []}).kind === 'AI 建议' && privacyHelpers.describeAiEgress('/api/connection-check', {allowExternal: true}).contents.includes('不含健康记录'));
check('privacy data counts only respond to local collections', JSON.stringify(privacyHelpers.privacyDataCounts({meals: [1, 2], habits: [1], measurements: [1, 2, 3], chats: []})) === JSON.stringify({meals: 2, habits: 1, measurements: 3, chats: 0}));
check('privacy center logs only explicit external requests, capped and clearable', app.includes("if (typeof recordAiEgress === 'function') recordAiEgress(path, body);") && app.includes("if (!body || body.allowExternal !== true) return;") && app.includes('const AI_EGRESS_LIMIT = 12;') && app.includes('at: new Date().toISOString(), kind: info.kind, contents: info.contents,') && app.includes('clearAiEgressLog();') && app.includes("data-privacy-clear-log=\"1\"") && html.includes('id="privacy-center-card"') && app.includes('renderPrivacyCenter') && css.includes('.privacy-stat-row{'));
const manifestSource = fs.readFileSync('app/src/main/AndroidManifest.xml', 'utf8');
check('system share sheet accepts text and images in the single-task activity', manifestSource.includes('android:launchMode="singleTask"') && manifestSource.includes('android.intent.action.SEND') && manifestSource.includes('android:mimeType="text/plain"') && manifestSource.includes('android:mimeType="image/*"') && mainSource.includes('@Override protected void onNewIntent(Intent intent)') && mainSource.includes('handleShareIntent(getIntent())') && mainSource.includes('deliverPendingShare();'));
check('shared text becomes a local meal draft awaiting confirmation, not a saved or external request', app.includes('window.__qinghengSharedText = payload =>') && app.includes("const field = $('#meal-text');") && app.includes('field.value = text;') && app.includes("notice('已把分享的文字放进「记一餐」描述；确认后再生成估算，不会自动保存。')") && mainSource.includes('pending_share_text') && mainSource.includes('putString("pending_image_target", "meal")') && mainSource.includes('"true".equals(result)') && !mainSource.includes('question: shared') && app.includes('window.__qinghengPendingImage = payload =>'));
const domainSource = fs.readFileSync('app/src/fragments/55-training-domain.fragment.js', 'utf8');
const sliceBetween = (source, start, end) => {const a = source.indexOf(start), b = source.indexOf(end, a); if (a < 0 || b < 0) throw new Error('slice not found: ' + start); return source.slice(a, b);};
const capCode = 'const number = v => {if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) ? n : null;};\n'
  + 'const validDate = d => /^\\d{4}-\\d{2}-\\d{2}$/.test(String(d || ""));\n'
  + 'const localDate = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");\n'
  + 'const isBodyweightMove = n => /引体|俯卧撑|平板/.test(String(n || ""));\n'
  + sliceBetween(domainSource, 'function trainingStatsOf(', 'function trainingVolumeOf(')
  + sliceBetween(domainSource, 'function weeklyCapacityTrend(', 'function exerciseKey(')
  + sliceBetween(domainSource, 'const BODY_PART_RULES = [', 'const PLAN_PART_PATTERNS');
const weeklyCapacityTrend = new Function(capCode + '\nreturn weeklyCapacityTrend;')();
const capHabits = [
  {date: '2026-12-15', exercises: [{name: '卧推', sets: 3, reps: 8, weight: 40}]},
  {date: '2026-12-09', exercises: [{name: '深蹲', sets: 4, reps: 8, weight: 50}]},
  {date: '2026-12-10', exercises: [{name: '划船', setDetails: [{reps: 10, weight: 30}, {reps: 10, weight: 30}]}]},
  {date: '2026-12-16', exercises: [{name: '卧推', sets: 9, reps: 9, weight: 99}]}
];
const capTrend = weeklyCapacityTrend(capHabits, '2026-12-15', 8);
const capCurrent = capTrend.weeks[capTrend.weeks.length - 1], capPrev = capTrend.weeks[capTrend.weeks.length - 2];
check('weekly capacity trend aligns 8 Monday weeks with volume, sets, sessions and body parts', capTrend.weeks.length === 8 && capCurrent.weekStart === '2026-12-14' && capCurrent.volume === 960 && capCurrent.sets === 3 && capCurrent.sessions === 1 && capCurrent.parts.push === 3 && capPrev.weekStart === '2026-12-07' && capPrev.volume === 2200 && capPrev.sets === 6 && capPrev.sessions === 2 && capPrev.parts.legs === 4 && capPrev.parts.pull === 2, JSON.stringify({capCurrent, capPrev}));
check('weekly capacity trend ignores future dates and reports zero for empty weeks', capCurrent.volume !== 9 * 9 * 99 && capTrend.weeks[0].volume === 0 && capTrend.maxVolume === 2200 && capTrend.weeks[capTrend.weeks.length - 2].volume + capTrend.weeks[capTrend.weeks.length - 1].volume === 3160);
check('T10 chart renders selectable weeks, key values, comparison and three part bars', app.includes('weeklyCapacityTrend(state.habits || [], activeDate, 8)') && app.includes('data-capacity-week="${esc(week.weekStart)}"') && app.includes('aria-label="近 8 周训练容量，选择某周查看对比"') && app.includes('比上周 ${delta >= 0 ?') && app.includes("partRow('push', '推')") && app.includes("partRow('pull', '拉')") && app.includes("partRow('legs', '腿')") && css.includes('.capacity-bars{') && css.includes('.capacity-part-fill.part-pull{'));
const pushNotifySource = fs.readFileSync('app/src/main/java/cn/qingheng/health/PushNotify.java', 'utf8');
check('daily notification adds a quick meal action routed natively without auto-writing', pushNotifySource.includes('ACTION_QUICK_MEAL') && pushNotifySource.includes('new Notification.Action.Builder(') && pushNotifySource.includes('"记一餐"') && pushNotifySource.includes('.addAction(mealAction)') && pushNotifySource.includes('putExtra("route", "record-food")') && mainSource.includes('private void handleNativeRoute(Intent intent)') && mainSource.includes('private void deliverPendingRoute()') && mainSource.includes('pending_native_route') && mainSource.includes('deliverPendingRoute();'));
check('native notification routes land on chat or local meal form only', app.includes('window.__qinghengNativeRoute = route =>') && app.includes("if (route === 'chat')") && app.includes("if (route === 'record-food')") && app.includes("switchRecordPanel('food');") && app.includes("const field = $('#meal-text');") && app.includes("switchTab('records', false);") && !mainSource.includes('quickMeal.putExtra("question"') && app.includes('通知里的「记一餐」只打开记录页'));
check('rest day cover is calm and writes nothing', app.includes('today-train-cover is-rest') && app.includes('今天休息') && !/data-plan-cta="1">[^<]*休息/.test(app));
check('week strip cells expose a short kind and compact state', app.includes('<span class="week-kind">') && app.includes('day.slice(8)') && css.includes('.week-cell.is-today{border-color:var(--accent-line)') && css.includes('.week-cell.is-plan .week-kind'));
check('long generation notes fold into one details block', app.includes('class="plan-generated-more"') && app.includes('计划说明 · 为什么这样排？') && app.indexOf('plan-generated-more') < app.indexOf('plan-generated-body') && !app.includes('thisWeekHtml + planQualityLine(plan) + planWhyBadgeHtml(plan)'));
check('training log gains a column header, focus-only active row and quiet end action', app.includes('class="set-table-head"') && css.includes('#training-exercises .training-row:focus-within{padding-left:12px') && css.includes('.set-table-head{display:grid;grid-template-columns:30px 20px minmax(0,1fr) 34px') && html.includes('type="submit">结束训练'));
check('today preview line does not repeat the cover moves', app.includes("if (day === activeDate) return prefix + '训练内容已列在上方；点其他日期预览当天安排'") && css.includes('#week-detail{font-size:var(--text-md)'));
check('preference chips use grouped vertical pills instead of boxed form rows', css.includes('.plan-prefs .pref-group{padding:11px 0;border-top:1px solid var(--line)}') && css.includes('.plan-prefs .pref-chip[aria-pressed="true"]') && css.includes('border-radius:var(--radius-chip)'));

check('records layout cannot overflow horizontally and meal form inputs stay inside the viewport', css.includes('.record-grid{grid-template-columns:minmax(0,1fr);min-width:0}') && css.includes('.record-panel{width:100%;min-width:0}') && css.includes('#view-records #estimate-form .field-with-action textarea{width:100%;max-width:100%}') && css.includes('#view-records #estimate-form > label{display:block}'));
check('Q&A context and record link share one aligned row without stacked duplicate', html.includes('<div class="chat-context-row"><p id="chat-data-context"') && css.includes('#view-chat .chat-context-row{display:flex;align-items:center;justify-content:space-between') && app.includes("recordLink.textContent=count>0?'查看记录 ›':'去记一餐 ›'") && !app.includes('<small>查看</small>'));
check('Records masthead follows the active segment instead of repeating meals everywhere', app.includes('function renderRecordsMeta()') && app.includes("const activePanel = ['training', 'body', 'food'].find") && app.includes('今天 ${rows.length} 个动作 · 容量 ${fmt(volume, 0)} kg') && app.includes('本周 ${stats.sessions} 次训练 · 容量 ${fmt(stats.totalVolume, 0)} kg') && app.includes('体重 ${fmt(weight.weight, 1)} kg') && app.includes('renderRecordsMeta();'));
check('Today removes repeated training/count/gap hints while keeping one focus and one record count', app.includes('trainingLine.hidden = true;') && app.includes("trainingLine.textContent = '';") && app.includes("if (mastheadMeta) mastheadMeta.textContent='';") && app.includes("'基于今天已保存的记录'") && app.includes("focusConclusion.includes('蛋白还差') ? ''") && app.includes('TODAY_SIGNALS.focusConclusion = model.conclusion'));
check('idle rest pill stays out of the training record and macro row heights remain aligned', app.includes("dock.classList.toggle('is-in', !!restTick && !inline);") && css.includes('.macro-remain:empty::before{content:"\\00a0"}'));
check('Today record and advice sections align to the same page edge instead of extra card indentation', css.includes('[data-skin="paper"] #view-today #today-fold-card,') && css.includes('[data-skin="paper"] #view-today .advice-card{padding:12px 0;background:transparent;box-shadow:none;border-radius:0}'));
check('plan fallbacks, deloads and AI weights all pass through the loadable-weight engine', app.includes('const gearStart = rawStart !== null && typeof loadableWeightKg === \'function\'') && app.includes('return {weight: snapped || start, source: "gear", weightApprox: true};') && app.includes("next = typeof reduceLoadableWeightKg === 'function' ? reduceLoadableWeightKg(name, weight * 0.9, weight)") && app.includes('const lighterLoad = (name, kg) => {') && app.includes('const repSetFor = (name, role, bodyweight) => {') && app.includes("template: 'cardio'") && app.includes("name: '跑步', sets: 0") && app.includes('durationMin: 20, distanceKm: null'));
check('weekly plan schedules cardio with distance/duration intact and displays cardio cover', app.includes("if (sum === null)") === false && app.includes("...(item.distanceKm !== undefined && item.distanceKm !== null ? {distanceKm: item.distanceKm} : {})") && app.includes("...(item.durationMin !== undefined && item.durationMin !== null ? {durationMin: item.durationMin} : {})") && app.includes("cardio: '恢复与心肺'") && app.includes("const cardioMinutes = moves.reduce") && app.includes("cardio: '有氧'"));
check('today advice is persisted with commit and reloaded as the latest valid suggestion after restart/date change', mainSource.includes('if (!prefs.edit().putString("adviceHistory", capped.toString()).commit())') && app.includes('async function loadSavedAdvice()') && app.includes("filter(row => row && String(row.date) === date && row.source !== 'skipped' && (row.message || row.presentation))") && app.includes(".sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));") && app.includes("renderAdvice(messages, date, [], {slot: row.slot, source: row.source});") && app.includes("if (typeof loadSavedAdvice === 'function') loadSavedAdvice().catch(() => {});") && app.includes("delete content.dataset.freshAdviceDate; delete content.dataset.adviceLoadedDate;") && app.includes('loadTodayAdvice().catch(() => {})'));
check('profile today advice lists every valid slot with human labels and source tags', app.includes("const order = {manual: 0, meal: 1, morning: 2, evening: 3, weekly: 4};") && app.includes("const ADVICE_SLOT_LABELS = {manual: '手动获取', morning: '白天建议', meal: '餐后反馈', evening: '晚间复盘', weekly: '每周复盘'};") && app.includes('function adviceSlotLabel(slot)') && app.includes('function adviceSourceLabel(row)') && app.includes("adviceSlotLabel(row.slot)") && app.includes("adviceSourceLabel(row)") && !app.includes("slotNames[row.slot] || row.slot") && app.includes("if (sub === 'push' || sub === 'model') {loadTodayAdvice().catch(() => {});}"));
check('Today advice shows the source label and opens the AI/reminder today-advice history from the card', app.includes('function renderAdvice(messages, date, actionItems = [], meta = null)') && app.includes('data-advice-meta="${esc(label)}"') && app.includes('data-advice-history-open="1"') && app.includes("const historyButton = event.target.closest('[data-advice-history-open]');") && app.includes("if (typeof openSubpage === 'function') openSubpage('model');") && app.includes("renderAdvice(data.messages,date,data.actionItems,{slot:'manual',source:data.source||'api'})") && app.includes("renderAdvice(local.messages,date,local.actionItems,{slot:'manual',source:'local'})") && app.includes('container.dataset.savedAdvice = \'1\';') && app.includes('if (staleNode) staleNode.hidden = true;') && css.includes('.advice-meta-row{display:flex;'));
check('training advice and AI plan prefer effect-first common moves while allowing beneficial uncommon accessories', app.includes('const AVOID_MOVE_RULES = [') && app.includes("[/借力推/, '哑铃肩推']") && app.includes("[/Y字侧平举/i, '侧平举']") && app.includes('const BENEFICIAL_UNCOMMON_RE = /保加利亚分腿蹲|面拉|直臂下压|高脚杯深蹲|仰卧臂屈伸/;') && app.includes('function isBeneficialUncommon') && app.includes('beneficialUncommon(item.name)') && app.includes('function planMoveName(name)') && app.includes('const name = typeof planMoveName === \'function\' ? planMoveName(rawName) : rawName;') && app.includes('可适当安排不常练但收益明显的动作') && mainSource.includes('可适当安排不常练但收益明显的动作') && mainSource.includes('一次训练最多 1 个'));
check('backup export/import carries advice history so suggestions survive a phone change', mainSource.includes('private JSONArray adviceHistoryRecords()') && mainSource.includes('.put("adviceHistory", adviceHistoryRecords())') && mainSource.includes('private void mergeImportedAdviceHistory(JSONArray incoming)') && mainSource.includes('if (incoming.optJSONArray("adviceHistory") != null) mergeImportedAdviceHistory(incoming.optJSONArray("adviceHistory"));') && mainSource.includes('row.optLong("createdAt", 0L) >= merged.get(at).optLong("createdAt", 0L)'));
const trainingStructSource = fs.readFileSync('app/src/fragments/80-ai-chat.fragment.js', 'utf8');
const trainingStructCode = trainingStructSource.slice(trainingStructSource.indexOf('const TRAINING_JSON_MARKER'), trainingStructSource.indexOf('const LAST_TRAINING_KEY'));
const trainingStruct = new Function('planMoveName', 'loadableWeightKg', 'isBodyweightMove', 'isCardioName', 'parseExercisesFromText', 'esc', trainingStructCode + '\nreturn {normalizeTrainingActions, splitTrainingStructuredReply, parseTrainingStructuredReply, trainingActionsHtml};')(
  name => String(name).replace('Y字侧平举', '侧平举'),
  weightRound.loadableWeightKg,
  name => '双杠臂屈伸'.includes(String(name)),
  name => /^跑步/.test(String(name)),
  () => [{name: '哑铃卧推', sets: 3, reps: 8, weight: 16}],
  s => String(s)
);
const structuredReply = '今天以推为主。\n<<<QINGHENG_TRAINING_JSON>>>\n{"actions":[{"name":"哑铃上斜卧推","sets":4,"reps":12,"weight":46},{"name":"仰卧臂屈伸","sets":3,"reps":"8-12","weight":17},{"name":"双杠臂屈伸","sets":3,"reps":10,"weight":20},{"name":"跑步","durationMin":25,"distanceKm":null},{"name":"Y字侧平举","sets":3,"reps":12,"weight":5}]}';
const parsedStructured = trainingStruct.parseTrainingStructuredReply(structuredReply);
check('structured training advice splits prose and validates equipment/loads/sets/reps/cardio', parsedStructured.prose === '今天以推为主。' && parsedStructured.source === 'json' && parsedStructured.actions.length === 5 && parsedStructured.actions[0].weight === 45 && parsedStructured.actions[0].sets === 4 && parsedStructured.actions[0].reps === 12 && parsedStructured.actions[1].weight === 17.5 && parsedStructured.actions[1].reps === 8 && parsedStructured.actions[2].weight === null && parsedStructured.actions[2].bodyweight === true && parsedStructured.actions[3].cardio === true && parsedStructured.actions[3].durationMin === 25 && parsedStructured.actions[4].name === '侧平举', JSON.stringify(parsedStructured.actions));
check('structured training advice falls back to prose parsing when JSON is absent', (() => { const fallback = trainingStruct.parseTrainingStructuredReply('建议 **哑铃卧推 3组×8次 16kg**'); return fallback.source === 'text' && fallback.actions.length === 1 && fallback.actions[0].name === '哑铃卧推' && fallback.actions[0].weight === 15; })());
check('structured training advice is persisted to chatlog/last answer and rendered as a prescription card', trainingStructSource.includes('trainingActions: parsedAdvice.actions') && trainingStructSource.includes('saveLastTrainingAdvice(question, prose, parsedAdvice.actions, parsedAdvice.source, adviceDate)') && trainingStructSource.includes('lastTrainingActions = parsedAdvice.actions') && trainingStructSource.includes("Array.isArray(lastTrainingActions) && lastTrainingActions.length ? lastTrainingActions : normalizeTrainingActions(parseExercisesFromText(lastTrainingReply))") && trainingStructSource.includes('after: trainingActionsHtml(parsedAdvice.actions') && mainSource.includes('saved.put("trainingActions", actions)') && mainSource.includes('<<<QINGHENG_TRAINING_JSON>>>') && app.includes('TRAINING_JSON_MARKER'));
check('liked/avoid moves live in synced plan prefs with editable inputs and summary', html.includes('id="pref-liked-moves"') && html.includes('id="pref-avoid-moves"') && app.includes('function parseMoveList(value)') && app.includes('likedMoves: parseMoveList(likedBox ? likedBox.value : "")') && app.includes('avoidMoves: parseMoveList(avoidBox ? avoidBox.value : "")') && app.includes('Array.isArray(saved.likedMoves) ? saved.likedMoves.join("、")') && app.includes('+ (liked ? " · 常练 " + liked : "") + (avoid ? " · 避开 " + avoid : "")') && app.includes('JSON.stringify(prefs && Array.isArray(prefs.likedMoves) ? prefs.likedMoves : [])'));
check('liked/avoid/frequent moves reach local generation and AI prompts, and avoided moves are filtered from AI plans', app.includes('function frequentExerciseNames(days = 28, minSessions = 2)') && app.includes('likedMoves: Array.isArray(planPref.likedMoves) ? planPref.likedMoves : []') && app.includes('frequentMoves: typeof frequentExerciseNames === \'function\' ? frequentExerciseNames(28) : []') && app.includes('const likedMove = name => matchesMove(name, likedTokens) || matchesMove(name, frequentTokens);') && app.includes('function enforceMovePrefsOnPlan(plan)') && app.includes('enforceMovePrefsOnPlan(validatePlanAgainstContext(') && app.includes('我的常练/喜欢动作（优先安排并尽量保留在清单里）') && app.includes('我不想练的动作（不要主动安排；若与常练冲突，以不想练为准）') && app.includes('我的常练/喜欢动作（优先安排）：') && app.includes('matchesMove(item.name, likedTokens) ? 8 : matchesMove(item.name, frequentTokens) ? 5 : 0'));
const trainingLib = new Function('window', fs.readFileSync('app/src/main/assets/training-principles.js', 'utf8') + '\nreturn window.TRAINING_PRINCIPLES;')({});
check('training library metadata is clean and machine-readable', trainingLib.version === '2026-12-16.1' && !JSON.stringify(trainingLib.designNotes).includes('opus') && !JSON.stringify(trainingLib.designNotes).includes('令牌化') && ['解剖基础', '动作细节'].every(topic => trainingLib.topics.includes(topic)) && trainingLib.rules.every(rule => trainingLib.topics.includes(rule.topic)) && trainingLib.rules.length === 105 && trainingLib.rules.every(rule => ['high', 'moderate-high', 'moderate', 'low-moderate', 'low'].includes(rule.confidenceLevel) && typeof rule.confidenceDetail === 'string' && ['A', 'B', 'C', 'other'].includes(rule.sourceTier)) && trainingLib.sources.every(source => ['A', 'B', 'C', 'other'].includes(source.sourceTier) && typeof source.peerReviewed === 'boolean'));
check('training advice uses the viewed active date and refuses to replace a different date', app.includes('const adviceDate = activeDate;') && app.includes('dayTemplateNote(adviceDate)') && app.includes("focus: 'training', date: adviceDate") && app.includes('lastTrainingActionsDate = adviceDate;') && app.includes('lastTrainingActionsDate !== activeDate') && app.includes('当前查看日期已切到') && app.includes('date: adviceDate, question, answer: prose, focus: \'training\'') && app.includes("saveLastTrainingAdvice(question, prose, parsedAdvice.actions, parsedAdvice.source, adviceDate)"));
check('training library canonical action catalog absorbs library aliases and fixes cable classification', trainingLib.exerciseCatalog.length >= 17 && trainingLib.actionAliases['海豹划船'] === '胸托划船' && trainingLib.actionAliases['Y 字侧平举'] === '侧平举' && trainingLib.actionAliases['仰卧曲柄臂屈伸'] === '仰卧臂屈伸' && trainingLib.actionAliases['单腿保加利亚蹲'] === '保加利亚分腿蹲' && trainingLib.actionAliases['钢线弯举'] === '绳索弯举' && Object.values(trainingLib.dayTemplates).every(day => day.exercises.every(item => item.canonicalName && item.equipment && item.bodyPart && item.role)) && trainingLib.moves.pull.every(item => item.canonicalName) && app.includes('function canonicalMoveName(name)') && app.includes("const aliases = typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.actionAliases;") && app.includes('const name = typeof canonicalMoveName === \'function\' ? canonicalMoveName(rawName) : rawName;') && app.includes("if (/(器械|绳索|钢线|滑轮|固定|下拉|腿举|腿屈伸|腿弯举|夹胸|史密斯|龙门)/.test(text)) return Math.max(5, Math.round(kg / 5) * 5);") && weightRound.loadableWeightKg('绳索弯举', 17) === 15 && weightRound.loadableWeightKg('坐姿钢线弯举', 17) === 15 && weightRound.loadableWeightKg('哑铃弯举', 17) === 17.5);
check('training library P1 covers all six day templates and other pool with versioned metadata', ['push', 'pull', 'legs', 'upper', 'lower', 'full'].every(key => trainingLib.dayTemplates[key] && trainingLib.dayTemplates[key].exercises.length >= 5) && trainingLib.dayTemplates.upper.exercises.some(item => item.family === 'push') && trainingLib.dayTemplates.upper.exercises.some(item => item.family === 'pull') && trainingLib.moves.other.length >= 4 && trainingLib.moves.other.every(item => item.canonicalName && item.equipment && item.bodyPart) && trainingLib.schemaVersion === 2 && trainingLib.updatedAt === '2026-12-16' && Array.isArray(trainingLib.changelog) && trainingLib.changelog.length >= 1 && app.includes('const family = meta && meta.bodyPart === \'push\' ? \'push\''));
check('evidence levels stay internal-only for merge decisions and never render as UI badges', !app.includes('plan-evidence-tag') && !app.includes('evidenceLabel') && !css.includes('.plan-evidence-tag{') && trainingLib.evidencePolicy && trainingLib.evidencePolicy.internalOnly === true && trainingLib.evidencePolicy.userFacing === false && trainingLib.evidencePolicy.sourceTierRank.A > trainingLib.evidencePolicy.sourceTierRank.B && trainingLib.evidencePolicy.pickMoreReliable({sourceTier: 'C', confidenceLevel: 'high', plan: {a: 1, b: 2}}, {sourceTier: 'A', confidenceLevel: 'moderate', plan: {a: 1}}).sourceTier === 'A' && trainingLib.evidencePolicy.pickMoreReliable({sourceTier: 'A', confidenceLevel: 'moderate', plan: {a: 1}}, {sourceTier: 'A', confidenceLevel: 'moderate', plan: {a: 1, b: 2}}).plan.b === 2 && fs.existsSync('tools/verify-training-library.mjs'));
check('plan explanation is written in coach voice from profile, diet and training data with expected benefits', app.includes('function planCoachWhyHtml(plan, date = activeDate)') && app.includes("'教练视角：这周给你安排了 ' + strengthDays.length") && app.includes('const meals = ((state && state.meals) || []).filter(meal => meal && meal.date === date);') && app.includes('const totals = typeof totalsFor') && app.includes("蛋白距下限还差约") && app.includes('预期收益') && app.includes('benefitByGoal') && app.includes("const coachWhyHtml = typeof planCoachWhyHtml === 'function' ? planCoachWhyHtml(plan) : '';") && app.includes("const whyBody = coachWhyHtml +") && css.includes('.plan-coach-why{'));

const total = fail;
console.log('FAIL total: ' + total);
process.exit(total ? 1 : 0);
