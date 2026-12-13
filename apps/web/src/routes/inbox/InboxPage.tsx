import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { commonErrorMessage, type NotificationItem } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { ScreenHeader } from '@/components/ScreenHeader';
import { notificationTitle, timeAgo, useInbox, useMarkRead } from '@/lib/inbox';
import { notificationPath } from '../notifications/OpenNotificationPage';
import styles from './inbox.module.css';

/** Notifications inbox: reminders, partner feelings and consultation updates, newest first. */
export function InboxPage() {
  const navigate = useNavigate();
  const reveal = useReveal();
  const inbox = useInbox();
  const mark = useMarkRead();
  const items = inbox.data?.pages.flatMap((page) => page.items) ?? [];
  const anyUnread = items.some((item) => !item.readAt);

  const open = (item: NotificationItem) => {
    if (!item.readAt) mark.one.mutate(item.id);
    const path = notificationPath(item);
    if (path !== '/') void navigate(path);
  };

  return (
    <>
      <ScreenHeader
        title="Notifications"
        back="/"
        action={
          anyUnread ? (
            <button
              type="button"
              className={styles.markAll}
              aria-label="Mark all as read"
              onClick={() => mark.all.mutate()}
            >
              Mark all read
            </button>
          ) : null
        }
      />
      <div className={styles.body}>
        {inbox.isError ? (
          <>
            <FormAlert message={commonErrorMessage(inbox.error)} />
            <Button variant="outline" onClick={() => void inbox.refetch()}>
              Try again
            </Button>
          </>
        ) : items.length === 0 ? (
          <p className={styles.empty}>
            {inbox.isPending
              ? 'Loading…'
              : 'Nothing yet. Reminders, partner feelings and doctor updates will show up here.'}
          </p>
        ) : (
          <>
            <ul className={styles.list}>
              {items.map((item, index) => (
                <motion.li key={item.id} {...reveal(Math.min(index, 8))}>
                  <Row item={item} onClick={() => open(item)} />
                </motion.li>
              ))}
            </ul>
            {inbox.hasNextPage ? (
              <Button
                variant="outline"
                disabled={inbox.isFetchingNextPage}
                onClick={() => void inbox.fetchNextPage()}
              >
                {inbox.isFetchingNextPage ? 'Loading…' : 'Show older'}
              </Button>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}

type Mark = { glyph: string; tone: string };
const DOCTOR_MARK: Mark = { glyph: '✚', tone: styles.markMint ?? '' };
const MARKS: Partial<Record<string, Mark>> = {
  partner_emotion_message: { glyph: '♥', tone: styles.markRose ?? '' },
  cycle_reminder: { glyph: '●', tone: styles.markLavender ?? '' },
};

function Row({ item, onClick }: { item: NotificationItem; onClick: () => void }) {
  const unread = !item.readAt;
  const title = notificationTitle(item);
  const mark = MARKS[item.category] ?? DOCTOR_MARK;
  const when = timeAgo(item.createdAt);
  return (
    <button
      type="button"
      className={`${styles.row} ${unread ? styles.rowUnread : ''}`}
      aria-label={`${title}, ${when}${unread ? ', unread' : ''}`}
      onClick={onClick}
    >
      <span className={`${styles.mark} ${mark.tone}`} aria-hidden="true">
        {mark.glyph}
      </span>
      <span className={styles.rowText}>
        <span className={`${styles.title} ${unread ? styles.titleUnread : ''}`}>{title}</span>
        <span className={styles.time}>{when}</span>
      </span>
      {unread ? <span className={styles.dot} aria-hidden="true" /> : null}
    </button>
  );
}
