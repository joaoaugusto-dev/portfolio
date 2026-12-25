// node lib/projectText.test.mjs [home.json] — com o arquivo, confere que nenhum texto real se perde.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blocks, excerpt } from "./projectText.js";

const b = blocks("🔧 <strong>Objetivo:</strong> A<br>a.<br><br>🛠️ <strong>Tecnologias:</strong> React, Node.");
assert.deepEqual(b, [{ icon: "🔧", label: "Objetivo", html: "A<br>a." }, { icon: "🛠️", label: "Tecnologias", html: "React, Node." }]);
assert.equal(blocks("Texto solto.<br><br><strong>Extra:</strong> x"), null);
assert.equal(excerpt("Texto solto."), "Texto solto.");
assert.equal(blocks(""), null);

if (process.argv[2]) {
  const plain = (s) => s.replace(/<[^>]+>/g, " ").replace(/[:\s]+/g, "");
  for (const p of JSON.parse(readFileSync(process.argv[2])).projects) {
    const r = blocks(p.description);
    if (r) assert.equal(plain(r.map((x) => `${x.icon} ${x.label} ${x.html}`).join(" ")), plain(p.description), p.title);
    console.log(r ? r.map((x) => x.label).join(" | ") : "HTML INTEIRO", "<-", p.title);
  }
}
console.log("ok");
