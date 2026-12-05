import { useNavigate } from 'react-router';
import { ChevronBackIcon } from './icons';
import styles from './ScreenHeader.module.css';

/** Title bar of a page pushed over the tabs: back button and title. */
export function ScreenHeader({ title, back = '/me' }: { title: string; back?: string }) {
  const navigate = useNavigate();
  const goBack = () => {
    // Back in history when the page was opened from inside the app, otherwise to its parent.
    if ((window.history.state as { idx?: number } | null)?.idx) void navigate(-1);
    else void navigate(back, { replace: true });
  };
  return (
    <header className={styles.header}>
      <button type="button" className={styles.back} aria-label="Back" onClick={goBack}>
        <span className="flip-rtl">
          <ChevronBackIcon size={22} />
        </span>
      </button>
      <h1 className={styles.title}>{title}</h1>
    </header>
  );
}
