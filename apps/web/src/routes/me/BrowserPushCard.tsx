import { useState } from 'react';
import { commonErrorMessage } from '@enlune/core';
import { FormAlert } from '@/components/FormAlert';
import { Toggle } from '@/components/Toggle';
import { useWebPush, type PushState } from '@/lib/push';
import styles from './me.module.css';

const NOTE: Partial<Record<PushState, string>> = {
  'needs-install':
    'On iPhone and iPad, add Enlune to your Home Screen first (Share, then Add to Home Screen), then open it from there to turn notifications on.',
  unsupported: "This browser can't show notifications from Enlune.",
  unavailable: 'Notifications in the browser are not available yet.',
  blocked:
    'Notifications are blocked for Enlune in this browser. Allow them in the site settings, then come back.',
};

/** Push notifications in this browser: the permission prompt only ever comes from this switch. */
export function BrowserPushCard() {
  const push = useWebPush();
  const [problem, setProblem] = useState<string | null>(null);
  if (push.state === 'loading') return null;
  const note = NOTE[push.state];
  const usable = push.state === 'on' || push.state === 'off';

  const change = async (on: boolean) => {
    setProblem(null);
    try {
      if (on) {
        if (!(await push.enable())) setProblem(null);
      } else {
        await push.disable();
      }
    } catch (error) {
      setProblem(
        error instanceof DOMException
          ? "Couldn't turn on notifications in this browser."
          : commonErrorMessage(error),
      );
    }
  };

  return (
    <section className={`${styles.card} ${styles.toggles}`} aria-label="This browser">
      <Toggle
        label="Notifications in this browser"
        description={
          usable ? 'Doctor replies, partner feelings and reminders, on this device.' : undefined
        }
        checked={push.state === 'on'}
        disabled={!usable || push.busy}
        onChange={(on) => void change(on)}
      />
      {note ? <p className={styles.note}>{note}</p> : null}
      {problem ? <FormAlert message={problem} /> : null}
    </section>
  );
}
