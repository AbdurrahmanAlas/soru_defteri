import AsyncStorage from '@react-native-async-storage/async-storage';
import { Box, Sched, initial, review, unlearn } from './leitner';

export type Tag = 'yanlis' | 'onemli';
/** soru: şıklı ya da şıksız soru · kart: bilgi kartı (yazıyla ön/arka yüz ve/veya fotoğraf; hatırladım / hatırlamadım ile tekrar) */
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
  thumb: string | null;     // widget için küçük kopya (yalnız kartlarda)
  no: number;               // öğrenciye görünen sıra numarası ("Soru 12")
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
    // Kart özelliğinden önce kaydedilen sorular "soru" sayılır
    cache = raw ? (JSON.parse(raw) as Question[]).map((q) => ({ ...q, kind: q.kind ?? 'soru', title: q.title ?? '', back: q.back ?? '', thumb: q.thumb ?? null })) : [];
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

export type NewQuestion = Pick<Question, 'kind' | 'title' | 'back' | 'thumb' | 'subject' | 'topic' | 'tag' | 'image' | 'answer' | 'solutionImage' | 'note'>;

export async function addQuestion(q: NewQuestion, today: number, id = newId()): Promise<Question> {
  const all = await loadQuestions();
  const s = initial(today);
  const item: Question = {
    ...q, id, no: all.reduce((m, x) => Math.max(m, x.no), 0) + 1, createdAt: Date.now(),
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

/** Ekranda görünen ad: "Soru 12" ya da kart başlığı. */
export const displayName = (q: Question) => (q.kind === 'kart' ? q.title || `Kart ${q.no}` : `Soru ${q.no}`);

/** Yazıyla kart mı (ön yüzü ve cevabı yazılı)? Böyle kartta önce ön yüz görünür, "Göster" ile cevap açılır. */
export const isTextCard = (q: Question) => q.kind === 'kart' && !!q.back;

/** Bugün (ya da verilen günde) tekrar zamanı gelmiş sorular: önce en çok geciken, sonra düşük kutu. */
export function dueOn(all: Question[], day: number, subjects?: string[]): Question[] {
  return all
    .filter((q) => !q.learned && q.due <= day && (!subjects?.length || subjects.includes(q.subject)))
    .sort((a, b) => a.due - b.due || a.box - b.box || a.no - b.no);
}
