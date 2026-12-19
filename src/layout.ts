import type { Pixels } from './png';
import type { Cell } from './pageGrid';

/**
 * Sayfadaki soruları kendiliğinden bulur (internetsiz, yapay zekâsız; sayfa düzenine bakarak).
 *  1. Kâğıdı bulur: ekran görüntüsündeki tarayıcı çubukları, masa vb. dışarıda kalır.
 *  2. İki sütunlu test sayfasında ortadaki boşluğu (sütun arasını) bulur.
 *  3. Her sütunda satırları çıkarır; sorular arasındaki büyük boşluklardan soruları ayırır.
 *     Sayfa başlığı gibi iki sütunu birden kesen satırlar atılır.
 *  4. Her soruda basılı (siyah/gri) yazının bittiği yerden sonrasını, renkli el yazısı varsa "çözüm" sayar.
 * Çıktı: sayfaya göre 0-1 arası çerçeveler (önce sol sütun yukarıdan aşağı, sonra sağ).
 */

type Box = { x0: number; y0: number; x1: number; y1: number }; // piksel, x1/y1 dahil değil

const enum K { Paper = 1, Printed = 2, Color = 4 }

/**
 * Pikselleri sınıflar. Eşikler kâğıdın parlaklığına göre ayarlanır (gölgeli fotoğrafta kâğıt gri olabilir).
 * Kâğıt: kâğıt parlaklığına yakın, renksiz. Basılı: belirgin koyu, renksiz. Renkli: renk farkı belirgin (kalem, fosforlu).
 */
function classify(img: Pixels): Uint8Array {
  const { width, height, data } = img;
  const n = width * height;
  const lum = new Uint8Array(n), sat = new Uint8Array(n), chroma = new Uint8Array(n);
  const hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    lum[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    chroma[i] = mx - mn;
    sat[i] = mx === 0 ? 0 : Math.round(((mx - mn) / mx) * 255);
    if (sat[i] < 50) hist[lum[i]]++;
  }
  // Kâğıt parlaklığı: renksiz piksellerin üst %20'si
  let total = 0; for (let v = 0; v < 256; v++) total += hist[v];
  let acc = 0, paper = 230;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= total * 0.2) { paper = v; break; } }
  paper = Math.max(120, paper);
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let k = 0;
    // Renk ayrımı "renk farkı" (en büyük - en küçük kanal) ile: soluk pembe kalem bile griden ayrılır
    if (lum[i] > paper - 35 && chroma[i] < 30) k |= K.Paper;
    if (lum[i] < paper - 60 && chroma[i] <= 14) k |= K.Printed;
    if (chroma[i] > 25 && lum[i] < paper - 12 && lum[i] > 40) k |= K.Color;
    out[i] = k;
  }
  // Renkli kalem çizgisinin koyu ortası griye kaçabilir: yanında renkli piksel olan "basılı" piksel kaleme aittir
  const fixed = out.slice();
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (!(out[i] & K.Printed)) continue;
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (out[i + dy * width + dx] & K.Color) c++;
      if (c >= 2) fixed[i] = (out[i] & ~K.Printed) | K.Color;
    }
  }
  return fixed;
}

/** En uzun "doğru" dizisi (küçük kopuklukları `gap` kadar tolere eder). */
function longestRun(flags: boolean[], gap: number): [number, number] | null {
  let best: [number, number] | null = null, start = -1, lastOn = -1;
  for (let i = 0; i <= flags.length; i++) {
    const on = i < flags.length && flags[i];
    if (on) { if (start < 0) start = i; lastOn = i; }
    else if (start >= 0 && (i - lastOn > gap || i === flags.length)) {
      if (!best || lastOn - start > best[1] - best[0]) best = [start, lastOn + 1];
      start = -1;
    }
  }
  return best;
}

/** Kâğıt bölgesi: açık renkli piksellerin çoğunlukta olduğu en büyük satır ve sütun aralığı. */
function findPaper(k: Uint8Array, w: number, h: number): Box {
  const rows: boolean[] = [];
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) if (k[y * w + x] & K.Paper) n++;
    rows.push(n > w * 0.45);
  }
  const ry = longestRun(rows, Math.round(h * 0.03)) ?? [0, h];
  const cols: boolean[] = [];
  for (let x = 0; x < w; x++) {
    let n = 0;
    for (let y = ry[0]; y < ry[1]; y++) if (k[y * w + x] & K.Paper) n++;
    cols.push(n > (ry[1] - ry[0]) * 0.45);
  }
  const rx = longestRun(cols, Math.round(w * 0.03)) ?? [0, w];
  return { x0: rx[0], y0: ry[0], x1: rx[1], y1: ry[1] };
}

function median(a: number[]) { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; }

/** Sütun arası: sayfanın ortasında mürekkebin neredeyse hiç olmadığı dikey şerit (ince ayırma çizgisi yok sayılır). */
function findGutter(k: Uint8Array, w: number, page: Box): [number, number] | null {
  const pw = page.x1 - page.x0;
  // Sayfa boyunca uzanan satırlar (başlık çubuğu, alt çizgi) sütun arasını kapatır: sayıma katılmaz
  const wide: boolean[] = [];
  for (let y = page.y0; y < page.y1; y++) {
    let n = 0;
    for (let x = page.x0; x < page.x1; x++) if (k[y * w + x] & (K.Printed | K.Color)) n++;
    wide.push(n > pw * 0.35);
  }
  const counts: number[] = [];
  for (let x = page.x0; x < page.x1; x++) {
    let n = 0;
    for (let y = page.y0; y < page.y1; y++) if (!wide[y - page.y0] && k[y * w + x] & (K.Printed | K.Color)) n++;
    counts.push(n);
  }
  const win = Math.max(3, Math.round(pw * 0.02)) | 1;
  const sm = counts.map((_, i) => median(counts.slice(Math.max(0, i - (win >> 1)), i + (win >> 1) + 1)));
  const mean = sm.reduce((a, b) => a + b, 0) / Math.max(1, sm.length);
  const lo = Math.round(pw * 0.3), hi = Math.round(pw * 0.7);
  const lim = mean * 0.2;
  // Boş şeritler; aralarındaki dar adacıklar (dikey yayınevi yazısı, logo) birleştirilir
  const runs: [number, number][] = [];
  for (let i = lo; i < hi; i++) {
    if (sm[i] > lim) continue;
    const last = runs[runs.length - 1];
    if (last && i - last[1] <= Math.round(pw * 0.06)) last[1] = i;
    else runs.push([i, i]);
  }
  // En geniş şerit; eşitse ortaya yakın olan
  const mid = pw / 2;
  runs.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]) || Math.abs((a[0] + a[1]) / 2 - mid) - Math.abs((b[0] + b[1]) / 2 - mid));
  const best = runs[0];
  if (!best || best[1] - best[0] < pw * 0.025) return null;
  return [page.x0 + best[0], page.x0 + best[1] + 1];
}

type Line = { y0: number; y1: number; printed: number; color: number; xMin: number; xMax: number; crossing: boolean; rowPrinted: number[]; rowColor: number[] };

/** Bir sütundaki yazı satırları. */
function linesIn(k: Uint8Array, w: number, col: Box, gutter: [number, number] | null, page: Box): Line[] {
  const ph = page.y1 - page.y0, pw = page.x1 - page.x0;
  const skip = Math.max(1, Math.round(pw * 0.012)); // kenar gürültüsü
  const merge = Math.max(1, Math.round(ph * 0.003));
  const out: Line[] = [];
  let cur: Line | null = null, blank = 0;
  for (let y = col.y0; y < col.y1; y++) {
    let printed = 0, color = 0, xMin = Infinity, xMax = -1;
    for (let x = col.x0 + skip; x < col.x1 - skip; x++) {
      const v = k[y * w + x];
      if (v & K.Printed) printed++;
      if (v & K.Color) color++;
      if (v & (K.Printed | K.Color)) { if (x < xMin) xMin = x; if (x > xMax) xMax = x; }
    }
    // İki sütunu birden kesen satır (başlık çubuğu, alt çizgi): sütun arası şeridinde de mürekkep var
    let crossing = false;
    if (gutter != null) {
      let n = 0;
      for (let x = gutter[0]; x < gutter[1]; x++) if (k[y * w + x] & (K.Printed | K.Color)) n++;
      crossing = n > (gutter[1] - gutter[0]) * 0.6;
    }
    const ink = printed + color >= 2;
    if (ink) {
      if (cur && blank <= merge) {
        for (let yy = cur.y1; yy < y; yy++) { cur.rowPrinted.push(0); cur.rowColor.push(0); }
        cur.rowPrinted.push(printed); cur.rowColor.push(color);
        cur.y1 = y + 1; cur.printed += printed; cur.color += color; cur.crossing = cur.crossing || crossing;
        cur.xMin = Math.min(cur.xMin, xMin); cur.xMax = Math.max(cur.xMax, xMax);
      } else {
        cur = { y0: y, y1: y + 1, printed, color, xMin, xMax, crossing, rowPrinted: [printed], rowColor: [color] };
        out.push(cur);
      }
      blank = 0;
    } else blank++;
  }
  return out;
}

type Block = { lines: Line[] };

/** Basılı yazı satırı mı (soru metni, şıklar)? Şıktaki renkli çarpı işareti satırı bozmaz; el yazısı satırı sayılmaz. */
const isPrinted = (l: Line) => l.printed >= 6 && l.printed >= l.color * 0.25;

/** Satırları sorulara gruplar: büyük boşluklar soru sınırıdır. */
function groupQuestions(lines: Line[], ph: number): Block[] {
  const ls = lines.filter((l) => !l.crossing && l.y1 - l.y0 >= 2);
  if (!ls.length) return [];
  const gaps = ls.slice(1).map((l, i) => l.y0 - ls[i].y1);
  const thr = Math.max(ph * 0.04, median(gaps) * 2.5);
  const blocks: Block[] = [{ lines: [ls[0]] }];
  ls.slice(1).forEach((l, i) => {
    if (gaps[i] > thr) blocks.push({ lines: [l] });
    else blocks[blocks.length - 1].lines.push(l);
  });
  // Soru basılı yazıyla başlar: bloğun başındaki el yazısı satırları bir önceki sorunun çözümüdür
  // (ilk bloktaysa test etiketi gibi süs sayılıp atılır)
  const merged: Block[] = [];
  for (const b of blocks) {
    const lines = [...b.lines];
    while (lines.length && !isPrinted(lines[0])) {
      const l = lines.shift()!;
      if (merged.length) merged[merged.length - 1].lines.push(l);
    }
    if (lines.length) merged.push({ lines });
  }
  // Çok küçük, tek başına kalan bloklar (sayfa altı yazısı, test etiketi) soru değildir
  return merged.filter((b) => {
    const h = b.lines[b.lines.length - 1].y1 - b.lines[0].y0;
    const printed = b.lines.reduce((n, l) => n + l.printed, 0);
    return h >= ph * 0.035 && printed >= 8;
  });
}

export function detectQuestions(img: Pixels): Cell[] {
  const { width: w, height: h } = img;
  const k = classify(img);
  const page = findPaper(k, w, h);
  const pw = page.x1 - page.x0, ph = page.y1 - page.y0;
  if (pw < w * 0.2 || ph < h * 0.15) return [];
  const gutter = findGutter(k, w, page);
  // Sütun arası şerit (içindeki ayırma çizgisi, yayınevi yazısı, logo) iki sütuna da girmez
  const cols: Box[] = gutter == null ? [page] : [
    { ...page, x1: gutter[0] }, { ...page, x0: gutter[1] },
  ];
  const pad = Math.round(Math.min(pw, ph) * 0.012);
  const cells: Cell[] = [];
  for (const col of cols) {
    for (const b of groupQuestions(linesIn(k, w, col, gutter, page), ph)) {
      const top = b.lines[0].y0, bottom = b.lines[b.lines.length - 1].y1;
      let cx0 = Math.min(...b.lines.map((l) => l.xMin)), cx1 = Math.max(...b.lines.map((l) => l.xMax)) + 1;
      // Sütun sınırı yazının içine düştüyse (soru numarası, son şık) yazı bitene kadar genişlet
      if (gutter) {
        const ext = (from: number, step: 1 | -1, stop: number) => {
          let last = from, empty = 0;
          for (let x = from; step < 0 ? x >= stop : x < stop; x += step) {
            let ink = false;
            for (let y = top; y < bottom && !ink; y++) if (k[y * w + x] & K.Printed) ink = true;
            if (ink) { last = x; empty = 0; } else if (++empty > Math.round(pw * 0.017)) break;
          }
          return last;
        };
        if (col.x0 === gutter[1] && cx0 - col.x0 < pad * 2) cx0 = Math.min(cx0, ext(col.x0 - 1, -1, gutter[0]));
        if (col.x1 === gutter[0] && col.x1 - cx1 < pad * 2) cx1 = Math.max(cx1, ext(col.x1, 1, gutter[1]) + 1);
      }
      const x0 = Math.max(page.x0, cx0 - pad);
      const x1 = Math.min(page.x1, cx1 + pad);
      const y0 = Math.max(page.y0, top - pad), y1 = Math.min(page.y1, bottom + pad);
      // Basılı yazının bittiği yer; altında renkli yazı varsa orası çözüm.
      // Şıklar ile el yazısı aynı satıra karışmış olabilir: satır içinde sıra sıra bakılır.
      // Basılı satır sırası: yeterince koyu-gri piksel, renkliden fazla değil, ve üst üste en az iki sıra
      const dense = Math.max(8, Math.round(pw * 0.018));
      let lastDense = -1;
      for (const l of b.lines) {
        if (!isPrinted(l) && l.printed < 6) continue;
        const ok = l.rowPrinted.map((n, i) => n >= dense && n >= l.rowColor[i] * 0.4);
        ok.forEach((v, i) => { if (v && i > 0 && ok[i - 1]) lastDense = l.y0 + i; });
      }
      let split: number | null = null;
      if (lastDense >= 0) {
        let colorBelow = 0, firstColor = -1;
        for (const l of b.lines) l.rowColor.forEach((n, i) => {
          const y = l.y0 + i;
          if (y > lastDense && n > 0) { colorBelow += n; if (firstColor < 0 && n >= 2) firstColor = y; }
        });
        if (colorBelow >= Math.max(20, pw * 0.05) && firstColor > 0) {
          // Çizgi, son basılı satırın harf altlarından biraz aşağıda (şıklar soru tarafında kalsın)
          const rowP = new Map<number, number>();
          for (const l of b.lines) l.rowPrinted.forEach((n, i) => rowP.set(l.y0 + i, n));
          let cut = lastDense + 1;
          const lim = lastDense + Math.round(ph * 0.025);
          while (cut < lim && (rowP.get(cut) ?? 0) >= 2) cut++;
          cut += Math.round(ph * 0.007);
          split = (cut - y0) / (y1 - y0);
          if (split < 0.1 || split > 0.92) split = null;
        }
      }
      cells.push({ x: x0 / w, y: y0 / h, w: (x1 - x0) / w, h: (y1 - y0) / h, split, answer: null });
    }
  }
  return cells;
}

/** Testler için iç adımlar. */
export const __internals = { classify, findPaper, findGutter, linesIn, groupQuestions };
