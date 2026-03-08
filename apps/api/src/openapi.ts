export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "OpenClaw Agents Console API",
    version: "0.1.0",
  },
  paths: {
    "/health": { get: { summary: "Health check" } },
    "/agents": { get: { summary: "List agents" } },
    "/agents/profiles": { get: { summary: "List profiles" } },
    "/agents/context": { get: { summary: "Read context file" }, put: { summary: "Update context file" } },
    "/services": { get: { summary: "List system services" } },
    "/services/{id}/restart": { post: { summary: "Restart system service (needs confirm token)" } },
    "/docker/containers": { get: { summary: "List all docker containers (including stopped)" } },
    "/docker/projects": { get: { summary: "List docker projects grouped by compose project label" } },
    "/docker/{id}/start": { post: { summary: "Start docker container (needs confirm token)" } },
    "/docker/{id}/stop": { post: { summary: "Stop docker container (needs confirm token)" } },
    "/docker/{id}/restart": { post: { summary: "Restart docker container (needs confirm token)" } },
    "/docker/projects/{project}/start": { post: { summary: "Start docker project containers (needs confirm token)" } },
    "/docker/projects/{project}/stop": { post: { summary: "Stop docker project containers (needs confirm token)" } },
    "/docker/projects/{project}/restart": { post: { summary: "Restart docker project containers (needs confirm token)" } },
    "/files/tree": { get: { summary: "List files" } },
    "/files/content": { get: { summary: "Get file content" }, put: { summary: "Write file content (needs confirm token)" } },
    "/files/rollback": { post: { summary: "Rollback from snapshot (needs confirm token)" } },
    "/openclaw/config": { get: { summary: "Get OpenClaw config" }, put: { summary: "Update OpenClaw config (needs confirm token)" } },
    "/qmd/status": { get: { summary: "QMD status" } },
    "/qmd/query": { post: { summary: "QMD query" } },
    "/system/processes": { get: { summary: "List local processes" } },
    "/audit": { get: { summary: "Audit logs" } },
    "/confirm/request": { post: { summary: "Issue confirm token for high-risk action" } }
  }
};
