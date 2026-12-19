import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Chip, Row, ScreenHeader, Segmented, Stepper } from '../ui';
import { C } from '../theme';
import { WidgetContent, hhmm } from '../storage';
import { slotsOfDay } from '../plan';
import { ScreenProps } from './types';

const NOTIFY_STEPS = [10, 15, 30, 45, 60, 90, 120, 180];
const WIDGET_STEPS = [5, 10, 15, 30, 60, 120];
const TIME_STEP = 15; // saat ayarı 15'er dakika ilerler
const DAY_END = 23 * 60 + 45;

const label = (m: number) => (m < 60 ? `${m} dk` : m % 60 === 0 ? `${m / 60} sa` : `${Math.floor(m / 60)} sa ${m % 60} dk`);

export function Reminders({ st, t, update, granted, count, onTest }: ScreenProps & {
  granted: boolean | null; count: number; onTest: () => void;
}) {
  const toggle = (key: 'notifySubjects' | 'widgetSubjects', x: string) => {
    const cur = st[key];
    update({ [key]: cur.includes(x) ? cur.filter((y) => y !== x) : [...cur, x] });
  };
  const perDay = slotsOfDay(st).length;
  return (
    <View>
      <ScreenHeader title="Ayarlar" emoji="⚙️" />

      <Card title="Bildirimler" icon="notifications">
        <Segmented options={[{ id: 'off', label: 'Kapalı' }, { id: 'on', label: 'Açık' }]} value={st.enabled ? 'on' : 'off'} onChange={(v) => update({ enabled: v === 'on' })} accent={t.accent} />
        {st.enabled && granted === false ? <Text style={s.warn}>Bildirim izni kapalı. Telefon ayarlarından açmalısın.</Text> : null}
        {st.enabled ? <Text style={s.small}>{count > 0 ? `${count} bildirim planlandı.` : 'Şu an gönderilecek soru ya da kart yok. Ekledikçe bildirim gelir.'}</Text> : null}
      </Card>

      <Card title="Ne sıklıkla?" hint={`Günde en fazla ${perDay} bildirim: ${hhmm(st.startMin)} - ${hhmm(st.endMin)} arası, ${label(st.intervalMin)} arayla.`}>
        <Row cols={4}>
          {NOTIFY_STEPS.map((m) => <Chip key={m} label={label(m)} on={st.intervalMin === m} onPress={() => update({ intervalMin: m })} accent={t.accent} />)}
        </Row>
      </Card>

      <Card title="Hangi saatlerde?">
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stepper label="Başlangıç" valueText={hhmm(st.startMin)}
            onMinus={() => update({ startMin: Math.max(0, st.startMin - TIME_STEP) })}
            onPlus={() => update({ startMin: Math.min(st.endMin, st.startMin + TIME_STEP) })} />
          <Stepper label="Bitiş" valueText={hhmm(st.endMin)}
            onMinus={() => update({ endMin: Math.max(st.startMin, st.endMin - TIME_STEP) })}
            onPlus={() => update({ endMin: Math.min(DAY_END, st.endMin + TIME_STEP) })} />
        </View>
      </Card>

      <Card title="Tekrar bitince" hint="O günün tekrar soruları bitince kalan saatlerde bilgi kartları sırayla gelsin mi?">
        <Segmented options={[{ id: 'off', label: 'Bildirim gelmesin' }, { id: 'on', label: 'Bilgi kartları' }]} value={st.fillCards ? 'on' : 'off'} onChange={(v) => update({ fillCards: v === 'on' })} accent={t.accent} />
      </Card>

      <Card title="Bildirimdeki dersler" hint={st.notifySubjects.length ? 'Yalnızca seçili dersler bildirilir.' : 'Hiçbiri seçili değilse tüm dersler bildirilir.'}>
        <Row>
          {st.subjects.map((x) => <Chip key={x} label={x} on={st.notifySubjects.includes(x)} onPress={() => toggle('notifySubjects', x)} accent={t.accent} />)}
        </Row>
      </Card>

      <Pressable style={s.test} onPress={onTest}><Text style={s.testText}>Test bildirimi gönder</Text></Pressable>

      <Card title="Büyük soru widget'ı" icon="images" hint={`Widget'ta tek soru ya da bilgi kartı büyük görünür, altında “Cevabı göster” var. Soru her ${label(st.widgetIntervalMin)} değişir; oklarla hemen geçebilirsin.`}>
        <Segmented<WidgetContent> options={[{ id: 'sorular', label: 'Sorular' }, { id: 'kartlar', label: 'Kartlar' }, { id: 'hepsi', label: 'İkisi' }]} value={st.widgetContent} onChange={(v) => update({ widgetContent: v })} accent={t.accent} />
        <Text style={[s.small, { marginBottom: 8 }]}>Ne sıklıkla değişsin?</Text>
        <Row cols={3}>
          {WIDGET_STEPS.map((m) => <Chip key={m} label={label(m)} on={st.widgetIntervalMin === m} onPress={() => update({ widgetIntervalMin: m })} accent={t.accent} />)}
        </Row>
        <Text style={[s.small, { marginBottom: 8 }]}>{st.widgetSubjects.length ? 'Widget\'ta yalnızca seçili dersler:' : 'Widget\'taki dersler (hiçbiri seçili değilse hepsi):'}</Text>
        <Row>
          {st.subjects.map((x) => <Chip key={x} label={x} on={st.widgetSubjects.includes(x)} onPress={() => toggle('widgetSubjects', x)} accent={t.accent} />)}
        </Row>
      </Card>

      <Card title="Widget nasıl eklenir?" icon="apps" hint="Ana ekranda boş bir yere basılı tut → Widget'lar → Soru Defteri. “Soru ve cevap” widget'ını büyük boyutta ekle. Küçük “Bugün” widget'ı bekleyen soru sayısını gösterir." />
    </View>
  );
}

const s = StyleSheet.create({
  warn: { color: C.warn, fontSize: 13, marginTop: 10 },
  small: { color: C.muted, fontSize: 13, marginTop: 10 },
  test: { borderRadius: 18, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: C.cardBorder, backgroundColor: C.chip, marginBottom: 14 },
  testText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
