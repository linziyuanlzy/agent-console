import crypto from "node:crypto";
import { runCommand } from "../common/command.js";
import { config } from "../config.js";
import type { UsageMode } from "./usage-mode.adapter.js";

export interface AgentUsage {
  id: string;
  todayTokens: number | null;
  totalTokens: number | null;
  trend7d: number[];
  source: "real" | "estimated" | "cli" | "error";
  error?: string;
}

function seededNumber(seed: string, min: number, max: number) {
  const h = crypto.createHash("sha256").update(seed).digest("hex");
  const n = parseInt(h.slice(0, 8), 16) / 0xffffffff;
  return Math.floor(min + n * (max - min));
}

function dayKey(ts: number) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function lastNDayKeys(n = 7) {
  const out: string[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  for (let i = n - 1; i >= 0; i -= 1) {
    const t = new Date(d.getTime() - i * 24 * 60 * 60 * 1000);
    out.push(dayKey(t.getTime()));
  }
  return out;
}

function dateMinusDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return dayKey(d.getTime());
}

function todayDateStr() {
  return dayKey(Date.now());
}

export class UsageAdapter {
  private async fetchCliUsageSessions() {
    const params = {
      startDate: dateMinusDays(30),
      endDate: todayDateStr(),
      limit: 1000,
      includeContextWeight: true,
    };

    const cmd = await runCommand(
      "openclaw",
      ["gateway", "call", "sessions.usage", "--json", "--params", JSON.stringify(params)],
      {
        timeoutMs: 30000,
        env: { OPENCLAW_CLI_KEY: config.CLI_STATS_KEY, CLIPROXY_API_KEY: config.CLI_STATS_KEY },
      }
    );

    if (cmd.code !== 0) {
      return { ok: false as const, error: cmd.stderr || "openclaw gateway call sessions.usage failed", sessions: [] as any[] };
    }

    try {
      const parsed = JSON.parse(cmd.stdout || "{}");
      return { ok: true as const, error: "", sessions: parsed?.sessions || [] };
    } catch (e: any) {
      return { ok: false as const, error: `cli结果解析失败: ${e?.message || "unknown"}`, sessions: [] as any[] };
    }
  }

  private aggregateFromUsageSessions(agentId: string, sessions: any[]): AgentUsage {
    const list = sessions.filter((s) => s?.agentId === agentId && s?.usage && Number.isFinite(Number(s?.usage?.totalTokens)));
    if (!list.length) {
      return { id: agentId, todayTokens: null, totalTokens: null, trend7d: [], source: "error", error: `cli usage无有效会话（agent=${agentId}）` };
    }

    const keys = lastNDayKeys(7);
    const byDay = new Map<string, number>();
    for (const k of keys) byDay.set(k, 0);

    let totalTokens = 0;
    for (const row of list) {
      const usage = row.usage || {};
      totalTokens += Number(usage.totalTokens || 0);
      for (const d of usage.dailyBreakdown || []) {
        const date = String(d?.date || "");
        if (!byDay.has(date)) continue;
        byDay.set(date, (byDay.get(date) || 0) + Number(d?.tokens || 0));
      }
    }

    const trend7d = keys.map((k) => byDay.get(k) || 0);
    const todayTokens = trend7d[trend7d.length - 1] || 0;

    return {
      id: agentId,
      todayTokens,
      totalTokens,
      trend7d,
      source: "cli",
    };
  }

  listAgentUsage(agentIds: string[]): AgentUsage[] {
    const day = new Date().toISOString().slice(0, 10);

    return agentIds.map((id) => {
      const trend7d = Array.from({ length: 7 }).map((_, i) => seededNumber(`${id}:${day}:${i}`, 800, 8000));
      const todayTokens = trend7d[trend7d.length - 1];
      const totalTokens = trend7d.reduce((a, b) => a + b, 0) + seededNumber(`${id}:total`, 200000, 1200000);
      return {
        id,
        todayTokens,
        totalTokens,
        trend7d,
        source: "estimated",
      };
    });
  }

  async listAgentUsageWithMode(agentIds: string[], modeMap: Record<string, UsageMode>): Promise<AgentUsage[]> {
    const native = this.listAgentUsage(agentIds);
    const nativeMap = new Map(native.map((x) => [x.id, x]));

    const cliAgents = agentIds.filter((id) => (modeMap[id] || "native") === "cli");
    let cliError = "";
    let cliSessions: any[] = [];

    if (cliAgents.length) {
      const fetched = await this.fetchCliUsageSessions();
      if (!fetched.ok) {
        cliError = fetched.error;
      } else {
        cliSessions = fetched.sessions;
      }
    }

    return agentIds.map((id) => {
      const mode = modeMap[id] || "native";
      if (mode !== "cli") return nativeMap.get(id)!;
      if (cliError) return { id, todayTokens: null, totalTokens: null, trend7d: [], source: "error", error: cliError };
      return this.aggregateFromUsageSessions(id, cliSessions);
    });
  }

  async testCliAgent(agentId: string): Promise<{ ok: boolean; usage?: AgentUsage; error?: string }> {
    const fetched = await this.fetchCliUsageSessions();
    if (!fetched.ok) return { ok: false, error: fetched.error };
    const usage = this.aggregateFromUsageSessions(agentId, fetched.sessions);
    if (usage.source === "error") return { ok: false, error: usage.error || "cli聚合失败" };
    return { ok: true, usage };
  }
}
