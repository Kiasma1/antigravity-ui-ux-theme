# Sidebar Companion (`agy-powertools-mods-sidebar-companion` v1.4.0)

Zero-theme native Sidecar UX companion for Google Antigravity & [WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools), keeping Antigravity's stock theme and `app.asar` completely untouched.

## Modules

1. **Community Runtime Chinese Localization**: CDP runtime injection of [antigravity-cn-community/Antigravity-Chinese-Localization](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization) (`v2.39.0`, 6,424 dictionary entries + 118 coreWords), paired with Powertools `localizeHostUi: false` + `language: "zh-CN"`. Refresh anytime via `node scripts/sync-community-i18n.mjs`.
2. **Plan A "Precision Telemetry" (信号灯塔) 3-State Visibility**: Teal (`#0D9488`/`#2DD4BF`) 4-dot chasing pulse + row sweep for running, Warm Orange (`#EA580C`/`#FB923C`) 3px rail + tint + radar ping for pending, Cobalt (`#2563EB`/`#60A5FA`) static dot + bold title for unread. Auto-pauses when window is hidden.
3. **Side Question (支线提问) 3-Surface Live Sync**: Event-driven sync across right aux tabs, top-right toggle dot, and left sidebar parent row pill.
4. **Sidebar Bell Unread Inbox**: Based on [wysxxx/antigravity-sidebar-enhance](https://github.com/wysxxx/antigravity-sidebar-enhance) (MIT) — uncapped `未读` group (manual `markedAsUnread` sorted first), independent 15-item read cap, hover 1-click `✓` mark-read, clean bell icon without counter badge.
5. **Current-Model Dual-Ring Quota Card + Default New-Chat Model Picker**: `better-ui` polished card above Settings with 3-tier vivid colors (`>25%` green / `11–25%` amber / `≤10%` red / disabled `--`), hover popover showing current pool bars + 6-family grouped `<select>` to change & persist Antigravity's native default model (`modelSelection/modelPicked` → `antigravity_state.pbtxt`) without affecting the active conversation.
6. **Live SQLite `Ponytail` / `ADHD` Mode Pills**: Read-only `node:sqlite` status detection for [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) and [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd); `ADHD` pill appends to existing drafts and toggles `stop adhd mode ↔ /i-have-adhd` in place at the tail.
