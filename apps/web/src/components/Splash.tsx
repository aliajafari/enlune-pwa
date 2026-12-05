import { motion, useReducedMotion } from 'motion/react';
import { LogoMark } from './LogoMark';
import styles from './Splash.module.css';

/** While the session or the account state loads: the mark, breathing. */
export function Splash() {
  const reduce = useReducedMotion();
  return (
    <main className={styles.splash} aria-busy="true" aria-label="Loading">
      <motion.div
        animate={reduce ? undefined : { scale: [1, 1.06, 1], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <LogoMark size={72} />
      </motion.div>
    </main>
  );
}
