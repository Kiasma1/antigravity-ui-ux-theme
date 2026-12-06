import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';

export const PLUGIN_NAME = 'agy-bookmarks';

export const MIN_NODE_MAJOR = 22;
export const MIN_NODE_MINOR = 13;

export const INSTALL_ENTRIES = [
  'plugin.json',
  'package.json',
  'LICENSE',
  'README.md',
  'README_EN.md',
  'assets',
  'lib',
  'sidecars',
  'scripts',
  'install.sh',
  'uninstall.sh',
  'install.ps1',
  'uninstall.ps1',
];

const EXCLUDED_NAMES = new Set(['.git', 'node_modules', 'test']);

/**
 * 校验当前或指定 Node.js 版本是否满足 >= 22.13 要求。
 */
export function isSupportedNodeVersion(version = process.versions.node) {
  const parts = String(version || '').split('.').map((n) => Number.parseInt(n, 10));
  const major = parts[0] || 0;
  const minor = parts[1] || 0;
  return major > MIN_NODE_MAJOR || (major === MIN_NODE_MAJOR && minor >= MIN_NODE_MINOR);
}

export function assertSupportedNodeVersion(version = process.versions.node) {
  if (!isSupportedNodeVersion(version)) {
    throw new Error(
      `Agy Bookmarks 需要 Node.js >= ${MIN_NODE_MAJOR}.${MIN_NODE_MINOR}.0，当前版本为 ${version}。`
    );
  }
}

/**
 * 计算插件与数据目录路径。
 */
export function installationPaths({ home } = {}) {
  let targetHome;
  if (home === undefined) {
    targetHome = homedir();
  } else if (typeof home === 'string' && home.trim().length > 0) {
    targetHome = home;
  } else {
    throw new Error('参数 home 必须是非空字符串路径。');
  }

  const resolvedHome = resolve(targetHome);
  const pluginsDir = join(resolvedHome, '.gemini', 'config', 'plugins');
  const installed = join(pluginsDir, PLUGIN_NAME);
  const data = join(resolvedHome, '.gemini', 'antigravity', 'plugin_data', PLUGIN_NAME);
  return {
    home: resolvedHome,
    pluginsDir,
    installed,
    data,
  };
}

function assertSafeTargetPath(targetPath, label) {
  if (basename(targetPath) !== PLUGIN_NAME) {
    throw new Error(`安全校验失败：${label} 路径必须以 ${PLUGIN_NAME} 结尾，实际为 ${targetPath}`);
  }
}

/**
 * 解析目标路径的规范真实路径；若末级或多级目录尚不存在，
 * 则解析最深已存在祖先目录的 realpath 并拼接剩余子路径。
 */
function canonicalPath(targetPath, ops) {
  const abs = resolve(targetPath);
  const suffixParts = [];
  let current = abs;

  while (!ops.existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) {
      return abs;
    }
    suffixParts.unshift(basename(current));
    current = parent;
  }

  const realBase = ops.realpathSync(current);
  return suffixParts.length > 0 ? join(realBase, ...suffixParts) : realBase;
}

function isSubOrSamePath(parentPath, childPath) {
  const a = process.platform === 'win32' ? parentPath.toLowerCase() : parentPath;
  const b = process.platform === 'win32' ? childPath.toLowerCase() : childPath;
  const rel = relative(a, b);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function assertNotSelfOrNestedInstall(sourcePath, installedPath, ops) {
  const realSource = canonicalPath(sourcePath, ops);
  const realInstalled = canonicalPath(installedPath, ops);
  if (isSubOrSamePath(realSource, realInstalled) || isSubOrSamePath(realInstalled, realSource)) {
    throw new Error(
      `安全校验失败：禁止将源码目录直接安装到自身或其父/子目录（source=${realSource}, installed=${realInstalled}），以避免覆盖清理 .git 与开发文件。`
    );
  }
}

function readJsonFile(filePath, ops) {
  if (!ops.existsSync(filePath)) {
    throw new Error(`缺少必需文件：${filePath}`);
  }
  const raw = ops.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`无法解析 JSON 文件 ${filePath}：${err.message}`);
  }
}

function shouldCopyPath(srcPath) {
  const name = basename(srcPath);
  if (EXCLUDED_NAMES.has(name)) {
    return false;
  }
  if (name.endsWith('.tmp')) {
    return false;
  }
  return true;
}

/**
 * 将插件源码原子安装到目标目录，覆盖更新时 100% 保留用户书签数据。
 * 若替换步骤失败，自动清理残缺目标并回滚恢复旧安装。
 */
export function installPlugin({ source, home, _ops } = {}) {
  if (typeof source !== 'string' || source.trim().length === 0) {
    throw new Error('installPlugin 需要提供有效的 source 目录路径。');
  }

  const ops = {
    existsSync: fs.existsSync,
    mkdirSync: fs.mkdirSync,
    cpSync: fs.cpSync,
    renameSync: fs.renameSync,
    rmSync: fs.rmSync,
    readFileSync: fs.readFileSync,
    realpathSync: fs.realpathSync,
    ..._ops,
  };

  const resolvedSource = resolve(source);
  const pluginJson = readJsonFile(join(resolvedSource, 'plugin.json'), ops);
  const packageJson = readJsonFile(join(resolvedSource, 'package.json'), ops);
  const version = String(pluginJson.version || packageJson.version || '').trim();
  if (!version) {
    throw new Error('plugin.json 与 package.json 中均未找到有效的 version 字段。');
  }

  const paths = installationPaths({ home });
  assertSafeTargetPath(paths.installed, 'installed');
  assertNotSelfOrNestedInstall(resolvedSource, paths.installed, ops);

  ops.mkdirSync(paths.pluginsDir, { recursive: true });

  const staging = `${paths.installed}.staging.${process.pid}.${randomUUID()}`;
  let backup = `${paths.installed}.old.${process.pid}`;
  if (ops.existsSync(backup)) {
    backup = `${backup}.${randomUUID()}`;
  }

  let replacedExisting = false;

  // 第 1 步：完整拷贝到同级 staging 目录（跳过 .git / node_modules / test / *.tmp）
  try {
    ops.mkdirSync(staging, { recursive: true });
    for (const entry of INSTALL_ENTRIES) {
      const srcEntry = join(resolvedSource, entry);
      if (!ops.existsSync(srcEntry)) {
        continue;
      }
      if (!shouldCopyPath(srcEntry)) {
        continue;
      }
      const destEntry = join(staging, entry);
      ops.cpSync(srcEntry, destEntry, {
        recursive: true,
        filter: (src) => shouldCopyPath(src),
      });
    }
  } catch (err) {
    ops.rmSync(staging, { recursive: true, force: true });
    throw err;
  }

  // 第 2 步：若已有旧安装，先移至 backup
  if (ops.existsSync(paths.installed)) {
    try {
      ops.renameSync(paths.installed, backup);
      replacedExisting = true;
    } catch (err) {
      ops.rmSync(staging, { recursive: true, force: true });
      throw err;
    }
  }

  // 第 3 步：将 staging 原子替换为 installed；失败时无条件清理残缺并回滚 backup
  try {
    ops.renameSync(staging, paths.installed);
  } catch (err) {
    try {
      ops.rmSync(paths.installed, { recursive: true, force: true });
    } catch {
      // 忽略清理残缺目录的二次错误，优先尝试恢复旧版本
    }
    if (replacedExisting && ops.existsSync(backup)) {
      ops.renameSync(backup, paths.installed);
    }
    ops.rmSync(staging, { recursive: true, force: true });
    throw err;
  }

  // 第 4 步：仅在第 3 步完全成功后删除 backup，绝不触碰 data 目录
  if (replacedExisting) {
    ops.rmSync(backup, { recursive: true, force: true });
  }

  return {
    version,
    installed: paths.installed,
    data: paths.data,
    replacedExisting,
  };
}

/**
 * 卸载插件；默认保留用户书签数据（keepData = true），仅当 keepData === false 时才清理 data 目录。
 */
export function uninstallPlugin({ home, keepData = true } = {}) {
  const paths = installationPaths({ home });
  assertSafeTargetPath(paths.installed, 'installed');
  assertSafeTargetPath(paths.data, 'data');

  let removedPlugin = false;
  let removedData = false;

  if (fs.existsSync(paths.installed)) {
    fs.rmSync(paths.installed, { recursive: true, force: true });
    removedPlugin = true;
  }

  if (keepData === false && fs.existsSync(paths.data)) {
    fs.rmSync(paths.data, { recursive: true, force: true });
    removedData = true;
  }

  return {
    removedPlugin,
    removedData,
    installed: paths.installed,
    data: paths.data,
  };
}
