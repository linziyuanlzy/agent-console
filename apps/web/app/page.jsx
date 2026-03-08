import Link from "next/link";
import { getJson } from "../lib/api";

function statusDot(status) {
  if (status === "running" || status === "online") return "ok";
  if (status === "restarting" || status === "busy") return "warn";
  return "danger";
}

export default async function OverviewPage() {
  const [agents, services, docker, qmd, audit, processes] = await Promise.all([
    getJson("/agents").catch(() => ({ items: [] })),
    getJson("/services").catch(() => ({ items: [] })),
    getJson("/docker/containers").catch(() => ({ items: [] })),
    getJson("/qmd/status").catch(() => ({ status: "unknown" })),
    getJson("/audit?limit=10").catch(() => ({ items: [] })),
    getJson("/system/processes?limit=20").catch(() => ({ total: 0, items: [] })),
  ]);

  const merged = [...services.items, ...docker.items];
  const onlineAgents = agents.items.filter((a) => a.status === "online").length;

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Mission Control</h1>
      <div className="muted">实时状态总览（科技风首版）</div>

      <div className="grid" style={{ marginTop: 14 }}>
        <section className="card" style={{ gridColumn: "span 3" }}>
          <div className="muted">Agents</div>
          <div className="kpi">{agents.items.length}</div>
          <div className="muted">在线：{onlineAgents}</div>
        </section>
        <section className="card" style={{ gridColumn: "span 3" }}>
          <div className="muted">Services</div>
          <div className="kpi">{services.items.length}</div>
          <div className="muted">系统服务</div>
        </section>
        <section className="card" style={{ gridColumn: "span 3" }}>
          <div className="muted">Docker</div>
          <div className="kpi">{docker.items.length}</div>
          <div className="muted">容器实例</div>
        </section>
        <section className="card" style={{ gridColumn: "span 3" }}>
          <div className="muted">QMD</div>
          <div className="kpi">{String(qmd.status || "unknown")}</div>
          <div className="muted">检索状态</div>
        </section>
      </div>

      <div className="grid" style={{ marginTop: 14 }}>
        <section className="card" style={{ gridColumn: "span 4" }}>
          <div className="row"><strong>Quick Actions</strong><span className="code">Control</span></div>
          <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            <Link href="/services" className="nav-link-like">进入服务运维（重启/日志）</Link>
            <Link href="/config" className="nav-link-like">编辑 OpenClaw 配置</Link>
            <Link href="/memory" className="nav-link-like">执行 QMD 检索</Link>
            <Link href="/files" className="nav-link-like">文件树与编辑器</Link>
          </div>
        </section>

        <section className="card" style={{ gridColumn: "span 4" }}>
          <div className="row"><strong>Runtime Snapshot</strong><span className="code">health</span></div>
          <div className="mobile-list" style={{ marginTop: 8 }}>
            <div className="mobile-item"><div className="title">进程总览</div><div className="meta">可见进程：{processes.total || processes.items?.length || 0}</div></div>
            <div className="mobile-item"><div className="title">审计记录</div><div className="meta">最近记录：{audit.items?.length || 0}</div></div>
            <div className="mobile-item"><div className="title">运行实例</div><div className="meta">服务+容器：{merged.length}</div></div>
          </div>
        </section>

        <section className="card" style={{ gridColumn: "span 4" }}>
          <div className="row"><strong>Recent Audit</strong><span className="code">/audit</span></div>
          <div className="mobile-list" style={{ marginTop: 8 }}>
            {(audit.items || []).slice(0, 5).map((a) => (
              <div className="mobile-item" key={a.id}>
                <div className="title">{a.action}</div>
                <div className="meta">
                  <div>{a.target}</div>
                  <div>{a.createdAt}</div>
                </div>
              </div>
            ))}
            {!audit.items?.length ? <div className="muted">暂无审计记录</div> : null}
          </div>
        </section>
      </div>

      <div className="grid" style={{ marginTop: 14 }}>
        <section className="card" style={{ gridColumn: "span 6" }}>
          <div className="row"><strong>Agent Status</strong><span className="code">/agents</span></div>

          <div className="table-wrap desktop-only">
            <table className="table">
              <thead><tr><th>Name</th><th>Status</th><th>Last Seen</th></tr></thead>
              <tbody>
                {agents.items.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td><span className={`dot ${statusDot(a.status)}`} />{a.status}</td>
                    <td className="muted">{a.lastSeen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-only mobile-list">
            {agents.items.map((a) => (
              <div className="mobile-item" key={`m-agent-${a.id}`}>
                <div className="title">{a.name}</div>
                <div className="meta">
                  <div>状态：{a.status}</div>
                  <div>最近：{a.lastSeen}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card" style={{ gridColumn: "span 6" }}>
          <div className="row"><strong>Runtime Services</strong><span className="code">/services + /docker/containers</span></div>

          <div className="table-wrap desktop-only">
            <table className="table">
              <thead><tr><th>Name</th><th>Type</th><th>Status</th></tr></thead>
              <tbody>
                {merged.map((s) => (
                  <tr key={`${s.kind}-${s.id}`}>
                    <td>{s.name}</td>
                    <td className="muted">{s.kind}</td>
                    <td><span className={`dot ${statusDot(s.status)}`} />{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-only mobile-list">
            {merged.map((s) => (
              <div className="mobile-item" key={`m-runtime-${s.kind}-${s.id}`}>
                <div className="title">{s.name}</div>
                <div className="meta">
                  <div>类型：{s.kind}</div>
                  <div>状态：{s.status}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
