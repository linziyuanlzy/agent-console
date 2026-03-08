"use client";

import { useState } from "react";
import { getJson } from "../../lib/api";
import InlineLoader from "../../components/InlineLoader";

export default function LogViewer({ kind, id }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState("");

  const loadLogs = async () => {
    setLoading(true);
    setMsg("");
    try {
      const path = kind === "system" ? `/services/${id}/logs?tail=80` : `/docker/${id}/logs?tail=80`;
      const data = await getJson(path);
      setLogs(data.lines || []);
      setOpen(true);
    } catch (e) {
      setMsg(`读取日志失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: 8 }}>
      <button
        onClick={loadLogs}
        disabled={loading}
        style={{
          border: "1px solid var(--line)",
          background: "rgba(15,23,42,.7)",
          color: "var(--text)",
          borderRadius: 10,
          padding: "6px 10px",
          fontSize: 12,
          marginRight: 8,
        }}
      >
        {loading ? "读取中..." : "查看日志"}
      </button>

      {loading ? <InlineLoader text="日志加载中..." /> : null}
      {msg ? <span className="muted">{msg}</span> : null}

      {open ? (
        <div style={{ marginTop: 8, maxHeight: 180, overflow: "auto", border: "1px solid rgba(56,189,248,.2)", borderRadius: 10, padding: 8 }}>
          {logs.length === 0 ? <div className="muted">暂无日志</div> : null}
          {logs.map((line, idx) => (
            <div key={idx} className="code" style={{ fontSize: 11, lineHeight: 1.5, marginBottom: 4 }}>
              [{line.level}] {line.message}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
