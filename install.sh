#!/usr/bin/env bash
# Installs update-docs into ~/.claude/skills and, if missing, its two helper skills (graphify, archify).
# Safe to rerun: it never overwrites a skill that is already there.
set -euo pipefail
SKILLS="$HOME/.claude/skills"
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$SKILLS/update-docs"
cp "$HERE/SKILL.md" "$HERE/check-book.mjs" "$SKILLS/update-docs/"
echo "update-docs installed"

command -v node >/dev/null || echo "WARNING: node 20+ is needed for check-book.mjs"
command -v git  >/dev/null || echo "WARNING: git is needed"
command -v gh   >/dev/null || echo "WARNING: gh (GitHub CLI) is needed to open the docs PR"

if [ -d "$SKILLS/graphify" ]; then echo "graphify already installed"
elif command -v uv >/dev/null; then uv tool install graphifyy && graphify install --platform claude
else echo "graphify missing: install uv (https://docs.astral.sh/uv/), then rerun this script"; fi

if [ -d "$SKILLS/archify" ]; then echo "archify already installed"
else git clone --depth 1 https://github.com/tt-a1i/archify "$SKILLS/archify" \
  && { [ ! -f "$SKILLS/archify/package.json" ] || (cd "$SKILLS/archify" && npm ci --omit=dev); }; fi
