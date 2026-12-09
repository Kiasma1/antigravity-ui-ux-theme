/**
 * Read-only SQLite + ~/.gemini/config reader for Ponytail / i-have-adhd mode pills.
 * Zero external dependencies; uses Node.js >= 22.13 built-in node:sqlite.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

let DatabaseSync = null;
try {
  const mod =
    process.getBuiltinModule?.('node:sqlite') ||
    createRequire(import.meta.url)('node:sqlite');
  if (mod && typeof mod.DatabaseSync === 'function') DatabaseSync = mod.DatabaseSync;
} catch {
  try {
    const mod = await import('node:sqlite').catch(() => null);
    if (mod && typeof mod.DatabaseSync === 'function') DatabaseSync = mod.DatabaseSync;
  } catch {
    DatabaseSync = null;
  }
}

export const DEFAULT_GEMINI_CONFIG_DIR = path.join(os.homedir(), '.gemini', 'config');

function resolveDefaultConversationsDir() {
  const candidates = [
    process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR && path.join(process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR, 'conversations'),
    process.env.ANTIGRAVITY_APP_DATA_DIR && path.join(process.env.ANTIGRAVITY_APP_DATA_DIR, 'conversations'),
    path.join(os.homedir(), '.gemini', 'antigravity', 'conversations')
  ].filter(Boolean);
  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return dir;
    } catch {}
  }
  return path.join(os.homedir(), '.gemini', 'antigravity', 'conversations');
}

export const DEFAULT_CONVERSATIONS_DIR = resolveDefaultConversationsDir();

const PLUGINS_SIG_TTL_MS = 10000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_MODE_PLUGINS = [
  { key: 'ponytail', dir: 'ponytail' },
  { key: 'adhd', dir: 'i-have-adhd' }
];
const RE_PONYTAIL_RULE = /<RULE\[[^\]]*[\\/]+ponytail[\\/]+rules[\\/]+(?:AGENTS|GEMINI)\.md\]>/i;
const RE_ADHD_RULE = /<RULE\[[^\]]*[\\/]+i-have-adhd[\\/]+rules[\\/]+(?:AGENTS|GEMINI)\.md\]>/i;
const RE_MODE_CMD =
  /(?:^|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])(?:(\/ponytail)(?:\s+(lite|full|ultra|off))?(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(\/i-have-adhd)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(stop\s+ponytail)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(stop\s+adhd(?:\s+mode)?)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）])|(normal\s+mode)(?=$|[\s,.;:!?，。；：！？"'“”‘’「」『』()（）]))/gi;
const RE_SKILL_INVOKE_PONYTAIL = /<SKILL>[^<]*read and use the "ponytail" skill\./i;
const RE_SKILL_INVOKE_ADHD = /<SKILL>[^<]*read and use the "i-have-adhd" skill\./i;

export function parseProto(buf) {
  let i = 0;
  const out = new Map();
  if (!buf || !buf.length) return out;
  while (i < buf.length) {
    let tag = 0;
    let shift = 0;
    while (i < buf.length) {
      const b = buf[i++];
      tag |= (b & 0x7f) << shift;
      if (!(b & 0x80)) break;
      shift += 7;
    }
    const fn = tag >>> 3;
    const wt = tag & 7;
    if (fn <= 0 || fn > 10000) break;
    if (wt === 0) {
      let val = 0;
      let s = 0;
      while (i < buf.length) {
        const b = buf[i++];
        val += (b & 0x7f) * Math.pow(2, s);
        if (!(b & 0x80)) break;
        s += 7;
      }
      out.set(fn, val);
    } else if (wt === 2) {
      let len = 0;
      let s = 0;
      while (i < buf.length) {
        const b = buf[i++];
        len |= (b & 0x7f) << s;
        if (!(b & 0x80)) break;
        s += 7;
      }
      if (len < 0 || i + len > buf.length) break;
      out.set(fn, buf.subarray(i, i + len));
      i += len;
    } else if (wt === 1) {
      if (i + 8 > buf.length) break;
      out.set(fn, buf.subarray(i, i + 8));
      i += 8;
    } else if (wt === 5) {
      if (i + 4 > buf.length) break;
      out.set(fn, buf.subarray(i, i + 4));
      i += 4;
    } else {
      break;
    }
  }
  return out;
}

function statMtimeSig(filePath) {
  try {
    const st = fs.statSync(filePath, { throwIfNoEntry: false });
    return st ? `${st.mtimeMs}:${st.size}` : '0';
  } catch {
    return '0';
  }
}

export function getDbSignature(cascadeId, conversationsDir = DEFAULT_CONVERSATIONS_DIR) {
  try {
    const dbPath = path.join(conversationsDir, `${cascadeId}.db`);
    const st = fs.statSync(dbPath, { throwIfNoEntry: false });
    if (!st) return '';
    const wst = fs.statSync(`${dbPath}-wal`, { throwIfNoEntry: false });
    return `${st.mtimeMs}:${st.size}|${wst ? `${wst.mtimeMs}:${wst.size}` : '0'}`;
  } catch {
    return '';
  }
}

export function getPluginsConfigSig(configRoot = DEFAULT_GEMINI_CONFIG_DIR) {
  const parts = [statMtimeSig(path.join(configRoot, 'config.json'))];
  for (const { dir } of SESSION_MODE_PLUGINS) {
    const pDir = path.join(configRoot, 'plugins', dir);
    parts.push(statMtimeSig(path.join(pDir, 'plugin.json')));
    parts.push(statMtimeSig(path.join(pDir, 'rules', 'AGENTS.md')));
    parts.push(statMtimeSig(path.join(pDir, 'rules', 'GEMINI.md')));
  }
  return parts.join(',');
}

export function readGlobalPluginFlags(configRoot = DEFAULT_GEMINI_CONFIG_DIR) {
  let cfgPlugins = {};
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(configRoot, 'config.json'), 'utf8'));
    if (parsed && typeof parsed.plugins === 'object' && parsed.plugins) {
      cfgPlugins = parsed.plugins;
    }
  } catch {}

  const out = {};
  for (const { key, dir } of SESSION_MODE_PLUGINS) {
    const pDir = path.join(configRoot, 'plugins', dir);
    const manifestPath = path.join(pDir, 'plugin.json');
    const installed = fs.existsSync(manifestPath);
    let manifestDisabled = false;
    if (installed) {
      try {
        manifestDisabled = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))?.disabled === true;
      } catch {}
    }
    const cfgEntry = cfgPlugins[dir];
    const enabled =
      installed && (typeof cfgEntry?.enabled === 'boolean' ? cfgEntry.enabled : !manifestDisabled);
    const hasRule =
      installed &&
      (fs.existsSync(path.join(pDir, 'rules', 'AGENTS.md')) ||
        fs.existsSync(path.join(pDir, 'rules', 'GEMINI.md')));
    out[key] = { installed, enabled, hasRule };
  }
  return out;
}

export function extractUserMessageFromStepPayload(stepPayload) {
  if (!stepPayload || !stepPayload.length) return { text: '', skillTags: '' };
  try {
    const top = parseProto(Buffer.from(stepPayload));
    const f19Buf = top.get(19);
    if (!f19Buf || typeof f19Buf.length !== 'number') return { text: '', skillTags: '' };
    const f19 = parseProto(f19Buf);
    const f2 = f19.get(2);
    const text = f2 && typeof f2.length === 'number' ? Buffer.from(f2).toString('utf8').trim() : '';
    const f19Str = Buffer.from(f19Buf).toString('utf8');
    return { text, skillTags: f19Str.includes('<SKILL>') ? f19Str : '' };
  } catch {
    return { text: '', skillTags: '' };
  }
}

export function parseSessionModesState({ userRulesBlock = '', userMessages = [], globalFlags = null } = {}) {
  const flags = globalFlags || {
    ponytail: { installed: true, enabled: true, hasRule: true },
    adhd: { installed: true, enabled: true, hasRule: true }
  };
  const hasRulesBlock = typeof userRulesBlock === 'string' && userRulesBlock.length > 0;

  const initMode = (key, ruleRe) => {
    const fl = flags[key] || { installed: false, enabled: false, hasRule: false };
    if (hasRulesBlock) {
      if (!fl.enabled) return { active: false, level: '', source: 'plugin-disabled' };
      const hit = ruleRe.test(userRulesBlock);
      return { active: hit, level: key === 'ponytail' && hit ? 'full' : '', source: hit ? 'rule' : 'off' };
    }
    if (!fl.enabled) return { active: false, level: '', source: 'plugin-disabled' };
    if (fl.hasRule) return { active: true, level: key === 'ponytail' ? 'full' : '', source: 'global' };
    return { active: false, level: '', source: 'global-off' };
  };

  const ponytail = initMode('ponytail', RE_PONYTAIL_RULE);
  const adhd = initMode('adhd', RE_ADHD_RULE);

  for (let i = 0; i < userMessages.length; i++) {
    const item = userMessages[i];
    const rawText = typeof item === 'string' ? item : String(item?.text || '');
    const skillTags = typeof item === 'object' && item ? String(item.skillTags || '') : '';

    if (skillTags) {
      if (RE_SKILL_INVOKE_PONYTAIL.test(skillTags) && flags.ponytail?.enabled !== false) {
        ponytail.active = true;
        ponytail.level = ponytail.level || 'full';
        ponytail.source = 'chat-on';
      }
      if (RE_SKILL_INVOKE_ADHD.test(skillTags) && flags.adhd?.enabled !== false) {
        adhd.active = true;
        adhd.source = 'chat-on';
      }
    }

    if (!rawText) continue;
    const cleaned = rawText.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]+`/g, ' ');
    RE_MODE_CMD.lastIndex = 0;
    let m;
    while ((m = RE_MODE_CMD.exec(cleaned)) !== null) {
      if (m[1]) {
        const arg = (m[2] || '').toLowerCase();
        if (arg === 'off') {
          ponytail.active = false;
          ponytail.level = '';
          ponytail.source = 'chat-off';
        } else if (flags.ponytail?.enabled !== false) {
          ponytail.active = true;
          ponytail.level = arg || ponytail.level || 'full';
          ponytail.source = 'chat-on';
        }
      } else if (m[3]) {
        if (flags.adhd?.enabled !== false) {
          adhd.active = true;
          adhd.source = 'chat-on';
        }
      } else if (m[4]) {
        ponytail.active = false;
        ponytail.level = '';
        ponytail.source = 'chat-off';
      } else if (m[5]) {
        adhd.active = false;
        adhd.source = 'chat-off';
      } else if (m[6]) {
        ponytail.active = false;
        ponytail.level = '';
        ponytail.source = 'chat-off';
        adhd.active = false;
        adhd.source = 'chat-off';
      }
    }
  }

  return { ponytail, adhd: { active: adhd.active, source: adhd.source } };
}

export function readConversationSessionModes(db, configRoot = DEFAULT_GEMINI_CONFIG_DIR) {
  const globalFlags = readGlobalPluginFlags(configRoot);
  if (!db) {
    return parseSessionModesState({ userRulesBlock: '', userMessages: [], globalFlags });
  }
  try {
    let userRulesBlock = '';
    const genRows = db
      .prepare('SELECT substr(data, 1, 393216) AS head FROM gen_metadata ORDER BY idx DESC LIMIT 8')
      .all();
    for (let i = 0; i < genRows.length; i++) {
      const head = genRows[i]?.head;
      if (!head || !head.length) continue;
      const buf = Buffer.from(head);
      const sIdx = buf.indexOf('<user_rules>');
      if (sIdx < 0) continue;
      const eIdx = buf.indexOf('</user_rules>', sIdx);
      if (eIdx > sIdx) {
        userRulesBlock = buf.subarray(sIdx, eIdx + 13).toString('utf8');
        break;
      }
    }
    const uRows = db.prepare('SELECT step_payload FROM steps WHERE step_type = 14 ORDER BY idx ASC').all();
    const userMessages = uRows.map((r) => extractUserMessageFromStepPayload(r.step_payload));
    return parseSessionModesState({ userRulesBlock, userMessages, globalFlags });
  } catch {
    return null;
  }
}

export function createSessionModesReader({
  configRoot = DEFAULT_GEMINI_CONFIG_DIR,
  conversationsDir = DEFAULT_CONVERSATIONS_DIR
} = {}) {
  const modesCache = new Map();
  let cachedPluginsSig = '';
  let cachedPluginsSigAtMs = 0;

  function getCachedPluginsSig() {
    const now = Date.now();
    if (cachedPluginsSig && now - cachedPluginsSigAtMs < PLUGINS_SIG_TTL_MS) {
      return cachedPluginsSig;
    }
    cachedPluginsSig = getPluginsConfigSig(configRoot);
    cachedPluginsSigAtMs = now;
    return cachedPluginsSig;
  }

  function getSessionModes(cid, dirOverride = conversationsDir) {
    const cleanCid = String(cid || '').trim().toLowerCase();
    if (!UUID_RE.test(cleanCid)) return null;
    const convDir = dirOverride || conversationsDir;
    const dbSig = getDbSignature(cleanCid, convDir);
    const plgSig = getCachedPluginsSig();
    const sig = `${cleanCid}@${dbSig || 'empty'}|${plgSig}`;
    const hit = modesCache.get(cleanCid);
    if (hit && hit.sig === sig) return { sig, modes: hit.modes };

    const dbPath = path.join(convDir, `${cleanCid}.db`);
    let modes = null;
    if (!fs.existsSync(dbPath) || !DatabaseSync) {
      modes = readConversationSessionModes(null, configRoot);
    } else {
      let db = null;
      try {
        db = new DatabaseSync(dbPath, { readOnly: true, timeout: 200 });
        modes = readConversationSessionModes(db, configRoot);
      } catch {
        return hit ? { sig: hit.sig, modes: hit.modes } : null;
      } finally {
        try {
          db?.close();
        } catch {}
      }
    }
    if (!modes) return null;
    if (modesCache.size > 30) {
      const oldest = modesCache.keys().next().value;
      if (oldest) modesCache.delete(oldest);
    }
    modesCache.set(cleanCid, { sig, modes });
    return { sig, modes };
  }

  return { getSessionModes, conversationsDir };
}
