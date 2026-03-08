import fs from "node:fs/promises";
import path from "node:path";
import { runCommand } from "../common/command.js";
import { normalizeLogBlock } from "../common/logs.js";
import type { ServiceStatus } from "../types.js";

interface DockerContainerSummary extends ServiceStatus {
  ports?: number[];
  project?: string;
  service?: string;
  isCompose: boolean;
  rawStatus: string;
}

interface ComposeProjectDef {
  id: string;
  name: string;
  dir: string;
  file: string;
  services: string[];
  containerNames: string[];
}

interface DockerProjectSummary {
  id: string;
  name: string;
  type: "compose" | "standalone";
  status: "running" | "stopped" | "mixed";
  total: number;
  running: number;
  stopped: number;
  updatedAt: string;
  dir?: string;
  source?: "runtime" | "compose-scan" | "compose-scan+runtime";
}

const COMPOSE_FILENAMES = ["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"];
const SCAN_ROOTS = [
  "/Users/a1234/.openclaw/workspace/docker",
  "/Users/a1234",
];
const IGNORE_DIRS = new Set([
  ".git",
  ".next",
  "node_modules",
  "dist",
  "build",
  "vendor",
  ".Trash",
  "Library",
  "go",
  ".cache",
]);
const MAX_SCAN_DEPTH = 4;

function parseHostPorts(rawPorts: string): number[] {
  if (!rawPorts) return [];
  const out = new Set<number>();
  const parts = rawPorts.split(",").map((s) => s.trim());
  for (const part of parts) {
    const m = part.match(/:(\d+)->\d+/);
    if (m) out.add(Number(m[1]));
  }
  return Array.from(out).sort((a, b) => a - b);
}

function toServiceStatus(statusRaw: string): "running" | "stopped" {
  return statusRaw?.toLowerCase().includes("up") ? "running" : "stopped";
}

function safeProjectId(project: string) {
  return project.trim();
}

function summarizeStatus(running: number, total: number): DockerProjectSummary["status"] {
  if (running === 0) return "stopped";
  if (running === total) return "running";
  return "mixed";
}

async function exists(target: string) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function walkComposeDirs(root: string, depth = 0, out: string[] = []): Promise<string[]> {
  if (depth > MAX_SCAN_DEPTH) return out;
  let entries: Array<{ name: string; isDirectory: () => boolean }> = [];
  try {
    const raw = await fs.readdir(root, { withFileTypes: true });
    entries = raw.map((entry) => ({
      name: String(entry.name),
      isDirectory: () => entry.isDirectory(),
    }));
  } catch {
    return out;
  }

  const names = new Set(entries.map((e) => e.name));
  if (COMPOSE_FILENAMES.some((name) => names.has(name))) {
    out.push(root);
    return out;
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (IGNORE_DIRS.has(entry.name)) continue;
    if (entry.name.startsWith(".") && entry.name !== ".openclaw") continue;
    await walkComposeDirs(path.join(root, entry.name), depth + 1, out);
  }
  return out;
}

async function readComposeProjectDef(dir: string): Promise<ComposeProjectDef | null> {
  const file = COMPOSE_FILENAMES.map((name) => path.join(dir, name)).find(Boolean);
  if (!file || !(await exists(file))) return null;

  const cmd = await runCommand("docker", ["compose", "config", "--format", "json"], { timeoutMs: 30000, cwd: dir });
  if (!cmd.stdout) return null;

  try {
    const json = JSON.parse(cmd.stdout) as any;
    const servicesObj = json?.services || {};
    const services = Object.keys(servicesObj);
    const containerNames = services
      .map((name) => String(servicesObj?.[name]?.container_name || "").trim())
      .filter(Boolean);
    const projectName = String(json?.name || path.basename(dir)).trim();
    return {
      id: projectName,
      name: projectName,
      dir,
      file,
      services,
      containerNames,
    };
  } catch {
    return null;
  }
}

export class DockerAdapter {
  async listContainers(): Promise<DockerContainerSummary[]> {
    const cmd = await runCommand("docker", [
      "ps",
      "-a",
      "--format",
      "{{.Names}}|{{.Status}}|{{.Ports}}|{{.Label \"com.docker.compose.project\"}}|{{.Label \"com.docker.compose.service\"}}",
    ]);
    const updatedAt = new Date().toISOString();
    if (!cmd.stdout) return [];

    return cmd.stdout.split("\n").filter(Boolean).map((line) => {
      const [name, statusRaw = "", portsRaw = "", projectRaw = "", serviceRaw = ""] = line.split("|");
      const status = toServiceStatus(statusRaw);
      const project = projectRaw?.trim();
      const service = serviceRaw?.trim();
      return {
        id: name,
        name,
        kind: "docker" as const,
        status,
        updatedAt,
        ports: parseHostPorts(portsRaw),
        project: project || undefined,
        service: service || undefined,
        isCompose: Boolean(project),
        rawStatus: statusRaw,
      };
    });
  }

  private async listComposeProjectDefs(): Promise<ComposeProjectDef[]> {
    const seen = new Set<string>();
    const dirs: string[] = [];
    for (const root of SCAN_ROOTS) {
      const found = await walkComposeDirs(root);
      for (const dir of found) {
        if (seen.has(dir)) continue;
        seen.add(dir);
        dirs.push(dir);
      }
    }

    const defs: ComposeProjectDef[] = [];
    for (const dir of dirs) {
      const def = await readComposeProjectDef(dir);
      if (def) defs.push(def);
    }
    return defs;
  }

  async listProjects(): Promise<DockerProjectSummary[]> {
    const [containers, defs] = await Promise.all([
      this.listContainers(),
      this.listComposeProjectDefs(),
    ]);
    const updatedAt = new Date().toISOString();
    const result = new Map<string, DockerProjectSummary>();

    const standaloneItems = containers.filter((c) => !c.project);

    for (const c of containers.filter((x) => x.project)) {
      const key = c.project!;
      const existing = result.get(key) || {
        id: key,
        name: key,
        type: "compose" as const,
        status: "stopped" as const,
        total: 0,
        running: 0,
        stopped: 0,
        updatedAt,
        source: "runtime" as const,
      };
      existing.total += 1;
      if (c.status === "running") existing.running += 1;
      existing.stopped = existing.total - existing.running;
      existing.status = summarizeStatus(existing.running, existing.total);
      result.set(key, existing);
    }

    for (const def of defs) {
      const matchingStandalone = standaloneItems.filter((c) => def.containerNames.includes(c.name));
      const runtime = result.get(def.id);
      const running = runtime?.running ?? matchingStandalone.filter((c) => c.status === "running").length;
      const total = Math.max(runtime?.total ?? 0, matchingStandalone.length, def.services.length || def.containerNames.length || 1);
      const stopped = Math.max(total - running, 0);
      const source = runtime
        ? "compose-scan+runtime"
        : matchingStandalone.length
          ? "compose-scan+runtime"
          : "compose-scan";
      result.set(def.id, {
        id: def.id,
        name: def.name,
        type: "compose",
        status: summarizeStatus(running, total),
        total,
        running,
        stopped,
        updatedAt,
        dir: def.dir,
        source,
      });
    }

    const claimedStandalone = new Set<string>();
    for (const def of defs) {
      for (const name of def.containerNames) claimedStandalone.add(name);
    }
    const remainingStandalone = standaloneItems.filter((c) => !claimedStandalone.has(c.name));
    if (remainingStandalone.length) {
      const running = remainingStandalone.filter((x) => x.status === "running").length;
      const total = remainingStandalone.length;
      result.set("standalone", {
        id: "standalone",
        name: "standalone",
        type: "standalone",
        status: summarizeStatus(running, total),
        total,
        running,
        stopped: total - running,
        updatedAt,
        source: "runtime",
      });
    }

    return Array.from(result.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async startContainer(id: string): Promise<ServiceStatus> {
    await runCommand("docker", ["start", id]);
    return {
      id,
      name: id,
      kind: "docker",
      status: "running",
      updatedAt: new Date().toISOString(),
    };
  }

  async stopContainer(id: string): Promise<ServiceStatus> {
    await runCommand("docker", ["stop", id]);
    return {
      id,
      name: id,
      kind: "docker",
      status: "stopped",
      updatedAt: new Date().toISOString(),
    };
  }

  async restartContainer(id: string): Promise<ServiceStatus> {
    await runCommand("docker", ["restart", id]);
    return {
      id,
      name: id,
      kind: "docker",
      status: "restarting",
      updatedAt: new Date().toISOString(),
    };
  }

  private async listComposeContainerStates(project: string): Promise<{ id: string; status: "running" | "stopped" }[]> {
    const safeProject = safeProjectId(project);
    const cmd = await runCommand("docker", [
      "ps",
      "-a",
      "--filter",
      `label=com.docker.compose.project=${safeProject}`,
      "--format",
      "{{.ID}}|{{.Status}}",
    ]);
    if (!cmd.stdout) return [];
    return cmd.stdout.split("\n").filter(Boolean).map((line) => {
      const [id, statusRaw = ""] = line.split("|");
      return { id, status: toServiceStatus(statusRaw) };
    });
  }

  private async resolveProjectDir(project: string): Promise<string | null> {
    const defs = await this.listComposeProjectDefs();
    return defs.find((d) => d.id === project)?.dir || null;
  }

  async startProject(project: string) {
    const states = await this.listComposeContainerStates(project);
    const ids = states.map((s) => s.id);
    if (ids.length) {
      await runCommand("docker", ["start", ...ids]);
    } else {
      const dir = await this.resolveProjectDir(project);
      if (dir) {
        await runCommand("docker", ["compose", "up", "-d"], { timeoutMs: 120000, cwd: dir });
      }
    }
    return {
      id: project,
      name: project,
      kind: "docker",
      status: "running" as const,
      updatedAt: new Date().toISOString(),
    };
  }

  async stopProject(project: string) {
    const states = await this.listComposeContainerStates(project);
    const ids = states.map((s) => s.id);
    if (ids.length) {
      await runCommand("docker", ["stop", ...ids]);
    } else {
      const dir = await this.resolveProjectDir(project);
      if (dir) {
        await runCommand("docker", ["compose", "stop"], { timeoutMs: 120000, cwd: dir });
      }
    }
    return {
      id: project,
      name: project,
      kind: "docker",
      status: "stopped" as const,
      updatedAt: new Date().toISOString(),
    };
  }

  async restartProject(project: string) {
    const states = await this.listComposeContainerStates(project);
    const runningIds = states.filter((s) => s.status === "running").map((s) => s.id);
    const stoppedIds = states.filter((s) => s.status !== "running").map((s) => s.id);

    if (runningIds.length) {
      await runCommand("docker", ["restart", ...runningIds]);
    }
    if (stoppedIds.length) {
      await runCommand("docker", ["start", ...stoppedIds]);
    }
    if (!states.length) {
      const dir = await this.resolveProjectDir(project);
      if (dir) {
        await runCommand("docker", ["compose", "up", "-d"], { timeoutMs: 120000, cwd: dir });
      }
    }

    return {
      id: project,
      name: project,
      kind: "docker",
      status: "restarting" as const,
      updatedAt: new Date().toISOString(),
      running: runningIds.length,
      started: stoppedIds.length,
      total: states.length,
    };
  }

  async logs(id: string, tail = 200, query?: string) {
    const safeTail = Math.max(10, Math.min(2000, tail));
    const cmd = await runCommand("docker", ["logs", "--tail", String(safeTail), id]);
    const raw = cmd.stdout || cmd.stderr;
    const lines = normalizeLogBlock(raw, `docker:${id}`);
    const normalizedQuery = query?.trim().toLowerCase();
    const filtered = normalizedQuery
      ? lines.filter((line) => line.message.toLowerCase().includes(normalizedQuery))
      : lines;
    return {
      id,
      tail: safeTail,
      total: filtered.length,
      lines: filtered,
    };
  }
}
