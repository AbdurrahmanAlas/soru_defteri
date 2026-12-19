import AsyncStorage from '@react-native-async-storage/async-storage';
import { Box, Sched, initial, review, unlearn } from './leitner';

export type Tag = 'yanlis' | 'onemli';
/** Uygulamada yalnız bilgi kartı var (yazıyla ön/arka yüz ve/veya fotoğraf; hatırladım / hatırlamadım ile tekrar). 'soru' eski sürümlerden kalma değerdir. */
export type Kind = 'soru' | 'kart';
export type Choice = 'A' | 'B' | 'C' | 'D' | 'E';
export const CHOICES: Choice[] = ['A', 'B', 'C', 'D', 'E'];
export const TAG_LABEL: Record<Tag, string> = { yanlis: 'Yanlış', onemli: 'Önemli' };

export type Attempt = { day: number; ok: boolean };

export type Question = {
  id: string;
  kind: Kind;
  title: string;            // kartın ön yüzü (ör. "Malazgirt Savaşı" ya da "Türev kuralları"); soruda ''
  back: string;             // kartın arka yüzü, yani cevabı (ör. "1071 – Alparslan"); yoksa ''
  thumb: string | null;     // widget için küçük kopya
  deck: string | null;      // hazır desteden geldiyse destenin kimliği (src/decks); öğrencinin kendi eklediğinde null
  no: number;               // sıra numarası
  createdAt: number;
  subject: string;
  topic: string;            // isteğe bağlı konu etiketi ('' olabilir)
  tag: Tag;
  image: string;            // fotoğrafın dosya adı (images.ts); yazıyla kartta ''
  answer: Choice | null;    // doğru şık; yoksa öğrenci "bildim / bilemedim" ile kendini değerlendirir
  solutionImage: string | null;
  note: string;
  box: Box;
  due: number;              // sıradaki tekrar günü (dates.ts gün numarası)
  learned: boolean;         // öğrenildi → arşivde, tekrara gelmez
  history: Attempt[];       // son 30 deneme
};

const KEY = 'questions.v1';
let cache: Question[] | null = null;
const listeners = new Set<() => void>();

export async function loadQuestions(): Promise<Question[]> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    // Uygulama yalnız bilgi kartı içerir: eski sürümlerde kaydedilmiş fotoğraflı sorular listeye alınmaz
    cache = raw ? (JSON.parse(raw) as Question[]).filter((q) => q.kind === 'kart').map((q) => ({ ...q, title: q.title ?? '', back: q.back ?? '', thumb: q.thumb ?? null, deck: q.deck ?? null })) : [];
  } catch {
    cache = [];
  }
  return cache!;
}

/** Widget gibi ayrı çalışan kodlar için: önbelleği atlayıp diskten okur. */
export async function reloadQuestions(): Promise<Question[]> {
  cache = null;
  return loadQuestions();
}

async function persist(next: Question[]) {
  cache = next;
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((f) => f());
}

export function subscribeQuestions(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

export type NewQuestion = Partial<Pick<Question, 'deck'>> & Pick<Question, 'kind' | 'title' | 'back' | 'thumb' | 'subject' | 'topic' | 'tag' | 'image' | 'answer' | 'solutionImage' | 'note'>;

export async function addQuestion(q: NewQuestion, today: number, id = newId()): Promise<Question> {
  const all = await loadQuestions();
  const s = initial(today);
  const item: Question = {
    deck: null, ...q, id, no: all.reduce((m, x) => Math.max(m, x.no), 0) + 1, createdAt: Date.now(),
    box: s.box, due: s.due, learned: s.learned, history: [],
  };
  await persist([...all, item]);
  return item;
}

export async function updateQuestion(id: string, patch: Partial<Question>) {
  const all = await loadQuestions();
  await persist(all.map((q) => (q.id === id ? { ...q, ...patch } : q)));
}

export async function deleteQuestion(id: string): Promise<Question | undefined> {
  const all = await loadQuestions();
  const gone = all.find((q) => q.id === id);
  await persist(all.filter((q) => q.id !== id));
  return gone;
}

/** Tekrar sonucu kaydedilir; Leitner kutusu ve sıradaki gün güncellenir. */
export async function recordAnswer(id: string, ok: boolean, today: number): Promise<Question | undefined> {
  const all = await loadQuestions();
  const q = all.find((x) => x.id === id);
  if (!q) return;
  const s: Sched = review({ box: q.box, due: q.due, learned: q.learned }, ok, today);
  const next: Question = { ...q, ...s, history: [...q.history, { day: today, ok }].slice(-30) };
  await persist(all.map((x) => (x.id === id ? next : x)));
  return next;
}

export async function restoreLearned(id: string, today: number) {
  await updateQuestion(id, unlearn(today));
}

/** Ekranda görünen ad: kartın ön yüzü. */
export const displayName = (q: Question) => q.title || `Kart ${q.no}`;

/** Yazıyla kart mı (ön yüzü ve cevabı yazılı)? Böyle kartta önce ön yüz görünür, "Göster" ile cevap açılır. */
export const isTextCard = (q: Question) => q.kind === 'kart' && !!q.back;

/** Bugün (ya da verilen günde) tekrar zamanı gelmiş sorular: önce en çok geciken, sonra düşük kutu. */
export function dueOn(all: Question[], day: number, subjects?: string[]): Question[] {
  return all
    .filter((q) => !q.learned && q.due <= day && (!subjects?.length || subjects.includes(q.subject)))
    .sort((a, b) => a.due - b.due || a.box - b.box || a.no - b.no);
}

// ── Hazır desteler ──────────────────────────────────────────────────────────
/** Hazır deste kartı: ön yüz, arka yüz. */
export type DeckLike = { id: string; subject: string; title: string; cards: [string, string][] };

/** Yeni eklenen hazır kartlar bir anda gelmesin: ilk grup hemen (bugün), sonra her gün bu kadar yeni kart tekrara girer. */
export const NEW_PER_DAY = 15;

/** Öğrencinin kendi eklediği kartlar (ücretsiz sınıra yalnız bunlar sayılır). */
export const ownCount = (all: Question[]) => all.filter((q) => !q.deck).length;

/**
 * Hazır desteleri ekler. Zaten eklenmiş kartlar atlanır (kimlik: deste-sıra).
 * Kartlar günde NEW_PER_DAY kadar yayılır; önce bekleyen hazır kartların arkasına eklenir.
 */
export async function addDecks(decks: DeckLike[], today: number): Promise<number> {
  const all = await loadQuestions();
  const have = new Set(all.map((q) => q.id));
  let no = all.reduce((m, x) => Math.max(m, x.no), 0);
  // Henüz hiç görülmemiş hazır kartların en geç günü: yeni kartlar onların arkasından gelir
  const pending = all.filter((q) => q.deck && !q.history.length);
  let k = pending.length;
  const added: Question[] = [];
  for (const d of decks) {
    d.cards.forEach(([front, back], i) => {
      const id = `${d.id}-${i}`;
      if (have.has(id)) return;
      const due = today + Math.floor(k / NEW_PER_DAY);
      k++;
      added.push({
        id, kind: 'kart', title: front, back, thumb: null, deck: d.id, no: ++no, createdAt: Date.now(),
        subject: d.subject, topic: d.title, tag: 'onemli', image: '', answer: null, solutionImage: null, note: '',
        box: 1, due, learned: false, history: [],
      });
    });
  }
  if (added.length) await persist([...all, ...added]);
  return added.length;
}

/** Destenin kartlarını kaldırır (öğrencinin kendi eklediklerine dokunmaz). */
export async function removeDeck(deckId: string): Promise<number> {
  const all = await loadQuestions();
  const next = all.filter((q) => q.deck !== deckId);
  if (next.length !== all.length) await persist(next);
  return all.length - next.length;
}
