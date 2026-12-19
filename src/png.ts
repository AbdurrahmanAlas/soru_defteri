import { inflate } from 'pako';

/** Çözülmüş resim: her piksel 4 bayt (R, G, B, A). */
export type Pixels = { width: number; height: number; data: Uint8Array };

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = (() => { const t = new Uint8Array(256); for (let i = 0; i < 64; i++) t[B64.charCodeAt(i)] = i; return t; })();

/** Base64 metni baytlara çevirir (atob'a güvenmeden). */
export function base64ToBytes(b64: string): Uint8Array {
  const s = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((s.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = LOOKUP[s.charCodeAt(i)], b = LOOKUP[s.charCodeAt(i + 1)];
    const c = LOOKUP[s.charCodeAt(i + 2)], d = LOOKUP[s.charCodeAt(i + 3)];
    out[o++] = (a << 2) | (b >> 4);
    if (i + 2 < s.length) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (i + 3 < s.length) out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}

/**
 * Küçük PNG çözücü: 8 bit, taramasız (interlace yok), gri / RGB / gri+alfa / RGBA.
 * Sayfa çözümlemesi için küçültülmüş resimlerde kullanılır.
 */
export function decodePNG(bytes: Uint8Array): Pixels {
  const u32 = (i: number) => ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
  let p = 8, width = 0, height = 0, depth = 0, ctype = 0, interlace = 0;
  const idat: Uint8Array[] = [];
  while (p < bytes.length) {
    const len = u32(p);
    const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
    const body = bytes.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') {
      width = u32(p + 8); height = u32(p + 12); depth = body[8]; ctype = body[9]; interlace = body[12];
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || interlace !== 0) throw new Error('desteklenmeyen PNG');
  const channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Record<number, number>)[ctype];
  if (!channels) throw new Error('desteklenmeyen PNG renk türü');
  const total = idat.reduce((n, c) => n + c.length, 0);
  const joined = new Uint8Array(total);
  let o = 0;
  for (const c of idat) { joined.set(c, o); o += c.length; }
  const raw = inflate(joined);
  const stride = width * channels;
  const cur = new Uint8Array(stride), prev = new Uint8Array(stride);
  const out = new Uint8Array(width * height * 4);
  let r = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[r++];
    for (let x = 0; x < stride; x++) {
      const v = raw[r++];
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let pr = 0;
      switch (filter) {
        case 0: pr = 0; break;
        case 1: pr = a; break;
        case 2: pr = b; break;
        case 3: pr = (a + b) >> 1; break;
        case 4: { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; break; }
      }
      cur[x] = (v + pr) & 255;
    }
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4, s = x * channels;
      if (channels === 1) { out[i] = out[i + 1] = out[i + 2] = cur[s]; out[i + 3] = 255; }
      else if (channels === 2) { out[i] = out[i + 1] = out[i + 2] = cur[s]; out[i + 3] = cur[s + 1]; }
      else { out[i] = cur[s]; out[i + 1] = cur[s + 1]; out[i + 2] = cur[s + 2]; out[i + 3] = channels === 4 ? cur[s + 3] : 255; }
    }
    prev.set(cur);
  }
  return { width, height, data: out };
}
