"use client";
import { useMemo, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { T, useLang } from "./I18n";
import { formatDay } from "@/lib/dates";

const dayAt = (start, i) => new Date(Date.parse(start) + i * 864e5).toISOString().slice(0, 10);
const monthOf = (day, lang) =>
  new Intl.DateTimeFormat(lang === "en" ? "en-US" : "pt-BR", { month: "short", timeZone: "UTC" }).format(new Date(day)).replace(".", "");

// O quadro de contribuições do GitHub, com os dados de lá e as cores daqui.
export default function Contributions({ start, levels, counts, user }) {
  const box = useRef(null);
  const shown = useInView(box, { once: true, margin: "-10% 0px" });
  const [sel, setSel] = useState(null);
  const { lang } = useLang();

  const { weeks, total } = useMemo(() => {
    const weeks = [];
    for (let i = 0; i < levels.length; i += 7) weeks.push([...levels.slice(i, i + 7)].map((l, d) => ({ l, i: i + d })));
    return { weeks, total: counts.reduce((a, b) => a + b, 0) };
  }, [levels, counts]);

  // Número ímpar de semanas: no celular a mais antiga sai, pra as duas metades fecharem iguais.
  const odd = weeks.length % 2;
  const fmt = (n) => n.toLocaleString(lang === "en" ? "en-US" : "pt-BR");
  const label = (n) => (lang === "en" ? `${fmt(n)} contribution${n === 1 ? "" : "s"}` : `${fmt(n)} ${n === 1 ? "contribuição" : "contribuições"}`);
  const pick = (e) => {
    const i = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.day;
    if (i !== undefined) setSel(Number(i));
  };

  return (
    <div className="mb-10 text-center md:mb-14">
      <p className="text-lg font-semibold leading-snug tracking-[-0.02em] text-balance md:text-2xl">
        <span className="text-tint">{label(total)}</span> <T pt="no GitHub no último ano" en="on GitHub in the last year" />
      </p>
      <ol
        ref={box}
        role="img"
        aria-label={`${label(total)} ${lang === "en" ? "on GitHub in the last year" : "no GitHub no último ano"}`}
        data-nosky
        data-shown={shown}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(e) => e.pointerType === "mouse" && setSel(null)}
        className="contrib mt-4 touch-pan-y md:mt-6"
        style={{ "--weeks": weeks.length, "--half": Math.floor(weeks.length / 2) }}
      >
        {weeks.map((w, wi) => {
          // O mês aparece na semana em que ele começa.
          const first = w.find(({ i }) => dayAt(start, i).endsWith("-01"));
          return (
            <li key={wi} className={odd && wi === 0 ? "max-md:hidden" : ""} style={{ "--i": wi }}>
              {first && wi < weeks.length - 1 && <span data-month>{monthOf(dayAt(start, first.i), lang)}</span>}
              {w.map(({ l, i }) => (
                <span key={i} className="tile" data-l={l} data-day={i} data-on={sel === i} />
              ))}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 min-h-6 text-[0.95rem] text-muted md:mt-5">
        {sel === null ? (
          <span className="inline-flex items-center gap-1.5">
            <T pt="Menos" en="Less" />
            {[0, 1, 2, 3, 4].map((l) => (
              <span key={l} className="tile w-3" data-l={l} />
            ))}
            <T pt="Mais" en="More" />
          </span>
        ) : (
          <>
            <span className="text-foreground">{label(counts[sel])}</span>, {formatDay(dayAt(start, sel), lang)}
          </>
        )}
      </p>
      <a
        href={`https://github.com/${user}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex min-h-11 items-center gap-2.5 text-base font-medium text-accent-2"
      >
        <i className="fa-brands fa-github" aria-hidden />
        <span className="link">github.com/{user}</span>
      </a>
    </div>
  );
}
