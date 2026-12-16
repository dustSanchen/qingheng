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
