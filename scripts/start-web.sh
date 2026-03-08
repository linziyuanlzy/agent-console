#!/bin/zsh
set -euo pipefail
cd /Users/a1234/.openclaw/workspaces/friday/openclaw-agents-console
[ -f ./.env.runtime ] && export $(grep -v '^#' ./.env.runtime | xargs)
exec npm --workspace @agent-console/web run start
