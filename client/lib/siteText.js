// texts: { chave: { pt, en } } do banco. Chave ausente cai no texto padrão do componente.
export function tx(texts, key, fallbackPt, fallbackEn = fallbackPt) {
  const t = texts?.[key];
  return { pt: t?.pt ?? fallbackPt, en: t?.en ?? fallbackEn };
}
