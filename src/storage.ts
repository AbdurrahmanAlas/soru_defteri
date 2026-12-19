import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeId } from './theme';
import { DEFAULT_SUBJECTS, ExamId } from './subjects';

export type WidgetContent = 'sorular' | 'kartlar' | 'hepsi';

export type Settings = {
  exam: ExamId;               // sınav türü (hazır ders listesi ve geri sayım için)
  subjects: string[];         // öğrencinin dersleri (sırası listede korunur)
  examDay: number | null;     // sınav günü (gün numarası, dates.ts); yoksa geri sayım gösterilmez
  enabled: boolean;           // bildirimler açık mı
  intervalMin: number;        // bildirim sıklığı (dakika)
  startMin: number;           // günlük başlangıç saati (gece yarısından itibaren dakika, ör. 17:30 = 1050)
  endMin: number;             // günlük bitiş saati (dakika)
  fillCards: boolean;         // tekrar sorusu bitince kalan saatlerde formül kartları gelsin
  notifySubjects: string[];   // bildirimi gelecek dersler; boşsa hepsi
  widgetIntervalMin: number;  // büyük widget'ta sorunun/kartın değişme aralığı (dakika)
  widgetSubjects: string[];   // büyük widget'ta gösterilecek dersler; boşsa hepsi
  widgetContent: WidgetContent; // büyük widget'ta sorular mı, formül kartları mı, ikisi mi
  theme: ThemeId;
  onboarded: boolean;
  askedNotify: boolean;       // ilk sorudan sonra bildirim izni soruldu mu
};

export const DEFAULTS: Settings = {
  exam: 'YKS',
  subjects: DEFAULT_SUBJECTS.YKS,
  examDay: null,
  enabled: false,
  intervalMin: 60,
  startMin: 17 * 60,
  endMin: 22 * 60,
  fillCards: true,
  notifySubjects: [],
  widgetIntervalMin: 30,
  widgetSubjects: [],
  widgetContent: 'hepsi',
  theme: 'ocean',
  onboarded: false,
  askedNotify: false,
};

const KEY = 'settings.v1';

/** Dakikayı "17:30" biçiminde yazar. */
export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULTS };
}

export async function saveSettings(s: Settings) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

// ── Seri (art arda tekrar yapılan gün sayısı) ──────────────────────────────
const STREAK_KEY = 'streak.v1';
export type Streak = { last: number; count: number };

export async function loadStreak(): Promise<Streak> {
  try {
    const raw = await AsyncStorage.getItem(STREAK_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { last: 0, count: 0 };
}

/** Bugün tekrar yapıldı: dün de yapıldıysa seri artar, yoksa 1'den başlar. */
export function bumpStreak(s: Streak, today: number): Streak {
  if (s.last === today) return s;
  return { last: today, count: s.last === today - 1 ? s.count + 1 : 1 };
}

/** Ekranda gösterilecek seri: dün ya da bugün tekrar yapılmadıysa seri bitmiştir. */
export const liveStreak = (s: Streak, today: number) => (s.last >= today - 1 ? s.count : 0);

export async function saveStreak(s: Streak) {
  await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(s));
}

// ── Büyük widget: oklarla kaydırma ve "Cevabı göster" durumu ──────────────────
const OFFSET_KEY = 'widget.offset';
export async function getOffset(): Promise<number> {
  try { return parseInt((await AsyncStorage.getItem(OFFSET_KEY)) ?? '0', 10) || 0; } catch { return 0; }
}
export async function bumpOffset(delta: number): Promise<number> {
  const v = (await getOffset()) + delta;
  await AsyncStorage.setItem(OFFSET_KEY, String(v));
  return v;
}

/** Widget'ta cevabı açılan sorunun kimliği (soru değişince kendiliğinden kapanmış sayılır). */
const REVEAL_KEY = 'widget.reveal';
export async function getReveal(): Promise<string | null> {
  try { return await AsyncStorage.getItem(REVEAL_KEY); } catch { return null; }
}
export async function setReveal(id: string | null) {
  if (id) await AsyncStorage.setItem(REVEAL_KEY, id);
  else await AsyncStorage.removeItem(REVEAL_KEY);
}
