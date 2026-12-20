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
      ? `<div class="button-row advice-action-row" role="group" aria-label="建议动作">${safeActions.map(item => `<button type="button" class="button subtle advice-action" data-advice-action="${esc(item.type)}" data-advice-target="${esc(item.target)}" data-advice-meal="${esc(item.mealSlot)}" title="${esc(item.text)}">${esc(item.label)}</button>`).join('')}</div>`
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
  /**
   * 今天页小习惯：拖动滑动条就地改值（2026-12-20）。
   * 数字只负责显示，不再是跳页按钮；拖动时先更新读数，松手/停顿 350ms 后落库，失败回滚到真实值。
   */
  function installHabitSliders() {
    const box = $('#habit-summary');
    if (!box || box.dataset.sliderWired === '1') return;
    box.dataset.sliderWired = '1';
    const pending = new Map();
    const unitOf = key => key === 'sleep' ? '小时' : key === 'water' ? 'ml' : '步';
    const digitsOf = key => key === 'sleep' ? 1 : 0;
    const write = (key, value) => {
      const existing = (state.habits || []).find(item => item && item.date === activeDate) || {};
      existing[key] = value;
      api('/api/habits', {...existing, date: activeDate, [key]: value})
        .then(() => loadState({quiet: true}))
        .catch(error => {
          notice((error && error.message) || '这次没记上，请重试。', true);
          loadState({quiet: true}).catch(() => {});
        });
    };
    const paint = (slider, value) => {
      const key = slider.dataset.habitSlider;
      const cell = slider.closest('.habit-cell');
      const valueNode = cell?.querySelector('.habit-cell-value');
      if (valueNode) {
        valueNode.classList.remove('is-empty');
        valueNode.textContent = fmt(value, digitsOf(key));
        const small = document.createElement('small');
        small.textContent = unitOf(key);
        valueNode.appendChild(small);
      }
      const max = Number(slider.max) || 1;
      slider.style.setProperty('--slider-fill', `${Math.max(0, Math.min(100, value / max * 100)).toFixed(1)}%`);
      slider.setAttribute('aria-valuetext', `${fmt(value, digitsOf(key))} ${unitOf(key)}`);
    };
    box.addEventListener('input', event => {
      const slider = event.target.closest?.('[data-habit-slider]');
      if (!slider) return;
      const key = slider.dataset.habitSlider;
      const next = Number(slider.value);
      const row = (state.habits || []).find(item => item && item.date === activeDate);
      if (row) row[key] = next;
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
        ? (focusConclusion.includes('蛋白还差') ? '' : number(min) !== null && value < number(min) ? `还差 ${fmt(number(min) - value, 0)} g` : '已达标')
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
    $('#settings-status').textContent = state.settings.apiConfigured === true ? '已配置 · 密钥不回传' : settingsKnown ? '未配置外部 API' : '配置状态未知';
    $('#estimate-mode').textContent = state.settings.apiConfigured === true ? '照片还需已启用视觉模型。' : settingsKnown ? '当前使用本地估算，不发送给外部模型；结果仍需手动检查确认。' : '尚未加载手机配置，请稍后重试。';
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
    const bodySub = [targetLine,
      weekDelta === null ? '' : `7 日 ${weekDelta >= 0 ? '+' : '−'}${fmt(Math.abs(weekDelta), 1)} kg`,
      !targetLine && bodyFat && number(bodyFat.bodyFat) !== null ? `体脂 ${fmt(bodyFat.bodyFat, 1)}%` : ''
    ].filter(Boolean).join(' · ');

    const cards = [
      {label: '本周训练', value: thisWeek.sessions ? `${fmt(thisWeek.sessions, 0)}${planDays ? ' / ' + fmt(planDays, 0) : ''} 次` : '还没练',
        sub: thisWeek.sessions ? `容量 ${fmt(thisWeek.volume, 0)} kg${volumeDelta === null ? '' : ` · 较上周 ${volumeDelta >= 0 ? '+' : '−'}${Math.abs(volumeDelta)}%`}` : '先记一节',
        progress: planDays ? Math.min(1, thisWeek.sessions / planDays) : null, focus: 'training-form'},
      {label: '身体', value: currentWeight !== null ? `${fmt(currentWeight, 1)} kg` : '—',
        // 只有一条实测体重、尚无目标区间或七日对比时，bodySub 为空；不能反过来写成「还没有体重记录」。
        sub: bodySub || (currentWeight !== null ? '已记录体重' : '还没有体重记录'), progress: null, focus: 'measurement-weight'}
    ];
    box.innerHTML = cards.map(card =>
      `<button type="button" class="peek-card" data-go="records" data-focus="${card.focus}" role="listitem">`
      + `<span class="peek-label">${esc(card.label)}</span><b class="peek-value">${esc(card.value)}</b>`
      + (card.sub ? `<span class="peek-sub">${esc(card.sub)}</span>` : '')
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
    if (detail) detail.textContent = p.enabled !== true ? '到点会收到本地通知；需允许通知权限。' : `已设置 ${p.morningTime || '07:00'} 与 ${p.eveningTime || '20:30'}${p.nextTriggerLabel ? `，下次提醒 ${p.nextTriggerLabel}` : ''}。每天最多 2 条（白天与晚间各一条），两次之间至少间隔 3 小时，不会在同一时段连发两条。周报${p.weeklyEnabled === false ? '已关闭' : `每周${['','一','二','三','四','五','六','日'][number(p.weeklyDay) ?? 7] || '日'} ${p.weeklyTime || '20:00'}`}。精确时间${p.canScheduleExact ? '已就绪' : '可能被系统延迟，请允许「闹钟与提醒」'}；通知权限${p.notificationsGranted ? '已允许' : '未允许'}；后台省电限制${p.batteryExempt ? '已豁免' : '未豁免，提醒可能被系统推迟或吞掉（见「权限自检」）'}。通知正文会自动精简到一行，展开可看全文；记录后还会有一次即时反馈（同样计入每日上限）。`;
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
