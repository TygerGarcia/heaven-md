#!/data/data/com.termux/files/usr/bin/bash
# Full Termux setup for Heaven-Md.
# Kept as a small wrapper so dependency logic lives in one place.
set -eu

cd "$(dirname "$0")"

exec bash ./termux-deps.sh "$@"
