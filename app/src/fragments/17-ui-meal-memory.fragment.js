/* Fragment 17-ui-meal-memory -- pure personal meal-memory aggregation from local history.
 * Repeated meals (or favorites) become one-tap recall cards; no new database or cloud profile. */
  function buildMealMemory(meals, limit = 3) {
    const list = Array.isArray(meals) ? meals : [];
    const groups = new Map();
    for (const meal of list) {
      if (!meal || typeof meal !== 'object') continue;
      let name = '';
      try {name = typeof stripQuickTag === 'function' ? stripQuickTag(meal.name) : String(meal.name || '');} catch {name = String(meal.name || '');}
      name = String(name || '').replace(/\s+/g, ' ').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const date = String(meal.date || '');
      const time = String(meal.mealTime || '');
      const prev = groups.get(key);
      if (!prev) {
        groups.set(key, {key, name, count: 1, favorite: meal.favorite === true, latest: meal, lastDate: date, lastTime: time});
        continue;
      }
      prev.count += 1;
      prev.favorite = prev.favorite || meal.favorite === true;
      const newer = date > prev.lastDate || (date === prev.lastDate && time >= prev.lastTime);
      if (newer) {prev.latest = meal; prev.lastDate = date; prev.lastTime = time;}
    }
    return [...groups.values()]
      .filter(row => row.count >= 2 || row.favorite)
      .sort((a, b) => b.count - a.count || Number(b.favorite) - Number(a.favorite) || b.lastDate.localeCompare(a.lastDate))
      .slice(0, Math.max(1, limit))
      .map(row => {
        const meal = row.latest || {};
        const kcal = Number(meal.calories ?? meal.totals?.calories);
        const protein = Number(meal.protein ?? meal.totals?.protein);
        return {
          id: meal.id ?? '', key: row.key, name: row.name, count: row.count, favorite: row.favorite,
          mealType: meal.mealType || '', kcal: Number.isFinite(kcal) ? Math.round(kcal) : null,
          protein: Number.isFinite(protein) ? Math.round(protein * 10) / 10 : null, lastDate: row.lastDate
        };
      });
  }

  /** 「常吃的一餐」只做展示管理：隐藏某张回忆卡不删除任何原始饮食记录。 */
  const MEAL_MEMORY_HIDDEN_KEY = 'qingheng.mealMemoryHidden';
  function mealMemoryHiddenKeys() {
    try {
      const raw = JSON.parse(localStorage.getItem(MEAL_MEMORY_HIDDEN_KEY) || '[]');
      return Array.isArray(raw) ? [...new Set(raw.map(String).filter(Boolean))] : [];
    } catch { return []; }
  }
  function setMealMemoryHiddenKeys(keys) {
    try { localStorage.setItem(MEAL_MEMORY_HIDDEN_KEY, JSON.stringify([...new Set((keys || []).map(String).filter(Boolean))])); } catch {}
  }
  function hideMealMemory(key) {
    const next = [...new Set([...mealMemoryHiddenKeys(), String(key)])];
    setMealMemoryHiddenKeys(next);
  }
  function restoreMealMemory(key) {
    setMealMemoryHiddenKeys(mealMemoryHiddenKeys().filter(item => item !== String(key)));
  }
  function clearHiddenMealMemory() { setMealMemoryHiddenKeys([]); }
