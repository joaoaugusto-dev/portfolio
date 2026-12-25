"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import Image from "next/image";
import { T, useLang } from "./I18n";
import { Cover } from "./ProjectsGrid";
import SocialLinks from "./SocialLinks";
import { tx } from "@/lib/siteText";
import { moon } from "@/lib/sky/astro";
import { sky } from "@/lib/sky/store";

const BLUR = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAKAAoDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDjNHsYdQtbmMZe6JAiQDJB9ePy56VmF9pweCOoNWvCTMlxqUqMVkjsZCjg4KnjkHtUN2qi8mAUY8xu3vUR+Jo0lblTP//Z";


function Letters({ text, from = 0, tinted = false }) {
  const words = text.split(" ");
  let i = from;
  return words.map((word, w) => (
    <span key={w} className="inline-block whitespace-nowrap">
      {[...word].map((ch) => {
        const k = i++;
        return (
          <span key={k} className="ltr" data-ch={ch} style={{ "--i": k, color: tinted ? "var(--accent-2)" : undefined }}>
            <span>{ch}</span>
          </span>
        );
      })}
      {w < words.length - 1 && <span className="inline-block w-[0.24em]" />}
    </span>
  ));
}

export default function Hero({ texts, projects = [], press, socialLinks = [] }) {
  const root = useRef(null);
  const disc = useRef(null);
  const reduced = useReducedMotion();
  const { lang } = useLang();

  const name1 = tx(texts, "hero.nameLine1", "João Augusto");
  const name2 = tx(texts, "hero.nameLine2", "de Freitas");
  const nameLine1 = name1[lang] || name1.pt;
  const nameLine2 = name2[lang] || name2.pt;
  const tagline = tx(
    texts,
    "hero.tagline",
    "Desenvolvedor de Software em São João da Boa Vista - SP",
    "Software Developer based in São João da Boa Vista, Brazil",
  );
  const buildingWith = tx(texts, "hero.buildingWith", "construindo com", "building with");
  const stackText = tx(texts, "hero.stack", "React, Next.js, TypeScript, Node.js, PostgreSQL, Docker, Flutter e mais", "React, Next.js, TypeScript, Node.js, PostgreSQL, Docker, Flutter and more");
  const highlight = tx(texts, "hero.highlight", "1º lugar no HackLab FNESP 2026", "1st place at HackLab FNESP 2026");
  const ctaProjects = tx(texts, "hero.ctaProjects", "Ver Projetos", "View Projects");
  const ctaContact = tx(texts, "hero.ctaContact", "Vamos Conversar", "Let's Talk");
  // Só no cliente: a página é cacheada e a Lua do servidor estaria velha.
  useEffect(() => {
    const paint = () => {
      const m = moon(sky.now());
      disc.current?.style.setProperty("--lit", m.lit.toFixed(3));
      disc.current?.style.setProperty("--side", m.side);
    };
    paint();
    return sky.subscribe(paint);
  }, []);

  // O nome engrossa perto do ponteiro (ou do dedo) e relaxa atrás dele.
  useEffect(() => {
    if (reduced) return;
    const el = root.current;
    const glyphs = [...el.querySelectorAll(".ltr > span")].map((g) => ({ g, w: 700 }));
    const p = { x: -9999, y: -9999 };
    let raf = 0;
    const step = () => {
      let moving = false;
      const reach = glyphs[0].g.offsetHeight * 1.1;
      for (const l of glyphs) {
        const r = l.g.parentNode.getBoundingClientRect();
        const d = Math.hypot(p.x - r.left - r.width / 2, p.y - r.top - r.height / 2);
        const goal = p.x < -999 ? 700 : 700 - 420 * Math.exp(-((d / reach) ** 2));
        l.w += (goal - l.w) * 0.16;
        if (Math.abs(goal - l.w) > 0.5) moving = true;
        l.g.style.setProperty("--w", Math.round(l.w));
      }
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { raf ||= requestAnimationFrame(step); };
    const move = (e) => {
      p.x = e.clientX;
      p.y = e.clientY;
      kick();
      if (e.pointerType === "mouse" && disc.current) {
        const x = (e.clientX / innerWidth - 0.5) * 12;
        const y = (e.clientY / innerHeight - 0.5) * 10;
        disc.current.style.transform = `perspective(900px) rotateY(${x}deg) rotateX(${-y}deg)`;
      }
    };
    const leave = () => {
      p.x = p.y = -9999;
      if (disc.current) disc.current.style.transform = "";
      kick();
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
    };
  }, [reduced, nameLine1, nameLine2]);

  return (
    <section ref={root} id="top" className="hero wrap">
      <div ref={disc} className="moon">
        <Image
          src="/images/joao-augusto.jpg"
          alt={`${nameLine1} ${nameLine2}, ${tagline[lang]}`}
          fill
          sizes="14rem"
          priority
          placeholder="blur"
          blurDataURL={BLUR}
          className="rounded-full object-cover"
        />
      </div>

      {/* O <Letters> quebra o nome em um <span> por caractere — no HTML não sobra
          NENHUM espaço, então o Google lia "JoãoAugustodeFreitas" e o h1 (o sinal
          on-page mais forte pra busca por nome) não continha o nome. O nome real vai
          num sr-only, e as letras decorativas ficam aria-hidden pra leitor de tela
          não ler duas vezes. */}
      <h1 className="hero-name">
        <span className="sr-only">
          {nameLine1} {nameLine2} — {tagline[lang]}
        </span>
        <span aria-hidden>
          <Letters text={nameLine1} />
          <br className="md:hidden" />
          <span className="hidden w-[0.24em] md:inline-block" />
          <Letters text={nameLine2} from={nameLine1.length} tinted />
        </span>
      </h1>

      <p className="mt-3 text-lg leading-snug text-foreground text-balance md:mt-4 md:text-2xl">
        <T pt={tagline.pt} en={tagline.en} />
      </p>
      <p className="mt-1.5 max-w-3xl text-[0.95rem] leading-snug text-muted text-balance md:mt-2.5 md:text-lg">
        <T pt={buildingWith.pt} en={buildingWith.en} />{" "}
        <span className="text-tint">
          <T pt={stackText.pt} en={stackText.en} />
        </span>
      </p>

      {/* A conquista leva pra matéria. Deixar o texto vazio no painel esconde a linha. */}
      {highlight[lang] && (
        <p className="mt-2 text-base font-medium text-foreground md:mt-3 md:text-xl">
          <i className="fa-solid fa-trophy mr-2.5 text-[0.85em] text-horizon" aria-hidden />
          {press ? (
            <a href="#midia" className="link">
              <T pt={highlight.pt} en={highlight.en} />
            </a>
          ) : (
            <T pt={highlight.pt} en={highlight.en} />
          )}
        </p>
      )}

      <div className="mt-4 flex w-full justify-center gap-3 max-md:*:flex-1 md:mt-5">
        <a href="#projetos" className="btn btn-primary whitespace-nowrap max-md:px-4">
          <T pt={ctaProjects.pt} en={ctaProjects.en} />
        </a>
        <a href="#contato" className="btn btn-ghost whitespace-nowrap max-md:px-4">
          <T pt={ctaContact.pt} en={ctaContact.en} />
        </a>
      </div>

      <SocialLinks items={socialLinks} className="mt-3 justify-center md:mt-4 [&>a]:h-11 [&>a]:w-11" />

      {/* Trabalho de verdade antes de qualquer rolagem: quem abre vê o que foi feito. */}
      {projects.length > 0 && (
        <ul className="hero-work cards mt-4 w-full [--gx:0.75rem] [--gy:0.9rem] [--n:2] md:mt-[clamp(1rem,3svh,2.25rem)] md:[--gx:1.5rem] md:[--n:4]">
          {projects.map((p) => (
            <li key={p.id} data-project>
              <button
                type="button"
                onClick={(e) => window.dispatchEvent(new CustomEvent("open-project", { detail: { id: p.id, el: e.currentTarget } }))}
                className="group block w-full text-center transition-transform duration-150 active:scale-[0.98]"
              >
                <Cover p={p} eager sizes="(max-width: 767px) 50vw, 25vw" className="rounded-xl" />
                <span className="mt-1.5 block truncate text-[0.95rem] font-medium md:mt-2.5 md:text-lg">{p.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
