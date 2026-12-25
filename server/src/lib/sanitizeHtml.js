// Lista fechada de tags do editor do painel, aplicada na gravação: vale também para quem
// chama a API direto. Cópia de client/lib/sanitizeHtml.js: mudou aqui, mude lá.
const ALLOWED = new Set(["strong", "b", "em", "i", "br", "a"]);

// <a> é a única tag com atributo: href http(s), reescrito com target e rel fixos.
function openLink(token) {
  const h = /\bhref\s*=\s*"(https?:\/\/[^"\s<>]*)"/i.exec(token);
  if (!h) return "<a>";
  const url = h[1].replace(/&(?!amp;)/g, "&amp;").replace(/'/g, "&#39;");
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">`;
}

const ALREADY_ENTITY = /&(?:amp|lt|gt|quot|#39|#x27|nbsp);/;

function sanitizeHtml(html) {
  if (!html) return "";
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>|[^<]+|</g;
  let out = "";
  let m;
  while ((m = re.exec(html))) {
    const token = m[0];
    if (token === "<") {
      out += "&lt;";
    } else if (m[1] === undefined) {
      out += token.replace(/&/g, (amp, i) => (ALREADY_ENTITY.test(token.slice(i)) ? amp : "&amp;"));
    } else {
      const name = m[1].toLowerCase();
      if (!ALLOWED.has(name)) continue;
      if (name === "br") out += "<br>";
      else if (name === "a" && !token.startsWith("</")) out += openLink(token);
      else out += token.startsWith("</") ? `</${name}>` : `<${name}>`;
    }
  }
  return out;
}

module.exports = sanitizeHtml;
