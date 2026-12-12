/* __AGY_SC_QUOTA_START__ */
/**
 * Current-Model Sidebar Quota Card (Dual-Ring + Vivid 3-Tier Colors + All-Pools Hover Popover)
 * Mounted directly above [data-testid="settings-button"] inside agy-powertools-mods-sidebar-companion.
 * Reads native Antigravity Redux (modelQuotaApi / modelSelection) & cloudCodeService.retrieveUserQuotaSummary.
 */
(function (ctx) {
  if (typeof window === 'undefined' || window.top !== window) return;

  const STYLE_ID = 'agy-sc-quota-style';
  const WRAP_ID = 'agy-sc-quota-wrap';
  const POPOVER_ID = 'agy-sc-quota-popover';
  const POLL_INTERVAL_MS = 60000;
  const MIN_AUTO_REFRESH_GAP_MS = 5000;
  const RING_R = 11;
  const RING_C = +(2 * Math.PI * RING_R).toFixed(2); // 69.12

  if (typeof window.__agySidebarQuotaCleanup === 'function') {
    try { window.__agySidebarQuotaCleanup(); } catch {}
  }
  for (const id of [WRAP_ID, POPOVER_ID, STYLE_ID]) {
    try { document.getElementById(id)?.remove(); } catch {}
  }

  const CSS = `
#agy-sc-quota-wrap {
  --aq-bg: var(--card, #ffffff);
  --aq-bg-hover: var(--card, #ffffff);
  --aq-bd: var(--border, rgba(15, 23, 42, 0.08));
  --aq-shadow:
    0px 0px 0px 1px oklch(0 0 0 / 0.06),
    0px 1px 2px -1px oklch(0 0 0 / 0.06),
    0px 2px 4px 0px oklch(0 0 0 / 0.04);
  --aq-shadow-hover:
    0px 0px 0px 1px oklch(0 0 0 / 0.10),
    0px 1px 2px -1px oklch(0 0 0 / 0.08),
    0px 2px 6px 0px oklch(0 0 0 / 0.06);
  --aq-fg: var(--foreground, #18181b);
  --aq-mut: var(--muted-foreground, #64748b);
  --aq-track: rgba(15, 23, 42, 0.10);
  --aq-pill-bg: rgba(15, 23, 42, 0.055);
  --aq-pill-fg: #334155;
  --aq-ok: #1A7F37;
  --aq-warn: #B45309;
  --aq-crit: #CF222E;
  --aq-muted: #94A3B8;

  display: block;
  width: 100%;
  margin: 0 0 4px 0;
  box-sizing: border-box;
  font-family: var(--font-sans, Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
}

:is(html[data-ag-theme-mode="dark"], html.dark, :root.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) #agy-sc-quota-wrap,
:is(html[data-ag-theme-mode="dark"], html.dark, :root.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) #agy-sc-quota-popover {
  --aq-bg: rgba(255, 255, 255, 0.045);
  --aq-bg-hover: rgba(255, 255, 255, 0.07);
  --aq-bd: rgba(255, 255, 255, 0.10);
  --aq-shadow: 0 0 0 1px oklch(1 0 0 / 0.08);
  --aq-shadow-hover: 0 0 0 1px oklch(1 0 0 / 0.14);
  --aq-fg: var(--foreground, #f4f4f5);
  --aq-mut: var(--muted-foreground, #a1a1aa);
  --aq-track: rgba(255, 255, 255, 0.14);
  --aq-pill-bg: rgba(255, 255, 255, 0.09);
  --aq-pill-fg: #e4e4e7;
  --aq-ok: #3FB950;
  --aq-warn: #FBBF24;
  --aq-crit: #F87171;
  --aq-muted: #71717a;
}

#agy-sc-quota-wrap[hidden] {
  display: none !important;
}

#agy-sc-quota-card {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px 9px;
  border-radius: 12px;
  border: 1px solid transparent;
  box-shadow: var(--aq-shadow);
  background: var(--aq-bg);
  color: var(--aq-fg);
  text-align: left;
  cursor: pointer;
  outline: none;
  box-sizing: border-box;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 150ms ease-out, background-color 150ms ease-out, transform 120ms ease-out;
}

@media (hover: hover) {
  #agy-sc-quota-card:hover {
    background: var(--aq-bg-hover);
    box-shadow: var(--aq-shadow-hover);
  }
  #agy-sc-quota-card:hover .aq-refresh-ic {
    opacity: 1;
    color: var(--aq-fg);
  }
}

#agy-sc-quota-card:active {
  transform: scale(0.992);
}

#agy-sc-quota-card:focus-visible {
  box-shadow: var(--aq-shadow-hover), 0 0 0 2px var(--primary, #2563EB);
}

.aq-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}

.aq-head-l {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.aq-pool-tag {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--aq-pill-bg);
  color: var(--aq-pill-fg);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
}

.aq-model-name {
  font-size: 11px;
  font-weight: 450;
  color: var(--aq-mut);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.aq-refresh-ic {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--aq-mut);
  opacity: 0.62;
  flex-shrink: 0;
  transition: opacity 140ms ease-out, color 140ms ease-out;
}

@keyframes aqSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

#agy-sc-quota-card[data-refreshing="1"] .aq-refresh-ic svg {
  animation: aqSpin 0.8s linear infinite;
}

.aq-rings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-items: center;
}

.aq-slot {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.aq-svg {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  transform: rotate(-90deg);
}

.aq-ring-track {
  fill: none;
  stroke: var(--aq-track);
  stroke-width: 2.6;
}

.aq-ring-arc {
  fill: none;
  stroke: var(--aq-muted);
  stroke-width: 2.6;
  stroke-linecap: round;
  transition: stroke-dashoffset 260ms ease-out, stroke 180ms ease-out;
}

.aq-ring-arc[data-level="ok"] { stroke: var(--aq-ok); }
.aq-ring-arc[data-level="warn"] { stroke: var(--aq-warn); }
.aq-ring-arc[data-level="crit"] { stroke: var(--aq-crit); }
.aq-ring-arc[data-level="muted"] { stroke: var(--aq-muted); }

.aq-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  line-height: 1.12;
}

.aq-lbl {
  font-size: 11px;
  color: var(--aq-mut);
  white-space: nowrap;
}

.aq-val {
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--aq-fg);
  white-space: nowrap;
}

.aq-val[data-level="warn"] { color: var(--aq-warn); }
.aq-val[data-level="crit"] { color: var(--aq-crit); }
.aq-val[data-level="muted"] { color: var(--aq-mut); font-weight: 600; }

.aq-foot {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--aq-mut);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
  padding-top: 7px;
  border-top: 1px solid var(--aq-bd);
}

.aq-foot-item {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aq-foot-sep {
  opacity: 0.4;
  flex-shrink: 0;
}

/* Fixed-position Hover Popover (exact concentric radii: 14px outer = 6px inner + 8px padding) */
#agy-sc-quota-popover {
  --aq-bg: var(--popover, #ffffff);
  --aq-bd: var(--border, rgba(15, 23, 42, 0.08));
  --aq-fg: var(--foreground, #18181b);
  --aq-mut: var(--muted-foreground, #64748b);
  --aq-track: rgba(15, 23, 42, 0.10);
  --aq-pill-bg: rgba(15, 23, 42, 0.05);
  --aq-pill-fg: #334155;
  --aq-ok: #1A7F37;
  --aq-warn: #B45309;
  --aq-crit: #CF222E;
  --aq-muted: #94A3B8;

  position: fixed;
  z-index: 2147483630;
  width: 296px;
  max-width: calc(100vw - 24px);
  max-height: min(360px, calc(100vh - 80px));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px;
  border-radius: 14px;
  border: 1px solid transparent;
  background: var(--aq-bg);
  color: var(--aq-fg);
  box-shadow:
    0px 0px 0px 1px oklch(0 0 0 / 0.07),
    0px 6px 16px -4px oklch(0 0 0 / 0.12),
    0px 14px 32px -6px oklch(0 0 0 / 0.14);
  font-family: var(--font-sans, Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif);
  box-sizing: border-box;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition: opacity 150ms ease-out, transform 150ms ease-out;
}

:is(html[data-ag-theme-mode="dark"], html.dark, :root.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) #agy-sc-quota-popover {
  --aq-bg: var(--popover, #1c1c20);
  box-shadow:
    0 0 0 1px oklch(1 0 0 / 0.10),
    0 14px 36px -6px rgba(0, 0, 0, 0.56);
}

#agy-sc-quota-popover[data-open="1"] {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.aq-pop-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 10px 8px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--aq-bd);
}

.aq-pop-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--aq-fg);
  white-space: nowrap;
}

.aq-pop-model {
  font-size: 11px;
  color: var(--aq-mut);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aq-pop-group {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
}

.aq-pop-group + .aq-pop-group {
  margin-top: 4px;
}

.aq-pop-group[data-active="1"] {
  background: var(--aq-pill-bg);
  border-color: var(--aq-bd);
}

.aq-pop-ghdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.aq-pop-gname {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--aq-fg);
}

.aq-pop-cur {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  border-radius: 999px;
  background: color-mix(in srgb, var(--aq-ok) 14%, transparent);
  color: var(--aq-ok);
}

.aq-pop-row {
  display: grid;
  grid-template-columns: 44px 1fr 36px 64px;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.aq-pop-row + .aq-pop-row {
  margin-top: 5px;
}

.aq-pop-rlbl {
  color: var(--aq-mut);
  white-space: nowrap;
}

.aq-pop-bar {
  display: block;
  height: 5px;
  border-radius: 999px;
  background: var(--aq-track);
  overflow: hidden;
}

.aq-pop-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--aq-muted);
}

.aq-pop-fill[data-level="ok"] { background: var(--aq-ok); }
.aq-pop-fill[data-level="warn"] { background: var(--aq-warn); }
.aq-pop-fill[data-level="crit"] { background: var(--aq-crit); }

.aq-pop-pct {
  text-align: right;
  font-weight: 600;
  color: var(--aq-fg);
}

.aq-pop-pct[data-level="warn"] { color: var(--aq-warn); }
.aq-pop-pct[data-level="crit"] { color: var(--aq-crit); }
.aq-pop-pct[data-level="muted"] { color: var(--aq-mut); font-weight: 500; }

.aq-pop-reset {
  font-size: 10.5px;
  color: var(--aq-mut);
  white-space: nowrap;
  text-align: right;
}

.aq-pop-default {
  margin-top: 6px;
  border-color: var(--aq-bd);
}

.aq-pop-saved {
  font-size: 10.5px;
  color: var(--aq-mut);
  white-space: nowrap;
  transition: color 140ms ease-out;
}

.aq-pop-saved[data-show="1"] {
  color: var(--aq-ok);
  font-weight: 600;
}

.aq-pop-select-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.aq-pop-select {
  width: 100%;
  height: 30px;
  padding: 0 28px 0 9px;
  border-radius: 6px;
  border: 1px solid var(--aq-bd);
  background: var(--aq-bg);
  color: var(--aq-fg);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
  outline: none;
  color-scheme: light;
  text-overflow: ellipsis;
  transition: border-color 140ms ease-out, background-color 140ms ease-out, box-shadow 140ms ease-out;
}

:is(html[data-ag-theme-mode="dark"], html.dark, :root.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) .aq-pop-select {
  color-scheme: dark;
  background: rgba(255, 255, 255, 0.05);
}

@media (hover: hover) {
  .aq-pop-select:hover {
    border-color: color-mix(in srgb, var(--aq-fg) 26%, transparent);
  }
}

.aq-pop-select:focus-visible {
  border-color: var(--primary, #2563EB);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary, #2563EB) 24%, transparent);
}

.aq-pop-select-ic {
  position: absolute;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--aq-mut);
  pointer-events: none;
}

.aq-pop-def-quota {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid var(--aq-bd);
}

.aq-pop-def-qlbl {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--aq-mut);
  margin-bottom: 5px;
}

.aq-pop-foot {
  margin-top: 6px;
  padding: 7px 10px 4px;
  border-top: 1px solid var(--aq-bd);
  font-size: 10.5px;
  color: var(--aq-mut);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

@media (prefers-reduced-motion: reduce) {
  #agy-sc-quota-card,
  #agy-sc-quota-card *,
  #agy-sc-quota-popover {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
`;

  // ============================================================================
  // Pure Helpers (also exported via window.__agySidebarQuotaHelpers for tests)
  // ============================================================================
  function isZhUi() {
    try {
      const attr = String(document.documentElement?.getAttribute?.('data-ag-lang') || '').toLowerCase();
      if (attr) return attr.startsWith('zh');
      const setTxt = (document.querySelector('[data-testid="settings-button"]')?.textContent || '').trim();
      if (setTxt) return /[\u4e00-\u9fff]/.test(setTxt);
      const hdr = document.querySelector('[data-testid="section-header"]');
      const hdrTxt = (hdr?.textContent || '').trim();
      if (hdrTxt) return /[\u4e00-\u9fff]/.test(hdrTxt);
      const lang = String(document.documentElement?.lang || '').toLowerCase();
      if (lang) return lang.startsWith('zh');
    } catch {}
    return true;
  }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  }

  function shortPoolLabel(displayName) {
    const raw = String(displayName || '').trim();
    if (/gemini/i.test(raw)) return 'Gemini';
    if (/claude|gpt/i.test(raw)) return 'Claude·GPT';
    return raw.replace(/\s+models?$/i, '').slice(0, 14) || 'Model';
  }

  function compactModelLabel(modelName) {
    return String(modelName || '')
      .trim()
      .replace(/\(\s*XHigh\s*\)/i, '· XHigh')
      .replace(/\(\s*Extra\s+High\s*\)/i, '· XHigh')
      .replace(/\(\s*High\s*\)/i, '· High')
      .replace(/\(\s*Medium\s*\)/i, '· Med')
      .replace(/\(\s*Low\s*\)/i, '· Low');
  }

  function modelFamilyGroupName(label) {
    const raw = String(label || '').trim();
    const stripped = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return stripped || raw || 'Other';
  }

  function formatModelOptionLabel(label, zh = true) {
    const raw = String(label || '').trim();
    if (!raw) return '';
    if (!zh) {
      return raw.replace(/\s*\(([^)]+)\)\s*$/, ' · $1');
    }
    return raw
      .replace(/\s*\(\s*XHigh\s*\)\s*$/i, ' · 极高')
      .replace(/\s*\(\s*Extra\s+High\s*\)\s*$/i, ' · 极高')
      .replace(/\s*\(\s*High\s*\)\s*$/i, ' · 高')
      .replace(/\s*\(\s*Medium\s*\)\s*$/i, ' · 中')
      .replace(/\s*\(\s*Low\s*\)\s*$/i, ' · 低')
      .replace(/\s*\(([^)]+)\)\s*$/, ' · $1');
  }

  function groupClientModels(configs, zh = true) {
    if (!Array.isArray(configs) || configs.length === 0) return [];
    const seenIds = new Set();
    const groupsMap = new Map();
    for (const cfg of configs) {
      const choice = cfg?.modelOrAlias?.choice;
      const rawId = choice?.case === 'model' ? Number(choice.value) : Number(cfg?.id);
      const rawLabel = String(cfg?.label || '').trim();
      if (!Number.isFinite(rawId) || rawId <= 0 || !rawLabel || seenIds.has(rawId)) continue;
      seenIds.add(rawId);
      const groupName = modelFamilyGroupName(rawLabel);
      if (!groupsMap.has(groupName)) groupsMap.set(groupName, []);
      groupsMap.get(groupName).push({
        id: rawId,
        rawLabel,
        displayLabel: formatModelOptionLabel(rawLabel, zh)
      });
    }
    return Array.from(groupsMap.entries()).map(([groupName, items]) => ({ groupName, items }));
  }

  function readDefaultModelState() {
    try {
      const st = getNativeBindings()?.store?.getState?.();
      const configs = st?.userStatus?.cascadeModelConfigData?.clientModelConfigs;
      const defModel =
        st?.modelSelection?.default?.model ||
        st?.userStatus?.cascadeModelConfigData?.defaultOverrideModelConfig?.modelOrAlias?.choice?.value ||
        0;
      return {
        defaultId: Number.isFinite(Number(defModel)) ? Number(defModel) : 0,
        configs: Array.isArray(configs) ? configs : []
      };
    } catch {
      return { defaultId: 0, configs: [] };
    }
  }

  function applyDefaultModel(modelId) {
    const id = Number(modelId);
    if (!Number.isFinite(id) || id <= 0) return false;
    try {
      const b = getNativeBindings();
      if (typeof b?.store?.dispatch !== 'function') return false;
      b.store.dispatch({ type: 'modelSelection/modelPicked', payload: { model: id } });
      return true;
    } catch {
      return false;
    }
  }

  function resolveModelLabelById(modelId, configs, zh = true) {
    const id = Number(modelId);
    if (!Number.isFinite(id) || id <= 0 || !Array.isArray(configs)) return '';
    const hit = configs.find((c) => {
      const ch = c?.modelOrAlias?.choice;
      return ch?.case === 'model' && Number(ch.value) === id;
    });
    if (!hit?.label) return '';
    return formatModelOptionLabel(hit.label, zh);
  }

  function stripEffortSuffix(modelName) {
    return String(modelName || '')
      .replace(/\s*[·•]\s*(?:极高|高|中|低|low|medium|high|xhigh|extra\s+high)\s*$/i, '')
      .replace(/\s*\((?:low|medium|high|xhigh|extra\s+high|thinking|minimal|none)\)\s*$/i, '')
      .replace(/\s+(?:extra\s+high|xhigh|high|medium|low|极高|高|中|低)\s*$/i, '')
      .trim();
  }

  function matchGroupForModel(groups, modelName) {
    if (!Array.isArray(groups) || groups.length === 0) return null;
    const raw = String(modelName || '').trim();
    if (!raw) return groups[0];
    const base = stripEffortSuffix(raw).toLowerCase();
    const rawLower = raw.toLowerCase();

    // 1. Exact/longest substring match against group.description ("Models within this group: ...")
    let best = null;
    let bestScore = 0;
    for (const g of groups) {
      const desc = String(g?.description || '').toLowerCase();
      if (base && desc.includes(base) && base.length > bestScore) {
        best = g;
        bestScore = base.length;
      } else if (rawLower && desc.includes(rawLower) && rawLower.length > bestScore) {
        best = g;
        bestScore = rawLower.length;
      }
    }
    if (best) return best;

    // 2. Family keyword match
    if (/claude|opus|sonnet|haiku|gpt|openai|o[134]/i.test(rawLower)) {
      const hit = groups.find((g) => /claude|gpt|3p/i.test(String(g?.displayName || '') + ' ' + String(g?.buckets?.[0]?.bucketId || '')));
      if (hit) return hit;
    }
    if (/gemini|orchestrator|argon|carbon|hydrogen|neon/i.test(rawLower)) {
      const hit = groups.find((g) => /gemini/i.test(String(g?.displayName || '') + ' ' + String(g?.buckets?.[0]?.bucketId || '')));
      if (hit) return hit;
    }
    return groups[0];
  }

  function colorLevelForPct(pct, disabled = false) {
    if (disabled || pct === null || pct === undefined || Number.isNaN(pct)) return 'muted';
    if (pct <= 10) return 'crit';
    if (pct <= 25) return 'warn';
    return 'ok';
  }

  function extractResetMs(bucket) {
    const rt = bucket?.resetTime;
    if (!rt) return 0;
    if (typeof rt === 'number') return rt > 1e12 ? rt : rt * 1000;
    if (typeof rt === 'string') {
      const parsed = Date.parse(rt);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    if (typeof rt === 'object' && rt.seconds !== undefined) {
      const sec = Number(rt.seconds);
      return Number.isFinite(sec) && sec > 0 ? sec * 1000 : 0;
    }
    return 0;
  }

  function formatCountdown(resetMs, nowMs = Date.now(), zh = true) {
    if (!resetMs || resetMs <= nowMs) return '';
    const diffMin = Math.max(1, Math.round((resetMs - nowMs) / 60000));
    const days = Math.floor(diffMin / 1440);
    const hours = Math.floor((diffMin % 1440) / 60);
    const mins = diffMin % 60;
    if (days > 0) {
      return zh ? `${days}天${hours > 0 ? ' ' + hours + 'h' : ''}` : `${days}d${hours > 0 ? ' ' + hours + 'h' : ''}`;
    }
    if (hours > 0) {
      return `${hours}h${mins > 0 ? ' ' + mins + 'm' : ''}`;
    }
    return `${mins}m`;
  }

  function parseBucket(bucket, nowMs = Date.now(), zh = true) {
    if (!bucket) return { pct: null, level: 'muted', disabled: true, resetText: '', resetMs: 0 };
    const disabled = Boolean(bucket.disabled);
    let frac = null;
    if (bucket.remaining && typeof bucket.remaining === 'object' && bucket.remaining.case === 'remainingFraction') {
      const v = Number(bucket.remaining.value);
      if (Number.isFinite(v)) frac = Math.max(0, Math.min(1, v));
    } else if (typeof bucket.remainingFraction === 'number') {
      frac = Math.max(0, Math.min(1, bucket.remainingFraction));
    }
    const pct = !disabled && frac !== null ? Math.round(frac * 100) : null;
    const level = colorLevelForPct(pct, disabled);
    const resetMs = extractResetMs(bucket);
    const resetText = disabled ? '' : formatCountdown(resetMs, nowMs, zh);
    return { pct, level, disabled, resetText, resetMs };
  }

  function normalizeGroupBuckets(group, nowMs = Date.now(), zh = true) {
    const list = Array.isArray(group?.buckets) ? group.buckets : [];
    const wRaw = list.find((b) => b?.window === 'weekly' || /weekly/i.test(String(b?.bucketId || '')));
    const hRaw = list.find((b) => b?.window === '5h' || /5h/i.test(String(b?.bucketId || '')));
    return {
      displayName: String(group?.displayName || ''),
      shortName: shortPoolLabel(group?.displayName),
      weekly: parseBucket(wRaw, nowMs, zh),
      fiveH: parseBucket(hRaw, nowMs, zh)
    };
  }

  // ============================================================================
  // Native Runtime Hooks (Redux + Adapter + Fallback Fiber CloudCodeService)
  // ============================================================================
  let cachedBindings = null;
  function getNativeBindings() {
    const adapter = window.__agyNativeAdapter;
    if (adapter && typeof adapter.store === 'function') {
      const st = adapter.store();
      if (st?.getState) return { store: st, adapter };
    }
    if (cachedBindings?.store?.getState) return cachedBindings;
    const rootEl = document.getElementById('root') || document.body?.firstElementChild;
    if (!rootEl) return null;
    const fk = Object.keys(rootEl).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactContainer$'));
    if (!fk) return null;
    const queue = [rootEl[fk]];
    const seen = new Set();
    let steps = 0;
    let store = null;
    let cloudCodeService = null;
    while (queue.length && steps < 6000 && (!store || !cloudCodeService)) {
      const f = queue.shift();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      steps += 1;
      const mp = f.memoizedProps;
      if (!store) {
        if (mp?.store?.getState) store = mp.store;
        else if (mp?.value?.store?.getState) store = mp.value.store;
      }
      if (!cloudCodeService) {
        const ccs = mp?.value?.core?.cloudCodeService || mp?.value?.cloudCodeService;
        if (ccs && typeof ccs.retrieveUserQuotaSummary === 'function') cloudCodeService = ccs;
      }
      if (f.child) queue.push(f.child);
      if (f.sibling) queue.push(f.sibling);
    }
    if (store) {
      cachedBindings = { store, cloudCodeService };
      return cachedBindings;
    }
    return null;
  }

  function readCurrentModelName() {
    const zh = isZhUi();
    // 1. Primary source: Redux modelSelection (synchronous on modelPicked & route change)
    try {
      const st = getNativeBindings()?.store?.getState?.();
      const configs = st?.userStatus?.cascadeModelConfigData?.clientModelConfigs;
      if (Array.isArray(configs) && configs.length > 0) {
        const cid = location.pathname.match(/\/c\/([a-f0-9-]{36})/i)?.[1] || '';
        const activeId =
          (cid && st?.modelSelection?.byConversation?.[cid]?.model) ||
          st?.modelSelection?.default?.model ||
          st?.userStatus?.cascadeModelConfigData?.defaultOverrideModelConfig?.modelOrAlias?.choice?.value ||
          0;
        const reduxLabel = resolveModelLabelById(activeId, configs, zh);
        if (reduxLabel) return reduxLabel;
      }
    } catch {}
    // 2. Fallback: visible main-pane composer model trigger
    try {
      const btns = document.querySelectorAll(
        '[data-testid="model-selector-trigger"], [data-testid="model-selector-button"], [data-testid*="model-select"], button[aria-label*="Model"], button[aria-label*="模型"]'
      );
      for (const btn of btns) {
        if (btn.closest && btn.closest('[data-testid="side-question-tab-content"]')) continue;
        const txt = (btn.textContent || '').trim();
        if (txt && txt.length <= 64) return txt;
      }
    } catch {}
    // 3. Last fallback: Powertools native adapter
    try {
      const capModel = window.__agyNativeAdapter?.capabilities?.()?.model;
      if (typeof capModel === 'string' && capModel.trim()) return capModel.trim();
    } catch {}
    return '';
  }

  function readReduxGroups() {
    try {
      const b = getNativeBindings();
      const groups = b?.store?.getState?.()?.modelQuotaApi?.queries?.all?.data?.groups;
      return Array.isArray(groups) && groups.length > 0 ? groups : null;
    } catch {
      return null;
    }
  }

  async function fetchFreshGroups(forceRefresh = false) {
    try {
      const adapter = window.__agyNativeAdapter;
      let res = null;
      if (typeof adapter?.retrieveUserQuotaSummary === 'function') {
        res = await adapter.retrieveUserQuotaSummary({ forceRefresh: Boolean(forceRefresh) });
      } else {
        const b = getNativeBindings();
        if (typeof b?.cloudCodeService?.retrieveUserQuotaSummary === 'function') {
          res = await b.cloudCodeService.retrieveUserQuotaSummary(Boolean(forceRefresh));
        }
      }
      const groups = res?.response?.groups || res?.groups;
      return Array.isArray(groups) && groups.length > 0 ? groups : null;
    } catch {
      return null;
    }
  }

  // ============================================================================
  // State, DOM Rendering & Hover Popover
  // ============================================================================
  let disposed = false;
  let groupsData = readReduxGroups();
  let lastUpdatedAt = groupsData ? Date.now() : 0;
  let lastModelName = readCurrentModelName();
  let refreshing = false;
  let lastRpcAt = 0;
  let lastRenderSig = '';
  let popoverOpen = false;
  let selectInteracting = false;
  let defaultSavedVisible = false;
  let defaultSavedTimer = null;
  let lastDefaultModelId = 0;
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;
  let pollTimer = null;
  let domObs = null;
  let storeUnsub = null;
  let wasRunningActive = false;

  const styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = CSS;
  (document.head || document.documentElement).appendChild(styleEl);

  const REFRESH_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline vector-effect="non-scaling-stroke" points="21 3 21 9 15 9"/></svg>';
  const CHEVRON_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline vector-effect="non-scaling-stroke" points="6 9 12 15 18 9"/></svg>';

  function renderRingSlot(label, bucket, zh) {
    const valText = bucket.disabled ? '--' : bucket.pct !== null ? `${bucket.pct}%` : '--';
    const pctNum = bucket.disabled || bucket.pct === null ? 0 : bucket.pct;
    const offset = +(RING_C * (1 - pctNum / 100)).toFixed(2);
    return `
      <div class="aq-slot">
        <svg class="aq-svg" viewBox="0 0 28 28" aria-hidden="true">
          <circle class="aq-ring-track" cx="14" cy="14" r="${RING_R}"></circle>
          <circle class="aq-ring-arc" data-level="${bucket.level}" cx="14" cy="14" r="${RING_R}" stroke-dasharray="${RING_C}" stroke-dashoffset="${offset}"></circle>
        </svg>
        <div class="aq-meta">
          <span class="aq-lbl">${esc(label)}</span>
          <span class="aq-val" data-level="${bucket.level}">${esc(valText)}</span>
        </div>
      </div>
    `;
  }

  function buildFooterParts(norm, zh) {
    const parts = [];
    if (norm.weekly.resetText) {
      parts.push(zh ? `周限额 ${norm.weekly.resetText}后重置` : `Weekly ${norm.weekly.resetText}`);
    } else if (norm.weekly.pct === 0) {
      parts.push(zh ? '周限额已达上限' : 'Weekly limit reached');
    }
    if (norm.fiveH.disabled) {
      parts.push(zh ? '5h 已暂停' : '5h paused');
    } else if (norm.fiveH.resetText) {
      parts.push(zh ? `5h限额 ${norm.fiveH.resetText}后重置` : `5h ${norm.fiveH.resetText}`);
    }
    if (parts.length === 0) {
      return [zh ? '悬停查看默认模型 · 点击刷新额度' : 'Hover for default model · Click to refresh'];
    }
    return parts;
  }

  function findVerticalMountTarget(settingsBtn) {
    let child = settingsBtn;
    let parent = settingsBtn?.parentElement;
    for (let depth = 0; depth < 4 && parent && parent !== document.body; depth++) {
      try {
        const cs = getComputedStyle(parent);
        if (cs.display.includes('flex') && cs.flexDirection === 'column') {
          return { host: parent, before: child, padX: parseFloat(cs.paddingLeft) || 0 };
        }
      } catch {}
      child = parent;
      parent = parent.parentElement;
    }
    return settingsBtn?.parentElement ? { host: settingsBtn.parentElement, before: settingsBtn, padX: 8 } : null;
  }

  function ensureCardMounted() {
    const settingsBtn = document.querySelector('[data-testid="settings-button"]');
    const target = findVerticalMountTarget(settingsBtn);
    if (!target || !target.host) return null;
    let wrap = document.getElementById(WRAP_ID);
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = WRAP_ID;
      wrap.setAttribute('data-ag-no-i18n', '1');
      wrap.innerHTML = '<button type="button" id="agy-sc-quota-card" aria-haspopup="dialog"></button>';
      const card = wrap.firstElementChild;
      card.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        void triggerRefresh(true);
      });
      card.addEventListener('mouseenter', () => schedulePopoverOpen());
      card.addEventListener('mouseleave', () => schedulePopoverClose());
      card.addEventListener('focus', () => schedulePopoverOpen(60));
      card.addEventListener('blur', () => schedulePopoverClose(160));
    }
    // Match horizontal inset if the vertical flex-col host has no own horizontal padding
    const desiredPad = target.padX < 2 ? '0 8px' : '';
    if (wrap.style.padding !== desiredPad) wrap.style.padding = desiredPad;
    if (wrap.parentElement !== target.host || wrap.nextSibling !== target.before) {
      target.host.insertBefore(wrap, target.before);
    }
    return wrap;
  }

  function isDefaultSelectActive() {
    return selectInteracting || document.activeElement?.id === 'agy-sc-default-model-select';
  }

  function ensurePopover() {
    let pop = document.getElementById(POPOVER_ID);
    if (!pop) {
      pop = document.createElement('div');
      pop.id = POPOVER_ID;
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', '模型额度与新会话默认模型');
      pop.setAttribute('data-ag-no-i18n', '1');
      pop.addEventListener('mouseenter', () => {
        if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
      });
      pop.addEventListener('mouseleave', () => schedulePopoverClose());
      pop.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.closest && e.target.closest('#agy-sc-default-model-select')) {
          selectInteracting = true;
          if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
        }
      });
      pop.addEventListener('focusin', (e) => {
        if (e.target && e.target.id === 'agy-sc-default-model-select') {
          selectInteracting = true;
          if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
        }
      });
      pop.addEventListener('focusout', (e) => {
        if (e.target && e.target.id === 'agy-sc-default-model-select') {
          selectInteracting = false;
          const card = document.getElementById('agy-sc-quota-card');
          if (!pop.matches(':hover') && !(card && card.matches(':hover'))) {
            schedulePopoverClose(180);
          }
        }
      });
      pop.addEventListener('change', (e) => {
        if (e.target && e.target.id === 'agy-sc-default-model-select') {
          const nextId = Number(e.target.value);
          selectInteracting = false;
          if (applyDefaultModel(nextId)) {
            lastDefaultModelId = nextId;
            defaultSavedVisible = true;
            if (defaultSavedTimer) clearTimeout(defaultSavedTimer);
            defaultSavedTimer = setTimeout(() => {
              defaultSavedTimer = null;
              defaultSavedVisible = false;
              if (popoverOpen && !isDefaultSelectActive()) renderPopoverContent();
            }, 1800);
            renderCard();
            renderPopoverContent(true);
            void triggerRefresh(false);
          }
        }
      });
      document.body.appendChild(pop);
    }
    return pop;
  }

  function positionPopover(pop) {
    const card = document.getElementById('agy-sc-quota-card');
    if (!card || !pop) return;
    const r = card.getBoundingClientRect();
    const popW = Math.max(264, Math.min(360, Math.round(r.width)));
    pop.style.width = popW + 'px';
    const left = Math.max(8, Math.min(window.innerWidth - popW - 8, Math.round(r.left)));
    pop.style.left = left + 'px';
    const bottom = Math.max(12, Math.round(window.innerHeight - r.top + 8));
    pop.style.bottom = bottom + 'px';
    pop.style.top = 'auto';
  }

  function renderPopoverContent(force = false) {
    const pop = ensurePopover();
    if (!force && isDefaultSelectActive()) return;
    const zh = isZhUi();
    const nowMs = Date.now();
    const activeGroup = matchGroupForModel(groupsData, lastModelName);
    const modelDisp = compactModelLabel(lastModelName) || (zh ? '未识别模型' : 'Unknown');

    const renderBarRow = (lbl, b) => {
      const valText = b.disabled ? '--' : b.pct !== null ? `${b.pct}%` : '--';
      const w = b.disabled || b.pct === null ? 0 : b.pct;
      const resetTxt = b.disabled ? (zh ? '周限额已满' : 'Paused') : b.resetText ? (zh ? `${b.resetText}后` : b.resetText) : '';
      return `
        <div class="aq-pop-row">
          <span class="aq-pop-rlbl">${esc(lbl)}</span>
          <span class="aq-pop-bar"><span class="aq-pop-fill" data-level="${b.level}" style="width:${w}%"></span></span>
          <span class="aq-pop-pct" data-level="${b.level}">${esc(valText)}</span>
          <span class="aq-pop-reset">${esc(resetTxt)}</span>
        </div>
      `;
    };

    const quotaHtml = activeGroup
      ? (() => {
          const norm = normalizeGroupBuckets(activeGroup, nowMs, zh);
          return `
            <div class="aq-pop-group" data-active="1">
              <div class="aq-pop-ghdr">
                <span class="aq-pop-gname">${esc(norm.shortName)}</span>
                <span class="aq-pop-cur">${zh ? '当前模型' : 'Active'}</span>
              </div>
              ${renderBarRow(zh ? '周限额' : 'Weekly', norm.weekly)}
              ${renderBarRow(zh ? '5h限额' : '5h', norm.fiveH)}
            </div>
          `;
        })()
      : `<div style="font-size:11px;color:var(--aq-mut);padding:6px 10px">${zh ? '正在读取账号额度…' : 'Loading quota…'}</div>`;

    const { defaultId, configs } = readDefaultModelState();
    lastDefaultModelId = defaultId;
    const modelGroups = groupClientModels(configs, zh);
    const hasSelected = modelGroups.some((g) => g.items.some((it) => it.id === defaultId));
    const optGroupsHtml = modelGroups
      .map(
        (g) =>
          `<optgroup label="${esc(g.groupName)}">${g.items
            .map(
              (it) =>
                `<option value="${it.id}"${it.id === defaultId ? ' selected' : ''}>${esc(it.displayLabel)}</option>`
            )
            .join('')}</optgroup>`
      )
      .join('');
    const fallbackOpt =
      !hasSelected && defaultId > 0
        ? `<option value="${defaultId}" selected>${zh ? `模型 #${defaultId}` : `Model #${defaultId}`}</option>`
        : '';
    const defaultModelLabel = resolveModelLabelById(defaultId, configs, zh);
    const defaultGroup = defaultModelLabel ? matchGroupForModel(groupsData, defaultModelLabel) : null;
    const defaultPoolQuotaHtml =
      defaultGroup && (!activeGroup || defaultGroup.displayName !== activeGroup.displayName)
        ? (() => {
            const dNorm = normalizeGroupBuckets(defaultGroup, nowMs, zh);
            return `
              <div class="aq-pop-def-quota">
                <div class="aq-pop-def-qlbl">${esc(dNorm.shortName)} ${zh ? '额度池' : 'Quota'}</div>
                ${renderBarRow(zh ? '周限额' : 'Weekly', dNorm.weekly)}
                ${renderBarRow(zh ? '5h限额' : '5h', dNorm.fiveH)}
              </div>
            `;
          })()
        : '';
    const defaultHtml = `
      <div class="aq-pop-group aq-pop-default">
        <div class="aq-pop-ghdr">
          <span class="aq-pop-gname">${zh ? '新会话默认模型' : 'Default New Chat'}</span>
          <span class="aq-pop-saved" data-show="${defaultSavedVisible ? '1' : '0'}">${
            defaultSavedVisible ? (zh ? '已保存' : 'Saved') : zh ? '不影响当前会话' : 'New chats only'
          }</span>
        </div>
        <div class="aq-pop-select-wrap">
          <select id="agy-sc-default-model-select" class="aq-pop-select" aria-label="${zh ? '新会话默认模型' : 'Default model for new conversations'}"${
            modelGroups.length === 0 ? ' disabled' : ''
          }>
            ${fallbackOpt}${optGroupsHtml || `<option value="">${zh ? '读取模型列表中…' : 'Loading models…'}</option>`}
          </select>
          <span class="aq-pop-select-ic" aria-hidden="true">${CHEVRON_SVG}</span>
        </div>
        ${defaultPoolQuotaHtml}
      </div>
    `;

    const updText = lastUpdatedAt
      ? (zh ? `更新于 ${new Date(lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : `Updated ${new Date(lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`)
      : (zh ? '同步中…' : 'Syncing…');

    pop.innerHTML = `
      <div class="aq-pop-top">
        <span class="aq-pop-title">${zh ? '模型额度与默认' : 'Quota & Default'}</span>
        <span class="aq-pop-model" title="${esc(lastModelName)}">${esc(modelDisp)}</span>
      </div>
      ${quotaHtml}
      ${defaultHtml}
      <div class="aq-pop-foot">
        <span>${zh ? '点击卡片立即刷新' : 'Click card to refresh'}</span>
        <span>${esc(updText)}</span>
      </div>
    `;
    positionPopover(pop);
  }

  function schedulePopoverOpen(delayMs = 180) {
    if (disposed) return;
    if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
    if (popoverOpen) {
      renderPopoverContent();
      return;
    }
    if (hoverOpenTimer) clearTimeout(hoverOpenTimer);
    hoverOpenTimer = setTimeout(() => {
      hoverOpenTimer = null;
      if (disposed) return;
      popoverOpen = true;
      renderPopoverContent();
      ensurePopover().setAttribute('data-open', '1');
    }, delayMs);
  }

  function schedulePopoverClose(delayMs = 140) {
    if (isDefaultSelectActive()) return;
    if (hoverOpenTimer) { clearTimeout(hoverOpenTimer); hoverOpenTimer = null; }
    if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
    hoverCloseTimer = setTimeout(() => {
      hoverCloseTimer = null;
      if (isDefaultSelectActive()) return;
      popoverOpen = false;
      const pop = document.getElementById(POPOVER_ID);
      if (pop) pop.removeAttribute('data-open');
    }, delayMs);
  }

  function renderCard() {
    if (disposed) return;
    const wrap = ensureCardMounted();
    if (!wrap) return;
    const card = wrap.querySelector('#agy-sc-quota-card');
    if (!card) return;

    const latestModel = readCurrentModelName();
    if (latestModel && latestModel !== lastModelName) {
      lastModelName = latestModel;
    }
    if (!groupsData) {
      const fromRedux = readReduxGroups();
      if (fromRedux) {
        groupsData = fromRedux;
        lastUpdatedAt = Date.now();
      }
    }

    const zh = isZhUi();
    const nowMs = Date.now();
    const activeGroup = matchGroupForModel(groupsData, lastModelName);
    const norm = activeGroup
      ? normalizeGroupBuckets(activeGroup, nowMs, zh)
      : {
          shortName: lastModelName ? shortPoolLabel(lastModelName) : (zh ? '模型额度' : 'Quota'),
          weekly: { pct: null, level: 'muted', disabled: false, resetText: '' },
          fiveH: { pct: null, level: 'muted', disabled: false, resetText: '' }
        };

    const footParts = buildFooterParts(norm, zh);
    const footText = footParts.join(' · ');
    const footHtml = footParts.map((p) => `<span class="aq-foot-item">${esc(p)}</span>`).join('<span class="aq-foot-sep" aria-hidden="true">·</span>');
    const modelDisp = compactModelLabel(lastModelName);
    const sig = [
      zh ? 1 : 0,
      refreshing ? 1 : 0,
      norm.shortName,
      modelDisp,
      norm.weekly.pct,
      norm.weekly.level,
      norm.weekly.disabled,
      norm.fiveH.pct,
      norm.fiveH.level,
      norm.fiveH.disabled,
      footText
    ].join('|');

    if (sig !== lastRenderSig) {
      lastRenderSig = sig;
      card.setAttribute('data-refreshing', refreshing ? '1' : '0');
      card.innerHTML = `
        <div class="aq-head">
          <span class="aq-head-l">
            <span class="aq-pool-tag">${esc(norm.shortName)}</span>
            <span class="aq-model-name" title="${esc(lastModelName)}">${esc(modelDisp)}</span>
          </span>
          <span class="aq-refresh-ic" title="${zh ? '点击立即刷新额度' : 'Click to refresh'}">${REFRESH_SVG}</span>
        </div>
        <div class="aq-rings">
          ${renderRingSlot(zh ? '周限额' : 'Weekly', norm.weekly, zh)}
          ${renderRingSlot(zh ? '5h限额' : '5h', norm.fiveH, zh)}
        </div>
        <div class="aq-foot" title="${esc(footText)}">${footHtml}</div>
      `;
    }
    if (popoverOpen) renderPopoverContent();
  }

  async function triggerRefresh(forceRefresh = false) {
    if (disposed || refreshing) return;
    const now = Date.now();
    if (!forceRefresh && now - lastRpcAt < MIN_AUTO_REFRESH_GAP_MS) return;
    refreshing = true;
    lastRpcAt = now;
    renderCard();
    try {
      const fresh = await fetchFreshGroups(forceRefresh);
      if (!disposed && fresh) {
        groupsData = fresh;
        lastUpdatedAt = Date.now();
      }
    } finally {
      if (!disposed) {
        refreshing = false;
        renderCard();
      }
    }
  }

  function attachStoreListener() {
    const b = getNativeBindings();
    if (!b?.store?.subscribe || storeUnsub) return;
    storeUnsub = b.store.subscribe(() => {
      if (disposed) return;
      const st = b.store.getState();
      const reduxGroups = st?.modelQuotaApi?.queries?.all?.data?.groups;
      if (Array.isArray(reduxGroups) && reduxGroups.length > 0 && !groupsData) {
        groupsData = reduxGroups;
        lastUpdatedAt = Date.now();
      }
      // Detect model change or turn completion to silently refresh quota
      const curModel = readCurrentModelName();
      if (curModel && curModel !== lastModelName) {
        lastModelName = curModel;
        renderCard();
        if (popoverOpen && !isDefaultSelectActive()) renderPopoverContent();
        void triggerRefresh(false);
      }
      const nextDefId = Number(st?.modelSelection?.default?.model || 0);
      if (nextDefId && nextDefId !== lastDefaultModelId) {
        lastDefaultModelId = nextDefId;
        renderCard();
        if (popoverOpen && !isDefaultSelectActive()) renderPopoverContent();
      }
      const cid = location.pathname.match(/\/c\/([a-f0-9-]{36})/i)?.[1] || '';
      const sum = cid ? st?.trajectorySummaries?.summaries?.[cid] : null;
      const isRunning = sum?.status === 2 || sum?.status === 4;
      if (wasRunningActive && !isRunning) {
        void triggerRefresh(false);
      }
      wasRunningActive = Boolean(isRunning);
    });
  }

  const SELF_SEL = `#${WRAP_ID}, #${POPOVER_ID}, #${STYLE_ID}`;
  let mutTimer = null;
  if (typeof MutationObserver !== 'undefined' && document.body) {
    domObs = new MutationObserver((muts) => {
      for (let i = 0; i < muts.length; i++) {
        const t = muts[i]?.target;
        const el = t && t.nodeType === 1 ? t : t?.parentElement;
        if (!el || !el.closest || !el.closest(SELF_SEL)) {
          if (!mutTimer) {
            mutTimer = setTimeout(() => {
              mutTimer = null;
              if (!disposed) {
                attachStoreListener();
                renderCard();
              }
            }, 150);
          }
          return;
        }
      }
    });
    try { domObs.observe(document.body, { childList: true, subtree: true }); } catch {}
  }

  const onVis = () => {
    if (!disposed && !document.hidden) {
      renderCard();
      if (Date.now() - lastUpdatedAt >= POLL_INTERVAL_MS) void triggerRefresh(false);
    }
  };
  const onPopstate = () => {
    if (!disposed) {
      renderCard();
      void triggerRefresh(false);
    }
  };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('popstate', onPopstate);

  pollTimer = setInterval(() => {
    if (!disposed && !document.hidden) {
      renderCard();
      void triggerRefresh(false);
    }
  }, POLL_INTERVAL_MS);

  function teardown() {
    disposed = true;
    if (hoverOpenTimer) clearTimeout(hoverOpenTimer);
    if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
    if (defaultSavedTimer) clearTimeout(defaultSavedTimer);
    if (mutTimer) clearTimeout(mutTimer);
    if (pollTimer) clearInterval(pollTimer);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('popstate', onPopstate);
    try { domObs?.disconnect(); } catch {}
    try { storeUnsub?.(); } catch {}
    for (const id of [WRAP_ID, POPOVER_ID, STYLE_ID]) {
      try { document.getElementById(id)?.remove(); } catch {}
    }
    if (window.__agySidebarQuotaCleanup === teardown) delete window.__agySidebarQuotaCleanup;
    if (window.__agySidebarQuotaHelpers) delete window.__agySidebarQuotaHelpers;
  }

  window.__agySidebarQuotaCleanup = teardown;
  window.__agySidebarQuotaHelpers = {
    matchGroupForModel,
    parseBucket,
    normalizeGroupBuckets,
    colorLevelForPct,
    formatCountdown,
    modelFamilyGroupName,
    formatModelOptionLabel,
    groupClientModels,
    readDefaultModelState,
    applyDefaultModel,
    triggerRefresh,
    getState: () => ({ lastModelName, lastDefaultModelId, groupsCount: groupsData?.length || 0, lastUpdatedAt, refreshing, popoverOpen })
  };

  if (ctx && typeof ctx.onCleanup === 'function') {
    ctx.onCleanup(teardown);
  }

  attachStoreListener();
  renderCard();
  void triggerRefresh(false);
})(typeof ctx !== 'undefined' ? ctx : undefined);
/* __AGY_SC_QUOTA_END__ */
