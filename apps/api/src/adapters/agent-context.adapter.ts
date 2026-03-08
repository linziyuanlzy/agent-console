import fs from "node:fs/promises";
import path from "node:path";
import { FileSystemAdapter } from "./filesystem.adapter.js";

const CONTEXT_FILES = ["SOUL.md", "IDENTITY.md", "USER.md", "TOOLS.md", "MEMORY.md"] as const;

type ContextFile = (typeof CONTEXT_FILES)[number];

export class AgentContextAdapter {
  private fsAdapter = new FileSystemAdapter();
  private workspacesRoot = path.resolve(process.env.HOME || "", ".openclaw", "workspaces");

  async listProfiles() {
    const dirs = await fs.readdir(this.workspacesRoot, { withFileTypes: true }).catch(() => []);
    const profiles: Array<{ id: string; workspace: string; files: Record<string, boolean> }> = [];

    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      const wsPath = path.join(this.workspacesRoot, d.name);
      const files: Record<string, boolean> = {};
      for (const f of CONTEXT_FILES) {
        files[f] = await fs.access(path.join(wsPath, f)).then(() => true).catch(() => false);
      }
      profiles.push({ id: d.name, workspace: wsPath, files });
    }

    return profiles;
  }

  async getFile(profileId: string, file: ContextFile) {
    const filePath = path.join(this.workspacesRoot, profileId, file);
    return this.fsAdapter.getContent(filePath);
  }

  async updateFile(profileId: string, file: ContextFile, content: string) {
    const filePath = path.join(this.workspacesRoot, profileId, file);
    return this.fsAdapter.writeContent(filePath, content);
  }
}

export { CONTEXT_FILES };
