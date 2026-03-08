import os from "node:os";
import { runCommand } from "../common/command.js";

export class SystemAdapter {
  async listProcesses(limit = 120, query?: string) {
    const safeLimit = Math.max(1, Math.min(500, limit));
    const cmd = await runCommand("ps", ["-axo", "pid=,pcpu=,pmem=,comm="]);
    const normalizedQuery = query?.trim().toLowerCase();

    const all = (cmd.stdout || "")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const parts = line.trim().split(/\s+/);
        const pid = Number(parts[0]);
        const cpu = Number(parts[1]);
        const mem = Number(parts[2]);
        const command = parts.slice(3).join(" ");
        return { pid, cpu, mem, command };
      })
      .filter((x) => Number.isFinite(x.pid));

    const filtered = normalizedQuery
      ? all.filter((x) => `${x.command} ${x.pid}`.toLowerCase().includes(normalizedQuery))
      : all;

    const items = filtered.sort((a, b) => b.cpu - a.cpu).slice(0, safeLimit);

    return {
      total: filtered.length,
      limit: safeLimit,
      items,
    };
  }

  getLanIp() {
    const nifs = os.networkInterfaces();
    for (const infos of Object.values(nifs)) {
      for (const info of infos || []) {
        if (info.family === "IPv4" && !info.internal && info.address.startsWith("192.")) {
          return { ip: info.address };
        }
      }
    }
    return { ip: "" };
  }
}
