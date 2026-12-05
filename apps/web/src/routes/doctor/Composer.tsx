import { useRef, useState } from 'react';
import { AttachIcon, MicIcon, SendIcon, TrashIcon } from '@/components/icons';
import { toChatFile, type ChatFile } from '@/lib/chatFiles';
import { formatDuration, uploadErrorMessage } from './format';
import { useVoiceRecorder } from './useVoiceRecorder';
import styles from './chat.module.css';

export const MAX_MESSAGE_LENGTH = 2000;

/**
 * Chat input: attach a photo or PDF, write, and send. With the field empty the send button becomes
 * a microphone that records a voice note (where the browser can record a format the backend takes).
 */
export function Composer({
  onSendText,
  onFile,
  onProblem,
  sending,
}: {
  onSendText: (text: string) => Promise<boolean>;
  onFile: (file: ChatFile) => void;
  onProblem: (message: string | null) => void;
  sending: boolean;
}) {
  const voice = useVoiceRecorder();
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const trimmed = text.trim();

  const send = async () => {
    if (!trimmed || sending) return;
    if (await onSendText(trimmed)) setText('');
  };

  const pick = async (files: FileList | null) => {
    onProblem(null);
    for (const file of Array.from(files ?? []).slice(0, 4)) {
      try {
        onFile(await toChatFile(file));
      } catch (error) {
        onProblem(uploadErrorMessage(error));
      }
    }
    if (fileInput.current) fileInput.current.value = '';
  };

  const record = async () => {
    onProblem(null);
    if (!(await voice.start())) {
      onProblem('Allow the microphone in your browser to record a voice note.');
    }
  };

  const stopAndSend = async () => {
    const file = await voice.stop();
    if (file) onFile(file);
  };

  if (voice.recording) {
    return (
      <div className={styles.composer}>
        <button
          type="button"
          className={styles.round}
          aria-label="Discard voice note"
          onClick={() => void voice.cancel()}
        >
          <TrashIcon size={22} />
        </button>
        <div className={`${styles.input} ${styles.recording}`} role="status">
          <span className={styles.recDot} aria-hidden="true" />
          Recording {formatDuration(voice.seconds)}
        </div>
        <button
          type="button"
          className={`${styles.round} ${styles.primary}`}
          aria-label="Stop and send voice note"
          onClick={() => void stopAndSend()}
        >
          <SendIcon size={20} />
        </button>
      </div>
    );
  }

  return (
    <form
      className={styles.composer}
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <button
        type="button"
        className={styles.round}
        aria-label="Attach a photo or PDF"
        onClick={() => fileInput.current?.click()}
      >
        <AttachIcon size={22} />
      </button>
      <input
        ref={fileInput}
        type="file"
        hidden
        multiple
        accept="image/jpeg,image/png,image/heic,image/heif,image/webp,application/pdf"
        data-testid="chat-file-input"
        onChange={(e) => void pick(e.target.files)}
      />
      <textarea
        className={styles.input}
        aria-label="Message"
        placeholder="Write a message"
        rows={1}
        maxLength={MAX_MESSAGE_LENGTH}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter sends on a keyboard; Shift+Enter (and the mobile keyboard's return) adds a line.
          if (
            e.key === 'Enter' &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing &&
            matchMedia('(pointer: fine)').matches
          ) {
            e.preventDefault();
            void send();
          }
        }}
      />
      {trimmed || !voice.supported ? (
        <button
          type="submit"
          className={`${styles.round} ${styles.primary}`}
          aria-label="Send"
          disabled={!trimmed || sending}
        >
          <SendIcon size={20} />
        </button>
      ) : (
        <button
          type="button"
          className={`${styles.round} ${styles.primary}`}
          aria-label="Record a voice note"
          onClick={() => void record()}
        >
          <MicIcon size={20} />
        </button>
      )}
    </form>
  );
}
