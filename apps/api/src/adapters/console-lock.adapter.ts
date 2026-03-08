import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { config } from "../config.js";

interface ConsoleLockConfig {
  enabled: boolean;
  keyHash: string;
  updatedAt: string;
}

const lockDir = path.resolve(config.WORKSPACE_ROOT, ".agent-console");
const lockFile = path.join(lockDir, "console-lock.json");

function hashKey(key: string) {
  return crypto.createHash("sha256").update(key).digest("hex");
}

export class ConsoleLockAdapter {
  private async load(): Promise<ConsoleLockConfig> {
    const raw = await fs.readFile(lockFile, "utf8").catch(() => "");
    if (!raw) {
      return { enabled: false, keyHash: "", updatedAt: new Date().toISOString() };
    }
    return JSON.parse(raw) as ConsoleLockConfig;
  }

  private async save(cfg: ConsoleLockConfig) {
    await fs.mkdir(lockDir, { recursive: true });
    await fs.writeFile(lockFile, JSON.stringify(cfg, null, 2), "utf8");
  }

  async getConfig() {
    const cfg = await this.load();
    return {
      enabled: cfg.enabled,
      hasKey: Boolean(cfg.keyHash),
      updatedAt: cfg.updatedAt,
    };
  }

  async updateConfig(enabled: boolean, rawKey?: string) {
    const current = await this.load();
    const next: ConsoleLockConfig = {
      enabled,
      keyHash: rawKey?.trim() ? hashKey(rawKey.trim()) : current.keyHash,
      updatedAt: new Date().toISOString(),
    };
    await this.save(next);
    return { enabled: next.enabled, hasKey: Boolean(next.keyHash), updatedAt: next.updatedAt };
  }

  async verify(rawKey: string) {
    const cfg = await this.load();
    if (!cfg.enabled) return { ok: true, bypass: true };
    if (!cfg.keyHash) return { ok: false, reason: "key_not_set" };
    const ok = hashKey(rawKey.trim()) === cfg.keyHash;
    return { ok };
  }
}
