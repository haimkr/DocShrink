import { useEffect, useState } from 'react';
import { logger } from './logger';

declare const __APP_VERSION__: string;

/** Build time in UTC, for example 2026.12.22.1638 */
export const APP_VERSION = __APP_VERSION__;

const RELOADED_FOR_KEY = 'docshrink.reloadedFor';
const CHECK_INTERVAL_MS = 30 * 60 * 1000;
/** Lets a file that was just picked start loading before the page decides it is idle */
const RETURN_DELAY_MS = 2000;

async function fetchPublishedVersion(): Promise<string | null> {
  try {
    const response = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()).version ?? null;
  } catch {
    return null; // offline, or the dev server, which has no version file
  }
}

/** True once per version, so a stale copy of the page can't cause a reload loop. */
function claimReload(version: string) {
  try {
    if (sessionStorage.getItem(RELOADED_FOR_KEY) === version) return false;
    sessionStorage.setItem(RELOADED_FOR_KEY, version);
    return true;
  } catch {
    return false; // storage is blocked, so only offer the update
  }
}

/**
 * Checks for a newer published version when the page opens, when the user returns to it, and
 * every half hour. Reloads by itself when no file is open, and otherwise returns true so the
 * page can offer the update without losing the user's work.
 */
export function useUpdateAvailable(isBusy: boolean): boolean {
  const [newVersion, setNewVersion] = useState<string | null>(null);
  const [canOffer, setCanOffer] = useState(false);

  useEffect(() => {
    let returnTimer: number | undefined;
    const check = async () => {
      const published = await fetchPublishedVersion();
      if (published && published !== APP_VERSION) setNewVersion(published);
    };
    const handleVisibility = () => {
      window.clearTimeout(returnTimer);
      if (document.visibilityState === 'visible') returnTimer = window.setTimeout(check, RETURN_DELAY_MS);
    };

    void check();
    const interval = window.setInterval(check, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(returnTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!newVersion) return;
    if (!isBusy && claimReload(newVersion)) {
      logger.info('App', `Updating from ${APP_VERSION} to ${newVersion}`);
      window.location.reload();
      return;
    }
    setCanOffer(true);
  }, [newVersion, isBusy]);

  return canOffer;
}
