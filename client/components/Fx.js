"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useInView, useReducedMotion } from "framer-motion";

// ponytail: todos os efeitos "de base" moram aqui. São primitivas pequenas
// usadas pelo site inteiro — separar em vários arquivos só somaria imports.
// O fundo (céu) mora em Sky.js.

/* -------------------------------------------------------------------------- */
/*  Card com luz e borda que seguem o ponteiro                                */
/* -------------------------------------------------------------------------- */

export function Spot({ as: Tag = "div", className = "", children, ...rest }) {
  const rect = useRef(null);

  // Mede na entrada, não a cada movimento: getBoundingClientRect no meio do
  // pointermove forçaria recálculo de layout 60x por segundo.
  function enter(e) {
    if (e.pointerType !== "mouse") return;
    rect.current = e.currentTarget.getBoundingClientRect();
  }
  function move(e) {
    const r = rect.current;
    if (!r) return;
    e.currentTarget.style.setProperty("--px", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--py", `${e.clientY - r.top}px`);
  }

  return (
    <Tag onPointerEnter={enter} onPointerMove={move} className={`spot ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/* -------------------------------------------------------------------------- */
/*  Elemento que "puxa" o cursor                                              */
/* -------------------------------------------------------------------------- */

export function Magnetic({ children, strength = 0.3, className = "" }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  function move(e) {
    if (reduced || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * strength;
    const y = (e.clientY - r.top - r.height / 2) * strength;
    ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }
  function leave() {
    ref.current.style.transform = "";
  }

  return (
    <span
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      className={`inline-block will-change-transform ${className}`}
      style={{ transition: "transform .4s var(--ease-out)" }}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Número que conta ao entrar na tela                                        */
/* -------------------------------------------------------------------------- */

export function Counter({ to, duration = 1400, suffix = "", className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduced = useReducedMotion();
  // Começa no valor final, não em 0: o HTML do servidor é o que o Google lê, e
  // com 0 ele indexava "0 Projetos no GitHub" / "0 Cursos e formações". A
  // contagem continua igual — o rAF só assume quando a seção entra na tela.
  const [n, setN] = useState(to);

  useEffect(() => {
    if (!inView || reduced) return;
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); // easeOutCubic
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration, reduced]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {reduced ? to : n}
      {suffix}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Aviso flutuante do painel                                                 */
/* -------------------------------------------------------------------------- */

export function Toast({ toast }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium shadow-xl backdrop-blur ${
            toast.type === "error"
              ? "bg-red-500/15 text-red-300 ring-1 ring-red-500/40"
              : "bg-accent/20 text-accent-2 ring-1 ring-accent/50"
          }`}
          role="status"
        >
          {toast.msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  function show(msg, type = "ok") {
    clearTimeout(timer.current);
    setToast({ msg, type, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 2600);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  return [toast, show];
}
