"use client";
import { useState } from "react";
import Image from "next/image";
import { T, useLang } from "./I18n";
import { formatEventDate } from "@/lib/gallerySort";

const VISIBLE = 3; // uma linha cheia no desktop

function Meta({ n, lang }) {
  return (
    <span className="flex flex-wrap justify-center gap-x-4 text-[0.95rem]">
      <span className="font-medium text-tint">{n.outlet}</span>
      {n.date && <span className="text-muted">{formatEventDate(n.date, lang)}</span>}
    </span>
  );
}

// Matérias em colunas iguais; no celular, um trilho com a matéria da vez no centro.
export default function News({ items = [] }) {
  const [all, setAll] = useState(false);
  const { lang } = useLang();

  if (!items.length) return null;

  return (
    <section id="midia" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Na Mídia" en="In the Press" />
          </h2>
        </div>

        <ul className="deck md:[--gx:2rem] md:[--gy:3rem] md:[--n:3]">
          {items.map((n, i) => (
            <li key={n.id} className={i >= VISIBLE && !all ? "md:hidden" : ""}>
              <a href={n.url} target="_blank" rel="noopener noreferrer" className="group flex h-full flex-col text-center">
                <span className="relative mb-4 block aspect-[16/10] overflow-hidden rounded-xl bg-surface-2 md:mb-5 md:rounded-2xl">
                  {n.image && (
                    <Image
                      src={n.image}
                      alt=""
                      fill
                      sizes="(max-width: 767px) 80vw, 33vw"
                      className="object-cover object-top transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]"
                    />
                  )}
                </span>
                <Meta n={n} lang={lang} />
                <h3 className="mb-2 mt-1.5 text-lg font-semibold leading-snug tracking-[-0.015em] text-balance md:text-xl md:leading-snug">
                  <T pt={n.titlePt} en={n.titleEn || n.titlePt} />
                </h3>
                <span className="mt-auto inline-flex min-h-11 items-center justify-center gap-2.5 text-base font-medium text-accent-2">
                  <span className="link">
                    <T pt="Ler matéria" en="Read article" />
                  </span>
                  <i className="fa-solid fa-arrow-up-right-from-square text-xs" aria-hidden />
                </span>
              </a>
            </li>
          ))}
        </ul>
        {items.length > VISIBLE && (
          <div className="mt-10 text-center max-md:hidden">
            <button type="button" onClick={() => setAll(!all)} className="btn btn-ghost">
              {all ? <T pt="Mostrar menos" en="Show less" /> : <T pt={`Ver todas (${items.length})`} en={`See all (${items.length})`} />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
