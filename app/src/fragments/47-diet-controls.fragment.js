/* Fragment of assets/app.js -- assembled by tools/assemble-app.ps1 in filename order.
 * Edit this file, never the generated assets/app.js; tests/app-fragments.test.mjs fails on drift. */

  // 饮食录入的 DOM 控件安装与事件绑定：从45-diet-ui纯搬家（2026-12-19工程债拆分）。

  // ---- vision-eval：仅识图预览餐的本机对照日志 ------------------------------------------------
  // 独立 localStorage 键（不进 state.json）、环形最多 300 条、只存摘要不存图片/base64；
  // 纯文字估算、手动记录、单项重算不进入。config_tag 是单一常量，改模型/提示/图片预算时同步改。
  const VISION_EVAL_KEY = 'qingheng.vision-eval.v1';
  const VISION_EVAL_LIMIT = 300;
  const VISION_EVAL_CONFIG_TAG = 'ds-flash-v11_area1.6M_low_json';
  let visionEvalPending = null, mealEvalImage = null;
  function visionEvalRows() {
    try { const rows = JSON.parse(localStorage.getItem(VISION_EVAL_KEY) || '[]'); return Array.isArray(rows) ? rows : []; }
    catch { return []; }
  }
  function visionEvalPush(entry) {
    if (!entry || typeof entry !== 'object') return false;
    try {
      const rows = visionEvalRows();
      rows.push(entry);
      localStorage.setItem(VISION_EVAL_KEY, JSON.stringify(rows.length > VISION_EVAL_LIMIT ? rows.slice(rows.length - VISION_EVAL_LIMIT) : rows));
      return true;
    } catch { return false; }
  }
  function visionEvalSummary(snapshot, oilLevel) {
    const items = Array.isArray(snapshot && snapshot.items) ? snapshot.items : [];
    const kcal = Number(snapshot && snapshot.totals && snapshot.totals.calories);
    return {
      kcal: Number.isFinite(kcal) ? Math.round(kcal * 10) / 10 : 0,
      oil_level: String(oilLevel || 'normal'),
      items: items.map(item => ({
        name: String((item && item.name) || '').slice(0, 120),
        method: String((item && (item.method || item.oilMethod)) || '').slice(0, 24),
        g: Number.isFinite(Number(item && item.grams)) ? Math.round(Number(item.grams) * 10) / 10 : 0
      }))
    };
  }
  function visionEvalDiff(draftSummary, finalSummary) {
    const before = (draftSummary && Array.isArray(draftSummary.items)) ? draftSummary.items : [];
    const after = (finalSummary && Array.isArray(finalSummary.items)) ? finalSummary.items : [];
    let methodChanged = false, renamed = false;
    for (let i = 0; i < Math.min(before.length, after.length); i++) {
      if (String(before[i].method || '') !== String(after[i].method || '')) methodChanged = true;
      if (String(before[i].name || '') !== String(after[i].name || '')) renamed = true;
    }
    if (before.length !== after.length) {
      // 增删优先按同名项配对，剩下的项视为改名/替换。
      const pool = before.map(row => row.name);
      for (const row of after) { const hit = pool.indexOf(row.name); if (hit >= 0) pool.splice(hit, 1); else renamed = true; }
    }
    const draftKcal = Number(draftSummary && draftSummary.kcal), finalKcal = Number(finalSummary && finalSummary.kcal);
    const pct = Number.isFinite(finalKcal) && finalKcal > 0 && Number.isFinite(draftKcal)
      ? Math.abs(draftKcal - finalKcal) / finalKcal * 100 : null;
    return {
      kcal_pct: pct === null ? null : Math.round(pct * 100) / 100,
      method_changed: methodChanged,
      oil_level_changed: String((draftSummary && draftSummary.oil_level) || '') !== String((finalSummary && finalSummary.oil_level) || ''),
      renamed_or_swapped: renamed,
      added_or_removed: before.length !== after.length
    };
  }
  /** 预览生成时武装待记录上下文；draft 已在上游做纯数据摘要，之后不再引用任何表单节点。 */
  function visionEvalArm(info) {
    if (!info || !info.draft) { visionEvalPending = null; return false; }
    visionEvalPending = {
      draft: JSON.parse(JSON.stringify(info.draft)),
      latency_ms: Number.isFinite(Number(info.latency_ms)) ? Math.max(0, Math.round(Number(info.latency_ms))) : 0,
      finish_reason: String(info.finish_reason || 'unknown').slice(0, 32),
      retried: info.retried === true,
      image_meta: {
        w: Math.max(0, Math.round(Number(info.image_meta && info.image_meta.w) || 0)),
        h: Math.max(0, Math.round(Number(info.image_meta && info.image_meta.h) || 0)),
        kb: Math.max(0, Math.round((Number(info.image_meta && info.image_meta.kb) || 0) * 10) / 10),
        count: 1
      },
      abandoned: false
    };
    return true;
  }
  function visionEvalRecordSaved(mealId, finalSummary) {
    const pending = visionEvalPending;
    if (!pending || pending.abandoned) return null;
    visionEvalPending = null;
    const final = JSON.parse(JSON.stringify(finalSummary));
    const entry = {ts: new Date().toISOString(), meal_id: String(mealId || ''), config_tag: VISION_EVAL_CONFIG_TAG,
      latency_ms: pending.latency_ms, finish_reason: pending.finish_reason, retried: pending.retried,
      image_meta: pending.image_meta, draft: pending.draft, final, diff: visionEvalDiff(pending.draft, final),
      saved_photo_file: '', undone: false};
    return visionEvalPush(entry) ? entry : null;
  }
  function visionEvalRecordAbandoned() {
    const pending = visionEvalPending;
    if (!pending || pending.abandoned) return null;
    visionEvalPending = null;
    // 放弃只记轻量一行，不携带 draft/final/items 等饮食细节。
    return visionEvalPush({ts: new Date().toISOString(), config_tag: VISION_EVAL_CONFIG_TAG, latency_ms: pending.latency_ms,
      finish_reason: pending.finish_reason, retried: pending.retried, image_meta: pending.image_meta, abandoned: true}) ? true : null;
  }
  function visionEvalMarkUndone(mealId) {
    const id = String(mealId || '');
    if (!id) return false;
    try {
      const rows = visionEvalRows();
      let changed = false;
      for (const row of rows) {
        if (row && row.abandoned !== true && String(row.meal_id || '') === id && row.undone !== true) { row.undone = true; changed = true; }
      }
      if (changed) localStorage.setItem(VISION_EVAL_KEY, JSON.stringify(rows));
      return changed;
    } catch { return false; }
  }
  function visionEvalExportText() {
    const rows = visionEvalRows();
    return rows.map(row => JSON.stringify(row)).join('\n') + (rows.length ? '\n' : '');
  }
  /** 只读图片尺寸与体积；任何失败都退回 0，不把 data URL 或 base64 写进日志。 */
  function visionEvalImageMeta(dataUrl, stored) {
    const base64 = String(dataUrl || '').split(',').pop() || '';
    const bytes = Number.isFinite(Number(stored && stored.bytes)) && Number(stored.bytes) > 0
      ? Number(stored.bytes) : Math.round(base64.length * 3 / 4);
    const meta = {w: Math.round(Number(stored && stored.w) || 0), h: Math.round(Number(stored && stored.h) || 0),
      kb: Math.round(bytes / 102.4) / 10, count: 1};
    if (meta.w > 0 && meta.h > 0) return Promise.resolve(meta);
    return new Promise(resolve => {
      if (typeof Image !== 'function' || !/^data:image\//.test(String(dataUrl || ''))) { resolve(meta); return; }
      const img = new Image();
      const done = () => { if (img.naturalWidth > 0 && img.naturalHeight > 0) { meta.w = img.naturalWidth; meta.h = img.naturalHeight; } resolve(meta); };
      img.onload = done; img.onerror = () => resolve(meta);
      img.src = dataUrl;
      if (img.complete && img.naturalWidth > 0) done();
    });
  }

    function installPhotoEntry() {
    const open = $("#photo-add"), sheet = $("#photo-sheet");
    if (!open || !sheet || sheet.dataset.wired) return;
    sheet.dataset.wired = "1";
    const hide = restoreFocus => {
      sheet.hidden = true;
      open.setAttribute("aria-expanded", "false");
      if (restoreFocus) open.focus();
    };
    open.addEventListener("click", () => {
      sheet.hidden = false;
      open.setAttribute("aria-expanded", "true");
      const first = $("#photo-take");
      if (first) first.focus();
    });
    const close = $("#photo-close");
    if (close) close.addEventListener("click", () => hide(true));
    sheet.addEventListener("click", event => {
      if (event.target === sheet) hide(true);
      else if (event.target.closest(".sheet-option")) hide(false); // 选择器由 label 原生打开，这里只收起弹层
    });
    sheet.addEventListener("keydown", event => {
      if (event.key === "Escape") { hide(true); return; }
      const option = event.target.closest && event.target.closest(".sheet-option");
      if (option && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); option.click(); }
    });
  }


  /** 估算表单的顶层装配：重试按钮 / 提交 / 逐项重算 / 删除与编辑入口。1.5.42 Phase 2 从 70-rest 迁入。 */
  function installDietEstimateForm() {
    const estimateRetry=document.createElement('button');
    estimateRetry.id='estimate-retry';estimateRetry.type='button';estimateRetry.className='button subtle full-width';
    estimateRetry.textContent='重试估算';estimateRetry.hidden=true;
    $('#estimate-feedback').after(estimateRetry);
    estimateRetry.addEventListener('click',()=>$('#estimate-form').requestSubmit());
    $('#estimate-form').addEventListener('input',event=>{
      estimateRetry.hidden=true;
      if(!draft || draft.editingId || !event.target.closest('#estimate-preview') || event.target.closest('#estimate-items')) return;
      updatePreviewTotals();
      scheduleDraftPersist();
    });
    $('#estimate-form').addEventListener('change',event=>{
      if(!draft || draft.editingId || !event.target.closest('#estimate-preview')) return;
      updatePreviewTotals();
      scheduleDraftPersist();
    });
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden') flushDraftPersist();});
    window.addEventListener('pagehide',flushDraftPersist);
    $('#estimate-form').addEventListener('submit',async event=>{
      event.preventDefault();const form=event.currentTarget,button=$('button[type=submit]',form),message=$('#estimate-feedback');if(estimateBusy || savingDraft || !form.reportValidity())return;
      if(imageBusy){feedback(message,'图片仍在压缩，请稍等。',true);return;}
      if(!loaded || !settingsKnown){feedback(message,'设置还在读取，请稍后再试。',true);return;}
      if(imageData && (!state.settings.apiConfigured || !state.settings.visionEnabled || !state.settings.visionModel)){feedback(message,'拍照识别还没有开启：请到「我的 → AI 与提醒」打开图片识别。',true);return;}
      if(imageData && !externalConsent()){feedback(message,'照片识别需要先开启 AI 处理授权：请到「我的 → 数据与关于」开启。',true);return;}
      if(imageData && !navigator.onLine){feedback(message,'当前离线，照片无法识别；请移除照片，改用文字估算。',true);return;}
      const text=form.elements.text.value.trim();if(!text && !imageData){feedback(message,'请描述餐食或添加一张图片。',true);return;}
      if(draft && !await askConfirm('新估算会替换当前未保存的预览，继续吗？', {title:'替换预览'}))return;
      if(draft && typeof visionEvalRecordAbandoned === 'function') visionEvalRecordAbandoned();
      const submittedForm={elements:{date:{value:form.elements.date.value},mealType:{value:form.elements.mealType.value}},
        text, photo:photoMeta(imageData?mealPhotoMeta:null)};
      // Exact USDA/local entries can finish instantly and offline; unknown or estimated portions
      // still go through the existing model/local adapter, never through a second nutrition formula.
      if (!imageData) {
        const local = localFoodEstimate(text);
        if (local) {
          try {
            previewDraft(local, submittedForm);
            feedback(message, '本地食品库已匹配；请核对克重与用油后确认。');
          } catch (error) { feedback(message, error.message, true); }
          return;
        }
      }
      estimateBusy=true;button.disabled=true;feedback(message,'');
      const requestStarted=Date.now();
      // 上一次失败后的再次提交按「复核/重试」下发 review:true，原生层直接走高档思考 + 8192。
      const review=form.dataset.estimateReview==='1';
      delete form.dataset.estimateReview;
      const payload={text,allowExternal:externalConsent() && navigator.onLine,anchors:anchorSummary(),preferences:readPreferences(),...(imageData?{image:imageData}:{}),...(review?{review:true}:{})};
      // Render the first useful frame before settings, transport, or model latency can delay it.
      const busy=$('#estimate-busy'),busyText=$('.inline-busy-text',busy);
      const retry=$('#estimate-retry');retry.hidden=true;
      busy.hidden=false;busy.classList.add('estimate-progress');
      let progressList=$('.estimate-progress-list',busy);
      if(!progressList){
        progressList=document.createElement('div');progressList.className='estimate-progress-list';
        for(let i=0;i<3;i++){
          const row=document.createElement('div');row.className='estimate-progress-row';
          const name=document.createElement('span');name.className='estimate-progress-name';
          const skeleton=document.createElement('span');skeleton.className='estimate-progress-skeleton';
          row.append(name,skeleton);progressList.appendChild(row);
        }
        busy.appendChild(progressList);
      }
      const paintProgress=(names,index)=>{
        const visible=Math.max(3,Math.min(names.length,4));
        while(progressList.children.length<visible){
          const row=document.createElement('div');row.className='estimate-progress-row';
          const name=document.createElement('span');name.className='estimate-progress-name';
          const skeleton=document.createElement('span');skeleton.className='estimate-progress-skeleton';
          row.append(name,skeleton);progressList.appendChild(row);
        }
        Array.from(progressList.children).forEach((row,i)=>{
          row.hidden=i>=visible;
          row.classList.toggle('is-active',i===index);
          $('.estimate-progress-name',row).textContent=names[i]||'';
        });
      };
      let progressNames=estimateInputNames(text);
      // 状态只写「正在 + 动词 + 名词」，不显示模型的信息流正文：用户要的是进度，不是推理草稿。
      const setBusyLine=()=>{
        busyText.textContent='正在分析食品营养…';
        paintProgress(progressNames,-1);
      };
      setBusyLine();
      let seen='';
      window.QinghengEstimateStream={
        onThink:()=>{ busyText.textContent='正在分析食品营养…'; },
        onDelta:chunk=>{
          seen+=String(chunk||'');
          const names=estimateStreamNames(seen);
          if(names.length>progressNames.length){
            progressNames=names;
            paintProgress(progressNames,-1);
            busyText.textContent='正在核算份量与热量…';
          }
        }
      };
      try {
        let data;
        try {data=await api('/api/estimate/stream',payload);}
        catch(streamError){data=await api('/api/estimate',{...payload,review:true});}
        const evalInfo=data && data.eval && typeof data.eval==='object' ? data.eval : null;
        if(data) delete data.eval;
        // 视觉识读走同一份契约：只用来统计被丢弃的异常项，不改变“先确认再保存”的流程。
        const vision = normaliseVision(data, 'meal');
        previewDraft(data,submittedForm);
        // vision-eval：仅识图预览餐。此时 draft 已渲染成初始预览，立即深拷贝摘要并记住请求元信息；
        // 纯文字 / 本地演示 / 手动记录没有 eval 元信息，直接跳过，不产生任何日志。
        if (imageData && evalInfo && data && data.source === 'api') {
          try {
            const evalSnap=previewSnapshot();
            const imageMeta=await visionEvalImageMeta(imageData, mealEvalImage);
            visionEvalArm({draft:visionEvalSummary(evalSnap, estimateOilLevel), latency_ms:Number(evalInfo.latency_ms) || (Date.now()-requestStarted),
              finish_reason:evalInfo.finish_reason || 'unknown', retried:evalInfo.retried === true || review, image_meta:imageMeta});
          } catch {}
        }
        feedback(message, vision.rejected.length
          ? `估算完成，有 ${vision.rejected.length} 项读数异常已跳过。请在下方修改并确认，才会保存。`
          : '估算完成。请在下方修改并确认，才会保存。');
      }
      catch(error){form.dataset.estimateReview='1';feedback(message,error.message,true);retry.hidden=false;}
      finally{window.QinghengEstimateStream=null;busy.hidden=true;busy.classList.remove('estimate-progress');estimateBusy=false;button.disabled=false;}
    });
    $('#estimate-items').addEventListener('input',event=>{
      const input=event.target.closest('[data-item-field]');if(!input)return;
      if(input.dataset.itemField==='grams'){const grams=number(input.value);if(grams>0)scaleEstimateItem(input.closest('.estimate-item'),grams);}
      updatePreviewTotals();
      scheduleDraftPersist();
    });
    $('#estimate-oil-level')?.addEventListener('click', event => {
      const button = event.target.closest('[data-oil-level]');
      if (!button) return;
      event.preventDefault();
      if (typeof setOilLevel === 'function') setOilLevel(button.dataset.oilLevel);
    });
    $('#estimate-items').addEventListener('click',event=>{
      const toggle=event.target.closest('[data-item-toggle]');
      if(toggle && !savingDraft){
        const row=toggle.closest('.estimate-item'),editor=$('.estimate-item-editor',row),open=row.dataset.expanded!=='1';
        row.dataset.expanded=open?'1':'0';
        if(editor)editor.hidden=!open;
        refreshEstimateItemSummaries();
        return;
      }
      const recalc=event.target.closest('.recalc-item');
      if(recalc && !savingDraft){openItemRecalc(recalc.closest('.estimate-item'));return;}
      const button=event.target.closest('.remove-item');
      if(button && !savingDraft){const holder=button.closest('.estimate-item');const index=$$('.estimate-item').indexOf(holder);holder.remove();if(index>=0)estimateRawItems.splice(index,1);updatePreviewTotals();scheduleDraftPersist();}
    });
    $('#estimate-items').addEventListener('change',event=>{
      const select=event.target.closest('[data-item-method]');
      if(select && !savingDraft) setEstimateItemMethod(select.closest('.estimate-item'),select.value);
    });
    $('#item-recalc-cancel').addEventListener('click',closeItemRecalc);
    $('#item-recalc-dialog').addEventListener('click',event=>{if(event.target.id==='item-recalc-dialog')closeItemRecalc();});
    $('#item-recalc-form').addEventListener('submit',async event=>{
      event.preventDefault();
      const root=$('#item-recalc-dialog'),rows=$$('.estimate-item'),row=rows[Number(root.dataset.itemIndex)],message=$('#item-recalc-feedback');
      const button=event.currentTarget.querySelector('button[type=submit]');
      if(!row){message.textContent='找不到对应食品，请关闭后重试。';return;}
      const name=$('#item-recalc-name').value.trim();
      if(!name){message.textContent='请填写食品名称。';return;}
      const grams=number($('#item-recalc-grams').value);
      if(grams===null||grams<=0){message.textContent='请输入大于 0 的克重。';return;}
      const per100=Object.fromEntries(nutritionKeys.map(key=>[key,number($(`#item-recalc-${key}`).value)]));
      const filled=nutritionKeys.filter(key=>per100[key]!==null);
      if(filled.length && filled.length!==nutritionKeys.length){message.textContent='每 100g 的热量、蛋白质、脂肪和碳水要一起填写，或全部留空。';return;}
      if(filled.some(key=>per100[key]<0)){message.textContent='每 100g 营养值不能为负数。';return;}
      $('[data-item-field="name"]',row).value=name;
      $('[data-item-field="grams"]',row).value=grams;
      const apply=values=>{
        const next={...values};
        // 重算只替换食材本身的营养；本应用按油档加过的油仍要留在热量与脂肪里，保持同一份合计。
        const managedOil=row.dataset.oilManaged==='1'?(number(row.dataset.oil)||0):0;
        if(managedOil>0){next.calories=Math.round((number(next.calories)||0)+managedOil*9);next.fat=Math.round(((number(next.fat)||0)+managedOil)*10)/10;}
        for(const key of nutritionKeys){$(`[data-item-field="${key}"]`,row).value=next[key];}
        row.dataset.baseGrams=grams;
        for(const key of nutritionKeys){const input=$(`[data-item-field="${key}"]`,row);input.dataset.baseValue=number(input.value);}
        updatePreviewTotals();
        scheduleDraftPersist();
      };
      if(filled.length===nutritionKeys.length){
        apply(Object.fromEntries(nutritionKeys.map(key=>[key,nutritionPrecision(per100[key]*grams/100)])));
        feedback(message,'已按补充的每 100g 数值换算。');
        setTimeout(closeItemRecalc,350);
        return;
      }
      // 没填每 100g：按「名称 + 克重」让模型重算这一项，而不是拿旧比例缩放。
      if(!externalConsent() || !navigator.onLine){
        message.textContent='现在无法联网重算这一项；可以直接填每 100g 四项数值，或保留原值。';
        return;
      }
      if(button) button.disabled=true;
      feedback(message,'正在按名称与克重重算这一项…');
      try {
        const data=await api('/api/estimate',{text:`${name} ${grams} g`,allowExternal:true,anchors:anchorSummary(),noDraft:true,preferences:readPreferences()});
        const item=(Array.isArray(data?.items)?data.items:[])[0];
        if(!item) throw new Error('这一项暂时没有算出结果，请稍后再试，或手动填写每 100g 数值。');
        const returned=number(item.grams);
        const ratio=returned>0?grams/returned:1;
        apply(Object.fromEntries(nutritionKeys.map(key=>[key,nutritionPrecision((number(item[key])||0)*ratio)])));
        feedback(message,'已按名称与克重重算，核对后再保存。');
        setTimeout(closeItemRecalc,450);
      } catch(error) { message.textContent=error.message; }
      finally { if(button) button.disabled=false; }
    });
    $('#confirm-estimate').addEventListener('click',confirmDraft);$('#cancel-estimate').addEventListener('click',discardDraft);
  }

  /** 「查食物库核对」：只换食材营养，保留烹饪方式与已算用油。1.5.42 Phase 2 从 00-head 迁入。 */
  function installDietCalibrate() {
    $('#calibrate-foods').addEventListener('click',()=>{
      const message=$('#preview-feedback');
      if (!window.QinghengFoods) {feedback(message,'本地食品库尚未加载，请重新打开应用后再试。',true);return;}
      try {
        const data = window.QinghengFoods.calibrateDraft({items:readItems(true),notes:[]});
        const summary=data.model||{},matched=number(summary.matchedItems)||0;
        data.items.forEach((item,i)=>{
          const row = $$('.estimate-item')[i];
          if (!row) return;
          // 校核只替换「食材本身的营养」，不接管这一行的烹饪方式与用油：
          // 1.5.41 之前这里直接覆盖 calories/fat，导致已算进去的烹调用油被清零（油量还挂在 data-oil 上）。
          const method = String(row.dataset.method || '').slice(0, 8);
          const wasOilIncluded = row.dataset.oilIncluded === '1';
          const previousOil = number(row.dataset.oil) || 0;
          // 已含油但行上没有独立油量（旧整餐油 / 已并进菜品）：替换成食材营养会把这份油一起换掉。
          if (wasOilIncluded && previousOil <= 0) return;
          let next = {...item};
          if (method) next.method = method;
          const matched = !!(item.model && typeof item.model === 'object');
          if (!matched) {
            // 没匹配到本地库：营养与油都原样保留，不重算也不清零。
            next.oilGrams = previousOil;
            if (wasOilIncluded) next.oilIncluded = true; else delete next.oilIncluded;
            if (row.dataset.oilManaged === '1') next.oilManaged = true;
            delete next.oilMethod;
          } else if (item.model.includesOil === true) {
            // 混合菜基准里已经含了烹调油：保持「已含油」，不重复加。
            next.oilGrams = 0;
            next.oilIncluded = true;
            delete next.oilMethod;
            delete next.oilManaged;
          } else if (method) {
            // 食材行：按当前整餐用油档位补回烹调用油（1 g 油 = 9 kcal，同时计入脂肪）。
            // calibrateDraft 已把原行明确计入的旧油补回了基准营养；先减掉它，再按当前油档重算一次，
            // 否则“旧油 + 新油”会重复计入（面条220g 热度过高）。
            if (previousOil > 0) {
              const base = oilAdjustedValues(next.calories, next.fat, previousOil, 0);
              next.calories = base.calories;
              next.fat = base.fat;
            }
            next.oilGrams = 0;
            next.oilIncluded = false;
            delete next.oilMethod;
            if (typeof applyOilToItems === 'function') {
              const [oiled] = applyOilToItems([next], typeof estimateOilLevel === 'string' ? estimateOilLevel : 'normal');
              if (oiled) next = oiled;
            }
          } else if (previousOil > 0) {
            // 食材行但没有烹饪方式：calibrateDraft 已把原来那份额度的油补回被替换掉的营养，这里只保留标记。
            next.oilGrams = previousOil;
            next.oilIncluded = true;
          }
          for(const key of ['calories','protein','fat','carbs']) {
            const input = $('[data-item-field="'+key+'"]',row);
            if (input) input.value = number(next[key]) ?? input.value;
          }
          const nameInput=$('[data-item-field="name"]',row);
          if(nameInput && matched && typeof next.name==='string' && next.name.trim()) nameInput.value=next.name.trim();
          const gramsInput = $('[data-item-field="grams"]', row);
          if (gramsInput && number(next.grams) !== null) gramsInput.value = number(next.grams);
          row.dataset.baseGrams = number(next.grams) ?? number(gramsInput?.value);
          row.dataset.method = method;
          row.dataset.oil = String(number(next.oilGrams) || 0);
          if (next.oilIncluded === true) row.dataset.oilIncluded = '1'; else delete row.dataset.oilIncluded;
          if (next.oilManaged === true) row.dataset.oilManaged = '1'; else delete row.dataset.oilManaged;
          // The fine-print oil line must follow what the model recalculation actually did:
          // a mixed dish keeps its base oil included (no extra grams), never the old "用油 N g".
          const oilLine = $('.estimate-item-oil', row);
          if (number(next.oilGrams) > 0) {
            if (oilLine) oilLine.textContent = `油 ${fmt(next.oilGrams,1)} g`;
            else {
              const line = document.createElement('p');
              line.className = 'fine-print estimate-item-oil';
              line.textContent = `油 ${fmt(next.oilGrams,1)} g`;
              const grid = $('.form-grid', row);
              if (grid) row.insertBefore(line, grid);
            }
          } else if (oilLine) {
            if (next.oilIncluded === true) oilLine.textContent = `${method || '按克重'} · 菜品基准已含油`;
            else oilLine.remove();
          }
          for(const key of nutritionKeys) {
            const input = $('[data-item-field="'+key+'"]', row);
            if (input) input.dataset.baseValue = number(input.value);
          }
        });
        updatePreviewTotals(); scheduleDraftPersist();
        if(!matched){
          const names=(data.items||[]).map(item=>String(item?.name||'').trim()).filter(Boolean).slice(0,2).join('、');
          const more=(data.items||[]).length>2?'等':'';
          feedback(message,`本地食品库未匹配到${names?`「${names}」${more}`:'当前菜名'}；数值和用油未改动，可改菜名后再试或手动微调。`);
          return;
        }
        const unknown=number(summary.unknownItems)||0,invalid=number(summary.invalidGramsItems)||0;
        feedback(message,`已校准 ${matched} 项${unknown||invalid?`；${unknown?`${unknown} 项未匹配`:''}${unknown&&invalid?'、':''}${invalid?`${invalid} 项克重无效`:''}保留原值`:''}。`);
      } catch(error){feedback($('#preview-feedback'),error.message,true);}
    });
  }

  /**
   * 饮食模块唯一安装入口：dataset.dietWired 保证幂等，重复调用不会重复绑定。
   * 调用点在 70-rest 的启动装配行（原来直接调 installQuickRecordControls）。
   */

  /**
   * 餐食行（删除 / 编辑 / 展开每项）的点击委托：只挂在会渲染餐食行的两个视图根上，
   * 不挂 document——避免在其他标签页误触，也避免与全局导航委托抢事件。
   */
  function bindMealRowActions() {
    for (const root of [$('#view-today'), $('#view-records')]) {
      if (!root || root.dataset.mealRowsWired === '1') continue;
      root.dataset.mealRowsWired = '1';
      root.addEventListener('click',async event=>{const button=event.target.closest('[data-delete-meal]');if(!button || button.disabled)return;if(!await askConfirm('确定删除这条餐食记录吗？此操作无法撤销。',{title:'删除餐食',ok:'删除',danger:true}))return;const removed=(state.meals||[]).find(row=>row && String(row.id)===String(button.dataset.deleteMeal));button.disabled=true;try{await api(`/api/meals/${encodeURIComponent(button.dataset.deleteMeal)}`,undefined,'DELETE');if(window.QH && QH.bus && QH.EVENTS) QH.bus.emit(QH.EVENTS.DIET_SAVED,{date:(removed && removed.date)||activeDate});try{await loadState({quiet:true});notice('餐食已删除。');}catch{notice('删除成功，但刷新失败。请重新加载检查记录。',true);}}catch(error){notice(error.message,true);button.disabled=false;}});
      root.addEventListener('click', event => {
        const button = event.target.closest('[data-edit-meal]');
        if (!button) return;
        const record = (state.meals || []).find(row => row && String(row.id) === String(button.dataset.editMeal));
        if (record) beginMealEdit(record);
      });
      root.addEventListener('click', event => {
        const toggle = event.target.closest('[data-meal-items]');
        if (!toggle) return;
        const panel = toggle.parentElement?.querySelector('.meal-items');
        if (!panel) return;
        const open = panel.hidden;
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        const count = Number(toggle.dataset.mealCount) || 0;
        if (count) toggle.textContent = open ? `收起 ${count} 项明细` : `共 ${count} 项 · 查看每项热量`;
      });
    }
  }
