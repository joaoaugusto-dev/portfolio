import { parseContributions } from "@/lib/contributions";
// NEXT_PUBLIC_API_URL  entra no bundle no build: trocar exige novo deploy. Sempre HTTPS
//                      em produção, senão o navegador bloqueia o painel (mixed content).
// API_INTERNAL_URL     só no servidor, em runtime: rede interna, sem passar pela Cloudflare.
//                      Sem X-Forwarded-For, a API não conta o Next no limite de taxa.
const RAW_PRIMARY =
  (typeof window === "undefined" && process.env.API_INTERNAL_URL) || process.env.NEXT_PUBLIC_API_URL;

// Falha no build em vez de publicar um site que chama "undefined/api/...".
if (!RAW_PRIMARY) {
  throw new Error(
    "NEXT_PUBLIC_API_URL não definida. Defina a URL da API (dev: http://localhost:4000).",
  );
}

// Barra no fim viraria "https://host//api/projects".
const trim = (u) => u.replace(/\/+$/, "");

const API_URL = trim(RAW_PRIMARY);

// Repassa um GET binário (capas e mídia) em streaming, mantendo os links no domínio do site.
// Cabeçalhos por lista fechada: content-disposition e nosniff impedem que SVG/HTML enviados
// rodem script aqui, e sem `range` o <video> recomeça a cada salto.
const PASS = ["content-type", "content-length", "content-range", "accept-ranges", "cache-control", "content-disposition", "x-content-type-options"];

export async function proxyBinary(path, range) {
  const res = await fetch(`${API_URL}${path}`, range ? { headers: { range } } : undefined);
  const headers = {};
  for (const h of PASS) if (res.headers.has(h)) headers[h] = res.headers.get(h);
  return new Response(res.body, { status: res.status, headers });
}

// Sem timeout: a rede interna responde ou recusa na hora, e a Cloudflare devolve 5xx rápido.
async function getJSON(path, opts) {
  const res = await fetch(`${API_URL}${path}`, opts);
  if (!res.ok) throw new Error(`${path} respondeu ${res.status}`);
  return res.json();
}

// `no-store` tornaria a home dinâmica e desligaria o ISR. A tag "home" é o que
// lib/actions.js usa para expirar estes fetch quando o painel salva.
const CACHED = { next: { revalidate: 60, tags: ["home"] } };

// O painel edita o que lê: sempre direto do banco.
export const FRESH = { cache: "no-store" };

export async function getMedia(name) {
  return getJSON(`/api/files/meta/${encodeURIComponent(name)}`, { cache: "no-store" });
}

// Todas as listas da home numa requisição (server/src/routes/home.js).
export async function getHome(opts = CACHED) {
  return getJSON("/api/home", opts);
}

export async function getProjects(opts = CACHED) {
  return getJSON("/api/projects", opts);
}

export async function getNews(opts = CACHED) {
  return getJSON("/api/news", opts);
}

export async function getCourses(opts = CACHED) {
  return getJSON("/api/courses", opts);
}

export async function getJourney(opts = CACHED) {
  return getJSON("/api/journey", opts);
}

export async function getExperience(opts = CACHED) {
  return getJSON("/api/experience", opts);
}

export async function getGallery(opts = CACHED) {
  return getJSON("/api/gallery", opts);
}

export async function getSocialLinks(opts = CACHED) {
  return getJSON("/api/social-links", opts);
}

export async function getSkills(opts = CACHED) {
  return getJSON("/api/skills", opts);
}

export async function getSiteTexts(opts = CACHED) {
  return getJSON("/api/site-texts", opts);
}

export async function getHomeSections(opts = CACHED) {
  return getJSON("/api/home-sections", opts);
}

export async function getGithubStats(username = "joaoaugusto-dev") {
  const res = await fetch(`https://api.github.com/users/${username}`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error("Failed to load GitHub stats");
  const data = await res.json();
  return { publicRepos: data.public_repos ?? 0 };
}

// Calendário de contribuições do perfil (o mesmo quadro da página do GitHub).
export async function getGithubCalendar(username = "joaoaugusto-dev") {
  const res = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: { "Accept-Language": "en" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error("Failed to load GitHub contributions");
  const calendar = parseContributions(await res.text());
  return calendar && { ...calendar, user: username };
}

export const TOKEN_KEY = "admin_token";

export async function login(email, password) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Falha no login (${res.status})`);
  return body;
}

async function authedFetch(path, token, options = {}) {
  const init = {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  };

  const res = await fetch(`${API_URL}${path}`, init);

  // Token vencido ou inválido: volta para o login.
  if (res.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    location.reload();
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

// 50MB: metade do teto da Cloudflare por requisição, com folga.
const UPLOAD_CHUNK = 50 * 1024 * 1024;

// Um pedaço do arquivo num PUT. XHR porque fetch não informa o progresso do envio.
// Nunca rejeita: devolve { status, body }, com status 0 para falha de rede.
function putChunk(url, token, type, file, start, end, onProgress) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Content-Type", type);
    xhr.setRequestHeader("Content-Range", `bytes ${start}-${end - 1}/${file.size}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded);
    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      resolve({ status: xhr.status, body });
    };
    xhr.onerror = () => resolve({ status: 0, body: {} });
    xhr.send(file.slice(start, end));
  });
}

export const api = {
  translate: (token, text) =>
    authedFetch("/api/translate", token, { method: "POST", body: JSON.stringify({ text }) }).then((r) => r.text),
  createProject: (token, data) =>
    authedFetch("/api/projects", token, { method: "POST", body: JSON.stringify(data) }),
  updateProject: (token, id, data) =>
    authedFetch(`/api/projects/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteProject: (token, id) =>
    authedFetch(`/api/projects/${id}`, token, { method: "DELETE" }),
  reorderProjects: (token, ids) =>
    authedFetch("/api/projects/reorder", token, { method: "PUT", body: JSON.stringify({ ids }) }),
  createNews: (token, data) =>
    authedFetch("/api/news", token, { method: "POST", body: JSON.stringify(data) }),
  updateNews: (token, id, data) =>
    authedFetch(`/api/news/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteNews: (token, id) =>
    authedFetch(`/api/news/${id}`, token, { method: "DELETE" }),
  createCourse: (token, data) =>
    authedFetch("/api/courses", token, { method: "POST", body: JSON.stringify(data) }),
  updateCourse: (token, id, data) =>
    authedFetch(`/api/courses/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteCourse: (token, id) =>
    authedFetch(`/api/courses/${id}`, token, { method: "DELETE" }),
  reorderCourses: (token, ids) =>
    authedFetch("/api/courses/reorder", token, { method: "PUT", body: JSON.stringify({ ids }) }),
  createExperience: (token, data) =>
    authedFetch("/api/experience", token, { method: "POST", body: JSON.stringify(data) }),
  updateExperience: (token, id, data) =>
    authedFetch(`/api/experience/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteExperience: (token, id) =>
    authedFetch(`/api/experience/${id}`, token, { method: "DELETE" }),
  createJourneyItem: (token, data) =>
    authedFetch("/api/journey", token, { method: "POST", body: JSON.stringify(data) }),
  updateJourneyItem: (token, id, data) =>
    authedFetch(`/api/journey/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteJourneyItem: (token, id) =>
    authedFetch(`/api/journey/${id}`, token, { method: "DELETE" }),
  reorderJourneyItems: (token, ids) =>
    authedFetch("/api/journey/reorder", token, { method: "PUT", body: JSON.stringify({ ids }) }),
  createGalleryItem: (token, data) =>
    authedFetch("/api/gallery", token, { method: "POST", body: JSON.stringify(data) }),
  updateGalleryItem: (token, id, data) =>
    authedFetch(`/api/gallery/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteGalleryItem: (token, id) =>
    authedFetch(`/api/gallery/${id}`, token, { method: "DELETE" }),
  reorderGallery: (token, ids) =>
    authedFetch("/api/gallery/reorder", token, { method: "PUT", body: JSON.stringify({ ids }) }),
  createSocialLink: (token, data) =>
    authedFetch("/api/social-links", token, { method: "POST", body: JSON.stringify(data) }),
  updateSocialLink: (token, id, data) =>
    authedFetch(`/api/social-links/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteSocialLink: (token, id) =>
    authedFetch(`/api/social-links/${id}`, token, { method: "DELETE" }),
  reorderSocialLinks: (token, ids) =>
    authedFetch("/api/social-links/reorder", token, { method: "PUT", body: JSON.stringify({ ids }) }),
  createSkill: (token, data) =>
    authedFetch("/api/skills", token, { method: "POST", body: JSON.stringify(data) }),
  updateSkill: (token, id, data) =>
    authedFetch(`/api/skills/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteSkill: (token, id) =>
    authedFetch(`/api/skills/${id}`, token, { method: "DELETE" }),
  reorderSkills: (token, ids) =>
    authedFetch("/api/skills/reorder", token, { method: "PUT", body: JSON.stringify({ ids }) }),
  createSiteText: (token, data) =>
    authedFetch("/api/site-texts", token, { method: "POST", body: JSON.stringify(data) }),
  updateSiteText: (token, id, data) =>
    authedFetch(`/api/site-texts/${id}`, token, { method: "PUT", body: JSON.stringify(data) }),
  deleteSiteText: (token, id) =>
    authedFetch(`/api/site-texts/${id}`, token, { method: "DELETE" }),
  reorderHomeSections: (token, keys) =>
    authedFetch("/api/home-sections/reorder", token, { method: "PUT", body: JSON.stringify({ keys }) }),
  setHomeSectionVisible: (token, key, visible) =>
    authedFetch(`/api/home-sections/${encodeURIComponent(key)}/visible`, token, {
      method: "PUT",
      body: JSON.stringify({ visible }),
    }),
  uploadCover: (token, file) => {
    const form = new FormData();
    form.append("file", file);
    return authedFetch("/api/covers", token, { method: "POST", body: form });
  },
  listFiles: (token) => authedFetch("/api/files", token),
  getStorageUsage: (token) => authedFetch("/api/files/usage", token),
  uploadFile: async (token, file, { name, title, description } = {}, onProgress) => {
    const presign = await authedFetch("/api/files/presign", token, {
      method: "POST",
      body: JSON.stringify({ filename: file.name, mimetype: file.type || "application/octet-stream", size: file.size, name }),
    });

    // Em pedaços porque a Cloudflare recusa corpo acima de 100MB. Falha de rede ou 5xx
    // reenvia até 3 vezes; 409 { received } continua de onde o servidor parou.
    const url = `${API_URL}${presign.uploadUrl}`;
    const type = file.type || "application/octet-stream";
    let offset = 0;
    let tries = 0;
    while (offset < file.size) {
      const end = Math.min(offset + UPLOAD_CHUNK, file.size);
      const r = await putChunk(url, token, type, file, offset, end, (sent) => onProgress?.(offset + sent, file.size));
      if (r.status === 202 || r.status === 204) {
        offset = end;
        tries = 0;
      } else if (r.status === 409 && typeof r.body.received === "number") {
        offset = r.body.received;
      } else if ((r.status === 0 || r.status >= 500) && ++tries <= 3) {
        await new Promise((ok) => setTimeout(ok, 2000 * tries));
      } else {
        throw new Error(r.body.error || (r.status ? `Falha ao enviar o arquivo (${r.status})` : "Falha de rede no upload"));
      }
    }

    return authedFetch("/api/files/complete", token, {
      method: "POST",
      body: JSON.stringify({ name: presign.name, title, description }),
    });
  },
  updateFile: (token, name, data) =>
    authedFetch(`/api/files/${encodeURIComponent(name)}`, token, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteFile: (token, name) =>
    authedFetch(`/api/files/${encodeURIComponent(name)}`, token, { method: "DELETE" }),
  // `image`: Blob ou File da miniatura. `atSeconds`: o servidor recorta o frame.
  setPoster: (token, name, { image, atSeconds } = {}) => {
    const form = new FormData();
    if (image) form.append("file", image, "poster.jpg");
    if (atSeconds != null) form.append("atSeconds", String(atSeconds));
    return authedFetch(`/api/files/${encodeURIComponent(name)}/poster`, token, { method: "POST", body: form });
  },
};
