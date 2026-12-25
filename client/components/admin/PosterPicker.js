"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";

const STRIP_COUNT = 14;

const fmtTime = (s) => {
  if (!Number.isFinite(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

const seek = (video, t) =>
  new Promise((resolve) => {
    video.addEventListener("seeked", resolve, { once: true });
    video.currentTime = t;
  });

// Escolha de miniatura: um frame da linha do tempo ou uma imagem pronta.
// `source` é a URL de um vídeo já enviado ou o File ainda local.
export function FramePicker({ source, busy, cancelLabel, onConfirm, onCancel }) {
  const videoRef = useRef(null);
  const seekTimer = useRef(null);
  const [mode, setMode] = useState("frame");
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [ready, setReady] = useState(false);
  const [thumbs, setThumbs] = useState([]);
  const [upload, setUpload] = useState(null); // { file, url }
  const [error, setError] = useState("");

  const building = ready && !thumbs.length;

  // Cria e revoga no mesmo efeito: separados, o Strict Mode mata a URL antes do uso.
  useEffect(() => {
    const local = typeof source !== "string";
    const url = local ? URL.createObjectURL(source) : source;
    videoRef.current.src = url;
    return () => local && URL.revokeObjectURL(url);
  }, [source]);

  useEffect(() => () => upload && URL.revokeObjectURL(upload.url), [upload]);
  useEffect(() => () => clearTimeout(seekTimer.current), []);

  // Tira de frames: percorre o mesmo <video> em sequência.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function build() {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      // Folga para tela HiDPI: o CSS estica cada miniatura.
      canvas.width = 320;
      canvas.height = 180;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      const out = [];
      for (let i = 0; i < STRIP_COUNT; i++) {
        await seek(video, ((i + 0.5) / STRIP_COUNT) * duration);
        if (cancelled) return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        out.push(canvas.toDataURL("image/png"));
      }
      video.currentTime = 0;
      setThumbs(out);
    }
    build();
    return () => {
      cancelled = true;
    };
  }, [ready, duration]);

  // O tempo na tela muda na hora; o seek espera o dedo parar, senão cada pixel vira uma requisição.
  function scrub(e) {
    if (building || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * duration;
    setTime(t);
    clearTimeout(seekTimer.current);
    seekTimer.current = setTimeout(() => {
      videoRef.current.currentTime = t;
    }, 120);
  }

  async function confirm() {
    setError("");
    if (mode === "upload") return onConfirm(upload.file);
    const video = videoRef.current;
    // O seek é atrasado: alinha o vídeo com o tempo mostrado antes de capturar.
    clearTimeout(seekTimer.current);
    if (Math.abs(video.currentTime - time) > 0.05) await seek(video, time);
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob((blob) => (blob ? onConfirm(blob) : setError("Falha ao capturar o frame")), "image/jpeg", 0.92);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-xl border border-white/10 bg-background/60 p-1 text-sm">
        <button type="button" onClick={() => setMode("frame")} data-on={mode === "frame"} className="pill flex-1">
          Escolher frame
        </button>
        <button type="button" onClick={() => setMode("upload")} data-on={mode === "upload"} className="pill flex-1">
          Enviar imagem
        </button>
      </div>

      {/* Fica montado nas duas abas, para não recarregar o vídeo. */}
      <div hidden={mode !== "frame"} className="space-y-2">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
          <video
            ref={videoRef}
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full object-contain"
            onLoadedMetadata={(e) => {
              setDuration(e.currentTarget.duration);
              setReady(true);
            }}
          />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <i className="fa-solid fa-circle-notch fa-spin text-lg text-accent-2" aria-hidden />
            </div>
          )}
        </div>

        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            scrub(e);
          }}
          onPointerMove={(e) => e.buttons && scrub(e)}
          className={`relative flex h-16 touch-none select-none overflow-hidden rounded-lg border border-white/10 bg-black ${
            building ? "cursor-wait" : "cursor-pointer"
          }`}
        >
          {thumbs.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- miniatura da tira, sem otimização
            <img key={i} src={src} alt="" draggable={false} className="h-full min-w-0 flex-1 object-cover" />
          ))}
          {building && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-muted">
              Gerando prévia...
            </div>
          )}
          {ready && duration > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent-2 shadow-[0_0_6px_color-mix(in_srgb,var(--accent-2)_80%,transparent)]"
              style={{ left: `${(time / duration) * 100}%` }}
            />
          )}
        </div>
        <p className="text-center text-xs tabular-nums text-muted">
          {fmtTime(time)} / {fmtTime(duration)}
        </p>
      </div>

      {mode === "upload" && (
        <label className="flex aspect-video cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/15 bg-black hover:border-accent/60">
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              setUpload(file ? { file, url: URL.createObjectURL(file) } : null);
            }}
          />
          {upload ? (
            // eslint-disable-next-line @next/next/no-img-element -- prévia local, sem otimização
            <img src={upload.url} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="text-sm text-muted">Clique para escolher uma imagem</span>
          )}
        </label>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={confirm}
          disabled={busy || (mode === "frame" ? !ready || building : !upload)}
          className="btn btn-primary py-2 text-xs disabled:opacity-50"
        >
          {busy ? "Salvando..." : "Usar esta miniatura"}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-ghost py-2 text-xs">
          {cancelLabel}
        </button>
      </div>
    </div>
  );
}

// Troca a miniatura de um vídeo já enviado.
export function PosterModal({ file, token, onClose, onSaved, notify }) {
  const [saving, setSaving] = useState(false);

  async function save(image) {
    setSaving(true);
    try {
      const media = await api.setPoster(token, file.name, { image });
      notify("Miniatura atualizada");
      onSaved(media);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.94, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 10 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg space-y-4 rounded-2xl border border-white/10 bg-surface p-6"
      >
        <h3 className="font-semibold">Miniatura de {file.title}</h3>
        {file.posterUrl && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura atual, sem otimização */}
            <img src={file.posterUrl} alt="" className="h-12 w-20 shrink-0 rounded-lg object-cover" />
            <p className="text-xs text-muted">Miniatura atual. Escolha outra abaixo para trocar.</p>
          </div>
        )}
        <FramePicker source={file.url} busy={saving} cancelLabel="Cancelar" onConfirm={save} onCancel={onClose} />
      </motion.div>
    </motion.div>
  );
}
