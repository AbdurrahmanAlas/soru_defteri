export const C = {
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.62)',
  card: 'rgba(14,20,38,0.92)',
  cardBorder: 'rgba(255,255,255,0.14)',
  chip: 'rgba(255,255,255,0.12)',
  success: '#34D399',
  warn: '#FBBF24',
  danger: '#F87171',
};

export type ThemeId = 'ocean' | 'purple' | 'forest' | 'sunset' | 'rose' | 'gold';

export type Theme = {
  id: ThemeId;
  name: string;
  g1: string;   // canlı gradyan başlangıcı
  g2: string;   // canlı gradyan sonu
  bg1: string;  // koyu arka plan üst
  bg2: string;  // koyu arka plan alt
  accent: string;
};

export const THEMES: Theme[] = [
  { id: 'ocean', name: 'Okyanus', g1: '#1FA2FF', g2: '#12D8FA', bg1: '#0A2340', bg2: '#050E1E', accent: '#3B82F6' },
  { id: 'purple', name: 'Mor', g1: '#8E2DE2', g2: '#4A00E0', bg1: '#241046', bg2: '#0C0720', accent: '#A855F7' },
  { id: 'forest', name: 'Orman', g1: '#11998E', g2: '#38EF7D', bg1: '#08291F', bg2: '#04120D', accent: '#34D399' },
  { id: 'sunset', name: 'Gün batımı', g1: '#FF5F6D', g2: '#FFC371', bg1: '#2E1020', bg2: '#140A1C', accent: '#FF7A59' },
  { id: 'rose', name: 'Gül', g1: '#EE0979', g2: '#FF6A00', bg1: '#35091F', bg2: '#16060E', accent: '#F43F5E' },
  { id: 'gold', name: 'Altın', g1: '#F7971E', g2: '#FFD200', bg1: '#33220A', bg2: '#150E05', accent: '#FFB020' },
];

export function themeOf(id?: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** Etiket renkleri: yanlış kırmızımsı, önemli sarı. */
export const TAG_COLOR = { yanlis: '#F87171', onemli: '#FBBF24' } as const;
