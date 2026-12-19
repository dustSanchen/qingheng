/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 周计划生成与本地训练知识库查询：从 55-training-domain 纯搬家（2026-12-19 阶段3削峰）。

  function generateWeekPlan(input) {
    const src = input || {};
    const start = String(src.startDate || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
    const TRAINING_POOLS = {
      push: [
        {name: '卧推', role: 'main', gear: 'barbell', angle: 'horizontal-press'},
        {name: '器械卧推', role: 'compound', gear: 'machine', angle: 'horizontal-press'},
        {name: '上斜哑铃卧推', role: 'compound', gear: 'dumbbell', angle: 'incline-press'},
        {name: '哑铃肩推', role: 'isolate', gear: 'dumbbell', angle: 'vertical-press'},
        {name: '侧平举', role: 'isolate', gear: 'dumbbell', angle: 'lateral-raise'},
        {name: '绳索下压', role: 'isolate', gear: 'machine', angle: 'triceps'},
        {name: '双杠臂屈伸', role: 'isolate', gear: 'body', angle: 'triceps'}
      ],
      pull: [
        {name: '引体向上', role: 'main', gear: 'body', angle: 'vertical-pull'},
        {name: '高位下拉', role: 'main', gear: 'machine', angle: 'vertical-pull'},
        {name: '杠铃划船', role: 'compound', gear: 'barbell', angle: 'row'},
        {name: '器械划船', role: 'compound', gear: 'machine', angle: 'row'},
        {name: '坐姿绳索划船', role: 'isolate', gear: 'machine', angle: 'row'},
        {name: '哑铃弯举', role: 'isolate', gear: 'dumbbell', angle: 'biceps'},
        {name: '哑铃锤式弯举', role: 'isolate', gear: 'dumbbell', angle: 'biceps-hammer'},
        {name: '面拉', role: 'isolate', gear: 'machine', angle: 'rear-delt'},
        {name: '直臂下压', role: 'isolate', gear: 'machine', angle: 'lats'}
      ],
      legs: [
        {name: '深蹲', role: 'main', gear: 'barbell', angle: 'squat'},
        {name: '硬拉', role: 'compound', gear: 'barbell', angle: 'hinge'},
        {name: '罗马尼亚硬拉', role: 'compound', gear: 'barbell', angle: 'hinge'},
        {name: '腿举', role: 'isolate', gear: 'machine', angle: 'leg-press'},
        {name: '腿弯举', role: 'isolate', gear: 'machine', angle: 'leg-curl'},
        {name: '保加利亚分腿蹲', role: 'isolate', gear: 'dumbbell', angle: 'single-leg'},
        {name: '提踵', role: 'isolate', gear: 'machine', angle: 'calf'},
        {name: '平板支撑', role: 'core', gear: 'body', angle: 'core'}
      ],
      upper: [
        {name: '卧推', role: 'main', gear: 'barbell', angle: 'horizontal-press', family: 'push'},
        {name: '引体向上', role: 'main', gear: 'body', angle: 'vertical-pull', family: 'pull'},
        {name: '上斜哑铃卧推', role: 'compound', gear: 'dumbbell', angle: 'incline-press', family: 'push'},
        {name: '杠铃划船', role: 'compound', gear: 'barbell', angle: 'row', family: 'pull'},
        {name: '哑铃肩推', role: 'isolate', gear: 'dumbbell', angle: 'vertical-press', family: 'push'},
        {name: '坐姿绳索划船', role: 'isolate', gear: 'machine', angle: 'row', family: 'pull'},
        {name: '绳索下压', role: 'isolate', gear: 'machine', angle: 'triceps', family: 'push'},
        {name: '面拉', role: 'isolate', gear: 'machine', angle: 'rear-delt', family: 'pull'},
        {name: '直臂下压', role: 'isolate', gear: 'machine', angle: 'lats', family: 'pull'}
      ],
      lower: [
        {name: '深蹲', role: 'main', gear: 'barbell', angle: 'squat'},
        {name: '罗马尼亚硬拉', role: 'compound', gear: 'barbell', angle: 'hinge'},
        {name: '腿举', role: 'isolate', gear: 'machine', angle: 'leg-press'},
        {name: '腿弯举', role: 'isolate', gear: 'machine', angle: 'leg-curl'},
        {name: '保加利亚分腿蹲', role: 'isolate', gear: 'dumbbell', angle: 'single-leg'},
        {name: '提踵', role: 'isolate', gear: 'machine', angle: 'calf'},
        {name: '平板支撑', role: 'core', gear: 'body', angle: 'core'}
      ],
      full: [
        {name: '深蹲', role: 'main', gear: 'barbell', angle: 'squat', family: 'legs'},
        {name: '卧推', role: 'compound', gear: 'barbell', angle: 'horizontal-press', family: 'push'},
        {name: '杠铃划船', role: 'compound', gear: 'barbell', angle: 'row', family: 'pull'},
        {name: '引体向上', role: 'isolate', gear: 'body', angle: 'vertical-pull', family: 'pull'},
        {name: '腿举', role: 'isolate', gear: 'machine', angle: 'leg-press', family: 'legs'},
        {name: '平板支撑', role: 'core', gear: 'body', angle: 'core', family: 'legs'}
      ]
    };
    /** 每天要填的槽位：上肢=推 2 + 拉 2；全身=推拉腿各 1 + 核心；其余=1 主 + 1 次 + 孤立。 */
    const PLAN_SHAPES = {
      push: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'isolate'}],
      pull: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'isolate'}],
      legs: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'core'}],
      upper: [
        {role: 'main', family: 'push'}, {role: 'main', family: 'pull'},
        {role: 'compound', family: 'push'}, {role: 'compound', family: 'pull'},
        {role: 'isolate'}
      ],
      lower: [{role: 'main'}, {role: 'compound'}, {role: 'isolate'}, {role: 'isolate'}, {role: 'core'}],
      full: [
        {role: 'main', family: 'legs'}, {role: 'compound', family: 'push'},
        {role: 'compound', family: 'pull'}, {role: 'isolate', family: 'pull'}, {role: 'core'}
      ]
    };
    const pad2 = n => String(n).padStart(2, '0');
    const sessions = Math.max(1, Math.min(6, Number(src.sessions) || 3));
    const split = ['ppl', 'ul', 'fb'].includes(String(src.split)) ? String(src.split) : 'ppl';
    const templates = split === 'ul' ? ['upper', 'lower'] : split === 'fb' ? ['full'] : ['push', 'pull', 'legs'];
    const startAt = Math.max(0, templates.indexOf(String(src.startTemplate || '')));
    // 用户在偏好里写的训练要求（2026-11-23 从「计划说明」搬进改偏好）：本地生成器只做能确定的两件事——
    // 改这次时长、把明确说「别 / 不要 / 避免」的动作剔除；部位轮换与更复杂的要求交给「重排今天」的 AI。
    const request = String(src.request || '').slice(0, 200);
    const requestMinutes = (request.match(/(\d{2,3})\s*分钟/) || [])[1];
    const minutes = Math.max(20, Math.min(120, Number(requestMinutes) || Number(src.minutes) || 45));
    const bannedAngles = new Set(), bannedWords = [], bannedNameRe = [];
    for (const match of request.matchAll(/(?:别|不要|避免|不安排|避开)([^。；，,\n]{1,14})/g)) {
      const text = match[1];
      bannedWords.push(text);
      for (const [re, angles] of [
        [/过头|肩推|推举|侧平举/, ['vertical-press', 'lateral-raise']],
        [/卧推|推胸|飞鸟/, ['horizontal-press', 'incline-press']],
        [/深蹲|蹲|腿举/, ['squat', 'leg-press', 'single-leg']],
        [/硬拉/, ['hinge']],
        [/划船/, ['row']],
        [/引体|下拉/, ['vertical-pull']],
        [/弯举/, ['biceps']],
        [/下压|臂屈伸/, ['triceps']],
        [/卷腹|平板|核心/, ['core']]
      ]) if (re.test(text)) angles.forEach(angle => bannedAngles.add(angle));
      // 训练库里的动作 angle 直接用名字，角度表罩不住；按名字里的关键动作再补一层。
      for (const re of [/深蹲|蹲/, /硬拉/, /卧推|飞鸟/, /肩推|推举|侧平举/, /划船/, /引体|下拉/, /弯举/, /下压|臂屈伸/, /卷腹|平板/]) {
        if (re.test(text)) bannedNameRe.push(re);
      }
    }
    const excludedMove = item => !!item && (bannedAngles.has(item.angle)
      || bannedNameRe.some(re => re.test(item.name))
      || bannedWords.some(word => word && (item.name.includes(word) || word.includes(item.name))));
    // 关节压力标签约束：从训练要求里识别不适/避让部位，确定性排除高压力动作并尝试用替代链补位。
    const stressedJoints = new Set();
    const jointClause = /(?:肩|腰|下背|背|膝|肘|腕|髋)[^。；，,\n]{0,10}(?:不舒服|疼|痛|伤|发炎|拉伤)|(?:别|不要|避免|避开|护)[^。；，,\n]{0,10}(?:肩|腰|下背|膝|肘|腕|髋)/g;
    for (const match of request.matchAll(jointClause)) {
      const seg = match[0];
      if (/肩/.test(seg)) stressedJoints.add('shoulder');
      if (/腰|下背/.test(seg)) stressedJoints.add('lower-back');
      if (/膝/.test(seg)) stressedJoints.add('knee');
      if (/肘/.test(seg)) stressedJoints.add('elbow');
      if (/腕/.test(seg)) stressedJoints.add('wrist');
      if (/髋/.test(seg)) stressedJoints.add('hip');
    }
    const moveHasStress = name => {
      if (!stressedJoints.size) return false;
      const meta = typeof exerciseCatalogMeta === 'function' ? exerciseCatalogMeta(name) : null;
      return !!(meta && Array.isArray(meta.jointStress) && meta.jointStress.some(tag => stressedJoints.has(tag)));
    };
    const moves = minutes <= 30 ? 3 : minutes <= 45 ? 4 : minutes <= 60 ? 5 : 6;
    const setCap = minutes <= 30 ? 3 : minutes <= 60 ? 4 : 5;
    const budget = Math.max(8, Math.round(minutes / 3.5));
    const gearKey = String(src.gear || 'mixed');
    const rotation = n => {
      const plan = [];
      for (let i = 0; i < n; i++) plan.push(templates[(startAt + i) % templates.length]);
      return plan;
    };
    // Spread the sessions over the week: Mon/Tue/Thu/Fri/Sat pattern.
    const slots = [[0], [0, 3], [0, 2, 4], [0, 1, 3, 5], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 6]][sessions - 1];
    const defaults = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && window.TRAINING_PRINCIPLES.mesocycleDefaults) || {};
    const mesocycle = src.mesocycle || (Array.isArray(src.habits) && typeof computeMesocycleState === 'function' ? computeMesocycleState(src.habits, start, src.acwrFlag) : null);
    const deloadReason = src.acwrFlag === 'high' ? 'acwr'
      : (mesocycle && mesocycle.deloadReason) ? mesocycle.deloadReason
      : Number(src.tooMuchStreak) >= (Number(defaults.tooMuchStreakForDeload) || 2) ? 'fatigue'
      : Number(src.consecutiveTrainingWeeks) >= (Number(defaults.cycleWeeks) || 5) ? 'cycle' : null;
    const deload = !!deloadReason || !!(mesocycle && mesocycle.phase === 'deload');
    const goal = String(src.goal || '');
    // 组次与 RIR 只取这一张表，不另造数字（27 号证据表 §1）。
    const goalPreset = typeof GOAL_PRESETS === 'object' ? GOAL_PRESETS[goal] : null;
    const repsRange = goalPreset && Array.isArray(goalPreset.reps) ? goalPreset.reps : [8, 12];
    const rirRange = goalPreset && Array.isArray(goalPreset.rir) ? goalPreset.rir : [2, 3];
    const lastByExercise = src.lastByExercise || {};
    const rareMove = name => (typeof isRareMove === 'function' ? isRareMove(name) : /早安式?|早安|借力推|Y字侧平举/.test(String(name || '')));
    const beneficialUncommon = name => (typeof isBeneficialUncommon === 'function' ? isBeneficialUncommon(name) : /保加利亚分腿蹲|面拉|直臂下压|高脚杯深蹲|仰卧臂屈伸/.test(String(name || '')));
    // 长期动作偏好：常练/喜欢动作优先，不想练动作不主动安排；用户近期常练的少见动作也不受高收益辅助上限限制。
    const moveTokens = value => (Array.isArray(value) ? value : []).map(v => String(v || '').trim()).filter(v => v.length >= 2);
    const likedTokens = moveTokens(src.likedMoves), avoidTokens = moveTokens(src.avoidMoves), frequentTokens = moveTokens(src.frequentMoves);
    const matchesMove = (name, tokens) => tokens.some(token => name === token || name.includes(token));
    const likedMove = name => matchesMove(name, likedTokens) || matchesMove(name, frequentTokens);
    const avoidMove = name => matchesMove(name, avoidTokens);
    const preferredMove = name => matchesMove(name, likedTokens) || matchesMove(name, frequentTokens) || history.has(name);

    // 历史 → 处方重量：有历史按 +2.5%（减载 ×0.9）并落到可装载档；自重只按次数进阶。
    const history = new Map();
    for (const [name, row] of Object.entries(lastByExercise)) {
      if (!row || row.sets === null || !Number.isFinite(Number(row.sets))) continue;
      // A run has duration/distance instead of sets: it is not a lift and must not be scheduled as one.
      if (Number.isFinite(Number(row.durationMin)) || Number.isFinite(Number(row.distanceKm))) continue;
      const bodyweight = typeof isBodyweightMove === 'function' && isBodyweightMove(name);
      const weight = Number(row.weight);
      const lastReps = Number(row.reps) || null;
      const lastSets = Math.max(0, Math.round(Number(row.sets) || 0));
      const lastRir = row.rir !== undefined && row.rir !== null && row.rir !== '' && Number.isFinite(Number(row.rir)) ? Number(row.rir) : null;
      let next = null;
      if (!bodyweight && Number.isFinite(weight) && weight > 0 && typeof loadableWeightKg === 'function') {
        if (deload) {
          // 减载周重量向下取一档可装重量；组数再由 setsFor(deload) 减一。
          next = typeof reduceLoadableWeightKg === 'function' ? reduceLoadableWeightKg(name, weight * 0.9, weight) : loadableWeightKg(name, weight * 0.9);
        } else if (lastReps !== null && lastReps >= repsRange[1] && !(lastRir !== null && lastRir <= 0)) {
          // 次数已摸到目标区间上沿且未到零余量力竭：加重一档，次数回到区间下沿重新积累。
          next = loadableWeightKg(name, weight + 2.5);
          if (next === null || next <= weight) next = loadableWeightKg(name, weight + 5);
          if (next === null || next <= weight) next = weight;
        } else next = weight;
      }
      history.set(name, {sets: lastSets, reps: lastReps, rir: lastRir, lastWeight: Number.isFinite(weight) ? weight : null, weight: next, bodyweight});
    }

    const isBodyweight = name => typeof isBodyweightMove === 'function' ? isBodyweightMove(name) : false;
    const weightFor = name => {
      if (isBodyweight(name)) return {weight: null, bodyweight: true};
      const past = history.get(name);
      if (past && past.weight !== null && past.weight > 0) return {weight: past.weight};
      // 没有历史也要给一个可执行的起步值：按体重与动作系数推算，界面上标「约」，练完一次自动校准。
      const guess = typeof plannedWeightFor === 'function' ? plannedWeightFor(name) : null;
      const value = guess && Number(guess.weight);
      if (Number.isFinite(value) && value > 0) return {weight: value, approx: true};
      return {weight: null};
    };
    /**
     * 双进阶（重量 / 次数 / 组数都是进步指标）：
     * - 负重动作：上次次数到区间上沿 → 重量进一档、次数回到下沿；未到上沿 → 继续保持重量、目标次数 +1。
     * - 自重动作：次数未到上沿 → 每组 +1 次；次数已到上沿且组数达到基础组数 → 加 1 组、次数回到下沿。
     * - 减载周：只做下降（重量下档、组数−1），不追加次数/组数。
     * 没有历史时沿用目标区间与角色给的起始次数/组数。
     */
    const repSetFor = (name, role, bodyweight) => {
      const baseSets = setsFor(role);
      const baseReps = repsFor(role, bodyweight);
      const past = history.get(name);
      if (!past || past.reps === null) return {sets: baseSets, reps: baseReps};
      const lastReps = Number(past.reps), lastSets = Number(past.sets) || 0;
      if (deload) return {sets: baseSets, reps: Math.max(repsRange[0], Math.min(baseReps, lastReps))};
      if (bodyweight) {
        if (lastReps >= repsRange[1] && lastSets >= baseSets) return {sets: Math.min(5, baseSets + 1), reps: baseReps};
        return {sets: baseSets, reps: Math.min(repsRange[1] + 2, Math.max(baseReps, lastReps + 1))};
      }
      const increased = past.weight !== null && past.lastWeight !== null && past.weight > past.lastWeight;
      if (increased) return {sets: baseSets, reps: baseReps};
      if (lastReps >= repsRange[1]) {
        const capped = Math.min(repsRange[1] + 2, lastReps + 1);
        return {sets: baseSets, reps: capped};
      }
      return {sets: baseSets, reps: Math.min(repsRange[1], Math.max(baseReps, lastReps + 1))};
    };
    const repsFor = (role, bodyweight) => {
      const base = role === 'main' ? repsRange[0] : Math.round((repsRange[0] + repsRange[1]) / 2);
      const reps = Math.max(repsRange[0], Math.min(repsRange[1], base));
      return bodyweight && !deload ? Math.min(repsRange[1] + 2, reps + 1) : reps;
    };
    const rirFor = role => role === 'main' ? rirRange[0] : rirRange[1];
    const setsFor = role => {
      const base = role === 'isolate' || role === 'core' ? 3 : 4;
      const gain = goal === 'gain' && role === 'main' && !deload ? 1 : 0;
      return Math.max(2, Math.min(5, base + gain - (deload ? 1 : 0)));
    };

    const pickDay = (template, opts = {}) => {
      // 2026-11-23：一周次数不是模板数的整数倍时（如推拉腿 4 练），第二次出现的那个部位按轻量排——
      // 否则同一部位一周被练两遍满量，胸/背/腿就永远 12 : 6 : 6。
      const light = opts.light === true;
      // 动作来源：训练库（training-principles.js）里有这套模板就用库里的动作，没有才用内置池。
      // 库是「数据库」，生成器不该自己编一份和它对不上的清单。
      let pool = (TRAINING_POOLS[template] || []).slice();
      const libDay = typeof libraryDayTemplate === 'function' ? libraryDayTemplate(template) : null;
      const libList = libDay && Array.isArray(libDay.exercises) && libDay.exercises.length
        ? libDay.exercises
        : (typeof libraryMoves === 'function' ? libraryMoves(template) : []);
      const commonPool = pool.filter(item => !avoidMove(item.name) && (!rareMove(item.name) || history.has(item.name) || likedMove(item.name)));
      if (libList && libList.length) {
        const known = new Map(pool.map(item => [item.name, item]));
        const catalog = (typeof window !== 'undefined' && window.TRAINING_PRINCIPLES && Array.isArray(window.TRAINING_PRINCIPLES.exerciseCatalog)) ? window.TRAINING_PRINCIPLES.exerciseCatalog : [];
        const libraryPool = libList.map((item, index) => {
          const rawName = String(item.name || '').trim();
          const name = typeof canonicalMoveName === 'function' ? canonicalMoveName(rawName) : rawName;
          if (known.has(name)) return {...known.get(name), rpe: item.rpe || null};
          const meta = catalog.find(entry => entry.name === name) || null;
          const mappedGear = meta && meta.equipment === 'cable' ? 'machine' : (meta && meta.equipment);
          const gear = mappedGear || /(杠铃|深蹲|硬拉|卧推|划船|推举)/.test(name) ? (mappedGear || 'barbell')
            : /(哑铃)/.test(name) ? 'dumbbell'
              : /(引体|俯卧撑|双杠|平板|卷腹)/.test(name) ? 'body' : 'machine';
          const family = meta && meta.bodyPart === 'push' ? 'push' : meta && meta.bodyPart === 'pull' ? 'pull' : meta && meta.bodyPart === 'legs' ? 'legs' : '';
          return {name, role: meta && meta.role ? meta.role : (index === 0 ? 'main' : index < 2 ? 'compound' : 'isolate'), gear, angle: meta && meta.id ? meta.id : name, family, rpe: item.rpe || null};
        }).filter(item => item.name && !avoidMove(item.name) && (!rareMove(item.name) || history.has(item.name) || likedMove(item.name)));
        // 训练库常见动作优先，空缺用常见动作池补齐；用户近期常练的罕见动作被保留。
        pool = libraryPool.concat(commonPool.filter(item => !libraryPool.some(row => row.name === item.name)));
      } else {
        pool = commonPool;
      }
      // 常练/喜欢动作即使不在默认动作池里，也按其部位加入候选（只加入该模板能练到的部位）。
      const extraPreferred = [...likedTokens, ...frequentTokens].filter((name, index, arr) => arr.indexOf(name) === index && !avoidMove(name) && !pool.some(item => item.name === name));
      for (const rawName of extraPreferred) {
        const name = String(rawName || '').trim();
        if (!name) continue;
        const part = typeof exerciseBodyPart === 'function' ? exerciseBodyPart(name) : 'other';
        const fits = template === 'push' ? part === 'push'
          : template === 'pull' ? part === 'pull'
          : (template === 'legs' || template === 'lower') ? part === 'legs'
          : template === 'upper' ? (part === 'push' || part === 'pull')
          : template === 'full' ? (part === 'push' || part === 'pull' || part === 'legs') : false;
        if (!fits) continue;
        const bodyweight = typeof isBodyweightMove === 'function' && isBodyweightMove(name);
        const gear = (typeof exerciseEquip === 'function' && exerciseEquip(name)) || (bodyweight ? 'body' : 'machine');
        const role = (typeof isCompoundMove === 'function' && isCompoundMove(name)) ? 'compound'
          : /平板支撑|卷腹/.test(name) ? 'core' : 'isolate';
        pool.push({name, role, gear, angle: 'pref:' + name, family: part === 'push' ? 'push' : part === 'pull' ? 'pull' : 'legs'});
      }
      const shape = (PLAN_SHAPES[template] || []).slice(0, Math.max(1, light ? moves - 1 : moves));
      if (!pool.length || !shape.length) return {exercises: [], suggested: false};
      // 器械/关节替代链：遇受限动作时优先从闭环 substitutes 补位同部位安全动作。
      const subPool = [];
      for (const item of pool) {
        if (!moveHasStress(item.name) && (gearKey === 'mixed' || item.gear === gearKey)) continue;
        const sub = typeof substituteForMove === 'function' ? substituteForMove(item.name, {gear: gearKey, avoidJoints: stressedJoints, blocked: name => avoidMove(name) || excludedMove({name, angle: ''})}) : null;
        if (sub && !pool.some(row => row.name === sub.name) && !subPool.some(row => row.name === sub.name)) {
          const sGear = sub.equipment === 'cable' ? 'machine' : sub.equipment;
          subPool.push({name: sub.name, role: item.role || sub.role, gear: sGear, angle: sub.id, family: item.family || sub.bodyPart, substitutedFrom: item.name});
        }
      }
      if (subPool.length) pool = pool.concat(subPool);
      // 用户写了「别安排 X」或关节不适就先把这些动作剔掉；剔完还有动作才生效，避免把整天排空。
      const allowed = pool.filter(item => !excludedMove(item) && !moveHasStress(item.name));
      if (allowed.length) pool = allowed;
      const taken = new Set(), usedAngles = new Set(), exercises = [];
      let beneficialUsed = false;
      for (const slot of shape) {
        const candidates = pool.filter(item => !taken.has(item.name)
          && (item.role || 'isolate') === slot.role
          && (!slot.family || item.family === slot.family)
          && !(beneficialUsed && beneficialUncommon(item.name) && !preferredMove(item.name))
          && !usedAngles.has(item.angle));
        if (!candidates.length) continue;
        // 器械优先匹配 → 有历史先继承 → 可加重优先（barbell/dumbbell/machine 排在 body 前）。
        const score = item => (matchesMove(item.name, likedTokens) ? 8 : matchesMove(item.name, frequentTokens) ? 5 : 0)
          + (gearKey === 'mixed' || item.gear === gearKey ? 4 : 0)
          + (history.has(item.name) ? 2 : 0)
          + (item.gear === 'body' ? 0 : 1);
        candidates.sort((a, b) => score(b) - score(a));
        const picked = candidates[0];
        taken.add(picked.name);
        usedAngles.add(picked.angle);
        if (beneficialUncommon(picked.name) && !preferredMove(picked.name)) beneficialUsed = true;
        const {weight, bodyweight, approx} = weightFor(picked.name);
        // 推算不出来时按器械给一个保守起步值（空杆 40 / 哑铃 8 / 器械 20），同样是「约」。
        const GEAR_START = {barbell: 40, dumbbell: 8, machine: 20};
        const rawStart = bodyweight || Number(weight) > 0 ? null : (GEAR_START[picked.gear] || 10);
        const gearStart = rawStart !== null && typeof loadableWeightKg === 'function'
          ? loadableWeightKg(picked.name, rawStart) : rawStart;
        const repSet = repSetFor(picked.name, picked.role, bodyweight);
        exercises.push({
          name: picked.name,
          sets: repSet.sets,
          reps: repSet.reps,
          rir: rirFor(picked.role),
          weight: gearStart !== null ? gearStart : weight,
          ...((approx || gearStart !== null) ? {weightApprox: true} : {}),
          ...(bodyweight ? {bodyweight: true} : {}),
          role: picked.role,
          gear: picked.gear,
          ...(picked.rpe ? {rpe: picked.rpe} : {})
        });
      }
      // 总组数预算：超了先裁孤立/核心，不动主复合。
      const totalSets = () => exercises.reduce((sum, item) => sum + item.sets, 0);
      while (totalSets() > budget) {
        const at = exercises.map((item, i) => (item.role === 'isolate' || item.role === 'core') ? i : -1).filter(i => i >= 0).pop();
        if (at === undefined) break;
        exercises.splice(at, 1);
      }
      for (const item of exercises) {
        item.sets = Math.min(setCap, item.sets);
        if (light) item.sets = Math.min(2, item.sets);
      }
      return {exercises, suggested: !exercises.some(item => history.has(item.name))};
    };

    const days = [];
    rotation(sessions).forEach((template, index) => {
      const date = new Date(start + 'T00:00:00');
      date.setDate(date.getDate() + slots[index]);
      // 第 2 轮起的同模板日 = 轻量补充日；全身模板每天本来就一样，不算「重复」，不该有轻量日。
      const light = templates.length > 1 && index >= templates.length;
      const picked = pickDay(template, {light});
      days.push({date: date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()),
        template, light, deload, exercises: picked.exercises, suggested: picked.suggested,
        prescription: {reps: repsRange, rir: rirRange}});
    });
    // 力量日之外留一次可选轻有氧（跑步/快走 20 分钟）：训练日志与周计划都原生支持距离+时长记录。
    // 6 练周没有完整休息日时不额外塞有氧；其余优先放在第一段休息日，避免连续高负荷。
    if (sessions <= 5) {
      const usedSlots = new Set(slots);
      const freeSlot = [...Array(7).keys()].find(index => !usedSlots.has(index));
      if (freeSlot !== undefined) {
        const cardioDate = new Date(start + 'T00:00:00');
        cardioDate.setDate(cardioDate.getDate() + freeSlot);
        days.push({
          date: cardioDate.getFullYear() + '-' + pad2(cardioDate.getMonth() + 1) + '-' + pad2(cardioDate.getDate()),
          template: 'cardio', light: false, deload: false, suggested: false,
          exercises: [{name: '跑步', sets: 0, reps: null, weight: null, durationMin: 20, distanceKm: null,
            cardio: true, role: 'cardio', gear: 'cardio', weightApprox: false, rpe: null,
            reason: '可选轻有氧：轻松跑或快走 20 分钟；腿累或没时间可直接跳过。'}],
          prescription: {reps: repsRange, rir: rirRange}
        });
      }
    }
    days.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    // 38 号 §2 的周组数自检：按「部位」统计一周总组数（不是按训练日），超上限就削。
    // 先删整块孤立（动作数 > 3 时），剩下用减组数消化，主复合不取消。
    const weeklyCap = goalPreset && Array.isArray(goalPreset.muscleSetsPerWeek) ? goalPreset.muscleSetsPerWeek[1] : 20;
    // 部位分类只有 exerciseBodyPart 一处（Phase 2 去重）：原来这里另有一套 familyOf 正则。
    const familyOf = exerciseBodyPart;
    const weeklyFor = family => days.reduce((sum, day) => sum + day.exercises
      .filter(item => familyOf(item.name) === family)
      .reduce((inner, item) => inner + item.sets, 0), 0);
    for (const family of ['push', 'pull', 'legs']) {
      let guard = 0;
      while (weeklyFor(family) > weeklyCap && guard++ < 80) {
        const flat = [];
        for (const day of days) day.exercises.forEach((item, idx) => {
          if (familyOf(item.name) === family) flat.push({day, idx, item});
        });
        if (!flat.length) break;
        const drop = flat.find(row => ['isolate', 'core'].includes(row.item.role) && row.day.exercises.length > 3);
        if (drop) { drop.day.exercises.splice(drop.idx, 1); continue; }
        const shrink = flat.filter(row => row.item.sets > 2).sort((a, b) => b.item.sets - a.item.sets)[0];
        if (!shrink) break;
        shrink.item.sets -= 1;
      }
    }
    for (const day of days) {
      day.weeklySets = {cap: weeklyCap, total: day.exercises.reduce((sum, item) => sum + item.sets, 0)};
    }
    // The analysis layer is optional: the generator still works without the library loaded.
    const reasons = typeof planWhy === 'function' ? planWhy({deload, suggested: days.some(day => day.suggested),
      templateId: 'push-day-template'}) : [];
    const preferredNames = [...new Set([...likedTokens, ...frequentTokens])];
    if (preferredNames.length) reasons.push({id: 'move-liked', text: '优先安排你的常练/喜欢动作：' + preferredNames.slice(0, 8).join('、') + '。', source: '你的动作偏好', confidence: 'high'});
    if (avoidTokens.length) reasons.push({id: 'move-avoid', text: '已避开你不想练的动作：' + avoidTokens.join('、') + '。', source: '你的动作偏好', confidence: 'high'});
    const prefNote = (likedTokens.length ? ' 已优先你的常练/喜欢动作：' + likedTokens.slice(0, 6).join('、') + '。' : '')
      + (avoidTokens.length ? ' 已避开不想练动作：' + avoidTokens.slice(0, 6).join('、') + '。' : '');
    const approxCount = days.reduce((sum, day) => sum + day.exercises.filter(item => item.weightApprox).length, 0);
    const deloadText = deloadReason === 'fatigue' ? '近期连续两次反馈「太累」，按减载周安排：负重 ×0.9、组数 −1。'
      : deloadReason === 'cycle' ? '已连续训练达到一个中周期，按减载周安排：负重 ×0.9、组数 −1。'
      : '本周负荷偏高（ACWR > 1.5），按减载周安排：负重 ×0.9、组数 −1。';
    const stressNote = stressedJoints.size ? ' 已避开关节高压力动作（' + [...stressedJoints].join('/') + '）并优先替代。' : '';
    return {startDate: start, sessions, deload, deloadReason, mesocycle, days, reasons, goal: goal || null,
      // 生成时真正用上的参数：给「这周这样排」弹窗与「为什么这样排」用，避免界面再猜一遍。
      applied: {minutes, moves, setCap, gear: gearKey, split, startTemplate: templates[startAt] || templates[0],
        bannedWords: bannedWords.slice(0, 6), stressedJoints: [...stressedJoints], likedMoves: likedTokens, avoidMoves: avoidTokens, frequentMoves: frequentTokens.slice(0, 12)},
      prescription: {reps: repsRange, rir: rirRange},
      note: deload
        ? deloadText + stressNote
        : '按双进阶安排：上次做到目标次数上沿就加重一档、次数回到下沿；未到上沿则保持重量把目标次数 +1；自重动作不加重，按次数进阶（次数到上沿再加 1 组）；另留一次可选轻有氧（跑步 20 分钟，可跳过）；'
          + (approxCount ? approxCount + ' 个动作没有历史，重量是按体重推算的起步值（带「约」），练完一次按实际校准。' : '重量按你最近 14 天的记录安排。') + prefNote + stressNote};
  }

  function trainingLibrary() {
    const lib = window.TRAINING_PRINCIPLES;
    return lib && Array.isArray(lib.rules) ? lib : null;
  }

  function libraryRule(id) {
    const lib = trainingLibrary();
    return lib ? lib.rules.find(rule => rule.id === id) || null : null;
  }

  function libraryDayTemplate(template) {
    const lib = trainingLibrary();
    const day = lib && lib.dayTemplates ? lib.dayTemplates[template] : null;
    return day && Array.isArray(day.exercises) ? day : null;
  }

  function libraryMoves(template) {
    const lib = trainingLibrary();
    return lib && lib.moves && Array.isArray(lib.moves[template]) ? lib.moves[template] : [];
  }

  function librarySourceLabel(sourceId) {
    const lib = trainingLibrary();
    const source = lib && lib.sources ? lib.sources.find(row => row.id === sourceId) : null;
    return source ? source.label + (source.level ? '（' + source.level + ' 级）' : '') : sourceId;
  }

  /** Why this week looks like this: the rules actually used, each carrying its source. */
  function planWhy(input) {
    const src = input || {};
    const reasons = [];
    const push = (id, text) => {
      const rule = libraryRule(id);
      reasons.push({id, text, source: rule ? librarySourceLabel(rule.source) : '', confidence: rule ? rule.confidence : '',
        sourceTier: rule ? rule.sourceTier || '' : '', confidenceLevel: rule ? rule.confidenceLevel || '' : ''});
    };
    if (src.deload) push('deload-rule', '本周按减载周排：负荷偏高时负重 ×0.9、组数 −1');
    else if (src.templateId) push(src.templateId, '动作顺序与组次来自三分化整理图（推/拉/腿各 5 个动作）');
    else push('split-3-rationale', '按三分化排：每部位每周约 1.5~2 次刺激，单次每个部位 6~10 组正式组');
    push('main-lift-rpe8', '主项守 RPE 8（留约 2 次余量），不做到力竭');
    push('isolation-failure', '单关节动作接近力竭，复合主项不追求力竭');
    if (src.suggested) push('volume-cap', '没有历史动作时用训练库建议动作，先按 3 组建立基线');
    return reasons;
  }

  function libraryLookup(question, max = 8) {
    const lib = trainingLibrary();
    if (!lib) return '';
    const text = String(question || '');
    const wanted = new Set();
    for (const route of LIBRARY_ROUTES) if (route.match.test(text)) route.tags.forEach(tag => wanted.add(tag));
    if (!wanted.size) return '';
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => {
      const index = order.indexOf(source);
      return index >= 0 ? index : 9;
    };
    const hits = lib.rules
      .filter(rule => (rule.tags || []).some(tag => wanted.has(tag)))
      .sort((a, b) => rank(a.source) - rank(b.source))
      .slice(0, max);
    // 只给规则本身，不带出处：模型不该在回答里报 BV 号或「口述 02:08」。
    return hits.map(rule => '[' + rule.topic + '] ' + rule.claim).join('\n');
  }

  /** Two short cues for today's template, taken from the transcript-level rules. */
  function libraryCues(template) {
    const lib = trainingLibrary();
    if (!lib) return [];
    const byTemplate = {
      push: ['lateral-raise-partial', 'rpe8-is-not-rm'],
      pull: ['rear-delt-neutral-grip', 'compound-deload-not-failure'],
      legs: ['leg-warmup-six-moves', 'rest-by-signal-not-calendar']
    };
    return (byTemplate[template] || [])
      .map(id => lib.rules.find(rule => rule.id === id))
      .filter(Boolean)
      .map(rule => rule.claim.split('；')[0]);
  }

  /** 去掉器械/姿态前缀，留下动作本体（卧推 / 硬拉 / 划船…），用来和训练库对名。 */
  function exerciseCore(name) {
    let text = String(name || '').replace(/\s+/g, '');
    const prefix = /^(杠铃|哑铃|器械|固定器械|固定|坐姿|站姿|俯身|仰卧|上斜|下斜|单臂|单手|双臂|绳索|钢线|高位|颈前|对握|平板|斜板|反握|正握|罗马尼亚|保加利亚|双杠)/;
    for (let i = 0; i < 2; i += 1) text = text.replace(prefix, '');
    return text.length >= 2 ? text : String(name || '').replace(/\s+/g, '');
  }

  /** 对名用的候选词：全名、逐层去掉器械/姿态前缀后的形态，以及被去掉的修饰词本身
   *  （哑铃上斜卧推 → 上斜卧推 / 卧推 / 上斜 / 哑铃），这样「上斜」这类线索也能命中。 */
  function cueTokens(name) {
    const raw = String(name || '').replace(/\s+/g, '');
    const prefix = /^(杠铃|哑铃|器械|固定器械|固定|坐姿|站姿|俯身|仰卧|上斜|下斜|单臂|单手|双臂|绳索|钢线|高位|颈前|对握|平板|斜板|反握|正握|罗马尼亚|保加利亚|双杠)/;
    const tokens = new Set([raw]);
    let text = raw;
    for (let i = 0; i < 3; i += 1) {
      const head = (text.match(prefix) || [])[0];
      if (!head || text.length - head.length < 2) break;
      tokens.add(head);
      text = text.slice(head.length);
      tokens.add(text);
    }
    return [...tokens].filter(token => token.length >= 2);
  }

  /** 一条要点别超过两行：到句号或 46 字为止。 */
  function trimCue(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    const first = clean.split('。')[0].split('；')[0].trim();
    if (first.length <= 46) return first;
    return first.slice(0, 46).replace(/[，、：]$/, '') + '…';
  }

  /** 从一条规则里挑「能照做」的那半句：先挑提到这个动作的分句，再挑有动作要求的，最后用第一句。 */
  function pickCueClause(text, tokens) {
    const parts = String(text || '').split(/[；。]/).map(part => part.trim()).filter(Boolean);
    const named = (tokens || []).length
      ? parts.find(part => tokens.some(token => part.indexOf(token) >= 0))
      : null;
    if (named) return named;
    const actionable = parts.find(part => /(要|别|先|可以|守|留|建议|每组|每次|次数|组数|RPE|激活|热身|握距|开肘|幅度|退阶|曲肘)/.test(part));
    return actionable || parts[0] || '';
  }

  /**
   * 动作要点跟着「那天实际要做的动作」走，命中顺序按「说得有多准」排：
   * ⓪ 带修饰的动作（上斜哑铃卧推）先用「上斜/上斜哑铃」这类词找，免得回落到泛泛的「卧推」；
   * ① 以这个动作开头的规则（「划船时过度肩胛后缩…」）；
   * ② 模板要点里点名这个动作的那条（上斜/深蹲/引体都覆盖得到）；
   * ③ 规则里提到它、且标签与今天的分化对得上；
   * ④ 都没有就返回 null，由调用方补通用提醒。
   */
  function cueForExercise(name, family) {
    const lib = trainingLibrary();
    if (!lib) return null;
    const raw = String(name || '').trim();
    if (!raw) return null;
    const core = exerciseCore(raw);
    const tokens = cueTokens(raw);
    const specific = raw.replace(/\s+/g, '') !== core ? tokens.filter(token => token !== core && token.indexOf(core) < 0) : [];
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => { const index = order.indexOf(source); return index < 0 ? 9 : index; };
    const rules = lib.rules || [];
    const startsWith = (rule, list) => list.some(token => String(rule.claim || '').indexOf(token) === 0);
    const mentions = (rule, list) => list.some(token => String(rule.claim || '').indexOf(token) >= 0);
    const bodyText = rule => trimCue(pickCueClause(rule.claim, [raw].concat(tokens)));
    // ⓪ 修饰词优先：长的先试（上斜卧推 > 上斜 > 哑铃），免得回落到泛泛的「卧推」
    if (specific.length) {
      const ordered = specific.slice().sort((a, b) => b.length - a.length);
      for (const token of ordered) {
        const head = rules
          .filter(rule => String(rule.claim || '').indexOf(token) === 0)
          .sort((a, b) => rank(a.source) - rank(b.source));
        if (head.length) {
          const text = bodyText(head[0]);
          if (text) return {name: raw, text};
        }
      }
      for (const token of ordered) {
        for (const key of Object.keys(lib.dayTemplates || {})) {
          const hit = (lib.dayTemplates[key].cues || []).find(cue => String(cue).indexOf(token) >= 0);
          if (hit) {
            const text = trimCue(hit);
            if (text) return {name: raw, text};
          }
        }
      }
    }
    // ① 以动作本体/全名开头的规则
    const heads = rules.filter(rule => startsWith(rule, tokens)).sort((a, b) => rank(a.source) - rank(b.source));
    if (heads.length) {
      const text = bodyText(heads[0]);
      if (text) return {name: raw, text};
    }
    // ② 模板要点里点名这个动作的
    const templates = lib.dayTemplates || {};
    for (const key of Object.keys(templates)) {
      const hit = (templates[key].cues || []).find(cue => mentions({claim: cue}, tokens));
      if (hit) {
        const text = trimCue(hit);
        if (text) return {name: raw, text};
      }
    }
    // ③ 规则里提到它、且标签与分化对得上
    const tagged = rules
      .filter(rule => (family || []).some(tag => (rule.tags || []).indexOf(tag) >= 0) && mentions(rule, tokens))
      .sort((a, b) => rank(a.source) - rank(b.source));
    if (tagged.length) {
      const text = bodyText(tagged[0]);
      if (text) return {name: raw, text};
    }
    return null;
  }

  /** 计划某一天的要点：最多 3 条，每条点名对应的动作；命中不足时补通用提醒。 */
  function libraryCuesFor(day) {
    if (!day) return [];
    const family = {push: ['push', 'shoulder', 'main', 'intensity'], pull: ['pull', 'shoulder', 'main', 'intensity'], legs: ['legs', 'warmup', 'main', 'intensity']}[day.template] || [];
    const out = [];
    const seen = new Set();
    for (const item of (day.exercises || [])) {
      const cue = cueForExercise(item && item.name, family);
      if (!cue || !cue.text || seen.has(cue.text)) continue;
      seen.add(cue.text);
      out.push(cue);
      if (out.length >= 3) break;
    }
    if (out.length < 3) {
      for (const item of (day.exercises || [])) {
        if (out.length >= 3) break;
        const name = String(item && item.name || '').trim();
        if (!name || out.some(cue => cue.name === name)) continue;
        out.push({name, text: '做到接近力竭前停；动作变形就结束这一组'});
      }
    }
    return out;
  }

  /** Which library rule answers the weakest metric of the day. */
  function libraryRuleForMetric(key) {
    const map = {calories: 'weekly-rate', protein: 'protein-preserve', fat: 'protein-preserve',
      training: 'split-3-rationale', sleep: 'sleep-deficit'};
    return libraryRule(map[key] || '');
  }

  /** Compact digest for the question payload: priority order, one line per rule. */
  function librarySummary(max = 6) {
    const lib = trainingLibrary();
    if (!lib) return '';
    const order = Array.isArray(lib.priority) ? lib.priority : [];
    const rank = source => {
      const row = lib.sources.find(item => item.id === source);
      const index = order.indexOf(source);
      return index >= 0 ? index : (row && Number.isFinite(row.priority) ? row.priority : 9);
    };
    return lib.rules.slice()
      .sort((a, b) => rank(a.source) - rank(b.source))
      .slice(0, max)
      .map(rule => '[' + rule.topic + '·P' + (rank(rule.source) + 1) + '] ' + rule.claim
        + (rule.video ? '（视频 ' + rule.video.bvid + '，' + Math.round(rule.video.seconds / 60) + ' 分钟：' + rule.video.title + '）' : ''))
      .join('\n');
  }
