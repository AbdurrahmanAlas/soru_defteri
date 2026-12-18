import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Settings } from './storage';
import { loadQuestions } from './questions';
import { planReminders, reminderText } from './plan';
import { themeOf } from './theme';

const CHANNEL = 'tekrar';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Tekrar soruları',
    importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    showBadge: false,
  });
}

export async function ensurePermission(): Promise<boolean> {
  await ensureChannel();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function permissionGranted(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

async function doReschedule(s: Settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.enabled) return;
  await ensureChannel();
  const plan = planReminders(await loadQuestions(), s);
  const color = themeOf(s.theme).accent;
  for (let i = 0; i < plan.length; i += 10) {
    await Promise.all(plan.slice(i, i + 10).map(({ at, q }) => Notifications.scheduleNotificationAsync({
      content: { ...reminderText(q), data: { qid: q.id }, color, sound: false },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    })));
  }
}

// Aynı anda yalnızca bir planlama çalışır; çalışırken gelen istek bitince en güncel ayarla bir kez daha çalışır.
let running = false;
let queued: Settings | null = null;

export async function rescheduleAll(s: Settings) {
  if (running) { queued = s; return; }
  running = true;
  try {
    let cur: Settings | null = s;
    while (cur) {
      queued = null;
      try { await doReschedule(cur); } catch {}
      cur = queued;
    }
  } finally {
    running = false;
  }
}

export async function scheduledCount(): Promise<number> {
  return (await Notifications.getAllScheduledNotificationsAsync()).length;
}

export async function sendTest() {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: '📘 Soru Defteri', body: 'Bildirimler çalışıyor. Tekrar zamanı gelen sorular böyle gelecek.', sound: false },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}

/** Bildirime dokununca açılacak sorunun kimliği. */
export function qidOf(r: Notifications.NotificationResponse | null | undefined): string | null {
  const v = r?.notification?.request?.content?.data?.qid;
  return typeof v === 'string' ? v : null;
}
