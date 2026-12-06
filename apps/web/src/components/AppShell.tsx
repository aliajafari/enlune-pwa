import styles from './AppShell.module.css';

const SCROLLER_ID = 'app-scroll';

/**
 * The app is a phone-width column. On a phone it fills the screen and the page scrolls; on a
 * wider window it sits in the middle of the page as a card of fixed height whose content scrolls
 * inside it (design decision 2026-12-02: no separate desktop layout).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <div id={SCROLLER_ID} className={styles.column}>
        {children}
      </div>
    </div>
  );
}

/** Back to the top, whichever of the page (phone) or the card (wide window) scrolls. */
export function scrollAppToTop() {
  window.scrollTo({ top: 0 });
  document.getElementById(SCROLLER_ID)?.scrollTo?.({ top: 0 });
}
