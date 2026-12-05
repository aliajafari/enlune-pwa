import { Link, useLocation } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { CalendarIcon, DoctorIcon, MeIcon, PartnerIcon, TodayIcon } from './icons';
import styles from './TabBar.module.css';

export type TabItem = {
  to: string;
  title: string;
  Icon: (p: { size?: number }) => React.ReactElement;
  /** Small count on the icon (new requests). */
  badge?: number;
};

export const TABS: TabItem[] = [
  { to: '/', title: 'Today', Icon: TodayIcon },
  { to: '/calendar', title: 'Calendar', Icon: CalendarIcon },
  { to: '/partner', title: 'Partner', Icon: PartnerIcon },
  { to: '/doctor', title: 'Doctor', Icon: DoctorIcon },
  { to: '/me', title: 'Me', Icon: MeIcon },
];

const pathActive = (to: string, pathname: string) =>
  to === '/' ? pathname === '/' : pathname.startsWith(to);

/** Bottom tab bar from the design; the rose indicator glides to the active tab. */
export function TabBar({
  items = TABS,
  isActive,
}: {
  items?: TabItem[];
  isActive?: (item: TabItem) => boolean;
}) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  return (
    <nav
      className={styles.bar}
      aria-label="Main"
      style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
    >
      {items.map((item) => {
        const { to, title, Icon, badge } = item;
        const active = isActive ? isActive(item) : pathActive(to, pathname);
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? 'page' : undefined}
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
            <span className={styles.iconWrap}>
              <Icon size={26} />
              {badge ? (
                <span className={styles.badge} aria-label={`${badge} new`}>
                  {badge > 9 ? '9+' : badge}
                </span>
              ) : null}
            </span>
            <span className={styles.label}>{title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
