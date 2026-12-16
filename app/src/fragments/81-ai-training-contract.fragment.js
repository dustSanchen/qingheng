  /* 81-ai-training-contract（80-89 AI 问答层）
   * 契约：只承接训练回答的结构化解析/校验/展示与「上次训练建议」本机存取，不挂事件、不直接改页面。
   * 由 80-ai-chat 拆出（2026-12-16 P1）；旧全局函数名保留供同 IIFE 调用，并注册 QH 模块 aiTraining。
   */
  // ---- 上次训练建议（今天页训练卡的入口行）--------------------------------------------------------
  // 训练问答故意不写进全局问答历史（logToHistory:false），所以单独存一份，只在这里回看；
  // 这样训练卡不会再把饮食类问答当成「上次回答」。
  const TRAINING_JSON_MARKER = '<<<QINGHENG_TRAINING_JSON>>>';
  function trainingFirstInt(value) {
    const hit = String(value ?? '').match(/\d+(?:\.\d+)?/);
    return hit ? Number(hit[0]) : null;
  }
  /**
   * 把模型返回的结构化处方逐项校验成可执行排班：
   * 动作名带器械前缀/高收益规则、组次取整数并夹在合理范围、负重按可装重量落档、有氧只留时长和距离。
   */
  function normalizeTrainingActions(rows) {
    const out = [], seen = new Set();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row || typeof row !== 'object') continue;
      let name = String(row.name || row.exercise || '').trim().slice(0, 40);
      if (typeof planMoveName === 'function') name = planMoveName(name);
      if (name.length < 2 || seen.has(name)) continue;
      seen.add(name);
      const rawDuration = Number(row.durationMin), rawDistance = Number(row.distanceKm);
      // 有氧判定只认显式 cardio、有氧动作名，或「没有组次/负重却只给了时长/距离」的行；
      // 力量动作即使带了 durationMin（总耗时/休息）也不能因此丢掉组次、被改写成有氧。
      const strengthDose = Number(trainingFirstInt(row.sets) || 0) > 0 || Number(trainingFirstInt(row.reps) || 0) > 0 || Number(row.weight) > 0;
      const cardio = row.cardio === true
        || (typeof isCardioName === 'function' && isCardioName(name))
        || (!strengthDose && ((Number.isFinite(rawDuration) && rawDuration > 0) || (Number.isFinite(rawDistance) && rawDistance > 0)));
      if (cardio) {
        const duration = Number.isFinite(rawDuration) && rawDuration > 0 ? Math.min(300, Math.max(1, Math.round(rawDuration))) : null;
        const distance = Number.isFinite(rawDistance) && rawDistance > 0 ? Math.min(200, Math.round(rawDistance * 100) / 100) : null;
        out.push({name, sets: 0, reps: null, weight: null, cardio: true,
          durationMin: duration !== null ? duration : (distance !== null ? null : 20), distanceKm: distance,
          ...(row.note ? {note: String(row.note).slice(0, 80)} : {})});
      } else {
        const bodyweight = (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) || row.bodyweight === true;
        const sets = Math.min(6, Math.max(1, Math.round(trainingFirstInt(row.sets) || 3)));
        const reps = Math.min(50, Math.max(1, Math.round(trainingFirstInt(row.reps) || 8)));
        let weight = null;
        if (!bodyweight && Number(row.weight) > 0) {
          weight = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, Number(row.weight)) : Number(row.weight);
          if (!(weight > 0)) weight = null;
          else weight = Math.round(weight * 10) / 10;
        }
        out.push({name, sets, reps, weight, ...(bodyweight ? {bodyweight: true} : {}), ...(row.note ? {note: String(row.note).slice(0, 80)} : {})});
      }
      if (out.length >= 12) break;
    }
    return out;
  }
  /** Split the visible prose from the machine-readable prescription; accepts the marker or a trailing fenced/raw JSON object. */
  function splitTrainingStructuredReply(raw) {
    const text = String(raw || '').trim();
    let jsonText = '', prose = text;
    const at = text.lastIndexOf(TRAINING_JSON_MARKER);
    if (at >= 0) { prose = text.slice(0, at).trim(); jsonText = text.slice(at + TRAINING_JSON_MARKER.length).trim(); }
    else {
      const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```\s*$/i);
      if (fence && /"actions"\s*:/.test(fence[1])) { jsonText = fence[1].trim(); prose = text.slice(0, fence.index).trim(); }
      else {
        const brace = text.lastIndexOf('{"actions"');
        if (brace >= 0) {
          const candidate = text.slice(brace).trim();
          try { JSON.parse(candidate); jsonText = candidate; prose = text.slice(0, brace).trim(); } catch {}
        }
      }
    }
    let rows = [];
    if (jsonText) {
      const clean = jsonText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      try {
        const parsed = JSON.parse(clean);
        rows = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.actions) ? parsed.actions : []);
      } catch {}
    }
    // 模型只回了结构化块、没有正文时，prose 必须保持为空：不能把标记和原始 JSON 当正文展示/存库。
    return {prose: prose || (rows.length ? '' : text), rows};
  }
  /** Structured actions first; only fall back to legacy prose parsing when the model omitted/garbled the JSON block. */
  function parseTrainingStructuredReply(raw) {
    const split = splitTrainingStructuredReply(raw);
    let actions = normalizeTrainingActions(split.rows);
    let source = actions.length ? 'json' : 'text';
    if (!actions.length) actions = normalizeTrainingActions(typeof parseExercisesFromText === 'function' ? parseExercisesFromText(split.prose) : []);
    return {prose: split.prose, actions, source};
  }
  function trainingActionsHtml(actions, options = {}) {
    if (!Array.isArray(actions) || !actions.length) return '';
    const source = options.source === 'text' ? 'text' : 'json';
    const rows = actions.map((item, index) => {
      const dose = item.cardio
        ? [item.durationMin ? item.durationMin + ' 分钟' : '', item.distanceKm ? item.distanceKm + ' km' : ''].filter(Boolean).join(' · ')
        : `${item.sets || '—'} 组 × ${item.reps || '—'} 次`;
      const kg = item.cardio ? '有氧' : (item.bodyweight ? '自重' : (item.weight ? '约 ' + item.weight + ' kg' : '负重待填'));
      return `<li><span class="training-apply-no">${index + 1}</span><div><strong>${esc(item.name)}</strong><span class="training-apply-dose">${esc(dose)}</span><small>${esc(kg)}</small></div></li>`;
    }).join('');
    return `<div class="training-structured training-apply-schedule" data-training-structured="1"><p class="training-apply-kicker">${source === 'text' ? '文字识别排班 · 建议核对' : '结构化处方 · 已校验可装重量'}</p><ol class="training-apply-list">${rows}</ol><p class="training-apply-note">${source === 'text' ? '回答未附带结构化数据，已从正文识别；加入前请核对动作与组次。' : '动作名、器械前缀、组次与负重已由本机校验；未写 kg 的负重留空，训练时按实际填写。'}</p></div>`;
  }
  const LAST_TRAINING_KEY = 'qingheng.lastTrainingAdvice';
  function readLastTrainingAdvice() {
    try {
      const raw = localStorage.getItem(LAST_TRAINING_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      return saved && saved.answer ? saved : null;
    } catch { return null; }
  }
  function saveLastTrainingAdvice(question, answer, actions = [], structuredSource = 'json', date = localDate()) {
    if (!answer) return;
    try {
      localStorage.setItem(LAST_TRAINING_KEY, JSON.stringify({
        date, question: String(question || '').slice(0, 200),
        answer: String(answer).slice(0, 8000),
        actions: Array.isArray(actions) ? actions.slice(0, 12) : [], structuredSource
      }));
    } catch { }
  }

  // 显式模块契约：只读解析/格式化与存取入口，供其他模块通过 QH.require('aiTraining') 使用。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('aiTraining')) {
    QH.define('aiTraining', {
      normalizeActions: normalizeTrainingActions,
      splitStructuredReply: splitTrainingStructuredReply,
      parseStructuredReply: parseTrainingStructuredReply,
      actionsHtml: trainingActionsHtml,
      readLastAdvice: readLastTrainingAdvice,
      saveLastAdvice: saveLastTrainingAdvice
    });
  }
