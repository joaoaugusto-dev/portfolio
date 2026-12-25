"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Viewer from "./Viewer";
import { useDialog } from "./Dialog";
import { T, useLang } from "./I18n";
import { months, duration, monthName, sortExperience } from "@/lib/experience";

export default function Experience({ items = [] }) {
  const viewer = useDialog();
  if (!items.length) return null;

  return (
    <section id="experiencia" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Experiência Profissional" en="Professional Experience" />
          </h2>
        </div>
        <ol className="mx-auto max-w-3xl space-y-4">
          {sortExperience(items).map((x) => (
            <Item key={x.id} x={x} viewer={viewer} />
          ))}
        </ol>
      </div>
      <Viewer open={viewer.open} onClose={viewer.hide} {...(viewer.item || {})} />
    </section>
  );
}

function Item({ x, viewer }) {
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const en = lang === "en";
  const role = (en && x.roleEn) || x.rolePt;
  const place = (en && x.placeEn) || x.placePt;
  const desc = (en && x.descEn) || x.descPt;
  const skills = x.skills || [];
  const photos = x.photos || [];
  const text = useRef(null);
  const [clipped, setClipped] = useState(false);
  // Mede o corte de verdade: depende da largura da tela e das quebras de linha.
  useEffect(() => {
    const el = text.current;
    if (!el || open) return;
    const ro = new ResizeObserver(() => setClipped(el.scrollHeight > el.clientHeight + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [desc, open]);
  const long = clipped || skills.length > 4;
  const zoom = (start) =>
    viewer.show({ start, title: x.company, items: photos.map((src, i) => ({ id: `${x.id}-${i}`, src, pt: x.company, en: x.company })) });

  return (
    <li className="flex gap-4 rounded-2xl bg-surface p-5 md:gap-5 md:p-7">
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white md:h-14 md:w-14">
        {x.logo ? <Image src={x.logo} alt="" fill sizes="56px" className="object-contain p-1" /> : <i className="fa-solid fa-briefcase text-background" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-semibold leading-snug tracking-[-0.015em] md:text-xl">{role}</h3>
        <p className="text-base text-foreground/90">{x.company}</p>
        <p className="text-[0.95rem] text-muted">
          {monthName(x.start, lang)} - {x.end ? monthName(x.end, lang) : en ? "Present" : "o momento"} · {duration(months(x.start, x.end), lang)}
          {!x.end && <span className="ml-2 inline-block rounded-full bg-accent/25 px-2 py-0.5 text-xs text-foreground"><T pt="Atual" en="Current" /></span>}
        </p>
        {place && <p className="text-[0.95rem] text-muted">{place}</p>}

        {desc && <p ref={text} className={`mt-3 whitespace-pre-line text-base leading-relaxed text-foreground/80 ${open ? "" : "line-clamp-3"}`}>{desc}</p>}

        {x.linkUrl && (
          <a href={x.linkUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-accent-2">
            <i className="fa-solid fa-arrow-up-right-from-square text-sm" aria-hidden />
            <span className="link">{x.linkLabel || x.linkUrl.replace(/^https?:\/\/(www\.)?/, "")}</span>
          </a>
        )}

        {photos.length > 0 && (
          <div className="mt-3 flex gap-2">
            {photos.slice(0, 3).map((src, i) => (
              <button key={src} type="button" onClick={() => zoom(i)} aria-label={en ? `Open photo ${i + 1}` : `Ampliar foto ${i + 1}`} className="relative aspect-[4/3] w-24 cursor-zoom-in overflow-hidden rounded-lg bg-surface-2 md:w-32">
                <Image src={src} alt="" fill sizes="128px" className="object-cover object-[50%_30%]" />
                {i === 2 && photos.length > 3 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-background/70 text-lg font-semibold">+{photos.length - 3}</span>
                )}
              </button>
            ))}
          </div>
        )}

        {skills.length > 0 && (
          <p className="mt-3 text-[0.95rem] text-tint">
            <i className="fa-regular fa-gem mr-2" aria-hidden />
            {(open ? skills : skills.slice(0, 4)).join(", ")}
            {!open && skills.length > 4 && <T pt={` e mais ${skills.length - 4}`} en={` and ${skills.length - 4} more`} />}
          </p>
        )}

        {long && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 min-h-8 text-[0.95rem] text-muted">
            <span className="link">{open ? <T pt="ver menos" en="show less" /> : <T pt="ver mais" en="show more" />}</span>
          </button>
        )}
      </div>
    </li>
  );
}
