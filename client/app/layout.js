import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/components/I18n";
import Sky from "@/components/Sky";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Fixo, e com www: o apex responde 308 pro www, então quando isso vinha de
// NEXT_PUBLIC_SITE_URL (que já esteve no apex) o <link rel="canonical">
// apontava pra uma URL que redireciona. Canonical que redireciona é sinal
// conflitante — o Google tem que reconciliar sozinho qual versão indexar.
// robots.txt, sitemap e llms.txt já usavam www; agora tudo fala a mesma coisa.
const SITE = "https://www.joaoaugusto.dev";
// Até ~60 caracteres: além disso o Google corta o título no resultado. O antigo
// tinha 87 e virava "...Desenvolvedor de Software Full-Stack em São Joã...".
const TITLE = "João Augusto de Freitas | Desenvolvedor Full-Stack";
// Até ~160: o que passa disso o Google trunca com reticências no snippet.
const DESC =
  "Portfólio de João Augusto de Freitas, desenvolvedor full-stack em São João da Boa Vista - SP. Projetos em Flutter, Node.js, NestJS e ESP32/IoT.";

export const metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  keywords: [
    "João Augusto de Freitas", "dev", "developer", "desenvolvedor", "desenvolvedor de software",
    "desenvolvedor de sistemas", "programador", "software developer", "full stack developer",
    "desenvolvedor full-stack", "desenvolvedor front-end", "desenvolvedor back-end",
    "desenvolvedor mobile", "desenvolvedor Flutter", "desenvolvedor Node.js",
    "portfolio desenvolvedor", "portfólio programador", "Flutter", "Dart", "Node.js", "NestJS",
    "JavaScript", "TypeScript", "HTML5", "CSS3", "ESP32", "IoT", "MySQL", "Firebase", "Supabase",
    "desenvolvedor São João da Boa Vista", "programador São João da Boa Vista",
    "desenvolvedor Vargem Grande do Sul", "desenvolvedor SP", "desenvolvedor interior de São Paulo",
    "UNIFEOB", "ETEC", "ETEC de Vargem Grande do Sul", "Análise e Desenvolvimento de Sistemas",
  ],
  authors: [{ name: "João Augusto de Freitas", url: SITE }],
  creator: "João Augusto de Freitas",
  robots: { index: true, follow: true },
  // Só canonical, sem hreflang: o inglês é troca no cliente (ver I18nProvider),
  // o servidor manda o MESMO HTML em PT pra /?lang=en. Declarar isso como versão
  // "en" era hreflang falso, e fazia o Google indexar duas URLs com conteúdo
  // idêntico competindo entre si. Com canonical "/" em todas, ?lang=pt e
  // ?lang=en passam a consolidar a autoridade na home em vez de dividir.
  alternates: { canonical: "/" },
  // Google prefers an icon >= 48px; o .ico só tem 16/32 e aparecia errado na busca.
  // ?v= troca a URL quando o ícone precisa ser rebuscado: o navegador guarda até
  // a FALHA (na troca de DNS da Vercel pro servidor, quem pegou o 404 ficou sem
  // ícone). Mude o número se trocar a imagem.
  icons: {
    icon: [
      { url: "/favicon.ico?v=4", sizes: "any" },
      { url: "/images/icon.png?v=4", type: "image/png", sizes: "256x256" },
    ],
    apple: "/images/icon.png?v=4",
  },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "João Augusto de Freitas - Portfolio",
    title: TITLE,
    description: DESC,
    images: ["/images/joao-augusto.jpg"],
    locale: "pt_BR",
    alternateLocale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESC,
    images: ["/images/joao-augusto.jpg"],
  },
  other: { "geo.region": "BR-SP", "geo.placename": "São João da Boa Vista" },
};

export const viewport = { themeColor: "#121113", viewportFit: "cover" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "João Augusto de Freitas",
  alternateName: "João Augusto Dev",
  url: SITE + "/",
  image: SITE + "/images/joao-augusto.jpg",
  jobTitle: "Desenvolvedor de Software Full-Stack",
  description:
    "Desenvolvedor de software full-stack (dev) em São João da Boa Vista - SP, especializado em Flutter, Node.js, NestJS e ESP32/IoT.",
  knowsLanguage: ["Portuguese", "English"],
  email: "mailto:contato@joaoaugusto.dev",
  address: {
    "@type": "PostalAddress",
    addressLocality: "São João da Boa Vista",
    addressRegion: "SP",
    addressCountry: "BR",
  },
  homeLocation: { "@type": "Place", name: "São João da Boa Vista, São Paulo, Brasil" },
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "UNIFEOB", description: "Análise e Desenvolvimento de Sistemas" },
    { "@type": "EducationalOrganization", name: "ETEC de Vargem Grande do Sul", description: "Técnico em Informática para Internet" },
  ],
  knowsAbout: [
    "Desenvolvimento de Software", "Programação", "Flutter", "Dart", "Node.js", "NestJS",
    "JavaScript", "TypeScript", "HTML5", "CSS3", "ESP32", "IoT", "MySQL", "Firebase", "Supabase",
    "Desenvolvimento Full-Stack", "Desenvolvimento Mobile",
  ],
  sameAs: [
    "https://github.com/joaoaugusto-dev",
    "https://www.linkedin.com/in/jo%C3%A3o-augusto-de-freitas/",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
      data-scroll-behavior="smooth"
    >
      {/* suppressHydrationWarning: extensões de "dark mode" (ex.: Dark Reader) injetam
          um <style> irmão do <link> aqui dentro antes do React hidratar. É um filho a
          mais, não um mismatch de atributo — por isso a flag vai no pai (<head>), não
          no <link>: suppressHydrationWarning só cobre um nível abaixo de onde é posta. */}
      <head suppressHydrationWarning>
        {/* O Font Awesome vem de outro domínio, e como <link rel="stylesheet"> ele
            bloqueava a primeira pintura: o celular ainda tinha que resolver DNS,
            abrir TLS e baixar 20KB no cdnjs antes de desenhar qualquer texto.
            Injetado por script com media="print", ele nunca é render-blocking —
            o onload devolve pra "all" e os ícones entram logo depois. Só ícone
            depende dele, então o pior caso é um ícone aparecer alguns ms atrasado.
            Continua sendo CDN (e não next/font ou bundle) porque os ícones são
            dado: o admin escolhe "fa-solid fa-x" no IconPicker e isso vai pro banco. */}
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              `var l=document.createElement('link');l.rel='stylesheet';l.media='print';` +
              `l.href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css';` +
              `l.onload=function(){this.media='all'};document.head.appendChild(l);`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full antialiased">
        <I18nProvider>
          <Sky />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
