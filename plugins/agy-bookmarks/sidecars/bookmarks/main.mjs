import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { manualLaunchCommand, pluginDataDir } from '../../lib/paths.mjs';
import { createBookmarkStore } from '../../lib/store.mjs';
import { startCdpHost } from '../../lib/cdp-host.mjs';
import { startWebUi } from '../../lib/web-ui.mjs';

function resolveVersion() {
  if (process.env.AGY_BOOKMARKS_VERSION) {
    return process.env.AGY_BOOKMARKS_VERSION;
  }
  try {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    if (pkg?.version) return String(pkg.version);
  } catch {}
  return '0.1.0';
}

/**
 * 启动 agy-bookmarks Sidecar 服务（存储 + CDP 宿主桥接 + Web UI）。
 */
export async function startBookmarksSidecar({
  dataDir = pluginDataDir(),
  version = resolveVersion(),
  portFile,
  onStatus = msg => console.error(`[agy-bookmarks] ${msg}`)
} = {}) {
  const store = createBookmarkStore(dataDir);
  const host = startCdpHost({
    store,
    version,
    portFile,
    onStatus
  });

  const unsubscribe = store.onChange(() => {
    void host.broadcast('bookmarks.changed', {
      bookmarks: store.list(),
      settings: store.getSettings()
    });
  });

  let webUiHandle = null;
  try {
    webUiHandle = await startWebUi({
      store,
      host,
      version,
      dataDir,
      manualCommand: manualLaunchCommand()
    });
  } catch (error) {
    console.error(`[agy-bookmarks] Web UI startup failed: ${error?.message || error}`);
  }

  const closeWebUi = async () => {
    if (!webUiHandle) return;
    if (typeof webUiHandle === 'function') {
      await webUiHandle();
    } else if (typeof webUiHandle.close === 'function') {
      await webUiHandle.close();
    }
  };

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    unsubscribe();
    await host.stop();
    await closeWebUi();
  };

  return {
    store,
    host,
    webUi: webUiHandle,
    shutdown
  };
}

const isDirectRun = (() => {
  if (!process.argv[1]) return false;
  const normalize = p => {
    let resolved = p;
    try { resolved = realpathSync(p); } catch {}
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  };
  return normalize(fileURLToPath(import.meta.url)) === normalize(process.argv[1]);
})();

if (isDirectRun) {
  const app = await startBookmarksSidecar();
  const handleSignal = async () => {
    try {
      await app.shutdown();
    } finally {
      process.exit(0);
    }
  };
  process.on('SIGINT', handleSignal);
  process.on('SIGTERM', handleSignal);
}
