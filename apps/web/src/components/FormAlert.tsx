import { motion, useReducedMotion } from 'motion/react';
import styles from './FormAlert.module.css';

/** Error or success note above a form's main button. */
export function FormAlert({
  message,
  tone = 'error',
  children,
}: {
  message: string;
  tone?: 'error' | 'success';
  children?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`${styles.alert} ${styles[tone]}`}
      initial={reduce ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <p className={styles.message}>{message}</p>
      {children}
    </motion.div>
  );
}
