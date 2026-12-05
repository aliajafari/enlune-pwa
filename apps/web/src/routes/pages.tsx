import styles from './pages.module.css';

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

export const PartnerPage = () => <Upcoming title="Partner" step={4} />;
export const DoctorPage = () => <Upcoming title="Doctor" step={5} />;
