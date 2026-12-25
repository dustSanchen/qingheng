/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 智能教练：AI 清单、排课上下文/校验、askAiPlan、训练建议与洞察。从80-ai-chat纯搬家（2026-12-19阶段3）。

  // ---- 智能教练（Phase 2c 从 70-rest 迁入，2026-11-27）------------------------------------------
  // 今日清单存储、排课上下文编译、笔记/重量规则、askAiPlan 流式排课、训练建议窗口与三条洞察。
  /** 旧缓存/AI 流式/最终清单共用的落档兜底：读出来也重新过一遍可装重量，历史遗留的 46kg、17kg 会立即被修正。 */
  /** Explicit "不想练" wins over model output; if every returned move was avoided keep the plan rather than blanking it. */
  function enforceMovePrefsOnPlan(plan) {
    if (!Array.isArray(plan) || !plan.length) return plan;
    const prefs = typeof planPrefs === 'function' ? planPrefs() : null;
    const avoid = prefs && Array.isArray(prefs.avoidMoves) ? prefs.avoidMoves.map(name => String(name || '').trim()).filter(Boolean) : [];
    if (!avoid.length) return plan;
    const hit = name => avoid.some(token => name === token || name.includes(token));
    const kept = plan.filter(item => !item || !item.name || !hit(String(item.name)));
    return kept.length ? kept : plan;
  }
  function sanitizeAiPlanWeights(plan) {
    if (!Array.isArray(plan) || typeof loadableWeightKg !== 'function') return plan;
    return plan.map(item => {
      if (!item || !(Number(item.weight) > 0)) return item;
      const kg = loadableWeightKg(item.name, Number(item.weight));
      if (!(kg > 0) || kg === Number(item.weight)) return item;
      return {...item, weight: kg, weightApprox: item.weightApprox === true || item.weightSource !== 'log'};
    });
  }
  function aiPlanStore(date, value) {
    try {
      if (value === undefined) return sanitizeAiPlanWeights(JSON.parse(localStorage.getItem(AI_PLAN_KEY(date)) || "null"));
      localStorage.setItem(AI_PLAN_KEY(date), JSON.stringify(sanitizeAiPlanWeights(value)));
      // 收进 state.json：备份/迁移带着走（保存时立即同步，清除时同样落库）。
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({aiPlans: collectedAiPlans()});
    } catch { return null; }
  }
  /** 总组数：新计划直接用 sets，旧数据从 dose 里读回。 */
  function aiPlanSets(item) {
    const n = Number(item && item.sets);
    if (Number.isFinite(n) && n > 0) return n;
    const hit = /(\d+)\s*组/.exec(String((item && item.dose) || ""));
    return hit ? Number(hit[1]) : 0;
  }
  function planItemMinutes(item) {
    const cardio = number(item && item.durationMin);
    if (cardio !== null && cardio > 0) return cardio;
    const sets = aiPlanSets(item);
    if (!sets) return 0;
    const name = String((item && item.name) || "");
    const rest = typeof restSecondsFor === "function" ? restSecondsFor(name) : 90;
    return sets * (AI_PLAN_WORK_SECONDS + rest) / 60;
  }
  /** 整份清单的实际占用（含组间休息），向上取整到分钟。 */
  function planMinutes(items) {
    const total = (Array.isArray(items) ? items : []).reduce((sum, item) => sum + planItemMinutes(item), 0);
    return total > 0 ? Math.ceil(total) : 0;
  }
  /**
   * 近期强度信号：近 7 天「累」两次以上、或最近一次就是太累 → 降一档；
   * 一次都没喊累、而「太轻」两次以上 → 加一档；其余保持。
   */
  function effortSignal() {
    const rows = [];
    for (let offset = 0; offset < 10; offset++) {
      const value = effortFor(shiftDay(activeDate, -offset));
      if (value) rows.push({date: shiftDay(activeDate, -offset), value});
    }
    const recent = rows.filter(row => {
      const gap = Math.round((new Date(activeDate + "T00:00:00") - new Date(row.date + "T00:00:00")) / 86400000);
      return gap <= 7;
    });
    const heavy = recent.filter(row => row.value === "tired" || row.value === "tooMuch").length;
    const light = recent.filter(row => row.value === "tooLight").length;
    const last = rows[0] ? rows[0].value : null;
    if (last === "tooMuch" || heavy >= 2) return {level: "deload", last, heavy, light, text: "近 7 天有 " + heavy + " 次练到累，这次总量下调一档"};
    if (light >= 2 && heavy === 0) return {level: "push", last, heavy, light, text: "近 7 天有 " + light + " 次觉得太轻，这次加一档"};
    return {level: "keep", last, heavy, light, text: last ? "上次练下来：" + EFFORT_LABELS[last] : ""};
  }
  /**
   * 今日清单的「控件同步」：清单本体已经播进执行区（2026-11-22），这里只维护
   * 「重排今天」文案、顺延按钮的显隐，以及教练说明与失败原因两行。
   * 2026-11-23 Phase 2：删掉 #ai-plan-list / #ai-plan-fold / #ai-plan-edit / #ai-plan-all /
   * #ai-plan-clear / #ai-plan-summary 的渲染——这些节点在 index.html 里早已不存在，
   * 相关分支永远不会命中（约 160 行僵尸代码）。
   */
  function syncAiPlanControls() {
    renderPlanNote();
    renderPlanTiming();
    const plan = aiPlanStore(activeDate);
    // 没有 AI 清单时 aiPlanStore 返回 null（不是空数组）；启动同步控件不能因此中断首屏渲染。
    const planItems = Array.isArray(plan) ? plan : [];
    const hasPlan = planItems.length > 0;
    const ask = $("#ai-plan-ask");
    if (ask) {
      ask.textContent = hasPlan ? "重排今天" : "AI 排今天";
      ask.setAttribute("aria-label", hasPlan ? "让 AI 重新排今天的动作顺序" : "让 AI 排今天的动作顺序");
    }
    const postpone = $("#ai-plan-postpone");
    if (postpone) {
      const savedToday = typeof exercisesFor === "function" ? exercisesFor(activeDate) : [];
      const week = typeof cachedWeekPlan === "function" ? cachedWeekPlan() : null;
      const weekDay = week && Array.isArray(week.days) ? week.days.find(day => day && day.date === activeDate) : null;
      const hasPendingAI = planItems.some(item => item && item.done !== true);
      const hasDoneAI = planItems.some(item => item && item.done === true);
      const hasPendingWeek = !!(weekDay && Array.isArray(weekDay.exercises) && weekDay.exercises.length);
      postpone.hidden = savedToday.length > 0 || hasDoneAI || !(hasPendingAI || hasPendingWeek);
    }
  }
  /** 兼容入口：清单数据一变就同步控件（名字沿用，调用点与断言都还认它）。 */
  function renderAiPlan() {
    syncAiPlanControls();
  }
  /** 一行模型返回 → 计划条目；完整解析与流式预览共用同一套字段裁剪。 */
  /**
   * 模型常常只给第一个动作写重量；缺重量时用该动作最近一次记录补，
   * 否则「用 AI 排今天」会出现只有杠铃卧推有 kg、其余动作空着的清单。
   */
  /**
   * 重量三层兜底（2026-11-19，1.4.44）：模型给了就用（落到装得出来的档位），
   * 没给就用本地记忆/同族迁移/体重比例算一个——以前只认 14 天内的同名记录，
   * 于是「用 AI 排今天」经常只有第一个动作有 kg。
   */
  function planWeightFor(row) {
    const raw = Number(row && row.weight);
    if (Number.isFinite(raw) && raw > 0) {
      const planned = typeof plannedWeightFor === "function" ? plannedWeightFor(row && row.name) : null;
      // 有同名历史时以本地渐进规则为准：模型看不到 14 天以前的记录，会凭感觉报更高的数。
      if (planned && planned.source === "log" && Number(planned.weight) > 0) return {weight: planned.weight, source: "log", weightApprox: false};
      const kg = typeof loadableWeightKg === "function" ? loadableWeightKg(row.name, raw) : raw;
      return {weight: kg, source: "model", weightApprox: !(planned && planned.source === "log")};
    }
    const planned = typeof plannedWeightFor === "function" ? plannedWeightFor(row && row.name) : null;
    if (planned && Number(planned.weight) > 0) return {weight: planned.weight, source: planned.source, weightApprox: planned.source !== "log"};
    // 推断不出来时按器械给保守起步值（与 38 号周计划同一套：杠铃 40 / 哑铃 8 / 器械 20 / 其它 10）。
    // 以前这里会留空，AI 排出来的配重动作到了保存校验就被「配重动作还要填负重」拦住整份清单（2026-11-23 用户报）。
    const bodyweight = typeof isBodyweightMove === "function" && isBodyweightMove(row && row.name);
    if (bodyweight) return {weight: null, source: "bodyweight", weightApprox: false};
    const gear = typeof exerciseEquip === "function" ? exerciseEquip(row && row.name) : "";
    const START = {barbell: 40, dumbbell: 8, machine: 20};
    const start = START[gear] || 10;
    const snapped = typeof loadableWeightKg === "function" ? loadableWeightKg(row && row.name, start) : start;
    return {weight: snapped || start, source: "gear", weightApprox: true};
  }
  function planItemFromRow(row) {
    const rawName = String(row.name).trim().slice(0, 60);
    const name = typeof planMoveName === 'function' ? planMoveName(rawName) : rawName;
    const guess = planWeightFor(name === rawName ? row : {...row, name});
    return {
      name,
      sets: Number(row.sets) > 0 ? Math.round(Number(row.sets)) : 0,
      reps: Number(row.reps) > 0 ? Math.round(Number(row.reps)) : 0,
      weight: guess.weight,
      weightSource: guess.source,
      weightApprox: guess.weightApprox === true || guess.source === "gear" || guess.source === "family" || guess.source === "inferred",
      distanceKm: Number(row.distanceKm) > 0 ? Number(row.distanceKm) : null,
      durationMin: Number(row.durationMin) > 0 ? Number(row.durationMin) : null,
      reason: String(row.reason || "").slice(0, 60),
      ...(row.note ? {note: String(row.note).slice(0, 60)} : {}),
      source: "ai",
      done: false
    };
  }
  /** 模型偶尔会裹 ```json、末尾多一个逗号、或先寒暄两句：按括号配对取数组，再宽松解析。 */
  function parseAiPlanReply(reply) {
    const text = String(reply || "").replace(/```[a-zA-Z]*/g, "").trim();
    const start = text.indexOf("[");
    if (start < 0) return [];
    let depth = 0, end = -1, inString = false, escaped = false;
    for (let i = start; i < text.length; i++) {
      const ch = text.charAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === "[") depth += 1;
      else if (ch === "]") { depth -= 1; if (!depth) { end = i; break; } }
    }
    if (end < 0) return [];
    const slice = text.slice(start, end + 1).replace(/,\s*([\]}])/g, "$1");
    let rows;
    try { rows = JSON.parse(slice); } catch { return []; }
    if (!Array.isArray(rows)) return [];
    // 组数与有氧距离都为空的行仍是合法动作（用户随后自己填），不在这里删。
    return rows.filter(row => row && String(row.name || "").trim()).slice(0, 12).map(planItemFromRow);
  }
  /**
   * 排课上下文（1.4.47）：把规则与数据在本地算成一张卡，提示词不再逐条贴原始记录。
   * 两份收益：prompt 变短（token），外发的原始数据变少（隐私）。
   */
  function compilePlanContext(date) {
    const prefs = typeof planPrefs === "function" ? planPrefs() : null;
    const profile = state.profile || {};
    const preset = typeof GOAL_PRESETS === "object" ? GOAL_PRESETS[profile.goal] : null;
    const minutes = Number(prefs && prefs.minutes) > 0 ? Number(prefs.minutes) : 45;
    const gear = prefs ? (typeof GEAR_LABELS === "object" && GEAR_LABELS[prefs.gear] ? GEAR_LABELS[prefs.gear] : prefs.gear) : null;
    const template = typeof dayTemplateNote === "function" ? dayTemplateNote(date) : "";
    const done = exercisesFor(date).filter(item => item && item.name).map(item => item.name);
    // 近 28 天有动作记录的天数：用来在等待时给用户一个真实进度（「已取 N 天记录」）。
    let recordDays = 0;
    for (let offset = 0; offset < 28; offset++) {
      if (exercisesFor(shiftDay(date, -offset)).some(item => item && item.name)) recordDays += 1;
    }
    // 只给该部位相关的基线：跨部位的历史对今天没帮助，还会把 prompt 撑长。
    // 部位判定与部位→正则表都收在 55 领域层（planPartFor / PLAN_PART_PATTERNS），这里不再另写一套。
    const family = typeof planPartFor === 'function'
      ? (PLAN_PART_PATTERNS[planPartFor(template)] || /.*/) : /.*/;
    const memory = typeof seedWeightMemoryFromHistory === "function" ? Object.values(seedWeightMemoryFromHistory()) : [];
    const baselines = memory.filter(row => row && Number(row.weight) > 0 && family.test(String(row.name || "")))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 3)
      .map(row => row.name + " " + (row.sets ? row.sets + "x" : "") + (row.reps || 8) + " " + row.weight + "kg");
    const sets = preset && preset.muscleSetsPerWeek ? preset.muscleSetsPerWeek : [6, 10];
    const reps = preset && preset.reps ? preset.reps : [8, 12];
    const rir = preset && preset.rir ? preset.rir : [1, 3];
    const lines = [
      "本次上下文（本地已按记录算好，直接按它排）：",
      "- 部位：" + (template || "按轮换"),
      "- 时长：" + minutes + " 分钟（含热身与组间休息，总组数按这个时长装）",
      "- 每部位组数：" + sets[0] + "~" + sets[1] + " 组；次数 " + reps[0] + "~" + reps[1] + "；RIR " + rir[0] + "~" + rir[1],
      "- 目标：" + (typeof GOAL_LABEL === "object" ? (GOAL_LABEL[profile.goal] || "未填") : "未填") + "；体重：" + (profile.weight || "未填") + " kg" + (gear ? "；器械：" + gear : ""),
      baselines.length ? "- 该部位基线：" + baselines.join("；") : "- 该部位基线：没有记录，按体重比例给起步重量",
      done.length ? "- 今天已记录：" + done.join("、") : "- 今天还没有训练记录"
    ];
    return {date, minutes, template, baselines, done, recordDays, sets, text: lines.join("\n")};
  }
  /**
   * 本地校验器（1.4.47）：规则搬出提示词之后，必须在这里兜住。
   * 重量落到可装档位、组数收到 1~5、超时长从末尾动作减组（至少留第一个动作）。
   */
  function validatePlanAgainstContext(plan, context) {
    if (!Array.isArray(plan)) return plan;
    for (const item of plan) {
      if (!item) continue;
      if (Number(item.weight) > 0 && typeof loadableWeightKg === "function") {
        const kg = loadableWeightKg(item.name, Number(item.weight));
        if (kg > 0) item.weight = kg;
      }
      if (Number(item.sets) > 5) item.sets = 5;
      if (!(Number(item.sets) >= 1)) item.sets = 1;
    }
    const limit = Number(context && context.minutes) > 0 ? Number(context.minutes) : 45;
    let guard = 0;
    while (typeof planMinutes === "function" && planMinutes(plan) > limit + 3 && guard < 16) {
      guard += 1;
      const shrinkable = plan.filter(item => item && !item.bodyweight && !(Number(item.distanceKm) > 0) && Number(item.sets) > 1);
      if (!shrinkable.length) break;
      const last = shrinkable[shrinkable.length - 1];
      last.sets = Number(last.sets) - 1;
    }
    return plan;
  }
  async function askAiPlan(button) {
    if (!button) return;
    if (!externalConsent()) { notice("请先到「我的 → 数据与关于」开启外部模型授权。"); return; }
    // window.QinghengStream 是单实例：同时再跑一条 AI 请求会互相覆盖，先占位。
    if (typeof claimAiChatStream === "function" && !claimAiChatStream("plan")) {
      notice("另一条 AI 请求还在进行，等它结束后再排。");
      return;
    }
    button.disabled = true;
    const original = button.textContent;
    button.textContent = "正在排…";
    showBusy("正在排今天的动作顺序…", "plan-busy");
    // 首包要等十几秒：把等待拆成可读的阶段，能用真实数字的地方就用真实数字。
    const waitStarted = Date.now();
    let planStageInfo = null;
    let planShownRows = 0;
    const tickTimer = setInterval(() => {
      if (planShownRows > 0) return; // 流式已开始，文案交给 onDelta
      const waited = Math.round((Date.now() - waitStarted) / 1000);
      if (planStageInfo && waited < 3) {
        showBusy("已取 " + (planStageInfo.recordDays || 0) + " 天记录、" + (planStageInfo.baselines.length || 0) + " 条基线，正在排…", "plan-busy");
      } else if (planStageInfo && waited < 8) {
        showBusy("正在按你的口径排（" + planStageInfo.minutes + " 分钟 · 每部位 " + planStageInfo.sets[0] + "~" + planStageInfo.sets[1] + " 组）…已等 " + waited + " 秒", "plan-busy");
      } else if (waited < 15) {
        showBusy("模型在思考，一般 10~15 秒…已等 " + waited + " 秒", "plan-busy");
      } else {
        showBusy("模型还在排，已等 " + waited + " 秒（不用重点）", "plan-busy");
      }
    }, 1000);
    // 慢的时候要说清还在等模型，别让按钮无声地停在「正在排…」。
    const slowTimer = setTimeout(() => showBusy("模型还在排，一般要半分钟左右，请再等一会儿…", "plan-busy"), 12000);
    const planBefore = aiPlanStore(activeDate) || [];
    // 流式期间收到的全文要留一份：后端 done 事件偶尔不带 reply，只剩 deltas；
    // 不给这份兜底，最后一步会解析出空清单、把刚画出来的动作全清掉（2026-11-23 用户报「排了但存不了」）。
    let streamedText = "";
    // 本地计时：慢的时候要能说清是「模型第一句就慢」还是「写得长」，别靠感觉。
    const planStarted = Date.now();
    let planFirstRowAt = 0;
    try {
      // 素材也放在 try 里：任何一步抛错都要落进 catch，不能让按钮卡死在「正在排…」。
      const prefs = typeof planPrefs === "function" ? planPrefs() : null;
      const likedMoves = [...new Set([
        ...(prefs && Array.isArray(prefs.likedMoves) ? prefs.likedMoves : []),
        ...(typeof frequentExerciseNames === 'function' ? frequentExerciseNames(28) : [])
      ])];
      const avoidMoves = prefs && Array.isArray(prefs.avoidMoves) ? prefs.avoidMoves : [];
      const profile = state.profile || {};
      const done = exercisesFor(activeDate).filter(item => item && item.name).map(item => item.name + " " + (item.sets || "") + "x" + (item.reps || ""));
      // 用户对今天的要求：原样交给模型，让它按教练视角判断要不要照办（不无条件服从）。
      const requestBox = $("#plan-request");
      const requestText = String((requestBox && requestBox.value) || "").trim().slice(0, 200);
      // 规则与数据先在本地编译成一张上下文卡；提示词不再贴原始记录（token 与隐私双赢）。
      const context = compilePlanContext(activeDate);
      planStageInfo = context;
      const library = typeof librarySummary === "function" ? librarySummary(2) : "";
      // 部位只有一个来源：与问答的「训练建议」共用 dayTemplateNote，别再各猜一次。
      const rotationText = typeof dayTemplateNote === "function" ? dayTemplateNote(activeDate) : "";
      const prompt = [
        "请为今天排一个按顺序执行的训练清单。",
        rotationText,
        "信息：目标=" + (GOAL_LABEL[profile.goal] || "未填") + "；体重=" + (profile.weight || "未填") + "kg；每周练=" + (prefs && prefs.days ? prefs.days : (plannedSessions() || "未填")) + "；分化=" + (prefs ? prefs.split : "未填") + "；器械=" + (prefs ? (typeof GEAR_LABELS === "object" && GEAR_LABELS[prefs.gear] ? GEAR_LABELS[prefs.gear] : prefs.gear) : "未填")
          + "；时长=" + (prefs ? prefs.minutes : 45) + " 分钟。"
          + (prefs && prefs.gear === "mixed" ? "器械不限，清单里混用杠铃、哑铃、器械与自重，不要只用一种。" : ""),
        context.text,
        library ? "训练规则（必须遵守）：\n" + library : "",
        (() => {
          const signal = effortSignal();
          if (!signal.text) return "";
          const rule = signal.level === "deload" ? "按降载排：每个配重动作少一组，重量不超过上次，有氧保持不变。"
            : signal.level === "push" ? "按加量排：第一个复合动作多给一组，其余保持。"
              : "按上次节奏排，不要因为一次反馈就大改。";
          return "最近强度反馈（用户自己点的）：" + signal.text + "。" + rule;
        })(),
        requestText ? "用户今天的要求（可能不专业，需要你判断）：" + requestText : "",
        likedMoves.length ? "我的常练/喜欢动作（优先安排并尽量保留在清单里）：" + likedMoves.join("、") + "。" : "",
        avoidMoves.length ? "我不想练的动作（不要主动安排；若与常练冲突，以不想练为准）：" + avoidMoves.join("、") + "。" : "",
        requestText ? "判断原则：先保目标口径（部位轮换、每周组数、时长预算）与安全。要求合理就照办；会挤爆时长、违背轮换或增加受伤风险就不照办，改成更合适的安排，并把一句不超过 40 字的原因写进第一个动作的 note 字段。没有上述情况时不要输出 note。" : "",
        "每个动作的 reason 只写一句、不超过 8 个字，写为什么排它；动作总数按上面的时长装，宁少勿多。",
        "以训练效果优先：以健身房常见基础动作和用户近期常练动作（卧推、上斜卧推、肩推、侧平举、绳索下压、高位下拉、划船、引体向上、深蹲、腿举、腿屈伸、腿弯举、硬拉/罗马尼亚硬拉、弯举等）为主；可适当安排不常练但收益明显的动作（保加利亚分腿蹲、面拉、直臂下压、高脚杯深蹲、仰卧臂屈伸），作为辅助动作且一次训练最多出现 1 个，并写清器械前缀；避免偏门花哨或风险高收益不明确的动作（Y字侧平举、借力推、早安式），除非用户近期常练或明确要求。",
        "负重（每个配重动作都必须给 weight，不要留空）：①上面有同名记录就按渐进给——上次做到 8 次以上进一档（上肢 +2.5 kg、下肢 +5 kg），6~7 次持平，5 次以下退一档；②只有同族动作的记录就按它的 85% 估；③完全没记录就按体重起步：杠铃卧推 0.5 倍体重、深蹲 0.6、硬拉 0.7、划船 0.45、肩推 0.3，哑铃按单手减半，器械取杠铃的 0.8 倍。",
      "动作名必须带器械前缀（如「杠铃卧推」「哑铃上斜卧推」「哑铃仰卧臂屈伸」「绳索下压」），不要只写「仰卧臂屈伸」这种看不出器械、容易算错配重的名字。",
      "重量要按实际健身房配重装得出来：通常杠铃 = 20 kg 空杆 + 两边对称加片（如总重 60、65、70，不给 62.5 这种装不出的数）；哑铃按常见档位（如 2.5、5、7.5、10、12.5…，不给 46 这种零数）；器械按实际配重档；宁可给常见整档也不要给无法装载的零数。",
        "自重动作（引体向上、俯卧撑、双杠臂屈伸、平板支撑、卷腹）weight 留空，用次数表达进步。",
        "只输出 JSON 数组，第一个字符是 [，不要解释、不要代码块标记。"
      ].filter(Boolean).join("\n");
      // focus:"plan" 走后端专用的「只出 JSON」提示词；tier:"fast" 会追加「最多 3 句」，与 JSON 直接冲突。
      const payload = {question: prompt, date: activeDate, webSearch: false, focus: "plan", allowExternal: true, logToHistory: false};
      let data;
      try {
        // 边流边画：模型每吐完一个动作就先出现在列表里，不用盯着空列表等整段结束。
        let streamed = "", shown = 0;
        window.QinghengStream = {onDelta: chunk => {
          if (!chunk) return;
          streamed += chunk;
          streamedText += chunk;
          const rows = partialPlanRows(streamed);
          if (rows.length > shown) {
            shown = rows.length;
            planShownRows = rows.length;
            if (!planFirstRowAt) planFirstRowAt = Date.now();
            aiPlanStore(activeDate, rows.slice(0, 12).map(planItemFromRow));
            renderAiPlan();
            showBusy("已排好 " + shown + " 个动作，继续中…", "plan-busy");
          }
        }};
        data = await api("/api/chat/stream", payload);
      } catch (streamError) {
        // 流式不可用（浏览器演示、断网、服务商不支持）：退回一次性接口，行为与旧版一致。
        // 已经画出动作时不清空：那份清单用户看得见，退回一次性接口失败也不该让它消失。
        if (!planShownRows) {
          aiPlanStore(activeDate, planBefore);
          renderAiPlan();
        }
        showBusy("模型还在排，请再等一会儿…", "plan-busy");
        data = await api("/api/chat", payload);
      } finally {
        window.QinghengStream = null;
      }
      const finalText = String(data && data.reply ? data.reply : streamedText);
      let plan = enforceMovePrefsOnPlan(validatePlanAgainstContext(applyEffortSignalToPlan(parseAiPlanReply(finalText)), context));
      if (!plan.length) {
        // done 事件没带 reply 时，退回流式期间收到的全文再解析一次。
        plan = enforceMovePrefsOnPlan(validatePlanAgainstContext(applyEffortSignalToPlan(parseAiPlanReply(streamedText)), context));
      }
      if (!plan.length) {
        // 一份都没解析出来：把原来的清单放回去，别让用户白等还丢计划。
        aiPlanStore(activeDate, planBefore);
        renderAiPlan();
        throw new Error("模型这次没有给出清单，原清单已保留；请再点一次重试。");
      }
      aiPlanStore(activeDate, plan);
      // 教练说明：模型把「为什么不完全照办」写进第一个动作的 note，单独取出来显示。
      // 优先用已解析的行（JSON.parse 已经处理过转义）；取不到再在原文里扫一遍 note 的值，
      // 手写扫描而不是正则：正则里的引号会被源码切片脚本误当成字符串边界（测试里踩过）。
      let noteText = plan.map(item => item && item.note).find(Boolean) || "";
      if (!noteText) {
        const marker = '"note"';
        const at = finalText.indexOf(marker);
        const colon = at >= 0 ? finalText.indexOf(':', at + marker.length) : -1;
        const open = colon >= 0 ? finalText.indexOf('"', colon) : -1;
        if (open >= 0) {
          let out = '', escaped = false;
          for (let i = open + 1; i < finalText.length && out.length < 120; i += 1) {
            const ch = finalText.charAt(i);
            if (escaped) { out += ch; escaped = false; continue; }
            if (ch === '\\') { escaped = true; continue; }
            if (ch === '"') break;
            out += ch;
          }
          noteText = out.trim();
        }
      }
      writePlanNote(activeDate, String(noteText || "").slice(0, 60));
      // 清单落库同时把重量记进本地记忆：下次排课同名动作直接按上次表现渐进。
      if (typeof rememberPlanWeights === "function") rememberPlanWeights(plan);
      renderAiPlan();
      // 计划只写进 aiPlanStore 不够：执行区要重新播种成可勾选的行，否则用户看到的是空表单、
      // 按「保存训练」只会提示「还没有动作可保存」——这就是「排了但存不了」的现场（2026-11-23）。
      if (typeof renderTrainingLog === "function") renderTrainingLog();
      // 今日页的「今日清单」读的是同一份数据，排完必须一起刷，否则两个页面各说各话。
      if (typeof renderAdviceOrder === "function") renderAdviceOrder();
      // 模型偶尔只回一两个动作：留着重排的入口，但要说清"这次偏少"，别让用户以为本该如此。
      const wantMinutes = Number(prefs && prefs.minutes ? prefs.minutes : 45) || 45;
      // 耗时写进提示与本地缓存：慢的时候能分开「首条就慢」和「写得长」。
      const planTotalMs = Date.now() - planStarted;
      const firstMs = planFirstRowAt ? planFirstRowAt - planStarted : null;
      // 本地校验后的真实结果也写进去：几个动作、几组、折算多少分钟、上限多少。
      const planSets = plan.reduce((sum, item) => sum + (Number(item && item.sets) || 0), 0);
      const planNeed = typeof planMinutes === "function" ? planMinutes(plan) : null;
      const timingText = "（耗时 " + (planTotalMs / 1000).toFixed(1) + " 秒" + (firstMs !== null ? "，首条 " + (firstMs / 1000).toFixed(1) + " 秒" : "") + "）";
      try { localStorage.setItem("qingheng.planTiming." + activeDate, JSON.stringify({total: planTotalMs, first: firstMs, rows: plan.length, sets: planSets, minutes: planNeed, limit: context.minutes, chars: finalText.length, at: new Date().toISOString()})); } catch {}
      if (typeof renderPlanTiming === "function") renderPlanTiming();
      if (plan.length < 3 && wantMinutes >= 30) {
        notice("模型这次只排了 " + plan.length + " 个动作，比 " + wantMinutes + " 分钟的量少；可以点「修改」补动作，或再点一次重排。" + timingText);
      } else {
        notice("已按顺序排好今天的 " + plan.length + " 个动作" + timingText + "。");
      }
    } catch (error) {
      // 失败也要留证据：toast 会消失，卡片上这行不会。
      try { localStorage.setItem("qingheng.planTiming." + activeDate, JSON.stringify({total: Date.now() - planStarted, first: null, rows: 0, error: String(error && error.message ? error.message : error).slice(0, 80), at: new Date().toISOString()})); } catch {}
      renderAiPlan();
      notice("排训练顺序失败：" + (error && error.message ? error.message : "未知错误"));
    } finally {
      clearInterval(tickTimer);
      clearTimeout(slowTimer);
      button.disabled = false;
      button.textContent = original;
      hideBusy();
      if (typeof releaseAiChatStream === "function") releaseAiChatStream("plan");
    }
  }
  function installAiPlan() {
    const ask = $("#ai-plan-ask");
    if (!ask || ask.dataset.wired) return;
    ask.dataset.wired = "1";
    ask.addEventListener("click", () => askAiPlan(ask));
    const postpone = $("#ai-plan-postpone");
    if (postpone && !postpone.dataset.wired) {
      postpone.dataset.wired = "1";
      postpone.addEventListener("click", () => {
        if (typeof postponeTodayTraining === "function") postponeTodayTraining();
      });
    }
    renderAiPlan();
  }
  /**
   * Three things the log can answer without any model call: which lift stopped moving, what to swap it
   * for, and whether this week's volume is a deload candidate. Reuses weeklyVolume() so the Monday
   * boundary and the volume formula stay in one place.
   */
  function trainingInsights() {
    const rows = typeof weeklyVolume === 'function' ? weeklyVolume() : [];
    const swaps = {'深蹲': '腿举', '卧推': '上斜哑铃卧推', '硬拉': '罗马尼亚硬拉', '划船': '引体向上', '肩推': '侧平举', '腿举': '保加利亚分腿蹲', '推举': '哑铃肩推'};
    const insights = [];
    // 负荷判定与趋势页共用 acwrFromDailyLoads，不再各算一套：卡片说「偏高」而趋势页说「正常」是最伤信任的那种不一致。
    const load = typeof acwrFromDailyLoads === 'function' && typeof dailyLoads === 'function'
      ? acwrFromDailyLoads(dailyLoads(28), activeDate) : null;
    if (load && Number.isFinite(load.ratio)) {
      if (load.flag === 'high') insights.push({tag: '负荷', text: `近 7 天训练负荷是近 4 周周均的 ${load.ratio} 倍，偏高；本周减载或安排一天完全休息`});
      else if (load.flag === 'low' && load.ratio > 0) insights.push({tag: '负荷', text: `近 7 天负荷只有平时的 ${load.ratio} 倍，偏低；停练或减量时优先保住蛋白摄入与睡眠`});
    }
    for (const row of rows) {
      if (!(row.prevVolume > 0) || row.lastVolume > row.prevVolume * 1.02) continue;
      const swap = swaps[row.name];
      insights.push({tag: '停滞', text: `${row.name} 连续两周没有进步（${fmt(row.prevVolume,0)} → ${fmt(row.lastVolume,0)} kg 容量）${swap ? `，可以换成 ${swap} 练 4~6 周` : ''}`});
    }
    let last = 0, prev = 0;
    for (const row of rows) {last += row.lastVolume; prev += row.prevVolume;}
    if (prev > 0 && last > prev * 1.25) insights.push({tag: '容量', text: `本周总容量比上周高 ${fmt((last / prev - 1) * 100, 0)}%；如果连着两周都这样，下周减量 40% 当 deload`});
    if (!insights.length) {
      const trained = trainedOn(localDate());
      insights.push({tag: '状态', text: trained ? '今天已训练；容量连续两周上升，说明渐进超负荷在生效。' : '今天还没记录训练；练完记一条，下周就能看出哪个动作停了。'});
    }
    return insights.slice(0, 3);
  }
  /** Renders those insights into the 今天-page training card. */
  function renderTrainingInsights() {
    const box = $('#training-advice-insights');
    if (!box) return;
    box.innerHTML = trainingInsights().map(item =>
      `<div class="adv-insight"><span class="adv-insight-tag">${esc(item.tag)}</span><p>${esc(item.text)}</p></div>`
    ).join('');
  }
  /** 流式期间只认已经闭合的 {...}，先画出来；最后仍以完整数组为准。 */
  function partialPlanRows(text) {
    const source = String(text || "");
    const start = source.indexOf("[");
    if (start < 0) return [];
    const rows = [];
    let depth = 0, objStart = -1, inString = false, escaped = false;
    for (let i = start; i < source.length; i++) {
      const ch = source.charAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === "{") { if (depth === 0) objStart = i; depth += 1; }
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0 && objStart >= 0) {
          try {
            const row = JSON.parse(source.slice(objStart, i + 1));
            if (row && String(row.name || "").trim()) rows.push(row);
          } catch { }
          objStart = -1;
        }
      }
    }
    return rows;
  }

  let lastTrainingReply = "";
  /**
   * 替换「今天的训练计划」（只写 aiPlanStore，不写 /api/habits）：
   * 问答 → 练什么 生成的是待练排班，练完勾选保存才计入已完成/已记录训练。
   * 已完成的计划项（done:true）保留；支持一键撤销恢复替换前计划。
   */
  function replaceTodayPlanWithAdvice(items) {
    const wanted = (Array.isArray(items) ? items : []).filter(item => item && String(item.name || '').trim());
    if (!wanted.length) { notice('没有可替换的计划动作。', true); return false; }
    const previousPlan = aiPlanStore(activeDate);
    const prevList = Array.isArray(previousPlan) ? previousPlan.map(item => ({...item})) : [];
    const preservedDone = prevList.filter(item => item && item.done === true);
    const doneNames = new Set(preservedDone.map(item => String(item.name || '').trim()));
    const prevDraft = (typeof trainingDrafts !== 'undefined' && trainingDrafts && typeof trainingDrafts.get === 'function')
      ? trainingDrafts.get(activeDate) : null;
    const draftHasDone = Array.isArray(prevDraft) && prevDraft.some(row => row && Array.isArray(row.setDetails) && row.setDetails.some(set => set && set.done === true));
    const nextPlan = preservedDone.slice();
    const added = [];
    for (const item of wanted) {
      const name = String(item.name).trim().slice(0, 60);
      if (!name || doneNames.has(name)) continue;
      const rawWeight = number(item.weight);
      const weight = typeof isBodyweightMove === 'function' && isBodyweightMove(name) && rawWeight !== null && rawWeight <= 0 ? null : rawWeight;
      const entry = {
        name,
        sets: number(item.sets) === null ? null : number(item.sets),
        reps: number(item.reps) === null ? null : number(item.reps),
        weight,
        done: false
      };
      if (item.cardio === true) entry.cardio = true;
      if (item.bodyweight === true) entry.bodyweight = true;
      if (number(item.distanceKm) !== null) entry.distanceKm = number(item.distanceKm);
      if (number(item.durationMin) !== null) entry.durationMin = number(item.durationMin);
      if (item.note) entry.note = String(item.note).slice(0, 80);
      nextPlan.push(entry);
      doneNames.add(name);
      added.push(name);
    }
    aiPlanStore(activeDate, nextPlan);
    if (typeof clearSeedMuted === 'function') clearSeedMuted(activeDate);
    if (!draftHasDone && typeof forgetTrainingDraft === 'function') forgetTrainingDraft(activeDate);
    if (typeof renderAiPlan === 'function') renderAiPlan();
    if (typeof renderTrainingLog === 'function') renderTrainingLog();
    if (typeof renderAdviceOrder === 'function') renderAdviceOrder();
    const savedCompleted = (typeof exercisesFor === 'function' ? exercisesFor(activeDate) : []).filter(item => typeof trainingRowIsCompleted === 'function' && trainingRowIsCompleted(item)).length;
    notice('已替换今天的训练计划：' + (added.length ? added.join('、') : '未新增动作') + (savedCompleted ? '（已记录的 ' + savedCompleted + ' 个已完成动作保持不变）' : '') + '。未计入已完成训练，练完勾选保存即可。', false, {
      label: '撤销',
      run: () => {
        aiPlanStore(activeDate, Array.isArray(previousPlan) ? prevList : null);
        if (!draftHasDone && prevDraft && typeof trainingDrafts !== 'undefined' && trainingDrafts && typeof trainingDrafts.set === 'function') {
          trainingDrafts.set(activeDate, prevDraft);
        }
        if (typeof renderAiPlan === 'function') renderAiPlan();
        if (typeof renderTrainingLog === 'function') renderTrainingLog();
        if (typeof renderAdviceOrder === 'function') renderAdviceOrder();
        notice('已撤销，恢复替换前的训练计划。');
      }
    });
    return true;
  }

  let lastTrainingActions = [];
  let lastTrainingActionsDate = "";
  function installTrainingAdvice() {
    const form = $('#training-advice-form'), input = $('#training-advice-input');
    const answerBox = $('#training-advice-answer'), feedbackBox = $('#training-advice-feedback'), chips = $('#training-advice-chips');
    if (!form || !input) return;
    const presets = ['今天练什么最划算？', '只有 40 分钟，怎么排？', '昨晚没睡好，今天强度怎么调？'];
    if (chips) chips.innerHTML = presets.map((text, index) => `<button type="button" class="button subtle" data-training-preset="${index}">${esc(text)}</button>`).join('');
    if (chips) chips.addEventListener('click', event => {
      const button = event.target.closest('[data-training-preset]');
      if (!button) return;
      input.value = presets[Number(button.dataset.trainingPreset)] || '';
      input.focus();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const question = input.value.trim() || (adviceImage ? '结合这张照片给今天的训练建议。' : '');
      if (adviceImageBusy) {feedback(feedbackBox, '照片还在压缩，请稍等一下。', true); return;}
      if (!question) {feedback(feedbackBox, '先写一句要问的训练问题。', true); return;}
      if (!externalConsent()) {feedback(feedbackBox, '请先到「我的 → 数据与关于」开启外部模型授权。', true); return;}
      if (adviceImage && (state.settings.apiConfigured !== true || state.settings.visionEnabled !== true || !state.settings.visionModel)) {feedback(feedbackBox, '带照片提问需要已启用的视觉模型：请先在「我的 → AI 模型与密钥」配置。', true); return;}
      if (!navigator.onLine) {feedback(feedbackBox, '当前离线；可先记录数据，联网后再问。', true); return;}
      if (typeof claimAiChatStream === 'function' && !claimAiChatStream('advice')) {feedback(feedbackBox, '另一条 AI 请求还在进行，等它结束后再问。', true); return;}
      uiHaptic('light');
      feedback(feedbackBox, '正在生成…');
      const button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      const submittedImage = adviceImage, submittedPhotoMeta = photoMeta(advicePhotoMeta);
      // P0：部位与「排今天」同源。dayTemplateNote 在没有周计划时给空串，问题照原样发。
      const adviceDate = activeDate;
      const templateNote = typeof dayTemplateNote === 'function' ? dayTemplateNote(adviceDate) : '';
      const movePref = typeof planPrefs === 'function' ? planPrefs() : null;
      const likedMoves = [...new Set([
        ...(movePref && Array.isArray(movePref.likedMoves) ? movePref.likedMoves : []),
        ...(typeof frequentExerciseNames === 'function' ? frequentExerciseNames(28) : [])
      ])];
      const avoidMoves = movePref && Array.isArray(movePref.avoidMoves) ? movePref.avoidMoves : [];
      const moveNote = [likedMoves.length ? '我的常练/喜欢动作（优先安排）：' + likedMoves.join('、') + '。' : '',
        avoidMoves.length ? '我不想练的动作（不要主动安排；若与常练冲突，以不想练为准）：' + avoidMoves.join('、') + '。' : ''].filter(Boolean).join(' ');
      const questionWithNote = [templateNote, moveNote, question].filter(Boolean).join('\n');
      // 训练建议走流式，和问答页一样能看到「正在思考…」与逐字输出；不支持时退回一次性接口。
      const payload = {question: questionWithNote, focus: 'training', date: adviceDate, allowExternal: true, anchors: anchorSummary(), preferences: readPreferences(), webSearch: false, logToHistory: false, ...(submittedImage ? {image: submittedImage, ...submittedPhotoMeta} : {})};
      try {
        let data = null;
        if (answerBox) {answerBox.hidden = false; answerBox.innerHTML = '';}
        const trainingStreamView = raw => {
          const cut = raw.indexOf(TRAINING_JSON_MARKER);
          return cut >= 0 ? raw.slice(0, cut).trimEnd() : raw;
        };
        try {
          data = await streamInto(answerBox, payload, '模型正在思考…', trainingStreamView);
        } catch (streamError) {
          feedback(feedbackBox, '流式输出不可用，正在一次性生成…');
          data = await api('/api/chat', payload);
        }
        const reply = String(data && data.reply || '').trim();
        if (!reply) throw new Error('模型没有返回可读的回答，请重试。');
        const parsedAdvice = parseTrainingStructuredReply(reply);
        const prose = parsedAdvice.prose || (parsedAdvice.actions.length ? '已按今天的训练给出下面的排班，核对后可替换今天的训练。' : reply.replace(TRAINING_JSON_MARKER, '').trim());
        lastTrainingActions = parsedAdvice.actions;
        lastTrainingActionsDate = adviceDate;
        if (answerBox) {
          answerBox.hidden = false;
          answerBox.innerHTML = insightCardHtml({
            answer: prose,
            label: '训练教练',
            training: true,
            fullByDefault: true,
            long: false,
            hideAction: true,
            extraFoot: '<div class="button-row" id="training-advice-addrow"><button type="button" class="button subtle" id="training-advice-add">用建议替换今天的计划</button></div>',
            after: trainingActionsHtml(parsedAdvice.actions, {source: parsedAdvice.source})
          });
          lastTrainingReply = prose;
          if (typeof saveLastTrainingAdvice === 'function') saveLastTrainingAdvice(question, prose, parsedAdvice.actions, parsedAdvice.source, adviceDate);
          try {
            await api('/api/chatlog', {entry: {date: adviceDate, question, answer: prose, focus: 'training', trainingActions: parsedAdvice.actions}});
            await loadState({quiet: true});
          } catch {}
          if (typeof renderLastChat === 'function') renderLastChat();
          clearAdviceImage();
          nextFrame(() => {if (answerBox.isConnected) uiScrollIntoView(answerBox, {block: 'start'});});
          const addButton = $("#training-advice-add");
          if (addButton) addButton.addEventListener("click", async () => {
            if (lastTrainingActionsDate && lastTrainingActionsDate !== activeDate) { notice("训练建议是按 " + lastTrainingActionsDate + " 生成的；当前查看日期已切到 " + activeDate + "，请重新获取建议或切回该日期。", true); return; }
            const parsed = Array.isArray(lastTrainingActions) && lastTrainingActions.length ? lastTrainingActions : normalizeTrainingActions(parseExercisesFromText(lastTrainingReply));
            if (!parsed.length) { notice("这段回答里没有识别到带组次的动作写法，可以在训练日志里手动记。", true); return; }
            const existingPlan = (typeof aiPlanStore === 'function' ? aiPlanStore(activeDate) : null) || [];
            const pendingPlan = existingPlan.filter(item => item && item.name && item.done !== true);
            const completedRows = exercisesFor(activeDate).filter(item => typeof trainingRowIsCompleted === 'function' && trainingRowIsCompleted(item));
            const minutes = typeof planMinutes === 'function' ? planMinutes(parsed) : 0;
            const itemsHtml = parsed.map((item, index) => `<li><span class="training-apply-no">${index + 1}</span><div><strong>${esc(item.name)}</strong><span class="training-apply-dose">${item.cardio ? [item.durationMin ? item.durationMin + ' 分钟' : '', item.distanceKm ? item.distanceKm + ' km' : ''].filter(Boolean).join(' · ') || '有氧' : (item.sets ? item.sets + ' 组' : '') + (item.reps ? ' × ' + item.reps + ' 次' : '')}</span><small>${item.cardio ? '有氧' : (item.bodyweight ? '自重' : (item.weight ? item.weight + ' kg' : '负重待填'))}</small></div></li>`).join('');
            const planNote = pendingPlan.length
              ? `<p class="training-apply-current">会替换原训练计划里的 ${pendingPlan.length} 个未完成动作：${esc(pendingPlan.map(item => item.name).slice(0, 4).join('、'))}${pendingPlan.length > 4 ? ' 等' : ''}。</p>`
              : '<p class="training-apply-current">会设为今天的训练计划（待练排班）。</p>';
            const completedNote = completedRows.length
              ? `<p class="training-apply-current">已记录的 ${completedRows.length} 个已完成动作（${esc(completedRows.map(item => item.name).slice(0, 4).join('、'))}${completedRows.length > 4 ? ' 等' : ''}）保持不变。</p>`
              : '';
            const scheduleHtml = `<div class="training-apply-schedule"><p class="training-apply-kicker">今日训练计划 · 待练排班${minutes ? ' · 约 ' + minutes + ' 分钟' : ''}</p><ol class="training-apply-list">${itemsHtml}</ol>${planNote}${completedNote}<p class="training-apply-note">不会直接计入已完成训练记录；在「记录 → 训练」里勾选并结束训练后才落库。未写 kg 的负重留空，训练时按实际填写。</p></div>`;
            const go = await askConfirm("将用这 " + parsed.length + " 个动作替换今天的训练计划：",
              {title: "替换今天的训练计划", ok: pendingPlan.length ? "替换未完成计划" : "设为今天的计划", cancel: "先不替换", bodyHtml: scheduleHtml});
            if (!go) return;
            addButton.disabled = true;
            try { replaceTodayPlanWithAdvice(parsed); } finally { addButton.disabled = false; }
          });
        }
        feedback(feedbackBox, '');
      } catch (error) {
        feedback(feedbackBox, error.message, true);
      } finally {
        if (button) button.disabled = false;
        if (typeof releaseAiChatStream === 'function') releaseAiChatStream('advice');
      }
    });
  }

