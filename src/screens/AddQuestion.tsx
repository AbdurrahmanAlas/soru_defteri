import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Chip, Row, ScreenHeader, Segmented } from '../ui';
import { C } from '../theme';
import { Kind, addQuestion } from '../questions';
import { PickSource, deletePhoto, pickPhoto, preparePage, storePhoto, storeThumb } from '../images';
import { PageSplit } from './PageSplit';
import { canAdd, capacity } from '../limits';
import { RewardCard } from '../ads';
import { ScreenProps } from './types';

type Photo = { uri: string; width: number; height: number };

/**
 * Ekle sekmesi.
 *  - Soru: fotoğraf alınır, "kaç soru var?" diye sorulur, sayfa sorulara (ve altlarındaki çözümlere) bölünür.
 *  - Formül kartı: fotoğraf kırpılır, başlık ve ders seçilir.
 */
export function AddQuestion({ st, t, update, pro, questions, bonus, today, goTo, onAdded, onReward }: ScreenProps & {
  onAdded: () => void; onReward: () => void;
}) {
  const [kind, setKind] = useState<Kind>('soru');
  const [page, setPage] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  // Formül kartı alanları
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<string>(st.subjects[0] ?? 'Genel');
  const [topic, setTopic] = useState('');
  const [note, setNote] = useState('');

  const full = !canAdd(questions.length, pro, bonus);
  const cap = capacity(pro, bonus);

  const denied = () => Alert.alert('Kamera izni gerekli', 'Kamera iznini telefon ayarlarından açabilir ya da galeriden seçebilirsin.');

  /** Soru: kırpmadan alınır, bölme ekranı açılır. */
  const pickQuestions = async (src: PickSource) => {
    if (full) return;
    const r = await pickPhoto(src, false);
    if (r === 'denied') return denied();
    if (!r) return;
    setBusy(true);
    try { setPage(await preparePage(r)); } catch { Alert.alert('Fotoğraf açılamadı', 'Başka bir fotoğrafla tekrar dene.'); }
    setBusy(false);
  };

  /** Formül kartı: sistemin kırpma ekranıyla alınır. */
  const pickCard = async (src: PickSource) => {
    if (full) return;
    const r = await pickPhoto(src, true);
    if (r === 'denied') return denied();
    if (r) setPhoto(r);
  };

  const askNotify = () => {
    if (st.askedNotify) return;
    update({ askedNotify: true });
    setTimeout(() => Alert.alert('Haber verelim mi?', 'Tekrar zamanı gelince bildirimle haber verelim mi?', [
      { text: 'Şimdi değil' }, { text: 'Evet', onPress: () => update({ enabled: true }) },
    ]), 600);
  };

  const saveCard = async () => {
    if (!photo || busy) return;
    setBusy(true);
    const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    let image: string | null = null, thumb: string | null = null;
    try {
      image = await storePhoto(photo, id);
      thumb = await storeThumb(photo, `${id}_w`);
      await addQuestion({ kind: 'kart', title: title.trim() || topic.trim(), thumb, subject, topic: topic.trim(), tag: 'onemli', image, answer: null, solutionImage: null, note: note.trim() }, today, id);
    } catch {
      deletePhoto(image); deletePhoto(thumb);
      setBusy(false);
      return Alert.alert('Kaydedilemedi', 'Telefonda yer olduğundan emin olup tekrar dene.');
    }
    setBusy(false);
    setPhoto(null); setTitle(''); setTopic(''); setNote('');
    onAdded();
    Alert.alert('Kaydedildi ✓', 'Kart eklendi. Widget\'ta da görünecek.');
    askNotify();
  };

  if (full && !page) {
    return (
      <View>
        <ScreenHeader title="Ekle" emoji="📸" />
        <Card title={`Ücretsiz sınıra geldin (${cap})`} hint="Reklam izleyerek hak kazanabilir ya da Pro ile sınırsız ekleyebilirsin. Öğrendiğin soruları silerek de yer açabilirsin." icon="lock-closed" />
        <RewardCard pro={pro} onReward={onReward} />
        <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => goTo('settings')}>
          <Text style={s.primaryText}>Pro'yu gör</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      <ScreenHeader title="Ekle" subtitle={pro ? undefined : `${questions.length} / ${cap} hak kullanıldı`} emoji="📸" />

      <View style={{ marginBottom: 16 }}>
        <Segmented<Kind> options={[{ id: 'soru', label: '📸 Soru' }, { id: 'kart', label: '🧮 Formül kartı' }]} value={kind} onChange={setKind} accent={t.accent} />
      </View>

      {kind === 'soru' ? (
        <>
          <BigButton icon="camera" label="Fotoğraf çek" accent={t.accent} onPress={() => pickQuestions('camera')} disabled={busy} />
          <BigButton icon="images" label="Galeriden seç" accent={t.accent} onPress={() => pickQuestions('library')} disabled={busy} />
          {busy ? <ActivityIndicator color={t.accent} style={{ marginTop: 10 }} /> : null}
          <Text style={s.hint}>Tek soru da olur, bütün test sayfası da. Sonra kaç soru olduğunu seçip her soruyu ve altındaki çözümü ayırırsın.</Text>
        </>
      ) : (
        <>
          {photo ? (
            <View style={s.previewWrap}>
              <Image source={{ uri: photo.uri }} style={[s.preview, { aspectRatio: photo.width && photo.height ? photo.width / photo.height : 4 / 3 }]} resizeMode="contain" />
              <Pressable style={s.retake} onPress={() => setPhoto(null)}><Ionicons name="close" size={18} color="#fff" /></Pressable>
            </View>
          ) : (
            <>
              <BigButton icon="camera" label="Formülü çek" accent={t.accent} onPress={() => pickCard('camera')} />
              <BigButton icon="images" label="Galeriden seç" accent={t.accent} onPress={() => pickCard('library')} />
            </>
          )}
          <Card title="Kart başlığı">
            <TextInput value={title} onChangeText={setTitle} placeholder="örn. Türev kuralları" placeholderTextColor={C.muted} style={s.input} />
          </Card>
          <Card title="Ders ve konu">
            <Row>
              {st.subjects.map((x) => <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} accent={t.accent} />)}
            </Row>
            <TextInput value={topic} onChangeText={setTopic} placeholder="Konu (isteğe bağlı)" placeholderTextColor={C.muted} style={[s.input, { marginTop: 12 }]} />
            <TextInput value={note} onChangeText={setNote} placeholder="Not (isteğe bağlı)" placeholderTextColor={C.muted} style={[s.input, { marginTop: 12 }]} />
          </Card>
          <Pressable style={[s.primary, { backgroundColor: photo ? t.accent : 'rgba(255,255,255,0.15)' }]} onPress={saveCard} disabled={!photo || busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>{photo ? 'Kartı kaydet' : 'Önce fotoğraf ekle'}</Text>}
          </Pressable>
        </>
      )}

      {page ? (
        <PageSplit page={page} st={st} t={t} today={today} remaining={cap - questions.length}
          onClose={(n) => {
            setPage(null);
            if (n > 0) {
              onAdded();
              Alert.alert('Kaydedildi ✓', `${n} soru defterine eklendi. Çözümleri, tekrarda “Çözümü göster” ile açılır.`);
              askNotify();
            }
          }} />
      ) : null}
    </View>
  );
}

function BigButton({ icon, label, accent, onPress, disabled }: { icon: keyof typeof Ionicons.glyphMap; label: string; accent: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[s.big, { borderColor: accent, opacity: disabled ? 0.5 : 1 }]} onPress={onPress} disabled={disabled}>
      <Ionicons name={icon} size={30} color={accent} />
      <Text style={s.bigText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  big: { flexDirection: 'row', alignItems: 'center', gap: 16, height: 84, borderRadius: 24, borderWidth: 1.5, paddingHorizontal: 22, backgroundColor: C.card, marginBottom: 12 },
  bigText: { color: C.text, fontSize: 18, fontWeight: '800' },
  hint: { color: C.muted, fontSize: 14, lineHeight: 20, marginTop: 6, textAlign: 'center' },
  previewWrap: { marginBottom: 14, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000' },
  preview: { width: '100%', maxHeight: 420 },
  retake: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: C.chip, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  primary: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 4, marginBottom: 10 },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
