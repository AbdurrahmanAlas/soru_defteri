import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Chip, Row, ScreenHeader, Segmented } from '../ui';
import { C } from '../theme';
import { CHOICES, Choice, Kind, Tag, addQuestion } from '../questions';
import { PickSource, deletePhoto, pickPhoto, preparePage, storePhoto, storeThumb } from '../images';
import { PageSplit } from './PageSplit';
import { canAdd, capacity } from '../limits';
import { RewardCard } from '../ads';
import { ScreenProps } from './types';

type Photo = { uri: string; width: number; height: number };

export function AddQuestion({ st, t, update, pro, questions, bonus, today, goTo, onAdded, onReward }: ScreenProps & {
  onAdded: () => void; onReward: () => void;
}) {
  const [kind, setKind] = useState<Kind>('soru');
  const [title, setTitle] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [solution, setSolution] = useState<Photo | null>(null);
  const [tag, setTag] = useState<Tag>('yanlis');
  const [subject, setSubject] = useState<string>(st.subjects[0] ?? 'Genel');
  const [topic, setTopic] = useState('');
  const [answer, setAnswer] = useState<Choice | null>(null);
  const [note, setNote] = useState('');
  const [newSubject, setNewSubject] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState<Photo | null>(null);
  const [preparing, setPreparing] = useState(false);

  const full = !canAdd(questions.length, pro, bonus);
  const cap = capacity(pro, bonus);

  const pick = async (src: PickSource, forSolution = false) => {
    if (full && !forSolution) return;
    const r = await pickPhoto(src);
    if (r === 'denied') {
      Alert.alert('Kamera izni gerekli', 'Fotoğraf çekmek için kamera iznini telefon ayarlarından açabilir ya da galeriden seçebilirsin.');
      return;
    }
    if (!r) return;
    forSolution ? setSolution(r) : setPhoto(r);
  };

  /** Sayfadan çoklu soru: bütün sayfa kırpılmadan alınır, bölme ekranı açılır. */
  const pickPage = () => {
    if (full) return;
    const go = async (src: PickSource) => {
      const r = await pickPhoto(src, false);
      if (r === 'denied') return Alert.alert('Kamera izni gerekli', 'Kamera iznini telefon ayarlarından açabilir ya da galeriden seçebilirsin.');
      if (!r) return;
      setPreparing(true);
      try { setPage(await preparePage(r)); } catch { Alert.alert('Fotoğraf açılamadı', 'Başka bir fotoğrafla tekrar dene.'); }
      setPreparing(false);
    };
    Alert.alert('Sayfadan birden çok soru', 'Test sayfasının tamamını çek; sonra soruları ve çözümlerini çerçevelerle ayıracaksın.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Galeriden seç', onPress: () => go('library') },
      { text: 'Fotoğraf çek', onPress: () => go('camera') },
    ]);
  };

  const addSubject = async () => {
    const name = (newSubject ?? '').trim();
    setNewSubject(null);
    if (!name) return;
    if (!st.subjects.includes(name)) await update({ subjects: [...st.subjects, name] });
    setSubject(name);
  };

  const reset = () => {
    setPhoto(null); setSolution(null); setTopic(''); setAnswer(null); setNote(''); setTag('yanlis'); setTitle('');
  };

  const save = async () => {
    if (!photo || saving) return;
    setSaving(true);
    const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    let image: string | null = null;
    let sol: string | null = null;
    let thumb: string | null = null;
    const card = kind === 'kart';
    try {
      image = await storePhoto(photo, id);
      if (card) thumb = await storeThumb(photo, `${id}_w`);
      if (solution && !card) sol = await storePhoto(solution, `${id}_c`);
      await addQuestion({
        kind, title: card ? title.trim() || topic.trim() : '', thumb, subject, topic: topic.trim(),
        tag: card ? 'onemli' : tag, image, answer: card ? null : answer, solutionImage: sol, note: note.trim(),
      }, today, id);
    } catch {
      deletePhoto(image); deletePhoto(sol); deletePhoto(thumb);
      setSaving(false);
      Alert.alert('Kaydedilemedi', 'Fotoğraf kaydedilirken bir sorun oldu. Telefonda yer olduğundan emin olup tekrar dene.');
      return;
    }
    setSaving(false);
    reset();
    onAdded();
    if (!st.askedNotify) {
      await update({ askedNotify: true });
      Alert.alert('Kaydedildi ✓', card ? 'Kart yarın tekrar karşına gelecek. Tekrar zamanı gelince bildirimle haber verelim mi?' : 'Bu soru yarın tekrar karşına gelecek. Tekrar zamanı gelince bildirimle haber verelim mi?', [
        { text: 'Şimdi değil' },
        { text: 'Evet, haber ver', onPress: () => update({ enabled: true }) },
      ]);
    } else {
      Alert.alert('Kaydedildi ✓', card ? 'Kart eklendi. Formül widget\'ında da görünecek.' : 'Soru defterine eklendi. Yarın tekrar karşına gelecek.');
    }
  };

  if (full && !photo) {
    return (
      <View>
        <ScreenHeader title="Soru ekle" emoji="📸" />
        <Card title={`Ücretsiz sınıra geldin (${cap} soru)`} hint="Reklam izleyerek soru hakkı kazanabilir ya da Pro ile sınırsız soru ekleyebilirsin. Öğrendiğin soruları silerek de yer açabilirsin." icon="lock-closed" />
        <RewardCard pro={pro} onReward={onReward} />
        <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => goTo('more')}>
          <Text style={s.primaryText}>Pro'yu gör</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      <ScreenHeader title={kind === 'kart' ? 'Kart ekle' : 'Soru ekle'} subtitle={pro ? undefined : `${questions.length} / ${cap} hak kullanıldı`} emoji={kind === 'kart' ? '🧮' : '📸'} />

      <View style={{ marginBottom: 14 }}>
        <Segmented<Kind> options={[{ id: 'soru', label: '📸 Soru' }, { id: 'kart', label: '🧮 Formül kartı' }]} value={kind} onChange={setKind} accent={t.accent} />
      </View>

      {photo ? (
        <View style={s.previewWrap}>
          <Image source={{ uri: photo.uri }} style={[s.preview, { aspectRatio: photo.width && photo.height ? photo.width / photo.height : 4 / 3 }]} resizeMode="contain" />
          <Pressable style={s.retake} onPress={() => setPhoto(null)}>
            <Ionicons name="close" size={18} color="#fff" />
          </Pressable>
        </View>
      ) : (
        <View style={s.pickRow}>
          <PickButton icon="camera" label={kind === 'kart' ? 'Formülü çek' : 'Fotoğraf çek'} accent={t.accent} onPress={() => pick('camera')} />
          <PickButton icon="images" label="Galeriden seç" accent={t.accent} onPress={() => pick('library')} />
        </View>
      )}

      {kind === 'soru' && !photo ? (
        <Pressable style={[s.pageBtn, { borderColor: t.accent }]} onPress={pickPage} disabled={preparing}>
          {preparing ? <ActivityIndicator color={t.accent} /> : <Ionicons name="grid" size={22} color={t.accent} />}
          <View style={{ flex: 1 }}>
            <Text style={s.pageTitle}>Sayfadan birden çok soru</Text>
            <Text style={s.pageHint}>Test sayfasını bir kez çek, soruları ve çözümlerini ayır</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Pressable>
      ) : null}

      {page ? (
        <PageSplit page={page} st={st} t={t} update={update} today={today} remaining={capacity(pro, bonus) - questions.length}
          onClose={(n) => {
            setPage(null);
            if (n > 0) {
              onAdded();
              Alert.alert('Kaydedildi ✓', `${n} soru defterine eklendi. Çözümleri, tekrarda cevap verdikten sonra “Çözümü göster” ile açılır.`);
              if (!st.askedNotify) {
                update({ askedNotify: true });
                setTimeout(() => Alert.alert('Haber verelim mi?', 'Tekrar zamanı gelince bildirimle haber verelim mi?', [
                  { text: 'Şimdi değil' }, { text: 'Evet', onPress: () => update({ enabled: true }) },
                ]), 400);
              }
            }
          }} />
      ) : null}

      {kind === 'soru' ? (
        <Card title="Etiket">
          <Segmented options={[{ id: 'yanlis', label: '❌ Yanlış' }, { id: 'onemli', label: '⭐ Önemli' }]} value={tag} onChange={setTag} accent={t.accent} />
        </Card>
      ) : (
        <Card title="Kart başlığı" hint="Tekrarda önce başlık görünür, formülü hatırlamaya çalışırsın.">
          <TextInput value={title} onChangeText={setTitle} placeholder="örn. Türev kuralları" placeholderTextColor={C.muted} style={s.input} />
        </Card>
      )}

      <Card title="Ders ve konu">
        <Row>
          {st.subjects.map((x) => <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} accent={t.accent} />)}
          <Chip label="+ Ders" on={false} onPress={() => setNewSubject('')} accent={t.accent} />
        </Row>
        {newSubject !== null ? (
          <TextInput autoFocus value={newSubject} onChangeText={setNewSubject} onSubmitEditing={addSubject} onBlur={addSubject}
            placeholder="Ders adı" placeholderTextColor={C.muted} style={[s.input, { marginTop: 10 }]} returnKeyType="done" />
        ) : null}
        <TextInput value={topic} onChangeText={setTopic} placeholder="Konu (isteğe bağlı), örn. Türev" placeholderTextColor={C.muted} style={[s.input, { marginTop: 12 }]} />
      </Card>

      {kind === 'soru' ? (<>
      <Card title="Doğru cevap" hint="Bilmiyorsan boş bırak; tekrar ederken kendin “bildim / bilemedim” dersin.">
        <Row cols={5}>
          {CHOICES.map((c) => <Chip key={c} label={c} on={answer === c} onPress={() => setAnswer(answer === c ? null : c)} accent={t.accent} />)}
        </Row>
      </Card>

      <Card title="Çözüm (isteğe bağlı)">
        {solution ? (
          <View style={s.solRow}>
            <Image source={{ uri: solution.uri }} style={s.solThumb} />
            <Text style={[s.solText, { flex: 1 }]}>Çözüm fotoğrafı eklendi</Text>
            <Pressable onPress={() => setSolution(null)}><Ionicons name="trash" size={20} color={C.danger} /></Pressable>
          </View>
        ) : (
          <Row>
            <Chip label="📷 Çözüm fotoğrafı" on={false} onPress={() => pick('camera', true)} accent={t.accent} />
            <Chip label="🖼️ Galeriden" on={false} onPress={() => pick('library', true)} accent={t.accent} />
          </Row>
        )}
        <TextInput value={note} onChangeText={setNote} placeholder="Kısa not, örn. işaret hatası yaptım" placeholderTextColor={C.muted} multiline style={[s.input, { marginTop: 12, minHeight: 60 }]} />
      </Card>
      </>) : (
        <Card title="Not (isteğe bağlı)">
          <TextInput value={note} onChangeText={setNote} placeholder="örn. zincir kuralını unutma" placeholderTextColor={C.muted} multiline style={[s.input, { minHeight: 60 }]} />
        </Card>
      )}

      <Pressable style={[s.primary, { backgroundColor: photo ? t.accent : 'rgba(255,255,255,0.15)' }]} onPress={save} disabled={!photo || saving}>
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>{photo ? 'Kaydet' : 'Önce fotoğraf ekle'}</Text>}
      </Pressable>
    </View>
  );
}

function PickButton({ icon, label, accent, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; accent: string; onPress: () => void }) {
  return (
    <Pressable style={[s.pick, { borderColor: accent }]} onPress={onPress}>
      <Ionicons name={icon} size={34} color={accent} />
      <Text style={s.pickText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  pageBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderRadius: 20, padding: 14, marginBottom: 14 },
  pageTitle: { color: C.text, fontSize: 15, fontWeight: '800' },
  pageHint: { color: C.muted, fontSize: 12, marginTop: 2 },
  pickRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  pick: { flex: 1, height: 140, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: C.card },
  pickText: { color: C.text, fontSize: 15, fontWeight: '700' },
  previewWrap: { marginBottom: 14, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000' },
  preview: { width: '100%', maxHeight: 420 },
  retake: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: C.chip, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  solRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  solThumb: { width: 56, height: 56, borderRadius: 10, backgroundColor: '#000' },
  solText: { color: C.text, fontSize: 14 },
  primary: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 4, marginBottom: 10 },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
