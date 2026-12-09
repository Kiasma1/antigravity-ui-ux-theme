"""Antigravity 会话标题中文化工具（三处无损同步 + 完整备份回滚 + 全对话 Stop Hook 自动兜底）."""
from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE_DIR = Path(os.environ.get("ANTIGRAVITY_DATA_DIR") or (Path.home() / ".gemini" / "antigravity"))
SCRIPTS_DIR = BASE_DIR / "scripts"
DB_PATH = BASE_DIR / "conversation_summaries.db"
ANN_DIR = BASE_DIR / "annotations"
HUB_PB_PATH = BASE_DIR / "agyhub_summaries_proto.pb"
BACKUP_ROOT = BASE_DIR / "title_backups"
PENDING_PATH = SCRIPTS_DIR / "pending_zh_titles.json"
HOOK_LOG_PATH = SCRIPTS_DIR / "title_zh_hook.log"

CJK_RE = re.compile(r"[\u4e00-\u9fff]")


# --- Process guard ---

def find_running_antigravity_procs() -> list[str]:
    """Return list of running Antigravity/language_server process lines."""
    if os.name == "nt":
        out = subprocess.check_output(
            ["tasklist", "/FO", "CSV", "/NH"],
            text=True,
            encoding="gbk",
            errors="replace",
        )
        hits: list[str] = []
        for line in out.splitlines():
            low = line.lower()
            if '"antigravity.exe"' in low or '"language_server' in low:
                hits.append(line.strip())
        return hits
    try:
        out = subprocess.check_output(["ps", "-eo", "pid,comm"], text=True, errors="replace")
    except Exception:
        return []
    return [
        line.strip()
        for line in out.splitlines()
        if "antigravity" in line.lower() or "language_server" in line.lower()
    ]


# --- Protobuf wire-format lossless parser/encoder ---

def encode_varint(value: int) -> bytes:
    if value < 0:
        value &= (1 << 64) - 1
    out = bytearray()
    while True:
        b = value & 0x7F
        value >>= 7
        if value:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def decode_varint(buf: bytes, idx: int) -> tuple[int, int]:
    val = 0
    shift = 0
    while True:
        b = buf[idx]
        idx += 1
        val |= (b & 0x7F) << shift
        if not (b & 0x80):
            return val, idx
        shift += 7


def parse_pb(buf: bytes) -> list[tuple[int, int, int | bytes]]:
    idx = 0
    end = len(buf)
    fields: list[tuple[int, int, int | bytes]] = []
    while idx < end:
        tag, idx = decode_varint(buf, idx)
        fnum = tag >> 3
        wtype = tag & 7
        if wtype == 0:
            v, idx = decode_varint(buf, idx)
            fields.append((fnum, wtype, v))
        elif wtype == 1:
            fields.append((fnum, wtype, buf[idx : idx + 8]))
            idx += 8
        elif wtype == 2:
            ln, idx = decode_varint(buf, idx)
            fields.append((fnum, wtype, buf[idx : idx + ln]))
            idx += ln
        elif wtype == 5:
            fields.append((fnum, wtype, buf[idx : idx + 4]))
            idx += 4
        else:
            raise ValueError(f"Unsupported protobuf wire type {wtype} at offset {idx}")
    return fields


def encode_pb(fields: list[tuple[int, int, int | bytes]]) -> bytes:
    parts: list[bytes] = []
    for fnum, wtype, val in fields:
        parts.append(encode_varint((fnum << 3) | wtype))
        if wtype == 0:
            assert isinstance(val, int)
            parts.append(encode_varint(val))
        elif wtype in (1, 5):
            assert isinstance(val, bytes)
            parts.append(val)
        elif wtype == 2:
            assert isinstance(val, bytes)
            parts.append(encode_varint(len(val)))
            parts.append(val)
        else:
            raise ValueError(f"Unsupported wire type {wtype}")
    return b"".join(parts)


def _replace_field_bytes(
    fields: list[tuple[int, int, int | bytes]], target_fnum: int, new_bytes: bytes
) -> list[tuple[int, int, int | bytes]]:
    replaced = False
    out: list[tuple[int, int, int | bytes]] = []
    for fnum, wtype, val in fields:
        if fnum == target_fnum and wtype == 2:
            out.append((fnum, 2, new_bytes))
            replaced = True
        else:
            out.append((fnum, wtype, val))
    if not replaced:
        out.insert(0, (target_fnum, 2, new_bytes))
    return out


def update_raw_summary_title(blob: bytes, new_title: str) -> bytes:
    fields = parse_pb(blob)
    assert encode_pb(fields) == blob, "raw_summary lossless round-trip check failed"
    title_bytes = new_title.encode("utf-8")
    out: list[tuple[int, int, int | bytes]] = []
    replaced_top = False
    for fnum, wtype, val in fields:
        if fnum == 1 and wtype == 2:
            out.append((1, 2, title_bytes))
            replaced_top = True
        elif fnum == 15 and wtype == 2 and isinstance(val, bytes) and len(val) > 0:
            sub = parse_pb(val)
            assert encode_pb(sub) == val, "raw_summary field 15 round-trip failed"
            sub = _replace_field_bytes(sub, 1, title_bytes)
            out.append((15, 2, encode_pb(sub)))
        else:
            out.append((fnum, wtype, val))
    if not replaced_top:
        out.insert(0, (1, 2, title_bytes))
    return encode_pb(out)


def extract_raw_summary_title(blob: bytes) -> tuple[str, str]:
    top_t = ""
    ann_t = ""
    for fnum, wtype, val in parse_pb(blob):
        if fnum == 1 and wtype == 2 and isinstance(val, bytes):
            top_t = val.decode("utf-8", errors="replace")
        elif fnum == 15 and wtype == 2 and isinstance(val, bytes) and len(val) > 0:
            for sf, swt, sval in parse_pb(val):
                if sf == 1 and swt == 2 and isinstance(sval, bytes):
                    ann_t = sval.decode("utf-8", errors="replace")
    return top_t, ann_t


# --- pbtxt & atomic file helpers ---

def escape_pbtxt_string(s: str) -> str:
    return s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\r", "")


def update_pbtxt_title(text: str, new_title: str) -> str:
    escaped = escape_pbtxt_string(new_title)
    pat = re.compile(r'(^|\s)title:"((?:\\.|[^"\\])*)"')
    m = pat.search(text)
    if m:
        start, end = m.span()
        prefix = m.group(1)
        return text[:start] + f'{prefix}title:"{escaped}"' + text[end:]
    return f'title:"{escaped}"  ' + text


def atomic_write_bytes(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=str(path.parent), prefix=path.name + ".tmp.")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.remove(tmp_name)
        raise


def log_hook(msg: str) -> None:
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}\n"
    try:
        HOOK_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
        # Keep log bounded (~200 KB)
        if HOOK_LOG_PATH.exists() and HOOK_LOG_PATH.stat().st_size > 200_000:
            tail = HOOK_LOG_PATH.read_text(encoding="utf-8", errors="replace").splitlines()[-200:]
            HOOK_LOG_PATH.write_text("\n".join(tail) + "\n", encoding="utf-8")
        with HOOK_LOG_PATH.open("a", encoding="utf-8") as f:
            f.write(line)
    except Exception:
        pass


# --- Full-conversation context reader & DeepSeek / deep_translator ---

def read_full_conversation_context(cid: str) -> dict | None:
    """Read summary metadata + ALL chunks of user & agent text from conversation_summaries.db (read-only)."""
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True, timeout=10)
    try:
        row = con.execute(
            """SELECT title, workspace_uris, parent_conversation_id, nesting_depth, step_count
               FROM conversation_summaries WHERE conversation_id=?""",
            (cid,),
        ).fetchone()
        if not row:
            return None
        title, ws, parent_id, depth, steps = row
        chunks = con.execute(
            """SELECT chunk_index, user_body, agent_body
               FROM conversations_fts
               WHERE conversation_id=? AND chunk_index>=0
               ORDER BY chunk_index ASC""",
            (cid,),
        ).fetchall()
    finally:
        con.close()

    user_parts = [(c[1] or "").strip() for c in chunks if (c[1] or "").strip()]
    agent_parts = [(c[2] or "").strip() for c in chunks if (c[2] or "").strip()]
    all_user = "\n".join(user_parts)
    if len(all_user) > 2600:
        all_user = all_user[:1400] + "\n...[中间省略]...\n" + all_user[-1000:]
    all_agent = re.sub(r"\s+", " ", "\n".join(agent_parts))
    agent_head = all_agent[:260]
    agent_tail = all_agent[-360:] if len(all_agent) > 360 else ""
    return {
        "cid": cid,
        "title": title or "",
        "workspace": ws or "",
        "parent_id": parent_id or "",
        "depth": depth or 0,
        "steps": steps or 0,
        "chunk_count": len(chunks),
        "user_text": all_user,
        "agent_head": agent_head,
        "agent_tail": agent_tail,
    }


def _clean_generated_title(raw: str) -> str:
    s = raw.strip().splitlines()[0].strip()
    s = s.strip('"\'“”‘’《》【】` ')
    s = re.sub(r"^(?:中文)?标题[:：]\s*", "", s).strip()
    if len(s) > 32:
        s = s[:32].rstrip("，。、：；-— ")
    return s


def generate_chinese_title(ctx: dict) -> tuple[str, str]:
    """Generate accurate Chinese title using ALL chunks via DeepSeek, falling back to deep_translator."""
    old_title = ctx["title"]
    api_key = os.environ.get("DEEPSEEK_API_KEY", "").strip()
    if api_key:
        prompt = (
            "你负责为 AI 编程助手的历史会话起一个精准、简洁的简体中文侧边栏标题。\n"
            "要求：\n"
            "1. 必须通读下面提供的【全部对话】内容（注意中后段可能展开了真正的核心主题或最终产出，不要只看开头或盲目直译原英文标题）。\n"
            "2. 长度 8–22 个字左右，使用简体中文，保留常见技术/产品英文专有名词（如 Blender、Flutter、GGUF、PSD、iPhone、HTTP 400、pH、Skill 等）。\n"
            "3. 仅输出最终标题一行文字，不要加引号、序号、标点后缀或任何解释。\n\n"
            f"【原英文标题】{old_title}\n"
            f"【工作区】{ctx['workspace']}\n"
            f"【用户全部提问】\n{ctx['user_text']}\n\n"
            f"【助手首段结论】{ctx['agent_head']}\n"
            f"【助手末段结论】{ctx['agent_tail']}\n"
        )
        payload = json.dumps(
            {
                "model": "deepseek-chat",
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2,
                "max_tokens": 64,
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            "https://api.deepseek.com/chat/completions",
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cand = _clean_generated_title(data["choices"][0]["message"]["content"])
            if cand and CJK_RE.search(cand):
                return cand, "deepseek"
        except Exception as e:
            log_hook(f"deepseek failed for {ctx['cid'][:8]}: {e}")

    # Fallback: deep_translator (only translates old_title)
    try:
        from deep_translator import GoogleTranslator

        cand = _clean_generated_title(GoogleTranslator(source="auto", target="zh-CN").translate(old_title))
        if cand and CJK_RE.search(cand):
            return cand, "deep_translator"
    except Exception as e:
        log_hook(f"deep_translator failed for {ctx['cid'][:8]}: {e}")

    return "", "failed"


# --- Pending queue helpers ---

def load_pending() -> dict[str, dict]:
    if not PENDING_PATH.exists():
        return {}
    try:
        data = json.loads(PENDING_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def save_pending(data: dict[str, dict]) -> None:
    atomic_write_bytes(PENDING_PATH, json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8"))


def process_one_hook_target(cid: str, delay_sec: float = 4.0) -> None:
    """Detached background worker invoked by Stop hook."""
    if delay_sec > 0:
        time.sleep(delay_sec)

    ctx = read_full_conversation_context(cid)
    # Auto-titler sometimes finishes a few seconds after turn 1 ends; retry once if title is still empty.
    if ctx and not ctx["title"].strip():
        time.sleep(6.0)
        ctx = read_full_conversation_context(cid)

    if not ctx:
        return
    if ctx["parent_id"] or ctx["depth"] > 0:
        return
    old_title = ctx["title"].strip()
    if not old_title or CJK_RE.search(old_title):
        return

    ann_path = ANN_DIR / f"{cid}.pbtxt"
    if not ann_path.exists():
        return
    ann_txt = ann_path.read_text(encoding="utf-8", errors="replace")
    if "archived:true" in ann_txt:
        return

    pending = load_pending()
    prev = pending.get(cid)
    # Skip if already translated for this same title & chunk count (re-translate only if conversation grew into new chunks)
    if prev and prev.get("old_title") == old_title and prev.get("chunk_count", 0) >= ctx["chunk_count"]:
        return

    zh_title, engine = generate_chinese_title(ctx)
    if not zh_title:
        log_hook(f"skip {cid[:8]} ({old_title!r}): all translators failed")
        return

    # 1. Immediately update annotations/<cid>.pbtxt (safe while running; not overwritten by language_server)
    new_ann_txt = update_pbtxt_title(ann_txt, zh_title)
    atomic_write_bytes(ann_path, new_ann_txt.encode("utf-8"))

    # 2. Queue for offline sync into conversation_summaries.db + agyhub_summaries_proto.pb on next launch
    pending = load_pending()
    pending[cid] = {
        "zh_title": zh_title,
        "old_title": old_title,
        "chunk_count": ctx["chunk_count"],
        "engine": engine,
        "updated_at": datetime.datetime.now().isoformat(timespec="seconds"),
    }
    save_pending(pending)
    log_hook(f"queued {cid[:8]} [{engine}] chunks={ctx['chunk_count']}: {old_title!r} -> {zh_title!r}")


def handle_stop_hook() -> None:
    """Fast non-blocking Stop hook entrypoint (<50ms): spawns detached background worker and outputs {}."""
    try:
        raw_in = sys.stdin.read()
        payload = json.loads(raw_in) if raw_in.strip() else {}
    except Exception:
        payload = {}
    cid = str(payload.get("conversationId") or "").strip()
    if cid:
        log_hook(f"stop_hook fired for {cid[:8]}")
        creationflags = 0
        if os.name == "nt":
            creationflags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW
        try:
            subprocess.Popen(
                [sys.executable, str(Path(__file__).resolve()), "--translate-one", cid],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                close_fds=True,
                creationflags=creationflags,
            )
        except Exception as e:
            log_hook(f"spawn failed for {cid[:8]}: {e}")
    # Always allow agent turn to finish immediately without blocking
    sys.stdout.write("{}\n")
    sys.stdout.flush()


# --- Backup & Restore ---

def create_backup(label: str = "manual") -> Path:
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    bdir = BACKUP_ROOT / f"backup_{ts}_{label}"
    bdir.mkdir(parents=True, exist_ok=True)

    src_con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True, timeout=15)
    dst_con = sqlite3.connect(str(bdir / "conversation_summaries.db"))
    try:
        src_con.backup(dst_con)
    finally:
        dst_con.close()
        src_con.close()

    if HUB_PB_PATH.exists():
        shutil.copy2(HUB_PB_PATH, bdir / "agyhub_summaries_proto.pb")

    shutil.copytree(ANN_DIR, bdir / "annotations")

    restore_py = bdir / "restore.py"
    restore_py.write_text(
        f'''"""一键回滚到此备份快照（请先彻底退出 Antigravity 与 language_server 后再运行）."""
import shutil, sqlite3
from pathlib import Path

BDIR = Path(__file__).resolve().parent
BASE = Path(r"{BASE_DIR}")

ann_dst = BASE / "annotations"
for p in (BDIR / "annotations").glob("*.pbtxt"):
    shutil.copy2(p, ann_dst / p.name)

src = sqlite3.connect(str(BDIR / "conversation_summaries.db"))
dst = sqlite3.connect(str(BASE / "conversation_summaries.db"), timeout=15)
try:
    src.backup(dst)
    try:
        dst.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    except sqlite3.OperationalError:
        pass
finally:
    dst.close()
    src.close()

if (BDIR / "agyhub_summaries_proto.pb").exists():
    shutil.copy2(BDIR / "agyhub_summaries_proto.pb", BASE / "agyhub_summaries_proto.pb")

print("回滚完成，备份源：", BDIR)
''',
        encoding="utf-8",
    )
    return bdir


# --- Apply renames to all 3 stores ---

def apply_renames(mapping: dict[str, str], do_backup: bool = True, backup_label: str = "rename") -> dict:
    if not mapping:
        return {"requested": 0, "ann_updated": 0, "db_updated": 0, "fts_updated": 0, "hub_updated": 0, "backup": None, "verify_errors": []}

    bdir = create_backup(backup_label) if do_backup else None

    # 1. Update annotations/*.pbtxt
    ann_updated = 0
    for cid, new_title in mapping.items():
        ann_path = ANN_DIR / f"{cid}.pbtxt"
        if ann_path.exists():
            old_txt = ann_path.read_text(encoding="utf-8")
            new_txt = update_pbtxt_title(old_txt, new_title)
            atomic_write_bytes(ann_path, new_txt.encode("utf-8"))
            ann_updated += 1

    # 2. Update conversation_summaries.db (conversation_summaries + conversations_fts)
    db_updated = 0
    fts_updated = 0
    con = sqlite3.connect(str(DB_PATH), timeout=15)
    try:
        cur = con.cursor()
        for cid, new_title in mapping.items():
            row = cur.execute(
                "SELECT title, preview, raw_summary FROM conversation_summaries WHERE conversation_id=?",
                (cid,),
            ).fetchone()
            if not row:
                continue
            old_title, old_preview, raw_blob = row
            new_preview = new_title if (old_preview == old_title or not old_preview) else old_preview
            new_blob = update_raw_summary_title(raw_blob, new_title) if raw_blob else raw_blob
            cur.execute(
                "UPDATE conversation_summaries SET title=?, preview=?, raw_summary=? WHERE conversation_id=?",
                (new_title, new_preview, new_blob, cid),
            )
            db_updated += 1

            fts_rows = cur.execute(
                "SELECT rowid FROM conversations_fts WHERE conversation_id=? AND chunk_index=-1",
                (cid,),
            ).fetchall()
            for (rid,) in fts_rows:
                cur.execute("UPDATE conversations_fts SET title=? WHERE rowid=?", (new_title, rid))
                fts_updated += 1
        con.commit()
        try:
            cur.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        except sqlite3.OperationalError:
            pass
    finally:
        con.close()

    # 3. Update agyhub_summaries_proto.pb
    hub_updated = 0
    if HUB_PB_PATH.exists():
        hub_raw = HUB_PB_PATH.read_bytes()
        top_fields = parse_pb(hub_raw)
        assert encode_pb(top_fields) == hub_raw, "agyhub_summaries_proto.pb round-trip check failed"
        new_top: list[tuple[int, int, int | bytes]] = []
        for fnum, wtype, val in top_fields:
            if fnum == 1 and wtype == 2 and isinstance(val, bytes):
                entry_fields = parse_pb(val)
                assert encode_pb(entry_fields) == val, "agyhub entry round-trip check failed"
                entry_cid = None
                for sf, swt, sval in entry_fields:
                    if sf == 1 and swt == 2 and isinstance(sval, bytes):
                        entry_cid = sval.decode("utf-8", errors="replace")
                        break
                if entry_cid in mapping:
                    new_title = mapping[entry_cid]
                    new_entry_fields: list[tuple[int, int, int | bytes]] = []
                    for sf, swt, sval in entry_fields:
                        if sf == 2 and swt == 2 and isinstance(sval, bytes):
                            new_entry_fields.append((2, 2, update_raw_summary_title(sval, new_title)))
                            hub_updated += 1
                        else:
                            new_entry_fields.append((sf, swt, sval))
                    new_top.append((1, 2, encode_pb(new_entry_fields)))
                else:
                    new_top.append((fnum, wtype, val))
            else:
                new_top.append((fnum, wtype, val))
        if hub_updated > 0:
            atomic_write_bytes(HUB_PB_PATH, encode_pb(new_top))

    # 4. Read-back verification
    verify_errors: list[str] = []
    con_ro = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True, timeout=15)
    try:
        for cid, expected in mapping.items():
            row = con_ro.execute(
                "SELECT title, raw_summary FROM conversation_summaries WHERE conversation_id=?",
                (cid,),
            ).fetchone()
            if not row or row[0] != expected:
                verify_errors.append(f"db title mismatch for {cid}: got {row[0] if row else None!r}")
            elif row[1]:
                t1, t15 = extract_raw_summary_title(row[1])
                if t1 != expected or (t15 and t15 != expected):
                    verify_errors.append(f"raw_summary mismatch for {cid}: top={t1!r}, f15={t15!r}")
            ann_path = ANN_DIR / f"{cid}.pbtxt"
            if ann_path.exists():
                ann_txt = ann_path.read_text(encoding="utf-8")
                if f'title:"{escape_pbtxt_string(expected)}"' not in ann_txt:
                    verify_errors.append(f"pbtxt mismatch for {cid}")
    finally:
        con_ro.close()

    return {
        "requested": len(mapping),
        "ann_updated": ann_updated,
        "db_updated": db_updated,
        "fts_updated": fts_updated,
        "hub_updated": hub_updated,
        "backup": str(bdir) if bdir else None,
        "verify_errors": verify_errors,
    }


def find_active_english_cids() -> list[str]:
    """Return active (non-archived, top-level) conversation IDs whose title has no CJK."""
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True, timeout=10)
    try:
        rows = con.execute(
            """SELECT conversation_id, title FROM conversation_summaries
               WHERE parent_conversation_id='' AND nesting_depth=0 AND title != ''
               ORDER BY last_modified_time DESC"""
        ).fetchall()
    finally:
        con.close()
    out: list[str] = []
    for cid, title in rows:
        if CJK_RE.search(title):
            continue
        ann = ANN_DIR / f"{cid}.pbtxt"
        if not ann.exists():
            continue
        if "archived:true" in ann.read_text(encoding="utf-8", errors="replace"):
            continue
        out.append(cid)
    return out


def sync_pending_offline() -> int:
    """Pre-launch offline sync: flushes pending_zh_titles.json AND catches up to 5 missed English titles."""
    if find_running_antigravity_procs():
        return 0
    pending = load_pending()
    mapping: dict[str, str] = {
        cid: info["zh_title"]
        for cid, info in pending.items()
        if isinstance(info, dict) and info.get("zh_title")
    }
    # Catch-all for any active English titles missed by Stop hook (bounded to 8s total so launch stays snappy)
    deadline = time.time() + 8.0
    caught = 0
    for cid in find_active_english_cids():
        if cid in mapping:
            continue
        if caught >= 5 or time.time() > deadline:
            break
        ctx = read_full_conversation_context(cid)
        if not ctx:
            continue
        zh, engine = generate_chinese_title(ctx)
        if zh:
            mapping[cid] = zh
            caught += 1
            log_hook(f"pre-launch caught {cid[:8]} [{engine}]: {ctx['title']!r} -> {zh!r}")
    if not mapping:
        return 0
    res = apply_renames(mapping, do_backup=False, backup_label="auto_sync")
    if not res["verify_errors"]:
        save_pending({})
        log_hook(f"pre-launch offline synced {res['db_updated']} titles cleanly (caught={caught}).")
    else:
        log_hook(f"pre-launch sync verify errors: {res['verify_errors']}")
    return res["db_updated"]


def self_check() -> None:
    if HUB_PB_PATH.exists():
        raw = HUB_PB_PATH.read_bytes()
        assert encode_pb(parse_pb(raw)) == raw, "agyhub_summaries_proto.pb round-trip failed"
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True, timeout=15)
    try:
        rows = con.execute("SELECT conversation_id, raw_summary FROM conversation_summaries WHERE raw_summary IS NOT NULL").fetchall()
        for cid, blob in rows:
            assert encode_pb(parse_pb(blob)) == blob, f"raw_summary round-trip failed for {cid}"
        print(f"SELF_CHECK_OK: verified {len(rows)} raw_summary blobs + agyhub_summaries_proto.pb lossless round-trip.")
    finally:
        con.close()


def wait_until_antigravity_closed() -> bool:
    while True:
        procs = find_running_antigravity_procs()
        if not procs:
            return True
        print(f"\n[提示] 检测到仍有 {len(procs)} 个 Antigravity / language_server 进程在运行：")
        for p in procs[:8]:
            print("  ", p)
        if len(procs) > 8:
            print(f"  ... 共 {len(procs)} 个")
        ans = input("\n请先退出 Antigravity，或输入 K 自动结束残留进程 / 回车重新检测 / Q 取消: ").strip().lower()
        if ans == "q":
            return False
        if ans == "k":
            for img in ("Antigravity.exe", "language_server.exe"):
                subprocess.run(["taskkill", "/F", "/IM", img], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            time.sleep(2)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--self-check", action="store_true")
    ap.add_argument("--hook-stop", action="store_true", help="Antigravity Stop hook non-blocking entrypoint")
    ap.add_argument("--translate-one", type=str, metavar="CID", help="Detached worker: translate one conversation using all chunks")
    ap.add_argument("--delay", type=float, default=4.0, help="Delay seconds before reading DB in --translate-one")
    ap.add_argument("--dry-translate", type=str, metavar="CID", help="Dry-run full-conversation Chinese title generation (read-only)")
    ap.add_argument("--sync-pending", action="store_true", help="Pre-launch offline flush of pending_zh_titles.json")
    ap.add_argument("--single", nargs=2, metavar=("CID", "NEW_TITLE"))
    ap.add_argument("--apply-json", type=str, help="Path to JSON file mapping {cid: new_title}")
    ap.add_argument("--no-backup", action="store_true")
    ap.add_argument("--offline", action="store_true", help="Refuse to write if Antigravity/language_server is running")
    ap.add_argument("--interactive-offline", action="store_true", help="Wait/prompt until Antigravity exits before writing")
    ap.add_argument("--pause", action="store_true", help="Wait for Enter before exiting")
    ap.add_argument("--label", type=str, default="rename")
    args = ap.parse_args()

    try:
        if args.self_check:
            self_check()
            return

        if args.hook_stop:
            handle_stop_hook()
            return

        if args.translate_one:
            process_one_hook_target(args.translate_one, delay_sec=args.delay)
            return

        if args.dry_translate:
            ctx = read_full_conversation_context(args.dry_translate)
            if not ctx:
                print("Conversation not found:", args.dry_translate, file=sys.stderr)
                sys.exit(1)
            zh, engine = generate_chinese_title(ctx)
            print(json.dumps({"cid": ctx["cid"], "chunks": ctx["chunk_count"], "old_title": ctx["title"], "zh_title": zh, "engine": engine}, ensure_ascii=False, indent=2))
            if not zh:
                sys.exit(1)
            return

        if args.sync_pending:
            sync_pending_offline()
            return

        if args.interactive_offline:
            if not wait_until_antigravity_closed():
                print("已取消，未修改任何文件。")
                return
        elif args.offline:
            procs = find_running_antigravity_procs()
            if procs:
                print("BLOCKED: 检测到 Antigravity 或 language_server 仍在运行，请先彻底退出后再执行：", file=sys.stderr)
                for p in procs:
                    print("  ", p, file=sys.stderr)
                sys.exit(2)

        if args.single:
            cid, new_title = args.single
            res = apply_renames({cid: new_title}, do_backup=not args.no_backup, backup_label=args.label)
            print(json.dumps(res, ensure_ascii=False, indent=2))
            if res["verify_errors"]:
                sys.exit(1)
            return

        if args.apply_json:
            mapping = json.loads(Path(args.apply_json).read_text(encoding="utf-8"))
            # Also merge any queued pending titles
            pending = load_pending()
            for cid, info in pending.items():
                if cid not in mapping and isinstance(info, dict) and info.get("zh_title"):
                    mapping[cid] = info["zh_title"]
            res = apply_renames(mapping, do_backup=not args.no_backup, backup_label=args.label)
            print(json.dumps(res, ensure_ascii=False, indent=2))
            if res["verify_errors"]:
                sys.exit(1)
            if pending:
                save_pending({k: v for k, v in pending.items() if k not in mapping})
            print(f"\n[完成] 共离线改名并校验通过 {res['db_updated']} 条会话！备份与回滚脚本位于：\n  {res['backup']}")
            print("现在双击桌面 Antigravity 快捷方式重新打开即可看到全部中文标题。")
            return

        ap.print_help()
    finally:
        if args.pause:
            input("\n按回车键关闭窗口...")


if __name__ == "__main__":
    main()
