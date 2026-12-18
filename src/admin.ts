// Yönetici (geliştirici) kilidi: Ayarlar'da sürüm satırına 7 kez dokununca kod kutusu açılır.
// Doğru kod girilince Pro özellikleri bu telefonda açılır (satın alma gerekmez). Kodun kendisi saklanmaz, yalnızca özeti.
function cyrb53(str: string, seed = 7): string {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
export const hashCode = (code: string) => cyrb53('kelime-widget|' + code.trim().toUpperCase());
const ADMIN_HASH = '187fc6ed085830';
// Yalnızca test APK'sında (GitHub Actions, EXPO_PUBLIC_ADMIN=1) açık. Play'e giden production derlemede kapalıdır.
export const ADMIN_ENABLED = process.env.EXPO_PUBLIC_ADMIN === '1';
export const checkAdminCode = (code: string) => ADMIN_ENABLED && hashCode(code) === ADMIN_HASH;
