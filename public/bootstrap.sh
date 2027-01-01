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
WITH_REX=""            # "" = ask/default, "1" = install, "0" = skip
CLAUDE_VIA="native"    # "native" (auto-updates) or "brew" (cask)
HARNESSES_ARG=""       # comma-separated: claude,codex,agy,pi,none,all
ORG_REPO=""            # --org owner/repo (join / hydrate existing org)
CREATE_NEW=0           # --new (launch create-egregore --open)
WORKSPACE_DIR="${HOME}/dev"

SUDO_KEEPALIVE_PID=""

# ── Output Helpers ─────────────────────────────────────────────────

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  C_RESET=$'\033[0m'
  C_BOLD=$'\033[1m'
  C_DIM=$'\033[2m'
  C_RED=$'\033[31m'
  C_GREEN=$'\033[32m'
  C_YELLOW=$'\033[33m'
  C_CYAN=$'\033[36m'
else
  C_RESET="" C_BOLD="" C_DIM="" C_RED="" C_GREEN="" C_YELLOW="" C_CYAN=""
fi

ok()   { printf '  %s✓%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }
warn() { printf '  %s⚠%s %s\n' "$C_YELLOW" "$C_RESET" "$*"; }
err()  { printf '  %s✗%s %s\n' "$C_RED" "$C_RESET" "$*" >&2; }
info() { printf '  %s◆%s %s\n' "$C_CYAN" "$C_RESET" "$*"; }
dim()  { printf '%s%s%s' "$C_DIM" "$*" "$C_RESET"; }
bold() { printf '%s%s%s' "$C_BOLD" "$*" "$C_RESET"; }
step() { printf '\n%s── %s ──%s\n' "$C_BOLD" "$*" "$C_RESET"; }

cleanup() {
  if [ -n "$SUDO_KEEPALIVE_PID" ]; then
    kill "$SUDO_KEEPALIVE_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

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
  --org <owner/repo>       After deps install, join/hydrate this Egregore instance
  --new                    After deps install, create a new Egregore (create-egregore)
  --workspace-dir <path>   Parent folder for Egregore repos (default: ~/dev)
  --skip-auth              Skip interactive gh login and harness Auth Sprint prompts
  --check                  Read-only machine readiness report (no changes)
  --dry-run                Show exact install plan and Brewfile without running
  --force-disk             Continue even if free disk space is below minimum
  -y, --yes                Accept defaults without interactive prompts
  -h, --help               Show this help

Examples:
  # Brand-new MacBook Pro with full stack + org hydration:
  bash bootstrap-macos.sh --all --org acme-org/egregore

  # Preview everything without modifying the machine:
  bash bootstrap-macos.sh --all --dry-run

  # Audit current machine readiness:
  bash bootstrap-macos.sh --check
EOF
}

to_lower() {
  printf '%s' "$1" | tr '[:upper:]' '[:lower:]'
}

can_prompt() {
  [ "$ASSUME_YES" = "0" ] && [ -t 0 ] && [ -t 1 ]
}

prompt_yn() {
  local question="$1" default="${2:-y}" hint answer
  if [ "$default" = "y" ]; then hint="[Y/n]"; else hint="[y/N]"; fi
  if ! can_prompt; then
    [ "$default" = "y" ]
    return
  fi
  printf '  %s %s ' "$question" "$hint"
  read -r answer || answer=""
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
    --check)
      MODE_CHECK=1
      shift
      ;;
    --dry-run)
      MODE_DRY_RUN=1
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

if [ -n "$ORG_REPO" ] && [[ "$ORG_REPO" != */* ]]; then
  err "--org must be in <owner>/<repo> format (got: $ORG_REPO)"
  exit 2
fi

# ── Environment Helpers ────────────────────────────────────────────

ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  BREW_PREFIX="/opt/homebrew"
else
  BREW_PREFIX="/usr/local"
fi
BREW_BIN="${BREW_PREFIX}/bin/brew"

# Load Homebrew & ~/.local/bin into this shell if already installed so checks
# see the real machine state even from a fresh Terminal before ~/.zprofile runs.
activate_paths_in_shell() {
  if [ -x "$BREW_BIN" ]; then
    eval "$("$BREW_BIN" shellenv)"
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
      echo
      info "Which AI harnesses do you want installed?"
      echo "    1) All four — Claude Code, Codex, Antigravity (agy), Pi  $(dim "(recommended for full Egregore)")"
      echo "    2) Claude Code only"
      echo "    3) Claude Code + Codex"
      echo "    4) Custom comma-separated list (e.g. claude,codex,agy,pi)"
      echo "    5) None (core Egregore dependencies only)"
      printf '  Choose [1]: '
      local pick=""
      read -r pick || pick=""
      pick="${pick:-1}"
      case "$pick" in
        1) raw="claude,codex,agy,pi" ;;
        2) raw="claude" ;;
        3) raw="claude,codex" ;;
        4)
          printf '  Harnesses (claude,codex,agy,pi): '
          read -r raw || raw="claude"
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
      if prompt_yn "Install Rex terminal multiplexer (brew cask rex-app)?" "y"; then
        WITH_REX="1"
      else
        WITH_REX="0"
      fi
    else
      WITH_REX="0"
    fi
  fi
}

# ── Diagnostic Check Report (--check and post-install summary) ─────

print_machine_report() {
  local core_missing=0
  local free_gb
  free_gb="$(disk_free_gb)"

  step "Machine Readiness"
  ok "macOS $(sw_vers -productVersion 2>/dev/null || echo unknown) (${ARCH})"
  if [ "$free_gb" -lt "$MIN_DISK_GB" ]; then
    err "Free disk space: ${free_gb} GB (need at least ${MIN_DISK_GB} GB)"
    core_missing=1
  elif [ "$free_gb" -lt "$WARN_DISK_GB" ]; then
    warn "Free disk space: ${free_gb} GB (${WARN_DISK_GB}+ GB recommended for harnesses + QMD models)"
  else
    ok "Free disk space: ${free_gb} GB"
  fi

  if xcode-select -p >/dev/null 2>&1; then
    ok "Xcode Command Line Tools"
  else
    err "Xcode Command Line Tools — missing"
    core_missing=1
  fi

  if command -v brew >/dev/null 2>&1; then
    ok "Homebrew — $(brew --version 2>/dev/null | head -n 1)"
  else
    err "Homebrew — missing"
    core_missing=1
  fi

  # Core Egregore dependencies
  for tool in git gh jq; do
    if command -v "$tool" >/dev/null 2>&1; then
      local ver=""
      case "$tool" in
        git) ver="$(git --version 2>/dev/null | head -n 1)" ;;
        gh)  ver="$(gh --version 2>/dev/null | head -n 1)" ;;
        jq)  ver="$(jq --version 2>/dev/null | head -n 1)" ;;
      esac
      ok "${tool} — ${ver:-installed}"
    else
      err "${tool} — missing (brew install ${tool})"
      core_missing=1
    fi
  done

  # Node >= 22
  local nm
  nm="$(node_major)"
  if [ "$nm" -ge "$MIN_NODE_MAJOR" ]; then
    ok "node — $(node --version 2>/dev/null) ($(command -v node))"
  elif [ "$nm" -gt 0 ]; then
    warn "node — $(node --version 2>/dev/null) found; Node ${MIN_NODE_MAJOR}+ recommended (brew install node)"
    core_missing=1
  else
    err "node — missing (brew install node)"
    core_missing=1
  fi

  # Python >= 3.11 (catch Apple /usr/bin/python3 3.9 trap!)
  local py_ver py_path
  py_ver="$(python_version_str)"
  py_path="$(command -v python3 2>/dev/null || true)"
  if python_meets_min; then
    ok "python3 — Python ${py_ver} (${py_path})"
  elif [ -n "$py_ver" ]; then
    err "python3 — Python ${py_ver} at ${py_path} (Egregore Runtime requires Python 3.${MIN_PYTHON_MINOR}+; install brew install python@3.13)"
    core_missing=1
  else
    err "python3 — missing (brew install python@3.13)"
    core_missing=1
  fi

  # GitHub auth
  if command -v gh >/dev/null 2>&1 && gh auth token >/dev/null 2>&1; then
    local gh_user
    gh_user="$(gh api user --jq '.login' 2>/dev/null || echo authenticated)"
    ok "GitHub CLI auth — signed in as ${gh_user}"
  elif command -v gh >/dev/null 2>&1; then
    warn "GitHub CLI auth — not signed in (run: gh auth login)"
  fi

  # Harnesses & Terminal
  step "Harnesses & Terminal"
  if command -v claude >/dev/null 2>&1; then
    ok "Claude Code — $(command -v claude)"
  else
    warn "Claude Code — not installed (curl -fsSL https://claude.ai/install.sh | bash)"
  fi
  if command -v codex >/dev/null 2>&1; then
    ok "Codex — $(command -v codex)"
  else
    warn "Codex — not installed (brew install --cask codex)"
  fi
  if command -v agy >/dev/null 2>&1; then
    ok "Antigravity (agy) — $(command -v agy)"
  else
    warn "Antigravity (agy) — not installed (brew install --cask antigravity-cli)"
  fi
  if command -v pi >/dev/null 2>&1; then
    ok "Pi — $(command -v pi)"
  else
    warn "Pi — not installed (brew install pi-coding-agent)"
  fi
  if command -v rex >/dev/null 2>&1 || [ -d "/Applications/Rex.app" ]; then
    ok "Rex — $(command -v rex 2>/dev/null || echo '/Applications/Rex.app')"
  else
    warn "Rex — not installed (brew install --cask rex-app)"
  fi
  if command -v egregore >/dev/null 2>&1; then
    ok "egregore launcher — $(egregore --version 2>/dev/null || command -v egregore)"
  else
    info "egregore launcher — installed automatically by create-egregore"
  fi

  return "$core_missing"
}

# ── Generate Declarative Brewfile ──────────────────────────────────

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

# ── Install Steps ──────────────────────────────────────────────────

ensure_sudo_once() {
  # Only prompt if something ahead may need admin privileges.
  local needs_sudo=0
  xcode-select -p >/dev/null 2>&1 || needs_sudo=1
  command -v brew >/dev/null 2>&1 || needs_sudo=1
  [ "$WANT_CODEX" = "1" ] || [ "$WANT_AGY" = "1" ] || [ "$WITH_REX" = "1" ] && needs_sudo=1
  [ "$WANT_CLAUDE" = "1" ] && [ "$CLAUDE_VIA" = "brew" ] && needs_sudo=1

  if [ "$needs_sudo" = "1" ]; then
    step "Administrator Authorization"
    info "Asking for your macOS password once upfront so Homebrew and casks run uninterrupted."
    sudo -v
    (
      while true; do
        sudo -n true
        sleep 50
        kill -0 "$$" 2>/dev/null || exit 0
      done
    ) >/dev/null 2>&1 &
    SUDO_KEEPALIVE_PID=$!
    ok "Admin session cached for this install"
  fi
}

ensure_xcode_clt() {
  step "Xcode Command Line Tools"
  if xcode-select -p >/dev/null 2>&1; then
    ok "Already installed"
    return 0
  fi

  info "Installing Xcode Command Line Tools non-interactively via softwareupdate..."
  local marker="/tmp/.com.apple.dt.CommandLineTools.installondemand.in-progress"
  touch "$marker"
  local label=""
  label="$(softwareupdate -l 2>/dev/null \
    | grep -E '^\* Label: Command Line Tools' \
    | head -n 1 \
    | sed 's/^\* Label: //')"
  if [ -z "$label" ]; then
    label="$(softwareupdate -l 2>/dev/null \
      | grep -E 'Command Line Tools' \
      | head -n 1 \
      | sed 's/^[[:space:]]*\* //; s/^Label: //')"
  fi

  if [ -n "$label" ]; then
    info "Found Apple package: ${label}"
    softwareupdate -i "$label" --verbose
    rm -f "$marker"
    ok "Xcode Command Line Tools installed"
  else
    rm -f "$marker"
    warn "Apple softwareupdate catalog returned no CLT package — launching native installer dialog."
    xcode-select --install || true
    err "Finish the Apple Command Line Tools dialog, then re-run this same command."
    exit 1
  fi
}

ensure_homebrew() {
  step "Homebrew & Shell PATH"
  if [ ! -x "$BREW_BIN" ] && ! command -v brew >/dev/null 2>&1; then
    info "Installing Homebrew non-interactively..."
    NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    ok "Homebrew installed at ${BREW_PREFIX}"
  else
    ok "Homebrew already installed"
  fi

  local shellenv_line="eval \"\$(${BREW_BIN} shellenv)\""
  if [ -x "$BREW_BIN" ]; then
    eval "$("$BREW_BIN" shellenv)"
    if ensure_line_in_file "${HOME}/.zprofile" "$shellenv_line"; then
      ok "Added Homebrew PATH to ~/.zprofile and activated it in this shell"
    else
      ok "Homebrew PATH already configured in ~/.zprofile and active in this shell"
    fi
  fi
}

install_brew_bundle() {
  step "Installing Core & Selected Packages (Brewfile)"
  local brewfile_content
  brewfile_content="$(build_brewfile)"
  printf '%s\n' "$brewfile_content" | sed 's/^/    /'
  echo

  export HOMEBREW_NO_AUTO_UPDATE="${HOMEBREW_NO_AUTO_UPDATE:-0}"
  if ! printf '%s\n' "$brewfile_content" | brew bundle --file=- --no-upgrade; then
    # If pi-coding-agent formula isn't in the local tap yet, fall back cleanly to npm.
    if [ "$WANT_PI" = "1" ] && ! command -v pi >/dev/null 2>&1; then
      warn "Brewfile reported an issue — retrying core/casks and installing Pi via npm fallback..."
      printf '%s\n' "$brewfile_content" | grep -v 'pi-coding-agent' | brew bundle --file=- --no-upgrade
    else
      err "brew bundle did not complete cleanly. Review the output above and re-run."
      exit 1
    fi
  fi

  # Ensure Homebrew's python@3.13 shadows macOS's /usr/bin/python3 (3.9).
  local py313_bin="${BREW_PREFIX}/opt/python@3.13/libexec/bin"
  if [ -d "$py313_bin" ]; then
    export PATH="${py313_bin}:${PATH}"
    if ! python_meets_min; then
      ensure_line_in_file "${HOME}/.zprofile" "export PATH=\"${py313_bin}:\$PATH\"" || true
      ok "Prioritized Python 3.13 in ~/.zprofile"
    fi
  fi

  # Pi fallback via npm if brew didn't supply `pi`.
  if [ "$WANT_PI" = "1" ] && ! command -v pi >/dev/null 2>&1; then
    info "Installing Pi via npm (--ignore-scripts)..."
    npm install -g --ignore-scripts @earendil-works/pi-coding-agent
    ok "Pi installed via npm"
  fi
}

install_claude_native_if_selected() {
  if [ "$WANT_CLAUDE" = "1" ] && [ "$CLAUDE_VIA" = "native" ]; then
    step "Claude Code (Native Auto-Updating Installer)"
    if command -v claude >/dev/null 2>&1; then
      ok "Claude Code already installed ($(command -v claude))"
    else
      info "Installing Claude Code via Anthropic's native installer..."
      curl -fsSL https://claude.ai/install.sh | bash
      # shellcheck disable=SC2016
      local local_bin_line='export PATH="$HOME/.local/bin:$PATH"'
      if [ -d "${HOME}/.local/bin" ]; then
        export PATH="${HOME}/.local/bin:${PATH}"
        ensure_line_in_file "${HOME}/.zprofile" "$local_bin_line" || true
        ensure_line_in_file "${HOME}/.zshrc" "$local_bin_line" || true
      fi
      if command -v claude >/dev/null 2>&1; then
        ok "Claude Code installed and active in PATH ($(command -v claude))"
      else
        warn "Claude Code installed to ~/.local/bin; open a new terminal if 'claude' is not found."
      fi
    fi
  fi
}

configure_rex_if_selected() {
  if [ "$WITH_REX" = "1" ]; then
    step "Rex Terminal Setup"
    if command -v rex >/dev/null 2>&1; then
      if rex skill setup >/dev/null 2>&1; then
        ok "Rex CLI detected and agent skill installed (rex skill setup)"
      else
        ok "Rex CLI detected at $(command -v rex)"
      fi
    elif [ -d "/Applications/Rex.app" ]; then
      ok "Rex.app installed in /Applications — launch Rex once to start the local server and register the 'rex' CLI"
    fi
  fi
}

hydrate_workspace() {
  if [ -z "$ORG_REPO" ] && [ "$CREATE_NEW" = "0" ]; then
    return 0
  fi

  step "GitHub Authentication & Egregore Workspace"

  if is_tcc_folder "$WORKSPACE_DIR"; then
    warn "${WORKSPACE_DIR} is a macOS TCC-protected folder (harnesses like Codex can fail with permission errors there)."
    WORKSPACE_DIR="${HOME}/dev"
    info "Using ${WORKSPACE_DIR} instead."
  fi
  mkdir -p "$WORKSPACE_DIR"

  if [ "$SKIP_AUTH" = "0" ] && ! gh auth token >/dev/null 2>&1; then
    info "Signing in to GitHub (first-party gh device/browser flow)..."
    gh auth login
  fi

  if [ -n "$ORG_REPO" ]; then
    local repo_name="${ORG_REPO#*/}"
    local target_dir="${WORKSPACE_DIR}/${repo_name}"

    if [ -f "${target_dir}/egregore.json" ]; then
      ok "Existing Egregore checkout found at ${target_dir}"
    else
      info "Joining ${ORG_REPO} inside ${WORKSPACE_DIR}..."
      (cd "$WORKSPACE_DIR" && npx -y create-egregore@latest join "$ORG_REPO")
    fi

    if [ -f "${target_dir}/egregore.json" ]; then
      if [ "$WANT_CODEX" = "1" ]; then
        info "Ensuring Codex harness support in ${target_dir}..."
        npx -y create-egregore@latest --add-harness codex --instance "$target_dir" || warn "Could not add Codex harness automatically"
      fi
      if [ "$WANT_PI" = "1" ]; then
        info "Ensuring Pi harness support in ${target_dir}..."
        npx -y create-egregore@latest --add-harness pi --instance "$target_dir" || warn "Could not add Pi harness automatically"
      fi
      if [ "$WANT_AGY" = "1" ] && command -v agy >/dev/null 2>&1 && [ -x "${target_dir}/bin/egregore-mcp.sh" ]; then
        info "Registering Egregore MCP server with Antigravity (agy)..."
        if agy mcp add egregore -- "${target_dir}/bin/egregore-mcp.sh" --root "$target_dir" --harness antigravity >/dev/null 2>&1; then
          ok "Antigravity MCP bound to ${target_dir}"
        else
          warn "Antigravity MCP registration skipped (will auto-bind on 'egregore --agy')"
        fi
      fi
    fi
  elif [ "$CREATE_NEW" = "1" ]; then
    info "Starting new Egregore setup inside ${WORKSPACE_DIR}..."
    (cd "$WORKSPACE_DIR" && npx -y create-egregore@latest --open)
  fi
}

print_auth_sprint() {
  step "Next — Quick Auth Sprint"
  info "Everything local is installed. Only vendor sign-ins remain:"
  if ! gh auth token >/dev/null 2>&1; then
    printf '    %s1.%s GitHub:       %s\n' "$C_CYAN" "$C_RESET" "$(bold "gh auth login")"
  fi
  if [ "$WANT_CLAUDE" = "1" ]; then
    printf '    %s•%s Claude Code:  %s  %s\n' "$C_CYAN" "$C_RESET" "$(bold "claude")" "$(dim "(Anthropic browser sign-in)")"
  fi
  if [ "$WANT_CODEX" = "1" ]; then
    printf '    %s•%s Codex:        %s  %s\n' "$C_CYAN" "$C_RESET" "$(bold "codex")" "$(dim "(ChatGPT browser sign-in)")"
  fi
  if [ "$WANT_AGY" = "1" ]; then
    printf '    %s•%s Antigravity:  %s  %s\n' "$C_CYAN" "$C_RESET" "$(bold "agy")" "$(dim "(Google browser sign-in)")"
  fi
  if [ "$WANT_PI" = "1" ]; then
    printf '    %s•%s Pi:           %s  %s\n' "$C_CYAN" "$C_RESET" "$(bold "pi")" "$(dim "(then run /login inside Pi)")"
  fi
  if [ -z "$ORG_REPO" ] && [ "$CREATE_NEW" = "0" ]; then
    echo
    info "Then join or create your Egregore in $(bold "${WORKSPACE_DIR}"):"
    printf '    %s\n' "$(bold "mkdir -p \"${WORKSPACE_DIR}\" && cd \"${WORKSPACE_DIR}\" && npx -y create-egregore@latest")"
  fi
  echo
}

# ── Main ───────────────────────────────────────────────────────────

if [ "$(uname -s)" != "Darwin" ]; then
  err "bootstrap-macos.sh is for macOS (detected: $(uname -s))."
  exit 1
fi

activate_paths_in_shell
resolve_harnesses

if [ "$MODE_CHECK" = "1" ]; then
  print_machine_report
  exit $?
fi

printf '\n%s  EGREGORE · macOS One-Command Bootstrap%s\n' "$C_BOLD$C_CYAN" "$C_RESET"

# Preflight disk & workspace safety before touching the machine.
FREE_GB="$(disk_free_gb)"
if [ "$FREE_GB" -lt "$MIN_DISK_GB" ] && [ "$FORCE_DISK" = "0" ]; then
  err "Only ${FREE_GB} GB free on / (need at least ${MIN_DISK_GB} GB for Homebrew, runtimes, and harnesses)."
  info "Free up disk space or re-run with --force-disk to override."
  exit 1
elif [ "$FREE_GB" -lt "$WARN_DISK_GB" ]; then
  warn "Only ${FREE_GB} GB free (${WARN_DISK_GB}+ GB recommended)."
fi

if is_tcc_folder "$WORKSPACE_DIR"; then
  warn "Workspace path ${WORKSPACE_DIR} is inside a macOS TCC-protected folder; defaulting to ${HOME}/dev."
  WORKSPACE_DIR="${HOME}/dev"
fi

if [ "$MODE_DRY_RUN" = "1" ]; then
  print_machine_report || true
  step "Dry Run Plan (no changes made)"
  info "Architecture:    ${ARCH} (Homebrew prefix: ${BREW_PREFIX})"
  info "Workspace dir:   ${WORKSPACE_DIR}"
  info "Claude channel:  ${CLAUDE_VIA}"
  info "Rex included:    $([ "$WITH_REX" = "1" ] && echo yes || echo no)"
  [ -n "$ORG_REPO" ] && info "Org hydration:   ${ORG_REPO}"
  [ "$CREATE_NEW" = "1" ] && info "New Egregore:    npx -y create-egregore@latest --open"
  echo
  info "Brewfile to execute:"
  build_brewfile | sed 's/^/    /'
  if [ "$WANT_CLAUDE" = "1" ] && [ "$CLAUDE_VIA" = "native" ]; then
    echo
    info "Plus native installer: curl -fsSL https://claude.ai/install.sh | bash"
  fi
  echo
  exit 0
fi

ensure_sudo_once
ensure_xcode_clt
ensure_homebrew
install_brew_bundle
install_claude_native_if_selected
configure_rex_if_selected
hydrate_workspace

print_machine_report || true
print_auth_sprint
