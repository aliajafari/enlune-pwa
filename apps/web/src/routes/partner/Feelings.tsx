import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { EmotionKey, EmotionMessage } from '@enlune/core';
import { FormAlert } from '@/components/FormAlert';
import { useSession } from '@/lib/session';
import {
  clock,
  dayLabel,
  emotionOf,
  EMOTIONS,
  feelingErrorMessage,
  isPaymentRequired,
} from './copy';
import { useFeelings, useSendFeeling } from './usePartner';
import styles from './partner.module.css';

/** "Send a feeling": six fixed feelings, one tap each. */
export function FeelingPicker({ linkId }: { linkId: string }) {
  const send = useSendFeeling(linkId);
  const reduce = useReducedMotion();
  const [sending, setSending] = useState<EmotionKey | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const pick = async (key: EmotionKey) => {
    setProblem(null);
    setSending(key);
    try {
      await send.mutateAsync(key);
    } catch (error) {
      setProblem(feelingErrorMessage(error));
    } finally {
      setSending(null);
    }
  };

  return (
    <section className={styles.picker} aria-label="Send a feeling">
      <h2 className={styles.pickerTitle}>Send a feeling</h2>
      <div className={styles.chips}>
        {EMOTIONS.map((e) => (
          <motion.button
            key={e.key}
            type="button"
            className={`${styles.chip} ${sending === e.key ? styles.chipBusy : ''}`}
            aria-label={`Send ${e.label}`}
            title={e.label}
            aria-busy={sending === e.key || undefined}
            disabled={sending !== null}
            whileTap={reduce ? undefined : { scale: 0.85 }}
            onClick={() => void pick(e.key)}
          >
            <span aria-hidden="true">{e.emoji}</span>
          </motion.button>
        ))}
      </div>
      {problem ? (
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      ) : null}
    </section>
  );
}

/** Feelings exchanged on the link, oldest at the top, with "Seen" on the newest one you sent. */
export function FeelingsList({
  linkId,
  myAccountId,
  partnerName,
}: {
  linkId: string;
  myAccountId: string;
  partnerName: string;
}) {
  const { api } = useSession();
  const feelings = useFeelings(linkId);
  const items = useMemo(() => feelings.data?.pages.flatMap((p) => p.items) ?? [], [feelings.data]);
  const unread = items.some((m) => m.recipientAccountId === myAccountId && !m.readAt);
  useEffect(() => {
    if (unread) void api.partner.markRead(linkId).catch(() => {});
  }, [unread, api, linkId]);

  if (feelings.isError) {
    return (
      <FormAlert
        message={
          isPaymentRequired(feelings.error)
            ? 'Feelings are paused until Enlune Plus is active again.'
            : "Couldn't load your feelings."
        }
      />
    );
  }
  if (!feelings.data) return <p className={styles.empty}>Loading…</p>;
  if (items.length === 0) {
    return <p className={styles.empty}>No feelings yet. Send the first one.</p>;
  }
  const lastMine = items.find((m) => m.senderAccountId === myAccountId)?.id;
  const ordered = [...items].reverse();
  return (
    <ol className={styles.feelings} aria-label="Feelings">
      {ordered.map((m, i) => {
        const day = dayLabel(m.createdAt);
        const showDay = i === 0 || dayLabel(ordered[i - 1]!.createdAt) !== day;
        return (
          <li key={m.id}>
            {showDay ? <p className={styles.day}>{day}</p> : null}
            <Feeling
              message={m}
              mine={m.senderAccountId === myAccountId}
              partnerName={partnerName}
              seen={m.id === lastMine && !!m.readAt}
            />
          </li>
        );
      })}
    </ol>
  );
}

function Feeling({
  message,
  mine,
  partnerName,
  seen,
}: {
  message: EmotionMessage;
  mine: boolean;
  partnerName: string;
  seen: boolean;
}) {
  const reduce = useReducedMotion();
  const e = emotionOf(message.key);
  const meta = `${mine ? 'You' : partnerName} · ${clock(message.createdAt)}${seen ? ' · Seen' : ''}`;
  return (
    <motion.div
      className={`${styles.feeling} ${mine ? styles.mine : styles.theirs}`}
      initial={reduce ? false : { opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', damping: 24, stiffness: 300 }}
    >
      <div className={styles.bubble} role="img" aria-label={`${e.label}. ${meta}`}>
        <span className={styles.bubbleEmoji} aria-hidden="true">
          {e.emoji}
        </span>
        <span className={styles.bubbleLabel} aria-hidden="true">
          {e.label}
        </span>
      </div>
      <span className={styles.meta} aria-hidden="true">
        {meta}
      </span>
    </motion.div>
  );
}
