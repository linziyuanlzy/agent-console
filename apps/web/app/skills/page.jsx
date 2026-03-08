"use client";

import { useMemo, useState } from "react";
import { getJson } from "../../lib/api";
import { useEffect } from "react";

export default function SkillsPage() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    getJson("/skills/list").then((d) => setItems(d.items || [])).catch(() => setItems([]));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((s) => `${s.name} ${s.location} ${s.source}`.toLowerCase().includes(q));
  }, [items, query]);

  const grouped = useMemo(() => {
    return filtered.reduce((acc, cur) => {
      const k = cur.source || "unknown";
      if (!acc[k]) acc[k] = [];
      acc[k].push(cur);
      return acc;
    }, {});
  }, [filtered]);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>技能清单</h1>
      <div className="muted">结构化只读展示（不支持编辑）</div>

      <section className="card" style={{ marginTop: 14 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索技能名/路径"
          style={{ width: "100%", borderRadius: 10, border: "1px solid rgba(56,189,248,.25)", background: "rgba(15,23,42,.7)", color: "var(--text)", padding: "10px 12px" }}
        />
      </section>

      {Object.entries(grouped).map(([source, list]) => (
        <section className="card" key={source} style={{ marginTop: 14 }}>
          <div className="row"><strong>来源：{source}</strong><span className="code">{list.length} 项</span></div>
          <div className="mobile-list" style={{ marginTop: 10 }}>
            {list.map((s) => (
              <div className="mobile-item" key={s.name}>
                <div className="title">{s.name}</div>
                <div className="meta">
                  <div>{s.location}</div>
                  <div>状态：{s.installed ? "installed" : "unknown"}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {!filtered.length ? <div className="muted" style={{ marginTop: 12 }}>无匹配技能</div> : null}
    </div>
  );
}
