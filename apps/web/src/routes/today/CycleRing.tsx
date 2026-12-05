import { useEffect } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { PHASE_LABEL, type CycleSegments, type Phase } from '@enlune/core';
import { RollingNumber } from '@/components/pickers/RollingNumber';
import styles from './today.module.css';

const SIZE = 220;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const KNOB_RADIUS = STROKE / 2 + 3;

/** Colours of the ring's segments; the legend under the ring uses the same ones. */
export const RING_COLORS = {
  period: 'var(--c-rose-mid)',
  fertile: 'var(--c-mint-strong)',
} as const;

/** Where today's marker sits on the ring: the middle of its day, kept within the ring. */
export function ringProgress(day: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(1, Math.max(0, (day - 0.5) / length));
}

/** Start and length (shares of the ring, 0..1) of the days `[first, last]` in a cycle. */
export function arcOf([first, last]: [number, number], length: number) {
  if (length <= 0 || last < first) return { start: 0, size: 0 };
  return { start: (first - 1) / length, size: (last - first + 1) / length };
}

/**
 * The cycle as a ring: period and fertile window over a soft track, a knob on today and the
 * cycle day in the middle. The segments sweep in and the knob travels to today on open.
 */
export function CycleRing({
  day,
  length,
  phase,
  segments,
}: {
  day: number;
  length: number;
  phase: Phase | null;
  segments: CycleSegments;
}) {
  const reduce = useReducedMotion();
  const sweep = useMotionValue(reduce ? 1 : 0);
  const today = ringProgress(day, length);

  useEffect(() => {
    if (reduce) {
      sweep.set(1);
      return;
    }
    sweep.set(0);
    const controls = animate(sweep, 1, { duration: 0.9, ease: [0.33, 1, 0.68, 1] });
    return () => controls.stop();
  }, [day, length, reduce, sweep]);

  const angle = useTransform(sweep, (s) => 2 * Math.PI * today * s - Math.PI / 2);
  const cx = useTransform(angle, (a) => SIZE / 2 + RADIUS * Math.cos(a));
  const cy = useTransform(angle, (a) => SIZE / 2 + RADIUS * Math.sin(a));

  return (
    <div
      role="img"
      aria-label={`Cycle day ${day} of ${length}${phase ? `, ${PHASE_LABEL[phase]}` : ''}`}
      className={styles.ring}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke="var(--c-mark-track)"
          strokeWidth={STROKE}
          fill="none"
        />
        <Segment arc={arcOf(segments.period, length)} color={RING_COLORS.period} sweep={sweep} />
        <Segment arc={arcOf(segments.fertile, length)} color={RING_COLORS.fertile} sweep={sweep} />
        <motion.circle
          r={KNOB_RADIUS}
          cx={cx}
          cy={cy}
          fill="var(--c-surface)"
          stroke="var(--c-ink)"
          strokeWidth={4}
        />
      </svg>
      <div className={styles.ringCenter} aria-hidden="true">
        <span className={styles.ringCaption}>Cycle day</span>
        <RollingNumber value={day} className={styles.ringDay} />
        {phase ? <span className={styles.ringPhase}>{PHASE_LABEL[phase]}</span> : null}
      </div>
    </div>
  );
}

/** One coloured arc, drawn from its start as the sweep passes it. */
function Segment({
  arc,
  color,
  sweep,
}: {
  arc: { start: number; size: number };
  color: string;
  sweep: MotionValue<number>;
}) {
  // Round caps reach half a stroke past each end, so the dash is one stroke width shorter.
  const length = Math.max(0, arc.size * CIRCUMFERENCE - STROKE);
  const shown = useTransform(sweep, (s) =>
    Math.min(length, Math.max(0, (s - arc.start) * CIRCUMFERENCE)),
  );
  const offset = useTransform(shown, (v) => length - v);
  const opacity = useTransform(shown, (v) => (v > 0 ? 1 : 0));
  if (arc.size <= 0) return null;
  const startDegrees = arc.start * 360 - 90 + (STROKE / 2 / CIRCUMFERENCE) * 360;
  return (
    <motion.circle
      cx={SIZE / 2}
      cy={SIZE / 2}
      r={RADIUS}
      stroke={color}
      strokeWidth={STROKE}
      strokeLinecap="round"
      fill="none"
      strokeDasharray={`${length} ${CIRCUMFERENCE}`}
      style={{ strokeDashoffset: offset, strokeOpacity: opacity }}
      transform={`rotate(${startDegrees} ${SIZE / 2} ${SIZE / 2})`}
    />
  );
}
