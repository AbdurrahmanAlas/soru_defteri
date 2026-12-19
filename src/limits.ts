import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Ücretsiz paket: en fazla FREE_LIMIT kendi kartın saklanır (hazır kartlar sayılmaz). Ödüllü reklam her izlemede REWARD_SLOTS ek hak verir
 * (kalıcıdır). Pro: sınırsız ve reklamsız.
 */
export const FREE_LIMIT = 40;
export const REWARD_SLOTS = 10;
const BONUS_KEY = 'bonusSlots.v1';

export async function loadBonus(): Promise<number> {
  try { return parseInt((await AsyncStorage.getItem(BONUS_KEY)) ?? '0', 10) || 0; } catch { return 0; }
}

export async function addBonus(n = REWARD_SLOTS): Promise<number> {
  const v = (await loadBonus()) + n;
  await AsyncStorage.setItem(BONUS_KEY, String(v));
  return v;
}

/** Saklanabilecek en fazla kendi kartı; Pro'da sınır yok (Infinity). */
export const capacity = (pro: boolean, bonus: number) => (pro ? Infinity : FREE_LIMIT + bonus);

/** Yeni kart eklenebilir mi? */
export const canAdd = (count: number, pro: boolean, bonus: number) => count < capacity(pro, bonus);
