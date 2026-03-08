"use client";

import { useState } from "react";
import { postJson } from "../../lib/api";
import InlineLoader from "../../components/InlineLoader";

function endpointFor(kind, id, action) {
  if (kind === "system") return `/services/${encodeURIComponent(id)}/restart`;
  if (kind === "docker") return `/docker/${encodeURIComponent(id)}/${action}`;
  if (kind === "docker-project") return `/docker/projects/${encodeURIComponent(id)}/${action}`;
  throw new Error(`unsupported kind: ${kind}`);
}

function confirmActionFor(kind, action) {
  if (kind === "system") return "service.restart";
  if (kind === "docker") return `docker.${action}`;
  if (kind === "docker-project") return `docker.project.${action}`;
  return "unknown";
}

async function runWithConfirm(kind, id, action) {
  const confirm = await postJson("/confirm/request", {
    action: confirmActionFor(kind, action),
    target: id,
  });
  await postJson(endpointFor(kind, id, action), { confirmToken: confirm.token });
}

const ACTION_LABEL = {
  start: "启动",
  stop: "停止",
  restart: "重启",
};

export default function ActionButtons({ kind, id, actions = ["restart"] }) {
  const [loadingAction, setLoadingAction] = useState("");
  const [msg, setMsg] = useState("");

  const onAction = async (action) => {
    if (!window.confirm(`确认${ACTION_LABEL[action] || action} ${id} 吗？`)) return;
    setLoadingAction(action);
    setMsg("");
    try {
      await runWithConfirm(kind, id, action);
      setMsg(`${ACTION_LABEL[action] || action}请求已发送`);
    } catch (e) {
      setMsg(`失败：${e.message}`);
    } finally {
      setLoadingAction("");
    }
  };

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {actions.map((action) => (
        <button
          key={action}
          onClick={() => onAction(action)}
          disabled={Boolean(loadingAction)}
          style={{
            border: "1px solid var(--line)",
            background: "rgba(15,23,42,.7)",
            color: "var(--text)",
            borderRadius: 10,
            padding: "6px 10px",
            fontSize: 12,
          }}
        >
          {loadingAction === action ? "处理中..." : ACTION_LABEL[action] || action}
        </button>
      ))}
      {loadingAction ? <InlineLoader text="执行中..." /> : null}
      {msg ? <span className="muted">{msg}</span> : null}
    </div>
  );
}
