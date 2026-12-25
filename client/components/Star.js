// A estrela de quatro pontas é o marcador do site: seção atual, item em foco, destaque.
export default function Star({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 0c.9 7.2 4.8 11.1 12 12-7.2.9-11.1 4.8-12 12-.9-7.2-4.8-11.1-12-12C7.200 11.100 11.100 7.200 12 0Z" />
    </svg>
  );
}
