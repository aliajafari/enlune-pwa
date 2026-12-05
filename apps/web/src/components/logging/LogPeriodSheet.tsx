import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  commonErrorMessage,
  formatLongDate,
  toLocalDate,
  type BleedingLevel,
  type LocalDate,
} from '@enlune/core';
import { Button } from '../Button';
import { FormAlert } from '../FormAlert';
import { CalendarIcon } from '../icons';
import { Sheet } from '../Sheet';
import { useBleedingMutations } from '@/lib/tracking';
import styles from './logging.module.css';

export const BLEEDING_LEVELS: { level: BleedingLevel; label: string; fill: string }[] = [
  { level: 'spotting', label: 'Spotting', fill: 'var(--c-rose-tint)' },
  { level: 'light', label: 'Light', fill: 'var(--c-rose-soft)' },
  { level: 'medium', label: 'Medium', fill: 'var(--c-rose-mid)' },
  { level: 'heavy', label: 'Heavy', fill: 'var(--c-rose-strong)' },
];

/** Drop that fills darker as the bleeding gets heavier. */
function Drop({ fill }: { fill: string }) {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3c-3 4.2-6 7.6-6 11.2a6 6 0 0 0 12 0C18 10.6 15 7.2 12 3z"
        fill={fill}
        stroke="var(--c-rose-strong)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Pick how heavy the bleeding was on one day, save it, or remove a logged day. */
export function LogPeriodSheet({
  open,
  onClose,
  date,
  existing,
  onOpenCalendar,
}: {
  open: boolean;
  onClose: () => void;
  date: LocalDate;
  /** The level already logged for this day, if any. */
  existing: BleedingLevel | null;
  /** Shows "Log other days in the calendar" (Today). */
  onOpenCalendar?: () => void;
}) {
  const isToday = date === toLocalDate(new Date());
  return (
    <Sheet open={open} onClose={onClose} title={isToday ? 'Period today?' : 'Log period'}>
      {/* Remounted per day so the form starts from that day's saved level. */}
      <LogPeriodForm
        key={`${date}-${existing}`}
        date={date}
        existing={existing}
        isToday={isToday}
        onDone={onClose}
        onOpenCalendar={
          onOpenCalendar
            ? () => {
                onClose();
                onOpenCalendar();
              }
            : undefined
        }
      />
    </Sheet>
  );
}

function LogPeriodForm({
  date,
  existing,
  isToday,
  onDone,
  onOpenCalendar,
}: {
  date: LocalDate;
  existing: BleedingLevel | null;
  isToday: boolean;
  onDone: () => void;
  onOpenCalendar?: () => void;
}) {
  const reduce = useReducedMotion();
  const { save, remove } = useBleedingMutations();
  const [level, setLevel] = useState<BleedingLevel>(existing ?? 'medium');
  const [problem, setProblem] = useState<string | null>(null);
  const busy = save.isPending || remove.isPending;

  const run = async (action: () => Promise<unknown>) => {
    setProblem(null);
    try {
      await action();
      onDone();
    } catch (error) {
      setProblem(commonErrorMessage(error));
    }
  };

  return (
    <div className={styles.form}>
      <p className={styles.date}>{formatLongDate(date)} · Tap how heavy it is</p>
      {problem ? <FormAlert message={problem} /> : null}
      <div role="radiogroup" aria-label="Bleeding" className={styles.levels}>
        {BLEEDING_LEVELS.map((item) => {
          const selected = item.level === level;
          return (
            <motion.button
              key={item.level}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`${styles.levelCard} ${selected ? styles.levelCardOn : ''}`}
              whileTap={reduce ? undefined : { scale: 0.94 }}
              onClick={() => setLevel(item.level)}
            >
              <Drop fill={item.fill} />
              {item.label}
            </motion.button>
          );
        })}
      </div>
      {onOpenCalendar ? (
        <button type="button" className={styles.calendarLink} onClick={onOpenCalendar}>
          <CalendarIcon size={20} />
          Log other days in the calendar
        </button>
      ) : null}
      <Button
        loading={save.isPending}
        disabled={busy}
        onClick={() => void run(() => save.mutateAsync({ date, level }))}
      >
        Save
      </Button>
      {existing ? (
        <Button
          variant="outline"
          loading={remove.isPending}
          disabled={busy}
          onClick={() => void run(() => remove.mutateAsync(date))}
        >
          Remove this day
        </Button>
      ) : isToday ? (
        <button type="button" className={styles.textButton} onClick={onDone}>
          No period today
        </button>
      ) : null}
    </div>
  );
}
