// View Transition quando existe; senão (ou com menos movimento) só aplica a mudança.
export function transition(update) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return Promise.resolve();
  }
  // data-vt desliga a entrada própria da janela: quem anima agora é o navegador.
  const root = document.documentElement;
  root.dataset.vt = "";
  const vt = document.startViewTransition(update);
  // A barra do navegador do celular mudando de altura cancela a animação; a troca acontece igual.
  vt.ready.catch(() => {});
  return vt.finished.catch(() => {}).finally(() => delete root.dataset.vt);
}
