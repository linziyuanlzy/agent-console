"use client";

import { useEffect, useMemo, useState } from "react";
import { getJson, postJson, putJson } from "../../lib/api";

const FILES = ["SOUL.md", "IDENTITY.md", "USER.md", "TOOLS.md", "MEMORY.md"];

export default function AgentFileEditor() {
  const [mapItems, setMapItems] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [selectedFile, setSelectedFile] = useState("SOUL.md");
  const [content, setContent] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastLoadedAt, setLastLoadedAt] = useState("");

  const selected = mapItems.find((m) => m.id === selectedAgent);

  useEffect(() => {
    (async () => {
      const data = await getJson("/agents/workspace-map").catch(() => ({ items: [] }));
      setMapItems(data.items || []);
      if (data.items?.length) setSelectedAgent(data.items[0].id);
    })();
  }, []);

  const fileMeta = useMemo(() => `${selected?.id || "-"} · ${selectedFile} · ${selected?.profile || "-"}`, [selected, selectedFile]);

  const loadFile = async () => {
    if (!selected?.profile) return;
    setLoading(true);
    setMsg("");
    try {
      const data = await getJson(`/agents/context?profile=${encodeURIComponent(selected.profile)}&file=${encodeURIComponent(selectedFile)}`);
      setContent(data.content || "");
      setLastLoadedAt(new Date().toLocaleString());
      setMsg(`已读取 ${selected.id} / ${selectedFile}`);
    } catch (e) {
      setMsg(`读取失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const saveFile = async () => {
    if (!selected?.profile) return;
    if (!window.confirm(`确认保存 ${selected.id} / ${selectedFile} 吗？`)) return;
    setLoading(true);
    setMsg("");
    try {
      const target = `${selected.profile}/${selectedFile}`;
      const confirm = await postJson("/confirm/request", { action: "agent.context.update", target });
      await putJson("/agents/context", {
        profile: selected.profile,
        file: selectedFile,
        content,
        confirmToken: confirm.token,
      });
      setMsg("保存成功 ✅");
    } catch (e) {
      setMsg(`保存失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card" style={{ marginTop: 14 }}>
      <div className="row"><strong>Agent Context Studio</strong><span className="code">SOUL / IDENTITY / USER / TOOLS / MEMORY</span></div>

      <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
        <div className="mobile-item" style={{ padding: 12 }}>
          <div className="row" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <div className="title" style={{ margin: 0 }}>选择 Agent</div>
            <span className="status-pill">{selected?.profile || "-"}</span>
          </div>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            style={{ width: "100%", marginTop: 8, borderRadius: 10, padding: 10, background: "rgba(15,23,42,.72)", color: "var(--text)", border: "1px solid rgba(56,189,248,.25)" }}
          >
            {mapItems.map((m) => (
              <option key={m.id} value={m.id}>{m.id} ({m.profile})</option>
            ))}
          </select>
        </div>

        <div className="mobile-item" style={{ padding: 12 }}>
          <div className="title">文件标签</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            {FILES.map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFile(f)}
                style={{
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  padding: "7px 10px",
                  background: selectedFile === f ? "rgba(8,47,73,.65)" : "rgba(15,23,42,.6)",
                  color: "var(--text)",
                  fontSize: 12,
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="mobile-item" style={{ padding: 12 }}>
          <div className="row" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <div className="title" style={{ margin: 0 }}>编辑器</div>
            <span className="code">{fileMeta}</span>
          </div>
          <div className="muted" style={{ marginTop: 4 }}>最近读取：{lastLoadedAt || "未读取"}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            <button onClick={loadFile} disabled={loading || !selected?.profile} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "8px 12px", background: "rgba(15,23,42,.7)", color: "var(--text)" }}>读取</button>
            <button onClick={saveFile} disabled={loading || !selected?.profile} style={{ border: "1px solid rgba(34,197,94,.5)", borderRadius: 10, padding: "8px 12px", background: "rgba(22,101,52,.35)", color: "#dcfce7" }}>保存</button>
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            spellCheck={false}
            style={{
              width: "100%",
              minHeight: 340,
              marginTop: 10,
              borderRadius: 12,
              border: "1px solid rgba(56,189,248,.25)",
              background: "rgba(2,6,23,.72)",
              color: "var(--text)",
              padding: 12,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 12,
              lineHeight: 1.55,
            }}
          />
        </div>
      </div>

      {msg ? <div className="muted" style={{ marginTop: 10 }}>{msg}</div> : null}
    </section>
  );
}
