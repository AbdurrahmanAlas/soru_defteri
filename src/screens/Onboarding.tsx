import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Chip, Row } from '../ui';
import { C, Theme } from '../theme';
import { DEFAULT_SUBJECTS, EXAMS, ExamId } from '../subjects';
import { Settings } from '../storage';

const STEPS = [
  { e: '📸', t: 'Fotoğrafını çek', d: 'Yanlış yaptığın, çözemediğin ya da önemli bulduğun soruyu çek, dersini seç.' },
  { e: '💡', t: 'Bilgi kartı yap', d: 'Tarih, coğrafya, formül… Önüne soruyu, arkasına cevabı yaz; widget\'ta sırayla görsün.' },
  { e: '🔁', t: 'Unutmadan tekrar et', d: 'Sorular 1, 3, 7, 14 ve 30 gün sonra bildirimle geri gelir. Bildiğin seyrekleşir.' },
];

export function Onboarding({ t, update }: { t: Theme; update: (p: Partial<Settings>) => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const [exam, setExam] = useState<ExamId>('YKS');
  return (
    <LinearGradient colors={[t.bg1, t.bg2]} style={{ flex: 1, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 40 + insets.bottom }}>
        <Text style={s.logo}>📘</Text>
        <Text style={s.h1}>Soru Defteri</Text>
        <Text style={s.sub}>Yanlışlarını ve önemli sorularını tek yerde topla, unutmadan tekrar et.</Text>
        {STEPS.map((x) => (
          <View key={x.t} style={s.step}>
            <Text style={s.stepE}>{x.e}</Text>
            <View style={{ flex: 1 }}><Text style={s.stepT}>{x.t}</Text><Text style={s.stepD}>{x.d}</Text></View>
          </View>
        ))}
        <Card title="Hangi sınava hazırlanıyorsun?" hint="Derslerin buna göre gelir, sonra değiştirebilirsin.">
          <Row>
            {EXAMS.map((e) => <Chip key={e.id} label={e.label} on={exam === e.id} onPress={() => setExam(e.id)} accent={t.accent} />)}
          </Row>
        </Card>
        <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={() => update({ exam, subjects: DEFAULT_SUBJECTS[exam], onboarded: true })}>
          <Text style={s.primaryText}>Başla</Text>
        </Pressable>
        <Text style={s.note}>Sorular ve fotoğraflar yalnızca telefonunda saklanır. Hesap gerekmez.</Text>
      </ScrollView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  logo: { fontSize: 56, marginTop: 20 },
  h1: { color: '#fff', fontSize: 34, fontWeight: '900', marginTop: 6 },
  sub: { color: C.muted, fontSize: 15, marginTop: 6, marginBottom: 20, lineHeight: 21 },
  step: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 16 },
  stepE: { fontSize: 30 },
  stepT: { color: '#fff', fontSize: 16, fontWeight: '800' },
  stepD: { color: C.muted, fontSize: 14, marginTop: 2, lineHeight: 19 },
  primary: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 6 },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  note: { color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 14 },
});
