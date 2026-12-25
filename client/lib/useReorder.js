"use client";
import { useState } from "react";

function moved(list, from, to) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

// Mover só mexe no estado local; a ordem vai para o servidor uma vez, em "Salvar ordem".
export default function useReorder(list, setList, onSave) {
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  function move(i, dir) {
    const to = i + dir;
    if (to < 0 || to >= list.length) return;
    setList(moved(list, i, to));
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    try {
      await onSave();
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }

  // Troca a lista inteira (itens com subitens).
  function replace(next) {
    setList(next);
    setDirty(true);
  }

  return { dirty, saving, replace, moveUp: (i) => move(i, -1), moveDown: (i) => move(i, 1), save };
}
