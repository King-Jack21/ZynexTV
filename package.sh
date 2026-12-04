#!/usr/bin/env bash
# ---------------------------------------------------------------
# SlopChat bundler — packages the project into omegle-clone.zip
# Excludes node_modules, .next build output and local env secrets.
# Usage: bash package.sh   (run from anywhere inside the repo tree)
# ---------------------------------------------------------------
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_NAME="slopchat"
ZIP_NAME="omegle-clone.zip"

cd "$ROOT_DIR"
rm -f "$ZIP_NAME"

zip -r "$ZIP_NAME" "$PROJECT_NAME" \
  -x "$PROJECT_NAME/node_modules/*" \
     "$PROJECT_NAME/.next/*" \
     "$PROJECT_NAME/.env.local" \
     "$PROJECT_NAME/.env*.local" \
     "$PROJECT_NAME/.vercel/*" \
     "$PROJECT_NAME/.git/*" \
     "$PROJECT_NAME/next-env.d.ts"

echo "OK -> $ROOT_DIR/$ZIP_NAME"
