#!/usr/bin/env bash
set -euo pipefail

REMOTE="susipero"
REMOTE_BASE="workspace/tuberun"

echo "=== Build ==="
pnpm build

echo "=== Deploy shared/dist ==="
ssh "$REMOTE" "rm -rf $REMOTE_BASE/packages/shared/dist"
scp -r packages/shared/dist "$REMOTE:$REMOTE_BASE/packages/shared/dist"

echo "=== Deploy server/dist ==="
ssh "$REMOTE" "rm -rf $REMOTE_BASE/packages/server/dist"
scp -r packages/server/dist "$REMOTE:$REMOTE_BASE/packages/server/dist"

echo "=== Deploy web/dist ==="
ssh "$REMOTE" "rm -rf $REMOTE_BASE/packages/web/dist"
scp -r packages/web/dist "$REMOTE:$REMOTE_BASE/packages/web/dist"

echo "=== Restart pm2 ==="
ssh "$REMOTE" 'pm2 restart tuberun'

echo "=== Done ==="
