"use client";

import { useState } from "react";
import { getJson, postJson } from "../../lib/api";

export default function MemoryPanel() {
  const [query, setQuery] = useState("团队开发模式");
  const [loading, setLoading] = useState(false);
  const [statusRaw, setStatusRaw] = useState("");
  const [resultRaw, setResultRaw] = useState("");
  const [msg, setMsg] = useState("");

  const fetchStatus = async () => {
    setLoading(true);
    setMsg("");
    try {
      const data = await getJson("/qmd/status");
      setStatusRaw(data.raw || JSON.stringify(data, null, 2));
    } catch (e) {
      setMsg(`状态获取失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const runQuery = async () => {
    setLoading(true);
    setMsg("");
    try {
      const data = await postJson("/qmd/query", { query });
      setResultRaw(data.raw || JSON.stringify(data, null, 2));
    } catch (e) {
      setMsg(`查询失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>QMD Status</strong><span className="code">/qmd/status</span></div>
        <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
          <button onClick={fetchStatus} disabled={loading} style={{ border: "1px solid var(--line)", background: "rgba(15,23,42,.7)", color: "var(--text)", borderRadius: 10, padding: "8px 12px" }}>
            {loading ? "处理中..." : "刷新状态"}
          </button>
        </div>
        <pre className="code" style={{ marginTop: 10, whiteSpace: "pre-wrap", maxHeight: 220, overflow: "auto" }}>{statusRaw || "暂无状态，请点击刷新状态"}</pre>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>QMD Query</strong><span className="code">/qmd/query</span></div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="输入检索词"
          style={{
            width: "100%",
            marginTop: 10,
            borderRadius: 10,
            border: "1px solid rgba(56,189,248,.25)",
            background: "rgba(15,23,42,.7)",
            color: "var(--text)",
            padding: "10px 12px",
          }}
        />
        <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
          <button onClick={runQuery} disabled={loading || !query.trim()} style={{ border: "1px solid var(--line)", background: "rgba(15,23,42,.7)", color: "var(--text)", borderRadius: 10, padding: "8px 12px" }}>
            {loading ? "检索中..." : "执行检索"}
          </button>
        </div>
        <pre className="code" style={{ marginTop: 10, whiteSpace: "pre-wrap", maxHeight: 260, overflow: "auto" }}>{resultRaw || "暂无结果，请执行检索"}</pre>
      </section>

      {msg ? <div className="muted" style={{ marginTop: 10 }}>{msg}</div> : null}
    </div>
  );
}
