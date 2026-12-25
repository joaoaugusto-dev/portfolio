"use client";
import { useEffect, useState } from "react";
import { getExperience, api, FRESH } from "@/lib/api";
import { revalidateHome } from "@/lib/actions";
import { Spot, Toast, useToast } from "@/components/Fx";
import CoverUpload from "@/components/admin/CoverUpload";
import { monthName, sortExperience } from "@/lib/experience";

const empty = {
  rolePt: "", roleEn: "", company: "", logo: "", start: "", end: "", placePt: "", placeEn: "",
  descPt: "", descEn: "", skills: "", linkUrl: "", linkLabel: "", photos: [],
};

const field =
  "w-full rounded-xl border border-white/10 bg-background px-3 py-2 outline-none transition-all duration-300 focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-2)_13%,transparent)]";

export default function ExperienceAdmin({ token }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, notify] = useToast();

  async function refresh() {
    try {
      setItems(sortExperience(await getExperience(FRESH)));
      setError("");
    } catch (err) {
      setError(`Não consegui carregar as experiências: ${err.message}`);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const publish = () =>
    revalidateHome().catch(() => notify("Salvo, mas não consegui atualizar a home — atualize a página do admin e tente de novo.", "error"));

  const reset = () => {
    setEditingId(null);
    setForm(empty);
  };

  function startEdit(x) {
    setEditingId(x.id);
    setForm(Object.fromEntries(Object.keys(empty).map((k) => [k, k === "skills" ? (x.skills || []).join(", ") : (x[k] ?? empty[k])])));
    if (innerWidth < 1024) scrollTo({ top: 0, behavior: "smooth" });
  }

  async function addPhotos(e) {
    const files = [...e.target.files];
    e.target.value = "";
    setSending(true);
    setError("");
    try {
      for (const file of files) {
        const { url } = await api.uploadCover(token, file);
        setForm((f) => ({ ...f, photos: [...f.photos, url] }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const data = { ...form, end: form.end || null, skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean) };
    try {
      if (editingId) await api.updateExperience(token, editingId, data);
      else await api.createExperience(token, data);
      notify(editingId ? "Experiência atualizada" : "Experiência adicionada");
      reset();
      refresh();
      publish();
    } catch (err) {
      setError(err.message);
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Excluir esta experiência?")) return;
    try {
      await api.deleteExperience(token, id);
      notify("Experiência excluída");
      publish();
    } catch (err) {
      notify(err.message, "error");
    }
    refresh();
  }

  const input = (key, label, props = {}) => (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={field} {...props} />
    </label>
  );
  const area = (key, label) => (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <textarea rows={5} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={field} />
    </label>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
      <Spot as="form" onSubmit={handleSubmit} className="h-fit space-y-4 border border-white/5 bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{editingId ? "Editar experiência" : "Nova experiência"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("rolePt", "Cargo (PT)", { required: true })}
          {input("roleEn", "Cargo (EN)", { required: true })}
        </div>
        {input("company", "Empresa", { required: true })}
        <CoverUpload token={token} label="Logo da empresa" value={form.logo} onChange={(logo) => setForm((f) => ({ ...f, logo }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          {input("start", "Começo", { type: "month", pattern: "\\d{4}-(0[1-9]|1[0-2])", placeholder: "2026-08", required: true })}
          {input("end", "Fim (vazio = atual)", { type: "month", pattern: "\\d{4}-(0[1-9]|1[0-2])", placeholder: "2026-08" })}
          {input("placePt", "Local e tipo (PT)", { placeholder: "São João da Boa Vista · Remoto" })}
          {input("placeEn", "Local e tipo (EN)")}
        </div>
        {area("descPt", "O que fiz (PT)")}
        {area("descEn", "O que fiz (EN)")}
        {input("skills", "Competências (separadas por vírgula)")}
        <div className="grid gap-4 sm:grid-cols-2">
          {input("linkUrl", "Link", { type: "url", placeholder: "https://github.com/..." })}
          {input("linkLabel", "Texto do link", { placeholder: "GitHub - SOUFER Tools" })}
        </div>
        <div>
          <span className="mb-1 block text-sm text-muted">Fotos</span>
          <input type="file" accept="image/*" multiple onChange={addPhotos} disabled={sending} className={field} />
          {sending && <p className="mt-1 text-sm text-muted">Enviando...</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {form.photos.map((src) => (
              <button key={src} type="button" title="Remover foto" onClick={() => setForm({ ...form, photos: form.photos.filter((p) => p !== src) })} className="relative h-16 w-20 overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura da API */}
                <img src={src} alt="" className="h-full w-full object-cover" />
                <i className="fa-solid fa-xmark absolute right-1 top-1 rounded bg-black/70 p-1 text-xs" aria-hidden />
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" disabled={saving || sending} className="btn btn-primary flex-1 py-2.5 text-sm disabled:opacity-50">
            {editingId ? "Salvar alterações" : "Adicionar experiência"}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="btn btn-ghost py-2.5 text-sm">
              Cancelar
            </button>
          )}
        </div>
      </Spot>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">
          Experiências <span className="text-muted">({items.length})</span>
        </h2>
        <p className="-mt-1 text-xs text-muted">O site ordena sozinho: atuais primeiro, depois as mais recentes.</p>
        {items.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-surface p-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{x.rolePt}</p>
              <p className="text-xs text-muted">
                {x.company} · {monthName(x.start, "pt")} - {x.end ? monthName(x.end, "pt") : "atual"}
              </p>
            </div>
            <button onClick={() => startEdit(x)} aria-label="Editar" className="h-9 w-9 shrink-0 rounded-lg border border-white/10 text-sm">
              <i className="fa-solid fa-pen" aria-hidden />
            </button>
            <button onClick={() => handleDelete(x.id)} aria-label="Excluir" className="h-9 w-9 shrink-0 rounded-lg border border-red-500/30 text-sm text-red-400">
              <i className="fa-solid fa-trash" aria-hidden />
            </button>
          </div>
        ))}
      </div>

      <Toast toast={toast} />
    </div>
  );
}
