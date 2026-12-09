#!/usr/bin/env node
/**
 * One-command sync CLI for antigravity-cn-community/Antigravity-Chinese-Localization
 * Builds lib/community-zh-i18n.js from upstream's official buildDomTranslatorInjection()
 * with zero app.asar modification and safe skip guards for Agy Powertools & companion UI.
 *
 * Usage:
 *   node scripts/sync-community-i18n.mjs                # clone latest from GitHub & build
 *   node scripts/sync-community-i18n.mjs --source <dir> # build from an existing local checkout
 */
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');
const OUT_JS = path.join(PLUGIN_ROOT, 'lib', 'community-zh-i18n.js');
const OUT_META = path.join(PLUGIN_ROOT, 'lib', 'community-zh-i18n.meta.json');
const REPO_URLS = [
  'git@github.com:antigravity-cn-community/Antigravity-Chinese-Localization.git',
  'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization.git'
];

const args = process.argv.slice(2);
let sourceDir = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--source' && args[i + 1]) {
    sourceDir = path.resolve(args[++i]);
  } else if (args[i].startsWith('--source=')) {
    sourceDir = path.resolve(args[i].slice('--source='.length));
  }
}

let tempDir = '';
try {
  if (!sourceDir) {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-cn-i18n-'));
    let cloned = false;
    let lastErr = null;
    for (const url of REPO_URLS) {
      try {
        execFileSync('git', ['clone', '--depth', '1', url, tempDir], { stdio: 'pipe', timeout: 60000 });
        cloned = true;
        break;
      } catch (err) {
        lastErr = err;
        try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch {}
        fs.mkdirSync(tempDir, { recursive: true });
      }
    }
    if (!cloned) {
      throw new Error(`无法拉取上游社区汉化仓库：${lastErr?.message || lastErr}`);
    }
    sourceDir = tempDir;
  }

  const buildInjPath = path.join(sourceDir, 'src', 'build-injection.js');
  assert(fs.existsSync(buildInjPath), `未找到上游 src/build-injection.js: ${buildInjPath}`);

  const req = createRequire(import.meta.url);
  const { buildDomTranslatorInjection, dictionary, coreWords } = req(buildInjPath);
  const pkg = JSON.parse(fs.readFileSync(path.join(sourceDir, 'package.json'), 'utf8'));
  let commitSha = '';
  try {
    commitSha = execFileSync('git', ['-C', sourceDir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {}

  let payload = buildDomTranslatorInjection().replace(/\r\n?/g, '\n');

  // 1. Safe skip guard: protect Agy Powertools native pages/panels & companion UI elements
  const skipAnchor = `    const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;\n    if (!element) return false;`;
  assert(payload.includes(skipAnchor), '上游 dom-translator.js shouldSkipNode 锚点未命中，请检查上游变更');
  const skipGuard = `${skipAnchor}

    // Companion safety guard: skip Agy Powertools own UI & opt-out companion widgets
    if (element.closest && element.closest('[data-agy-management-page], [data-ag-no-i18n="1"], #agy-sc-quota-wrap, #agy-sc-quota-popover, #ag-session-modes, #ag-u-toast, [data-agy-powertools], .agy-powertools-root, [data-agy-pt-ui]')) {
      return true;
    }`;
  payload = payload.replace(skipAnchor, () => skipGuard);

  // 2. Main-world Shadow DOM & History hooks when running via CDP (no Electron preload webFrame)
  const wfAnchor = `    const wf = getElectronWebFrame();\n    if (wf) {`;
  assert(payload.includes(wfAnchor), '上游 dom-translator.js getElectronWebFrame 锚点未命中');
  payload = payload.replace(
    wfAnchor,
    () => `    const wf = getElectronWebFrame();\n    if (!wf) { installMainWorldLifecycleHooks(); }\n    if (wf) {`
  );

  const dictCount = Object.keys(dictionary || {}).length;
  const coreCount = Object.keys(coreWords || {}).length;
  const meta = {
    sourceRepo: 'https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization',
    upstreamVersion: pkg?.version || '',
    upstreamCommit: commitSha,
    dictionaryEntries: dictCount,
    coreWordsEntries: coreCount,
    syncedAt: new Date().toISOString()
  };

  const banner = `/* Generated from antigravity-cn-community/Antigravity-Chinese-Localization (v${meta.upstreamVersion} @ ${meta.upstreamCommit || 'local'}, ${dictCount} entries + ${coreCount} coreWords) */\n`;
  const finalJs = `${banner}(function(){if(typeof window!=='undefined'){window.__agyCommunityI18nMeta=${JSON.stringify(meta)};}})();\n${payload}\n`;

  const tmpOut = path.join(PLUGIN_ROOT, 'lib', `.community-zh-i18n.tmp.${process.pid}.js`);
  fs.writeFileSync(tmpOut, finalJs, 'utf8');
  try {
    execFileSync(process.execPath, ['--check', tmpOut], { stdio: 'inherit' });
    fs.renameSync(tmpOut, OUT_JS);
  } catch (err) {
    try { fs.rmSync(tmpOut, { force: true }); } catch {}
    throw err;
  }
  fs.writeFileSync(OUT_META, JSON.stringify(meta, null, 2) + '\n', 'utf8');

  console.log(JSON.stringify({ ok: true, out: OUT_JS, bytes: Buffer.byteLength(finalJs), ...meta }, null, 2));
} finally {
  if (tempDir) {
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch {}
  }
}
