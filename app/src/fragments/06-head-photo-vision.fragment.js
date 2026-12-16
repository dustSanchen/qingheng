  /* 06-head-photo-vision（00-09 核心基座）
   * 契约：照片元数据/拍摄时间与餐食口语时间解析、视觉识读统一校验；
   * normaliseVision 只校验与统计（越界/非数字丢弃并记 rejected、缺失保持缺失），不写库、不改写真值；
   * 仅 showPhotoTime 更新对应的只读显示节点。由 00-head 拆出（2026-12-16 P1），旧全局名保留，
   * 并注册 QH 模块 photoVision 供其他模块调用。
   */
  function photoMeta(value) {
    const source = ['camera','exif','exif-local'].includes(value?.photoTimeSource) ? value.photoTimeSource : 'unknown';
    const raw = value?.photoTakenAt;
    const time = source !== 'unknown' && typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(raw) && Number.isFinite(Date.parse(raw)) ? raw : null;
    return {photoTakenAt:time,photoTimeSource:time ? source : 'unknown'};
  }
  function photoTimeLabel(meta) {
    return meta?.photoTakenAt ? `拍摄时间：${new Date(meta.photoTakenAt).toLocaleString('zh-CN')}${meta.photoTimeSource === 'exif-local' ? '（原照片未注明时区，按本机时区解释，请核对）' : ''}` : '拍摄时间未知；请手动核对饮食日期，不以导入时间代替拍摄时间。';
  }
  function showPhotoTime(target, meta) {
    const node = $(`#${target}-photo-time`); if (node) node.textContent = photoTimeLabel(meta);
  }

  /** The wall clock written on the photo: an offset in the string is the camera's own zone. */
  function photoWallClock(meta) {
    const iso = meta?.photoTakenAt;
    if (typeof iso !== 'string' || iso.length < 16) return null;
    const clock = iso.slice(11, 16);
    return clockPattern.test(clock) ? clock : null;
  }
  /** Spoken Chinese numerals, e.g. 「早上七点」「晚上十点半」. */
  function chineseHour(text) {
    const digits = {一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
    if (!text) return null;
    if (text.includes('十')) {
      const parts = text.split('十');
      const tens = parts[0] === '' ? 1 : (digits[parts[0]] ?? null);
      const ones = parts[1] === '' || parts[1] === undefined ? 0 : (digits[parts[1]] ?? null);
      if (tens === null || ones === null) return null;
      return tens * 10 + ones;
    }
    return digits[text] ?? null;
  }
  /** 上午/下午/晚上/凌晨 around a stated hour. */
  function adjustHour(hour, before) {
    if (/下午|晚上|傍晚|夜/.test(before) && hour < 12) return hour + 12;
    if (/凌晨/.test(before) && hour === 12) return 0;
    return hour;
  }

  /**
   * 视觉识读的统一契约（2026-11-22 第七轮）：秤面与餐食两个端点都先过这里，
   * 越界/非数字一律丢弃并记下来，不让脏值进表单；缺失保持缺失，不编造。
   */
  const VISION_FIELD_LIMITS = {weight: [20, 300], bodyFat: [1, 70], muscle: [5, 120], visceralFat: [1, 60], bmr: [500, 6000]};
  const VISION_ITEM_LIMITS = {grams: [0, 5000], kcal: [0, 5000], protein: [0, 500], fat: [0, 500], carbs: [0, 500]};
  function normaliseVision(data, kind) {
    const out = {kind: kind || 'scale', fields: {}, items: [], notes: [], rejected: []};
    const source = data && typeof data === 'object' ? data : {};
    const fields = source.fields && typeof source.fields === 'object' ? source.fields : source;
    for (const [key, [min, max]] of Object.entries(VISION_FIELD_LIMITS)) {
      const raw = fields[key];
      if (raw === undefined || raw === null || raw === '') continue;
      const value = Number(raw);
      if (!Number.isFinite(value)) { out.rejected.push({path: key, reason: '不是数字'}); continue; }
      if (value < min || value > max) { out.rejected.push({path: key, reason: `超出 ${min}–${max}`}); continue; }
      out.fields[key] = value;
    }
    const items = Array.isArray(source.items) ? source.items.slice(0, 24) : [];
    if (Array.isArray(source.items) && source.items.length > 24) out.rejected.push({path: 'items', reason: '超过 24 条'});
    for (const item of items) {
      if (!item || typeof item !== 'object') { out.rejected.push({path: 'items', reason: '格式不对'}); continue; }
      const name = String(item.name || '').trim().slice(0, 60);
      if (!name) { out.rejected.push({path: 'items', reason: '缺少名称'}); continue; }
      const row = {name};
      for (const [key, [min, max]] of Object.entries(VISION_ITEM_LIMITS)) {
        const raw = item[key];
        if (raw === undefined || raw === null || raw === '') continue;
        const value = Number(raw);
        if (!Number.isFinite(value) || value < min || value > max) {
          out.rejected.push({path: `items.${name}.${key}`, reason: `超出 ${min}–${max}`});
          continue;
        }
        row[key] = key === 'grams' ? Math.round(value) : Math.round(value * 10) / 10;
      }
      out.items.push(row);
    }
    if (Array.isArray(source.notes)) out.notes = source.notes.map(text => String(text)).filter(Boolean).slice(0, 6);
    return out;
  }

  // 显式模块契约：照片/时间/视觉识读校验入口，调用方通过 QH.require('photoVision') 使用。
  if (typeof QH !== 'undefined' && QH && typeof QH.define === 'function' && !QH.has('photoVision')) {
    QH.define('photoVision', {
      photoMeta,
      photoTimeLabel,
      showPhotoTime,
      photoWallClock,
      chineseHour,
      adjustHour,
      normaliseVision
    });
  }
