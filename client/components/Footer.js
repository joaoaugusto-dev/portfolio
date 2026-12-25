"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { T, useLang } from "./I18n";
import { tx } from "@/lib/siteText";
import { sky, clock } from "@/lib/sky/store";
import { moon, moonName, sunAlt, sunriseAz } from "@/lib/sky/astro";
import { FAR, NEAR, RIDGE_FROM } from "@/lib/sky/ridge";
import { BODY, LEGS, EYE } from "@/lib/sky/capybara";
import dynamic from "next/dynamic";

// O minijogo só é baixado por quem encontra a capivara.
const Abduction = dynamic(() => import("./Abduction"), { ssr: false });

// 130 graus de horizonte em 1300 unidades. A altura é exagerada 4x: a Serra vista
// da cidade tem uns 3 graus, que na tela dariam um risco.
const W = 1300;
const H = 200;
const yAt = (v, base) => base - (v / 100) * 40;
const path = (vals, base) => `M0 ${H}` + vals.map((v, i) => `L${i * 5} ${yAt(v, base).toFixed(1)}`).join("") + `L${W} ${H}Z`;
const FAR_D = path(FAR, 172);
const NEAR_D = path(NEAR, 186);
const nearY = (x) => {
  const i = Math.max(0, Math.min(NEAR.length - 2, Math.floor(x / 5)));
  const k = x / 5 - i;
  return yAt(NEAR[i] * (1 - k) + NEAR[i + 1] * k, 186);
};

export default function Footer({ texts, game }) {
  const name = tx(texts, "footer.name", "João Augusto de Freitas");
  const rights = tx(texts, "footer.rights", "Todos os direitos reservados.", "All rights reserved.");
  const root = useRef(null);
  const [playing, setPlaying] = useState(false);
  const isHome = usePathname() === "/";

  // Brilho conforme o sol de verdade: tímido de madrugada, cheio perto do nascer.
  useEffect(() => {
    const paint = () => {
      const t = sky.now();
      const el = root.current;
      el?.style.setProperty("--glow", Math.max(0.72, Math.min(1, 1 + sunAlt(t) / 60)).toFixed(2));
      const wide = innerWidth >= 768;
      const x = 50 + ((sunriseAz(t) - (RIDGE_FROM + 65)) / (wide ? 130 : 60)) * 100;
      el?.style.setProperty("--sun", `${Math.max(12, Math.min(88, x)).toFixed(1)}%`);
    };
    paint();
    return sky.subscribe(paint);
  }, []);

  return (
    <footer className="relative">
      <div ref={root} className="dawn">
        <div className="dawn-glow" aria-hidden />
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="ridge" aria-hidden>
          <path d={FAR_D} fill="#2c1b2d" />
          {isHome && !playing && <Capybara onFind={() => setPlaying(true)} />}
          <path d={NEAR_D} fill="var(--ridge)" />
        </svg>
        {playing && <Abduction onClose={() => setPlaying(false)} link={game?.link} title={game?.title} />}
      </div>

      {/* pb extra no celular: a barra de navegação flutua por cima do rodapé. */}
      <div className="bg-[var(--ridge)] pb-32 pt-4 text-base text-muted lg:pb-10">
        <div className="wrap flex flex-col items-center gap-5 text-center">
          <a
            href="#top"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-foreground transition-[background-color,transform] duration-200 hover:bg-accent active:scale-95"
          >
            <i className="fa-solid fa-arrow-up" aria-hidden />
            <span className="sr-only">
              <T pt="Voltar ao topo" en="Back to top" />
            </span>
          </a>
          <SkyClock />
          <p className="text-[0.95rem]">
            &copy; {new Date().getFullYear()} <T pt={name.pt} en={name.en || name.pt} />. <T pt={rights.pt} en={rights.en} />
          </p>
        </div>
      </div>
    </footer>
  );
}

const MIN = 60e3;

// A hora no rodapé é uma alça: arrastar gira o céu do fundo.
function SkyClock() {
  const { lang } = useLang();
  const [now, setNow] = useState(null); // null no servidor: a página é cacheada
  const drag = useRef(null);

  useEffect(() => {
    const tick = () => setNow(sky.now());
    tick();
    const id = setInterval(tick, 15e3);
    const un = sky.subscribe(tick);
    return () => {
      clearInterval(id);
      un();
    };
  }, []);

  if (!now) return <p className="min-h-[3.25rem]" />;

  const moved = Math.abs(sky.offset()) > MIN;
  const time = clock(now, lang);
  const day = clock(now, lang, { day: "numeric", month: "long" });
  const m = moonName(moon(now).phase)[lang === "en" ? 1 : 0].toLowerCase();
  const turn = (min) => sky.setOffset(sky.offset() + min * MIN);

  function onKey(e) {
    const d = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 180, PageDown: -180 }[e.key];
    if (d) {
      e.preventDefault();
      turn(d);
    } else if (e.key === "Home" || e.key === "Escape") sky.setOffset(0);
  }

  return (
    <div className="max-w-xl leading-relaxed">
      <p>
        <T pt="O céu deste site é o de São João da Boa Vista," en="The sky on this site is the one over São João da Boa Vista," />{" "}
        <span
          role="slider"
          tabIndex={0}
          aria-label={lang === "en" ? "Time of the sky" : "Hora do céu"}
          aria-valuemin={-720}
          aria-valuemax={720}
          aria-valuenow={Math.round(sky.offset() / MIN)}
          aria-valuetext={`${day}, ${time}`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, from: sky.offset() };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => drag.current && sky.setOffset(drag.current.from + (e.clientX - drag.current.x) * 2 * MIN)}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          className="-my-2 inline-block cursor-ew-resize touch-none select-none whitespace-nowrap py-2 font-medium tabular-nums text-foreground underline decoration-accent-2/50 decoration-dotted underline-offset-4"
        >
          {moved && `${day}, `}
          {time}
        </span>
        .{" "}
        {moved && (
          <button type="button" onClick={() => sky.setOffset(0)} className="min-h-8 text-accent-2">
            <span className="link">
              <T pt="Voltar para agora" en="Back to now" />
            </span>
          </button>
        )}
      </p>
      <p>
        <T pt={`O anel da minha foto é a Lua de hoje: ${m}.`} en={`The ring around my photo is tonight's moon: ${m}.`} />
      </p>
    </div>
  );
}

// Uma capivara do tamanho de um grão anda na crista do morro. Quem clica, descobre.
function Capybara({ onFind }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    const legs = el.querySelectorAll("[data-leg]");
    let raf = 0, x = 560, dir = 1, pause = 0, last = 0;
    const put = (t) => {
      const slope = (nearY(x + 6) - nearY(x - 6)) / 12;
      el.setAttribute("transform", `translate(${x} ${nearY(x) - 9.6}) rotate(${Math.atan(slope) * 57}) scale(${0.62 * dir} .62) translate(-16 0)`);
      const walking = t > pause;
      legs.forEach((l, i) => l.setAttribute("transform", walking ? `rotate(${Math.sin(t / 130 + i * 2.1) * 16} ${LEGS[i][0]} ${LEGS[i][1]})` : ""));
    };
    const step = (t) => {
      const dt = Math.min(50, t - (last || t));
      last = t;
      if (t > pause) {
        x += dir * dt * 0.0075;
        if (x > 780 || x < 520) dir *= -1;
        if (Math.random() < 0.0012) pause = t + 1500 + Math.random() * 3000; // para pra pastar
      }
      put(t);
      raf = requestAnimationFrame(step);
    };
    put(0);
    if (reduced) return;
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(step);
    });
    io.observe(el.ownerSVGElement);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [reduced]);

  return (
    <g ref={ref} data-nosky data-capivara onClick={onFind} fill="var(--ridge)" className="cursor-pointer">
      <rect x="-14" y="-24" width="60" height="50" fill="transparent" />
      <path d={BODY} />
      {LEGS.map(([lx, ly], i) => (
        <rect key={i} data-leg x={lx - 1.1} y={ly - 1} width="2.4" height="5.6" rx="1" />
      ))}
      <circle cx={EYE[0]} cy={EYE[1]} r=".7" fill="var(--dawn-3)" />
    </g>
  );
}
