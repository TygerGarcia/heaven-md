#!/data/data/com.termux/files/usr/bin/bash
#
# Heaven-Md dependency installer for Termux (Android).
#
# Usage:
#   bash termux-deps.sh           # install system + Node.js dependencies
#   bash termux-deps.sh --clean   # remove node_modules first
#
# Run this from the project folder. It is safe to re-run.
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

CLEAN=0
for arg in "$@"; do
  case "$arg" in
    --clean) CLEAN=1 ;;
    -h|--help)
      sed -n '2,9p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Use --help for usage." >&2
      exit 2
      ;;
  esac
done

if ! command -v pkg >/dev/null 2>&1 || [ ! -d "/data/data/com.termux/files/usr" ]; then
  echo "This script must be run inside Termux." >&2
  exit 1
fi

step() { printf '\n\033[1;36m[%s] %s\033[0m\n' "$1" "$2"; }
warn() { printf '\033[1;33mwarning: %s\033[0m\n' "$*" >&2; }
die()  { printf '\033[1;31merror: %s\033[0m\n' "$*" >&2; exit 1; }

step 1/5 "Updating Termux package lists"
pkg update -y

step 2/5 "Installing build tools and runtime libraries"
# Termux renamed cairo -> libcairo and pixman -> libpixman in 2026.
# canvas needs them plus pango/jpeg/gif/rsvg; media commands need ffmpeg
# (and ffprobe, bundled with it on Termux); .play/.song audio downloads need
# yt-dlp (installed separately below) plus ffmpeg for mp3 conversion.
PKGS=(
  nodejs ffmpeg python make clang binutils pkg-config git
  libcairo pango libjpeg-turbo giflib librsvg libpixman libwebp
  imagemagick
)

install_pkgs() {
  local failed=()
  local alt
  for name in "$@"; do
    alt=""
    case "$name" in
      libcairo) alt="cairo" ;;
      libpixman) alt="pixman" ;;
    esac
    if pkg install -y "$name" >/dev/null 2>&1; then
      echo "  + $name"
    elif [ -n "$alt" ] && pkg install -y "$alt" >/dev/null 2>&1; then
      echo "  + $alt (fallback for $name)"
    else
      failed+=("$name")
    fi
  done
  if [ "${#failed[@]}" -gt 0 ]; then
    die "Could not install: ${failed[*]}"
  fi
}

install_pkgs "${PKGS[@]}"

# yt-dlp powers .play/.song (it is tried before the external APIs, which are
# unreliable). Prefer the Termux package; fall back to pip. A missing yt-dlp
# only degrades those two commands, so warn instead of dying.
if ! command -v yt-dlp >/dev/null 2>&1; then
  echo "  + yt-dlp"
  if ! pkg install -y yt-dlp >/dev/null 2>&1; then
    if command -v pip3 >/dev/null 2>&1; then
      pip3 install yt-dlp >/dev/null 2>&1 || warn "pip could not install yt-dlp; .play/.song will use fallback APIs."
    else
      warn "yt-dlp not available from pkg or pip; .play/.song will use fallback APIs."
    fi
  fi
fi

# Termux keeps pkg-config files under $PREFIX/lib/pkgconfig.
export PKG_CONFIG_PATH="${PKG_CONFIG_PATH:-$PREFIX/lib/pkgconfig}"

step 3/5 "Checking Node.js version"
command -v node >/dev/null 2>&1 || die "Node.js was not installed."
NODE_VERSION="$(node -p 'process.versions.node')"
node -e '
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 5)) {
  console.error("Heaven-Md needs Node.js 22.5 or newer. Found " + process.versions.node);
  process.exit(1);
}
' || die "Upgrade Node.js with: pkg install nodejs"
echo "Using Node.js $NODE_VERSION"

step 4/5 "Installing Node.js dependencies"
if [ "$CLEAN" = "1" ]; then
  echo "Removing existing node_modules..."
  rm -rf node_modules
fi

export npm_config_fund=false
export npm_config_audit=false
export npm_config_progress=false
# npm 12 blocks git/remote dependencies by default; Baileys' libsignal comes
# from GitHub. .npmrc also sets these, but exporting helps older npm versions.
export npm_config_allow_git=all
export npm_config_allow_remote=all

# Android shared storage (/storage/emulated/0) does not support symlinks.
SHARED_STORAGE=0
case "$ROOT" in /storage/*) SHARED_STORAGE=1 ;; esac

if [ "$SHARED_STORAGE" = "1" ]; then
  warn "Project is on Android shared storage; native builds that need symlinks (canvas) are skipped."
  warn "canvas is optional. For .ttp/.say stickers, copy the project to ~/Heaven-Md and rerun this script."
  # npm creates node_modules/.bin symlinks; those are impossible here, so
  # disable bin links. `npm start` does not need them.
  BIN_LINKS="--no-bin-links"
else
  BIN_LINKS=""
fi

if ! npm install $BIN_LINKS --include=optional --foreground-scripts; then
  warn "The first npm install failed, retrying once..."
  npm install $BIN_LINKS --include=optional --foreground-scripts || \
    die "npm install failed. See the Termux troubleshooting section in README.md."
fi

step 5/5 "Verifying native modules"
if node -e 'require("sharp")' >/dev/null 2>&1; then
  echo "sharp: ok"
else
  echo "sharp: not loadable; image resizing disabled (reinstall to pull @img/sharp-wasm32 fallback)"
fi

if node -e 'require("canvas")' >/dev/null 2>&1; then
  echo "canvas: ok"
elif [ -d "/data/data/com.termux/files/home" ] && [ "$SHARED_STORAGE" = "1" ]; then
  echo "canvas: skipped (optional — needs a project folder in Termux home, not shared storage)"
else
  echo "canvas: skipped (optional — only .ttp/.say stickers need it)"
fi

if node -e 'const { DatabaseSync } = require("node:sqlite"); new DatabaseSync(":memory:")' >/dev/null 2>&1; then
  echo "node:sqlite: ok"
else
  warn "node:sqlite failed to load. Use a newer Node.js build."
fi

if command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg: ok ($(ffmpeg -version 2>/dev/null | head -1 | awk '{print $3}'))"
else
  warn "ffmpeg missing; sticker/video/audio conversion commands will fail. Run: pkg install ffmpeg"
fi

if command -v yt-dlp >/dev/null 2>&1; then
  echo "yt-dlp: ok ($(yt-dlp --version 2>/dev/null))"
else
  warn "yt-dlp missing; .play/.song will fall back to external APIs (often unreliable). Run: pkg install yt-dlp"
fi

if command -v convert >/dev/null 2>&1; then
  echo "imagemagick: ok"
else
  warn "imagemagick missing; some image editor commands will fail. Run: pkg install imagemagick"
fi

cat <<'EOF'

Heaven-Md dependencies are installed.

Next steps:
  1. cp .env.example .env
  2. edit .env and set OWNER_NUMBER
  3. npm run termux
EOF
