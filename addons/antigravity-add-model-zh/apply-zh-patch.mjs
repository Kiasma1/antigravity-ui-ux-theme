#!/usr/bin/env node
/**
 * apply-zh-patch.mjs
 *
 * Clones or updates upstream vahapogut/antigravity-add-model (Apache-2.0),
 * applies the Chinese i18n DOM compatibility patch (zh-i18n-compat.patch)
 * so Custom Models / Add Model renders cleanly under Chinese Antigravity UI,
 * and builds the dist bundle.
 *
 * Usage:
 *   node apply-zh-patch.mjs [--dir <workdir>] [--skip-build] [--deploy] [--resources <path>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPSTREAM_REPO = 'https://github.com/vahapogut/antigravity-add-model.git';
const PATCH_FILE = path.join(__dirname, 'zh-i18n-compat.patch');

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const getArg = (name, fallback) => {
  const idx = args.indexOf(name);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
};

if (hasFlag('-h') || hasFlag('--help')) {
  console.log(`Usage: node apply-zh-patch.mjs [options]

Options:
  --dir <path>        Target directory for upstream antigravity-add-model repo
                      (default: ./.upstream-antigravity-add-model)
  --skip-build        Apply patch only; skip npm install & build
  --deploy            Run upstream scripts/deploy.mjs after build (close Antigravity first!)
  --resources <path>  Optional Antigravity resources path forwarded to deploy.mjs
  --check             Run upstream deploy.mjs --check only
`);
  process.exit(0);
}

function run(cmd, cmdArgs, opts = {}) {
  const useShell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd);
  const res = spawnSync(cmd, cmdArgs, {
    stdio: 'inherit',
    shell: useShell,
    ...opts
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd} ${cmdArgs.join(' ')}`);
  }
}

function runQuiet(cmd, cmdArgs, opts = {}) {
  return spawnSync(cmd, cmdArgs, { encoding: 'utf8', ...opts });
}

if (!fs.existsSync(PATCH_FILE)) {
  console.error(`[ERROR] Missing patch file: ${PATCH_FILE}`);
  process.exit(1);
}

const workDir = path.resolve(getArg('--dir', path.join(process.cwd(), '.upstream-antigravity-add-model')));
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

if (!fs.existsSync(path.join(workDir, '.git'))) {
  console.log(`[1/4] Cloning upstream ${UPSTREAM_REPO} -> ${workDir}`);
  const gitArgs =
    process.platform === 'win32'
      ? ['-c', 'http.sslBackend=openssl', 'clone', '--depth', '1', UPSTREAM_REPO, workDir]
      : ['clone', '--depth', '1', UPSTREAM_REPO, workDir];
  run('git', gitArgs);
} else {
  console.log(`[1/4] Using existing upstream checkout: ${workDir}`);
}

console.log('[2/4] Checking & applying Chinese UI compatibility patch...');
const revCheck = runQuiet('git', ['-C', workDir, 'apply', '--reverse', '--check', PATCH_FILE]);
if (revCheck.status === 0) {
  console.log('      Patch already applied (idempotent skip).');
} else {
  const fwdCheck = runQuiet('git', ['-C', workDir, 'apply', '--check', PATCH_FILE]);
  if (fwdCheck.status !== 0) {
    console.error('[ERROR] Patch does not apply cleanly to current upstream HEAD:');
    console.error(fwdCheck.stderr || fwdCheck.stdout);
    process.exit(1);
  }
  run('git', ['-C', workDir, 'apply', PATCH_FILE]);
  console.log('      Applied zh-i18n-compat.patch to src/customPreload.ts.');
}

if (!hasFlag('--skip-build')) {
  console.log('[3/4] Installing dependencies & building dist/...');
  if (!fs.existsSync(path.join(workDir, 'node_modules'))) {
    run(npmCmd, ['install'], { cwd: workDir });
  }
  run(npmCmd, ['run', 'build'], { cwd: workDir });
} else {
  console.log('[3/4] Skipped build (--skip-build).');
}

const resourcesPath = getArg('--resources', '');
const deployArgs = ['scripts/deploy.mjs'];
if (resourcesPath) deployArgs.push('--resources', resourcesPath);

if (hasFlag('--check')) {
  console.log('[4/4] Running deploy.mjs --check...');
  run(process.execPath, [...deployArgs, '--check'], { cwd: workDir });
} else if (hasFlag('--deploy')) {
  console.log('[4/4] Deploying patched app.asar (make sure Antigravity is fully closed)...');
  run(process.execPath, deployArgs, { cwd: workDir });
} else {
  console.log(`
[4/4] Ready! Before deploying, completely close Google Antigravity, then run:

  cd "${workDir}"
  node scripts/deploy.mjs${resourcesPath ? ` --resources "${resourcesPath}"` : ''}

Then reopen Antigravity -> 系统设置 -> 模型配置 (scroll to bottom) to use Custom Models / Add model.
`);
}
