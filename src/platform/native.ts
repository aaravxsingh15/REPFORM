import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

export async function haptic(kind: 'light' | 'success' = 'light') {
  try {
    if (isNative()) {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (kind === 'success') await Haptics.notification({ type: NotificationType.Success });
      else await Haptics.impact({ style: ImpactStyle.Light });
    } else if ('vibrate' in navigator) {
      navigator.vibrate(kind === 'success' ? [30, 40, 30] : 15);
    }
  } catch { /* haptics unavailable */ }
}

let audioCtx: AudioContext | null = null;
export function beep() {
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    const t = ctx.currentTime;
    [0, 0.25, 0.5].forEach((off) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t + off); g.gain.exponentialRampToValueAtTime(0.3, t + off + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.18);
      o.start(t + off); o.stop(t + off + 0.2);
    });
  } catch { /* audio unavailable */ }
}
/** Must be called from a user gesture on iOS Safari to allow later playback. */
export function unlockAudio() { try { audioCtx ??= new AudioContext(); void audioCtx.resume(); } catch { /* ignore */ } }

const REST_NOTIF_ID = 4201;

export async function scheduleRestNotification(at: number) {
  if (!isNative()) return; // Web: browsers cannot reliably fire timed notifications while suspended.
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') { const r = await LocalNotifications.requestPermissions(); if (r.display !== 'granted') return; }
    await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIF_ID }] });
    await LocalNotifications.schedule({ notifications: [{ id: REST_NOTIF_ID, title: 'Rest complete', body: 'Time for your next set.', schedule: { at: new Date(at), allowWhileIdle: true } }] });
  } catch { /* notifications unavailable */ }
}

export async function cancelRestNotification() {
  if (!isNative()) return;
  try { const { LocalNotifications } = await import('@capacitor/local-notifications'); await LocalNotifications.cancel({ notifications: [{ id: REST_NOTIF_ID }] }); } catch { /* ignore */ }
}
