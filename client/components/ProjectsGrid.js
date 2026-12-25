"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { motion } from "framer-motion";
import Image from "next/image";
import Dialog, { useDialog } from "./Dialog";
import Star from "./Star";
import { T, useLang } from "./I18n";
import sanitizeHtml from "@/lib/sanitizeHtml";
import { blocks, excerpt } from "@/lib/projectText";
import { formatDay } from "@/lib/dates";
import { transition } from "@/lib/transition";

const sorts = [
  ["order", "Relevância", "Relevance"],
  ["date", "Recentes", "Newest"],
];

const techOf = (p) => blocks(p.description)?.find((b) => /tecnologia|technolog|stack/i.test(b.label))?.html;
// Link dentro do texto fica por cima do botão que cobre o card.
const LINKS = "[&_a]:relative [&_a]:z-[2] [&_a]:break-words [&_a]:text-accent-2 [&_a]:underline [&_a]:underline-offset-4";

function Html({ html, className }) {
  return <div className={`${LINKS} ${className}`} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}

export function Cover({ p, sizes, className = "", eager }) {
  return (
    <span data-cover className={`relative block aspect-video overflow-hidden bg-surface-2 ${className}`}>
      {p.imageUrl ? (
        <Image
          src={p.imageUrl}
          alt=""
          fill
          sizes={sizes}
          priority={eager}
          className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.035]"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-accent">
          <Star className="h-1/4" />
        </span>
      )}
    </span>
  );
}

export default function ProjectsGrid({ projects }) {
  const [sortBy, setSortBy] = useState("order");
  const [vt, setVt] = useState(false); // a capa da janela só leva o nome da transição durante ela
  const dlg = useDialog();
  const from = useRef(null);
  const { lang } = useLang();

  const { featured, rest, all } = useMemo(() => {
    const list = [...projects];
    if (sortBy === "date") list.sort((a, b) => String(b.projectDate).localeCompare(String(a.projectDate)));
    else list.sort((a, b) => a.order - b.order);
    const featured = list.filter((p) => p.featured);
    const rest = list.filter((p) => !p.featured);
    return { featured, rest, all: [...featured, ...rest] };
  }, [projects, sortBy]);

  // A capa clicada cresce até virar a capa da janela, e volta pro lugar ao fechar.
  function open(p, e) {
    const cover = e.currentTarget.closest("[data-project]")?.querySelector("[data-cover]");
    from.current = cover;
    if (cover) cover.style.viewTransitionName = "cover";
    transition(() => {
      if (cover) cover.style.viewTransitionName = "";
      flushSync(() => { setVt(true); dlg.show(p); });
    }).then(() => setVt(false));
  }
  function close() {
    const cover = from.current;
    const r = cover?.getBoundingClientRect();
    const visible = r && r.bottom > 0 && r.top < innerHeight;
    if (!visible || !matchMedia("(min-width: 768px)").matches) return dlg.hide();
    flushSync(() => setVt(true));
    transition(() => {
      flushSync(() => { setVt(false); dlg.hide(); });
      cover.style.viewTransitionName = "cover";
    }).then(() => { cover.style.viewTransitionName = ""; });
  }

  // Os projetos da primeira tela (Hero) abrem a mesma janela daqui.
  const openRef = useRef(null);
  useEffect(() => { openRef.current = open; });
  useEffect(() => {
    const on = (e) => {
      const proj = projects.find((x) => x.id === e.detail.id);
      if (proj) openRef.current(proj, { currentTarget: e.detail.el });
    };
    window.addEventListener("open-project", on);
    return () => window.removeEventListener("open-project", on);
  }, [projects]);

  const p = dlg.item;
  const at = p ? all.findIndex((x) => x.id === p.id) : -1;
  const step = (d) => {
    from.current = null; // a capa de origem é de outro projeto agora
    dlg.show(all[(at + d + all.length) % all.length]);
  };

  return (
    <section id="projetos" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Meus Projetos" en="My Projects" />
          </h2>
          {all.length > 1 && (
            <div className="flex gap-1 rounded-full bg-surface p-1 ring-1 ring-white/10">
              {sorts.map(([value, pt, en]) => (
                <button
                  key={value}
                  onClick={() => setSortBy(value)}
                  data-on={sortBy === value}
                  aria-pressed={sortBy === value}
                  className="pill !px-5 !py-2.5 !text-[0.95rem]"
                >
                  {sortBy === value && (
                    <motion.span
                      layoutId="sort-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-accent"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <T pt={pt} en={en} />
                </button>
              ))}
            </div>
          )}
        </div>

        {featured.length > 0 && (
          <ul className="cards [--gx:1rem] [--gy:1.75rem] [--n:2] md:[--gx:2rem] md:[--gy:3rem] lg:[--n:3]">
            {featured.map((proj) => (
              <Card key={proj.id} p={proj} onOpen={(e) => open(proj, e)} lang={lang} />
            ))}
          </ul>
        )}

        {rest.length > 0 && (
          <ul className={`cards [--gx:1rem] [--gy:1.75rem] [--n:2] md:[--gx:1.5rem] md:[--gy:2.25rem] md:[--n:4] ${featured.length ? "mt-7 md:mt-16" : ""}`}>
            {rest.map((proj) => (
              <Card key={proj.id} p={proj} small onOpen={(e) => open(proj, e)} lang={lang} />
            ))}
          </ul>
        )}

        {!all.length && (
          <p className="text-center text-lg text-muted">
            <T
              pt="Os projetos estão fora do ar por um instante. Volte já já!"
              en="Projects are momentarily unavailable. Check back soon!"
            />
          </p>
        )}
      </div>

      <Dialog
        open={dlg.open}
        onClose={close}
        label={p?.title}
        className="md:w-[min(48rem,94vw)]"
      >
        {p && <Detail key={p.id} p={p} vt={vt} lang={lang} onStep={all.length > 1 ? step : null} />}
      </Dialog>
    </section>
  );
}

function Visit({ p, children, className }) {
  if (!p.link) return null;
  return (
    <a href={p.link} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

// Todo card é igual e centrado: capa em cima, texto embaixo. No celular fica só
// capa, título e data, em duas colunas; o resto está a um toque, na janela.
function Card({ p, small, onOpen, lang }) {
  const tech = techOf(p);
  return (
    <li data-project className="group relative flex flex-col text-center">
      <Cover
        p={p}
        sizes={`(max-width: 767px) 50vw, ${small ? "25vw" : "33vw"}`}
        className="rounded-xl md:rounded-2xl"
      />
      <h3 className={`mt-3 font-semibold leading-tight tracking-[-0.02em] text-balance ${small ? "text-base md:text-lg" : "text-base md:mt-5 md:text-2xl"}`}>
        {/* O botão cobre o card inteiro; o link externo fica por cima dele. */}
        <button type="button" onClick={onOpen} className="after:absolute after:inset-0 after:z-[1]">
          <span className="link">{p.title}</span>
        </button>
      </h3>
      <p className="mt-1 text-sm first-letter:uppercase text-muted">
        {formatDay(p.projectDate, lang, { month: "long", year: "numeric" })}
      </p>
      {!small && (
        <Html html={excerpt(p.description)} className="mt-3 line-clamp-3 text-base leading-relaxed text-foreground/85 text-pretty max-md:hidden" />
      )}
      {!small && tech && <Html html={tech} className="mb-3 mt-2.5 text-sm text-muted text-balance max-md:hidden" />}
      <Visit p={p} className="relative z-[2] mt-auto inline-flex min-h-11 items-center gap-2.5 self-center text-base font-medium text-accent-2 max-md:hidden">
        <span className="link">
          <T pt="Abrir projeto" en="Open project" />
        </span>
        <i className="fa-solid fa-arrow-up-right-from-square text-xs" aria-hidden />
      </Visit>
    </li>
  );
}

function Detail({ p, vt, lang, onStep }) {
  const parts = blocks(p.description);
  return (
    <div className="flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[1.75rem] bg-surface md:max-h-[88dvh] md:rounded-[1.75rem]">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <span
          className="relative block aspect-video shrink-0 overflow-hidden bg-surface-2"
          style={vt ? { viewTransitionName: "cover" } : undefined}
        >
          {p.imageUrl && (
            <Image src={p.imageUrl} alt={p.title} fill priority sizes="(max-width: 767px) 100vw, 48rem" className="object-cover" />
          )}
        </span>
        <div className="px-5 pt-6 text-center md:px-10 md:pt-8">
          <h3 className="text-2xl font-semibold leading-tight tracking-[-0.03em] text-balance md:text-4xl">{p.title}</h3>
          <p className="mt-2 text-base text-muted">
            {p.featured && (
              <span className="mr-3 inline-flex items-center gap-1.5 text-accent-2">
                <Star className="h-3 w-3" />
                <T pt="Destaque" en="Featured" />
              </span>
            )}
            {formatDay(p.projectDate, lang)}
          </p>
        </div>
        <div className="mx-auto max-w-[38rem] px-5 pb-8 pt-6 md:pb-10 md:pt-8">
          {parts ? (
            <dl className="space-y-6">
              {parts.map((b, i) => (
                <div key={i}>
                  <dt className="text-base font-semibold text-foreground">
                    {b.icon && <span className="mr-2" aria-hidden>{b.icon}</span>}
                    {b.label}
                  </dt>
                  <dd className="mt-1">
                    <Html html={b.html} className="text-base leading-relaxed text-foreground/80" />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <Html html={p.description} className="text-base leading-relaxed text-foreground/80" />
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 bg-surface-2 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:px-6 md:py-4">
        {onStep && <Step d={-1} onStep={onStep} label={lang === "en" ? "Previous project" : "Projeto anterior"} icon="fa-chevron-left" />}
        <Visit p={p} className="btn btn-primary mx-auto max-md:flex-1">
          <T pt="Ir para o projeto" en="Go to project" />
          <i className="fa-solid fa-arrow-up-right-from-square text-xs" aria-hidden />
        </Visit>
        {onStep && <Step d={1} onStep={onStep} label={lang === "en" ? "Next project" : "Próximo projeto"} icon="fa-chevron-right" />}
      </div>
    </div>
  );
}

function Step({ d, onStep, label, icon }) {
  return (
    <button type="button" onClick={() => onStep(d)} aria-label={label} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/[0.06] transition-[background-color,transform] duration-200 hover:bg-white/15 active:scale-95">
      <i className={`fa-solid ${icon} text-sm`} aria-hidden />
    </button>
  );
}
