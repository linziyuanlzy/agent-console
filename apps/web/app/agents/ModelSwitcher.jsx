"use client";

import { useEffect, useMemo, useState } from "react";
import { getJson, postJson } from "../../lib/api";

export default function ModelSwitcher() {
  const [items, setItems] = useState([]);
  const [changes, setChanges] = useState({});
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const pendingCount = useMemo(() => Object.keys(changes).length, [changes]);

  const load = async () => {
    const data = await getJson("/agents/model-options").catch(() => ({ items: [] }));
    setItems(data.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const setAgentModel = (agentId, alias) => {
    setChanges((prev) => ({ ...prev, [agentId]: alias }));
  };

  const apply = async () => {
    if (!pendingCount) return;
    if (!window.confirm(`确认批量生效 ${pendingCount} 个模型切换，并重启 gateway 吗？`)) return;
    setLoading(true);
    setMsg("");
    try {
      const changesArr = Object.entries(changes).map(([agentId, modelAlias]) => ({ agentId, modelAlias }));
      const confirm = await postJson("/confirm/request", { action: "agent.model.batch", target: `count:${changesArr.length}` });
      const result = await postJson("/agents/model-options/apply", { changes: changesArr, confirmToken: confirm.token });
      setMsg(`已生效 ${result.applied?.length || 0} 项，gateway 已重启 ✅`);
      setChanges({});
      await load();
    } catch (e) {
      setMsg(`生效失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card" style={{ marginTop: 14 }}>
      <div className="row"><strong>模型切换（批量）</strong><span className="code">按 agent 过滤模型</span></div>

      <div className="mobile-list" style={{ marginTop: 10 }}>
        {items.map((a) => (
          <div className="mobile-item" key={a.id}>
            <div className="row" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <div className="title" style={{ margin: 0 }}>{a.id}</div>
              <span className="status-pill">{a.provider || "-"}</span>
            </div>
            <div className="meta" style={{ marginTop: 6 }}>当前：{a.current}</div>
            <select
              value={changes[a.id] || a.current}
              onChange={(e) => setAgentModel(a.id, e.target.value)}
              style={{ width: "100%", marginTop: 8, borderRadius: 10, padding: 10, background: "rgba(15,23,42,.72)", color: "var(--text)", border: "1px solid rgba(56,189,248,.25)" }}
            >
              {a.options.map((o) => (
                <option key={o.alias} value={o.alias}>{o.alias}</option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        <button onClick={apply} disabled={loading || !pendingCount} style={{ border: "1px solid rgba(34,197,94,.5)", borderRadius: 10, padding: "8px 12px", background: "rgba(22,101,52,.35)", color: "#dcfce7", opacity: loading || !pendingCount ? 0.6 : 1 }}>
          {loading ? "生效中..." : `批量生效并重启 (${pendingCount})`}
        </button>
      </div>
      {msg ? <div className="muted" style={{ marginTop: 8 }}>{msg}</div> : null}
    </section>
  );
}
