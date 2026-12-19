/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---------------------------------------------------------------------------------------------
  // 训练领域层（零 DOM）：动作规则、容量与负荷、重量记忆与渐进、周计划生成、训练库文案
  // 只做纯计算与本地存储读写；不碰 DOM、不发请求。视图与绑定在 60 / 68 / 70。
  // ---------------------------------------------------------------------------------------------

  const TRAINING_TEMPLATES = {push: '推', pull: '拉', legs: '腿', upper: '上肢', lower: '下肢', full: '全身', other: '其他', cardio: '有氧'};

  /**
   * 自重动作（2026-11-18）：没有外部配重也能记，负重留空不算缺项。
   * 只按动作名判断，且带「负重 / 哑铃 / 杠铃 / 壶铃 / 配重 / 史密斯」的变体不算自重
   * （负重引体向上、杠铃臀桥还是要填重量）。
   */
  const BODYWEIGHT_MOVES = /(引体向上|俯卧撑|双杠臂屈伸|双臂杠屈伸|平板支撑|卷腹|悬垂举腿|山羊挺身|臀桥|自重|空手)/;

  const USER_BODYWEIGHT = new Set(readBodyweightMarks());

  /**
   * 复合动作（多关节、能上大重量）：组间休息要长一些。孤立动作（弯举、侧平举、下压…）短一些。
   * 只用于「休息多久」这一个判断，不参与容量与进阶（2026-11-18）。
   */
  const COMPOUND_MOVES = /(卧推|深蹲|硬拉|划船|推举|肩推|引体|下拉|腿举|臀推|臀桥|分腿蹲|保加利亚|罗马尼亚|早安式|双杠|臂屈伸|推胸|推肩|农夫|壶铃|高脚杯|硬拉)/;

  const ISOLATION_MOVES = /(侧平举|前平举|飞鸟|夹胸|弯举|下压|提踵|卷腹|平板支撑|腿屈伸|腿弯举|后束|面拉|直臂)/;

  /**
   * 用户自己认定的自重动作（2026-11-23）：训练行里点「自重」就把这个名字记下来，
   * 以后识别到同名动作直接按自重处理——不填负重也合法。
   * 名字表存 localStorage 并随 prefs 进 state.json，换机也带着走。
   */
  function readBodyweightMarks() {
    try {
      const raw = JSON.parse(localStorage.getItem(BODYWEIGHT_MARK_KEY) || '[]');
      return Array.isArray(raw) ? raw.map(name => String(name || '').trim()).filter(Boolean) : [];
    } catch { return []; }
  }

  function loadUserBodyweightMarks() {
    USER_BODYWEIGHT.clear();
    for (const name of readBodyweightMarks()) USER_BODYWEIGHT.add(name);
  }

  function isUserBodyweight(name) {
    return USER_BODYWEIGHT.has(String(name || '').trim());
  }

  function setUserBodyweight(name, on) {
    const key = String(name || '').trim();
    if (!key) return false;
    const names = new Set(readBodyweightMarks());
    if (on) names.add(key); else names.delete(key);
    const list = [...names].slice(-200);
    try { localStorage.setItem(BODYWEIGHT_MARK_KEY, JSON.stringify(list)); } catch { }
    USER_BODYWEIGHT.clear();
    for (const row of list) USER_BODYWEIGHT.add(row);
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({bodyweightMoves: list});
    return true;
  }

  function isBodyweightMove(name) {
    const text = String(name || '').trim();
    if (!text) return false;
    // 用户标过的名字优先：他比正则更知道自己练的是什么。
    if (USER_BODYWEIGHT.has(text)) return true;
    if (/(负重|加片|哑铃|杠铃|壶铃|配重|史密斯|器械)/.test(text)) return false;
    return BODYWEIGHT_MOVES.test(text);
  }

  function isCompoundMove(name) {
    const text = String(name || '').trim();
    if (!text) return false;
    if (ISOLATION_MOVES.test(text)) return false;
    return COMPOUND_MOVES.test(text);
  }

  /**
   * 一个动作 = 一张手账：编号 + 动作名（行标题，不套框）→ 每一组一行「次 × kg」→ 加一组 / 容量。
   * 删除放在动作名行右端与组行末尾，避免 44px 危险按钮压在标题行上方。
   */
  /** 有氧动作（跑步 / 骑行 / 椭圆…）：没有组次负重，记距离与时长。只认前缀，别把「杠铃划船」当下肢有氧。 */
  function isCardioName(name) {
    const text = String(name || '').trim();
    return /^(跑步|慢跑|快跑|快走|走路|散步|骑行|单车|椭圆|划船机|跳绳|爬楼|爬坡|有氧)/.test(text);
  }

  function isCardioItem(item) {
    return isCardioName(item && item.name) || number(item && item.distanceKm) !== null || number(item && item.durationMin) !== null;
  }

  // ---------------------------------------------------------------------------------------------
  // 纯函数：通用草稿、每日体检、负荷与平台期、周计划
  // ---------------------------------------------------------------------------------------------
  // 阈值集中在这里：提示词、文案与判定都引用同一组数，避免「代码改了文案没改」的漂移。
  const ACWR_HIGH = 1.5;

  const ACWR_LOW = 0.8;

  const WEIGHT_MEMORY_KEY = 'qingheng.exerciseWeights';

  const WEIGHT_MEMORY_DAYS = 180;

  const WEIGHT_MEMORY_MAX = 120;

  /** 动作族：只用于「同族迁移」与起步重量，不拿别族的重量直接照搬。 */
  const WEIGHT_FAMILIES = [
    ['卧推', /卧推|推胸/],
    ['肩推', /推肩|肩推|实力举|借力推/],
    ['深蹲', /深蹲|哈克|腿举|分腿蹲|保加利亚|箭步/],
    ['硬拉', /硬拉|罗马尼亚|早安/],
    ['划船', /划船|引体|下拉/],
    ['弯举', /弯举|锤式/],
    ['臂屈伸', /下压|臂屈伸/],
    ['飞鸟', /飞鸟|夹胸/],
    ['侧平举', /侧平举|前平举|后束|面拉/],
    ['提踵', /提踵/],
    ['臀推', /臀桥|臀推/],
    ['核心', /卷腹|举腿|平板|挺身/]
  ];

  const WEIGHT_EQUIP = [
    ['barbell', /杠铃|史密斯/],
    ['dumbbell', /哑铃|壶铃/],
    ['machine', /器械|龙门|绳索|滑轮|固定/],
    ['body', /自重|空手/]
  ];

  /**
   * 起步重量 = 体重 × 系数（按能做 8~10 次、RIR 2~3 估），取偏保守的中位：
   * 第一组轻一点、第二组再加，比第一次就做不动更好。
   */
  const WEIGHT_RATIOS = {
    卧推: {barbell: 0.5, dumbbell: 0.18, machine: 0.4},
    肩推: {barbell: 0.3, dumbbell: 0.12, machine: 0.25},
    深蹲: {barbell: 0.6, dumbbell: 0.15, machine: 0.75},
    硬拉: {barbell: 0.7, dumbbell: 0.25, machine: 0.6},
    划船: {barbell: 0.45, dumbbell: 0.2, machine: 0.4},
    弯举: {barbell: 0.2, dumbbell: 0.08, machine: 0.15},
    臂屈伸: {barbell: 0.2, dumbbell: 0.08, machine: 0.2},
    飞鸟: {barbell: 0.15, dumbbell: 0.08, machine: 0.2},
    侧平举: {barbell: 0.1, dumbbell: 0.05, machine: 0.06},
    提踵: {barbell: 0.5, dumbbell: 0.2, machine: 0.6},
    臀推: {barbell: 0.6, dumbbell: 0.2, machine: 0.6},
    核心: {}
  };

  // 下肢一次加 5 kg，上肢 2.5 kg。
  const LOWER_BODY = /深蹲|硬拉|腿|臀|提踵|哈克/;

  const WEIGHT_SOURCE_RANK = {inferred: 0, plan: 1, model: 1, log: 2};

  let weightMemoryCache = null;

  let weightMemorySeedKey = '';

  /** Keyword → tag routing, so a question about 腹肌 gets the abs rules instead of the top 6 by priority. */
  const LIBRARY_ROUTES = [
    {match: /腹肌|核心|举腿|卷腹/, tags: ['abs']},
    {match: /肩|侧平举|后束|飞鸟/, tags: ['shoulder']},
    {match: /腿|深蹲|硬拉|保加利亚/, tags: ['legs']},
    {match: /背|划船|下拉|引体/, tags: ['pull']},
    {match: /胸|卧推|推日|上斜/, tags: ['push']},
    {match: /热身|激活|拉伸|放松|泡沫轴/, tags: ['warmup', 'stretch']},
    {match: /力竭|RPE|组数|次数|强度/, tags: ['intensity', 'main']},
    {match: /减脂|减肥|缺口|平台|体重不降/, tags: ['fatloss', 'deficit']},
    {match: /蛋白|蛋白质|吃多少/, tags: ['protein']},
    {match: /睡眠|熬夜|累|疲劳|恢复/, tags: ['sleep', 'recovery']},
    {match: /增肌|肌肉|围度/, tags: ['main', 'volume']}
  ];

  /** The habit row for a date; older builds could append duplicates, so keep the fullest one. */
  function habitRowFor(date) {
    const rows = (state.habits || []).filter(row => row && row.date === date);
    if (rows.length <= 1) return rows[0] || null;
    return rows.slice().sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0];
  }

  /**
   * 当天算不算训练日：只看「有没有保存训练动作」（2026-11-18 用户要求：训练情况由动作判断，
   * 不再让用户在「日常习惯」里手填）。动作删空就自动回落成休息日。
   */
  function trainedOn(date) {
    return exercisesFor(date).some(item => item && String(item.name || '').trim());
  }

  /** Normalised exercise list of one day: [{name, sets, reps, weight}]. */
  function exercisesFor(date) {
    const row = habitRowFor(date);
    const list = Array.isArray(row?.exercises) ? row.exercises : [];
    return list.map(item => {
      const out = {
        id: item && item.id ? String(item.id) : '',
        name: String(item?.name ?? '').slice(0, 60),
        sets: number(item?.sets), reps: number(item?.reps), weight: number(item?.weight),
        distanceKm: number(item?.distanceKm), durationMin: number(item?.durationMin)
      };
      // 展示/回显/清单对账都需要原始逐组数据与来源标记：只留外层三字段会把金字塔组拍平成
      // 「3 组 × 顶组次数 × 顶组重量」，也会让「没动过可撤回」的判断永远落空。这里只做深拷贝，不改真值。
      if (item && item.fromPlan === true) out.fromPlan = true;
      if (item && item.cardio === true) out.cardio = true;
      if (item && item.weightApprox === true) out.weightApprox = true;
      if (item && number(item.rir) !== null) out.rir = number(item.rir);
      if (item && item.planIndex !== undefined && item.planIndex !== null) out.planIndex = item.planIndex;
      if (item && Array.isArray(item.setDetails)) out.setDetails = item.setDetails.map(set => set && typeof set === 'object' ? {...set} : set);
      return out;
    }).filter(item => item.name || item.sets !== null || item.reps !== null || item.weight !== null);
  }

  /**
   * 一次训练的三个口径：kg 容量、总组数、自重次数。
   * 自重的次数单独计数，不乘一个假想体重去冒充 kg 容量——缺什么就报什么，但组次要进分析。
   */
  function trainingStatsOf(items) {
    const out = {volume: 0, sets: 0, bodyweightReps: 0};
    for (const item of (items || [])) {
      if (!item) continue;
      const hasDetails = Array.isArray(item.setDetails) && item.setDetails.length > 0;
      const bodyweight = isBodyweightMove(item.name);
      if (!hasDetails) {
        // 旧记录只有「组数 / 次数 / 重量」三个数：按 sets × reps × weight 计，别把它当成一组。
        const sets = number(item.sets), reps = number(item.reps), weight = number(item.weight);
        out.sets += Math.max(0, Math.round(sets || 0));
        if (!(sets > 0) || reps === null) continue;
        if (weight !== null && weight > 0) out.volume += sets * reps * weight;
        else if (bodyweight) out.bodyweightReps += sets * reps;
        continue;
      }
      out.sets += item.setDetails.length;
      for (const set of item.setDetails) {
        const reps = number(set && set.reps), weight = number(set && set.weight);
        if (reps === null) continue;
        if (weight !== null && weight > 0) out.volume += reps * weight;
        else if (bodyweight) out.bodyweightReps += reps;
      }
    }
    out.volume = Math.round(out.volume);
    out.bodyweightReps = Math.round(out.bodyweightReps);
    return out;
  }

  function trainingVolumeOf(items) {
    let volume = 0;
    for (const item of (items || [])) {
      if (Array.isArray(item.setDetails) && item.setDetails.length) {
        for (const set of item.setDetails) {
          const reps = number(set.reps), weight = number(set.weight);
          if (reps !== null && weight !== null && weight > 0) volume += reps * weight;
        }
      } else {
        const sets = number(item.sets), reps = number(item.reps), weight = number(item.weight);
        if (sets !== null && reps !== null && weight !== null && weight > 0) volume += sets * reps * weight;
      }
    }
    return Math.round(volume);
  }

  /** Most recent recorded values for one exercise, so a repeat is one tap instead of retyping. */
  function latestExerciseValues(name) {
    const wanted = String(name || '').trim();
    if (!wanted) return null;
    const rows = (state.habits || []).filter(row => row && Array.isArray(row.exercises) && validDate(row.date))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    for (const row of rows) {
      for (const item of row.exercises) {
        if (!item || String(item.name || '').trim() !== wanted) continue;
        // 顶组口径：金字塔组按「最重那组的次数」预填，不再拿第一组次数配最大重量。
        const top = topSetSummary(item);
        if (!(top.sets > 0) || top.reps === null || top.weight === null) continue;
        return {sets: top.sets, reps: top.reps, weight: top.weight, date: row.date};
      }
    }
    return null;
  }

  /**
   * 顶组摘要：基准重量与「那个重量做了几次」。金字塔组（10×40 / 8×60 / 5×80）不能拿第一组的次数
   * 配最大重量——那会让渐进规则和基线一起失真。旧记录没有 setDetails 时退回外层三字段。
   */
  function topSetSummary(item) {
    if (!item) return {weight: null, reps: null, sets: 0};
    const details = Array.isArray(item.setDetails)
      ? item.setDetails.filter(set => set && number(set.reps) !== null)
      : [];
    if (!details.length) {
      return {weight: number(item.weight), reps: number(item.reps), sets: number(item.sets) || 0};
    }
    let best = null;
    for (const set of details) {
      const reps = number(set.reps), weight = number(set.weight);
      const kg = weight === null ? -1 : weight;
      const bestKg = best === null || best.weight === null ? -1 : best.weight;
      if (best === null || kg > bestKg || (kg === bestKg && reps > best.reps)) best = {reps, weight};
    }
    return {weight: best.weight, reps: best.reps, sets: details.length};
  }

  /** Weekly volume per exercise, newest week first, using ISO weeks (Monday start). */
  function weeklyVolume() {
    const byExercise = new Map();
    for (const row of (state.habits || [])) {
      if (!row || !Array.isArray(row.exercises) || !validDate(row.date)) continue;
      const date = new Date(`${row.date}T00:00:00`);
      if (Number.isNaN(date.getTime())) continue;
      const monday = new Date(date);
      monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      const week = localDate(monday);
      for (const item of row.exercises) {
        const name = String(item?.name ?? '').trim();
        // 2026-11-17：与训练概览同口径——有 setDetails 按逐组算，旧记录退回 sets×reps×weight。
        const volume = trainingVolumeOf([item]);
        if (!name || volume === null) continue;
        if (!byExercise.has(name)) byExercise.set(name, new Map());
        const weeks = byExercise.get(name);
        weeks.set(week, (weeks.get(week) || 0) + volume);
      }
    }
    const out = [];
    for (const [name, weeks] of byExercise) {
      const ordered = [...weeks.entries()].sort((a, b) => a[0].localeCompare(b[0]));
      if (ordered.length < 2) continue;
      const [lastWeek, lastVolume] = ordered[ordered.length - 1];
      const [prevWeek, prevVolume] = ordered[ordered.length - 2];
      out.push({name, lastWeek, lastVolume, prevWeek, prevVolume, delta: lastVolume - prevVolume});
    }
    return out.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.lastVolume - a.lastVolume).slice(0, 6);
  }
  /** T10：近 N 个自然周（周一起）的容量、组数、训练天数与推/拉/腿部位组数，按周对齐供柱状图选择。 */
  function weeklyCapacityTrend(habits, refDate, weeks = 8) {
    const list = Array.isArray(habits) ? habits : [];
    const count = Math.max(2, Math.min(26, Number(weeks) || 8));
    const ref = validDate(refDate) ? new Date(`${refDate}T00:00:00`) : new Date();
    if (Number.isNaN(ref.getTime())) return {weeks: [], maxVolume: 0};
    const monday = new Date(ref);
    monday.setDate(ref.getDate() - ((ref.getDay() + 6) % 7));
    const out = [];
    for (let i = count - 1; i >= 0; i--) {
      const start = new Date(monday);
      start.setDate(monday.getDate() - i * 7);
      const key = localDate(start);
      out.push({weekStart: key, label: key.slice(5).replace('-', '/'), volume: 0, sets: 0, sessions: 0, bodyweightReps: 0, parts: {push: 0, pull: 0, legs: 0, other: 0}});
    }
    const pos = new Map(out.map((week, index) => [week.weekStart, index]));
    const seenDays = out.map(() => new Set());
    for (const row of list) {
      if (!row || !validDate(row.date) || row.date > refDate || !Array.isArray(row.exercises) || !row.exercises.length) continue;
      const date = new Date(`${row.date}T00:00:00`);
      if (Number.isNaN(date.getTime())) continue;
      const mon = new Date(date);
      mon.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      const index = pos.get(localDate(mon));
      if (index === undefined) continue;
      const target = out[index];
      for (const item of row.exercises) {
        if (!item || !String(item.name || '').trim()) continue;
        const stats = trainingStatsOf([item]);
        target.volume += stats.volume;
        target.sets += stats.sets;
        target.bodyweightReps += stats.bodyweightReps;
        target.parts[exerciseBodyPart(item.name)] = (target.parts[exerciseBodyPart(item.name)] || 0) + stats.sets;
      }
      seenDays[index].add(row.date);
    }
    out.forEach((week, index) => {week.sessions = seenDays[index].size;});
    const maxVolume = Math.max(1, ...out.map(week => week.volume));
    return {weeks: out, maxVolume};
  }

  function exerciseKey(name) {
    return String(name || '').replace(/[\s·・\-_/（）()]/g, '').toLowerCase();
  }

  function exerciseFamily(name) {
    const text = String(name || '');
    for (const [family, re] of WEIGHT_FAMILIES) if (re.test(text)) return family;
    return '';
  }

  function exerciseEquip(name) {
    const text = String(name || '');
    for (const [equip, re] of WEIGHT_EQUIP) if (re.test(text)) return equip;
    return '';
  }

  /**
   * 效果优先的取舍：不常练但收益明显的动作（保加利亚分腿蹲/面拉/直臂下压/高脚杯深蹲/仰卧臂屈伸）
   * 允许作为辅助动作适当出现（每次训练最多 1 个新动作）；仅替换偏门花哨、风险高且收益不明确的动作。
   */
  const AVOID_MOVE_RULES = [
    [/早安式?|早安/, '罗马尼亚硬拉'],
    [/借力推/, '哑铃肩推'],
    [/Y字侧平举/i, '侧平举']
  ];
  const BENEFICIAL_UNCOMMON_RE = /保加利亚分腿蹲|面拉|直臂下压|高脚杯深蹲|仰卧臂屈伸/;
  function isBeneficialUncommon(name) { return BENEFICIAL_UNCOMMON_RE.test(String(name || '')); }
  function isRareMove(name) { const text = String(name || ''); return AVOID_MOVE_RULES.some(([re]) => re.test(text)); }
  function commonMoveName(name) {
    const text = String(name || '').trim();
    for (const [re, replacement] of AVOID_MOVE_RULES) if (re.test(text)) return replacement;
    return text;
  }
  /** 把库内别名归一到规范动作名（如 海豹划船→胸托划船、仰卧曲柄臂屈伸→仰卧臂屈伸）；无目录时保持原名。 */
  function canonicalMoveName(name) {
    const text = String(name || '').trim();
    const aliases = typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.actionAliases;
    return aliases && aliases[text] ? aliases[text] : text;
  }
  /** AI 排课出口：先归一到规范名；偏门动作若用户有近期同名记录就保留，否则换成常见等价动作；收益明显的少见动作保留。 */
  function planMoveName(name) {
    const raw = String(name || '').trim();
    const text = canonicalMoveName(raw);
    if (!isRareMove(text)) return text;
    try {
      const map = typeof seedWeightMemoryFromHistory === 'function' ? seedWeightMemoryFromHistory() : {};
      if (map && (map[exerciseKey(text)] || map[exerciseKey(raw)])) return text;
    } catch {}
    return commonMoveName(text);
  }

  /** 动作所属部位（推 / 拉 / 腿 / 其他）。周组数自检与 AI 排课基线筛选共用这一处，别各写一套正则。 */
  const BODY_PART_RULES = [
    ['legs', /深蹲|硬拉|腿举|提踵|臀|保加利亚|分腿蹲/],
    ['pull', /引体|划船|下拉|弯举|面拉|直臂/],
    ['push', /卧推|肩推|侧平举|下压|臂屈伸|飞鸟|俯卧撑/]
  ];
  function exerciseBodyPart(name) {
    const text = String(name || '');
    for (const [part, re] of BODY_PART_RULES) if (re.test(text)) return part;
    return 'other';
  }

  /** 按部位取动作名正则：AI 排课要「只给该部位相关的基线」，与 BODY_PART_RULES 同一张表。 */
  const PLAN_PART_PATTERNS = {
    legs: /深蹲|硬拉|腿|臀|提踵/,
    pull: /划船|引体|下拉|弯举|面拉/,
    push: /卧推|肩推|飞鸟|下压|臂屈伸|侧平举|俯卧撑/,
    other: /.*/
  };
  /** 从「今天按周计划应练：推日」这类整句里认出部位。 */
  function planPartFor(text) {
    const s = String(text || '');
    if (/腿|蹲|硬拉|臀|提踵/.test(s)) return 'legs';
    if (/拉|背/.test(s)) return 'pull';
    if (/推|胸|肩/.test(s)) return 'push';
    return 'other';
  }

  /**
   * 从动作列表推断顶部模板（push/pull/legs/other）。
   * 播种、照上次练、周计划带进来的动作决定模板，别再让顶部一直停在默认的「推」。
   * 混练（第二部位占比 ≥1/3，如全身日/上肢日）归 other，不硬塞成单分化。
   */
  function dominantTemplateFor(names) {
    const counts = {push: 0, pull: 0, legs: 0};
    let total = 0;
    for (const raw of Array.isArray(names) ? names : []) {
      const text = String(raw || '').trim();
      if (!text) continue;
      total += 1;
      const part = exerciseBodyPart(text);
      if (counts[part] !== undefined) counts[part] += 1;
    }
    if (!total) return null;
    const order = ['push', 'pull', 'legs'].sort((a, b) => counts[b] - counts[a]);
    const [top, second] = order;
    if (!counts[top]) return 'other';
    if (counts[second] > 0 && counts[second] * 3 >= total) return 'other';
    return top;
  }

  function readWeightMemory() {
    if (weightMemoryCache) return weightMemoryCache;
    try {
      const raw = localStorage.getItem(WEIGHT_MEMORY_KEY);
      const map = raw ? JSON.parse(raw) : {};
      weightMemoryCache = map && typeof map === 'object' ? map : {};
    } catch { weightMemoryCache = {}; }
    return weightMemoryCache;
  }

  function writeWeightMemory(map) {
    weightMemoryCache = map || {};
    try {
      const keys = Object.keys(weightMemoryCache);
      if (keys.length > WEIGHT_MEMORY_MAX) {
        keys.sort((a, b) => String(weightMemoryCache[b].date || '').localeCompare(String(weightMemoryCache[a].date || '')));
        for (const key of keys.slice(WEIGHT_MEMORY_MAX)) delete weightMemoryCache[key];
      }
      localStorage.setItem(WEIGHT_MEMORY_KEY, JSON.stringify(weightMemoryCache));
    } catch {}
  }

  /** 只在不比已有记录更旧、且来源不更弱时覆盖：log > model/plan > inferred。 */
  function rememberExerciseWeight(name, row, options = {}) {
    const kg = number(row && row.weight);
    const key = exerciseKey(name);
    if (!key || !(kg > 0)) return;
    const source = String(options.source || (row && row.source) || 'log');
    const date = String(options.date || (row && row.date) || activeDate || localDate());
    const map = readWeightMemory();
    const prev = map[key];
    const prevRank = WEIGHT_SOURCE_RANK[prev && prev.source];
    const nextRank = WEIGHT_SOURCE_RANK[source];
    if (prev && number(prev.weight) > 0) {
      if ((prevRank === undefined ? -1 : prevRank) > (nextRank === undefined ? 0 : nextRank)) return;
      if (String(prev.date || '') > date) return;
    }
    map[key] = {name: String(name || '').trim().slice(0, 24), weight: kg, reps: number(row && row.reps), sets: number(row && row.sets), date, source};
    writeWeightMemory(map);
  }

  /** 把历史记录里的真实负重灌进记忆（只读历史，不改记录本身）；同一天只扫一次。 */
  function seedWeightMemoryFromHistory(days = WEIGHT_MEMORY_DAYS) {
    const seedKey = String(activeDate) + '|' + (state.habits || []).length;
    if (weightMemorySeedKey === seedKey) return readWeightMemory();
    const map = readWeightMemory();
    let changed = false;
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      for (const item of exercisesFor(day)) {
        const name = String((item && item.name) || '').trim();
        const kg = number(item && item.weight);
        if (!name || !(kg > 0)) continue;
        const key = exerciseKey(name);
        const prev = map[key];
        if (prev && number(prev.weight) > 0 && (WEIGHT_SOURCE_RANK[prev.source] >= 2 || String(prev.date || '') >= day)) continue;
        map[key] = {name, weight: kg, reps: number(item.reps), sets: number(item.sets), date: day, source: 'log'};
        changed = true;
      }
    }
    if (changed) writeWeightMemory(map);
    weightMemorySeedKey = seedKey;
    return map;
  }

  /**
   * 把建议重量落到健身房里装得出来的数（默认档位仅作基准，实际配重片以所在健身房为准）：
   * 杠铃 = 20 kg 空杆 + 两边对称加片（每边 2.5/5 kg 等，总重按 5 kg 递增）；
   * 哑铃按 2.5 kg 档（2.5/5/7.5/10…）；器械/绳索按 5 kg。
   * 所有训练建议重量都必须经过这里或 reduceLoadableWeightKg，不能直接做 0.1/0.5 kg 四舍五入。
   */
  function loadableWeightKg(name, desired) {
    const kg = Number(desired);
    const text = String(name || '');
    if (!Number.isFinite(kg) || kg <= 0) return null;
    // 自重动作没有「装得出来的重量」这回事（负重引体这类带前缀的变体仍会走到下面的分支）。
    if (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) return null;
    const barbell = /杠铃/.test(text) || (!/(哑铃|器械|绳索|史密斯|龙门)/.test(text)
      && /(卧推|深蹲|硬拉|划船|推举|肩推|罗马尼亚|臀推|臀桥|早安|箭步|实力举|借力推)/.test(text));
    if (barbell) {
      if (kg <= 20) return 20;
      return 20 + Math.max(5, Math.round((kg - 20) / 5) * 5);
    }
    // 先认明确的固定器械/线缆词（含「弯举」的绳索弯举不能被当成哑铃，否则档位会错）。
    if (/(器械|绳索|钢线|滑轮|固定|下拉|腿举|腿屈伸|腿弯举|夹胸|史密斯|龙门)/.test(text)) return Math.max(5, Math.round(kg / 5) * 5);
    if (/(哑铃|飞鸟|侧平举|前平举|锤式|弯举|保加利亚)/.test(text)) return Math.max(2.5, Math.round(kg / 2.5) * 2.5);
    // 器械没写清的动作（如「仰卧臂屈伸」「坐姿推胸」）：按最小常见配重片/哑铃 2.5 kg 档落地，
    // 不再保留 0.5 kg 的“半公斤小数”——健身房通常装不出 17 kg、46 kg 这类数。
    return Math.max(2.5, Math.round(kg / 2.5) * 2.5);
  }

  /**
   * 需要「减」的时候必须向下取：可装重量会把 47.5 抬回 50、把 15.2 抬回 16，等于没减。
   * 大步退到真能装出来且低于原重量为止。
   */
  function reduceLoadableWeightKg(name, desired, original) {
    let target = number(desired);
    let kg = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, target) : target;
    let guard = 0;
    // 按 1 kg 往下探，让可装重量自己找到下一个更低档（杠铃 5 kg 一档、哑铃 2 kg 一档都能落对）。
    while (kg !== null && number(original) > 0 && kg >= number(original) && guard < 8) {
      guard += 1;
      target = target - 1;
      if (!(target > 0)) break;
      kg = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, target) : target;
    }
    return kg && kg > 0 ? kg : null;
  }

  /**
   * 这次该做多少：上次 ≥8 次且 21 天内练过 → 进一档；6~7 次 → 持平；≤5 次 → 退一档；
   * 超过 21 天没练持平，超过 60 天退 5%。不冲、也不原地躺着。
   */
  function progressiveWeightKg(name, row) {
    const last = number(row && row.weight);
    if (!(last > 0)) return null;
    const step = LOWER_BODY.test(String(name || '')) ? 5 : 2.5;
    const reps = number(row.reps), rir = number(row && row.rir);
    const lastDate = String(row.date || '');
    let gap = 0;
    if (validDate(lastDate) && validDate(activeDate)) {
      gap = Math.round((new Date(activeDate + 'T00:00:00') - new Date(lastDate + 'T00:00:00')) / 86400000);
    }
    if (gap > 60) return reduceLoadableWeightKg(name, last * 0.95, last);
    if (gap > 21) return typeof loadableWeightKg === 'function' ? loadableWeightKg(name, last) : last;
    if (reps !== null && reps > 0 && reps <= 5) return reduceLoadableWeightKg(name, last - step, last);
    // RIR 明确为 0（硬磨力竭无余量）时保守持平，不盲目加档；未填 RIR 保持原有双进阶。
    const canAdd = reps !== null && reps >= 8 && !(rir !== null && rir <= 0);
    const kg = canAdd ? Math.min(last * 1.1, last + step) : last;
    const loadable = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, kg) : Math.round(kg * 2) / 2;
    return loadable && loadable > 0 ? loadable : null;
  }

  /** 完全没有记录的第一次：按体重比例给一个偏保守的起步重量。 */
  function startingWeightKg(name) {
    const family = exerciseFamily(name);
    const ratio = family ? WEIGHT_RATIOS[family] : null;
    if (!ratio) return null;
    const equip = exerciseEquip(name) || 'barbell';
    const factor = number(ratio[equip] || ratio.barbell || 0);
    const bodyweight = number((state.profile || {}).weight);
    if (!(factor > 0) || !(bodyweight > 0)) return null;
    const loadable = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, bodyweight * factor) : null;
    return loadable && loadable > 0 ? loadable : null;
  }

  /**
   * 排课时给每个动作一个重量：同名记忆 → 同族迁移（打 85 折）→ 体重比例起步。
   * 自重与推断不出来的返回 null（界面留空），source 供界面标注「约」。
   */
  function plannedWeightFor(name) {
    if (typeof isBodyweightMove === 'function' && isBodyweightMove(name)) return {weight: null, source: 'bodyweight'};
    const map = seedWeightMemoryFromHistory();
    const exact = map[exerciseKey(name)];
    if (exact && number(exact.weight) > 0) return {weight: progressiveWeightKg(name, exact), source: exact.source || 'log'};
    const family = exerciseFamily(name), equip = exerciseEquip(name);
    if (family) {
      const peers = Object.values(map)
        .filter(row => row && number(row.weight) > 0 && exerciseFamily(row.name) === family
          && (!equip || !exerciseEquip(row.name) || exerciseEquip(row.name) === equip))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      if (peers.length) {
        const scaled = typeof loadableWeightKg === 'function' ? loadableWeightKg(name, number(peers[0].weight) * 0.85) : null;
        if (scaled > 0) return {weight: scaled, source: 'family'};
      }
    }
    const start = startingWeightKg(name);
    return start ? {weight: start, source: 'inferred'} : {weight: null, source: 'none'};
  }

  /** 排完保存时把重量写进记忆；推断值记 plan，模型给的值记 model。 */
  function rememberPlanWeights(plan) {
    for (const item of Array.isArray(plan) ? plan : []) {
      if (!item || !item.name || !(number(item.weight) > 0)) continue;
      const inferred = item.weightSource === 'inferred' || item.weightSource === 'family';
      rememberExerciseWeight(item.name, item, {source: inferred ? 'plan' : 'model', date: activeDate});
    }
  }

  /** 训练落库后把真实负重写进记忆（下一次排课按它渐进）。 */
  function rememberExerciseLogs(exercises, date) {
    for (const item of Array.isArray(exercises) ? exercises : []) {
      if (!item || !item.name) continue;
      // 顶组口径：记忆必须是「最重那组的次数」，否则渐进规则会用热身组的次数判断要不要加重。
      const top = topSetSummary(item);
      if (!(top.weight > 0)) continue;
      rememberExerciseWeight(item.name, {weight: top.weight, reps: top.reps, sets: top.sets}, {source: 'log', date: date || activeDate});
    }
  }

  /** 14 天内每个动作最近一次的组/次/负重，供渐进参考；跑步与计时类不参与排课。 */
  function recentExerciseBaselines(days = 14) {
    const lastByExercise = {};
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      // 用原始动作（含 setDetails）：exercisesFor 只留外层汇总，金字塔组会在这里被放大。
      const raw = typeof habitRowFor === 'function' ? habitRowFor(day) : null;
      const rows = raw && Array.isArray(raw.exercises) ? raw.exercises : [];
      for (const item of rows) {
        const name = String(item && item.name || '').trim();
        if (!name || lastByExercise[name]) continue;
        if (number(item.durationMin) !== null || number(item.distanceKm) !== null) continue; // runs and timed work are not scheduled
        const top = topSetSummary(item);
        if (!(top.sets > 0) || top.reps === null) continue;
        lastByExercise[name] = {sets: top.sets, reps: top.reps, weight: top.weight, rir: number(item.rir), date: day};
      }
    }
    return lastByExercise;
  }

  /** 近 N 天出现至少 minSessions 天的力量动作，按出勤天数排序：用于「常练动作」长期记忆。 */
  function frequentExerciseNames(days = 28, minSessions = 2) {
    const counts = new Map();
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      const raw = typeof habitRowFor === 'function' ? habitRowFor(day) : null;
      const rows = raw && Array.isArray(raw.exercises) ? raw.exercises : [];
      const seen = new Set();
      for (const item of rows) {
        const name = String(item && item.name || '').trim();
        if (!name || seen.has(name)) continue;
        if (number(item.durationMin) !== null || number(item.distanceKm) !== null) continue;
        if (typeof isCardioName === 'function' && isCardioName(name)) continue;
        const top = topSetSummary(item);
        if (!(top.sets > 0) || top.reps === null) continue;
        seen.add(name);
        counts.set(name, (counts.get(name) || 0) + 1);
      }
    }
    return [...counts.entries()].filter(([, days]) => days >= minSessions)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  }

  /**
   * Acute:chronic workload ratio from daily loads. ratio > 1.5 = spike, < 0.8 = detraining.
   * loads: [{date:'YYYY-MM-DD', load:number}] (load = 组×次×负重, or run minutes×6).
   */
  function acwrFromDailyLoads(loads, today) {
    const rows = (loads || []).filter(row => row && Number.isFinite(Number(row.load)));
    if (!rows.length || !/^\d{4}-\d{2}-\d{2}$/.test(String(today || ''))) return null;
    const dayTime = day => new Date(day + 'T00:00:00').getTime();
    const base = dayTime(today);
    const within = days => rows.filter(row => base - dayTime(row.date) < days * 86400000 && dayTime(row.date) <= base);
    const acute = within(7).reduce((acc, row) => acc + Number(row.load), 0);
    const chronicTotal = within(28).reduce((acc, row) => acc + Number(row.load), 0);
    const chronic = chronicTotal / 4;
    if (chronic <= 0) return {acute, chronic, ratio: null, flag: 'none', days: within(7).length};
    const ratio = acute / chronic;
    const flag = ratio > ACWR_HIGH ? 'high' : ratio < ACWR_LOW ? 'low' : 'ok';
    return {acute, chronic, ratio: Math.round(ratio * 100) / 100, flag, days: within(7).length};
  }

  /** Daily training load (sets × reps × weight; runs count as minutes × 6). */
  function dailyLoads(days) {
    const out = [];
    for (let offset = 0; offset < days; offset++) {
      const day = shiftDay(activeDate, -offset);
      // 必须读原始行：exercisesFor 会把 setDetails 抹平成外层三字段，逐组明细一丢，
      // trainingVolumeOf 就只能按「组数 × 顶组次数 × 顶组重量」估算，ACWR 与减载判定一起被带偏。
      const raw = habitRowFor(day);
      const items = Array.isArray(raw && raw.exercises) ? raw.exercises : [];
      let load = 0;
      for (const item of items) {
        // 逐组口径：金字塔组（10×40 / 8×60 / 5×80）真实 1280 kg；只拿外层汇总（组数 × 顶组次数 × 顶组重量）
        // 估出来是 1200 kg 的近似值，日负荷与 ACWR 会跟着偏。旧记录没有 setDetails，由 trainingVolumeOf 回退。
        load += trainingVolumeOf([item]);
        const minutes = number(item && item.durationMin);
        if (minutes !== null) load += minutes * 6;
      }
      out.push({date: day, load});
    }
    return out;
  }

  /**
   * 七天训练安排从「今天」起算（2026-11-18 用户要求：不再排下一周，日期显示当日起的后续安排）。
   * sessions from the last two weeks per exercise, with a graded progression.
   * lastByExercise: {name: {sets, reps, weight, date}}; acwr flag decides a deload.
   */
  /**
   * 38 号训练配套方案（docs/design/38-training-prescriptions.md）。
   * 每套模板的动作槽位固定：1 主复合 + 1 次复合 + 孤立/核心；组次与 RIR 取 GOAL_PRESETS；
   * 重量：有历史 ×1.025（减载 ×0.9）、无历史按体重推算并标「约」、自重留空按次数进阶。
   * 选动作五规则：器械匹配 → 部位覆盖 → 同角度不重复 → 可加重优先 → 有历史先继承。
   */
  /** 读取规范动作目录条目（含 jointStress / substitutes），未命中返回 null。 */
  function exerciseCatalogMeta(name) {
    const catalog = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && Array.isArray(window.TRAINING_PRINCIPLES.exerciseCatalog)) ? window.TRAINING_PRINCIPLES.exerciseCatalog : [];
    const target = typeof canonicalMoveName === 'function' ? canonicalMoveName(name) : String(name || '').trim();
    return catalog.find(entry => entry.name === target) || null;
  }
  /** 按器械与关节约束查找闭环替代动作；没有合适替代返回 null。 */
  function substituteForMove(name, opts = {}) {
    const meta = exerciseCatalogMeta(name);
    if (!meta || !Array.isArray(meta.substitutes)) return null;
    const gearKey = String(opts.gear || 'mixed');
    const avoidJoints = opts.avoidJoints instanceof Set ? opts.avoidJoints : new Set(Array.isArray(opts.avoidJoints) ? opts.avoidJoints : []);
    const blocked = opts.blocked || (() => false);
    for (const subName of meta.substitutes) {
      if (!subName || blocked(subName)) continue;
      const subMeta = exerciseCatalogMeta(subName);
      if (!subMeta) continue;
      const subGear = subMeta.equipment === 'cable' ? 'machine' : subMeta.equipment;
      if (gearKey !== 'mixed' && subGear !== gearKey) continue;
      if (Array.isArray(subMeta.jointStress) && subMeta.jointStress.some(tag => avoidJoints.has(tag))) continue;
      return subMeta;
    }
    return null;
  }
  /** 4–6 周中周期与减载触发状态（纯本地，不造总分）：综合连续训练周数、近期 tooMuch 体感与 ACWR。 */
  function computeMesocycleState(habits, refDate, acwrFlag) {
    const defaults = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.mesocycleDefaults) || {};
    const cycleWeeks = Number(defaults.cycleWeeks) || 5, overloadAt = 3, streakLimit = Number(defaults.tooMuchStreakForDeload) || 2;
    const lookbackWeeks = Math.max(8, cycleWeeks * 2);
    const rows = (Array.isArray(habits) ? habits : []).filter(r => r && validDate(r.date) && (!refDate || r.date <= refDate) && (r.training || (Array.isArray(r.exercises) && r.exercises.length)));
    const weekSet = new Set();
    const refMs = validDate(refDate) ? new Date(refDate + 'T00:00:00').getTime() : 0;
    for (const row of rows) {
      const diff = refMs ? Math.floor((refMs - new Date(row.date + 'T00:00:00').getTime()) / 604800000) : 0;
      if (diff >= 0 && diff < lookbackWeeks) weekSet.add(diff);
    }
    let consecutiveWeeks = 0;
    for (let w = 0; w < lookbackWeeks; w++) { if (weekSet.has(w)) consecutiveWeeks++; else if (w > 0) break; }
    const sorted = rows.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    let tooMuchStreak = 0;
    for (const row of sorted) { if (row.effort === 'tooMuch') tooMuchStreak++; else if (row.effort) break; }
    const activeWeek = consecutiveWeeks ? ((consecutiveWeeks - 1) % cycleWeeks) + 1 : 1;
    const deloadReason = acwrFlag === 'high' ? 'acwr' : tooMuchStreak >= streakLimit ? 'fatigue' : consecutiveWeeks > 0 && activeWeek === cycleWeeks ? 'cycle' : null;
    const phase = deloadReason ? 'deload' : activeWeek >= overloadAt ? 'overload' : 'build';
    const label = phase === 'deload' ? '减载周' : phase === 'overload' ? '渐进期' : '积蓄期';
    return {phase, label, weekInCycle: activeWeek,
      consecutiveWeeks, tooMuchStreak, deloadReason, volumeScale: phase === 'deload' ? (Number(defaults.deloadVolumeScale) || 0.65) : 1};
  }
