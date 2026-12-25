"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { T, useLang } from "./I18n";
import { skillCats } from "@/lib/skillCats";

// Cada categoria é uma constelação. Os nós andam em zigue-zague pela grade (o CSS
// .starmap cuida disso), então vizinhos na lista são vizinhos na tela em qualquer
// largura e com qualquer quantidade cadastrada. As linhas são medidas do DOM.
const RANK = Object.fromEntries(skillCats.map(([k], i) => [k, i]));

export default function Skills({ tech = [], soft = [] }) {
  const [cat, setCat] = useState("all");
  const reduced = useReducedMotion();
  const { lang } = useLang();
  const box = useRef(null);
  const svg = useRef(null);
  const sim = useRef(null);

  const list = useMemo(
    () => tech.map((t, i) => ({ t, i })).sort((a, b) => (RANK[a.t.cat] ?? 99) - (RANK[b.t.cat] ?? 99) || a.i - b.i).map((x) => x.t),
    [tech],
  );
  // Só oferece filtro que tem alguém dentro.
  const cats = skillCats.filter(([k]) => k === "all" || tech.some((t) => t.cat === k));

  useEffect(() => {
    const root = box.current;
    const els = [...root.querySelectorAll("[data-node]")];
    const segs = [...svg.current.querySelectorAll("line")];
    const nodes = els.map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0 }));
    let raf = 0, held = null;

    function measure() {
      const o = root.getBoundingClientRect();
      nodes.forEach((n) => {
        const icon = n.el.firstElementChild.getBoundingClientRect();
        const all = n.el.getBoundingClientRect();
        n.bx = icon.left - o.left + icon.width / 2 - n.x;
        n.by = icon.top - o.top + icon.height / 2 - n.y;
        n.r = icon.width / 2 + 8;
        n.foot = all.bottom - o.top - n.y + 8 - n.by; // do ícone até embaixo do texto
      });
      draw();
    }
    function draw() {
      for (const l of segs) {
        const a = nodes[+l.dataset.i], b = nodes[+l.dataset.i + 1];
        const ax = a.bx + a.x, ay = a.by + a.y, bx = b.bx + b.x, by = b.by + b.y;
        const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
        // Descendo de linha, a corda sai debaixo do texto em vez de riscá-lo.
        const drop = dy > Math.abs(dx);
        const from = drop ? Math.min(a.foot, d * 0.7) : a.r;
        // Texto comprido quase encosta no nó de baixo: sem espaço, sem risco solto.
        l.style.visibility = d - from - Math.min(b.r, d * 0.25) < 14 ? "hidden" : "";
        l.setAttribute("x1", ax + (dx / d) * from);
        l.setAttribute("y1", ay + (dy / d) * from);
        l.setAttribute("x2", bx - (dx / d) * Math.min(b.r, d * 0.25));
        l.setAttribute("y2", by - (dy / d) * Math.min(b.r, d * 0.25));
      }
    }
    // Molas ligadas: puxar uma estrela arrasta as vizinhas da constelação.
    const linked = new Set(segs.map((l) => +l.dataset.i));
    function step() {
      let moving = !!held;
      nodes.forEach((n, i) => {
        if (n === held?.n) return;
        let fx = -n.x * 0.075, fy = -n.y * 0.075;
        for (const m of [linked.has(i - 1) && nodes[i - 1], linked.has(i) && nodes[i + 1]]) {
          if (!m) continue;
          fx += (m.x - n.x) * 0.055;
          fy += (m.y - n.y) * 0.055;
        }
        n.vx = (n.vx + fx) * 0.86;
        n.vy = (n.vy + fy) * 0.86;
        n.x += n.vx;
        n.y += n.vy;
        if (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.vx) + Math.abs(n.vy) > 0.08) moving = true;
        else n.x = n.y = n.vx = n.vy = 0;
      });
      nodes.forEach((n) => (n.el.style.transform = n.x || n.y ? `translate(${n.x.toFixed(2)}px, ${n.y.toFixed(2)}px)` : ""));
      draw();
      raf = moving ? requestAnimationFrame(step) : 0;
    }
    const kick = () => { raf ||= requestAnimationFrame(step); };

    function down(e) {
      if (reduced || e.button) return;
      const n = nodes.find((k) => k.el.contains(e.target));
      if (!n) return;
      if (e.pointerType !== "mouse") {
        // No toque a página precisa rolar: em vez de arrastar, a corda vibra.
        n.vy += 9;
        return kick();
      }
      e.preventDefault();
      held = { n, x: e.clientX - n.x, y: e.clientY - n.y };
      n.el.setPointerCapture(e.pointerId);
      kick();
    }
    function move(e) {
      if (!held) return;
      // Elástico: quanto mais longe, mais resiste.
      const dx = e.clientX - held.x, dy = e.clientY - held.y, d = Math.hypot(dx, dy) || 1;
      const k = (150 * (1 - Math.exp(-d / 150))) / d;
      held.n.x = dx * k;
      held.n.y = dy * k;
    }
    const up = () => { held = null; };

    const ro = new ResizeObserver(measure);
    ro.observe(root);
    document.fonts?.ready.then(measure);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    sim.current = { measure };
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
    };
  }, [list, lang, reduced]);

  if (!tech.length && !soft.length) return null;

  return (
    <section id="skills" className="section">
      <div className="wrap">
        <div className="head">
          <h2 className="title">
            <T pt="Habilidades" en="Skills" />
          </h2>
          {cats.length > 2 && (
            <div className="flex flex-wrap justify-center gap-1">
              {cats.map(([value, pt, en]) => (
                <button key={value} onClick={() => setCat(value)} data-on={cat === value} aria-pressed={cat === value} className="pill !px-4 !py-2.5 !text-[0.95rem] md:!px-5">
                  {cat === value && (
                    <motion.span
                      layoutId="skill-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-accent"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <T pt={pt} en={en} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div ref={box} className="relative" data-nosky>
          <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {list.slice(0, -1).map((t, i) =>
              t.cat === list[i + 1].cat ? (
                <line
                  key={t.id}
                  data-i={i}
                  strokeWidth={cat === t.cat ? 2 : 1.25}
                  strokeLinecap="round"
                  className="transition-[stroke,stroke-width] duration-300"
                  stroke={cat === t.cat ? "var(--accent-2)" : cat === "all" ? "rgba(170,164,166,.4)" : "rgba(170,164,166,.1)"}
                />
              ) : null,
            )}
          </svg>
          <ul className="starmap">
            {list.map((t) => {
              const off = cat !== "all" && t.cat !== cat;
              return (
                <li key={t.id}>
                  <div
                    data-node
                    className={`group flex select-none flex-col items-center text-center transition-opacity duration-300 md:cursor-grab md:active:cursor-grabbing ${off ? "opacity-25" : ""}`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center text-[1.9rem] text-tint transition-[color,scale] duration-300 ease-[var(--ease-out)] group-hover:scale-110 group-hover:text-foreground md:h-14 md:w-14 md:text-[2.5rem]">
                      <i className={t.icon} aria-hidden />
                    </span>
                    <span className="mt-1 text-base font-semibold leading-tight md:text-lg">{t.name}</span>
                    <span className="mt-0.5 max-w-[11rem] text-sm leading-snug text-muted">
                      <T pt={t.pt} en={t.en} />
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {soft.length > 0 && (
          <div className="mt-14 text-center md:mt-24">
            <h3 className="text-xl font-semibold leading-tight tracking-[-0.02em] md:text-3xl">
              <T pt="Habilidades Interpessoais" en="Soft Skills" />
            </h3>
            <ul className="mx-auto mt-4 flex max-w-4xl flex-wrap justify-center gap-x-6 gap-y-2 md:mt-6 md:gap-x-9 md:gap-y-3">
              {soft.map((s) => (
                <li key={s.id} className="flex items-center gap-2.5 text-base md:text-lg">
                  <i className={`${s.icon} text-sm text-muted`} aria-hidden />
                  <T pt={s.pt} en={s.en} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
