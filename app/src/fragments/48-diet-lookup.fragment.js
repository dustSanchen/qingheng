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
