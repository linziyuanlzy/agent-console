#!/bin/zsh
set -euo pipefail
cd /Users/a1234/.openclaw/workspaces/friday/openclaw-agents-console
[ -f ./.env.runtime ] && export $(grep -v '^#' ./.env.runtime | xargs)
exec node apps/api/dist/main.js
