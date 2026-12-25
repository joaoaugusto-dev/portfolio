"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { useLang } from "./I18n";
import { siderealDeg, altAz, camera } from "@/lib/sky/astro";
import { sky } from "@/lib/sky/store";

// O fundo do site é o céu de verdade sobre São João da Boa Vista, olhando pro
// leste, na hora em que a página abriu. Fixo: não se move com a rolagem.
// Uma camada só, em canvas 2D, que para de desenhar quando nada muda.

const HOUR = 3600e3;
const TINT = (bv) => (bv < 2 ? "214,204,255" : bv < 8 ? "243,240,249" : bv < 14 ? "240,200,214" : "244,186,150");
const NAV_SAFE = "a,button,input,textarea,select,label,dialog,summary,[role=button],[role=slider],[data-nosky]";

const load = () => {
  try { return new Set(JSON.parse(localStorage.getItem("ceu") || "[]")); } catch { return new Set(); }
};
const save = (set) => {
  try { localStorage.setItem("ceu", JSON.stringify([...set])); } catch { }
};

export default function Sky() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { lang } = useLang();
  const isHome = usePathname() === "/";
  const [label, setLabel] = useState(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    const still = document.createElement("canvas"); // estrelas paradas, desenhadas uma vez
    const trail = document.createElement("canvas"); // rastro da abertura
    const sctx = still.getContext("2d");
    const tctx = trail.getContext("2d");
    const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

    let stars = [], cons = [], bright = [];
    let w = 0, h = 0, dpr = 1, project = null;
    let raf = 0, dead = false, introT0 = 0, trailA = 0, lastPointer = 0, labelTimer = 0;
    let rings = [], meteors = [];
    const pointer = { x: -999, y: -999 };
    const found = isHome ? load() : new Set();
    const drawing = new Map(); // id -> início do traço

    function place(ms) {
      const lst = siderealDeg(ms);
      for (const s of stars) {
        const { alt, az } = altAz(s.ra, s.de, lst);
        const p = alt > -2 ? project(alt, az) : null;
        s.px = s.x; s.py = s.y;
        s.on = !!p && p[0] > -40 && p[0] < w + 40 && p[1] > -40 && p[1] < h + 10;
        if (p) { s.x = p[0]; s.y = p[1]; }
      }
    }

    function paintStill() {
      sctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!s.on) continue;
        if (s.r > 1.9) {
          const g = sctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 6);
          g.addColorStop(0, `rgba(${s.c},.42)`);
          g.addColorStop(0.35, `rgba(${s.c},.09)`);
          g.addColorStop(1, `rgba(${s.c},0)`);
          sctx.fillStyle = g;
          sctx.fillRect(s.x - s.r * 6, s.y - s.r * 6, s.r * 12, s.r * 12);
        }
        sctx.fillStyle = `rgba(${s.c},${s.a})`;
        sctx.beginPath();
        sctx.arc(s.x, s.y, s.r, 0, 6.2832);
        sctx.fill();
      }
    }

    function lines(c, alpha, p = 1) {
      ctx.strokeStyle = `rgba(232,226,218,${alpha})`;
      ctx.lineWidth = 1;
      for (const l of c.l) {
        const upto = p * (l.length - 1);
        ctx.beginPath();
        for (let i = 0; i < l.length; i++) {
          const s = stars[l[i]];
          if (i > Math.ceil(upto)) break;
          if (i === 0) ctx.moveTo(s.x, s.y);
          else {
            const prev = stars[l[i - 1]];
            const k = Math.min(1, upto - (i - 1));
            if (!s.on && !prev.on) ctx.moveTo(s.x, s.y);
            else ctx.lineTo(prev.x + (s.x - prev.x) * k, prev.y + (s.y - prev.y) * k);
          }
        }
        ctx.stroke();
      }
    }

    function frame(t) {
      raf = 0;
      let busy = false;

      // Abertura: o céu gira de quatro horas atrás até agora, deixando rastro.
      if (introT0) {
        const p = Math.min(1, (t - introT0) / 2600);
        const e = 1 - Math.pow(1 - p, 4);
        place(sky.now() - (1 - e) * 4 * HOUR);
        tctx.globalCompositeOperation = "destination-out";
        tctx.fillStyle = "rgba(0,0,0,.045)";
        tctx.fillRect(0, 0, w, h);
        tctx.globalCompositeOperation = "source-over";
        for (const s of stars) {
          if (!s.on || s.px === undefined || Math.abs(s.x - s.px) > 80) continue;
          tctx.strokeStyle = `rgba(${s.c},${s.a * 0.55})`;
          tctx.lineWidth = s.r * 0.9;
          tctx.beginPath();
          tctx.moveTo(s.px, s.py);
          tctx.lineTo(s.x, s.y);
          tctx.stroke();
        }
        paintStill();
        trailA = 1;
        busy = true;
        if (p === 1) introT0 = 0;
      } else if (trailA > 0) {
        trailA = Math.max(0, trailA - 0.018);
        busy = true;
      }

      ctx.clearRect(0, 0, w, h);
      if (trailA > 0) {
        ctx.globalAlpha = trailA;
        ctx.drawImage(trail, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(still, 0, 0, w, h);

      for (const c of cons) {
        if (!found.has(c.id)) continue;
        const t0 = drawing.get(c.id);
        if (t0 === undefined) { lines(c, 0.2); continue; }
        const p = Math.min(1, (t - t0) / 900);
        const glow = Math.max(0.2, 0.85 - Math.max(0, t - t0 - 2200) / 2400);
        lines(c, glow, 1 - Math.pow(1 - p, 3));
        if (glow > 0.2) busy = true;
        else drawing.delete(c.id);
      }

      // Teia até o ponteiro: liga o cursor às estrelas mais próximas.
      if (mouse && t - lastPointer < 2500 && pointer.x > 0) {
        const fade = 1 - Math.max(0, t - lastPointer - 1500) / 1000;
        const near = [];
        for (const s of stars) {
          if (!s.on || s.m > 42) continue;
          const d = Math.hypot(s.x - pointer.x, s.y - pointer.y);
          if (d < 170) near.push([d, s]);
        }
        near.sort((a, b) => a[0] - b[0]);
        for (const [d, s] of near.slice(0, 6)) {
          ctx.strokeStyle = `rgba(232,226,218,${0.42 * (1 - d / 170) * fade})`;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
        busy = true;
      }

      if (mouse && !reduced) {
        for (const s of bright) {
          if (!s.on) continue;
          const k = 0.5 + 0.5 * Math.sin(t / 700 + s.x * 13.7);
          ctx.fillStyle = `rgba(${s.c},${0.35 * k})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * (1 + k * 0.7), 0, 6.2832);
          ctx.fill();
        }
        busy = true;
      }

      rings = rings.filter((r) => t - r.t < 700);
      for (const r of rings) {
        const p = Math.max(0, (t - r.t) / 700);
        ctx.strokeStyle = `rgba(232,226,218,${0.4 * (1 - p)})`;
        ctx.lineWidth = 1.5 * (1 - p) + 0.3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 8 + (1 - Math.pow(1 - p, 3)) * 70, 0, 6.2832);
        ctx.stroke();
      }

      meteors = meteors.filter((m) => t < m.t + m.d);
      for (const m of meteors) {
        const p = (t - m.t) / m.d;
        if (p < 0) continue;
        const x = m.x - p * m.len, y = m.y + p * m.len * 0.52, tail = 120 * Math.sin(p * Math.PI);
        const g = ctx.createLinearGradient(x, y, x + tail, y - tail * 0.52);
        g.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - p)})`);
        g.addColorStop(1, "rgba(232,226,218,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + tail, y - tail * 0.52);
        ctx.stroke();
      }

      if (rings.length || meteors.length) busy = true;
      if (busy) kick();
    }

    const kick = () => { if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(frame); };
    const settle = () => { if (project && !introT0) { place(sky.now()); paintStill(); kick(); } };

    function resize() {
      // A barra de URL do celular entra e sai o tempo todo disparando `resize`.
      // Sem esse filtro, o campo inteiro era recriado a cada rolagem.
      if (w === innerWidth && Math.abs(h - innerHeight) < 140) return;
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      for (const [c, x] of [[cv, ctx], [still, sctx], [trail, tctx]]) {
        c.width = w * dpr;
        c.height = h * dpr;
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      project = camera(w, h);
      settle();
    }

    function shower(n) {
      const t = performance.now();
      for (let i = 0; i < n; i++)
        meteors.push({ t: t + i * 170 + Math.random() * 120, d: 700 + Math.random() * 500, x: w * (0.35 + Math.random() * 0.75), y: h * Math.random() * 0.45, len: 260 + Math.random() * 260 });
    }

    function onClick(e) {
      // Só no topo e no rodapé: no meio da página o clique é de quem está lendo.
      if (!isHome || cv.dataset.full !== "true" || e.target.closest?.(NAV_SAFE) || getSelection()?.toString()) return;
      const t = performance.now();
      if (!reduced) rings.push({ x: e.clientX, y: e.clientY, t });
      let best = null;
      const reach = mouse ? 26 : 40;
      for (const c of cons)
        for (const i of new Set(c.l.flat())) {
          const s = stars[i];
          const d = s.on ? Math.hypot(s.x - e.clientX, s.y - e.clientY) : 999;
          if (d < reach && (!best || d < best.d)) best = { d, c };
        }
      if (best) {
        const { c } = best;
        const isNew = !found.has(c.id);
        found.add(c.id);
        drawing.set(c.id, reduced ? t - 900 : t);
        if (isNew) {
          save(found);
          if (!reduced) shower(found.size === cons.length ? 60 : found.size % 5 === 0 ? 14 : 1);
        }
        const on = c.l.flat().map((i) => stars[i]).filter((s) => s.on);
        const x = Math.min(w - 110, Math.max(110, on.reduce((a, s) => a + s.x, 0) / on.length));
        const y = Math.min(h - 90, Math.max(90, Math.max(...on.map((s) => s.y)) + 26));
        setLabel({ x, y, pt: c.pt, en: c.en, n: found.size, total: cons.length, id: t });
        clearTimeout(labelTimer);
        labelTimer = setTimeout(() => setLabel(null), 4200);
      }
      kick();
    }

    const onMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      lastPointer = performance.now();
      kick();
    };
    const onLeave = () => { pointer.x = -999; };
    // O rótulo é fixo na tela: rolou, ele sai, senão fica por cima do conteúdo que passa.
    const hideLabel = () => setLabel(null);
    const onVisible = () => { if (!document.hidden) settle(); };

    resize();
    // Fora do pacote principal: o texto pinta antes, as estrelas chegam logo depois.
    import("@/lib/sky/data.json").then(({ default: d }) => {
      if (dead) return;
      for (let i = 0; i < d.stars.length; i += 4) {
        const m = d.stars[i + 2];
        stars.push({
          ra: d.stars[i] / 10, de: d.stars[i + 1] / 10, m, c: TINT(d.stars[i + 3]),
          r: Math.max(0.55, 2.5 - m * 0.043), a: Math.max(0.24, Math.min(1, 1.04 - m * 0.0165)).toFixed(2),
        });
      }
      bright = stars.filter((s) => s.m < 22);
      cons = d.cons;
      if (isHome)
        console.log(
          "%cOi! Você olhou por baixo do capô.%c\nO céu do fundo é calculado: estrelas reais, vistas de São João da Boa Vista agora.\nAs estrelas do topo e do rodapé respondem ao clique. O resto do mapa está no código:\nhttps://github.com/joaoaugusto-dev/portfolio",
          "color:#cf9fd6;font-size:1.3em;font-weight:600",
          "",
        );
      if (!reduced && isHome) introT0 = performance.now();
      else settle();
      kick();
    });

    // Céu pleno só quando o topo ou o rodapé estão na tela.
    const seen = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      cv.dataset.full = seen.size > 0;
      if (!seen.size) setLabel(null);
    }, { rootMargin: "-25% 0px" });
    document.querySelectorAll("#top, footer").forEach((el) => io.observe(el));

    const unsub = sky.subscribe(settle);
    const minute = setInterval(settle, 60e3);
    addEventListener("resize", resize);
    addEventListener("click", onClick);
    addEventListener("scroll", hideLabel, { passive: true });
    if (mouse) addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearInterval(minute);
      clearTimeout(labelTimer);
      unsub();
      io.disconnect();
      removeEventListener("resize", resize);
      removeEventListener("click", onClick);
      removeEventListener("scroll", hideLabel);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reduced, isHome]);

  return (
    <>
      <div className="ambient" aria-hidden="true" />
      <canvas ref={ref} className="sky" data-full="true" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <p role="status" className="pointer-events-none fixed left-0 top-0 z-40" style={label ? { transform: `translate(${label.x}px, ${label.y}px)` } : undefined}>
        {label && (
          <span key={label.id} className="rise block w-max -translate-x-1/2 rounded-xl bg-surface px-4 py-2 text-center">
            <span className="block text-base font-semibold text-foreground">{lang === "en" ? label.en : label.pt}</span>
            <span className="block text-xs text-accent-2">
              {lang === "en" ? `${label.n} of ${label.total} constellations found` : `${label.n} de ${label.total} constelações achadas`}
            </span>
          </span>
        )}
      </p>
    </>
  );
}
