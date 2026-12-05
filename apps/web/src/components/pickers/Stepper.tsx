import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { pressScale } from '@enlune/core';
import { MinusIcon, PlusIcon } from '../icons';
import { RollingNumber } from './RollingNumber';
import { useAutoRepeat } from './useAutoRepeat';
import styles from './pickers.module.css';

export type StepperProps = {
  title: string;
  description: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
  /** Smaller card used inside the birth date picker. */
  compact?: boolean;
};

export function clampStep(value: number, delta: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + delta));
}

/**
 * Card with a label and a −/value/+ control. Click to step by one, hold to keep stepping, arrow
 * keys on the value; the number rolls in the direction it moved.
 */
export function Stepper({
  title,
  description,
  value,
  min,
  max,
  unit,
  onChange,
  compact,
}: StepperProps) {
  const lower = title.toLowerCase();
  // A held button steps faster than React re-renders, so steps chain from the last value sent.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const step = (delta: number) => {
    const current = latest.current;
    const next = clampStep(current, delta, min, max);
    if (next === current) return false;
    latest.current = next;
    onChange(next);
    return next !== min && next !== max;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowUp: 1,
      ArrowRight: 1,
      ArrowDown: -1,
      ArrowLeft: -1,
      PageUp: 5,
      PageDown: -5,
    };
    if (e.key === 'Home') onChange(min);
    else if (e.key === 'End') onChange(max);
    else if (keys[e.key] !== undefined) step(keys[e.key]!);
    else return;
    e.preventDefault();
  };

  return (
    <div className={`${styles.stepper} ${compact ? styles.compact : ''}`}>
      <div className={styles.labels}>
        <p className={styles.stepTitle}>{title}</p>
        <p className={styles.stepDescription}>{description}</p>
      </div>
      <StepButton label={`Decrease ${lower}`} disabled={value <= min} onStep={() => step(-1)}>
        <MinusIcon size={20} />
      </StepButton>
      <div
        role="spinbutton"
        tabIndex={0}
        aria-label={title}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={unit ? `${value} ${unit}` : String(value)}
        className={styles.value}
        onKeyDown={onKeyDown}
      >
        <RollingNumber value={value} className={styles.number} />
        {unit ? <span className={styles.unit}>{unit}</span> : null}
      </div>
      <StepButton label={`Increase ${lower}`} disabled={value >= max} onStep={() => step(1)}>
        <PlusIcon size={20} />
      </StepButton>
    </div>
  );
}

function StepButton({
  label,
  disabled,
  onStep,
  children,
}: {
  label: string;
  disabled: boolean;
  onStep: () => boolean;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const press = useAutoRepeat(onStep, disabled);
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      className={styles.stepButton}
      whileTap={reduce || disabled ? undefined : { scale: pressScale - 0.06 }}
      {...press}
    >
      {children}
    </motion.button>
  );
}
