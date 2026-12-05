import { Outlet, useLocation } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import styles from './ScreenLayout.module.css';

const dirSign = () => (document.documentElement.dir === 'rtl' ? -1 : 1);

/** Signed-in pages pushed over the tabs (no tab bar): they slide in from the end side. */
export function ScreenLayout() {
  const location = useLocation();
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={location.pathname}
      className={styles.screen}
      initial={reduce ? false : { opacity: 0, x: 24 * dirSign() }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <Outlet />
    </motion.div>
  );
}
