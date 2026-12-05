import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { messagesKey } from '@/lib/consultations';
import { MAX_ATTACHMENT_BYTES, putUpload, type ChatFile } from '@/lib/chatFiles';
import { useSession } from '@/lib/session';
import { AttachmentRejectedError, uploadErrorMessage } from './format';

/** How often and how long to wait for the server's malware scan and file checks. */
export const SCAN_POLL_MS = 1_500;
const SCAN_POLL_LIMIT = 60;

export type UploadStage = 'uploading' | 'checking' | 'sending' | 'failed';
export type PendingUpload = {
  key: string;
  file: ChatFile;
  stage: UploadStage;
  error: string | null;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends files into a chat: create a private upload, PUT the bytes, confirm it, wait until the
 * server's safety check marks it ready, then post it as its own message. Each file shows as a
 * pending bubble until its message arrives, and can be retried or dropped if a step fails.
 */
export function useAttachmentUploads(consultationId: string) {
  const { api } = useSession();
  const client = useQueryClient();
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const live = useRef(true);
  const counter = useRef(0);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  const patch = useCallback((key: string, change: Partial<PendingUpload>) => {
    if (!live.current) return;
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...change } : u)));
  }, []);

  const run = useCallback(
    async (key: string, file: ChatFile) => {
      patch(key, { stage: 'uploading', error: null });
      try {
        if (file.blob.size > MAX_ATTACHMENT_BYTES) {
          patch(key, { stage: 'failed', error: 'This file is larger than 10 MB.' });
          return;
        }
        const upload = await api.attachments.create(consultationId, {
          fileName: file.name.slice(0, 180),
          contentType: file.contentType,
          sizeBytes: file.blob.size,
        });
        await putUpload(upload.uploadUrl, upload.requiredHeaders, file.blob);
        await api.attachments.complete(consultationId, upload.attachmentId);
        patch(key, { stage: 'checking' });
        for (let attempt = 0; ; attempt++) {
          const status = await api.attachments.get(consultationId, upload.attachmentId);
          if (status.status === 'ready') break;
          if (status.status === 'rejected' || status.status === 'expired') {
            throw new AttachmentRejectedError(status.rejectionCode);
          }
          if (attempt >= SCAN_POLL_LIMIT || !live.current) {
            throw new Error('The safety check is taking too long');
          }
          await wait(SCAN_POLL_MS);
        }
        patch(key, { stage: 'sending' });
        await api.consultations.send(consultationId, { attachmentIds: [upload.attachmentId] });
        await client.invalidateQueries({ queryKey: messagesKey(consultationId) });
        if (live.current) setUploads((list) => list.filter((u) => u.key !== key));
      } catch (error) {
        patch(key, { stage: 'failed', error: uploadErrorMessage(error) });
      }
    },
    [api, client, consultationId, patch],
  );

  const add = useCallback(
    (file: ChatFile) => {
      counter.current += 1;
      const key = `upload-${counter.current}`;
      setUploads((list) => [...list, { key, file, stage: 'uploading', error: null }]);
      void run(key, file);
    },
    [run],
  );

  const retry = useCallback(
    (key: string) => {
      const upload = uploads.find((u) => u.key === key);
      if (upload) void run(key, upload.file);
    },
    [run, uploads],
  );

  const remove = useCallback((key: string) => {
    setUploads((list) => list.filter((u) => u.key !== key));
  }, []);

  return { uploads, add, retry, remove };
}
