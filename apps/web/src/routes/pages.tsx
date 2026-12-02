import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/Button';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { useSession } from '@/lib/session';
import styles from './pages.module.css';

function useMeContext() {
  const { api } = useSession();
  return useQuery({ queryKey: ['me', 'context'], queryFn: () => api.me.context() });
}

function today() {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
}

/** Shown until the screen is built in its step. */
function Upcoming({
  title,
  step,
  children,
}: {
  title: string;
  step: number;
  children?: React.ReactNode;
}) {
  return (
    <>
      <h1 className={styles.title}>{title}</h1>
      <section className={styles.card}>
        <p className={styles.cardTitle}>Coming in step {step}</p>
        <p className={styles.muted}>This screen is being rebuilt for the web app.</p>
      </section>
      {children}
    </>
  );
}

export function TodayPage() {
  const me = useMeContext();
  const name = me.data?.profile.displayName;
  return (
    <>
      <p className={styles.date}>{today()}</p>
      <h1 className={styles.title}>{name ? `Hi, ${name}` : 'Hi'}</h1>
      <section className={`${styles.card} ${styles.lavender}`}>
        <p className={styles.cardTitle}>Today, cycle ring and logging</p>
        <p className={styles.muted}>Coming in step 2.</p>
      </section>
    </>
  );
}

export const CalendarPage = () => <Upcoming title="Calendar" step={2} />;
export const PartnerPage = () => <Upcoming title="Partner" step={4} />;
export const DoctorPage = () => <Upcoming title="Doctor" step={5} />;

export function MePage() {
  const { signOut } = useSession();
  const me = useMeContext();
  return (
    <>
      <h1 className={styles.title}>Me</h1>
      <section className={styles.card}>
        <p className={styles.cardTitle}>{me.data?.profile.displayName ?? ' '}</p>
        <p className={styles.muted}>{me.data?.account.email ?? ' '}</p>
      </section>
      <section className={styles.section}>
        <h2 className={styles.heading}>Appearance</h2>
        <ThemeSwitch />
      </section>
      <section className={styles.section}>
        <Button variant="outline" onClick={() => void signOut()}>
          Sign out
        </Button>
      </section>
    </>
  );
}
