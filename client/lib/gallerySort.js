// Mais recente primeiro; sem data vai para o fim. "YYYY-MM-DD" ordena certo como string.
export function sortGalleryByDate(items) {
  return [...items].sort((a, b) => {
    if (!a.eventDate && !b.eventDate) return 0;
    if (!a.eventDate) return 1;
    if (!b.eventDate) return -1;
    return b.eventDate.localeCompare(a.eventDate);
  });
}

// Chave do evento: nome em português + data.
export function eventKey(it) {
  return it.eventName ? `${it.eventName}|${it.eventDate || ""}` : null;
}

// Agrupa fotos vizinhas do mesmo evento (a lista já chega ordenada). Sem evento, key null.
export function groupByEvent(items) {
  const groups = [];
  for (const it of items) {
    const key = eventKey(it);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(it);
    else
      groups.push({
        key,
        eventName: it.eventName,
        eventNameEn: it.eventNameEn,
        eventDate: it.eventDate,
        items: [it],
      });
  }
  return groups;
}

// Data local: em UTC cairia no dia anterior no Brasil.
export function formatEventDate(dateStr, lang = "pt") {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}
