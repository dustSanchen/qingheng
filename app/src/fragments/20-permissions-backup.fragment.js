/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- The things that decide whether reminders and watch data actually work ----------------
  const PERMISSION_ITEMS = [
    {key: 'notifications', label: '通知权限', why: '没有它，到点的提醒不会出现。', action: '申请通知权限', required: true},
    {key: 'exactAlarm', label: '精确闹钟', why: '系统默认可把提醒推迟最多 1 小时；允许后按点送达。', action: '去系统允许', required: true},
    {key: 'battery', label: '后台限制', why: '系统读不到这个开关；点右侧去省电策略里选「无限制」即可。', action: '去设置', required: false},
    {key: 'health', label: '健康数据', why: '读取睡眠、步数、运动、热量与距离；不授权只影响手表数据。', action: '打开授权页', required: false}
  ];
  let permissionState = {notifications: null, exactAlarm: null, health: null, healthReason: ''};
  /** Reads all four states from the routes that already own them; a failure stays "unknown". */
  async function readPermissionState() {
    const next = {notifications: null, exactAlarm: null, health: null, healthReason: ''};
    // Each check is capped: a native route that stops answering must not freeze the checklist.
    try {const s = await withTimeout(api('/api/notification-permission'), 3000, 'perm.notifications'); next.notifications = s?.granted === true;} catch {}
    try {
      const p = await withTimeout(api('/api/push'), 3000, 'perm.push');
      next.exactAlarm = p?.canScheduleExact === true;
      next.battery = p?.batteryExempt === true;
      next.powerSaveMode = typeof p?.powerSaveMode === 'boolean' ? p.powerSaveMode : null;
      next.backgroundRestricted = typeof p?.backgroundRestricted === 'boolean' ? p.backgroundRestricted : null;
    } catch {}
    try {const h = await withTimeout(api('/api/health-connect/status'), 3000, 'perm.health'); next.health = h?.permissionsGranted === true; next.healthReason = h?.reason || '';} catch {}
    permissionState = next;
    console.info('[perm] checklist ready', JSON.stringify(next));
    return next;
  }
  /**
   * 只认明确可读的信号：通知、精确闹钟、健康数据。后台限制在 MIUI 上读不到，不做状态判定，
   * 只给一行引导 + 「去设置」，用户点开确认一次即可。
   */
  function permissionOk(item) {
    return item.key === 'battery' ? false : permissionState[item.key] === true;
  }
  function permissionRow(item, granted) {
    // 后台限制：不判状态、不打标签、永远给按钮，只做引导。
    if (item.key === 'battery') {
      return `<div class="check-row" role="listitem" data-check="battery"><div class="row-body">`
        + `<div class="row-head"><strong>${esc(item.label)}</strong></div>`
        + `<div class="row-meta"><span>${esc(item.why)}</span></div>`
        + `</div><div class="row-side"><button type="button" class="button subtle" data-check-fix="battery">${esc(item.action)}</button></div></div>`;
    }
    const state = granted === null ? 'unknown' : granted ? 'ok' : 'todo';
    const tag = granted === null ? '状态未知' : granted ? '已开启' : item.required ? '未开启' : '未授权';
    return `<div class="check-row ${state}" role="listitem" data-check="${item.key}"><div class="row-body">`
      + `<div class="row-head"><strong>${esc(item.label)}</strong><span class="row-tag ${state === 'ok' ? '' : 'subtle-tag'}">${esc(tag)}</span></div>`
      + (item.key === 'notifications' && granted === false
        ? `<div class="permission-denied">${empty('通知权限没有打开', '到系统设置 → 应用 → 轻衡 → 通知开启；否则到点提醒不会出现。', 'denied')}</div>`
        : `<div class="row-meta"><span>${esc(item.why)}</span></div>`)
      + (item.key === 'health' && !granted && permissionState.healthReason ? `<div class="row-meta"><span>${esc(permissionState.healthReason)}</span></div>` : '')
      + `</div><div class="row-side">${granted === true ? '' : `<button type="button" class="button subtle" data-check-fix="${item.key}">${esc(item.action)}</button>`}</div></div>`;
  }
  function renderPermissionChecklist() {
    const html = PERMISSION_ITEMS.map(item => permissionRow(item, permissionOk(item))).join('');
    for (const id of ['#ob-checks', '#data-checks']) {
      const node = $(id);
      if (node) node.innerHTML = html;
    }
    const required = PERMISSION_ITEMS.filter(item => item.required);
    const readyRequired = required.filter(item => permissionOk(item)).length;
    const tag = $('#perm-check-tag');
    if (tag) tag.textContent = readyRequired === required.length ? '提醒已就绪' : `${readyRequired}/${required.length} 项就绪`;
    // 开屏页仍需要一行状态说明；数据页不再放说明文字（用户要求删掉「已检查 …」）。
    const note = $('#ob-check-note');
    if (note) note.textContent = readyRequired === required.length
      ? '提醒已就绪；健康数据未授权只影响手表数据。'
      : `还差 ${required.length - readyRequired} 项必需权限。`;
  }
  /** 刷新后的一句话结论，按钮按下必须看得见变化。 */
  function permissionSummary() {
    const required = PERMISSION_ITEMS.filter(item => item.required);
    const ready = required.filter(item => permissionOk(item)).length;
    let text = `已刷新：${ready}/${required.length} 项必需权限就绪`;
    const missing = required.filter(item => !permissionOk(item)).map(item => item.label);
    if (missing.length) text += '；还差' + missing.join('、');
    return text;
  }
  async function refreshPermissionChecklist() {
    await readPermissionState();
    renderPermissionChecklist();
    return permissionState;
  }
  /** Starts the one system screen that decides whether a reminder can arrive on time. */
  async function openReliabilitySetting(what) {
    try {
      await api('/api/push-fix', {what});
      notice('已打开系统设置；允许后返回应用，状态会自动刷新。');
      return true;
    } catch (error) {
      notice(error.message || '这台设备没有这个设置页，请到系统设置 → 应用 → 轻衡 手动开启。', true);
      return false;
    }
  }
  async function fixPermission(key) {
    const item = PERMISSION_ITEMS.find(entry => entry.key === key);
    if (key === 'notifications') {
      const granted = await ensureNotificationPermission();
      notice(granted ? '通知权限已开启。' : '仍未获得通知权限：请到系统设置 → 应用 → 轻衡 → 通知开启。', !granted);
    } else if (key === 'exactAlarm' || key === 'battery') {
      await openReliabilitySetting(key === 'battery' ? 'battery' : 'exact');
    } else if (key === 'health') {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.requestHealthConnectPermissions === 'function') {
        notice('请在 Health Connect 中允许这五项读取；返回应用后会自动继续。');
        try {bridge.requestHealthConnectPermissions();} catch {notice('无法发起健康数据授权请求。', true);}
        await waitHealthResult(180000).catch(() => null);
      } else notice('健康数据授权需要已安装的 APK。', true);
    } else return;
    await refreshPermissionChecklist().catch(() => {});
    if (item) notice(`${item.label}：${permissionState[key] === true ? '已开启' : '仍未开启'}`, permissionState[key] !== true);
  }

  // ---- Backup reminder: JSON is the only authoritative store, so an uninstall loses everything ---
  let backupState = null;
  /** Records that an export just happened, then refreshes the panel. */
  async function markBackedUp() {
    try {
      const info = await api('/api/backup', {records: number(backupState?.records) ?? 0});
      backupState = info;
      renderBackupStatus();
    } catch { /* A failed bookkeeping write must not fail the export the user already got. */ }
  }
  function renderBackupStatus() {
    const tag = $('#backup-tag'), status = $('#backup-status'), info = backupState || {};
    if (tag) tag.textContent = info.due ? '建议备份' : '已备份';
    if (status) {
      const when = info.at ? new Date(info.at).toLocaleString('zh-CN') : '从未';
      status.innerHTML = `<span>上次导出：<b>${esc(when)}</b></span><span>当前记录：<b>${fmt(info.records, 0)}</b> 条</span>`
        + (info.reason ? `<span class="warn-text">${esc(info.reason)}</span>` : '');
    }
  }
  async function refreshBackupStatus() {
    const tag = $('#backup-tag'), status = $('#backup-status');
    try {
      backupState = await api('/api/backup');
    } catch (error) {
      if (tag) tag.textContent = '读取失败';
      if (status) status.textContent = error.message;
      return null;
    }
    const info = backupState || {};
    if (tag) tag.textContent = info.due ? '建议备份' : '已备份';
    if (status) {
      const when = info.at ? new Date(info.at).toLocaleString('zh-CN') : '从未';
      status.innerHTML = `<span>上次导出：<b>${esc(when)}</b></span><span>当前记录：<b>${fmt(info.records, 0)}</b> 条</span>`
        + (info.reason ? `<span class="warn-text">${esc(info.reason)}</span>` : '');
    }
    return info;
  }
  function maybeRemindBackup(info) {
    if (!info?.due) return;
    const key = `qingheng.backup-reminded.${localDate()}`;
    try {if (localStorage.getItem(key) === '1') return; localStorage.setItem(key, '1');} catch {}
    notice(`建议现在导出一次备份：${info.reason}。文件在手机本地，卸载应用会一起删除。`, true, {label: '去导出', run: () => openSubpage('data')});
  }

  function installExactAlarmControl() {
    const form = $('#push-form');
    if (!form || $('#exact-alarm-settings')) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'button subtle'; button.id = 'exact-alarm-settings'; button.textContent = '允许精确闹钟';
    form.insertBefore(button, $('#push-feedback'));
    button.addEventListener('click', () => {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.openExactAlarmSettings === 'function') bridge.openExactAlarmSettings();
      else notice('精确闹钟设置需要已安装的 APK。', true);
    });
  }
  let quickRecordSources = [];
  let quickRecordSelected = 0;
  let quickRecordOpener = null;
  let quickRecordType = 'snack';
  const QUICK_MEAL_TYPES = [['breakfast', '早餐'], ['lunch', '午餐'], ['dinner', '晚餐'], ['snack', '加餐']];
  /** The meal type used to be a native <select>; inside the dialog layer WebView draws its popup
   *  behind the scrim, so only a stray cancel bar showed and the type could not be changed. Same
   *  fix as the source list: four in-dialog chips, 44px targets, aria-checked as the state. */
  function setQuickRecordType(type) {
    quickRecordType = QUICK_MEAL_TYPES.some(([value]) => value === type) ? type : 'snack';
    const row = $('#quick-record-type');
    if (!row) return;
    row.querySelectorAll('[data-meal-type]').forEach(node => {
      const on = node.dataset.mealType === quickRecordType;
      node.classList.toggle('is-selected', on);
      node.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  /**
   * 小习惯卡标题的「显示指标」（2026-11-22 第五轮）：主操作都回到卡内后取消 ⋯ 菜单，
   * 只把低频的指标选择留在小习惯卡上；换一天/复制一餐本来就是可见入口。
   */
  function installTodayMoreMenu() {
    const trigger = $('#habit-metrics');
    if (!trigger || trigger.dataset.wired === '1') return;
    trigger.dataset.wired = '1';
    trigger.addEventListener('click', async () => {
      const current = typeof todayMetrics === 'function' ? todayMetrics() : [];
      const defs = typeof TODAY_METRIC_DEFS !== 'undefined' ? TODAY_METRIC_DEFS : [];
      const picked = await openSheet({title: '显示的指标', options: defs.map(def => ({label: def.label, current: current.includes(def.key)}))});
      if (picked === null || picked === undefined) return;
      const key = defs[picked]?.key;
      if (!key) return;
      const next = current.includes(key) ? current.filter(item => item !== key) : [...current, key];
      saveTodayMetrics(next);
      render();
    });
  }
  function closeQuickRecord() {
    const root = $('#quick-record-dialog');
    if (!root || root.hidden) return;
    root.hidden = true;
    if (quickRecordOpener && typeof quickRecordOpener.focus === 'function') quickRecordOpener.focus();
    quickRecordOpener = null;
  }

