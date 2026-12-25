import { motion, AnimatePresence } from "framer-motion";
import { revalidateHome } from "@/lib/actions";

export const field =
  "w-full rounded-xl border border-white/10 bg-background px-3 py-2 outline-none transition-all duration-300 focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-2)_13%,transparent)]";

// Publica na home o que acabou de ser salvo; se falhar, o dado já está no banco.
export const publish = (notify) =>
  revalidateHome().catch(() =>
    notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"),
  );

const arrow =
  "flex h-5 w-7 items-center justify-center rounded border border-white/10 text-[10px] text-muted transition-colors hover:border-accent hover:text-accent-2 disabled:pointer-events-none disabled:opacity-30";

export function MoveButtons({ first, last, onUp, onDown }) {
  return (
    <div className="flex shrink-0 flex-col gap-0.5">
      <motion.button type="button" whileTap={{ y: -2 }} onClick={onUp} disabled={first} aria-label="Mover para cima" className={arrow}>
        <i className="fa-solid fa-chevron-up" aria-hidden />
      </motion.button>
      <motion.button type="button" whileTap={{ y: 2 }} onClick={onDown} disabled={last} aria-label="Mover para baixo" className={arrow}>
        <i className="fa-solid fa-chevron-down" aria-hidden />
      </motion.button>
    </div>
  );
}

export function SaveOrder({ dirty, saving, onSave }) {
  return (
    <AnimatePresence>
      {dirty && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          onClick={onSave}
          disabled={saving}
          className="btn btn-primary sheen shrink-0 px-3 py-1.5 text-xs disabled:opacity-50"
        >
          {saving && <i className="fa-solid fa-circle-notch fa-spin" aria-hidden />}
          {saving ? "Salvando..." : "Salvar ordem"}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
