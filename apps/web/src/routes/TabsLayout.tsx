import { Navigate, Outlet, useLocation } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { TabBar } from '@/components/TabBar';
import { useAppMode, usePersonalSetup } from '@/lib/mode';
import { DoctorWorkspace } from './workspace/DoctorWorkspace';
import styles from './TabsLayout.module.css';

/**
 * Signed-in area (behind the gate). The personal profile shows the five tabs, the content fading
 * and lifting in on every switch; the doctor profile shows its own workspace instead.
 */
export function TabsLayout() {
  const location = useLocation();
  const reduce = useReducedMotion();
  const { mode } = useAppMode();
  const personalStep = usePersonalSetup();

  if (mode === 'doctor') {
    return (
      <motion.div
        key="doctor"
        className={styles.workspace}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
      >
        <DoctorWorkspace />
      </motion.div>
    );
  }
  // A doctor who switched to the personal profile finishes consent and Setup first.
  if (personalStep) return <Navigate to={personalStep} replace />;
  return (
    <>
      {/* A new key per tab remounts the content, so each switch plays the entrance. */}
      <motion.main
        key={location.pathname}
        className={styles.content}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <Outlet />
      </motion.main>
      <TabBar />
    </>
  );
}
