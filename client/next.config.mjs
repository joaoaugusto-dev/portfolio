// Imagens e mídia usam rotas (proxyBinary em lib/api.js), não rewrite: rewrite é resolvido
// no build e não enxerga API_INTERNAL_URL.

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Até quando o CDN pode servir a página vencida enquanto revalida. Curto demais, quase toda
  // visita espera o render; no padrão (1 ano), uma falha de revalidação prenderia a home antiga.
  expireTime: 3600,

  // Dev: acesso por outro aparelho, como o celular na Tailscale.
  allowedDevOrigins: (process.env.DEV_ORIGINS || "").split(",").filter(Boolean),

  turbopack: {
    root: import.meta.dirname,
  },

  // Só os tamanhos que os `sizes` do site usam; cada um é uma variante gerada e guardada.
  images: {
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [256, 384],
  },
};

export default nextConfig;
