import { motion } from 'motion/react';
import {
  daysBetween,
  formatLongDate,
  toLocalDate,
  type PartnerDashboard,
  type PartnerLink,
} from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { RollingNumber } from '@/components/pickers/RollingNumber';
import { periodCountdown } from '@/routes/today/TodayPage';
import { dayRange, isPaymentRequired, shortDay } from './copy';
import { FeelingPicker, FeelingsList } from './Feelings';
import { useDashboard } from './usePartner';
import styles from './partner.module.css';

/** Partner side of a link (free): what the owner shares today, plus feelings both ways. */
export function SupportView({
  link,
  myAccountId,
  name,
}: {
  link: PartnerLink;
  myAccountId: string;
  name: string;
}) {
  const today = toLocalDate(new Date());
  const dashboard = useDashboard(link.id, today);
  const reveal = useReveal();
  const paused = isPaymentRequired(dashboard.error);

  return (
    <div className={styles.page}>
      <motion.header className={styles.supportHead} {...reveal(0)}>
        <div className={styles.linkHeadText}>
          <p className={styles.sub}>{formatLongDate(today).replace(/, \d{4}$/, '')}</p>
          <h1 className={styles.supportTitle}>Supporting {name}</h1>
        </div>
        <Avatar name={name} size={56} />
      </motion.header>

      {paused ? (
        <motion.section className={styles.lavenderCard} {...reveal(1)}>
          <h2 className={styles.lavenderTitle}>Sharing is paused</h2>
          <p className={styles.cardText}>
            {name}&apos;s Enlune Plus has ended, so their cycle isn&apos;t shared right now. You can
            still send feelings.
          </p>
        </motion.section>
      ) : dashboard.isError ? (
        <motion.div className={styles.stack} {...reveal(1)}>
          <FormAlert message={`Couldn't load how ${name} is doing.`} />
          <Button variant="outline" onClick={() => void dashboard.refetch()}>
            Try again
          </Button>
        </motion.div>
      ) : dashboard.data ? (
        <Shared data={dashboard.data} today={today} name={name} />
      ) : (
        <p className={styles.empty}>Loading…</p>
      )}

      <motion.div {...reveal(3)}>
        <FeelingPicker linkId={link.id} />
      </motion.div>
      <motion.section className={styles.section} {...reveal(4)}>
        <h2 className={styles.heading}>Feelings</h2>
        <FeelingsList linkId={link.id} myAccountId={myAccountId} partnerName={name} />
      </motion.section>
      <p className={styles.note}>
        {name} chose what you can see. Their notes, doctor chats and full history stay private.
      </p>
    </div>
  );
}

function Shared({ data, today, name }: { data: PartnerDashboard; today: string; name: string }) {
  const reveal = useReveal();
  const prediction = data.predictionSummary;
  const status = data.dailyStatus;
  const cycle = data.cycleSummary;
  if (prediction === undefined && !status && !cycle) {
    return (
      <motion.section className={styles.card} {...reveal(1)}>
        <p className={styles.note}>{name} isn&apos;t sharing their cycle right now.</p>
      </motion.section>
    );
  }
  return (
    <>
      {prediction !== undefined ? (
        <motion.section className={styles.lavenderCard} aria-label="Next period" {...reveal(1)}>
          <div className={styles.predHead}>
            <span className={styles.lavenderTitle}>Next period</span>
            {prediction ? (
              <span className={styles.pill}>
                {periodCountdown(daysBetween(today, prediction.nextPeriod.startDate))}
              </span>
            ) : null}
          </div>
          <p className={styles.predValue}>
            {prediction
              ? dayRange(prediction.nextPeriod.startDate, prediction.nextPeriod.endDate)
              : 'Not enough history yet'}
          </p>
          <p className={styles.cardText}>
            {prediction
              ? `An estimate with ${prediction.confidence} confidence, not medical advice.`
              : `A forecast appears once ${name} has logged a few periods.`}
          </p>
        </motion.section>
      ) : null}
      {status || cycle ? (
        <motion.section
          className={styles.card}
          aria-label={`How ${name} is doing today`}
          {...reveal(2)}
        >
          <h2 className={styles.cardTitle}>How {name} is doing today</h2>
          {status ? (
            status.hasLog ? (
              <div className={styles.grid}>
                <Stat label="Pain" value={status.painLevel} suffix=" / 10" />
                <Stat label="Energy" value={status.energyLevel} suffix=" / 10" />
                <Stat label="Symptoms" value={status.symptomCount} suffix=" logged" />
                <Stat label="Moods" value={status.moodCount} suffix=" logged" />
              </div>
            ) : (
              <p className={styles.note}>Nothing logged today yet.</p>
            )
          ) : null}
          {cycle ? (
            <p className={styles.note}>
              {cycle.latestBleedingDate
                ? `Last period day logged: ${shortDay(cycle.latestBleedingDate)}${
                    cycle.latestBleedingLevel ? `, ${cycle.latestBleedingLevel}` : ''
                  }`
                : 'No period days logged yet.'}
            </p>
          ) : null}
        </motion.section>
      ) : null}
    </>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number | null; suffix: string }) {
  return (
    <div
      className={styles.stat}
      role="img"
      aria-label={`${label}: ${value === null ? 'not logged' : `${value}${suffix}`}`}
    >
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>
        {value === null ? '–' : <RollingNumber value={value} />}
        {value === null ? null : suffix}
      </span>
    </div>
  );
}
