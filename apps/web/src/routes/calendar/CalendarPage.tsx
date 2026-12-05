import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  daysBetween,
  formatLongDate,
  fromLocalDate,
  PHASE_LABEL,
  phaseOf,
  toLocalDate,
  type LocalDate,
} from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { DailyLogSheet } from '@/components/logging/DailyLogSheet';
import { BLEEDING_LEVELS, LogPeriodSheet } from '@/components/logging/LogPeriodSheet';
import { useCalendarSummary, usePhaseData } from '@/lib/tracking';
import { CycleStrip, cycleAt } from './CycleStrip';
import { monthRange, PhaseCalendar, PhaseLegend, type Month } from './PhaseCalendar';
import { PHASE_DESCRIPTION } from './phaseText';
import styles from './calendar.module.css';

function monthOf(date: LocalDate): Month {
  const d = fromLocalDate(date);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** Calendar tab: the current cycle strip, a month of phases and the selected day's card. */
export function CalendarPage() {
  const today = toLocalDate(new Date());
  const reduce = useReducedMotion();
  const reveal = useReveal();
  const [month, setMonth] = useState<Month>(() => monthOf(today));
  const [direction, setDirection] = useState<1 | -1 | 0>(0);
  const [selected, setSelected] = useState<LocalDate>(today);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const data = usePhaseData();
  const range = monthRange(month);
  const summary = useCalendarSummary(range.from, range.to);
  const summaries = useMemo(
    () => new Map((summary.data?.days ?? []).map((day) => [day.localDate, day])),
    [summary.data],
  );

  const day = summaries.get(selected);
  const phase = phaseOf(selected, data.cycles);
  const level = day?.bleedingLevel ?? null;
  const levelLabel = BLEEDING_LEVELS.find((l) => l.level === level)?.label;
  const cycle = cycleAt(selected, data.cycles);
  const cycleDay = cycle ? daysBetween(cycle.start, selected) + 1 : null;

  const current = monthOf(today);
  const onCurrentMonth = month.year === current.year && month.month === current.month;
  const goToday = () => {
    if (!onCurrentMonth) {
      const later = month.year * 12 + month.month > current.year * 12 + current.month;
      setDirection(later ? -1 : 1);
      setMonth(current);
    }
    setSelected(today);
  };

  return (
    <div className={styles.page}>
      <motion.div {...reveal(0)}>
        <PhaseCalendar
          month={month}
          direction={direction}
          onMonthChange={(next, dir) => {
            setDirection(dir);
            setMonth(next);
          }}
          selected={selected}
          today={today}
          onSelect={setSelected}
          cycles={data.cycles}
          summaries={summaries}
          headerAccessory={
            <button
              type="button"
              className={styles.todayChip}
              aria-label="Jump to today"
              disabled={onCurrentMonth && selected === today}
              onClick={goToday}
            >
              Today
            </button>
          }
          aboveGrid={<CycleStrip today={today} cycles={data.cycles} />}
        />
      </motion.div>
      <motion.div {...reveal(1)}>
        <PhaseLegend active={phase} />
      </motion.div>
      <motion.section className={styles.card} aria-label="Selected day" {...reveal(2)}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selected}
            className={styles.detail}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <div className={styles.detailTop}>
              {phase ? (
                <span className={`${styles.badge} ${styles[`badge-${phase}`]}`}>
                  {PHASE_LABEL[phase]}
                </span>
              ) : (
                <span />
              )}
              {cycleDay ? (
                <span className={styles.cycleDay}>
                  Cycle day {cycleDay}
                  {selected === today ? ' · Today' : ''}
                </span>
              ) : null}
            </div>
            <h2 className={styles.detailDate}>{formatLongDate(selected)}</h2>
            <p className={styles.detailText}>
              {phase
                ? PHASE_DESCRIPTION[phase]
                : 'Log a period to see your phases on the calendar.'}
            </p>
            {levelLabel ? <p className={styles.detailLine}>Bleeding: {levelLabel}</p> : null}
            {day?.hasDailyLog ? (
              <p className={styles.detailLine}>
                Logged: {day.symptomCount} symptom{day.symptomCount === 1 ? '' : 's'},{' '}
                {day.moodCount} mood{day.moodCount === 1 ? '' : 's'}
              </p>
            ) : null}
          </motion.div>
        </AnimatePresence>
        <div className={styles.actions}>
          <Button disabled={selected > today} onClick={() => setPeriodOpen(true)}>
            {level ? 'Edit period log' : 'Log period'}
          </Button>
          <Button variant="outline" disabled={selected > today} onClick={() => setLogOpen(true)}>
            {day?.hasDailyLog ? 'Edit how I feel' : 'How I feel'}
          </Button>
        </div>
      </motion.section>
      <LogPeriodSheet
        open={periodOpen}
        onClose={() => setPeriodOpen(false)}
        date={selected}
        existing={level}
      />
      <DailyLogSheet open={logOpen} onClose={() => setLogOpen(false)} date={selected} />
    </div>
  );
}
