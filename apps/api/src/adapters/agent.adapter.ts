import { runCommand } from "../common/command.js";
import type { AgentSummary } from "../types.js";

export class AgentAdapter {
  async listAgents(): Promise<AgentSummary[]> {
    const cmd = await runCommand("openclaw", ["status"]);
    const now = new Date().toISOString();

    const base = [
      { id: "codex", name: "Codex" },
      { id: "main", name: "MiniMax" },
      { id: "claude", name: "Claude" },
      { id: "gemini", name: "Gemini" },
      { id: "grok", name: "Grok" },
    ];

    const text = `${cmd.stdout}\n${cmd.stderr}`.toLowerCase();

    return base.map((a) => ({
      ...a,
      status: text.includes(a.id) ? "online" : "offline",
      lastSeen: now,
    })) as AgentSummary[];
  }
}
