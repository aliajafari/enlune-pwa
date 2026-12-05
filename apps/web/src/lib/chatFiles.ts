import type { AttachmentContentType } from '@enlune/core';

/** A file ready to send into a consultation chat. */
export type ChatFile = { blob: Blob; name: string; contentType: AttachmentContentType };

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export class UnsupportedFileError extends Error {
  constructor() {
    super('Unsupported file');
  }
}

/**
 * Photos and PDFs from the file picker. The backend takes JPEG, PNG and PDF only, so other image
 * formats the browser can decode (HEIC on Safari, WebP) are converted to JPEG first.
 */
export async function toChatFile(file: File): Promise<ChatFile> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return { blob: file, name: file.name || 'document.pdf', contentType: 'application/pdf' };
  }
  if (file.type === 'image/jpeg' || file.type === 'image/png') {
    return { blob: file, name: file.name || 'photo.jpg', contentType: file.type };
  }
  if (file.type.startsWith('image/') || /\.(heic|heif|webp)$/i.test(file.name)) {
    const blob = await toJpeg(file);
    return {
      blob,
      name: `${file.name.replace(/\.\w+$/, '') || 'photo'}.jpg`,
      contentType: 'image/jpeg',
    };
  }
  throw new UnsupportedFileError();
}

async function toJpeg(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UnsupportedFileError();
  }
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d');
  if (!context) throw new UnsupportedFileError();
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new UnsupportedFileError())),
      'image/jpeg',
      0.85,
    ),
  );
}

/** Direct upload to the private storage URL the backend signed. */
export async function putUpload(url: string, headers: Record<string, string>, body: Blob) {
  const response = await fetch(url, { method: 'PUT', headers, body });
  if (!response.ok) throw new Error(`Upload failed with status ${response.status}`);
}

/**
 * Opens a link in a new tab after an async step. The tab is opened right away (inside the tap,
 * so popup blockers allow it) and pointed at the link once it arrives.
 */
export async function openInNewTab(getUrl: () => Promise<string>) {
  const tab = window.open('', '_blank');
  try {
    const url = await getUrl();
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.assign(url);
    }
  } catch (error) {
    tab?.close();
    throw error;
  }
}

/** Voice note formats the backend accepts that this browser can record, best first. */
const VOICE_TYPES: { mime: string; contentType: AttachmentContentType; ext: string }[] = [
  { mime: 'audio/mp4', contentType: 'audio/mp4', ext: 'm4a' },
  { mime: 'audio/ogg;codecs=opus', contentType: 'audio/ogg', ext: 'ogg' },
  { mime: 'audio/ogg', contentType: 'audio/ogg', ext: 'ogg' },
];

export function voiceFormat() {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) return null;
  return VOICE_TYPES.find((t) => MediaRecorder.isTypeSupported(t.mime)) ?? null;
}
