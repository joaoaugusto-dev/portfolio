import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/components/I18n";
import Sky from "@/components/Sky";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Com www: o domínio raiz responde 308, e canonical não pode redirecionar.
const SITE = "https://www.joaoaugusto.dev";
// Até ~60 caracteres, senão o Google corta o título.
const TITLE = "João Augusto de Freitas | Desenvolvedor Full-Stack";
// Até ~160 caracteres, senão o Google corta a descrição.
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
  // Só canonical, sem hreflang: o inglês é trocado no cliente e o HTML é o mesmo nas duas línguas.
  alternates: { canonical: "/" },
  // O Google pede ícone de 48px ou mais. Trocou a imagem? Suba o ?v=, o navegador guarda a antiga.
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
      {/* suppressHydrationWarning: extensões de tema escuro injetam um <style> aqui antes da hidratação. */}
      <head suppressHydrationWarning>
        {/* media="print" até carregar: o CSS dos ícones não bloqueia a primeira pintura.
            Vem do CDN inteiro porque o ícone é escolhido no painel e gravado no banco. */}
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
