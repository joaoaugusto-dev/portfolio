"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { useLang } from "./I18n";

// O conteúdo fica guardado enquanto a janela sai de cena; senão ela esvaziaria
// antes de terminar de fechar.
export function useDialog() {
  const [state, setState] = useState({ open: false, item: null });
  return {
    ...state,
    show: (item) => setState({ open: true, item }),
    hide: () => setState((s) => ({ ...s, open: false })),
  };
}

// <dialog> nativo: foco preso, Esc e, no Android, o botão voltar fecham sozinhos.
// No celular a alça do topo arrasta a folha pra baixo.
export default function Dialog({ open, onClose, label, className = "", sheet = true, children }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const { lang } = useLang();

  useLayoutEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      d.style.removeProperty("--drag");
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open]);

  function down(e) {
    if (drag.current || e.target.closest("button,a")) return;
    drag.current = { y: e.clientY, t: performance.now() };
    e.currentTarget.setPointerCapture(e.pointerId);
    ref.current.dataset.dragging = "";
  }
  function move(e) {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    // Pra cima resiste em vez de travar.
    ref.current.style.setProperty("--drag", `${dy > 0 ? dy : dy / 8}px`);
  }
  function up(e) {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.y;
    const v = dy / (performance.now() - drag.current.t);
    drag.current = null;
    delete ref.current.dataset.dragging;
    if (dy > 110 || (dy > 24 && v > 0.45)) onClose();
    else ref.current.style.setProperty("--drag", "0px");
  }

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`dlg ${sheet ? "dlg-sheet" : ""} ${className}`}
      onClose={() => open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {sheet && (
        <div
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className="absolute inset-x-0 top-0 z-20 flex h-9 touch-none items-start justify-center pt-2.5 md:hidden"
        >
          <span className="h-1.5 w-11 rounded-full bg-white/45 shadow" />
        </div>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={lang === "en" ? "Close" : "Fechar"}
        className="absolute right-3 top-3 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-[#0c0b0c]/75 text-lg text-foreground transition-[background-color,transform] duration-200 hover:bg-accent active:scale-95 md:right-4 md:top-4"
      >
        <i className="fa-solid fa-xmark" aria-hidden />
      </button>
      {children}
    </dialog>
  );
}
