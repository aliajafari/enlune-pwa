import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { formatLongDate, type LocalDate } from '@enlune/core';
import { CalendarIcon, ChevronForwardIcon } from '@/components/icons';
import { MonthCalendar } from '@/components/pickers/MonthCalendar';
import { Sheet } from '@/components/Sheet';
import s from '@/components/AuthScreen.module.css';
import c from './onboarding.module.css';

/** After a day is picked the sheet stays up this long, so the selection is seen landing. */
const CLOSE_AFTER_SELECT_MS = 220;

/** "First day of your last period": a date row that opens a calendar sheet. */
export function LastPeriodField({
  value,
  dontRemember,
  onChange,
  onDontRemember,
  minDate,
  maxDate,
  error,
}: {
  value: LocalDate | null;
  dontRemember: boolean;
  onChange: (date: LocalDate) => void;
  onDontRemember: (value: boolean) => void;
  minDate: LocalDate;
  maxDate: LocalDate;
  error?: string;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );
  const label = dontRemember ? "I don't remember" : value ? formatLongDate(value) : 'Choose a date';

  return (
    <section className={c.card}>
      <h2 className={c.cardTitle}>First day of your last period</h2>
      <button
        type="button"
        className={`${c.dateRow} ${error ? c.dateRowError : ''}`}
        aria-label={`First day of your last period: ${label}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className={c.dateIcon}>
          <CalendarIcon size={20} />
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            className={`${c.dateValue} ${value || dontRemember ? '' : c.placeholder}`}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {label}
          </motion.span>
        </AnimatePresence>
        <span className="flip-rtl">
          <ChevronForwardIcon size={18} />
        </span>
      </button>
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className={`${s.link} ${c.dontRemember}`}
        onClick={() => {
          if (dontRemember) {
            onDontRemember(false);
            setOpen(true);
          } else onDontRemember(true);
        }}
      >
        {dontRemember ? 'Pick a date instead' : "I don't remember"}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="First day of your last period">
        <MonthCalendar
          value={value}
          minDate={minDate}
          maxDate={maxDate}
          onSelect={(date) => {
            onChange(date);
            onDontRemember(false);
            if (closeTimer.current) clearTimeout(closeTimer.current);
            if (reduce) setOpen(false);
            else closeTimer.current = setTimeout(() => setOpen(false), CLOSE_AFTER_SELECT_MS);
          }}
        />
      </Sheet>
    </section>
  );
}
