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
      items,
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
  /** 预览来源摘要（P1-6）：只回答「这份结果从哪来」，不出现模型/置信度等内部术语。 */
  function previewOriginText(view, items) {
    if (!view || view.editingId) return '';
    if (view.origin === 'openfoodfacts') return '包装食品 · Open Food Facts 每 100g';
    const images = Math.max(0, Math.round(Number(view.images) || 0));
    const hasLabel = (Array.isArray(items) ? items : []).some(item => item && item.fromLabel === true);
    if (images > 0) return `${images} 张照片${hasLabel ? ' · 营养成分表换算' : ''}`;
    if (view.localFoodModel === true) return '文字 · 本机食物库';
    if (view.source === 'local') return '文字 · 本机数据';
    if (view.source === 'api') return '文字估算';
    return '';
  }
  /** 记住菜品冲突提示（P1-5）：与确认值偏差大时只提示不改数。 */
  function memoryLine(item) {
    const hit = typeof rememberedAnchorMismatch === 'function' ? rememberedAnchorMismatch(item) : null;
    if (!hit) return '';
    return `<p class="fine-print estimate-item-memory">与你记住的「${esc(hit.name)}」不同（记住值约 ${hit.kcalPer100} kcal/100g），可对照修改</p>`;
  }
  /** 从「约120-160g」这类取证文本里解析克重区间；解析不出就返回 null，预览不显示区间行。 */
  function parsePortionRange(text) {
    const raw = String(text || '').match(/\d+(?:\.\d+)?/g);
    if (!raw || !raw.length) return null;
    let low = Number(raw[0]), high = raw.length > 1 ? Number(raw[1]) : low;
    if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high <= 0) return null;
    if (low > high) [low, high] = [high, low];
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
        + `<button type="button" class="text-button remember-item">记住这道菜</button>`
        + `</div></div>`;
    }).join('');
    const uncertainty=number(view.uncertaintyPercent) ?? 15;
    draft.uncertaintyPercent=uncertainty; draft.oilGrams=number(view.oilGrams) ?? 0;
    $('#estimate-name').value=view.name || view.items.map(item=>item.name).join('、').slice(0,120);
    const originNode=$('#preview-origin');
    if(originNode){const originText=typeof view.originText === 'string' ? view.originText : '';originNode.textContent=originText;originNode.hidden=!originText;}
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
    if (hubSummary) hubSummary.textContent = `${spec.lunchFrom} 午餐 · ${spec.dinnerFrom} 晚餐 · ${spec.snackFrom} 加餐`;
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
