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
