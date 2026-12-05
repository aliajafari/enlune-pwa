import { useSyncExternalStore } from 'react';
import { isIos, isStandalone } from './device';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/**
 * Chrome, Edge and Android fire `beforeinstallprompt` once, early. Listening from module load (see
 * main.tsx) keeps it for the Install button instead of the browser's own mini-bar.
 */
export function listenForInstallPrompt() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    emit();
  });
}

/**
 * How Enlune can be installed here:
 * - `prompt`: the browser's install dialog (Chrome, Edge, Samsung Internet, Android)
 * - `ios`: Safari on iPhone/iPad, installed by hand from the Share menu
 * - `installed`: already running as an installed app, or just installed
 * - `none`: this browser has no install path (Firefox on desktop, for example)
 */
export type InstallMode = 'prompt' | 'ios' | 'installed' | 'none';

function snapshot(): InstallMode {
  if (installed || isStandalone()) return 'installed';
  if (deferred) return 'prompt';
  if (isIos()) return 'ios';
  return 'none';
}

export function useInstall() {
  const mode = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot,
    () => 'none' as const,
  );
  const install = async () => {
    const event = deferred;
    if (!event) return false;
    await event.prompt();
    const choice = await event.userChoice;
    deferred = null;
    if (choice.outcome === 'accepted') installed = true;
    emit();
    return choice.outcome === 'accepted';
  };
  return { mode, install };
}
