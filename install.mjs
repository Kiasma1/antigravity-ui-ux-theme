#!/usr/bin/env node
/**
 * antigravity-ui-ux-theme (v7.0.0) · Zero-Theme Sidecar Companion Installer
 * Installs agy-powertools-mods-sidebar-companion into ~/.gemini/config/plugins/,
 * enables it in ~/.gemini/config/config.json, and optionally applies the sanitized
 * Agy Powertools zero-theme preset via Powertools' own settings store.
 *
 * Flags:
 *   --dry-run                Preview planned actions without writing files
 *   --no-powertools-preset   Skip updating Agy Powertools settings
 *   --sync-i18n              Refresh community-zh-i18n.js from upstream GitHub after install
 *   --uninstall              Disable and remove agy-powertools-mods-sidebar-companion
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLUGIN_ID = 'agy-powertools-mods-sidebar-companion';
const SRC_PLUGIN = path.join(__dirname, 'plugins', PLUGIN_ID);
const PRESET_PATH = path.join(__dirname, 'presets', 'agy-powertools-settings.json');

const CONFIG_ROOT = path.join(os.homedir(), '.gemini', 'config');
const PLUGINS_ROOT = path.join(CONFIG_ROOT, 'plugins');
const DST_PLUGIN = path.join(PLUGINS_ROOT, PLUGIN_ID);
const CONFIG_JSON = path.join(CONFIG_ROOT, 'config.json');
const POWERTOOLS_SETTINGS_MOD = path.join(PLUGINS_ROOT, 'agy-powertools', 'lib', 'settings.mjs');

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const uninstall = args.has('--uninstall');
const applyPreset = !args.has('--no-powertools-preset');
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

  if (syncI18n) {
    const syncScript = path.join(DST_PLUGIN, 'scripts', 'sync-community-i18n.mjs');
    if (dryRun) {
      log('dry-run', `Would run ${process.execPath} ${syncScript}`);
    } else {
      execFileSync(process.execPath, [syncScript], { stdio: 'inherit' });
    }
  }

  log('done', dryRun ? 'Dry-run passed.' : 'Install complete! Restart Antigravity (or wait ~2s if sidecar is already running).');
}

main().catch((err) => {
  console.error('[error]', err?.message || err);
  process.exit(1);
});
