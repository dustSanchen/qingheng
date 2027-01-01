/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const number = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
  const fmt = (value, digits = 1) => number(value) === null ? '—' : Number(value).toLocaleString('zh-CN', {maximumFractionDigits:digits});
  const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  /** Moves a YYYY-MM-DD key by whole days in local time; returns the input when it is not a date. */
  function shiftDate(day, delta) {
    if (!validDate(day)) return day;
    const [year, month, date] = day.split('-').map(Number);
    const moved = new Date(year, month - 1, date + delta);
    const pad = value => String(value).padStart(2, '0');
    return `${moved.getFullYear()}-${pad(moved.getMonth() + 1)}-${pad(moved.getDate())}`;
  }
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number.isFinite(Date.parse(`${value}T00:00:00Z`));
  const dayTime = value => validDate(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  /** Calendar-day shift used by the copy-a-meal and daily-three helpers. */
  const shiftDay = (value, days) => {const date = new Date(`${value}T12:00:00`); date.setDate(date.getDate() + days); return localDate(date);};
  /**
   * 快速记录以前把「（快速记录）」写进餐名，复制一餐就再叠一层（见到过两层）。
   * 行里本来就有「复制」标签，名称不再带后缀；老记录在显示时一并清掉。
   */
  const stripQuickTag = value => String(value ?? '').replace(/(?:（快速记录）|\(快速记录\))+$/, '').trim();
  let state = {profile:{},measurements:[],meals:[],habits:[],settings:{}};
  let loaded = false, loadFailed = false, settingsKnown = false, imageData = null, imageBusy = false, imageVersion = 0, draft = null, estimateBusy = false, savingDraft = false, requestRevision = 0;
  // 第二张可选图（营养成分表特写 / 侧面或碗深参照）：用户传了才发，原生 payload 里叫 image2。
  let imageData2 = null;
  let lastCaptureId = '';
  let mealPhotoMeta = {photoTakenAt:null,photoTimeSource:'unknown'}, chatPhotoMeta = {photoTakenAt:null,photoTimeSource:'unknown'};
  /**
   * Runs a promise with a hard time limit. Used for native permission checks: a route that never
   * returns must not leave a page waiting forever, which is what a frozen wizard looks like.
   */
  function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        (window.__perfLog = window.__perfLog || []).push({label: label || 'timeout', ms, at: Date.now()});
        console.info('[timeout]', label, ms);
        resolve({timeout: true});
      }, ms);
      Promise.resolve(promise).then(value => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }, error => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      });
    });
  }
  // ---- Meal time ------------------------------------------------------------------------------
  // The meal time is when the food was eaten, which is not the same as when the photo was taken or
  // when the record was written. Defaults run from strongest evidence to weakest: the photo's own
  // wall clock, then a time mentioned in the description, then the moment of recording.
  const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  const mealSlotClock = {breakfast:'07:30', lunch:'12:30', dinner:'18:30', snack:'15:30'};
  // ---- Default meal slot ----------------------------------------------------------------
  // Which meal a new record starts on, by the clock: before lunchFrom breakfast, then lunch,
  // from dinnerFrom dinner, from snackFrom a snack. Three thresholds, editable in
  // 我的 → 数据管理.
  const MEAL_WINDOW_KEY = 'qingheng.mealWindow';
  /** 长期偏好：一句话一条，最多 20 条，注入估算/建议/训练的提示词。 */
  const PREFERENCES_KEY = 'qingheng.preferences';
  /** 用户在预览里点「记住这道菜」沉淀的确认值：localStorage 即时缓存 + state.prefs 持久副本。 */
  const FOOD_MARKS_KEY = 'qingheng.food-anchor-marks.v1';
  const FOOD_MARKS_LIMIT = 30;
  /** 用户确认菜品行的规范化：上限 30 条、同名保留较新一条、数值有限非负，名称或克重缺失即丢弃。 */
  function normalizeFoodAnchorMarks(list) {
    const byName = new Map();
    for (const row of (Array.isArray(list) ? list : [])) {
      if (!row || typeof row !== 'object') continue;
      const name = String(row.name || '').trim().slice(0, 120);
      const grams = number(row.grams);
      if (!name || grams === null || !(grams > 0) || grams > 20000) continue;
      const item = {name, grams: Math.round(grams * 10) / 10,
        calories: Math.max(0, Math.round(number(row.calories) || 0)),
        protein: Math.max(0, Math.round((number(row.protein) || 0) * 10) / 10),
        fat: Math.max(0, Math.round((number(row.fat) || 0) * 10) / 10),
        carbs: Math.max(0, Math.round((number(row.carbs) || 0) * 10) / 10),
        method: String(row.method || '').slice(0, 8),
        ts: typeof row.ts === 'string' ? row.ts : ''};
      const prev = byName.get(name);
      if (!prev || (item.ts && (!prev.ts || item.ts >= prev.ts))) byName.set(name, item);
    }
    const rows = [...byName.values()];
    return rows.slice(Math.max(0, rows.length - FOOD_MARKS_LIMIT));
  }
  /** Only read during migration; new storage is a self-contained object array. */
  const PREFERENCE_META_KEY = 'qingheng.preferenceMeta';
  /** A stable id for a preference that had no metadata yet. */
  function preferenceIdFor(text) {
    let hash = 5381;
    for (const ch of String(text || '')) hash = ((hash << 5) + hash + ch.charCodeAt(0)) | 0;
    return 'pref-' + (hash >>> 0).toString(36);
  }
  const PREFERENCE_SOURCES = ['manual', 'chat', 'legacy'];
  function preferenceTimestamp(value) {
    return typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) ? value.slice(0, 32) : null;
  }
  /** Legacy metadata map from 1.4.73–76; merged into objects once, then removed. */
  function readLegacyPreferenceMeta() {
    let raw = {};
    try {raw = JSON.parse(localStorage.getItem(PREFERENCE_META_KEY) || '{}') || {};} catch {raw = {};}
    const out = Object.create(null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const text of Object.keys(raw)) {
      const item = raw[text];
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      out[text] = {
        id: typeof item.id === 'string' && item.id ? item.id.slice(0, 80) : preferenceIdFor(text),
        source: PREFERENCE_SOURCES.includes(item.source) ? item.source : 'legacy',
        createdAt: preferenceTimestamp(item.createdAt),
        updatedAt: preferenceTimestamp(item.updatedAt)
      };
    }
    return out;
  }
  function readPreferenceMeta() {return readLegacyPreferenceMeta();}
  /**
   * Canonical preference shape: {id,text,source,scope,createdAt,updatedAt}.
   * Strings and the old metadata map are accepted only as migration inputs.
   */
  function normalizePreferenceEntries(list, legacyMeta = null, fillNow = false) {
    const meta = legacyMeta && typeof legacyMeta === 'object' ? legacyMeta : Object.create(null);
    const now = fillNow ? new Date().toISOString() : null;
    const out = [];
    for (const item of (Array.isArray(list) ? list : [])) {
      const raw = item && typeof item === 'object' && !Array.isArray(item) ? item : {};
      const text = String(raw.text !== undefined ? raw.text : item || '').trim().slice(0, 80);
      if (!text || out.some(row => row.text === text)) continue;
      const old = meta[text] || {};
      const source = PREFERENCE_SOURCES.includes(raw.source) ? raw.source : PREFERENCE_SOURCES.includes(old.source) ? old.source : 'legacy';
      const createdAt = preferenceTimestamp(raw.createdAt) || preferenceTimestamp(old.createdAt) || (fillNow && source !== 'legacy' ? now : null);
      const updatedAt = preferenceTimestamp(raw.updatedAt) || preferenceTimestamp(old.updatedAt) || (fillNow && source !== 'legacy' ? now : null);
      out.push({
        id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : preferenceIdFor(text),
        text,
        source,
        scope: typeof raw.scope === 'string' && raw.scope ? raw.scope.slice(0, 20) : 'all',
        createdAt,
        updatedAt
      });
      if (out.length >= 20) break;
    }
    return out;
  }
  function readPreferenceEntries() {
    let list = [];
    try {const raw = localStorage.getItem(PREFERENCES_KEY); list = raw ? JSON.parse(raw) : [];} catch {list = [];}
    return normalizePreferenceEntries(list, readLegacyPreferenceMeta());
  }
  /** Prompt payload stays string-only; the UI/state storage is the object array. */
  function readPreferences() {return readPreferenceEntries().map(row => row.text);}
  function readPreferenceRows() {return readPreferenceEntries();}
  function writePreferenceRows(rows) {
    const clean = normalizePreferenceEntries(rows, readLegacyPreferenceMeta(), true);
    try {localStorage.setItem(PREFERENCES_KEY, JSON.stringify(clean));} catch {}
    try {localStorage.removeItem(PREFERENCE_META_KEY);} catch {}
    if (typeof schedulePrefsSync === 'function') {
      try {schedulePrefsSync({preferences: clean, preferenceMeta: null});} catch {}
    }
    return clean;
  }
  /** Legacy string API; preserves matching object metadata and writes the object array. */
  function writePreferences(list) {
    const existing = readPreferenceEntries();
    const rows = (Array.isArray(list) ? list : []).map(item => {
      const text = String(item && item.text !== undefined ? item.text : item || '').trim().slice(0, 80);
      if (!text) return null;
      const match = existing.find(row => row.text === text);
      return match || {text, source: 'manual', scope: 'all'};
    }).filter(Boolean);
    return writePreferenceRows(rows).map(row => row.text);
  }
  /** Convert old string/meta storage once; no-op when already an object array. */
  function ensurePreferenceStorage() {
    try {
      const hasMeta = localStorage.getItem(PREFERENCE_META_KEY) !== null;
      const raw = localStorage.getItem(PREFERENCES_KEY);
      if (!raw && !hasMeta) return false;
      let list = [];
      try {list = raw ? JSON.parse(raw) : [];} catch {list = [];}
      if (!hasMeta && Array.isArray(list) && list.every(item => item && typeof item === 'object' && !Array.isArray(item) && typeof item.text === 'string')) return false;
      writePreferenceRows(readPreferenceRows());
      return true;
    } catch {return false;}
  }
  function readMealWindow() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(MEAL_WINDOW_KEY) || '{}') || {}; } catch { raw = {}; }
    return {
      lunchFrom: clockPattern.test(raw.lunchFrom) ? raw.lunchFrom : DEFAULT_MEAL_WINDOW.lunchFrom,
      dinnerFrom: clockPattern.test(raw.dinnerFrom) ? raw.dinnerFrom : DEFAULT_MEAL_WINDOW.dinnerFrom,
      snackFrom: clockPattern.test(raw.snackFrom) ? raw.snackFrom : DEFAULT_MEAL_WINDOW.snackFrom
    };
  }
  function saveMealWindow(spec) {
    const next = {
      lunchFrom: clockPattern.test(spec?.lunchFrom) ? spec.lunchFrom : DEFAULT_MEAL_WINDOW.lunchFrom,
      dinnerFrom: clockPattern.test(spec?.dinnerFrom) ? spec.dinnerFrom : DEFAULT_MEAL_WINDOW.dinnerFrom,
      snackFrom: clockPattern.test(spec?.snackFrom) ? spec.snackFrom : DEFAULT_MEAL_WINDOW.snackFrom
    };
    try { localStorage.setItem(MEAL_WINDOW_KEY, JSON.stringify(next)); } catch {}
    // 跟着备份走：换机后三餐划分不回到默认值（CONFIG_REGISTRY 里登记了 mealWindow）。
    if (typeof schedulePrefsSync === 'function') { try { schedulePrefsSync({mealWindow: next}); } catch {} }
    return next;
  }
  const nowClock = () => {const d = new Date(); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
  // 浏览器/WebView 有 rAF；node 里的片段测试没有，退回 setTimeout 才跑得起来。
  const nextFrame = fn => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));
  const cancelFrame = id => {if (!id) return; if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); else clearTimeout(id);};
  let activeDate = localDate();
  let lastObservedToday = activeDate;
  function syncCalendarDay() {
    const today = localDate();
    if (today === lastObservedToday) return;
    // Follow the clock only while viewing the former today; intentional history selections stay put.
    if (activeDate === lastObservedToday) {activeDate = today; $('#active-date').value = today; syncActiveDateLabel(); setDefaultDates(); if (loaded) render();}
    lastObservedToday = today;
  }
  function syncActiveDateLabel() {
    const label = $('#active-date-label');
    const parts = String(activeDate || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
    if (!label || !parts) return;
    label.dateTime = activeDate;
    label.textContent = `${Number(parts[1])}/${Number(parts[2])}`;
  }
  let noticeTimer = null;
  /** Hides the notice and lets the page flow back up (it sits in the document flow, not as an overlay). */
  function hideNotice() {
    const node = $('#global-notice'), text = $('#global-notice-text');
    if (noticeTimer) { clearTimeout(noticeTimer); noticeTimer = null; }
    if (text) text.textContent = '';
    if (node) node.hidden = true;
  }
  let noticeAction = null;
  const notice = (message, error = false, action = null) => {
    const node = $('#global-notice'), text = $('#global-notice-text');
    if (!node || !text) return;
    text.textContent = message;
    node.classList.toggle('error', error);
    node.hidden = !message;
    const button = $('#global-notice-action');
    noticeAction = typeof action?.run === 'function' ? action : null;
    if (button) {
      button.hidden = !noticeAction;
      button.textContent = noticeAction ? (action.label || '去处理') : '';
    }
    if (noticeTimer) { clearTimeout(noticeTimer); noticeTimer = null; }
    // A notice used to stay until the next action, pushing the page down the whole time.
    // 带动作的提示留久一点（20 s），否则用户还没点到按钮它就消失了。
    if (message) noticeTimer = setTimeout(hideNotice, noticeAction ? 20000 : 10000);
  };
  function noticeInsight(model) {
    if (!model || !model.text) return;
    notice(`${model.tag || '首次洞察'} · ${model.text}`);
    const node = $('#global-notice');
    if (!node) return;
    node.classList.add('is-insight');
    setTimeout(() => node.classList.remove('is-insight'), 4200);
  }
  $('#global-notice-action')?.addEventListener('click', () => {
    const action = noticeAction;
    hideNotice();
    if (action) action.run();
  });
  // Three symbols, one geometry contract. Do not add symbols to controls, numbers,
  // or error/warning copy: those are read as decoration or as a second status.
  const SYMBOL_USAGE = Object.freeze({
    empty: {glyph: 'leaf', size: 40},
    loading: {glyph: 'ring', size: 20, duration: '1.2s linear'},
    complete: {glyph: 'leaf', size: 24, tone: 'ok'},
    forbidden: ['buttons/list rows/card badges', 'numbers and units', 'error/warning copy']
  });
  const feedback = (node, message, error = false) => {
    if (!node) return;
    const value = String(message ?? '');
    const pending = !error && (value.startsWith('正在') || value.startsWith('流式输出不可用'));
    node.className = `form-feedback ${error ? 'error' : pending ? 'pending' : 'success'}`;
    if (error || pending || !value) {node.textContent = value; return;}
    const svgNS = 'http://www.w3.org/2000/svg';
    const leaf = document.createElementNS(svgNS, 'svg');
    leaf.setAttribute('viewBox', '0 0 24 24');
    leaf.setAttribute('width', String(SYMBOL_USAGE.complete.size));
    leaf.setAttribute('height', String(SYMBOL_USAGE.complete.size));
    leaf.setAttribute('fill', 'none');
    leaf.setAttribute('stroke', 'currentColor');
    leaf.setAttribute('stroke-width', '1.5');
    leaf.setAttribute('stroke-linecap', 'round');
    leaf.setAttribute('stroke-linejoin', 'round');
    leaf.setAttribute('aria-hidden', 'true');
    const outline = document.createElementNS(svgNS, 'path');
    outline.setAttribute('d', 'M5 19c0-8 5-13 14-14 0 9-5 14-13 14H5z');
    const vein = document.createElementNS(svgNS, 'path');
    vein.setAttribute('d', 'M5 19c4-4 7-6 11-8');
    leaf.append(outline, vein);
    const label = document.createElement('span');
    label.textContent = value;
    node.replaceChildren(leaf, label);
  };
  let fieldErrorSequence = 0;
  function clearFieldError(field) {
    if (!field?.removeAttribute) return;
    const errorId = field.dataset?.validationErrorId;
    if (errorId) {
      document.getElementById(errorId)?.remove();
      delete field.dataset.validationErrorId;
      const ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errorId);
      if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
      else field.removeAttribute('aria-describedby');
    }
    field.removeAttribute('aria-invalid');
  }
  /** 把浏览器的 validity 状态译成中文：validationMessage 跟系统语言走，不可靠。 */
  function fieldMessage(field) {
    const v = (field && field.validity) || {};
    if (v.valueMissing) return field.type === 'checkbox' ? '这一项需要先勾选。' : '这一项还没填。';
    if (v.badInput) return '这个值不是有效的数字。';
    if (v.rangeUnderflow) return field.min !== '' ? '不能小于 ' + field.min + '。' : '这个值偏小。';
    if (v.rangeOverflow) return field.max !== '' ? '不能大于 ' + field.max + '。' : '这个值偏大。';
    if (v.stepMismatch) return '请按 ' + field.step + ' 的步长填写。';
    if (v.tooShort) return '至少需要 ' + field.minLength + ' 个字。';
    if (v.tooLong) return '最多 ' + field.maxLength + ' 个字。';
    if (v.patternMismatch || v.typeMismatch) return '格式不对，请检查一下。';
    return '请检查这一项。';
  }
  function markFieldInvalid(field, message) {
    if (!field || field.disabled) return;
    clearFieldError(field);
    if (!field.id) field.id = `validation-field-${++fieldErrorSequence}`;
    const errorId = `${field.id}-error-${++fieldErrorSequence}`;
    const error = document.createElement('span');
    error.id = errorId;
    error.className = 'field-error';
    error.textContent = message || fieldMessage(field);
    const label = field.closest('label');
    if (label) label.append(error);
    else field.insertAdjacentElement('afterend', error);
    const ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    field.setAttribute('aria-describedby', [...new Set([...ids, errorId])].join(' '));
    field.setAttribute('aria-invalid', 'true');
    field.dataset.validationErrorId = errorId;
  }
  document.addEventListener('invalid', event => {
    const field = event.target;
    if (!field?.matches?.('input,select,textarea')) return;
    // reportValidity() 会同时弹系统气泡；留下我们自己的行内提示就够了。
    event.preventDefault();
    markFieldInvalid(field, fieldMessage(field));
  }, true);
  for (const type of ['input', 'change']) document.addEventListener(type, event => {
    const field = event.target;
    if (field?.matches?.('input,select,textarea') && field.getAttribute('aria-invalid') === 'true') clearFieldError(field);
  });
  // In-app replacement for window.confirm(): the WebView would show a browser-style prompt.
  let dialogResolve = null, dialogReturnFocus = null;
  /**
   * 今天页状态胶囊（2026-11-22）：热量/宏量提示与体检结论合成一条，按优先级轮播。
   * 一次只显示一条，右上角 1/N；点一下看下一条，6 秒自动轮换；没有内容就整条收起。
   */
  const TODAY_SIGNALS = {energy: [], check: ''};
  function todayStatusList() {
    const list = [];
    const push = (text, tone) => {
      const value = String(text || '').trim();
      if (value && !list.some(item => item.text === value)) list.push({text: value, tone: tone || 'info'});
    };
    for (const item of TODAY_SIGNALS.energy) push(item.text, item.tone);
    push(TODAY_SIGNALS.check, 'info');
    return list;
  }
  // 常用指标：今天页小习惯网格显示哪几格（默认三项），只存本机。
  const TODAY_METRICS_KEY = 'qingheng.todayMetrics';
  const TODAY_METRIC_DEFS = [{key: 'steps', label: '步数'}, {key: 'water', label: '饮水'}, {key: 'sleep', label: '睡眠'}];
  function todayMetrics() {
    try {
      const raw = JSON.parse(localStorage.getItem(TODAY_METRICS_KEY) || 'null');
      if (Array.isArray(raw)) {
        const kept = raw.filter(key => TODAY_METRIC_DEFS.some(def => def.key === key));
        if (kept.length) return kept;
      }
    } catch {}
    return TODAY_METRIC_DEFS.map(def => def.key);
  }
  function saveTodayMetrics(keys) {
    const kept = (Array.isArray(keys) ? keys : []).filter(key => TODAY_METRIC_DEFS.some(def => def.key === key));
    try { localStorage.setItem(TODAY_METRICS_KEY, JSON.stringify(kept)); } catch {}
    return kept.length ? kept : TODAY_METRIC_DEFS.map(def => def.key);
  }
  function askConfirm(text, options = {}) {
    const root = $('#app-dialog');
    if (!root) return Promise.resolve(false);
    if (dialogResolve) dialogResolve(false);
    dialogReturnFocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    $('#app-dialog-title').textContent = options.title || '请确认';
    $('#app-dialog-text').textContent = text;
    // 可选的内容区：只接收本地拼好的标记（容量/耗时/疲劳度），不接后端字符串，避免注入面。
    const body = $('#app-dialog-body');
    if (body) {
      body.innerHTML = options.bodyHtml || '';
      body.hidden = !options.bodyHtml;
    }
    $('#app-dialog-ok').textContent = options.ok || '确定';
    $('#app-dialog-cancel').textContent = options.cancel || '取消';
    $('.app-dialog-panel', root).classList.toggle('danger', options.danger === true);
    // 有内容区的弹窗（结束训练）用浮层毛玻璃：v2 允许 Sheet/浮层用 blur，卡片仍禁用。
    $('.app-dialog-panel', root).classList.toggle('is-glass', !!options.bodyHtml);
    root.hidden = false;
    ($('.app-dialog-body [data-autofocus]', root) || $('#app-dialog-cancel')).focus();
    return new Promise(resolve => {dialogResolve = resolve;});
  }
  function closeDialog(result) {
    const root = $('#app-dialog'); if (root) root.hidden = true;
    const returnTo = dialogReturnFocus; dialogReturnFocus = null;
    if (returnTo && returnTo.isConnected && typeof returnTo.focus === 'function') returnTo.focus({preventScroll: true});
    const resolve = dialogResolve; dialogResolve = null;
    if (resolve) resolve(result);
  }
  const providerDrafts = {};
  function captureProvider() {
    const form=$('#settings-form');
    providerDrafts[selectedProvider]={baseUrl:form.elements.baseUrl.value,model:form.elements.model.value,visionModel:form.elements.visionModel.value,visionEnabled:form.elements.visionEnabled.checked,allowExternal:form.elements.allowExternal.checked};
  }
  function showProvider(provider) {
    selectedProvider=['deepseek','bai','siliconflow'].includes(provider)?provider:'deepseek';
    const form=$('#settings-form'), config={...window.QinghengAdapter.defaults[selectedProvider],...(state.settings.providers?.[selectedProvider] || {}),...(providerDrafts[selectedProvider] || {})};
    form.elements.provider.value=selectedProvider;
    populate(form,config);form.elements.visionEnabled.checked=config.visionEnabled===true;
    form.elements.allowExternal.checked=config.allowExternal===true;
    form.elements.apiKey.value='';form.elements.clearKey.checked=false;
    form.elements.model.placeholder=selectedProvider==='deepseek'?'deepseek-flash':'填写所选服务商的文字模型';
    $('#settings-status').textContent=config.apiConfigured ? '已配置 · 密钥不回传' : '此服务商未配置密钥';
  }
  function applySettings(data) {showProvider(data.provider || selectedProvider);}
  /** Re-read the stored model config. Separate from loadState so records never clear it. */
  async function refreshSettings() {
    try {
      const data = await api('/api/settings');
      if (!data || typeof data !== 'object') return;
      state.settings = {...(state.settings || {}), ...data};
      if (typeof data.apiConfigured === 'boolean') settingsKnown = true;
      applySettings(data); render();
    // A subpage opened while data was still loading would otherwise keep its empty form.
    const openSub = SUBPAGES.find(id => {const node = $('#subpage-' + id); return node && !node.hidden;});
    if (openSub) showSubpage(openSub);
    } catch { /* offline: keep the last known config */ }
  }
  $('#api-provider').addEventListener('change',event=>{captureProvider();showProvider(event.target.value);});
  $('#connection-check').addEventListener('click', async event => {
    if (!await askConfirm('检查已保存的服务商连接：只发送 API Key 到该服务商，不发送图片或健康记录，也不计费。请先保存连接设置。继续吗？', {title:'检查连接'})) return;
    const button = event.currentTarget, message = $('#connection-check-feedback');
    button.disabled = true; feedback(message,'正在检查 /models…');
    try {
      const result = await api('/api/connection-check',{allowExternal:true});
      feedback(message, result.message + (result.visionModelListed ? ' 当前图片模型在列表中。' : ' 当前图片模型未在列表中，请核对名称。'));
    } catch (error) {feedback(message,error.message,true);} finally {button.disabled = false;}
  });
  $('#key-info').addEventListener('click', async event => {
    const button = event.currentTarget, box = $('#key-info-result');
    button.disabled = true; box.textContent = '正在本机检查…';
    try {
      const data = await api('/api/key-info');
      if (data?.configured !== true) {box.textContent = '当前服务商尚未保存 API Key。'; return;}
      if (data?.unreadable === true) {box.textContent = '已保存的密钥无法由本机密钥库读取，请重新保存。'; return;}
      const preview = typeof data.preview === 'string' && data.preview ? `预览 ${data.preview}` : '未显示内容预览';
      box.textContent = `已保存 · 长度 ${number(data.length) ?? '—'} · ${preview}${data.cleaned === true ? '。检测到粘贴时带入的不可见字符并已清理；建议重新复制完整密钥并保存。' : '。仅在本机检查，不发送也不显示完整密钥。'}`;
    } catch (error) {box.textContent = error.message;}
    finally {button.disabled = false;}
  });
  function setDefaultDates() { $$('[data-default-date]').forEach(input => input.value = activeDate); }
  // 这三个键也跟随备份走（换手机零丢失）；localStorage 只作为即时缓存。
  const CHAT_UNHELPFUL_KEY = 'qingheng.chat.unhelpful';
  const CHAT_WEB_KEY = 'qingheng.chat.web';
  const TRAINING_CONSENT_KEY = 'qingheng.training.consent';
  // 用户手工标记的自重动作名（训练行「自重」按钮写入，随 prefs 备份）。
  const BODYWEIGHT_MARK_KEY = 'qingheng.bodyweightMoves';
  // ---- 用户偏好收编进 state.json：localStorage 保持即时缓存，导出/换机随之携带 ----------------------
  let prefsSyncTimer = 0;
  /** Collects the per-date AI plans (newest 10) from localStorage into one portable object. */
  function collectedAiPlans() {
    const plans = {};
    try {
      const prefix = 'qingheng.aiPlan.';
      const keys = Object.keys(localStorage).filter(key => key.startsWith(prefix)).sort().slice(-10);
      for (const key of keys) { try { plans[key.slice(prefix.length)] = JSON.parse(localStorage.getItem(key)); } catch { } }
    } catch { }
    return plans;
  }
  /** Debounced fire-and-forget write; a failed sync must never interrupt the user's action. */
  function schedulePrefsSync(patch) {
    try { clearTimeout(prefsSyncTimer); } catch { }
    prefsSyncTimer = setTimeout(() => {
      api('/api/prefs', {prefs: patch})
        .then(() => { if (window.QH && QH.bus && QH.EVENTS) QH.bus.emit(QH.EVENTS.PREFS_CHANGED, {}); })
        .catch(() => { });
    }, 400);
  }
  /** Restores localStorage from state.prefs on load, so a fresh phone regains its preferences.
   *  Uses the shared key constants (PLAN_PREFS_KEY / AI_PLAN_KEY) instead of new literals. */
  function hydratePrefsFromState(data) {
    const prefs = data && typeof data.prefs === 'object' && data.prefs !== null ? data.prefs : null;
    if (!prefs) return;
    try { if (prefs.planPrefs !== undefined && prefs.planPrefs !== null) localStorage.setItem(PLAN_PREFS_KEY, JSON.stringify(prefs.planPrefs)); } catch { }
    try {
      if (prefs.aiPlans && typeof prefs.aiPlans === 'object') {
        for (const [date, plan] of Object.entries(prefs.aiPlans)) localStorage.setItem(AI_PLAN_KEY(date), JSON.stringify(plan));
      }
    } catch { }
    try {
      if (Array.isArray(prefs.unhelpfulChats)) localStorage.setItem(CHAT_UNHELPFUL_KEY, JSON.stringify(prefs.unhelpfulChats));
      if (typeof prefs.chatWeb === 'boolean') localStorage.setItem(CHAT_WEB_KEY, prefs.chatWeb ? '1' : '0');
      if (prefs.trainingConsent === true) localStorage.setItem(TRAINING_CONSENT_KEY, '1');
      // 三餐/加餐划分时刻：随备份恢复，否则换机后回到默认 11:20 / 16:30 / 22:00。
      if (prefs.mealWindow && typeof prefs.mealWindow === 'object' && !Array.isArray(prefs.mealWindow)) {
        const saved = prefs.mealWindow;
        localStorage.setItem(MEAL_WINDOW_KEY, JSON.stringify({
          lunchFrom: clockPattern.test(saved.lunchFrom) ? saved.lunchFrom : DEFAULT_MEAL_WINDOW.lunchFrom,
          dinnerFrom: clockPattern.test(saved.dinnerFrom) ? saved.dinnerFrom : DEFAULT_MEAL_WINDOW.dinnerFrom,
          snackFrom: clockPattern.test(saved.snackFrom) ? saved.snackFrom : DEFAULT_MEAL_WINDOW.snackFrom
        }));
      }
      // 恢复备份后立刻刷新「外观与偏好」的摘要，不等下次重开。
      if (typeof renderMealWindow === 'function') renderMealWindow();
    if (Array.isArray(prefs.bodyweightMoves)) {
      localStorage.setItem(BODYWEIGHT_MARK_KEY, JSON.stringify(prefs.bodyweightMoves));
      if (typeof loadUserBodyweightMarks === 'function') loadUserBodyweightMarks();
    }
      // 记住的菜品：换机/恢复备份时并回本地缓存（同名取较新 ts），随后由锚点同步带给建议与推送。
      if (Array.isArray(prefs.foodAnchorMarks)) {
        const incoming = normalizeFoodAnchorMarks(prefs.foodAnchorMarks);
        const local = normalizeFoodAnchorMarks((() => { try { return JSON.parse(localStorage.getItem(FOOD_MARKS_KEY) || '[]'); } catch { return []; } })());
        if (incoming.length || local.length) localStorage.setItem(FOOD_MARKS_KEY, JSON.stringify(normalizeFoodAnchorMarks([...local, ...incoming])));
      }
      if (Array.isArray(prefs.preferences)) {
        const entries = normalizePreferenceEntries(prefs.preferences, prefs.preferenceMeta);
        const local = readPreferenceRows();
        const localByText = new Map(local.map(row => [row.text, row]));
        const merged = entries.map(row => {
          const old = localByText.get(row.text);
          if (!old) return row;
          return {
            ...row,
            source: row.source === 'legacy' && old.source !== 'legacy' ? old.source : row.source,
            createdAt: row.createdAt || old.createdAt,
            updatedAt: row.updatedAt || old.updatedAt
          };
        });
        localStorage.setItem(PREFERENCES_KEY, JSON.stringify(merged));
        localStorage.removeItem(PREFERENCE_META_KEY);
        const alreadyObjects = prefs.preferences.every(item => item && typeof item === 'object' && !Array.isArray(item) && typeof item.text === 'string');
        // Lift an old string/meta backup to the object array in state as well, not just in the cache.
        if ((!alreadyObjects || prefs.preferenceMeta || JSON.stringify(merged) !== JSON.stringify(entries)) && typeof schedulePrefsSync === 'function') {
          try {schedulePrefsSync({preferences: merged, preferenceMeta: null});} catch {}
        }
      }
    } catch { }
    if (typeof renderPreferences === 'function') renderPreferences();
  }
  /**
   * 配置注册表：localStorage 的即时缓存与 state.prefs 的对应关系只写在这一处。
   * 新增一项配置时，先登记再读写，避免「只存了 localStorage、换机就丢」。
   */
  const CONFIG_REGISTRY = [
    {id: 'planPrefs', read: () => { try { return JSON.parse(localStorage.getItem(PLAN_PREFS_KEY) || 'null'); } catch { return null; } }, fromState: prefs => prefs.planPrefs ?? null},
    {id: 'aiPlans', read: () => collectedAiPlans(), fromState: prefs => prefs.aiPlans || {}},
    {id: 'preferences', read: () => readPreferenceRows(), fromState: prefs => normalizePreferenceEntries(Array.isArray(prefs.preferences) ? prefs.preferences : [], prefs.preferenceMeta)},
    // 用户手工标记的自重动作名：跟着备份走，换机后同名动作仍然按自重处理。
    {id: 'bodyweightMoves', read: () => { try { return JSON.parse(localStorage.getItem(BODYWEIGHT_MARK_KEY) || '[]'); } catch { return []; } }, fromState: prefs => Array.isArray(prefs.bodyweightMoves) ? prefs.bodyweightMoves : []},
    // 三餐/加餐的划分时刻（11:20 / 16:30 / 22:00 可改）：以前只写 localStorage，换机就丢。
    {id: 'mealWindow', read: () => readMealWindow(), fromState: prefs => (prefs.mealWindow && typeof prefs.mealWindow === 'object') ? {
      lunchFrom: clockPattern.test(prefs.mealWindow.lunchFrom) ? prefs.mealWindow.lunchFrom : DEFAULT_MEAL_WINDOW.lunchFrom,
      dinnerFrom: clockPattern.test(prefs.mealWindow.dinnerFrom) ? prefs.mealWindow.dinnerFrom : DEFAULT_MEAL_WINDOW.dinnerFrom,
      snackFrom: clockPattern.test(prefs.mealWindow.snackFrom) ? prefs.mealWindow.snackFrom : DEFAULT_MEAL_WINDOW.snackFrom
    } : null},
    // 预览里确认过的菜品（「记住这道菜」）：以前只在 localStorage，换机/备份恢复后丢失。
    {id: 'foodAnchorMarks', read: () => { try { return normalizeFoodAnchorMarks(JSON.parse(localStorage.getItem(FOOD_MARKS_KEY) || '[]')); } catch { return []; } }, fromState: prefs => normalizeFoodAnchorMarks(prefs.foodAnchorMarks)},
  ];
  /** 启动时对齐一次：本地缓存是当前事实，state.prefs 是随备份走的那份；漂移时以本地为准回写。 */
  function verifyConfigSync() {
    const stored = state && state.prefs && typeof state.prefs === 'object' ? state.prefs : {};
    const patch = {};
    for (const entry of CONFIG_REGISTRY) {
      if (JSON.stringify(entry.read()) === JSON.stringify(entry.fromState(stored))) continue;
      patch[entry.id] = entry.read();
    }
    if (Object.keys(patch).length) schedulePrefsSync(patch);
    return Object.keys(patch);
  }
  /**
   * 旧版本的流式问答在 logToHistory:false 时仍会写问答历史，于是「AI 排今天」的工具提示
   * 被当成用户提问存了下来。只清理这个固定开头的机器提示，不动用户自己问的问题。
   */
  async function cleanupPlanChatEntries() {
    const flag = 'qingheng.cleanup.planChat.v1';
    try { if (localStorage.getItem(flag)) return; } catch { return; }
    const rows = (state?.chats || []).filter(row => row && String(row.question || '').startsWith('请为今天排一个按顺序执行的训练清单'));
    try { localStorage.setItem(flag, '1'); } catch { }
    if (!rows.length) return;
    let removed = 0;
    for (const row of rows) {
      if (!row.id) continue;
      try { await api(`/api/chatlog/${encodeURIComponent(row.id)}`, undefined, 'DELETE'); removed++; } catch { }
    }
    if (removed) {
      notice(`已清理 ${removed} 条误存进问答的排课记录。`);
      await loadState({quiet: true});
    }
  }
  function firstRecordSnapshot(date) {
    const meals = (state?.meals || []).filter(row => row && row.date === date);
    const measures = (state?.measurements || []).filter(row => row && row.date === date);
    const habits = (state?.habits || []).filter(row => row && row.date === date);
    const habit = habits[0] || {};
    const exercises = habits.reduce((sum, row) => sum + (Array.isArray(row.exercises) ? row.exercises.length : 0), 0);
    const totals = meals.length && typeof totalsFor === 'function' ? totalsFor(meals) : null;
    const profile = typeof effectiveProfileForDate === 'function' ? effectiveProfileForDate(date) : null;
    return {
      meals: meals.length, measures: measures.length, habits: habits.length, exercises,
      proteinNow: totals ? number(totals.protein) : null,
      proteinMin: profile ? number(profile.proteinMin) : null,
      weight: number((measures[0] || {}).weight), sleep: number(habit.sleep), water: number(habit.water), steps: number(habit.steps),
      date
    };
  }
  function firstRecordTransition(before, after) {
    if (!before || !after || before.date !== after.date) return null;
    const today = after.date === localDate();
    if (today && before.meals === 0 && after.meals > 0) return {...after, kind: 'meal'};
    if (today && before.measures === 0 && after.measures > 0) return {...after, kind: 'weight'};
    if (today && before.exercises === 0 && after.exercises > 0) return {...after, kind: 'training'};
    if (today && before.habits === 0 && after.habits > 0) {
      if (after.sleep !== null && after.sleep > 0) return {...after, kind: 'sleep'};
      if (after.water !== null && after.water > 0) return {...after, kind: 'water'};
    }
    return null;
  }
  async function loadState(options = {}) {    const revision = ++requestRevision;
    window.__qinghengStatePending = true;
    const firstBefore = loaded && !loadFailed ? firstRecordSnapshot(activeDate) : null;
    try {
      const data = await api('/api/state');
      if (!data || !data.profile || !Array.isArray(data.measurements) || !Array.isArray(data.meals) || !Array.isArray(data.habits)) throw new Error('手机本地数据结构不完整，请检查备份或重新打开应用。');
      if (revision !== requestRevision) return;
      window.__qinghengStatePending = false;
      // /api/state carries records only. Replacing settings with {} here used to erase the
      // saved model config, which silently disabled photo analysis until the app restarted.
      const keptSettings = (state && typeof state.settings === 'object' && state.settings) || {};
      state = {...data, settings: (data.settings && typeof data.settings === 'object') ? data.settings : keptSettings}; loaded = true; loadFailed = false;
      settingsKnown = typeof state.settings.apiConfigured === 'boolean';
      hydratePrefsFromState(state);
      ensurePreferenceStorage();
      if (options.populate !== false) {populate($('#profile-form'), state.profile); applySettings(state.settings);
        const weightField = $('#profile-form').elements.weight;
        if (weightField && !weightField.value) weightField.value = latestWeight() || '';
      }
      render(); connection();
      renderUndatedMeals();
      const firstAfter = firstRecordSnapshot(activeDate);
      const firstTransition = firstRecordTransition(firstBefore, firstAfter);
      if (firstTransition && firstTransition.date === localDate()) setTimeout(() => {try {noticeInsight(firstRecordInsightModel(firstTransition));} catch {}}, 0);
      if (!options.quiet) notice('');
      const repair = state.mealDateRepair;
      if (repair && number(repair.count) > 0) {
        const key = `qingheng.mealdate.${repair.at || repair.count}`;
        let seen = false;
        try {seen = localStorage.getItem(key) === '1';} catch {}
        if (!seen) {
          try {localStorage.setItem(key, '1');} catch {}
          notice(`已为 ${fmt(repair.count, 0)} 条缺少日期的餐食按拍摄时间或记录时间补上日期，请核对记录。`);
        }
      }
      if (!state.onboardingDone && number((state.profile || {}).height) === null && !options.skipOnboarding) showOnboarding(true);
      // 每次加载对齐一次本地缓存与 state.prefs，避免新增配置只存了一半。
      try { verifyConfigSync(); } catch { }
      // 一次性清掉旧版本把「AI 排今天」工具调用误存成问答的条目；只删这个固定开头的机器提示。
      setTimeout(() => { cleanupPlanChatEntries().catch(() => {}); }, 800);
      if (options.offerTargetAdjustment !== false) setTimeout(() => {maybeOfferTargetAdjustment().catch(() => {});}, 0);
    } catch (error) {window.__qinghengStatePending = false; loaded = false; loadFailed = true; connection(); if (typeof showRenderError === 'function') showRenderError(error); notice(error.message,true); throw error;}
  }
  installTermSheet();
  document.addEventListener("click", event => {
    const trigger = event.target.closest && event.target.closest("[data-term]");
    if (trigger) { event.preventDefault(); openTerm(trigger.dataset.term); return; }
    const sheet = $("#term-sheet");
    if (sheet && !sheet.hidden && !event.target.closest("#term-sheet")) closeTerm();
  });
  /** 一天里的时段：决定「现在最该记什么」，而不是让用户面对 9 张卡自己找。 */
  function daySlot(now = new Date()) {
    const hour = now.getHours();
    if (hour >= 5 && hour < 10) return {key: "morning", label: "早上", hint: "记体重、睡眠，顺手看一眼今天目标"};
    if (hour >= 10 && hour < 14) return {key: "noon", label: "中午", hint: "记午餐；早上没记的话，趁现在补上体重"};
    if (hour >= 14 && hour < 17) return {key: "afternoon", label: "下午", hint: "有加餐或训练就记一笔，晚上会轻松很多"};
    if (hour >= 17 && hour < 22) return {key: "evening", label: "晚上", hint: "记晚餐 + 训练，再看一眼今天还差多少"};
    return {key: "night", label: "夜里", hint: "只补记录，不追额度；睡够比凑数字重要"};
  }
  /** 今天的状况条目（只读）：体检结论 + 能量/宏量信号。 */
  let todayActionCursor = 0;
  /**
   * 今天页唯一的一条行动行（2026-11-22 四模块清单之一）：
   * 左半执行当前那条 primary，右半 1/N › 打开「今天的状况」半屏——
   * 原来分居两处的 #slot-hint（下一步）与 #status-strip（状态轮播）在这里合一。
   */
  function todayActionItems() {
    const agenda = typeof todayAgendaState === "function" ? todayAgendaState() : null;
    const items = [];
    if (agenda && agenda.primary) items.push({label: agenda.primary.label, target: agenda.primary.target, tone: "info"});
    if (agenda && Array.isArray(agenda.secondary)) {
      for (const item of agenda.secondary) {
        if (item && item.label) items.push({label: item.label, target: item.target || "", tone: "info"});
      }
    }
    const live = activeDate === localDate();
    const missing = live ? missingMealSlots(activeDate, new Date()) : [];
    for (const item of missing) items.push({label: "补记" + item.label, target: "meal-text", tone: "warn"});
    return items;
  }
  function renderTodayAction() {
    const text = $("#today-focus-text"), basis = $("#today-focus-basis"), more = $("#today-action-more");
    if (!text) return;
    const items = todayActionItems();
    let trained = false, hasFood = false, proteinNow = null, proteinMin = null;
    let caloriesNow = null, calorieRange = null, fatNow = null, fatMax = null, sleepHours = null, sleepAvg7 = null, sleepNights = 0, plannedToday = false, load = null;
    try {
      const meals = (state.meals || []).filter(meal => meal && meal.date === activeDate);
      hasFood = meals.length > 0;
      const totals = typeof totalsFor === "function" ? totalsFor(meals) : null;
      proteinNow = totals ? number(totals.protein) : null;
      caloriesNow = totals ? number(totals.calories) : null;
      fatNow = totals ? number(totals.fat) : null;
      const profile = typeof effectiveProfileForDate === "function" ? effectiveProfileForDate(activeDate) : null;
      proteinMin = profile ? number(profile.proteinMin) : null;
      fatMax = profile ? number(profile.fatMax) : null;
      calorieRange = profile && profile.intakeRange && !profile.intakeRange.unset && number(profile.intakeRange.max) !== null ? profile.intakeRange : null;
      const habit = (state.habits || []).find(row => row && row.date === activeDate);
      trained = !!(habit && Array.isArray(habit.exercises) && habit.exercises.length);
      sleepHours = habit ? number(habit.sleep) : null;
      try {
        let sleepSum = 0;
        for (const row of (state.habits || [])) {
          if (!row || !row.date || row.date > activeDate) continue;
          const gap = Math.round((new Date(activeDate + "T00:00:00") - new Date(row.date + "T00:00:00")) / 86400000);
          const value = number(row.sleep);
          if (gap >= 0 && gap <= 6 && value !== null && value > 0) {sleepSum += value; sleepNights += 1;}
        }
        if (sleepNights) sleepAvg7 = Math.round(sleepSum / sleepNights * 10) / 10;
      } catch {}
      try {plannedToday = typeof lastWeekPlan !== "undefined" && !!(lastWeekPlan && Array.isArray(lastWeekPlan.days) && lastWeekPlan.days.some(day => day && day.date === activeDate));} catch {}
      try {
        const stats = typeof acwrFromDailyLoads === "function" && typeof dailyLoads === "function" ? acwrFromDailyLoads(dailyLoads(28), activeDate) : null;
        if (stats && Number.isFinite(Number(stats.ratio))) load = {flag: stats.flag, ratio: stats.ratio};
      } catch {}
    } catch {}
    const decision = typeof buildTodayDecision === "function" ? buildTodayDecision({
      agenda: items, trained, hasFood, mealsCount: (state.meals || []).filter(meal => meal && meal.date === activeDate).length, proteinNow, proteinMin, caloriesNow, calorieRange, fatNow, fatMax, sleepHours, sleepAvg7, sleepNights, plannedToday, load,
      trainingEnabled: typeof trainingEnabled === "function" ? trainingEnabled() : false,
      today: activeDate === localDate()
    }) : null;
    const model = decision || todayFocusModel({
      agenda: items,
      trained,
      hasFood,
      proteinNow,
      proteinMin,
      trainingEnabled: typeof trainingEnabled === "function" ? trainingEnabled() : false,
      today: activeDate === localDate(),
      mealsCount: (state.meals || []).filter(meal => meal && meal.date === activeDate).length,
      reasons: todayStatusList().map(item => item.text)
    });
    text.textContent = model.conclusion;
    const echoNode = $("#today-focus-echo");
    if (echoNode) {
      echoNode.textContent = model.echo || "";
      echoNode.hidden = !model.echo;
    }
    if (typeof TODAY_SIGNALS !== 'undefined' && TODAY_SIGNALS) TODAY_SIGNALS.focusConclusion = model.conclusion;
    const basisLines = [...new Set([...(model.reasons || []), ...todayStatusList().map(item => item.text)].filter(Boolean))];
    for (const id of ["#calorie-caption", "#calorie-basis"]) {
      const line = $(id)?.textContent?.trim();
      if (line && !basisLines.includes(line)) basisLines.push(line);
    }
    if (basis) basis.innerHTML = basisLines.slice(0, 5).map(line => `<p>${esc(line)}</p>`).join("") || '<p class="fine-print">记录还不多，先留下一笔，依据会跟着更新。</p>';
    const count = $("#today-action-count");
    if (count) count.textContent = items.length ? `${items.length} 条线索 ›` : "›";
    if (more) more.setAttribute("aria-label", `今天的状况，${items.length ? items.length + " 条线索" : "暂无待补项"}`);
    $$("#today-quick-actions .quick-chip").forEach(button => {
      const primary = button.dataset.quickKey === model.primaryKey;
      button.classList.toggle("quick-chip-primary", primary);
      button.classList.toggle("is-primary", primary);
      if (primary) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }
  /** 半屏「今天的状况」：状态轮播（手动翻，不自动转）+ 还要补的建议；只读，不改任何数据。 */
  function openDayBrief() {
    const sheet = $("#day-brief-sheet");
    if (!sheet) return;
    const statuses = todayStatusList();
    const list = $("#brief-list");
    if (list) {
      const rows = todayActionItems().slice(1);
      list.innerHTML = rows.length
        ? rows.map((item, index) =>
          `<button type="button" class="sheet-option" data-brief-index="${index}"><span class="sheet-option-label">${esc(item.label)}</span><span class="hub-arrow" aria-hidden="true">›</span></button>`).join("")
        : '<p class="fine-print">今天记录里的线索都在这里。</p>';
      list.querySelectorAll("[data-brief-index]").forEach(button => {
        button.addEventListener("click", () => {
          const item = rows[Number(button.dataset.briefIndex)];
          closeDayBrief();
          if (item && item.target && typeof openRecordTarget === "function") openRecordTarget(item.target);
        });
      });
    }
    const text = $("#brief-text"), count = $("#brief-count");
    const paint = () => {
      const item = statuses[briefCursor % Math.max(1, statuses.length)] || {text: "今天还没有可说的变化。", tone: "info"};
      if (text) text.textContent = item.text;
      const strip = $("#brief-strip");
      if (strip) strip.classList.toggle("is-warn", item.tone === "warn");
      if (count) count.textContent = statuses.length > 1 ? `${(briefCursor % statuses.length) + 1}/${statuses.length}` : "";
    };
    briefCursor = 0;
    paint();
    sheet.hidden = false;
    $("#brief-strip")?.setAttribute("role", statuses.length > 1 ? "button" : "group");
    $("#brief-strip")?.setAttribute("tabindex", statuses.length > 1 ? "0" : "-1");
    const advance = () => {
      if (statuses.length < 2) return;
      briefCursor = (briefCursor + 1) % statuses.length;
      paint();
    };
    const strip = $("#brief-strip");
    if (strip && !strip.dataset.briefWired) {
      strip.dataset.briefWired = "1";
      strip.addEventListener("click", advance);
      strip.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        advance();
      });
    }
    $("#brief-close")?.focus({preventScroll: true});
  }
  function closeDayBrief() {
    const sheet = $("#day-brief-sheet");
    if (sheet) sheet.hidden = true;
    $("#today-action-more")?.focus({preventScroll: true});
  }
  let briefCursor = 0;
  function installTodayAction() {
    const more = $("#today-action-more");
    if (!more || more.dataset.wired === "1") return;
    more.dataset.wired = "1";
    more.addEventListener("click", openDayBrief);
    $("#brief-close")?.addEventListener("click", closeDayBrief);
    $("#day-brief-sheet")?.addEventListener("click", event => {
      if (event.target === $("#day-brief-sheet")) closeDayBrief();
    });
    document.addEventListener("keydown", event => {
      const sheet = $("#day-brief-sheet");
      if (event.key === "Escape" && sheet && !sheet.hidden) closeDayBrief();
    });
  }
  /** Inside the range: clean greens, deeper near the centre. */
  function rangeColor(kcal, min, max) {
    const mid = (min + max) / 2, half = Math.max(1, (max - min) / 2);
    const t = Math.abs(kcal - mid) / half; // 0 centre .. 1 edge
    return `hsl(${Math.round(132 + 8 * t)} ${Math.round(26 - 6 * t)}% ${Math.round(63 + 5 * t)}%)`;
  }
  /** Below the floor turns amber, far below turns orange. */
  function underColor(kcal, min) {
    const t = Math.min(1, (min - kcal) / Math.max(200, min * 0.2));
    return `hsl(${Math.round(46 - 10 * t)} ${Math.round(38 + 8 * t)}% ${Math.round(70 - 4 * t)}%)`;
  }
  /** Above the cap turns warm immediately; 8% over is already full red. */
  function overColor(kcal, max) {
    const t = Math.min(1, (kcal - max) / Math.max(60, max * 0.08));
    return `hsl(${Math.round(20 - 12 * t)} ${Math.round(44 + 10 * t)}% ${Math.round(66 - 4 * t)}%)`;
  }
  function dietBarColor(kcal, min, max) {
    if (kcal > max) return overColor(kcal, max);
    if (kcal < min) return underColor(kcal, min);
    return rangeColor(kcal, min, max);
  }
  /** Training volume: growth is green (bigger = deeper), a drop warms up quickly. */
  function volumeColor(delta, previous) {
    const pct = previous > 0 ? delta / previous : 0;
    if (pct >= 0) return `hsl(${Math.round(134 - 10 * Math.min(1, pct / 0.15))} ${Math.round(36 - 8 * Math.min(1, pct / 0.15))}% ${Math.round(36 + 4 * Math.min(1, pct / 0.15))}%)`;
    const t = Math.min(1, -pct / 0.15);
    return `hsl(${Math.round(38 - 30 * t)} ${Math.round(60 + 6 * t)}% ${Math.round(48 - 4 * t)}%)`;
  }
  /** Observed weekly change vs the rate the plan implies. */
  function rateGoalColor(observed, planned) {
    const deviation = Math.abs(observed - planned) / Math.max(0.15, Math.abs(planned));
    if (deviation <= 0.6) return `hsl(${Math.round(140 - 26 * (deviation / 0.6))} 34% ${Math.round(38 + 3 * (deviation / 0.6))}%)`;
    const t = Math.min(1, (deviation - 0.6) / 1.4);
    return `hsl(${Math.round(40 - 34 * t)} ${Math.round(60 + 6 * t)}% ${Math.round(48 - 4 * t)}%)`;
  }
  /** True when the user told us they do not train, so training UI should not be shown at all. */
  function trainingEnabled() {
    const raw = state && state.profile ? String(state.profile.training ?? '') : '';
    return raw !== 'none';
  }
  /**
   * One day's training state, independent of the DOM.
   * `trained` wins over an old rest marker so a contradictory row can never hide real work.
   * A missing `training` field means "not recorded", not "rest".
   */
  function trainingStateFor(input) {
    const src = input || {};
    const exercises = Array.isArray(src.exercises) ? src.exercises : [];
    if (exercises.some(item => item && String(item.name || '').trim())) return 'trained';
    if (String(src.profileTraining ?? '') === 'none') return 'disabled';
    if (src.habitTraining === false || String(src.habitTraining ?? '') === 'false') return 'rest';
    if (src.hasPlan) {
      const planned = src.planDay && Array.isArray(src.planDay.exercises) ? src.planDay.exercises : [];
      return planned.some(item => item && String(item.name || '').trim()) ? 'planned' : 'plan-rest';
    }
    return 'unrecorded';
  }
  /** Hides every training-only block when the profile says 不健身. Idempotent. */
  /** 分段控件键盘可达：←/→ 在 [role=tablist] 内移动并激活，Home/End 跳首尾。 */
  function installSegmentKeys() {
    if (document.body.dataset.segmentKeys === "1") return;
    document.body.dataset.segmentKeys = "1";
    document.addEventListener("keydown", event => {
      const key = event.key;
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
      const bar = event.target.closest && event.target.closest('[role="tablist"]');
      if (!bar) return;
      const items = [...bar.querySelectorAll("[role=\"tab\"]:not([hidden])")];
      if (items.length < 2) return;
      const current = items.indexOf(document.activeElement);
      if (current < 0) return;
      event.preventDefault();
      let next = current;
      if (key === "ArrowRight") next = (current + 1) % items.length;
      else if (key === "ArrowLeft") next = (current - 1 + items.length) % items.length;
      else if (key === "Home") next = 0;
      else next = items.length - 1;
      items[next].focus();
      items[next].click();
    });
  }
  function hideTrainingTabs(on) {
    // 状态类留给 CSS：即使分段按钮被 JS 重建，display:none 依然生效。
    if (document.body) document.body.classList.toggle("no-training", !on);
    const selector = '[data-records-panel="training"], [data-trends-panel="training"], [data-go="training"], [data-focus="training"]';
    for (const node of document.querySelectorAll(selector)) node.hidden = !on;
    for (const id of ['record-panel-training', 'trend-panel-training']) {
      const node = document.getElementById(id);
      if (!node) continue;
      if (!on) { node.hidden = true; continue; }
      // 开启训练时不要强制显示：可见性归 switchRecordPanel / switchTrendPanel。
      // 旧写法 node.hidden = false 会在每次 applyTrainingVisibility 时把训练面板揭开，
      // 导致「身体」分段下也能看到训练计划（2026-10-29 修）。
      const isRecord = id === 'record-panel-training';
      const switcher = isRecord ? (typeof switchRecordPanel === 'function' ? switchRecordPanel : null)
                               : (typeof switchTrendPanel === 'function' ? switchTrendPanel : null);
      const active = document.querySelector((isRecord ? '[data-records-panel]' : '[data-trends-panel]') + '.active');
      if (switcher && active) switcher(active.dataset[isRecord ? 'recordsPanel' : 'trendsPanel']);
    }
  }
function applyTrainingVisibility() {
    const on = trainingEnabled();
    for (const id of ['training-log', 'training-advice', 'training-volume-card', 'week-plan-card', 'training-advice-order']) {
      const node = document.getElementById(id);
      if (node) node.hidden = !on;
    }
    hideTrainingTabs(on);
    // 分段按钮由 JS 在渲染后创建，这里再补一次，避免第一次调用时还找不到节点。
    if (typeof setTimeout === "function") setTimeout(() => hideTrainingTabs(trainingEnabled()), 0);
    if (!on) {
      const recordActive = document.querySelector('[data-records-panel].active');
      if (recordActive && recordActive.dataset.recordsPanel === "training") {
        const food = document.querySelector('[data-records-panel="food"]');
        if (food) food.click();
      }
      const trendActive = document.querySelector('[data-trends-panel].active');
      if (trendActive && trendActive.dataset.trendsPanel === "training") {
        const weight = document.querySelector('[data-trends-panel="weight"]');
        if (weight) weight.click();
      }
      const prefs = document.getElementById("plan-prefs");
      if (prefs) prefs.hidden = true;
    }
  }
