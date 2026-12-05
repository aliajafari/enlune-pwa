import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CheckIcon } from './icons';
import styles from './Checkbox.module.css';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  invalid?: boolean;
  /** Visible label text (no links: clicking it toggles the box). */
  children: React.ReactNode;
  /** Accessible name. */
  label: string;
};

/** Rounded checkbox from the design; the tick pops in. */
export function Checkbox({ checked, onChange, invalid, children, label }: Props) {
  const reduce = useReducedMotion();
  const id = useId();
  return (
    <div className={styles.row}>
      <button
        id={id}
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={`${styles.box} ${checked ? styles.on : ''} ${invalid ? styles.invalid : ''}`}
        onClick={() => onChange(!checked)}
      >
        {checked ? (
          <motion.span
            className={styles.tick}
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 16, stiffness: 420 }}
          >
            <CheckIcon size={16} />
          </motion.span>
        ) : null}
      </button>
      <label htmlFor={id} className={styles.text}>
        {children}
      </label>
    </div>
  );
}
