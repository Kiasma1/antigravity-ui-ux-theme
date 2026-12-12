/**
 * agy-powertools-mods-sidebar-companion · Client Runtime Bundle (v1.1.0)
 * Zero-theme UX companion for Antigravity & Agy Powertools:
 *   1. Plan A "Precision Telemetry" (信号灯塔) 3-state status visibility CSS
 *   2. Sidebar Recent/Unread Bell view (based on wysxxx/antigravity-sidebar-enhance, MIT; no counter badge)
 *   3. Side Question (支线提问) 3-surface live event-driven sync (tab + aux toggle + parent pill)
 *   4. Live SQLite Ponytail / i-have-adhd mode pills (ported from Kiasma1/antigravity-codex-theme, MIT)
 */
(function () {
  if (window.top !== window) return;
  const STYLE_ID = 'agy-sc-style';
  const VERSION = String(window.__AGY_SC_VERSION__ || '1.1.0');

  if (typeof window.__agySidebarCompanionCleanup === 'function') {
    try { window.__agySidebarCompanionCleanup(); } catch {}
  }

  const cleanups = [];
  const ctx = {
    onCleanup(fn) {
      if (typeof fn === 'function') cleanups.push(fn);
    }
  };

  // Sync window-hidden attribute so Plan A CSS animations pause with 0% GPU/CPU when window is hidden
  const syncWindowHidden = () => {
    try {
      if (document.hidden) document.documentElement?.setAttribute('data-ag-window-hidden', '1');
      else document.documentElement?.removeAttribute('data-ag-window-hidden');
    } catch {}
  };
  syncWindowHidden();
  document.addEventListener('visibilitychange', syncWindowHidden);
  cleanups.push(() => {
    document.removeEventListener('visibilitychange', syncWindowHidden);
    try { document.documentElement?.removeAttribute('data-ag-window-hidden'); } catch {}
  });

  const CSS_TEXT = "/* __AG_PLUGIN_SIDEBAR_ENHANCE_START__ */\n/* ============================================================================\n * agy-sidebar-enhance — Sidebar Recent View Toggle & Collapsed Project Badges CSS\n * Companion user/ plugin for chuanban-antigravity-theme-patch >= 6.0.0\n * Presets: morandi (default) / absolutely / purewhite / native (light & dark) / onyx / claude-warm\n * Derived from fxzer/agy-kit (MIT) & styled after ghang/ghang-antigravity-local-ui (MIT)\n * ============================================================================ */\n\n:root {\n  /* Morandi light (default: 烟岚石青 × 藤赭暖琥珀) */\n  --ag-sb-accent: #3D6470;\n  --ag-sb-accent-soft: rgba(61, 100, 112, 0.16);\n  --ag-sb-accent-soft-hover: rgba(61, 100, 112, 0.24);\n  --ag-sb-pending: #3D6470;\n  --ag-sb-pending-dot: #B8843B;\n  --ag-sb-running: #5E584F;\n  --ag-sb-danger: #B84A3E;\n  --ag-sb-danger-soft: rgba(184, 74, 62, 0.12);\n  --ag-sb-text: var(--foreground, #2C2A29);\n  --ag-sb-muted: var(--muted-foreground, #5E584F);\n  --ag-sb-border: var(--border, rgba(54, 49, 43, 0.14));\n  --ag-sb-btn-hover: var(--sidebar-secondary, rgba(54, 49, 43, 0.11));\n  --ag-sb-menu-bg: #FAF8F3;\n  --ag-sb-menu-border: rgba(54, 49, 43, 0.14);\n  --ag-sb-menu-hover: rgba(54, 49, 43, 0.075);\n  --ag-sb-menu-shadow: 0 12px 30px rgba(44, 42, 41, 0.15), 0 1px 3px rgba(44, 42, 41, 0.08);\n  --ag-sb-switch-track: rgba(44, 42, 41, 0.12);\n  --ag-sb-switch-border: rgba(44, 42, 41, 0.16);\n  --ag-sb-switch-on: #3F6E7A;\n}\n\nhtml:is([data-ag-preset=\"absolutely\"], [data-ag-preset=\"claude-desktop-purewhite\"]):not([data-ag-theme-mode=\"dark\"]) body:not(.dark) {\n  /* Claude / Absolutely light (陶土暖橙 × 琥珀) */\n  --ag-sb-accent: #D97757;\n  --ag-sb-accent-soft: rgba(217, 119, 87, 0.18);\n  --ag-sb-accent-soft-hover: rgba(217, 119, 87, 0.26);\n  --ag-sb-pending: #C25E3E;\n  --ag-sb-pending-dot: #B45309;\n  --ag-sb-running: #6B6760;\n  --ag-sb-danger: #C83E32;\n  --ag-sb-danger-soft: rgba(200, 62, 50, 0.11);\n  --ag-sb-text: var(--foreground, #1D1C1A);\n  --ag-sb-muted: var(--muted-foreground, #6B6760);\n  --ag-sb-border: var(--border, rgba(29, 28, 26, 0.12));\n  --ag-sb-menu-bg: #FCFBF8;\n  --ag-sb-menu-border: rgba(29, 28, 26, 0.12);\n  --ag-sb-menu-hover: rgba(29, 28, 26, 0.065);\n  --ag-sb-switch-track: rgba(29, 28, 26, 0.11);\n  --ag-sb-switch-border: rgba(29, 28, 26, 0.15);\n  --ag-sb-switch-on: #D97757;\n}\n\nhtml[data-ag-preset=\"native\"]:not([data-ag-theme-mode=\"dark\"]) body:not(.dark) {\n  /* Native light */\n  --ag-sb-accent: var(--primary, #0969da);\n  --ag-sb-accent-soft: color-mix(in srgb, var(--primary, #0969da) 16%, transparent);\n  --ag-sb-accent-soft-hover: color-mix(in srgb, var(--primary, #0969da) 24%, transparent);\n  --ag-sb-pending: var(--primary, #0969da);\n  --ag-sb-pending-dot: var(--warning, #9A6700);\n  --ag-sb-running: var(--muted-foreground, #656d76);\n  --ag-sb-danger: #CF222E;\n  --ag-sb-danger-soft: rgba(207, 34, 46, 0.1);\n  --ag-sb-text: var(--foreground, #1f2328);\n  --ag-sb-muted: var(--muted-foreground, #656d76);\n  --ag-sb-border: var(--border, color-mix(in srgb, var(--foreground, #1f2328) 12%, transparent));\n  --ag-sb-btn-hover: var(--sidebar-secondary, color-mix(in srgb, var(--foreground, #1f2328) 10%, transparent));\n  --ag-sb-menu-bg: var(--popover, var(--card, #ffffff));\n  --ag-sb-menu-border: var(--border, color-mix(in srgb, var(--foreground, #1f2328) 12%, transparent));\n  --ag-sb-menu-hover: color-mix(in srgb, var(--foreground, #1f2328) 6%, transparent);\n  --ag-sb-switch-track: color-mix(in srgb, var(--foreground, #1f2328) 14%, transparent);\n  --ag-sb-switch-border: color-mix(in srgb, var(--foreground, #1f2328) 16%, transparent);\n  --ag-sb-switch-on: var(--primary, #0969da);\n}\n\n:is(html[data-ag-theme-mode=\"dark\"] body, body.dark) {\n  /* Onyx dark (雾岚石青 × 淡琥珀) */\n  --ag-sb-accent: #6E9AA6;\n  --ag-sb-accent-soft: rgba(110, 154, 166, 0.22);\n  --ag-sb-accent-soft-hover: rgba(110, 154, 166, 0.3);\n  --ag-sb-pending: #86B0BC;\n  --ag-sb-pending-dot: #D6B475;\n  --ag-sb-running: #8B949E;\n  --ag-sb-danger: #F85149;\n  --ag-sb-danger-soft: rgba(248, 81, 73, 0.16);\n  --ag-sb-text: var(--foreground, #E6EDF3);\n  --ag-sb-muted: var(--muted-foreground, #8B949E);\n  --ag-sb-border: var(--border, rgba(255, 255, 255, 0.11));\n  --ag-sb-btn-hover: var(--sidebar-secondary, rgba(255, 255, 255, 0.11));\n  --ag-sb-menu-bg: #161B22;\n  --ag-sb-menu-border: rgba(255, 255, 255, 0.12);\n  --ag-sb-menu-hover: rgba(255, 255, 255, 0.08);\n  --ag-sb-menu-shadow: 0 14px 34px rgba(0, 0, 0, 0.56), 0 0 0 1px rgba(255, 255, 255, 0.08);\n  --ag-sb-switch-track: rgba(255, 255, 255, 0.12);\n  --ag-sb-switch-border: rgba(255, 255, 255, 0.15);\n  --ag-sb-switch-on: #5E95A4;\n}\n\n:is(\n  html[data-ag-dark-preset=\"claude-warm\"]:not([data-ag-preset=\"native\"])[data-ag-theme-mode=\"dark\"] body,\n  html[data-ag-dark-preset=\"claude-warm\"]:not([data-ag-preset=\"native\"]) body.dark\n) {\n  /* Claude Warm dark (陶土暖橙 × 暖金) */\n  --ag-sb-accent: #D97757;\n  --ag-sb-accent-soft: rgba(217, 119, 87, 0.22);\n  --ag-sb-accent-soft-hover: rgba(217, 119, 87, 0.3);\n  --ag-sb-pending: #E29578;\n  --ag-sb-pending-dot: #DFAF5F;\n  --ag-sb-running: #A39F98;\n  --ag-sb-danger: #E0735C;\n  --ag-sb-danger-soft: rgba(224, 115, 92, 0.18);\n  --ag-sb-text: var(--foreground, #ECEAE4);\n  --ag-sb-muted: var(--muted-foreground, #A39F98);\n  --ag-sb-border: var(--border, rgba(236, 234, 228, 0.11));\n  --ag-sb-menu-bg: #262420;\n  --ag-sb-menu-border: rgba(236, 234, 228, 0.12);\n  --ag-sb-menu-hover: rgba(236, 234, 228, 0.08);\n  --ag-sb-menu-shadow: 0 14px 36px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(236, 234, 228, 0.09);\n  --ag-sb-switch-track: rgba(236, 234, 228, 0.12);\n  --ag-sb-switch-border: rgba(236, 234, 228, 0.15);\n  --ag-sb-switch-on: #D97757;\n}\n\n:is(\n  html[data-ag-preset=\"native\"][data-ag-theme-mode=\"dark\"] body,\n  html[data-ag-preset=\"native\"] body.dark\n) {\n  /* Native dark */\n  --ag-sb-accent: var(--primary, #58a6ff);\n  --ag-sb-accent-soft: color-mix(in srgb, var(--primary, #58a6ff) 22%, transparent);\n  --ag-sb-accent-soft-hover: color-mix(in srgb, var(--primary, #58a6ff) 30%, transparent);\n  --ag-sb-pending: var(--primary, #79c0ff);\n  --ag-sb-pending-dot: var(--warning, #D29922);\n  --ag-sb-running: var(--muted-foreground, #a1a1aa);\n  --ag-sb-danger: #F85149;\n  --ag-sb-danger-soft: rgba(248, 81, 73, 0.16);\n  --ag-sb-text: var(--foreground, #f4f4f5);\n  --ag-sb-muted: var(--muted-foreground, #a1a1aa);\n  --ag-sb-border: var(--border, color-mix(in srgb, var(--foreground, #f4f4f5) 12%, transparent));\n  --ag-sb-btn-hover: var(--sidebar-secondary, color-mix(in srgb, var(--foreground, #f4f4f5) 12%, transparent));\n  --ag-sb-menu-bg: var(--popover, var(--card, #18181b));\n  --ag-sb-menu-border: var(--border, color-mix(in srgb, var(--foreground, #f4f4f5) 12%, transparent));\n  --ag-sb-menu-hover: color-mix(in srgb, var(--foreground, #f4f4f5) 8%, transparent);\n  --ag-sb-switch-track: color-mix(in srgb, var(--foreground, #f4f4f5) 15%, transparent);\n  --ag-sb-switch-border: color-mix(in srgb, var(--foreground, #f4f4f5) 16%, transparent);\n  --ag-sb-switch-on: var(--primary, #58a6ff);\n}\n\n/* ============================================================================\n * 1. Projects Header Bell Toggle & In-Place Grouped Recent View\n * ============================================================================ */\n\nbutton.ag-sb-recent-bell-btn[aria-pressed=\"true\"] {\n  background-color: var(--ag-sb-accent-soft) !important;\n  color: var(--ag-sb-accent) !important;\n  border-radius: 9999px !important;\n}\n\nbutton.ag-sb-recent-bell-btn[aria-pressed=\"true\"]:hover,\nbutton.ag-sb-recent-bell-btn[aria-pressed=\"true\"]:focus-visible {\n  background-color: var(--ag-sb-accent-soft-hover) !important;\n  color: var(--ag-sb-accent) !important;\n}\n\n.ag-sb-recent-title-label {\n  display: none;\n  font-family: inherit;\n}\n\n[data-testid=\"section-header\"][data-ag-sb-recent-mode=\"1\"] h2 > button {\n  display: none !important;\n}\n\n[data-testid=\"section-header\"][data-ag-sb-recent-mode=\"1\"] h2 > .ag-sb-recent-title-label {\n  display: inline-block;\n}\n\n/* When in Recent view, hide native virtualized project rows & reset virtual height */\n[data-testid=\"conversation-list-sidebar\"][data-ag-sb-recent-mode=\"1\"] > [data-ag-sb-list-root=\"1\"] {\n  height: auto !important;\n  min-height: 100%;\n}\n\n[data-testid=\"conversation-list-sidebar\"][data-ag-sb-recent-mode=\"1\"] > [data-ag-sb-list-root=\"1\"] > :not([data-ag-sb-sticky-hdr=\"1\"]):not(#ag-sb-recent-list-wrap) {\n  display: none !important;\n}\n\n#ag-sb-recent-list-wrap {\n  display: flex;\n  flex-direction: column;\n  padding: 2px 0 8px;\n  font-family: var(--font-sans, inherit);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-time-group {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-time-group + .ag-sb-time-group {\n  margin-top: 8px;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-time-group-label {\n  padding: 2px 8px 3px;\n  font-size: 0.75rem;\n  line-height: 1.3;\n  font-weight: var(--ag-ui-w-mid, 450);\n  color: var(--ag-sb-muted);\n  opacity: 0.72;\n  user-select: none;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row {\n  --ag-sb-row-bg: var(--sidebar, transparent);\n  position: relative;\n  display: flex;\n  flex-direction: row;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  width: 100%;\n  min-height: 32px;\n  padding: 6px 8px;\n  border: 0;\n  border-radius: 8px;\n  text-align: left;\n  font-family: inherit;\n  font-weight: var(--ag-ui-w-row, 400);\n  cursor: pointer;\n  user-select: none;\n  box-sizing: border-box;\n  transition: background-color 120ms ease;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row:hover,\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-menu-open=\"1\"] {\n  --ag-sb-row-bg: var(--sidebar-muted, rgba(128, 128, 128, 0.12));\n  background-color: var(--sidebar-muted, rgba(128, 128, 128, 0.12));\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-selected=\"true\"] {\n  --ag-sb-row-bg: var(--sidebar-secondary, rgba(128, 128, 128, 0.18));\n  background-color: var(--sidebar-secondary, rgba(128, 128, 128, 0.18));\n  font-weight: var(--ag-ui-w-sel, 520);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row-left {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex: 1 1 0%;\n  min-width: 0;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n  font-size: 0.8125rem;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"pending\"] {\n  color: var(--ag-sb-pending);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"running\"] {\n  color: var(--ag-sb-running);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"unread\"] {\n  color: var(--ag-sb-accent);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-pin-dot {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n  color: var(--ag-sb-accent);\n  opacity: 0.85;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-title {\n  flex: 1 1 0%;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 0.875rem;\n  line-height: 1.35;\n  color: var(--ag-sb-text);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-rename-input {\n  flex: 1 1 auto;\n  min-width: 0;\n  width: 100%;\n  height: 22px;\n  padding: 0 6px;\n  border-radius: 5px;\n  border: 1px solid var(--ag-sb-accent);\n  background: var(--ag-sb-menu-bg);\n  color: var(--ag-sb-text);\n  font-family: inherit;\n  font-size: 0.8125rem;\n  outline: none;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-project {\n  flex: 0 0 auto;\n  max-width: clamp(52px, 32%, 108px);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  text-align: right;\n  font-size: 0.75rem;\n  line-height: 1.3;\n  color: var(--ag-sb-muted);\n  opacity: 0.82;\n  transition: opacity 100ms ease;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row:hover .ag-sb-recent-project,\n#ag-sb-recent-list-wrap .ag-sb-recent-row:focus-within .ag-sb-recent-project,\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-menu-open=\"1\"] .ag-sb-recent-project,\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-renaming=\"1\"] .ag-sb-recent-project {\n  opacity: 0;\n}\n\n/* Native-matching hover action bar (Archive/Stop, Pin, More ⋮) */\n#ag-sb-recent-list-wrap .ag-sb-row-actions {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  right: 4px;\n  padding-left: 22px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 2px;\n  border-radius: 0 8px 8px 0;\n  background: linear-gradient(to right, transparent 0%, var(--ag-sb-row-bg) 28%);\n  opacity: 0;\n  pointer-events: none;\n  z-index: 4;\n  transition: opacity 100ms ease;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row:hover .ag-sb-row-actions,\n#ag-sb-recent-list-wrap .ag-sb-recent-row:focus-within .ag-sb-row-actions,\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-menu-open=\"1\"] .ag-sb-row-actions {\n  opacity: 1;\n  pointer-events: auto;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-renaming=\"1\"] .ag-sb-row-actions {\n  opacity: 0 !important;\n  pointer-events: none !important;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-row-act-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  border: 0;\n  border-radius: 6px;\n  background: transparent;\n  color: var(--ag-sb-muted);\n  cursor: pointer;\n  outline: none;\n  flex-shrink: 0;\n  transition: background-color 120ms ease, color 120ms ease;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-row-act-btn:hover,\n#ag-sb-recent-list-wrap .ag-sb-row-act-btn:focus-visible {\n  color: var(--ag-sb-text);\n  background-color: var(--ag-sb-btn-hover);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-row-act-btn[data-pinned=\"true\"] {\n  color: var(--ag-sb-accent);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-empty {\n  padding: 20px 8px;\n  text-align: center;\n  font-size: 0.8125rem;\n  color: var(--ag-sb-muted);\n  user-select: none;\n}\n\n/* ============================================================================\n * 2. Floating Native-Style Kebab Menu & Delete Confirmation Dialog\n * ============================================================================ */\n\n#ag-sb-kebab-menu,\n#ag-sb-kebab-submenu {\n  position: fixed;\n  z-index: 99990;\n  min-width: 168px;\n  padding: 4px;\n  border-radius: 10px;\n  border: 1px solid var(--ag-sb-menu-border);\n  background: var(--ag-sb-menu-bg);\n  color: var(--ag-sb-text);\n  box-shadow: var(--ag-sb-menu-shadow);\n  font-family: var(--font-sans, inherit);\n  font-size: 0.8125rem;\n  user-select: none;\n  box-sizing: border-box;\n}\n\n#ag-sb-kebab-submenu {\n  z-index: 99991;\n  min-width: 148px;\n}\n\n.ag-sb-menu-item {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  width: 100%;\n  padding: 6px 8px;\n  border: 0;\n  border-radius: 6px;\n  background: transparent;\n  color: var(--ag-sb-text);\n  font-family: inherit;\n  font-size: 0.8125rem;\n  line-height: 1.3;\n  text-align: left;\n  cursor: pointer;\n  outline: none;\n  transition: background-color 100ms ease, color 100ms ease;\n}\n\n.ag-sb-menu-item:hover,\n.ag-sb-menu-item:focus-visible,\n.ag-sb-menu-item[data-sub-open=\"1\"] {\n  background: var(--ag-sb-menu-hover);\n}\n\n.ag-sb-menu-item-left {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.ag-sb-menu-item-icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 15px;\n  height: 15px;\n  color: var(--ag-sb-muted);\n  flex-shrink: 0;\n}\n\n.ag-sb-menu-item[data-danger=\"1\"] {\n  color: var(--ag-sb-danger);\n}\n\n.ag-sb-menu-item[data-danger=\"1\"] .ag-sb-menu-item-icon {\n  color: var(--ag-sb-danger);\n}\n\n.ag-sb-menu-item[data-danger=\"1\"]:hover,\n.ag-sb-menu-item[data-danger=\"1\"]:focus-visible {\n  background: var(--ag-sb-danger-soft);\n}\n\n.ag-sb-menu-sep {\n  height: 1px;\n  margin: 4px 6px;\n  background: var(--ag-sb-menu-border);\n}\n\n.ag-sb-menu-arrow {\n  color: var(--ag-sb-muted);\n  opacity: 0.75;\n  flex-shrink: 0;\n}\n\n#ag-sb-delete-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 99995;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background: rgba(0, 0, 0, 0.36);\n  font-family: var(--font-sans, inherit);\n}\n\n#ag-sb-delete-dialog {\n  width: min(360px, calc(100vw - 32px));\n  padding: 16px 18px;\n  border-radius: 12px;\n  border: 1px solid var(--ag-sb-menu-border);\n  background: var(--ag-sb-menu-bg);\n  color: var(--ag-sb-text);\n  box-shadow: var(--ag-sb-menu-shadow);\n}\n\n#ag-sb-delete-dialog .ag-sb-dlg-title {\n  margin: 0 0 6px;\n  font-size: 0.9375rem;\n  font-weight: 600;\n}\n\n#ag-sb-delete-dialog .ag-sb-dlg-desc {\n  margin: 0 0 14px;\n  font-size: 0.8125rem;\n  line-height: 1.45;\n  color: var(--ag-sb-muted);\n  word-break: break-word;\n}\n\n#ag-sb-delete-dialog .ag-sb-dlg-actions {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n}\n\n#ag-sb-delete-dialog .ag-sb-dlg-btn {\n  padding: 5px 12px;\n  border-radius: 7px;\n  border: 1px solid var(--ag-sb-menu-border);\n  background: transparent;\n  color: var(--ag-sb-text);\n  font-family: inherit;\n  font-size: 0.8125rem;\n  cursor: pointer;\n}\n\n#ag-sb-delete-dialog .ag-sb-dlg-btn:hover {\n  background: var(--ag-sb-menu-hover);\n}\n\n#ag-sb-delete-dialog .ag-sb-dlg-btn[data-confirm=\"1\"] {\n  border-color: var(--ag-sb-danger);\n  background: var(--ag-sb-danger);\n  color: #FFFFFF;\n}\n\n/* ============================================================================\n * 3. Collapsed Project Folder Status Badges (inline right of project title,\n *    inside native pr-16 safe zone — zero overlap with native ⋮ and + buttons)\n * ============================================================================ */\n\n.ag-sb-folder-badges {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  margin-left: 6px;\n  flex-shrink: 0;\n  pointer-events: none;\n  font-family: var(--font-sans, inherit);\n}\n\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges,\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges span {\n  text-shadow: none !important;\n}\n\n.ag-sb-folder-badge,\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  font-size: 0.75rem;\n  line-height: 1;\n  font-variant-numeric: tabular-nums;\n  color: var(--ag-sb-text) !important;\n}\n\n.ag-sb-folder-badge[data-kind=\"pending\"],\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge[data-kind=\"pending\"] {\n  color: var(--ag-sb-pending) !important;\n}\n\n.ag-sb-folder-badge[data-kind=\"unread\"],\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge[data-kind=\"unread\"] {\n  color: var(--ag-sb-accent) !important;\n}\n\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge span {\n  color: inherit !important;\n}\n\n.ag-sb-folder-badge-count {\n  font-size: 0.75rem;\n  font-weight: 500;\n  opacity: 0.75;\n}\n\n.ag-sb-unread-halo {\n  background: var(--ag-sb-accent-soft);\n}\n\n.ag-sb-unread-core {\n  background: var(--ag-sb-accent);\n}\n\n.ag-sb-pending-dot {\n  background: var(--ag-sb-pending-dot);\n}\n\n.ag-sb-dot-pulse {\n  animation: agSbDotPulse 1.4s ease-in-out infinite;\n}\n\n@keyframes agSbDotPulse {\n  0%, 80%, 100% {\n    opacity: 0.25;\n    transform: scale(0.8);\n  }\n  40% {\n    opacity: 1;\n    transform: scale(1);\n  }\n}\n/* __AG_PLUGIN_SIDEBAR_ENHANCE_END__ */\n\n/* __AG_USER_STATUS_VISIBILITY_START__ */\n/* ============================================================================\n * Sidebar Status High-Visibility — Plan A: Precision Telemetry (信号灯塔)\n * Architecture: OOUX (pending > running > unread > idle) + Atomic + 3-Layer Tokens\n * 1) Running (进行中): 5px teal 0.95s clockwise chasing pulse + subtle row sweep shimmer\n * 2) Pending (提问/待处理): Only state with warm orange tint + 3px rail + 1.6s radar ping\n * 3) Unread (未阅读): Static 8.5px vivid cobalt dot + crisp halo + bold 600 title (zero loop)\n * Covers: Recent view, Collapsed project folder badges, Native sidebar & History rows\n * ============================================================================ */\n\n:root {\n  /* Layer 1: Primitive palette (WCAG 3:1 non-text / 4.5:1 text verified) */\n  --ag-st-p-teal-600: #0D9488;\n  --ag-st-p-teal-400: #2DD4BF;\n  --ag-st-p-orange-600: #EA580C;\n  --ag-st-p-orange-400: #FB923C;\n  --ag-st-p-blue-600: #2563EB;\n  --ag-st-p-blue-400: #60A5FA;\n\n  /* Layer 2: Semantic tokens (Light mode) */\n  --ag-st-running: var(--ag-st-p-teal-600);\n  --ag-st-running-glow: rgba(13, 148, 136, 0.52);\n  --ag-st-running-shimmer: rgba(13, 148, 136, 0.09);\n\n  --ag-st-pending: var(--ag-st-p-orange-600);\n  --ag-st-pending-tint: rgba(234, 88, 12, 0.075);\n\n  --ag-st-unread: var(--ag-st-p-blue-600);\n  --ag-st-unread-halo: rgba(37, 99, 235, 0.20);\n  --ag-st-unread-glow: rgba(37, 99, 235, 0.35);\n\n  /* Layer 3: Component tokens */\n  --ag-st-dot-run: 5px;\n  --ag-st-dot-pend: 6.5px;\n  --ag-st-dot-unread: 8.5px;\n  --ag-st-halo-unread: 15px;\n  --ag-st-rail-w: 3px;\n}\n\n:is(html[data-ag-theme-mode=\"dark\"] body, html.dark body, :root.dark body, body.dark, body.theme-dark, body[data-agy-theme].dark) {\n  /* Layer 2: Semantic tokens (Dark mode) */\n  --ag-st-running: var(--ag-st-p-teal-400);\n  --ag-st-running-glow: rgba(45, 212, 191, 0.62);\n  --ag-st-running-shimmer: rgba(45, 212, 191, 0.12);\n\n  --ag-st-pending: var(--ag-st-p-orange-400);\n  --ag-st-pending-tint: rgba(251, 146, 60, 0.125);\n\n  --ag-st-unread: var(--ag-st-p-blue-400);\n  --ag-st-unread-halo: rgba(96, 165, 250, 0.28);\n  --ag-st-unread-glow: rgba(96, 165, 250, 0.45);\n}\n\n/* Override agy-sidebar-enhance base variables across all presets */\nhtml body {\n  --ag-sb-running: var(--ag-st-running);\n  --ag-sb-pending: var(--ag-st-pending);\n  --ag-sb-pending-dot: var(--ag-st-pending);\n}\n\n/* --- Keyframes (GPU-composited transform/opacity only) --- */\n@keyframes agStatusRunDot {\n  0%, 100% {\n    opacity: 0.2;\n    transform: scale(0.64);\n    box-shadow: none;\n  }\n  26% {\n    opacity: 1;\n    transform: scale(1.28);\n    box-shadow: 0 0 6px var(--ag-st-running-glow);\n  }\n  58% {\n    opacity: 0.42;\n    transform: scale(0.84);\n    box-shadow: none;\n  }\n}\n\n@keyframes agStatusRunShimmer {\n  0% {\n    transform: translateX(-100%);\n  }\n  100% {\n    transform: translateX(220%);\n  }\n}\n\n@keyframes agStatusBgTerminalPulse {\n  0%, 100% {\n    opacity: 0.65;\n    transform: scale(0.96);\n  }\n  50% {\n    opacity: 1;\n    transform: scale(1.08);\n  }\n}\n\n@keyframes agStatusPendingPing {\n  0% {\n    transform: scale(0.9);\n    opacity: 0.85;\n  }\n  72% {\n    transform: scale(2.8);\n    opacity: 0;\n  }\n  100% {\n    transform: scale(2.8);\n    opacity: 0;\n  }\n}\n\n@keyframes agStatusPendingNudge {\n  0%, 78%, 100% {\n    transform: rotate(0deg);\n  }\n  83% {\n    transform: rotate(-11deg);\n  }\n  88% {\n    transform: rotate(9deg);\n  }\n  93% {\n    transform: rotate(-5deg);\n  }\n}\n\n/* ============================================================================\n * 1. Running (进行中) — 5px teal 0.95s chasing pulse + gentle row sweep shimmer\n * ============================================================================ */\n\nhtml body [data-testid=\"status-loading-spinner\"],\nhtml body [data-testid=\"ag-sb-status-loading-spinner\"] {\n  opacity: 1 !important;\n  color: var(--ag-st-running) !important;\n  grid-template-columns: repeat(2, var(--ag-st-dot-run)) !important;\n  gap: 2.5px !important;\n  overflow: visible !important;\n}\n\nhtml body [data-testid=\"status-loading-spinner\"] > span[data-agent-state-dot],\nhtml body [data-testid=\"ag-sb-status-loading-spinner\"] > span[data-agent-state-dot] {\n  width: var(--ag-st-dot-run) !important;\n  height: var(--ag-st-dot-run) !important;\n  color: var(--ag-st-running) !important;\n  background-color: var(--ag-st-running) !important;\n  animation-name: agStatusRunDot !important;\n  animation-duration: 0.95s !important;\n  animation-timing-function: ease-in-out !important;\n  animation-iteration-count: infinite !important;\n  will-change: transform, opacity;\n}\n\n/* Clockwise chasing order: TL(1) -> TR(2) -> BR(4) -> BL(3) */\nhtml body [data-testid=\"status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(1),\nhtml body [data-testid=\"ag-sb-status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(1) {\n  animation-delay: 0s !important;\n}\nhtml body [data-testid=\"status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(2),\nhtml body [data-testid=\"ag-sb-status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(2) {\n  animation-delay: -0.7125s !important;\n}\nhtml body [data-testid=\"status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(3),\nhtml body [data-testid=\"ag-sb-status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(3) {\n  animation-delay: -0.2375s !important;\n}\nhtml body [data-testid=\"status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(4),\nhtml body [data-testid=\"ag-sb-status-loading-spinner\"] > span[data-agent-state-dot]:nth-child(4) {\n  animation-delay: -0.475s !important;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"running\"],\n.ag-sb-folder-badge[data-kind=\"running\"],\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge[data-kind=\"running\"] {\n  color: var(--ag-st-running) !important;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"running\"] > svg,\n.ag-sb-folder-badge[data-kind=\"running\"] svg {\n  opacity: 1 !important;\n  stroke-width: 1.8 !important;\n  animation: agStatusBgTerminalPulse 1.3s ease-in-out infinite;\n}\n\n/* Running row: subtle horizontal sweep shimmer (keeps hover actions unclipped on native rows) */\n#ag-sb-recent-list-wrap .ag-sb-recent-row:has(.ag-sb-recent-status-slot[data-kind=\"running\"]) {\n  overflow: hidden;\n}\n\n[data-testid=\"conversation-list-sidebar\"] [data-testid=\"conversation-row-sidebar\"]:not(:hover):not(:focus-within):has([data-testid=\"status-loading-spinner\"]) {\n  overflow: hidden;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row:not([data-selected=\"true\"]):has(.ag-sb-recent-status-slot[data-kind=\"running\"])::after,\n[data-testid=\"conversation-list-sidebar\"] [data-testid=\"conversation-row-sidebar\"]:not([data-selected=\"true\"]):not(:hover):not(:focus-within):has([data-testid=\"status-loading-spinner\"])::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  width: 48%;\n  border-radius: inherit;\n  background: linear-gradient(90deg, transparent, var(--ag-st-running-shimmer), transparent);\n  pointer-events: none;\n  will-change: transform;\n  animation: agStatusRunShimmer 2.2s ease-in-out infinite;\n}\n\n/* ============================================================================\n * 2. Pending / Question (提问的 / 待处理) — #1 visual priority: warm tint + 3px rail + radar\n * ============================================================================ */\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"pending\"],\n.ag-sb-folder-badge[data-kind=\"pending\"],\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge[data-kind=\"pending\"] {\n  color: var(--ag-st-pending) !important;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"pending\"] svg,\n.ag-sb-folder-badge[data-kind=\"pending\"] svg {\n  opacity: 1 !important;\n  stroke-width: 1.85 !important;\n  transform-origin: center top;\n  animation: agStatusPendingNudge 3.0s ease-in-out infinite;\n}\n\nhtml body .ag-sb-pending-dot {\n  width: var(--ag-st-dot-pend) !important;\n  height: var(--ag-st-dot-pend) !important;\n  top: -1px !important;\n  right: -1px !important;\n  background-color: var(--ag-st-pending) !important;\n  box-shadow: 0 0 0 1.5px var(--ag-sb-row-bg, var(--sidebar, #FAFAFA)) !important;\n}\n\nhtml body .ag-sb-pending-dot::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-pending);\n  pointer-events: none;\n  animation: agStatusPendingPing 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\n/* Native pending / question icon with [data-testid=\"attention-dot\"] */\n[data-testid=\"conversation-list-sidebar\"] span:has(> [data-testid=\"attention-dot\"]) {\n  overflow: visible !important;\n}\n\n[data-testid=\"conversation-list-sidebar\"] span:has(> [data-testid=\"attention-dot\"]) svg {\n  opacity: 1 !important;\n  color: var(--ag-st-pending) !important;\n  transform-origin: center top;\n  animation: agStatusPendingNudge 3.0s ease-in-out infinite;\n}\n\nhtml body [data-testid=\"conversation-list-sidebar\"] [data-testid=\"attention-dot\"] {\n  width: var(--ag-st-dot-pend) !important;\n  height: var(--ag-st-dot-pend) !important;\n  top: -1px !important;\n  right: -1px !important;\n  background-color: var(--ag-st-pending) !important;\n  box-shadow: 0 0 0 1.5px var(--row-bg, var(--sidebar, #FAFAFA)) !important;\n}\n\nhtml body [data-testid=\"conversation-list-sidebar\"] [data-testid=\"attention-dot\"] > span {\n  display: none !important;\n}\n\nhtml body [data-testid=\"conversation-list-sidebar\"] [data-testid=\"attention-dot\"]::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-pending);\n  pointer-events: none;\n  animation: agStatusPendingPing 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\n/* Pending row: warm orange tint + 3px left rail + bold 600 title */\n#ag-sb-recent-list-wrap .ag-sb-recent-row:has(.ag-sb-recent-status-slot[data-kind=\"pending\"])::before,\n[data-testid=\"conversation-list-sidebar\"] [data-testid=\"conversation-row-sidebar\"]:has([data-testid=\"attention-dot\"])::before {\n  content: \"\";\n  position: absolute;\n  left: 2px;\n  top: 5px;\n  bottom: 5px;\n  width: var(--ag-st-rail-w);\n  border-radius: 999px;\n  background: var(--ag-st-pending);\n  pointer-events: none;\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row:not([data-selected=\"true\"]):not(:hover):has(.ag-sb-recent-status-slot[data-kind=\"pending\"]),\n[data-testid=\"conversation-list-sidebar\"] [data-testid=\"conversation-row-sidebar\"]:not([data-selected=\"true\"]):not(:hover):has([data-testid=\"attention-dot\"]) {\n  background-color: var(--ag-st-pending-tint);\n}\n\n#ag-sb-recent-list-wrap .ag-sb-recent-row:has(.ag-sb-recent-status-slot[data-kind=\"pending\"]) .ag-sb-recent-title,\nhtml body [data-testid=\"conversation-list-sidebar\"] [data-testid=\"conversation-row-sidebar\"]:has([data-testid=\"attention-dot\"]) span.truncate {\n  font-weight: 600 !important;\n  color: var(--foreground) !important;\n}\n\n/* ============================================================================\n * 3. Unread (未阅读的) — Calm static 8.5px cobalt dot + soft halo + bold title\n * ============================================================================ */\n\n#ag-sb-recent-list-wrap .ag-sb-recent-status-slot[data-kind=\"unread\"],\n.ag-sb-folder-badge[data-kind=\"unread\"],\nbutton[data-testid=\"project-header\"] .ag-sb-folder-badges .ag-sb-folder-badge[data-kind=\"unread\"] {\n  color: var(--ag-st-unread) !important;\n}\n\n/* Plugin unread dot (Recent view & Collapsed folders) */\nhtml body [data-testid=\"ag-sb-folder-unread-dot\"] .ag-sb-unread-halo {\n  width: var(--ag-st-halo-unread) !important;\n  height: var(--ag-st-halo-unread) !important;\n  background: var(--ag-st-unread-halo) !important;\n  animation: none !important;\n}\n\nhtml body [data-testid=\"ag-sb-folder-unread-dot\"] .ag-sb-unread-core {\n  width: var(--ag-st-dot-unread) !important;\n  height: var(--ag-st-dot-unread) !important;\n  background: var(--ag-st-unread) !important;\n  box-shadow: 0 0 5px var(--ag-st-unread-glow) !important;\n}\n\n/* Native unread dot ([data-testid=\"status-unread-dot\"]) */\nhtml body [data-testid=\"status-unread-dot\"] > div:first-child {\n  width: var(--ag-st-halo-unread) !important;\n  height: var(--ag-st-halo-unread) !important;\n  opacity: 1 !important;\n  background-color: var(--ag-st-unread-halo) !important;\n  animation: none !important;\n}\n\nhtml body [data-testid=\"status-unread-dot\"] > div:last-child {\n  width: var(--ag-st-dot-unread) !important;\n  height: var(--ag-st-dot-unread) !important;\n  background-color: var(--ag-st-unread) !important;\n  box-shadow: 0 0 5px var(--ag-st-unread-glow) !important;\n}\n\n/* Unread row: bold 600 title only (clean surface, zero background clutter) */\n#ag-sb-recent-list-wrap .ag-sb-recent-row:has(.ag-sb-recent-status-slot[data-kind=\"unread\"]) .ag-sb-recent-title,\nhtml body [data-testid=\"conversation-list-sidebar\"] [data-testid=\"conversation-row-sidebar\"]:has([data-testid=\"status-unread-dot\"]) span.truncate {\n  font-weight: 600 !important;\n  color: var(--foreground) !important;\n}\n\n/* Collapsed folder badge counts: clearer contrast */\n.ag-sb-folder-badge-count {\n  font-weight: 600 !important;\n  opacity: 0.95 !important;\n}\n\n/* ============================================================================\n * 4. Side Question (支线提问) 3-Surface Sync — Plan A Tokens\n *    ① Right aux tab  ② Top-right toggle button  ③ Left sidebar parent pill\n * ============================================================================ */\n\n@keyframes agStatusSqBtnPulse {\n  0% {\n    transform: scale(0.9);\n    opacity: 0.78;\n  }\n  75% {\n    transform: scale(2.45);\n    opacity: 0;\n  }\n  100% {\n    transform: scale(2.45);\n    opacity: 0;\n  }\n}\n\n/* ① Right aux panel side-question tabs */\n.agy-aux-tab[data-ag-sq-state] button[data-tab-id^=\"side_question__\"] .w-4.h-4 > svg {\n  display: none !important;\n}\n\n.ag-sq-tab-indicator {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  flex-shrink: 0;\n}\n\n.ag-sq-dot-grid {\n  display: grid;\n  grid-template-columns: repeat(2, 4.5px);\n  gap: 2.2px;\n  place-content: center;\n  width: 16px;\n  height: 16px;\n  overflow: visible;\n}\n\n.ag-sq-dot-grid > span {\n  display: block;\n  width: 4.5px;\n  height: 4.5px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-running) !important;\n  animation: agStatusRunDot 0.95s ease-in-out infinite;\n  will-change: transform, opacity;\n}\n\n.ag-sq-dot-grid > span:nth-child(1) { animation-delay: 0s; }\n.ag-sq-dot-grid > span:nth-child(2) { animation-delay: -0.7125s; }\n.ag-sq-dot-grid > span:nth-child(3) { animation-delay: -0.2375s; }\n.ag-sq-dot-grid > span:nth-child(4) { animation-delay: -0.475s; }\n\n.agy-aux-tab[data-ag-sq-state=\"running\"]::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  width: 55%;\n  border-radius: inherit;\n  background: linear-gradient(90deg, transparent, var(--ag-st-running-shimmer), transparent);\n  pointer-events: none;\n  will-change: transform;\n  animation: agStatusRunShimmer 2.2s ease-in-out infinite;\n}\n\n.agy-aux-tab[data-ag-sq-state=\"pending\"] {\n  background-color: var(--ag-st-pending-tint) !important;\n  box-shadow: inset 2.5px 0 0 var(--ag-st-pending);\n}\n\n.agy-aux-tab[data-ag-sq-state=\"pending\"] .agy-aux-tab-title,\n.agy-aux-tab[data-ag-sq-state=\"unread\"] .agy-aux-tab-title {\n  font-weight: 600 !important;\n  color: var(--foreground) !important;\n}\n\n.ag-sq-pend-wrap {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  color: var(--ag-st-pending) !important;\n}\n\n.ag-sq-pend-wrap svg {\n  transform-origin: center top;\n  animation: agStatusPendingNudge 3.0s ease-in-out infinite;\n}\n\n.ag-sq-pend-dot {\n  position: absolute;\n  top: -1px;\n  right: -1px;\n  width: 6px;\n  height: 6px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-pending) !important;\n  box-shadow: 0 0 0 1.5px var(--background, #FFFFFF);\n}\n\n.ag-sq-pend-dot::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-pending);\n  pointer-events: none;\n  animation: agStatusPendingPing 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\n.ag-sq-unread-wrap {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n}\n\n.ag-sq-unread-halo {\n  position: absolute;\n  width: 14px;\n  height: 14px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-unread-halo) !important;\n}\n\n.ag-sq-unread-core {\n  position: relative;\n  width: 8px;\n  height: 8px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-unread) !important;\n  box-shadow: 0 0 5px var(--ag-st-unread-glow);\n}\n\n/* ② Top-right side-panel toggle button badge */\nhtml body [data-testid=\"toggle-aux-sidebar\"][data-ag-sq-btn-state] {\n  position: relative !important;\n  overflow: visible !important;\n}\n\nhtml body [data-testid=\"toggle-aux-sidebar\"] .ag-sq-toggle-badge {\n  position: absolute;\n  top: 2px;\n  right: 2px;\n  width: 7.5px;\n  height: 7.5px;\n  border-radius: 9999px;\n  pointer-events: none;\n  box-shadow: 0 0 0 1.5px var(--background, #FFFFFF);\n  z-index: 2;\n}\n\nhtml body [data-testid=\"toggle-aux-sidebar\"] .ag-sq-toggle-badge[data-ag-sq-kind=\"running\"] {\n  background-color: var(--ag-st-running) !important;\n}\n\nhtml body [data-testid=\"toggle-aux-sidebar\"] .ag-sq-toggle-badge[data-ag-sq-kind=\"running\"]::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-running);\n  pointer-events: none;\n  animation: agStatusSqBtnPulse 1.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\nhtml body [data-testid=\"toggle-aux-sidebar\"] .ag-sq-toggle-badge[data-ag-sq-kind=\"pending\"] {\n  background-color: var(--ag-st-pending) !important;\n}\n\nhtml body [data-testid=\"toggle-aux-sidebar\"] .ag-sq-toggle-badge[data-ag-sq-kind=\"pending\"]::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-pending);\n  pointer-events: none;\n  animation: agStatusPendingPing 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\nhtml body [data-testid=\"toggle-aux-sidebar\"] .ag-sq-toggle-badge[data-ag-sq-kind=\"unread\"] {\n  background-color: var(--ag-st-unread) !important;\n  box-shadow: 0 0 0 1.5px var(--background, #FFFFFF), 0 0 5px var(--ag-st-unread-glow);\n}\n\n/* ③ Left sidebar parent row mini \"支线\" capsule */\nhtml body .ag-sq-row-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  height: 18px;\n  padding: 0 5.5px;\n  border-radius: 9999px;\n  font-size: 11px !important;\n  line-height: 1 !important;\n  font-weight: 600 !important;\n  flex-shrink: 0;\n  white-space: nowrap;\n  letter-spacing: 0.01em;\n  text-shadow: none !important;\n  transition: opacity 100ms ease;\n}\n\nhtml body [data-testid=\"conversation-row-sidebar\"] .ag-sq-row-pill {\n  margin-right: 4px;\n  pointer-events: none;\n}\n\nhtml body .ag-sq-row-pill .ag-sq-row-pill-label {\n  font-size: 11px !important;\n  font-weight: 600 !important;\n  color: inherit !important;\n  text-shadow: none !important;\n}\n\nhtml body .ag-sq-row-pill .ag-sq-row-pill-dot {\n  position: relative;\n  display: inline-block;\n  width: 6px;\n  height: 6px;\n  border-radius: 9999px;\n  flex-shrink: 0;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"running\"],\nhtml body [data-testid=\"conversation-row-sidebar\"] .ag-sq-row-pill[data-ag-sq-state=\"running\"] {\n  background-color: color-mix(in srgb, var(--ag-st-running) 12%, transparent) !important;\n  color: var(--ag-st-running) !important;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"running\"] .ag-sq-row-pill-dot {\n  background-color: var(--ag-st-running) !important;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"running\"] .ag-sq-row-pill-dot::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-running);\n  pointer-events: none;\n  animation: agStatusSqBtnPulse 1.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"pending\"],\nhtml body [data-testid=\"conversation-row-sidebar\"] .ag-sq-row-pill[data-ag-sq-state=\"pending\"] {\n  background-color: color-mix(in srgb, var(--ag-st-pending) 16%, transparent) !important;\n  color: var(--ag-st-pending) !important;\n  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ag-st-pending) 28%, transparent);\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"pending\"] .ag-sq-row-pill-dot {\n  background-color: var(--ag-st-pending) !important;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"pending\"] .ag-sq-row-pill-dot::after {\n  content: \"\";\n  position: absolute;\n  inset: -1px;\n  border-radius: 9999px;\n  background-color: var(--ag-st-pending);\n  pointer-events: none;\n  animation: agStatusPendingPing 1.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"unread\"],\nhtml body [data-testid=\"conversation-row-sidebar\"] .ag-sq-row-pill[data-ag-sq-state=\"unread\"] {\n  background-color: color-mix(in srgb, var(--ag-st-unread) 11%, transparent) !important;\n  color: var(--ag-st-unread) !important;\n}\n\nhtml body .ag-sq-row-pill[data-ag-sq-state=\"unread\"] .ag-sq-row-pill-dot {\n  background-color: var(--ag-st-unread) !important;\n}\n\n/* Dodge hover action buttons seamlessly on both Recent and Native rows */\n#ag-sb-recent-list-wrap .ag-sb-recent-row:hover .ag-sq-row-pill,\n#ag-sb-recent-list-wrap .ag-sb-recent-row:focus-within .ag-sq-row-pill,\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-menu-open=\"1\"] .ag-sq-row-pill,\n#ag-sb-recent-list-wrap .ag-sb-recent-row[data-renaming=\"1\"] .ag-sq-row-pill,\n[data-testid=\"conversation-row-sidebar\"]:hover .ag-sq-row-pill,\n[data-testid=\"conversation-row-sidebar\"]:focus-within .ag-sq-row-pill {\n  opacity: 0 !important;\n  pointer-events: none !important;\n}\n\n/* ============================================================================\n * 5. Power & Accessibility Guards (pause when window hidden / reduced motion)\n * ============================================================================ */\n\nhtml[data-ag-window-hidden=\"1\"] [data-testid=\"status-loading-spinner\"] > span,\nhtml[data-ag-window-hidden=\"1\"] [data-testid=\"ag-sb-status-loading-spinner\"] > span,\nhtml[data-ag-window-hidden=\"1\"] .ag-sb-recent-row::after,\nhtml[data-ag-window-hidden=\"1\"] [data-testid=\"conversation-row-sidebar\"]::after,\nhtml[data-ag-window-hidden=\"1\"] .ag-sb-pending-dot::after,\nhtml[data-ag-window-hidden=\"1\"] [data-testid=\"attention-dot\"]::after,\nhtml[data-ag-window-hidden=\"1\"] .ag-sb-recent-status-slot svg,\nhtml[data-ag-window-hidden=\"1\"] [data-testid=\"conversation-list-sidebar\"] span:has(> [data-testid=\"attention-dot\"]) svg,\nhtml[data-ag-window-hidden=\"1\"] .ag-sq-dot-grid > span,\nhtml[data-ag-window-hidden=\"1\"] .agy-aux-tab::after,\nhtml[data-ag-window-hidden=\"1\"] .ag-sq-pend-dot::after,\nhtml[data-ag-window-hidden=\"1\"] .ag-sq-pend-wrap svg,\nhtml[data-ag-window-hidden=\"1\"] .ag-sq-toggle-badge::after,\nhtml[data-ag-window-hidden=\"1\"] .ag-sq-row-pill-dot::after {\n  animation-play-state: paused !important;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .ag-sb-recent-row::after,\n  [data-testid=\"conversation-row-sidebar\"]::after,\n  .ag-sb-pending-dot::after,\n  [data-testid=\"attention-dot\"]::after,\n  #ag-sb-recent-list-wrap .ag-sb-recent-status-slot svg,\n  [data-testid=\"conversation-list-sidebar\"] span:has(> [data-testid=\"attention-dot\"]) svg,\n  .agy-aux-tab::after,\n  .ag-sq-pend-dot::after,\n  .ag-sq-pend-wrap svg,\n  .ag-sq-toggle-badge::after,\n  .ag-sq-row-pill-dot::after {\n    animation: none !important;\n  }\n}\n/* __AG_USER_STATUS_VISIBILITY_END__ */\n\n\n#ag-sb-recent-list-wrap .ag-sb-row-act-btn.ag-sb-act-mark-read:hover,\n#ag-sb-recent-list-wrap .ag-sb-row-act-btn.ag-sb-act-mark-read:focus-visible {\n  color: var(--ag-st-unread, var(--primary, #2563EB));\n}\n\n/* __AG_USER_SESSION_MODES_START__ */\n/* ============================================================================\n * Clickable Session Mode Pills (Ponytail / ADHD) + Action Toast\n * Ported from Kiasma1/antigravity-codex-theme for chuanban-antigravity-theme-patch\n * ============================================================================ */\n#ag-session-modes {\n  --ag-sm-on-bg: rgba(16, 185, 129, 0.12);\n  --ag-sm-on-bd: rgba(16, 185, 129, 0.28);\n  --ag-sm-on-fg: #047857;\n  --ag-sm-on-dot: #10b981;\n  --ag-sm-on-hover-bg: rgba(16, 185, 129, 0.2);\n  --ag-sm-on-hover-bd: rgba(16, 185, 129, 0.45);\n  --ag-sm-off-bg: rgba(15, 23, 42, 0.05);\n  --ag-sm-off-bd: rgba(15, 23, 42, 0.14);\n  --ag-sm-off-fg: #525866;\n  --ag-sm-off-dot: #94a3b8;\n  --ag-sm-off-hover-bg: rgba(15, 23, 42, 0.10);\n  --ag-sm-off-hover-bd: rgba(15, 23, 42, 0.24);\n\n  margin-left: auto;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex-shrink: 0;\n  user-select: none;\n  font-family: var(--font-sans, Inter, -apple-system, BlinkMacSystemFont, \"PingFang SC\", system-ui, sans-serif);\n}\n\n#ag-session-modes[data-positioned=\"inline-bar\"] {\n  position: static;\n  margin-left: 0;\n  width: 100%;\n  justify-content: flex-end;\n  padding: 2px 4px 2px;\n}\n\n#ag-session-modes[data-positioned=\"sibling\"] {\n  position: absolute;\n  right: 12px;\n  transform: translateY(-50%);\n  z-index: 2;\n}\n\n#ag-session-modes[hidden] {\n  display: none !important;\n}\n\n:is(html[data-ag-theme-mode=\"dark\"], html.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) #ag-session-modes {\n  --ag-sm-on-bg: rgba(52, 211, 153, 0.14);\n  --ag-sm-on-bd: rgba(52, 211, 153, 0.3);\n  --ag-sm-on-fg: #6ee7b7;\n  --ag-sm-on-dot: #34d399;\n  --ag-sm-on-hover-bg: rgba(52, 211, 153, 0.24);\n  --ag-sm-on-hover-bd: rgba(52, 211, 153, 0.5);\n  --ag-sm-off-bg: rgba(255, 255, 255, 0.06);\n  --ag-sm-off-bd: rgba(255, 255, 255, 0.14);\n  --ag-sm-off-fg: #a1a1aa;\n  --ag-sm-off-dot: #71717a;\n  --ag-sm-off-hover-bg: rgba(255, 255, 255, 0.12);\n  --ag-sm-off-hover-bd: rgba(255, 255, 255, 0.24);\n}\n\n#ag-session-modes .ag-sm-pill {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  height: 20px;\n  padding: 0 8px 0 6px;\n  border-radius: 999px;\n  border: 1px solid var(--ag-sm-off-bd);\n  background: var(--ag-sm-off-bg);\n  color: var(--ag-sm-off-fg);\n  font-size: 10.5px;\n  font-weight: 600;\n  line-height: 1;\n  letter-spacing: 0.01em;\n  white-space: nowrap;\n  cursor: pointer;\n  outline: none;\n  -webkit-tap-highlight-color: transparent;\n  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out, opacity 140ms ease-out, transform 120ms ease-out;\n}\n\n#ag-session-modes .ag-sm-pill::after {\n  content: \"\";\n  position: absolute;\n  inset: -4px -2px;\n}\n\n@media (hover: hover) {\n  #ag-session-modes .ag-sm-pill:hover {\n    background: var(--ag-sm-off-hover-bg);\n    border-color: var(--ag-sm-off-hover-bd);\n  }\n  #ag-session-modes .ag-sm-pill[data-state=\"on\"]:hover {\n    background: var(--ag-sm-on-hover-bg);\n    border-color: var(--ag-sm-on-hover-bd);\n  }\n}\n\n#ag-session-modes .ag-sm-pill:focus-visible {\n  background: var(--ag-sm-off-hover-bg);\n  border-color: var(--ag-sm-off-hover-bd);\n  outline: 2px solid var(--primary, #1d64d8);\n  outline-offset: 2px;\n}\n\n#ag-session-modes .ag-sm-pill:active {\n  transform: scale(0.96);\n}\n\n#ag-session-modes .ag-sm-pill[data-state=\"on\"] {\n  background: var(--ag-sm-on-bg);\n  border-color: var(--ag-sm-on-bd);\n  color: var(--ag-sm-on-fg);\n}\n\n#ag-session-modes .ag-sm-pill[data-state=\"on\"]:focus-visible {\n  background: var(--ag-sm-on-hover-bg);\n  border-color: var(--ag-sm-on-hover-bd);\n}\n\n#ag-session-modes .ag-sm-pill[data-state=\"loading\"] {\n  opacity: 0.45;\n  cursor: default;\n}\n\n#ag-session-modes .ag-sm-pill[data-disabled=\"true\"] {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n\n#ag-session-modes .ag-sm-dot {\n  width: 5px;\n  height: 5px;\n  border-radius: 50%;\n  flex-shrink: 0;\n  background: var(--ag-sm-off-dot);\n}\n\n#ag-session-modes .ag-sm-pill[data-state=\"on\"] .ag-sm-dot {\n  background: var(--ag-sm-on-dot);\n}\n\n#ag-u-toast {\n  position: fixed;\n  left: 50%;\n  bottom: 20px;\n  z-index: 2147483640;\n  transform: translateX(-50%) translateY(8px);\n  max-width: min(420px, calc(100vw - 32px));\n  padding: 6px 12px;\n  border-radius: 999px;\n  border: 1px solid rgba(15, 23, 42, 0.12);\n  background: rgba(24, 24, 27, 0.92);\n  color: #f9fafb;\n  font-family: var(--font-sans, Inter, -apple-system, BlinkMacSystemFont, \"PingFang SC\", system-ui, sans-serif);\n  font-size: 11.5px;\n  font-weight: 500;\n  line-height: 1.3;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  box-shadow: 0 8px 24px -4px rgba(15, 23, 42, 0.28);\n  opacity: 0;\n  pointer-events: none;\n  transition: opacity 160ms ease, transform 160ms ease;\n}\n\n#ag-u-toast[data-visible=\"true\"] {\n  opacity: 1;\n  transform: translateX(-50%) translateY(0);\n}\n\n#ag-u-toast[data-tone=\"warn\"] {\n  background: rgba(146, 64, 14, 0.94);\n  border-color: rgba(251, 191, 36, 0.35);\n}\n\n:is(html[data-ag-theme-mode=\"dark\"], html.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) #ag-u-toast {\n  background: rgba(236, 236, 239, 0.95);\n  color: #141417;\n  border-color: rgba(255, 255, 255, 0.2);\n}\n\n:is(html[data-ag-theme-mode=\"dark\"], html.dark, body.dark, body.theme-dark, body[data-agy-theme].dark) #ag-u-toast[data-tone=\"warn\"] {\n  background: rgba(180, 83, 9, 0.95);\n  color: #fffbeb;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #ag-session-modes *,\n  #ag-u-toast {\n    animation-duration: 0.01ms !important;\n    animation-iteration-count: 1 !important;\n    transition-duration: 0.01ms !important;\n  }\n}\n/* __AG_USER_SESSION_MODES_END__ */";
  let styleEl = document.getElementById(STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.setAttribute('data-agy-sc-version', VERSION);
    (document.head || document.documentElement).appendChild(styleEl);
  }
  if (styleEl.textContent !== CSS_TEXT) styleEl.textContent = CSS_TEXT;

  window.__agySidebarCompanionCleanup = function () {
    for (let i = cleanups.length - 1; i >= 0; i--) {
      try { cleanups[i](); } catch {}
    }
    cleanups.length = 0;
    try { document.getElementById(STYLE_ID)?.remove(); } catch {}
    try { delete window.__agySidebarCompanionVersion; } catch { window.__agySidebarCompanionVersion = null; }
  };
  window.__agySidebarCompanionVersion = VERSION;

/* __AG_PLUGIN_SIDEBAR_ENHANCE_START__ */
/**
 * agy-sidebar-enhance — Standalone user/custom.js plugin for chuanban-antigravity-theme-patch >= 6.0.0
 *
 * Features:
 * - Bell toggle icon in the "Projects" sidebar header that switches the entire Projects list
 *   in-place to a DSH-style time-grouped "Recent" view (top 15 conversations grouped by
 *   Active / Today / Yesterday / Earlier, single-line title + right-aligned project name).
 * - Full native-parity hover action bar on every Recent row (Archive/Stop, Pin/Unpin, More ⋮)
 *   plus right-click & kebab menu matching Antigravity's native menu (Rename, Pin/Unpin,
 *   Mark Read/Unread, Copy Name/ID/Project, Split Right/Down, Archive, Delete).
 * - Collapsed project folder status badges (aggregated pending / running / unread indicators).
 * - Independent switches in Settings -> Appearance, synced across windows via localStorage.
 * - Full chuanban 5-theme palette, font stack & [ EN | 中文 ] language sync.
 *
 * Credits (MIT License):
 * - Sidebar Redux/Fiber state & Recent/Folder-Status logic adapted from fxzer/agy-kit (src/folder-status.js, src/recent-section.js).
 * - chuanban user/ layer plugin & Appearance settings pattern adapted from ghang/ghang-antigravity-local-ui.
 */
(function (ctx) {
  'use strict';

  try {
    if (typeof window.__ag_teardown_sidebar_enhance_fn === 'function') {
      window.__ag_teardown_sidebar_enhance_fn();
    }
  } catch (e) {}

  const PREFS_STORAGE_KEY = 'ag_sidebar_enhance_prefs_v1';
  const RECENT_LIMIT = 15;
  const RECENT_LIST_WRAP_ID = 'ag-sb-recent-list-wrap';
  const KEBAB_MENU_ID = 'ag-sb-kebab-menu';
  const KEBAB_SUBMENU_ID = 'ag-sb-kebab-submenu';
  const DELETE_BACKDROP_ID = 'ag-sb-delete-backdrop';
  const RECENT_MODE_ATTR = 'data-ag-sb-recent-mode';
  const LIST_ROOT_ATTR = 'data-ag-sb-list-root';
  const STICKY_HDR_ATTR = 'data-ag-sb-sticky-hdr';
  const STATE_WATCH_INTERVAL_MS = 1500;

  const CASCADE_STATUS = { UNSPECIFIED: 0, IDLE: 1, RUNNING: 2, CANCELING: 3, BUSY: 4 };
  const IGNORED_TRAJECTORY_TYPES = new Set([21, 22, 23]);

  const COPY = {
    en: {
      title: 'Recent',
      aria: 'Recent conversations',
      empty: 'No recent conversations',
      toggleToRecent: 'Switch to Unread & Recent',
      toggleToProjects: 'Back to Projects',
      groupActive: 'Active',
      groupUnread: 'Unread',
      groupToday: 'Today',
      groupYesterday: 'Yesterday',
      groupEarlier: 'Earlier',
      pendingLabel: 'action required',
      runningLabel: 'running',
      unreadLabel: 'unread',
      actMarkRead: 'Mark as read',
      actArchive: 'Archive conversation',
      actStop: 'Stop execution',
      actPin: 'Pin conversation',
      actUnpin: 'Unpin conversation',
      actMore: 'More options',
      menuRename: 'Rename',
      menuPin: 'Pin',
      menuUnpin: 'Unpin',
      menuMarkUnread: 'Mark Unread',
      menuMarkRead: 'Mark Read',
      menuCopy: 'Copy',
      menuCopyName: 'Conversation Name',
      menuCopyId: 'Conversation ID',
      menuCopyProject: 'Project Name',
      menuSplit: 'Split',
      menuSplitRight: 'Split Right',
      menuSplitDown: 'Split Down',
      menuArchive: 'Archive',
      menuDelete: 'Delete',
      deleteTitle: 'Delete conversation?',
      deleteDesc: (name) => `Delete "${name}" permanently? This cannot be undone.`,
      cancel: 'Cancel',
      confirmDelete: 'Delete',
      recentSettingLabel: 'Sidebar Recent Toggle',
      recentSettingDesc: 'Add bell icon in Projects header to switch to grouped top 15 recent tasks',
      folderSettingLabel: 'Collapsed Project Badges',
      folderSettingDesc: 'Show pending, running & unread badges on collapsed projects'
    },
    zh: {
      title: '最近',
      aria: '最近任务',
      empty: '暂无最近对话',
      toggleToRecent: '切换为未读与最近任务',
      toggleToProjects: '返回项目管理',
      groupActive: '进行中',
      groupUnread: '未读',
      groupToday: '今天',
      groupYesterday: '昨天',
      groupEarlier: '更早',
      pendingLabel: '待处理',
      runningLabel: '运行中',
      unreadLabel: '已完成未读',
      actMarkRead: '标为已读',
      actArchive: '归档对话',
      actStop: '停止执行',
      actPin: '置顶对话',
      actUnpin: '取消置顶',
      actMore: '更多选项',
      menuRename: '重命名',
      menuPin: '置顶',
      menuUnpin: '取消置顶',
      menuMarkUnread: '标记为未读',
      menuMarkRead: '标记为已读',
      menuCopy: '复制',
      menuCopyName: '对话名称',
      menuCopyId: '对话 ID',
      menuCopyProject: '项目名称',
      menuSplit: '分屏打开',
      menuSplitRight: '向右分屏',
      menuSplitDown: '向下分屏',
      menuArchive: '归档',
      menuDelete: '删除',
      deleteTitle: '删除对话？',
      deleteDesc: (name) => `确定永久删除「${name}」吗？此操作无法撤销。`,
      cancel: '取消',
      confirmDelete: '删除',
      recentSettingLabel: '侧边栏最近任务切换',
      recentSettingDesc: '在项目管理右侧新增小铃铛图标，点击切换为按时间分组的最近 15 条任务',
      folderSettingLabel: '折叠项目状态角标',
      folderSettingDesc: '项目折叠时聚合显示待授权、运行中与已完成未读角标'
    }
  };

  // Native Material Symbols SVGs (0 -960 960 960) matching Antigravity 2.35.0
  const BELL_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M180-210v-60h70v-290q0-88 53.5-154.5T440-802v-28q0-17 11.5-28.5T480-870q17 0 28.5 11.5T520-830v28q83 21 136.5 87.5T710-560v290h70v60H180Zm300-300Zm0 410q-33 0-56.5-23.5T400-180h160q0 33-23.5 56.5T480-100ZM310-270h340v-290q0-71-49.5-120.5T480-730q-71 0-120.5 49.5T310-560v290Z"/></svg>';
  const MARK_READ_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/></svg>';
  const ARCHIVE_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-256.16L626.15-402.31L584-444.46l-74,74v-178H450v178l-74-74l-42.15,42.15L480-256.16ZM200-643.85v431.54q0,5.39 3.46,8.85t8.85,3.46H747.69q5.39,0 8.85-3.46t3.46-8.85V-643.85H200ZM215.39-140q-29.92,0-52.65-22.73T140-215.39V-679.77q0-12.85 4.12-24.5t12.35-21.5l56.15-67.92q9.85-12.85 24.62-19.58T268.46-820h422.3q16.46,0 31.42,6.73T747-793.69L803.54-725q8.23,9.85 12.35,21.69T820-678.61v463.23q0,29.92-22.73,52.65T744.61-140H215.39Zm0.23-563.84H744l-43.62-51.92q-1.92-1.92-4.42-3.08T690.77-760H268.85q-2.69,0-5.19,1.15t-4.42,3.08l-43.62,51.92Z"/></svg>';
  const STOP_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M330-330H630V-630H330v300ZM480-100q-79,0-148.5-30t-121-81.5T130-332T100-480t30-148.5t81.5-121T332-830T480-860t148.5,30t121,81.5T830-628T860-480t-30,148.5t-81.5,121T628-130T480-100Zm0-60q134,0 227-93t93-227t-93-227t-227-93t-227,93t-93,227t93,227t227,93Z"/></svg>';
  const PIN_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M620-471.54L691.54-400v60H510v220L480-90l-30-30V-340H268.46v-60L340-471.54V-760H300v-60H660v60H620v288.46ZM354-400H606l-46-46V-760H400v314l-46,46Z"/></svg>';
  const UNPIN_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M620-528l-60-60v-172H400v12l-60-60v-12h320v60h-40v232Zm178 444L542-340h-32v220l-30 30-30-30v-220H268v-60l72-72v-120L98-834l42-42 700 700-42 42ZM354-400h128l-82-82v36l-46 46Z"/></svg>';
  const PIN_SM_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M620-471.54L691.54-400v60H510v220L480-90l-30-30V-340H268.46v-60L340-471.54V-760H300v-60H660v60H620v288.46ZM354-400H606l-46-46V-760H400v314l-46,46Z"/></svg>';
  const KEBAB_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-189.23q-24.75,0-42.37-17.62T420-249.23t17.62-42.37T480-309.23t42.37,17.62T540-249.23t-17.62,42.37T480-189.23ZM480-420q-24.75,0-42.37-17.62T420-480t17.62-42.37T480-540t42.37,17.62T540-480t-17.62,42.37T480-420Zm0-230.77q-24.75,0-42.37-17.62T420-710.77t17.62-42.37T480-770.77t42.37,17.62T540-710.77t-17.62,42.37T480-650.77Z"/></svg>';
  const RENAME_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Z"/></svg>';
  const MAIL_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm320-280L160-640v400h640v-400L480-440Zm0-80 320-200H160l320 200Z"/></svg>';
  const COPY_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Z"/></svg>';
  const SPLIT_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm240-80v-560H200v560h240Zm80 0h240v-560H520v560Z"/></svg>';
  const DELETE_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360Z"/></svg>';
  const CHEVRON_RIGHT_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" class="ag-sb-menu-arrow"><path d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z"/></svg>';

  const DEFAULT_ICON_BTN_CLASS =
    'agy-button agy-button-icon-sm inline-flex items-center font-medium transition-colors select-none outline-none cursor-pointer justify-center disabled:opacity-50 bg-transparent text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:text-foreground focus-visible:bg-secondary h-5 w-5 shrink-0 flex items-center justify-center rounded-md hover:bg-sidebar-secondary';

  function normalizeBoolPref(val, fallback = true) {
    if (typeof val === 'boolean') return val;
    if (val === 'false' || val === '0' || val === 0 || val === 'off') return false;
    if (val === 'true' || val === '1' || val === 1 || val === 'on') return true;
    return fallback;
  }

  function isZhLang() {
    try {
      const attr = String(document.documentElement?.getAttribute?.('data-ag-lang') || '').trim().toLowerCase();
      if (attr) {
        if (attr === 'en' || attr.startsWith('en-')) return false;
        if (attr.startsWith('zh')) return true;
        return false;
      }
    } catch (e) {}
    if (ctx?.modules?.i18n === false) return false;
    try {
      const inst = String(ctx?.config?.installedLocale || '').trim().toLowerCase();
      if (inst === 'none' || inst === 'en' || inst.startsWith('en-')) return false;
      if (inst.startsWith('zh')) return true;
    } catch (e) {}
    if (typeof document === 'object') {
      const hdr = document.querySelector?.('[data-testid="section-header"]');
      const hdrText = (hdr?.textContent || '').trim() || (hdr?.getAttribute?.('data-title') || '');
      if (hdrText) return /[\u4e00-\u9fff]/.test(hdrText);
      const setTxt = (document.querySelector?.('[data-testid="settings-button"]')?.textContent || '').trim();
      if (setTxt) return /[\u4e00-\u9fff]/.test(setTxt);
      const lang = document.documentElement?.lang || '';
      if (lang) return /^zh/i.test(lang);
    }
    return true;
  }

  function getCopy(zh = isZhLang()) {
    return zh ? COPY.zh : COPY.en;
  }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  }

  function secondsOf(ts) {
    if (!ts) return 0;
    if (typeof ts === 'number') return ts;
    if (ts.seconds !== undefined && ts.seconds !== null) return Number(ts.seconds) || 0;
    return 0;
  }

  function resolvePendingKind(waitingStep) {
    const tool = String(waitingStep?.metadata?.toolCall?.name || '').split(':').pop();
    if (tool === 'ask_permission') {
      try {
        const args = JSON.parse(waitingStep?.metadata?.toolCall?.argumentsJson || '{}');
        if (args.command || args.CommandLine) return 'terminal';
        if (args.read_file || args.write_file || args.Path || args.AbsolutePath || args.TargetFile) return 'file';
      } catch (e) {}
      return 'lock';
    }
    if (/run_command|command/i.test(tool)) return 'terminal';
    if (/question|ask_user/i.test(tool)) return 'bell';
    return 'bell';
  }

  function isHiddenConversation(id, summary) {
    if (!id || !summary) return true;
    if (summary.annotations?.archived) return true;
    const meta = summary.trajectoryMetadata;
    if (meta?.parentConversationId) return true;
    if (meta?.isBattleModeFork) return true;
    if (meta?.sourceMetadata?.hideFromConversationList) return true;
    if (meta?.rootConversationId && meta.rootConversationId !== id && !summary.forkParentConversationId) return true;
    if (IGNORED_TRAJECTORY_TYPES.has(summary.trajectoryType)) return true;
    return false;
  }

  function classifyConversation(id, summary, state, activeCascadeId, hasFocus = true) {
    if (isHiddenConversation(id, summary)) return null;

    const summaries = state?.trajectorySummaries?.summaries || {};
    const indexes = state?.trajectorySummaries?.indexes;
    let waitingStep = summary.waitingSteps?.[0] || null;
    const rawChildren = indexes?.byParent?.[id];
    if (!waitingStep && rawChildren) {
      const childIds =
        typeof rawChildren[Symbol.iterator] === 'function'
          ? rawChildren
          : typeof rawChildren === 'object'
            ? Object.keys(rawChildren)
            : [];
      for (const childId of childIds) {
        const child = summaries[childId];
        if (child?.waitingSteps?.length) {
          waitingStep = child.waitingSteps[0];
          break;
        }
      }
    }
    if (waitingStep) {
      return {
        kind: 'pending',
        subkind: resolvePendingKind(waitingStep),
        title: summary.annotations?.title || summary.summary || id
      };
    }

    const status = summary.status ?? CASCADE_STATUS.UNSPECIFIED;
    const isWorking =
      !summary.killed &&
      (status === CASCADE_STATUS.RUNNING ||
        status === CASCADE_STATUS.BUSY ||
        status === CASCADE_STATUS.CANCELING ||
        !!summary.hasRunningSubagents);
    const isBackgroundWorking =
      !summary.killed &&
      (status === CASCADE_STATUS.IDLE || status === CASCADE_STATUS.UNSPECIFIED) &&
      !summary.hasRunningSubagents &&
      !!summary.notFullyIdle;

    if (isWorking || isBackgroundWorking) {
      return {
        kind: 'running',
        subkind: isWorking ? 'loading' : 'background',
        title: summary.annotations?.title || summary.summary || id
      };
    }

    if (!summary.notFullyIdle) {
      const marked = !!summary.annotations?.markedAsUnread;
      const isCurrentFocused = activeCascadeId === id && hasFocus;
      if (marked || !isCurrentFocused) {
        const lastMod = secondsOf(summary.lastModifiedTime);
        const remoteView = secondsOf(summary.annotations?.lastUserViewTime);
        const localView = Number(state?.conversation?.localLastViewedTimes?.[id] || 0);
        const viewedAt = Math.max(remoteView, localView);
        if (marked || (lastMod > 0 && lastMod > viewedAt)) {
          return {
            kind: 'unread',
            subkind: 'dot',
            title: summary.annotations?.title || summary.summary || id
          };
        }
      }
    }

    return null;
  }

  function aggregateProject(conversationIds, state, activeCascadeId, hasFocus = true, zh = isZhLang()) {
    const summaries = state?.trajectorySummaries?.summaries || {};
    const buckets = {
      pending: { kind: 'pending', count: 0, subkind: null, titles: [] },
      running: { kind: 'running', count: 0, subkind: null, titles: [] },
      unread: { kind: 'unread', count: 0, subkind: 'dot', titles: [] }
    };
    const seen = new Set();

    for (const id of conversationIds || []) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      if (summaries[id]?.annotations?.pinned) continue;
      const item = classifyConversation(id, summaries[id], state, activeCascadeId, hasFocus);
      if (!item) continue;
      const b = buckets[item.kind];
      b.count += 1;
      if (!b.subkind || item.subkind === 'loading') b.subkind = item.subkind;
      if (b.titles.length < 3 && item.title) b.titles.push(item.title);
    }

    const active = ['pending', 'running', 'unread'].map((k) => buckets[k]).filter((b) => b.count > 0);
    if (!active.length) return { badges: [], summaryText: '', tooltipText: '', all: [] };

    const t = getCopy(zh);
    const labels = { pending: t.pendingLabel, running: t.runningLabel, unread: t.unreadLabel };
    const summaryText = active
      .map((b) => (zh ? `${b.count} 个${labels[b.kind]}` : `${b.count} ${labels[b.kind]}`))
      .join(' · ');
    const detailLines = active.flatMap((b) => b.titles.map((title) => `${labels[b.kind]}: ${title}`)).slice(0, 4);
    const tooltipText = detailLines.length ? `${summaryText}\n${detailLines.join('\n')}` : summaryText;

    return {
      badges: active.slice(0, 2),
      all: active,
      summaryText,
      tooltipText
    };
  }

  function renderBadgeIcon(kind, subkind) {
    if (kind === 'unread') {
      return '<span aria-hidden="true" data-testid="ag-sb-folder-unread-dot" class="relative inline-flex items-center justify-center shrink-0" style="width:16px;height:16px"><span class="ag-sb-unread-halo absolute rounded-full" style="width:12px;height:12px"></span><span class="ag-sb-unread-core rounded-full" style="width:6px;height:6px"></span></span>';
    }
    if (kind === 'running') {
      if (subkind === 'background') {
        return '<svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" class="opacity-70 shrink-0"><path d="M3.7 5.2L6.7 8L3.7 10.8"/><path d="M8.3 10.8H12.3"/></svg>';
      }
      return '<span aria-hidden="true" data-testid="ag-sb-status-loading-spinner" class="grid place-content-center shrink-0 opacity-70" style="width:16px;height:16px;grid-template-columns:repeat(2,4px);gap:2px"><span data-agent-state-dot="" class="ag-sb-dot-pulse rounded-full bg-current" style="width:4px;height:4px;animation-delay:0s"></span><span data-agent-state-dot="" class="ag-sb-dot-pulse rounded-full bg-current" style="width:4px;height:4px;animation-delay:-1.05s"></span><span data-agent-state-dot="" class="ag-sb-dot-pulse rounded-full bg-current" style="width:4px;height:4px;animation-delay:-0.35s"></span><span data-agent-state-dot="" class="ag-sb-dot-pulse rounded-full bg-current" style="width:4px;height:4px;animation-delay:-0.7s"></span></span>';
    }
    const glyph =
      subkind === 'terminal'
        ? '<svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5l3 3-3 3"/><path d="M8 11h4.5"/></svg>'
        : subkind === 'lock'
          ? '<svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7" width="9" height="6" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>'
          : '<svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 6.5a3.5 3.5 0 1 0-7 0c0 3.2-1.3 4.3-1.3 4.3h9.6s-1.3-1.1-1.3-4.3"/><path d="M6.8 13a1.3 1.3 0 0 0 2.4 0"/></svg>';
    return `<span aria-hidden="true" class="relative inline-flex items-center justify-center shrink-0" style="width:16px;height:16px">${glyph}<span class="ag-sb-pending-dot absolute rounded-full" style="width:5px;height:5px;top:0;right:0"></span></span>`;
  }

  const bindingsCache = {
    sidebar: null,
    listDiv: null,
    fiberKey: null,
    store: null,
    router: null,
    agentService: null,
    startProjectConversation: null,
    groupsById: new Map(),
    projectLabels: new Map(),
    groupsMaxDepth: 36,
    groupsSyncedAt: 0,
    fullCrawlCount: 0
  };

  function resetBindingsCache() {
    bindingsCache.sidebar = null;
    bindingsCache.listDiv = null;
    bindingsCache.fiberKey = null;
    bindingsCache.store = null;
    bindingsCache.router = null;
    bindingsCache.agentService = null;
    bindingsCache.startProjectConversation = null;
    bindingsCache.groupsById = new Map();
    bindingsCache.projectLabels = new Map();
    bindingsCache.groupsMaxDepth = 36;
    bindingsCache.groupsSyncedAt = 0;
  }

  function extractGroupsFromFiber(startFiber, maxDepth) {
    const groupsById = new Map();
    const projectLabels = new Map();
    let foundDepth = -1;
    for (let d = 0, f = startFiber; f && d < maxDepth; d++, f = f.return) {
      for (let s = f.memoizedState; s; s = s.next) {
        const v = s.memoizedState;
        if (Array.isArray(v) && v.length && v[0]?.conversationIds) {
          for (const g of v) {
            if (g?.id) {
              groupsById.set(g.id, g.conversationIds);
              if (typeof g.label === 'string') projectLabels.set(g.id, g.label);
            }
          }
          foundDepth = d;
          break;
        }
      }
      if (groupsById.size) break;
    }
    return { groupsById, projectLabels, foundDepth };
  }

  function findSidebarBindings({ refreshGroups = true } = {}) {
    if (typeof document !== 'object') return null;
    const sidebar = document.querySelector?.('[data-testid="conversation-list-sidebar"]');
    if (!sidebar) {
      resetBindingsCache();
      return null;
    }
    const listDiv = sidebar.firstElementChild || sidebar;
    const now = Date.now();

    if (
      bindingsCache.sidebar === sidebar &&
      bindingsCache.listDiv === listDiv &&
      sidebar.isConnected !== false &&
      bindingsCache.store
    ) {
      if (refreshGroups && now - bindingsCache.groupsSyncedAt >= 250) {
        const key =
          bindingsCache.fiberKey ||
          Object.keys(listDiv).find((k) => k.startsWith('__reactFiber$')) ||
          Object.keys(sidebar).find((k) => k.startsWith('__reactFiber$'));
        const f = key ? listDiv[key] || sidebar[key] : null;
        if (f) {
          const { groupsById, projectLabels, foundDepth } = extractGroupsFromFiber(f, bindingsCache.groupsMaxDepth);
          if (groupsById.size) {
            bindingsCache.groupsById = groupsById;
            bindingsCache.projectLabels = projectLabels;
            if (foundDepth >= 0) bindingsCache.groupsMaxDepth = Math.min(36, foundDepth + 4);
          }
        }
        bindingsCache.groupsSyncedAt = now;
      }
      return {
        store: bindingsCache.store,
        router: bindingsCache.router,
        agentService: bindingsCache.agentService,
        startProjectConversation: bindingsCache.startProjectConversation,
        groupsById: bindingsCache.groupsById,
        projectLabels: bindingsCache.projectLabels,
        sidebar
      };
    }

    const key =
      Object.keys(listDiv).find((k) => k.startsWith('__reactFiber$')) ||
      Object.keys(sidebar).find((k) => k.startsWith('__reactFiber$'));
    let f = key ? listDiv[key] || sidebar[key] : null;
    let store = null;
    let router = null;
    let agentService = null;
    let startProjectConversation = null;
    let foundGroupsDepth = -1;
    const groupsById = new Map();
    const projectLabels = new Map();
    bindingsCache.fullCrawlCount += 1;

    for (let d = 0; f && d < 36; d++, f = f.return) {
      for (let s = f.memoizedState; s; s = s.next) {
        const v = s.memoizedState;
        if (!groupsById.size && Array.isArray(v) && v.length && v[0]?.conversationIds) {
          for (const g of v) {
            if (g?.id) {
              groupsById.set(g.id, g.conversationIds);
              if (typeof g.label === 'string') projectLabels.set(g.id, g.label);
            }
          }
          foundGroupsDepth = d;
        }
        if (
          !startProjectConversation &&
          Array.isArray(v) &&
          typeof v[0] === 'function' &&
          String(v[0]).includes('AGENT_MANAGER_NEW_WORKSPACE_CONVERSATION')
        ) {
          startProjectConversation = v[0];
        }
      }
      if (!store || !router || !agentService) {
        for (let c = f.dependencies?.firstContext; c; c = c.next) {
          const v = c.memoizedValue;
          if (!store && v?.store && typeof v.store.getState === 'function' && typeof v.store.subscribe === 'function') {
            store = v.store;
          }
          if (!router && v && typeof v.navigate === 'function' && v.buildLocation) {
            router = v;
          }
          if (!agentService && v && typeof v.updateConversationAnnotations === 'function') {
            agentService = v;
          }
        }
      }
      if (store && router && agentService && groupsById.size && startProjectConversation) break;
    }

    if (!store) return null;
    bindingsCache.sidebar = sidebar;
    bindingsCache.listDiv = listDiv;
    bindingsCache.fiberKey = key || null;
    bindingsCache.store = store;
    bindingsCache.router = router;
    bindingsCache.agentService = agentService;
    bindingsCache.startProjectConversation = startProjectConversation;
    bindingsCache.groupsById = groupsById;
    bindingsCache.projectLabels = projectLabels;
    bindingsCache.groupsMaxDepth = foundGroupsDepth >= 0 ? Math.min(36, foundGroupsDepth + 4) : 12;
    bindingsCache.groupsSyncedAt = now;
    return { store, router, agentService, startProjectConversation, groupsById, projectLabels, sidebar };
  }

  function isPluginDomNode(node) {
    if (!node || typeof node !== 'object') return false;
    if (
      typeof node.matches === 'function' &&
      (node.matches('.ag-sb-folder-badges') || node.matches('[data-ag-sb-ui="1"]') || node.matches('[data-ag-plugin-ui="1"]'))
    ) {
      return true;
    }
    if (
      typeof node.closest === 'function' &&
      (node.closest('.ag-sb-folder-badges') || node.closest('[data-ag-sb-ui="1"]') || node.closest('[data-ag-plugin-ui="1"]'))
    ) {
      return true;
    }
    return false;
  }

  function isSelfSidebarMutation(mutation) {
    if (!mutation) return true;
    if (isPluginDomNode(mutation.target)) return true;
    if (mutation.type === 'childList') {
      const added = Array.from(mutation.addedNodes || []);
      const removed = Array.from(mutation.removedNodes || []);
      if ((added.length > 0 || removed.length > 0) && added.every(isPluginDomNode) && removed.every(isPluginDomNode)) {
        return true;
      }
    }
    return false;
  }

  function conversationIdsForProject(projectId, state, groupsById) {
    if (groupsById?.has(projectId)) return groupsById.get(projectId);
    const summaries = state?.trajectorySummaries?.summaries || {};
    const ids = [];
    for (const [id, summary] of Object.entries(summaries)) {
      const pid = summary?.trajectoryMetadata?.projectId || 'outside-of-project';
      if (pid === projectId) ids.push(id);
    }
    return ids;
  }

  function resolveProjectLabel(summary, projectLabels) {
    const pid = summary?.trajectoryMetadata?.projectId;
    if (pid === 'outside-of-project') return '';
    if (pid && projectLabels?.has(pid)) return projectLabels.get(pid);
    const uri = summary?.trajectoryMetadata?.workspaceUris?.[0] || '';
    try {
      const name = decodeURIComponent(String(uri).split('/').filter(Boolean).pop() || '');
      return name || '';
    } catch (e) {
      return String(uri).split('/').filter(Boolean).pop() || '';
    }
  }

  function resolveProjectId(summary, projectLabels, projectLabel) {
    const pid = summary?.trajectoryMetadata?.projectId;
    if (pid && pid !== 'outside-of-project') return pid;
    const label = projectLabel ?? resolveProjectLabel(summary, projectLabels);
    if (label && projectLabels && typeof projectLabels.entries === 'function') {
      for (const [id, name] of projectLabels.entries()) {
        if (name === label && id && id !== 'outside-of-project') return id;
      }
    }
    return summary?.trajectoryMetadata?.workspaceUris?.[0] || '';
  }

  function selectRecentConversations(state, projectLabels, activeCascadeId, hasFocus = true, limit = RECENT_LIMIT) {
    const summaries = state?.trajectorySummaries?.summaries || {};
    const activeItems = [];
    const unreadItems = [];
    const recentReadItems = [];
    let pendingCount = 0;
    for (const [id, summary] of Object.entries(summaries)) {
      if (isHiddenConversation(id, summary)) continue;
      const title = summary.annotations?.title || summary.summary;
      if (!title) continue;
      const updatedAt = Math.max(secondsOf(summary.lastModifiedTime), secondsOf(summary.createdTime));
      const status = classifyConversation(id, summary, state, activeCascadeId, hasFocus);
      const kind = status?.kind || '';
      const markedUnread = Boolean(summary.annotations?.markedAsUnread);
      const priority = kind === 'pending' ? 3 : kind === 'running' ? 2 : kind === 'unread' ? 1.5 : 1;
      const project = resolveProjectLabel(summary, projectLabels);
      const projectId = project ? resolveProjectId(summary, projectLabels, project) : '';
      const pinned = Boolean(summary.annotations?.pinned);
      const isUnread = kind === 'unread' || markedUnread;
      const entry = {
        id,
        title,
        project,
        projectId,
        updatedAt,
        status,
        priority,
        pinned,
        isUnread,
        markedUnread
      };
      if (kind === 'pending' || kind === 'running') {
        if (kind === 'pending') pendingCount += 1;
        activeItems.push(entry);
      } else if (kind === 'unread') {
        unreadItems.push(entry);
      } else {
        recentReadItems.push(entry);
      }
    }
    activeItems.sort((a, b) => b.priority - a.priority || b.updatedAt - a.updatedAt);
    // 手动标未读优先排在最前，同类内部按更新时间倒序
    unreadItems.sort((a, b) => (b.markedUnread ? 1 : 0) - (a.markedUnread ? 1 : 0) || b.updatedAt - a.updatedAt);
    recentReadItems.sort((a, b) => b.updatedAt - a.updatedAt);
    const items = [...activeItems, ...unreadItems, ...recentReadItems.slice(0, limit)];
    return {
      items,
      total: activeItems.length + unreadItems.length + recentReadItems.length,
      pendingCount,
      unreadCount: unreadItems.length
    };
  }

  function groupRecentConversations(items, nowMs = Date.now(), zh = isZhLang()) {
    const t = getCopy(zh);
    const nowDate = new Date(nowMs);
    const todayStartSec = Math.floor(
      new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime() / 1000
    );
    const yesterdayStartSec = todayStartSec - 86400;

    const buckets = [
      { key: 'active', label: t.groupActive, items: [] },
      { key: 'unread', label: t.groupUnread, items: [] },
      { key: 'today', label: t.groupToday, items: [] },
      { key: 'yesterday', label: t.groupYesterday, items: [] },
      { key: 'earlier', label: t.groupEarlier, items: [] }
    ];

    for (const item of items || []) {
      if (item.priority >= 2) {
        buckets[0].items.push(item);
      } else if (item.status?.kind === 'unread') {
        buckets[1].items.push(item);
      } else if (item.updatedAt >= todayStartSec) {
        buckets[2].items.push(item);
      } else if (item.updatedAt >= yesterdayStartSec) {
        buckets[3].items.push(item);
      } else {
        buckets[4].items.push(item);
      }
    }

    return buckets.filter((b) => b.items.length > 0);
  }

  function navigateToConversation(id, router) {
    if (!id) return;
    if (router && typeof router.navigate === 'function') {
      try {
        router.navigate({ to: '/c/$cascadeId', params: { cascadeId: id } });
        return;
      } catch (e) {}
    }
    const existing = typeof document === 'object' ? document.querySelector?.(`a[href*="/c/${id}"]`) : null;
    if (existing && typeof existing.click === 'function') {
      existing.click();
      return;
    }
    if (typeof history === 'object' && typeof history.pushState === 'function') {
      history.pushState(null, '', `/c/${id}`);
      if (typeof window === 'object' && typeof PopStateEvent === 'function') {
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
  }

  async function copyTextSafe(text) {
    if (!text) return false;
    try {
      if (typeof navigator === 'object' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(String(text));
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = String(text);
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand?.('copy');
      ta.remove();
      return true;
    } catch (e) {
      return false;
    }
  }

  function dispatchSplitConversation(id, direction, bindings) {
    const store = bindings?.store;
    if (!id || !store || typeof store.dispatch !== 'function') return false;
    try {
      const targetPaneId = store.getState?.()?.multiConvoLayout?.focusedPaneId || undefined;
      store.dispatch({
        type: 'multiConvoLayout/splitPane',
        payload: {
          targetPaneId,
          cascadeId: id,
          direction: direction === 'vertical' ? 'vertical' : 'horizontal'
        }
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  async function runConversationAction(action, item, bindings, extra = {}) {
    if (!item?.id) return false;
    const svc = bindings?.agentService;
    const id = item.id;
    try {
      if (action === 'archive') {
        if (typeof svc?.updateConversationAnnotations === 'function') {
          await svc.updateConversationAnnotations(id, { archived: true }, true);
          return true;
        }
      } else if (action === 'stop') {
        if (typeof svc?.cancelCascadeInvocation === 'function') {
          await svc.cancelCascadeInvocation({ conversationId: id });
          return true;
        }
      } else if (action === 'pin') {
        if (typeof svc?.updateConversationAnnotations === 'function') {
          await svc.updateConversationAnnotations(id, { pinned: !item.pinned }, true);
          return true;
        }
      } else if (action === 'toggle-read') {
        if (typeof svc?.updateConversationAnnotations === 'function') {
          if (item.isUnread) {
            const viewSec = Math.max(Math.floor(Date.now() / 1000), (item.updatedAt || 0) + 1);
            await svc.updateConversationAnnotations(
              id,
              { markedAsUnread: false, lastUserViewTime: { seconds: viewSec } },
              true
            );
          } else {
            await svc.updateConversationAnnotations(id, { markedAsUnread: true }, true);
          }
          return true;
        }
      } else if (action === 'rename') {
        const nextTitle = String(extra.title || '').trim();
        if (nextTitle && nextTitle !== item.title && typeof svc?.updateConversationAnnotations === 'function') {
          await svc.updateConversationAnnotations(id, { title: nextTitle }, true);
          return true;
        }
      } else if (action === 'delete') {
        if (typeof svc?.deleteCascadeTrajectory === 'function') {
          await svc.deleteCascadeTrajectory(id);
          return true;
        }
      } else if (action === 'copy-name') {
        return await copyTextSafe(item.title);
      } else if (action === 'copy-id') {
        return await copyTextSafe(item.id);
      } else if (action === 'copy-project') {
        return await copyTextSafe(item.project);
      } else if (action === 'split-right') {
        return dispatchSplitConversation(id, 'horizontal', bindings);
      } else if (action === 'split-down') {
        return dispatchSplitConversation(id, 'vertical', bindings);
      }
    } catch (e) {}
    return false;
  }

  function findProjectsSectionHeader(sidebar) {
    if (!sidebar) return null;
    const exact = sidebar.querySelector?.('[data-testid="section-header"][data-section-id="main-section-header"]');
    if (exact) return exact;
    const all = sidebar.querySelectorAll?.('[data-testid="section-header"]') || [];
    for (const el of all) {
      const dt = String(el.getAttribute?.('data-title') || '') + ' ' + String(el.textContent || '');
      if (/projects|项目/i.test(dt)) return el;
    }
    return all[0] || null;
  }

  function findHeaderActionsContainer(sectionHeader) {
    if (!sectionHeader) return null;
    const addBtn = sectionHeader.querySelector?.('[data-testid="sidebar-add-project-button"]');
    if (addBtn?.parentElement) return addBtn.parentElement;
    const btns = Array.from(sectionHeader.querySelectorAll?.('button') || []).filter((b) => !b.closest?.('h2'));
    if (btns.length && btns[0].parentElement) return btns[0].parentElement;
    return null;
  }

  class FolderStatusModule {
    constructor() {
      this.mounted = false;
      this.observer = null;
      this.sidebarEl = null;
      this.unsubscribe = null;
      this.storeRef = null;
      this.timer = null;
      this.onFocus = () => this.scheduleSync();
    }

    mount() {
      if (this.mounted) return;
      this.mounted = true;
      window.addEventListener('focus', this.onFocus);
      window.addEventListener('blur', this.onFocus);
      this.attachObserver();
      this.sync();
    }

    attachObserver() {
      if (!this.mounted) return;
      const sidebar = document.querySelector?.('[data-testid="conversation-list-sidebar"]');
      if (!sidebar) {
        if (this.observer) {
          this.observer.disconnect();
          this.observer = null;
          this.sidebarEl = null;
        }
        return;
      }
      if (this.sidebarEl === sidebar && this.observer) return;
      this.observer?.disconnect();
      this.sidebarEl = sidebar;
      if (typeof MutationObserver === 'function') {
        this.observer = new MutationObserver((mutations) => {
          if (Array.isArray(mutations) && mutations.length > 0 && mutations.every(isSelfSidebarMutation)) {
            return;
          }
          this.scheduleSync();
        });
        this.observer.observe(sidebar, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['aria-expanded']
        });
      }
    }

    scheduleSync() {
      if (!this.mounted) return;
      this.attachObserver();
      if (this.timer) return;
      this.timer = setTimeout(() => {
        this.timer = null;
        this.sync();
      }, 120);
    }

    ensureSubscription(store) {
      if (this.storeRef === store) return;
      this.unsubscribe?.();
      this.storeRef = store;
      this.unsubscribe = store.subscribe(() => this.scheduleSync());
    }

    sync() {
      if (!this.mounted) return;
      this.attachObserver();
      const bindings = findSidebarBindings();
      if (!bindings) {
        this.clearBadges();
        return;
      }
      const { store, groupsById } = bindings;
      this.ensureSubscription(store);
      const state = store.getState();
      const activeId =
        (typeof location === 'object' ? location.pathname.match(/\/c\/([a-f0-9-]{36})/i)?.[1] : null) || null;
      const hasFocus = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
      const zh = isZhLang();

      const headers = document.querySelectorAll?.('[data-testid="project-header"]') || [];
      for (const btn of headers) {
        const container = btn.closest?.('[data-sidebar-section-drop-id]');
        const labelSpan = btn.querySelector?.('.truncate');
        const host = labelSpan?.parentElement || btn;
        if (!container || !host) continue;
        const expanded = btn.getAttribute('aria-expanded') !== 'false';
        const existing = container.querySelector?.('.ag-sb-folder-badges');
        if (expanded) {
          existing?.remove();
          continue;
        }
        const projectId = container.getAttribute('data-sidebar-section-drop-id');
        const ids = conversationIdsForProject(projectId, state, groupsById);
        const result = aggregateProject(ids, state, activeId, hasFocus, zh);
        if (!result.badges.length) {
          existing?.remove();
          continue;
        }
        const badgeEl = existing && existing.parentElement === host ? existing : document.createElement('span');
        if (existing && existing !== badgeEl) existing.remove();
        badgeEl.className = 'ag-sb-folder-badges';
        badgeEl.setAttribute('data-ag-sb-ui', '1');
        badgeEl.setAttribute('data-ag-plugin-ui', '1');
        badgeEl.setAttribute('data-ag-no-i18n', '1');
        badgeEl.setAttribute('aria-label', result.summaryText);
        badgeEl.setAttribute('title', result.tooltipText || result.summaryText);
        const html = result.badges
          .map((b) => {
            const count = b.count > 1 ? `<span class="ag-sb-folder-badge-count">${b.count}</span>` : '';
            return `<span class="ag-sb-folder-badge" data-kind="${b.kind}">${renderBadgeIcon(b.kind, b.subkind)}${count}</span>`;
          })
          .join('');
        if (badgeEl.__agSbHtml !== html) {
          badgeEl.innerHTML = html;
          badgeEl.__agSbHtml = html;
        }
        if (!badgeEl.isConnected) host.appendChild(badgeEl);
      }
    }

    clearBadges() {
      const list = document.querySelectorAll?.('.ag-sb-folder-badges') || [];
      for (const el of list) el.remove();
    }

    unmount() {
      if (!this.mounted) return;
      this.mounted = false;
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      this.observer?.disconnect();
      this.observer = null;
      this.sidebarEl = null;
      this.unsubscribe?.();
      this.unsubscribe = null;
      this.storeRef = null;
      window.removeEventListener('focus', this.onFocus);
      window.removeEventListener('blur', this.onFocus);
      this.clearBadges();
    }
  }

  class RecentToggleModule {
    constructor() {
      this.mounted = false;
      this.recentMode = Boolean(window.__ag_sb_recent_mode_state);
      this.limit = RECENT_LIMIT;
      this.bellBtn = null;
      this.titleLabel = null;
      this.listWrap = null;
      this.sidebarEl = null;
      this.listRootEl = null;
      this.stickyHdrEl = null;
      this.sectionHdrEl = null;
      this.observer = null;
      this.storeRef = null;
      this.routerRef = null;
      this.bindingsRef = null;
      this.unsubscribe = null;
      this.timer = null;
      this.savedScrollTop = 0;
      this.itemsById = new Map();
      this.menuEl = null;
      this.submenuEl = null;
      this.menuOpenId = null;
      this.renamingId = null;
      this.deleteBackdropEl = null;
      this.lastSummariesRef = null;
      this.lastViewedRef = null;
      this.lastLabelsRef = null;
      this.lastInputMeta = '';
      this.lastRenderSig = '';
      this.selectRunCount = 0;
      this.renderWriteCount = 0;
      this.onFocus = () => {
        if (typeof document.hasFocus === 'function' && !document.hasFocus()) {
          this.closeKebabMenu();
        }
        this.scheduleSync();
      };
      this.onGlobalPointerDown = (ev) => {
        if (!this.menuEl) return;
        const target = ev?.target;
        if (
          target &&
          (this.menuEl.contains?.(target) ||
            this.submenuEl?.contains?.(target) ||
            target.closest?.('[data-recent-action="more"]'))
        ) {
          return;
        }
        this.closeKebabMenu();
      };
      this.onGlobalKeydown = (ev) => {
        if (ev?.key === 'Escape') {
          if (this.deleteBackdropEl) this.closeDeleteDialog();
          else if (this.menuEl) this.closeKebabMenu();
          else if (this.renamingId) {
            this.renamingId = null;
            this.sync();
          }
        }
      };
    }

    mount() {
      if (this.mounted) return;
      this.mounted = true;
      window.addEventListener('focus', this.onFocus);
      window.addEventListener('blur', this.onFocus);
      document.addEventListener?.('pointerdown', this.onGlobalPointerDown, true);
      document.addEventListener?.('keydown', this.onGlobalKeydown, true);
      this.attachObserver();
      this.sync();
    }

    attachObserver() {
      if (!this.mounted) return;
      const sidebar = document.querySelector?.('[data-testid="conversation-list-sidebar"]');
      if (!sidebar) {
        if (this.observer) {
          this.observer.disconnect();
          this.observer = null;
        }
        return;
      }
      if (this.sidebarEl === sidebar && this.observer) return;
      this.observer?.disconnect();
      this.sidebarEl = sidebar;
      if (typeof MutationObserver === 'function') {
        this.observer = new MutationObserver(() => {
          if (!this.mounted) return;
          const hdr = findProjectsSectionHeader(sidebar);
          if (hdr && (!this.bellBtn || !this.bellBtn.isConnected)) {
            this.scheduleSync();
          }
        });
        this.observer.observe(sidebar, { childList: true, subtree: true });
      }
    }

    scheduleSync() {
      if (!this.mounted) return;
      this.attachObserver();
      if (this.timer) return;
      this.timer = setTimeout(() => {
        this.timer = null;
        this.sync();
      }, 100);
    }

    ensureSubscription(store) {
      if (this.storeRef === store) return;
      this.unsubscribe?.();
      this.storeRef = store;
      this.unsubscribe = store.subscribe(() => {
        if (!this.renamingId) this.scheduleSync();
      });
    }

    setRecentMode(nextMode) {
      const target = Boolean(nextMode);
      if (this.recentMode === target) return;
      this.closeKebabMenu();
      this.closeDeleteDialog();
      this.renamingId = null;
      if (target && this.sidebarEl && typeof this.sidebarEl.scrollTop === 'number') {
        this.savedScrollTop = this.sidebarEl.scrollTop;
      }
      this.recentMode = target;
      window.__ag_sb_recent_mode_state = target;
      this.sync();
      if (this.sidebarEl && typeof this.sidebarEl.scrollTop === 'number') {
        this.sidebarEl.scrollTop = target ? 0 : this.savedScrollTop;
      }
    }

    ensureHeaderControls(sectionHdr, zh) {
      const t = getCopy(zh);
      const actions = findHeaderActionsContainer(sectionHdr);
      if (actions) {
        let btn = actions.querySelector?.('.ag-sb-recent-bell-btn');
        if (!btn) {
          const siblingBtn = actions.querySelector?.('button');
          btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `ag-sb-recent-bell-btn ${siblingBtn ? siblingBtn.className.replace(/\bpopover-trigger-element\b/g, '').trim() : DEFAULT_ICON_BTN_CLASS}`;
          btn.setAttribute('data-ag-sb-ui', '1');
          btn.setAttribute('data-ag-plugin-ui', '1');
          btn.setAttribute('data-ag-no-i18n', '1');
          btn.setAttribute('data-testid', 'ag-sb-recent-toggle-button');
          btn.setAttribute('data-no-drag', '');
          btn.innerHTML = BELL_SVG;
          btn.addEventListener('click', (ev) => {
            ev.preventDefault?.();
            ev.stopPropagation?.();
            this.setRecentMode(!this.recentMode);
          });
          actions.insertBefore(btn, actions.firstChild || null);
        }
        btn.querySelector?.('.ag-sb-bell-badge')?.remove();
        const tip = this.recentMode ? t.toggleToProjects : t.toggleToRecent;
        if (btn.getAttribute('aria-pressed') !== String(this.recentMode)) {
          btn.setAttribute('aria-pressed', String(this.recentMode));
        }
        if (btn.getAttribute('aria-label') !== tip) btn.setAttribute('aria-label', tip);
        if (btn.getAttribute('title') !== tip) btn.setAttribute('title', tip);
        this.bellBtn = btn;
      }

      const h2 = sectionHdr.querySelector?.('h2');
      if (h2) {
        let lbl = h2.querySelector?.('.ag-sb-recent-title-label');
        if (!lbl) {
          lbl = document.createElement('span');
          lbl.className = 'ag-sb-recent-title-label truncate';
          lbl.setAttribute('data-ag-sb-ui', '1');
          lbl.setAttribute('data-ag-plugin-ui', '1');
          lbl.setAttribute('data-ag-no-i18n', '1');
          h2.appendChild(lbl);
        }
        if (lbl.textContent !== t.title) lbl.textContent = t.title;
        this.titleLabel = lbl;
      }
    }

    closeSubmenu() {
      this.submenuEl?.remove();
      this.submenuEl = null;
      if (this.menuEl) {
        const opened = this.menuEl.querySelectorAll?.('[data-sub-open="1"]') || [];
        for (const el of opened) el.removeAttribute('data-sub-open');
      }
    }

    closeKebabMenu() {
      this.closeSubmenu();
      this.menuEl?.remove();
      this.menuEl = null;
      if (this.menuOpenId && this.listWrap) {
        const prevRow = this.listWrap.querySelector?.(`[data-recent-id="${this.menuOpenId}"]`);
        prevRow?.removeAttribute?.('data-menu-open');
      }
      this.menuOpenId = null;
    }

    closeDeleteDialog() {
      this.deleteBackdropEl?.remove();
      this.deleteBackdropEl = null;
    }

    openDeleteDialog(item) {
      this.closeKebabMenu();
      this.closeDeleteDialog();
      if (!item || !document.body) return;
      const t = getCopy();
      const backdrop = document.createElement('div');
      backdrop.id = DELETE_BACKDROP_ID;
      backdrop.setAttribute('data-ag-sb-ui', '1');
      backdrop.setAttribute('data-ag-plugin-ui', '1');
      backdrop.setAttribute('data-ag-no-i18n', '1');
      const dlg = document.createElement('div');
      dlg.id = 'ag-sb-delete-dialog';
      dlg.setAttribute('role', 'dialog');
      dlg.setAttribute('aria-modal', 'true');
      dlg.innerHTML = `
        <h3 class="ag-sb-dlg-title">${esc(t.deleteTitle)}</h3>
        <p class="ag-sb-dlg-desc">${esc(t.deleteDesc(item.title))}</p>
        <div class="ag-sb-dlg-actions">
          <button type="button" class="ag-sb-dlg-btn" data-cancel="1">${esc(t.cancel)}</button>
          <button type="button" class="ag-sb-dlg-btn" data-confirm="1">${esc(t.confirmDelete)}</button>
        </div>
      `;
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop || ev.target.closest?.('[data-cancel="1"]')) {
          this.closeDeleteDialog();
          return;
        }
        if (ev.target.closest?.('[data-confirm="1"]')) {
          this.closeDeleteDialog();
          void runConversationAction('delete', item, this.bindingsRef).then(() => this.scheduleSync());
        }
      });
      backdrop.appendChild(dlg);
      document.body.appendChild(backdrop);
      this.deleteBackdropEl = backdrop;
    }

    startInlineRename(item) {
      this.closeKebabMenu();
      if (!item?.id) return;
      this.renamingId = item.id;
      this.sync();
      if (!this.listWrap) return;
      const input = this.listWrap.querySelector?.('.ag-sb-rename-input');
      if (!input) return;
      input.focus?.();
      input.select?.();
      let settled = false;
      const finish = (commit) => {
        if (settled) return;
        settled = true;
        const val = String(input.value || '').trim();
        this.renamingId = null;
        if (commit && val && val !== item.title) {
          void runConversationAction('rename', item, this.bindingsRef, { title: val }).then(() => this.scheduleSync());
        }
        this.sync();
      };
      input.addEventListener('keydown', (ev) => {
        ev.stopPropagation?.();
        if (ev.key === 'Enter') {
          ev.preventDefault?.();
          finish(true);
        } else if (ev.key === 'Escape') {
          ev.preventDefault?.();
          finish(false);
        }
      });
      input.addEventListener('blur', () => finish(true));
      input.addEventListener('click', (ev) => ev.stopPropagation?.());
    }

    openSubmenu(parentBtn, subItems, item) {
      this.closeSubmenu();
      if (!parentBtn || !subItems?.length || !document.body) return;
      parentBtn.setAttribute('data-sub-open', '1');
      const sub = document.createElement('div');
      sub.id = KEBAB_SUBMENU_ID;
      sub.setAttribute('role', 'menu');
      sub.setAttribute('data-ag-sb-ui', '1');
      sub.setAttribute('data-ag-plugin-ui', '1');
      sub.setAttribute('data-ag-no-i18n', '1');
      for (const s of subItems) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ag-sb-menu-item';
        b.setAttribute('role', 'menuitem');
        b.setAttribute('data-menu-act', s.act);
        b.innerHTML = `<span class="ag-sb-menu-item-left"><span>${esc(s.label)}</span></span>`;
        b.addEventListener('click', (ev) => {
          ev.stopPropagation?.();
          this.closeKebabMenu();
          void runConversationAction(s.act, item, this.bindingsRef).then(() => this.scheduleSync());
        });
        sub.appendChild(b);
      }
      document.body.appendChild(sub);
      const pr = parentBtn.getBoundingClientRect ? parentBtn.getBoundingClientRect() : { right: 260, top: 100, left: 100 };
      const sr = sub.getBoundingClientRect ? sub.getBoundingClientRect() : { width: 156, height: 96 };
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      let left = pr.right + 4;
      if (left + sr.width > vw - 8) left = Math.max(8, pr.left - sr.width - 4);
      let top = pr.top - 4;
      if (top + sr.height > vh - 8) top = Math.max(8, vh - sr.height - 8);
      if (sub.style) {
        sub.style.left = `${Math.round(left)}px`;
        sub.style.top = `${Math.round(top)}px`;
      }
      this.submenuEl = sub;
    }

    openKebabMenu(item, anchorRect) {
      if (!item || !document.body) return;
      if (this.menuOpenId === item.id && this.menuEl) {
        this.closeKebabMenu();
        return;
      }
      this.closeKebabMenu();
      const t = getCopy();
      const menu = document.createElement('div');
      menu.id = KEBAB_MENU_ID;
      menu.setAttribute('role', 'menu');
      menu.setAttribute('data-ag-sb-ui', '1');
      menu.setAttribute('data-ag-plugin-ui', '1');
      menu.setAttribute('data-ag-no-i18n', '1');
      menu.setAttribute('data-cascade-id', item.id);

      const copySubItems = [
        { act: 'copy-name', label: t.menuCopyName },
        { act: 'copy-id', label: t.menuCopyId }
      ];
      if (item.project) copySubItems.push({ act: 'copy-project', label: t.menuCopyProject });

      const splitSubItems = [
        { act: 'split-right', label: t.menuSplitRight },
        { act: 'split-down', label: t.menuSplitDown }
      ];

      const entries = [
        { act: 'rename', label: t.menuRename, icon: RENAME_SVG },
        { act: 'pin', label: item.pinned ? t.menuUnpin : t.menuPin, icon: item.pinned ? UNPIN_SVG : PIN_SVG },
        { act: 'toggle-read', label: item.isUnread ? t.menuMarkRead : t.menuMarkUnread, icon: MAIL_SVG },
        { sep: true },
        { act: 'copy', label: t.menuCopy, icon: COPY_SVG, submenu: copySubItems },
        { act: 'split', label: t.menuSplit, icon: SPLIT_SVG, submenu: splitSubItems },
        { sep: true },
        { act: 'archive', label: t.menuArchive, icon: ARCHIVE_SVG },
        { act: 'delete', label: t.menuDelete, icon: DELETE_SVG, danger: true }
      ];

      for (const entry of entries) {
        if (entry.sep) {
          const sep = document.createElement('div');
          sep.className = 'ag-sb-menu-sep';
          menu.appendChild(sep);
          continue;
        }
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ag-sb-menu-item';
        b.setAttribute('role', 'menuitem');
        b.setAttribute('data-menu-act', entry.act);
        if (entry.danger) b.setAttribute('data-danger', '1');
        b.innerHTML = `<span class="ag-sb-menu-item-left"><span class="ag-sb-menu-item-icon">${entry.icon}</span><span>${esc(entry.label)}</span></span>${entry.submenu ? CHEVRON_RIGHT_SVG : ''}`;
        if (entry.submenu) {
          b.addEventListener('mouseenter', () => this.openSubmenu(b, entry.submenu, item));
          b.addEventListener('click', (ev) => {
            ev.stopPropagation?.();
            this.openSubmenu(b, entry.submenu, item);
          });
        } else {
          b.addEventListener('mouseenter', () => this.closeSubmenu());
          b.addEventListener('click', (ev) => {
            ev.stopPropagation?.();
            if (entry.act === 'rename') {
              this.startInlineRename(item);
            } else if (entry.act === 'delete') {
              this.openDeleteDialog(item);
            } else {
              this.closeKebabMenu();
              void runConversationAction(entry.act, item, this.bindingsRef).then(() => this.scheduleSync());
            }
          });
        }
        menu.appendChild(b);
      }

      document.body.appendChild(menu);
      const mr = menu.getBoundingClientRect ? menu.getBoundingClientRect() : { width: 176, height: 270 };
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      let left = anchorRect.left;
      if (left + mr.width > vw - 8) left = Math.max(8, vw - mr.width - 8);
      let top = anchorRect.bottom + 4;
      if (top + mr.height > vh - 8) top = Math.max(8, anchorRect.top - mr.height - 4);
      if (menu.style) {
        menu.style.left = `${Math.round(left)}px`;
        menu.style.top = `${Math.round(top)}px`;
      }

      this.menuEl = menu;
      this.menuOpenId = item.id;
      const row = this.listWrap?.querySelector?.(`[data-recent-id="${item.id}"]`);
      row?.setAttribute?.('data-menu-open', '1');
    }

    ensureListWrap(listRoot, stickyHdr) {
      if (this.listWrap && this.listWrap.parentElement === listRoot) return this.listWrap;
      this.listWrap?.remove();
      const wrap = document.createElement('div');
      wrap.id = RECENT_LIST_WRAP_ID;
      wrap.setAttribute('data-ag-sb-ui', '1');
      wrap.setAttribute('data-ag-plugin-ui', '1');
      wrap.setAttribute('data-ag-no-i18n', '1');
      wrap.setAttribute('role', 'region');
      wrap.addEventListener('click', (e) => {
        if (e.target.closest?.('.ag-sb-rename-input')) return;
        const actBtn = e.target.closest?.('[data-recent-action]');
        if (actBtn) {
          e.preventDefault?.();
          e.stopPropagation?.();
          const row = actBtn.closest?.('[data-recent-id]');
          const id = row?.dataset?.recentId;
          const item = id ? this.itemsById.get(id) : null;
          if (!item) return;
          const act = actBtn.getAttribute('data-recent-action');
          if (act === 'more') {
            const r = actBtn.getBoundingClientRect
              ? actBtn.getBoundingClientRect()
              : { left: 180, top: 120, bottom: 144 };
            this.openKebabMenu(item, r);
          } else {
            this.closeKebabMenu();
            void runConversationAction(act, item, this.bindingsRef).then(() => this.scheduleSync());
          }
          return;
        }
        const row = e.target.closest?.('[data-recent-id]');
        if (row) {
          this.closeKebabMenu();
          navigateToConversation(row.dataset.recentId, this.routerRef);
          this.scheduleSync();
        }
      });
      wrap.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.target.closest?.('.ag-sb-rename-input') || e.target.closest?.('[data-recent-action]')) return;
        const row = e.target.closest?.('[data-recent-id]');
        if (row) {
          e.preventDefault?.();
          this.closeKebabMenu();
          navigateToConversation(row.dataset.recentId, this.routerRef);
          this.scheduleSync();
        }
      });
      wrap.addEventListener('contextmenu', (e) => {
        const row = e.target.closest?.('[data-recent-id]');
        if (!row) return;
        const item = this.itemsById.get(row.dataset.recentId);
        if (!item) return;
        e.preventDefault?.();
        e.stopPropagation?.();
        this.openKebabMenu(item, {
          left: e.clientX || 180,
          top: e.clientY || 120,
          bottom: (e.clientY || 120) + 2
        });
      });
      const nextSib = stickyHdr && stickyHdr.parentElement === listRoot ? stickyHdr.nextSibling : null;
      listRoot.insertBefore(wrap, nextSib);
      this.listWrap = wrap;
      return wrap;
    }

    clearModeAttrs() {
      this.closeKebabMenu();
      this.closeDeleteDialog();
      this.renamingId = null;
      this.lastSummariesRef = null;
      this.lastViewedRef = null;
      this.lastLabelsRef = null;
      this.lastInputMeta = '';
      this.lastRenderSig = '';
      this.listWrap?.remove();
      this.listWrap = null;
      try {
        this.sidebarEl?.removeAttribute?.(RECENT_MODE_ATTR);
        this.sectionHdrEl?.removeAttribute?.(RECENT_MODE_ATTR);
        this.listRootEl?.removeAttribute?.(LIST_ROOT_ATTR);
        this.stickyHdrEl?.removeAttribute?.(STICKY_HDR_ATTR);
      } catch (e) {}
    }

    sync() {
      if (!this.mounted) return;
      this.attachObserver();
      const bindings = findSidebarBindings({ refreshGroups: this.recentMode });
      if (!bindings?.sidebar) return;

      const { store, router, projectLabels, sidebar } = bindings;
      this.bindingsRef = bindings;
      this.routerRef = router || this.routerRef;
      this.sidebarEl = sidebar;
      this.ensureSubscription(store);

      const sectionHdr = findProjectsSectionHeader(sidebar);
      if (!sectionHdr) return;
      this.sectionHdrEl = sectionHdr;

      const zh = isZhLang();
      const t = getCopy(zh);
      this.ensureHeaderControls(sectionHdr, zh);

      const listRoot = sidebar.firstElementChild || sidebar;
      let stickyHdr = sectionHdr;
      while (stickyHdr && stickyHdr.parentElement && stickyHdr.parentElement !== listRoot) {
        stickyHdr = stickyHdr.parentElement;
      }
      this.listRootEl = listRoot;
      this.stickyHdrEl = stickyHdr && stickyHdr.parentElement === listRoot ? stickyHdr : null;

      if (!this.recentMode) {
        this.clearModeAttrs();
        return;
      }

      const state = store.getState();
      const activeId =
        (typeof location === 'object' ? location.pathname.match(/\/c\/([a-f0-9-]{36})/i)?.[1] : null) || null;
      const hasFocus = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
      const summariesRef = state?.trajectorySummaries?.summaries || null;
      const viewedRef = state?.conversation?.localLastViewedTimes || null;

      listRoot.setAttribute?.(LIST_ROOT_ATTR, '1');
      this.stickyHdrEl?.setAttribute?.(STICKY_HDR_ATTR, '1');
      sidebar.setAttribute?.(RECENT_MODE_ATTR, '1');
      sectionHdr.setAttribute?.(RECENT_MODE_ATTR, '1');

      const nowMs = Date.now();
      const nowDate = new Date(nowMs);
      const dayKey = `${nowDate.getFullYear()}-${nowDate.getMonth()}-${nowDate.getDate()}`;
      const inputMeta = `${activeId || ''}|${hasFocus ? 1 : 0}|${zh ? 1 : 0}|${this.renamingId || ''}|${this.menuOpenId || ''}|${dayKey}|${this.limit}`;
      const wrap = this.ensureListWrap(listRoot, this.stickyHdrEl);
      if (wrap.getAttribute('aria-label') !== t.aria) wrap.setAttribute('aria-label', t.aria);

      // Level-1 O(1) short-circuit: skip scanning 1,500+ summaries when Redux summaries & view inputs are unchanged
      if (
        wrap.__agSbSig &&
        summariesRef === this.lastSummariesRef &&
        viewedRef === this.lastViewedRef &&
        projectLabels === this.lastLabelsRef &&
        inputMeta === this.lastInputMeta
      ) {
        return;
      }

      this.selectRunCount += 1;
      const { items } = selectRecentConversations(state, projectLabels, activeId, hasFocus, this.limit);

      this.itemsById.clear();
      for (const it of items) this.itemsById.set(it.id, it);

      const groups = groupRecentConversations(items, nowMs, zh);
      this.lastSummariesRef = summariesRef;
      this.lastViewedRef = viewedRef;
      this.lastLabelsRef = projectLabels;
      this.lastInputMeta = inputMeta;

      // Level-2 Top-15 render signature short-circuit: skip HTML generation & DOM rebuild when visible Top-15 is unchanged
      const renderSig = `${zh ? 'zh' : 'en'}::${groups
        .map(
          (grp) =>
            `${grp.key}[${grp.items
              .map(
                (item) =>
                  `${item.id}|${item.title}|${item.project}|${item.status?.kind || ''}|${item.status?.subkind || ''}|${item.pinned ? 1 : 0}|${item.isUnread ? 1 : 0}|${item.markedUnread ? 1 : 0}|${item.id === activeId ? 1 : 0}|${this.renamingId === item.id ? 1 : 0}|${this.menuOpenId === item.id ? 1 : 0}`
              )
              .join(';')}]`
        )
        .join('||')}`;

      if (wrap.__agSbSig === renderSig) {
        this.lastRenderSig = renderSig;
        return;
      }

      const html = groups.length
        ? groups
            .map((grp) => {
              const rowsHtml = grp.items
                .map((item) => {
                  const selected = item.id === activeId;
                  const isRunning = item.status?.kind === 'running';
                  const isRenaming = this.renamingId === item.id;
                  const isMenuOpen = this.menuOpenId === item.id;
                  const firstAct = isRunning ? 'stop' : 'archive';
                  const firstLabel = isRunning ? t.actStop : t.actArchive;
                  const firstSvg = isRunning ? STOP_SVG : ARCHIVE_SVG;
                  const pinLabel = item.pinned ? t.actUnpin : t.actPin;
                  const pinSvg = item.pinned ? UNPIN_SVG : PIN_SVG;
                  const statusHtml = item.status
                    ? `<span class="ag-sb-recent-status-slot" data-kind="${item.status.kind}">${renderBadgeIcon(item.status.kind, item.status.subkind)}</span>`
                    : '';
                  const pinDotHtml =
                    item.pinned && !item.status ? `<span class="ag-sb-recent-pin-dot">${PIN_SM_SVG}</span>` : '';
                  const titleHtml = isRenaming
                    ? `<input type="text" class="ag-sb-rename-input" value="${esc(item.title)}" />`
                    : `<span class="ag-sb-recent-title" data-ag-no-i18n="1" title="${esc(item.title)}">${esc(item.title)}</span>`;
                  const projHtml = item.project
                    ? `<span class="ag-sb-recent-project" data-ag-no-i18n="1" title="${esc(item.project)}">${esc(item.project)}</span>`
                    : '';

                  const isUnreadRow = item.status?.kind === 'unread';
                  const markReadBtnHtml = isUnreadRow
                    ? `<button type="button" class="ag-sb-row-act-btn ag-sb-act-mark-read" data-recent-action="toggle-read" aria-label="${esc(t.actMarkRead)}" title="${esc(t.actMarkRead)}">${MARK_READ_SVG}</button>`
                    : '';

                  return `
                    <div role="button" tabindex="0" class="ag-sb-recent-row agy-sidebar-row group" data-recent-id="${esc(item.id)}" data-selected="${selected}" data-pinned="${item.pinned}"${isMenuOpen ? ' data-menu-open="1"' : ''}${isRenaming ? ' data-renaming="1"' : ''}>
                      <span class="ag-sb-recent-row-left">${statusHtml}${pinDotHtml}${titleHtml}</span>
                      ${projHtml}
                      <span class="ag-sb-row-actions">
                        ${markReadBtnHtml}
                        <button type="button" class="ag-sb-row-act-btn" data-recent-action="${firstAct}" aria-label="${esc(firstLabel)}" title="${esc(firstLabel)}">${firstSvg}</button>
                        <button type="button" class="ag-sb-row-act-btn" data-recent-action="pin" data-pinned="${item.pinned}" aria-label="${esc(pinLabel)}" title="${esc(pinLabel)}">${pinSvg}</button>
                        <button type="button" class="ag-sb-row-act-btn" data-recent-action="more" aria-label="${esc(t.actMore)}" title="${esc(t.actMore)}">${KEBAB_SVG}</button>
                      </span>
                    </div>
                  `;
                })
                .join('');
              return `
                <div class="ag-sb-time-group" data-time-group="${grp.key}">
                  <div class="ag-sb-time-group-label">${esc(grp.label)}</div>
                  ${rowsHtml}
                </div>
              `;
            })
            .join('')
        : `<div class="ag-sb-recent-empty">${esc(t.empty)}</div>`;

      wrap.innerHTML = html;
      wrap.__agSbHtml = html;
      wrap.__agSbSig = renderSig;
      this.lastRenderSig = renderSig;
      this.renderWriteCount += 1;
    }

    unmount(resetMode = false) {
      if (!this.mounted) return;
      this.mounted = false;
      if (resetMode) {
        this.recentMode = false;
        window.__ag_sb_recent_mode_state = false;
      }
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      this.observer?.disconnect();
      this.observer = null;
      this.unsubscribe?.();
      this.unsubscribe = null;
      this.storeRef = null;
      this.routerRef = null;
      this.bindingsRef = null;
      window.removeEventListener('focus', this.onFocus);
      window.removeEventListener('blur', this.onFocus);
      document.removeEventListener?.('pointerdown', this.onGlobalPointerDown, true);
      document.removeEventListener?.('keydown', this.onGlobalKeydown, true);
      this.clearModeAttrs();
      this.bellBtn?.remove();
      this.bellBtn = null;
      this.titleLabel?.remove();
      this.titleLabel = null;
      this.sidebarEl = null;
      this.listRootEl = null;
      this.stickyHdrEl = null;
      this.sectionHdrEl = null;
    }
  }

  // ==========================================================================
  // Preferences & Settings -> Appearance Independent Switches
  // ==========================================================================

  function readPrefsFromStorage() {
    const cfg = ctx?.config || {};
    const defaults = {
      recentSection: normalizeBoolPref(cfg.sidebarRecentSection, true),
      folderStatus: normalizeBoolPref(cfg.sidebarFolderStatus, true)
    };
    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaults;
      return {
        recentSection:
          parsed.recentSection !== undefined ? normalizeBoolPref(parsed.recentSection, defaults.recentSection) : defaults.recentSection,
        folderStatus:
          parsed.folderStatus !== undefined ? normalizeBoolPref(parsed.folderStatus, defaults.folderStatus) : defaults.folderStatus
      };
    } catch (e) {
      return defaults;
    }
  }

  function writePrefsToStorage(nextPrefs) {
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({
          recentSection: normalizeBoolPref(nextPrefs.recentSection, true),
          folderStatus: normalizeBoolPref(nextPrefs.folderStatus, true)
        })
      );
    } catch (e) {}
  }

  let disposed = false;
  let prefs = readPrefsFromStorage();
  let lastLangZh = isZhLang();
  let stateWatcherTimer = null;
  let settingsSyncTimer1 = null;
  let settingsSyncTimer2 = null;

  const recentMod = new RecentToggleModule();
  const folderMod = new FolderStatusModule();

  function applyModulesForPrefs() {
    if (disposed) return;
    if (prefs.recentSection) {
      if (!recentMod.mounted) recentMod.mount();
      else recentMod.sync();
    } else if (recentMod.mounted) {
      recentMod.unmount(true);
    }
    if (prefs.folderStatus) {
      if (!folderMod.mounted) folderMod.mount();
      else folderMod.sync();
    } else if (folderMod.mounted) {
      folderMod.unmount();
    }
  }

  function findAppearanceThemeGroup() {
    const marked = document.querySelector?.('[data-slot="toggle-group"][data-ag-theme-toggle-group="1"]');
    if (marked) return marked;
    const groups = document.querySelectorAll?.('.agy-card [data-slot="toggle-group"]') || [];
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      if (g.querySelector?.('button[data-ag-native-theme-slot="light"]')) return g;
      if (g.getAttribute?.('data-ag-theme-toggle-group') === '0') continue;
      const btns = g.querySelectorAll?.('button') || [];
      if (btns.length >= 3) {
        const joined = Array.from(btns)
          .map((b) => String(b.getAttribute?.('aria-label') || ''))
          .join('|');
        if (/light|dark|system|浅色|深色|跟随系统|ライト|ダーク/i.test(joined)) return g;
      }
    }
    return null;
  }

  function syncAppearanceSidebarSettingsRows() {
    const t = getCopy();
    const specs = [
      {
        rowAttr: 'data-ag-sb-recent-row',
        labelAttr: 'data-ag-sb-recent-label',
        descAttr: 'data-ag-sb-recent-desc',
        swAttr: 'data-ag-sb-recent-switch',
        label: t.recentSettingLabel,
        desc: t.recentSettingDesc,
        checked: Boolean(prefs.recentSection)
      },
      {
        rowAttr: 'data-ag-sb-folder-row',
        labelAttr: 'data-ag-sb-folder-label',
        descAttr: 'data-ag-sb-folder-desc',
        swAttr: 'data-ag-sb-folder-switch',
        label: t.folderSettingLabel,
        desc: t.folderSettingDesc,
        checked: Boolean(prefs.folderStatus)
      }
    ];
    for (const spec of specs) {
      const rows = document.querySelectorAll?.(`[${spec.rowAttr}="1"]`) || [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const lbl = row.querySelector?.(`[${spec.labelAttr}="1"]`);
        if (lbl && lbl.textContent !== spec.label) lbl.textContent = spec.label;
        const desc = row.querySelector?.(`[${spec.descAttr}="1"]`);
        if (desc && desc.textContent !== spec.desc) desc.textContent = spec.desc;
        const sw = row.querySelector?.(`[${spec.swAttr}="1"]`);
        if (sw) {
          if (sw.getAttribute('aria-checked') !== String(spec.checked)) {
            sw.setAttribute('aria-checked', String(spec.checked));
          }
          if (sw.getAttribute('aria-label') !== spec.label) {
            sw.setAttribute('aria-label', spec.label);
          }
        }
      }
    }
  }

  function buildSwitchRow(rowClassName, spec, onToggle) {
    const row = document.createElement('div');
    row.setAttribute(spec.rowAttr, '1');
    row.setAttribute('data-ag-sb-ui', '1');
    row.setAttribute('data-ag-plugin-ui', '1');
    row.setAttribute('data-ag-no-i18n', '1');
    row.className = rowClassName;

    const leftCol = document.createElement('div');
    leftCol.className = 'flex-1 flex flex-col gap-0.5';
    const labelInner = document.createElement('div');
    labelInner.className = 'flex items-center gap-1.5';
    const labelSpan = document.createElement('span');
    labelSpan.setAttribute(spec.labelAttr, '1');
    labelSpan.textContent = spec.label;
    labelInner.appendChild(labelSpan);

    const descSpan = document.createElement('span');
    descSpan.className = 'ag-sb-row-desc';
    descSpan.setAttribute(spec.descAttr, '1');
    descSpan.textContent = spec.desc;

    leftCol.appendChild(labelInner);
    leftCol.appendChild(descSpan);

    const rightCol = document.createElement('div');
    rightCol.className = 'shrink-0 flex items-center';
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('data-ag-sb-switch', spec.key);
    sw.setAttribute(spec.swAttr, '1');
    sw.setAttribute('aria-checked', String(spec.checked));
    sw.setAttribute('aria-label', spec.label);
    const thumb = document.createElement('span');
    thumb.className = 'ag-sb-switch-thumb';
    sw.appendChild(thumb);
    sw.addEventListener('click', (ev) => {
      ev.preventDefault?.();
      ev.stopPropagation?.();
      onToggle();
    });
    rightCol.appendChild(sw);

    row.appendChild(leftCol);
    row.appendChild(rightCol);
    return row;
  }

  function ensureAppearanceSidebarSettingsRows() {
    const group = findAppearanceThemeGroup();
    if (!group) return false;
    const themeRow = group.closest ? group.closest('.agy-card > div') : null;
    const card = themeRow ? themeRow.parentElement : null;
    if (!card) return false;

    const rowClassName =
      themeRow?.className || 'py-2 px-3 w-full bg-transparent flex justify-between gap-4 items-center';
    const t = getCopy();

    if (!card.querySelector?.('[data-ag-sb-recent-row="1"]')) {
      card.appendChild(
        buildSwitchRow(
          rowClassName,
          {
            key: 'recentSection',
            rowAttr: 'data-ag-sb-recent-row',
            labelAttr: 'data-ag-sb-recent-label',
            descAttr: 'data-ag-sb-recent-desc',
            swAttr: 'data-ag-sb-recent-switch',
            label: t.recentSettingLabel,
            desc: t.recentSettingDesc,
            checked: Boolean(prefs.recentSection)
          },
          () => setSidebarEnhancePrefs({ recentSection: !prefs.recentSection }, true)
        )
      );
    }

    if (!card.querySelector?.('[data-ag-sb-folder-row="1"]')) {
      card.appendChild(
        buildSwitchRow(
          rowClassName,
          {
            key: 'folderStatus',
            rowAttr: 'data-ag-sb-folder-row',
            labelAttr: 'data-ag-sb-folder-label',
            descAttr: 'data-ag-sb-folder-desc',
            swAttr: 'data-ag-sb-folder-switch',
            label: t.folderSettingLabel,
            desc: t.folderSettingDesc,
            checked: Boolean(prefs.folderStatus)
          },
          () => setSidebarEnhancePrefs({ folderStatus: !prefs.folderStatus }, true)
        )
      );
    }

    syncAppearanceSidebarSettingsRows();
    return true;
  }

  function setSidebarEnhancePrefs(nextPrefs, persist = true) {
    if (!nextPrefs || typeof nextPrefs !== 'object') return;
    prefs = {
      recentSection:
        nextPrefs.recentSection !== undefined
          ? normalizeBoolPref(nextPrefs.recentSection, prefs.recentSection)
          : prefs.recentSection,
      folderStatus:
        nextPrefs.folderStatus !== undefined
          ? normalizeBoolPref(nextPrefs.folderStatus, prefs.folderStatus)
          : prefs.folderStatus
    };
    if (persist) writePrefsToStorage(prefs);
    applyModulesForPrefs();
    syncAppearanceSidebarSettingsRows();
  }

  function pollRuntimeSignals() {
    if (disposed) return;
    const nowZh = isZhLang();
    const langChanged = nowZh !== lastLangZh;
    if (langChanged) {
      lastLangZh = nowZh;
      if (prefs.recentSection && recentMod.mounted && !recentMod.renamingId) recentMod.sync();
      if (prefs.folderStatus && folderMod.mounted) folderMod.sync();
    }
    if (prefs.recentSection && recentMod.mounted && !recentMod.bellBtn?.isConnected) {
      recentMod.sync();
    }
    if (prefs.folderStatus && folderMod.mounted && !folderMod.sidebarEl?.isConnected) {
      folderMod.sync();
    }
    ensureAppearanceSidebarSettingsRows();
  }

  function handleDocumentClick(ev) {
    if (disposed) return;
    const t = ev?.target;
    if (!t || typeof t.closest !== 'function') return;
    if (
      t.closest('[data-testid="settings-button"]') ||
      t.closest('[data-testid^="settings-nav-item-"]') ||
      t.closest('[data-ag-lang-toggle-group="1"]') ||
      t.closest('[data-ag-theme-toggle-group="1"]')
    ) {
      if (settingsSyncTimer1) clearTimeout(settingsSyncTimer1);
      if (settingsSyncTimer2) clearTimeout(settingsSyncTimer2);
      settingsSyncTimer1 = setTimeout(() => {
        settingsSyncTimer1 = null;
        if (!disposed) pollRuntimeSignals();
      }, 80);
      settingsSyncTimer2 = setTimeout(() => {
        settingsSyncTimer2 = null;
        if (!disposed) pollRuntimeSignals();
      }, 260);
    }
  }

  function handleStorageSync(ev) {
    if (disposed || !ev) return;
    if (ev.key === PREFS_STORAGE_KEY) {
      prefs = readPrefsFromStorage();
      applyModulesForPrefs();
      syncAppearanceSidebarSettingsRows();
    }
  }

  function handlePopstate() {
    if (disposed) return;
    if (prefs.recentSection && recentMod.mounted && recentMod.recentMode) recentMod.scheduleSync();
    if (prefs.folderStatus && folderMod.mounted) folderMod.scheduleSync();
  }

  function cleanupSettingsDom() {
    const els = document.querySelectorAll?.('[data-ag-sb-recent-row="1"], [data-ag-sb-folder-row="1"]') || [];
    for (const el of els) el.remove();
  }

  function teardownSidebarEnhance() {
    if (disposed) return;
    disposed = true;
    if (stateWatcherTimer) clearInterval(stateWatcherTimer);
    if (settingsSyncTimer1) clearTimeout(settingsSyncTimer1);
    if (settingsSyncTimer2) clearTimeout(settingsSyncTimer2);
    stateWatcherTimer = settingsSyncTimer1 = settingsSyncTimer2 = null;
    document.removeEventListener?.('click', handleDocumentClick, true);
    window.removeEventListener?.('storage', handleStorageSync);
    window.removeEventListener?.('popstate', handlePopstate);
    recentMod.unmount(false);
    folderMod.unmount();
    resetBindingsCache();
    cleanupSettingsDom();
    try {
      delete window.__ag_teardown_sidebar_enhance_fn;
      delete window.__ag_sync_sidebar_enhance_fn;
      delete window.__ag_set_sidebar_enhance_prefs_fn;
    } catch (e) {
      window.__ag_teardown_sidebar_enhance_fn = null;
      window.__ag_sync_sidebar_enhance_fn = null;
      window.__ag_set_sidebar_enhance_prefs_fn = null;
    }
  }

  window.__ag_teardown_sidebar_enhance_fn = teardownSidebarEnhance;
  window.__ag_sync_sidebar_enhance_fn = () => {
    if (disposed) return;
    pollRuntimeSignals();
    if (prefs.recentSection && recentMod.mounted) recentMod.sync();
    if (prefs.folderStatus && folderMod.mounted) folderMod.sync();
  };
  window.__ag_set_sidebar_enhance_prefs_fn = setSidebarEnhancePrefs;

  if (ctx && ctx.__agSidebarEnhanceExposeForTest) {
    ctx.__agSidebarEnhanceExports = {
      isHiddenConversation,
      classifyConversation,
      aggregateProject,
      conversationIdsForProject,
      renderBadgeIcon,
      secondsOf,
      findSidebarBindings,
      bindingsCache,
      isSelfSidebarMutation,
      isZhLang,
      resolveProjectLabel,
      resolveProjectId,
      selectRecentConversations,
      groupRecentConversations,
      navigateToConversation,
      runConversationAction,
      dispatchSplitConversation,
      FolderStatusModule,
      RecentToggleModule,
      ensureAppearanceSidebarSettingsRows,
      syncAppearanceSidebarSettingsRows,
      setSidebarEnhancePrefs,
      getPrefs: () => ({ ...prefs }),
      teardownSidebarEnhance,
      recentMod,
      folderMod
    };
  }

  document.addEventListener?.('click', handleDocumentClick, true);
  window.addEventListener?.('storage', handleStorageSync);
  window.addEventListener?.('popstate', handlePopstate);

  stateWatcherTimer = setInterval(pollRuntimeSignals, STATE_WATCH_INTERVAL_MS);

  if (typeof ctx?.onCleanup === 'function') {
    ctx.onCleanup(teardownSidebarEnhance);
  } else if (Array.isArray(window.__ag_cleanup_fns)) {
    window.__ag_cleanup_fns.push(teardownSidebarEnhance);
  }

  if (document.body) {
    applyModulesForPrefs();
    ensureAppearanceSidebarSettingsRows();
  }
})(typeof ctx !== 'undefined' ? ctx : undefined);
/* __AG_PLUGIN_SIDEBAR_ENHANCE_END__ */

/* __AG_USER_SIDE_QUESTION_STATUS_START__ */
/**
 * Side Question 3-State Status Sync (Plan A: Precision Telemetry)
 * Tracks right-panel Side Questions (running / pending / unread) via native
 * Redux (sidePanelV2 / startingConversations / trajectorySummaries) and
 * TrajectoriesContext on-demand leases, rendering synced indicators on:
 *   1) Right aux panel side-question tabs (.agy-aux-tab)
 *   2) Top-right side-panel toggle button ([data-testid="toggle-aux-sidebar"])
 *   3) Left sidebar parent rows (Recent view + Native Projects/Pinned list)
 */
(function (ctx) {
  'use strict';

  try {
    if (typeof window.__ag_teardown_sq_status_fn === 'function') {
      window.__ag_teardown_sq_status_fn();
    }
  } catch (e) {}

  if (typeof document !== 'object' || typeof window !== 'object') return;

  const SQ_PREFIX = 'side_question__';
  const SQ_DRAFT = 'side_question__draft';
  const MAX_CURRENT_TAB_LEASES = 12;
  const PRIORITY = { idle: 0, unread: 1, running: 2, pending: 3 };
  const RUN_STATUS = { IDLE: 1, RUNNING: 2, CANCELING: 3, BUSY: 4 };
  const STEP_WAITING = 9;

  const BELL_SVG =
    '<svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 6.5a3.5 3.5 0 1 0-7 0c0 3.2-1.3 4.3-1.3 4.3h9.6s-1.3-1.1-1.3-4.3"/><path d="M6.8 13a1.3 1.3 0 0 0 2.4 0"/></svg>';

  const TAB_SPINNER_HTML =
    '<span aria-hidden="true" class="ag-sq-dot-grid"><span></span><span></span><span></span><span></span></span>';
  const TAB_PENDING_HTML =
    `<span aria-hidden="true" class="ag-sq-pend-wrap">${BELL_SVG}<span class="ag-sq-pend-dot"></span></span>`;
  const TAB_UNREAD_HTML =
    '<span aria-hidden="true" class="ag-sq-unread-wrap"><span class="ag-sq-unread-halo"></span><span class="ag-sq-unread-core"></span></span>';

  let disposed = false;
  let bindings = null;
  let storeUnsub = null;
  let domObs = null;
  let syncTimer = null;
  let rafId = 0;
  let bootTimer = null;

  // sqId -> { parentId, unsubscribe, provider, unsubChange, title }
  const leases = new Map();
  // sqId -> 'running' | 'pending' | 'idle'
  const lastLiveKind = new Map();
  // sqId -> { parentId, title, at }
  const unreadMap = new Map();
  // Optional verification overrides: Map<sqId, { parentId, kind, title }>
  let simOverrides = null;

  function isZh() {
    try {
      const attr = String(document.documentElement?.getAttribute?.('data-ag-lang') || '').toLowerCase();
      if (attr) return attr.startsWith('zh');
      const hdr = document.querySelector('[data-testid="section-header"]');
      const hdrText = (hdr?.textContent || '').trim() || (hdr?.getAttribute?.('data-title') || '');
      if (hdrText) return /[\u4e00-\u9fff]/.test(hdrText);
      const setTxt = (document.querySelector('[data-testid="settings-button"]')?.textContent || '').trim();
      if (setTxt) return /[\u4e00-\u9fff]/.test(setTxt);
      const lang = String(document.documentElement?.lang || '').toLowerCase();
      if (lang) return lang.startsWith('zh');
    } catch {}
    return true;
  }

  function extractSqId(tabId) {
    if (typeof tabId !== 'string') return null;
    if (!tabId.startsWith(SQ_PREFIX) || tabId === SQ_DRAFT || tabId.startsWith(SQ_DRAFT + '__')) return null;
    return tabId.slice(SQ_PREFIX.length) || null;
  }

  function getActiveParentId() {
    try {
      const m = String(location.pathname || '').match(/\/c\/([a-f0-9-]{36})/i);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }

  function findRuntimeBindings() {
    if (bindings?.store && bindings?.trajCtx) return bindings;
    const rootEl = document.getElementById('root') || document.body?.firstElementChild;
    if (!rootEl) return null;
    const fk = Object.keys(rootEl).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactContainer$'));
    if (!fk) return null;

    let store = bindings?.store || null;
    let trajCtx = bindings?.trajCtx || null;
    const queue = [rootEl[fk]];
    const seen = new Set();
    let steps = 0;
    while (queue.length && steps < 6500 && (!store || !trajCtx)) {
      const f = queue.shift();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      steps += 1;
      const mp = f.memoizedProps;
      if (!store) {
        if (mp?.store?.getState && mp?.store?.subscribe) store = mp.store;
        else if (mp?.value?.store?.getState && mp?.value?.store?.subscribe) store = mp.value.store;
      }
      if (!trajCtx) {
        const v = mp?.value;
        if (v && typeof v === 'object' && typeof v.getAgentStates === 'function' && typeof v.subscribe === 'function') {
          trajCtx = v;
        }
      }
      if (f.child) queue.push(f.child);
      if (f.sibling) queue.push(f.sibling);
    }
    if (store && trajCtx) {
      bindings = { store, trajCtx };
      return bindings;
    }
    return null;
  }

  function getPanelState(st, parentId) {
    const toggleBtn = document.querySelector('[data-testid="toggle-aux-sidebar"]');
    const expanded = toggleBtn?.getAttribute('aria-expanded') === 'true';
    const strip = document.querySelector('[data-side-panel-strip="true"]');
    const domActiveTabId = strip?.getAttribute('data-active-tab-id') || '';
    const pane = parentId ? (st?.sidePanelV2?.conversationPanes?.[parentId] || st?.sidePanel?.conversationPanes?.[parentId]) : null;
    const activeTabId = domActiveTabId || pane?.activeTabId || '';
    return { toggleBtn, expanded, strip, activeTabId };
  }

  function isVisibleAndFocused(sqId, parentId, panelState) {
    if (!sqId || !parentId) return false;
    const activeParent = getActiveParentId();
    if (activeParent !== parentId) return false;
    if (!panelState.expanded) return false;
    if (panelState.activeTabId !== SQ_PREFIX + sqId) return false;
    try {
      if (typeof document.hasFocus === 'function' && !document.hasFocus()) return false;
      if (document.hidden) return false;
    } catch {}
    return true;
  }

  function resolveTitle(sqId, parentId, st) {
    const summaries = st?.trajectorySummaries?.summaries || {};
    const fromAnn = parentId ? summaries[parentId]?.annotations?.sideQuestionTitles?.[sqId] : '';
    if (fromAnn && typeof fromAnn === 'string') return fromAnn;
    try {
      const btn = document.querySelector(`button[data-tab-id="${CSS.escape(SQ_PREFIX + sqId)}"]`);
      const t = btn?.getAttribute('title') || btn?.querySelector('.agy-aux-tab-title')?.textContent?.trim();
      if (t) return t;
    } catch {}
    const fromExt = st?.trajectorySummaries?.externalSummaries?.[sqId];
    if (fromExt?.annotations?.title || fromExt?.summary) return fromExt.annotations?.title || fromExt.summary;
    return isZh() ? '支线提问' : 'Side Question';
  }

  function buildParentMap(st) {
    // sqId -> parentId
    const sqToParent = new Map();
    const panes = st?.sidePanelV2?.conversationPanes || st?.sidePanel?.conversationPanes || {};
    for (const [pid, pane] of Object.entries(panes)) {
      const tabs = pane?.tabs || [];
      for (const tab of tabs) {
        const sqId = extractSqId(tab?.id);
        const owner = tab?.content?.sideQuestionView?.parentCascadeId || pid;
        if (sqId && owner) sqToParent.set(sqId, owner);
      }
    }
    const summaries = st?.trajectorySummaries?.summaries || {};
    const hasSq = st?.trajectorySummaries?.indexes?.hasSideQuestions;
    if (hasSq && typeof hasSq === 'object') {
      const pids = hasSq instanceof Set ? [...hasSq] : Object.keys(hasSq);
      for (const pid of pids) {
        const ids = summaries[pid]?.annotations?.sideQuestionCascadeIds || [];
        for (const sqId of ids) {
          if (sqId && !sqToParent.has(sqId)) sqToParent.set(sqId, pid);
        }
      }
    }
    return sqToParent;
  }

  function collectCurrentParentSqIds(st, activeParentId) {
    const out = [];
    const seen = new Set();
    const add = (id) => {
      if (!id || seen.has(id)) return;
      seen.add(id);
      out.push(id);
    };
    if (activeParentId) {
      const pane = st?.sidePanelV2?.conversationPanes?.[activeParentId] || st?.sidePanel?.conversationPanes?.[activeParentId];
      for (const tab of pane?.tabs || []) {
        const sqId = extractSqId(tab?.id);
        if (sqId) add(sqId);
      }
    }
    // Also pick up live DOM tabs / mounted side-question conversation
    const strip = document.querySelector('[data-side-panel-strip="true"]');
    if (strip) {
      for (const btn of strip.querySelectorAll('button[data-tab-id^="side_question__"]')) {
        const sqId = extractSqId(btn.getAttribute('data-tab-id'));
        if (sqId) add(sqId);
      }
    }
    const mountedConv = document.querySelector('[data-testid="side-question-tab-conversation"][data-cascade-id]');
    if (mountedConv) {
      const cid = mountedConv.getAttribute('data-cascade-id');
      if (cid && cid !== activeParentId) add(cid);
    }
    return out.slice(0, MAX_CURRENT_TAB_LEASES);
  }

  function classifyLiveKind(sqId, provider, st) {
    const starting = st?.conversation?.startingConversations;
    if (Array.isArray(starting)) {
      for (const item of starting) {
        if (item?.conversationId === sqId) {
          const s = item.status ?? 'creating';
          if (s === 'creating' || s === 'sendingInitial') return 'running';
        }
      }
    }

    let snap = null;
    try {
      snap = typeof provider?.getState === 'function' ? provider.getState() : null;
    } catch {}
    if (snap) {
      if (Array.isArray(snap.waitingSteps) && snap.waitingSteps.length > 0) return 'pending';
      const steps = snap.trajectorySlice?.stepsSlice?.steps || snap.steps;
      if (Array.isArray(steps) && steps.length > 0) {
        const from = Math.max(0, steps.length - 15);
        for (let i = steps.length - 1; i >= from; i -= 1) {
          if (steps[i]?.status === STEP_WAITING) return 'pending';
        }
      }
      if (
        snap.status === RUN_STATUS.RUNNING ||
        snap.status === RUN_STATUS.CANCELING ||
        snap.status === RUN_STATUS.BUSY ||
        snap.fullyIdle === false ||
        (Array.isArray(snap.backgroundCommands) && snap.backgroundCommands.length > 0) ||
        (Array.isArray(snap.pendingAgentMessages) && snap.pendingAgentMessages.length > 0)
      ) {
        return 'running';
      }
    }

    const ext = st?.trajectorySummaries?.externalSummaries?.[sqId];
    if (ext && !ext.killed) {
      if (Array.isArray(ext.waitingSteps) && ext.waitingSteps.length > 0) return 'pending';
      if (
        ext.status === RUN_STATUS.RUNNING ||
        ext.status === RUN_STATUS.CANCELING ||
        ext.status === RUN_STATUS.BUSY ||
        ext.notFullyIdle
      ) {
        return 'running';
      }
    }

    return 'idle';
  }

  function acquireLease(sqId, parentId, trajCtx, st) {
    if (leases.has(sqId)) {
      const existing = leases.get(sqId);
      if (parentId) existing.parentId = parentId;
      existing.title = resolveTitle(sqId, existing.parentId, st);
      return existing;
    }
    try {
      const sub = trajCtx.subscribe(sqId);
      if (!sub || !sub.agentStateProvider) return null;
      const provider = sub.agentStateProvider;
      let unsubChange = null;
      if (typeof provider.onDidChange === 'function') {
        unsubChange = provider.onDidChange(() => scheduleSync());
      }
      const entry = {
        sqId,
        parentId: parentId || null,
        provider,
        unsubscribe: typeof sub.unsubscribe === 'function' ? sub.unsubscribe : () => {},
        unsubChange: typeof unsubChange === 'function' ? unsubChange : () => {},
        title: resolveTitle(sqId, parentId, st)
      };
      leases.set(sqId, entry);
      return entry;
    } catch {
      return null;
    }
  }

  function releaseLease(sqId) {
    const entry = leases.get(sqId);
    if (!entry) return;
    leases.delete(sqId);
    try { entry.unsubChange?.(); } catch {}
    try { entry.unsubscribe?.(); } catch {}
  }

  function pickHigher(a, b) {
    return (PRIORITY[b] || 0) > (PRIORITY[a] || 0) ? b : a;
  }

  function formatStatusLabel(kind, zh) {
    if (zh) {
      if (kind === 'pending') return '支线待处理';
      if (kind === 'running') return '支线进行中';
      if (kind === 'unread') return '支线未读';
      return '支线';
    }
    if (kind === 'pending') return 'Side question needs attention';
    if (kind === 'running') return 'Side question running';
    if (kind === 'unread') return 'Side question unread';
    return 'Side question';
  }

  function computeModel() {
    const b = findRuntimeBindings();
    const st = b?.store?.getState?.() || null;
    const trajCtx = b?.trajCtx || null;
    const activeParentId = getActiveParentId();
    const panelState = getPanelState(st, activeParentId);
    const sqToParent = st ? buildParentMap(st) : new Map();

    const currentSqIds = st ? collectCurrentParentSqIds(st, activeParentId) : [];
    const currentSet = new Set(currentSqIds);

    // 1. Discover any already-subscribed side questions in trajCtx.getAgentStates()
    const desiredIds = new Map(); // sqId -> parentId
    for (const sqId of currentSqIds) {
      desiredIds.set(sqId, sqToParent.get(sqId) || activeParentId);
    }
    if (trajCtx) {
      try {
        const statesMap = trajCtx.getAgentStates();
        if (statesMap && typeof statesMap.keys === 'function') {
          for (const cid of statesMap.keys()) {
            const owner = sqToParent.get(cid);
            if (owner) desiredIds.set(cid, owner);
          }
        }
      } catch {}
    }
    // Also keep watching existing background leases until they settle to idle
    for (const [sqId, entry] of leases.entries()) {
      if (!desiredIds.has(sqId)) {
        const owner = sqToParent.get(sqId) || entry.parentId;
        desiredIds.set(sqId, owner);
      }
    }

    // 2. Acquire leases & evaluate live kinds
    const bySq = new Map(); // sqId -> { sqId, parentId, kind, title }
    if (trajCtx) {
      for (const [sqId, ownerId] of desiredIds.entries()) {
        const entry = acquireLease(sqId, ownerId, trajCtx, st);
        const parentId = ownerId || entry?.parentId || null;
        const title = entry?.title || resolveTitle(sqId, parentId, st);
        const liveKind = classifyLiveKind(sqId, entry?.provider || trajCtx.peek?.(sqId), st);
        const prevKind = lastLiveKind.get(sqId) || 'idle';
        const visibleFocused = isVisibleAndFocused(sqId, parentId, panelState);

        // Edge trigger: active -> idle while not currently viewing that side question
        if ((prevKind === 'running' || prevKind === 'pending') && liveKind === 'idle' && !visibleFocused) {
          unreadMap.set(sqId, { parentId, title, at: Date.now() });
        }
        // Auto-clear unread when user is viewing that exact side question tab with focus
        if (visibleFocused && unreadMap.has(sqId)) {
          unreadMap.delete(sqId);
        }
        lastLiveKind.set(sqId, liveKind);

        const effectiveKind = liveKind !== 'idle' ? liveKind : (unreadMap.has(sqId) ? 'unread' : 'idle');
        if (effectiveKind !== 'idle') {
          bySq.set(sqId, { sqId, parentId, kind: effectiveKind, title });
        }

        // Release lease if no longer in active parent's open tabs AND settled to idle
        if (!currentSet.has(sqId) && liveKind === 'idle') {
          releaseLease(sqId);
        }
      }
    }

    // Include remaining unread entries (even after lease release) & prune deleted ones
    for (const [sqId, info] of [...unreadMap.entries()]) {
      const parentId = sqToParent.get(sqId) || info.parentId;
      if (isVisibleAndFocused(sqId, parentId, panelState)) {
        unreadMap.delete(sqId);
        continue;
      }
      if (st && sqToParent.size > 0 && !sqToParent.has(sqId) && !currentSet.has(sqId)) {
        unreadMap.delete(sqId);
        lastLiveKind.delete(sqId);
        continue;
      }
      if (!bySq.has(sqId)) {
        bySq.set(sqId, { sqId, parentId, kind: 'unread', title: resolveTitle(sqId, parentId, st) || info.title });
      }
    }

    // Merge optional verification overrides (no-op in normal operation)
    if (simOverrides && simOverrides.size > 0) {
      for (const [sqId, ov] of simOverrides.entries()) {
        bySq.set(sqId, {
          sqId,
          parentId: ov.parentId || sqToParent.get(sqId) || activeParentId,
          kind: ov.kind,
          title: ov.title || resolveTitle(sqId, ov.parentId || activeParentId, st)
        });
      }
    }

    // Aggregate by parentId
    const byParent = new Map(); // parentId -> { kind, items: [] }
    for (const item of bySq.values()) {
      if (!item.parentId || item.kind === 'idle') continue;
      let bucket = byParent.get(item.parentId);
      if (!bucket) {
        bucket = { kind: 'idle', items: [] };
        byParent.set(item.parentId, bucket);
      }
      bucket.kind = pickHigher(bucket.kind, item.kind);
      bucket.items.push(item);
    }
    for (const bucket of byParent.values()) {
      bucket.items.sort((a, b) => (PRIORITY[b.kind] || 0) - (PRIORITY[a.kind] || 0));
    }

    return { activeParentId, panelState, bySq, byParent };
  }

  function renderAuxTabs(model) {
    const strip = model.panelState.strip;
    if (!strip) return;
    const zh = isZh();
    const buttons = strip.querySelectorAll('button[data-tab-id^="side_question__"]');
    for (const btn of buttons) {
      const sqId = extractSqId(btn.getAttribute('data-tab-id'));
      if (!sqId) continue;
      const tabWrap = btn.closest('.agy-aux-tab');
      if (!tabWrap) continue;
      const info = model.bySq.get(sqId);
      const kind = info?.kind || 'idle';
      const prevState = tabWrap.getAttribute('data-ag-sq-state') || 'idle';
      if (kind === 'idle') {
        if (prevState !== 'idle') tabWrap.removeAttribute('data-ag-sq-state');
        const old = btn.querySelector('.ag-sq-tab-indicator');
        if (old) old.remove();
        continue;
      }
      if (prevState !== kind) tabWrap.setAttribute('data-ag-sq-state', kind);
      const iconHost = btn.querySelector('.w-4.h-4') || btn.firstElementChild;
      if (!iconHost) continue;
      let ind = iconHost.querySelector('.ag-sq-tab-indicator');
      if (!ind) {
        ind = document.createElement('span');
        ind.className = 'ag-sq-tab-indicator';
        ind.setAttribute('data-ag-sq-ui', '1');
        ind.setAttribute('data-ag-plugin-ui', '1');
        ind.setAttribute('data-ag-no-i18n', '1');
        iconHost.appendChild(ind);
      }
      if (ind.getAttribute('data-ag-sq-kind') !== kind) {
        ind.setAttribute('data-ag-sq-kind', kind);
        ind.setAttribute('aria-label', formatStatusLabel(kind, zh));
        ind.innerHTML =
          kind === 'running' ? TAB_SPINNER_HTML : kind === 'pending' ? TAB_PENDING_HTML : TAB_UNREAD_HTML;
      }
    }
  }

  function buildSummaryTooltip(items, zh) {
    if (!items || !items.length) return '';
    return items
      .slice(0, 4)
      .map((it) => `${formatStatusLabel(it.kind, zh)}：${it.title}`)
      .join('\n');
  }

  function renderToggleButton(model) {
    const btn = model.panelState.toggleBtn;
    if (!btn) return;
    const zh = isZh();
    const bucket = model.activeParentId ? model.byParent.get(model.activeParentId) : null;
    const isViewingSq = typeof model.panelState.activeTabId === 'string' && model.panelState.activeTabId.startsWith(SQ_PREFIX);
    // Show badge when right panel is collapsed, OR expanded on a non-side-question tab (file/review/terminal)
    const shouldShow = !!(bucket && bucket.kind !== 'idle' && (!model.panelState.expanded || !isViewingSq));

    if (!shouldShow) {
      if (btn.hasAttribute('data-ag-sq-btn-state')) btn.removeAttribute('data-ag-sq-btn-state');
      const old = btn.querySelector('.ag-sq-toggle-badge');
      if (old) old.remove();
      if (btn.dataset.agSqHadTitle === '1') {
        if (btn.dataset.agSqOrigTitle) btn.setAttribute('title', btn.dataset.agSqOrigTitle);
        else btn.removeAttribute('title');
        delete btn.dataset.agSqHadTitle;
        delete btn.dataset.agSqOrigTitle;
      }
      return;
    }

    const kind = bucket.kind;
    if (btn.getAttribute('data-ag-sq-btn-state') !== kind) {
      btn.setAttribute('data-ag-sq-btn-state', kind);
    }
    let badge = btn.querySelector('.ag-sq-toggle-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'ag-sq-toggle-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.setAttribute('data-ag-sq-ui', '1');
      badge.setAttribute('data-ag-plugin-ui', '1');
      badge.setAttribute('data-ag-no-i18n', '1');
      btn.appendChild(badge);
    }
    if (badge.getAttribute('data-ag-sq-kind') !== kind) {
      badge.setAttribute('data-ag-sq-kind', kind);
    }
    const tip = buildSummaryTooltip(bucket.items, zh);
    if (btn.dataset.agSqHadTitle !== '1') {
      btn.dataset.agSqOrigTitle = btn.getAttribute('title') || '';
      btn.dataset.agSqHadTitle = '1';
    }
    if (btn.getAttribute('title') !== tip) btn.setAttribute('title', tip);
  }

  function upsertRowPill(row, host, insertBeforeNode, bucket, zh) {
    const existing = row.querySelector('.ag-sq-row-pill');
    if (!bucket || bucket.kind === 'idle') {
      if (existing) existing.remove();
      return;
    }
    const count = bucket.items.length;
    const labelText = zh ? (count > 1 ? `支线·${count}` : '支线') : (count > 1 ? `Side·${count}` : 'Side');
    const tip = buildSummaryTooltip(bucket.items, zh);
    const sig = `${bucket.kind}|${labelText}|${tip}`;

    let pill = existing;
    if (!pill || pill.parentElement !== host) {
      if (pill) pill.remove();
      pill = document.createElement('span');
      pill.className = 'ag-sq-row-pill';
      pill.setAttribute('data-ag-sq-ui', '1');
      pill.setAttribute('data-ag-plugin-ui', '1');
      pill.setAttribute('data-ag-no-i18n', '1');
      pill.innerHTML = '<span class="ag-sq-row-pill-dot" aria-hidden="true"></span><span class="ag-sq-row-pill-label"></span>';
      if (insertBeforeNode && insertBeforeNode.parentElement === host) {
        host.insertBefore(pill, insertBeforeNode);
      } else {
        host.appendChild(pill);
      }
    }
    if (pill.dataset.agSqSig !== sig) {
      pill.dataset.agSqSig = sig;
      pill.setAttribute('data-ag-sq-state', bucket.kind);
      pill.setAttribute('title', tip);
      const lbl = pill.querySelector('.ag-sq-row-pill-label');
      if (lbl && lbl.textContent !== labelText) lbl.textContent = labelText;
    }
  }

  function renderSidebarParentPills(model) {
    const zh = isZh();

    // 1) Recent view rows (#ag-sb-recent-list-wrap)
    const recentRows = document.querySelectorAll('#ag-sb-recent-list-wrap .ag-sb-recent-row[data-recent-id]');
    for (const row of recentRows) {
      const pid = row.getAttribute('data-recent-id');
      const bucket = pid ? model.byParent.get(pid) : null;
      const beforeNode = row.querySelector('.ag-sb-recent-project') || row.querySelector('.ag-sb-row-actions');
      upsertRowPill(row, row, beforeNode, bucket, zh);
    }

    // 2) Native sidebar rows ([data-testid="conversation-row-sidebar"])
    const nativeRows = document.querySelectorAll('[data-testid="conversation-row-sidebar"][data-cascade-id]');
    for (const row of nativeRows) {
      const pid = row.getAttribute('data-cascade-id');
      const bucket = pid ? model.byParent.get(pid) : null;
      const statusBox = row.querySelector('.agy-row-status')?.parentElement;
      const rightHost = statusBox?.parentElement || row;
      upsertRowPill(row, rightHost, statusBox || null, bucket, zh);
    }
  }

  function syncNow() {
    if (disposed) return;
    try {
      const model = computeModel();
      renderAuxTabs(model);
      renderToggleButton(model);
      renderSidebarParentPills(model);
    } catch {}
  }

  function scheduleSync() {
    if (disposed) return;
    if (syncTimer) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      if (disposed) return;
      if (typeof requestAnimationFrame === 'function') {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          syncNow();
        });
      } else {
        syncNow();
      }
    }, 90);
  }

  const SKIP_MUTATION_SEL = '[data-ag-sq-ui="1"], [data-markdown-root], [data-testid="agent-response"], .monaco-editor, .xterm';

  function shouldSkipMutations(mutations) {
    for (const m of mutations) {
      const target = m.target;
      if (target && target.nodeType === 1 && target.closest?.(SKIP_MUTATION_SEL)) continue;
      if (m.type === 'attributes' && m.attributeName && m.attributeName.startsWith('data-ag-sq-')) continue;
      if (m.type === 'childList') {
        const nodes = [...(m.addedNodes || []), ...(m.removedNodes || [])];
        if (nodes.length > 0 && nodes.every((n) => n.nodeType === 1 && n.getAttribute?.('data-ag-sq-ui') === '1')) {
          continue;
        }
      }
      return false;
    }
    return true;
  }

  function attachStoreIfReady() {
    if (disposed || storeUnsub) return !!storeUnsub;
    const b = findRuntimeBindings();
    if (!b?.store) return false;
    try {
      storeUnsub = b.store.subscribe(() => scheduleSync());
      return true;
    } catch {
      return false;
    }
  }

  function attachDomObserver() {
    if (disposed || domObs || !document.body) return;
    domObs = new MutationObserver((mutations) => {
      if (shouldSkipMutations(mutations)) return;
      if (!storeUnsub) attachStoreIfReady();
      scheduleSync();
    });
    domObs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-expanded', 'data-active-tab-id', 'data-ag-lang']
    });
  }

  function onFocusOrRoute() {
    scheduleSync();
  }

  function teardown() {
    if (disposed) return;
    disposed = true;
    if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
    if (bootTimer) { clearInterval(bootTimer); bootTimer = null; }
    if (rafId) { try { cancelAnimationFrame(rafId); } catch {} rafId = 0; }
    if (storeUnsub) { try { storeUnsub(); } catch {} storeUnsub = null; }
    if (domObs) { try { domObs.disconnect(); } catch {} domObs = null; }
    window.removeEventListener('popstate', onFocusOrRoute);
    window.removeEventListener('focus', onFocusOrRoute);
    document.removeEventListener('visibilitychange', onFocusOrRoute);
    for (const sqId of [...leases.keys()]) releaseLease(sqId);
    lastLiveKind.clear();
    unreadMap.clear();
    simOverrides = null;
    try {
      document.querySelectorAll('[data-ag-sq-ui="1"]').forEach((el) => el.remove());
      document.querySelectorAll('[data-ag-sq-state]').forEach((el) => el.removeAttribute('data-ag-sq-state'));
      document.querySelectorAll('[data-ag-sq-btn-state]').forEach((el) => el.removeAttribute('data-ag-sq-btn-state'));
    } catch {}
    if (window.__ag_teardown_sq_status_fn === teardown) delete window.__ag_teardown_sq_status_fn;
    if (window.__ag_sq_status) delete window.__ag_sq_status;
  }

  window.__ag_teardown_sq_status_fn = teardown;
  window.__ag_sq_status = {
    getSnapshot: () => {
      const m = computeModel();
      return {
        activeParentId: m.activeParentId,
        panelExpanded: m.panelState.expanded,
        activeTabId: m.panelState.activeTabId,
        leaseCount: leases.size,
        leases: [...leases.keys()],
        unread: [...unreadMap.keys()],
        bySq: Object.fromEntries(m.bySq.entries()),
        byParent: Object.fromEntries([...m.byParent.entries()].map(([k, v]) => [k, { kind: v.kind, count: v.items.length }]))
      };
    },
    setSimOverrides: (entries) => {
      simOverrides = new Map(entries || []);
      syncNow();
    },
    clearSimOverrides: () => {
      simOverrides = null;
      syncNow();
    },
    sync: syncNow
  };

  if (typeof ctx?.onCleanup === 'function') {
    ctx.onCleanup(teardown);
  } else if (Array.isArray(window.__ag_cleanup_fns)) {
    window.__ag_cleanup_fns.push(teardown);
  }

  window.addEventListener('popstate', onFocusOrRoute);
  window.addEventListener('focus', onFocusOrRoute);
  document.addEventListener('visibilitychange', onFocusOrRoute);

  attachDomObserver();
  if (!attachStoreIfReady()) {
    let tries = 0;
    bootTimer = setInterval(() => {
      tries += 1;
      if (disposed || attachStoreIfReady() || tries > 20) {
        clearInterval(bootTimer);
        bootTimer = null;
        if (!disposed) syncNow();
      }
    }, 600);
  }
  syncNow();
})(typeof ctx !== 'undefined' ? ctx : undefined);
/* __AG_USER_SIDE_QUESTION_STATUS_END__ */

/* __AG_USER_SESSION_MODES_START__ */
/**
 * Clickable Ponytail / i-have-adhd Session Mode Pills in the Sidebar Settings Row
 * Ported from Kiasma1/antigravity-codex-theme (backed by core/daemon.mjs SQLite reader)
 */
(function (ctx) {
  if (window.top !== window) return;

  const CONTAINER_ID = 'ag-session-modes';
  const TOAST_ID = 'ag-u-toast';
  const EDITOR_SEL = '[data-lexical-editor="true"]';
  const HOME_SEL = '[data-testid="home-greeting"], [data-testid="home-splash-content"]';
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const MIN_BTN_WIDTH = 175;

  const PONYTAIL_CYCLE = ['/ponytail full', '/ponytail ultra', '/ponytail lite', 'stop ponytail'];
  const ADHD_CYCLE = ['stop adhd mode', '/i-have-adhd'];
  const MANAGED_COMMANDS = new Set([...PONYTAIL_CYCLE, '/ponytail off', ...ADHD_CYCLE]);
  const RE_MODE_CMD =
    /(?:^|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])(?:(\/ponytail)(?:\s+(lite|full|ultra|off))?(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(\/i-have-adhd)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(stop\s+ponytail)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(stop\s+adhd(?:\s+mode)?)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(normal\s+mode)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）]))/gi;

  if (typeof window.__ag_teardown_session_modes_fn === 'function') {
    try { window.__ag_teardown_session_modes_fn(); } catch {}
  }
  for (const staleId of [CONTAINER_ID, TOAST_ID]) {
    try { document.getElementById(staleId)?.remove(); } catch {}
  }

  let disposed = false;
  let obsTimer = null;
  let toastTimer = null;
  let lastRenderSig = '';
  let lastRequestedCid = '';
  let lastRequestedTurnCount = -1;
  const modeReqStartedAt = new Map();
  let observedBtn = null;
  let observedHost = null;
  let resizeObs = null;

  const modesByCid = (window.__ag_session_modes_by_cid = window.__ag_session_modes_by_cid || {});

  function normalizeCmdText(str) {
    return String(str || '')
      .replace(/[\u200B-\u200D\uFEFF\n\r]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function isManagedCommand(str) {
    const norm = normalizeCmdText(str);
    return !norm || MANAGED_COMMANDS.has(norm);
  }

  function nextPonytailCommand(info, currentEditorText) {
    const curNorm = normalizeCmdText(currentEditorText);
    const curIdx = PONYTAIL_CYCLE.indexOf(curNorm);
    if (curIdx >= 0) return PONYTAIL_CYCLE[(curIdx + 1) % PONYTAIL_CYCLE.length];
    if (!info || !info.active) return '/ponytail full';
    const lvl = String(info.level || 'full').toLowerCase();
    if (lvl === 'ultra') return '/ponytail lite';
    if (lvl === 'lite') return 'stop ponytail';
    return '/ponytail ultra';
  }

  const RE_CMD_BOUNDARY = /[\s,.;:!?，。；：！？"'“”‘’「」『』()（）]/;

  function findTrailingCommand(curNorm, commands) {
    if (!curNorm || !Array.isArray(commands)) return '';
    for (let i = 0; i < commands.length; i++) {
      const c = normalizeCmdText(commands[i]);
      if (!c) continue;
      if (curNorm === c) return c;
      if (curNorm.endsWith(c)) {
        const prev = curNorm[curNorm.length - c.length - 1];
        if (!prev || RE_CMD_BOUNDARY.test(prev)) return c;
      }
    }
    return '';
  }

  function nextAdhdCommand(info, currentEditorText) {
    const tail = findTrailingCommand(normalizeCmdText(currentEditorText), ADHD_CYCLE);
    if (tail === 'stop adhd mode') return '/i-have-adhd';
    if (tail === '/i-have-adhd') return 'stop adhd mode';
    return info && info.active ? 'stop adhd mode' : '/i-have-adhd';
  }

  function applyLocalChatModeCommands(baseModes, userTexts) {
    const pBase = baseModes && baseModes.ponytail ? Object.assign({}, baseModes.ponytail) : null;
    const aBase = baseModes && baseModes.adhd ? Object.assign({}, baseModes.adhd) : null;
    if (!Array.isArray(userTexts) || userTexts.length === 0) return baseModes || null;
    let ponytail = pBase;
    let adhd = aBase;
    let touched = false;
    const pDisabled = Boolean(pBase && pBase.source === 'plugin-disabled');
    const aDisabled = Boolean(aBase && aBase.source === 'plugin-disabled');

    for (let i = 0; i < userTexts.length; i++) {
      const raw = String(userTexts[i] || '');
      if (!raw) continue;
      const cleaned = raw.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]+`/g, ' ');
      RE_MODE_CMD.lastIndex = 0;
      let m;
      while ((m = RE_MODE_CMD.exec(cleaned)) !== null) {
        touched = true;
        if (m[1]) {
          const arg = (m[2] || '').toLowerCase();
          if (arg === 'off') {
            ponytail = { active: false, level: '', source: 'chat-off' };
          } else if (!pDisabled) {
            ponytail = { active: true, level: arg || (ponytail && ponytail.level) || 'full', source: 'chat-on' };
          }
        } else if (m[3]) {
          if (!aDisabled) adhd = { active: true, source: 'chat-on' };
        } else if (m[4]) {
          ponytail = { active: false, level: '', source: 'chat-off' };
        } else if (m[5]) {
          adhd = { active: false, source: 'chat-off' };
        } else if (m[6]) {
          ponytail = { active: false, level: '', source: 'chat-off' };
          adhd = { active: false, source: 'chat-off' };
        }
      }
    }
    if (!touched) return baseModes || null;
    return { ponytail, adhd };
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest && el.closest('[hidden]')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function showToast(msg, tone = 'info', durationMs = 1900) {
    if (disposed || !document.body || !msg) return;
    let el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.setAttribute('data-tone', tone);
    el.setAttribute('data-visible', 'true');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastTimer = null;
      const cur = document.getElementById(TOAST_ID);
      if (cur) cur.removeAttribute('data-visible');
    }, durationMs);
  }

  function getEditorText(editor) {
    if (!editor) return '';
    return (editor.innerText || editor.textContent || '').replace(/[\u200B-\u200D\uFEFF\n\r]/g, '').trim();
  }

  function findComposerEditor() {
    const activeEl = document.activeElement;
    const focused = activeEl && activeEl.closest ? activeEl.closest(EDITOR_SEL) : null;
    if (isElementVisible(focused)) return focused;
    const all = Array.from(document.querySelectorAll(EDITOR_SEL)).filter(isElementVisible);
    if (all.length === 0) return null;
    const main = all.find((ed) => !ed.closest('[data-testid="side-question-tab-content"]'));
    return main || all[0];
  }

  function selectAllInEditor(editor) {
    try {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(editor);
      sel.removeAllRanges();
      sel.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    } catch {}
  }

  function collapseCaretToEnd(editor) {
    try {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      const ps = editor.querySelectorAll('p');
      const target = ps.length > 0 ? ps[ps.length - 1] : editor;
      range.selectNodeContents(target);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
    } catch {}
  }

  function selectTrailingTextInEditor(editor, tailCmd) {
    try {
      const target = normalizeCmdText(tailCmd);
      if (!target) return null;
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);

      let tIdx = target.length - 1;
      let endNode = null;
      let endOffset = 0;
      let startNode = null;
      let startOffset = 0;
      let started = false;
      let skipExtraWs = false;

      for (let i = nodes.length - 1; i >= 0 && tIdx >= 0; i--) {
        const node = nodes[i];
        const raw = node.nodeValue || '';
        for (let j = raw.length - 1; j >= 0 && tIdx >= 0; j--) {
          const ch = raw[j];
          if (/[\u200B-\u200D\uFEFF]/.test(ch)) continue;
          if (!started) {
            if (/\s/.test(ch)) continue;
            started = true;
            endNode = node;
            endOffset = j + 1;
          }
          if (skipExtraWs) {
            if (/\s/.test(ch)) continue;
            skipExtraWs = false;
          }
          if (target[tIdx] === ' ') {
            if (!/\s/.test(ch)) return null;
            tIdx--;
            skipExtraWs = true;
            startNode = node;
            startOffset = j;
            continue;
          }
          if (ch.toLowerCase() !== target[tIdx]) return null;
          tIdx--;
          startNode = node;
          startOffset = j;
        }
      }

      if (tIdx >= 0 || !startNode || !endNode) return null;
      const sel = window.getSelection();
      if (!sel) return null;
      const range = document.createRange();
      range.setStart(startNode, startOffset);
      range.setEnd(endNode, endOffset);
      sel.removeAllRanges();
      sel.addRange(range);
      document.dispatchEvent(new Event('selectionchange'));
      return range;
    } catch {
      return null;
    }
  }

  function fillComposerCommand(cmd, opts = {}) {
    const editor = findComposerEditor();
    if (!editor) {
      showToast('未找到当前输入框', 'warn');
      return false;
    }
    const curText = getEditorText(editor);
    const curNorm = normalizeCmdText(curText);
    const cmdNorm = normalizeCmdText(cmd);
    const appendIfDraft = Boolean(opts.appendIfDraft);
    const tailMatch = appendIfDraft ? findTrailingCommand(curNorm, opts.replaceCommands) : '';
    const replaceAll = !curText || (appendIfDraft ? Boolean(tailMatch) && curNorm === tailMatch : isManagedCommand(curText));
    const replaceTail = !replaceAll && appendIfDraft && Boolean(tailMatch);

    if (!replaceAll && !appendIfDraft) {
      showToast('输入框已有草稿，未覆盖（请清空后再点或手动输入 ' + cmd + '）', 'warn', 2600);
      return false;
    }

    const rawText = (editor.innerText || editor.textContent || '').replace(/[\u200B-\u200D\uFEFF]/g, '');
    const insertText = replaceAll || replaceTail ? cmd : (/[\s\n\r]$/.test(rawText) ? cmd : ' ' + cmd);
    const expectedNorm = replaceAll
      ? cmdNorm
      : replaceTail
        ? normalizeCmdText(curNorm.slice(0, curNorm.length - tailMatch.length) + cmdNorm)
        : normalizeCmdText(curNorm + ' ' + cmdNorm);

    editor.focus();
    let targetRange = null;
    if (replaceAll && curText) {
      selectAllInEditor(editor);
    } else if (replaceTail) {
      targetRange = selectTrailingTextInEditor(editor, tailMatch);
      if (!targetRange) {
        collapseCaretToEnd(editor);
        showToast('未能选中末尾指令，请手动修改为 ' + cmd, 'warn', 2400);
        return false;
      }
    } else {
      collapseCaretToEnd(editor);
    }

    try {
      const evInit = { inputType: 'insertText', data: insertText, bubbles: true, cancelable: true };
      if (targetRange && typeof StaticRange === 'function') {
        try { evInit.targetRanges = [new StaticRange(targetRange)]; } catch {}
      }
      editor.dispatchEvent(new InputEvent('beforeinput', evInit));
    } catch {}

    requestAnimationFrame(() => {
      if (disposed || !editor.isConnected) return;
      const afterNorm = normalizeCmdText(getEditorText(editor));
      if (afterNorm !== expectedNorm) {
        editor.focus();
        let ready = true;
        if (replaceAll) selectAllInEditor(editor);
        else if (replaceTail) ready = Boolean(selectTrailingTextInEditor(editor, tailMatch));
        else collapseCaretToEnd(editor);
        if (ready) {
          try {
            const dt = new DataTransfer();
            dt.setData('text/plain', insertText);
            editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
          } catch {}
        }
      }
      collapseCaretToEnd(editor);
    });

    const verb = replaceAll ? '已填入 ' : replaceTail ? '已切换末尾为 ' : '已追加 ';
    showToast(verb + cmd + '（回车生效）');
    return true;
  }

  function getActiveMainCid() {
    try {
      const pathStr = String((window.location && window.location.pathname) || '');
      const mRoute = pathStr.match(/\/c\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
      if (mRoute && mRoute[1]) return mRoute[1].toLowerCase();
      const mainView = document.querySelector('[data-testid="conversation-view"][data-cascade-id]');
      const viewCid = mainView ? String(mainView.getAttribute('data-cascade-id') || '').trim().toLowerCase() : '';
      if (UUID_RE.test(viewCid)) return viewCid;
      if (!document.querySelector(HOME_SEL)) {
        const selRow = document.querySelector('[data-testid="conversation-row-sidebar"][data-selected="true"]');
        const selCid = selRow ? String(selRow.getAttribute('data-cascade-id') || '').trim().toLowerCase() : '';
        if (UUID_RE.test(selCid)) return selCid;
        const watched = String(window.__ag_watched_cascade_id || '').trim().toLowerCase();
        if (UUID_RE.test(watched)) return watched;
      }
    } catch {}
    return '';
  }

  function getLocalPromptTexts() {
    const pane =
      document.querySelector('[data-testid="conversation-view"][data-cascade-id]') ||
      document.querySelector('main') ||
      document.body;
    if (!pane) return { texts: [], turnCount: 0 };
    let raw = Array.from(pane.querySelectorAll('[data-testid="user-message-content"]'));
    if (raw.length === 0) raw = Array.from(pane.querySelectorAll('.agy-user-bubble'));
    const filtered = [];
    const seen = new Set();
    for (let i = 0; i < raw.length; i++) {
      const el = raw[i];
      if (!el || !el.isConnected) continue;
      if (el.closest && (el.closest('[hidden]') || el.closest(EDITOR_SEL) || el.closest('[data-testid="side-question-tab-content"]'))) {
        continue;
      }
      filtered.push(el);
      seen.add(el);
    }
    const texts = [];
    for (let i = 0; i < filtered.length; i++) {
      const el = filtered[i];
      let nested = false;
      for (let p = el.parentElement; p && p !== pane; p = p.parentElement) {
        if (seen.has(p)) { nested = true; break; }
      }
      if (!nested) texts.push(String(el.textContent || '').replace(/\s+/g, ' ').trim());
    }
    return { texts, turnCount: texts.length };
  }

  function resolveEffectiveModes(cid) {
    const base = cid ? modesByCid[cid] || null : null;
    const { texts, turnCount } = getLocalPromptTexts();
    return { modes: applyLocalChatModeCommands(base, texts), turnCount };
  }

  function requestModesIfNeeded(cid, force = false, turnCount = -1) {
    const turnChanged = turnCount > 0 && cid === lastRequestedCid && turnCount !== lastRequestedTurnCount;
    if (!cid || (!force && !turnChanged && cid === lastRequestedCid)) return;
    if (typeof window.__agRequestSessionModes === 'function') {
      lastRequestedCid = cid;
      if (turnCount >= 0) lastRequestedTurnCount = turnCount;
      if (!modeReqStartedAt.has(cid)) modeReqStartedAt.set(cid, Date.now());
      try { window.__agRequestSessionModes(cid); } catch {}
    }
  }

  function formatModeTitle(name, info, isPonytail, offline) {
    const clickHint = isPonytail
      ? '\n点击循环填入切换指令（full → ultra → lite → stop）'
      : '\n点击填入开关指令（回车生效）';
    if (!info) {
      return offline ? name + '：状态未连接（仍可点击填入指令）' + clickHint : name + '：读取中…' + clickHint;
    }
    const lvl = isPonytail && info.level ? info.level + ' · ' : '';
    if (info.active) {
      if (info.source === 'chat-on') return name + '：已启动（' + lvl + '会话指令开启）' + clickHint;
      if (info.source === 'global') return name + '：已启动（' + lvl + '新会话默认配置）' + clickHint;
      return name + '：已启动（' + lvl + '规则已注入）' + clickHint;
    }
    if (info.source === 'plugin-disabled') return name + '：未启动（插件已禁用，请在插件管理中启用）';
    if (info.source === 'chat-off') return name + '：未启动（会话中已关闭）' + clickHint;
    if (info.source === 'global-off') return name + '：未启动（未配置默认规则）' + clickHint;
    return name + '：未启动（当前会话未加载规则）' + clickHint;
  }

  function handleModePillActivate(modeKey) {
    const cid = getActiveMainCid();
    const { modes } = resolveEffectiveModes(cid);
    const info = modes && modes[modeKey] ? modes[modeKey] : null;
    if (info && info.source === 'plugin-disabled') {
      showToast((modeKey === 'ponytail' ? 'Ponytail' : 'ADHD') + ' 插件已禁用，请先在插件管理中启用', 'warn');
      return;
    }
    const editor = findComposerEditor();
    const curText = getEditorText(editor);
    const cmd = modeKey === 'ponytail' ? nextPonytailCommand(info, curText) : nextAdhdCommand(info, curText);
    if (modeKey === 'adhd') {
      fillComposerCommand(cmd, { appendIfDraft: true, replaceCommands: ADHD_CYCLE });
    } else {
      fillComposerCommand(cmd);
    }
  }

  function ensureModesContainer(btn) {
    const host = (btn && btn.parentElement) || btn;
    if (!host) return null;
    let el = document.getElementById(CONTAINER_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = CONTAINER_ID;
      el.className = 'ag-session-modes';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', '会话模式切换');
      el.innerHTML =
        '<button type="button" class="ag-sm-pill" data-mode="ponytail"><span class="ag-sm-dot"></span><span class="ag-sm-label">Ponytail</span></button>' +
        '<button type="button" class="ag-sm-pill" data-mode="adhd"><span class="ag-sm-dot"></span><span class="ag-sm-label">ADHD</span></button>';
      el.addEventListener('click', (e) => {
        if (!e) return;
        const pill = e.target && e.target.closest ? e.target.closest('.ag-sm-pill') : null;
        if (!pill) return;
        e.stopPropagation();
        e.preventDefault();
        const modeKey = pill.getAttribute('data-mode');
        if (modeKey === 'ponytail' || modeKey === 'adhd') handleModePillActivate(modeKey);
      });
    }
    if (host !== btn && typeof getComputedStyle === 'function') {
      try {
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      } catch {}
    }
    if (el.parentElement !== host) {
      try {
        if (host !== btn && btn.nextSibling) host.insertBefore(el, btn.nextSibling);
        else host.appendChild(el);
      } catch {
        return null;
      }
    }
    if (host !== btn && btn.offsetHeight > 0) {
      el.setAttribute('data-positioned', 'sibling');
      const nextTop = Math.round(btn.offsetTop + btn.offsetHeight / 2) + 'px';
      if (el.style.top !== nextTop) el.style.top = nextTop;
    } else if (host !== btn) {
      el.setAttribute('data-positioned', 'inline-bar');
      el.style.top = '';
    }
    if ((observedBtn !== btn || observedHost !== host) && typeof ResizeObserver !== 'undefined') {
      if (resizeObs) {
        try { resizeObs.disconnect(); } catch {}
      }
      observedBtn = btn;
      observedHost = host;
      resizeObs = new ResizeObserver(() => renderSessionModes());
      try {
        resizeObs.observe(btn);
        if (host !== btn) resizeObs.observe(host);
      } catch {}
    }
    return el;
  }

  function updateModePill(pill, label, state, title, disabled) {
    if (!pill) return;
    pill.setAttribute('data-state', state);
    pill.setAttribute('title', title);
    pill.setAttribute('aria-label', title.split('\n')[0]);
    if (disabled) pill.setAttribute('data-disabled', 'true');
    else pill.removeAttribute('data-disabled');
    const labelEl = pill.querySelector('.ag-sm-label');
    if (labelEl && labelEl.textContent !== label) labelEl.textContent = label;
  }

  function renderSessionModes() {
    if (disposed) return;
    const btn = document.querySelector('[data-testid="settings-button"]');
    if (!btn) return;
    const el = ensureModesContainer(btn);
    if (!el) return;

    const cid = getActiveMainCid();
    const refWidth = btn.clientWidth > 0 ? btn.clientWidth : (btn.parentElement?.clientWidth || 0);
    const tooNarrow = refWidth > 0 && refWidth < MIN_BTN_WIDTH;
    if (!cid || tooNarrow) {
      if (lastRenderSig !== 'hidden') {
        el.hidden = true;
        lastRenderSig = 'hidden';
      }
      return;
    }

    const { modes, turnCount } = resolveEffectiveModes(cid);
    requestModesIfNeeded(cid, false, turnCount);
    const p = modes && modes.ponytail ? modes.ponytail : null;
    const a = modes && modes.adhd ? modes.adhd : null;
    const bridgeMissing = typeof window.__agRequestSessionModes !== 'function';
    const reqStarted = modeReqStartedAt.get(cid) || 0;
    const timedOut = !modes && (bridgeMissing || (reqStarted > 0 && Date.now() - reqStarted >= 3000));

    const pState = p ? (p.active ? 'on' : 'off') : timedOut ? 'off' : 'loading';
    const aState = a ? (a.active ? 'on' : 'off') : timedOut ? 'off' : 'loading';
    const pLabel = p && p.active && p.level && p.level !== 'full' ? 'Ponytail·' + p.level[0].toUpperCase() : 'Ponytail';
    const pTitle = formatModeTitle('Ponytail', p, true, timedOut);
    const aTitle = formatModeTitle('i-have-adhd', a, false, timedOut);
    const pDisabled = Boolean(p && p.source === 'plugin-disabled');
    const aDisabled = Boolean(a && a.source === 'plugin-disabled');

    const sig = [cid, pState, pLabel, pTitle, pDisabled, aState, aTitle, aDisabled, el.style.top].join('|');
    if (sig === lastRenderSig && !el.hidden) return;
    lastRenderSig = sig;
    el.hidden = false;

    updateModePill(el.querySelector('[data-mode="ponytail"]'), pLabel, pState, pTitle, pDisabled);
    updateModePill(el.querySelector('[data-mode="adhd"]'), 'ADHD', aState, aTitle, aDisabled);
  }

  function scheduleRender() {
    if (disposed || obsTimer) return;
    obsTimer = setTimeout(() => {
      obsTimer = null;
      renderSessionModes();
    }, 100);
  }

  const setter = (cid, modes) => {
    if (disposed || !cid || !modes) return;
    modesByCid[String(cid).toLowerCase()] = modes;
    renderSessionModes();
  };
  window.__ag_set_session_modes = setter;

  const origRouteChange = typeof window.__ag_on_route_change === 'function' ? window.__ag_on_route_change : null;
  const wrappedRouteChange = function () {
    const res = origRouteChange ? origRouteChange.apply(this, arguments) : undefined;
    scheduleRender();
    return res;
  };
  if (origRouteChange) window.__ag_on_route_change = wrappedRouteChange;

  const SELF_SEL = '#' + CONTAINER_ID + ', #' + TOAST_ID;
  const observer =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver((mutations) => {
          for (let i = 0; i < mutations.length; i++) {
            const t = mutations[i] && mutations[i].target;
            const el = t && t.nodeType === 1 ? t : t && t.parentElement;
            if (!el || !el.closest || !el.closest(SELF_SEL)) {
              scheduleRender();
              return;
            }
          }
        })
      : null;
  if (observer && document.body) {
    try { observer.observe(document.body, { childList: true, subtree: true }); } catch {}
  }

  const onPop = () => scheduleRender();
  window.addEventListener('popstate', onPop);
  const pollTimer = setInterval(() => {
    if (!document.hidden) renderSessionModes();
  }, 1500);

  function teardown() {
    disposed = true;
    if (obsTimer) clearTimeout(obsTimer);
    if (toastTimer) clearTimeout(toastTimer);
    clearInterval(pollTimer);
    window.removeEventListener('popstate', onPop);
    if (observer) { try { observer.disconnect(); } catch {} }
    if (resizeObs) { try { resizeObs.disconnect(); } catch {} }
    if (window.__ag_set_session_modes === setter) {
      try { delete window.__ag_set_session_modes; } catch { window.__ag_set_session_modes = null; }
    }
    if (origRouteChange && window.__ag_on_route_change === wrappedRouteChange) {
      window.__ag_on_route_change = origRouteChange;
    }
    if (window.__ag_teardown_session_modes_fn === teardown) delete window.__ag_teardown_session_modes_fn;
    for (const id of [CONTAINER_ID, TOAST_ID]) {
      try { document.getElementById(id)?.remove(); } catch {}
    }
  }

  window.__ag_teardown_session_modes_fn = teardown;
  if (ctx && typeof ctx.onCleanup === 'function') {
    ctx.onCleanup(teardown);
  } else if (Array.isArray(window.__ag_cleanup_fns)) {
    window.__ag_cleanup_fns.push(teardown);
  }

  renderSessionModes();
  const initialCid = getActiveMainCid();
  if (initialCid) requestModesIfNeeded(initialCid, true);
})(typeof ctx !== 'undefined' ? ctx : undefined);
/* __AG_USER_SESSION_MODES_END__ */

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
})();
