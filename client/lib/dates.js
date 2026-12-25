// "YYYY-MM-DD" vira data LOCAL. `new Date("2026-12-15")` é meia-noite em UTC, ou
// seja, dia 14 no Brasil: era assim que os projetos apareciam com um dia a menos.
export function parseDay(value) {
  const [y, m, d] = String(value || "").slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}

export function formatDay(value, lang, opts = { day: "numeric", month: "long", year: "numeric" }) {
  const date = parseDay(value);
  return date ? new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", opts).format(date) : "";
}
