import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Chip, Row, ScreenHeader, Segmented } from '../ui';
import { C } from '../theme';
import { addQuestion, ownCount } from '../questions';
import { PickSource, deletePhoto, pickPhoto, preparePage, storePhoto, storeThumb } from '../images';
import { PageSplit } from './PageSplit';
import { DeckBrowser } from './DeckBrowser';
import { canAdd, capacity } from '../limits';
import { RewardCard } from '../ads';
import { ScreenProps } from './types';

type Photo = { uri: string; width: number; height: number };
type Mode = 'hazir' | 'soru' | 'kart';

/**
 * Ekle sekmesi.
 *  - Hazır: sınava göre hazır bilgi desteleri tek dokunuşla eklenir (ücretsiz sınıra sayılmaz).
 *  - Soru: fotoğraf alınır, "kaç soru var?" diye sorulur, sayfa sorulara (ve altlarındaki çözümlere) bölünür.
 *  - Bilgi kartı: ön yüze soru/ipucu, arka yüze cevap yazılır (isteğe bağlı fotoğraf: harita, tablo, formül).
 */
export function AddQuestion({ st, t, update, pro, questions, bonus, today, goTo, onAdded, onReward }: ScreenProps & {
  onAdded: () => void; onReward: () => void;
}) {
  const [kind, setKind] = useState<Mode>('hazir');
  const [page, setPage] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  // Bilgi kartı alanları
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [title, setTitle] = useState('');
  const [back, setBack] = useState('');
  const [subject, setSubject] = useState<string>(st.subjects[0] ?? 'Genel');
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const frontRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const own = ownCount(questions);
  const full = !canAdd(own, pro, bonus);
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

  /** Kart fotoğrafı: sistemin kırpma ekranıyla alınır. */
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

  const cardReady = (!!title.trim() && !!back.trim()) || !!photo;

  /** Kartı kaydeder; alanlar temizlenir, ders kalır: art arda hızlıca kart eklenebilir. */
  const saveCard = async () => {
    if (!cardReady || busy) return;
    setBusy(true);
    const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    let image: string | null = null, thumb: string | null = null;
    try {
      if (photo) {
        image = await storePhoto(photo, id);
        thumb = await storeThumb(photo, `${id}_w`);
      }
      await addQuestion({ kind: 'kart', title: title.trim(), back: back.trim(), thumb, subject, topic: '', tag: 'onemli', image: image ?? '', answer: null, solutionImage: null, note: '' }, today, id);
    } catch {
      deletePhoto(image); deletePhoto(thumb);
      setBusy(false);
      return Alert.alert('Kaydedilemedi', 'Telefonda yer olduğundan emin olup tekrar dene.');
    }
    setBusy(false);
    setSavedNote(`✓ “${title.trim() || 'Kart'}” kaydedildi. Sıradakini yazabilirsin.`);
    setPhoto(null); setTitle(''); setBack('');
    onAdded();
    frontRef.current?.focus();
    askNotify();
  };

  return (
    <View>
      <ScreenHeader title="Ekle" subtitle={pro ? undefined : `${own} / ${cap} hak kullanıldı`} emoji="📸" />

      <View style={{ marginBottom: 16 }}>
        <Segmented<Mode> options={[{ id: 'hazir', label: '📚 Hazır' }, { id: 'soru', label: '📸 Soru' }, { id: 'kart', label: '💡 Kartım' }]} value={kind} onChange={setKind} accent={t.accent} />
      </View>

      {full && kind !== 'hazir' ? (
        <>
          <Card title={`Ücretsiz sınıra geldin (${cap})`} hint="Reklam izleyerek hak kazanabilir ya da Pro ile sınırsız ekleyebilirsin. Hazır kartlar bu sınıra sayılmaz." icon="lock-closed" />
          <RewardCard pro={pro} onReward={onReward} />
          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => goTo('settings')}>
            <Text style={s.primaryText}>Pro'yu gör</Text>
          </Pressable>
        </>
      ) : kind === 'hazir' ? (
        <DeckBrowser st={st} t={t} update={update} questions={questions} today={today} />
      ) : kind === 'soru' ? (
        <>
          <BigButton icon="camera" label="Fotoğraf çek" accent={t.accent} onPress={() => pickQuestions('camera')} disabled={busy} />
          <BigButton icon="images" label="Galeriden seç" accent={t.accent} onPress={() => pickQuestions('library')} disabled={busy} />
          {busy ? <ActivityIndicator color={t.accent} style={{ marginTop: 10 }} /> : null}
          <Text style={s.hint}>Tek soru da olur, bütün test sayfası da. Sonra kaç soru olduğunu seçip her soruyu ve altındaki çözümü ayırırsın.</Text>
        </>
      ) : (
        <>
          <View style={s.cardFace}>
            <Text style={s.faceLabel}>ÖN YÜZ · soru ya da ipucu</Text>
            <TextInput ref={frontRef} value={title} onChangeText={(v) => { setTitle(v); setSavedNote(null); }} placeholder="örn. Malazgirt Savaşı"
              placeholderTextColor={C.muted} style={s.faceInput} multiline returnKeyType="next" blurOnSubmit />
          </View>
          <View style={[s.cardFace, { borderColor: C.success }]}>
            <Text style={[s.faceLabel, { color: C.success }]}>ARKA YÜZ · cevap</Text>
            <TextInput value={back} onChangeText={setBack} placeholder="örn. 1071 · Alparslan, Bizans'a karşı" placeholderTextColor={C.muted}
              style={s.faceInput} multiline />
          </View>

          {photo ? (
            <View style={s.previewWrap}>
              <Image source={{ uri: photo.uri }} style={[s.preview, { aspectRatio: photo.width && photo.height ? photo.width / photo.height : 4 / 3 }]} resizeMode="contain" />
              <Pressable style={s.retake} onPress={() => setPhoto(null)}><Ionicons name="close" size={18} color="#fff" /></Pressable>
            </View>
          ) : (
            <Row>
              <Chip label="📷 Fotoğraf ekle" on={false} onPress={() => pickCard('camera')} accent={t.accent} />
              <Chip label="🖼️ Galeriden" on={false} onPress={() => pickCard('library')} accent={t.accent} />
            </Row>
          )}
          <Text style={s.smallHint}>Fotoğraf isteğe bağlı: harita, tablo, formül. Yalnız fotoğrafla da kart olur.</Text>

          <Card title="Ders">
            <Row>
              {st.subjects.map((x) => <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} accent={t.accent} />)}
            </Row>
          </Card>

          {savedNote ? <Text style={s.saved}>{savedNote}</Text> : null}
          <Pressable style={[s.primary, { backgroundColor: cardReady ? t.accent : 'rgba(255,255,255,0.15)' }]} onPress={saveCard} disabled={!cardReady || busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>{cardReady ? 'Kartı kaydet' : 'Ön ve arka yüzü yaz'}</Text>}
          </Pressable>
        </>
      )}

      {page ? (
        <PageSplit page={page} st={st} t={t} today={today} remaining={cap - own}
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
  cardFace: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1.5, borderColor: '#60A5FA', padding: 14, marginBottom: 12 },
  faceLabel: { color: '#60A5FA', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  faceInput: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 6, minHeight: 44, padding: 0 },
  smallHint: { color: C.muted, fontSize: 12, marginTop: 8, marginBottom: 14 },
  saved: { color: C.success, fontSize: 14, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  input: { backgroundColor: C.chip, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  primary: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 4, marginBottom: 10 },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
