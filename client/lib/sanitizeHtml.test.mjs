// node lib/sanitizeHtml.test.mjs — confere as duas cópias (site e API).
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const src = readFileSync(new URL("./sanitizeHtml.js", import.meta.url), "utf8");
const { default: site } = await import(`data:text/javascript,${encodeURIComponent(src)}`);
const api = createRequire(import.meta.url)("../../server/src/lib/sanitizeHtml.js");

for (const f of [site, api]) {
  const ok = '<a href="https://github.com/x/y?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">x</a>';
  assert.equal(f('<a href="https://github.com/x/y?a=1&b=2" onclick="z()">x</a>'), ok);
  assert.equal(f(f(ok)), ok); // salvar de novo não muda nada
  assert.equal(f('<a href="javascript:alert(1)">x</a>'), "<a>x</a>");
  assert.equal(f('<a href="https://a.b/\'><img src=x onerror=1>">x</a>').includes("<img"), false);
  assert.equal(f("<strong style='x'>a</strong><br/><script>b</script>"), "<strong>a</strong><br>b");
}
console.log("ok");
