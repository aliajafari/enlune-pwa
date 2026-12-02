import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import styles from './UpdatePrompt.module.css';

type Updater = (reload?: boolean) => Promise<void>;

/**
 * Registers the service worker (production only). When a new version is installed in the
 * background, offers a reload instead of swapping code under the user's feet.
 */
export function UpdatePrompt() {
  const [update, setUpdate] = useState<Updater | null>(null);
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  );

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    let cancelled = false;
    void import('virtual:pwa-register').then(({ registerSW }) => {
      if (cancelled) return;
      const updateSW = registerSW({ onNeedRefresh: () => setUpdate(() => updateSW) });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <div className={styles.dock} aria-live="polite">
      <AnimatePresence>
        {offline ? (
          <motion.div
            key="offline"
            className={styles.banner}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            You are offline. Your data needs a connection.
          </motion.div>
        ) : null}
        {update ? (
          <motion.div
            key="update"
            className={styles.banner}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            A new version of Enlune is ready.
            <button type="button" className={styles.action} onClick={() => void update(true)}>
              Reload
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
