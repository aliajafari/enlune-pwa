import { Navigate, Outlet, useLocation } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { TabBar } from '@/components/TabBar';
import { useSession } from '@/lib/session';
import styles from './TabsLayout.module.css';

/** Signed-in area: the tab content fades and lifts in on every switch, tab bar below. */
export function TabsLayout() {
  const { signedIn } = useSession();
  const location = useLocation();
  const reduce = useReducedMotion();
  if (!signedIn) return <Navigate to="/sign-in" replace />;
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
