"use client";
import { useRef } from "react";
import Image from "next/image";
import Viewer from "./Viewer";
import { useDialog } from "./Dialog";
import { T, useLang } from "./I18n";

// Certificados num trilho: no celular um por vez, no centro; no desktop, três
// colunas iguais. Passa com o dedo, com a roda lateral ou pelas setas embaixo.
export default function Courses({ courses = [] }) {
  const rail = useRef(null);
  const viewer = useDialog();
  const { lang } = useLang();

  if (!courses.length) return null;

  const withImage = courses.filter((c) => c.image);
  const open = (c) =>
    viewer.show({
      start: withImage.indexOf(c),
      title: lang === "en" ? "Certificates" : "Certificados",
      items: withImage.map((x) => ({ id: x.id, src: x.image, pt: x.titlePt, en: x.titleEn })),
    });
  const go = (d) => {
    const r = rail.current;
    r.scrollBy({ left: d * (r.children[1]?.offsetLeft - r.children[0].offsetLeft || r.clientWidth), behavior: "smooth" });
  };
  const arrow =
    "flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-foreground transition-[background-color,transform] duration-200 hover:bg-accent active:scale-95";

  return (
    <section id="cursos" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Cursos Complementares" en="Complementary Courses" />
          </h2>
        </div>

        <ul ref={rail} className="rail gap-5 max-md:mx-[calc(50%-50vw)] max-md:px-[11vw] md:gap-8 [--n:2] lg:[--n:3]">
        {courses.map((c) => (
            <li key={c.id} className="shrink-0 text-center max-md:w-[78vw] max-md:snap-center md:w-[calc((100%-2rem*(var(--n)-1))/var(--n))] md:snap-start">
              {c.image && (
                <button
                  type="button"
                  onClick={() => open(c)}
                  aria-label={lang === "en" ? `Open certificate: ${c.titleEn}` : `Ampliar certificado: ${c.titlePt}`}
                  className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-xl bg-surface-2 transition-transform duration-150 active:scale-[0.985]"
                >
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(max-width: 767px) 80vw, 33vw"
                    className="object-cover object-top transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]"
                  />
                </button>
              )}
              <h3 className="mt-4 text-lg font-semibold leading-snug tracking-[-0.02em] text-balance md:text-xl md:leading-snug">
                <T pt={c.titlePt} en={c.titleEn} />
              </h3>
              <p className="mt-1.5 text-[0.95rem] text-tint">
                {c.platform}
                {c.platform && c.durationPt && ", "}
                <T pt={c.durationPt} en={c.durationEn} />
              </p>
              <p className="mt-2.5 text-[0.95rem] leading-relaxed text-foreground/80 text-pretty">
                <T pt={c.descPt} en={c.descEn} />
              </p>
            </li>
          ))}
          </ul>

        {courses.length > 1 && (
          <div className={`mt-6 flex justify-center gap-3 md:mt-8 ${courses.length > 3 ? "" : "lg:hidden"}`}>
            <button type="button" onClick={() => go(-1)} aria-label={lang === "en" ? "Previous" : "Anterior"} className={arrow}>
              <i className="fa-solid fa-chevron-left text-sm" aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={lang === "en" ? "Next" : "Próximo"} className={arrow}>
              <i className="fa-solid fa-chevron-right text-sm" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <Viewer open={viewer.open} onClose={viewer.hide} {...(viewer.item || {})} />
    </section>
  );
}
