# OpenClaw Agents Console API

## Start

```bash
cd /path/to/openclaw-agents-console
cp .env.example .env.runtime   # optional
npm install
JWT_TOKEN=replace-with-strong-token npm --workspace @agent-console/api run dev
```

## Core Endpoints

- Health: `GET /health`
- OpenAPI: `GET /openapi.json`
- Agents: `GET /agents`
- Agent Profiles: `GET /agents/profiles`
- Agent Context File: `GET/PUT /agents/context`
- QMD: `GET /qmd/status`, `POST /qmd/query`
- Skills: `GET /skills/index`, `GET /skills/folders`
- System Services: `GET /services`, `GET /services/:id/logs`, `POST /services/:id/restart`
- Docker Containers: `GET /docker/containers`, `GET /docker/:id/logs`, `POST /docker/:id/start|stop|restart`
- Docker Projects: `GET /docker/projects`, `POST /docker/projects/:project/start|stop|restart`
- File Operations: `GET /files/tree`, `GET/PUT /files/content`, `POST /files/rollback`
- OpenClaw Config: `GET/PUT /openclaw/config`
- Local Processes: `GET /system/processes`
- Audit: `GET /audit`

## Confirmation Token (High-risk actions)
1. Request token:
```bash
curl -H "Authorization: Bearer replace-with-strong-token" -H "Content-Type: application/json" \
  -d '{"action":"service.restart","target":"qmd-mcp"}' \
  http://127.0.0.1:8787/confirm/request
```
2. Use token for action (`confirmToken` in body)

## Notes
- API is intended for local / LAN use.
- File read/write is limited to the configured workspace and `~/.openclaw` roots.
- Audit is persisted under `.agent-console/audit.ndjson` in the workspace.
