// O calendário público do perfil é um HTML sem API nem token. Cada dia é um <td>
// com data e nível (0 a 4), e a contagem vem num <tool-tip> ligado pelo id.
// Se o GitHub mudar esse HTML, devolve null e a seção segue sem o calendário.
export function parseContributions(html) {
  const counts = {};
  for (const [, id, n] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+) contribution/g)) {
    counts[id] = Number(n.replace(/,/g, ""));
  }
  const days = [...html.matchAll(/<td[^>]*\bdata-date="([\d-]+)"[^>]*>/g)]
    .map(([td, date]) => ({
      date,
      level: Number(/data-level="(\d)"/.exec(td)?.[1] ?? 0),
      count: counts[/\bid="([^"]+)"/.exec(td)?.[1]] ?? 0,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 300) return null;
  // Listas paralelas a partir do primeiro dia: um terço do peso na página.
  return { start: days[0].date, levels: days.map((d) => d.level).join(""), counts: days.map((d) => d.count) };
}
