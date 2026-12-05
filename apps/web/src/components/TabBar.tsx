import { NavLink, useLocation } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { CalendarIcon, DoctorIcon, MeIcon, PartnerIcon, TodayIcon } from './icons';
import styles from './TabBar.module.css';

export const TABS = [
  { to: '/', title: 'Today', Icon: TodayIcon },
  { to: '/calendar', title: 'Calendar', Icon: CalendarIcon },
  { to: '/partner', title: 'Partner', Icon: PartnerIcon },
  { to: '/doctor', title: 'Doctor', Icon: DoctorIcon },
  { to: '/me', title: 'Me', Icon: MeIcon },
] as const;

/** Bottom tab bar from the design; the rose indicator glides to the active tab. */
export function TabBar() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  return (
    <nav className={styles.bar} aria-label="Main">
      {TABS.map(({ to, title, Icon }) => {
        const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
        return (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={`${styles.tab} ${active ? styles.active : ''}`}
          >
            {active ? (
              <motion.span
                layoutId="tab-indicator"
                className={styles.indicator}
                transition={
                  reduce ? { duration: 0 } : { type: 'spring', damping: 26, stiffness: 240 }
                }
              />
            ) : null}
            <Icon size={26} />
            <span className={styles.label}>{title}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
