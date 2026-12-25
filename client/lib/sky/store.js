// O rodapé (relógio) e o fundo (canvas) falam por aqui, sem contexto nem re-render da página.
let offset = 0;
const subs = new Set();

export const sky = {
  now: () => Date.now() + offset,
  offset: () => offset,
  setOffset(ms) {
    offset = ms;
    subs.forEach((f) => f());
  },
  subscribe(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
};

export function clock(ms, lang, opts = { hour: "2-digit", minute: "2-digit" }) {
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", { timeZone: "America/Sao_Paulo", ...opts }).format(ms);
}
