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
