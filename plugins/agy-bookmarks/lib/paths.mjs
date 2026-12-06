import { homedir } from 'node:os';
import { join, posix, win32 } from 'node:path';

/**
 * 解析 Antigravity 桌面客户端的用户数据目录。
 * 优先级：env.ANTIGRAVITY_USER_DATA_DIR > 平台默认路径。
 */
export function antigravityUserDataDir({
  platform = process.platform,
  env = process.env,
  home = homedir()
} = {}) {
  const override = env?.ANTIGRAVITY_USER_DATA_DIR;
  if (typeof override === 'string' && override.trim()) {
    return override.trim();
  }
  const pathLib = platform === 'win32' ? win32 : posix;
  if (platform === 'darwin') {
    return pathLib.join(home, 'Library', 'Application Support', 'Antigravity');
  }
  if (platform === 'win32') {
    const appData = env?.APPDATA || pathLib.join(home, 'AppData', 'Roaming');
    return pathLib.join(appData, 'Antigravity');
  }
  const xdgConfig = env?.XDG_CONFIG_HOME || pathLib.join(home, '.config');
  return pathLib.join(xdgConfig, 'Antigravity');
}

/**
 * 解析 DevToolsActivePort 文件路径。
 * 优先级：options.portFile > ANTIGRAVITY_CDP_PORT_FILE > AGY_BROWSER_ACTIVE_PORT_FILE > 用户数据目录默认文件。
 */
export function devToolsPortFile(options = {}) {
  const env = options.env || process.env;
  const explicit =
    options.portFile ||
    env?.ANTIGRAVITY_CDP_PORT_FILE ||
    env?.AGY_BROWSER_ACTIVE_PORT_FILE;
  if (typeof explicit === 'string' && explicit.trim()) {
    return explicit.trim();
  }
  const platform = options.platform || process.platform;
  const pathLib = platform === 'win32' ? win32 : posix;
  return pathLib.join(antigravityUserDataDir(options), 'DevToolsActivePort');
}

/**
 * 返回 agy-bookmarks 插件的持久化数据目录。
 */
export function pluginDataDir(home = homedir()) {
  return join(home, '.gemini', 'antigravity', 'plugin_data', 'agy-bookmarks');
}

/**
 * 返回各平台带远程调试端口启动 Antigravity 的手动命令。
 */
export function manualLaunchCommand({ platform = process.platform } = {}) {
  if (platform === 'darwin') {
    return 'open -a Antigravity --args --remote-debugging-port=0';
  }
  if (platform === 'win32') {
    return '"%LOCALAPPDATA%\\Programs\\Antigravity\\Antigravity.exe" --remote-debugging-port=0';
  }
  return 'antigravity --remote-debugging-port=0';
}
