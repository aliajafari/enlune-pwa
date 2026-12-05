import { useState } from 'react';
import { motion } from 'motion/react';
import { commonErrorMessage, type ActiveSession } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useRevokeSession, useSessions } from '@/lib/account';
import { useSession } from '@/lib/session';
import { formatShortDate, formatTime } from './format';
import styles from './me.module.css';

/** Signed-in devices: when each was last used, sign out one, or sign out everywhere. */
export function DevicesPage() {
  const { api, signOut } = useSession();
  const sessions = useSessions();
  const reveal = useReveal();
  const [problem, setProblem] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  const signOutEverywhere = async () => {
    setProblem(null);
    setAll(true);
    try {
      await api.sessions.revokeAll();
      await signOut();
    } catch (error) {
      setProblem(commonErrorMessage(error));
      setAll(false);
    }
  };

  return (
    <>
      <ScreenHeader title="Signed-in devices" />
      <div className={styles.screenBody}>
        <p className={styles.lead}>
          Enlune is signed in on these devices. Sign out any you don&apos;t recognise.
        </p>
        {problem ? <FormAlert message={problem} /> : null}
        {sessions.isError ? (
          <Button variant="outline" onClick={() => void sessions.refetch()}>
            Try again
          </Button>
        ) : sessions.isLoading ? (
          <p className={styles.loading}>Loading…</p>
        ) : (
          sessions.data?.map((session, i) => (
            <motion.div key={session.id} {...reveal(Math.min(i, 6))}>
              <SessionCard session={session} onError={setProblem} />
            </motion.div>
          ))
        )}
        {sessions.data && sessions.data.length > 0 ? (
          <Button variant="outline" loading={all} onClick={() => void signOutEverywhere()}>
            Sign out on all devices
          </Button>
        ) : null}
      </div>
    </>
  );
}

function SessionCard({
  session,
  onError,
}: {
  session: ActiveSession;
  onError: (message: string | null) => void;
}) {
  const revoke = useRevokeSession();
  const title = session.current ? 'This device' : session.deviceName || 'Another device';
  return (
    <section className={styles.card} aria-label={title}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{title}</h2>
        {session.current ? <span className={styles.pill}>Current</span> : null}
      </div>
      <div>
        {session.current && session.deviceName ? (
          <p className={styles.note}>{session.deviceName}</p>
        ) : null}
        <p className={styles.note}>
          Last used {formatShortDate(session.lastUsedAt)}, {formatTime(session.lastUsedAt)}
        </p>
        <p className={styles.note}>Signed in {formatShortDate(session.createdAt)}</p>
      </div>
      {!session.current ? (
        <button
          type="button"
          className={styles.link}
          disabled={revoke.isPending}
          onClick={() => {
            onError(null);
            revoke.mutate(session.id, { onError: (error) => onError(commonErrorMessage(error)) });
          }}
        >
          {revoke.isPending ? 'Signing out…' : 'Sign out this device'}
        </button>
      ) : null}
    </section>
  );
}
