import { useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  commonErrorMessage,
  formatLongDate,
  isApiError,
  toLocalDate,
  type DailyLog,
  type LocalDate,
} from '@enlune/core';
import { Button } from '../Button';
import { FormAlert } from '../FormAlert';
import { Sheet } from '../Sheet';
import { useDailyLog, useDailyLogMutations, useHasFeature } from '@/lib/tracking';
import { LevelScale } from './LevelScale';
import { MoodPicker } from './MoodPicker';
import { PlusSheet } from '../plus/PlusSheet';
import styles from './logging.module.css';

type Option = { key: string; label: string };

/** The backend stores snake_case keys (`^[a-z0-9_]{1,40}$`); the chips show the labels. */
export const SYMPTOMS: readonly Option[] = [
  { key: 'cramps', label: 'Cramps' },
  { key: 'headache', label: 'Headache' },
  { key: 'bloating', label: 'Bloating' },
  { key: 'fatigue', label: 'Fatigue' },
  { key: 'nausea', label: 'Nausea' },
  { key: 'back_pain', label: 'Back pain' },
  { key: 'tender_breasts', label: 'Tender breasts' },
  { key: 'acne', label: 'Acne' },
  { key: 'cravings', label: 'Cravings' },
];

/** Logged on the free plan; every other symptom, pain, energy and the note need Enlune Plus. */
export const FREE_SYMPTOMS: readonly string[] = [
  'cramps',
  'headache',
  'bloating',
  'fatigue',
  'back_pain',
];

/** "Back pain" -> "back_pain", so a label stored by an older build still matches its chip. */
export function toKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** Symptoms, mood, pain, energy and a note for one day. */
export function DailyLogSheet({
  open,
  onClose,
  date,
}: {
  open: boolean;
  onClose: () => void;
  date: LocalDate;
}) {
  const log = useDailyLog(date, open);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={date === toLocalDate(new Date()) ? 'How I feel today' : 'How I feel'}
    >
      {log.isLoading ? (
        <p className={styles.date}>Loading…</p>
      ) : (
        <DailyLogForm key={date} date={date} existing={log.data ?? null} onDone={onClose} />
      )}
    </Sheet>
  );
}

function DailyLogForm({
  date,
  existing,
  onDone,
}: {
  date: LocalDate;
  existing: DailyLog | null;
  onDone: () => void;
}) {
  const reduce = useReducedMotion();
  const noteId = useId();
  const { save, remove } = useDailyLogMutations();
  const [symptoms, setSymptoms] = useState<string[]>(() =>
    Array.from(new Set((existing?.symptoms ?? []).map(toKey))),
  );
  const [moods, setMoods] = useState<string[]>(() =>
    Array.from(new Set((existing?.moods ?? []).map(toKey))),
  );
  const [pain, setPain] = useState<number | null>(existing?.painLevel ?? null);
  const [energy, setEnergy] = useState<number | null>(existing?.energyLevel ?? null);
  const [note, setNote] = useState(existing?.note ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [plus, setPlus] = useState(false);
  const full = useHasFeature('full_daily_log').has;
  const busy = save.isPending || remove.isPending;
  // Paid values already stored for the day can stay or be removed on the free plan.
  const isLocked = (key: string) =>
    !full && !FREE_SYMPTOMS.includes(key) && !symptoms.includes(key);

  const run = async (action: () => Promise<unknown>) => {
    setProblem(null);
    try {
      await action();
      onDone();
    } catch (error) {
      if (isApiError(error) && error.status === 402) {
        setProblem('Some of this is part of Enlune Plus.');
        setPlus(true);
      } else setProblem(commonErrorMessage(error));
    }
  };

  return (
    <div className={styles.form}>
      <p className={styles.date}>{formatLongDate(date)}</p>
      {problem ? <FormAlert message={problem} /> : null}
      <fieldset className={styles.group}>
        <legend className={styles.groupTitle}>Symptoms</legend>
        <div className={styles.chips}>
          {SYMPTOMS.map(({ key, label }) => {
            const on = symptoms.includes(key);
            const locked = isLocked(key);
            return (
              <motion.button
                key={key}
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={locked ? `${label}, Enlune Plus` : label}
                className={`${styles.chip} ${on ? styles.chipOn : ''} ${locked ? styles.chipLocked : ''}`}
                whileTap={reduce ? undefined : { scale: 0.94 }}
                onClick={() => (locked ? setPlus(true) : setSymptoms((l) => toggle(l, key)))}
              >
                {locked ? `${label} · Plus` : label}
              </motion.button>
            );
          })}
        </div>
      </fieldset>
      <MoodPicker selected={moods} onToggle={(key) => setMoods((l) => toggle(l, key))} />
      {full ? (
        <>
          <LevelScale title="Pain" value={pain} onChange={setPain} />
          <LevelScale title="Energy" value={energy} onChange={setEnergy} />
          <div className={styles.group}>
            <label htmlFor={noteId} className={styles.groupTitle}>
              Note
            </label>
            <textarea
              id={noteId}
              className={styles.note}
              placeholder="Anything else about today"
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <p className={styles.private}>Only you can see this</p>
          </div>
        </>
      ) : (
        <button type="button" className={styles.locked} onClick={() => setPlus(true)}>
          <span className={styles.lockedTitle}>Pain, energy and notes</span>
          <span>
            Track how much it hurts, your energy and a note for each day with Enlune Plus.
          </span>
        </button>
      )}
      <Button
        loading={save.isPending}
        disabled={busy}
        onClick={() =>
          void run(() =>
            save.mutateAsync({
              date,
              body: {
                symptoms,
                moods,
                painLevel: pain,
                energyLevel: energy,
                note: note.trim() === '' ? null : note.trim(),
              },
            }),
          )
        }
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
          Delete this log
        </Button>
      ) : null}
      <PlusSheet
        open={plus}
        onClose={() => setPlus(false)}
        text="Every symptom, pain, energy and private notes come with Enlune Plus."
      />
    </div>
  );
}
