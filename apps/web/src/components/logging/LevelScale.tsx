import styles from './logging.module.css';

const LEVELS = Array.from({ length: 11 }, (_, i) => i);

/**
 * A 0 to 10 level as a row of bars: click a step to set it, arrow keys on the slider, "Clear"
 * goes back to not logged.
 */
export function LevelScale({
  title,
  value,
  onChange,
}: {
  title: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const lower = title.toLowerCase();
  const set = (next: number) => onChange(Math.min(10, Math.max(0, next)));
  const onKeyDown = (e: React.KeyboardEvent) => {
    const delta: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
    };
    if (e.key === 'Home') set(0);
    else if (e.key === 'End') set(10);
    else if (delta[e.key] !== undefined) set((value ?? 0) + delta[e.key]!);
    else return;
    e.preventDefault();
  };
  return (
    <div className={styles.level}>
      <div className={styles.levelHead}>
        <p className={styles.groupTitle}>{title}</p>
        <span className={value === null ? styles.levelEmpty : styles.levelValue}>
          {value === null ? 'Not logged' : `${value} / 10`}
        </span>
        {value !== null ? (
          <button
            type="button"
            className={styles.clear}
            aria-label={`Clear ${lower}`}
            onClick={() => onChange(null)}
          >
            Clear
          </button>
        ) : null}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={value ?? 0}
        aria-valuetext={value === null ? 'Not logged' : `${value} out of 10`}
        className={styles.track}
        onKeyDown={onKeyDown}
      >
        {LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            tabIndex={-1}
            aria-label={`Set ${lower} to ${level}`}
            className={styles.step}
            onClick={() => set(level)}
          >
            <span
              className={`${styles.bar} ${value !== null && level <= value ? styles.barOn : ''} ${
                value === level ? styles.barCurrent : ''
              }`}
            />
          </button>
        ))}
      </div>
      <div className={styles.ends} aria-hidden="true">
        <span>0</span>
        <span>10</span>
      </div>
    </div>
  );
}
