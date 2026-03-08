import fs from "node:fs/promises";
import path from "node:path";
import { FileSystemAdapter } from "./filesystem.adapter.js";

export class SkillsAdapter {
  private fsAdapter = new FileSystemAdapter();
  private workspaceRoot = "/Users/a1234/.openclaw/workspace";

  async getIndex() {
    const indexPath = path.join(this.workspaceRoot, "SKILLS-INDEX.md");
    return this.fsAdapter.getContent(indexPath);
  }

  async listSkillFolders() {
    const dir = path.join(this.workspaceRoot, "skills");
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
    return entries.filter((e) => e.isDirectory()).map((e) => ({ name: e.name, path: path.join(dir, e.name) }));
  }
}
