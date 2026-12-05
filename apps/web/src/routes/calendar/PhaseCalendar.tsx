import { useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  daysInMonth,
  formatLongDate,
  formatMonth,
  PHASE_LABEL,
  phaseOf,
  toLocalDate,
  type buildCycles,
  type CalendarDaySummary,
  type LocalDate,
  type Phase,
} from '@enlune/core';
import { ChevronBackIcon, ChevronForwardIcon } from '@/components/icons';
import { LEGEND_NAME } from './phaseText';
import styles from './calendar.module.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Horizontal travel (px) after which a released drag turns the month. */
const SWIPE_DISTANCE = 56;

export type Month = { year: number; month: number };

/** Month step for a released horizontal drag (`sign` -1 in right-to-left layouts). */
export function swipeMonth(dx: number, sign: 1 | -1 = 1): 1 | -1 | 0 {
  if (Math.abs(dx) < SWIPE_DISTANCE) return 0;
  return dx * sign < 0 ? 1 : -1;
}

/** Entrance delay (s) of grid cell `index` (7 per row): days cascade in along diagonals. */
export function cascadeDelay(index: number): number {
  return (Math.floor(index / 7) + (index % 7)) * 0.014;
}

export function monthRange(cursor: Month): { from: LocalDate; to: LocalDate } {
  return {
    from: toLocalDate(new Date(cursor.year, cursor.month, 1)),
    to: toLocalDate(new Date(cursor.year, cursor.month, daysInMonth(cursor.year, cursor.month))),
  };
}

/**
 * Month grid coloured by cycle phase, a dot under days with a daily log and a ring on today.
 * Arrows or a sideways swipe change month; the new month slides in and its days cascade in.
 */
export function PhaseCalendar({
  month,
  onMonthChange,
  direction,
  selected,
  today,
  onSelect,
  cycles,
  summaries,
  headerAccessory,
  aboveGrid,
}: {
  month: Month;
  onMonthChange: (month: Month, direction: 1 | -1) => void;
  direction: 1 | -1 | 0;
  selected: LocalDate;
  today: LocalDate;
  onSelect: (date: LocalDate) => void;
  cycles: ReturnType<typeof buildCycles>;
  summaries: Map<LocalDate, CalendarDaySummary>;
  headerAccessory?: ReactNode;
  aboveGrid?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const dragStart = useRef<number | null>(null);
  const lead = new Date(month.year, month.month, 1).getDay();
  const cells: (LocalDate | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth(month.year, month.month) }, (_, i) =>
      toLocalDate(new Date(month.year, month.month, i + 1)),
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const shift = (delta: 1 | -1) => {
    const d = new Date(month.year, month.month + delta, 1);
    onMonthChange({ year: d.getFullYear(), month: d.getMonth() }, delta);
  };
  const key = `${month.year}-${month.month}`;
  const slide = reduce || direction === 0 ? 0 : direction * 40;

  return (
    <div className={styles.calendar}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.nav}
          aria-label="Previous month"
          onClick={() => shift(-1)}
        >
          <span className="flip-rtl">
            <ChevronBackIcon size={20} />
          </span>
        </button>
        <h1 className={styles.month} aria-live="polite">
          {formatMonth(month.year, month.month)}
        </h1>
        <button
          type="button"
          className={styles.nav}
          aria-label="Next month"
          onClick={() => shift(1)}
        >
          <span className="flip-rtl">
            <ChevronForwardIcon size={20} />
          </span>
        </button>
        {headerAccessory}
      </div>
      {aboveGrid}
      <div className={styles.gridCard}>
        <div className={styles.week} aria-hidden="true">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div
          className={styles.gridClip}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse') dragStart.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (dragStart.current === null) return;
            const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
            const step = swipeMonth(e.clientX - dragStart.current, rtl ? -1 : 1);
            dragStart.current = null;
            if (step !== 0) shift(step);
          }}
          onPointerCancel={() => {
            dragStart.current = null;
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={key}
              className={styles.grid}
              initial={{ x: `${slide}%`, opacity: slide ? 0 : 1 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: `${-slide}%`, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.26, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {cells.map((date, i) =>
                date ? (
                  <motion.div
                    key={date}
                    className={styles.cell}
                    initial={reduce || direction === 0 ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      delay: cascadeDelay(i),
                      type: 'spring',
                      damping: 18,
                      stiffness: 320,
                    }}
                  >
                    <Day
                      date={date}
                      phase={phaseOf(date, cycles)}
                      isToday={date === today}
                      selected={date === selected}
                      logged={summaries.get(date)?.hasDailyLog ?? false}
                      onSelect={onSelect}
                    />
                  </motion.div>
                ) : (
                  <span key={`empty-${i}`} className={styles.cell} />
                ),
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Day({
  date,
  phase,
  isToday,
  selected,
  logged,
  onSelect,
}: {
  date: LocalDate;
  phase: Phase | null;
  isToday: boolean;
  selected: boolean;
  logged: boolean;
  onSelect: (date: LocalDate) => void;
}) {
  const reduce = useReducedMotion();
  const label = `${formatLongDate(date)}${phase ? `, ${PHASE_LABEL[phase]}` : ''}${
    logged ? ', logged' : ''
  }${isToday ? ', today' : ''}`;
  return (
    <motion.button
      type="button"
      className={`${styles.day} ${phase ? styles[`phase-${phase}`] : ''} ${selected ? styles.daySelected : ''}`}
      aria-label={label}
      aria-pressed={selected}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      onClick={() => onSelect(date)}
    >
      <span className={styles.fill} />
      {isToday ? <span className={`${styles.todayRing} ${reduce ? '' : styles.pulse}`} /> : null}
      {selected && !isToday ? (
        <motion.span
          className={styles.selectedRing}
          initial={reduce ? false : { scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 18, stiffness: 380 }}
        />
      ) : null}
      <span className={styles.dayText}>{Number(date.slice(8))}</span>
      {logged ? <span className={styles.logDot} /> : null}
    </motion.button>
  );
}

const LEGEND: Phase[] = ['period', 'predicted', 'follicular', 'fertile', 'ovulation', 'luteal'];

/** One swatch per phase drawn like its calendar cell, plus the today ring. */
export function PhaseLegend({ active = null }: { active?: Phase | null }) {
  return (
    <ul className={styles.legend} aria-label="Legend">
      {LEGEND.map((phase) => (
        <li key={phase} className={phase === active ? styles.legendOn : undefined}>
          <span className={`${styles.swatch} ${styles[`phase-${phase}`]}`} />
          {LEGEND_NAME[phase]}
        </li>
      ))}
      <li>
        <span className={`${styles.swatch} ${styles.swatchToday}`} />
        Today
      </li>
    </ul>
  );
}
