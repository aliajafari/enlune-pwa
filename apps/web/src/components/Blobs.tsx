import styles from './Blobs.module.css';

type Blob = {
  color: string;
  size: number;
  blur: number;
  opacity: number;
  top?: number;
  bottom?: number;
  /** Leading edge (left in LTR, right in RTL). */
  start?: number;
  end?: number;
};

/** Blob layouts copied from the design artboards (390 x 844). */
export const blobLayouts = {
  welcome: [
    { color: 'var(--c-rose-soft)', size: 320, blur: 70, opacity: 0.85, top: -90, start: -110 },
    { color: 'var(--c-mint-mid)', size: 280, blur: 70, opacity: 0.85, top: 220, end: -140 },
    {
      color: 'var(--c-lavender-mid)',
      size: 300,
      blur: 80,
      opacity: 0.85,
      bottom: -120,
      start: -60,
    },
  ],
  form: [
    { color: 'var(--c-rose-soft)', size: 320, blur: 70, opacity: 0.8, top: -110, end: -120 },
    { color: 'var(--c-mint-mid)', size: 280, blur: 70, opacity: 0.7, top: 330, start: -150 },
    { color: 'var(--c-lavender-mid)', size: 300, blur: 80, opacity: 0.8, bottom: -140, end: -80 },
  ],
} satisfies Record<string, Blob[]>;

/** Soft pastel blobs behind auth screens: real CSS blur on the web. */
export function Blobs({ layout }: { layout: Blob[] }) {
  return (
    <div className={styles.layer} aria-hidden="true" data-testid="blobs">
      {layout.map((b, i) => (
        <span
          key={i}
          className={styles.blob}
          style={{
            width: b.size,
            height: b.size,
            background: b.color,
            opacity: b.opacity,
            filter: `blur(${b.blur}px)`,
            insetBlockStart: b.top,
            insetBlockEnd: b.bottom,
            insetInlineStart: b.start,
            insetInlineEnd: b.end,
          }}
        />
      ))}
    </div>
  );
}
