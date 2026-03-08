import { getJson } from "../../lib/api";
import ActionButtons from "./ActionButtons";
import LogViewer from "./LogViewer";
import DockerProjectsPanel from "./DockerProjectsPanel";

function ServiceLinks({ item, lanIp }) {
  const ports = item?.ports || [];
  if (!ports.length) return <span className="muted">-</span>;

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {ports.map((p) => {
        const href = lanIp ? `http://${lanIp}:${p}` : `http://127.0.0.1:${p}`;
        return (
          <a
            key={`${item.id}-${p}`}
            href={href}
            target="_blank"
            rel="noreferrer"
            style={{
              border: "1px solid rgba(56,189,248,.3)",
              borderRadius: 8,
              padding: "4px 8px",
              fontSize: 12,
              color: "#a5f3fc",
              background: "rgba(8,47,73,.4)",
            }}
          >
            {p} ↗
          </a>
        );
      })}
    </div>
  );
}

export default async function ServicesPage() {
  const [services, docker, projects, lan] = await Promise.all([
    getJson("/services").catch(() => ({ items: [] })),
    getJson("/docker/containers").catch(() => ({ items: [] })),
    getJson("/docker/projects").catch(() => ({ items: [] })),
    getJson("/system/lan-ip").catch(() => ({ ip: "" })),
  ]);

  const merged = [...services.items, ...docker.items];
  const lanIp = lan?.ip || "";

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Services</h1>
      <div className="muted">系统服务与 Docker 容器（LAN: {lanIp || "N/A"}）</div>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>System Services</strong><span className="code">/services</span></div>
        <div className="table-wrap desktop-only">
          <table className="table">
            <thead><tr><th>Name</th><th>Status</th><th>Updated</th><th>Action</th><th>Logs</th></tr></thead>
            <tbody>
              {services.items.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.status}</td>
                  <td className="muted">{s.updatedAt}</td>
                  <td><ActionButtons kind="system" id={s.id} actions={["restart"]} /></td>
                  <td><LogViewer kind="system" id={s.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>Docker Projects</strong><span className="code">/docker/projects</span></div>
        <DockerProjectsPanel items={projects.items} />
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>Docker Containers (All)</strong><span className="code">/docker/containers</span></div>
        <div className="table-wrap desktop-only">
          <table className="table">
            <thead><tr><th>Name</th><th>Project</th><th>Status</th><th>Ports</th><th>Open</th><th>Updated</th><th>Action</th><th>Logs</th></tr></thead>
            <tbody>
              {docker.items.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td className="muted">{c.project || "standalone"}</td>
                  <td>{c.status}</td>
                  <td className="muted">{(c.ports || []).join(", ") || "-"}</td>
                  <td><ServiceLinks item={c} lanIp={lanIp} /></td>
                  <td className="muted">{c.updatedAt}</td>
                  <td><ActionButtons kind="docker" id={c.id} actions={["start", "stop", "restart"]} /></td>
                  <td><LogViewer kind="docker" id={c.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card mobile-only" style={{ marginTop: 14 }}>
        <div className="row"><strong>Summary</strong><span className="code">mobile</span></div>
        <div className="muted" style={{ marginTop: 8 }}>总服务数：{merged.length}</div>
      </section>
    </div>
  );
}
