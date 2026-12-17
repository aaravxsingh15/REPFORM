import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_SETTINGS, getSettings } from './db/db';
import type { Settings } from './db/types';

export function useSettings(): Settings {
  return useLiveQuery(getSettings, [], DEFAULT_SETTINGS);
}

/** Re-render on an interval; values are always derived from timestamps, never accumulated. */
export function useNow(ms = 1000, enabled = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    const vis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [ms, enabled]);
  return now;
}

// Back-button stack for modals (Android hardware back & browser back)
const stack: (() => void)[] = [];
export function useBackHandler(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active) return;
    stack.push(onBack);
    return () => { const i = stack.lastIndexOf(onBack); if (i >= 0) stack.splice(i, 1); };
  }, [active, onBack]);
}
export function popBackHandler(): boolean {
  const fn = stack.pop();
  if (fn) { fn(); return true; }
  return false;
}
