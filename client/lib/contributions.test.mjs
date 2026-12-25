// node lib/contributions.test.mjs [html salvo de github.com/users/<nome>/contributions]
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { parseContributions } from "./contributions.js";

const day = (i) => new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10);
const td = (i, l) => `<td tabindex="0" data-date="${day(i)}" id="c-${i}" data-level="${l}" role="gridcell"></td>`;
const tip = (i, t) => `<tool-tip id="t${i}" for="c-${i}" popover="manual">${t} on x.</tool-tip>`;
// O HTML vem por dia da semana, não por data: a ordem tem que sair certa.
const ids = Array.from({ length: 364 }, (_, i) => i).sort((a, b) => (a % 7) - (b % 7) || a - b);
const r = parseContributions(ids.map((i) => td(i, i === 9 ? 4 : 0) + tip(i, i === 9 ? "1,234 contributions" : i === 10 ? "1 contribution" : "No contributions")).join("\n"));
assert.equal(r.start, "2026-01-04");
assert.equal(r.counts[9], 1234);
assert.equal(r.counts[10], 1);
assert.equal(r.levels[9], "4");
assert.equal(r.counts.reduce((a, b) => a + b), 1235);
assert.equal(parseContributions("<html>mudou</html>"), null);

if (process.argv[2]) {
  const html = readFileSync(process.argv[2], "utf8");
  const total = Number(/([\d,]+)\s+contributions\s+in the last year/.exec(html)[1].replace(/,/g, ""));
  const real = parseContributions(html);
  assert.equal(real.counts.reduce((a, b) => a + b), total);
  console.log("real:", total, "em", real.counts.length, "dias desde", real.start);
}
console.log("ok");
