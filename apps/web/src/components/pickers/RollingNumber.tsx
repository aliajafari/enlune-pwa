import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import styles from './pickers.module.css';

/** A number that rolls up or down (the direction it moved) when it changes. */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  // The direction of the last change, derived while rendering from the previous value.
  const [prev, setPrev] = useState(value);
  const [direction, setDirection] = useState(1);
  if (value !== prev) {
    setPrev(value);
    setDirection(value > prev ? 1 : -1);
  }
  return (
    <span className={`${styles.roll} ${className ?? ''}`}>
      <AnimatePresence initial={false} custom={direction} mode="popLayout">
        <motion.span
          key={value}
          custom={direction}
          className={styles.rollItem}
          variants={{
            enter: (d: number) => ({ y: reduce ? 0 : `${d * 60}%`, opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: reduce ? 0 : `${d * -60}%`, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: reduce ? 0 : 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
