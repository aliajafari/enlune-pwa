import { useEffect, useRef } from 'react';

const FIRST_DELAY_MS = 380;
const REPEAT_MS = 90;

/**
 * Press handlers for a button that steps once on press and keeps stepping while held.
 * `step` returns false to stop (a bound was reached).
 */
export function useAutoRepeat(step: () => boolean, disabled?: boolean) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const run = (delay: number) => {
    timer.current = setTimeout(() => {
      if (step()) run(REPEAT_MS);
      else stop();
    }, delay);
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (disabled || e.button !== 0) return;
      e.preventDefault();
      stop();
      if (step()) run(FIRST_DELAY_MS);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // Keyboard (Enter/Space) arrives as a click with detail 0; pointer presses already stepped.
    onClick: (e: React.MouseEvent) => {
      if (!disabled && e.detail === 0) step();
    },
  };
}
