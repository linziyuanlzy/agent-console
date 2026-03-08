"use client";

import { useMemo, useState } from "react";
import { getJson, postJson, putJson } from "../../lib/api";
import InlineLoader from "../../components/InlineLoader";

function TreeNode({ node, level = 0, onOpen }) {
  const isDir = node.type === "dir";
  return (
    <div style={{ marginLeft: level * 12, marginTop: 4 }}>
      <button
        onClick={() => !isDir && onOpen(node.path)}
        style={{
          border: "1px solid rgba(56,189,248,.2)",
          background: isDir ? "rgba(30,41,59,.45)" : "rgba(15,23,42,.7)",
          color: "var(--text)",
          borderRadius: 8,
          padding: "5px 8px",
          fontSize: 12,
          cursor: isDir ? "default" : "pointer",
          width: "100%",
          textAlign: "left",
        }}
        title={node.path}
      >
        {isDir ? "📁" : "📄"} {node.name}
      </button>
      {isDir && Array.isArray(node.children)
        ? node.children.slice(0, 120).map((child) => (
            <TreeNode key={child.path} node={child} level={level + 1} onOpen={onOpen} />
          ))
        : null}
    </div>
  );
}

export default function FilesPanel() {
  const [rootPath, setRootPath] = useState("/Users/a1234/.openclaw/workspaces/friday");
  const [tree, setTree] = useState(null);
  const [filePath, setFilePath] = useState("");
  const [content, setContent] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const treeStats = useMemo(() => {
    if (!tree?.items) return { files: 0, dirs: 0 };
    let files = 0;
    let dirs = 0;
    const walk = (items) => {
      for (const item of items) {
        if (item.type === "dir") {
          dirs += 1;
          if (item.children) walk(item.children);
        } else {
          files += 1;
        }
      }
    };
    walk(tree.items);
    return { files, dirs };
  }, [tree]);

  const loadTree = async () => {
    setLoading(true);
    setMsg("");
    try {
      const data = await getJson(`/files/tree?path=${encodeURIComponent(rootPath)}&depth=2`);
      setTree(data);
    } catch (e) {
      setMsg(`树读取失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadFile = async (pathArg) => {
    const target = pathArg || filePath;
    if (!target.trim()) return;
    setLoading(true);
    setMsg("");
    try {
      const data = await getJson(`/files/content?path=${encodeURIComponent(target)}`);
      setFilePath(target);
      setContent(data.content || "");
      setMsg(`已打开：${target}`);
    } catch (e) {
      setMsg(`文件读取失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const saveFile = async () => {
    if (!filePath.trim()) return;
    if (!window.confirm(`确认保存文件？\n${filePath}`)) return;
    setLoading(true);
    setMsg("");
    try {
      const confirm = await postJson("/confirm/request", { action: "file.write", target: filePath });
      await putJson("/files/content", { path: filePath, content, confirmToken: confirm.token });
      setMsg("保存成功 ✅");
    } catch (e) {
      setMsg(`保存失败：${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>Files Tree</strong><span className="code">/files/tree</span></div>
        <input
          value={rootPath}
          onChange={(e) => setRootPath(e.target.value)}
          style={{ width: "100%", marginTop: 10, borderRadius: 10, border: "1px solid rgba(56,189,248,.25)", background: "rgba(15,23,42,.7)", color: "var(--text)", padding: "10px 12px" }}
        />
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button onClick={loadTree} disabled={loading} style={{ border: "1px solid var(--line)", background: "rgba(15,23,42,.7)", color: "var(--text)", borderRadius: 10, padding: "8px 12px" }}>
            {loading ? "处理中..." : "加载文件树"}
          </button>
          <span className="muted">目录：{treeStats.dirs} · 文件：{treeStats.files}</span>
        </div>

        <div style={{ marginTop: 10, maxHeight: 260, overflow: "auto", border: "1px solid rgba(56,189,248,.2)", borderRadius: 10, padding: 8 }}>
          {!tree?.items?.length ? (
            <div className="muted">暂无数据</div>
          ) : (
            tree.items.slice(0, 120).map((node) => (
              <TreeNode key={node.path} node={node} onOpen={loadFile} />
            ))
          )}
        </div>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row"><strong>File Editor</strong><span className="code">/files/content</span></div>
        <input
          value={filePath}
          onChange={(e) => setFilePath(e.target.value)}
          placeholder="输入完整文件路径"
          style={{ width: "100%", marginTop: 10, borderRadius: 10, border: "1px solid rgba(56,189,248,.25)", background: "rgba(15,23,42,.7)", color: "var(--text)", padding: "10px 12px" }}
        />
        <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
          <button onClick={() => loadFile()} disabled={loading || !filePath.trim()} style={{ border: "1px solid var(--line)", background: "rgba(15,23,42,.7)", color: "var(--text)", borderRadius: 10, padding: "8px 12px" }}>
            读取文件
          </button>
          <button onClick={saveFile} disabled={loading || !filePath.trim()} style={{ border: "1px solid rgba(34,197,94,.5)", background: "rgba(22,101,52,.35)", color: "#dcfce7", borderRadius: 10, padding: "8px 12px" }}>
            保存文件
          </button>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          spellCheck={false}
          style={{ width: "100%", minHeight: 280, marginTop: 12, borderRadius: 12, border: "1px solid rgba(56,189,248,.25)", background: "rgba(15,23,42,.7)", color: "var(--text)", padding: 12, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 12, lineHeight: 1.5 }}
        />
      </section>

      {loading ? <div style={{ marginTop: 10 }}><InlineLoader text="处理中..." /></div> : null}
      {msg ? <div className="muted" style={{ marginTop: 10 }}>{msg}</div> : null}
    </div>
  );
}
