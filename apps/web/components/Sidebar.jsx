"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "../lib/i18n/useLang";

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { t } = useLang();

  const items = [
    { href: "/", label: t.nav.overview },
    { href: "/agents", label: t.nav.agents },
    { href: "/services", label: t.nav.services },
    { href: "/memory", label: t.nav.memory },
    { href: "/files", label: t.nav.files },
    { href: "/skills", label: t.nav.skills },
    { href: "/config", label: t.nav.config },
    { href: "/settings", label: t.nav.settings },
  ];

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <header className="topbar">
        <button
          className="menu-btn"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="sidebar-nav"
        >
          ☰
        </button>
        <div className="topbar-title">⚡ OpenClaw Console</div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button className="menu-btn" style={{ width: 36, height: 30, fontSize: 11 }} onClick={() => localStorage.setItem("agent-console-lang", "zh") || location.reload()}>中</button>
          <button className="menu-btn" style={{ width: 36, height: 30, fontSize: 11 }} onClick={() => localStorage.setItem("agent-console-lang", "en") || location.reload()}>EN</button>
          <div className="topbar-dot" />
        </div>
      </header>

      <aside className={`sidebar ${open ? "open" : ""}`} id="sidebar-nav">
        <div className="brand">⚡ OpenClaw Console</div>
        <nav className="nav">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              style={pathname === it.href ? { borderColor: "var(--line)", color: "var(--text)", background: "rgba(15,23,42,.6)" } : undefined}
            >
              {it.label}
            </Link>
          ))}
        </nav>
        <div className="muted" style={{ marginTop: 24 }}>LAN Mode · Tech UI</div>
      </aside>

      {open ? <div className="sidebar-mask" onClick={() => setOpen(false)} /> : null}
    </>
  );
}
