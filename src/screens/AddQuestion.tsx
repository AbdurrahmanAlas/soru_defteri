import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Chip, Row, ScreenHeader, Segmented } from '../ui';
import { C } from '../theme';
import { Tag, TAG_LABEL, addQuestion, ownCount } from '../questions';
import { PickSource, deletePhoto, pickPhoto, storePhoto, storeThumb } from '../images';
import { DeckBrowser } from './DeckBrowser';
import { canAdd, capacity } from '../limits';
import { RewardCard } from '../ads';
import { ScreenProps } from './types';

type Photo = { uri: string; width: number; height: number };
type Mode = 'soru' | 'hazir' | 'kart';

/**
 * Ekle sekmesi.
 *  - Soru: yanlış/önemli sorunun fotoğrafı çekilir, ders ve etiket seçilir, kaydedilir (çözüm fotoğrafı isteğe bağlı).
 *  - Hazır: sınava göre hazır bilgi desteleri tek dokunuşla eklenir (ücretsiz sınıra sayılmaz).
 *  - Kartım: ön yüze soru/ipucu, arka yüze cevap yazılır (isteğe bağlı fotoğraf: harita, tablo, formül).
 */
export function AddQuestion({ st, t, update, pro, questions, bonus, today, goTo, onAdded, onReward }: ScreenProps & {
  onAdded: () => void; onReward: () => void;
}) {
  const [kind, setKind] = useState<Mode>('soru');
  const [busy, setBusy] = useState(false);
  // Bilgi kartı alanları
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [title, setTitle] = useState('');
  const [back, setBack] = useState('');
  const [subject, setSubject] = useState<string>(st.subjects[0] ?? 'Genel');
  const [savedNote, setSavedNote] = useState<string | null>(null);
  // Soru alanları
  const [qPhoto, setQPhoto] = useState<Photo | null>(null);
  const [solPhoto, setSolPhoto] = useState<Photo | null>(null);
  const [tag, setTag] = useState<Tag>('yanlis');
  const frontRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const own = ownCount(questions);
  const full = !canAdd(own, pro, bonus);
  const cap = capacity(pro, bonus);

  const denied = () => Alert.alert('Kamera izni gerekli', 'Kamera iznini telefon ayarlarından açabilir ya da galeriden seçebilirsin.');

  /** Kart fotoğrafı: sistemin kırpma ekranıyla alınır. */
  const pickCard = async (src: PickSource) => {
    if (full) return;
    const r = await pickPhoto(src, true);
    if (r === 'denied') return denied();
    if (r) setPhoto(r);
  };

  /** Soru fotoğrafı: kameradan ya da galeriden, sistemin kırpma ekranıyla (tek soruyu kes). */
  const pickQ = async (src: PickSource, solution: boolean) => {
    if (full) return;
    const r = await pickPhoto(src, true);
    if (r === 'denied') return denied();
    if (!r) return;
    setSavedNote(null);
    if (solution) setSolPhoto(r); else setQPhoto(r);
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

  /** Soruyu kaydeder; fotoğraflar temizlenir, ders ve etiket kalır: art arda hızlıca soru eklenebilir. */
  const saveQuestion = async () => {
    if (!qPhoto || busy) return;
    setBusy(true);
    const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    let image: string | null = null, thumb: string | null = null, sol: string | null = null;
    try {
      image = await storePhoto(qPhoto, id);
      thumb = await storeThumb(qPhoto, `${id}_w`);
      if (solPhoto) sol = await storePhoto(solPhoto, `${id}_s`);
      await addQuestion({ kind: 'soru', title: '', back: '', thumb, subject, topic: '', tag, image, answer: null, solutionImage: sol, note: '' }, today, id);
    } catch {
      deletePhoto(image); deletePhoto(thumb); deletePhoto(sol);
      setBusy(false);
      return Alert.alert('Kaydedilemedi', 'Telefonda yer olduğundan emin olup tekrar dene.');
    }
    setBusy(false);
    setSavedNote(`✓ Soru defterine eklendi (${subject}). Sıradakini ekleyebilirsin.`);
    setQPhoto(null); setSolPhoto(null);
    onAdded();
    askNotify();
  };

  return (
    <View>
      <ScreenHeader title="Ekle" subtitle={pro ? undefined : `${own} / ${cap} kendi kaydın`} emoji="📸" />

      <View style={{ marginBottom: 16 }}>
        <Segmented<Mode> options={[{ id: 'soru', label: '📸 Soru' }, { id: 'hazir', label: '📚 Hazır' }, { id: 'kart', label: '💡 Kart' }]} value={kind} onChange={setKind} accent={t.accent} />
      </View>

      {full && kind !== 'hazir' ? (
        <>
          <Card title={`Kendi kayıtların için ücretsiz sınıra geldin (${cap})`} hint="Reklam izleyerek hak kazanabilir ya da Pro ile sınırsız ekleyebilirsin. Hazır kartlar bu sınıra sayılmaz." icon="lock-closed" />
          <RewardCard pro={pro} onReward={onReward} />
          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => goTo('settings')}>
            <Text style={s.primaryText}>Pro'yu gör</Text>
          </Pressable>
        </>
      ) : kind === 'soru' ? (
        <>
          {qPhoto ? (
            <View style={s.previewWrap}>
              <Image source={{ uri: qPhoto.uri }} style={[s.preview, { aspectRatio: qPhoto.width && qPhoto.height ? qPhoto.width / qPhoto.height : 4 / 3 }]} resizeMode="contain" />
              <Pressable style={s.retake} onPress={() => setQPhoto(null)}><Ionicons name="close" size={18} color="#fff" /></Pressable>
            </View>
          ) : (
            <>
              <BigButton icon="camera" label="Soruyu çek" accent={t.accent} onPress={() => pickQ('camera', false)} />
              <BigButton icon="images" label="Galeriden seç" accent={t.accent} onPress={() => pickQ('library', false)} />
              <Text style={s.smallHint}>Fotoğraf çekince sistemin kırpma ekranı açılır: yalnız o soruyu kes.</Text>
            </>
          )}

          {qPhoto ? (
            <>
              <Card title="Yanlış mı, önemli mi?">
                <Segmented<Tag> options={[{ id: 'yanlis', label: `❌ ${TAG_LABEL.yanlis}` }, { id: 'onemli', label: `⭐ ${TAG_LABEL.onemli}` }]} value={tag} onChange={setTag} accent={t.accent} />
              </Card>
              <Card title="Ders">
                <Row>
                  {st.subjects.map((x) => <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} accent={t.accent} />)}
                </Row>
              </Card>
              {solPhoto ? (
                <View style={s.previewWrap}>
                  <Image source={{ uri: solPhoto.uri }} style={[s.preview, { aspectRatio: solPhoto.width && solPhoto.height ? solPhoto.width / solPhoto.height : 4 / 3, maxHeight: 220 }]} resizeMode="contain" />
                  <Pressable style={s.retake} onPress={() => setSolPhoto(null)}><Ionicons name="close" size={18} color="#fff" /></Pressable>
                </View>
              ) : (
                <Row>
                  <Chip label="📷 Çözümü çek (isteğe bağlı)" on={false} onPress={() => pickQ('camera', true)} accent={t.accent} />
                  <Chip label="🖼️ Çözüm galeriden" on={false} onPress={() => pickQ('library', true)} accent={t.accent} />
                </Row>
              )}
            </>
          ) : null}

          {savedNote ? <Text style={s.saved}>{savedNote}</Text> : null}
          {qPhoto ? (
            <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={saveQuestion} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Kaydet</Text>}
            </Pressable>
          ) : null}
        </>
      ) : kind === 'hazir' ? (
        <DeckBrowser st={st} t={t} update={update} questions={questions} today={today} />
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

    </View>
  );
}

function BigButton({ icon, label, accent, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; accent: string; onPress: () => void }) {
  return (
    <Pressable style={[s.big, { borderColor: accent }]} onPress={onPress}>
      <Ionicons name={icon} size={30} color={accent} />
      <Text style={s.bigText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  big: { flexDirection: 'row', alignItems: 'center', gap: 16, height: 84, borderRadius: 24, borderWidth: 1.5, paddingHorizontal: 22, backgroundColor: C.card, marginBottom: 12 },
  bigText: { color: C.text, fontSize: 18, fontWeight: '800' },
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
