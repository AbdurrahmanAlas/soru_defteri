import { Settings } from '../storage';
import { Theme } from '../theme';
import { Question } from '../questions';

export type Tab = 'today' | 'add' | 'notebook' | 'settings';

export type ScreenProps = {
  st: Settings;
  t: Theme;
  update: (patch: Partial<Settings>) => Promise<void>;
  pro: boolean;
  questions: Question[];
  bonus: number;
  today: number;
  goTo: (tab: Tab) => void;
  /** Tekrar ekranını verilen kartlarla açar. */
  openReview: (ids: string[]) => void;
  /** Kart ayrıntısını açar (Defterim'den). */
  openDetail: (id: string) => void;
};
