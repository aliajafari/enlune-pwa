import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  daysInMonth,
  formatLongDate,
  formatMonth,
  fromLocalDate,
  toLocalDate,
  type LocalDate,
} from '@enlune/core';
import { ChevronBackIcon, ChevronForwardIcon } from '../icons';
import styles from './pickers.module.css';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export type MonthCalendarProps = {
  value: LocalDate | null;
  onSelect: (date: LocalDate) => void;
  /** Inclusive bounds as YYYY-MM-DD. */
  minDate: LocalDate;
  maxDate: LocalDate;
};

/** Month grid, weeks from Sunday. A new month slides in from the side it came from. */
export function MonthCalendar({ value, onSelect, minDate, maxDate }: MonthCalendarProps) {
  const reduce = useReducedMotion();
  const initial = fromLocalDate(value ?? maxDate);
  const [cursor, setCursor] = useState({ year: initial.getFullYear(), month: initial.getMonth() });
  const [direction, setDirection] = useState<1 | -1>(1);

  const lead = new Date(cursor.year, cursor.month, 1).getDay();
  const total = daysInMonth(cursor.year, cursor.month);
  const cells: (LocalDate | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) =>
      toLocalDate(new Date(cursor.year, cursor.month, i + 1)),
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const current = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
  const canPrev = current > minDate.slice(0, 7);
  const canNext = current < maxDate.slice(0, 7);
  const shift = (delta: 1 | -1) => {
    const d = new Date(cursor.year, cursor.month + delta, 1);
    setDirection(delta);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <div className={styles.calendar}>
      <div className={styles.calHeader}>
        <button
          type="button"
          className={styles.calNav}
          aria-label="Previous month"
          disabled={!canPrev}
          onClick={() => shift(-1)}
        >
          <span className="flip-rtl">
            <ChevronBackIcon size={20} />
          </span>
        </button>
        <p className={styles.calMonth} aria-live="polite">
          {formatMonth(cursor.year, cursor.month)}
        </p>
        <button
          type="button"
          className={styles.calNav}
          aria-label="Next month"
          disabled={!canNext}
          onClick={() => shift(1)}
        >
          <span className="flip-rtl">
            <ChevronForwardIcon size={20} />
          </span>
        </button>
      </div>
      <div className={styles.week} aria-hidden="true">
        {WEEKDAYS.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className={styles.gridClip}>
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <motion.div
            key={current}
            className={styles.grid}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: reduce ? 0 : `${d * 30}%`, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: reduce ? 0 : `${d * -30}%`, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduce ? 0 : 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {cells.map((date, i) =>
              date ? (
                <button
                  key={date}
                  type="button"
                  className={`${styles.day} ${date === value ? styles.daySelected : ''}`}
                  aria-label={formatLongDate(date)}
                  aria-pressed={date === value}
                  disabled={date < minDate || date > maxDate}
                  onClick={() => onSelect(date)}
                >
                  {date === value ? (
                    <motion.span
                      className={styles.ring}
                      initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', damping: 18, stiffness: 380 }}
                    />
                  ) : null}
                  <span className={styles.dayText}>{Number(date.slice(8))}</span>
                </button>
              ) : (
                <span key={`empty-${i}`} />
              ),
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
