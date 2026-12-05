import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router';
import { Blobs, blobLayouts } from './Blobs';
import { ChevronBackIcon } from './icons';
import styles from './AuthScreen.module.css';

type Props = {
  children: React.ReactNode;
  /** Shows a back button that goes here. */
  backTo?: string;
  backLabel?: string;
  centered?: boolean;
  blobs?: keyof typeof blobLayouts;
  testId?: string;
};

/** Signed-out and onboarding screens: pastel blobs, optional back button, content column. */
export function AuthScreen({
  children,
  backTo,
  backLabel = 'Back',
  centered,
  blobs = 'form',
  testId,
}: Props) {
  const navigate = useNavigate();
  return (
    <main className={`${styles.screen} ${centered ? styles.centered : ''}`} data-testid={testId}>
      <Blobs layout={blobLayouts[blobs]} />
      {backTo ? (
        <button
          type="button"
          className={styles.back}
          aria-label={backLabel}
          onClick={() => void navigate(backTo)}
        >
          <span className="flip-rtl">
            <ChevronBackIcon />
          </span>
        </button>
      ) : null}
      {children}
    </main>
  );
}

/** Staggered entrance used by every screen's blocks. */
export function useReveal() {
  const reduce = useReducedMotion();
  return (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.32, delay: i * 0.06, ease: [0.2, 0.8, 0.2, 1] as const },
        };
}

export const Reveal = motion.div;
