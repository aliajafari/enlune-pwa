import { Sheet } from '../Sheet';
import styles from './logging.module.css';

/**
 * Shown for a paid feature. Payments on the web come in a later step; until then Enlune Plus is
 * bought in the mobile app and works here on the same account.
 */
const DAILY_LOG_TEXT =
  'Every symptom, pain, energy and private notes come with Enlune Plus. Start it in the Enlune app and it works here too, on the same account.';

export function PlusSheet({
  open,
  onClose,
  text = DAILY_LOG_TEXT,
}: {
  open: boolean;
  onClose: () => void;
  /** What Plus adds here; ends by saying where to start it. */
  text?: string;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Part of Enlune Plus">
      <p className={styles.plusText}>{text}</p>
      <button type="button" className={styles.textButton} onClick={onClose}>
        OK
      </button>
    </Sheet>
  );
}
