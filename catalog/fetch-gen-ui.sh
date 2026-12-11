#!/bin/sh
# Checks gen-ui out into catalog/.gen-ui at the commit catalog/gen-ui.json pins (standard catalog, schemas, test kit,
# renderer and Host registration) and installs its dependencies. gen-ui is a SHA-256 repository: plain git fetches
# it by full commit id.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
pin() { node -e "process.stdout.write(require(process.argv[1])[process.argv[2]])" "$here/gen-ui.json" "$1"; }
dir=$here/.gen-ui
rev=$(pin commit)
if [ "$(git -C "$dir" rev-parse HEAD 2>/dev/null || true)" != "$rev" ]; then
  rm -rf "$dir"
  git init -q --object-format=sha256 "$dir"
  git -C "$dir" fetch -q --depth 1 "$(pin repository)" "$rev"
  git -C "$dir" checkout -q --detach FETCH_HEAD
fi
(cd "$dir" && bun install --frozen-lockfile >/dev/null 2>&1 || bun install >/dev/null)
