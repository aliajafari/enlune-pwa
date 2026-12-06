import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router';
import { DoctorIcon, MeIcon } from '@/components/icons';
import { useAppMode, type AppMode } from '@/lib/mode';
import { scrollAppToTop } from '@/components/AppShell';
import styles from './workspace.module.css';

export const MODE_OPTIONS: Record<
  AppMode,
  { title: string; Icon: (p: { size?: number }) => React.ReactElement; detail: string }
> = {
  user: {
    title: 'Personal',
    Icon: MeIcon,
    detail: 'Track your own cycle, log your days and chat with doctors.',
  },
  doctor: {
    title: 'Doctor',
    Icon: DoctorIcon,
    detail: 'Answer patient requests and run your consultations. Patients stay anonymous.',
  },
};

/** Switch between this account's profiles; hidden when there is only one. */
export function ModeSwitchCard() {
  const { mode, available, canSwitch, setMode } = useAppMode();
  const reduce = useReducedMotion();
  if (!canSwitch) return null;
  return (
    <section className={styles.switchCard} aria-label="Switch profile">
      <h2 className={styles.switchTitle}>Switch profile</h2>
      <p className={styles.switchLead}>You can use Enlune in more than one way.</p>
      <div className={styles.segments} role="radiogroup" aria-label="Profile">
        {available.map((option) => {
          const selected = option === mode;
          const { title, Icon } = MODE_OPTIONS[option];
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`${styles.segment} ${selected ? styles.segmentOn : ''}`}
              onClick={() => {
                if (!selected) {
                  scrollAppToTop();
                  setMode(option);
                }
              }}
            >
              {selected ? (
                <motion.span
                  layoutId="mode-highlight"
                  className={styles.highlight}
                  transition={
                    reduce ? { duration: 0 } : { type: 'spring', damping: 26, stiffness: 260 }
                  }
                />
              ) : null}
              <span className={styles.segmentInner}>
                <Icon size={20} />
                {title}
              </span>
            </button>
          );
        })}
      </div>
      <motion.p
        key={mode}
        className={styles.switchDetail}
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {MODE_OPTIONS[mode].detail}
      </motion.p>
    </section>
  );
}

/** On consent and Setup: lets a doctor go back to the workspace without finishing them. */
export function BackToWorkspace() {
  const { available, setMode } = useAppMode();
  const navigate = useNavigate();
  if (!available.includes('doctor')) return null;
  return (
    <button
      type="button"
      className={styles.backToWorkspace}
      onClick={() => {
        setMode('doctor');
        void navigate('/', { replace: true });
      }}
    >
      Back to doctor workspace
    </button>
  );
}
