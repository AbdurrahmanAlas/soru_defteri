// ── Para kazanma ayarları ────────────────────────────────────────────────
// AdMob kimlikleri boşken Google'ın TEST reklamları gösterilir (kendi reklamına tıklamak hesabı kapattırmaz).
// Yayına çıkarken:
//   1) AdMob'da "Soru Defteri" uygulamasını aç, banner ve ödüllü reklam birimlerini oluştur,
//   2) birim kimliklerini aşağıya, uygulama kimliğini app.json'daki "androidAppId" alanına yaz.

// Arkadaşlara verilen APK'da (GitHub Actions 'friends') true: gerçek reklama tıklama riski yok.
export const USE_TEST_ADS = process.env.EXPO_PUBLIC_TEST_ADS === '1';

/** AdMob banner reklam birimi (örn. ca-app-pub-XXXX/YYYY). Boşsa test reklamı. */
export const ADMOB_BANNER_ID = '';

/** AdMob ödüllü reklam birimi (izleyene +10 kart hakkı). Boşsa test reklamı. */
export const ADMOB_REWARDED_ID = '';

/** Play Console'da oluşturulacak tek seferlik ürün: sınırsız kart + reklamsız. */
export const PRO_SKU = 'soru_pro';
