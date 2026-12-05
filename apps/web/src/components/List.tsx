import { ChevronForwardIcon } from './icons';
import styles from './List.module.css';

/** Rounded group of rows (settings list). */
export function ListGroup({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className={styles.group} role="group" aria-label={label}>
      {children}
    </div>
  );
}

type RowProps = {
  label: string;
  value?: string;
  tone?: 'default' | 'rose' | 'danger';
  onClick: () => void;
  disabled?: boolean;
};

/** A row that opens something: label, optional value, chevron (none for actions in colour). */
export function ListRow({ label, value, tone = 'default', onClick, disabled }: RowProps) {
  return (
    <button
      type="button"
      className={`${styles.row} ${styles[tone]}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className={styles.label}>{label}</span>
      {value ? <span className={styles.value}>{value}</span> : null}
      {tone === 'default' ? (
        <span className={`${styles.chevron} flip-rtl`}>
          <ChevronForwardIcon size={18} />
        </span>
      ) : null}
    </button>
  );
}
