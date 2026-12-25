import assert from "node:assert";
import { months, duration, sortExperience } from "./experience.js";

assert.equal(months("2026-08", "", new Date(2026, 11, 25)), 5);
assert.equal(months("2025-02", "2025-12"), 11);
assert.equal(duration(14, "pt"), "1 ano e 2 meses");
assert.equal(duration(1, "en"), "1 mo");
assert.deepEqual(sortExperience([{ start: "2025-02", end: "2025-12" }, { start: "2026-05" }, { start: "2026-08" }]).map((x) => x.start), ["2026-08", "2026-05", "2025-02"]);
console.log("ok");
