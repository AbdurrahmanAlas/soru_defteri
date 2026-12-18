import type { Rect } from './images';
import type { Choice } from './questions';

/**
 * Sayfadan çoklu soru: her hücre bir soru. Hücre içindeki `split` çizgisinin üstü soru, altı çözümdür
 * (split = null ise çözüm yok). Tüm değerler sayfaya göre 0-1 arasıdır.
 */
export type Cell = Rect & { split: number | null; answer: Choice | null };

export const MIN_SIZE = 0.06;      // hücre en az sayfanın %6'sı
const MARGIN = 0.02;               // sayfa kenarından boşluk
const GAP = 0.02;                  // hücreler arası boşluk
export const DEFAULT_SPLIT = 0.4;  // hücrenin üst %40'ı soru, altı çözüm

export const PRESETS: { id: string; label: string; cols: number; rows: number }[] = [
  { id: '1x1', label: 'Tek soru', cols: 1, rows: 1 },
  { id: '1x2', label: '2 satır', cols: 1, rows: 2 },
  { id: '2x1', label: '2 sütun', cols: 2, rows: 1 },
  { id: '2x2', label: '2×2', cols: 2, rows: 2 },
  { id: '2x3', label: '2×3', cols: 2, rows: 3 },
];

/** Izgara: soldan sağa değil, test kitaplarındaki gibi önce sol sütun yukarıdan aşağı, sonra sağ sütun. */
export function gridCells(cols: number, rows: number, withSolution = true): Cell[] {
  const w = (1 - 2 * MARGIN - (cols - 1) * GAP) / cols;
  const h = (1 - 2 * MARGIN - (rows - 1) * GAP) / rows;
  const out: Cell[] = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      out.push({ x: MARGIN + c * (w + GAP), y: MARGIN + r * (h + GAP), w, h, split: withSolution ? DEFAULT_SPLIT : null, answer: null });
    }
  }
  return out;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Hücreyi sayfa içinde ve en küçük boyutun üstünde tutar. */
export function clampCell(c: Cell): Cell {
  const w = clamp(c.w, MIN_SIZE, 1);
  const h = clamp(c.h, MIN_SIZE, 1);
  return { ...c, w, h, x: clamp(c.x, 0, 1 - w), y: clamp(c.y, 0, 1 - h), split: c.split == null ? null : clamp(c.split, 0.1, 0.9) };
}

export type Edge = 'move' | 'left' | 'right' | 'top' | 'bottom' | 'split';

/** Bir tutamağın sürüklenmesi: başlangıç hücresi + sayfaya göre kayma (dx, dy 0-1 arası). */
export function dragCell(start: Cell, edge: Edge, dx: number, dy: number): Cell {
  const c = { ...start };
  const right = start.x + start.w, bottom = start.y + start.h;
  switch (edge) {
    case 'move': c.x = start.x + dx; c.y = start.y + dy; break;
    case 'left': c.x = clamp(start.x + dx, 0, right - MIN_SIZE); c.w = right - c.x; break;
    case 'right': c.w = clamp(start.w + dx, MIN_SIZE, 1 - start.x); break;
    case 'top': c.y = clamp(start.y + dy, 0, bottom - MIN_SIZE); c.h = bottom - c.y; break;
    case 'bottom': c.h = clamp(start.h + dy, MIN_SIZE, 1 - start.y); break;
    case 'split': if (start.split != null) c.split = start.split + dy / start.h; break;
  }
  return clampCell(c);
}

/** Hücrenin soru kısmı (çözüm yoksa tamamı). */
export function questionRect(c: Cell): Rect {
  return c.split == null ? { x: c.x, y: c.y, w: c.w, h: c.h } : { x: c.x, y: c.y, w: c.w, h: c.h * c.split };
}

/** Hücrenin çözüm kısmı; çözüm yoksa null. */
export function solutionRect(c: Cell): Rect | null {
  return c.split == null ? null : { x: c.x, y: c.y + c.h * c.split, w: c.w, h: c.h * (1 - c.split) };
}
