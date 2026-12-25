// A descrição do projeto é um HTML livre do painel, mas o João escreve em blocos:
// "🔧 <strong>Objetivo:</strong> texto<br><br>📋 <strong>Descrição:</strong> ...".
// Aqui ela vira [{ icon, label, html }]. Se UM trecho fugir do padrão, devolve null
// e a tela mostra o HTML inteiro como veio: texto do painel nunca some.
const SPLIT = /(?:\s*<br\s*\/?>\s*){2,}|<\/(?:p|div)>\s*<(?:p|div)>/i;
const BLOCK = /^\s*(?:<(?:p|div)>)?\s*([^<\w]{0,12}?)\s*<(strong|b)>\s*([^<]{2,40}?)\s*:?\s*<\/\2>\s*:?\s*([\s\S]*?)(?:<\/(?:p|div)>)?\s*$/i;

export function blocks(html = "") {
  const out = [];
  for (const part of html.split(SPLIT)) {
    if (!part.replace(/<br\s*\/?>|&nbsp;|\s/gi, "")) continue;
    const m = part.match(BLOCK);
    if (!m || !m[4].trim()) return null;
    out.push({ icon: m[1].trim(), label: m[3], html: m[4].trim() });
  }
  return out.length > 1 ? out : null;
}

// Trecho curto pros cards: o objetivo (ou desafio) sem o rótulo; na falta, o primeiro bloco.
export function excerpt(html = "") {
  const b = blocks(html);
  return b ? (b.find((x) => /objetivo|desafio|goal|challenge/i.test(x.label)) ?? b[0]).html : html;
}
