import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, BackHandler, Easing, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULTS, Settings, bumpStreak, liveStreak, loadSettings, loadStreak, saveSettings, saveStreak } from './src/storage';
import { ensurePermission, permissionGranted, qidOf, rescheduleAll, scheduledCount, sendTest } from './src/scheduler';
import { refreshWidgets } from './src/widget/refresh';
import { themeOf } from './src/theme';
import { Backdrop } from './src/Backdrop';
import { buyPro, initBilling, loadPro, restorePro } from './src/pro';
import { loadAdmin, setAdmin } from './src/proStore';
import { loadBonus } from './src/limits';
import { Question, loadQuestions, subscribeQuestions } from './src/questions';
import { dayOf } from './src/dates';
import { Tab } from './src/screens/types';
import { Today } from './src/screens/Today';
import { AddQuestion } from './src/screens/AddQuestion';
import { Notebook } from './src/screens/Notebook';
import { Reminders } from './src/screens/Reminders';
import { More } from './src/screens/More';
import { Review } from './src/screens/Review';
import { Detail } from './src/screens/Detail';
import { Onboarding } from './src/screens/Onboarding';

const TABS: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'today', label: 'Bugün', icon: 'sunny' },
  { id: 'add', label: 'Ekle', icon: 'add-circle' },
  { id: 'notebook', label: 'Defterim', icon: 'library' },
  { id: 'remind', label: 'Bildirim', icon: 'notifications' },
  { id: 'more', label: 'Daha fazla', icon: 'ellipsis-horizontal-circle' },
];

/** Bildirim planını etkileyen ayarlar değişti mi? */
const planKey = (x: Settings) => JSON.stringify([x.enabled, x.intervalMin, x.startMin, x.endMin, x.fillCards, x.notifySubjects, x.theme]);

function TabButton({ icon, label, on, accent, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; on: boolean; accent: string; onPress: () => void }) {
  const sc = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(sc, { toValue: on ? 1 : 0, friction: 5, tension: 180, useNativeDriver: true }).start();
  }, [on, sc]);
  return (
    <Pressable style={s.tab} onPress={onPress}>
      <Animated.View style={[s.tabPill, on && { backgroundColor: `${accent}33` }, { transform: [{ scale: sc.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }, { translateY: sc.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }] }]}>
        <Ionicons name={on ? icon : (`${icon}-outline` as any)} size={22} color={on ? accent : 'rgba(255,255,255,0.6)'} />
      </Animated.View>
      <Text style={[s.tabText, on && { color: accent }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [st, setSt] = useState<Settings>(DEFAULTS);
  const stRef = useRef<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [today, setToday] = useState(dayOf());
  const [pro, setPro] = useState(false);
  const [admin, setAdminState] = useState(false);
  const [bonus, setBonus] = useState(0);
  const [price, setPrice] = useState<string | null>(null);
  const [granted, setGranted] = useState<boolean | null>(null);
  const [count, setCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [review, setReview] = useState<string[] | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const pageAnim = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    pageAnim.setValue(0);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    Animated.timing(pageAnim, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [tab, pageAnim]);

  const refreshStatus = useCallback(async () => {
    setGranted(await permissionGranted());
    setCount(await scheduledCount());
  }, []);

  /** Sorular ya da ayarlar değişince bildirim planı ve widget'lar yenilenir. */
  const resync = useCallback(async () => {
    await refreshWidgets(stRef.current);
    await rescheduleAll(stRef.current);
    await refreshStatus();
  }, [refreshStatus]);

  /** Bildirime dokunulduysa ilgili soruyu tekrar ekranında açar. */
  const openFromNotification = useCallback(async (r: Notifications.NotificationResponse | null | undefined) => {
    const id = qidOf(r);
    if (!id) return;
    const all = await loadQuestions();
    if (all.some((q) => q.id === id)) { setDetail(null); setReview([id]); }
    try { await Notifications.clearLastNotificationResponseAsync(); } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      setAdminState(await loadAdmin());
      setPro(await loadPro());
      setBonus(await loadBonus());
      const v = await loadSettings();
      stRef.current = v;
      setSt(v);
      setQuestions([...(await loadQuestions())]);
      setStreak(liveStreak(await loadStreak(), dayOf()));
      setReady(true);
      await resync();
      try { await openFromNotification(await Notifications.getLastNotificationResponseAsync()); } catch {}
    })();
    const unQ = subscribeQuestions(async () => {
      setQuestions([...(await loadQuestions())]);
      resync();
    });
    const notifSub = Notifications.addNotificationResponseReceivedListener((r) => openFromNotification(r));
    const appSub = AppState.addEventListener('change', (a) => {
      if (a !== 'active') return;
      setToday(dayOf());
      loadStreak().then((x) => setStreak(liveStreak(x, dayOf())));
      resync();
    });
    let cleanup = () => {};
    initBilling(async () => setPro(await loadPro())).then((b) => { setPrice(b.price); cleanup = b.cleanup; });
    return () => { unQ(); notifSub.remove(); appSub.remove(); cleanup(); };
  }, [resync, openFromNotification]);

  const update = useCallback(async (patch: Partial<Settings>) => {
    let denied = false;
    if (patch.enabled && !(await ensurePermission())) {
      denied = true;
      Alert.alert('İzin gerekli', 'Bildirimleri telefon ayarlarından açmalısın.', [
        { text: 'Vazgeç' }, { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
      ]);
    }
    const before = stRef.current;
    const next: Settings = { ...before, ...patch, ...(denied ? { enabled: false } : {}) };
    stRef.current = next;
    setSt(next);
    await saveSettings(next);
    await refreshWidgets(next);
    if (planKey(before) !== planKey(next)) await rescheduleAll(next);
    await refreshStatus();
  }, [refreshStatus]);

  // Android geri tuşu: önce açık ekranı kapatır, sonra Bugün sekmesine döner.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (review) { setReview(null); setToday(dayOf()); return true; }
      if (detail) { setDetail(null); return true; }
      if (tab !== 'today') { setTab('today'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [review, detail, tab]);

  const onAnswered = useCallback(async () => {
    const d = dayOf();
    const next = bumpStreak(await loadStreak(), d);
    await saveStreak(next);
    setStreak(liveStreak(next, d));
  }, []);

  if (!ready) return null;
  const t = themeOf(st.theme);

  if (!st.onboarded) {
    return (
      <>
        <StatusBar style="light" />
        <Onboarding t={t} update={update} />
      </>
    );
  }

  const onTest = async () => {
    if (!(await ensurePermission())) return Alert.alert('Bildirim izni verilmedi');
    await sendTest();
    Alert.alert('Test gönderildi', '5 saniye içinde bir bildirim gelmeli.');
  };
  const onBuy = async () => {
    try { await buyPro(); } catch { Alert.alert('Satın alma şu an kullanılamıyor', 'Uygulamayı Google Play üzerinden kurduğundan emin ol ve tekrar dene.'); }
  };
  const onRestore = async () => {
    const ok = await restorePro();
    setPro(await loadPro());
    Alert.alert(ok ? 'Satın alımın geri yüklendi' : 'Geri yüklenecek satın alım bulunamadı');
  };
  const onAdmin = async (on: boolean) => {
    await setAdmin(on);
    setAdminState(on);
    setPro(await loadPro());
  };
  const onReward = async () => setBonus(await loadBonus());

  const props = {
    st, t, update, pro, questions, bonus, today, goTo: setTab,
    openReview: (ids: string[]) => setReview(ids), openDetail: (id: string) => setDetail(id),
  };
  const detailQ = detail ? questions.find((q) => q.id === detail) : undefined;

  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <Backdrop t={t} />
      <ScrollView ref={scrollRef} contentContainerStyle={[s.content, { paddingBottom: 110 + insets.bottom }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Animated.View style={{ opacity: pageAnim, transform: [{ translateX: pageAnim.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }}>
          {tab === 'today' && <Today {...props} streak={streak} />}
          {tab === 'add' && <AddQuestion {...props} onAdded={() => {}} onReward={onReward} />}
          {tab === 'notebook' && <Notebook {...props} />}
          {tab === 'remind' && <Reminders {...props} granted={granted} count={count} onTest={onTest} />}
          {tab === 'more' && <More {...props} price={price} onBuy={onBuy} onRestore={onRestore} onReward={onReward} admin={admin} onAdmin={onAdmin} />}
        </Animated.View>
      </ScrollView>

      <View pointerEvents="box-none" style={[s.tabWrap, { bottom: Math.max(insets.bottom, 8) + 8 }]}>
        <View style={s.tabBar}>
          {TABS.map((x) => <TabButton key={x.id} icon={x.icon} label={x.label} on={tab === x.id} accent={t.accent} onPress={() => setTab(x.id)} />)}
        </View>
      </View>

      {detailQ ? (
        <Detail q={detailQ} t={t} today={today} subjects={st.subjects} onClose={() => setDetail(null)} onChanged={() => {}}
          onReview={(id) => setReview([id])} />
      ) : null}
      {review ? (
        <Review ids={review} questions={questions} t={t} today={dayOf()} onAnswered={onAnswered}
          onClose={() => { setReview(null); setToday(dayOf()); }} />
      ) : null}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20 },
  tabWrap: { position: 'absolute', left: 14, right: 14 },
  tabBar: {
    flexDirection: 'row', backgroundColor: 'rgba(12,16,30,0.94)', borderRadius: 30, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 8, paddingHorizontal: 4, elevation: 12, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 },
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabPill: { width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabText: { color: 'rgba(255,255,255,0.55)', fontSize: 10.5, fontWeight: '700' },
});
