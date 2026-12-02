const express = require("express");
const requireAuth = require("../middleware/requireAuth");
const asyncRoute = require("../middleware/asyncRoute");

const router = express.Router();

// LLM do próprio hosting (app jarvis-llm, llama.cpp com API estilo OpenAI). Só
// responde dentro do servidor, então a API fala com ele pela rede interna.
const LLM_URL = (process.env.LLM_URL || "http://host.containers.internal:10016").replace(/\/+$/, "");

// Modelo pequeno (1,7B): sem exemplos ele devolve o português ou traduz palavra por
// palavra ("carga horária" virava "hourly rate"). Os exemplos fixam o tom.
const SHOTS = [
  ["Minha equipe ganhou o hackathon da faculdade.", "My team won the college hackathon."],
  ["Curso online de Python, com 60 horas de duração", "Online Python course, 60 hours long"],
  ["Roda de conversa sobre carreira com os alunos do primeiro ano", "Career chat with first-year students"],
  ["Apresentação do TCC para a banca", "Thesis defense in front of the committee"],
  ["Carga horária: 40 horas", "Workload: 40 hours"],
];
const SYSTEM =
  "You translate Brazilian Portuguese into natural, idiomatic English, as a native speaker would write it, " +
  "never a literal word-for-word translation. Keep proper nouns, brands and tech terms unchanged. " +
  "The output must be in English. Reply with the translation only, keeping line breaks.";

async function translate(text) {
  const messages = [{ role: "system", content: SYSTEM }];
  for (const [pt, en] of SHOTS) messages.push({ role: "user", content: pt }, { role: "assistant", content: en });
  messages.push({ role: "user", content: text });

  const res = await fetch(`${LLM_URL}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // enable_thinking:false é essencial: o modelo raciocina por padrão e gasta os
    // tokens todos pensando, devolvendo content vazio.
    body: JSON.stringify({
      temperature: 0.2,
      max_tokens: Math.min(1024, text.length * 2 + 64),
      chat_template_kwargs: { enable_thinking: false },
      messages,
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`LLM respondeu ${res.status}`);
  const out = (await res.json()).choices?.[0]?.message?.content?.trim().replace(/^["“](.*)["”]$/s, "$1");
  if (!out) throw new Error("O modelo não devolveu tradução");
  return out;
}

router.post("/", requireAuth, asyncRoute(async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) return res.status(400).json({ error: "Nada pra traduzir" });
  if (text.length > 2000) return res.status(400).json({ error: "Texto longo demais (máx. 2000 caracteres)" });
  try {
    res.json({ text: await translate(text) });
  } catch (err) {
    console.error("Falha na tradução:", err.message);
    res.status(502).json({ error: "Não consegui traduzir agora. O modelo pode estar ocupado, tente de novo." });
  }
}));

module.exports = router;
