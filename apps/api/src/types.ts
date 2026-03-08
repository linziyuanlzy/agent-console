export type HealthStatus = "ok" | "degraded";

export interface AgentSummary {
  id: string;
  name: string;
  status: "online" | "busy" | "offline";
  lastSeen: string;
}

export interface ServiceStatus {
  id: string;
  name: string;
  kind: "system" | "docker";
  status: "running" | "stopped" | "restarting";
  updatedAt: string;
}

export interface AuditRecord {
  id: string;
  action: string;
  target: string;
  operator: string;
  createdAt: string;
  result: "success" | "failed";
}
