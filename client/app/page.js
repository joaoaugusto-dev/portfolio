import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Gallery from "@/components/Gallery";
import Skills from "@/components/Skills";
import ProjectsGrid from "@/components/ProjectsGrid";
import Timeline from "@/components/Timeline";
import Courses from "@/components/Courses";
import Experience from "@/components/Experience";
import News from "@/components/News";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import { getHome, getGithubStats, getGithubCalendar } from "@/lib/api";

// Mesmo prazo dos fetch de lib/api.js. Salvar no painel expira os dois (lib/actions.js).
export const revalidate = 60;

// Ordem usada se a lista de seções não vier da API.
const DEFAULT_ORDER = ["about", "experience", "gallery", "skills", "projects", "news", "journey", "courses", "contact"];

export default async function Home() {
  const [home, github, calendar] = await Promise.all([
    getHome().catch(() => ({})),
    getGithubStats().catch(() => null),
    getGithubCalendar().catch(() => null),
  ]);

  const {
    projects = [],
    courses = [],
    journey = [],
    gallery = [],
    siteTexts = [],
    socialLinks = [],
    skills = [],
    homeSections = [],
    news = [],
    experience = [],
  } = home;

  // Tudo vazio é API fora do ar: lançar faz o ISR manter a última página boa.
  // No build não há página anterior, então segue.
  if (
    process.env.NEXT_PHASE !== "phase-production-build" &&
    !projects.length && !skills.length && !siteTexts.length
  ) {
    throw new Error("API indisponível: mantendo a versão anterior em cache");
  }

  const texts = Object.fromEntries(siteTexts.map((t) => [t.key, { pt: t.pt, en: t.en }]));
  const tech = skills.filter((s) => s.type === "tech");
  const soft = skills.filter((s) => s.type === "soft");

  const sectionEls = {
    about: (
      <About
        key="about"
        texts={texts}
        socialLinks={socialLinks}
        githubRepoCount={github?.publicRepos}
        fallbackProjectCount={projects.length}
        courseCount={courses.length + journey.filter((j) => !j.parentId).length}
      />
    ),
    experience: <Experience key="experience" items={experience} />,
    gallery: <Gallery key="gallery" items={gallery} />,
    skills: <Skills key="skills" tech={tech} soft={soft} />,
    projects: <ProjectsGrid key="projects" projects={projects} />,
    news: <News key="news" items={news} />,
    journey: <Timeline key="journey" items={journey} calendar={calendar} />,
    courses: <Courses key="courses" courses={courses} />,
    contact: <Contact key="contact" texts={texts} socialLinks={socialLinks} />,
  };

  const order = homeSections.length
    ? homeSections
        .filter((s) => s.visible)
        .sort((a, b) => a.order - b.order)
        .map((s) => s.key)
    : DEFAULT_ORDER;

  // Primeira tela: os quatro primeiros destaques do painel (ou os quatro primeiros projetos).
  const byOrder = [...projects].sort((a, b) => a.order - b.order);
  const stars = byOrder.filter((p) => p.featured);
  const top = (stars.length ? stars : byOrder).slice(0, 4);

  return (
    <>
      <Nav texts={texts} order={order} />
      <main>
        <Hero texts={texts} projects={order.includes("projects") ? top : []} socialLinks={socialLinks} press={news.length > 0 && order.includes("news")} />
        {order.map((key) => sectionEls[key]).filter(Boolean)}
      </main>
      <Footer texts={texts} game={projects.find((p) => /capiv.*abduz/i.test(p.title))} />
    </>
  );
}
