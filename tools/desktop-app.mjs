#!/usr/bin/env node
/**
 * 轻衡电脑本地版：只读托管 app/src/main/assets，用独立的 Chrome/Edge 应用窗口打开。
 *
 * - 只监听 127.0.0.1；数据留在本机独立浏览器配置目录（默认 .browser-profile/，已被 .gitignore 排除）。
 * - 不复制、不改写前端资产；只在返回 index.html 时注入「电脑本地版」标记。
 * - 无第三方依赖。用法：node tools/desktop-app.mjs [--no-open]
 *   可选环境变量：QINGHENG_DESKTOP_PORT（默认 17888）、QINGHENG_DESKTOP_PROFILE、QINGHENG_BROWSER。
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'app', 'src', 'main', 'assets');
const HOST = '127.0.0.1';
const PORT = Number(process.env.QINGHENG_DESKTOP_PORT || 17888);
const PROFILE_DIR = process.env.QINGHENG_DESKTOP_PROFILE
  ? path.resolve(process.env.QINGHENG_DESKTOP_PROFILE)
  : path.join(ROOT, '.browser-profile');
const NO_OPEN = process.argv.includes('--no-open');
const APP_MARKER = 'qingheng-desktop-local-v1';
const APP_URL = `http://${HOST}:${PORT}/index.html`;
const PING_PATH = '/__qingheng_desktop_ping';
const DESKTOP_FLAG_PATH = '/__qingheng_desktop.js';

if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) {
  console.error('QINGHENG_DESKTOP_PORT 必须是 1024–65535 的整数。');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function send(res, status, body, type = 'text/plain; charset=utf-8', headOnly = false) {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
  res.writeHead(status, {
    'content-type': type,
    'content-length': bytes.length,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer'
  });
  res.end(headOnly ? undefined : bytes);
}

function serve(req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      send(res, 405, 'Method Not Allowed');
      return;
    }
    const headOnly = req.method === 'HEAD';
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    if (url.pathname === PING_PATH) {
      send(res, 200, JSON.stringify({ app: APP_MARKER, version: 1 }), 'application/json; charset=utf-8', headOnly);
      return;
    }
    if (url.pathname === DESKTOP_FLAG_PATH) {
      send(res, 200, 'window.__QINGHENG_DESKTOP__=true;\n', 'text/javascript; charset=utf-8', headOnly);
      return;
    }
    let rel;
    try {
      rel = decodeURIComponent(url.pathname);
    } catch {
      send(res, 400, 'Bad Request');
      return;
    }
    rel = rel.replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(ASSETS, rel);
    if (file !== ASSETS && !file.startsWith(ASSETS + path.sep)) {
      send(res, 403, 'Forbidden');
      return;
    }
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      send(res, 404, 'Not Found');
      return;
    }
    if (!stat.isFile()) {
      send(res, 404, 'Not Found');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    let data = fs.readFileSync(file);
    if (rel === 'index.html') {
      const html = data.toString('utf8');
      const marked = html.replace('<head>', `<head>\n  <script src="${DESKTOP_FLAG_PATH}"></script>`);
      if (!marked.includes(DESKTOP_FLAG_PATH)) {
        send(res, 500, 'index.html 缺少 <head>，无法注入电脑本地版标记');
        return;
      }
      data = Buffer.from(marked, 'utf8');
    }
    send(res, 200, data, MIME[ext] || 'application/octet-stream', headOnly);
  } catch (error) {
    console.error('本地服务请求失败：' + (error && error.message ? error.message : error));
    try {
      send(res, 500, 'Internal Server Error');
    } catch {}
  }
}

function findBrowser() {
  const explicit = process.env.QINGHENG_BROWSER;
  if (explicit && fs.existsSync(explicit)) return explicit;
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    local && path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    local && path.join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
  ].filter(Boolean);
  return candidates.find(file => fs.existsSync(file)) || null;
}

function openWindow() {
  if (NO_OPEN) {
    console.log('已跳过自动打开浏览器（--no-open）：' + APP_URL);
    return;
  }
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const exe = findBrowser();
  if (!exe) {
    console.log('未找到 Chrome / Edge，用系统默认浏览器打开：' + APP_URL);
    const fallback = spawn(process.env.ComSpec || 'cmd.exe', ['/c', 'start', '', APP_URL], { detached: true, stdio: 'ignore' });
    fallback.on('error', () => console.log('无法自动打开浏览器，请手动访问上面的地址。'));
    fallback.unref();
    return;
  }
  const child = spawn(exe, [
    `--app=${APP_URL}`,
    `--user-data-dir=${PROFILE_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=Translate',
    '--disable-crash-reporter',
    '--disable-breakpad',
    '--window-size=460,920'
  ], { detached: true, stdio: 'ignore' });
  child.on('error', error => console.log('无法启动浏览器窗口：' + error.message + '；请手动打开 ' + APP_URL));
  child.unref();
}

async function alreadyRunning() {
  try {
    const response = await fetch(`http://${HOST}:${PORT}${PING_PATH}`, { signal: AbortSignal.timeout(1500) });
    if (!response.ok) return false;
    const data = await response.json();
    return data && data.app === APP_MARKER;
  } catch {
    return false;
  }
}

const server = http.createServer(serve);
server.on('error', async error => {
  if (error && error.code === 'EADDRINUSE') {
    if (await alreadyRunning()) {
      console.log('轻衡电脑版已在运行，正在打开窗口…');
      openWindow();
      setTimeout(() => process.exit(0), 400);
      return;
    }
    console.error(`端口 ${PORT} 已被其他程序占用。可设置环境变量 QINGHENG_DESKTOP_PORT 换端口（数据按端口分开保存）。`);
  } else {
    console.error('本地服务启动失败：' + (error && error.message ? error.message : error));
  }
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  if (!fs.existsSync(path.join(ASSETS, 'index.html'))) {
    console.error('缺少 app/src/main/assets/index.html，无法启动。');
    process.exit(1);
  }
  console.log('');
  console.log('  轻衡电脑版 · 本机服务已启动');
  console.log('  地址：' + APP_URL);
  console.log('  数据：只保存在这台电脑的 ' + PROFILE_DIR);
  console.log('  请保留此窗口（可最小化）；关闭它只会停止本地服务，不会删除记录。');
  console.log('  说明：饮食/训练/身体/习惯记录、本地估算与趋势可用；AI 问答、拍照识读、提醒推送与手机同步不在电脑本地版内。');
  console.log('');
  openWindow();
});
