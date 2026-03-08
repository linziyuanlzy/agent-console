import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { AppError } from "../common/errors.js";
import { isWithinRoot } from "../common/paths.js";

interface SnapshotMeta {
  id: string;
  targetPath: string;
  backupPath: string;
  createdAt: string;
}

export class FileSystemAdapter {
  private roots = [
    path.resolve(config.WORKSPACE_ROOT),
    path.resolve(process.env.HOME || "", ".openclaw"),
  ];

  private snapshotDir = path.resolve(config.WORKSPACE_ROOT, ".agent-console", "snapshots");

  private assertAllowed(target: string) {
    const full = path.resolve(target);
    const ok = this.roots.some((root) => isWithinRoot(full, root));
    if (!ok) throw new AppError("path_not_allowed", `Path not allowed: ${target}`, 403);
    return full;
  }

  async listTree(target = config.WORKSPACE_ROOT, depth = 2) {
    const base = this.assertAllowed(target);
    const safeDepth = Math.max(0, Math.min(6, depth));

    const walk = async (dir: string, d: number): Promise<any[]> => {
      if (d < 0) return [];
      const entries = await fs.readdir(dir, { withFileTypes: true });
      const items = [] as any[];
      for (const entry of entries.slice(0, 300)) {
        const full = path.join(dir, entry.name);
        const node: any = {
          name: entry.name,
          path: full,
          type: entry.isDirectory() ? "dir" : "file",
        };
        if (entry.isDirectory()) {
          node.children = await walk(full, d - 1);
        }
        items.push(node);
      }
      return items;
    };

    return {
      root: base,
      items: await walk(base, safeDepth),
    };
  }

  async getContent(targetPath: string) {
    const full = this.assertAllowed(targetPath);
    const stat = await fs.stat(full).catch(() => null);
    if (!stat) throw new AppError("file_not_found", `File not found: ${targetPath}`, 404);
    if (stat.isDirectory()) throw new AppError("path_is_directory", `Path is directory: ${targetPath}`, 400);
    const maxSize = 2 * 1024 * 1024;
    if (stat.size > maxSize) throw new AppError("file_too_large", `File exceeds 2MB limit: ${targetPath}`, 413);
    const content = await fs.readFile(full, "utf8");
    return { path: full, content, size: stat.size };
  }

  private async createSnapshot(targetPath: string, content: string): Promise<SnapshotMeta> {
    await fs.mkdir(this.snapshotDir, { recursive: true });
    const id = crypto.randomUUID();
    const backupPath = path.join(this.snapshotDir, `${id}.bak`);
    const metaPath = path.join(this.snapshotDir, `${id}.json`);
    await fs.writeFile(backupPath, content, "utf8");
    const meta: SnapshotMeta = {
      id,
      targetPath,
      backupPath,
      createdAt: new Date().toISOString(),
    };
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2), "utf8");
    return meta;
  }

  async writeContent(targetPath: string, content: string) {
    const full = this.assertAllowed(targetPath);
    if (content.length > 2 * 1024 * 1024) {
      throw new AppError("payload_too_large", "Content exceeds 2MB limit", 413);
    }

    const before = await fs.readFile(full, "utf8").catch(() => "");
    const snapshot = await this.createSnapshot(full, before);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, "utf8");
    return { path: full, snapshotId: snapshot.id, bytes: Buffer.byteLength(content, "utf8") };
  }

  async rollback(snapshotId: string) {
    const metaPath = path.join(this.snapshotDir, `${snapshotId}.json`);
    const raw = await fs.readFile(metaPath, "utf8").catch(() => {
      throw new AppError("snapshot_not_found", `Snapshot not found: ${snapshotId}`, 404);
    });
    const meta = JSON.parse(raw) as SnapshotMeta;
    const content = await fs.readFile(meta.backupPath, "utf8");
    this.assertAllowed(meta.targetPath);
    await fs.writeFile(meta.targetPath, content, "utf8");
    return { restored: meta.targetPath, snapshotId };
  }
}
