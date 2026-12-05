import { Sheet } from '../Sheet';
import styles from './logging.module.css';

/**
 * Shown for a paid feature. Payments on the web come in a later step; until then Enlune Plus is
 * bought in the mobile app and works here on the same account.
 */
export function PlusSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Part of Enlune Plus">
      <p className={styles.plusText}>
        Every symptom, pain, energy and private notes come with Enlune Plus. Start it in the Enlune
        app and it works here too, on the same account.
      </p>
      <button type="button" className={styles.textButton} onClick={onClose}>
        OK
      </button>
    </Sheet>
  );
}
