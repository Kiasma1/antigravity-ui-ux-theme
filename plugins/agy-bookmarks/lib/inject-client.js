/* agy-bookmarks inject-client.js
 * 零外部依赖、零混淆导出依赖的 Antigravity 2.0 主窗口注入脚本。
 * 遵循命名空间隔离：全局仅使用 __agyBookmarks*，DOM 与样式仅使用 agy-bm-* / data-agy-bm-*。
 */
(function agyBookmarksBootstrap(global) {
  'use strict';

  var VERSION =
    (global.__AGY_BOOKMARKS_BOOTSTRAP__ && global.__AGY_BOOKMARKS_BOOTSTRAP__.version) ||
    '0.1.0';
  var STYLE_ID = 'agy-bm-style';
  var ROOT_ID = 'agy-bm-root';
  var RPC_TIMEOUT_MS = 8000;
  var HIGHLIGHT_MS = 1800;
  var PENDING_JUMP_TTL_MS = 12000;

  var COLORS = [
    { id: 'amber', hex: '#f59e0b', zh: '琥珀', en: 'Amber' },
    { id: 'blue', hex: '#3b82f6', zh: '海蓝', en: 'Blue' },
    { id: 'green', hex: '#10b981', zh: '翠绿', en: 'Green' },
    { id: 'purple', hex: '#a855f7', zh: '紫罗兰', en: 'Purple' },
    { id: 'rose', hex: '#f43f5e', zh: '玫瑰红', en: 'Rose' },
  ];

  var COLOR_MAP = Object.create(null);
  for (var ci = 0; ci < COLORS.length; ci += 1) {
    COLOR_MAP[COLORS[ci].id] = COLORS[ci].hex;
  }

  // 重复注入前先清理旧实例，保证幂等无泄漏
  if (global.__agyBookmarks && typeof global.__agyBookmarks.dispose === 'function') {
    try {
      global.__agyBookmarks.dispose();
    } catch (_) {
      // 忽略旧实例销毁异常
    }
  }

  var doc = global.document;
  var win = global.window || global;

  var state = {
    active: true,
    bookmarks: [],
    settings: {
      enabled: true,
      language: 'auto',
      showOnUser: true,
      showOnAssistant: true,
      showFloatingButton: true,
      shortcut: 'Alt+B',
    },
    drawerOpen: false,
    activeTab: 'current', // 'current' | 'all'
    searchQuery: '',
    colorFilter: '',
    editingBookmarkId: null,
    pendingJump: null,
    pendingJumpBusy: false,
    lastUrl: '',
    toastTimer: null,
  };

  var rpcSeq = 0;
  var pendingRpc = new Map();
  var observers = [];
  var listeners = [];
  var timers = new Set();
  var scanScheduled = false;
  var disposed = false;
  var booted = false;
  var pendingDomReadyHandler = null;

  var ui = {
    root: null,
    fab: null,
    fabBadge: null,
    drawer: null,
    drawerBackdrop: null,
    drawerTitleText: null,
    exportBtn: null,
    closeBtn: null,
    drawerList: null,
    tabCurrent: null,
    tabAll: null,
    searchInput: null,
    colorFilterRow: null,
    popover: null,
    selectionBar: null,
    toast: null,
  };
  var pendingSelectionContext = null;
  var selectionHideTimer = null;

  /* -------------------- 工具函数 -------------------- */

  function isZh() {
    var lang = (state.settings && state.settings.language) || '';
    if (!lang || lang === 'auto') {
      lang = (global.navigator && global.navigator.language) || '';
    }
    return String(lang).toLowerCase().indexOf('zh') === 0;
  }

  function t(zhText, enText) {
    return isZh() ? zhText : enText;
  }

  function safeColor(color) {
    return COLOR_MAP[color] ? color : 'amber';
  }

  function colorHex(color) {
    return COLOR_MAP[safeColor(color)] || '#f59e0b';
  }

  function normalizeFingerprint(text) {
    if (!text) return '';
    return String(text).replace(/\s+/g, ' ').trim().slice(0, 120);
  }

  function fnv1aHash(str) {
    var hash = 0x811c9dc5;
    var input = String(str || '');
    for (var i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function defaultTitleFromExcerpt(excerpt, role) {
    var raw = String(excerpt || '').trim();
    if (raw) {
      var lines = raw.split(/\r?\n/);
      for (var i = 0; i < lines.length; i += 1) {
        var line = lines[i].replace(/\s+/g, ' ').trim();
        if (line) {
          return line.length > 48 ? line.slice(0, 48) : line;
        }
      }
    }
    return role === 'user' ? t('用户消息', 'User message') : t('AI 回答', 'AI response');
  }

  function formatTime(isoOrTs) {
    if (!isoOrTs) return '';
    var d = new Date(isoOrTs);
    if (isNaN(d.getTime())) return '';
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    var hh = String(d.getHours()).padStart(2, '0');
    var mi = String(d.getMinutes()).padStart(2, '0');
    return mm + '-' + dd + ' ' + hh + ':' + mi;
  }

  function formatQuoteText(bookmark) {
    var lines = [];
    var bodyText = String(bookmark.quoteText || bookmark.excerpt || '').trim();
    var title = bookmark.title || defaultTitleFromExcerpt(bodyText, bookmark.role);
    var roleLabel =
      bookmark.role === 'user'
        ? t('用户', 'User')
        : (bookmark.role === 'artifact' ? t('文档', 'Doc') : 'AI');
    lines.push('> **[' + roleLabel + '] ' + title + '**');
    if (bookmark.uri) {
      lines.push('> `' + String(bookmark.uri) + '`');
    }
    if (bookmark.note) {
      lines.push('> _' + String(bookmark.note).replace(/\r?\n/g, ' ') + '_');
    }
    var excerpt = bodyText;
    if (excerpt) {
      var excerptLines = excerpt.slice(0, 360).split(/\r?\n/);
      for (var i = 0; i < excerptLines.length; i += 1) {
        lines.push('> ' + excerptLines[i]);
      }
    }
    lines.push('');
    return lines.join('\n');
  }

  function exportBookmarksMarkdown(list) {
    var items = Array.isArray(list) ? list : [];
    var lines = ['# Antigravity Bookmarks', ''];
    var grouped = new Map();
    for (var i = 0; i < items.length; i += 1) {
      var b = items[i];
      var key = b.conversationId || 'unknown';
      if (!grouped.has(key)) {
        grouped.set(key, {
          title: b.conversationTitle || key,
          items: [],
        });
      }
      grouped.get(key).items.push(b);
    }
    grouped.forEach(function (group) {
      lines.push('## ' + group.title);
      lines.push('');
      for (var j = 0; j < group.items.length; j += 1) {
        var bm = group.items[j];
        var roleTag = bm.role === 'user' ? 'User' : 'AI';
        lines.push('### [' + roleTag + '] ' + (bm.title || defaultTitleFromExcerpt(bm.excerpt, bm.role)));
        if (bm.color) lines.push('- Tag: `' + safeColor(bm.color) + '`');
        if (bm.note) lines.push('- Note: ' + bm.note);
        if (bm.createdAt) lines.push('- Time: ' + bm.createdAt);
        if (bm.excerpt) {
          lines.push('');
          var bodyLines = String(bm.excerpt).split(/\r?\n/);
          for (var k = 0; k < bodyLines.length; k += 1) {
            lines.push('> ' + bodyLines[k]);
          }
        }
        lines.push('');
      }
    });
    return lines.join('\n');
  }

  function addListener(target, type, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler, options);
    listeners.push({ target: target, type: type, handler: handler, options: options });
  }

  function scheduleTimeout(fn, ms) {
    var id = setTimeout(function () {
      timers.delete(id);
      if (!disposed) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearScheduledTimeout(id) {
    if (id != null) {
      clearTimeout(id);
      timers.delete(id);
    }
  }

  function isInsidePowertools(elNode) {
    return Boolean(elNode && typeof elNode.closest === 'function' && elNode.closest('[data-agy-powertools-root]'));
  }

  function isInsideBookmarkUi(elNode) {
    return Boolean(
      elNode &&
        typeof elNode.closest === 'function' &&
        (elNode.closest('[data-agy-bm-root]') ||
          elNode.closest('[data-agy-bm-btn]') ||
          elNode.closest('[data-agy-bm-inline-actions]'))
    );
  }

  function isEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    var tag = (target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    if (typeof target.getAttribute === 'function' && target.getAttribute('contenteditable') === 'true') return true;
    return false;
  }

  function el(tag, attrs, text) {
    var node = doc.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        var k = keys[i];
        var v = attrs[k];
        if (v == null) continue;
        if (k === 'className') {
          node.className = v;
        } else if (k === 'style' && typeof v === 'object') {
          var skeys = Object.keys(v);
          for (var j = 0; j < skeys.length; j += 1) {
            node.style[skeys[j]] = v[skeys[j]];
          }
        } else if (k === 'dataset' && typeof v === 'object') {
          var dkeys = Object.keys(v);
          for (var d = 0; d < dkeys.length; d += 1) {
            node.dataset[dkeys[d]] = String(v[dkeys[d]]);
          }
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (text != null) {
      node.textContent = String(text);
    }
    return node;
  }

  function createBookmarkSvg(filled, size) {
    var sz = size || 16;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(sz));
    svg.setAttribute('height', String(sz));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', filled ? 'currentColor' : 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    var path = doc.createElementNS(ns, 'path');
    path.setAttribute('d', 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z');
    svg.appendChild(path);
    return svg;
  }

  function createSmallSvg(pathD, size) {
    var sz = size || 14;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(sz));
    svg.setAttribute('height', String(sz));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    var parts = Array.isArray(pathD) ? pathD : [pathD];
    for (var i = 0; i < parts.length; i += 1) {
      var p = doc.createElementNS(ns, 'path');
      p.setAttribute('d', parts[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function showToast(message) {
    if (!doc || !ui.root) return;
    if (!ui.toast) {
      ui.toast = el('div', { className: 'agy-bm-toast', 'data-agy-bm-root': '1', role: 'status' });
      ui.root.appendChild(ui.toast);
    }
    ui.toast.textContent = String(message || '');
    ui.toast.classList.add('agy-bm-toast-visible');
    if (state.toastTimer) clearScheduledTimeout(state.toastTimer);
    state.toastTimer = scheduleTimeout(function () {
      if (ui.toast) ui.toast.classList.remove('agy-bm-toast-visible');
    }, 2400);
  }

  function copyToClipboard(text) {
    var str = String(text || '');
    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
      return global.navigator.clipboard.writeText(str).then(
        function () {
          return true;
        },
        function () {
          return fallbackCopy(str);
        }
      );
    }
    return Promise.resolve(fallbackCopy(str));
  }

  function fallbackCopy(str) {
    if (!doc || !doc.body) return false;
    try {
      var ta = doc.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.pointerEvents = 'none';
      doc.body.appendChild(ta);
      ta.select();
      var ok = typeof doc.execCommand === 'function' ? doc.execCommand('copy') : false;
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  /* -------------------- 快捷键解析与匹配 -------------------- */

  function matchesShortcutSpec(e, spec) {
    if (!spec || typeof spec !== 'string') return false;
    var parts = spec
      .split('+')
      .map(function (s) {
        return s.trim().toLowerCase();
      })
      .filter(Boolean);
    if (parts.length === 0) return false;

    var needAlt = false;
    var needCtrl = false;
    var needMeta = false;
    var needShift = false;
    var needMod = false;
    var keyToken = '';

    for (var i = 0; i < parts.length; i += 1) {
      var tok = parts[i];
      if (tok === 'alt' || tok === 'option' || tok === 'opt') needAlt = true;
      else if (tok === 'ctrl' || tok === 'control') needCtrl = true;
      else if (tok === 'meta' || tok === 'cmd' || tok === 'command') needMeta = true;
      else if (tok === 'mod' || tok === 'cmdorctrl') needMod = true;
      else if (tok === 'shift') needShift = true;
      else keyToken = tok;
    }
    if (!keyToken) return false;

    if (Boolean(e.altKey) !== needAlt) return false;
    if (Boolean(e.shiftKey) !== needShift) return false;
    if (needMod) {
      if (!(e.metaKey || e.ctrlKey)) return false;
    } else {
      if (Boolean(e.ctrlKey) !== needCtrl) return false;
      if (Boolean(e.metaKey) !== needMeta) return false;
    }

    var evKey = String(e.key || '').toLowerCase();
    var evCode = String(e.code || '');
    if (evKey === keyToken) return true;
    if (/^[a-z]$/.test(keyToken) && evCode === 'Key' + keyToken.toUpperCase()) return true;
    if (/^[0-9]$/.test(keyToken) && evCode === 'Digit' + keyToken) return true;
    return false;
  }

  function isDrawerToggleShortcut(e) {
    var custom = state.settings && state.settings.shortcut;
    if (custom && matchesShortcutSpec(e, custom)) return true;
    var isKeyB = String(e.code || '') === 'KeyB' || String(e.key || '').toLowerCase() === 'b';
    if (!isKeyB) return false;
    var isAltB = Boolean(e.altKey) && !e.ctrlKey && !e.metaKey && !e.shiftKey;
    var isCmdShiftB = Boolean(e.metaKey || e.ctrlKey) && Boolean(e.shiftKey) && !e.altKey;
    return isAltB || isCmdShiftB;
  }

  /* -------------------- 宿主 RPC 通信 -------------------- */

  function callHost(method, params) {
    return new Promise(function (resolve, reject) {
      if (disposed) {
        reject(new Error('agy-bookmarks disposed'));
        return;
      }
      if (typeof global.__agyBookmarksHost !== 'function') {
        reject(new Error('Host binding __agyBookmarksHost unavailable'));
        return;
      }
      var id = String(++rpcSeq);
      var timer = setTimeout(function () {
        pendingRpc.delete(id);
        reject(new Error('Host RPC timeout: ' + method));
      }, RPC_TIMEOUT_MS);
      pendingRpc.set(id, { resolve: resolve, reject: reject, timer: timer });
      try {
        global.__agyBookmarksHost(
          JSON.stringify({
            id: id,
            method: method,
            params: params || {},
          })
        );
      } catch (err) {
        clearTimeout(timer);
        pendingRpc.delete(id);
        reject(err);
      }
    });
  }

  global.__agyBookmarksOnReply = function onReply(id, ok, payload) {
    var key = String(id);
    var entry = pendingRpc.get(key);
    if (!entry) return;
    pendingRpc.delete(key);
    clearTimeout(entry.timer);
    if (ok) {
      entry.resolve(payload);
    } else {
      var msg =
        (payload && (payload.message || payload.error)) ||
        (typeof payload === 'string' ? payload : 'Host RPC failed');
      entry.reject(new Error(msg));
    }
  };

  global.__agyBookmarksOnEvent = function onEvent(event, payload) {
    if (disposed) return;
    if (event === 'bookmarks.changed') {
      if (payload && Array.isArray(payload.bookmarks)) {
        state.bookmarks = payload.bookmarks.slice();
      } else {
        refreshFromHost();
        return;
      }
      if (payload && payload.settings && typeof payload.settings === 'object') {
        state.settings = Object.assign({}, state.settings, payload.settings);
      }
      applySettings();
      syncMessageButtons();
      renderDrawer();
      updateFabBadge();
      return;
    }
    if (event === 'bookmarks.jump' && payload) {
      jumpToBookmark(payload);
      return;
    }
    if (event === 'bookmarks.quote' && payload) {
      insertQuote(typeof payload === 'string' ? payload : payload.text || formatQuoteText(payload));
    }
  };

  function applyHostListPayload(res) {
    if (!res) return;
    if (Array.isArray(res)) {
      state.bookmarks = res.slice();
    } else if (Array.isArray(res.bookmarks)) {
      state.bookmarks = res.bookmarks.slice();
    }
    if (res && res.settings && typeof res.settings === 'object') {
      state.settings = Object.assign({}, state.settings, res.settings);
    }
    applySettings();
    syncMessageButtons();
    renderDrawer();
    updateFabBadge();
  }

  function refreshFromHost() {
    if (typeof global.__agyBookmarksHost !== 'function') return Promise.resolve();
    return callHost('init', {})
      .then(applyHostListPayload)
      .catch(function () {
        // 兼容仅实现 bookmarks.list 的旧宿主
        return callHost('bookmarks.list', {})
          .then(applyHostListPayload)
          .catch(function () {
            // 宿主未就绪时静默保留本地状态
          });
      });
  }

  /* -------------------- 会话与三级锚点提取 -------------------- */

  function getActiveConversation() {
    var pathname = (global.location && global.location.pathname) || '';
    var match = /^\/c\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,127})/.exec(pathname);
    var conversationId = match ? match[1] : '';

    var rawTitle = (doc && doc.title) || '';
    var cleanedTitle = rawTitle.replace(/\s*[-|–—]\s*Antigravity\s*$/i, '').trim();
    if (!cleanedTitle || /^antigravity$/i.test(cleanedTitle)) {
      cleanedTitle = '';
    }

    if (!cleanedTitle && conversationId && doc) {
      try {
        var links = doc.querySelectorAll('a[href*="/c/"]');
        for (var i = 0; i < links.length; i += 1) {
          var href = links[i].getAttribute('href') || '';
          if (href.indexOf('/c/' + conversationId) !== -1) {
            var text = (links[i].textContent || '').replace(/\s+/g, ' ').trim();
            if (text) {
              cleanedTitle = text;
              break;
            }
          }
        }
      } catch (_) {
        // 忽略选择器异常
      }
    }

    return {
      conversationId: conversationId,
      conversationTitle: cleanedTitle || conversationId || t('当前会话', 'Current Conversation'),
    };
  }

  function findReactFiber(domNode) {
    if (!domNode || typeof domNode !== 'object') return null;
    var keys = Object.keys(domNode);
    for (var i = 0; i < keys.length; i += 1) {
      if (keys[i].indexOf('__reactFiber$') === 0) {
        return domNode[keys[i]];
      }
    }
    return null;
  }

  function parseNonNegativeInt(raw) {
    if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0) return raw;
    if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
      var n = Number(raw.trim());
      if (Number.isInteger(n) && n >= 0) return n;
    }
    return null;
  }

  function findTurnIndexForStep(turns, stepIndex) {
    if (!Array.isArray(turns) || turns.length === 0 || stepIndex == null) return -1;
    var best = -1;
    for (var i = 0; i < turns.length; i += 1) {
      var turn = turns[i];
      if (!turn) continue;
      var start = parseNonNegativeInt(turn.startStepIndex);
      if (start === null) continue;
      if (start === stepIndex) return i;
      var end = parseNonNegativeInt(turn.endStepIndex);
      if (end !== null && stepIndex >= start && stepIndex <= end) {
        return i;
      }
      if (start <= stepIndex) {
        best = i;
      } else if (best >= 0) {
        break;
      }
    }
    return best;
  }

  function readStepIndexFromDom(domNode, role) {
    if (!domNode || typeof domNode.getAttribute !== 'function') return null;
    var direct = parseNonNegativeInt(domNode.getAttribute('data-step-index'));
    if (direct !== null) return direct;
    if (typeof domNode.closest === 'function') {
      var anc = domNode.closest('[data-step-index]');
      if (anc) {
        var ancIdx = parseNonNegativeInt(anc.getAttribute('data-step-index'));
        if (ancIdx !== null) return ancIdx;
      }
    }
    if (role === 'assistant' && typeof domNode.querySelectorAll === 'function') {
      var stepNodes = domNode.querySelectorAll('[data-step-index]');
      for (var i = stepNodes.length - 1; i >= 0; i -= 1) {
        var childIdx = parseNonNegativeInt(stepNodes[i].getAttribute('data-step-index'));
        if (childIdx !== null) return childIdx;
      }
    }
    return null;
  }

  function extractFiberIndices(domNode, role) {
    var stepIndex = readStepIndexFromDom(domNode, role);
    var turnIndex = null;
    var containerSteps = null;
    var trajectorySlice = null;
    var navTurns = null;
    var curEl = domNode;
    var domDepth = 0;

    while (curEl && domDepth < 4) {
      var fiber = findReactFiber(curEl);
      var fiberDepth = 0;
      while (fiber && fiberDepth < 45) {
        var props = fiber.memoizedProps;
        if (props && typeof props === 'object') {
          if (stepIndex === null) {
            var candidates = [
              props.userStepIndex,
              props.stepIndex,
              props.startStepIndex,
              props.metadata && props.metadata.stepIndex,
              props.turn && props.turn.startStepIndex,
            ];
            for (var c = 0; c < candidates.length; c += 1) {
              var parsed = parseNonNegativeInt(candidates[c]);
              if (parsed !== null) {
                stepIndex = parsed;
                break;
              }
            }
            if (stepIndex === null && role === 'user') {
              var keyIdx = parseNonNegativeInt(fiber.key);
              if (keyIdx !== null && (props.cascadeId || props.step || props.metadata)) {
                stepIndex = keyIdx;
              }
            }
          }
          if (turnIndex === null) {
            var turnCandidates = [
              props.turnIndex,
              props.turn && props.turn.turnIndex,
              props.turn && props.turn.index,
            ];
            for (var tc = 0; tc < turnCandidates.length; tc += 1) {
              var parsedTurn = parseNonNegativeInt(turnCandidates[tc]);
              if (parsedTurn !== null) {
                turnIndex = parsedTurn;
                break;
              }
            }
          }
          if (!containerSteps && props.container && Array.isArray(props.container.steps) && props.container.steps.length > 0) {
            containerSteps = props.container.steps;
          }
          if (!trajectorySlice && props.trajectorySlice && Array.isArray(props.trajectorySlice.stepsInSlice)) {
            trajectorySlice = props.trajectorySlice;
          }
          if (
            !navTurns &&
            props.value &&
            typeof props.value.jumpTo === 'function' &&
            Array.isArray(props.value.turns)
          ) {
            navTurns = props.value.turns;
          }
        }
        fiber = fiber.return;
        fiberDepth += 1;
      }
      curEl = curEl.parentElement;
      domDepth += 1;
    }

    // 针对分片边缘的 AI 回复（无子 [data-step-index]），通过 container.steps 在 trajectorySlice.stepsInSlice 中的引用精确推算 stepIndex
    if (stepIndex === null && containerSteps && trajectorySlice) {
      var sliceList = trajectorySlice.stepsInSlice;
      var baseIdx = parseNonNegativeInt(trajectorySlice.stepsSlice && trajectorySlice.stepsSlice.startIndex);
      if (baseIdx === null) baseIdx = 0;
      for (var s = containerSteps.length - 1; s >= 0; s -= 1) {
        var pos = sliceList.indexOf(containerSteps[s]);
        if (pos >= 0) {
          stepIndex = baseIdx + pos;
          break;
        }
      }
    }

    // 若 AI 回复仍缺 stepIndex，回退读取同 [data-turn-content] 内 user-input-step 的 userStepIndex
    if (stepIndex === null && role === 'assistant' && domNode && typeof domNode.closest === 'function') {
      var turnRoot = domNode.closest('[data-turn-content]');
      if (turnRoot && typeof turnRoot.querySelector === 'function') {
        var peerUser = turnRoot.querySelector('[data-testid="user-input-step"]');
        if (peerUser && peerUser !== domNode) {
          var peerIndices = extractFiberIndices(peerUser, 'user');
          if (peerIndices.stepIndex !== null) {
            stepIndex = peerIndices.stepIndex;
          }
          if (turnIndex === null && peerIndices.turnIndex !== null) {
            turnIndex = peerIndices.turnIndex;
          }
        }
      }
    }

    // 根据真实 stepIndex 反查 nav.turns 得出精确 turnIndex
    if (turnIndex === null && stepIndex !== null) {
      if (!navTurns) {
        var navCtx = findReactContextByPredicate(function (v) {
          return typeof v.jumpTo === 'function' && Array.isArray(v.turns);
        });
        if (navCtx && Array.isArray(navCtx.turns)) {
          navTurns = navCtx.turns;
        }
      }
      if (navTurns) {
        var resolvedTurn = findTurnIndexForStep(navTurns, stepIndex);
        if (resolvedTurn >= 0) {
          turnIndex = resolvedTurn;
        }
      }
    }

    return { stepIndex: stepIndex, turnIndex: turnIndex };
  }

  function shouldSkipTextElement(node) {
    if (!node || node.nodeType !== 1) return false;
    var tag = (node.tagName || '').toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'BUTTON') return true;
    if (typeof node.hasAttribute === 'function') {
      if (
        node.hasAttribute('data-agy-bm-root') ||
        node.hasAttribute('data-agy-bm-btn') ||
        node.hasAttribute('data-agy-bm-inline-actions') ||
        node.hasAttribute('data-agy-powertools-root')
      ) {
        return true;
      }
      var testId = node.getAttribute('data-testid');
      if (testId === 'user-message-actions') return true;
    }
    return false;
  }

  function extractExcerpt(domNode) {
    if (!domNode) return '';
    var parts = [];
    function walk(node) {
      if (!node) return;
      if (node.nodeType === 3) {
        var txt = node.nodeValue || '';
        if (txt) parts.push(txt);
        return;
      }
      if (node.nodeType === 1) {
        if (shouldSkipTextElement(node)) return;
        var tag = (node.tagName || '').toUpperCase();
        var isBlock =
          tag === 'P' ||
          tag === 'DIV' ||
          tag === 'LI' ||
          tag === 'PRE' ||
          tag === 'BR' ||
          /^H[1-6]$/.test(tag);
        if (tag === 'BR') {
          parts.push('\n');
          return;
        }
        var children = node.childNodes || [];
        for (var i = 0; i < children.length; i += 1) {
          walk(children[i]);
        }
        if (isBlock) parts.push('\n');
      }
    }
    if (domNode.childNodes && domNode.childNodes.length > 0) {
      walk(domNode);
    } else if (typeof domNode.textContent === 'string') {
      parts.push(domNode.textContent);
    }
    var joined = parts
      .join('')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return joined.slice(0, 600);
  }

  function extractMessageAnchor(domNode, role, domIndex) {
    var indices = extractFiberIndices(domNode, role);
    var excerpt = extractExcerpt(domNode);
    var fingerprint = normalizeFingerprint(excerpt);
    var fingerprintHash = fnv1aHash(role + ':' + fingerprint);
    var existingId = domNode && typeof domNode.getAttribute === 'function' ? domNode.getAttribute('data-agy-bm-id') || '' : '';
    var existingKey = domNode && typeof domNode.getAttribute === 'function' ? domNode.getAttribute('data-agy-bm-anchor-key') || '' : '';
    return {
      id: existingId,
      anchorKey: existingKey,
      role: role,
      stepIndex: indices.stepIndex,
      turnIndex: indices.turnIndex,
      domIndex: domIndex,
      excerpt: excerpt,
      fingerprint: fingerprint,
      fingerprintHash: fingerprintHash,
    };
  }

  function collectMessageNodes() {
    if (!doc || typeof doc.querySelectorAll !== 'function') return [];
    var result = [];

    var userNodes = doc.querySelectorAll('[data-testid="user-input-step"]');
    var uIdx = 0;
    for (var i = 0; i < userNodes.length; i += 1) {
      var uNode = userNodes[i];
      if (isInsidePowertools(uNode) || isInsideBookmarkUi(uNode)) continue;
      result.push({
        el: uNode,
        role: 'user',
        domIndex: uIdx,
        anchor: extractMessageAnchor(uNode, 'user', uIdx),
      });
      uIdx += 1;
    }

    var assistantNodes = doc.querySelectorAll('[data-testid="agent-response"]');
    var aIdx = 0;
    for (var j = 0; j < assistantNodes.length; j += 1) {
      var aNode = assistantNodes[j];
      if (isInsidePowertools(aNode) || isInsideBookmarkUi(aNode)) continue;
      result.push({
        el: aNode,
        role: 'assistant',
        domIndex: aIdx,
        anchor: extractMessageAnchor(aNode, 'assistant', aIdx),
      });
      aIdx += 1;
    }

    return result;
  }

  function isStrongFingerprintMatch(fpA, fpB) {
    if (!fpA || !fpB) return false;
    if (fpA === fpB) return true;
    if (fpA.length >= 40 && fpB.length >= 40) {
      return fpA.indexOf(fpB) !== -1 || fpB.indexOf(fpA) !== -1;
    }
    return false;
  }

  function findBookmarkForAnchor(anchor, conversationId) {
    if (!anchor) return null;
    var candidates = [];
    for (var i = 0; i < state.bookmarks.length; i += 1) {
      var b = state.bookmarks[i];
      if (conversationId && b.conversationId && b.conversationId !== conversationId) continue;
      if (b.role && anchor.role && b.role !== anchor.role) continue;
      candidates.push(b);
    }

    // 1. 优先按 id / anchorKey 精确匹配
    if (anchor.id) {
      for (var idIdx = 0; idIdx < candidates.length; idIdx += 1) {
        if (candidates[idIdx].id === anchor.id) return candidates[idIdx];
      }
    }
    if (anchor.anchorKey) {
      for (var akIdx = 0; akIdx < candidates.length; akIdx += 1) {
        if (candidates[akIdx].anchorKey && candidates[akIdx].anchorKey === anchor.anchorKey) {
          return candidates[akIdx];
        }
      }
    }

    // 2. stepIndex 精确匹配
    if (anchor.stepIndex !== null && anchor.stepIndex !== undefined) {
      for (var s = 0; s < candidates.length; s += 1) {
        if (candidates[s].stepIndex === anchor.stepIndex) return candidates[s];
      }
    }

    // 3. 严格 fingerprint 匹配（完全相等，或双方长度均 >= 40 且互含）
    if (anchor.fingerprint) {
      for (var f = 0; f < candidates.length; f += 1) {
        var cb = candidates[f];
        var bf = normalizeFingerprint(cb.fingerprint || cb.excerpt || '');
        if (!bf) continue;
        if (isStrongFingerprintMatch(anchor.fingerprint, bf)) return cb;
        if (cb.fingerprintHash && anchor.fingerprintHash && cb.fingerprintHash === anchor.fingerprintHash) {
          return cb;
        }
      }
    }

    // 4. domIndex 兜底（仅当书签没有 stepIndex 与 fingerprint 时）
    for (var d = 0; d < candidates.length; d += 1) {
      var db = candidates[d];
      if (db.stepIndex == null && !db.fingerprint && db.domIndex === anchor.domIndex) {
        return db;
      }
    }

    return null;
  }

  /* -------------------- 原生操作栏定位与按钮挂载 -------------------- */

  function findAgentActionRow(agentEl) {
    var scopes = [agentEl];
    var turnContent = typeof agentEl.closest === 'function' ? agentEl.closest('[data-turn-content]') : null;
    if (turnContent && turnContent !== agentEl) {
      var inTurn = turnContent.querySelectorAll('[data-testid="agent-response"]');
      if (inTurn.length === 1) {
        scopes.push(turnContent);
      }
    }

    var cur = agentEl.parentElement;
    var depth = 0;
    while (cur && depth < 5) {
      if (cur === doc.body || cur === doc.documentElement) break;
      if (isInsidePowertools(cur)) break;
      var respCount = cur.querySelectorAll('[data-testid="agent-response"]').length;
      var userCount = cur.querySelectorAll('[data-testid="user-input-step"]').length;
      if (respCount === 1 && userCount === 0) {
        if (scopes.indexOf(cur) === -1) scopes.push(cur);
      } else {
        break;
      }
      cur = cur.parentElement;
      depth += 1;
    }

    var selectors = [
      '[aria-label="Bad response"]',
      '[aria-label="Good response"]',
      'button[aria-label="Copy"]',
    ];

    for (var s = 0; s < scopes.length; s += 1) {
      var scope = scopes[s];
      for (var k = 0; k < selectors.length; k += 1) {
        var found = scope.querySelectorAll(selectors[k]);
        for (var m = 0; m < found.length; m += 1) {
          var btn = found[m];
          if (isInsidePowertools(btn) || isInsideBookmarkUi(btn)) continue;
          if (typeof btn.closest === 'function' && btn.closest('[data-testid="user-input-step"]')) continue;
          if (btn.parentElement) {
            return btn.parentElement;
          }
        }
      }
    }

    return null;
  }

  function findUserActionRow(userEl) {
    if (!userEl) return null;
    var direct = userEl.querySelector('[data-testid="user-message-actions"]');
    if (direct && !isInsidePowertools(direct)) return direct;

    var cur = userEl.parentElement;
    var depth = 0;
    while (cur && depth < 3) {
      if (cur === doc.body) break;
      var userCount = cur.querySelectorAll('[data-testid="user-input-step"]').length;
      if (userCount !== 1) break;
      var actions = cur.querySelector('[data-testid="user-message-actions"]');
      if (actions && !isInsidePowertools(actions)) return actions;
      cur = cur.parentElement;
      depth += 1;
    }
    return null;
  }

  function ensureInlineActionContainer(msgEl) {
    var existing = msgEl.querySelector('[data-agy-bm-inline-actions="1"]');
    if (existing) return existing;
    var box = el('div', {
      className: 'agy-bm-inline-actions',
      'data-agy-bm-inline-actions': '1',
    });
    msgEl.appendChild(box);
    return box;
  }

  function removeInlineFallback(msgEl) {
    if (!msgEl || typeof msgEl.querySelectorAll !== 'function') return;
    var fallbacks = msgEl.querySelectorAll('[data-agy-bm-inline-actions="1"]');
    for (var i = 0; i < fallbacks.length; i += 1) {
      fallbacks[i].remove();
    }
  }

  function removeAllMessageButtons() {
    if (!doc || typeof doc.querySelectorAll !== 'function') return;
    var btns = doc.querySelectorAll('[data-agy-bm-btn="1"], [data-agy-bm-artifact-btn="1"]');
    for (var b = 0; b < btns.length; b += 1) {
      btns[b].__agyBmMeta = null;
      btns[b].remove();
    }
    var inlines = doc.querySelectorAll('[data-agy-bm-inline-actions="1"]');
    for (var n = 0; n < inlines.length; n += 1) {
      inlines[n].remove();
    }
    var marked = doc.querySelectorAll('[data-agy-bm-role]');
    for (var m = 0; m < marked.length; m += 1) {
      marked[m].removeAttribute('data-agy-bm-role');
      marked[m].removeAttribute('data-agy-bm-id');
      marked[m].removeAttribute('data-agy-bm-anchor-key');
    }
    hideSelectionBar();
  }

  function removeButtonForMessage(msgEl, nativeContainer) {
    removeInlineFallback(msgEl);
    if (nativeContainer && typeof nativeContainer.querySelectorAll === 'function') {
      var btns = nativeContainer.querySelectorAll('[data-agy-bm-btn="1"]');
      for (var i = 0; i < btns.length; i += 1) {
        btns[i].__agyBmMeta = null;
        btns[i].remove();
      }
    }
    msgEl.removeAttribute('data-agy-bm-role');
    msgEl.removeAttribute('data-agy-bm-id');
    msgEl.removeAttribute('data-agy-bm-anchor-key');
  }

  function updateButtonVisual(btn, bookmark) {
    var saved = Boolean(bookmark);
    var color = saved ? safeColor(bookmark.color) : '';
    var title = saved ? bookmark.title || '' : '';
    var note = saved ? bookmark.note || '' : '';
    var bmId = saved ? bookmark.id || '' : '';
    var langKey = isZh() ? 'zh' : 'en';
    var sig = [saved ? '1' : '0', bmId, color, title, note, langKey].join('|');

    if (btn.dataset && btn.dataset.agyBmSig === sig) {
      return;
    }
    if (btn.dataset) {
      btn.dataset.agyBmSig = sig;
    }

    btn.setAttribute('data-agy-bm-saved', saved ? 'true' : 'false');
    if (saved) {
      btn.setAttribute('data-agy-bm-color', color);
      btn.setAttribute('data-agy-bm-id', bmId);
      btn.style.color = colorHex(color);
      btn.setAttribute('aria-label', t('编辑书签', 'Edit bookmark'));
      btn.setAttribute('title', (title || t('已收藏', 'Bookmarked')) + (note ? ' · ' + note : ''));
    } else {
      var isArtBtn = typeof btn.hasAttribute === 'function' && btn.hasAttribute('data-agy-bm-artifact-btn');
      var unsavedLabel = isArtBtn ? t('收藏此文档', 'Bookmark document') : t('收藏此消息', 'Bookmark message');
      btn.removeAttribute('data-agy-bm-color');
      btn.removeAttribute('data-agy-bm-id');
      btn.style.color = '';
      btn.setAttribute('aria-label', unsavedLabel);
      btn.setAttribute('title', unsavedLabel);
    }
    btn.textContent = '';
    btn.appendChild(createBookmarkSvg(saved, 16));
  }

  function syncMessageButtons() {
    if (!doc) return;
    if (state.settings && state.settings.enabled === false) {
      removeAllMessageButtons();
      return;
    }

    var conv = getActiveConversation();
    var messages = collectMessageNodes();

    for (var i = 0; i < messages.length; i += 1) {
      var item = messages[i];
      var msgEl = item.el;
      var role = item.role;
      var anchor = item.anchor;
      var nativeContainer = role === 'user' ? findUserActionRow(msgEl) : findAgentActionRow(msgEl);

      // 按角色开关控制是否挂载书签按钮
      var showForRole =
        role === 'user'
          ? state.settings.showOnUser !== false
          : state.settings.showOnAssistant !== false;

      if (!showForRole) {
        removeButtonForMessage(msgEl, nativeContainer);
        continue;
      }

      var bookmark = findBookmarkForAnchor(anchor, conv.conversationId);

      msgEl.setAttribute('data-agy-bm-role', role);
      if (bookmark) {
        msgEl.setAttribute('data-agy-bm-id', bookmark.id);
        if (bookmark.anchorKey) {
          msgEl.setAttribute('data-agy-bm-anchor-key', bookmark.anchorKey);
        }
      } else {
        msgEl.removeAttribute('data-agy-bm-id');
        msgEl.removeAttribute('data-agy-bm-anchor-key');
      }

      var container;
      if (nativeContainer) {
        // 原生操作栏就绪时，移除流式阶段残留的 fallback 容器，杜绝双书签按钮
        removeInlineFallback(msgEl);
        container = nativeContainer;
      } else {
        container = ensureInlineActionContainer(msgEl);
      }

      var btn = container.querySelector('[data-agy-bm-btn="1"]');
      if (!btn) {
        btn = el('button', {
          type: 'button',
          className: 'agy-bm-msg-btn',
          'data-agy-bm-btn': '1',
        });
        btn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          e.stopPropagation();
        });
        btn.addEventListener('click', handleMsgBookmarkClick);
        container.appendChild(btn);
      }

      btn.__agyBmMeta = {
        msgEl: msgEl,
        role: role,
        domIndex: item.domIndex,
      };
      updateButtonVisual(btn, bookmark);
    }

    syncArtifactAndSidePaneButtons();
  }

  /* -------------------- 侧边栏文档与产物卡片收藏 -------------------- */

  function formatTitleFromUri(uri) {
    if (!uri || typeof uri !== 'string') return '';
    try {
      var clean = decodeURIComponent(uri.split('?')[0].split('#')[0]);
      var base = clean.split('/').pop() || clean;
      return base.replace(/\.(md|markdown|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || base;
    } catch (_) {
      return uri.split('/').pop() || uri;
    }
  }

  function extractArtifactMetaFromElement(elNode) {
    if (!elNode) return { uri: '', title: '', excerpt: '' };
    var uri = '';
    var title = '';
    var excerpt = '';

    if (typeof elNode.getAttribute === 'function') {
      uri = elNode.getAttribute('data-uri') || elNode.getAttribute('href') || '';
    }
    if (!uri && typeof elNode.querySelector === 'function') {
      var uriChild = elNode.querySelector('[data-uri], a[href^="file://"]');
      if (uriChild) {
        uri = uriChild.getAttribute('data-uri') || uriChild.getAttribute('href') || '';
      }
    }

    var fiber = findReactFiber(elNode);
    var depth = 0;
    while (fiber && depth < 26 && (!uri || !title || !excerpt)) {
      var p = fiber.memoizedProps;
      if (p && typeof p === 'object') {
        var snap = p.artifactSnapshot && typeof p.artifactSnapshot === 'object' ? p.artifactSnapshot : null;
        var tab = p.tab && typeof p.tab === 'object' ? p.tab : null;
        var fileObj = p.file && typeof p.file === 'object' ? p.file : null;
        if (!uri) {
          var uriCandidates = [
            p.uri,
            p.fileUri,
            p.artifactAbsoluteUri,
            snap && snap.artifactAbsoluteUri,
            tab && (tab.uri || tab.fileUri),
            fileObj && fileObj.uri,
          ];
          for (var u = 0; u < uriCandidates.length; u += 1) {
            if (typeof uriCandidates[u] === 'string' && uriCandidates[u].trim()) {
              uri = uriCandidates[u].trim();
              break;
            }
          }
        }
        if (!title) {
          var titleCandidates = [
            snap && snap.artifactName,
            p.artifactName,
            tab && tab.title,
            typeof p.title === 'string' && p.title.length <= 120 ? p.title : '',
          ];
          for (var ti = 0; ti < titleCandidates.length; ti += 1) {
            if (typeof titleCandidates[ti] === 'string' && titleCandidates[ti].trim()) {
              title = titleCandidates[ti].trim();
              break;
            }
          }
        }
        if (!excerpt) {
          var exCandidates = [
            p.subtitle,
            typeof p.title === 'string' && p.title.length > 30 ? p.title : '',
          ];
          for (var ei = 0; ei < exCandidates.length; ei += 1) {
            if (typeof exCandidates[ei] === 'string' && exCandidates[ei].trim()) {
              excerpt = exCandidates[ei].trim().slice(0, 600);
              break;
            }
          }
        }
      }
      fiber = fiber.return;
      depth += 1;
    }

    if (!title && uri) {
      title = formatTitleFromUri(uri);
    }
    return { uri: uri, title: title, excerpt: excerpt };
  }

  function findArtifactBookmark(uri, title, conversationId) {
    var cleanUri = typeof uri === 'string' ? uri.trim() : '';
    var normTitle = normalizeFingerprint(title || '');
    for (var i = 0; i < state.bookmarks.length; i += 1) {
      var b = state.bookmarks[i];
      if (!b || b.kind === 'selection') continue;
      if (b.kind !== 'artifact' && b.role !== 'artifact') continue;
      if (conversationId && b.conversationId && b.conversationId !== conversationId) continue;
      if (cleanUri && b.uri && b.uri.trim() === cleanUri) return b;
      if (!cleanUri && normTitle && normalizeFingerprint(b.title || '') === normTitle) return b;
    }
    return null;
  }

  function findSidePaneScrollContainer(rootEl) {
    if (!rootEl) return null;
    var candidates = [rootEl];
    if (typeof rootEl.querySelectorAll === 'function') {
      var divs = rootEl.querySelectorAll('div');
      for (var i = 0; i < divs.length && i < 60; i += 1) {
        candidates.push(divs[i]);
      }
    }
    for (var c = 0; c < candidates.length; c += 1) {
      var node = candidates[c];
      if (!node || typeof node.scrollHeight !== 'number' || typeof node.clientHeight !== 'number') continue;
      if (node.scrollHeight > node.clientHeight + 20) {
        try {
          if (typeof win.getComputedStyle === 'function') {
            var st = win.getComputedStyle(node);
            if (st && /(auto|scroll)/.test(st.overflowY || '')) return node;
          } else {
            return node;
          }
        } catch (_) {
          return node;
        }
      }
    }
    return null;
  }

  function findSidePaneContainer() {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;
    var split = doc.querySelector('[data-testid="aux-pane-split"]');
    if (split && split.children && split.children.length >= 3) {
      var rightPane = split.children[2];
      if (rightPane) return rightPane;
    }
    return null;
  }

  function handleArtifactBookmarkClick(event) {
    event.preventDefault();
    event.stopPropagation();
    var btn = event.currentTarget;
    var meta = btn && btn.__agyBmMeta;
    if (!meta) return;

    var conv = getActiveConversation();
    var info = typeof meta.resolve === 'function' ? meta.resolve() : meta;
    if (!info || (!info.uri && !info.title)) return;

    var existing = findArtifactBookmark(info.uri, info.title, conv.conversationId);
    if (existing) {
      openEditPopover(btn, existing);
      return;
    }

    var excerpt = info.excerpt || info.title || formatTitleFromUri(info.uri);
    var payload = {
      conversationId: conv.conversationId || 'local',
      conversationTitle: conv.conversationTitle,
      kind: 'artifact',
      role: 'artifact',
      uri: info.uri || '',
      scrollTop: typeof info.scrollTop === 'number' && info.scrollTop >= 0 ? Math.round(info.scrollTop) : null,
      stepIndex: null,
      turnIndex: null,
      domIndex: 0,
      excerpt: excerpt.slice(0, 600),
      fingerprint: normalizeFingerprint(info.uri || excerpt),
      title: (info.title || formatTitleFromUri(info.uri) || t('文档书签', 'Document')).slice(0, 120),
      note: '',
      color: 'green',
    };

    upsertBookmark(payload).then(function (saved) {
      if (saved) {
        showToast(t('已收藏文档', 'Document bookmarked'));
        openEditPopover(btn, saved);
      }
    });
  }

  function mountArtifactButton(container, sourceKind, useSpanRole, resolveFn) {
    if (!container || isInsidePowertools(container)) return;
    var existingBtn = container.querySelector('[data-agy-bm-artifact-btn="1"][data-agy-bm-source="' + sourceKind + '"]');
    var info = resolveFn();
    if (!info || (!info.uri && !info.title)) {
      if (existingBtn) {
        existingBtn.__agyBmMeta = null;
        existingBtn.remove();
      }
      return;
    }

    var conv = getActiveConversation();
    var saved = findArtifactBookmark(info.uri, info.title, conv.conversationId);

    if (!existingBtn) {
      existingBtn = el(useSpanRole ? 'span' : 'button', {
        className: 'agy-bm-msg-btn agy-bm-artifact-btn' + (useSpanRole ? ' agy-bm-row-btn' : ''),
        'data-agy-bm-artifact-btn': '1',
        'data-agy-bm-source': sourceKind,
        type: useSpanRole ? null : 'button',
        role: useSpanRole ? 'button' : null,
        tabindex: useSpanRole ? '0' : null,
      });
      existingBtn.addEventListener('mousedown', function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      existingBtn.addEventListener('click', handleArtifactBookmarkClick);
      if (useSpanRole) {
        existingBtn.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            handleArtifactBookmarkClick(e);
          }
        });
      }
      if (sourceKind === 'side-pane' && container.firstChild) {
        container.insertBefore(existingBtn, container.firstChild);
      } else {
        container.appendChild(existingBtn);
      }
    }

    existingBtn.__agyBmMeta = { resolve: resolveFn };
    updateButtonVisual(existingBtn, saved);
  }

  function syncArtifactAndSidePaneButtons() {
    if (!doc || typeof doc.querySelectorAll !== 'function') return;
    if (state.settings && (state.settings.enabled === false || state.settings.showOnArtifact === false)) {
      var oldBtns = doc.querySelectorAll('[data-agy-bm-artifact-btn="1"]');
      for (var r = 0; r < oldBtns.length; r += 1) {
        oldBtns[r].__agyBmMeta = null;
        oldBtns[r].remove();
      }
      return;
    }

    // 1. 对话流中的产物卡片 [data-testid="artifact-card"]
    var cards = doc.querySelectorAll('[data-testid="artifact-card"]');
    for (var i = 0; i < cards.length; i += 1) {
      (function (cardEl) {
        if (isInsidePowertools(cardEl) || isInsideBookmarkUi(cardEl)) return;
        var host = cardEl.querySelector('[data-testid="artifact-card-header"]') || cardEl;
        mountArtifactButton(host, 'artifact-card', false, function () {
          var meta = extractArtifactMetaFromElement(cardEl);
          if (!meta.title) {
            var raw = (cardEl.textContent || '').trim().split(/\r?\n/)[0] || '';
            meta.title = raw.slice(0, 80);
          }
          if (!meta.excerpt) {
            meta.excerpt = extractExcerpt(cardEl);
          }
          return meta;
        });
      })(cards[i]);
    }

    // 2. 概览中的产物列表项 [data-testid="artifact-row"]（注意它自身是 <button>，用 span[role="button"] 防嵌套）
    var rows = doc.querySelectorAll('[data-testid="artifact-row"]');
    for (var j = 0; j < rows.length; j += 1) {
      (function (rowEl) {
        if (isInsidePowertools(rowEl) || isInsideBookmarkUi(rowEl)) return;
        var isBtnTag = (rowEl.tagName || '').toUpperCase() === 'BUTTON';
        mountArtifactButton(rowEl, 'artifact-row', isBtnTag, function () {
          var meta = extractArtifactMetaFromElement(rowEl);
          if (!meta.title) {
            meta.title = (rowEl.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
          }
          return meta;
        });
      })(rows[j]);
    }

    // 3. 右侧辅助栏（Aux Pane）打开的文档 / Artifact 视图
    var refreshBtn = doc.querySelector('[data-testid="artifact-refresh"]');
    var artifactView = doc.querySelector('[data-testid="artifact-view"]');
    if (refreshBtn && refreshBtn.parentElement) {
      mountArtifactButton(refreshBtn.parentElement, 'side-pane', false, function () {
        var meta = extractArtifactMetaFromElement(artifactView || refreshBtn.parentElement);
        if (!meta.title && refreshBtn.parentElement.parentElement) {
          var hdrText = (refreshBtn.parentElement.parentElement.textContent || '').replace(/\s+/g, ' ').trim();
          if (hdrText) meta.title = hdrText.slice(0, 80);
        }
        var contentEl = doc.querySelector('[data-testid="commentable-content"]') || artifactView;
        if (contentEl && !meta.excerpt) {
          meta.excerpt = extractExcerpt(contentEl);
        }
        var scroller = findSidePaneScrollContainer(artifactView || contentEl);
        meta.scrollTop = scroller ? Math.round(scroller.scrollTop || 0) : 0;
        return meta;
      });
    } else {
      // 通用兜底：若右侧栏打开了非 artifact 的文件/代码视图且 Fiber 中携带 uri
      var sidePane = findSidePaneContainer();
      if (sidePane) {
        var dragSpacer = sidePane.querySelector('[data-testid="side-panel-drag-spacer"]');
        var contentCandidate = sidePane.querySelector('[data-testid="commentable-content"], [data-testid="file-view"], [data-uri^="file://"]');
        var toolbarHost = (dragSpacer && dragSpacer.parentElement) || null;
        if (toolbarHost && contentCandidate) {
          mountArtifactButton(toolbarHost, 'side-pane', false, function () {
            var meta = extractArtifactMetaFromElement(contentCandidate);
            var scroller = findSidePaneScrollContainer(sidePane);
            meta.scrollTop = scroller ? Math.round(scroller.scrollTop || 0) : 0;
            if (!meta.excerpt) meta.excerpt = extractExcerpt(contentCandidate);
            return meta;
          });
        }
      }
    }
  }

  function handleMsgBookmarkClick(event) {
    event.preventDefault();
    event.stopPropagation();
    var btn = event.currentTarget;
    var meta = btn && btn.__agyBmMeta;
    if (!meta || !meta.msgEl) return;

    var conv = getActiveConversation();
    var anchor = extractMessageAnchor(meta.msgEl, meta.role, meta.domIndex);
    var existing = findBookmarkForAnchor(anchor, conv.conversationId);

    if (existing) {
      openEditPopover(btn, existing);
      return;
    }

    var payload = {
      conversationId: conv.conversationId || 'local',
      conversationTitle: conv.conversationTitle,
      role: anchor.role,
      stepIndex: anchor.stepIndex,
      turnIndex: anchor.turnIndex,
      domIndex: anchor.domIndex,
      excerpt: anchor.excerpt,
      fingerprint: anchor.fingerprint,
      fingerprintHash: anchor.fingerprintHash,
      title: defaultTitleFromExcerpt(anchor.excerpt, anchor.role),
      note: '',
      color: 'amber',
    };

    upsertBookmark(payload).then(function (saved) {
      if (saved) {
        showToast(t('已添加书签', 'Bookmark saved'));
        openEditPopover(btn, saved);
      }
    });
  }

  /* -------------------- 书签 CRUD 封装 -------------------- */

  function upsertBookmark(payload) {
    if (typeof global.__agyBookmarksHost === 'function') {
      return callHost('bookmarks.upsert', payload)
        .then(function (res) {
          var bm = (res && res.bookmark) || res;
          if (res && Array.isArray(res.bookmarks)) {
            state.bookmarks = res.bookmarks.slice();
          } else if (bm && bm.id) {
            mergeLocalBookmark(bm);
          }
          syncMessageButtons();
          renderDrawer();
          updateFabBadge();
          return bm;
        })
        .catch(function () {
          return localUpsertFallback(payload);
        });
    }
    return Promise.resolve(localUpsertFallback(payload));
  }

  function updateBookmark(id, patch) {
    if (typeof global.__agyBookmarksHost === 'function') {
      return callHost('bookmarks.update', Object.assign({ id: id }, patch))
        .then(function (res) {
          var bm = (res && res.bookmark) || res;
          if (res && Array.isArray(res.bookmarks)) {
            state.bookmarks = res.bookmarks.slice();
          } else if (bm && bm.id) {
            mergeLocalBookmark(bm);
          }
          syncMessageButtons();
          renderDrawer();
          updateFabBadge();
          return bm;
        })
        .catch(function () {
          return localUpdateFallback(id, patch);
        });
    }
    return Promise.resolve(localUpdateFallback(id, patch));
  }

  function removeBookmark(id) {
    if (typeof global.__agyBookmarksHost === 'function') {
      return callHost('bookmarks.remove', { id: id })
        .then(function (res) {
          if (res && Array.isArray(res.bookmarks)) {
            state.bookmarks = res.bookmarks.slice();
          } else {
            state.bookmarks = state.bookmarks.filter(function (b) {
              return b.id !== id;
            });
          }
          syncMessageButtons();
          renderDrawer();
          updateFabBadge();
          return true;
        })
        .catch(function () {
          return localRemoveFallback(id);
        });
    }
    return Promise.resolve(localRemoveFallback(id));
  }

  function mergeLocalBookmark(bm) {
    var idx = state.bookmarks.findIndex(function (x) {
      return x.id === bm.id;
    });
    if (idx >= 0) {
      state.bookmarks[idx] = bm;
    } else {
      state.bookmarks.unshift(bm);
    }
  }

  function localUpsertFallback(payload) {
    var now = new Date().toISOString();
    var bm = Object.assign(
      {
        id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        createdAt: now,
        updatedAt: now,
      },
      payload
    );
    mergeLocalBookmark(bm);
    syncMessageButtons();
    renderDrawer();
    updateFabBadge();
    return bm;
  }

  function localUpdateFallback(id, patch) {
    var idx = state.bookmarks.findIndex(function (x) {
      return x.id === id;
    });
    if (idx < 0) return null;
    state.bookmarks[idx] = Object.assign({}, state.bookmarks[idx], patch, {
      updatedAt: new Date().toISOString(),
    });
    syncMessageButtons();
    renderDrawer();
    updateFabBadge();
    return state.bookmarks[idx];
  }

  function localRemoveFallback(id) {
    state.bookmarks = state.bookmarks.filter(function (x) {
      return x.id !== id;
    });
    syncMessageButtons();
    renderDrawer();
    updateFabBadge();
    return true;
  }

  /* -------------------- 快速编辑 Popover -------------------- */

  function closePopover() {
    if (ui.popover) {
      ui.popover.remove();
      ui.popover = null;
    }
    state.editingBookmarkId = null;
  }

  function blurHostActiveInput() {
    try {
      var active = doc && doc.activeElement;
      if (active && typeof active.blur === 'function' && (!ui.popover || !ui.popover.contains(active))) {
        active.blur();
      }
      if (doc && typeof doc.querySelectorAll === 'function') {
        var composers = doc.querySelectorAll(
          '[aria-label="Message input"], [data-agy-original-aria-label="Message input"], [contenteditable="true"][role="textbox"]'
        );
        for (var i = 0; i < composers.length; i += 1) {
          if (typeof composers[i].blur === 'function') {
            composers[i].blur();
          }
        }
      }
      if (win && typeof win.getSelection === 'function') {
        var sel = win.getSelection();
        if (sel && typeof sel.removeAllRanges === 'function') {
          sel.removeAllRanges();
        }
      }
    } catch (_) {
      // 忽略受限环境异常
    }
  }

  function isolateInputEvents(container) {
    var isolatedTypes = ['keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionupdate', 'compositionend'];
    for (var i = 0; i < isolatedTypes.length; i += 1) {
      container.addEventListener(isolatedTypes[i], function (e) {
        e.stopPropagation();
      });
    }
  }

  function openEditPopover(anchorEl, bookmark) {
    closePopover();
    hideSelectionBar();
    if (!doc || !ui.root || !bookmark) return;

    // 先彻底释放宿主（尤其是底部 Lexical 聊天框）焦点与选区，避免 macOS 输入法候选框锚定在下方
    blurHostActiveInput();

    state.editingBookmarkId = bookmark.id;
    var selectedColor = safeColor(bookmark.color);

    var pop = el('div', {
      className: 'agy-bm-popover',
      'data-agy-bm-root': '1',
      role: 'dialog',
      'aria-label': t('编辑书签', 'Edit bookmark'),
    });
    isolateInputEvents(pop);

    var header = el('div', { className: 'agy-bm-pop-header' });
    header.appendChild(el('span', { className: 'agy-bm-pop-title' }, t('编辑书签', 'Edit Bookmark')));
    var closeBtn = el('button', { type: 'button', className: 'agy-bm-icon-btn', 'aria-label': t('关闭', 'Close') }, '×');
    closeBtn.addEventListener('click', closePopover);
    header.appendChild(closeBtn);
    pop.appendChild(header);

    var titleLabel = el('label', { className: 'agy-bm-label' }, t('标题', 'Title'));
    var titleInput = el('input', {
      type: 'text',
      className: 'agy-bm-input',
      maxlength: '120',
      placeholder: t('输入书签标题…', 'Bookmark title…'),
    });
    titleInput.value = bookmark.title || defaultTitleFromExcerpt(bookmark.excerpt, bookmark.role);
    pop.appendChild(titleLabel);
    pop.appendChild(titleInput);

    var noteLabel = el('label', { className: 'agy-bm-label' }, t('备注（可选）', 'Note (optional)'));
    var noteInput = el('textarea', {
      className: 'agy-bm-textarea',
      rows: '2',
      maxlength: '500',
      placeholder: t('记录思路、待办或结论…', 'Add notes or context…'),
    });
    noteInput.value = bookmark.note || '';
    pop.appendChild(noteLabel);
    pop.appendChild(noteInput);

    var colorLabel = el('label', { className: 'agy-bm-label' }, t('色标', 'Color tag'));
    var colorRow = el('div', { className: 'agy-bm-color-row' });
    var colorBtns = [];
    for (var i = 0; i < COLORS.length; i += 1) {
      (function (c) {
        var dot = el('button', {
          type: 'button',
          className: 'agy-bm-color-dot' + (selectedColor === c.id ? ' agy-bm-selected' : ''),
          'aria-label': isZh() ? c.zh : c.en,
          title: isZh() ? c.zh : c.en,
          style: { backgroundColor: c.hex },
        });
        dot.addEventListener('click', function () {
          selectedColor = c.id;
          for (var j = 0; j < colorBtns.length; j += 1) {
            colorBtns[j].classList.toggle('agy-bm-selected', colorBtns[j].dataset.color === selectedColor);
          }
        });
        dot.dataset.color = c.id;
        colorBtns.push(dot);
        colorRow.appendChild(dot);
      })(COLORS[i]);
    }
    pop.appendChild(colorLabel);
    pop.appendChild(colorRow);

    var actions = el('div', { className: 'agy-bm-pop-actions' });
    var removeBtn = el('button', { type: 'button', className: 'agy-bm-btn-danger' }, t('取消收藏', 'Remove'));
    removeBtn.addEventListener('click', function () {
      removeBookmark(bookmark.id).then(function () {
        closePopover();
        showToast(t('已取消收藏', 'Bookmark removed'));
      });
    });

    var saveBtn = el('button', { type: 'button', className: 'agy-bm-btn-primary' }, t('保存', 'Save'));
    function doSave() {
      var nextTitle = titleInput.value.trim() || defaultTitleFromExcerpt(bookmark.excerpt, bookmark.role);
      var nextNote = noteInput.value.trim();
      updateBookmark(bookmark.id, {
        title: nextTitle,
        note: nextNote,
        color: selectedColor,
      }).then(function () {
        closePopover();
        showToast(t('已保存更改', 'Bookmark updated'));
      });
    }
    saveBtn.addEventListener('click', doSave);

    titleInput.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        doSave();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePopover();
      }
    });

    noteInput.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        doSave();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePopover();
      }
    });

    actions.appendChild(removeBtn);
    actions.appendChild(saveBtn);
    pop.appendChild(actions);

    ui.root.appendChild(pop);
    ui.popover = pop;

    positionPopover(pop, anchorEl);
    void pop.offsetWidth;

    var focusPopoverInput = function () {
      if (disposed || ui.popover !== pop || !titleInput.isConnected) return;
      try {
        // 若用户未手动切到备注框，则聚焦标题框
        if (!doc.activeElement || !pop.contains(doc.activeElement)) {
          blurHostActiveInput();
          try {
            titleInput.focus({ preventScroll: true });
          } catch (_) {
            titleInput.focus();
          }
          if (typeof titleInput.select === 'function') {
            titleInput.select();
          }
        }
      } catch (_) {
        // 忽略测试环境无 focus/select 情况
      }
    };

    // 延迟至弹窗完成真实布局绘制后再聚焦，确保 macOS IME 候选框坐标精准锚定在弹窗标题框内
    if (typeof global.requestAnimationFrame === 'function') {
      global.requestAnimationFrame(function () {
        global.requestAnimationFrame(focusPopoverInput);
      });
    } else {
      scheduleTimeout(focusPopoverInput, 0);
    }
  }

  function positionPopover(pop, anchorEl) {
    var vw = win.innerWidth || 1200;
    var vh = win.innerHeight || 800;
    var popW = 292;
    var popH = 260;
    var left = Math.max(12, vw - popW - 24);
    var top = 80;

    if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      var rect = anchorEl.getBoundingClientRect();
      left = rect.left - popW + rect.width;
      if (left < 12) left = Math.min(vw - popW - 12, Math.max(12, rect.left));
      if (left + popW > vw - 12) left = Math.max(12, vw - popW - 12);
      top = rect.bottom + 8;
      if (top + popH > vh - 12) {
        top = Math.max(12, rect.top - popH - 8);
      }
    }

    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }

  /* -------------------- 悬浮胶囊与抽屉 -------------------- */

  function getFilteredBookmarks() {
    var conv = getActiveConversation();
    var q = state.searchQuery.trim().toLowerCase();
    var color = state.colorFilter;
    var currentOnly = state.activeTab === 'current';

    if (currentOnly && !conv.conversationId) {
      return [];
    }

    return state.bookmarks.filter(function (b) {
      if (currentOnly && b.conversationId !== conv.conversationId) {
        return false;
      }
      if (color && safeColor(b.color) !== color) {
        return false;
      }
      if (q) {
        var haystack = [b.title, b.note, b.quoteText, b.excerpt, b.uri, b.conversationTitle]
          .filter(Boolean)
          .join('\n')
          .toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function countCurrentConversationBookmarks() {
    var conv = getActiveConversation();
    if (!conv.conversationId) return 0;
    var count = 0;
    for (var i = 0; i < state.bookmarks.length; i += 1) {
      if (state.bookmarks[i].conversationId === conv.conversationId) count += 1;
    }
    return count;
  }

  function updateFabBadge() {
    if (!ui.fab || !ui.fabBadge) return;
    var count = countCurrentConversationBookmarks();
    ui.fabBadge.textContent = String(count);
    ui.fab.classList.toggle('agy-bm-fab-empty', count === 0);
  }

  function updateStaticTexts() {
    var shortcutLabel = (state.settings && state.settings.shortcut) || 'Alt+B';
    if (ui.fab) {
      ui.fab.setAttribute('title', t('打开书签抽屉 (' + shortcutLabel + ')', 'Open Bookmarks (' + shortcutLabel + ')'));
      ui.fab.setAttribute('aria-label', t('打开书签抽屉', 'Open Bookmarks'));
    }
    if (ui.drawer) {
      ui.drawer.setAttribute('aria-label', t('书签列表', 'Bookmarks'));
    }
    if (ui.drawerTitleText) {
      ui.drawerTitleText.textContent = t('对话书签', 'Bookmarks');
    }
    if (ui.exportBtn) {
      ui.exportBtn.textContent = t('导出 MD', 'Export MD');
      ui.exportBtn.setAttribute('title', t('导出 Markdown 到剪贴板', 'Copy Markdown export'));
    }
    if (ui.closeBtn) {
      ui.closeBtn.setAttribute('aria-label', t('关闭', 'Close'));
    }
    if (ui.searchInput) {
      ui.searchInput.setAttribute('placeholder', t('搜索标题、备注、摘要或会话…', 'Search title, note, excerpt, chat…'));
    }
    if (ui.colorFilterRow) {
      var dots = ui.colorFilterRow.querySelectorAll('.agy-bm-color-dot');
      for (var i = 0; i < dots.length; i += 1) {
        var cid = dots[i].dataset.color;
        for (var j = 0; j < COLORS.length; j += 1) {
          if (COLORS[j].id === cid) {
            var label = isZh() ? COLORS[j].zh : COLORS[j].en;
            dots[i].setAttribute('title', label);
            dots[i].setAttribute('aria-label', label);
            break;
          }
        }
      }
    }
  }

  function applySettings() {
    var disabled = state.settings && state.settings.enabled === false;
    if (disabled) {
      closePopover();
      closeDrawer();
      removeAllMessageButtons();
    }
    if (ui.fab) {
      var hidden =
        disabled ||
        state.settings.showFloatingButton === false ||
        state.settings.hideFloatingButton === true;
      ui.fab.style.display = hidden ? 'none' : '';
    }
    updateStaticTexts();
  }

  function openDrawer() {
    if (!ui.drawer || (state.settings && state.settings.enabled === false)) return;
    state.drawerOpen = true;
    ui.drawer.classList.add('agy-bm-open');
    if (ui.drawerBackdrop) ui.drawerBackdrop.classList.add('agy-bm-open');
    renderDrawer();
    refreshFromHost();
  }

  function closeDrawer() {
    state.drawerOpen = false;
    if (ui.drawer) ui.drawer.classList.remove('agy-bm-open');
    if (ui.drawerBackdrop) ui.drawerBackdrop.classList.remove('agy-bm-open');
  }

  function toggleDrawer() {
    if (state.drawerOpen) closeDrawer();
    else openDrawer();
  }

  function renderDrawer() {
    if (!ui.drawerList) return;
    var curCount = countCurrentConversationBookmarks();
    var allCount = state.bookmarks.length;

    if (ui.tabCurrent) {
      ui.tabCurrent.textContent = t('当前会话', 'This Chat') + ' (' + curCount + ')';
      ui.tabCurrent.classList.toggle('agy-bm-tab-active', state.activeTab === 'current');
    }
    if (ui.tabAll) {
      ui.tabAll.textContent = t('全部会话', 'All Chats') + ' (' + allCount + ')';
      ui.tabAll.classList.toggle('agy-bm-tab-active', state.activeTab === 'all');
    }

    var list = getFilteredBookmarks();
    ui.drawerList.textContent = '';

    if (list.length === 0) {
      var empty = el('div', { className: 'agy-bm-empty' });
      empty.appendChild(
        el(
          'div',
          { className: 'agy-bm-empty-title' },
          state.searchQuery || state.colorFilter
            ? t('没有匹配的书签', 'No matching bookmarks')
            : t('还没有收藏任何消息', 'No bookmarks yet')
        )
      );
      empty.appendChild(
        el(
          'div',
          { className: 'agy-bm-empty-desc' },
          t('点击任意消息旁的书签图标，即可收藏并快速跳回', 'Click the bookmark icon on any message to save and jump back anytime')
        )
      );
      ui.drawerList.appendChild(empty);
      return;
    }

    for (var i = 0; i < list.length; i += 1) {
      ui.drawerList.appendChild(buildDrawerCard(list[i]));
    }
  }

  function buildDrawerCard(bm) {
    var card = el('div', {
      className: 'agy-bm-card',
      'data-agy-bm-card-id': bm.id,
    });

    var bar = el('div', {
      className: 'agy-bm-card-bar',
      style: { backgroundColor: colorHex(bm.color) },
    });
    card.appendChild(bar);

    var body = el('div', { className: 'agy-bm-card-body' });

    var meta = el('div', { className: 'agy-bm-card-meta' });
    var roleCls =
      bm.role === 'user'
        ? 'agy-bm-role-user'
        : (bm.role === 'artifact' ? 'agy-bm-role-artifact' : 'agy-bm-role-ai');
    var roleText =
      bm.role === 'user'
        ? t('我', 'Me')
        : (bm.role === 'artifact' ? t('文档', 'Doc') : 'AI');
    var roleBadge = el(
      'span',
      {
        className: 'agy-bm-role-badge ' + roleCls,
      },
      roleText
    );
    meta.appendChild(roleBadge);

    if (bm.kind === 'selection') {
      meta.appendChild(el('span', { className: 'agy-bm-kind-badge' }, t('划词', 'Snippet')));
    }

    if (state.activeTab === 'all' && bm.conversationTitle) {
      meta.appendChild(el('span', { className: 'agy-bm-conv-name' }, bm.conversationTitle));
    }

    meta.appendChild(el('span', { className: 'agy-bm-time' }, formatTime(bm.updatedAt || bm.createdAt)));
    body.appendChild(meta);

    var titleEl = el('div', { className: 'agy-bm-card-title' }, bm.title || defaultTitleFromExcerpt(bm.excerpt, bm.role));
    body.appendChild(titleEl);

    if (bm.note) {
      body.appendChild(el('div', { className: 'agy-bm-card-note' }, bm.note));
    }

    if (bm.excerpt) {
      body.appendChild(el('div', { className: 'agy-bm-card-excerpt' }, bm.excerpt));
    }

    body.addEventListener('click', function () {
      jumpToBookmark(bm).then(function (res) {
        if (res && (res.jumped || res.pending)) {
          closeDrawer();
        } else {
          showToast(t('未在当前页面找到对应消息', 'Target message not found on page'));
        }
      });
    });

    var actions = el('div', { className: 'agy-bm-card-actions' });

    var editBtn = el('button', {
      type: 'button',
      className: 'agy-bm-mini-btn',
      title: t('编辑', 'Edit'),
      'aria-label': t('编辑', 'Edit'),
    });
    editBtn.appendChild(createSmallSvg(['M12 20h9', 'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z'], 13));
    editBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openEditPopover(editBtn, bm);
    });

    var quoteBtn = el('button', {
      type: 'button',
      className: 'agy-bm-mini-btn',
      title: t('引用到输入框', 'Insert quote'),
      'aria-label': t('引用到输入框', 'Insert quote'),
    });
    quoteBtn.appendChild(
      createSmallSvg(
        [
          'M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z',
          'M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z',
        ],
        13
      )
    );
    quoteBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      insertQuote(formatQuoteText(bm));
    });

    var copyBtn = el('button', {
      type: 'button',
      className: 'agy-bm-mini-btn',
      title: t('复制 Markdown', 'Copy Markdown'),
      'aria-label': t('复制 Markdown', 'Copy Markdown'),
    });
    copyBtn.appendChild(createSmallSvg(['M8 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2', 'M16 4h2a2 2 0 0 1 2 2v6', 'M8 2h8v4H8z'], 13));
    copyBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      copyToClipboard(formatQuoteText(bm)).then(function () {
        showToast(t('已复制 Markdown', 'Markdown copied'));
      });
    });

    var delBtn = el('button', {
      type: 'button',
      className: 'agy-bm-mini-btn agy-bm-mini-danger',
      title: t('删除', 'Delete'),
      'aria-label': t('删除', 'Delete'),
    });
    delBtn.appendChild(createSmallSvg(['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6'], 13));
    delBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      removeBookmark(bm.id).then(function () {
        showToast(t('已删除书签', 'Bookmark deleted'));
      });
    });

    actions.appendChild(editBtn);
    actions.appendChild(quoteBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(delBtn);

    card.appendChild(body);
    card.appendChild(actions);
    return card;
  }

  /* -------------------- 三级精准跳转与跨会话导航 -------------------- */

  function findReactContextByPredicate(predicate) {
    if (!doc) return null;
    var roots = [];
    var sample =
      doc.querySelector('[data-testid="agent-response"]') ||
      doc.querySelector('[data-testid="user-input-step"]') ||
      doc.querySelector('[data-testid="conversation-view"]') ||
      doc.querySelector('[data-testid="aux-pane-split"]') ||
      doc.querySelector('main') ||
      doc.querySelector('#root');
    if (sample) roots.push(sample);
    if (doc.body && doc.body.firstElementChild) roots.push(doc.body.firstElementChild);

    var visited = new Set();
    for (var r = 0; r < roots.length; r += 1) {
      var fiber = findReactFiber(roots[r]);
      if (!fiber) continue;

      // 先沿 return 溯源到真正的顶层 Fiber 根
      var topFiber = fiber;
      var upSteps = 0;
      while (topFiber && upSteps < 200) {
        var val = topFiber.memoizedProps && topFiber.memoizedProps.value;
        if (val && predicate(val)) return val;
        if (!topFiber.return) break;
        topFiber = topFiber.return;
        upSteps += 1;
      }

      // 从 topFiber 向下 BFS 遍历，上限 2500 个节点
      var queue = [topFiber];
      var scanned = 0;
      while (queue.length > 0 && scanned < 2500) {
        var cur = queue.shift();
        if (!cur || visited.has(cur)) continue;
        visited.add(cur);
        scanned += 1;
        var v = cur.memoizedProps && cur.memoizedProps.value;
        if (v && predicate(v)) return v;
        if (cur.child) queue.push(cur.child);
        if (cur.sibling) queue.push(cur.sibling);
      }
    }
    return null;
  }

  var activeJumpToken = 0;
  var activeScrollLockCleanup = null;

  function cancelActiveScrollLock() {
    if (typeof activeScrollLockCleanup === 'function') {
      var fn = activeScrollLockCleanup;
      activeScrollLockCleanup = null;
      try {
        fn();
      } catch (_) {
        // 忽略清理异常
      }
    }
  }

  function findConversationInternals() {
    if (!doc) return { stopAutoScroll: null, pagination: null };
    var sample =
      doc.querySelector('[data-testid="agent-response"]') ||
      doc.querySelector('[data-testid="user-input-step"]') ||
      doc.querySelector('[data-testid="autoscroll-viewport"]');
    if (!sample) return { stopAutoScroll: null, pagination: null };
    var fiber = findReactFiber(sample);
    var stopAutoScroll = null;
    var pagination = null;
    var depth = 0;
    while (fiber && depth < 60 && (!stopAutoScroll || !pagination)) {
      var props = fiber.memoizedProps;
      if (props && typeof props === 'object') {
        if (!stopAutoScroll && typeof props.stopAutoScroll === 'function') {
          stopAutoScroll = props.stopAutoScroll;
        }
        if (!pagination && props.paginationRef && props.paginationRef.current && typeof props.paginationRef.current.navigateTo === 'function') {
          pagination = props.paginationRef.current;
        }
      }
      fiber = fiber.return;
      depth += 1;
    }
    return { stopAutoScroll: stopAutoScroll, pagination: pagination };
  }

  function stopNativeAutoScroll() {
    try {
      var internals = findConversationInternals();
      if (internals.stopAutoScroll) {
        internals.stopAutoScroll();
      }
    } catch (_) {
      // 忽略异常
    }
  }

  function findScrollViewport(targetEl) {
    if (doc && typeof doc.querySelector === 'function') {
      var known = doc.querySelector('[data-testid="autoscroll-viewport"]');
      if (known) return known;
    }
    for (var p = targetEl && targetEl.parentElement; p; p = p.parentElement) {
      try {
        if (typeof win.getComputedStyle === 'function') {
          var st = win.getComputedStyle(p);
          if (st && /(auto|scroll)/.test(st.overflowY || '') && p.scrollHeight > p.clientHeight + 20) {
            return p;
          }
        }
      } catch (_) {
        // 忽略
      }
    }
    return null;
  }

  function tryVirtualListJump(bookmark) {
    stopNativeAutoScroll();
    var nav = findReactContextByPredicate(function (v) {
      return typeof v.jumpTo === 'function' && Array.isArray(v.turns);
    });
    var jumped = false;

    if (nav) {
      var targetIdx = -1;
      if (bookmark.stepIndex != null) {
        targetIdx = findTurnIndexForStep(nav.turns, bookmark.stepIndex);
      }
      if (
        targetIdx < 0 &&
        typeof bookmark.turnIndex === 'number' &&
        bookmark.turnIndex >= 0 &&
        bookmark.turnIndex < nav.turns.length
      ) {
        targetIdx = bookmark.turnIndex;
      }

      if (targetIdx >= 0) {
        try {
          nav.jumpTo(targetIdx);
          jumped = true;
        } catch (_) {
          jumped = false;
        }
      }
    }

    if (!jumped && bookmark.stepIndex != null) {
      try {
        var internals = findConversationInternals();
        if (internals.pagination && typeof internals.pagination.navigateTo === 'function') {
          internals.pagination.navigateTo(bookmark.stepIndex);
          jumped = true;
        }
      } catch (_) {
        // 忽略
      }
    }

    return jumped;
  }

  function locateMessageInDom(bookmark, options) {
    var allowDomIndexFallback = !options || options.allowDomIndexFallback !== false;
    var nodes = collectMessageNodes();
    var targetRole = bookmark.role || '';
    var roleFiltered = targetRole
      ? nodes.filter(function (n) {
          return n.role === targetRole;
        })
      : nodes;
    var pool = roleFiltered.length > 0 ? roleFiltered : nodes;

    // 1. stepIndex 精确匹配
    if (bookmark.stepIndex != null) {
      for (var i = 0; i < pool.length; i += 1) {
        if (pool[i].anchor.stepIndex === bookmark.stepIndex) {
          return { el: pool[i].el, strategy: 'stepIndex' };
        }
      }
    }

    // 2. role + 严格 fingerprint 匹配
    var targetFp = normalizeFingerprint(bookmark.fingerprint || bookmark.excerpt || '');
    if (targetFp) {
      for (var j = 0; j < pool.length; j += 1) {
        var fp = pool[j].anchor.fingerprint;
        if (!fp) continue;
        if (isStrongFingerprintMatch(fp, targetFp)) {
          return { el: pool[j].el, strategy: 'fingerprint' };
        }
        if (bookmark.fingerprintHash && pool[j].anchor.fingerprintHash === bookmark.fingerprintHash) {
          return { el: pool[j].el, strategy: 'fingerprint' };
        }
      }
    }

    // 3. turnIndex 精确匹配（仅当该轮在同 role 下唯一命中）
    if (bookmark.turnIndex != null) {
      var turnMatches = [];
      for (var tIdx = 0; tIdx < pool.length; tIdx += 1) {
        if (pool[tIdx].anchor.turnIndex === bookmark.turnIndex) {
          turnMatches.push(pool[tIdx]);
        }
      }
      if (turnMatches.length === 1) {
        return { el: turnMatches[0].el, strategy: 'turnIndex' };
      }
    }

    // 4. domIndex 兜底：仅用于既无 stepIndex 也无有效 fingerprint 的历史旧书签，且禁止盲目 clamp 到无关消息
    if (
      allowDomIndexFallback &&
      bookmark.stepIndex == null &&
      !targetFp &&
      typeof bookmark.domIndex === 'number' &&
      bookmark.domIndex >= 0 &&
      pool.length > 0
    ) {
      for (var d = 0; d < pool.length; d += 1) {
        if (pool[d].domIndex === bookmark.domIndex) {
          return { el: pool[d].el, strategy: 'domIndex' };
        }
      }
    }

    return null;
  }

  function applyHighlightPulse(targetEl) {
    if (!targetEl || !targetEl.classList) return;
    targetEl.classList.remove('agy-bm-highlight');
    void targetEl.offsetWidth;
    targetEl.classList.add('agy-bm-highlight');
    scheduleTimeout(function () {
      if (targetEl.classList) targetEl.classList.remove('agy-bm-highlight');
    }, HIGHLIGHT_MS);
  }

  function alignElementInViewport(targetEl, viewport) {
    if (!targetEl) return { aligned: false, drift: 0 };
    if (
      viewport &&
      typeof viewport.getBoundingClientRect === 'function' &&
      typeof targetEl.getBoundingClientRect === 'function' &&
      typeof viewport.scrollTop === 'number'
    ) {
      var vpRect = viewport.getBoundingClientRect();
      var elRect = targetEl.getBoundingClientRect();
      if (vpRect && elRect && vpRect.height > 0) {
        // 对齐到视口中上部舒适位置（留出顶部安全距，减少误触顶部历史加载哨兵）
        var desiredOffset = Math.max(72, Math.min(160, Math.round(vpRect.height * 0.24)));
        var drift = elRect.top - (vpRect.top + desiredOffset);
        if (Math.abs(drift) > 4) {
          var maxScroll = Math.max(0, (viewport.scrollHeight || 0) - (viewport.clientHeight || vpRect.height));
          var nextTop = Math.max(0, Math.min(maxScroll > 0 ? maxScroll : Infinity, viewport.scrollTop + drift));
          viewport.scrollTop = nextTop;
        }
        return { aligned: true, drift: drift };
      }
    }
    if (typeof targetEl.scrollIntoView === 'function') {
      try {
        targetEl.scrollIntoView({ behavior: 'auto', block: 'center' });
      } catch (_) {
        targetEl.scrollIntoView();
      }
    }
    return { aligned: true, drift: 0 };
  }

  /**
   * 抗历史加载漂移稳定锁：
   * Antigravity 的 autoscroll-viewport 禁用了 overflow-anchor，历史切片加载与异步高度展开
   * 会把目标元素反复顶偏。此处在最多 1800ms 内追踪目标并在漂移 > 16px 时静默锁回；
   * 只要用户主动滚轮/触摸/按键，立刻释放控制权，绝不抢手。
   */
  function lockScrollToTarget(bookmark, initialEl, token) {
    cancelActiveScrollLock();
    var targetEl = initialEl;
    var viewport = findScrollViewport(targetEl);

    stopNativeAutoScroll();
    alignElementInViewport(targetEl, viewport);
    applyHighlightPulse(targetEl);

    if (!viewport || typeof viewport.getBoundingClientRect !== 'function' || typeof targetEl.getBoundingClientRect !== 'function') {
      return;
    }

    var lockStart = Date.now();
    var lastCorrectionAt = lockStart;
    var MAX_LOCK_MS = 2800;
    var QUIET_RELEASE_MS = 650;
    var DRIFT_THRESHOLD_PX = 16;
    var rafId = null;
    var fallbackTimer = null;
    var released = false;
    var userEvents = ['wheel', 'pointerdown', 'touchstart'];

    function releaseLock() {
      if (released) return;
      released = true;
      if (activeScrollLockCleanup === releaseLock) {
        activeScrollLockCleanup = null;
      }
      if (rafId !== null && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      for (var i = 0; i < userEvents.length; i += 1) {
        try {
          viewport.removeEventListener(userEvents[i], onUserInteract, { passive: true });
        } catch (_) {}
      }
      if (win && typeof win.removeEventListener === 'function') {
        try {
          win.removeEventListener('keydown', onUserKeyDown, true);
        } catch (_) {}
      }
    }

    function onUserInteract() {
      releaseLock();
    }

    function onUserKeyDown(e) {
      var key = e && e.key;
      if (
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'PageUp' ||
        key === 'PageDown' ||
        key === 'Home' ||
        key === 'End' ||
        key === ' '
      ) {
        releaseLock();
      }
    }

    for (var u = 0; u < userEvents.length; u += 1) {
      try {
        viewport.addEventListener(userEvents[u], onUserInteract, { passive: true });
      } catch (_) {}
    }
    if (win && typeof win.addEventListener === 'function') {
      try {
        win.addEventListener('keydown', onUserKeyDown, true);
      } catch (_) {}
    }

    activeScrollLockCleanup = releaseLock;

    function tick() {
      if (released || disposed || token !== activeJumpToken) {
        releaseLock();
        return;
      }
      var now = Date.now();
      if (now - lockStart >= MAX_LOCK_MS || now - lastCorrectionAt >= QUIET_RELEASE_MS) {
        releaseLock();
        return;
      }

      // 若 React 替换了节点，重新抓回目标元素
      if (!targetEl || !targetEl.isConnected) {
        var reFound = locateMessageInDom(bookmark, { allowDomIndexFallback: false });
        if (reFound && reFound.el) {
          targetEl = reFound.el;
          viewport = findScrollViewport(targetEl) || viewport;
          applyHighlightPulse(targetEl);
        } else {
          scheduleNextTick();
          return;
        }
      }

      var vpRect = viewport.getBoundingClientRect();
      var elRect = targetEl.getBoundingClientRect();
      if (vpRect && elRect && vpRect.height > 0) {
        var desiredOffset = Math.max(72, Math.min(160, Math.round(vpRect.height * 0.24)));
        var drift = elRect.top - (vpRect.top + desiredOffset);
        if (Math.abs(drift) > DRIFT_THRESHOLD_PX) {
          stopNativeAutoScroll();
          var maxScroll = Math.max(0, (viewport.scrollHeight || 0) - (viewport.clientHeight || vpRect.height));
          viewport.scrollTop = Math.max(0, Math.min(maxScroll > 0 ? maxScroll : Infinity, viewport.scrollTop + drift));
          lastCorrectionAt = now;
        }
      }

      scheduleNextTick();
    }

    function scheduleNextTick() {
      if (released || disposed) return;
      if (typeof global.requestAnimationFrame === 'function') {
        rafId = global.requestAnimationFrame(tick);
      } else {
        fallbackTimer = setTimeout(tick, 40);
      }
    }

    scheduleNextTick();
  }

  function highlightElement(targetEl) {
    if (!targetEl) return;
    var viewport = findScrollViewport(targetEl);
    alignElementInViewport(targetEl, viewport);
    applyHighlightPulse(targetEl);
  }

  function waitForBookmarkInDom(bookmark, token, maxWaitMs) {
    var deadline = Date.now() + (maxWaitMs || 5500);
    return new Promise(function (resolve) {
      function attempt() {
        if (disposed || token !== activeJumpToken) {
          resolve(null);
          return;
        }
        var found = locateMessageInDom(bookmark, { allowDomIndexFallback: false });
        if (found && found.el) {
          resolve(found);
          return;
        }
        if (Date.now() >= deadline) {
          resolve(null);
          return;
        }
        scheduleTimeout(attempt, 120);
      }
      scheduleTimeout(attempt, 100);
    });
  }

  function navigateToConversation(conversationId) {
    var targetPath = '/c/' + encodeURIComponent(conversationId);

    // 1. 尝试 React Router Context
    var router = findReactContextByPredicate(function (v) {
      return typeof v.navigate === 'function';
    });
    if (router) {
      try {
        router.navigate(targetPath);
        return 'router';
      } catch (_) {
        // 继续降级
      }
    }

    // 2. 尝试点击左侧栏对应链接
    if (doc && typeof doc.querySelectorAll === 'function') {
      var links = doc.querySelectorAll('a[href*="/c/"]');
      for (var i = 0; i < links.length; i += 1) {
        var href = links[i].getAttribute('href') || '';
        if (href.indexOf('/c/' + conversationId) !== -1) {
          links[i].click();
          return 'sidebar';
        }
      }
    }

    // 3. history.pushState + popstate 兜底
    if (global.history && typeof global.history.pushState === 'function') {
      global.history.pushState({}, '', targetPath);
      if (typeof global.dispatchEvent === 'function' && typeof global.PopStateEvent === 'function') {
        global.dispatchEvent(new global.PopStateEvent('popstate'));
      }
      return 'history';
    }

    return 'none';
  }

  function findStepHandlerOpenFile() {
    var ctx = findReactContextByPredicate(function (v) {
      return Boolean(v && v.stepHandler && typeof v.stepHandler.openFile === 'function');
    });
    if (ctx && ctx.stepHandler && typeof ctx.stepHandler.openFile === 'function') {
      return function (uri) {
        return ctx.stepHandler.openFile(uri);
      };
    }
    var card = doc && doc.querySelector('[data-testid="artifact-card"]');
    if (card) {
      var fiber = findReactFiber(card);
      var depth = 0;
      while (fiber && depth < 12) {
        var p = fiber.memoizedProps;
        if (p && typeof p.openFileInStepHandler === 'function') {
          return function (uri) {
            return p.openFileInStepHandler(uri);
          };
        }
        fiber = fiber.return;
        depth += 1;
      }
    }
    return null;
  }

  function findQuoteElementInContainer(container, quoteText) {
    if (!container || !quoteText) return null;
    var target = normalizeFingerprint(quoteText);
    if (!target || target.length < 2) return null;
    var shortNeedle = target.slice(0, Math.min(48, target.length));
    if (typeof container.querySelectorAll !== 'function') return null;

    var blocks = container.querySelectorAll('p, li, pre, blockquote, td, th, h1, h2, h3, h4, h5, h6, div');
    var best = null;
    var bestLen = Infinity;
    for (var i = 0; i < blocks.length; i += 1) {
      var node = blocks[i];
      if (!node || isInsideBookmarkUi(node) || isInsidePowertools(node)) continue;
      var txt = normalizeFingerprint(node.textContent || '');
      if (!txt) continue;
      if (txt.indexOf(target) !== -1 || (shortNeedle.length >= 10 && txt.indexOf(shortNeedle) !== -1)) {
        if (txt.length < bestLen) {
          best = node;
          bestLen = txt.length;
        }
      }
    }
    return best;
  }

  function locateAndHighlightInSidePane(bookmark, token) {
    var deadline = Date.now() + 3000;
    return new Promise(function (resolve) {
      function attempt() {
        if (disposed || token !== activeJumpToken) {
          resolve({ ok: false, jumped: false, reason: 'cancelled' });
          return;
        }
        var content =
          (doc && doc.querySelector('[data-testid="commentable-content"]')) ||
          (doc && doc.querySelector('[data-testid="artifact-view"]')) ||
          findSidePaneContainer();
        if (content) {
          var meta = extractArtifactMetaFromElement(content);
          var uriMatches = !bookmark.uri || !meta.uri || meta.uri === bookmark.uri;
          if (uriMatches) {
            if (bookmark.quoteText) {
              var quoteEl = findQuoteElementInContainer(content, bookmark.quoteText);
              if (quoteEl) {
                var qScroller = findSidePaneScrollContainer(doc.querySelector('[data-testid="artifact-view"]') || content);
                alignElementInViewport(quoteEl, qScroller);
                applyHighlightPulse(quoteEl);
                resolve({ ok: true, jumped: true, strategy: 'artifact+quote' });
                return;
              }
            }
            var scroller = findSidePaneScrollContainer(doc.querySelector('[data-testid="artifact-view"]') || content);
            if (scroller && typeof bookmark.scrollTop === 'number' && bookmark.scrollTop > 0) {
              scroller.scrollTop = bookmark.scrollTop;
            }
            applyHighlightPulse(content);
            resolve({ ok: true, jumped: true, strategy: 'artifact' });
            return;
          }
        }
        if (Date.now() >= deadline) {
          resolve({ ok: true, jumped: true, strategy: 'artifact-opened' });
          return;
        }
        scheduleTimeout(attempt, 120);
      }
      scheduleTimeout(attempt, 80);
    });
  }

  function openArtifactInAuxPane(bookmark, token) {
    var uri = typeof bookmark.uri === 'string' ? bookmark.uri.trim() : '';
    var opened = false;

    if (uri) {
      var openFile = findStepHandlerOpenFile();
      if (openFile) {
        try {
          openFile(uri);
          opened = true;
        } catch (_) {
          opened = false;
        }
      }
    }

    // 兜底：若页面上有匹配 URI 或标题的产物卡片 / 列表项，模拟点击打开
    if (!opened && doc && typeof doc.querySelectorAll === 'function') {
      var clickTargets = doc.querySelectorAll('[data-testid="artifact-card"], [data-testid="artifact-row"]');
      for (var i = 0; i < clickTargets.length; i += 1) {
        var elNode = clickTargets[i];
        var meta = extractArtifactMetaFromElement(elNode);
        if (
          (uri && meta.uri === uri) ||
          (!uri && bookmark.title && normalizeFingerprint(meta.title || elNode.textContent || '') === normalizeFingerprint(bookmark.title))
        ) {
          try {
            elNode.click();
            opened = true;
            break;
          } catch (_) {
            // 继续
          }
        }
      }
    }

    if (!opened) {
      // 如果右侧栏当前就已经打开了目标文档，直接定位
      var currentView = doc && (doc.querySelector('[data-testid="artifact-view"]') || doc.querySelector('[data-testid="commentable-content"]'));
      if (currentView) {
        var curMeta = extractArtifactMetaFromElement(currentView);
        if (!uri || !curMeta.uri || curMeta.uri === uri) {
          return locateAndHighlightInSidePane(bookmark, token);
        }
      }
      return Promise.resolve({ ok: false, jumped: false, reason: 'artifact_open_failed' });
    }

    return locateAndHighlightInSidePane(bookmark, token);
  }

  function jumpToBookmark(bookmark) {
    if (!bookmark) return Promise.resolve({ ok: false, jumped: false, reason: 'invalid_bookmark' });
    var activeConv = getActiveConversation();

    // 侧边栏文档书签或文档内划词书签：直接调原生 openFile 在右侧栏打开（无需强制切会话）
    var isArtifactTarget =
      bookmark.kind === 'artifact' ||
      bookmark.role === 'artifact' ||
      (bookmark.kind === 'selection' && Boolean(bookmark.uri));
    if (isArtifactTarget) {
      activeJumpToken += 1;
      var artToken = activeJumpToken;
      cancelActiveScrollLock();
      return openArtifactInAuxPane(bookmark, artToken);
    }

    // 跨会话跳转（允许从首页 '/' 或其他会话发起）
    if (
      bookmark.conversationId &&
      bookmark.conversationId !== 'local' &&
      bookmark.conversationId !== activeConv.conversationId
    ) {
      cancelActiveScrollLock();
      state.pendingJump = {
        bookmark: bookmark,
        expiresAt: Date.now() + PENDING_JUMP_TTL_MS,
      };
      var navMethod = navigateToConversation(bookmark.conversationId);
      showToast(t('正在切换到目标会话…', 'Switching conversation…'));
      schedulePendingJumpPoll();
      return Promise.resolve({
        ok: true,
        jumped: false,
        pending: true,
        strategy: 'cross_conversation:' + navMethod,
      });
    }

    activeJumpToken += 1;
    var token = activeJumpToken;
    cancelActiveScrollLock();
    stopNativeAutoScroll();

    var focusResolvedTarget = function (elNode, baseStrategy) {
      var finalEl = elNode;
      var suffix = '';
      if (bookmark.kind === 'selection' && bookmark.quoteText) {
        var quoteBlock = findQuoteElementInContainer(elNode, bookmark.quoteText);
        if (quoteBlock) {
          finalEl = quoteBlock;
          suffix = '+quote';
        }
      }
      lockScrollToTarget(bookmark, finalEl, token);
      return {
        ok: true,
        jumped: true,
        strategy: baseStrategy + suffix,
      };
    };

    // 优先检查目标是否已在当前 DOM 中（不盲目触发加载）
    var immediate = locateMessageInDom(bookmark, { allowDomIndexFallback: false });
    if (immediate && immediate.el) {
      return Promise.resolve(focusResolvedTarget(immediate.el, immediate.strategy));
    }

    // 目标不在当前 DOM：调用原生分片导航加载历史并异步等待命中
    var usedVirtual = tryVirtualListJump(bookmark);
    if (usedVirtual) {
      showToast(t('正在加载历史消息并锁定位置…', 'Loading history and locking position…'));
      return waitForBookmarkInDom(bookmark, token, 5500).then(function (loaded) {
        if (disposed || token !== activeJumpToken) {
          return { ok: false, jumped: false, reason: 'cancelled' };
        }
        if (loaded && loaded.el) {
          return focusResolvedTarget(loaded.el, 'nav+' + loaded.strategy);
        }
        return { ok: false, jumped: false, reason: 'not_found' };
      });
    }

    // 极老无 stepIndex 且无指纹书签才允许 domIndex 精确匹配
    var fallback = locateMessageInDom(bookmark, { allowDomIndexFallback: true });
    if (fallback && fallback.el) {
      return Promise.resolve(focusResolvedTarget(fallback.el, fallback.strategy));
    }

    return Promise.resolve({ ok: false, jumped: false, reason: 'not_found' });
  }

  function schedulePendingJumpPoll() {
    if (!state.pendingJump || disposed) return;
    scheduleTimeout(function () {
      if (!state.pendingJump || disposed) return;
      checkPendingJump();
      if (state.pendingJump) {
        schedulePendingJumpPoll();
      }
    }, 250);
  }

  function checkPendingJump() {
    if (!state.pendingJump || state.pendingJumpBusy) return;
    if (Date.now() > state.pendingJump.expiresAt) {
      state.pendingJump = null;
      return;
    }
    var conv = getActiveConversation();
    if (conv.conversationId !== state.pendingJump.bookmark.conversationId) return;

    var nodes = collectMessageNodes();
    if (nodes.length === 0) return;

    var target = state.pendingJump.bookmark;
    state.pendingJumpBusy = true;
    jumpToBookmark(target).then(
      function (res) {
        state.pendingJumpBusy = false;
        // 仅在真正定位命中后才清空 pendingJump；未命中时保留以便后续流式/虚拟列表加载重试直至 TTL 超时
        if (res && res.jumped) {
          state.pendingJump = null;
        }
      },
      function () {
        state.pendingJumpBusy = false;
      }
    );
  }

  /* -------------------- 引用插入输入框（Lexical 安全） -------------------- */

  function collapseSelectionToEnd(elNode) {
    try {
      if (typeof win.getSelection !== 'function' || !doc || typeof doc.createRange !== 'function') return;
      var sel = win.getSelection();
      if (!sel) return;
      var range = doc.createRange();
      range.selectNodeContents(elNode);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (_) {
      // 忽略测试或受限环境异常
    }
  }

  function tryPasteInsert(input, text) {
    try {
      if (typeof global.ClipboardEvent !== 'function' || typeof global.DataTransfer !== 'function') {
        return false;
      }
      var dt = new global.DataTransfer();
      dt.setData('text/plain', text);
      var ev = new global.ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      });
      input.dispatchEvent(ev);
      return Boolean(ev.defaultPrevented);
    } catch (_) {
      return false;
    }
  }

  function insertQuote(text) {
    var quote = String(text || '');
    if (!quote) return Promise.resolve({ ok: false, inserted: false });

    var input =
      doc &&
      doc.querySelector(
        '[aria-label="Message input"], [data-agy-original-aria-label="Message input"], [contenteditable="true"][role="textbox"], textarea[aria-label*="Message" i]'
      );

    if (input) {
      try {
        if (typeof input.focus === 'function') input.focus();
        var tag = (input.tagName || '').toUpperCase();
        if (tag === 'TEXTAREA' || tag === 'INPUT') {
          var prev = input.value || '';
          input.value = prev ? prev + '\n' + quote : quote;
          input.dispatchEvent(new global.Event('input', { bubbles: true }));
          showToast(t('已插入引用到输入框', 'Quote inserted'));
          return Promise.resolve({ ok: true, inserted: true, method: 'textarea' });
        }

        // Lexical 等受控 contenteditable：先折叠选区到末尾，尝试 paste 或 execCommand；失败绝不直接 appendChild 破坏虚拟树
        collapseSelectionToEnd(input);
        if (tryPasteInsert(input, quote)) {
          showToast(t('已插入引用到输入框', 'Quote inserted'));
          return Promise.resolve({ ok: true, inserted: true, method: 'paste' });
        }
        var ok = typeof doc.execCommand === 'function' ? doc.execCommand('insertText', false, quote) : false;
        if (ok) {
          showToast(t('已插入引用到输入框', 'Quote inserted'));
          return Promise.resolve({ ok: true, inserted: true, method: 'editor' });
        }
      } catch (_) {
        // 降级到剪贴板
      }
    }

    return copyToClipboard(quote).then(function (copied) {
      showToast(
        copied
          ? t('已复制引用到剪贴板，请直接粘贴', 'Quote copied — press Cmd/Ctrl+V to paste')
          : t('无法插入引用', 'Unable to insert quote')
      );
      return { ok: copied, inserted: false, copied: copied, method: 'clipboard' };
    });
  }

  /* -------------------- 样式与根 UI 装配 -------------------- */

  function injectStyles() {
    if (!doc || !doc.head) return;
    var existing = doc.getElementById(STYLE_ID);
    if (existing) existing.remove();

    var style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.agy-bm-msg-btn {',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  width: 26px; height: 26px; padding: 0; margin-left: 2px;',
      '  border: none; border-radius: 6px; background: transparent;',
      '  color: var(--muted-foreground, #8b949e); opacity: 0.56;',
      '  cursor: pointer; transition: opacity .15s ease, background .15s ease, transform .12s ease, color .15s ease;',
      '  flex-shrink: 0;',
      '}',
      '.agy-bm-msg-btn:hover { opacity: 1; background: color-mix(in srgb, var(--foreground, #fff) 8%, transparent); }',
      '.agy-bm-msg-btn[data-agy-bm-saved="true"] { opacity: 1; }',
      '.agy-bm-msg-btn:active { transform: scale(0.92); }',
      '.agy-bm-inline-actions { display: flex; justify-content: flex-end; align-items: center; margin-top: 4px; gap: 4px; }',
      '.agy-bm-fab {',
      '  position: fixed; bottom: 84px; right: 20px; z-index: 2147483000;',
      '  display: inline-flex; align-items: center; gap: 6px;',
      '  height: 32px; padding: 0 11px; border-radius: 999px;',
      '  border: 1px solid var(--border, rgba(148,163,184,0.28));',
      '  background: color-mix(in srgb, var(--card, #1c1c22) 86%, transparent);',
      '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
      '  color: var(--foreground, #f4f4f5); font-size: 12px; font-weight: 500;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '  cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,0.16);',
      '  transition: opacity .18s ease, transform .15s ease, border-color .18s ease;',
      '}',
      '.agy-bm-fab.agy-bm-fab-empty { opacity: 0.62; }',
      '.agy-bm-fab:hover { opacity: 1; transform: translateY(-1px); border-color: var(--primary, #3b82f6); }',
      '.agy-bm-fab-badge {',
      '  min-width: 17px; height: 17px; padding: 0 5px; border-radius: 999px;',
      '  background: color-mix(in srgb, var(--primary, #3b82f6) 18%, transparent);',
      '  color: var(--primary, #3b82f6); font-size: 11px; font-weight: 600;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '}',
      '.agy-bm-backdrop {',
      '  position: fixed; inset: 0; z-index: 2147483001; background: rgba(0,0,0,0.22);',
      '  opacity: 0; pointer-events: none; transition: opacity .18s ease;',
      '}',
      '.agy-bm-backdrop.agy-bm-open { opacity: 1; pointer-events: auto; }',
      '.agy-bm-drawer {',
      '  position: fixed; top: 0; right: 0; bottom: 0; width: 364px; max-width: 92vw;',
      '  z-index: 2147483002; display: flex; flex-direction: column;',
      '  background: var(--card, #18181f); color: var(--foreground, #f4f4f5);',
      '  border-left: 1px solid var(--border, rgba(148,163,184,0.24));',
      '  box-shadow: -8px 0 32px rgba(0,0,0,0.28);',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '  transform: translateX(102%); transition: transform .22s cubic-bezier(.22,1,.36,1);',
      '}',
      '.agy-bm-drawer.agy-bm-open { transform: translateX(0); }',
      '.agy-bm-drawer-header {',
      '  display: flex; align-items: center; justify-content: space-between;',
      '  padding: 14px 16px 10px; border-bottom: 1px solid var(--border, rgba(148,163,184,0.2));',
      '}',
      '.agy-bm-drawer-title { display: inline-flex; align-items: center; gap: 7px; font-size: 14px; font-weight: 600; }',
      '.agy-bm-drawer-header-actions { display: inline-flex; align-items: center; gap: 6px; }',
      '.agy-bm-tabs { display: flex; gap: 6px; padding: 10px 16px 6px; }',
      '.agy-bm-tab {',
      '  flex: 1; padding: 6px 8px; border-radius: 8px; font-size: 12px; font-weight: 500;',
      '  border: 1px solid transparent; background: transparent;',
      '  color: var(--muted-foreground, #9ca3af); cursor: pointer; transition: all .15s;',
      '}',
      '.agy-bm-tab.agy-bm-tab-active {',
      '  background: color-mix(in srgb, var(--primary, #3b82f6) 14%, transparent);',
      '  color: var(--primary, #3b82f6); border-color: color-mix(in srgb, var(--primary, #3b82f6) 32%, transparent);',
      '}',
      '.agy-bm-filter-bar { padding: 4px 16px 10px; display: flex; flex-direction: column; gap: 8px; }',
      '.agy-bm-input, .agy-bm-textarea {',
      '  width: 100%; box-sizing: border-box; padding: 7px 10px; border-radius: 8px;',
      '  border: 1px solid var(--border, rgba(148,163,184,0.28));',
      '  background: var(--background, #111116); color: var(--foreground, #f4f4f5);',
      '  font-size: 12.5px; outline: none; font-family: inherit;',
      '}',
      '.agy-bm-input:focus, .agy-bm-textarea:focus { border-color: var(--primary, #3b82f6); }',
      '.agy-bm-textarea { resize: vertical; min-height: 52px; }',
      '.agy-bm-color-row { display: flex; align-items: center; gap: 8px; }',
      '.agy-bm-color-dot {',
      '  width: 18px; height: 18px; border-radius: 999px; border: 2px solid transparent;',
      '  cursor: pointer; padding: 0; transition: transform .14s ease, box-shadow .14s ease;',
      '}',
      '.agy-bm-color-dot:hover { transform: scale(1.14); }',
      '.agy-bm-color-dot.agy-bm-selected { box-shadow: 0 0 0 2px var(--card, #18181f), 0 0 0 4px var(--foreground, #fff); }',
      '.agy-bm-list { flex: 1; overflow-y: auto; padding: 4px 12px 16px; display: flex; flex-direction: column; gap: 8px; }',
      '.agy-bm-card {',
      '  position: relative; display: flex; border-radius: 10px; overflow: hidden;',
      '  border: 1px solid var(--border, rgba(148,163,184,0.2));',
      '  background: color-mix(in srgb, var(--background, #111116) 72%, var(--card, #1c1c22));',
      '  transition: border-color .15s ease, transform .12s ease;',
      '}',
      '.agy-bm-card:hover { border-color: var(--primary, #3b82f6); }',
      '.agy-bm-card-bar { width: 4px; flex-shrink: 0; }',
      '.agy-bm-card-body { flex: 1; min-width: 0; padding: 9px 10px; cursor: pointer; }',
      '.agy-bm-card-meta { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; font-size: 11px; color: var(--muted-foreground, #9ca3af); }',
      '.agy-bm-role-badge { padding: 1px 6px; border-radius: 5px; font-weight: 600; font-size: 10.5px; }',
      '.agy-bm-role-user { background: rgba(59,130,246,0.16); color: #60a5fa; }',
      '.agy-bm-role-ai { background: rgba(168,85,247,0.16); color: #c084fc; }',
      '.agy-bm-role-artifact { background: rgba(16,185,129,0.16); color: #34d399; }',
      '.agy-bm-kind-badge { padding: 1px 6px; border-radius: 5px; font-weight: 600; font-size: 10px; background: rgba(245,158,11,0.16); color: #fbbf24; }',
      '.agy-bm-row-btn { margin-left: auto; flex-shrink: 0; }',
      '.agy-bm-selection-bar {',
      '  position: fixed; z-index: 2147483006; display: none; align-items: center; gap: 6px;',
      '  padding: 5px 11px; border-radius: 999px; border: 1px solid rgba(245,158,11,0.45);',
      '  background: var(--card, #1c1c22); color: var(--foreground, #f4f4f5);',
      '  box-shadow: 0 8px 24px rgba(0,0,0,0.34); cursor: pointer;',
      '  font: 600 12px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '  transition: transform .12s ease, border-color .15s ease;',
      '}',
      '.agy-bm-selection-bar:hover { transform: translateY(-1px); border-color: #f59e0b; color: #f59e0b; }',
      '.agy-bm-conv-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 130px; }',
      '.agy-bm-time { margin-left: auto; font-variant-numeric: tabular-nums; }',
      '.agy-bm-card-title { font-size: 13px; font-weight: 600; line-height: 1.35; margin-bottom: 3px; word-break: break-word; }',
      '.agy-bm-card-note { font-size: 12px; color: #f59e0b; margin-bottom: 3px; word-break: break-word; }',
      '.agy-bm-card-excerpt {',
      '  font-size: 11.5px; color: var(--muted-foreground, #9ca3af); line-height: 1.4;',
      '  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;',
      '}',
      '.agy-bm-card-actions { display: flex; flex-direction: column; justify-content: center; gap: 2px; padding: 6px 6px 6px 0; }',
      '.agy-bm-mini-btn {',
      '  width: 24px; height: 24px; border-radius: 6px; border: none; background: transparent;',
      '  color: var(--muted-foreground, #9ca3af); cursor: pointer;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '}',
      '.agy-bm-mini-btn:hover { background: color-mix(in srgb, var(--foreground, #fff) 10%, transparent); color: var(--foreground, #fff); }',
      '.agy-bm-mini-danger:hover { color: #f43f5e; }',
      '.agy-bm-icon-btn {',
      '  height: 26px; min-width: 26px; padding: 0 7px; border-radius: 7px;',
      '  border: 1px solid var(--border, rgba(148,163,184,0.24)); background: transparent;',
      '  color: var(--foreground, #f4f4f5); font-size: 12px; cursor: pointer;',
      '  display: inline-flex; align-items: center; justify-content: center; gap: 4px;',
      '}',
      '.agy-bm-icon-btn:hover { border-color: var(--primary, #3b82f6); }',
      '.agy-bm-empty { text-align: center; padding: 40px 18px; color: var(--muted-foreground, #9ca3af); }',
      '.agy-bm-empty-title { font-size: 13.5px; font-weight: 600; color: var(--foreground, #f4f4f5); margin-bottom: 6px; }',
      '.agy-bm-empty-desc { font-size: 12px; line-height: 1.5; }',
      '.agy-bm-popover {',
      '  position: fixed; z-index: 2147483005; width: 292px; padding: 12px 13px;',
      '  border-radius: 12px; background: var(--card, #1c1c22); color: var(--foreground, #f4f4f5);',
      '  border: 1px solid var(--border, rgba(148,163,184,0.28));',
      '  box-shadow: 0 14px 38px rgba(0,0,0,0.34); display: flex; flex-direction: column; gap: 7px;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '}',
      '.agy-bm-pop-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px; }',
      '.agy-bm-pop-title { font-size: 13px; font-weight: 600; }',
      '.agy-bm-label { font-size: 11px; color: var(--muted-foreground, #9ca3af); margin-top: 2px; }',
      '.agy-bm-pop-actions { display: flex; justify-content: space-between; gap: 8px; margin-top: 6px; }',
      '.agy-bm-btn-primary {',
      '  padding: 6px 14px; border-radius: 8px; border: none; font-size: 12px; font-weight: 600;',
      '  background: var(--primary, #3b82f6); color: #fff; cursor: pointer;',
      '}',
      '.agy-bm-btn-danger {',
      '  padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(244,63,94,0.35);',
      '  background: rgba(244,63,94,0.1); color: #f43f5e; font-size: 12px; cursor: pointer;',
      '}',
      '.agy-bm-toast {',
      '  position: fixed; left: 50%; bottom: 26px; z-index: 2147483010;',
      '  transform: translate(-50%, 10px); opacity: 0; pointer-events: none;',
      '  padding: 8px 14px; border-radius: 999px; font-size: 12.5px; font-weight: 500;',
      '  background: var(--card, #1c1c22); color: var(--foreground, #f4f4f5);',
      '  border: 1px solid var(--border, rgba(148,163,184,0.3));',
      '  box-shadow: 0 8px 24px rgba(0,0,0,0.3); transition: opacity .18s ease, transform .18s ease;',
      '}',
      '.agy-bm-toast-visible { opacity: 1; transform: translate(-50%, 0); }',
      '@keyframes agy-bm-pulse {',
      '  0% { box-shadow: 0 0 0 0 rgba(245,158,11,0.55); background-color: rgba(245,158,11,0.14); }',
      '  50% { box-shadow: 0 0 0 6px rgba(245,158,11,0.25); background-color: rgba(245,158,11,0.09); }',
      '  100% { box-shadow: 0 0 0 0 rgba(245,158,11,0); background-color: transparent; }',
      '}',
      '.agy-bm-highlight {',
      '  border-radius: 10px !important;',
      '  outline: 2px solid rgba(245,158,11,0.8) !important;',
      '  animation: agy-bm-pulse 1.8s ease-out !important;',
      '}',
    ].join('\n');

    doc.head.appendChild(style);
  }

  function mountUi() {
    if (!doc || !doc.body) return;
    var oldRoot = doc.getElementById(ROOT_ID);
    if (oldRoot) oldRoot.remove();

    var root = el('div', { id: ROOT_ID, 'data-agy-bm-root': '1' });

    // 悬浮胶囊
    var fab = el('button', {
      type: 'button',
      className: 'agy-bm-fab agy-bm-fab-empty',
      'data-agy-bm-root': '1',
      title: t('打开书签抽屉 (Alt+B)', 'Open Bookmarks (Alt+B)'),
      'aria-label': t('打开书签抽屉', 'Open Bookmarks'),
    });
    fab.appendChild(createBookmarkSvg(false, 14));
    var badge = el('span', { className: 'agy-bm-fab-badge' }, '0');
    fab.appendChild(badge);
    fab.addEventListener('click', toggleDrawer);
    root.appendChild(fab);

    // 遮罩 + 抽屉
    var backdrop = el('div', { className: 'agy-bm-backdrop', 'data-agy-bm-root': '1' });
    backdrop.addEventListener('click', closeDrawer);
    root.appendChild(backdrop);

    var drawer = el('aside', {
      className: 'agy-bm-drawer',
      'data-agy-bm-root': '1',
      role: 'dialog',
      'aria-label': t('书签列表', 'Bookmarks'),
    });

    var header = el('div', { className: 'agy-bm-drawer-header' });
    var titleWrap = el('div', { className: 'agy-bm-drawer-title' });
    titleWrap.appendChild(createBookmarkSvg(true, 15));
    var drawerTitleText = el('span', null, t('对话书签', 'Bookmarks'));
    titleWrap.appendChild(drawerTitleText);
    header.appendChild(titleWrap);

    var headerActions = el('div', { className: 'agy-bm-drawer-header-actions' });
    var exportBtn = el(
      'button',
      { type: 'button', className: 'agy-bm-icon-btn', title: t('导出 Markdown 到剪贴板', 'Copy Markdown export') },
      t('导出 MD', 'Export MD')
    );
    exportBtn.addEventListener('click', function () {
      var list = getFilteredBookmarks();
      copyToClipboard(exportBookmarksMarkdown(list)).then(function () {
        showToast(t('已复制 ' + list.length + ' 条书签为 Markdown', 'Copied ' + list.length + ' bookmarks as Markdown'));
      });
    });

    var closeBtn = el('button', { type: 'button', className: 'agy-bm-icon-btn', 'aria-label': t('关闭', 'Close') }, '×');
    closeBtn.addEventListener('click', closeDrawer);

    headerActions.appendChild(exportBtn);
    headerActions.appendChild(closeBtn);
    header.appendChild(headerActions);
    drawer.appendChild(header);

    // Tabs
    var tabs = el('div', { className: 'agy-bm-tabs' });
    var tabCurrent = el('button', { type: 'button', className: 'agy-bm-tab agy-bm-tab-active' }, t('当前会话 (0)', 'This Chat (0)'));
    var tabAll = el('button', { type: 'button', className: 'agy-bm-tab' }, t('全部会话 (0)', 'All Chats (0)'));
    tabCurrent.addEventListener('click', function () {
      state.activeTab = 'current';
      renderDrawer();
    });
    tabAll.addEventListener('click', function () {
      state.activeTab = 'all';
      renderDrawer();
    });
    tabs.appendChild(tabCurrent);
    tabs.appendChild(tabAll);
    drawer.appendChild(tabs);

    // Search + Color filter
    var filterBar = el('div', { className: 'agy-bm-filter-bar' });
    var searchInput = el('input', {
      type: 'search',
      className: 'agy-bm-input',
      placeholder: t('搜索标题、备注、摘要或会话…', 'Search title, note, excerpt, chat…'),
    });
    searchInput.addEventListener('input', function () {
      state.searchQuery = searchInput.value;
      renderDrawer();
    });
    filterBar.appendChild(searchInput);

    var colorRow = el('div', { className: 'agy-bm-color-row' });
    for (var i = 0; i < COLORS.length; i += 1) {
      (function (c) {
        var dot = el('button', {
          type: 'button',
          className: 'agy-bm-color-dot',
          title: isZh() ? c.zh : c.en,
          'aria-label': isZh() ? c.zh : c.en,
          style: { backgroundColor: c.hex },
        });
        dot.dataset.color = c.id;
        dot.addEventListener('click', function () {
          state.colorFilter = state.colorFilter === c.id ? '' : c.id;
          var allDots = colorRow.querySelectorAll('.agy-bm-color-dot');
          for (var j = 0; j < allDots.length; j += 1) {
            allDots[j].classList.toggle('agy-bm-selected', allDots[j].dataset.color === state.colorFilter);
          }
          renderDrawer();
        });
        colorRow.appendChild(dot);
      })(COLORS[i]);
    }
    filterBar.appendChild(colorRow);
    drawer.appendChild(filterBar);

    var list = el('div', { className: 'agy-bm-list' });
    drawer.appendChild(list);

    root.appendChild(drawer);
    doc.body.appendChild(root);

    ui.root = root;
    ui.fab = fab;
    ui.fabBadge = badge;
    ui.drawer = drawer;
    ui.drawerBackdrop = backdrop;
    ui.drawerTitleText = drawerTitleText;
    ui.exportBtn = exportBtn;
    ui.closeBtn = closeBtn;
    ui.drawerList = list;
    ui.tabCurrent = tabCurrent;
    ui.tabAll = tabAll;
    isolateInputEvents(searchInput);
    ui.searchInput = searchInput;
    ui.colorFilterRow = colorRow;
  }

  /* -------------------- 划词收藏浮条 -------------------- */

  function hideSelectionBar() {
    pendingSelectionContext = null;
    if (ui.selectionBar) {
      ui.selectionBar.style.display = 'none';
    }
  }

  function ensureSelectionBar() {
    if (ui.selectionBar && ui.selectionBar.isConnected) return ui.selectionBar;
    if (!ui.root) return null;
    var bar = el('button', {
      type: 'button',
      className: 'agy-bm-selection-bar',
      'data-agy-bm-root': '1',
      'data-agy-bm-selection-bar': '1',
      'aria-label': t('收藏选中片段', 'Bookmark selection'),
    });
    bar.appendChild(createBookmarkSvg(true, 13));
    bar.appendChild(el('span', { 'data-agy-bm-sel-label': '1' }, t('收藏选中', 'Bookmark selection')));
    bar.addEventListener('mousedown', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
    bar.addEventListener('click', handleSelectionBookmarkClick);
    ui.root.appendChild(bar);
    ui.selectionBar = bar;
    return bar;
  }

  function extractSelectionContext() {
    if (!win || typeof win.getSelection !== 'function' || !doc) return null;
    var sel = win.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
    var rawText = String(sel.toString() || '');
    var cleaned = rawText.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 2 || cleaned.length > 600) return null;

    var range = sel.getRangeAt(0);
    if (!range) return null;
    var common = range.commonAncestorContainer;
    var anchorEl = common && common.nodeType === 1 ? common : (common && common.parentElement);
    if (!anchorEl) return null;
    if (isInsideBookmarkUi(anchorEl) || isInsidePowertools(anchorEl) || isEditableTarget(anchorEl)) {
      return null;
    }

    var rect = typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
    var conv = getActiveConversation();

    // 1. 对话消息内划词
    var msgEl =
      typeof anchorEl.closest === 'function'
        ? anchorEl.closest('[data-testid="agent-response"], [data-testid="user-input-step"]')
        : null;
    if (msgEl) {
      var role = msgEl.getAttribute('data-testid') === 'user-input-step' ? 'user' : 'assistant';
      var nodes = collectMessageNodes();
      var domIndex = 0;
      for (var i = 0; i < nodes.length; i += 1) {
        if (nodes[i].el === msgEl) {
          domIndex = nodes[i].domIndex;
          break;
        }
      }
      var msgAnchor = extractMessageAnchor(msgEl, role, domIndex);
      return {
        rect: rect,
        payload: {
          conversationId: conv.conversationId || 'local',
          conversationTitle: conv.conversationTitle,
          kind: 'selection',
          role: role,
          uri: '',
          quoteText: cleaned,
          stepIndex: msgAnchor.stepIndex,
          turnIndex: msgAnchor.turnIndex,
          domIndex: domIndex,
          excerpt: cleaned,
          fingerprint: normalizeFingerprint(cleaned),
          title: cleaned.slice(0, 48),
          note: '',
          color: 'amber',
        },
      };
    }

    // 2. 右侧侧边栏文档内划词
    var artView =
      typeof anchorEl.closest === 'function'
        ? anchorEl.closest('[data-testid="artifact-view"], [data-testid="commentable-content"]')
        : null;
    var sidePane = !artView ? findSidePaneContainer() : null;
    var inSidePane = Boolean(artView) || Boolean(sidePane && typeof sidePane.contains === 'function' && sidePane.contains(anchorEl));
    if (inSidePane) {
      var hostEl = artView || sidePane;
      var meta = extractArtifactMetaFromElement(hostEl);
      var scroller = findSidePaneScrollContainer(hostEl);
      return {
        rect: rect,
        payload: {
          conversationId: conv.conversationId || 'local',
          conversationTitle: conv.conversationTitle,
          kind: 'selection',
          role: 'artifact',
          uri: meta.uri || '',
          quoteText: cleaned,
          scrollTop: scroller ? Math.round(scroller.scrollTop || 0) : null,
          stepIndex: null,
          turnIndex: null,
          domIndex: 0,
          excerpt: cleaned,
          fingerprint: normalizeFingerprint(cleaned),
          title: (meta.title ? meta.title + ' · ' : '') + cleaned.slice(0, 40),
          note: '',
          color: 'purple',
        },
      };
    }

    return null;
  }

  function updateSelectionBar() {
    if (disposed || ui.popover || (state.settings && (state.settings.enabled === false || state.settings.enableSelectionBookmark === false))) {
      hideSelectionBar();
      return;
    }
    var ctx = extractSelectionContext();
    if (!ctx || !ctx.rect || (ctx.rect.width === 0 && ctx.rect.height === 0)) {
      hideSelectionBar();
      return;
    }
    var bar = ensureSelectionBar();
    if (!bar) return;
    var labelEl = bar.querySelector('[data-agy-bm-sel-label="1"]');
    if (labelEl) labelEl.textContent = t('收藏选中', 'Bookmark selection');

    pendingSelectionContext = ctx;
    var vw = win.innerWidth || 1200;
    var barW = 112;
    var left = Math.max(12, Math.min(vw - barW - 12, ctx.rect.left + ctx.rect.width / 2 - barW / 2));
    var top = ctx.rect.top - 36;
    if (top < 12) top = ctx.rect.bottom + 8;

    bar.style.left = Math.round(left) + 'px';
    bar.style.top = Math.round(top) + 'px';
    bar.style.display = 'inline-flex';
  }

  function scheduleSelectionCheck() {
    if (selectionHideTimer) {
      clearTimeout(selectionHideTimer);
      selectionHideTimer = null;
    }
    selectionHideTimer = scheduleTimeout(function () {
      selectionHideTimer = null;
      updateSelectionBar();
    }, 90);
  }

  function handleSelectionBookmarkClick(event) {
    event.preventDefault();
    event.stopPropagation();
    var ctx = pendingSelectionContext;
    var anchorBtn = ui.selectionBar;
    if (!ctx || !ctx.payload) {
      hideSelectionBar();
      return;
    }
    var anchorRect = ctx.rect;
    var virtualAnchor = anchorRect
      ? { getBoundingClientRect: function () { return anchorRect; } }
      : anchorBtn;

    hideSelectionBar();
    upsertBookmark(ctx.payload).then(function (saved) {
      if (saved) {
        showToast(t('已收藏选中片段', 'Selection bookmarked'));
        openEditPopover(virtualAnchor, saved);
      }
    });
  }

  /* -------------------- 监听与调度 -------------------- */

  function scheduleScan() {
    if (scanScheduled || disposed) return;
    scanScheduled = true;
    scheduleTimeout(function () {
      scanScheduled = false;
      if (disposed) return;
      var href = (global.location && global.location.href) || '';
      if (href !== state.lastUrl) {
        state.lastUrl = href;
        closePopover();
        updateFabBadge();
        if (state.drawerOpen) renderDrawer();
      }
      syncMessageButtons();
      updateFabBadge();
      checkPendingJump();
    }, 80);
  }

  function setupObserversAndEvents() {
    if (doc && doc.body && typeof global.MutationObserver === 'function') {
      var mo = new global.MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i += 1) {
          var target = mutations[i].target;
          if (target && (isInsideBookmarkUi(target) || isInsidePowertools(target))) {
            continue;
          }
          scheduleScan();
          break;
        }
      });
      mo.observe(doc.body, { childList: true, subtree: true });
      observers.push(mo);
    }

    addListener(win, 'popstate', scheduleScan);

    addListener(doc, 'keydown', function (e) {
      if (state.settings && state.settings.enabled === false) return;

      if (e.key === 'Escape') {
        if (ui.popover) {
          closePopover();
        } else if (state.drawerOpen) {
          closeDrawer();
        }
        return;
      }

      if (
        state.drawerOpen &&
        ui.searchInput &&
        e.key === '/' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isEditableTarget(e.target)
      ) {
        e.preventDefault();
        if (typeof ui.searchInput.focus === 'function') ui.searchInput.focus();
        return;
      }

      if (isDrawerToggleShortcut(e)) {
        e.preventDefault();
        toggleDrawer();
      }
    });

    addListener(doc, 'mousedown', function (e) {
      var target = e.target;
      if (ui.selectionBar && !ui.selectionBar.contains(target)) {
        hideSelectionBar();
      }
      if (!ui.popover) return;
      if (ui.popover.contains(target)) return;
      if (
        target &&
        typeof target.closest === 'function' &&
        target.closest('[data-agy-bm-btn="1"], [data-agy-bm-artifact-btn="1"], [data-agy-bm-selection-bar="1"]')
      ) {
        return;
      }
      closePopover();
    });

    addListener(doc, 'mouseup', scheduleSelectionCheck);
    addListener(doc, 'selectionchange', scheduleSelectionCheck);
  }

  /* -------------------- 销毁与清理 -------------------- */

  function dispose() {
    if (disposed) return;
    disposed = true;
    state.active = false;

    if (pendingDomReadyHandler && doc && typeof doc.removeEventListener === 'function') {
      try {
        doc.removeEventListener('DOMContentLoaded', pendingDomReadyHandler);
      } catch (_) {
        // 忽略
      }
      pendingDomReadyHandler = null;
    }

    for (var i = 0; i < observers.length; i += 1) {
      try {
        observers[i].disconnect();
      } catch (_) {
        // 忽略
      }
    }
    observers = [];

    for (var j = 0; j < listeners.length; j += 1) {
      var l = listeners[j];
      try {
        l.target.removeEventListener(l.type, l.handler, l.options);
      } catch (_) {
        // 忽略
      }
    }
    listeners = [];

    timers.forEach(function (id) {
      clearTimeout(id);
    });
    timers.clear();

    pendingRpc.forEach(function (entry) {
      clearTimeout(entry.timer);
      entry.reject(new Error('agy-bookmarks disposed'));
    });
    pendingRpc.clear();

    cancelActiveScrollLock();
    activeJumpToken += 1;
    hideSelectionBar();
    closePopover();
    ui.selectionBar = null;

    if (doc) {
      var style = doc.getElementById(STYLE_ID);
      if (style) style.remove();

      var root = doc.getElementById(ROOT_ID);
      if (root) root.remove();

      removeAllMessageButtons();
    }
    ui.root = null;
  }

  function getState() {
    return {
      version: VERSION,
      active: state.active,
      conversation: getActiveConversation(),
      bookmarks: state.bookmarks.slice(),
      settings: Object.assign({}, state.settings),
      drawerOpen: state.drawerOpen,
    };
  }

  /* -------------------- 初始化启动（兼容 document_start） -------------------- */

  function bootUi() {
    if (disposed || booted) return;
    if (!doc || !doc.head || !doc.body) return;
    booted = true;
    state.lastUrl = (global.location && global.location.href) || '';
    injectStyles();
    mountUi();
    setupObserversAndEvents();
    applySettings();
    syncMessageButtons();
    updateFabBadge();
    refreshFromHost();
  }

  if (doc && (doc.readyState === 'loading' || !doc.head || !doc.body)) {
    pendingDomReadyHandler = function onDomReady() {
      if (doc && typeof doc.removeEventListener === 'function' && pendingDomReadyHandler) {
        doc.removeEventListener('DOMContentLoaded', pendingDomReadyHandler);
      }
      pendingDomReadyHandler = null;
      if (!disposed) bootUi();
    };
    if (typeof doc.addEventListener === 'function') {
      doc.addEventListener('DOMContentLoaded', pendingDomReadyHandler);
    }
  } else {
    bootUi();
  }

  var publicApi = {
    version: VERSION,
    active: true,
    jumpToBookmark: jumpToBookmark,
    insertQuote: insertQuote,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    toggleDrawer: toggleDrawer,
    getActiveConversation: getActiveConversation,
    getState: getState,
    dispose: dispose,
    _helpers: {
      normalizeFingerprint: normalizeFingerprint,
      fnv1aHash: fnv1aHash,
      extractExcerpt: extractExcerpt,
      extractMessageAnchor: extractMessageAnchor,
      formatQuoteText: formatQuoteText,
      exportBookmarksMarkdown: exportBookmarksMarkdown,
      locateMessageInDom: locateMessageInDom,
      syncMessageButtons: syncMessageButtons,
      isZh: isZh,
      isDrawerToggleShortcut: isDrawerToggleShortcut,
      findTurnIndexForStep: findTurnIndexForStep,
      extractArtifactMetaFromElement: extractArtifactMetaFromElement,
      extractSelectionContext: extractSelectionContext,
      updateSelectionBar: updateSelectionBar,
      openEditPopover: openEditPopover,
      findQuoteElementInContainer: findQuoteElementInContainer,
    },
  };

  Object.defineProperty(publicApi, 'status', {
    enumerable: true,
    configurable: true,
    get: function () {
      var conv = getActiveConversation();
      return {
        healthy: !disposed && state.active && Boolean(ui.root && ui.root.isConnected),
        conversationId: conv.conversationId,
        conversationTitle: conv.conversationTitle,
      };
    },
  });

  global.__agyBookmarks = publicApi;
})(typeof globalThis !== 'undefined' ? globalThis : window);
