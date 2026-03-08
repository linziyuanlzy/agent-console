"use client";

import { useEffect, useState } from "react";
import { messages } from "./messages";

export function useLang() {
  const [lang, setLang] = useState("zh");

  useEffect(() => {
    const saved = localStorage.getItem("agent-console-lang");
    if (saved === "zh" || saved === "en") setLang(saved);
  }, []);

  const changeLang = (next) => {
    setLang(next);
    localStorage.setItem("agent-console-lang", next);
  };

  return {
    lang,
    setLang: changeLang,
    t: messages[lang],
  };
}
