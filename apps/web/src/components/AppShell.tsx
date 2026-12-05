import styles from './AppShell.module.css';

/**
 * The app is a phone-width column. On a phone it fills the screen; on a wider window it sits in
 * the middle of the page as a card (design decision 2026-12-02: no separate desktop layout).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.column}>{children}</div>
    </div>
  );
}
