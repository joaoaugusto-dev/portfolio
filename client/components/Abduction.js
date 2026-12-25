"use client";
import { useEffect, useRef, useState } from "react";
import { T, useLang } from "./I18n";
import { BODY, LEGS, EYE } from "@/lib/sky/capybara";
import { sunAlt } from "@/lib/sky/astro";
import { sky } from "@/lib/sky/store";

// Minijogo escondido: leve as capivaras antes de o sol nascer. Aceno ao projeto
// Capivárias Abduzidas. Ponteiro ou dedo move o disco; segurar liga o feixe.
const ROUND = 30e3;

// O céu do site anda junto com o cronômetro: a rodada começa de madrugada e acaba
// com o sol já acima da Serra, seja qual for a hora de verdade.
function dawnToday() {
  const midnight = Math.floor((Date.now() - 3 * 36e5) / 864e5) * 864e5 + 3 * 36e5; // 00h em São Paulo
  let t = midnight;
  while (t < midnight + 12 * 36e5 && sunAlt(t) < -0.8) t += 6e4;
  return t + 75 * 6e4;
}

const best = () => {
  try { return +localStorage.getItem("capivaras") || 0; } catch { return 0; }
};

export default function Abduction({ onClose, link, title }) {
  const cv = useRef(null);
  const hud = useRef(null);
  const [end, setEnd] = useState(null);
  const [run, setRun] = useState(0);
  const { lang } = useLang();

  useEffect(() => {
    const c = cv.current;
    const ctx = c.getContext("2d");
    const body = new Path2D(BODY);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, last = 0, t0 = 0, score = 0, spawn = 0, over = false;
    const ufo = { x: 0, y: 0, tx: 0, on: false, power: 0, tilt: 0 };
    const keys = new Set();
    let herd = [];
    const before = sky.offset();
    const sunUp = dawnToday();

    const size = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (!w) ufo.x = ufo.tx = r.width / 2;
      w = r.width;
      h = r.height;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ground = () => h - 34;
    const add = () => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      herd.push({ x: dir > 0 ? -40 : w + 40, y: 0, dir, v: 34 + Math.random() * 46 + score * 1.6, s: 1.25 + Math.random() * 0.4, up: 0, spin: 0 });
    };

    function capy(k, t) {
      ctx.save();
      ctx.translate(k.x, ground() - k.y);
      ctx.rotate(k.spin);
      ctx.scale(k.s * k.dir * (1 - k.up * 0.45), k.s * (1 - k.up * 0.45));
      ctx.translate(-16, -18);
      ctx.fillStyle = "#b97a6a";
      ctx.fill(body);
      LEGS.forEach(([x, y], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(t / (k.y > 0 ? 60 : 110) + i * 2.1) * (k.y > 0 ? 0.7 : 0.35));
        ctx.fillRect(-1.1, -1, 2.4, 5.6);
        ctx.restore();
      });
      ctx.fillStyle = "#1a161b";
      ctx.beginPath();
      ctx.arc(EYE[0], EYE[1], 0.8, 0, 7);
      ctx.fill();
      ctx.restore();
    }

    function frame(t) {
      t0 ||= t;
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      const left = Math.max(0, ROUND - (t - t0));
      sky.setOffset(sunUp - (left / ROUND) * 150 * 6e4 - Date.now());

      if (keys.has("ArrowLeft")) ufo.tx -= 520 * dt;
      if (keys.has("ArrowRight")) ufo.tx += 520 * dt;
      ufo.tx = Math.max(30, Math.min(w - 30, ufo.tx));
      const vx = (ufo.tx - ufo.x) * Math.min(1, dt * 9);
      ufo.x += vx;
      ufo.tilt += (Math.max(-0.35, Math.min(0.35, vx * 0.05)) - ufo.tilt) * 0.15;
      ufo.y = Math.max(70, h * 0.3) + (calm ? 0 : Math.sin(t / 420) * 5);
      ufo.power += ((ufo.on || keys.has(" ") ? 1 : 0) - ufo.power) * 0.2;

      spawn -= dt;
      if (left > 0 && spawn <= 0 && herd.length < 6) {
        add();
        spawn = 0.7 + Math.random() * 0.9;
      }

      ctx.clearRect(0, 0, w, h);
      const half = 40;
      if (ufo.power > 0.02) {
        const g = ctx.createLinearGradient(0, ufo.y, 0, ground());
        g.addColorStop(0, `rgba(241,238,234,${0.6 * ufo.power})`);
        g.addColorStop(1, `rgba(207,159,214,${0.12 * ufo.power})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(ufo.x - 10, ufo.y + 6);
        ctx.lineTo(ufo.x + 10, ufo.y + 6);
        ctx.lineTo(ufo.x + half, ground() + 4);
        ctx.lineTo(ufo.x - half, ground() + 4);
        ctx.fill();
      }

      const reach = ground() - ufo.y - 10;
      herd = herd.filter((k) => {
        const inBeam = ufo.power > 0.5 && Math.abs(k.x - ufo.x) < half - (k.y / reach) * 16;
        if (inBeam) {
          k.y += (120 + k.y * 1.6) * dt;
          k.x += (ufo.x - k.x) * 0.12;
          k.spin += dt * 2.6 * k.dir;
        } else if (k.y > 0) {
          k.y = Math.max(0, k.y - 420 * dt);
          k.spin *= 0.86;
        } else {
          k.x += k.dir * k.v * dt;
          k.spin = 0;
        }
        k.up = Math.max(0, k.y / reach);
        if (k.up >= 0.97) {
          score++;
          navigator.vibrate?.(12);
          return false;
        }
        capy(k, t);
        return k.x > -60 && k.x < w + 60;
      });

      ctx.save();
      ctx.translate(ufo.x, ufo.y);
      ctx.rotate(ufo.tilt);
      ctx.fillStyle = "rgba(241,238,234,.85)";
      ctx.beginPath();
      ctx.arc(0, -4, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#86398c";
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 9, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#5d2762";
      ctx.beginPath();
      ctx.ellipse(0, 3, 22, 5, 0, 0, 7);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = Math.floor(t / 180 + i + 9) % 3 ? "#eda56d" : "#fff";
        ctx.beginPath();
        ctx.arc(i * 11, 1 + Math.abs(i) * -0.8, 1.8, 0, 7);
        ctx.fill();
      }
      ctx.restore();

      if (hud.current) hud.current.textContent = `${score}   ${Math.ceil(left / 1000)}s`;
      if (left <= 0 && !over) {
        over = true;
        ctx.clearRect(0, 0, w, h); // palco limpo pro placar
        const record = Math.max(best(), score);
        try { localStorage.setItem("capivaras", record); } catch { }
        setEnd({ score, record });
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    const aim = (e) => { ufo.tx = e.clientX - c.getBoundingClientRect().left; };
    const down = (e) => { aim(e); ufo.on = true; c.setPointerCapture(e.pointerId); };
    const up = () => { ufo.on = false; };
    const key = (e) => {
      if (e.key === "Escape") return onClose();
      if (!["ArrowLeft", "ArrowRight", " "].includes(e.key) || e.target.closest?.("button,a")) return;
      e.preventDefault();
      if (e.type === "keydown") keys.add(e.key);
      else keys.delete(e.key);
    };

    size();
    c.focus({ preventScroll: true });
    c.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
    raf = requestAnimationFrame(frame);
    addEventListener("resize", size);
    c.addEventListener("pointermove", aim);
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    return () => {
      cancelAnimationFrame(raf);
      sky.setOffset(before);
      removeEventListener("resize", size);
      c.removeEventListener("pointermove", aim);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      removeEventListener("keydown", key);
      removeEventListener("keyup", key);
    };
  }, [run, onClose]);

  return (
    <div data-nosky className="rise absolute inset-0 z-10 select-none">
      <canvas ref={cv} tabIndex={0} aria-label={lang === "en" ? "Capybara abduction minigame" : "Minijogo de abduzir capivaras"} className="absolute inset-0 h-full w-full cursor-none touch-none outline-none" />
      {!end && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 pl-5 pr-20 text-base text-foreground md:pl-16 md:pr-32">
          <p>
            <T pt="Segure para puxar. Leve todas antes de o sol nascer." en="Hold to beam. Take them all before sunrise." />
          </p>
          <p ref={hud} className="shrink-0 whitespace-pre text-xl font-semibold tabular-nums" />
        </div>
      )}
      {end && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-5 pb-24 text-center">
          <p className="text-4xl font-semibold tracking-[-0.03em] md:text-5xl">
            <T
              pt={`${end.score} ${end.score === 1 ? "capivara abduzida" : "capivaras abduzidas"}`}
              en={`${end.score} ${end.score === 1 ? "capybara" : "capybaras"} abducted`}
            />
          </p>
          <p className="text-base text-foreground/85">
            <T pt={`Seu recorde: ${end.record}.`} en={`Your best: ${end.record}.`} />
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => { setEnd(null); setRun((r) => r + 1); }} className="btn btn-primary">
              <T pt="Jogar de novo" en="Play again" />
            </button>
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="btn bg-background/70 text-foreground">
                <T pt={`Conhecer ${title}`} en={`See ${title}`} />
              </a>
            )}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={lang === "en" ? "Close game" : "Fechar jogo"}
        className="absolute -top-2 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-background/70 text-foreground transition-transform active:scale-95 md:right-16"
      >
        <i className="fa-solid fa-xmark" aria-hidden />
      </button>
    </div>
  );
}
