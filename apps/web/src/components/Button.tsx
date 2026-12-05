import { motion, useReducedMotion } from 'motion/react';
import { pressScale } from '@enlune/core';
import styles from './Button.module.css';

type Props = {
  children: React.ReactNode;
  variant?: 'primary' | 'outline' | 'mint' | 'danger';
  type?: 'button' | 'submit';
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

/** Full-width pill button from the design, with a soft press scale. */
export function Button({
  children,
  variant = 'primary',
  type = 'button',
  loading,
  disabled,
  onClick,
}: Props) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type={type}
      className={`${styles.button} ${styles[variant]}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={onClick}
      whileTap={reduce ? undefined : { scale: pressScale }}
      transition={{ type: 'spring', damping: 22, stiffness: 380 }}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      <span className={loading ? styles.hidden : undefined}>{children}</span>
      {loading ? <span className="visually-hidden">Loading</span> : null}
    </motion.button>
  );
}
