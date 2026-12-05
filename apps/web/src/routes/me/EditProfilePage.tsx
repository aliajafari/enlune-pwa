import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  AGE_MIN,
  ageOn,
  commonErrorMessage,
  CYCLE,
  defaultBirthDate,
  deviceTimeZone,
  PERIOD,
  toLocalDate,
  type Profile,
  type UpdateProfileRequest,
} from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Stepper } from '@/components/pickers/Stepper';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useProfile, useUpdateProfile } from '@/lib/account';
import { BirthDatePicker } from '@/routes/onboarding/BirthDatePicker';
import { AvatarPicker } from './AvatarPicker';
import styles from './me.module.css';

const MAX_NAME = 80;

type Draft = {
  displayName: string;
  birthDate: string;
  usualCycleLengthDays: number;
  usualPeriodLengthDays: number;
  timezone: string;
};

function draftFrom(profile: Profile, today: string): Draft {
  return {
    displayName: profile.displayName ?? '',
    birthDate: profile.birthDate ?? defaultBirthDate(today),
    usualCycleLengthDays: profile.usualCycleLengthDays ?? CYCLE.default,
    usualPeriodLengthDays: profile.usualPeriodLengthDays ?? PERIOD.default,
    timezone: profile.timezone ?? deviceTimeZone(),
  };
}

/** Only the fields that changed, so a save never clears something it did not show. */
export function profileChanges(profile: Profile, draft: Draft): UpdateProfileRequest {
  const changes: UpdateProfileRequest = {};
  const name = draft.displayName.trim();
  if (name !== (profile.displayName ?? '')) changes.displayName = name || null;
  if (draft.birthDate !== profile.birthDate) changes.birthDate = draft.birthDate;
  if (draft.usualCycleLengthDays !== profile.usualCycleLengthDays)
    changes.usualCycleLengthDays = draft.usualCycleLengthDays;
  if (draft.usualPeriodLengthDays !== profile.usualPeriodLengthDays)
    changes.usualPeriodLengthDays = draft.usualPeriodLengthDays;
  if (draft.timezone !== profile.timezone) changes.timezone = draft.timezone;
  return changes;
}

export function EditProfilePage() {
  const navigate = useNavigate();
  const profile = useProfile();
  const done = () => void navigate('/me', { replace: true });
  return (
    <>
      <ScreenHeader title="Edit profile" />
      <div className={styles.screenBody}>
        {profile.data ? (
          <EditForm profile={profile.data} onDone={done} />
        ) : profile.isError ? (
          <>
            <FormAlert message={commonErrorMessage(profile.error)} />
            <Button variant="outline" onClick={() => void profile.refetch()}>
              Try again
            </Button>
          </>
        ) : (
          <p className={styles.loading}>Loading…</p>
        )}
      </div>
    </>
  );
}

function EditForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const today = toLocalDate(new Date());
  const update = useUpdateProfile();
  const reveal = useReveal();
  const [draft, setDraft] = useState(() => draftFrom(profile, today));
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const device = deviceTimeZone();
  const tooYoung = ageOn(draft.birthDate, today) < AGE_MIN;

  const save = () => {
    const changes = profileChanges(profile, draft);
    if (Object.keys(changes).length === 0) onDone();
    else update.mutate(changes, { onSuccess: onDone });
  };

  return (
    <form
      className={styles.page}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <motion.div {...reveal(0)}>
        <AvatarPicker name={draft.displayName.trim() || 'You'} />
      </motion.div>
      {update.isError ? <FormAlert message={commonErrorMessage(update.error)} /> : null}
      <motion.div {...reveal(1)}>
        <TextField
          label="Name"
          value={draft.displayName}
          maxLength={MAX_NAME}
          autoComplete="name"
          onChange={(e) => set('displayName', e.target.value)}
        />
      </motion.div>
      <motion.section className={styles.section} {...reveal(2)}>
        <h2 className={styles.heading}>About me and my cycle</h2>
        <p className={styles.label}>Birth date · {ageOn(draft.birthDate, today)} years</p>
        <BirthDatePicker
          value={draft.birthDate}
          onChange={(v) => set('birthDate', v)}
          today={today}
        />
        <Stepper
          title="Cycle length"
          description="From the first day of one period to the next."
          value={draft.usualCycleLengthDays}
          min={CYCLE.min}
          max={CYCLE.max}
          unit="days"
          onChange={(v) => set('usualCycleLengthDays', v)}
        />
        <Stepper
          title="Period length"
          description="How many days you usually bleed."
          value={draft.usualPeriodLengthDays}
          min={PERIOD.min}
          max={PERIOD.max}
          unit="days"
          onChange={(v) => set('usualPeriodLengthDays', v)}
        />
        <p className={styles.note}>
          Enlune updates cycle and period length from your logs. Change them if they look wrong.
        </p>
      </motion.section>
      <motion.section className={styles.section} {...reveal(3)}>
        <h2 className={styles.heading}>Time zone</h2>
        <p className={styles.value}>{draft.timezone}</p>
        {device !== draft.timezone ? (
          <Button variant="outline" onClick={() => set('timezone', device)}>
            Use this device&apos;s time zone ({device})
          </Button>
        ) : (
          <p className={styles.note}>Matches this device. Reminders follow this time zone.</p>
        )}
      </motion.section>
      <Button type="submit" loading={update.isPending} disabled={tooYoung}>
        Save
      </Button>
    </form>
  );
}
