// node lib/sky/astro.test.mjs — confere a conta do céu contra fatos conhecidos.
import assert from "node:assert/strict";
import { siderealDeg, altAz, sunAlt, sunriseAz, moon, camera, AZ0 } from "./astro.js";

const t = Date.parse("2026-12-25T03:00:00Z"); // meia-noite em São João da Boa Vista
const at = (ra, dec, ms) => altAz(ra, dec, siderealDeg(ms));
const sirius = at(101.287, -16.716, t);
assert(sirius.alt > 72 && sirius.alt < 86, `Sirius alto à meia-noite do Natal: ${sirius.alt}`);
assert(at(95.988, -52.696, t).alt > 50, "Canopus visível");
assert(at(37.95, 89.26, t).alt < 0, "Polar nunca aparece do sul");
// Quem ainda vai culminar está a leste.
const leao = at(152.093, 11.967, t);
assert(leao.alt > 0 && leao.az > 30 && leao.az < 120, `Regulus subindo a leste: ${JSON.stringify(leao)}`);
assert(sunAlt(t) < -30, "noite");
assert(sunAlt(Date.parse("2026-12-25T15:10:00Z")) > 80, "sol quase a pino ao meio-dia de dezembro");
const nascer = [...Array(1440).keys()].map((m) => Date.parse("2026-12-24T03:00Z") + m * 6e4).find((ms) => sunAlt(ms) > -0.8);
assert(new Date(nascer).toISOString().slice(11, 13) === "08", `nascer perto das 5h: ${new Date(nascer).toISOString()}`);
assert(Math.abs(sunriseAz(t) - 115) < 1, `sol nasce a sudeste em dezembro: ${sunriseAz(t)}`);
assert(Math.abs(sunriseAz(Date.parse("2026-06-21T12:00Z")) - 65) < 1, "e a nordeste em junho");
assert(moon(Date.parse("2026-12-24T01:28Z")).lit > 0.97, "Lua cheia de 24/12/2026");
assert.equal(moon(Date.parse("2026-12-17T12:00Z")).side, -1);
// Sem espelhar: olhando pro leste, o norte (azimute menor) fica à esquerda.
const p = camera(1440, 900);
assert(p(10, AZ0 - 20)[0] < 720 && p(10, AZ0 + 20)[0] > 720);
assert.equal(Math.round(p(0, AZ0)[1]), 900);
console.log("céu ok", { sirius, leao, nascer: new Date(nascer).toISOString() });
