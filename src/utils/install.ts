import { useState, useSyncExternalStore } from 'react';

/** Chrome's install event. It isn't part of the standard DOM types. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

const DISMISSED_KEY = 'docshrink.installDismissed';

let installPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setInstallPrompt(value: BeforeInstallPromptEvent | null) {
  installPrompt = value;
  listeners.forEach((listener) => listener());
}

// Chrome can fire this before React renders, so listen as soon as the module loads
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  setInstallPrompt(event as BeforeInstallPromptEvent);
});
window.addEventListener('appinstalled', () => setInstallPrompt(null));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false; // storage is blocked
  }
}

/** Lets the page offer installation. `canInstall` is true only where the browser supports it. */
export function useInstallOffer() {
  const prompt = useSyncExternalStore(subscribe, () => installPrompt);
  const [isDismissed, setIsDismissed] = useState(readDismissed);

  const install = async () => {
    if (!prompt) return;
    setInstallPrompt(null); // each event can be used only once
    await prompt.prompt();
  };

  const dismiss = () => {
    setIsDismissed(true);
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // storage is blocked, so the offer returns on the next visit
    }
  };

  return { canInstall: prompt !== null, isDismissed, install, dismiss };
}
