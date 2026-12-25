"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { motion } from "framer-motion";
import { transition } from "@/lib/transition";

// ponytail: sem dicionário. <T pt en /> deixa as duas línguas no ponto de uso.
// O servidor sempre renderiza PT; o inglês é trocado no cliente.
const Ctx = createContext({ lang: "pt", setLang: () => { } });

export function I18nProvider({ children }) {
  const [lang, setLang] = useState("pt");

  useEffect(() => {
    // Lê depois de montar: o HTML do servidor é sempre PT.
    const valid = (v) => (v === "pt" || v === "en" ? v : null);
    let saved = null;
    try { saved = localStorage.getItem("lang"); } catch { }
    const nav = navigator.languages?.[0] || navigator.language || "pt";
    const detected =
      valid(new URLSearchParams(location.search).get("lang")) ||
      valid(saved) ||
      (nav.toLowerCase().startsWith("pt") ? "pt" : "en");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- detecção só existe no cliente
    setLang(detected);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "pt-BR";
    try { localStorage.setItem("lang", lang); } catch { }
  }, [lang]);

  // Troca no lugar, com crossfade do navegador: rolagem e filtros não recomeçam.
  const change = (l) => transition(() => flushSync(() => setLang(l)));

  return <Ctx.Provider value={{ lang, setLang: change }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function T({ pt, en }) {
  const { lang } = useLang();
  return lang === "en" && en != null ? en : pt;
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="relative flex rounded-full border border-white/10 overflow-hidden text-xs p-0.5">
      {["pt", "en"].map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`relative z-10 px-2.5 py-1 transition-colors after:absolute after:inset-x-0 after:-inset-y-3 duration-200 ${lang === l ? "text-white" : "text-muted hover:text-accent-2"
            }`}
        >
          {lang === l && (
            <motion.span
              layoutId="lang-pill"
              className="absolute inset-0 rounded-full bg-accent"
              style={{ zIndex: -1 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            />
          )}
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
