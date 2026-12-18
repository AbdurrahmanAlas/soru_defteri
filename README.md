# Soru Defteri: Yanlış & Önemli

Öğrenci yanlış yaptığı, çözemediği ya da önemli bulduğu sorunun fotoğrafını çeker. Uygulama bu soruları aralıklı tekrarla (Leitner) geri getirir: bildirimde ve ana ekran widget'ında. Formül ve konu özetleri de **formül kartı** olarak eklenir; ayrı bir widget kartları sırayla gösterir.

Kelime Pop (`kelime_bildirimi`) ile aynı altyapı: Expo SDK 58, React Native, TypeScript. Bildirim, widget, reklam ve Pro kodu oradan taşındı.

## Özellikler (sürüm 1)

- **Soru ekle:** kamera ya da galeri, sistem kırpma ekranı, ders ve konu, Yanlış/Önemli etiketi, A-E doğru şık (isteğe bağlı), çözüm fotoğrafı ya da not.
- **Formül kartı:** ders, konu, başlık ve formül fotoğrafı. "Hatırladım / Hatırlamadım" ile tekrar edilir.
- **Tekrar:** 5 kutulu Leitner (1, 3, 7, 14, 30 gün). Yanlış cevap 1. kutuya döner. 5. kutuda doğru olan "öğrenildi" sayılıp arşive gider.
- **Bildirim:** kullanıcı sıklığı (10 dk – 3 sa), başlangıç ve bitiş saatini (15 dk adım) ve dersleri seçer. Önce zamanı gelen sorular gelir, bitince isteğe bağlı olarak formül kartları döner. Dokununca soru açılır.
- **Widget'lar:** "Soru Defteri" (bugün bekleyen soru sayısı) ve "Formül kartları" (kart resmi; 5 dk – 2 sa arayla değişir, oklarla ileri/geri).
- **Defterim:** sorular/kartlar, ders ve etiket süzgeci, arama, öğrenilenler, düzenleme ve silme.
- **İstatistik:** ders ders yanlış/önemli/kart sayısı ve hata oranı, seri, sınav geri sayımı.
- **Para kazanma:** banner (Bugün ve Defterim'de; tekrar ekranında yok), ödüllü reklam (+10 soru hakkı), tek seferlik Pro (sınırsız soru, reklamsız). Ücretsiz sınır 40 soru.
- **Gizlilik:** her şey telefonda. Hesap, sunucu ve internet yok.

## Yapı

```
App.tsx                 sekmeler, tekrar ve ayrıntı ekranları, bildirime dokunma
src/questions.ts        soru deposu (AsyncStorage), Leitner kaydı
src/leitner.ts          kutu süreleri
src/plan.ts             bildirim planı ve formül widget sırası (saf mantık, testli)
src/scheduler.ts        expo-notifications ile planlama
src/images.ts           kamera/galeri, küçültme (uzun kenar 1280 px, JPEG %70), widget kopyası
src/widget/             TodayWidget, FormulaWidget, arka plan işleyicisi
src/screens/            Today, AddQuestion, Notebook, Review, Detail, Reminders, More, Onboarding
patches/                react-native-android-widget yaması (5 dk'da bir yenileme + açılışta yenileme)
scripts/logic_test.js   mantık testleri
```

## Çalıştırma

```bash
npm install
npx expo install --fix      # paket sürümlerini SDK 58 ile eşitler (ilk kurulumda bir kez)
npm run verify              # tip kontrolü + mantık testleri
npx expo run:android        # geliştirme derlemesi (widget ve reklam Expo Go'da çalışmaz)
```

Test APK'sı için: GitHub → Actions → **Android APK (ücretsiz)** → Run workflow. APK, Releases sayfasına düşer.

## Yayından önce yapılacaklar

1. **AdMob:** "Soru Defteri" uygulamasını aç; banner ve ödüllü birim kimliklerini `src/config.ts`'ye, uygulama kimliğini `app.json` → `androidAppId` alanına yaz. Şu an Google'ın test kimlikleri var.
2. **Play Console:** `soru_pro` kimlikli tek seferlik ürün oluştur.
3. **Gizlilik politikası:** depo ayarlarından GitHub Pages'i aç (Branch: `main`, klasör: `/docs`). Adres `https://abdurrahmanalas.github.io/soru_defteri/privacy.html` olur, uygulama bu adresi açar.
4. **Veri güvenliği formu:** fotoğraflar yalnızca cihazda saklanır, toplanmaz ve paylaşılmaz. Reklam kimliği AdMob tarafından kullanılır.
5. **Kapalı test:** en az 12 test kullanıcısı, 14 gün.

## Notlar

- Galeri için izin istenmez (Android'in fotoğraf seçicisi). `READ_MEDIA_IMAGES` ve mikrofon izni `app.json`'da engellidir.
- Paket adı `com.sorudefteri.app`. İlk Play yüklemesinden sonra değiştirilemez.
- Yedekleme yok: uygulama silinirse sorular kaybolur. Sürüm 2'de eklenecek.
