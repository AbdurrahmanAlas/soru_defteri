import type { ExamId } from '../subjects';
import type { Deck } from './types';
import { TARIH } from './tarih';
import { COGRAFYA } from './cografya';
import { VATANDASLIK } from './vatandaslik';
import { MATEMATIK } from './matematik';

/** Uygulamadaki tüm hazır desteler. Kaynaklar: docs/kart-kaynaklari.md */
export const DECKS: Deck[] = [...TARIH, ...COGRAFYA, ...VATANDASLIK, ...MATEMATIK];

/** Sınava göre önerilen desteler; o sınav için deste yoksa (Üniversite, Diğer) hepsi. */
export function decksFor(exam: ExamId): Deck[] {
  const list = DECKS.filter((d) => d.exams.includes(exam));
  return list.length ? list : DECKS;
}

export const totalCards = (ds: Deck[]) => ds.reduce((n, d) => n + d.cards.length, 0);
