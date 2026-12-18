export type ExamId = 'YKS' | 'LGS' | 'KPSS' | 'ALES' | 'UNI' | 'OTHER';

export const EXAMS: { id: ExamId; label: string }[] = [
  { id: 'YKS', label: 'YKS (TYT/AYT)' },
  { id: 'LGS', label: 'LGS' },
  { id: 'KPSS', label: 'KPSS' },
  { id: 'ALES', label: 'ALES' },
  { id: 'UNI', label: 'Üniversite' },
  { id: 'OTHER', label: 'Diğer' },
];

/** Sınav seçilince gelen hazır ders listesi. Öğrenci istediği dersi ekleyip çıkarabilir. */
export const DEFAULT_SUBJECTS: Record<ExamId, string[]> = {
  YKS: ['Matematik', 'Geometri', 'Türkçe', 'Edebiyat', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe'],
  LGS: ['Matematik', 'Türkçe', 'Fen Bilimleri', 'İnkılap Tarihi', 'Din Kültürü', 'İngilizce'],
  KPSS: ['Türkçe', 'Matematik', 'Tarih', 'Coğrafya', 'Vatandaşlık', 'Eğitim Bilimleri'],
  ALES: ['Sayısal', 'Sözel'],
  UNI: ['Matematik', 'Fizik', 'Kimya', 'Genel'],
  OTHER: ['Matematik', 'Türkçe', 'Fen', 'Sosyal'],
};

export const examLabel = (id: ExamId) => EXAMS.find((e) => e.id === id)?.label ?? id;

const EMOJI: Record<string, string> = {
  Matematik: '📐', Geometri: '📏', Türkçe: '📖', Edebiyat: '✒️', Fizik: '⚛️', Kimya: '🧪', Biyoloji: '🧬',
  Tarih: '🏛️', 'İnkılap Tarihi': '🏛️', Coğrafya: '🌍', Felsefe: '💭', 'Fen Bilimleri': '🔬', Fen: '🔬',
  'Din Kültürü': '📿', İngilizce: '🇬🇧', Vatandaşlık: '⚖️', 'Eğitim Bilimleri': '🎓', Sayısal: '🔢', Sözel: '💬',
  Sosyal: '🗺️', Genel: '📘',
};
export const subjectEmoji = (s: string) => EMOJI[s] ?? '📘';
