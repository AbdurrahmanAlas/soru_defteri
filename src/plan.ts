import { Question, dueOn } from './questions';
import { Settings } from './storage';
import { dayOf, startOfDay } from './dates';

/** Bildirim planı en fazla bu kadar gün ileriye yapılır; uygulama açıldıkça ve cevap verildikçe yenilenir. */
export const PLAN_DAYS = 7;
/** Android'de aynı anda planlanabilecek bildirim sayısı (Kelime Pop'taki sınırla aynı). */
export const MAX_PLANNED = 150;

export type Reminder = { at: Date; q: Question };

/** Bir günün bildirim saatleri (gece yarısından itibaren dakika): başlangıçtan bitişe, her `intervalMin` dakikada bir. */
export function slotsOfDay(s: Settings): number[] {
  const step = Math.max(5, s.intervalMin);
  const start = Math.max(0, Math.min(24 * 60 - 1, s.startMin));
  const end = Math.max(start, Math.min(24 * 60 - 1, s.endMin));
  const out: number[] = [];
  for (let m = start; m <= end; m += step) out.push(m);
  return out;
}

/** Formül kartları (widget ve boş bildirim saatleri için), ders süzgeciyle. */
export function cardsFor(all: Question[], subjects: string[]): Question[] {
  return all.filter((q) => q.kind === 'kart' && (!subjects.length || subjects.includes(q.subject))).sort((a, b) => a.no - b.no);
}

/**
 * Önümüzdeki günlerin bildirimleri. Seçilen saat aralığında her `intervalMin` dakikada bir bildirim gelir:
 * önce o gün tekrar zamanı gelmiş sorular ve kartlar (her biri günde bir kez), bunlar bitince ve
 * `fillCards` açıksa formül kartları sırayla döner.
 */
export function planReminders(all: Question[], s: Settings, now: Date = new Date()): Reminder[] {
  if (!s.enabled) return [];
  const slots = slotsOfDay(s);
  const cards = s.fillCards ? cardsFor(all, s.notifySubjects) : [];
  const today = dayOf(now);
  const out: Reminder[] = [];
  let cardIdx = 0;
  for (let d = today; d < today + PLAN_DAYS && out.length < MAX_PLANNED; d++) {
    const due = dueOn(all, d, s.notifySubjects);
    const base = startOfDay(d).getTime();
    slots.forEach((m, k) => {
      if (out.length >= MAX_PLANNED) return;
      const at = new Date(base + m * 60000);
      if (at.getTime() <= now.getTime() + 30000) return;
      let q: Question | undefined = due[k];
      if (!q && cards.length) q = cards[cardIdx++ % cards.length];
      if (q) out.push({ at, q });
    });
  }
  return out;
}

export function reminderText(q: Question) {
  if (q.kind === 'kart') return { title: `🧮 ${q.subject} · ${q.title || `Kart ${q.no}`}`, body: 'Hatırlıyor musun? Dokun, kontrol et.' };
  const topic = q.topic ? ` · ${q.topic}` : '';
  return { title: `${q.tag === 'onemli' ? '⭐' : '📘'} ${q.subject} · Soru ${q.no}${topic}`, body: 'Çözmek için dokun.' };
}

/** Formül widget'ında şu an gösterilecek kart: her `widgetIntervalMin` dakikada bir sıradaki karta geçer. */
export function widgetCard(all: Question[], s: Settings, now: number, offset: number): { card: Question | null; index: number; total: number } {
  const cards = cardsFor(all, s.widgetSubjects);
  if (!cards.length) return { card: null, index: 0, total: 0 };
  const step = Math.max(5, s.widgetIntervalMin) * 60000;
  const raw = Math.floor(now / step) + offset;
  const index = ((raw % cards.length) + cards.length) % cards.length;
  return { card: cards[index], index, total: cards.length };
}
