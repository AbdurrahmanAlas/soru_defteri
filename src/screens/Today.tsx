import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card, ScreenHeader } from '../ui';
import { C } from '../theme';
import { dueOn } from '../questions';
import { subjectEmoji, examLabel } from '../subjects';
import { AdBanner } from '../ads';
import { addWidgetToHome } from '../widget/pin';
import { ScreenProps } from './types';

export function Today({ st, t, pro, questions, today, goTo, openReview, streak }: ScreenProps & { streak: number }) {
  const due = dueOn(questions, today);
  const tomorrow = dueOn(questions, today + 1).length - due.length;
  const active = questions.filter((q) => !q.learned).length;
  const learned = questions.length - active;
  const daysLeft = st.examDay != null ? st.examDay - today : null;

  const bySubject = new Map<string, number>();
  due.forEach((q) => bySubject.set(q.subject, (bySubject.get(q.subject) ?? 0) + 1));

  return (
    <View>
      <ScreenHeader title="Bugün" subtitle={daysLeft != null && daysLeft >= 0 ? `${examLabel(st.exam)} sınavına ${daysLeft} gün` : 'Unutmadan önce tekrar et'} emoji="📘" />

      <LinearGradient colors={[t.g1, t.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <Text style={s.heroSmall}>Tekrar bekleyen</Text>
        <Text style={s.heroBig}>{due.length} tekrar</Text>
        {due.length > 0 ? (
          <Pressable style={s.solveBtn} onPress={() => openReview(due.map((q) => q.id))}>
            <Ionicons name="play" size={18} color="#111" />
            <Text style={s.solveText}>Tekrar et</Text>
          </Pressable>
        ) : (
          <Text style={s.heroHint}>
            {questions.length === 0 ? 'Defterin boş. Ekle sekmesinden yanlış yaptığın sorunun fotoğrafını ekleyebilirsin.' : 'Bugünkü tekrarlar tamam. Yarın görüşürüz ✓'}
          </Text>
        )}
      </LinearGradient>

      {bySubject.size > 0 ? (
        <Card title="Derslere göre" icon="layers">
          {[...bySubject.entries()].sort((a, b) => b[1] - a[1]).map(([sub, n]) => (
            <Pressable key={sub} style={s.row} onPress={() => openReview(due.filter((q) => q.subject === sub).map((q) => q.id))}>
              <Text style={s.rowText}>{subjectEmoji(sub)}  {sub}</Text>
              <Text style={[s.rowNum, { color: t.accent }]}>{n} ›</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <View style={s.stats}>
        <Stat label="Seri" value={`${streak} gün`} icon="flame" />
        <Stat label="Yarın" value={`${Math.max(0, tomorrow)} yeni`} icon="calendar" />
        <Stat label="Öğrenildi" value={String(learned)} icon="checkmark-done" />
      </View>

      <Pressable onPress={() => goTo('add')} style={[s.addBtn, { borderColor: t.accent }]}>
        <Ionicons name="add-circle" size={20} color={t.accent} />
        <Text style={[s.addText, { color: t.accent }]}>Soru ekle</Text>
      </Pressable>

      <Pressable onPress={addWidgetToHome} style={[s.addBtn, { borderColor: t.accent, marginTop: 10, borderStyle: 'solid' }]}>
        <Ionicons name="apps" size={20} color={t.accent} />
        <Text style={[s.addText, { color: t.accent }]}>Ana ekrana widget ekle</Text>
      </Pressable>

      <AdBanner pro={pro} />
    </View>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={s.stat}>
      <Ionicons name={icon} size={18} color="rgba(255,255,255,0.7)" />
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 28, padding: 22, marginBottom: 14 },
  heroSmall: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '700' },
  heroBig: { color: '#fff', fontSize: 44, fontWeight: '900', letterSpacing: -1, marginTop: 2 },
  heroHint: { color: 'rgba(255,255,255,0.9)', fontSize: 14, marginTop: 8, lineHeight: 20 },
  solveBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 18, marginTop: 14 },
  solveText: { color: '#111', fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  rowText: { color: C.text, fontSize: 15, fontWeight: '600' },
  rowNum: { fontSize: 15, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, padding: 14, alignItems: 'center', gap: 4 },
  statValue: { color: C.text, fontSize: 17, fontWeight: '800' },
  statLabel: { color: C.muted, fontSize: 12 },
  addBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 20, paddingVertical: 14, borderStyle: 'dashed' },
  addText: { fontSize: 16, fontWeight: '800' },
});
