import { motion, useReducedMotion } from 'motion/react';
import { CheckIcon } from '../icons';
import { MOOD_KEYS, moodIcons, type MoodKey } from './moodIcons';
import styles from './logging.module.css';

export const MOOD_LABELS: Record<MoodKey, string> = {
  happy: 'Happy',
  calm: 'Calm',
  energetic: 'Energetic',
  sensitive: 'Sensitive',
  irritable: 'Irritable',
  anxious: 'Anxious',
  sad: 'Sad',
};

/** Mood tiles (face + label) for the daily log; several can be on at once. */
export function MoodPicker({
  selected,
  onToggle,
}: {
  selected: readonly string[];
  onToggle: (key: MoodKey) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.groupTitle}>Mood</legend>
      <div className={styles.moods}>
        {MOOD_KEYS.map((key) => {
          const on = selected.includes(key);
          const Icon = moodIcons[key];
          return (
            <motion.button
              key={key}
              type="button"
              role="checkbox"
              aria-checked={on}
              aria-label={MOOD_LABELS[key]}
              className={`${styles.mood} ${on ? styles.moodOn : ''}`}
              whileTap={reduce ? undefined : { scale: 0.92 }}
              onClick={() => onToggle(key)}
            >
              <motion.span
                key={on ? 'on' : 'off'}
                initial={reduce || !on ? false : { scale: 1.22 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12, stiffness: 400 }}
                className={styles.moodIcon}
              >
                <Icon size={40} />
              </motion.span>
              <span className={styles.moodLabel}>{MOOD_LABELS[key]}</span>
              {on ? (
                <motion.span
                  className={styles.moodBadge}
                  initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                >
                  <CheckIcon size={10} />
                </motion.span>
              ) : null}
            </motion.button>
          );
        })}
      </div>
    </fieldset>
  );
}
