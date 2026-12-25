const { Readable } = require("stream");

// Bucket do hosting: API HTTP com Bearer, não S3. É privado, tudo sai pela API
// (routes/files.js e covers.js). Capas no prefixo "covers/", mídia na raiz.
const base = (process.env.BUCKET_URL || "").replace(/\/+$/, "");
const bucket = process.env.BUCKET_NAME;
const token = process.env.BUCKET_TOKEN;
if (!base || !bucket || !token) throw new Error("BUCKET_URL, BUCKET_NAME e BUCKET_TOKEN são obrigatórios");

const q = (key) => `id=${encodeURIComponent(bucket)}&key=${encodeURIComponent(key)}`;

function call(path, init = {}) {
  return fetch(`${base}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "X-Requested-With": "hosting", ...init.headers },
  });
}

// `body`: Buffer ou stream. Com stream, `size` é obrigatório: o bucket recusa envio sem Content-Length.
async function uploadObject(key, body, contentType, size = body.length) {
  const res = await call(`/api/bucket/upload?${q(key)}`, {
    method: "POST",
    headers: { "Content-Type": contentType, "Content-Length": String(size) },
    body: Buffer.isBuffer(body) ? body : Readable.toWeb(body),
    duplex: "half",
  });
  if (!res.ok) throw new Error(`bucket: envio falhou (${res.status})`);
}

// null quando o objeto não existe. `range` é repassado e responde 206 com Content-Range.
async function get(key, range, method = "GET") {
  const res = await call(`/api/bucket/file?${q(key)}`, { method, headers: range ? { Range: range } : {} });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`bucket: leitura falhou (${res.status})`);
  const len = res.headers.get("content-length");
  return {
    res,
    contentType: res.headers.get("content-type"),
    contentLength: len == null ? undefined : Number(len),
    contentRange: res.headers.get("content-range") || undefined,
  };
}

// Stream para a resposta. Destruir o stream cancela a leitura no bucket.
async function streamObject(key, range) {
  const obj = await get(key, range);
  if (!obj) return null;
  const { res, ...meta } = obj;
  return { ...meta, stream: Readable.fromWeb(res.body) };
}

async function headObject(key) {
  const obj = await get(key, undefined, "HEAD");
  if (!obj) return null;
  const { res, ...meta } = obj;
  return meta;
}

// Apagar o que não existe (404) conta como feito.
async function deleteObjects(keys) {
  for (const key of keys.filter(Boolean)) {
    const res = await call("/api/bucket/rm", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id: bucket, key }).toString(),
    });
    if (!res.ok && res.status !== 404) throw new Error(`bucket: remoção falhou (${res.status})`);
  }
}

// URL e cabeçalhos no formato do `-headers` do ffmpeg (lib/poster).
const objectUrl = (key) => `${base}/api/bucket/file?${q(key)}`;
const httpHeaders = `Authorization: Bearer ${token}\r\nX-Requested-With: hosting\r\n`;

module.exports = { uploadObject, streamObject, deleteObjects, headObject, objectUrl, httpHeaders };
