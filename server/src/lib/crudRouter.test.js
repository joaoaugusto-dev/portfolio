const { test, after } = require("node:test");
const assert = require("node:assert");

process.env.DATABASE_URL ||= "postgres://x:x@127.0.0.1:1/x";
process.env.JWT_SECRET ||= "x".repeat(48);

const express = require("express");
const crudRouter = require("./crudRouter");
const { sign } = require("./auth");

const item = { id: 1, toJSON: () => ({ id: 1, name: "a" }), update: async () => {}, destroy: async () => {} };
const Model = {
  findAll: async () => {
    throw new Error("banco fora");
  },
  findByPk: async (id) => (id === "1" ? item : null),
  create: async (body) => body,
};
const deleted = [];

const app = express();
app.use(express.json());
app.use(
  "/x",
  crudRouter(Model, { clean: (body) => ({ ...body, limpo: true }), onDeleted: (gone) => deleted.push(gone.id) }),
);
app.use((err, req, res, next) => res.status(500).json({ error: err.message }));
const server = app.listen(0);
after(() => server.close());

const call = (path, method = "GET", { auth = true, body } = {}) =>
  fetch(`http://127.0.0.1:${server.address().port}/x${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(auth && { Authorization: `Bearer ${sign({ id: 1 })}` }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(3000),
  });

test("falha do banco responde 500 em vez de deixar a requisição pendurada", async () => {
  assert.equal((await call("/")).status, 500);
});

test("escrita exige login", async () => {
  for (const [path, method] of [["/", "POST"], ["/reorder", "PUT"], ["/1", "PUT"], ["/1", "DELETE"]])
    assert.equal((await call(path, method, { auth: false })).status, 401, `${method} ${path}`);
});

test("reorder não é lido como id, clean roda e item ausente é 404", async () => {
  assert.equal((await call("/reorder", "PUT", { body: {} })).status, 400);
  assert.deepEqual(await (await call("/", "POST", { body: { a: 1 } })).json(), { a: 1, limpo: true });
  assert.equal((await call("/9", "DELETE")).status, 404);
  assert.equal((await call("/1", "DELETE")).status, 204);
  assert.deepEqual(deleted, [1]);
});
