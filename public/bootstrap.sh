#!/usr/bin/env bash
#
# bin/bootstrap-macos.sh — One-command macOS bootstrap for Egregore + Rex + harnesses.
#
# Designed to run standalone on a brand-new MacBook Pro (zero prior installs),
# either via curl or directly from a checkout:
#
#   curl -fsSL https://egregore.xyz/bootstrap | bash -s -- --all
#   curl -fsSL https://egregore.xyz/bootstrap | bash -s -- --all --org acme-org/egregore
#   bash bin/bootstrap-macos.sh --check
#   bash bin/bootstrap-macos.sh --all --dry-run
#
# Compatible with macOS stock /bin/bash (3.2+). Idempotent: safe to re-run.

set -euo pipefail

# ── Configuration & Defaults ───────────────────────────────────────

MIN_DISK_GB=5
WARN_DISK_GB=15
MIN_NODE_MAJOR=22
MIN_PYTHON_MINOR=11

MODE_CHECK=0
MODE_DRY_RUN=0
ASSUME_YES=0
FORCE_DISK=0
SKIP_AUTH=0
VERBOSE=0
UPGRADE_EXISTING=1
WITH_REX=""            # "" = ask/default, "1" = install, "0" = skip
CLAUDE_VIA="native"    # "native" (auto-updates) or "brew" (cask)
HARNESSES_ARG=""       # comma-separated: claude,codex,agy,pi,none,all
ORG_REPO=""            # --org owner/repo (join / hydrate existing org)
LINK_ALL=0             # --link (discover & link all your Egregores + projects)
CREATE_NEW=0           # --new (launch create-egregore --open)
WORKSPACE_DIR="${HOME}/dev"

SUDO_KEEPALIVE_PID=""
SUDO_CACHED=0
ACTIVE_SPINNER_PID=""
LOG_FILE="/tmp/egregore-bootstrap-$(date +%Y%m%d-%H%M%S).log"
STEP_TMP_DIR=""
SUPPRESS_CLT_ERR=0
CLT_HEALED_ONCE=0
FAILED_LABELS=()
FAILED_HINTS=()
LINKED_PATHS=()
START_EPOCH="$(date +%s)"

# ── Palette & TUI Primitives ───────────────────────────────────────

IS_TTY=0
if [ -t 1 ]; then IS_TTY=1; fi

if [ "$IS_TTY" = "1" ] && [ -z "${NO_COLOR:-}" ]; then
  C_RESET=$'\033[0m'
  C_BOLD=$'\033[1m'
  C_DIM=$'\033[2m'
  C_RED=$'\033[31m'
  C_GREEN=$'\033[32m'
  C_YELLOW=$'\033[33m'
  C_CYAN=$'\033[36m'
  C_WHITE=$'\033[37m'
else
  C_RESET="" C_BOLD="" C_DIM="" C_RED="" C_GREEN="" C_YELLOW="" C_CYAN="" C_WHITE=""
fi

RULE_70="──────────────────────────────────────────────────────────────────────"

box_top() { printf '  %s┌%s┐%s\n' "$C_DIM" "$RULE_70" "$C_RESET"; }
box_sep() { printf '  %s├%s┤%s\n' "$C_DIM" "$RULE_70" "$C_RESET"; }
box_bot() { printf '  %s└%s┘%s\n' "$C_DIM" "$RULE_70" "$C_RESET"; }

# Print a 72-char framed row with optional right-aligned subtle label.
# Inner text width is 66 chars (2 spaces padding left & right).
box_row() {
  local left="${1:-}" right="${2:-}" left_style="${3:-}" right_style="${4:-$C_DIM}"
  local l_len=${#left} r_len=${#right} pad=0
  if [ -n "$right" ]; then
    pad=$((66 - l_len - r_len))
    [ "$pad" -lt 1 ] && pad=1
    printf '  %s│%s  %s%s%s%*s%s%s%s  %s│%s\n' \
      "$C_DIM" "$C_RESET" \
      "$left_style" "$left" "$C_RESET" \
      "$pad" "" \
      "$right_style" "$right" "$C_RESET" \
      "$C_DIM" "$C_RESET"
  else
    pad=$((66 - l_len))
    [ "$pad" -lt 0 ] && pad=0
    printf '  %s│%s  %s%s%s%*s  %s│%s\n' \
      "$C_DIM" "$C_RESET" \
      "$left_style" "$left" "$C_RESET" \
      "$pad" "" \
      "$C_DIM" "$C_RESET"
  fi
}

section() {
  printf '\n  %s%s%s\n' "$C_BOLD" "$1" "$C_RESET"
}

row_ok() {
  local label="$1" detail="${2:-}"
  if [ -n "$detail" ]; then
    printf '    %s✓%s  %-22s %s%s%s\n' "$C_GREEN" "$C_RESET" "$label" "$C_DIM" "$detail" "$C_RESET"
  else
    printf '    %s✓%s  %s\n' "$C_GREEN" "$C_RESET" "$label"
  fi
}

row_warn() {
  local label="$1" detail="${2:-}"
  if [ -n "$detail" ]; then
    printf '    %s⚠%s  %-22s %s%s%s\n' "$C_YELLOW" "$C_RESET" "$label" "$C_DIM" "$detail" "$C_RESET"
  else
    printf '    %s⚠%s  %s\n' "$C_YELLOW" "$C_RESET" "$label"
  fi
}

row_err() {
  local label="$1" detail="${2:-}"
  if [ -n "$detail" ]; then
    printf '    %s✗%s  %-22s %s\n' "$C_RED" "$C_RESET" "$label" "$detail" >&2
  else
    printf '    %s✗%s  %s\n' "$C_RED" "$C_RESET" "$label" >&2
  fi
}

row_info() {
  local label="$1" detail="${2:-}"
  if [ -n "$detail" ]; then
    printf '    %s◦%s  %-22s %s%s%s\n' "$C_CYAN" "$C_RESET" "$label" "$C_DIM" "$detail" "$C_RESET"
  else
    printf '    %s◦%s  %s\n' "$C_CYAN" "$C_RESET" "$label"
  fi
}

err()  { printf '  %s✗%s %s\n' "$C_RED" "$C_RESET" "$*" >&2; }
warn() { printf '  %s⚠%s %s\n' "$C_YELLOW" "$C_RESET" "$*"; }
info() { printf '  %s◦%s %s\n' "$C_CYAN" "$C_RESET" "$*"; }
dim()  { printf '%s%s%s' "$C_DIM" "$*" "$C_RESET"; }
bold() { printf '%s%s%s' "$C_BOLD" "$*" "$C_RESET"; }

cleanup() {
  if [ -n "$ACTIVE_SPINNER_PID" ]; then
    kill "$ACTIVE_SPINNER_PID" >/dev/null 2>&1 || true
  fi
  if [ -n "$SUDO_KEEPALIVE_PID" ]; then
    kill "$SUDO_KEEPALIVE_PID" >/dev/null 2>&1 || true
  fi
  if [ "${CLT_REFRESHING:-0}" = "1" ]; then
    CLT_REFRESHING=0
    restore_old_clt -n >/dev/null 2>&1 || true
  fi
  if [ -n "$STEP_TMP_DIR" ] && [ -d "$STEP_TMP_DIR" ]; then
    rm -rf "$STEP_TMP_DIR" >/dev/null 2>&1 || true
  fi
  if [ "$IS_TTY" = "1" ]; then
    printf '\033[?25h' >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT
trap 'cleanup; exit 130' INT
trap 'cleanup; exit 143' TERM

# ── Dynamic Spinner Runner ─────────────────────────────────────────
# Runs a shell command quietly with a smooth braille spinner, elapsed timer,
# and subtle live progress whisper extracted from Homebrew/installer output.
# Full output is always appended to $LOG_FILE for diagnostics if anything fails.

extract_whisper() {
  local file="$1" line=""
  [ -s "$file" ] || return 0
  line="$(tail -n 6 "$file" 2>/dev/null \
    | grep -E '==> (Fetching|Downloading|Pouring|Installing|Upgrading|Linking|Adopting)|Cloning|Preparing|Downloaded|Downloading |Installing ' \
    | tail -n 1 || true)"
  case "$line" in
    *"Downloading"*|*"Fetching"*) echo "downloading…" ;;
    *"Pouring"*)                  echo "unpacking…" ;;
    *"Linking"*)                  echo "linking…" ;;
    *"Adopting"*)                 echo "linking app…" ;;
    *"Upgrading"*)                echo "updating…" ;;
    *"Installing"*)               echo "installing…" ;;
    *"Cloning"*)                  echo "cloning…" ;;
    *)                            echo "" ;;
  esac
}

run_step() {
  local label="$1" done_detail="$2"
  shift 2

  [ -n "$STEP_TMP_DIR" ] || STEP_TMP_DIR="$(mktemp -d)"
  local step_log="${STEP_TMP_DIR}/step.log"
  : > "$step_log"

  printf '\n=== [%s] %s ===\n' "$(date +%H:%M:%S)" "$label" >> "$LOG_FILE"

  local t0 t1 elapsed ec=0
  t0="$(date +%s)"

  if [ "$VERBOSE" = "1" ] || [ "$IS_TTY" = "0" ]; then
    if [ "$IS_TTY" = "0" ]; then
      printf '    ◦  %-22s working…\n' "$label"
    fi
    if "$@" >> "$step_log" 2>&1; then
      ec=0
    else
      ec=$?
    fi
    cat "$step_log" >> "$LOG_FILE"
    [ "$VERBOSE" = "1" ] && cat "$step_log"
  else
    "$@" > "$step_log" 2>&1 &
    local cmd_pid=$!
    ACTIVE_SPINNER_PID="$cmd_pid"

    printf '\033[?25l'
    local frames=('⠋' '⠙' '⠹' '⠸' '⠼' '⠴' '⠦' '⠧' '⠇' '⠏')
    local i=0 whisper="" tick=0
    while kill -0 "$cmd_pid" 2>/dev/null; do
      t1="$(date +%s)"
      elapsed=$((t1 - t0))
      if [ $((tick % 5)) -eq 0 ]; then
        whisper="$(extract_whisper "$step_log")"
      fi
      local status_text="${whisper:-working…}"
      if [ "$elapsed" -ge 2 ]; then
        status_text="${status_text} · ${elapsed}s"
      fi
      printf '\r\033[K    %s%s%s  %-22s %s%s%s' \
        "$C_CYAN" "${frames[$((i % 10))]}" "$C_RESET" \
        "$label" \
        "$C_DIM" "$status_text" "$C_RESET"
      i=$((i + 1))
      tick=$((tick + 1))
      sleep 0.1
    done

    wait "$cmd_pid" || ec=$?
    ACTIVE_SPINNER_PID=""
    printf '\r\033[K\033[?25h'
    cat "$step_log" >> "$LOG_FILE"
  fi

  t1="$(date +%s)"
  elapsed=$((t1 - t0))

  if [ "$ec" -eq 0 ]; then
    local suffix="$done_detail"
    if [ "$elapsed" -ge 2 ]; then
      suffix="${suffix:+$suffix · }${elapsed}s"
    fi
    row_ok "$label" "$suffix"
    return 0
  fi

  # When a Homebrew step fails solely due to outdated Xcode CLT and the caller
  # intends to auto-heal + retry, stay calm instead of printing a scary error block.
  if [ "$SUPPRESS_CLT_ERR" = "1" ] && [ -s "$step_log" ] \
    && grep -Fq "Please update your Command Line Tools" "$step_log" 2>/dev/null; then
    return 42
  fi

  row_err "$label" "did not complete (see $LOG_FILE)"
  if [ -s "$step_log" ]; then
    printf '\n' >&2
    tail -n 10 "$step_log" | sed 's/^/      /' >&2
    printf '\n' >&2
  fi
  return "$ec"
}

record_failure() {
  local label="$1" hint="$2"
  FAILED_LABELS+=("$label")
  FAILED_HINTS+=("$hint")
}

usage() {
  cat <<'EOF'
Usage: bootstrap-macos.sh [options]

One-command macOS setup for Egregore core dependencies, AI harnesses, and Rex.

Options:
  --all                    Install core + all harnesses (claude,codex,agy,pi) + Rex
  --harnesses <list>       Comma-separated subset of: claude,codex,agy,pi,none,all
  --with-rex               Install Rex terminal multiplexer (brew cask rex-app)
  --no-rex                 Skip Rex installation
  --claude-via <mode>      Claude Code install channel: native (default) or brew
  --org <owner/repo>       After deps install, join/hydrate this Egregore + its projects
  --link                   Discover & bring all your Egregores + projects onto this Mac
  --new                    After deps install, create a new Egregore (create-egregore)
  --workspace-dir <path>   Root folder for Egregore workspaces (default: ~/dev/<org>/)
  --skip-auth              Skip interactive gh login and harness Auth Sprint prompts
  --no-upgrade             Skip upgrading already-installed harnesses to latest
  --check                  Read-only machine readiness report (no changes)
  --dry-run                Show exact install plan and Brewfile without running
  --verbose                Show full package manager output instead of live progress
  --force-disk             Continue even if free disk space is below minimum
  -y, --yes                Accept defaults without interactive prompts
  -h, --help               Show this help

Examples:
  # Brand-new MacBook Pro — bring all your Egregores + projects automatically:
  curl -fsSL https://egregore.xyz/bootstrap | bash -s -- --all --link

  # Brand-new MacBook Pro with full stack + one specific org:
  curl -fsSL https://egregore.xyz/bootstrap | bash -s -- --all --org acme-org/egregore

  # Preview everything without modifying the machine:
  bash bootstrap-macos.sh --all --dry-run

  # Audit current machine readiness:
  bash bootstrap-macos.sh --check
EOF
}

to_lower() {
  printf '%s' "$1" | tr '[:upper:]' '[:lower:]'
}

# Whether there is a terminal to ask in. /dev/tty looks readable even without
# one, as in automation, and only opening it tells.
has_terminal() {
  { : < /dev/tty; } 2>/dev/null
}

has_tty_input() {
  [ -t 0 ] || has_terminal
}

can_prompt() {
  [ "$ASSUME_YES" = "0" ] && [ "$IS_TTY" = "1" ] && has_tty_input
}

read_tty() {
  if [ -t 0 ]; then
    read -r "$1" || true
  elif has_terminal; then
    read -r "$1" < /dev/tty || true
  fi
}

prompt_yn() {
  local question="$1" default="${2:-y}" hint answer=""
  if [ "$default" = "y" ]; then hint="[Y/n]"; else hint="[y/N]"; fi
  if ! can_prompt; then
    [ "$default" = "y" ]
    return
  fi
  printf '    %s %s ' "$question" "$(dim "$hint")"
  read_tty answer
  answer="${answer:-$default}"
  case "$(to_lower "$answer")" in
    y|yes) return 0 ;;
    *)     return 1 ;;
  esac
}

# ── Argument Parsing ───────────────────────────────────────────────

while [ "$#" -gt 0 ]; do
  case "$1" in
    --all)
      HARNESSES_ARG="claude,codex,agy,pi"
      WITH_REX="1"
      shift
      ;;
    --harnesses)
      [ "$#" -ge 2 ] || { err "--harnesses requires a value"; exit 2; }
      HARNESSES_ARG="$2"
      shift 2
      ;;
    --harnesses=*)
      HARNESSES_ARG="${1#--harnesses=}"
      shift
      ;;
    --with-rex)
      WITH_REX="1"
      shift
      ;;
    --no-rex)
      WITH_REX="0"
      shift
      ;;
    --claude-via)
      [ "$#" -ge 2 ] || { err "--claude-via requires native or brew"; exit 2; }
      CLAUDE_VIA="$(to_lower "$2")"
      shift 2
      ;;
    --claude-via=*)
      CLAUDE_VIA="$(to_lower "${1#--claude-via=}")"
      shift
      ;;
    --org)
      [ "$#" -ge 2 ] || { err "--org requires <owner>/<repo>"; exit 2; }
      ORG_REPO="$2"
      shift 2
      ;;
    --org=*)
      ORG_REPO="${1#--org=}"
      shift
      ;;
    --link)
      LINK_ALL=1
      shift
      ;;
    --new)
      CREATE_NEW=1
      shift
      ;;
    --workspace-dir)
      [ "$#" -ge 2 ] || { err "--workspace-dir requires a path"; exit 2; }
      WORKSPACE_DIR="$2"
      shift 2
      ;;
    --workspace-dir=*)
      WORKSPACE_DIR="${1#--workspace-dir=}"
      shift
      ;;
    --skip-auth)
      SKIP_AUTH=1
      shift
      ;;
    --no-upgrade)
      UPGRADE_EXISTING=0
      shift
      ;;
    --check)
      MODE_CHECK=1
      shift
      ;;
    --dry-run)
      MODE_DRY_RUN=1
      shift
      ;;
    --verbose|-v)
      VERBOSE=1
      shift
      ;;
    --force-disk)
      FORCE_DISK=1
      shift
      ;;
    -y|--yes)
      ASSUME_YES=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      err "Unknown option: $1"
      usage >&2
      exit 2
      ;;
  esac
done

case "$CLAUDE_VIA" in
  native|brew) ;;
  *) err "Invalid --claude-via value: $CLAUDE_VIA (expected native or brew)"; exit 2 ;;
esac

validate_owner_repo() {
  local val="$1"
  [[ "$val" =~ ^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?/[A-Za-z0-9._-]+$ ]] || return 1
  local repo_part="${val#*/}"
  case "$repo_part" in
    "."|".."|-*) return 1 ;;
  esac
  return 0
}

if [ -n "$ORG_REPO" ] && ! validate_owner_repo "$ORG_REPO"; then
  err "--org must be a valid <owner>/<repo> (got: $ORG_REPO)"
  exit 2
fi

if [ -n "$ORG_REPO" ] && [ "$LINK_ALL" = "1" ]; then
  err "Cannot combine --org and --link; pick one."
  exit 2
fi

# ── Environment Helpers ────────────────────────────────────────────

ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  BREW_PREFIX="/opt/homebrew"
  ARCH_LABEL="Apple Silicon"
else
  BREW_PREFIX="/usr/local"
  ARCH_LABEL="Intel"
fi
BREW_BIN="${BREW_PREFIX}/bin/brew"

activate_paths_in_shell() {
  if [ -x "$BREW_BIN" ]; then
    eval "$("$BREW_BIN" shellenv)"
  fi
  local py313_bin="${BREW_PREFIX}/opt/python@3.13/libexec/bin"
  if [ -d "$py313_bin" ]; then
    case ":${PATH}:" in
      *":${py313_bin}:"*) ;;
      *) export PATH="${py313_bin}:${PATH}" ;;
    esac
  fi
  if [ -d "${HOME}/.local/bin" ]; then
    case ":${PATH}:" in
      *":${HOME}/.local/bin:"*) ;;
      *) export PATH="${HOME}/.local/bin:${PATH}" ;;
    esac
  fi
}

ensure_line_in_file() {
  local file="$1" line="$2"
  mkdir -p "$(dirname "$file")"
  touch "$file"
  if ! grep -Fq -- "$line" "$file" 2>/dev/null; then
    printf '\n%s\n' "$line" >> "$file"
    return 0
  fi
  return 1
}

disk_free_gb() {
  df -Pk / | awk 'NR==2 {printf "%d", $4 / 1024 / 1024}'
}

node_major() {
  command -v node >/dev/null 2>&1 || { echo 0; return; }
  node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0
}

python_version_str() {
  command -v python3 >/dev/null 2>&1 || { echo ""; return; }
  python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}")' 2>/dev/null || echo ""
}

python_meets_min() {
  command -v python3 >/dev/null 2>&1 || return 1
  python3 -c "import sys; sys.exit(0 if sys.version_info >= (3, ${MIN_PYTHON_MINOR}) else 1)" 2>/dev/null
}

is_tcc_folder() {
  local dir="$1"
  case "$dir" in
    "${HOME}/Downloads"| "${HOME}/Downloads/"*|\
    "${HOME}/Desktop"  | "${HOME}/Desktop/"*|\
    "${HOME}/Documents"| "${HOME}/Documents/"*)
      return 0
      ;;
  esac
  return 1
}

short_version() {
  local tool="$1" out=""
  case "$tool" in
    git)     out="$(git --version 2>/dev/null | sed 's/^git version //')" ;;
    gh)      out="$(gh --version 2>/dev/null | head -n 1 | awk '{print $3}')" ;;
    jq)      out="$(jq --version 2>/dev/null | sed 's/^jq-//')" ;;
    node)    out="$(node --version 2>/dev/null | sed 's/^v//')" ;;
    python3) out="$(python_version_str)" ;;
    brew)    out="$(brew --version 2>/dev/null | head -n 1 | awk '{print $2}')" ;;
  esac
  printf '%s' "$out"
}

# Parse normalized harness selections into boolean flags (Bash 3.2 safe).
WANT_CLAUDE=0
WANT_CODEX=0
WANT_AGY=0
WANT_PI=0

resolve_harnesses() {
  local raw="$HARNESSES_ARG"
  if [ -z "$raw" ]; then
    if [ "$MODE_CHECK" = "1" ]; then
      WANT_CLAUDE=1; WANT_CODEX=1; WANT_AGY=1; WANT_PI=1
      return
    fi
    if can_prompt; then
      section "CHOOSE YOUR HARNESSES"
      printf '    [1] All four — Claude Code, Codex, Antigravity, Pi  %s\n' "$(dim "(recommended)")"
      printf '    [2] Claude Code only\n'
      printf '    [3] Claude Code + Codex\n'
      printf '    [4] Custom list (e.g. claude,codex,agy,pi)\n'
      printf '    [5] Core dependencies only\n\n'
      printf '    Pick %s: ' "$(dim "[1]")"
      local pick=""
      read_tty pick
      pick="${pick:-1}"
      case "$pick" in
        1) raw="claude,codex,agy,pi" ;;
        2) raw="claude" ;;
        3) raw="claude,codex" ;;
        4)
          printf '    Harnesses (claude,codex,agy,pi): '
          read_tty raw
          raw="${raw:-claude}"
          ;;
        5) raw="none" ;;
        *) raw="claude,codex,agy,pi" ;;
      esac
    else
      raw="claude"
    fi
  fi

  local IFS=',' tok
  for tok in $raw; do
    tok="$(to_lower "$(printf '%s' "$tok" | tr -d '[:space:]')")"
    case "$tok" in
      all)
        WANT_CLAUDE=1; WANT_CODEX=1; WANT_AGY=1; WANT_PI=1 ;;
      none|"")
        ;;
      claude|claude-code|claude_code)
        WANT_CLAUDE=1 ;;
      codex|openai-codex)
        WANT_CODEX=1 ;;
      agy|antigravity|antigravity-cli)
        WANT_AGY=1 ;;
      pi|pi-coding-agent)
        WANT_PI=1 ;;
      *)
        err "Unknown harness: $tok (valid: claude, codex, agy, pi, all, none)"
        exit 2
        ;;
    esac
  done

  if [ -z "$WITH_REX" ] && [ "$MODE_CHECK" = "0" ]; then
    if can_prompt; then
      echo
      if prompt_yn "Include Rex terminal multiplexer?" "y"; then
        WITH_REX="1"
      else
        WITH_REX="0"
      fi
    else
      WITH_REX="0"
    fi
  fi
}

print_banner() {
  local subtitle="${1:-Preparing this Mac for shared memory and your AI harnesses.}"
  echo
  box_top
  box_row "EGREGORE" "macOS bootstrap" "$C_BOLD$C_CYAN" "$C_DIM"
  box_row "$subtitle" "" "$C_DIM"
  box_bot
}

# ── Diagnostic Check Report (--check and --dry-run) ────────────────

print_machine_report() {
  local core_missing=0
  local free_gb mac_ver
  free_gb="$(disk_free_gb)"
  mac_ver="$(sw_vers -productVersion 2>/dev/null || echo unknown)"

  section "MACHINE"
  row_ok "macOS" "${mac_ver} · ${ARCH_LABEL}"
  if [ "$free_gb" -lt "$MIN_DISK_GB" ]; then
    row_err "Disk space" "${free_gb} GB free (need at least ${MIN_DISK_GB} GB)"
    core_missing=1
  elif [ "$free_gb" -lt "$WARN_DISK_GB" ]; then
    row_warn "Disk space" "${free_gb} GB free (${WARN_DISK_GB}+ GB recommended)"
  else
    row_ok "Disk space" "${free_gb} GB free"
  fi

  local clt_st
  clt_st="$(clt_status)"
  case "$clt_st" in
    ok)
      row_ok "Xcode CLT" "installed"
      ;;
    outdated)
      row_warn "Xcode CLT" "outdated from an earlier macOS (auto-refreshed on install)"
      core_missing=1
      ;;
    broken)
      row_err "Xcode CLT" "incomplete (auto-refreshed on install)"
      core_missing=1
      ;;
    *)
      row_err "Xcode CLT" "missing"
      core_missing=1
      ;;
  esac

  if command -v brew >/dev/null 2>&1; then
    local bv
    bv="$(short_version brew)"
    row_ok "Homebrew" "${bv:-installed}"
  else
    row_err "Homebrew" "missing"
    core_missing=1
  fi

  section "CORE RUNTIME"
  local tool tv
  for tool in git gh jq; do
    if command -v "$tool" >/dev/null 2>&1; then
      tv="$(short_version "$tool")"
      row_ok "$tool" "${tv:-installed}"
    else
      row_err "$tool" "missing (brew install ${tool})"
      core_missing=1
    fi
  done

  local nm nv
  nm="$(node_major)"
  nv="$(short_version node)"
  if [ "$nm" -ge "$MIN_NODE_MAJOR" ]; then
    row_ok "node" "${nv} · $(command -v node)"
  elif [ "$nm" -gt 0 ]; then
    row_warn "node" "${nv} (Node ${MIN_NODE_MAJOR}+ recommended)"
    core_missing=1
  else
    row_err "node" "missing (brew install node)"
    core_missing=1
  fi

  local py_ver py_path
  py_ver="$(python_version_str)"
  py_path="$(command -v python3 2>/dev/null || true)"
  if python_meets_min; then
    row_ok "python3" "${py_ver} · ${py_path}"
  elif [ -n "$py_ver" ]; then
    row_err "python3" "${py_ver} at ${py_path} (need Python 3.${MIN_PYTHON_MINOR}+)"
    core_missing=1
  else
    row_err "python3" "missing (brew install python@3.13)"
    core_missing=1
  fi

  if command -v gh >/dev/null 2>&1 && gh auth token >/dev/null 2>&1; then
    local gh_user
    gh_user="$(gh api user --jq '.login' 2>/dev/null || echo signed in)"
    row_ok "GitHub auth" "signed in as ${gh_user}"
  elif command -v gh >/dev/null 2>&1; then
    row_warn "GitHub auth" "not signed in yet (gh auth login)"
  fi

  section "HARNESSES & TERMINAL"
  if command -v claude >/dev/null 2>&1; then
    row_ok "Claude Code" "$(command -v claude)"
  else
    row_warn "Claude Code" "not installed"
  fi
  if command -v codex >/dev/null 2>&1; then
    row_ok "Codex" "$(command -v codex)"
  else
    row_warn "Codex" "not installed"
  fi
  if command -v agy >/dev/null 2>&1; then
    row_ok "Antigravity (agy)" "$(command -v agy)"
  else
    row_warn "Antigravity (agy)" "not installed"
  fi
  if command -v pi >/dev/null 2>&1; then
    row_ok "Pi" "$(command -v pi)"
  else
    row_warn "Pi" "not installed"
  fi
  if command -v rex >/dev/null 2>&1 || [ -d "/Applications/Rex.app" ]; then
    row_ok "Rex terminal" "$(command -v rex 2>/dev/null || echo '/Applications/Rex.app')"
  else
    row_warn "Rex terminal" "not installed"
  fi
  if command -v egregore >/dev/null 2>&1; then
    row_ok "egregore launcher" "$(egregore --version 2>/dev/null || command -v egregore)"
  else
    row_info "egregore launcher" "installed automatically during workspace setup"
  fi

  return "$core_missing"
}

# ── Declarative Brewfile (used for --dry-run transparency) ─────────

build_brewfile() {
  cat <<'EOF'
# Egregore macOS Core Dependencies
brew "git"
brew "gh"
brew "jq"
brew "node"
brew "python@3.13"
EOF

  if [ "$WANT_CLAUDE" = "1" ] && [ "$CLAUDE_VIA" = "brew" ]; then
    echo 'cask "claude-code"'
  fi
  if [ "$WANT_CODEX" = "1" ]; then
    echo 'cask "codex"'
  fi
  if [ "$WANT_AGY" = "1" ]; then
    echo 'cask "antigravity-cli"'
  fi
  if [ "$WANT_PI" = "1" ]; then
    echo 'brew "pi-coding-agent"'
  fi
  if [ "$WITH_REX" = "1" ]; then
    echo 'cask "rex-app"'
  fi
}

# ── Install & Self-Healing Helpers ─────────────────────────────────

# Detect missing, broken, or migrated-from-older-macOS Command Line Tools.
# Starting with macOS 26, Apple aligned macOS and Xcode/CLT major versions
# (macOS 26 -> CLT 26, macOS 27 -> CLT 27), so a lower CLT major on macOS 26+
# reliably flags stale tools brought over by Migration Assistant.
clt_status() {
  local clt_path=""
  clt_path="$(xcode-select -p 2>/dev/null || true)"
  if [ -z "$clt_path" ] || [ ! -d "$clt_path" ]; then
    echo "missing"
    return 0
  fi
  if ! xcrun --find git >/dev/null 2>&1; then
    echo "broken"
    return 0
  fi
  if [ "$clt_path" = "/Library/Developer/CommandLineTools" ]; then
    local mac_ver mac_major clt_ver clt_major
    mac_ver="$(sw_vers -productVersion 2>/dev/null || true)"
    mac_major="${mac_ver%%.*}"
    clt_ver="$(pkgutil --pkg-info=com.apple.pkg.CLTools_Executables 2>/dev/null \
      | awk '/^version:/{print $2; exit}' || true)"
    clt_major="${clt_ver%%.*}"
    if [[ "$mac_major" =~ ^[0-9]+$ ]] && [[ "$clt_major" =~ ^[0-9]+$ ]] \
      && [ "$mac_major" -ge 26 ] && [ "$clt_major" -lt "$mac_major" ]; then
      echo "outdated"
      return 0
    fi
  fi
  echo "ok"
}

anything_needs_sudo() {
  [ "$(clt_status)" = "ok" ] || return 0
  command -v brew >/dev/null 2>&1 || return 0
  if [ "$WANT_CODEX" = "1" ] && ! command -v codex >/dev/null 2>&1; then return 0; fi
  if [ "$WANT_AGY" = "1" ] && ! command -v agy >/dev/null 2>&1; then return 0; fi
  if [ "$WANT_CLAUDE" = "1" ] && [ "$CLAUDE_VIA" = "brew" ] && ! command -v claude >/dev/null 2>&1; then return 0; fi
  if [ "$WITH_REX" = "1" ] && ! command -v rex >/dev/null 2>&1 && [ ! -d "/Applications/Rex.app" ]; then return 0; fi
  return 1
}

start_sudo_keepalive() {
  if [ -z "$SUDO_KEEPALIVE_PID" ]; then
    (
      while true; do
        sudo -n true
        sleep 50
        kill -0 "$$" 2>/dev/null || exit 0
      done
    ) >/dev/null 2>&1 &
    SUDO_KEEPALIVE_PID=$!
  fi
  SUDO_CACHED=1
}

ensure_sudo_cached() {
  local reason="${1:-asked once so the rest runs hands-free}"
  if [ "$SUDO_CACHED" = "1" ]; then
    return 0
  fi
  if sudo -n true >/dev/null 2>&1; then
    start_sudo_keepalive
    return 0
  fi
  section "AUTHORIZATION"
  row_info "macOS password" "$reason"
  echo
  sudo -v
  start_sudo_keepalive
  row_ok "Admin session" "ready for this install"
}

ensure_sudo_once() {
  if ! anything_needs_sudo; then
    return 0
  fi
  ensure_sudo_cached "asked once upfront so the rest runs hands-free"
}

CLT_DIR="/Library/Developer/CommandLineTools"
CLT_MARKER="/tmp/.com.apple.dt.CommandLineTools.installondemand.in-progress"

# The newest Command Line Tools Apple offers this Mac, or nothing. Apple lists
# them only while the marker file exists.
offered_clt_label() {
  softwareupdate -l 2>/dev/null \
    | grep -E 'Label: Command Line Tools' \
    | sed 's/^.*Label: //' \
    | sort -V | tail -n 1
}

# Installing needs an administrator. Without sudo, softwareupdate asks for the
# password itself, hidden behind the progress line.
install_xcode_clt_cmd() {
  local label="" ec=0
  touch "$CLT_MARKER"
  label="$(offered_clt_label || true)"
  if [ -n "$label" ]; then
    sudo softwareupdate -i "$label" --verbose || ec=$?
  else
    xcode-select --install >/dev/null 2>&1 || true
    ec=1
  fi
  rm -f "$CLT_MARKER"
  return "$ec"
}

clt_complete() {
  [ -x "${CLT_DIR}/usr/bin/git" ] && [ -x "${CLT_DIR}/usr/bin/clang" ] \
    && [ -e "${CLT_DIR}/SDKs/MacOSX.sdk" ]
}

# Puts the tools set aside back. Arguments go to sudo: -n when it can't ask.
restore_old_clt() {
  local aside="${CLT_DIR}.before-egregore"
  [ -d "$aside" ] || return 0
  sudo "$@" rm -rf "$CLT_DIR" && sudo "$@" mv "$aside" "$CLT_DIR"
}

# The old tools are set aside, not deleted, and come back if no complete
# replacement arrives. A run cut short can have left them aside: then they are
# still the ones to keep.
refresh_xcode_clt_cmd() {
  local aside="${CLT_DIR}.before-egregore"
  if [ -d "$aside" ] && ! clt_complete; then
    sudo rm -rf "$CLT_DIR"
  elif [ -d "$CLT_DIR" ]; then
    sudo rm -rf "$aside"
    sudo mv "$CLT_DIR" "$aside"
  fi
  if install_xcode_clt_cmd && clt_complete; then
    sudo rm -rf "$aside"
    return 0
  fi
  restore_old_clt
  return 1
}

heal_outdated_clt() {
  local mac_ver
  mac_ver="$(sw_vers -productVersion 2>/dev/null || echo macOS)"
  CLT_HEALED_ONCE=1
  row_warn "Xcode CLT" "outdated for macOS ${mac_ver} — refreshing automatically"
  ensure_sudo_cached "needed once to replace old Apple developer tools"
  CLT_REFRESHING=1
  if run_step "Xcode CLT" "refreshed for macOS ${mac_ver}" refresh_xcode_clt_cmd; then
    CLT_REFRESHING=0
    return 0
  fi
  CLT_REFRESHING=0
  warn "Finish the Apple Command Line Tools dialog (or run Software Update), then re-run."
  return 1
}

# Run a Homebrew step with automatic in-flight healing if Homebrew reports
# outdated Command Line Tools (common after macOS upgrades or Migration Assistant).
run_brew_step() {
  local label="$1" done_detail="$2"
  shift 2

  local ec=0
  if [ "$CLT_HEALED_ONCE" = "0" ]; then
    SUPPRESS_CLT_ERR=1
  else
    SUPPRESS_CLT_ERR=0
  fi
  if run_step "$label" "$done_detail" "$@"; then
    SUPPRESS_CLT_ERR=0
    return 0
  else
    ec=$?
  fi
  SUPPRESS_CLT_ERR=0

  if [ "$ec" -eq 42 ] && [ "$CLT_HEALED_ONCE" = "0" ]; then
    if heal_outdated_clt; then
      run_step "$label" "$done_detail" "$@"
      return $?
    fi
    return 1
  fi
  return "$ec"
}

install_homebrew_cmd() {
  NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
}

install_claude_native_cmd() {
  curl -fsSL https://claude.ai/install.sh | bash
}

brew_formula_outdated() {
  local name="$1"
  brew list --formula "$name" >/dev/null 2>&1 || return 1
  [ -n "$(brew outdated --formula --quiet "$name" 2>/dev/null || true)" ]
}

brew_cask_outdated() {
  local name="$1"
  brew list --cask "$name" >/dev/null 2>&1 || return 1
  [ -n "$(brew outdated --cask --greedy --quiet "$name" 2>/dev/null || true)" ]
}

npm_pkg_outdated() {
  local pkg="$1"
  command -v npm >/dev/null 2>&1 || return 1
  [ -n "$(npm outdated -g --depth=0 "$pkg" 2>/dev/null || true)" ]
}

install_pi_smart_cmd() {
  # Try Homebrew first; if Homebrew poured it but hit an existing symlink,
  # adopt it cleanly with --overwrite; if the formula isn't available, fall back to npm.
  if brew install pi-coding-agent; then
    return 0
  fi
  if brew list --formula pi-coding-agent >/dev/null 2>&1; then
    brew link --overwrite pi-coding-agent && return 0
  fi
  npm install -g --ignore-scripts @earendil-works/pi-coding-agent
}

upgrade_pi_smart_cmd() {
  if brew upgrade pi-coding-agent; then
    return 0
  fi
  if brew list --formula pi-coding-agent >/dev/null 2>&1; then
    brew link --overwrite pi-coding-agent && return 0
  fi
  return 1
}

upgrade_cask_smart_cmd() {
  local cask="$1"
  if brew upgrade --cask "$cask"; then
    return 0
  fi
  # If an unmanaged copy of the app was migrated into /Applications, adopt cleanly.
  brew install --cask --force "$cask"
}

ensure_foundation() {
  section "FOUNDATION"
  local mac_ver free_gb clt_st
  mac_ver="$(sw_vers -productVersion 2>/dev/null || echo macOS)"
  free_gb="$(disk_free_gb)"
  row_ok "This Mac" "macOS ${mac_ver} · ${ARCH_LABEL} · ${free_gb} GB free"

  clt_st="$(clt_status)"
  case "$clt_st" in
    ok)
      row_ok "Xcode CLT" "already installed"
      ;;
    outdated|broken)
      if ! heal_outdated_clt; then
        exit 1
      fi
      ;;
    *)
      if ! run_step "Xcode CLT" "installed" refresh_xcode_clt_cmd; then
        warn "Finish the Apple Command Line Tools dialog, then re-run the same command."
        exit 1
      fi
      ;;
  esac

  if [ -x "$BREW_BIN" ] || command -v brew >/dev/null 2>&1; then
    local bv
    bv="$(short_version brew)"
    row_ok "Homebrew" "already installed${bv:+ · $bv}"
  else
    run_step "Homebrew" "installed" install_homebrew_cmd
  fi

  local shellenv_line="eval \"\$(${BREW_BIN} shellenv)\""
  if [ -x "$BREW_BIN" ]; then
    eval "$("$BREW_BIN" shellenv)"
    if ensure_line_in_file "${HOME}/.zprofile" "$shellenv_line"; then
      row_ok "Shell PATH" "added to ~/.zprofile and active now"
    else
      row_ok "Shell PATH" "configured in ~/.zprofile"
    fi
  fi

  if [ "$UPGRADE_EXISTING" = "1" ] && command -v brew >/dev/null 2>&1; then
    run_brew_step "Package catalog" "latest versions ready" brew update || true
  fi
}

ensure_core_tools() {
  section "CORE TOOLS"
  export HOMEBREW_NO_ENV_HINTS=1

  local tool tv
  for tool in git gh jq; do
    if command -v "$tool" >/dev/null 2>&1; then
      tv="$(short_version "$tool")"
      row_ok "$tool" "already installed${tv:+ · $tv}"
    else
      run_brew_step "$tool" "installed" brew install "$tool"
    fi
  done

  local nm nv
  nm="$(node_major)"
  nv="$(short_version node)"
  if [ "$nm" -ge "$MIN_NODE_MAJOR" ]; then
    row_ok "Node.js" "already installed · v${nv}"
  else
    run_brew_step "Node.js" "installed" brew install node
  fi

  local py_ver
  py_ver="$(python_version_str)"
  if python_meets_min; then
    row_ok "Python" "already installed · ${py_ver}"
  else
    run_brew_step "Python 3.13" "installed" brew install python@3.13
    local py313_bin="${BREW_PREFIX}/opt/python@3.13/libexec/bin"
    if [ -d "$py313_bin" ]; then
      export PATH="${py313_bin}:${PATH}"
      if ! python_meets_min; then
        ensure_line_in_file "${HOME}/.zprofile" "export PATH=\"${py313_bin}:\$PATH\"" || true
      fi
    fi
  fi
}

ensure_harnesses_and_rex() {
  if [ "$WANT_CLAUDE" = "0" ] && [ "$WANT_CODEX" = "0" ] && [ "$WANT_AGY" = "0" ] && [ "$WANT_PI" = "0" ] && [ "$WITH_REX" != "1" ]; then
    return 0
  fi

  section "HARNESSES & TERMINAL"
  export HOMEBREW_NO_ENV_HINTS=1

  if [ "$WANT_CLAUDE" = "1" ]; then
    if command -v claude >/dev/null 2>&1; then
      if [ "$UPGRADE_EXISTING" = "1" ] && brew_cask_outdated claude-code; then
        ensure_sudo_cached "needed once for macOS app updates"
        run_brew_step "Claude Code" "updated to latest" upgrade_cask_smart_cmd claude-code \
          || record_failure "Claude Code" "brew upgrade --cask claude-code"
      elif [ "$UPGRADE_EXISTING" = "1" ] && ! brew list --cask claude-code >/dev/null 2>&1; then
        run_step "Claude Code" "up to date" claude update \
          || record_failure "Claude Code" "claude update"
      else
        row_ok "Claude Code" "up to date"
      fi
    elif [ "$CLAUDE_VIA" = "brew" ]; then
      ensure_sudo_cached "needed once for macOS app installs"
      run_brew_step "Claude Code" "installed via Homebrew" brew install --cask claude-code \
        || record_failure "Claude Code" "brew install --cask claude-code"
    else
      if run_step "Claude Code" "installed (auto-updating)" install_claude_native_cmd; then
        # shellcheck disable=SC2016
        local local_bin_line='export PATH="$HOME/.local/bin:$PATH"'
        if [ -d "${HOME}/.local/bin" ]; then
          export PATH="${HOME}/.local/bin:${PATH}"
          ensure_line_in_file "${HOME}/.zprofile" "$local_bin_line" || true
          ensure_line_in_file "${HOME}/.zshrc" "$local_bin_line" || true
        fi
      else
        record_failure "Claude Code" "curl -fsSL https://claude.ai/install.sh | bash"
      fi
    fi
  fi

  if [ "$WANT_CODEX" = "1" ]; then
    if command -v codex >/dev/null 2>&1; then
      if [ "$UPGRADE_EXISTING" = "1" ] && brew_cask_outdated codex; then
        ensure_sudo_cached "needed once for macOS app updates"
        run_brew_step "Codex" "updated to latest" upgrade_cask_smart_cmd codex \
          || record_failure "Codex" "brew upgrade --cask codex"
      elif [ "$UPGRADE_EXISTING" = "1" ] && ! brew list --cask codex >/dev/null 2>&1 && npm_pkg_outdated "@openai/codex"; then
        run_step "Codex" "updated to latest" npm install -g "@openai/codex@latest" \
          || record_failure "Codex" "npm install -g @openai/codex@latest"
      else
        row_ok "Codex" "up to date"
      fi
    else
      ensure_sudo_cached "needed once for macOS app installs"
      run_brew_step "Codex" "installed" brew install --cask codex \
        || record_failure "Codex" "brew install --cask codex"
    fi
  fi

  if [ "$WANT_AGY" = "1" ]; then
    if command -v agy >/dev/null 2>&1; then
      if [ "$UPGRADE_EXISTING" = "1" ] && brew_cask_outdated antigravity-cli; then
        ensure_sudo_cached "needed once for macOS app updates"
        run_brew_step "Antigravity (agy)" "updated to latest" upgrade_cask_smart_cmd antigravity-cli \
          || record_failure "Antigravity (agy)" "brew upgrade --cask antigravity-cli"
      else
        row_ok "Antigravity (agy)" "up to date"
      fi
    else
      ensure_sudo_cached "needed once for macOS app installs"
      run_brew_step "Antigravity (agy)" "installed" brew install --cask antigravity-cli \
        || record_failure "Antigravity (agy)" "brew install --cask antigravity-cli"
    fi
  fi

  if [ "$WANT_PI" = "1" ]; then
    if command -v pi >/dev/null 2>&1; then
      if [ "$UPGRADE_EXISTING" = "1" ] && brew_formula_outdated pi-coding-agent; then
        run_brew_step "Pi" "updated to latest" upgrade_pi_smart_cmd \
          || record_failure "Pi" "brew upgrade pi-coding-agent"
      elif [ "$UPGRADE_EXISTING" = "1" ] && ! brew list --formula pi-coding-agent >/dev/null 2>&1 && npm_pkg_outdated "@earendil-works/pi-coding-agent"; then
        run_step "Pi" "updated to latest" npm install -g --ignore-scripts "@earendil-works/pi-coding-agent@latest" \
          || record_failure "Pi" "npm install -g @earendil-works/pi-coding-agent@latest"
      else
        row_ok "Pi" "up to date"
      fi
    else
      run_brew_step "Pi" "installed" install_pi_smart_cmd \
        || record_failure "Pi" "brew install pi-coding-agent"
    fi
  fi

  if [ "$WITH_REX" = "1" ]; then
    if command -v rex >/dev/null 2>&1; then
      if [ "$UPGRADE_EXISTING" = "1" ] && brew_cask_outdated rex-app; then
        ensure_sudo_cached "needed once for macOS app updates"
        run_brew_step "Rex terminal" "updated to latest" upgrade_cask_smart_cmd rex-app \
          || record_failure "Rex terminal" "brew upgrade --cask rex-app"
      else
        row_ok "Rex terminal" "up to date · skill wired"
      fi
      rex skill setup >/dev/null 2>&1 || true
    elif [ -d "/Applications/Rex.app" ]; then
      if [ "$UPGRADE_EXISTING" = "1" ] && brew_cask_outdated rex-app; then
        ensure_sudo_cached "needed once for macOS app updates"
        run_brew_step "Rex terminal" "updated to latest" upgrade_cask_smart_cmd rex-app \
          || record_failure "Rex terminal" "brew upgrade --cask rex-app"
      else
        row_ok "Rex terminal" "up to date in /Applications"
      fi
    else
      ensure_sudo_cached "needed once for macOS app installs"
      if run_brew_step "Rex terminal" "installed" brew install --cask rex-app; then
        if command -v rex >/dev/null 2>&1; then
          rex skill setup >/dev/null 2>&1 || true
        fi
      else
        record_failure "Rex terminal" "brew install --cask rex-app"
      fi
    fi
  fi
}

ensure_git_identity() {
  local gname gemail
  gname="$(git config --global user.name 2>/dev/null || true)"
  gemail="$(git config --global user.email 2>/dev/null || true)"
  if [ -n "$gname" ] && [ -n "$gemail" ]; then
    row_ok "Git identity" "${gname} <${gemail}>"
    return 0
  fi
  if command -v gh >/dev/null 2>&1 && gh auth token >/dev/null 2>&1; then
    local gh_name gh_email gh_login gh_id
    gh_login="$(gh api user --jq '.login' 2>/dev/null || true)"
    gh_name="$(gh api user --jq '.name // empty' 2>/dev/null || true)"
    gh_email="$(gh api user --jq '.email // empty' 2>/dev/null || true)"
    gh_id="$(gh api user --jq '.id // empty' 2>/dev/null || true)"
    if [ -z "$gname" ] && [ -n "${gh_name:-$gh_login}" ]; then
      gname="${gh_name:-$gh_login}"
      git config --global user.name "$gname" 2>/dev/null || true
    fi
    if [ -z "$gemail" ]; then
      if [ -n "$gh_email" ]; then
        gemail="$gh_email"
      elif [ -n "$gh_id" ] && [ -n "$gh_login" ]; then
        gemail="${gh_id}+${gh_login}@users.noreply.github.com"
      fi
      [ -n "$gemail" ] && git config --global user.email "$gemail" 2>/dev/null || true
    fi
    if [ -n "$gname" ] && [ -n "$gemail" ]; then
      row_ok "Git identity" "set from GitHub (${gname} <${gemail}>)"
      return 0
    fi
  fi
  row_warn "Git identity" "not set yet — run git config --global user.name & user.email"
}

is_github_url() {
  [[ "$1" =~ ^(https?://([^@/]*@)?github\.com/|git@github\.com:|ssh://git@github\.com/) ]]
}

# Not ours to set: a repository that isn't on GitHub, where gh can't answer, or
# one where the person chose a helper. Earlier versions wrote "store".
keeps_own_git_creds() {
  local dir="$1" origin="" helper=""
  origin="$(git -C "$dir" remote get-url origin 2>/dev/null || true)"
  if [ -n "$origin" ] && ! is_github_url "$origin"; then return 0; fi
  if git -C "$dir" config --local --get-regexp '^credential\..+\.helper$' >/dev/null 2>&1; then return 0; fi
  while IFS= read -r helper; do
    case "$helper" in
      ""|store|"!gh auth git-credential") ;;
      *) return 0 ;;
    esac
  done < <(git -C "$dir" config --local --get-all credential.helper 2>/dev/null || true)
  return 1
}

configure_repo_git_creds() {
  local dir="$1"
  [ -d "$dir/.git" ] || [ -f "$dir/.git" ] || return 0
  if keeps_own_git_creds "$dir"; then return 0; fi
  # Clear macOS's inherited system osxkeychain helper first so background git
  # fetches/pulls never interrupt sessions with Keychain password popups.
  git -C "$dir" config --local --replace-all credential.helper '' 2>/dev/null || true
  if command -v gh >/dev/null 2>&1 && gh auth token >/dev/null 2>&1; then
    git -C "$dir" config --local --add credential.helper '!gh auth git-credential' 2>/dev/null || true
  else
    git -C "$dir" config --local --add credential.helper store 2>/dev/null || true
  fi
}

configure_workspace_git_creds() {
  local egregore_dir="$1"
  local parent_dir
  parent_dir="$(dirname "$egregore_dir")"

  configure_repo_git_creds "$egregore_dir"
  if [ -d "${egregore_dir}/memory/.git" ] || [ -f "${egregore_dir}/memory/.git" ]; then
    configure_repo_git_creds "${egregore_dir}/memory"
  fi
  if command -v jq >/dev/null 2>&1 && [ -f "${egregore_dir}/egregore.json" ]; then
    local raw_entry dir_name
    while IFS= read -r raw_entry; do
      [ -n "$raw_entry" ] || continue
      raw_entry="${raw_entry%/}"
      dir_name="${raw_entry##*/}"
      dir_name="${dir_name%.git}"
      case "$dir_name" in
        ""|"."|".."|-*|*/*) continue ;;
      esac
      if [ -d "${parent_dir}/${dir_name}/.git" ] || [ -f "${parent_dir}/${dir_name}/.git" ]; then
        configure_repo_git_creds "${parent_dir}/${dir_name}"
      fi
    done < <(jq -r '.repos[]? | if type == "string" then . else .name // .repo // .url // empty end' "${egregore_dir}/egregore.json" 2>/dev/null || true)
  fi
  if command -v gh >/dev/null 2>&1 && gh auth token >/dev/null 2>&1; then
    row_ok "Git credentials" "using gh (macOS Keychain prompts disabled)"
  else
    row_ok "Git credentials" "repo-local store (macOS Keychain prompts disabled)"
  fi
}

decode_base64() {
  base64 -D 2>/dev/null || base64 --decode 2>/dev/null || true
}

sanitize_slug() {
  local cleaned
  cleaned="$(to_lower "$1" | sed 's/[^a-z0-9._-]/-/g; s/^[.-]*//; s/[.-]*$//')"
  case "$cleaned" in
    ""|"."|"..") echo "" ;;
    *)           echo "$cleaned" ;;
  esac
}

is_safe_remote_url_shell() {
  local u="$1"
  [ -n "$u" ] || return 1
  case "$u" in
    -*|*[[:space:]]*) return 1 ;;
    https://*/*)
      local rest="${u#https://}"
      local auth="${rest%%/*}"
      # Reject embedded credentials (https://user:token@...) or query/fragment
      case "$auth" in *@*) return 1 ;; esac
      case "$u" in *\?*|*#*) return 1 ;; esac
      return 0
      ;;
    ssh://*/*)
      case "$u" in *\?*|*#*) return 1 ;; esac
      return 0
      ;;
    git@*:*/*)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

# Verify whether <dir>/egregore.json belongs to the exact target owner/repo.
config_matches_org_shell() {
  local dir="$1" owner_lc="$2" repo_lc="$3" slug_lc="${4:-}"
  [ -f "${dir}/egregore.json" ] && command -v jq >/dev/null 2>&1 || return 1

  local cfg_org cfg_repo cfg_slug
  cfg_org="$(to_lower "$(jq -r '.github_org // empty' "${dir}/egregore.json" 2>/dev/null || true)")"
  cfg_repo="$(to_lower "$(jq -r '.repo_name // empty' "${dir}/egregore.json" 2>/dev/null || true)")"
  [ -n "$cfg_repo" ] || cfg_repo="$(to_lower "$(basename "$dir")")"
  cfg_slug="$(to_lower "$(jq -r '.slug // empty' "${dir}/egregore.json" 2>/dev/null || true)")"

  if [ -n "$cfg_org" ] && [ -n "$owner_lc" ]; then
    [ "$cfg_org" = "$owner_lc" ] || return 1
    if [ -n "$cfg_repo" ] && [ -n "$repo_lc" ]; then
      [ "$cfg_repo" = "$repo_lc" ] || return 1
    fi
    return 0
  fi

  if [ -n "$cfg_slug" ] && [ -n "$slug_lc" ] && [ "$cfg_slug" = "$slug_lc" ]; then
    if [ -n "$cfg_repo" ] && [ -n "$repo_lc" ]; then
      [ "$cfg_repo" = "$repo_lc" ] || return 1
    fi
    return 0
  fi
  return 1
}

# Non-breaking workspace directory resolution:
# 1. Existing registered instance in ~/.egregore/instances.json (strict owner+repo match)
# 2. Existing clean org folder: <WORKSPACE_DIR>/<slug>/<repo> (verified owner+repo match)
# 3. Existing legacy flat folder: <WORKSPACE_DIR>/<repo> (only if exact same org+repo!)
# 4. Fresh install: first unoccupied clean org folder (<slug> or <slug>-<owner>)
resolve_org_workspace_shell() {
  local owner="$1" repo_name="$2" slug_hint="${3:-}"
  local owner_lc repo_lc slug_lc safe_slug safe_owner
  owner_lc="$(to_lower "$owner")"
  repo_lc="$(to_lower "$repo_name")"
  safe_owner="$(sanitize_slug "$owner_lc")"
  slug_lc="$(to_lower "${slug_hint:-}")"
  safe_slug="$(sanitize_slug "$slug_lc")"
  if [ -z "$safe_slug" ]; then
    if [ "$repo_lc" = "egregore" ]; then
      safe_slug="$safe_owner"
    else
      safe_slug="$(sanitize_slug "${owner_lc}-${repo_lc}")"
    fi
  fi
  [ -n "$safe_slug" ] || safe_slug="$repo_lc"

  local instances_file="${HOME}/.egregore/instances.json"
  if command -v jq >/dev/null 2>&1 && [ -f "$instances_file" ]; then
    local inst_path
    while IFS= read -r inst_path; do
      [ -n "$inst_path" ] && [ -f "${inst_path}/egregore.json" ] || continue
      if config_matches_org_shell "$inst_path" "$owner_lc" "$repo_lc" "$slug_lc"; then
        printf '%s' "$inst_path"
        return 0
      fi
    done < <(jq -r '(if type == "array" then . else .instances // [] end)[] | .path // empty' "$instances_file" 2>/dev/null || true)
  fi

  local cand_folders=("$safe_slug")
  if [ -n "$safe_owner" ] && [ "$safe_owner" != "$safe_slug" ]; then
    cand_folders+=("${safe_slug}-${safe_owner}")
  fi
  if [ -n "$safe_owner" ] && [ "$repo_lc" != "egregore" ]; then
    cand_folders+=("${safe_owner}-${repo_lc}")
  fi

  local f
  for f in "${cand_folders[@]}"; do
    local cand_dir="${WORKSPACE_DIR}/${f}/${repo_name}"
    if config_matches_org_shell "$cand_dir" "$owner_lc" "$repo_lc" "$slug_lc"; then
      printf '%s' "$cand_dir"
      return 0
    fi
  done

  local flat_egregore="${WORKSPACE_DIR}/${repo_name}"
  if config_matches_org_shell "$flat_egregore" "$owner_lc" "$repo_lc" "$slug_lc"; then
    printf '%s' "$flat_egregore"
    return 0
  fi

  for f in "${cand_folders[@]}"; do
    local fresh_dir="${WORKSPACE_DIR}/${f}/${repo_name}"
    if [ ! -e "$fresh_dir" ]; then
      printf '%s' "$fresh_dir"
      return 0
    fi
  done

  printf '%s' "${WORKSPACE_DIR}/${safe_slug}-${safe_owner:-org}-${repo_lc}/${repo_name}"
}

# gh can be signed in without Git knowing about it, as after choosing SSH in
# gh auth login. Use its sign-in for github.com; elsewhere Git uses whatever the
# person has set up. A GitHub project listed by its SSH address gets the same
# when this Mac has no key for it, as a new one doesn't.
clone_repo_quiet_cmd() {
  local url="$1" dest="$2"
  if [[ "$url" != https://github.com/* ]]; then
    if GIT_TERMINAL_PROMPT=0 GIT_SSH_COMMAND="${GIT_SSH_COMMAND:-ssh -oBatchMode=yes}" \
      git clone -- "$url" "$dest"; then return 0; fi
    case "$url" in
      git@github.com:*)       url="https://github.com/${url#git@github.com:}" ;;
      ssh://git@github.com/*) url="https://github.com/${url#ssh://git@github.com/}" ;;
      *) return 1 ;;
    esac
    gh auth token >/dev/null 2>&1 || return 1
  elif ! gh auth token >/dev/null 2>&1; then
    GIT_TERMINAL_PROMPT=0 git clone -- "$url" "$dest"
    return
  fi
  GIT_TERMINAL_PROMPT=0 git -c credential.https://github.com.helper= \
    -c 'credential.https://github.com.helper=!gh auth git-credential' clone -- "$url" "$dest"
}

ensure_memory_symlink_shell() {
  local egregore_dir="$1" mem_dir_name="$2"
  local mem_link="${egregore_dir}/memory"
  if [ -L "$mem_link" ]; then
    if [ -e "$mem_link" ]; then
      return 0
    fi
    rm -f "$mem_link" 2>/dev/null || true
  elif [ -e "$mem_link" ]; then
    return 0
  fi
  ln -s "../${mem_dir_name}" "$mem_link" 2>/dev/null || true
}

# Clone any missing sibling shared memory + project repos declared in
# egregore.json (supports same-org names, cross-org "owner/repo", and
# explicit {name, owner|repo|url} objects). Uses non-whitespace "|" delimiter
# so empty fields never collapse under Bash 3.2 IFS splitting.
hydrate_managed_repos_shell() {
  local egregore_dir="$1"
  command -v jq >/dev/null 2>&1 || return 0
  [ -f "${egregore_dir}/egregore.json" ] || return 0

  local parent_dir default_org mem_raw
  parent_dir="$(dirname "$egregore_dir")"
  default_org="$(jq -r '.github_org // empty' "${egregore_dir}/egregore.json" 2>/dev/null || true)"
  mem_raw="$(jq -r '.memory_repo // empty' "${egregore_dir}/egregore.json" 2>/dev/null || true)"

  # 1. Hydrate shared memory repo + repair dangling memory symlink if needed
  if [ -n "$mem_raw" ]; then
    local mem_url="" mem_dir_name=""
    mem_raw="${mem_raw%/}"
    if is_safe_remote_url_shell "$mem_raw"; then
      mem_url="$mem_raw"
      mem_dir_name="${mem_url##*/}"
      mem_dir_name="${mem_dir_name%.git}"
    elif validate_owner_repo "$mem_raw"; then
      mem_url="https://github.com/${mem_raw%.git}.git"
      mem_dir_name="${mem_raw#*/}"
      mem_dir_name="${mem_dir_name%.git}"
    elif [ -n "$default_org" ] && validate_owner_repo "${default_org}/${mem_raw%.git}"; then
      mem_dir_name="${mem_raw%.git}"
      mem_url="https://github.com/${default_org}/${mem_dir_name}.git"
    fi
    case "$mem_dir_name" in
      ""|"."|".."|-*|*/*) mem_url="" ;;
    esac
    if [ -n "$mem_url" ]; then
      local mem_dir="${parent_dir}/${mem_dir_name}"
      if [ -d "${mem_dir}/.git" ] || [ -f "${mem_dir}/.git" ]; then
        configure_repo_git_creds "$mem_dir"
        ensure_memory_symlink_shell "$egregore_dir" "$mem_dir_name"
      elif [ ! -e "$mem_dir" ]; then
        if run_step "Shared memory" "cloned" clone_repo_quiet_cmd "$mem_url" "$mem_dir"; then
          configure_repo_git_creds "$mem_dir"
          ensure_memory_symlink_shell "$egregore_dir" "$mem_dir_name"
        else
          record_failure "Shared memory" "run this command again"
        fi
      fi
    fi
  fi

  # 2. Hydrate declared managed project repos
  local raw_name raw_owner raw_repo raw_url
  while IFS='|' read -r raw_name raw_owner raw_repo raw_url; do
    local owner="$raw_owner" repo="$raw_repo" dir_name="" url="$raw_url"
    if [ -n "$url" ]; then
      url="${url%/}"
      is_safe_remote_url_shell "$url" || continue
      local base_part="${url##*/}"
      base_part="${base_part%.git}"
      [ -n "$repo" ] || repo="$base_part"
      dir_name="${raw_name:-$repo}"
    else
      local src="${raw_name:-$repo}"
      [ -n "$src" ] || continue
      if [[ "$src" == */* ]]; then
        local parsed_owner="${src%%/*}"
        if [ -n "$owner" ] && [ "$(to_lower "$owner")" != "$(to_lower "$parsed_owner")" ]; then
          continue
        fi
        [ -n "$owner" ] || owner="$parsed_owner"
        repo="${src#*/}"
        repo="${repo%.git}"
        dir_name="$repo"
      else
        [ -n "$owner" ] || owner="$default_org"
        [ -n "$repo" ] || repo="${src%.git}"
        dir_name="${raw_name:-$repo}"
        dir_name="${dir_name%.git}"
      fi
      validate_owner_repo "${owner}/${repo}" || continue
      url="https://github.com/${owner}/${repo}.git"
    fi

    case "$dir_name" in
      ""|"."|".."|-*|*/*) continue ;;
    esac

    local repo_dir="${parent_dir}/${dir_name}"
    if [ -d "${repo_dir}/.git" ] || [ -f "${repo_dir}/.git" ]; then
      configure_repo_git_creds "$repo_dir"
    elif [ -e "$repo_dir" ]; then
      row_warn "Project: ${dir_name}" "folder exists but is not a git repo — skipped"
    else
      if run_step "Project: ${dir_name}" "cloned" clone_repo_quiet_cmd "$url" "$repo_dir"; then
        configure_repo_git_creds "$repo_dir"
      else
        record_failure "Project: ${dir_name}" "run this command again"
      fi
    fi
  done < <(jq -r '.repos[]? | (if type == "string" then [., "", "", ""] else [(.name // ""), (.owner // ""), (.repo // ""), (.url // "")] end) | map(tostring | gsub("[|\r\n]"; "")) | join("|")' "${egregore_dir}/egregore.json" 2>/dev/null || true)
}

wire_workspace_harnesses() {
  local target_dir="$1"
  [ -f "${target_dir}/egregore.json" ] || return 0
  if [ "$WANT_CODEX" = "1" ]; then
    run_step "Codex harness" "wired" npx -y create-egregore@latest --add-harness codex --instance "$target_dir" || true
  fi
  if [ "$WANT_PI" = "1" ]; then
    run_step "Pi harness" "wired" npx -y create-egregore@latest --add-harness pi --instance "$target_dir" || true
  fi
  # Antigravity has one connection for the whole Mac. The launcher points it at
  # the Egregore being opened; connecting it here would leave the last one.
  if [ "$WANT_AGY" = "1" ]; then
    row_info "Antigravity" "start it with egregore --agy (Egregore 0.24 or newer)"
  fi
}

link_single_org() {
  local owner_repo="$1" slug_hint="${2:-}"
  if ! validate_owner_repo "$owner_repo"; then
    row_err "Invalid org repo" "$owner_repo"
    record_failure "Link: ${owner_repo}" "use <owner>/<repo>"
    return 1
  fi
  local owner="${owner_repo%%/*}"
  local repo_name="${owner_repo#*/}"

  if [ -z "$slug_hint" ] && command -v gh >/dev/null 2>&1 && command -v jq >/dev/null 2>&1 && gh auth token >/dev/null 2>&1; then
    slug_hint="$(gh api "repos/${owner_repo}/contents/egregore.json" --jq '.content' 2>/dev/null | tr -d '\n' | decode_base64 | jq -r '.slug // empty' 2>/dev/null || true)"
  fi

  local target_dir parent_dir
  target_dir="$(resolve_org_workspace_shell "$owner" "$repo_name" "$slug_hint")"
  parent_dir="$(dirname "$target_dir")"
  mkdir -p "$parent_dir"

  if [ -f "${target_dir}/egregore.json" ] && [ -f "${target_dir}/.egregore-state.json" ]; then
    row_ok "$owner_repo" "linked at ${target_dir/#$HOME/~}"
  else
    row_info "Joining ${owner_repo}" "into ${parent_dir/#$HOME/~}/"
    echo
    if has_terminal; then
      (cd "$parent_dir" && npx -y create-egregore@latest join "$owner_repo" --no-autolaunch --no-screens < /dev/tty) || record_failure "Join: ${owner_repo}" "run this command again"
    else
      (cd "$parent_dir" && npx -y create-egregore@latest join "$owner_repo" --no-autolaunch --no-screens) || record_failure "Join: ${owner_repo}" "run this command again"
    fi
    # Re-resolve in case create-egregore redirected into an alternate folder name
    if [ ! -f "${target_dir}/egregore.json" ]; then
      target_dir="$(resolve_org_workspace_shell "$owner" "$repo_name" "$slug_hint")"
      parent_dir="$(dirname "$target_dir")"
    fi
  fi

  if [ -f "${target_dir}/egregore.json" ]; then
    hydrate_managed_repos_shell "$target_dir"
    configure_workspace_git_creds "$target_dir"
    wire_workspace_harnesses "$target_dir"
    LINKED_PATHS+=("${parent_dir/#$HOME/~}")
  fi
}

discover_and_link_all_orgs() {
  if ! command -v gh >/dev/null 2>&1 || ! gh auth token >/dev/null 2>&1; then
    row_warn "Discovery" "sign into GitHub first (gh auth login), then run this command again"
    return 0
  fi
  if ! command -v jq >/dev/null 2>&1; then
    row_warn "Discovery" "jq is required for GitHub scanning — install jq, then run this command again"
    return 0
  fi

  local found_repos=() found_names=() found_slugs=()
  local full_name
  row_info "Scanning GitHub" "finding all Egregores you belong to…"
  # One request covers 100 repositories and their egregore.json, so every
  # repository is checked, however many there are.
  local listing="" page="" after="null" incomplete=0 org_name slug
  # shellcheck disable=SC2016
  local query='
    query($after: String) {
      viewer {
        repositories(
          first: 100, after: $after,
          affiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER],
          ownerAffiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER]
        ) {
          pageInfo { hasNextPage endCursor }
          nodes {
            name nameWithOwner isArchived
            object(expression: "HEAD:egregore.json") { ... on Blob { text } }
          }
        }
      }
    }'
  while [ -n "$after" ]; do
    # gh fails when GitHub leaves something out, and still prints the rest.
    page="$(gh api graphql -f query="$query" -F after="$after" 2>/dev/null || true)"
    if ! after="$(jq -er '.data.viewer.repositories.pageInfo
      | if .hasNextPage then (.endCursor // error("no cursor")) else "" end' <<< "$page" 2>/dev/null)"; then
      row_warn "Discovery" "GitHub didn't answer — run this command again"
      record_failure "Find your Egregores" "run this command again"
      return 0
    fi
    if jq -e '(.errors // []) | length > 0' <<< "$page" >/dev/null 2>&1; then incomplete=1; fi
    listing="${listing}${page}"
  done
  while IFS='|' read -r full_name org_name slug; do
    [ -n "$full_name" ] || continue
    found_repos+=("$full_name")
    found_names+=("${org_name:-$full_name}")
    found_slugs+=("$slug")
  done < <(jq -rs '
    # The owner/name a memory_repo value points at: an address, owner/name or a name.
    def full($owner): tostring | sub("/+$"; "") | sub("\\.git$"; "") | [scan("[^/:]+")] | .[-2:]
      | (if length == 1 then [$owner] + . else . end) | join("/") | ascii_downcase;
    [ .[].data.viewer.repositories.nodes[]?
      | select(. != null and (.isArchived | not) and .object.text != null)
      | .nameWithOwner as $repo | (.object.text | fromjson? // empty)
      | select(type == "object" and (.org_name or .slug or .memory_repo or .schema_version))
      | {repo: $repo, name: (.org_name // ""), slug: (.slug // ""),
         memory: ((.memory_repo // "") | full($repo | split("/")[0]))} ]
    | [.[] | select(.memory != (.repo | ascii_downcase)) | .memory] as $memories
    | .[] | select((.repo | ascii_downcase) as $repo | $memories | index($repo) | not)
    | [.repo, .name, .slug] | map(tostring | gsub("[|\r\n]"; "")) | join("|")' <<< "$listing" 2>/dev/null || true)

  if [ "$incomplete" = "1" ]; then
    row_warn "Discovery" "GitHub left some repositories out — an organization may need you to sign in"
    record_failure "Find all Egregores" "gh auth refresh, then run this again"
  fi

  if [ "${#found_repos[@]}" -eq 0 ]; then
    row_warn "Egregores found" "none detected on GitHub yet — use --org <owner/repo> or --new"
    return 0
  fi

  row_ok "Egregores found" "${#found_repos[@]} workspace(s) on GitHub"
  local idx=0
  while [ "$idx" -lt "${#found_repos[@]}" ]; do
    local r="${found_repos[$idx]}" n="${found_names[$idx]}" s="${found_slugs[$idx]}"
    local link_this=0
    if can_prompt && [ "${#found_repos[@]}" -gt 1 ]; then
      if prompt_yn "Link ${n} (${r}) and all its projects?" "y"; then
        link_this=1
      fi
    else
      link_this=1
    fi
    if [ "$link_this" = "1" ]; then
      link_single_org "$r" "$s"
    else
      row_info "$n" "skipped"
    fi
    idx=$((idx + 1))
  done
}

hydrate_workspace() {
  if [ -z "$ORG_REPO" ] && [ "$LINK_ALL" = "0" ] && [ "$CREATE_NEW" = "0" ]; then
    return 0
  fi

  section "WORKSPACE"

  if is_tcc_folder "$WORKSPACE_DIR"; then
    row_warn "Workspace folder" "moved from protected folder to ~/dev"
    WORKSPACE_DIR="${HOME}/dev"
  fi
  mkdir -p "$WORKSPACE_DIR"

  if [ "$SKIP_AUTH" = "0" ] && ! gh auth token >/dev/null 2>&1; then
    row_info "GitHub sign-in" "opening browser login via gh…"
    echo
    if has_terminal; then
      gh auth login < /dev/tty
    else
      gh auth login
    fi
  elif gh auth token >/dev/null 2>&1; then
    local gh_user
    gh_user="$(gh api user --jq '.login' 2>/dev/null || echo signed in)"
    row_ok "GitHub auth" "signed in as ${gh_user}"
  fi

  ensure_git_identity

  if [ "$LINK_ALL" = "1" ]; then
    discover_and_link_all_orgs
  elif [ -n "$ORG_REPO" ]; then
    link_single_org "$ORG_REPO"
  elif [ "$CREATE_NEW" = "1" ]; then
    row_info "New Egregore" "launching setup in ${WORKSPACE_DIR}"
    echo
    if has_terminal; then
      (cd "$WORKSPACE_DIR" && npx -y create-egregore@latest --open < /dev/tty)
    else
      (cd "$WORKSPACE_DIR" && npx -y create-egregore@latest --open)
    fi
  fi
}

harness_likely_signed_in() {
  local h="$1"
  case "$h" in
    claude)
      [ -f "${HOME}/.claude/.credentials.json" ] || [ -f "${HOME}/.claude.json" ]
      ;;
    codex)
      [ -f "${HOME}/.codex/auth.json" ]
      ;;
    agy)
      [ -d "${HOME}/.gemini/antigravity-cli" ] && ls "${HOME}/.gemini/antigravity-cli" >/dev/null 2>&1
      ;;
    pi)
      [ -f "${HOME}/.pi/agent/auth.json" ]
      ;;
    *)
      return 1
      ;;
  esac
}

run_guided_auth_sprint() {
  [ "$SKIP_AUTH" = "0" ] || return 0
  can_prompt || return 0

  local pending=()
  if [ "$WANT_CLAUDE" = "1" ] && command -v claude >/dev/null 2>&1 && ! harness_likely_signed_in claude; then
    pending+=("claude")
  fi
  if [ "$WANT_CODEX" = "1" ] && command -v codex >/dev/null 2>&1 && ! harness_likely_signed_in codex; then
    pending+=("codex")
  fi
  if [ "$WANT_AGY" = "1" ] && command -v agy >/dev/null 2>&1 && ! harness_likely_signed_in agy; then
    pending+=("agy")
  fi
  if [ "$WANT_PI" = "1" ] && command -v pi >/dev/null 2>&1 && ! harness_likely_signed_in pi; then
    pending+=("pi")
  fi

  [ "${#pending[@]}" -gt 0 ] || return 0

  section "ACCOUNT SIGN-IN SPRINT"
  row_info "Pending sign-ins" "${#pending[@]} tool(s) not signed in yet"
  echo
  if ! prompt_yn "Walk through those sign-ins one by one now?" "n"; then
    return 0
  fi

  local i=0 total="${#pending[@]}" h label hint cmd
  for h in "${pending[@]}"; do
    i=$((i + 1))
    case "$h" in
      claude) label="Claude Code"; hint="Opens Anthropic browser sign-in. Exit with /exit once signed in."; cmd="claude" ;;
      codex)  label="Codex";       hint="Opens ChatGPT browser sign-in. First run in a repo: pick 'Trust all and continue' for Egregore's hooks."; cmd="codex" ;;
      agy)    label="Antigravity"; hint="Opens Google browser sign-in. Exit once signed in."; cmd="agy" ;;
      pi)     label="Pi";          hint="Run /login inside Pi, then /quit to return here."; cmd="pi" ;;
    esac
    echo
    printf '    %s[%d/%d]%s %s  %s\n' "$C_CYAN" "$i" "$total" "$C_RESET" "$(bold "$label")" "$(dim "$hint")"
    if prompt_yn "Launch ${label} now?" "y"; then
      if has_terminal; then
        "$cmd" < /dev/tty || true
      else
        "$cmd" || true
      fi
      row_ok "$label" "sign-in step finished"
    else
      row_info "$label" "skipped — run '${cmd}' anytime"
    fi
  done
}

print_closing_card() {
  local total_sec=$(( $(date +%s) - START_EPOCH ))
  local timing="${total_sec}s"
  if [ "$total_sec" -ge 60 ]; then
    timing="$((total_sec / 60))m $((total_sec % 60))s"
  fi

  echo
  box_top
  if [ "${#FAILED_LABELS[@]}" -gt 0 ]; then
    box_row "ALMOST READY" "finished in ${timing}" "$C_BOLD$C_YELLOW" "$C_DIM"
  else
    box_row "READY" "finished in ${timing}" "$C_BOLD$C_GREEN" "$C_DIM"
  fi
  box_sep

  if [ "${#FAILED_LABELS[@]}" -gt 0 ]; then
    box_row "NEEDS ATTENTION" "${#FAILED_LABELS[@]} item(s) to retry" "$C_BOLD$C_YELLOW" "$C_DIM"
    local fi_idx=0
    while [ "$fi_idx" -lt "${#FAILED_LABELS[@]}" ]; do
      box_row "✗ ${FAILED_LABELS[$fi_idx]}" "${FAILED_HINTS[$fi_idx]}" "$C_YELLOW" "$C_DIM"
      fi_idx=$((fi_idx + 1))
    done
    box_sep
  fi

  if [ "${#LINKED_PATHS[@]}" -gt 0 ]; then
    box_row "WORKSPACES" "${#LINKED_PATHS[@]} linked" "$C_BOLD" "$C_DIM"
    local lp_idx=0
    while [ "$lp_idx" -lt "${#LINKED_PATHS[@]}" ]; do
      box_row "→ ${LINKED_PATHS[$lp_idx]}/" "" "$C_CYAN"
      lp_idx=$((lp_idx + 1))
    done
    box_sep
  fi

  local idx=1 remaining=0
  box_row "SIGN IN ONCE" "only your accounts remain" "$C_BOLD" "$C_DIM"
  if ! gh auth token >/dev/null 2>&1; then
    box_row "[${idx}] gh auth login" "GitHub" "$C_WHITE" "$C_DIM"
    idx=$((idx + 1)); remaining=$((remaining + 1))
  fi
  if [ "$WANT_CLAUDE" = "1" ] && ! harness_likely_signed_in claude; then
    box_row "[${idx}] claude" "Anthropic account" "$C_WHITE" "$C_DIM"
    idx=$((idx + 1)); remaining=$((remaining + 1))
  fi
  if [ "$WANT_CODEX" = "1" ] && ! harness_likely_signed_in codex; then
    box_row "[${idx}] codex" "ChatGPT · pick Trust hooks once" "$C_WHITE" "$C_DIM"
    idx=$((idx + 1)); remaining=$((remaining + 1))
  fi
  if [ "$WANT_AGY" = "1" ] && ! harness_likely_signed_in agy; then
    box_row "[${idx}] agy" "Google account" "$C_WHITE" "$C_DIM"
    idx=$((idx + 1)); remaining=$((remaining + 1))
  fi
  if [ "$WANT_PI" = "1" ] && ! harness_likely_signed_in pi; then
    box_row "[${idx}] pi" "then run /login" "$C_WHITE" "$C_DIM"
    idx=$((idx + 1)); remaining=$((remaining + 1))
  fi
  if [ "$remaining" -eq 0 ]; then
    box_row "✓ All selected accounts appear signed in" "" "$C_GREEN"
  fi
  box_sep

  if [ -n "$ORG_REPO" ] || [ "$LINK_ALL" = "1" ] || [ "$CREATE_NEW" = "1" ]; then
    box_row "→ Open a new terminal (or Rex) and run: egregore" "" "$C_CYAN"
  else
    box_row "→ Next: run this again with --link, or npx -y create-egregore@latest" "" "$C_CYAN"
  fi
  box_bot
  printf '  %sFull install log: %s%s\n\n' "$C_DIM" "$LOG_FILE" "$C_RESET"
}

# ── Main ───────────────────────────────────────────────────────────

if [ "$(uname -s)" != "Darwin" ]; then
  err "bootstrap-macos.sh is for macOS (detected: $(uname -s))."
  exit 1
fi

activate_paths_in_shell
resolve_harnesses

if [ "$MODE_CHECK" = "1" ]; then
  print_banner "Checking whether this Mac is ready for Egregore."
  print_machine_report
  exit $?
fi

print_banner "Preparing this Mac for shared memory and your AI harnesses."

FREE_GB="$(disk_free_gb)"
if [ "$FREE_GB" -lt "$MIN_DISK_GB" ] && [ "$FORCE_DISK" = "0" ]; then
  row_err "Disk space" "only ${FREE_GB} GB free (need at least ${MIN_DISK_GB} GB)"
  info "Free up disk space or re-run with --force-disk."
  exit 1
elif [ "$FREE_GB" -lt "$WARN_DISK_GB" ]; then
  row_warn "Disk space" "${FREE_GB} GB free (${WARN_DISK_GB}+ GB recommended)"
fi

if is_tcc_folder "$WORKSPACE_DIR"; then
  warn "Workspace path ${WORKSPACE_DIR} is inside a macOS TCC-protected folder; defaulting to ${HOME}/dev."
  WORKSPACE_DIR="${HOME}/dev"
fi

if [ "$MODE_DRY_RUN" = "1" ]; then
  print_machine_report || true
  section "DRY RUN PLAN (NO CHANGES MADE)"
  row_info "Architecture" "${ARCH_LABEL} (${ARCH} · ${BREW_PREFIX})"
  printf '    %s◦%s  Workspace dir:   %s\n' "$C_CYAN" "$C_RESET" "$WORKSPACE_DIR"
  row_info "Claude channel" "${CLAUDE_VIA}"
  row_info "Rex terminal" "$([ "$WITH_REX" = "1" ] && echo included || echo skipped)"
  [ -n "$ORG_REPO" ] && row_info "Org hydration" "${ORG_REPO} → ${WORKSPACE_DIR}/<slug>/"
  [ "$LINK_ALL" = "1" ] && row_info "Multi-org link" "auto-discover all your Egregores → ${WORKSPACE_DIR}/<slug>/"
  [ "$CREATE_NEW" = "1" ] && row_info "New Egregore" "npx -y create-egregore@latest --open"
  echo
  row_info "Brewfile" "declarative package set"
  build_brewfile | sed 's/^/      /'
  if [ "$WANT_CLAUDE" = "1" ] && [ "$CLAUDE_VIA" = "native" ]; then
    echo
    row_info "Native installer" "curl -fsSL https://claude.ai/install.sh | bash"
  fi
  echo
  exit 0
fi

ensure_sudo_once
ensure_foundation
ensure_core_tools
ensure_harnesses_and_rex
hydrate_workspace
run_guided_auth_sprint
print_closing_card
