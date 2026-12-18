import {
  fetchProducts, finishTransaction, getAvailablePurchases, initConnection,
  purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases,
} from 'expo-iap';
import { PRO_SKU } from './config';
import { loadPro, setPro } from './proStore';

export { loadPro };

/** Play'deki satın almaları okuyup yerel durumu eşitler. */
async function syncOwned(): Promise<void> {
  const owned = (await getAvailablePurchases()) as { productId: string }[];
  if (owned.some((p) => p.productId === PRO_SKU)) await setPro(true);
}

/**
 * Google Play Faturalandırma bağlantısını açar. Uygulama Play'den kurulmadıysa ya da ürün tanımlı değilse
 * sessizce başarısız olur. Pro durumu değişince onChange çağrılır.
 */
export async function initBilling(onChange: () => void): Promise<{ price: string | null; cleanup: () => void }> {
  let price: string | null = null;
  const subs: { remove: () => void }[] = [];
  try {
    await initConnection();
    subs.push(
      purchaseUpdatedListener(async (p) => {
        if (p.productId !== PRO_SKU) return;
        try { await finishTransaction({ purchase: p, isConsumable: false }); } catch {}
        await setPro(true);
        onChange();
      }),
    );
    subs.push(purchaseErrorListener(() => {}));
    try {
      const products = (await fetchProducts({ skus: [PRO_SKU], type: 'in-app' })) as any[] | null;
      price = products?.[0]?.displayPrice ?? null;
    } catch {}
    try { await syncOwned(); onChange(); } catch {}
  } catch {
    // Faturalandırma kullanılamıyor (ör. Play dışından kurulum)
  }
  return { price, cleanup: () => subs.forEach((s) => s.remove()) };
}

export async function buyPro(): Promise<void> {
  await requestPurchase({
    request: { google: { skus: [PRO_SKU] }, apple: { sku: PRO_SKU } },
    type: 'in-app',
  });
}

export async function restorePro(): Promise<boolean> {
  try {
    await restorePurchases();
    await syncOwned();
  } catch {}
  return loadPro();
}
