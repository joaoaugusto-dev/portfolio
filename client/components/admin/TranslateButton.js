"use client";
import { useState } from "react";
import { api } from "@/lib/api";

// Botão pequeno pra colocar DENTRO do <label> de um campo EN: traduz o texto PT
// do campo irmão (`from`) com o LLM do hosting e entrega o resultado em `onResult`.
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
