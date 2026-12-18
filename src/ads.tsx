import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import mobileAds, { AdEventType, AdsConsent, BannerAd, BannerAdSize, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { ADMOB_BANNER_ID, ADMOB_REWARDED_ID, USE_TEST_ADS } from './config';
import { C } from './theme';
import { REWARD_SLOTS, addBonus } from './limits';

let initPromise: Promise<boolean> | null = null;

/** Önce (gerekiyorsa) reklam izni penceresini gösterir, sonra reklam servisini başlatır. */
export function initAds(): Promise<boolean> {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        try { await AdsConsent.gatherConsent(); } catch {}
        await mobileAds().initialize();
        return true;
      } catch {
        return false;
      }
    })();
  }
  return initPromise;
}

/** Ödüllü reklamı yükler ve gösterir. İzleme tamamlanırsa true döner. */
function showRewarded(): Promise<boolean> {
  return new Promise((resolve) => {
    initAds().then((ok) => {
      if (!ok) return resolve(false);
      const unit = USE_TEST_ADS || !ADMOB_REWARDED_ID ? TestIds.REWARDED : ADMOB_REWARDED_ID;
      const ad = RewardedAd.createForAdRequest(unit);
      let earned = false, done = false, loaded = false;
      const offs: Array<() => void> = [];
      const finish = (v: boolean) => { if (done) return; done = true; offs.forEach((o) => o()); resolve(v); };
      offs.push(ad.addAdEventListener(RewardedAdEventType.LOADED, () => { loaded = true; ad.show().catch(() => finish(false)); }));
      offs.push(ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; }));
      offs.push(ad.addAdEventListener(AdEventType.CLOSED, () => finish(earned)));
      offs.push(ad.addAdEventListener(AdEventType.ERROR, () => finish(false)));
      ad.load();
      setTimeout(() => { if (!loaded) finish(false); }, 25000);
    });
  });
}

/** "Reklam izle, +10 soru hakkı" kartı. Öğrenci kendisi başlatır. Pro kullanıcıya görünmez. */
export function RewardCard({ pro, onReward }: { pro: boolean; onReward: () => void }) {
  const [busy, setBusy] = useState(false);
  if (pro) return null;
  const onPress = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await showRewarded();
    setBusy(false);
    if (ok) {
      await addBonus();
      onReward();
      Alert.alert('Teşekkürler 🎉', `${REWARD_SLOTS} soru hakkı eklendi.`);
    } else Alert.alert('Reklam hazır değil', 'Şu an gösterilecek reklam bulunamadı. Biraz sonra tekrar dene.');
  };
  return (
    <Pressable onPress={onPress} disabled={busy} style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, borderRadius: 18, padding: 14, marginBottom: 14, opacity: busy ? 0.6 : 1 }}>
      <Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>▶️ Reklam izle, {REWARD_SLOTS} soru hakkı kazan</Text>
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>{busy ? 'Reklam yükleniyor...' : 'Haklar kalıcıdır, istediğin kadar izleyebilirsin.'}</Text>
    </Pressable>
  );
}

/** Uygulama içi banner. Pro kullanıcıya ve tekrar ekranında gösterilmez. Widget ve bildirimde reklam yoktur. */
export function AdBanner({ pro }: { pro: boolean }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (!pro) initAds().then(setReady); }, [pro]);
  if (pro || !ready || failed) return null;
  const unitId = USE_TEST_ADS || !ADMOB_BANNER_ID ? TestIds.ADAPTIVE_BANNER : ADMOB_BANNER_ID;
  return (
    <View style={{ alignItems: 'center', marginVertical: 12 }}>
      <BannerAd unitId={unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}
