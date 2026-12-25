const { spawn } = require("child_process");
const dns = require("dns");
const ffmpegPath = require("ffmpeg-static");
const sharp = require("sharp");
const { objectUrl, httpHeaders } = require("./storage");

// Extrai um frame como JPEG. O ffmpeg lê do bucket por Range, sem baixar o vídeo inteiro.
// O ffmpeg-static quebra (SIGSEGV) ao resolver nomes: o Node resolve e passa o IP.
async function grabFrame(key, atSeconds) {
  const url = new URL(objectUrl(key));
  url.hostname = (await dns.promises.lookup(url.hostname, { family: 4 })).address;
  return new Promise((resolve, reject) => {
    const ff = spawn(ffmpegPath, [
      "-headers", httpHeaders,
      "-ss", String(atSeconds),
      "-i", url.href,
      "-frames:v", "1",
      "-f", "image2",
      "-vcodec", "mjpeg",
      "pipe:1",
    ]);
    const chunks = [];
    ff.stdout.on("data", (c) => chunks.push(c));
    ff.stderr.resume(); // sem ler, o pipe enche e trava
    ff.on("error", reject);
    ff.on("close", (code, signal) => {
      const out = Buffer.concat(chunks);
      if (out.length) resolve(out);
      else reject(new Error(`ffmpeg saiu com ${signal || `código ${code}`} sem gerar frame`));
    });
  });
}

function compressPoster(buffer) {
  return sharp(buffer).resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
}

async function extractFrameAt(key, atSeconds) {
  return compressPoster(await grabFrame(key, Math.max(0, atSeconds)));
}

async function extractPoster(key) {
  // 1s evita o primeiro frame, às vezes preto; clipe curto usa o frame inicial.
  const frame = await grabFrame(key, 1).catch(() => grabFrame(key, 0));
  return compressPoster(frame);
}

module.exports = { extractPoster, extractFrameAt, compressPoster };
