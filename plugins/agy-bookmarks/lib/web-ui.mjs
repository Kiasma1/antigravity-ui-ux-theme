/**
 * agy-bookmarks Sidecar Aux Pane Web UI HTTP 服务器与高颜值前端页面。
 * 零外部依赖、纯 Node.js >= 22.13 ESM。
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { manualLaunchCommand } from './paths.mjs';

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MiB
const HTML_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors *";

/**
 * 查找 Antigravity Sidecar 官方 preload.js 路径。
 */
export function findPreloadJs(env = process.env) {
  const candidates = [];
  if (env && env.ANTIGRAVITY_APP_DATA_DIR) {
    candidates.push(path.join(env.ANTIGRAVITY_APP_DATA_DIR, 'lib', 'node_modules', 'sidecar_sdk', 'preload.js'));
  }
  candidates.push(path.join(os.homedir(), '.gemini', 'antigravity', 'lib', 'node_modules', 'sidecar_sdk', 'preload.js'));

  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
      // 忽略权限或文件系统异常，继续探测下一候选路径
    }
  }
  return null;
}

function timingSafeMatch(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(actual, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Fail-Closed 鉴权：未配置 token 时除非显式 allowUnauthenticated: true，否则一律拒绝。
 */
function isAuthorized(req, url, token, allowUnauthenticated) {
  if (!token) {
    return allowUnauthenticated === true;
  }
  const headerVal = req.headers['x-sidecar-token'];
  const headerToken = Array.isArray(headerVal) ? headerVal[0] : headerVal;
  if (typeof headerToken === 'string' && timingSafeMatch(headerToken, token)) {
    return true;
  }
  const queryToken = url.searchParams.get('token');
  if (typeof queryToken === 'string' && timingSafeMatch(queryToken, token)) {
    return true;
  }
  return false;
}

/**
 * 写接口同源校验：阻止跨站写请求（Sec-Fetch-Site / Origin）。
 */
function isSameOriginWriteAllowed(req, actualPort) {
  const secFetchSite = req.headers['sec-fetch-site'];
  if (typeof secFetchSite === 'string' && secFetchSite.trim().toLowerCase() === 'cross-site') {
    return false;
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.trim()) {
    const normalized = origin.trim().toLowerCase();
    const allowed1 = `http://127.0.0.1:${actualPort}`;
    const allowed2 = `http://localhost:${actualPort}`;
    if (normalized !== allowed1 && normalized !== allowed2) {
      return false;
    }
  }
  return true;
}

function safeDecodeParam(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    const err = new Error('Invalid URI component');
    err.statusCode = 400;
    throw err;
  }
}

function assertObjectBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const err = new Error('Expected JSON object body');
    err.statusCode = 400;
    throw err;
  }
  return body;
}

function normalizeStoreError(err) {
  if (!err || typeof err.statusCode === 'number') return err;
  const msg = String(err.message || '');
  if (/invalid|required|expected|missing|unsupported|must\s+be|not\s+found/i.test(msg)) {
    err.statusCode = /not\s+found/i.test(msg) ? 404 : 400;
  }
  return err;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        const err = new Error('Payload Too Large');
        err.statusCode = 413;
        reject(err);
        req.resume();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON body');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function buildQuoteMarkdown(bookmark, language = 'zh-CN') {
  const isZh = String(language || '').toLowerCase().startsWith('zh');
  const roleLabel =
    bookmark.role === 'user'
      ? (isZh ? '用户' : 'User')
      : (bookmark.role === 'artifact' ? (isZh ? '文档' : 'Doc') : 'AI');
  const title =
    bookmark.title ||
    (bookmark.quoteText ? String(bookmark.quoteText).trim().split(/\r?\n/)[0].slice(0, 48) : '') ||
    (bookmark.excerpt ? String(bookmark.excerpt).trim().split(/\r?\n/)[0].slice(0, 48) : roleLabel);
  const lines = [`> **[${roleLabel}] ${title}**`];
  if (bookmark.uri) {
    lines.push(`> \`${String(bookmark.uri)}\``);
  }
  if (bookmark.note) {
    lines.push(`> _${String(bookmark.note).replace(/\r?\n/g, ' ')}_`);
  }
  const excerpt = String(bookmark.quoteText || bookmark.excerpt || '').trim();
  if (excerpt) {
    for (const line of excerpt.slice(0, 400).split(/\r?\n/)) {
      lines.push(`> ${line}`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

function buildExportMarkdown(bookmarks) {
  const items = Array.isArray(bookmarks) ? bookmarks : [];
  const lines = ['# Antigravity Bookmarks', ''];
  const groups = new Map();
  for (const bm of items) {
    const key = bm.conversationId || 'unknown';
    if (!groups.has(key)) {
      groups.set(key, {
        title: bm.conversationTitle || key,
        items: [],
      });
    }
    groups.get(key).items.push(bm);
  }
  for (const group of groups.values()) {
    lines.push(`## ${group.title}`);
    lines.push('');
    for (const bm of group.items) {
      const roleTag = bm.role === 'user' ? 'User' : 'AI';
      lines.push(`### [${roleTag}] ${bm.title || 'Untitled'}`);
      if (bm.color) lines.push(`- Tag: \`${bm.color}\``);
      if (bm.note) lines.push(`- Note: ${bm.note}`);
      if (bm.createdAt) lines.push(`- Time: ${bm.createdAt}`);
      if (bm.excerpt) {
        lines.push('');
        for (const line of String(bm.excerpt).split(/\r?\n/)) {
          lines.push(`> ${line}`);
        }
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 渲染 Sidecar Aux Pane 高质感单页 HTML。
 * 所有用户动态文本均通过前端 DOM textContent 安全渲染，杜绝 XSS。
 */
export function renderBookmarksPaneHtml({ version = '0.1.0', language = 'zh-CN' } = {}) {
  const safeVersion = escapeHtmlAttr(version);
  const initialLang = String(language || 'zh-CN').toLowerCase().startsWith('en') ? 'en' : 'zh-CN';

  return `<!doctype html>
<html lang="${initialLang}" data-version="${safeVersion}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Agy Bookmarks</title>
  <script src="/preload.js"></script>
  <style>
    :root {
      color-scheme: dark light;
      --bg: #0f1117;
      --surface: #171a23;
      --surface-elevated: #1e2230;
      --border: rgba(148, 163, 184, 0.2);
      --border-strong: rgba(148, 163, 184, 0.34);
      --fg: #f3f4f6;
      --muted: #94a3b8;
      --primary: #3b82f6;
      --primary-soft: rgba(59, 130, 246, 0.16);
      --danger: #f43f5e;
      --success: #10b981;
      --warn: #f59e0b;
      --shadow: 0 8px 24px rgba(0, 0, 0, 0.26);
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f6f7fb;
        --surface: #ffffff;
        --surface-elevated: #f1f5f9;
        --border: rgba(15, 23, 42, 0.11);
        --border-strong: rgba(15, 23, 42, 0.22);
        --fg: #0f172a;
        --muted: #64748b;
        --primary: #2563eb;
        --primary-soft: rgba(37, 99, 235, 0.11);
        --shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
      }
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; height: 100%;
      background: var(--bg); color: var(--fg);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      font-size: 13px; line-height: 1.45;
      -webkit-font-smoothing: antialiased;
    }
    .app {
      display: flex; flex-direction: column; height: 100vh; max-width: 100%;
    }
    .header {
      padding: 14px 16px 12px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
      display: flex; flex-direction: column; gap: 10px;
    }
    .header-top {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .brand {
      display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; letter-spacing: -0.01em;
    }
    .brand-icon {
      width: 24px; height: 24px; border-radius: 7px;
      background: linear-gradient(135deg, #f59e0b, #f43f5e);
      color: #fff; display: inline-flex; align-items: center; justify-content: center;
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.32);
    }
    .version-tag {
      font-size: 10.5px; font-weight: 600; color: var(--muted);
      padding: 1px 6px; border-radius: 999px; border: 1px solid var(--border);
    }
    .status-badge {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
      border: 1px solid var(--border); background: var(--surface-elevated);
      cursor: default; max-width: 58%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .status-badge.connected { border-color: rgba(16, 185, 129, 0.35); color: var(--success); }
    .status-badge.waiting { border-color: rgba(245, 158, 11, 0.4); color: var(--warn); cursor: pointer; }
    .dot {
      width: 7px; height: 7px; border-radius: 999px; flex-shrink: 0; background: currentColor;
    }
    .setup-card {
      margin: 10px 14px 0; padding: 10px 12px; border-radius: 10px;
      border: 1px solid rgba(245, 158, 11, 0.35);
      background: rgba(245, 158, 11, 0.08);
      display: none; flex-direction: column; gap: 8px;
    }
    .setup-card.visible { display: flex; }
    .setup-summary {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 12px; font-weight: 600; color: var(--warn); cursor: pointer;
      background: none; border: none; padding: 0; width: 100%; text-align: left;
    }
    .setup-body { display: none; flex-direction: column; gap: 8px; font-size: 12px; color: var(--muted); }
    .setup-body.open { display: flex; }
    .cmd-box {
      display: flex; align-items: center; gap: 6px;
      padding: 7px 9px; border-radius: 8px;
      background: var(--bg); border: 1px solid var(--border);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px;
      color: var(--fg); overflow-x: auto;
    }
    .cmd-text { flex: 1; white-space: pre-wrap; word-break: break-all; }
    .controls {
      padding: 10px 14px 8px; display: flex; flex-direction: column; gap: 8px;
    }
    .tabs {
      display: flex; gap: 6px; background: var(--surface);
      padding: 3px; border-radius: 10px; border: 1px solid var(--border);
    }
    .tab {
      flex: 1; padding: 6px 8px; border-radius: 7px; border: none;
      background: transparent; color: var(--muted); font-size: 12px; font-weight: 600;
      cursor: pointer; transition: all 0.15s ease;
    }
    .tab.active { background: var(--primary-soft); color: var(--primary); }
    .search-row { display: flex; align-items: center; gap: 8px; }
    .search-input {
      flex: 1; padding: 7px 11px; border-radius: 9px;
      border: 1px solid var(--border); background: var(--surface);
      color: var(--fg); font-size: 12.5px; outline: none;
    }
    .search-input:focus { border-color: var(--primary); }
    .color-bar { display: flex; align-items: center; gap: 8px; padding: 2px 2px 0; }
    .color-label { font-size: 11px; color: var(--muted); }
    .color-dot {
      width: 17px; height: 17px; border-radius: 999px; border: 2px solid transparent;
      cursor: pointer; padding: 0; transition: transform 0.14s ease, box-shadow 0.14s ease;
    }
    .color-dot:hover { transform: scale(1.15); }
    .color-dot.selected { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--fg); }
    .list {
      flex: 1; overflow-y: auto; padding: 4px 14px 16px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .card {
      display: flex; border-radius: 12px; overflow: hidden;
      background: var(--surface); border: 1px solid var(--border);
      box-shadow: var(--shadow); transition: border-color 0.15s ease;
    }
    .card:hover { border-color: var(--border-strong); }
    .card-accent { width: 4px; flex-shrink: 0; }
    .card-main { flex: 1; min-width: 0; padding: 11px 12px; display: flex; flex-direction: column; gap: 6px; }
    .card-meta {
      display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted);
    }
    .role-pill {
      padding: 1px 6px; border-radius: 5px; font-size: 10.5px; font-weight: 700;
    }
    .role-pill.user { background: rgba(59, 130, 246, 0.16); color: #60a5fa; }
    .role-pill.ai { background: rgba(168, 85, 247, 0.16); color: #c084fc; }
    .role-pill.artifact { background: rgba(16, 185, 129, 0.16); color: #34d399; }
    .kind-pill {
      padding: 1px 6px; border-radius: 5px; font-size: 10px; font-weight: 600;
      background: rgba(245, 158, 11, 0.16); color: #fbbf24;
    }
    .conv-pill {
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 150px;
    }
    .time-pill { margin-left: auto; font-variant-numeric: tabular-nums; }
    .card-title { font-size: 13.5px; font-weight: 600; word-break: break-word; }
    .card-note {
      font-size: 12px; color: var(--warn); background: rgba(245, 158, 11, 0.08);
      padding: 4px 8px; border-radius: 6px; word-break: break-word;
    }
    .card-excerpt {
      font-size: 12px; color: var(--muted); line-height: 1.45;
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
      word-break: break-word;
    }
    .card-actions {
      display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px;
    }
    .btn {
      padding: 5px 9px; border-radius: 7px; font-size: 11.5px; font-weight: 600;
      border: 1px solid var(--border); background: var(--surface-elevated);
      color: var(--fg); cursor: pointer; transition: all 0.14s ease;
    }
    .btn:hover { border-color: var(--primary); color: var(--primary); }
    .btn-primary {
      background: var(--primary); border-color: var(--primary); color: #fff;
    }
    .btn-primary:hover { filter: brightness(1.08); color: #fff; }
    .btn-danger { color: var(--danger); border-color: rgba(244, 63, 94, 0.32); }
    .btn-danger:hover { background: rgba(244, 63, 94, 0.12); border-color: var(--danger); color: var(--danger); }
    .edit-form {
      display: flex; flex-direction: column; gap: 7px; padding-top: 4px;
    }
    .field-input, .field-textarea {
      width: 100%; padding: 7px 9px; border-radius: 8px;
      border: 1px solid var(--border-strong); background: var(--bg);
      color: var(--fg); font-family: inherit; font-size: 12.5px; outline: none;
    }
    .field-input:focus, .field-textarea:focus { border-color: var(--primary); }
    .field-textarea { resize: vertical; min-height: 56px; }
    .empty {
      text-align: center; padding: 48px 20px; color: var(--muted);
      display: flex; flex-direction: column; align-items: center; gap: 8px;
    }
    .empty-title { font-size: 14px; font-weight: 600; color: var(--fg); }
    .footer {
      padding: 10px 14px; border-top: 1px solid var(--border);
      background: var(--surface); display: flex; flex-wrap: wrap;
      align-items: center; justify-content: space-between; gap: 6px;
    }
    .footer-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .toast {
      position: fixed; left: 50%; bottom: 58px; transform: translate(-50%, 8px);
      padding: 7px 14px; border-radius: 999px; font-size: 12px; font-weight: 600;
      background: var(--surface-elevated); color: var(--fg);
      border: 1px solid var(--border-strong); box-shadow: var(--shadow);
      opacity: 0; pointer-events: none; transition: all 0.18s ease; z-index: 99;
    }
    .toast.show { opacity: 1; transform: translate(-50%, 0); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
  </style>
</head>
<body>
  <div class="app">
    <header class="header">
      <div class="header-top">
        <div class="brand">
          <span class="brand-icon" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          </span>
          <span>Agy Bookmarks</span>
          <span class="version-tag" id="versionTag">v${safeVersion}</span>
        </div>
        <button type="button" class="status-badge waiting" id="statusBadge">
          <span class="dot"></span>
          <span id="statusText"></span>
        </button>
      </div>
    </header>

    <section class="setup-card" id="setupCard">
      <button type="button" class="setup-summary" id="setupToggle">
        <span id="setupTitle"></span>
        <span id="setupArrow">▸</span>
      </button>
      <div class="setup-body" id="setupBody">
        <div id="setupDesc"></div>
        <div class="cmd-box">
          <code class="cmd-text" id="manualCmd"></code>
          <button type="button" class="btn" id="copyCmdBtn"></button>
        </div>
      </div>
    </section>

    <section class="controls">
      <div class="tabs">
        <button type="button" class="tab active" id="tabCurrent"></button>
        <button type="button" class="tab" id="tabAll"></button>
      </div>
      <div class="search-row">
        <input type="search" class="search-input" id="searchInput" />
      </div>
      <div class="color-bar" id="colorBar">
        <span class="color-label" id="colorLabel"></span>
      </div>
    </section>

    <main class="list" id="bookmarkList"></main>

    <footer class="footer">
      <div class="footer-group">
        <button type="button" class="btn" id="exportMdBtn"></button>
        <button type="button" class="btn" id="exportJsonBtn"></button>
        <button type="button" class="btn" id="importJsonBtn"></button>
        <input type="file" id="importFile" accept=".json,application/json" class="sr-only" />
      </div>
      <div class="footer-group">
        <button type="button" class="btn" id="langToggleBtn"></button>
      </div>
    </footer>
  </div>

  <div class="toast" id="toast" role="status"></div>

  <script>
    (function () {
      'use strict';

      var COLORS = [
        { id: 'amber', hex: '#f59e0b', zh: '琥珀', en: 'Amber' },
        { id: 'blue', hex: '#3b82f6', zh: '海蓝', en: 'Blue' },
        { id: 'green', hex: '#10b981', zh: '翠绿', en: 'Green' },
        { id: 'purple', hex: '#a855f7', zh: '紫罗兰', en: 'Purple' },
        { id: 'rose', hex: '#f43f5e', zh: '玫瑰红', en: 'Rose' }
      ];
      var COLOR_MAP = {};
      COLORS.forEach(function (c) { COLOR_MAP[c.id] = c.hex; });

      var I18N = {
        'zh-CN': {
          connected: '已连接主窗口',
          waiting: '等待调试端口',
          setupTitle: '如何开启调试端口以启用实时收藏与跳转？',
          setupDesc: '未连接主窗口时仍可离线浏览、搜索、编辑与导出全部书签。如需页内按钮与一键跳转，请使用以下命令启动 Antigravity：',
          copyCmd: '复制命令',
          copied: '已复制到剪贴板',
          copyFailed: '复制失败，请手动选中命令复制',
          tabCurrent: '本会话',
          tabAll: '全部会话',
          searchPlaceholder: '搜索标题、备注、摘要或会话名称…',
          colorFilter: '色标筛选',
          me: '我',
          jump: '跳到原消息',
          quote: '引用到输入框',
          edit: '编辑',
          del: '删除',
          save: '保存',
          cancel: '取消',
          titlePlaceholder: '书签标题',
          notePlaceholder: '备注（可选）',
          emptyTitle: '暂无书签',
          emptyDesc: '在对话任意消息旁点击书签图标即可收藏，或点击下方导入 JSON。',
          noMatchTitle: '未找到匹配书签',
          noMatchDesc: '尝试调整关键词或清除色标筛选。',
          exportMd: '导出 MD',
          exportJson: '导出 JSON',
          exportFailed: '导出失败，请稍后重试',
          importJson: '导入 JSON',
          langSwitch: 'En',
          jumpedOk: '已定位到目标消息',
          jumpedPending: '正在切换到目标会话…',
          jumpFailed: '未连接主窗口或消息暂未加载',
          quotedOk: '已发送引用到输入框',
          quoteFailed: '引用失败，请确认主窗口已连接',
          savedOk: '已保存修改',
          deletedOk: '已删除书签',
          importedOk: '导入完成',
          importFailed: '导入失败：JSON 格式无效'
        },
        en: {
          connected: 'Connected',
          waiting: 'Waiting for CDP',
          setupTitle: 'How to enable debugging port for live bookmarks & jump?',
          setupDesc: 'You can browse, search, edit, and export bookmarks offline. For in-chat buttons and instant jump, launch Antigravity with:',
          copyCmd: 'Copy',
          copied: 'Copied to clipboard',
          copyFailed: 'Copy failed, please copy manually',
          tabCurrent: 'This Chat',
          tabAll: 'All Chats',
          searchPlaceholder: 'Search title, note, excerpt, or chat…',
          colorFilter: 'Tag',
          me: 'Me',
          jump: 'Jump',
          quote: 'Quote',
          edit: 'Edit',
          del: 'Delete',
          save: 'Save',
          cancel: 'Cancel',
          titlePlaceholder: 'Bookmark title',
          notePlaceholder: 'Note (optional)',
          emptyTitle: 'No bookmarks yet',
          emptyDesc: 'Click the bookmark icon on any chat message to save it, or import JSON below.',
          noMatchTitle: 'No matching bookmarks',
          noMatchDesc: 'Try a different keyword or clear the color tag filter.',
          exportMd: 'Export MD',
          exportJson: 'Export JSON',
          exportFailed: 'Export failed, please retry',
          importJson: 'Import JSON',
          langSwitch: '中文',
          jumpedOk: 'Jumped to message',
          jumpedPending: 'Switching conversation…',
          jumpFailed: 'Window not connected or message not found',
          quotedOk: 'Quote inserted',
          quoteFailed: 'Failed to insert quote',
          savedOk: 'Bookmark updated',
          deletedOk: 'Bookmark deleted',
          importedOk: 'Bookmarks imported',
          importFailed: 'Import failed: invalid JSON'
        }
      };

      var state = {
        lang: document.documentElement.lang === 'en' ? 'en' : 'zh-CN',
        version: document.documentElement.getAttribute('data-version') || '0.1.0',
        health: { connected: false },
        bookmarks: [],
        settings: {},
        manualCommand: '',
        activeTab: 'all',
        tabInitialized: false,
        searchQuery: '',
        colorFilter: '',
        editingId: null,
        setupOpen: false,
        lastRenderSig: ''
      };

      var elStatusBadge = document.getElementById('statusBadge');
      var elStatusText = document.getElementById('statusText');
      var elSetupCard = document.getElementById('setupCard');
      var elSetupToggle = document.getElementById('setupToggle');
      var elSetupTitle = document.getElementById('setupTitle');
      var elSetupArrow = document.getElementById('setupArrow');
      var elSetupBody = document.getElementById('setupBody');
      var elSetupDesc = document.getElementById('setupDesc');
      var elManualCmd = document.getElementById('manualCmd');
      var elCopyCmdBtn = document.getElementById('copyCmdBtn');
      var elTabCurrent = document.getElementById('tabCurrent');
      var elTabAll = document.getElementById('tabAll');
      var elSearchInput = document.getElementById('searchInput');
      var elColorBar = document.getElementById('colorBar');
      var elColorLabel = document.getElementById('colorLabel');
      var elList = document.getElementById('bookmarkList');
      var elExportMdBtn = document.getElementById('exportMdBtn');
      var elExportJsonBtn = document.getElementById('exportJsonBtn');
      var elImportJsonBtn = document.getElementById('importJsonBtn');
      var elImportFile = document.getElementById('importFile');
      var elLangToggleBtn = document.getElementById('langToggleBtn');
      var elToast = document.getElementById('toast');
      var toastTimer = null;

      function dict() {
        return I18N[state.lang] || I18N['zh-CN'];
      }

      function getToken() {
        if (window.__ANTIGRAVITY_SIDECAR_TOKEN__) return String(window.__ANTIGRAVITY_SIDECAR_TOKEN__);
        try {
          var qs = new URLSearchParams(window.location.search);
          return qs.get('token') || '';
        } catch (_) {
          return '';
        }
      }

      function apiFetch(path, options) {
        var opts = Object.assign({}, options || {});
        var headers = Object.assign({}, opts.headers || {});
        var token = getToken();
        if (token) headers['X-Sidecar-Token'] = token;
        if (opts.body && !headers['Content-Type']) {
          headers['Content-Type'] = 'application/json';
        }
        opts.headers = headers;
        return fetch(path, opts).then(function (res) {
          if (!res.ok) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              throw new Error(data.error || ('HTTP ' + res.status));
            });
          }
          var ct = res.headers.get('content-type') || '';
          if (ct.indexOf('application/json') !== -1) return res.json();
          return res.text();
        });
      }

      function showToast(msg) {
        elToast.textContent = String(msg || '');
        elToast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          elToast.classList.remove('show');
        }, 2400);
      }

      function copyTextSafe(text) {
        var str = String(text || '');
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          return navigator.clipboard.writeText(str).then(
            function () { return true; },
            function () { return fallbackCopy(str); }
          );
        }
        return Promise.resolve(fallbackCopy(str));
      }

      function fallbackCopy(str) {
        try {
          var ta = document.createElement('textarea');
          ta.value = str;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = document.execCommand('copy');
          ta.remove();
          return Boolean(ok);
        } catch (_) {
          return false;
        }
      }

      function getActiveConversationId() {
        return (state.health && (state.health.activeConversationId || state.health.conversationId)) || '';
      }

      function formatTime(ts) {
        if (!ts) return '';
        var d = new Date(ts);
        if (isNaN(d.getTime())) return '';
        var mm = String(d.getMonth() + 1).padStart(2, '0');
        var dd = String(d.getDate()).padStart(2, '0');
        var hh = String(d.getHours()).padStart(2, '0');
        var mi = String(d.getMinutes()).padStart(2, '0');
        return mm + '-' + dd + ' ' + hh + ':' + mi;
      }

      function renderStaticLabels() {
        var d = dict();
        elSetupTitle.textContent = d.setupTitle;
        elSetupDesc.textContent = d.setupDesc;
        elCopyCmdBtn.textContent = d.copyCmd;
        elSearchInput.placeholder = d.searchPlaceholder;
        elColorLabel.textContent = d.colorFilter;
        elExportMdBtn.textContent = d.exportMd;
        elExportJsonBtn.textContent = d.exportJson;
        elImportJsonBtn.textContent = d.importJson;
        elLangToggleBtn.textContent = d.langSwitch;
        renderColorFilterDots();
      }

      function renderColorFilterDots() {
        while (elColorBar.children.length > 1) {
          elColorBar.removeChild(elColorBar.lastChild);
        }
        COLORS.forEach(function (c) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'color-dot' + (state.colorFilter === c.id ? ' selected' : '');
          btn.style.backgroundColor = c.hex;
          btn.title = state.lang === 'en' ? c.en : c.zh;
          btn.setAttribute('aria-label', btn.title);
          btn.addEventListener('click', function () {
            state.colorFilter = state.colorFilter === c.id ? '' : c.id;
            renderColorFilterDots();
            renderList(true);
          });
          elColorBar.appendChild(btn);
        });
      }

      function renderHeaderStatus() {
        var d = dict();
        var connected = Boolean(state.health && state.health.connected);
        elStatusBadge.className = 'status-badge ' + (connected ? 'connected' : 'waiting');
        if (connected) {
          var convTitle = state.health.activeConversationTitle || '';
          elStatusText.textContent = convTitle ? d.connected + ' · ' + convTitle : d.connected;
          elSetupCard.classList.remove('visible');
        } else {
          elStatusText.textContent = d.waiting;
          elSetupCard.classList.add('visible');
          elManualCmd.textContent =
            state.manualCommand ||
            'open -a Antigravity --args --remote-debugging-port=0';
        }
      }

      function getFilteredList() {
        var convId = getActiveConversationId();
        if (state.activeTab === 'current' && !convId) {
          return [];
        }
        var q = state.searchQuery.trim().toLowerCase();
        return state.bookmarks.filter(function (b) {
          if (state.activeTab === 'current' && b.conversationId !== convId) {
            return false;
          }
          if (state.colorFilter && (b.color || 'amber') !== state.colorFilter) {
            return false;
          }
          if (q) {
            var hay = [b.title, b.note, b.quoteText, b.excerpt, b.uri, b.conversationTitle].filter(Boolean).join('\n').toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });
      }

      function renderTabs() {
        var d = dict();
        var convId = getActiveConversationId();
        var curCount = convId
          ? state.bookmarks.filter(function (b) { return b.conversationId === convId; }).length
          : 0;
        elTabCurrent.textContent = d.tabCurrent + ' (' + curCount + ')';
        elTabAll.textContent = d.tabAll + ' (' + state.bookmarks.length + ')';
        elTabCurrent.classList.toggle('active', state.activeTab === 'current');
        elTabAll.classList.toggle('active', state.activeTab === 'all');
      }

      function renderList(force) {
        if (!force && state.editingId !== null) return;

        renderTabs();
        var items = getFilteredList();
        var sig = JSON.stringify({
          lang: state.lang,
          tab: state.activeTab,
          q: state.searchQuery,
          c: state.colorFilter,
          e: state.editingId,
          conv: getActiveConversationId(),
          items: items.map(function (x) { return [x.id, x.title, x.note, x.color, x.updatedAt]; })
        });
        if (!force && sig === state.lastRenderSig) return;
        state.lastRenderSig = sig;

        var d = dict();
        elList.textContent = '';

        if (items.length === 0) {
          var empty = document.createElement('div');
          empty.className = 'empty';
          var hasFilter = Boolean(state.searchQuery.trim() || state.colorFilter);
          var et = document.createElement('div');
          et.className = 'empty-title';
          et.textContent = hasFilter ? d.noMatchTitle : d.emptyTitle;
          var ed = document.createElement('div');
          ed.textContent = hasFilter ? d.noMatchDesc : d.emptyDesc;
          empty.appendChild(et);
          empty.appendChild(ed);
          elList.appendChild(empty);
          return;
        }

        items.forEach(function (bm) {
          elList.appendChild(buildCard(bm));
        });
      }

      function buildCard(bm) {
        var d = dict();
        var card = document.createElement('article');
        card.className = 'card';

        var accent = document.createElement('div');
        accent.className = 'card-accent';
        accent.style.backgroundColor = COLOR_MAP[bm.color] || COLOR_MAP.amber;
        card.appendChild(accent);

        var main = document.createElement('div');
        main.className = 'card-main';

        var meta = document.createElement('div');
        meta.className = 'card-meta';
        var rolePill = document.createElement('span');
        var roleClass = bm.role === 'user' ? 'user' : (bm.role === 'artifact' ? 'artifact' : 'ai');
        rolePill.className = 'role-pill ' + roleClass;
        rolePill.textContent = bm.role === 'user' ? d.me : (bm.role === 'artifact' ? (state.lang === 'en' ? 'Doc' : '文档') : 'AI');
        meta.appendChild(rolePill);

        if (bm.kind === 'selection') {
          var kindPill = document.createElement('span');
          kindPill.className = 'kind-pill';
          kindPill.textContent = state.lang === 'en' ? 'Snippet' : '划词';
          meta.appendChild(kindPill);
        }

        if (bm.conversationTitle) {
          var convPill = document.createElement('span');
          convPill.className = 'conv-pill';
          convPill.textContent = bm.conversationTitle;
          convPill.title = bm.conversationTitle;
          meta.appendChild(convPill);
        }

        var timePill = document.createElement('span');
        timePill.className = 'time-pill';
        timePill.textContent = formatTime(bm.updatedAt || bm.createdAt);
        meta.appendChild(timePill);
        main.appendChild(meta);

        if (state.editingId === bm.id) {
          main.appendChild(buildEditForm(bm));
        } else {
          var titleEl = document.createElement('div');
          titleEl.className = 'card-title';
          titleEl.textContent = bm.title || (bm.excerpt || '').slice(0, 48) || d.me;
          main.appendChild(titleEl);

          if (bm.note) {
            var noteEl = document.createElement('div');
            noteEl.className = 'card-note';
            noteEl.textContent = bm.note;
            main.appendChild(noteEl);
          }

          if (bm.excerpt) {
            var excerptEl = document.createElement('div');
            excerptEl.className = 'card-excerpt';
            excerptEl.textContent = bm.excerpt;
            main.appendChild(excerptEl);
          }

          var actions = document.createElement('div');
          actions.className = 'card-actions';

          var jumpBtn = document.createElement('button');
          jumpBtn.type = 'button';
          jumpBtn.className = 'btn btn-primary';
          jumpBtn.textContent = d.jump;
          jumpBtn.addEventListener('click', function () {
            apiFetch('/api/bookmarks/' + encodeURIComponent(bm.id) + '/jump', { method: 'POST' })
              .then(function (res) {
                var r = res && res.result ? res.result : res;
                if (r && r.pending) showToast(d.jumpedPending);
                else if (res && res.ok !== false && r && r.ok !== false && r.jumped !== false) showToast(d.jumpedOk);
                else showToast(d.jumpFailed);
              })
              .catch(function () { showToast(d.jumpFailed); });
          });

          var quoteBtn = document.createElement('button');
          quoteBtn.type = 'button';
          quoteBtn.className = 'btn';
          quoteBtn.textContent = d.quote;
          quoteBtn.addEventListener('click', function () {
            apiFetch('/api/bookmarks/' + encodeURIComponent(bm.id) + '/quote', { method: 'POST' })
              .then(function (res) {
                if (res && res.ok !== false) showToast(d.quotedOk);
                else showToast(d.quoteFailed);
              })
              .catch(function () { showToast(d.quoteFailed); });
          });

          var editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'btn';
          editBtn.textContent = d.edit;
          editBtn.addEventListener('click', function () {
            state.editingId = bm.id;
            renderList(true);
          });

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'btn btn-danger';
          delBtn.textContent = d.del;
          delBtn.addEventListener('click', function () {
            apiFetch('/api/bookmarks/' + encodeURIComponent(bm.id), { method: 'DELETE' })
              .then(function (data) {
                if (data && Array.isArray(data.bookmarks)) state.bookmarks = data.bookmarks;
                showToast(d.deletedOk);
                renderList(true);
              })
              .catch(function (err) { showToast(err.message); });
          });

          actions.appendChild(jumpBtn);
          actions.appendChild(quoteBtn);
          actions.appendChild(editBtn);
          actions.appendChild(delBtn);
          main.appendChild(actions);
        }

        card.appendChild(main);
        return card;
      }

      function buildEditForm(bm) {
        var d = dict();
        var form = document.createElement('div');
        form.className = 'edit-form';
        var selectedColor = COLOR_MAP[bm.color] ? bm.color : 'amber';

        var titleInput = document.createElement('input');
        titleInput.type = 'text';
        titleInput.className = 'field-input';
        titleInput.placeholder = d.titlePlaceholder;
        titleInput.value = bm.title || '';
        form.appendChild(titleInput);

        var noteInput = document.createElement('textarea');
        noteInput.className = 'field-textarea';
        noteInput.placeholder = d.notePlaceholder;
        noteInput.value = bm.note || '';
        form.appendChild(noteInput);

        var colorRow = document.createElement('div');
        colorRow.className = 'color-bar';
        var dots = [];
        COLORS.forEach(function (c) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'color-dot' + (selectedColor === c.id ? ' selected' : '');
          dot.style.backgroundColor = c.hex;
          dot.dataset.color = c.id;
          dot.addEventListener('click', function () {
            selectedColor = c.id;
            dots.forEach(function (item) {
              item.classList.toggle('selected', item.dataset.color === selectedColor);
            });
          });
          dots.push(dot);
          colorRow.appendChild(dot);
        });
        form.appendChild(colorRow);

        var row = document.createElement('div');
        row.className = 'card-actions';

        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn btn-primary';
        saveBtn.textContent = d.save;
        saveBtn.addEventListener('click', function () {
          apiFetch('/api/bookmarks/' + encodeURIComponent(bm.id), {
            method: 'PATCH',
            body: JSON.stringify({
              title: titleInput.value.trim() || bm.title,
              note: noteInput.value.trim(),
              color: selectedColor
            })
          })
            .then(function (data) {
              if (data && Array.isArray(data.bookmarks)) state.bookmarks = data.bookmarks;
              state.editingId = null;
              showToast(d.savedOk);
              renderList(true);
            })
            .catch(function (err) { showToast(err.message); });
        });

        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn';
        cancelBtn.textContent = d.cancel;
        cancelBtn.addEventListener('click', function () {
          state.editingId = null;
          renderList(true);
        });

        row.appendChild(saveBtn);
        row.appendChild(cancelBtn);
        form.appendChild(row);
        return form;
      }

      function triggerDownload(filename, content, mime) {
        var blob = new Blob([content], { type: mime });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }

      function pollState() {
        apiFetch('/api/state')
          .then(function (data) {
            if (!data) return;
            state.health = data.health || { connected: false };
            state.bookmarks = Array.isArray(data.bookmarks) ? data.bookmarks : [];
            state.settings = data.settings || {};
            state.manualCommand = data.manualCommand || '';
            if (state.settings.language && state.settings.language !== 'auto' && !state.tabInitialized) {
              state.lang = String(state.settings.language).toLowerCase().startsWith('en') ? 'en' : 'zh-CN';
              renderStaticLabels();
            }
            if (!state.tabInitialized) {
              state.activeTab = getActiveConversationId() ? 'current' : 'all';
              state.tabInitialized = true;
            }
            renderHeaderStatus();
            renderList(false);
          })
          .catch(function () {
            // 轮询失败时保持当前离线列表
          });
      }

      elSetupToggle.addEventListener('click', function () {
        state.setupOpen = !state.setupOpen;
        elSetupBody.classList.toggle('open', state.setupOpen);
        elSetupArrow.textContent = state.setupOpen ? '▾' : '▸';
      });

      elStatusBadge.addEventListener('click', function () {
        if (!state.health || !state.health.connected) {
          state.setupOpen = !state.setupOpen;
          elSetupBody.classList.toggle('open', state.setupOpen);
          elSetupArrow.textContent = state.setupOpen ? '▾' : '▸';
        }
      });

      elCopyCmdBtn.addEventListener('click', function () {
        var txt = elManualCmd.textContent || '';
        copyTextSafe(txt)
          .then(function (ok) { showToast(ok ? dict().copied : dict().copyFailed); })
          .catch(function () { showToast(dict().copyFailed); });
      });

      elTabCurrent.addEventListener('click', function () {
        state.activeTab = 'current';
        renderList(true);
      });

      elTabAll.addEventListener('click', function () {
        state.activeTab = 'all';
        renderList(true);
      });

      elSearchInput.addEventListener('input', function () {
        state.searchQuery = elSearchInput.value;
        renderList(true);
      });

      elExportMdBtn.addEventListener('click', function () {
        var convId = state.activeTab === 'current' ? getActiveConversationId() : '';
        var qs = '?format=md' + (convId ? '&conversationId=' + encodeURIComponent(convId) : '');
        apiFetch('/api/export' + qs)
          .then(function (md) {
            triggerDownload('agy-bookmarks.md', String(md || ''), 'text/markdown;charset=utf-8');
          })
          .catch(function () { showToast(dict().exportFailed); });
      });

      elExportJsonBtn.addEventListener('click', function () {
        var convId = state.activeTab === 'current' ? getActiveConversationId() : '';
        var qs = '?format=json' + (convId ? '&conversationId=' + encodeURIComponent(convId) : '');
        apiFetch('/api/export' + qs)
          .then(function (data) {
            var text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
            triggerDownload('agy-bookmarks.json', text, 'application/json;charset=utf-8');
          })
          .catch(function () { showToast(dict().exportFailed); });
      });

      elImportJsonBtn.addEventListener('click', function () {
        elImportFile.value = '';
        elImportFile.click();
      });

      elImportFile.addEventListener('change', function () {
        var file = elImportFile.files && elImportFile.files[0];
        if (!file) return;
        file.text().then(function (txt) {
          var parsed;
          try {
            parsed = JSON.parse(txt);
          } catch (_) {
            showToast(dict().importFailed);
            return;
          }
          var payload = Array.isArray(parsed)
            ? { bookmarks: parsed, merge: true }
            : Object.assign({ merge: true }, parsed);
          return apiFetch('/api/import', {
            method: 'POST',
            body: JSON.stringify(payload)
          }).then(function (res) {
            if (res && Array.isArray(res.bookmarks)) state.bookmarks = res.bookmarks;
            showToast(dict().importedOk);
            renderList(true);
          });
        }).catch(function () {
          showToast(dict().importFailed);
        });
      });

      elLangToggleBtn.addEventListener('click', function () {
        state.lang = state.lang === 'zh-CN' ? 'en' : 'zh-CN';
        document.documentElement.lang = state.lang;
        renderStaticLabels();
        renderHeaderStatus();
        renderList(true);
        apiFetch('/api/settings', {
          method: 'POST',
          body: JSON.stringify({ language: state.lang })
        }).catch(function () {});
      });

      renderStaticLabels();
      renderHeaderStatus();
      pollState();
      setInterval(pollState, 3000);
    })();
  </script>
</body>
</html>`;
}

/**
 * 启动 Antigravity Sidecar Aux Pane Web UI HTTP 服务。
 * 返回值兼具关闭函数与属性对象能力：`await close()` / `await ui.close()` / `ui.port` / `close.port`。
 */
export async function startWebUi({
  port = Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || 0),
  token = process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN || '',
  allowUnauthenticated = false,
  version = '0.1.0',
  store,
  host,
  manualCommand = manualLaunchCommand(),
  env = process.env,
} = {}) {
  const effectiveToken = typeof token === 'string' ? token.trim() : '';
  const effectiveManualCommand = manualCommand || manualLaunchCommand();
  const preloadPath = findPreloadJs(env);
  let actualPort = port;

  async function listBookmarks() {
    if (!store || typeof store.list !== 'function') return [];
    const items = await store.list();
    return Array.isArray(items) ? items : [];
  }

  async function getSettings() {
    if (!store || typeof store.getSettings !== 'function') return {};
    return (await store.getSettings()) || {};
  }

  async function findBookmarkById(id) {
    if (store && typeof store.get === 'function') {
      const found = await store.get(id);
      if (found) return found;
    }
    const all = await listBookmarks();
    return all.find((b) => b && b.id === id) || null;
  }

  async function notifyHostChanged() {
    if (!host) return;
    try {
      const bookmarks = await listBookmarks();
      const settings = await getSettings();
      if (typeof host.broadcast === 'function') {
        await host.broadcast('bookmarks.changed', { bookmarks, settings });
      } else if (typeof host.broadcastChanged === 'function') {
        await host.broadcastChanged();
      } else if (typeof host.notifyChanged === 'function') {
        await host.notifyChanged();
      }
    } catch {
      // 宿主广播失败不影响 HTTP API 正常返回
    }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = url.pathname;

      // 公开静态入口：GET / 和 GET /preload.js
      if (method === 'GET' && pathname === '/') {
        const settings = await getSettings();
        const html = renderBookmarksPaneHtml({
          version,
          language: settings.language && settings.language !== 'auto' ? settings.language : 'zh-CN',
        });
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': HTML_CSP,
          'Content-Length': Buffer.byteLength(html, 'utf8'),
        });
        res.end(html);
        return;
      }

      if (method === 'GET' && pathname === '/preload.js') {
        let content = '/* agy-bookmarks: sidecar preload.js not found */\n';
        if (preloadPath) {
          try {
            content = fs.readFileSync(preloadPath, 'utf8');
          } catch {
            // 降级空注释脚本
          }
        }
        res.writeHead(200, {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Length': Buffer.byteLength(content, 'utf8'),
        });
        res.end(content);
        return;
      }

      // 所有 /api/* 路由：严格 Fail-Closed 鉴权 + 写接口同源校验
      if (pathname.startsWith('/api/')) {
        if (!isAuthorized(req, url, effectiveToken, allowUnauthenticated)) {
          sendJson(res, 401, { error: 'Unauthorized' });
          return;
        }

        if (method !== 'GET' && method !== 'HEAD') {
          if (!isSameOriginWriteAllowed(req, actualPort)) {
            sendJson(res, 403, { error: 'Forbidden cross-origin write request' });
            return;
          }
        }

        // GET /api/state
        if (method === 'GET' && pathname === '/api/state') {
          const health = host && typeof host.health === 'function' ? await host.health() : { connected: false };
          const bookmarks = await listBookmarks();
          const settings = await getSettings();
          sendJson(res, 200, {
            version,
            health,
            bookmarks,
            settings,
            manualCommand: effectiveManualCommand,
          });
          return;
        }

        // POST /api/bookmarks
        if (method === 'POST' && pathname === '/api/bookmarks') {
          const body = assertObjectBody(await readJsonBody(req));
          if (!store || typeof store.upsert !== 'function') {
            sendJson(res, 500, { error: 'Store unavailable' });
            return;
          }
          let raw;
          try {
            raw = await store.upsert(body);
          } catch (err) {
            throw normalizeStoreError(err);
          }
          const bookmark = raw && raw.bookmark ? raw.bookmark : raw;
          const bookmarks = await listBookmarks();
          await notifyHostChanged();
          sendJson(res, 200, { bookmark, bookmarks });
          return;
        }

        // /api/bookmarks/:id/jump
        const jumpMatch = /^\/api\/bookmarks\/([^/]+)\/jump$/.exec(pathname);
        if (method === 'POST' && jumpMatch) {
          const id = safeDecodeParam(jumpMatch[1]);
          const bookmark = await findBookmarkById(id);
          if (!bookmark) {
            sendJson(res, 404, { error: 'Bookmark not found' });
            return;
          }
          if (!host || typeof host.jumpToBookmark !== 'function') {
            sendJson(res, 503, { error: 'Host unavailable' });
            return;
          }
          const result = await host.jumpToBookmark(bookmark);
          const ok = result?.ok !== false;
          sendJson(res, 200, {
            ok,
            ...(ok ? {} : { error: result?.error || result?.reason || 'Failed to jump to bookmark' }),
            result,
            bookmark,
          });
          return;
        }

        // /api/bookmarks/:id/quote
        const quoteMatch = /^\/api\/bookmarks\/([^/]+)\/quote$/.exec(pathname);
        if (method === 'POST' && quoteMatch) {
          const id = safeDecodeParam(quoteMatch[1]);
          const bookmark = await findBookmarkById(id);
          if (!bookmark) {
            sendJson(res, 404, { error: 'Bookmark not found' });
            return;
          }
          if (!host || typeof host.insertQuote !== 'function') {
            sendJson(res, 503, { error: 'Host unavailable' });
            return;
          }
          const settings = await getSettings();
          const quoteText = buildQuoteMarkdown(bookmark, settings.language);
          const result = await host.insertQuote(quoteText, bookmark);
          const ok = result?.ok !== false;
          sendJson(res, 200, {
            ok,
            ...(ok ? {} : { error: result?.error || result?.reason || 'Failed to insert quote' }),
            quote: quoteText,
            result,
            bookmark,
          });
          return;
        }

        // PATCH & DELETE /api/bookmarks/:id
        const itemMatch = /^\/api\/bookmarks\/([^/]+)$/.exec(pathname);
        if (itemMatch) {
          const id = safeDecodeParam(itemMatch[1]);
          if (method === 'PATCH') {
            const body = assertObjectBody(await readJsonBody(req));
            if (!store || typeof store.update !== 'function') {
              sendJson(res, 500, { error: 'Store unavailable' });
              return;
            }
            let updated;
            try {
              updated = await store.update(id, body);
            } catch (err) {
              throw normalizeStoreError(err);
            }
            if (!updated) {
              sendJson(res, 404, { error: 'Bookmark not found' });
              return;
            }
            const bookmark = updated && updated.bookmark ? updated.bookmark : updated;
            const bookmarks = await listBookmarks();
            await notifyHostChanged();
            sendJson(res, 200, { bookmark, bookmarks });
            return;
          }

          if (method === 'DELETE') {
            if (!store || typeof store.remove !== 'function') {
              sendJson(res, 500, { error: 'Store unavailable' });
              return;
            }
            const removed = await store.remove(id);
            if (!removed) {
              sendJson(res, 404, { error: 'Bookmark not found' });
              return;
            }
            const bookmarks = await listBookmarks();
            await notifyHostChanged();
            sendJson(res, 200, { removed: true, id, bookmarks });
            return;
          }
        }

        // GET /api/export?format=md|json&conversationId=...
        if (method === 'GET' && pathname === '/api/export') {
          const format = (url.searchParams.get('format') || 'json').toLowerCase();
          const conversationId = url.searchParams.get('conversationId') || '';
          let items = await listBookmarks();
          if (conversationId) {
            items = items.filter((b) => b && b.conversationId === conversationId);
          }

          if (format === 'md' || format === 'markdown') {
            const md =
              store && typeof store.exportMarkdown === 'function'
                ? await store.exportMarkdown({ conversationId: conversationId || undefined })
                : buildExportMarkdown(items);
            const text = String(md ?? '');
            res.writeHead(200, {
              'Content-Type': 'text/markdown; charset=utf-8',
              'Content-Disposition': 'attachment; filename="agy-bookmarks.md"',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Content-Length': Buffer.byteLength(text, 'utf8'),
            });
            res.end(text);
            return;
          }

          if (format === 'json') {
            const exported =
              store && typeof store.exportJson === 'function'
                ? await store.exportJson({ conversationId: conversationId || undefined })
                : {
                    version,
                    exportedAt: new Date().toISOString(),
                    bookmarks: items,
                  };
            const body = typeof exported === 'string' ? exported : JSON.stringify(exported, null, 2);
            res.writeHead(200, {
              'Content-Type': 'application/json; charset=utf-8',
              'Content-Disposition': 'attachment; filename="agy-bookmarks.json"',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Content-Length': Buffer.byteLength(body, 'utf8'),
            });
            res.end(body);
            return;
          }

          sendJson(res, 400, { error: 'Unsupported export format' });
          return;
        }

        // POST /api/import
        if (method === 'POST' && pathname === '/api/import') {
          const body = assertObjectBody(await readJsonBody(req));
          if (!store || typeof store.importJson !== 'function') {
            sendJson(res, 500, { error: 'Store unavailable' });
            return;
          }
          let result;
          try {
            result = await store.importJson(body, { merge: body.merge !== false });
          } catch (err) {
            throw normalizeStoreError(err);
          }
          const bookmarks = await listBookmarks();
          await notifyHostChanged();
          sendJson(res, 200, { ok: true, result, bookmarks });
          return;
        }

        // POST /api/settings
        if (method === 'POST' && pathname === '/api/settings') {
          const body = assertObjectBody(await readJsonBody(req));
          if (!store || typeof store.setSettings !== 'function') {
            sendJson(res, 500, { error: 'Store unavailable' });
            return;
          }
          let settings;
          try {
            settings = await store.setSettings(body);
          } catch (err) {
            throw normalizeStoreError(err);
          }
          await notifyHostChanged();
          sendJson(res, 200, { ok: true, settings });
          return;
        }

        sendJson(res, 404, { error: 'Not Found' });
        return;
      }

      sendJson(res, 404, { error: 'Not Found' });
    } catch (err) {
      const normalized = normalizeStoreError(err);
      const status = normalized && typeof normalized.statusCode === 'number' ? normalized.statusCode : 500;
      sendJson(res, status, { error: normalized?.message || 'Internal Server Error' });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const baseUrl = `http://127.0.0.1:${actualPort}`;

  const close = () =>
    new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });

  close.port = actualPort;
  close.url = baseUrl;
  close.server = server;
  close.close = close;

  return close;
}
