#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: ./bootstrap.sh [options]

Install the small set of required tools, then stow the Pi configuration into
$HOME/.pi/agent.

Options:
  --adopt          Adopt conflicting existing Pi files into this checkout.
                   Review git diff before committing the result.
  --skip-install   Do not install stow or Pi if they are missing.
  --skip-pi        Do not install Pi if it is missing.
  -h, --help       Show this help.
EOF
}

die() {
  printf 'bootstrap: %s\n' "$*" >&2
  exit 1
}

install_stow() {
  if command -v stow >/dev/null 2>&1; then
    return
  fi

  if command -v apt-get >/dev/null 2>&1; then
    command -v sudo >/dev/null 2>&1 || die "sudo is required to install stow with apt"
    sudo apt-get update
    sudo apt-get install -y stow
  elif command -v brew >/dev/null 2>&1; then
    brew install stow
  else
    die "GNU Stow is missing; install it and rerun this script"
  fi
}

install_pi() {
  if command -v pi >/dev/null 2>&1; then
    return
  fi

  command -v npm >/dev/null 2>&1 || die "Pi is missing and npm is not installed"
  npm install -g --ignore-scripts @earendil-works/pi-coding-agent
}

adopt=0
install_missing_stow=1
install_missing_pi=1

while (($# > 0)); do
  case "$1" in
    --adopt)
      adopt=1
      ;;
    --skip-install)
      install_missing_stow=0
      install_missing_pi=0
      ;;
    --skip-pi)
      install_missing_pi=0
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      usage >&2
      die "unknown option: $1"
      ;;
  esac
  shift
done

repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
: "${HOME:?HOME must be set}"

if ((install_missing_stow)); then
  install_stow
fi
command -v stow >/dev/null 2>&1 || die "GNU Stow is required"

if ((install_missing_pi)); then
  install_pi
fi

cd -- "$repo_root"
stow_args=(--target="$HOME" --restow)
if ((adopt)); then
  stow_args+=(--adopt)
fi
stow "${stow_args[@]}" pi

printf 'Pi configuration linked from %s\n' "$repo_root/pi/.pi/agent"
