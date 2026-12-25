export default function SocialLinks({ className = "", large = false, items = [] }) {
  return (
    <div className={`flex flex-wrap ${large ? "gap-x-7 gap-y-1" : "gap-3"} ${className}`}>
      {items.map(({ id, href, label, icon }) => (
        <a
          key={id ?? href ?? label}
          href={href?.trim()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={large ? undefined : label}
          className={
            large
              ? "group inline-flex min-h-12 items-center gap-2.5 text-lg font-medium text-foreground"
              : "flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-lg text-foreground transition-[background-color,color,transform] duration-200 hover:bg-accent hover:text-white active:scale-95"
          }
        >
          <i className={`${icon} ${large ? "text-muted" : ""}`} aria-hidden />
          {large && <span className="link">{label}</span>}
        </a>
      ))}
    </div>
  );
}
