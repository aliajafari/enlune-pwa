import { commonErrorMessage, type UpdateNotificationPreferencesRequest } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { MinusIcon, PlusIcon } from '@/components/icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Toggle } from '@/components/Toggle';
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/lib/account';
import { formatClock, shiftTime } from './format';
import styles from './me.module.css';
import n from './notifications.module.css';

const STEP_MIN = 30;
const DEFAULT_QUIET = { start: '22:00', end: '07:00' } as const;

/** Notification switches and quiet hours. Each change saves right away. */
export function NotificationsPage() {
  const prefs = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();
  const data = prefs.data;
  const save = (body: UpdateNotificationPreferencesRequest) => update.mutate(body);
  const quiet = data?.quietHoursStart && data.quietHoursEnd;

  return (
    <>
      <ScreenHeader title="Notifications" />
      <div className={styles.screenBody}>
        <p className={styles.lead}>
          These settings apply wherever you use Enlune. Notifications in this browser come in a
          later update; for now they reach the Enlune app on your phone.
        </p>
        {update.isError ? <FormAlert message={commonErrorMessage(update.error)} /> : null}
        {prefs.isError ? (
          <>
            <FormAlert message={commonErrorMessage(prefs.error)} />
            <Button variant="outline" onClick={() => void prefs.refetch()}>
              Try again
            </Button>
          </>
        ) : !data ? (
          <p className={styles.loading}>Loading…</p>
        ) : (
          <>
            <section className={`${styles.card} ${styles.toggles}`} aria-label="Notifications">
              <Toggle
                label="Notifications"
                description="Doctor replies, consultation updates and reminders."
                checked={data.enabled}
                onChange={(enabled) => save({ enabled })}
              />
              <div className={styles.divider} />
              <Toggle
                label="Period reminder"
                description="A heads-up about 2 days before your next period is expected."
                checked={data.periodRemindersEnabled ?? true}
                disabled={!data.enabled}
                onChange={(periodRemindersEnabled) => save({ periodRemindersEnabled })}
              />
              <div className={styles.divider} />
              <Toggle
                label="Partner feelings"
                description="When your partner sends you a feeling."
                checked={data.emotionMessagesEnabled}
                disabled={!data.enabled}
                onChange={(emotionMessagesEnabled) => save({ emotionMessagesEnabled })}
              />
              <div className={styles.divider} />
              <Toggle
                label="Quiet hours"
                description="Hold notifications overnight and deliver them after."
                checked={!!quiet}
                disabled={!data.enabled}
                onChange={(on) =>
                  save(
                    on
                      ? { quietHoursStart: DEFAULT_QUIET.start, quietHoursEnd: DEFAULT_QUIET.end }
                      : { quietHoursStart: null, quietHoursEnd: null },
                  )
                }
              />
            </section>
            {data.quietHoursStart && data.quietHoursEnd ? (
              <section className={`${styles.card} ${styles.toggles}`} aria-label="Quiet hours">
                <TimeStepper
                  label="From"
                  value={data.quietHoursStart}
                  other={data.quietHoursEnd}
                  onChange={(quietHoursStart) => save({ quietHoursStart })}
                />
                <div className={styles.divider} />
                <TimeStepper
                  label="Until"
                  value={data.quietHoursEnd}
                  other={data.quietHoursStart}
                  onChange={(quietHoursEnd) => save({ quietHoursEnd })}
                />
              </section>
            ) : null}
            <p className={styles.note}>
              Notifications never include health details, only that something is waiting for you.
            </p>
          </>
        )}
      </div>
    </>
  );
}

function TimeStepper({
  label,
  value,
  other,
  onChange,
}: {
  label: string;
  value: string;
  /** The other boundary: the backend refuses equal start and end. */
  other: string;
  onChange: (value: string) => void;
}) {
  const step = (delta: number) => {
    let next = shiftTime(value, delta);
    if (next === other) next = shiftTime(next, delta);
    onChange(next);
  };
  return (
    <div className={n.time}>
      <span className={n.label}>{label}</span>
      <div className={n.controls}>
        <button
          type="button"
          className={n.step}
          aria-label={`${label} earlier`}
          onClick={() => step(-STEP_MIN)}
        >
          <MinusIcon size={18} />
        </button>
        <span className={n.value} aria-live="polite" aria-label={`${label} ${formatClock(value)}`}>
          {formatClock(value)}
        </span>
        <button
          type="button"
          className={n.step}
          aria-label={`${label} later`}
          onClick={() => step(STEP_MIN)}
        >
          <PlusIcon size={18} />
        </button>
      </div>
    </div>
  );
}
