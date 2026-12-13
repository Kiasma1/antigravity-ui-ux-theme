import test from 'node:test';
import assert from 'node:assert/strict';
import { patchCustomPreloadSource } from './patch-zh-ui.mjs';

const UPSTREAM_SAMPLE = `
const settingsRoot = Array.from(
  document.querySelectorAll<HTMLElement>(
    '[role="dialog"][aria-label="Settings"],.settings-modal-container,[data-testid="settings-view"],[data-testid="settings-panel"]',
  ),
).find(isSettingsContent);
const heading = headings.find(
  (node) =>
    node.children.length === 0 &&
    /^(Models\\s*(?:&|and)\\s*Usage|Model Settings|MCP Servers|MCP)$/i.test(node.textContent?.trim() || '') &&
    isSettingsContent(node),
);
`;

test('patches upstream English selectors cleanly and idempotently', () => {
  const first = patchCustomPreloadSource(UPSTREAM_SAMPLE);
  assert.equal(first.changed, true);
  assert.match(first.content, /\[role="dialog"\]\[aria-label="Settings"\],\[role="dialog"\]\[aria-label="设置"\],\[role="dialog"\]\[aria-label="設定"\],\.settings-modal-container/);
  assert.match(first.content, /MCP\|模型配额与用量\|模型与用量\|模型设置\)\$\/i/);

  const second = patchCustomPreloadSource(first.content);
  assert.equal(second.changed, false);
  assert.equal(second.content, first.content);
});

test('throws loudly if upstream selector drifts', () => {
  assert.throws(
    () => patchCustomPreloadSource('const x = "unrelated";'),
    /Upstream customPreload\.ts changed/,
  );
});
