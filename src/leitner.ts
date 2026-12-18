/**
 * Beş kutulu Leitner tekrarı.
 *  - Yeni eklenen soru 1. kutuya girer, ertesi gün sorulur.
 *  - Doğru cevap soruyu bir üst kutuya taşır; bekleme süresi o kutunun süresidir.
 *  - Yanlış cevap soruyu 1. kutuya döndürür (ertesi gün tekrar).
 *  - 5. kutudayken bir kez daha doğru cevaplanan soru "öğrenildi" sayılır ve arşive gider.
 */
export const INTERVALS = [1, 3, 7, 14, 30] as const; // kutu 1..5 için gün
export type Box = 1 | 2 | 3 | 4 | 5;

export type Sched = { box: Box; due: number; learned: boolean };

export function initial(today: number): Sched {
  return { box: 1, due: today + INTERVALS[0], learned: false };
}

export function review(s: Sched, ok: boolean, today: number): Sched {
  if (!ok) return { box: 1, due: today + INTERVALS[0], learned: false };
  if (s.box === 5) return { box: 5, due: today + INTERVALS[4], learned: true };
  const box = (s.box + 1) as Box;
  return { box, due: today + INTERVALS[box - 1], learned: false };
}

/** Arşivden geri alınan soru 3. kutudan, ertesi gün devam eder. */
export function unlearn(today: number): Sched {
  return { box: 3, due: today + 1, learned: false };
}
