import React, { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Chip, Row } from '../ui';
import { C, Theme } from '../theme';
import { Question, TAG_LABEL, deleteQuestion, displayName, restoreLearned, updateQuestion } from '../questions';
import { deletePhoto, imageUri } from '../images';
import { Settings } from '../storage';
import { subjectEmoji } from '../subjects';
import { Boxes, dueLabel } from './Notebook';

/** Tek sorunun ya da kartın ayrıntısı: düzenleme, fotoğraf, silme, arşivden geri alma. */
export function Detail({ q, t, today, st, onClose, onReview, onChanged }: {
  q: Question; t: Theme; today: number; st: Settings; onClose: () => void; onReview: (id: string) => void; onChanged: () => void;
}) {
  const subjects = st.subjects;
  const insets = useSafeAreaInsets();
  const [zoom, setZoom] = useState<string | null>(null);

  const tries = q.history.length;
  const wrong = q.history.filter((h) => !h.ok).length;

  const set = async (patch: Partial<Question>) => { await updateQuestion(q.id, patch); onChanged(); };

  const remove = () => Alert.alert(q.kind === 'soru' ? 'Soru silinsin mi?' : 'Kart silinsin mi?', `${q.subject} · ${displayName(q)} ve fotoğrafları telefondan silinir. Bu geri alınamaz.`, [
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

        {q.solutionImage ? (
          <>
            <Text style={[s.faceLabel, { color: C.success, marginTop: 12, marginBottom: 6 }]}>ÇÖZÜM</Text>
            <Pressable onPress={() => setZoom(imageUri(q.solutionImage!))} style={s.imgWrap}>
              <Image source={{ uri: imageUri(q.solutionImage) }} style={s.img} resizeMode="contain" />
            </Pressable>
          </>
        ) : null}

        <View style={s.info}>
          {!q.learned ? <Boxes box={q.box} accent={t.accent} /> : null}
          <Text style={s.infoText}>Sıradaki tekrar: {dueLabel(q, today)}</Text>
          <Text style={s.infoText}>{tries ? `${tries} tekrar · ${wrong} unutulan` : 'Henüz tekrar edilmedi'}</Text>
        </View>

        {q.learned ? (
          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={async () => { await restoreLearned(q.id, today); onChanged(); }}>
            <Text style={s.primaryText}>Tekrara geri al</Text>
          </Pressable>
        ) : (
          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => onReview(q.id)}>
            <Text style={s.primaryText}>Şimdi tekrar et</Text>
          </Pressable>
        )}

        {q.kind === 'soru' ? (
          <Card title="Etiket">
            <Row>
              <Chip label={`❌ ${TAG_LABEL.yanlis}`} on={q.tag === 'yanlis'} onPress={() => set({ tag: 'yanlis' })} accent={t.accent} />
              <Chip label={`⭐ ${TAG_LABEL.onemli}`} on={q.tag === 'onemli'} onPress={() => set({ tag: 'onemli' })} accent={t.accent} />
            </Row>
          </Card>
        ) : null}
        <Card title="Ders">
          <Row>
            {[...new Set([...subjects, q.subject])].map((x) => <Chip key={x} label={x} on={q.subject === x} onPress={() => set({ subject: x })} accent={t.accent} />)}
          </Row>
        </Card>
        {q.note ? (
          <Card title="Not">
            <Text style={s.note}>{q.note}</Text>
          </Card>
        ) : null}
      </ScrollView>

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
  note: { color: C.text, fontSize: 15, lineHeight: 21, marginBottom: 10 },
});
