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
        if (typeof renderFoodMarks === 'function') renderFoodMarks();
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
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---------------------------------------------------------------------------------------------
  // 核心基座（00-09）：模块化命名空间 window.QH。
  // 之后每一片业务代码只认这三个入口，不再互相伸手：
  //   QH.define(name, api)  模块注册中心 —— 公开接口挂到 QH[name]；重复注册、未注册调用都是硬错误
  //   QH.bus                事件总线 —— 模块之间只发/收领域事件（QH.EVENTS），不互相调私有函数
  //   QH.select             只读聚合选择器 —— 读别人的数据只能拿到快照副本，改不到对方的 state
  // 这一片只用 window / console / 标准对象，不碰任何页面节点：tools/check-architecture.mjs 会把它
  // 单独放进 vm 里跑一遍，确认 QH.define / QH.bus / QH.select 在没有 DOM 的环境里也能用。
  // ---------------------------------------------------------------------------------------------
  if (!window.QH || typeof window.QH !== 'object') window.QH = {};
  const QH = window.QH;

  /** 模块名/选择器名：小写字母开头的小驼峰，避免 'Training' 与 'training' 各注册一份。 */
  const QH_NAME = /^[a-z][a-zA-Z0-9]{0,31}$/;
  /** 事件名：领域:动作，只收小写与连字符。 */
  const QH_EVENT_NAME = /^[a-z][a-z0-9]*:[a-z][a-z0-9-]*$/;
  /** 命名空间自己的入口，模块不许占用这些名字。 */
  const QH_RESERVED = new Set(['define', 'require', 'has', 'list', 'bus', 'select', 'storage', 'EVENTS', 'version', '_modules', '__registry']);
  /** 跨模块领域事件常量：业务代码只引用这些键，不要自己拼裸字符串。 */
  const QH_EVENTS = Object.freeze({
    TRAINING_SAVED: 'training:saved',
    DIET_SAVED: 'diet:saved',
    WEIGHT_SAVED: 'weight:saved',
    HABIT_UPDATED: 'habit:updated',
    PREFS_CHANGED: 'prefs:changed'
  });

  /**
   * 内部账本：模块表 / 监听器表 / 选择器表 / 存储键归属。
   * 挂在 QH 上但不进枚举（不污染调试时看到的 QH 结构）；同一份 QH 被二次装载时复用旧账本，
   * 不会把已经注册的模块和监听器清空。
   */
  const qhRegistry = (() => {
    const existing = Object.prototype.hasOwnProperty.call(QH, '__registry') ? QH.__registry : null;
    if (existing && existing.modules instanceof Map && existing.listeners instanceof Map
      && existing.selectors instanceof Map && existing.keys instanceof Map) return existing;
    const created = {modules: new Map(), listeners: new Map(), selectors: new Map(), keys: new Map()};
    Object.defineProperty(QH, '__registry', {value: created, enumerable: false, writable: false, configurable: false});
    return created;
  })();

  QH.version = QH.version || '1.0.0';
  QH.EVENTS = QH.EVENTS || QH_EVENTS;
  if (!QH._modules || typeof QH._modules !== 'object') QH._modules = Object.create(null);

  function qhName(value, kind) {
    const name = String(value ?? '');
    if (!QH_NAME.test(name)) throw new Error('[QH] ' + kind + '名不合法：' + name + '（只允许小写字母开头的字母数字）');
    return name;
  }

  function qhEventName(value) {
    const name = String(value ?? '');
    if (!QH_EVENT_NAME.test(name)) throw new Error('[QH.bus] 事件名不合法：' + name + '（形如 training:saved）');
    return name;
  }

  /**
   * 注册一个模块的公开接口。重复注册是硬错误——后一份静默覆盖前一份，正是「同名函数被吃掉」的老毛病。
   * 接口浅拷贝后冻结：调用方拿到的是只读契约，改不动模块的实现；开放数据只能由查询函数返回快照。
   */
  QH.define = function qhDefine(name, publicApi) {
    const moduleName = qhName(name, '模块');
    if (QH_RESERVED.has(moduleName)) throw new Error('[QH] 「' + moduleName + '」是命名空间保留名，不能当模块名');
    if (qhRegistry.modules.has(moduleName)) throw new Error('[QH] 模块重复注册：' + moduleName);
    if (!publicApi || (typeof publicApi !== 'object' && typeof publicApi !== 'function')) {
      throw new Error('[QH] 模块 ' + moduleName + ' 没有可挂载的公开接口');
    }
    for (const key of Object.keys(publicApi)) {
      const value = publicApi[key];
      const primitive = value === null || ['string', 'number', 'boolean', 'undefined'].includes(typeof value);
      if (typeof value !== 'function' && !primitive) {
        throw new Error('[QH] 模块 ' + moduleName + ' 的公开接口 ' + key + ' 只能是函数或原始值：数据请用查询函数返回快照');
      }
    }
    const api = Object.freeze(Object.assign({}, publicApi));
    qhRegistry.modules.set(moduleName, api);
    QH[moduleName] = api;
    QH._modules[moduleName] = Object.freeze({name: moduleName, methods: Object.freeze(Object.keys(api)), at: new Date().toISOString()});
    return api;
  };

  QH.has = name => qhRegistry.modules.has(String(name ?? ''));

  /** 取已注册模块；没注册就报错，避免「先调用后注册」的时序 bug 变成一堆 undefined is not a function。 */
  QH.require = function qhRequire(name) {
    const moduleName = String(name ?? '');
    const api = qhRegistry.modules.get(moduleName);
    if (!api) throw new Error('[QH] 模块未注册：' + moduleName + '（调用方必须等模块 define 之后再取）');
    return api;
  };

  QH.list = () => [...qhRegistry.modules.keys()];

  // ---- Event bus -------------------------------------------------------------------------------
  QH.bus = QH.bus || {};

  /** 订阅领域事件；返回退订句柄，页面卸载或模块重载时直接调它。 */
  QH.bus.on = function qhBusOn(event, handler) {
    const name = qhEventName(event);
    if (typeof handler !== 'function') throw new Error('[QH.bus] 监听器必须是函数：' + name);
    const list = qhRegistry.listeners.get(name) || [];
    list.push(handler);
    qhRegistry.listeners.set(name, list);
    return () => QH.bus.off(name, handler);
  };

  /** 退订：给 handler 只摘一个，不给 handler 就清空这个事件的整份订阅。 */
  QH.bus.off = function qhBusOff(event, handler) {
    const name = String(event ?? '');
    const list = qhRegistry.listeners.get(name);
    if (!list) return false;
    if (handler === undefined) { qhRegistry.listeners.delete(name); return true; }
    const at = list.indexOf(handler);
    if (at < 0) return false;
    list.splice(at, 1);
    if (!list.length) qhRegistry.listeners.delete(name);
    return true;
  };

  /**
   * 广播领域事件。单个监听器抛错只记日志、不向外抛：一个模块的分析逻辑炸了，不该连累保存动作。
   * 返回成功处理的监听器数；没人订阅时安静返回 0（这是正常状态，不是错误）。
   */
  QH.bus.emit = function qhBusEmit(event, payload) {
    const name = qhEventName(event);
    const list = qhRegistry.listeners.get(name);
    if (!list || !list.length) return 0;
    let delivered = 0;
    // 复制一份再派发：监听器内部退订/新增订阅不会打乱这一次遍历。
    for (const handler of list.slice()) {
      try { handler(payload); delivered += 1; }
      catch (error) {
        if (typeof console !== 'undefined' && console.error) console.error('[QH.bus] 监听器异常已隔离：' + name, error);
      }
    }
    return delivered;
  };

  QH.bus.count = event => (qhRegistry.listeners.get(String(event ?? '')) || []).length;

  // ---- Read-only selectors ---------------------------------------------------------------------
  /**
   * 快照克隆：普通对象与数组逐层复制并冻结，Date 转 ISO 字符串，循环引用与过深层级截断成 null。
   * 关键是「复制」——冻结别人的活 state 会让保存动作之后再也写不进去，那是比越界更糟的事故。
   */
  function qhSnapshot(value, depth, seen) {
    if (value === null || typeof value !== 'object') return value;
    if (depth > 6) return null;
    const path = seen || new Set();
    if (path.has(value)) return null;
    path.add(value);
    let out;
    if (Array.isArray(value)) out = value.map(item => qhSnapshot(item, depth + 1, path));
    else if (value instanceof Date) out = Number.isNaN(value.getTime()) ? null : value.toISOString();
    else {
      out = {};
      for (const key of Object.keys(value)) out[key] = qhSnapshot(value[key], depth + 1, path);
    }
    path.delete(value);
    return Object.freeze(out);
  }

  QH.select = QH.select || {};

  /** 注册一个只读选择器：reader 只在被读的时候求值，返回值一律走快照克隆。 */
  QH.select.define = function qhSelectDefine(name, reader) {
    const selectorName = qhName(name, '选择器');
    if (typeof reader !== 'function') throw new Error('[QH.select] 选择器必须是函数：' + selectorName);
    if (qhRegistry.selectors.has(selectorName)) throw new Error('[QH.select] 选择器重复注册：' + selectorName);
    qhRegistry.selectors.set(selectorName, reader);
    return selectorName;
  };

  QH.select.has = name => qhRegistry.selectors.has(String(name ?? ''));
  QH.select.list = () => [...qhRegistry.selectors.keys()];

  QH.select.get = function qhSelectGet(name) {
    const selectorName = String(name ?? '');
    const reader = qhRegistry.selectors.get(selectorName);
    if (!reader) throw new Error('[QH.select] 未注册的选择器：' + selectorName);
    return qhSnapshot(reader(), 0, null);
  };

  /** 一次取全部：任一个选择器抛错就记 null，不让一处坏数据拖垮整份快照。 */
  QH.select.snapshot = function qhSelectSnapshot() {
    const out = {};
    for (const [name, reader] of qhRegistry.selectors) {
      try { out[name] = qhSnapshot(reader(), 0, null); }
      catch (error) {
        out[name] = null;
        if (typeof console !== 'undefined' && console.error) console.error('[QH.select] 选择器异常已隔离：' + name, error);
      }
    }
    return Object.freeze(out);
  };

  // ---- Storage key ownership -------------------------------------------------------------------
  /**
   * localStorage 键归属：谁的键谁写。两个模块改同一个键，早晚变成「我保存你覆盖」。
   * 约定是 claim 声明归属、写之前 assertWrite；没被认领的键保持现状，不追溯历史代码。
   */
  QH.storage = QH.storage || {};

  QH.storage.claim = function qhStorageClaim(module, keys) {
    const owner = qhName(module, '模块');
    const list = Array.isArray(keys) ? keys : [keys];
    for (const key of list) {
      const name = String(key ?? '');
      if (!name) throw new Error('[QH.storage] 键名不能为空（模块 ' + owner + '）');
      const current = qhRegistry.keys.get(name);
      if (current && current !== owner) throw new Error('[QH.storage] 键已被 ' + current + ' 认领：' + name);
      qhRegistry.keys.set(name, owner);
    }
    return list.length;
  };

  QH.storage.ownerOf = key => qhRegistry.keys.get(String(key ?? '')) || null;

  QH.storage.assertWrite = function qhStorageAssertWrite(module, key) {
    const owner = qhRegistry.keys.get(String(key ?? ''));
    if (owner && owner !== String(module ?? '')) throw new Error('[QH.storage] ' + module + ' 不能写 ' + owner + ' 的键：' + key);
    return true;
  };
  /* 06-head-photo-vision（00-09 核心基座）
   * 契约：照片元数据/拍摄时间与餐食口语时间解析、视觉识读统一校验；
   * normaliseVision 只校验与统计（越界/非数字丢弃并记 rejected、缺失保持缺失），不写库、不改写真值；
   * 仅 showPhotoTime 更新对应的只读显示节点。由 00-head 拆出（2026-12-16 P1），旧全局名保留，
   * 并注册 QH 模块 photoVision 供其他模块调用。
   */
  function photoMeta(value) {
    const source = ['camera','exif','exif-local'].includes(value?.photoTimeSource) ? value.photoTimeSource : 'unknown';
    const raw = value?.photoTakenAt;
    const time = source !== 'unknown' && typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(raw) && Number.isFinite(Date.parse(raw)) ? raw : null;
    return {photoTakenAt:time,photoTimeSource:time ? source : 'unknown'};
  }
  function photoTimeLabel(meta) {
    return meta?.photoTakenAt ? `拍摄时间：${new Date(meta.photoTakenAt).toLocaleString('zh-CN')}${meta.photoTimeSource === 'exif-local' ? '（原照片未注明时区，按本机时区解释，请核对）' : ''}` : '拍摄时间未知；请手动核对饮食日期，不以导入时间代替拍摄时间。';
  }
  function showPhotoTime(target, meta) {
    const node = $(`#${target}-photo-time`); if (node) node.textContent = photoTimeLabel(meta);
  }

  /** The wall clock written on the photo: an offset in the string is the camera's own zone. */
  function photoWallClock(meta) {
    const iso = meta?.photoTakenAt;
    if (typeof iso !== 'string' || iso.length < 16) return null;
    const clock = iso.slice(11, 16);
    return clockPattern.test(clock) ? clock : null;
  }
  /** Spoken Chinese numerals, e.g. 「早上七点」「晚上十点半」. */
  function chineseHour(text) {
    const digits = {一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
    if (!text) return null;
    if (text.includes('十')) {
      const parts = text.split('十');
      const tens = parts[0] === '' ? 1 : (digits[parts[0]] ?? null);
      const ones = parts[1] === '' || parts[1] === undefined ? 0 : (digits[parts[1]] ?? null);
      if (tens === null || ones === null) return null;
      return tens * 10 + ones;
    }
    return digits[text] ?? null;
  }
  /** 上午/下午/晚上/凌晨 around a stated hour. */
  function adjustHour(hour, before) {
    if (/下午|晚上|傍晚|夜/.test(before) && hour < 12) return hour + 12;
    if (/凌晨/.test(before) && hour === 12) return 0;
    return hour;
  }

  /**
   * 视觉识读的统一契约（2026-11-22 第七轮）：秤面与餐食两个端点都先过这里，
   * 越界/非数字一律丢弃并记下来，不让脏值进表单；缺失保持缺失，不编造。
   */
  const VISION_FIELD_LIMITS = {weight: [20, 300], bodyFat: [1, 70], muscle: [5, 120], visceralFat: [1, 60], bmr: [500, 6000]};
  const VISION_ITEM_LIMITS = {grams: [0, 5000], kcal: [0, 5000], protein: [0, 500], fat: [0, 500], carbs: [0, 500]};
  function normaliseVision(data, kind) {
    const out = {kind: kind || 'scale', fields: {}, items: [], notes: [], rejected: []};
    const source = data && typeof data === 'object' ? data : {};
    const fields = source.fields && typeof source.fields === 'object' ? source.fields : source;
    for (const [key, [min, max]] of Object.entries(VISION_FIELD_LIMITS)) {
      const raw = fields[key];
      if (raw === undefined || raw === null || raw === '') continue;
      const value = Number(raw);
      if (!Number.isFinite(value)) { out.rejected.push({path: key, reason: '不是数字'}); continue; }
      if (value < min || value > max) { out.rejected.push({path: key, reason: `超出 ${min}–${max}`}); continue; }
      out.fields[key] = value;
    }
    const items = Array.isArray(source.items) ? source.items.slice(0, 24) : [];
    if (Array.isArray(source.items) && source.items.length > 24) out.rejected.push({path: 'items', reason: '超过 24 条'});
    for (const item of items) {
      if (!item || typeof item !== 'object') { out.rejected.push({path: 'items', reason: '格式不对'}); continue; }
      const name = String(item.name || '').trim().slice(0, 60);
      if (!name) { out.rejected.push({path: 'items', reason: '缺少名称'}); continue; }
      const row = {name};
      for (const [key, [min, max]] of Object.entries(VISION_ITEM_LIMITS)) {
        const raw = item[key];
        if (raw === undefined || raw === null || raw === '') continue;
        const value = Number(raw);
        if (!Number.isFinite(value) || value < min || value > max) {
          out.rejected.push({path: `items.${name}.${key}`, reason: `超出 ${min}–${max}`});
          continue;
        }
        row[key] = key === 'grams' ? Math.round(value) : Math.round(value * 10) / 10;
      }
      out.items.push(row);
    }
    if (Array.isArray(source.notes)) out.notes = source.notes.map(text => String(text)).filter(Boolean).slice(0, 6);
    return out;
  }

  // 显式模块契约：照片/时间/视觉识读校验入口，调用方通过 QH.require('photoVision') 使用。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('photoVision')) {
    QH.define('photoVision', {
      photoMeta,
      photoTimeLabel,
      showPhotoTime,
      photoWallClock,
      chineseHour,
      adjustHour,
      normaliseVision
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 状态 API、底部弹层/长按/确认、外部授权、连接状态与设置，以及「我的」导航/术语解释。
  // 2026-12-19 从 00-head 纯搬家；本片只放函数声明与仅被函数运行时读取的绑定，保持 00 首屏初始化顺序。

  async function api(path, body, method) {
    const controller = new AbortController();
    if (typeof recordAiEgress === 'function') recordAiEgress(path, body);
    // 流式接口由适配器自己等 120 秒（超时会清理回调）；页面层若仍按 90 秒中止，会误判超时并再发一次付费请求。
    const timer = setTimeout(() => controller.abort(), /\/stream$/.test(String(path)) ? 150000 : 90000);
    try {
      const response = await fetch(path, {method:method || (body === undefined ? 'GET' : 'POST'), headers:body === undefined ? {'Accept':'application/json'} : {'Accept':'application/json','Content-Type':'application/json'}, body:body === undefined ? undefined : JSON.stringify(body), cache:'no-store', signal:controller.signal});
      let data = null;
      if (response.status !== 204) {
        const text = await response.text();
        if (text) { try {data = JSON.parse(text);} catch {if (response.ok) throw new Error('手机返回的数据无法读取，请重新打开应用。');} }
      }
      if (!response.ok) throw new Error(data?.error || `请求未成功（${response.status}）。请检查输入或手机本地存储后重试。`);
      return data;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('请求超时。保存可能已写入手机，请先刷新检查，避免重复提交。');
      if (error instanceof TypeError) throw new Error('无法读取手机存储。请重新打开应用；本地记录不需要网络。');
      throw error;
    } finally {clearTimeout(timer);}
  }
  // ---- Bottom sheet ---------------------------------------------------------------------------
  // The platform draws <select> as a plain white dialog with system radio buttons, which clashes
  // with this app, and a long-press needs a place for its actions. Both use one sheet built from
  // the app's own tokens: same radii, same mint accents, same list rows.
  let sheetResolve = null, sheetReturnFocus = null;
  // Inline SVG copies of the semantic icons (currentColor). Loaded via <img> an SVG cannot inherit
  // the page colour and renders black; inline markup follows the surrounding CSS colour instead.
  const svgIcon = paths => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
  const SVG_ICONS = {
    'icon-copy.svg': svgIcon('<rect x="8.5" y="8.5" width="11" height="12" rx="2.5"/><path d="M15.5 5.5H7A2.5 2.5 0 0 0 4.5 8v9"/>'),
    'icon-select.svg': svgIcon('<path d="M12 5v14M9.5 5h5M9.5 19h5"/>'),
    'icon-bookmark.svg': svgIcon('<path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1Z"/>'),
    'icon-trash.svg': svgIcon('<path d="M4.5 7h15"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9L17.5 7"/><path d="M10.5 10.5v6M13.5 10.5v6"/>'),
    'icon-check.svg': svgIcon('<path d="m5 12.5 4.5 4.5L19 7"/>'),
    'icon-nutrient-protein.svg': svgIcon('<ellipse cx="12" cy="12.5" rx="6" ry="8"/>'),
    'icon-nutrient-fat.svg': svgIcon('<path d="M12 3c4.5 4.9 6.5 8.5 6.5 11a6.5 6.5 0 0 1-13 0c0-2.5 2-6.1 6.5-11Z"/>'),
    'icon-nutrient-carb.svg': svgIcon('<path d="M4.5 11.5h15a7.5 7.5 0 0 1-15 0Z"/><path d="M8 19.5h8"/><path d="M15.5 9.5l5-5.5"/>'),
    'icon-energy.svg': svgIcon('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z"/>'),
    'icon-meal.svg': svgIcon('<path d="M3.5 12h17a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7Z"/><path d="M6 4v4M8 4v4M10 4v4M6 8a2 2 0 0 0 4 0M8 10v2"/><path d="M17 4v7M17 7c2 0 3-1 3-3"/>'),
    'icon-glyph-balance.svg': svgIcon('<path d="M12 4v16"/><path d="M4 8h16"/><path d="M7 8l-3 6h6z"/><path d="M17 8l-3 6h6z"/><path d="M8 20h8"/>'),
    'icon-glyph-training.svg': svgIcon('<path d="M4 10v4M7 7v10M17 7v10M20 10v4M7 12h10"/>'),
    'icon-glyph-leaf.svg': svgIcon('<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14H5z"/><path d="M5 19c4-4 7-6 11-8"/>'),
    'icon-glyph-ring.svg': svgIcon('<circle cx="12" cy="12" r="8"/><path d="M12 4v3"/><path d="M12 20v-3"/>'),
    'icon-habit-sleep.svg': svgIcon('<path d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8.2 8.2 0 1 0 9.8 9.8z"/>'),
    'icon-habit-sleep.svg': svgIcon('<path d="M19.5 14.3A8 8 0 0 1 9.7 4.5a8.2 8.2 0 1 0 9.8 9.8z"/>'),
    'icon-water.svg': svgIcon('<path d="M6 3.5h12l-1.5 15a1.5 1.5 0 0 1-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5Z"/><path d="M6.8 12.5h10.4"/>'),
    'icon-warn.svg': svgIcon('<path d="M10.2 4.1a2.1 2.1 0 0 1 3.6 0l6.3 11a2.1 2.1 0 0 1-1.8 3.1H5.7a2.1 2.1 0 0 1-1.8-3.1Z"/><path d="M12 9v4"/><path d="M12 16.4h.01"/>'),
    'icon-tip.svg': svgIcon('<circle cx="12" cy="10" r="5.5"/><path d="M9.5 18h5M10.5 21h3"/><path d="M12 3v2"/>'),
    'icon-habit-steps.svg': svgIcon('<path d="M7 19.5c-1.6 0-2.4-1.2-2.4-3 0-2.1 1-3.5 2.1-4.4.9-.8 1.5-1.5 1.7-2.8.1-.9.6-1.4 1.3-1.4 1 0 1.5.8 1.3 2-.2 1.4-.8 2.3-.8 3.3 0 .9.5 1.4 1.4 1.9 1.1.6 1.7 1.5 1.7 2.7 0 1.5-1 2.7-2.7 2.7"/><path d="M5.2 16.8h4.2"/>'),
    'icon-gallery.svg': svgIcon('<rect x="6" y="4.5" width="13.5" height="15" rx="2.5"/><path d="M4.5 8v9a2.5 2.5 0 0 0 2.5 2.5h9.5"/><circle cx="10.5" cy="9" r="1.5"/><path d="m7.5 16 3.2-3 2.6 2.2 2-2 2.2 2.8"/>'),
    'icon-glyph-camera.svg': svgIcon('<path d="M6 8h2l1.5-3h5L16 8h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="3.5"/>'),
    'icon-glyph-chat.svg': svgIcon('<path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-5l-4 3v-3H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><path d="M8 13c2.2-3.2 4.7-4.7 8-5"/><path d="M8 13c2.1 0 4.2 1 6 3"/>'),
    'icon-glyph-trends.svg': svgIcon('<circle cx="12" cy="12" r="8"/><path d="m7 15 3-3 2 2 5-6"/><path d="M14 8h3v3"/>'),
    'icon-mic.svg': svgIcon('<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Z"/><path d="M5.5 12a6.5 6.5 0 0 0 13 0"/><path d="M12 18.5V21M8.5 21h7"/>'),
    'icon-nav-back.svg': svgIcon('<path d="M14.5 6.5 9 12l5.5 5.5"/>'),
    'icon-nav-profile.svg': svgIcon('<circle cx="12" cy="8" r="4"/><path d="M4 20v-.8a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5V20"/>'),
    'icon-refresh.svg': svgIcon('<path d="M14.9 5.6A7.5 7.5 0 1 0 12 19.5"/><path d="M18.1 3.1l.76 5.09-5.1-.72"/>'),
  };
  /** Inline markup for tinted symbols; every monochrome icon resolves to currentColor inline SVG. */
  const iconMarkup = name => SVG_ICONS[name] || `<img src="./${esc(name)}" alt="" width="24" height="24">`;
  function sheetOpen() {const root = $('#action-sheet'); return !!root && !root.hidden;}
  function openSheet(config) {
    const root = $('#action-sheet');
    if (!root) return Promise.resolve(null);
    clearSelectionMode();
    if (sheetResolve) {const previous = sheetResolve; sheetResolve = null; previous(null);}
    sheetReturnFocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    $('#action-sheet-title').textContent = config?.title || '';
    $('#action-sheet-list').innerHTML = (config?.options || []).map((option, index) =>
      `<button type="button" class="sheet-option${option.current ? ' is-current' : ''}${option.danger ? ' is-danger' : ''}" data-sheet-index="${index}" role="menuitem">`
      + `<span class="sheet-option-icon" aria-hidden="true">${option.icon ? iconMarkup(option.icon) : ''}</span>`
      + `<span class="sheet-option-label">${esc(option.label)}</span>`
      + `${option.current ? `<span class="inline-icon" aria-hidden="true">${SVG_ICONS['icon-check.svg']}</span>` : ''}</button>`).join('');
    root.hidden = false;
    setTimeout(() => {
      const first = $('#action-sheet-list [data-sheet-index]');
      if (!root.hidden && first && typeof first.focus === 'function') first.focus({preventScroll: true});
    }, 0);
    return new Promise(resolve => {sheetResolve = resolve;});
  }
  function closeSheet(result) {
    const root = $('#action-sheet');
    if (root) root.hidden = true;
    const returnTo = sheetReturnFocus; sheetReturnFocus = null;
    if (returnTo && returnTo.isConnected && typeof returnTo.focus === 'function') returnTo.focus({preventScroll: true});
    const resolve = sheetResolve; sheetResolve = null;
    if (resolve) resolve(result === undefined ? null : result);
  }
  $('#action-sheet').addEventListener('click', event => {
    if (event.target === $('#action-sheet')) {closeSheet(null); return;}
    const option = event.target.closest('[data-sheet-index]');
    if (!option) return;
    closeSheet(Number(option.dataset.sheetIndex));
  });
  $('#action-sheet-cancel').addEventListener('click', () => closeSheet(null));
  document.addEventListener('keydown', event => {if (event.key === 'Escape' && sheetOpen()) closeSheet(null);});

  // ---- Custom dropdown -------------------------------------------------------------------------
  /** The label text that belongs to a control, taken from its own label's text node. */
  function fieldLabelFor(control) {
    const label = control.closest('label');
    if (!label) return '请选择';
    const text = [...label.childNodes].find(node => node.nodeType === 3 && node.textContent.trim());
    return text ? text.textContent.trim().replace(/[·：:]$/, '') : '请选择';
  }
  async function chooseFromSelect(select) {
    if (sheetOpen()) return;
    const options = [...select.options].map((option, index) => ({
      label: option.textContent.trim(), current: option.value === select.value, disabled: option.disabled, index,
    }));
    const choice = await openSheet({title: fieldLabelFor(select), options});
    if (choice === null) return;
    const option = select.options[choice];
    if (!option || option.disabled) return;
    if (option.value === select.value) return;
    select.value = option.value;
    // Existing handlers (provider switch, trend range, goal) all listen for change.
    select.dispatchEvent(new Event('change', {bubbles: true}));
  }
  // touchstart is what reliably suppresses the platform popup on Android; mousedown covers mice.
  document.addEventListener('touchstart', event => {
    const select = event.target.closest?.('select');
    if (!select) return;
    event.preventDefault();
    chooseFromSelect(select).catch(() => {});
  }, {passive: false});
  document.addEventListener('mousedown', event => {
    const select = event.target.closest?.('select');
    if (!select) return;
    event.preventDefault();
    chooseFromSelect(select).catch(() => {});
  });
  document.addEventListener('keydown', event => {
    if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const select = event.target.closest?.('select');
    if (!select) return;
    event.preventDefault();
    chooseFromSelect(select).catch(() => {});
  });

  // ---- Long-press actions ----------------------------------------------------------------------
  const LONG_PRESS_MS = 520;
  let pressTimer = null, pressRow = null, pressMoved = false;

  function copyText(text) {
    const value = String(text || '');
    if (!value) return false;
    try {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.copyText === 'function' && bridge.copyText(value) === true) {notice('已复制到剪贴板。'); return true;}
    } catch {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(() => notice('已复制到剪贴板。')).catch(() => notice('复制失败，可用「选择文字」后手动复制。', true));
        return true;
      }
    } catch {}
    notice('当前环境不能直接复制，可用「选择文字」后手动复制。', true);
    return false;
  }
  // Chromium still starts its own word selection on a long press even with user-select:none, which
  // puts a system toolbar on top of the sheet. A selection that starts inside a long-pressable row
  // is therefore collapsed at once, unless the user explicitly asked for "选择文字".
  let allowSelection = false;
  document.addEventListener('selectionchange', () => {
    if (allowSelection) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    const node = selection.anchorNode;
    const element = node && (node.nodeType === 1 ? node : node.parentElement);
    if (element && element.closest && element.closest('[data-long-press]')) {
      try {selection.removeAllRanges();} catch {}
    }
  });
  function clearSelectionMode() {
    allowSelection = false;
    if (typeof $$ === 'function') $$('.is-selecting').forEach(row => row.classList.remove('is-selecting'));
    stopCollapse();
  }
  /**
   * Chromium's long-press gesture selects a word even where user-select is none, and the system
   * toolbar then floats above the sheet. Collapsing that selection for a short, bounded window
   * keeps the popup away and never touches a selection the user explicitly asked for.
   */
  let collapseTimer = null;
  function stopCollapse() {if (collapseTimer) {clearInterval(collapseTimer); collapseTimer = null;}}
  function collapseRowSelectionSoon(windowMs) {
    if (collapseTimer) return;
    const until = Date.now() + (windowMs || 1500);
    collapseTimer = setInterval(() => {
      if (allowSelection || Date.now() > until) {stopCollapse(); return;}
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;
      const node = selection.anchorNode;
      const element = node && (node.nodeType === 1 ? node : node.parentElement);
      if (element && element.closest && element.closest('[data-long-press]')) {
        try {selection.removeAllRanges();} catch {}
      }
    }, 40);
  }
  /** Hands the row over to the platform's own selection handles, which is what "选择文字" means here. */
  function selectRowText(row) {
    try {
      clearSelectionMode();
      allowSelection = true;
      row.classList.add('is-selecting');
      const body = row.querySelector('.row-body') || row;
      if (!body.hasAttribute('tabindex')) body.setAttribute('tabindex', '-1');
      body.focus({preventScroll: true});
      const range = document.createRange();
      range.selectNodeContents(body);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice('已选中内容，可用系统菜单复制。');
    } catch {notice('无法进入选择模式，请改用「复制文本」。', true);}
  }
  const chatRecordText = row => `问：${row.question || ''}\n答：${row.answer || ''}\n（${row.date || ''}）`;
  const mealRecordText = row => {
    const parts = [row.name || '未命名餐食', row.date || '', clockPattern.test(String(row.mealTime || '')) ? row.mealTime : '', mealNames[row.mealType] || '']
      .filter(Boolean).join(' · ');
    return `${parts}\n热量 ${fmt(row.calories, 0)} kcal · 蛋白 ${fmt(row.protein)}g · 脂肪 ${fmt(row.fat)}g · 碳水 ${fmt(row.carbs)}g`;
  };
  async function toggleFavorite(kind, record) {
    const next = {...record, favorite: record.favorite !== true};
    // 更新已有餐食时不能带首次确认用的 estimateId：原生把它当幂等键，会把整条更新静默退回旧记录。
    if (kind !== 'chat') {delete next.estimateId; delete next.draftId;}
    try {
      await api(kind === 'chat' ? '/api/chats' : '/api/meals', next);
      await loadState({quiet: true});
      notice(next.favorite ? '已收藏，可用「只看收藏」筛选。' : '已取消收藏。');
    } catch (error) {notice(error.message, true);}
  }
  async function showRowActions(row) {
    const longPress = String(row.dataset.longPress || '');
    const sep = longPress.indexOf(':');
    const kind = sep >= 0 ? longPress.slice(0, sep) : longPress;
    const id = sep >= 0 ? longPress.slice(sep + 1) : '';
    // 「常吃的一餐」长按只管理回忆卡是否展示，绝不删除原始饮食记录。
    if (kind === 'meal-memory') {
      let key = id;
      try { key = decodeURIComponent(id); } catch {}
      const memoryRows = typeof buildMealMemory === 'function' ? buildMealMemory(state.meals, 3) : [];
      const memory = memoryRows.find(item => item.key === key);
      if (!memory) return;
      const choice = await openSheet({title: memory.name || '常吃的一餐', options: [{label: '不再展示', icon: 'icon-trash.svg'}]});
      if (choice !== 0) return;
      if (typeof hideMealMemory === 'function') hideMealMemory(key);
      if (typeof renderMealMemory === 'function') renderMealMemory();
      notice('已从「常吃的一餐」隐藏「' + (memory.name || '这道餐') + '」，原始饮食记录保留。', false, {label: '撤销', run: () => {
        if (typeof restoreMealMemory === 'function') restoreMealMemory(key);
        if (typeof renderMealMemory === 'function') renderMealMemory();
        notice('已恢复显示。');
      }});
      return;
    }
    const record = kind === 'chat'
      ? (state.chats || []).find(item => String(item.id) === id)
      : (state.meals || []).find(item => String(item.id) === id);
    if (!record) return;
    const favorite = record.favorite === true;
    // 问答的两个动作原本常驻在每条记录下面，一屏六颗按钮；现在只在长按菜单里出现一次。
    const chatExtras = kind === 'chat'
      ? [
        {label: '重新生成', icon: 'icon-refresh.svg'},
        {label: unhelpfulChats.has(id) ? '已标记没用' : '这条没用', icon: 'icon-warn.svg'},
        {label: '记为偏好', icon: 'icon-bookmark.svg'},
      ]
      : [];
    const options = [
      {label: '复制文本', icon: 'icon-copy.svg'},
      {label: '选择文字', icon: 'icon-select.svg'},
      {label: favorite ? '取消收藏' : '收藏', icon: 'icon-bookmark.svg'},
      ...chatExtras,
      {label: '删除', icon: 'icon-trash.svg', danger: true},
    ];
    const deleteIndex = options.length - 1;
    const choice = await openSheet({
      title: kind === 'chat' ? '问答记录' : (record.name || '餐食记录'),
      options,
    });
    if (choice === null) return;
    if (choice === 0) {copyText(kind === 'chat' ? chatRecordText(record) : mealRecordText(record)); return;}
    if (choice === 1) {selectRowText(row); return;}
    if (choice === 2) {await toggleFavorite(kind, record); return;}
    if (kind === 'chat' && choice === 3) {regenerateChat(id).catch(error => notice(error.message, true)); return;}
    if (kind === 'chat' && choice === 4) {markUnhelpful(id); return;}
    if (kind === 'chat' && choice === 5) {addPreferenceFromChat(record); return;}
    if (choice === deleteIndex) {
      const label = kind === 'chat' ? '这条问答记录' : (record.name || '这条餐食记录');
      if (!await askConfirm(`删除${label}？此操作无法撤销。`, {title: '删除记录', ok: '删除', danger: true})) return;
      try {
        await api(`/api/${kind === 'chat' ? 'chatlog' : 'meals'}/${encodeURIComponent(id)}`, undefined, 'DELETE');
        await loadState({quiet: true});
        notice('已删除。');
      } catch (error) {notice(error.message, true);}
    }
  }
  function cancelPress() {if (pressTimer) {clearTimeout(pressTimer); pressTimer = null;} pressRow = null;}
  document.addEventListener('touchstart', event => {
    const row = event.target.closest?.('[data-long-press]');
    if (!row) return;
    pressMoved = false; pressRow = row;
    cancelPress();
    pressRow = row;
    pressTimer = setTimeout(() => {pressTimer = null; if (!pressMoved && pressRow) {collapseRowSelectionSoon(); showRowActions(pressRow).catch(() => {});}}, LONG_PRESS_MS);
  }, {passive: true});
  document.addEventListener('touchmove', () => {pressMoved = true; cancelPress();}, {passive: true});
  ['touchend', 'touchcancel'].forEach(type => document.addEventListener(type, () => cancelPress(), {passive: true}));
  // Long-pressing a link or a selection would otherwise show the browser's own menu.
  document.addEventListener('contextmenu', event => {
    const row = event.target.closest?.('[data-long-press]');
    if (!row) return;
    event.preventDefault();
    collapseRowSelectionSoon();
    showRowActions(row).catch(() => {});
  });

  function connection() {
    const node = $('#connection-status');
    if (!node) return;
    const offline = !loaded;
    const demo = loaded && !window.QinghengAdapter.hasNative();
    node.classList.toggle('offline', offline);
    // 常驻的「已保存到手机」没信息量（数据本来就在本机），刚好还会被误读成已备份到云。
    // 只在「还没加载完」与「非 APK 本地模式」这两种真需要说明的情况下才显示。
    node.hidden = !offline && !demo;
    node.textContent = offline ? (loadFailed ? '本地记录加载失败：点上方的「重新加载」再试' : '正在加载本地记录') : demo ? (window.__QINGHENG_DESKTOP__ ? '电脑本地版' : '浏览器本地演示') : '';
  }
  function populate(form, values) {for (const [key, value] of Object.entries(values || {})) {const control = form.elements.namedItem(key); if (!control || control.type === 'password' || control.type === 'checkbox') continue; control.value = value ?? '';}}
  let selectedProvider = 'deepseek';
  const consentStorageKey = 'qingheng.consent.onetime';
  const consentIds = new Set(['advice','estimate','chat']);
  function readConsent(){try{return new Set(JSON.parse(localStorage.getItem(consentStorageKey)||'[]').filter(x=>consentIds.has(x)));}catch{return new Set();}}
  function persistConsent(ids){try{localStorage.setItem(consentStorageKey,JSON.stringify([...ids]));}catch{}}
  // Consent rows stay visible: a remembered consent shows as a ticked box and unticking revokes it.
  const consentBox=id=>document.getElementById(id==='ob-allow'?'ob-allow':id+'-consent');
  function restoreConsent(){const ids=readConsent();for(const id of consentIds){const box=consentBox(id);if(!box)continue;box.checked=ids.has(id);const row=box.closest('[data-consent-once]');if(row)row.hidden=false;box.addEventListener('change',()=>{const next=readConsent();if(box.checked)next.add(id);else next.delete(id);persistConsent(next);});}}
  function acceptConsent(id){const ids=readConsent();ids.add(id);persistConsent(ids);const box=consentBox(id);if(box)box.checked=true;setExternalConsent(true);}
  // 外发授权只问一次：向导里勾过，之后开关在「我的 → 数据管理」。
  const EXTERNAL_CONSENT_KEY = 'qingheng.consent.external';
  function externalConsent() {
    try {
      const saved = localStorage.getItem(EXTERNAL_CONSENT_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
      // 旧版本把同意拆成几处，迁移时任何一处勾过都视为已同意。
      let legacy = [];
      try { legacy = JSON.parse(localStorage.getItem(consentStorageKey) || '[]'); } catch { legacy = []; }
      if (['advice','estimate','chat','ob-allow'].some(id => Array.isArray(legacy) && legacy.includes(id))) return true;
      try { if (localStorage.getItem(TRAINING_CONSENT_KEY) === '1') return true; } catch {}
      const legacyBox = document.getElementById('ob-allow');
      if (legacyBox && legacyBox.checked) return true;
    } catch {}
    return false;
  }
  function setExternalConsent(on) {
    try { localStorage.setItem(EXTERNAL_CONSENT_KEY, on ? '1' : '0'); } catch {}
    syncExternalConsentBoxes();
  }
  function syncExternalConsentBoxes() {
    const on = externalConsent();
    for (const id of ['settings-consent','ob-allow']) {
      const box = document.getElementById(id);
      if (box) box.checked = on;
    }
  }
  function installExternalConsent() {
    for (const id of ['settings-consent','ob-allow']) {
      const box = document.getElementById(id);
      if (!box || box.dataset.externalWired) continue;
      box.dataset.externalWired = '1';
      box.addEventListener('change', () => setExternalConsent(box.checked));
    }
    syncExternalConsentBoxes();
  }

  // ---- Profile hub and its sub-pages -----------------------------------------------------------
  // "我的" is a list of entries; each one opens a sub-page under #profile/<name>. Everything stays
  // in the document, so forms, validation, collapse state and existing test anchors are untouched.
  const SUBPAGES = ['targets', 'model', 'appearance', 'data'];
  function parseHash() {
    const parts = String(location.hash || '').replace(/^#/, '').split('/');
    const tab = ['today','records','chat','trends','profile'].includes(parts[0]) ? parts[0] : '';
    const sub = SUBPAGES.includes(parts[1]) ? parts[1] : '';
    return {tab, sub};
  }
  function showSubpage(sub) {
    const hub = $('#profile-hub'), view = $('#view-profile');
    if (hub) hub.hidden = !!sub;
    if (view) view.classList.toggle('is-subpage', !!sub);
    SUBPAGES.forEach(id => {const node = $('#subpage-' + id); if (node) node.hidden = id !== sub;});
    // The storage panel is the only card that needs a read when it appears.
    if (sub === 'data') {loadStorageStatus(false).catch(() => {}); loadVersions().catch(() => {});}
    // 每日推送与建议 must open on today's advice, not on an empty query form.
    if (sub === 'push' || sub === 'model') {loadTodayAdvice().catch(() => {});}
    if (sub) window.scrollTo({top:0, behavior:'auto'});
  }
  function openSubpage(id) {
    if (!SUBPAGES.includes(id)) return;
    // pushState gives the system back button something to return to.
    try {history.pushState(null, '', `#profile/${id}`);} catch {location.hash = `profile/${id}`;}
    switchTab('profile', false, id);
  }
  const TAB_ORDER = ['today','records','chat','trends','profile'];
  let lastShownTab = '';
  function switchTab(tab, moveFocus = false, sub = '') {
    const currentTab = $('[data-tab][aria-current="page"]')?.dataset.tab || '';
    // 2026-11-24：进入记录页不再强制落回「饮食」——上次停在训练/身体就继续停在那里。
    // 需要指定分段时由调用方显式 switchRecordPanel(...)（深链、快捷芯片都这么做）。
    void currentTab;
  document.documentElement.dataset.tab = tab;
  if (typeof applySkin === 'function') applySkin(document.documentElement.dataset.skinChoice || 'paper', false);
    if (!TAB_ORDER.includes(tab)) tab = 'today';
    const dir = lastShownTab ? TAB_ORDER.indexOf(tab) - TAB_ORDER.indexOf(lastShownTab) : 0;
    $$('.view').forEach(view => {
      const active = view.id === `view-${tab}`;
      view.hidden = !active;
      view.classList.remove('from-left','from-right');
      if (active && dir) view.classList.add(dir > 0 ? 'from-right' : 'from-left');
    });
    $$('[data-tab]').forEach(button => {if (button.dataset.tab === tab) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current');});
    history.replaceState(null,'',`#${tab}${tab === 'profile' && sub ? '/' + sub : ''}`);
    if (tab === 'profile') showSubpage(sub);
    // Survives an Android activity recreation (for example while the camera is open).
    try {localStorage.setItem('qingheng.tab', tab);} catch {}
    if (tab === 'trends') renderTrends();
    if (moveFocus) {window.scrollTo({top:0,behavior:'auto'}); $('#main').focus({preventScroll:true});}
    lastShownTab = tab;
  }
  function restoreTab() {
    const fromHash = parseHash().tab;
    if (fromHash) return fromHash;
    try {const saved = localStorage.getItem('qingheng.tab') || ''; if (['today','records','chat','trends','profile'].includes(saved)) return saved;} catch {}
    return 'today';
  }
  // 未迁移（保留 empty()）：餐食列表 renderMeals、搜索无结果、生活建议与推送建议空态、通知权限 denied。新的空态请用 stateBlock()。
  function empty(text, hint = "", kind = "empty") {
    // 三态空状态：empty=还没有数据 / denied=没有权限 / error=加载失败；图标与语气随状态变化。
    // 空态改用图像语言里的「叶」符号（24 网格 / 1.5px 圆头），与其它态共用一套几何；
    // denied / error 仍用文字符号：它们是例外态，不该被当成常规空态被反复看到（2026-10-29）。
    const glyph = kind === "denied" ? "⊘" : kind === "error" ? "!"
      : iconMarkup('icon-glyph-leaf.svg').replace('<svg ', `<svg width="${SYMBOL_USAGE.empty.size}" height="${SYMBOL_USAGE.empty.size}" `);
    const role = kind === "error" ? ' role="alert"' : "";
    return `<div class="empty-state is-${esc(kind)}"${role}><span class="empty-icon" aria-hidden="true">${glyph}</span><p class="empty-title">${esc(text)}</p>${hint ? `<p class="empty-hint">${esc(hint)}</p>` : ""}</div>`;
  }
  /**
   * 五态统一模板：kind ∈ empty / loading / error / overflow / edge。
   * 结构固定：图标位（可省）→ 标题（缺什么）→ 一句说明（下一步做什么）→ 一个可选操作。
   * action = {label, go?, focus?}：go 是标签页名，由 70-rest 的委托处理点击。
   */
  const STATE_BLOCK_KINDS = ['empty', 'loading', 'error', 'overflow', 'edge'];
  const STATE_BLOCK_GLYPH = {error: '!', overflow: '…', edge: '~'};
  function stateBlock({kind = 'empty', title = '', body = '', action = null, symbol = ''} = {}) {
    const k = STATE_BLOCK_KINDS.includes(kind) ? kind : 'empty';
    const role = k === 'error' ? ' role="alert"' : k === 'loading' ? ' role="status" aria-live="polite"' : '';
    const glyph = STATE_BLOCK_GLYPH[k] ? `<span class="state-block-icon" aria-hidden="true">${STATE_BLOCK_GLYPH[k]}</span>` : '';
    const skeleton = k === 'loading' ? '<span class="state-block-skeleton" aria-hidden="true"><i></i><i></i><i></i></span>' : '';
    const button = action && action.label
      ? `<button type="button" class="text-button state-block-action"${action.go ? ` data-go="${esc(action.go)}"` : ''}${action.focus ? ` data-focus="${esc(action.focus)}"` : ''}>${esc(action.label)}</button>`
      : '';
    return `<div class="state-block" data-kind="${k}"${symbol ? ` data-symbol="${esc(symbol)}"` : ''}${role}>${glyph}${skeleton}${title ? `<p class="state-block-title">${esc(title)}</p>` : ''}${body ? `<p class="state-block-body">${esc(body)}</p>` : ''}${button}</div>`;
  }
  function latestField(records, key) {return records.find(record => number(record[key]) !== null);}
  function targetAdjustmentForDate(date = activeDate) {
    const adjustment = state?.temporaryTargets;
    return adjustment?.status === 'active' && adjustment.effectiveDate === date && adjustment.temporary && typeof adjustment.temporary === 'object' ? adjustment : null;
  }
  /**
   * The intake range that applies to a date, and where the answer came from.
   *
   * A goal that derives its own plan (薄肌) wins over the 口径 ranges, because those were written for
   * the recomp phase; showing both would leave the daily page and the plan disagreeing.
   */
  /** 健身术语表：含义 + 注意事项。点一下词就出解释，不跳页。 */
  const TERMS = {
    "RPE": {full: "Rate of Perceived Exertion，自觉用力程度", meaning: "用 1~10 描述这一组有多难。RPE 8 = 还能再做约 2 次，RPE 10 = 力竭。", caution: "它靠自我感受，不同动作的体感不一样；第一次用建议对照「停下来还能做几次」校准。"},
    "RM": {full: "Repetition Maximum，最大重复次数", meaning: "12RM 指某个重量最多只能做 12 次。计划里写「12 次」通常不是 12RM，而是留了余量的 12 次。", caution: "把「12 次」当 12RM 做，会让每组都变成力竭，恢复跟不上。"},
    "ACWR": {full: "Acute:Chronic Workload Ratio，急慢性负荷比", meaning: "最近 7 天训练量 ÷ 最近 28 天周均训练量。1.0 左右是维持，超过 1.5 通常提示负荷涨太快。", caution: "它只是提示，不是判决；换动作、换计划都会让它短暂失真。"},
    "TDEE": {full: "Total Daily Energy Expenditure，每日总消耗", meaning: "基础代谢 + 日常活动 + 训练 + 食物热效应。本 App 用公式估算，再用两周体重均值校准；只记了一两餐的日子不参与校准，免得把少记读成代谢低。", caution: "公式天生有 10%~20% 误差，别把估算值当精确值。"},
    "减载": {full: "Deload", meaning: "主动安排一周降低负荷（负重 ×0.9、组数 −1），让神经与关节恢复。", caution: "减载不是休息，动作照做，只是量降下来。"},
    "渐进超负荷": {full: "Progressive Overload", meaning: "让训练刺激逐步变大：加重、加次数、加组，一次只动一个变量。", caution: "同时加重又加量是最常见的过载方式，也是最先崩的方式。"},
    "力竭": {full: "Muscular Failure", meaning: "这一组再也做不出一次标准动作。单关节动作可以接近力竭，复合主项不建议。", caution: "大重量复合动作做到力竭，恢复成本很高，容易影响接下来几天。"},
    "负重": {full: "Training Load，这一组用的重量", meaning: "按总重量记：杠铃 = 杆重 + 两侧片重（15 kg/侧 + 20 kg 杆 = 50 kg）；哑铃按单只记；器械按配重片标示。", caution: "同一动作前后口径必须一致，否则容量、ACWR 与进步曲线都会失真。"},
    "离心": {full: "Eccentric，下放阶段", meaning: "肌肉被拉长的阶段，比如卧推下放。离心能承受更大张力，也更容易酸痛。", caution: "离心放慢到 3 秒以上会显著增加酸痛，训练日之间要留够间隔。"},
    "分化": {full: "Training Split，训练分化", meaning: "把一周的训练拆成不同部位或模式，比如推拉腿、上下肢、全身。", caution: "分化不是越细越好；每个部位一周能练到几次，比花样更重要。"},
    "推拉腿": {full: "Push / Pull / Legs", meaning: "按动作方向分三天：推（胸肩三头）、拉（背二头）、腿（下肢核心）。", caution: "漏练一天就少一个部位，先保证每周都轮得到。"},
    "急慢性负荷比": {full: "Acute:Chronic Workload Ratio", meaning: "最近 7 天训练量 ÷ 最近 28 天周均训练量，用来看负荷涨得快不快。", caution: "它只是提示，不是判决；换动作、换计划都会让它短暂失真。"},
    "复合动作": {full: "Compound Movement", meaning: "一次带动多个关节与肌群的动作，比如深蹲、卧推、硬拉、划船。", caution: "复合动作恢复成本高，别每天都练到力竭。"},
    "孤立动作": {full: "Isolation Movement", meaning: "只针对一个关节或肌群的动作，比如弯举、侧平举、腿屈伸。", caution: "孤立动作放在复合动作之后，别把顺序倒过来。"},
    "容量": {full: "Training Volume", meaning: "训练容量 = 组数 × 次数 × 负重（或总次数），用来衡量一次训练做了多少。", caution: "容量涨得比重量快，更容易累积疲劳。"},
    "组间休息": {full: "Rest Interval", meaning: "两组之间的休息时间：复合大重量 2~3 分钟，孤立动作 60~90 秒。", caution: "休息太短，下一组的动作容易变形。"}
  };
  /** 把已知术语包成可点击的按钮；只处理纯文本，避免破坏已有标签。 */
  function annotateTerms(html) {
    let out = String(html || "");
    for (const term of Object.keys(TERMS)) {
      if (out.includes("data-term=\"" + term + "\"")) continue;
      const safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp("(?<![A-Za-z0-9-])" + safe + "(?![A-Za-z0-9-])");
      if (!re.test(out)) continue;
      out = out.replace(re, "<button type=\"button\" class=\"term\" data-term=\"" + term + "\">" + term + "</button>");
    }
    return out;
  }
  function openTerm(name) {
    const sheet = $("#term-sheet");
    const term = TERMS[name];
    if (!sheet || !term) return;
    $("#term-title").textContent = name;
    $("#term-full").textContent = term.full;
    $("#term-meaning").textContent = term.meaning;
    $("#term-caution").textContent = term.caution;
    sheet.hidden = false;
    sheet.dataset.term = name;
  }
  function closeTerm() { const sheet = $("#term-sheet"); if (sheet) sheet.hidden = true; }
  /** 三条关闭路径：按钮、遮罩、Esc。之前只绑了「点外部」。 */
  function installTermSheet() {
    const sheet = $("#term-sheet"), close = $("#term-close");
    if (close && !close.dataset.wired) {
      close.dataset.wired = "1";
      close.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); closeTerm(); });
    }
    if (sheet && !sheet.dataset.wired) {
      sheet.dataset.wired = "1";
      sheet.addEventListener("click", event => { if (event.target === sheet) closeTerm(); });
      document.addEventListener("keydown", event => { if (event.keyCode === 27) closeTerm(); });
    }
    const weightClose = $("#weight-close");
    if (weightClose && !weightClose.dataset.wired) {
      weightClose.dataset.wired = "1";
      weightClose.addEventListener("click", () => { const box = $("#weight-sheet"); if (box) box.hidden = true; });
    }
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- Rich answers ---------------------------------------------------------------------------
  // The model writes plain Chinese text. A small, explicit subset is understood so a reply can
  // carry a heading with a coloured icon, a bullet list, an uppercase label and a real table,
  // without ever trusting the text as markup: everything is escaped first, then re-assembled.
  const answerIconRules = [
    {tone:'protein', icon:'icon-nutrient-protein.svg', words:['蛋白质','蛋白']},
    {tone:'fat', icon:'icon-nutrient-fat.svg', words:['脂肪','油']},
    {tone:'carb', icon:'icon-nutrient-carb.svg', words:['碳水','主食','米饭','面条']},
    {tone:'energy', icon:'icon-energy.svg', words:['热量','卡路里','kcal','千卡']},
    {tone:'weight', icon:'icon-glyph-balance.svg', words:['体重','体脂','BMI','腰围','体重变化']},
    {tone:'training', icon:'icon-glyph-training.svg', words:['训练','力量','运动','健身']},
    {tone:'sleep', icon:'icon-habit-sleep.svg', words:['睡眠','休息','入睡']},
    {tone:'water', icon:'icon-water.svg', words:['饮水','喝水','水分']},
    {tone:'warn', icon:'icon-warn.svg', words:['注意','警告','风险','偏高','超标','不足']},
    {tone:'ok', icon:'icon-check.svg', words:['完成','达标','很好','不错','已经']},
    {tone:'tip', icon:'icon-tip.svg', words:['建议','明天','调整','可以','优先']},
  ];
  function answerIcon(text) {
    const value = String(text || '');
    for (const rule of answerIconRules) if (rule.words.some(word => value.includes(word))) return rule;
    return {tone:'neutral', icon:'', words:[]};
  }
  /** Latin runs that were written in capitals are kept as an uppercase label above the heading. */
  function answerEyebrow(text) {
    const latin = String(text || '').match(/[A-Za-z][A-Za-z0-9 .,%/+-]{2,}/g);
    if (!latin) return '';
    const upper = latin.filter(run => run === run.toUpperCase() && /[A-Z]/.test(run));
    return upper.length ? upper.join(' · ').slice(0, 40) : '';
  }
  const answerInline = text => esc(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/[`]{1}([^`]+)[`]{1}/g, '<code>$1</code>');
  function answerSection(title) {
    const clean = String(title || '').replace(/^[#\s【\[（(]+|[\s】\]）)】]+$/g, '').replace(/\*\*/g, '').trim();
    if (!clean) return '';
    const rule = answerIcon(clean);
    const eyebrow = answerEyebrow(clean);
    return `<div class="answer-section tone-${rule.tone}">${rule.icon ? `<span class="inline-icon" aria-hidden="true">${iconMarkup(rule.icon)}</span>` : ''}`
      + `<div>${eyebrow ? `<p class="answer-eyebrow">${esc(eyebrow)}</p>` : ''}<p class="answer-heading">${answerInline(clean)}</p></div></div>`;
  }
  /** Renders a pipe table when the block looks like one; returns '' otherwise. */
  /** Widest table that still reads on a phone: 4 columns, 8 body rows, short cells. */
  const ANSWER_TABLE_COLUMNS = 4, ANSWER_TABLE_ROWS = 8, ANSWER_TABLE_CELL = 12;
  /** False when a parsed block would overflow a phone screen, so it is shown as prose instead. */
  function answerTableFits(rows) {
    if (!Array.isArray(rows) || rows.length < 2) return false;
    if (rows[0].length > ANSWER_TABLE_COLUMNS || rows.length - 1 > ANSWER_TABLE_ROWS) return false;
    return rows.every(cells => cells.every(cell => String(cell).length <= ANSWER_TABLE_CELL));
  }
  function answerTable(rows) {
    const cells = row => row.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(cell => cell.trim());
    const head = cells(rows[0]);
    const body = rows.slice(1).filter(row => !/^[\s|:-]+$/.test(row)).map(cells);
    if (!head.length || !body.length) return '';
    // A table wider or longer than a phone screen reads worse than prose, so it is not drawn as one.
    if (!answerTableFits([head].concat(body))) return '';
    const numbers = new Set(body.map(row => row.length));
    const numeric = new Set();
    body.forEach(row => row.forEach((cell, i) => {if (cell && number(cell.replace(/[^\d.-]/g, '')) !== null && /^[\d.,%\s\-+]+$/.test(cell)) numeric.add(i);}));
    const headHtml = head.map(cell => `<th scope="col">${answerInline(cell)}</th>`).join('');
    const bodyHtml = body.map(row => `<tr>${head.map((_, i) => `<td${numeric.has(i) ? ' class="num"' : ''}>${answerInline(row[i] ?? '')}</td>`).join('')}</tr>`).join('');
    return `<div class="answer-table-wrap"><table class="answer-table"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
  }
  /** Plain text (or a light subset of it) rendered as safe, readable answer HTML. */
  const answerNumericCell = token => /^[-−+]?[\d.,%]+$/.test(String(token || '').trim());
  /**
   * Models often answer a "make a table" request with whitespace-separated columns instead of
   * Markdown pipes. That shape is recognised here — a short header row plus rows whose remaining
   * columns are all numbers — so a real table still comes out, while ordinary prose never matches.
   */
  function answerSpaceTable(rows) {
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 30) return '';
    const split = row => String(row).trim().split(/\s+/).filter(Boolean);
    const head = split(rows[0]);
    if (head.length < 3 || head.length > 8) return '';
    if (head.some(answerNumericCell)) return '';
    const body = rows.slice(1).map(split);
    if (!body.every(cells => cells.length === head.length)) return '';
    if (!body.every(cells => cells.slice(1).every(answerNumericCell))) return '';
    if (!body.some(cells => cells.slice(1).some(cell => /\d/.test(cell)))) return '';
    // The phone-width guard applies to the split cells, not to the raw lines: checking the lines
    // rejected every whitespace table, because a whole line is longer than four "columns".
    if (!answerTableFits([head].concat(body))) return '';
    const headHtml = head.map(cell => `<th scope="col">${answerInline(cell)}</th>`).join('');
    const bodyHtml = body.map(cells => `<tr><td>${answerInline(cells[0])}</td>${cells.slice(1).map(cell => `<td class="num">${answerInline(cell)}</td>`).join('')}</tr>`).join('');
    return `<div class="answer-table-wrap"><table class="answer-table"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
  }
  /** Plain text (or a light subset of it) rendered as safe, readable answer HTML. */
  function answerHtml(text) {
    const blocks = String(text ?? '').replace(/\r/g, '').split(/\n\s*\n/);
    const out = [];
    for (const block of blocks) {
      const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
      if (!lines.length) continue;
      // A pipe table, a whitespace table, or plain prose/bullets — decided per block.
      if (lines.every(line => /^\|.*\|$/.test(line))) {const html = answerTable(lines); out.push(html || lines.map(line => `<p>${answerInline(line)}</p>`).join('')); continue;}
      const space = answerSpaceTable(lines);
      if (space) {out.push(space); continue;}
      let bullets = [];
      const flushBullets = () => {if (bullets.length) {out.push(`<ul class="answer-list">${bullets.map(item => `<li>${item}</li>`).join('')}</ul>`); bullets = [];}};
      for (const line of lines) {
        const heading = line.match(/^#{1,6}\s*(.+)$/) || line.match(/^【(.+)】$/) || line.match(/^\*\*([^*]+)\*\*$/) || (/^(?:[一二三四五六七八九十]+[、.]|\d+[、.])/.test(line) && line.length <= 26 ? [null, line.replace(/^(?:[一二三四五六七八九十]+[、.]|\d+[、.])/, '')] : null);
        if (heading) {flushBullets(); out.push(answerSection(heading[1])); continue;}
        const bullet = line.match(/^[-*•·]\s*(.+)$/) || line.match(/^\d+[.)]\s*(.+)$/);
        if (bullet) {bullets.push(answerInline(bullet[1])); continue;}
        flushBullets();
        out.push(`<p>${answerInline(line)}</p>`);
      }
      flushBullets();
    }
    return out.join('') || empty('暂无内容。');
  }
  function adviceHtml(value) {
    return esc(value).replace(/\*\*([^*\n]{1,160})\*\*/g, '<strong>$1</strong>');
  }
  /** Identity of one day's records: any change makes previously generated advice stale. */
  function mealsFingerprint(date) {
    const rows = (state.meals || []).filter(row => row.date === date)
      .map(row => [row.mealType || '', row.mealTime || '', number(row.calories), number(row.protein), number(row.fat), number(row.carbs)].join(','));
    return `${date}|${rows.length}|${rows.sort().join(';')}`;
  }
  /** Optional advice actions may only open an existing local form, never write by themselves. */
  const ADVICE_ACTION_TARGETS = {record_meal: 'meal-text', record_weight: 'measurement-weight', record_sleep: 'habit-sleep', open_training: 'training-form'};
  const ADVICE_ACTION_LABELS = {record_meal: '记这一餐', record_weight: '记录体重', record_sleep: '记录睡眠', open_training: '打开训练'};
  function normalizeAdviceActions(raw, messages, trainingEnabled = true) {
    const rows = Array.isArray(messages) ? messages : [];
    const out = [];
    for (const item of (Array.isArray(raw) ? raw : [])) {
      if (!item || typeof item !== 'object') continue;
      const index = Number(item.index);
      const type = String(item.type || '');
      if (!Number.isInteger(index) || index < 0 || index >= rows.length || !ADVICE_ACTION_TARGETS[type]) continue;
      if (!String(rows[index] || '').trim()) continue;
      if (type === 'open_training' && trainingEnabled === false) continue;
      let mealSlot = '';
      if (type === 'record_meal') {
        mealSlot = String(item.payload && item.payload.slot || '');
        if (!['breakfast', 'lunch', 'dinner', 'snack'].includes(mealSlot)) continue;
      }
      if (out.some(row => row.index === index)) continue;
      out.push({index, type, mealSlot, target: ADVICE_ACTION_TARGETS[type], label: ADVICE_ACTION_LABELS[type], text: String(rows[index])});
      if (out.length >= 2) break;
    }
    return out;
  }
  function renderAdvice(messages, date, actionItems = [], meta = null) {
    const container = $('#advice-content');
    const rows = Array.isArray(messages) ? messages.map(value => String(value || '').trim()).filter(Boolean) : [];
    const rich = messages.some(message => /\n|^\s*\||^#{1,6}\s|^【/.test(String(message || '')));
    const prefCount = typeof readPreferences === 'function' ? readPreferences().length : 0;
    const prefNote = prefCount ? `<p class="fine-print advice-pref-note">已带上 ${prefCount} 条偏好</p>` : '';
    const safeActions = normalizeAdviceActions(actionItems, rows, typeof trainingEnabled === 'function' ? trainingEnabled() : true);
    const actionRow = safeActions.length
      ? `<div class="button-row advice-action-row" role="group" aria-label="建议动作">${safeActions.map(item => {const iconName = {record_meal: 'meal', record_weight: 'body', record_sleep: 'reminder', open_training: 'training'}[item.type] || 'check'; return `<button type="button" class="button subtle advice-action has-btn-icon" data-advice-action="${esc(item.type)}" data-advice-target="${esc(item.target)}" data-advice-meal="${esc(item.mealSlot)}" title="${esc(item.text)}">${typeof uiIcon === 'function' ? `<span class="btn-icon" aria-hidden="true">${uiIcon(iconName)}</span>` : ''}${esc(item.label)}</button>`;}).join('')}</div>`
      : '';
    if (!rows.length) {
      container.innerHTML = empty('目前记录不足，暂不作判断', '先记两三天，建议会自己长出来。');
    } else if (rich) {
      container.innerHTML = `<div class="answer">${rows.map(message => answerHtml(message)).join('')}</div>${actionRow}${prefNote}`;
    } else {
      // 第一句是评价，单独成行、加重；后面的动作保持列表，避免两句糊成一段。
      // 模型常把「评价 + 动作」塞进一条消息，这里按句号再拆一次，只为显示分层，不改内容。
      let verdict = rows[0];
      let actions = rows.slice(1);
      if (!actions.length) {
        const parts = rows[0].split(/(?<=[。！？])/).map(part => part.trim()).filter(Boolean);
        if (parts.length > 1) { verdict = parts[0]; actions = parts.slice(1); }
      }
      container.innerHTML = `<div class="answer advice-answer"><p class="advice-verdict">${adviceHtml(verdict)}</p>`
        + (actions.length ? `<ul class="answer-list advice-actions">${actions.map(message => `<li>${adviceHtml(message)}</li>`).join('')}</ul>` : '')
        + `</div>${actionRow}${prefNote}`;
    }
    if (meta && (meta.slot || meta.source)) {
      const label = [meta.slot ? adviceSlotLabel(meta.slot) : '', meta.source ? adviceSourceLabel({source: meta.source}) : ''].filter(Boolean).join(' · ');
      container.insertAdjacentHTML('afterbegin', `<div class="advice-meta-row"><span class="fine-print advice-meta" data-advice-meta="${esc(label)}">${esc(label)}</span><button type="button" class="text-button" data-advice-history-open="1">查看今天的建议 →</button></div>`);
    }
    if (!container.dataset.adviceActionWired) {
      container.dataset.adviceActionWired = '1';
      container.addEventListener('click', event => {
        const historyButton = event.target.closest('[data-advice-history-open]');
        if (historyButton) {
          if (typeof openSubpage === 'function') openSubpage('model');
          setTimeout(() => {
            if (typeof loadTodayAdvice === 'function') loadTodayAdvice().catch(() => {});
            const card = $('#push-today-card');
            if (card && typeof uiScrollIntoView === 'function') uiScrollIntoView(card, {block: 'start'});
            else if (card) card.scrollIntoView({block: 'start'});
          }, 160);
          return;
        }
        const button = event.target.closest('[data-advice-action]');
        if (!button) return;
        if (typeof openRecordTarget === 'function') {
          openRecordTarget(button.dataset.adviceTarget, {mealSlot: button.dataset.adviceMeal});
          notice('已打开记录表单，保存前不会写入。');
        }
        button.disabled = true;
        setTimeout(() => {if (button.isConnected) button.disabled = false;}, 1200);
      });
    }
    container.dataset.date = date || '';
    container.dataset.fingerprint = validDate(date) ? mealsFingerprint(date) : '';
  }
  /** Shows a retryable bar instead of leaving the page half-drawn. */
  function showRenderError(error) {
    const bar = $('#render-error'), text = $('#render-error-text');
    if (text) { text.textContent = ''; text.innerHTML = empty('这一屏没能画出来', '点「重新加载」通常就好（记录已保存在本机）。错误：' + (error && error.message ? error.message : '未知错误'), 'error'); }
    if (bar) bar.hidden = false;
  }
  function render() {
    if (!state) return; // nothing to draw yet; loadState() calls render() again
    try { renderBody(); if (typeof renderTrainingOverview === "function") renderTrainingOverview(); } catch (error) { showRenderError(error); }
  }
  function arrangeEnergyCard() {
    const card = $('.energy-card');
    if (!card) return;
    const body = $('.energy-body', card);
    const ring = $('#energy-ring', card);
    const detail = $('.energy-detail', card);
    if (!body || !ring || !detail || (body.contains(ring) && body.contains(detail))) return;
    body.replaceChildren(ring, detail);
  }
  /**
   * 记录可信度（1.4.56 引入，1.4.58 起只存内部）：这个 App 的热量是估的，估的基础是记录全不全。
   * 用户明确要求「允许误差、不对外展示」——所以不占界面，只给内部两处逻辑用：
   * 目标校准（低可信度的日子不同权）与 AI 提示（别把估算说成精确值）。
   */
  // 可信度缓存键（只存内部；键名走常量，避免裸字面量散落）
  const INTAKE_CONFIDENCE_KEY = 'qingheng.intakeConfidence';
  let lastEnergyValue = null;
  /** Records masthead follows the visible segment instead of always repeating today's meal totals. */
  function renderRecordsMeta() {
    const meta = $('#records-meta');
    if (!meta || !state) return;
    const activePanel = ['training', 'body', 'food'].find(key => {
      const node = $('#record-panel-' + key);
      return node && !node.hidden;
    }) || 'food';
    if (activePanel === 'training') {
      const habit = (state.habits || []).find(row => row && row.date === activeDate);
      const rows = habit && Array.isArray(habit.exercises) ? habit.exercises : [];
      const volume = typeof trainingVolumeOf === 'function' ? trainingVolumeOf(rows) : 0;
      const day = new Date(activeDate + 'T00:00:00');
      const monday = new Date(day); monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
      const stats = typeof weekTrainingStats === 'function' ? weekTrainingStats(localDate(monday)) : null;
      meta.textContent = rows.length ? `今天 ${rows.length} 个动作 · 容量 ${fmt(volume, 0)} kg`
        : stats && stats.sessions ? `本周 ${stats.sessions} 次训练 · 容量 ${fmt(stats.totalVolume, 0)} kg`
        : typeof trainingEnabled === 'function' && !trainingEnabled() ? '训练已关闭' : '本周还没训练';
      return;
    }
    if (activePanel === 'body') {
      const measurements = (state.measurements || []).filter(row => row && validDate(row.date) && row.date <= activeDate).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const weight = typeof latestField === 'function' ? latestField(measurements, 'weight') : null;
      const fat = typeof latestField === 'function' ? latestField(measurements, 'bodyFat') : null;
      const parts = [weight && number(weight.weight) !== null ? `体重 ${fmt(weight.weight, 1)} kg` : '',
        fat && number(fat.bodyFat) !== null ? `体脂 ${fmt(fat.bodyFat, 1)}%` : ''].filter(Boolean);
      meta.textContent = parts.length ? parts.join(' · ') : '还没有身体记录';
      return;
    }
    const meals = (state.meals || []).filter(row => row && row.date === activeDate);
    const totals = typeof totalsFor === 'function' ? totalsFor(meals) : null;
    const kcal = Math.round(Number(totals && totals.calories) || 0);
    meta.textContent = `${meals.length ? `${meals.length} 餐` : '还没有餐食'}${kcal ? ` · ${kcal} kcal` : ''}`;
  }
  function renderBody() {
    arrangeEnergyCard();
    const count=state.meals.filter(row=>row.date===activeDate).length;
    const hint=$('#chat-data-context'); if(hint)hint.textContent=`${activeDate} · ${count} 条餐食`;
    const recordLink=$('#chat-record-link'); if(recordLink)recordLink.textContent=count>0?'查看记录 ›':'去记一餐 ›';
    const dateLabel=$('#chat-date-label'); if(dateLabel) dateLabel.textContent = activeDate === localDate() ? '今天' : activeDate.slice(5);
    // 页眉用日期而不是口号：今天页首先回答「这是哪一天」。
    const runningDate=$('#running-date');
    const day=new Date(activeDate+'T00:00:00');
    const week='日一二三四五六'[day.getDay()];
    const cnNum=n=>{const d='零一二三四五六七八九'; if(n<10)return d[n]; if(n<20)return '十'+(n%10?d[n%10]:''); return d[Math.floor(n/10)]+'十'+(n%10?d[n%10]:'');};
    if (runningDate) runningDate.textContent=`${cnNum(day.getMonth()+1)}月${cnNum(day.getDate())}日 · 周${week}`;
    const folioDay=$('#folio-day'); if (folioDay) folioDay.textContent=String(day.getDate());
    const mastheadMeta=$('#today-meta');
    if (mastheadMeta) mastheadMeta.textContent='';
    const adviceHint=$('#advice-data-context'); if(adviceHint)adviceHint.textContent = activeDate === localDate() ? '基于今天已保存的记录' : `基于 ${activeDate} 已保存的记录`;
    const adviceNode=$('#advice-content'), stale=$('#advice-stale');
    if (stale) {
      const baked=adviceNode?.dataset?.fingerprint, shown=adviceNode?.dataset?.date;
      // Restored history advice has no generation-time meal snapshot from the backend; don't flash a false stale banner after reload.
      // Freshly generated advice clears data-saved-advice, so its within-session fingerprint check still warns when records change.
      const isStale=adviceNode?.dataset?.savedAdvice !== '1' && !!baked && shown===activeDate && baked!==mealsFingerprint(activeDate);
      stale.hidden=!isStale;
      if (isStale) stale.textContent='这条建议是按当时的记录生成的，之后记录有变化。请点「获取建议」重新生成。';
    }
    const meals = state.meals.filter(meal => meal.date === activeDate);
    const totals = totalsFor(meals), p = effectiveProfileForDate(activeDate);
    // 记录页页眉：随当前分段显示对应摘要（饮食热量 / 今日或本周训练 / 体重体脂），避免在训练、身体段重复餐食数字。
    renderRecordsMeta();
    // 饮食页也要看得到训练：一行「今天练了什么 / 多少容量」，点进去就是训练面板。
    // 没练的那天以前整行消失，打卡闭环就断在这里；现在写着「今天还没练」仍然可点（2026-11-22）。
    const trainingLine = $('#today-training-line');
    if (trainingLine) {
      const habit = (state.habits || []).find(row => row && row.date === activeDate);
      const rows = habit && Array.isArray(habit.exercises) ? habit.exercises : [];
      const volume = typeof trainingVolumeOf === 'function' ? trainingVolumeOf(rows) : 0;
      const restDay = !!habit && (habit.training === false || String(habit.training) === 'false');
      // 本周训练已由下方概况卡承担；页眉不再重复一行训练状态，保留隐藏节点兼容旧引用。
      void rows; void volume; void restDay;
      trainingLine.hidden = true;
      trainingLine.textContent = '';
    }
    const energyText = fmt(totals.calories,0);
    const energyNode = $('#calorie-value');
    if (energyNode) energyNode.textContent = energyText;
    const energyRing = $('#energy-ring');
    if (energyRing && lastEnergyValue !== null && lastEnergyValue !== energyText) {
      energyRing.classList.remove('is-settling'); void energyRing.offsetWidth; energyRing.classList.add('is-settling');
    }
    lastEnergyValue = energyText;
    // 没记饮食时把空环与宏量格收起来：一屏只留「还没记」和记一餐的入口，别用空数字占版面。
    const noFoodYet = !meals.length && totals.calories === null;
    const ringNode = $('#energy-ring'), macroNode = $('#macro-summary');
    if (ringNode) ringNode.hidden = noFoodYet;
    if (macroNode) macroNode.hidden = noFoodYet;
    const energyCard = ringNode ? ringNode.closest('.energy-card') : null;
    if (energyCard) energyCard.classList.toggle('is-empty', noFoodYet);
    const range = p.intakeRange;
    const rangeUnset = !!(range && range.unset);
    // C 节：目标只给一个数，误差用 ±2% 说明，依据与数字同屏同步更新。
    // 未测算时不显示占位数字（以前会把 2150 这类兜底值当目标写在环上）。
    const target = rangeUnset ? null : number(range ? range.max : p.calorieTarget);
    $('#calorie-target').textContent = target === null ? '—' : fmt(target, 0);
    const basisNode = $('#calorie-basis');
    if (basisNode) {
      const basisWord = rangeUnset ? '未测算' : range ? (range.trained ? '按训练日' : '按休息日') : '按默认';
      basisNode.textContent = rangeUnset ? '补齐档案后显示区间' : target === null ? '' : basisWord + ' · ±2%';
    }
    // 不截断：超出目标的部分要能被环和下方差额行看到。
    const rawRatio = totals.calories !== null && number(p.calorieTarget) > 0 ? totals.calories / p.calorieTarget : 0;
    const ratio = Math.min(1, Math.max(0, rawRatio));
    // 达到目标时填满一圈；超出量从同一起点叠加警示色，最多再覆盖一圈。
    const overRatio = Math.max(0, rawRatio - 1);
    $('#energy-ring').style.setProperty('--progress',`${(ratio*360).toFixed(1)}deg`);
    $('#energy-ring').style.setProperty('--over',`${(Math.min(overRatio, 1) * 360).toFixed(1)}deg`);
    // 差值必须跟屏幕上显示的上下限同一口径：以前用 calorieTarget 算「超出区间上限」会多算。
    const floor = number(range ? range.min : p.calorieTarget);
    const cap = number(range ? range.max : p.calorieTarget);
    // 「还能吃多少」是这一屏最该一眼看到的数：环心补一行读数，口径与下方差额句完全一致
    // （低于下限说还差多少到下限、在区间内说到上限的余量、超了说超多少），两处永远是同一个数。
    const leftNode = $('#calorie-left');
    if (leftNode) {
      const eaten = number(totals.calories);
      const short = eaten === null ? null
        : floor !== null && eaten < floor ? {word: '还差', value: floor - eaten, over: false}
        : cap !== null && eaten <= cap ? {word: '剩', value: cap - eaten, over: false}
        : cap !== null ? {word: '超', value: eaten - cap, over: true} : null;
      leftNode.hidden = !short;
      if (short) {
        leftNode.textContent = `${short.word} ${fmt(short.value,0)}`;
        leftNode.classList.toggle('is-over', short.over);
      }
    }
    const captionStatic = rangeUnset ? '还没有可用的目标区间：到「我的 → 身体档案与目标」补齐性别、身高、体重与年龄。' : !meals.length ? '还没有餐食记录，摄入量未知。' : totals.calories === null ? '部分餐食缺少热量，无法计算完整汇总。' : number(p.calorieTarget) === null ? '尚未设置每日热量目标。' : '';
    const captionGap = totals.calories < floor ? floor - totals.calories : totals.calories <= cap ? cap - totals.calories : totals.calories - cap;
    const captionLead = totals.calories < floor ? '距区间下限还差' : totals.calories <= cap ? '在区间内，距上限' : '超出区间上限';
    $('#calorie-caption').innerHTML = captionStatic || `${captionLead} <b>${fmt(captionGap,0)}</b> kcal。`;
    // 提示不再各自占一行：全部交给状态胶囊按优先级轮播（2026-11-22 第四轮）。
    const parts = [];
    const proteinNow = number(totals.protein), proteinMinNow = number(p.proteinMin);
    const fatNow = number(totals.fat), fatMaxNow = number(p.fatMax);
    const kcalNow = number(totals.calories), capNow = range ? number(range.max) : number(p.calorieTarget);
    if (fatNow !== null && fatMaxNow !== null && fatNow > fatMaxNow) parts.push(`脂肪超 ${fmt(fatNow - fatMaxNow,0)} g：剩下的菜改白灼或清蒸，别再额外加油`);
    if (kcalNow !== null && capNow !== null && kcalNow > capNow) parts.push(`热量已超上限 ${fmt(kcalNow - capNow,0)} kcal：不再加餐，晚餐只吃蛋白加蔬菜`);
    if (!parts.length && proteinNow !== null && proteinMinNow !== null && proteinNow >= proteinMinNow) parts.push('蛋白质已达标，剩下的额度分给主食与蔬菜即可。');
    TODAY_SIGNALS.energy = parts.map(text => ({text, tone: /超/.test(text) ? 'warn' : 'info'}));
    renderTodayAction();
    // 今日焦点已经点出蛋白缺口时，宏量格不再复述同一个「还差」；目标区间仍保留。
    const focusConclusion = typeof TODAY_SIGNALS !== 'undefined' && TODAY_SIGNALS ? String(TODAY_SIGNALS.focusConclusion || '') : '';
    // 宏量改成三枚胶囊卡：数值、目标、余量都在同一枚里（2026-11-22 第六轮）。
    $('#macro-summary').innerHTML = [['protein','蛋白质',p.proteinMin,p.proteinMax],['fat','脂肪',p.fatMin,p.fatMax],['carbs','碳水',null,carbCap(p, range)]].map(([key,label,min,max]) => {
      const value = totals[key], capValue = number(max);
      const progress = value !== null && capValue > 0 ? Math.min(100, value / capValue * 100) : 0;
      const over = key !== 'protein' && value !== null && capValue > 0 && value > capValue;
      const targetText = min !== null && number(min)!==null && number(max)!==null ? `目标 ${fmt(min)}–${fmt(max)} g` : key === 'carbs' ? (number(max)>0 ? `上限 ${fmt(max,0)} g` : '') : '';
      const remain = value === null ? '' : key === 'protein'
        ? ((focusConclusion.includes('蛋白还差') || focusConclusion.includes('蛋白 ')) ? '' : number(min) !== null && value < number(min) ? `还差 ${fmt(number(min) - value, 0)} g` : '已达标')
        : (capValue > 0 ? (value > capValue ? `超 ${fmt(value - capValue, 0)} g` : `余 ${fmt(capValue - value, 0)} g`) : '');
      return `<div class="macro-cell${over ? ' is-over' : ''}"><span class="macro-line"><span class="macro-label">${label}</span>`
        + `<b class="macro-value">${fmt(value)}</b><small class="macro-unit">g</small></span>`
        + `<span class="macro-remain">${remain}</span>`
        + `<span class="macro-target">${targetText}</span>`
        + `<div class="progress-track"><span data-progress="${progress}"${over ? ' class="is-over"' : ''}></span></div></div>`;
    }).join('');
    $$('#macro-summary [data-progress]').forEach(node => {node.style.width=`${Number(node.dataset.progress)}%`;});
    recordIntakeConfidence();
    const measurements = state.measurements.filter(item => validDate(item.date) && item.date <= activeDate).sort((a,b) => b.date.localeCompare(a.date));
    const weight = latestField(measurements,'weight'), waist = latestField(measurements,'waist'), bodyFat = latestField(measurements,'bodyFat');
    const bmi = weight && number(p.height)>0 ? weight.weight / ((p.height/100)**2) : null;
    // 身体近况：数值 + 较上次的变化，日期只写一次（原来四格各贴一个 ISO 日期）。
    const prevField = (key, date) => {
      const older = measurements.find(item => item.date < date && number(item[key]) !== null);
      return older ? number(older[key]) : null;
    };
    const daysBetween = (from, to) => {
      try { return Math.round((new Date(to + 'T00:00:00') - new Date(from + 'T00:00:00')) / 86400000); } catch { return null; }
    };
    const deltaLine = (value, prev, unit) => {
      if (value === null || value === undefined) return '';
      if (prev === null) return '首次记录';
      const diff = Number(value) - prev;
      if (!Number.isFinite(diff) || Math.abs(diff) < 0.05) return '与上次持平';
      return `较上次 ${diff > 0 ? '＋' : '－'}${fmt(Math.abs(diff), 1)} ${unit}`.trim();
    };
    const bodyCells = [['体重', weight?.weight, 'kg', weight?.date, 'weight'], ['BMI', bmi, '', '', null], ['腰围', waist?.waist, 'cm', waist?.date, 'waist'], ['体脂率', bodyFat?.bodyFat, '%', bodyFat?.date, 'bodyFat']];
    const measured = weight?.date || waist?.date || bodyFat?.date || '';
    const ago = measured ? daysBetween(measured, activeDate) : null;
    // 2026-11-23：今天页的「更多 · 身体近况」整块删除，这里只在该卡存在时渲染（记录页另有完整入口）。
    const latestBox = $('#latest-measurement');
    if (latestBox) latestBox.innerHTML = bodyCells.map(([label, value, unit, date, key]) => {
      const delta = key && date ? deltaLine(value, prevField(key, date), unit) : '';
      const shown = value === null || value === undefined ? '—' : fmt(value);
      return `<div class="stat-cell"><span class="stat-label">${label}</span><div class="stat-number${shown === '—' ? ' is-empty' : ''}">${shown}<small>${shown === '—' ? '' : unit}</small></div>${delta ? `<span class="stat-delta">${esc(delta)}</span>` : ''}</div>`;
    }).join('') + `<p class="stat-when fine-print">${measured ? `最近测量 ${esc(measured)}${ago !== null && ago > 0 ? `（${ago} 天前）` : '（今天）'}` : '还没有身体测量'}</p>`;
    const habit = state.habits.find(item => item.date === activeDate) || {};
    // 训练情况由动作决定（2026-11-18）：不再读手填标记，只报「记了什么」。
    const training = trainedOn(activeDate) ? '已训练' : '未记录';
    // SVG icons instead of ↗ ♧ ☾ ◇: those characters rendered differently on every ROM.
    // 2026-12-20：小习惯改成「读数 + 滑动条」。数字只读、不再点一下就跳页；± 图标退场。
    // 滑动范围覆盖日常高频区间，精确大值仍可到「编辑习惯 →」里直接输入。
    const HABIT_SLIDE = {steps: {max: 30000, step: 500, digits: 0}, water: {max: 6000, step: 250, digits: 0}, sleep: {max: 24, step: 0.1, digits: 1}};
    const habitCells = [
      {key: 'steps', label: '步数', icon: 'icon-habit-steps.svg', unit: '步', color: 'var(--accent)'},
      {key: 'water', label: '饮水', icon: 'icon-water.svg', unit: 'ml', color: 'var(--tone-water)'},
      {key: 'sleep', label: '睡眠', icon: 'icon-habit-sleep.svg', unit: '小时', color: 'var(--tone-sleep)'}
    ].filter(cell => (typeof todayMetrics === 'function' ? todayMetrics() : ['steps', 'water', 'sleep']).includes(cell.key));
    $('#habit-summary').innerHTML = habitCells.map(cell => {
      const raw = number(habit[cell.key]);
      const slide = HABIT_SLIDE[cell.key];
      const knob = raw === null ? 0 : Math.max(0, Math.min(slide.max, raw));
      const fill = Math.max(0, Math.min(100, knob / slide.max * 100));
      const shown = raw === null ? '—' : fmt(raw, slide.digits);
      const valueText = raw === null ? '未记录' : `${fmt(raw, slide.digits)} ${cell.unit}`;
      return `<div class="habit-cell" data-habit-key="${cell.key}" style="--meter-color:${cell.color}">`
        + `<div class="habit-cell-main">`
        + `<span class="habit-cell-label">${cell.label}</span>`
        + `<span class="habit-cell-value${raw === null ? ' is-empty' : ''}">${raw === null ? '—' : `${shown}<small>${cell.unit}</small>`}</span></div>`
        + `<input type="range" class="habit-slider" data-habit-slider="${cell.key}" min="0" max="${slide.max}" step="${slide.step}" value="${knob}" style="--slider-fill:${fill.toFixed(1)}%" aria-label="${cell.label}滑动调节" aria-valuetext="${valueText}">`
        + `</div>`;
    }).join('');
    installHabitSliders();
    const recordMeals=[...state.meals].sort((a,b) => String(b.date).localeCompare(String(a.date)));
    renderTodayTimeline($('#today-meals'), meals);
    renderRecordMeals(favoriteOnlyMeals ? recordMeals.filter(row => row.favorite === true) : recordMeals, favoriteOnlyMeals);
    if (typeof renderMealMemory === 'function') renderMealMemory();
    if (typeof renderCopyMeals === 'function') renderCopyMeals();
    $('#settings-status').textContent = state.settings.apiConfigured === true ? '已配置 · 密钥不回传' : settingsKnown ? '未配置联网估算' : '配置状态未知';
    renderChat();
    renderTrainingInsights();
    renderDailyCheck();
    renderBodyWeight();
    if (typeof syncHabitFormValues === 'function') syncHabitFormValues();
    renderWeekPlan();
    renderTrendWarnings();
    if (typeof renderDietTrend === 'function') renderDietTrend();
    applyTrainingVisibility();
    if (typeof renderAiPlan === "function") renderAiPlan();
    if (typeof renderAdviceOrder === "function") renderAdviceOrder();
    if (typeof renderSlotHint === "function") renderSlotHint();
    if (typeof renderLastChat === "function") renderLastChat();
    renderTargetStatus();
    renderTrends();
    if (typeof renderWeeklyExperiment === 'function') renderWeeklyExperiment();
    if (typeof renderPrivacyCenter === 'function') renderPrivacyCenter();
    if (typeof loadSavedAdvice === 'function') loadSavedAdvice().catch(() => {});
    renderUndatedMeals();
    renderTodayPeek();
    if (typeof syncRecordClearButtons === 'function') syncRecordClearButtons();
    renderHub();
  }
  /**
   * 顶部横滑概况（2026-11-22 第七轮）：每枚卡 = 主数 + 基准 + 进度/缺口。
   * 硬约束：数字旁边必须有一个比较对象（计划次数 / 上周容量 / 目标区间 / 7 日变化），带不出基准的不上卡。
   */
  function renderTodayPeek() {
    const box = $('#today-peek');
    if (!box) return;
    const end = new Date(activeDate + 'T00:00:00');
    if (Number.isNaN(end.getTime())) return;
    const windowOf = offset => {
      const to = new Date(end); to.setDate(end.getDate() + offset);
      const from = new Date(to); from.setDate(to.getDate() - 6);
      let volume = 0, sessions = 0;
      for (const row of (state.habits || [])) {
        if (!row || !Array.isArray(row.exercises) || !row.exercises.length || !validDate(row.date)) continue;
        const day = new Date(row.date + 'T00:00:00');
        if (Number.isNaN(day.getTime()) || day < from || day > to) continue;
        sessions++;
        volume += row.exercises.reduce((sum, item) => sum + (trainingVolumeOf([item]) || 0), 0);
      }
      return {volume, sessions};
    };
    const thisWeek = windowOf(0), lastWeek = windowOf(-7);
    // 未保存训练偏好时 planPrefs() 返回 null；首屏「本周概况」照常渲染，只是没有计划天数。
    const planDays = number(typeof planPrefs === 'function' ? (planPrefs() || {}).days : null);
    const volumeDelta = lastWeek.volume > 0 && thisWeek.volume > 0
      ? Math.round((thisWeek.volume - lastWeek.volume) / lastWeek.volume * 100) : null;

    const measurements = (state.measurements || []).filter(item => validDate(item.date) && item.date <= activeDate).sort((a, b) => b.date.localeCompare(a.date));
    const weight = latestField(measurements, 'weight'), bodyFat = latestField(measurements, 'bodyFat');
    const profile = typeof effectiveProfileForDate === 'function' ? effectiveProfileForDate(activeDate) : {};
    const targetMin = number(profile.weightTargetMin), targetMax = number(profile.weightTargetMax);
    const currentWeight = weight ? number(weight.weight) : null;
    // 目标区间：报「还差多少」而不是「目标是多少」——差值才是可判断的信息。
    let targetLine = '';
    if (currentWeight !== null && targetMin !== null && targetMax !== null) {
      if (currentWeight > targetMax) targetLine = `距目标 ${fmt(targetMin, 1)}–${fmt(targetMax, 1)} 还差 ${fmt(currentWeight - targetMax, 1)} kg`;
      else if (currentWeight < targetMin) targetLine = `距目标 ${fmt(targetMin, 1)}–${fmt(targetMax, 1)} 还差 ${fmt(targetMin - currentWeight, 1)} kg`;
      else targetLine = `已在目标区间 ${fmt(targetMin, 1)}–${fmt(targetMax, 1)}`;
    }
    // 7 日变化：取 activeDate-7 当天或之前最近一条体重，和当前读数比。
    let weekDelta = null;
    if (currentWeight !== null) {
      const mark = new Date(end); mark.setDate(mark.getDate() - 7);
      const markDate = mark.toISOString().slice(0, 10);
      const past = measurements.find(row => row.date <= markDate && number(row.weight) !== null);
      if (past) weekDelta = currentWeight - number(past.weight);
    }
    const bodySubParts = [targetLine,
      weekDelta === null ? '' : `7 日 ${weekDelta >= 0 ? '+' : '−'}${fmt(Math.abs(weekDelta), 1)} kg`,
      !targetLine && bodyFat && number(bodyFat.bodyFat) !== null ? `体脂 ${fmt(bodyFat.bodyFat, 1)}%` : ''
    ].filter(Boolean);

    const cards = [
      {label: '本周训练', value: thisWeek.sessions ? `${fmt(thisWeek.sessions, 0)}${planDays ? ' / ' + fmt(planDays, 0) : ''} 次` : '还没练',
        subParts: thisWeek.sessions ? [`容量 ${fmt(thisWeek.volume, 0)} kg`, ...(volumeDelta === null ? [] : [`较上周 ${volumeDelta >= 0 ? '+' : '−'}${Math.abs(volumeDelta)}%`])] : ['先记一节'],
        progress: planDays ? Math.min(1, thisWeek.sessions / planDays) : null, focus: 'training-form'},
      {label: '身体', value: currentWeight !== null ? `${fmt(currentWeight, 1)} kg` : '—',
        // 只有一条实测体重、尚无目标区间或七日对比时，bodySub 为空；不能反过来写成「还没有体重记录」。
        subParts: bodySubParts.length ? bodySubParts : [currentWeight !== null ? '已记录体重' : '还没有体重记录'], progress: null, focus: 'measurement-weight'}
    ];
    box.innerHTML = cards.map(card =>
      `<button type="button" class="peek-card" data-go="records" data-focus="${card.focus}" role="listitem">`
      + `<span class="peek-label">${esc(card.label)}</span><b class="peek-value">${esc(card.value)}</b>`
      + (card.subParts && card.subParts.length ? `<span class="peek-sub">${card.subParts.map(part => `<span class="peek-fact">${esc(part)}</span>`).join('')}</span>` : '')
      + (card.progress === null ? '' : `<span class="peek-bar" aria-hidden="true"><i style="width:${(card.progress * 100).toFixed(0)}%"></i></span>`)
      + '</button>'
    ).join('');
  }
  /** Creates the live row once; complete answer blocks keep their DOM nodes as later text arrives. */
  function beginChatStream(question, hasImage, date) {
    const log = $('#chat-log');
    if (!log) return null;
    const dayHeader = document.createElement('p');
    dayHeader.className = 'chat-day stream-chat-day';
    dayHeader.textContent = String(date || '');
    const dayCount = document.createElement('span'); dayCount.textContent = '正在回答';
    dayHeader.appendChild(dayCount);
    const box = document.createElement('div');
    box.className = 'meal-row list-row stream-row is-streaming';
    box.setAttribute('role', 'listitem');
    box.innerHTML = '<div class="row-body"><div class="row-head"><strong></strong>'
      + `${hasImage ? '<span class="row-tag">含照片</span>' : ''}<span class="row-tag">正在回答</span></div>`
      + '<div class="answer stream-answer"><div class="stream-think" hidden></div>'
      + '<div class="stream-status">模型正在思考…</div><div class="stream-text"></div>'
      + '<span class="stream-caret" aria-hidden="true">▍</span></div></div>';
    $('strong', box).textContent = question || '（照片提问）';
    log.prepend(box);
    log.prepend(dayHeader);
    // 回答长在页面下方：把日期行和气泡滚进视野，否则点了「提问」像没反应。
    nextFrame(() => {if (dayHeader.isConnected) {if (typeof uiScrollIntoView === 'function') uiScrollIntoView(dayHeader, {block: 'start'}); else dayHeader.scrollIntoView({block: 'start', behavior: 'auto'});}});
    const state = {box, dayHeader, text: '', renderedLength: 0, thinking: '', body: $('.stream-text', box),
      status: $('.stream-status', box), caret: $('.stream-caret', box), think: $('.stream-think', box),
      activeBlock: null, activeKind: '', started: false, frame: 0};
    if (state.status) state.status.textContent = '模型正在思考…';
    state.hint = setTimeout(() => {
      if (!state.started && state.status) state.status.textContent = '推理模型正在整理思路…';
    }, 4000);
    return state;
  }
  function streamBlockKind(value) {
    const block = String(value || '').trimStart();
    if (/^\|/.test(block)) return 'table';
    if (/^(?:#{1,6}\s|【|\*\*|[一二三四五六七八九十]+[、.]\s)/.test(block)) return 'section';
    if (/^(?:[-*•·]\s+|\d+[.)]\s+)/.test(block)) return 'list';
    return 'text';
  }
  function renderStreamBlock(box, value, complete) {
    const raw = String(value || '');
    if (!raw.trim()) return;
    let node = box.activeBlock;
    if (!node) {
      node = document.createElement('div');
      box.body.appendChild(node);
      box.activeBlock = node;
      box.activeKind = '';
    }
    const kind = streamBlockKind(raw);
    if (kind !== 'text' && box.activeKind !== kind) {
      node.className = `stream-block stream-block-pending stream-block-pending--${kind}`;
      node.innerHTML = kind === 'table'
        ? '<span class="stream-placeholder-line"></span><span class="stream-placeholder-line"></span><span class="stream-placeholder-line"></span>'
        : '<span class="stream-placeholder-line stream-placeholder-line--heading"></span>';
      box.activeKind = kind;
      box.activePlaceholderCount = kind === 'table' ? 3 : 1;
    }
    if (kind === 'text' && !box.activeKind) box.activeKind = 'text';
    if (kind === 'table' || kind === 'list') {
      const lines = raw.split('\n').filter(line => line.trim()).length;
      const rows = kind === 'table' ? Math.max(3, Math.min(lines, 9)) : Math.max(1, Math.min(lines, 8));
      while (box.activePlaceholderCount < rows) {
        const skeleton = document.createElement('span'); skeleton.className = 'stream-placeholder-line';
        node.appendChild(skeleton); box.activePlaceholderCount++;
      }
    }
    if (!complete) {
      if (box.activeKind === 'text') {node.className = 'stream-block'; node.textContent = raw;}
      return;
    }
    node.innerHTML = answerHtml(raw);
    node.className = 'stream-block stream-block-ready';
    box.activeBlock = null; box.activeKind = ''; box.activePlaceholderCount = 0;
  }
  function flushChatStream(box, complete = false) {
    if (!box?.body) return;
    let rest = box.text.slice(box.renderedLength);
    let boundary;
    while ((boundary = /\n[ \t]*\n/.exec(rest))) {
      renderStreamBlock(box, rest.slice(0, boundary.index), true);
      box.renderedLength += boundary.index + boundary[0].length;
      rest = box.text.slice(box.renderedLength);
    }
    renderStreamBlock(box, rest, complete);
    if (complete) box.renderedLength = box.text.length;
  }
  function pushChatStream(box, chunk) {
    if (!box || !chunk) return;
    if (!box.started) {
      box.started = true;
      clearTimeout(box.hint);
      if (box.status) box.status.hidden = true;
      // Keep the reasoning visible but small once the answer starts: a one-line summary, tappable.
      if (box.thinking && box.think) {
        box.think.textContent = `已思考 ${box.thinking.length} 字（点击展开）`;
        box.think.classList.add('is-summary');
      }
    }
    box.text += chunk;
    // 每个 token 写一次 DOM 会让长回答在 WebView 上抖；合批到一帧只写一次。
    if (!box.frame) {
      box.frame = nextFrame(() => {
        box.frame = 0;
        flushChatStream(box);
        box.caret.hidden = false;
      });
    }
  }
  /** Reasoning fragments from a reasoning model: shown, never merged into the answer. */
  function pushChatThinking(box, chunk) {
    if (!box || !chunk || !box.think) return;
    if (box.started) return;
    box.thinking += chunk;
    box.think.hidden = false;
    box.think.textContent = box.thinking.length > 600 ? '…' + box.thinking.slice(-600) : box.thinking;
  }
  function endChatStream(box) {
    if (box?.hint) clearTimeout(box.hint);
    if (box?.frame) {cancelFrame(box.frame); box.frame = 0;}
    if (!box?.adopted && box?.box?.parentNode) box.box.parentNode.removeChild(box.box);
    if (!box?.adopted && box?.dayHeader?.parentNode) box.dayHeader.parentNode.removeChild(box.dayHeader);
  }
  function finishChatStream(box, answer) {
    if (!box) return;
    const final = String(answer || '').trim(), received = box.text.trimEnd();
    if (!final.startsWith(received)) {
      if (!received || !final.endsWith(received)) throw new Error('流式内容与最终回答不一致，请重试。');
      if (box.frame) {cancelFrame(box.frame); box.frame = 0;}
      flushChatStream(box, true);
      const prefix = final.slice(0, final.length - received.length);
      if (prefix.trim()) {
        const node = document.createElement('div');
        node.className = 'stream-block stream-block-ready';
        node.innerHTML = answerHtml(prefix);
        box.body.insertBefore(node, box.body.firstChild);
      }
    } else {
      if (box.frame) {cancelFrame(box.frame); box.frame = 0;}
      box.text = final;
      flushChatStream(box, true);
    }
    clearTimeout(box.hint);
    if (box.status) box.status.hidden = true;
    if (box.caret) box.caret.hidden = true;
    if (box.box?.classList?.remove) {box.box.classList.remove('is-streaming'); box.box.classList.add('is-complete');}
    box.finished = true;
  }
  function renderPush(push) {
    const p = push || (window.QinghengAdapter.currentPush ? window.QinghengAdapter.currentPush() : (window.QinghengAdapter.pushDefaults || {}));
    const form = $('#push-form');
    if (form) {form.elements.enabled.checked = p.enabled === true; form.elements.analysisEnabled.checked = p.analysisEnabled === true; if (p.morningTime) form.elements.morningTime.value = p.morningTime; if (p.eveningTime) form.elements.eveningTime.value = p.eveningTime;}
    const exactButton = $('#exact-alarm-settings');
    if (exactButton) {exactButton.disabled = p.canScheduleExact === true; exactButton.textContent = p.canScheduleExact === true ? '精确闹钟已允许' : '允许精确闹钟';}
    const status = $('#push-status');
    if (status) status.textContent = p.enabled === true ? (p.analysisEnabled === true ? '已开启 · 后台自动分析' : '已开启 · 仅提醒') : '未开启';
    const detail = $('#push-detail');
    const weeklyEnabled = $('#weekly-enabled'), weeklyDay = $('#weekly-day'), weeklyTime = form?.elements?.weeklyTime;
    if (weeklyEnabled) weeklyEnabled.checked = p.weeklyEnabled !== false;
    if (weeklyDay) weeklyDay.value = String(number(p.weeklyDay) ?? 7);
    if (weeklyTime && p.weeklyTime) weeklyTime.value = p.weeklyTime;
    if (detail) detail.textContent = p.enabled !== true ? '到点会收到本地通知；需允许通知权限。' : [
      `已设置 ${p.morningTime || '07:00'} 与 ${p.eveningTime || '20:30'}${p.nextTriggerLabel ? `，下次提醒 ${p.nextTriggerLabel}` : ''}。`,
      '每天最多 2 条（白天与晚间各一条），两次之间至少间隔 3 小时，不会在同一时段连发两条。',
      `周报${p.weeklyEnabled === false ? '已关闭' : `每周${['','一','二','三','四','五','六','日'][number(p.weeklyDay) ?? 7] || '日'} ${p.weeklyTime || '20:00'}`}。`,
      `精确时间${p.canScheduleExact ? '已就绪' : '可能被系统延迟，请允许「闹钟与提醒」'}；通知权限${p.notificationsGranted ? '已允许' : '未允许'}；省电限制${p.batteryExempt ? '已豁免' : '未豁免，提醒可能被系统推迟（见「权限自检」）'}。`,
      '通知正文会自动精简到一行，展开可看全文；记录后还会有一次即时反馈（同样计入每日上限）。'
    ].join('\n');
    const summary = $('#hub-summary-push');
    if (summary) summary.textContent = p.enabled === true
      ? `${p.morningTime || '07:00'} / ${p.eveningTime || '20:30'} · ${p.analysisEnabled === true ? '后台自动分析' : '仅提醒'}`
      : '未开启 · 到点提醒与建议';
    return p;
  }
  async function loadPush() {
    try {renderPush(await api('/api/push'));}
    catch (error) {const detail = $('#push-detail'); if (detail) detail.textContent = error.message;}
  }
  async function savePush(form) {
    const button = $('button[type=submit]',form), message = $('#push-feedback');
    if (button.disabled || !form.reportValidity()) return;
    button.disabled = true; feedback(message,'正在保存推送设置…');
    const body = {enabled:form.elements.enabled.checked, morningTime:form.elements.morningTime.value, eveningTime:form.elements.eveningTime.value, weeklyEnabled:form.elements.weeklyEnabled.checked, weeklyDay:Number(form.elements.weeklyDay.value) || 7, weeklyTime:form.elements.weeklyTime.value, analysisEnabled:form.elements.analysisEnabled.checked};
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.morningTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.eveningTime)) {feedback(message,'请输入 24 小时制时间，例如 07:00 与 20:30。',true); button.disabled = false; return;}
    if (body.analysisEnabled && state.settings.apiConfigured !== true) {feedback(message,'后台自动分析需要先在「我的 → AI 模型与密钥」保存 API Key。',true); button.disabled = false; return;}
    if (body.enabled) {
      const granted = await ensureNotificationPermission();
      if (!granted) feedback(message,'已保存设置，但系统通知权限未允许：请到手机「设置 → 应用 → 轻衡 → 通知」开启，否则到点不会有提醒。',true);
      try {renderPush(await api('/api/push',body)); feedback(message, granted ? '推送设置已保存。' : '推送设置已保存，但还需要在系统设置里允许通知。', !granted);}
      catch (error) {feedback(message,error.message,true);}
      button.disabled = false; return;
    }
    try {renderPush(await api('/api/push',body)); feedback(message,'推送设置已保存。');}
    catch (error) {feedback(message,error.message,true);} finally {button.disabled = false;}
  }
  async function ensureNotificationPermission() {
    try {
      const state = await api('/api/notification-permission');
      if (state?.granted === true) return true;
      if (state?.requestable !== true) return false;
      const result = await api('/api/notification-permission',{});
      return result?.granted === true;
    } catch {return false;}
  }



  function bindFavoriteFilter(buttonId, apply) {
    const button = $('#' + buttonId);
    if (!button) return;
    button.addEventListener('click', () => {
      const next = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', next ? 'true' : 'false');
      apply(next);
    });
  }

  function setActiveDate(value) {
    if(!validDate(value)) return false;
    activeDate=value; $('#active-date').value=value; syncActiveDateLabel(); setDefaultDates(); render();
    const content=$('#advice-content');
    if (content) {
      content.textContent=''; content.removeAttribute('data-date');
      delete content.dataset.freshAdviceDate; delete content.dataset.adviceLoadedDate; delete content.dataset.savedAdvice;
    }
    return true;
  }

  function markBusyButton(on) {
    const active = document.activeElement;
    if (on) {
      if (active && active.tagName === "BUTTON") { busyButton = active; busyButton.setAttribute("aria-busy", "true"); }
    } else if (busyButton) {
      busyButton.removeAttribute("aria-busy");
      busyButton = null;
    }
  }

  function showBusy(text, target) {
    markBusyButton(true);
    hideBusy();
    const label = text || "正在计算…";
    // 等待反馈只留两种：目标容器内的行内提示，以及一次性 notice。全屏遮罩已删除。
    if (target) {
      const node = document.getElementById(target);
      if (node) { node.hidden = false; const t2 = node.querySelector(".inline-busy-text"); if (t2) t2.textContent = label; }
    }
    // 兜底：任何异常都不该让等待提示常驻。
    busyTimer = setTimeout(() => hideBusy(), 25000);
  }

  function hideBusy() {
    markBusyButton(false);
    if (busyTimer) { clearTimeout(busyTimer); busyTimer = null; }
    const inline = document.getElementById("estimate-busy"); if (inline) inline.hidden = true;
    const planInline = document.getElementById("plan-busy"); if (planInline) planInline.hidden = true;
  }

  function prependHeadingKicker(heading, text) {
    const titleBox = heading?.querySelector('div');
    if (!titleBox || titleBox.querySelector('.heading-kicker')) return;
    const kicker = document.createElement('p');
    kicker.className = 'eyebrow heading-kicker';
    kicker.textContent = text;
    titleBox.prepend(kicker);
  }

  function installPageHeadingStructures() {
    const todayHeading = $('.page-heading', $('#view-today'));
    const datePicker = todayHeading?.querySelector('.date-picker');
    const dateInput = $('#active-date');
    if (todayHeading && datePicker && dateInput) {
      todayHeading.classList.add('page-heading--today');
      prependHeadingKicker(todayHeading, '今日手札');
      const currentDate = document.createElement('time');
      currentDate.id = 'active-date-label';
      currentDate.className = 'date-picker-value';
      currentDate.setAttribute('aria-hidden', 'true');
      dateInput.setAttribute('aria-label', '查看日期');
      datePicker.replaceChildren(currentDate, dateInput);
    }
    const recordHeading = $('.page-heading', $('#view-records'));
    if (recordHeading) {
      recordHeading.classList.add('page-heading--records');
      
    }
    const trendsHeading = $('.page-heading', $('#view-trends'));
    const rangeLabel = trendsHeading?.querySelector('label');
    const rangeSelect = $('#trend-range');
    if (trendsHeading && rangeLabel && rangeSelect) {
      trendsHeading.classList.add('page-heading--trends');
      
      rangeLabel.className = 'range-picker';
      rangeSelect.setAttribute('aria-label', '观察范围');
      const accessibleLabel = document.createElement('span');
      accessibleLabel.className = 'sr-only';
      accessibleLabel.textContent = '观察范围';
      rangeLabel.replaceChildren(accessibleLabel, rangeSelect);
    }
  }

  /** The 今天-page window: training questions only; external sending uses the one-time consent. */
  /**
   * 记录页低频卡片的折叠位（1.4.46 起清空）。
   * 「食品热量参考库」「手动记录餐食」已按入口预算移除：估算卡本身就能描述任意餐食与克重，
   * 这两张卡解决的是同一个低频需求，却各占一个折叠标题。留空数组，机制保留给以后真正的低频卡。
   */
  function installCardCollapse() {
    const groups = [];
    for (const [selector, label] of groups) {
      const anchor = document.querySelector(selector);
      const card = anchor && anchor.closest('article.card');
      if (!card || card.dataset.collapsed === '1') continue;
      const details = document.createElement('details');
      details.className = 'card-collapse';
      const summary = document.createElement('summary');
      summary.textContent = label;
      const body = document.createElement('div');
      body.className = 'card-collapse-body';
      while (card.firstChild) body.appendChild(card.removeChild(card.firstChild));
      details.appendChild(summary);
      details.appendChild(body);
      details.open = false;
      card.appendChild(details);
      card.dataset.collapsed = '1';
    }
  }

  /**
   * Applies one confirmed draft. Training merges into the day's exercise list; the simple metrics
   * merge into the same habit row; weight goes to measurements. Returns what undo has to restore.
   */
  async function applyDraft(draft) {
    if (draft.kind === 'meal') throw new Error('餐食草稿需要在餐食表单生成预览并确认，不能直接写入。');
    const habit = habitRowFor(draft.date) || {date: draft.date};
    const existing = Array.isArray(habit.exercises) ? habit.exercises : [];
    if (draft.kind === 'weight') {
      // 带当天那行的 id 写入：否则同一天会有两行测量，「身体近况」按日期取第一条会读到旧值。
      const before = measurementRowFor(draft.date);
      await api('/api/measurements', {...(before || {}), date: draft.date, weight: draft.payload.weight});
      return {kind: 'weight', date: draft.date, before};
    }
    if (draft.kind === 'training') {
      await api('/api/habits', {...habit, date: draft.date, training: true,
        exercises: [...existing, ...(draft.payload.exercises || [])]});
      return {kind: 'habits', date: draft.date, before: {...habit, date: draft.date, exercises: existing}};
    }
    const key = draft.payload && Object.keys(draft.payload)[0];
    if (!key) throw new Error('这条草稿没有可写入的字段');
    await api('/api/habits', {...habit, date: draft.date, [key]: draft.payload[key]});
    return {kind: 'habits', date: draft.date, before: {...habit, date: draft.date}};
  }

  /** 展开/收起：把内容包进 grid 容器，0fr→1fr 过渡 0.28s（真机验证过，不依赖新 CSS 特性）。 */
  function installDisclosureAnimation() {
    const wrap = details => {
      if (!details || details.tagName !== 'DETAILS') return;
      if (details.querySelector(':scope > .disclosure-body')) return;
      const summary = details.querySelector(':scope > summary');
      if (!summary) return;
      const body = document.createElement('div');
      body.className = 'disclosure-body';
      const inner = document.createElement('div');
      inner.className = 'disclosure-inner';
      while (details.lastChild && details.lastChild !== summary) inner.insertBefore(details.lastChild, inner.firstChild);
      body.append(inner);
      details.append(body);
    };
    document.querySelectorAll('details').forEach(wrap);
    new MutationObserver(records => {
      for (const record of records) {
        // 内容被 innerHTML 重写时，包裹层会被冲掉：从变更目标往上找 details 再包一次。
        const owner = record.target?.closest?.('details');
        if (owner) wrap(owner);
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.tagName === 'DETAILS') wrap(node);
          node.querySelectorAll?.('details').forEach(wrap);
        }
      }
    }).observe(document.body, {childList: true, subtree: true});
  }
/* Fragment 15-ui-refresh -- shared presentation helpers for the 42 visual refresh.
 * Pure view models + tiny UI adapters only. No storage, no health formulas, no direct DOM queries. */
  const UI_ICONS = {
    meal: '<path d="M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M16 21V3c2.2 2.2 2.5 5.2 1.5 8H16"/>',
    training: '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
    edit: '<path d="M4 20h4L18.5 9.5a2.2 2.2 0 0 0-3.1-3.1L5 17v3Z"/><path d="m13.8 8.2 2.8 2.8"/>',
    body: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 8.5a4 4 0 0 1 7 0M12 10.5v3"/>',
    insight: '<path d="M4 12c1.3-1.2 2.1-3 2.6-5.4.7 3.1 2.4 5 5.4 5.4-3 .5-4.7 2.3-5.4 5.4C6.1 15 5.3 13.2 4 12Z"/><path d="M15.5 4.5c.4 1.7 1.3 2.6 3 3-1.7.4-2.6 1.3-3 3-.4-1.7-1.3-2.6-3-3 1.7-.4 2.6-1.3 3-3Z"/><circle cx="18.5" cy="16" r="1.2"/>',
    evidence: '<path d="M6 3.5h9l3 3V20.5H6Z"/><path d="M15 3.5v3h3M9 11h6M9 14.5h6M9 18h3.5"/>',
    calc: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01M8.5 18h3.5"/>',
    reminder: '<path d="M6 16.5c1.5-1.6 2.2-3.6 2.2-6a3.8 3.8 0 0 1 7.6 0c0 2.4.7 4.4 2.2 6Z"/><path d="M10 19a2 2 0 0 0 4 0M12 4v2"/>',
    refresh: '<path d="M14.9 5.6A7.5 7.5 0 1 0 12 19.5"/><path d="M18.1 3.1l.76 5.09-5.1-.72"/>',
    summary: '<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>',
    growth: '<path d="M12 20v-7"/><path d="M12 13c-3.8 0-5.6-2.1-5.6-5.6 3.8 0 5.6 2.1 5.6 5.6ZM12 15c0-3.4 1.8-5.5 5.6-5.5 0 3.4-1.8 5.5-5.6 5.5Z"/>',
    trends: '<circle cx="12" cy="12" r="8"/><path d="m7 15 3-3 2 2 5-6"/><path d="M14 8h3v3"/>',
    camera: '<path d="M4 8.5h3l1.4-2h7.2L17 8.5h3v10H4Z"/><circle cx="12" cy="13.5" r="3"/>',
    gallery: '<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="8.5" cy="9.5" r="1.3"/><path d="m5 17 4.5-4 3 2.8 2.5-2.2L20 18"/>',
    mic: '<rect x="9" y="4" width="6" height="11" rx="3"/><path d="M6.5 12.5a5.5 5.5 0 0 0 11 0M12 18v3M9 21h6"/>',
    send: '<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>',
    // 「我的」功能按钮图标（2027-01-01）：同一 24 网格 / 1.5 描边，语义一一对应。
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
    trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
    external: '<path d="M14 5h5v5M19 5l-8 8M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14"/>',
    key: '<circle cx="8.5" cy="15.5" r="3.5"/><path d="m11 13 8.5-8.5M15.5 8 18 10.5"/>',
    restore: '<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"/><path d="M4.5 20.5v-5h5"/>',
    search: '<circle cx="11" cy="11" r="5.5"/><path d="m15.2 15.2 4.3 4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    link: '<path d="m9.5 14.5 5-5M8 12l-2.2 2.2a3.4 3.4 0 0 0 4.8 4.8l2.2-2.2M16 12l2.2-2.2a3.4 3.4 0 0 0-4.8-4.8L11.2 7.2"/>',
    bookmark: '<path d="M7 4.5h10v15l-5-3.5-5 3.5Z"/>'
  };
  function uiIcon(name, extraClass = '') {
    const body = UI_ICONS[name] || '';
    return `<svg class="ui-icon${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }
  function uiMotionAllowed() {
    try { return !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch { return true; }
  }
  function uiScrollBehavior() { return uiMotionAllowed() ? 'smooth' : 'auto'; }
  function uiScrollIntoView(node, options = {}) {
    if (!node || typeof node.scrollIntoView !== 'function') return;
    node.scrollIntoView({...options, behavior: options.behavior === 'instant' ? 'auto' : uiScrollBehavior()});
  }
  function uiHaptic(kind = 'light') {
    try {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.haptic === 'function') return bridge.haptic(String(kind));
    } catch {}
    return false;
  }
  const FOCUS_ACTIONS = {
    meal: {key: 'meal', label: '记一餐', icon: 'meal', target: 'meal-text'},
    training: {key: 'training', label: '训练', icon: 'training', target: 'training-form'},
    body: {key: 'body', label: '身体', icon: 'body', target: 'measurement-weight'}
  };
  /**
   * Today focus is a view over already-decided facts: no new score and no health threshold lives here.
   * Input: {proteinNow, proteinMin, trained, hasFood, agenda, trainingEnabled, today}
   */
  function todayFocusModel(input) {
    const src = input || {};
    const agenda = Array.isArray(src.agenda) ? src.agenda.filter(item => item && item.label) : [];
    const target = String(agenda[0] && agenda[0].target || '');
    const trainingAllowed = src.trainingEnabled !== false;
    const proteinNow = Number.isFinite(Number(src.proteinNow)) && src.proteinNow !== null && src.proteinNow !== undefined ? Number(src.proteinNow) : null;
    const proteinMin = Number.isFinite(Number(src.proteinMin)) && src.proteinMin !== null && src.proteinMin !== undefined ? Number(src.proteinMin) : null;
    const mealCount = Number.isFinite(Number(src.mealsCount)) ? Math.max(0, Math.round(Number(src.mealsCount))) : 0;
    const proteinGrams = value => value % 1 ? String(Math.round(value * 10) / 10) : String(Math.round(value));
    const echoFacts = [];
    if (src.hasFood === true) echoFacts.push(mealCount > 0 ? `已记下 ${mealCount} 餐` : '今天已有饮食记录');
    if (src.trained === true) echoFacts.push('训练已记下');
    const echo = echoFacts.join(' · ');
    let conclusion = '';
    let proteinGap = false;
    if (proteinNow !== null && proteinMin !== null && proteinNow < proteinMin) {
      const gap = Math.round(proteinMin - proteinNow);
      if (gap > 0) {conclusion = `${src.trained ? '训练日 · ' : ''}蛋白 ${proteinGrams(proteinNow)} / ${Math.round(proteinMin)} g`; proteinGap = true;}
    }
    let primaryKey = 'meal';
    if (!proteinGap) {
      if (target === 'training-form' || target === 'ai-plan') primaryKey = 'training';
      else if (/measurement|body|weight|habit-sleep/.test(target)) primaryKey = 'body';
      if (primaryKey === 'training' && !trainingAllowed) primaryKey = 'meal';
    }
    if (!conclusion) {
      if (src.today === false) conclusion = agenda[0] ? String(agenda[0].label) : '查看这一天的记录与建议。';
      else if (agenda[0]) conclusion = String(agenda[0].label);
      else if (src.hasFood === false) conclusion = '今天还没有记录 · 从第一餐开始';
      else if (proteinNow !== null && proteinMin !== null) conclusion = `${src.trained ? '训练日 · ' : ''}蛋白 ${proteinGrams(proteinNow)} / ${Math.round(proteinMin)} g`;
      else if (src.trained) conclusion = '今天已训练 · 按计划补齐记录';
      else conclusion = '今天就按计划走';
    }
    const actions = ['meal', trainingAllowed ? 'training' : '', 'body'].filter(Boolean).map(key => FOCUS_ACTIONS[key]);
    return {
      conclusion,
      echo,
      primaryKey,
      actions,
      reasons: [...new Set((Array.isArray(src.reasons) ? src.reasons : []).map(x => String(x || '').trim()).filter(Boolean))]
    };
  }
  /** First paragraph/sentence of an answer as the card conclusion. The raw text is never rewritten. */
  function answerInsightModel(text, label = '观察') {
    const raw = String(text ?? '');
    const first = raw.replace(/\r/g, '').split(/\n\s*\n/).map(block => block.trim()).filter(Boolean)[0] || '';
    const cleaned = first.split('\n')[0].replace(/^#{1,6}\s*/, '').replace(/^[-*•]\s*/, '').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
    const sentence = cleaned.split(/(?<=[。！？!?])/).map(part => part.trim()).filter(Boolean)[0] || cleaned;
    const conclusion = sentence.length > 96 ? sentence.slice(0, 95).trim() + '…' : sentence;
    return {label, conclusion: conclusion || '这条回答没有可读的摘要，展开可看全文。', full: raw};
  }
  /** Structured daily advice from the optional persisted presentation, else legacy plain lines. */
  function advicePresentation(row) {
    const src = row || {};
    const raw = String(src.message || '').replace(/\r/g, '').trim();
    const p = src.presentation;
    let verdict = p && typeof p.verdict === 'string' ? p.verdict.trim() : '';
    let actions = p && Array.isArray(p.actions) ? p.actions.map(x => String(x || '').trim()).filter(Boolean).slice(0, 2) : [];
    if (!verdict) {
      const lines = raw.split(/\n+/).map(line => line.trim()).filter(Boolean);
      verdict = lines[0] || '';
      actions = lines.slice(1, 3);
    }
    const full = raw || [verdict, ...actions].filter(Boolean).join('\n');
    return {verdict: verdict || '今天还没有可读的建议。', actions, full};
  }
  /** One vocabulary for Today / profile history / push lists so meal never leaks as a raw slot key. */
  const ADVICE_SLOT_LABELS = {manual: '手动获取', morning: '白天建议', meal: '餐后反馈', evening: '晚间复盘', weekly: '每周复盘'};
  function adviceSlotLabel(slot) {
    const key = String(slot || '');
    return ADVICE_SLOT_LABELS[key] || (key ? '今日建议' : '建议');
  }
  function adviceSourceLabel(row) {
    const source = String(row && row.source || '');
    if (source === 'api') return '联网生成';
    if (source === 'local') return '本地建议';
    if (source === 'skipped') return '已跳过';
    return '提醒';
  }
  /** Copy for the one-time first-record capsule. Missing targets stay missing; no difference is invented. */
  function firstRecordInsightModel(input) {
    const src = input || {};
    const protein = Number.isFinite(Number(src.proteinNow)) && src.proteinNow !== null && src.proteinNow !== undefined ? Number(src.proteinNow) : null;
    const min = Number.isFinite(Number(src.proteinMin)) && src.proteinMin !== null && src.proteinMin !== undefined ? Number(src.proteinMin) : null;
    if (protein !== null && protein > 0) {
      if (min !== null && min > protein) return {tag: '首次洞察', text: `已记录蛋白质 ${Math.round(protein)}g，今天还差 ${Math.round(min - protein)}g`};
      return {tag: '首次洞察', text: `已记录蛋白质 ${Math.round(protein)}g，目标已记下`};
    }
    if (src.kind === 'weight' && Number.isFinite(Number(src.weight))) return {tag: '首次洞察', text: `已记录体重 ${Number(src.weight)} kg，趋势从这里开始`};
    if (src.kind === 'sleep' && Number.isFinite(Number(src.sleep))) return {tag: '首次洞察', text: `已记录睡眠 ${Number(src.sleep)} 小时`};
    if (src.kind === 'water' && Number.isFinite(Number(src.water))) return {tag: '首次洞察', text: `已记录饮水 ${Math.round(Number(src.water))} ml`};
    if (src.kind === 'training') return {tag: '首次洞察', text: '已记录今天的训练，负荷趋势开始积累'};
    return {tag: '首次洞察', text: '第一笔记录已保存，今天的画面会跟着数据变化'};
  }
/* Fragment 16-ui-decision-core -- deterministic, local-only daily decision synthesis.
 * No DOM, no network, no diagnosis: facts are compared by the app's existing thresholds and
 * returned as one prioritized next action plus evidence / data gaps for explainable cards. */
  function buildTodayDecision(input) {
    const src = input || {};
    const agenda = Array.isArray(src.agenda) ? src.agenda.filter(item => item && item.label) : [];
    const trainingAllowed = src.trainingEnabled !== false;
    const today = src.today !== false;
    const num = value => (value === null || value === undefined || !Number.isFinite(Number(value))) ? null : Number(value);
    const proteinNow = num(src.proteinNow), proteinMin = num(src.proteinMin);
    const caloriesNow = num(src.caloriesNow);
    const range = src.calorieRange && Number.isFinite(Number(src.calorieRange.max)) ? {min:num(src.calorieRange.min), max:num(src.calorieRange.max)} : null;
    const fatNow = num(src.fatNow), fatMax = num(src.fatMax);
    const sleep = num(src.sleepHours);
    const sleepAvg7 = num(src.sleepAvg7), sleepNights = Math.max(0, Math.round(num(src.sleepNights) || 0));
    const hasFood = src.hasFood !== false && (proteinNow !== null || caloriesNow !== null);
    const trained = src.trained === true;
    const mealCount = Number.isFinite(Number(src.mealsCount)) ? Math.max(0, Math.round(Number(src.mealsCount))) : 0;
    const plannedToday = src.plannedToday === true;
    const load = src.load && Number.isFinite(Number(src.load.ratio)) ? {flag:String(src.load.flag || 'ok'), ratio:Number(src.load.ratio)} : null;
    const reasons = [], missing = [], evidence = [];
    if (sleep !== null) {
      evidence.push(`睡眠 ${fmt(sleep, 1)} 小时`);
      if (sleep < 6) reasons.push(`昨夜睡眠 ${fmt(sleep, 1)} 小时`);
    } else missing.push('睡眠未记录');
    if (plannedToday) evidence.push(trained ? '今日训练已记录' : '今日按计划训练');
    else if (trained) evidence.push('今天已训练');
    if (proteinNow !== null) evidence.push(proteinMin !== null ? `蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)}/${fmt(proteinMin, 0)} g` : `蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)} g`);
    if (caloriesNow !== null) {
      evidence.push(range ? `热量 ${fmt(caloriesNow, 0)}/${fmt(range.min, 0)}–${fmt(range.max, 0)} kcal` : `热量 ${fmt(caloriesNow, 0)} kcal`);
      if (!range) missing.push('热量目标未测算');
    }
    if (fatNow !== null && fatMax !== null) evidence.push(`脂肪 ${fmt(fatNow, 1)}/${fmt(fatMax, 0)} g`);
    if (load && load.flag === 'high') reasons.push(`近 7 天训练负荷比 ${load.ratio.toFixed(2)}，偏高`);
    else if (load && load.flag === 'low') reasons.push(`近 7 天训练负荷比 ${load.ratio.toFixed(2)}，偏低`);

    let conclusion = '', primaryKey = 'meal', tone = 'info';
    const proteinGap = proteinNow !== null && proteinMin !== null ? Math.round(proteinMin - proteinNow) : 0;
    const proteinProgress = proteinNow !== null && proteinMin !== null
      ? `${trained ? '训练日 · ' : ''}蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)} / ${fmt(proteinMin, 0)} g`
      : '';
    const echoFacts = [];
    if (hasFood || mealCount > 0) echoFacts.push(mealCount > 0 ? `已记下 ${mealCount} 餐` : '今天已有饮食记录');
    if (trained) echoFacts.push('训练已记下');
    const echo = echoFacts.join(' · ');
    if (proteinGap > 0) reasons.push(`蛋白还差 ${proteinGap} g`);
    const fatOver = fatNow !== null && fatMax !== null ? fatNow - fatMax : 0;
    const calorieOver = caloriesNow !== null && range && range.max !== null ? caloriesNow - range.max : 0;
    const lowSleep = sleep !== null && sleep < 6;
    const lowSleepAverage = sleepAvg7 !== null && sleepAvg7 < 6.8 && sleepNights >= 3;
    const todayTrainingDue = today && trainingAllowed && plannedToday && !trained;
    const target = String((agenda[0] && agenda[0].target) || '');
    if (!hasFood && caloriesNow === null) {
      conclusion = today ? '今天还没有记录 · 从第一餐开始' : '查看这一天的记录与建议。';
      primaryKey = 'meal';
    } else if (todayTrainingDue && lowSleep) {
      conclusion = `昨夜睡眠 ${fmt(sleep, 1)} 小时 · 今天训练建议减量`;
      primaryKey = 'training'; tone = 'warn';
      reasons.unshift('睡眠不足叠加训练日，优先降低强度或缩短时长');
    } else if (todayTrainingDue && lowSleepAverage) {
      conclusion = `近 7 天平均睡眠 ${fmt(sleepAvg7, 1)} 小时 · 今天训练建议减量`;
      primaryKey = 'training'; tone = 'warn';
      reasons.unshift('近 7 天睡眠偏少叠加训练日，优先降低强度或缩短时长');
    } else if (todayTrainingDue && load && load.flag === 'high') {
      conclusion = `近 7 天训练负荷比 ${load.ratio.toFixed(2)} 偏高 · 今天训练建议保守`;
      primaryKey = 'training'; tone = 'warn';
      reasons.unshift('近期训练负荷偏高，今天优先保证动作质量或缩短时长');
    } else if (proteinGap > 0) {
      conclusion = proteinProgress;
      primaryKey = 'meal'; tone = 'info';
    } else if (fatOver > 0) {
      conclusion = `脂肪已超 ${fmt(fatOver, 0)} g · 下一餐清淡些`;
      primaryKey = 'meal'; tone = 'warn';
    } else if (calorieOver > 0) {
      conclusion = `热量已超上限 ${fmt(calorieOver, 0)} kcal · 下一餐减量`;
      primaryKey = 'meal'; tone = 'warn';
    } else if (todayTrainingDue) {
      conclusion = agenda[0] && agenda[0].label || '今天按计划训练';
      primaryKey = 'training';
    } else if (agenda[0]) {
      conclusion = String(agenda[0].label);
      primaryKey = target === 'training-form' || target === 'ai-plan' ? 'training'
        : (/measurement|body|weight|habit-sleep/.test(target) ? 'body' : 'meal');
    } else if (trained) conclusion = proteinProgress || '今天已训练 · 按计划补齐记录';
    else conclusion = proteinProgress || '今天就按计划走';
    if (!trainingAllowed && primaryKey === 'training') primaryKey = 'meal';
    if (trained) reasons.unshift('今天已记录训练');
    const actions = ['meal', trainingAllowed ? 'training' : '', 'body'].filter(Boolean).map(key => ({
      key, label: key === 'meal' ? '记一餐' : key === 'training' ? '训练' : '身体',
      target: key === 'meal' ? 'meal-text' : key === 'training' ? 'training-form' : 'measurement-weight'
    }));
    return {
      conclusion, echo, primaryKey, tone, actions,
      reasons: [...new Set(reasons.filter(Boolean))],
      evidence: [...new Set(evidence.filter(Boolean))],
      missing: [...new Set(missing.filter(Boolean))],
      confidence: missing.length >= 2 ? 'low' : missing.length === 1 ? 'partial' : 'high'
    };
  }
/* Fragment 17-ui-meal-memory -- pure personal meal-memory aggregation from local history.
 * Repeated meals (or favorites) become one-tap recall cards; no new database or cloud profile. */
  function buildMealMemory(meals, limit = 3) {
    const list = Array.isArray(meals) ? meals : [];
    const groups = new Map();
    for (const meal of list) {
      if (!meal || typeof meal !== 'object') continue;
      let name = '';
      try {name = typeof stripQuickTag === 'function' ? stripQuickTag(meal.name) : String(meal.name || '');} catch {name = String(meal.name || '');}
      name = String(name || '').replace(/\s+/g, ' ').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const date = String(meal.date || '');
      const time = String(meal.mealTime || '');
      const prev = groups.get(key);
      if (!prev) {
        groups.set(key, {key, name, count: 1, favorite: meal.favorite === true, latest: meal, lastDate: date, lastTime: time});
        continue;
      }
      prev.count += 1;
      prev.favorite = prev.favorite || meal.favorite === true;
      const newer = date > prev.lastDate || (date === prev.lastDate && time >= prev.lastTime);
      if (newer) {prev.latest = meal; prev.lastDate = date; prev.lastTime = time;}
    }
    return [...groups.values()]
      .filter(row => row.count >= 2 || row.favorite)
      .sort((a, b) => b.count - a.count || Number(b.favorite) - Number(a.favorite) || b.lastDate.localeCompare(a.lastDate))
      .slice(0, Math.max(1, limit))
      .map(row => {
        const meal = row.latest || {};
        const kcal = Number(meal.calories ?? meal.totals?.calories);
        const protein = Number(meal.protein ?? meal.totals?.protein);
        return {
          id: meal.id ?? '', key: row.key, name: row.name, count: row.count, favorite: row.favorite,
          mealType: meal.mealType || '', kcal: Number.isFinite(kcal) ? Math.round(kcal) : null,
          protein: Number.isFinite(protein) ? Math.round(protein * 10) / 10 : null, lastDate: row.lastDate
        };
      });
  }

  /** 「常吃的一餐」只做展示管理：隐藏某张回忆卡不删除任何原始饮食记录。 */
  const MEAL_MEMORY_HIDDEN_KEY = 'qingheng.mealMemoryHidden';
  function mealMemoryHiddenKeys() {
    try {
      const raw = JSON.parse(localStorage.getItem(MEAL_MEMORY_HIDDEN_KEY) || '[]');
      return Array.isArray(raw) ? [...new Set(raw.map(String).filter(Boolean))] : [];
    } catch { return []; }
  }
  function setMealMemoryHiddenKeys(keys) {
    try { localStorage.setItem(MEAL_MEMORY_HIDDEN_KEY, JSON.stringify([...new Set((keys || []).map(String).filter(Boolean))])); } catch {}
  }
  function hideMealMemory(key) {
    const next = [...new Set([...mealMemoryHiddenKeys(), String(key)])];
    setMealMemoryHiddenKeys(next);
  }
  function restoreMealMemory(key) {
    setMealMemoryHiddenKeys(mealMemoryHiddenKeys().filter(item => item !== String(key)));
  }
  function clearHiddenMealMemory() { setMealMemoryHiddenKeys([]); }
/* Fragment 18-ui-training-autoreg -- local training auto-regulation advice.
 * Reads actual effort tags, completed exercises and missed planned days; explains one adjustment
 * for the next session. No diagnosis, no readiness score, no writes. */
  function buildTrainingAutoregulation(input) {
    const src = input || {};
    const habits = Array.isArray(src.habits) ? src.habits : [];
    const planned = Array.isArray(src.planned) ? src.planned.filter(day => day && day.date) : [];
    const refDate = /^\d{4}-\d{2}-\d{2}$/.test(String(src.refDate || '')) ? String(src.refDate) : '';
    const dayMs = 86400000;
    const refTime = refDate ? new Date(refDate + 'T00:00:00').getTime() : Date.now();
    const gapOf = date => Math.round((refTime - new Date(String(date) + 'T00:00:00').getTime()) / dayMs);
    const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(String(date || ''));
    const hasMoves = row => !!(row && Array.isArray(row.exercises) && row.exercises.some(item => item && item.name));
    const recent = habits.filter(row => row && validDate(row.date) && row.date <= refDate && gapOf(row.date) >= 0 && gapOf(row.date) <= 7)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const effortRows = recent.filter(row => ['tooLight', 'justRight', 'tired', 'tooMuch'].includes(String(row.effort || '')));
    const heavy = effortRows.filter(row => row.effort === 'tired' || row.effort === 'tooMuch').length;
    const light = effortRows.filter(row => row.effort === 'tooLight').length;
    const lastEffort = effortRows[0] ? effortRows[0].effort : null;
    const lastWorkout = habits.filter(row => row && validDate(row.date) && row.date <= refDate && hasMoves(row))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || null;
    let lastSets = 0, lastVolume = 0;
    if (lastWorkout) {
      for (const item of lastWorkout.exercises) {
        if (!item || !item.name) continue;
        const details = Array.isArray(item.setDetails) && item.setDetails.length ? item.setDetails : [];
        if (details.length) {
          lastSets += details.length;
          for (const set of details) {
            const reps = Number(set && set.reps), kg = Number(set && set.weight);
            if (Number.isFinite(reps) && Number.isFinite(kg) && reps > 0 && kg > 0) lastVolume += reps * kg;
          }
        } else {
          // 与 trainingStatsOf 同口径：只有 sets>0 才计组数；有氧/缺组次的行不能按 1 组抬高「最近一次训练」。
          const sets = Math.max(0, Math.round(Number(item.sets) || 0));
          const reps = Number(item.reps), kg = Number(item.weight);
          lastSets += sets;
          if (sets > 0 && Number.isFinite(reps) && Number.isFinite(kg) && reps > 0 && kg > 0) lastVolume += reps * kg * sets;
        }
      }
    }
    const missed = planned.filter(day => validDate(day.date) && day.date < refDate && gapOf(day.date) >= 0 && gapOf(day.date) <= 7
      && !habits.some(row => row && row.date === day.date && hasMoves(row)));
    const reasons = [], evidence = [];
    if (lastWorkout) evidence.push('最近一次训练 · ' + lastWorkout.date + (lastSets ? ' · ' + lastSets + ' 组' : '') + (lastVolume > 0 ? ' · ' + Math.round(lastVolume) + ' kg' : ''));
    if (effortRows.length) evidence.push('近 7 天反馈 · ' + effortRows.length + ' 次');
    if (missed.length) evidence.push('近 7 天错过计划 · ' + missed.length + ' 次');
    let action = 'keep', title = '保持当前安排', detail = '最近训练反馈刚好，按下一节原计划继续；不需要补课或加量。';
    if (lastEffort === 'tooMuch' || heavy >= 2) {
      action = 'deload';
      title = '下一次训练 · 减载一档';
      detail = '下一次同类训练总量下调：负重约 ×0.9、组数 −1；有氧先不加量。';
      reasons.push(heavy >= 2 ? '近 7 天有 ' + heavy + ' 次练到累' : '最近一次训练反馈为太累');
    } else if (light >= 2 && heavy === 0) {
      action = 'push';
      title = '下一次训练 · 加一档';
      detail = '第一个主动作 +1 组（已满 5 组则目标次数 +1），其余动作保持；下次仍按实际完成质量再决定是否加负重。';
      reasons.push('近 7 天有 ' + light + ' 次觉得太轻');
    } else if (missed.length >= 1) {
      action = 'resume';
      title = '下一次训练 · 照原计划继续';
      detail = '错过的训练不补课、不叠加，直接做下一节原计划。';
      reasons.push('近 7 天错过 ' + missed.length + ' 次计划');
    } else if (lastEffort === 'justRight') {
      reasons.push('最近一次训练反馈为刚好');
    }
    if (missed.length && action !== 'resume') reasons.push('近 7 天另有 ' + missed.length + ' 次计划未记录，不追补');
    return {
      action, title, detail, reasons,
      evidence,
      hasSignal: !!(lastWorkout || effortRows.length || missed.length),
      lastEffort, heavy, light, missedCount: missed.length,
      lastSets, lastVolume: Math.round(lastVolume)
    };
  }
  /** Pure display adjustment for the next/today session; never writes or drops recorded sets. */
  function adjustExercisesForAutoreg(items, action) {
    if (!Array.isArray(items)) return [];
    const mode = action === 'deload' ? 'deload' : action === 'push' ? 'push' : '';
    let pushed = false;
    // 减载同样落到健身房可装的档位：优先向下取一档，绝不因四舍五入把重量抬回原值。
    const lighterLoad = (name, kg) => {
      const value = Number(kg);
      if (!Number.isFinite(value) || value <= 0) return kg;
      if (typeof reduceLoadableWeightKg === 'function') {
        const reduced = reduceLoadableWeightKg(name, value * 0.9, value);
        return reduced && reduced > 0 ? reduced : kg;
      }
      if (typeof loadableWeightKg === 'function') {
        const loaded = loadableWeightKg(name, value * 0.9);
        return loaded && loaded > 0 ? loaded : kg;
      }
      return Math.round(value * 0.9 * 2) / 2;
    };
    return items.map(item => {
      if (!item || !item.name) return {...(item || {})};
      const copy = {...item};
      const name = String(item.name || '');
      const cardio = Number(item.distanceKm) > 0 || Number(item.durationMin) > 0 || /跑步|慢跑|快走|骑行|游泳|椭圆|划船机/.test(name);
      if (cardio || !mode) return copy;
      if (Array.isArray(item.setDetails) && item.setDetails.length) {
        let details = item.setDetails.map(set => ({...(set || {})}));
        if (mode === 'deload') {
          details = details.slice(0, Math.max(1, details.length - 1));
          details = details.map(set => {
            const kg = Number(set.weight);
            return {...set, weight: Number.isFinite(kg) && kg > 0 ? lighterLoad(name, kg) : set.weight, done: false};
          });
        } else if (!pushed) {
          if (details.length < 5) {
            const last = details[details.length - 1] || {reps: null, weight: null};
            details.push({...last, done: false});
          }
          pushed = true;
        }
        copy.setDetails = details;
        copy.sets = details.length;
        if (details[0] && Number.isFinite(Number(details[0].weight))) copy.weight = Number(details[0].weight);
      } else {
        const sets = Math.max(1, Math.round(Number(item.sets) || 1));
        if (mode === 'deload') {
          copy.sets = Math.max(1, sets - 1);
          const kg = Number(item.weight);
          if (Number.isFinite(kg) && kg > 0) copy.weight = lighterLoad(name, kg);
        } else if (!pushed) {
          // 组数是首要进步指标；已经到 5 组上限时改用目标次数 +1。
          if (sets < 5) copy.sets = sets + 1;
          else if (Number.isFinite(Number(item.reps)) && Number(item.reps) > 0) copy.reps = Number(item.reps) + 1;
          pushed = true;
        }
      }
      return copy;
    });
  }
/* Fragment 19-ui-weekly-experiment -- local N-of-1 weekly experiment suggestion & review.
 * One small behaviour for seven days, measured from existing logs, never a diagnosis. */
  function experimentDayAdd(date, delta) {
    const d = new Date(String(date) + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function buildExperimentSuggestion(input) {
    const src = input || {};
    const meals = Array.isArray(src.meals) ? src.meals : [];
    const habits = Array.isArray(src.habits) ? src.habits : [];
    const refDate = /^\d{4}-\d{2}-\d{2}$/.test(String(src.refDate || '')) ? String(src.refDate) : '';
    if (!refDate) return null;
    const dates = [];
    for (let i = 0; i < 7; i++) dates.push(experimentDayAdd(refDate, -i));
    const has = date => dates.includes(String(date || ''));
    const byDay = new Map();
    for (const meal of meals) {
      if (!meal || !has(meal.date)) continue;
      const item = byDay.get(meal.date) || {protein: 0, fat: 0, meals: 0};
      const p = Number(meal.protein ?? meal.totals?.protein), f = Number(meal.fat ?? meal.totals?.fat);
      if (Number.isFinite(p)) item.protein += p;
      if (Number.isFinite(f)) item.fat += f;
      item.meals += 1;
      byDay.set(meal.date, item);
    }
    const foodDays = [...byDay.values()];
    const mealDays = foodDays.length;
    const avgProtein = mealDays ? Math.round(foodDays.reduce((s, d) => s + d.protein, 0) / mealDays * 10) / 10 : null;
    const avgFat = mealDays ? Math.round(foodDays.reduce((s, d) => s + d.fat, 0) / mealDays * 10) / 10 : null;
    const profile = src.profile || {};
    const proteinMin = Number(profile.proteinMin), fatMax = Number(profile.fatMax);
    const base = {startDate: refDate, endDate: experimentDayAdd(refDate, 6), createdAt: new Date().toISOString(), reviewRequested: false};
    if (mealDays >= 3 && Number.isFinite(proteinMin) && proteinMin > 0 && avgProtein < proteinMin - 3) {
      return {...base, id: 'exp-' + refDate + '-protein', key: 'protein', metric: 'protein', title: '每餐先补一份蛋白', unit: 'g', direction: 'up',
        baseline: avgProtein, target: Math.round(proteinMin),
        why: '过去 7 天有记录的 ' + mealDays + ' 天，平均蛋白 ' + avgProtein + ' g，低于目标 ' + Math.round(proteinMin) + ' g。',
        action: '未来 7 天：每餐先吃一份蛋白来源（鸡蛋/奶/豆制品/肉鱼），早餐也加一份。'};
    }
    if (mealDays >= 3 && Number.isFinite(fatMax) && fatMax > 0 && avgFat > fatMax + 3) {
      return {...base, id: 'exp-' + refDate + '-fat', key: 'fat', metric: 'fat', title: '每餐少一点油', unit: 'g', direction: 'down',
        baseline: avgFat, target: Math.round(fatMax),
        why: '过去 7 天有记录的 ' + mealDays + ' 天，平均脂肪 ' + avgFat + ' g，高于上限 ' + Math.round(fatMax) + ' g。',
        action: '未来 7 天：选择清蒸/白灼/烤，少点一次油炸菜或含油酱汁。'};
    }
    const sleepValues = habits.filter(row => row && has(row.date) && Number.isFinite(Number(row.sleep)) && Number(row.sleep) > 0).map(row => Number(row.sleep));
    if (sleepValues.length >= 3) {
      const avgSleep = Math.round(sleepValues.reduce((s, v) => s + v, 0) / sleepValues.length * 10) / 10;
      if (avgSleep < 6.8) {
        return {...base, id: 'exp-' + refDate + '-sleep', key: 'sleep', metric: 'sleep', title: '先多睡 30 分钟', unit: '小时', direction: 'up',
          baseline: avgSleep, target: Math.min(7, Math.round((avgSleep + 0.5) * 10) / 10),
          why: '过去 7 天有记录的 ' + sleepValues.length + ' 晚，平均睡眠 ' + avgSleep + ' 小时，低于 7 小时。',
          action: '未来 7 天：固定上床时间，先比本周平均多睡 30 分钟。'};
      }
    }
    return null;
  }
  function experimentObservedDays(input) {
    const src = input || {};
    const refDate = /^\d{4}-\d{2}-\d{2}$/.test(String(src.refDate || '')) ? String(src.refDate) : '';
    if (!refDate) return {mealDays: 0, sleepNights: 0, enough: false};
    const dates = [];
    for (let i = 0; i < 7; i++) dates.push(experimentDayAdd(refDate, -i));
    const mealDates = new Set((Array.isArray(src.meals) ? src.meals : []).filter(meal => meal && dates.includes(String(meal.date || ''))).map(meal => meal.date));
    const sleepDates = new Set((Array.isArray(src.habits) ? src.habits : []).filter(row => row && dates.includes(String(row.date || '')) && Number(row.sleep) > 0).map(row => row.date));
    return {mealDays: mealDates.size, sleepNights: sleepDates.size, enough: mealDates.size >= 3 || sleepDates.size >= 3};
  }
  function reviewWeeklyExperiment(experiment, input) {
    const exp = experiment || {}, src = input || {};
    const refDate = /^\d{4}-\d{2}-\d{2}$/.test(String(src.refDate || '')) ? String(src.refDate) : '';
    const end = exp.endDate || refDate;
    const last = refDate && refDate < end ? refDate : end;
    const inPeriod = date => String(date || '') >= String(exp.startDate || '') && String(date || '') <= String(last || '');
    const metric = String(exp.metric || '');
    const byDay = new Map();
    if (metric === 'protein' || metric === 'fat') {
      for (const meal of (Array.isArray(src.meals) ? src.meals : [])) {
        if (!meal || !inPeriod(meal.date)) continue;
        const v = Number(meal[metric] ?? meal.totals?.[metric]);
        if (!Number.isFinite(v)) continue;
        const row = byDay.get(meal.date) || {sum: 0, seen: false};
        row.sum += v; row.seen = true; byDay.set(meal.date, row);
      }
    } else if (metric === 'sleep') {
      for (const row of (Array.isArray(src.habits) ? src.habits : [])) {
        if (!row || !inPeriod(row.date)) continue;
        const v = Number(row.sleep);
        if (Number.isFinite(v) && v > 0) byDay.set(row.date, {sum: v, seen: true});
      }
    }
    const days = byDay.size;
    const current = days ? Math.round([...byDay.values()].reduce((s, row) => s + row.sum, 0) / days * 10) / 10 : null;
    const baseline = Number(exp.baseline), target = Number(exp.target);
    const delta = current !== null && Number.isFinite(baseline) ? Math.round((current - baseline) * 10) / 10 : null;
    const unit = exp.unit || '';
    const title = exp.title || '本周小实验';
    if (days < 2 || current === null) {
      return {status: 'insufficient', statusLabel: '记录不足', days, current, delta,
        observation: '这个周期只有 ' + days + ' 天可用记录，暂时看不出变化。',
        nextStep: '先保证记录至少 3 天，再决定继续还是调整；不根据 1 天数据下结论。'};
    }
    let success = false, improving = false;
    if (exp.direction === 'down') {success = current <= target + 2; improving = delta < -0.05;}
    else {const tol = metric === 'sleep' ? 0.2 : 2; success = current >= target - tol; improving = delta > 0.05;}
    const status = success ? 'done' : improving ? 'progress' : 'flat';
    const statusLabel = success ? '达成' : improving ? '有改善' : '暂无变化';
    const arrow = delta > 0 ? '+' : '';
    return {
      status, statusLabel, days, current, delta,
      observation: '本周有记录的 ' + days + ' 天：' + (metric === 'sleep' ? '平均睡眠 ' : metric === 'fat' ? '平均脂肪 ' : '平均蛋白 ') + current + ' ' + unit
        + '；开始前基线 ' + baseline + ' ' + unit + (Number.isFinite(delta) ? '，变化 ' + arrow + delta + ' ' + unit : '') + '。',
      nextStep: success ? '这项已经到位，下周不必继续当作实验，保留这个做法即可。'
        : improving ? '方向对了：下周继续同一件小事，不额外加码。'
        : '先回看执行是否到位；下周只把动作再缩小一点，不同时加第二个改变。'
    };
  }
  function saveWeeklyExperiment(exp) {
    state.prefs = {...(state.prefs || {}), weeklyExperiment: exp || null};
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({weeklyExperiment: exp || null});
    renderWeeklyExperiment();
  }
  function weeklyExperimentInput(date) {
    return {
      meals: state.meals || [],
      habits: state.habits || [],
      profile: typeof effectiveProfileForDate === 'function' ? effectiveProfileForDate(date) : {},
      refDate: date
    };
  }
  function renderWeeklyExperiment() {
    const box = $('#nof-one-body'), tag = $('#nof-one-tag');
    if (!box) return;
    installWeeklyExperiment();
    const refDate = /^\d{4}-\d{2}-\d{2}$/.test(String(activeDate || '')) ? activeDate : localDate();
    const input = weeklyExperimentInput(refDate);
    const saved = state.prefs && state.prefs.weeklyExperiment && typeof state.prefs.weeklyExperiment === 'object' ? state.prefs.weeklyExperiment : null;
    if (saved && saved.metric && saved.startDate && saved.endDate) {
      const review = reviewWeeklyExperiment(saved, input);
      const ended = refDate >= saved.endDate || saved.reviewRequested === true;
      if (tag) tag.textContent = ended ? review.statusLabel : '进行中';
      if (!ended) {
        box.innerHTML = `<p class="experiment-kicker">未来 7 天 · 只试一件小事</p><h3 class="experiment-title">${esc(saved.title)}</h3>`
          + `<p class="experiment-action">${esc(saved.action)}</p>`
          + `<p class="experiment-baseline">开始前基线 ${esc(saved.baseline)} ${esc(saved.unit || '')} → 目标 ${esc(saved.target)} ${esc(saved.unit || '')}`
          + ` · ${saved.reviewRequested ? '' : '目前有 ' + review.days + ' 天记录 · '}${esc(saved.startDate)} 至 ${esc(saved.endDate)}</p>`
          + '<div class="button-row compact"><button type="button" class="button subtle" data-experiment-review="1">提前复盘</button><button type="button" class="text-button" data-experiment-cancel="1">取消实验</button></div>';
        return;
      }
      box.innerHTML = `<p class="experiment-kicker">复盘 · ${esc(saved.startDate)} 至 ${esc(saved.endDate)}</p><h3 class="experiment-title">${esc(saved.title)}</h3>`
        + `<p class="experiment-observation">${esc(review.observation)}</p>`
        + `<p class="experiment-next">下周只试什么：${esc(review.nextStep)}</p>`
        + '<div class="button-row compact"><button type="button" class="button primary" data-experiment-reset="1">开始新的小实验</button><button type="button" class="text-button" data-experiment-cancel="1">结束实验</button></div>';
      return;
    }
    const suggestion = buildExperimentSuggestion(input);
    if (!suggestion) {
      const observed = experimentObservedDays(input);
      if (tag) tag.textContent = observed.enough ? '无需实验' : '先记录';
      box.innerHTML = observed.enough
        ? '<p class="experiment-empty">过去 7 天有记录的天数里，蛋白、脂肪与睡眠都在自己的目标附近；这周不需要额外加一个实验，保持当前节奏。</p>'
        : '<p class="experiment-empty">过去 7 天有记录的天数还不到 3 天，暂时不够挑一个可验证的小实验；先照常记录，不硬推改变。</p>';
      return;
    }
    if (tag) tag.textContent = '建议';
    box.innerHTML = `<p class="experiment-kicker">未来 7 天 · 只试一件小事</p><h3 class="experiment-title">${esc(suggestion.title)}</h3>`
      + `<p class="experiment-why">${esc(suggestion.why)}</p><p class="experiment-action">${esc(suggestion.action)}</p>`
      + `<p class="experiment-baseline">基线 ${esc(suggestion.baseline)} ${esc(suggestion.unit)} → 目标 ${esc(suggestion.target)} ${esc(suggestion.unit)} · 只观察这一个指标</p>`
      + '<div class="button-row compact"><button type="button" class="button primary" data-experiment-start="1">开始这个 7 天小实验</button></div>';
  }
  function installWeeklyExperiment() {
    const box = $('#nof-one-body');
    if (!box || box.dataset.bound) return;
    box.dataset.bound = '1';
    box.addEventListener('click', event => {
      if (event.target.closest('[data-experiment-start]')) {
        const refDate = /^\d{4}-\d{2}-\d{2}$/.test(String(activeDate || '')) ? activeDate : localDate();
        const suggestion = buildExperimentSuggestion(weeklyExperimentInput(refDate));
        if (!suggestion) {notice('目前没有需要开始的实验。'); return;}
        saveWeeklyExperiment(suggestion);
        notice('已开始 7 天小实验：' + suggestion.title);
        return;
      }
      if (event.target.closest('[data-experiment-review]')) {
        const saved = state.prefs && state.prefs.weeklyExperiment;
        if (saved) saveWeeklyExperiment({...saved, reviewRequested: true});
        return;
      }
      if (event.target.closest('[data-experiment-reset]')) {
        saveWeeklyExperiment(null);
        notice('已结束实验，可以挑选下一件小事。');
        return;
      }
      if (event.target.closest('[data-experiment-cancel]')) {
        saveWeeklyExperiment(null);
        notice('已结束本周小实验。');
      }
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  const onboarding = {step: 1, total: 4, done: false, result: null, saving: false};
  function onboardingStep(step) {
    const started = (window.performance && performance.now ? performance.now() : Date.now());
    onboarding.step = Math.min(onboarding.total, Math.max(1, step));
    $$('.onboarding-step').forEach(node => {node.hidden = Number(node.dataset.step) !== onboarding.step;});
    $$('#onboarding-dots .step-dot').forEach(dot => dot.classList.toggle('done', Number(dot.dataset.step) <= onboarding.step));
    $('#ob-back').hidden = onboarding.step === 1;
    $('#ob-next').hidden = onboarding.step === onboarding.total;
    $('#ob-finish').hidden = onboarding.step !== onboarding.total;
    const spent = ((window.performance && performance.now ? performance.now() : Date.now()) - started);
    (window.__perfLog = window.__perfLog || []).push({label: 'onboardingStep', step: onboarding.step, ms: Math.round(spent)});
    console.info('[ob] step', onboarding.step, 'in', Math.round(spent), 'ms');
  }
  function showOnboarding(show) {
    const node = $('#onboarding');
    if (!node) return;
    node.hidden = !show;
    document.body.style.overflow = show ? 'hidden' : '';
    if (show) onboardingStep(1);
  }
  function obValues() {
    const g = name => {const checked = document.querySelector(`#ob-goals input[name=${name}]:checked`); return checked ? checked.value : '';};
    return {
      sex: $('#ob-sex').value,
      height: number($('#ob-height').value),
      weight: number($('#ob-weight').value),
      age: number($('#ob-age').value),
      goal: g('goal'),
      training: plannedSessions()
    };
  }
  function paintGoalHints() {
    const form = $('#profile-form');
    const goal = form ? form.elements.goal.value : '';
    const profileHint = $('#profile-goal-hint');
    if (profileHint) profileHint.textContent = GOAL_HINTS[goal] || '选择一个饮食目标后，这里会说明热量与蛋白口径。';
    const checked = document.querySelector('#ob-goals input[name=goal]:checked');
    const obHint = $('#ob-goal-hint');
    if (obHint) obHint.textContent = checked ? (GOAL_HINTS[checked.value] || '') : '五个目标的缺口、蛋白带与节奏都不一样；选一个再测算。';
  }
  function obSyncTargets() {
    const values = obValues();
    paintGoalHints();
    const node = $('#ob-result');
    // 不预选目标：没有明确选择前，这里只提示，不偷偷按某个默认目标测算。
    if (!document.querySelector('#ob-goals input[name=goal]:checked')) {
      onboarding.result = null;
      node.className = 'target-status empty';
      node.textContent = '选择一个饮食目标后，这里会按你的口径给出测算结果。';
      return null;
    }
    const result = computeTargets(targetInputFrom(values));
    onboarding.result = result;
    if (result.incomplete) {
      node.className = 'target-status empty';
      node.textContent = result.lines.join('\n');
      return result;
    }
    node.className = 'target-status';
    node.textContent = ['按「' + (GOAL_LABEL[result.goal] || '') + '」与你的口径测算：'].concat(result.lines)
      .concat(result.warnings.map(text => '⚠ ' + text)).join('\n');
    return result;
  }
  function obNext() {
    const message = $('#ob-feedback');
    if (onboarding.step === 1) {
      const v = obValues();
      // 校验只做行内提示（markFieldInvalid + aria），不再往底部状态行重复同一句话。
      if (!v.sex) {markFieldInvalid($('#ob-sex'), '请选择性别，用于测算基础代谢。'); $('#ob-sex').focus(); return;}
      if (!(v.height > 0)) {markFieldInvalid($('#ob-height'), '请填写身高，例如 166。'); $('#ob-height').focus(); return;}
      if (!(v.weight > 0)) {markFieldInvalid($('#ob-weight'), '请填写当前体重，例如 64.3。'); $('#ob-weight').focus(); return;}
      // Age is required: guessing it silently changes the whole target.
      if (!(v.age > 0)) {markFieldInvalid($('#ob-age'), '请填写年龄，测算热量需要它（不会用默认值代替）。'); $('#ob-age').focus(); return;}
    }
    if (onboarding.step === 2 && !document.querySelector('#ob-goals input[name=goal]:checked')) {feedback(message, '请先选择饮食目标。', true); return;}
    if (onboarding.step === 2 && (!onboarding.result || onboarding.result.incomplete)) {feedback(message, '请先补齐基本信息，再选择饮食目标。', true); return;}
    feedback(message, '');
    onboardingStep(onboarding.step + 1);
    if (onboarding.step === 2) obSyncTargets();
    // Show step 4 first, then do the checks: a slow native route must not hold the transition.
    if (onboarding.step === 4) setTimeout(() => refreshPermissionChecklist().catch(() => {}), 30);
    if (onboarding.step === 3) {
      const provider = $('#ob-provider').value;
      const defaults = (window.QinghengAdapter.defaults || {})[provider] || {};
      const current = (state.settings.providers || {})[provider] || {};
      if (!$('#ob-baseurl').value) $('#ob-baseurl').value = current.baseUrl || defaults.baseUrl || '';
      if (!$('#ob-model').value) $('#ob-model').value = current.model || defaults.model || '';
    }
  }
  async function obFinish() {
    if (onboarding.saving) return;
    const message = $('#ob-feedback');
    const values = obValues();
    const result = onboarding.result || computeTargets(targetInputFrom(values));
    if (result.incomplete) {feedback(message, result.lines.join(' '), true); return;}
    onboarding.saving = true;
    $('#ob-finish').disabled = true;
    feedback(message, '正在保存并测算…');
    try {
      $('#profile-form').elements.sex.value = values.sex || '';
      $('#profile-form').elements.height.value = values.height;
      $('#profile-form').elements.age.value = values.age ?? '';
      $('#profile-form').elements.goal.value = values.goal;
      $('#profile-form').elements.weight.value = values.weight;
      $('#profile-form').elements.calorieTarget.value = result.trainingDay.max;
      $('#profile-form').elements.referenceCalories.value = result.tdee;
      $('#profile-form').elements.proteinMin.value = result.proteinMin;
      $('#profile-form').elements.proteinMax.value = result.proteinMax;
      $('#profile-form').elements.fatMin.value = result.fatMin;
      $('#profile-form').elements.fatMax.value = result.fatMax;
      await persistProfile({onboardingDone: true});
      // First weight becomes the trend baseline.
      const today = localDate();
      if (!(state.measurements || []).some(row => row.date === today && number(row.weight) !== null)) {
        await api('/api/measurements', {date: today, weight: values.weight}).catch(() => undefined);
      }
      const provider = $('#ob-provider').value;
      const key = $('#ob-apikey').value.trim();
      const baseUrl = $('#ob-baseurl').value.trim();
      const model = $('#ob-model').value.trim();
      const allowExternal = $('#ob-allow').hidden || $('#ob-allow').checked;
      if (baseUrl && model && (key || allowExternal)) {
        await api('/api/settings', {provider, baseUrl, model, allowExternal, ...(key ? {apiKey: key} : {})});
      }
      obSyncTargets();
      feedback(message, '已保存，开始记录吧。');
      await loadState({quiet: true}).catch(() => undefined);
      onboarding.done = true;
      showOnboarding(false);
      notice('设置完成。已按你的目标写入热量与蛋白质、脂肪区间。');
      switchTab('today');
    } catch (error) {
      feedback(message, error.message, true);
    } finally {
      onboarding.saving = false;
      $('#ob-finish').disabled = false;
    }
  }
  function renderTargetStatus() {
    const node = $('#profile-target-status');
    paintGoalHints();
    const p = state.profile || {};
    if (number(p.calorieTarget) === null) {
      node.className = 'target-status empty';
      node.textContent = '尚未测算。填写性别、身高、体重与年龄后点「按目标重新测算」；训练天数取自「记录 → 训练计划」。';
      return;
    }
    node.className = 'target-status';
    const goal = GOAL_LABEL[p.goal] || '未设置目标';
    const temporary = targetAdjustmentForDate(localDate());
    // 展示与「今天」页同一套计算：目标预设算出的训练日/休息日区间，不再读手填字段。
    const range = intakeRangeForDate(localDate());
    if (range.unset) {
      node.className = 'target-status empty';
      node.textContent = '尚未测算。填写性别、身高、体重与年龄后点「按目标重新测算」；训练天数取自「记录 → 训练计划」。';
      return;
    }
    const missing = [];
    if (number(p.age) === null) missing.push('年龄');
    if (plannedSessions() === null) missing.push('训练计划');
    const trainingToday = trainedOn(localDate());
    node.textContent = [
      `当前目标：${goal}`,
      `维持热量 ${number(p.referenceCalories) !== null ? fmt(p.referenceCalories, 0) + ' kcal' : '未测算'} · 训练日 ${fmt(range.trainingDay.min, 0)}~${fmt(range.trainingDay.max, 0)} kcal · 休息日 ${fmt(range.restDay.min, 0)}~${fmt(range.restDay.max, 0)} kcal`,
      `今日按${trainingToday ? '训练日' : '休息日'}：${trainingToday ? fmt(range.trainingDay.min, 0) + '~' + fmt(range.trainingDay.max, 0) : fmt(range.restDay.min, 0) + '~' + fmt(range.restDay.max, 0)} kcal（记录页保存训练动作后自动切换）`,
      `蛋白质 ${fmt(p.proteinMin, 0)}~${fmt(p.proteinMax, 0)} g · 脂肪 ${fmt(p.fatMin, 0)}~${fmt(p.fatMax, 0)} g`,
      ...(missing.length ? [`⚠ 还缺 ${missing.join('、')}：训练计划为空时按久坐估算，到「记录→训练计划」保存后点「按目标重新测算」。`] : []),
      ...(temporary ? [`今日临时目标：热量 ${fmt(temporary.temporary.calorieTarget, 0)} kcal · 脂肪上限 ${fmt(temporary.temporary.fatMax, 0)} g；原目标不变，明日结束后恢复。`] : []),
      '口径与阈值可在下方「口径与手动调整」中修改，改完点「按目标重新测算」。'
    ].join('\n');
  }
  $('#profile-goal').addEventListener('change', () => {
    const form = $('#profile-form');
    form.elements.weight.value = form.elements.weight.value || latestWeight() || '';
    paintGoalHints();
    recalcProfileTargets();
  });
  $('#recalc-target').addEventListener('click', async event => {
    const button = event.currentTarget, message = $('.form-feedback', $('#profile-form'));
    button.disabled = true;
    feedback(message, '正在测算…');
    try {
      const result = await recalcProfileTargets();
      if (result) {await persistProfile({}); await loadState({quiet: true}); feedback(message, '已按目标测算并保存。');}
      else feedback(message, '请先填写身高和体重。', true);
    } catch (error) {feedback(message, error.message, true);} finally {button.disabled = false;}
  });
  $('#restart-onboarding').addEventListener('click', async () => {
    if (!await askConfirm('重新走一遍档案向导（目标、身体、训练、连接）。已有记录不会被删除。继续吗？', {title: '重新设置档案', ok: '开始设置'})) return;
    const form = $('#profile-form');
    $('#ob-sex').value = form.elements.sex.value || '';
    $('#ob-height').value = form.elements.height.value || '';
    $('#ob-age').value = form.elements.age.value || '';
    $('#ob-weight').value = form.elements.weight.value || latestWeight() || '';
    const goal = form.elements.goal.value || '';
    const radio = document.querySelector(`#ob-goals input[value="${goal}"]`);
    if (radio) radio.checked = true;
    showOnboarding(true);
  });
  $('#ob-next').addEventListener('click', obNext);
  $('#ob-back').addEventListener('click', () => {feedback($('#ob-feedback'), ''); onboardingStep(onboarding.step - 1);});
  $('#ob-finish').addEventListener('click', obFinish);
  $('#ob-finish-early')?.addEventListener('click', () => {obFinish().catch(error => feedback($('#ob-feedback'), error.message, true));});
  $('#ob-skip-ai')?.addEventListener('click', () => {
    feedback($('#ob-feedback'), '');
    onboardingStep(4);
    setTimeout(() => refreshPermissionChecklist().catch(() => {}), 30);
  });
  $('#ob-skip-checks')?.addEventListener('click', () => {obFinish().catch(error => feedback($('#ob-feedback'), error.message, true));});
  $('#ob-skip').addEventListener('click', async () => {
    showOnboarding(false);
    try {await api('/api/profile', {onboardingDone: true}); await loadState({quiet: true});}
    catch {notice('已跳过引导；可随时在「我的」重新填写。', true);}
  });
  $$('#ob-goals input').forEach(input => input.addEventListener('change', obSyncTargets));
  $('#ob-height').addEventListener('input', obSyncTargets);
  $('#ob-weight').addEventListener('input', obSyncTargets);
  $('#export-markdown').addEventListener('click', async event => {
    const button = event.currentTarget, message = $('#data-feedback');
    button.disabled = true;
    feedback(message, '正在生成 Markdown…');
    try {
      const data = await api('/api/export-markdown', {});
      if (!data || typeof data.markdown !== 'string' || !data.markdown.length) throw new Error('生成的内容为空，请检查是否有记录。');
      const filename = String(data.filename || `qingheng-${localDate()}.md`);
      if (window.QinghengAdapter.hasNative() && typeof window.QinghengNative.exportText === 'function') {
        window.QinghengNative.exportText(filename, data.markdown);
        feedback(message, '请选择手机保存位置，即可得到 Markdown 文件。');
      } else {
        const url = URL.createObjectURL(new Blob([data.markdown], {type: 'text/markdown;charset=utf-8'}));
        const link = document.createElement('a');
        link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
        feedback(message, 'Markdown 已开始下载。');
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch (error) {feedback(message, error.message, true);} finally {button.disabled = false;}
  });
  // vision-eval: export only local evaluation rows (JSONL). The log stores summaries, never photos/keys.
  $('#export-vision-eval').addEventListener('click', async event => {
    const button = event.currentTarget, message = $('#data-feedback');
    try {
      const text = visionEvalExportText();
      if (!text) { feedback(message, '还没有可导出的识图日志。'); return; }
      const filename = `qingheng-vision-eval-${localDate()}.jsonl`;
      if (window.QinghengAdapter.hasNative() && typeof window.QinghengNative.exportText === 'function') {
        window.QinghengNative.exportText(filename, text);
        feedback(message, '请选择保存位置，即可得到识图日志。');
      } else {
        const url = URL.createObjectURL(new Blob([text], {type: 'application/x-ndjson;charset=utf-8'}));
        const link = document.createElement('a');
        link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
        feedback(message, '识图日志已开始下载。');
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch (error) { feedback(message, error.message, true); }
  });
  $('#chat-send').addEventListener('click',sendChat);
  $('#app-dialog-ok').addEventListener('click',()=>closeDialog(true));
  $('#app-dialog-cancel').addEventListener('click',()=>closeDialog(false));
  $('#app-dialog').addEventListener('click',event=>{if(event.target.id==='app-dialog')closeDialog(false);});
  document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;if(!$('#item-recalc-dialog').hidden)closeItemRecalc();else if(!$('#app-dialog').hidden)closeDialog(false);});
  // Deleting one Q&A record now happens from its long-press sheet, so this list only clears all.
  $('#chat-clear').addEventListener('click',async event=>{if(!await askConfirm('确定清空本机问答记录吗？此操作无法撤销。',{title:'清空问答记录',ok:'清空',danger:true}))return;const button=event.currentTarget;button.disabled=true;try{await api('/api/chatlog',undefined,'DELETE');await loadState({quiet:true});notice('问答记录已清空。');}catch(error){notice(error.message,true);}finally{button.disabled=false;}});
  $('#push-form').addEventListener('submit',event=>{event.preventDefault();savePush(event.currentTarget);});
  $('#push-test').addEventListener('click',async event=>{const message=$('#push-feedback'),button=event.currentTarget;button.disabled=true;feedback(message,'正在发送测试通知…');try{await api('/api/notification-test',{});feedback(message,'已发送；若没看到通知，请检查系统通知权限。');}catch(error){feedback(message,error.message,true);}finally{button.disabled=false;}});
  $('#chat-question').addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='Enter')sendChat();});
  /** "用油 1 勺" when the record carries an explicit oil amount; empty otherwise. */
  function oilLabel(meal) {
    const grams = number(meal?.oilGrams);
    if (grams === null || grams <= 0) return '';
    const spoons = number(meal?.oilSpoons);
    return `<span>用油 <b>${spoons !== null ? fmt(spoons, 1) + ' 勺/' : ''}${fmt(grams, 0)} g</b></span>`;
  }
  const MEAL_SLOT_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];
  /** 用户手动开合过哪一格就记下来：重画不该把他刚展开的那一段收回去。 */
  const mealSlotOpen = new Map();
  /**
   * The record list is grouped by day (the way 薄荷健康 shows 按天卡片) and capped at five meals until
   * the user asks for everything. Both keep the page short without hiding data.
   */
  const RECORD_MEALS_COLLAPSED = 5;
  let recordMealsExpanded = false;
  /** 10-18 for this year, 2025-10-18 otherwise. */
  function mealDayLabel(day) {
    if (!validDate(day)) return '未标日期';
    const today = localDate();
    const sameYear = day.slice(0, 4) === today.slice(0, 4);
    return sameYear ? day.slice(5) : day;
  }
  /** Median of the finite values, or null when there is nothing to summarise. */
  function median(values) {
    const clean = values.filter(value => number(value) !== null).map(Number).sort((a, b) => a - b);
    if (!clean.length) return null;
    const middle = Math.floor(clean.length / 2);
    return clean.length % 2 ? clean[middle] : (clean[middle - 1] + clean[middle]) / 2;
  }
  /**
   * Two 30-day windows compared with medians: robust to a single unusual reading, and honest about
   * its own limits — it reports the direction of the numbers, not a judgement about health.
   */
  function statsTableHtml() {
    const rows = [];
    const window = (fromDays, toDays) => {
      const end = dayTime(activeDate) - toDays * 86400000;
      const start = dayTime(activeDate) - fromDays * 86400000;
      return (state.measurements || []).filter(record => validDate(record.date) && record.date <= activeDate
        && dayTime(record.date) > start && dayTime(record.date) <= end);
    };
    const previous = window(60, 30), current = window(30, 0);
    if (!previous.length || !current.length)
      return `<p class="fine-print">需要前后各至少一个 30 天窗口的测量才能对照，目前${previous.length ? '' : '缺少 30~60 天前的记录'}${(!previous.length && !current.length) ? '，也' : ''}${current.length ? '' : '缺少最近 30 天的记录'}。</p>`;
    const height = number(state.profile.height);
    const specs = [
      {label:'体重', unit:'kg', key:'weight', direction:'down', digits:2},
      {label:'BMI', unit:'', key:'bmi', direction:'down', digits:2},
      {label:'体脂率', unit:'%', key:'bodyFat', direction:'down', digits:1},
      {label:'肌肉量', unit:'kg', key:'muscle', direction:'up', digits:2},
      {label:'腰围', unit:'cm', key:'waist', direction:'down', digits:1},
      {label:'基础代谢', unit:'kcal', key:'bmr', direction:'up', digits:0},
    ];
    const value = (record, spec) => spec.key === 'bmi'
      ? (number(record.weight) !== null && height > 0 ? Number(record.weight) / ((height / 100) ** 2) : null)
      : number(record[spec.key]);
    const goal = (state.profile || {}).goal;
    // Which direction of the scale is "towards the goal" is a user choice, not a health claim.
    const lighterIsGoal = goal !== 'gain';
    for (const spec of specs) {
      const before = median(previous.map(record => value(record, spec)));
      const after = median(current.map(record => value(record, spec)));
      if (before === null || after === null) continue;
      const diff = after - before;
      const flat = Math.abs(diff) < Math.max(0.05, Math.abs(before) * 0.005);
      const wants = spec.key === 'muscle' || spec.key === 'bmr' ? 'up' : (lighterIsGoal ? 'down' : 'up');
      const tone = flat ? 'flat' : ((diff > 0 ? 'up' : 'down') === wants ? 'good' : 'bad');
      const arrow = flat ? '' : `<span class="inline-icon" aria-hidden="true" style="transform:${diff > 0 ? 'none' : 'scale(-1,-1)'}">${uiIcon('trends')}</span>`;
      const label = flat ? '基本持平' : `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff), spec.digits)}${spec.unit}`;
      rows.push(`<tr><td>${esc(spec.label)}</td><td class="num">${fmt(before, spec.digits)}${spec.unit ? ` <small>${esc(spec.unit)}</small>` : ''}</td>`
        + `<td class="num">${fmt(after, spec.digits)}${spec.unit ? ` <small>${esc(spec.unit)}</small>` : ''}</td>`
        + `<td><span class="stats-trend stats-${tone}">${arrow}${esc(label)}</span></td></tr>`);
    }
    if (!rows.length) return '<p class="fine-print">前后两个窗口里可对照的指标不足。</p>';
    return `<table class="stats-table"><caption class="fine-print">按中位数比较「30~60 天前」与「最近 30 天」，只描述数字方向，不是健康或医疗结论。</caption>`
      + `<thead><tr><th scope="col">指标</th><th scope="col">30~60 天前</th><th scope="col">最近 30 天</th><th scope="col">变化</th></tr></thead>`
      + `<tbody>${rows.join('')}</tbody></table>`;
  }
  let trendTooltipTimer = null;
  /** The most recent completed Monday–Sunday week ends on or before `date`. */
  function completedWeekEnd(date) {
    const value = String(date || '');
    const day = new Date(`${value}T12:00:00`);
    if (Number.isNaN(day.getTime())) return value;
    day.setDate(day.getDate() - day.getDay());
    const pad = part => String(part).padStart(2, '0');
    return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
  }
  /** Optional target-weight band; no fields means no band, not an inferred target. */
  function trendTargetBand(profile, y, left, right, topLimit, bottomLimit) {
    const min = number(profile && profile.weightTargetMin), max = number(profile && profile.weightTargetMax);
    if (!(min > 0) || !(max > min)) return '';
    const clamp = value => Math.max(topLimit, Math.min(bottomLimit, value));
    const top = clamp(y(max)), bottom = clamp(y(min));
    if (!(bottom > top)) return '';
    return `<rect class="chart-target-band" data-target-band="1" x="${left}" y="${top.toFixed(2)}" width="${right - left}" height="${(bottom - top).toFixed(2)}"><title>目标体重 ${fmt(min)}–${fmt(max)} kg</title></rect>`;
  }
  function renderTrends() {
    if (trendTooltipTimer) {clearTimeout(trendTooltipTimer); trendTooltipTimer = null;}
    if (window.__qinghengStatePending) {
      const headline = $('#trend-headline'); if (headline) headline.hidden = true;
      $('#trend-stats').innerHTML = '';
      $('#weight-chart').innerHTML = stateBlock({kind: 'loading', title: '正在整理趋势', body: '本机数据载入后会自动画出来。', symbol: 'ring'});
      return;
    }
    const range = $('#trend-range').value;
    const cutoff = range === 'all' ? -Infinity : dayTime(activeDate)-(Number(range)-1)*86400000;
    const records = state.measurements.filter(record => validDate(record.date) && record.date <= activeDate && dayTime(record.date)>=cutoff).sort((a,b) => a.date.localeCompare(b.date));
    const points = records.filter(record => number(record.weight)!==null && Number(record.weight)>0);
    const height = number(state.profile.height);
    $('#measurement-history').innerHTML = records.length ? [...records].reverse().map(item => `<tr><td>${esc(item.date)}</td><td class="num">${fmt(item.weight)}</td><td class="num">${fmt(item.waist)}</td><td class="num">${fmt(item.bodyFat)}</td><td class="num">${fmt(item.muscle)}</td><td class="num">${fmt(number(item.weight)!==null && height>0 ? item.weight / ((height/100)**2) : null)}</td></tr>`).join('') : '<tr><td colspan="6">这个范围内尚无测量记录。缺失数值显示为 —。</td></tr>';
    // Body-composition comparison, computed locally: the previous 30-day window versus the last
    // 30 days. It reports direction only, never a medical verdict, and shows — for missing values.
    $('#stats-table').innerHTML = statsTableHtml();
    renderWeeklyReview();
    if (!points.length) {
      const weekly = $('#trend-weekly');
      if (weekly) {weekly.hidden = true; weekly.textContent = '';}
      const headline = $('#trend-headline'); if (headline) {headline.hidden = true; headline.innerHTML = '';}
      $('#weight-chart').innerHTML = stateBlock({kind: 'empty', title: '记录第一笔，趋势从这里开始', body: '之后每次称重都会画进这条折线；不需要先填满坐标轴。', symbol: 'leaf'});
      $('#trend-stats').innerHTML = '';
      return;
    }
    const first = points[0], last = points[points.length-1];
    // View-box sized close to the rendered phone width so axis text stays legible after scaling.
    const W=330,H=215,L=46,R=16,T=18,B=36,plotW=W-L-R,plotH=H-T-B;
    const weights = points.map(item => Number(item.weight));
    // Weekly means are what the written rules use for weight judgement, so they are drawn on top
    // of the raw points instead of being left to the eye.
    const weeklyMeans = (() => {
      const byWeek = new Map();
      for (const row of points) {
        const date = new Date(`${row.date}T00:00:00`);
        if (Number.isNaN(date.getTime())) continue;
        const monday = new Date(date);
        const iso = (date.getDay() + 6) % 7;
        monday.setDate(date.getDate() - iso);
        const key = localDate(monday);
        if (!byWeek.has(key)) byWeek.set(key, []);
        byWeek.get(key).push(number(row.weight));
      }
      return [...byWeek.entries()].map(([week, values]) => ({week, mean: values.reduce((sum, v) => sum + v, 0) / values.length}))
        .sort((a, b) => a.week.localeCompare(b.week));
    })();
    const lastTwo = weeklyMeans.slice(-2);
    const weeklyNote = lastTwo.length === 2
      ? `本周均值 ${fmt(lastTwo[1].mean)} kg（${lastTwo[1].week} 起）· 上周均值 ${fmt(lastTwo[0].mean)} kg · 变化 ${lastTwo[1].mean - lastTwo[0].mean >= 0 ? '+' : ''}${fmt(lastTwo[1].mean - lastTwo[0].mean)} kg`
      : lastTwo.length === 1 ? `本周均值 ${fmt(lastTwo[0].mean)} kg · 还缺上一周的数据，暂时无法对比` : '';
    const minWeight=Math.min(...weights),maxWeight=Math.max(...weights), pad=Math.max(.6,(maxWeight-minWeight)*.22);
    // nice ticks：把 4 条网格线对齐到 0.1/0.2/0.25/0.5/1 这类整步长，
    // 否则刻度会读出 63.3 / 63.9 / 64.4 这种由数据极值插值出来的假精度（2026-10-29）。
    const rawStep = (maxWeight + pad - Math.max(0, minWeight - pad)) / 4;
    const tickStep = [0.1,0.2,0.25,0.5,1,2,5].find(step => step >= rawStep) || 5;
    const low = Math.max(0, Math.floor(Math.max(0, minWeight - pad) / tickStep) * tickStep);
    const high = Math.ceil((maxWeight + pad) / tickStep) * tickStep;
    const start = dayTime(first.date), end=dayTime(last.date);
    const x = date => end===start ? L+plotW/2 : L+(dayTime(date)-start)/(end-start)*plotW;
    const y = value => T+(high-value)/(high-low)*plotH;
    const coords=points.map(item => [x(item.date),y(item.weight)]);
    const path=coords.map(([px,py],index) => `${index?'L':'M'}${px.toFixed(2)},${py.toFixed(2)}`).join(' ');
    const grid=Array.from({length:5},(_,i) => {const value=low+(high-low)*i/4,py=y(value);return `<line class="chart-grid" x1="${L}" x2="${W-R}" y1="${py}" y2="${py}"/><text class="chart-text" x="${L-8}" y="${py+4.5}" text-anchor="end">${fmt(value)}</text>`;}).join('');
    const labels = end===start ? `<text class="chart-text" x="${x(first.date)}" y="${H-10}" text-anchor="middle">${esc(first.date)}</text>` : `<text class="chart-text" x="${L}" y="${H-10}" text-anchor="start">${esc(first.date)}</text><text class="chart-text" x="${W-R}" y="${H-10}" text-anchor="end">${esc(last.date)}</text>`;
    const targetBand = trendTargetBand(state.profile, y, L, W - R, T, H - B);
    // Few points are readable individually; many would collide, so only label short ranges.
    // 相邻同值只标一次（内联判定，不引入外部函数）：连续几天体重相同会把标签叠成一团。
const values = points.length<=7 ? points.map((item,i) => {
  const prev = i > 0 ? fmt(points[i-1].weight) : '';
  if (prev === fmt(item.weight)) return '';
  return `<text class="chart-value" x="${coords[i][0]}" y="${coords[i][1]-12}" text-anchor="middle">${fmt(item.weight)}</text>`;
}).join('') : '';
    // The weekly mean is the line the written rules judge by, drawn dashed over the raw points.
    const meanCoords = weeklyMeans
      .filter(entry => entry.mean > 0 && (end === start || (dayTime(entry.week) >= start - 6 * 86400000 && dayTime(entry.week) <= end)))
      .map(entry => [Math.max(L, x(entry.week)), y(entry.mean)]);
    const meanPath = meanCoords.length > 1 ? `<path class="chart-line chart-mean" d="${meanCoords.map(([px,py],index) => `${index?'L':'M'}${px.toFixed(2)},${py.toFixed(2)}`).join(' ')}"/>` : '';
    const hitAreas = points.map((item, index) => {
      const previous = index ? Number(points[index - 1].weight) : null;
      const difference = previous === null ? '首笔记录' : `${Number(item.weight) - previous > 0 ? '+' : ''}${fmt(Number(item.weight) - previous)} kg`;
      return `<circle class="chart-hit-area" cx="${coords[index][0]}" cy="${coords[index][1]}" r="22" fill="currentColor" fill-opacity="0.001" data-trend-point="${index}" data-date="${esc(item.date)}" data-weight="${fmt(item.weight)}" data-delta="${esc(difference)}" tabindex="0" role="button" aria-label="查看 ${esc(item.date)} 体重 ${fmt(item.weight)} kg"/>`;
    }).join('');
    $('#weight-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-labelledby="chart-title chart-desc"><title id="chart-title">按真实日期绘制的体重趋势</title><desc id="chart-desc">${esc(points.map(item => `${item.date}：${fmt(item.weight)}公斤`).join('；'))}${weeklyNote ? `；${esc(weeklyNote)}` : ''}</desc><defs><linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--chart-area-top)" stop-opacity=".3"/><stop offset="100%" stop-color="var(--chart-area-bottom)" stop-opacity=".015"/></linearGradient></defs>${grid}${targetBand}${points.length>1 ? `<path class="chart-area" d="${path} L${coords[coords.length-1][0]},${H-B} L${coords[0][0]},${H-B} Z"/><path class="chart-line" d="${path}"/>` : ''}${meanPath}${points.map((item,i) => `<circle class="chart-point" cx="${coords[i][0]}" cy="${coords[i][1]}" r="5"><title>${esc(item.date)} · ${fmt(item.weight)} kg</title></circle>`).join('')}${hitAreas}${values}${labels}</svg><p class="trend-point-tip" id="trend-point-tip" role="status" aria-live="polite" hidden></p>`;
    const headline = $('#trend-headline');
    if (headline) {
      const prev = points.length > 1 ? Number(points[points.length - 2].weight) : null;
      const latestDelta = prev === null ? null : Number(last.weight) - prev;
      headline.hidden = false;
      headline.innerHTML = `<span class="trend-latest"><strong>${fmt(last.weight)}</strong><small>kg</small></span><span class="trend-latest-meta">最新体重 · ${esc(last.date)}</span>${latestDelta === null ? '<span class="trend-delta-pill is-neutral">首次记录</span>' : `<span class="trend-delta-pill${Math.abs(latestDelta) < 0.05 ? ' is-neutral' : ''}">较上次 ${latestDelta > 0 ? '+' : ''}${fmt(latestDelta)} kg</span>`}`;
    }
    $('#weight-chart').querySelectorAll('.chart-hit-area').forEach(hit => {
      hit.addEventListener('pointerup', () => showTrendPoint(hit));
      hit.addEventListener('keydown', event => {
        if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
          const hits = [...$('#weight-chart').querySelectorAll('.chart-hit-area')];
          const index = hits.indexOf(hit);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? hits.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + hits.length) % hits.length;
          event.preventDefault(); hits[next].focus(); showTrendPoint(hits[next]); return;
        }
        if (event.key === 'Escape') {const tip=$('#trend-point-tip'); if(tip) tip.hidden=true; return;}
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        showTrendPoint(hit);
      });
    });
    const delta = Number(last.weight)-Number(first.weight);
    // Observed weekly rate vs the rate the current plan implies; the closer they are, the greener.
    const spanDays = Math.max(1, Math.round((dayTime(last.date) - dayTime(first.date)) / 86400000));
    const plannedRate = intakeRangeForDate(last.date).expectedWeeklyKg;
    const observedRate = spanDays >= 7 ? (delta / spanDays) * 7 : null;
    const rateRatio = plannedRate === null || observedRate === null || plannedRate === 0
      ? null
      : Math.min(1, Math.abs(observedRate - plannedRate) / Math.max(0.2, Math.abs(plannedRate) * 1.5));
    const rateColor = rateRatio === null ? '' : rateGoalColor(observedRate, plannedRate);
    $('#trend-stats').innerHTML = `<div><small>最新已测体重</small><strong>${fmt(last.weight)} <small>kg</small></strong></div><div><small>范围内首末变化</small><strong>${points.length<2?'—':`${delta>0?'+':''}${fmt(delta)}`} <small>${points.length<2?'需至少两次测量':'kg'}</small></strong></div><div><small>真实测量次数</small><strong>${points.length} <small>次</small></strong></div>`;
    // The delta is the second <strong> in the stats row; colour it by distance from the planned rate.
    if (rateColor) {
      const stats = $$('#trend-stats strong');
      if (stats[1]) {
        stats[1].style.color = rateColor;
        stats[1].title = `计划每周 ${plannedRate > 0 ? '+' : ''}${fmt(plannedRate, 2)} kg，实际每周 ${observedRate > 0 ? '+' : ''}${fmt(observedRate, 2)} kg`;
      }
    }
    renderCopyMeals();
    renderTrainingLog();
    renderVolumeTable();
    const weeklyNode = $('#trend-weekly');
    if (weeklyNode) {
      weeklyNode.textContent = weeklyNote || '';
      weeklyNode.hidden = !weeklyNote;
    }
  }
  function showTrendPoint(hit) {
    const tooltip = $('#trend-point-tip');
    if (!hit || !hit.hasAttribute('data-trend-point') || !tooltip) return;
    tooltip.textContent = `${hit.dataset.date} / ${hit.dataset.weight} kg / 差值 ${hit.dataset.delta}`;
    tooltip.hidden = false;
    try {
      const wrap = tooltip.closest('.chart-wrap').getBoundingClientRect();
      const svg = hit.ownerSVGElement.getBoundingClientRect();
      const cx = Number(hit.getAttribute('cx')), cy = Number(hit.getAttribute('cy'));
      const x = svg.left - wrap.left + cx * svg.width / 330;
      const y = svg.top - wrap.top + cy * svg.height / 215;
      const left = Math.max(4, Math.min(wrap.width - tooltip.offsetWidth - 4, x - tooltip.offsetWidth / 2));
      let top = y - tooltip.offsetHeight - 12;
      if (top < 4) top = y + 14;
      tooltip.style.left = left + 'px';
      tooltip.style.top = top + 'px';
      tooltip.style.right = 'auto';
    } catch {}
    if (trendTooltipTimer) clearTimeout(trendTooltipTimer);
    trendTooltipTimer = setTimeout(() => {
      tooltip.hidden = true;
      trendTooltipTimer = null;
    }, 5000);
  }
  /**
   * The measurement row for a date. 同一天只该有一行：写之前先拿到它，
   * 带上 id 就变成更新，否则「身体近况」按日期取第一条时会读到旧值（2026-11-18）。
   */
  function measurementRowFor(date) {
    const rows = (state.measurements || []).filter(row => row && row.date === date);
    if (rows.length <= 1) return rows[0] || null;
    return rows.slice().sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0];
  }
/* Fragment 25-today-hub -- 今天页刷新中枢（事件订阅 + 按帧合并），2026-11-27 Phase 3
 *
 * 以前「保存之后重画今天页」散在 10-rich-answer 的 renderBody 内部调用与 70-rest 的保存路径里：
 * 连记两笔就是两次整页重绘，数字还会闪。这里只做一件事——订阅领域事件，把同一帧内的多次变更
 * 合并成一次刷新，并按区域选择重画范围。
 *
 * 口径：能量环 / 体检 / 行动条的读数只由 renderBody 生产（同一份 totalsFor/effectiveProfileForDate），
 * 这里不复制第二套算法；时间线可以单独重画。
 */
  const TODAY_REFRESH_SECTIONS = ['energy', 'timeline', 'check', 'action'];
  const TODAY_REFRESH_ALL = TODAY_REFRESH_SECTIONS.slice();
  let todayRefreshFrame = 0;
  let todayRefreshPending = new Set();

  /** 只重画「今日记录」时间线：数据源与 renderBody 里那段完全一致。 */
  function refreshTodayTimeline() {
    if (typeof renderTodayTimeline !== 'function' || !state) return;
    const meals = (state.meals || []).filter(row => row && row.date === activeDate);
    renderTodayTimeline($('#today-meals'), meals);
    const count = $('#today-record-count');
    if (count) count.textContent = meals.length ? `${meals.length} 餐` : '暂无';
  }

  /**
   * 按区域刷新。能量环、今日体检、行动条共用 renderBody 的同一条口径——
   * 分开重画会各算一遍 totalsFor，数字对不上时更难查，所以这三段仍然走整页渲染。
   */
  function runTodayRefresh(section) {
    if (section === 'timeline') { refreshTodayTimeline(); return; }
    if (typeof renderBody === 'function') renderBody();
  }

  /**
   * 把同一帧里的多次保存合并成一次刷新。
   * @param {string|string[]} sections 需要刷新的区域，超出白名单的值忽略。
   */
  function scheduleTodayRefresh(sections) {
    const list = Array.isArray(sections) ? sections : [sections];
    for (const section of list) {
      if (TODAY_REFRESH_SECTIONS.includes(section)) todayRefreshPending.add(section);
    }
    if (!todayRefreshPending.size || todayRefreshFrame) return;
    const flush = () => {
      todayRefreshFrame = 0;
      const pending = [...todayRefreshPending];
      todayRefreshPending = new Set();
      if (pending.some(section => section !== 'timeline')) { runTodayRefresh('energy'); return; }
      runTodayRefresh('timeline');
    };
    todayRefreshFrame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(flush) : setTimeout(flush, 16);
  }

  /** 订阅五个领域事件；没有 QH（老产物/单测沙箱）时安静退出。 */
  function installTodayHub() {
    if (!window.QH || !QH.bus || typeof QH.bus.on !== 'function') return;
    const events = QH.EVENTS || {};
    const map = [
      [events.DIET_SAVED, TODAY_REFRESH_ALL],
      [events.TRAINING_SAVED, TODAY_REFRESH_ALL],
      [events.WEIGHT_SAVED, ['check', 'action', 'timeline']],
      [events.HABIT_UPDATED, ['check', 'action']],
      [events.PREFS_CHANGED, ['energy', 'check', 'action']],
    ];
    for (const [event, sections] of map) {
      if (!event) continue;
      try { QH.bus.on(event, () => scheduleTodayRefresh(sections)); } catch { }
    }
  }

  installTodayHub();

  /** Place common actions below the calorie summary, in reach without covering page content. */
  function installTodayQuickActions() {
    const view = $('#view-today');
    if (!view || $('#today-quick-actions')?.children.length) return;
    const row = document.createElement('div');
    row.id = 'today-quick-actions';
    row.className = 'quick-actions today-focus-actions';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', '今日快捷操作');
    const host = $('#today-focus', view);
    const old = $('#today-quick-actions', view);
    if (!host) return;
    row.innerHTML = [
      ['meal', '记一餐', 'meal-text'],
      ['training', '训练', 'training-form'],
      ['body', '身体', 'measurement-weight']
    ].filter(([key]) => key !== 'training' || trainingEnabled()).map(([key, label, focus]) => `<button type="button" class="quick-chip${key === 'meal' ? ' quick-chip-primary is-primary' : ''}" data-quick-key="${key}" data-quick-focus="${focus}" data-quick-icon="inline:${key}"${key === 'meal' ? ' aria-current="true"' : ''}><span class="quick-chip-icon" aria-hidden="true">${uiIcon(key)}</span><span class="quick-chip-label">${label}</span></button>`).join('');
    if (old) old.replaceWith(row); else host.prepend(row);

    row.addEventListener('click', event => {
      const chip = event.target.closest('[data-quick-focus]');
      if (!chip) return;
      uiHaptic('light');
      openRecordTarget(chip.dataset.quickFocus);
    });
  }

  /**
   * Today's advice, grouped by slot. The page used to open on an empty query form, which read as
   * "there is no advice" even when this morning's push had already written one.
   */
  async function loadTodayAdvice() {
    const box = $('#push-today'); if (!box) return;
    const tag = $('#push-today-tag');
    const today = localDate();
    if (tag) tag.textContent = today;
    try {
      const data = await api('/api/push-history');
      const order = {manual: 0, meal: 1, morning: 2, evening: 3, weekly: 4};
      const rows = (Array.isArray(data && data.records) ? data.records : [])
        .filter(row => row && String(row.date) === today && row.source !== 'skipped')
        .sort((a, b) => (order[a.slot] ?? 9) - (order[b.slot] ?? 9) || Number(b.createdAt || 0) - Number(a.createdAt || 0));
      box.innerHTML = rows.length
        ? rows.map(row => {
          const view = advicePresentation(row);
          const full = view.full && view.full !== view.verdict ? `<details class="suggestion-full"><summary>展开全文</summary><div class="answer">${answerHtml(view.full)}</div></details>` : '';
          return `<article class="meal-row list-row suggestion-card" role="listitem"><header class="suggestion-head"><strong>${esc(adviceSlotLabel(row.slot))}</strong><span class="row-tag">${esc(adviceSourceLabel(row))}</span><span class="row-date">${esc(String(row.date || ''))}</span></header><p class="suggestion-verdict">${esc(view.verdict)}</p>${view.actions.length ? `<div class="suggestion-actions">${view.actions.map(action => `<span class="suggestion-action">${uiIcon('growth')}${esc(action)}</span>`).join('')}</div>` : ''}${full}</article>`;
        }).join('')
        : empty('今天还没有生成建议。可以在「今天 → 给今天的一点建议」点获取建议，或开启每日推送。');
    } catch (error) {
      box.textContent = error.message;
    }
  }
/* Fragment 31-body -- 体重体态与日常习惯的视图层（2026-11-27 Phase 3，从 70-rest 迁入）
 * 只放身体数据卡、习惯刻度卡与习惯快捷值；领域计算与目标口径在 92-targets / 55-training-domain。
 */

  // 两项「更多测量」与「日常习惯」都并进当天那一行：同一天只有一行测量、一行习惯（2026-11-18）。
  // 空着的格不再写成 null，否则只改腰围会把当天的体重冲掉。
  /**
   * 身体数据保存前的阈值风控（2026-11-22 第六轮）：与同日期之前的最近一条比，
   * 体重差 ≥2 kg 或体脂差 ≥3 个百分点时先确认，避免换秤/脱水/手误污染趋势图。
   */
  /** 字段旁的「清空」只清当前输入；保存仍走原表单（空与 0=未记录）。按钮仅在输入有内容或刚点过清空时出现。 */
  function syncRecordClearButtons() {
    for (const form of [$('#measurement-form'), $('#habit-form')]) {
      if (!form) continue;
      const date = form.elements.date?.value || activeDate;
      const row = form.id === 'measurement-form'
        ? (typeof measurementRowFor === 'function' ? measurementRowFor(date) : null)
        : (typeof habitRowFor === 'function' ? habitRowFor(date) : null);
      for (const button of form.querySelectorAll('[data-clear-field]')) {
        const key = button.dataset.clearField;
        const field = form.elements.namedItem(key);
        if (!field) continue;
        const has = String(field.value || '').trim() !== '';
        const saved = !!(row && row[key] !== null && row[key] !== undefined && row[key] !== '');
        if (button.dataset.cleared === '1' && !has && !saved) delete button.dataset.cleared;
        const cleared = button.dataset.cleared === '1';
        button.hidden = !(has || cleared);
        button.textContent = cleared ? '已清空' : '清空';
        button.setAttribute('aria-label', (cleared ? '已清空' : '清空') + (button.getAttribute('aria-label') || '').replace(/^(?:清空|已清空)/, ''));
      }
    }
  }
  /** 把当天已保存的步数/饮水量/睡眠回填到「日常习惯」表单；此前这些字段没有 hydrate，刷新后大数字只剩占位「—」。 */
  function syncHabitFormValues() {
    const form = $('#habit-form');
    if (!form || !state) return;
    const dateField = form.elements.date;
    if (dateField && !validDate(dateField.value)) dateField.value = activeDate;
    const date = validDate(dateField?.value) ? dateField.value : activeDate;
    const row = typeof habitRowFor === 'function' ? (habitRowFor(date) || {}) : {};
    for (const key of ['steps', 'water', 'sleep']) {
      const field = form.elements.namedItem(key);
      if (!field || document.activeElement === field) continue;
      const value = number(row[key]);
      const next = value === null ? '' : String(value);
      if (field.value === next) continue;
      field.value = next;
      field.dispatchEvent(new Event('input', {bubbles: true}));
    }
    syncRecordClearButtons();
  }
  function installFieldClearControls(form) {
    if (!form || form.dataset.clearWired === '1') return;
    form.dataset.clearWired = '1';
    form.addEventListener('input', event => {
      const target = event.target;
      if (target && target.name) {
        const button = form.querySelector('[data-clear-field="' + target.name + '"]');
        if (button && String(target.value || '').trim() !== '') delete button.dataset.cleared;
      }
      syncRecordClearButtons();
    });
    form.addEventListener('change', event => {
      if (event.target && event.target.name === 'date') {
        for (const button of form.querySelectorAll('[data-clear-field][data-cleared="1"]')) delete button.dataset.cleared;
      }
      syncRecordClearButtons();
    });
    form.addEventListener('click', event => {
      const button = event.target.closest?.('[data-clear-field]');
      if (!button) return;
      const field = form.elements.namedItem(button.dataset.clearField);
      if (!field) return;
      field.value = '';
      button.dataset.cleared = '1';
      field.dispatchEvent(new Event('input', {bubbles: true}));
      field.dispatchEvent(new Event('change', {bubbles: true}));
      syncRecordClearButtons();
    });
    syncRecordClearButtons();
  }

  function bodyOutlierLines(form) {
    const date = String(form.elements.date?.value || activeDate);
    const prev = (state.measurements || []).filter(row => row && validDate(row.date) && row.date < date)
      .sort((a, b) => b.date.localeCompare(a.date))[0] || null;
    if (!prev) return [];
    const lines = [];
    const weight = number(form.elements.weight?.value), prevWeight = number(prev.weight);
    const values = numericForm(form, ['weight', 'waist', 'bodyFat', 'muscle', 'visceralFat', 'bmr']);
    if (weight !== null && prevWeight !== null && Math.abs(weight - prevWeight) >= 2) lines.push(`体重差 ${fmt(Math.abs(weight - prevWeight), 1)} kg`);
    if (number(values.bodyFat) !== null && number(prev.bodyFat) !== null && Math.abs(values.bodyFat - prev.bodyFat) >= 3) {
      lines.push(`体脂差 ${fmt(Math.abs(values.bodyFat - prev.bodyFat), 1)} 个百分点`);
    }
    return lines;
  }

  /**
   * 身体数据的参照值：每项取「最近一条真填过这一项」的记录。
   * 收起态的标题也用它——折叠只报常用指标，不能只剩一个「选填」。
   */
  function paintBodyDataHints() {
    const form = $('#measurement-form');
    if (!form || !state) return;
    const base = validDate(form.elements.date.value) ? form.elements.date.value : activeDate;
    const rows = (state.measurements || [])
      .filter(row => row && validDate(row.date) && row.date < base)
      .sort((a, b) => b.date.localeCompare(a.date));
    const lastWith = key => rows.find(row => number(row[key]) !== null) || null;
    for (const metric of BODY_METRICS) {
      const node = $(`[data-metric-hint="${metric.key}"]`, form);
      if (!node) continue;
      const row = lastWith(metric.key);
      const value = row ? number(row[metric.key]) : null;
      // 百分号贴着数字，其他单位留一个空格（「上次 18.4%」而不是「18.4 %」）。
      const suffix = metric.unit === '%' ? '%' : ` ${metric.unit}`;
      node.textContent = value === null ? '' : `上次 ${fmt(value, metric.digits)}${suffix}`;
    }
    const tag = $('#body-data-fold .tag');
    if (tag) {
      const parts = [];
      const fat = lastWith('bodyFat'), muscle = lastWith('muscle');
      if (fat && number(fat.bodyFat) !== null) parts.push(`体脂 ${fmt(fat.bodyFat, 1)}%`);
      if (muscle && number(muscle.muscle) !== null) parts.push(`肌肉 ${fmt(muscle.muscle, 1)} kg`);
      tag.textContent = parts.length ? parts.join(' · ') : '选填';
    }
  }

  /**
   * 身体数据（1.5.09）：指标卡片化、按围度/成分分组，加一条「拍秤面识别」。
   * 卡片只放读数，动作在卡外；识别结果先回填表单，用户核对后才入库——错一个数字不该直接写进记录。
   */
  function installBodyDataControls() {
    const form = $('#measurement-form');
    if (!form || form.dataset.bodyWired === '1') return;
    form.dataset.bodyWired = '1';
    installFieldClearControls(form);
    // 身体数字按最宽值验：5 位以上（如 500.0、16500）或带长单位（如 1450 kcal）自动降档，
    // 给数字后面的计量单位留出位置，避免被紧凑三列裁掉。
    const fitMetricValue = input => {
      const card = input.closest('.metric-card');
      if (!card) return;
      const raw = String(input.value || '').replace(/^[+-]/, '');
      const unit = card.querySelector('.metric-value small')?.textContent || '';
      card.classList.toggle('is-wide-value', raw.length >= 5 || (raw.length >= 4 && unit.length >= 3));
    };
    form.addEventListener('input', event => {
      const input = event.target.closest?.('.metric-value input');
      if (input) fitMetricValue(input);
    });
    for (const input of form.querySelectorAll('.metric-value input')) fitMetricValue(input);
    paintBodyDataHints();
    form.elements.date.addEventListener('change', paintBodyDataHints);
    // 启动时 state 还没到，门一开再补一次：否则「上次 74」与折叠态摘要都不会出现。
    const fold = $('#body-data-fold');
    if (fold) fold.addEventListener('toggle', () => { if (fold.open) setTimeout(paintBodyDataHints, 0); });
    const input = $('#scale-photo-input'), shotInput = $('#scale-shot-input'), note = $('#scale-sync-note'), button = $('#scale-photo'), shotButton = $('#scale-shot');
    // 先在 canvas 按总像素面积上限 1,600,000 px 缩小（同时保证单边 ≤8192 px）：竖屏长截图不再被长边上限丢掉短边像素。
    const shrink = file => new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        const MAX_PIXELS = 1600000, MAX_SIDE = 8192;
        const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
        const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (w * h)), MAX_SIDE / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(w * scale));
        canvas.height = Math.max(1, Math.floor(h * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('这张图片读不出来，换一张试试')); };
      image.src = url;
    });
    const askFor = picker => {
      if (!externalConsent()) { note.textContent = '识别秤面需要联网：先到「我的 → 数据与关于」开启授权。'; return; }
      if (!navigator.onLine) { note.textContent = '当前离线，秤面识别需要联网；也可以手动填写。'; return; }
      picker?.click();
    };
    button.addEventListener('click', () => askFor(input));
    shotButton?.addEventListener('click', () => askFor(shotInput));
    const applyScaleFile = async file => {
      if (!file) return;
      button.disabled = true;
      if (shotButton) shotButton.disabled = true;
      note.textContent = '正在读图…';
      try {
        const image = await shrink(file);
        const data = await api('/api/scale-read', {image, allowExternal: true});
        // 统一契约：越界/非数字在这里就被丢掉，不让脏值进表单。
        const vision = normaliseVision(data, 'scale');
        const filled = [];
        for (const metric of METRICS) {
          const value = number(vision.fields[metric.key]);
          if (value === null) continue;
          form.elements[metric.key].value = value;
          fitMetricValue(form.elements[metric.key]);
          filled.push(`${metric.label} ${fmt(value, metric.digits)} ${metric.unit}`);
          const card = form.elements[metric.key].closest('.metric-card');
          if (card) {
            card.classList.add('is-filled');
            setTimeout(() => card.classList.remove('is-filled'), 1600);
          }
        }
        if (data?.measuredAt && validDate(data.measuredAt)) form.elements.date.value = data.measuredAt;
        syncRecordClearButtons();
        const skipped = vision.rejected.length ? `（跳过 ${vision.rejected.length} 项异常读数）` : '';
        note.classList.toggle('is-recognised', filled.length > 0);
        note.textContent = filled.length
          ? `已自动识别，可微调：${filled.join('、')}。核对后点保存。${skipped}`
          : `没读到可用数值，换个角度重试，或直接手填。${skipped}`;
      } catch (error) { note.textContent = error.message; }
      finally {
        button.disabled = false;
        if (shotButton) shotButton.disabled = false;
      }
    };
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      input.value = '';
      await applyScaleFile(file);
    });
    shotInput?.addEventListener('change', async () => {
      const file = shotInput.files && shotInput.files[0];
      shotInput.value = '';
      await applyScaleFile(file);
    });
  }

  function readHabitQuick() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(HABIT_QUICK_KEY) || '{}') || {}; } catch { raw = {}; }
    const pick = key => {
      // 只认可选档位：旧版存过「饮水总量」1500/2000，进了累加语义会变成「一次加 1.5L」，直接淘汰。
      const list = Array.isArray(raw[key])
        ? raw[key].map(value => number(value)).filter(value => value !== null && HABIT_DIAL[key].candidates.includes(value))
        : [];
      const clean = [...new Set(list)].slice(0, 2);
      return clean.length === 2 ? clean : HABIT_QUICK_FALLBACK[key].slice();
    };
    return {steps: pick('steps'), water: pick('water')};
  }

  function writeHabitQuick(next) {
    try { localStorage.setItem(HABIT_QUICK_KEY, JSON.stringify({steps: next.steps, water: next.water})); } catch {}
  }

  /** 胶囊标签：步数按 k、饮水写毫升、睡眠写小时。 */
  function habitQuickLabel(key, value) {
    if (key === 'sleep') return `${fmt(value, 1)}h`;
    if (key === 'steps') return `${fmt(value / 1000, value % 1000 ? 1 : 0)}k`;
    // 饮水是「再加多少」，用毫升写更贴近动作（+250ml 比 +0.25L 好读）。
    return `${fmt(value, 0)}ml`;
  }

  function installHabitChips() {
    const form = $('#habit-form');
    if (!form || form.dataset.habitWired === '1') return;
    form.dataset.habitWired = '1';
    installFieldClearControls(form);
    const meters = {};
    for (const key of HABIT_KEYS) {
      const meter = $(`[data-habit="${key}"]`, form);
      const field = form.elements[key];
      if (!meter || !field) continue;
      const spec = HABIT_DIAL[key];
      const slider = $(`[data-habit-slider="${key}"]`, form);
      meters[key] = {meter, field, slider, spec};
      // 输入途中只跟状态、不整形：把「7.」立刻写成「7」会把小数点吃掉。
      field.addEventListener('input', () => paintMeter(key));
      field.addEventListener('change', () => { snapMeter(key); paintMeter(key); });
      // 刻度轨道退场后的键盘通路：↑↓ 走一档，Shift+↑↓ 走四档（等价于原来的 Home/End 之外的可达值）。
      field.addEventListener('keydown', event => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        bump(key, (event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 4 : 1));
      });
      // 滑动条是同一份表单值的另一种输入方式：拖动即时回填大数字，保存仍由表单按钮统一提交。
      slider?.addEventListener('input', () => {
        setMeter(key, Number(slider.value));
      });
    }
    const valueOf = key => meters[key] ? number(meters[key].field.value) : null;
    const specOf = key => HABIT_DIAL[key];
    function paintMeter(key) {
      const entry = meters[key];
      if (!entry) return;
      const value = number(entry.field.value) ?? 0;
      // 单行账本只保留「空 / 非空」这一层视觉；数值本身已是 20px 主数字，不再画刻度。
      entry.meter.classList.toggle('is-empty', value <= 0);
      // 老内核没有 field-sizing：按位数给宽度，避免空值或短值在名称与单位之间留一条空隙。
      const digits = String(entry.field.value || '').length;
      const width = digits === 0 ? 0.9 : Math.max(2.2, digits * 0.62 + 0.4);
      entry.field.style.setProperty('--habit-width', `${width.toFixed(2)}em`);
      if (entry.slider) {
        const raw = number(entry.field.value);
        const current = raw === null ? 0 : raw;
        const min = Number(entry.slider.min) || 0;
        const max = Number(entry.slider.max) || 1;
        const knob = Math.max(min, Math.min(max, current));
        entry.slider.value = String(knob);
        entry.slider.style.setProperty('--slider-fill', `${max > min ? ((knob - min) / (max - min) * 100).toFixed(1) : '0'}%`);
        entry.slider.setAttribute('aria-valuetext', raw === null ? '未记录' : `${fmt(raw, entry.spec.digits)} ${entry.spec.unit}`);
      }
      if (typeof syncRecordClearButtons === 'function') syncRecordClearButtons();
    }
    for (const key of HABIT_KEYS) paintMeter(key);
    function setMeter(key, value) {
      const entry = meters[key];
      if (!entry) return null;
      const {min, max, digits} = entry.spec;
      const clamped = Math.max(min, Math.min(max, Number(Number(value).toFixed(1))));
      entry.field.value = digits ? String(Number(clamped.toFixed(1))) : String(Math.round(clamped));
      paintMeter(key);
      return Number(entry.field.value);
    }
    function snapMeter(key) {
      const entry = meters[key];
      if (!entry) return;
      const raw = number(entry.field.value);
      if (raw === null) { entry.field.value = ''; paintMeter(key); return; }
      setMeter(key, raw);
    }
    const bump = (key, direction) => {
      if (!meters[key]) return;
      setMeter(key, (valueOf(key) ?? 0) + direction * specOf(key).step);
    };
    const renderChips = () => {
      const quick = readHabitQuick();
      for (const key of HABIT_KEYS) {
        const box = $(`[data-habit-chips="${key}"]`, form);
        if (!box) continue;
        const spec = specOf(key);
        // 饮水两枚是「再加」：一次喝掉多少比「总量定格」更接近真实动作；步数与睡眠是设值。
        const mode = key === 'water' ? 'add' : 'set';
        const values = key === 'sleep' ? [7, 8] : quick[key];
        box.innerHTML = values.map(value =>
          `<button type="button" class="habit-chip" data-habit-chip="1" data-habit-key="${key}" data-habit-mode="${mode}" data-habit-value="${value}" aria-label="${mode === 'add' ? '再加' : '填入'}${fmt(value, spec.digits)}${spec.unit}">${mode === 'add' ? '+' : ''}${habitQuickLabel(key, value)}</button>`
        ).join('');
      }
    };
    renderChips();
    form.addEventListener('click', event => {
      const chip = event.target.closest('[data-habit-chip]');
      if (chip) {
        const key = chip.dataset.habitKey, value = Number(chip.dataset.habitValue);
        setMeter(key, (chip.dataset.habitMode === 'add' ? (valueOf(key) ?? 0) : 0) + value);
        chip.classList.add('is-used');
        setTimeout(() => chip.classList.remove('is-used'), 600);
        return;
      }
      // 沿用昨日数据：只填昨天真记过的项，空项不写成本日数字。
      const copy = event.target.closest('[data-habit-copy]');
      if (!copy) return;
      const yesterday = shiftDay(localDate(), -1);
      const rowData = (state.habits || []).find(item => item && item.date === yesterday);
      if (!rowData) { notice('昨天没有习惯记录可复制。', true); return; }
      let filled = 0;
      for (const key of HABIT_KEYS) {
        if (number(rowData[key]) === null) continue;
        setMeter(key, number(rowData[key]));
        filled += 1;
      }
      notice(filled ? '已填入昨天的数值，可修改后保存。' : '昨天只有训练记录，没有可沿用的数值。', !filled);
    });
    // 快捷值可改，但改法不进卡面：右上角两步 sheet——先选槽位，再选数值，写完立刻生效。
    $('#habit-quick-edit')?.addEventListener('click', async () => {
      if (sheetOpen()) return;
      const quick = readHabitQuick();
      const slots = [{key: 'steps', index: 0}, {key: 'steps', index: 1}, {key: 'water', index: 0}, {key: 'water', index: 1}];
      const slotChoice = await openSheet({title: '自定义快捷值', options: slots.map(slot => ({
        label: `${HABIT_DIAL[slot.key].label}${slot.key === 'water' ? '每次加量' : '快捷值'} ${slot.index + 1} · ${habitQuickLabel(slot.key, quick[slot.key][slot.index])}`
      }))});
      if (slotChoice === null) return;
      const slot = slots[slotChoice];
      const spec = HABIT_DIAL[slot.key];
      const valueChoice = await openSheet({title: `${spec.label}快捷值 ${slot.index + 1}`, options: spec.candidates.map(value => ({
        label: `${fmt(value, spec.digits)} ${spec.unit}`, current: quick[slot.key][slot.index] === value
      }))});
      if (valueChoice === null) return;
      const value = spec.candidates[valueChoice];
      if (quick[slot.key][slot.index] === value) return;
      // 两枚胶囊不重复：撞上另一槽就交换，否则卡底会出现两个一样的数。
      const other = 1 - slot.index;
      if (quick[slot.key][other] === value) quick[slot.key][other] = quick[slot.key][slot.index];
      quick[slot.key][slot.index] = value;
      writeHabitQuick(quick);
      renderChips();
      notice(`已改为 ${fmt(value, spec.digits)} ${spec.unit}。`);
    });
  }
/* Fragment 42-diet-domain -- 饮食领域层（纯计算，禁 DOM；由 00/10/50/60/70 迁入，2026-11-27 Phase 2）
 *
 * 只允许纯函数与常量：不读页面节点、不写页面内容、不弹窗（连注释也不要写出被禁的 DOM 接口名，
 * 架构守卫按文本 token 扫）。
 * 视图与写库流程在 45-diet-ui；全局函数名一律保留，调用方与测试不用改。
 */

  const mealNames = {breakfast:'早餐',lunch:'午餐',dinner:'晚餐',snack:'加餐'};
  const DEFAULT_MEAL_WINDOW = {lunchFrom:'11:20', dinnerFrom:'16:30', snackFrom:'22:00'};
  const MEAL_TYPE_LABEL = {breakfast:'早餐', lunch:'午餐', dinner:'晚餐', snack:'加餐'};
  const nutritionKeys = ['calories','protein','fat','carbs'];
  const nutritionPrecision = value => Math.max(0, Math.round(Number(value) * 100) / 100);
  /**
   * 每日体检评分（2026-11-03 重构）：训练不再计分，按证据强度给四项加权。
   * 热量 30（总摄入是体重管理的主变量）、蛋白质 30（保肌的第一优先级）、
   * 脂肪 20（最容易超的一项）、睡眠 20（恢复与食欲调节）。
   * 未记录的项不计入分母——缺数据不等于差，只报「已评 n/4」，避免半天空表也算低分。
   * Inputs are passed in so the rule engine can be tested without the app.
   */
  const DAILY_CHECK_WEIGHTS = {calories: 30, protein: 30, fat: 20, sleep: 20};
  /**
   * 烹调用油（1.4.59）：按「烹饪方式 × 食材重量」在本地算，不再让模型自由给克数。
   * 基线取自 302 道中式菜实测：每 100 g 食材 8.1 g 油（IJERPH 2019），再按烹饪方式分档。
   * 整餐三档（少/一般/多）只乘一次；旧草稿若已带油（oilIncluded）保持原样，不重复加。
   */
  const OIL_METHOD_FACTORS = {炒: 8.1, 爆炒: 11, 红烧: 12, 干锅: 14, 煎: 9, 炸: 14, 油淋: 12, 烤: 6, 蒸: 0, 煮: 1, 炖: 2, 凉拌: 4, 白灼: 0, 生食: 0, 其他: 6};
  /** 常见同义做法/英文枚举归到油档基准，不再落到未知「其他」的 6 g/100g（清蒸/白灼=0，水煮=1，清炖/卤=2）。 */
  const OIL_METHOD_ALIASES = {清蒸: '蒸', 清炖: '炖', 炖煮: '炖', 卤: '炖', 卤制: '炖', 水煮: '煮', 清炒: '炒', 少油煎: '煎', 香煎: '煎', 空气炸: '烤', steamed: '蒸', boiled: '煮', blanched: '白灼', stewed: '炖', braised: '炖', cold_dressed: '凉拌', raw: '生食', stir_fried: '炒', stir_fry: '炒', pan_fried: '煎', deep_fried: '炸', grilled: '烤', roasted: '烤', air_fried: '烤'};
  function oilMethodKey(method) {
    const raw = String(method || '').trim();
    return Object.prototype.hasOwnProperty.call(OIL_METHOD_ALIASES, raw) ? OIL_METHOD_ALIASES[raw] : raw;
  }
  const OIL_LEVELS = {low: {ratio: 0.6, label: '少'}, normal: {ratio: 1, label: '一般'}, high: {ratio: 1.5, label: '多'}};
  /**
   * 包装/成品（薯片、饼干、坚果、酸奶、饮料…）的营养表里已经含了本身那份脂肪，
   * 再按「烹调用油」加一遍就是重复计算。只有明确写了炒/炸这类烹饪方式时才照常算油
   * （「炸薯条」确实吸油，但「薯片」不是我们炸的）。
   */
  const PACKAGED_METHODS = ['包装', '即食', '零食', '成品', '预包装'];
  const PACKAGED_NAME_HINTS = /薯片|薯条|饼干|曲奇|巧克力|面包|蛋糕|吐司|坚果|花生|核桃|腰果|瓜子|酸奶|牛奶|豆奶|奶酪|芝士|饮料|可乐|雪碧|果汁|咖啡|奶茶|蛋白棒|能量棒|糖果|果冻|冰淇淋|雪糕|布丁|香肠|火腿肠|培根|罐头|方便面|泡面|麦片|谷物|代餐|蛋白粉|乳清蛋白|奶昔/;
  const ESTIMATE_LIMITS = Object.freeze({items: 24, name: 120, grams: 20000, calories: 100000, macros: 1000, notes: 6, note: 160, draftId: 120});
  function goalLabel(goal) {
    // 与 92-targets 的 goalLabelOf / GOAL_LABEL 保持同一套文案：同一目标在能量卡与目标状态区不能出现两种写法。
    const map = {gain: '增肌', cut: '减脂', recomp: '增肌同时减脂', lean: '薄肌（线条）', maintain: '保持身材'};
    return map[String(goal || 'recomp')] || '饮食';
  }
  /** `clock` defaults to now. Both thresholds are inclusive lower bounds. */
  function defaultMealTypeFor(clock) {
    const value = clockPattern.test(clock) ? clock : nowClock();
    const {lunchFrom, dinnerFrom, snackFrom} = readMealWindow();
    if (value >= snackFrom) return 'snack';
    if (value >= dinnerFrom) return 'dinner';
    if (value >= lunchFrom) return 'lunch';
    return 'breakfast';
  }
  /** A time the user wrote in the description, e.g. "12:30 吃了…", "早上七点", "晚上". */
  function clockFromText(text) {
    const value = String(text || '');
    const explicit = value.match(/(\d{1,2})\s*[:：点时]\s*(\d{1,2})?/);
    if (explicit) {
      const before = value.slice(Math.max(0, explicit.index - 4), explicit.index);
      const hour = adjustHour(Number(explicit[1]), before);
      const minute = explicit[2] === undefined || explicit[2] === '' ? 0 : Number(explicit[2]);
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) return `${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
    }
    const spoken = value.match(/([一二两三四五六七八九十]{1,3})\s*[点时]/);
    if (spoken) {
      const before = value.slice(Math.max(0, spoken.index - 4), spoken.index);
      const hour = chineseHour(spoken[1]);
      if (hour !== null && hour <= 23) {
        const adjusted = adjustHour(hour, before);
        if (adjusted >= 0 && adjusted <= 23) return `${String(adjusted).padStart(2,'0')}:00`;
      }
    }
    if (/凌晨/.test(value)) return '05:00';
    if (/早上|早晨|早餐/.test(value)) return '07:30';
    if (/上午/.test(value)) return '10:00';
    if (/中午|午餐|午饭/.test(value)) return '12:30';
    if (/下午/.test(value)) return '15:30';
    if (/夜宵|宵夜|深夜/.test(value)) return '22:00';
    if (/晚上|晚餐|晚饭|傍晚/.test(value)) return '18:30';
    return null;
  }
  function defaultMealTime(photo, text, mealType) {
    const fromPhoto = photoWallClock(photo);
    if (fromPhoto) return {mealTime:fromPhoto, mealTimeSource:'photo'};
    const fromText = clockFromText(text);
    if (fromText) return {mealTime:fromText, mealTimeSource:'text'};
    return {mealTime:nowClock(), mealTimeSource:'now', typical:mealSlotClock[mealType] || null};
  }
  function mealTimeNote(meal) {
    const source = meal?.mealTimeSource;
    if (source === 'photo') return '默认取照片的拍摄时刻；如果实际进餐时间不同，请在这里改。';
    if (source === 'text') return '按描述里提到的时间填写；如果不对，请在这里改。';
    if (source === 'manual') return '已手动确认的进餐时间。';
    if (source === 'typical') return '没有拍摄时间，先按常见餐次时段填写；请确认真实时间。';
    return '没有拍摄/描述时间，先按记录时刻填写；请确认后保存。';
  }
  function sumMeals(meals, key) {return meals.length && meals.every(meal => number(meal[key]) !== null) ? meals.reduce((sum, meal) => sum + Number(meal[key]),0) : null;}
  function totalsFor(meals) {return Object.fromEntries(['calories','protein','fat','carbs'].map(key => [key,sumMeals(meals,key)]));}
  /** 17 点后没记午餐、21 点后没记晚餐 —— 提示「补一下」，并允许一键跳去记录。 */
  function missingMealSlots(date, now = new Date()) {
    const rows = (Array.isArray(state.meals) ? state.meals : []).filter(row => row && row.date === date);
    const minutes = row => {
      const m = /^(\d{1,2}):(\d{2})$/.exec(String(row.mealTime || ""));
      return m ? Number(m[1]) * 60 + Number(m[2]) : null;
    };
    const inWindow = (from, to) => rows.some(row => { const m = minutes(row); return m !== null && m >= from && m < to; });
    const hour = now.getHours();
    const missing = [];
    if (hour >= 17 && !inWindow(630, 900)) missing.push({key: "lunch", label: "午餐"});
    if (hour >= 21 && !inWindow(1020, 1380)) missing.push({key: "dinner", label: "晚餐"});
    return missing;
  }
  /** Canonical totals for the draft: line items plus the cooking oil that was estimated separately. */
  /** Carbs a row does not state but its calories imply; mirrors NutritionMath.inferredCarbs on the client. */
  function carbOfItem(item) {
    const carbs = number(item.carbs);
    if (carbs !== null && carbs > 0) return carbs;
    const kcal = number(item.calories), protein = number(item.protein) ?? 0, fat = number(item.fat) ?? 0;
    if (kcal === null) return carbs ?? 0;
    const rest = kcal - protein * 4 - fat * 9;
    return rest > 60 ? Math.round(rest / 4 * 10) / 10 : (carbs ?? 0);
  }
  function estimateTotals(items, legacyOilGrams = 0) {
    // A row can arrive with calories, protein and fat but no carbs; the preview must not show 0 carbs
    // for a 261 kcal bowl of rice. The saved record applies the same rule server-side.
    const patched = (items || []).map(item => ({...item, carbs: carbOfItem(item)}));
    const totals = totalsFor(patched);
    // 新算法不再单独加计烹调用油：若明细已按成品直算（oilIncluded=true）或油档新口径记账，一律不叠加顶层旧油量。
    const itemsOil = (patched || []).reduce((sum, item) => sum + (number(item.oilGrams) || 0), 0);
    const perItemModel = patched.some(item => item && (item.oilManaged === true || item.oilIncluded === true));
    const oil = itemsOil > 0 || perItemModel ? 0 : Math.max(0, number(legacyOilGrams) ?? 0);
    if (oil > 0) {
      totals.calories = (totals.calories ?? 0) + oil * 9;
      totals.fat = (totals.fat ?? 0) + oil;
    }
    return totals;
  }
  /** 整餐油量：新格式按各项之和；只有旧记录（各菜都没有油量）才使用顶层兜底值。 */
  function mealOilTotal(items, legacyOilGrams = 0) {
    const perItem = (Array.isArray(items) ? items : []).reduce((sum, item) => sum + Math.max(0, number(item && item.oilGrams) || 0), 0);
    const perItemModel = (Array.isArray(items) ? items : []).some(item => item && (item.oilManaged === true || item.oilIncluded === true));
    const oil = perItem > 0 || perItemModel ? perItem : Math.max(0, number(legacyOilGrams) ?? 0);
    return Math.round(oil * 10) / 10;
  }
  /**
   * 预览、草稿、确认保存共用的数字快照：明细、合计、整餐油量一次算清。
   * legacyOilGrams 只给没有逐项油量的旧格式兜底，不再隐式读取界面全局状态。
   */
  function mealSnapshot(items, legacyOilGrams = 0) {
    const rows = (Array.isArray(items) ? items : []).map(item => ({...(item || {})}));
    const totals = estimateTotals(rows, legacyOilGrams);
    const oilGrams = mealOilTotal(rows, legacyOilGrams);
    return {items: rows, totals, oilGrams, oilIncluded: oilGrams > 0};
  }
  /**
   * 包装食品（Open Food Facts）按每 100g 数据 × 实际克重直接生成预览草稿：不走模型、不叠加用油。
   * 每 100g 字段缺失或非有限数时按 0 入账，克重非法或名称缺失返回 null，由调用方提示。
   */
  function packagedDraft(result, grams) {
    const name = String(result && result.name || '').trim().slice(0, 120);
    const per100 = result && result.per100 && typeof result.per100 === 'object' ? result.per100 : null;
    const g = number(grams);
    if (!name || !per100 || g === null || !(g > 0) || g > 20000) return null;
    const value = v => {const n = number(v); return n !== null && n >= 0 ? n : 0;};
    const factor = g / 100;
    const round1 = v => Math.round(v * 10) / 10;
    const item = {name, grams: g, method: '',
      calories: Math.round(value(per100.calories) * factor),
      protein: round1(value(per100.protein) * factor),
      fat: round1(value(per100.fat) * factor),
      carbs: round1(value(per100.carbs) * factor),
      oilGrams: 0, oilIncluded: true, packaged: true};
    return {
      draftId: 'packaged-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      source: 'local', localFoodModel: false, origin: 'openfoodfacts',
      confidence: 'medium', uncertaintyPercent: 8,
      items: [item],
      notes: ['包装食品营养按 Open Food Facts 每 100g 数据乘以实际克重换算；不同批次配方可能有差异，请核对包装标签。']
    };
  }
  /** 从用户确认过的菜品（「记住这道菜」）里找与该项同名的记录：规范化后相等或互相包含。 */
  function rememberedForItem(item, marks) {
    const name = String(item && item.name || '').trim();
    const grams = number(item && item.grams);
    if (!name || grams === null || !(grams > 0) || !Array.isArray(marks)) return null;
    const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
    const key = norm(name);
    if (key.length < 2) return null;
    return marks.find(row => {
      const rowKey = norm(row && row.name);
      return row && Number(row.grams) > 0 && (rowKey === key || (rowKey.length >= 2 && (key.includes(rowKey) || rowKey.includes(key))));
    }) || null;
  }
  /** 按记住值每克营养缩放到该项克重；保留原菜名与行上其他标记，只换营养数值并标 fromMemory。 */
  function rememberedScaleItem(item, mark) {
    const grams = number(item && item.grams);
    const factor = grams / Number(mark.grams);
    const round1 = v => Math.round(v * 10) / 10;
    return {...item, calories: Math.round((Number(mark.calories) || 0) * factor),
      protein: round1((Number(mark.protein) || 0) * factor), fat: round1((Number(mark.fat) || 0) * factor),
      carbs: round1((Number(mark.carbs) || 0) * factor), oilGrams: 0, oilIncluded: true, fromMemory: true};
  }
  function applyRememberedMarks(items, marks) {
    return (Array.isArray(items) ? items : []).map(item => {
      const mark = rememberedForItem(item, marks);
      return mark ? rememberedScaleItem(item, mark) : item;
    });
  }
  /** 按份量比例复制一餐：从缩放后的明细重算合计，油量随之缩放，不继承原记录的 id/收藏/照片溯源。 */
  function buildPortionedMeal(source, factor, overrides = {}) {
    if (!source || !(Number(factor) >= 0.1) || !(Number(factor) <= 10)) return null;
    const ratio = Number(factor);
    const rounded = value => value === null || value === undefined || value === '' ? null : Math.round(Number(value) * ratio * 100) / 100;
    const scalable = ['grams', 'calories', 'protein', 'fat', 'carbs', 'fiber', 'sugar', 'sodium', 'oilGrams'];
    const scaleItem = item => {
      const next = {...item};
      for (const key of scalable) {
        if (next[key] === null || next[key] === undefined || next[key] === '') continue;
        const value = number(next[key]);
        if (value !== null) next[key] = rounded(value);
      }
      return next;
    };
    const sourceItems = Array.isArray(source.items) ? source.items : [];
    const items = sourceItems.map(scaleItem);
    const scaledLegacyOil = rounded(number(source.oilGrams) ?? 0) ?? 0;
    let totals, oilGrams;
    if (items.length) {
      totals = estimateTotals(items, scaledLegacyOil);
      oilGrams = mealOilTotal(items, scaledLegacyOil);
    } else {
      totals = Object.fromEntries(nutritionKeys.map(key => [key, rounded(source[key] ?? source.totals?.[key])]));
      oilGrams = scaledLegacyOil;
    }
    const uncertainty = number(source.uncertaintyPercent);
    return {
      date: overrides.date ?? source.date ?? '',
      mealType: overrides.mealType ?? source.mealType ?? 'lunch',
      mealTime: overrides.mealTime ?? source.mealTime ?? '',
      mealTimeSource: overrides.mealTimeSource ?? 'manual',
      name: overrides.name ?? source.name ?? '未命名餐食',
      source: overrides.source ?? 'quick-copy',
      items,
      ...totals,
      totals,
      ...(oilGrams > 0 ? {oilGrams, oilIncluded: true} : {}),
      ...(uncertainty !== null ? {uncertaintyPercent: uncertainty} : {})
    };
  }
  // Carbohydrate headroom left after protein and fat targets; null when targets are incomplete.
  function carbCap(p, range) {
    // calorieTarget can be empty on a temporary-target day; fall back to the day's range max so the
    // carbohydrate limit still renders instead of showing a dash.
    const kcal = number(p.calorieTarget) ?? number(range && range.max), protein = number(p.proteinMax), fat = number(p.fatMax);
    if (kcal === null || kcal <= 0) return null;
    const rest = kcal - (protein === null ? 0 : protein * 4) - (fat === null ? 0 : fat * 9);
    return rest > 0 ? Math.round(rest / 4) : null;
  }
function intakeRangeForDate(date = activeDate, profileOverride = null) {
    const profile = profileOverride || state?.profile || {}, rules = targetRules(profile);
    // 训练日只看动作（2026-11-18）：当天保存过训练动作就是训练日，不再读手填的训练情况。
    const trained = typeof trainedOn === 'function' ? !!trainedOn(date) : false;
    const useTraining = trained;
    const plan = computeTargets({
          sex: profile.sex,
          weight: number(profile.weight) ?? latestWeight(date),
          height: profile.height,
          age: profile.age,
          goal: profile.goal,
          applyGoalPresets: true,
          training: plannedSessions(),
          rules: profile
        });
    const active = plan && !plan.incomplete ? plan : null;
    const unset = !active;
    const trainingDay = active ? active.trainingDay : {min: rules.trainingDayMin, max: rules.trainingDayMax};
    const restDay = active ? active.restDay : {min: rules.restDayMin, max: rules.restDayMax};
    const basis = active
      ? `${goalLabel(profile.goal)}（按维持 ${active.tdee}${active.leanPlan ? ' 与有效缺口 ' + active.leanPlan.effectivePercent + '%' : ''}）`
      : '未测算：到「我的 → 身体档案与目标」补齐性别、身高、体重与年龄';
    return {
      min: useTraining ? trainingDay.min : restDay.min,
      max: useTraining ? trainingDay.max : restDay.max,
      trained,
      basis,
      unset,
      trainingDay,
      restDay,
      expectedWeeklyKg: active && Number.isFinite(active.expectedWeeklyKg) ? active.expectedWeeklyKg : null
    };
  }
  /**
   * Profile for a given date with the day's own budget applied: a training day uses the training-day
   * ceiling, a rest day (or an unrecorded day) uses the rest-day ceiling. The 口径 range is never
   * replaced by a single number — `intakeRange` is carried along for the UI to show.
   */
  function effectiveProfileForDate(date = activeDate) {
    const profile = {...(state?.profile || {})}, adjustment = targetAdjustmentForDate(date);
    // 临时目标要先并进 profile 再算区间：区间是最终口径，只改 calorieTarget 会被区间覆盖掉，
    // 「弹窗说调低了、第二天却没变」就是这么来的。
    if (adjustment) Object.assign(profile, adjustment.temporary);
    const baseRange = intakeRangeForDate(date, profile);
    // 覆盖逻辑放在 calc.js（可单测）；没有该文件时退回原区间。
    const range = adjustment && window.QinghengCalc && typeof window.QinghengCalc.applyTemporaryRange === 'function'
      ? window.QinghengCalc.applyTemporaryRange(baseRange, adjustment.temporary)
      : baseRange;
    // 区间与当日上限都以目标预设算出的结果为准，手填字段不再参与。
    // 未测算时不给占位数字当目标：calorieTarget 置空，页面显示「未测算」而不是 2150 这类假区间。
    profile.calorieTarget = range.unset ? null : range.max;
    profile.trainingDayMin = range.trainingDay.min;
    profile.trainingDayMax = range.trainingDay.max;
    profile.restDayMin = range.restDay.min;
    profile.restDayMax = range.restDay.max;
    // trained 一起带出去：页面上「按训练日 / 按休息日」只该看这个布尔值，
    // 不该去 basis 文本里找「训练」二字（有目标预设时 basis 讲的是口径，不写训练/休息）。
    profile.intakeRange = {min: range.min, max: range.max, basis: range.basis, trained: !!range.trained, unset: !!range.unset};
    return profile;
  }
  function isPackagedFood(item) {
    if (!item) return false;
    if (item.packaged === true) return true;
    const method = oilMethodKey(item.method);
    if (PACKAGED_METHODS.includes(method)) return true;
    if (method && Object.prototype.hasOwnProperty.call(OIL_METHOD_FACTORS, method) && method !== '其他') return false;
    return PACKAGED_NAME_HINTS.test(String(item.name || ''));
  }
  function oilRuleFor(method, grams) {
    const key = oilMethodKey(method);
    const factor = Object.prototype.hasOwnProperty.call(OIL_METHOD_FACTORS, key) ? OIL_METHOD_FACTORS[key] : OIL_METHOD_FACTORS['其他'];
    const g = number(grams);
    if (!(g > 0)) return 0;
    return Math.round((g / 100 * factor) * 10) / 10;
  }
  /** 新算法：不再按烹饪方式另加烹调用油；保留同名接口以兼容历史调用，直接按菜品/官方数据返回。 */
  function applyOilToItems(items, _level = 'normal') {
    return (Array.isArray(items) ? items : []).map(item => ({
      ...(item || {}),
      oilGrams: number(item && item.oilGrams) > 0 ? number(item.oilGrams) : 0,
      oilIncluded: true
    }));
  }
  /** Remove the oil already present in a row, then add the newly selected oil. Never return negative nutrition. */
  function oilAdjustedValues(calories, fat, oldOil, newOil) {
    const cal = number(calories), f = number(fat);
    const old = Math.max(0, number(oldOil) ?? 0), next = Math.max(0, number(newOil) ?? 0);
    const baseCal = Math.max(0, (cal ?? 0) - old * 9);
    const baseFat = Math.max(0, (f ?? 0) - old);
    return {
      calories: Math.round(baseCal + next * 9),
      fat: Math.round((baseFat + next) * 10) / 10
    };
  }
  /**
   * 放松日判定（不落库，纯推导）：
   * 热量超区间上限 12% 或脂肪超上限 20%，且当天至少两餐、不是吃太少；
   * 同一自然周只认一天——更早已经有放松日，今天就算第二次超量，不再享受。
   */
  function relaxDayInfoFor(date) {
    const meals = (state.meals || []).filter(row => row && row.date === date);
    const range = intakeRangeForDate(date);
    const profile = effectiveProfileForDate(date);
    const fatMax = number(profile.fatMax);
    let calories = 0, fat = 0;
    for (const meal of meals) {
      const totals = meal && meal.totals ? meal.totals : meal;
      calories += Number(totals?.calories ?? 0) || 0;
      fat += Number(totals?.fat ?? 0) || 0;
    }
    const overKcal = range && number(range.max) ? calories - Number(range.max) : 0;
    const overFat = fatMax ? fat - fatMax : 0;
    const bigKcal = range && number(range.max) && calories >= Number(range.max) * 1.12;
    const bigFat = fatMax && fat >= fatMax * 1.2;
    const qualifies = meals.length >= 2 && !!(bigKcal || bigFat) && !(range && calories < Number(range.min || 0));
    if (!qualifies) return {relax: false, calories, fat, overKcal: Math.max(0, overKcal), overFat: Math.max(0, overFat)};
    // 本周（周一~周日）里比这天更早的符合条件日：有则说明本周额度已用掉。
    const start = shiftDay(date, -((weekdayIndex(date) + 6) % 7));
    const earlier = [];
    for (let i = 0; i < 7; i++) {
      const day = shiftDay(start, i);
      if (day >= date) break;
      const rows = (state.meals || []).filter(row => row && row.date === day);
      if (rows.length < 2) continue;
      const r = intakeRangeForDate(day);
      const pf = effectiveProfileForDate(day);
      const fm = number(pf.fatMax);
      let c = 0, f = 0;
      for (const meal of rows) {
        const t = meal && meal.totals ? meal.totals : meal;
        c += Number(t?.calories ?? 0) || 0;
        f += Number(t?.fat ?? 0) || 0;
      }
      if (r && number(r.max) && c >= Number(r.max) * 1.12 && c >= Number(r.min || 0)) earlier.push(day);
      else if (fm && f >= fm * 1.2 && r && number(r.max) && c >= Number(r.min || 0)) earlier.push(day);
    }
    const used = earlier.length > 0;
    return {relax: !used, used, earlier, calories, fat, overKcal: Math.max(0, overKcal), overFat: Math.max(0, overFat)};
  }
  function dailyCheck(input) {
    const src = input || {};
    const meals = src.meals || [], habit = src.habit || {}, range = src.range || null;
    const relax = src.relax === true;
    const sum = meals.reduce((acc, meal) => {
      const totals = meal && meal.totals ? meal.totals : (meal || {});
      for (const key of ['calories', 'protein', 'fat', 'carbs']) acc[key] += Number(totals[key] ?? 0) || 0;
      return acc;
    }, {calories: 0, protein: 0, fat: 0, carbs: 0});
    const items = [];
    const clamp01 = value => Math.max(0, Math.min(1, value));
    const hasMeals = sum.calories > 0;
    // 未测算时区块仍有「热量」这一条，但不评分：占位区间不能当成目标（否则只记一餐也会被
    // 2150~2350 的兜底值判超量/不足）。
    const rangeKnown = !!(range && !range.unset && Number.isFinite(range.min) && Number.isFinite(range.max));
    if (range && Number.isFinite(range.min) && Number.isFinite(range.max)) {
      const distance = sum.calories < range.min ? range.min - sum.calories : sum.calories > range.max ? sum.calories - range.max : 0;
      // 按偏离目标的百分比给分：≤3% 满分，5% 0.9，10% 0.75，20% 0.5，35% 0.25，再远 0。
      const reference = Math.max(1, sum.calories > range.max ? range.max : range.min);
      const deviation = distance / reference;
      const calScore = deviation === 0 ? 1 : deviation <= 0.03 ? 1 : deviation <= 0.05 ? 0.9 : deviation <= 0.1 ? 0.75 : deviation <= 0.2 ? 0.5 : deviation <= 0.35 ? 0.25 : 0;
      items.push({key: 'calories', label: '热量', value: Math.round(sum.calories), target: range.min + '~' + range.max,
        weight: DAILY_CHECK_WEIGHTS.calories, evaluated: hasMeals && rangeKnown,
        ok: rangeKnown && distance === 0, score: calScore,
        state: rangeKnown ? (relax || !hasMeals ? 'idle' : (sum.calories < range.min ? 'low' : sum.calories > range.max ? 'high' : undefined)) : 'idle'});
    }
    if (Number.isFinite(src.proteinMin) && src.proteinMin > 0) {
      items.push({key: 'protein', label: '蛋白质', value: Math.round(sum.protein), target: Math.round(src.proteinMin) + 'g 起',
        weight: DAILY_CHECK_WEIGHTS.protein, evaluated: hasMeals,
        ok: sum.protein >= src.proteinMin, score: clamp01(sum.protein / src.proteinMin),
        state: !hasMeals ? 'idle' : (sum.protein < src.proteinMin ? 'low' : undefined)});
    }
    if (Number.isFinite(src.fatMin) && Number.isFinite(src.fatMax)) {
      const distance = sum.fat < src.fatMin ? src.fatMin - sum.fat : sum.fat > src.fatMax ? sum.fat - src.fatMax : 0;
      const span = sum.fat > src.fatMax ? Math.max(10, src.fatMax) : Math.max(10, src.fatMin || 10);
      items.push({key: 'fat', label: '脂肪', value: Math.round(sum.fat), target: Math.round(src.fatMin) + '~' + Math.round(src.fatMax) + 'g',
        weight: DAILY_CHECK_WEIGHTS.fat, evaluated: hasMeals,
        ok: distance === 0, score: distance === 0 ? 1 : clamp01(1 - distance / span),
        state: relax || !hasMeals ? 'idle' : (sum.fat > src.fatMax ? 'high' : sum.fat < src.fatMin ? 'low' : undefined)});
    }
    // 睡眠：7 小时满档；6–7 线性 0.7→1；4–6 线性 0.25→0.7；4 以下 0.1。未记录不计分。
    const sleep = Number(habit.sleep);
    const sleepKnown = Number.isFinite(sleep) && sleep > 0;
    const sleepScore = !sleepKnown ? 0 : sleep >= 7 ? 1 : sleep >= 6 ? 0.7 + (sleep - 6) * 0.3 : sleep >= 4 ? 0.25 + (sleep - 4) * 0.225 : 0.1;
    items.push({key: 'sleep', label: '睡眠', value: sleepKnown ? sleep + ' 小时' : '未记录', target: '7 小时起',
      weight: DAILY_CHECK_WEIGHTS.sleep, evaluated: sleepKnown,
      ok: sleepKnown && sleep >= 7, score: sleepScore, state: sleepKnown ? undefined : 'idle'});

    const scored = items.filter(item => item.evaluated);
    const weightSum = scored.reduce((acc, item) => acc + item.weight, 0);
    const score = weightSum > 0 ? Math.round(scored.reduce((acc, item) => acc + item.score * item.weight, 0) / weightSum * 100) : null;
    const coverage = Math.round(weightSum / Object.values(DAILY_CHECK_WEIGHTS).reduce((a, b) => a + b, 0) * 100);

    let worst = null, best = null;
    for (const item of scored) {
      if (!worst || item.score < worst.score) worst = item;
      if (!best || item.score > best.score) best = item;
    }
    // 一句评价（2026-11-18）：结论 → 差在哪 → 一个动作，合成一句。原来是「评价」一行、
    // 「今天优先」再一行，两行说同一件事，动作句里的数字还与评价重复。
    // 用「明显偏了」这类判断词是要避免的；只报数值和动作。
    const band = score === null ? '' : score >= 85 ? '今天整体到位' : score >= 70 ? '今天整体还不错' : score >= 50 ? '今天有几项没跟上' : '今天缺口比较大';
    const gapOf = item => {
      if (item.key === 'calories' && range) return item.value < range.min
        ? `热量还差 ${Math.round(range.min - item.value)} kcal`
        : `热量超了 ${Math.round(item.value - range.max)} kcal`;
      if (item.key === 'protein') return `蛋白还差 ${Math.max(0, Math.round((src.proteinMin || 0) - item.value))} g`;
      if (item.key === 'fat') return item.value > (src.fatMax || 0)
        ? `脂肪超了 ${Math.round(item.value - (src.fatMax || 0))} g`
        : `脂肪少了 ${Math.round((src.fatMin || 0) - item.value)} g`;
      if (item.key === 'sleep') return `睡眠只有 ${item.value}`;
      return `${item.label}还差一点`;
    };
    const good = scored.filter(item => item.ok).map(item => item.label);
    const goodPart = good.length ? `${good.slice(0, 2).join('和')}在区间内` : '还没有一项完全在区间内';
    // 动作按「哪一项 + 偏哪边」取：热量低和热量高要的是相反的动作。
    const STEP_TEXT = {
      'calories:high': '晚餐只吃蛋白和蔬菜',
      'calories:low': '加一份主食配一个蛋白来源',
      'protein:low': '下一餐先吃一份蛋白质',
      'fat:high': '之后改白灼或清蒸',
      'fat:low': '补一点坚果或食用油',
      'sleep:any': '今天训练别加组'
    };
    let action = '今天的记录都在区间内，保持就好。';
    if (worst) {
      const proteinGap = Math.max(0, Math.round((src.proteinMin || 0) - sum.protein));
      if (worst.key === 'calories' && range && sum.calories > range.max) action = '热量超上限 ' + Math.round(sum.calories - range.max) + ' kcal：晚餐只吃蛋白 + 蔬菜，不再加主食。';
      else if (worst.key === 'calories' && range && sum.calories < range.min) action = '还差 ' + Math.round(range.min - sum.calories) + ' kcal：加一份主食配一个蛋白来源。';
      else if (worst.key === 'protein') action = '优先补蛋白：还差 ' + proteinGap + ' g，下一餐先吃蛋白质。';
      else if (worst.key === 'fat' && src.fatMax) action = '脂肪超 ' + Math.round(Math.max(0, sum.fat - src.fatMax)) + ' g：之后改白灼/清蒸，少油。';
      else if (worst.key === 'sleep') action = '睡眠 ' + (worst.value === '未记录' ? '没记录' : worst.value) + '：今天训练强度降 10%，别加组。';
    }
    let verdict;
    if (relax) {
      // 放松日的动作单独留给 localCoachLine（问一句时的本地方案），页面上只显示合并后的那一句。
      action = '明后两天照常吃就行，不要用少吃或加练去「补回来」——那样更容易在周末反弹。';
      verdict = '今天是本周的放松日：吃多一点属于计划内，明后两天照常吃，不用少吃或加练补回来。';
    }
    else if (score === null) verdict = range && range.unset
      ? '还没有可用的目标区间：到「我的 → 身体档案与目标」补齐性别、身高、体重与年龄。'
      : '还没有可评的记录：先记一餐和睡眠，我再帮你算。';
    else if (worst && !worst.ok) verdict = `${band} · ${gapOf(worst)}，${STEP_TEXT[`${worst.key}:${worst.state || 'any'}`] || '先补这一项'}。`;
    else verdict = `${band} · ${goodPart}，保持就好。`;
    return {items, worst, best, action, verdict, score, coverage, relax, weights: DAILY_CHECK_WEIGHTS, totals: {calories: Math.round(sum.calories), protein: Math.round(sum.protein), fat: Math.round(sum.fat), carbs: Math.round(sum.carbs)}};
  }
  /** The local library, if present. Everything degrades gracefully without it. */
  /** Every meal: does its stated kcal match its own macros? Plus the daily averages. */
  function dietAudit(days) {
    const rows = [];
    let meals = 0, mismatched = 0, worstGap = 0;
    for (const day of days || []) {
      const list = (state.meals || []).filter(row => row && row.date === day);
      if (!list.length) continue;
      let stated = 0, derived = 0;
      for (const meal of list) {
        meals++;
        const p = number(meal.protein) ?? 0, c = number(meal.carbs) ?? 0, f = number(meal.fat) ?? 0;
        const kcal = number(meal.calories) ?? 0;
        const fromMacros = p * 4 + c * 4 + f * 9;
        stated += kcal; derived += fromMacros;
        const gap = Math.abs(kcal - fromMacros);
        if (gap > Math.max(30, fromMacros * 0.12)) { mismatched++; worstGap = Math.max(worstGap, gap); }
      }
      const totals = totalsFor(list);
      rows.push({date: day, meals: list.length, kcal: Math.round(totals.calories), protein: Math.round(totals.protein),
        fat: Math.round(totals.fat), carbs: Math.round(totals.carbs), statedKcal: Math.round(stated), macroKcal: Math.round(derived)});
    }
    // Per-meal tolerance (12% / 30 kcal) hides a systematic bias: 25 meals each 15 kcal high is
    // 375 kcal a week but never trips the per-meal rule. Compare the weekly totals as well.
    const totalStated = rows.reduce((sum, row) => sum + row.statedKcal, 0);
    const totalMacro = rows.reduce((sum, row) => sum + row.macroKcal, 0);
    const totalGap = totalStated - totalMacro;
    const gapPercent = totalMacro > 0 ? Math.round(totalGap / totalMacro * 1000) / 10 : 0;
    const biased = totalMacro > 0 && Math.abs(totalGap) > Math.max(80, totalMacro * 0.05);
    const average = key => rows.length ? Math.round(rows.reduce((sum, row) => sum + row[key], 0) / rows.length) : 0;
    return {rows, meals, mismatched, worstGap: Math.round(worstGap), days: rows.length,
      totalStated, totalMacro, totalGap: Math.round(totalGap), gapPercent, biased,
      avg: {kcal: average('kcal'), protein: average('protein'), fat: average('fat'), carbs: average('carbs')}};
  }
  function intakeConfidence(date = activeDate) {
    const history = Array.isArray(state.meals) ? state.meals : [];
    const meals = history.filter(row => row && row.date === date && number(row.calories) !== null);
    if (!meals.length) return {level: 'none', score: 0, reasons: ['今天还没有可用记录'], meals: 0, recordedDays: 0};
    let score = 100;
    const reasons = [];
    if (meals.length < 2) { score -= 25; reasons.push('今天只记了 ' + meals.length + ' 餐'); }
    const oilTracked = meals.filter(row => number(row.oilGrams) > 0 || row.oilIncluded === true).length;
    if (oilTracked === 0) { score -= 20; reasons.push('没有一处标了烹调用油'); }
    else if (oilTracked / meals.length < 0.5) { score -= 20; reasons.push('多数餐没标用油'); }
    const detailed = meals.filter(row => Array.isArray(row.items) && row.items.length > 0).length;
    if (detailed / meals.length < 0.5) { score -= 10; reasons.push('有一半餐只有总数、没有逐项'); }
    let recordedDays = 0;
    for (let offset = 0; offset < 7; offset++) {
      const day = typeof shiftDay === 'function' ? shiftDay(date, -offset) : date;
      if (history.some(row => row && row.date === day && number(row.calories) !== null)) recordedDays += 1;
    }
    if (recordedDays <= 2) { score -= 15; reasons.push('近 7 天只记了 ' + recordedDays + ' 天'); }
    else if (recordedDays <= 4) { score -= 8; reasons.push('近 7 天记了 ' + recordedDays + ' 天'); }
    score = Math.max(10, Math.min(100, score));
    // 只记了一餐就没有「一天」可言：无论分数多少都按低可信度处理。
    const level = meals.length < 2 ? 'low' : score >= 85 ? 'high' : score >= 60 ? 'medium' : 'low';
    return {level, score, reasons, meals: meals.length, recordedDays};
  }
  /** 只写本地缓存，不改界面。上限 60 天，滚动保留。 */
  function recordIntakeConfidence() {
    const confidence = intakeConfidence();
    if (!confidence || confidence.level === 'none') return confidence;
    try {
      const map = JSON.parse(localStorage.getItem(INTAKE_CONFIDENCE_KEY) || '{}') || {};
      map[activeDate] = {level: confidence.level, score: confidence.score, reasons: confidence.reasons.slice(0, 3)};
      const dates = Object.keys(map).sort();
      for (const old of dates.slice(0, Math.max(0, dates.length - 60))) delete map[old];
      localStorage.setItem(INTAKE_CONFIDENCE_KEY, JSON.stringify(map));
    } catch {}
    return confidence;
  }
  /** 按日期取可信度：当天现算，历史读缓存；取不到时返回 high（不参与扣分）。 */
  function intakeConfidenceLevelFor(date) {
    if (date === activeDate) return intakeConfidence(date).level;
    try {
      const map = JSON.parse(localStorage.getItem(INTAKE_CONFIDENCE_KEY) || '{}') || {};
      return (map[date] && map[date].level) || 'high';
    } catch { return 'high'; }
  }
  /** Reject malformed model rows before they can reach the preview or a write. */
  function validEstimateItem(item) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name || name.length > ESTIMATE_LIMITS.name) return false;
    if (item.method != null && (typeof item.method !== 'string' || item.method.length > 20)) return false;
    // portion_g_range 只作预览参考文本（模型对克重的取证区间），非字符串或超长直接判坏行。
    if (item.portion_g_range != null && (typeof item.portion_g_range !== 'string' || item.portion_g_range.length > 40)) return false;
    const numeric = [
      ['grams', ESTIMATE_LIMITS.grams],
      ['calories', ESTIMATE_LIMITS.calories],
      ['protein', ESTIMATE_LIMITS.macros],
      ['fat', ESTIMATE_LIMITS.macros],
      ['carbs', ESTIMATE_LIMITS.macros]
    ];
    return numeric.every(([key, max]) => {
      const value = number(item[key]);
      return value !== null && value >= 0 && value <= max;
    });
  }
  /** Build the preview view from a saved meal without touching its id or nutrition values. */
  function mealEditView(record) {
    if (!record || record.id === undefined || record.id === null) return null;
    const items = Array.isArray(record.items) ? record.items.map(item => ({...item})) : [];
    if (!items.length) return null;
    // 已保存的餐，油要么记在整餐层（旧格式）、要么已并进每项热量与脂肪；没有每项油字段不等于「没油」。
    // 编辑时一律按已含油处理：油档位不会再加减一遍，也不会拿「其他」默认油量去重算缺 method 的旧记录。
    for (const item of items) if (item.oilIncluded !== true) item.oilIncluded = true;
    const oil = Number(record.oilGrams);
    const uncertainty = Number(record.uncertaintyPercent);
    return {
      id: record.id,
      editingId: record.id,
      date: record.date,
      mealType: record.mealType || 'lunch',
      source: record.source || 'manual',
      mealTime: record.mealTime,
      mealTimeSource: record.mealTimeSource || 'manual',
      items,
      name: record.name || '',
      oilGrams: Number.isFinite(oil) ? oil : 0,
      uncertaintyPercent: Number.isFinite(uncertainty) ? uncertainty : 15,
      photoTakenAt: record.photoTakenAt || null,
      photoTimeSource: record.photoTimeSource || 'unknown'
    };
  }
  /**
   * A finished meal sentence becomes a handoff draft, never a stored meal. The existing estimate
   * form is the only writer, so the user still sees calories, grams and a confirmation step.
   */
  function parseMealDraft(text, baseDate) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    // 提问/咨询句不是记录：「今天吃了鸡胸肉，还要补多少蛋白？」曾被误判成餐食草稿。
    if (/[?？]|吗|什么|怎么|该不该|要不要|建议|打算|计划|准备|还要|多少|够不够|够吗|超没超|行不行|能不能|可以吗/.test(raw)) return null;
    if (!/(吃了|喝了|吃过|喝过|早餐|早饭|午餐|午饭|晚餐|晚饭|加餐|夜宵|零食)/.test(raw)) return null;
    if (/(训练|卧推|深蹲|硬拉|跑步|体重|称重|睡眠|步数|饮水|kg|公斤)/.test(raw)) return null;
    const pad2 = n => String(n).padStart(2, '0');
    const shift = (day, delta) => {
      const [y, m, d] = String(day).split('-').map(Number);
      const date = new Date(y, m - 1, d + delta);
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    };
    const safeBase = /^\d{4}-\d{2}-\d{2}$/.test(String(baseDate || '')) ? baseDate : new Date().toISOString().slice(0, 10);
    let date = safeBase;
    const explicit = raw.match(/(\d{4})[\-\/](\d{1,2})[\-\/](\d{1,2})/) || raw.match(/(\d{1,2})月(\d{1,2})[日号]?/);
    if (explicit) {
      const year = explicit[3] ? Number(explicit[1]) : Number(safeBase.slice(0, 4));
      const month = explicit[3] ? Number(explicit[2]) : Number(explicit[1]);
      const day = explicit[3] ? Number(explicit[3]) : Number(explicit[2]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) date = year + '-' + pad2(month) + '-' + pad2(day);
    } else if (/大前天/.test(raw)) date = shift(safeBase, -3);
    else if (/前天/.test(raw)) date = shift(safeBase, -2);
    else if (/昨天|昨晚|昨日/.test(raw)) date = shift(safeBase, -1);
    const mealType = /早餐|早饭/.test(raw) ? 'breakfast'
      : /午餐|午饭/.test(raw) ? 'lunch'
        : /晚餐|晚饭/.test(raw) ? 'dinner'
          : /加餐|夜宵|零食/.test(raw) ? 'snack' : '';
    return {kind: 'meal', date, rows: [{label: '餐食', value: raw}], missing: [], payload: {text: raw, mealType}};
  }
  /**
   * Pure weekly review: current/previous seven-day summaries in, honest comparison out.
   * It never reads the network, never invents a score, and omits training for a no-training profile.
   */
  function buildWeeklyReview(input) {
    const src = input || {};
    const current = Array.isArray(src.currentDays) ? src.currentDays.slice(0, 7) : [];
    const previous = Array.isArray(src.previousDays) ? src.previousDays.slice(0, 7) : [];
    const weightOf = day => {
      const value = Number(day && day.weight);
      return Number.isFinite(value) && value > 0 ? value : null;
    };
    const numberOrNull = value => value === null || value === undefined || value === '' ? null : Number(value);
    const average = days => {
      const values = days.map(weightOf).filter(value => value !== null);
      return {count: values.length, mean: values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10 : null};
    };
    const currentWeight = average(current), previousWeight = average(previous);
    const currentHasRecord = day => day && (day.hasMeal === true || weightOf(day) !== null || day.hasExercise === true || day.hasRecord === true);
    const recordedDays = current.filter(currentHasRecord).length;
    const mealDays = current.filter(day => day && day.hasMeal === true).length;
    const targetKnownDays = current.filter(day => {
      const min = numberOrNull(day && day.min), max = numberOrNull(day && day.max), calories = numberOrNull(day && day.calories);
      return Number.isFinite(min) && Number.isFinite(max) && Number.isFinite(calories);
    }).length;
    const targetDays = current.filter(day => {
      const min = numberOrNull(day && day.min), max = numberOrNull(day && day.max), calories = numberOrNull(day && day.calories);
      return Number.isFinite(min) && Number.isFinite(max) && Number.isFinite(calories) && calories >= min && calories <= max;
    }).length;
    const trainingDays = current.filter(day => day && day.hasExercise === true).length;
    const training = src.trainingEnabled === false ? null : {days: trainingDays};
    const comparable = currentWeight.count >= 2 && previousWeight.count >= 2;
    let action = '保持现在的记录节奏，下周同一时间再看。';
    if (!recordedDays) action = '上周还没有记录；下周先记两天，回看才有内容。';
    else if (currentWeight.count < 2) action = '固定两天早上称重，周均值才有参考。';
    else if (training && trainingDays === 0) action = '下周安排一次能完成的训练，不用补课。';
    else if (mealDays < 4) action = '下周先记满四天餐食，再看摄入和体重的关系。';
    else if (comparable) {
      const delta = Math.round((currentWeight.mean - previousWeight.mean) * 10) / 10;
      if (Math.abs(delta) >= 0.1) action = `体重周均值变化 ${delta >= 0 ? '+' : ''}${delta} kg；先保持现在的节奏。`;
    }
    return {
      enough: recordedDays > 0,
      rangeLabel: src.weekStart && src.weekEnd ? `${String(src.weekStart).slice(5)}–${String(src.weekEnd).slice(5)}` : '',
      recordedDays, mealDays, targetDays, targetKnownDays,
      weight: {
        currentMean: currentWeight.mean,
        previousMean: previousWeight.mean,
        currentCount: currentWeight.count,
        previousCount: previousWeight.count,
        comparable,
        delta: comparable ? Math.round((currentWeight.mean - previousWeight.mean) * 10) / 10 : null
      },
      training,
      action
    };
  }
  function weeklyDaySummary(date) {
    const meals = (state.meals || []).filter(row => row && row.date === date);
    const habit = habitRowFor(date) || {};
    const measurement = measurementRowFor(date) || {};
    const exercises = exercisesFor(date);
    const range = intakeRangeForDate(date);
    const calories = meals.length ? totalsFor(meals).calories : null;
    return {
      date,
      weight: number(measurement.weight),
      hasMeal: meals.length > 0,
      calories,
      min: range && !range.unset ? number(range.min) : null,
      max: range && !range.unset ? number(range.max) : null,
      hasExercise: exercises.some(item => item && String(item.name || '').trim()),
      hasRecord: meals.length > 0 || number(measurement.weight) !== null || number(habit.sleep) !== null ||
        number(habit.steps) !== null || number(habit.water) !== null || exercises.length > 0
    };
  }
/* Fragment 45-diet-ui -- 饮食视图与交互层（估算预览 / 写库 / 列表 / 趋势 / 快捷记录，2026-11-27 Phase 2）
 *
 *由 00/20/50/60/70 迁入；事件绑定统一在 installDietModule() 里做，dataset.wired 保证幂等。
 *领域计算在 42-diet-domain。
 */

  // 未确认草稿的写回队列：输入后短延迟落盘，丢弃/保存成功时取消待写，避免旧预览反盖新状态。
  let draftPersistTimer = 0, draftPersistVersion = 0, draftWriteChain = Promise.resolve();

/**
   * Exact local-food pre-pass. Only consumes lines that name a USDA-backed entry and an explicit
   * gram/kg amount; any unknown item returns null so the existing AI/local fallback still owns it.
   * This is a matcher, not a second nutrition algorithm: macros come from FoodModels.estimate().
   */
  function localFoodEstimate(value) {
    const foods = window.QinghengFoods;
    if (!foods || typeof foods.find !== 'function' || typeof foods.estimate !== 'function') return null;
    const parts = String(value || '').split(/[，,、；;\n+]+/).map(part => part.trim()).filter(Boolean);
    if (!parts.length) return null;
    const items = [];
    let rangeNote = '';
    const cnNumbers = {'一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10};
    for (const part of parts) {
      let normalizedPart = part
        .replace(/([一二两三四五六七八九十])(个|碗|份|片|根|块|勺|杯)半/g, (_, n, unit) => `${cnNumbers[n] + 0.5}${unit}`)
        .replace(/半(个|碗|份|片|根|块|勺|杯)/g, '0.5$1')
        .replace(/([一二两三四五六七八九十])(?=(个|碗|份|片|根|块|勺|杯))/g, (_, n) => String(cnNumbers[n]));
      // "200克米饭" is as common as "米饭200克"; normalize the leading amount before parsing.
      const leading = normalizedPart.match(/^(\d+(?:\.\d+)?)\s*(千克|公斤|kg|克|g|毫升|ml|个|碗|份|片|根|块|勺|杯)\s*(.+)$/i);
      if (leading) normalizedPart = `${leading[3].trim()} ${leading[1]}${leading[2]}`;
      const match = normalizedPart.match(/^(.*?)\s*(\d+(?:\.\d+)?)\s*(?:[-~至]\s*(\d+(?:\.\d+)?))?\s*(千克|公斤|kg|克|g|毫升|ml|个|碗|份|片|根|块|勺|杯)\s*$/i);
      if (!match) return null;
      const namePart = match[1].replace(/[（(].*?[)）]/g, '').trim();
      const start = Number(match[2]);
      const end = match[3] === undefined ? start : Number(match[3]);
      if (!(start > 0) || !(end >= start)) return null;
      const amount = (start + end) / 2;
      if (match[3] !== undefined) rangeNote = '部分是区间，按区间中值估算；';
      const unit = match[4].toLowerCase();
      const methodHit = namePart.match(/^(爆炒|红烧|干锅|油淋|清蒸|清炖|清炒|白灼|凉拌|少油煎|香煎|空气炸|煎|炸|炒|烤|蒸|水煮|煮|炖|卤)/);
      const method = methodHit ? methodHit[1] : '蒸';
      const foodName = methodHit ? namePart.slice(methodHit[1].length).trim() : namePart;
      const entry = foods.find(foodName);
      if (!entry) return null;
      let grams = amount;
      if (unit === '千克' || unit === '公斤' || unit === 'kg') grams = amount * 1000;
      else if (!['克', 'g', '毫升', 'ml'].includes(unit)) {
        // Common portions are explicit data in the USDA catalogue, not a guessed conversion.
        if (!(Number(entry.portionGrams) > 0)) return null;
        grams = amount * Number(entry.portionGrams);
      }
      if (!(grams > 0) || !(grams <= 20000)) return null;
      const item = foods.estimate(entry.name, grams);
      items.push({...item, method, oilGrams: 0, oilIncluded: true});
    }
    return {
      draftId: 'local-food-' + Date.now(),
      source: 'local',
      localFoodModel: true,
      confidence: 'medium',
      uncertaintyPercent: 8,
      items: typeof applyRememberedMarks === 'function' ? applyRememberedMarks(items, typeof foodAnchorMarks === 'function' ? foodAnchorMarks() : []) : items,
      notes: [rangeNote + '已按本地食品库/官方数据匹配，直接计算菜品营养（不另加用油）；请核对克重后保存。']
    };
  }
  function estimateInputNames(value) {
    return String(value||'').split(/[，,、；;\n+]+/).map(part=>part.trim()).filter(Boolean).map(part=>part
      .replace(/(?:约|大约)?\s*\d+(?:\.\d+)?\s*(?:千克|公斤|kg|克|g|毫升|ml|个|碗|份|片|根|块|勺|杯)\s*$/i,'')
      .replace(/^\d+(?:\.\d+)?\s*(?:千克|公斤|kg|克|g|毫升|ml|个|碗|份|片|根|块|勺|杯)\s*/i,'')
      .replace(/^(?:吃了|还有|另外|加了)\s*/,'').trim())
      .filter(name=>name && name.length<=48);
  }
  function estimateStreamNames(value) {
    const names=[];
    for(const match of String(value||'').matchAll(/"name"\s*:\s*"((?:\\.|[^"\\]){1,240})"/g)){
      try{const name=JSON.parse(`"${match[1]}"`).trim();if(name)names.push(name);}catch{}
    }
    return names;
  }
  function estimateMethodOptions(selected) {
    const methods = Object.keys(OIL_METHOD_FACTORS);
    const current = String(selected || '').trim();
    const opts = ['<option value="">未指定</option>'];
    for (const method of methods) opts.push(`<option value="${esc(method)}"${current === method ? ' selected' : ''}>${esc(method)}</option>`);
    if (current && !methods.includes(current)) opts.unshift(`<option value="${esc(current)}" selected>${esc(current)}</option>`);
    return opts.join('');
  }
  function estimateItemTagText(method, oil) {
    const marks = [];
    const clean = String(method || '').trim();
    if (clean) marks.push(clean);
    if ((number(oil) || 0) > 0) marks.push(`油 ${fmt(oil, 1)} g`);
    return marks.join(' · ');
  }
  /** 折叠摘要行永远从当前编辑字段回算，改克重/营养/油档/做法后无需重建 DOM 就能实时同步。 */
  function refreshEstimateItemSummaries() {
    $$('.estimate-item').forEach(row => {
      const draftName = String($('[data-item-field="name"]', row)?.value || '').trim() || '未命名';
      const grams = number($('[data-item-field="grams"]', row)?.value) ?? number(row.dataset.baseGrams);
      const kcal = number($('[data-item-field="calories"]', row)?.value) ?? 0;
      const method = String(row.dataset.method || '').trim();
      const oil = number(row.dataset.oil) || 0;
      const nameNode = $('.estimate-item-name', row);
      if (nameNode) nameNode.textContent = `${draftName}${grams !== null ? `（${fmt(grams, 1)} g）` : ''}`;
      const tagsNode = $('.estimate-item-tags', row);
      const tags = estimateItemTagText(method, oil);
      if (tagsNode) { tagsNode.textContent = tags; tagsNode.hidden = !tags; }
      const kcalNode = $('.estimate-item-summary-kcal b', row);
      if (kcalNode) kcalNode.textContent = fmt(kcal, 0);
      const toggle = $('[data-item-toggle]', row);
      if (toggle) {
        const expanded = row.dataset.expanded === '1';
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.setAttribute('aria-label', `${expanded ? '收起修改' : '展开修改'}${draftName}`);
      }
      const oilLine = $('.estimate-item-oil', row);
      if (oilLine) {
        oilLine.hidden = !(oil > 0);
        if (oil > 0) oilLine.textContent = `油 ${fmt(oil, 1)} g`;
      }
    });
    const count = $('#estimate-item-count');
    if (count) count.textContent = `${$$('.estimate-item').length} 项`;
  }
  function previewDraft(data, form) {
    if (!data || typeof data.draftId !== 'string' || !data.draftId || data.draftId.length > ESTIMATE_LIMITS.draftId
      || !Array.isArray(data.items) || !data.items.length || data.items.length > ESTIMATE_LIMITS.items
      || !['api','local'].includes(data.source)) throw new Error('未返回有效估算预览，请重试。');
    if (!data.items.every(validEstimateItem)) throw new Error('这份估算的明细不完整，请重新生成。');
    const suggested = defaultMealTime(form.photo, form.text, form.elements.mealType.value);
    const notes = Array.isArray(data.notes)
      ? data.notes.filter(note => typeof note === 'string' && note.length > 0 && note.length <= ESTIMATE_LIMITS.note).slice(0, ESTIMATE_LIMITS.notes)
      : [];
    const originText = previewOriginText({origin: data.origin, images: data.images, localFoodModel: data.localFoodModel === true, source: data.source}, data.items);
    const view = {id:data.draftId,date:form.elements.date.value,mealType:form.elements.mealType.value,source:data.source,
      localFoodModel:data.localFoodModel === true,
      origin:typeof data.origin === 'string' ? data.origin.slice(0, 24) : '',
      images:Math.max(0, Math.round(Number(data.images) || 0)),
      originText:originText,
      confidence:data.confidence,notes:notes,items:data.items,name:'',
      oilGrams:number(data.oilGrams) ?? 0,uncertaintyPercent:number(data.uncertaintyPercent) ?? 15,
      ...photoMeta(form.photo), mealTime:suggested.mealTime, mealTimeSource:suggested.mealTimeSource};
    renderPreview(view, false);
    saveToDraftBox();
  }
  /** 预览来源摘要（P1-6）：只回答「这份结果从哪来」，不出现内部术语。 */
  function previewOriginText(view, items) {
    if (!view || view.editingId) return '';
    if (view.origin === 'openfoodfacts') return '包装食品 · Open Food Facts 每 100g';
    const images = Math.max(0, Math.round(Number(view.images) || 0));
    const hasLabel = (Array.isArray(items) ? items : []).some(item => item && item.fromLabel === true);
    if (images > 0) return `${images} 张照片${hasLabel ? ' · 营养成分表换算' : ''}`;
    if (view.localFoodModel === true) return '文字 · 本机食物库';
    return view.source === 'local' ? '文字 · 本机数据' : view.source === 'api' ? '文字估算' : '';
  }
  function memoryLine(item) {
    const hit = typeof rememberedAnchorMismatch === 'function' ? rememberedAnchorMismatch(item) : null;
    return hit ? `<p class="fine-print estimate-item-memory">与你记住的「${esc(hit.name)}」不同（记住值约 ${hit.kcalPer100} kcal/100g），可对照修改</p>` : '';
  }
  /** 从「约120-160g」这类取证文本里解析克重区间；解析不出就返回 null，预览不显示区间行。 */
  function parsePortionRange(text) { const raw = String(text || '').match(/\d+(?:\.\d+)?/g); if (!raw || !raw.length) return null;
    let low = Number(raw[0]), high = raw.length > 1 ? Number(raw[1]) : low; if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high <= 0) return null; if (low > high) [low, high] = [high, low];
    return {low: Math.round(low), high: Math.round(high), mid: Math.round((low + high) / 2)};
  }
  /** 份量区间行：展示模型取证区间并提供 小/中/大 三档快捷克重，点击即按比例缩放该行营养。 */
  function portionLine(item) {
    const range = parsePortionRange(item && item.portion_g_range);
    if (!range) return '';
    const stops = [...new Set([range.low, range.mid, range.high])].sort((a, b) => a - b);
    const labels = stops.length === 3 ? ['小', '中', '大'] : stops.length === 2 ? ['小', '大'] : ['中'];
    const chips = stops.map((g, i) => `<button type="button" class="chip-toggle" data-portion-g="${g}">${labels[i]} ${fmt(g, 0)} g</button>`).join('');
    return `<div class="estimate-item-portion"><span class="fine-print">份量取证：约 ${fmt(range.low, 0)}–${fmt(range.high, 0)} g</span><span class="portion-chips">${chips}</span></div>`;
  }
  /** Renders a stored or fresh estimate preview; a restored draft is labelled as such. */
  function renderPreview(view, restored) {
    estimateView = view;
    estimateRawItems = (view && Array.isArray(view.items) ? view.items : []).map(item => ({...item}));
    if (!view?.id || !Array.isArray(view.items) || !view.items.length) throw new Error('这份估算不完整，请重新估算。');
    const mealTime = clockPattern.test(String(view.mealTime||'')) ? view.mealTime : nowClock();
    const source = ['photo','text','now','manual','typical'].includes(view.mealTimeSource) ? view.mealTimeSource : 'now';
    // 新一轮估算从「一般」油档重新起算；只有恢复草稿/编辑已存餐才继承原油档，避免上一张预览的少/多油残留。
    if (!restored) estimateOilLevel = 'normal';
    if (restored && Object.prototype.hasOwnProperty.call(OIL_LEVELS, view.oilLevel)) estimateOilLevel = view.oilLevel;
    const shownOilLevel = Object.prototype.hasOwnProperty.call(OIL_LEVELS, view.oilLevel) ? view.oilLevel : estimateOilLevel;
    draft={id:view.id,editingId:view.editingId || '',date:view.date,mealType:view.mealType,source:view.source,mealTime,mealTimeSource:source,...photoMeta(view),
      confidence:view.confidence, localFoodModel:view.localFoodModel===true,
      origin:typeof view.origin === 'string' ? view.origin : '',
      originText:typeof view.originText === 'string' ? view.originText : '',
      images:Math.max(0, Math.round(Number(view.images) || 0)),
      notes:Array.isArray(view.notes)?view.notes:[], oilLevel:shownOilLevel};
    $('#estimate-date').value=draft.date; $('#estimate-meal-type').value=draft.mealType;
    $('#estimate-meal-time').value=mealTime;
    const fields=[['grams','克重 g'],['calories','热量 kcal'],['protein','蛋白 g'],['fat','脂肪 g'],['carbs','碳水 g']];
    const modelNote = item => {
      const model = item?.model, per100 = model?.per100;
      if (!model || !per100 || number(per100.calories) === null) return '';
      const basis = ({raw:'生重',cooked:'熟重',as_served:'食用状态'})[model.basis] || model.basis || '口径未标注';
      const range = Array.isArray(model.calorieRangePer100) && model.calorieRangePer100.length === 2 && number(item.grams) !== null
        ? ` · 此配方热量约 ${fmt(model.calorieRangePer100[0]*item.grams/100,0)}–${fmt(model.calorieRangePer100[1]*item.grams/100,0)} kcal` : '';
      return `<p class="fine-print">本地参考：${fmt(per100.calories,0)} kcal/100g · ${esc(basis)}${range}。${esc(model.note || '')}</p>`;
    };
    // Each row keeps its original estimate as a ratio baseline, so repeated gram edits never accumulate rounding drift.
    // Editing a saved meal keeps its stored nutrition: applying oil again would double-count it.
    // 新估算才套初始油档；新草稿/已保存餐的 items 已是有效值，恢复时原样显示，不再按当前全局油档重算。
    const effectiveSnapshot = !!view.editingId || view.snapshotVersion === 2;
    const oiledItems = effectiveSnapshot ? estimateRawItems.map(item => ({...item})) : applyOilToItems(estimateRawItems, estimateOilLevel);
    $('#estimate-items').innerHTML=oiledItems.map((item,index)=>{
      const method=String(item.oilMethod||item.method||'').trim();
      const oil=number(item.oilGrams)||0;
      const grams=number(item.grams);
      const tags=estimateItemTagText(method,oil);
      const oilLine=oil>0?`油 ${fmt(oil,1)} g`:'';
      return `<div class="estimate-item" data-expanded="0" data-base-grams="${Number(item.grams)}" data-oil="${oil}" data-method="${esc(method)}"${item.oilIncluded===true?' data-oil-included="1"':''}${item.oilManaged===true?' data-oil-managed="1"':''}>`
        + `<button type="button" class="estimate-item-summary" data-item-toggle aria-expanded="false" aria-controls="estimate-item-edit-${index}" aria-label="展开修改${esc(item.name)}">`
        + `<span class="estimate-item-summary-main"><strong class="estimate-item-name">${esc(item.name)}${grams!==null?`（${fmt(grams,1)} g）`:''}</strong><span class="estimate-item-tags"${tags?'':' hidden'}>${esc(tags)}</span></span>`
        + `<span class="estimate-item-summary-kcal"><b>${fmt(number(item.calories)??0,0)}</b><small>kcal</small></span><span class="estimate-item-caret" aria-hidden="true"></span></button>`
        + `<div class="estimate-item-editor" id="estimate-item-edit-${index}" hidden>`
        + `<div class="estimate-item-head"><label class="estimate-item-name-field"><input data-item-field="name" value="${esc(item.name)}" maxlength="120" placeholder="菜名" aria-label="菜名" required></label><div class="estimate-item-actions"><button type="button" class="recalc-item" title="按克重和每 100g 数据重算" aria-label="按克重重算${esc(item.name)}"><span class="inline-icon" aria-hidden="true">${uiIcon('refresh')}</span></button><button type="button" class="remove-item" title="移除这项" aria-label="移除${esc(item.name)}">×</button></div></div>`
        + `${modelNote(item)}`
        + `${memoryLine(item)}`
        + `${portionLine(item)}`
        + `<div class="estimate-item-method-row"><label class="estimate-item-method"><span>做法</span><select data-item-method aria-label="第 ${index+1} 项做法">${estimateMethodOptions(method)}</select></label><p class="fine-print estimate-item-oil"${oilLine?'':' hidden'}>${oilLine}</p></div>`
        + `<div class="form-grid">${fields.map(([key,label]) => `<label>${label}<input data-item-field="${key}" type="number" value="${Number(item[key])}" ${key === 'grams' ? '' : `data-base-value="${Number(item[key])}"`} min="0" max="20000" step="0.01" required></label>`).join('')}</div>`
        + `<button type="button" class="text-button remember-item has-btn-icon">${typeof uiIcon === 'function' ? `<span class="btn-icon" aria-hidden="true">${uiIcon('bookmark')}</span>` : ''}记住这道菜</button>`
        + `</div></div>`;
    }).join('');
    const uncertainty=number(view.uncertaintyPercent) ?? 15;
    draft.uncertaintyPercent=uncertainty; draft.oilGrams=number(view.oilGrams) ?? 0;
    $('#estimate-name').value=view.name || view.items.map(item=>item.name).join('、').slice(0,120);
    const originNode=$('#preview-origin'),originFold=$('#preview-origin-fold'),originList=$('#preview-origin-list'),originText=typeof view.originText==='string'?view.originText:'';
    if(originNode) originNode.textContent=originText;
    if(originFold){originFold.hidden=!originText;originFold.open=false;}
    if(originList) originList.innerHTML=originEvidenceHtml(view,oiledItems);
    $('#estimate-preview').classList.add('draft-surface','draft-surface--meal'); $('#estimate-preview').hidden=false; setEstimateReviewing(true);
    feedback($('#preview-feedback'), '');
    renderOilLevel();
    updatePreviewTotals();
    $('#estimate-preview').scrollIntoView({block:'nearest',behavior:'auto'});
  }
  function scaleEstimateItem(row, grams) {
    const baseGrams = number(row.dataset.baseGrams);
    if (!(grams > 0) || !(baseGrams > 0)) return;
    const ratio = grams / baseGrams;
    for (const key of nutritionKeys) {
      const input = $(`[data-item-field="${key}"]`, row), base = number(input?.dataset.baseValue);
      if (input && base !== null) input.value = nutritionPrecision(base * ratio);
    }
    // The row's calories/fat were scaled too; keep its oil marker in the same proportion,
    // otherwise a later "少" subtracts the old (larger) oil and can go negative.
    const oil = number(row.dataset.oil);
    if (oil > 0) row.dataset.oil = String(Math.round(oil * ratio * 10) / 10);
    updatePreviewTotals();
  }
  /** 新算法不再按整餐油档改写菜品热量/脂肪；保留接口兼容旧调用。 */
  function setOilLevel(level) {
    if (!OIL_LEVELS[level] || !estimateView) return;
    estimateOilLevel = level;
    if (draft) draft.oilLevel = level;
    renderOilLevel();
    updatePreviewTotals();
    scheduleDraftPersist();
  }
  function renderOilLevel() {
    const box = $('#estimate-oil-level');
    if (!box) return;
    $$('[data-oil-level]', box).forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.oilLevel === estimateOilLevel ? 'true' : 'false'));
  }
  /** 展开编辑里改「做法」：仅更新标签，不再按油档重算额外油量。 */
  function setEstimateItemMethod(row, method) {
    if (!row) return;
    const index = $$('.estimate-item').indexOf(row), raw = estimateRawItems[index] || {};
    const next = String(method || '').trim().slice(0, 8);
    row.dataset.method = next;
    raw.method = next;
    if (next) raw.oilMethod = next; else delete raw.oilMethod;
    updatePreviewTotals();
    scheduleDraftPersist();
  }
  function openItemRecalc(row) {
    if (!row) return;
    const root = $('#item-recalc-dialog'), grams = number($('[data-item-field="grams"]', row)?.value), baseGrams = number(row.dataset.baseGrams);
    if (!(grams > 0) || !(baseGrams > 0)) return;
    itemRecalcReturnFocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    $('#item-recalc-summary').textContent = `${$('[data-item-field="name"]', row)?.value || '这项食品'}：当前 ${fmt(grams)} g。`;
    $('#item-recalc-name').value = $('[data-item-field="name"]', row)?.value || '';
    $('#item-recalc-grams').value = grams;
    for (const key of nutritionKeys) {
      const input = $(`[data-item-field="${key}"]`, row), base = number(input?.dataset.baseValue);
    // 默认动作是按「名称 + 克重」请模型重算，所以每 100g 一律留空；只有用户主动填四项才走手算。
      $(`#item-recalc-${key}`).value = '';
    }
    $('#item-recalc-feedback').textContent = '';
    root.dataset.itemIndex = String($$('.estimate-item').indexOf(row));
    root.hidden = false;
    $('#item-recalc-name').focus();
    $('#item-recalc-name').select();
  }
  function closeItemRecalc() {
    const root = $('#item-recalc-dialog');
    root.hidden = true; delete root.dataset.itemIndex;
    $('#item-recalc-form').reset();
    $('#item-recalc-feedback').textContent = '';
    const returnTo = itemRecalcReturnFocus; itemRecalcReturnFocus = null;
    if (returnTo && returnTo.isConnected && typeof returnTo.focus === 'function') returnTo.focus({preventScroll: true});
  }
  /** Review is the expressive layer: while it is open, the form submit yields to the one solid save action. */
  function setEstimateReviewing(active) {
    const preview = $('#estimate-preview'), card = preview?.closest('.estimate-card');
    if (card) card.classList.toggle('is-reviewing', !!active);
    const submit = $('#estimate-form button[type=submit]');
    if (submit) submit.innerHTML = active ? '重新估算 <span aria-hidden="true">↻</span>' : '生成估算预览 <span aria-hidden="true">→</span>';
  }
  /** Snapshot for the one-step meal undo. Creation deletes only the saved row; editing restores the pre-save row. */
  function mealUndoRecord(savedRow, originalRow, wasEditing, savedDate) {
    const savedId = savedRow && savedRow.id ? String(savedRow.id) : '';
    if (!savedId) return null;
    return {kind: wasEditing && originalRow ? 'edit' : 'create', savedId,
      original: originalRow ? JSON.parse(JSON.stringify(originalRow)) : null, date: savedDate};
  }
  async function undoMealSave(record) {
    if (!record || !record.savedId) return false;
    try {
      if (record.kind === 'edit' && record.original) {
        const current = (state.meals || []).find(row => row && String(row.id) === record.savedId);
        await api(`/api/meals/${encodeURIComponent(record.savedId)}`, undefined, 'DELETE');
        try {await api('/api/meals', record.original);}
        catch (restoreError) {
          if (current) {try {await api('/api/meals', current);} catch {}}
          throw restoreError;
        }
        await syncAfterMealSaved(record.original.date || record.date);
        notice(`已撤销这次修改，恢复为 ${record.original.date || record.date} 的原记录。`);
      } else {
        await api(`/api/meals/${encodeURIComponent(record.savedId)}`, undefined, 'DELETE');
        await syncAfterMealSaved(record.date);
        notice('已撤销刚才记入的这一餐，其他记录未动。');
      }
      if (typeof visionEvalMarkUndone === 'function') visionEvalMarkUndone(record.savedId);
      return true;
    } catch (error) {
      notice('没能撤销这餐：' + (error && error.message ? error.message : '请稍后再试。'), true);
      return false;
    }
  }
  async function confirmDraft() {
    if(!draft || savingDraft) return;
    const button=$('#confirm-estimate'),message=$('#preview-feedback');
    try {
      const items=readItems(true),name=$('#estimate-name').value.trim(); if(!name || !$('#estimate-name').reportValidity()) {if(!name) markFieldInvalid($('#estimate-name'), '请填写餐食名称。'); throw new Error('请填写餐食名称。');}
      const snapshot=mealSnapshot(items, number(draft.oilGrams) ?? 0), totals=snapshot.totals;
      if(Object.values(totals).some(value=>value===null || !Number.isFinite(value))) throw new Error('请填写全部营养数值。');
      const date=$('#estimate-date').value, mealType=$('#estimate-meal-type').value, mealTime=$('#estimate-meal-time').value;
      if(!validDate(date) || !$('#estimate-date').reportValidity()) {if(!validDate(date)) markFieldInvalid($('#estimate-date'), '请核对有效的饮食日期。'); throw new Error('请核对有效的饮食日期。');}
      if(!clockPattern.test(mealTime) || !$('#estimate-meal-time').reportValidity()) {if(!clockPattern.test(mealTime)) markFieldInvalid($('#estimate-meal-time'), '请填写有效的进餐时间（HH:mm）。'); throw new Error('请填写有效的进餐时间（HH:mm）。');}
      draft.date=date; draft.mealType=mealType;
      // The user just confirmed it, so it is no longer a guess.
      draft.mealTime=mealTime; draft.mealTimeSource='manual';
      const editingFound = draft.editingId ? (state.meals || []).find(row => row && String(row.id) === String(draft.editingId)) : null;
      // 编辑是更新已有记录：不能把首次确认用的 estimateId/draftId 再带回去（原生与演示适配器都把它当创建幂等键）。
      const editing = editingFound ? (({estimateId, draftId, ...rest}) => rest)(editingFound) : null;
      if (draft.editingId && !editing) throw new Error('原餐食记录已不存在，请重新打开这条记录。');
      const wasEditing = !!editing;
      draft.oilGrams=snapshot.oilGrams;
      const values = {date:draft.date,mealType:draft.mealType,mealTime:draft.mealTime,name,source:draft.source,...photoMeta(draft),items,...totals,totals,
        // 顶层油量与明细同源：调过油档后记录卡、当日汇总与趋势都读同一个数。
        ...(snapshot.oilGrams>0?{oilGrams:snapshot.oilGrams,oilIncluded:true}:{}),
        ...(number(draft.uncertaintyPercent)!==null?{uncertaintyPercent:number(draft.uncertaintyPercent)}:{})};
      const originalSnapshot=editingFound?JSON.parse(JSON.stringify(editingFound)):null;
      savingDraft=true;button.disabled=true;$('#cancel-estimate').disabled=true;feedback(message,wasEditing?'正在更新已保存餐食…':'正在保存确认后的餐食…');
      let savedRow;
      if(editing) savedRow=await api('/api/meals',{...editing,id:editing.id,...values});
      else savedRow=await api('/api/meals',{estimateId:draft.id,...values});
      // Keep draftId on failures so native idempotency prevents duplicate confirmations.
      const savedDate=draft.date;
      const savedDraftId=editing?'':draft.id;
      const undoRecord=mealUndoRecord(savedRow,originalSnapshot,wasEditing,savedDate);
      if (typeof visionEvalRecordSaved === 'function' && typeof visionEvalPending !== 'undefined' && visionEvalPending) {
        try { visionEvalRecordSaved((savedRow && savedRow.id) || savedDraftId || '', visionEvalSummary({items, totals: snapshot.totals}, estimateOilLevel)); } catch {}
      }
      cancelDraftPersistence();
      draft=null;$('#estimate-preview').hidden=true;setEstimateReviewing(false);$('#estimate-form').reset();setDefaultDates();clearImage();feedback($('#estimate-feedback'),wasEditing?`餐食已更新到 ${savedDate}。`:`餐食已确认保存到 ${savedDate}，已切换到该日汇总。`);
      try {await syncAfterMealSaved(savedDate);} catch {feedback($('#estimate-feedback'),'已保存；页面刷新遇到问题，请重新打开应用查看，不要重复保存。',true);}
      if(undoRecord) notice(wasEditing?`已更新 ${savedDate} 的「${name}」，20 秒内可撤销。`:`已记入 ${savedDate} 的「${name}」，20 秒内可撤销。`,false,{label:'撤销',run:()=>undoMealSave(undoRecord)});
      // A confirmed meal is no longer an unconfirmed estimate in either adapter; native already removes it, DELETE is idempotent there.
      if(savedDraftId) dropDraft(savedDraftId).catch(() => {}); else loadDrafts().catch(() => {});
    } catch(error) {feedback(message,error.message,true);} finally {savingDraft=false;button.disabled=false;$('#cancel-estimate').disabled=false;}
  }
  function discardDraft() {if(savingDraft) return;const id=draft?.id, editing=!!draft?.editingId;if(!editing && typeof visionEvalRecordAbandoned === 'function') visionEvalRecordAbandoned();cancelDraftPersistence();draft=null;$('#estimate-preview').hidden=true;setEstimateReviewing(false);$('#estimate-items').replaceChildren();if(!editing)dropDraft(id);}
  function readItems(validate=false) {
    const rows=$$('.estimate-item'); if(!rows.length) {if(validate) throw new Error('请至少保留一项食物。');return [];}
    return rows.map((row,index) => {const item={...(estimateRawItems[index]||{})};$$('[data-item-field]',row).forEach(input=>{if(validate && !input.reportValidity()) throw new Error('请补全食物名称并填写有效的非负数值。');item[input.dataset.itemField]=input.dataset.itemField==='name'?input.value.trim():number(input.value);});const oil=number(row.dataset.oil);if(oil>0)item.oilGrams=oil;else delete item.oilGrams;const method=String(row.dataset.method||'').trim().slice(0,8);if(method){item.method=method;item.oilMethod=method;}if(row.dataset.oilIncluded==='1'||oil>0)item.oilIncluded=true;else delete item.oilIncluded;if(row.dataset.oilManaged==='1')item.oilManaged=true;else delete item.oilManaged;if(validate && !item.name) {markFieldInvalid($('[data-item-field="name"]', row), '请填写食物名称。'); throw new Error('请填写食物名称。');}return item;});
  }
  function previewSnapshot(validate = false) {
    const snap=mealSnapshot(readItems(validate), number(draft?.oilGrams) ?? 0);
    if(draft){draft.oilGrams=snap.oilGrams;draft.items=snap.items;}
    return snap;
  }
  function updatePreviewTotals() {
    const snap=previewSnapshot(), totals=snap.totals;
    const put=(selector,text)=>{const node=$(selector);if(node)node.textContent=text;};
    put('#estimate-total-kcal',fmt(totals.calories,0));
    put('#estimate-total-protein',fmt(totals.protein));
    put('#estimate-total-fat',fmt(totals.fat));
    put('#estimate-total-carbs',fmt(totals.carbs));
    put('#estimate-hero-oil', snap.oilGrams > 0 ? `历史含油 ${fmt(snap.oilGrams,0)} g` : '按菜品/标签直算');
    refreshEstimateItemSummaries();
  }
  async function loadDrafts() {
    try {const data = await api('/api/drafts'); storedDrafts = Array.isArray(data?.drafts) ? data.drafts : [];}
    catch {storedDrafts = [];}
    renderDraftBox();
  }
  function renderDraftBox() {
    const box = $('#draft-box'); if (!box) return;
    box.hidden = !storedDrafts.length;
    if (!storedDrafts.length) {
      const list = $('#draft-list'); if (list) list.replaceChildren();
      const text = $('#draft-box-text'); if (text) text.textContent = '';
      return;
    }
    $('#draft-box-text').textContent = `有 ${storedDrafts.length} 份未确认的估算 · 确认前不计入当天`;
    const list = $('#draft-list');
    if (!list) return;
    list.innerHTML = storedDrafts.map(row => {
      const count = Array.isArray(row.items) ? row.items.length : 0;
      const clock = clockPattern.test(String(row.mealTime||'')) ? row.mealTime : '时间未定';
      const day = validDate(row.date) ? String(row.date).slice(5).replace('-', '/') : '日期未知';
      return `<div class="list-row" role="listitem"><div class="list-main"><p class="list-title">${esc(row.name || '未命名估算')}</p>`
        + `<p class="list-meta">${esc(day)} · ${esc(mealNames[row.mealType] || row.mealType || '餐食')} · ${esc(clock)} · ${count} 项</p></div>`
        + `<div class="list-actions"><button type="button" class="button subtle" data-draft-restore="${esc(row.id)}">恢复</button>`
        + `<button type="button" class="text-button danger-text" data-draft-drop="${esc(row.id)}" aria-label="丢弃这份估算草稿">丢弃</button></div></div>`;
    }).join('');
  }
  function syncDraftMetaFromForm() {
    if(!draft) return;
    const date=$('#estimate-date')?.value; if(validDate(date)) draft.date=date;
    const mealType=$('#estimate-meal-type')?.value; if(mealType) draft.mealType=mealType;
    const mealTime=$('#estimate-meal-time')?.value; if(clockPattern.test(mealTime)) draft.mealTime=mealTime;
    const name=$('#estimate-name')?.value; if(name!==undefined) draft.name=String(name).trim();
  }
  function draftStorageSnapshot() {
    if(!draft || draft.editingId) return null;
    syncDraftMetaFromForm();
    const snap=previewSnapshot();
    return {id:draft.id,date:draft.date,mealType:draft.mealType,source:draft.source,confidence:draft.confidence,
      localFoodModel:draft.localFoodModel===true, origin:draft.origin||'', originText:draft.originText||'', images:number(draft.images)||0,
      notes:Array.isArray(draft.notes)?draft.notes:[], items:snap.items,
      name:draft.name||'',mealTime:draft.mealTime,mealTimeSource:draft.mealTimeSource,oilGrams:snap.oilGrams,
      uncertaintyPercent:number(draft.uncertaintyPercent),oilLevel:draft.oilLevel||estimateOilLevel,snapshotVersion:2,...photoMeta(draft)};
  }
  function saveToDraftBox() {
    const stored=draftStorageSnapshot();
    if(!stored) return Promise.resolve();
    const version=++draftPersistVersion;
    draftWriteChain=draftWriteChain.catch(()=>{}).then(async()=>{
      if(version!==draftPersistVersion) return;
      try {await api('/api/drafts',{draft:stored}); if(version===draftPersistVersion) await loadDrafts();} catch {/* the preview still works without the draft box */}
    });
    return draftWriteChain;
  }
  function scheduleDraftPersist() {
    if(!draft || draft.editingId) return;
    if(draftPersistTimer) clearTimeout(draftPersistTimer);
    draftPersistTimer=setTimeout(()=>{draftPersistTimer=0;if(draft && !draft.editingId) saveToDraftBox();},350);
  }
  function flushDraftPersist() {
    if(!draft || draft.editingId) return;
    if(draftPersistTimer){clearTimeout(draftPersistTimer);draftPersistTimer=0;}
    saveToDraftBox();
  }
  function cancelDraftPersistence() {
    if(draftPersistTimer){clearTimeout(draftPersistTimer);draftPersistTimer=0;}
    draftPersistVersion+=1;
  }
  async function dropDraft(id) {
    if (!id) return;
    const version=++draftPersistVersion;
    draftWriteChain=draftWriteChain.catch(()=>{}).then(async()=>{
      try {await api(`/api/drafts/${encodeURIComponent(id)}`,undefined,'DELETE');} catch {}
      if(version===draftPersistVersion) await loadDrafts();
    });
    await draftWriteChain;
  }
  function adoptSavedMealDate(savedDate) {
    activeDate=savedDate;
    const input=$('#active-date'); if(input) input.value=savedDate;
    if(typeof syncActiveDateLabel==='function') syncActiveDateLabel();
  }
  async function syncAfterMealSaved(savedDate) {
    adoptSavedMealDate(savedDate);
    await loadState({quiet:true});
    if (window.QH && QH.bus && QH.EVENTS) QH.bus.emit(QH.EVENTS.DIET_SAVED, {date: savedDate});
  }
  /** Meal drafts only hand the sentence to the existing estimate form; no record is written. */
  function openMealDraft(draft) {
    const payload = draft && draft.payload || {};
    const text = String(payload.text || '').trim();
    if (!text) {notice('这条记录没有可带入的描述。', true); return;}
    if (validDate(draft.date)) setActiveDate(draft.date);
    switchTab('records', true);
    if (typeof switchRecordPanel === 'function') switchRecordPanel('food');
    const form = $('#estimate-form'), field = $('#meal-text');
    if (!form || !field) {notice('餐食表单没有加载，请回到记录页重试。', true); return;}
    if (validDate(draft.date)) form.elements.date.value = draft.date;
    const slot = ['breakfast', 'lunch', 'dinner', 'snack'].includes(payload.mealType) ? payload.mealType : '';
    if (slot) form.elements.mealType.value = slot;
    field.value = text;
    field.dispatchEvent(new Event('input', {bubbles: true}));
    notice('已带入餐食描述；生成估算预览并确认后才会保存。');
    revealField('meal-text', {focus: false, block: 'start'});
  }
  // 快速记录弹窗在 45 的模块装配期就要用它渲染餐次按钮；定义必须早于 45 安装函数执行（72 归档后加载已太晚）。
  const QUICK_MEAL_TYPES = [['breakfast', '早餐'], ['lunch', '午餐'], ['dinner', '晚餐'], ['snack', '加餐']];
  function installQuickRecordControls() {
    const heading = $('.energy-card .card-heading');
    if (heading && !$('#quick-record')) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'text-button quick-record-link'; button.id = 'quick-record';
      button.innerHTML = '复制一餐';
      heading.appendChild(button);
      button.addEventListener('click', openQuickRecord);
    }
    if (!$('#quick-record-dialog')) {
      const root = document.createElement('div');
      root.className = 'app-dialog'; root.id = 'quick-record-dialog'; root.hidden = true;
      root.innerHTML = `<div class="app-dialog-panel app-dialog-panel--quick" role="dialog" aria-modal="true" aria-labelledby="quick-record-title"><h2 id="quick-record-title">快速记录</h2><form id="quick-record-form"><label>日期<input id="quick-record-date" type="date" required></label><div class="quick-type"><span class="quick-type-label">餐次</span><div class="quick-type-row" id="quick-record-type" role="radiogroup" aria-label="餐次">${QUICK_MEAL_TYPES.map(([value, label]) => `<button type="button" class="quick-type-chip" data-meal-type="${value}" role="radio" aria-checked="false">${label}</button>`).join('')}</div></div><div class="quick-source"><span class="quick-source-label">复制哪一餐</span><div class="quick-source-list" id="quick-record-source" role="radiogroup" aria-label="复制哪一餐"></div></div><label>份量比例<input id="quick-record-scale" type="number" min="0.1" max="10" step="0.1" value="1"></label><label>进餐时间<input id="quick-record-time" type="time" required></label><label>名称补充<span class="field-with-action"><input id="quick-record-text" maxlength="120" placeholder="可选，也可使用语音输入"><button type="button" class="mic-button" data-voice-target="quick" aria-label="用语音补充名称"><span class="mic-icon" aria-hidden="true">${uiIcon('mic')}</span></button></span></label><p class="form-feedback" id="quick-record-feedback" role="status" aria-live="polite"></p><div class="app-dialog-actions"><button type="button" class="button subtle" id="quick-record-cancel">取消</button><button type="submit" class="button primary">保存</button></div></form></div>`;
      document.body.appendChild(root);
      $('#quick-record-cancel').addEventListener('click', () => closeQuickRecord());
      root.addEventListener('click', event => {if (event.target === root) closeQuickRecord();});
      // Esc 关闭并归还焦点：弹窗打开后没有出口是触屏用户最常踩的坑之一。
      root.addEventListener('keydown', event => {
        if (event.key === 'Escape') {event.preventDefault(); closeQuickRecord();}
      });
      $('#quick-record-type').addEventListener('click', event => {
        const chip = event.target.closest('[data-meal-type]');
        if (chip) setQuickRecordType(chip.dataset.mealType);
      });
      $('#quick-record-form').addEventListener('submit', submitQuickRecord);
    }
  }
  function openQuickRecord(preferredId) {
    const root = $('#quick-record-dialog'), select = $('#quick-record-source'), feedback = $('#quick-record-feedback');
    const preferredKey = typeof preferredId === 'string' ? preferredId : '';
    // 同一天可能有多餐：先按日期倒序，再按进餐时间倒序，否则同日的先后取决于存储顺序。
    const mealOrder = (meal) => String(meal.date || '') + ' ' + String(meal.mealTime || '');
    // 收藏的餐食优先出现在「复制哪一餐」里，再补最近 12 餐；同一条只出现一次。
    const favorites = state.meals.filter(meal => meal && meal.favorite === true)
      .sort((a, b) => mealOrder(b).localeCompare(mealOrder(a)));
    const recent = state.meals.slice().sort((a, b) => mealOrder(b).localeCompare(mealOrder(a))).slice(0, 12);
    const merged = [], seen = new Set();
    const preferred = preferredKey ? state.meals.find(meal => meal && String(meal.id ?? '') === preferredKey) : null;
    for (const meal of [preferred, ...favorites, ...recent].filter(Boolean)) {
      const key = meal.id ?? `${meal.date}|${meal.mealTime}|${meal.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(meal);
      if (merged.length >= 12) break;
    }
    quickRecordSources = merged;
    // 还没有任何历史餐食时，这个弹窗没有任何可复制的对象：直接带去「记一餐」，
    // 不要留一个点保存只会报「请选择要复制的餐食」的死路。
    if (!merged.length) {
      root.hidden = true;
      switchTab('records', true);
      setTimeout(() => {
        const field = $('#meal-text');
        if (!field) return;
        field.scrollIntoView({block: 'center', behavior: 'smooth'});
        field.focus({preventScroll: true});
      }, 60);
      notice('先记一餐，之后就能在这里快速复制。');
      return;
    }
    const quickTypeLabel = {breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '加餐'};
    const quickShortName = (meal) => {
      const raw = stripQuickTag(String(meal.name || '未命名餐食')).replace(/\s+/g, ' ').trim() || '未命名餐食';
      return raw.length > 14 ? raw.slice(0, 14) + '…' : raw;
    };
    quickRecordSelected = preferred ? Math.max(0, merged.findIndex(meal => String(meal.id ?? '') === preferredKey)) : 0;
    // 原生 <select> 在这个弹层里选择体验不稳定，改成弹窗内的单选列表：点一行即选中。
    select.innerHTML = quickRecordSources.length
      ? quickRecordSources.map((meal, index) => {
        const kcal = Math.round(Number(meal.calories ?? meal.totals?.calories ?? 0)) || 0;
        return `<button type="button" class="quick-source-item${index === quickRecordSelected ? ' is-selected' : ''}" data-index="${index}" role="radio" aria-checked="${index === quickRecordSelected}">`
          + `<span class="quick-source-meta">${esc(meal.date || '')} ${esc(quickTypeLabel[meal.mealType] || '')}${meal.favorite === true ? ' · 收藏' : ''}</span>`
          + `<span class="quick-source-name">${esc(quickShortName(meal))}</span>`
          + (kcal ? `<span class="quick-source-kcal">${kcal} kcal</span>` : '')
          + '</button>';
      }).join('')
      : '<p class="quick-source-empty">先记录一餐后，就可以在这里快速复制。</p>';
    if (!select.dataset.bound) {
      select.dataset.bound = '1';
      select.addEventListener('click', event => {
        const item = event.target.closest('.quick-source-item');
        if (!item) return;
        quickRecordSelected = Number(item.dataset.index) || 0;
        select.querySelectorAll('.quick-source-item').forEach(node => {
          const on = node === item;
          node.classList.toggle('is-selected', on);
          node.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      });
    }
    $('#quick-record-date').value = activeDate;
    const quickTime = $('#quick-record-time'); if (quickTime) quickTime.value = nowClock();
    setQuickRecordType(preferred && preferred.mealType ? preferred.mealType : defaultMealTypeFor(nowClock()));
    $('#quick-record-scale').value = '1';
    $('#quick-record-text').value = '';
    feedback.textContent = quickRecordSources.length ? '' : '先记录一餐后，就可以在这里快速复制。';
    root.hidden = false;
    quickRecordOpener = document.activeElement;
    // 打开时把焦点移进弹窗本体：键盘用户不必再 Tab 一遍页面才能到表单。
    const panel = root.querySelector('.app-dialog-panel');
    if (panel) {panel.tabIndex = -1; panel.focus({preventScroll: true});}
    // 打开时回到顶部并收起键盘：否则表单会停在「份量比例」，日期与餐次被滚出视野。
    if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
    const quickForm = $('#quick-record-form');
    if (quickForm) quickForm.scrollTop = 0;
  }
  async function submitQuickRecord(event) {
    event.preventDefault();
    const root = $('#quick-record-dialog'), feedback = $('#quick-record-feedback');
    const source = quickRecordSources[quickRecordSelected];
    if (!source) {feedback.textContent = '请选择要复制的餐食。'; return;}
    const factor = number($('#quick-record-scale').value);
    if (factor === null || factor < .1 || factor > 10) {feedback.textContent = '份量比例要在 0.1 到 10 之间。'; return;}
    // 名称不再补「（快速记录）」：餐食行本来就有「复制」标签，补了会随复制层层叠加。
    const name = $('#quick-record-text').value.trim() || stripQuickTag(source.name) || '未命名餐食';
    const quickTime = clockPattern.test($('#quick-record-time').value) ? $('#quick-record-time').value : nowClock();
    const savedDate=$('#quick-record-date').value;
    const payload=buildPortionedMeal(source,factor,{date:savedDate,mealType:quickRecordType,mealTime:quickTime,mealTimeSource:'manual',name,source:'quick-copy'});
    if(!payload){feedback.textContent='份量比例要在 0.1 到 10 之间。';return;}
    const button = $('button[type="submit"]', event.currentTarget);
    button.disabled = true;
    try {
      await api('/api/meals', payload);
      closeQuickRecord();
      try {await syncAfterMealSaved(savedDate);}
      catch {notice('快速记录已保存，但刷新失败。请重新加载检查记录，不要再次保存。', true);return;}
      notice('快速记录已保存。');
    } catch (error) {feedback.textContent = error.message;}
    finally {button.disabled = false;}
  }
  async function maybeOfferTargetAdjustment() {
    if (!loaded || activeDate !== localDate() || state?.temporaryTargets?.status === 'active') return;
    const meals = state.meals.filter(meal => meal.date === activeDate), totals = totalsFor(meals);
    // 以今日生效区间（目标预设算出的上限）为基准：档案里的 calorieTarget 可能还是旧目标。
    const p = effectiveProfileForDate(activeDate);
    const target = number(p.calorieTarget), fatMin = number(p.fatMin), fatMax = number(p.fatMax);
    if (!meals.length || totals.calories === null || target === null || fatMin === null || fatMax === null) return;
    const threshold = target + Math.max(50, target * .05);
    if (totals.calories <= threshold) return;
    const promptKey = `qingheng.target-adjustment.${activeDate}`;
    try {if (localStorage.getItem(promptKey) === '1') return; localStorage.setItem(promptKey, '1');} catch {}
    // 下调公式放在 calc.js，与服务端的同一套规则对齐，并能被行为测试直接跑。
    const calc = window.QinghengCalc && typeof window.QinghengCalc.adjustedTargets === 'function'
      ? window.QinghengCalc.adjustedTargets(p) : null;
    const floor = p.sex === 'female' ? 1200 : 1500;
    const adjustedCalories = calc && calc.ok ? calc.calorieTarget
      : Math.max(floor, Math.round((target - Math.min(250, Math.max(100, target * .10))) / 50) * 50);
    const adjustedFatMax = calc && calc.ok && calc.fatMax !== null ? calc.fatMax
      : Math.max(fatMin, Math.round(fatMax * .90));
    const message = `今天已记录 ${fmt(totals.calories, 0)} kcal，超过目标约 ${fmt(totals.calories - target, 0)} kcal。是否仅在明天临时调整为热量 ${fmt(adjustedCalories, 0)} kcal、脂肪不超过 ${fmt(adjustedFatMax, 0)} g？原目标不会改变，明天结束后自动恢复。`;
    if (!await askConfirm(message, {title:'调整明日目标', ok:'调整明日'})) return;
    try {
      const saved = await api('/api/target-adjustment', {action:'adjust'});
      await loadState({quiet:true, offerTargetAdjustment:false});
      // 用服务端存下来的值回话：它可能因为已有生效目标而直接返回旧值，不能拿本地算式冒充。
      const temp = saved && saved.temporary ? saved.temporary : {calorieTarget: adjustedCalories, fatMax: adjustedFatMax};
      notice(`明日将临时使用 ${fmt(temp.calorieTarget, 0)} kcal 与脂肪上限 ${fmt(temp.fatMax, 0)} g；原目标已保留。`);
    } catch (error) {
      try {localStorage.removeItem(promptKey);} catch {}
      notice(error.message, true);
    }
  }
  // ---- Meals that carry no usable date ----------------------------------------------------------
  // They belong to no day, so they are invisible in every day view, in the advice and in the chat
  // context. Rather than guessing, the app says how many there are and asks for the date.
  function undatedMeals() {return (state.meals || []).filter(row => row && (row.needsDate === true || !validDate(row.date)));}
  function renderUndatedMeals() {
    const box = $('#undated-meals'); if (!box) return;
    const rows = undatedMeals();
    box.hidden = !rows.length;
    if (!rows.length) return;
    $('#undated-meals-text').textContent = `有 ${rows.length} 条餐食缺少日期，不会出现在任何一天或进入分析。请选择日期。`;
    const input = $('#undated-meals-date');
    if (input && !input.value) input.value = activeDate;
  }
  async function applyUndatedDate() {
    // 补日期是更新：先去掉首次确认用的幂等键，再走原有「只改日期」的写回。
    const rows = undatedMeals().map(({needsDate, estimateId, draftId, ...rest}) => ({...rest, needsDate})), input = $('#undated-meals-date'), value = input ? input.value : '';
    if (!rows.length) return;
    if (!validDate(value)) {notice('请先选择有效日期。', true); return;}
    const button = $('#undated-meals-apply');
    if (button) button.disabled = true;
    try {
      for (const row of rows) {const {needsDate, ...rest} = row; await api('/api/meals', {...rest, date:value});}
      await loadState({quiet:true});
      notice(`已把 ${rows.length} 条记录归入 ${value}。`);
    } catch (error) {notice(error.message, true);}
    finally {if (button) button.disabled = false;}
  }
  /** Five-metric check for the selected day, plus the single action to take. */
  function renderDailyCheck() {
    const box = $('#daily-check'), tag = $('#daily-check-tag');
    if (!box) return;
    const meals = (state.meals || []).filter(row => row && row.date === activeDate);
    const habit = habitRowFor(activeDate) || {};
    const profile = effectiveProfileForDate(activeDate);
    const range = intakeRangeForDate(activeDate);
    // 放松日是当日免除超标扣分的唯一依据：漏传它会让「本周 1/1 放松日」只在文案里存在。
    const relaxInfo = typeof relaxDayInfoFor === 'function' ? relaxDayInfoFor(activeDate) : {relax: false};
    const check = dailyCheck({meals, habit, range, relax: relaxInfo.relax === true,
      proteinMin: number(profile.proteinMin), proteinMax: number(profile.proteinMax),
      fatMin: number(profile.fatMin), fatMax: number(profile.fatMax)});
    if (tag) {
      tag.textContent = check.relax ? '放松日 · 本周 1/1' : range.unset ? '未测算' : check.score === null ? '待记录' : check.score + ' 分';
      tag.classList.toggle('is-relax', !!check.relax);
    }
    // 2026-11-22：四根竖条改成一行横向胶囊（名称 + 3px 细条），纵向占用约减一半。
    box.innerHTML = '<div class="check-caps" role="img" aria-label="今日体检四项完成度">' + check.items.map(item => {
      // 放松日只影响评分与结论，不影响「今天已经记了什么」：有数据的条仍按实际完成度点亮。
      const level = !item.evaluated ? 'idle' : item.ok || item.score >= 0.95 ? 'ok' : item.score >= 0.6 ? 'near' : 'off';
      const pct = level === 'idle' ? 0 : Math.max(6, Math.round(Math.max(0, Math.min(1, item.score ?? 0)) * 100));
      return `<div class="check-cap ${level}"><span class="check-cap-name">${esc(item.label)}</span>`
        + `<span class="check-cap-track"><span class="check-cap-fill" style="width:${pct}%"></span></span></div>`;
    }).join('') + '</div>'
      + '<div hidden>' + `<p class="check-verdict">${esc(check.verdict)}</p>` + '</div>';
    // 结论不再单独占一行：并进状态胶囊，和热量/宏量提示按优先级轮播。
    TODAY_SIGNALS.check = check.verdict || '';
    if (typeof renderTodayAction === 'function') renderTodayAction();
    // 首屏只有一条行动行（#today-action）；体检只报状态，不再各给一条「该做什么」。
    // 2026-11-24：删掉体检里那颗「补睡眠」快捷——睡眠在正下方的小习惯格里就是同一个跳转，
    // 同一屏两处入口属于重复；"睡眠未记" 已经由睡眠那根 0% 的胶囊说清。
    box.querySelectorAll('.check-fix').forEach(button => {
      button.dataset.goBound = '1';
      button.addEventListener('click', () => {
        if (button.dataset.focus) setTimeout(() => revealField(button.dataset.focus), 160);
      });
    });
  }
  /** The diet trend the page was missing: last 7 days of intake against that day's range. */
  function dietTrendCard() {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = 'diet-trend-card';
    card.innerHTML = '<div class="card-heading"><h2>饮食趋势</h2><span class="tag">近 7 天</span></div><p class="muted">每根条相对当天的目标区间；超出上限会标红。</p><div class="diet-bars"></div>';
    return card;
  }
  /**
   * Fills the card from whatever state is current. It used to be rendered once at boot, while state was
   * still an empty skeleton, so it always claimed "0/7 days" no matter how much was recorded.
   */
  function renderDietTrend() {
    const card = $('#diet-trend-card');
    if (!card) return;
    const days = [];
    for (let offset = 6; offset >= 0; offset--) days.push(shiftDate(activeDate, -offset));
    const rows = days.map(day => {
      const meals = (state.meals || []).filter(row => row.date === day);
      const totals = totalsFor(meals);
      const range = intakeRangeForDate(day);
      const kcal = Math.round(totals.calories ?? 0);
      const recorded = meals.length > 0;
      // 未测算时没有真实区间：条形只表达「记了多少」，不画目标带、不做达标判断。
      const unset = !!range.unset;
      const scaleMax = Math.max((unset ? Math.max(kcal, 1) : range.max) * 1.08, 1);
      const percent = !recorded ? 0 : unset ? 100 : Math.max(4, Math.min(100, Math.round((kcal / scaleMax) * 100)));
      const bandLeft = unset ? 0 : Math.max(0, Math.min(100, (range.min / scaleMax) * 100));
      const bandWidth = unset ? 0 : Math.max(2, Math.min(100 - bandLeft, ((range.max - range.min) / scaleMax) * 100));
      const stateKey = unset ? 'empty' : !recorded ? 'empty' : kcal > range.max ? 'over' : kcal < range.min ? 'low' : 'in';
      // Inside the range stays green; below turns amber, above turns red as it passes the cap.
      const barColor = recorded && !unset ? dietBarColor(kcal, range.min, range.max) : 'transparent';
      const label = unset
        ? (recorded ? `${kcal} kcal，目标未测算` : '未记录，目标未测算')
        : recorded
        ? `${kcal} kcal，占上限 ${percent}%，目标区间 ${range.min}~${range.max} kcal（${{in: '区间内', low: '不足', over: '超上限'}[stateKey]}）`
        : `未记录，目标 ${range.min}~${range.max} kcal`;
      return `<div class="diet-day"><span class="diet-day-label">${day.slice(5)}</span><span class="diet-bar" role="img" aria-label="${label}"><span class="diet-band" style="left:${bandLeft.toFixed(1)}%;width:${bandWidth.toFixed(1)}%"></span><i class="${stateKey}" style="width:${percent}%;background:${barColor}"></i></span><span class="diet-day-value">${recorded ? `${kcal} kcal` : '—'}</span></div>`;
    }).join('');
    const logged = days.filter(day => (state.meals || []).some(row => row.date === day)).length;
    const audit = dietAudit(days);
    const profileForAudit = effectiveProfileForDate(activeDate);
    const proteinTarget = number(profileForAudit.proteinMin);
    const fatTarget = number(profileForAudit.fatMax);
    const auditLines = [];
    if (audit.days) {
      auditLines.push('记录 ' + audit.days + '/7 天 · ' + audit.meals + ' 餐');
      auditLines.push(audit.mismatched
        ? audit.mismatched + ' 餐的热量与三大营养素对不上（最大差 ' + audit.worstGap + ' kcal），已按 4/4/9 校正'
        : '所有餐次的热量与 4/4/9 推算一致');
      if (audit.biased) {
        auditLines.push('7 天合计热量 ' + audit.totalStated + ' · 宏量推算 ' + audit.totalMacro + '（差 ' + (audit.totalGap > 0 ? '+' : '') + audit.totalGap + ' kcal，' + (audit.gapPercent > 0 ? '+' : '') + audit.gapPercent + '%）→ 热量被系统性' + (audit.totalGap > 0 ? '高估' : '低估') + '，以宏量为准');
      } else {
        auditLines.push('7 天合计热量与宏量推算相差 ' + (audit.totalGap > 0 ? '+' : '') + audit.totalGap + ' kcal，在容差内');
      }
      auditLines.push('日均 蛋白 ' + audit.avg.protein + (proteinTarget ? ' / 目标 ' + proteinTarget : '') + ' g · 脂肪 ' + audit.avg.fat + (fatTarget ? ' / 上限 ' + Math.round(fatTarget) : '') + ' g · 碳水 ' + audit.avg.carbs + ' g');
    } else {
      auditLines.push('这 7 天还没有记录，先记一餐再看检查结果');
    }
    card.innerHTML = `<div class="diet-audit">${auditLines.map(line => '<p>' + esc(line) + '</p>').join('')}</div>` + `<div class="card-heading"><h2>饮食趋势</h2><span class="tag">近 7 天 · 有记录 ${logged}/7</span></div>`
      + `<p class="muted">条形长度 = 占当天目标上限的百分比 · 浅绿带 = 当天目标区间 · <span class="diet-key in">区间内</span> <span class="diet-key low">不足</span> <span class="diet-key over">超上限</span></p>`
      + `<div class="diet-bars">${rows}</div>`;
  }
  function renderWeeklyReview() {
    const body = $('#weekly-review-body'), range = $('#weekly-review-range');
    if (!body) return;
    const weekEnd = completedWeekEnd(activeDate);
    const weekStart = shiftDate(weekEnd, -6);
    const previousEnd = shiftDate(weekEnd, -7);
    const previousStart = shiftDate(weekEnd, -13);
    const currentDays = [], previousDays = [];
    for (let offset = 0; offset < 7; offset++) currentDays.push(weeklyDaySummary(shiftDate(weekStart, offset)));
    for (let offset = 0; offset < 7; offset++) previousDays.push(weeklyDaySummary(shiftDate(previousStart, offset)));
    const data = buildWeeklyReview({weekStart, weekEnd, currentDays, previousDays, trainingEnabled: trainingEnabled()});
    if (range) range.textContent = data.rangeLabel || '—';
    if (!data.enough) {
      body.innerHTML = '<p class="muted">这一周记录不足，暂时不能比较。</p><p class="fine-print">' + esc(data.action) + '</p>';
      return;
    }
    const weightText = data.weight.currentMean === null ? '—' : fmt(data.weight.currentMean) + ' kg';
    const compareText = data.weight.comparable
      ? `较前一周 ${data.weight.delta >= 0 ? '+' : ''}${fmt(data.weight.delta)} kg`
      : data.weight.currentCount < 2 ? '称重不足两次' : '前一周数据不足';
    const training = data.training
      ? `<div class="weekly-review-metric"><small>训练</small><strong>${data.training.days} <span>天</span></strong><span>按实际动作计</span></div>`
      : '';
    const targetText = data.targetKnownDays
      ? `有 ${data.targetKnownDays} 天能核对热量，其中 ${data.targetDays} 天在区间内`
      : '目标尚未测算';
    body.innerHTML = `<div class="weekly-review-grid${data.training ? '' : ' two'}">`
      + `<div class="weekly-review-metric"><small>体重周均值</small><strong>${weightText}</strong><span>${compareText}</span></div>`
      + `<div class="weekly-review-metric"><small>餐食记录</small><strong>${data.mealDays} <span>天</span></strong><span>有记录才计数</span></div>`
      + training
      + `</div><p class="fine-print">${targetText}；未记录不代表没做。</p><p class="weekly-review-action">${esc(data.action)}</p>`;
  }
  function renderMealWindow() {
    const spec = readMealWindow();
    const lunch = $('#meal-window-lunch'), dinner = $('#meal-window-dinner'), snack = $('#meal-window-snack');
    if (lunch) lunch.value = spec.lunchFrom;
    if (dinner) dinner.value = spec.dinnerFrom;
    if (snack) snack.value = spec.snackFrom;
    const summary = $('#meal-window-summary');
    if (summary) summary.textContent = mealWindowSummaryText(spec);
    const tag = $('#meal-window-tag');
    if (tag) tag.textContent = `现在默认${MEAL_TYPE_LABEL[defaultMealTypeFor(nowClock())] || '加餐'}`;
    const hubSummary = $('#hub-summary-appearance');
    if (hubSummary) hubSummary.textContent = `默认餐次 ${spec.lunchFrom} / ${spec.dinnerFrom} / ${spec.snackFrom}`;
  }
  function installMealWindow() {
    const card = $('#meal-window-card');
    if (!card || card.dataset.bound) return;
    card.dataset.bound = '1';
    renderMealWindow();
    $('#meal-window-save').addEventListener('click', () => {
      const feedback = $('#meal-window-feedback');
      const lunch = $('#meal-window-lunch').value, dinner = $('#meal-window-dinner').value, snack = $('#meal-window-snack').value;
      if (!clockPattern.test(lunch) || !clockPattern.test(dinner) || !clockPattern.test(snack)) {feedback.textContent = '请填写 24 小时制的时间。'; return;}
      if (!(lunch < dinner && dinner < snack)) {feedback.textContent = '午餐起、晚餐起、加餐起要依次更晚。'; return;}
      feedback.textContent = '';
      saveMealWindow({lunchFrom:lunch, dinnerFrom:dinner, snackFrom:snack});
      renderMealWindow();
      applyMealTypeDefault();
      notice('默认餐次已更新。');
    });
    $('#meal-window-reset').addEventListener('click', () => {
      saveMealWindow(DEFAULT_MEAL_WINDOW);
      renderMealWindow();
      applyMealTypeDefault();
      $('#meal-window-feedback').textContent = '';
      notice('已恢复 11:20 / 16:30 / 22:00。');
    });
    $('#estimate-form select[name="mealType"]')?.addEventListener('change', () => {mealTypeTouched = true;});
    applyMealTypeDefault();
  }
  /**
   * 拍照与相册收进一个入口：页面只占一行，选择放进底部弹层。
   * 弹层里的「拍照」「从相册选」是 <label for>，由浏览器原生打开文件选择器；
   * 这里不给 label 绑 input.click()（会弹两次），只负责开合、焦点与键盘。
   */
  function installDietModule() {
    const root = document.body;
    if (!root || root.dataset.dietWired === '1') return;
    root.dataset.dietWired = '1';
    installDietEstimateForm();
    bindMealRowActions();
    installDietCalibrate();
    installFoodLookup();
    installQuickRecordControls();
    installMealWindow();
    installPhotoEntry();
  }

  // 公开契约：只登记调用方真正需要的读接口与渲染/入口函数；数据一律走查询函数返回快照。
  QH.define('diet', {
    totalsFor, intakeRangeForDate, effectiveProfileForDate, dailyCheck, relaxDayInfoFor,
    renderDailyCheck, renderDietTrend, openQuickRecord
  });
  function mealWindowSummaryText(spec) {
    return `早于 ${spec.lunchFrom} 记早餐，${spec.lunchFrom} 起记午餐，${spec.dinnerFrom} 起记晚餐，${spec.snackFrom} 起记加餐。`;
  }

  /** The estimate form starts on the slot the clock implies, unless the user already picked one. */
  function applyMealTypeDefault() {
    const form = $('#estimate-form');
    if (!form || mealTypeTouched) return;
    const select = form.querySelector('select[name="mealType"]');
    if (select) select.value = defaultMealTypeFor(nowClock());
  }
  /* 46-diet-history（40-49 饮食层）
   * 契约：只负责餐食历史/今日时间线/常吃的一餐的展示与展开交互，不写餐食数据、不改估算或草稿。
   * 由 45-diet-ui 拆出（2026-12-16 P1）；保留旧全局函数名与动态内容转义，
   * 并注册 QH 模块 dietHistory 供其他模块调用渲染入口。
   */
  /** Row markup for one meal; split out so day-grouped lists can reuse it. */
  function mealRowsHtml(meals, showDate) {
    return meals.map(meal => {
      const type = esc(mealNames[meal.mealType] || meal.mealType || '餐食');
      const clock = clockPattern.test(String(meal.mealTime||'')) ? esc(meal.mealTime) : '';
      const source = ({manual:'手动',local:'本地估算',api:'联网估算','quick-copy':'复制','import':'导入'})[meal.source] || '';
      const itemCount = Array.isArray(meal.items) ? meal.items.length : 0;
      const photo = meal.photoTakenAt ? '有照片' : '';
      const oil = oilLabel(meal);
      const metaBits = [type, showDate ? esc(meal.date) : '', clock, source ? esc(source) : '', photo].filter(Boolean);
      return `<div class="meal-row list-row meal-entry" role="listitem" data-long-press="meal:${esc(meal.id ?? '')}"><div class="row-body meal-entry-body">`
        + `<div class="meal-entry-top"><div class="meal-entry-main"><div class="row-head meal-entry-title"><strong>${esc(stripQuickTag(meal.name) || '未命名餐食')}</strong>`
        + `${meal.favorite === true ? `<span class="fav-badge" aria-label="已收藏"><span class="inline-icon" aria-hidden="true">${SVG_ICONS['icon-bookmark.svg']}</span></span>` : ''}`
        + `</div><div class="meal-entry-meta">${metaBits.map(bit => `<span>${bit}</span>`).join('')}</div></div>`
        + `<span class="row-kcal">${fmt(meal.calories,0)} <small>kcal</small></span></div>`
        + `<div class="meal-entry-facts"><div class="meal-numbers" aria-label="营养数值"><span><small>蛋白</small><b>${fmt(meal.protein)} g</b></span><span><small>脂肪</small><b>${fmt(meal.fat)} g</b></span><span><small>碳水</small><b>${fmt(meal.carbs)} g</b></span></div>`
        + `${meal.id !== undefined ? `<span class="row-actions"><button type="button" class="icon-button row-edit" data-edit-meal="${esc(meal.id)}" aria-label="编辑${esc(meal.name || '餐食')}">${uiIcon('edit')}</button><button type="button" class="icon-button danger row-delete" data-delete-meal="${esc(meal.id)}" aria-label="删除${esc(meal.name || '餐食')}" title="删除这条餐食"><span class="inline-icon" aria-hidden="true">${SVG_ICONS['icon-trash.svg']}</span></button></span>` : ''}</div>`
        + `${itemCount || oil ? `<div class="meal-items-wrap meal-entry-more">`
          + `${itemCount ? `<button type="button" class="meal-items-toggle" data-meal-items="${esc(meal.id ?? '')}" data-meal-count="${itemCount}" aria-expanded="false">共 ${itemCount} 项 · 查看每项热量</button>` : ''}`
          + `${oil ? `<span class="meal-entry-oil">${oil}</span>` : ''}`
          + `${itemCount ? `<div class="meal-items" hidden>${[...meal.items].sort((a, b) => (number(b.calories) ?? 0) - (number(a.calories) ?? 0)).map(item => `<div class="meal-item"><span>${esc(item.name || '未命名')}</span><b>${number(item.grams) !== null ? `${fmt(item.grams, 0)} g · ` : ''}${fmt(number(item.calories) ?? 0, 0)} kcal</b></div>`).join('')}</div>` : ''}`
          + `</div>` : ''}</div></div>`;
    }).join('');
  }
  /**
   * 今日记录从「一长串行」改成「按餐次折叠」：每格只占一行摘要（餐次 · 餐数 · kcal），
   * 展开才出逐餐明细。
   * 2026-11-23（四模块之二轮）：默认全部收起——首页先给「今天吃了什么」的轮廓，
   * 只有「一格一餐」这种收起来没有收益的情况才默认展开；用户点过哪格仍按本机记录。
   */
  function renderTodayTimeline(container, meals) {
    if (!container) return;
    // 只列餐食。睡眠/体重/训练曾经被当成「事件」塞在末尾，看起来像误记进今日记录；
    // 它们在「今日三样」的摘要和「身体近况」里各自有位置，这里不再重复。
    $('#today-record-count').textContent = meals.length ? `${meals.length} 餐` : '暂无';
    if (!meals.length) {
      container.innerHTML = stateBlock({kind: 'empty', title: '今天还没有记录', body: '记一餐，时间轴就会出现在这里；上方「记一餐」直接开始。'});
      return;
    }
    const slotTypeOf = meal => {
      if (MEAL_SLOT_ORDER.includes(meal.mealType)) return meal.mealType;
      const time = String(meal.mealTime || '');
      return clockPattern.test(time) ? defaultMealTypeFor(time) : 'untimed';
    };
    const groups = new Map();
    meals.forEach((meal, index) => {
      const key = slotTypeOf(meal);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({meal, index});
    });
    const order = [...MEAL_SLOT_ORDER, 'untimed'].filter(key => groups.has(key));
    container.innerHTML = order.map(key => {
      const list = groups.get(key);
      const kcal = Math.round(totalsFor(list.map(entry => entry.meal)).calories ?? 0);
      const label = MEAL_TYPE_LABEL[key] || '未标餐次';
      // 收起是默认；只有「这一格本来就只有一餐」时不折——折了也省不出高度，还多一次点击。
      const open = mealSlotOpen.has(key) ? mealSlotOpen.get(key) : (order.length === 1 && list.length === 1);
      const rows = list
        .sort((a, b) => {
          const ta = clockPattern.test(String(a.meal.mealTime || '')) ? String(a.meal.mealTime) : '';
          const tb = clockPattern.test(String(b.meal.mealTime || '')) ? String(b.meal.mealTime) : '';
          return (ta && tb ? ta.localeCompare(tb) : 0) || a.index - b.index;
        })
        .map(entry => entry.meal)
        .map(meal => mealRowsHtml([meal], false))
        .join('');
      return `<div class="meal-slot${open ? ' is-open' : ''}" data-meal-slot="${key}">`
        + `<button type="button" class="meal-slot-head" aria-expanded="${open}" aria-controls="today-slot-${key}">`
        + `<span class="meal-slot-name">${label}</span>`
        + `<span class="meal-slot-meta">${list.length} 餐 · ${fmt(kcal, 0)} kcal</span>`
        + `<span class="meal-slot-caret" aria-hidden="true"></span>`
        + `</button>`
        + `<div class="meal-slot-body" id="today-slot-${key}" role="list"${open ? '' : ' hidden'}>${rows}</div></div>`;
    }).join('');
    if (!container.dataset.slotWired) {
      container.dataset.slotWired = '1';
      container.addEventListener('click', event => {
        const head = event.target.closest?.('.meal-slot-head');
        if (!head) return;
        const slot = head.closest('.meal-slot');
        const body = slot?.querySelector('.meal-slot-body');
        if (!slot || !body) return;
        const open = head.getAttribute('aria-expanded') !== 'true';
        head.setAttribute('aria-expanded', String(open));
        slot.classList.toggle('is-open', open);
        body.hidden = !open;
        mealSlotOpen.set(slot.dataset.mealSlot, open);
      });
    }
  }
  function renderRecordMeals(rows, favoriteOnly = false) {
    const container = $('#record-meals');
    if (!container) return;
    if (!rows.length) { container.innerHTML = favoriteOnly
      ? stateBlock({kind: 'empty', title: '还没有收藏的餐食', body: '长按一条餐食 → 选择「收藏」，再点这里只看收藏。'})
      : stateBlock({kind: 'empty', title: '还没有餐食记录', body: '记下第一餐，从了解自己开始。'}); return; }
    const shown = recordMealsExpanded ? rows : rows.slice(0, RECORD_MEALS_COLLAPSED);
    const groups = new Map();
    for (const row of shown) {
      const day = String(row.date || '');
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(row);
    }
    const html = [...groups].map(([day, list]) => {
      const kcal = Math.round(totalsFor(list).calories ?? 0);
      return `<div class="meal-day"><div class="meal-day-head"><strong>${esc(mealDayLabel(day))}</strong><span>${list.length} 餐 · ${fmt(kcal, 0)} kcal</span></div>${mealRowsHtml(list, false)}</div>`;
    }).join('');
    const toggle = rows.length > RECORD_MEALS_COLLAPSED
      ? `<button type="button" class="button subtle" id="record-meals-toggle">${recordMealsExpanded ? '收起' : `显示全部 ${rows.length} 条`}</button>`
      : '';
    container.innerHTML = html + toggle;
    $('#record-meals-toggle')?.addEventListener('click', () => {recordMealsExpanded = !recordMealsExpanded; renderRecordMeals(rows);});
  }
  function renderMealMemory() {
    const box = $('#meal-memory');
    if (!box) return;
    const allRows = typeof buildMealMemory === 'function' ? buildMealMemory(state.meals, 3) : [];
    const hiddenKeys = typeof mealMemoryHiddenKeys === 'function' ? new Set(mealMemoryHiddenKeys()) : new Set();
    const rows = allRows.filter(row => !hiddenKeys.has(row.key));
    if (!rows.length && !hiddenKeys.size) {box.hidden = true; box.innerHTML = ''; return;}
    box.hidden = false;
    const typeLabel = {breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '加餐'};
    box.innerHTML = `<div class="meal-memory-head"><span>常吃的一餐</span><small>轻点带出最近一次 · 长按可隐藏</small>${hiddenKeys.size ? `<button type="button" class="text-button" id="meal-memory-restore">恢复已隐藏（${hiddenKeys.size}）</button>` : ''}</div><div class="meal-memory-row">`
      + rows.map(row => `<button type="button" class="meal-memory-card" data-meal-memory="${esc(row.id)}" data-long-press="meal-memory:${esc(encodeURIComponent(row.key))}" aria-label="再记一次${esc(row.name)}，${row.count}次记录；长按可隐藏">`
        + `<span class="meal-memory-name">${esc(row.name)}</span><span class="meal-memory-meta">${esc(typeLabel[row.mealType] || '')}${row.kcal !== null ? ' · ' + row.kcal + ' kcal' : ''}</span>`
        + `<span class="meal-memory-count">吃过 ${row.count} 次${row.protein !== null ? ' · 蛋白 ' + fmt(row.protein, row.protein % 1 ? 1 : 0) + ' g' : ''}</span></button>`).join('')
      + '</div>';
    if (!box.dataset.bound) {
      box.dataset.bound = '1';
      box.addEventListener('click', event => {
        if (event.target.closest('#meal-memory-restore')) {
          if (typeof clearHiddenMealMemory === 'function') clearHiddenMealMemory();
          renderMealMemory();
          notice('已恢复所有隐藏的常吃的一餐，饮食记录未受影响。');
          return;
        }
        const card = event.target.closest('[data-meal-memory]');
        if (card) openQuickRecord(card.dataset.mealMemory);
      });
    }
  }

  // 显式模块契约：四类只读渲染入口；内部仍复用既有领域统计/餐食记忆查询。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('dietHistory')) {
    QH.define('dietHistory', {
      mealRowsHtml,
      renderTodayTimeline,
      renderRecordMeals,
      renderMealMemory
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 饮食录入的 DOM 控件安装与事件绑定：从45-diet-ui纯搬家（2026-12-19工程债拆分）。

  // ---- vision-eval：仅识图预览餐的本机对照日志 ------------------------------------------------
  // 独立 localStorage 键（不进 state.json）、环形最多 300 条、只存摘要不存图片/base64；
  // 纯文字估算、手动记录、单项重算不进入。config_tag 是单一常量，改模型/提示/图片预算时同步改。
  const VISION_EVAL_KEY = 'qingheng.vision-eval.v1';
  const VISION_EVAL_LIMIT = 300;
  const VISION_EVAL_CONFIG_TAG = 'ds-flash-v13_area1.6M_low_json';
  let visionEvalPending = null, mealEvalImage = null, mealEvalImage2 = null;
  /** 上一次估算返回的菜品名：图片场景没有文字输入时，重试/复核用它检索相关锚点（P1-5）。 */
  let lastEstimateItemNames = [];
  function visionEvalRows() {
    try { const rows = JSON.parse(localStorage.getItem(VISION_EVAL_KEY) || '[]'); return Array.isArray(rows) ? rows : []; }
    catch { return []; }
  }
  function visionEvalPush(entry) {
    if (!entry || typeof entry !== 'object') return false;
    try {
      const rows = visionEvalRows();
      rows.push(entry);
      localStorage.setItem(VISION_EVAL_KEY, JSON.stringify(rows.length > VISION_EVAL_LIMIT ? rows.slice(rows.length - VISION_EVAL_LIMIT) : rows));
      return true;
    } catch { return false; }
  }
  function visionEvalSummary(snapshot, oilLevel) {
    const items = Array.isArray(snapshot && snapshot.items) ? snapshot.items : [];
    const totals = (snapshot && snapshot.totals) || {};
    const round1 = value => Number.isFinite(Number(value)) ? Math.round(Number(value) * 10) / 10 : 0;
    const totalGrams = items.reduce((sum, item) => sum + (Number.isFinite(Number(item && item.grams)) ? Number(item.grams) : 0), 0);
    return {
      kcal: round1(totals.calories),
      protein: round1(totals.protein),
      fat: round1(totals.fat),
      carbs: round1(totals.carbs),
      grams: round1(totalGrams),
      has_label: items.some(item => item && item.fromLabel === true),
      oil_level: String(oilLevel || 'normal'),
      items: items.map(item => ({
        name: String((item && item.name) || '').slice(0, 120),
        method: String((item && (item.method || item.oilMethod)) || '').slice(0, 24),
        g: round1(item && item.grams),
        label: item && item.fromLabel === true
      }))
    };
  }
  function visionEvalDiff(draftSummary, finalSummary) {
    const before = (draftSummary && Array.isArray(draftSummary.items)) ? draftSummary.items : [];
    const after = (finalSummary && Array.isArray(finalSummary.items)) ? finalSummary.items : [];
    let methodChanged = false, renamed = false;
    for (let i = 0; i < Math.min(before.length, after.length); i++) {
      if (String(before[i].method || '') !== String(after[i].method || '')) methodChanged = true;
      if (String(before[i].name || '') !== String(after[i].name || '')) renamed = true;
    }
    if (before.length !== after.length) {
      // 增删优先按同名项配对，剩下的项视为改名/替换。
      const pool = before.map(row => row.name);
      for (const row of after) { const hit = pool.indexOf(row.name); if (hit >= 0) pool.splice(hit, 1); else renamed = true; }
    }
    const metricPct = (key, signed = false) => {
      const d = Number(draftSummary && draftSummary[key]), f = Number(finalSummary && finalSummary[key]);
      if (!Number.isFinite(f) || f <= 0 || !Number.isFinite(d)) return null;
      const val = (signed ? (d - f) : Math.abs(d - f)) / f * 100;
      return Math.round(val * 100) / 100;
    };
    return {
      kcal_pct: metricPct('kcal', false),
      kcal_signed_pct: metricPct('kcal', true),
      fat_pct: metricPct('fat', false),
      fat_signed_pct: metricPct('fat', true),
      protein_pct: metricPct('protein', false),
      carbs_pct: metricPct('carbs', false),
      grams_pct: metricPct('grams', false),
      has_label: !!(draftSummary && draftSummary.has_label),
      method_changed: methodChanged,
      oil_level_changed: String((draftSummary && draftSummary.oil_level) || '') !== String((finalSummary && finalSummary.oil_level) || ''),
      renamed_or_swapped: renamed,
      added_or_removed: before.length !== after.length
    };
  }
  /** 样本类型（P0-1）：label=纯标签换算；combo=双图或标签+菜品混合；dish=普通菜品照。 */
  function visionSampleType(summary, imageCount) {
    const items = Array.isArray(summary && summary.items) ? summary.items : [];
    const labels = items.filter(item => item && item.label === true).length;
    const count = Math.max(1, Math.round(Number(imageCount) || 1));
    if (count >= 2) return 'combo';
    if (labels > 0 && labels === items.length) return 'label';
    if (labels > 0) return 'combo';
    return 'dish';
  }
  /** 预览生成时武装待记录上下文；draft 已在上游做纯数据摘要，之后不再引用任何表单节点。 */
  function visionEvalArm(info) {
    if (!info || !info.draft) { visionEvalPending = null; return false; }
    const imageCount = Math.max(1, Math.round(Number(info.image_meta && info.image_meta.count) || 1));
    visionEvalPending = {
      draft: JSON.parse(JSON.stringify(info.draft)),
      sample_type: visionSampleType(info.draft, imageCount),
      anchors_hit: Math.max(0, Math.round(Number(info.anchors_hit) || 0)),
      latency_ms: Number.isFinite(Number(info.latency_ms)) ? Math.max(0, Math.round(Number(info.latency_ms))) : 0,
      finish_reason: String(info.finish_reason || 'unknown').slice(0, 32),
      retried: info.retried === true,
      image_meta: {
        w: Math.max(0, Math.round(Number(info.image_meta && info.image_meta.w) || 0)),
        h: Math.max(0, Math.round(Number(info.image_meta && info.image_meta.h) || 0)),
        kb: Math.max(0, Math.round((Number(info.image_meta && info.image_meta.kb) || 0) * 10) / 10),
        count: imageCount
      },
      abandoned: false
    };
    return true;
  }
  function visionEvalRecordSaved(mealId, finalSummary) {
    const pending = visionEvalPending;
    if (!pending || pending.abandoned) return null;
    visionEvalPending = null;
    const final = JSON.parse(JSON.stringify(finalSummary));
    const entry = {ts: new Date().toISOString(), meal_id: String(mealId || ''), config_tag: VISION_EVAL_CONFIG_TAG,
      sample_type: pending.sample_type, anchors_hit: pending.anchors_hit,
      latency_ms: pending.latency_ms, finish_reason: pending.finish_reason, retried: pending.retried,
      image_meta: pending.image_meta, draft: pending.draft, final, diff: visionEvalDiff(pending.draft, final),
      saved_photo_file: '', undone: false};
    return visionEvalPush(entry) ? entry : null;
  }
  function visionEvalRecordAbandoned() {
    const pending = visionEvalPending;
    if (!pending || pending.abandoned) return null;
    visionEvalPending = null;
    // 放弃只记轻量一行，不携带 draft/final/items 等饮食细节。
    return visionEvalPush({ts: new Date().toISOString(), config_tag: VISION_EVAL_CONFIG_TAG, latency_ms: pending.latency_ms,
      finish_reason: pending.finish_reason, retried: pending.retried, image_meta: pending.image_meta, abandoned: true}) ? true : null;
  }
  function visionEvalMarkUndone(mealId) {
    const id = String(mealId || '');
    if (!id) return false;
    try {
      const rows = visionEvalRows();
      let changed = false;
      for (const row of rows) {
        if (row && row.abandoned !== true && String(row.meal_id || '') === id && row.undone !== true) { row.undone = true; changed = true; }
      }
      if (changed) localStorage.setItem(VISION_EVAL_KEY, JSON.stringify(rows));
      return changed;
    } catch { return false; }
  }
  function visionEvalExportText() {
    const rows = visionEvalRows();
    return rows.map(row => JSON.stringify(row)).join('\n') + (rows.length ? '\n' : '');
  }
  /** 只读图片尺寸与体积；任何失败都退回 0，不把 data URL 或 base64 写进日志。count 是本次随请求发送的张数。 */
  function visionEvalImageMeta(dataUrl, stored, count) {
    const base64 = String(dataUrl || '').split(',').pop() || '';
    const bytes = Number.isFinite(Number(stored && stored.bytes)) && Number(stored.bytes) > 0
      ? Number(stored.bytes) : Math.round(base64.length * 3 / 4);
    const meta = {w: Math.round(Number(stored && stored.w) || 0), h: Math.round(Number(stored && stored.h) || 0),
      kb: Math.round(bytes / 102.4) / 10, count: Math.max(1, Math.round(Number(count) || 1))};
    if (meta.w > 0 && meta.h > 0) return Promise.resolve(meta);
    return new Promise(resolve => {
      if (typeof Image !== 'function' || !/^data:image\//.test(String(dataUrl || ''))) { resolve(meta); return; }
      const img = new Image();
      const done = () => { if (img.naturalWidth > 0 && img.naturalHeight > 0) { meta.w = img.naturalWidth; meta.h = img.naturalHeight; } resolve(meta); };
      img.onload = done; img.onerror = () => resolve(meta);
      img.src = dataUrl;
      if (img.complete && img.naturalWidth > 0) done();
    });
  }

    function installPhotoEntry() {
    const open = $("#photo-add"), sheet = $("#photo-sheet");
    if (!open || !sheet || sheet.dataset.wired) return;
    sheet.dataset.wired = "1";
    const hide = restoreFocus => {
      sheet.hidden = true;
      open.setAttribute("aria-expanded", "false");
      if (restoreFocus) open.focus();
    };
    /** 主图已就绪时，同一个入口自动变成「加第 2 张」：是否多图完全由用户是否再传一张决定。 */
    function syncPhotoAddLabel() {
      const second = typeof imageData === 'string' && imageData.length > 0;
      const take = $("#photo-take"), pick = $("#photo-pick");
      if (take) take.setAttribute("for", second ? "meal-image2" : "meal-image");
      if (pick) pick.setAttribute("for", second ? "meal-gallery2" : "meal-gallery");
      const span = open.querySelector("span"), small = open.querySelector("small");
      if (span) span.textContent = second ? "添加第 2 张照片" : "添加照片";
      if (small) small.textContent = second ? "营养成分表 / 侧面 / 碗深" : "拍照或从相册选";
    }
    syncPhotoAddLabel();
    open.addEventListener("click", () => {
      syncPhotoAddLabel();
      sheet.hidden = false;
      open.setAttribute("aria-expanded", "true");
      const first = $("#photo-take");
      if (first) first.focus();
    });
    const close = $("#photo-close");
    if (close) close.addEventListener("click", () => hide(true));
    sheet.addEventListener("click", event => {
      if (event.target === sheet) hide(true);
      else if (event.target.closest(".sheet-option")) hide(false); // 选择器由 label 原生打开，这里只收起弹层
    });
    sheet.addEventListener("keydown", event => {
      if (event.key === "Escape") { hide(true); return; }
      const option = event.target.closest && event.target.closest(".sheet-option");
      if (option && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); option.click(); }
    });
  }


  /** 估算表单的顶层装配：重试按钮 / 提交 / 逐项重算 / 删除与编辑入口。1.5.42 Phase 2 从 70-rest 迁入。 */
  function installDietEstimateForm() {
    const estimateRetry=document.createElement('button');
    estimateRetry.id='estimate-retry';estimateRetry.type='button';estimateRetry.className='button subtle full-width';
    estimateRetry.textContent='重试估算';estimateRetry.hidden=true;
    $('#estimate-feedback').after(estimateRetry);
    estimateRetry.addEventListener('click',()=>$('#estimate-form').requestSubmit());
    $('#estimate-form').addEventListener('input',event=>{
      estimateRetry.hidden=true;
      if(!draft || draft.editingId || !event.target.closest('#estimate-preview') || event.target.closest('#estimate-items')) return;
      updatePreviewTotals();
      scheduleDraftPersist();
    });
    $('#estimate-form').addEventListener('change',event=>{
      if(!draft || draft.editingId || !event.target.closest('#estimate-preview')) return;
      updatePreviewTotals();
      scheduleDraftPersist();
    });
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden') flushDraftPersist();});
    window.addEventListener('pagehide',flushDraftPersist);
    $('#estimate-form').addEventListener('submit',async event=>{
      event.preventDefault();const form=event.currentTarget,button=$('button[type=submit]',form),message=$('#estimate-feedback');if(estimateBusy || savingDraft || !form.reportValidity())return;
      if(imageBusy){feedback(message,'图片仍在压缩，请稍等。',true);return;}
      if(!loaded || !settingsKnown){feedback(message,'设置还在读取，请稍后再试。',true);return;}
      if(imageData && (!state.settings.apiConfigured || !state.settings.visionEnabled || !state.settings.visionModel)){feedback(message,'拍照识别还没有开启：请到「我的 → AI 与提醒」打开图片识别。',true);return;}
      if(imageData && !externalConsent()){feedback(message,'照片识别需要先开启 AI 处理授权：请到「我的 → 数据与关于」开启。',true);return;}
      if(imageData && !navigator.onLine){feedback(message,'当前离线，照片无法识别；请移除照片，改用文字估算。',true);return;}
      const text=form.elements.text.value.trim();if(!text && !imageData){feedback(message,'请描述餐食或添加一张图片。',true);return;}
      if(draft && !await askConfirm('新估算会替换当前未保存的预览，继续吗？', {title:'替换预览'}))return;
      if(draft && typeof visionEvalRecordAbandoned === 'function') visionEvalRecordAbandoned();
      const submittedForm={elements:{date:{value:form.elements.date.value},mealType:{value:form.elements.mealType.value}},
        text, photo:photoMeta(imageData?mealPhotoMeta:null)};
      // Exact USDA/local entries can finish instantly and offline; unknown or estimated portions
      // still go through the existing model/local adapter, never through a second nutrition formula.
      if (!imageData) {
        const local = localFoodEstimate(text);
        if (local) {
          try {
            previewDraft(local, submittedForm);
            lastEstimateItemNames = (Array.isArray(local.items) ? local.items : []).map(item => String(item && item.name || '').trim()).filter(Boolean);
            feedback(message, '本地食品库已匹配；已按菜品/官方数据直算，请核对克重后确认。');
          } catch (error) { feedback(message, error.message, true); }
          return;
        }
      }
      estimateBusy=true;button.disabled=true;feedback(message,'');
      const requestStarted=Date.now();
      // 上一次失败后的再次提交按「复核/重试」下发 review:true，原生层直接走高档思考 + 8192。
      const review=form.dataset.estimateReview==='1';
      delete form.dataset.estimateReview;
      // P1-5：纯图片输入没有文字可检索锚点；重试/复核或替换预览时用上次识别的菜名补上相关锚点。
      const anchorText = text || ((review || (draft && imageData)) && lastEstimateItemNames.length ? lastEstimateItemNames.join(' ') : '');
      const payload={text,allowExternal:externalConsent() && navigator.onLine,anchors:anchorSummary(anchorText),preferences:readPreferences(),...(imageData?{image:imageData,...(imageData2?{image2:imageData2}:{})}:{}),...(review?{review:true}:{})};
      // Render the first useful frame before settings, transport, or model latency can delay it.
      const busy=$('#estimate-busy'),busyText=$('.inline-busy-text',busy);
      const retry=$('#estimate-retry');retry.hidden=true;
      busy.hidden=false;busy.classList.add('estimate-progress');
      let progressList=$('.estimate-progress-list',busy);
      if(!progressList){
        progressList=document.createElement('div');progressList.className='estimate-progress-list';
        for(let i=0;i<3;i++){
          const row=document.createElement('div');row.className='estimate-progress-row';
          const name=document.createElement('span');name.className='estimate-progress-name';
          const skeleton=document.createElement('span');skeleton.className='estimate-progress-skeleton';
          row.append(name,skeleton);progressList.appendChild(row);
        }
        busy.appendChild(progressList);
      }
      const paintProgress=(names,index)=>{
        const visible=Math.max(3,Math.min(names.length,4));
        while(progressList.children.length<visible){
          const row=document.createElement('div');row.className='estimate-progress-row';
          const name=document.createElement('span');name.className='estimate-progress-name';
          const skeleton=document.createElement('span');skeleton.className='estimate-progress-skeleton';
          row.append(name,skeleton);progressList.appendChild(row);
        }
        Array.from(progressList.children).forEach((row,i)=>{
          row.hidden=i>=visible;
          row.classList.toggle('is-active',i===index);
          $('.estimate-progress-name',row).textContent=names[i]||'';
        });
      };
      let progressNames=estimateInputNames(text);
      // 状态只写「正在 + 动词 + 名词」，不显示模型的信息流正文：用户要的是进度，不是推理草稿。
      const setBusyLine=()=>{
        busyText.textContent='正在分析食品营养…';
        paintProgress(progressNames,-1);
      };
      setBusyLine();
      let seen='';
      window.QinghengEstimateStream={
        onThink:()=>{ busyText.textContent='正在分析食品营养…'; },
        onDelta:chunk=>{
          seen+=String(chunk||'');
          const names=estimateStreamNames(seen);
          if(names.length>progressNames.length){
            progressNames=names;
            paintProgress(progressNames,-1);
            busyText.textContent='正在核算份量与热量…';
          }
        }
      };
      try {
        let data;
        try {data=await api('/api/estimate/stream',payload);}
        catch(streamError){data=await api('/api/estimate',{...payload,review:true});}
        const evalInfo=data && data.eval && typeof data.eval==='object' ? data.eval : null;
        if(data) delete data.eval;
        if(data && imageData) data.images = imageData2 ? 2 : 1;
        // 视觉识读走同一份契约：只用来统计被丢弃的异常项，不改变“先确认再保存”的流程。
        const vision = normaliseVision(data, 'meal');
        previewDraft(data,submittedForm);
        lastEstimateItemNames = (Array.isArray(data && data.items) ? data.items : []).map(item => String(item && item.name || '').trim()).filter(Boolean);
        // vision-eval：仅识图预览餐。此时 draft 已渲染成初始预览，立即深拷贝摘要并记住请求元信息；
        // 纯文字 / 本地演示 / 手动记录没有 eval 元信息，直接跳过，不产生任何日志。
        if (imageData && evalInfo && data && data.source === 'api') {
          try {
            const evalSnap=previewSnapshot();
            const imageMeta=await visionEvalImageMeta(imageData, mealEvalImage, imageData2 ? 2 : 1);
            const anchorsHit = Math.max(0, Number(typeof anchorsHitCount === 'function' ? anchorsHitCount() : 0) || 0);
            visionEvalArm({draft:visionEvalSummary(evalSnap, estimateOilLevel), latency_ms:Number(evalInfo.latency_ms) || (Date.now()-requestStarted),
              finish_reason:evalInfo.finish_reason || 'unknown', retried:evalInfo.retried === true || review, image_meta:imageMeta, anchors_hit:anchorsHit});
          } catch {}
        }
        feedback(message, vision.rejected.length
          ? `估算完成，有 ${vision.rejected.length} 项读数异常已跳过。请在下方修改并确认，才会保存。`
          : '估算完成。请在下方修改并确认，才会保存。');
      }
      catch(error){form.dataset.estimateReview='1';feedback(message,error.message,true);retry.hidden=false;}
      finally{window.QinghengEstimateStream=null;busy.hidden=true;busy.classList.remove('estimate-progress');estimateBusy=false;button.disabled=false;}
    });
    $('#estimate-items').addEventListener('input',event=>{
      const input=event.target.closest('[data-item-field]');if(!input)return;
      if(input.dataset.itemField==='grams'){const grams=number(input.value);if(grams>0)scaleEstimateItem(input.closest('.estimate-item'),grams);}
      updatePreviewTotals();
      scheduleDraftPersist();
    });
    $('#estimate-oil-level')?.addEventListener('click', event => {
      const button = event.target.closest('[data-oil-level]');
      if (!button) return;
      event.preventDefault();
      if (typeof setOilLevel === 'function') setOilLevel(button.dataset.oilLevel);
    });
    $('#estimate-items').addEventListener('click',event=>{
      const chip=event.target.closest('[data-portion-g]');
      if(chip && !savingDraft){
        // 份量三档快捷键：改克重并按 baseGrams 比例缩放本行营养，与手填克重同一条路径。
        const row=chip.closest('.estimate-item'),grams=number(chip.dataset.portionG),input=$('[data-item-field="grams"]',row);
        if(row && input && grams>0){input.value=grams;scaleEstimateItem(row,grams);updatePreviewTotals();scheduleDraftPersist();}
        return;
      }
      const remember=event.target.closest('.remember-item');
      if(remember && !savingDraft){
        // 一键沉淀：把当前行（按营养表改准后的数值）存进本地确认锚点，下次估算同名菜优先沿用。
        const row=remember.closest('.estimate-item');
        const item={name:$('[data-item-field="name"]',row)?.value,grams:$('[data-item-field="grams"]',row)?.value,
          calories:$('[data-item-field="calories"]',row)?.value,protein:$('[data-item-field="protein"]',row)?.value,
          fat:$('[data-item-field="fat"]',row)?.value,carbs:$('[data-item-field="carbs"]',row)?.value,
          method:String(row.dataset.method||'')};
        feedback($('#preview-feedback'),rememberFoodAnchor(item)
          ?`已记住「${String(item.name||'').trim().slice(0,20)}」；下次估算同名菜会优先沿用这些数值。`
          :'这道菜还缺名称或克重，填好后再记。',!(item.name||'').trim()||!((number(item.grams)||0)>0));
        return;
      }
      const toggle=event.target.closest('[data-item-toggle]');
      if(toggle && !savingDraft){
        const row=toggle.closest('.estimate-item'),editor=$('.estimate-item-editor',row),open=row.dataset.expanded!=='1';
        row.dataset.expanded=open?'1':'0';
        if(editor)editor.hidden=!open;
        refreshEstimateItemSummaries();
        return;
      }
      const recalc=event.target.closest('.recalc-item');
      if(recalc && !savingDraft){openItemRecalc(recalc.closest('.estimate-item'));return;}
      const button=event.target.closest('.remove-item');
      if(button && !savingDraft){const holder=button.closest('.estimate-item');const index=$$('.estimate-item').indexOf(holder);holder.remove();if(index>=0)estimateRawItems.splice(index,1);updatePreviewTotals();scheduleDraftPersist();}
    });
    $('#estimate-items').addEventListener('change',event=>{
      const select=event.target.closest('[data-item-method]');
      if(select && !savingDraft) setEstimateItemMethod(select.closest('.estimate-item'),select.value);
    });
    $('#item-recalc-cancel').addEventListener('click',closeItemRecalc);
    $('#item-recalc-dialog').addEventListener('click',event=>{if(event.target.id==='item-recalc-dialog')closeItemRecalc();});
    $('#item-recalc-form').addEventListener('submit',async event=>{
      event.preventDefault();
      const root=$('#item-recalc-dialog'),rows=$$('.estimate-item'),row=rows[Number(root.dataset.itemIndex)],message=$('#item-recalc-feedback');
      const button=event.currentTarget.querySelector('button[type=submit]');
      if(!row){message.textContent='找不到对应食品，请关闭后重试。';return;}
      const name=$('#item-recalc-name').value.trim();
      if(!name){message.textContent='请填写食品名称。';return;}
      const grams=number($('#item-recalc-grams').value);
      if(grams===null||grams<=0){message.textContent='请输入大于 0 的克重。';return;}
      const per100=Object.fromEntries(nutritionKeys.map(key=>[key,number($(`#item-recalc-${key}`).value)]));
      const filled=nutritionKeys.filter(key=>per100[key]!==null);
      if(filled.length && filled.length!==nutritionKeys.length){message.textContent='每 100g 的热量、蛋白质、脂肪和碳水要一起填写，或全部留空。';return;}
      if(filled.some(key=>per100[key]<0)){message.textContent='每 100g 营养值不能为负数。';return;}
      $('[data-item-field="name"]',row).value=name;
      $('[data-item-field="grams"]',row).value=grams;
      const apply=values=>{
        const next={...values};
        // 重算只替换食材本身的营养；本应用按油档加过的油仍要留在热量与脂肪里，保持同一份合计。
        const managedOil=row.dataset.oilManaged==='1'?(number(row.dataset.oil)||0):0;
        if(managedOil>0){next.calories=Math.round((number(next.calories)||0)+managedOil*9);next.fat=Math.round(((number(next.fat)||0)+managedOil)*10)/10;}
        for(const key of nutritionKeys){$(`[data-item-field="${key}"]`,row).value=next[key];}
        row.dataset.baseGrams=grams;
        for(const key of nutritionKeys){const input=$(`[data-item-field="${key}"]`,row);input.dataset.baseValue=number(input.value);}
        updatePreviewTotals();
        scheduleDraftPersist();
      };
      if(filled.length===nutritionKeys.length){
        apply(Object.fromEntries(nutritionKeys.map(key=>[key,nutritionPrecision(per100[key]*grams/100)])));
        feedback(message,'已按补充的每 100g 数值换算。');
        setTimeout(closeItemRecalc,350);
        return;
      }
      // 没填每 100g：按「名称 + 克重」让模型重算这一项，而不是拿旧比例缩放。
      if(!externalConsent() || !navigator.onLine){
        message.textContent='现在无法联网重算这一项；可以直接填每 100g 四项数值，或保留原值。';
        return;
      }
      if(button) button.disabled=true;
      feedback(message,'正在按名称与克重重算这一项…');
      try {
        const data=await api('/api/estimate',{text:`${name} ${grams} g`,allowExternal:true,anchors:anchorSummary(name),noDraft:true,preferences:readPreferences()});
        const item=(Array.isArray(data?.items)?data.items:[])[0];
        if(!item) throw new Error('这一项暂时没有算出结果，请稍后再试，或手动填写每 100g 数值。');
        const returned=number(item.grams);
        const ratio=returned>0?grams/returned:1;
        apply(Object.fromEntries(nutritionKeys.map(key=>[key,nutritionPrecision((number(item[key])||0)*ratio)])));
        feedback(message,'已按名称与克重重算，核对后再保存。');
        setTimeout(closeItemRecalc,450);
      } catch(error) { message.textContent=error.message; }
      finally { if(button) button.disabled=false; }
    });
    $('#confirm-estimate').addEventListener('click',confirmDraft);$('#cancel-estimate').addEventListener('click',discardDraft);
  }

  /** 「查食物库核对」：只换食材营养，保留烹饪方式与已算用油。1.5.42 Phase 2 从 00-head 迁入。 */
  function installDietCalibrate() {
    $('#calibrate-foods').addEventListener('click',()=>{
      const message=$('#preview-feedback');
      if (!window.QinghengFoods) {feedback(message,'本地食品库尚未加载，请重新打开应用后再试。',true);return;}
      try {
        const data = window.QinghengFoods.calibrateDraft({items:readItems(true),notes:[]});
        const summary=data.model||{},matched=number(summary.matchedItems)||0;
        data.items.forEach((item,i)=>{
          const row = $$('.estimate-item')[i];
          if (!row) return;
          // 校核只替换「食材本身的营养」，不接管这一行的烹饪方式与用油：
          // 1.5.41 之前这里直接覆盖 calories/fat，导致已算进去的烹调用油被清零（油量还挂在 data-oil 上）。
          const method = String(row.dataset.method || '').slice(0, 8);
          const wasOilIncluded = row.dataset.oilIncluded === '1';
          const previousOil = number(row.dataset.oil) || 0;
          // 已含油但行上没有独立油量（旧整餐油 / 已并进菜品）：替换成食材营养会把这份油一起换掉。
          if (wasOilIncluded && previousOil <= 0) return;
          let next = {...item};
          if (method) next.method = method;
          const matched = !!(item.model && typeof item.model === 'object');
          if (!matched) {
            // 没匹配到本地库：营养与油都原样保留，不重算也不清零。
            next.oilGrams = previousOil;
            if (wasOilIncluded) next.oilIncluded = true; else delete next.oilIncluded;
            if (row.dataset.oilManaged === '1') next.oilManaged = true;
            delete next.oilMethod;
          } else if (item.model.includesOil === true) {
            // 混合菜基准里已经含了烹调油：保持「已含油」，不重复加。
            next.oilGrams = 0;
            next.oilIncluded = true;
            delete next.oilMethod;
            delete next.oilManaged;
          } else {
            // 新算法直接采用本地库/官方营养数据，不再按做法额外叠加烹调用油。
            // 若旧行带 oilIncluded + previousOil，calibrateDraft 会把旧油补回 calories/fat，这里减去旧油还原纯食物数据。
            if (wasOilIncluded && previousOil > 0) {
              const base = oilAdjustedValues(next.calories, next.fat, previousOil, 0);
              next.calories = base.calories;
              next.fat = base.fat;
            }
            next.oilGrams = 0;
            next.oilIncluded = true;
            delete next.oilMethod;
            delete next.oilManaged;
          }
          for(const key of ['calories','protein','fat','carbs']) {
            const input = $('[data-item-field="'+key+'"]',row);
            if (input) input.value = number(next[key]) ?? input.value;
          }
          const nameInput=$('[data-item-field="name"]',row);
          if(nameInput && matched && typeof next.name==='string' && next.name.trim()) nameInput.value=next.name.trim();
          const gramsInput = $('[data-item-field="grams"]', row);
          if (gramsInput && number(next.grams) !== null) gramsInput.value = number(next.grams);
          row.dataset.baseGrams = number(next.grams) ?? number(gramsInput?.value);
          row.dataset.method = method;
          row.dataset.oil = String(number(next.oilGrams) || 0);
          if (next.oilIncluded === true) row.dataset.oilIncluded = '1'; else delete row.dataset.oilIncluded;
          if (next.oilManaged === true) row.dataset.oilManaged = '1'; else delete row.dataset.oilManaged;
          // The fine-print oil line must follow what the model recalculation actually did:
          // a mixed dish keeps its base oil included (no extra grams), never the old "用油 N g".
          const oilLine = $('.estimate-item-oil', row);
          if (number(next.oilGrams) > 0) {
            if (oilLine) oilLine.textContent = `油 ${fmt(next.oilGrams,1)} g`;
            else {
              const line = document.createElement('p');
              line.className = 'fine-print estimate-item-oil';
              line.textContent = `油 ${fmt(next.oilGrams,1)} g`;
              const grid = $('.form-grid', row);
              if (grid) row.insertBefore(line, grid);
            }
          } else if (oilLine) {
            if (next.oilIncluded === true) oilLine.textContent = `${method || '按克重'} · 已含成品营养`;
            else oilLine.remove();
          }
          for(const key of nutritionKeys) {
            const input = $('[data-item-field="'+key+'"]', row);
            if (input) input.dataset.baseValue = number(input.value);
          }
        });
        let memoryApplied=0;
        const marks=typeof foodAnchorMarks==='function'?foodAnchorMarks():[];
        if(marks.length&&typeof rememberedForItem==='function'){
          $$('.estimate-item').forEach(row=>{
            const nameInput=$('[data-item-field="name"]',row),gramsInput=$('[data-item-field="grams"]',row),mark=rememberedForItem({name:String(nameInput?.value||'').trim(),grams:number(gramsInput?.value)},marks);
            if(!mark)return;const scaled=rememberedScaleItem({name:mark.name,grams:number(gramsInput?.value)},mark);
            for(const key of nutritionKeys){const input=$(`[data-item-field="${key}"]`,row);if(input){input.value=scaled[key];input.dataset.baseValue=number(input.value);}}
            row.dataset.oil='0';row.dataset.oilIncluded='1';delete row.dataset.oilManaged;memoryApplied++;
          });
          if(memoryApplied)refreshEstimateItemSummaries();
        }
        updatePreviewTotals(); scheduleDraftPersist();
        const memoryNote=memoryApplied?`；其中 ${memoryApplied} 项用了你记住的数值`:'';
        if(!matched && !memoryApplied){
          const names=(data.items||[]).map(item=>String(item?.name||'').trim()).filter(Boolean).slice(0,2).join('、');
          const more=(data.items||[]).length>2?'等':'';
          feedback(message,`本地食品库未匹配到${names?`「${names}」${more}`:'当前菜名'}；数值和用油未改动，可改菜名后再试或手动微调。`);
          return;
        }
        if(!matched && memoryApplied){
          feedback(message,`已按你记住的数值填入 ${memoryApplied} 项，请核对后确认保存。`);
          return;
        }
        const unknown=number(summary.unknownItems)||0,invalid=number(summary.invalidGramsItems)||0;
        feedback(message,`已校准 ${matched} 项${unknown||invalid?`；${unknown?`${unknown} 项未匹配`:''}${unknown&&invalid?'、':''}${invalid?`${invalid} 项克重无效`:''}保留原值`:''}${memoryNote}。`);
      } catch(error){feedback($('#preview-feedback'),error.message,true);}
    });
  }

  /**
   * 饮食模块唯一安装入口：dataset.dietWired 保证幂等，重复调用不会重复绑定。
   * 调用点在 70-rest 的启动装配行（原来直接调 installQuickRecordControls）。
   */

  /**
   * 餐食行（删除 / 编辑 / 展开每项）的点击委托：只挂在会渲染餐食行的两个视图根上，
   * 不挂 document——避免在其他标签页误触，也避免与全局导航委托抢事件。
   */
  function bindMealRowActions() {
    for (const root of [$('#view-today'), $('#view-records')]) {
      if (!root || root.dataset.mealRowsWired === '1') continue;
      root.dataset.mealRowsWired = '1';
      root.addEventListener('click',async event=>{const button=event.target.closest('[data-delete-meal]');if(!button || button.disabled)return;if(!await askConfirm('确定删除这条餐食记录吗？此操作无法撤销。',{title:'删除餐食',ok:'删除',danger:true}))return;const removed=(state.meals||[]).find(row=>row && String(row.id)===String(button.dataset.deleteMeal));button.disabled=true;try{await api(`/api/meals/${encodeURIComponent(button.dataset.deleteMeal)}`,undefined,'DELETE');if(window.QH && QH.bus && QH.EVENTS) QH.bus.emit(QH.EVENTS.DIET_SAVED,{date:(removed && removed.date)||activeDate});try{await loadState({quiet:true});notice('餐食已删除。');}catch{notice('删除成功，但刷新失败。请重新加载检查记录。',true);}}catch(error){notice(error.message,true);button.disabled=false;}});
      root.addEventListener('click', event => {
        const button = event.target.closest('[data-edit-meal]');
        if (!button) return;
        const record = (state.meals || []).find(row => row && String(row.id) === String(button.dataset.editMeal));
        if (record) beginMealEdit(record);
      });
      root.addEventListener('click', event => {
        const toggle = event.target.closest('[data-meal-items]');
        if (!toggle) return;
        const panel = toggle.parentElement?.querySelector('.meal-items');
        if (!panel) return;
        const open = panel.hidden;
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        const count = Number(toggle.dataset.mealCount) || 0;
        if (count) toggle.textContent = open ? `收起 ${count} 项明细` : `共 ${count} 项 · 查看每项热量`;
      });
    }
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 饮食录入「查食品营养」弹窗：本机食物库 + 手机版 Open Food Facts 包装食品（P0-2，2027-01-01 自 47-diet-controls 迁出）。

  /** 依据标签展开后的明细（P）：只列每道菜的营养来源。 */
  function originEvidenceLabel(item, view) {
    if ((view && view.origin === 'openfoodfacts') || item.packaged) return '包装食品数据（Open Food Facts 每 100g）';
    if (item.fromMemory === true) return '你记住的数值';
    if (item.fromLabel === true) return '营养成分表换算';
    const status = item.model && item.model.sourceStatus;
    if (status === 'official-published') return '官方营养表';
    if (status === 'cn-food-composition') return '中国食物成分表';
    if (status === 'usda-fdc-sr-legacy') return '本机食物库';
    if (status === 'illustrative-mixed-dish') return '本机菜品估算';
    return view && Number(view.images) > 0 ? '照片估算' : '估算';
  }
  function originEvidenceHtml(view, items) {
    if (!view || view.editingId) return '';
    const lines = (Array.isArray(items) ? items : []).map(item => `<li>${esc(item.name)}：${esc(originEvidenceLabel(item, view))}${item.portion_g_range ? ' · 可微调份量' : ''}</li>`);
    return lines.length ? `<ul>${lines.join('')}</ul>` : '';
  }
  /**
   * 「查食品营养」弹窗（P0-2）：先查本机食物库（离线可用）；手机版且已授权外发时再查 Open Food Facts 包装食品。
   * 本机命中 → 追加「名称 克重g」到餐食描述走本地直算；包装食品命中 → 按每 100g × 克重直接生成预览草稿（不走模型）。
   */
  function installFoodLookup() {
    const open = $('#food-lookup-open'), dialog = $('#food-lookup-dialog');
    if (!open || !dialog) return;
    const form = $('#food-lookup-form'), input = $('#food-lookup-query'), results = $('#food-lookup-results');
    const message = $('#food-lookup-feedback'), closeButton = $('#food-lookup-cancel');
    const SOURCE_LABELS = {'official-published':'官方数据','cn-food-composition':'中国食物成分表','usda-fdc-sr-legacy':'USDA','illustrative-mixed-dish':'示例菜品'};
    let returnFocus = null;
    const close = restore => {
      dialog.hidden = true;
      if (restore !== false && returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
    };
    const note = text => {
      const line = document.createElement('p'); line.className = 'fine-print lookup-note';
      line.textContent = text; results.append(line); return line;
    };
    const appendRow = (title, meta, actionLabel, onPick) => {
      const wrap = document.createElement('div'); wrap.className = 'lookup-row'; wrap.setAttribute('role', 'listitem');
      const text = document.createElement('div'); text.className = 'lookup-text';
      const strong = document.createElement('strong'); strong.textContent = title;
      const small = document.createElement('small'); small.textContent = meta;
      text.append(strong, small);
      const controls = document.createElement('div'); controls.className = 'lookup-controls';
      const button = document.createElement('button'); button.type = 'button'; button.className = 'button subtle has-btn-icon';
      button.innerHTML = `<span class="btn-icon" aria-hidden="true">${typeof uiIcon === 'function' ? uiIcon('plus') : ''}</span>${actionLabel}`;
      button.addEventListener('click', () => onPick(controls));
      controls.append(button); wrap.append(text, controls);
      results.append(wrap);
      return {controls, button};
    };
    const fillMealText = piece => {
      const field = $('#meal-text'); if (!field) return;
      const current = field.value.trim().replace(/[、，,;；]\s*$/, '');
      field.value = current ? current + '、' + piece : piece;
      try { field.dispatchEvent(new Event('input', {bubbles: true})); } catch {}
      close(false);
      feedback($('#estimate-feedback'), `已填入「${piece}」；可继续补充，再点「生成估算预览」。`);
    };
    const pickPackaged = async (result, grams) => {
      const draftData = packagedDraft(result, grams);
      if (!draftData) { message.textContent = '克重需在 0.01–20000 g 之间。'; return; }
      const mealForm = $('#estimate-form');
      const submittedForm = {elements: {date: {value: mealForm.elements.date.value}, mealType: {value: mealForm.elements.mealType.value}},
        text: $('#meal-text')?.value.trim() || '', photo: photoMeta(imageData ? mealPhotoMeta : null)};
      if (draft && !await askConfirm('按包装食品数据生成预览会替换当前未保存的预览，继续吗？', {title: '替换预览'})) return;
      if (draft && typeof visionEvalRecordAbandoned === 'function') visionEvalRecordAbandoned();
      try {
        previewDraft(draftData, submittedForm);
        close(false);
        feedback($('#preview-feedback'), '已按包装食品每 100g 数据换算，请核对克重与包装标签后再保存。');
      } catch (error) { message.textContent = error.message; }
    };
    const renderOff = data => {
      const rows = Array.isArray(data && data.results) ? data.results : [];
      if (!rows.length) { note('Open Food Facts 没有匹配的包装食品。'); return; }
      note('包装食品 · 数据来源：Open Food Facts（ODbL）');
      rows.forEach(result => {
        const per100 = result && result.per100 || {};
        const gramsInput = document.createElement('input');
        gramsInput.type = 'number'; gramsInput.min = '0.01'; gramsInput.max = '20000'; gramsInput.step = '0.01';
        gramsInput.value = '100'; gramsInput.className = 'lookup-grams'; gramsInput.setAttribute('aria-label', '实际克重');
        const meta = `每 100g：${fmt(per100.calories, 0)} kcal / 蛋白 ${fmt(per100.protein, 1)} g / 脂肪 ${fmt(per100.fat, 1)} g / 碳水 ${fmt(per100.carbs, 1)} g${result.brand ? ' · ' + result.brand : ''}`;
        const {controls, button} = appendRow(String(result.name || '包装食品'), meta, '按克重填入', () => pickPackaged(result, gramsInput.value));
        controls.insertBefore(gramsInput, button);
      });
    };
    open.addEventListener('click', () => {
      returnFocus = document.activeElement;
      dialog.hidden = false;
      message.textContent = '';
      if (!results.children.length) { try { input.value = String($('#meal-text')?.value || '').trim().slice(0, 80); } catch {} }
      input.focus();
    });
    closeButton.addEventListener('click', () => close());
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    dialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); close(); } });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const query = input.value.trim();
      message.textContent = ''; results.textContent = '';
      if (!query) { message.textContent = '请先输入食物名称。'; return; }
      const foods = window.QinghengFoods;
      if (!foods || typeof foods.search !== 'function') {
        feedback(message, '本地食物库尚未加载，请重新打开应用后再试。', true);
      } else {
        const hits = foods.search(query, 8) || [];
        if (hits.length) {
          note('本机食物库');
          hits.forEach(entry => {
            const per100 = entry.per100 || {};
            const grams = Number(entry.portionGrams) > 0 ? Math.round(Number(entry.portionGrams)) : 100;
            appendRow(entry.name, `每 100g：${fmt(per100.calories, 0)} kcal / 蛋白 ${fmt(per100.protein, 1)} g / 脂肪 ${fmt(per100.fat, 1)} g / 碳水 ${fmt(per100.carbs, 1)} g · ${SOURCE_LABELS[entry.sourceStatus] || '本机数据'}`, `填入 ${grams} g`, () => fillMealText(`${entry.name} ${grams}g`));
          });
        } else {
          note('本机食物库没有匹配条目。');
        }
      }
      const native = !!(window.QinghengNative && typeof window.QinghengNative.request === 'function');
      if (!native) { const line = note('包装食品在线查询仅在手机版可用；电脑版使用本机食物库。'); line.classList.add('lookup-off-note'); return; }
      if (typeof externalConsent === 'function' && !externalConsent()) { const line = note('未开启外发授权，本次只查本机食物库。'); line.classList.add('lookup-off-note'); return; }
      if (!navigator.onLine) { const line = note('当前离线，本次只查本机食物库。'); line.classList.add('lookup-off-note'); return; }
      const submit = form.querySelector('button[type=submit]'); if (submit) submit.disabled = true;
      feedback(message, '正在查询 Open Food Facts 包装食品…');
      try {
        const data = await api('/api/food-search', {query, count: 8, allowExternal: true});
        feedback(message, '');
        renderOff(data);
      } catch (error) { feedback(message, error.message, true); }
      finally { if (submit) submit.disabled = false; }
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---------------------------------------------------------------------------------------------
  // 训练领域层（零 DOM）：动作规则、容量与负荷、重量记忆与渐进、周计划生成、训练库文案
  // 只做纯计算与本地存储读写；不碰 DOM、不发请求。视图与绑定在 60 / 68 / 70。
  // ---------------------------------------------------------------------------------------------

  const TRAINING_TEMPLATES = {push: '推', pull: '拉', legs: '腿', upper: '上肢', lower: '下肢', full: '全身', other: '其他', cardio: '有氧'};

  /**
   * 自重动作（2026-11-18）：没有外部配重也能记，负重留空不算缺项。
   * 只按动作名判断，且带「负重 / 哑铃 / 杠铃 / 壶铃 / 配重 / 史密斯」的变体不算自重
   * （负重引体向上、杠铃臀桥还是要填重量）。
   */
  const BODYWEIGHT_MOVES = /(引体向上|俯卧撑|双杠臂屈伸|双臂杠屈伸|平板支撑|卷腹|悬垂举腿|山羊挺身|臀桥|自重|空手)/;

  const USER_BODYWEIGHT = new Set(readBodyweightMarks());

  /**
   * 复合动作（多关节、能上大重量）：组间休息要长一些。孤立动作（弯举、侧平举、下压…）短一些。
   * 只用于「休息多久」这一个判断，不参与容量与进阶（2026-11-18）。
   */
  const COMPOUND_MOVES = /(卧推|深蹲|硬拉|划船|推举|肩推|引体|下拉|腿举|臀推|臀桥|分腿蹲|保加利亚|罗马尼亚|早安式|双杠|臂屈伸|推胸|推肩|农夫|壶铃|高脚杯|硬拉)/;

  const ISOLATION_MOVES = /(侧平举|前平举|飞鸟|夹胸|弯举|下压|提踵|卷腹|平板支撑|腿屈伸|腿弯举|后束|面拉|直臂)/;

  /**
   * 用户自己认定的自重动作（2026-11-23）：训练行里点「自重」就把这个名字记下来，
   * 以后识别到同名动作直接按自重处理——不填负重也合法。
   * 名字表存 localStorage 并随 prefs 进 state.json，换机也带着走。
   */
  function readBodyweightMarks() {
    try {
      const raw = JSON.parse(localStorage.getItem(BODYWEIGHT_MARK_KEY) || '[]');
      return Array.isArray(raw) ? raw.map(name => String(name || '').trim()).filter(Boolean) : [];
    } catch { return []; }
  }

  function loadUserBodyweightMarks() {
    USER_BODYWEIGHT.clear();
    for (const name of readBodyweightMarks()) USER_BODYWEIGHT.add(name);
  }

  function isUserBodyweight(name) {
    return USER_BODYWEIGHT.has(String(name || '').trim());
  }

  function setUserBodyweight(name, on) {
    const key = String(name || '').trim();
    if (!key) return false;
    const names = new Set(readBodyweightMarks());
    if (on) names.add(key); else names.delete(key);
    const list = [...names].slice(-200);
    try { localStorage.setItem(BODYWEIGHT_MARK_KEY, JSON.stringify(list)); } catch { }
    USER_BODYWEIGHT.clear();
    for (const row of list) USER_BODYWEIGHT.add(row);
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({bodyweightMoves: list});
    return true;
  }

  function isBodyweightMove(name) {
    const text = String(name || '').trim();
    if (!text) return false;
    // 用户标过的名字优先：他比正则更知道自己练的是什么。
    if (USER_BODYWEIGHT.has(text)) return true;
    if (/(负重|加片|哑铃|杠铃|壶铃|配重|史密斯|器械)/.test(text)) return false;
    return BODYWEIGHT_MOVES.test(text);
  }

  function isCompoundMove(name) {
    const text = String(name || '').trim();
    if (!text) return false;
    if (ISOLATION_MOVES.test(text)) return false;
    return COMPOUND_MOVES.test(text);
  }

  /**
   * 一个动作 = 一张手账：编号 + 动作名（行标题，不套框）→ 每一组一行「次 × kg」→ 加一组 / 容量。
   * 删除放在动作名行右端与组行末尾，避免 44px 危险按钮压在标题行上方。
   */
  /** 有氧动作（跑步 / 骑行 / 椭圆…）：没有组次负重，记距离与时长。只认前缀，别把「杠铃划船」当下肢有氧。 */
  function isCardioName(name) {
    const text = String(name || '').trim();
    return /^(跑步|慢跑|快跑|快走|走路|散步|骑行|单车|椭圆|划船机|跳绳|爬楼|爬坡|有氧)/.test(text);
  }

  function isCardioItem(item) {
    return isCardioName(item && item.name) || number(item && item.distanceKm) !== null || number(item && item.durationMin) !== null;
  }

  // ---------------------------------------------------------------------------------------------
  // 纯函数：通用草稿、每日体检、负荷与平台期、周计划
  // ---------------------------------------------------------------------------------------------
  // 阈值集中在这里：提示词、文案与判定都引用同一组数，避免「代码改了文案没改」的漂移。
  const ACWR_HIGH = 1.5;

  const ACWR_LOW = 0.8;

  const WEIGHT_MEMORY_KEY = 'qingheng.exerciseWeights';

  const WEIGHT_MEMORY_DAYS = 180;

  const WEIGHT_MEMORY_MAX = 120;

  /** 动作族：只用于「同族迁移」与起步重量，不拿别族的重量直接照搬。 */
  const WEIGHT_FAMILIES = [
    ['卧推', /卧推|推胸/],
    ['肩推', /推肩|肩推|实力举|借力推/],
    ['深蹲', /深蹲|哈克|腿举|分腿蹲|保加利亚|箭步/],
    ['硬拉', /硬拉|罗马尼亚|早安/],
    ['划船', /划船|引体|下拉/],
    ['弯举', /弯举|锤式/],
    ['臂屈伸', /下压|臂屈伸/],
    ['飞鸟', /飞鸟|夹胸/],
    ['侧平举', /侧平举|前平举|后束|面拉/],
    ['提踵', /提踵/],
    ['臀推', /臀桥|臀推/],
    ['核心', /卷腹|举腿|平板|挺身/]
  ];

  const WEIGHT_EQUIP = [
    ['barbell', /杠铃|史密斯/],
    ['dumbbell', /哑铃|壶铃/],
    ['machine', /器械|龙门|绳索|滑轮|固定/],
    ['body', /自重|空手/]
  ];

  /**
   * 起步重量 = 体重 × 系数（按能做 8~10 次、RIR 2~3 估），取偏保守的中位：
   * 第一组轻一点、第二组再加，比第一次就做不动更好。
   */
  const WEIGHT_RATIOS = {
    卧推: {barbell: 0.5, dumbbell: 0.18, machine: 0.4},
    肩推: {barbell: 0.3, dumbbell: 0.12, machine: 0.25},
    深蹲: {barbell: 0.6, dumbbell: 0.15, machine: 0.75},
    硬拉: {barbell: 0.7, dumbbell: 0.25, machine: 0.6},
    划船: {barbell: 0.45, dumbbell: 0.2, machine: 0.4},
    弯举: {barbell: 0.2, dumbbell: 0.08, machine: 0.15},
    臂屈伸: {barbell: 0.2, dumbbell: 0.08, machine: 0.2},
    飞鸟: {barbell: 0.15, dumbbell: 0.08, machine: 0.2},
    侧平举: {barbell: 0.1, dumbbell: 0.05, machine: 0.06},
    提踵: {barbell: 0.5, dumbbell: 0.2, machine: 0.6},
    臀推: {barbell: 0.6, dumbbell: 0.2, machine: 0.6},
    核心: {}
  };

  // 下肢一次加 5 kg，上肢 2.5 kg。
  const LOWER_BODY = /深蹲|硬拉|腿|臀|提踵|哈克/;

  const WEIGHT_SOURCE_RANK = {inferred: 0, plan: 1, model: 1, log: 2};

  let weightMemoryCache = null;

  let weightMemorySeedKey = '';

  /** Keyword → tag routing, so a question about 腹肌 gets the abs rules instead of the top 6 by priority. */
  const LIBRARY_ROUTES = [
    {match: /腹肌|核心|举腿|卷腹/, tags: ['abs']},
    {match: /肩|侧平举|后束|飞鸟/, tags: ['shoulder']},
    {match: /腿|深蹲|硬拉|保加利亚/, tags: ['legs']},
    {match: /背|划船|下拉|引体/, tags: ['pull']},
    {match: /胸|卧推|推日|上斜/, tags: ['push']},
    {match: /热身|激活|拉伸|放松|泡沫轴/, tags: ['warmup', 'stretch']},
    {match: /力竭|RPE|组数|次数|强度/, tags: ['intensity', 'main']},
    {match: /减脂|减肥|缺口|平台|体重不降/, tags: ['fatloss', 'deficit']},
    {match: /蛋白|蛋白质|吃多少/, tags: ['protein']},
    {match: /睡眠|熬夜|累|疲劳|恢复/, tags: ['sleep', 'recovery']},
    {match: /增肌|肌肉|围度/, tags: ['main', 'volume']}
  ];

  /** The habit row for a date; older builds could append duplicates, so keep the fullest one. */
  function habitRowFor(date) {
    const rows = (state.habits || []).filter(row => row && row.date === date);
    if (rows.length <= 1) return rows[0] || null;
    return rows.slice().sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0];
  }

  /**
   * 当天算不算训练日：只看「有没有保存训练动作」（2026-11-18 用户要求：训练情况由动作判断，
   * 不再让用户在「日常习惯」里手填）。动作删空就自动回落成休息日。
   */
  function trainedOn(date) {
    return exercisesFor(date).some(item => item && String(item.name || '').trim());
  }

  /** Normalised exercise list of one day: [{name, sets, reps, weight}]. */
  function exercisesFor(date) {
    const row = habitRowFor(date);
    const list = Array.isArray(row?.exercises) ? row.exercises : [];
    return list.map(item => {
      const out = {
        id: item && item.id ? String(item.id) : '',
        name: String(item?.name ?? '').slice(0, 60),
        sets: number(item?.sets), reps: number(item?.reps), weight: number(item?.weight),
        distanceKm: number(item?.distanceKm), durationMin: number(item?.durationMin)
      };
      // 展示/回显/清单对账都需要原始逐组数据与来源标记：只留外层三字段会把金字塔组拍平成
      // 「3 组 × 顶组次数 × 顶组重量」，也会让「没动过可撤回」的判断永远落空。这里只做深拷贝，不改真值。
      if (item && item.fromPlan === true) out.fromPlan = true;
      if (item && item.cardio === true) out.cardio = true;
      if (item && item.weightApprox === true) out.weightApprox = true;
      if (item && number(item.rir) !== null) out.rir = number(item.rir);
      if (item && item.planIndex !== undefined && item.planIndex !== null) out.planIndex = item.planIndex;
      if (item && Array.isArray(item.setDetails)) out.setDetails = item.setDetails.map(set => set && typeof set === 'object' ? {...set} : set);
      return out;
    }).filter(item => item.name || item.sets !== null || item.reps !== null || item.weight !== null);
  }

  /**
   * 一次训练的三个口径：kg 容量、总组数、自重次数。
   * 自重的次数单独计数，不乘一个假想体重去冒充 kg 容量——缺什么就报什么，但组次要进分析。
   */
  function trainingStatsOf(items) {
    const out = {volume: 0, sets: 0, bodyweightReps: 0};
    for (const item of (items || [])) {
      if (!item) continue;
      const hasDetails = Array.isArray(item.setDetails) && item.setDetails.length > 0;
      const bodyweight = isBodyweightMove(item.name);
      if (!hasDetails) {
        // 旧记录只有「组数 / 次数 / 重量」三个数：按 sets × reps × weight 计，别把它当成一组。
        const sets = number(item.sets), reps = number(item.reps), weight = number(item.weight);
        out.sets += Math.max(0, Math.round(sets || 0));
        if (!(sets > 0) || reps === null) continue;
        if (weight !== null && weight > 0) out.volume += sets * reps * weight;
        else if (bodyweight) out.bodyweightReps += sets * reps;
        continue;
      }
      out.sets += item.setDetails.length;
      for (const set of item.setDetails) {
        const reps = number(set && set.reps), weight = number(set && set.weight);
        if (reps === null) continue;
        if (weight !== null && weight > 0) out.volume += reps * weight;
        else if (bodyweight) out.bodyweightReps += reps;
      }
    }
    out.volume = Math.round(out.volume);
    out.bodyweightReps = Math.round(out.bodyweightReps);
    return out;
  }

  function trainingVolumeOf(items) {
    let volume = 0;
    for (const item of (items || [])) {
      if (Array.isArray(item.setDetails) && item.setDetails.length) {
        for (const set of item.setDetails) {
          const reps = number(set.reps), weight = number(set.weight);
          if (reps !== null && weight !== null && weight > 0) volume += reps * weight;
        }
      } else {
        const sets = number(item.sets), reps = number(item.reps), weight = number(item.weight);
        if (sets !== null && reps !== null && weight !== null && weight > 0) volume += sets * reps * weight;
      }
    }
    return Math.round(volume);
  }

  /** Most recent recorded values for one exercise, so a repeat is one tap instead of retyping. */
  function latestExerciseValues(name) {
    const wanted = String(name || '').trim();
    if (!wanted) return null;
    const rows = (state.habits || []).filter(row => row && Array.isArray(row.exercises) && validDate(row.date))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    for (const row of rows) {
      for (const item of row.exercises) {
        if (!item || String(item.name || '').trim() !== wanted) continue;
        // 顶组口径：金字塔组按「最重那组的次数」预填，不再拿第一组次数配最大重量。
        const top = topSetSummary(item);
        if (!(top.sets > 0) || top.reps === null || top.weight === null) continue;
        return {sets: top.sets, reps: top.reps, weight: top.weight, date: row.date};
      }
    }
    return null;
  }

  /**
   * 顶组摘要：基准重量与「那个重量做了几次」。金字塔组（10×40 / 8×60 / 5×80）不能拿第一组的次数
   * 配最大重量——那会让渐进规则和基线一起失真。旧记录没有 setDetails 时退回外层三字段。
   */
  function topSetSummary(item) {
    if (!item) return {weight: null, reps: null, sets: 0};
    const details = Array.isArray(item.setDetails)
      ? item.setDetails.filter(set => set && number(set.reps) !== null)
      : [];
    if (!details.length) {
      return {weight: number(item.weight), reps: number(item.reps), sets: number(item.sets) || 0};
    }
    let best = null;
    for (const set of details) {
      const reps = number(set.reps), weight = number(set.weight);
      const kg = weight === null ? -1 : weight;
      const bestKg = best === null || best.weight === null ? -1 : best.weight;
      if (best === null || kg > bestKg || (kg === bestKg && reps > best.reps)) best = {reps, weight};
    }
    return {weight: best.weight, reps: best.reps, sets: details.length};
  }

  /** Weekly volume per exercise, newest week first, using ISO weeks (Monday start). */
  function weeklyVolume() {
    const byExercise = new Map();
    for (const row of (state.habits || [])) {
      if (!row || !Array.isArray(row.exercises) || !validDate(row.date)) continue;
      const date = new Date(`${row.date}T00:00:00`);
      if (Number.isNaN(date.getTime())) continue;
      const monday = new Date(date);
      monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      const week = localDate(monday);
      for (const item of row.exercises) {
        const name = String(item?.name ?? '').trim();
        // 2026-11-17：与训练概览同口径——有 setDetails 按逐组算，旧记录退回 sets×reps×weight。
        const volume = trainingVolumeOf([item]);
        if (!name || volume === null) continue;
        if (!byExercise.has(name)) byExercise.set(name, new Map());
        const weeks = byExercise.get(name);
        weeks.set(week, (weeks.get(week) || 0) + volume);
      }
    }
    const out = [];
    for (const [name, weeks] of byExercise) {
      const ordered = [...weeks.entries()].sort((a, b) => a[0].localeCompare(b[0]));
      if (ordered.length < 2) continue;
      const [lastWeek, lastVolume] = ordered[ordered.length - 1];
      const [prevWeek, prevVolume] = ordered[ordered.length - 2];
      out.push({name, lastWeek, lastVolume, prevWeek, prevVolume, delta: lastVolume - prevVolume});
    }
    return out.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.lastVolume - a.lastVolume).slice(0, 6);
  }
  /** T10：近 N 个自然周（周一起）的容量、组数、训练天数与推/拉/腿部位组数，按周对齐供柱状图选择。 */
  function weeklyCapacityTrend(habits, refDate, weeks = 8) {
    const list = Array.isArray(habits) ? habits : [];
    const count = Math.max(2, Math.min(26, Number(weeks) || 8));
    const ref = validDate(refDate) ? new Date(`${refDate}T00:00:00`) : new Date();
    if (Number.isNaN(ref.getTime())) return {weeks: [], maxVolume: 0};
    const monday = new Date(ref);
    monday.setDate(ref.getDate() - ((ref.getDay() + 6) % 7));
    const out = [];
    for (let i = count - 1; i >= 0; i--) {
      const start = new Date(monday);
      start.setDate(monday.getDate() - i * 7);
      const key = localDate(start);
      out.push({weekStart: key, label: key.slice(5).replace('-', '/'), volume: 0, sets: 0, sessions: 0, bodyweightReps: 0, parts: {push: 0, pull: 0, legs: 0, other: 0}});
    }
    const pos = new Map(out.map((week, index) => [week.weekStart, index]));
    const seenDays = out.map(() => new Set());
    for (const row of list) {
      if (!row || !validDate(row.date) || row.date > refDate || !Array.isArray(row.exercises) || !row.exercises.length) continue;
      const date = new Date(`${row.date}T00:00:00`);
      if (Number.isNaN(date.getTime())) continue;
      const mon = new Date(date);
      mon.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      const index = pos.get(localDate(mon));
      if (index === undefined) continue;
      const target = out[index];
      for (const item of row.exercises) {
        if (!item || !String(item.name || '').trim()) continue;
        const stats = trainingStatsOf([item]);
        target.volume += stats.volume;
        target.sets += stats.sets;
        target.bodyweightReps += stats.bodyweightReps;
        target.parts[exerciseBodyPart(item.name)] = (target.parts[exerciseBodyPart(item.name)] || 0) + stats.sets;
      }
      seenDays[index].add(row.date);
    }
    out.forEach((week, index) => {week.sessions = seenDays[index].size;});
    const maxVolume = Math.max(1, ...out.map(week => week.volume));
    return {weeks: out, maxVolume};
  }

  function exerciseKey(name) {
    return String(name || '').replace(/[\s·・\-_/（）()]/g, '').toLowerCase();
  }

  function exerciseFamily(name) {
    const text = String(name || '');
    for (const [family, re] of WEIGHT_FAMILIES) if (re.test(text)) return family;
    return '';
  }

  function exerciseEquip(name) {
    const text = String(name || '');
    for (const [equip, re] of WEIGHT_EQUIP) if (re.test(text)) return equip;
    return '';
  }

  /**
   * 效果优先的取舍：不常练但收益明显的动作（保加利亚分腿蹲/面拉/直臂下压/高脚杯深蹲/仰卧臂屈伸）
   * 允许作为辅助动作适当出现（每次训练最多 1 个新动作）；仅替换偏门花哨、风险高且收益不明确的动作。
   */
  const AVOID_MOVE_RULES = [
    [/早安式?|早安/, '罗马尼亚硬拉'],
    [/借力推/, '哑铃肩推'],
    [/Y字侧平举/i, '侧平举']
  ];
  const BENEFICIAL_UNCOMMON_RE = /保加利亚分腿蹲|面拉|直臂下压|高脚杯深蹲|仰卧臂屈伸/;
  function isBeneficialUncommon(name) { return BENEFICIAL_UNCOMMON_RE.test(String(name || '')); }
  function isRareMove(name) { const text = String(name || ''); return AVOID_MOVE_RULES.some(([re]) => re.test(text)); }
  function commonMoveName(name) {
    const text = String(name || '').trim();
    for (const [re, replacement] of AVOID_MOVE_RULES) if (re.test(text)) return replacement;
    return text;
  }
  /** 把库内别名归一到规范动作名（如 海豹划船→胸托划船、仰卧曲柄臂屈伸→仰卧臂屈伸）；无目录时保持原名。 */
  function canonicalMoveName(name) {
    const text = String(name || '').trim();
    const aliases = typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.actionAliases;
    return aliases && aliases[text] ? aliases[text] : text;
  }
  /** AI 排课出口：先归一到规范名；偏门动作若用户有近期同名记录就保留，否则换成常见等价动作；收益明显的少见动作保留。 */
  function planMoveName(name) {
    const raw = String(name || '').trim();
    const text = canonicalMoveName(raw);
    if (!isRareMove(text)) return text;
    try {
      const map = typeof seedWeightMemoryFromHistory === 'function' ? seedWeightMemoryFromHistory() : {};
      if (map && (map[exerciseKey(text)] || map[exerciseKey(raw)])) return text;
    } catch {}
    return commonMoveName(text);
  }

  /** 动作所属部位（推 / 拉 / 腿 / 其他）。周组数自检与 AI 排课基线筛选共用这一处，别各写一套正则。 */
  const BODY_PART_RULES = [
    ['legs', /深蹲|硬拉|腿举|提踵|臀|保加利亚|分腿蹲/],
    ['pull', /引体|划船|下拉|弯举|面拉|直臂/],
    ['push', /卧推|肩推|侧平举|下压|臂屈伸|飞鸟|俯卧撑/]
  ];
  function exerciseBodyPart(name) {
    const text = String(name || '');
    for (const [part, re] of BODY_PART_RULES) if (re.test(text)) return part;
    return 'other';
  }

  /** 按部位取动作名正则：AI 排课要「只给该部位相关的基线」，与 BODY_PART_RULES 同一张表。 */
  const PLAN_PART_PATTERNS = {
    legs: /深蹲|硬拉|腿|臀|提踵/,
    pull: /划船|引体|下拉|弯举|面拉/,
    push: /卧推|肩推|飞鸟|下压|臂屈伸|侧平举|俯卧撑/,
    other: /.*/
  };
  /** 从「今天按周计划应练：推日」这类整句里认出部位。 */
  function planPartFor(text) {
    const s = String(text || '');
    if (/腿|蹲|硬拉|臀|提踵/.test(s)) return 'legs';
    if (/拉|背/.test(s)) return 'pull';
    if (/推|胸|肩/.test(s)) return 'push';
    return 'other';
  }

  /**
   * 从动作列表推断顶部模板（push/pull/legs/other）。
   * 播种、照上次练、周计划带进来的动作决定模板，别再让顶部一直停在默认的「推」。
   * 混练（第二部位占比 ≥1/3，如全身日/上肢日）归 other，不硬塞成单分化。
   */
  function dominantTemplateFor(names) {
    const counts = {push: 0, pull: 0, legs: 0};
    let total = 0;
    for (const raw of Array.isArray(names) ? names : []) {
      const text = String(raw || '').trim();
      if (!text) continue;
      total += 1;
      const part = exerciseBodyPart(text);
      if (counts[part] !== undefined) counts[part] += 1;
    }
    if (!total) return null;
    const order = ['push', 'pull', 'legs'].sort((a, b) => counts[b] - counts[a]);
    const [top, second] = order;
    if (!counts[top]) return 'other';
    if (counts[second] > 0 && counts[second] * 3 >= total) return 'other';
    return top;
  }

  function readWeightMemory() {
    if (weightMemoryCache) return weightMemoryCache;
    try {
      const raw = localStorage.getItem(WEIGHT_MEMORY_KEY);
      const map = raw ? JSON.parse(raw) : {};
      weightMemoryCache = map && typeof map === 'object' ? map : {};
    } catch { weightMemoryCache = {}; }
    return weightMemoryCache;
  }

  function writeWeightMemory(map) {
    weightMemoryCache = map || {};
    try {
      const keys = Object.keys(weightMemoryCache);
      if (keys.length > WEIGHT_MEMORY_MAX) {
        keys.sort((a, b) => String(weightMemoryCache[b].date || '').localeCompare(String(weightMemoryCache[a].date || '')));
        for (const key of keys.slice(WEIGHT_MEMORY_MAX)) delete weightMemoryCache[key];
      }
      localStorage.setItem(WEIGHT_MEMORY_KEY, JSON.stringify(weightMemoryCache));
    } catch {}
  }

  /** 只在不比已有记录更旧、且来源不更弱时覆盖：log > model/plan > inferred。 */
  function rememberExerciseWeight(name, row, options = {}) {
    const kg = number(row && row.weight);
    const key = exerciseKey(name);
    if (!key || !(kg > 0)) return;
    const source = String(options.source || (row && row.source) || 'log');
    const date = String(options.date || (row && row.date) || activeDate || localDate());
    const map = readWeightMemory();
    const prev = map[key];
    const prevRank = WEIGHT_SOURCE_RANK[prev && prev.source];
    const nextRank = WEIGHT_SOURCE_RANK[source];
    if (prev && number(prev.weight) > 0) {
      if ((prevRank === undefined ? -1 : prevRank) > (nextRank === undefined ? 0 : nextRank)) return;
      if (String(prev.date || '') > date) return;
    }
    map[key] = {name: String(name || '').trim().slice(0, 24), weight: kg, reps: number(row && row.reps), sets: number(row && row.sets), date, source};
    writeWeightMemory(map);
  }

  /** 把历史记录里的真实负重灌进记忆（只读历史，不改记录本身）；同一天只扫一次。 */
  function seedWeightMemoryFromHistory(days = WEIGHT_MEMORY_DAYS) {
    const seedKey = String(activeDate) + '|' + (state.habits || []).length;
    if (weightMemorySeedKey === seedKey) return readWeightMemory();
    const map = readWeightMemory();
    let changed = false;
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      for (const item of exercisesFor(day)) {
        const name = String((item && item.name) || '').trim();
        const kg = number(item && item.weight);
        if (!name || !(kg > 0)) continue;
        const key = exerciseKey(name);
        const prev = map[key];
        if (prev && number(prev.weight) > 0 && (WEIGHT_SOURCE_RANK[prev.source] >= 2 || String(prev.date || '') >= day)) continue;
        map[key] = {name, weight: kg, reps: number(item.reps), sets: number(item.sets), date: day, source: 'log'};
        changed = true;
      }
    }
    if (changed) writeWeightMemory(map);
    weightMemorySeedKey = seedKey;
    return map;
  }

  /**
   * 把建议重量落到健身房里装得出来的数（默认档位仅作基准，实际配重片以所在健身房为准）：
   * 杠铃 = 20 kg 空杆 + 两边对称加片（每边 2.5/5 kg 等，总重按 5 kg 递增）；
   * 哑铃按 2.5 kg 档（2.5/5/7.5/10…）；器械/绳索按 5 kg。
   * 所有训练建议重量都必须经过这里或 reduceLoadableWeightKg，不能直接做 0.1/0.5 kg 四舍五入。
   */
  function loadableWeightKg(name, desired) {
    const kg = Number(desired);
    const text = String(name || '');
    if (!Number.isFinite(kg) || kg <= 0) return null;
    // 自重动作没有「装得出来的重量」这回事（负重引体这类带前缀的变体仍会走到下面的分支）。
    if (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) return null;
    const barbell = /杠铃/.test(text) || (!/(哑铃|器械|绳索|史密斯|龙门)/.test(text)
      && /(卧推|深蹲|硬拉|划船|推举|肩推|罗马尼亚|臀推|臀桥|早安|箭步|实力举|借力推)/.test(text));
    if (barbell) {
      if (kg <= 20) return 20;
      return 20 + Math.max(5, Math.round((kg - 20) / 5) * 5);
    }
    // 先认明确的固定器械/线缆词（含「弯举」的绳索弯举不能被当成哑铃，否则档位会错）。
    if (/(器械|绳索|钢线|滑轮|固定|下拉|腿举|腿屈伸|腿弯举|夹胸|史密斯|龙门)/.test(text)) return Math.max(5, Math.round(kg / 5) * 5);
    if (/(哑铃|飞鸟|侧平举|前平举|锤式|弯举|保加利亚)/.test(text)) return Math.max(2.5, Math.round(kg / 2.5) * 2.5);
    // 器械没写清的动作（如「仰卧臂屈伸」「坐姿推胸」）：按最小常见配重片/哑铃 2.5 kg 档落地，
    // 不再保留 0.5 kg 的“半公斤小数”——健身房通常装不出 17 kg、46 kg 这类数。
    return Math.max(2.5, Math.round(kg / 2.5) * 2.5);
  }

  /**
   * 需要「减」的时候必须向下取：可装重量会把 47.5 抬回 50、把 15.2 抬回 16，等于没减。
   * 大步退到真能装出来且低于原重量为止。
   */
  function reduceLoadableWeightKg(name, desired, original) {
    let target = number(desired);
    let kg = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, target) : target;
    let guard = 0;
    // 按 1 kg 往下探，让可装重量自己找到下一个更低档（杠铃 5 kg 一档、哑铃 2 kg 一档都能落对）。
    while (kg !== null && number(original) > 0 && kg >= number(original) && guard < 8) {
      guard += 1;
      target = target - 1;
      if (!(target > 0)) break;
      kg = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, target) : target;
    }
    return kg && kg > 0 ? kg : null;
  }

  /**
   * 这次该做多少：上次 ≥8 次且 21 天内练过 → 进一档；6~7 次 → 持平；≤5 次 → 退一档；
   * 超过 21 天没练持平，超过 60 天退 5%。不冲、也不原地躺着。
   */
  function progressiveWeightKg(name, row) {
    const last = number(row && row.weight);
    if (!(last > 0)) return null;
    const step = LOWER_BODY.test(String(name || '')) ? 5 : 2.5;
    const reps = number(row.reps), rir = number(row && row.rir);
    const lastDate = String(row.date || '');
    let gap = 0;
    if (validDate(lastDate) && validDate(activeDate)) {
      gap = Math.round((new Date(activeDate + 'T00:00:00') - new Date(lastDate + 'T00:00:00')) / 86400000);
    }
    if (gap > 60) return reduceLoadableWeightKg(name, last * 0.95, last);
    if (gap > 21) return typeof loadableWeightKg === 'function' ? loadableWeightKg(name, last) : last;
    if (reps !== null && reps > 0 && reps <= 5) return reduceLoadableWeightKg(name, last - step, last);
    // RIR 明确为 0（硬磨力竭无余量）时保守持平，不盲目加档；未填 RIR 保持原有双进阶。
    const canAdd = reps !== null && reps >= 8 && !(rir !== null && rir <= 0);
    const kg = canAdd ? Math.min(last * 1.1, last + step) : last;
    const loadable = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, kg) : Math.round(kg * 2) / 2;
    return loadable && loadable > 0 ? loadable : null;
  }

  /** 完全没有记录的第一次：按体重比例给一个偏保守的起步重量。 */
  function startingWeightKg(name) {
    const family = exerciseFamily(name);
    const ratio = family ? WEIGHT_RATIOS[family] : null;
    if (!ratio) return null;
    const equip = exerciseEquip(name) || 'barbell';
    const factor = number(ratio[equip] || ratio.barbell || 0);
    const bodyweight = number((state.profile || {}).weight);
    if (!(factor > 0) || !(bodyweight > 0)) return null;
    const loadable = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, bodyweight * factor) : null;
    return loadable && loadable > 0 ? loadable : null;
  }

  /**
   * 排课时给每个动作一个重量：同名记忆 → 同族迁移（打 85 折）→ 体重比例起步。
   * 自重与推断不出来的返回 null（界面留空），source 供界面标注「约」。
   */
  function plannedWeightFor(name) {
    if (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) return {weight: null, source: 'bodyweight'};
    const map = seedWeightMemoryFromHistory();
    const exact = map[exerciseKey(name)];
    if (exact && number(exact.weight) > 0) return {weight: progressiveWeightKg(name, exact), source: exact.source || 'log'};
    const family = exerciseFamily(name), equip = exerciseEquip(name);
    if (family) {
      const peers = Object.values(map)
        .filter(row => row && number(row.weight) > 0 && exerciseFamily(row.name) === family
          && (!equip || !exerciseEquip(row.name) || exerciseEquip(row.name) === equip))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      if (peers.length) {
        const scaled = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, number(peers[0].weight) * 0.85) : null;
        if (scaled > 0) return {weight: scaled, source: 'family'};
      }
    }
    const start = startingWeightKg(name);
    return start ? {weight: start, source: 'inferred'} : {weight: null, source: 'none'};
  }

  /** 排完保存时把重量写进记忆；推断值记 plan，模型给的值记 model。 */
  function rememberPlanWeights(plan) {
    for (const item of Array.isArray(plan) ? plan : []) {
      if (!item || !item.name || !(number(item.weight) > 0)) continue;
      const inferred = item.weightSource === 'inferred' || item.weightSource === 'family';
      rememberExerciseWeight(item.name, item, {source: inferred ? 'plan' : 'model', date: activeDate});
    }
  }

  /** 训练落库后把真实负重写进记忆（下一次排课按它渐进）。 */
  function rememberExerciseLogs(exercises, date) {
    for (const item of Array.isArray(exercises) ? exercises : []) {
      if (!item || !item.name) continue;
      // 顶组口径：记忆必须是「最重那组的次数」，否则渐进规则会用热身组的次数判断要不要加重。
      const top = topSetSummary(item);
      if (!(top.weight > 0)) continue;
      rememberExerciseWeight(item.name, {weight: top.weight, reps: top.reps, sets: top.sets}, {source: 'log', date: date || activeDate});
    }
  }

  /** 14 天内每个动作最近一次的组/次/负重，供渐进参考；跑步与计时类不参与排课。 */
  function recentExerciseBaselines(days = 14) {
    const lastByExercise = {};
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      // 用原始动作（含 setDetails）：exercisesFor 只留外层汇总，金字塔组会在这里被放大。
      const raw = typeof habitRowFor === 'function' ? habitRowFor(day) : null;
      const rows = raw && Array.isArray(raw.exercises) ? raw.exercises : [];
      for (const item of rows) {
        const name = String(item && item.name || '').trim();
        if (!name || lastByExercise[name]) continue;
        if (number(item.durationMin) !== null || number(item.distanceKm) !== null) continue; // runs and timed work are not scheduled
        const top = topSetSummary(item);
        if (!(top.sets > 0) || top.reps === null) continue;
        lastByExercise[name] = {sets: top.sets, reps: top.reps, weight: top.weight, rir: number(item.rir), date: day};
      }
    }
    return lastByExercise;
  }

  /** 近 N 天出现至少 minSessions 天的力量动作，按出勤天数排序：用于「常练动作」长期记忆。 */
  function frequentExerciseNames(days = 28, minSessions = 2) {
    const counts = new Map();
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      const raw = typeof habitRowFor === 'function' ? habitRowFor(day) : null;
      const rows = raw && Array.isArray(raw.exercises) ? raw.exercises : [];
      const seen = new Set();
      for (const item of rows) {
        const name = String(item && item.name || '').trim();
        if (!name || seen.has(name)) continue;
        if (number(item.durationMin) !== null || number(item.distanceKm) !== null) continue;
        if (typeof isCardioName === 'function' && isCardioName(name)) continue;
        const top = topSetSummary(item);
        if (!(top.sets > 0) || top.reps === null) continue;
        seen.add(name);
        counts.set(name, (counts.get(name) || 0) + 1);
      }
    }
    return [...counts.entries()].filter(([, days]) => days >= minSessions)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  }

  /**
   * Acute:chronic workload ratio from daily loads. ratio > 1.5 = spike, < 0.8 = detraining.
   * loads: [{date:'YYYY-MM-DD', load:number}] (load = 组×次×负重, or run minutes×6).
   */
  function acwrFromDailyLoads(loads, today) {
    const rows = (loads || []).filter(row => row && Number.isFinite(Number(row.load)));
    if (!rows.length || !/^\d{4}-\d{2}-\d{2}$/.test(String(today || ''))) return null;
    const dayTime = day => new Date(day + 'T00:00:00').getTime();
    const base = dayTime(today);
    const within = days => rows.filter(row => base - dayTime(row.date) < days * 86400000 && dayTime(row.date) <= base);
    const acute = within(7).reduce((acc, row) => acc + Number(row.load), 0);
    const chronicTotal = within(28).reduce((acc, row) => acc + Number(row.load), 0);
    const chronic = chronicTotal / 4;
    if (chronic <= 0) return {acute, chronic, ratio: null, flag: 'none', days: within(7).length};
    const ratio = acute / chronic;
    const flag = ratio > ACWR_HIGH ? 'high' : ratio < ACWR_LOW ? 'low' : 'ok';
    return {acute, chronic, ratio: Math.round(ratio * 100) / 100, flag, days: within(7).length};
  }

  /** Daily training load (sets × reps × weight; runs count as minutes × 6). */
  function dailyLoads(days) {
    const out = [];
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      // 必须读原始行：exercisesFor 会把 setDetails 抹平成外层三字段，逐组明细一丢，
      // trainingVolumeOf 就只能按「组数 × 顶组次数 × 顶组重量」估算，ACWR 与减载判定一起被带偏。
      const raw = habitRowFor(day);
      const items = Array.isArray(raw && raw.exercises) ? raw.exercises : [];
      let load = 0;
      for (const item of items) {
        // 逐组口径：金字塔组（10×40 / 8×60 / 5×80）真实 1280 kg；只拿外层汇总（组数 × 顶组次数 × 顶组重量）
        // 估出来是 1200 kg 的近似值，日负荷与 ACWR 会跟着偏。旧记录没有 setDetails，由 trainingVolumeOf 回退。
        load += trainingVolumeOf([item]);
        const minutes = number(item && item.durationMin);
        if (minutes !== null) load += minutes * 6;
      }
      out.push({date: day, load});
    }
    return out;
  }

  /**
   * 七天训练安排从「今天」起算（2026-11-18 用户要求：不再排下一周，日期显示当日起的后续安排）。
   * sessions from the last two weeks per exercise, with a graded progression.
   * lastByExercise: {name: {sets, reps, weight, date}}; acwr flag decides a deload.
   */
  /**
   * 38 号训练配套方案（docs/design/38-training-prescriptions.md）。
   * 每套模板的动作槽位固定：1 主复合 + 1 次复合 + 孤立/核心；组次与 RIR 取 GOAL_PRESETS；
   * 重量：有历史 ×1.025（减载 ×0.9）、无历史按体重推算并标「约」、自重留空按次数进阶。
   * 选动作五规则：器械匹配 → 部位覆盖 → 同角度不重复 → 可加重优先 → 有历史先继承。
   */
  /** 读取规范动作目录条目（含 jointStress / substitutes），未命中返回 null。 */
  function exerciseCatalogMeta(name) {
    const catalog = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && Array.isArray(window.TRAINING_PRINCIPLES.exerciseCatalog)) ? window.TRAINING_PRINCIPLES.exerciseCatalog : [];
    const target = typeof canonicalMoveName === 'function' ? canonicalMoveName(name) : String(name || '').trim();
    return catalog.find(entry => entry.name === target) || null;
  }
  /** 按器械与关节约束查找闭环替代动作；没有合适替代返回 null。 */
  function substituteForMove(name, opts = {}) {
    const meta = exerciseCatalogMeta(name);
    if (!meta || !Array.isArray(meta.substitutes)) return null;
    const gearKey = String(opts.gear || 'mixed');
    const avoidJoints = opts.avoidJoints instanceof Set ? opts.avoidJoints : new Set(Array.isArray(opts.avoidJoints) ? opts.avoidJoints : []);
    const blocked = opts.blocked || (() => false);
    for (const subName of meta.substitutes) {
      if (!subName || blocked(subName)) continue;
      const subMeta = exerciseCatalogMeta(subName);
      if (!subMeta) continue;
      const subGear = subMeta.equipment === 'cable' ? 'machine' : subMeta.equipment;
      if (gearKey !== 'mixed' && subGear !== gearKey) continue;
      if (Array.isArray(subMeta.jointStress) && subMeta.jointStress.some(tag => avoidJoints.has(tag))) continue;
      return subMeta;
    }
    return null;
  }
  /** 4–6 周中周期与减载触发状态（纯本地，不造总分）：综合连续训练周数、近期 tooMuch 体感与 ACWR。 */
  function computeMesocycleState(habits, refDate, acwrFlag) {
    const defaults = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.mesocycleDefaults) || {};
    const cycleWeeks = Number(defaults.cycleWeeks) || 5, overloadAt = 3, streakLimit = Number(defaults.tooMuchStreakForDeload) || 2;
    const lookbackWeeks = Math.max(8, cycleWeeks * 2);
    const rows = (Array.isArray(habits) ? habits : []).filter(r => r && validDate(r.date) && (!refDate || r.date <= refDate) && (r.training || (Array.isArray(r.exercises) && r.exercises.length)));
    const weekSet = new Set();
    const refMs = validDate(refDate) ? new Date(refDate + 'T00:00:00').getTime() : 0;
    for (const row of rows) {
      const diff = refMs ? Math.floor((refMs - new Date(row.date + 'T00:00:00').getTime()) / 604800000) : 0;
      if (diff >= 0 && diff < lookbackWeeks) weekSet.add(diff);
    }
    let consecutiveWeeks = 0;
    for (let w = 0; w < lookbackWeeks; w++) { if (weekSet.has(w)) consecutiveWeeks++; else if (w > 0) break; }
    const sorted = rows.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    let tooMuchStreak = 0;
    for (const row of sorted) { if (row.effort === 'tooMuch') tooMuchStreak++; else if (row.effort) break; }
    const activeWeek = consecutiveWeeks ? ((consecutiveWeeks - 1) % cycleWeeks) + 1 : 1;
    const deloadReason = acwrFlag === 'high' ? 'acwr' : tooMuchStreak >= streakLimit ? 'fatigue' : consecutiveWeeks > 0 && activeWeek === cycleWeeks ? 'cycle' : null;
    const phase = deloadReason ? 'deload' : activeWeek >= overloadAt ? 'overload' : 'build';
    const label = phase === 'deload' ? '减载周' : phase === 'overload' ? '渐进期' : '积蓄期';
    return {phase, label, weekInCycle: activeWeek,
      consecutiveWeeks, tooMuchStreak, deloadReason, volumeScale: phase === 'deload' ? (Number(defaults.deloadVolumeScale) || 0.65) : 1};
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 周计划生成与本地训练知识库查询：从 55-training-domain 纯搬家（2026-12-19 阶段3削峰）。

  function generateWeekPlan(input) {
    const src = input || {};
    const start = String(src.startDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
    const TRAINING_POOLS = {
      push: [
        {name: '卧推', role: 'main', gear: 'barbell', angle: 'horizontal-press'},
        {name: '器械卧推', role: 'compound', gear: 'machine', angle: 'horizontal-press'},
        {name: '上斜哑铃卧推', role: 'compound', gear: 'dumbbell', angle: 'incline-press'},
        {name: '哑铃肩推', role: 'isolate', gear: 'dumbbell', angle: 'vertical-press'},
        {name: '侧平举', role: 'isolate', gear: 'dumbbell', angle: 'lateral-raise'},
        {name: '绳索下压', role: 'isolate', gear: 'machine', angle: 'triceps'},
        {name: '双杠臂屈伸', role: 'isolate', gear: 'body', angle: 'triceps'}
      ],
      pull: [
        {name: '引体向上', role: 'main', gear: 'body', angle: 'vertical-pull'},
        {name: '高位下拉', role: 'main', gear: 'machine', angle: 'vertical-pull'},
        {name: '杠铃划船', role: 'compound', gear: 'barbell', angle: 'row'},
        {name: '器械划船', role: 'compound', gear: 'machine', angle: 'row'},
        {name: '坐姿绳索划船', role: 'isolate', gear: 'machine', angle: 'row'},
        {name: '哑铃弯举', role: 'isolate', gear: 'dumbbell', angle: 'biceps'},
        {name: '哑铃锤式弯举', role: 'isolate', gear: 'dumbbell', angle: 'biceps-hammer'},
        {name: '面拉', role: 'isolate', gear: 'machine', angle: 'rear-delt'},
        {name: '直臂下压', role: 'isolate', gear: 'machine', angle: 'lats'}
      ],
      legs: [
        {name: '深蹲', role: 'main', gear: 'barbell', angle: 'squat'},
        {name: '硬拉', role: 'compound', gear: 'barbell', angle: 'hinge'},
        {name: '罗马尼亚硬拉', role: 'compound', gear: 'barbell', angle: 'hinge'},
        {name: '腿举', role: 'isolate', gear: 'machine', angle: 'leg-press'},
        {name: '腿弯举', role: 'isolate', gear: 'machine', angle: 'leg-curl'},
        {name: '保加利亚分腿蹲', role: 'isolate', gear: 'dumbbell', angle: 'single-leg'},
        {name: '提踵', role: 'isolate', gear: 'machine', angle: 'calf'},
        {name: '平板支撑', role: 'core', gear: 'body', angle: 'core'}
      ],
      upper: [
        {name: '卧推', role: 'main', gear: 'barbell', angle: 'horizontal-press', family: 'push'},
        {name: '引体向上', role: 'main', gear: 'body', angle: 'vertical-pull', family: 'pull'},
        {name: '上斜哑铃卧推', role: 'compound', gear: 'dumbbell', angle: 'incline-press', family: 'push'},
        {name: '杠铃划船', role: 'compound', gear: 'barbell', angle: 'row', family: 'pull'},
        {name: '哑铃肩推', role: 'isolate', gear: 'dumbbell', angle: 'vertical-press', family: 'push'},
        {name: '坐姿绳索划船', role: 'isolate', gear: 'machine', angle: 'row', family: 'pull'},
        {name: '绳索下压', role: 'isolate', gear: 'machine', angle: 'triceps', family: 'push'},
        {name: '面拉', role: 'isolate', gear: 'machine', angle: 'rear-delt', family: 'pull'},
        {name: '直臂下压', role: 'isolate', gear: 'machine', angle: 'lats', family: 'pull'}
      ],
      lower: [
        {name: '深蹲', role: 'main', gear: 'barbell', angle: 'squat'},
        {name: '罗马尼亚硬拉', role: 'compound', gear: 'barbell', angle: 'hinge'},
        {name: '腿举', role: 'isolate', gear: 'machine', angle: 'leg-press'},
        {name: '腿弯举', role: 'isolate', gear: 'machine', angle: 'leg-curl'},
        {name: '保加利亚分腿蹲', role: 'isolate', gear: 'dumbbell', angle: 'single-leg'},
        {name: '提踵', role: 'isolate', gear: 'machine', angle: 'calf'},
        {name: '平板支撑', role: 'core', gear: 'body', angle: 'core'}
      ],
      full: [
        {name: '深蹲', role: 'main', gear: 'barbell', angle: 'squat', family: 'legs'},
        {name: '卧推', role: 'compound', gear: 'barbell', angle: 'horizontal-press', family: 'push'},
        {name: '杠铃划船', role: 'compound', gear: 'barbell', angle: 'row', family: 'pull'},
        {name: '引体向上', role: 'isolate', gear: 'body', angle: 'vertical-pull', family: 'pull'},
        {name: '腿举', role: 'isolate', gear: 'machine', angle: 'leg-press', family: 'legs'},
        {name: '平板支撑', role: 'core', gear: 'body', angle: 'core', family: 'legs'}
      ]
    };
    /** 每天要填的槽位：上肢=推 2 + 拉 2；全身=推拉腿各 1 + 核心；其余=1 主 + 1 次 + 孤立。 */
    const PLAN_SHAPES = {
      push: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'isolate'}],
      pull: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'isolate'}],
      legs: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'core'}],
      upper: [
        {role: 'main', family: 'push'}, {role: 'main', family: 'pull'},
        {role: 'compound', family: 'push'}, {role: 'compound', family: 'pull'},
        {role: 'isolate'}
      ],
      lower: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'core'}],
      full: [
        {role: 'main', family: 'legs'}, {role: 'compound', family: 'push'},
        {role: 'compound', family: 'pull'}, {role: 'isolate', family: 'pull'}, {role: 'core'}
      ]
    };
    const pad2 = n => String(n).padStart(2, '0');
    const sessions = Math.max(1, Math.min(6, Number(src.sessions) || 3));
    const split = ['ppl', 'ul', 'fb'].includes(String(src.split)) ? String(src.split) : 'ppl';
    const templates = split === 'ul' ? ['upper', 'lower'] : split === 'fb' ? ['full'] : ['push', 'pull', 'legs'];
    const startAt = Math.max(0, templates.indexOf(String(src.startTemplate || '')));
    // 用户在偏好里写的训练要求（2026-11-23 从「计划说明」搬进改偏好）：本地生成器只做能确定的两件事——
    // 改这次时长、把明确说「别 / 不要 / 避免」的动作剔除；部位轮换与更复杂的要求交给「重排今天」的 AI。
    const request = String(src.request || '').slice(0, 200);
    const requestMinutes = (request.match(/(\d{2,3})\s*分钟/) || [])[1];
    const minutes = Math.max(20, Math.min(120, Number(requestMinutes) || Number(src.minutes) || 45));
    const bannedAngles = new Set(), bannedWords = [], bannedNameRe = [];
    for (const match of request.matchAll(/(?:别|不要|避免|不安排|避开)([^。；，,\n]{1,14})/g)) {
      const text = match[1];
      bannedWords.push(text);
      for (const [re, angles] of [
        [/过头|肩推|推举|侧平举/, ['vertical-press', 'lateral-raise']],
        [/卧推|推胸|飞鸟/, ['horizontal-press', 'incline-press']],
        [/深蹲|蹲|腿举/, ['squat', 'leg-press', 'single-leg']],
        [/硬拉/, ['hinge']],
        [/划船/, ['row']],
        [/引体|下拉/, ['vertical-pull']],
        [/弯举/, ['biceps']],
        [/下压|臂屈伸/, ['triceps']],
        [/卷腹|平板|核心/, ['core']]
      ]) if (re.test(text)) angles.forEach(angle => bannedAngles.add(angle));
      // 训练库里的动作 angle 直接用名字，角度表罩不住；按名字里的关键动作再补一层。
      for (const re of [/深蹲|蹲/, /硬拉/, /卧推|飞鸟/, /肩推|推举|侧平举/, /划船/, /引体|下拉/, /弯举/, /下压|臂屈伸/, /卷腹|平板/]) {
        if (re.test(text)) bannedNameRe.push(re);
      }
    }
    const excludedMove = item => !!item && (bannedAngles.has(item.angle)
      || bannedNameRe.some(re => re.test(item.name))
      || bannedWords.some(word => word && (item.name.includes(word) || word.includes(item.name))));
    // 关节压力标签约束：从训练要求里识别不适/避让部位，确定性排除高压力动作并尝试用替代链补位。
    const stressedJoints = new Set();
    const jointClause = /(?:肩|腰|下背|背|膝|肘|腕|髋)[^。；，,\n]{0,10}(?:不舒服|疼|痛|伤|发炎|拉伤)|(?:别|不要|避免|避开|护)[^。；，,\n]{0,10}(?:肩|腰|下背|膝|肘|腕|髋)/g;
    for (const match of request.matchAll(jointClause)) {
      const seg = match[0];
      if (/肩/.test(seg)) stressedJoints.add('shoulder');
      if (/腰|下背/.test(seg)) stressedJoints.add('lower-back');
      if (/膝/.test(seg)) stressedJoints.add('knee');
      if (/肘/.test(seg)) stressedJoints.add('elbow');
      if (/腕/.test(seg)) stressedJoints.add('wrist');
      if (/髋/.test(seg)) stressedJoints.add('hip');
    }
    const moveHasStress = name => {
      if (!stressedJoints.size) return false;
      const meta = typeof exerciseCatalogMeta === 'function' ? exerciseCatalogMeta(name) : null;
      return !!(meta && Array.isArray(meta.jointStress) && meta.jointStress.some(tag => stressedJoints.has(tag)));
    };
    const moves = minutes <= 30 ? 3 : minutes <= 45 ? 4 : minutes <= 60 ? 5 : 6;
    const setCap = minutes <= 30 ? 3 : minutes <= 60 ? 4 : 5;
    const budget = Math.max(8, Math.round(minutes / 3.5));
    const gearKey = String(src.gear || 'mixed');
    const rotation = n => {
      const plan = [];
      for (let i = 0; i < n; i++) plan.push(templates[(startAt + i) % templates.length]);
      return plan;
    };
    // Spread the sessions over the week: Mon/Tue/Thu/Fri/Sat pattern.
    const slots = [[0], [0, 3], [0, 2, 4], [0, 1, 3, 5], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 6]][sessions - 1];
    const defaults = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.mesocycleDefaults) || {};
    const mesocycle = src.mesocycle || (Array.isArray(src.habits) && typeof computeMesocycleState === 'function' ? computeMesocycleState(src.habits, start, src.acwrFlag) : null);
    const deloadReason = src.acwrFlag === 'high' ? 'acwr'
      : (mesocycle && mesocycle.deloadReason) ? mesocycle.deloadReason
      : Number(src.tooMuchStreak) >= (Number(defaults.tooMuchStreakForDeload) || 2) ? 'fatigue'
      : Number(src.consecutiveTrainingWeeks) >= (Number(defaults.cycleWeeks) || 5) ? 'cycle' : null;
    const deload = !!deloadReason || !!(mesocycle && mesocycle.phase === 'deload');
    const goal = String(src.goal || '');
    // 组次与 RIR 只取这一张表，不另造数字（27 号证据表 §1）。
    const goalPreset = typeof GOAL_PRESETS === 'object' ? GOAL_PRESETS[goal] : null;
    const repsRange = goalPreset && Array.isArray(goalPreset.reps) ? goalPreset.reps : [8, 12];
    const rirRange = goalPreset && Array.isArray(goalPreset.rir) ? goalPreset.rir : [2, 3];
    const lastByExercise = src.lastByExercise || {};
    const rareMove = name => (typeof isRareMove === 'function' ? isRareMove(name) : /早安式?|早安|借力推|Y字侧平举/.test(String(name || '')));
    const beneficialUncommon = name => (typeof isBeneficialUncommon === 'function' ? isBeneficialUncommon(name) : /保加利亚分腿蹲|面拉|直臂下压|高脚杯深蹲|仰卧臂屈伸/.test(String(name || '')));
    // 长期动作偏好：常练/喜欢动作优先，不想练动作不主动安排；用户近期常练的少见动作也不受高收益辅助上限限制。
    const moveTokens = value => (Array.isArray(value) ? value : []).map(v => String(v || '').trim()).filter(v => v.length >= 2);
    const likedTokens = moveTokens(src.likedMoves), avoidTokens = moveTokens(src.avoidMoves), frequentTokens = moveTokens(src.frequentMoves);
    const matchesMove = (name, tokens) => tokens.some(token => name === token || name.includes(token));
    const likedMove = name => matchesMove(name, likedTokens) || matchesMove(name, frequentTokens);
    const avoidMove = name => matchesMove(name, avoidTokens);
    const preferredMove = name => matchesMove(name, likedTokens) || matchesMove(name, frequentTokens) || history.has(name);

    // 历史 → 处方重量：有历史按 +2.5%（减载 ×0.9）并落到可装载档；自重只按次数进阶。
    const history = new Map();
    for (const [name, row] of Object.entries(lastByExercise)) {
      if (!row || row.sets === null || !Number.isFinite(Number(row.sets))) continue;
      // A run has duration/distance instead of sets: it is not a lift and must not be scheduled as one.
      if (Number.isFinite(Number(row.durationMin)) || Number.isFinite(Number(row.distanceKm))) continue;
      const bodyweight = typeof isBodyweightMove === 'function' && isBodyweightMove(name);
      const weight = Number(row.weight);
      const lastReps = Number(row.reps) || null;
      const lastSets = Math.max(0, Math.round(Number(row.sets) || 0));
      const lastRir = row.rir !== undefined && row.rir !== null && row.rir !== '' && Number.isFinite(Number(row.rir)) ? Number(row.rir) : null;
      let next = null;
      if (!bodyweight && Number.isFinite(weight) && weight > 0 && typeof loadableWeightKg === 'function') {
        if (deload) {
          // 减载周重量向下取一档可装重量；组数再由 setsFor(deload) 减一。
          next = typeof reduceLoadableWeightKg === 'function' ? reduceLoadableWeightKg(name, weight * 0.9, weight) : loadableWeightKg(name, weight * 0.9);
        } else if (lastReps !== null && lastReps >= repsRange[1] && !(lastRir !== null && lastRir <= 0)) {
          // 次数已摸到目标区间上沿且未到零余量力竭：加重一档，次数回到区间下沿重新积累。
          next = loadableWeightKg(name, weight + 2.5);
          if (next === null || next <= weight) next = loadableWeightKg(name, weight + 5);
          if (next === null || next <= weight) next = weight;
        } else next = weight;
      }
      history.set(name, {sets: lastSets, reps: lastReps, rir: lastRir, lastWeight: Number.isFinite(weight) ? weight : null, weight: next, bodyweight});
    }

    const isBodyweight = name => typeof isBodyweightMove === 'function' ? isBodyweightMove(name) : false;
    const weightFor = name => {
      if (isBodyweight(name)) return {weight: null, bodyweight: true};
      const past = history.get(name);
      if (past && past.weight !== null && past.weight > 0) return {weight: past.weight};
      // 没有历史也要给一个可执行的起步值：按体重与动作系数推算，界面上标「约」，练完一次自动校准。
      const guess = typeof plannedWeightFor === 'function' ? plannedWeightFor(name) : null;
      const value = guess && Number(guess.weight);
      if (Number.isFinite(value) && value > 0) return {weight: value, approx: true};
      return {weight: null};
    };
    /**
     * 双进阶（重量 / 次数 / 组数都是进步指标）：
     * - 负重动作：上次次数到区间上沿 → 重量进一档、次数回到下沿；未到上沿 → 继续保持重量、目标次数 +1。
     * - 自重动作：次数未到上沿 → 每组 +1 次；次数已到上沿且组数达到基础组数 → 加 1 组、次数回到下沿。
     * - 减载周：只做下降（重量下档、组数−1），不追加次数/组数。
     * 没有历史时沿用目标区间与角色给的起始次数/组数。
     */
    const repSetFor = (name, role, bodyweight) => {
      const baseSets = setsFor(role);
      const baseReps = repsFor(role, bodyweight);
      const past = history.get(name);
      if (!past || past.reps === null) return {sets: baseSets, reps: baseReps};
      const lastReps = Number(past.reps), lastSets = Number(past.sets) || 0;
      if (deload) return {sets: baseSets, reps: Math.max(repsRange[0], Math.min(baseReps, lastReps))};
      if (bodyweight) {
        if (lastReps >= repsRange[1] && lastSets >= baseSets) return {sets: Math.min(5, baseSets + 1), reps: baseReps};
        return {sets: baseSets, reps: Math.min(repsRange[1] + 2, Math.max(baseReps, lastReps + 1))};
      }
      const increased = past.weight !== null && past.lastWeight !== null && past.weight > past.lastWeight;
      if (increased) return {sets: baseSets, reps: baseReps};
      if (lastReps >= repsRange[1]) {
        const capped = Math.min(repsRange[1] + 2, lastReps + 1);
        return {sets: baseSets, reps: capped};
      }
      return {sets: baseSets, reps: Math.min(repsRange[1], Math.max(baseReps, lastReps + 1))};
    };
    const repsFor = (role, bodyweight) => {
      const base = role === 'main' ? repsRange[0] : Math.round((repsRange[0] + repsRange[1]) / 2);
      const reps = Math.max(repsRange[0], Math.min(repsRange[1], base));
      return bodyweight && !deload ? Math.min(repsRange[1] + 2, reps + 1) : reps;
    };
    const rirFor = role => role === 'main' ? rirRange[0] : rirRange[1];
    const setsFor = role => {
      const base = role === 'isolate' || role === 'core' ? 3 : 4;
      const gain = goal === 'gain' && role === 'main' && !deload ? 1 : 0;
      return Math.max(2, Math.min(5, base + gain - (deload ? 1 : 0)));
    };

    const pickDay = (template, opts = {}) => {
      // 2026-11-23：一周次数不是模板数的整数倍时（如推拉腿 4 练），第二次出现的那个部位按轻量排——
      // 否则同一部位一周被练两遍满量，胸/背/腿就永远 12 : 6 : 6。
      const light = opts.light === true;
      // 动作来源：训练库（training-principles.js）里有这套模板就用库里的动作，没有才用内置池。
      // 库是「数据库」，生成器不该自己编一份和它对不上的清单。
      let pool = (TRAINING_POOLS[template] || []).slice();
      const libDay = typeof libraryDayTemplate === 'function' ? libraryDayTemplate(template) : null;
      const libList = libDay && Array.isArray(libDay.exercises) && libDay.exercises.length
        ? libDay.exercises
        : (typeof libraryMoves === 'function' ? libraryMoves(template) : []);
      const commonPool = pool.filter(item => !avoidMove(item.name) && (!rareMove(item.name) || history.has(item.name) || likedMove(item.name)));
      if (libList && libList.length) {
        const known = new Map(pool.map(item => [item.name, item]));
        const catalog = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && Array.isArray(window.TRAINING_PRINCIPLES.exerciseCatalog)) ? window.TRAINING_PRINCIPLES.exerciseCatalog : [];
        const libraryPool = libList.map((item, index) => {
          const rawName = String(item.name || '').trim();
          const name = typeof canonicalMoveName === 'function' ? canonicalMoveName(rawName) : rawName;
          if (known.has(name)) return {...known.get(name), rpe: item.rpe || null};
          const meta = catalog.find(entry => entry.name === name) || null;
          const mappedGear = meta && meta.equipment === 'cable' ? 'machine' : (meta && meta.equipment);
          const gear = mappedGear || /(杠铃|深蹲|硬拉|卧推|划船|推举)/.test(name) ? (mappedGear || 'barbell')
            : /(哑铃)/.test(name) ? 'dumbbell'
              : /(引体|俯卧撑|双杠|平板|卷腹)/.test(name) ? 'body' : 'machine';
          const family = meta && meta.bodyPart === 'push' ? 'push' : meta && meta.bodyPart === 'pull' ? 'pull' : meta && meta.bodyPart === 'legs' ? 'legs' : '';
          return {name, role: meta && meta.role ? meta.role : (index === 0 ? 'main' : index < 2 ? 'compound' : 'isolate'), gear, angle: meta && meta.id ? meta.id : name, family, rpe: item.rpe || null};
        }).filter(item => item.name && !avoidMove(item.name) && (!rareMove(item.name) || history.has(item.name) || likedMove(item.name)));
        // 训练库常见动作优先，空缺用常见动作池补齐；用户近期常练的罕见动作被保留。
        pool = libraryPool.concat(commonPool.filter(item => !libraryPool.some(row => row.name === item.name)));
      } else {
        pool = commonPool;
      }
      // 常练/喜欢动作即使不在默认动作池里，也按其部位加入候选（只加入该模板能练到的部位）。
      const extraPreferred = [...likedTokens, ...frequentTokens].filter((name, index, arr) => arr.indexOf(name) === index && !avoidMove(name) && !pool.some(item => item.name === name));
      for (const rawName of extraPreferred) {
        const name = String(rawName || '').trim();
        if (!name) continue;
        const part = typeof exerciseBodyPart === 'function' ? exerciseBodyPart(name) : 'other';
        const fits = template === 'push' ? part === 'push'
          : template === 'pull' ? part === 'pull'
          : (template === 'legs' || template === 'lower') ? part === 'legs'
          : template === 'upper' ? (part === 'push' || part === 'pull')
          : template === 'full' ? (part === 'push' || part === 'pull' || part === 'legs') : false;
        if (!fits) continue;
        const bodyweight = typeof isBodyweightMove === 'function' && isBodyweightMove(name);
        const gear = (typeof exerciseEquip === 'function' && exerciseEquip(name)) || (bodyweight ? 'body' : 'machine');
        const role = (typeof isCompoundMove === 'function' && isCompoundMove(name)) ? 'compound'
          : /平板支撑|卷腹/.test(name) ? 'core' : 'isolate';
        pool.push({name, role, gear, angle: 'pref:' + name, family: part === 'push' ? 'push' : part === 'pull' ? 'pull' : 'legs'});
      }
      const shape = (PLAN_SHAPES[template] || []).slice(0, Math.max(1, light ? moves - 1 : moves));
      if (!pool.length || !shape.length) return {exercises: [], suggested: false};
      // 器械/关节替代链：遇受限动作时优先从闭环 substitutes 补位同部位安全动作。
      const subPool = [];
      for (const item of pool) {
        if (!moveHasStress(item.name) && (gearKey === 'mixed' || item.gear === gearKey)) continue;
        const sub = typeof substituteForMove === 'function' ? substituteForMove(item.name, {gear: gearKey, avoidJoints: stressedJoints, blocked: name => avoidMove(name) || excludedMove({name, angle: ''})}) : null;
        if (sub && !pool.some(row => row.name === sub.name) && !subPool.some(row => row.name === sub.name)) {
          const sGear = sub.equipment === 'cable' ? 'machine' : sub.equipment;
          subPool.push({name: sub.name, role: item.role || sub.role, gear: sGear, angle: sub.id, family: item.family || sub.bodyPart, substitutedFrom: item.name});
        }
      }
      if (subPool.length) pool = pool.concat(subPool);
      // 用户写了「别安排 X」或关节不适就先把这些动作剔掉；剔完还有动作才生效，避免把整天排空。
      const allowed = pool.filter(item => !excludedMove(item) && !moveHasStress(item.name));
      if (allowed.length) pool = allowed;
      const taken = new Set(), usedAngles = new Set(), exercises = [];
      let beneficialUsed = false;
      for (const slot of shape) {
        const candidates = pool.filter(item => !taken.has(item.name)
          && (item.role || 'isolate') === slot.role
          && (!slot.family || item.family === slot.family)
          && !(beneficialUsed && beneficialUncommon(item.name) && !preferredMove(item.name))
          && !usedAngles.has(item.angle));
        if (!candidates.length) continue;
        // 器械优先匹配 → 有历史先继承 → 可加重优先（barbell/dumbbell/machine 排在 body 前）。
        const score = item => (matchesMove(item.name, likedTokens) ? 8 : matchesMove(item.name, frequentTokens) ? 5 : 0)
          + (gearKey === 'mixed' || item.gear === gearKey ? 4 : 0)
          + (history.has(item.name) ? 2 : 0)
          + (item.gear === 'body' ? 0 : 1);
        candidates.sort((a, b) => score(b) - score(a));
        const picked = candidates[0];
        taken.add(picked.name);
        usedAngles.add(picked.angle);
        if (beneficialUncommon(picked.name) && !preferredMove(picked.name)) beneficialUsed = true;
        const {weight, bodyweight, approx} = weightFor(picked.name);
        // 推算不出来时按器械给一个保守起步值（空杆 40 / 哑铃 8 / 器械 20），同样是「约」。
        const GEAR_START = {barbell: 40, dumbbell: 8, machine: 20};
        const rawStart = bodyweight || Number(weight) > 0 ? null : (GEAR_START[picked.gear] || 10);
        const gearStart = rawStart !== null && typeof loadableWeightKg === 'function'
          ? loadableWeightKg(picked.name, rawStart) : rawStart;
        const repSet = repSetFor(picked.name, picked.role, bodyweight);
        exercises.push({
          name: picked.name,
          sets: repSet.sets,
          reps: repSet.reps,
          rir: rirFor(picked.role),
          weight: gearStart !== null ? gearStart : weight,
          ...((approx || gearStart !== null) ? {weightApprox: true} : {}),
          ...(bodyweight ? {bodyweight: true} : {}),
          role: picked.role,
          gear: picked.gear,
          ...(picked.rpe ? {rpe: picked.rpe} : {})
        });
      }
      // 总组数预算：超了先裁孤立/核心，不动主复合。
      const totalSets = () => exercises.reduce((sum, item) => sum + item.sets, 0);
      while (totalSets() > budget) {
        const at = exercises.map((item, i) => (item.role === 'isolate' || item.role === 'core') ? i : -1).filter(i => i >= 0).pop();
        if (at === undefined) break;
        exercises.splice(at, 1);
      }
      for (const item of exercises) {
        item.sets = Math.min(setCap, item.sets);
        if (light) item.sets = Math.min(2, item.sets);
      }
      return {exercises, suggested: !exercises.some(item => history.has(item.name))};
    };

    const days = [];
    rotation(sessions).forEach((template, index) => {
      const date = new Date(start + 'T00:00:00');
      date.setDate(date.getDate() + slots[index]);
      // 第 2 轮起的同模板日 = 轻量补充日；全身模板每天本来就一样，不算「重复」，不该有轻量日。
      const light = templates.length > 1 && index >= templates.length;
      const picked = pickDay(template, {light});
      days.push({date: date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()),
        template, light, deload, exercises: picked.exercises, suggested: picked.suggested,
        prescription: {reps: repsRange, rir: rirRange}});
    });
    // 力量日之外留一次可选轻有氧（跑步/快走 20 分钟）：训练日志与周计划都原生支持距离+时长记录。
    // 6 练周没有完整休息日时不额外塞有氧；其余优先放在第一段休息日，避免连续高负荷。
    if (sessions <= 5) {
      const usedSlots = new Set(slots);
      const freeSlot = [...Array(7).keys()].find(index => !usedSlots.has(index));
      if (freeSlot !== undefined) {
        const cardioDate = new Date(start + 'T00:00:00');
        cardioDate.setDate(cardioDate.getDate() + freeSlot);
        days.push({
          date: cardioDate.getFullYear() + '-' + pad2(cardioDate.getMonth() + 1) + '-' + pad2(cardioDate.getDate()),
          template: 'cardio', light: false, deload: false, suggested: false,
          exercises: [{name: '跑步', sets: 0, reps: null, weight: null, durationMin: 20, distanceKm: null,
            cardio: true, role: 'cardio', gear: 'cardio', weightApprox: false, rpe: null,
            reason: '可选轻有氧：轻松跑或快走 20 分钟；腿累或没时间可直接跳过。'}],
          prescription: {reps: repsRange, rir: rirRange}
        });
      }
    }
    days.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    // 38 号 §2 的周组数自检：按「部位」统计一周总组数（不是按训练日），超上限就削。
    // 先删整块孤立（动作数 > 3 时），剩下用减组数消化，主复合不取消。
    const weeklyCap = goalPreset && Array.isArray(goalPreset.muscleSetsPerWeek) ? goalPreset.muscleSetsPerWeek[1] : 20;
    // 部位分类只有 exerciseBodyPart 一处（Phase 2 去重）：原来这里另有一套 familyOf 正则。
    const familyOf = exerciseBodyPart;
    const weeklyFor = family => days.reduce((sum, day) => sum + day.exercises
      .filter(item => familyOf(item.name) === family)
      .reduce((inner, item) => inner + item.sets, 0), 0);
    for (const family of ['push', 'pull', 'legs']) {
      let guard = 0;
      while (weeklyFor(family) > weeklyCap && guard++ < 80) {
        const flat = [];
        for (const day of days) day.exercises.forEach((item, idx) => {
          if (familyOf(item.name) === family) flat.push({day, idx, item});
        });
        if (!flat.length) break;
        const drop = flat.find(row => ['isolate', 'core'].includes(row.item.role) && row.day.exercises.length > 3);
        if (drop) { drop.day.exercises.splice(drop.idx, 1); continue; }
        const shrink = flat.filter(row => row.item.sets > 2).sort((a, b) => b.item.sets - a.item.sets)[0];
        if (!shrink) break;
        shrink.item.sets -= 1;
      }
    }
    for (const day of days) {
      day.weeklySets = {cap: weeklyCap, total: day.exercises.reduce((sum, item) => sum + item.sets, 0)};
    }
    // The analysis layer is optional: the generator still works without the library loaded.
    const reasons = typeof planWhy === 'function' ? planWhy({deload, suggested: days.some(day => day.suggested),
      templateId: 'push-day-template'}) : [];
    const preferredNames = [...new Set([...likedTokens, ...frequentTokens])];
    if (preferredNames.length) reasons.push({id: 'move-liked', text: '优先安排你的常练/喜欢动作：' + preferredNames.slice(0, 8).join('、') + '。', source: '你的动作偏好', confidence: 'high'});
    if (avoidTokens.length) reasons.push({id: 'move-avoid', text: '已避开你不想练的动作：' + avoidTokens.join('、') + '。', source: '你的动作偏好', confidence: 'high'});
    const prefNote = (likedTokens.length ? ' 已优先你的常练/喜欢动作：' + likedTokens.slice(0, 6).join('、') + '。' : '')
      + (avoidTokens.length ? ' 已避开不想练动作：' + avoidTokens.slice(0, 6).join('、') + '。' : '');
    const approxCount = days.reduce((sum, day) => sum + day.exercises.filter(item => item.weightApprox).length, 0);
    const deloadText = deloadReason === 'fatigue' ? '近期连续两次反馈「太累」，按减载周安排：负重 ×0.9、组数 −1。'
      : deloadReason === 'cycle' ? '已连续训练达到一个中周期，按减载周安排：负重 ×0.9、组数 −1。'
      : '本周负荷偏高（ACWR > 1.5），按减载周安排：负重 ×0.9、组数 −1。';
    const stressNote = stressedJoints.size ? ' 已避开关节高压力动作（' + [...stressedJoints].join('/') + '）并优先替代。' : '';
    return {startDate: start, sessions, deload, deloadReason, mesocycle, days, reasons, goal: goal || null,
      // 生成时真正用上的参数：给「这周这样排」弹窗与「为什么这样排」用，避免界面再猜一遍。
      applied: {minutes, moves, setCap, gear: gearKey, split, startTemplate: templates[startAt] || templates[0],
        bannedWords: bannedWords.slice(0, 6), stressedJoints: [...stressedJoints], likedMoves: likedTokens, avoidMoves: avoidTokens, frequentMoves: frequentTokens.slice(0, 12)},
      prescription: {reps: repsRange, rir: rirRange},
      note: deload
        ? deloadText + stressNote
        : '按双进阶安排：上次做到目标次数上沿就加重一档、次数回到下沿；未到上沿则保持重量把目标次数 +1；自重动作不加重，按次数进阶（次数到上沿再加 1 组）；另留一次可选轻有氧（跑步 20 分钟，可跳过）；'
          + (approxCount ? approxCount + ' 个动作没有历史，重量是按体重推算的起步值（带「约」），练完一次按实际校准。' : '重量按你最近 14 天的记录安排。') + prefNote + stressNote};
  }

  function trainingLibrary() {
    const lib = window.TRAINING_PRINCIPLES;
    return lib && Array.isArray(lib.rules) ? lib : null;
  }

  function libraryRule(id) {
    const lib = trainingLibrary();
    return lib ? lib.rules.find(rule => rule.id === id) || null : null;
  }

  function libraryDayTemplate(template) {
    const lib = trainingLibrary();
    const day = lib && lib.dayTemplates ? lib.dayTemplates[template] : null;
    return day && Array.isArray(day.exercises) ? day : null;
  }

  function libraryMoves(template) {
    const lib = trainingLibrary();
    return lib && lib.moves && Array.isArray(lib.moves[template]) ? lib.moves[template] : [];
  }

  function librarySourceLabel(sourceId) {
    const lib = trainingLibrary();
    const source = lib && lib.sources ? lib.sources.find(row => row.id === sourceId) : null;
    return source ? source.label + (source.level ? '（' + source.level + ' 级）' : '') : sourceId;
  }

  /** Why this week looks like this: the rules actually used, each carrying its source. */
  function planWhy(input) {
    const src = input || {};
    const reasons = [];
    const push = (id, text) => {
      const rule = libraryRule(id);
      reasons.push({id, text, source: rule ? librarySourceLabel(rule.source) : '', confidence: rule ? rule.confidence : '',
        sourceTier: rule ? rule.sourceTier || '' : '', confidenceLevel: rule ? rule.confidenceLevel || '' : ''});
    };
    if (src.deload) push('deload-rule', '本周按减载周排：负荷偏高时负重 ×0.9、组数 −1');
    else if (src.templateId) push(src.templateId, '动作顺序与组次来自三分化整理图（推/拉/腿各 5 个动作）');
    else push('split-3-rationale', '按三分化排：每部位每周约 1.5~2 次刺激，单次每个部位 6~10 组正式组');
    push('main-lift-rpe8', '主项守 RPE 8（留约 2 次余量），不做到力竭');
    push('isolation-failure', '单关节动作接近力竭，复合主项不追求力竭');
    if (src.suggested) push('volume-cap', '没有历史动作时用训练库建议动作，先按 3 组建立基线');
    return reasons;
  }

  function libraryLookup(question, max = 8) {
    const lib = trainingLibrary();
    if (!lib) return '';
    const text = String(question || '');
    const wanted = new Set();
    for (const route of LIBRARY_ROUTES) if (route.match.test(text)) route.tags.forEach(tag => wanted.add(tag));
    if (!wanted.size) return '';
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => {
      const index = order.indexOf(source);
      return index >= 0 ? index : 9;
    };
    const hits = lib.rules
      .filter(rule => (rule.tags || []).some(tag => wanted.has(tag)))
      .sort((a, b) => rank(a.source) - rank(b.source))
      .slice(0, max);
    // 只给规则本身，不带出处：模型不该在回答里报 BV 号或「口述 02:08」。
    return hits.map(rule => '[' + rule.topic + '] ' + rule.claim).join('\n');
  }

  /** Two short cues for today's template, taken from the transcript-level rules. */
  function libraryCues(template) {
    const lib = trainingLibrary();
    if (!lib) return [];
    const byTemplate = {
      push: ['lateral-raise-partial', 'rpe8-is-not-rm'],
      pull: ['rear-delt-neutral-grip', 'compound-deload-not-failure'],
      legs: ['leg-warmup-six-moves', 'rest-by-signal-not-calendar']
    };
    return (byTemplate[template] || [])
      .map(id => lib.rules.find(rule => rule.id === id))
      .filter(Boolean)
      .map(rule => rule.claim.split('；')[0]);
  }

  /** 去掉器械/姿态前缀，留下动作本体（卧推 / 硬拉 / 划船…），用来和训练库对名。 */
  function exerciseCore(name) {
    let text = String(name || '').replace(/\s+/g, '');
    const prefix = /^(杠铃|哑铃|器械|固定器械|固定|坐姿|站姿|俯身|仰卧|上斜|下斜|单臂|单手|双臂|绳索|钢线|高位|颈前|对握|平板|斜板|反握|正握|罗马尼亚|保加利亚|双杠)/;
    for (let i = 0; i < 2; i += 1) text = text.replace(prefix, '');
    return text.length >= 2 ? text : String(name || '').replace(/\s+/g, '');
  }

  /** 对名用的候选词：全名、逐层去掉器械/姿态前缀后的形态，以及被去掉的修饰词本身
   *  （哑铃上斜卧推 → 上斜卧推 / 卧推 / 上斜 / 哑铃），这样「上斜」这类线索也能命中。 */
  function cueTokens(name) {
    const raw = String(name || '').replace(/\s+/g, '');
    const prefix = /^(杠铃|哑铃|器械|固定器械|固定|坐姿|站姿|俯身|仰卧|上斜|下斜|单臂|单手|双臂|绳索|钢线|高位|颈前|对握|平板|斜板|反握|正握|罗马尼亚|保加利亚|双杠)/;
    const tokens = new Set([raw]);
    let text = raw;
    for (let i = 0; i < 3; i += 1) {
      const head = (text.match(prefix) || [])[0];
      if (!head || text.length - head.length < 2) break;
      tokens.add(head);
      text = text.slice(head.length);
      tokens.add(text);
    }
    return [...tokens].filter(token => token.length >= 2);
  }

  /** 一条要点别超过两行：到句号或 46 字为止。 */
  function trimCue(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    const first = clean.split('。')[0].split('；')[0].trim();
    if (first.length <= 46) return first;
    return first.slice(0, 46).replace(/[，、：]$/, '') + '…';
  }

  /** 从一条规则里挑「能照做」的那半句：先挑提到这个动作的分句，再挑有动作要求的，最后用第一句。 */
  function pickCueClause(text, tokens) {
    const parts = String(text || '').split(/[；。]/).map(part => part.trim()).filter(Boolean);
    const named = (tokens || []).length
      ? parts.find(part => tokens.some(token => part.indexOf(token) >= 0))
      : null;
    if (named) return named;
    const actionable = parts.find(part => /(要|别|先|可以|守|留|建议|每组|每次|次数|组数|RPE|激活|热身|握距|开肘|幅度|退阶|曲肘)/.test(part));
    return actionable || parts[0] || '';
  }

  /**
   * 动作要点跟着「那天实际要做的动作」走，命中顺序按「说得有多准」排：
   * ⓪ 带修饰的动作（上斜哑铃卧推）先用「上斜/上斜哑铃」这类词找，免得回落到泛泛的「卧推」；
   * ① 以这个动作开头的规则（「划船时过度肩胛后缩…」）；
   * ② 模板要点里点名这个动作的那条（上斜/深蹲/引体都覆盖得到）；
   * ③ 规则里提到它、且标签与今天的分化对得上；
   * ④ 都没有就返回 null，由调用方补通用提醒。
   */
  function cueForExercise(name, family) {
    const lib = trainingLibrary();
    if (!lib) return null;
    const raw = String(name || '').trim();
    if (!raw) return null;
    const core = exerciseCore(raw);
    const tokens = cueTokens(raw);
    const specific = raw.replace(/\s+/g, '') !== core ? tokens.filter(token => token !== core && token.indexOf(core) < 0) : [];
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => { const index = order.indexOf(source); return index < 0 ? 9 : index; };
    const rules = lib.rules || [];
    const startsWith = (rule, list) => list.some(token => String(rule.claim || '').indexOf(token) === 0);
    const mentions = (rule, list) => list.some(token => String(rule.claim || '').indexOf(token) >= 0);
    const bodyText = rule => trimCue(pickCueClause(rule.claim, [raw].concat(tokens)));
    // ⓪ 修饰词优先：长的先试（上斜卧推 > 上斜 > 哑铃），免得回落到泛泛的「卧推」
    if (specific.length) {
      const ordered = specific.slice().sort((a, b) => b.length - a.length);
      for (const token of ordered) {
        const head = rules
          .filter(rule => String(rule.claim || '').indexOf(token) === 0)
          .sort((a, b) => rank(a.source) - rank(b.source));
        if (head.length) {
          const text = bodyText(head[0]);
          if (text) return {name: raw, text};
        }
      }
      for (const token of ordered) {
        for (const key of Object.keys(lib.dayTemplates || {})) {
          const hit = (lib.dayTemplates[key].cues || []).find(cue => String(cue).indexOf(token) >= 0);
          if (hit) {
            const text = trimCue(hit);
            if (text) return {name: raw, text};
          }
        }
      }
    }
    // ① 以动作本体/全名开头的规则
    const heads = rules.filter(rule => startsWith(rule, tokens)).sort((a, b) => rank(a.source) - rank(b.source));
    if (heads.length) {
      const text = bodyText(heads[0]);
      if (text) return {name: raw, text};
    }
    // ② 模板要点里点名这个动作的
    const templates = lib.dayTemplates || {};
    for (const key of Object.keys(templates)) {
      const hit = (templates[key].cues || []).find(cue => mentions({claim: cue}, tokens));
      if (hit) {
        const text = trimCue(hit);
        if (text) return {name: raw, text};
      }
    }
    // ③ 规则里提到它、且标签与分化对得上
    const tagged = rules
      .filter(rule => (family || []).some(tag => (rule.tags || []).indexOf(tag) >= 0) && mentions(rule, tokens))
      .sort((a, b) => rank(a.source) - rank(b.source));
    if (tagged.length) {
      const text = bodyText(tagged[0]);
      if (text) return {name: raw, text};
    }
    return null;
  }

  /** 计划某一天的要点：最多 3 条，每条点名对应的动作；命中不足时补通用提醒。 */
  function libraryCuesFor(day) {
    if (!day) return [];
    const family = {push: ['push', 'shoulder', 'main', 'intensity'], pull: ['pull', 'shoulder', 'main', 'intensity'], legs: ['legs', 'warmup', 'main', 'intensity']}[day.template] || [];
    const out = [];
    const seen = new Set();
    for (const item of (day.exercises || [])) {
      const cue = cueForExercise(item && item.name, family);
      if (!cue || !cue.text || seen.has(cue.text)) continue;
      seen.add(cue.text);
      out.push(cue);
      if (out.length >= 3) break;
    }
    if (out.length < 3) {
      for (const item of (day.exercises || [])) {
        if (out.length >= 3) break;
        const name = String(item && item.name || '').trim();
        if (!name || out.some(cue => cue.name === name)) continue;
        out.push({name, text: '做到接近力竭前停；动作变形就结束这一组'});
      }
    }
    return out;
  }

  /** Which library rule answers the weakest metric of the day. */
  function libraryRuleForMetric(key) {
    const map = {calories: 'weekly-rate', protein: 'protein-preserve', fat: 'protein-preserve',
      training: 'split-3-rationale', sleep: 'sleep-deficit'};
    return libraryRule(map[key] || '');
  }

  /** Compact digest for the question payload: priority order, one line per rule. */
  function librarySummary(max = 6) {
    const lib = trainingLibrary();
    if (!lib) return '';
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => {
      const row = lib.sources.find(item => item.id === source);
      const index = order.indexOf(source);
      return index >= 0 ? index : (row && Number.isFinite(row.priority) ? row.priority : 9);
    };
    return lib.rules.slice()
      .sort((a, b) => rank(a.source) - rank(b.source))
      .slice(0, max)
      .map(rule => '[' + rule.topic + '·P' + (rank(rule.source) + 1) + '] ' + rule.claim
        + (rule.video ? '（视频 ' + rule.video.bvid + '，' + Math.round(rule.video.seconds / 60) + ' 分钟：' + rule.video.title + '）' : ''))
      .join('\n');
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  /** "Today's three things" card: training, cooking oil and weight in one submit. */
  /** Strength movements worth recognising without a model. */
  const DRAFT_MOVES = ['卧推', '上斜卧推', '哑铃卧推', '深蹲', '硬拉', '罗马尼亚硬拉', '腿举', '划船', '杠铃划船', '哑铃划船',
    '引体向上', '高位下拉', '肩推', '推举', '侧平举', '弯举', '面拉', '绳索下压', '双杠臂屈伸', '腿弯举', '腿屈伸', '提踵', '卷腹', '平板支撑'];
  /** Training drafts are parsed by parseDraft + the parseTrainingDraft wrapper further down this fragment. */

  function renderTrainingDraft(draft) {
    const box = $('#chat-training-draft');
    if (!box) return;
    if (!draft) { box.hidden = true; box.innerHTML = ''; return; }
    const isMeal = draft.kind === 'meal';
    // 问答框里的一句话可能落在六类记录上，标题跟着品类走（写入仍由 applyDraft 按 kind 分流）。
    const title = '识别到' + (DRAFT_KINDS[draft.kind] || '记录') + (isMeal || draft.kind === 'training' ? '草稿' : '记录');
    const missing = isMeal
      ? '<p class="fine-print">会带入现有餐食表单；生成估算预览并确认后才会写入，不会直接落库。</p>'
      : draft.kind === 'training'
        ? draft.missing.length
          ? '<p class="fine-print">还缺：' + esc(draft.missing.join('、')) + '。可以先写入，稍后在训练日志里补；也可以点「补充信息」再改这句描述。</p>'
          : '<p class="fine-print">信息齐全，确认后会写入当天的训练记录。</p>'
        : '<p class="fine-print">确认后会写入当天的记录；写错了可以在卡片上撤销。</p>';
    box.hidden = false;
    const draftIcon = ({weight:'body', sleep:'reminder', water:'growth', meal:'meal', training:'training', steps:'growth', plan:'summary'})[draft.kind] || 'summary';
    box.innerHTML = `<div class="card training-draft draft-surface" data-draft-kind="${esc(draft.kind || '')}"><header class="draft-head"><span class="draft-signature" aria-hidden="true">${uiIcon(draftIcon)}</span><h2>${title}</h2><span class="tag draft-status">待确认</span></header>`
      + `<p><strong>${esc(draft.date)}</strong> · ${esc(draftSummary(draft))}</p>` + missing
      + `<div class="draft-actions"><button type="button" class="button primary" data-draft-confirm="1">${isMeal ? '去确认餐食' : '写入记录'}</button>`
      + `<button type="button" class="button subtle" data-draft-cancel="1">取消</button></div></div>`;
  }

  const PLATEAU_SPAN_KG = 0.2;

  const DRAFT_KINDS = {training: '训练', weight: '体重', sleep: '睡眠', steps: '步数', water: '饮水', plan: '计划', meal: '餐食'};

  /**
   * One sentence -> one draft. Recognises training, weight, sleep, steps and water.
   * Returns {kind, date, rows, missing, payload} or null. Pure: no DOM, no state.
   */
  function parseDraft(text, baseDate) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const pad2 = n => String(n).padStart(2, '0');
    const shift = (day, delta) => {
      const [y, m, d] = String(day).split('-').map(Number);
      const date = new Date(y, m - 1, d + delta);
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    };
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(baseDate || '')) ? baseDate : new Date().toISOString().slice(0, 10);
    let date = today;
    const explicit = raw.match(/(\d{4})[\-\/](\d{1,2})[\-\/](\d{1,2})/) || raw.match(/(\d{1,2})月(\d{1,2})[日号]?/);
    if (explicit) {
      const year = explicit[3] ? Number(explicit[1]) : Number(today.slice(0, 4));
      const month = explicit[3] ? Number(explicit[2]) : Number(explicit[1]);
      const day = explicit[3] ? Number(explicit[3]) : Number(explicit[2]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) date = year + '-' + pad2(month) + '-' + pad2(day);
    } else if (/大前天/.test(raw)) date = shift(today, -3);
    else if (/前天/.test(raw)) date = shift(today, -2);
    else if (/昨天|昨晚|昨日/.test(raw)) date = shift(today, -1);

    const planned = /(打算|计划|准备|明天|后天|下周|要不要|该不该|想做)/.test(raw);

    // --- plain measurements ---------------------------------------------------------------------
    const weight = raw.match(/(\d{2,3}(?:\.\d)?)\s*(?:kg|公斤|千克)/) || raw.match(/(?:体重|称了|称重|重量)\s*(?:是|有|为|[:：])?\s*(\d{2,3}(?:\.\d)?)/);
    if (weight && /(体重|称了|称重|重量)/.test(raw) && !/(跑了|跑步|卧推|深蹲|硬拉|引体)/.test(raw)) {
      const value = Number(weight[1]);
      if (value >= 20 && value <= 400) return {kind: 'weight', date, rows: [{label: '体重', value: value + ' kg'}], missing: [], payload: {weight: value}};
    }
    const sleep = raw.match(/(\d+(?:\.\d+)?)\s*(?:个)?(?:小时|h|H)/);
    if (sleep && /(睡|睡眠)/.test(raw)) {
      const value = Number(sleep[1]);
      if (value > 0 && value <= 24) return {kind: 'sleep', date, rows: [{label: '睡眠', value: value + ' 小时'}], missing: [], payload: {sleep: value}};
    }
    const steps = raw.match(/(\d{3,6})\s*步/);
    if (steps) return {kind: 'steps', date, rows: [{label: '步数', value: Number(steps[1]).toLocaleString() + ' 步'}], missing: [], payload: {steps: Number(steps[1])}};
    const water = raw.match(/(\d+(?:\.\d+)?)\s*(?:升|L|l|毫升|ml|ML)/);
    if (water && /(喝|饮水|水)/.test(raw)) {
      const isMl = /毫升|ml|ML/.test(water[0]);
      const value = isMl ? Number(water[1]) / 1000 : Number(water[1]);
      if (value > 0 && value <= 10) return {kind: 'water', date, rows: [{label: '饮水', value: value.toFixed(1) + ' L'}], missing: [], payload: {water: Math.round(value * 1000)}};
    }

    // --- training -------------------------------------------------------------------------------
    const runWord = /(跑步|慢跑|跑了|晨跑|夜跑|快走|跑完)/.test(raw);
    const moveHit = DRAFT_MOVES.find(name => raw.includes(name)) || '';
    const strengthWord = /(组|次|kg|公斤|千克|举|推|拉|蹲)/.test(raw);
    if (!runWord && !moveHit && !/(练了|训练了|做了)/.test(raw)) {
      if (!(strengthWord && /组|kg|公斤/.test(raw))) return null;
    }
    const exercises = [];
    const rows = [];
    const missing = [];
    if (runWord) {
      const distance = raw.match(/(\d+(?:\.\d+)?)\s*(?:km|KM|Km|公里|千米)/);
      const minutes = raw.match(/(\d+)\s*(?:分钟|min)/);
      const clock = raw.match(/(\d{1,2}):(\d{2})/);
      const item = {name: '跑步', sets: null, reps: null, weight: null, distanceKm: distance ? Number(distance[1]) : null,
        durationMin: minutes ? Number(minutes[1]) : clock ? Number(clock[1]) * 60 + Number(clock[2]) : null};
      exercises.push(item);
      if (item.distanceKm === null) missing.push('距离（km）');
      if (item.durationMin === null) missing.push('时长（分钟）');
      rows.push({label: '跑步', value: [item.distanceKm !== null ? item.distanceKm + ' km' : '待补距离', item.durationMin !== null ? item.durationMin + ' 分钟' : '待补时长'].join(' · ')});
    }
    if (moveHit) {
      const clauses = raw.split(/[，,；;。、]/).filter(Boolean);
      for (const clause of clauses) {
        const name = DRAFT_MOVES.find(move => clause.includes(move));
        if (!name) continue;
        const sets = clause.match(/(\d+)\s*组/);
        const reps = clause.match(/(\d+)\s*[次下个]/);
        const weightHit = clause.match(/(\d+(?:\.\d+)?)\s*(?:kg|KG|Kg|公斤|千克)/);
        const item = {name, sets: sets ? Number(sets[1]) : null, reps: reps ? Number(reps[1]) : null,
          weight: weightHit ? Number(weightHit[1]) : null, distanceKm: null, durationMin: null};
        exercises.push(item);
        if (!sets || !reps) missing.push(name + ' 的组数/次数');
        rows.push({label: name, value: [item.sets !== null ? item.sets + ' 组' : '待补组数', item.reps !== null ? '× ' + item.reps + ' 次' : '待补次数', item.weight !== null ? item.weight + ' kg' : ''].filter(Boolean).join(' ')});
      }
    }
    if (!exercises.length) return null;
    if (planned && !/今天|昨天|前天|\d/.test(raw)) return null;
    const template = /(腿|深蹲|硬拉|提踵|腿举)/.test(raw) ? 'legs' : /(拉|划船|引体|下拉|弯举)/.test(raw) ? 'pull' : /(推|卧推|肩推|侧平举)/.test(raw) ? 'push' : 'other';
    return {kind: 'training', date, rows, missing, payload: {template, exercises}};
  }

  /** The one live parser: a training-only view over parseDraft; call sites and tests rely on the {payload:{exercises}} shape. */
  function parseTrainingDraft(text, baseDate) {
    const draft = parseDraft(text, baseDate);
    return draft && draft.kind === 'training' ? draft : null;
  }


  function draftSummary(draft) {
    if (!draft) return '';
    return (draft.rows || []).map(row => row.label + ' ' + row.value).join('；');
  }


  /**
   * Plateau: three weekly means and the last two barely differ.
   * weekly: [{week:'YYYY-MM-DD', mean:number}] sorted oldest first.
   */
  function plateauFromWeekly(weekly) {
    const rows = (weekly || []).filter(row => row && Number.isFinite(Number(row.mean)));
    if (rows.length < 3) return null;
    const last3 = rows.slice(-3);
    const span = Math.abs(last3[2].mean - last3[0].mean);
    return {weeks: 3, span: Math.round(span * 100) / 100, plateau: span < PLATEAU_SPAN_KG,
      from: last3[0].week, to: last3[2].week, mean: last3[2].mean};
  }

  /** The model-free one-liner used when a request does not need an LLM at all. */
  function localCoachLine(check) {
    if (!check) return '';
    return check.action || '';
  }

  /** Weekly mean weights, oldest first, for plateau detection. */
  function weeklyWeightMeans() {
    const byWeek = new Map();
    for (const row of (state.measurements || [])) {
      if (!row || !validDate(row.date)) continue;
      // 未来日期的体重（错录/补记）不能进平台期：看的是截至 activeDate 的历史。
      if (row.date > activeDate) continue;
      const weight = number(row.weight);
      if (weight === null || weight <= 0) continue;
      const date = new Date(row.date + 'T00:00:00');
      if (Number.isNaN(date.getTime())) continue;
      const monday = new Date(date);
      monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      const week = localDate(monday);
      if (!byWeek.has(week)) byWeek.set(week, []);
      byWeek.get(week).push(weight);
    }
    return [...byWeek.entries()].sort((a, b) => a[0].localeCompare(b[0]))
      .map(([week, values]) => ({week, mean: Math.round(values.reduce((sum, v) => sum + v, 0) / values.length * 10) / 10}));
  }
  /** 0 = Monday … 6 = Sunday. */
  function weekdayIndex(day) {
    const date = new Date(day + 'T00:00:00');
    return Number.isNaN(date.getTime()) ? 0 : (date.getDay() + 6) % 7;
  }

  /** The plan currently on screen; the schedule button writes exactly this. */
  let lastWeekPlan = null;
  /** 周条上被点开的那一天；空着就默认今天。 */
  let weekDetailDay = null;

  /** 周条下方的一行详情：那天记录了什么、计划是什么。 */
  function weekDetailHtml(day, plan) {
    if (!day) return '';
    // 「今天」只留给日历上的今天：周条已经能切到别的一天，这里再无条件写「今天」就会自相矛盾。
    const prefix = (day === localDate() ? '今天' : day.slice(5)) + ' · ';
    // 今天的动作已经在上方训练封面里逐项列出，周条下方只留指路，不重复一遍长句。
    if (day === activeDate) return prefix + '训练内容已列在上方；点其他日期预览当天安排';
    const items = exercisesFor(day).filter(item => item && item.name);
    const planDay = (plan && Array.isArray(plan.days) ? plan.days : []).find(item => item.date === day) || null;
    if (items.length) {
      return prefix + '已记录 ' + items.length + ' 个动作 · '
        + items.slice(0, 3).map(item => item.name).join('、') + (items.length > 3 ? ' 等' : '');
    }
    if (planDay) {
      const label = TRAINING_TEMPLATES[planDay.template] || planDay.template;
      const all = planDay.exercises || [];
      const names = all.slice(0, 3).map(item => item.name).join('、');
      // 「建议」跟着走进周条详情：这些动作来自训练库（那天还没有记录），别让用户以为是自己的历史。
      const hint = planDay.suggested ? '（训练库建议）' : '';
      return prefix + label + hint + (names ? ' · ' + names + (all.length > 3 ? ' 等 ' + all.length + ' 个' : '') : ' · 动作待定');
    }
    return prefix + '休息';
  }


  /** Two weeks of history -> next week's sessions, with a deload when the load ran hot. */
  const PLAN_PREFS_KEY = "qingheng.planPrefs";
  /** 器械偏好的中文名；直接把 barbell 丢给模型它会不确定。mixed = 综合。 */
  const GEAR_LABELS = {mixed: "综合（杠铃、哑铃、固定器械、自重都可用）", barbell: "杠铃为主", dumbbell: "哑铃为主", machine: "固定器械", body: "自重"};
  /** 用户偏好：没有设置就不生成方案。 */
  function planPrefs() {
    try { const raw = localStorage.getItem(PLAN_PREFS_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
  }
  function savePlanPrefs(prefs) {
    try { localStorage.setItem(PLAN_PREFS_KEY, JSON.stringify(prefs)); } catch { }
    // 收进 state.json：换新手机导入备份后周计划偏好还在；localStorage 此时是空的。
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({planPrefs: prefs ?? null, aiPlans: collectedAiPlans()});
  }
  /** 「常练 / 不想练」动作：顿号、逗号、分号、斜杠或空白分隔，去重后每条最多 24 字、各留 20 条。 */
  function parseMoveList(value) {
    const seen = new Set(), out = [];
    for (const raw of String(value || '').split(/[、,，;；/／\s]+/)) {
      const name = raw.trim().slice(0, 24);
      if (name.length < 2 || seen.has(name)) continue;
      seen.add(name); out.push(name);
      if (out.length >= 20) break;
    }
    return out;
  }
  /** 已保存的训练安排压成一行：折叠后仍要知道「每周几天、怎么分、用什么器械、每次多久」。 */
  const PLAN_SPLIT_LABELS = {ppl: "推拉腿", ul: "上下肢", fb: "全身"};
  const PLAN_GEAR_LABELS = {mixed: "综合", barbell: "杠铃", dumbbell: "哑铃", machine: "固定器械", body: "自重"};
  function planPrefsSummary(prefs) {
    if (!prefs) return "";
    const days = Number(prefs.days) > 0 ? Number(prefs.days) : 3;
    const split = PLAN_SPLIT_LABELS[prefs.split] || "推拉腿";
    const gear = PLAN_GEAR_LABELS[prefs.gear] || "综合";
    const minutes = Number(prefs.minutes) > 0 ? Number(prefs.minutes) : 45;
    const liked = Array.isArray(prefs.likedMoves) ? prefs.likedMoves.length : 0;
    const avoid = Array.isArray(prefs.avoidMoves) ? prefs.avoidMoves.length : 0;
    return "每周 " + days + " 练 · " + split + " · " + gear + " · " + minutes + " 分钟"
      + (liked ? " · 常练 " + liked : "") + (avoid ? " · 避开 " + avoid : "");
  }

  function installPlanPrefs() {
    const box = $("#plan-prefs");
    if (!box) return;
    const chipsOf = name => $$(`[data-pref="${name}"] .pref-chip`);
    const mark = (name, value) => chipsOf(name).forEach(chip => {
      chip.setAttribute("aria-pressed", String(chip.dataset.value) === String(value) ? "true" : "false");
    });
    const read = name => {
      const on = chipsOf(name).find(chip => chip.getAttribute("aria-pressed") === "true");
      return on ? on.dataset.value : null;
    };
    // 器械默认「综合」：不限单一器材，交给模型混用。
    const markSaved = saved => {
      mark("days", saved && saved.days ? saved.days : 3);
      mark("split", (saved && saved.split) || "ppl");
      mark("gear", (saved && saved.gear) || "mixed");
      mark("minutes", (saved && saved.minutes) || 45);
    };
    markSaved(planPrefs());
    const summary = $("#plan-prefs-summary"), edit = $("#pref-edit");
    const regen = $("#pref-regen"), save = $("#pref-save"), requestBox = $("#plan-request");
    const likedBox = $("#pref-liked-moves"), avoidBox = $("#pref-avoid-moves");
    // 训练要求跟着偏好一起存：换手机、切日期都还在；取消编辑时也要还原成已保存的那句。
    const readRequest = () => String((requestBox && requestBox.value) || "").trim().slice(0, 200);
    const paintRequest = () => {
      if (requestBox) requestBox.value = String((planPrefs() || {}).request || "");
      const saved = planPrefs() || {};
      if (likedBox) likedBox.value = Array.isArray(saved.likedMoves) ? saved.likedMoves.join("、") : "";
      if (avoidBox) avoidBox.value = Array.isArray(saved.avoidMoves) ? saved.avoidMoves.join("、") : "";
    };
    paintRequest();
    // 摘要跟着 chips 走：展开改选项时上方摘要也换成新值，收起时才不会「看着没变」。
    const paintSummary = () => {
      const saved = planPrefs();
      if (!summary) return;
      if (!saved) { summary.hidden = true; summary.textContent = ""; return; }
      summary.textContent = planPrefsSummary({
        days: Number(read("days")) || saved.days,
        split: read("split") || saved.split,
        gear: read("gear") || saved.gear,
        minutes: Number(read("minutes")) || saved.minutes
      });
    };
    /** 收起 = 放弃这次改动：chips 与要求都回到已保存的偏好。 */
    const restoreSaved = () => {
      markSaved(planPrefs());
      paintRequest();
      paintSummary();
    };
    for (const name of ["days", "split", "gear", "minutes"]) {
      chipsOf(name).forEach(chip => {
        if (chip.dataset.wired) return;
        chip.dataset.wired = "1";
        chip.addEventListener("click", () => { mark(name, chip.dataset.value); paintSummary(); });
      });
    }
    // 收起时是一行摘要 + 两个动作；展开后同一位置变成「取消」——不再出现「点进来就出不去」。
    const setCollapsed = collapsed => {
      box.hidden = collapsed;
      const has = !!planPrefs();
      if (summary) { summary.hidden = !has; paintSummary(); }
      if (edit) {
        edit.hidden = !has;
        edit.textContent = collapsed ? "改偏好" : "取消";
        edit.setAttribute("aria-expanded", String(!collapsed));
        edit.setAttribute("aria-label", collapsed ? "改训练偏好" : "取消训练偏好编辑，改动不保存");
        edit.setAttribute("title", collapsed ? "改频率 / 分化 / 器械 / 时长" : "取消编辑，改动不保存");
      }
      // 「换一套」只在收起时出现：展开时它和「生成本周计划」太像，会分不清。
      // 全身模板每天一样，轮换不出新排法，此时干脆不显示这个按钮。
      if (regen) regen.hidden = !has || !collapsed || String((planPrefs() || {}).split) === "fb";
    };
    setCollapsed(!!planPrefs());
    if (edit && !edit.dataset.wired) {
      edit.dataset.wired = "1";
      edit.addEventListener("click", () => {
        if (box.hidden) {
          setCollapsed(false);
          // preventScroll：展开时卡片会变高，再把焦点抢到第一排按钮会把整页往上顶，
          // 用户刚点的位置就跑了（2026-11-23 真机复验踩到）。焦点给键盘用户，但别动滚动位置。
          const first = $("#plan-prefs .pref-chip");
          if (first) first.focus({preventScroll: true});
          return;
        }
        // 没点「保存」就收起，等于放弃改动：先把 chips 还原到已保存的偏好。
        restoreSaved();
        setCollapsed(true);
      });
    }
    if (regen && !regen.dataset.wired) {
      regen.dataset.wired = "1";
      regen.addEventListener("click", () => {
        regenerateWeekPlan({vary: true});
        const split = (planPrefs() || {}).split;
        const label = {push: "推", pull: "拉", legs: "腿", upper: "上肢", lower: "下肢", full: "全身"}[nextStartTemplate(split, weekVariation)] || "";
        notice("已换一套：本周从「" + label + "日」起排，之后的日期跟着轮换。偏好没变。");
      });
    }
    if (save && !save.dataset.wired) {
      save.dataset.wired = "1";
      save.addEventListener("click", async () => {
        const prefs = {
          days: Number(read("days")) || 3,
          split: read("split") || "ppl",
          gear: read("gear") || "mixed",
          minutes: Number(read("minutes")) || 45,
          request: readRequest(),
          likedMoves: parseMoveList(likedBox ? likedBox.value : ""),
          avoidMoves: parseMoveList(avoidBox ? avoidBox.value : "")
        };
        savePlanPrefs(prefs);
        // 保存偏好与生成本周安排是同一次动作：以前指纹没变就复用缓存，看起来像「点了没反应」。
        regenerateWeekPlan({fresh: true});
        setCollapsed(true);
        // 2026-11-24：生成不再只弹一句 toast——先给一屏「这周这样排」，把参数怎么落地说清再收工。
        const more = await showCoachSummary(prefs, lastWeekPlan);
        if (more) openPlanSheet();
      });
    }
  }

  /**
   * 今天页的「今日训练清单」：计划语义的唯一入口。三态——
   * 有 AI 清单：可勾选的镜像 + 完成度 + 一键加入训练记录；
   * 无清单但有记录：列出已记录动作（只报记录，不伪装成排好的顺序）；
   * 都没有：给「用 AI 排今天 / 看本周安排」两个入口。
   */
  /** 本周计划整体是否存在、今天那一节是什么——休息日与「还没排」是两件事，不能混成一句话。 */
  function weekPlanToday() {
    const weekStart = planStartDate();
    let plan = (lastWeekPlan && lastWeekPlan.days && lastWeekPlan.startDate === weekStart) ? lastWeekPlan : null;
    if (!plan) {
      const cached = readWeekPlanCache(weekStart);
      plan = cached && cached.plan ? cached.plan : null;
    }
    if (!plan) {
      try {
        const baselines = recentExerciseBaselines(14);
        const pref = prefsForPlan() || {};
        const sessions = Math.max(1, Math.min(6, Math.round(number(pref.days) || number(effectiveProfileForDate(activeDate).training) || 3)));
        const flag = (acwrFromDailyLoads(dailyLoads(28), activeDate) || {}).flag || "ok";
        plan = generateWeekPlan({startDate: weekStart, sessions, lastByExercise: baselines, acwrFlag: flag,
          mesocycle: typeof computeMesocycleState === 'function' ? computeMesocycleState(state.habits || [], weekStart, flag) : null,
          goal: (state.profile || {}).goal, split: pref.split, gear: pref.gear, minutes: pref.minutes,
          request: pref.request, startTemplate: typeof nextStartTemplate === "function" ? nextStartTemplate(pref.split) : ""});
        if (plan) writeWeekPlanCache(weekStart, {plan, fingerprint: weekPlanFingerprint(prefsForPlan(), baselines, sessions), savedAt: Date.now()});
      } catch { plan = null; }
    }
    return {hasPlan: !!(plan && plan.days), day: plan && plan.days ? plan.days.find(item => item.date === activeDate) || null : null};
  }
  /** 本周计划里「今天」那一节：与 weekPlanToday 共用同一个来源，不再各算一遍。 */
  function weekTodaySession() {
    return weekPlanToday().day;
  }
  /** 今天页只读已有缓存，不为了显示「今天该练」临时生成一份新计划。 */
  function cachedWeekPlan() {
    const cached = readWeekPlanCache(planStartDate());
    return cached && cached.plan && Array.isArray(cached.plan.days) ? cached.plan : null;
  }
  /**
   * 今天页的单一行动模型：只读、无网络、无写库。最多一个 primary 加两个 secondary。
   * 休息/未记录/不训练都不在这里被当成「漏练」；计划只来自已存在的周计划缓存。
   */
  function buildTodayAgenda(input) {
    const src = input || {};
    const meals = Array.isArray(src.meals) ? src.meals : [];
    const aiPlan = Array.isArray(src.aiPlan) ? src.aiPlan : [];
    const trainingState = trainingStateFor({
      exercises: src.exercises,
      habitTraining: src.habitTraining,
      profileTraining: src.profileTraining,
      hasPlan: src.hasPlan,
      planDay: src.planDay
    });
    const secondary = [];
    const addSecondary = item => {
      if (!item || secondary.length >= 2) return;
      if (secondary.some(row => row.id === item.id)) return;
      secondary.push(item);
    };
    let primary = null;

    if (src.isToday === false) {
      if (!meals.length) {
        primary = {
          id: 'meal', kind: 'meal', label: '补记一餐', target: 'meal-text',
          mealSlot: src.mealSlot || 'lunch', reason: '这一天还没有餐食记录'
        };
      }
      if (src.sleepMissing) addSecondary({id: 'sleep', kind: 'sleep', label: '补睡眠', target: 'habit-sleep'});
      if (src.weightMissing) addSecondary({id: 'weight', kind: 'weight', label: '补体重', target: 'measurement-weight'});
      return {primary, secondary, state: trainingState};
    }

    const trainingAvailable = trainingState !== 'disabled';
    if (trainingAvailable) {
      const pending = aiPlan.filter(item => item && !item.done);
      if (pending.length) {
        const started = aiPlan.some(item => item && item.done);
        primary = {
          id: 'training-next', kind: 'training',
          label: started ? '继续今天的训练' : '按今天的顺序开始训练',
          target: 'ai-plan', reason: `${pending.length} 个动作还没完成`
        };
      }
    }

    const missing = Array.isArray(src.missingMeals) ? src.missingMeals : [];
    if (!primary && missing.length) {
      const names = missing.map(item => item.label).join('、');
      primary = {
        id: 'meal-missing', kind: 'meal', label: `补记${names}`,
        target: 'meal-text', mealSlot: missing[0].key, reason: '按现在的时段还没有看到记录'
      };
    }
    if (!primary && trainingAvailable && trainingState === 'planned') {
      primary = {
        id: 'training-plan', kind: 'training', label: '记录今天的训练',
        target: 'training-form', reason: '今天有安排，还没有动作记录'
      };
    }
    if (!primary && !meals.length) {
      primary = {
        id: 'meal-first', kind: 'meal', label: '记下今天的一餐',
        target: 'meal-text', mealSlot: src.mealSlot || 'lunch', reason: '今天还没有餐食记录'
      };
    }
    if (!primary && src.proteinGap > 0) {
      primary = {
        id: 'protein-gap', kind: 'meal',
        label: `下一餐补蛋白（还差 ${Math.round(src.proteinGap)} g）`,
        target: 'meal-text', mealSlot: src.mealSlot || 'lunch',
        reason: '蛋白质还没到目标'
      };
    }

    if (src.sleepMissing) addSecondary({id: 'sleep', kind: 'sleep', label: '补睡眠', target: 'habit-sleep'});
    if (src.weightMissing) addSecondary({id: 'weight', kind: 'weight', label: '补体重', target: 'measurement-weight'});
    return {primary, secondary, state: trainingState};
  }
  /** Current-page adapter: gathers state, cache and today's clock for the pure builder. */
  function todayAgendaState() {
    const today = localDate();
    const plan = cachedWeekPlan();
    const planDay = plan && Array.isArray(plan.days) ? plan.days.find(item => item && item.date === activeDate) || null : null;
    const habit = habitRowFor(activeDate) || {};
    const exercises = exercisesFor(activeDate);
    const meals = (state && Array.isArray(state.meals) ? state.meals : []).filter(row => row && row.date === activeDate);
    const measurement = measurementRowFor(activeDate) || {};
    const profile = effectiveProfileForDate(activeDate);
    const totals = totalsFor(meals);
    const proteinMin = number(profile.proteinMin);
    const protein = number(totals.protein);
    const proteinGap = proteinMin !== null && protein !== null && protein < proteinMin ? Math.round((proteinMin - protein) * 10) / 10 : 0;
    const currentMealSlot = typeof defaultMealTypeFor === 'function' ? defaultMealTypeFor(nowClock()) : 'lunch';
    let aiPlan = [];
    if (activeDate === today && typeof aiPlanStore === 'function') {
      try {aiPlan = aiPlanStore(activeDate) || [];} catch {aiPlan = [];}
    }
    return buildTodayAgenda({
      isToday: activeDate === today,
      meals, exercises,
      habitTraining: habit.training,
      profileTraining: state && state.profile ? state.profile.training : '',
      hasPlan: !!plan,
      planDay,
      missingMeals: activeDate === today ? missingMealSlots(activeDate, new Date()) : [],
      aiPlan,
      mealSlot: currentMealSlot,
      sleepMissing: number(habit.sleep) === null,
      weightMissing: number(measurement.weight) === null,
      proteinGap
    });
  }
  /** 把周计划今天那一节写进今日清单，两处入口（今日页 / 记录页）共用。 */
  async function adoptWeekDay() {
    const day = weekTodaySession();
    if (!day || !day.exercises.length) { notice("今天的安排是空的，没有可采纳的动作。"); return; }
    // 覆盖前先问：用户可能刚用 AI 排过一份，替换掉要他自己点头。
    const existing = aiPlanStore(activeDate) || [];
    if (existing.length) {
      const go = await askConfirm("今天已有一份清单（" + existing.length + " 个动作）。要用本周安排替换它吗？",
        {title: "替换今日清单", ok: "替换", cancel: "保留原来的"});
      if (!go) return;
    }
    const plan = day.exercises.map(item => ({
      name: String(item.name || "").slice(0, 60),
      sets: number(item.sets) > 0 ? number(item.sets) : 0,
      reps: number(item.reps) > 0 ? number(item.reps) : 0,
      weight: number(item.weight) > 0 ? number(item.weight) : null,
      ...(item.weightApprox ? {weightApprox: true} : {}),
      reason: "",
      source: "week",
      done: false
    })).filter(item => item.name);
    if (!plan.length) { notice("今天的安排是空的，没有可采纳的动作。"); return; }
    aiPlanStore(activeDate, plan);
    if (typeof renderAiPlan === "function") renderAiPlan();
    renderAdviceOrder();
    renderWeekPlan();
    notice("已把今天这节采纳到今日清单，可以逐项勾选执行。");
  }
  function renderAdviceOrder() {
    const box = $("#training-advice-order");
    if (!box) return;
    if (!box.dataset.todayWired) {
      box.dataset.todayWired = "1";
      box.addEventListener("click", event => {
        const log = event.target.closest("[data-today-log]");
        if (log) {
          event.preventDefault();
          const plan = typeof aiPlanStore === "function" ? (aiPlanStore(activeDate) || []) : [];
          if (typeof startLoggingFromPlan === "function") startLoggingFromPlan(plan[Number(log.dataset.todayLog)]).catch(() => {});
          return;
        }
        const done = event.target.closest("[data-today-done]");
        if (done) {
          const plan = typeof aiPlanStore === "function" ? (aiPlanStore(activeDate) || []) : [];
          const index = Number(done.dataset.todayDone);
          if (!plan[index]) return;
          // 勾选即记录（1.5.21）走 togglePlanDone 的唯一入口：它会写一条训练记录、回写 done、重绘表单。
          // 2026-11-23 Phase 2 修：这里曾直接改 aiPlanStore 绕过了写库，勾了却什么都没记上。
          Promise.resolve(typeof togglePlanDone === "function" ? togglePlanDone(index, done.checked) : null)
            .then(() => renderAdviceOrder())
            .catch(error => {
              // 写库失败：把勾选框退回原状态，不留半条记录。
              done.checked = !done.checked;
              renderAdviceOrder();
              if (typeof notice === "function") notice(error && error.message ? error.message : "这次没记上，请重试。", true);
            });
          return;
        }
        const adopt = event.target.closest("[data-today-adopt]");
        if (adopt) { event.preventDefault(); adoptWeekDay(); return; }
        const addAll = event.target.closest("[data-today-add-all]");
        if (addAll) {
          const pending = (typeof aiPlanStore === "function" ? (aiPlanStore(activeDate) || []) : []).filter(item => !item.done);
          if (typeof addExercisesToToday === "function") addExercisesToToday(pending).catch(() => {});
          return;
        }
        const jump = event.target.closest("[data-today-plan]");
        if (jump) {
          // 「用 AI 排今天」就地排：跳页再让用户点第二次，是最伤直觉的一步。
          if (jump.dataset.todayPlan === "ai" && typeof askAiPlan === "function") {
            if (!externalConsent()) { notice("请先到「我的 → 数据与关于」开启外部模型授权。"); return; }
            askAiPlan(jump);
            return;
          }
          // 本周安排长在「训练」分段里：先切分段，再等卡片真的渲染出来再滚。
          // 原来只 switchTab + 80ms 后 scrollIntoView，记录页此刻还停在饮食分段，滚动打空。
          // 2026-11-27：#ai-plan 卡片 11-22 已删除，AI 清单直接播进执行区，跳转目标改为 #training-log。
          const wantAi = jump.dataset.todayPlan === "ai";
          switchTab("records", true);
          const jumpToPlan = (attempt = 0) => {
            if (typeof switchRecordPanel === "function") switchRecordPanel("training");
            const target = $(wantAi ? "#training-log" : "#week-plan-card");
            if (target) {
              target.scrollIntoView({block: "start", behavior: "smooth"});
              if (typeof flashTarget === "function") flashTarget(target);
              return;
            }
            if (attempt < 12) setTimeout(() => jumpToPlan(attempt + 1), 100);
          };
          setTimeout(() => jumpToPlan(), 60);
        }
      });
    }
    const plan = typeof aiPlanStore === "function" ? aiPlanStore(activeDate) : null;
    const items = exercisesFor(activeDate).filter(item => item && item.name);
    if (plan && plan.length) {
      const doneCount = plan.filter(item => item.done).length;
      const pending = plan.length - doneCount;
      const rows = plan.map((item, index) => {
        const dose = [item.sets ? item.sets + " 组" : "", item.reps ? item.reps + " 次" : "", item.weight ? item.weight + " kg" : ""].filter(Boolean).join(" × ");
        return "<li class=\"adv-plan-li\"><label class=\"adv-plan-item\"><input type=\"checkbox\" data-today-done=\"" + index + "\"" + (item.done ? " checked" : "") + ">"
          + "<span class=\"adv-name\">" + esc(item.name) + "</span>" + (dose ? "<span class=\"adv-dose\">" + esc(dose) + "</span>" : "") + "</label>"
          + "<button type=\"button\" class=\"text-button adv-plan-log\" data-today-log=\"" + index + "\" aria-label=\"记录" + esc(item.name) + "\">记录</button></li>";
      }).join("");
      box.hidden = false;
      box.innerHTML = "<h3 class=\"plan-sub\">今日清单 · " + doneCount + "/" + plan.length + " 完成</h3><ol class=\"adv-order-list\">" + rows + "</ol>"
        + (pending ? "<div class=\"button-row\"><button type=\"button\" class=\"button subtle\" data-today-add-all>把未完成的加入训练记录</button></div>" : "<p class=\"fine-print\">清单已全部完成。</p>")
        + "<p class=\"fine-print\">编辑清单请到「记录 → 训练计划」。</p>";
      return;
    }
    if (!items.length) {
      const weekInfo = weekPlanToday();
      const weekDay = weekInfo.day;
      if (weekInfo.hasPlan && (!weekDay || !weekDay.exercises.length)) {
        // 排过周计划、今天就是休息日——直说休息，别用「还没有训练清单」这种暗示漏排的说法。
        box.hidden = false;
        box.innerHTML = "<h3 class=\"plan-sub\">今天按本周安排是休息日</h3>"
          + "<p class=\"fine-print\">想练也可以临时排一份，不会改动本周安排。</p>"
          + "<div class=\"button-row\"><button type=\"button\" class=\"button subtle\" data-today-plan=\"ai\">临时用 AI 排今天</button>"
          + "<button type=\"button\" class=\"button subtle\" data-today-plan=\"week\">看本周安排</button></div>";
        return;
      }
      if (weekDay && weekDay.exercises.length) {
        const names = weekDay.exercises.map(item => item.name).slice(0, 4).join("、");
        box.hidden = false;
        box.innerHTML = "<h3 class=\"plan-sub\">本周计划今天 · " + esc(TRAINING_TEMPLATES[weekDay.template] || weekDay.template) + "</h3>"
          + "<p class=\"fine-print\">" + esc(names) + (weekDay.exercises.length > 4 ? " 等 " + weekDay.exercises.length + " 个动作" : "") + "</p>"
          + "<div class=\"button-row\"><button type=\"button\" class=\"button primary\" data-today-adopt>把今天加入清单</button></div>";
        return;
      }
      box.hidden = false;
      box.innerHTML = "<p class=\"muted\">今天还没有训练清单；想练的时候再排也来得及。</p>"
        + "<div class=\"button-row\"><button type=\"button\" class=\"button subtle\" data-today-plan=\"ai\">用 AI 排今天</button>"
        + "<button type=\"button\" class=\"button subtle\" data-today-plan=\"week\">看本周安排</button></div>";
      return;
    }
    const rows = items.map((item, index) => {
      const dose = [item.sets && item.sets + " 组", item.reps && item.reps + " 次", item.weight && item.weight + " kg"].filter(Boolean).join(" × ");
      return "<li><span class=\"adv-order\">" + (index + 1) + "</span><span class=\"adv-name\">" + esc(item.name) + "</span>" + (dose ? "<span class=\"adv-dose\">" + esc(dose) + "</span>" : "") + "</li>";
    }).join("");
    box.hidden = false;
    box.innerHTML = "<h3 class=\"plan-sub\">已记录 " + items.length + " 个动作</h3><ol class=\"adv-order-list\">" + rows + "</ol>"
      + "<p class=\"fine-print\">想要一份按顺序的清单？用 AI 排今天，或按本周安排练。</p>";
  }

  /* ── 动作重量：本地记忆 + 首练推断 + 渐进（2026-11-19，1.4.44）──────────────────
     「用 AI 排今天」曾经只有第一个动作有 kg：模型被要求「不确定就留空」，客户端也只在
     14 天内找到同名记录才补。现在三层兜底——记忆（含历史种子）→ 同族迁移 → 体重比例起步值；
     重量同时写进 localStorage 的 qingheng.exerciseWeights，下次直接用并按上次表现渐进。 */

  const WEEK_PLAN_KEY = week => "qingheng.weekPlan." + week;
  /** 指纹 = 偏好 + 每个动作最近一次的组/次/重量；任一项变才重算，避免回看时清单悄悄变。 */
  /** 指纹只关心影响排课的那几个输入；没有偏好时留空，仍能稳定比较。 */
  function prefsForPlan() {
    return typeof planPrefs === "function" ? planPrefs() : null;
  }
  function weekPlanFingerprint(prefs, lastByExercise, sessions) {
    const parts = [sessions, prefs ? prefs.days : "", prefs ? prefs.split : "", prefs ? prefs.gear : "", prefs ? prefs.minutes : "", prefs ? prefs.request : "",
      JSON.stringify(prefs && Array.isArray(prefs.likedMoves) ? prefs.likedMoves : []),
      JSON.stringify(prefs && Array.isArray(prefs.avoidMoves) ? prefs.avoidMoves : []),
      typeof frequentExerciseNames === 'function' ? frequentExerciseNames(28).join(',') : ''];
    for (const name of Object.keys(lastByExercise || {}).sort()) {
      const row = lastByExercise[name];
      parts.push(name + ":" + row.sets + "x" + row.reps + "x" + row.weight);
    }
    const text = parts.join("|");
    let hash = 5381;
    for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
    return String(hash >>> 0);
  }
  function readWeekPlanCache(week) {
    try { const raw = localStorage.getItem(WEEK_PLAN_KEY(week)); return raw ? JSON.parse(raw) : null; } catch { return null; }
  }
  function writeWeekPlanCache(week, value) {
    try { localStorage.setItem(WEEK_PLAN_KEY(week), JSON.stringify(value)); } catch {}
  }
  let forceWeekPlan = false;
  /** 「换一套」的轮换量：同偏好再排一版时把起始部位往前推，生成器本身是确定性的。 */
  let weekVariation = 0;
  /** 这一次重排要不要播「重算完成」的动效（只在用户主动生成/换一套时置位）。 */
  let planFresh = false;
  /** 本周安排固定从周一起算（周一 00:00 所在周），七天窗口为周一至周日。 */
  function planStartDate() {
    const day = validDate(activeDate) ? activeDate : localDate();
    return shiftDay(day, -weekdayIndex(day));
  }
  /**
   * 「那天该练哪一类」的唯一来源：本周安排（周计划）里当天的 template。
   * 排今天的提示词与问答的训练建议都读这一处，两边才不会一边排推、一边建议练腿。
   */
  function dayTemplateSlot(date = activeDate) {
    const cache = readWeekPlanCache(planStartDate());
    const days = cache && cache.plan && Array.isArray(cache.plan.days) ? cache.plan.days : [];
    return days.find(day => day && day.date === date) || null;
  }
  /** 所看那天的名字：日历上的今天写「今天」，其余写 MM-DD。 */
  function dayLabel(date = activeDate) {
    return date === localDate() ? "今天" : String(date || "").slice(5);
  }
  /** 喂给两个 AI 入口的同一句话；没有周计划就直接给空串，不编一个部位出来。 */
  function dayTemplateNote(date = activeDate) {
    const slot = dayTemplateSlot(date);
    if (!slot || !slot.template) return "";
    const label = TRAINING_TEMPLATES[slot.template] || slot.template;
    return dayLabel(date) + "按周计划应练：" + label + "日（" + slot.template + "）；动作与建议都围绕这一类。";
  }
  /** 明确「重新生成」：清掉本窗口缓存并强制重算，偏好不变也能换一版。 */
  /** 起始部位＝接上一次训练的下一个（2026-11-22 用户拍板）。ppl 按推→拉→腿轮转；上下肢按上下交替；全身固定。
   *  extra：用户点「换一套」时往前推一格——同一套偏好下也能拿到不同的排法，否则生成器是确定性的，按了等于没按。 */
  function nextStartTemplate(split, extra = 0) {
    const key = ['ppl', 'ul', 'fb'].includes(String(split)) ? String(split) : 'ppl';
    const rows = (state.habits || [])
      .filter(row => row && validDate(row.date) && row.date < activeDate && row.template && Array.isArray(row.exercises) && row.exercises.length)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const last = rows[0] ? String(rows[0].template) : '';
    if (key === 'fb') return 'full';
    if (key === 'ul') {
      const base = ['legs', 'lower'].includes(last) ? 0 : 1;
      return ['upper', 'lower'][(base + extra) % 2];
    }
    const order = ['push', 'pull', 'legs'];
    const at = order.indexOf(last);
    const base = at >= 0 ? (at + 1) % 3 : 0;
    return order[(base + extra) % 3];
  }
  function regenerateWeekPlan(opts = {}) {
    // 换一套 = 起始部位往前一格（生成器确定性，不推一格按了等于没按）；保存偏好 = 回到基准起点。
    weekVariation = opts.vary ? (weekVariation + 1) % 12 : 0;
    planFresh = opts.fresh === true || opts.vary === true;
    const startDate = planStartDate();
    try { localStorage.removeItem(WEEK_PLAN_KEY(startDate)); } catch { }
    lastWeekPlan = null;
    forceWeekPlan = true;
    renderWeekPlan();
  }
  /**
   * 「把这周写进训练记录」：只追加、不覆盖——每天原有记录整条保留，同名动作跳过；
   * 一天都没新增就不写，也不改 training 标记。2026-11-23 Phase 3 从 70 的独立监听器收进来。
   */
  async function scheduleWeekPlan(button) {
    const plan = lastWeekPlan;
    if (!plan) return;
    const ok = await askConfirm('将把 ' + plan.days.length + ' 次训练写入 ' + plan.startDate + ' 起的一周（每天一条训练记录）。已记录的动作会保留，只补充缺的动作。', {title: '排进本周'});
    if (!ok) return;
    button.disabled = true;
    try {
      let written = 0, kept = 0, addedTotal = 0;
      for (const day of plan.days) {
        const habit = habitRowFor(day.date) || {date: day.date};
        const existing = Array.isArray(habit.exercises) ? habit.exercises : [];
        const have = new Set(existing.map(row => String(row && row.name || '').trim()));
        const additions = [];
        for (const item of day.exercises) {
          const name = String(item && item.name || '').trim();
          if (!name || have.has(name)) continue;
          have.add(name);
          additions.push({name, sets: item.sets, reps: item.reps, weight: item.weight,
            ...(item.distanceKm !== undefined && item.distanceKm !== null ? {distanceKm: item.distanceKm} : {}),
            ...(item.durationMin !== undefined && item.durationMin !== null ? {durationMin: item.durationMin} : {}),
            ...(item.cardio || item.role === 'cardio' ? {cardio: true} : {})});
        }
        if (!additions.length) { kept++; continue; }
        await api('/api/habits', {...habit, date: day.date, training: true, exercises: [...existing, ...additions]});
        written++;
        addedTotal += additions.length;
      }
      await loadState({quiet: true});
      const tail = kept ? '；' + kept + ' 天已排过，未改动' : '';
      notice('已排好 ' + written + ' 次训练（新增 ' + addedTotal + ' 个动作）' + tail + '，可在「记录 · 训练」逐日调整。');
    } catch (error) {
      notice(error.message, true);
    } finally {
      button.disabled = false;
    }
  }
  /**
   * 生成之后的「这一版长什么样」自检：几练、部位顺序、每次几个动作、周组数是否压在上限内、
   * 有多少动作的重量是按体重推算的。只报事实，不报耗时——用户要的是排得对，不是排得快。
   */
  function planQualityLine(plan) {
    if (!plan || !Array.isArray(plan.days) || !plan.days.length) return '';
    const labels = planDayLabels(plan.days);
    const counts = plan.days.map(day => (day.exercises || []).length);
    const span = counts.length && Math.min(...counts) === Math.max(...counts)
      ? `每次 ${counts[0]} 个动作`
      : `每次 ${Math.min(...counts)}–${Math.max(...counts)} 个动作`;
    const cap = plan.days[0]?.weeklySets?.cap || null;
    const part = family => plan.days.reduce((sum, day) => sum + (day.exercises || [])
      .filter(item => typeof exerciseBodyPart === 'function' && exerciseBodyPart(item.name) === family)
      .reduce((inner, item) => inner + (Number(item.sets) || 0), 0), 0);
    const sets = cap ? ` · 周组数 胸 ${part('push')} / 背 ${part('pull')} / 腿 ${part('legs')}（上限 ${cap}）` : '';
    // 4 练的推拉腿必然有一类练两次（胸 12 / 背 6 / 腿 6 这种）：把差距说出来，并给出不改动作的解法。
    const fams = [part('push'), part('pull'), part('legs')];
    const imbalanced = cap && Math.max(...fams) - Math.min(...fams) >= 6;
    const approx = plan.days.reduce((n, day) => n + (day.exercises || []).filter(item => item.weightApprox).length, 0);
    return '<p class="fine-print plan-quality">已生成 ' + plan.days.length + ' 练 · ' + labels + ' · ' + span + sets
      + (approx ? ' · ' + approx + ' 个动作按体重推算起步' : '')
      + (imbalanced ? ' · 想练得更匀，可把每周改成 3 或 6 练' : '') + '</p>';
  }
  /** 一周的部位顺序：连续相同合并成「全身 ×4」，轻量日单独标「（轻）」。 */
  function planDayLabels(days) {
    const tpl = name => (typeof TRAINING_TEMPLATES === 'object' && TRAINING_TEMPLATES[name]) || name;
    const runs = [];
    for (const day of days || []) {
      const label = tpl(day.template) + (day.light ? '（轻）' : '');
      const last = runs[runs.length - 1];
      if (last && last.label === label) last.count += 1;
      else runs.push({label, count: 1});
    }
    return runs.map(run => run.count > 1 ? `${run.label} ×${run.count}` : run.label).join(' / ');
  }
  /**
   * 「为什么这样排？」：把生成时真正用上的参数摊开——时长上限、动作数、器械、起始部位、
   * 被排除的要求、是否减载。默认收起，挂在计划标题下面，不占首屏。
   */
  /** 教练口吻解释：把本周/今天的训练安排与用户档案、今日饮食与训练记录、预期收益讲清楚。 */
  function planCoachWhyHtml(plan, date = activeDate) {
    const p = typeof effectiveProfileForDate === 'function' ? (effectiveProfileForDate(date) || {}) : ((state && state.profile) || {});
    const profile = state && state.profile ? state.profile : {};
    const goalKey = String(p.goal || profile.goal || '');
    const goalName = typeof goalLabelOf === 'function' ? goalLabelOf(goalKey) : ({gain: '增肌', cut: '减脂', lean: '薄肌（线条）', maintain: '保持身材', recomp: '增肌同时减脂'}[goalKey] || '规律训练');
    const weight = number(p.weight) || number(profile.weight);
    const meals = ((state && state.meals) || []).filter(meal => meal && meal.date === date);
    const totals = typeof totalsFor === 'function' ? totalsFor(meals) : {};
    const eatenKcal = number(totals.calories), eatenProtein = number(totals.protein);
    const proteinMin = number(p.proteinMin), proteinMax = number(p.proteinMax), kcalTarget = number(p.calorieTarget);
    const days = Array.isArray(plan && plan.days) ? plan.days : [];
    const strengthDays = days.filter(day => day && day.template !== 'cardio');
    const cardioDays = days.filter(day => day && day.template === 'cardio');
    const labels = typeof planDayLabels === 'function' ? planDayLabels(strengthDays) : '';
    const prefNow = typeof planPrefs === 'function' ? (planPrefs() || {}) : {};
    const minutes = Number((plan && plan.applied && plan.applied.minutes) || prefNow.minutes || 45);
    const todayPlan = days.find(day => day && day.date === date) || null;
    const todayMoves = todayPlan ? (todayPlan.exercises || []).filter(item => item && item.name && item.role !== 'cardio').slice(0, 4).map(item => item.name) : [];
    const logged = ((state && state.habits) || []).find(row => row && row.date === date);
    const loggedCount = logged && Array.isArray(logged.exercises) ? logged.exercises.filter(item => item && item.name).length : 0;
    const lead = '教练视角：这周给你安排了 ' + strengthDays.length + ' 个力量日' + (labels ? '（' + labels + '）' : '')
      + (cardioDays.length ? '，另留 ' + cardioDays.length + ' 次可选轻有氧' : '') + '，每次按约 ' + minutes + ' 分钟控制动作和组数。'
      + '你的目标是' + goalName + (weight ? '，当前体重约 ' + fmt(weight, 1) + ' kg' : '') + '；'
      + (plan && plan.deload ? '本周按减载周处理，先把恢复和动作质量拉回来。' : '本周按双进阶节奏推进：次数到上限再加重量或组数，不靠每次拼命加重量。');
    const diet = [];
    if (!meals.length) diet.push('今天还没有餐食记录，练完记得把蛋白质和主食补上，别让训练后长时间空着。');
    else {
      const kcalText = eatenKcal !== null ? (kcalTarget ? '热量约 ' + fmt(eatenKcal, 0) + ' / 目标 ' + fmt(kcalTarget, 0) + ' kcal' : '热量约 ' + fmt(eatenKcal, 0) + ' kcal') : '';
      const proteinText = eatenProtein !== null ? (proteinMin && proteinMax ? '蛋白约 ' + fmt(eatenProtein, 0) + ' / ' + fmt(proteinMin, 0) + '~' + fmt(proteinMax, 0) + ' g' : '蛋白约 ' + fmt(eatenProtein, 0) + ' g') : '';
      const facts = [kcalText, proteinText].filter(Boolean);
      let line = '今天已记录 ' + meals.length + ' 餐' + (facts.length ? '：' + facts.join('，') + '。' : '。');
      if (eatenProtein !== null && proteinMin && eatenProtein < proteinMin) line += '蛋白距下限还差约 ' + fmt(proteinMin - eatenProtein, 0) + ' g，训练后优先把蛋白质补到位，给肌肉修复提供材料。';
      else if (eatenProtein !== null && proteinMin && eatenProtein >= proteinMin) line += '蛋白质已达到目标下限，训练后的恢复更有保障。';
      else if (eatenProtein === null) line += '部分餐食缺少蛋白质数据，记录完整后可以更准确评估。';
      if (eatenKcal !== null && kcalTarget && eatenKcal > kcalTarget) line += '今天热量已高于目标，训练消耗按实际记录为准，不用额外加练去补偿。';
      diet.push(line);
    }
    const trainingState = loggedCount ? '今天训练已记录 ' + loggedCount + ' 个动作，按已完成的强度调整余下安排即可。' : '今天还没有训练记录，按上方清单从主项开始，先把动作质量做好。';
    let todayLine = '';
    if (todayPlan) {
      if (todayPlan.template === 'cardio') todayLine = '今天排的是可选轻有氧，按体力和时间决定是否进行，累了就跳过。';
      else todayLine = '今天正好是' + ((TRAINING_TEMPLATES[todayPlan.template] || todayPlan.template)) + '日'
        + (todayMoves.length ? '：' + todayMoves.join('、') + ' 等' : '') + (todayPlan.light ? '，按轻量日控制总量。' : '，按清单顺序完成即可。');
    }
    const benefitByGoal = {
      gain: '以肌肥大和力量增长为主：每周覆盖主要动作模式、次数落在中高区间并保留 1~3 次余力，配合渐进超负荷，预期收益是更稳定的肌肉和力量增长。',
      cut: '以减脂保肌为主：力量训练保留肌肉与力量，配合温和热量缺口和足够蛋白，预期收益是尽量减脂而少掉肌肉。',
      lean: '以薄肌线条为主：中等容量力量训练配合蛋白达标，预期收益是体脂更可控、肌肉线条更清晰。',
      maintain: '以保持身材和体能为主：规律力量刺激配合可选轻有氧，预期收益是力量、体态和体重更稳定。',
      recomp: '以增肌减脂同时进行为主：力量训练配合蛋白达标与温和能量管理，预期收益是体成分逐步改善。'
    };
    const benefit = benefitByGoal[goalKey] || '以安全可持续为主：先建立规律训练与恢复节奏，预期收益是动作更稳、体能更好、更容易长期坚持。';
    return '<div class="plan-coach-why" data-plan-coach><p><strong>教练视角</strong>：' + esc(lead) + '</p>'
      + (todayLine ? '<p>' + esc(todayLine) + '</p>' : '')
      + (diet.length ? '<p>' + esc(diet.join(' ')) + '</p>' : '')
      + '<p>' + esc(trainingState) + '</p>'
      + '<p class="plan-benefit"><strong>预期收益</strong>：' + esc(benefit) + '</p></div>';
  }
  function planWhyBadgeHtml(plan) {
    const a = (plan && plan.applied) || {};
    const tpl = n => TRAINING_TEMPLATES[n] || n;
    const first = plan && plan.days && plan.days[0] ? tpl(plan.days[0].template) : '';
    const bits = [];
    if (a.minutes) bits.push(`单次按 ${a.minutes} 分钟排，每次 ${a.moves} 个动作、每组最多 ${a.setCap} 组`);
    if (a.gear) bits.push(`器械：${PLAN_GEAR_LABELS[a.gear] || a.gear}`);
    if (first) bits.push(`起始接上一次训练之后：从${first}日开始轮换`);
    if (Array.isArray(a.bannedWords) && a.bannedWords.length) bits.push(`已按你的要求排除：${a.bannedWords.join('、')}`);
    if (plan && plan.deload) bits.push('本周判定为减载周：负重 ×0.9、组数 −1');
    if (!bits.length) return '';
    return `<details class="plan-why-badge"><summary>为什么这样排？</summary><p>${esc(bits.join('；'))}。</p></details>`;
  }
  function openPlanSheet() {
    const trigger = $("#plan-explain-open");
    if (trigger) trigger.click();
  }
  /**
   * 「这周这样排」——生成后必须先看的一屏：把这次改的偏好逐条落到结果上（排了几练、时长怎么折算、
   * 器械、训练要求是否被读取/排除、周组数是否压在上限内）。返回 true 表示用户想去看看详细说明。
   */
  function showCoachSummary(prefs, plan) {
    const a = (plan && plan.applied) || {};
    const tpl = n => TRAINING_TEMPLATES[n] || n;
    const days = (plan && plan.days) || [];
    const labels = planDayLabels(days);
    const rows = [];
    rows.push(`每周 ${prefs.days} 练 → 实际排了 ${days.length} 练：${labels || '—'}`);
    rows.push(`单次 ${prefs.minutes} 分钟上限 → 每次 ${a.moves || '—'} 个动作、每组最多 ${a.setCap || '—'} 组`);
    rows.push(`器械：${PLAN_GEAR_LABELS[prefs.gear] || prefs.gear || '综合'}`);
    const request = String(prefs.request || '').trim();
    rows.push(request
      ? `训练要求：${request}${Array.isArray(a.bannedWords) && a.bannedWords.length ? ` → 已排除：${a.bannedWords.join('、')}` : ' → 已读取，没有命中要排除的动作'}`
      : '训练要求：未填写');
    const cap = days[0] && days[0].weeklySets ? days[0].weeklySets.cap : null;
    if (cap) rows.push(`周组数：压在每部位 ${cap} 组上限内`);
    if (plan && plan.deload) rows.push('负荷判定偏高 → 按减载周排：负重 ×0.9、组数 −1');
    const bodyHtml = `<ul class="dialog-items coach-summary">${rows.map(row => `<li><span>${esc(row)}</span></li>`).join('')}</ul>`;
    return askConfirm('这一版是按你刚改的偏好重排的。', {title: '这周这样排', ok: '知道了', cancel: '看详细说明', bodyHtml})
      .then(ok => ok === false);
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 本周安排渲染及关联的训练/身体/建议展示辅助：从60-training-copy纯搬家（2026-12-19工程债拆分）。

  function renderWeekPlan() {
    const box = $('#week-plan'), tag = $('#week-plan-tag');
    if (!box) return;
    const loads = dailyLoads(28);
    const stats = acwrFromDailyLoads(loads, activeDate);
    const lastByExercise = recentExerciseBaselines(14);
    const planPref = prefsForPlan() || {};
    // 以「计划偏好里的每周训练次数」为准，档案次数只做兜底——否则改了 chip 也不生效。
    const sessions = Math.max(1, Math.min(6, Math.round(number(planPref.days) || number(effectiveProfileForDate(activeDate).training) || 3)));
    const startDate = planStartDate();
    const fingerprint = weekPlanFingerprint(prefsForPlan(), lastByExercise, sessions);
    const cached = forceWeekPlan ? null : readWeekPlanCache(startDate);
    let plan, drifted = false;
    if (cached && cached.plan && cached.fingerprint === fingerprint) {
      plan = cached.plan; // 指纹没变：照用上次的结果，计划是被「约定」过的
    } else {
      plan = generateWeekPlan({startDate, sessions, lastByExercise, acwrFlag: stats ? stats.flag : 'ok',
        mesocycle: typeof computeMesocycleState === 'function' ? computeMesocycleState(state.habits || [], startDate, stats ? stats.flag : 'ok') : null,
        goal: (state.profile || {}).goal, split: planPref.split, gear: planPref.gear, minutes: planPref.minutes,
        likedMoves: Array.isArray(planPref.likedMoves) ? planPref.likedMoves : [],
        avoidMoves: Array.isArray(planPref.avoidMoves) ? planPref.avoidMoves : [],
        frequentMoves: typeof frequentExerciseNames === 'function' ? frequentExerciseNames(28) : [],
        // 训练要求（排除动作 / 改时长）必须一起传：漏传会让「保存并重排」生成的计划完全不执行 excludedMove。
        request: planPref.request,
        startTemplate: nextStartTemplate(planPref.split, weekVariation)});
      drifted = !!(cached && cached.plan);
      if (plan) writeWeekPlanCache(startDate, {plan, fingerprint, savedAt: Date.now()});
    }
    forceWeekPlan = false;
    lastWeekPlan = plan;
    if (!plan) { box.innerHTML = empty('还没有足够的训练记录', '先记两周训练，计划会自动出来。', 'empty'); return; }
    if (tag) tag.textContent = plan.deload ? '减载周' : '负重 +2.5%';
    // "What do I train today": today's planned day, the next one, or what was already logged.
    // 2026-11-23 四模块之四：卡面不再提供「把今天这节加入清单」——计划当天已自动播种成日志行。
    // 负荷：标签 + 数值 + 判定，不写成一句话。「急慢性比」第一次看不知道是谁比谁，改成「负荷比」+ 一行口径。
    const acwrHtml = (() => {
      if (!stats || !Number.isFinite(stats.ratio)) return '';
      const level = stats.flag === 'high' ? 'high' : stats.flag === 'low' ? 'low' : 'ok';
      const verdict = level === 'high' ? '偏高 · 本周减载' : level === 'low' ? '偏低 · 按记录安排' : '维持';
      return '<p class="plan-label">训练负荷</p><div class="plan-load is-' + level + '"><span class="plan-load-label">负荷比</span>'
        + '<span class="plan-load-value">' + stats.ratio.toFixed(2) + '</span>'
        + '<span class="plan-load-verdict">' + verdict + '</span></div>'
        + '<p class="fine-print plan-load-note">负荷比 = 近 7 天 ÷ 近 4 周平均负荷；0.8–1.3 为维持区。</p>';
    })();
    const suggestedNote = plan.days.some(day => day.suggested) ? '<p class="fine-print">带「建议」的动作来自训练库（该模板你还没有记录），先按 3 组建立基线。</p>' : '';
    // 预览日：点周条只换「看哪天」，不动 activeDate——页面不跳、周条窗口也不挪，随时能点回今天。
    const previewStart = startDate;
    const previewEnd = shiftDay(previewStart, 7);
    if (!weekDetailDay || weekDetailDay < previewStart || weekDetailDay >= previewEnd) weekDetailDay = activeDate;
    // 只讲「这一周怎么排的」。AI 给单个动作的理由已经在「今日顺序」每行下面，这里再列一遍
    // 会与预览日期脱节（切到 21 号还挂着 19 号的清单），所以不重复。
    const coachWhyHtml = typeof planCoachWhyHtml === 'function' ? planCoachWhyHtml(plan) : '';
    const whyBody = coachWhyHtml + '<p class="plan-why-lead">排法依据：这一周的框架按训练库与你最近两周的记录生成。</p>'
      + '<p>' + esc(plan.note) + '</p>'
      + (Array.isArray(plan.reasons) ? plan.reasons.map(reason =>
        '<p>' + esc(reason.text) + '</p>').join('') : '');
    // 2026-11-22：常驻的「动作要点」折叠块撤掉——动作名旁的 ? 已是唯一入口。
    // 「怎么来的」是这一周的口径，与哪天选中无关，所以单独折叠、切日期也不动它。
    const whyHtml = '<details class="plan-why"><summary>这周怎么排的</summary>' + whyBody + '</details>';
    // 本周安排：完全按用户偏好生成；没有偏好就不出方案。
    const planBox = $("#week-plan");
    if (planBox && !planBox.dataset.adoptWired) {
      planBox.dataset.adoptWired = "1";
      planBox.addEventListener("click", event => {
        const autoApply = event.target.closest("[data-autoreg-apply]");
        if (autoApply) {
          if (typeof applyTrainingAutoregulation === "function") {
            applyTrainingAutoregulation(autoApply.dataset.autoregApply).catch(error => notice("调整训练排班失败：" + (error && error.message ? error.message : "未知错误"), true));
          }
          return;
        }
        const start = event.target.closest("[data-plan-cta]");
        if (start) {
          const log = $('#training-log');
          if (log) uiScrollIntoView(log, {block: 'start'});
          const first = $('#training-exercises [data-exercise-row]');
          if (first) {first.classList.add('is-current-brief'); setTimeout(() => first.classList.remove('is-current-brief'), 1200);}
          return;
        }
        const cell = event.target.closest("[data-week-day]");
        if (cell) {
          // 2026-11-19（用户：点 21 号页面不要跳，能点回 19；下方显示那天练什么 + 那天的动作要点）：
          // 只换「看哪天」，不动 activeDate——周条窗口还从原来那天起算，页面也不跳。
          const day = cell.dataset.weekDay || "";
          if (!day) return;
          weekDetailDay = day;
          for (const node of planBox.querySelectorAll("[data-week-day]")) {
            const on = node.dataset.weekDay === day;
            node.classList.toggle("is-selected", on);
            node.setAttribute("aria-pressed", String(on));
          }
          const detail = $("#week-detail");
          if (detail) detail.textContent = weekDetailHtml(day, lastWeekPlan);
          // 2026-11-22：常驻「动作要点」块已撤掉，点日期只换这一行明细；
          // 单个动作的要点走动作名旁的 ?（showExerciseGuide），不再占卡面。
          return;
        }
        // 2026-11-23 四模块之四：卡面上的「加入今日清单」已删除（计划当天自动播种，不需要中间步骤）；
        // 今日页那份 [data-today-adopt] 入口仍保留，走 adoptWeekDay()。
        // 2026-11-23 Phase 3：把这周的写入也收进同一个委托，#week-plan 上不再有第二个监听器。
        const schedule = event.target.closest("[data-plan-schedule]");
        if (schedule) scheduleWeekPlan(schedule);
      });
    }
    const prefs = planPrefs();
    // 收起/展开由 installPlanPrefs 统一管：这里别再强行显示，否则「修改」刚收起又会被撑开。
    let thisWeekHtml;
    if (!prefs) {
      thisWeekHtml = "<p class=\"muted\">先选一下训练偏好（频率 / 分化 / 器械 / 时长），再按它安排本周。</p>";
    } else {
      // 2026-11-11 晚（用户：美术效果优先于表格结构）：本周安排不再是一张 7 行表格，
      // 而是一条 7 格周条——训练日一根绿短线、已练实心、今天加深；点某格在下面换一行详情。
      // 2026-11-18：周条改成「从今天起的 7 天」，与计划同日出发，标题也从「下周安排」改回「本周安排」。
      const weekStartPlan = startDate;
      const cells = [];
      for (let offset = 0; offset < 7; offset++) {
        const day = shiftDay(weekStartPlan, offset);
        const planDay = plan.days.find(item => item.date === day) || null;
        const logged = exercisesFor(day).filter(item => item && item.name).length > 0;
        // 加深只给日历上的今天：切到别的那天时，窗口里没有真正今天，就谁都不加深。
        const isToday = day === localDate();
        const selected = day === weekDetailDay;
        const dow = "日一二三四五六"[new Date(day + "T00:00:00").getDay()];
        const label = planDay ? (TRAINING_TEMPLATES[planDay.template] || planDay.template) : "休息";
        cells.push('<button type="button" class="week-cell'
          + (planDay ? " is-plan" : "") + (logged ? " is-done" : "") + (isToday ? " is-today" : "") + (selected ? " is-selected" : "")
          + '" data-week-day="' + day + '" aria-pressed="' + (selected ? "true" : "false") + '" aria-label="' + esc(day.slice(5)) + " " + esc(label) + '">'
          + '<span class="week-dow">' + dow + '</span>'
          + '<span class="week-num">' + esc(day.slice(8)) + '</span>'
          + '<span class="week-kind">' + esc(planDay ? label + (planDay.light ? '·轻' : '') : '休') + '</span>'
          + '<span class="week-bar" aria-hidden="true"></span></button>');
      }
      thisWeekHtml = '<h3 class="plan-sub">本周安排 · ' + esc(weekStartPlan.slice(5)) + ' 起</h3>'
        + '<div class="week-strip" role="group" aria-label="从今天起的训练安排，点一天看安排">' + cells.join("") + '</div>'
        + '<p class="week-detail" id="week-detail">' + weekDetailHtml(weekDetailDay, plan) + '</p>';
    }
    const driftHtml = drifted ? '<p class="fine-print">记录有更新，本周安排已按最新数据重算。</p>' : '';
    // 目标对应的训练要求（组数 / 次数 / RIR）：和 docs/design/27-evidence-requirements.md 同一张表，
    // 增肌与减脂的要求不同，页面上直接写出来，别让用户自己猜「这次该练几组」。
    const goalPreset = typeof GOAL_PRESETS === 'object' ? GOAL_PRESETS[(state.profile || {}).goal] : null;
    const goalRequirementHtml = goalPreset && goalPreset.muscleSetsPerWeek
      ? '<p class="fine-print plan-requirement">' + esc('本周要求（' + goalLabelOf((state.profile || {}).goal) + '）：每个大肌群 '
        + goalPreset.muscleSetsPerWeek[0] + '~' + goalPreset.muscleSetsPerWeek[1] + ' 组 · 每组 '
        + goalPreset.reps[0] + '~' + goalPreset.reps[1] + ' 次 · RIR '
        + goalPreset.rir[0] + '~' + goalPreset.rir[1]) + '</p>'
      : '';
    // 一键排课（2026-11-23 四模块之四）：从卡面降级进「计划说明」抽屉——计划当天已自动播种成日志行，
    // 「先点加入 / 先写入」这种中间步骤不再需要；批量补过去几天仍有人要，留在抽屉里当低频动作。
    const scheduleHtml = plan.days.length
      ? '<details class="plan-schedule-more" id="plan-schedule-more"><summary>把这周写进训练记录</summary><p class="fine-print">今天这节已经在下面的日志里了；这里会把这周剩下的 ' + plan.days.length + ' 次训练直接写成记录，之后还能在日志里改。</p><button type="button" class="button subtle full-width" data-plan-schedule="1">写入' + esc(dayLabel(activeDate)) + '起 ' + plan.days.length + ' 次训练</button></details>'
      : '';
    // 「计划 vs 日志」是同屏最容易混的一对：这句话只在抽屉里解释了，卡面不再复述。
    const scopeHtml = plan.days.length
      ? '<p class="fine-print plan-scope">周条只写「练什么」；真正记录的是下面「训练日志」，两者不一致时以日志为准。</p>'
      : '';
    // 两套清单同屏容易混：先说清谁是谁、冲突时听谁的，再让用户读数据。
    const relationHtml = plan.days.length
      ? '<p class="fine-print plan-relation">上面按偏好与最近记录排周框架；实际执行顺序以你在训练日志里确认的那份为准，两者不一致时以日志为准。</p>'
      : '';
    // 今日训练封面：先回答「今天练什么」，再把周条与生成依据退为上下文。
    const todayPlanDay = plan.days.find(item => item.date === activeDate) || null;
    const loggedToday = exercisesFor(activeDate).filter(item => item && item.name);
    const dayWord = activeDate === localDate() ? '今天' : activeDate.slice(5);
    const partNames = {push: '胸肩三头', pull: '背与二头', legs: '下肢与核心', upper: '上肢', lower: '下肢', full: '全身', other: '综合', cardio: '恢复与心肺'};
    const tplKey = (todayPlanDay && todayPlanDay.template) || 'other';
    const tplLabel = todayPlanDay ? (TRAINING_TEMPLATES[todayPlanDay.template] || todayPlanDay.template) : '休息';
    let coverHtml = '';
    if (loggedToday.length) {
      const volume = typeof trainingVolumeOf === 'function' ? trainingVolumeOf(loggedToday) : 0;
      coverHtml = '<section class="today-train-cover is-logged" aria-label="' + esc(dayWord) + '训练">'
        + '<p class="train-cover-kicker">' + esc(dayWord) + '训练 · 已记录</p>'
        + '<h3 class="train-cover-title">' + esc(tplLabel) + '日' + (partNames[tplKey] ? ' · ' + esc(partNames[tplKey]) : '') + '</h3>'
        + '<p class="train-cover-meta">已记录 ' + loggedToday.length + ' 个动作' + (volume > 0 ? ' · 容量 ' + fmt(volume, 0) + ' kg' : '') + '</p>'
        + '<p class="train-cover-moves">' + loggedToday.slice(0, 4).map(item => esc(item.name)).join(' · ') + (loggedToday.length > 4 ? ' 等' : '') + '</p>'
        + '<button type="button" class="button primary train-cover-cta" data-plan-cta="1">继续今天的训练</button></section>';
    } else if (todayPlanDay) {
      const moves = (todayPlanDay.exercises || []).filter(item => item && item.name);
      const setTotal = moves.reduce((sum, item) => sum + (Number(item.sets) || 0), 0);
      const cardioMinutes = moves.reduce((sum, item) => sum + (Number(item.durationMin) || 0), 0);
      const minutes = cardioMinutes > 0 ? cardioMinutes : Number((plan.applied && plan.applied.minutes) || (planPref.minutes) || 45);
      const meta = [`约 ${minutes} 分钟`, `${moves.length} 个动作`].concat(setTotal ? [`${setTotal} 组`] : []).join(' · ');
      coverHtml = '<section class="today-train-cover' + (todayPlanDay.light ? ' is-light' : '') + '" aria-label="' + esc(dayWord) + '训练">'
        + '<p class="train-cover-kicker">' + esc(dayWord) + '训练' + (todayPlanDay.light ? ' · 轻量日' : '') + '</p>'
        + '<h3 class="train-cover-title">' + esc(tplLabel) + '日 · ' + esc(partNames[tplKey] || '按计划训练') + '</h3>'
        + '<p class="train-cover-meta">' + esc(meta) + '</p>'
        + '<ol class="train-cover-moves">' + moves.slice(0, 3).map((item, i) => '<li><span>' + (i + 1) + '</span>' + esc(item.name) + (item.weightApprox ? '<small>约</small>' : '') + '</li>').join('')
        + (moves.length > 3 ? '<li class="is-more"><span>＋</span>还有 ' + (moves.length - 3) + ' 个动作</li>' : '') + '</ol>'
        + '<button type="button" class="button primary train-cover-cta" data-plan-cta="1">开始今天的训练</button></section>';
    } else {
      coverHtml = '<section class="today-train-cover is-rest" aria-label="' + esc(dayWord) + '训练">'
        + '<p class="train-cover-kicker">' + esc(dayWord) + '训练</p><h3 class="train-cover-title">今天休息</h3>'
        + '<p class="train-cover-meta">按本周安排给恢复留一天；想调整就改偏好或换一套。</p></section>';
    }
    const generatedHtml = '<details class="plan-generated-more"><summary>计划说明 · 为什么这样排？</summary>'
      + '<div class="plan-generated-body">' + planQualityLine(plan) + driftHtml + whyBody
      + (Array.isArray(plan.reasons) && plan.reasons.length ? '' : '') + '</div></details>';
    // 阶段 4：用实际组次/体感/缺席情况给下一次训练一个确定性的自调节建议；无数据时整块隐藏。
    const autoreg = typeof buildTrainingAutoregulation === 'function'
      ? buildTrainingAutoregulation({planned: plan.days || [], habits: state.habits || [], refDate: activeDate}) : null;
    const autoLabel = {deload: '减载一档', push: '加一档', resume: '照原计划', keep: '保持'};
    const autoHtml = autoreg && autoreg.hasSignal
      ? `<section class="training-autoreg is-${esc(autoreg.action)}" aria-label="下次训练自动调整">`
        + `<div class="autoreg-head"><span class="autoreg-kicker">下次训练 · 自动调整</span><span class="autoreg-tag">${esc(autoLabel[autoreg.action] || '保持')}</span></div>`
        + `<p class="autoreg-title">${esc(autoreg.title)}</p><p class="autoreg-detail">${esc(autoreg.detail)}</p>`
        + `<p class="autoreg-evidence">${esc([...(autoreg.reasons || []), ...(autoreg.evidence || [])].join(' · '))}</p>`
        + ((autoreg.action === 'deload' || autoreg.action === 'push') ? `<button type="button" class="text-button autoreg-apply" data-autoreg-apply="${esc(autoreg.action)}">按建议调整今天</button>` : '')
        + '</section>'
      : '';
    // 今日封面 → 自调节建议 → 一周节奏 → 可折叠的生成依据；长说明不再占据卡面。
    box.innerHTML = annotateTerms(coverHtml + autoHtml + thisWeekHtml + generatedHtml);
    // 徽记默认收起（重画后显式关一次，避免浏览器把新插入的 details 当展开态）。
    box.querySelectorAll('details.plan-generated-more').forEach(node => { node.open = false; });
    // 2026-11-24：刚生成的那一版，标题与说明各播一次 220ms 上浮淡入，再平稳滚到卡头——
    // 「列表已经按新偏好重算过」这件事要有可见动作，而不只是数字变了。
    if (planFresh) {
      planFresh = false;
      const detail = box.querySelector('#week-detail');
      const sub = box.querySelector('.plan-sub');
      if (sub) sub.classList.add('is-fresh');
      if (detail) detail.classList.add('is-fresh');
      $('#week-plan-card')?.scrollIntoView({block: 'start', behavior: 'smooth'});
    }
    const explainHost = $('#plan-explain-body');
    if (explainHost) {
      explainHost.innerHTML = annotateTerms(goalRequirementHtml + relationHtml + whyHtml + acwrHtml + scopeHtml + suggestedNote + scheduleHtml)
        // 「按部位查解剖要点」属于计划说明，不是关于页：搬回这里，关于页只留版本与许可。
        + (typeof bodyPartHints === 'function' ? bodyPartHints() : '');
    }
  }

  /** Load and plateau warnings shown above the weight chart. */
  function renderTrendWarnings() {
    const box = $('#trend-warnings');
    if (!box) return;
    const notes = [];
    const stats = acwrFromDailyLoads(dailyLoads(28), activeDate);
    if (stats && stats.flag === 'high') notes.push('训练负荷急增：近 7 天是近 4 周均值的 ' + stats.ratio + ' 倍，建议本周减载或休息一天。');
    if (stats && stats.flag === 'low' && stats.days >= 3) notes.push('训练量偏低：近 7 天只有均值的 ' + stats.ratio + ' 倍，若在减脂期注意保住肌肉量。');
    const weekly = weeklyWeightMeans();
    const plateau = plateauFromWeekly(weekly);
    if (plateau && plateau.plateau) notes.push('体重平台期：最近三周周均在 ' + plateau.mean + ' kg 上下浮动不到 0.2 kg，可以重算维持热量或调整缺口。');
    if (!notes.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = annotateTerms(notes.map(note => `<p class="warn-line">${esc(note)}</p>`).join(''));
  }

  /**
   * 记录·身体 的「今天体重」（2026-11-22 由「今天两样」收窄）：卡片只报当天这一条，
   * 点它跳到身体数据卡的体重格——体重只有一个可编辑处，不出现两套口径。
   */
  function renderBodyWeight() {
    const box = $('#body-weight-jump');
    if (!box) return;
    const measurement = (state.measurements || []).find(row => row && row.date === activeDate) || {};
    const weight = number(measurement.weight);
    const value = $('#body-weight-value'), note = $('#body-weight-hint'), tag = $('#body-quick-tag');
    // 空值时「—」按小字 muted 排，不要拿 32px 半粗画成一条黑杠。
    box.classList.toggle('is-empty', weight === null);
    if (value) value.textContent = weight === null ? '—' : fmt(weight, 1);
    if (note) note.textContent = weight === null ? '点一下填今天的体重' : `已记 ${activeDate.slice(5).replace('-', '/')} · 点一下可修改`;
    if (tag) tag.textContent = weight === null ? '待记录' : '已记录';
    // 折叠态标题的常用指标也要跟着数据走，别等用户展开才补。
    if (typeof paintBodyDataHints === 'function') paintBodyDataHints();
  }
  /**
   * 复制上一餐的手机端入口在 1.5.41 已随入口预算移除（index.html 里没有 #copy-meal-buttons），
   * 但这段候选排序 / 去重 / 空态仍被 suite-today 的回归断言直接引用，且快速记录弹窗复用同一套
   * 「昨天优先 + 同名去重」口径，所以保留实现，只把它标注为无 UI 入口。
   */
  /** One-tap copies: yesterday's meals first, then the most recent ones. */
  function copyCandidates() {
    const rows = (state.meals || []).filter(row => row && validDate(row.date) && !row.needsDate);
    const yesterday = shiftDay(activeDate,-1);
    const rank = row => (row.date === yesterday ? 0 : 1);
    const key = row => `${row.date}|${row.mealType || ''}|${row.name || ''}|${fmt(row.calories, 0)}`;
    const seen = new Set();
    return rows.slice().sort((a, b) => rank(a) - rank(b) || String(b.date).localeCompare(String(a.date)))
      .filter(row => {
        const id = key(row);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .slice(0, 5);
  }
  function renderCopyMeals() {
    const box = $('#copy-meal-buttons');
    if (!box) return;
    const rows = copyCandidates();
    const tag = $('#copy-meal-tag');
    if (tag) tag.textContent = rows.length ? `最近 ${rows.length} 餐` : '暂无可复制记录';
    box.innerHTML = rows.length ? rows.map(row => {
      const label = `${row.date === shiftDay(activeDate,-1) ? '昨天' : String(row.date).slice(5)} · ${mealNames[row.mealType] || '餐食'} · ${stripQuickTag(row.name) || '未命名'}`;
      return `<button type="button" class="button subtle" data-copy-meal="${esc(row.id ?? '')}">${esc(label)}</button>`;
    }).join('') : empty('还没有可复制的餐食记录', '记下一餐后，这里会列出来可直接复制。');
  }
  /**
   * 复制一条餐食到当前日（新 id、当前时刻、来源标 quick-copy）。
   * 注：1.5.41 起没有页面入口（见 renderCopyMeals 的说明），保留它是因为数据层仍需要这一段
   * 「复制后如何打标」的语义；点击委托也已用可选链兜住。
   */
  /** Copies one meal to the viewed date with a fresh id through the shared portioning helper. */
  async function copyMeal(id) {
    const source = (state.meals || []).find(row => row && String(row.id ?? '') === String(id));
    if (!source) {notice('这条记录已经不存在了。', true); renderCopyMeals(); return;}
    if (!await askConfirm(`把「${source.name || '这一餐'}」复制到 ${activeDate}？复制后可以再改份量。`, {title: '复制这一餐', ok: '复制'})) return;
    const savedDate=activeDate;
    const copy=buildPortionedMeal(source,1,{date:savedDate,mealTime:nowClock(),mealTimeSource:'manual',name:stripQuickTag(source.name)||'未命名餐食',source:'quick-copy'});
    if(!copy){notice('这条餐食的份量数据异常，暂时不能复制。', true);return;}
    try {
      await api('/api/meals', copy);
      try {await syncAfterMealSaved(savedDate);}
      catch {notice('已复制，但刷新失败。请重新加载检查记录，不要再次保存。', true);return;}
      notice(`已复制到 ${savedDate}，请核对份量。`);
    } catch (error) {notice(error.message, true);}
  }
  function numericForm(form, fields) {return Object.fromEntries(fields.map(key => [key, number(form.elements.namedItem(key).value)]));}
  /**
   * 记录类表单的取值（2026-11-27）：空与 0 都算「未记录」——0 步 / 0 kg 只会是没填或误触，不该落库。
   * 旧写法只提交非空字段，于是「已填项清不回未记」：这里把清空的键单独带出来，保存时从旧行里删掉。
   */
  function readRecordedForm(form, fields) {
    const values = {}, cleared = [];
    for (const key of fields) {
      const field = form.elements.namedItem(key);
      const value = number(field ? field.value : null);
      if (value === null || value === 0) cleared.push(key); else values[key] = value;
    }
    return {values, cleared};
  }
  /** 合并到旧行：先按 cleared 删键，再写新值；这样「清空」才真的回到未记录。 */
  function withClearedRecord(row, values, cleared) {
    const next = {...(row || {})};
    for (const key of cleared) delete next[key];
    return {...next, ...values};
  }
  async function submitForm(form, path, build) {
    const button=$('button[type=submit]',form), message=$('.form-feedback',form);
    if (button.disabled || !form.reportValidity()) return;
    button.disabled=true; feedback(message,'正在保存…');
    try {
      const payload=build(form); if (payload===null) return;
      uiHaptic('medium');
      await api(path,payload);
      feedback(message,'已保存。');
      // 领域事件：今天页由 25-today-hub 订阅后按帧合并刷新，保存路径不再各自硬编码重画。
      if (window.QH && QH.bus && QH.EVENTS) {
        const savedEvent = path === '/api/measurements' ? QH.EVENTS.WEIGHT_SAVED
          : path === '/api/habits' ? QH.EVENTS.HABIT_UPDATED
          : path === '/api/profile' ? QH.EVENTS.PREFS_CHANGED : null;
        if (savedEvent) QH.bus.emit(savedEvent, {date: activeDate});
      }
      // 快捷值不再由「保存过什么」自动改写：它现在由「自定义快捷值」显式设定，卡底两枚要可预期。
      if (path === '/api/meals') {form.reset();setDefaultDates();}
      if (path === '/api/settings') {delete providerDrafts[selectedProvider];form.elements.apiKey.value='';form.elements.clearKey.checked=false;}
      try {await loadState({quiet:true});} catch {feedback(message,'保存成功，但刷新失败。请检查连接后重新加载；不要重复提交。',true);}
      if (path === '/api/settings') await refreshSettings();
    } catch (error) {feedback(message,error.message,true);} finally {button.disabled=false;}
  }
  let adviceTicker = 0, adviceStartedAt = 0;
  function adviceBusy(container) {
    const count = readPreferences().length;
    container.innerHTML = '<div class="inline-busy"><span class="busy-ring" aria-hidden="true"></span>'
      + '<span class="inline-busy-text" data-advice-wait>正在读今天的记录…</span></div>'
      + `<p class="fine-print advice-pref-note">${count ? `已带上 ${count} 条偏好` : '在「我的 → 偏好与记忆」写一条，建议会更贴合你的习惯'}</p>`;
  }
  /** 启动/换日时把本机已保存的「手动获取」建议重新画回今天卡片，不能只留在当次内存里。 */
  async function loadSavedAdvice() {
    const container = $('#advice-content');
    if (!container || !container.isConnected) return;
    const date = activeDate;
    if (!validDate(date) || container.dataset.adviceLoadedDate === date) return;
    if ($('#refresh-advice')?.disabled) return;
    container.dataset.adviceLoadedDate = date;
    try {
      const data = await api('/api/push-history');
      if (date !== activeDate || !container.isConnected) return;
      if (container.dataset.freshAdviceDate === date) return;
      const rows = (Array.isArray(data && data.records) ? data.records : [])
        .filter(row => row && String(row.date) === date && row.source !== 'skipped' && (row.message || row.presentation))
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      const row = rows[0];
      if (!row) return;
      const view = advicePresentation(row);
      const messages = [view.verdict, ...view.actions].filter(Boolean);
      if (!messages.length) return;
      renderAdvice(messages, date, [], {slot: row.slot, source: row.source});
      container.dataset.savedAdvice = '1';
      // The restored snapshot is current by definition; pin the fingerprint and clear any false stale banner.
      container.dataset.fingerprint = validDate(date) ? mealsFingerprint(date) : '';
      const staleNode = $('#advice-stale');
      if (staleNode) staleNode.hidden = true;
    } catch { delete container.dataset.adviceLoadedDate; }
  }
  async function refreshAdvice() {
    const button=$('#refresh-advice'), container=$('#advice-content');
    button.disabled=true; container.removeAttribute('data-date'); delete container.dataset.savedAdvice;
    syncCalendarDay();
    const date=activeDate,useAI=externalConsent();
    adviceBusy(container);
    adviceStartedAt=Date.now();
    clearInterval(adviceTicker);
    adviceTicker=setInterval(() => {
      const line=container.querySelector('[data-advice-wait]');
      if (line) line.textContent=`正在读今天的记录…已等 ${Math.round((Date.now()-adviceStartedAt)/1000)}s`;
    },800);
    try {const relax=relaxDayInfoFor(date); const data=await api('/api/advice',{date,relaxDay:!!relax.relax,preferences:readPreferences(),...(useAI?{useAI:true,allowExternal:true}:{})}); if(date!==activeDate) return; if(!Array.isArray(data?.messages)) throw new Error('建议数据格式不正确。'); renderAdvice(data.messages,date,data.actionItems,{slot:'manual',source:data.source||'api'});
      container.dataset.freshAdviceDate = date; container.dataset.adviceLoadedDate = date;
      if (typeof loadTodayAdvice === 'function') loadTodayAdvice().catch(() => {});
    }
    catch(error) {
      // 模型不可用时退回本地建议：这张卡空着比给一条本地结论更糟。
      try {
        const local=await api('/api/advice',{date});
        if(date!==activeDate) return;
        if(Array.isArray(local?.messages) && local.messages.length) {renderAdvice(local.messages,date,local.actionItems,{slot:'manual',source:'local'}); container.dataset.fallback='1'; container.dataset.freshAdviceDate = date; container.dataset.adviceLoadedDate = date; container.setAttribute('data-note','模型暂时不可用，以下是本地建议。'); return;}
      } catch {}
      container.textContent=error.message;
    }
    finally {clearInterval(adviceTicker); button.disabled=false;}
  }
  function clearImage() {lastCaptureId='';mealPhotoMeta=photoMeta(null);mealEvalImage=null;mealEvalImage2=null;imageData2=null;imageVersion++;imageBusy=false;imageData=null;$('#meal-image').value='';$('#meal-gallery').value='';for(const id of ['#meal-image2','#meal-gallery2']){const node=$(id);if(node)node.value='';}$('#image-preview').hidden=true;$('#meal-image-preview').removeAttribute('src');const box=$('#image-preview2');if(box)box.hidden=true;const view=$('#meal-image2-preview');if(view)view.removeAttribute('src');if(typeof syncPhotoAddLabel==='function')syncPhotoAddLabel();}
  async function compressImage(file, opts) {
    if (/\.hei[cf]$/i.test(file.name) || /hei[cf]/i.test(file.type)) throw new Error('暂不支持 HEIC / HEIF。请先在相册导出为 JPEG，再上传。');
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('请选择 JPEG、PNG 或 WebP 图片；暂不支持此格式。');
    if (file.size>20*1024*1024) throw new Error('图片过大，请选择小于 20MB 的图片。');
    // 分场景清晰度（P2）：营养成分表/菜单小字需要更高的面积与质量上限，菜品照沿用原档控制 token。
    const MAX_PIXELS=Number(opts&&opts.maxPixels)>0?Math.min(Math.round(Number(opts.maxPixels)),3200000):1600000;
    const QUALITY=Math.min(Math.max(Number(opts&&opts.quality)||.85,.5),1);
    const url=URL.createObjectURL(file);
    try {
      const image=await new Promise((resolve,reject) => {const node=new Image();node.onload=()=>resolve(node);node.onerror=()=>reject(new Error('无法解码这张图片，请换一张 JPEG / PNG 图片。'));node.src=url;});
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('图片尺寸无效。');
      // 总像素面积上限按场景给定；同时限制单边不超过 8192 px（模型侧上限），min 里的 1 保证绝不放大。
      const MAX_SIDE=8192;
      const scale=Math.min(1,Math.sqrt(MAX_PIXELS/(image.naturalWidth*image.naturalHeight)),MAX_SIDE/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.floor(image.naturalWidth*scale));canvas.height=Math.max(1,Math.floor(image.naturalHeight*scale));
      const context=canvas.getContext('2d');if(!context) throw new Error('此浏览器不支持图片压缩，请使用餐食文字描述。');
      context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
      compressImage.lastMeta={w:canvas.width,h:canvas.height};
      return canvas.toDataURL('image/jpeg',QUALITY);
    } finally {URL.revokeObjectURL(url);}
  }
  let itemRecalcReturnFocus = null;
  let lastAnchorsHit = 0;
  /** 本次估算锚点实际命中的条目/确认菜品数（供 vision-eval 记录，验证图片场景命中质量）。 */
  function anchorsHitCount() { return lastAnchorsHit; }
  /** The user's own anchor table, sent along so the model reuses the same numbers (rules.md 第五节). */
  function anchorSummary(text) {
    try {
      const api = window.QinghengAnchors;
      if (!api) return '';
      // 估算请求带上下文文字时按相关性检索注入（Top 8 + 油档一行 + 用户确认记录）；
      // 无文字（纯图/聊天/建议）用整表摘要 + 用户确认记录，行为保持不变。
      if (text && typeof api.search === 'function') return anchorsForMeal(api, text);
      lastAnchorsHit = 0;
      return anchorsStoredSummary();
    } catch {return '';}
  }
  /** 整表摘要 + 用户确认菜品（≤4000 字，与原生 /api/anchors 上限一致）：推送/建议/聊天上下文复用。 */
  function anchorsStoredSummary() {
    try {
      const api = window.QinghengAnchors;
      const base = api?.summary?.() || '';
      const marks = foodAnchorMarksText();
      const combined = marks ? (base ? base + '\n' + marks : marks) : base;
      return combined.slice(0, 4000);
    } catch {return '';}
  }
  /** 用户在预览里点「记住这道菜」沉淀的确认值：localStorage 即时缓存 + state.prefs 持久副本。 */
  function foodAnchorMarks() {
    try {return normalizeFoodAnchorMarks(JSON.parse(localStorage.getItem(FOOD_MARKS_KEY) || '[]'));}
    catch {return [];}
  }
  function rememberFoodAnchor(item) {
    const name = String(item && item.name || '').trim().slice(0, 120);
    const grams = number(item && item.grams);
    if (!name || !(grams > 0)) return false;
    const rows = foodAnchorMarks().filter(row => row.name !== name);
    rows.push({name, grams: Math.round(grams * 10) / 10,
      calories: Math.round(number(item.calories) || 0), protein: Math.round((number(item.protein) || 0) * 10) / 10,
      fat: Math.round((number(item.fat) || 0) * 10) / 10, carbs: Math.round((number(item.carbs) || 0) * 10) / 10,
      method: String(item.method || '').slice(0, 8), ts: new Date().toISOString()});
    const next = normalizeFoodAnchorMarks(rows);
    try {
      localStorage.setItem(FOOD_MARKS_KEY, JSON.stringify(next));
      // 进 state.prefs + 备份，换机/恢复不丢；再防抖同步锚点摘要，让推送与建议读到新确认值。
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({foodAnchorMarks: next});
      syncAnchorsSoon();
      if (typeof renderFoodMarks === 'function') renderFoodMarks();
      return true;
    } catch { return false; }
  }
  function removeFoodAnchorAt(index) {
    const rows = foodAnchorMarks();
    if (!Number.isInteger(index) || index < 0 || index >= rows.length) return false;
    const next = rows.filter((_, i) => i !== index);
    try {
      localStorage.setItem(FOOD_MARKS_KEY, JSON.stringify(next));
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({foodAnchorMarks: next});
      syncAnchorsSoon();
      if (typeof renderFoodMarks === 'function') renderFoodMarks();
      return true;
    } catch { return false; }
  }
  function renameFoodAnchorAt(index, newName) {
    const rows = foodAnchorMarks();
    const name = String(newName || '').trim().slice(0, 80);
    if (!Number.isInteger(index) || index < 0 || index >= rows.length || !name) return false;
    const target = {...rows[index], name, ts: new Date().toISOString()};
    const next = normalizeFoodAnchorMarks(rows.filter((_, i) => i !== index).concat(target));
    try {
      localStorage.setItem(FOOD_MARKS_KEY, JSON.stringify(next));
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({foodAnchorMarks: next});
      syncAnchorsSoon();
      if (typeof renderFoodMarks === 'function') renderFoodMarks();
      return true;
    } catch { return false; }
  }
  /** 记住菜品后防抖刷新原生锚点摘要；不阻塞点击反馈。 */
  let anchorsSyncTimer = null;
  function syncAnchorsSoon() {
    if (anchorsSyncTimer) clearTimeout(anchorsSyncTimer);
    anchorsSyncTimer = setTimeout(() => { anchorsSyncTimer = null; syncAnchors().catch(() => {}); }, 600);
  }
  function foodAnchorMarksText() {
    const rows = foodAnchorMarks();
    if (!rows.length) return '';
    return '【用户在预览里确认过的菜品（同名菜必须沿用这些数值）】' + rows.slice(-10).map(row =>
      `${row.name} ${row.grams}g≈${row.calories}kcal/蛋白${row.protein}g/脂肪${row.fat}g/碳水${row.carbs}g${row.method ? `/做法${row.method}` : ''}`).join('；');
  }
  /** 若菜品命中「记住的菜品」且每 100g 热量偏差超过 20%，返回记住值供预览提示；只提示不改数。 */
  function rememberedAnchorMismatch(item) {
    const name = String(item && item.name || '').trim();
    const grams = number(item && item.grams), kcal = number(item && item.calories);
    if (!name || grams === null || !(grams > 0) || kcal === null) return null;
    const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
    const key = norm(name);
    if (key.length < 2) return null;
    const mark = foodAnchorMarks().find(row => {
      const rowKey = norm(row.name);
      return rowKey === key || (rowKey.length >= 2 && (key.includes(rowKey) || rowKey.includes(key)));
    });
    if (!mark || !(mark.grams > 0) || !(mark.calories > 0)) return null;
    const markPer100 = mark.calories / mark.grams * 100;
    const itemPer100 = kcal / grams * 100;
    if (!Number.isFinite(itemPer100)) return null;
    if (Math.abs(itemPer100 - markPer100) <= markPer100 * 0.2) return null;
    return {name: mark.name, kcalPer100: Math.round(markPer100)};
  }
  /** 估算锚点按相关性检索：只注入与本次输入匹配的条目（Top 8）+ 油档一行 + 用户确认记录；无命中回退整表摘要。 */
  function anchorsForMeal(api, text) {
    const queries = String(text || '').split(/[、，,。；;！!？?\s]+/).map(s =>
      s.replace(/\d+(?:\.\d+)?\s*(?:g|克|kg|毫升|ml|份|个|碗|杯|只|条|块)?/gi, '').trim()).filter(s => s.length >= 2).slice(0, 12);
    const seen = new Map();
    for (const q of queries) {
      for (const row of (api.search(q, 4) || [])) if (!seen.has(row.name)) seen.set(row.name, row);
    }
    const marks = foodAnchorMarksText();
    const markRows = foodAnchorMarks();
    const hitMarks = queries.length ? markRows.filter(row => queries.some(q => row.name.includes(q) || q.includes(row.name))).length : 0;
    const lines = ['【用户既有估算锚点（必须沿用，不要另创数值）】'];
    if (marks) lines.push(marks);
    lines.push('按烹调方式估油：' + (api.data?.oilByMethod || []).map(row =>
      `${row.method} ${row.gramsMin}~${row.gramsMax}g(${row.kcalMin}~${row.kcalMax}kcal)`).join('；'));
    const rows = [...seen.values()].slice(0, 8);
    if (rows.length) lines.push('与本次输入相关的条目：' + rows.map(row =>
      `${row.name} ${row.portion}≈${row.calories}kcal/蛋白${row.protein}g/脂肪${row.fat}g`).join('；'));
    lastAnchorsHit = rows.length + hitMarks;
    if (!rows.length && !marks) { lastAnchorsHit = 0; return api.summary ? String(api.summary()).slice(0, 1200) : ''; }
    return lines.join('\n');
  }
  /** Stores the anchor block (+ user-confirmed dishes) natively so push/advice prompts can reuse them. */
  async function syncAnchors() {
    const summary = anchorsStoredSummary();
    if (!summary) return;
    try {
      const current = await api('/api/anchors');
      if (current?.summary === summary) return;
      await api('/api/anchors', {summary});
    } catch { /* Anchors are an optimisation; never block the app on them. */ }
  }
  let estimateOilLevel = 'normal';
  let estimateRawItems = [];
  let estimateView = null;
  function beginMealEdit(record) {
    const view = mealEditView(record);
    if (!view) {notice('这条餐食没有可编辑的明细，请先重新估算。', true); return;}
    switchTab('records', true);
    if (typeof switchRecordPanel === 'function') switchRecordPanel('food');
    setTimeout(() => {
      try {renderPreview(view, true);} catch (error) {notice(error.message, true);}
    }, 60);
  }

/**
 * 体检格图标：文字已经够多，用图标替代那个无意义的灰点（2026-10-29）。
 * 只映射已有资源，不新增文件；未知指标回退成空，保持排版不塌。
 */
function metricIcon(label) {
  // 取自 Lucide（MIT）：蛋白用鸡腿、脂肪用水滴，两类轮廓差异最大；其余同样 24 网格、1.7 描边。
  const glyphs = {
    热量: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" /><circle cx="12" cy="16.6" r="1" fill="currentColor" stroke="none" /></svg>',
    蛋白质: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.4 15.63a7.875 6 135 1 1 6.23-6.23 4.5 3.43 135 0 0-6.23 6.23" /><path d="m8.29 12.71-2.6 2.6a2.5 2.5 0 1 0-1.65 4.65A2.5 2.5 0 1 0 8.7 18.3l2.59-2.59" /><circle cx="18.2" cy="6.4" r="1" fill="currentColor" stroke="none" /></svg>',
    脂肪: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" /><circle cx="10.6" cy="16.2" r="1" fill="currentColor" stroke="none" /></svg>',
    碳水: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22 16 8" /><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z" /><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z" /><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z" /><path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z" /><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z" /><path d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z" /><path d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z" /></svg>',
    训练: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z" /><path d="m2.5 21.5 1.4-1.4" /><path d="m20.1 3.9 1.4-1.4" /><path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z" /><path d="m9.6 14.4 4.8-4.8" /></svg>',
    睡眠: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 5h4" /><circle cx="16.6" cy="16.4" r="1" fill="currentColor" stroke="none" /><path d="M20 3v4" /><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" /></svg>',
    饮水: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.116 4.104A1 1 0 0 1 6.11 3h11.78a1 1 0 0 1 .994 1.105L17.19 20.21A2 2 0 0 1 15.2 22H8.8a2 2 0 0 1-2-1.79z" /><path d="M6 12a5 5 0 0 1 6 0 5 5 0 0 0 6 0" /></svg>'
  };
  const markup = glyphs[label];
  return markup ? `<span class="metric-glyph">${markup}</span>` : '';
}
/**
 * 动作说明：AI 排出的动作点开名字要能看懂「练什么、注意什么」。
 *
 * 这里只放通用要点（公开训练常识），不做个性化处方，也不判断能不能练；
 * 名字匹配不上时明确说没收录，不拿别的动作糊弄。
 */
  const EXERCISE_GUIDES = [
    {keys: ['颈前深蹲', '前蹲'], name: '颈前深蹲', role: '股四头为主 · 躯干更直立',
      points: ['杠贴锁骨与前束，肘高抬，别让杠往下滑。', '全程躯干直立，膝盖前移是正常的。', '核心收紧，起身不要先抬臀。']},
    {keys: ['高脚杯深蹲', '高脚杯'], name: '高脚杯深蹲', role: '学深蹲模式 · 股四头与核心',
      points: ['抱铃贴胸，手肘在膝盖内侧。', '脚跟不离地，蹲到大腿低于水平（量力而行）。', '起身时胸口先起，别先撅臀。']},
    {keys: ['保加利亚', '分腿蹲'], name: '保加利亚分腿蹲', role: '单腿 · 股四头与臀',
      points: ['后脚搭凳，前脚踩稳，重心留在前脚。', '垂直下蹲，膝盖跟脚尖同向。', '躯干微前倾更偏臀，直立更偏股四头。']},
    {keys: ['深蹲', '背蹲'], name: '深蹲', role: '下肢整体 · 股四头、臀、髋伸链',
      points: ['脚掌三点踩实，膝盖方向跟脚尖一致，不内扣。', '蹲到蹲得住背中立的深度即可，活动度不够不必硬压。', '起身先顶髋再伸膝，腰不塌不弓。']},
    {keys: ['罗马尼亚硬拉', '直腿硬拉', 'RDL'], name: '罗马尼亚硬拉', role: '腘绳与臀',
      points: ['膝盖微屈并固定，靠髋往后移下放。', '杠贴腿走，感到腘绳被拉长就返回。', '背保持中立，别用腰往下压。']},
    {keys: ['硬拉'], name: '硬拉', role: '后链 · 臀、腘绳、竖脊',
      points: ['杠贴小腿，肩在杠正上方，背保持中立。', '先蹬地再顶髋，杠贴身走直线。', '顶端站直即可，不后仰、不耸肩。']},
    {keys: ['腿举', '倒蹬'], name: '腿举', role: '股四头与臀',
      points: ['脚掌全踩踏板，腰臀贴住靠垫。', '下放到膝约 90°，别让腰离开靠垫。', '顶端不锁死膝盖。']},
    {keys: ['提踵'], name: '提踵', role: '小腿',
      points: ['全幅度：脚跟降到最低，再顶到最高。', '顶端停 1 秒，回落要慢。', '别用弹震借力。']},
    {keys: ['上斜哑铃卧推', '上斜卧推', '上斜杠铃卧推'], name: '上斜卧推', role: '上胸',
      points: ['凳面 30~45°，角度太高会变成肩推。', '肘约 45° 打开，下放到底再推。', '肩胛始终后收，别耸肩。']},
    {keys: ['哑铃卧推'], name: '哑铃卧推', role: '胸 · 两侧独立发力',
      points: ['两只哑铃同步，别一高一低。', '下放到胸侧，肘不外翻。', '推起时想象把哑铃往中间合。']},
    {keys: ['卧推', '平板卧推'], name: '卧推', role: '胸、三头、前束',
      points: ['肩胛后收下沉，脚踩实，臀不离凳。', '杠落到乳线附近，前臂接近垂直。', '手腕保持中立，别向后折。']},
    {keys: ['哑铃肩推', '肩上推举', '推举'], name: '哑铃肩推', role: '三角肌前中束',
      points: ['核心收紧，肋骨不外翻，别塌腰。', '从耳侧推到头顶上方，肘微屈。', '下放到上臂约与地面平行。']},
    {keys: ['侧平举'], name: '侧平举', role: '三角肌中束',
      points: ['重量小一点，肘略屈并固定角度。', '抬到肩高即可，别耸肩、别甩。', '下放比上举更值得控制。']},
    {keys: ['绳索下压', '三头下压'], name: '绳索下压', role: '三头',
      points: ['肘固定在身体两侧，只动前臂。', '底端稍停，感受三头收紧。', '别用体重往下压。']},
    // 模型偶尔把「双杠臂屈伸」写成「双臂杠屈伸」，别名一起收：同一动作不该因为一个字就查不到说明。
    {keys: ['双杠臂屈伸', '双臂杠屈伸', '双臂屈伸', '臂屈伸', '双杠'], name: '双杠臂屈伸', role: '下胸与三头',
      points: ['身体前倾偏胸，直立更偏三头。', '肩别耸，下放到肩略低于肘。', '有肩痛就缩小幅度或换动作。']},
    {keys: ['俯卧撑'], name: '俯卧撑', role: '胸、三头、核心',
      points: ['身体成一条线，臀不塌不翘。', '手略宽于肩，肘朝后约 45°。', '撑不起来先做跪姿或上斜版本。']},
    {keys: ['引体'], name: '引体向上', role: '背阔与二头',
      points: ['先沉肩再拉，别一上来就屈肘。', '胸往杠上找，腿别甩。', '拉不上去用弹力带或辅助器械。']},
    {keys: ['高位下拉', '下拉'], name: '高位下拉', role: '背阔',
      points: ['先做肩胛下沉，再拉向锁骨。', '躯干微后仰即可，不后倒。', '回放控制，别让重量把手臂拽直。']},
    {keys: ['杠铃划船'], name: '杠铃划船', role: '中背与背阔',
      points: ['髋屈背平，别弓腰。', '杠拉向肚脐，肘贴近身体。', '别用身体起伏甩重量。']},
    {keys: ['坐姿划船', '器械划船', '划船'], name: '坐姿划船', role: '中背',
      points: ['胸挺起来，肩胛先收再拉。', '肘贴着身体往后。', '别用腰前后晃。']},
    {keys: ['面拉'], name: '面拉', role: '后束、中下斜方、肩袖',
      points: ['绳拉到眉心高度，肘高于手。', '末端做一点外旋，掌心朝上。', '重量轻、次数多，别甩。']},
    {keys: ['弯举'], name: '哑铃弯举', role: '二头',
      points: ['肘固定在身体两侧，别往前送。', '下放慢，别靠甩起来。', '手腕保持中立。']},
    {keys: ['直臂下压'], name: '直臂下压', role: '背阔 · 孤立',
      points: ['手臂接近伸直，以肩为轴往下压。', '肩胛下沉，别耸肩。', '躯干别前后晃。']},
    {keys: ['平板支撑', '平板'], name: '平板支撑', role: '核心抗伸展',
      points: ['肘在肩正下方，身体一条线。', '臀不塌不翘，正常呼吸。', '撑不住就缩短时间，别塌腰硬撑。']},
    {keys: ['卷腹'], name: '卷腹', role: '腹直肌',
      points: ['下巴微收，肩胛离地就够。', '别用手拉头，也别用惯性甩。', '呼气时卷起，回落控制。']},
    {keys: ['农夫行走', '农夫'], name: '农夫行走', role: '握力、核心、斜方',
      points: ['肩下沉，身体直立，别歪。', '小步快走，别憋气。', '重量以能走稳为准。']},
    {keys: ['壶铃'], name: '壶铃摇摆', role: '髋铰链 · 爆发',
      points: ['发力来自顶髋，不是手臂往上抬。', '顶端臀收紧，背保持中立。', '摆到胸口高度即可。']},
    {keys: ['跑步', '慢跑'], name: '跑步', role: '心肺训练',
      points: ['落地在重心正下方，别跨大步。', '步频偏快、身体微前倾。', '加跑量先慢后快，别一上来冲。']},
    {keys: ['有氧', '快走', '骑车', '骑行', '椭圆机', '跳绳'], name: '有氧', role: '心肺训练',
      points: ['强度以能说短句但唱不了歌为准。', '从 15~20 分钟起步，每周加 5 分钟左右。', '膝踝不适时优先低冲击的快走或椭圆机。']},
    {keys: ['拉伸'], name: '拉伸', role: '放松与活动度',
      points: ['拉到有牵拉感即可，不要疼。', '每个位置停 20~30 秒，正常呼吸。', '训练后做，别在冷身时硬压。']},
    {keys: ['杠铃肩推', '站姿推举', '站姿杠铃推举'], name: '杠铃肩推', role: '三角肌前中束与三头',
      points: ['杠从锁骨前推到头顶，肘在手腕正下方。', '核心与臀收紧，别靠后仰把杠推起来。', '下放到下巴附近即可，不追求触胸。']},
    {keys: ['阿诺德推举'], name: '阿诺德推举', role: '三角肌前中束',
      points: ['从掌心朝自己开始，推到顶时转成掌心朝前。', '重量比常规肩推轻一档。', '腰别塌，肘别完全锁死。']},
    {keys: ['俯身飞鸟', '俯身哑铃飞鸟'], name: '俯身飞鸟', role: '三角肌后束与中背',
      points: ['髋屈背平，胸口接近与地面平行。', '肘微屈固定，用肩把手肘往两侧抬。', '重量轻、次数多，别甩。']},
    {keys: ['前平举'], name: '前平举', role: '三角肌前束',
      points: ['抬到肩高即可，别超过眼睛。', '躯干别后仰借力。', '掌心朝下或相对都行，一次只选一种。']},
    {keys: ['绳索夹胸', '龙门架夹胸'], name: '绳索夹胸', role: '胸（内侧收缩）',
      points: ['肘微屈固定，双手在胸前合拢。', '身体前倾一小步，重心稳住。', '末端停一下再回放，别让配重拉着走。']},
    // 器械卧推 / 坐姿推胸 / 器械推胸是同一个动作，与杠铃卧推分开收录（2026-11-18）：
    // 名字比「卧推」长，按最长关键词匹配不会被杠铃那份要点抢走；配重也按器械档位算。
    {keys: ['器械卧推', '坐姿推胸', '器械推胸', '坐姿推举机'], name: '器械卧推', role: '胸与三头 · 固定轨迹',
      points: ['座椅高度让握把与胸线齐平，肩胛贴住靠背。', '推到肘微屈即可，不要锁死；回落让胸有拉伸感。', '配重按器械档位加（常见 5 kg 一档），动作稳了再加。']},
    {keys: ['哑铃划船', '单臂哑铃划船'], name: '单臂哑铃划船', role: '背阔与中背',
      points: ['一手一膝撑凳，背保持平直。', '肘贴着身体往后拉向髋部。', '别用躯干旋转借力。']},
    {keys: ['T杠划船', 'T 杠划船'], name: 'T 杠划船', role: '中背与背阔',
      points: ['髋屈背平，胸口朝下。', '杠拉向肚脐下方，肘贴近身体。', '顶端挤一下肩胛，回落控制。']},
    {keys: ['直腿硬拉'], name: '直腿硬拉', role: '腘绳与臀',
      points: ['膝几乎伸直但不锁死，靠髋后移。', '杠贴腿走，感到腘绳拉长就返回。', '背保持中立，别用手臂去够地面。']},
    {keys: ['臀桥', '臀推'], name: '臀桥 / 臀推', role: '臀大肌',
      points: ['顶端髋伸到躯干与大腿成一条线，别过度顶腰。', '脚跟发力，臀先收紧再起。', '停 1 秒再落，别用腰代偿。']},
    {keys: ['腿弯举'], name: '腿弯举', role: '腘绳',
      points: ['膝盖对准转轴，垫子压住脚踝上方。', '只动小腿，别抬臀借力。', '回落慢，别让配重把腿拽直。']},
    {keys: ['腿屈伸'], name: '腿屈伸', role: '股四头',
      points: ['背贴靠背，膝盖对准转轴。', '伸到接近直即可，别猛踢。', '顶端停一下，回落控制。']},
    {keys: ['箭步蹲', '弓步蹲'], name: '箭步蹲', role: '下肢单腿',
      points: ['前脚踩稳，后膝垂直下落到接近地面。', '膝盖跟脚尖同向，别内扣。', '起身用前脚发力，别靠后脚蹬。']},
    {keys: ['侧弓步'], name: '侧弓步', role: '内收肌与股四头',
      points: ['向侧跨一大步，屈髋向后坐。', '支撑脚全掌踩地，膝盖跟脚尖同向。', '幅度以能保持背中立为准。']},
    {keys: ['台阶'], name: '台阶', role: '下肢单腿与臀',
      points: ['台阶高度以踩上去膝盖不超过 90° 为准。', '整只脚踩实，别只用前脚掌。', '起身靠踩台阶那条腿，不靠后脚蹬地。']},
    {keys: ['悬垂举腿'], name: '悬垂举腿', role: '下腹与髋屈肌',
      points: ['先沉肩再抬腿，别晃。', '骨盆后倾把腿卷起来，不是单纯抬腿。', '控制下落，别摆荡。']},
    {keys: ['俄罗斯转体'], name: '俄罗斯转体', role: '腹斜肌',
      points: ['转的是胸廓，不是手臂左右甩。', '背保持中立，别弓腰。', '有腰不适就改成双脚踩地。']},
    {keys: ['死虫'], name: '死虫', role: '核心抗伸展',
      points: ['腰始终贴地，肋骨收住。', '对侧手脚缓慢伸出，呼气。', '腰离地就缩小幅度。']},
    {keys: ['鸟狗', '鸟狗式'], name: '鸟狗', role: '核心稳定与背部',
      points: ['对侧手脚伸直，骨盆保持水平。', '别抬手抬腿过高导致塌腰。', '慢起慢落，配合呼吸。']},
    {keys: ['侧平板', '侧支撑'], name: '侧平板', role: '腹斜肌与髋外侧',
      points: ['肘在肩正下方，身体一条线。', '髋别下沉，也别向上顶。', '撑不住就改成屈膝版本。']},
    {keys: ['山羊挺身', '背屈伸'], name: '山羊挺身', role: '竖脊与臀',
      points: ['髋部支点在垫子边缘，别压在腰上。', '下到躯干接近垂直即可，别过度后仰。', '用臀和竖脊发力，不是甩起来。']},
    {keys: ['锤式弯举'], name: '锤式弯举', role: '二头与肱肌',
      points: ['掌心相对，肘固定在体侧。', '别用肩前后晃。', '下放慢，手腕保持中立。']},
    {keys: ['窄距卧推'], name: '窄距卧推', role: '三头与胸内侧',
      points: ['握距略窄于肩，肘贴近身体。', '杠落到下胸，前臂接近垂直。', '推起时别让肘外翻。']},
    {keys: ['上斜飞鸟', '哑铃飞鸟'], name: '上斜飞鸟', role: '上胸（拉伸位）',
      points: ['肘微屈固定，像抱树一样打开。', '下放到胸侧有牵拉感即可，别过深。', '重量轻，肩不适就换成夹胸。']},
    {keys: ['波比跳'], name: '波比跳', role: '全身心肺',
      points: ['撑地时肩在手腕上方，背别塌。', '落地屈膝缓冲，别直腿砸地。', '累了就改成走步版，别硬追次数。']},
    {keys: ['开合跳'], name: '开合跳', role: '心肺热身',
      points: ['落地轻，膝盖微屈缓冲。', '手臂到头顶即可，别耸肩。', '膝踝不适改做低冲击版本。']},
    {keys: ['跳绳'], name: '跳绳', role: '心肺与小腿',
      points: ['手腕摇绳，跳起 2~3 cm 即可。', '落地前脚掌，膝盖微屈。', '从 30 秒一组起步，别一上来猛跳。']},
    {keys: ['划船机'], name: '划船机', role: '心肺与全身后链',
      points: ['顺序是腿 → 髋 → 手，回来反过来。', '背保持中立，别弓腰拉。', '阻力和桨频先稳，再谈速度。']},
    {keys: ['椭圆机'], name: '椭圆机', role: '低冲击心肺',
      points: ['脚掌全踩踏板，别踮脚。', '手推拉与腿同步，躯干别晃。', '阻力以能说短句为准。']},
    {keys: ['动感单车', '单车', '骑行台'], name: '动感单车', role: '心肺与股四头',
      points: ['座椅高度让踩到底膝盖微屈。', '踏频 70~90 转/分，别只靠重阻力。', '腰别弓，肩放松。']},
    {keys: ['游泳'], name: '游泳', role: '全身低冲击心肺',
      points: ['先热身肩与踝，再下水。', '呼吸节奏比速度重要。', '抽筋或耳不适就停，不硬撑。']},
    {keys: ['史密斯机深蹲', '史密斯深蹲'], name: '史密斯机深蹲', role: '股四头与臀 · 固定轨迹',
      points: ['脚位比自由深蹲略前一点，膝盖仍在脚尖上方。', '起身沿轨道走，别把重量全压在膝上。', '活动度不够就先减小幅度。']},
    {keys: ['史密斯机卧推', '史密斯卧推'], name: '史密斯机卧推', role: '胸与三头',
      points: ['凳位调到杠落到乳线附近。', '肩胛后收下沉，别为了触胸而耸肩。', '轨迹固定，推起时肘别外翻。']},
    {keys: ['髋内收', '内收肌'], name: '髋内收', role: '大腿内收肌',
      points: ['坐稳贴住靠垫，双腿在挡板内合拢。', '幅度以不疼为准，别硬压。', '回落慢，别让配重把腿弹开。']},
    {keys: ['坐姿绳索划船', '坐姿划船机'], name: '坐姿绳索划船', role: '中背与背阔',
      points: ['胸挺直，膝微屈，脚踩稳。', '先收肩胛，再把手拉向腹部。', '回放慢，别让配重把背拉弯。']},
    {keys: ['反手引体', '反手引体向上', 'chin-up'], name: '反手引体向上', role: '背阔与二头',
      points: ['反握与肩同宽，先沉肩再拉。', '胸往杠上找，腿别甩。', '下放控制，拉不上去用辅助带。']},
    {keys: ['坐姿提踵'], name: '坐姿提踵', role: '小腿（比目鱼肌）',
      points: ['膝上压住垫子，脚跟降到最低再顶起。', '顶端停 1 秒，回落要慢。', '别用弹震借力。']},
    {keys: ['早安式', '早安式体前屈'], name: '早安式', role: '腘绳与竖脊',
      points: ['杠放斜方，膝微屈固定。', '髋往后移，背保持中立。', '下到躯干接近水平即可，别弓腰。']},
    {keys: ['集中弯举'], name: '集中弯举', role: '二头（单侧）',
      points: ['肘抵住大腿内侧固定。', '只动前臂，别抬肩。', '下放慢，顶端略停。']},
    {keys: ['斜托弯举', '牧师凳弯举', 'preacher'], name: '斜托弯举', role: '二头',
      points: ['腋下贴住斜托，肩别前移。', '下放到手臂接近伸直但不锁死。', '别用肩把重量抬起来。']},
    {keys: ['仰卧臂屈伸', '碎颅者', 'skullcrusher'], name: '仰卧臂屈伸', role: '三头',
      points: ['肘指向天花板，只动前臂。', '杠落到额头上方即可，别砸头。', '肘别向外张。']},
    {keys: ['反向飞鸟'], name: '反向飞鸟', role: '三角肌后束',
      points: ['俯身或坐姿前倾，肘微屈固定。', '用肩把手肘往两侧抬，不是用手甩。', '重量轻、次数多。']},
    {keys: ['耸肩'], name: '耸肩', role: '斜方肌上部',
      points: ['只做上下，不要绕圈。', '顶端停一下再放。', '别用屈膝或甩身体借力。']},
    {keys: ['腕弯举'], name: '腕弯举', role: '前臂屈肌',
      points: ['前臂贴凳或大腿，只动手腕。', '全幅度慢速，顶端停一下。', '重量小一点，手腕别酸到发麻。']},
    {keys: ['仰卧举腿'], name: '仰卧举腿', role: '下腹与髋屈肌',
      points: ['腰始终贴地，腿伸到接近地面再收回。', '别用惯性摆腿。', '腰一离地就缩小幅度。']},
    {keys: ['空中自行车', '自行车卷腹'], name: '空中自行车', role: '腹直肌与腹斜肌',
      points: ['对侧肘膝相触，转的是胸廓。', '腰贴地，别把脖子拉起来。', '慢比快更有效。']},
    {keys: ['反向卷腹'], name: '反向卷腹', role: '下腹',
      points: ['骨盆后倾，把膝盖卷向胸口。', '别用腿甩起来。', '回落控制，腰别离地太多。']},
    {keys: ['绳索卷腹', '跪姿绳索卷腹'], name: '绳索卷腹', role: '腹直肌',
      points: ['跪姿，绳在头侧。', '用腹肌把胸廓卷向骨盆。', '髋别前后晃。']},
    {keys: ['登山跑', '登山者'], name: '登山跑', role: '核心与心肺',
      points: ['手在肩正下方，背保持平。', '膝盖交替向胸口收。', '臀别抬高，别塌腰。']},
    {keys: ['跳箱'], name: '跳箱', role: '下肢爆发',
      points: ['箱高以落地能稳住为准。', '轻落地、屈膝缓冲。', '跳不上去就走上去，别硬冲。']},
    {keys: ['药球砸地', '药球'], name: '药球砸地', role: '核心爆发',
      points: ['举过头顶，用核心往下砸。', '砸完接住或让球弹一次。', '别弓腰去够地面。']},
    {keys: ['器械夹胸', '蝴蝶机', '夹胸机'], name: '器械夹胸', role: '胸（内侧收缩）',
      points: ['背贴靠垫，肘微屈。', '双手在胸前合拢，停一下。', '回放别过深，肩别前移。']},
    {keys: ['绳索弯举'], name: '绳索弯举', role: '二头',
      points: ['肘固定在体侧，别往前送。', '底端不放松，顶端挤一下。', '别后仰借力。']},
    {keys: ['直臂下拉'], name: '直臂下拉', role: '背阔（孤立）',
      points: ['手臂接近伸直，以肩为轴往下压。', '肩胛下沉，别耸肩。', '躯干别前后晃。']},
    {keys: ['相扑硬拉', '相扑式硬拉'], name: '相扑硬拉', role: '臀与大腿内侧',
      points: ['站距宽、脚尖外展，膝对着脚尖。', '杠贴腿，先蹬地再顶髋。', '背保持中立，别弓。']},
    {keys: ['泽奇深蹲'], name: '泽奇深蹲', role: '股四头与核心',
      points: ['杠抱在肘弯里，贴紧躯干。', '肘抬高防滑，核心绷紧。', '躯干更直立，别前倾。']},
    {keys: ['单腿臀桥'], name: '单腿臀桥', role: '臀大肌（单侧）',
      points: ['一腿伸直抬起，另一脚踩地。', '顶端臀收紧，髋伸到一条线。', '别用顶腰代替伸髋。']},
    {keys: ['反向划船', 'inverted row'], name: '反向划船', role: '中背与背阔',
      points: ['杠在腰高，身体保持一条线。', '先收肩胛，再拉胸向杠。', '脚越往前越难，量力调整。']},
    {keys: ['杠铃臀推'], name: '杠铃臀推', role: '臀大肌',
      points: ['上背靠凳，杠压在髋部（垫个护垫）。', '顶端臀收紧停 1 秒。', '下巴微收，别用顶腰代替伸髋。']},
    {keys: ['器械推肩', '坐姿推肩'], name: '器械推肩', role: '三角肌与三头',
      points: ['座椅让握把与肩同高。', '肩胛下沉，背贴靠垫。', '推到肘微屈即可，别锁死。']},
    {keys: ['绳索拉臀', 'pull through'], name: '绳索拉臀', role: '臀与腘绳',
      points: ['背对绳索，绳从胯下穿过。', '先髋后移，再顶髋站直。', '别用手臂拉，也别弓腰。']}
  ];

  /** 新手向的一句话「怎么做」：只描述动作过程，不讲训练安排。 */
  const EXERCISE_HOW = {
    '颈前深蹲': '杠放锁骨前、肘抬高，直上直下蹲起。',
    '高脚杯深蹲': '抱哑铃贴胸，屈髋下蹲再站起。',
    '保加利亚分腿蹲': '后脚搭凳，前腿屈膝下蹲再站起。',
    '深蹲': '双脚与肩同宽，屈髋下蹲再站起。',
    '罗马尼亚硬拉': '膝微屈，髋后移把杠下放再顶髋。',
    '硬拉': '杠贴小腿，蹬地顶髋把杠拉起。',
    '腿举': '坐靠垫，双脚蹬板伸腿再屈膝。',
    '提踵': '前脚掌踩高，脚跟抬起再落下。',
    '上斜卧推': '凳调 30~45°，把杠从胸上方推起。',
    '哑铃卧推': '仰卧，两只哑铃从胸侧推起。',
    '卧推': '仰卧，杠从乳线推到手臂伸直。',
    '哑铃肩推': '坐姿，哑铃从耳侧推到头顶。',
    '侧平举': '双臂微屈，从体侧抬到肩高。',
    '绳索下压': '站绳索前，肘固定，把绳往下压到伸直。',
    '双杠臂屈伸': '撑双杠，屈肘下放再撑起。',
    '俯卧撑': '手撑地，身体一条线，屈肘下放再撑起。',
    '引体向上': '握杠悬垂，把身体拉到下巴过杠。',
    '高位下拉': '坐姿，把横杆拉到锁骨前。',
    '杠铃划船': '俯身握杠，把杠拉向肚脐。',
    '坐姿划船': '坐姿拉把手到腹部，先收肩胛。',
    '面拉': '把绳拉向眉心，肘高于手。',
    '哑铃弯举': '站姿，屈肘把哑铃举到肩前。',
    '直臂下压': '手臂近直，以肩为轴把杆压向大腿。',
    '平板支撑': '肘撑地，身体一条线保持不动。',
    '卷腹': '仰卧屈膝，肩胛离地卷起上背。',
    '农夫行走': '两手提重物，小步走稳。',
    '壶铃摇摆': '屈髋后摆，再顶髋把壶铃甩到胸前。',
    '跑步': '保持步频，落地在重心下方。',
    '有氧': '快走、骑车或椭圆机，持续 15~30 分钟。',
    '拉伸': '把肌肉拉到有牵拉感，停 20~30 秒。',
    '杠铃肩推': '站姿把杠从锁骨推到头顶。',
    '阿诺德推举': '掌心朝内起推，推到顶转成掌心朝前。',
    '俯身飞鸟': '俯身，双臂向两侧打开再合。',
    '前平举': '手臂伸直，把哑铃抬到肩高。',
    '绳索夹胸': '站龙门架中间，双臂向前合拢。',
    '坐姿推胸': '坐器械前，把把手推到手臂近直。',
    '器械卧推': '坐器械前，把把手推到手臂近直。',
    '单臂哑铃划船': '一手撑凳，另一手把哑铃拉向髋。',
    'T 杠划船': '俯身握 T 杠，拉向胸腹。',
    '直腿硬拉': '膝近直，髋后移把杠下放。',
    '臀桥 / 臀推': '上背靠地或凳，顶髋把臀收紧。',
    '腿弯举': '俯卧或坐姿，屈膝把垫子勾起。',
    '腿屈伸': '坐器械，伸膝把小腿抬起。',
    '箭步蹲': '向前跨一步，双膝弯曲下蹲再起。',
    '侧弓步': '向侧跨大步，屈髋下蹲再回。',
    '台阶': '单脚踩上台阶，蹬起再退下。',
    '悬垂举腿': '悬垂，屈髋把腿抬向胸口。',
    '俄罗斯转体': '坐姿后仰，胸廓左右转。',
    '死虫': '仰卧，对侧手脚缓慢伸直再收回。',
    '鸟狗': '四点支撑，对侧手脚伸直保持。',
    '侧平板': '侧撑，髋抬起让身体成一条线。',
    '山羊挺身': '俯卧器械，屈髋下放再挺身。',
    '锤式弯举': '掌心相对，屈肘举起哑铃。',
    '窄距卧推': '窄握杠，屈肘下放到下胸再推起。',
    '上斜飞鸟': '上斜凳，双臂打开再合拢。',
    '波比跳': '下蹲撑地跳成平板，再收腿跳起。',
    '开合跳': '跳起分腿同时双手上举，再并回。',
    '跳绳': '手腕摇绳，前脚掌轻跳。',
    '划船机': '腿蹬、髋伸、手拉，回程反过来。',
    '椭圆机': '双脚踩踏板，手脚同步前后摆。',
    '动感单车': '坐稳蹬踏，保持 70~90 转/分。',
    '游泳': '在水中用自由泳或蛙泳连续游。',
    '史密斯机深蹲': '杠在轨道上，屈髋下蹲再站起。',
    '史密斯机卧推': '仰卧，把杠沿轨道推到顶。',
    '器械卧推': '坐稳，双手推把手到手臂伸直再回落。',
    '髋内收': '坐器械，双腿从外向内合拢。',
    '坐姿绳索划船': '坐姿把绳索把手拉向腹部。',
    '反手引体向上': '反握杠，把身体拉到下巴过杠。',
    '坐姿提踵': '坐姿膝上压垫，脚跟抬起再落下。',
    '早安式': '杠放斜方，屈髋前倾再起身。',
    '集中弯举': '肘抵大腿，单手屈肘举起。',
    '斜托弯举': '腋下贴斜托，屈肘举起再放下。',
    '仰卧臂屈伸': '仰卧，屈肘把杠下放到额头再伸直。',
    '反向飞鸟': '俯身，双臂向两侧打开。',
    '耸肩': '站直，把肩膀耸到耳旁再落下。',
    '腕弯举': '前臂固定，只动手腕卷起重量。',
    '仰卧举腿': '仰卧，双腿伸直抬到垂直再慢落。',
    '空中自行车': '仰卧，对侧肘膝相碰，交替蹬腿。',
    '反向卷腹': '仰卧，屈膝把骨盆卷向胸口。',
    '绳索卷腹': '跪姿握绳，卷腹把肘拉向膝。',
    '登山跑': '平板撑，双膝交替向胸口收。',
    '跳箱': '屈膝摆臂跳上箱，再轻落。',
    '药球砸地': '举球过顶，用力向地面砸。',
    '器械夹胸': '坐蝴蝶机，双臂向中间合拢。',
    '绳索弯举': '站绳索前，屈肘把绳拉起。',
    '直臂下拉': '站高位下拉前，手臂伸直往下压。',
    '相扑硬拉': '宽站距，蹬地顶髋拉起杠。',
    '泽奇深蹲': '杠抱肘弯，屈髋下蹲再站起。',
    '单腿臀桥': '单脚踩地，顶髋把臀抬起。',
    '反向划船': '握低杠，身体后仰把胸拉向杠。',
    '杠铃臀推': '上背靠凳，杠压髋部顶起。',
    '器械推肩': '坐器械，把把手从肩高推到头顶。',
    '绳索拉臀': '背对绳索，髋后移再顶髋。'
  };
  /** 去掉空白与括号补充，名字里常见的「（器械版）」不影响匹配。 */
  function normalizeExerciseName(value) {
    return String(value || '').replace(/\s+/g, '').replace(/[（(][^）)]*[）)]/g, '');
  }
  /** 精确优先、其次取最长关键词：这样「颈前深蹲」不会被「深蹲」抢走。 */
  function exerciseGuideFor(name) {
    const raw = String(name || '').trim();
    const text = normalizeExerciseName(raw);
    let best = null, bestLen = 0;
    if (text) {
      for (const guide of EXERCISE_GUIDES) {
        for (const key of guide.keys) {
          if (text.includes(key) && key.length > bestLen) { best = guide; bestLen = key.length; }
        }
      }
    }
    if (best) return best;
    return {
      name: raw || '这个动作',
      role: '本地还没有收录这个动作',
      points: ['先把动作名记准；下次记录沿用同一个名字，才能对上次的组次与负重。',
        '不确定器械或发力位置时，先问教练或看一遍示范，不要直接上大重量。']
    };
  }
  function closeExerciseGuide() {
    const root = $('#exercise-guide');
    if (root) root.hidden = true;
  }
  function showExerciseGuide(name) {
    const root = $('#exercise-guide');
    if (!root) { notice('动作说明暂时打不开。', true); return; }
    const guide = exerciseGuideFor(name);
    $('#exercise-guide-title').textContent = guide.name;
    $('#exercise-guide-role').textContent = guide.role;
    // 新手先看「怎么做」，再看要点；没有收录时这行不出现，不留空白。
    const how = EXERCISE_HOW[guide.name] || '';
    const howNode = $('#exercise-guide-how');
    if (howNode) { howNode.hidden = !how; howNode.textContent = how ? '怎么做：' + how : ''; }
    $('#exercise-guide-points').innerHTML = guide.points.map(point => '<li>' + esc(point) + '</li>').join('');
    root.hidden = false;
    const ok = $('#exercise-guide-ok');
    if (ok) ok.focus();
  }
  function installExerciseGuide() {
    const root = $('#exercise-guide');
    if (!root || root.dataset.wired) return;
    root.dataset.wired = '1';
    const ok = $('#exercise-guide-ok');
    if (ok) ok.addEventListener('click', closeExerciseGuide);
    root.addEventListener('click', event => { if (event.target === root) closeExerciseGuide(); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !root.hidden) closeExerciseGuide();
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 训练日志渲染与表单读取：动作行/组次、草稿、保存后总结。纯搬家自 68，行为保持不变。

  /** 一组一条：旧记录没有 setDetails 时，用 sets/次/负重复制出同样多组。 */
  function trainingSetDetails(item) {
    const bodyweight = isBodyweightMove(item && item.name);
    // 自重动作的 0 kg 只是「没配重」的另一种写法：显示成空，别让用户看到「0 kg」以为填漏了。
    const normWeight = value => {
      const weight = number(value);
      return bodyweight && weight !== null && weight <= 0 ? null : weight;
    };
    const details = Array.isArray(item && item.setDetails) ? item.setDetails : null;
    if (details && details.length) return details.slice(0, 30).map(set => ({reps: number(set.reps), weight: normWeight(set.weight), done: set.done === true}));
    const count = Math.max(1, Math.min(30, Math.round(number(item && item.sets) || 1)));
    return Array.from({length: count}, () => ({reps: number(item && item.reps), weight: normWeight(item && item.weight)}));
  }

  function setRowHtml(set, index) {
    const n = index + 1;
    const value = v => v === null || v === undefined ? '' : ` value="${Number(v)}"`;
    // 2026-11-11 晚：这里不再是一张表（表头 + 两个输入框），而是一行手账：
    // 「◯ 1  10 次 × 60 kg   ×」，数字本身就是主角，单位只跟一次，改数时只有一条下划线出现。
    return `<div class="set-row${set && set.done ? ' is-done' : ''}" data-set-row><button type="button" class="set-check" data-set-done aria-pressed="${set && set.done ? 'true' : 'false'}" aria-label="标记第 ${n} 组完成">✓</button>`
      + `<span class="set-no" aria-hidden="true">${n}</span>`
      + `<span class="set-values">`
      + `<label class="set-value"><input data-set="reps" type="number" inputmode="numeric" min="0" max="200" step="1" aria-label="第 ${n} 组次数" placeholder="—"${value(set.reps)}><small>次</small></label>`
      + `<span class="set-times" aria-hidden="true">×</span>`
      + `<label class="set-value is-kg"><input data-set="weight" type="number" inputmode="decimal" min="0" max="500" step="0.5" aria-label="第 ${n} 组负重公斤" placeholder="—"${value(set.weight)}><small>kg</small></label>`
      + `</span>`
      + `<button type="button" class="set-remove" data-set-remove aria-label="移除第 ${n} 组">×</button></div>`;
  }

  /** 配速按「分钟 / 公里」算，显示成 6'00"。 */
  function fmtPace(minutesPerKm) {
    const total = Math.round(minutesPerKm * 60);
    return Math.floor(total / 60) + "'" + String(total % 60).padStart(2, '0') + '"';
  }

  function cardioRowHtml(item) {
    const value = v => v === null || v === undefined ? '' : ` value="${Number(v)}"`;
    return `<div class="cardio-row" data-cardio-row><span class="cardio-mark" aria-hidden="true">跑</span>`
      + `<span class="set-values"><label class="set-value"><input data-cardio="distance" type="number" inputmode="decimal" min="0" max="200" step="0.1" placeholder="—" aria-label="距离公里"${value(item.distanceKm)}><small>km</small></label>`
      + `<span class="set-times" aria-hidden="true">×</span>`
      + `<label class="set-value is-kg"><input data-cardio="minutes" type="number" inputmode="numeric" min="0" max="600" step="1" placeholder="—" aria-label="时长分钟"${value(item.durationMin)}><small>分钟</small></label></span>`
      + `<span class="cardio-pace" data-cardio-pace>配速 —</span></div>`;
  }

  /** 有氧行右侧的配速跟着两个输入走；容器可以是整行也可以是有氧行本身。 */
  function refreshCardioPace(container) {
    if (!container) return;
    const row = container.matches?.('[data-cardio-row]') ? container : $('[data-cardio-row]', container);
    if (!row) return;
    const out = $('[data-cardio-pace]', row);
    if (!out) return;
    const km = number($('[data-cardio="distance"]', row)?.value);
    const min = number($('[data-cardio="minutes"]', row)?.value);
    out.textContent = km && min ? '配速 ' + fmtPace(min / km) : '配速 —';
  }

  /** 动作名改成「跑步」时当场换成有氧表单，改回力量动作再换回来。 */
  function syncExerciseMode(row) {
    if (!row) return;
    const want = isCardioName($('[data-exercise="name"]', row)?.value) ? '1' : '0';
    if ((row.dataset.cardio || '0') === want) {refreshSetRow(row); return;}
    row.dataset.cardio = want;
    const list = $('[data-set-list]', row), foot = $('.set-foot', row);
    if (want === '1') {
      if (list) list.innerHTML = cardioRowHtml({name: $('[data-exercise="name"]', row)?.value});
      if (foot) foot.innerHTML = '<span class="row-meta">有氧记录</span>';
    } else {
      if (list) list.innerHTML = setRowHtml({reps: null, weight: null}, 0);
      if (foot) foot.innerHTML = '<button type="button" class="text-button" data-set-add>＋ 加一组</button><span class="row-meta">容量 <b data-set-volume>—</b></span>';
      refreshSetRow(row);
    }
    refreshCardioPace(row);
  }

  function exerciseRowHtml(item, index) {
    const n = index + 1;
    const cardio = isCardioItem(item);
    const rirValue = [0, 1, 2, 3].includes(number(item && item.rir)) ? number(item.rir) : null;
    const rirButtons = [[0, '0'], [1, '1'], [2, '2'], [3, '3+']].map(([value, label]) =>
      `<button type="button" class="rir-chip" data-rir="${value}" role="radio" aria-checked="${rirValue === value}" aria-label="顶组还能做 ${label} 次">${label}</button>`).join('');
    const rirRow = cardio ? '' : `<div class="rir-row" data-rir-row role="radiogroup" aria-label="顶组余力 RIR（还能标准做几次，可不填）"><span class="rir-label">顶组余力 RIR</span>${rirButtons}</div>`;
    const body = cardio ? cardioRowHtml(item) : '<div class="set-table-head" aria-hidden="true"><span></span><span>组</span><span>次数 × 负重</span><span></span></div>' + trainingSetDetails(item).map(setRowHtml).join('');
    const foot = cardio
      ? '<span class="row-meta">有氧记录</span>'
      : '<button type="button" class="text-button" data-set-add>＋ 加一组</button><span class="row-meta">容量 <b data-set-volume>—</b></span>';
    // 行的身份要写回 DOM：planIndex 决定勾组后回写哪一条今日清单，fromPlan 决定取消勾选时能不能回收。
    // 缺了这两个属性，表单一旦重建（切日期 / 切页）就再也认不出这行，清单完成度永远停在原地。
    const planAttr = item.planIndex === null || item.planIndex === undefined ? '' : ` data-plan-index="${Number(item.planIndex)}"`;
    const fromAttr = item.fromPlan ? ' data-from-plan="1"' : '';
    return `<div class="training-row" data-exercise-row="${index}" data-exercise-id="${esc(item.id || '')}" data-cardio="${cardio ? 1 : 0}"${rirValue === null ? '' : ` data-rir="${rirValue}"`}${planAttr}${fromAttr}>`
      + `<div class="exercise-row-head"><span class="exercise-no" aria-hidden="true">${n}</span>`
      + `<div class="exercise-name-row${item.name ? ' is-locked' : ''}">${item.weightApprox ? '<span class="exercise-approx" title="重量是按体重推算的起步值，练完一次按实际校准">约</span>' : ''}<input data-exercise="name" value="${esc(item.name || '')}" maxlength="60" placeholder="动作名，例如卧推" aria-label="第 ${n} 个动作名称"${item.name ? ' readonly' : ''}><button type="button" class="exercise-name-open" data-exercise-open aria-haspopup="dialog" aria-label="查看动作说明：${esc(item.name || '')}">${esc(item.name || '')}</button><button type="button" class="exercise-name-edit" data-exercise-edit aria-label="修改动作名称">改</button><button type="button" class="exercise-bodyweight" data-exercise-bodyweight aria-pressed="${isBodyweightMove(item.name) ? 'true' : 'false'}" title="标为自重动作：不填负重也算完整">${isBodyweightMove(item.name) ? '自重 ✓' : '自重'}</button></div>`
      + `<button type="button" class="text-button exercise-remove" data-exercise-remove="${index}" aria-label="移除这个动作">移除</button></div>`
      + `<div class="set-list" data-set-list>${body}</div>`
      + `<div class="set-foot">${foot}</div>`
      + rirRow
      // 练完的动作收成一行成就摘要（2026-11-23）：只在全部组勾完且不止一个动作时显示。
      + `<div class="exercise-done-line" data-done-line><span class="exercise-done-mark" aria-hidden="true">✓</span><span data-done-text></span>`
      + `<button type="button" class="text-button" data-done-expand aria-label="展开这个动作的组次">展开</button></div></div>`;
  }

  /** 一组增删后重排序号、重算该动作容量；只改 UI，保存时才落库。 */
  function refreshSetRow(row) {
    const sets = $$('[data-set-row]', row);
    const bodyweight = isBodyweightMove($('[data-exercise="name"]', row)?.value);
    let repsTotal = 0;
    sets.forEach((set, index) => {
      const n = index + 1;
      const no = $('.set-no', set); if (no) no.textContent = String(n);
      const remove = $('[data-set-remove]', set);
      if (remove) { remove.disabled = sets.length <= 1; remove.setAttribute('aria-label', '移除第 ' + n + ' 组'); }
      const done = $('[data-set-done]', set);
      if (done) done.setAttribute('aria-label', '标记第 ' + n + ' 组完成');
      const reps = $('[data-set="reps"]', set);
      if (reps) reps.setAttribute('aria-label', '第 ' + n + ' 组次数');
      const weight = $('[data-set="weight"]', set);
      if (weight) {
        weight.setAttribute('aria-label', '第 ' + n + ' 组负重公斤');
        // 自重动作的负重格写「自重」：不是漏填，而是这个动作本来就没有配重（也可填负重引体用的片重）。
        weight.placeholder = bodyweight ? '自重' : '—';
        weight.closest('.set-value')?.classList.toggle('is-bodyweight', bodyweight);
      }
      repsTotal += number($('[data-set="reps"]', set)?.value) || 0;
    });
    const volume = sets.reduce((sum, set) => {
      const reps = number($('[data-set="reps"]', set)?.value), weight = number($('[data-set="weight"]', set)?.value);
      return reps !== null && weight !== null ? sum + reps * weight : sum;
    }, 0);
    const out = $('[data-set-volume]', row);
    if (out) out.textContent = volume > 0 ? fmt(volume, 0) + ' kg' : bodyweight && repsTotal > 0 ? fmt(repsTotal, 0) + ' 次' : '—';
    refreshCompletionState(row);
  }

  /**
   * 全部组勾完后把动作收成一行「✓ 名称 · N 组 · 容量 X kg」；点「展开」或改动任一组就展开。
   * 收起只是 CSS 收起——组次输入仍在 DOM 里，保存与草稿照常读得到。
   */
  let trainingAutoFinishKey = '';
  /** 所有动作都勾选完成（有氧需有距离或时长）且每项数据可保存时，自动打开结束训练确认框；只弹一次，取消后不反复骚扰。 */
  function maybeAutoOpenTrainingFinish() {
    const box = $('#training-exercises');
    if (!box) return;
    const rows = $$('[data-exercise-row]', box).filter(row => String($('[data-exercise="name"]', row)?.value || '').trim());
    if (!rows.length) { trainingAutoFinishKey = ''; return; }
    let allDone = true, allValid = true;
    const parts = [];
    for (const row of rows) {
      const name = String($('[data-exercise="name"]', row)?.value || '').trim();
      if (row.dataset.cardio === '1') {
        const km = number($('[data-cardio="distance"]', row)?.value), min = number($('[data-cardio="minutes"]', row)?.value);
        if (!(km > 0 || min > 0)) { allDone = false; allValid = false; }
        parts.push(name + ':cardio:' + km + ':' + min);
        continue;
      }
      const sets = $$('[data-set-row]', row);
      const bw = isBodyweightMove(name);
      const rowDone = sets.length > 0 && sets.every(set => $('[data-set-done]', set)?.getAttribute('aria-pressed') === 'true');
      if (!rowDone) { allDone = false; parts.push(name + ':pending'); continue; }
      const valid = sets.every(set => number($('[data-set="reps"]', set)?.value) !== null && (bw || number($('[data-set="weight"]', set)?.value) !== null));
      if (!valid) allValid = false;
      parts.push(name + ':' + sets.map(set => (number($('[data-set="reps"]', set)?.value) ?? '-') + 'x' + (number($('[data-set="weight"]', set)?.value) ?? '-')).join(','));
    }
    if (!allDone) { trainingAutoFinishKey = ''; return; }
    const key = activeDate + '|' + parts.join('|');
    if (!allValid || key === trainingAutoFinishKey) return;
    trainingAutoFinishKey = key;
    setTimeout(() => { if (typeof saveTrainingLog === 'function') saveTrainingLog().catch(error => notice(error.message, true)); }, 160);
  }
  function refreshCompletionState(anchorRow = null) {
    const box = $('#training-exercises');
    if (!box) return;
    const anchor = anchorRow || document.activeElement?.closest?.('[data-exercise-row]') || null;
    const topBefore = anchor && typeof anchor.getBoundingClientRect === 'function' ? anchor.getBoundingClientRect().top : null;
    const rows = $$('[data-exercise-row]', box);
    rows.forEach(row => {
      if (row.dataset.cardio === '1') { row.classList.remove('is-complete'); return; }
      const sets = $$('[data-set-row]', row);
      const name = String($('[data-exercise="name"]', row)?.value || '').trim();
      const allDone = sets.length > 0
        && sets.every(set => $('[data-set-done]', set)?.getAttribute('aria-pressed') === 'true');
      // 只有一个动作时不收：刚练完就消失会让人以为记录丢了。
      const collapse = allDone && rows.length >= 2 && !!name && row.dataset.expanded !== '1';
      const line = $('[data-done-line]', row);
      if (line) {
        const volume = $('[data-set-volume]', row)?.textContent || '—';
        const text = $('[data-done-text]', line);
        if (text) text.textContent = `${name} · ${sets.length} 组 · 容量 ${volume}`;
      }
      row.classList.toggle('is-complete', collapse);
    });
    // 收起会缩短文档，浏览器可能把页面夹回顶部；把当前动作钉在原来的视口位置。
    if (anchor && topBefore !== null && typeof anchor.getBoundingClientRect === 'function' && typeof window !== 'undefined' && typeof window.scrollBy === 'function') {
      const delta = anchor.getBoundingClientRect().top - topBefore;
      if (Math.abs(delta) > 0.5) window.scrollBy(0, delta);
    }
  }

  /** 增删动作后统一重排序号：行前的数字、移除按钮与输入框的 aria-label 都跟着行序走。 */
  function renumberExerciseRows() {
    const box = $('#training-exercises');
    if (!box) return;
    $$('[data-exercise-row]', box).forEach((row, index) => {
      row.dataset.exerciseRow = String(index);
      const no = $('.exercise-no', row);
      if (no) no.textContent = String(index + 1);
      const remove = $('[data-exercise-remove]', row);
      if (remove) { remove.dataset.exerciseRemove = String(index); remove.setAttribute('aria-label', '移除第 ' + (index + 1) + ' 个动作'); }
      const name = $('[data-exercise="name"]', row);
      if (name) name.setAttribute('aria-label', '第 ' + (index + 1) + ' 个动作名称');
    });
  }

  /** Adds one exercise row, optionally pre-filled; shared by the 添加动作 button and the preset chips. */
  function appendExerciseRow(name, values) {
    const box = $('#training-exercises');
    if (!box) return null;
    const index = box.querySelectorAll('[data-exercise-row]').length;
    if (index >= 12) {notice('一次最多记录 12 个动作。', true); return null;}
    // exerciseRowHtml 自己就带 .training-row 外壳：这里只做临时容器，取出那一行再加进列表。
    // （1.3.44 起这里多包了一层 .training-row，导致每加一个动作多出一行空白、编号跳号。）
    const holder = document.createElement('div');
    holder.innerHTML = exerciseRowHtml({
      name: name || '',
      id: '',
      sets: values && values.sets,
      reps: values && values.reps,
      weight: values && values.weight
    }, index);
    const row = holder.firstElementChild;
    if (!row) return null;
    box.append(row);
    renumberExerciseRows();
    return row;
  }

  /** Chips for the selected template. 小号胶囊：它们是「快捷方式」，不该和主行动一样重。 */
  function renderTrainingPresets() {
    const box = $('#training-presets'), form = $('#training-form');
    if (!box || !form) return;
    const template = TRAINING_TEMPLATES[form.elements.template.value] ? form.elements.template.value : 'push';
    box.innerHTML = (EXERCISE_PRESETS[template] || []).map(name => `<button type="button" class="preset-chip" data-training-preset="${esc(name)}">${esc(name)}</button>`).join('');
    box.dataset.template = template;
  }

  /**
   * 计划 → 执行区预填（2026-11-22 四模块清单之二）：只产数据、不写库，
   * 用户核对后点「保存训练」才落。优先用今天 AI 排的未完成动作，其次用本周计划当天的动作。
   */
  function seedExercisesFromPlan(date) {
    if (typeof trainingEnabled === 'function' && !trainingEnabled()) return [];
    let plan = [];
    if (typeof aiPlanStore === 'function') {
      try { plan = aiPlanStore(date) || []; } catch { plan = []; }
    }
    const pending = plan.map((item, index) => ({item, index}))
      .filter(row => row.item && row.item.name && row.item.done !== true);
    if (pending.length) {
      // planIndex 指向 aiPlanStore 里的原始下标：清单里已有做完的动作时，播种行的序号不等于清单下标。
      return pending.map(({item, index}) => ({name: item.name, planIndex: index, sets: item.sets || 1, reps: item.reps || null, weight: item.weight ?? null, distanceKm: item.distanceKm ?? null, durationMin: item.durationMin ?? null,
        ...(item.weightApprox ? {weightApprox: true} : {})}));
    }
    const week = typeof cachedWeekPlan === 'function' ? cachedWeekPlan() : null;
    const day = week && Array.isArray(week.days) ? week.days.find(row => row && row.date === date) : null;
    if (day && Array.isArray(day.exercises) && day.exercises.length) {
      return day.exercises.map(item => ({name: item.name, sets: item.sets || 1, reps: item.reps || null, weight: item.weight ?? null, distanceKm: item.distanceKm ?? null, durationMin: item.durationMin ?? null,
        ...(item.weightApprox ? {weightApprox: true} : {})}));
    }
    return [];
  }

  function draftRowsFromForm() {
    const box = $('#training-exercises');
    if (!box) return null;
    const rows = [...box.querySelectorAll('[data-exercise-row]')].map(row => {
      const name = ($('[data-exercise="name"]', row)?.value || '').trim();
      if (!name) return null;
      // 草稿必须带住行的身份：id 用于对位、planIndex 用于回写今日清单、weightApprox 决定要不要显示「约」、
      // fromPlan 决定取消勾选时能不能回收。以前只存 name + setDetails，重渲染后这四样全丢。
      const meta = {
        id: row.dataset.exerciseId || '',
        ...(row.dataset.planIndex === undefined || row.dataset.planIndex === '' ? {} : {planIndex: Number(row.dataset.planIndex)}),
        ...(row.dataset.fromPlan === '1' ? {fromPlan: true} : {}),
        ...($('.exercise-approx', row) ? {weightApprox: true} : {})
      };
      if (row.dataset.cardio === '1') {
        return {...meta, name, distanceKm: number($('[data-cardio="distance"]', row)?.value), durationMin: number($('[data-cardio="minutes"]', row)?.value)};
      }
      const setDetails = [...row.querySelectorAll('[data-set-row]')].map(set => ({
        reps: number($('[data-set="reps"]', set)?.value),
        weight: number($('[data-set="weight"]', set)?.value),
        done: $('[data-set-done]', set)?.getAttribute('aria-pressed') === 'true'
      }));
      const rir = number(row.dataset.rir);
      return {...meta, name, setDetails, ...(rir === null ? {} : {rir})};
    }).filter(Boolean);
    return rows.length ? rows : null;
  }

  function rememberTrainingDraft() {
    const rows = draftRowsFromForm();
    if (rows) trainingDrafts.set(activeDate, rows);
    else trainingDrafts.delete(activeDate);
    setDraftState(rows ? '已暂存' : '');
  }

  function forgetTrainingDraft(date = activeDate) { trainingDrafts.delete(date); }

  function renderTrainingLog(rowsOverride = null) {
    const form = $('#training-form');
    if (!form) return;
    // 日志重画/换日期会替换动作行：停掉挂在这些行上的休息计时，避免留下看不见的倒计时。
    if (typeof stopRestTimer === 'function') stopRestTimer();
    // 强度反馈只在结束训练弹窗里问一次（2026-11-23 删掉卡片底部那一行），这里不再刷新行内档位。
    const row = habitRowFor(activeDate);
    const exercises = exercisesFor(activeDate);
    const box = $('#training-exercises');
    // 2026-11-22：今天还没记动作时，把计划播成可打卡的行（每组带 ○）。清空或保存后不再自动播。
    // 2026-11-23 Phase 2：抑制标记按「清单快照」持久化，刷新后不会把清掉的动作又播回来。
    const planNow = typeof aiPlanStore === 'function' ? (aiPlanStore(activeDate) || []) : [];
    const muted = seedMutedFor(planNow);
    const seeds = exercises.length || muted ? [] : seedExercisesFromPlan(activeDate);
    const draft = trainingDrafts.get(activeDate);
    const rows = Array.isArray(rowsOverride) ? rowsOverride
      : (draft && draft.length ? draft : (exercises.length ? exercises : (seeds.length ? seeds : [{name: '', sets: 1, reps: null, weight: null}])));
    // 换一天就收起上一天残留的「撤销」条。
    if (undoClearRow && undoClearDate !== activeDate) hideTrainingUndo();
    // 模板跟着动作走（2026-11-23）：播种 / 照上次练 / 周计划带进来的动作决定顶部模板；
    // 用户在当天手选过模板就不再覆盖（form.dataset.templateTouched = 当天日期）。
    const touched = form.dataset.templateTouched === activeDate;
    const storedTemplate = TRAINING_TEMPLATES[row?.template] ? row.template : null;
    const autoTemplate = typeof dominantTemplateFor === 'function'
      ? dominantTemplateFor(rows.map(item => String(item && item.name || '').trim())) : null;
    const template = touched
      ? (TRAINING_TEMPLATES[form.elements.template.value] ? form.elements.template.value : 'push')
      : (storedTemplate || autoTemplate || 'push');
    if (!touched && document.activeElement !== form.elements.template) form.elements.template.value = template;
    box.innerHTML = rows.map(exerciseRowHtml).join('');
    // planIndex 由 exerciseRowHtml 直接写在行上（来自种子或草稿），不再按渲染序号补写：
    // 草稿里用户可能加过行、删过行，按序号补写会把勾组回写到错误的清单项。
    if (!box.dataset.draftWired) {
      box.dataset.draftWired = '1';
      const remember = () => rememberTrainingDraft();
      box.addEventListener('input', remember);
      box.addEventListener('change', remember);
      box.addEventListener('focusout', remember);
      // 勾组 / 加组 / 删组走 click，等 DOM 更新完再记一份。
      box.addEventListener('click', event => {
        if (event.target.closest('[data-set-done], [data-set-add], [data-exercise-remove], [data-rir]')) setTimeout(remember, 0);
      });
    }
    $$('[data-exercise-row]', box).forEach(refreshSetRow);
    $$('[data-exercise-row]', box).filter(node => node.dataset.cardio === '1').forEach(node => refreshCardioPace(node));
    renderTrainingPresets();
    const tag = $('#training-tag');
    // 训练状态只认动作（2026-11-18）；rest 是用户明确记下的「今天休息」，缺失才是「未记录」。
    const restMarked = !!row && (row.training === false || String(row.training) === 'false') && !exercises.length;
    if (tag) {
      // 播种行（只写 DOM、未落库）与已存记录要分开说：三行动作配「未记录」会让人以为播种失败。
      const seeded = !exercises.length && seeds.length > 0;
      tag.textContent = exercises.length ? `${TRAINING_TEMPLATES[template]} · ${exercises.length} 个动作`
        : seeded ? `已排入 · ${seeds.length} 个动作`
        : restMarked ? '休息日' : '未记录';
    }
    const restButton = $('#training-rest');
    if (restButton) {
      restButton.hidden = !trainingEnabled() || exercises.length > 0;
      restButton.textContent = restMarked ? '取消休息' : '记为休息';
    }
    const clearSaved = $('#training-clear-saved'); if (clearSaved) clearSaved.hidden = !(trainingEnabled() && exercises.length > 0);
    // 换一天时，草稿状态跟着那天走（有草稿=已暂存）；保存后会再覆盖成「✓ 已记录」。
    setDraftState(trainingDrafts.get(activeDate) ? '已暂存' : '');
  }

  /** 照上一次训练预填表单（只改草稿，不落库）；主流健身 App 都靠这一下省掉重复输入。 */
  function repeatLastTraining() {
    const sessions = (state.habits || [])
      .filter(row => row && row.date < activeDate && Array.isArray(row.exercises) && row.exercises.length)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!sessions.length) { notice('还没有可照抄的训练记录，先记一次。'); return; }
    const last = sessions[0];
    renderTrainingLog(last.exercises.map(item => ({name: item.name, sets: item.sets, reps: item.reps, weight: item.weight, distanceKm: item.distanceKm, durationMin: item.durationMin, ...(Array.isArray(item.setDetails) && item.setDetails.length ? {setDetails: item.setDetails.map(set => ({reps: number(set && set.reps), weight: number(set && set.weight), done: false}))} : {})})));
    if (typeof rememberTrainingDraft === 'function') rememberTrainingDraft();
    notice(`已照 ${last.date.slice(5)} 的训练填好；核对实际组次后点「结束训练」。`);
    $('#training-form')?.scrollIntoView({block: 'start', behavior: 'smooth'});
  }

  function readTrainingExercises() {
    const box = $('#training-exercises');
    // 2026-11-17：有氧动作终于有输入框了（距离 / 时长），不再靠「与上次记录对位继承」。
    return [...box.querySelectorAll('[data-exercise-row]')].map(row => {
      const name = $('[data-exercise="name"]', row).value.trim().slice(0, 60);
      // 没有 id 说明是新加的一行，给它一个，后续对位就靠它。
      const id = row.dataset.exerciseId || ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'ex-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8));
      // 表单按 DOM 重建时要把「这条是勾选计划加进来的」带过去，否则取消勾选就再也认不出它。
      const carried = (typeof exercisesFor === 'function' ? exercisesFor(activeDate) : [])
        .find(item => item && (item.id === id || String(item.name || '').trim() === name));
      // 行上的 data-from-plan 是草稿恢复后的唯一线索；能查回记录时以记录为准。
      const fromPlan = (row.dataset.fromPlan === '1' || (carried && carried.fromPlan === true)) ? {fromPlan: true} : {};
      if (row.dataset.cardio === '1') {
        return {...fromPlan, id, name, cardio: true, distanceKm: number($('[data-cardio="distance"]', row)?.value), durationMin: number($('[data-cardio="minutes"]', row)?.value), sets: 0, reps: null, weight: null, setDetails: []};
      }
      const setDetails = $$('[data-set-row]', row).map(set => ({
        reps: number($('[data-set="reps"]', set).value),
        weight: number($('[data-set="weight"]', set).value),
        done: $('[data-set-done]', set)?.getAttribute('aria-pressed') === 'true'
      }));
      // 外层汇总是「顶组」口径：sets = 组数、reps = 最重那组的次数、weight = 最重组的重量。
      // 容量与基线都看 setDetails，这三个数只给旧读取路径与显示用；以前是「第一组次数 × 最大重量」。
      const topSet = setDetails.reduce((best, set) => {
        if (!best) return set;
        const kg = set.weight === null ? -1 : set.weight;
        const bestKg = best.weight === null ? -1 : best.weight;
        const better = kg > bestKg || (kg === bestKg && (set.reps || 0) > (best.reps || 0));
        return better ? set : best;
      }, null);
      const rir = number(row.dataset.rir);
      return {...fromPlan, id, name, setDetails, sets: setDetails.length,
        reps: topSet ? topSet.reps : null, weight: topSet ? topSet.weight : null, ...(rir === null ? {} : {rir})};
    }).filter(item => item.name || item.distanceKm !== null || item.durationMin !== null || item.setDetails.some(set => set.reps !== null || set.weight !== null));
  }

  /** 保存后的课后总结：容量、组数、和上次比、下次怎么做；不打断操作，放在表单下方。 */
  function renderTrainingSummary(items) {
    const box = $('#training-summary');
    if (!box) return;
    const stats = typeof trainingStatsOf === 'function' ? trainingStatsOf(items) : {volume: trainingVolumeOf(items), sets: 0, bodyweightReps: 0};
    const volume = stats.volume;
    const sets = stats.sets || (items || []).reduce((sum, item) => sum + (Array.isArray(item.setDetails) ? item.setDetails.length : (number(item.sets) || 0)), 0);
    const previous = (state.habits || [])
      .filter(row => row && row.date < activeDate && Array.isArray(row.exercises) && row.exercises.length)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const before = previous ? trainingVolumeOf(previous.exercises) : null;
    const delta = before === null ? null : volume - before;
    // 自重课没有 kg 容量：不拿「容量 0」去和上次比，改成比次数。
    const bodyweightOnly = volume === 0 && stats.bodyweightReps > 0;
    const next = bodyweightOnly
      ? '自重动作：下次同动作每组 +1 次，或最后一组加 1 组。'
      : delta === null ? '下次同动作先持平，把每组次数做满。'
      : delta >= 0 ? '下次同动作试 +2.5 kg，或最后一组 +1 次。'
      : '这次容量低于上次；下次先把动作做满，不急着加重。';
    const runs = (items || []).filter(item => item && item.cardio);
    const runKm = runs.reduce((sum, item) => sum + (number(item.distanceKm) || 0), 0);
    const runMin = runs.reduce((sum, item) => sum + (number(item.durationMin) || 0), 0);
    box.innerHTML = `<p class="plan-label">本次训练</p><div class="overview-grid"><div class="overview-stat"><small>容量</small><strong>${bodyweightOnly ? '—' : fmt(volume, 0)}<span>${bodyweightOnly ? ' 自重课' : ' kg'}</span></strong></div>`
      + `<div class="overview-stat"><small>组数</small><strong>${sets}<span> 组</span></strong></div>`
      + `<div class="overview-stat"><small>对比上次</small><strong>${bodyweightOnly ? '首次' : delta === null ? '首次' : (delta >= 0 ? '+' : '') + fmt(delta, 0)}<span>${bodyweightOnly ? '' : delta === null ? '' : ' kg'}</span></strong></div></div>`
      + (stats.bodyweightReps > 0 ? `<p class="fine-print">自重 ${fmt(stats.bodyweightReps, 0)} 次（按次数计，不折算成 kg）。</p>` : '')
      + (runs.length ? `<p class="fine-print">有氧：${runKm ? fmt(runKm, 1) + ' km' : ''}${runKm && runMin ? ' · ' : ''}${runMin ? fmt(runMin, 0) + ' 分钟' : ''}</p>` : '')
      + `<p class="fine-print">${next}</p>`;
    box.hidden = false;
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 训练会话计时与结束训练保存弹窗：只为本机训练日志提供视图与默认值。纯搬家自 68。

  /**
   * 训练计时（2026-11-22）：第一次把某组标记完成时记下起点，「结束训练」时给出实际耗时的默认值。
   * 只存本机、按日覆盖；保存成功后清掉，第二天不会沿用昨天的起点。
   */
  function sessionStartKey(date = activeDate) { return 'qingheng.sessionStart.' + date; }

  function sessionStartedAt(date = activeDate) {
    try { const raw = Number(localStorage.getItem(sessionStartKey(date))); return Number.isFinite(raw) && raw > 0 ? raw : null; } catch { return null; }
  }

  function markSessionStart(date = activeDate) {
    if (sessionStartedAt(date)) return;
    try { localStorage.setItem(sessionStartKey(date), String(Date.now())); } catch {}
  }

  function clearSessionStart(date = activeDate) {
    try { localStorage.removeItem(sessionStartKey(date)); } catch {}
  }

  /** 默认耗时（分钟）：有起点按实际、夹在 5–300 之间；没有起点就留空，不编一个数。 */
  function sessionMinutesEstimate(date = activeDate) {
    const start = sessionStartedAt(date);
    if (!start) return '';
    return String(Math.min(300, Math.max(5, Math.round((Date.now() - start) / 60000))));
  }

  /** 「结束训练」弹窗内容：汇总 + 实际耗时 + 疲劳度 + 先补记录。只拼本地数字，不接后端字符串。 */
  function trainingSaveDialogHtml(exercises) {
    const setsCount = exercises.reduce((sum, item) => sum + (Array.isArray(item.setDetails) ? item.setDetails.length : (number(item.sets) || 0)), 0);
    const stats = trainingStatsOf(exercises);
    const runKm = exercises.reduce((sum, item) => sum + (number(item.distanceKm) || 0), 0);
    const runMin = exercises.reduce((sum, item) => sum + (number(item.durationMin) || 0), 0);
    const parts = [fmt(exercises.length, 0) + ' 个动作'];
    if (setsCount) parts.push(setsCount + ' 组');
    if (stats.volume > 0) parts.push('容量 ' + fmt(stats.volume, 0) + ' kg');
    if (stats.bodyweightReps > 0) parts.push('自重 ' + fmt(stats.bodyweightReps, 0) + ' 次');
    if (runKm > 0 || runMin > 0) parts.push('有氧 ' + [runKm > 0 ? fmt(runKm, 1) + ' km' : '', runMin > 0 ? fmt(runMin, 0) + ' 分钟' : ''].filter(Boolean).join(' · '));
    const current = typeof effortFor === 'function' ? effortFor(activeDate) : null;
    const levels = typeof EFFORT_LEVELS !== 'undefined' ? EFFORT_LEVELS : [];
    const chips = levels.map(level =>
      `<button type="button" class="effort-chip" data-effort="${level}" aria-pressed="${current === level}">${EFFORT_LABELS[level]}</button>`).join('');
    // 2026-11-22：逐动作明细 + 与上次同模板训练的总容量对比——存之前先看清这一次练了什么、比上次多还是少。
    const lines = exercises.map(item => {
      const sets = Array.isArray(item.setDetails) && item.setDetails.length
        ? item.setDetails.length : (number(item.sets) || 0);
      if (item.cardio) {
        const cardio = [number(item.distanceKm) > 0 ? fmt(item.distanceKm, 1) + ' km' : '', number(item.durationMin) > 0 ? fmt(item.durationMin, 0) + ' 分钟' : ''].filter(Boolean).join(' · ');
        return {name: item.name, detail: cardio || '有氧'};
      }
      const weights = (Array.isArray(item.setDetails) ? item.setDetails : []).map(set => number(set.weight)).filter(value => value !== null && value > 0);
      const kg = weights.length ? weights.reduce((sum, value) => sum + value, 0) / weights.length : number(item.weight);
      return {name: item.name, detail: sets + ' 组' + (kg !== null && kg > 0 ? ' · ' + fmt(kg, 1) + ' kg' : '')};
    });
    const template = String(document.querySelector('#training-template')?.value || habitRowFor(activeDate)?.template || 'push');
    const previous = (state.habits || [])
      .filter(row => row && row.date < activeDate && String(row.template) === template && Array.isArray(row.exercises) && row.exercises.length)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || null;
    const previousVolume = previous ? trainingStatsOf(previous.exercises).volume : 0;
    const delta = previous && previousVolume > 0 && stats.volume > 0 ? stats.volume - previousVolume : null;
    const compare = delta === null ? ''
      : `<p class="dialog-compare">同模板上次（${esc(String(previous.date).slice(5).replace('-', '/'))}）容量 ${fmt(previousVolume, 0)} kg · 这次 ${delta >= 0 ? '+' : '−'}${fmt(Math.abs(delta), 0)} kg</p>`;
    return `<p class="dialog-summary">${esc(parts.join(' · '))}</p>`
      + `<ul class="dialog-items" aria-label="这次练了什么">${lines.map(line =>
        `<li><span>${esc(line.name)}</span><b>${esc(line.detail)}</b></li>`).join('')}</ul>`
      + compare
      + '<div class="dialog-field"><span>耗时</span><input type="number" inputmode="numeric" min="0" max="600" step="1" name="durationMin" value="' + sessionMinutesEstimate() + '" placeholder="—" aria-label="实际耗时（分钟）"><span>分钟</span></div>'
      + '<p class="dialog-field-label">今天练下来感觉如何？</p>'
      + `<div class="dialog-effort" role="group" aria-label="今天练下来感觉如何">${chips}</div>`
      + '<button type="button" class="text-button" data-dialog-fill>先补记录</button>';
  }

  /** 弹窗内的交互：疲劳度单选、先补记录（关弹窗并把焦点送回第一个没填完的组）。 */
  function wireTrainingSaveDialog() {
    const body = $('#app-dialog-body');
    if (!body) return;
    body.querySelectorAll('.effort-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        body.querySelectorAll('.effort-chip').forEach(other => other.setAttribute('aria-pressed', String(other === chip)));
      });
    });
    body.querySelector('[data-dialog-fill]')?.addEventListener('click', () => {
      closeDialog(false);
      const rows = $$('[data-set-row]');
      const empty = rows.find(row => number($('[data-set="reps"]', row)?.value) === null)
        || rows.find(row => number($('[data-set="weight"]', row)?.value) === null);
      const target = empty || $('[data-exercise="name"]') || $('#training-exercises');
      if (target && typeof target.focus === 'function') { target.scrollIntoView({block: 'center'}); target.focus({preventScroll: true}); }
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */


  // ---------------------------------------------------------------------------------------------
  // 训练日志：动作行 / 组次 / 草稿 / 保存弹窗 / 课后总结 / 训练概览 / 容量表 / 事件绑定
  // 视图与它自己的交互放在一处；纯计算在 55-training-domain，计划与清单在 60，休息计时在 70。
  // ---------------------------------------------------------------------------------------------

  /** Common lifts per template, ordered the way most people train them. */
  const EXERCISE_PRESETS = {
    push: ['卧推', '器械卧推', '上斜哑铃卧推', '哑铃肩推', '侧平举', '绳索下压', '双杠臂屈伸'],
    pull: ['引体向上', '杠铃划船', '高位下拉', '面拉', '哑铃弯举', '直臂下压'],
    legs: ['深蹲', '硬拉', '腿举', '保加利亚分腿蹲', '罗马尼亚硬拉', '提踵', '卷腹', '平板支撑'],
    other: ['农夫行走', '壶铃摇摆', '有氧 20 分钟', '拉伸 10 分钟']
  };

  /**
    * 训练表单只活在 DOM 里，但趋势页等路径会重建它（renderTrends → renderTrainingLog）。
    * 这里按日期留一份内存草稿：输入/勾组就记，重建时优先还原，保存或清空后丢弃。
    */
  const trainingDrafts = new Map();

  /**
   * 「今天不再按计划播种」的标记：以前只写在 DOM（form.dataset.seedMuted），刷新就丢，
   * 清空训练后重新打开又会把计划动作播回来。现在按日存一份「当时那份清单的动作名」，
   * 只有清单没变时才抑制播种——换了新清单（重排今天 / 采纳周计划）就照常播。
   */
  function seedMutedKey(date = activeDate) { return 'qingheng.seedMuted.' + date; }

  function seedMutedFor(plan) {
    try {
      const raw = localStorage.getItem(seedMutedKey());
      if (!raw) return false;
      const saved = JSON.parse(raw);
      const names = (Array.isArray(plan) ? plan : []).filter(item => item && item.name).map(item => String(item.name));
      return Array.isArray(saved) && saved.length === names.length && saved.every((name, index) => name === names[index]);
    } catch { return false; }
  }

  function markSeedMuted(plan) {
    try {
      const names = (Array.isArray(plan) ? plan : []).filter(item => item && item.name).map(item => String(item.name));
      localStorage.setItem(seedMutedKey(), JSON.stringify(names));
    } catch {}
  }
  /** 撤销清空时把「今天不按计划走」也撤回，让计划动作重新播种。 */
  function clearSeedMuted(date = activeDate) {
    try { localStorage.removeItem(seedMutedKey(date)); } catch {}
  }

  /** 卡面右上角的极轻状态：草稿暂存 / 已记录（2026-11-23）。 */
  function setDraftState(text) {
    const node = $('#training-draft-state');
    if (node) node.textContent = text || '';
  }

  // 清空的 4 秒撤销：只暂存当天 habit 行（清空不动 aiPlan），撤销时整条写回。
  let undoClearTimer = 0, undoClearRow = null, undoClearDate = '';
  function hideTrainingUndo() {
    const node = $('#training-undo');
    if (node) node.hidden = true;
    if (undoClearTimer) { clearTimeout(undoClearTimer); undoClearTimer = 0; }
    undoClearRow = null;
    undoClearDate = '';
  }
  function showTrainingUndo(row) {
    const node = $('#training-undo');
    if (!node) return;
    undoClearRow = row || null;
    undoClearDate = activeDate;
    node.hidden = false;
    if (undoClearTimer) clearTimeout(undoClearTimer);
    // 4 秒后自动收起；期间不做别的事情的渲染不会打断它。
    undoClearTimer = setTimeout(hideTrainingUndo, 4000);
  }
  async function undoClearTraining() {
    const row = undoClearRow;
    hideTrainingUndo();
    if (!row) { notice('没有可恢复的训练记录。'); return; }
    try {
      await api('/api/habits', {...row, date: activeDate});
      await loadState({quiet: true});
      clearSeedMuted();
      renderTrainingLog();
      notice('已恢复清空前的训练记录。');
    } catch (error) { notice(error.message, true); }
  }


  /** Saves the log onto the day's habit row, preserving every other field it already carries. */
  async function saveTrainingLog() {
    const form = $('#training-form'), message = $('.form-feedback', form), button = $('button[type=submit]', form);
    const rawExercises = readTrainingExercises();
    // 只有实际勾选完成的组才写入训练记录：计划预填的次数/负重不是已经完成的证据；有氧以填了距离或时长为完成依据。
    const exercises = rawExercises.map(item => {
      if (item.cardio) return (number(item.distanceKm) > 0 || number(item.durationMin) > 0) ? item : null;
      const doneSets = (Array.isArray(item.setDetails) ? item.setDetails : []).filter(set => set.done === true);
      if (!doneSets.length) return null;
      const topSet = doneSets.reduce((best, set) => {
        if (!best) return set;
        const kg = set.weight === null ? -1 : set.weight, bestKg = best.weight === null ? -1 : best.weight;
        return (kg > bestKg || (kg === bestKg && (set.reps || 0) > (best.reps || 0))) ? set : best;
      }, null);
      return {...item, setDetails: doneSets, sets: doneSets.length, reps: topSet ? topSet.reps : null, weight: topSet ? topSet.weight : null};
    }).filter(Boolean);
    // 力量行要求每组「次数」；负重只有配重动作才必填——自重动作（引体、俯卧撑、平板支撑…）留空即可。
    const invalid = exercises.find(item => {
      if (!item.name) return true;
      if (item.cardio) return !(number(item.distanceKm) > 0 || number(item.durationMin) > 0);
      const bodyweight = isBodyweightMove(item.name);
      return !item.setDetails.length || item.setDetails.some(set => set.reps === null || (!bodyweight && set.weight === null));
    });
    if (invalid) {
      const row = $$('[data-exercise-row]', form).find(node => {
        const name = $('[data-exercise="name"]', node).value.trim();
        if (!name) return true;
        if (node.dataset.cardio === '1') {
          return !(number($('[data-cardio="distance"]', node)?.value) > 0 || number($('[data-cardio="minutes"]', node)?.value) > 0);
        }
        const sets = $$('[data-set-row]', node);
        const bodyweight = isBodyweightMove(name);
        return !sets.length || sets.some(set => number($('[data-set="reps"]', set).value) === null || (!bodyweight && number($('[data-set="weight"]', set).value) === null));
      });
      const cardio = row?.dataset.cardio === '1';
      const bodyweightRow = !cardio && row ? isBodyweightMove($('[data-exercise="name"]', row)?.value) : false;
      const missing = !row ? []
        : cardio
          ? $$('[data-cardio="distance"], [data-cardio="minutes"]', row).filter(field => !(number(field.value) > 0))
          : $$(bodyweightRow ? '[data-set="reps"]' : '[data-set="reps"], [data-set="weight"]', row).filter(field => number(field.value) === null);
      if (cardio) missing.forEach(field => markFieldInvalid(field, '至少填距离或时长。'));
      else missing.forEach(field => markFieldInvalid(field, '请补全这一组。'));
      feedback(message, cardio
        ? '有氧动作至少填距离或时长；不想记的动作请先移除。'
        : '每个动作至少一组、每组填次数；配重动作还要填负重，自重动作负重留空即可。', true);
      missing[0]?.focus();
      return;
    }
    if (!exercises.length) {
      if (rawExercises.some(item => String(item.name || '').trim())) {
        feedback(message, '还没有勾选任何已完成的组，不会记为训练。若今天不练，请先移除全部动作，再点「结束训练」清空今日记录。', true);
        return;
      }
      await clearTodayTrainingRecord();
      return;
    }
    // 2026-11-17：训练也加一步核对（身体保持直存）。先把这次会存进去的内容说清，再落库。
    const setsCount = exercises.reduce((sum, item) => sum + (Array.isArray(item.setDetails) ? item.setDetails.length : (number(item.sets) || 0)), 0);
    const stats = trainingStatsOf(exercises);
    const volume = stats.volume;
    const runKm = exercises.reduce((sum, item) => sum + (number(item.distanceKm) || 0), 0);
    const runMin = exercises.reduce((sum, item) => sum + (number(item.durationMin) || 0), 0);
    const summary = exercises.length + ' 个动作'
      + (setsCount > 0 ? ' · ' + setsCount + ' 组' : '')
      + (volume > 0 ? ' · 容量 ' + fmt(volume, 0) + ' kg' : '')
      + (stats.bodyweightReps > 0 ? ' · 自重 ' + fmt(stats.bodyweightReps, 0) + ' 次' : '')
      + (runKm > 0 || runMin > 0 ? ' · 有氧 ' + [runKm > 0 ? fmt(runKm, 1) + ' km' : '', runMin > 0 ? fmt(runMin, 0) + ' 分钟' : ''].filter(Boolean).join(' · ') : '');
    // 2026-11-22：保存变成「结束训练」——汇总 + 实际耗时 + 疲劳度一次核对，补记录入口在弹窗里。
    const confirmPromise = askConfirm('确认后写入今天的训练记录。', {title: '结束训练', ok: '确认保存', bodyHtml: trainingSaveDialogHtml(exercises)});
    wireTrainingSaveDialog();
    if (!await confirmPromise) return;
    const dialogBody = $('#app-dialog-body');
    const durationMin = dialogBody ? number($('input[name="durationMin"]', dialogBody)?.value) : null;
    const chosenEffort = dialogBody ? $('.effort-chip[aria-pressed="true"]', dialogBody)?.dataset.effort || null : null;
    if (button.disabled) return;
    button.disabled = true;
    feedback(message, '正在保存训练…');
    try {
      const existing = habitRowFor(activeDate) || {};
      await api('/api/habits', {...existing, date: activeDate, training: true, template: form.elements.template.value, exercises,
        ...(number(durationMin) > 0 ? {durationMin: Math.round(number(durationMin))} : {})});
      // 疲劳度与日志同一次确认提交：先写日志再补 effort，失败时日志已经落地，不会丢。
      if (chosenEffort && typeof saveTrainingEffort === 'function' && effortFor(activeDate) !== chosenEffort) {
        try { await saveTrainingEffort(chosenEffort); } catch { notice('训练已保存，疲劳度没记上；下次保存时再选一次。', true); }
      }
      await loadState({quiet: true});
      clearSessionStart();
      // 真实负重写进本地重量记忆：下一次「用 AI 排今天」按它渐进（不用再靠 14 天窗口撞运气）。
      if (typeof rememberExerciseLogs === 'function') rememberExerciseLogs(exercises, activeDate);
      feedback(message, `已保存：${summary}。`);
      // 疲劳度只在结束训练弹窗里问一次（2026-11-23 删掉卡片底部那一行）：没选就不追问，不拿 toast 催。
      forgetTrainingDraft();
      renderTrainingLog();
      renderTrainingSummary(exercises);
      // 卡片右上角的微反馈：草稿变「已记录」，让人知道这次真的落库了。
      setDraftState('✓ 已记录');
      // 落库 + 界面刷新之后才广播：订阅方（今天页 / 趋势页 / AI 问答）读到的 state 已是新数据。
      QH.bus.emit(QH.EVENTS.TRAINING_SAVED, {date: activeDate});
    } catch (error) {feedback(message, error.message, true);}
    finally {button.disabled = false;}
  }

  /**
   * 训练日志的全部事件绑定（幂等）：从 70 收回来，和它服务的 DOM 放在一起。
   * 休息计时器仍留在 70，这里只是在勾组时调用它。
   */
  function installTrainingLog() {
    if (!document.body || document.body.dataset.trainingLogWired === "1") return;
    document.body.dataset.trainingLogWired = "1";
    // 记录页三种表单统一成「日期在最前、保存在最后」；训练日志原来没有日期输入，只能靠页面顶部的全局日期。
    $('#training-date')?.addEventListener('change', event => {
      const value = event.target.value;
      if (validDate(value)) setActiveDate(value);
      else event.target.value = activeDate;
    });
    // 2026-11-23：卡片底部的「练下来」一整行已删除，体感只留在结束训练弹窗里（保存时一次问清）。
    $('#training-add')?.addEventListener('click', () => {
      // 以前这里手写了一套「组数 / 每组次数 / 负重」旧字段，与逐组模型不兼容——
      // 点「添加动作」加出来的行没有 [data-set-row]，保存时会被判为「每组都要填次数与负重」。
      // 现在与预设 chip 走同一个构造函数，加出来的行立刻就有第 1 组。
      const row = appendExerciseRow('');
      if (!row) return;
      $('[data-exercise="name"]', row)?.focus();
    });
    $('#training-presets')?.addEventListener('click', event => {
      const chip = event.target.closest('[data-training-preset]');
      if (!chip) return;
      const name = chip.dataset.trainingPreset;
      const previous = latestExerciseValues(name);
      const row = appendExerciseRow(name, previous);
      if (!row) return;
      notice(previous
        ? `已添加 ${name}：沿用 ${previous.date} 的 ${previous.sets}×${previous.reps}×${previous.weight} kg，可修改。`
        : `已添加 ${name}，填好组次与负重后保存。`);
      $('[data-set="reps"]', row)?.focus();
    });
    $('#training-template')?.addEventListener('change', () => {
      // 手选过的模板当天不再被动作列表覆盖（按日期记，换一天重新自动匹配）。
      const form = $('#training-form');
      if (form) form.dataset.templateTouched = activeDate;
      renderTrainingPresets();
    });
    $('#training-repeat')?.addEventListener('click', () => repeatLastTraining());
    // 容量必须跟着输入走：以前只在增删组时重算，填完 10 次 × 60 kg 还挂着「—」，像没记上。
    // 有氧行跟着距离/时长算配速；动作名改成「跑步」时整行切到有氧表单（2026-11-17）。
    $('#training-exercises')?.addEventListener('input', event => {
      const field = event.target;
      if (field.matches?.('[data-exercise="name"]')) {
        if (typeof syncExerciseMode === 'function') syncExerciseMode(field.closest?.('[data-exercise-row]'));
        return;
      }
      if (field.matches?.('[data-cardio="distance"],[data-cardio="minutes"]')) {
        if (typeof refreshCardioPace === 'function') refreshCardioPace(field.closest?.('[data-cardio-row]'));
        return;
      }
      if (!field.matches?.('[data-set="reps"],[data-set="weight"]')) return;
      const row = field.closest?.('[data-exercise-row]');
      if (row) refreshSetRow(row);
    });
    // 名称改完失焦就锁回「可点看要点」的展示态；空名保持可编辑。
    // 2026-11-23 修：锁定会把「自重」按钮改成 display:none，而 focusout 早于 click——
    // 手指落在本行控件上时若在这里锁回去，按钮先消失、click 落到行容器上，表现成「点了没反应」。
    // 所以行内失焦一律让位，改由行外的 pointerdown 收口。
    const lockExerciseName = wrap => {
      const input = wrap ? $('[data-exercise="name"]', wrap) : null;
      if (!input) return;
      const name = String(input.value || '').trim();
      if (!name) return;
      wrap.classList.add('is-locked');
      input.readOnly = true;
      const open = $('[data-exercise-open]', wrap);
      if (open) { open.textContent = name; open.setAttribute('aria-label', '查看动作说明：' + name); }
    };
    $('#training-exercises')?.addEventListener('focusout', event => {
      const input = event.target.closest?.('[data-exercise="name"]');
      if (!input) return;
      const wrap = input.closest('.exercise-name-row');
      if (!wrap) return;
      // relatedTarget 指向本行按钮（桌面 Edge/Chrome）或为空（部分触屏）都不锁：交给下面的行外 pointerdown。
      const next = event.relatedTarget;
      if (!next || wrap.contains(next)) return;
      lockExerciseName(wrap);
    });
    // 只有按在行外才锁回展示态；行内（自重 / 改 / 名称输入）不锁，否则按钮会先被 display:none 掉、click 落空。
    document.addEventListener('pointerdown', event => {
      if (event.target.closest?.('.exercise-name-row')) return;
      $$('.exercise-name-row:not(.is-locked)').forEach(wrap => lockExerciseName(wrap));
    }, true);
    $('#training-exercises')?.addEventListener('click', async event => {
      // 「练完自动收起」的行，点「展开」随时回到组次（修改后不会再自动收起，直到改动组次）。
      const expandDone = event.target.closest?.('[data-done-expand]');
      if (expandDone) {
        const row = expandDone.closest('[data-exercise-row]');
        if (row) {
          row.dataset.expanded = '1';
          row.classList.remove('is-complete');
        }
        return;
      }
      // 名称即入口（2026-11-22 第七轮）：点名字先看要点，点「改」才进编辑。
      const openName = event.target.closest?.('[data-exercise-open]');
      if (openName) {
        const row = openName.closest('[data-exercise-row]');
        const name = String($('[data-exercise="name"]', row)?.value || '').trim();
        if (name && typeof showExerciseGuide === 'function') showExerciseGuide(name);
        return;
      }
      const editName = event.target.closest?.('[data-exercise-edit]');
      if (editName) {
        const row = editName.closest('[data-exercise-row]');
        const wrap = $('.exercise-name-row', row), input = $('[data-exercise="name"]', row);
        wrap?.classList.remove('is-locked');
        if (input) { input.readOnly = false; input.focus(); if (input.select) input.select(); }
        return;
      }
      // 「自重」标记：点一下就把这个动作名记进用户的自重表，保存时不校验负重。
      const bw = event.target.closest?.('[data-exercise-bodyweight]');
      if (bw) {
        const row = bw.closest('[data-exercise-row]');
        const name = String($('[data-exercise="name"]', row)?.value || '').trim();
        if (!name) { notice('先填动作名称，再标自重。', true); return; }
        const on = bw.getAttribute('aria-pressed') !== 'true';
        if (typeof setUserBodyweight === 'function') setUserBodyweight(name, on);
        bw.setAttribute('aria-pressed', String(on));
        bw.textContent = on ? '自重 ✓' : '自重';
        // 该行的重量格随之变化：自重→占位「自重」，取消→占位「—」。
        if (typeof refreshSetRow === 'function') refreshSetRow(row);
        notice(on ? '已记为自重动作：' + name + '，以后同名动作都按自重处理。' : '已取消自重标记：' + name + '。');
        return;
      }
      const done = event.target.closest?.('[data-set-done]');
      if (!done) {
        // 2026-11-24：点整行也能勾——不再要求瞄准那个圆圈；落在输入框/按钮上时让位给它们自己的行为。
        const rowHit = event.target.closest?.('[data-set-row]');
        if (rowHit && !event.target.closest('input,select,textarea,button,a,label')) {
          const toggle = rowHit.querySelector('[data-set-done]');
          if (toggle) { toggle.click(); return; }
        }
      }
      if (done) {
        const set = done.closest('[data-set-row]');
        const on = set.classList.toggle('is-done');
        done.setAttribute('aria-pressed', String(on));
        syncPlanDoneFromRow(done.closest('[data-exercise-row]'));
        // 勾/取消都算「动过这一行」：之前手动展开的状态作废，全勾完可以再收成一行。
        const rowNode = done.closest('[data-exercise-row]');
        if (rowNode) delete rowNode.dataset.expanded;
        refreshCompletionState(rowNode);
        if (on) {
          // 第一次勾组就是这一节的起点：结束训练时按它算「实际耗时」。
          if (typeof markSessionStart === 'function') markSessionStart();
          // 按这一行的动作决定休息多久（复合/孤立/自重不同）；有氧行不计时。
          const row = done.closest('[data-exercise-row]');
          const name = row ? String($('[data-exercise="name"]', row)?.value || '') : '';
          startRestTimer(true, restSecondsFor(name));
          // restLength 由 startRestTimer 按动作定下；0 秒（有氧）不挂线。
          if (restLength > 0) attachRestLine(row || set);
          setTimeout(maybeAutoOpenTrainingFinish, 80);
        } else {
          stopRestTimer();
        }
        return;
      }
      const rirChip = event.target.closest?.('[data-rir]');
      if (rirChip) {
        const row = rirChip.closest('[data-exercise-row]');
        if (!row) return;
        const wasOn = rirChip.getAttribute('aria-checked') === 'true';
        row.querySelectorAll('[data-rir]').forEach(btn => btn.setAttribute('aria-checked', 'false'));
        if (wasOn) delete row.dataset.rir;
        else { row.dataset.rir = rirChip.dataset.rir; rirChip.setAttribute('aria-checked', 'true'); }
        return;
      }
      const addSet = event.target.closest?.('[data-set-add]');
      if (addSet) {
        const row = addSet.closest('[data-exercise-row]');
        const list = $('[data-set-list]', row);
        const last = list ? list.lastElementChild : null;
        list?.insertAdjacentHTML('beforeend', setRowHtml({
          reps: last ? number($('[data-set="reps"]', last).value) : null,
          weight: last ? number($('[data-set="weight"]', last).value) : null
        }, list.children.length));
        refreshSetRow(row);
        // 展开态加组：把刚落下的那一组的「次数」聚焦起来，接着填。
        if (row) {
          delete row.dataset.expanded;
          row.classList.remove('is-complete');
          const added = list ? list.lastElementChild : null;
          added?.querySelector('[data-set="reps"]')?.focus({preventScroll: false});
        }
        return;
      }
      const removeSet = event.target.closest?.('[data-set-remove]');
      if (removeSet) {
        const row = removeSet.closest('[data-exercise-row]');
        if ($$('[data-set-row]', row).length <= 1) return;
        if (typeof askConfirm === 'function' && !await askConfirm('移除这一组？本组已填的次数和负重不会保存。', {title: '移除一组', ok: '移除', danger: true})) return;
        removeSet.closest('[data-set-row]')?.remove();
        refreshSetRow(row);
        if (row) delete row.dataset.expanded;
        trainingAutoFinishKey = '';
        return;
      }
      const button = event.target.closest?.('[data-exercise-remove]');
      if (!button) return;
      const removeRow = button.closest('[data-exercise-row]');
      if (!removeRow) return;
      const removeName = String($('[data-exercise="name"]', removeRow)?.value || '').trim();
      if (typeof askConfirm === 'function' && !await askConfirm('从今天的训练中移除「' + (removeName || '这个动作') + '」？未保存的组次和负重不会保留。', {title: '移除动作', ok: '移除', danger: true})) return;
      removeRow.remove();
      if (typeof renumberExerciseRows === 'function') renumberExerciseRows();
      refreshCompletionState();
      trainingAutoFinishKey = '';
    });
    $('#training-form')?.addEventListener('submit', event => {event.preventDefault(); saveTrainingLog().catch(error => notice(error.message, true));});
    $('#training-clear')?.addEventListener('click', () => {
      // 现为「查看当日健身记录」：只把已保存的当天动作回显到可编辑表单，不写库、不清空任何数据。
      const existing = habitRowFor(activeDate);
      const saved = existing && Array.isArray(existing.exercises)
        ? existing.exercises.filter(item => item && item.name).map(item => ({...item, setDetails: Array.isArray(item.setDetails) ? item.setDetails.map(set => ({...set})) : item.setDetails}))
        : [];
      if (typeof forgetTrainingDraft === 'function') forgetTrainingDraft();
      if (typeof markSeedMuted === 'function' && saved.length) markSeedMuted(aiPlanStore(activeDate) || []);
      renderTrainingLog(saved.length ? saved : null);
      trainingAutoFinishKey = '';
      const form = $('#training-form');
      if (form && typeof uiScrollIntoView === 'function') uiScrollIntoView(form, {block: 'start'});
      notice(saved.length ? '已回显当日已保存的 ' + saved.length + ' 个健身动作，可直接修改后点「结束训练」保存。' : '当天还没有已保存的健身记录，当前显示的是待记录计划，可直接填写后保存。');
    });
    $('#training-clear-saved')?.addEventListener('click', () => { clearTodayTrainingRecord().catch(error => notice(error.message, true)); });
    $('#training-undo-go')?.addEventListener('click', () => { undoClearTraining().catch(error => notice(error.message, true)); });
    $('#training-rest')?.addEventListener('click', async () => {
      const existing = habitRowFor(activeDate);
      const restMarked = !!existing && (existing.training === false || String(existing.training) === 'false') && !exercisesFor(activeDate).length;
      if (!restMarked && !await askConfirm('把今天记为休息日？已有的步数、睡眠和饮水会保留，之后仍可记录训练。', {title: '记为休息', ok: '记为休息'})) return;
      const next = {...(existing || {}), date: activeDate};
      if (restMarked) delete next.training; else next.training = false;
      try {
        await api('/api/habits', next);
        await loadState({quiet: true});
        renderTrainingLog();
        notice(restMarked ? '已取消休息标记。' : '已记为休息日。');
      } catch (error) {notice(error.message, true);}
    });
    $('#today-training-line')?.addEventListener('click', () => {
      switchTab('records', true);
      if (typeof switchRecordPanel === 'function') switchRecordPanel('training');
    });
  }

  installTrainingLog();

  // ---------------------------------------------------------------------------------------------
  // 训练模块对外标准契约（QH.training）
  // 今天页 / AI 问答 / 趋势页从此只调这三个只读查询，不再各自去翻 state.habits 或训练表单的 DOM。
  // 老全局函数一个都没删：调用点逐处迁移，迁移完一处少一处直接依赖，避免一次大改换掉所有行为。
  // ---------------------------------------------------------------------------------------------
  QH.define('training', {
    /**
     * 指定日期（默认当前查看的日期）的训练完成状态、总容量、动作数与顶组摘要。
     * 容量口径与概览卡一致：有 setDetails 用逐组 reps×weight，旧记录退回 sets×reps×weight；
     * 自重动作只报次数、不拿假想体重冒充 kg。
     */
    getTodaySummary(date) {
      const day = validDate(date) ? date : activeDate;
      const raw = habitRowFor(day);
      const items = Array.isArray(raw?.exercises) ? raw.exercises : [];
      const named = items.filter(item => item && String(item.name || '').trim());
      const stats = trainingStatsOf(items);
      // 顶组：先比重量、再比次数；金字塔组取最重那组的次数（和渐进规则同一口径）。
      const topSet = named
        .map(item => ({name: String(item.name).trim(), ...topSetSummary(item)}))
        .filter(set => set.sets > 0 && set.reps !== null)
        .sort((a, b) => (number(b.weight) ?? -1) - (number(a.weight) ?? -1) || b.reps - a.reps)[0] || null;
      return {
        date: day,
        trained: named.length > 0,
        exercises: named.length,
        sets: stats.sets,
        volume: stats.volume,
        bodyweightReps: stats.bodyweightReps,
        distanceKm: items.reduce((sum, item) => sum + (number(item?.distanceKm) || 0), 0),
        durationMin: items.reduce((sum, item) => sum + (number(item?.durationMin) || 0), 0),
        template: raw && raw.template ? String(raw.template) : '',
        topSet
      };
    },

    /** 本周（周一起算）训练次数与累计容量；口径复用概览卡，不另造一套算法。 */
    getWeekStats(date) {
      const day = validDate(date) ? date : activeDate;
      const weekStart = shiftDay(day, -weekdayIndex(day));
      const week = weekTrainingStats(weekStart);
      return {
        weekStart,
        sessions: week.sessions,
        totalVolume: week.totalVolume,
        totalBwReps: week.totalBwReps,
        totalKm: week.totalKm,
        totalMin: week.totalMin
      };
    },

    /** 逐组口径的日负荷（截止当天往前，默认 28 天），直接喂给 acwrFromDailyLoads。 */
    getDailyLoads(days) {
      const span = Math.round(number(days) ?? 28);
      return dailyLoads(Math.max(1, Math.min(180, span)));
    }
  });

  /** 「按部位查解剖要点」：每个部位取 2~3 条最相关的规则，带口述时间戳。 */
  function bodyPartHints() {
    const lib = window.TRAINING_PRINCIPLES;
    if (!lib || !Array.isArray(lib.rules)) return '';
    const parts = [
      {label: '关节活动度', tags: ['anatomy', 'warmup']},
      {label: '胸', tags: ['push']},
      {label: '肩', tags: ['shoulder']},
      {label: '背', tags: ['pull']},
      {label: '手臂', tags: ['isolation', 'arm']},
      {label: '腹肌 / 核心', tags: ['abs']},
      {label: '腿 / 臀', tags: ['legs']},
      {label: '减脂与恢复', tags: ['fatloss', 'recovery', 'sleep']}
    ];
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => { const index = order.indexOf(source); return index >= 0 ? index : 9; };
    const rows = parts.map(part => {
      const hits = lib.rules
        .filter(rule => (rule.tags || []).some(tag => part.tags.includes(tag)))
        .sort((a, b) => rank(a.source) - rank(b.source))
        .slice(0, 3);
      if (!hits.length) return '';
      const items = hits.map(rule => '<p>' + esc(rule.claim.split('；')[0]) + '</p>').join('');
      return '<p class="part-title">' + esc(part.label) + '</p>' + items;
    }).join('');
    return rows ? '<details class="body-parts"><summary>按部位查解剖要点</summary>' + rows + '</details>' : '';
  }

  /**
   * 把一批动作并入当天训练记录：同名跳过，只追加不覆盖。
   * 训练日志与 AI 计划是两份数据，这里是唯一把它们接起来的入口。
   */
  /** 已保存且至少有一组被用户勾选完成的行：任何 AI/模板替换都必须原样保留。 */
  function trainingRowIsCompleted(item) {
    return !!(item && Array.isArray(item.setDetails) && item.setDetails.some(set => set && set.done === true));
  }
  async function addExercisesToToday(items, options = {}) {
    const wanted = (items || []).filter(item => item && String(item.name || "").trim());
    if (!wanted.length) { notice("没有可加入的动作。"); return; }
    const existing = habitRowFor(activeDate) || {};
    const replace = options.replace === true;
    const previousExercises = Array.isArray(existing.exercises) ? existing.exercises.map(item => ({...item})) : [];
    const previousPlan = typeof aiPlanStore === "function" ? aiPlanStore(activeDate) : null;
    const existingList = Array.isArray(existing.exercises) ? existing.exercises : [];
    const preserved = replace ? existingList.filter(trainingRowIsCompleted).map(item => ({...item, setDetails: Array.isArray(item.setDetails) ? item.setDetails.map(set => ({...set})) : item.setDetails})) : [];
    const preservedNames = new Set(preserved.map(item => String(item && item.name || '').trim()));
    const current = replace ? preserved : existingList.map(item => ({...item}));
    const names = new Set(current.map(item => String(item && item.name || "").trim()));
    const added = [];
    for (const item of wanted) {
      const name = String(item.name).trim().slice(0, 60);
      if (names.has(name)) continue;
      // 自重动作的 weight 0 归一成 null：模型常把「没有配重」写成 0，别让它变成一条 0 kg 记录。
      const rawWeight = number(item.weight);
      const weight = typeof isBodyweightMove === "function" && isBodyweightMove(name) && rawWeight !== null && rawWeight <= 0 ? null : rawWeight;
      const record = {
        id: (typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : "ex-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
        name,
        sets: number(item.sets) === null ? null : number(item.sets),
        reps: number(item.reps) === null ? null : number(item.reps),
        weight
      };
      // 有氧项没有组次重量，改记距离与时长，训练日志那边才有东西可显示。
      if (number(item.distanceKm) !== null) record.distanceKm = number(item.distanceKm);
      if (number(item.durationMin) !== null) record.durationMin = number(item.durationMin);
      // 勾选即记录写进来的行带标记：取消勾选时只回收「还没动过」的行。
      if (options.fromPlan === true) record.fromPlan = true;
      current.push(record);
      names.add(name);
      added.push(name);
    }
    if (!added.length && (!replace || current.length === existingList.length)) { notice("这些动作已经在今天的训练记录里了。"); return; }
    try {
      await api("/api/habits", {...existing, date: activeDate, exercises: current});
      await loadState({quiet: true});
      if (replace) {
        if (typeof aiPlanStore === "function") {
          aiPlanStore(activeDate, current.map(item => ({
            name: String(item.name).trim().slice(0, 60),
            sets: number(item.sets) === null ? null : number(item.sets),
            reps: number(item.reps) === null ? null : number(item.reps),
            weight: number(item.weight) === null ? null : number(item.weight),
            done: preservedNames.has(String(item.name).trim())
          })));
          if (typeof renderAiPlan === "function") renderAiPlan();
          if (typeof renderAdviceOrder === "function") renderAdviceOrder();
        }
        notice("已用建议替换今天的训练：" + (added.length ? added.join("、") : "未新增动作") + (preserved.length ? "（保留 " + preserved.length + " 个已完成动作）" : "") + "。", false, {
          label: "撤销",
          run: async () => {
            try {
              await api("/api/habits", {...existing, date: activeDate, exercises: previousExercises});
              await loadState({quiet: true});
              if (typeof aiPlanStore === "function") {
                aiPlanStore(activeDate, Array.isArray(previousPlan) ? previousPlan : []);
                if (typeof renderAiPlan === "function") renderAiPlan();
                if (typeof renderAdviceOrder === "function") renderAdviceOrder();
              }
              notice("已撤销替换，恢复替换前的训练。");
            } catch (error) {
              notice("撤销失败：" + (error && error.message ? error.message : "未知错误"), true);
            }
          }
        });
        return;
      }
      if (options.keepInPlan === true) {
        // 勾选路径：清单项要留着显示「已做完」，不能像批量导入那样从清单里消失。
        notice("已记入今天的训练：" + added.join("、") + "。");
        return;
      }
      // 已经进了训练记录的动作，从今日顺序里拿掉；没进记录的留着，避免清单凭空缩水。
      const addedSet = new Set(added);
      const planNow = aiPlanStore(activeDate) || [];
      const planRest = planNow.filter(row => !addedSet.has(String(row && row.name || "").trim()));
      if (planRest.length !== planNow.length) {
        aiPlanStore(activeDate, planRest);
        renderAiPlan();
        if (typeof renderAdviceOrder === "function") renderAdviceOrder();
      }
      notice("已加入今天的训练记录：" + added.join("、") + "。");
    } catch (error) {
      notice("加入训练记录失败：" + (error && error.message ? error.message : "未知错误"), true);
    }
  }

  /**
   * 阶段 4：把自调节建议经确认应用到今天的排班。
   * 未保存训练 → 只改 aiPlanStore/草稿，训练保存前不写健康记录；已有记录 → 确认后写回并可撤销。
   */
  async function applyTrainingAutoregulation(action) {
    const mode = action === 'deload' ? 'deload' : action === 'push' ? 'push' : '';
    if (!mode) {notice('当前建议无需调整今天的训练排班。'); return;}
    const savedRaw = habitRowFor(activeDate)?.exercises; const saved = (Array.isArray(savedRaw) ? savedRaw : exercisesFor(activeDate)).filter(item => item && String(item.name || '').trim());
    const source = saved.length
      ? saved
      : ((typeof draftRowsFromForm === 'function' ? draftRowsFromForm() : null) || seedExercisesFromPlan(activeDate) || []).filter(item => item && item.name);
    if (!source.length) {notice('今天还没有可调整的训练动作，先在训练日志里排入动作。', true); return;}
    const adjusted = adjustExercisesForAutoreg(source, mode);
    const doseOf = item => {
      const details = Array.isArray(item.setDetails) && item.setDetails.length ? item.setDetails : [];
      const sets = details.length || Math.max(1, Math.round(Number(item.sets) || 1));
      const kg = details[0] ? Number(details[0].weight) : Number(item.weight);
      return sets + ' 组' + (Number.isFinite(kg) && kg > 0 ? ' × ' + kg + ' kg' : '');
    };
    const rowsHtml = source.map((item, index) => {
      const next = adjusted[index] || item;
      return `<li><div><strong>${esc(item.name)}</strong><span class="training-apply-dose">${esc(doseOf(item))} → ${esc(doseOf(next))}</span></div></li>`;
    }).join('');
    const bodyHtml = `<div class="training-apply-schedule"><p class="training-apply-kicker">${mode === 'deload' ? '减载一档 · 负重约 ×0.9、组数 −1' : '加一档 · 首个主动作 +1 组（满 5 组改为 +1 次）'}${saved.length ? '' : ' · 尚未保存，先改今天排班'}</p><ol class="training-apply-list">${rowsHtml}</ol>${saved.length ? '<p class="training-apply-current">今天已有训练记录，确认后会更新这些动作的组次/负重；可撤销恢复。</p>' : '<p class="training-apply-note">调整先写入今天排班，保存训练后才会成为记录。</p>'}</div>`;
    const go = await askConfirm('将按你的实际训练反馈调整今天的排班：', {
      title: mode === 'deload' ? '减载今天的训练' : '加一档今天的训练',
      ok: '按建议调整', cancel: '先不改', bodyHtml
    });
    if (!go) return;
    const previousPlan = typeof aiPlanStore === 'function' ? aiPlanStore(activeDate) : null;
    if (saved.length) {
      const existing = habitRowFor(activeDate) || {};
      const previousExercises = saved.map(item => ({...item, setDetails: Array.isArray(item.setDetails) ? item.setDetails.map(set => ({...set})) : item.setDetails}));
      try {
        await api('/api/habits', {...existing, date: activeDate, exercises: adjusted});
        await loadState({quiet: true});
        notice('已按建议调整今天的训练排班。', false, {
          label: '撤销',
          run: async () => {
            try {
              await api('/api/habits', {...existing, date: activeDate, exercises: previousExercises});
              await loadState({quiet: true});
              if (typeof aiPlanStore === 'function') aiPlanStore(activeDate, Array.isArray(previousPlan) ? previousPlan : []);
              if (typeof renderAiPlan === 'function') renderAiPlan();
              if (typeof renderAdviceOrder === 'function') renderAdviceOrder();
              notice('已恢复调整前的训练排班。');
            } catch (error) {notice('撤销失败：' + (error && error.message ? error.message : '未知错误'), true);}
          }
        });
      } catch (error) {notice('调整训练排班失败：' + (error && error.message ? error.message : '未知错误'), true);}
      return;
    }
    try {
      if (typeof aiPlanStore === 'function') aiPlanStore(activeDate, adjusted.map(item => ({...item, fromPlan: true, done: false})));
      trainingDrafts.delete(activeDate);
      if (typeof renderTrainingLog === 'function') renderTrainingLog();
      if (typeof renderWeekPlan === 'function') renderWeekPlan();
      notice('已按建议调整今天的排班，保存训练后写入记录。', false, {
        label: '撤销',
        run: () => {
          if (typeof aiPlanStore === 'function') aiPlanStore(activeDate, Array.isArray(previousPlan) ? previousPlan : null);
          trainingDrafts.delete(activeDate);
          if (typeof renderTrainingLog === 'function') renderTrainingLog();
          if (typeof renderWeekPlan === 'function') renderWeekPlan();
          notice('已恢复调整前的排班。');
        }
      });
    } catch (error) {notice('调整训练排班失败：' + (error && error.message ? error.message : '未知错误'), true);}
  }
  /**
   * 勾选即记录（2026-11-22 第七轮）：清单勾一个就落一条训练记录，不再要求二次导入。
   * 只对今天生效、只在有组次时写库；取消勾选只回收「自己加进来且没动过」的行。
   */
  async function removeExerciseFromToday(target) {
    const existing = habitRowFor(activeDate) || {};
    const list = Array.isArray(existing.exercises) ? existing.exercises : [];
    const next = list.filter(row => !(row && target && row.id === target.id));
    if (next.length === list.length) return;
    await api("/api/habits", {...existing, date: activeDate, exercises: next});
    await loadState({quiet: true});
  }

  async function togglePlanDone(index, checked) {
    const plan = aiPlanStore(activeDate) || [];
    const item = plan[index];
    if (!item || !String(item.name || "").trim()) return;
    const name = String(item.name).trim();
    const isToday = activeDate === localDate();
    const canRecord = isToday && (number(item.sets) !== null || number(item.reps) !== null);
    if (!canRecord) {
      // 历史日期或没填组次：只做勾选框标记，绝不写历史记录。
      item.done = checked === true;
      aiPlanStore(activeDate, plan);
      renderAiPlan();
      return;
    }
    if (checked) {
      const existing = exercisesFor(activeDate).find(row => String(row && row.name || "").trim() === name);
      if (!existing) await addExercisesToToday([item], {fromPlan: true, keepInPlan: true});
      item.done = true;
      aiPlanStore(activeDate, plan);
      renderAiPlan();
      if (typeof renderTrainingLog === "function") renderTrainingLog();
      return;
    }
    item.done = false;
    aiPlanStore(activeDate, plan);
    const current = exercisesFor(activeDate).find(row => String(row && row.name || "").trim() === name);
    // 「没动过」= 组次负重仍然全是计划里给的那组数字（或还没生成组明细）。
    // 只看「数组是否为空」会误判：表单重建后每组都是对象，而计划本来就带 5 组 × 5 次 × 60 kg。
    const sameAsPlan = !Array.isArray(current?.setDetails) || !current.setDetails.length
      || current.setDetails.every(set => set
        && (number(set.reps) ?? null) === (number(item.reps) ?? null)
        && (number(set.weight) ?? null) === (number(item.weight) ?? null));
    const untouched = current && current.fromPlan === true && sameAsPlan;
    if (untouched) {
      await removeExerciseFromToday(current);
      if (typeof renderTrainingLog === "function") renderTrainingLog();
      notice("已取消勾选，并从今天的训练记录里撤掉。");
    } else if (current) {
      notice("已保留这条记录（里面已经有改动）。");
    }
    renderAiPlan();
  }

  /**
   * 从「今日清单」直接进入记录：把动作并进今天，跳到训练日志并聚焦负重。
   * 主流健身 App 的路径都是「看清单 → 点这个动作 → 记实际组次」，不要求重新打字。
   */
  async function startLoggingFromPlan(item) {
    const name = String(item && item.name || "").trim();
    if (!name) return;
    const already = exercisesFor(activeDate).some(row => String(row && row.name || "").trim() === name);
    if (!already) await addExercisesToToday([item]);
    switchTab("records", true);
    if (typeof switchRecordPanel === "function") switchRecordPanel("training");
    setTimeout(() => {
      const row = [...document.querySelectorAll("#training-exercises [data-exercise-row]")]
        .find(node => String(($('[data-exercise="name"]', node) || {}).value || "").trim() === name);
      (row || $("#training-form"))?.scrollIntoView({block: "center", behavior: "smooth"});
      const target = row ? (row.querySelector('[data-cardio="distance"]') || row.querySelector('[data-exercise="weight"]')) : null;
      target?.focus();
    }, 220);
  }

  /** 从 AI 回答的纯文本里挑出「动作名 3组×8次 60kg」这类片段；认不出就返回空。 */
  function parseExercisesFromText(text) {
    const cleaned = String(text || "").replace(/<[^>]+>/g, "\n").replace(/[|*_`]/g, " ");
    const pieces = cleaned.split(/[\n\r、；;。，,]+/);
    const out = [], seen = new Set();
    for (let piece of pieces) {
      piece = piece.trim().replace(/^[\s\d.、)）]+/, "");
      if (!piece) continue;
      const lastColon = Math.max(piece.lastIndexOf("："), piece.lastIndexOf(":"));
      const clause = (lastColon >= 0 ? piece.slice(lastColon + 1) : piece).trim();
      const hit = clause.match(/(\d{1,2})\s*(?:[~～\-–—至]\s*(\d{1,2}))?\s*(?:组\s*)?[×xX*]\s*(\d{1,3})\s*(?:[~～\-–—至]\s*(\d{1,3}))?\s*次?(?:\s*[×xX*]?\s*(\d{1,3}(?:\.\d+)?)\s*(?:kg|公斤|千克))?/);
      if (!hit) continue;
      let name = clause.slice(0, hit.index).trim()
        .replace(/^[-•·\s]+/, "")
        .replace(/^(?:动作|做|练)\s*/, "")
        .replace(/[（(]\s*(?:或|或者|可用|也可)[^）)]*[）)]/g, "")
        .split(/\s*(?:或者|或|\/|／)\s*/)[0]
        .replace(/^[“”"'《》\s]+|[“”"'《》\s]+$/g, "")
        .replace(/[：:，,。]+$/, "")
        .trim();
      if (name.length < 2 || seen.has(name)) continue;
      seen.add(name);
      out.push({
        name: name.slice(0, 24),
        sets: Number(hit[1]) || null,
        reps: Number(hit[3]) || null,
        weight: hit[5] ? Number(hit[5]) : null
      });
      if (out.length >= 20) break;
    }
    return out;
  }

  const EFFORT_LABELS = {tooLight: "太轻", justRight: "刚好", tired: "有点累", tooMuch: "太累"};
  const EFFORT_LEVELS = ["tooLight", "justRight", "tired", "tooMuch"];
  function effortFor(date) {
    const row = (state.habits || []).find(item => item && item.date === date);
    const value = row && row.effort;
    return EFFORT_LEVELS.includes(value) ? value : null;
  }

  /** 强度信号落到清单：降载时每个配重动作少一组、重量退 5%；加量时第一个复合动作多一组。 */
  function applyEffortSignalToPlan(plan) {
    const signal = effortSignal();
    if (!Array.isArray(plan) || !plan.length || signal.level === "keep") return plan;
    if (signal.level === "deload") {
      for (const item of plan) {
        if (!item || item.bodyweight || Number(item.distanceKm) > 0) continue;
        // 少一组，但别把只有 1 组的孤立动作「减」成 2 组（以前 Math.max(2, 0) 会越减越多）。
        item.sets = Math.max(1, (Number(item.sets) || 1) - 1);
        if (Number(item.weight) > 0 && typeof reduceLoadableWeightKg === "function") {
          const kg = reduceLoadableWeightKg(item.name, Number(item.weight) * 0.95, Number(item.weight));
          if (kg > 0) { item.weight = kg; item.weightSource = "deload"; }
        }
      }
    } else if (signal.level === "push") {
      const first = plan.find(item => item && !item.bodyweight && !(Number(item.distanceKm) > 0));
      if (first) first.sets = Math.min(5, (Number(first.sets) || 3) + 1);
    }
    return plan;
  }

  /** 体感只落在结束训练弹窗里（2026-11-23 删掉卡片底部那一行），这里不再有可刷新的行内 UI。 */
  async function saveTrainingEffort(value) {
    if (!EFFORT_LEVELS.includes(value)) return;
    const existing = (state.habits || []).find(item => item && item.date === activeDate) || {};
    await api("/api/habits", {...existing, date: activeDate, effort: value, effortAt: new Date().toISOString()});
    await loadState({quiet: true});
    notice("已记下：练下来" + EFFORT_LABELS[value] + "。下次排课会参考。");
  }

  /** 教练说明只留在本机：它解释「为什么没完全照要求办」，不进导出数据。 */
  function planNoteKey(date) { return "qingheng.planNote." + date; }

  function readPlanNote(date) {
    try { return localStorage.getItem(planNoteKey(date)) || ""; } catch { return ""; }
  }

  function writePlanNote(date, text) {
    try {
      if (text) localStorage.setItem(planNoteKey(date), text);
      else localStorage.removeItem(planNoteKey(date));
    } catch {}
  }

  function renderPlanNote() {
    const node = $("#ai-plan-note");
    if (!node) return;
    const text = readPlanNote(activeDate);
    node.hidden = !text;
    node.textContent = text || "";
  }

  /** 只把「上一次没排成」的原因贴在清单上方：toast 只活 10 秒，失败原因要留得住。
   *  成功时不报耗时（2026-11-23 用户：不追求生成速度，追求排得对）。 */
  function renderPlanTiming() {
    const node = $("#ai-plan-timing");
    if (!node) return;
    let timing = null;
    try { timing = JSON.parse(localStorage.getItem("qingheng.planTiming." + activeDate) || "null"); } catch { timing = null; }
    if (!timing || !timing.error) { node.hidden = true; node.textContent = ""; return; }
    node.hidden = false;
    node.textContent = "上次没排成：" + timing.error;
  }

  /**
   * 播种行的每组 ○ 反过来决定计划项的 done（2026-11-22）：
   * 计划清单不再单独渲染，但 agenda 的「N 个动作还没完成」必须仍然说真话。
   */
  function syncPlanDoneFromRow(row) {
    if (!row || row.dataset.planIndex == null) return;
    const index = Number(row.dataset.planIndex);
    const plan = aiPlanStore(activeDate) || [];
    const item = plan[index];
    if (!item) return;
    const sets = $$('[data-set-row]', row);
    const allDone = sets.length > 0 && sets.every(set => set.classList.contains('is-done'));
    if (item.done === allDone) return;
    item.done = allDone;
    aiPlanStore(activeDate, plan);
    renderAiPlan();
    if (typeof renderTodayAction === 'function') renderTodayAction();
  }

  /** 杠铃总重计算器：杆重 + 2 × 每侧片重。 */
  function installWeightCalc() {
    const open = $("#weight-calc"), sheet = $("#weight-sheet");
    if (!open || !sheet) return;
    const bar = $("#bar-weight"), plate = $("#plate-weight"), perSide = $("#weight-per-side"), out = $("#weight-result");
    const savedBar = Number(localStorage.getItem("qingheng.barWeight") || 0);
    if (savedBar > 0) bar.value = String(savedBar);
    const total = () => {
      const b = Number(bar.value) || 0, p = Number(plate.value) || 0;
      return Math.round((b + (perSide.checked ? 2 * p : p)) * 10) / 10;
    };
    const update = () => {
      const b = Number(bar.value) || 0, p = Number(plate.value) || 0;
      const sum = total();
      out.textContent = perSide.checked
        ? "总重 " + sum + " kg（杆 " + b + " + " + p + " × 2）——这个数填进负重。"
        : "总重 " + sum + " kg（杆 " + b + " + " + p + "）——这个数填进负重。";
    };
    open.addEventListener("click", () => { sheet.hidden = false; update(); });
    $("#weight-close").addEventListener("click", () => { sheet.hidden = true; });
    bar.addEventListener("input", () => { update(); localStorage.setItem("qingheng.barWeight", String(Number(bar.value) || 0)); });
    plate.addEventListener("input", update);
    perSide.addEventListener("change", update);
    const fill = $("#weight-fill");
    if (fill && !fill.dataset.wired) {
      fill.dataset.wired = "1";
      fill.addEventListener("click", () => {
        // 负重输入由 setRowHtml 渲染成 [data-set="weight"]，没有 name 属性；
        // 旧选择器 input[name="weight"] 一个都选不到，回填永远是「先添加一个动作」。
        const inputs = $$('#training-exercises [data-set="weight"]');
        const target = inputs.find(input => !input.value) || inputs[inputs.length - 1];
        if (!target) { notice("先添加一个动作，再回填负重。"); return; }
        target.value = String(total());
        target.dispatchEvent(new Event("input", {bubbles: true}));
        sheet.hidden = true;
        notice("已填入 " + total() + " kg。");
      });
    }
  }

  /**
   * 训练的两张静态 sheet：计划说明放本周要求 / 怎么排的 / 负荷；
   * 顺延与清空已从「其他」里搬出来，直接挂在训练日志的操作行（2026-11-23 用户要求）——
   * 这两件低频动作不再需要一个折叠层，也少一个「其他」按钮。
   */
  function installTrainingSheets() {
    const sheetOf = id => $(id);
    const open = id => {
      const node = sheetOf(id);
      if (!node) return;
      node.hidden = false;
      const trigger = pairs.find(row => row[1] === id)?.[0];
      if (trigger) $(trigger)?.setAttribute('aria-expanded', 'true');
      const first = node.querySelector('button, textarea, [data-sheet-focus]');
      if (first) first.focus({preventScroll: true});
    };
    const close = id => {
      const node = sheetOf(id); if (node) node.hidden = true;
      const trigger = pairs.find(row => row[1] === id)?.[0];
      if (trigger) $(trigger)?.setAttribute('aria-expanded', 'false');
    };
    const pairs = [['#plan-explain-open', '#plan-sheet', '#plan-sheet-close']];
    for (const [trigger, sheet, closer] of pairs) {
      $(trigger)?.addEventListener('click', () => open(sheet));
      $(closer)?.addEventListener('click', () => close(sheet));
      $(sheet)?.addEventListener('click', event => { if (event.target === sheetOf(sheet)) close(sheet); });
    }
    // 2026-11-23 Phase 3：教练说明与排课耗时不再搬进计划说明抽屉——它们留在训练日志工具栏下方，
    // 点「重排今天」之后抬头就能看到（搬走会让反馈藏在另一张卡里）。
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (sheetOf('#plan-sheet') && !sheetOf('#plan-sheet').hidden) close('#plan-sheet');
    });
  }

  function showTrainingDraft(draft) {
    pendingDraft = draft;
    renderTrainingDraft(draft);
  }
  /* 69-training-overview（60-69 训练层）
   * 契约：只承接训练概览与容量周表的展示/周统计，不改训练记录、不写库、不绑全局事件。
   * 状态 capacitySelectedWeek 仅属于容量周表选中态；由 68-training-log 拆出（2026-12-16 P1），
   * 保留旧全局函数名；并注册 QH 模块 trainingOverview 供其他模块只读调用。
   */
  let capacitySelectedWeek = '';
  function renderVolumeTable() {
    const box = $('#volume-table');
    if (!box) return;
    const rows = weeklyVolume();
    const trend = typeof weeklyCapacityTrend === 'function' ? weeklyCapacityTrend(state.habits || [], activeDate, 8) : {weeks: [], maxVolume: 1};
    const hasActivity = trend.weeks.some(week => week.volume > 0 || week.sets > 0 || week.bodyweightReps > 0);
    let selectedIndex = trend.weeks.findIndex(week => week.weekStart === capacitySelectedWeek);
    if (selectedIndex < 0) selectedIndex = trend.weeks.length - 1;
    const selected = trend.weeks[selectedIndex];
    let chart = '';
    if (hasActivity && selected) {
      const prev = trend.weeks[selectedIndex - 1];
      const delta = prev ? selected.volume - prev.volume : null;
      const pct = prev && prev.volume > 0 ? Math.round(delta / prev.volume * 100) : null;
      const change = prev
        ? (prev.volume === 0 ? (selected.volume > 0 ? ' · 上周无记录' : ' · 与上周持平') : ` · 比上周 ${delta >= 0 ? '+' : ''}${fmt(delta, 0)} kg${pct !== null ? '（' + (pct >= 0 ? '+' : '') + pct + '%）' : ''}`)
        : ' · 区间第一周';
      const partTotal = selected.parts.push + selected.parts.pull + selected.parts.legs;
      const partRow = (key, label) => `<span class="capacity-part"><b>${label}</b><span class="capacity-part-track"><span class="capacity-part-fill part-${key}" style="width:${partTotal > 0 ? Math.round(selected.parts[key] / partTotal * 100) : 0}%"></span></span><small>${selected.parts[key]} 组</small></span>`;
      chart = '<div class="capacity-chart"><div class="capacity-bars" role="group" aria-label="近 8 周训练容量，选择某周查看对比">'
        + trend.weeks.map((week, index) => {
          const height = week.volume > 0 ? Math.max(5, Math.round(week.volume / trend.maxVolume * 100)) : 0;
          const on = index === selectedIndex;
          return `<button type="button" class="capacity-col${on ? ' is-selected' : ''}${!week.volume && !week.sets ? ' is-empty' : ''}" data-capacity-week="${esc(week.weekStart)}" aria-pressed="${on}" aria-label="${esc(week.label)} 这一周，容量 ${fmt(week.volume, 0)} kg，${week.sessions} 天训练">`
            + `<span class="capacity-value">${on || week.volume === trend.maxVolume ? (week.volume >= 10000 ? (week.volume / 1000).toFixed(1) + 'k' : fmt(week.volume, 0)) : ''}</span>`
            + `<span class="capacity-track"><span class="capacity-bar" style="height:${height}%"></span></span>`
            + `<small>${esc(week.label)}</small></button>`;
        }).join('') + '</div>'
        + `<div class="capacity-detail"><p class="capacity-kicker">${esc(selected.weekStart.slice(5).replace('-', '/'))} 起这一周 · ${selected.sessions} 天训练</p>`
        + `<p class="capacity-total"><strong>${fmt(selected.volume, 0)} kg</strong><span>${selected.sets} 组${selected.bodyweightReps ? ' · 自重 ' + fmt(selected.bodyweightReps, 0) + ' 次' : ''}${change}</span></p>`
        + `<div class="capacity-parts" aria-label="这一周部位组数">${partRow('push', '推')}${partRow('pull', '拉')}${partRow('legs', '腿')}</div></div></div>`;
    }
    const table = rows.length
      ? '<table class="stats-table"><caption class="fine-print">容量 = 组数 × 次数 × 负重；只比较你自己记录过的同一动作。</caption>'
        + '<thead><tr><th scope="col">动作</th><th scope="col">' + esc(String(rows[0].prevWeek).slice(5)) + ' 周</th><th scope="col">' + esc(String(rows[0].lastWeek).slice(5)) + ' 周</th><th scope="col">变化</th></tr></thead><tbody>'
        + rows.map(row => `<tr><td>${esc(row.name)}</td><td class="num">${fmt(row.prevVolume, 0)} <small>kg</small></td><td class="num">${fmt(row.lastVolume, 0)} <small>kg</small></td><td><span class="stats-trend" style="color:${volumeColor(row.delta, row.prevVolume)}">${row.delta >= 0 ? '+' : ''}${fmt(row.delta, 0)} <small>kg</small></span></td></tr>`).join('')
        + '</tbody></table>'
      : '<p class="fine-print">还不足以比较：同一动作至少需要两周的训练记录（趋势页按周一为一周起点）。</p>';
    box.innerHTML = chart + (rows.length ? table : (chart ? '' : table));
    if (!box.dataset.capacityBound) {
      box.dataset.capacityBound = '1';
      box.addEventListener('click', event => {
        const col = event.target.closest('[data-capacity-week]');
        if (!col) return;
        capacitySelectedWeek = col.dataset.capacityWeek;
        renderVolumeTable();
      });
    }
  }

  /**
   * 训练周统计的唯一口径（概览卡复用）：容量按 kg 逐日取整后求和；有 setDetails 用逐组 reps×weight，
   * 没有 setDetails 的旧记录用 sets×reps×weight；有氧（只有距离/时长）不计容量。次数 = 当周有动作的天数。
   */
  function weekTrainingStats(weekStart) {
    const days = [];
    for (let offset = 0; offset < 7; offset++) {
      const date = shiftDay(weekStart, offset);
      const rows = exercisesFor(date);
      const raw = habitRowFor(date);
      const stats = trainingStatsOf(Array.isArray(raw?.exercises) ? raw.exercises : []);
      const volume = stats.volume;
      const km = rows.reduce((sum, item) => sum + (Number(item.distanceKm) || 0), 0);
      const min = rows.reduce((sum, item) => sum + (Number(item.durationMin) || 0), 0);
      days.push({date, count: rows.length, volume, bwReps: stats.bodyweightReps, km, min});
    }
    return {
      days,
      sessions: days.filter(day => day.count > 0).length,
      totalVolume: Math.round(days.reduce((sum, day) => sum + day.volume, 0)),
      totalBwReps: Math.round(days.reduce((sum, day) => sum + day.bwReps, 0)),
      totalKm: days.reduce((sum, day) => sum + day.km, 0),
      totalMin: days.reduce((sum, day) => sum + day.min, 0)
    };
  }

  function renderTrainingOverview() {
    const grid = $('#training-overview-grid');
    if (!grid) return;
    const weekStart = shiftDay(activeDate, -((new Date(activeDate + 'T00:00:00').getDay() + 6) % 7));
    const {days, sessions, totalVolume, totalBwReps, totalKm, totalMin} = weekTrainingStats(weekStart);
    // 上周同口径的容量：说明文字给「比上周」一个真参照，而不是只列数字。
    const prevWeek = weekTrainingStats(shiftDay(weekStart, -7));
    const prevVolume = prevWeek.totalVolume, prevBwReps = prevWeek.totalBwReps;
    const meals = (state.meals || []).filter(row => row && row.date === activeDate);
    const totals = totalsFor(meals), p = effectiveProfileForDate(activeDate);
    const kcal = number(totals.calories), protein = number(totals.protein);
    const target = number(p.intakeRange ? p.intakeRange.max : p.calorieTarget);
    const proteinMin = number(p.proteinMin);
    // 三个数不再同字号：容量是这张卡的主数字，次数是注脚，蛋白是跨域的副指标。
    // 节点只建一次，之后只改数字：这样 data-count 能把旧值缓到新值（首帧仍是直接落值）。
    if (!grid.dataset.wired) {
      grid.dataset.wired = '1';
      grid.innerHTML = '<div class="overview-stat is-lead"><small>本周容量</small><strong><b class="ov-num" data-count>—</b><span data-unit></span></strong></div>'
        + '<div class="overview-stat"><small>本周训练</small><strong><b class="ov-num" data-count>—</b><span data-unit></span></strong></div>'
        + '<div class="overview-stat is-cross"><small>今日蛋白</small><strong><b class="ov-num" data-count>—</b><span data-unit></span></strong></div>';
      if (typeof installCountRoll === 'function') installCountRoll(grid);
    }
    const setStat = (index, value, unit) => {
      const stat = grid.children[index];
      if (!stat) return;
      // 空值不摆一条 26px 的黑杠：交给 .is-empty 退成 muted 小字。
      stat.classList.toggle('is-empty', value === null);
      const number = stat.querySelector('b.ov-num'), label = stat.querySelector('[data-unit]');
      if (label) label.textContent = unit || '';
      if (number) number.textContent = value === null ? '—' : fmt(value, 0);
    };
    // 只有自重动作的一周没有 kg 容量：主数字换成「自重 N 次」，不留一个像没练的破折号。
    const leadLabel = grid.children[0]?.querySelector('small');
    if (leadLabel) leadLabel.textContent = totalVolume > 0 ? '本周容量' : totalBwReps > 0 ? '本周自重' : '本周容量';
    setStat(0, totalVolume > 0 ? totalVolume : totalBwReps > 0 ? totalBwReps : null,
      totalVolume > 0 ? ' kg' : totalBwReps > 0 ? ' 次' : '');
    setStat(1, sessions, ' 次');
    setStat(2, protein, protein === null
      ? (proteinMin ? '目标 ' + fmt(proteinMin, 0) + ' g' : '')
      : (proteinMin ? ' / ' + fmt(proteinMin, 0) + ' g' : ''));
    // 一根柱子只能有一种单位：整周有 kg 容量就画容量，全是自重就画次数，不混着画。
    const barMetric = totalVolume > 0 ? 'volume' : totalBwReps > 0 ? 'bw' : 'volume';
    const barValue = day => barMetric === 'bw' ? day.bwReps : day.volume;
    const peak = Math.max(1, ...days.map(barValue));
    const bars = $('#training-overview-bars');
    // 只有这一周的训练数据真的变了才重播：切 tab、存一餐都重播一遍会显得吵。
    const motionReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const barsSig = days.map(day => Math.round(barValue(day))).join(',') + '|' + sessions + '|' + barMetric;
    const animateBars = barsSig !== lastOverviewSig && !motionReduced;
    lastOverviewSig = barsSig;
    if (bars) {
      // 柱子只画「练了的天」，空天留一条基线；有数值的柱子头顶标数，图才读得出信息而不只是装饰。
      // 起手 0 高度、逐根 40ms 归位，让「这一周的形状」是长出来的，不是刷出来的。
      const pctOf = day => barValue(day) ? Math.max(8, Math.round(barValue(day) / peak * 100)) : 2;
      bars.innerHTML = days.map(day => '<div class="ov-bar' + (day.date === activeDate ? ' is-today' : '') + (day.count ? ' has-data' : '') + '">'
        + '<b class="ov-bar-value">' + (barValue(day) > 0 ? fmt(barValue(day), 0) : '') + '</b>'
        + '<span data-h="' + pctOf(day) + '" style="height:' + (animateBars ? 0 : pctOf(day)) + '%"></span>'
        + '<small>' + '日一二三四五六'[new Date(day.date + 'T00:00:00').getDay()] + '</small></div>').join('');
      if (animateBars) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          Array.prototype.forEach.call(bars.querySelectorAll('.ov-bar span'), (bar, index) => {
            bar.style.transitionDelay = (index * 40) + 'ms';
            bar.style.height = bar.dataset.h + '%';
          });
        }));
      }
    }
    // 说明分两行：第一行讲训练与对照，第二行讲饮食——不再把两件事挤成一句。
    const note = $('#training-overview-note');
    if (note) {
      const lines = [];
      if (sessions > 0) {
        let line = '本周 ' + sessions + ' 练';
        if (totalVolume > 0) line += ' · 容量 ' + fmt(totalVolume, 0) + ' kg';
        if (totalBwReps > 0) line += ' · 自重 ' + fmt(totalBwReps, 0) + ' 次';
        if (totalKm > 0 || totalMin > 0) {
          line += ' · 有氧 ' + [totalKm > 0 ? fmt(totalKm, 1) + ' km' : '', totalMin > 0 ? fmt(totalMin, 0) + ' 分钟' : ''].filter(Boolean).join(' · ');
        }
        if (prevVolume > 0 && totalVolume > 0) {
          const delta = totalVolume - prevVolume;
          const pct = Math.round(Math.abs(delta) / prevVolume * 100);
          line += '，比上周 ' + (delta >= 0 ? '+' : '−') + pct + '%';
        }
        lines.push(line);
      } else {
        const prevText = prevVolume > 0 ? '（上周 ' + fmt(prevVolume, 0) + ' kg）' : prevBwReps > 0 ? '（上周自重 ' + fmt(prevBwReps, 0) + ' 次）' : '';
        lines.push('本周还没训练' + prevText);
      }
      // 看的是哪一天就写哪一天：切到 11-21 还写「今天」读起来就是在说错日期。
      const noteDay = typeof dayLabel === "function" ? dayLabel(activeDate) : "今天";
      lines.push(kcal === null
        ? noteDay + '还没记饮食'
        : noteDay + '摄入 ' + fmt(kcal, 0) + (target ? ' / ' + fmt(target, 0) : '') + ' kcal · 蛋白 ' + fmt(protein || 0, 0) + (proteinMin ? ' / ' + fmt(proteinMin, 0) + ' g' : ' g'));
      note.innerHTML = lines.map((line, index) => '<span class="overview-note-line' + (index ? ' is-muted' : '') + '">' + line + '</span>').join('');
      if (!note.dataset.wired) {
        note.dataset.wired = '1';
        note.addEventListener('click', event => {
          const go = event.target.closest?.('[data-panel-go]');
          if (go && typeof switchRecordPanel === 'function') switchRecordPanel(go.dataset.panelGo);
        });
      }
    }
  }


  // 显式模块契约：概览/容量渲染与本机周统计，其他模块通过 QH.require('trainingOverview') 使用。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('trainingOverview')) {
    QH.define('trainingOverview', {
      renderOverview: renderTrainingOverview,
      renderVolumeTable,
      weekTrainingStats
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- Unconfirmed draft box -------------------------------------------------------------------
  // A photo estimate is expensive to redo, so the preview is stored on the phone until it is either
  // confirmed or dropped. The image itself is never stored.
  let favoriteOnlyChats = false, favoriteOnlyMeals = false;
  // Long answers are clamped to one readable block; expanding is remembered per record id.
  const expandedChats = new Set();
  bindFavoriteFilter('chat-favorites-only', value => {favoriteOnlyChats = value; resetChatPaging(); renderChat();});
  bindFavoriteFilter('meal-favorites-only', value => {favoriteOnlyMeals = value; render();});
  let storedDrafts = [];
  // ---- What would be sent, shown before anything is sent ----------------------------------------


  // ---- Hub entries and sub-page navigation -------------------------------------------------------
  const APP_VERSION = '1.5.97';
  document.addEventListener('click', event => {
    const entry = event.target.closest('[data-subpage-open]');
    if (entry) {openSubpage(entry.dataset.subpageOpen); return;}
    const back = event.target.closest('[data-subpage-back]');
    if (back) {
      // Prefer real history so the system back button and this button do the same thing.
      const {sub} = parseHash();
      if (sub) {try {history.back();} catch {switchTab('profile', false, '');}}
    }
  });

  /** 等待动画：任何需要等模型的地方都复用它。 */
  let busyTimer = null;
  /** 等待提示：默认全局遮罩；传 target 时显示在该元素里（行内，不挡操作）。 */
  let busyButton = null;

  /** 用模型按顺序排今天的训练：需要勾选同意，失败就明确报错，不伪造计划。 */
  const AI_PLAN_KEY = date => "qingheng.aiPlan." + date;
  /**
   * 一次课的时间：每组执行约 45 秒 + 该动作的组间休息（restSecondsFor 的同一档位），
   * 有氧按它自己的时长算。以前用固定的 2.5 分钟/组，复合动作休 120~150 秒时低估近一半。
   */
  const AI_PLAN_WORK_SECONDS = 45;
  const AI_PLAN_MINUTE_STEPS = [30, 45, 60, 75, 90];

  /** 剂量由字段派生；编辑后重算，不会与旧字符串脱节。 */
  /* ── 训练强度反馈与「今天的要求」（2026-11-19，1.4.45）────────────────────
     练完点一下「太轻 / 刚好 / 有点累 / 太累」，写进当天 habit 行的 effort 字段；
     下一次排课据此降一档或加一档。用户对今天的要求写在同一张卡的折叠输入框里，
     交给模型按教练的角色判断要不要照办，并把一句原因放进第一个动作的 note。 */



  /** 皮肤：attribute + localStorage；不写进 state，避免一次换肤触发整份数据同步。 */
  const SKINS = ['paper', 'ledger', 'night'];
  const SKIN_KEY = 'qingheng.skin';
  let chatSearchTimer = 0;
  /** 输入区一聚焦，把「提问」滚进可视区：键盘弹起后按钮不会被压在键盘下面。 */

  /** 问答记录的按天浏览：日期 chip 打开原生日历，两侧箭头在「有记录的日期」之间翻页。 */


  const storageRefresh = $('#storage-refresh');
  // 1.4.68：项目主页与外链统一交给系统浏览器；WebView 内不开外站。
  const openExternalUrl = (url) => {
    if (window.QinghengNative && typeof window.QinghengNative.openExternal === 'function') {
      return window.QinghengNative.openExternal(url);
    }
    return false;
  };
  $('#open-project-page')?.addEventListener('click', () => {
    if (!openExternalUrl('https://github.com/dustSanchen/qingheng')) notice('打不开浏览器，请手动访问 github.com/dustSanchen/qingheng', true);
  });
  document.addEventListener('click', event => {
    const link = event.target && event.target.closest ? event.target.closest('a[href^="http"]') : null;
    if (!link) return;
    event.preventDefault();
    if (!openExternalUrl(link.href)) notice('打不开浏览器，请手动访问 ' + link.href, true);
  });
  if (storageRefresh) storageRefresh.addEventListener('click', () => {loadStorageStatus(false).catch(() => {});});
  const storageRemirror = $('#storage-remirror');
  if (storageRemirror) storageRemirror.addEventListener('click', async () => {
    storageRemirror.disabled = true;
    const data = await loadStorageStatus(true);
    notice(data?.parity === true ? '已重新镜像，JSON 与 SQLite 记录一致。' : '镜像完成，但两边数量仍不一致，请查看关于页说明。', data?.parity !== true);
    storageRemirror.disabled = false;
  });
  // 应用内自动备份的恢复入口：双重确认；native 侧恢复前会把当前状态另存为 pre-restore 底档。
  const backupRestore = $('#backup-restore');
  if (backupRestore) backupRestore.addEventListener('click', async () => {
    if (!await askConfirm('将用最近一次应用内自动备份覆盖全部记录。覆盖前会把当前记录另存为底档。', {title: '从应用内备份恢复', ok: '下一步'})) return;
    if (!await askConfirm('再次确认：覆盖后当前内容只能通过底档找回。确定恢复吗？', {title: '确认覆盖', ok: '覆盖恢复', danger: true})) return;
    backupRestore.disabled = true;
    try {
      await api('/api/backup-restore', {});
      await loadState({quiet: true});
      await loadStorageStatus(false);
      notice('已从应用内备份恢复；恢复前的记录已另存为底档。');
    } catch (error) { notice(error.message, true); }
    finally { backupRestore.disabled = false; }
  });

  $('#active-date').value=activeDate;setDefaultDates();
  window.addEventListener('focus',syncCalendarDay);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCalendarDay();});
  $('#active-date').addEventListener('change',event=>{setActiveDate(event.target.value);});
  $('#chat-date-toggle')?.addEventListener('click', () => {
    const input = $('#chat-date-input'); if (!input) return;
    input.value = activeDate;
    try { if (typeof input.showPicker === 'function') { input.showPicker(); return; } } catch {}
    input.click();
  });
  $('#chat-date-input')?.addEventListener('change', event => {
    if (!setActiveDate(event.target.value)) event.target.value = activeDate;
    if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
  });
  $('#view-chat')?.addEventListener('click', event => {
    const insightAction = event.target.closest('[data-insight-target]');
    if (insightAction) {
      event.preventDefault();
      if (typeof openRecordTarget === 'function') openRecordTarget(insightAction.dataset.insightTarget);
      uiHaptic('light');
      return;
    }
    const more = event.target.closest('[data-chat-more]');
    if (more) {event.preventDefault(); showEarlierChats(); return;}
    const toggle = event.target.closest('[data-chat-toggle]');
    if (!toggle) return;
    const id = toggle.dataset.chatToggle;
    const answer = toggle.closest('.row-body')?.querySelector('.answer');
    const expanding = !expandedChats.has(id);
    if (expanding) expandedChats.add(id); else expandedChats.delete(id);
    toggle.textContent = expanding ? '收起' : '展开全文';
    toggle.setAttribute('aria-expanded', expanding ? 'true' : 'false');
    if (!answer) return;
    // 先把当前高度写成内联值，max-height 才有起点可过渡；展开后放开为 none，收起再回落。
    answer.style.maxHeight = answer.scrollHeight + 'px';
    nextFrame(() => {
      if (expanding) {answer.classList.remove('is-clamped'); answer.style.maxHeight = 'none';}
      else {answer.classList.add('is-clamped'); answer.style.maxHeight = '';}
    });
  });
  document.addEventListener('click',async event=>{
    const restore=event.target.closest('[data-draft-restore]');
    if(restore){const row=storedDrafts.find(item=>item.id===restore.dataset.draftRestore);if(!row)return;try{renderPreview(row,true);}catch(error){notice(error.message,true);}return;}
    const drop=event.target.closest('[data-draft-drop]');
    if(drop){const row=storedDrafts.find(item=>item.id===drop.dataset.draftDrop);if(!row)return;
      if(!await askConfirm('丢弃这份未确认的估算？丢弃后需要重新拍照或描述。',{title:'丢弃估算草稿',ok:'丢弃',danger:true}))return;
      await dropDraft(row.id);notice('已丢弃未确认的估算草稿。');}
  });
  $('#undated-meals-apply').addEventListener('click',()=>{applyUndatedDate().catch(error=>notice(error.message,true));});
  installContextPreview('chat-data-preview-panel','chat-data-preview','chat');
  installContextPreview('advice-data-preview-panel','advice-data-preview','advice');
  $$('[data-tab]').forEach(button=>button.addEventListener('click',()=>switchTab(button.dataset.tab,true)));

  let mealTypeTouched = false;
  /**
   * The records page had eight cards in one column — a very long scroll where the primary action
   * (log a meal) competed with rarely-used utilities. It is now split into three segments, ordered so
   * the common action comes first in each. Layout matches what fitness apps converged on: a segmented
   * bar on top, one short screen per intent.
   */
  /** 训练概览：本周练了几次、总容量、今天蛋白放在同一屏，训练与饮食不再是两页。 */
  let lastOverviewSig = '';

  const RECORD_PANELS = [
    {key: 'food', label: '饮食', headings: ['记下这一餐', '最近的餐食记录']},
    {key: 'training', label: '训练', headings: ['训练计划', '今日顺序', '训练日志'], trainingOnly: true},
    {key: 'body', label: '身体', headings: ['今天体重', '身体数据', '日常习惯']}
  ];
  const RECORD_PANEL_STORAGE = 'qingheng.recordsPanel';
  const TREND_PANEL_STORAGE = 'qingheng.trendsPanel';
  function installRecordPanels() {
    const view = $('#view-records');
    if (!view || $('#records-tabs')) return;
    const cards = [...view.querySelectorAll('article.card')];
    const cardFor = heading => cards.find(card => $('h2', card)?.textContent.trim() === heading);
    const host = $('.record-grid', view) || view;
    const bar = document.createElement('div');
    bar.className = 'segment-bar';
    bar.id = 'records-tabs';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '记录分类');
    bar.innerHTML = RECORD_PANELS.map(panel =>
      `<button type="button" class="segment" role="tab" data-records-panel="${panel.key}">${panel.label}</button>`).join('');
    host.parentNode.insertBefore(bar, host);
    const panels = {};
    for (const panel of RECORD_PANELS) {
      const container = document.createElement('div');
      container.className = 'record-panel';
      container.id = 'record-panel-' + panel.key;
      container.dataset.panel = panel.key;
      let more = null;
      for (const heading of panel.headings) {
        const card = cardFor(heading);
        if (!card) continue;
        if (panel.foldedHeadings?.includes(heading)) {
          if (!more) {
            more = document.createElement('details');
            more.className = 'panel-more';
            const summary = document.createElement('summary');
            summary.textContent = panel.key === 'food' ? '更多记录工具' : '更多记录';
            more.append(summary);
            container.append(more);
          }
          more.append(card);
        } else {
          container.append(card);
        }
      }
      host.append(container);
      panels[panel.key] = container;
    }
    // 训练概览只属于训练段，且排在训练日志之后：记录页先给今天可记录的动作，再看本周汇总。
    const overview = $('#training-overview'), logCard = $('#training-log');
    if (overview && logCard && panels.training) logCard.insertAdjacentElement('afterend', overview);
    // Nothing left in the original grid: keep the element for its layout, it is now just a wrapper.
    const saved = (() => {try {return localStorage.getItem(RECORD_PANEL_STORAGE);} catch {return null;}})();
    switchRecordPanel(RECORD_PANELS.some(p => p.key === saved) ? saved : 'food');
    bar.addEventListener('click', event => {
      const button = event.target.closest('[data-records-panel]');
      if (button) switchRecordPanel(button.dataset.recordsPanel);
    });
  }
  /** Shows one segment; remembers the choice, and hides 训练 entirely for a no-training profile. */
  function switchRecordPanel(key) {
    let target = RECORD_PANELS.some(panel => panel.key === key) ? key : 'food';
    // 不健身用户没有训练段：任何入口（旧链接、快捷芯片）落到 training 时都退回饮食，
    // 否则隐藏训练面板后三段一起 hidden，记录页变成一片空白。
    if (target === 'training' && !trainingEnabled()) target = 'food';
    for (const panel of RECORD_PANELS) {
      const node = $('#record-panel-' + panel.key);
      if (node) node.hidden = panel.key !== target || (panel.trainingOnly && !trainingEnabled());
    }
    for (const button of $$('[data-records-panel]')) {
      const active = button.dataset.recordsPanel === target;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.classList.toggle('active', active);
      if (button.dataset.recordsPanel === 'training') button.hidden = !trainingEnabled();
    }
    try {localStorage.setItem(RECORD_PANEL_STORAGE, target);} catch {}
    window.scrollTo({top: 0, behavior: 'auto'});
    if (typeof renderRecordsMeta === 'function') renderRecordsMeta();
    return target;
  }
  /** Which segment owns a field, so a jump from 今天 can open the right one first. */
  function recordPanelForField(id) {
    if (!id) return null;
    // 今天两样（体重 + 睡眠）、身体数据与日常习惯都在「身体」段：漏掉 habit-sleep 会让「补睡眠」
    // 停在饮食段，输入框不可见，看起来像没跳转。
    if (['habit-sleep', 'habit-steps', 'habit-form', 'measurement-weight', 'measurement-form'].includes(id)) return 'body';
    if (['training-form', 'training-exercises'].includes(id)) return 'training';
    return 'food';
  }
  /** One jump contract shared by today's hint, quick chips and advice buttons. */
  function openRecordTarget(target, options = {}) {
    const focus = String(target || '');
    if (!focus) return;
    switchTab('records', true);
    if (focus === 'ai-plan') {
      switchRecordPanel('training');
      setTimeout(() => {
        const card = $('#ai-plan');
        if (card) {card.scrollIntoView({block: 'start', behavior: 'smooth'}); flashTarget(card);}
      }, 80);
      return;
    }
    if (focus === 'training-form') {
      switchRecordPanel('training');
      setTimeout(() => {
        const form = $('#training-form');
        if (form) {form.closest('.card')?.scrollIntoView({block: 'start', behavior: 'smooth'}); flashTarget(form.closest('.card'));}
      }, 80);
      return;
    }
    if (focus === 'meal-text' && ['breakfast', 'lunch', 'dinner', 'snack'].includes(options.mealSlot)) {
      const select = $('#estimate-form [name="mealType"]');
      if (select) select.value = options.mealSlot;
      const date = $('#estimate-form [name="date"]');
      if (date && !date.value) date.value = activeDate;
    }
    revealField(focus, {focus: false, block: 'start'});
  }
  /**
   * Jumps to a form field that may live inside a collapsed card: open the details, scroll it into view,
   * then focus. Without the open() step the tap looks like nothing happened.
   */
  /** Briefly outline the card so the eye lands there even when we do not focus a field. */
  function flashTarget(node) {
    if (!node) return;
    node.classList.add('quick-target');
    setTimeout(() => node.classList.remove('quick-target'), 1600);
  }
  /**
   * Scrolls to a form field. focus:false keeps the soft keyboard closed, which is what a quick-entry
   * chip wants — the user should see the form, not be pushed into typing.
   */
  function revealField(id, options = {}) {
    const field = id ? document.getElementById(id) : null;
    if (!field) return;
    switchRecordPanel(recordPanelForField(id));
    const details = field.closest('details');
    if (details && !details.open) details.open = true;
    const block = options.block || 'center';
    if (options.focus === false) {
      // Show the whole card (title included) instead of landing mid-form.
      const card = field.closest('.card') || field;
      card.scrollIntoView({block: 'start', behavior: 'smooth'});
      flashTarget(card);
      return;
    }
    field.scrollIntoView({block, behavior: 'smooth'});
    field.focus({preventScroll: true});
  }
  $$('[data-go]').forEach(button => {button.dataset.goBound = '1'; button.addEventListener('click', () => {switchTab(button.dataset.go, true); if (button.dataset.focus) setTimeout(() => revealField(button.dataset.focus), 60);});});
  // 运行时渲染的 [data-go]（stateBlock 操作、体检补记胶囊等）初始绑定抓不到，统一委托；
  // 初始已绑定的按钮打上 goBound 标记，避免双触发（2026-11-18）。
  document.addEventListener('click', event => {
    const action = event.target.closest?.('[data-go]');
    if (!action || action.dataset.goBound === '1') return;
    switchTab(action.dataset.go, true);
    if (action.dataset.focus) setTimeout(() => revealField(action.dataset.focus), 60);
  });
  // 今天页小习惯改为原地滑动调节；数字不再是跳页按钮，这里也不再监听点击跳转。
  window.addEventListener('hashchange',()=>{const {tab,sub}=parseHash();switchTab(tab||'today',false,sub);});
  $('#trend-range').addEventListener('change',renderTrends);$('#refresh-advice').addEventListener('click',refreshAdvice);
  $('#measurement-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const save = () => submitForm(form, '/api/measurements', f => {
      const date = f.elements.date.value;
      const {values, cleared} = readRecordedForm(f, ['weight', 'waist', 'bodyFat', 'muscle', 'visceralFat', 'bmr']);
      const row = measurementRowFor(date);
      const explicit = $$('[data-clear-field][data-cleared="1"]', f).map(button => button.dataset.clearField);
      if (!Object.keys(values).length && !explicit.some(key => row && number(row[key]) !== null)) throw new Error('请至少填写一项测量数据。');
      return {...withClearedRecord(row, values, cleared), date};
    });
    const outliers = bodyOutlierLines(form);
    if (!outliers.length) { save(); return; }
    askConfirm(`和上次比，${outliers.join('、')}。数值没错就保存；若是换秤或刚运动完，改天再记更准。`, {title: '数值变化较大', ok: '确认保存'})
      .then(ok => { if (ok) save(); });
  });
  // 2026-11-22：睡眠从「今天两样」迁回这一行——步数/饮水/睡眠同属日常习惯，一次保存。
  $('#habit-form').addEventListener('submit',event=>{event.preventDefault();submitForm(event.currentTarget,'/api/habits',form=>{const {values,cleared}=readRecordedForm(form,['steps','water','sleep']);const date=form.elements.date.value;const row=habitRowFor(date);const explicit=$$('[data-clear-field][data-cleared="1"]',form).map(button=>button.dataset.clearField);if(!Object.keys(values).length && !explicit.some(key=>row && number(row[key])!==null)) throw new Error('请至少填写一项日常习惯。');return {...withClearedRecord(row,values,cleared),date};});});
  // 组间休息只长在勾完的那张动作卡里：进度线 + 行内倒计时。滚出视野不再由悬浮药丸接管，
  // 因为任何 fixed 浮层都会在键盘弹起或滚动到下一组时盖住输入框和操作按钮（2026-12-16 P0）。
  // 离开视野后计时仍按绝对时间运行，到点照常响铃/振动；点行内倒计时可取消。
  let restTick = 0, restEnd = 0;
  let restLine = null;
  function clearRestLine() {
    if (restLine) { restLine.remove(); restLine = null; }
  }
  function stopRestTimer() {
    if (restTick) { clearInterval(restTick); restTick = 0; }
    restEnd = 0;
    restWasRunning = false;
    clearRestLine();
  }
  /**
   * 组间休息就长在那一组上：一条走完的线 + 就地倒计时，是计时唯一的界面。
   * 点倒计时即取消；卡片重建或换日期时由 stopRestTimer 收尾，不留看不见的倒计时。
   */
  function attachRestLine(exerciseRow) {
    clearRestLine();
    if (!exerciseRow) return;
    const line = document.createElement('div');
    line.className = 'rest-line';
    line.innerHTML = '<span class="rest-line-bar"><span></span></span>'
      + '<button type="button" class="rest-line-label" data-rest-inline aria-label="取消组间休息"></button>';
    // 挂在动作卡底部（.set-foot 之前），不再插在具体那一组下面：一张卡只有一条。
    const foot = $('.set-foot', exerciseRow);
    if (foot) foot.before(line);
    else exerciseRow.appendChild(line);
    restLine = line;
    const fill = line.querySelector('.rest-line-bar > span');
    if (fill) fill.style.transform = 'scaleX(1)';
    line.querySelector('[data-rest-inline]')?.addEventListener('click', () => {
      stopRestTimer();
    });
    if (restTick) paintRest(restLeftNow());
  }
  /** 默认休息秒数；具体动作按 restSecondsFor 决定。 */
  const REST_SECONDS = 90;
  let restLength = REST_SECONDS, restWasRunning = false;
  /**
   * 组间休息时长按动作与目标给（证据见 docs/design/27-evidence-requirements.md）：
   * 复合/大重量 120~150s，孤立 60~90s，自重 75~90s，有氧没有组间休息。
   * 增肌与保持用长档，减脂/薄肌用短档——缺口期恢复更慢，不需要把休息拉得更长。
   */
  function restSecondsFor(name) {
    if (typeof isCardioName === 'function' && isCardioName(name)) return 0;
    const goal = (state.profile || {}).goal || '';
    const longGoal = goal === 'gain' || goal === 'maintain';
    if (typeof isCompoundMove === 'function' && isCompoundMove(name)) return longGoal ? 150 : 120;
    if (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) return longGoal ? 90 : 75;
    return longGoal ? 90 : 60;
  }
  /**
   * 计时结束的提示音：两枚短促的正弦音（E6 → A6），合成器直接出，不打包音频文件。
   * WebView 的自动播放策略要求先有用户手势：解锁放在开始计时那一下（primeRestAudio），
   * 否则到点时 AudioContext 仍是 suspended，会一声不响。
   */
  let restAudio = null;
  function primeRestAudio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!restAudio) restAudio = new Ctx();
      if (restAudio.state === 'suspended' && restAudio.resume) restAudio.resume().catch(() => {});
      return restAudio;
    } catch { return null; }
  }
  function playRestChime() {
    const ctx = primeRestAudio();
    if (!ctx) return false;
    try {
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.35, now + 0.015);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      master.connect(ctx.destination);
      [[1318.5, 0], [1760, 0.15]].forEach(([freq, delay]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(1, now + delay + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.36);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + delay);
        osc.stop(now + delay + 0.4);
      });
      // 有振动马达就轻碰一下：健身房戴耳机时这是第二重提示。
      if (!(typeof uiHaptic === 'function' && uiHaptic('done')) && navigator.vibrate) { try { navigator.vibrate(120); } catch { } }
      return true;
    } catch { return false; }
  }
  /** 只画行内那一条：剩余时间、进度线、aria-label 同源。没有行内节点时安静倒计时。 */
  function paintRest(left) {
    if (restLine && !restLine.isConnected) restLine = null;
    if (!restLine) return;
    const text = left > 0 ? `休息 ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `休息 ${restLength}s`;
    const fill = restLine.querySelector('.rest-line-bar > span');
    if (fill) fill.style.transform = `scaleX(${Math.max(0, Math.min(1, left / Math.max(1, restLength))).toFixed(4)})`;
    const inline = restLine.querySelector('[data-rest-inline]');
    if (inline) {
      if (inline.textContent !== text) inline.textContent = text;
      inline.setAttribute('aria-label', left > 0
        ? `取消组间休息，还剩 ${Math.floor(left / 60)} 分 ${left % 60} 秒`
        : '取消组间休息');
    }
  }
  /** 剩余秒数只按绝对目标时间算：切后台/锁屏期间 setInterval 会被节流甚至暂停，不能靠递减。 */
  function restLeftNow() {
    return Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
  }
  /** 一帧的绘制：校准剩余时间 → 画行内线 → 到点收尾（清计时器、响一次）。 */
  function tickRest() {
    const left = restLeftNow();
    if (left > 0) {
      restWasRunning = true;
      paintRest(left);
      return true;
    }
    const wasRunning = !!restTick || restWasRunning;
    stopRestTimer();
    // 到点只响一次：先清掉计时器再播音，避免下一帧重复触发。
    if (wasRunning) playRestChime();
    return false;
  }
  /**
   * 组间休息：标记一组完成后按那个动作的时长自动开始。
   * seconds 传 0（有氧）就不计时；restart=false 表示停止当前计时。
   */
  function startRestTimer(restart = false, seconds = REST_SECONDS) {
    const length = Math.max(0, Math.round(Number(seconds) || 0));
    if (!length) { restLength = 0; stopRestTimer(); return; }
    restLength = length;
    primeRestAudio();
    if (restTick && !restart) { stopRestTimer(); return; }
    if (restTick) { clearInterval(restTick); restTick = 0; }
    restEnd = Date.now() + length * 1000;
    restWasRunning = true;
    tickRest();
    restTick = setInterval(tickRest, 1000);
  }
  let restLifecycleWired = false;
  function installRestLifecycle() {
    if (restLifecycleWired) return;
    restLifecycleWired = true;
    // 锁屏/切后台回来：立即按绝对时间校准一次；后台期间已到期就直接收尾并补一次提示音。
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !restTick) return;
      tickRest();
    });
  }
  installRestLifecycle();
  $('#copy-meal-open')?.addEventListener('click', event => {
    const panel = $('#copy-meal-panel'), button = event.currentTarget;
    if (!panel) return;
    const open = panel.hidden;
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open && typeof renderCopyMeals === 'function') renderCopyMeals();
  });
  $('#copy-meal-buttons')?.addEventListener('click', event => {
    const button = event.target.closest?.('[data-copy-meal]');
    if (button) copyMeal(button.dataset.copyMeal).catch(error => notice(error.message, true));
  });
  // 「今天体重」（2026-11-22）：卡片只显示今天这一条，点它跳到身体数据卡的体重格——
  // 体重只留一个可编辑处，避免同一数字两套口径。
  $('#body-weight-jump')?.addEventListener('click', () => {
    revealField('measurement-weight', {focus: false, block: 'start'});
  });
  for (const id of ['#ob-checks', '#data-checks']) {
    const node = $(id);
    if (node) node.addEventListener('click', event => {
      const button = event.target.closest?.('[data-check-fix]');
      if (button) fixPermission(button.dataset.checkFix).catch(() => {});
    });
  }
  for (const id of ['#ob-check-refresh', '#data-check-refresh']) {
    const node = $(id);
    if (!node) continue;
    node.addEventListener('click', async () => {
      // 检查时要看得见动静：按钮禁用 + 文案变化 + 结束后给一句结论。
      const label = node.textContent;
      node.disabled = true;
      node.textContent = '检查中…';
      try {
        await refreshPermissionChecklist();
        notice(permissionSummary());
      } catch (error) {
        notice(error.message, true);
      } finally {
        node.disabled = false;
        node.textContent = label;
      }
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !loaded) return;
    refreshPermissionChecklist().catch(() => {});
    refreshBackupStatus().catch(() => {});
  });
  $('#profile-form').addEventListener('submit',event=>{event.preventDefault();submitForm(event.currentTarget,'/api/profile',form=>{
    const values=numericForm(form,['height','age','calorieTarget','referenceCalories','proteinMin','proteinMax','fatMin','fatMax','weightTargetMin','weightTargetMax']);
    if(values.proteinMin>values.proteinMax || values.fatMin>values.fatMax) {if(values.proteinMin>values.proteinMax) {markFieldInvalid(form.elements.proteinMin, '蛋白质下限不能高于上限。'); markFieldInvalid(form.elements.proteinMax, '蛋白质上限不能低于下限。');} if(values.fatMin>values.fatMax) {markFieldInvalid(form.elements.fatMin, '脂肪下限不能高于上限。'); markFieldInvalid(form.elements.fatMax, '脂肪上限不能低于下限。');} throw new Error('目标下限不能高于上限。');}
    // 训练天数统一来自「记录→训练计划」；档案表单里不再有第二个入口。
    const training = plannedSessions();
    const goal=form.elements.goal.value;
    const payload={sex:form.elements.sex.value,goal,...values,...ruleOverridesFrom(form)};
    if(training!==null) payload.training=training;
    if(goal==='lean' && !(state.profile && state.profile.leanPhaseStartedAt)) payload.leanPhaseStartedAt=localDate();
    return payload;
  });});
  $('#settings-form').addEventListener('submit',event=>{event.preventDefault();submitForm(event.currentTarget,'/api/settings',form=>{const provider=form.elements.provider.value,baseUrl=form.elements.baseUrl.value.trim(),model=form.elements.model.value.trim(),visionModel=form.elements.visionModel.value.trim(),visionEnabled=form.elements.visionEnabled.checked,key=form.elements.apiKey.value.trim(),clear=form.elements.clearKey.checked;if(key && clear)throw new Error('请不要同时填写新密钥并清除密钥。');if(key && !window.QinghengAdapter.hasNative()){form.elements.apiKey.value='';throw new Error('浏览器演示不保存 API Key；请在 APK 中配置。');}if(!/^https:\/\//i.test(baseUrl))throw new Error('API 地址必须使用 https://。');if(visionEnabled && !visionModel)throw new Error('启用识图需要填写已验证支持图片的模型。');return {provider,baseUrl,model,visionModel,visionEnabled,allowExternal:form.elements.allowExternal.checked,...(key?{apiKey:key}:{}),...(clear?{clearKey:true}:{})};});});
  $('#meal-image').addEventListener('change',async event=>{const file=event.target.files[0];if(!file){feedback($('#estimate-feedback'),'没有选择照片，原来的内容没动。');return;}const revision=++imageVersion;imageData=null;imageBusy=true;feedback($('#estimate-feedback'),'正在本地压缩图片…');try{const result=await compressImage(file);if(revision!==imageVersion)return;imageData=result;mealEvalImage={w:(compressImage.lastMeta&&compressImage.lastMeta.w)||0,h:(compressImage.lastMeta&&compressImage.lastMeta.h)||0,kb:Math.round(file.size/102.4)/10,bytes:file.size,count:1};mealPhotoMeta=photoMeta(null);showPhotoTime('meal',mealPhotoMeta);$('#meal-image-preview').src=result;$('#image-preview').hidden=false;feedback($('#estimate-feedback'),'图片已压缩为 JPEG，原始元数据不会上传。');}catch(error){if(revision===imageVersion){clearImage();feedback($('#estimate-feedback'),error.message,true);}}finally{if(revision===imageVersion)imageBusy=false;}});
  $('#remove-image').addEventListener('click',clearImage);
  /** 第二张可选图（营养成分表/侧面/碗深）：浏览器模式走 change，APK 模式由 __qinghengPendingImage 落到同一助手。 */
  function setMealSecondImage(result) {
    imageVersion++; imageBusy = false; imageData2 = result;
    const view = $('#meal-image2-preview'); if (view) view.src = result;
    const box = $('#image-preview2'); if (box) box.hidden = false;
    if (typeof syncPhotoAddLabel === 'function') syncPhotoAddLabel();
    feedback($('#estimate-feedback'),'第二张照片已就绪；会随本次估算一起发送，用于核对营养成分表或份量厚度。');
  }
  function clearMealSecondImage() {
    imageData2 = null; mealEvalImage2 = null;
    for (const id of ['#meal-image2','#meal-gallery2']) {const node = $(id); if (node) node.value = '';}
    const box = $('#image-preview2'); if (box) box.hidden = true;
    const view = $('#meal-image2-preview'); if (view) view.removeAttribute('src');
    if (typeof syncPhotoAddLabel === 'function') syncPhotoAddLabel();
  }
  $('#remove-image2').addEventListener('click',()=>{clearMealSecondImage();feedback($('#estimate-feedback'),'已移除第二张照片。');});
  ['#meal-image2','#meal-gallery2'].forEach(id=>$(id).addEventListener('change',async event=>{const file=event.target.files[0];if(!file){feedback($('#estimate-feedback'),'没有选择第二张照片，原来的内容没动。');return;}if(!imageData){feedback($('#estimate-feedback'),'请先添加第一张餐食照片，第二张用于营养成分表或侧面参照。',true);return;}const revision=++imageVersion;imageData2=null;imageBusy=true;feedback($('#estimate-feedback'),'正在本地压缩第二张图片…');try{const result=await compressImage(file,{maxPixels:2400000,quality:.92});if(revision!==imageVersion)return;mealEvalImage2={w:(compressImage.lastMeta&&compressImage.lastMeta.w)||0,h:(compressImage.lastMeta&&compressImage.lastMeta.h)||0,kb:Math.round(file.size/102.4)/10,bytes:file.size};setMealSecondImage(result);}catch(error){if(revision===imageVersion){clearMealSecondImage();feedback($('#estimate-feedback'),error.message,true);}}finally{if(revision===imageVersion)imageBusy=false;}}));
  const MIGRATION_LABELS = {measurements: '身体', meals: '餐食', habits: '习惯', chats: '问答'};
  $('#export-data').addEventListener('click',async()=>{const button=$('#export-data'),message=$('#data-feedback');button.disabled=true;feedback(message,'正在生成备份…');let url;try{const data=await api('/api/export');data.meta=buildMigrationMeta(data);if(window.QinghengAdapter.hasNative()){if(typeof window.QinghengNative.exportJson!=='function')throw new Error('手机导出功能未连接。');window.QinghengNative.exportJson(JSON.stringify(data));await markBackedUp();feedback(message,'请选择保存位置。备份含健康记录，请妥善保管。');return;}url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=`qingheng-backup-${localDate()}.json`;document.body.append(link);link.click();link.remove();feedback(message,'备份下载已开始。文件含健康记录，请妥善保管。');setTimeout(()=>URL.revokeObjectURL(url),10000);await markBackedUp();}catch(error){feedback(message,error.message,true);}finally{button.disabled=false;}});
  $('#import-data-button')?.addEventListener('click', () => $('#import-data')?.click());
  $('#import-data').addEventListener('change',async event=>{const input=event.currentTarget,file=input.files[0],message=$('#data-feedback');if(!file)return;input.disabled=true;try{if(file.size>10*1024*1024)throw new Error('导入文件不能大于 10MB。');let data;try{data=JSON.parse(await file.text());}catch{throw new Error('文件不是有效 JSON，请选择轻衡备份。');}if(!data || typeof data.profile!=='object' || data.profile===null || !['measurements','meals','habits'].every(key=>Array.isArray(data[key])))throw new Error('备份必须包含 profile、measurements、meals 和 habits。');const chats=Array.isArray(data.chats)?data.chats:[];const meta=(data.meta && typeof data.meta==='object')?data.meta:null;let integrity='';
if(meta && meta.kind==='migration'){const countsOk=!meta.counts || Object.keys(MIGRATION_LABELS).every(key=>Number(meta.counts[key])===migrationCounts(data)[key]);integrity=(meta.checksum===fnv1a(migrationPayload(data)) && countsOk)?'迁移包校验一致，文件完整。':'注意：校验和不一致，文件可能被改动或不完整。';}
if(!await askConfirm(`将向手机本地导入 ${data.measurements.length} 条测量、${data.meals.length} 条餐食、${data.habits.length} 条习惯和 ${chats.length} 条问答。导入按记录 ID 合并，不会删除现有数据；建议先导出备份。${integrity?' '+integrity:''}是否继续？`,{title:'导入备份',ok:'导入'}))return;feedback(message,'正在导入…');await api('/api/import',{profile:data.profile,measurements:data.measurements,meals:data.meals,habits:data.habits,chats,...(data.prefs && typeof data.prefs==='object' && !Array.isArray(data.prefs) ? {prefs:data.prefs} : {}),...(data.foodAnchors && typeof data.foodAnchors==='object' ? {foodAnchors:data.foodAnchors} : {}),...(data.temporaryTargets && typeof data.temporaryTargets==='object' ? {temporaryTargets:data.temporaryTargets} : {})});try{await loadState({quiet:true});
let report='';
if(meta && meta.counts){const now=migrationCounts({measurements:state.measurements,meals:state.meals,habits:state.habits,chats:state.chats});const rows=Object.keys(MIGRATION_LABELS).map(key=>{const expect=Number(meta.counts[key]);if(!Number.isFinite(expect))return null;return `${MIGRATION_LABELS[key]} ${now[key]}/${expect}${now[key]<expect?'（少于迁移包标注）':''}`;}).filter(Boolean);const matched=Object.keys(MIGRATION_LABELS).every(key=>{const expect=Number(meta.counts[key]);return !Number.isFinite(expect)||now[key]>=expect;});if(rows.length)report='核对：'+rows.join('、')+(matched?'，与迁移包一致。':'；请抽查关键记录是否都在。');}
feedback(message,'数据已导入。'+report);
}catch{feedback(message,'导入成功，但刷新失败。请重新加载，不要重复导入。',true);}}catch(error){feedback(message,error.message,true);}finally{input.value='';input.disabled=false;}});
  window.addEventListener('offline',()=>{connection();notice('当前离线：本地记录与估算仍可用；外部 AI 暂不可用。');});
  window.addEventListener('online',()=>{connection();loadState({populate:false}).catch(()=>{});});
  window.addEventListener('beforeunload',event=>{if(draft || savingDraft){event.preventDefault();event.returnValue='';}});
  // Daily push advice history is written by AlarmReceiver; the UI only reads it back.
  async function queryPushHistory(useRange = false) {
    const box = $('#push-history'); if (!box) return;
    const start = $('#push-history-start').value, end = $('#push-history-end').value;
    const data = await api('/api/push-history');
    const rows = (Array.isArray(data && data.records) ? data.records : [])
      .filter(row => row && (!useRange || ((!validDate(start) || String(row.date) >= start) && (!validDate(end) || String(row.date) <= end))))
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    box.innerHTML = rows.length
      ? rows.map(row => {
        const view = advicePresentation(row);
        const full = view.full && view.full !== view.verdict ? `<details class="suggestion-full"><summary>展开全文</summary><div class="answer">${answerHtml(view.full)}</div></details>` : '';
        return `<article class="meal-row list-row suggestion-card" role="listitem"><div class="row-body"><header class="row-head suggestion-head"><strong>${esc(row.date || '')}</strong><span class="row-tag">${esc(adviceSlotLabel(row.slot))}</span><span class="row-tag">${esc(adviceSourceLabel(row))}</span></header><p class="suggestion-verdict">${esc(view.verdict)}</p>${view.actions.length ? `<div class="suggestion-actions">${view.actions.map(action => `<span class="suggestion-action">${uiIcon('growth')}${esc(action)}</span>`).join('')}</div>` : ''}${full}</div></article>`;
      }).join('')
      : empty(useRange ? '这个日期范围内没有保存的生活建议。' : '还没有保存的推送建议。开启每日推送后，早晚建议会保存在这里。');
  }
  const BODY_METRICS = [
    // 体重是这块卡的第一指标（2026-11-22 从「今天两样」并进来）：它排在最前，首屏就能填。
    {key: 'weight', label: '体重', unit: 'kg', digits: 1},
    {key: 'waist', label: '腰围', unit: 'cm', digits: 1},
    {key: 'bodyFat', label: '体脂率', unit: '%', digits: 1},
    {key: 'muscle', label: '肌肉量', unit: 'kg', digits: 1},
    {key: 'visceralFat', label: '内脏脂肪', unit: '级', digits: 1},
    {key: 'bmr', label: '基础代谢', unit: 'kcal', digits: 0}
  ];
  /**
   * 日常习惯（2026-11-23 四模块之四·单行化）：三行账本，名称 + 大数字 + 单位在左，−/＋ 与两枚胶囊在右。
   * 每行 = 名称 + 可直接输入的大数字 + 单位 + −/＋ 圆钮 + 两枚快捷胶囊；刻度轨道已退场（↑↓ 走键盘调值）。
   * 胶囊只留最常用的两下；改胶囊本身进卡右上「自定义快捷值」，不再占卡面。
   */
  const HABIT_QUICK_KEY = 'qingheng.habitQuick';
  // 步数/睡眠是「设值」，饮水是「每次再加多少」——两种语义分开，所以饮水这两档是 250/500 而不是总量。
  const HABIT_QUICK_FALLBACK = {steps: [6000, 10000], water: [250, 500]};
  const HABIT_DIAL = {
    steps: {label: '步数', unit: '步', min: 0, max: 200000, step: 500, digits: 0, color: 'var(--accent)',
      candidates: [4000, 6000, 8000, 10000, 12000, 15000, 20000]},
    water: {label: '饮水', unit: '毫升', min: 0, max: 20000, step: 250, digits: 0, color: 'var(--tone-water)',
      candidates: [200, 250, 300, 400, 500, 600, 750]},
    sleep: {label: '睡眠', unit: '小时', min: 0, max: 24, step: 0.5, digits: 1, color: 'var(--tone-sleep)'}
  };
  const HABIT_KEYS = ['steps', 'water', 'sleep'];
  /**
   * 今天页小习惯：拖动滑动条就地改值（2026-12-20）。
   * 数字只负责显示，不再是跳页按钮；拖动时只做局部乐观更新，松手/停顿 350ms 后落库。
   * 落库成功不回读整页：loadState→render 会重建整个小习惯 DOM，正在拖的滑块被移除焦点，页面就跳回顶端。
   */
  function installHabitSliders() {
    const box = $('#habit-summary');
    if (!box || box.dataset.sliderWired === '1') return;
    box.dataset.sliderWired = '1';
    const pending = new Map();
    const persisted = new Map();
    const writeToken = new Map();
    const KEYS = ['steps', 'water', 'sleep'];
    const unitOf = key => key === 'sleep' ? '小时' : key === 'water' ? 'ml' : '步';
    const digitsOf = key => key === 'sleep' ? 1 : 0;
    const rowFor = () => {
      if (!Array.isArray(state.habits)) state.habits = [];
      let row = state.habits.find(item => item && item.date === activeDate);
      if (!row) { row = {date: activeDate}; state.habits.push(row); }
      return row;
    };
    const existingRow = (state.habits || []).find(item => item && item.date === activeDate);
    for (const key of KEYS) persisted.set(key, existingRow ? number(existingRow[key]) : null);
    const write = (key, value) => {
      const row = rowFor();
      row[key] = value;
      const token = (writeToken.get(key) || 0) + 1;
      writeToken.set(key, token);
      api('/api/habits', {...row, date: activeDate, [key]: value})
        .then(() => {
          // 成功只记住已落库基线，不重绘页面，滚动位置与滑块焦点原样保留。
          persisted.set(key, value);
        })
        .catch(error => {
          if (writeToken.get(key) !== token) return;
          const current = rowFor();
          const before = persisted.get(key);
          if (before === null || before === undefined) delete current[key];
          else current[key] = before;
          const slider = box.querySelector(`[data-habit-slider="${key}"]`);
          if (slider) paint(slider, before ?? null);
          notice((error && error.message) || '这次没记上，请重试。', true);
        });
    };
    const paint = (slider, value) => {
      const key = slider.dataset.habitSlider;
      const cell = slider.closest('.habit-cell');
      const valueNode = cell?.querySelector('.habit-cell-value');
      const numeric = value === null || value === undefined ? null : Number(value);
      if (valueNode) {
        valueNode.classList.toggle('is-empty', numeric === null);
        if (numeric === null) {
          valueNode.textContent = '—';
        } else {
          valueNode.textContent = fmt(numeric, digitsOf(key));
          const small = document.createElement('small');
          small.textContent = unitOf(key);
          valueNode.appendChild(small);
        }
      }
      const max = Number(slider.max) || 1;
      const knob = numeric === null ? 0 : Math.max(0, Math.min(max, numeric));
      slider.value = String(knob);
      slider.style.setProperty('--slider-fill', `${Math.max(0, Math.min(100, knob / max * 100)).toFixed(1)}%`);
      if (numeric === null) slider.setAttribute('aria-valuetext', '未记录');
      else slider.setAttribute('aria-valuetext', `${fmt(numeric, digitsOf(key))} ${unitOf(key)}`);
    };
    box.addEventListener('input', event => {
      const slider = event.target.closest?.('[data-habit-slider]');
      if (!slider) return;
      const key = slider.dataset.habitSlider;
      const next = Number(slider.value);
      rowFor()[key] = next;
      paint(slider, next);
      clearTimeout(pending.get(key));
      pending.set(key, setTimeout(() => {
        pending.delete(key);
        write(key, next);
      }, 350));
    });
    box.addEventListener('change', event => {
      const slider = event.target.closest?.('[data-habit-slider]');
      if (!slider) return;
      const key = slider.dataset.habitSlider;
      if (!pending.has(key)) return;
      clearTimeout(pending.get(key));
      pending.delete(key);
      write(key, Number(slider.value));
    });
  }
  /** Suggested questions: an empty box is the main reason people do not ask anything. */

  const runPushHistory = (useRange, button) => {
    if (button) button.disabled = true;
    return queryPushHistory(useRange).catch(error => {const box = $('#push-history'); if (box) box.textContent = error.message;}).finally(() => {if (button) button.disabled = false;});
  };
  $('#refresh-push-history').addEventListener('click', event => runPushHistory(false, event.currentTarget));
  $('#query-push-history').addEventListener('click', event => runPushHistory(true, event.currentTarget));
  // ---- Generic draft: recognise -> confirm -> write -> undo ----------------------------------------
  let pendingDraft = null, draftUndo = null;
  $('#chat-training-draft')?.addEventListener('click', async event => {
    if (event.target.closest('[data-draft-cancel]')) { pendingDraft = null; draftUndo = null; renderTrainingDraft(null); return; }
    if (event.target.closest('[data-draft-undo]')) {
      if (!draftUndo) return;
      try {
        if (draftUndo.kind === 'weight') {
          if (draftUndo.before) await api('/api/measurements', {...draftUndo.before, date: draftUndo.date});
        } else {
          await api('/api/habits', {...draftUndo.before, date: draftUndo.date});
        }
        draftUndo = null;
        renderTrainingDraft(null);
        await loadState({quiet: true});
        notice('已撤销刚才写入的记录。');
      } catch (error) { notice(error.message, true); }
      return;
    }
    const confirm = event.target.closest('[data-draft-confirm]');
    if (!confirm || !pendingDraft) return;
    const draft = pendingDraft;
    if (draft.kind === 'meal') {
      openMealDraft(draft);
      pendingDraft = null;
      renderTrainingDraft(null);
      return;
    }
    try {
      confirm.disabled = true;
      draftUndo = await applyDraft(draft);
      pendingDraft = null;
      const box = $('#chat-training-draft');
      if (box) {
        box.hidden = false;
        box.innerHTML = `<div class="card training-draft draft-surface is-saved" data-draft-kind="${esc(draft.kind || '')}"><header class="draft-head"><span class="draft-signature" aria-hidden="true">${uiIcon(draft.kind === 'weight' ? 'body' : draft.kind === 'training' ? 'training' : 'growth')}</span><h2>已写入${esc(DRAFT_KINDS[draft.kind] || '记录')}</h2><span class="tag draft-status">已保存</span></header>`
          + `<p>${esc(draftSummary(draft))}</p><p class="fine-print">${esc(draft.date)} · 30 秒内可撤销。</p>`
          + `<div class="draft-actions"><button type="button" class="button subtle" data-draft-undo="1">撤销</button></div></div>`;
      }
      await loadState({quiet: true});
      notice('已写入 ' + draft.date + ' 的' + (DRAFT_KINDS[draft.kind] || '记录') + '。');
      setTimeout(() => {draftUndo = null;}, 30000);
    } catch (error) {
      confirm.disabled = false;
      notice(error.message, true);
    }
  });
  $('#global-notice-close')?.addEventListener('click', () => hideNotice());
  $('#render-error-retry')?.addEventListener('click', () => {
    const bar = $('#render-error');
    if (bar) bar.hidden = true;
    loadState({quiet: false}).catch(() => showRenderError(new Error('重新加载失败，请确认应用仍在前台')));
  });
  /**
   * 把今天尚未完成的待训练安排移到明天：
   * - 只动排班/待办，不写 habits，不把勾选前的预填行保存成训练记录；
   * - 今天已保存过训练（或 AI 清单里已有完成项）时拒绝整体顺延，保护真实记录；
   * - 同步改周一至周日缓存里的本周安排：删掉今天那一节，把动作并入明天（同名不重复），
   *   AI 清单也一并迁移，今天清空后不会又被周计划播种回来。
   */
  function postponeTodayTraining() {
    const today = validDate(activeDate) ? activeDate : localDate();
    const tomorrow = shiftDay(today, 1);
    const savedToday = typeof exercisesFor === 'function' ? exercisesFor(today).filter(item => item && item.name) : [];
    if (savedToday.length) {
      notice('今天已有训练记录，不能整体顺延；请先在训练日志里处理已记录的动作。', true);
      return false;
    }
    const aiToday = (typeof aiPlanStore === 'function' ? aiPlanStore(today) : null) || [];
    if (aiToday.some(item => item && item.done === true)) {
      notice('今天的清单已有完成项，不能整体顺延；未完成项可单独调整。', true);
      return false;
    }
    const savedTomorrow = typeof exercisesFor === 'function' ? exercisesFor(tomorrow).filter(item => item && item.name) : [];
    if (savedTomorrow.length) {
      notice('明天已有训练记录，未自动顺延；请先核对明天的安排。', true);
      return false;
    }
    const weekKey = planStartDate();
    const cache = readWeekPlanCache(weekKey);
    let plan = null;
    try { plan = cache && cache.plan ? JSON.parse(JSON.stringify(cache.plan)) : null; } catch { plan = null; }
    const weekToday = plan && Array.isArray(plan.days) ? plan.days.find(day => day && day.date === today) : null;
    const weekMoved = weekToday && Array.isArray(weekToday.exercises) ? weekToday.exercises.filter(item => item && String(item.name || '').trim()) : [];
    const aiPending = aiToday.filter(item => item && String(item.name || '').trim() && item.done !== true);
    const movedFromAI = aiPending.length > 0;
    const moved = movedFromAI ? aiPending.map(item => ({...item, done: false})) : weekMoved.map(item => ({...item, done: false}));
    if (!moved.length) {
      notice('今天没有可顺延的待训练内容。', true);
      return false;
    }
    if (plan && Array.isArray(plan.days)) {
      const movedForPlan = moved.map(item => {
        const clean = {...item};
        delete clean.done; delete clean.fromPlan; delete clean.planIndex;
        return clean;
      });
      const existingTomorrow = plan.days.find(day => day && day.date === tomorrow) || null;
      plan.days = plan.days.filter(day => day && day.date !== today);
      if (existingTomorrow) {
        const current = Array.isArray(existingTomorrow.exercises) ? existingTomorrow.exercises : [];
        const have = new Set(current.map(item => String(item && item.name || '').trim()));
        const additions = movedForPlan.filter(item => item.name && !have.has(item.name));
        existingTomorrow.exercises = [...current, ...additions];
        if (existingTomorrow.template === 'cardio' && additions.some(item => !item.cardio)) {
          existingTomorrow.template = (weekToday && weekToday.template) || (typeof dominantTemplateFor === 'function' ? dominantTemplateFor(additions.map(item => item.name)) : '') || 'other';
        }
        existingTomorrow.weeklySets = {...(existingTomorrow.weeklySets || {cap: plan.days[0]?.weeklySets?.cap || null}),
          total: existingTomorrow.exercises.reduce((sum, item) => sum + (Number(item && item.sets) || 0), 0)};
      } else {
        const names = movedForPlan.map(item => item.name);
        const template = (weekToday && weekToday.template) || (typeof dominantTemplateFor === 'function' ? dominantTemplateFor(names) : '') || 'other';
        const cap = (weekToday && weekToday.weeklySets && weekToday.weeklySets.cap) || (plan.days[0] && plan.days[0].weeklySets && plan.days[0].weeklySets.cap) || null;
        plan.days.push({
          date: tomorrow, template, light: false, deload: plan.deload === true, suggested: false,
          exercises: movedForPlan,
          prescription: (weekToday && weekToday.prescription) || plan.prescription || {reps: [8, 12], rir: [2, 3]},
          weeklySets: {cap, total: movedForPlan.reduce((sum, item) => sum + (Number(item.sets) || 0), 0)}
        });
      }
      plan.days.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      if (cache) writeWeekPlanCache(weekKey, {...cache, plan, savedAt: Date.now()});
      lastWeekPlan = plan;
    }
    if (typeof aiPlanStore === 'function') {
      const existingAI = aiPlanStore(tomorrow) || [];
      const haveAI = new Set(existingAI.map(item => String(item && item.name || '').trim()));
      const additionsAI = moved.filter(item => item.name && !haveAI.has(item.name)).map(item => ({...item, done: false}));
      aiPlanStore(tomorrow, [...existingAI, ...additionsAI]);
      aiPlanStore(today, []);
    }
    if (typeof forgetTrainingDraft === 'function') forgetTrainingDraft(today);
    if (typeof clearSeedMuted === 'function') { clearSeedMuted(today); clearSeedMuted(tomorrow); }
    if (typeof renderAiPlan === 'function') renderAiPlan();
    if (typeof renderTrainingLog === 'function') renderTrainingLog();
    if (typeof renderAdviceOrder === 'function') renderAdviceOrder();
    if (typeof renderWeekPlan === 'function') renderWeekPlan();
    notice('已把今天未完成的训练顺延到 ' + tomorrow.slice(5) + '；今天不再保留待训练内容，未写入训练记录。');
    return true;
  }
  /**
   * 清空今天：没有已保存动作时，只取消尚未保存的待训练播种/草稿（绝不写训练记录）；
   * 已有保存动作时，经确认删除训练字段并保留步数、睡眠、饮水、用油等习惯数据，留 4 秒撤销。
   */
  async function clearTodayTrainingRecord() {
    const existing = habitRowFor(activeDate);
    const saved = exercisesFor(activeDate).filter(item => item && item.name);
    if (!existing || !saved.length) {
      if (typeof markSeedMuted === 'function') markSeedMuted(aiPlanStore(activeDate) || []);
      forgetTrainingDraft();
      setDraftState('');
      trainingAutoFinishKey = '';
      renderTrainingLog();
      notice('已清除今天未保存的待训练内容，没有写入训练记录。');
      return true;
    }
    if (!await askConfirm('清空今天的训练记录？只会删除训练动作、模板、时长与体感；步数、睡眠、饮水、用油等其他习惯数据会保留。', {title: '清空训练', ok: '清空', danger: true})) return false;
    const snapshot = {...existing, ...(Array.isArray(existing.exercises)
      ? {exercises: existing.exercises.map(item => ({...item, setDetails: Array.isArray(item.setDetails) ? item.setDetails.map(set => ({...set})) : item.setDetails}))}
      : {})};
    if (typeof markSeedMuted === 'function') markSeedMuted(aiPlanStore(activeDate) || []);
    forgetTrainingDraft();
    setDraftState('');
    trainingAutoFinishKey = '';
    const next = {...existing};
    delete next.exercises; delete next.template; delete next.training;
    delete next.durationMin; delete next.effort; delete next.effortAt;
    try {
      await api('/api/habits', next);
      await loadState({quiet: true});
      clearSessionStart();
      renderTrainingLog();
      showTrainingUndo(snapshot);
      notice('已清空今天的训练记录，其他习惯数据保留。');
      return true;
    } catch (error) {notice(error.message, true); return false;}
  }
  installPageHeadingStructures();
  syncActiveDateLabel();
  installTodayQuickActions();
  installChatTaskOrder();
  installProfileMore();
  let editingPreferenceIndex = -1;
  const PREFERENCE_SOURCE_LABEL = {manual: '手动添加', chat: '来自问答', legacy: '旧记录'};
  renderPreferences();
  installPreferences();
  installDisclosureAnimation();
  installMealWindow();
  installRecordPanels();
  installTrendPanels();
  installProfileAutoRecalc();
  applyTrainingVisibility();
  installCardCollapse(); installTrainingAdvice(); installTrainingSheets(); installTodayAction(); installHabitChips(); installChatChips();
  /**
   * 今天页下半区（2026-11-24）：取消「今日记录 / 小习惯」分段——两段上下相接、一条发丝线分隔，
   * 记录在上、习惯在下，只有一个连续的开合动作可做（点餐次），不再有第二次切换。
   */
  setupCollapsibleSections(); installDietModule(); installHealthConnectControls(); installBodyDataControls(); installTodayMoreMenu(); restoreConsent(); installExternalConsent(); installExactAlarmControl();
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- The things that decide whether reminders and watch data actually work ----------------
  const PERMISSION_ITEMS = [
    {key: 'notifications', label: '通知权限', why: '没有它，到点的提醒不会出现。', action: '申请通知权限', required: true},
    {key: 'exactAlarm', label: '精确闹钟', why: '系统默认可把提醒推迟最多 1 小时；允许后按点送达。', action: '去系统允许', required: true},
    {key: 'battery', label: '后台限制', why: '系统读不到这个开关；点右侧去省电策略里选「无限制」即可。', action: '去设置', required: false},
    {key: 'health', label: '健康数据', why: '读取睡眠、步数、运动、热量与距离；不授权只影响手表数据。', action: '打开授权页', required: false}
  ];
  let permissionState = {notifications: null, exactAlarm: null, health: null, healthReason: ''};
  /** Reads all four states from the routes that already own them; a failure stays "unknown". */
  async function readPermissionState() {
    const next = {notifications: null, exactAlarm: null, health: null, healthReason: ''};
    // Each check is capped: a native route that stops answering must not freeze the checklist.
    try {const s = await withTimeout(api('/api/notification-permission'), 3000, 'perm.notifications'); next.notifications = s?.granted === true;} catch {}
    try {
      const p = await withTimeout(api('/api/push'), 3000, 'perm.push');
      next.exactAlarm = p?.canScheduleExact === true;
      next.battery = p?.batteryExempt === true;
      next.powerSaveMode = typeof p?.powerSaveMode === 'boolean' ? p.powerSaveMode : null;
      next.backgroundRestricted = typeof p?.backgroundRestricted === 'boolean' ? p.backgroundRestricted : null;
    } catch {}
    try {const h = await withTimeout(api('/api/health-connect/status'), 3000, 'perm.health'); next.health = h?.permissionsGranted === true; next.healthReason = h?.reason || '';} catch {}
    permissionState = next;
    console.info('[perm] checklist ready', JSON.stringify(next));
    return next;
  }
  /**
   * 只认明确可读的信号：通知、精确闹钟、健康数据。后台限制在 MIUI 上读不到，不做状态判定，
   * 只给一行引导 + 「去设置」，用户点开确认一次即可。
   */
  function permissionOk(item) {
    return item.key === 'battery' ? false : permissionState[item.key] === true;
  }
  function permissionRow(item, granted) {
    // 后台限制：不判状态、不打标签、永远给按钮，只做引导。
    if (item.key === 'battery') {
      return `<div class="check-row" role="listitem" data-check="battery"><div class="row-body">`
        + `<div class="row-head"><strong>${esc(item.label)}</strong></div>`
        + `<div class="row-meta"><span>${esc(item.why)}</span></div>`
        + `</div><div class="row-side"><button type="button" class="button subtle" data-check-fix="battery">${esc(item.action)}</button></div></div>`;
    }
    const state = granted === null ? 'unknown' : granted ? 'ok' : 'todo';
    const tag = granted === null ? '状态未知' : granted ? '已开启' : item.required ? '未开启' : '未授权';
    return `<div class="check-row ${state}" role="listitem" data-check="${item.key}"><div class="row-body">`
      + `<div class="row-head"><strong>${esc(item.label)}</strong><span class="row-tag ${state === 'ok' ? '' : 'subtle-tag'}">${esc(tag)}</span></div>`
      + (item.key === 'notifications' && granted === false
        ? `<div class="permission-denied">${empty('通知权限没有打开', '到系统设置 → 应用 → 轻衡 → 通知开启；否则到点提醒不会出现。', 'denied')}</div>`
        : `<div class="row-meta"><span>${esc(item.why)}</span></div>`)
      + (item.key === 'health' && !granted && permissionState.healthReason ? `<div class="row-meta"><span>${esc(permissionState.healthReason)}</span></div>` : '')
      + `</div><div class="row-side">${granted === true ? '' : `<button type="button" class="button subtle" data-check-fix="${item.key}">${esc(item.action)}</button>`}</div></div>`;
  }
  function renderPermissionChecklist() {
    const html = PERMISSION_ITEMS.map(item => permissionRow(item, permissionOk(item))).join('');
    for (const id of ['#ob-checks', '#data-checks']) {
      const node = $(id);
      if (node) node.innerHTML = html;
    }
    const required = PERMISSION_ITEMS.filter(item => item.required);
    const readyRequired = required.filter(item => permissionOk(item)).length;
    const tag = $('#perm-check-tag');
    if (tag) tag.textContent = readyRequired === required.length ? '提醒已就绪' : `${readyRequired}/${required.length} 项就绪`;
    // 开屏页仍需要一行状态说明；数据页不再放说明文字（用户要求删掉「已检查 …」）。
    const note = $('#ob-check-note');
    if (note) note.textContent = readyRequired === required.length
      ? '提醒已就绪；健康数据未授权只影响手表数据。'
      : `还差 ${required.length - readyRequired} 项必需权限。`;
  }
  /** 刷新后的一句话结论，按钮按下必须看得见变化。 */
  function permissionSummary() {
    const required = PERMISSION_ITEMS.filter(item => item.required);
    const ready = required.filter(item => permissionOk(item)).length;
    let text = `已刷新：${ready}/${required.length} 项必需权限就绪`;
    const missing = required.filter(item => !permissionOk(item)).map(item => item.label);
    if (missing.length) text += '；还差' + missing.join('、');
    return text;
  }
  async function refreshPermissionChecklist() {
    await readPermissionState();
    renderPermissionChecklist();
    return permissionState;
  }
  /** Starts the one system screen that decides whether a reminder can arrive on time. */
  async function openReliabilitySetting(what) {
    try {
      await api('/api/push-fix', {what});
      notice('已打开系统设置；允许后返回应用，状态会自动刷新。');
      return true;
    } catch (error) {
      notice(error.message || '这台设备没有这个设置页，请到系统设置 → 应用 → 轻衡 手动开启。', true);
      return false;
    }
  }
  async function fixPermission(key) {
    const item = PERMISSION_ITEMS.find(entry => entry.key === key);
    if (key === 'notifications') {
      const granted = await ensureNotificationPermission();
      notice(granted ? '通知权限已开启。' : '仍未获得通知权限：请到系统设置 → 应用 → 轻衡 → 通知开启。', !granted);
    } else if (key === 'exactAlarm' || key === 'battery') {
      await openReliabilitySetting(key === 'battery' ? 'battery' : 'exact');
    } else if (key === 'health') {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.requestHealthConnectPermissions === 'function') {
        notice('请在 Health Connect 中允许这五项读取；返回应用后会自动继续。');
        try {bridge.requestHealthConnectPermissions();} catch {notice('无法发起健康数据授权请求。', true);}
        await waitHealthResult(180000).catch(() => null);
      } else notice('健康数据授权需要已安装的 APK。', true);
    } else return;
    await refreshPermissionChecklist().catch(() => {});
    if (item) notice(`${item.label}：${permissionState[key] === true ? '已开启' : '仍未开启'}`, permissionState[key] !== true);
  }

  // ---- Backup reminder: JSON is the only authoritative store, so an uninstall loses everything ---
  let backupState = null;
  /** Records that an export just happened, then refreshes the panel. */
  async function markBackedUp() {
    try {
      const info = await api('/api/backup', {records: number(backupState?.records) ?? 0});
      backupState = info;
      renderBackupStatus();
    } catch { /* A failed bookkeeping write must not fail the export the user already got. */ }
  }
  function renderBackupStatus() {
    const tag = $('#backup-tag'), status = $('#backup-status'), info = backupState || {};
    if (tag) tag.textContent = info.due ? '建议备份' : '已备份';
    if (status) {
      const when = info.at ? new Date(info.at).toLocaleString('zh-CN') : '从未';
      status.innerHTML = `<span>上次导出：<b>${esc(when)}</b></span><span>当前记录：<b>${fmt(info.records, 0)}</b> 条</span>`
        + (info.reason ? `<span class="warn-text">${esc(info.reason)}</span>` : '');
    }
  }
  async function refreshBackupStatus() {
    const tag = $('#backup-tag'), status = $('#backup-status');
    try {
      backupState = await api('/api/backup');
    } catch (error) {
      if (tag) tag.textContent = '读取失败';
      if (status) status.textContent = error.message;
      return null;
    }
    const info = backupState || {};
    if (tag) tag.textContent = info.due ? '建议备份' : '已备份';
    if (status) {
      const when = info.at ? new Date(info.at).toLocaleString('zh-CN') : '从未';
      status.innerHTML = `<span>上次导出：<b>${esc(when)}</b></span><span>当前记录：<b>${fmt(info.records, 0)}</b> 条</span>`
        + (info.reason ? `<span class="warn-text">${esc(info.reason)}</span>` : '');
    }
    return info;
  }
  function maybeRemindBackup(info) {
    if (!info?.due) return;
    const key = `qingheng.backup-reminded.${localDate()}`;
    try {if (localStorage.getItem(key) === '1') return; localStorage.setItem(key, '1');} catch {}
    notice(`建议现在导出一次备份：${info.reason}。文件在手机本地，卸载应用会一起删除。`, true, {label: '去导出', run: () => openSubpage('data')});
  }

  function installExactAlarmControl() {
    const form = $('#push-form');
    if (!form || $('#exact-alarm-settings')) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'button subtle'; button.id = 'exact-alarm-settings'; button.textContent = '允许精确闹钟';
    form.insertBefore(button, $('#push-feedback'));
    button.addEventListener('click', () => {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.openExactAlarmSettings === 'function') bridge.openExactAlarmSettings();
      else notice('精确闹钟设置需要已安装的 APK。', true);
    });
  }
  let quickRecordSources = [];
  let quickRecordSelected = 0;
  let quickRecordOpener = null;
  let quickRecordType = 'snack';
  /** The meal type used to be a native <select>; inside the dialog layer WebView draws its popup
   *  behind the scrim, so only a stray cancel bar showed and the type could not be changed. Same
   *  fix as the source list: four in-dialog chips, 44px targets, aria-checked as the state. */
  function setQuickRecordType(type) {
    quickRecordType = QUICK_MEAL_TYPES.some(([value]) => value === type) ? type : 'snack';
    const row = $('#quick-record-type');
    if (!row) return;
    row.querySelectorAll('[data-meal-type]').forEach(node => {
      const on = node.dataset.mealType === quickRecordType;
      node.classList.toggle('is-selected', on);
      node.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  /**
   * 小习惯卡标题的「显示指标」（2026-11-22 第五轮）：主操作都回到卡内后取消 ⋯ 菜单，
   * 只把低频的指标选择留在小习惯卡上；换一天/复制一餐本来就是可见入口。
   */
  function installTodayMoreMenu() {
    const trigger = $('#habit-metrics');
    if (!trigger || trigger.dataset.wired === '1') return;
    trigger.dataset.wired = '1';
    trigger.addEventListener('click', async () => {
      const current = typeof todayMetrics === 'function' ? todayMetrics() : [];
      const defs = typeof TODAY_METRIC_DEFS !== 'undefined' ? TODAY_METRIC_DEFS : [];
      const picked = await openSheet({title: '显示的指标', options: defs.map(def => ({label: def.label, current: current.includes(def.key)}))});
      if (picked === null || picked === undefined) return;
      const key = defs[picked]?.key;
      if (!key) return;
      const next = current.includes(key) ? current.filter(item => item !== key) : [...current, key];
      saveTodayMetrics(next);
      render();
    });
  }
  function closeQuickRecord() {
    const root = $('#quick-record-dialog');
    if (!root || root.hidden) return;
    root.hidden = true;
    if (quickRecordOpener && typeof quickRecordOpener.focus === 'function') quickRecordOpener.focus();
    quickRecordOpener = null;
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- Motion layer ----------------------------------------------------------------------------
  // Numbers land, they do not perform. A value change eases from the number that was on screen to
  // the new one in 320ms, then stops being a moving number. Everything else in the app already
  // animates through styles.css tokens; this file only covers what CSS cannot: a text node whose
  // value is replaced by render code.
  //
  // Rules worth keeping:
  //  - never roll on first paint (— to 0 is not a transition, it is noise);
  //  - a reduced-motion user gets the final number immediately, never a shortened roll;
  //  - tabular figures, so the ring does not jitter while digits change width;
  //  - a render that lands mid-roll continues from what is on screen, and a watchdog guarantees the
  //    final number even if the vendored runtime misbehaves.
  function installCountRoll(root){
    const scope = root && root.querySelectorAll ? root : document;
    const nodes = Array.prototype.slice.call(scope.querySelectorAll('[data-count]'));
    if (!nodes.length) return;
    const lib = window.MotionLib && typeof window.MotionLib.animate === 'function' ? window.MotionLib : null;
    const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const easings = (t) => 1 - Math.pow(1 - t, 3);
    const read = (node) => {
      const text = (node.textContent || '').trim();
      if (!text || text === '—') return null;
      const value = Number(text.replace(/[^\d.\-]/g, ''));
      return Number.isFinite(value) ? value : null;
    };
    const format = (value) => Math.round(value).toLocaleString('zh-CN');

    nodes.forEach((node) => {
      // 重新调用时只挂新节点：训练概览每次渲染都会换掉自己的数字节点。
      if (node.dataset.countWired === '1') return;
      node.dataset.countWired = '1';
      let shown = read(node);       // 最后一次渲染写入的目标值
      let displayed = shown;        // 屏幕此刻的值（滚动途中会落后于目标）
      let writing = 0;              // 自己写入的次数，用来把外部渲染的写入摘出来
      let controls = null;
      let fallbackFrame = 0;
      let watchdog = 0;

      const paint = (value) => { displayed = value; writing += 1; node.textContent = format(value); };
      const stop = () => {
        if (controls) { try { controls.stop(); } catch (error) { /* 停不掉就等下一次写入覆盖 */ } controls = null; }
        if (fallbackFrame) { cancelAnimationFrame(fallbackFrame); fallbackFrame = 0; }
        if (watchdog) { clearTimeout(watchdog); watchdog = 0; }
      };
      const settle = (target) => { stop(); shown = target; paint(target); };
      const frameLoop = (from, to) => {
        const started = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - started) / 320);
          paint(from + (to - from) * easings(t));
          if (t < 1) { fallbackFrame = requestAnimationFrame(tick); return; }
          fallbackFrame = 0;
          settle(to);
        };
        fallbackFrame = requestAnimationFrame(tick);
      };

      const roll = (from, to) => {
        shown = to;
        if (reduced()) { settle(to); return; }
        stop();
        if (lib) {
          const state = { value: from };
          try {
            controls = lib.animate(state, { value: to }, {
              duration: 0.32,
              easing: easings,
              onUpdate: () => paint(state.value),
            });
            if (controls && typeof controls.then === 'function') {
              controls.then(() => settle(to)).catch(() => settle(to));
            }
            watchdog = setTimeout(() => { if (shown === to && displayed !== to) settle(to); }, 420);
            return;
          } catch (error) {
            controls = null;
          }
        }
        frameLoop(from, to);
      };

      new MutationObserver(() => {
        if (writing > 0) { writing -= 1; return; }
        const next = read(node);
        if (next === null) { stop(); shown = null; displayed = null; return; }
        if (shown === null) { shown = next; displayed = next; return; }
        if (next === shown) return;
        roll(displayed === null ? next : displayed, next);
      }).observe(node, { childList: true, characterData: true, subtree: true });
    });
  }
  installCountRoll(document);

  // ---- Card entrance ---------------------------------------------------------------------------
  // 首帧不表演：切到某个 tab 时才让这个 tab 的卡片按真实顺序依次归位 6px。
  // 之所以交给 motion.min.js 而不是 nth-child 的 CSS：错帧跟着 .card 的实际顺序走，卡片外面再包一层
  // 或中间插一个空态块都不会错位；快速连点 tab 时每次切换都是独立的一次入场，不会叠加。
  (function installViewStagger(){
    const lib = window.MotionLib && typeof window.MotionLib.animate === 'function' ? window.MotionLib : null;
    if (!lib) return;
    const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const entrance = (t) => 1 - Math.pow(1 - t, 3);
    const stagger = (view) => {
      const cards = Array.prototype.slice.call(view.children)
        .filter((child) => child.classList && child.classList.contains('card'))
        .slice(0, 5);
      cards.forEach((card, index) => {
        try {
          lib.animate(card, { opacity: [0, 1], y: [6, 0] }, {
            duration: 0.26,
            delay: index * 0.028,
            easing: entrance,
          });
        } catch (error) {
          // 入场失败就让它静止：不动是可接受的降级，卡在半透明不可接受。
          card.style.opacity = '';
          card.style.transform = '';
        }
      });
    };
    const views = Array.prototype.slice.call(document.querySelectorAll('.view'));
    views.forEach((view) => {
      // 首屏已显示的页面记一笔，之后切回来才做入场。
      if (!view.hidden) view.dataset.motionSeen = '1';
      new MutationObserver(() => {
        if (view.hidden || reduced()) return;
        if (view.dataset.motionSeen !== '1') { view.dataset.motionSeen = '1'; return; }
        stagger(view);
      }).observe(view, { attributes: true, attributeFilter: ['hidden'] });
    });
  })();
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- 左右滑动切换 tab ------------------------------------------------------------------------
  // 一屏一次滑动只换一格，方向和 TAB_ORDER 一致：手指向左 = 下一屏，向右 = 上一屏，到头不回绕。
  // 不跟手：跟手要常驻 transform 与滚动锁，和内置滚动、下拉刷新、输入焦点抢手势；判定放在松手时，
  // 复用 switchTab 已有的 from-left/from-right 滑入，手感一致且不新增一套位移。
  (function installTabSwipe(){
    // 2026-11-22 暂时关闭：横向调节（步数/饮水轨道）与整屏左右滑动抢手势，先停掉整屏切换。
    // 恢复时把下面这行改成 true 即可——判断逻辑一行没删，测试也仍在盯着它。
    const SWIPE_NAV_ENABLED = false;
    if (!SWIPE_NAV_ENABLED) return;
    const SWIPE_X = 56;        // 小于这个位移算点击，不算滑动
    const SWIPE_MS = 600;      // 慢慢拖过去不算一次切换
    const SWIPE_RATIO = 1.6;   // 斜着划以纵向滚动为准
    let start = null;
    const blocked = (target) => !!(target && target.closest && target.closest(
      'input,textarea,select,[contenteditable="true"],.app-dialog,.sheet-panel,.pref-chips,.chips,.segmented,.table-wrap,#chat-chips,.chat-composer,.habit-row,.dial-face,[data-swipe-ignore]'));
    const currentTab = () => document.querySelector('[data-tab][aria-current="page"]')?.dataset.tab || 'today';
    document.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) { start = null; return; }
      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY, at: performance.now(), ignore: blocked(event.target) };
    }, { passive: true });
    document.addEventListener('touchend', (event) => {
      const from = start; start = null;
      if (!from || from.ignore || event.changedTouches.length !== 1) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - from.x;
      const dy = touch.clientY - from.y;
      if (performance.now() - from.at > SWIPE_MS) return;
      if (Math.abs(dx) < SWIPE_X) return;
      if (Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return;
      // 「我的」的二层页是叠加态，滑走会把没保存的编辑留在背后，先不切。
      if (document.getElementById('profile-hub')?.hidden) return;
      const index = TAB_ORDER.indexOf(currentTab());
      const next = TAB_ORDER[index + (dx < 0 ? 1 : -1)];
      if (!next) return;
      switchTab(next, true);
    }, { passive: true });
    document.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  })();
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // ---- AI 问答与智能教练（80-89 专属层，2026-11-27 起）----------------------------------------
  // 本片段收口问答页的外围接线与对外契约。控制流（sendChat / renderChat / askAiPlan）仍在
  // 10-rich-answer 与 70-rest 里，按 Phase 2b/2c 分步迁入；迁移期间全局函数名保持不变。

  // 问答页分段控制器（原 72-chat-panels.fragment.js，2026-11-27 合并到此）。
  /* 问答页分段：问答 / 训练建议（2026-11-17：今日训练建议从今天页迁到问答页）。
     面板显隐沿用记录页的 .record-panel[hidden] 约定，选择记在 localStorage。 */
  (function () {
    const KEY = 'qingheng.chatPanel';
    const panels = () => [...document.querySelectorAll('#view-chat [data-chat-panel].record-panel')];
    const buttons = () => [...document.querySelectorAll('#chat-tabs [data-chat-panel]')];
    const HINTS = {
      chat: '',
      training: '建议动作确认后才会加入今天。'
    };
    function apply(panel) {
      const want = panel === 'training' ? 'training' : 'chat';
      for (const node of panels()) node.hidden = node.dataset.chatPanel !== want;
      const hint = document.querySelector('#chat-mode-hint');
      if (hint) {hint.textContent = HINTS[want] || ''; hint.hidden = !hint.textContent;}
      for (const button of buttons()) {
        const on = button.dataset.chatPanel === want;
        button.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
      }
    }
    function installChatPanels() {
      const bar = document.querySelector('#chat-tabs');
      if (!bar || bar.dataset.wired === '1') return;
      bar.dataset.wired = '1';
      let saved = 'chat';
      try { saved = localStorage.getItem(KEY) || 'chat'; } catch (error) { saved = 'chat'; }
      apply(saved);
      bar.addEventListener('click', event => {
        const button = event.target.closest('[data-chat-panel]');
        if (!button) return;
        const panel = button.dataset.chatPanel;
        apply(panel);
        try { localStorage.setItem(KEY, panel); } catch (error) { /* 隐私模式写不进去就算了 */ }
        if (panel === 'training' && typeof renderTrainingInsights === 'function') renderTrainingInsights();
      });
    }
    if (typeof window !== 'undefined') window.installChatPanels = installChatPanels;
    installChatPanels();
  })();

  async function showContextPreview(kind, node, date) {
    if (!node) return;
    if (!window.QinghengAdapter.hasNative()) {node.textContent = '浏览器演示不发送数据到外部模型，因此这里没有可预览的内容。'; return;}
    if (node.dataset.loaded === date) return;
    node.textContent = '正在整理本次将发送的数据…';
    try {
      const payload = {date, kind};
      payload.preferences = readPreferences();
      const data = await api('/api/context-preview', payload);
      node.textContent = `【系统提示词】\n${data?.system || ''}\n\n【本次数据】\n${JSON.stringify(data?.user ?? null, null, 2)}`;
      node.dataset.loaded = date;
    } catch (error) {node.textContent = error.message;}
  }

  function installContextPreview(panelId, nodeId, kind) {
    const panel = $('#' + panelId);
    if (!panel) return;
    panel.addEventListener('toggle', () => {if (panel.open) showContextPreview(kind, $('#' + nodeId), activeDate).catch(() => {});});
  }

  function installChatFocusReveal() {
    const box = $('#chat-question'), bar = $('.chat-composer'), trainingInput = $('#training-advice-input');
    if (!box || !bar || bar.dataset.wired) return;
    bar.dataset.wired = '1';
    box.addEventListener('focus', () => setTimeout(() => {
      if (bar.isConnected) uiScrollIntoView(bar, {block: 'nearest'});
    }, 320));
    if (trainingInput) trainingInput.addEventListener('focus', () => {
      const submit = trainingInput.closest('form')?.querySelector('button[type="submit"]');
      if (submit) setTimeout(() => uiScrollIntoView(submit, {block: 'nearest'}), 320);
    });
  }

  function installChatDayFilter() {
    const toggle = $('#chat-day-toggle'), input = $('#chat-day-input');
    if (!toggle || toggle.dataset.wired) return;
    toggle.dataset.wired = '1';
    toggle.addEventListener('click', () => {
      if (!input) return;
      if (typeof input.showPicker === 'function') { try { input.showPicker(); return; } catch {} }
      input.focus(); input.click();
    });
    input?.addEventListener('change', () => {
      const value = /^\d{4}-\d{2}-\d{2}$/.test(input.value) ? input.value : '';
      if (value) setChatDayFilter(value);
      input.value = '';
    });
    $('#chat-day-prev')?.addEventListener('click', () => stepChatDay(-1));
    $('#chat-day-next')?.addEventListener('click', () => stepChatDay(1));
  }

  function installChatTaskOrder() {
    const card = $('#view-chat')?.querySelector('article.card');
    const question = $('#chat-question')?.closest('label');
    const chips = $('#chat-chips');
    const draft = $('#chat-training-draft');
    if (!card || !question || !chips) return;
    question.after(chips);
    if (draft) chips.after(draft);
    const training = $('#training-advice');
    if (training && !$('#training-context-fold', training)) {
      const order = $('#training-advice-order'), insights = $('#training-advice-insights');
      const fold = document.createElement('details');
      fold.className = 'training-context-fold';
      fold.id = 'training-context-fold';
      fold.innerHTML = '<summary><span>今日训练 · 计划与提醒</span></summary><div class="training-context-body"></div>';
      const body = $('.training-context-body', fold);
      if (order) body.append(order);
      if (insights) body.append(insights);
      const heading = training.querySelector('.card-heading');
      if (heading) heading.after(fold); else training.prepend(fold);
    }
  }

  function installChatChips() {
    const row = $('#chat-chips'), box = $('#chat-question');
    if (!row || !box) return;
    const presets = ['我今天蛋白够吗？', '今天训练日该怎么吃？', '本周体重趋势怎么样？'];
    row.innerHTML = presets.map((text, index) => `<button type="button" class="button subtle" data-chat-chip="${index}">${esc(text)}</button>`).join("");
    row.scrollLeft = 0;
    row.addEventListener('click', event => {
      const button = event.target.closest('[data-chat-chip]');
      if (!button) return;
      box.value = presets[Number(button.dataset.chatChip)] || '';
      box.focus();
    });
  }

  (function(){
    const box=$('#chat-web'), toggle=$('#chat-web-toggle');
    if(!box) return;
    const paint=()=>{ if(toggle) toggle.setAttribute('aria-pressed', box.checked ? 'true' : 'false'); };
    try{const saved=localStorage.getItem(CHAT_WEB_KEY);if(saved!==null)box.checked=saved==='1';}catch{}
    paint();
    if(toggle) toggle.addEventListener('click',()=>{box.checked=!box.checked;paint();try{localStorage.setItem(CHAT_WEB_KEY,box.checked?'1':'0');}catch{}if (typeof schedulePrefsSync === 'function') schedulePrefsSync({chatWeb: box.checked});});
    box.addEventListener('change',()=>{paint();try{localStorage.setItem(CHAT_WEB_KEY,box.checked?'1':'0');}catch{}
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({chatWeb: box.checked});
    });
  })();

  // ---- 问答控制流（Phase 2b 从 10-rich-answer 迁入，2026-11-27）--------------------------------
  // 流式控制、历史渲染/分页/按天/收藏、拍照压缩与原生回填桥、sendChat 主流程。
  // 10-rich-answer 只保留富文本渲染与流式气泡骨架。
  /**
   * 把流式回答写进任意容器（今天页的训练建议卡也要有「正在思考」这一段）。
   * 返回 /api/chat/stream 的最终 data；不支持流式时抛错，交给调用方退回一次性接口。
   */
  async function streamInto(container, payload, placeholder = '模型正在思考…', view = null) {
    if (!container) throw new Error('缺少输出位置');
    if (!window.QinghengAdapter?.hasNative?.() || !navigator.onLine) throw new Error('当前环境不支持流式输出');
    container.hidden = false;
    container.innerHTML = '<div class="stream-think" hidden></div><span class="stream-text"></span><span class="stream-caret" aria-hidden="true">▍</span>';
    const think = $('.stream-think', container), text = $('.stream-text', container), caret = $('.stream-caret', container);
    text.textContent = placeholder;
    let thinking = '', buffer = '', pending = '', frame = 0, started = false;
    const flush = () => {frame = 0; if (text) text.textContent = pending; if (caret) caret.hidden = false;};
    window.QinghengStream = {
      onThink: chunk => {
        if (started || !chunk || !think) return;
        thinking += chunk;
        think.hidden = false;
        think.textContent = thinking.length > 600 ? '…' + thinking.slice(-600) : thinking;
      },
      onDelta: chunk => {
        if (!chunk) return;
        if (!started) {
          started = true;
          if (think) {
            think.hidden = !thinking;
            if (thinking) {think.textContent = `已思考 ${thinking.length} 字（点击展开）`; think.classList.add('is-summary');}
          }
        }
        buffer += chunk; pending = view ? String(view(buffer) ?? '') : buffer;
        if (!frame) frame = nextFrame(flush);
      },
    };
    try {
      return await api('/api/chat/stream', payload);
    } finally {
      window.QinghengStream = null;
      if (frame) cancelFrame(frame);
      if (caret) caret.remove();
    }
  }
  /** Streams the answer through the adapter; throws when streaming is unavailable so the caller can fall back. */
  async function streamChat(payload) {
    if (!window.QinghengAdapter?.hasNative?.() || !navigator.onLine) throw new Error('当前环境不支持流式输出');
    const box = beginChatStream(payload.question, Boolean(payload.image), payload.date);
    if (!box) throw new Error('问答记录区域不可用，请重新打开页面后重试。');
    window.QinghengStream = {onDelta: text => pushChatStream(box, text), onThink: text => pushChatThinking(box, text)};
    try {
      const data = await api('/api/chat/stream', payload);
      finishChatStream(box, data?.reply);
      return {data, box};
    } catch (error) {
      // Keep the partial bubble alive: the caller either replaces it with the buffered answer
      // or turns it into a history row so a mid-stream error never erases what the user already read.
      const wrapped = error instanceof Error ? error : new Error(String(error || '回答失败'));
      wrapped.streamBox = box;
      throw wrapped;
    } finally {
      window.QinghengStream = null;
    }
  }
  /** Citations for a saved answer: real https links only, collapsed by default. */
  function citationBlock(row) {
    const sources = Array.isArray(row && row.sources) ? row.sources.filter(item => item && typeof item.url === 'string' && /^https:\/\//.test(item.url)) : [];
    if (!sources.length) return '';
    const items = sources.map((item, index) => `<li><a href="${esc(item.url)}" target="_blank" rel="noreferrer">[${index + 1}] ${esc(String(item.title || item.url).slice(0, 90))}</a></li>`).join('');
    return `<details class="row-sources"><summary>来源 ${sources.length} 条</summary><ol>${items}</ol></details>`;
  }
  /** Evidence is a snapshot of local records, never numbers guessed from the model's prose. */
  function insightEvidenceSnapshot() {
    const out = [];
    try {
      const meals = (state.meals || []).filter(meal => meal && meal.date === activeDate);
      const totals = typeof totalsFor === 'function' ? totalsFor(meals) : null;
      const profile = typeof effectiveProfileForDate === 'function' ? effectiveProfileForDate(activeDate) : null;
      const proteinNow = totals ? number(totals.protein) : null;
      const proteinMin = profile ? number(profile.proteinMin) : null;
      const habit = (state.habits || []).find(row => row && row.date === activeDate);
      const trained = !!(habit && Array.isArray(habit.exercises) && habit.exercises.length);
      if (proteinNow !== null && proteinMin !== null) {
        out.push(`蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)}/${fmt(proteinMin, 0)} g`);
        if (proteinNow < proteinMin) out.push(`差 ${fmt(proteinMin - proteinNow, 0)} g`);
      }
      out.push(trained ? '训练日' : (meals.length ? '尚未训练' : '今天未记录饮食'));
      if (meals.length) out.push(`已记 ${meals.length} 餐`);
    } catch {}
    return [...new Set(out)].slice(0, 3);
  }
  function trainingEvidenceSnapshot() {
    try {
      const rows = (state.habits || []).find(row => row && row.date === activeDate);
      const exercises = rows && Array.isArray(rows.exercises) ? rows.exercises.filter(item => item && item.name) : [];
      return [activeDate === localDate() ? '今天' : activeDate, exercises.length ? `已记录 ${exercises.length} 个动作` : '尚未记录训练'];
    } catch { return []; }
  }
  /** Training instructions should scan like a workout card: exercise names and set/rep doses stand out. */
  function emphasizeTrainingText(text) {
    const base = String(text || '').replace(/\*\*/g, '');
    let out = base.replace(/(\d{1,2}(?:\s*[~～\-–—至]\s*\d{1,2})?\s*(?:组\s*)?[×xX*]\s*\d{1,3}(?:\s*[~～\-–—至]\s*\d{1,3})?\s*次?)/g, '**$1**');
    const names = parseExercisesFromText(base).map(item => item.name).filter(Boolean).sort((a, b) => b.length - a.length);
    for (const name of names) out = out.split(name).join(`**${name}**`);
    return out;
  }
  /** Unified evidence boundary for both Q&A and training cards; only local, never claims completeness. */
  function insightConfidenceSnapshot(training) {
    const missing = [];
    try {
      if (!training) {
        const meals = (state.meals || []).filter(row => row && row.date === activeDate);
        if (!meals.length) missing.push('餐食未记录');
        const profile = typeof effectiveProfileForDate === 'function' ? effectiveProfileForDate(activeDate) : null;
        if (!profile || number(profile.proteinMin) === null) missing.push('蛋白目标未测算');
      }
      const habit = (state.habits || []).find(row => row && row.date === activeDate);
      if (!habit || number(habit.sleep) === null) missing.push('睡眠未记录');
    } catch {}
    const unique = [...new Set(missing)].slice(0, 3);
    return {level: unique.length >= 2 ? 'low' : unique.length === 1 ? 'partial' : 'high', missing: unique};
  }
  function insightGapSnapshot(training) {
    return insightConfidenceSnapshot(training).missing;
  }
  function insightLabelFor(answer) {
    const text = String(answer || '');
    if (/建议|可以|不妨|试试/.test(text)) return '建议';
    if (/注意|警惕|提醒|风险/.test(text)) return '提醒';
    return '观察';
  }
  function insightTodayAction() {
    try {
      const agenda = typeof todayActionItems === 'function' ? todayActionItems() : [];
      const model = todayFocusModel({
        agenda,
        trained: false,
        hasFood: (state.meals || []).some(meal => meal && meal.date === activeDate),
        trainingEnabled: typeof trainingEnabled === 'function' ? trainingEnabled() : false,
        today: activeDate === localDate()
      });
      return FOCUS_ACTIONS[model.primaryKey] || FOCUS_ACTIONS.meal;
    } catch { return FOCUS_ACTIONS.meal; }
  }
  /**
   * One shared answer presentation. `long` keeps the existing clamped-answer toggle contract.
   */
  function insightCardHtml(options = {}) {
    const raw = String(options.answer || '');
    const label = options.label || insightLabelFor(raw);
    const model = answerInsightModel(raw, label);
    const displayRaw = options.training ? emphasizeTrainingText(raw) : raw;
    const evidence = Array.isArray(options.evidence) ? options.evidence : (options.training ? trainingEvidenceSnapshot() : insightEvidenceSnapshot());
    const gaps = insightGapSnapshot(options.training === true);
    const confidence = insightConfidenceSnapshot(options.training === true).level;
    const action = options.action || insightTodayAction();
    const actionHtml = options.hideAction ? '' : (action ? `<button type="button" class="insight-action" data-insight-target="${esc(action.target)}">${uiIcon(action.icon)}<span>${esc(action.label)}</span></button>` : '');
    const long = options.long === true;
    const expanded = options.expanded === true;
    const remaining = raw.trim() !== model.conclusion && raw.trim().replace(/\s+/g, ' ') !== model.conclusion;
    const fullByDefault = options.fullByDefault === true;
    const full = fullByDefault
      ? `<div class="answer insight-full-answer">${answerHtml(displayRaw)}</div>`
      : long
      ? `<div class="answer insight-full-answer${expanded ? '' : ' is-clamped'}">${answerHtml(displayRaw)}</div><button type="button" class="row-toggle-inline" data-chat-toggle="${esc(options.id || '')}" aria-expanded="${expanded ? 'true' : 'false'}">${expanded ? '收起' : '展开全文'}</button>`
      : remaining ? `<details class="insight-more"><summary>查看完整回答</summary><div class="answer insight-full-answer">${answerHtml(displayRaw)}</div></details>` : '';
    return `<article class="insight-card" data-insight-card data-confidence="${esc(confidence)}"><header class="insight-head"><span class="insight-label">${uiIcon('insight')}${esc(label)}</span><span class="insight-snapshot">本机快照 · ${esc(activeDate)}</span></header>`
      + (fullByDefault ? '' : `<p class="insight-conclusion">${esc(model.conclusion)}</p>`)
      + `${evidence.length ? `<div class="insight-evidence" aria-label="依据">${evidence.map(item => `<span class="insight-evidence-tag">${esc(item)}</span>`).join('')}</div>` : ''}`
      + full
      + `<footer class="insight-foot">${actionHtml}${options.extraFoot || ''}${gaps.length ? `<span class="insight-gap" data-confidence="${esc(confidence)}">数据缺口：${esc(gaps.join('、'))}</span>` : ''}<span class="insight-source">${uiIcon('evidence')}外部模型生成 · 依据以上本机记录</span></footer>`
      + `</article>${options.after || ''}`;
  }
  /** Rows the user marked as unhelpful; mirrored into /api/prefs so a new phone keeps them. */
  const unhelpfulChats = (() => {
    try {const saved = JSON.parse(localStorage.getItem(CHAT_UNHELPFUL_KEY) || '[]'); return new Set(Array.isArray(saved) ? saved.map(String) : []);} catch {return new Set();}
  })();
  function markUnhelpful(id) {
    if (!id) return;
    unhelpfulChats.add(id);
    try {localStorage.setItem(CHAT_UNHELPFUL_KEY, JSON.stringify([...unhelpfulChats]));} catch {}
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({unhelpfulChats: [...unhelpfulChats]});
    renderChat();
  }
  /** Refills the question box and, when consent is already given, asks again. */
  async function regenerateChat(id) {
    const row = (state.chats || []).find(item => String(item && item.id) === String(id));
    if (!row) {notice('找不到这条记录，可能已被清除。', true); return;}
    const box = $('#chat-question');
    if (box) {box.value = String(row.question || ''); box.focus();}
    window.scrollTo({top: 0, behavior: uiScrollBehavior()});
    if (typeof externalConsent === 'function' && externalConsent()) {await sendChat();}
    else notice('问题已填回输入框；到「我的 → 数据与关于」开启外部模型授权后点「提问」即可重新生成。');
  }
  let chatQuery = "";
  /** 按日期分组，组内保持倒序（最新在前）。 */
  function groupChatsByDate(rows) {
    const groups = [];
    for (const row of rows) {
      const date = String(row.date || "未标注日期");
      let group = groups.find(item => item.date === date);
      if (!group) { group = {date, rows: []}; groups.push(group); }
      group.rows.push(row);
    }
    return groups;
  }
  function chatMatches(row, query) {
    if (!query) return true;
    const hay = (String(row.question || "") + " " + String(row.answer || "")).toLowerCase();
    return hay.includes(query.toLowerCase());
  }
  /** 问答记录分页：默认只渲染最新 30 条，历史长了也不卡。 */
  let chatShownCount = 30;
  const CHAT_PAGE_SIZE = 30;
  let streamExpandedAnswer = null;
  function resetChatPaging() { chatShownCount = CHAT_PAGE_SIZE; }
  function showEarlierChats() { chatShownCount += CHAT_PAGE_SIZE; renderChat(); }
  // ---- 按天查看 ------------------------------------------------------------------------------
  // 历史越长，"更早的记录"越像抽奖。日期 chip 直接筛出某一天，两侧箭头只在有记录的日期之间走，
  // 到最新一天再按一次就回到全部——翻页和按天查询是同一个动作。
  let chatDayFilter = '';
  function chatRowsInScope() {
    const chats = Array.isArray(state.chats) ? state.chats : [];
    const base = favoriteOnlyChats ? chats.filter(row => row.favorite === true) : chats;
    return base.filter(row => chatMatches(row, chatQuery));
  }
  /** 有记录的日期，从新到旧；箭头按这个列表走，不会停在空白的一天。 */
  function chatDates() {
    const dates = [];
    for (const row of chatRowsInScope()) {
      const date = String(row.date || '');
      if (date && !dates.includes(date)) dates.push(date);
    }
    return dates.sort((a, b) => b.localeCompare(a));
  }
  function setChatDayFilter(date) {chatDayFilter = date || ''; resetChatPaging(); renderChat();}
  /** dir=-1 更早，dir=1 更晚。dates 是「从新到旧」，所以更早 = 索引 +1。 */
  function stepChatDay(dir) {
    const dates = chatDates();
    if (!dates.length) return;
    if (!chatDayFilter) { if (dir < 0) setChatDayFilter(dates[0]); return; }
    const index = dates.indexOf(chatDayFilter);
    if (index < 0) {setChatDayFilter(''); return;}
    const target = index - dir;
    if (target < 0) {setChatDayFilter(''); return;}
    setChatDayFilter(dates[Math.min(target, dates.length - 1)]);
  }
  function renderChatDayBar() {
    const toggle = $('#chat-day-toggle'), prev = $('#chat-day-prev'), next = $('#chat-day-next');
    if (!toggle) return;
    const dates = chatDates();
    const index = chatDayFilter ? dates.indexOf(chatDayFilter) : -1;
    toggle.textContent = chatDayFilter ? chatDayFilter.slice(5) : '全部日期';
    toggle.setAttribute('aria-pressed', chatDayFilter ? 'true' : 'false');
    toggle.setAttribute('aria-label', chatDayFilter ? `正在看 ${chatDayFilter}，点开换一天` : '按天查看问答记录');
    if (prev) prev.disabled = !dates.length || (index === dates.length - 1);
    // 「全部日期」已经在最新一端，再往后没有更晚的了。
    if (next) next.disabled = !dates.length || index < 0;
  }
  function adoptStreamChatRow(stream, row) {
    const live = stream?.box;
    if (!live || !row) return false;
    const id = String(row.id ?? ''), question = String(row.question || ''), answerText = String(row.answer || '');
    live.className = 'meal-row list-row';
    live.setAttribute('data-long-press', `chat:${id}`);
    const head = $('.row-head', live), title = $('strong', live), answer = $('.stream-answer', live);
    if (!head || !title || !answer) return false;
    title.textContent = question;
    Array.from(head.querySelectorAll('.row-tag,.fav-badge')).forEach(tag => tag.remove());
    const addTag = text => {const tag = document.createElement('span'); tag.className = 'row-tag'; tag.textContent = text; head.appendChild(tag);};
    if (question.includes('含照片')) addTag('含照片');
    if (/联网检索|参考来源|来源（联网/.test(answerText)) addTag('联网检索');
    if (row.favorite === true) {
      const badge = document.createElement('span'); badge.className = 'fav-badge'; badge.setAttribute('aria-label', '已收藏');
      const icon = document.createElement('span'); icon.className = 'inline-icon'; icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = SVG_ICONS['icon-bookmark.svg']; badge.appendChild(icon); head.appendChild(badge);
    }
    answer.className = 'answer';
    for (const selector of ['.stream-think','.stream-status','.stream-caret']) {
      const child = $(selector, answer); if (child?.parentNode) child.parentNode.removeChild(child);
    }
    if (answerText.length > 140) {
      const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'row-toggle-inline';
      toggle.dataset.chatToggle = id; toggle.setAttribute('aria-expanded', 'true'); toggle.textContent = '收起';
      answer.parentNode.insertBefore(toggle, answer.nextSibling);
      expandedChats.add(id);
    }
    const sources = citationBlock(row);
    if (sources) {
      const holder = document.createElement('div'); holder.innerHTML = sources;
      while (holder.firstChild) answer.parentNode.appendChild(holder.firstChild);
    }
    stream.adopted = true;
    return true;
  }
  function renderChat() {
    const log = $('#chat-log');
    const shown = chatRowsInScope();
    const dayRows = chatDayFilter ? shown.filter(row => String(row.date || '') === chatDayFilter) : shown;
    // No inline delete here: a long press opens copy / select / favourite / delete instead, so the
    // row keeps its width for the question, its tags, the date and a readable answer preview.
    const ordered = [...dayRows].reverse();
    const visible = ordered.slice(0, chatShownCount);
    const earlier = ordered.length - visible.length;
    const groups = groupChatsByDate(visible);
    const moreButton = earlier > 0
      ? `<button type="button" class="button subtle full-width" data-chat-more>更早的记录（还有 ${earlier} 条）</button>`
      : '';
    if (log) log.innerHTML = shown.length ? groups.map(group => "<p class=\"chat-day\">" + esc(group.date) + "<span>" + group.rows.length + " 条</span></p>" + group.rows.map(row => {
      // An answer that is nothing but JSON nulls ("nullnull…") is not an answer: say what happened
      // instead of showing the raw text, even if the stored record was never repaired.
      const raw = String(row.answer || '');
      const answer = /^(?:[\s\u200b-\u200f\u2060\ufeff]*null){3,}/i.test(raw)
        ? '这次回答没有正确返回（模型只输出了思考过程）。请重新提问；反复出现请换一个非推理模型。'
        : raw;
      if (streamExpandedAnswer && row.question === streamExpandedAnswer.question && answer === streamExpandedAnswer.answer) {
        streamExpandedAnswer.row = row;
        return '<div class="stream-slot" aria-hidden="true"></div>';
      }
      const id = String(row.id ?? '');
      const expanded = expandedChats.has(id);
      const long = answer.length > 140;
      const tags = []
        .concat(String(row.question || '').includes('含照片') ? ['含照片'] : [])
        .concat(/联网检索|参考来源|来源（联网/.test(answer) ? ['联网检索'] : [])
        .concat(row.source === 'api' ? [] : [])
        .join('');
      // 日期只在分组标题出现一次；行内不再重复。操作收进长按菜单，行里只留「展开全文」这个
      // 读的动作，所以一屏能多看一条记录。
        const modeTag = row.focus === 'training'
          ? '<span class="row-tag chat-mode-tag is-training">训练教练</span>'
          : '<span class="row-tag chat-mode-tag">问记录 · 饮食</span>';
      return `<div class="meal-row list-row" role="listitem" data-long-press="chat:${esc(id)}"><div class="row-body">`
        + `<div class="row-head"><strong>${esc(row.question || '')}</strong>`
        + modeTag
        + `${row.favorite === true ? `<span class="fav-badge" aria-label="已收藏"><span class="inline-icon" aria-hidden="true">${SVG_ICONS['icon-bookmark.svg']}</span></span>` : ''}`
        + `${tags ? `<span class="row-tag">${esc(tags)}</span>` : ''}`
        + `</div>`
        + insightCardHtml({id, answer, expanded, long, label: row.focus === 'training' ? '训练教练' : undefined, training: row.focus === 'training', fullByDefault: row.focus === 'training', after: (row.focus === 'training' && Array.isArray(row.trainingActions) && row.trainingActions.length ? trainingActionsHtml(row.trainingActions, {source: 'json'}) : '') + citationBlock(row)})
        + `</div></div>`;
    }).join("")).join("") + moreButton : empty(chatQuery ? "没有匹配「" + chatQuery + "」的记录。" : (favoriteOnlyChats ? "还没有收藏的问答记录。长按一条记录即可收藏。" : (chatDayFilter ? chatDayFilter + " 没有问答记录。" : "还没有问答记录。有疑问时，问一句。")));
    if (log && streamExpandedAnswer?.row) {
      const slot = $('.stream-slot', log);
      if (slot && adoptStreamChatRow(streamExpandedAnswer.box, streamExpandedAnswer.row)) slot.replaceWith(streamExpandedAnswer.box.box);
      streamExpandedAnswer = null;
    }
    renderChatDayBar();
    const node = $('#chat-mode');
    if (node) {
      const base = state.settings.apiConfigured === true
        ? '已配置模型：外发开关与授权在「我的 → 数据与关于」；问题与部分健康数据会发给该服务商，按 token 计费。'
        : '尚未配置 API Key：请先到「我的 → AI 模型与密钥」保存密钥；本地记录功能不受影响。';
      node.textContent = base;
    }
  }
  /** Fills the "上次训练建议" row; stays hidden until a training question has been answered. */
  function renderLastChat() {
    const open = $('#last-chat-open');
    if (!open) return;
    const last = readLastTrainingAdvice();
    open.hidden = !last;
    if (!last) return;
    const question = $('#last-chat-question'), preview = $('#last-chat-preview');
    if (question) question.textContent = String(last.question || '（未记录问题）').slice(0, 42);
    if (preview) {
      const text = String(last.answer || '').replace(/\s+/g, ' ').trim();
      preview.textContent = text ? text.slice(0, 48) : '点开看上次训练建议的完整回答';
    }
  }
  $('#last-chat-open')?.addEventListener('click', () => {
    const last = readLastTrainingAdvice();
    const box = $('#training-advice-answer');
    if (!last || !box) return;
    box.hidden = false;
    box.innerHTML = answerHtml(last.answer) + (Array.isArray(last.actions) && last.actions.length ? trainingActionsHtml(last.actions, {source: last.structuredSource || 'json'}) : '');
    uiScrollIntoView(box, {block: 'start'});
  });
  let chatImage = null, chatImageVersion = 0, chatImageBusy = false;
  let adviceImage = null, adviceImageVersion = 0, adviceImageBusy = false, advicePhotoMeta = photoMeta(null);
  function clearChatImage() {lastCaptureId='';chatPhotoMeta=photoMeta(null);chatImageVersion++;chatImage=null;chatImageBusy=false;$('#chat-image').value='';$('#chat-gallery').value='';$('#chat-image-preview').hidden=true;$('#chat-image-view').removeAttribute('src');}
  function clearAdviceImage() {adviceImageVersion++;adviceImage=null;adviceImageBusy=false;advicePhotoMeta=photoMeta(null);for(const id of ['#advice-image','#advice-gallery']){const node=$(id);if(node)node.value='';}$('#advice-image-preview').hidden=true;$('#advice-image-view')?.removeAttribute('src');}
  $('#chat-image').addEventListener('change', async event => {
    const file = event.target.files[0], message = $('#chat-feedback');
    if (!file) {clearChatImage(); return;}
    const revision = ++chatImageVersion;
    chatImage = null; chatImageBusy = true;
    feedback(message,'正在本地压缩照片…');
    try {
      const result = await compressImage(file);
      if (revision !== chatImageVersion) return;
      chatImage = result; chatPhotoMeta=photoMeta(null); showPhotoTime('chat',chatPhotoMeta);
      $('#chat-image-view').src = result;
      $('#chat-image-preview').hidden = false;
      feedback(message,'照片已压缩为 JPEG，原始元数据不会上传。');
    } catch (error) {
      if (revision === chatImageVersion) {clearChatImage(); feedback(message,error.message,true);}
    } finally {if (revision === chatImageVersion) chatImageBusy = false;}
  });
  $('#chat-image-remove').addEventListener('click',()=>{clearChatImage();feedback($('#chat-feedback'),'已移除照片。');});
  function bindAdviceImage(inputId, messageId) {
    const input = $(inputId);
    if (!input) return;
    input.addEventListener('change', async event => {
      const file = event.target.files[0], message = $(messageId);
      if (!file) {clearAdviceImage(); return;}
      const revision = ++adviceImageVersion;
      adviceImage = null; adviceImageBusy = true;
      feedback(message,'正在本地压缩照片…');
      try {
        const result = await compressImage(file);
        if (revision !== adviceImageVersion) return;
        adviceImage = result; advicePhotoMeta=photoMeta(null); showPhotoTime('advice',advicePhotoMeta);
        $('#advice-image-view').src = result;
        $('#advice-image-preview').hidden = false;
        feedback(message,'照片已压缩为 JPEG，原始元数据不会上传。');
      } catch (error) {
        if (revision === adviceImageVersion) {clearAdviceImage(); feedback(message,error.message,true);}
      } finally {if (revision === adviceImageVersion) adviceImageBusy = false;}
    });
  }
  bindAdviceImage('#advice-image', '#training-advice-feedback');
  bindAdviceImage('#advice-gallery', '#training-advice-feedback');
  $('#advice-image-remove')?.addEventListener('click',()=>{clearAdviceImage();feedback($('#training-advice-feedback'),'已移除照片。');});
  // Tell the native layer which field opened the camera, so a recovered capture lands in the right place.
  const declareImageTarget = target => {try {const bridge = window.QinghengNative; if (bridge && typeof bridge.imageTarget === 'function') bridge.imageTarget(target);} catch {}};
  ['#meal-image','#meal-gallery'].forEach(id=>$(id).addEventListener('click',()=>declareImageTarget('meal')));
  // 第二槽位（营养成分表/侧面/碗深）：原生相机按 meal2 交付并用更高的文字清晰度编码。
  ['#meal-image2','#meal-gallery2'].forEach(id=>$(id).addEventListener('click',()=>declareImageTarget('meal2')));
  ['#chat-image','#chat-gallery'].forEach(id=>$(id).addEventListener('click',()=>declareImageTarget('chat')));
  ['#advice-image','#advice-gallery'].forEach(id=>$(id)?.addEventListener('click',()=>declareImageTarget('advice')));
  // The Android layer hands a capture back here when the page had to reload while the camera was open.
  window.__qinghengPendingImage = payload => {
    let parsed;
    try {parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;} catch {return false;}
    if (!parsed || !['chat','meal','meal2','advice'].includes(parsed.target) || typeof parsed.data !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(parsed.data)) return false;
    if (parsed.id && parsed.id === lastCaptureId) return true;
    if (parsed.target === 'chat') {
      chatImageVersion++; chatImageBusy = false; chatImage = parsed.data; chatPhotoMeta=photoMeta(parsed); showPhotoTime('chat',chatPhotoMeta);
      $('#chat-image-view').src = parsed.data; $('#chat-image-preview').hidden = false;
      switchTab('chat');
      feedback($('#chat-feedback'),'照片已就绪，已压缩并移除元数据。');
      $('#chat-image-preview').scrollIntoView({block:'nearest',behavior:'auto'});
    } else if (parsed.target === 'advice') {
      adviceImageVersion++; adviceImageBusy = false; adviceImage = parsed.data; advicePhotoMeta=photoMeta(parsed); showPhotoTime('advice',advicePhotoMeta);
      $('#advice-image-view').src = parsed.data; $('#advice-image-preview').hidden = false;
      switchTab('chat');
      document.querySelector('[data-chat-panel="training"]')?.click();
      feedback($('#training-advice-feedback'),'照片已就绪，已压缩并移除元数据。');
      $('#advice-image-preview').scrollIntoView({block:'nearest',behavior:'auto'});
    } else {
      syncCalendarDay();
      // 主图已在时同一张捕获落入第二槽位（营养成分表/侧面/碗深）；meal2 目标（第二槽位发起的拍摄）
      // 即使主图还空着也先按主图收，避免出现只有辅图的估算。是否多图由用户是否再拍决定。
      const toSecond = typeof setMealSecondImage === 'function' && (imageData || parsed.target === 'meal2') && imageData;
      if (toSecond) setMealSecondImage(parsed.data);
      else {
        imageVersion++; imageBusy = false; imageData = parsed.data; mealEvalImage=null; mealPhotoMeta=photoMeta(parsed); showPhotoTime('meal',mealPhotoMeta);
        $('#meal-image-preview').src = parsed.data; $('#image-preview').hidden = false;
      }
      switchTab('records');
      feedback($('#estimate-feedback'),'照片已就绪，已压缩并移除元数据。确认同意后可生成估算预览。');
      $('#image-preview').scrollIntoView({block:'nearest',behavior:'auto'});
    }
    lastCaptureId = parsed.id || '';
    return true;
  };
  window.__qinghengImageError = message => notice(String(message), true);
  // 阶段 6：系统分享面板送来的文字只预填「记一餐」描述，用户确认估算/保存前不写库、不自动外发。
  window.__qinghengSharedText = payload => {
    let parsed;
    try {parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;} catch {return false;}
    const text = String(parsed && parsed.text || '').trim().slice(0, 4000);
    const field = $('#meal-text');
    if (!text || !field) return false;
    field.value = text;
    try {field.dispatchEvent(new Event('input', {bubbles: true}));} catch {}
    try {
      switchTab('records', false);
      if (typeof switchRecordPanel === 'function') switchRecordPanel('food');
    } catch {}
    setTimeout(() => {
      if (!field.isConnected) return;
      field.scrollIntoView({block: 'center', behavior: 'smooth'});
      if (document.activeElement !== field && typeof field.focus === 'function') field.focus({preventScroll: true});
    }, 80);
    notice('已把分享的文字放进「记一餐」描述；确认后再生成估算，不会自动保存。');
    return true;
  };
  // 阶段 6：通知的正文/「记一餐」动作经原生送达这里，只做本地导航，不写数据、不触发外发。
  window.__qinghengNativeRoute = route => {
    if (route === 'chat') {
      switchTab('chat', true);
      const box = $('#chat-question');
      if (box) {activeDate = localDate(); box.focus({preventScroll: true});}
      return true;
    }
    if (route === 'record-food') {
      switchTab('records', false);
      if (typeof switchRecordPanel === 'function') switchRecordPanel('food');
      setTimeout(() => {
        const field = $('#meal-text');
        if (!field || !field.isConnected) return;
        field.scrollIntoView({block: 'center', behavior: 'smooth'});
        if (document.activeElement !== field && typeof field.focus === 'function') field.focus({preventScroll: true});
      }, 80);
      return true;
    }
    return false;
  };
  async function sendChat() {
    const button = $('#chat-send'), message = $('#chat-feedback'), question = $('#chat-question').value.trim();
    if (button.disabled) return;
    if (chatImageBusy) {feedback(message,'照片还在压缩，请稍等一下。',true); return;}
    if (!question && !chatImage) {feedback(message,'请先写下你的问题，或拍一张照片。',true); $('#chat-question').focus(); return;}
    if (question.length > 2000) {feedback(message,'问题请控制在 2000 字以内。',true); return;}
    // A finished sentence becomes a draft card; local recognition must not require external consent.
    // parseDraft 覆盖体重/睡眠/步数/饮水/训练五类；餐食用 parseMealDraft 单独兜底。两者都只出草稿，
    // 写入仍要用户点确认（餐食则走估算预览）。
    if (typeof parseDraft === 'function' || typeof parseTrainingDraft === 'function') {
      let draft = typeof parseDraft === 'function' ? parseDraft(question, activeDate) : parseTrainingDraft(question, activeDate);
      if (!draft && typeof parseMealDraft === 'function') draft = parseMealDraft(question, activeDate);
      if (draft) showTrainingDraft(draft); else renderTrainingDraft(null);
    }
    if (!externalConsent()) {feedback(message,'请先到「我的 → 数据与关于」开启外部模型授权。',true); return;}
    if (chatImage && (state.settings.apiConfigured !== true || state.settings.visionEnabled !== true || !state.settings.visionModel)) {feedback(message,'带照片提问需要先开启图片识别：请到「我的 → AI 与提醒」打开识图。',true); return;}
    if (!navigator.onLine) {feedback(message,'当前离线；可先记录数据，联网后再问。',true); return;}
    // 同一时刻只跑一条 AI 流（见 80-ai-chat 的 claimAiChatStream）：两条会互相覆盖回调。
    if (typeof claimAiChatStream === 'function' && !claimAiChatStream('chat')) {feedback(message,'另一条 AI 请求还在进行，等它结束后再问。',true); return;}
    uiHaptic('light');
    syncCalendarDay();
    const submittedImage = chatImage, submittedPhotoMeta = photoMeta(chatPhotoMeta), submittedDate = activeDate;
    button.disabled = true; feedback(message, submittedImage ? '正在上传照片并思考，请稍候…' : '正在思考，请稍候…');
    let liveStream = null;
    try {
      const history = (Array.isArray(state.chats) ? state.chats : []).slice(-5).flatMap(row => [{role:'user',content:String(row.question || '').slice(0,4000)},{role:'assistant',content:String(row.answer || '').slice(0,4000)}]);
      // Routing rule: a short question with no lookup intent is answered in the fast tier.
      const deepIntent = /(检索|搜索|查一下|最新|研究|证据|为什么|原理|对比|论文|指南|训练|练了|练什么|动作|组数|体重|体脂|蛋白|热量|吃了|睡眠|数据)/.test(question);
      const tier = !submittedImage && !deepIntent && question.length <= 24 ? 'fast' : 'deep';
      const payload = {question,history,date:submittedDate,allowExternal:true,anchors:anchorSummary(),preferences:(typeof readPreferences === 'function' ? readPreferences() : []),tier,library:(libraryLookup(question, 8) || librarySummary(6)),webSearch:$('#chat-web').checked && navigator.onLine && tier === 'deep',...(submittedImage?{image:submittedImage,...submittedPhotoMeta}:{})};
      let data = null;
      try {
        const streamed = await streamChat(payload);
        data = streamed.data; liveStream = streamed.box;
      } catch (streamError) {
        // Streaming is only a nicety: whatever went wrong (a provider without SSE support, a proxy that
        // buffers, a mid-stream error, a timeout), the question still gets answered through the normal
        // route. If that also fails, keep what already streamed as a history row instead of erasing it.
        const partialBox = streamError && streamError.streamBox ? streamError.streamBox : null;
        try {
          data = await api('/api/chat', payload);
          if (partialBox) endChatStream(partialBox);
          feedback(message, '流式输出不可用，已改用一次性返回…');
        } catch (bufferedError) {
          const partialText = String(partialBox && partialBox.text || '').trim();
          if (partialBox && partialText) {
            const partialQuestion = submittedImage ? `［含照片］${question}`.slice(0, 2000) : question;
            const partialAnswer = partialText + '\n\n（回答中断，以上是已收到的部分）';
            let savedRow = null;
            try {
              savedRow = await api('/api/chatlog', {entry: {date: submittedDate, question: partialQuestion, answer: partialAnswer}});
              try { await loadState({quiet: true}); } catch {}
              try { adoptStreamChatRow(partialBox, savedRow); } catch {}
            } catch {}
            if (!savedRow) {
              try { adoptStreamChatRow(partialBox, {id: 'local-' + Date.now(), date: submittedDate, question: partialQuestion, answer: partialAnswer}); savedRow = {id: 'local'}; } catch {}
            }
            if (savedRow) {
              partialBox.adopted = true;
              liveStream = partialBox;
              $('#chat-question').value = ''; acceptConsent('chat'); clearChatImage();
              feedback(message, `回答中断：${bufferedError?.message || '失败'}（已保留收到的部分）`, true);
              return;
            }
          }
          if (partialBox) endChatStream(partialBox);
          throw new Error(`${bufferedError?.message || '回答失败'}（流式尝试：${streamError?.message || '失败'}）`);
        }
      }
      const reply = typeof data?.reply === 'string' ? data.reply.trim() : '';
      if (!reply) throw new Error('模型没有返回可读取的回答，请重试。');
      const sourceUrls = Array.isArray(data?.sources) ? data.sources.map(row => row && row.url).filter(url => typeof url === 'string' && /^https:\/\//.test(url)) : [];
      const withSources = reply;
      const stored = submittedImage ? `［含照片］${question}`.slice(0,2000) : question;
      let receivedMessage = data?.webSearch
        ? (data.webSearch.connected ? '已收到回答，已联网检索（' + data.webSearch.via + '，检索词：' + (data.webSearch.query || '') + '）。' : '已收到回答，但本次未能联网检索。')
        : (tier === 'fast' ? '已收到回答（快速档：不联网、只带最近三天数据）。' : '已收到回答。');
      if (data?.webSearch?.authorityLimited) receivedMessage += ' 未找到高权威来源，具体数值请核对。';
      feedback(message, receivedMessage);
      $('#chat-question').value = ''; acceptConsent('chat'); clearChatImage();
      if (liveStream) streamExpandedAnswer={question:stored,answer:withSources,box:liveStream};
      try {await loadState({quiet:true});} catch {
        // 落库失败也不能让刚显示出来的气泡消失：把它原地接管成历史行，再补一条内存记录。
        const localRow = {id: 'local-' + Date.now(), date: localDate(), question: stored, answer: withSources};
        state.chats = [...(Array.isArray(state.chats) ? state.chats : []), localRow];
        if (liveStream) { try { adoptStreamChatRow(liveStream, localRow); } catch {} liveStream.adopted = true; }
        notice('回答已显示，但保存到手机失败，请勿重复提问。', true);
      }
      if (streamExpandedAnswer) streamExpandedAnswer=null;
    } catch (error) {
      if (liveStream) endChatStream(liveStream);
      streamExpandedAnswer=null;
      feedback(message,error.message,true);
    } finally {if(liveStream)endChatStream(liveStream);if(typeof releaseAiChatStream === 'function')releaseAiChatStream('chat');button.disabled = false;}
  }

  let aiChatStreamOwner = '';
  /** 同一时刻只允许一条 AI 流：全局 window.QinghengStream 是单实例，并发会互相覆盖。 */
  function claimAiChatStream(label) {
    if (aiChatStreamOwner) return false;
    aiChatStreamOwner = String(label || 'chat');
    return true;
  }
  function releaseAiChatStream(label) {
    if (aiChatStreamOwner === String(label || 'chat')) aiChatStreamOwner = '';
  }

  /** 幂等初始化：问答页的所有外围接线只在这里挂一次（dataset 标记防重复）。 */
  function installAiChatModule() {
    const root = typeof document !== 'undefined' ? document.querySelector('#view-chat') : null;
    if (!root || root.dataset.aiChatWired === '1') return false;
    root.dataset.aiChatWired = '1';
    const installers = [window.installChatPanels, installChatChips, installChatFocusReveal, installChatDayFilter, installChatTaskOrder];
    for (const install of installers) {
      if (typeof install !== 'function') continue;
      try { install(); } catch (error) { console.warn('[ai-chat] 安装失败', install.name, error); }
    }
    return true;
  }
  if (typeof window !== 'undefined') window.installAiChatModule = installAiChatModule;

  // 对外契约：只暴露函数，数据一律走查询函数（QH.define 会冻结这份对象）。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('chat')) {
    QH.define('chat', {
      sendChat,
      renderChat,
      askAiPlan,
      renderTrainingInsights,
      readLastTrainingAdvice,
      installAiChatModule,
      claimAiChatStream,
      releaseAiChatStream,
      streamOwner: () => aiChatStreamOwner,
      draftKinds: () => Object.keys(DRAFT_KINDS)
    });
  }
  /* 81-ai-training-contract（80-89 AI 问答层）
   * 契约：只承接训练回答的结构化解析/校验/展示与「上次训练建议」本机存取，不挂事件、不直接改页面。
   * 由 80-ai-chat 拆出（2026-12-16 P1）；旧全局函数名保留供同 IIFE 调用，并注册 QH 模块 aiTraining。
   */
  // ---- 上次训练建议（今天页训练卡的入口行）--------------------------------------------------------
  // 训练问答故意不写进全局问答历史（logToHistory:false），所以单独存一份，只在这里回看；
  // 这样训练卡不会再把饮食类问答当成「上次回答」。
  const TRAINING_JSON_MARKER = '<<<QINGHENG_TRAINING_JSON>>>';
  function trainingFirstInt(value) {
    const hit = String(value ?? '').match(/\d+(?:\.\d+)?/);
    return hit ? Number(hit[0]) : null;
  }
  /**
   * 把模型返回的结构化处方逐项校验成可执行排班：
   * 动作名带器械前缀/高收益规则、组次取整数并夹在合理范围、负重按可装重量落档、有氧只留时长和距离。
   */
  function normalizeTrainingActions(rows) {
    const out = [], seen = new Set();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || typeof row !== 'object') continue;
      let name = String(row.name || row.exercise || '').trim().slice(0, 40);
      if (typeof planMoveName === 'function') name = planMoveName(name);
      if (name.length < 2 || seen.has(name)) continue;
      seen.add(name);
      const rawDuration = Number(row.durationMin), rawDistance = Number(row.distanceKm);
      // 有氧判定只认显式 cardio、有氧动作名，或「没有组次/负重却只给了时长/距离」的行；
      // 力量动作即使带了 durationMin（总耗时/休息）也不能因此丢掉组次、被改写成有氧。
      const strengthDose = Number(trainingFirstInt(row.sets) || 0) > 0 || Number(trainingFirstInt(row.reps) || 0) > 0 || Number(row.weight) > 0;
      const cardio = row.cardio === true
        || (typeof isCardioName === 'function' && isCardioName(name))
        || (!strengthDose && ((Number.isFinite(rawDuration) && rawDuration > 0) || (Number.isFinite(rawDistance) && rawDistance > 0)));
      if (cardio) {
        const duration = Number.isFinite(rawDuration) && rawDuration > 0 ? Math.min(300, Math.max(1, Math.round(rawDuration))) : null;
        const distance = Number.isFinite(rawDistance) && rawDistance > 0 ? Math.min(200, Math.round(rawDistance * 100) / 100) : null;
        out.push({name, sets: 0, reps: null, weight: null, cardio: true,
          durationMin: duration !== null ? duration : (distance !== null ? null : 20), distanceKm: distance,
          ...(row.note ? {note: String(row.note).slice(0, 80)} : {})});
      } else {
        const bodyweight = (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) || row.bodyweight === true;
        const sets = Math.min(6, Math.max(1, Math.round(trainingFirstInt(row.sets) || 3)));
        const reps = Math.min(50, Math.max(1, Math.round(trainingFirstInt(row.reps) || 8)));
        let weight = null;
        if (!bodyweight && Number(row.weight) > 0) {
          weight = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, Number(row.weight)) : Number(row.weight);
          if (!(weight > 0)) weight = null;
          else weight = Math.round(weight * 10) / 10;
        }
        out.push({name, sets, reps, weight, ...(bodyweight ? {bodyweight: true} : {}), ...(row.note ? {note: String(row.note).slice(0, 80)} : {})});
      }
      if (out.length >= 12) break;
    }
    return out;
  }
  /** Split the visible prose from the machine-readable prescription; accepts the marker or a trailing fenced/raw JSON object. */
  function splitTrainingStructuredReply(raw) {
    const text = String(raw || '').trim();
    let jsonText = '', prose = text;
    const at = text.lastIndexOf(TRAINING_JSON_MARKER);
    if (at >= 0) { prose = text.slice(0, at).trim(); jsonText = text.slice(at + TRAINING_JSON_MARKER.length).trim(); }
    else {
      const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```\s*$/i);
      if (fence && /"actions"\s*:/.test(fence[1])) { jsonText = fence[1].trim(); prose = text.slice(0, fence.index).trim(); }
      else {
        const brace = text.lastIndexOf('{"actions"');
        if (brace >= 0) {
          const candidate = text.slice(brace).trim();
          try { JSON.parse(candidate); jsonText = candidate; prose = text.slice(0, brace).trim(); } catch {}
        }
      }
    }
    let rows = [];
    if (jsonText) {
      const clean = jsonText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      try {
        const parsed = JSON.parse(clean);
        rows = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.actions) ? parsed.actions : []);
      } catch {}
    }
    // 模型只回了结构化块、没有正文时，prose 必须保持为空：不能把标记和原始 JSON 当正文展示/存库。
    return {prose: prose || (rows.length ? '' : text), rows};
  }
  /** Structured actions first; only fall back to legacy prose parsing when the model omitted/garbled the JSON block. */
  function parseTrainingStructuredReply(raw) {
    const split = splitTrainingStructuredReply(raw);
    let actions = normalizeTrainingActions(split.rows);
    let source = actions.length ? 'json' : 'text';
    if (!actions.length) actions = normalizeTrainingActions(typeof parseExercisesFromText === 'function' ? parseExercisesFromText(split.prose) : []);
    return {prose: split.prose, actions, source};
  }
  function trainingActionsHtml(actions, options = {}) {
    if (!Array.isArray(actions) || !actions.length) return '';
    const source = options.source === 'text' ? 'text' : 'json';
    const rows = actions.map((item, index) => {
      const dose = item.cardio
        ? [item.durationMin ? item.durationMin + ' 分钟' : '', item.distanceKm ? item.distanceKm + ' km' : ''].filter(Boolean).join(' · ')
        : `${item.sets || '—'} 组 × ${item.reps || '—'} 次`;
      const kg = item.cardio ? '有氧' : (item.bodyweight ? '自重' : (item.weight ? '约 ' + item.weight + ' kg' : '负重待填'));
      return `<li><span class="training-apply-no">${index + 1}</span><div><strong>${esc(item.name)}</strong><span class="training-apply-dose">${esc(dose)}</span><small>${esc(kg)}</small></div></li>`;
    }).join('');
    return `<div class="training-structured training-apply-schedule" data-training-structured="1"><p class="training-apply-kicker">${source === 'text' ? '文字识别排班 · 建议核对' : '结构化处方 · 已校验可装重量'}</p><ol class="training-apply-list">${rows}</ol><p class="training-apply-note">${source === 'text' ? '回答未附带结构化数据，已从正文识别；加入前请核对动作与组次。' : '动作名、器械前缀、组次与负重已由本机校验；未写 kg 的负重留空，训练时按实际填写。'}</p></div>`;
  }
  const LAST_TRAINING_KEY = 'qingheng.lastTrainingAdvice';
  function readLastTrainingAdvice() {
    try {
      const raw = localStorage.getItem(LAST_TRAINING_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      return saved && saved.answer ? saved : null;
    } catch { return null; }
  }
  function saveLastTrainingAdvice(question, answer, actions = [], structuredSource = 'json', date = localDate()) {
    if (!answer) return;
    try {
      localStorage.setItem(LAST_TRAINING_KEY, JSON.stringify({
        date, question: String(question || '').slice(0, 200),
        answer: String(answer).slice(0, 8000),
        actions: Array.isArray(actions) ? actions.slice(0, 12) : [], structuredSource
      }));
    } catch { }
  }

  // 显式模块契约：只读解析/格式化与存取入口，供其他模块通过 QH.require('aiTraining') 使用。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('aiTraining')) {
    QH.define('aiTraining', {
      normalizeActions: normalizeTrainingActions,
      splitStructuredReply: splitTrainingStructuredReply,
      parseStructuredReply: parseTrainingStructuredReply,
      actionsHtml: trainingActionsHtml,
      readLastAdvice: readLastTrainingAdvice,
      saveLastAdvice: saveLastTrainingAdvice
    });
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- Voice input ----------------------------------------------------------------------------
  // Mainstream health apps keep the microphone inside the field and show a listening sheet with the
  // text appearing as it is recognised, plus explicit stop and cancel. The system recogniser screen
  // cannot be styled, so the app runs SpeechRecognizer itself and falls back to that screen only
  // when the platform has no in-app recogniser.
  const voice = {target:null, partial:'', active:false, retry:false, timer:null};
  const voiceBridge = () => window.QinghengNative || null;
  const voiceInputFor = target => target === 'quick' ? $('#quick-record-text')
    : target === 'chat' ? $('#chat-question')
    : target === 'advice' ? $('#training-advice-input')
    : $('#meal-text');
  function insertVoiceText(target, text) {
    const input = voiceInputFor(target), value = String(text || '').trim();
    if (!input || !value) return false;
    input.value = input.value.trim() ? `${input.value.trim()}、${value}` : value;
    // 语音回填与手输走同一条事件：表单的重试状态、草稿回填等监听都读到最新值。
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.focus();
    return true;
  }
  function setVoiceStatus(text) {const node = $('#voice-status'); if (node) node.textContent = text;}
  function voiceButton(primary) {
    const button = $('#voice-done');
    if (!button) return;
    button.textContent = primary ? '重试' : '完成';
  }
  function closeVoiceSheet() {
    const sheet = $('#voice-sheet'); if (sheet) sheet.hidden = true;
    if (voice.timer) {clearTimeout(voice.timer); voice.timer = null;}
    voice.active = false; voice.retry = false; voice.partial = '';
    const text = $('#voice-text'); if (text) text.textContent = '';
  }
  function systemVoiceFallback(bridge) {
    if (!bridge || typeof bridge.startVoiceInput !== 'function') {
      setVoiceStatus('这台设备没有可用的语音识别；可以直接输入食物与克重。');
      return;
    }
    closeVoiceSheet();
    try {bridge.startVoiceInput(voice.target || 'meal');}
    catch {notice('无法启动语音输入，可以直接输入食物与克重。', true);}
  }
  function beginListening() {
    const bridge = voiceBridge();
    if (!bridge) {setVoiceStatus('语音输入需要已安装的 APK；浏览器演示里可以直接打字。'); return;}
    setVoiceStatus('正在聆听…');
    voiceButton(false);
    $('#voice-text').textContent = '';
    // The in-app recogniser is tried first; "unavailable" comes back through the state callback
    // and hands over to the system screen, so the microphone never becomes a dead end.
    try {bridge.startVoice(voice.target || 'meal');}
    catch {systemVoiceFallback(bridge); return;}
    if (voice.timer) clearTimeout(voice.timer);
    voice.timer = setTimeout(() => {if (voice.active) setVoiceStatus('还在听…说完点「完成」，或点「取消」。');}, 12000);
  }
  function openVoiceSheet(target) {
    const sheet = $('#voice-sheet');
    if (!sheet) return;
    voice.target = ['quick','chat','advice'].includes(target) ? target : 'meal';
    voice.active = true; voice.partial = ''; voice.retry = false;
    sheet.hidden = false;
    beginListening();
  }
  $('#voice-cancel').addEventListener('click', () => {
    const bridge = voiceBridge();
    if (bridge && typeof bridge.cancelVoice === 'function') {try {bridge.cancelVoice();} catch {}}
    closeVoiceSheet();
  });
  $('#voice-done').addEventListener('click', () => {
    if (voice.retry) {voice.retry = false; beginListening(); return;}
    const text = voice.partial.trim();
    if (text) {insertVoiceText(voice.target, text); closeVoiceSheet(); notice('已把语音识别结果填入输入框，可再修改。'); return;}
    const bridge = voiceBridge();
    setVoiceStatus('正在识别…');
    if (bridge && typeof bridge.stopVoice === 'function') {try {bridge.stopVoice();} catch {}}
  });
  window.__qinghengVoicePartial = payload => {
    try {
      const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
      const text = String(data?.text || '').trim();
      if (!text) return false;
      voice.partial = text;
      const node = $('#voice-text'); if (node) node.textContent = text;
      setVoiceStatus('正在识别…');
      return true;
    } catch {return false;}
  };
  window.__qinghengVoiceState = payload => {
    try {
      const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
      const state = String(data?.state || '');
      if (state === 'listening') setVoiceStatus('正在聆听…');
      else if (state === 'ready') setVoiceStatus('请开始说，例如「米饭 100 克、鸡胸肉 150 克」。');
      else if (state === 'speaking') setVoiceStatus('听到了，继续说…');
      else if (state === 'processing') setVoiceStatus('正在识别…');
      else if (state === 'unavailable') systemVoiceFallback(voiceBridge());
      else if (state === 'empty' || state === 'error') {
        if (voice.timer) {clearTimeout(voice.timer); voice.timer = null;}
        setVoiceStatus(String(data?.message || '没有听清，可以再说一次或直接输入。'));
        voice.retry = true; voiceButton(true);
      }
      return true;
    } catch {return false;}
  };
  window.__qinghengVoiceInput = payload => {
    try {
      const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
      const inserted = insertVoiceText(data?.target, data?.text);
      if (!inserted) return false;
      closeVoiceSheet();
      return true;
    } catch {return false;}
  };
  // One delegated handler covers the static mic buttons and anything built later.
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-voice-target]');
    if (!button || button.disabled) return;
    openVoiceSheet(button.dataset.voiceTarget);
  });
  /**
   * 健康数据（1.5.08 恢复手表同步）：只读 Health Connect 的睡眠 / 步数 / 运动 / 活动热量 / 距离。
   * 界面不是两颗按钮，而是一张卡：来源与上次同步 → 五类条数 → 授权状态与动作。
   */
  const HEALTH_TYPE_LABEL = {sleep: '睡眠', steps: '步数', exercise: '运动', activeCalories: '活动热量', distance: '距离'};
  function installHealthConnectControls() {
    const anchor = $('#export-data')?.closest('article.card');
    if (!anchor || $('#health-sync-card')) return;
    const card = document.createElement('article');
    card.className = 'card sync-card';
    card.id = 'health-sync-card';
    card.innerHTML = '<div class="card-heading"><h2>健康数据</h2><span class="tag" id="health-sync-tag">检查中</span></div>'
      + '<div class="sync-lede"><p class="sync-source"><span class="sync-dot" aria-hidden="true"></span>来源 Health Connect</p>'
      + '<p class="sync-time" id="health-sync-time">尚未同步</p></div>'
      + '<div class="sync-types" id="health-sync-types" role="list"></div>'
      + '<p class="sync-note" id="health-sync-note">只读，不写回</p>'
      + '<div class="sync-actions"><button type="button" class="button primary" id="health-connect-sync">同步最近 30 天</button>'
      + '<button type="button" class="text-button" id="health-connect-settings">管理权限</button></div>'
      + '<p class="form-feedback" id="health-sync-feedback" role="status" aria-live="polite"></p>';
    anchor.after(card);
    const tag = $('#health-sync-tag', card);
    const timeNode = $('#health-sync-time', card);
    const typesNode = $('#health-sync-types', card);
    const noteNode = $('#health-sync-note', card);
    const message = $('#health-sync-feedback', card);
    const syncButton = $('#health-connect-sync', card);
    const settingsButton = $('#health-connect-settings', card);
    const stampOf = ms => {
      const when = new Date(Number(ms) || 0);
      const pad = value => String(value).padStart(2, '0');
      return `${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
    };
    const countOf = records => {
      const counts = {};
      (Array.isArray(records) ? records : []).forEach(row => {
        const type = row && row.type;
        if (type && HEALTH_TYPE_LABEL[type]) counts[type] = (counts[type] || 0) + 1;
      });
      return counts;
    };
    const paintTypes = counts => {
      typesNode.innerHTML = Object.keys(HEALTH_TYPE_LABEL).map(key => {
        const value = Number(counts[key] || 0);
        return `<div class="sync-type" role="listitem"><span>${HEALTH_TYPE_LABEL[key]}</span><b>${value > 0 ? value : '—'}</b></div>`;
      }).join('');
    };
    const paintStatus = status => {
      const supported = status?.supported !== false;
      const available = supported && status?.available !== false;
      const granted = available && status?.permissionsGranted === true;
      tag.textContent = !supported ? '系统不支持' : !available ? '未安装' : granted ? '已授权' : '未授权';
      tag.classList.toggle('is-ok', granted);
      card.classList.toggle('is-off', !granted);
      noteNode.textContent = granted ? '只读，不写回；最近 30 天' : (status?.reason || '尚未授权读取健康数据');
      const last = Number(status?.lastSyncAt || 0);
      timeNode.textContent = last > 0 ? `上次同步 ${stampOf(last)}` : '尚未同步';
      paintTypes(countOf(status?.lastSummary?.records));
      syncButton.disabled = !available;
      settingsButton.hidden = !available;
    };
    paintTypes({});
    const refresh = async () => {
      try { paintStatus(await api('/api/health-connect/status')); }
      catch { tag.textContent = '读取失败'; }
    };
    settingsButton.addEventListener('click', () => {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.openHealthConnectSettings === 'function') bridge.openHealthConnectSettings();
      else notice('Health Connect 权限设置需要已安装的 APK。', true);
    });
    syncButton.addEventListener('click', async () => {
      syncButton.disabled = true;
      try {
        // 授权是用户决定：就地请求，别把同步按钮做成死路。
        const status = await api('/api/health-connect/status');
        if (status?.permissionsGranted !== true) {
          const bridge = window.QinghengNative;
          if (!bridge || typeof bridge.requestHealthConnectPermissions !== 'function') {
            feedback(message, '手表数据读取需要已安装的 APK。', true);
            return;
          }
          feedback(message, '正在请求健康数据读取权限，请在系统弹窗中允许…');
          try {bridge.requestHealthConnectPermissions();}
          catch {feedback(message, '无法发起健康数据授权请求。', true); return;}
          const answer = await waitHealthResult();
          if (answer?.granted !== true) {
            feedback(message, `仍未获得授权：${answer?.message || '需要睡眠、步数、运动、活动热量与距离的读取权限'}。`
              + '若 Health Connect 的「应用权限」里没有轻衡，说明系统没把侧载安装识别为健康数据应用。', true);
            return;
          }
        }
        feedback(message, '正在同步手表数据…');
        const result = await api('/api/health-connect/sync', {days: 30});
        if (result?.permissionsGranted !== true) {
          feedback(message, `未能读取：${result?.reason || '权限不足'}。`, true);
          return;
        }
        await loadState({quiet: true});
        await refresh();
        const total = Number(result.count || 0);
        const detail = Object.keys(HEALTH_TYPE_LABEL)
          .filter(key => Number(result?.counts?.[key]) > 0)
          .map(key => `${HEALTH_TYPE_LABEL[key]} ${Number(result.counts[key])}`).join('、');
        if (total === 0) {
          feedback(message, '权限已就绪，但最近 30 天 Health Connect 里没有这五类记录。请确认小米运动健康已开启向 Health Connect 写入，并戴表同步过一次。', true);
          return;
        }
        feedback(message, `已同步 ${total} 条手表记录${detail ? `（${detail}）` : ''}。`);
      } catch (error) {feedback(message, error.message, true);}
      finally {syncButton.disabled = false;}
    });
    refresh();
  }
  /** Resolves with the native answer to the Health Connect permission prompt. */
  function waitHealthResult(timeoutMs = 120000) {
    return new Promise(resolve => {
      let done = false;
      const previous = window.__qinghengHealthResult;
      const finish = value => {if (done) return; done = true; window.__qinghengHealthResult = previous; resolve(value);};
      window.__qinghengHealthResult = payload => {
        try {finish(typeof payload === 'string' ? JSON.parse(payload) : payload);}
        catch {finish(null);}
        return true;
      };
      setTimeout(() => finish(null), timeoutMs);
    });
  }
  function setupCollapsibleSections() {
    const specs = [
      {anchor:'#settings-form', collapsed:true},
      {anchor:'#push-history', collapsed:true},
      {anchor:'#export-data', collapsed:true}
    ];
    specs.forEach((spec, index) => {
      const anchor = $(spec.anchor), card = anchor?.closest('.card');
      if (!card || card.dataset.collapsibleReady === 'true') return;
      let heading = card.querySelector(':scope > .card-heading');
      if (!heading) {
        const title = card.querySelector(':scope > h2');
        if (!title) return;
        heading = document.createElement('div');
        heading.className = 'card-heading collapse-heading-row';
        card.insertBefore(heading, title);
        heading.appendChild(title);
      }
      const body = document.createElement('div');
      body.className = 'collapsible-body';
      body.id = `collapsible-body-${index}`;
      while (heading.nextSibling) body.appendChild(heading.nextSibling);
      card.appendChild(body);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'collapse-toggle';
      button.dataset.collapseTarget = body.id;
      const label = heading.querySelector('h2,h3')?.textContent.trim() || '这部分';
      const storageKey = `qingheng.collapse.${body.id}`;
      let collapsed = spec.collapsed;
      try {const saved = localStorage.getItem(storageKey); if (saved === '1' || saved === '0') collapsed = saved === '1';} catch {}
      button.setAttribute('aria-expanded', String(!collapsed));
      button.title = collapsed ? `展开${label}` : `收起${label}`;
      button.setAttribute('aria-label', button.title);
      button.innerHTML = '<span class="collapse-icon" aria-hidden="true"></span>';
      heading.appendChild(button);
      body.hidden = collapsed;
      button.addEventListener('click', () => {
        body.hidden = !body.hidden;
        const expanded = !body.hidden;
        button.setAttribute('aria-expanded', String(expanded));
        button.title = expanded ? `收起${label}` : `展开${label}`;
        button.setAttribute('aria-label', button.title);
        try {localStorage.setItem(storageKey, body.hidden ? '1' : '0');} catch {}
      });
      card.dataset.collapsibleReady = 'true';
    });
  }
  /**
   * Intake 口径 (defaults mirror D:\AI\health\rules.md and are editable in the profile form).
   * Every number the app hands back is derived from these, so the app and the written rules can
   * never drift apart silently.
   */
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 智能教练：AI 清单、排课上下文/校验、askAiPlan、训练建议与洞察。从80-ai-chat纯搬家（2026-12-19阶段3）。

  // ---- 智能教练（Phase 2c 从 70-rest 迁入，2026-11-27）------------------------------------------
  // 今日清单存储、排课上下文编译、笔记/重量规则、askAiPlan 流式排课、训练建议窗口与三条洞察。
  /** 旧缓存/AI 流式/最终清单共用的落档兜底：读出来也重新过一遍可装重量，历史遗留的 46kg、17kg 会立即被修正。 */
  /** Explicit "不想练" wins over model output; if every returned move was avoided keep the plan rather than blanking it. */
  function enforceMovePrefsOnPlan(plan) {
    if (!Array.isArray(plan) || !plan.length) return plan;
    const prefs = typeof planPrefs === 'function' ? planPrefs() : null;
    const avoid = prefs && Array.isArray(prefs.avoidMoves) ? prefs.avoidMoves.map(name => String(name || '').trim()).filter(Boolean) : [];
    if (!avoid.length) return plan;
    const hit = name => avoid.some(token => name === token || name.includes(token));
    const kept = plan.filter(item => !item || !item.name || !hit(String(item.name)));
    return kept.length ? kept : plan;
  }
  function sanitizeAiPlanWeights(plan) {
    if (!Array.isArray(plan) || typeof loadableWeightKg !== 'function') return plan;
    return plan.map(item => {
      if (!item || !(Number(item.weight) > 0)) return item;
      const kg = loadableWeightKg(item.name, Number(item.weight));
      if (!(kg > 0) || kg === Number(item.weight)) return item;
      return {...item, weight: kg, weightApprox: item.weightApprox === true || item.weightSource !== 'log'};
    });
  }
  function aiPlanStore(date, value) {
    try {
      if (value === undefined) return sanitizeAiPlanWeights(JSON.parse(localStorage.getItem(AI_PLAN_KEY(date)) || "null"));
      localStorage.setItem(AI_PLAN_KEY(date), JSON.stringify(sanitizeAiPlanWeights(value)));
      // 收进 state.json：备份/迁移带着走（保存时立即同步，清除时同样落库）。
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({aiPlans: collectedAiPlans()});
    } catch { return null; }
  }
  /** 总组数：新计划直接用 sets，旧数据从 dose 里读回。 */
  function aiPlanSets(item) {
    const n = Number(item && item.sets);
    if (Number.isFinite(n) && n > 0) return n;
    const hit = /(\d+)\s*组/.exec(String((item && item.dose) || ""));
    return hit ? Number(hit[1]) : 0;
  }
  function planItemMinutes(item) {
    const cardio = number(item && item.durationMin);
    if (cardio !== null && cardio > 0) return cardio;
    const sets = aiPlanSets(item);
    if (!sets) return 0;
    const name = String((item && item.name) || "");
    const rest = typeof restSecondsFor === "function" ? restSecondsFor(name) : 90;
    return sets * (AI_PLAN_WORK_SECONDS + rest) / 60;
  }
  /** 整份清单的实际占用（含组间休息），向上取整到分钟。 */
  function planMinutes(items) {
    const total = (Array.isArray(items) ? items : []).reduce((sum, item) => sum + planItemMinutes(item), 0);
    return total > 0 ? Math.ceil(total) : 0;
  }
  /**
   * 近期强度信号：近 7 天「累」两次以上、或最近一次就是太累 → 降一档；
   * 一次都没喊累、而「太轻」两次以上 → 加一档；其余保持。
   */
  function effortSignal() {
    const rows = [];
    for (let offset = 0; offset < 10; offset++) {
      const value = effortFor(shiftDay(activeDate, -offset));
      if (value) rows.push({date: shiftDay(activeDate, -offset), value});
    }
    const recent = rows.filter(row => {
      const gap = Math.round((new Date(activeDate + "T00:00:00") - new Date(row.date + "T00:00:00")) / 86400000);
      return gap <= 7;
    });
    const heavy = recent.filter(row => row.value === "tired" || row.value === "tooMuch").length;
    const light = recent.filter(row => row.value === "tooLight").length;
    const last = rows[0] ? rows[0].value : null;
    if (last === "tooMuch" || heavy >= 2) return {level: "deload", last, heavy, light, text: "近 7 天有 " + heavy + " 次练到累，这次总量下调一档"};
    if (light >= 2 && heavy === 0) return {level: "push", last, heavy, light, text: "近 7 天有 " + light + " 次觉得太轻，这次加一档"};
    return {level: "keep", last, heavy, light, text: last ? "上次练下来：" + EFFORT_LABELS[last] : ""};
  }
  /**
   * 今日清单的「控件同步」：清单本体已经播进执行区（2026-11-22），这里只维护
   * 「重排今天」文案、顺延按钮的显隐，以及教练说明与失败原因两行。
   * 2026-11-23 Phase 2：删掉 #ai-plan-list / #ai-plan-fold / #ai-plan-edit / #ai-plan-all /
   * #ai-plan-clear / #ai-plan-summary 的渲染——这些节点在 index.html 里早已不存在，
   * 相关分支永远不会命中（约 160 行僵尸代码）。
   */
  function syncAiPlanControls() {
    renderPlanNote();
    renderPlanTiming();
    const plan = aiPlanStore(activeDate);
    // 没有 AI 清单时 aiPlanStore 返回 null（不是空数组）；启动同步控件不能因此中断首屏渲染。
    const planItems = Array.isArray(plan) ? plan : [];
    const hasPlan = planItems.length > 0;
    const ask = $("#ai-plan-ask");
    if (ask) {
      ask.textContent = hasPlan ? "重排今天" : "AI 排今天";
      ask.setAttribute("aria-label", hasPlan ? "让 AI 重新排今天的动作顺序" : "让 AI 排今天的动作顺序");
    }
    const postpone = $("#ai-plan-postpone");
    if (postpone) {
      const savedToday = typeof exercisesFor === "function" ? exercisesFor(activeDate) : [];
      const week = typeof cachedWeekPlan === "function" ? cachedWeekPlan() : null;
      const weekDay = week && Array.isArray(week.days) ? week.days.find(day => day && day.date === activeDate) : null;
      const hasPendingAI = planItems.some(item => item && item.done !== true);
      const hasDoneAI = planItems.some(item => item && item.done === true);
      const hasPendingWeek = !!(weekDay && Array.isArray(weekDay.exercises) && weekDay.exercises.length);
      postpone.hidden = savedToday.length > 0 || hasDoneAI || !(hasPendingAI || hasPendingWeek);
    }
  }
  /** 兼容入口：清单数据一变就同步控件（名字沿用，调用点与断言都还认它）。 */
  function renderAiPlan() {
    syncAiPlanControls();
  }
  /** 一行模型返回 → 计划条目；完整解析与流式预览共用同一套字段裁剪。 */
  /**
   * 模型常常只给第一个动作写重量；缺重量时用该动作最近一次记录补，
   * 否则「用 AI 排今天」会出现只有杠铃卧推有 kg、其余动作空着的清单。
   */
  /**
   * 重量三层兜底（2026-11-19，1.4.44）：模型给了就用（落到装得出来的档位），
   * 没给就用本地记忆/同族迁移/体重比例算一个——以前只认 14 天内的同名记录，
   * 于是「用 AI 排今天」经常只有第一个动作有 kg。
   */
  function planWeightFor(row) {
    const raw = Number(row && row.weight);
    if (Number.isFinite(raw) && raw > 0) {
      const planned = typeof plannedWeightFor === "function" ? plannedWeightFor(row && row.name) : null;
      // 有同名历史时以本地渐进规则为准：模型看不到 14 天以前的记录，会凭感觉报更高的数。
      if (planned && planned.source === "log" && Number(planned.weight) > 0) return {weight: planned.weight, source: "log", weightApprox: false};
      const kg = typeof loadableWeightKg === "function" ? loadableWeightKg(row.name, raw) : raw;
      return {weight: kg, source: "model", weightApprox: !(planned && planned.source === "log")};
    }
    const planned = typeof plannedWeightFor === "function" ? plannedWeightFor(row && row.name) : null;
    if (planned && Number(planned.weight) > 0) return {weight: planned.weight, source: planned.source, weightApprox: planned.source !== "log"};
    // 推断不出来时按器械给保守起步值（与 38 号周计划同一套：杠铃 40 / 哑铃 8 / 器械 20 / 其它 10）。
    // 以前这里会留空，AI 排出来的配重动作到了保存校验就被「配重动作还要填负重」拦住整份清单（2026-11-23 用户报）。
    const bodyweight = typeof isBodyweightMove === "function" && isBodyweightMove(row && row.name);
    if (bodyweight) return {weight: null, source: "bodyweight", weightApprox: false};
    const gear = typeof exerciseEquip === "function" ? exerciseEquip(row && row.name) : "";
    const START = {barbell: 40, dumbbell: 8, machine: 20};
    const start = START[gear] || 10;
    const snapped = typeof loadableWeightKg === "function" ? loadableWeightKg(row && row.name, start) : start;
    return {weight: snapped || start, source: "gear", weightApprox: true};
  }
  function planItemFromRow(row) {
    const rawName = String(row.name).trim().slice(0, 60);
    const name = typeof planMoveName === 'function' ? planMoveName(rawName) : rawName;
    const guess = planWeightFor(name === rawName ? row : {...row, name});
    return {
      name,
      sets: Number(row.sets) > 0 ? Math.round(Number(row.sets)) : 0,
      reps: Number(row.reps) > 0 ? Math.round(Number(row.reps)) : 0,
      weight: guess.weight,
      weightSource: guess.source,
      weightApprox: guess.weightApprox === true || guess.source === "gear" || guess.source === "family" || guess.source === "inferred",
      distanceKm: Number(row.distanceKm) > 0 ? Number(row.distanceKm) : null,
      durationMin: Number(row.durationMin) > 0 ? Number(row.durationMin) : null,
      reason: String(row.reason || "").slice(0, 60),
      ...(row.note ? {note: String(row.note).slice(0, 60)} : {}),
      source: "ai",
      done: false
    };
  }
  /** 模型偶尔会裹 ```json、末尾多一个逗号、或先寒暄两句：按括号配对取数组，再宽松解析。 */
  function parseAiPlanReply(reply) {
    const text = String(reply || "").replace(/```[a-zA-Z]*/g, "").trim();
    const start = text.indexOf("[");
    if (start < 0) return [];
    let depth = 0, end = -1, inString = false, escaped = false;
    for (let i = start; i < text.length; i++) {
      const ch = text.charAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === "[") depth += 1;
      else if (ch === "]") { depth -= 1; if (!depth) { end = i; break; } }
    }
    if (end < 0) return [];
    const slice = text.slice(start, end + 1).replace(/,\s*([\]}])/g, "$1");
    let rows;
    try { rows = JSON.parse(slice); } catch { return []; }
    if (!Array.isArray(rows)) return [];
    // 组数与有氧距离都为空的行仍是合法动作（用户随后自己填），不在这里删。
    return rows.filter(row => row && String(row.name || "").trim()).slice(0, 12).map(planItemFromRow);
  }
  /**
   * 排课上下文（1.4.47）：把规则与数据在本地算成一张卡，提示词不再逐条贴原始记录。
   * 两份收益：prompt 变短（token），外发的原始数据变少（隐私）。
   */
  function compilePlanContext(date) {
    const prefs = typeof planPrefs === "function" ? planPrefs() : null;
    const profile = state.profile || {};
    const preset = typeof GOAL_PRESETS === "object" ? GOAL_PRESETS[profile.goal] : null;
    const minutes = Number(prefs && prefs.minutes) > 0 ? Number(prefs.minutes) : 45;
    const gear = prefs ? (typeof GEAR_LABELS === "object" && GEAR_LABELS[prefs.gear] ? GEAR_LABELS[prefs.gear] : prefs.gear) : null;
    const template = typeof dayTemplateNote === "function" ? dayTemplateNote(date) : "";
    const done = exercisesFor(date).filter(item => item && item.name).map(item => item.name);
    // 近 28 天有动作记录的天数：用来在等待时给用户一个真实进度（「已取 N 天记录」）。
    let recordDays = 0;
    for (let offset = 0; offset < 28; offset++) {
      if (exercisesFor(shiftDay(date, -offset)).some(item => item && item.name)) recordDays += 1;
    }
    // 只给该部位相关的基线：跨部位的历史对今天没帮助，还会把 prompt 撑长。
    // 部位判定与部位→正则表都收在 55 领域层（planPartFor / PLAN_PART_PATTERNS），这里不再另写一套。
    const family = typeof planPartFor === 'function'
      ? (PLAN_PART_PATTERNS[planPartFor(template)] || /.*/) : /.*/;
    const memory = typeof seedWeightMemoryFromHistory === "function" ? Object.values(seedWeightMemoryFromHistory()) : [];
    const baselines = memory.filter(row => row && Number(row.weight) > 0 && family.test(String(row.name || "")))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 3)
      .map(row => row.name + " " + (row.sets ? row.sets + "x" : "") + (row.reps || 8) + " " + row.weight + "kg");
    const sets = preset && preset.muscleSetsPerWeek ? preset.muscleSetsPerWeek : [6, 10];
    const reps = preset && preset.reps ? preset.reps : [8, 12];
    const rir = preset && preset.rir ? preset.rir : [1, 3];
    const lines = [
      "本次上下文（本地已按记录算好，直接按它排）：",
      "- 部位：" + (template || "按轮换"),
      "- 时长：" + minutes + " 分钟（含热身与组间休息，总组数按这个时长装）",
      "- 每部位组数：" + sets[0] + "~" + sets[1] + " 组；次数 " + reps[0] + "~" + reps[1] + "；RIR " + rir[0] + "~" + rir[1],
      "- 目标：" + (typeof GOAL_LABEL === "object" ? (GOAL_LABEL[profile.goal] || "未填") : "未填") + "；体重：" + (profile.weight || "未填") + " kg" + (gear ? "；器械：" + gear : ""),
      baselines.length ? "- 该部位基线：" + baselines.join("；") : "- 该部位基线：没有记录，按体重比例给起步重量",
      done.length ? "- 今天已记录：" + done.join("、") : "- 今天还没有训练记录"
    ];
    return {date, minutes, template, baselines, done, recordDays, sets, text: lines.join("\n")};
  }
  /**
   * 本地校验器（1.4.47）：规则搬出提示词之后，必须在这里兜住。
   * 重量落到可装档位、组数收到 1~5、超时长从末尾动作减组（至少留第一个动作）。
   */
  function validatePlanAgainstContext(plan, context) {
    if (!Array.isArray(plan)) return plan;
    for (const item of plan) {
      if (!item) continue;
      if (Number(item.weight) > 0 && typeof loadableWeightKg === "function") {
        const kg = loadableWeightKg(item.name, Number(item.weight));
        if (kg > 0) item.weight = kg;
      }
      if (Number(item.sets) > 5) item.sets = 5;
      if (!(Number(item.sets) >= 1)) item.sets = 1;
    }
    const limit = Number(context && context.minutes) > 0 ? Number(context.minutes) : 45;
    let guard = 0;
    while (typeof planMinutes === "function" && planMinutes(plan) > limit + 3 && guard < 16) {
      guard += 1;
      const shrinkable = plan.filter(item => item && !item.bodyweight && !(Number(item.distanceKm) > 0) && Number(item.sets) > 1);
      if (!shrinkable.length) break;
      const last = shrinkable[shrinkable.length - 1];
      last.sets = Number(last.sets) - 1;
    }
    return plan;
  }
  async function askAiPlan(button) {
    if (!button) return;
    if (!externalConsent()) { notice("请先到「我的 → 数据与关于」开启外部模型授权。"); return; }
    // window.QinghengStream 是单实例：同时再跑一条 AI 请求会互相覆盖，先占位。
    if (typeof claimAiChatStream === "function" && !claimAiChatStream("plan")) {
      notice("另一条 AI 请求还在进行，等它结束后再排。");
      return;
    }
    button.disabled = true;
    const original = button.textContent;
    button.textContent = "正在排…";
    showBusy("正在排今天的动作顺序…", "plan-busy");
    // 首包要等十几秒：把等待拆成可读的阶段，能用真实数字的地方就用真实数字。
    const waitStarted = Date.now();
    let planStageInfo = null;
    let planShownRows = 0;
    const tickTimer = setInterval(() => {
      if (planShownRows > 0) return; // 流式已开始，文案交给 onDelta
      const waited = Math.round((Date.now() - waitStarted) / 1000);
      if (planStageInfo && waited < 3) {
        showBusy("已取 " + (planStageInfo.recordDays || 0) + " 天记录、" + (planStageInfo.baselines.length || 0) + " 条基线，正在排…", "plan-busy");
      } else if (planStageInfo && waited < 8) {
        showBusy("正在按你的口径排（" + planStageInfo.minutes + " 分钟 · 每部位 " + planStageInfo.sets[0] + "~" + planStageInfo.sets[1] + " 组）…已等 " + waited + " 秒", "plan-busy");
      } else if (waited < 15) {
        showBusy("模型在思考，一般 10~15 秒…已等 " + waited + " 秒", "plan-busy");
      } else {
        showBusy("模型还在排，已等 " + waited + " 秒（不用重点）", "plan-busy");
      }
    }, 1000);
    // 慢的时候要说清还在等模型，别让按钮无声地停在「正在排…」。
    const slowTimer = setTimeout(() => showBusy("模型还在排，一般要半分钟左右，请再等一会儿…", "plan-busy"), 12000);
    const planBefore = aiPlanStore(activeDate) || [];
    // 流式期间收到的全文要留一份：后端 done 事件偶尔不带 reply，只剩 deltas；
    // 不给这份兜底，最后一步会解析出空清单、把刚画出来的动作全清掉（2026-11-23 用户报「排了但存不了」）。
    let streamedText = "";
    // 本地计时：慢的时候要能说清是「模型第一句就慢」还是「写得长」，别靠感觉。
    const planStarted = Date.now();
    let planFirstRowAt = 0;
    try {
      // 素材也放在 try 里：任何一步抛错都要落进 catch，不能让按钮卡死在「正在排…」。
      const prefs = typeof planPrefs === "function" ? planPrefs() : null;
      const likedMoves = [...new Set([
        ...(prefs && Array.isArray(prefs.likedMoves) ? prefs.likedMoves : []),
        ...(typeof frequentExerciseNames === 'function' ? frequentExerciseNames(28) : [])
      ])];
      const avoidMoves = prefs && Array.isArray(prefs.avoidMoves) ? prefs.avoidMoves : [];
      const profile = state.profile || {};
      const done = exercisesFor(activeDate).filter(item => item && item.name).map(item => item.name + " " + (item.sets || "") + "x" + (item.reps || ""));
      // 用户对今天的要求：原样交给模型，让它按教练视角判断要不要照办（不无条件服从）。
      const requestBox = $("#plan-request");
      const requestText = String((requestBox && requestBox.value) || "").trim().slice(0, 200);
      // 规则与数据先在本地编译成一张上下文卡；提示词不再贴原始记录（token 与隐私双赢）。
      const context = compilePlanContext(activeDate);
      planStageInfo = context;
      const library = typeof librarySummary === "function" ? librarySummary(2) : "";
      // 部位只有一个来源：与问答的「训练建议」共用 dayTemplateNote，别再各猜一次。
      const rotationText = typeof dayTemplateNote === "function" ? dayTemplateNote(activeDate) : "";
      const prompt = [
        "请为今天排一个按顺序执行的训练清单。",
        rotationText,
        "信息：目标=" + (GOAL_LABEL[profile.goal] || "未填") + "；体重=" + (profile.weight || "未填") + "kg；每周练=" + (prefs && prefs.days ? prefs.days : (plannedSessions() || "未填")) + "；分化=" + (prefs ? prefs.split : "未填") + "；器械=" + (prefs ? (typeof GEAR_LABELS === "object" && GEAR_LABELS[prefs.gear] ? GEAR_LABELS[prefs.gear] : prefs.gear) : "未填")
          + "；时长=" + (prefs ? prefs.minutes : 45) + " 分钟。"
          + (prefs && prefs.gear === "mixed" ? "器械不限，清单里混用杠铃、哑铃、器械与自重，不要只用一种。" : ""),
        context.text,
        library ? "训练规则（必须遵守）：\n" + library : "",
        (() => {
          const signal = effortSignal();
          if (!signal.text) return "";
          const rule = signal.level === "deload" ? "按降载排：每个配重动作少一组，重量不超过上次，有氧保持不变。"
            : signal.level === "push" ? "按加量排：第一个复合动作多给一组，其余保持。"
              : "按上次节奏排，不要因为一次反馈就大改。";
          return "最近强度反馈（用户自己点的）：" + signal.text + "。" + rule;
        })(),
        requestText ? "用户今天的要求（可能不专业，需要你判断）：" + requestText : "",
        likedMoves.length ? "我的常练/喜欢动作（优先安排并尽量保留在清单里）：" + likedMoves.join("、") + "。" : "",
        avoidMoves.length ? "我不想练的动作（不要主动安排；若与常练冲突，以不想练为准）：" + avoidMoves.join("、") + "。" : "",
        requestText ? "判断原则：先保目标口径（部位轮换、每周组数、时长预算）与安全。要求合理就照办；会挤爆时长、违背轮换或增加受伤风险就不照办，改成更合适的安排，并把一句不超过 40 字的原因写进第一个动作的 note 字段。没有上述情况时不要输出 note。" : "",
        "每个动作的 reason 只写一句、不超过 8 个字，写为什么排它；动作总数按上面的时长装，宁少勿多。",
        "以训练效果优先：以健身房常见基础动作和用户近期常练动作（卧推、上斜卧推、肩推、侧平举、绳索下压、高位下拉、划船、引体向上、深蹲、腿举、腿屈伸、腿弯举、硬拉/罗马尼亚硬拉、弯举等）为主；可适当安排不常练但收益明显的动作（保加利亚分腿蹲、面拉、直臂下压、高脚杯深蹲、仰卧臂屈伸），作为辅助动作且一次训练最多出现 1 个，并写清器械前缀；避免偏门花哨或风险高收益不明确的动作（Y字侧平举、借力推、早安式），除非用户近期常练或明确要求。",
        "负重（每个配重动作都必须给 weight，不要留空）：①上面有同名记录就按渐进给——上次做到 8 次以上进一档（上肢 +2.5 kg、下肢 +5 kg），6~7 次持平，5 次以下退一档；②只有同族动作的记录就按它的 85% 估；③完全没记录就按体重起步：杠铃卧推 0.5 倍体重、深蹲 0.6、硬拉 0.7、划船 0.45、肩推 0.3，哑铃按单手减半，器械取杠铃的 0.8 倍。",
      "动作名必须带器械前缀（如「杠铃卧推」「哑铃上斜卧推」「哑铃仰卧臂屈伸」「绳索下压」），不要只写「仰卧臂屈伸」这种看不出器械、容易算错配重的名字。",
      "重量要按实际健身房配重装得出来：通常杠铃 = 20 kg 空杆 + 两边对称加片（如总重 60、65、70，不给 62.5 这种装不出的数）；哑铃按常见档位（如 2.5、5、7.5、10、12.5…，不给 46 这种零数）；器械按实际配重档；宁可给常见整档也不要给无法装载的零数。",
        "自重动作（引体向上、俯卧撑、双杠臂屈伸、平板支撑、卷腹）weight 留空，用次数表达进步。",
        "只输出 JSON 数组，第一个字符是 [，不要解释、不要代码块标记。"
      ].filter(Boolean).join("\n");
      // focus:"plan" 走后端专用的「只出 JSON」提示词；tier:"fast" 会追加「最多 3 句」，与 JSON 直接冲突。
      const payload = {question: prompt, date: activeDate, webSearch: false, focus: "plan", allowExternal: true, logToHistory: false};
      let data;
      try {
        // 边流边画：模型每吐完一个动作就先出现在列表里，不用盯着空列表等整段结束。
        let streamed = "", shown = 0;
        window.QinghengStream = {onDelta: chunk => {
          if (!chunk) return;
          streamed += chunk;
          streamedText += chunk;
          const rows = partialPlanRows(streamed);
          if (rows.length > shown) {
            shown = rows.length;
            planShownRows = rows.length;
            if (!planFirstRowAt) planFirstRowAt = Date.now();
            aiPlanStore(activeDate, rows.slice(0, 12).map(planItemFromRow));
            renderAiPlan();
            showBusy("已排好 " + shown + " 个动作，继续中…", "plan-busy");
          }
        }};
        data = await api("/api/chat/stream", payload);
      } catch (streamError) {
        // 流式不可用（浏览器演示、断网、服务商不支持）：退回一次性接口，行为与旧版一致。
        // 已经画出动作时不清空：那份清单用户看得见，退回一次性接口失败也不该让它消失。
        if (!planShownRows) {
          aiPlanStore(activeDate, planBefore);
          renderAiPlan();
        }
        showBusy("模型还在排，请再等一会儿…", "plan-busy");
        data = await api("/api/chat", payload);
      } finally {
        window.QinghengStream = null;
      }
      const finalText = String(data && data.reply ? data.reply : streamedText);
      let plan = enforceMovePrefsOnPlan(validatePlanAgainstContext(applyEffortSignalToPlan(parseAiPlanReply(finalText)), context));
      if (!plan.length) {
        // done 事件没带 reply 时，退回流式期间收到的全文再解析一次。
        plan = enforceMovePrefsOnPlan(validatePlanAgainstContext(applyEffortSignalToPlan(parseAiPlanReply(streamedText)), context));
      }
      if (!plan.length) {
        // 一份都没解析出来：把原来的清单放回去，别让用户白等还丢计划。
        aiPlanStore(activeDate, planBefore);
        renderAiPlan();
        throw new Error("模型这次没有给出清单，原清单已保留；请再点一次重试。");
      }
      aiPlanStore(activeDate, plan);
      // 教练说明：模型把「为什么不完全照办」写进第一个动作的 note，单独取出来显示。
      // 优先用已解析的行（JSON.parse 已经处理过转义）；取不到再在原文里扫一遍 note 的值，
      // 手写扫描而不是正则：正则里的引号会被源码切片脚本误当成字符串边界（测试里踩过）。
      let noteText = plan.map(item => item && item.note).find(Boolean) || "";
      if (!noteText) {
        const marker = '"note"';
        const at = finalText.indexOf(marker);
        const colon = at >= 0 ? finalText.indexOf(':', at + marker.length) : -1;
        const open = colon >= 0 ? finalText.indexOf('"', colon) : -1;
        if (open >= 0) {
          let out = '', escaped = false;
          for (let i = open + 1; i < finalText.length && out.length < 120; i += 1) {
            const ch = finalText.charAt(i);
            if (escaped) { out += ch; escaped = false; continue; }
            if (ch === '\\') { escaped = true; continue; }
            if (ch === '"') break;
            out += ch;
          }
          noteText = out.trim();
        }
      }
      writePlanNote(activeDate, String(noteText || "").slice(0, 60));
      // 清单落库同时把重量记进本地记忆：下次排课同名动作直接按上次表现渐进。
      if (typeof rememberPlanWeights === "function") rememberPlanWeights(plan);
      renderAiPlan();
      // 计划只写进 aiPlanStore 不够：执行区要重新播种成可勾选的行，否则用户看到的是空表单、
      // 按「保存训练」只会提示「还没有动作可保存」——这就是「排了但存不了」的现场（2026-11-23）。
      if (typeof renderTrainingLog === "function") renderTrainingLog();
      // 今日页的「今日清单」读的是同一份数据，排完必须一起刷，否则两个页面各说各话。
      if (typeof renderAdviceOrder === "function") renderAdviceOrder();
      // 模型偶尔只回一两个动作：留着重排的入口，但要说清"这次偏少"，别让用户以为本该如此。
      const wantMinutes = Number(prefs && prefs.minutes ? prefs.minutes : 45) || 45;
      // 耗时写进提示与本地缓存：慢的时候能分开「首条就慢」和「写得长」。
      const planTotalMs = Date.now() - planStarted;
      const firstMs = planFirstRowAt ? planFirstRowAt - planStarted : null;
      // 本地校验后的真实结果也写进去：几个动作、几组、折算多少分钟、上限多少。
      const planSets = plan.reduce((sum, item) => sum + (Number(item && item.sets) || 0), 0);
      const planNeed = typeof planMinutes === "function" ? planMinutes(plan) : null;
      const timingText = "（耗时 " + (planTotalMs / 1000).toFixed(1) + " 秒" + (firstMs !== null ? "，首条 " + (firstMs / 1000).toFixed(1) + " 秒" : "") + "）";
      try { localStorage.setItem("qingheng.planTiming." + activeDate, JSON.stringify({total: planTotalMs, first: firstMs, rows: plan.length, sets: planSets, minutes: planNeed, limit: context.minutes, chars: finalText.length, at: new Date().toISOString()})); } catch {}
      if (typeof renderPlanTiming === "function") renderPlanTiming();
      if (plan.length < 3 && wantMinutes >= 30) {
        notice("模型这次只排了 " + plan.length + " 个动作，比 " + wantMinutes + " 分钟的量少；可以点「修改」补动作，或再点一次重排。" + timingText);
      } else {
        notice("已按顺序排好今天的 " + plan.length + " 个动作" + timingText + "。");
      }
    } catch (error) {
      // 失败也要留证据：toast 会消失，卡片上这行不会。
      try { localStorage.setItem("qingheng.planTiming." + activeDate, JSON.stringify({total: Date.now() - planStarted, first: null, rows: 0, error: String(error && error.message ? error.message : error).slice(0, 80), at: new Date().toISOString()})); } catch {}
      renderAiPlan();
      notice("排训练顺序失败：" + (error && error.message ? error.message : "未知错误"));
    } finally {
      clearInterval(tickTimer);
      clearTimeout(slowTimer);
      button.disabled = false;
      button.textContent = original;
      hideBusy();
      if (typeof releaseAiChatStream === "function") releaseAiChatStream("plan");
    }
  }
  function installAiPlan() {
    const ask = $("#ai-plan-ask");
    if (!ask || ask.dataset.wired) return;
    ask.dataset.wired = "1";
    ask.addEventListener("click", () => askAiPlan(ask));
    const postpone = $("#ai-plan-postpone");
    if (postpone && !postpone.dataset.wired) {
      postpone.dataset.wired = "1";
      postpone.addEventListener("click", () => {
        if (typeof postponeTodayTraining === "function") postponeTodayTraining();
      });
    }
    renderAiPlan();
  }
  /**
   * Three things the log can answer without any model call: which lift stopped moving, what to swap it
   * for, and whether this week's volume is a deload candidate. Reuses weeklyVolume() so the Monday
   * boundary and the volume formula stay in one place.
   */
  function trainingInsights() {
    const rows = typeof weeklyVolume === 'function' ? weeklyVolume() : [];
    const swaps = {'深蹲': '腿举', '卧推': '上斜哑铃卧推', '硬拉': '罗马尼亚硬拉', '划船': '引体向上', '肩推': '侧平举', '腿举': '保加利亚分腿蹲', '推举': '哑铃肩推'};
    const insights = [];
    // 负荷判定与趋势页共用 acwrFromDailyLoads，不再各算一套：卡片说「偏高」而趋势页说「正常」是最伤信任的那种不一致。
    const load = typeof acwrFromDailyLoads === 'function' && typeof dailyLoads === 'function'
      ? acwrFromDailyLoads(dailyLoads(28), activeDate) : null;
    if (load && Number.isFinite(load.ratio)) {
      if (load.flag === 'high') insights.push({tag: '负荷', text: `近 7 天训练负荷是近 4 周周均的 ${load.ratio} 倍，偏高；本周减载或安排一天完全休息`});
      else if (load.flag === 'low' && load.ratio > 0) insights.push({tag: '负荷', text: `近 7 天负荷只有平时的 ${load.ratio} 倍，偏低；停练或减量时优先保住蛋白摄入与睡眠`});
    }
    for (const row of rows) {
      if (!(row.prevVolume > 0) || row.lastVolume > row.prevVolume * 1.02) continue;
      const swap = swaps[row.name];
      insights.push({tag: '停滞', text: `${row.name} 连续两周没有进步（${fmt(row.prevVolume,0)} → ${fmt(row.lastVolume,0)} kg 容量）${swap ? `，可以换成 ${swap} 练 4~6 周` : ''}`});
    }
    let last = 0, prev = 0;
    for (const row of rows) {last += row.lastVolume; prev += row.prevVolume;}
    if (prev > 0 && last > prev * 1.25) insights.push({tag: '容量', text: `本周总容量比上周高 ${fmt((last / prev - 1) * 100, 0)}%；如果连着两周都这样，下周减量 40% 当 deload`});
    if (!insights.length) {
      const trained = trainedOn(localDate());
      insights.push({tag: '状态', text: trained ? '今天已训练；容量连续两周上升，说明渐进超负荷在生效。' : '今天还没记录训练；练完记一条，下周就能看出哪个动作停了。'});
    }
    return insights.slice(0, 3);
  }
  /** Renders those insights into the 今天-page training card. */
  function renderTrainingInsights() {
    const box = $('#training-advice-insights');
    if (!box) return;
    box.innerHTML = trainingInsights().map(item =>
      `<div class="adv-insight"><span class="adv-insight-tag">${esc(item.tag)}</span><p>${esc(item.text)}</p></div>`
    ).join('');
  }
  /** 流式期间只认已经闭合的 {...}，先画出来；最后仍以完整数组为准。 */
  function partialPlanRows(text) {
    const source = String(text || "");
    const start = source.indexOf("[");
    if (start < 0) return [];
    const rows = [];
    let depth = 0, objStart = -1, inString = false, escaped = false;
    for (let i = start; i < source.length; i++) {
      const ch = source.charAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === "{") { if (depth === 0) objStart = i; depth += 1; }
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0 && objStart >= 0) {
          try {
            const row = JSON.parse(source.slice(objStart, i + 1));
            if (row && String(row.name || "").trim()) rows.push(row);
          } catch { }
          objStart = -1;
        }
      }
    }
    return rows;
  }

  let lastTrainingReply = "";
  /**
   * 替换「今天的训练计划」（只写 aiPlanStore，不写 /api/habits）：
   * 问答 → 练什么 生成的是待练排班，练完勾选保存才计入已完成/已记录训练。
   * 已完成的计划项（done:true）保留；支持一键撤销恢复替换前计划。
   */
  function replaceTodayPlanWithAdvice(items) {
    const wanted = (Array.isArray(items) ? items : []).filter(item => item && String(item.name || '').trim());
    if (!wanted.length) { notice('没有可替换的计划动作。', true); return false; }
    const previousPlan = aiPlanStore(activeDate);
    const prevList = Array.isArray(previousPlan) ? previousPlan.map(item => ({...item})) : [];
    const preservedDone = prevList.filter(item => item && item.done === true);
    const doneNames = new Set(preservedDone.map(item => String(item.name || '').trim()));
    const prevDraft = (typeof trainingDrafts !== 'undefined' && trainingDrafts && typeof trainingDrafts.get === 'function')
      ? trainingDrafts.get(activeDate) : null;
    const draftHasDone = Array.isArray(prevDraft) && prevDraft.some(row => row && Array.isArray(row.setDetails) && row.setDetails.some(set => set && set.done === true));
    const nextPlan = preservedDone.slice();
    const added = [];
    for (const item of wanted) {
      const name = String(item.name).trim().slice(0, 60);
      if (!name || doneNames.has(name)) continue;
      const rawWeight = number(item.weight);
      const weight = typeof isBodyweightMove === 'function' && isBodyweightMove(name) && rawWeight !== null && rawWeight <= 0 ? null : rawWeight;
      const entry = {
        name,
        sets: number(item.sets) === null ? null : number(item.sets),
        reps: number(item.reps) === null ? null : number(item.reps),
        weight,
        done: false
      };
      if (item.cardio === true) entry.cardio = true;
      if (item.bodyweight === true) entry.bodyweight = true;
      if (number(item.distanceKm) !== null) entry.distanceKm = number(item.distanceKm);
      if (number(item.durationMin) !== null) entry.durationMin = number(item.durationMin);
      if (item.note) entry.note = String(item.note).slice(0, 80);
      nextPlan.push(entry);
      doneNames.add(name);
      added.push(name);
    }
    aiPlanStore(activeDate, nextPlan);
    if (typeof clearSeedMuted === 'function') clearSeedMuted(activeDate);
    if (!draftHasDone && typeof forgetTrainingDraft === 'function') forgetTrainingDraft(activeDate);
    if (typeof renderAiPlan === 'function') renderAiPlan();
    if (typeof renderTrainingLog === 'function') renderTrainingLog();
    if (typeof renderAdviceOrder === 'function') renderAdviceOrder();
    const savedCompleted = (typeof exercisesFor === 'function' ? exercisesFor(activeDate) : []).filter(item => typeof trainingRowIsCompleted === 'function' && trainingRowIsCompleted(item)).length;
    notice('已替换今天的训练计划：' + (added.length ? added.join('、') : '未新增动作') + (savedCompleted ? '（已记录的 ' + savedCompleted + ' 个已完成动作保持不变）' : '') + '。未计入已完成训练，练完勾选保存即可。', false, {
      label: '撤销',
      run: () => {
        aiPlanStore(activeDate, Array.isArray(previousPlan) ? prevList : null);
        if (!draftHasDone && prevDraft && typeof trainingDrafts !== 'undefined' && trainingDrafts && typeof trainingDrafts.set === 'function') {
          trainingDrafts.set(activeDate, prevDraft);
        }
        if (typeof renderAiPlan === 'function') renderAiPlan();
        if (typeof renderTrainingLog === 'function') renderTrainingLog();
        if (typeof renderAdviceOrder === 'function') renderAdviceOrder();
        notice('已撤销，恢复替换前的训练计划。');
      }
    });
    return true;
  }

  let lastTrainingActions = [];
  let lastTrainingActionsDate = "";
  function installTrainingAdvice() {
    const form = $('#training-advice-form'), input = $('#training-advice-input');
    const answerBox = $('#training-advice-answer'), feedbackBox = $('#training-advice-feedback'), chips = $('#training-advice-chips');
    if (!form || !input) return;
    const presets = ['今天练什么最划算？', '只有 40 分钟，怎么排？', '昨晚没睡好，今天强度怎么调？'];
    if (chips) chips.innerHTML = presets.map((text, index) => `<button type="button" class="button subtle" data-training-preset="${index}">${esc(text)}</button>`).join('');
    if (chips) chips.addEventListener('click', event => {
      const button = event.target.closest('[data-training-preset]');
      if (!button) return;
      input.value = presets[Number(button.dataset.trainingPreset)] || '';
      input.focus();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const question = input.value.trim() || (adviceImage ? '结合这张照片给今天的训练建议。' : '');
      if (adviceImageBusy) {feedback(feedbackBox, '照片还在压缩，请稍等一下。', true); return;}
      if (!question) {feedback(feedbackBox, '先写一句要问的训练问题。', true); return;}
      if (!externalConsent()) {feedback(feedbackBox, '请先到「我的 → 数据与关于」开启外部模型授权。', true); return;}
      if (adviceImage && (state.settings.apiConfigured !== true || state.settings.visionEnabled !== true || !state.settings.visionModel)) {feedback(feedbackBox, '带照片提问需要先开启图片识别：请到「我的 → AI 与提醒」打开识图。', true); return;}
      if (!navigator.onLine) {feedback(feedbackBox, '当前离线；可先记录数据，联网后再问。', true); return;}
      if (typeof claimAiChatStream === 'function' && !claimAiChatStream('advice')) {feedback(feedbackBox, '另一条 AI 请求还在进行，等它结束后再问。', true); return;}
      uiHaptic('light');
      feedback(feedbackBox, '正在生成…');
      const button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      const submittedImage = adviceImage, submittedPhotoMeta = photoMeta(advicePhotoMeta);
      // P0：部位与「排今天」同源。dayTemplateNote 在没有周计划时给空串，问题照原样发。
      const adviceDate = activeDate;
      const templateNote = typeof dayTemplateNote === 'function' ? dayTemplateNote(adviceDate) : '';
      const movePref = typeof planPrefs === 'function' ? planPrefs() : null;
      const likedMoves = [...new Set([
        ...(movePref && Array.isArray(movePref.likedMoves) ? movePref.likedMoves : []),
        ...(typeof frequentExerciseNames === 'function' ? frequentExerciseNames(28) : [])
      ])];
      const avoidMoves = movePref && Array.isArray(movePref.avoidMoves) ? movePref.avoidMoves : [];
      const moveNote = [likedMoves.length ? '我的常练/喜欢动作（优先安排）：' + likedMoves.join('、') + '。' : '',
        avoidMoves.length ? '我不想练的动作（不要主动安排；若与常练冲突，以不想练为准）：' + avoidMoves.join('、') + '。' : ''].filter(Boolean).join(' ');
      const questionWithNote = [templateNote, moveNote, question].filter(Boolean).join('\n');
      // 训练建议走流式，和问答页一样能看到「正在思考…」与逐字输出；不支持时退回一次性接口。
      const payload = {question: questionWithNote, focus: 'training', date: adviceDate, allowExternal: true, anchors: anchorSummary(), preferences: readPreferences(), webSearch: false, logToHistory: false, ...(submittedImage ? {image: submittedImage, ...submittedPhotoMeta} : {})};
      try {
        let data = null;
        if (answerBox) {answerBox.hidden = false; answerBox.innerHTML = '';}
        const trainingStreamView = raw => {
          const cut = raw.indexOf(TRAINING_JSON_MARKER);
          return cut >= 0 ? raw.slice(0, cut).trimEnd() : raw;
        };
        try {
          data = await streamInto(answerBox, payload, '模型正在思考…', trainingStreamView);
        } catch (streamError) {
          feedback(feedbackBox, '流式输出不可用，正在一次性生成…');
          data = await api('/api/chat', payload);
        }
        const reply = String(data && data.reply || '').trim();
        if (!reply) throw new Error('模型没有返回可读的回答，请重试。');
        const parsedAdvice = parseTrainingStructuredReply(reply);
        const prose = parsedAdvice.prose || (parsedAdvice.actions.length ? '已按今天的训练给出下面的排班，核对后可替换今天的训练。' : reply.replace(TRAINING_JSON_MARKER, '').trim());
        lastTrainingActions = parsedAdvice.actions;
        lastTrainingActionsDate = adviceDate;
        if (answerBox) {
          answerBox.hidden = false;
          answerBox.innerHTML = insightCardHtml({
            answer: prose,
            label: '训练教练',
            training: true,
            fullByDefault: true,
            long: false,
            hideAction: true,
            extraFoot: '<div class="button-row" id="training-advice-addrow"><button type="button" class="button subtle" id="training-advice-add">用建议替换今天的计划</button></div>',
            after: trainingActionsHtml(parsedAdvice.actions, {source: parsedAdvice.source})
          });
          lastTrainingReply = prose;
          if (typeof saveLastTrainingAdvice === 'function') saveLastTrainingAdvice(question, prose, parsedAdvice.actions, parsedAdvice.source, adviceDate);
          try {
            await api('/api/chatlog', {entry: {date: adviceDate, question, answer: prose, focus: 'training', trainingActions: parsedAdvice.actions}});
            await loadState({quiet: true});
          } catch {}
          if (typeof renderLastChat === 'function') renderLastChat();
          clearAdviceImage();
          nextFrame(() => {if (answerBox.isConnected) uiScrollIntoView(answerBox, {block: 'start'});});
          const addButton = $("#training-advice-add");
          if (addButton) addButton.addEventListener("click", async () => {
            if (lastTrainingActionsDate && lastTrainingActionsDate !== activeDate) { notice("训练建议是按 " + lastTrainingActionsDate + " 生成的；当前查看日期已切到 " + activeDate + "，请重新获取建议或切回该日期。", true); return; }
            const parsed = Array.isArray(lastTrainingActions) && lastTrainingActions.length ? lastTrainingActions : normalizeTrainingActions(parseExercisesFromText(lastTrainingReply));
            if (!parsed.length) { notice("这段回答里没有识别到带组次的动作写法，可以在训练日志里手动记。", true); return; }
            const existingPlan = (typeof aiPlanStore === 'function' ? aiPlanStore(activeDate) : null) || [];
            const pendingPlan = existingPlan.filter(item => item && item.name && item.done !== true);
            const completedRows = exercisesFor(activeDate).filter(item => typeof trainingRowIsCompleted === 'function' && trainingRowIsCompleted(item));
            const minutes = typeof planMinutes === 'function' ? planMinutes(parsed) : 0;
            const itemsHtml = parsed.map((item, index) => `<li><span class="training-apply-no">${index + 1}</span><div><strong>${esc(item.name)}</strong><span class="training-apply-dose">${item.cardio ? [item.durationMin ? item.durationMin + ' 分钟' : '', item.distanceKm ? item.distanceKm + ' km' : ''].filter(Boolean).join(' · ') || '有氧' : (item.sets ? item.sets + ' 组' : '') + (item.reps ? ' × ' + item.reps + ' 次' : '')}</span><small>${item.cardio ? '有氧' : (item.bodyweight ? '自重' : (item.weight ? item.weight + ' kg' : '负重待填'))}</small></div></li>`).join('');
            const planNote = pendingPlan.length
              ? `<p class="training-apply-current">会替换原训练计划里的 ${pendingPlan.length} 个未完成动作：${esc(pendingPlan.map(item => item.name).slice(0, 4).join('、'))}${pendingPlan.length > 4 ? ' 等' : ''}。</p>`
              : '<p class="training-apply-current">会设为今天的训练计划（待练排班）。</p>';
            const completedNote = completedRows.length
              ? `<p class="training-apply-current">已记录的 ${completedRows.length} 个已完成动作（${esc(completedRows.map(item => item.name).slice(0, 4).join('、'))}${completedRows.length > 4 ? ' 等' : ''}）保持不变。</p>`
              : '';
            const scheduleHtml = `<div class="training-apply-schedule"><p class="training-apply-kicker">今日训练计划 · 待练排班${minutes ? ' · 约 ' + minutes + ' 分钟' : ''}</p><ol class="training-apply-list">${itemsHtml}</ol>${planNote}${completedNote}<p class="training-apply-note">不会直接计入已完成训练记录；在「记录 → 训练」里勾选并结束训练后才落库。未写 kg 的负重留空，训练时按实际填写。</p></div>`;
            const go = await askConfirm("将用这 " + parsed.length + " 个动作替换今天的训练计划：",
              {title: "替换今天的训练计划", ok: pendingPlan.length ? "替换未完成计划" : "设为今天的计划", cancel: "先不替换", bodyHtml: scheduleHtml});
            if (!go) return;
            addButton.disabled = true;
            try { replaceTodayPlanWithAdvice(parsed); } finally { addButton.disabled = false; }
          });
        }
        feedback(feedbackBox, '');
      } catch (error) {
        feedback(feedbackBox, error.message, true);
      } finally {
        if (button) button.disabled = false;
        if (typeof releaseAiChatStream === 'function') releaseAiChatStream('advice');
      }
    });
  }
/* Fragment 90-trends-settings -- 趋势与设置层（2026-11-27 Phase 3，从 70-rest 迁入）
 * 趋势面板、外观皮肤、我的页抽屉、数据管理与偏好编辑。
 */

  function renderHub() {
    const version = $('#about-version');
    if (version) version.textContent = `v${APP_VERSION}`;
    const profile = state.profile || {};
    const targets = $('#hub-summary-targets');
    if (targets) {
      const calorie = number(profile.calorieTarget);
      // Same source as the 今天 page: a lean plan must not be summarised with the recomp ranges.
      const range = intakeRangeForDate();
      targets.textContent = !range.unset && calorie !== null
        ? `${GOAL_LABEL[profile.goal] || '目标'} · 训练日 ${fmt(range.trainingDay.min,0)}~${fmt(range.trainingDay.max,0)} · 休息日 ${fmt(range.restDay.min,0)}~${fmt(range.restDay.max,0)} kcal`
        : '尚未测算 · 填写身高体重与目标后自动算出';
    }
    const model = $('#hub-summary-model');
    if (model) {
      const settings = state.settings || {};
      const provider = ({deepseek: 'DeepSeek', bai: 'B.AI', siliconflow: '硅基流动'})[settings.provider] || 'DeepSeek';
      model.textContent = settings.apiConfigured === true ? `${provider} · 已接入${settings.visionEnabled === true ? ' · 含识图' : ''}` : '尚未接入 · 记录与本地估算不受影响';
    }
    const about = $('#hub-summary-about');
    if (about) about.textContent = `v${APP_VERSION} · 作者与许可`;
  }

  /** 只留用户读得懂的一行：应用版本 + 口径 + 冷启动；备份与签名各自有出处，不在这里堆。 */
  async function loadVersions() {
    const box = $('#version-info');
    if (!box) return;
    try {
      const info = await api('/api/versions');
      const coldStart = number(info?.coldStartMs) ?? 0;
      box.innerHTML = `<span>应用 <b>v${esc(info?.appVersion || APP_VERSION)}</b> · 提示词 v${fmt(info?.promptVersion, 0)} · 口径 v${fmt(info?.rulesVersion, 0)}</span>`
        + (coldStart > 0 ? `<span>冷启动 <b>${fmt(coldStart, 0)}</b> ms</span>` : '')
        + (info?.official === false ? '<span>非官方构建 <b>签名不符</b></span>' : '');
    } catch (error) {
      box.textContent = error.message;
    }
  }

  /** 夜间是显式选择：全程账本 + 暗色令牌，不再看系统深浅色。 */
  function skinForPage(base, tab) {
    if (base === 'night') return 'ledger';
    if (base !== 'paper' && base !== 'ledger') base = 'paper';
    return base;
  }

  function currentSkin() {
    // 默认纸感；历史存过 auto 的用户按「夜间」处理，因为自动模式已移除（不再依赖系统深浅色）。
    try {
      const saved = localStorage.getItem(SKIN_KEY);
      if (saved === 'auto') return 'night';
      return SKINS.includes(saved) ? saved : 'paper';
    } catch (error) { return 'paper'; }
  }

  function applySkin(name, persist = true) {
    const choice = SKINS.includes(name) ? name : 'paper';
    const skin = skinForPage(choice, document.documentElement.dataset.tab || 'today');
    // 暗色不再跟系统走：[data-theme="dark"] 是唯一的暗色开关，由「夜间」这个显式选择驱动。
    const night = choice === 'night';
    document.documentElement.dataset.skin = skin;
    document.documentElement.dataset.skinChoice = choice;
    document.documentElement.dataset.theme = night ? 'dark' : 'light';
    if (persist) { try { localStorage.setItem(SKIN_KEY, choice); } catch (error) {} }
    const tag = $('#skin-tag'); if (tag) tag.textContent = night ? '夜间 · ledger' : skin;
    // 系统状态栏颜色跟随皮肤：夜间用暗底，其余保持浅绿。
    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute('content', night ? '#141719' : '#eaf4ed');
    for (const button of $$('[data-skin-pick]')) button.setAttribute('aria-pressed', String(button.dataset.skinPick === choice));
    return skin;
  }

  function installSkinPicker() {
    const chatSearch = $("#chat-search");
    if (chatSearch && !chatSearch.dataset.wired) {
      chatSearch.dataset.wired = "1";
      chatSearch.addEventListener("input", () => {
        // 每个按键都整段重建问答记录，长历史下会卡；停顿 180ms 后只渲染一次。
        chatQuery = chatSearch.value.trim();
        clearTimeout(chatSearchTimer);
        chatSearchTimer = setTimeout(() => {resetChatPaging(); renderChat();}, 180);
      });
    }
    if (typeof renderLastChat === "function") renderLastChat();
    if (typeof installWeightCalc === "function") installWeightCalc();
    if (typeof installPlanPrefs === "function") installPlanPrefs();
    if (typeof installExerciseGuide === "function") installExerciseGuide();
    if (typeof installUsagePanel === "function") installUsagePanel();
    if (typeof installAiPlan === "function") installAiPlan();
    if (typeof installSegmentKeys === "function") installSegmentKeys();
    if (typeof installPhotoEntry === "function") installPhotoEntry();
    applySkin(currentSkin(), false);
    // 系统深浅色不再影响皮肤：夜间是用户显式选择的开关。
    for (const button of $$('[data-skin-pick]')) {
      button.addEventListener('click', () => { applySkin(button.dataset.skinPick); notice('外观已切换为「' + ({paper: '纸感', ledger: '账本', night: '夜间'}[button.dataset.skinPick] || '纸感') + '」。'); });
    }
  }

  async function loadStorageStatus(remirror = false) {
    const node = $('#storage-status');
    if (node) node.textContent = remirror ? '正在重新镜像…' : '正在读取存储状态…';
    try {
      const data = await api(remirror ? '/api/storage-remirror' : '/api/storage-status', remirror ? {} : undefined);
      if (!node) return data;
      const json = data?.json || {}, sqlite = data?.sqlite || {};
      // 用户语言的主行：只说「记录在哪、有多少、备份了没」；JSON/SQLite 细节留在技术细节折叠里。
      const summaryNode = $('#storage-summary');
      if (summaryNode) {
        const label = {meals:'餐食', measurements:'身体', habits:'习惯', chats:'问答'};
        const plain = Object.keys(json).map(key => `${label[key] || key} ${json[key]}`);
        const files = number(data?.autoBackup?.files);
        summaryNode.textContent = `本机：${plain.join(' · ')}${files ? `；自动备份 ${files} 份` : ''}。`;
      }
      const when = number(data?.lastMirroredAt) !== null
        ? new Date(Number(data.lastMirroredAt)).toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'})
        : '尚未镜像';
      // 一行说清：镜像是否一致、什么时候做的、出过什么错；不再罗列两份计数。
      node.textContent = `${data?.parity === true ? '镜像一致' : '镜像不一致，点「重建镜像」'} · 镜像于 ${when}`
        + (data?.lastError ? ` · 最近错误：${data.lastError}` : '')
        + ' · JSON 为权威，SQLite 只作同步副本';
      return data;
    } catch (error) {
      if (node) node.textContent = error.message;
      return null;
    }
  }

  /**
   * 我的 is a list of entries, so the low-frequency block is one too: 数据管理 opens its own
   * sub-page exactly like 模型连接 (same .subpage shell, same 21px hub icon, same back header)
   * instead of unfolding a second-level details inside the list.
   */
  function installProfileMore() {
    const hub = $('#profile-hub');
    if (!hub) return;
    // 每个入口一枚专属图标：人像+靶心、AI 火花、铃铛、便签、皮肤半明暗、齿轮、数据库、叶子。
    // 图标取自 Lucide（MIT），统一 24 网格 / 1.8 描边 / currentColor，八个入口各司其职。
    // 轻衡自有图形语言：1.7 圆头描边 + 每枚一块实心墨块 + 右下角品牌小墨点（账本里的「已记录」点）。
    // 轻衡自有图形语言：1.7 圆头描边 + 每枚一块实心墨块 + 右下角品牌小墨点（账本里的「已记录」点）。
    // 图标规格：24 网格 / 1.5 描边 / 圆头 / 以线为主；实心只留一个微型记号（≤1.1r），圆角统一 2.5。
    // 以 24px 实际显示为准：主体撑满 16–17 单位，内部细节 ≤2 条线，实心只做小记号。
    const PROFILE_ICONS = {
      targets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="7.9" r="3.6"/><path d="M3.9 20.6v-.7a4.9 4.9 0 0 1 4.9-4.9h4.6a4.9 4.9 0 0 1 4.9 4.9v.7"/><circle cx="18.9" cy="5.7" r="1.2" fill="currentColor" stroke="none"/></svg>',
      model: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.2" y="8.8" width="11.2" height="11.2" rx="2.6"/><path d="M18.4 3.4v5M15.9 5.9h5"/><path d="M8.8 11.6v4.8M6.4 14.4h4.8" stroke-width="1.5" opacity=".5"/></svg>',
      push: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.4 16.8c1.5-1.6 2.4-3.5 2.4-5.9a4.2 4.2 0 0 1 8.4 0c0 2.4.9 4.3 2.4 5.9Z"/><path d="M9.9 19.6a2.1 2.1 0 0 0 4.2 0"/><circle cx="12" cy="16.8" r="1.25" fill="currentColor" stroke="none"/></svg>',
      prefs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.6" y="3.6" width="12.4" height="16.8" rx="2.6"/><path d="M8.2 8.4h5.4M8.2 12.4h5.4"/><path d="M17 6.4v11.2" stroke-width="1.5" opacity=".45"/></svg>',
      appearance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 8.4v3.9l2.8 2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4Z" fill="currentColor" stroke="none"/></svg>',
      more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.1"/><path d="M12 3.4v3M12 17.6v3M3.4 12h3M17.6 12h3M5.9 5.9l2.1 2.1M16 16l2.1 2.1M18.1 5.9L16 8M8 16l-2.1 2.1"/><circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none"/></svg>',
      data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.8" y="7.6" width="16.4" height="13" rx="2.6"/><path d="M3.8 11.8h16.4"/><path d="M12 14.4v3.4M9.9 16.2l2.1 2 2.1-2" stroke-width="1.5"/></svg>',
      about: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 9.2c0-3.6-3.8-5.9-8.3-4.9-4 1-6.3 4.2-6.1 8.2.2 3.7 3.1 6.4 6.9 6.4 3.9 0 7.5-4.6 7.5-9.7Z"/><path d="M6.4 19.4c1-4.4 4-7.6 8.4-9.6"/></svg>'
    };
    installActionIcons();
    Object.entries(PROFILE_ICONS).forEach(([id, markup]) => {
      const node = hub.querySelector(`[data-subpage-open="${id}"] .hub-icon`);
      if (node && markup) node.innerHTML = markup;
    });
    const appearance = $("#subpage-appearance");
    // 外观页只留「查看相关」的东西：外观皮肤 + 默认餐次。
    const anchor = $('#meal-window-card');
    const skin = $('#skin-card');
    if (appearance && skin && anchor) appearance.insertBefore(skin, anchor);
    // 重新设置档案是档案页里的一节（1.4.52 起不再单独成卡）。
    const restart = $('#targets-restart-slot');
    const restartButton = $('#restart-onboarding');
    if (restartButton && restart) restart.append(restartButton);
  }

  /**
   * 全 App 的实用操作按钮各配一枚语义图标（今天 / 记录 / 问答 / 我的 / 弹窗）：
   * 只做一次、幂等，不改按钮文字与事件绑定；文字会被 JS 整段重写的按钮不在此列。
   */
  function installActionIcons() {
    const map = {
      // 我的
      'recalc-target': 'calc', '#profile-form button[type=submit]': 'check',
      '#settings-form button[type=submit]': 'check', 'connection-check': 'link', 'key-info': 'key',
      'usage-refresh': 'refresh', 'usage-topup': 'external', 'usage-clear': 'trash',
      '#push-form button[type=submit]': 'check', 'push-test': 'reminder', 'query-push-history': 'search', 'refresh-push-history': 'search',
      'meal-window-save': 'check', 'meal-window-reset': 'restore', 'preference-add': 'plus', 'preference-cancel': 'close',
      'export-data': 'download', 'import-data-button': 'upload', 'export-markdown': 'evidence', 'export-vision-eval': 'evidence',
      'storage-refresh': 'refresh', 'storage-remirror': 'refresh', 'backup-restore': 'restore', 'data-check-refresh': 'refresh',
      'open-project-page': 'external', 'restart-onboarding': 'edit',
      // 记录 · 饮食
      'food-lookup-open': 'search', '#food-lookup-form button[type=submit]': 'search', 'food-lookup-cancel': 'close',
      'remove-image': 'close', 'remove-image2': 'close', 'confirm-estimate': 'check', 'calibrate-foods': 'search', 'cancel-estimate': 'close',
      '#item-recalc-form button[type=submit]': 'calc', 'item-recalc-cancel': 'close', 'undated-meals-apply': 'check',
      // 记录 · 身体与习惯
      '#measurement-form button[type=submit]': 'check', '#habit-form button[type=submit]': 'check',
      'scale-photo': 'camera', 'habit-quick-edit': 'edit',
      // 记录 · 训练
      'pref-save': 'check', 'pref-regen': 'refresh', 'plan-explain-open': 'evidence',
      'training-repeat': 'restore', 'training-clear-saved': 'trash', 'weight-calc': 'calc', 'weight-fill': 'check',
      // 今天与问答
      'render-error-retry': 'refresh', 'chat-clear': 'trash', 'chat-image-remove': 'close', 'advice-image-remove': 'close'
    };
    for (const [key, name] of Object.entries(map)) {
      const node = document.querySelector(key.startsWith('#') ? key : `[id="${key}"]`);
      if (!node || node.dataset.buttonIcon === name || typeof uiIcon !== 'function') continue;
      node.insertAdjacentHTML('afterbegin', `<span class="btn-icon" aria-hidden="true">${uiIcon(name)}</span>`);
      node.dataset.buttonIcon = name;
      node.classList.add('has-btn-icon');
    }
  }

  /**
   * Trends also grew into one long column. Same segmented treatment, plus a diet card that the page
   * never had (it only showed weight, volume and body composition).
   */
  function installTrendPanels() {
    const view = $('#view-trends');
    if (!view || $('#trends-tabs')) return;
    const cards = [...view.querySelectorAll('article.card')];
    const cardFor = heading => cards.find(card => $('h2', card)?.textContent.trim() === heading);
    const host = $('.record-grid', view) || view;
    const panels = [
      {key: 'weight', label: '体重', headings: ['体重变化', '上周回看', '本周小实验', '身体成分对照', '身体记录明细'], foldedHeadings: ['身体记录明细']},
      {key: 'diet', label: '饮食', headings: [], extra: true},
      {key: 'training', label: '训练', headings: ['训练容量（渐进超负荷）']}
    ];
    const bar = document.createElement('div');
    bar.className = 'segment-bar segment-bar--capsule';
    bar.id = 'trends-tabs';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '趋势分类');
    bar.innerHTML = panels.map(panel => `<button type="button" class="segment" role="tab" data-trends-panel="${panel.key}">${panel.label}</button>`).join('');
    // The trends view has no .record-grid wrapper, so the bar goes inside the view itself; inserting it
    // beside the section put a stray segmented bar at the bottom of the records page.
    const heading = $('.page-heading', view);
    if (heading) heading.after(bar); else view.prepend(bar);
    for (const panel of panels) {
      const container = document.createElement('div');
      container.className = 'record-panel';
      container.id = 'trend-panel-' + panel.key;
      container.dataset.panel = panel.key;
      let more = null;
      for (const heading of panel.headings) {
        const card = cardFor(heading);
        if (!card) continue;
        if (panel.foldedHeadings?.includes(heading)) {
          if (!more) {
            more = document.createElement('details');
            more.className = 'panel-more';
            const summary = document.createElement('summary');
            summary.textContent = panel.key === 'weight' ? '更多身体数据' : '更多趋势';
            more.append(summary);
            container.append(more);
          }
          more.append(card);
        } else {
          container.append(card);
        }
      }
      if (panel.extra) container.append(dietTrendCard());
      host.append(container);
    }
    // 2026-11-24：趋势页也记住上次看的那一段（与记录页同一条约定）。
    const savedTrend = (() => { try { return localStorage.getItem(TREND_PANEL_STORAGE); } catch { return null; } })();
    switchTrendPanel(['weight', 'diet', 'training'].includes(savedTrend) ? savedTrend : 'weight');
    bar.addEventListener('click', event => {
      const button = event.target.closest('[data-trends-panel]');
      if (button) switchTrendPanel(button.dataset.trendsPanel);
    });
    bar.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const buttons = $$('[data-trends-panel]', bar).filter(button => !button.hidden);
      const current = buttons.indexOf(document.activeElement);
      if (current < 0) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
        : (current + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].focus();
      switchTrendPanel(buttons[next].dataset.trendsPanel);
    });
    installTrendRangeCapsule();
  }

  function installTrendRangeCapsule() {
    const select = $('#trend-range');
    if (!select || $('#trend-range-capsules')) return;
    const picker = select.closest('.range-picker') || select.parentElement;
    if (!picker) return;
    picker.classList.add('has-capsule');
    const labels = {7: '7 天', 30: '30 天', 90: '90 天', all: '全部'};
    const group = document.createElement('div');
    group.id = 'trend-range-capsules';
    group.className = 'capsule-segments';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', '观察范围');
    group.innerHTML = [...select.options].map(option => `<button type="button" class="capsule-segment" role="radio" data-range-value="${esc(option.value)}" aria-checked="false">${esc(labels[option.value] || option.textContent)}</button>`).join('');
    picker.append(group);
    const sync = () => {
      const buttons = $$('.capsule-segment', group);
      buttons.forEach(button => {
        const active = button.dataset.rangeValue === select.value;
        button.setAttribute('aria-checked', active ? 'true' : 'false');
        button.classList.toggle('is-active', active);
        button.tabIndex = active ? 0 : -1;
      });
      const index = Math.max(0, buttons.findIndex(button => button.classList.contains('is-active')));
      group.style.setProperty('--seg-index', String(index));
      group.style.setProperty('--seg-count', String(Math.max(1, buttons.length)));
    };
    group.addEventListener('click', event => {
      const button = event.target.closest('[data-range-value]');
      if (!button) return;
      if (select.value !== button.dataset.rangeValue) {select.value = button.dataset.rangeValue; select.dispatchEvent(new Event('change', {bubbles:true}));}
      sync();
    });
    group.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const buttons = $$('.capsule-segment', group);
      const current = buttons.indexOf(document.activeElement);
      if (current < 0) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
        : (current + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].focus();
      buttons[next].click();
    });
    select.addEventListener('change', sync);
    sync();
  }

  function switchTrendPanel(key) {
    const wanted = ['weight', 'diet', 'training'].includes(key) ? key : 'weight';
    const target = wanted === 'training' && !trainingEnabled() ? 'weight' : wanted;
    for (const panel of ['weight', 'diet', 'training']) {
      const node = $('#trend-panel-' + panel);
      if (node) node.hidden = panel !== target;
    }
    for (const button of $$('[data-trends-panel]')) {
      const active = button.dataset.trendsPanel === target;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.classList.toggle('active', active);
      if (button.dataset.trendsPanel === 'training') button.hidden = !trainingEnabled();
    }
    const bar = $('#trends-tabs');
    if (bar) {
      const visible = $$('[data-trends-panel]', bar).filter(button => !button.hidden);
      const index = Math.max(0, visible.findIndex(button => button.dataset.trendsPanel === target));
      bar.style.setProperty('--seg-index', String(index));
      bar.style.setProperty('--seg-count', String(Math.max(1, visible.length)));
    }
    try { localStorage.setItem(TREND_PANEL_STORAGE, target); } catch {}
    if ($('#trend-panel-training')?.hidden !== false) { /* no-op, keeps the guard explicit */ }
  }

  // ---- 迁移到新手机：导出附带计数与校验和，导入时自动核对 ---------------------------------------
  /** Key-sorted JSON，校验和不受 org.json 与 JS 之间键序差异影响。 */
  function stableStringify(value) {
    if (value === undefined) return 'null';
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
    const keys = Object.keys(value).sort();
    return '{' + keys.map(key => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}';
  }

  function fnv1a(text) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 0x01000193) >>> 0; }
    return ('0000000' + hash.toString(16)).slice(-8);
  }

  function migrationPayload(data) {
    return stableStringify({profile: data.profile ?? null, measurements: data.measurements ?? [],
      meals: data.meals ?? [], habits: data.habits ?? [], chats: data.chats ?? []});
  }

  function buildMigrationMeta(data) {
    return {app: 'qingheng', kind: 'migration', appVersion: APP_VERSION, exportedAt: new Date().toISOString(),
      counts: {measurements: (data.measurements || []).length, meals: (data.meals || []).length,
        habits: (data.habits || []).length, chats: (data.chats || []).length},
      checksum: fnv1a(migrationPayload(data))};
  }

  function migrationCounts(data) {
    return {measurements: (data.measurements || []).length, meals: (data.meals || []).length,
      habits: (data.habits || []).length, chats: (data.chats || []).length};
  }

  function preferenceMetaText(row) {
    const source = PREFERENCE_SOURCE_LABEL[row.source] || PREFERENCE_SOURCE_LABEL.manual;
    const date = row.updatedAt ? row.updatedAt.slice(0, 10) : '';
    return source + (date ? ' · ' + date : '');
  }

  function syncPreferenceEditor() {
    const add = $('#preference-add'), cancel = $('#preference-cancel');
    if (add) add.textContent = editingPreferenceIndex >= 0 ? '保存修改' : '记住这条';
    if (cancel) cancel.hidden = editingPreferenceIndex < 0;
  }

  function resetPreferenceEditor() {
    editingPreferenceIndex = -1;
    const input = $('#preference-input'), feedback = $('#preference-feedback');
    input?.closest('article.card')?.classList.remove('is-editing-preference');
    if (input) input.value = '';
    if (feedback) feedback.textContent = '';
    syncPreferenceEditor();
  }

  function beginPreferenceEdit(index) {
    const rows = readPreferenceRows();
    const row = rows[index];
    const input = $('#preference-input'), feedback = $('#preference-feedback');
    if (!row || !input) {resetPreferenceEditor(); return;}
    editingPreferenceIndex = index;
    input.value = row.text;
    input.closest('article.card')?.classList.add('is-editing-preference');
    if (feedback) feedback.textContent = '改完点「保存修改」。';
    syncPreferenceEditor();
    // Add scroll room first; a focused input at the page bottom otherwise hides the save row behind the keyboard.
    const align = () => input.scrollIntoView({block: 'center', behavior: 'smooth'});
    align();
    setTimeout(() => {if (document.activeElement !== input) input.focus({preventScroll: true}); align();}, 140);
    setTimeout(align, 460);
  }

  function renderPreferences() {
    const rows = readPreferenceRows();
    const box = $('#preference-list'), tag = $('#preference-count'), hub = $('#hub-summary-prefs');
    if (tag) tag.textContent = rows.length + ' 条';
    if (hub) hub.textContent = rows.length ? rows.slice(0, 2).map(row => row.text).join(' · ') + (rows.length > 2 ? '…' : '') : '让建议记住你的习惯';
    if (!box) {syncPreferenceEditor(); return;}
    box.innerHTML = rows.length
      ? rows.map((row, index) => `<div class="hub-row preference-row" role="listitem"><span class="hub-text"><span class="hub-title">${esc(row.text)}</span><span class="hub-summary">${esc(preferenceMetaText(row))}</span></span><span class="preference-row-actions"><button type="button" class="icon-button" data-preference-edit="${index}" aria-label="编辑这条偏好">改</button><button type="button" class="icon-button danger" data-preference-remove="${index}" aria-label="删除这条偏好">×</button></span></div>`).join('')
      : '<p class="empty-note">还没有偏好。写一句「不吃香菜」或「早餐固定两个鸡蛋加豆浆」，之后的估算与建议都会避开它。</p>';
    syncPreferenceEditor();
  }

  let editingFoodMarkIndex = -1;
  function renderFoodMarks() {
    const rows = foodAnchorMarks(), box = $('#food-marks-list'), tag = $('#food-marks-count');
    if (tag) tag.textContent = rows.length + ' 道';
    if (!box) return;
    box.innerHTML = rows.length
      ? rows.map((row, index) => {
        const editing = index === editingFoodMarkIndex;
        const meta = `${fmt(row.grams, 0)} g · ${row.calories} kcal · 蛋白 ${fmt(row.protein, 1)} g / 脂肪 ${fmt(row.fat, 1)} g / 碳水 ${fmt(row.carbs, 1)} g`;
        const title = editing
          ? `<label class="mark-rename">菜名<input data-mark-rename="${index}" maxlength="80" value="${esc(row.name)}"></label>`
          : `<span class="hub-title">${esc(row.name)}</span>`;
        const actions = editing
          ? `<span class="preference-row-actions"><button type="button" class="text-button has-btn-icon" data-mark-save="${index}">保存</button><button type="button" class="text-button" data-mark-cancel>取消</button></span>`
          : `<span class="preference-row-actions"><button type="button" class="icon-button" data-mark-edit="${index}" aria-label="改名">改</button><button type="button" class="icon-button danger" data-mark-remove="${index}" aria-label="删除这条">×</button></span>`;
        return `<div class="hub-row preference-row food-mark-row" role="listitem"><span class="hub-text">${title}<span class="hub-summary">${esc(meta)}</span></span>${actions}</div>`;
      }).join('')
      : '<p class="empty-note">还没有记住的菜。在估算预览里改好数值后点「记住这道菜」，下次同名菜会优先用。</p>';
  }
  function installFoodMarks() {
    const box = $('#food-marks-list');
    if (!box || box.dataset.bound) return;
    box.dataset.bound = '1';
    box.addEventListener('click', event => {
      const save = event.target.closest('[data-mark-save]');
      if (save) {
        const input = box.querySelector(`[data-mark-rename="${save.dataset.markSave}"]`);
        if (renameFoodAnchorAt(Number(save.dataset.markSave), input ? input.value : '')) {
          editingFoodMarkIndex = -1; renderFoodMarks(); notice('已更新记住的菜品。');
        } else notice('菜名不能为空。', true);
        return;
      }
      const edit = event.target.closest('[data-mark-edit]');
      if (edit) { editingFoodMarkIndex = Number(edit.dataset.markEdit); renderFoodMarks(); const input = box.querySelector('input[data-mark-rename]'); if (input) input.focus(); return; }
      if (event.target.closest('[data-mark-cancel]')) { editingFoodMarkIndex = -1; renderFoodMarks(); return; }
      const remove = event.target.closest('[data-mark-remove]');
      if (remove) {
        const row = foodAnchorMarks()[Number(remove.dataset.markRemove)];
        if (row && removeFoodAnchorAt(Number(remove.dataset.markRemove))) notice(`已删除「${row.name}」。`);
      }
    });
  }

  function installPreferences() {
    installFoodMarks();
    renderFoodMarks();
    const add = $('#preference-add'), input = $('#preference-input'), feedback = $('#preference-feedback');
    if (!add || !input || add.dataset.bound) return;
    add.dataset.bound = '1';
    const submit = () => {
      const text = input.value.trim();
      if (!text) {feedback.textContent = '写一句再记。'; return;}
      const rows = readPreferenceRows();
      if (rows.some((row, index) => index !== editingPreferenceIndex && row.text === text)) {
        feedback.textContent = '这条已经记过了。';
        return;
      }
      if (editingPreferenceIndex >= 0) {
        if (!rows[editingPreferenceIndex]) {resetPreferenceEditor(); feedback.textContent = '这条偏好已经不在了。'; return;}
        rows[editingPreferenceIndex] = {...rows[editingPreferenceIndex], text, updatedAt: new Date().toISOString()};
        writePreferenceRows(rows);
        feedback.textContent = '已更新。';
      } else {
        if (rows.length >= 20) {feedback.textContent = '最多 20 条，先删掉旧的再记。'; return;}
        const now = new Date().toISOString();
        rows.push({id: preferenceIdFor(text), text, source: 'manual', createdAt: now, updatedAt: now});
        writePreferenceRows(rows);
        feedback.textContent = '已记住。';
      }
      editingPreferenceIndex = -1;
      input.value = '';
      input.closest('article.card')?.classList.remove('is-editing-preference');
      renderPreferences();
    };
    add.addEventListener('click', submit);
    input.addEventListener('keydown', event => {if (event.key === 'Enter') {event.preventDefault(); submit();}});
    $('#preference-cancel')?.addEventListener('click', () => {resetPreferenceEditor(); renderPreferences();});
    $('#preference-list')?.addEventListener('click', event => {
      const edit = event.target.closest('[data-preference-edit]');
      if (edit) {beginPreferenceEdit(Number(edit.dataset.preferenceEdit)); return;}
      const remove = event.target.closest('[data-preference-remove]');
      if (!remove) return;
      const index = Number(remove.dataset.preferenceRemove);
      const rows = readPreferenceRows();
      if (!rows[index]) return;
      rows.splice(index, 1);
      writePreferenceRows(rows);
      if (editingPreferenceIndex === index) resetPreferenceEditor();
      else if (editingPreferenceIndex > index) editingPreferenceIndex -= 1;
      renderPreferences();
    });
  }

  function addPreferenceFromChat(record) {
    const text = String(record?.question || record?.prompt || record?.answer || '').trim().slice(0, 80);
    if (!text) {notice('这条记录没有可记的内容。', true); return;}
    const rows = readPreferenceRows();
    if (rows.some(row => row.text === text)) {notice('这条已经记过了。'); return;}
    if (rows.length >= 20) {notice('最多 20 条，先到「我的 → 偏好与记忆」删掉旧的。', true); return;}
    const now = new Date().toISOString();
    rows.push({id: preferenceIdFor(text), text, source: 'chat', createdAt: now, updatedAt: now});
    writePreferenceRows(rows);
    renderPreferences();
    notice('已记为偏好，之后的估算与建议会带上它。');
  }
/* Fragment 91-settings-privacy -- perceivable local-first privacy center and local egress ledger.
 * The ledger stores only categories/counts/time, never health text, photos, keys or raw prompts. */
  function describeAiEgress(path, body) {
    const p = String(path || ''), b = body || {};
    if (p.includes('connection-check')) return {kind: '连接检查', contents: '只发送 API Key 验证连接，不含健康记录'};
    if (p.includes('/api/chat')) {
      if (b.focus === 'plan') return {kind: 'AI 排课', contents: '训练目标、器械/时长偏好、近期训练摘要、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条'};
      if (b.focus === 'training') return {kind: '训练教练', contents: '问题文本、今日训练/目标摘要、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条' + (b.image ? '、附带照片' : '')};
      return {kind: '问答', contents: '问题文本、所选日期的本机健康摘要、引用题库' + (Array.isArray(b.preferences) && b.preferences.length ? '、长期偏好 ' + b.preferences.length + ' 条' : '') + (b.image ? '、附带照片' : '') + (b.webSearch ? '、联网检索关键词' : '')};
    }
    if (p.includes('/api/estimate')) return {kind: '饮食估算', contents: (b.image ? '照片' : '食物文字描述') + '、本机份量锚点、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条'};
    if (p.includes('/api/advice')) return {kind: 'AI 建议', contents: '当日饮食/体重/训练摘要、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条'};
    return {kind: '外部模型请求', contents: '按当前功能所需的最小上下文'};
  }
  function privacyDataCounts(data) {
    const s = data || {};
    const count = key => Array.isArray(s[key]) ? s[key].length : 0;
    return {meals: count('meals'), habits: count('habits'), measurements: count('measurements'), chats: count('chats')};
  }
  const AI_EGRESS_KEY = 'qingheng.ai.egress';
  const AI_EGRESS_LIMIT = 12;
  function readAiEgressLog() {
    try {
      const rows = JSON.parse(localStorage.getItem(AI_EGRESS_KEY) || '[]');
      return Array.isArray(rows) ? rows.filter(row => row && typeof row.at === 'string' && row.kind).slice(0, AI_EGRESS_LIMIT) : [];
    } catch { return []; }
  }
  function recordAiEgress(path, body) {
    if (!body || body.allowExternal !== true) return;
    try {
      const info = describeAiEgress(path, body);
      const entry = {
        at: new Date().toISOString(), kind: info.kind, contents: info.contents,
        model: state.settings && state.settings.model ? String(state.settings.model).slice(0, 40) : ''
      };
      const kept = [entry, ...readAiEgressLog().filter(row => !(row.at === entry.at && row.kind === entry.kind))].slice(0, AI_EGRESS_LIMIT);
      localStorage.setItem(AI_EGRESS_KEY, JSON.stringify(kept));
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({aiEgressLog: kept});
    } catch {}
  }
  function clearAiEgressLog() {
    try { localStorage.removeItem(AI_EGRESS_KEY); } catch {}
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({aiEgressLog: []});
  }
  function installPrivacyCenter() {
    const box = $('#privacy-center-body');
    if (!box || box.dataset.bound) return;
    box.dataset.bound = '1';
    box.addEventListener('click', event => {
      if (!event.target.closest('[data-privacy-clear-log]')) return;
      clearAiEgressLog();
      renderPrivacyCenter();
      notice('已清除本机外发记录。');
    });
  }
  function renderPrivacyCenter() {
    const box = $('#privacy-center-body'), tag = $('#privacy-center-tag');
    if (!box) return;
    installPrivacyCenter();
    const counts = privacyDataCounts(state);
    const settings = state.settings || {};
    const consent = typeof externalConsent === 'function' ? externalConsent() : false;
    const configured = settings.apiConfigured === true;
    const enabled = configured && consent;
    if (tag) tag.textContent = enabled ? '外发开启' : '本地优先';
    const provider = String(settings.provider || '未配置');
    const model = String(settings.model || '未配置');
    const log = readAiEgressLog();
    const total = counts.meals + counts.habits + counts.measurements + counts.chats;
    box.innerHTML = `<section class="privacy-block"><div class="privacy-head"><strong>本机数据</strong><small>${total} 条 · 仅保存在此设备</small></div>`
      + '<div class="privacy-stat-row">'
      + `<span><b>${counts.meals}</b> 餐食</span><span><b>${counts.habits}</b> 训练/习惯</span><span><b>${counts.measurements}</b> 身体记录</span><span><b>${counts.chats}</b> 问答</span></div></section>`
      + `<details class="privacy-fold"${configured ? ' open' : ''}><summary class="privacy-head"><strong>AI 外发说明</strong><span class="privacy-pill${enabled ? ' is-on' : ''}">${configured ? (enabled ? '外发已允许' : '外发已关闭') : '未配置外部 AI'}</span></summary><div class="privacy-fold-body">`
      + (configured ? `<p class="privacy-model">${esc(provider)} · ${esc(model)}${settings.visionEnabled === true ? ' · 含识图' : ''} · 密钥存于系统密钥库，不回显</p>` : '')
      + '<p class="privacy-note">不配置 API Key 也能手动记录、用本地估算、看训练安排、趋势与每周小实验。只有主动使用 AI 功能且外发开关打开时，才把该功能所需的最小上下文发给所选外部模型；不会上传完整数据库。</p>'
      + '<ul class="privacy-list"><li><b>问答 / 训练教练</b>：问题文本、所选日期的健康摘要、长期偏好；附带照片时才发送照片。</li><li><b>饮食估算 / AI 排课 / AI 建议</b>：食物文字或照片、目标与训练摘要、份量锚点、长期偏好。</li><li><b>分享到轻衡 / 通知快捷动作</b>：分享内容先落到本机草稿；通知里的「记一餐」只打开记录页，不自动写入或外发。</li><li><b>不做的事</b>：后台自动外发、出售数据、第三方广告追踪。关闭外发开关后仅使用本地功能。</li></ul></div></details>'
      + `<details class="privacy-fold"${log.length ? ' open' : ''}><summary class="privacy-head"><strong>最近发起的 AI 请求</strong><small>只记类别与时间，不含健康原文</small></summary><div class="privacy-fold-body">`
      + (log.length
        ? `<ul class="privacy-log">${log.slice(0, 5).map(row => `<li><span class="privacy-log-kind">${esc(row.kind)}</span><span class="privacy-log-time">${esc(String(row.at).replace('T', ' ').slice(0, 16))}</span><small>${esc(row.contents)}${row.model ? ' · ' + esc(row.model) : ''}</small></li>`).join('')}</ul>`
          + (log.length > 5 ? '<p class="privacy-foot">仅显示最近 5 条，本机最多保留 12 条。</p>' : '')
        : '<p class="privacy-empty">还没有发起过外部 AI 请求；当前所有记录都只在本机。</p>')
      + (log.length ? '<div class="button-row compact"><button type="button" class="button subtle" data-privacy-clear-log="1">清除外发记录</button></div>' : '')
      + '</div></details>';
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  const TARGET_RULES = {
    deficitCapPercent: 20,    // 缺口不超过维持热量的 20%
    fatFloorG: 50,            // 脂肪下限：低于此影响激素水平
    fatIdealMinG: 55,
    fatIdealMaxG: 70,
    trainingDayMin: 2150,     // 未测算时的占位区间，不再充当任何目标的固定地板
    trainingDayMax: 2350,
    restDayMin: 2000,
    restDayMax: 2150
  };
  /**
   * Goal presets: the deficit each goal plans (negative = surplus) and the protein band it needs.
   * 蛋白带由目标直接决定；缺口上限仍是唯一硬约束，不再有 2000 kcal 的统一地板。
   *
   * additions 2026-11-18（口径来自 docs/design/27-evidence-requirements.md）：
   *  - muscleSetsPerWeek：每个大肌群每周的正式组范围（Schoenfeld 2017 剂量-反应；Baz-Valle 2022 综述）
   *  - rir：离力竭留几次（RIR），ACSM 2026 综述与 Refalo 2023 都指向「接近力竭」比绝对重量更关键
   *  - reps：每组次数范围（6~30 次在同等努力下增肌差异小，Schoenfeld 2021）
   *  - ratePctPerWeek：每周体重变化目标（减脂 0.5~1%；增肌 0.25~0.5%）
   */
  const GOAL_PRESETS = {
    gain:     {deficitPercent: -10, proteinPerKgMin: 1.6, proteinPerKgMax: 2.2, muscleSetsPerWeek: [14, 20], rir: [1, 3], reps: [6, 12], ratePctPerWeek: [0.25, 0.5]},
    recomp:   {deficitPercent: 8,   proteinPerKgMin: 2.0, proteinPerKgMax: 2.4, muscleSetsPerWeek: [10, 16], rir: [1, 2], reps: [6, 15], ratePctPerWeek: [0, 0.25]},
    cut:      {deficitPercent: 18,  proteinPerKgMin: 2.3, proteinPerKgMax: 2.6, muscleSetsPerWeek: [10, 16], rir: [1, 2], reps: [6, 15], ratePctPerWeek: [0.5, 1]},
    maintain: {deficitPercent: 0,   proteinPerKgMin: 1.6, proteinPerKgMax: 2.0, muscleSetsPerWeek: [10, 16], rir: [2, 3], reps: [6, 15], ratePctPerWeek: [0, 0.25]},
    lean:     {deficitPercent: 12,  proteinPerKgMin: 2.2, proteinPerKgMax: 2.6, muscleSetsPerWeek: [12, 18], rir: [1, 2], reps: [8, 15], ratePctPerWeek: [0.5, 0.7]}
  };
  // 只有这四个仍允许口径覆盖；训练日/休息日区间永远由目标预设算，避免第二套口径。
  const RULE_KEYS = ['deficitCapPercent', 'fatFloorG', 'fatIdealMinG', 'fatIdealMaxG'];
  /** 每周训练天数只认「记录→训练计划」的偏好；老档案里的 training 仅作兜底。 */
  function plannedSessions() {
    try {
      const raw = localStorage.getItem("qingheng.planPrefs");
      const prefs = raw ? JSON.parse(raw) : null;
      const days = number(prefs && prefs.days);
      if (days !== null && days > 0) return days;
    } catch { }
    const legacy = number(state && state.profile ? state.profile.training : null);
    return legacy !== null && legacy > 0 ? legacy : null;
  }

  /** Weekly strength sessions -> activity factor. Unset is NOT the same as sedentary. */
  function activityFactorFor(sessions) {
    const s = Number(sessions);
    if (!Number.isFinite(s) || s <= 0) return 1.2;
    return s >= 6 ? 1.725 : s >= 4 ? 1.55 : s >= 2 ? 1.375 : 1.2;
  }
  function targetRules(overrides) {
    const rules = {...TARGET_RULES};
    for (const key of RULE_KEYS) {
      const value = number(overrides && overrides[key]);
      if (value !== null && value > 0) rules[key] = value;
    }
    return rules;
  }
  /** 目标中文名：口径行与警告共用界面那份标签（GOAL_LABEL 在本片段后段定义，函数调用时已初始化）。 */
  function goalLabelOf(goal) {
    return {gain: '增肌', cut: '减脂', recomp: '增肌同时减脂', maintain: '保持身材', lean: '薄肌（线条）'}[goal] || '饮食';
  }
  /**
   * Mifflin-St Jeor BMR -> activity TDEE -> intake ranges straight from the user's own 口径.
   *
   * Two things this deliberately does NOT do: pick a silent default for a missing age, or treat an
   * unanswered training frequency as sedentary. Missing input is reported instead of guessed, and an
   * unset training frequency yields a provisional result that says which factor it assumed.
   */
  function computeTargets(input) {
    const {sex = '', weight, height, age, goal = ''} = input;
    const rules = targetRules(input.rules);
    const w = number(weight), h = number(height), a = number(age);
    const missing = [];
    if (!(w > 0)) missing.push('体重');
    if (!(h > 0)) missing.push('身高');
    if (!(a > 0)) missing.push('年龄');
    // 性别决定 BMR 的常数项（+5 / −161），缺省按男性算会让整条能量链偏高约 160 kcal；
    // 宁可报缺，也不静默替用户选一个。
    if (sex !== 'male' && sex !== 'female') missing.push('性别');
    if (missing.length) {
      return {
        incomplete: true, missing, goal: goal,
        lines: [`还缺 ${missing.join('、')}，补齐后才能测算目标（不猜默认值）。`]
      };
    }
    const rawTraining = input.training;
    // "不健身" is an answer, not a missing value: it means sedentary, and it must not be called unset.
    const trainingOff = String(rawTraining) === 'none';
    const trainingUnset = !trainingOff && (rawTraining === null || rawTraining === undefined || rawTraining === '');
    const sessions = trainingUnset || trainingOff ? 0 : Number(rawTraining);
    const factor = activityFactorFor(sessions);
    const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (sex === 'female' ? -161 : 5));
    const tdee = Math.round(bmr * factor);
    // 2000 kcal 的统一地板已删除：区间只由目标预设、缺口上限与用户自定义区间决定。
    if (!GOAL_PRESETS[goal]) { return { incomplete: true, missing: [...missing, '饮食目标'], lines: ['还缺 饮食目标，补齐后才能测算目标（不猜默认值）。'] }; }
    const preset = GOAL_PRESETS[goal];
    const cap = rules.deficitCapPercent;
    const deficitOf = value => Math.round((tdee - value) / tdee * 1000) / 10;
    // 每周训练天数决定碳循环的加权；未填训练计划时仍按 4 练 3 休估算并标注 provisional。
    const weeklyTrainDays = trainingUnset ? 4 : Math.max(0, Math.min(7, sessions));

    let trainingDay = {min: rules.trainingDayMin, max: rules.trainingDayMax};
    let restDay = {min: rules.restDayMin, max: rules.restDayMax};
    let leanPlan = null;
    if (goal === 'lean') {
      // 薄肌走碳循环：训练日贴近维持，缺口放在休息日。
      const centre = tdee * (1 - Math.min(preset.deficitPercent, cap) / 100);
      // 训练日的上调由休息日的下调抵消：无论每周几练，周均都落在计划缺口上。
      const lift = weeklyTrainDays >= 7 ? 0 : 0.03;
      const restDrop = weeklyTrainDays > 0 && weeklyTrainDays < 7 ? Math.min(0.08, lift * weeklyTrainDays / (7 - weeklyTrainDays)) : 0;
      const trainMid = Math.round(centre * (1 + lift));
      const restMid = Math.round(centre * (1 - restDrop));
      trainingDay = {min: Math.round(trainMid * 0.98), max: Math.round(trainMid * 1.05)};
      restDay = {min: Math.round(restMid * 0.97), max: Math.round(restMid * 1.02)};
      leanPlan = {plannedPercent: preset.deficitPercent};
    }
    // non-lean goal ranges：区间只按目标预设算，不再接受手填的日区间覆盖。
    if (goal !== 'lean') {
      const gap = preset.deficitPercent;
      const centre = Math.round(tdee * (1 - Math.min(gap, cap) / 100));
      trainingDay = {min: Math.round(centre * 0.98), max: Math.round(centre * 1.04)};
      restDay = {min: Math.round(centre * 0.95), max: Math.round(centre * 1.01)};
    }
    const proteinPerKgMin = preset.proteinPerKgMin;
    const proteinPerKgMax = preset.proteinPerKgMax;
    const proteinMin = Math.round(w * proteinPerKgMin);
    const proteinMax = Math.round(w * proteinPerKgMax);
    const proteinMid = Math.round(w * (proteinPerKgMin + proteinPerKgMax) / 2);
    const fatMin = Math.round(Math.max(rules.fatFloorG, rules.fatIdealMinG));
    const fatMax = Math.round(Math.max(fatMin, rules.fatIdealMaxG));
    const fatMid = Math.round((fatMin + fatMax) / 2);
    const budget = trainingDay.max;
    const carbs = Math.max(0, Math.round((budget - proteinMid * 4 - fatMid * 9) / 4));
    const trainingDeficit = deficitOf(trainingDay.max);
    const restDeficit = deficitOf(restDay.max);
    // 周均与预期速率按区间中值算：薄肌的「有效缺口」与周均不再出现两个口径。
    const weeklyAverage = Math.round((((trainingDay.min + trainingDay.max) / 2) * weeklyTrainDays + ((restDay.min + restDay.max) / 2) * (7 - weeklyTrainDays)) / 7);
    const weeklyAverageDeficit = deficitOf(weeklyAverage);
    if (leanPlan) {
      leanPlan.effectivePercent = Math.max(0, weeklyAverageDeficit);
      leanPlan.weeklyLoss = Math.round(leanPlan.effectivePercent / 100 * tdee * 7 / 7700 * 100) / 100;
      leanPlan.lossRatePercent = w > 0 ? Math.round(leanPlan.weeklyLoss / w * 1000) / 10 : null;
      leanPlan.fatPerMonth = Math.round(leanPlan.weeklyLoss * 4.3 * 10) / 10;
    }
    const warnings = [];
    // 不再把低目标抬到 2000：低于常见安全区间只提示，不改用户的目标数字。
    const safety = sex === 'female' ? 1200 : 1500;
    if (trainingDay.max < safety) warnings.push(`训练日目标上限 ${trainingDay.max} kcal 低于常见安全下限 ${safety} kcal：请复核体重、目标与缺口；App 不再自动抬到 2000`);
    if (trainingDeficit > cap) warnings.push(`训练日缺口 ${trainingDeficit}% 超过口径上限 ${cap}%；要么降目标，要么把缺口上限调高并说明理由`);
    if (restDeficit > cap) warnings.push(`休息日缺口 ${restDeficit}% 超过口径上限 ${cap}%`);
    if (trainingDeficit < 0) warnings.push(`训练日目标上限比维持热量高 ${Math.abs(trainingDeficit)}%（盈余）`);
    if (goal === 'cut' && trainingDeficit <= 0) warnings.push('目标是减脂，但当前区间不低于维持热量，减脂期不会有效果');
    if (goal === 'gain' && trainingDeficit > 10) warnings.push('目标是增肌，但当前缺口偏大，增肌原料可能不足');
    if (fatMin < 40) warnings.push('脂肪下限低于 40 g 会影响激素水平（口径：≥ 50 g，理想 55~70 g）');
    if (trainingUnset) warnings.push('还没有训练计划：暂按久坐（系数 1.2）估算；到「记录→训练计划」保存每周天数后重新测算更准');
    if (leanPlan) {
      if (leanPlan.effectivePercent < 8) warnings.push(`有效缺口只有 ${leanPlan.effectivePercent}%，线条变化会很慢（每月约 -${leanPlan.fatPerMonth} kg 脂肪）；可以延长周期或提高维持热量`);
      if (leanPlan.lossRatePercent !== null && leanPlan.lossRatePercent > 0.7) warnings.push(`每周减重 ${leanPlan.lossRatePercent}% 体重，超过保肌的安全上限 0.5~0.7%/周；薄肌要慢，快减必掉肌肉`);
    }
    // 目标对应的训练要求（2026-11-18）：每个大肌群的周组数、每组的次数区间、离力竭留几次。
    // 数字与 docs/design/27-evidence-requirements.md 同一张表，改一处必须同改。
    const trainingTargets = {
      muscleSetsPerWeek: preset.muscleSetsPerWeek,
      reps: preset.reps,
      rir: preset.rir,
      sessions: {min: 3, max: 6}
    };
    const ratePctPerWeek = preset.ratePctPerWeek;
    const {weeklyLossFromRate} = (() => {
      const expected = Math.round(((tdee - weeklyAverage) * 7 / 7700) * 100) / 100;
      return {weeklyLossFromRate: w > 0 ? Math.round(Math.abs(expected) / w * 1000) / 10 : null};
    })();
    if (ratePctPerWeek && weeklyLossFromRate !== null) {
      const [lo, hi] = ratePctPerWeek;
      if (weeklyLossFromRate > hi) warnings.push(`按当前区间推算每周变化 ${weeklyLossFromRate}% 体重，高于「${goalLabelOf(goal)}」的 ${lo}~${hi}%/周：把缺口调小或延长周期`);
      if (weeklyLossFromRate < lo && (goal === 'cut' || goal === 'lean')) warnings.push(`按当前区间推算每周变化 ${weeklyLossFromRate}% 体重，低于 ${lo}%/周：线条变化会很慢，可以延长周期`);
    }
    const lines = [
      `维持热量（TDEE）：约 ${tdee} kcal／天（基础代谢 ${bmr} × 活动系数 ${factor}${trainingOff ? '（不健身）' : trainingUnset ? '（没有训练计划，按久坐）' : `，按每周 ${sessions} 次训练`}）`,
      `目标摄入：训练日 ${trainingDay.min}~${trainingDay.max} kcal／天；休息日 ${restDay.min}~${restDay.max} kcal／天（周均 ${weeklyAverage}，相当于缺口 ${weeklyAverageDeficit}%）`,
      `与维持热量相比：训练日缺口 ${trainingDeficit}%，休息日缺口 ${restDeficit}%（口径：缺口 ≤ 维持的 ${cap}%）`,
      `蛋白质：${proteinMin}~${proteinMax} g（${proteinPerKgMin}~${proteinPerKgMax} g/kg，按目标）· 脂肪：${fatMin}~${fatMax} g（不低于 ${rules.fatFloorG} g）`,
      `碳水：约 ${carbs} g（按训练日上限 ${budget} kcal 推算剩余热量）`,
      `训练要求（${goalLabelOf(goal)}）：每个大肌群 ${trainingTargets.muscleSetsPerWeek[0]}~${trainingTargets.muscleSetsPerWeek[1]} 组/周 · 每组 ${trainingTargets.reps[0]}~${trainingTargets.reps[1]} 次 · RIR ${trainingTargets.rir[0]}~${trainingTargets.rir[1]}（离力竭留几次）`,
      `体重速率：每周 ${ratePctPerWeek[0]}~${ratePctPerWeek[1]}%（约 ${Math.round(w * ratePctPerWeek[0] / 100 * 100) / 100}~${Math.round(w * ratePctPerWeek[1] / 100 * 100) / 100} kg），按当前区间推算约 ${weeklyLossFromRate}%`
    ];
    if (leanPlan) {
      // 提高维持热量是唯一不碰口径的加速杠杆。
      const altFactor = activityFactorFor(4);
      const altTdee = Math.round(bmr * altFactor);
      const altTarget = Math.round(altTdee * (1 - Math.min(preset.deficitPercent, cap) / 100));
      lines.push(
        `训练频率杠杆：3 次/周（系数 ${activityFactorFor(3)}）→ 维持 ${Math.round(bmr * activityFactorFor(3))}；4 次/周（系数 ${altFactor}）→ 维持约 ${altTdee}，12% 缺口目标约 ${altTarget} kcal`
      );
      lines.push(
        `薄肌（线条）路径：计划缺口 ${leanPlan.plannedPercent}%，实际按 ${leanPlan.effectivePercent}% 执行 → 预计每周 -${leanPlan.weeklyLoss} kg（约 ${leanPlan.fatPerMonth} kg 脂肪/月，占体重 ${leanPlan.lossRatePercent}%）`,
        `体脂跑道：10~15% 可见腹肌仅为媒体参考（受脂肪分布、光线、水合影响），不可靠。按当前速度每减 1 kg 脂肪约 ${leanPlan.weeklyLoss > 0 ? Math.round(1 / leanPlan.weeklyLoss) : '—'} 周，2 kg 约 ${leanPlan.weeklyLoss > 0 ? Math.round(2 / leanPlan.weeklyLoss) : '—'} 周`
      );
    }
    return {
      incomplete: false, goal, rules, preset,
      bmr, factor, tdee, sessions, trainingUnset,
      trainingDay, restDay, cap,
      proteinMin, proteinMax, proteinMid, proteinPerKgMin, proteinPerKgMax,
      fatMin, fatMax, fatMid, carbs, budget,
      trainingDeficit, restDeficit, weeklyAverage, weeklyAverageDeficit,
      // 1 kg of fat is ~7700 kcal, so the weekly gap converts to a rate the trend can grade against.
      expectedWeeklyKg: Math.round(((tdee - weeklyAverage) * 7 / 7700) * 100) / 100,
      trainingTargets, ratePctPerWeek, weeklyRatePercent: weeklyLossFromRate,
      leanPlan,
      warnings,
      provisional: trainingUnset,
      trainingOff,
      lines
    };
  }
  const GOAL_LABEL = {gain: '增肌', cut: '减脂', recomp: '增肌同时减脂', maintain: '保持身材', lean: '薄肌（线条）'};
  /** 每个目标的实际口径：缺口/盈余、蛋白带与节奏，和 computeTargets 使用同一组数字。 */
  // 文案必须是 GOAL_PRESETS 的镜像：以前这里写 8% / 2.0~2.2，与预设的 10% / 1.6~2.2 不一致，
  // 用户按页面做和按 AI 做会得到两套方案。改预设时必须同改这里（tests/goal-requirements 守着）。
  const GOAL_HINTS = {
    gain: '热量比维持高 10%，蛋白 1.6~2.2 g/kg；体重常见 +0.25~0.5%/周，涨秤会带一点脂肪。',
    recomp: '小幅缺口 8%，蛋白 2.0~2.4 g/kg；体重可能缓降或不动，围度变化更慢。',
    cut: '缺口 18%，蛋白 2.3~2.6 g/kg；常见 −0.5~1%/周，降太快容易掉肌肉。',
    lean: '缺口 12% 碳循环：训练日接近维持、休息日吃缺口；蛋白 2.2~2.6 g/kg，每周 −0.5~0.7%，8~12 周一阶段。',
    maintain: '按维持热量吃，蛋白 1.6~2.0 g/kg；体重目标稳定在 0~+0.25%/周。'
  };
  /** Onboarding values -> computeTargets input. 训练天数统一取「记录→训练计划」的偏好。 */
  function targetInputFrom(values) {
    return {
      sex: values.sex,
      weight: values.weight,
      height: values.height,
      age: values.age,
      goal: values.goal,
      training: plannedSessions(),
      rules: values.rules
    };
  }
  /** 体重取「那天及以前」的最后一次测量：补记旧日期时不能用今天的体重重算旧目标。 */
  function latestWeight(date = null) {
    const rows = (state.measurements || []).filter(row => number(row.weight) !== null && validDate(row.date) && (!date || row.date <= date)).sort((a, b) => a.date.localeCompare(b.date));
    return rows.length ? rows[rows.length - 1].weight : null;
  }
  /** Reads the 口径 overrides currently typed into the profile form. */
  function ruleOverridesFrom(form) {
    const rules = {};
    for (const key of RULE_KEYS) {
      const field = form.elements[key];
      if (!field) continue;
      const value = number(field.value);
      if (value !== null && value > 0) rules[key] = value;
    }
    return rules;
  }
  /** Reads the profile form into the raw input computeTargets expects (no silent defaults). */
  function profileTargetInput(form, options = {}) {
    const weightField = number(form.elements.weight.value);
    return {
      sex: form.elements.sex.value,
      height: form.elements.height.value,
      weight: weightField !== null ? weightField : latestWeight(),
      age: form.elements.age.value,
      goal: form.elements.goal.value,
      training: plannedSessions(),
      rules: ruleOverridesFrom(form)
    };
  }
  /**
   * Real maintenance calories from the user's own log: mean intake minus the energy implied by the
   * weight change over the same window. This is the only maintenance number that is not an estimate.
   *
   * Deliberately works on dates that actually have records (no "today minus N days" arithmetic), so a
   * timezone or a gap in logging cannot silently shift the window.
   */
  function calibratedTdee(maxDays = 21) {
    const meals = Array.isArray(state.meals) ? state.meals : [];
    const byDay = new Map();
    const countByDay = new Map();
    for (const meal of meals) {
      const date = String(meal.date || '');
      if (!validDate(date)) continue;
      const kcal = number(meal.calories);
      if (kcal === null) continue;
      byDay.set(date, (byDay.get(date) || 0) + kcal);
      countByDay.set(date, (countByDay.get(date) || 0) + 1);
    }
    const allDays = [...byDay.keys()].sort().slice(-maxDays);
    if (allDays.length < 14) {
      return {ok: false, reason: `有热量的记录只有 ${allDays.length} 天，至少需要 14 天`};
    }
    // 校准分账：只把「那天吃得基本记全」的日子纳入平均摄入。
    // 只记一两餐的日子会把平均摄入拉低，最后被读成「代谢低」——那其实是少记，不是代谢。
    // 完整日门槛按这个人自己的中位餐数算（0.8 倍，至少 1 餐），一天只吃一顿的人也不会被误杀。
    const counts = allDays.map(date => countByDay.get(date) || 1).sort((a, b) => a - b);
    const typicalMeals = counts[Math.floor(counts.length / 2)];
    const completeFloor = Math.max(1, Math.ceil(typicalMeals * 0.8));
    const intakeDays = allDays.filter(date => (countByDay.get(date) || 1) >= completeFloor);
    // 内部口径（1.4.58）：那天记录可信度低（只记一餐、普遍没标用油）不进平均摄入，
    // 免得把「少记」算成「代谢低」。只影响计算，界面上不提示。
    const trustedDays = typeof intakeConfidenceLevelFor === 'function'
      ? intakeDays.filter(date => intakeConfidenceLevelFor(date) !== 'low')
      : intakeDays;
    const skippedDays = allDays.length - trustedDays.length;
    if (trustedDays.length < 14) {
      return {ok: false, reason: `记录基本完整的天只有 ${trustedDays.length} 天（另有 ${skippedDays} 天只记了一部分或可信度偏低），至少需要 14 天`};
    }
    const from = trustedDays[0], to = trustedDays[trustedDays.length - 1];
    const points = (Array.isArray(state.measurements) ? state.measurements : [])
      .filter(row => validDate(String(row.date)) && number(row.weight) !== null && String(row.date) >= from && String(row.date) <= to)
      .map(row => ({date: String(row.date), weight: number(row.weight)}))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (points.length < 2) {
      return {ok: false, reason: `窗口内只有 ${points.length} 次体重记录，至少需要 2 次`};
    }
    const spanDays = Math.max(1, Math.round((Date.parse(points[points.length - 1].date) - Date.parse(points[0].date)) / 86400000));
    const deltaKg = points[points.length - 1].weight - points[0].weight;
    // 只加完整日的摄入：以前把「只吃了一餐的那天」也当整天算，等于替用户少算热量。
    const meanIntake = trustedDays.reduce((sum, date) => sum + (byDay.get(date) || 0), 0) / trustedDays.length;
    const tdee = Math.round(meanIntake - deltaKg * 7700 / spanDays);
    return {
      ok: true,
      tdee,
      meanIntake: Math.round(meanIntake),
      deltaKg: Math.round(deltaKg * 10) / 10,
      spanDays,
      days: trustedDays.length,
      skippedDays,
      typicalMeals,
      completeFloor,
      from, to
    };
  }
  /**
   * 薄肌 is an 8~12 week block, not a permanent setting. The start date is stamped when the goal is
   * saved, and the plan says which week it is and when to review.
   */
  function leanPhase(goal, startedAt) {
    if (goal !== 'lean') return null;
    const start = validDate(String(startedAt || '')) ? String(startedAt) : '';
    if (!start) return {weeks: 0, start: null, due: false, text: '薄肌是 8~12 周一个阶段：保存档案后开始计时。'};
    const days = Math.max(0, Math.round((Date.parse(localDate()) - Date.parse(start)) / 86400000));
    const weeks = Math.floor(days / 7) + 1;
    return {
      weeks, start, due: weeks >= 8,
      text: weeks >= 8
        ? `薄肌阶段第 ${weeks} 周（起点 ${start}），已满 8 周：用实测维持热量重算，并考虑安排 1~2 周维持或换阶段`
        : `薄肌阶段第 ${weeks} 周（起点 ${start}），第 8~12 周复盘`
    };
  }
  /** Writes computed targets back into the profile form and reports the basis. */
  async function recalcProfileTargets(options = {}) {
    const form = $('#profile-form');
    const status = $('#profile-target-status');
    const input = profileTargetInput(form, options);
    const result = computeTargets(input);
    if (result.incomplete) {
      status.className = 'target-status empty';
      status.textContent = result.lines.join('\n');
      return result;
    }
    // The saved number is the rest-day ceiling; the training-day range is shown alongside it so a
    // single figure is never mistaken for "the" target.
    form.elements.calorieTarget.value = result.trainingDay.max;
    form.elements.referenceCalories.value = result.tdee;
    form.elements.proteinMin.value = result.proteinMin;
    form.elements.proteinMax.value = result.proteinMax;
    form.elements.fatMin.value = result.fatMin;
    form.elements.fatMax.value = result.fatMax;
    // The formula TDEE is a starting point; the log-derived one is what the plan should trust.
    const calibration = calibratedTdee();
    const gapKcal = calibration.ok ? calibration.tdee - result.tdee : 0;
    const gapPercent = calibration.ok && result.tdee > 0 ? Math.round(Math.abs(gapKcal) / result.tdee * 100) : 0;
    const calibrationLine = calibration.ok
      ? `实测维持热量：约 ${calibration.tdee} kcal（${calibration.days} 天完整记录，平均摄入 ${calibration.meanIntake}，${calibration.spanDays} 天体重变化 ${calibration.deltaKg} kg`
        + (calibration.skippedDays > 0 ? `；另有 ${calibration.skippedDays} 天只记了一部分，未计入` : '') + '）'
        + (gapPercent >= 10
          ? `；与公式值 ${result.tdee} 相差 ${gapKcal > 0 ? '+' : ''}${gapKcal} kcal（${gapPercent}%）——差这么多通常是摄入记录不全（少记了油、零食或饮料），先补全几天的记录再决定信哪个`
          : Math.abs(gapKcal) >= 120 ? `；与公式值 ${result.tdee} 相差 ${gapKcal > 0 ? '+' : ''}${gapKcal} kcal，以实测为准` : '；与公式值一致')
      : `还测不出实测维持热量：${calibration.reason}（记录满 2~3 周再回来看）`;
    status.className = 'target-status';
    const phase = leanPhase(result.goal, state.profile && state.profile.leanPhaseStartedAt);
    status.textContent = [options.auto ? '已按当前选择自动重算（未保存，点「保存档案」生效）：' : '已按「' + (GOAL_LABEL[result.goal] || '增肌同时减脂') + '」与你的口径测算：']
      .concat(result.lines)
      .concat(phase ? [phase.text] : [])
      .concat([calibrationLine])
      .concat(result.warnings.map(text => '⚠ ' + text))
      .concat(['这是起点而非结论，用 2~4 周真实记录校准更可靠。'])
      .join('\n');
    // Weight doubles as the first measurement so the trend chart has a starting point.
    if (options.saveMeasurement !== false && number(input.weight) !== null) {
      const today = localDate();
      const exists = (state.measurements || []).some(row => row.date === today && number(row.weight) !== null);
      if (!exists) {
        try {await api('/api/measurements', {date: today, weight: number(input.weight)});}
        catch {notice('目标已测算，但体重起始记录保存失败；可稍后手动补记。', true);}
      }
    }
    return result;
  }
  /**
   * Changing weekly training frequency (or the goal) changes TDEE, so every derived target is
   * recalculated at once: calorie ranges, protein, fat, carbs and the weekly average. Nothing is
   * written until 保存档案, and the status line says so.
   */
  function installProfileAutoRecalc() {
    const form = $('#profile-form');
    if (!form) return;
    const fields = ['goal', 'weight', 'height', 'age'];
    form.addEventListener('change', event => {
      const name = event.target && event.target.name;
      if (!fields.includes(name)) return;
      recalcProfileTargets({saveMeasurement: false, auto: true}).catch(() => {});
    });
  }
  async function persistProfile(extra) {
    const form = $('#profile-form');
    const goal = form.elements.goal.value;
    // 区间随档案一起落库，原生层的问答/推送上下文才能拿到同一套目标。
    const plan = computeTargets(profileTargetInput(form));
    const payload = {
      sex: form.elements.sex.value,
      height: number(form.elements.height.value),
      age: number(form.elements.age.value),
      goal,
      // Stamping the start date here is what makes the 8~12 week review possible at all.
      ...(goal === 'lean' && !(state.profile && state.profile.leanPhaseStartedAt) ? {leanPhaseStartedAt: localDate()} : {}),
      training: plannedSessions(),
      ...(plan && !plan.incomplete ? {
        trainingDayMin: plan.trainingDay.min, trainingDayMax: plan.trainingDay.max,
        restDayMin: plan.restDay.min, restDayMax: plan.restDay.max
      } : {}),
      ...ruleOverridesFrom(form),
      ...extra
    };
    for (const key of ['calorieTarget', 'referenceCalories', 'proteinMin', 'proteinMax', 'fatMin', 'fatMax']) {
      const value = number(form.elements[key].value);
      if (value !== null) payload[key] = value;
    }
    return api('/api/profile', payload);
  }
/**
 * 用量与余额：只统计 token，不记录问题与回答。
 *
 * 账本由原生侧在每次调用后追加（/api/usage），金额在这里按可改单价估算；
 * 余额走 /api/balance（目前只实现 DeepSeek），充值只打开服务商控制台，不在应用内收款。
 */
  const USAGE_PRICE_KEY = 'qingheng.usagePrice';
  function usagePrice() {
    try {
      const raw = JSON.parse(localStorage.getItem(USAGE_PRICE_KEY) || 'null');
      return {in: Number(raw && raw.in) >= 0 ? Number(raw.in) : 2, out: Number(raw && raw.out) >= 0 ? Number(raw.out) : 8};
    } catch { return {in: 2, out: 8}; }
  }
  function saveUsagePrice(price) {
    try { localStorage.setItem(USAGE_PRICE_KEY, JSON.stringify(price)); } catch { }
  }
  function usageDayKey(time) {
    const d = new Date(Number(time) || Date.now());
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function usageTokens(n) {
    const value = Number(n) || 0;
    if (value >= 1000000) return (value / 1000000).toFixed(2) + 'M';
    if (value >= 1000) return (value / 1000).toFixed(1) + 'k';
    return String(Math.round(value));
  }
  function usageMoney(rows, price) {
    const tokensIn = rows.reduce((sum, row) => sum + (Number(row.in) || 0), 0);
    const tokensOut = rows.reduce((sum, row) => sum + (Number(row.out) || 0), 0);
    const cost = tokensIn / 1e6 * price.in + tokensOut / 1e6 * price.out;
    return {tokensIn, tokensOut, tokens: tokensIn + tokensOut, cost};
  }
  function usageMoneyText(cost) {
    if (!(cost > 0)) return '¥0.00';
    return '¥' + (cost < 0.01 ? cost.toFixed(4) : cost.toFixed(2));
  }
  function renderUsagePanel(data) {
    const rows = Array.isArray(data && data.log) ? data.log : [];
    const price = usagePrice();
    const today = usageDayKey(Date.now());
    const month = today.slice(0, 7);
    const todayRows = rows.filter(row => usageDayKey(row.t) === today);
    const monthRows = rows.filter(row => usageDayKey(row.t).slice(0, 7) === month);
    const d1 = usageMoney(todayRows, price), d2 = usageMoney(monthRows, price);
    const set = (id, text) => { const node = $('#' + id); if (node) node.textContent = text; };
    set('usage-today', usageTokens(d1.tokens) + ' tokens');
    set('usage-today-cost', usageMoneyText(d1.cost) + ' · ' + todayRows.length + ' 次');
    set('usage-month', usageTokens(d2.tokens) + ' tokens');
    set('usage-month-cost', usageMoneyText(d2.cost) + ' · ' + monthRows.length + ' 次');
    const tag = $('#usage-tag');
    if (tag) tag.textContent = (data && data.provider) === 'deepseek' ? 'DeepSeek' : (data && data.provider) || '本机';
  }
  async function refreshUsage() {
    try {
      const data = await api('/api/usage');
      renderUsagePanel(data);
    } catch (error) {
      const note = $('#usage-note');
      if (note) note.textContent = '用量账本暂时读不到：' + (error && error.message ? error.message : '未知错误');
    }
  }
  async function refreshBalance() {
    const node = $('#usage-balance'), note = $('#usage-balance-note');
    if (node) node.textContent = '查询中…';
    try {
      const data = await api('/api/balance');
      const money = data && data.total ? String(data.total) : '—';
      if (node) node.textContent = money;
      if (note) note.textContent = data && data.total
        ? ((data.currency || '') + ' · 可用余额，服务商为准') : '没有返回余额字段';
    } catch (error) {
      if (node) node.textContent = '—';
      if (note) note.textContent = (error && error.message ? error.message : '余额查询失败');
    }
  }
  function installUsagePanel() {
    const card = $('#usage-card');
    if (!card || card.dataset.wired) return;
    card.dataset.wired = '1';
    const price = usagePrice();
    const pin = $('#price-in'), pout = $('#price-out');
    if (pin) pin.value = String(price.in);
    if (pout) pout.value = String(price.out);
    const savePrice = () => {
      const next = {in: Math.max(0, Number(pin && pin.value) || 0), out: Math.max(0, Number(pout && pout.value) || 0)};
      saveUsagePrice(next);
      refreshUsage();
    };
    if (pin) pin.addEventListener('change', savePrice);
    if (pout) pout.addEventListener('change', savePrice);
    const refresh = $('#usage-refresh');
    if (refresh) refresh.addEventListener('click', () => { refreshBalance(); refreshUsage(); });
    const topup = $('#usage-topup');
    if (topup) topup.addEventListener('click', () => {
      const url = 'https://platform.deepseek.com/top_up';
      if (window.QinghengNative && typeof window.QinghengNative.openExternal === 'function') {
        if (!window.QinghengNative.openExternal(url)) notice('打不开浏览器，请手动访问 platform.deepseek.com', true);
      } else {
        window.open(url, '_blank');
      }
    });
    const clear = $('#usage-clear');
    if (clear) clear.addEventListener('click', async () => {
      const go = await askConfirm('清空本机的用量账本？只删 token 记录，不影响任何饮食或训练数据。', {title: '清空用量', ok: '清空', cancel: '先不清'});
      if (!go) return;
      try { await api('/api/usage', {}); } catch (error) { notice('清空失败：' + (error && error.message ? error.message : '未知错误'), true); return; }
      refreshUsage();
      notice('已清空用量账本。');
    });
    document.addEventListener('click', event => {
      if (event.target.closest && event.target.closest('[data-subpage-open="model"]')) {
        setTimeout(() => { refreshUsage(); refreshBalance(); }, 50);
      }
    });
    refreshUsage();
  }
/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  installSkinPicker();
  installChatDayFilter();
  installChatFocusReveal();
  // 问答页外围接线的唯一入口（幂等）：分段、快捷胶囊、上下文预览开关都在 80-ai-chat 里。
  if (typeof installAiChatModule === 'function') installAiChatModule();
switchTab(restoreTab());render();connection();syncAnchors().catch(()=>{});
  readPermissionState().then(renderPermissionChecklist).catch(()=>{});
  refreshBackupStatus().then(maybeRemindBackup).catch(()=>{});
  loadState().then(()=>{renderChat();loadPush();queryPushHistory().catch(()=>{});loadDrafts().catch(()=>{});}).catch(()=>{renderChat();loadPush();loadDrafts().catch(()=>{});});
  // A push notification opens the app with #chat (or ?tab=chat) so the user lands on today's analysis.
  (function openFromNotification(){
    const param=new URLSearchParams(location.search||'').get('tab');
    const target=param==='chat'||location.hash==='#chat'?'chat':null;
    if(!target) return;
    const run=()=>{switchTab('chat',true);const box=$('#chat-question');if(box){activeDate=localDate();box.focus({preventScroll:true});}};
    if(loaded) run(); else setTimeout(run,600);
  })();
  // Explicit settings endpoint; no key is requested, echoed, or stored in browser storage.
  refreshSettings();
})();
