import { PushTargetConfig, UserNotificationPrefs } from '../types/ovalia';

export function isPushSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isPushSupported()) return 'unsupported';
  const result = await Notification.requestPermission();
  return result;
}

export async function showLocalOptInNotification(title: string, body: string): Promise<void> {
  if (!isPushSupported() || Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body,
        icon: './icons/ovalia-logo-192.png',
        badge: './icons/ovalia-logo-192.png',
      });
      return;
    }
    new Notification(title, { body, icon: './icons/ovalia-logo-192.png' });
  } catch {
    // Silencieux si bloqué par politique navigateur
  }
}

export function countActiveAlertRules(prefs: UserNotificationPrefs): number {
  if (!prefs.globalEnabled) return 0;
  let total = 0;
  const countTarget = (t: PushTargetConfig) =>
    Number(t.kickoff) + Number(t.finalScore) + Number(t.lineups) + Number(t.transfers);
  total += countTarget(prefs.franceTeams);
  for (const cfg of Object.values(prefs.clubs)) {
    total += countTarget(cfg);
  }
  return total;
}
