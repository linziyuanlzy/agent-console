import fs from "node:fs/promises";
import path from "node:path";
import { FileSystemAdapter } from "./filesystem.adapter.js";

export class OpenClawAdapter {
  private fsAdapter = new FileSystemAdapter();
  private configPath = path.resolve(process.env.HOME || "", ".openclaw", "openclaw.json");

  async getConfig() {
    const raw = await fs.readFile(this.configPath, "utf8");
    return {
      path: this.configPath,
      json: JSON.parse(raw),
    };
  }

  async updateConfig(rawJson: string) {
    JSON.parse(rawJson);
    return this.fsAdapter.writeContent(this.configPath, rawJson);
  }
}
