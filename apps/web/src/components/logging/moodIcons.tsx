/** Mood keys stored by the backend (`^[a-z0-9_]{1,40}$`). Order is the picker's order. */
export const MOOD_KEYS = [
  'happy',
  'calm',
  'energetic',
  'sensitive',
  'irritable',
  'anxious',
  'sad',
] as const;
export type MoodKey = (typeof MOOD_KEYS)[number];

export type MoodIconProps = { size?: number };
export type MoodIconComponent = (p: MoodIconProps) => React.JSX.Element;

// Same faces as the mobile app (period-app-mobile moodIcons.tsx). Placeholder set until the Figma icons arrive: a tinted face on a 48x48 viewBox. To swap in the
// final set, replace the components below (one per key, same props); nothing else needs to change.
function Face({
  size = 40,
  tint,
  children,
}: MoodIconProps & { tint: string; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill={tint} />
      {children}
    </svg>
  );
}

const line = {
  stroke: 'var(--c-mood-ink)',
  strokeWidth: 2.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
} as const;

const Eyes = () => (
  <>
    <circle cx="17.5" cy="20" r="2.2" fill={'var(--c-mood-ink)'} />
    <circle cx="30.5" cy="20" r="2.2" fill={'var(--c-mood-ink)'} />
  </>
);

const HappyIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-happy)'} {...p}>
    <Eyes />
    <path d="M15.5 27.5c4.5 6 12.5 6 17 0" {...line} />
  </Face>
);
const CalmIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-calm)'} {...p}>
    <path d="M14.5 20.5c1.8 1.8 4.2 1.8 6 0M27.5 20.5c1.8 1.8 4.2 1.8 6 0" {...line} />
    <path d="M19 29c2.8 2.2 7.2 2.2 10 0" {...line} />
  </Face>
);
const EnergeticIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-energetic)'} {...p}>
    <path d="M14.5 21.5c1-3 5-3 6 0M27.5 21.5c1-3 5-3 6 0" {...line} />
    <path d="M16 27h16c-1 5.5-4.2 8-8 8s-7-2.5-8-8z" fill={'var(--c-mood-ink)'} {...line} />
    <path d="M39 7v5M36.5 9.5h5" {...line} />
  </Face>
);
const SensitiveIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-sensitive)'} {...p}>
    <Eyes />
    <circle cx="13.5" cy="27" r="2.6" fill={'var(--c-rose-mid)'} />
    <circle cx="34.5" cy="27" r="2.6" fill={'var(--c-rose-mid)'} />
    <path d="M19.5 31c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0" {...line} />
  </Face>
);
const IrritableIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-irritable)'} {...p}>
    <path d="M14 15.5l6 2.5M34 15.5l-6 2.5" {...line} />
    <Eyes />
    <path d="M18 31h12" {...line} />
  </Face>
);
const AnxiousIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-anxious)'} {...p}>
    <path d="M14 15c2-1.5 4.5-1.8 6.5-1M34 15c-2-1.5-4.5-1.8-6.5-1" {...line} />
    <Eyes />
    <path
      d="M16.5 31c1.25-1.5 2.5-1.5 3.75 0s2.5 1.5 3.75 0 2.5-1.5 3.75 0 2.5 1.5 3.75 0"
      {...line}
    />
  </Face>
);
const SadIcon: MoodIconComponent = (p) => (
  <Face tint={'var(--c-mood-sad)'} {...p}>
    <Eyes />
    <path d="M17 32.5c4-4.5 10-4.5 14 0" {...line} />
    <path d="M32.5 24.5c1.4 2 2 3.2 2 4a2 2 0 0 1-4 0c0-.8.6-2 2-4z" fill={'var(--c-mood-tear)'} />
  </Face>
);

/** The single place that maps a mood key to its icon. */
export const moodIcons: Record<MoodKey, MoodIconComponent> = {
  happy: HappyIcon,
  calm: CalmIcon,
  energetic: EnergeticIcon,
  sensitive: SensitiveIcon,
  irritable: IrritableIcon,
  anxious: AnxiousIcon,
  sad: SadIcon,
};

export function isMoodKey(value: string): value is MoodKey {
  return (MOOD_KEYS as readonly string[]).includes(value);
}
