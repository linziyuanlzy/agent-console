import { getJson } from "../../lib/api";
import AgentFileEditor from "./AgentFileEditor";
import ModelSwitcher from "./ModelSwitcher";

function Sparkline({ values = [] }) {
  if (!values.length) return null;
  const max = Math.max(...values);
  const points = values.map((v, i) => `${(i / (values.length - 1 || 1)) * 100},${100 - (v / (max || 1)) * 100}`).join(" ");
  return (
    <svg viewBox="0 0 100 100" style={{ width: 140, height: 40 }}>
      <defs>
        <linearGradient id="g1" x1="0" x2="1">
          <stop offset="0%" stopColor="rgba(34,211,238,.35)" />
          <stop offset="100%" stopColor="rgba(56,189,248,.95)" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke="url(#g1)" strokeWidth="5" points={points} strokeLinecap="round" />
    </svg>
  );
}

export default async function AgentsPage() {
  const [profiles, list, usage] = await Promise.all([
    getJson("/agents/profiles").catch(() => ({ items: [] })),
    getJson("/agents").catch(() => ({ items: [] })),
    getJson("/agents/usage").catch(() => ({ items: [] })),
  ]);

  const usageMap = new Map((usage.items || []).map((u) => [u.id, u]));

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>代理中心</h1>
      <div className="muted">状态、Token消耗与核心上下文文件</div>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>Agent Dashboard</strong><span className="code">/agents + /agents/usage</span></div>
        <div className="mobile-list" style={{ marginTop: 10 }}>
          {list.items.map((a) => {
            const u = usageMap.get(a.id);
            return (
              <div className="mobile-item" key={`agent-${a.id}`}>
                <div className="row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <div className="title" style={{ margin: 0 }}>{a.name}</div>
                  <span className="status-pill">
                    <span className={`dot ${a.status === "online" ? "ok" : a.status === "busy" ? "warn" : "danger"}`} />
                    {a.status}
                  </span>
                </div>

                <div className="kpi-inline">
                  <div className="kpi-chip">
                    <div className="label">今日 Token</div>
                    <div className="value">{u?.todayTokens ?? "-"}</div>
                  </div>
                  <div className="kpi-chip">
                    <div className="label">总 Token</div>
                    <div className="value">{u?.totalTokens ?? "-"}</div>
                  </div>
                </div>

                <div className="meta" style={{ marginTop: 6 }}>
                  <div>来源：{u?.source ?? "unknown"}</div>
                  {u?.error ? <div style={{ color: "#fca5a5" }}>错误：{u.error}</div> : null}
                </div>
                <div style={{ marginTop: 8 }}><Sparkline values={u?.trend7d || []} /></div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>Profiles</strong><span className="code">/agents/profiles</span></div>
        <div className="mobile-list" style={{ marginTop: 10 }}>
          {profiles.items.map((p) => (
            <div className="mobile-item" key={`profile-${p.id}`}>
              <div className="title">{p.id}</div>
              <div className="meta">
                <div>{p.workspace}</div>
                <div>{Object.entries(p.files).filter(([, ok]) => ok).map(([f]) => f).join(", ")}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <ModelSwitcher />
      <AgentFileEditor />
    </div>
  );
}
