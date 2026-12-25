"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { T, LangSwitch, useLang } from "./I18n";
import Dialog, { useDialog } from "./Dialog";
import Star from "./Star";
import { tx } from "@/lib/siteText";

const BITS = [
  "fa-solid fa-laptop-code", "fa-solid fa-keyboard", "fa-solid fa-desktop",
  "fa-solid fa-code", "fa-solid fa-terminal", "fa-solid fa-bug",
  "fa-solid fa-microchip", "fa-solid fa-database",
];
const GLYPHS = ["{}", "</>", ";", "$", "#", "()", "=>", "[]", "&&", "0", "1"];

const ALL_LINKS = [
  ["sobre", "Sobre", "About", "fa-solid fa-user", "about"],
  ["experiencia", "Experiência", "Experience", "fa-solid fa-briefcase", "experience"],
  ["galeria", "Galeria", "Gallery", "fa-solid fa-images", "gallery"],
  ["skills", "Habilidades", "Skills", "fa-solid fa-code", "skills"],
  ["projetos", "Projetos", "Projects", "fa-solid fa-diagram-project", "projects"],
  ["midia", "Na Mídia", "In the Press", "fa-solid fa-newspaper", "news"],
  ["jornada", "Jornada", "Journey", "fa-solid fa-route", "journey"],
  ["cursos", "Cursos", "Courses", "fa-solid fa-graduation-cap", "courses"],
  ["contato", "Contato", "Contact", "fa-solid fa-paper-plane", "contact"],
];

// `order` = chaves das seções visíveis, na ordem definida no admin (page.js).
// Sem ele (páginas fora da home) a nav não mostra links, então o padrão só importa aqui.
export default function Nav({ texts, order }) {
  const links = useMemo(
    () => (order ? order.map((k) => ALL_LINKS.find((l) => l[4] === k)).filter(Boolean) : ALL_LINKS),
    [order],
  );
  const [scrolled, setScrolled] = useState(false);
  const scrollHint = tx(texts, "hero.scrollHint", "Role para ver mais", "Scroll for more");
  const [active, setActive] = useState("");
  const [compact, setCompact] = useState(false);
  const menu = useDialog();
  const { lang } = useLang();
  const bar = useRef(null);
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const taps = useRef({ count: 0, timer: null });
  const [bursts, setBursts] = useState([]);
  const reduced = useReducedMotion();

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const y = scrollY;
      setScrolled(y > 8);
      // scaleX em vez de width: a barra de progresso não reflui a página a cada pixel.
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      // Descendo, a barra encolhe pro nome da seção; subindo, o convite volta.
      if (Math.abs(y - last) > 6) {
        setCompact(y > last && y > 300);
        last = y;
      }
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  // Seção atual = a última que passou do meio da tela. Conta direta em vez de
  // observer: num salto longo o observer pulava seções e a barra ficava mentindo.
  useEffect(() => {
    if (!isHome) return;
    const els = links.map(([id]) => document.getElementById(id)).filter(Boolean);
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = innerHeight * 0.5;
      setActive(els.findLast((el) => el.getBoundingClientRect().top < line)?.id ?? "");
    };
    const onScroll = () => { raf ||= requestAnimationFrame(read); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [isHome, links]);

  // Cada clique solta uma explosãozinha de elementos de dev por trás do nome.
  function burst(strength) {
    if (reduced) return;
    const n = 6 + Math.round(strength * 6);
    const id = Date.now() + Math.random();
    const particles = Array.from({ length: n }, (_, i) => {
      const angle = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 45 + Math.random() * 55 + strength * 40;
      const isIcon = Math.random() < 0.45;
      return {
        i,
        icon: isIcon ? BITS[Math.floor(Math.random() * BITS.length)] : null,
        glyph: isIcon ? null : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 10, // leve empurrão pra cima
        rotate: (Math.random() - 0.5) * 240,
        scale: 0.7 + Math.random() * 0.8,
      };
    });
    setBursts((b) => [...b, { id, particles }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 900);
  }

  // Easter egg: 10 cliques no nome abrem a área restrita (sem link visível).
  function onNameClick() {
    clearTimeout(taps.current.timer);
    taps.current.count += 1;
    burst(taps.current.count / 10);
    if (taps.current.count >= 10) {
      taps.current.count = 0;
      router.push("/estudio");
      return;
    }
    taps.current.timer = setTimeout(() => (taps.current.count = 0), 1200);
  }

  // A janela precisa soltar a rolagem da página antes do salto.
  function jump(e, id) {
    e.preventDefault();
    menu.hide();
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView();
      history.replaceState(history.state, "", `#${id}`);
    });
  }

  const current = links.find((l) => l[0] === active);
  const talk = tx(texts, "hero.ctaContact", "Vamos Conversar", "Let's Talk");
  const mark = tx(texts, "nav.wordmark", "JOÃO AUGUSTO");
  const wordmarkText = mark[lang] || mark.pt;
  const wordmark = (
    <>
      {wordmarkText}
      <span className="text-accent-2">.dev</span>
    </>
  );

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled ? "glass border-b border-white/10" : "bg-transparent"
        }`}
      >
        <div
          ref={bar}
          className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-accent-2"
          aria-hidden
        />
        <nav className="wrap flex h-16 items-center justify-between gap-3 md:h-[4.25rem] xl:gap-6">
          {isHome ? (
            <button
              type="button"
              onClick={onNameClick}
              aria-label={`${wordmarkText} .dev`}
              className="relative shrink-0 cursor-pointer select-none whitespace-nowrap font-semibold tracking-tight"
            >
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <AnimatePresence>
                  {bursts.map((b) =>
                    b.particles.map((p) => (
                      <motion.span
                        key={`${b.id}-${p.i}`}
                        className="absolute text-xs text-accent-2/80"
                        initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
                        animate={{ x: p.x, y: p.y, scale: p.scale, opacity: [0, 1, 0], rotate: p.rotate }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      >
                        {p.icon ? <i className={p.icon} aria-hidden /> : p.glyph}
                      </motion.span>
                    ))
                  )}
                </AnimatePresence>
              </span>
              <span className="relative">{wordmark}</span>
            </button>
          ) : (
            // Fora da home não tem o que a nav do meio ofereceria (âncoras de seção,
            // troca de idioma) nem o easter egg — clicar no nome só volta pro portfólio.
            <Link href="/" className="font-semibold tracking-tight">
              {wordmark}
            </Link>
          )}

          {isHome && (
            <>
              <div className="hidden items-center whitespace-nowrap text-[0.8rem] text-muted lg:flex xl:text-[0.95rem]">
                {links.map(([id, pt, en]) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    aria-current={active === id ? "true" : undefined}
                    className="relative px-1.5 py-2.5 transition-colors duration-200 hover:text-foreground aria-[current]:text-foreground xl:px-3.5"
                  >
                    <T pt={pt} en={en} />
                    {active === id && (
                      <motion.span
                        layoutId="nav-star"
                        className="absolute bottom-0 left-1/2 -ml-[5px] block"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      >
                        <Star className="h-2.5 w-2.5 text-accent-2" />
                      </motion.span>
                    )}
                  </a>
                ))}
              </div>
              <LangSwitch />
            </>
          )}
        </nav>
      </header>

      {/* Celular: a barra diz ONDE a pessoa está, em palavras, e abre a lista inteira.
          Oito ícones sem nome pediam adivinhação. */}
      {isHome && (
        <>
          {/* Só no topo: avisa que a página continua. Ao rolar, sai e a barra de seções assume. */}
          <div className="cue" data-off={scrolled} inert={scrolled}>
            <button type="button" onClick={() => scrollBy({ top: innerHeight * 0.8, behavior: "smooth" })}>
              <T pt={scrollHint.pt} en={scrollHint.en} />
              <i className="fa-solid fa-chevron-down text-sm text-muted" aria-hidden />
            </button>
          </div>
          <nav
            aria-label={lang === "en" ? "Sections" : "Seções"}
            data-compact={compact || active === "contato"}
            inert={!active}
            className={`group/dock pointer-events-none fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md justify-center transition-[transform,opacity] duration-300 ease-[var(--ease-out)] *:pointer-events-auto lg:hidden ${
              // No topo os dois botões do hero já fazem esse papel.
              active ? "" : "translate-y-24 opacity-0"
            }`}
          >
            <div className="flex h-14 items-center rounded-full bg-surface-2 p-1.5 shadow-2xl shadow-black/70 ring-1 ring-white/10">
              <button
                type="button"
                onClick={() => menu.show()}
                aria-haspopup="dialog"
                className="flex h-11 items-center gap-2.5 rounded-full pl-4 pr-3.5 text-base font-medium transition-transform duration-150 active:scale-[0.97]"
              >
                <Star className="h-3 w-3 text-accent-2" />
                <span key={active} className="rise whitespace-nowrap !duration-300">
                  {current ? <T pt={current[1]} en={current[2]} /> : <T pt="Navegar" en="Browse" />}
                </span>
                <i className="fa-solid fa-chevron-up text-xs text-muted" aria-hidden />
              </button>
              <span className="grid grid-cols-[1fr] transition-[grid-template-columns,opacity] duration-300 ease-[var(--ease-out)] group-data-[compact=true]/dock:grid-cols-[0fr] group-data-[compact=true]/dock:opacity-0">
                <span className="min-w-0 overflow-hidden">
                  <a
                    href="#contato"
                    tabIndex={compact || active === "contato" ? -1 : undefined}
                    className="flex h-11 items-center whitespace-nowrap rounded-full bg-accent px-5 text-base font-medium text-white transition-transform duration-150 active:scale-[0.97]"
                  >
                    <T pt={talk.pt} en={talk.en} />
                  </a>
                </span>
              </span>
            </div>
          </nav>

          <Dialog open={menu.open} onClose={menu.hide} label={lang === "en" ? "Sections" : "Seções"} className="lg:hidden md:w-96">
            <ul className="rounded-t-[1.75rem] bg-surface-2 px-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-12 md:rounded-[1.75rem]">
              {links.map(([id, pt, en, icon]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => jump(e, id)}
                    aria-current={active === id ? "true" : undefined}
                    className="flex h-14 items-center gap-4 rounded-2xl px-4 text-xl font-medium text-foreground transition-colors active:bg-white/10 aria-[current]:bg-accent/20"
                  >
                    <i className={`${icon} w-6 text-center text-base text-muted`} aria-hidden />
                    <T pt={pt} en={en} />
                    {active === id && <Star className="ml-auto h-3.5 w-3.5 text-accent-2" />}
                  </a>
                </li>
              ))}
            </ul>
          </Dialog>
        </>
      )}
    </>
  );
}
