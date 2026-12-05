import { useState } from 'react';
import { Button } from '@/components/Button';
import { LogoMark } from '@/components/LogoMark';
import { Sheet } from '@/components/Sheet';
import { useInstall } from '@/lib/install';
import styles from './install.module.css';

/** "Install Enlune": the browser's install dialog, or the steps for Safari on iPhone and iPad. */
export function InstallCard() {
  const { mode, install } = useInstall();
  const [steps, setSteps] = useState(false);
  if (mode === 'installed' || mode === 'none') return null;
  return (
    <section className={styles.card} aria-label="Install Enlune">
      <span className={styles.logo} aria-hidden="true">
        <LogoMark size={44} />
      </span>
      <div className={styles.text}>
        <h2 className={styles.title}>Install Enlune</h2>
        <p className={styles.body}>
          Open it from your home screen like an app, full screen, with notifications.
        </p>
      </div>
      <div className={styles.action}>
        <Button
          variant="mint"
          onClick={() => (mode === 'prompt' ? void install() : setSteps(true))}
        >
          Install
        </Button>
      </div>
      <Sheet open={steps} onClose={() => setSteps(false)} title="Add Enlune to your Home Screen">
        <ol className={styles.steps}>
          <li>
            Tap <strong>Share</strong> in Safari&apos;s toolbar (the square with an arrow).
          </li>
          <li>
            Choose <strong>Add to Home Screen</strong>. You may need to scroll the list.
          </li>
          <li>
            Tap <strong>Add</strong>, then open Enlune from your Home Screen.
          </li>
        </ol>
        <Button onClick={() => setSteps(false)}>Got it</Button>
      </Sheet>
    </section>
  );
}
