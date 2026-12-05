import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { commonErrorMessage, isApiError, type Consultation } from '@enlune/core';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  canReadMessages,
  useConsultation,
  useConsultationActions,
  useMessages,
  useMyReview,
  useSendMessage,
} from '@/lib/consultations';
import { useAppMode } from '@/lib/mode';
import { useSession } from '@/lib/session';
import { Composer } from './Composer';
import {
  chatErrorMessage,
  dayLabel,
  formatCountdown,
  initialOf,
  isPurged,
  PATIENT_LABEL,
  purgeAt,
  STATUS_LABEL,
  toneFor,
} from './format';
import { MessageBubble, PendingUploadBubble } from './MessageBubble';
import { RateDoctorSheet } from './Reviews';
import { useAttachmentUploads } from './useAttachmentUploads';
import styles from './chat.module.css';

/** Ticks every `ms` (for the closed chat's countdown); null stops it. */
function useNow(ms: number | null) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (ms === null) return;
    const timer = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}

export function ConsultationPage() {
  const { id = '' } = useParams();
  const { mode } = useAppMode();
  const consultation = useConsultation(id);
  const back = mode === 'doctor' ? '/' : '/doctor';

  if (consultation.isError) {
    const ended = isApiError(consultation.error) && consultation.error.code === 'forbidden';
    return (
      <>
        <ScreenHeader title="Consultation" back={back} />
        <div className={styles.center}>
          <FormAlert
            message={
              ended
                ? 'This consultation has ended and is no longer available.'
                : commonErrorMessage(consultation.error)
            }
          />
          {!ended ? (
            <Button variant="outline" onClick={() => void consultation.refetch()}>
              Try again
            </Button>
          ) : null}
        </div>
      </>
    );
  }
  if (!consultation.data) {
    return (
      <>
        <ScreenHeader title="Consultation" back={back} />
        <p className={styles.loading}>Loading…</p>
      </>
    );
  }
  return <Chat consultation={consultation.data} back={back} />;
}

function Chat({ consultation, back }: { consultation: Consultation; back: string }) {
  const { api } = useSession();
  const viewer = consultation.viewerRole;
  const active = consultation.status === 'accepted';
  const now = useNow(consultation.status === 'closed' ? 30_000 : null);
  const purged = isPurged(consultation, now);
  const messages = useMessages(consultation.id, active, canReadMessages(consultation));
  const send = useSendMessage(consultation.id);
  const uploads = useAttachmentUploads(consultation.id);
  const actions = useConsultationActions();
  const [problem, setProblem] = useState<string | null>(null);
  const [rateOpen, setRateOpen] = useState(false);
  const name = viewer === 'doctor' ? PATIENT_LABEL : consultation.doctor.displayName;
  const end = useRef<HTMLDivElement>(null);

  // Oldest first on screen; the API pages newest first.
  const items = useMemo(
    () => (purged ? [] : (messages.data?.pages.flatMap((p) => p.items) ?? []).slice().reverse()),
    [messages.data, purged],
  );

  // Mark the other side's messages read while the chat is open on screen.
  const unread = items.some((m) => m.senderRole !== viewer && m.readAt === null);
  useEffect(() => {
    if (active && unread) void api.consultations.markRead(consultation.id).catch(() => {});
  }, [active, unread, api, consultation.id]);

  // Keep the newest message in view when one arrives (or on the first load).
  const newest = items.at(-1)?.id;
  const count = items.length + uploads.uploads.length;
  useLayoutEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [newest, count]);

  const lastMineRead = [...items].reverse().find((m) => m.senderRole === viewer)?.id;

  const sendText = async (text: string) => {
    setProblem(null);
    try {
      await send.mutateAsync({ text });
      return true;
    } catch (error) {
      setProblem(chatErrorMessage(error));
      return false;
    }
  };

  const change = async (action: () => Promise<unknown>) => {
    setProblem(null);
    try {
      await action();
    } catch (error) {
      setProblem(commonErrorMessage(error));
    }
  };

  const headerAction =
    consultation.status === 'accepted' ? (
      <HeaderButton
        label="End"
        ariaLabel="End consultation"
        busy={actions.close.isPending}
        onClick={() =>
          void change(() => actions.close.mutateAsync({ id: consultation.id, as: viewer }))
        }
      />
    ) : consultation.status === 'pending' && viewer === 'user' ? (
      <HeaderButton
        label="Cancel"
        ariaLabel="Cancel request"
        busy={actions.cancel.isPending}
        onClick={() => void change(() => actions.cancel.mutateAsync(consultation.id))}
      />
    ) : null;

  // A day heading above the first message of each day.
  const rows = items.map((message, i) => {
    const day = dayLabel(message.createdAt, now);
    const previous = items[i - 1];
    return { message, day: !previous || dayLabel(previous.createdAt, now) !== day ? day : null };
  });

  return (
    <div className={styles.screen}>
      <ScreenHeader title={name} back={back} action={headerAction} bordered>
        <div className={styles.who}>
          <Avatar
            name={initialOf(name)}
            size={44}
            tone={viewer === 'doctor' ? 'peach' : toneFor(consultation.doctor.id)}
          />
          <div className={styles.whoText}>
            <h1 className={styles.name}>{name}</h1>
            <p className={`${styles.status} ${active ? styles.statusActive : ''}`}>
              {active ? 'Active consultation' : STATUS_LABEL[consultation.status]}
            </p>
          </div>
        </div>
      </ScreenHeader>

      <div className={styles.body}>
        <p className={styles.privacy}>
          {viewer === 'user'
            ? "Your doctor only sees this chat. They can't see your calendar, notes or partner info."
            : 'You only see this chat. The patient’s name, calendar and notes stay private.'}
        </p>
        {messages.hasNextPage ? (
          <button
            type="button"
            className={styles.older}
            disabled={messages.isFetchingNextPage}
            onClick={() => void messages.fetchNextPage()}
          >
            {messages.isFetchingNextPage ? 'Loading…' : 'Show earlier messages'}
          </button>
        ) : null}
        {messages.isError ? <FormAlert message="Couldn't load messages." /> : null}
        <ol className={styles.list} aria-label="Messages">
          {rows.map(({ message, day }) => {
            return [
              day ? (
                <li key={`day-${message.id}`} className={styles.day}>
                  {day}
                </li>
              ) : null,
              <MessageBubble
                key={message.id}
                message={message}
                mine={message.senderRole === viewer}
                consultationId={consultation.id}
                showRead={message.id === lastMineRead && message.readAt !== null}
              />,
            ];
          })}
          {uploads.uploads.map((upload) => (
            <PendingUploadBubble
              key={upload.key}
              upload={upload}
              onRetry={() => uploads.retry(upload.key)}
              onRemove={() => uploads.remove(upload.key)}
            />
          ))}
        </ol>
        <StatusNotice
          consultation={consultation}
          now={now}
          purged={purged}
          onRate={() => setRateOpen(true)}
        />
        <div ref={end} className={styles.end} />
      </div>

      <div className={styles.footer}>
        {problem ? <FormAlert message={problem} /> : null}
        {active ? (
          <Composer
            onSendText={sendText}
            onFile={uploads.add}
            onProblem={setProblem}
            sending={send.isPending}
          />
        ) : null}
      </div>

      {viewer === 'user' && consultation.status === 'closed' ? (
        <RateDoctorSheet
          open={rateOpen}
          onClose={() => setRateOpen(false)}
          consultationId={consultation.id}
          doctorId={consultation.doctor.id}
          doctorName={consultation.doctor.displayName}
        />
      ) : null}
    </div>
  );
}

/** What the person can do next, under the newest message. */
function StatusNotice({
  consultation,
  now,
  purged,
  onRate,
}: {
  consultation: Consultation;
  now: Date;
  purged: boolean;
  onRate: () => void;
}) {
  const viewer = consultation.viewerRole;
  if (consultation.status === 'pending') {
    return (
      <section className={`${styles.notice} ${styles.noticeRose}`}>
        <h2 className={styles.noticeTitle}>
          {viewer === 'user' ? 'Request sent' : 'New consultation request'}
        </h2>
        <p className={styles.noticeText}>
          {viewer === 'user'
            ? `${consultation.doctor.displayName} will see your request and reply here once they accept.`
            : 'Accept the request to start the chat.'}
        </p>
      </section>
    );
  }
  if (consultation.status === 'rejected' || consultation.status === 'cancelled') {
    return (
      <section className={styles.notice}>
        <p className={styles.noticeText}>
          {consultation.status === 'rejected'
            ? 'The doctor could not take this request. You can ask another doctor.'
            : 'You cancelled this request.'}
        </p>
      </section>
    );
  }
  if (consultation.status !== 'closed') return null;
  const deleteAt = purgeAt(consultation);
  return (
    <>
      <section className={styles.notice} aria-label="Consultation closed">
        <h2 className={styles.noticeTitle}>
          {consultation.closedBy === 'doctor' ? 'The doctor ended this chat' : 'Chat ended'}
        </h2>
        <p className={styles.noticeText}>
          {purged
            ? 'Messages and files were deleted 72 hours after the chat ended.'
            : deleteAt
              ? `Messages and files are deleted for both of you in ${formatCountdown(deleteAt, now)}.`
              : 'Messages and files are deleted 72 hours after the chat ends.'}
        </p>
      </section>
      {viewer === 'user' ? <RateCard consultationId={consultation.id} onRate={onRate} /> : null}
    </>
  );
}

function RateCard({ consultationId, onRate }: { consultationId: string; onRate: () => void }) {
  const review = useMyReview(consultationId);
  if (review.isLoading || review.isError) return null;
  if (review.data) {
    return (
      <p className={styles.rated}>You rated this visit {review.data.rating} of 5. Thank you.</p>
    );
  }
  return (
    <section className={`${styles.notice} ${styles.noticeLavender}`}>
      <h2 className={styles.noticeTitle}>How was your visit?</h2>
      <p className={styles.noticeText}>Your rating is shown without your name.</p>
      <Button onClick={onRate}>Rate the doctor</Button>
    </section>
  );
}

function HeaderButton({
  label,
  ariaLabel,
  onClick,
  busy,
}: {
  label: string;
  ariaLabel: string;
  onClick: () => void;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.headerButton}
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
      disabled={busy}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
