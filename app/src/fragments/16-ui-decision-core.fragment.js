/* Fragment 16-ui-decision-core -- deterministic, local-only daily decision synthesis.
 * No DOM, no network, no diagnosis: facts are compared by the app's existing thresholds and
 * returned as one prioritized next action plus evidence / data gaps for explainable cards. */
  function buildTodayDecision(input) {
    const src = input || {};
    const agenda = Array.isArray(src.agenda) ? src.agenda.filter(item => item && item.label) : [];
    const trainingAllowed = src.trainingEnabled !== false;
    const today = src.today !== false;
    const num = value => (value === null || value === undefined || !Number.isFinite(Number(value))) ? null : Number(value);
    const proteinNow = num(src.proteinNow), proteinMin = num(src.proteinMin);
    const caloriesNow = num(src.caloriesNow);
    const range = src.calorieRange && Number.isFinite(Number(src.calorieRange.max)) ? {min:num(src.calorieRange.min), max:num(src.calorieRange.max)} : null;
    const fatNow = num(src.fatNow), fatMax = num(src.fatMax);
    const sleep = num(src.sleepHours);
    const sleepAvg7 = num(src.sleepAvg7), sleepNights = Math.max(0, Math.round(num(src.sleepNights) || 0));
    const hasFood = src.hasFood !== false && (proteinNow !== null || caloriesNow !== null);
    const trained = src.trained === true;
    const mealCount = Number.isFinite(Number(src.mealsCount)) ? Math.max(0, Math.round(Number(src.mealsCount))) : 0;
    const plannedToday = src.plannedToday === true;
    const load = src.load && Number.isFinite(Number(src.load.ratio)) ? {flag:String(src.load.flag || 'ok'), ratio:Number(src.load.ratio)} : null;
    const reasons = [], missing = [], evidence = [];
    if (sleep !== null) {
      evidence.push(`睡眠 ${fmt(sleep, 1)} 小时`);
      if (sleep < 6) reasons.push(`昨夜睡眠 ${fmt(sleep, 1)} 小时`);
    } else missing.push('睡眠未记录');
    if (plannedToday) evidence.push(trained ? '今日训练已记录' : '今日按计划训练');
    else if (trained) evidence.push('今天已训练');
    if (proteinNow !== null) evidence.push(proteinMin !== null ? `蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)}/${fmt(proteinMin, 0)} g` : `蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)} g`);
    if (caloriesNow !== null) {
      evidence.push(range ? `热量 ${fmt(caloriesNow, 0)}/${fmt(range.min, 0)}–${fmt(range.max, 0)} kcal` : `热量 ${fmt(caloriesNow, 0)} kcal`);
      if (!range) missing.push('热量目标未测算');
    }
    if (fatNow !== null && fatMax !== null) evidence.push(`脂肪 ${fmt(fatNow, 1)}/${fmt(fatMax, 0)} g`);
    if (load && load.flag === 'high') reasons.push(`近 7 天训练负荷比 ${load.ratio.toFixed(2)}，偏高`);
    else if (load && load.flag === 'low') reasons.push(`近 7 天训练负荷比 ${load.ratio.toFixed(2)}，偏低`);

    let conclusion = '', primaryKey = 'meal', tone = 'info';
    const proteinGap = proteinNow !== null && proteinMin !== null ? Math.round(proteinMin - proteinNow) : 0;
    const proteinProgress = proteinNow !== null && proteinMin !== null
      ? `${trained ? '训练日 · ' : ''}蛋白 ${fmt(proteinNow, proteinNow % 1 ? 1 : 0)} / ${fmt(proteinMin, 0)} g`
      : '';
    const echoFacts = [];
    if (hasFood || mealCount > 0) echoFacts.push(mealCount > 0 ? `已记下 ${mealCount} 餐` : '今天已有饮食记录');
    if (trained) echoFacts.push('训练已记下');
    const echo = echoFacts.join(' · ');
    if (proteinGap > 0) reasons.push(`蛋白还差 ${proteinGap} g`);
    const fatOver = fatNow !== null && fatMax !== null ? fatNow - fatMax : 0;
    const calorieOver = caloriesNow !== null && range && range.max !== null ? caloriesNow - range.max : 0;
    const lowSleep = sleep !== null && sleep < 6;
    const lowSleepAverage = sleepAvg7 !== null && sleepAvg7 < 6.8 && sleepNights >= 3;
    const todayTrainingDue = today && trainingAllowed && plannedToday && !trained;
    const target = String((agenda[0] && agenda[0].target) || '');
    if (!hasFood && caloriesNow === null) {
      conclusion = today ? '今天还没有记录 · 从第一餐开始' : '查看这一天的记录与建议。';
      primaryKey = 'meal';
    } else if (todayTrainingDue && lowSleep) {
      conclusion = `昨夜睡眠 ${fmt(sleep, 1)} 小时 · 今天训练建议减量`;
      primaryKey = 'training'; tone = 'warn';
      reasons.unshift('睡眠不足叠加训练日，优先降低强度或缩短时长');
    } else if (todayTrainingDue && lowSleepAverage) {
      conclusion = `近 7 天平均睡眠 ${fmt(sleepAvg7, 1)} 小时 · 今天训练建议减量`;
      primaryKey = 'training'; tone = 'warn';
      reasons.unshift('近 7 天睡眠偏少叠加训练日，优先降低强度或缩短时长');
    } else if (todayTrainingDue && load && load.flag === 'high') {
      conclusion = `近 7 天训练负荷比 ${load.ratio.toFixed(2)} 偏高 · 今天训练建议保守`;
      primaryKey = 'training'; tone = 'warn';
      reasons.unshift('近期训练负荷偏高，今天优先保证动作质量或缩短时长');
    } else if (proteinGap > 0) {
      conclusion = proteinProgress;
      primaryKey = 'meal'; tone = 'info';
    } else if (fatOver > 0) {
      conclusion = `脂肪已超 ${fmt(fatOver, 0)} g · 下一餐清淡些`;
      primaryKey = 'meal'; tone = 'warn';
    } else if (calorieOver > 0) {
      conclusion = `热量已超上限 ${fmt(calorieOver, 0)} kcal · 下一餐减量`;
      primaryKey = 'meal'; tone = 'warn';
    } else if (todayTrainingDue) {
      conclusion = agenda[0] && agenda[0].label || '今天按计划训练';
      primaryKey = 'training';
    } else if (agenda[0]) {
      conclusion = String(agenda[0].label);
      primaryKey = target === 'training-form' || target === 'ai-plan' ? 'training'
        : (/measurement|body|weight|habit-sleep/.test(target) ? 'body' : 'meal');
    } else if (trained) conclusion = proteinProgress || '今天已训练 · 按计划补齐记录';
    else conclusion = proteinProgress || '今天就按计划走';
    if (!trainingAllowed && primaryKey === 'training') primaryKey = 'meal';
    if (trained) reasons.unshift('今天已记录训练');
    const actions = ['meal', trainingAllowed ? 'training' : '', 'body'].filter(Boolean).map(key => ({
      key, label: key === 'meal' ? '记一餐' : key === 'training' ? '训练' : '身体',
      target: key === 'meal' ? 'meal-text' : key === 'training' ? 'training-form' : 'measurement-weight'
    }));
    return {
      conclusion, echo, primaryKey, tone, actions,
      reasons: [...new Set(reasons.filter(Boolean))],
      evidence: [...new Set(evidence.filter(Boolean))],
      missing: [...new Set(missing.filter(Boolean))],
      confidence: missing.length >= 2 ? 'low' : missing.length === 1 ? 'partial' : 'high'
    };
  }
