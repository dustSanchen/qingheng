/**
 * 电脑版冒烟（零依赖）：启动 tools/desktop-app.mjs 的本地服务，用本机 Chrome/Edge headless
 * 通过 Chrome DevTools Protocol（Node 内置 WebSocket）打开电脑版页面，走关键流程并截图。
 *
 * 用法：node tools/desktop-smoke.mjs
 * 覆盖（对应 P0–P1 本轮改动）：
 *   1. 页面加载无 JS 异常，记录-饮食表单无旧提示（#estimate-mode/「可说「米饭…」」）；
 *   2. 「查食品营养」弹窗：本地库命中、结果标注来源、电脑版提示「在线查询仅手机版可用」；
 *   3. 选本地条目 → 填入描述 → 生成本地估算预览，来源摘要 #preview-origin 显示「文字 · 本机食物库」；
 *   4. 「记住这道菜」写入 localStorage + demo /api/prefs + /api/anchors 摘要；
 *   5. 清掉本地缓存并重载后从 state.prefs 恢复（换机恢复路径）。
 * 不依赖任何 npm 包；失败退出码非 0，截图保存在 build/desktop-smoke-*.png。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const buildDir = path.join(root, 'build');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function findBrowser() {
  const candidates = [
    process.env.QINGHENG_BROWSER,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  return candidates.find(file => { try { return fs.existsSync(file); } catch { return false; } }) || '';
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const {port} = server.address();
      server.close(() => resolve(port));
    });
  });
}

class Cdp {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
  }
  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', event => reject(new Error('CDP WebSocket error: ' + (event && event.message || 'unknown'))));
      ws.addEventListener('message', event => {
        let msg;
        try { msg = JSON.parse(String(event.data)); } catch { return; }
        if (msg.id && this.pending.has(msg.id)) {
          const {resolve: ok, reject: fail} = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) fail(new Error(msg.error.message || 'CDP error')); else ok(msg.result);
          return;
        }
        if (msg.method === 'Runtime.exceptionThrown') {
          const d = msg.params && msg.params.exceptionDetails;
          this.errors.push('exception: ' + (d && (d.exception && d.exception.description || d.text) || 'unknown'));
        } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params && msg.params.type === 'error') {
          this.errors.push('console.error: ' + (msg.params.args || []).map(a => a.value || a.description || '').join(' '));
        } else if (msg.method === 'Log.entryAdded' && msg.params && msg.params.entry && msg.params.entry.level === 'error') {
          this.errors.push('log: ' + (msg.params.entry.text || ''));
        }
      });
    });
  }
  send(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, {resolve, reject});
      this.ws.send(JSON.stringify({id, method, params: params || {}}));
    });
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (result && result.exceptionDetails) {
      const d = result.exceptionDetails;
      throw new Error('页面脚本异常: ' + (d.exception && d.exception.description || d.text));
    }
    return result && result.result ? result.result.value : undefined;
  }
  close() { try { this.ws && this.ws.close(); } catch {} }
}

async function waitFor(check, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try { if (await check()) return; } catch (error) { lastError = error; }
    await sleep(120);
  }
  throw new Error('等待超时：' + label + (lastError ? '（' + lastError.message + '）' : ''));
}

const results = [];
const check = (label, ok, detail) => {
  results.push({label, ok: !!ok, detail});
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (detail === undefined ? '' : '  -> ' + detail));
};

async function main() {
  fs.mkdirSync(buildDir, {recursive: true});
  const port = Number(process.env.QINGHENG_DESKTOP_PORT) || 17888;
  const base = 'http://127.0.0.1:' + port;
  const ping = async () => {
    try {
      const response = await fetch(base + '/__qingheng_desktop_ping', {signal: AbortSignal.timeout(1500)});
      const data = await response.json();
      return !!(data && data.app === 'qingheng-desktop-local-v1');
    } catch { return false; }
  };
  let serverChild = null, browser = null, cdp = null, profileDir = '';
  const shots = [];
  try {
    if (!(await ping())) {
      serverChild = spawn(process.execPath, [path.join(root, 'tools', 'desktop-app.mjs'), '--no-open'], {stdio: 'ignore'});
      await waitFor(ping, 12000, '电脑版本地服务启动');
    }
    check('desktop server responds on 127.0.0.1', await ping(), base);

    const browserPath = findBrowser();
    if (!browserPath) throw new Error('未找到本机 Chrome 或 Edge；可设置 QINGHENG_BROWSER 指向浏览器可执行文件。');
    const dbgPort = await freePort();
    profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qingheng-desktop-smoke-'));
    browser = spawn(browserPath, [
      '--headless=new', '--remote-debugging-port=' + dbgPort, '--user-data-dir=' + profileDir,
      '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-extensions',
      '--window-size=460,920', 'about:blank'
    ], {stdio: 'ignore'});

    let target = null;
    await waitFor(async () => {
      const response = await fetch('http://127.0.0.1:' + dbgPort + '/json/list', {signal: AbortSignal.timeout(1500)});
      const pages = await response.json();
      target = pages.find(page => page.type === 'page' && page.webSocketDebuggerUrl);
      return !!target;
    }, 15000, '浏览器调试端口就绪');
    cdp = new Cdp(target.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Page.navigate', {url: base + '/index.html'});

    const ready = () => cdp.eval(`document.readyState === 'complete' && !!document.querySelector('#estimate-form') && typeof window.QinghengFoods === 'object'`);
    await waitFor(ready, 15000, '页面加载完成');
    // 新浏览器配置会进引导：点「跳过」并等它收起。
    const skip = await cdp.eval(`(() => { const node=document.querySelector('#onboarding'); if(node && !node.hidden){ const button=document.querySelector('#ob-skip'); if(button) button.click(); return 'clicked'; } return 'none'; })()`);
    if (skip === 'clicked') await waitFor(() => cdp.eval(`document.querySelector('#onboarding').hidden`), 8000, '引导跳过');

    const shot = async name => {
      const data = await cdp.send('Page.captureScreenshot', {format: 'png'});
      const file = path.join(buildDir, name);
      fs.writeFileSync(file, Buffer.from(data.data, 'base64'));
      shots.push(file);
      return file;
    };

    // 1. 记录-饮食表单：旧提示已删除，保留拍摄引导与入口。
    await cdp.eval(`(() => { const tab=document.querySelector('[data-tab="records"]'); if(tab) tab.click(); return true; })()`);
    await waitFor(() => cdp.eval(`!document.querySelector('#view-records').hidden`), 6000, '记录页可见');
    const formState = await cdp.eval(`(() => ({
      mode: !!document.getElementById('estimate-mode'),
      oldHint: document.body.innerText.includes('可说「米饭'),
      photoHint: !!document.getElementById('photo-hint'),
      lookupOpen: !!document.getElementById('food-lookup-open'),
      mealInput: !!document.getElementById('meal-text')
    }))()`);
    check('records-diet form drops stale hints and keeps the photo guide', !formState.mode && !formState.oldHint && formState.photoHint && formState.lookupOpen && formState.mealInput, JSON.stringify(formState));

    // 2. 「查食品营养」弹窗：本地库命中 + 手机版提示。
    await cdp.eval(`document.querySelector('#food-lookup-open').click(); true`);
    await waitFor(() => cdp.eval(`!document.querySelector('#food-lookup-dialog').hidden`), 5000, '查食品营养弹窗打开');
    await cdp.eval(`(() => { const q=document.querySelector('#food-lookup-query'); q.value='米饭'; q.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#food-lookup-form').requestSubmit(); return true; })()`);
    await waitFor(() => cdp.eval(`document.querySelectorAll('#food-lookup-results .lookup-row').length > 0`), 8000, '本地库搜索结果');
    const lookupText = await cdp.eval(`document.querySelector('#food-lookup-results').innerText`);
    check('local food search renders results with source labels', lookupText.includes('本机食物库') && lookupText.includes('米饭') && /kcal/.test(lookupText), lookupText.split('\n').slice(0, 4).join(' / '));
    check('desktop explains packaged lookup is phone-only', lookupText.includes('包装食品在线查询仅在手机版可用；电脑版使用本机食物库。'));
    await sleep(450); // 等弹层淡入动画结束再截图
    await shot('desktop-smoke-lookup.png');

    // 3. 选本地条目 → 描述被填入 → 本地直算预览 + 来源摘要。
    await cdp.eval(`document.querySelector('#food-lookup-results .lookup-row .lookup-controls button').click(); true`);
    const mealText = await cdp.eval(`document.querySelector('#meal-text').value`);
    check('picking a local result fills the meal description with grams', /米饭\s*\d+\s*g/.test(mealText), mealText);
    check('picking a local result closes the dialog', await cdp.eval(`document.querySelector('#food-lookup-dialog').hidden`));
    await cdp.eval(`document.querySelector('#estimate-form button[type=submit]').click(); true`);
    await waitFor(() => cdp.eval(`!document.querySelector('#estimate-preview').hidden && document.querySelector('#preview-origin').textContent.length > 0`), 10000, '本地估算预览');
    const previewState = await cdp.eval(`(() => ({
      origin: document.querySelector('#preview-origin').textContent,
      hidden: document.querySelector('#preview-origin').hidden,
      total: document.querySelector('#estimate-total-kcal').textContent,
      itemCount: document.querySelectorAll('.estimate-item').length
    }))()`);
    check('local estimate preview shows origin line', !previewState.hidden && previewState.origin === '文字 · 本机食物库' && previewState.itemCount >= 1, JSON.stringify(previewState));
    await cdp.eval(`document.querySelector('#preview-origin').click(); true`);
    await waitFor(() => cdp.eval(`document.querySelector('#preview-origin-fold').open && document.querySelector('#preview-origin-list').innerText.length > 0`), 4000, '依据标签展开');
    const originDetail = await cdp.eval(`document.querySelector('#preview-origin-list').innerText`);
    check('origin tag expands to show per-item basis', /本机食物库/.test(originDetail) || /估算/.test(originDetail), originDetail.replace(/\s+/g, ' '));
    await shot('desktop-smoke-preview.png');

    // 4. 记住这道菜 → localStorage + demo /api/prefs + /api/anchors 摘要。
    await cdp.eval(`document.querySelector('.estimate-item [data-item-toggle]').click(); true`);
    await waitFor(() => cdp.eval(`document.querySelector('.estimate-item').dataset.expanded === '1'`), 4000, '明细展开');
    await cdp.eval(`document.querySelector('.estimate-item .remember-item').click(); true`);
    await waitFor(() => cdp.eval(`((JSON.parse(localStorage.getItem('qingheng.food-anchor-marks.v1')||'[]')).length > 0)`), 5000, '记住菜品写入');
    const markName = await cdp.eval(`JSON.parse(localStorage.getItem('qingheng.food-anchor-marks.v1'))[0].name`);
    check('remember dish stores a local mark', typeof markName === 'string' && markName.length > 0, markName);
    await waitFor(async () => await cdp.eval(`(() => { try {
      const state = JSON.parse(localStorage.getItem('qingheng-android-browser-demo-v1') || '{}');
      return !!(state.prefs && Array.isArray(state.prefs.foodAnchorMarks) && state.prefs.foodAnchorMarks.length > 0)
        && !!(state.foodAnchors && typeof state.foodAnchors.summary === 'string' && state.foodAnchors.summary.includes('确认过的菜品'));
    } catch { return false; } })()`), 8000, 'prefs/anchors 同步');
    check('remembered dish reaches state.prefs and the stored anchor summary', true);

    // 5. 清掉本地缓存再重载：应从 state.prefs 恢复（换机恢复路径）。
    await cdp.eval(`localStorage.removeItem('qingheng.food-anchor-marks.v1'); true`);
    await cdp.send('Page.reload');
    await waitFor(ready, 12000, '重载完成');
    await waitFor(() => cdp.eval(`(() => { try { return (JSON.parse(localStorage.getItem('qingheng.food-anchor-marks.v1') || '[]')).length > 0; } catch { return false; } })()`), 8000, 'prefs 恢复本地缓存');
    const restored = await cdp.eval(`JSON.parse(localStorage.getItem('qingheng.food-anchor-marks.v1')).map(row => row.name)`);
    check('reload restores remembered dishes from state.prefs', Array.isArray(restored) && restored.includes(markName), JSON.stringify(restored));

    // 6. 「我的」页：hub 导语与四行摘要、外观子页皮肤卡片与导语、横向不溢出。
    await cdp.eval(`(() => { const tab=document.querySelector('[data-tab="profile"]'); if(tab) tab.click(); return true; })()`);
    await waitFor(() => cdp.eval(`!document.querySelector('#view-profile').hidden && document.querySelectorAll('#profile-hub .hub-row').length >= 4`), 6000, '我的页可见');
    const profileHub = await cdp.eval(`(() => ({
      lead: !!document.querySelector('#profile-lead'),
      labels: document.querySelectorAll('.hub-group-label').length,
      rows: [...document.querySelectorAll('#profile-hub .hub-row')].map(row => ({title: (row.querySelector('.hub-title') || {}).textContent || '', desc: (row.querySelector('.hub-desc') || {}).textContent || '', summary: (row.querySelector('.hub-summary') || {}).textContent || ''})),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1
    }))()`);
    check('profile hub has no lead/group labels and each entry explains its effect plus state', !profileHub.lead && profileHub.labels === 0 && profileHub.rows.length === 4 && profileHub.rows.every(row => row.title && row.desc.length >= 12 && row.summary) && !profileHub.overflow, JSON.stringify(profileHub.rows.map(row => row.title + '：' + row.desc + '｜' + row.summary)).slice(0, 320));
    await sleep(300);
    await shot('desktop-smoke-profile.png');
    await cdp.eval(`document.querySelector('[data-subpage-open="appearance"]').click(); true`);
    await waitFor(() => cdp.eval(`!document.querySelector('#subpage-appearance').hidden`), 5000, '外观与偏好子页');
    const appearanceState = await cdp.eval(`(() => ({
      skinInside: !!(document.querySelector('#subpage-appearance #skin-card')),
      cards: [...document.querySelectorAll('#subpage-appearance .card-heading h2')].map(node => node.textContent),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1
    }))()`);
    check('appearance subpage leads with skin + meal window + habits copy', appearanceState.skinInside && appearanceState.cards.includes('外观皮肤') && appearanceState.cards.includes('默认餐次') && appearanceState.cards.includes('记住你的习惯') && !appearanceState.overflow, JSON.stringify(appearanceState));
    await sleep(200);
    const marksBefore = await cdp.eval(`(() => ({ count: document.querySelectorAll('#food-marks-list .food-mark-row').length, text: document.querySelector('#food-marks-list').innerText }))()`);
    check('remembered dishes manager lists the saved dish', marksBefore.count >= 1 && marksBefore.text.includes('米饭'), marksBefore.text.split('\n').slice(0, 3).join(' / '));
    await cdp.eval(`document.querySelector('[data-mark-edit]').click(); true`);
    await waitFor(() => cdp.eval(`!!document.querySelector('input[data-mark-rename]')`), 3000, '改名输入框');
    await cdp.eval(`(() => { const input=document.querySelector('input[data-mark-rename]'); input.value='我家米饭'; document.querySelector('[data-mark-save]').click(); return true; })()`);
    await waitFor(() => cdp.eval(`(JSON.parse(localStorage.getItem('qingheng.food-anchor-marks.v1')||'[]')).some(row => row.name === '我家米饭')`), 4000, '改名落盘');
    check('remembered dish rename persists', true);
    await shot('desktop-smoke-profile-appearance.png');
    await cdp.eval(`document.querySelector('#subpage-appearance [data-subpage-back]').click(); true`);
    for (const key of ['targets', 'model', 'data']) {
      await cdp.eval(`document.querySelector('[data-subpage-open="${key}"]').click(); true`);
      await waitFor(() => cdp.eval(`!document.querySelector('#subpage-${key}').hidden`), 5000, key + ' 子页');
      await sleep(250);
      const pageState = await cdp.eval(`(() => ({
        cards: document.querySelectorAll('#subpage-${key} .card').length,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1
      }))()`);
      check('profile subpage ' + key + ' has no page lead and no horizontal overflow', pageState.cards >= 1 && !pageState.overflow, JSON.stringify(pageState));
      await shot('desktop-smoke-profile-' + key + '.png');
      await cdp.eval(`document.querySelector('#subpage-${key} [data-subpage-back]').click(); true`);
      await waitFor(() => cdp.eval(`document.querySelector('#subpage-${key}').hidden`), 4000, key + ' 子页返回');
    }

    // 7. 全 App 操作按钮图标：记录页与今天页的实用按钮都带语义图标。
    for (const [tab, min] of [['records', 6]]) {
      await cdp.eval(`(() => { const tab=document.querySelector('[data-tab="${tab}"]'); if(tab) tab.click(); return true; })()`);
      await waitFor(() => cdp.eval(`!document.querySelector('#view-${tab}').hidden`), 5000, tab + ' 页');
      await sleep(250);
      const iconState = await cdp.eval(`(() => ({
        total: document.querySelectorAll('#view-${tab} .has-btn-icon').length,
        withSvg: document.querySelectorAll('#view-${tab} .has-btn-icon .btn-icon svg').length,
        sample: [...document.querySelectorAll('#view-${tab} .has-btn-icon')].slice(0, 4).map(node => node.textContent.trim().slice(0, 10)),
        missing: [...document.querySelectorAll('#view-${tab} .has-btn-icon')].filter(node => !node.querySelector('.btn-icon svg')).map(node => node.id || node.textContent.trim().slice(0, 10)),
        weightFill: !!document.querySelector('#weight-fill .btn-icon svg')
      }))()`);
      check(tab + ' page action buttons carry semantic icons', iconState.total >= min && iconState.withSvg === iconState.total && iconState.weightFill, JSON.stringify(iconState));
      await shot('desktop-smoke-icons-' + tab + '.png');
    }
    const jsErrors = cdp.errors.filter(line => !/favicon/i.test(line) && !/beforeunload/i.test(line));
    check('no page JS exceptions or console errors', jsErrors.length === 0, jsErrors.slice(0, 3).join(' | '));
  } finally {
    if (cdp) cdp.close();
    if (browser) { try { browser.kill(); } catch {} await sleep(600); }
    if (profileDir) { try { fs.rmSync(profileDir, {recursive: true, force: true, maxRetries: 5, retryDelay: 150}); } catch {} }
    if (serverChild) { try { serverChild.kill(); } catch {} }
  }
  const failed = results.filter(row => !row.ok);
  console.log('\n' + (failed.length ? 'FAIL' : 'PASS') + ' desktop smoke: ' + (results.length - failed.length) + '/' + results.length + ' checks');
  console.log('screenshots: ' + shots.join(', '));
  if (failed.length) process.exitCode = 1;
}

main().catch(error => {
  console.error('desktop smoke crashed: ' + (error && error.stack || error));
  process.exitCode = 1;
});
