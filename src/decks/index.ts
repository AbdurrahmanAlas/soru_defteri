import type { ExamId } from '../subjects';
import type { Deck } from './types';
import { TARIH } from './tarih';
import { COGRAFYA } from './cografya';
import { VATANDASLIK } from './vatandaslik';
import { MATEMATIK } from './matematik';
import { TARIH2 } from './tarih2';
import { COGRAFYA2 } from './cografya2';
import { TURKCE } from './turkce';
import { EDEBIYAT } from './edebiyat';
import { FELSEFE } from './felsefe';
import { DIN } from './din';

/** Uygulamadaki tüm hazır desteler. Kaynaklar: docs/kart-kaynaklari.md */
export const DECKS: Deck[] = [...TARIH, ...TARIH2, ...COGRAFYA, ...COGRAFYA2, ...VATANDASLIK, ...MATEMATIK, ...TURKCE, ...EDEBIYAT, ...FELSEFE, ...DIN];

/** Sınava göre önerilen desteler; o sınav için deste yoksa (Üniversite, Diğer) hepsi. */
export function decksFor(exam: ExamId): Deck[] {
  const list = DECKS.filter((d) => d.exams.includes(exam));
  return list.length ? list : DECKS;
}

export const totalCards = (ds: Deck[]) => ds.reduce((n, d) => n + d.cards.length, 0);
