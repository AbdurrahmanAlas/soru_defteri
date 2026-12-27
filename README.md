# Soru Defteri: yanlış soru defteri

Öğrencinin yanlış yaptığı sorunun fotoğrafını çekip (ders ve Yanlış/Önemli etiketiyle, isteğe bağlı çözüm fotoğrafıyla) kaydettiği, sorunun aralıklı tekrarla (Leitner) karşısına çıktığı Android uygulaması. Yan özellik olarak sınava göre hazır bilgi kartları da var. Soru ve kartlar ana ekran widget'ında ve bildirimde gelir. Her şey telefonda saklanır.

Kelime Pop (`kelime_bildirimi`) ile aynı altyapı: Expo SDK 58, React Native, TypeScript. Bildirim, widget, reklam ve Pro kodu oradan taşındı.

## Özellikler

- **Hazır desteler:** 36 deste, yaklaşık 1080 kart. Eşit Ağırlık / Sözel: Türkçe, Edebiyat, Tarih, Coğrafya, Felsefe, Mantık, Sosyoloji, Psikoloji, Din Kültürü, Matematik ve Geometri formülleri. KPSS: Türkçe, Tarih, Coğrafya, Vatandaşlık, Matematik. Her gün 15 yeni kart tekrara girer.
- **Kendi kartın:** ön yüz (soru ya da ipucu), arka yüz (cevap), isteğe bağlı fotoğraf (harita, tablo, formül).
- **Tekrar:** 5 kutulu Leitner (1, 3, 7, 14, 30 gün). "Hatırlamadım" kartı 1. kutuya döndürür. 5. kutuda hatırlanan kart "öğrenildi" sayılıp arşive gider.
- **Bildirim:** sıklık (10 dk – 3 sa), başlangıç ve bitiş saati (15 dk adım) ve dersler kullanıcıdan seçilir. Önce zamanı gelen kartlar, bitince diğer kartlar gelir.
- **Widget'lar:** büyük "Kart ve cevap" widget'ı (ön yüz büyük, dokununca cevap; oklarla ileri/geri; 5 dk – 2 sa arayla değişir) ve küçük "Bugün" widget'ı.
- **Defterim:** kartlar, ders süzgeci, arama, öğrenilenler, düzenleme ve silme.
- **İstatistik:** ders ders kart sayısı, öğrenilen ve unutma oranı, seri, sınav geri sayımı.
- **Para kazanma:** banner (Bugün ve Defterim'de; tekrar ekranında yok), ödüllü reklam (+10 kart hakkı), tek seferlik Pro. Hazır kartlar ücretsiz ve sınırsızdır; ücretsiz sınır yalnız öğrencinin kendi yazdığı 40 kart içindir.
- **Gizlilik:** her şey telefonda. Hesap, sunucu ve internet yok.

## Yapı

```
App.tsx                 sekmeler, tekrar ve ayrıntı ekranları, bildirime dokunma
src/questions.ts        kart deposu (AsyncStorage), Leitner kaydı, hazır deste ekleme
src/leitner.ts          kutu süreleri
src/plan.ts             bildirim planı ve widget sırası (saf mantık, testli)
src/decks/              hazır kart desteleri (kaynak notları: docs/kart-kaynaklari.md)
src/scheduler.ts        expo-notifications ile planlama
src/images.ts           kart fotoğrafı: kamera/galeri, küçültme (uzun kenar 1280 px, JPEG %70), widget kopyası
src/widget/             TodayWidget, FormulaWidget, arka plan işleyicisi
src/screens/            Today, AddQuestion (Hazır + Kartım), DeckBrowser, Notebook, Review, Detail, Reminders, More, Onboarding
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
4. **Veri güvenliği formu:** kart fotoğrafları yalnızca cihazda saklanır, toplanmaz ve paylaşılmaz. Reklam kimliği AdMob tarafından kullanılır.
5. **Kapalı test:** en az 12 test kullanıcısı, 14 gün.

## Notlar

- Galeri için izin istenmez (Android'in fotoğraf seçicisi). `READ_MEDIA_IMAGES` ve mikrofon izni `app.json`'da engellidir.
- Paket adı `com.sorudefteri.app`. İlk Play yüklemesinden sonra değiştirilemez.
- Yedekleme yok: uygulama silinirse kartlar ve ilerleme kaybolur. Sürüm 2'de eklenecek.
