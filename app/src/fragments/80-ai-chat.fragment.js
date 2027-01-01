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
