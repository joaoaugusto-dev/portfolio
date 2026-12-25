const fs = require("fs");
const os = require("os");
const path = require("path");
const { pipeline } = require("stream/promises");
const express = require("express");
const multer = require("multer");
const { rateLimit } = require("express-rate-limit");
const { Op } = require("sequelize");
const Media = require("../models/Media");
const requireAuth = require("../middleware/requireAuth");
const { extractPoster, extractFrameAt, compressPoster } = require("../lib/poster");
const { uploadObject, streamObject, deleteObjects, headObject } = require("../lib/storage");
const { ensureRoom, addUsage, removeUsage, currentUsage, CAP_BYTES } = require("../lib/storageCap");
const asyncRoute = require("../middleware/asyncRoute");

const router = express.Router();
// Só a miniatura passa pelo multer; o arquivo vai em stream para o bucket.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// Leituras são públicas, então têm limite de taxa. Sem X-Forwarded-For é o Next pela rede
// interna, que serve todos os visitantes e não conta.
const publicReadLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.headers["x-forwarded-for"],
});

function kindOf(mimetype) {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype.startsWith("video/")) return "video";
  if (mimetype === "application/pdf") return "pdf";
  return "other";
}

// No banco e no bucket o nome é "slug.ext"; o link público só mostra o slug.
function stripExt(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

const posterKey = (name) => `${name}.poster.jpg`;

// O link do bucket nunca sai daqui: só a página (/midia/<slug>) e o arquivo (/midia/<slug>/arquivo).
const pagePath = (name) => `/midia/${encodeURIComponent(stripExt(name))}`;
const rawPath = (name) => `${pagePath(name)}/arquivo`;

// "Sidera Predict.WEBP" -> "sidera-predict.webp"
function slugify(name) {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  const slug =
    base
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "arquivo";
  return ext ? `${slug}.${ext}` : slug;
}

// Resolve o nome completo a partir do slug.
function findBySlug(slug) {
  return Media.findOne({ where: { [Op.or]: [{ name: slug }, { name: { [Op.like]: `${slug}.%` } }] } });
}

const present = (m) => {
  const v = new Date(m.updatedAt).getTime();
  return {
    name: m.name,
    title: m.title,
    description: m.description,
    kind: m.kind,
    mimetype: m.mimetype,
    size: m.size,
    createdAt: m.createdAt,
    // ?v= troca a chave de cache do CDN quando o arquivo ou a miniatura muda.
    url: `${rawPath(m.name)}?v=${v}`,
    pageUrl: pagePath(m.name),
    posterUrl: m.kind === "video" ? `${rawPath(m.name)}/poster?v=${v}` : undefined,
  };
};

router.get("/", requireAuth, asyncRoute(async (req, res) => {
  const files = await Media.findAll({ order: [["createdAt", "DESC"]] });
  res.json(files.map(present));
}));

// Uso atual do bucket e o teto.
router.get("/usage", requireAuth, asyncRoute(async (req, res) => {
  res.json({ bytesUsed: await currentUsage(), capBytes: CAP_BYTES });
}));

// Público: alimenta a página /midia/<slug> do site.
router.get("/meta/:name", publicReadLimit, asyncRoute(async (req, res) => {
  const media = await findBySlug(req.params.name);
  if (!media) return res.status(404).json({ error: "Arquivo não encontrado" });
  res.json(present(media));
}));

// SVG e HTML rodam script no navegador: saem como download.
const executableInBrowser = /^(text\/html|application\/xhtml\+xml|image\/svg\+xml|(text|application)\/javascript)/i;

// Público: usado por <img> e <video>. Repassa o Range, sem o qual o vídeo baixa inteiro a cada salto.
router.get("/raw/:name", publicReadLimit, asyncRoute(async (req, res) => {
  const media = await findBySlug(req.params.name);
  if (!media) return res.status(404).json({ error: "Arquivo não encontrado" });

  const range = req.headers.range;
  const obj = await streamObject(media.name, range);
  if (!obj) return res.status(404).json({ error: "Arquivo não encontrado" });

  // O bucket deduz o tipo pela extensão; o do banco é mais confiável.
  const type = media.mimetype || obj.contentType || "application/octet-stream";
  res.set("Content-Type", type);
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Accept-Ranges", "bytes");
  if (obj.contentLength != null) res.set("Content-Length", obj.contentLength);
  if (executableInBrowser.test(type)) res.set("Content-Disposition", "attachment");
  // Com Range, sem cache: o CDN guarda por URL e devolveria um trecho no lugar de outro.
  res.set("Cache-Control", range ? "private, no-store" : "public, max-age=31536000, immutable");
  if (range && obj.contentRange) {
    res.status(206);
    res.set("Content-Range", obj.contentRange);
  }
  // Cliente cancelou: corta também a leitura no bucket.
  req.on("close", () => obj.stream.destroy());
  obj.stream.pipe(res);
}));

// Miniatura do vídeo: og:image do link e poster do <video>.
router.get("/raw/:name/poster", publicReadLimit, asyncRoute(async (req, res) => {
  const media = await findBySlug(req.params.name);
  if (!media || media.kind !== "video") return res.status(404).json({ error: "Sem miniatura" });

  const obj = await streamObject(posterKey(media.name));
  if (!obj) return res.status(404).json({ error: "Sem miniatura" });

  res.set("Content-Type", "image/jpeg");
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  if (obj.contentLength != null) res.set("Content-Length", obj.contentLength);
  obj.stream.pipe(res);
}));

// 1) Reserva o nome e confere o teto. Devolve o caminho do PUT; ainda não cria o registro.
router.post("/presign", requireAuth, asyncRoute(async (req, res) => {
  const { filename, mimetype, size, name: customName } = req.body;
  if (!filename || !mimetype || !size) {
    return res.status(400).json({ error: "filename, mimetype e size são obrigatórios" });
  }

  const ext = filename.split(".").pop();
  const name = slugify(customName ? `${customName}.${ext}` : filename);

  if (await Media.findOne({ where: { name } }))
    return res.status(409).json({ error: `Já existe um arquivo chamado "${name}"` });

  try {
    await ensureRoom(Number(size));
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }

  res.json({ name, uploadUrl: `/api/files/upload/${encodeURIComponent(name)}` });
}));

// 2) Os bytes, em pedaços com "Content-Range: bytes início-fim/total" (a Cloudflare recusa corpo
// acima de 100MB). Juntam-se num temporário e, no último, seguem em stream para o bucket.
// Arquivo de um pedaço só vai direto. Reenviar um pedaço regrava do início dele; se o servidor
// tem menos do que o pedaço supõe, responde 409 { received } e o painel continua dali.
const PARTS = path.join(os.tmpdir(), "uploads");
fs.mkdirSync(PARTS, { recursive: true });

// "bytes 0-52428799/314572800" -> { start, end, total }
function parseContentRange(header) {
  const m = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(header || "");
  if (!m) return null;
  const [start, end, total] = m.slice(1).map(Number);
  return end >= start && end < total ? { start, end, total } : null;
}

const sizeOf = (file) => fs.promises.stat(file).then((st) => st.size, () => 0);

// Limpa temporários de envios abandonados há mais de 1 dia.
async function sweepStaleParts() {
  for (const f of await fs.promises.readdir(PARTS)) {
    const st = await fs.promises.stat(path.join(PARTS, f)).catch(() => null);
    if (st && Date.now() - st.mtimeMs > 24 * 3600 * 1000) await fs.promises.unlink(path.join(PARTS, f)).catch(() => {});
  }
}

router.put("/upload/:name", requireAuth, asyncRoute(async (req, res) => {
  const { name } = req.params;
  // Só nomes que /presign poderia ter gerado: barra "covers/..." e "x.poster.jpg".
  if (name !== slugify(name)) return res.status(400).json({ error: "Nome inválido" });
  if (await Media.findOne({ where: { name } }))
    return res.status(409).json({ error: `Já existe um arquivo chamado "${name}"` });

  const length = Number(req.headers["content-length"]);
  if (!length) return res.status(411).json({ error: "Content-Length obrigatório" });
  const type = req.headers["content-type"] || "application/octet-stream";
  // Sem Content-Range = o arquivo inteiro numa requisição só.
  const r = req.headers["content-range"]
    ? parseContentRange(req.headers["content-range"])
    : { start: 0, end: length - 1, total: length };
  if (!r || length !== r.end - r.start + 1) return res.status(400).json({ error: "Content-Range inválido" });

  if (r.start === 0) {
    try {
      await ensureRoom(r.total);
    } catch (err) {
      return res.status(err.status || 500).json({ error: err.message });
    }
  }

  if (r.start === 0 && r.end + 1 === r.total) {
    await uploadObject(name, req, type, r.total);
    return res.status(204).end();
  }

  const part = path.join(PARTS, name);
  if (r.start === 0) sweepStaleParts().catch(() => {});
  const have = r.start === 0 ? 0 : await sizeOf(part);
  if (have < r.start) {
    // Reenvio do último pedaço com o arquivo já no bucket: está feito.
    // ponytail: confere só o tamanho; um objeto antigo com mesmo nome e tamanho passaria.
    if (have === 0 && (await headObject(name))?.contentLength === r.total) return res.status(204).end();
    return res.status(409).json({ received: have });
  }
  await fs.promises.truncate(part, r.start).catch((err) => {
    if (err.code !== "ENOENT") throw err;
  });
  await pipeline(req, fs.createWriteStream(part, { flags: "a" }));
  if ((await sizeOf(part)) !== r.end + 1) {
    await fs.promises.truncate(part, r.start);
    return res.status(400).json({ error: "Pedaço chegou incompleto — envie de novo" });
  }

  if (r.end + 1 < r.total) return res.status(202).json({ received: r.end + 1 });

  // Último pedaço: o arquivo inteiro vai para o bucket.
  await uploadObject(name, fs.createReadStream(part), type, r.total);
  await fs.promises.unlink(part);
  res.status(204).end();
}));

// 3) Confirma que o objeto existe e cria o registro. A miniatura sai em segundo plano:
// falha nela não desfaz o envio.
router.post("/complete", requireAuth, asyncRoute(async (req, res) => {
  const { name, title, description } = req.body;
  if (!name) return res.status(400).json({ error: "name é obrigatório" });

  const head = await headObject(name);
  if (!head) return res.status(404).json({ error: "Upload não encontrado — tente enviar de novo" });

  if (await Media.findOne({ where: { name } }))
    return res.status(409).json({ error: `Já existe um arquivo chamado "${name}"` });

  const mimetype = head.contentType || "application/octet-stream";
  const kind = kindOf(mimetype);
  const size = head.contentLength || 0;

  const media = await Media.create({
    name,
    title: title || name,
    description: description || "",
    kind,
    mimetype,
    size,
  });
  await addUsage(size);

  res.status(201).json(present(media));

  if (kind === "video") generatePosterInBackground(name);
}));

async function generatePosterInBackground(name) {
  try {
    const poster = await extractPoster(name);
    await uploadObject(posterKey(name), poster, "image/jpeg");
    await addUsage(poster.length);
    // updatedAt muda o ?v= da URL: sem isto a miniatura nova não aparece.
    await Media.update({ updatedAt: new Date() }, { where: { name } });
  } catch (err) {
    console.error(`Falha ao gerar poster para "${name}":`, err.message);
  }
}

// Miniatura escolhida no painel: uma imagem ou, em `atSeconds`, um instante do vídeo.
router.post("/:name/poster", requireAuth, upload.single("file"), asyncRoute(async (req, res) => {
  const media = await Media.findOne({ where: { name: req.params.name } });
  if (!media) return res.status(404).json({ error: "Arquivo não encontrado" });
  if (media.kind !== "video") return res.status(400).json({ error: "Só vídeos têm miniatura" });

  try {
    let poster;
    if (req.file) {
      poster = await compressPoster(req.file.buffer);
    } else if (req.body.atSeconds) {
      poster = await extractFrameAt(media.name, Number(req.body.atSeconds));
    } else {
      return res.status(400).json({ error: "Envie uma imagem ou um instante do vídeo" });
    }

    await ensureRoom(poster.length);
    // Desconta a miniatura anterior do contador de uso.
    const previous = await headObject(posterKey(media.name));
    if (previous) await removeUsage(previous.contentLength || 0);

    await uploadObject(posterKey(media.name), poster, "image/jpeg");
    await addUsage(poster.length);

    // Força updatedAt: sem mudança real o Sequelize pula o update e o ?v= não muda.
    await media.update({ updatedAt: new Date() });
    res.json(present(media));
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Falha ao gerar a miniatura" });
  }
}));

// Edita título e descrição. Trocar o arquivo é excluir e subir de novo.
router.put("/:name", requireAuth, asyncRoute(async (req, res) => {
  const media = await Media.findOne({ where: { name: req.params.name } });
  if (!media) return res.status(404).json({ error: "Arquivo não encontrado" });
  await media.update({ title: req.body.title, description: req.body.description });
  res.json(present(media));
}));

router.delete("/:name", requireAuth, asyncRoute(async (req, res) => {
  const media = await Media.findOne({ where: { name: req.params.name } });
  if (!media) return res.status(404).json({ error: "Arquivo não encontrado" });

  const posterObj = media.kind === "video" ? await headObject(posterKey(media.name)) : null;
  await deleteObjects([media.name, posterKey(media.name)]);
  await removeUsage(media.size || 0);
  if (posterObj) await removeUsage(posterObj.contentLength || 0);

  await media.destroy();
  res.status(204).end();
}));

module.exports = router;
