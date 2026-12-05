import {
  addDays,
  daysBetween,
  fromLocalDate,
  phaseOf,
  type buildCycles,
  type LocalDate,
} from '@enlune/core';
import styles from './calendar.module.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDate(date: LocalDate): string {
  const d = fromLocalDate(date);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** The cycle that contains `date`, as its first day and its length in days. */
export function cycleAt(
  date: LocalDate,
  cycles: ReturnType<typeof buildCycles>,
): { start: LocalDate; length: number } | null {
  const cycle = cycles.find((c) => date >= c.start && date < c.next);
  return cycle ? { start: cycle.start, length: daysBetween(cycle.start, cycle.next) } : null;
}

/** The current cycle as one bar per day coloured by phase, with a marker on today. */
export function CycleStrip({
  today,
  cycles,
}: {
  today: LocalDate;
  cycles: ReturnType<typeof buildCycles>;
}) {
  const cycle = cycleAt(today, cycles);
  if (!cycle) return null;
  const day = daysBetween(cycle.start, today) + 1;
  const end = addDays(cycle.start, cycle.length - 1);
  const days = Array.from({ length: cycle.length }, (_, i) => addDays(cycle.start, i));
  return (
    <div
      className={styles.strip}
      role="img"
      aria-label={`Cycle day ${day} of ${cycle.length}, started ${shortDate(cycle.start)}`}
      data-testid="cycle-strip"
    >
      <div className={styles.bars} aria-hidden="true">
        {days.map((date, i) => {
          const phase = phaseOf(date, cycles);
          return (
            <span key={date} className={styles.slot}>
              <span className={`${styles.bar} ${phase ? styles[`strip-${phase}`] : ''}`} />
              {i === day - 1 ? <span className={styles.marker} /> : null}
            </span>
          );
        })}
      </div>
      <div className={styles.stripLabels} aria-hidden="true">
        <span>Day 1 · {shortDate(cycle.start)}</span>
        <strong>Day {day} · today</strong>
        <span>
          Day {cycle.length} · {shortDate(end)}
        </span>
      </div>
    </div>
  );
}
