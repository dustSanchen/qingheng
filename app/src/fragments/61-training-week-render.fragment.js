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
