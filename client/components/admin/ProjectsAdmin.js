"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getProjects, api, FRESH } from "@/lib/api";
import { revalidateHome } from "@/lib/actions";
import useReorder from "@/lib/useReorder";
import { Spot, Toast, useToast } from "@/components/Fx";
import CoverUpload from "@/components/admin/CoverUpload";
import RichTextEditor from "@/components/admin/RichTextEditor";

const empty = { title: "", description: "", imageUrl: "", link: "", featured: false, projectDate: "", order: 0 };

const field =
  "w-full rounded-xl border border-white/10 bg-background px-3 py-2 outline-none transition-all duration-300 focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-2)_13%,transparent)]";

export default function ProjectsAdmin({ token }) {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, notify] = useToast();
  const { dirty, saving: reordering, moveUp, moveDown, save: saveOrder } = useReorder(projects, setProjects, persistOrder);

  async function refresh() {
    setLoading(true);
    try {
      setProjects(await getProjects(FRESH));
      setError("");
    } catch (err) {
      // Antes isso virava uma lista vazia em silêncio e parecia "não tem projeto".
      setError(`Não consegui carregar os projetos: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function persistOrder() {
    try {
      setProjects(await api.reorderProjects(token, projects.map((p) => p.id)));
      notify("Ordem salva");
      revalidateHome().catch(() => notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"));
    } catch (err) {
      setError(err.message);
      refresh();
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount
    refresh();
  }, []);

  function startEdit(p) {
    setEditingId(p.id);
    setForm({ ...p, projectDate: p.projectDate?.slice(0, 10) });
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
      // Sem campo "Ordem" no formulário: projeto novo entra no fim, depois é arrastado.
      if (editingId) await api.updateProject(token, editingId, form);
      else await api.createProject(token, { ...form, order: projects.length });
      notify(editingId ? "Projeto atualizado" : "Projeto adicionado");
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
    if (!confirm("Excluir este projeto?")) return;
    try {
      await api.deleteProject(token, id);
      notify("Projeto excluído");
      revalidateHome().catch(() => notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"));
    } catch (err) {
      setError(err.message);
      notify(err.message, "error");
    }
    refresh();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
      <Spot
        as="form"
        onSubmit={handleSubmit}
        className="h-fit space-y-4 border border-white/5 bg-surface p-5 sm:p-6 lg:sticky lg:top-6"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <i className={`fa-solid ${editingId ? "fa-pen" : "fa-plus"} text-accent-2`} aria-hidden />
          {editingId ? "Editar projeto" : "Novo projeto"}
        </h2>

        <div>
          <label className="mb-1 block text-sm text-muted">Título</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={field}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-muted">Descrição</label>
          <RichTextEditor
            value={form.description}
            onChange={(html) => setForm({ ...form, description: html })}
          />
        </div>

        <CoverUpload
          token={token}
          value={form.imageUrl}
          onChange={(imageUrl) => setForm({ ...form, imageUrl })}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-muted">Link do projeto</label>
            <input
              required
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted">Data</label>
            <input
              type="date"
              required
              value={form.projectDate}
              onChange={(e) => setForm({ ...form, projectDate: e.target.value })}
              className={field}
            />
          </div>
        </div>

        {/* Interruptor no lugar do checkbox: o estado se lê de longe. */}
        <button
          type="button"
          onClick={() => setForm({ ...form, featured: !form.featured })}
          aria-pressed={form.featured}
          className="flex w-full items-center justify-between rounded-xl border border-white/10 px-4 py-3 text-sm transition-colors hover:border-accent/50"
        >
          <span className="flex items-center gap-2">
            <i
              className={`fa-solid fa-star ${form.featured ? "text-accent-2" : "text-muted/40"}`}
              aria-hidden
            />
            Projeto destaque
          </span>
          <span
            className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
              form.featured ? "bg-accent" : "bg-white/10"
            }`}
          >
            <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className={`h-5 w-5 rounded-full bg-white ${form.featured ? "ml-auto" : ""}`}
            />
          </span>
        </button>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary sheen flex-1 py-2.5 text-sm disabled:opacity-50"
          >
            {saving && <i className="fa-solid fa-circle-notch fa-spin" aria-hidden />}
            {editingId ? "Salvar alterações" : "Adicionar projeto"}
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
            Projetos <span className="text-muted">({projects.length})</span>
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
          Use as setas para mudar a posição no modo &quot;Relevância&quot; do site. O modo
          &quot;Data&quot; usa a data do projeto.
        </p>

        {loading &&
          [0, 1, 2].map((i) => (
            <div key={i} className="h-[4.5rem] animate-pulse rounded-xl bg-surface/70" />
          ))}

        <AnimatePresence initial={false}>
          {projects.map((p, i) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 36 }}
              className="flex items-center gap-3 rounded-xl border border-white/5 bg-surface p-2.5"
            >
              <div className="flex shrink-0 flex-col gap-0.5">
                <motion.button
                  type="button"
                  whileTap={{ y: -2 }}
                  onClick={() => moveUp(i)}
                  disabled={i === 0}
                  aria-label="Mover para cima"
                  className="flex h-5 w-7 items-center justify-center rounded border border-white/10 text-[10px] text-muted transition-colors hover:border-accent hover:text-accent-2 disabled:pointer-events-none disabled:opacity-30"
                >
                  <i className="fa-solid fa-chevron-up" aria-hidden />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ y: 2 }}
                  onClick={() => moveDown(i)}
                  disabled={i === projects.length - 1}
                  aria-label="Mover para baixo"
                  className="flex h-5 w-7 items-center justify-center rounded border border-white/10 text-[10px] text-muted transition-colors hover:border-accent hover:text-accent-2 disabled:pointer-events-none disabled:opacity-30"
                >
                  <i className="fa-solid fa-chevron-down" aria-hidden />
                </motion.button>
              </div>

              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- miniatura da API, sem otimização
                <img src={p.imageUrl} alt="" className="h-11 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg bg-background text-muted">
                  <i className="fa-solid fa-image" aria-hidden />
                </span>
              )}

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-medium">
                  {p.featured && <i className="fa-solid fa-star text-xs text-accent-2" aria-hidden />}
                  {p.title}
                </p>
                <p className="text-xs text-muted">
                  {p.projectDate?.slice(0, 10)} · posição {i + 1}
                </p>
              </div>

              <div className="flex shrink-0 gap-1.5">
                <button
                  onClick={() => startEdit(p)}
                  aria-label="Editar"
                  className="h-9 w-9 rounded-lg border border-white/10 text-sm transition-colors hover:border-accent hover:text-accent-2"
                >
                  <i className="fa-solid fa-pen" aria-hidden />
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  aria-label="Excluir"
                  className="h-9 w-9 rounded-lg border border-red-500/30 text-sm text-red-400 transition-colors hover:bg-red-500/10"
                >
                  <i className="fa-solid fa-trash" aria-hidden />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {!loading && !projects.length && (
          <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-muted">
            Nenhum projeto ainda. Adicione o primeiro ao lado.
          </p>
        )}
      </div>

      <Toast toast={toast} />
    </div>
  );
}
