import { useState } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import {
  cycleSegments,
  formatLongDate,
  fromLocalDate,
  toLocalDate,
  todayStatus,
  type LocalDate,
} from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { ChevronForwardIcon } from '@/components/icons';
import { DailyLogSheet } from '@/components/logging/DailyLogSheet';
import { LogPeriodSheet } from '@/components/logging/LogPeriodSheet';
import { useMeContext } from '@/lib/queries';
import { useCalendarSummary, usePhaseData } from '@/lib/tracking';
import { CycleRing, RING_COLORS } from './CycleRing';
import { BellButton } from '../inbox/BellButton';
import { ForToday } from './ForToday';
import styles from './today.module.css';

const CONFIDENCE_LABEL = { low: 'Low confidence', medium: 'Medium confidence' } as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "In 5 days", "Expected tomorrow", "Expected today", "3 days late". */
export function periodCountdown(days: number): string {
  if (days === 0) return 'Expected today';
  if (days === 1) return 'Expected tomorrow';
  if (days > 1) return `In ${days} days`;
  return days === -1 ? '1 day late' : `${-days} days late`;
}

/** "Oct 21 – Oct 25" */
export function dateRange(start: LocalDate, end: LocalDate): string {
  const short = (value: LocalDate) => {
    const d = fromLocalDate(value);
    return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  };
  return `${short(start)} – ${short(end)}`;
}

/** "Based on 2 logged cycles." or the default-length note before any history. */
export function basisNote(sampleSize: number): string {
  if (sampleSize <= 0) return 'Based on a typical 28-day cycle until you log more.';
  return `Based on ${sampleSize} logged cycle${sampleSize === 1 ? '' : 's'}.`;
}

/** Today tab: cycle ring, next period forecast, logging shortcuts and tips for the phase. */
export function TodayPage() {
  const me = useMeContext();
  const navigate = useNavigate();
  const reveal = useReveal();
  const data = usePhaseData();
  const today = toLocalDate(new Date());
  const summary = useCalendarSummary(today, today);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  const status = todayStatus(today, data.periods, data.prediction);
  const todayBleeding = summary.data?.days[0]?.bleedingLevel ?? null;
  const name = me.data?.profile.displayName;

  return (
    <div className={styles.page}>
      <motion.header className={styles.top} {...reveal(0)}>
        <div>
          <p className={styles.date}>{formatLongDate(today)}</p>
          <h1 className={styles.title}>{name ? `Hi, ${name}` : 'Today'}</h1>
        </div>
        <BellButton />
      </motion.header>

      {data.isError ? (
        <motion.div className={styles.stack} {...reveal(1)}>
          <FormAlert message="Couldn't load your cycle." />
          <Button variant="outline" onClick={() => void data.refetch()}>
            Try again
          </Button>
        </motion.div>
      ) : data.isLoading ? (
        <p className={styles.loading}>Loading your cycle…</p>
      ) : status.cycleDay !== null && status.cycleLength !== null ? (
        <>
          <motion.section className={styles.ringCard} {...reveal(1)}>
            <CycleRing
              day={status.cycleDay}
              length={status.cycleLength}
              phase={status.phase}
              segments={cycleSegments(status.cycleLength, status.periodDays ?? 1)}
            />
            <ul className={styles.legend} aria-label="Ring legend">
              <li>
                <span className={styles.dot} style={{ background: RING_COLORS.period }} />
                Period
              </li>
              <li>
                <span className={styles.dot} style={{ background: RING_COLORS.fertile }} />
                Fertile window
              </li>
              <li>
                <span className={`${styles.dot} ${styles.dotRing}`} />
                Today
              </li>
            </ul>
            <Link to="/calendar" className={styles.phasesLink}>
              See phases by date
              <span className="flip-rtl">
                <ChevronForwardIcon size={16} />
              </span>
            </Link>
          </motion.section>
          {data.prediction && status.daysUntilPeriod !== null ? (
            <motion.section className={styles.nextCard} aria-label="Next period" {...reveal(2)}>
              <div className={styles.nextHead}>
                <span className={styles.nextLabel}>Next period</span>
                <span className={styles.confidence}>
                  {CONFIDENCE_LABEL[data.prediction.confidence]}
                </span>
              </div>
              <p className={styles.nextValue}>
                {dateRange(
                  data.prediction.nextPeriod.startDate,
                  data.prediction.nextPeriod.endDate,
                )}
              </p>
              <p className={styles.countdown}>{periodCountdown(status.daysUntilPeriod)}</p>
              <p className={styles.nextFoot}>
                {basisNote(data.prediction.cycleLength.sampleSize)} An estimate, not medical advice.
              </p>
            </motion.section>
          ) : null}
        </>
      ) : (
        <motion.section className={styles.nextCard} {...reveal(1)}>
          <p className={styles.nextValue}>Log your last period</p>
          <p className={styles.nextDetail}>
            Enlune needs one period to show your cycle day and predict the next one.
          </p>
        </motion.section>
      )}

      <motion.div className={styles.buttons} {...reveal(3)}>
        <Button onClick={() => setPeriodOpen(true)}>
          {todayBleeding ? 'Edit today’s period log' : 'Log period'}
        </Button>
        <Button variant="outline" onClick={() => setLogOpen(true)}>
          How I feel today
        </Button>
      </motion.div>

      {status.phase ? (
        <motion.div {...reveal(4)}>
          <ForToday phase={status.phase} onMore={() => void navigate('/recommendations')} />
        </motion.div>
      ) : null}

      <LogPeriodSheet
        open={periodOpen}
        onClose={() => setPeriodOpen(false)}
        date={today}
        existing={todayBleeding}
        onOpenCalendar={() => void navigate('/calendar')}
      />
      <DailyLogSheet open={logOpen} onClose={() => setLogOpen(false)} date={today} />
    </div>
  );
}
