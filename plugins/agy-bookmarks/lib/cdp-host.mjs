import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { devToolsPortFile } from './paths.mjs';

const DEFAULT_INJECT_SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'inject-client.js');
const BINDING_NAME = '__agyBookmarksHost';
const MAX_PAYLOAD_BYTES = 262144;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const HUB_PATH_RE = /^\/(?:c\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}|customizations|automations|powertools)?(?:\/|$)/;
const DEVTOOLS_TITLE_RE = /^DevTools\b/i;

/**
 * 判断 CDP target 是否为本地 loopback HTTPS 页面。
 */
export function isLoopbackHttpsPage(target) {
  if (!target || target.type !== 'page' || typeof target.url !== 'string') return false;
  if (DEVTOOLS_TITLE_RE.test(String(target.title || ''))) return false;
  try {
    const parsed = new URL(target.url);
    return parsed.protocol === 'https:' && LOOPBACK_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * 判断 CDP target 是否为 Antigravity 桌面主窗口（排除 DevTools / iframe / background_page）。
 */
export function isHubTarget(target) {
  if (!isLoopbackHttpsPage(target)) return false;
  try {
    const parsed = new URL(target.url);
    if (HUB_PATH_RE.test(parsed.pathname)) return true;
    const title = String(target.title || '');
    return title.includes('Antigravity');
  } catch {
    return false;
  }
}

/**
 * 使用 Node 22 原生 WebSocket 连接 CDP 端点。
 */
export function connectCdp(wsUrl, { timeoutMs = 4000 } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const pending = new Map();
    const listeners = new Set();
    let seq = 0;
    let settled = false;

    const connectTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { socket.close(); } catch {}
      reject(new Error('CDP connection timeout'));
    }, timeoutMs);

    const rejectAllPending = reason => {
      for (const entry of pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(reason));
      }
      pending.clear();
    };

    socket.addEventListener('error', () => {
      if (!settled) {
        settled = true;
        clearTimeout(connectTimer);
        reject(new Error('CDP connection error'));
      }
    });

    socket.addEventListener('close', () => {
      rejectAllPending('CDP connection closed');
    });

    socket.addEventListener('message', event => {
      let message;
      try {
        message = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
      } catch {
        return;
      }
      if (message && message.id !== undefined && pending.has(message.id)) {
        const entry = pending.get(message.id);
        clearTimeout(entry.timer);
        pending.delete(message.id);
        if (message.error) {
          entry.reject(new Error(message.error.message || 'CDP command failed'));
        } else {
          entry.resolve(message.result);
        }
        return;
      }
      for (const listener of listeners) {
        try {
          listener(message);
        } catch {
          // 防止事件监听器异常中断消息分发
        }
      }
    });

    socket.addEventListener('open', () => {
      if (settled) return;
      settled = true;
      clearTimeout(connectTimer);
      resolve({
        socket,
        onEvent(fn) {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        send(method, params = {}, sendOptions = {}) {
          if (socket.readyState !== WebSocket.OPEN) {
            return Promise.reject(new Error('CDP socket is not open'));
          }
          const callTimeout =
            sendOptions.timeoutMs ??
            (method === 'Runtime.evaluate' ? Math.max(timeoutMs, 15000) : Math.max(timeoutMs, 5000));
          return new Promise((res, rej) => {
            const id = ++seq;
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new Error(`CDP timeout: ${method}`));
            }, callTimeout);
            pending.set(id, { resolve: res, reject: rej, timer });
            try {
              socket.send(JSON.stringify({ id, method, params }));
            } catch (err) {
              clearTimeout(timer);
              pending.delete(id);
              rej(err);
            }
          });
        },
        close() {
          rejectAllPending('CDP connection closed');
          try { socket.close(); } catch {}
        }
      });
    });
  });
}

function buildInjectSource({ origin, version, rawScript }) {
  const bootstrap = JSON.stringify({ version, origin });
  return `(function(){
if(location.origin!==${JSON.stringify(origin)}||window!==window.top)return;
if(globalThis.__agyBookmarks?.version===${JSON.stringify(version)}&&globalThis.__agyBookmarks?.status?.healthy!==false)return;
if(globalThis.__agyBookmarksBootPending)return;
globalThis.__agyBookmarksBootPending=true;
try{
  globalThis.__AGY_BOOKMARKS_BOOTSTRAP__=${bootstrap};
  try{globalThis.__agyBookmarks?.dispose?.();}catch{}
  delete globalThis.__agyBookmarksError;
${rawScript}
}catch(err){
  globalThis.__agyBookmarksError=err&&err.message?String(err.message):String(err);
}finally{
  delete globalThis.__agyBookmarksBootPending;
}
})();`;
}

function parseDebugPort(portFilePath) {
  const content = readFileSync(portFilePath, 'utf8');
  const firstLine = content.split(/\r?\n/)[0]?.trim() || '';
  const port = Number.parseInt(firstLine, 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('Invalid DevToolsActivePort content');
  }
  return port;
}

function closeClientSafely(client) {
  try {
    if (typeof client.close === 'function') {
      client.close();
    } else {
      client.socket?.close?.();
    }
  } catch {}
}

/**
 * 启动 CDP 宿主桥接器，自动发现、注入、鉴权并保活 Antigravity 窗口。
 */
export function startCdpHost({
  store,
  version = '0.1.0',
  portFile,
  injectScriptPath = DEFAULT_INJECT_SCRIPT,
  onStatus = () => {},
  connect = connectCdp,
  fetchImpl = fetch,
  pollIntervalMs = 3500
} = {}) {
  if (!store) {
    throw new Error('startCdpHost requires a store instance');
  }

  const activePortFile = devToolsPortFile({ portFile });
  const clients = new Map();
  let stopped = false;
  let polling = false;
  let debugPortFound = false;
  let lastError = '';
  let lastStatus = '';

  const reportStatus = message => {
    if (message !== lastStatus) {
      lastStatus = message;
      try { onStatus(message); } catch {}
    }
  };

  const readWrappedSource = origin => {
    const rawScript = readFileSync(injectScriptPath, 'utf8');
    return buildInjectSource({ origin, version, rawScript });
  };

  const dispatchRpc = async (method, params) => {
    const p = params && typeof params === 'object' ? params : {};
    switch (method) {
      case 'init':
        return {
          version,
          bookmarks: store.list(),
          settings: store.getSettings()
        };
      case 'bookmarks.list':
        return {
          bookmarks: store.list(p)
        };
      case 'bookmarks.upsert': {
        const bookmark = store.upsert(p);
        return {
          bookmark,
          bookmarks: store.list()
        };
      }
      case 'bookmarks.update': {
        const patch = p.patch && typeof p.patch === 'object' ? p.patch : p;
        const bookmark = store.update(p.id, patch);
        return {
          bookmark,
          bookmarks: store.list()
        };
      }
      case 'bookmarks.remove': {
        const removed = store.remove(p.id);
        return {
          removed,
          id: p.id,
          bookmarks: store.list()
        };
      }
      case 'bookmarks.exportMarkdown':
        return {
          markdown: store.exportMarkdown(p)
        };
      case 'settings.get':
        return {
          settings: store.getSettings()
        };
      case 'settings.set': {
        const patch = p.settings && typeof p.settings === 'object' ? p.settings : p;
        return {
          settings: store.setSettings(patch)
        };
      }
      case 'ping':
        return { ok: true, version };
      default:
        throw new Error(`Unknown RPC method: ${method}`);
    }
  };

  const attach = async target => {
    const client = await connect(target.webSocketDebuggerUrl);
    if (stopped) {
      closeClientSafely(client);
      return;
    }

    const origin = new URL(target.url).origin;
    const validContexts = new Set();
    let mainFrame = '';

    client.targetId = target.id;
    client.origin = origin;
    client.endpoint = target.webSocketDebuggerUrl;
    client.url = target.url;
    client.title = String(target.title || '');
    client.scriptId = '';

    clients.set(target.id, client);

    const onSocketClose = () => {
      if (clients.get(target.id) === client) {
        clients.delete(target.id);
      }
    };
    if (typeof client.socket?.addEventListener === 'function') {
      client.socket.addEventListener('close', onSocketClose);
    }

    client.onEvent(async event => {
      if (!event || typeof event !== 'object') return;

      if (event.method === 'Runtime.executionContextCreated') {
        const ctx = event.params?.context;
        if (
          ctx &&
          ctx.origin === origin &&
          ctx.auxData?.isDefault === true &&
          mainFrame &&
          ctx.auxData?.frameId === mainFrame
        ) {
          validContexts.add(ctx.id);
        }
        return;
      }

      if (event.method === 'Runtime.executionContextDestroyed') {
        validContexts.delete(event.params?.executionContextId);
        return;
      }

      if (event.method === 'Runtime.executionContextsCleared') {
        validContexts.clear();
        return;
      }

      if (event.method !== 'Runtime.bindingCalled') return;
      if (event.params?.name !== BINDING_NAME) return;
      if (!validContexts.has(event.params?.executionContextId)) return;

      const payload = event.params?.payload;
      if (
        typeof payload !== 'string' ||
        payload.length > MAX_PAYLOAD_BYTES ||
        Buffer.byteLength(payload, 'utf8') > MAX_PAYLOAD_BYTES
      ) {
        return;
      }

      let req;
      try {
        req = JSON.parse(payload);
      } catch {
        return;
      }
      if (!req || typeof req !== 'object') return;
      const validId =
        Number.isInteger(req.id) ||
        (typeof req.id === 'string' && req.id.length > 0 && req.id.length <= 64);
      if (!validId || typeof req.method !== 'string') return;

      let ok = true;
      let replyPayload;
      try {
        replyPayload = await dispatchRpc(req.method, req.params);
      } catch (err) {
        ok = false;
        replyPayload = { message: err?.message || String(err) };
      }

      if (stopped || clients.get(target.id) !== client) return;
      try {
        await client.send('Runtime.evaluate', {
          expression: `globalThis.__agyBookmarksOnReply?.(${JSON.stringify(req.id)},${JSON.stringify(ok)},${JSON.stringify(replyPayload)})`,
          contextId: event.params.executionContextId
        });
      } catch {
        // 窗口已导航或关闭，忽略回包失败
      }
    });

    try {
      await client.send('Page.enable');
      const frameTree = await client.send('Page.getFrameTree');
      mainFrame = frameTree?.frameTree?.frame?.id || '';

      await client.send('Runtime.enable');
      await client.send('Runtime.addBinding', { name: BINDING_NAME });

      const source = readWrappedSource(origin);
      const installed = await client.send('Page.addScriptToEvaluateOnNewDocument', { source });
      client.scriptId = installed?.identifier || '';

      const evalRes = await client.send('Runtime.evaluate', { expression: source });
      if (evalRes?.exceptionDetails) {
        throw new Error(evalRes.exceptionDetails.text || 'Inject script evaluation failed');
      }
      reportStatus(`attached:${target.id}`);
    } catch (error) {
      if (clients.get(target.id) === client) {
        clients.delete(target.id);
      }
      closeClientSafely(client);
      throw error;
    }
  };

  const poll = async () => {
    if (stopped || polling) return;
    polling = true;
    try {
      let port;
      try {
        port = parseDebugPort(activePortFile);
      } catch (err) {
        debugPortFound = false;
        lastError = err?.message || 'DevToolsActivePort not found';
        reportStatus('waiting-debug-port');
        return;
      }

      const res = await fetchImpl(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(4000)
      });
      if (!res || res.ok === false) {
        throw new Error(`CDP list request failed (${res?.status ?? 'unknown'})`);
      }
      const targets = await res.json();
      if (!Array.isArray(targets)) {
        throw new Error('Invalid CDP targets payload');
      }

      debugPortFound = true;
      lastError = '';

      const hubs = targets.filter(
        t =>
          isHubTarget(t) ||
          (isLoopbackHttpsPage(t) && clients.get(t.id)?.origin === new URL(t.url).origin)
      );

      for (const target of hubs) {
        if (stopped) break;
        let client = clients.get(target.id);
        try {
          const targetOrigin = new URL(target.url).origin;
          if (client && (client.origin !== targetOrigin || client.endpoint !== target.webSocketDebuggerUrl)) {
            closeClientSafely(client);
            clients.delete(target.id);
            client = null;
          }
          if (!client) {
            await attach(target);
          } else {
            client.title = String(target.title || client.title || '');
            client.url = target.url || client.url;
            const checkRes = await client.send('Runtime.evaluate', {
              expression: `location.origin===${JSON.stringify(client.origin)}&&(!globalThis.__agyBookmarks||globalThis.__agyBookmarks.version!==${JSON.stringify(version)}||globalThis.__agyBookmarks.status?.healthy===false)&&!globalThis.__agyBookmarksBootPending&&document.readyState!=='loading'`,
              returnByValue: true
            });
            if (checkRes?.result?.value === true) {
              const source = readWrappedSource(client.origin);
              const reinject = await client.send('Runtime.evaluate', { expression: source });
              if (reinject?.exceptionDetails) {
                throw new Error(reinject.exceptionDetails.text || 'Reinject failed');
              }
              reportStatus(`reinjected:${target.id}`);
            }
          }
        } catch (err) {
          lastError = err?.message || String(err);
          const stale = clients.get(target.id);
          if (stale) {
            closeClientSafely(stale);
            clients.delete(target.id);
          }
        }
      }

      const activeIds = new Set(hubs.map(t => t.id));
      for (const [id, client] of clients) {
        if (!activeIds.has(id)) {
          closeClientSafely(client);
          clients.delete(id);
        }
      }

      if (hubs.length === 0) {
        reportStatus('waiting-window');
      }
    } catch (err) {
      lastError = err?.message || String(err);
      if (clients.size === 0) {
        debugPortFound = false;
      }
      reportStatus('waiting-debug-port');
    } finally {
      polling = false;
    }
  };

  const timer = pollIntervalMs > 0 ? setInterval(() => { void poll(); }, pollIntervalMs) : null;
  const initialPoll = poll();

  const stop = async () => {
    stopped = true;
    if (timer) clearInterval(timer);
    const snapshot = [...clients.values()];
    clients.clear();
    await Promise.all(
      snapshot.map(async client => {
        try {
          if (client.scriptId) {
            await client.send('Page.removeScriptToEvaluateOnNewDocument', {
              identifier: client.scriptId
            });
          }
        } catch {}
        try {
          await client.send('Runtime.evaluate', {
            expression: 'globalThis.__agyBookmarks?.dispose?.()'
          });
        } catch {}
        closeClientSafely(client);
      })
    );
  };

  const broadcast = async (event, payload) => {
    const expr = `globalThis.__agyBookmarksOnEvent?.(${JSON.stringify(event)},${JSON.stringify(payload)})`;
    await Promise.all(
      [...clients.values()].map(client =>
        client.send('Runtime.evaluate', { expression: expr }).catch(() => {})
      )
    );
  };

  const health = async () => {
    await initialPoll;
    const windows = [];
    let anyHealthy = false;
    let activeConversationId = '';
    let activeConversationTitle = '';

    for (const client of clients.values()) {
      try {
        const res = await client.send('Runtime.evaluate', {
          expression: `({version:globalThis.__agyBookmarks?.version||'',healthy:Boolean(globalThis.__agyBookmarks?.status?.healthy),conversationId:globalThis.__agyBookmarks?.status?.conversationId||'',conversationTitle:globalThis.__agyBookmarks?.status?.conversationTitle||document.title||'',focused:typeof document!=='undefined'&&typeof document.hasFocus==='function'?Boolean(document.hasFocus()):false,error:globalThis.__agyBookmarksError||''})`,
          returnByValue: true
        });
        const v = res?.result?.value || {};
        const winHealthy = v.version === version && v.healthy === true;
        if (winHealthy) anyHealthy = true;
        const convId = String(v.conversationId || '');
        const convTitle = String(v.conversationTitle || client.title || '');
        if (convId && (!activeConversationId || v.focused)) {
          activeConversationId = convId;
          activeConversationTitle = convTitle;
        }
        windows.push({
          targetId: client.targetId,
          origin: client.origin,
          healthy: winHealthy,
          version: String(v.version || ''),
          conversationId: convId,
          conversationTitle: convTitle,
          error: String(v.error || '')
        });
      } catch (err) {
        windows.push({
          targetId: client.targetId,
          origin: client.origin,
          healthy: false,
          version: '',
          conversationId: '',
          conversationTitle: client.title || '',
          error: err?.message || String(err)
        });
      }
    }

    return {
      connected: clients.size > 0,
      healthy: anyHealthy,
      windowCount: clients.size,
      activeConversationId,
      activeConversationTitle,
      portFile: activePortFile,
      debugPortFound,
      lastError,
      windows
    };
  };

  const orderClientsForRouting = async (preferredConversationId = '') => {
    const snapshot = [...clients.values()];
    if (snapshot.length <= 1) return snapshot;

    const probed = await Promise.all(
      snapshot.map(async (client, index) => {
        let conversationId = '';
        let hasFocus = false;
        try {
          const res = await client.send('Runtime.evaluate', {
            expression: `({conversationId:globalThis.__agyBookmarks?.status?.conversationId||'',hasFocus:typeof document!=='undefined'&&typeof document.hasFocus==='function'?Boolean(document.hasFocus()):false})`,
            returnByValue: true
          });
          const v = res?.result?.value;
          if (v && typeof v === 'object') {
            conversationId = String(v.conversationId || '');
            hasFocus = Boolean(v.hasFocus);
          }
        } catch {}

        const matchesConversation = Boolean(
          preferredConversationId && conversationId === preferredConversationId
        );
        let priority = 2;
        if (matchesConversation) {
          priority = hasFocus ? 0 : 1;
        } else if (hasFocus) {
          priority = 2;
        } else {
          priority = 3;
        }
        return { client, index, priority };
      })
    );

    probed.sort((a, b) => a.priority - b.priority || a.index - b.index);
    return probed.map(entry => entry.client);
  };

  const jumpToBookmark = async bookmark => {
    if (clients.size === 0) {
      return { ok: false, error: 'No connected Antigravity window' };
    }
    const ordered = await orderClientsForRouting(
      typeof bookmark?.conversationId === 'string' ? bookmark.conversationId : ''
    );
    let lastErr = 'Failed to jump to bookmark';
    for (const client of ordered) {
      try {
        const res = await client.send('Runtime.evaluate', {
          expression: `globalThis.__agyBookmarks?.jumpToBookmark?.(${JSON.stringify(bookmark)})`,
          awaitPromise: true,
          returnByValue: true
        });
        if (res?.exceptionDetails) {
          lastErr =
            res.exceptionDetails.exception?.description ||
            res.exceptionDetails.text ||
            lastErr;
          continue;
        }
        const value = res?.result?.value;
        if (value && typeof value === 'object') {
          if (value.ok === true) return value;
          if (value.error || value.reason) lastErr = String(value.error || value.reason);
        } else if (value === true) {
          return { ok: true };
        }
      } catch (err) {
        lastErr = err?.message || String(err);
      }
    }
    return { ok: false, error: lastErr };
  };

  const insertQuote = async text => {
    if (clients.size === 0) {
      return { ok: false, error: 'No connected Antigravity window' };
    }
    const ordered = await orderClientsForRouting('');
    let lastErr = 'Failed to insert quote';
    for (const client of ordered) {
      try {
        const res = await client.send('Runtime.evaluate', {
          expression: `globalThis.__agyBookmarks?.insertQuote?.(${JSON.stringify(String(text ?? ''))})`,
          awaitPromise: true,
          returnByValue: true
        });
        if (res?.exceptionDetails) {
          lastErr =
            res.exceptionDetails.exception?.description ||
            res.exceptionDetails.text ||
            lastErr;
          continue;
        }
        const value = res?.result?.value;
        if (value && typeof value === 'object') {
          if (value.ok === true) return value;
          if (value.error || value.reason) lastErr = String(value.error || value.reason);
        } else if (value === true) {
          return { ok: true };
        }
      } catch (err) {
        lastErr = err?.message || String(err);
      }
    }
    return { ok: false, error: lastErr };
  };

  const getActiveConversation = async () => {
    let fallback = { conversationId: '', conversationTitle: '' };
    for (const client of clients.values()) {
      try {
        const res = await client.send('Runtime.evaluate', {
          expression: `({conversationId:globalThis.__agyBookmarks?.status?.conversationId||'',conversationTitle:globalThis.__agyBookmarks?.status?.conversationTitle||document.title||'',focused:typeof document!=='undefined'&&typeof document.hasFocus==='function'?Boolean(document.hasFocus()):false})`,
          returnByValue: true
        });
        const v = res?.result?.value;
        if (!v || typeof v !== 'object') continue;
        const conv = {
          conversationId: String(v.conversationId || ''),
          conversationTitle: String(v.conversationTitle || client.title || '')
        };
        if (conv.conversationId && v.focused) return conv;
        if (conv.conversationId && !fallback.conversationId) fallback = conv;
        else if (!fallback.conversationTitle && conv.conversationTitle) fallback = conv;
      } catch {}
    }
    return fallback;
  };

  return {
    stop,
    check: poll,
    health,
    broadcast,
    jumpToBookmark,
    insertQuote,
    getActiveConversation,
    ready: initialPoll
  };
}
