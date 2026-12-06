<div align="center">

<img src="assets/logo.svg" width="88" height="88" alt="Agy Bookmarks Logo" />

# Agy Bookmarks

**In-conversation message bookmarks, custom notes, color tags, and cross-session jump-to-message navigation for Google Antigravity 2.0**

[简体中文](README.md) | [English](README_EN.md)

`MIT License` | `Node >= 22.13` | `Antigravity 2.0` | `Zero Dependencies`

</div>

<p align="center">
  <img src="docs/images/hero-preview.png" alt="Agy Bookmarks Preview" width="100%" />
</p>

---

## Why Agy Bookmarks?

During long debugging sessions or deep architectural discussions, critical conclusions, root-cause analyses, and design decisions quickly get buried under hundreds of turns. Once you run `/compact` or open a new session, finding that exact answer again becomes painful.

**Agy Bookmarks** lets you star any user prompt or AI response right inline, organize it with notes and color tags, jump straight back to the original message across sessions, or quote it into a brand-new conversation in one click.

## Key Features

1. **Multi-Surface One-Click Bookmarking (Messages / Side-Pane Docs / Artifacts / Text Selections)**:
   - Star any user prompt or AI response right inline;
   - Bookmark **open side-pane Artifacts/docs**, inline **Artifact cards** (`artifact-card`), and overview **Artifact rows** (`artifact-row`) with automatic URI-based deduplication — clicking the bookmark reopens the document right in the side pane and restores scroll position;
   - **Selection Bookmarking**: Highlight any snippet in a chat message or side-pane document to pop a lightweight "Bookmark selection" pill, then jump back and highlight that exact block anytime.
2. **Custom Titles, Notes & 5 Color Tags**: Edit titles, attach personal notes, and filter bookmarks with **Amber / Blue / Green / Purple / Rose** color tags.
3. **Exact Step/Turn Targeting + Anti-Drift Scroll Lock**: Captures real Antigravity `stepIndex` and `turnIndex` anchors, automatically triggers history slice loading when jumping far back, and engages a **2.8s anti-drift scroll lock** to counter Antigravity's history-load viewport jumps (yielding immediately on any user wheel/key input), finishing with a soft pulse highlight.
4. **Floating Drawer + Official Aux Pane Live Sync**: Toggle the floating bookmark drawer anywhere on the main canvas (`Alt+B` / `Cmd+Shift+B`), synced in real time with the official right-side **Bookmarks** Aux Pane.
5. **One-Click Quote to Input & Export to Markdown / JSON**: Insert saved conclusions directly into the composer or export backups as Markdown / JSON — keeping important knowledge reachable even after `/compact` or across fresh sessions.
6. **Zero Dependencies & Complete Isolation**: Pure Node.js ESM and Vanilla JS with zero external packages, zero reliance on minified exports, zero modifications to the Antigravity app bundle, and 100% isolated coexistence with `agy-powertools`.

---

## Installation

### Option 1: Ask Antigravity to Install Automatically (Recommended)

Send this prompt directly to Antigravity:

```text
Please install the Agy Bookmarks plugin for me: clone https://github.com/LNPANDY/agy-bookmarks into a temporary directory and run its installer script (sh ./install.sh on macOS/Linux, or powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 on Windows), then report the installation result.
```

### Option 2: Clone and Run Manually

#### macOS / Linux / WSL

```bash
git clone https://github.com/LNPANDY/agy-bookmarks.git
cd agy-bookmarks
sh ./install.sh
```

#### Windows (PowerShell)

```powershell
git clone https://github.com/LNPANDY/agy-bookmarks.git
cd agy-bookmarks
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

> **Notes**:
> - The installer prefers system `node >= 22.13` and automatically falls back to Antigravity's bundled `agy-node` when needed.
> - Installs use atomic sibling staging + swap and **never force-quit Antigravity**. Restart Antigravity or refresh plugins in settings to see **Bookmarks** in the right sidebar.
> - Upgrading in place **preserves 100% of your existing bookmarks and settings**.

---

## Remote Debugging Port

Agy Bookmarks attaches to the local debugging channel to render inline star buttons and the floating canvas drawer:

- **If `agy-powertools` is already installed**: Zero configuration required — Agy Bookmarks automatically discovers and shares the active debugging port.
- **Standalone usage (without `agy-powertools`)**: Launch Antigravity with `--remote-debugging-port=0`:

| Platform | Launch Command |
| --- | --- |
| **macOS** | `open -a "Antigravity" --args --remote-debugging-port=0` |
| **Linux** | `antigravity --remote-debugging-port=0` |
| **Windows** | `Antigravity.exe --remote-debugging-port=0` |

---

## Keyboard Shortcuts

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Toggle floating bookmarks drawer | `Cmd + Shift + B` / `Option + B` | `Alt + B` |
| Focus search inside drawer | `/` or start typing | `/` or start typing |
| Close drawer / cancel edit | `Esc` | `Esc` |

---

## Data Storage

Plugin files and user data are stored separately:

- **Plugin directory**: `~/.gemini/config/plugins/agy-bookmarks/`
- **Bookmarks & settings data**: `~/.gemini/antigravity/plugin_data/agy-bookmarks/`

Upgrades only replace the plugin directory and never touch your data directory.

---

## Updating & Uninstalling

### Update

Pull the latest changes and re-run `sh ./install.sh` (or `.\install.ps1` on Windows). Your bookmarks and preferences remain untouched.

### Uninstall

By default, uninstalling **removes only the plugin and preserves your bookmark data**:

```bash
# macOS / Linux / WSL (keeps bookmark data by default)
sh ./uninstall.sh

# Permanently remove bookmark data as well
sh ./uninstall.sh --purge-data
```

```powershell
# Windows (keeps bookmark data by default)
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1

# Permanently remove bookmark data as well
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1 --purge-data
```

---

## Privacy & Security

- **100% Local**: All bookmarks, notes, and settings stay locally in `~/.gemini/antigravity/plugin_data/agy-bookmarks/`.
- **Zero Telemetry**: No analytics, no tracking, and no outbound network requests.
- **Non-Invasive**: Never patches or alters Antigravity installation binaries; uninstalling leaves the host completely clean.

---

## License

[MIT](LICENSE)
