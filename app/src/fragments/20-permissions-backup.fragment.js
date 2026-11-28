/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */
  // ---- The things that decide whether reminders and watch data actually work ----------------
  const PERMISSION_ITEMS = [
    {key: 'notifications', label: '通知权限', why: '没有它，到点的提醒不会出现。', action: '申请通知权限', required: true},
    {key: 'exactAlarm', label: '精确闹钟', why: '系统默认可把提醒推迟最多 1 小时；允许后按点送达。', action: '去系统允许', required: true},
    {key: 'battery', label: '后台限制（建议）', why: '系统读不到「无限制」这个开关；在省电策略里选一次即可，不影响其它三项的判定。', action: '去设置', required: false},
    {key: 'health', label: '健康数据', why: '读取睡眠、步数、运动、热量与距离；不授权只影响手表数据。', action: '打开授权页', required: false}
  ];
  let permissionState = {notifications: null, exactAlarm: null, battery: null, health: null, healthReason: '', powerSaveMode: null, backgroundRestricted: null};
  /** Reads all four states from the routes that already own them; a failure stays "unknown". */
  async function readPermissionState() {
    const next = {notifications: null, exactAlarm: null, battery: null, health: null, healthReason: '', powerSaveMode: null, backgroundRestricted: null};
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
   * MIUI 这类系统读不到「省电策略 → 无限制」这个开关：isIgnoringBatteryOptimizations 会一直是 false。
   * 所以用两条信号里的一条判定：拿到系统豁免，或系统没有把轻衡标记为后台受限。
   */
  function batteryOk() {
    return permissionState.battery === true || permissionState.backgroundRestricted === false;
  }
  function permissionOk(item) {
    return item.key === 'battery' ? batteryOk() : permissionState[item.key] === true;
  }
  /** 省电模式关了 ≠ 拿到豁免：把这两个状态分开说，用户才知道还差哪一步。 */
  function permissionHint(item, granted) {
    if (item.key === 'battery') {
      if (granted === true) {
        return permissionState.battery === true ? '已拿到系统后台豁免。'
          : '系统没有限制轻衡的后台；若你在省电策略里选了「无限制」，这条就算过。';
      }
      const parts = [];
      if (permissionState.powerSaveMode === true) parts.push('省电模式开着');
      else if (permissionState.powerSaveMode === false) parts.push('省电模式已关');
      if (permissionState.backgroundRestricted === true) parts.push('后台仍受限');
      return (parts.length ? parts.join('，') + '；' : '') + '请在省电策略里选「无限制」。';
    }
    return item.why;
  }
  function permissionRow(item, granted) {
    const state = granted === null ? 'unknown' : granted ? 'ok' : 'todo';
    const tag = granted === null ? '状态未知' : granted ? (item.key === 'battery' ? '已放行' : '已开启') : (item.key === 'battery' ? '需确认' : item.required ? '未开启' : '未授权');
    return `<div class="check-row ${state}" role="listitem" data-check="${item.key}"><div class="row-body">`
      + `<div class="row-head"><strong>${esc(item.label)}</strong><span class="row-tag ${state === 'ok' ? '' : 'subtle-tag'}">${esc(tag)}</span></div>`
      + (item.key === 'notifications' && granted === false
        ? `<div class="permission-denied">${empty('通知权限没有打开', '到系统设置 → 应用 → 轻衡 → 通知开启；否则到点提醒不会出现。', 'denied')}</div>`
        : `<div class="row-meta"><span>${esc(permissionHint(item, granted))}</span></div>`)
      + (item.key === 'health' && !granted && permissionState.healthReason ? `<div class="row-meta"><span>${esc(permissionState.healthReason)}</span></div>` : '')
      + `</div><div class="row-side">${granted === true ? '' : `<button type="button" class="button subtle" data-check-fix="${item.key}">${esc(item.action)}</button>`}</div></div>`;
  }
  function renderPermissionChecklist() {
    const html = PERMISSION_ITEMS.map(item => permissionRow(item, permissionOk(item))).join('');
    for (const id of ['#ob-checks', '#data-checks']) {
      const node = $(id);
      if (node) node.innerHTML = html;
    }
    const done = PERMISSION_ITEMS.filter(item => permissionOk(item)).length;
    const required = PERMISSION_ITEMS.filter(item => item.required);
    const readyRequired = required.filter(item => permissionOk(item)).length;
    const tag = $('#perm-check-tag');
    if (tag) tag.textContent = readyRequired === required.length ? '提醒已就绪' : `${readyRequired}/${required.length} 项就绪`;
    // 每次检查都写时间：否则「点了没反应」分不清是没刷新还是状态没变。
    const stamp = new Date().toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'});
    for (const id of ['#ob-check-note', '#data-check-note']) {
      const node = $(id);
      if (!node) continue;
      if (readyRequired < required.length) node.textContent = `已检查 ${stamp}：还差 ${required.length - readyRequired} 项必需权限。`;
      else if (permissionState.health === false) node.textContent = `已检查 ${stamp}：提醒已就绪；健康数据未授权，只影响手表数据。`;
      else node.textContent = `已检查 ${stamp}：全部就绪。`;
    }
    void done;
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

