#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

is_supported_node() {
  candidate="$1"
  [ -n "$candidate" ] || return 1
  [ -x "$candidate" ] || return 1
  "$candidate" -e '
    const [major, minor] = process.versions.node.split(".").map((n) => Number.parseInt(n, 10) || 0);
    process.exit(major > 22 || (major === 22 && minor >= 13) ? 0 : 1);
  ' >/dev/null 2>&1
}

find_node() {
  if sys_node=$(command -v node 2>/dev/null || true); then
    if is_supported_node "$sys_node"; then
      printf '%s\n' "$sys_node"
      return 0
    fi
  fi

  mac_agy_node="$HOME/Library/Application Support/Antigravity/bin/agy-node"
  if is_supported_node "$mac_agy_node"; then
    printf '%s\n' "$mac_agy_node"
    return 0
  fi

  xdg_config="${XDG_CONFIG_HOME:-$HOME/.config}"
  linux_agy_node="$xdg_config/Antigravity/bin/agy-node"
  if is_supported_node "$linux_agy_node"; then
    printf '%s\n' "$linux_agy_node"
    return 0
  fi

  return 1
}

NODE_BIN=$(find_node || true)
if [ -z "$NODE_BIN" ]; then
  printf '%s\n' "错误：未找到可用的 Node.js >= 22.13（也未找到 Antigravity 内置 agy-node）。" >&2
  printf '%s\n' "请先安装 Node.js >= 22.13 或确认 Antigravity 已正确安装后重试。" >&2
  exit 1
fi

exec "$NODE_BIN" "$SCRIPT_DIR/scripts/uninstall.mjs" "$@"
