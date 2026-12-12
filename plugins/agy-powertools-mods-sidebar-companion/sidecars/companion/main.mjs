/**
 * agy-powertools-mods-sidebar-companion · Native Antigravity Sidecar Host
 * Zero-theme companion plugin: attaches to Antigravity's loopback CDP port,
 * injects the Bell (Recent/Unread) view + Ponytail/ADHD mode pills, and
 * pushes live read-only SQLite session mode updates.
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSessionModesReader } from '../../lib/session-modes.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..', '..');
const CLIENT_BUNDLE_PATH = path.join(PLUGIN_ROOT, 'lib', 'client-bundle.js');
const COMMUNITY_I18N_PATH = path.join(PLUGIN_ROOT, 'lib', 'community-zh-i18n.js');
const VERSION = process.env.AGY_SIDEBAR_COMPANION_VERSION || '1.4.0';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const DEVTOOLS_TITLE_RE = /^DevTools\b/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveDevToolsPortFile() {
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'Antigravity', 'DevToolsActivePort');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort');
  }
  const cfg = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(cfg, 'Antigravity', 'DevToolsActivePort');
}

function readCdpPort() {
  try {
    const file = resolveDevToolsPortFile();
    if (!fs.existsSync(file)) return 0;
    const port = Number(fs.readFileSync(file, 'utf8').trim().split(/\r?\n/)[0]);
    return Number.isInteger(port) && port > 0 && port < 65536 ? port : 0;
  } catch {
    return 0;
  }
}

function fetchJson(port, urlPath, timeoutMs = 2500) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: urlPath, timeout: timeoutMs }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('HTTP timeout'));
    });
  });
}

function isHubTarget(target) {
  if (!target || target.type !== 'page' || typeof target.url !== 'string' || !target.webSocketDebuggerUrl) {
    return false;
  }
  if (DEVTOOLS_TITLE_RE.test(String(target.title || ''))) return false;
  try {
    const u = new URL(target.url);
    return (u.protocol === 'https:' || u.protocol === 'http:') && LOOPBACK_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function connectCdp(wsUrl, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const pending = new Map();
    const listeners = new Set();
    let seq = 0;
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { ws.close(); } catch {}
      reject(new Error('CDP connect timeout'));
    }, timeoutMs);

    ws.addEventListener('error', () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error('CDP socket error'));
      }
    });

    ws.addEventListener('close', () => {
      for (const entry of pending.values()) {
        clearTimeout(entry.t);
        entry.rej(new Error('CDP closed'));
      }
      pending.clear();
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
      } catch {
        return;
      }
      if (msg && msg.id !== undefined && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        clearTimeout(entry.t);
        pending.delete(msg.id);
        if (msg.error) entry.rej(new Error(msg.error.message || 'CDP error'));
        else entry.res(msg.result);
        return;
      }
      for (const fn of listeners) {
        try { fn(msg); } catch {}
      }
    });

    ws.addEventListener('open', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        ws,
        onEvent(fn) {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        send(method, params = {}) {
          if (ws.readyState !== WebSocket.OPEN) return Promise.reject(new Error('CDP closed'));
          return new Promise((res, rej) => {
            const id = ++seq;
            const t = setTimeout(() => {
              pending.delete(id);
              rej(new Error(`CDP timeout: ${method}`));
            }, 8000);
            pending.set(id, { res, rej, t });
            try {
              ws.send(JSON.stringify({ id, method, params }));
            } catch (err) {
              clearTimeout(t);
              pending.delete(id);
              rej(err);
            }
          });
        },
        close() {
          try { ws.close(); } catch {}
        }
      });
    });
  });
}

function loadClientBundle() {
  const raw = fs.readFileSync(CLIENT_BUNDLE_PATH, 'utf8');
  return `(function(){try{if(window.top!==window)return;window.__AGY_SC_VERSION__=${JSON.stringify(VERSION)};\n${raw}\n}catch(e){console.error('[sidebar-companion]',e);}})();`;
}

function loadCommunityI18n() {
  try {
    if (!fs.existsSync(COMMUNITY_I18N_PATH)) return '';
    const raw = fs.readFileSync(COMMUNITY_I18N_PATH, 'utf8');
    return `(function(){try{if(window.top!==window)return;\n${raw}\n}catch(e){console.error('[sidebar-companion:i18n]',e);}})();`;
  } catch {
    return '';
  }
}

function getFileMtime(p) {
  try {
    return fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0;
  } catch {
    return 0;
  }
}

const modesReader = createSessionModesReader();
const attached = new Map(); // targetId -> { conn, lastCid, lastSig, evalScriptId, i18nScriptId }
let bundleSource = loadClientBundle();
let lastBundleMtime = getFileMtime(CLIENT_BUNDLE_PATH);
let i18nSource = loadCommunityI18n();
let lastI18nMtime = getFileMtime(COMMUNITY_I18N_PATH);
let activeCdpPort = 0;

function refreshScriptsIfChanged() {
  let bundleChanged = false;
  let i18nChanged = false;
  const bm = getFileMtime(CLIENT_BUNDLE_PATH);
  if (bm && bm !== lastBundleMtime) {
    bundleSource = loadClientBundle();
    lastBundleMtime = bm;
    bundleChanged = true;
  }
  const im = getFileMtime(COMMUNITY_I18N_PATH);
  if (im !== lastI18nMtime) {
    i18nSource = loadCommunityI18n();
    lastI18nMtime = im;
    i18nChanged = true;
  }
  return { bundleChanged, i18nChanged };
}

async function pushSessionModes(state, cid, force = false) {
  const cleanCid = String(cid || '').trim().toLowerCase();
  if (!UUID_RE.test(cleanCid)) return;
  state.lastCid = cleanCid;
  const res = modesReader.getSessionModes(cleanCid);
  if (!res || (!force && res.sig === state.lastSig)) return;
  try {
    await state.conn.send('Runtime.evaluate', {
      expression: `(() => {
        window.__ag_session_modes_by_cid = window.__ag_session_modes_by_cid || {};
        window.__ag_session_modes_by_cid[${JSON.stringify(cleanCid)}] = ${JSON.stringify(res.modes)};
        if (typeof window.__ag_set_session_modes === 'function') {
          window.__ag_set_session_modes(${JSON.stringify(cleanCid)}, ${JSON.stringify(res.modes)});
        }
      })()`,
      returnByValue: false
    });
    state.lastSig = res.sig;
  } catch {}
}

async function attachTarget(target) {
  if (attached.has(target.id)) return;
  const placeholder = { connecting: true };
  attached.set(target.id, placeholder);
  try {
    const conn = await connectCdp(target.webSocketDebuggerUrl);
    const state = { id: target.id, url: target.url, conn, lastCid: '', lastSig: '', evalScriptId: null, i18nScriptId: null, bundleMtime: lastBundleMtime, i18nMtime: lastI18nMtime };
    attached.set(target.id, state);

    conn.ws.addEventListener('close', () => {
      if (attached.get(target.id) === state) attached.delete(target.id);
    });

    await conn.send('Runtime.enable');
    await conn.send('Page.enable');
    await conn.send('Runtime.addBinding', { name: '__agRequestSessionModes' });

    conn.onEvent((msg) => {
      if (msg.method === 'Runtime.bindingCalled' && msg.params?.name === '__agRequestSessionModes') {
        const reqCid = String(msg.params.payload || '').trim().toLowerCase();
        if (UUID_RE.test(reqCid)) {
          void pushSessionModes(state, reqCid, true);
        }
      }
    });

    const addRes = await conn.send('Page.addScriptToEvaluateOnNewDocument', { source: bundleSource });
    state.evalScriptId = addRes?.identifier || null;
    await conn.send('Runtime.evaluate', { expression: bundleSource, returnByValue: false });
    if (i18nSource) {
      const i18nRes = await conn.send('Page.addScriptToEvaluateOnNewDocument', { source: i18nSource });
      state.i18nScriptId = i18nRes?.identifier || null;
      await conn.send('Runtime.evaluate', { expression: i18nSource, returnByValue: false });
    }
  } catch {
    if (attached.get(target.id) === placeholder) attached.delete(target.id);
  }
}

let scanning = false;
async function tick() {
  if (scanning) return;
  scanning = true;
  try {
    const { bundleChanged, i18nChanged } = refreshScriptsIfChanged();
    const port = readCdpPort();
    activeCdpPort = port;
    if (!port) return;

    let targets = [];
    try {
      targets = await fetchJson(port, '/json');
    } catch {
      return;
    }

    const hubTargets = Array.isArray(targets) ? targets.filter(isHubTarget) : [];
    const liveIds = new Set(hubTargets.map((t) => t.id));
    for (const [id, st] of attached.entries()) {
      if (!liveIds.has(id)) {
        try { st.conn?.close(); } catch {}
        attached.delete(id);
      }
    }

    for (const t of hubTargets) {
      const existing = attached.get(t.id);
      if (!existing) {
        await attachTarget(t);
      } else if (existing.conn && existing.conn.ws.readyState === WebSocket.OPEN) {
        if (bundleChanged || existing.bundleMtime !== lastBundleMtime) {
          try {
            if (existing.evalScriptId) {
              await existing.conn.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: existing.evalScriptId });
            }
            const addRes = await existing.conn.send('Page.addScriptToEvaluateOnNewDocument', { source: bundleSource });
            existing.evalScriptId = addRes?.identifier || null;
            await existing.conn.send('Runtime.evaluate', { expression: bundleSource, returnByValue: false });
            existing.bundleMtime = lastBundleMtime;
          } catch {}
        }
        if (i18nChanged || existing.i18nMtime !== lastI18nMtime) {
          try {
            if (existing.i18nScriptId) {
              await existing.conn.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: existing.i18nScriptId });
              existing.i18nScriptId = null;
            }
            if (i18nSource) {
              const i18nRes = await existing.conn.send('Page.addScriptToEvaluateOnNewDocument', { source: i18nSource });
              existing.i18nScriptId = i18nRes?.identifier || null;
              await existing.conn.send('Runtime.evaluate', { expression: i18nSource, returnByValue: false });
            }
            existing.i18nMtime = lastI18nMtime;
          } catch {}
        }
        if (existing.lastCid) {
          await pushSessionModes(existing, existing.lastCid, false);
        }
      }
    }
  } finally {
    scanning = false;
  }
}

// Lightweight Sidecar Web UI server for Antigravity sidecar health check & status display
let webServer = null;
const webPort = Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || 0);
if (Number.isInteger(webPort) && webPort > 0) {
  webServer = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${webPort}`);
    if (reqUrl.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, version: VERSION, cdpPort: activeCdpPort, targets: attached.size, convDir: modesReader.conversationsDir }));
      return;
    }
    const statusText = activeCdpPort
      ? `CDP 已连接 (127.0.0.1:${activeCdpPort}) · 已挂载 ${attached.size} 个主窗口`
      : '等待 Antigravity 调试端口 (--remote-debugging-port=0)';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
      body{margin:0;padding:16px;font:13px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:inherit;background:transparent}
      h2{margin:0 0 8px;font-size:15px}
      .card{border:1px solid rgba(128,128,128,.25);border-radius:10px;padding:12px 14px;margin-top:10px}
      ul{margin:6px 0 0;padding-left:18px}
      code{font-family:Consolas,monospace;font-size:12px}
    </style></head><body>
      <h2>Sidebar Bell &amp; Mode Pills v${VERSION}</h2>
      <div>${statusText}</div>
      <div class="card"><strong>已启用的零主题 UX 伴生模块（完全保留原生外观）：</strong><ul>
        <li>方案 A「信号灯塔」三态视觉：进行中翡翠青四点追逐 · 待处理暖橙竖条与雷达波 · 未读静态钴蓝大圆点（窗口隐藏自动暂停）</li>
        <li>右侧「支线提问（Side Question）」三处零轮询联动：右侧支线标签页 · 右上角开关红/青/蓝点 · 左侧父对话行胶囊</li>
        <li>侧边栏铃铛视图（<code>wysxxx/antigravity-sidebar-enhance</code>）：<code>进行中 → 全库未读置顶（手动标未读优先）→ 已读 15 条</code> + 悬停一键 <code>✓</code> 已读（无角标）</li>
        <li>左下角模式胶囊：实时只读 SQLite 展示 <code>Ponytail</code>（含 <code>·U/·L</code>）与 <code>ADHD</code> 状态，点击循环填入切换指令</li>
      </ul></div>
    </body></html>`);
  });
  webServer.listen(webPort, '127.0.0.1');
}

void tick();
const pollTimer = setInterval(() => void tick(), 2000);

function shutdown() {
  clearInterval(pollTimer);
  for (const st of attached.values()) {
    try { st.conn?.close(); } catch {}
  }
  attached.clear();
  try { webServer?.close(); } catch {}
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
