"use client";
import { useState } from "react";
import { api } from "@/lib/api";

// Vai dentro do <label> de um campo EN: traduz `from` (PT) e entrega em `onResult`.
export default function TranslateButton({ token, from, onResult }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const empty = !from?.trim();

  async function run() {
    setBusy(true);
    setErr("");
    try {
      onResult(await api.translate(token, from));
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={run}
        disabled={busy || empty}
        title={empty ? "Preencha o texto em português primeiro" : "Traduzir do português com IA (sobrescreve o campo)"}
        className="ml-2 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-accent-2 transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <i className={`fa-solid ${busy ? "fa-circle-notch fa-spin" : "fa-language"}`} aria-hidden />
        {busy ? "Traduzindo…" : "Traduzir"}
      </button>
      {err && <span className="ml-2 text-xs text-red-400">{err}</span>}
    </>
  );
}
