import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";

export type UsageMode = "native" | "cli";

interface UsageModeConfig {
  updatedAt: string;
  modes: Record<string, UsageMode>;
}

const dir = path.resolve(config.WORKSPACE_ROOT, ".agent-console");
const file = path.join(dir, "usage-modes.json");
const defaults: Record<string, UsageMode> = {
  main: "native",
  codex: "cli",
  claude: "cli",
  gemini: "cli",
  grok: "cli",
};

export class UsageModeAdapter {
  private async loadRaw(): Promise<UsageModeConfig> {
    const raw = await fs.readFile(file, "utf8").catch(() => "");
    if (!raw) {
      return { updatedAt: new Date().toISOString(), modes: { ...defaults } };
    }
    const parsed = JSON.parse(raw) as UsageModeConfig;
    return {
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      modes: { ...defaults, ...(parsed.modes || {}) },
    };
  }

  private async saveRaw(cfg: UsageModeConfig) {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(file, JSON.stringify(cfg, null, 2), "utf8");
  }

  async getConfig() {
    return this.loadRaw();
  }

  async updateConfig(nextModes: Record<string, UsageMode>) {
    const current = await this.loadRaw();
    const merged: UsageModeConfig = {
      updatedAt: new Date().toISOString(),
      modes: { ...current.modes, ...nextModes },
    };
    await this.saveRaw(merged);
    return merged;
  }
}
