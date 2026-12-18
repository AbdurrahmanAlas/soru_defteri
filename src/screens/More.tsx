import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, Chip, Row, ScreenHeader, Swatches } from '../ui';
import { C, THEMES } from '../theme';
import { DEFAULT_SUBJECTS, EXAMS, ExamId } from '../subjects';
import { subjectStats, weakest } from '../stats';
import { formatTrDate, parseTrDate } from '../dates';
import { photosSize } from '../images';
import { FREE_LIMIT, capacity } from '../limits';
import { RewardCard } from '../ads';
import { ADMIN_ENABLED, checkAdminCode } from '../admin';
import { ScreenProps } from './types';

export const PRIVACY_URL = 'https://abdurrahmanalas.github.io/soru_defteri/privacy.html';
const VERSION = '1.0.0';

export function More({ st, t, update, pro, questions, bonus, price, onBuy, onRestore, onReward, admin, onAdmin }: ScreenProps & {
  price: string | null; onBuy: () => void; onRestore: () => void; onReward: () => void; admin: boolean; onAdmin: (on: boolean) => void;
}) {
  const stats = subjectStats(questions);
  const weak = weakest(stats);
  const [dateText, setDateText] = useState(st.examDay != null ? formatTrDate(st.examDay) : '');
  const [newSubject, setNewSubject] = useState('');
  const [taps, setTaps] = useState(0);
  const [code, setCode] = useState('');
  const mb = (photosSize() / 1048576).toFixed(1);

  const setExam = (exam: ExamId) => {
    if (exam === st.exam) return;
    Alert.alert('Ders listesi değişsin mi?', `${EXAMS.find((e) => e.id === exam)?.label} için hazır ders listesi yüklensin mi? Eklediğin sorular silinmez.`, [
      { text: 'Sadece sınavı değiştir', onPress: () => update({ exam }) },
      { text: 'Dersleri de değiştir', onPress: () => update({ exam, subjects: [...new Set([...DEFAULT_SUBJECTS[exam], ...questions.map((q) => q.subject)])] }) },
    ]);
  };

  const saveDate = () => {
    if (!dateText.trim()) return update({ examDay: null });
    const d = parseTrDate(dateText);
    if (d == null) Alert.alert('Tarih anlaşılmadı', 'GG.AA.YYYY biçiminde yaz, örn. 20.06.2027');
    else update({ examDay: d });
  };

  const addSubject = () => {
    const n = newSubject.trim();
    setNewSubject('');
    if (n && !st.subjects.includes(n)) update({ subjects: [...st.subjects, n] });
  };
  const removeSubject = (x: string) => {
    const used = questions.filter((q) => q.subject === x).length;
    if (used) return Alert.alert('Bu derste soru var', `${x} dersinde ${used} soru/kart var. Önce onları silmen ya da başka derse taşıman gerekir.`);
    update({ subjects: st.subjects.filter((y) => y !== x) });
  };

  return (
    <View>
      <ScreenHeader title="Daha fazla" emoji="⚙️" />

      <Card title="İstatistik" icon="stats-chart" hint={questions.length ? (weak ? `En çok hata yapılan ders: ${weak.subject} (%${Math.round(weak.wrongRate * 100)} yanlış)` : 'Tekrar yaptıkça en zayıf dersin burada görünür.') : 'Soru ekledikçe ders ders istatistik burada görünür.'}>
        {stats.length ? (
          <View>
            <View style={s.tr}><Text style={[s.th, { flex: 2 }]}>Ders</Text><Text style={s.th}>Yanlış</Text><Text style={s.th}>Önemli</Text><Text style={s.th}>Kart</Text><Text style={s.th}>Hata %</Text></View>
            {stats.map((x) => (
              <View key={x.subject} style={s.tr}>
                <Text style={[s.td, { flex: 2 }]} numberOfLines={1}>{x.subject}</Text>
                <Text style={s.td}>{x.yanlis}</Text><Text style={s.td}>{x.onemli}</Text><Text style={s.td}>{x.cards}</Text>
                <Text style={s.td}>{x.attempts ? Math.round(x.wrongRate * 100) : '-'}</Text>
              </View>
            ))}
            <Text style={s.small}>Öğrenilen: {questions.filter((q) => q.learned).length} · Toplam: {questions.length}</Text>
          </View>
        ) : null}
      </Card>

      <Card title={pro ? 'Pro açık ✓' : 'Soru Defteri Pro'} icon="star" hint={pro ? 'Sınırsız soru, reklam yok. Teşekkürler!' : `Ücretsiz pakette ${FREE_LIMIT} soru hakkı var (şu an ${capacity(false, bonus)}). Pro ile sınırsız soru ve reklamsız kullanım, tek seferlik ödeme.`}>
        {!pro ? (
          <View style={{ gap: 10 }}>
            <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={onBuy}><Text style={s.primaryText}>{price ? `Pro'ya geç · ${price}` : "Pro'ya geç"}</Text></Pressable>
            <Pressable onPress={onRestore}><Text style={s.link}>Satın alımı geri yükle</Text></Pressable>
          </View>
        ) : null}
      </Card>
      <RewardCard pro={pro} onReward={onReward} />

      <Card title="Sınav" icon="school">
        <Row>
          {EXAMS.map((e) => <Chip key={e.id} label={e.label} on={st.exam === e.id} onPress={() => setExam(e.id)} accent={t.accent} />)}
        </Row>
        <Text style={[s.small, { marginTop: 14 }]}>Sınav tarihi (geri sayım için, isteğe bağlı)</Text>
        <TextInput value={dateText} onChangeText={setDateText} onBlur={saveDate} onSubmitEditing={saveDate} placeholder="GG.AA.YYYY" placeholderTextColor={C.muted} keyboardType="numbers-and-punctuation" style={s.input} />
      </Card>

      <Card title="Derslerim" icon="book" hint="Derse uzun basarak silebilirsin.">
        <Row>
          {st.subjects.map((x) => (
            <Pressable key={x} onLongPress={() => removeSubject(x)}><View style={s.subj}><Text style={s.subjText}>{x}</Text></View></Pressable>
          ))}
        </Row>
        <TextInput value={newSubject} onChangeText={setNewSubject} onSubmitEditing={addSubject} placeholder="+ Yeni ders ekle" placeholderTextColor={C.muted} style={s.input} returnKeyType="done" />
      </Card>

      <Card title="Tema" icon="color-palette">
        <Swatches colors={THEMES.map((x) => x.accent)} value={t.accent} onPick={(c) => update({ theme: THEMES.find((x) => x.accent === c)!.id })} />
      </Card>

      <Card title="Veriler" icon="phone-portrait" hint={`Tüm soruların ve fotoğrafların yalnızca bu telefonda saklanır (${mb} MB). Hesap ve internet gerekmez. Uygulama silinirse ya da telefon değişirse sorular kaybolur; yedekleme sonraki sürümde gelecek.`} />

      <Card>
        <Pressable onPress={() => Linking.openURL(PRIVACY_URL)}><Text style={s.link}>Gizlilik politikası</Text></Pressable>
        <Pressable onPress={() => Linking.openURL('mailto:?subject=Soru%20Defteri')}><Text style={[s.link, { marginTop: 12 }]}>Bize yaz</Text></Pressable>
        <Pressable onPress={() => setTaps((n) => n + 1)}><Text style={[s.small, { marginTop: 14 }]}>Sürüm {VERSION}{admin ? ' · yönetici' : ''}</Text></Pressable>
        {ADMIN_ENABLED && taps >= 7 ? (
          admin ? (
            <Pressable onPress={() => onAdmin(false)}><Text style={s.link}>Yönetici modunu kapat</Text></Pressable>
          ) : (
            <TextInput value={code} onChangeText={setCode} placeholder="Yönetici kodu" placeholderTextColor={C.muted} secureTextEntry style={s.input}
              onSubmitEditing={() => { if (checkAdminCode(code)) onAdmin(true); else Alert.alert('Kod yanlış'); setCode(''); }} />
          )
        ) : null}
      </Card>
    </View>
  );
}

const s = StyleSheet.create({
  tr: { flexDirection: 'row', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  th: { flex: 1, color: C.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  td: { flex: 1, color: C.text, fontSize: 14, textAlign: 'center' },
  small: { color: C.muted, fontSize: 13, marginTop: 10 },
  input: { backgroundColor: C.chip, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, marginTop: 10 },
  primary: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { color: '#93C5FD', fontSize: 15, fontWeight: '600' },
  subj: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, backgroundColor: C.chip, borderWidth: 1, borderColor: C.cardBorder },
  subjText: { color: C.text, fontWeight: '600' },
});
