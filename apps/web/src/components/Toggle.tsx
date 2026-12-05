import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import styles from './Toggle.module.css';

type Props = {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

/** Settings switch: label and description, the knob slides across. */
export function Toggle({ label, description, checked, disabled, onChange }: Props) {
  const reduce = useReducedMotion();
  const descriptionId = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      aria-describedby={description ? descriptionId : undefined}
      disabled={disabled}
      className={styles.row}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {description ? (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        ) : null}
      </span>
      <span className={`${styles.track} ${checked ? styles.on : ''}`} aria-hidden="true">
        <motion.span
          className={styles.knob}
          animate={{ x: checked ? 'var(--toggle-travel)' : '0px' }}
          initial={false}
          transition={reduce ? { duration: 0 } : { type: 'spring', damping: 26, stiffness: 420 }}
        />
      </span>
    </button>
  );
}
