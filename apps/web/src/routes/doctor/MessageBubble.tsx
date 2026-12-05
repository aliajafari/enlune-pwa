import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ConsultationMessage, MessageAttachment } from '@enlune/core';
import { useAttachmentUrl } from '@/lib/consultations';
import { openInNewTab } from '@/lib/chatFiles';
import { useSession } from '@/lib/session';
import { formatSize, formatTime } from './format';
import type { PendingUpload } from './useAttachmentUploads';
import styles from './chat.module.css';

function useBubbleMotion() {
  const reduce = useReducedMotion();
  return reduce
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] as const },
      };
}

export function MessageBubble({
  message,
  mine,
  consultationId,
  showRead,
}: {
  message: ConsultationMessage;
  mine: boolean;
  consultationId: string;
  /** "Read" under the newest own message once the other side has seen it. */
  showRead: boolean;
}) {
  const appear = useBubbleMotion();
  const fileOnly = message.attachments.length > 0 && !message.text;
  return (
    <motion.li className={`${styles.wrap} ${mine ? styles.alignMine : ''}`} {...appear}>
      <div
        className={`${styles.bubble} ${mine ? styles.mine : styles.theirs} ${
          fileOnly ? styles.fileOnly : ''
        }`}
      >
        <span className="visually-hidden">{mine ? 'You: ' : 'They: '}</span>
        {message.text ? <p className={styles.text}>{message.text}</p> : null}
        {message.attachments.map((attachment) => (
          <AttachmentView
            key={attachment.id}
            consultationId={consultationId}
            attachment={attachment}
          />
        ))}
      </div>
      <span className={styles.meta}>
        {formatTime(message.createdAt)}
        {showRead ? ' · Read' : ''}
      </span>
    </motion.li>
  );
}

/** A file inside a bubble: photo preview, PDF card or voice note player. */
function AttachmentView({
  consultationId,
  attachment,
}: {
  consultationId: string;
  attachment: MessageAttachment;
}) {
  if (attachment.kind === 'audio') {
    return <VoicePlayer consultationId={consultationId} attachment={attachment} />;
  }
  if (attachment.kind === 'image') {
    return <ImageAttachment consultationId={consultationId} attachment={attachment} />;
  }
  return <FileAttachment consultationId={consultationId} attachment={attachment} />;
}

function useOpenAttachment(consultationId: string, attachment: MessageAttachment) {
  const { api } = useSession();
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = async () => {
    setOpening(true);
    setFailed(false);
    try {
      await openInNewTab(
        async () => (await api.attachments.download(consultationId, attachment.id, 'primary')).url,
      );
    } catch {
      setFailed(true);
    } finally {
      setOpening(false);
    }
  };
  return { open, opening, failed };
}

function ImageAttachment({
  consultationId,
  attachment,
}: {
  consultationId: string;
  attachment: MessageAttachment;
}) {
  const preview = useAttachmentUrl(
    consultationId,
    attachment,
    attachment.hasThumbnail ? 'thumbnail' : 'primary',
  );
  const { open, opening } = useOpenAttachment(consultationId, attachment);
  return (
    <button
      type="button"
      className={styles.image}
      aria-label={`Photo ${attachment.fileName}, open`}
      aria-busy={opening || undefined}
      onClick={() => void open()}
    >
      {preview.data ? (
        <img src={preview.data.url} alt="" className={styles.fill} />
      ) : (
        <span className={styles.spinner} aria-hidden="true" />
      )}
    </button>
  );
}

function FileAttachment({
  consultationId,
  attachment,
}: {
  consultationId: string;
  attachment: MessageAttachment;
}) {
  const { open, opening, failed } = useOpenAttachment(consultationId, attachment);
  return (
    <button
      type="button"
      className={styles.file}
      aria-label={`PDF ${attachment.fileName}, open`}
      onClick={() => void open()}
    >
      <FileBadge label="PDF" />
      <span className={styles.fileText}>
        <span className={styles.fileName}>{attachment.fileName}</span>
        <span className={styles.fileMeta}>
          {failed
            ? "Couldn't open. Tap to retry."
            : opening
              ? 'Opening…'
              : formatSize(attachment.sizeBytes)}
        </span>
      </span>
    </button>
  );
}

/** The link is fetched on the first play, so a long chat does not ask for every file at once. */
function VoicePlayer({
  consultationId,
  attachment,
}: {
  consultationId: string;
  attachment: MessageAttachment;
}) {
  const [wanted, setWanted] = useState(false);
  const link = useAttachmentUrl(consultationId, attachment, 'primary', wanted);
  if (!wanted || !link.data) {
    return (
      <button
        type="button"
        className={styles.voice}
        aria-label="Play voice note"
        aria-busy={(wanted && link.isLoading) || undefined}
        onClick={() => setWanted(true)}
      >
        <span className={styles.play} aria-hidden="true">
          ▶
        </span>
        <span className={styles.fileMeta}>
          {link.isError ? "Couldn't load. Tap to retry." : wanted ? 'Loading…' : 'Voice note'}
        </span>
      </button>
    );
  }
  return (
    <audio className={styles.audio} src={link.data.url} controls autoPlay preload="auto">
      Voice note
    </audio>
  );
}

export function FileBadge({ label }: { label: string }) {
  return (
    <span className={styles.badge} aria-hidden="true">
      {label}
    </span>
  );
}

const STAGE_LABEL: Record<PendingUpload['stage'], string> = {
  uploading: 'Uploading…',
  checking: 'Security check in progress…',
  sending: 'Sending…',
  failed: 'Not sent',
};

const BADGE: Record<string, string> = {
  'application/pdf': 'PDF',
  'audio/mp4': 'VOICE',
  'audio/ogg': 'VOICE',
  'image/jpeg': 'IMG',
  'image/png': 'IMG',
};

/** A file on its way into the chat: each server step, and retry when one fails. */
export function PendingUploadBubble({
  upload,
  onRetry,
  onRemove,
}: {
  upload: PendingUpload;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const appear = useBubbleMotion();
  const failed = upload.stage === 'failed';
  const voice = upload.file.contentType.startsWith('audio/');
  return (
    <motion.li className={`${styles.wrap} ${styles.alignMine}`} {...appear}>
      <div className={`${styles.bubble} ${styles.pending} ${failed ? styles.pendingFailed : ''}`}>
        <div className={styles.pendingRow}>
          <FileBadge label={BADGE[upload.file.contentType] ?? 'FILE'} />
          <span className={styles.fileText}>
            <span className={styles.fileName}>{voice ? 'Voice note' : upload.file.name}</span>
            <span className={`${styles.stage} ${failed ? styles.stageFailed : ''}`} role="status">
              {upload.error ?? STAGE_LABEL[upload.stage]}
            </span>
          </span>
        </div>
        {failed ? (
          <div className={styles.pendingActions}>
            <button type="button" className={styles.smallButton} onClick={onRetry}>
              Retry
            </button>
            <button type="button" className={styles.smallText} onClick={onRemove}>
              Remove
            </button>
          </div>
        ) : null}
      </div>
    </motion.li>
  );
}
