import { motion, useReducedMotion } from 'motion/react';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { AutoIcon, MoonIcon, SunIcon } from './icons';
import styles from './ThemeSwitch.module.css';

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof SunIcon }[] = [
  { value: 'system', label: 'Auto', Icon: AutoIcon },
  { value: 'light', label: 'Light', Icon: SunIcon },
  { value: 'dark', label: 'Dark', Icon: MoonIcon },
];

/** Appearance: follow the system, or always light / always dark. */
export function ThemeSwitch() {
  const { preference, setPreference } = useTheme();
  const reduce = useReducedMotion();
  return (
    <div role="radiogroup" aria-label="Appearance" className={styles.group}>
      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`${styles.option} ${selected ? styles.selected : ''}`}
            onClick={() => setPreference(value)}
          >
            {selected ? (
              <motion.span
                layoutId="theme-pill"
                className={styles.pill}
                transition={
                  reduce ? { duration: 0 } : { type: 'spring', damping: 26, stiffness: 240 }
                }
              />
            ) : null}
            <span className={styles.content}>
              <Icon size={18} />
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
