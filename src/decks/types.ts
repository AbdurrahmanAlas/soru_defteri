import type { ExamId } from '../subjects';

/**
 * Hazır bilgi destesi. Kartlar [ön yüz, arka yüz] çiftidir.
 * Kurallar (scripts/logic_test.js denetler): kimlik benzersiz, ön yüz 80, arka yüz 160 karakteri geçmez,
 * aynı destede aynı ön yüz iki kez yok. Kart sırası değiştirilmez, yeni kart sona eklenir
 * (kartın kimliği "deste-sıra" olduğu için araya ekleme, öğrencinin ilerlemesini başka karta kaydırır).
 */
export type Deck = {
  id: string;
  subject: string;     // ders adı (subjects.ts'deki adlarla aynı)
  title: string;       // konu adı
  exams: ExamId[];     // hangi sınavlarda önerilir
  cards: [string, string][];
};
