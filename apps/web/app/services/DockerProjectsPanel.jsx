"use client";

import { useMemo, useState } from "react";
import ActionButtons from "./ActionButtons";

function ProjectStatusBadge({ status }) {
  const color = status === "running" ? "#22c55e" : status === "mixed" ? "#f59e0b" : "#ef4444";
  return (
    <span
      style={{
        display: "inline-block",
        border: `1px solid ${color}55`,
        color,
        borderRadius: 999,
        padding: "2px 8px",
        fontSize: 12,
      }}
    >
      {status}
    </span>
  );
}

export default function DockerProjectsPanel({ items = [] }) {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return items.filter((p) => {
      const hitKeyword = !k || p.name?.toLowerCase().includes(k);
      const hitStatus = status === "all" ? true : p.status === status;
      return hitKeyword && hitStatus;
    });
  }, [items, keyword, status]);

  return (
    <>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索项目名（如 cli-proxy-api）"
          style={{
            minWidth: 240,
            border: "1px solid var(--line)",
            background: "rgba(15,23,42,.45)",
            color: "var(--text)",
            borderRadius: 10,
            padding: "8px 10px",
            fontSize: 13,
          }}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          style={{
            border: "1px solid var(--line)",
            background: "rgba(15,23,42,.45)",
            color: "var(--text)",
            borderRadius: 10,
            padding: "8px 10px",
            fontSize: 13,
          }}
        >
          <option value="all">全部状态</option>
          <option value="running">仅运行中</option>
          <option value="stopped">仅已停止</option>
          <option value="mixed">仅混合</option>
        </select>
        <span className="muted">匹配 {filtered.length} / {items.length}</span>
      </div>

      <div className="table-wrap desktop-only" style={{ marginTop: 10 }}>
        <table className="table">
          <thead><tr><th>Project</th><th>Status</th><th>Running/Total</th><th>Updated</th><th>Action</th></tr></thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={`project-${p.id}`}>
                <td>{p.name}</td>
                <td><ProjectStatusBadge status={p.status} /></td>
                <td className="muted">{p.running}/{p.total}</td>
                <td className="muted">{p.updatedAt}</td>
                <td><ActionButtons kind="docker-project" id={p.id} actions={["start", "stop", "restart"]} /></td>
              </tr>
            ))}
            {!filtered.length ? (
              <tr><td colSpan={5} className="muted">没有匹配的项目</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mobile-only mobile-list" style={{ marginTop: 10 }}>
        {filtered.map((p) => (
          <div className="mobile-item" key={`project-mobile-${p.id}`}>
            <div className="title">{p.name}</div>
            <div className="meta">
              <div>状态：{p.status}</div>
              <div>运行：{p.running}/{p.total}</div>
              <div>更新时间：{p.updatedAt}</div>
            </div>
            <div style={{ marginTop: 8 }}>
              <ActionButtons kind="docker-project" id={p.id} actions={["start", "stop", "restart"]} />
            </div>
          </div>
        ))}
        {!filtered.length ? <div className="muted">没有匹配的项目</div> : null}
      </div>
    </>
  );
}
