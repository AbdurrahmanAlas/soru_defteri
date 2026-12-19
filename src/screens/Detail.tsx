import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Chip, Row, Segmented } from '../ui';
import { C, Theme } from '../theme';
import { CHOICES, Question, Tag, deleteQuestion, displayName, restoreLearned, updateQuestion } from '../questions';
import { deletePhoto, imageUri, preparePage } from '../images';
import { Settings } from '../storage';
import { PageSplit } from './PageSplit';
import { subjectEmoji } from '../subjects';
import { Boxes, dueLabel } from './Notebook';

/** Tek sorunun ayrıntısı: büyük fotoğraf, etiket ve cevap düzenleme, silme, arşivden geri alma. */
export function Detail({ q, t, today, st, remaining, onClose, onReview, onChanged }: {
  q: Question; t: Theme; today: number; st: Settings; remaining: number; onClose: () => void; onReview: (id: string) => void; onChanged: () => void;
}) {
  const subjects = st.subjects;
  const insets = useSafeAreaInsets();
  const [zoom, setZoom] = useState<string | null>(null);
  const [page, setPage] = useState<{ uri: string; width: number; height: number } | null>(null);
  const [preparing, setPreparing] = useState(false);

  /** Tek parça kaydedilmiş sayfayı sorulara böler; bölünce eski parça silinir. */
  const split = async () => {
    setPreparing(true);
    try { setPage(await preparePage({ uri: imageUri(q.image) })); } catch { Alert.alert('Fotoğraf açılamadı'); }
    setPreparing(false);
  };
  const afterSplit = async (n: number) => {
    setPage(null);
    if (n <= 0) return;
    const gone = await deleteQuestion(q.id);
    deletePhoto(gone?.image); deletePhoto(gone?.solutionImage); deletePhoto(gone?.thumb);
    onChanged();
    onClose();
    Alert.alert('Bölündü ✓', `${n} ayrı soru oluştu, eski tek parça silindi.`);
  };
  const tries = q.history.length;
  const wrong = q.history.filter((h) => !h.ok).length;

  const set = async (patch: Partial<Question>) => { await updateQuestion(q.id, patch); onChanged(); };

  const remove = () => Alert.alert('Soru silinsin mi?', `${q.subject} · ${displayName(q)} ve fotoğrafı telefondan silinir. Bu geri alınamaz.`, [
    { text: 'Vazgeç' },
    { text: 'Sil', style: 'destructive', onPress: async () => {
      const gone = await deleteQuestion(q.id);
      deletePhoto(gone?.image); deletePhoto(gone?.solutionImage); deletePhoto(gone?.thumb);
      onChanged();
      onClose();
    } },
  ]);

  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={[StyleSheet.absoluteFill, { paddingTop: insets.top }]}>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={12}><Ionicons name="arrow-back" size={26} color="#fff" /></Pressable>
        <Text style={s.topTitle} numberOfLines={1}>{subjectEmoji(q.subject)} {q.subject} · {displayName(q)}</Text>
        <Pressable onPress={remove} hitSlop={12}><Ionicons name="trash-outline" size={24} color={C.danger} /></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 + insets.bottom }}>
        {q.kind === 'kart' ? (
          <>
            <View style={[s.face, { borderColor: '#60A5FA' }]}>
              <Text style={[s.faceLabel, { color: '#60A5FA' }]}>ÖN YÜZ</Text>
              <TextInput defaultValue={q.title} onEndEditing={(e) => set({ title: e.nativeEvent.text.trim() })} style={s.faceInput} multiline placeholder="Ön yüz" placeholderTextColor={C.muted} />
            </View>
            <View style={[s.face, { borderColor: C.success }]}>
              <Text style={[s.faceLabel, { color: C.success }]}>ARKA YÜZ · cevap</Text>
              <TextInput defaultValue={q.back} onEndEditing={(e) => set({ back: e.nativeEvent.text.trim() })} style={s.faceInput} multiline placeholder="Cevap" placeholderTextColor={C.muted} />
            </View>
          </>
        ) : null}
        {q.image ? (
          <Pressable onPress={() => setZoom(imageUri(q.image))} style={s.imgWrap}>
            <Image source={{ uri: imageUri(q.image) }} style={s.img} resizeMode="contain" />
          </Pressable>
        ) : null}

        <View style={s.info}>
          {!q.learned ? <Boxes box={q.box} accent={t.accent} /> : null}
          <Text style={s.infoText}>Sıradaki tekrar: {dueLabel(q, today)}</Text>
          <Text style={s.infoText}>{tries ? `${tries} deneme · ${wrong} yanlış` : 'Henüz tekrar edilmedi'}</Text>
        </View>

        {q.learned ? (
          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={async () => { await restoreLearned(q.id, today); onChanged(); }}>
            <Text style={s.primaryText}>Tekrara geri al</Text>
          </Pressable>
        ) : (
          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => onReview(q.id)}>
            <Text style={s.primaryText}>Şimdi çöz</Text>
          </Pressable>
        )}

        {q.kind === 'soru' ? (
          <Pressable style={[s.secondary, { borderColor: t.accent }]} onPress={split} disabled={preparing}>
            {preparing ? <ActivityIndicator color={t.accent} /> : <Ionicons name="grid-outline" size={20} color={t.accent} />}
            <Text style={s.secondaryText}>Bu fotoğrafı sorulara böl</Text>
          </Pressable>
        ) : null}

        {q.kind === 'soru' ? (<>
        <Card title="Etiket">
          <Segmented<Tag> options={[{ id: 'yanlis', label: '❌ Yanlış' }, { id: 'onemli', label: '⭐ Önemli' }]} value={q.tag} onChange={(v) => set({ tag: v })} accent={t.accent} />
        </Card>
        <Card title="Doğru cevap">
          <Row cols={5}>
            {CHOICES.map((c) => <Chip key={c} label={c} on={q.answer === c} onPress={() => set({ answer: q.answer === c ? null : c })} accent={t.accent} />)}
          </Row>
        </Card>
        </>) : null}
        <Card title="Ders">
          <Row>
            {[...new Set([...subjects, q.subject])].map((x) => <Chip key={x} label={x} on={q.subject === x} onPress={() => set({ subject: x })} accent={t.accent} />)}
          </Row>
        </Card>
        {q.note || q.solutionImage ? (
          <Card title={q.kind === 'kart' ? 'Not' : 'Çözüm'}>
            {q.note ? <Text style={s.note}>{q.note}</Text> : null}
            {q.solutionImage ? (
              <Pressable onPress={() => setZoom(imageUri(q.solutionImage!))}>
                <Image source={{ uri: imageUri(q.solutionImage) }} style={s.solImg} resizeMode="contain" />
              </Pressable>
            ) : null}
          </Card>
        ) : null}
      </ScrollView>

      {page ? (
        <PageSplit page={page} st={st} t={t} today={today} remaining={remaining + 1} onClose={afterSplit}
          defaults={{ subject: q.subject, topic: q.topic, tag: q.tag }} />
      ) : null}

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable style={{ flex: 1, backgroundColor: '#000' }} onPress={() => setZoom(null)}>
          {zoom ? <Image source={{ uri: zoom }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10, gap: 12 },
  topTitle: { color: '#fff', fontSize: 17, fontWeight: '800', flex: 1 },
  imgWrap: { borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' },
  img: { width: '100%', height: 340 },
  info: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 12 },
  infoText: { color: C.muted, fontSize: 13 },
  primary: { marginVertical: 14, borderRadius: 18, paddingVertical: 15, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  face: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1.5, padding: 14, marginBottom: 10 },
  faceLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  faceInput: { color: '#fff', fontSize: 19, fontWeight: '700', marginTop: 6, padding: 0 },
  secondary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1.5, borderRadius: 18, paddingVertical: 13, marginBottom: 14, backgroundColor: C.card },
  secondaryText: { color: C.text, fontSize: 15, fontWeight: '700' },
  note: { color: C.text, fontSize: 15, lineHeight: 21, marginBottom: 10 },
  solImg: { width: '100%', height: 260, borderRadius: 12, backgroundColor: '#000' },
});
