// Contagem como no LinkedIn: o mês de começo e o de fim contam.
export function months(start, end, now = new Date()) {
  const [y1, m1] = start.split("-").map(Number);
  const [y2, m2] = end ? end.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1];
  return Math.max(1, (y2 - y1) * 12 + m2 - m1 + 1);
}

export function duration(n, lang) {
  const y = Math.floor(n / 12);
  const m = n % 12;
  const en = lang === "en";
  return [
    y && `${y} ${en ? (y > 1 ? "yrs" : "yr") : y > 1 ? "anos" : "ano"}`,
    m && `${m} ${en ? (m > 1 ? "mos" : "mo") : m > 1 ? "meses" : "mês"}`,
  ].filter(Boolean).join(en ? " " : " e ");
}

export function monthName(ym, lang) {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", { month: "short", year: "numeric", timeZone: "UTC" }).format(Date.UTC(y, m - 1));
}

// Atuais primeiro, depois as mais recentes.
export const sortExperience = (items) => [...items].sort((a, b) => !!a.end - !!b.end || b.start.localeCompare(a.start));
