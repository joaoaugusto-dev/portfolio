import SocialLinks from "./SocialLinks";
import { T } from "./I18n";
import { Counter } from "./Fx";
import { tx } from "@/lib/siteText";

function yearsSince(date) {
  const now = new Date();
  let years = now.getFullYear() - date.getFullYear();
  const hasHadAnniversaryThisYear =
    now.getMonth() > date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() >= date.getDate());
  if (!hasHadAnniversaryThisYear) years--;
  return years;
}

const bulletIcons = ["fa-solid fa-user-graduate", "fa-solid fa-graduation-cap", "fa-solid fa-book"];

export default function About({ texts, socialLinks = [], githubRepoCount, fallbackProjectCount = 0, courseCount = 0 }) {
  const name = tx(texts, "about.name", "João Augusto de Freitas");
  const roleTagline = tx(
    texts,
    "about.roleTagline",
    "Desenvolvedor de software em São João da Boa Vista - SP",
    "Software developer based in São João da Boa Vista, Brazil",
  );
  const bulletsRaw = tx(
    texts,
    "about.bullets",
    "Estudante de Análise e Desenvolvimento de Sistemas na UNIFEOB (previsão de conclusão 2027).\nEnsino Médio com Curso Técnico em Informática para Internet na ETEC de Vargem Grande do Sul — concluído em 2024.",
    "Systems Analysis and Development student at UNIFEOB (expected graduation 2027).\nHigh School with Technical Course in Internet Informatics at ETEC de Vargem Grande do Sul — completed in 2024.",
  );
  const devSinceRaw = tx(texts, "about.devSince", "2022-02-01");
  const contactsHeading = tx(texts, "about.contactsHeading", "Contatos", "Contacts");
  const statGithub = tx(texts, "about.statGithubLabel", "Projetos no GitHub", "GitHub projects");
  const statYears = tx(texts, "about.statYearsLabel", "Anos de experiência", "Years of experience");
  const statCourses = tx(texts, "about.statCoursesLabel", "Cursos e formações", "Courses & education");

  const bulletsPt = bulletsRaw.pt.split("\n").filter(Boolean);
  const bulletsEn = bulletsRaw.en.split("\n").filter(Boolean);

  const parsedDevSince = new Date(devSinceRaw.pt);
  const devSince = Number.isNaN(parsedDevSince.getTime()) ? new Date(2022, 1, 1) : parsedDevSince;

  const githubHref = socialLinks.find((s) => s.label === "GitHub")?.href || "https://github.com/joaoaugusto-dev";

  const stats = [
    {
      value: githubRepoCount ?? fallbackProjectCount,
      pt: statGithub.pt,
      en: statGithub.en,
      href: githubHref,
      external: true,
    },
    {
      value: yearsSince(devSince),
      suffix: "+",
      pt: statYears.pt,
      en: statYears.en,
      href: "#jornada",
    },
    {
      value: courseCount,
      pt: statCourses.pt,
      en: statCourses.en,
      // Jornada e Cursos ficam lado a lado no scroll: entrar por #jornada dá pra ver as duas.
      href: "#jornada",
    },
  ];

  return (
    <section id="sobre" className="section">
      <div className="wrap text-center">
        <h2 className="title">
          <T pt="Sobre Mim" en="About Me" />
        </h2>
        <p className="mt-5 text-xl font-semibold leading-tight tracking-[-0.02em] md:mt-8 md:text-2xl"><T pt={name.pt} en={name.en || name.pt} /></p>
        <p className="mt-1 text-base text-muted text-balance md:text-lg">
          <T pt={roleTagline.pt} en={roleTagline.en} />
        </p>

        <ul className="cards mx-auto mt-6 max-w-5xl [--gx:3rem] [--gy:1.25rem] md:mt-9 md:[--n:2]">
          {bulletsPt.map((line, i) => (
            <li key={i} className="text-base leading-relaxed text-foreground/85 text-balance md:text-lg md:leading-relaxed">
              <span className="mb-1 block text-lg text-muted" aria-hidden>
                <i className={bulletIcons[i % bulletIcons.length]} />
              </span>
              <T pt={line} en={bulletsEn[i] ?? line} />
            </li>
          ))}
        </ul>

        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-3 gap-3 md:mt-12 md:gap-8">
          {stats.map(({ value, suffix = "", pt, en, href, external }) => (
            <a
              key={pt}
              href={href}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
              className="group block"
            >
              <span className="block text-4xl font-semibold leading-none tracking-[-0.05em] text-tint transition-colors duration-300 group-hover:text-foreground md:text-6xl">
                <Counter to={value} suffix={suffix} />
              </span>
              <span className="link mt-1.5 inline-block text-[0.95rem] leading-snug text-foreground md:mt-2.5 md:text-lg">
                <T pt={pt} en={en} />
              </span>
            </a>
          ))}
        </div>

        <h3 className="mb-3 mt-8 text-base text-muted md:mt-12">
          <T pt={contactsHeading.pt} en={contactsHeading.en} />
        </h3>
        <SocialLinks items={socialLinks} className="justify-center" />
      </div>
    </section>
  );
}
