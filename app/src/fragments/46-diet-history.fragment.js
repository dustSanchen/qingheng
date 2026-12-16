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
      const source = ({manual:'手动',local:'本地估算',api:'模型估算','quick-copy':'复制','import':'导入'})[meal.source] || '';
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
