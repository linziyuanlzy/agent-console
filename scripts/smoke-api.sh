#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:8787}"
TOKEN="${TOKEN:-test-token}"
OUT="${OUT:-/tmp/agent-console-smoke-$(date +%Y%m%d-%H%M%S).log}"

log() { echo "[$(date +%H:%M:%S)] $*" | tee -a "$OUT"; }
fail() { log "❌ $*"; exit 1; }
pass() { log "✅ $*"; }

api_get() {
  local path="$1"
  curl -fsS -H "Authorization: Bearer $TOKEN" "$BASE_URL$path"
}

api_post() {
  local path="$1"
  local body="$2"
  curl -fsS -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "$body" "$BASE_URL$path"
}

log "Smoke test started: $BASE_URL"

curl -fsS "$BASE_URL/health" >/dev/null || fail "/health"
pass "/health"

api_get "/openapi.json" >/dev/null || fail "/openapi.json"
pass "/openapi.json"

api_get "/agents" >/dev/null || fail "/agents"
pass "/agents"

api_get "/agents/profiles" >/dev/null || fail "/agents/profiles"
pass "/agents/profiles"

api_get "/qmd/status" >/dev/null || fail "/qmd/status"
pass "/qmd/status"

api_post "/qmd/query" '{"query":"团队开发模式"}' >/dev/null || fail "/qmd/query"
pass "/qmd/query"

api_get "/skills/folders" >/dev/null || fail "/skills/folders"
pass "/skills/folders"

api_get "/services" >/dev/null || fail "/services"
pass "/services"

api_get "/docker/containers" >/dev/null || fail "/docker/containers"
pass "/docker/containers"

api_get "/system/processes?limit=20" >/dev/null || fail "/system/processes"
pass "/system/processes"

api_get "/files/tree?path=/Users/a1234/.openclaw/workspaces/friday&depth=1" >/dev/null || fail "/files/tree"
pass "/files/tree"

# confirm token flow
CONF=$(api_post "/confirm/request" '{"action":"service.restart","target":"qmd-mcp"}' | python3 -c 'import sys, json; print(json.load(sys.stdin)["token"])')
[ -n "$CONF" ] || fail "confirm token issue"
pass "/confirm/request"

api_post "/services/qmd-mcp/restart" "{\"confirmToken\":\"$CONF\"}" >/dev/null || fail "/services/:id/restart with confirmToken"
pass "/services/:id/restart"

api_get "/audit" >/dev/null || fail "/audit"
pass "/audit"

log "All smoke tests passed."
log "Report: $OUT"
