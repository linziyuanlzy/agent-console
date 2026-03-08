"use client";

import { useEffect, useMemo, useState } from "react";
import { getJson, postJson, putJson } from "../../lib/api";

const SENSITIVE_KEYS = [
  "token",
  "apiKey",
  "api_key",
  "password",
  "secret",
  "botToken",
  "authorization",
];

function isSensitiveKey(key) {
  const lower = String(key || "").toLowerCase();
  return SENSITIVE_KEYS.some((k) => lower.includes(k.toLowerCase()));
}

function maskObject(value, parentKey = "") {
  if (Array.isArray(value)) return value.map((v) => maskObject(v));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (isSensitiveKey(k) || isSensitiveKey(parentKey)) {
        out[k] = typeof v === "string" && v.length ? "***REDACTED***" : v;
      } else {
        out[k] = maskObject(v, k);
      }
    }
    return out;
  }
  return value;
}

export default function ConfigEditor() {
  const [path, setPath] = useState("");
  const [rawJson, setRawJson] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [maskMode, setMaskMode] = useState(true);

  const displayText = useMemo(() => {
    if (!maskMode) return rawJson;
    try {
      const parsed = JSON.parse(rawJson || "{}");
      return JSON.stringify(maskObject(parsed), null, 2);
    } catch {
      return rawJson;
    }
  }, [rawJson, maskMode]);

  const load = async () => {
    setLoading(true);
    setMsg("");
    try {
      const data = await getJson("/openclaw/config");
      setPath(data.path || "");
      setRawJson(JSON.stringify(data.json, null, 2));
    } catch (e) {
      setMsg(`加载失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onValidate = () => {
    try {
      const obj = JSON.parse(rawJson);
      setRawJson(JSON.stringify(obj, null, 2));
      setMsg("JSON 校验通过 ✅");
    } catch (e) {
      setMsg(`JSON 校验失败：${e.message}`);
    }
  };

  const onSave = async () => {
    if (maskMode) {
      setMsg("当前为脱敏查看模式，请先切换到原文模式后再保存。");
      return;
    }
    if (!window.confirm("确认保存 OpenClaw 配置吗？")) return;
    setSaving(true);
    setMsg("");
    try {
      JSON.parse(rawJson);
      const confirm = await postJson("/confirm/request", {
        action: "openclaw.config.update",
        target: "~/.openclaw/openclaw.json",
      });
      await putJson("/openclaw/config", {
        rawJson,
        confirmToken: confirm.token,
      });
      setMsg("保存成功 ✅");
    } catch (e) {
      setMsg(`保存失败：${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card" style={{ marginTop: 14 }}>
      <div className="row">
        <strong>OpenClaw Config Editor</strong>
        <span className="code">/openclaw/config</span>
      </div>

      <div className="muted" style={{ marginTop: 8 }}>文件：{path || "加载中..."}</div>
      <div className="muted" style={{ marginTop: 4 }}>
        当前视图：{maskMode ? "脱敏模式（默认）" : "原文模式（可保存）"}
      </div>

      <textarea
        value={displayText}
        onChange={(e) => {
          if (maskMode) return;
          setRawJson(e.target.value);
        }}
        spellCheck={false}
        readOnly={maskMode}
        style={{
          width: "100%",
          minHeight: 320,
          marginTop: 12,
          borderRadius: 12,
          border: "1px solid rgba(56,189,248,.25)",
          background: "rgba(15,23,42,.7)",
          color: "var(--text)",
          padding: 12,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: 12,
          lineHeight: 1.5,
          opacity: maskMode ? 0.92 : 1,
        }}
      />

      <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        <button
          onClick={load}
          disabled={loading}
          style={{
            border: "1px solid var(--line)",
            background: "rgba(15,23,42,.7)",
            color: "var(--text)",
            borderRadius: 10,
            padding: "8px 12px",
          }}
        >
          {loading ? "加载中..." : "刷新"}
        </button>

        <button
          onClick={() => setMaskMode((v) => !v)}
          style={{
            border: "1px solid rgba(125,211,252,.5)",
            background: "rgba(3,105,161,.28)",
            color: "#e0f2fe",
            borderRadius: 10,
            padding: "8px 12px",
          }}
        >
          {maskMode ? "切换到原文模式" : "切回脱敏模式"}
        </button>

        <button
          onClick={onValidate}
          style={{
            border: "1px solid rgba(234,179,8,.5)",
            background: "rgba(113,63,18,.28)",
            color: "#fef3c7",
            borderRadius: 10,
            padding: "8px 12px",
          }}
        >
          校验 JSON
        </button>

        <button
          onClick={onSave}
          disabled={saving || maskMode}
          style={{
            border: "1px solid rgba(34,197,94,.5)",
            background: "rgba(22,101,52,.35)",
            color: "#dcfce7",
            borderRadius: 10,
            padding: "8px 12px",
            opacity: saving || maskMode ? 0.6 : 1,
          }}
        >
          {saving ? "保存中..." : "保存配置"}
        </button>
      </div>

      {msg ? <div className="muted" style={{ marginTop: 10 }}>{msg}</div> : null}
    </section>
  );
}
