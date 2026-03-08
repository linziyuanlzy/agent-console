import { OpenClawAdapter } from "./openclaw.adapter.js";

function providerFromModel(model: string): string {
  return String(model || "").split("/")[0] || "";
}

function modelIdFromPrimary(primary: string): string {
  const parts = String(primary || "").split("/");
  return parts[1] || "";
}

export class ModelSwitchAdapter {
  private oc = new OpenClawAdapter();

  async getOptions() {
    const cfg = await this.oc.getConfig();
    const json: any = cfg.json || {};
    const providers = json?.models?.providers || {};
    const agents = json?.agents?.list || [];

    const items = agents.map((a: any) => {
      const primary = a?.model?.primary || "";
      const provider = providerFromModel(primary);
      const providerModels = providers?.[provider]?.models || [];
      const options = providerModels.map((m: any) => {
        const id = m?.id || "";
        return {
          id,
          alias: `${provider}/${id}`,
          name: m?.name || id,
        };
      });
      return {
        id: a.id,
        current: primary,
        provider,
        options,
      };
    });

    return { items };
  }

  async applyBatch(changes: Array<{ agentId: string; modelAlias: string }>) {
    const cfg = await this.oc.getConfig();
    const json: any = cfg.json || {};
    const agents = json?.agents?.list || [];

    const applied: Array<{ agentId: string; before: string; after: string }> = [];

    for (const c of changes) {
      const agent = agents.find((a: any) => a.id === c.agentId);
      if (!agent) continue;
      const before = agent?.model?.primary || "";
      if (!agent.model || typeof agent.model !== "object") agent.model = {};

      const nextAlias = c.modelAlias.includes("/")
        ? c.modelAlias
        : `${providerFromModel(before)}/${modelIdFromPrimary(c.modelAlias) || c.modelAlias}`;

      agent.model.primary = nextAlias;
      applied.push({ agentId: c.agentId, before, after: nextAlias });
    }

    const rawJson = JSON.stringify(json, null, 2);
    const writeResult = await this.oc.updateConfig(rawJson);
    return { applied, writeResult };
  }
}
