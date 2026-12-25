require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { ValidationError } = require("sequelize");
const sequelize = require("./db");
const seed = require("./seed");

const app = express();

// Um salto só: o túnel da Cloudflare põe o X-Forwarded-For, base do limite por IP.
app.set("trust proxy", 1);

// Rejeição fora de uma requisição: registra em vez de derrubar o processo.
process.on("unhandledRejection", (err) => console.error("unhandledRejection:", err));

const origins = (process.env.CORS_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);

// ponytail: qualquer porta de localhost passa, porque o `next dev` troca de porta sozinho.
const isLocal = (o) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);

// Sem CORS_ORIGIN, só localhost passa.
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || isLocal(origin) || origins.includes(origin)),
  }),
);
app.use(express.json());
// Sem Cache-Control, a Cloudflare guardaria até erro por 4h. Arquivos e capas sobrescrevem.
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/health", (req, res) => res.json({ ok: true }));
const routes = {
  auth: "auth",
  projects: "projects",
  files: "files",
  covers: "covers",
  courses: "courses",
  news: "news",
  journey: "journey",
  experience: "experience",
  gallery: "gallery",
  "social-links": "socialLinks",
  skills: "skills",
  "site-texts": "siteTexts",
  "home-sections": "homeSections",
  home: "home",
  translate: "translate",
};
for (const [path, file] of Object.entries(routes)) app.use(`/api/${path}`, require(`./routes/${file}`));

// Todo erro de rota chega aqui (asyncRoute). Dado inválido é 400, o resto é 500.
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  const status = err.status || (err instanceof ValidationError ? 400 : 500);
  res.status(status).json({ error: err.message || "Erro interno" });
});

const port = process.env.PORT || 4000;

sequelize
  .sync()
  // ponytail: sem migrations. sync() não altera tabela existente, então é uma linha por coluna nova.
  .then(() => sequelize.query('ALTER TABLE "JourneyItems" ADD COLUMN IF NOT EXISTS "pdfUrl" VARCHAR(255)'))
  .then(() => sequelize.query('ALTER TABLE "JourneyItems" ADD COLUMN IF NOT EXISTS "parentId" INTEGER'))
  .then(seed)
  .then(() => {
    app.listen(port, () => console.log(`API listening on :${port}`));
  });
