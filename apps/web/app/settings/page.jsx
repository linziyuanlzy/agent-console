"use client";

import { useEffect, useState } from "react";
import { getJson, postJson, putJson } from "../../lib/api";
import { useLang } from "../../lib/i18n/useLang";

const AGENTS = ["main", "codex", "claude", "gemini", "grok"];

export default function SettingsPage() {
  const { lang, setLang, t } = useLang();
  const [enabled, setEnabled] = useState(false);
  const [key, setKey] = useState("");
  const [modes, setModes] = useState({ main: "native", codex: "cli", claude: "cli", gemini: "cli", grok: "cli" });
  const [testLoading, setTestLoading] = useState({});
  const [testResult, setTestResult] = useState({});
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [lockCfg, usageCfg] = await Promise.all([
      getJson("/console-lock/config").catch(() => ({ enabled: false })),
      getJson("/settings/usage-modes").catch(() => ({ modes: {} })),
    ]);
    setEnabled(Boolean(lockCfg.enabled));
    setModes((prev) => ({ ...prev, ...(usageCfg.modes || {}) }));
  };

  useEffect(() => {
    load();
  }, []);

  const saveLock = async () => {
    try {
      await putJson("/console-lock/config", { enabled, key: key || undefined });
      setMsg("控制台密钥设置已保存");
    } catch (e) {
      setMsg(`保存失败：${e.message}`);
    }
  };

  const saveModes = async () => {
    try {
      await putJson("/settings/usage-modes", { modes });
      setMsg("Token统计方式已保存");
    } catch (e) {
      setMsg(`保存失败：${e.message}`);
    }
  };

  const testCli = async (agentId) => {
    setTestLoading((prev) => ({ ...prev, [agentId]: true }));
    setTestResult((prev) => ({ ...prev, [agentId]: null }));
    try {
      const res = await postJson("/settings/usage-modes/test-cli", { agentId });
      if (res.ok) {
        setTestResult((prev) => ({ ...prev, [agentId]: `✅ 可用：today=${res.usage?.todayTokens}, total=${res.usage?.totalTokens}` }));
      } else {
        setTestResult((prev) => ({ ...prev, [agentId]: `❌ ${res.error || "unknown"}` }));
      }
    } catch (e) {
      setTestResult((prev) => ({ ...prev, [agentId]: `❌ ${e.message}` }));
    } finally {
      setTestLoading((prev) => ({ ...prev, [agentId]: false }));
    }
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>{t.nav.settings}</h1>
      <div className="muted">{lang === "zh" ? "系统语言、控制台密钥与Token统计方式" : "Language, lock, and token usage mode"}</div>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>{t.common.language}</strong><span className="code">i18n</span></div>
        <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
          <button onClick={() => setLang("zh")} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "8px 12px", background: lang === "zh" ? "rgba(8,47,73,.65)" : "rgba(15,23,42,.6)", color: "var(--text)" }}>{t.common.chinese}</button>
          <button onClick={() => setLang("en")} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "8px 12px", background: lang === "en" ? "rgba(8,47,73,.65)" : "rgba(15,23,42,.6)", color: "var(--text)" }}>{t.common.english}</button>
        </div>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>{t.common.lock}</strong><span className="code">console-lock</span></div>
        <label style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          <span className="muted">{enabled ? t.common.enabled : t.common.disabled}</span>
        </label>

        <input
          value={key}
          onChange={(e) => setKey(e.target.value)}
          type="password"
          placeholder={lang === "zh" ? "输入控制台密钥（可选更新）" : "Enter console key (optional update)"}
          style={{ width: "100%", marginTop: 10, borderRadius: 10, border: "1px solid rgba(56,189,248,.25)", background: "rgba(15,23,42,.7)", color: "var(--text)", padding: "10px 12px" }}
        />

        <button onClick={saveLock} style={{ marginTop: 10, border: "1px solid rgba(34,197,94,.5)", borderRadius: 10, padding: "8px 12px", background: "rgba(22,101,52,.35)", color: "#dcfce7" }}>{t.common.save}</button>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>Token 统计方式</strong><span className="code">native | cli</span></div>
        <div className="muted" style={{ marginTop: 8 }}>除 minimax 外建议使用 CLI；CLI 失败将直接展示错误（不回退）。</div>
        <div className="mobile-list" style={{ marginTop: 10 }}>
          {AGENTS.map((id) => (
            <div className="mobile-item" key={`mode-${id}`}>
              <div className="row" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <div className="title" style={{ margin: 0 }}>{id}</div>
                <span className="status-pill">{id === "main" ? "minimax" : id}</span>
              </div>
              <select
                value={modes[id] || "native"}
                onChange={(e) => {
                  const next = e.target.value;
                  setModes((prev) => ({ ...prev, [id]: next }));
                  if (next === "cli") {
                    setTestResult((prev) => ({ ...prev, [id]: null }));
                  }
                }}
                style={{ width: "100%", marginTop: 8, borderRadius: 10, padding: 10, background: "rgba(15,23,42,.72)", color: "var(--text)", border: "1px solid rgba(56,189,248,.25)" }}
              >
                <option value="native">原生统计（native）</option>
                <option value="cli">CLI 统计（cli）</option>
              </select>
              <button
                onClick={() => testCli(id)}
                disabled={!!testLoading[id] || (modes[id] || "native") !== "cli"}
                title={(modes[id] || "native") !== "cli" ? "当前为 native 模式，切换到 cli 后可测试" : "测试当前 agent 的 CLI 统计连通性"}
                style={{ marginTop: 8, border: "1px solid rgba(56,189,248,.4)", borderRadius: 10, padding: "7px 10px", background: "rgba(8,47,73,.45)", color: "#a5f3fc", opacity: (testLoading[id] || (modes[id] || "native") !== "cli") ? 0.6 : 1 }}
              >
                {testLoading[id] ? "测试中..." : "测试 CLI"}
              </button>
              {(modes[id] || "native") !== "cli" ? <div className="muted" style={{ marginTop: 6 }}>当前为 native 模式，切换到 cli 后可测试</div> : null}
              {testResult[id] ? <div className="muted" style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>{testResult[id]}</div> : null}
            </div>
          ))}
        </div>

        <button onClick={saveModes} style={{ marginTop: 10, border: "1px solid rgba(34,197,94,.5)", borderRadius: 10, padding: "8px 12px", background: "rgba(22,101,52,.35)", color: "#dcfce7" }}>{t.common.save}</button>
      </section>

      {msg ? <div className="muted" style={{ marginTop: 10 }}>{msg}</div> : null}
    </div>
  );
}
