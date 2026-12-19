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
