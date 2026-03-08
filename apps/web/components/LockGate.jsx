"use client";

import { useEffect, useState } from "react";
import { getJson, postJson } from "../lib/api";

export default function LockGate({ children }) {
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const cfg = await getJson("/console-lock/config").catch(() => ({ enabled: false }));
      const token = localStorage.getItem("console-unlocked") === "1";
      setEnabled(Boolean(cfg.enabled));
      setUnlocked(!cfg.enabled || token);
      setLoading(false);
    })();
  }, []);

  const onUnlock = async () => {
    setMsg("");
    const v = await postJson("/console-lock/verify", { key }).catch((e) => ({ ok: false, reason: e.message }));
    if (v.ok) {
      localStorage.setItem("console-unlocked", "1");
      setUnlocked(true);
      return;
    }
    setMsg("密钥错误，请重试");
  };

  if (loading) return null;
  if (!enabled || unlocked) return children;

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 16 }}>
      <div className="card" style={{ maxWidth: 420, width: "100%" }}>
        <h2 style={{ marginTop: 0 }}>控制台已锁定 / Console Locked</h2>
        <div className="muted">请输入密钥进入控制台 / Enter key to unlock</div>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          style={{ width: "100%", marginTop: 12, borderRadius: 10, border: "1px solid rgba(56,189,248,.25)", background: "rgba(15,23,42,.7)", color: "var(--text)", padding: "10px 12px" }}
        />
        <button onClick={onUnlock} style={{ marginTop: 10, border: "1px solid rgba(34,197,94,.5)", borderRadius: 10, padding: "8px 12px", background: "rgba(22,101,52,.35)", color: "#dcfce7" }}>解锁</button>
        <button onClick={() => { localStorage.removeItem("console-unlocked"); location.reload(); }} style={{ marginTop: 10, marginLeft: 8, border: "1px solid rgba(239,68,68,.5)", borderRadius: 10, padding: "8px 12px", background: "rgba(127,29,29,.35)", color: "#fee2e2" }}>清空本地解锁</button>
        {msg ? <div className="muted" style={{ marginTop: 8 }}>{msg}</div> : null}
      </div>
    </div>
  );
}
