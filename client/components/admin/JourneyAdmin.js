"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getJourney, api, FRESH } from "@/lib/api";
import { revalidateHome } from "@/lib/actions";
import useReorder from "@/lib/useReorder";
import { Spot, Toast, useToast } from "@/components/Fx";
import TranslateButton from "@/components/admin/TranslateButton";
import IconPicker from "./IconPicker";

const empty = {
  icon: "fa-solid fa-code",
  periodPt: "",
  periodEn: "",
  titlePt: "",
  titleEn: "",
  schoolPt: "",
  schoolEn: "",
  notePt: "",
  noteEn: "",
  tags: "",
  pdfUrl: "",
  parentId: "",
  live: false,
};

const field =
  "w-full rounded-xl border border-white/10 bg-background px-3 py-2 outline-none transition-all duration-300 focus:border-accent focus:shadow-[0_0_0_4px_rgba(155,89,182,0.13)]";

const toForm = (item) => ({ ...item, tags: (item.tags || []).join(", ") });
const toPayload = (form) => ({
  ...form,
  parentId: form.parentId ? Number(form.parentId) : null,
  tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
});

export default function JourneyAdmin({ token }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingPdf, setSendingPdf] = useState(false);
  const [toast, notify] = useToast();
  const { dirty, saving: reordering, replace, save: saveOrder } = useReorder(items, setItems, persistOrder);

  async function refresh() {
    setLoading(true);
    try {
      setItems(await getJourney(FRESH));
      setError("");
    } catch (err) {
      setError(`Não consegui carregar a jornada: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function persistOrder() {
    try {
      setItems(await api.reorderJourneyItems(token, items.map((i) => i.id)));
      notify("Ordem salva");
      revalidateHome().catch(() => notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"));
    } catch (err) {
      setError(err.message);
      refresh();
    }
  }

  // Filhos aparecem logo abaixo do pai; as setas movem o pai levando os filhos junto.
  const parents = items.filter((i) => !i.parentId);
  const kids = (id) => items.filter((i) => i.parentId === id);
  const view = parents.flatMap((p) => [p, ...kids(p.id)]);

  function moveParent(pi, dir) {
    const to = pi + dir;
    if (to < 0 || to >= parents.length) return;
    const next = [...parents];
    next.splice(to, 0, ...next.splice(pi, 1));
    replace(next.flatMap((p) => [p, ...kids(p.id)]));
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount
    refresh();
  }, []);

  async function sendPdf(file) {
    if (!file) return;
    setError("");
    setSendingPdf(true);
    try {
      const { url } = await api.uploadFile(token, file);
      setForm((f) => ({ ...f, pdfUrl: url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingPdf(false);
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm(toForm({ ...item, pdfUrl: item.pdfUrl || "", parentId: item.parentId || "" }));
    if (innerWidth < 1024) scrollTo({ top: 0, behavior: "smooth" }); // no desktop o form é sticky
  }

  function resetForm() {
    setEditingId(null);
    setForm(empty);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editingId) await api.updateJourneyItem(token, editingId, payload);
      else await api.createJourneyItem(token, { ...payload, order: items.length });
      notify(editingId ? "Item atualizado" : "Item adicionado");
      resetForm();
      refresh();
      revalidateHome().catch(() => notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"));
    } catch (err) {
      setError(err.message);
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Excluir este item da jornada?")) return;
    try {
      await api.deleteJourneyItem(token, id);
      notify("Item excluído");
      revalidateHome().catch(() => notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"));
    } catch (err) {
      setError(err.message);
      notify(err.message, "error");
    }
    refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
      <Spot
        as="form"
        onSubmit={handleSubmit}
        className="h-fit space-y-4 border border-white/5 bg-surface p-5 sm:p-6 lg:sticky lg:top-6"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <i className={`fa-solid ${editingId ? "fa-pen" : "fa-plus"} text-accent-2`} aria-hidden />
          {editingId ? "Editar item" : "Novo item da jornada"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Ícone</label>
            <IconPicker value={form.icon} onChange={(icon) => setForm({ ...form, icon })} />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setForm({ ...form, live: !form.live })}
              aria-pressed={form.live}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 px-4 py-2.5 text-sm transition-colors hover:border-accent/50"
            >
              <span className="flex items-center gap-2">
                <i
                  className={`fa-solid fa-satellite-dish ${form.live ? "text-accent-2" : "text-muted/40"}`}
                  aria-hidden
                />
                Em andamento
              </span>
              <span
                className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                  form.live ? "bg-accent" : "bg-white/10"
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 32 }}
                  className={`h-5 w-5 rounded-full bg-white ${form.live ? "ml-auto" : ""}`}
                />
              </span>
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm text-muted">Subitem de</label>
          <select
            value={form.parentId}
            onChange={(e) => setForm({ ...form, parentId: e.target.value })}
            className={field}
          >
            <option value="">— nenhum (item principal) —</option>
            {items
              .filter((i) => !i.parentId && i.id !== editingId)
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.titlePt}
                </option>
              ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Período (PT)</label>
            <input
              required
              value={form.periodPt}
              onChange={(e) => setForm({ ...form, periodPt: e.target.value })}
              placeholder="2025 — Atualmente"
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Período (EN)<TranslateButton token={token} from={form.periodPt} onResult={(t) => setForm({ ...form, periodEn: t })} /></label>
            <input
              required
              value={form.periodEn}
              onChange={(e) => setForm({ ...form, periodEn: e.target.value })}
              placeholder="2025 — Present"
              className={field}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Título (PT)</label>
            <input
              required
              value={form.titlePt}
              onChange={(e) => setForm({ ...form, titlePt: e.target.value })}
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Título (EN)<TranslateButton token={token} from={form.titlePt} onResult={(t) => setForm({ ...form, titleEn: t })} /></label>
            <input
              required
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              className={field}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Instituição / escola (PT)</label>
            <input
              required
              value={form.schoolPt}
              onChange={(e) => setForm({ ...form, schoolPt: e.target.value })}
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Instituição / escola (EN)<TranslateButton token={token} from={form.schoolPt} onResult={(t) => setForm({ ...form, schoolEn: t })} /></label>
            <input
              required
              value={form.schoolEn}
              onChange={(e) => setForm({ ...form, schoolEn: e.target.value })}
              className={field}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Nota (PT)</label>
            <input
              value={form.notePt}
              onChange={(e) => setForm({ ...form, notePt: e.target.value })}
              placeholder="Concluído em 2024"
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Nota (EN)<TranslateButton token={token} from={form.notePt} onResult={(t) => setForm({ ...form, noteEn: t })} /></label>
            <input
              value={form.noteEn}
              onChange={(e) => setForm({ ...form, noteEn: e.target.value })}
              placeholder="Completed in 2024"
              className={field}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm text-muted">Tags (separadas por vírgula)</label>
          <input
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            placeholder="Flutter, Node.js, ESP32"
            className={field}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-muted">PDF (ex.: relatório da IC)</label>
          {form.pdfUrl ? (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm">
              <i className="fa-solid fa-file-pdf text-accent-2" aria-hidden />
              <a href={form.pdfUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate hover:text-accent-2">
                {form.pdfUrl}
              </a>
              <button
                type="button"
                onClick={() => setForm({ ...form, pdfUrl: "" })}
                aria-label="Remover PDF"
                className="text-muted transition-colors hover:text-red-400"
              >
                <i className="fa-solid fa-xmark" aria-hidden />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-white/15 px-3 py-3 text-sm text-muted transition-colors hover:border-accent/60">
              <i className={`fa-solid ${sendingPdf ? "fa-circle-notch fa-spin" : "fa-cloud-arrow-up"} text-accent-2`} aria-hidden />
              {sendingPdf ? "Enviando..." : "Escolher PDF"}
              <input type="file" accept="application/pdf" hidden disabled={sendingPdf} onChange={(e) => sendPdf(e.target.files[0])} />
            </label>
          )}
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving || sendingPdf}
            className="btn btn-primary sheen flex-1 py-2.5 text-sm disabled:opacity-50"
          >
            {saving && <i className="fa-solid fa-circle-notch fa-spin" aria-hidden />}
            {editingId ? "Salvar alterações" : "Adicionar item"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn btn-ghost py-2.5 text-sm">
              Cancelar
            </button>
          )}
        </div>
      </Spot>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Jornada <span className="text-muted">({items.length})</span>
          </h2>
          <AnimatePresence>
            {dirty && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={saveOrder}
                disabled={reordering}
                className="btn btn-primary sheen shrink-0 px-3 py-1.5 text-xs disabled:opacity-50"
              >
                {reordering && <i className="fa-solid fa-circle-notch fa-spin" aria-hidden />}
                {reordering ? "Salvando..." : "Salvar ordem"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        <p className="-mt-1 text-xs text-muted">
          Use as setas para mudar a ordem cronológica exibida no site.
        </p>

        {loading &&
          [0, 1, 2].map((i) => <div key={i} className="h-[4.5rem] animate-pulse rounded-xl bg-surface/70" />)}

        <AnimatePresence initial={false}>
          {view.map((item) => {
            const child = !!item.parentId;
            const pi = parents.indexOf(item);
            return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 36 }}
              className={`flex items-center gap-3 rounded-xl border border-white/5 bg-surface p-2.5 ${child ? "ml-8 border-l-2 border-l-accent/50" : ""}`}
            >
              {child ? (
                <i className="fa-solid fa-turn-up w-7 shrink-0 rotate-90 text-center text-muted/50" aria-hidden />
              ) : (
              <div className="flex shrink-0 flex-col gap-0.5">
                <motion.button
                  type="button"
                  whileTap={{ y: -2 }}
                  onClick={() => moveParent(pi, -1)}
                  disabled={pi === 0}
                  aria-label="Mover para cima"
                  className="flex h-5 w-7 items-center justify-center rounded border border-white/10 text-[10px] text-muted transition-colors hover:border-accent hover:text-accent-2 disabled:pointer-events-none disabled:opacity-30"
                >
                  <i className="fa-solid fa-chevron-up" aria-hidden />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ y: 2 }}
                  onClick={() => moveParent(pi, 1)}
                  disabled={pi === parents.length - 1}
                  aria-label="Mover para baixo"
                  className="flex h-5 w-7 items-center justify-center rounded border border-white/10 text-[10px] text-muted transition-colors hover:border-accent hover:text-accent-2 disabled:pointer-events-none disabled:opacity-30"
                >
                  <i className="fa-solid fa-chevron-down" aria-hidden />
                </motion.button>
              </div>
              )}

              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-background text-accent-2">
                <i className={item.icon} aria-hidden />
              </span>

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-medium">
                  {item.live && <i className="fa-solid fa-satellite-dish text-xs text-accent-2" aria-hidden />}
                  {item.titlePt}
                </p>
                <p className="truncate text-xs text-muted">
                  {child ? `anexo de ${items.find((p) => p.id === item.parentId)?.titlePt ?? "—"} · ` : ""}{item.periodPt}{!child && ` · posição ${pi + 1}`}
                </p>
              </div>

              <div className="flex shrink-0 gap-1.5">
                <button
                  onClick={() => startEdit(item)}
                  aria-label="Editar"
                  className="h-9 w-9 rounded-lg border border-white/10 text-sm transition-colors hover:border-accent hover:text-accent-2"
                >
                  <i className="fa-solid fa-pen" aria-hidden />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  aria-label="Excluir"
                  className="h-9 w-9 rounded-lg border border-red-500/30 text-sm text-red-400 transition-colors hover:bg-red-500/10"
                >
                  <i className="fa-solid fa-trash" aria-hidden />
                </button>
              </div>
            </motion.div>
            );
          })}
        </AnimatePresence>

        {!loading && !items.length && (
          <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-muted">
            Nenhum item ainda. Adicione o primeiro ao lado.
          </p>
        )}
      </div>

      <Toast toast={toast} />
    </div>
  );
}
