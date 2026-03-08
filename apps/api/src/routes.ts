import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard } from "./common/auth.js";
import { addAudit, listAudit } from "./common/audit.js";
import { issueConfirmToken, verifyConfirmToken } from "./common/confirm.js";
import { AgentAdapter } from "./adapters/agent.adapter.js";
import { ServiceAdapter } from "./adapters/service.adapter.js";
import { DockerAdapter } from "./adapters/docker.adapter.js";
import { QmdAdapter } from "./adapters/qmd.adapter.js";
import { FileSystemAdapter } from "./adapters/filesystem.adapter.js";
import { OpenClawAdapter } from "./adapters/openclaw.adapter.js";
import { AgentContextAdapter, CONTEXT_FILES } from "./adapters/agent-context.adapter.js";
import { SkillsAdapter } from "./adapters/skills.adapter.js";
import { SystemAdapter } from "./adapters/system.adapter.js";
import { UsageAdapter } from "./adapters/usage.adapter.js";
import { ConsoleLockAdapter } from "./adapters/console-lock.adapter.js";
import { ModelSwitchAdapter } from "./adapters/model-switch.adapter.js";
import { UsageModeAdapter } from "./adapters/usage-mode.adapter.js";
import { openapi } from "./openapi.js";

const agentAdapter = new AgentAdapter();
const serviceAdapter = new ServiceAdapter();
const dockerAdapter = new DockerAdapter();
const qmdAdapter = new QmdAdapter();
const fsAdapter = new FileSystemAdapter();
const openclawAdapter = new OpenClawAdapter();
const contextAdapter = new AgentContextAdapter();
const skillsAdapter = new SkillsAdapter();
const systemAdapter = new SystemAdapter();
const usageAdapter = new UsageAdapter();
const lockAdapter = new ConsoleLockAdapter();
const modelSwitchAdapter = new ModelSwitchAdapter();
const usageModeAdapter = new UsageModeAdapter();

function requireConfirmToken(token: string | undefined, action: string, target: string) {
  if (!token || !verifyConfirmToken(token, action, target)) {
    throw new Error("confirm_token_invalid");
  }
}

export async function registerRoutes(app: FastifyInstance) {
  app.get("/health", async () => ({ status: "ok", time: new Date().toISOString() }));
  app.get("/openapi.json", async () => openapi);

  app.register(async (privateApp) => {
    privateApp.addHook("preHandler", authGuard);

    privateApp.get("/agents", async () => ({ items: await agentAdapter.listAgents() }));
    privateApp.get("/agents/usage", async () => {
      const agents = await agentAdapter.listAgents();
      const cfg = await usageModeAdapter.getConfig();
      const items = await usageAdapter.listAgentUsageWithMode(agents.map((a) => a.id), cfg.modes || {});
      return { items, modes: cfg.modes, updatedAt: cfg.updatedAt };
    });
    privateApp.get("/agents/workspace-map", async () => {
      const cfg = await openclawAdapter.getConfig().catch(() => ({ json: {} as any }));
      const list = (cfg.json as any)?.agents?.list || [];
      const items = list.map((a: any) => {
        const workspace = String(a.workspace || "");
        const profile = workspace.split("/").filter(Boolean).pop() || "";
        return { id: a.id, profile, workspace };
      });
      return { items };
    });
    privateApp.get("/agents/model-options", async () => modelSwitchAdapter.getOptions());
    privateApp.post("/agents/model-options/apply", async (request) => {
      const body = z.object({
        confirmToken: z.string().optional(),
        changes: z.array(z.object({ agentId: z.string().min(1), modelAlias: z.string().min(1) })).min(1),
      }).parse(request.body);
      requireConfirmToken(body.confirmToken, "agent.model.batch", `count:${body.changes.length}`);
      const result = await modelSwitchAdapter.applyBatch(body.changes);
      const restart = await serviceAdapter.restartService("openclaw-gateway");
      await addAudit({ action: "agent.model.batch", target: `count:${body.changes.length}`, operator: "ui", result: "success" });
      return { ...result, restart };
    });

    privateApp.get("/agents/profiles", async () => ({ items: await contextAdapter.listProfiles() }));
    privateApp.get("/agents/context", async (request) => {
      const query = z.object({ profile: z.string().min(1), file: z.enum(CONTEXT_FILES) }).parse(request.query);
      return contextAdapter.getFile(query.profile, query.file);
    });
    privateApp.put("/agents/context", async (request) => {
      const body = z.object({ profile: z.string().min(1), file: z.enum(CONTEXT_FILES), content: z.string() }).parse(request.body);
      const result = await contextAdapter.updateFile(body.profile, body.file, body.content);
      await addAudit({ action: "agent.context.update", target: `${body.profile}/${body.file}`, operator: "ui", result: "success" });
      return result;
    });

    privateApp.get("/qmd/status", async () => qmdAdapter.getStatus());
    privateApp.post("/qmd/query", async (request) => {
      const body = z.object({ query: z.string().min(1) }).parse(request.body);
      return qmdAdapter.query(body.query);
    });

    privateApp.get("/skills/index", async () => skillsAdapter.getIndex());
    privateApp.get("/skills/folders", async () => ({ items: await skillsAdapter.listSkillFolders() }));
    privateApp.get("/skills/list", async () => {
      const list = await skillsAdapter.listSkillFolders();
      return { items: list.map((s) => ({ name: s.name, location: s.path, installed: true, source: "local" })) };
    });

    privateApp.get("/console-lock/config", async () => lockAdapter.getConfig());
    privateApp.put("/console-lock/config", async (request) => {
      const body = z.object({ enabled: z.boolean(), key: z.string().optional() }).parse(request.body);
      const result = await lockAdapter.updateConfig(body.enabled, body.key);
      await addAudit({ action: "console-lock.config", target: "console-lock", operator: "ui", result: "success" });
      return result;
    });
    privateApp.get("/settings/usage-modes", async () => usageModeAdapter.getConfig());
    privateApp.put("/settings/usage-modes", async (request) => {
      const body = z.object({ modes: z.record(z.enum(["native", "cli"])) }).parse(request.body);
      const result = await usageModeAdapter.updateConfig(body.modes as any);
      await addAudit({ action: "settings.usage-modes", target: "usage-modes", operator: "ui", result: "success" });
      return result;
    });
    privateApp.post("/settings/usage-modes/test-cli", async (request) => {
      const body = z.object({ agentId: z.string().min(1) }).parse(request.body);
      return usageAdapter.testCliAgent(body.agentId);
    });
    privateApp.post("/console-lock/verify", async (request) => {
      const body = z.object({ key: z.string().min(1) }).parse(request.body);
      return lockAdapter.verify(body.key);
    });

    privateApp.post("/confirm/request", async (request) => {
      const body = z.object({ action: z.string().min(1), target: z.string().min(1) }).parse(request.body);
      return issueConfirmToken(body.action, body.target);
    });

    privateApp.get("/services", async () => ({ items: await serviceAdapter.listServices() }));
    privateApp.get("/services/:id/logs", async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const query = z.object({ tail: z.coerce.number().optional(), query: z.string().optional() }).parse(request.query);
      return serviceAdapter.logs(params.id, query.tail, query.query);
    });
    privateApp.post("/services/:id/restart", async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "service.restart", params.id);
      const result = await serviceAdapter.restartService(params.id);
      await addAudit({ action: "service.restart", target: params.id, operator: "ui", result: "success" });
      return result;
    });

    privateApp.get("/docker/containers", async () => ({ items: await dockerAdapter.listContainers() }));
    privateApp.get("/docker/projects", async () => ({ items: await dockerAdapter.listProjects() }));
    privateApp.get("/docker/:id/logs", async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const query = z.object({ tail: z.coerce.number().optional(), query: z.string().optional() }).parse(request.query);
      return dockerAdapter.logs(params.id, query.tail, query.query);
    });
    privateApp.post("/docker/:id/start", async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "docker.start", params.id);
      const result = await dockerAdapter.startContainer(params.id);
      await addAudit({ action: "docker.start", target: params.id, operator: "ui", result: "success" });
      return result;
    });
    privateApp.post("/docker/:id/stop", async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "docker.stop", params.id);
      const result = await dockerAdapter.stopContainer(params.id);
      await addAudit({ action: "docker.stop", target: params.id, operator: "ui", result: "success" });
      return result;
    });
    privateApp.post("/docker/:id/restart", async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "docker.restart", params.id);
      const result = await dockerAdapter.restartContainer(params.id);
      await addAudit({ action: "docker.restart", target: params.id, operator: "ui", result: "success" });
      return result;
    });

    privateApp.post("/docker/projects/:project/start", async (request) => {
      const params = z.object({ project: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "docker.project.start", params.project);
      const result = await dockerAdapter.startProject(params.project);
      await addAudit({ action: "docker.project.start", target: params.project, operator: "ui", result: "success" });
      return result;
    });
    privateApp.post("/docker/projects/:project/stop", async (request) => {
      const params = z.object({ project: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "docker.project.stop", params.project);
      const result = await dockerAdapter.stopProject(params.project);
      await addAudit({ action: "docker.project.stop", target: params.project, operator: "ui", result: "success" });
      return result;
    });
    privateApp.post("/docker/projects/:project/restart", async (request) => {
      const params = z.object({ project: z.string().min(1) }).parse(request.params);
      const body = z.object({ confirmToken: z.string().optional() }).parse(request.body ?? {});
      requireConfirmToken(body.confirmToken, "docker.project.restart", params.project);
      const result = await dockerAdapter.restartProject(params.project);
      await addAudit({ action: "docker.project.restart", target: params.project, operator: "ui", result: "success" });
      return result;
    });

    privateApp.get("/files/tree", async (request) => {
      const query = z.object({ path: z.string().optional(), depth: z.coerce.number().optional() }).parse(request.query);
      return fsAdapter.listTree(query.path, query.depth ?? 2);
    });
    privateApp.get("/files/content", async (request) => {
      const query = z.object({ path: z.string().min(1) }).parse(request.query);
      return fsAdapter.getContent(query.path);
    });
    privateApp.put("/files/content", async (request) => {
      const body = z.object({ path: z.string().min(1), content: z.string(), confirmToken: z.string().optional() }).parse(request.body);
      requireConfirmToken(body.confirmToken, "file.write", body.path);
      const result = await fsAdapter.writeContent(body.path, body.content);
      await addAudit({ action: "file.write", target: body.path, operator: "ui", result: "success" });
      return result;
    });
    privateApp.post("/files/rollback", async (request) => {
      const body = z.object({ snapshotId: z.string().min(1), confirmToken: z.string().optional() }).parse(request.body);
      requireConfirmToken(body.confirmToken, "file.rollback", body.snapshotId);
      const result = await fsAdapter.rollback(body.snapshotId);
      await addAudit({ action: "file.rollback", target: result.restored, operator: "ui", result: "success" });
      return result;
    });

    privateApp.get("/openclaw/config", async () => openclawAdapter.getConfig());
    privateApp.put("/openclaw/config", async (request) => {
      const body = z.object({ rawJson: z.string().min(2), confirmToken: z.string().optional() }).parse(request.body);
      requireConfirmToken(body.confirmToken, "openclaw.config.update", "~/.openclaw/openclaw.json");
      const result = await openclawAdapter.updateConfig(body.rawJson);
      await addAudit({ action: "openclaw.config.update", target: "~/.openclaw/openclaw.json", operator: "ui", result: "success" });
      return result;
    });

    privateApp.get("/system/processes", async (request) => {
      const query = z.object({ limit: z.coerce.number().optional(), query: z.string().optional() }).parse(request.query);
      return systemAdapter.listProcesses(query.limit ?? 120, query.query);
    });
    privateApp.get("/system/lan-ip", async () => systemAdapter.getLanIp());

    privateApp.get("/audit", async (request) => {
      const query = z.object({ limit: z.coerce.number().optional() }).parse(request.query);
      return { items: await listAudit(query.limit ?? 100) };
    });
  });
}
