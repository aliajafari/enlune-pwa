import { useCallback, useEffect, useRef, useState } from 'react';
import { voiceFormat, type ChatFile } from '@/lib/chatFiles';

/** Voice notes stop on their own at this length (keeps files well under the 10 MB limit). */
export const MAX_VOICE_SECONDS = 5 * 60;

type Session = {
  recorder: MediaRecorder;
  stream: MediaStream;
  chunks: Blob[];
  timer: ReturnType<typeof setInterval>;
  done: (file: ChatFile | null) => void;
  keep: boolean;
};

/**
 * Records a voice note with MediaRecorder in a format the backend accepts (MP4/AAC on Safari and
 * Chrome, Ogg/Opus on Firefox). `supported` is false where neither is available.
 */
export function useVoiceRecorder() {
  const [format] = useState(voiceFormat);
  const session = useRef<Session | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const finish = useCallback((keep: boolean) => {
    const current = session.current;
    if (!current) return Promise.resolve<ChatFile | null>(null);
    return new Promise<ChatFile | null>((resolve) => {
      const previous = current.done;
      current.done = (file) => {
        previous(file);
        resolve(file);
      };
      current.keep = keep;
      if (current.recorder.state !== 'inactive') current.recorder.stop();
    });
  }, []);

  const stopRef = useRef(finish);
  useEffect(() => {
    stopRef.current = finish;
  });

  const start = useCallback(async () => {
    const type = format;
    if (!type || session.current) return false;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return false;
    }
    const recorder = new MediaRecorder(stream, { mimeType: type.mime });
    const started = Date.now();
    const current: Session = {
      recorder,
      stream,
      chunks: [],
      keep: false,
      done: () => {},
      timer: setInterval(() => {
        const elapsed = (Date.now() - started) / 1000;
        setSeconds(elapsed);
        if (elapsed >= MAX_VOICE_SECONDS) void stopRef.current(true);
      }, 250),
    };
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) current.chunks.push(e.data);
    };
    recorder.onstop = () => {
      clearInterval(current.timer);
      stream.getTracks().forEach((t) => t.stop());
      session.current = null;
      setRecording(false);
      setSeconds(0);
      const blob = new Blob(current.chunks, { type: type.contentType });
      current.done(
        current.keep && blob.size > 0
          ? { blob, name: `voice-note.${type.ext}`, contentType: type.contentType }
          : null,
      );
    };
    session.current = current;
    recorder.start(1000);
    setSeconds(0);
    setRecording(true);
    return true;
  }, [format]);

  // Leaving the chat while recording drops the note and frees the microphone.
  useEffect(() => () => void stopRef.current(false), []);

  return {
    supported: format !== null,
    recording,
    seconds,
    start,
    stop: () => finish(true),
    cancel: () => finish(false).then(() => undefined),
  };
}
