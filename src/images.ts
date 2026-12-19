import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// Fotoğraflar yalnızca telefonda, uygulamanın kendi klasöründe saklanır. Sunucuya gönderilmez.
const DIR_NAME = 'sorular';
const LONG_EDGE = 1280;   // uzun kenar en fazla bu kadar piksel
const QUALITY = 0.7;      // JPEG sıkıştırma (soru başına yaklaşık 150-300 KB)

function dir(): Directory {
  const d = new Directory(Paths.document, DIR_NAME);
  if (!d.exists) d.create({ idempotent: true, intermediates: true });
  return d;
}

export function imageUri(name: string): string {
  return new File(dir(), name).uri;
}

export type PickSource = 'camera' | 'library';

/**
 * Kameradan ya da galeriden fotoğraf alır, kırptırır (sistem kırpma ekranı).
 * İptal edilirse null, kamera izni verilmezse 'denied' döner.
 */
export async function pickPhoto(source: PickSource, crop = true): Promise<{ uri: string; width: number; height: number } | null | 'denied'> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: crop, quality: 1 };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return 'denied';
  }
  // Galeri için izin gerekmez: Android'in kendi fotoğraf seçicisi kullanılır.
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  return { uri: a.uri, width: a.width, height: a.height };
}

/** Fotoğrafı küçültüp sıkıştırır ve uygulama klasörüne kaydeder. Dosya adını döner. */
export async function storePhoto(src: { uri: string; width: number; height: number }, name: string): Promise<string> {
  const ctx = ImageManipulator.manipulate(src.uri);
  const { width: w, height: h } = src;
  if (w > 0 && h > 0) {
    if (Math.max(w, h) > LONG_EDGE) {
      ctx.resize(w >= h ? { width: LONG_EDGE, height: null } : { width: null, height: LONG_EDGE });
    }
  } else {
    ctx.resize({ width: LONG_EDGE, height: null });
  }
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: QUALITY });
  const file = `${name}.jpg`;
  const dest = new File(dir(), file);
  if (dest.exists) dest.delete();
  await new File(out.uri).move(dest);
  return file;
}

// Widget kopyası: widget'ta büyük ve net görünecek kadar, ama widget'a veri olarak gönderilebilecek kadar küçük
export const THUMB_EDGE = 720;
export const THUMB_QUALITY = 0.75;

/** Widget için küçük kopya kaydeder (sorular ve kartlar). Dosya adını döner. */
export async function storeThumb(src: { uri: string; width: number; height: number }, name: string): Promise<string> {
  const ctx = ImageManipulator.manipulate(src.uri);
  const { width: w, height: h } = src;
  if (!(w > 0 && h > 0) || Math.max(w, h) > THUMB_EDGE) {
    ctx.resize(w >= h ? { width: THUMB_EDGE, height: null } : { width: null, height: THUMB_EDGE });
  }
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: THUMB_QUALITY });
  const file = `${name}.jpg`;
  const dest = new File(dir(), file);
  if (dest.exists) dest.delete();
  await new File(out.uri).move(dest);
  return file;
}

/** Widget'ta göstermek için resmi data: adresine çevirir; okunamazsa null. */
export function thumbDataUri(name: string | null): string | null {
  if (!name) return null;
  try {
    const f = new File(dir(), name);
    return f.exists ? `data:image/jpeg;base64,${f.base64Sync()}` : null;
  } catch { return null; }
}

export function deletePhoto(name: string | null | undefined) {
  if (!name) return;
  try {
    const f = new File(dir(), name);
    if (f.exists) f.delete();
  } catch {}
}

/** Fotoğrafların telefonda kapladığı toplam yer (bayt). */
export function photosSize(): number {
  try { return dir().size ?? 0; } catch { return 0; }
}
