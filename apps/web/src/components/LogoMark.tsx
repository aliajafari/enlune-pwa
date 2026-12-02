/** Enlune mark: three phase arcs around a crescent moon (from the design). */
export function LogoMark({ size = 76 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" role="img" aria-label="Enlune mark">
      <circle
        cx="36"
        cy="36"
        r="30"
        fill="var(--c-surface)"
        stroke="var(--c-mark-track)"
        strokeWidth="6"
      />
      <circle
        cx="36"
        cy="36"
        r="30"
        fill="none"
        stroke="var(--c-rose-mid)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="60 189"
        transform="rotate(-90 36 36)"
      />
      <circle
        cx="36"
        cy="36"
        r="30"
        fill="none"
        stroke="var(--c-mint-strong)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="36 189"
        strokeDashoffset="-80"
        transform="rotate(-90 36 36)"
      />
      <circle
        cx="36"
        cy="36"
        r="30"
        fill="none"
        stroke="var(--c-lavender-strong)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="30 189"
        strokeDashoffset="-130"
        transform="rotate(-90 36 36)"
      />
      <path d="M41 22a14 14 0 1 0 9 22 11 11 0 1 1-9-22z" fill="var(--c-rose-soft)" />
    </svg>
  );
}
