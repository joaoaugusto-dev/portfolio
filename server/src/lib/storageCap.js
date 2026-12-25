const StorageUsage = require("../models/StorageUsage");

// O bucket divide o disco com os outros apps do servidor. STORAGE_CAP_GB muda o teto.
const CAP_BYTES = Number(process.env.STORAGE_CAP_GB || 2) * 1000 * 1000 * 1000;

async function getRow() {
  const [row] = await StorageUsage.findOrCreate({ where: { id: 1 }, defaults: { bytesUsed: 0 } });
  return row;
}

async function currentUsage() {
  return Number((await getRow()).bytesUsed);
}

// Chamar antes de liberar o envio. Lança 507 (Insufficient Storage).
async function ensureRoom(extraBytes) {
  const used = await currentUsage();
  if (used + extraBytes > CAP_BYTES) {
    const err = new Error(
      `Limite de armazenamento (${(CAP_BYTES / 1e9).toFixed(1)}GB) seria ultrapassado. Apague arquivos antigos antes de enviar mais.`
    );
    err.status = 507;
    throw err;
  }
}

async function addUsage(bytes) {
  if (bytes > 0) await (await getRow()).increment("bytesUsed", { by: bytes });
}

// Nunca negativo: melhor superestimar o uso.
async function removeUsage(bytes) {
  if (bytes <= 0) return;
  const row = await getRow();
  await row.decrement("bytesUsed", { by: Math.min(bytes, Number(row.bytesUsed)) });
}

module.exports = { CAP_BYTES, currentUsage, ensureRoom, addUsage, removeUsage };
