import React, { useMemo, useRef, useState } from 'react';
import { Animated, Image, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, Theme } from '../theme';
import { Question, TAG_LABEL, displayName, recordAnswer } from '../questions';
import { imageUri } from '../images';
import { INTERVALS } from '../leitner';
import { subjectEmoji } from '../subjects';

type Phase = 'ask' | 'reveal' | 'done';

/**
 * Tekrar ekranı: kartın ön yüzü görünür, öğrenci cevabı aklından söyler, "Cevabı göster"e basar ve
 * "Hatırladım / Hatırlamadım" der. Sonuç Leitner kutusunu günceller. Bu ekranda reklam gösterilmez.
 */
export function Review({ ids, questions, t, today, onClose, onAnswered }: {
  ids: string[]; questions: Question[]; t: Theme; today: number; onClose: () => void; onAnswered: () => void;
}) {
  const insets = useSafeAreaInsets();
  const queue = useMemo(() => ids.map((id) => questions.find((q) => q.id === id)).filter(Boolean) as Question[], [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>(queue.length ? 'ask' : 'done');
  const [ok, setOk] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false); // cevap açıldı mı
  const [zoom, setZoom] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [nextBox, setNextBox] = useState<{ learned: boolean; days: number } | null>(null);

  const q = queue[i];
  const isQ = q?.kind === 'soru';
  const hasSol = isQ && (!!q.solutionImage || !!q.note);
  // Çözümü olmayan soruda öğrenci doğrudan "doğru / yanlış" der
  const open = shown || (isQ && !hasSol);

  // Kaydırma: cevap açıkken sağa = Hatırladım, sola = Hatırlamadım; cevap kapalıyken kaydırınca kart açılır.
  const dx = useRef(new Animated.Value(0)).current;
  const live = useRef({ shown: false, phase: 'ask' as Phase, finish: (_: boolean) => {}, reveal: () => {} });
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => dx.setValue(g.dx),
    onPanResponderRelease: (_, g) => {
      const L = live.current;
      const back = () => Animated.spring(dx, { toValue: 0, useNativeDriver: true, friction: 6 }).start();
      if (L.phase !== 'ask' || Math.abs(g.dx) < 90) return back();
      if (!L.shown) { L.reveal(); return back(); }
      Animated.timing(dx, { toValue: g.dx > 0 ? 500 : -500, duration: 160, useNativeDriver: true }).start(() => { dx.setValue(0); L.finish(g.dx > 0); });
    },
    onPanResponderTerminate: () => Animated.spring(dx, { toValue: 0, useNativeDriver: true }).start(),
  }), [dx]);

  const finish = async (correct: boolean) => {
    setOk(correct);
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), wrong: s.wrong + (correct ? 0 : 1) }));
    const r = await recordAnswer(q.id, correct, today);
    if (r) setNextBox({ learned: r.learned, days: r.learned ? 0 : r.due - today });
    setPhase('reveal');
    onAnswered();
  };

  live.current = { shown: open, phase, finish, reveal: () => setShown(true) };

  const next = () => {
    setOk(null); setNextBox(null); setShown(false);
    if (i + 1 >= queue.length) setPhase('done');
    else { setI(i + 1); setPhase('ask'); }
  };

  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={[StyleSheet.absoluteFill, { paddingTop: insets.top }]}>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={12}><Ionicons name="close" size={28} color="#fff" /></Pressable>
        <Text style={s.progress}>{phase === 'done' ? 'Bitti' : `${i + 1} / ${queue.length}`}</Text>
        <View style={{ width: 28 }} />
      </View>
      <View style={s.bar}><View style={[s.barFill, { backgroundColor: t.accent, width: `${queue.length ? ((i + (phase === 'ask' ? 0 : 1)) / queue.length) * 100 : 100}%` }]} /></View>

      {phase === 'done' ? (
        <View style={s.doneWrap}>
          <Text style={s.doneEmoji}>{score.wrong === 0 && score.right > 0 ? '🎉' : '💪'}</Text>
          <Text style={s.doneTitle}>Tekrar bitti</Text>
          <Text style={s.doneText}>{score.right} doğru · {score.wrong} yanlış</Text>
          <Text style={s.doneHint}>Doğru yaptıkların daha seyrek, yanlış yaptıkların yarın tekrar gelecek.</Text>
          <Pressable style={[s.primary, { backgroundColor: t.accent, alignSelf: 'stretch' }]} onPress={onClose}><Text style={s.primaryText}>Tamam</Text></Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 + insets.bottom }}>
          <View style={s.head}>
            <Text style={s.title}>{subjectEmoji(q.subject)} {q.subject} · {displayName(q)}</Text>
            <Text style={[s.tag, { color: t.accent, borderColor: t.accent }]}>{isQ ? TAG_LABEL[q.tag] : 'Kart'}</Text>
          </View>
          {q.topic && q.topic !== q.title ? <Text style={s.topic}>{q.topic}</Text> : null}

          <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: dx }, { rotate: dx.interpolate({ inputRange: [-300, 0, 300], outputRange: ['-6deg', '0deg', '6deg'] }) }] }}>
          {isQ ? (
            <>
              {q.image ? (
                <Pressable onPress={() => setZoom(imageUri(q.image))} style={s.imgWrap}>
                  <Image source={{ uri: imageUri(q.image) }} style={s.img} resizeMode="contain" />
                  <View style={s.zoomHint}><Ionicons name="expand" size={14} color="#fff" /></View>
                </Pressable>
              ) : null}
              {open && hasSol ? (
                <View style={s.sol}>
                  <Text style={[s.faceLabel, { color: C.success }]}>ÇÖZÜM</Text>
                  {q.solutionImage ? (
                    <Pressable onPress={() => setZoom(imageUri(q.solutionImage!))} style={s.imgWrap}>
                      <Image source={{ uri: imageUri(q.solutionImage) }} style={s.img} resizeMode="contain" />
                    </Pressable>
                  ) : null}
                  {q.note ? <Text style={s.note}>📝 {q.note}</Text> : null}
                </View>
              ) : null}
            </>
          ) : !shown && phase === 'ask' ? (
            <View style={s.cardCover}>
              <Text style={s.faceLabel}>ÖN YÜZ</Text>
              <Text style={s.cardCoverTitle}>{q.title || 'Bu kart'}</Text>
              <Text style={s.cardCoverHint}>{q.back ? 'Cevabı aklından söyle, sonra kontrol et.' : 'Aklından söyle ya da kâğıda yaz, sonra kontrol et.'}</Text>
              <Pressable style={[s.primary, { backgroundColor: t.accent, alignSelf: 'stretch' }]} onPress={() => setShown(true)}>
                <Text style={s.primaryText}>Cevabı göster</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {q.back ? (
                <View style={[s.cardCover, { borderColor: C.success, minHeight: 160 }]}>
                  <Text style={[s.faceLabel, { color: C.success }]}>{q.title}</Text>
                  <Text style={s.cardBack}>{q.back}</Text>
                </View>
              ) : null}
              {q.image ? (
                <Pressable onPress={() => setZoom(imageUri(q.image))} style={s.imgWrap}>
                  <Image source={{ uri: imageUri(q.image) }} style={s.img} resizeMode="contain" />
                  <View style={s.zoomHint}><Ionicons name="expand" size={14} color="#fff" /></View>
                </Pressable>
              ) : null}
            </>
          )}

          </Animated.View>

          {phase === 'ask' && isQ && !open ? (
            <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => setShown(true)}>
              <Text style={s.primaryText}>Çözümü göster</Text>
            </Pressable>
          ) : null}
          {phase === 'ask' && open ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Pressable style={[s.self, { backgroundColor: C.danger }]} onPress={() => finish(false)}><Text style={s.primaryText}>{isQ ? 'Yine yanlış' : 'Hatırlamadım'}</Text></Pressable>
              <Pressable style={[s.self, { backgroundColor: C.success }]} onPress={() => finish(true)}><Text style={s.primaryText}>{isQ ? 'Doğru yaptım' : 'Hatırladım'}</Text></Pressable>
            </View>
          ) : null}
          {phase === 'ask' ? <Text style={s.swipeHint}>{open ? (isQ ? '← Yine yanlış  ·  Doğru yaptım →' : '← Hatırlamadım  ·  Hatırladım →') : isQ ? 'Önce soruyu çöz, sonra çözümü aç' : 'Kartı kaydırarak ya da dokunarak çevir'}</Text> : null}

          {phase === 'reveal' ? (
            <View style={[s.result, { borderColor: ok ? C.success : C.danger }]}>
              <Text style={[s.resultTitle, { color: ok ? C.success : C.danger }]}>
                {ok ? (isQ ? 'Doğru ✓' : 'Hatırladın ✓') : 'Yarın tekrar'}
              </Text>
              <Text style={s.resultText}>
                {nextBox?.learned ? 'Bunu öğrendin, arşive kaldırıldı 🎉' : nextBox ? `Sıradaki tekrar ${nextBox.days === 1 ? 'yarın' : `${nextBox.days} gün sonra`}.` : ''}
              </Text>
            </View>
          ) : null}

          {phase === 'reveal' && q.note && !isQ ? <View style={s.sol}><Text style={s.note}>📝 {q.note}</Text></View> : null}

          {phase === 'reveal' ? (
            <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={next}>
              <Text style={s.primaryText}>{i + 1 >= queue.length ? 'Bitir' : 'Sonraki'}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      )}

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable style={s.zoomBg} onPress={() => setZoom(null)}>
          {zoom ? <Image source={{ uri: zoom }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </LinearGradient>
  );
}

// Kutu süreleri ekranda açıklama için (Ayarlar'da da kullanılır)
export const BOX_TEXT = INTERVALS.map((d, k) => `${k + 1}. kutu: ${d} gün`).join(' · ');

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  progress: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bar: { height: 4, marginHorizontal: 18, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  barFill: { height: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: C.text, fontSize: 18, fontWeight: '800', flex: 1 },
  tag: { fontSize: 12, fontWeight: '800', borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  topic: { color: C.muted, fontSize: 14, marginTop: 4 },
  imgWrap: { marginTop: 14, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' },
  img: { width: '100%', height: 360 },
  zoomHint: { position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, padding: 6 },
  cardCover: { marginTop: 14, borderRadius: 20, padding: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, alignItems: 'center', minHeight: 240, justifyContent: 'center' },
  faceLabel: { color: '#60A5FA', fontSize: 12, fontWeight: '900', letterSpacing: 0.5, marginBottom: 8, textAlign: 'center' },
  cardBack: { color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center', lineHeight: 34 },
  cardCoverTitle: { color: '#fff', fontSize: 28, fontWeight: '900', textAlign: 'center', lineHeight: 36 },
  cardCoverHint: { color: C.muted, fontSize: 14, textAlign: 'center', marginTop: 8, marginBottom: 6, lineHeight: 20 },
  self: { flex: 1, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  result: { marginTop: 16, borderWidth: 1.5, borderRadius: 18, padding: 14, backgroundColor: C.card },
  resultTitle: { fontSize: 18, fontWeight: '900' },
  resultText: { color: C.muted, fontSize: 14, marginTop: 4 },
  sol: { marginTop: 12, backgroundColor: C.card, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: C.cardBorder, gap: 10 },
  note: { color: C.text, fontSize: 15, lineHeight: 21 },
  swipeHint: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 14 },
  primary: { marginTop: 14, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  doneEmoji: { fontSize: 64 },
  doneTitle: { color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 10 },
  doneText: { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 6 },
  doneHint: { color: C.muted, fontSize: 14, textAlign: 'center', marginTop: 10, marginBottom: 20, lineHeight: 20 },
  zoomBg: { flex: 1, backgroundColor: '#000' },
});
