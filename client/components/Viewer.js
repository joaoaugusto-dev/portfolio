"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Dialog from "./Dialog";
import { T, useLang } from "./I18n";

// Visor de fotos e certificados. A rolagem lateral é a do próprio aparelho
// (scroll-snap), então o arrasto no celular tem a inércia certa de graça.
// items: [{ id, src, pt, en }]
export default function Viewer({ open, onClose, items = [], start = 0, title }) {
  const { lang } = useLang();
  return (
    <Dialog open={open} onClose={onClose} label={title} sheet={false} className="h-dvh w-screen">
      {/* Desmonta fechado: um álbum de 39 fotos não fica pendurado na página. */}
      {items.length > 0 && <Strip key={`${items[0].id}-${start}-${open}`} {...{ items, start, title, onClose, lang, open }} />}
    </Dialog>
  );
}

function Strip({ items, start, title, onClose, lang, open }) {
  const rail = useRef(null);
  const thumbs = useRef(null);
  const swipe = useRef(null);
  const [at, setAt] = useState(start);

  useEffect(() => {
    const r = rail.current;
    r.scrollTo({ left: start * r.clientWidth, behavior: "instant" });
    r.focus({ preventScroll: true }); // senão o foco fica no fechar e as setas não chegam aqui
  }, [start]);

  useEffect(() => {
    const el = thumbs.current?.children[at];
    if (el) thumbs.current.scrollTo({ left: el.offsetLeft - thumbs.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [at]);

  const go = (i, behavior = "smooth") =>
    rail.current.scrollTo({ left: Math.max(0, Math.min(items.length - 1, i)) * rail.current.clientWidth, behavior });

  function onKey(e) {
    // Teclado não espera animação.
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to, "instant");
  }

  const cur = items[at];
  const many = items.length > 1;
  const arrow =
    "absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-[#0c0b0c]/75 text-foreground transition-[background-color,transform] duration-200 hover:bg-accent active:scale-95 disabled:pointer-events-none disabled:opacity-0 md:flex";

  return (
    <div onKeyDown={onKey} className="flex h-full flex-col bg-[#0a090a] md:bg-transparent">
      <p className="shrink-0 truncate py-6 pl-5 pr-20 text-base font-medium md:px-20 md:text-center">{title}</p>
      <div className="relative min-h-0 flex-1">
        <div
          ref={rail}
          tabIndex={0}
          aria-label={title}
          className="rail h-full touch-pan-x outline-none"
          onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          onClick={(e) => e.target.tagName !== "IMG" && matchMedia("(hover: hover)").matches && onClose()}
          onPointerDown={(e) => (swipe.current = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null)}
          onPointerUp={(e) => {
            const s = swipe.current;
            if (s && e.clientY - s.y > 90 && Math.abs(e.clientX - s.x) < 60) onClose();
          }}
        >
          {items.map((it, i) => (
            <figure key={it.id} className="relative h-full w-full shrink-0 snap-center snap-always">
              {open && Math.abs(i - at) < 3 && (
                <Image src={it.src} alt={(lang === "en" ? it.en : it.pt) || it.pt || `${title} ${i + 1}`} fill sizes="100vw" loading="eager" draggable={false} className="object-contain md:!px-20" />
              )}
            </figure>
          ))}
        </div>
        {many && (
          <>
            <button type="button" className={`${arrow} left-4`} disabled={at === 0} onClick={() => go(at - 1)} aria-label={lang === "en" ? "Previous" : "Anterior"}>
              <i className="fa-solid fa-chevron-left" aria-hidden />
            </button>
            <button type="button" className={`${arrow} right-4`} disabled={at === items.length - 1} onClick={() => go(at + 1)} aria-label={lang === "en" ? "Next" : "Próxima"}>
              <i className="fa-solid fa-chevron-right" aria-hidden />
            </button>
          </>
        )}
      </div>
      <div className="shrink-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 text-center">
        <p className="min-h-6 text-base text-foreground">
          {cur && (cur.pt || cur.en) && <T pt={cur.pt} en={cur.en || cur.pt} />}
        </p>
        {many && (
          <>
            <p className="mt-1 text-sm tabular-nums text-muted" aria-live="polite">
              <T pt={`${at + 1} de ${items.length}`} en={`${at + 1} of ${items.length}`} />
            </p>
            <div ref={thumbs} className="rail mx-auto mt-3 max-w-3xl gap-1.5 !snap-none">
              {items.map((it, i) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => go(i, Math.abs(i - at) > 3 ? "instant" : "smooth")}
                  aria-label={lang === "en" ? `Photo ${i + 1}` : `Foto ${i + 1}`}
                  aria-current={i === at}
                  className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md opacity-45 transition-opacity duration-200 first:ml-auto last:mr-auto hover:opacity-100 aria-[current=true]:opacity-100"
                >
                  {open && <Image src={it.src} alt="" fill sizes="96px" className="object-cover" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
