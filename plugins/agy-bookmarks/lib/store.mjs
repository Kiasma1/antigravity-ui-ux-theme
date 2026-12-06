import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pluginDataDir } from './paths.mjs';

export const VALID_COLORS = Object.freeze(['amber', 'blue', 'green', 'purple', 'rose']);
export const VALID_KINDS = Object.freeze(['message', 'artifact', 'selection']);

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  language: 'auto',
  showOnUser: true,
  showOnAssistant: true,
  showOnArtifact: true,
  enableSelectionBookmark: true,
  showFloatingButton: true,
  shortcut: 'Alt+B'
});

const CONVERSATION_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
const VALID_ROLES = new Set(['user', 'assistant', 'artifact']);
const VALID_KIND_SET = new Set(VALID_KINDS);
const VALID_LANGUAGES = new Set(['auto', 'zh-CN', 'zh-TW', 'en']);

function createStoreError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * 规范化消息指纹：压缩空白、首尾去空格并截断前 120 个字符。
 */
export function normalizeFingerprint(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/\s+/g, ' ').trim().slice(0, 120);
}

function normalizeOptionalIndex(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) return null;
  return num;
}

/**
 * 生成稳定去重键：
 * - stepIndex 非空时忽略易变的 domIndex：`${conversationId}|${role}|step:${stepIndex}|${hash}`
 * - stepIndex 为空且 fingerprint 非空时：`${conversationId}|${role}|fp:${hash}`
 * - 两者皆空时兜底 domIndex：`${conversationId}|${role}|dom:${domIndex}`
 */
export function computeAnchorKey({
  conversationId = '',
  role = '',
  kind = 'message',
  uri = '',
  quoteText = '',
  stepIndex = null,
  domIndex = null,
  fingerprint = ''
} = {}) {
  const safeKind = VALID_KIND_SET.has(kind) ? kind : (role === 'artifact' ? 'artifact' : 'message');
  const cleanUri = typeof uri === 'string' ? uri.trim() : '';
  const fp = normalizeFingerprint(fingerprint);
  const hash = createHash('sha256').update(fp).digest('hex').slice(0, 10);
  const stepPart = normalizeOptionalIndex(stepIndex);

  if (safeKind === 'artifact' && cleanUri) {
    const uriHash = createHash('sha256').update(cleanUri).digest('hex').slice(0, 12);
    return `${String(conversationId)}|artifact|uri:${uriHash}`;
  }
  if (safeKind === 'selection') {
    const selNorm = normalizeFingerprint(quoteText || fp);
    const selHash = createHash('sha256').update(selNorm).digest('hex').slice(0, 10);
    const scope = cleanUri
      ? `uri:${createHash('sha256').update(cleanUri).digest('hex').slice(0, 8)}`
      : (stepPart !== null ? `step:${stepPart}` : `dom:${normalizeOptionalIndex(domIndex) ?? ''}`);
    return `${String(conversationId)}|${String(role)}|sel:${scope}|${selHash}`;
  }
  if (stepPart !== null) {
    return `${String(conversationId)}|${String(role)}|step:${stepPart}|${hash}`;
  }
  if (fp) {
    return `${String(conversationId)}|${String(role)}|fp:${hash}`;
  }
  const domPart = normalizeOptionalIndex(domIndex);
  return `${String(conversationId)}|${String(role)}|dom:${domPart ?? ''}`;
}

function sanitizeColor(color, fallback = 'amber') {
  return typeof color === 'string' && VALID_COLORS.includes(color) ? color : fallback;
}

function truncateText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function truncateExcerpt(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxLen);
}

function normalizeTimestamp(value, fallback) {
  if (typeof value === 'string' && value.trim() && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  return fallback;
}

function toTimeMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const ms = Date.parse(value || '');
  return Number.isFinite(ms) ? ms : 0;
}

function writeJsonAtomic(filePath, data) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  const content = `${JSON.stringify(data, null, 2)}\n`;
  try {
    writeFileSync(tmpPath, content, 'utf8');
    renameSync(tmpPath, filePath);
  } catch (error) {
    try { unlinkSync(tmpPath); } catch {}
    throw error;
  }
}

function safeStat(filePath) {
  try {
    const st = statSync(filePath);
    return { exists: true, mtimeMs: st.mtimeMs, size: st.size };
  } catch {
    return { exists: false, mtimeMs: -1, size: -1 };
  }
}

function readJsonResult(filePath) {
  try {
    const raw = readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return { ok: false, data: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ok: false, data: null };
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, data: null };
  }
}

function validateConversationId(conversationId) {
  if (typeof conversationId !== 'string' || !CONVERSATION_ID_RE.test(conversationId)) {
    throw createStoreError(
      'Invalid conversationId: must match /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/',
      400
    );
  }
  return conversationId;
}

function validateRole(role) {
  if (typeof role !== 'string' || !VALID_ROLES.has(role)) {
    throw createStoreError('Invalid role: must be "user", "assistant", or "artifact"', 400);
  }
  return role;
}

function normalizeKind(kind, role) {
  if (typeof kind === 'string' && VALID_KIND_SET.has(kind)) return kind;
  return role === 'artifact' ? 'artifact' : 'message';
}

function sanitizeSettings(raw, base = DEFAULT_SETTINGS) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const next = { ...DEFAULT_SETTINGS, ...base };
  if (typeof src.enabled === 'boolean') next.enabled = src.enabled;
  if (typeof src.language === 'string' && VALID_LANGUAGES.has(src.language)) {
    next.language = src.language;
  }
  if (typeof src.showOnUser === 'boolean') next.showOnUser = src.showOnUser;
  if (typeof src.showOnAssistant === 'boolean') next.showOnAssistant = src.showOnAssistant;
  if (typeof src.showOnArtifact === 'boolean') next.showOnArtifact = src.showOnArtifact;
  if (typeof src.enableSelectionBookmark === 'boolean') next.enableSelectionBookmark = src.enableSelectionBookmark;
  if (typeof src.showFloatingButton === 'boolean') next.showFloatingButton = src.showFloatingButton;
  if (typeof src.shortcut === 'string') {
    const trimmed = src.shortcut.trim().slice(0, 40);
    if (trimmed) next.shortcut = trimmed;
  }
  return next;
}

function normalizeBookmarkRecord(input, existing = null, nowIso = new Date().toISOString()) {
  if (!input || typeof input !== 'object') {
    throw createStoreError('Bookmark input must be an object', 400);
  }
  const conversationId = validateConversationId(input.conversationId);
  const role = validateRole(input.role);
  const kind = normalizeKind(
    input.kind !== undefined ? input.kind : (existing ? existing.kind : undefined),
    role
  );
  const uri =
    input.uri !== undefined
      ? truncateText(String(input.uri ?? ''), 1024)
      : (existing ? existing.uri || '' : '');
  const quoteText =
    input.quoteText !== undefined
      ? truncateExcerpt(String(input.quoteText ?? ''), 600)
      : (existing ? existing.quoteText || '' : '');
  const scrollTop =
    input.scrollTop !== undefined
      ? normalizeOptionalIndex(input.scrollTop)
      : (existing && existing.scrollTop !== undefined ? existing.scrollTop : null);
  const stepIndex =
    input.stepIndex !== undefined
      ? normalizeOptionalIndex(input.stepIndex)
      : (existing ? existing.stepIndex : null);
  const domIndex =
    input.domIndex !== undefined
      ? normalizeOptionalIndex(input.domIndex)
      : (existing ? existing.domIndex : null);
  const turnIndex =
    input.turnIndex !== undefined
      ? normalizeOptionalIndex(input.turnIndex)
      : (existing ? existing.turnIndex : null);

  const excerpt =
    input.excerpt !== undefined
      ? truncateExcerpt(String(input.excerpt ?? ''), 600)
      : (existing ? existing.excerpt : '');

  const rawFingerprint =
    input.fingerprint !== undefined
      ? input.fingerprint
      : (existing && input.excerpt === undefined ? existing.fingerprint : (quoteText || excerpt));
  const fingerprint = normalizeFingerprint(String(rawFingerprint ?? ''));

  const anchorKey = computeAnchorKey({
    conversationId,
    role,
    kind,
    uri,
    quoteText,
    stepIndex,
    domIndex,
    fingerprint
  });

  const id =
    existing?.id ||
    (typeof input.id === 'string' && input.id.trim() ? input.id.trim().slice(0, 128) : randomUUID());

  // 统一使用 title，兼容历史或旧调用方传入的 label 作为 fallback
  const rawTitle = input.title !== undefined ? input.title : input.label;
  const title =
    rawTitle !== undefined
      ? truncateText(String(rawTitle ?? ''), 120)
      : (existing ? existing.title : '');

  const note =
    input.note !== undefined
      ? truncateText(String(input.note ?? ''), 500)
      : (existing ? existing.note : '');

  const conversationTitle =
    input.conversationTitle !== undefined
      ? truncateText(String(input.conversationTitle ?? ''), 160)
      : (existing ? existing.conversationTitle : '');

  const color =
    input.color !== undefined
      ? sanitizeColor(input.color, 'amber')
      : (existing ? sanitizeColor(existing.color, 'amber') : 'amber');

  const createdAt = existing
    ? existing.createdAt
    : normalizeTimestamp(input.createdAt, nowIso);
  const updatedAt = normalizeTimestamp(input.updatedAt, nowIso);

  return {
    id,
    anchorKey,
    conversationId,
    conversationTitle,
    kind,
    role,
    uri,
    quoteText,
    scrollTop,
    stepIndex,
    domIndex,
    turnIndex,
    fingerprint,
    excerpt,
    title,
    note,
    color,
    createdAt,
    updatedAt
  };
}

function compareByPosition(a, b) {
  const aStep = a.stepIndex;
  const bStep = b.stepIndex;
  if (aStep !== null && bStep !== null && aStep !== bStep) return aStep - bStep;
  if (aStep !== null && bStep === null) return -1;
  if (aStep === null && bStep !== null) return 1;

  const aDom = a.domIndex;
  const bDom = b.domIndex;
  if (aDom !== null && bDom !== null && aDom !== bDom) return aDom - bDom;
  if (aDom !== null && bDom === null) return -1;
  if (aDom === null && bDom !== null) return 1;

  const timeDiff = toTimeMs(a.createdAt) - toTimeMs(b.createdAt);
  if (timeDiff !== 0) return timeDiff;
  return String(a.id).localeCompare(String(b.id));
}

function compareByUpdatedDesc(a, b) {
  const diff = toTimeMs(b.updatedAt) - toTimeMs(a.updatedAt);
  if (diff !== 0) return diff;
  const createdDiff = toTimeMs(b.createdAt) - toTimeMs(a.createdAt);
  if (createdDiff !== 0) return createdDiff;
  return String(a.id).localeCompare(String(b.id));
}

function compareByCreatedDesc(a, b) {
  const diff = toTimeMs(b.createdAt) - toTimeMs(a.createdAt);
  if (diff !== 0) return diff;
  return String(a.id).localeCompare(String(b.id));
}

function cloneBookmark(bookmark) {
  return { ...bookmark };
}

/**
 * 创建书签与设置的持久化存储。
 */
export function createBookmarkStore(dataDir = pluginDataDir()) {
  const bookmarksFile = join(dataDir, 'bookmarks.json');
  const settingsFile = join(dataDir, 'settings.json');
  const listeners = new Set();

  // 轻量内存缓存：按 mtimeMs + size 校验，解析失败不缓存
  let bookmarksCache = null;
  let settingsCache = null;

  const readBookmarks = () => {
    const st = safeStat(bookmarksFile);
    if (!st.exists) {
      bookmarksCache = null;
      return [];
    }
    if (bookmarksCache && bookmarksCache.mtimeMs === st.mtimeMs && bookmarksCache.size === st.size) {
      return bookmarksCache.items.map(cloneBookmark);
    }
    const { ok, data: raw } = readJsonResult(bookmarksFile);
    if (!ok) {
      bookmarksCache = null;
      return [];
    }
    const items = Array.isArray(raw)
      ? raw
      : (raw && Array.isArray(raw.bookmarks) ? raw.bookmarks : []);
    const valid = [];
    for (const item of items) {
      try {
        const rec = normalizeBookmarkRecord(item, null, item?.createdAt || new Date().toISOString());
        valid.push(rec);
      } catch {
        // 损坏条目跳过，保证其余合法书签可恢复
      }
    }
    bookmarksCache = { mtimeMs: st.mtimeMs, size: st.size, items: valid.map(cloneBookmark) };
    return valid;
  };

  const writeBookmarks = bookmarks => {
    writeJsonAtomic(bookmarksFile, {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      bookmarks
    });
    const st = safeStat(bookmarksFile);
    if (st.exists) {
      bookmarksCache = { mtimeMs: st.mtimeMs, size: st.size, items: bookmarks.map(cloneBookmark) };
    } else {
      bookmarksCache = null;
    }
  };

  const getSettings = () => {
    const st = safeStat(settingsFile);
    if (!st.exists) {
      settingsCache = null;
      return { ...DEFAULT_SETTINGS };
    }
    if (settingsCache && settingsCache.mtimeMs === st.mtimeMs && settingsCache.size === st.size) {
      return { ...settingsCache.value };
    }
    const { ok, data: raw } = readJsonResult(settingsFile);
    if (!ok) {
      settingsCache = null;
      return { ...DEFAULT_SETTINGS };
    }
    const sanitized = sanitizeSettings(raw, DEFAULT_SETTINGS);
    settingsCache = { mtimeMs: st.mtimeMs, size: st.size, value: { ...sanitized } };
    return sanitized;
  };

  const writeSettings = nextSettings => {
    writeJsonAtomic(settingsFile, nextSettings);
    const st = safeStat(settingsFile);
    if (st.exists) {
      settingsCache = { mtimeMs: st.mtimeMs, size: st.size, value: { ...nextSettings } };
    } else {
      settingsCache = null;
    }
  };

  const emitChange = detail => {
    for (const listener of listeners) {
      try {
        listener(detail);
      } catch {
        // 单个监听器错误不影响其他监听者
      }
    }
  };

  const list = ({ conversationId, query, color, sort } = {}) => {
    let items = readBookmarks();

    if (typeof conversationId === 'string' && conversationId.trim()) {
      const targetConv = conversationId.trim();
      items = items.filter(b => b.conversationId === targetConv);
    }

    if (typeof color === 'string' && color.trim() && color !== 'all') {
      const targetColor = color.trim();
      items = items.filter(b => b.color === targetColor);
    }

    if (typeof query === 'string' && query.trim()) {
      const q = query.trim().toLowerCase();
      items = items.filter(b =>
        b.title.toLowerCase().includes(q) ||
        b.note.toLowerCase().includes(q) ||
        b.excerpt.toLowerCase().includes(q) ||
        (b.quoteText && b.quoteText.toLowerCase().includes(q)) ||
        (b.uri && b.uri.toLowerCase().includes(q)) ||
        b.conversationTitle.toLowerCase().includes(q) ||
        b.conversationId.toLowerCase().includes(q)
      );
    }

    const effectiveSort = sort || (conversationId ? 'position' : 'updatedAt');
    if (effectiveSort === 'position') {
      items.sort(compareByPosition);
    } else if (effectiveSort === 'createdAt') {
      items.sort(compareByCreatedDesc);
    } else {
      items.sort(compareByUpdatedDesc);
    }

    return items.map(cloneBookmark);
  };

  const get = id => {
    if (typeof id !== 'string' || !id) return null;
    const found = readBookmarks().find(b => b.id === id);
    return found ? cloneBookmark(found) : null;
  };

  const upsert = input => {
    if (!input || typeof input !== 'object') {
      throw createStoreError('Bookmark input must be an object', 400);
    }
    const conversationId = validateConversationId(input.conversationId);
    const role = validateRole(input.role);
    const kind = normalizeKind(input.kind, role);
    const uri = typeof input.uri === 'string' ? truncateText(input.uri, 1024) : '';
    const quoteText = typeof input.quoteText === 'string' ? truncateExcerpt(input.quoteText, 600) : '';
    const stepIndex = normalizeOptionalIndex(input.stepIndex);
    const domIndex = normalizeOptionalIndex(input.domIndex);
    const fpSource = input.fingerprint !== undefined ? input.fingerprint : (quoteText || (input.excerpt ?? ''));
    const anchorKey = computeAnchorKey({
      conversationId,
      role,
      kind,
      uri,
      quoteText,
      stepIndex,
      domIndex,
      fingerprint: String(fpSource ?? '')
    });

    const bookmarks = readBookmarks();
    let idx = -1;
    if (typeof input.id === 'string' && input.id.trim()) {
      idx = bookmarks.findIndex(b => b.id === input.id.trim());
    }
    if (idx === -1) {
      idx = bookmarks.findIndex(b => b.anchorKey === anchorKey);
    }

    const existing = idx >= 0 ? bookmarks[idx] : null;
    const nowIso = new Date().toISOString();
    const record = normalizeBookmarkRecord(
      { ...input, updatedAt: nowIso },
      existing,
      nowIso
    );

    if (idx >= 0) {
      bookmarks[idx] = record;
    } else {
      bookmarks.push(record);
    }

    writeBookmarks(bookmarks);
    const result = cloneBookmark(record);
    emitChange({ type: 'upsert', bookmark: result, bookmarks: list() });
    return result;
  };

  const update = (id, patch = {}) => {
    if (typeof id !== 'string' || !id) {
      throw createStoreError('Bookmark id is required', 400);
    }
    const bookmarks = readBookmarks();
    const idx = bookmarks.findIndex(b => b.id === id);
    if (idx === -1) {
      throw createStoreError(`Bookmark not found: ${id}`, 404);
    }
    if (!patch || typeof patch !== 'object') {
      throw createStoreError('Update patch must be an object', 400);
    }

    const prev = bookmarks[idx];
    const rawTitle = patch.title !== undefined ? patch.title : patch.label;
    const next = {
      ...prev,
      title: rawTitle !== undefined ? truncateText(String(rawTitle ?? ''), 120) : prev.title,
      note: patch.note !== undefined ? truncateText(String(patch.note ?? ''), 500) : prev.note,
      color: patch.color !== undefined ? sanitizeColor(patch.color, 'amber') : prev.color,
      conversationTitle:
        patch.conversationTitle !== undefined
          ? truncateText(String(patch.conversationTitle ?? ''), 160)
          : prev.conversationTitle,
      updatedAt: new Date().toISOString()
    };

    bookmarks[idx] = next;
    writeBookmarks(bookmarks);
    const result = cloneBookmark(next);
    emitChange({ type: 'update', bookmark: result, bookmarks: list() });
    return result;
  };

  const remove = id => {
    if (typeof id !== 'string' || !id) return false;
    const bookmarks = readBookmarks();
    const next = bookmarks.filter(b => b.id !== id);
    if (next.length === bookmarks.length) return false;
    writeBookmarks(next);
    emitChange({ type: 'remove', id, bookmarks: list() });
    return true;
  };

  const clearConversation = conversationId => {
    if (typeof conversationId !== 'string' || !conversationId) return 0;
    const bookmarks = readBookmarks();
    const next = bookmarks.filter(b => b.conversationId !== conversationId);
    const removedCount = bookmarks.length - next.length;
    if (removedCount === 0) return 0;
    writeBookmarks(next);
    emitChange({ type: 'clear', conversationId, removedCount, bookmarks: list() });
    return removedCount;
  };

  const exportJson = ({ conversationId } = {}) => ({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    bookmarks: list(conversationId ? { conversationId } : {}),
    settings: getSettings()
  });

  const exportMarkdown = ({ conversationId } = {}) => {
    const items = list(conversationId ? { conversationId, sort: 'position' } : { sort: 'updatedAt' });
    const lines = ['# Antigravity Bookmarks', ''];
    if (items.length === 0) {
      lines.push('_No bookmarks saved._', '');
      return lines.join('\n');
    }

    const groups = new Map();
    for (const item of items) {
      if (!groups.has(item.conversationId)) {
        groups.set(item.conversationId, {
          conversationId: item.conversationId,
          conversationTitle: item.conversationTitle || item.conversationId,
          latestUpdatedAt: toTimeMs(item.updatedAt),
          items: []
        });
      }
      const group = groups.get(item.conversationId);
      if (item.conversationTitle && group.conversationTitle === group.conversationId) {
        group.conversationTitle = item.conversationTitle;
      }
      const ts = toTimeMs(item.updatedAt);
      if (ts > group.latestUpdatedAt) group.latestUpdatedAt = ts;
      group.items.push(item);
    }

    const sortedGroups = [...groups.values()].sort((a, b) => b.latestUpdatedAt - a.latestUpdatedAt);
    for (const group of sortedGroups) {
      group.items.sort(compareByPosition);
      const heading =
        group.conversationTitle && group.conversationTitle !== group.conversationId
          ? `${group.conversationTitle} (\`${group.conversationId}\`)`
          : `\`${group.conversationId}\``;
      lines.push(`## ${heading}`, '');

      group.items.forEach((b, index) => {
        const roleLabel = b.role === 'user' ? 'User' : (b.role === 'artifact' ? 'Document' : 'Assistant');
        const kindTag = b.kind === 'selection' ? ' (Snippet)' : '';
        const titlePart = b.title ? ` **${b.title}**` : '';
        lines.push(`### ${index + 1}. [${b.color}] ${roleLabel}${kindTag}${titlePart}`);
        lines.push('');
        if (b.uri) {
          lines.push(`- Source: \`${b.uri}\``);
        }
        if (b.note) {
          lines.push(`- Note: ${b.note}`);
        }
        lines.push(`- Saved: ${b.updatedAt}`);
        lines.push('');
        const bodyText = b.quoteText || b.excerpt;
        if (bodyText) {
          const quoteLines = bodyText.split(/\r?\n/).map(line => `> ${line}`);
          lines.push(...quoteLines, '');
        }
      });
    }

    return lines.join('\n');
  };

  const importJson = (payload, { merge = true } = {}) => {
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.bookmarks)) {
      throw createStoreError('Invalid import payload: expected object with bookmarks array', 400);
    }

    const nowIso = new Date().toISOString();
    const validated = payload.bookmarks.map((item, idx) => {
      try {
        return normalizeBookmarkRecord(item, null, nowIso);
      } catch (error) {
        throw createStoreError(`Invalid bookmark at index ${idx}: ${error.message}`, 400);
      }
    });

    const base = merge ? readBookmarks() : [];
    const byAnchor = new Map();
    const byId = new Map();
    const resultList = [];

    for (const item of base) {
      const pos = resultList.length;
      resultList.push(item);
      byAnchor.set(item.anchorKey, pos);
      byId.set(item.id, pos);
    }

    for (const incoming of validated) {
      let existingPos = byAnchor.get(incoming.anchorKey);
      if (existingPos === undefined) existingPos = byId.get(incoming.id);

      if (existingPos !== undefined) {
        const prev = resultList[existingPos];
        const merged = {
          ...incoming,
          id: prev.id,
          createdAt: prev.createdAt
        };
        if (prev.anchorKey !== merged.anchorKey && byAnchor.get(prev.anchorKey) === existingPos) {
          byAnchor.delete(prev.anchorKey);
        }
        resultList[existingPos] = merged;
        byAnchor.set(merged.anchorKey, existingPos);
        byId.set(merged.id, existingPos);
      } else {
        const pos = resultList.length;
        resultList.push(incoming);
        byAnchor.set(incoming.anchorKey, pos);
        byId.set(incoming.id, pos);
      }
    }

    writeBookmarks(resultList);

    if (payload.settings && typeof payload.settings === 'object') {
      const nextSettings = sanitizeSettings(payload.settings, merge ? getSettings() : DEFAULT_SETTINGS);
      writeSettings(nextSettings);
    }

    emitChange({ type: 'import', imported: validated.length, total: resultList.length, bookmarks: list() });
    return { imported: validated.length, total: resultList.length };
  };

  const setSettings = patch => {
    const current = getSettings();
    const next = sanitizeSettings(patch, current);
    writeSettings(next);
    emitChange({ type: 'settings', settings: { ...next }, bookmarks: list() });
    return { ...next };
  };

  const onChange = listener => {
    if (typeof listener !== 'function') {
      throw createStoreError('onChange listener must be a function', 400);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    dataDir,
    bookmarksFile,
    settingsFile,
    list,
    get,
    upsert,
    update,
    remove,
    clearConversation,
    exportJson,
    exportMarkdown,
    importJson,
    getSettings,
    setSettings,
    onChange
  };
}
