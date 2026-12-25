"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Star from "./Star";
import Viewer from "./Viewer";
import { useDialog } from "./Dialog";
import { T, useLang } from "./I18n";
import { sortGalleryByDate, groupByEvent, formatEventDate } from "@/lib/gallerySort";

// Pilha na mesa: a foto da frente quase reta, as de trás abrindo em leque.
const FAN = [
  { rotate: -2, x: "0%", y: "0%" },
  { rotate: 6, x: "9%", y: "-7%" },
  { rotate: -8, x: "-9%", y: "-4%" },
  { rotate: 11, x: "4%", y: "9%" },
];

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
  const [active, setActive] = useState(0);
  const viewer = useDialog();
  const reduced = useReducedMotion();
  const { lang } = useLang();
  const groups = useMemo(() => groupByEvent(sortGalleryByDate(items)), [items]);

  if (!groups.length) return null;
  const g = groups[Math.min(active, groups.length - 1)];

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

      {/* Desktop: a mesa no centro mostra, a lista embaixo escolhe. */}
      <div className="wrap hidden lg:block">
        <div className="relative">
          <button
            type="button"
            onClick={() => open(g)}
            aria-hidden
            tabIndex={-1}
            className="group mx-auto block w-[min(28rem,48svh)] cursor-zoom-in pt-4"
          >
            <span className="relative block aspect-[4/3]">
              <AnimatePresence initial={false}>
                {g.items
                  .slice(0, 4)
                  .map((it, i) => (
                    <motion.span
                      key={it.id}
                      className="absolute inset-0"
                      style={{ zIndex: 10 - i }}
                      initial={reduced ? { opacity: 0, ...FAN[i] } : { opacity: 0, rotate: FAN[i].rotate + 16, x: "38%", y: "14%" }}
                      animate={{ opacity: 1, ...FAN[i] }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, rotate: FAN[i].rotate - 14, x: "-34%", y: "8%", transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] } }}
                      transition={{ type: "spring", duration: 0.6, bounce: 0.18, delay: (3 - i) * 0.035 }}
                    >
                      <span className="absolute inset-0 rounded-lg bg-[#f1ede5] p-2.5 shadow-2xl shadow-black/60">
                        {i === 0 && <Tape />}
                        <span className="relative block h-full overflow-hidden rounded-[3px] bg-surface-2">
                          <Image src={it.image} alt="" fill sizes="560px" className="object-cover" />
                          {i > 0 && <span className="absolute inset-0 bg-background/45" />}
                        </span>
                      </span>
                    </motion.span>
                  ))
                  .reverse()}
              </AnimatePresence>
            </span>
            <span className="mt-11 flex items-center justify-center gap-2.5 text-base text-foreground">
              <span className="link">
                <T pt="Ver" en="See" /> <Count n={g.items.length} />
              </span>
              <i className="fa-solid fa-up-right-and-down-left-from-center text-xs text-muted" aria-hidden />
            </span>
          </button>
          {/* A primeira foto de cada evento já vem na memória: o embaralhar não pisca. */}
          <span aria-hidden className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0">
            {groups.map((grp) => (
              <Image key={grp.items[0].id} src={grp.items[0].image} alt="" width={560} height={420} sizes="560px" />
            ))}
          </span>
        </div>

        <ul className="cards mx-auto mt-6 max-w-6xl [--gx:1.5rem] [--gy:0.25rem] [--n:3]">
          {groups.map((grp, i) => {
            const on = i === active;
            return (
              <li key={grp.key || `sem-evento-${i}`}>
                <button
                  type="button"
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => open(grp)}
                  className={`relative block w-full px-2 pb-2 pt-5 text-center transition-colors duration-200 ${on ? "text-foreground" : "text-muted"}`}
                >
                  <Star className={`absolute left-1/2 top-1 -ml-1.5 h-3 w-3 text-accent-2 transition-[opacity,transform] duration-300 ${on ? "opacity-100" : "rotate-90 opacity-0"}`} />
                  <span className="block text-lg font-medium leading-snug tracking-[-0.015em] text-balance">
                    <EventName g={grp} />
                  </span>
                  <span className="mt-0.5 block text-[0.95rem]">{grp.eventDate && formatEventDate(grp.eventDate, lang)}</span>
                </button>
              </li>
            );
          })}
        </ul>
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
