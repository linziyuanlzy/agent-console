import { runCommand } from "../common/command.js";
import { normalizeLogBlock } from "../common/logs.js";
import type { ServiceStatus } from "../types.js";

export class ServiceAdapter {
  async listServices(): Promise<ServiceStatus[]> {
    const openclaw = await runCommand("openclaw", ["gateway", "status"]);
    const qmd = await runCommand("qmd", ["status"]);
    const updatedAt = new Date().toISOString();

    return [
      {
        id: "openclaw-gateway",
        name: "OpenClaw Gateway",
        kind: "system",
        status: openclaw.code === 0 ? "running" : "stopped",
        updatedAt,
      },
      {
        id: "qmd-mcp",
        name: "QMD MCP",
        kind: "system",
        status: qmd.code === 0 ? "running" : "stopped",
        updatedAt,
      },
    ];
  }

  async restartService(id: string): Promise<ServiceStatus> {
    if (id === "openclaw-gateway") {
      await runCommand("openclaw", ["gateway", "restart"]);
    }
    if (id === "qmd-mcp") {
      await runCommand("qmd", ["update"]);
      await runCommand("qmd", ["embed"]);
    }

    return {
      id,
      name: id,
      kind: "system",
      status: "restarting",
      updatedAt: new Date().toISOString(),
    };
  }

  async logs(id: string, tail = 300, query?: string) {
    const safeTail = Math.max(20, Math.min(2000, tail));
    let raw = "";
    if (id === "openclaw-gateway") {
      const cmd = await runCommand("openclaw", ["gateway", "status"]);
      raw = cmd.stdout || cmd.stderr;
    } else if (id === "qmd-mcp") {
      const cmd = await runCommand("qmd", ["status"]);
      raw = cmd.stdout || cmd.stderr;
    }

    let lines = normalizeLogBlock(raw, `service:${id}`);
    if (query?.trim()) {
      const q = query.toLowerCase();
      lines = lines.filter((line) => line.message.toLowerCase().includes(q));
    }
    if (lines.length > safeTail) lines = lines.slice(lines.length - safeTail);

    return { id, tail: safeTail, total: lines.length, lines };
  }
}
