"use client";
import Contributions from "./Contributions";
import { T } from "./I18n";

export default function Timeline({ items = [], calendar }) {
  if (!items.length) return null;

  const subs = (id) => items.filter((s) => s.parentId === id);
  const mains = items.filter((it) => !it.parentId);

  return (
    <section id="jornada" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Jornada" en="Journey" />
          </h2>
        </div>

        {calendar && <Contributions {...calendar} />}

        <ol className="mx-auto max-w-3xl space-y-10 md:space-y-12">
          {mains.map((item) => (
            <li key={item.id}>
              <div className={`mb-4 h-1.5 rounded-full ${item.live ? "bg-accent-2" : "bg-accent"}`} />
              <Entry item={item} />
              {subs(item.id).length > 0 && (
                <div className="mt-6 grid gap-4">
                  {subs(item.id).map((s) => (
                    <Entry key={s.id} item={s} small />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Entry({ item, small }) {
  return (
    <div className={`text-center ${small ? "rounded-2xl bg-surface p-5 md:p-6" : ""}`}>
      <p className="flex items-center justify-center gap-3 text-base text-tint">
        <i className={item.icon} aria-hidden />
        <T pt={item.periodPt} en={item.periodEn} />
        {item.live && (
          <span className="flex items-center gap-2 text-foreground">
            <span className="h-2 w-2 rounded-full bg-horizon" style={{ animation: "pulseRing 2.2s ease-out infinite" }} />
            <T pt="Agora" en="Now" />
          </span>
        )}
      </p>
      <h3 className={`mt-1.5 font-semibold text-balance ${small ? "text-lg leading-snug tracking-[-0.015em]" : "text-xl leading-tight tracking-[-0.025em] md:text-3xl"}`}>
        <T pt={item.titlePt} en={item.titleEn} />
      </h3>
      <p className={`mt-1.5 text-base text-foreground/85 ${small ? "" : "md:text-lg"}`}>
        <T pt={item.schoolPt} en={item.schoolEn} />
      </p>
      {(item.notePt || item.noteEn) && (
        <p className="mt-1 whitespace-pre-line text-base text-balance text-muted">
          <T pt={item.notePt} en={item.noteEn} />
        </p>
      )}
      {item.tags?.length > 0 && (
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {item.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-accent/20 px-3 py-1 text-sm text-foreground">
              {tag}
            </li>
          ))}
        </ul>
      )}
      {item.pdfUrl && (
        <a href={item.pdfUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2.5 text-base font-medium text-accent-2">
          <i className="fa-solid fa-file-pdf" aria-hidden />
          <span className="link">
            <T pt="Ver PDF" en="View PDF" />
          </span>
        </a>
      )}
    </div>
  );
}
