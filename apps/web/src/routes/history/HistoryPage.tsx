import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { commonErrorMessage, type CycleHistoryEntry, type CycleHistoryStats } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { PlusSheet } from '@/components/logging/PlusSheet';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useCycleHistory } from '@/lib/account';
import { barShares, formatDays, formatRange } from './format';
import styles from './history.module.css';

const PLUS_TEXT =
  'Enlune Plus shows every cycle you have logged with your averages. Start it in the Enlune app and it works here too, on the same account.';

/** Past cycles, newest first. Free: the latest 3. Enlune Plus: all of them with averages. */
export function HistoryPage() {
  const history = useCycleHistory();
  const reveal = useReveal();
  const [plus, setPlus] = useState(false);
  const data = history.data;
  const hidden = data ? data.totalCount - data.cycles.length : 0;

  return (
    <>
      <ScreenHeader title="Cycle history" />
      <div className={styles.body}>
        {history.isError ? (
          <>
            <FormAlert message={commonErrorMessage(history.error)} />
            <Button variant="outline" onClick={() => void history.refetch()}>
              Try again
            </Button>
          </>
        ) : !data ? (
          <p className={styles.note}>Loading…</p>
        ) : data.cycles.length === 0 ? (
          <motion.section className={styles.card} {...reveal(0)}>
            <h2 className={styles.cardTitle}>No cycles yet</h2>
            <p className={styles.note}>
              Log your period on Today or the Calendar and your cycles will build up here.
            </p>
          </motion.section>
        ) : (
          <>
            <motion.div {...reveal(0)}>
              {data.stats ? (
                <Stats stats={data.stats} />
              ) : (
                <section className={styles.upsell}>
                  <h2 className={styles.upsellTitle}>See your averages</h2>
                  <p className={styles.upsellBody}>
                    Enlune Plus shows your average cycle and period length, your shortest and
                    longest cycle, and every cycle you have logged.
                  </p>
                  <Button variant="outline" onClick={() => setPlus(true)}>
                    See Enlune Plus
                  </Button>
                </section>
              )}
            </motion.div>
            <ul className={styles.list}>
              {data.cycles.map((cycle, index) => (
                <motion.li key={cycle.startDate} {...reveal(Math.min(index + 1, 8))}>
                  <CycleRow cycle={cycle} />
                </motion.li>
              ))}
            </ul>
            {hidden > 0 ? (
              <button type="button" className={styles.more} onClick={() => setPlus(true)}>
                Unlock {hidden} older {hidden === 1 ? 'cycle' : 'cycles'}
              </button>
            ) : null}
            <p className={styles.note}>
              Cycle length counts from the first day of one period to the first day of the next.
            </p>
          </>
        )}
      </div>
      <PlusSheet open={plus} onClose={() => setPlus(false)} text={PLUS_TEXT} />
    </>
  );
}

function Stats({ stats }: { stats: CycleHistoryStats }) {
  const range =
    stats.shortestCycleLengthDays !== null && stats.longestCycleLengthDays !== null
      ? stats.shortestCycleLengthDays === stats.longestCycleLengthDays
        ? `${stats.shortestCycleLengthDays}`
        : `${stats.shortestCycleLengthDays}–${stats.longestCycleLengthDays}`
      : '–';
  return (
    <div className={styles.stats}>
      <Stat
        tone="rose"
        label="Average cycle"
        value={
          stats.averageCycleLengthDays === null ? '–' : formatDays(stats.averageCycleLengthDays)
        }
      />
      <Stat
        tone="lavender"
        label="Average period"
        value={formatDays(stats.averagePeriodLengthDays)}
      />
      <Stat tone="mint" label="Cycle range" value={range} />
    </div>
  );
}

function Stat({
  tone,
  label,
  value,
}: {
  tone: 'rose' | 'lavender' | 'mint';
  label: string;
  value: string;
}) {
  return (
    <div
      role="img"
      aria-label={`${label}: ${value === '–' ? 'not enough data' : `${value} days`}`}
      className={`${styles.stat} ${styles[tone]}`}
    >
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statUnit}>days</span>
    </div>
  );
}

function CycleRow({ cycle }: { cycle: CycleHistoryEntry }) {
  const reduce = useReducedMotion();
  const current = cycle.cycleLengthDays === null;
  const shares = barShares(cycle.periodLengthDays, cycle.cycleLengthDays);
  const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
  const label = `${formatRange(cycle.startDate, cycle.endDate)}, period ${days(
    cycle.periodLengthDays,
  )}, ${current ? 'current cycle' : `cycle ${cycle.cycleLengthDays} days`}`;
  const grow = (share: number) => ({
    initial: reduce ? false : { width: 0 },
    animate: { width: `${share * 100}%` },
    transition: { duration: reduce ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
  });
  return (
    <section className={styles.card} aria-label={label}>
      <div className={styles.rowTop}>
        <span className={styles.rowDates}>{formatRange(cycle.startDate, cycle.endDate)}</span>
        <span className={`${styles.rowLength} ${current ? styles.rowCurrent : ''}`}>
          {current ? 'Current cycle' : `${cycle.cycleLengthDays} days`}
        </span>
      </div>
      <div className={styles.track} aria-hidden="true">
        <motion.span
          className={`${styles.bar} ${current ? styles.barCurrent : styles.barCycle}`}
          {...grow(shares.cycle)}
        />
        <motion.span className={`${styles.bar} ${styles.barPeriod}`} {...grow(shares.period)} />
      </div>
      <span className={styles.rowPeriod}>Period {days(cycle.periodLengthDays)}</span>
    </section>
  );
}
