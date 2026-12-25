const crypto = require("crypto");
const express = require("express");
const multer = require("multer");
const { rateLimit } = require("express-rate-limit");
const sharp = require("sharp");
const requireAuth = require("../middleware/requireAuth");
const { uploadObject, streamObject } = require("../lib/storage");
const { ensureRoom, addUsage } = require("../lib/storageCap");
const asyncRoute = require("../middleware/asyncRoute");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });
// skip: o Next, pela rede interna, não conta no limite (ver files.js).
const publicReadLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.headers["x-forwarded-for"],
});

const prefix = "covers/";

router.post("/", requireAuth, upload.single("file"), asyncRoute(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Nenhuma imagem enviada" });
  if (!req.file.mimetype.startsWith("image/"))
    return res.status(400).json({ error: "Envie uma imagem" });

  // 1600px cobre o card mais largo do site.
  const webp = await sharp(req.file.buffer)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  // Medidas do webp final, já redimensionado e rotacionado.
  const { width, height } = await sharp(webp).metadata();

  try {
    await ensureRoom(webp.length);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }

  const key = `${crypto.randomUUID()}.webp`;
  await uploadObject(prefix + key, webp, "image/webp");
  await addUsage(webp.length);

  // Caminho no domínio do site, nunca a URL do bucket.
  res.status(201).json({ url: `/api/covers/${key}`, width, height });
}));

// Público: capas da home. Com limite de taxa, por não exigir login.
router.get("/:key", publicReadLimit, asyncRoute(async (req, res) => {
  const obj = await streamObject(prefix + req.params.key);
  if (!obj) return res.status(404).json({ error: "Imagem não encontrada" });
  res.set("Content-Type", obj.contentType || "image/webp");
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  if (obj.contentLength != null) res.set("Content-Length", obj.contentLength);
  obj.stream.pipe(res);
}));

module.exports = router;
