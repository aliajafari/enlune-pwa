import styles from './Avatar.module.css';

/** Round photo, or the first letter of the name on a rose circle. */
export function Avatar({
  name,
  src,
  size = 76,
  tone = 'rose',
}: {
  name: string;
  src?: string | null;
  size?: number;
  tone?: 'rose' | 'lavender' | 'mint' | 'peach';
}) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      className={`${styles.avatar} ${styles[tone]}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" className={styles.photo} /> : initial}
    </span>
  );
}
