import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { commonErrorMessage, type Consultation } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { InboxIcon, DoctorIcon, MeIcon } from '@/components/icons';
import { ListGroup, ListRow } from '@/components/List';
import { TabBar, type TabItem } from '@/components/TabBar';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import { useConsultationActions, useDoctorInbox, useOwnDoctorProfile } from '@/lib/consultations';
import { useSession } from '@/lib/session';
import { formatAverage, formatShortDate, formatTime, PATIENT_LABEL, stars } from '../doctor/format';
import { DoctorReviews } from '../doctor/Reviews';
import { ConsultationRow } from '../doctor/Rows';
import { EditDoctorProfileSheet } from './EditDoctorProfileSheet';
import { ModeSwitchCard } from './ModeSwitchCard';
import styles from './workspace.module.css';

type Panel = 'requests' | 'chats' | 'profile';
const PANELS: Panel[] = ['requests', 'chats', 'profile'];

/** The doctor profile: Requests, Chats and Profile under their own tab bar. */
export function DoctorWorkspace() {
  const [params] = useSearchParams();
  const inbox = useDoctorInbox();
  const pending = inbox.data?.filter((c) => c.status === 'pending').length ?? 0;
  const tab = params.get('tab');
  const panel: Panel = PANELS.includes(tab as Panel) ? (tab as Panel) : 'requests';
  const items: TabItem[] = [
    { to: '/?tab=requests', title: 'Requests', Icon: InboxIcon, badge: pending },
    { to: '/?tab=chats', title: 'Chats', Icon: DoctorIcon },
    { to: '/?tab=profile', title: 'Profile', Icon: MeIcon },
  ];
  return (
    <>
      <main key={panel} className={styles.content}>
        {panel === 'profile' ? <DoctorProfilePanel /> : <InboxPanel kind={panel} />}
      </main>
      <TabBar items={items} isActive={(item) => item.to === `/?tab=${panel}`} />
    </>
  );
}

function InboxPanel({ kind }: { kind: 'requests' | 'chats' }) {
  const navigate = useNavigate();
  const reveal = useReveal();
  const inbox = useDoctorInbox();
  const pending = inbox.data?.filter((c) => c.status === 'pending') ?? [];
  const active = inbox.data?.filter((c) => c.status === 'accepted') ?? [];
  const open = (c: Consultation) => void navigate(`/consultation/${c.id}`);

  return (
    <div className={styles.page}>
      <motion.header {...reveal(0)}>
        <p className={styles.eyebrow}>Doctor workspace</p>
        <h1 className={styles.title}>
          {kind === 'requests'
            ? `New requests${pending.length ? ` (${pending.length})` : ''}`
            : `Active chats${active.length ? ` (${active.length})` : ''}`}
        </h1>
        <p className={styles.lead}>
          {kind === 'requests'
            ? 'Patients stay anonymous. You only see the chat.'
            : 'Close a chat when you are done. It is deleted for both sides 72 hours later.'}
        </p>
      </motion.header>

      {inbox.isError ? (
        <div className={styles.stack}>
          <FormAlert message="Couldn't load your consultations." />
          <Button variant="outline" onClick={() => void inbox.refetch()}>
            Try again
          </Button>
        </div>
      ) : inbox.isLoading ? (
        <p className={styles.note}>Loading…</p>
      ) : kind === 'requests' ? (
        <motion.div className={styles.stack} {...reveal(1)}>
          {pending.length === 0 ? (
            <EmptyCard
              title="You're all caught up"
              text={
                active.length
                  ? `No new requests. ${active.length === 1 ? '1 chat is' : `${active.length} chats are`} still open.`
                  : 'New requests from patients appear here.'
              }
              action={
                active.length
                  ? { title: 'Open chats', onClick: () => void navigate('/?tab=chats') }
                  : undefined
              }
            />
          ) : (
            pending.map((c) => <RequestCard key={c.id} consultation={c} onOpen={() => open(c)} />)
          )}
        </motion.div>
      ) : (
        <motion.div className={styles.stack} {...reveal(1)}>
          {active.length === 0 ? (
            <EmptyCard
              title="No open chats"
              text="Accepted requests appear here."
              action={
                pending.length
                  ? { title: 'See new requests', onClick: () => void navigate('/?tab=requests') }
                  : undefined
              }
            />
          ) : (
            active.map((c) => (
              <ConsultationRow
                key={c.id}
                consultation={c}
                title={PATIENT_LABEL}
                viewer="doctor"
                onClick={() => open(c)}
              />
            ))
          )}
        </motion.div>
      )}
    </div>
  );
}

function EmptyCard({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { title: string; onClick: () => void };
}) {
  return (
    <section className={styles.emptyCard}>
      <h2 className={styles.emptyTitle}>{title}</h2>
      <p className={styles.emptyText}>{text}</p>
      {action ? (
        <Button variant="outline" onClick={action.onClick}>
          {action.title}
        </Button>
      ) : null}
    </section>
  );
}

function RequestCard({ consultation, onOpen }: { consultation: Consultation; onOpen: () => void }) {
  const { accept, reject } = useConsultationActions();
  const [problem, setProblem] = useState<string | null>(null);
  const busy = accept.isPending || reject.isPending;

  const decide = async (choice: 'accept' | 'reject') => {
    setProblem(null);
    try {
      if (choice === 'accept') {
        await accept.mutateAsync(consultation.id);
        onOpen();
      } else {
        await reject.mutateAsync(consultation.id);
      }
    } catch (error) {
      setProblem(commonErrorMessage(error));
    }
  };

  const when = `${formatShortDate(consultation.createdAt)}, ${formatTime(consultation.createdAt)}`;
  return (
    <section className={styles.card} aria-label={`Request from a patient, ${when}`}>
      <div className={styles.request}>
        <Avatar name="P" size={48} tone="peach" />
        <div>
          <p className={styles.requestName}>{PATIENT_LABEL}</p>
          <p className={styles.note}>Requested {when}</p>
        </div>
      </div>
      {problem ? <FormAlert message={problem} /> : null}
      <div className={styles.actions}>
        <Button
          variant="outline"
          disabled={busy}
          loading={reject.isPending}
          onClick={() => void decide('reject')}
        >
          Decline
        </Button>
        <Button disabled={busy} loading={accept.isPending} onClick={() => void decide('accept')}>
          Accept
        </Button>
      </div>
    </section>
  );
}

function DoctorProfilePanel() {
  const { signOut } = useSession();
  const reveal = useReveal();
  const profile = useOwnDoctorProfile();
  const [editing, setEditing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const data = profile.data;

  return (
    <div className={styles.page}>
      {profile.isError ? (
        <div className={styles.stack}>
          <FormAlert message="Couldn't load your doctor profile." />
          <Button variant="outline" onClick={() => void profile.refetch()}>
            Try again
          </Button>
        </div>
      ) : !data ? (
        <p className={styles.note}>Loading…</p>
      ) : (
        <>
          <motion.div className={styles.hero} {...reveal(0)}>
            <Avatar name={data.displayName.replace(/^dr\.?\s+/i, '')} size={76} tone="lavender" />
            <div className={styles.heroText}>
              <h1 className={styles.name}>{data.displayName}</h1>
              <p className={styles.sub}>{data.specialty || 'Add your specialty'}</p>
              <span
                className={`${styles.pill} ${data.status === 'verified' ? styles.pillMint : styles.pillPeach}`}
              >
                {data.status === 'verified' ? 'Verified doctor' : 'Verification pending'}
              </span>
            </div>
          </motion.div>

          <motion.section
            className={styles.ratingCard}
            aria-label={`Rating ${formatAverage(data.rating.average)} from ${data.rating.count} reviews`}
            {...reveal(1)}
          >
            <span className={styles.ratingValue}>{formatAverage(data.rating.average)}</span>
            <span>
              <span className={styles.ratingStars} aria-hidden="true">
                {stars(Math.round(data.rating.average ?? 0))}
              </span>
              <span className={styles.ratingNote}>
                {data.rating.count === 0
                  ? 'No reviews yet'
                  : data.rating.count === 1
                    ? 'From 1 patient review'
                    : `From ${data.rating.count} patient reviews`}
              </span>
            </span>
          </motion.section>

          <motion.section className={styles.card} aria-label="Your public profile" {...reveal(2)}>
            <div className={styles.cardHead}>
              <h2 className={styles.cardTitle}>Your public profile</h2>
              <button
                type="button"
                className={styles.link}
                aria-label="Edit public profile"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
            </div>
            <p className={styles.label}>Specialty</p>
            <p className={data.specialty ? styles.value : styles.placeholder}>
              {data.specialty || 'Not added yet'}
            </p>
            <p className={styles.label}>About you</p>
            <p className={data.bio ? styles.value : styles.placeholder}>
              {data.bio || 'Tell patients about your experience and how you can help.'}
            </p>
          </motion.section>

          <motion.section className={styles.stack} {...reveal(3)}>
            <h2 className={styles.heading}>What patients say</h2>
            <DoctorReviews doctorId={data.id} showSummary={false} />
          </motion.section>
        </>
      )}

      <motion.div className={styles.stack} {...reveal(4)}>
        <ModeSwitchCard />
        <h2 className={styles.heading}>Appearance</h2>
        <ThemeSwitch />
        <ListGroup>
          <ListRow
            label={signingOut ? 'Signing out…' : 'Sign out'}
            tone="rose"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true);
              void signOut();
            }}
          />
        </ListGroup>
      </motion.div>

      {data ? (
        <EditDoctorProfileSheet profile={data} open={editing} onClose={() => setEditing(false)} />
      ) : null}
    </div>
  );
}
