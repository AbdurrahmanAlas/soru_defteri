import { Question } from './questions';

export type SubjectStat = {
  subject: string;
  total: number;      // ders için kayıtlı soru + kart
  yanlis: number;
  onemli: number;
  cards: number;
  learned: number;
  attempts: number;
  wrongRate: number;  // 0-1, tekrarlarda yanlış oranı (deneme yoksa 0)
};

/** Ders ders istatistik; en çok soru olan ders başta. */
export function subjectStats(all: Question[]): SubjectStat[] {
  const map = new Map<string, SubjectStat>();
  for (const q of all) {
    const s = map.get(q.subject) ?? { subject: q.subject, total: 0, yanlis: 0, onemli: 0, cards: 0, learned: 0, attempts: 0, wrongRate: 0 };
    s.total++;
    if (q.kind === 'kart') s.cards++;
    else if (q.tag === 'yanlis') s.yanlis++;
    else s.onemli++;
    if (q.learned) s.learned++;
    const wrong = q.history.filter((h) => !h.ok).length;
    s.wrongRate = (s.wrongRate * s.attempts + wrong) / Math.max(1, s.attempts + q.history.length);
    s.attempts += q.history.length;
    map.set(q.subject, s);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.subject.localeCompare(b.subject, 'tr'));
}

/** Tekrarlarda en çok yanlış yapılan ders (en az 3 deneme). */
export function weakest(stats: SubjectStat[]): SubjectStat | null {
  return stats.filter((s) => s.attempts >= 3).sort((a, b) => b.wrongRate - a.wrongRate)[0] ?? null;
}
