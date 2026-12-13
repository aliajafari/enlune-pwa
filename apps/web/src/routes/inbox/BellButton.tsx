import { useNavigate } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { BellIcon } from '@/components/icons';
import { useUnreadCount } from '@/lib/inbox';
import styles from './inbox.module.css';

/** Round bell at the top of Today with the unread count; opens the notifications inbox. */
export function BellButton() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const unread = useUnreadCount().data?.unreadCount ?? 0;
  const shown = unread > 9 ? '9+' : String(unread);
  return (
    <motion.button
      type="button"
      className={styles.bell}
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      onClick={() => void navigate('/inbox')}
      whileTap={reduce ? undefined : { scale: 0.9 }}
    >
      <BellIcon />
      {unread > 0 ? (
        <motion.span
          key={shown}
          className={styles.badge}
          aria-hidden="true"
          initial={reduce ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 16, stiffness: 320 }}
        >
          {shown}
        </motion.span>
      ) : null}
    </motion.button>
  );
}
