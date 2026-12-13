#!/usr/bin/env node
/**
 * antigravity-ui-ux-theme (v7.1.0) · Zero-Theme Sidecar Companion + Add-Model Installer
 * Installs agy-powertools-mods-sidebar-companion into ~/.gemini/config/plugins/,
 * enables it in ~/.gemini/config/config.json, and by default also installs/updates
 * vahapogut/antigravity-add-model with Chinese Settings UI compatibility.
 *
 * Flags:
 *   --dry-run                Preview planned actions without writing files
 *   --no-powertools-preset   Skip updating Agy Powertools settings
 *   --no-add-model           Skip installing/updating vahapogut/antigravity-add-model
 *   --with-auto-zh-title     Install title_zh_tool.py & enable auto-zh-title Stop hook in hooks.json
 *   --with-global-rules      Install rules/GEMINI.md & rules/AGENTS.md (backs up existing files to .bak)
 *   --all                    Enable both --with-auto-zh-title and --with-global-rules
 *   --sync-i18n              Refresh community-zh-i18n.js from upstream GitHub after install
 *   --uninstall              Disable/remove sidebar companion & restore/remove add-model (use --no-add-model to keep add-model)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { patchCustomPreloadFile } from './addons/add-model/patch-zh-ui.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLUGIN_ID = 'agy-powertools-mods-sidebar-companion';
const SRC_PLUGIN = path.join(__dirname, 'plugins', PLUGIN_ID);
const PRESET_PATH = path.join(__dirname, 'presets', 'agy-powertools-settings.json');
const SRC_TITLE_PY = path.join(__dirname, 'addons', 'auto-zh-title', 'title_zh_tool.py');
const SRC_GEMINI_MD = path.join(__dirname, 'rules', 'GEMINI.md');
const SRC_AGENTS_MD = path.join(__dirname, 'rules', 'AGENTS.md');

const HOME_DIR = os.homedir();
const GEMINI_ROOT = path.join(HOME_DIR, '.gemini');
const CONFIG_ROOT = path.join(GEMINI_ROOT, 'config');
const PLUGINS_ROOT = path.join(CONFIG_ROOT, 'plugins');
const DST_PLUGIN = path.join(PLUGINS_ROOT, PLUGIN_ID);
const CONFIG_JSON = path.join(CONFIG_ROOT, 'config.json');
const HOOKS_JSON = path.join(CONFIG_ROOT, 'hooks.json');
const DST_TITLE_PY = path.join(GEMINI_ROOT, 'antigravity', 'scripts', 'title_zh_tool.py');
const DST_GEMINI_MD = path.join(GEMINI_ROOT, 'GEMINI.md');
const DST_AGENTS_MD = path.join(HOME_DIR, 'AGENTS.md');
const POWERTOOLS_SETTINGS_MOD = path.join(PLUGINS_ROOT, 'agy-powertools', 'lib', 'settings.mjs');
const ADD_MODEL_REPO = 'https://github.com/vahapogut/antigravity-add-model.git';
const ADD_MODEL_DIR = path.join(GEMINI_ROOT, 'antigravity', 'addons', 'antigravity-add-model');

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const uninstall = args.has('--uninstall');
const applyPreset = !args.has('--no-powertools-preset');
const withAddModel = !args.has('--no-add-model');
const withAutoZhTitle = args.has('--with-auto-zh-title') || args.has('--all');
const withGlobalRules = args.has('--with-global-rules') || args.has('--all');
const syncI18n = args.has('--sync-i18n');

function log(tag, msg) {
  console.log(`[${tag}] ${msg}`);
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

function detectPythonExecutable() {
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  for (const cmd of candidates) {
    try {
      const out = execFileSync(cmd, ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (out) return out;
    } catch {}
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

function updatePluginConfig(enabled) {
  const cfg = readJsonSafe(CONFIG_JSON, {});
  cfg.plugins = cfg.plugins && typeof cfg.plugins === 'object' ? cfg.plugins : {};
  if (enabled) {
    cfg.plugins[PLUGIN_ID] = { ...(cfg.plugins[PLUGIN_ID] || {}), enabled: true };
  } else {
    delete cfg.plugins[PLUGIN_ID];
  }
  if (dryRun) {
    log('dry-run', `Would ${enabled ? 'enable' : 'remove'} ${PLUGIN_ID} in ${CONFIG_JSON}`);
    return;
  }
  if (fs.existsSync(CONFIG_JSON)) {
    fs.copyFileSync(CONFIG_JSON, `${CONFIG_JSON}.bak`);
  }
  writeJsonAtomic(CONFIG_JSON, cfg);
  log('ok', `${enabled ? 'Enabled' : 'Removed'} ${PLUGIN_ID} in ${CONFIG_JSON}`);
}

function installAutoZhTitle() {
  if (!fs.existsSync(SRC_TITLE_PY)) {
    throw new Error(`Missing source script: ${SRC_TITLE_PY}`);
  }
  const pyExe = detectPythonExecutable();
  const cmdStr = `${pyExe.includes(' ') ? `"${pyExe}"` : pyExe} ${DST_TITLE_PY.includes(' ') ? `"${DST_TITLE_PY}"` : DST_TITLE_PY} --hook-stop`;
  const hooks = readJsonSafe(HOOKS_JSON, {});
  hooks['auto-zh-title'] = {
    enabled: true,
    Stop: [{ type: 'command', command: cmdStr, timeout: 10 }]
  };
  if (dryRun) {
    log('dry-run', `Would copy ${SRC_TITLE_PY} -> ${DST_TITLE_PY}`);
    log('dry-run', `Would register auto-zh-title Stop hook in ${HOOKS_JSON} (${cmdStr})`);
    return;
  }
  fs.mkdirSync(path.dirname(DST_TITLE_PY), { recursive: true });
  fs.copyFileSync(SRC_TITLE_PY, DST_TITLE_PY);
  if (fs.existsSync(HOOKS_JSON)) {
    fs.copyFileSync(HOOKS_JSON, `${HOOKS_JSON}.bak`);
  }
  writeJsonAtomic(HOOKS_JSON, hooks);
  log('ok', `Installed title_zh_tool.py -> ${DST_TITLE_PY}`);
  log('ok', `Registered auto-zh-title Stop hook in ${HOOKS_JSON}`);
}

function installGlobalRules() {
  const pairs = [
    [SRC_GEMINI_MD, DST_GEMINI_MD],
    [SRC_AGENTS_MD, DST_AGENTS_MD]
  ];
  for (const [src, dst] of pairs) {
    if (!fs.existsSync(src)) throw new Error(`Missing rule template: ${src}`);
    if (dryRun) {
      log('dry-run', `Would copy ${src} -> ${dst}${fs.existsSync(dst) ? ' (backing up existing to .bak)' : ''}`);
      continue;
    }
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (fs.existsSync(dst)) {
      fs.copyFileSync(dst, `${dst}.bak`);
    }
    fs.copyFileSync(src, dst);
    log('ok', `Installed ${path.basename(dst)} -> ${dst}`);
  }
}

async function applyPowertoolsPreset() {
  if (!fs.existsSync(PRESET_PATH)) return;
  if (!fs.existsSync(POWERTOOLS_SETTINGS_MOD)) {
    log('skip', 'WhiteBr1ck/agy-powertools not detected; install it first to apply the recommended preset.');
    return;
  }
  const preset = readJsonSafe(PRESET_PATH, null);
  if (!preset) return;
  if (dryRun) {
    log('dry-run', `Would apply ${Object.keys(preset).length} settings from ${PRESET_PATH} via agy-powertools settings store`);
    return;
  }
  const mod = await import(pathToFileURL(POWERTOOLS_SETTINGS_MOD).href);
  if (typeof mod?.createSettingsStore !== 'function') {
    log('warn', 'agy-powertools settings.mjs missing createSettingsStore(); skipped preset.');
    return;
  }
  const store = mod.createSettingsStore();
  store.set(preset);
  log('ok', 'Applied zero-theme Agy Powertools preset (customCssEnabled=false, localizeHostUi=false, language=zh-CN)');
}

function assertAddModelNodeVersion() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 12)) {
    throw new Error(
      `antigravity-add-model requires Node.js >= 22.12.0 (current: ${process.versions.node}). Upgrade Node or re-run with --no-add-model.`,
    );
  }
}

function runNpm(npmArgs, cwd) {
  if (process.platform === 'win32') {
    execFileSync('cmd.exe', ['/d', '/s', '/c', 'npm', ...npmArgs], { cwd, stdio: 'inherit' });
  } else {
    execFileSync('npm', npmArgs, { cwd, stdio: 'inherit' });
  }
}

function isAntigravityRunning() {
  try {
    if (process.platform === 'win32') {
      const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq Antigravity.exe', '/NH'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      return /antigravity\.exe/i.test(out);
    }
    execFileSync('pgrep', ['-f', 'Antigravity\\.app/Contents/MacOS/Antigravity|antigravity/resources/app\\.asar'], {
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

function needsNpmInstall(repoDir) {
  const lockfile = path.join(repoDir, 'package-lock.json');
  const installedLock = path.join(repoDir, 'node_modules', '.package-lock.json');
  if (!fs.existsSync(path.join(repoDir, 'node_modules'))) return true;
  if (!fs.existsSync(lockfile) || !fs.existsSync(installedLock)) return true;
  return fs.statSync(lockfile).mtimeMs > fs.statSync(installedLock).mtimeMs;
}

function writeWindowsDeployHelper(repoDir, { restore = false } = {}) {
  if (process.platform !== 'win32') return null;
  const name = restore ? 'restore-add-model.cmd' : 'apply-add-model.cmd';
  const helperPath = path.join(repoDir, name);
  const flag = restore ? ' --restore' : '';
  const nodeDir = path.dirname(process.execPath);
  const content = [
    '@echo off',
    'setlocal',
    `set "PATH=${nodeDir};%PATH%"`,
    `cd /d "${repoDir}"`,
    `node scripts\\deploy.mjs${flag}`,
    'echo.',
    'if "%ERRORLEVEL%"=="0" (',
    restore
      ? '  echo Restored original Antigravity app.asar. You can now reopen Antigravity.'
      : '  echo Patch installed. You can now reopen Antigravity manually.',
    ') else (',
    '  echo Command failed. Make sure Antigravity is completely closed and retry.',
    ')',
    'pause',
    '',
  ].join('\r\n');
  fs.writeFileSync(helperPath, content, 'utf8');
  return helperPath;
}

function installAddModel() {
  if (dryRun) {
    const exists = fs.existsSync(path.join(ADD_MODEL_DIR, '.git'));
    log('dry-run', exists ? `Would update ${ADD_MODEL_DIR} from ${ADD_MODEL_REPO}` : `Would clone ${ADD_MODEL_REPO} -> ${ADD_MODEL_DIR}`);
    log('dry-run', `Would apply Chinese Settings UI compatibility patch to ${path.join(ADD_MODEL_DIR, 'src', 'customPreload.ts')}`);
    log('dry-run', 'Would install dependencies (if needed), run npm run build, and run scripts/deploy.mjs --check');
    log('dry-run', isAntigravityRunning()
      ? 'Antigravity is running: would print deploy command instead of modifying app.asar'
      : 'Would run node scripts/deploy.mjs to patch app.asar');
    return { pendingManualDeploy: false };
  }

  assertAddModelNodeVersion();
  const gitDir = path.join(ADD_MODEL_DIR, '.git');
  if (fs.existsSync(gitDir)) {
    try {
      execFileSync('git', ['-C', ADD_MODEL_DIR, 'fetch', '--depth', '1', 'origin'], { stdio: 'inherit' });
      execFileSync('git', ['-C', ADD_MODEL_DIR, 'reset', '--hard', 'FETCH_HEAD'], { stdio: 'inherit' });
      log('ok', `Updated antigravity-add-model -> ${ADD_MODEL_DIR}`);
    } catch {
      log('warn', `Failed to fetch upstream updates for ${ADD_MODEL_DIR}; continuing with local checkout.`);
    }
  } else {
    fs.mkdirSync(path.dirname(ADD_MODEL_DIR), { recursive: true });
    try {
      execFileSync('git', ['clone', '--depth', '1', ADD_MODEL_REPO, ADD_MODEL_DIR], { stdio: 'inherit' });
      log('ok', `Cloned antigravity-add-model -> ${ADD_MODEL_DIR}`);
    } catch (err) {
      throw new Error(
        `Failed to clone ${ADD_MODEL_REPO}. Clone it manually into ${ADD_MODEL_DIR} and re-run, or pass --no-add-model. (${err?.message || err})`,
      );
    }
  }

  const preloadPath = path.join(ADD_MODEL_DIR, 'src', 'customPreload.ts');
  const patchRes = patchCustomPreloadFile(preloadPath);
  log('ok', patchRes.changed ? 'Applied Chinese Settings UI patch to src/customPreload.ts' : 'Chinese Settings UI patch already present');

  if (needsNpmInstall(ADD_MODEL_DIR)) {
    const hasLock = fs.existsSync(path.join(ADD_MODEL_DIR, 'package-lock.json'));
    runNpm([hasLock ? 'ci' : 'install', '--ignore-scripts'], ADD_MODEL_DIR);
  }
  runNpm(['run', 'build'], ADD_MODEL_DIR);

  const deployScript = path.join(ADD_MODEL_DIR, 'scripts', 'deploy.mjs');
  execFileSync(process.execPath, [deployScript, '--check'], { cwd: ADD_MODEL_DIR, stdio: 'inherit' });

  if (isAntigravityRunning()) {
    const helperPath = writeWindowsDeployHelper(ADD_MODEL_DIR, { restore: false });
    log('action-required', 'Antigravity is currently running; antigravity-add-model is patched & built, but app.asar was not modified yet.');
    log('action-required', `Close Antigravity completely, then run: node "${deployScript}"`);
    if (helperPath) {
      log('action-required', `Or double-click on Windows: ${helperPath}`);
    }
    return { pendingManualDeploy: true };
  }

  execFileSync(process.execPath, [deployScript], { cwd: ADD_MODEL_DIR, stdio: 'inherit' });
  log('ok', 'Deployed antigravity-add-model desktop patch (with Chinese Settings UI support)');
  return { pendingManualDeploy: false };
}

function uninstallAddModel() {
  if (!fs.existsSync(ADD_MODEL_DIR)) {
    log('skip', `${ADD_MODEL_DIR} already absent`);
    return;
  }
  const deployScript = path.join(ADD_MODEL_DIR, 'scripts', 'deploy.mjs');
  if (dryRun) {
    log('dry-run', `Would restore app.asar via ${deployScript} --restore and remove ${ADD_MODEL_DIR}`);
    return;
  }
  if (fs.existsSync(deployScript)) {
    if (isAntigravityRunning()) {
      const helperPath = writeWindowsDeployHelper(ADD_MODEL_DIR, { restore: true });
      log('action-required', 'Antigravity is running; close it completely, then restore app.asar before deleting add-model:');
      log('action-required', `node "${deployScript}" --restore`);
      if (helperPath) {
        log('action-required', `Or double-click on Windows: ${helperPath}`);
      }
      return;
    }
    try {
      execFileSync(process.execPath, [deployScript, '--restore'], { cwd: ADD_MODEL_DIR, stdio: 'inherit' });
    } catch {
      log('warn', 'antigravity-add-model --restore exited non-zero (app.asar may already be unpatched); continuing cleanup.');
    }
  }
  fs.rmSync(ADD_MODEL_DIR, { recursive: true, force: true });
  log('ok', `Removed ${ADD_MODEL_DIR}`);
}

async function main() {
  if (uninstall) {
    updatePluginConfig(false);
    if (dryRun) {
      log('dry-run', `Would remove ${DST_PLUGIN}`);
    } else if (fs.existsSync(DST_PLUGIN)) {
      fs.rmSync(DST_PLUGIN, { recursive: true, force: true });
      log('ok', `Removed ${DST_PLUGIN}`);
    } else {
      log('skip', `${DST_PLUGIN} already absent`);
    }
    if (withAutoZhTitle && fs.existsSync(HOOKS_JSON)) {
      const hooks = readJsonSafe(HOOKS_JSON, {});
      if ('auto-zh-title' in hooks) {
        delete hooks['auto-zh-title'];
        if (dryRun) {
          log('dry-run', `Would remove auto-zh-title from ${HOOKS_JSON}`);
        } else {
          fs.copyFileSync(HOOKS_JSON, `${HOOKS_JSON}.bak`);
          writeJsonAtomic(HOOKS_JSON, hooks);
          log('ok', `Removed auto-zh-title from ${HOOKS_JSON}`);
        }
      }
    }
    if (withAddModel) {
      uninstallAddModel();
    }
    log('done', 'Uninstall complete. Restart Antigravity to unload the sidecar.');
    return;
  }

  if (!fs.existsSync(SRC_PLUGIN)) {
    throw new Error(`Missing source plugin directory: ${SRC_PLUGIN}`);
  }

  if (dryRun) {
    log('dry-run', `Would copy ${SRC_PLUGIN} -> ${DST_PLUGIN}`);
  } else {
    fs.mkdirSync(PLUGINS_ROOT, { recursive: true });
    fs.cpSync(SRC_PLUGIN, DST_PLUGIN, { recursive: true, force: true });
    log('ok', `Installed ${PLUGIN_ID} -> ${DST_PLUGIN}`);
  }

  updatePluginConfig(true);

  if (applyPreset) {
    await applyPowertoolsPreset();
  }

  if (withAutoZhTitle) {
    installAutoZhTitle();
  }

  if (withGlobalRules) {
    installGlobalRules();
  }

  if (syncI18n) {
    const syncScript = path.join(DST_PLUGIN, 'scripts', 'sync-community-i18n.mjs');
    if (dryRun) {
      log('dry-run', `Would run ${process.execPath} ${syncScript}`);
    } else {
      execFileSync(process.execPath, [syncScript], { stdio: 'inherit' });
    }
  }

  let addModelStatus = { pendingManualDeploy: false };
  if (withAddModel) {
    addModelStatus = installAddModel();
  }

  log(
    'done',
    dryRun
      ? 'Dry-run passed.'
      : addModelStatus.pendingManualDeploy
        ? 'Sidecar installed and add-model built. Close Antigravity completely and run the deploy command above to finish patching app.asar.'
        : 'Install complete! Restart Antigravity (or wait ~2s if sidecar is already running).',
  );
}

main().catch((err) => {
  console.error('[error]', err?.message || err);
  process.exit(1);
});
