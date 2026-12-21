#!/usr/bin/env bash
# Reinstalla le skill di design usate nel progetto in ~/.claude/skills (non versionate).
set -euo pipefail
dest="${HOME}/.claude/skills"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$dest"
clone() { GIT_LFS_SKIP_SMUDGE=1 git clone -q --depth 1 "https://github.com/$1" "$tmp/$2"; }
clone Leonxlnx/taste-skill taste
clone pbakaus/impeccable impeccable
clone heydamir/unslop unslop
cp -r "$tmp/taste/skills/taste-skill" "$tmp/taste/skills/taste-copywriting" "$dest/"
cp -r "$tmp/impeccable/.claude/skills/impeccable" "$dest/"
cp -r "$tmp/unslop/skills/unslop" "$dest/"
echo "Skill installate in $dest: taste-skill, taste-copywriting, impeccable, unslop"
