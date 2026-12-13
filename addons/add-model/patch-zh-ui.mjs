#!/usr/bin/env node
/**
 * Compatibility patch for vahapogut/antigravity-add-model under Chinese Antigravity UI.
 * Extends the Settings modal selector and Models section heading matcher in
 * src/customPreload.ts so "Custom Models" mounts cleanly when host UI is localized.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIALOG_MARKER = '[role="dialog"][aria-label="设置"]';
const DIALOG_RE = /(\[role="dialog"\]\[aria-label="Settings"\])(?=,|['"])/g;
const DIALOG_INSERT = ',[role="dialog"][aria-label="设置"],[role="dialog"][aria-label="設定"]';

const HEADING_MARKER = '模型配额与用量';
const HEADING_RE = /(\/\^\(Models\\s\*\(\?:&\|and\)\\s\*Usage[^/\r\n]*?)\)\$\/i/g;
const HEADING_INSERT = '|模型配额与用量|模型与用量|模型设置';

function applyRule(source, { name, marker, pattern, insert }) {
  if (source.includes(marker)) {
    return { changed: false, content: source };
  }
  const matches = [...source.matchAll(pattern)];
  if (matches.length !== 1) {
    throw new Error(
      `Upstream customPreload.ts changed: expected 1 match for "${name}", found ${matches.length}. Refusing to patch.`,
    );
  }
  const content = source.replace(pattern, (full, prefix) => `${prefix}${insert}${full.slice(prefix.length)}`);
  return { changed: true, content };
}

export function patchCustomPreloadSource(source) {
  const step1 = applyRule(source, {
    name: 'settings-dialog-selector',
    marker: DIALOG_MARKER,
    pattern: DIALOG_RE,
    insert: DIALOG_INSERT,
  });
  const step2 = applyRule(step1.content, {
    name: 'models-heading-regex',
    marker: HEADING_MARKER,
    pattern: HEADING_RE,
    insert: HEADING_INSERT,
  });
  return {
    changed: step1.changed || step2.changed,
    content: step2.content,
  };
}

export function patchCustomPreloadFile(filePath, { dryRun = false } = {}) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing add-model source file: ${filePath}`);
  }
  const original = fs.readFileSync(filePath, 'utf8');
  const result = patchCustomPreloadSource(original);
  if (result.changed && !dryRun) {
    fs.writeFileSync(filePath, result.content, 'utf8');
  }
  return result;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: node addons/add-model/patch-zh-ui.mjs <path-to-src/customPreload.ts>');
    process.exit(1);
  }
  const res = patchCustomPreloadFile(path.resolve(target), { dryRun: process.argv.includes('--dry-run') });
  console.log(res.changed ? `[ok] Patched Chinese Settings UI selectors in ${target}` : `[ok] Already patched: ${target}`);
}
