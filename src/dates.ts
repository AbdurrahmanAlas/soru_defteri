/**
 * Tekrar zamanlaması takvim günüyle yapılır (saat önemli değil).
 * Gün numarası: yerel saatle 1970'ten bu yana geçen gün sayısı.
 */
const DAY = 86400000;

export function dayOf(t: number | Date = Date.now()): number {
  const d = typeof t === 'number' ? new Date(t) : t;
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY);
}

/** Gün numarasının yerel gece yarısı (Date). */
export function startOfDay(day: number): Date {
  const approx = new Date(day * DAY);
  // Yerel gece yarısı: UTC gününü yerel tarih bileşenleriyle yeniden kur
  return new Date(approx.getUTCFullYear(), approx.getUTCMonth(), approx.getUTCDate(), 0, 0, 0, 0);
}

/** "GG.AA.YYYY" metnini gün numarasına çevirir; geçersizse null. */
export function parseTrDate(s: string): number | null {
  const m = s.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dayOf(dt);
}

export function formatTrDate(day: number): string {
  const d = startOfDay(day);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}
