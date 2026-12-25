"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import Viewer from "./Viewer";
import { useDialog } from "./Dialog";
import { T, useLang } from "./I18n";
import { sortGalleryByDate, groupByEvent, formatEventDate } from "@/lib/gallerySort";

function EventName({ g }) {
  // sem tradução cadastrada, o inglês cai no nome em PT
  return g.eventName ? <T pt={g.eventName} en={g.eventNameEn || g.eventName} /> : <T pt="Outras fotos" en="Other photos" />;
}

function Count({ n }) {
  return <T pt={`${n} ${n === 1 ? "foto" : "fotos"}`} en={`${n} ${n === 1 ? "photo" : "photos"}`} />;
}

const Tape = () => (
  <span aria-hidden className="absolute -top-3 left-1/2 z-10 h-7 w-24 -translate-x-1/2 -rotate-3 rounded-[3px] bg-[#cfc7ba]/40" />
);

export default function Gallery({ items = [] }) {
  const [all, setAll] = useState(false);
  const viewer = useDialog();
  const { lang } = useLang();
  const groups = useMemo(() => groupByEvent(sortGalleryByDate(items)), [items]);

  if (!groups.length) return null;

  const open = (group, start = 0) =>
    viewer.show({
      start,
      title: (lang === "en" ? group.eventNameEn || group.eventName : group.eventName) || (lang === "en" ? "Other photos" : "Outras fotos"),
      items: group.items.map((it) => ({ id: it.id, src: it.image, pt: it.captionPt, en: it.captionEn })),
    });

  return (
    <section id="galeria" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Eventos & Apresentações" en="Events & Talks" />
          </h2>
        </div>
      </div>

      {/* Desktop: um cartão por evento. Mostra duas fileiras; o resto abre no botão. */}
      <div className="wrap hidden lg:block">
        <ul className="cards mx-auto max-w-6xl [--gx:1.5rem] [--gy:2.5rem] [--n:3]">
          {(all ? groups : groups.slice(0, 6)).map((grp, i) => (
            <li key={grp.key || `sem-evento-${i}`}>
              <button type="button" onClick={() => open(grp)} className="group block w-full cursor-zoom-in text-center">
                <span className="relative block pt-3">
                  {/* Bordas de outras fotos aparecendo atrás: tem mais coisa ali dentro. */}
                  {grp.items.length > 1 && (
                    <span aria-hidden>
                      <span className="absolute inset-x-7 top-0 h-8 rounded-t-xl bg-foreground/15" />
                      <span className="absolute inset-x-3.5 top-1.5 h-8 rounded-t-xl bg-foreground/30" />
                    </span>
                  )}
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-surface-2">
                    <Image src={grp.items[0].image} alt="" fill sizes="380px" className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]" />
                    {grp.items.length > 1 && (
                      <span className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-background/85 px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors duration-200 group-hover:bg-accent">
                        <i className="fa-regular fa-images" aria-hidden />
                        <T pt={`Ver ${grp.items.length} fotos`} en={`See ${grp.items.length} photos`} />
                      </span>
                    )}
                  </span>
                </span>
                <span className="mt-4 block text-lg font-medium leading-snug tracking-[-0.015em] text-balance">
                  <EventName g={grp} />
                </span>
                <span className="mt-1 flex justify-center gap-4 text-[0.95rem] text-muted">
                  {grp.eventDate && <span>{formatEventDate(grp.eventDate, lang)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {groups.length > 6 && (
          <div className="mt-10 flex justify-center">
            <button type="button" className="btn btn-ghost gap-2.5" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? <T pt="Mostrar menos" en="Show less" /> : <T pt={`Ver todos os ${groups.length} eventos`} en={`See all ${groups.length} events`} />}
              <i className={`fa-solid fa-chevron-${all ? "up" : "down"} text-sm`} aria-hidden />
            </button>
          </div>
        )}
      </div>

      {/* Celular: baralho pra passar com o dedo; toque abre o álbum. */}
      <ul className="rail gap-5 px-[calc(50vw-min(39vw,12rem))] pb-3 pt-4 lg:hidden">
        {groups.map((grp, gi) => (
          <li key={grp.key || `sem-evento-${gi}`} className="w-[78vw] max-w-sm shrink-0 snap-center">
            <button type="button" onClick={() => open(grp)} className="block w-full text-center transition-transform duration-150 active:scale-[0.98]">
              <span className="relative block aspect-[4/3]">
                {grp.items[1] && (
                  <span aria-hidden className="absolute inset-1 rotate-[3.5deg] rounded-lg bg-[#d5cec3] p-2">
                    <span className="relative block h-full overflow-hidden rounded-[3px]">
                      <Image src={grp.items[1].image} alt="" fill sizes="78vw" className="object-cover brightness-50" />
                    </span>
                  </span>
                )}
                <span className="absolute inset-0 rounded-lg bg-[#f1ede5] p-2 shadow-xl shadow-black/50" style={{ transform: `rotate(${gi % 2 ? 0.8 : -1.2}deg)` }}>
                  <Tape />
                  <span className="relative block h-full overflow-hidden rounded-[3px] bg-surface-2">
                    <Image src={grp.items[0].image} alt="" fill sizes="78vw" className="object-cover" />
                  </span>
                </span>
              </span>
              <span className="mt-5 block text-lg font-semibold leading-snug tracking-[-0.02em] text-balance">
                <EventName g={grp} />
              </span>
              <span className="mt-1 flex justify-center gap-4 text-[0.95rem] text-muted">
                {grp.eventDate && <span>{formatEventDate(grp.eventDate, lang)}</span>}
                <span className="text-muted">
                  <Count n={grp.items.length} />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Viewer open={viewer.open} onClose={viewer.hide} {...(viewer.item || {})} />
    </section>
  );
}
