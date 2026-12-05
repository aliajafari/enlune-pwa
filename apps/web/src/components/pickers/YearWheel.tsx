import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import styles from './pickers.module.css';

/** Width of one year in the row; the row snaps to it. */
export const YEAR_ITEM_WIDTH = 64;

/** Year under the centre marker at scroll offset `x`, kept inside [min, max]. */
export function yearAtOffset(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, min + Math.round(Math.abs(x) / YEAR_ITEM_WIDTH)));
}

export type YearWheelProps = {
  value: number;
  min: number;
  max: number;
  onChange: (year: number) => void;
  label?: string;
};

/**
 * Horizontal row of years that snaps under a fixed centre marker. Scroll or swipe through
 * decades, click a year, or use the arrow keys (the row is one slider for assistive tech). The
 * value follows the year under the marker while the row moves.
 */
export function YearWheel({ value, min, max, onChange, label = 'Year' }: YearWheelProps) {
  const reduce = useReducedMotion();
  const row = useRef<HTMLDivElement>(null);
  // The year this row last reported or was told; any other prop value came from outside.
  const shown = useRef(value);
  const years = useMemo(() => Array.from({ length: max - min + 1 }, (_, i) => min + i), [min, max]);

  const scrollToYear = (year: number, smooth: boolean) => {
    // scrollIntoView centres the year in the row and handles right-to-left scrolling.
    const item = row.current?.children[year - min];
    if (!(item instanceof HTMLElement) || typeof item.scrollIntoView !== 'function') return;
    item.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  useLayoutEffect(() => {
    scrollToYear(shown.current, false);
    // Only on mount: later moves come from the user or the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (value === shown.current) return;
    shown.current = value;
    scrollToYear(value, !reduce);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const report = (year: number) => {
    if (year === shown.current) return;
    shown.current = year;
    onChange(year);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
      PageUp: 10,
      PageDown: -10,
    };
    let next: number;
    if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    else if (keys[e.key] !== undefined) next = value + keys[e.key]!;
    else return;
    e.preventDefault();
    next = Math.min(max, Math.max(min, next));
    if (next !== value) onChange(next);
  };

  return (
    <div
      className={styles.wheel}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onKeyDown={onKeyDown}
    >
      <span className={styles.marker} aria-hidden="true" />
      <div
        ref={row}
        className={styles.wheelRow}
        onScroll={(e) => report(yearAtOffset(e.currentTarget.scrollLeft, min, max))}
      >
        {years.map((year) => (
          <button
            key={year}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={`${styles.year} ${year === value ? styles.yearOn : ''}`}
            onClick={() => {
              if (year !== value) onChange(year);
            }}
          >
            {year}
          </button>
        ))}
      </div>
    </div>
  );
}
